# Zippy Child Backend

Shared Express backend for the website and admin dashboard.

## Run

```bash
npm install
npm run dev
```

The API listens on `PORT` (default `5000`). Before using the CMS endpoints,
run [`supabase-schema.sql`](./supabase-schema.sql) in the Supabase SQL Editor.
Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`
in `.env`; keep the service-role key server-side and make the configured bucket
public if its uploaded asset URLs should be directly visible on the website.

## Main API groups

- `/api/auth/*` - administrator authentication and sessions
- `/api/admin/users/*` - administrator management
- `/api/site-config`, `/api/books`, `/api/series`, `/api/articles` - published content
- `/api/cms/pages/:slug` - a published CMS page
- `/api/admin/cms/*` - protected CMS editing and draft/published site configuration
- `POST /api/upload` - protected upload to Supabase Storage
