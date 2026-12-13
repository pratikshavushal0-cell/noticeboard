# API and Service Integration Documentation

## API surface

The frontend has no custom REST server or Vercel Functions. Its backend operations use the Firebase Web SDK directly. The only direct external HTTP request in application code is the optional FormSubmit notification request.

## Firebase Authentication SDK operations

| User action | SDK operation |
| --- | --- |
| Email/password signup | `createUserWithEmailAndPassword(auth, email, password)` |
| Email/password login | `signInWithEmailAndPassword(auth, email, password)` |
| Google login | `signInWithPopup(auth, googleProvider)` |
| Password reset | `sendPasswordResetEmail(auth, email)` |
| Logout | `signOut(auth)` |
| Session tracking | `onAuthStateChanged(auth, callback)` |
| SMS MFA | `multiFactor`, `PhoneAuthProvider`, `PhoneMultiFactorGenerator`, `RecaptchaVerifier`, and `getMultiFactorResolver` |
| MFA email prerequisite | `sendEmailVerification(user)` |

MFA requires Firebase Authentication with Identity Platform, SMS MFA configuration, allowed domains/regions, and verified email. Project-level activation has not been verified. Phone SMS may incur provider charges.

## Firestore SDK operations

- Reads use `getDoc`, `onSnapshot`, `collection`, `doc`, `query`, and `orderBy`.
- Notice publish uses `addDoc(collection(db, 'notices'), payload)`.
- Notice edit and Photo Portal save use `updateDoc(doc(db, 'notices', id), payload)`.
- Notice/user deletion uses `deleteDoc`.
- Blocking uses `updateDoc(doc(db, 'users', uid), { blocked })`.
- Signup/profile initialization uses `setDoc`; login refreshes `lastLogin` with `serverTimestamp()`.

The exact authorization applied to these operations is determined by the rules deployed in Firebase, which are not available in this repository. The checked-in candidate rules are described in [DATABASE.md](./DATABASE.md).

## Gmail compose links

`buildGmailComposeUrl` creates a browser navigation URL to Gmail compose with `to`, `subject`, and optional `body` query values. It does not send an email itself.

## FormSubmit notification endpoint

`notifyConnectedGmail` posts JSON from the browser to:

```text
POST https://formsubmit.co/ajax/pratikshacsit083@academiacollege.edu.np
Content-Type: application/json
Accept: application/json
```

The JSON body includes action, notice title/category/summary, photo count, publishing email, connected address, and a client timestamp; FormSubmit-specific `_subject`, `_template`, and `_captcha` values are also sent. The operation is called after a Firestore write and caught on failure, so a notification failure does not roll back the notice/photo save. FormSubmit activation/configuration and delivery guarantees are external to this repo.

## Error handling and limits

- Auth codes are converted to user-facing text by `authMessage`.
- Firestore errors are caught at UI boundaries and shown in admin/feed states.
- FormSubmit returns `{ sent, reason/message }`; its errors are non-blocking.
- No custom API rate limiter is implemented. Firebase/Auth quotas and the external provider's policies apply.
- Never place Firebase service-account credentials in frontend files. The current Firebase web config is intentionally client-side; data protection must be done with rules and Firebase configuration.
