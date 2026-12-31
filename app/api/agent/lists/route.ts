import { authorizeAgent, jsonResponse, parseJsonBody, parseLimit, stringField } from '../_lib';

// Lists endpoint (read + add/update, no delete) for Caesar (Mahesh's agent).
//
// The app's "Lists" tab is the watchlist, backed by td_media.
//
// GET /api/agent/lists?status=to_watch|current|completed|all
//                      &type=movie|tv|game|gadget|travel|book|all&limit=N
//   - status and type default to "all"; limit defaults to 200, maximum 500.
//   - Returns a JSON array of { id, title, summary, type, status, platform,
//     season, medium, created_at, updated_at }, in the app's list order
//     (order_index ascending, then newest first).
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_media and AGENT_USER_ID.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;
const STATUSES = ['to_watch', 'current', 'completed', 'all'] as const;
const TYPES = ['movie', 'tv', 'game', 'gadget', 'travel', 'book', 'all'] as const;

export async function GET(request: Request) {
    const auth = authorizeAgent(request, 'lists');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const { searchParams } = new URL(request.url);

    const status = searchParams.get('status') ?? 'all';
    if (!(STATUSES as readonly string[]).includes(status)) {
        return jsonResponse(
            { error: 'Invalid "status", expected to_watch, current, completed or all' },
            400
        );
    }

    const type = searchParams.get('type') ?? 'all';
    if (!(TYPES as readonly string[]).includes(type)) {
        return jsonResponse(
            {
                error:
                    'Invalid "type", expected movie, tv, game, gadget, travel, book or all',
            },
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
        .from('td_media')
        .select(
            'id, title, summary, type, status, platform, season, medium, created_at, updated_at'
        )
        .eq('user_id', agentUserId);

    if (status !== 'all') {
        query = query.eq('status', status);
    }
    if (type !== 'all') {
        query = query.eq('type', type);
    }

    const { data, error } = await query
        .order('order_index', { ascending: true })
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching lists for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to fetch lists' }, 500);
    }

    const items = (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        summary: row.summary,
        type: row.type,
        status: row.status,
        platform: row.platform,
        season: row.season,
        medium: row.medium,
        created_at: row.created_at,
        updated_at: row.updated_at,
    }));

    return jsonResponse(items, 200);
}

// POST /api/agent/lists { title, type, summary?, status?, platform?, season?, medium? }
//   - Inserts a watchlist item at the top of its status column, mirroring
//     actions/watchlist.ts addMediaItem (order_index = column min - 1024).
//     Unlike the app, no AI summary is generated here: the agent supplies
//     the summary in the payload.
//   - Duplicate guard: same title (case-insensitive) + same type already
//     present returns 409 with the existing item, nothing inserted.
// PATCH /api/agent/lists { id, status?, summary?, platform?, season?, medium? }
//   - Scoped update; 404 when the id is not this user's.
const LIST_FIELDS = 'id, title, summary, type, status, platform, season, medium, created_at, updated_at';

export async function POST(request: Request) {
    const auth = authorizeAgent(request, 'lists');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const parsed = await parseJsonBody(request, ['title', 'type', 'summary', 'status', 'platform', 'season', 'medium']);
    if (!parsed.ok) return parsed.response;
    const body = parsed.body;

    const title = stringField(body, 'title', { required: true, maxLength: 300 });
    if (!title) {
        return jsonResponse({ error: 'Invalid "title", expected a non-empty string up to 300 characters' }, 400);
    }
    const type = body.type;
    if (typeof type !== 'string' || !(TYPES as readonly string[]).includes(type) || type === 'all') {
        return jsonResponse({ error: 'Invalid "type", expected movie, tv, game, gadget, travel or book' }, 400);
    }
    const status = body.status ?? 'to_watch';
    if (typeof status !== 'string' || !(STATUSES as readonly string[]).includes(status) || status === 'all') {
        return jsonResponse({ error: 'Invalid "status", expected to_watch, current or completed' }, 400);
    }
    const summary = stringField(body, 'summary', { maxLength: 2000 });
    const platform = stringField(body, 'platform', { maxLength: 100 });
    const season = stringField(body, 'season', { maxLength: 100 });
    const medium = stringField(body, 'medium', { maxLength: 100 });
    if (summary === undefined || platform === undefined || season === undefined || medium === undefined) {
        return jsonResponse({ error: 'Invalid optional field, expected strings within length limits' }, 400);
    }

    const { data: duplicates, error: dupError } = await supabase
        .from('td_media')
        .select(LIST_FIELDS)
        .eq('user_id', agentUserId)
        .eq('type', type)
        .ilike('title', title.replace(/[%_\\]/g, '\\$&'))
        .limit(1);
    if (dupError) {
        console.error('Error checking duplicate list item for agent endpoint:', dupError);
        return jsonResponse({ error: 'Failed to add list item' }, 500);
    }
    if (duplicates && duplicates.length > 0) {
        return jsonResponse({ error: 'Already in lists', existing: duplicates[0] }, 409);
    }

    const { data: existing } = await supabase
        .from('td_media')
        .select('order_index')
        .eq('user_id', agentUserId)
        .eq('status', status)
        .order('order_index', { ascending: true })
        .limit(1);
    const nextOrder = existing && existing.length > 0 ? existing[0].order_index - 1024 : 1024;

    const { data: item, error } = await supabase
        .from('td_media')
        .insert({
            user_id: agentUserId,
            title,
            summary,
            type,
            status,
            platform,
            season,
            medium,
            order_index: nextOrder,
        })
        .select(LIST_FIELDS)
        .single();
    if (error || !item) {
        console.error('Error adding list item for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to add list item' }, 500);
    }
    return jsonResponse(item, 201);
}

export async function PATCH(request: Request) {
    const auth = authorizeAgent(request, 'lists');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const parsed = await parseJsonBody(request, ['id', 'status', 'summary', 'platform', 'season', 'medium']);
    if (!parsed.ok) return parsed.response;
    const body = parsed.body;

    const id = stringField(body, 'id', { required: true, maxLength: 100 });
    if (!id) return jsonResponse({ error: 'Invalid "id"' }, 400);

    const updates: Record<string, unknown> = {};
    if (body.status !== undefined) {
        if (typeof body.status !== 'string' || !(STATUSES as readonly string[]).includes(body.status) || body.status === 'all') {
            return jsonResponse({ error: 'Invalid "status", expected to_watch, current or completed' }, 400);
        }
        updates.status = body.status;
    }
    for (const field of ['summary', 'platform', 'season', 'medium'] as const) {
        if (body[field] !== undefined) {
            const value = stringField(body, field, { maxLength: field === 'summary' ? 2000 : 100 });
            if (value === undefined) return jsonResponse({ error: `Invalid "${field}"` }, 400);
            updates[field] = value;
        }
    }
    if (Object.keys(updates).length === 0) {
        return jsonResponse({ error: 'Nothing to update' }, 400);
    }
    updates.updated_at = new Date().toISOString();

    const { data: item, error } = await supabase
        .from('td_media')
        .update(updates)
        .eq('id', id)
        .eq('user_id', agentUserId)
        .select(LIST_FIELDS)
        .maybeSingle();
    if (error) {
        console.error('Error updating list item for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to update list item' }, 500);
    }
    if (!item) return jsonResponse({ error: 'List item not found' }, 404);
    return jsonResponse(item, 200);
}
