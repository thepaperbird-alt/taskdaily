import { authorizeAgent, jsonResponse, parseLimit } from '../_lib';

// Read-only tasks endpoint for Caesar (Mahesh's agent).
//
// GET /api/agent/tasks?status=open|completed|all&limit=N
//   - status defaults to "all"; limit defaults to 200, maximum 500.
//   - Returns a JSON array of
//     { id, title, completed, source, tags: [{ name, color }], created_at },
//     newest first (same order as the app's task list).
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_tasks and AGENT_USER_ID; there are no write handlers.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;
const STATUSES = ['open', 'completed', 'all'] as const;

export async function GET(request: Request) {
    const auth = authorizeAgent(request, 'tasks');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const { searchParams } = new URL(request.url);

    const status = searchParams.get('status') ?? 'all';
    if (!(STATUSES as readonly string[]).includes(status)) {
        return jsonResponse(
            { error: 'Invalid "status", expected open, completed or all' },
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
        .from('td_tasks')
        .select(
            'id, title, completed, source, created_at, td_task_tags ( tag:td_tags ( name, color ) )'
        )
        .eq('user_id', agentUserId);

    if (status !== 'all') {
        query = query.eq('completed', status === 'completed');
    }

    const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching tasks for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to fetch tasks' }, 500);
    }

    const tasks = (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        completed: row.completed,
        source: row.source,
        // PostgREST returns the embedded tag as an object, but without
        // generated Database types TS infers it as an array; accept both.
        tags: (row.td_task_tags ?? [])
            .flatMap((link) => {
                const tag = link.tag;
                return Array.isArray(tag) ? tag : tag ? [tag] : [];
            })
            .map((tag) => ({ name: tag.name, color: tag.color })),
        created_at: row.created_at,
    }));

    return jsonResponse(tasks, 200);
}
