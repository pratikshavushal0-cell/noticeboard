# Debugging guide

## Local startup and build

1. Confirm the Node.js version is supported by the installed Vite version.
2. Install dependencies with `npm install` when needed.
3. Start the local app with `npm run dev` and read the terminal output for compile errors.
4. Run `npm run lint` and `npm run build` to isolate source and bundling errors.

## Firebase authentication

- Check that the browser's authorized domain and the current origin are configured in Firebase Authentication.
- Confirm the provider used by the account is enabled and the account exists in the expected Firebase project.
- SMS multi-factor authentication requires the Firebase Identity Platform configuration and verified email described in [AUTHENTICATION.md](./AUTHENTICATION.md).
- Inspect browser console errors for MFA enrollment, reCAPTCHA, quota, or SMS provider failures. Do not expose verification codes or tokens in logs.

## Firestore access

- Inspect the failing operation, collection path, and the signed-in user's claims/UID.
- Check deployed Firestore rules in Firebase Console or the emulator. A local `firestore.rules` file does not prove those rules are deployed.
- Compare fields written by the app with rule validation. In particular, notice edits include `updatedBy`.
- Do not loosen production rules to work around a permission error without reviewing the data model and admin authorization.

## Deployment

- Review Vercel build output and confirm the intended project and production alias.
- Check Vercel Deployment Protection separately for production and preview deployments.
- A Protection Bypass for Automation credential was created during prior deployment verification; revoke it in Vercel project settings if it is no longer needed.
- Client Firebase configuration is public by design; never put service account credentials or private keys in client code.
