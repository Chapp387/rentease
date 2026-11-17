# RentEase design direction

This document is the reference for every screen in RentEase. If a new page needs something that
isn't described here, add it here first, then build it from the tokens and partials below.

---

## 1. Audit of the first version (what made it look like a template)

Screenshots of every page (admin, landlord, tenant; 1366 px and 390 px) were taken before the
redesign. These are the problems they showed:

| # | Problem | Where |
|---|---|---|
| 1 | Default indigo `#4f46e5` primary with a navy sidebar: the stock "SaaS template" palette. Nothing says *property* or *Nigeria*. | everywhere |
| 2 | A letter "R" in a coloured square as the logo, no favicon. | sidebar, login |
| 3 | System font stack only; money and dates use proportional figures, so columns of ₦ amounts don't line up. | tables, stat cards |
| 4 | The same white bordered card with the same shadow is used for everything: stats, forms, lists, details, receipts. No hierarchy. | everywhere |
| 5 | Stat cards are all identical boxes with a label and a number; three or four in a row with no context and no grouping into "what needs attention". | dashboards |
| 6 | Dashboards show lists but no sense of trend (no rent collected over time). | dashboards |
| 7 | Tables: tiny uppercase grey headers, wrapping invoice numbers (`INV-2026-` / `0005`), numbers not tabular, no row actions column design, no sticky header. On phones every table is a horizontally scrolling strip, and the login page scrolls sideways at 390 px. | lists, login |
| 8 | Forms: every input stretched full width, labels bolded the same as headings, no help text, errors only as a red box at the top, unstyled `<select>` and date pickers, no grouping into sections. | all forms |
| 9 | Buttons: one style plus a red-text variant; "+ New lease" with a typed plus sign instead of an icon; no visible focus ring beyond the browser default. | everywhere |
| 10 | Delete buttons act immediately: no confirmation step, and they sit next to Edit at the same weight. | users, units, properties, leases |
| 11 | Empty states are a single grey sentence ("No invoices found.") with no icon and no next step. | lists, dashboards |
| 12 | Filters are a row of loose pills with no relation to the list they filter, and no result count. | invoices, leases, maintenance, users |
| 13 | Phone navigation is a wrapped wall of nav pills plus user name, role badge and log-out button above every page. | < 900 px |
| 14 | The login page is a centred white box next to a credentials table. No product statement. | /login, /register |
| 15 | Receipts look like another card; the invoice page doesn't look like an invoice at all. | invoice, receipt |
| 16 | Generic microcopy: "Here is how your properties are doing today.", "No invoices found.", "Use any of these to test the system.", "1 overdue invoice(s)". | everywhere |
| 17 | Inconsistent spacing: 14/16/20/24 px gaps chosen ad hoc; radii of 8, 10 and 99 px mixed; stat cards and panels have different paddings. | everywhere |
| 18 | Accessibility gaps: no skip link, no `aria-current` on the nav, status shown by colour first, focus states left to the browser. | everywhere |

---

## 2. Identity

**RentEase is a calm, trustworthy ledger for Nigerian landlords.** It should feel like a well-kept
rent book: orderly, precise with money, and quietly confident. Not playful, not "AI-startup".

- **Primary: Iroko green** (`--brand-800 #0E4A3A`). A deep, slightly blue-green, named after the iroko
  hardwood. It reads as stable and financial without being the default blue/indigo/purple.
- **Accent: Laterite** (`--accent-600 #B4532A`). The warm red-orange of Nigerian laterite soil. Used
  sparingly: the door in the logo mark, the current month in the chart, the "OVERDUE" stamp. Never for
  large areas and never for buttons.
- **Neutrals: warm stone greys.** The page background is a warm off-white (`#F6F4EF`) so white panels
  sit on it without needing borders and shadows everywhere.

### Contrast (WCAG 2.1)

| Pair | Ratio | Level |
|---|---|---|
| Body text `#1C1A17` on canvas `#F6F4EF` | 15.8 : 1 | AAA |
| Muted text `#625C52` on white | 6.6 : 1 | AA |
| White on Iroko `#0E4A3A` (primary button) | 10.2 : 1 | AAA |
| Iroko `#0E4A3A` on white (links) | 10.2 : 1 | AAA |
| Sidebar text `#D3E4DC` on `#0A2A21` | 11.6 : 1 | AAA |
| Sidebar muted `#8FB2A4` on `#0A2A21` | 6.6 : 1 | AA |
| Laterite `#B4532A` on white | 5.0 : 1 | AA |
| Success `#1A6B3E` on `#E3F3E9` | 5.7 : 1 | AA |
| Info `#1F4F8A` on `#E4EDF8` | 7.0 : 1 | AAA |
| Warning `#875200` on `#FCF0D4` | 5.7 : 1 | AA |
| Danger `#A3281D` on `#FBE5E2` | 6.1 : 1 | AA |
| Neutral `#57524A` on `#EEEBE5` | 6.5 : 1 | AA |
| Focus ring `#2E8F6E` on white | 4.0 : 1 | ≥ 3 : 1 (non-text) |
| Input border `#8F897D` on white | 3.5 : 1 | ≥ 3 : 1 (non-text) |

---

## 3. Typography

- **Schibsted Grotesk** (variable, 400–900, SIL OFL), self-hosted in `public/fonts`. A sturdy grotesque
  drawn for a newspaper group: it has the authority of print without being cold. Latin and Latin
  Extended subsets are included so Yoruba/Igbo names with diacritics (Ọlá, Ṣadé, Ẹ̀mẹ́kà) render in the
  same face.
- **RentEase Naira**: the Naira sign `₦` isn't in Schibsted, so a one-glyph font (a renamed subset of
  IBM Plex Sans, OFL) is loaded with `unicode-range: U+20A6`. ₦ never falls back to a random system font.
- **Tabular figures** (`font-variant-numeric: tabular-nums`) on every number that is compared:
  money, dates, counts in stat tiles, invoice and receipt numbers. Class: `.num`.
  Schibsted's `tnum` feature also widened commas and full stops to a full figure width
  (`₦4 , 300 , 000`), so our copy of the font limits `tnum` to the digits 0–9.

| Token | Size / line height | Use |
|---|---|---|
| `--fs-12` | 12 / 16 | badges, table headers, meta labels, help text |
| `--fs-14` | 14 / 20 | default UI text, tables, buttons |
| `--fs-16` | 16 / 24 | form inputs (prevents iOS zoom), lead paragraphs |
| `--fs-20` | 20 / 28 | panel titles, document titles |
| `--fs-24` | 24 / 32 | page titles (h1) on phones, stat tile values |
| `--fs-32` | 32 / 40 | page titles (h1) on desktop, receipt amount |

Weights: 400 body, 500 labels and nav, 600 headings and buttons, 700 stat values and the wordmark.
Headings use `letter-spacing: -0.01em` (−0.02em at 32 px). Uppercase only for 12 px meta labels
(`letter-spacing: 0.06em`).

---

## 4. Tokens (CSS custom properties, `public/css/tokens.css`)

- **Colour:** `--brand-50 … --brand-950`, `--accent-50/100/600/700`, `--n-0 … --n-900` (warm greys),
  semantic `--success-*`, `--info-*`, `--warning-*`, `--danger-*`, `--neutral-*` (each `-bg`, `-fg`, `-dot`),
  plus role tokens: `--canvas`, `--surface`, `--text`, `--text-muted`, `--text-subtle`, `--border`,
  `--border-strong`, `--focus`.
- **Spacing (4 px scale):** `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 20, `--sp-6` 24,
  `--sp-8` 32, `--sp-10` 40, `--sp-12` 48, `--sp-16` 64. Nothing uses a value off this scale.
- **Radii (three):** `--r-sm` 6 px (inputs, buttons, small tiles), `--r-md` 12 px (panels, documents,
  drawers), `--r-full` 999 px (badges, avatars).
- **Shadows (two):** `--shadow-1` (a 1 px lift for panels on the canvas and the document sheet) and
  `--shadow-2` (floating things only: user menu, mobile drawer).
- **Borders:** `--border` 1 px `#E4E0D7` (dividers, table rows), `--border-strong` 1 px `#8F897D` (form controls).
- **Z-index:** `--z-sticky` 10, `--z-topbar` 20, `--z-menu` 30, `--z-overlay` 40, `--z-drawer` 50.
- **Motion:** `--t-fast` 120 ms, `--t-base` 200 ms, `--ease` `cubic-bezier(.2,.7,.2,1)`. All transitions
  and animations are switched off under `prefers-reduced-motion: reduce`.

---

## 5. Components

Each component is a CSS block in `public/css/` and, where it has markup, an EJS partial in
`views/partials/`.

| Component | Partial / class | Rules |
|---|---|---|
| **App shell** | `header.ejs`, `footer.ejs` | Iroko sidebar (248 px) with logo, nav **grouped** under small labels (Overview / Portfolio / Money / Operations / Account), icons, active item in white with `aria-current="page"`, count badges for things needing action. Top bar: breadcrumbs left, user menu right (`<details>`: name, email, role, profile, log out). Skip link first. Under 900 px the sidebar becomes a slide-in drawer opened from a menu button in the top bar. |
| **Page header** | `page-header.ejs` | Eyebrow (optional), h1, one-line description, actions on the right: **one** primary action, the rest secondary/ghost. Back links become breadcrumbs, not arrows above the title. |
| **Stat tile** | `stat.ejs` | Label (12 px, muted), value (24 px, 700, tabular), context line (12 px). Tiles sit in a single strip with dividers, not as separate floating cards. Tone only on the value (e.g. arrears in danger colour), never a coloured background. Whole tile is a link when it leads somewhere. |
| **Panel** | `.panel`, `.panel-head` | White surface, `--r-md`, `--shadow-1`, no border. Head: title (20 px) + optional meta + optional link on the right. |
| **Action list** | `.action-list` | Compact rows for dashboards: primary text, secondary line, value or badge on the right, whole row is a link. Max 5 rows + "View all". |
| **Data table** | `.table` | Header row 12 px uppercase muted on `--n-50`, **sticky**. Rows 52 px, divider lines only, hover tint. Numbers right-aligned and tabular. IDs (`INV-2026-0005`) never wrap. Status column uses badges. Row actions in the last column as small ghost buttons. **Under 720 px every table becomes a stack of cards**: each cell shows its column label (`data-label`). |
| **Toolbar** | `toolbar.ejs` | Segmented control of filters (`aria-current` on the active one) on the left, result count on the right, sitting directly on top of the table it filters. |
| **Form** | `field.ejs`, `.form-section` | Labels above inputs (14 px, 500). Optional help text below the label. Inputs 40 px high, 16 px text, `--border-strong`, focus ring. Inputs have sensible widths (`.w-sm` 160 px, `.w-md` 320 px, `.w-lg` 480 px), not full width. Long forms are split into sections with a title and description on the left (desktop) and fields on the right. Errors: summary at the top (`role="alert"`, links to fields) **and** the message under the field (`aria-invalid`, `aria-describedby`). |
| **Button** | `.btn` + `.btn-primary / -secondary / -ghost / -danger`, `.btn-sm` | 40 px (32 px small), `--r-sm`, 14 px 600, icon + label. Visible 3 px focus ring. Disabled at 50% opacity. Only one primary button per view. |
| **Badge** | `badge.ejs` | Pill with a leading dot shape **and** the word, so colour is never the only signal. Tones: success (vacant, paid, resolved, active), info (occupied, in progress), warning (maintenance, partial, open, unpaid), danger (overdue, urgent), neutral (ended, closed, low). |
| **Flash** | `.flash` in header | One message strip at the top of the content with an icon and `role="status"` (`role="alert"` for errors). |
| **Empty state** | `empty.ejs` | Icon in a soft circle, one specific sentence, optional action button. Never just "No data". |
| **Confirm delete** | `confirm.ejs` | A `<details>` disclosure: the first click reveals "Delete *X*? This can't be undone." with a red confirm button and Cancel. Works without JavaScript. |
| **Document** | `.doc` (invoice, receipt) | A sheet with the logo, document type, numbered meta grid, parties, line items, totals, a stamp (PAID / PART PAID / OVERDUE) placed beside the totals so it never covers text, and a footer. Prints on one A4 page with the app shell hidden. |
| **Bar chart** | `bar-chart.ejs` | Server-rendered inline SVG, 12 months, Iroko bars, the current month in Laterite, value labels on hover via `<title>`, plus a visually hidden table of the same data for screen readers. |

---

## 6. Microcopy

- Specific and short. Say what the thing is and what to do next: *"No maintenance requests yet.
  Tenants' requests will appear here."*
- Use the user's words: *rent*, *tenant*, *unit*, *caution deposit*, *receipt*.
- Money is always `₦1,250,000.00` (two decimals everywhere, including stat tiles, so a tenant's balance on the
  dashboard matches their invoice to the kobo). Only chart axes abbreviate (`₦2.5m`). Dates are always
  `17 Nov 2026` with a three-letter month.
- No "(s)" plurals: write "1 invoice" / "3 invoices".
- Buttons are verbs: *Record payment*, *Create lease*, *End lease*, *Add unit*. Not "Submit".
- No exclamation marks except the welcome-back flash.

---

## 7. Don'ts

1. Don't use gradients, glassmorphism, glows or coloured shadows.
2. Don't use emoji as icons. Icons come from `partials/icon.ejs` (Lucide) only.
3. Don't put every block in a bordered, shadowed card. Group with space and dividers first.
4. Don't centre content blocks. Text is left-aligned; only empty states and the 404 are centred.
5. Don't invent new colours, radii, shadows or spacing values. Use the tokens.
6. Don't use more than one primary button per view, and never make destructive actions primary.
7. Don't show status by colour alone: every badge has a label.
8. Don't write generic copy ("Seamlessly manage…", "Welcome to your dashboard", "No data found").
9. Don't stretch every input to full width. Size inputs to their content.
10. Don't add inline styles or one-off classes in views. If a page needs something new, it becomes a
    component here first.
11. Don't let anything scroll sideways at 390 px.
12. Don't animate for decoration. Motion only confirms state (menu open, focus), and it is switched off
    for users who prefer reduced motion.

---

## 8. Implementation notes

- **Files:** tokens and fonts in `public/css/tokens.css`; then `base`, `layout`, `components`, `pages`, `print`,
  imported in that order by `public/style.css`. Partials live in `views/partials/`; icons in `src/icons.js`.
- **Field errors:** routes report validation problems with `fieldError(field, message)` (`src/validation.js`).
  `partials/errors.ejs` lists them all and links to the field; `partials/field.ejs` shows the field's own message
  and sets `aria-invalid` / `aria-describedby`.
- **Sticky table headers** stick under the top bar on wide screens. Between 720 and 1099 px the table scrolls
  sideways inside its panel instead (a scrolling wrapper and `position: sticky` don't mix); under 720 px
  tables become stacked cards.
- **No JavaScript needed:** the phone menu opens with the `#nav` link (`:target`), confirmations and the user
  menu are `<details>` elements. `public/js/app.js` only adds focus handling, Escape-to-close, print buttons
  and the demo-account "Use" buttons.
- **Progress bars** (occupancy, lease time) are drawn as small SVGs so views never need inline styles.
