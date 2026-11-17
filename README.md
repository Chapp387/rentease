# RentEase — Property Rental Management System

RentEase is a simple web application for managing rental properties in Nigeria. Landlords use it to
manage properties, units, tenants, leases, rent invoices, payments (with printable receipts) and
maintenance requests. Tenants use it to view their lease, balance, invoices and receipts and to report
problems. An administrator manages user accounts and can see everything.

It was built as a university final-year project, so the code is kept small, readable and well
commented. All amounts are in Naira (₦).

> Full project report (Chapters 1–5) and diagrams: see [`docs/`](docs/report.md).

---

## Features

### All users
- Log in / log out, with demo credentials on the login page
- Register as a **Landlord** or **Tenant** (admins cannot self-register)
- Profile page: edit name and phone, change password (current password required)
- `/` sends each user to their own dashboard

### Admin (`/admin`)
- Dashboard: users per role, properties, units, occupancy rate, active leases, total invoiced vs
  collected, outstanding arrears, open maintenance requests, recent payments
- Users: list with role filter, create (any role), edit, delete
  - cannot delete yourself or change your own role
  - deleting a tenant with an active lease frees (vacates) the unit
- Read-only views of all properties (with units), leases, invoices, payments, receipts and
  maintenance requests

### Landlord (`/landlord`) — only ever sees their **own** data
- Dashboard: properties, units, occupied/vacant, active leases, expected annual rent, amount collected
  this year, arrears, overdue invoices, leases expiring in 30 days, open maintenance requests
- Properties: create, view (with units), edit, delete (blocked while any unit has an active lease)
- Units: add, edit, delete (blocked with an active lease), set status vacant/maintenance
- Tenants: list of tenants on my leases, create a tenant account
- Leases: list with active/ended filter; create a lease on a **vacant** unit → unit becomes
  *occupied* and the **first invoice is generated automatically**; end lease → unit becomes *vacant*
- Invoices: list with status filter, generate an invoice for an active lease (next period is
  suggested), invoice page with payments and balance
- Payments: record a payment (cannot exceed the balance) → a receipt number is generated
  automatically → printable receipt page
- Maintenance: see requests for my units, update status and leave a note for the tenant

### Tenant (`/tenant`)
- Dashboard: current lease (property, unit, address, rent, deposit, dates, days remaining, landlord
  contact), balance owed, lease history
- Invoices and payment history, view and print receipts
- Maintenance: submit a request for my current unit (title, description, priority) and follow its
  status and the landlord's notes

### Invoice status
Invoice status is always derived from payments by one helper (`invoiceStatus()` in `src/db.js`):

| Status | Rule |
|---|---|
| `paid` | total paid ≥ invoice amount |
| `overdue` | not fully paid and the due date has passed |
| `partial` | some money paid, due date not passed |
| `unpaid` | nothing paid, due date not passed |

---

## Technology stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 22+ |
| Web framework | Express 5 |
| Views | EJS templates (server-rendered HTML) built from shared partials |
| Styling | Plain CSS from design tokens (`public/css/*.css`), self-hosted Schibsted Grotesk font, Lucide icons as inline SVG |
| Database | SQLite via `better-sqlite3` |
| Sessions | `express-session` (sessions stored in the SQLite database) |
| Passwords | `bcryptjs` |
| Package manager | **pnpm** |
| Deployment | Docker, Dokploy (Traefik) |

No frontend framework, no TypeScript, no build step and nothing loaded from a CDN. Every action is a normal
HTML form `POST`, so the app works without client-side JavaScript; one small script (`public/js/app.js`)
only improves the phone menu, the print buttons and the demo-account "Use" buttons.

## Project structure

```
rentease/
├── src/
│   ├── app.js            Express setup, sessions, view helpers, routes, 404/500 handlers
│   ├── db.js             schema, invoice status helper, number generators, seed data
│   ├── queries.js        shared read queries (lists, details, money summary)
│   ├── middleware.js     loadUser, requireAuth, requireRole, flash messages
│   ├── validation.js     input validation helpers and allowed values
│   ├── session-store.js  tiny SQLite store for express-session
│   ├── icons.js          Lucide icons as inline SVG
│   ├── reset.js          pnpm reset-db
│   └── routes/           auth.js, admin.js, landlord.js, tenant.js
├── views/
│   ├── partials/         app shell, page header, form field, badge, stat tile, empty state,
│   │                     confirm-delete, toolbar, bar chart, icon, logo, tables
│   ├── auth/ admin/ landlord/ tenant/
│   ├── invoice.ejs, receipt.ejs, profile.ejs, error.ejs
├── public/
│   ├── style.css         entry point: imports css/tokens, base, layout, components, pages, print
│   ├── fonts/            Schibsted Grotesk + a one-glyph Naira (₦) font, woff2
│   ├── js/app.js         optional enhancements
│   └── favicon.svg
├── data/                 SQLite database (created automatically, not committed)
├── docs/                 project report, DESIGN.md, diagrams, screenshots
├── Dockerfile, docker-compose.yml
└── package.json, pnpm-lock.yaml
```

---

## Running locally

Requirements: **Node.js 22 or newer** and **pnpm**
(if you do not have pnpm: `corepack enable`, or see <https://pnpm.io/installation>).

```bash
pnpm install        # install dependencies
pnpm start          # start the app on http://localhost:3000
```

If pnpm ever asks you to approve build scripts, run `pnpm approve-builds` and continue.
(better-sqlite3 ships prebuilt binaries, so nothing needs to be compiled.)

Other commands:

```bash
pnpm dev            # start and restart automatically when files change
pnpm reset-db       # delete the database; it is re-created with demo data on the next start
```

Stop the app before running `pnpm reset-db`.

The first start creates `data/rentease.db` and fills it with demo data.

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `SESSION_SECRET` | development value (a warning is printed) | Secret used to sign the session cookie. **Set a long random value in production** (e.g. `openssl rand -hex 32`). |
| `DB_PATH` | `data/rentease.db` | Location of the SQLite database file |

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@rentease.test | admin123 |
| Landlord (Adebayo Johnson) | landlord@rentease.test | landlord123 |
| Landlord (Grace Okafor) | grace@rentease.test | landlord123 |
| Tenant (Tunde Bakare) | tenant@rentease.test | tenant123 |
| Tenant (Amina Yusuf) | amina@rentease.test | tenant123 |
| Tenant (Chidi Eze) | chidi@rentease.test | tenant123 |

The demo data contains 3 properties (2 in Lagos, 1 student hostel in Ibadan), 7 units with mixed
statuses, 2 active leases and 1 ended lease, invoices that are paid, partial and overdue, several
payments with receipts, and 3 maintenance requests (open, in progress, resolved). Dates are relative
to the day the database is created, so the demo always shows an overdue invoice and a lease expiring
within 30 days. Log in as **landlord@rentease.test** to see most of the features.

---

## Running with Docker

```bash
docker compose up --build
```

Open <http://localhost:3000>. Press **Ctrl+C** to stop, then remove the container with:

```bash
docker compose down
```

The database is stored in the named volume `rentease-data` (mounted at `/app/data`), so data survives
restarts and rebuilds. To start again with fresh demo data, remove the volume as well:
`docker compose down -v`.

Set your own session secret before starting, for example:

```bash
SESSION_SECRET=$(openssl rand -hex 32) docker compose up --build
```

## Deploying on Dokploy

Dokploy builds the Dockerfile and puts the app behind Traefik (HTTPS). The app already calls
`app.set('trust proxy', 1)`, so secure cookies work behind the proxy.

1. Push this repository to GitHub/GitLab (branch **master**).
2. In Dokploy, create a **Project** → **Create Service** → **Application**.
3. **Provider**: choose your Git provider (or "Git"), select the repository and branch `master`.
4. **Build type**: `Dockerfile` (Dockerfile path: `Dockerfile`, context: `.`).
5. **Environment**: add
   ```
   SESSION_SECRET=<a long random string, e.g. from: openssl rand -hex 32>
   PORT=3000
   ```
6. **Advanced → Volumes / Mounts**: add a **Volume mount** with mount path `/app/data`
   (e.g. volume name `rentease-data`). Without it the database is lost on every redeploy.
7. **Domains**: add your domain (or generate a free `traefik.me` one), container port **3000**,
   enable HTTPS with Let's Encrypt.
8. Click **Deploy**. The first start seeds the demo data. Open the domain and log in.

To redeploy after pushing new commits, click **Deploy** again (or enable auto-deploy).

---

## Security measures

| Measure | Where |
|---|---|
| Passwords hashed with **bcrypt** (10 salt rounds), never stored in plain text | `auth.js`, `admin.js`, `landlord.js`, `db.js` |
| **Session regenerated on login/registration** (prevents session fixation) | `routes/auth.js` |
| Session cookie is **httpOnly** (not readable by JavaScript), **sameSite=lax** (not sent on cross-site POSTs, protecting against CSRF) and **secure** when served over HTTPS | `src/app.js` |
| Same error message for unknown email and wrong password | `routes/auth.js` |
| **Parameterised SQL only** (`?` placeholders); no user input is concatenated into SQL | all database code |
| **Role checks** on every route (`requireRole`) and **ownership checks** on every record a landlord or tenant opens (404 if it is not theirs) | `middleware.js`, `routes/*.js` |
| **EJS escaping**: all user-supplied values are printed with `<%= %>` (HTML-escaped) | `views/` |
| **Server-side validation** of every form (required fields, formats, numbers, dates, allowed values, business rules) | `validation.js`, `routes/*.js` |
| Admins cannot self-register; users cannot delete themselves or change their own role | `routes/auth.js`, `routes/admin.js` |
| Container runs as the unprivileged `node` user | `Dockerfile` |

## Design

The interface follows [`docs/DESIGN.md`](docs/DESIGN.md): the identity (Iroko green with a Laterite accent),
type scale, design tokens, components and a list of "don'ts". New screens should be built from the same
tokens and partials. Screenshots of every screen are in [`docs/screenshots/`](docs/screenshots/).

- Responsive down to 390 px phones: the sidebar becomes a slide-in menu and tables become stacked cards.
- Invoices and receipts print as A4 documents (use the Print button or Ctrl+P).
- Accessible: skip link, visible focus rings, labels on every input, `aria-current` in the navigation,
  errors linked to their fields, badges that show a word as well as a colour, reduced motion respected.

## Third-party assets and licences

| Asset | Where | Licence |
|---|---|---|
| [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) (latin + latin-ext subsets from Fontsource; the `tnum` feature was limited to digits) | `public/fonts/schibsted-grotesk-*.woff2` | SIL Open Font License 1.1 (`public/fonts/OFL-SchibstedGrotesk.txt`) |
| "RentEase Naira": the ₦ sign only, a renamed subset of IBM Plex Sans | `public/fonts/naira-*.woff2` | SIL Open Font License 1.1 (`public/fonts/OFL-RentEaseNaira.txt`) |
| [Lucide](https://lucide.dev) icons (v1.73.0), copied as SVG paths | `src/icons.js` | ISC License, © Lucide Icons and Contributors |

The RentEase logo and favicon (`views/partials/logo.ejs`, `public/favicon.svg`) were made for this project.

## Documentation

- [Project report (Chapters 1–5)](docs/report.md)
- [Design direction](docs/DESIGN.md) and [screenshots](docs/screenshots/)
- Diagrams (Mermaid, render on GitHub):
  [ERD](docs/diagrams/erd.md) ·
  [Use case](docs/diagrams/use-case.md) ·
  [DFD level 0](docs/diagrams/dfd-level-0.md) ·
  [DFD level 1](docs/diagrams/dfd-level-1.md) ·
  [Login flowchart](docs/diagrams/flowchart-login.md) ·
  [Lease creation](docs/diagrams/flowchart-lease.md) ·
  [Payment recording](docs/diagrams/flowchart-payment.md) ·
  [Maintenance request](docs/diagrams/flowchart-maintenance.md) ·
  [System architecture](docs/diagrams/architecture.md)
