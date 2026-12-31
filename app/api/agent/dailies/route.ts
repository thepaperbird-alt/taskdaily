import { authorizeAgent, formatDate, jsonResponse, parseDate, parseJsonBody, stringField, todayInKolkata } from '../_lib';

// Journal endpoint (read + append-only write, no delete) for Caesar (Mahesh's agent).
//
// GET /api/agent/dailies?from=YYYY-MM-DD&to=YYYY-MM-DD
//   - Defaults to the last 7 days (UTC) when from/to are omitted.
//   - Returns a JSON array of { entry_date, content, created_at },
//     ordered by entry_date ascending.
//   - Auth and security model: see ../_lib.ts. The query is hard-scoped
//     to td_dailies and AGENT_USER_ID.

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

// POST /api/agent/dailies { append, entry_date? }
//   - Appends one line to a journal entry, creating the day's row when it
//     does not exist. Never overwrites: existing content is kept and the
//     new line goes after it. entry_date defaults to today in
//     Asia/Kolkata. Returns the resulting entry (201 when created,
//     200 when appended to an existing day).
export async function POST(request: Request) {
    const auth = authorizeAgent(request, 'dailies');
    if (!auth.ok) return auth.response;
    const { supabase, agentUserId } = auth.context;

    const parsed = await parseJsonBody(request, ['append', 'entry_date']);
    if (!parsed.ok) return parsed.response;

    const append = stringField(parsed.body, 'append', { required: true, maxLength: 2000 });
    if (!append) {
        return jsonResponse({ error: 'Invalid "append", expected a non-empty string up to 2000 characters' }, 400);
    }

    let entryDate = todayInKolkata();
    if (parsed.body.entry_date !== undefined) {
        if (typeof parsed.body.entry_date !== 'string' || !parseDate(parsed.body.entry_date)) {
            return jsonResponse({ error: 'Invalid "entry_date", expected YYYY-MM-DD' }, 400);
        }
        entryDate = parsed.body.entry_date;
    }

    const { data: existing, error: fetchError } = await supabase
        .from('td_dailies')
        .select('id, entry_date, content, created_at')
        .eq('user_id', agentUserId)
        .eq('entry_date', entryDate)
        .maybeSingle();
    if (fetchError) {
        console.error('Error fetching journal entry for agent endpoint:', fetchError);
        return jsonResponse({ error: 'Failed to append journal entry' }, 500);
    }

    if (!existing) {
        const { data: created, error } = await supabase
            .from('td_dailies')
            .insert({ user_id: agentUserId, entry_date: entryDate, content: append })
            .select('entry_date, content, created_at')
            .single();
        if (error || !created) {
            console.error('Error creating journal entry for agent endpoint:', error);
            return jsonResponse({ error: 'Failed to append journal entry' }, 500);
        }
        return jsonResponse(created, 201);
    }

    const existingContent = (existing.content ?? '').trim();
    const content = existingContent ? `${existingContent}\n${append}` : append;
    const { data: updated, error } = await supabase
        .from('td_dailies')
        .update({ content })
        .eq('id', existing.id)
        .eq('user_id', agentUserId)
        .select('entry_date, content, created_at')
        .single();
    if (error || !updated) {
        console.error('Error appending journal entry for agent endpoint:', error);
        return jsonResponse({ error: 'Failed to append journal entry' }, 500);
    }
    return jsonResponse(updated, 200);
}
