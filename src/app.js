/**
 * src/app.js
 * ---------------------------------------------------------------
 * Entry point of RentEase. Sets up Express, sessions, the view
 * engine (EJS), view helper functions, the routes and the error
 * pages, then starts the web server.
 *
 * Start with:  pnpm start   (or pnpm dev to restart on file changes)
 */
import path from 'node:path';
import express from 'express';
import session from 'express-session';

import { refreshInvoiceStatuses } from './db.js';
import { flash, loadUser } from './middleware.js';
import SQLiteStore from './session-store.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import landlordRoutes from './routes/landlord.js';
import tenantRoutes from './routes/tenant.js';

const app = express();
const ROOT = path.join(import.meta.dirname, '..');
const PORT = process.env.PORT || 3000;

// In production the app runs behind Traefik (a reverse proxy). Trusting the
// first proxy lets Express know the original request was HTTPS, so secure
// cookies work correctly.
app.set('trust proxy', 1);

// Views: server-rendered EJS templates in /views
app.set('view engine', 'ejs');
app.set('views', path.join(ROOT, 'views'));

// Serve the stylesheet (and any other static files) from /public
app.use(express.static(path.join(ROOT, 'public')));

// Read HTML form posts into req.body
app.use(express.urlencoded({ extended: false }));

/* ---------------------------------------------------------------
 * SESSIONS
 * --------------------------------------------------------------- */
if (!process.env.SESSION_SECRET) {
  console.warn('WARNING: SESSION_SECRET is not set. Using an insecure development secret.');
}
app.use(session({
  name: 'rentease.sid',
  secret: process.env.SESSION_SECRET || 'dev-only-secret-change-me',
  store: new SQLiteStore(),  // sessions are saved in SQLite, so logins survive restarts
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,          // JavaScript in the browser cannot read the cookie
    sameSite: 'lax',         // cookie is not sent on cross-site POSTs (CSRF protection)
    secure: 'auto',          // secure (HTTPS only) when the request came over HTTPS
    maxAge: 1000 * 60 * 60 * 8, // 8 hours
  },
}));

app.use(flash);     // flash messages
app.use(loadUser);  // req.user / currentUser

// Keep invoice statuses (paid / partial / overdue) current before any page is shown.
app.use((req, res, next) => {
  if (req.user) refreshInvoiceStatuses();
  next();
});

/* ---------------------------------------------------------------
 * VIEW HELPERS — available in every EJS template
 * --------------------------------------------------------------- */
const nairaFormat = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** money(150000) -> "₦150,000.00" */
app.locals.money = (amount) => '₦' + nairaFormat.format(Number(amount) || 0);

/** date('2026-11-17') -> "17 Nov 2026" */
app.locals.date = (value) => {
  if (!value) return '-';
  const d = new Date(String(value).slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** cap('in_progress') -> "In progress" */
app.locals.cap = (text) => {
  if (!text) return '';
  const s = String(text).replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/* ---------------------------------------------------------------
 * ROUTES
 * --------------------------------------------------------------- */
app.use('/', authRoutes);            // /, /login, /register, /logout, /profile, receipts
app.use('/admin', adminRoutes);      // admin only
app.use('/landlord', landlordRoutes);// landlord only
app.use('/tenant', tenantRoutes);    // tenant only

/* ---------------------------------------------------------------
 * ERROR PAGES
 * --------------------------------------------------------------- */

// 404 - no route matched
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Not found',
    status: 404,
    message: 'The page you are looking for does not exist.',
  });
});

// 500 - something went wrong (Express calls this when an error is thrown)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    title: 'Server error',
    status: 500,
    message: 'Something went wrong on our side. Please try again.',
  });
});

// (Express 5 passes start-up errors, e.g. "port already in use", to this callback.)
app.listen(PORT, (err) => {
  if (err) {
    console.error(`Could not start RentEase on port ${PORT}:`, err.message);
    process.exit(1);
  }
  console.log(`RentEase is running on http://localhost:${PORT}`);
});
