# Software Architecture

## Verified stack

The current lockfile resolves the following direct dependencies (the package manifest uses caret ranges):

- React / React DOM `^19.3.1`
- Vite `^8.4.0`, React Vite plugin `^6.3.0`
- Tailwind CSS `^4.3.5`, `@tailwindcss/vite` `^4.3.5`
- Firebase JS SDK `^13.4.0`
- Radix Dialog/Tabs, shadcn-style local UI components, Lucide icons
- ESLint `^10.15.0`

There is no React Router dependency, server application, API route, test framework, TypeScript, or state-management library.

## Runtime architecture

```text
Browser
  ├─ React app (src/main.jsx → src/App.jsx)
  ├─ Firebase Authentication SDK ── Google + email/password
  ├─ Cloud Firestore SDK ─────────── users + notices listeners/writes
  └─ FormSubmit HTTP integration ─── optional notice/photo email

Vercel
  ├─ builds Vite static assets
  ├─ rewrites /notices/* to the SPA entry point
  └─ applies response security headers from vercel.json
```

## Folder map

```text
src/
  App.jsx                 application state, auth, routes, home/archive/detail/admin UI
  main.jsx                React root and global CSS entry
  firebase.js             Firebase app/Auth/Firestore initialization
  index.css               Tailwind theme, typography, global and page styling
  App.css                 legacy unused stylesheet (not imported by main.jsx)
  components/
    PhotoPortal.jsx       photo upload/compression UI and admin photo manager
    Reveal.jsx            IntersectionObserver reveal wrapper
    ui/                   local reusable button/card/dialog/form/tab primitives
  lib/
    noticeHelpers.js      categories, dates, image handling, auth messages, Gmail integration
    utils.js              clsx + tailwind-merge helper
public/                   logo and static assets
docs/                     project requirements and engineering documentation
```

## Startup and state flow

1. `src/main.jsx` mounts `<App />` in React Strict Mode and imports `index.css`.
2. `src/firebase.js` initializes the Firebase app, Auth, Firestore, and Google provider.
3. `onAuthStateChanged` selects the signed-in user. For a user, the app creates/updates `users/{uid}` if needed and subscribes to that profile.
4. The profile's `blocked` field gates normal notice access. Allowed users subscribe to `notices` ordered by `createdAt`; admins additionally subscribe to `users` ordered by `createdAt`.
5. `App.jsx` derives home/archive/detail/admin presentation and performs Firestore writes. `PhotoPortal.jsx` edits photo drafts and updates existing notice documents.

## Routing

Routing is implemented inside `App.jsx` with `window.location.pathname`, `history.pushState`, and `popstate`; it is not a router package. `/` is home, `/about` is the portal information page, `/notices` is the archive, and `/notices/:id` is a detail page. The `vercel.json` rewrite returns the SPA entry document for app URLs. Firebase authentication still gates portal content.

## Authentication and authorization

- Authentication uses Firebase Auth email/password and Google popup.
- Password reset uses Firebase's `sendPasswordResetEmail`.
- SMS MFA enrollment/challenge UI uses Firebase Auth multi-factor APIs. It requires Identity Platform SMS MFA to be enabled and verified email accounts. MFA availability has not been confirmed in Firebase Console.
- The client checks `ADMIN_EMAILS` to display admin features. This check can be modified in a browser and is not backend authorization.
- `firestore.rules` is present locally and `firebase.json` points to it. Its production deployment is unverified. Candidate rules gate admin records/writes on an SMS second-factor claim and accept Photo Portal's `updatedBy` string. Validate against live data/rules before deployment.

## Data and external service flow

- Firestore is the source of truth; no second database or storage bucket is used by the current app.
- Uploaded photos are resized/compressed client-side and stored as inline JPEG data URLs in notice documents. External photo URLs may also be stored.
- `notifyConnectedGmail` sends an optional JSON POST from the browser to FormSubmit. This is an external notification service, not Firebase or SMTP. The Firestore save is retained if this call fails.
- Gmail compose links are ordinary browser links to Google Mail.

## Error handling

- Auth errors are translated by `authMessage`.
- Notice and user listeners show local error states.
- Admin writes catch errors and show contextual messages.
- Gmail errors are caught and reported as non-blocking.
- Image errors/oversize photos are surfaced from the uploader.

## Deployment and environment

- Vite output is `dist/` and Vercel auto-detects the project.
- `.vercel/project.json` links the local checkout to the existing Vercel project; `.vercel/` is ignored.
- The Firebase web config is currently hard-coded in `src/firebase.js`; it is client config, not a service-account credential. No `.env.example` or server-side secret is present.
- Vercel rewrites and headers are in `vercel.json`, including the `/about` route, content security policy, and transport/browser security headers.
- `firebase.json` configures local Firestore rule deployment; deploying it affects the Firebase backend and must be reviewed separately from a Vercel deployment.

## Constraints and planned maintenance

- `App.jsx` combines several concerns and is a candidate for incremental component extraction, not a wholesale rewrite.
- No automated unit/e2e test suite exists yet.
- Direct asset chunk currently exceeds Vite's 500 kB warning threshold.
- Keep Firebase collections and existing document shapes compatible unless a migration is explicitly designed.
