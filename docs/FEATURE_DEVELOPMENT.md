# Feature Development Guidelines

## Required workflow

For every feature:

1. Understand the acceptance criteria in `PRD.md`.
2. Read the visual requirements in `DESIGN.md`.
3. Inspect the existing code and relevant flow in `ARCHITECTURE.md`.
4. If fields, rules, or queries change, read `DATABASE.md` and write a migration/compatibility plan first.
5. List affected files and risks before editing.
6. Make the smallest compatible change; do not recreate services or collections.
7. Test the changed path and the nearest regression paths.
8. Run lint/build, update docs, and record results in `TESTING.md`.

## Notice publishing

- Validate title, short summary, and full description as current UI does.
- Keep category in `CATEGORIES`; preserve `createdAt` and current notice fields.
- Use `addDoc` for a new notice, `updateDoc` for an existing notice.
- Keep Gmail notification failure non-blocking after a successful Firestore write.
- If rules validate notice keys, include every key written by both notice form and Photo Portal (`updatedBy` is currently an important mismatch).

## Notice editing/deletion

- Edit must preserve existing photos, pinned status, and optional fields unless the user explicitly changes them.
- Deletion currently uses `window.confirm`; preserve a clear irreversible-action prompt if replacing it.
- Never delete records in bulk or change collection structure without approval and rollback plan.

## Search and categories

- Current filters operate client-side on the real-time notice list.
- Include title, summary, and description in text search.
- Keep category values stable; changing labels can make existing documents inaccessible to filters.
- Check empty state, clearing filters, date sort, and photo sort.

## Image and Photo Portal work

- Preserve six-photo limit, canvas compression, framing/caption, cover ordering, and Firestore document size guard.
- Do not silently switch to Storage or alter data URLs without a reviewed migration and rules plan.
- Test file selection, drag/drop, URL addition, compression failures, size limit, cover selection, removal, and persisted save.
- Treat external image URL content as untrusted; do not inject into HTML or use unsanitized SVG rendering.

## User management

- Keep user doc IDs equal to Firebase Auth UIDs.
- A blocked flag is a portal restriction, not Auth account deletion.
- CSV export contains personal data; keep it admin-only and avoid writing exported records to project files.
- Verify backend authorization for list/update/delete operations.

## Detail pages and attachments

- Keep details on `/notices/:id`, support browser history and refresh, and provide a back link.
- Current admin workflows upload photos only. Do not advertise document upload until an agreed schema/storage workflow exists.
- Related notices should be based on real notice data, not mock examples.
