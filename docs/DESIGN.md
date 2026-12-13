# Design System and UX

## Direction

Create a quiet, editorial information portal commissioned for an educational institution. Use college identity, content hierarchy, strong typography, generous whitespace, and fine separators. Notices should read like official circulars rather than dashboard widgets.

Use glass sparingly on a small hero information panel, dropdown/account surfaces, and image-viewer controls. Use translucent white, light blur, fine border, and readable contrast. Avoid applying glass across cards or page content. Avoid decorative publication counters, large generic cards, gradients, glow, and unnecessary animation. Do not invent a logo or use unrelated stock/AI imagery.

## Identity and color

| Token | Value | Use |
| --- | --- | --- |
| Deep Navy | `#160F3A` | Institutional headings, footer, restrained navigation emphasis |
| Academic Blue | `#243B70` | Navigation, primary actions, and selected interface states |
| White | `#FFFFFF` | Primary content surfaces |
| Soft Background | `#F7F8FA` | Page canvas |
| Neutral Text | `#263247` | Body text |
| Muted Text | `#64748B` | Supporting copy and metadata |
| Muted Gold | `#D6AD55` | Small highlights and important-notice marker |
| Border | `#E2E8F0` | Rules, table/list separators, field boundaries |

The logo in `public/logo.png` appears beside the name “Academia International College” in the header. Footer artwork in `public/footer-logo.png` may be used on a light ground. Do not invent or replace the supplied mark.

## Typography

- Display/editorial headings: Libre Baskerville or an available serif fallback.
- Navigation, labels, body, and controls: Source Sans 3 or a system sans-serif fallback.
- Use medium weights for section titles. Reserve bold for labels and action text.
- Body copy: target 16px with 1.55–1.7 line height. Long notice text: 16–18px and 1.75–1.95 line height.
- Headings should remain proportional; do not make every heading oversized or heavy.
- External Google Font loading is currently used. The fallback stack must remain readable when offline.

## Layout and spacing

- Desktop content width: roughly 1120–1200px; reading measure: roughly 680–780px.
- Use a consistent 4px spacing base with larger section gaps of 24–56px.
- Align archive category/date/action columns; let titles and descriptions control row height.
- Prefer white/neutral surfaces and horizontal rules to nested rounded containers.
- Use square or lightly rounded corners (0–6px) for most UI. Reserve a moderate radius for a single visual feature, not every control.

## Navigation and routes

- Header contains the college logo, Home, Notices, About, Contact, and authenticated account actions.
- Mobile navigation uses a compact dropdown and must expose Home, Notices, About, and Contact without horizontal overflow.
- Home links to `/notices`; each notice links to `/notices/:id`.
- Provide a visible “Back to Notices” path on the reading page.

## Component guidance

- **Buttons:** clear labels; navy primary action, academic blue interactive state, neutral outline secondary, restrained gold accent. Avoid gradients and pill shapes.
- **Forms:** labels remain visible; errors sit next to the relevant form; show disabled/loading states.
- **Notice archive:** editorial rows with category, date, title, summary, fixed-size cropped photo thumbnail or document placeholder, attachment indicators, and “Read notice” link. Important items receive a gold left rule. Never use original notice images as unconstrained archive media.
- **Notice detail:** document-like white reading surface, thin separators, restrained metadata, uncropped image gallery.
- **Tables/lists:** use aligned columns and separators; allow wrapping on mobile.
- **Modal/lightbox:** reserve dialogs for image viewing and account workflows, never the primary full notice reading experience.
- **Loading:** simple neutral skeleton rows with no pulse if it harms reduced-motion preferences.
- **Empty/error:** explain what is missing and give a relevant recovery action.
- **Admin:** functional grouped forms and compact management lists; use the same typography, borders, and palette as the public pages.

## Responsive breakpoints

Use the Tailwind defaults already present: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px). Validate at 320px, 390px, 768px, 1024px, and a wide desktop viewport. Do not rely on desktop hover for essential controls.

## Interaction and accessibility

- Keep animations short and optional; prefer no entrance effects on content that must be read immediately.
- Honor `prefers-reduced-motion`.
- Use semantic buttons for actions and anchors for navigation; preserve keyboard focus rings.
- Maintain WCAG AA text contrast, labeled inputs, sensible heading order, descriptive image alt text, and accessible dialogs.
- Do not convey category or block status with color alone.

## Reusable implementation references

- Shared primitives live in `src/components/ui/`.
- Design tokens and global layout rules live in `src/index.css`.
- Category data/styles live in `src/lib/noticeHelpers.js`.
- Keep archive/detail behavior in reusable components when later refactoring the large `src/App.jsx`.
