# Academia Digital Notice Board — Complete Technical & Presentation Guide

> **Project Name:** Academia Digital Notice Board  
> **Institution:** Academia International College (Gwarko Chowk, Lalitpur-7, Nepal)  
> **Live Production URL:** [https://noticeboard-blush.vercel.app](https://noticeboard-blush.vercel.app)  
> **Connected Gmail Desk:** `pratikshacsit083@academiacollege.edu.np`  
> **Project Type:** Student-developed Full-Stack Web Portal (React + Firebase + Tailwind CSS + shadcn/ui + Vercel)

---

## 1. Project Overview & Problem Statement

### What Problem Does It Solve?
Traditional college notice boards rely on physical paper pinboards or scattered messaging groups where important circulars (exam routines, holiday announcements, admission deadlines, and event notices) are easily missed or buried.

### Solution
The **Academia Digital Notice Board** provides a centralized, real-time, role-based web portal where:
- **Students** can log in securely, search and filter notices by category or attached photos, sort by date or media, read full circulars, zoom into attached photos without cropping, and copy notice details in one click.
- **Administrators** can publish, edit, and delete notices, attach and manage up to 6 optimized photos per notice via the **Photo Portal**, manage registered student accounts (block/unblock, remove records, export CSV), and receive automatic notifications at `pratikshacsit083@academiacollege.edu.np`.

---

## 2. Tech Stack & Dependencies

Defined in `package.json`:

| Layer | Technology / Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | `react`, `react-dom` | `^19.3.1` | Component-based single-page application |
| **Build Tool** | `vite`, `@vitejs/plugin-react` | `^8.4.0`, `^6.3.0` | Fast development server and production bundler |
| **Styling** | `tailwindcss`, `@tailwindcss/vite` | `^4.3.5` | Utility-first CSS framework (Tailwind v4) |
| **UI Components** | shadcn/ui pattern + `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-slot` | `^1.3.1`, `^1.2.1`, `^1.5.0` | Accessible modals, tabs, and composable buttons |
| **Styling Utilities** | `class-variance-authority`, `clsx`, `tailwind-merge` | `^0.7.1`, `^2.1.1`, `^3.7.3` | Variant-driven components and safe Tailwind class merging |
| **Icons** | `lucide-react` | `^1.85.0` | Consistent, crisp vector icons |
| **Backend (BaaS)** | `firebase` (Auth + Cloud Firestore) | `^13.4.0` | Authentication, real-time database sync, user profiles |
| **Linting** | `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` | `^10.15.0` | Code quality and React Hooks enforcement |
| **Hosting** | Vercel (`noticeboard-blush.vercel.app`) | — | Production CDN & HTTPS deployment |

---

## 3. Project Folder & File Structure

```text
announcement/
├── index.html                  # Document head, favicon (/logo.png), page title
├── package.json                # Dependencies and npm scripts (dev, build, lint, preview)
├── vite.config.js              # Vite plugins (react, tailwindcss) and '@/' path alias
├── eslint.config.js            # ESLint flat config (JS, React Hooks, React Refresh)
├── public/
│   ├── logo.png                # Navbar & favicon college logo
│   └── footer-logo.png         # Footer college logo
└── src/
    ├── main.jsx                # React root mount (<StrictMode><App /></StrictMode>)
    ├── index.css               # Tailwind v4 theme variables, base rules, and keyframe animations
    ├── firebase.js             # Firebase app init, Auth, Firestore, and GoogleAuthProvider
    ├── App.jsx                 # Main application shell, state, auth screens, notice feed, admin dashboard, dialogs
    ├── lib/
    │   ├── utils.js            # cn() utility (clsx + tailwind-merge)
    │   └── noticeHelpers.js    # Constants, category colors, date formatting, image compression, Gmail sync
    └── components/
        ├── PhotoPortal.jsx     # NoticePhotoUploader & NoticePhotoPortal components
        ├── Reveal.jsx          # IntersectionObserver scroll-reveal wrapper
        └── ui/                 # Reusable shadcn/ui components
            ├── alert.jsx
            ├── badge.jsx
            ├── button.jsx
            ├── card.jsx
            ├── dialog.jsx
            ├── input.jsx
            ├── label.jsx
            ├── separator.jsx
            ├── tabs.jsx
            └── textarea.jsx
```

---

## 4. Architecture & Application Flow

### Five-Screen State Machine (`src/App.jsx`)
The application renders cleanly based on authentication and account status:

1. **Screen 1 — Auth Initialization (`!authReady`)**: Displays a centered loading card while Firebase checks if a user session exists via `onAuthStateChanged`.
2. **Screen 2 — Login / Sign Up / Password Reset (`!user`)**:
   - **Continue with Google (Gmail)** button (`signInWithPopup(auth, googleProvider)`), pre-hinted for `pratikshacsit083@academiacollege.edu.np`.
   - **Email & Password** tabs (`login` / `signup`) plus **Forgot Password** (`reset` via `sendPasswordResetEmail`).
   - Sign-up requires full name, valid email, password (min 6 chars), and a data-storage consent checkbox (`agree`).
3. **Screen 3 — Profile Sync (`!isProfileReady`)**: Waits for the user's Firestore document (`users/{uid}`) to load or be created.
4. **Screen 4 — Blocked Account (`blocked && !isAdmin`)**: If an admin disables a user's access (`blocked: true`), notices are hidden and an "Access disabled" card is shown.
5. **Screen 5 — Main Notice Portal & Admin Portal**:
   - **Home View (`view === 'home'`)**: Institutional hero banner + live Portal Summary card + Notice Feed (search, filters, sorting, Grid/List toggle) + About & Gmail Desk card + Footer.
   - **Admin View (`view === 'admin' && isAdmin`)**: Tabbed portal with **Notices**, **Photo Portal**, and **Registered Users**.

---

## 5. Firebase & Data Model Logic

### Firebase Initialization (`src/firebase.js`)
- Connects to Firebase project `noticeboard-b5dbf`.
- Exports `auth = getAuth(app)`, `db = getFirestore(app)`, and `googleProvider = new GoogleAuthProvider()`.
- Configures `googleProvider.setCustomParameters({ login_hint: 'pratikshacsit083@academiacollege.edu.np', prompt: 'select_account' })`.

### Firestore Collections

#### 1. `users/{uid}`
Created on sign-up (`setDoc`) or automatically initialized/updated on login (`getDoc` + `updateDoc` / `setDoc`).
- `name` (`string`): User's full name
- `email` (`string`): Lowercased email address
- `createdAt` (`Timestamp`): Server timestamp when account was created
- `lastLogin` (`Timestamp`): Updated on each sign-in
- `blocked` (`boolean`, optional): Managed by admins to disable access

#### 2. `notices/{noticeId}`
Watched in real time via `onSnapshot(query(collection(db, 'notices'), orderBy('createdAt', 'desc')))`.
- `title` (`string`): Notice headline
- `category` (`string`): One of `Academic`, `Examination`, `Events`, `Holidays`, `Admissions`, `General`
- `shortDescription` (`string`): Summary displayed on notice cards
- `description` (`string`): Full circular body displayed in the detail dialog
- `photos` (`array` of objects): Up to 6 attached photos per notice:
  - `id` (`string`): Unique client-generated ID
  - `url` (`string`): Compressed base64 JPEG data URL or external `https://` URL
  - `caption` (`string`): Optional photo caption
  - `name` (`string`): Original file name or `'Linked image'`
  - `framing` (`'portrait' | 'center' | 'full'`): Controls crop/fit behavior
  - `addedAt` (`string`): ISO timestamp
  - `isExternal` (`boolean`): Distinguishes uploaded files from pasted URLs
- `coverImage` (`string`): URL of `photos[0]`
- `connectedGmail` (`string`): `'pratikshacsit083@academiacollege.edu.np'`
- `publishedBy` (`string`): Email of the admin who saved the notice
- `createdAt` / `updatedAt` (`Timestamp`): Server timestamps

### Role-Based Access Control
In `src/lib/noticeHelpers.js`:
```js
export const CONNECTED_GMAIL = 'pratikshacsit083@academiacollege.edu.np'

export const ADMIN_EMAILS = [
  CONNECTED_GMAIL,
  'pratikshavushal69@gmail.com',
  'pratikshavushal0@gmail.com',
]
```
`isAdmin` checks whether the signed-in user's lowercased email is in `ADMIN_EMAILS`. Non-admin users never see Admin/Photo Portal controls and cannot trigger admin queries.

---

## 6. Key Modules & Coding Logic Explained

### A. Notice Search, Filtering, Sorting & Layout Alignment (`src/App.jsx`)
- **Filtering Pipeline (`filteredNotices`)**:
  1. **Text Search**: Case-insensitive match across `title`, `shortDescription`, and `description`.
  2. **Category Filter**: `'All'` or one of the 6 categories (`Academic`, `Examination`, `Events`, `Holidays`, `Admissions`, `General`), with live count badges (`categoryCounts`).
  3. **Media Filter**: `onlyWithPhotos` toggle showing only notices with `photos.length > 0`.
- **Sorting (`sortBy`)**:
  - `newest`: Descending by `createdAt.toMillis()`
  - `oldest`: Ascending by `createdAt.toMillis()`
  - `photos`: Notices with more photos ranked first, then newest
- **Uniform Grid Alignment (`layoutMode === 'grid'`)**:
  - Uses `grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3`.
  - Every card uses `flex h-full flex-col`, fixed 2-line title height (`line-clamp-2 min-h-[3rem]`), fixed 3-line summary height (`line-clamp-3 min-h-[3.75rem]`), and `mt-auto` on `CardFooter` so badges, titles, summaries, and bottom action bars align horizontally across every row.
- **Row List Mode (`layoutMode === 'list'`)**:
  - Displays all notices in a clean horizontal table-like list with thumbnail, category badge, date, photo count, and `Read notice` button.

### B. Photo Portal & Client-Side Image Compression (`src/components/PhotoPortal.jsx`, `src/lib/noticeHelpers.js`)
To work reliably without requiring separate Firebase Storage bucket rules or paid storage tiers:
1. **Canvas Compression (`compressImageFile`)**:
   - Reads selected files via `FileReader` and loads them into an `HTMLImageElement`.
   - Scales the longer dimension down to a maximum of `1200px` while preserving aspect ratio.
   - Draws onto an offscreen `<canvas>` and exports JPEG (`quality: 0.8`, stepping down to `0.65` if over `260 KB`).
2. **Firestore Size Guard (`MAX_INLINE_BYTES = 720 * 1024`)**:
   - `estimatePhotosBytes` totals inline image byte lengths before adding new photos, keeping every Firestore document safely below Firestore's 1 MB document limit.
   - Up to **6 photos** per notice, plus unlimited external `http://` or `https://` image URLs.
3. **Face-Safe Photo Framing (`getPhotoImageClass`)**:
   - Notice cards use an `aspect-[4/3]` container instead of a narrow `16:9` strip.
   - Default `'portrait'` framing uses `object-cover object-[50%_15%]` so upper-body portraits and faces are not sliced off at the top.
   - Admins can toggle each photo between **Face / Top** (`portrait`), **Center** (`center`), and **Full Photo** (`full` → `object-contain bg-slate-100`).
   - Inside the **Notice Detail Dialog** and **Lightbox**, images render with `object-contain` (`max-h-[420px]` / `max-h-[76vh]`) so 100% of every photo is visible without any cropping.
4. **Standalone Photo Portal Tab (`NoticePhotoPortal`)**:
   - Select any existing notice, drag-and-drop or paste image URLs, edit captions, set the cover photo (moves it to index `0`), save directly to Firestore (`updateDoc`), and browse the **All Attached Notice Photos** gallery.

### C. Automatic Gmail Connection (`pratikshacsit083@academiacollege.edu.np`)
1. **Admin & Login Integration**: `pratikshacsit083@academiacollege.edu.np` is an authorized admin email and the default `login_hint` for Google Sign-In.
2. **Automatic Notification Dispatch (`notifyConnectedGmail`)**:
   - When `autoSyncGmail` is enabled (on by default), publishing a notice, editing a notice, or saving photos in the Photo Portal sends a structured POST request to `https://formsubmit.co/ajax/pratikshacsit083@academiacollege.edu.np` with the action type, notice title, category, summary, photo count, and timestamp.
   - Runs non-blocking (`try/catch`) after the Firestore write succeeds so offline or unactivated states never interrupt saving notices.
3. **Direct Gmail Compose Links (`buildGmailComposeUrl`)**:
   - Generates `https://mail.google.com/mail/?view=cm&fs=1&to=pratikshacsit083@academiacollege.edu.np...` links in the Portal Summary card, About section, Photo Portal header, and Footer.

### D. UI/UX Design, Smooth Scrolling & Animations (`src/index.css`, `src/components/Reveal.jsx`, `src/App.jsx`)
- **Color Palette**:
  - Neutral light canvas `#f8fafc`, crisp white `#ffffff` cards, neutral `#e2e8f0` / `#cbd5e1` borders, `#0f172a` / `#334155` / `#64748b` typography.
  - Institutional accents: Deep Indigo `#160f3a` (header band & footer), Primary Violet `#6d28d9`, Accent Gold `#ffc83d`, and 6 distinct category badge tokens (`CATEGORY_STYLES`).
- **Scroll Architecture**:
  - `html { scroll-behavior: smooth; scroll-padding-top: 88px; }` prevents the sticky header from overlapping section anchors.
  - Passive `scroll` listener throttled with `window.requestAnimationFrame` drives:
    - Live **2px reading progress bar** below the navbar (`scrollState.progress`)
    - Navbar shadow elevation (`scrollState.y > 10`)
    - Floating **Back to Top** button (`scrollState.y > 420`)
- **IntersectionObserver Scroll Reveal (`Reveal`)**:
  - Watches cards and sections with `threshold: 0.06` and `rootMargin: '0px 0px -28px 0px'`, animating `opacity` and `translateY(16px -> 0)` over `500ms cubic-bezier(0.22, 1, 0.36, 1)` with staggered card delays (`Math.min(index, 5) * 45ms`).
  - Honors `@media (prefers-reduced-motion: reduce)` by disabling transitions and animations automatically.
- **Interactive Modals & Keyboard Support**:
  - `Dialog` components animate smoothly on open (`modal-fade-in`, `modal-pop-in`).
  - **Copy Notice** copies formatted title, category, date, and body via `navigator.clipboard.writeText`.
  - **Lightbox** supports Previous/Next buttons plus `ArrowLeft` / `ArrowRight` keyboard navigation and `Escape` to close.

---

## 7. Build, Linting & Deployment Setup

### Configuration Highlights
- **`vite.config.js`**: Enables `@vitejs/plugin-react`, `@tailwindcss/vite`, and resolves `@` to `./src`.
- **`eslint.config.js`**: Uses `@eslint/js`, `eslint-plugin-react-hooks` (including `set-state-in-effect` check), and `eslint-plugin-react-refresh`.
- **Commands**:
  - `npm run dev` — Start local Vite dev server
  - `npm run lint` — Run ESLint across all `.js` and `.jsx` files
  - `npm run build` — Output optimized production bundle to `dist/`
  - `npx vercel --prod --yes` — Deploy to Vercel (`https://noticeboard-blush.vercel.app`)

---

## 8. Presentation Slide Outline (Ready to Present)

### Slide 1: Title Slide
- **Title:** Academia Digital Notice Board
- **Subtitle:** A Real-Time College Notice & Photo Portal
- **Details:** Academia International College · Student Project · Live URL: `noticeboard-blush.vercel.app`

### Slide 2: Problem & Objective
- Paper notice boards and chat groups lose important announcements.
- **Goal:** Build a real, accessible, searchable digital portal for students and admins with photo circulars and Gmail integration.

### Slide 3: Technology Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, shadcn/ui (Radix Primitives), Lucide React.
- **Backend:** Firebase Authentication (Email/Password + Google OAuth) & Cloud Firestore (real-time listeners).
- **Hosting:** Vercel Production CDN.

### Slide 4: System Architecture & Auth Flow
- Explain the 5-state app flow (`Loading` → `Login/Signup` → `Profile Sync` → `Blocked Check` → `Student Board / Admin Portal`).
- Highlight role-based access (`ADMIN_EMAILS` + `users` collection `blocked` flag).

### Slide 5: Student Experience (Notice Board UI/UX)
- Aligned equal-height card grid + Row List toggle.
- Live search, category pills with counters, `With Photos` filter, and sorting (`Newest`, `Oldest`, `Photos first`).
- Smooth scroll progress bar, `IntersectionObserver` reveal animations, and one-click **Copy Notice**.

### Slide 6: Notice Photo Portal & Smart Framing
- Upload up to 6 photos per notice (drag-and-drop or URL) with live canvas compression under Firestore's 1 MB limit.
- Face-safe `aspect-[4/3]` + `Face / Top`, `Center`, and `Full Photo` framing options + uncropped Detail Viewer & keyboard-navigable Lightbox.

### Slide 7: Gmail Automation (`pratikshacsit083@academiacollege.edu.np`)
- One-click Google Sign-In pre-linked to the college email.
- Automatic non-blocking email notification dispatch on notice/photo updates + direct Gmail Compose links.

### Slide 8: Admin Dashboard & User Management
- Create, edit, and delete notices from one form.
- Dedicated Photo Portal tab + Registered Users directory (search, Block/Unblock, remove record, CSV export).

### Slide 9: Live Demo & Future Scope
- Walk through logging in, filtering notices, opening a photo notice in the lightbox, and uploading a photo in the Admin Photo Portal.
- **Future Enhancements:** Firebase Storage for high-res PDF attachments, push notifications (FCM), and scheduled notice auto-expiry.

---

## 9. Expected Viva / Presentation Q&A

1. **Why did you compress images on the client instead of using Firebase Storage?**  
   Client-side `<canvas>` resizing (`maxDimension: 1200px`, JPEG compression) keeps each notice document safely under Firestore's 1 MB limit (`MAX_INLINE_BYTES = 720 KB`), avoiding extra storage bucket configuration while keeping notice reads single-query and fast.
2. **How do you ensure real-time updates without refreshing the page?**  
   Using Firestore's `onSnapshot` listener on both the `notices` collection and the signed-in user's `users/{uid}` document—new notices, photo updates, or account blocks appear immediately.
3. **How did you prevent faces from being cut off in notice photos?**  
   Switched card thumbnails from `16:9` (`aspect-video`) to `4:3` (`aspect-[4/3]`) with top-biased portrait framing (`object-[50%_15%]`), added a `Full Photo` (`object-contain`) option in the Photo Portal, and rendered all photos completely uncropped (`object-contain`) in the Notice Detail Dialog and Lightbox.
4. **How is admin security handled?**  
   The frontend checks `ADMIN_EMAILS` to gate admin UI views, and Firestore Security Rules on the backend enforce write/admin permissions by authenticated email.
