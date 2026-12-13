# Academia Digital Notice Board

## What this project is

The Academia Digital Notice Board is a student-developed React website for browsing college announcements. Students sign in to read current notices, while allowlisted accounts see tools for publishing notices, managing notice photos, and managing user profiles. The portal describes itself as a student project and does not claim to be an official college-operated service.

The deployed site is configured at [noticeboard-blush.vercel.app](https://noticeboard-blush.vercel.app).

## Recent changes in this codebase

- Reworked the visual presentation into a restrained, editorial college notice portal with a responsive navigation bar, home page, archive, notice reading pages, about page, and footer.
- Added direct notice URLs and browser-history navigation for `/notices/:id`, along with the archive at `/notices` and information page at `/about`.
- Added notice search, category and photo filters, sort choices, important-notice highlighting, list/grid display, related notices, copy controls, and an image viewer.
- Added optional important/pinned notices and a dedicated Photo Portal for maintaining photo attachments.
- Added account-security UI for SMS multi-factor enrollment and sign-in challenges. These flows require Firebase project configuration and are not proof that MFA is enabled for the live project.
- Updated authentication error handling, photo behavior, institutional colors, and responsive page styling.
- Added project setup, design, architecture, database, authentication, and operations documentation under `docs/`.
- Adjusted the header to display the supplied Academia logo and keep navigation and account controls usable across screen widths.

## How the website works

### Pages and navigation

The React app reads the browser path and uses the History API. It does not use a router package.

- `/` shows the latest notices and portal introduction.
- `/notices` shows the searchable archive, filters, sorting, and important notices.
- `/notices/:id` opens an individual notice with its full text and attachments.
- `/about` explains the student project and how to contact or submit material.

Vercel rewrites these app paths to the single-page application entry point so direct links and page refreshes load correctly.

### Sign-in and profiles

Firebase Authentication provides Google sign-in, email/password sign-in, account creation, and password reset. The app listens for sign-in changes. For an authenticated user, it creates or updates a `users/{uid}` profile and listens for profile changes. A blocked profile is prevented from entering the notice experience.

The account-security panel and sign-in flow include SMS multi-factor support. To use it, the Firebase project must have the required Identity Platform/SMS MFA configuration, verified email accounts, and working phone verification. Check the Firebase Console before describing MFA as active.

### Notices and photos

Cloud Firestore is the source of truth for the `notices` and `users` collections. Signed-in users receive live notice updates through Firestore listeners. Notices can have a title, category, short summary, full description, timestamps, an important flag, and photo attachments.

Administrators can create, edit, and remove notices. Photo tools allow administrators to add, order, caption, frame, or remove attachments. Uploaded images are compressed in the browser and stored as inline data in notice documents; external image URLs are also supported. The current implementation does not use Firebase Storage, and Firestore's document-size limit constrains inline image data.

### Admin access and email

The client uses an email allowlist in `src/lib/noticeHelpers.js` to show admin controls. This is only a user-interface check. It does not secure database operations; Firestore Security Rules must independently authorize reads and writes. A candidate rules file exists in this repository, but its deployment status is unknown. Do not assume it is the active Firebase ruleset.

After a successful notice or photo write, the app may send a non-blocking notification request through FormSubmit. This is a third-party HTTP service, not direct SMTP or a Gmail API send. The app also provides links that open a pre-filled message in Gmail; a person must submit that message.

## How it is built

| Part | Technology | Role |
| --- | --- | --- |
| UI | React 19 | Renders the portal and interactive flows |
| Build and development | Vite 8 | Runs the local server and creates static production files |
| Styling | Tailwind CSS 4 and `src/index.css` | Provides utility classes, theme, responsive layout, and page styles |
| UI primitives | Local shadcn-style components with Radix | Buttons, forms, dialogs, tabs, cards, and alerts |
| Icons | Lucide React | Navigation and action icons |
| Authentication and database | Firebase Auth and Cloud Firestore | User sign-in, profiles, and notice data |
| Hosting | Vercel | Serves the production site and handles SPA rewrites and response headers |

The browser entry point is `src/main.jsx`, which mounts `src/App.jsx`. `App.jsx` owns the major page, auth, notice, and admin flows. `src/components/PhotoPortal.jsx` handles photo management; `src/lib/noticeHelpers.js` contains categories, formatting, and integration helpers; reusable UI pieces are in `src/components/ui/`. Firebase initialization is in `src/firebase.js`.

## Run and build locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Before a release, run:

```sh
npm run lint
npm run build
```

Vite writes production assets to `dist/`. The linked Vercel project builds and deploys the site from the repository. A Vercel deployment does not deploy Firebase Security Rules; Firebase rules are a separate backend change and must be reviewed and deployed separately.

## Project files

- `src/App.jsx` — application routes, sign-in, notice browsing, and admin UI
- `src/components/PhotoPortal.jsx` — notice photo uploader and admin photo manager
- `src/lib/noticeHelpers.js` — categories, date formatting, auth messages, and integrations
- `src/firebase.js` — Firebase client setup
- `src/index.css` — global theme and responsive page styles
- `public/logo.png` — supplied Academia logo used in the header
- `vercel.json` — SPA rewrites and response headers
- `firebase.json`, `firestore.rules` — local Firebase CLI rules configuration and candidate rules
- `docs/` — detailed product, design, architecture, setup, database, authentication, and maintenance notes

## Important operating notes

- Never commit Firebase service-account keys, private credentials, or deployment bypass tokens. The Firebase web app configuration in `src/firebase.js` is client configuration; Firestore rules still protect the data.
- Confirm the production Firestore rules and Firebase MFA settings in their consoles before relying on admin or MFA security claims.
- No automated test suite is configured in this repository. The current release checks are ESLint and the Vite production build.
- Vite may warn that the main JavaScript bundle exceeds its default 500 kB advisory threshold.
