# Project Implementation Plan

## Current baseline

The project is a student-developed, single-page React/Vite app using Firebase Authentication and Cloud Firestore. It already has Google/email authentication, password reset, real-time profile/notices listeners, admin notice CRUD, compressed photo uploads, a Photo Portal, registered-user management, block/unblock, CSV export, Gmail compose links, and best-effort FormSubmit email notifications.

The app already has history-based `/notices` and `/notices/:id` routes, archive search/filter/sort, important notices, and full-page detail views. These routes remain behind existing sign-in. Authentication and all Firestore data must be preserved.

## Work completed before this plan

- College branding/logo retained; an external college photo was removed.
- Header now displays the provided logo with the college name beside it.
- SMS MFA enrollment/sign-in UI was added to the client.
- Local Vercel headers and Firestore rules files were added.
- A production Vercel deployment was created and aliased to `noticeboard-blush.vercel.app`.
- Lint and production build pass in the current source baseline.

These items do **not** mean that Firebase MFA is activated or the checked-in rules are deployed. A Vercel CLI verification command created a Protection Bypass for Automation entry; revoke it in Vercel project settings if it is not required.

## Findings requiring attention

1. `firestore.rules` is local-only/unverified. The actual Firebase ruleset must be inspected before replacement.
2. Local candidate rules whitelist notice fields and accept Photo Portal's `updatedBy`; production rule compatibility is still unknown.
3. Admin MFA requires Firebase Identity Platform, SMS MFA configuration, and verified email. Those console settings have not been inspected/changed.
4. Notice content is currently behind sign-in; retain unless public access is explicitly decided.
5. `/about` is now a dedicated portal information route and has an explicit Vercel rewrite for direct loads.
6. `App.jsx` is large and owns state, auth, routing, and multiple screens. Refactor only after behavior is protected by tests.
7. No automated test runner or browser regression suite is configured.

## Phases

### Phase 0 — Documentation (complete)

- Inspect actual source/configuration and create the documentation set.
- Mark remote Firebase state and untested flows accurately.

The required documentation set is present under `docs/`, with the developer entry point in the root `README.md`.

### Phase 1 — Institutional visual redesign (complete)

- Replace the current slogan/counter hero and remove glassmorphism.
- Use a quiet campus identity, logo, information-first heading, concise intro, and clear archive action.
- Standardize archive rows, detail reading measure, About information, login, admin, and footer using `DESIGN.md`.
- Keep student-project disclosure and no unapproved college claims.

Previously implemented: the institutional home hero, dedicated `/about` page, and removal of the external hero image/counter. The new refinement is tracked below.

### Phase 1b — Updated visual and image refinement (complete)

- Restore the college name beside the existing logo.
- Align colors to navy, academic blue, white, neutrals, and muted gold.
- Apply restrained glass only to selected controls/informational surfaces.
- Clamp archive images to consistent thumbnails while keeping original notice attachments and the image viewer intact.
- Update the hero copy and Gmail submission instructions to match the latest brief.

The current source includes the logo/name header, navy/blue/gold tokens, selective glass, compact mobile navigation, bounded notice thumbnails, attachment indicators, expanded Gmail submission guidance, MFA resend/error states, and CSV formula-injection escaping. Recheck all these changes with the current testing run before release.

### Phase 2 — Route and page validation

- Confirm `/`, `/notices`, `/notices/:id`, and an About route if implemented.
- Verify direct load, browser back/forward, refresh, unknown IDs, and Vercel rewrite.
- Keep full notice content out of dialogs.

### Phase 3 — Security review

- Obtain/inspect actual Firebase rules before replacing them.
- Reconcile all fields written by the app (`updatedBy` in particular) with validation rules.
- Confirm Identity Platform/MFA prerequisites; test enrollment and both password/Google challenges.
- Confirm blocked profile rule behavior and admin list query behavior.
- Revoke unused Vercel automation bypass.

Do not claim Identity Platform MFA is active or deploy candidate rules without access to the Firebase project and successful tests. Reconcile candidate field validation with actual write payloads first.

### Phase 4 — QA and release (partial)

- Complete `TESTING.md` manual matrix, including student/admin accounts and device widths.
- Run lint/build and regression checks.
- Deploy the verified Vercel build (the user authorized production deployment) and verify the production alias, direct routes, and headers.

Vercel production deployment completed and reports READY at `https://noticeboard-blush.vercel.app/` (deployment `dpl_EfNroYgjZVYhDoHxmgGW37dta1ec`). Read-only direct-route requests returned HTTP 200. Firebase rules and MFA were not changed. Browser-based student/admin verification remains outstanding; see `TESTING.md`.

## Risks and dependencies

- Changing Firestore rules can deny existing users/admin actions. The rules file cannot be treated as safe to deploy until each current write is tested.
- SMS MFA depends on Firebase project billing/Identity Platform and account email verification.
- Production auth cannot be validated without test/student/admin credentials.
- FormSubmit delivery and Vercel account settings are external dependencies.

## Completion criteria

- Documentation matches runtime and clearly distinguishes configured from unconfigured services.
- Visual design follows `DESIGN.md` across login, home, archive, detail, About, and admin.
- Existing Firebase auth, notice/photo/user-management workflows remain functional.
- Backend admin security has been checked against actual deployed rules and MFA is tested when enabled.
- Lint/build and manual QA are recorded; production deployment is confirmed.
