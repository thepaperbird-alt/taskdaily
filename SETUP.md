# TaskDaily Setup Guide

## Prerequisites
- Node.js 18+
- Supabase Account (Free Tier)
- OpenAI API Key

## Configuration

1. **Environment Variables**
   Create a `.env.local` file in the root directory:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   OPENAI_API_KEY=your_openai_api_key
   ```

2. **Database Setup**
   Run the SQL commands in `database.sql` in your Supabase SQL Editor.
   **Crucial:** This script enables Row Level Security (RLS). Ensure you run this to protect user data.

3. **Authentication**
   - Go to Supabase Dashboard > Authentication > Providers.
   - Ensure "Email" provider is enabled.
   - (Optional) Disable "Confirm email" in Auth Settings if you want to test signup without email verification.

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000)

## Features
- **Tasks**: Create, toggle, delete tasks. Filter by tags.
- **Dailies**: Weekly journal view. Add inline tasks. Auto-save.
- **Tags**: Create and assign tags to tasks and dailies. Global filtering.
- **Summary**: Weekly metrics, AI-generated insights, and Markdown export.

## Deployment
Deploy to Vercel and add the environment variables in the project settings.

## Agent Read Endpoints (Optional)

These endpoints let a personal agent (Caesar) read TaskDaily data without a
browser login, so entries do not have to be copied into chat by hand. They are
**read-only**: there are no write handlers, every query is hard-scoped to a
single table and a single user (`AGENT_USER_ID`), and `user_id` and other
internal fields are never returned. Invalid parameters get a `400`.

| Route | Parameters | Returns |
| --- | --- | --- |
| `GET /api/agent/dailies` | `from`, `to` (`YYYY-MM-DD`, default last 7 days UTC, range capped at 366 days) | Journal entries (`td_dailies`): `entry_date`, `content`, `created_at`, date ascending |
| `GET /api/agent/tasks` | `status` = `open` \| `completed` \| `all` (default `all`), `limit` (default 200, max 500) | Tasks (`td_tasks`): `id`, `title`, `completed`, `source`, `tags` (`name`, `color`), `created_at`, newest first |
| `GET /api/agent/routines` | `day` = full day name such as `Monday` (optional), `limit` (default 100, max 500) | Routines (`td_routines`): `id`, `title`, `time`, `days`, `created_at`, `updated_at`, by time of day |
| `GET /api/agent/lists` | `status` = `to_watch` \| `current` \| `completed` \| `all` (default `all`), `type` = `movie` \| `tv` \| `game` \| `gadget` \| `travel` \| `book` \| `all` (default `all`), `limit` (default 200, max 500) | Lists/watchlist items (`td_media`): `id`, `title`, `summary`, `type`, `status`, `platform`, `season`, `medium`, `created_at`, `updated_at`, in list order |
| `GET /api/agent/thoughts` | `limit` (default 100, max 500) | Thoughts (`td_thoughts`): `id`, `content`, `color`, `created_at`, `updated_at`, newest first |

Requests must send the header `Authorization: Bearer <AGENT_API_TOKEN>`.
Missing or wrong tokens get a `401`. If the server env vars below are not set,
the endpoints return a generic `500` and expose nothing.

### Extra environment variables

Set these in Vercel (Project > Settings > Environment Variables) for
Production, and in `.env.local` only if you want to test locally. **None of
them may use the `NEXT_PUBLIC_` prefix** — they must stay server-side only and
must never be committed to git.

| Variable | What it is | Where to get it |
| --- | --- | --- |
| `AGENT_API_TOKEN` | A long random secret the agent presents as a Bearer token. Generate one yourself, e.g. `openssl rand -hex 32`. The same value goes into the agent's secure credential store — never paste it into chat, code or docs. | You generate it; it exists nowhere else. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key. It **bypasses Row Level Security for the whole database**, which is why it stays in Vercel's server env and is never given to the agent. The endpoints use it only to read the tables above for `AGENT_USER_ID`. | Supabase Dashboard > Project Settings > API Keys (the `service_role` secret key). |
| `AGENT_USER_ID` | The Supabase auth user UUID whose data the endpoints may read. | Supabase Dashboard > Authentication > Users — copy the `UID` of your user. |

Example (placeholders only — never commit real values):

```bash
AGENT_API_TOKEN=generate_a_long_random_secret
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
AGENT_USER_ID=your_supabase_auth_user_uuid
```

### Rotating / revoking access

Generate a new token (`openssl rand -hex 32`), update `AGENT_API_TOKEN` in
Vercel, redeploy, and update the copy in the agent's secure credential store.
The old token stops working as soon as the redeploy is live. Removing
`AGENT_API_TOKEN` (and redeploying) disables the endpoints entirely.
