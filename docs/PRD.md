# Product Requirements Document

## Product overview

Academia Digital Notice Board is a React web portal for students and administrators associated with Academia International College in Gwarko, Lalitpur. It centralizes college notices, supports accounts, and gives authorized administrators tools to publish notices and manage their attached photos and portal users.

The repository identifies this as a student-developed project. The site must not claim to be operated, approved, or endorsed by the college.

## Problem statement

Important academic announcements can be spread across paper notices and messaging channels. Students need a searchable place to find current notices and read the full instructions. Administrators need a single interface to publish and maintain those notices.

## Users

- **Student:** signs in with Google or email/password; reads, searches, filters, sorts, and copies notices; views attached photos.
- **Administrator:** an account whose email is in the existing `ADMIN_EMAILS` allowlist; manages notices, photos, and registered user records.

The UI allowlist is not a substitute for backend authorization. Actual deployed Firestore rules must be verified before claiming that admin access is secured server-side.

## Product principles

- Preserve existing accounts, Firestore records, and working administration features.
- Give notices a direct, readable page and durable URL.
- Use restrained Academia colors and an editorial institutional layout.
- State the student-project disclosure accurately.
- Treat backend rules and Firebase configuration as security boundaries; UI hiding alone does not authorize an operation.

## Functional requirements

### Authentication and profiles

- Support Google sign-in, email/password sign-in, account creation, and password reset.
- Create or update the signed-in user's `users/{uid}` profile and observe profile changes.
- Blocked non-admin profiles cannot enter the notice portal.
- Support SMS multi-factor enrollment and sign-in challenge in the client when Firebase Identity Platform MFA is enabled and the account has a verified email. Availability depends on Firebase project configuration.
- Users can review/remove an enrolled SMS factor; recent-login and reauthentication requirements must be communicated.

### Student notice access

- Keep notices behind the current authentication gate.
- Show a short latest-notice feed on the home page and link to `/notices`.
- At `/notices`, display the archive with search, categories, date sorting, photo filtering, and pinned/important notices.
- At `/notices/:id`, display the full notice, category, publication date, description, photos, supported document/attachment links, and related notices.
- Support direct navigation, browser history, and refresh on notice URLs.
- Allow copying notice text. Photo attachments can be opened in the lightbox.

### Administrator

- Create, edit, and delete notices.
- Mark notices as important/pinned.
- Upload, compress, order, caption, frame, remove, and manage up to six notice photos; add external image URLs.
- View and manage registered user records, block/unblock users, remove records, search users, and export CSV.
- Receive optional Gmail notifications after notice/photo changes and open Gmail compose links.

### Institutional pages and visual experience

- Keep the actual college logo and an understated institutional header.
- Provide a useful home page, an editorial notice archive, individual reading pages, college/portal information, and a professional footer.
- The design source of truth is [DESIGN.md](./DESIGN.md). The new design removes the prior oversized slogan/counter and glass panel.
- Mobile navigation, reading, filtering, upload, and admin controls must remain usable.

## Non-functional requirements

- React/Vite remains the frontend; Firebase Auth and Firestore remain the backend.
- Do not duplicate collections or migrate document shapes without an approved migration plan.
- Provide keyboard access, visible focus, semantic headings, labels, meaningful image alternatives, and reduced-motion support.
- Avoid putting credentials or service-account secrets in browser code. Firebase web configuration is client configuration; database access must be controlled by Firestore rules.
- Preserve failure messages for Firebase and external notification operations.
- Direct routes must resolve through Vercel's SPA rewrite.

## User journeys

### Student reads a notice

1. Student signs in with Google or email/password.
2. The app loads the user's profile and observes the notices collection.
3. Student opens the notice archive, searches or filters, and follows a notice link.
4. The notice is read on its own route; its photo may be opened in the lightbox.

### Administrator publishes a notice

1. Allowlisted administrator signs in.
2. Administrator opens the Admin Portal and enters title, category, summary, and description.
3. Administrator optionally pins the notice and uses the Photo Portal/uploader.
4. The app compresses uploaded photos, writes to the existing `notices` collection, and optionally sends a FormSubmit notification.

### Administrator manages a user

1. Administrator opens Registered Users.
2. Administrator searches by name/email and blocks, unblocks, removes a profile record, or exports the list.
3. Blocking is reflected by the user's real-time profile listener. Removing the profile record does not delete the Firebase Authentication identity.

## Security requirements

- The client-side `ADMIN_EMAILS` list only controls presentation. Firestore rules must independently authorize admin reads/writes.
- The repository has `firestore.rules`, but its deployed status is unknown. It must be reviewed and deployed deliberately after validating compatibility with all current writes.
- The candidate rules require an MFA phone claim for admin access; Firebase SMS MFA requires Identity Platform configuration and verified email.
- Review external FormSubmit behavior and image URL trust before expanding integrations.
- Never claim security enforcement based on a UI state or local rules file alone.

## Future improvements (not current features)

- PDF/document upload workflow and storage model.
- Automated tests and browser-based regression coverage.
- App Check after registering an attestation provider and observing metrics.
- Server-side audit trail and robust operational monitoring.

## Acceptance criteria

- All existing auth, notice, photo, user-management, and notification flows remain available.
- The home page links to the archive; complete notices open on direct routes, not in a notice popup.
- Search, categories, sorting, photo filter, pinning, attachment indicators, and mobile layout work.
- The institutional design follows [DESIGN.md](./DESIGN.md) and uses the actual logo.
- Lint and production build pass; tests and manual checks are recorded in [TESTING.md](./TESTING.md).
- Firebase rule deployment state and MFA prerequisites are stated accurately.
