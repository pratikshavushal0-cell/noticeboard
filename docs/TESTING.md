# Testing and verification

## Available checks

Run from the project root:

```sh
npm run lint
npm run build
```

These validate ESLint rules and create the production Vite bundle. They do not validate Firebase rules, provider configuration, real authentication, email delivery, or every browser interaction.

## Manual release checklist

- Check public home, About, notice archive, notice detail, login, and responsive navigation at desktop and mobile widths.
- Check notice search, category filtering, attachments, related notices, and empty/error/loading states.
- Check archive thumbnails with portrait posters and landscape photos; confirm full images stay bounded on detail and in the lightbox.
- With an authorized account, check notice create/edit/delete, user management, Photo Portal, and Gmail links.
- Verify email/password and configured MFA enrollment/sign-in using real test accounts.
- Verify live Firestore rules in Firebase Console or emulator before calling admin access secure.
- Confirm the production deployment and required Vercel protection settings in the Vercel project.
- Verify CSP behavior for Firebase email/Google authentication, reCAPTCHA, Google Fonts, FormSubmit, and externally linked notice images.

## Verification record

Current changes: `./node_modules/.bin/eslint .` passed; `./node_modules/.bin/vite build` passed. The production bundle is 994.51 kB minified and triggers Vite's 500 kB chunk warning. `git diff --check` passed. Starting the local Vite preview server failed with `listen EPERM` in the managed environment. No manual Firebase, email, or browser QA is recorded here.

The redesign was deployed to the Vercel production target (`dpl_EfNroYgjZVYhDoHxmgGW37dta1ec`) and reported `READY`, aliased to `https://noticeboard-blush.vercel.app/`. Read-only HTTP HEAD requests returned 200 for `/`, `/about`, `/notices`, and `/notices/example-id`; the responses included CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy headers. Vercel reported deployment protection as `vercel_authentication`. HTTP status does not verify client rendering or Firebase access. No authenticated browser-level production smoke test was performed.

## Reporting

Report the exact checks run and their outcome. Do not describe a build as proof of authentication or backend security. Record external configuration that could not be verified as unverified.
