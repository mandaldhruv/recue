# Recue

A private revision library for YouTube-based learning. Study by topic using flashcards and single-answer quizzes.

## Local preview

Install dependencies with `npm install`. On PowerShell:

```powershell
$env:RECUE_LOCAL_PREVIEW = "1"
npm run dev
```

Open http://127.0.0.1:3000. Local preview is limited to development mode and the loopback server. It reads published data and writes progress under the ignored `.recue/` directory. The actual library starts empty.

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` and `npm run build` for verification.

## Connected local development

Once the dedicated Supabase project and owner account are provisioned, place the project URL, publishable key and owner UID in the ignored `.env.local` file using the variable names below. Start the connected app with:

```powershell
Remove-Item Env:RECUE_LOCAL_PREVIEW -ErrorAction SilentlyContinue
npm run dev
```

Sign in at http://127.0.0.1:3000 with the owner account. Library, reviews and quiz data use the dedicated Supabase project.

## Private Supabase deployment

Create a new project dedicated to Recue. In Authentication settings disable public registration. Provision one owner with a verified email and strong password using the Supabase dashboard. Run the SQL migration in `supabase/migrations/` and insert the owner's Auth UUID into `public.recue_owner` using a trusted SQL session.

Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `RECUE_OWNER_ID` in the private application environment. Do not enable local preview on a deployment. Keep the privileged import key in the trusted import environment only. The app verifies the owner server-side and policies restrict access by Auth UID.

Personal noncommercial deployments may qualify for [Vercel Hobby](https://vercel.com/docs/plans/hobby) and [Supabase Free](https://supabase.com/pricing). Review eligibility, project availability, quotas and applicable inactivity policies before deploying. Production connection and deployment require your approval.

## Adding content

Give your coding agent the title, URL, transcript and notes. Follow [CONTENT_GUIDE.md](CONTENT_GUIDE.md) to prepare and validate an independent package, import it as a draft and publish only after reviewing it. Export content with the CLI or use the library export button for published content and progress.
