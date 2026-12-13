# Setup and Installation

## Requirements

- Node.js version compatible with the locked Vite 8 release. The repository does not define `.nvmrc` or `engines`; select and document a supported local version before standardizing team environments.
- npm and the repository `package-lock.json`.
- A Firebase project with Authentication and Cloud Firestore configured for the app.
- Vercel CLI/account access only when deploying.

## Install and run locally

From the `announcement/` project directory:

```bash
npm ci
npm run dev
```

Vite prints the local development URL (normally `http://localhost:5173`). The Firebase web config currently lives in `src/firebase.js`; no `.env` setup is defined. Do not paste a service-account key or private credential into this frontend.

## Firebase setup

1. Create/select the existing Firebase project `noticeboard-b5dbf`; do not create a replacement database.
2. Register the web app and configure Authentication providers: email/password and Google.
3. Add local and production hostnames to Firebase Auth authorized domains.
4. Enable Cloud Firestore and verify actual Security Rules before using/deploying the app.
5. The client uses `users/{uid}` and `notices/{noticeId}`; see [DATABASE.md](./DATABASE.md).
6. SMS MFA requires Firebase Authentication with Identity Platform, SMS MFA enabled, allowed SMS regions, and verified emails. See [AUTHENTICATION.md](./AUTHENTICATION.md).

The checked-in `firestore.rules` is a candidate only. It accepts Photo Portal's `updatedBy` field, but must still be reviewed against the live rules and existing documents before any deployment.

## Check and build

```bash
npm run lint
npm run build
npm run preview
```

There is no `npm test` script currently.

The linked Vercel project's production environment-variable listing was checked and returned no variables. The current static client has no `import.meta.env` references; Firebase Web SDK configuration is in `src/firebase.js` and is not a service-account secret.

## Vercel deployment

The repository is already linked under `.vercel/` (ignored by Git) to the `noticeboard` project. `vercel.json` contains the `/about` and `/notices/*` SPA rewrites, Content-Security-Policy, and security headers.

```bash
npx vercel deploy --prod
```

Use the authenticated project owner account. Review the project target and deployment summary before publishing. Never commit `.vercel` credentials or protection bypass secrets. The project currently has a Protection Bypass for Automation created during deployment verification; revoke it in Project Settings → Deployment Protection if unused.

Vercel deployment does not deploy Firebase rules or enable Identity Platform MFA.

## Common setup issues

- `auth/unauthorized-domain`: add the hostname in Firebase Authentication settings.
- `auth/operation-not-allowed`: enable the requested provider in Firebase.
- Firestore permission errors: check actual Firebase rules and the signed-in identity; do not loosen rules blindly.
- MFA send errors: verify Identity Platform, SMS MFA, email verification, reCAPTCHA/authorized domains, and SMS region configuration.
- Direct detail URL returns 404: confirm the deployed Vercel rewrite in `vercel.json`.
- FormSubmit sends no email: verify FormSubmit activation/allowlisting and provider response; Firestore writes are designed to remain successful.
