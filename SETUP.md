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

## Agent Journal Read Endpoint (Optional)

`GET /api/agent/dailies?from=YYYY-MM-DD&to=YYYY-MM-DD` lets a personal agent
(Caesar) read journal entries (`td_dailies`) without a browser login, so daily
entries do not have to be copied into chat by hand. It is **read-only**: there
are no write handlers, the query is hard-scoped to a single user, and it only
returns `entry_date`, `content` and `created_at`, ordered by date ascending.
`from`/`to` default to the last 7 days (UTC) and the range is capped at 366
days.

Requests must send the header `Authorization: Bearer <AGENT_API_TOKEN>`.
Missing or wrong tokens get a `401`. If the server env vars below are not set,
the endpoint returns a generic `500` and exposes nothing.

### Extra environment variables

Set these in Vercel (Project > Settings > Environment Variables) for
Production, and in `.env.local` only if you want to test locally. **None of
them may use the `NEXT_PUBLIC_` prefix** — they must stay server-side only and
must never be committed to git.

| Variable | What it is | Where to get it |
| --- | --- | --- |
| `AGENT_API_TOKEN` | A long random secret the agent presents as a Bearer token. Generate one yourself, e.g. `openssl rand -hex 32`. The same value goes into the agent's secure credential store — never paste it into chat, code or docs. | You generate it; it exists nowhere else. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key. It **bypasses Row Level Security for the whole database**, which is why it stays in Vercel's server env and is never given to the agent. The endpoint uses it only to read `td_dailies` for `AGENT_USER_ID`. | Supabase Dashboard > Project Settings > API Keys (the `service_role` secret key). |
| `AGENT_USER_ID` | The Supabase auth user UUID whose journal entries the endpoint may read. | Supabase Dashboard > Authentication > Users — copy the `UID` of your user. |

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
`AGENT_API_TOKEN` (and redeploying) disables the endpoint entirely.
