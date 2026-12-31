import { authorizeAgent, jsonResponse, parseJsonBody, parseLimit, stringField, todayInKolkata } from '../_lib';

// Tasks endpoint (read + add/update, no delete) for Caesar (Mahesh's agent).
//
// GET /api/agent/tasks?status=open|completed|all&limit=N
//   - status defaults to "all"; limit defaults to 200, maximum 500.
//   - Returns a JSON array of
//     { id, title, completed, source, tags: [{ name, color }], created_at },
//     newest first (same order as the app's task list).
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_tasks and AGENT_USER_ID.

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

// POST /api/agent/tasks { title, tags? }
//   - Inserts an open manual task, linked to today's journal row the same
//     way the app's addTask does (creating that row empty if needed).
//   - tags: optional array of tag names (max 10); "#hashtags" in the title
//     are merged in. Tags are find-or-created for this user and linked.
// PATCH /api/agent/tasks { id, completed }
//   - Marks a task completed/open. 404 when the id is not this user's.
export async function POST(request: Request) {
    const auth = authorizeAgent(request, 'tasks');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const parsed = await parseJsonBody(request, ['title', 'tags']);
    if (!parsed.ok) return parsed.response;

    const title = stringField(parsed.body, 'title', { required: true, maxLength: 500 });
    if (!title) {
        return jsonResponse({ error: 'Invalid "title", expected a non-empty string up to 500 characters' }, 400);
    }

    const tagNames = new Set<string>();
    for (const match of title.matchAll(/#([\p{L}\p{N}_]+)/gu)) tagNames.add(match[1]);
    if (parsed.body.tags !== undefined) {
        if (!Array.isArray(parsed.body.tags) || parsed.body.tags.length > 10) {
            return jsonResponse({ error: 'Invalid "tags", expected an array of up to 10 tag names' }, 400);
        }
        for (const tag of parsed.body.tags) {
            if (typeof tag !== 'string' || tag.trim().replace(/^#/, '').length === 0 || tag.trim().length > 50) {
                return jsonResponse({ error: 'Invalid "tags", expected non-empty strings up to 50 characters' }, 400);
            }
            tagNames.add(tag.trim().replace(/^#/, ''));
        }
    }

    // Link to today's journal row, mirroring actions/tasks.ts addTask.
    const today = todayInKolkata();
    let dailyId: string | null = null;
    const { data: existingDaily } = await supabase
        .from('td_dailies')
        .select('id')
        .eq('user_id', agentUserId)
        .eq('entry_date', today)
        .maybeSingle();
    if (existingDaily) {
        dailyId = existingDaily.id;
    } else {
        const { data: newDaily } = await supabase
            .from('td_dailies')
            .insert({ user_id: agentUserId, entry_date: today })
            .select('id')
            .single();
        if (newDaily) dailyId = newDaily.id;
    }

    const { data: task, error } = await supabase
        .from('td_tasks')
        .insert({ title, completed: false, source: 'manual', user_id: agentUserId, daily_id: dailyId })
        .select('id, title, completed, source, created_at')
        .single();
    if (error || !task) {
        console.error('Error adding task for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to add task' }, 500);
    }

    const tags: { name: string; color: string }[] = [];
    for (const name of tagNames) {
        let { data: tag } = await supabase
            .from('td_tags')
            .select('id, name, color')
            .eq('user_id', agentUserId)
            .eq('name', name)
            .maybeSingle();
        if (!tag) {
            const inserted = await supabase
                .from('td_tags')
                .insert({ name, user_id: agentUserId })
                .select('id, name, color')
                .single();
            tag = inserted.data;
        }
        if (tag) {
            await supabase.from('td_task_tags').insert({ task_id: task.id, tag_id: tag.id });
            tags.push({ name: tag.name, color: tag.color });
        }
    }

    return jsonResponse({ ...task, tags }, 201);
}

export async function PATCH(request: Request) {
    const auth = authorizeAgent(request, 'tasks');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const parsed = await parseJsonBody(request, ['id', 'completed']);
    if (!parsed.ok) return parsed.response;

    const id = stringField(parsed.body, 'id', { required: true, maxLength: 100 });
    if (!id || typeof parsed.body.completed !== 'boolean') {
        return jsonResponse({ error: 'Invalid body, expected { id: string, completed: boolean }' }, 400);
    }

    const { data: task, error } = await supabase
        .from('td_tasks')
        .update({ completed: parsed.body.completed })
        .eq('id', id)
        .eq('user_id', agentUserId)
        .select('id, title, completed, source, created_at')
        .maybeSingle();
    if (error) {
        console.error('Error updating task for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to update task' }, 500);
    }
    if (!task) return jsonResponse({ error: 'Task not found' }, 404);
    return jsonResponse(task, 200);
}
