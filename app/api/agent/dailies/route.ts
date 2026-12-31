import { authorizeAgent, formatDate, jsonResponse, parseDate } from '../_lib';

// Read-only journal endpoint for Caesar (Mahesh's agent).
//
// GET /api/agent/dailies?from=YYYY-MM-DD&to=YYYY-MM-DD
//   - Defaults to the last 7 days (UTC) when from/to are omitted.
//   - Returns a JSON array of { entry_date, content, created_at },
//     ordered by entry_date ascending.
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_dailies and AGENT_USER_ID; there are no write handlers.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DEFAULT_RANGE_DAYS = 7;
const MAX_RANGE_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
    const auth = authorizeAgent(request, 'dailies');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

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
