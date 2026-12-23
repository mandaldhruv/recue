# Recue status

## Implemented locally

- Empty library, search, subject filtering and course summaries.
- Video study workspace, card reveal, navigation, ratings, bookmarks and review filters.
- Topic and mixed quizzes with stable options, check-before-reveal, explanations, result and retry.
- Structured content validation, rendering and draft/publish/export CLI.
- Local progress persistence, owner-scoped Supabase implementation and SQL migration.

## Verified

- TypeScript and local browser empty state.
- Empty library has no horizontal overflow at viewport widths 320, 375, 390, 768, 820, 1024, 1280 and 1440.
- Isolated example package validates.
- Browser test verifies the complete flashcard and quiz flow, saved answers after refresh and retry mode.
- Actual downloads from empty and populated test libraries were parsed and compared to expected published content, card review state and quiz history.
- Unit tests cover malformed content, repeated imports, independent videos, explicit publication and question revisions.
- Production build, lint, and TypeScript checks completed successfully.
- A dedicated Supabase Free project is configured with public sign-up disabled and a single authorized owner.
- Signed-in owner reached the real Supabase-backed empty library and successfully downloaded a backup. Anonymous requests redirect to sign-in and receive HTTP 401 for the backup endpoint.
- A fresh browser session verified that the email and password fields open empty, autofill is disabled in the form, and the sign-in button is enabled.
- Live database transaction tests verified owner published-content access, owner progress insertion and reading, non-owner isolation, draft visibility restrictions, anonymous access restrictions and importer role permissions. Temporary verification rows were rolled back.
- The existing GitHub repository was deployed to Vercel Hobby. The approved production domain, `https://recueai.vercel.app`, has valid configuration and verified HTTPS access, enabled sign-in and HTTP 401 for anonymous backup requests.
- The owner-approved first content package was validated, remotely imported, published, and read back. Re-importing the identical package is idempotent and preserves the published course.
- An isolated browser check using the real course verified library counts, grouped mobile topic selection, scrollable desktop topic navigation, flashcard reveal, quiz feedback, and layout at representative mobile through desktop widths.

## Remaining setup and limitations

- The connected local app and production hosting are configured. The separately stored private import key and remote import/publish workflow have been verified. End-to-end signed-in production study and cross-device progress checks remain pending.
- Real learning-session progress synchronization across two signed-in devices remains to be verified after approved content is published.
- Existing progress snapshots are last-write-wins if two devices study the same video concurrently.
- Images are linked to their original HTTPS URLs. No images or transcripts are downloaded or hosted.
- Review validation warnings and source accuracy manually before publication. No runtime AI or transcript scraping is present.
