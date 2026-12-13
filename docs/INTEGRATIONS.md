# External Integrations

## Firebase Authentication

- Provider: Firebase Auth in `src/firebase.js`.
- Methods: Google popup, email/password, password reset, session observer.
- Google `login_hint` prepopulates the connected notice desk email and requests account selection.
- MFA: client SMS enrollment/challenge is present. Identity Platform and Console configuration remain external prerequisites.
- No Auth server/admin SDK is in the repository.

## Cloud Firestore

- Project ID in client config: `noticeboard-b5dbf`.
- Collections: `users` and `notices`.
- Real-time listeners deliver profile/notices/user-list changes.
- `firebase.json` points to local `firestore.rules`, but no production rule deployment has been confirmed.

## Google Sign-In and Gmail

- Google identity is provided by Firebase Auth's `GoogleAuthProvider`.
- Gmail compose URLs open Google Mail in a new browser tab. They do not send automatically.
- Connected destination: `pratikshacsit083@academiacollege.edu.np`.

## FormSubmit notification

- Optional AJAX POST to FormSubmit follows notice/photo writes.
- Payload includes action/title/category/summary/photo count/actor email/timestamp.
- Errors are caught and do not undo the Firestore save.
- Activation, spam handling, delivery, and retention are controlled by FormSubmit and the connected mailbox; they are not verified by this source tree.

## Vercel

- Hosts the Vite static production build.
- Existing linked project name: `noticeboard`; production alias: `https://noticeboard-blush.vercel.app/`.
- `vercel.json` configures SPA rewrites for `/about` and `/notices/*`, a Content-Security-Policy, and HTTP security headers. Direct route responses and delivered headers were checked after deploy. Auth redirects, reCAPTCHA, and external image loading remain unverified in a browser after CSP changes.
- Firebase setup/rules are not deployed by a Vercel release.
- A Protection Bypass for Automation was created by the Vercel CLI during production verification; remove it if not needed.

## Other integrations

No other app-side service/API integration was found. `lucide-react`, Radix, and local UI components are frontend libraries, not external runtime services.
