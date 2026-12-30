import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Read-only journal endpoint for Caesar (Mahesh's agent).
//
// GET /api/agent/dailies?from=YYYY-MM-DD&to=YYYY-MM-DD
//   - Defaults to the last 7 days (UTC) when from/to are omitted.
//   - Returns a JSON array of { entry_date, content, created_at },
//     ordered by entry_date ascending.
//
// Security model:
//   - Requires `Authorization: Bearer <AGENT_API_TOKEN>`, compared in
//     constant time. Missing or wrong token gets a 401.
//   - The Supabase service-role key stays server-side only (Vercel env var,
//     never NEXT_PUBLIC_, never sent to the agent). It bypasses RLS, so the
//     query below is hard-scoped to one table (td_dailies) and one user
//     (AGENT_USER_ID), and this route exposes no write handlers at all.
//   - Revoke access by rotating AGENT_API_TOKEN in Vercel and redeploying.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_RANGE_DAYS = 7;
const MAX_RANGE_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

function jsonResponse(body: unknown, status: number) {
    return NextResponse.json(body, {
        status,
        headers: { 'Cache-Control': 'no-store' },
    });
}

function parseDate(value: string): Date | null {
    if (!DATE_PATTERN.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    // Reject impossible dates such as 2026-02-30, which Date rolls over.
    if (Number.isNaN(date.getTime()) || formatDate(date) !== value) return null;
    return date;
}

function formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

function isAuthorized(request: Request, expectedToken: string): boolean {
    const header = request.headers.get('authorization');
    if (!header || !header.startsWith('Bearer ')) return false;

    const provided = Buffer.from(header.slice('Bearer '.length).trim());
    const expected = Buffer.from(expectedToken);
    if (provided.length !== expected.length) return false;
    return timingSafeEqual(provided, expected);
}

export async function GET(request: Request) {
    const agentToken = process.env.AGENT_API_TOKEN;
    if (!agentToken) {
        console.error('Agent dailies endpoint: AGENT_API_TOKEN is not configured');
        return jsonResponse({ error: 'Agent endpoint is not configured' }, 500);
    }

    if (!isAuthorized(request, agentToken)) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const agentUserId = process.env.AGENT_USER_ID;
    if (!supabaseUrl || !serviceRoleKey || !agentUserId) {
        console.error('Agent dailies endpoint: server environment is incomplete');
        return jsonResponse({ error: 'Agent endpoint is not configured' }, 500);
    }

    const { searchParams } = new URL(request.url);
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');

    const today = parseDate(formatDate(new Date()))!;
    const to = toParam ? parseDate(toParam) : today;
    if (!to) {
        return jsonResponse({ error: 'Invalid "to" date, expected YYYY-MM-DD' }, 400);
    }

    const from = fromParam
        ? parseDate(fromParam)
        : new Date(to.getTime() - (DEFAULT_RANGE_DAYS - 1) * DAY_MS);
    if (!from) {
        return jsonResponse({ error: 'Invalid "from" date, expected YYYY-MM-DD' }, 400);
    }

    if (from.getTime() > to.getTime()) {
        return jsonResponse({ error: '"from" must not be after "to"' }, 400);
    }

    const rangeDays = Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1;
    if (rangeDays > MAX_RANGE_DAYS) {
        return jsonResponse(
            { error: `Date range too large, maximum ${MAX_RANGE_DAYS} days` },
            400
        );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabase
        .from('td_dailies')
        .select('entry_date, content, created_at')
        .eq('user_id', agentUserId)
        .gte('entry_date', formatDate(from))
        .lte('entry_date', formatDate(to))
        .order('entry_date', { ascending: true })
        .limit(MAX_RANGE_DAYS);

    if (error) {
        console.error('Error fetching dailies for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to fetch journal entries' }, 500);
    }

    const entries = (data ?? []).map((row) => ({
        entry_date: row.entry_date,
        content: row.content,
        created_at: row.created_at,
    }));

    return jsonResponse(entries, 200);
}
