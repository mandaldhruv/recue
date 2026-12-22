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

## Remaining setup and limitations

- Dedicated Supabase project, owner identity and credentials have not been supplied. Live authentication, database isolation, progress synchronization and production hosting require configuration and live verification.
- Existing progress snapshots are last-write-wins if two devices study the same video concurrently.
- Images are linked to their original HTTPS URLs. No images or transcripts are downloaded or hosted.
- Review validation warnings and source accuracy manually before publication. No runtime AI or transcript scraping is present.
