import { authorizeAgent, jsonResponse, parseLimit } from '../_lib';

// Read-only thoughts endpoint for Caesar (Mahesh's agent).
//
// GET /api/agent/thoughts?limit=N
//   - limit defaults to 100, maximum 500.
//   - Returns a JSON array of
//     { id, content, color, created_at, updated_at }, newest first
//     (same order as the app's thoughts list).
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_thoughts and AGENT_USER_ID; there are no write handlers.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

export async function GET(request: Request) {
    const auth = authorizeAgent(request, 'thoughts');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const { searchParams } = new URL(request.url);

    const limit = parseLimit(searchParams, DEFAULT_LIMIT, MAX_LIMIT);
    if (limit === null) {
        return jsonResponse(
            { error: `Invalid "limit", expected an integer from 1 to ${MAX_LIMIT}` },
            400
        );
    }

    const { data, error } = await supabase
        .from('td_thoughts')
        .select('id, content, color, created_at, updated_at')
        .eq('user_id', agentUserId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching thoughts for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to fetch thoughts' }, 500);
    }

    const thoughts = (data ?? []).map((row) => ({
        id: row.id,
        content: row.content,
        color: row.color,
        created_at: row.created_at,
        updated_at: row.updated_at,
    }));

    return jsonResponse(thoughts, 200);
}
