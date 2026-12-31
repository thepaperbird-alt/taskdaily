import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Shared plumbing for the agent endpoints (/api/agent/*).
//
// Security model (same for every route):
//   - Requires `Authorization: Bearer <AGENT_API_TOKEN>`, compared in
//     constant time. Missing or wrong token gets a 401.
//   - The Supabase service-role key stays server-side only (Vercel env var,
//     never NEXT_PUBLIC_, never sent to the agent). It bypasses RLS, so
//     every query in these routes is hard-scoped to one table and one user
//     (AGENT_USER_ID), and writes are add/update only — no route exposes DELETE.
//   - Revoke access by rotating AGENT_API_TOKEN in Vercel and redeploying.

// The app has no generated Database types, so the client is the untyped
// public-schema client createClient infers at the call site below.
// ReturnType<typeof createClient> does not work here: it resolves the
// generics to unknown/never instead of the inferred any/"public".
export type AgentSupabaseClient = SupabaseClient<any, 'public', 'public', any, any>;

export type AgentContext = {
    supabase: AgentSupabaseClient;
    agentUserId: string;
};

export type AgentAuthResult =
    | { ok: true; context: AgentContext }
    | { ok: false; response: NextResponse };

export function jsonResponse(body: unknown, status: number) {
    return NextResponse.json(body, {
        status,
        headers: { 'Cache-Control': 'no-store' },
    });
}

function isAuthorized(request: Request, expectedToken: string): boolean {
    const header = request.headers.get('authorization');
    if (!header || !header.startsWith('Bearer ')) return false;

    const provided = Buffer.from(header.slice('Bearer '.length).trim());
    const expected = Buffer.from(expectedToken);
    if (provided.length !== expected.length) return false;
    return timingSafeEqual(provided, expected);
}

// Authenticates the request and builds the server-side Supabase client.
// Error responses are generic on purpose: they never reveal which env var
// is missing or anything about the expected token.
export function authorizeAgent(request: Request, label: string): AgentAuthResult {
    const agentToken = process.env.AGENT_API_TOKEN;
    if (!agentToken) {
        console.error(`Agent ${label} endpoint: AGENT_API_TOKEN is not configured`);
        return { ok: false, response: jsonResponse({ error: 'Agent endpoint is not configured' }, 500) };
    }

    if (!isAuthorized(request, agentToken)) {
        return { ok: false, response: jsonResponse({ error: 'Unauthorized' }, 401) };
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const agentUserId = process.env.AGENT_USER_ID;
    if (!supabaseUrl || !serviceRoleKey || !agentUserId) {
        console.error(`Agent ${label} endpoint: server environment is incomplete`);
        return { ok: false, response: jsonResponse({ error: 'Agent endpoint is not configured' }, 500) };
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    return { ok: true, context: { supabase, agentUserId } };
}

// Parses an optional ?limit= parameter. Returns the default when absent and
// null when present but not an integer in [1, max].
export function parseLimit(
    searchParams: URLSearchParams,
    defaultLimit: number,
    maxLimit: number
): number | null {
    const raw = searchParams.get('limit');
    if (raw === null) return defaultLimit;
    if (!/^\d+$/.test(raw)) return null;
    const value = Number(raw);
    if (value < 1 || value > maxLimit) return null;
    return value;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseDate(value: string): Date | null {
    if (!DATE_PATTERN.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    // Reject impossible dates such as 2026-02-30, which Date rolls over.
    if (Number.isNaN(date.getTime()) || formatDate(date) !== value) return null;
    return date;
}

export function formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

// --- Write helpers (POST/PATCH handlers) ---
// Writes are add/update only: no route exposes DELETE, and every query
// stays hard-scoped to AGENT_USER_ID exactly like the reads.

export type JsonBodyResult =
    | { ok: true; body: Record<string, unknown> }
    | { ok: false; response: NextResponse };

// Parses a JSON object body. Malformed JSON, arrays and scalars get a 400.
// Unknown fields are rejected (strict) so typos fail loudly instead of
// being silently dropped.
export async function parseJsonBody(
    request: Request,
    allowedFields: readonly string[]
): Promise<JsonBodyResult> {
    let parsed: unknown;
    try {
        parsed = await request.json();
    } catch {
        return { ok: false, response: jsonResponse({ error: 'Request body must be valid JSON' }, 400) };
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { ok: false, response: jsonResponse({ error: 'Request body must be a JSON object' }, 400) };
    }
    const body = parsed as Record<string, unknown>;
    for (const key of Object.keys(body)) {
        if (!allowedFields.includes(key)) {
            return {
                ok: false,
                response: jsonResponse({ error: `Unknown field "${key}"` }, 400),
            };
        }
    }
    return { ok: true, body };
}

// Validates an optional/required string field. Returns the trimmed value,
// null when absent and not required, or undefined when invalid.
export function stringField(
    body: Record<string, unknown>,
    field: string,
    options: { required?: boolean; maxLength: number }
): string | null | undefined {
    const value = body[field];
    if (value === undefined || value === null) {
        return options.required ? undefined : null;
    }
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if (trimmed.length === 0) return options.required ? undefined : null;
    if (trimmed.length > options.maxLength) return undefined;
    return trimmed;
}

// Today's date (YYYY-MM-DD) in Asia/Kolkata, Mahesh's timezone, so a
// journal append late at night lands on his calendar day, not UTC's.
export function todayInKolkata(now: Date = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
}
