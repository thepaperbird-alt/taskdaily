import { authorizeAgent, jsonResponse, parseJsonBody, parseLimit, stringField } from '../_lib';

// Thoughts endpoint (read + add, no delete) for Caesar (Mahesh's agent).
//
// GET /api/agent/thoughts?limit=N
//   - limit defaults to 100, maximum 500.
//   - Returns a JSON array of
//     { id, content, created_at, updated_at }, newest first
//     (same order as the app's thoughts list). td_thoughts has no
//     color column; the app derives card colours from the id in the UI
//     (see actions/thoughts.ts ThoughtItem, components/ThoughtsClient.tsx).
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_thoughts and AGENT_USER_ID.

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
        .select('id, content, created_at, updated_at')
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
        created_at: row.created_at,
        updated_at: row.updated_at,
    }));

    return jsonResponse(thoughts, 200);
}

// POST /api/agent/thoughts { content }
//   - Inserts a thought mirroring actions/thoughts.ts addThought
//     (order_index = max + 1024).
export async function POST(request: Request) {
    const auth = authorizeAgent(request, 'thoughts');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const parsed = await parseJsonBody(request, ['content']);
    if (!parsed.ok) return parsed.response;

    const content = stringField(parsed.body, 'content', { required: true, maxLength: 2000 });
    if (!content) {
        return jsonResponse({ error: 'Invalid "content", expected a non-empty string up to 2000 characters' }, 400);
    }

    const { data: existing } = await supabase
        .from('td_thoughts')
        .select('order_index')
        .eq('user_id', agentUserId)
        .order('order_index', { ascending: false })
        .limit(1);
    const nextOrder = existing && existing.length > 0 ? existing[0].order_index + 1024 : 1024;

    const { data: thought, error } = await supabase
        .from('td_thoughts')
        .insert({ user_id: agentUserId, content, order_index: nextOrder })
        .select('id, content, created_at, updated_at')
        .single();
    if (error || !thought) {
        console.error('Error adding thought for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to add thought' }, 500);
    }
    return jsonResponse(thought, 201);
}
