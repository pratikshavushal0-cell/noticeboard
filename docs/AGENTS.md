# Coding Agent Instructions

## Before changes

1. Read this file and the relevant docs: `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, `FEATURE_DEVELOPMENT.md`, and `TESTING.md`.
2. Inspect the related source and current behavior before editing.
3. Make a short plan and keep the change scoped.

## Architecture constraints

- Keep React + Vite + Firebase Auth + Firestore unless the product owner explicitly changes direction.
- Reuse `src/components/ui/`, `PhotoPortal.jsx`, and current data helpers where appropriate.
- Do not add a router/dependency for convenience without demonstrating need; current routes use browser History API and Vercel rewrite.
- Do not create a second database, duplicate notice records, or silently migrate existing user/notice documents.
- Keep `App.jsx` changes incremental; it currently owns many flows and should not be wholesale replaced.

## Design constraints

- `DESIGN.md` is the visual source of truth.
- Use the supplied college logo. Do not invent institutional approval or replace its mark.
- Use navy/academic-blue/white/neutrals with restrained gold. Use glass only on selected compact panels/controls; never apply it across the whole page. Avoid excessive gradients, large marketing slogans, decorative counters, or generic SaaS cards.
- Preserve the student-project disclosure.
- Make mobile, keyboard, reduced-motion, contrast, and empty/error states part of feature work.

## Data and security rules

- Read `DATABASE.md` and inspect the live/local write path before changing schema or rules.
- `src/lib/noticeHelpers.js`'s admin allowlist is a UI check only. Never treat it as backend authorization.
- Do not deploy `firestore.rules` until the active production rules are known, local rules are validated against existing documents and all write flows, and a rollback plan exists.
- The candidate rules enforce second-factor auth for admin writes. Firebase MFA configuration is an external prerequisite; never claim it is active just because code exists.
- Never bypass authentication, put privileged secrets in browser code, log tokens, or read/print credential stores.
- Ask before destructive record deletion, schema migration, rules replacement, or disabling an external security control.

## Code conventions

- JavaScript JSX, ES modules, two-space indentation, single quotes, no semicolons (match existing files).
- Prefer named functions for handlers and accessible labels for form controls.
- Use existing `cn`, Button, Card, Dialog, Tabs, Alert, and Input primitives.
- Keep user-facing errors actionable and do not swallow a successful data write because email notification failed.
- Do not add mock content that appears to be production notices.

## Tests, docs, deployment

- No automated test suite currently exists. Do not claim manual tests that were not run.
- Run `npm run lint` and `npm run build` after implementation; add focused tests when the project has a configured test runner or a test is explicitly requested.
- Update relevant docs alongside behavior/schema/security changes.
- Do not deploy Firebase rules or Vercel production without explicit user authorization for that deployment. For Vercel, review the linked project and deployment target first.
- Report production deployment status, Firebase prerequisites, warnings, and untested flows clearly.
