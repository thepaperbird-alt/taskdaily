import { authorizeAgent, jsonResponse, parseLimit } from '../_lib';

// Read-only routines endpoint for Caesar (Mahesh's agent).
//
// GET /api/agent/routines?day=Monday&limit=N
//   - day is optional; when given it must be a full English day name
//     (Monday..Sunday) and only routines scheduled that day are returned.
//   - limit defaults to 100, maximum 500.
//   - Returns a JSON array of
//     { id, title, time, days, created_at, updated_at },
//     ordered by time of day ascending.
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_routines and AGENT_USER_ID; there are no write handlers.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;
const DAYS = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
] as const;

export async function GET(request: Request) {
    const auth = authorizeAgent(request, 'routines');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const { searchParams } = new URL(request.url);

    const day = searchParams.get('day');
    if (day !== null && !(DAYS as readonly string[]).includes(day)) {
        return jsonResponse(
            { error: 'Invalid "day", expected a full day name such as Monday' },
            400
        );
    }

    const limit = parseLimit(searchParams, DEFAULT_LIMIT, MAX_LIMIT);
    if (limit === null) {
        return jsonResponse(
            { error: `Invalid "limit", expected an integer from 1 to ${MAX_LIMIT}` },
            400
        );
    }

    let query = supabase
        .from('td_routines')
        .select('id, title, time, days, created_at, updated_at')
        .eq('user_id', agentUserId);

    if (day !== null) {
        query = query.contains('days', [day]);
    }

    const { data, error } = await query
        .order('time', { ascending: true })
        .order('created_at', { ascending: true })
        .limit(limit);

    if (error) {
        console.error('Error fetching routines for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to fetch routines' }, 500);
    }

    const routines = (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        time: row.time,
        days: row.days,
        created_at: row.created_at,
        updated_at: row.updated_at,
    }));

    return jsonResponse(routines, 200);
}
