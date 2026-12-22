<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Recue project boundaries

Work only inside this Recue repository. Never reuse another project's credentials, database, branding or deployment.

The landing page is the private video library. Study routes provide exactly two primary modes, flashcards and quizzes. Content packages use stable IDs, versioned rich blocks and source references. Import through trusted CLI commands and publish only with explicit content approval. Keep fixture content isolated and never publish it as real learning material.

Maintain access control in server routes and Supabase RLS. Keep credentials, transcripts, notes, local preview data and backups private. Use a dedicated Supabase project. Respect the owner's approval for production deployment.

Push meaningful, verified milestones in focused commits. The owner authorizes routine GitHub milestone pushes without individual approval. Avoid bundling unrelated work or including secrets.
