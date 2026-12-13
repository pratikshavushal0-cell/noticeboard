# Authentication and Security

## Authentication methods in source

- Firebase email/password signup and sign-in.
- Google popup sign-in with a configured `login_hint` and account chooser.
- Firebase password reset email.
- Session listening with `onAuthStateChanged`.
- Optional user profile in `users/{uid}` with name/email/createdAt/lastLogin/blocked.

Password values are held in component state during form submission and are not written to Firestore.

## Profile and blocked-account behavior

After auth, the app reads/creates a user profile, updates `lastLogin`, then subscribes to the profile. A blocked non-admin account sees an access-disabled view and does not load notices in the UI. This UI behavior only becomes a security boundary if the live Firestore Rules also deny notice access for blocked users.

Removing a user profile does not delete its Firebase Auth identity; the app may recreate the profile at the next sign-in.

## Admin authorization

`src/lib/noticeHelpers.js` contains the current admin email allowlist. `App.jsx` uses it to show the admin controls and user query. Client-side checks are bypassable and cannot secure Firestore.

### Rules status

- A candidate `firestore.rules` exists in the repository.
- The deployed Firebase rules were not accessible for inspection in this checkout; local rules must not be described as active.
- Candidate rules require a phone second-factor claim for admin operations and have been updated to accept the Photo Portal's `updatedBy` string. Validate against existing records and test all operations before deploying.
- Do not loosen or replace the actual production rules without checking existing behavior and a rollback plan.

## SMS multi-factor authentication

The client has an account-security dialog to enroll/remove an SMS factor and handles `auth/multi-factor-auth-required` during password and Google popup sign-in. It uses Firebase `RecaptchaVerifier` and phone MFA assertions.

This is conditional implementation, not proof of active MFA. Firebase documentation requires Firebase Authentication with Identity Platform for SMS MFA and requires verified email addresses. Admin enforcement additionally depends on deploying rules that check the signed-in second-factor claim. Verify Firebase Console configuration and test both providers before saying MFA is enabled.

The UI supports requesting another code and translates incorrect, expired, and rate-limited SMS errors into actionable messages. There is no self-service recovery-code flow if a user loses their phone. Do not roll out required MFA broadly until the account recovery procedure is operational and tested.

SMS uses a phone number processed by Google and may incur SMS costs. Ask for consent and provide a usable recovery path before broad rollout.

## Firebase configuration and secrets

The browser Firebase config in `src/firebase.js` contains project identifiers and an API key. These are client-side app configuration, not a Firebase Admin SDK service-account secret. Protect data with Firebase Auth and Firestore rules. Never add service-account JSON, private API secrets, access tokens, or Vercel bypass values to `src/`, docs, or Git.

Notice and profile values are rendered through React text nodes; there is no `dangerouslySetInnerHTML` path. Registered-user CSV cells are quoted and formula-prefixed text is escaped before export.

## Vercel protection note

A Vercel CLI production verification created one Protection Bypass for Automation entry on the linked project. It is not committed to the repository. Revoke it in Vercel Project Settings → Deployment Protection if it is not intended for CI/automation.

## Security review checklist

- [ ] Inspect actual deployed Firestore rules.
- [ ] Reconcile rules with all fields written by `App.jsx` and `PhotoPortal.jsx` (including `updatedBy`).
- [ ] Confirm students cannot list users or write notices.
- [ ] Confirm blocked users cannot read notices through direct SDK calls.
- [ ] Confirm admin write/list paths require backend authorization.
- [ ] Enable Identity Platform SMS MFA and verify email prerequisite.
- [ ] Test MFA enrollment, sign-in challenge, retries, factor removal, and recovery.
- [ ] Revoke unused Vercel bypass.
- [ ] Monitor auth/rules failures after any security rollout.
