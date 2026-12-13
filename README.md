# Academia International College Digital Notice Board

The Digital Notice Board is a React web application for publishing and reading college announcements. It uses Firebase Authentication and Cloud Firestore, with administrative publishing tools and a Photo Portal.

## Start locally

```sh
npm install
npm run dev
```

Run `npm run lint` and `npm run build` before a release. See [docs/SETUP.md](./docs/SETUP.md) for setup details and [docs/README.md](./docs/README.md) for the full project documentation.

## Current capabilities

- Public notice browsing, search, categories, and notice detail pages
- Firebase email/password authentication and admin tools
- Notice creation, editing, deletion, and attachments
- Photo Portal, user management, Gmail compose links, and contact notification integration
- Firebase SMS multi-factor authentication flow in the client; enabling it requires Firebase Identity Platform configuration

## Security and deployment notes

Admin UI checks are not a substitute for Firestore Security Rules. Verify the rules deployed in the Firebase project before relying on admin protection. Local rule files and client-side configuration do not establish the state of remote Firebase settings. See [docs/AUTHENTICATION.md](./docs/AUTHENTICATION.md) and [docs/DEBUGGING.md](./docs/DEBUGGING.md).

The site is deployed on Vercel. Deployment protection, domains, and any automation bypass credentials are managed in the Vercel project settings. Never commit service-account credentials or private keys.
