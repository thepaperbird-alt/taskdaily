import { authorizeAgent, jsonResponse, parseLimit } from '../_lib';

// Read-only lists endpoint for Caesar (Mahesh's agent).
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
//     to td_media and AGENT_USER_ID; there are no write handlers.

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
