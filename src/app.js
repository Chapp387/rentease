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

import db, { refreshInvoiceStatuses } from './db.js';
import { icon } from './icons.js';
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

/** date('2026-11-17') -> "17 Nov 2026" (always a 3-letter month, so columns line up) */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
app.locals.date = (value) => {
  if (!value) return '-';
  const d = new Date(String(value).slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return value;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** cap('in_progress') -> "In progress" */
app.locals.cap = (text) => {
  if (!text) return '';
  const s = String(text).replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** naira(1250000) -> "₦1,250,000" (whole naira, for stat tiles and charts) */
const wholeNaira = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });
app.locals.naira = (amount) => '₦' + wholeNaira.format(Math.round(Number(amount) || 0));

/** plural(1, 'invoice') -> "1 invoice", plural(3, 'property', 'properties') -> "3 properties" */
app.locals.plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

/** initials('Adebayo Johnson') -> "AJ" (user menu avatar) */
app.locals.initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Today in Lagos time, e.g. "Tuesday, 17 November 2026" (dashboard greeting). */
app.locals.longToday = () => new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos',
});

/** "Good morning" / "Good afternoon" / "Good evening" in Lagos time. */
app.locals.greeting = () => {
  const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

/**
 * tone('overdue') -> "danger". Maps every status to one of the badge tones
 * defined in docs/DESIGN.md (the badge also shows the word, so colour is
 * never the only signal).
 */
const TONES = {
  success: ['vacant', 'paid', 'resolved', 'active'],
  info: ['occupied', 'in_progress', 'medium'],
  warning: ['maintenance', 'partial', 'open', 'unpaid', 'high'],
  danger: ['overdue', 'urgent'],
  neutral: ['ended', 'closed', 'low', 'tenant'],
  brand: ['landlord', 'admin'],
};
app.locals.tone = (status) => Object.keys(TONES).find((t) => TONES[t].includes(status)) || 'neutral';

/** Inline Lucide icon (used by views/partials/icon.ejs). */
app.locals.icon = icon;

/*
 * Counts shown as small badges in the sidebar (things that need action).
 * Display only: they don't change what any page does.
 */
app.use((req, res, next) => {
  res.locals.navCounts = {};
  if (!req.user) return next();
  const one = (sql, ...params) => db.prepare(sql).get(...params).n;
  const OPEN = "m.status IN ('open', 'in_progress')";
  if (req.user.role === 'landlord') {
    res.locals.navCounts = {
      maintenance: one(`SELECT COUNT(*) AS n FROM maintenance_requests m JOIN units u ON u.id = m.unit_id
                        JOIN properties p ON p.id = u.property_id WHERE p.landlord_id = ? AND ${OPEN}`, req.user.id),
      invoices: one(`SELECT COUNT(*) AS n FROM invoices i JOIN leases l ON l.id = i.lease_id JOIN units u ON u.id = l.unit_id
                     JOIN properties p ON p.id = u.property_id WHERE p.landlord_id = ? AND i.status = 'overdue'`, req.user.id),
    };
  } else if (req.user.role === 'admin') {
    res.locals.navCounts = { maintenance: one(`SELECT COUNT(*) AS n FROM maintenance_requests m WHERE ${OPEN}`) };
  } else {
    res.locals.navCounts = {
      invoices: one(`SELECT COUNT(*) AS n FROM invoices i JOIN leases l ON l.id = i.lease_id
                     WHERE l.tenant_id = ? AND i.status = 'overdue'`, req.user.id),
    };
  }
  next();
});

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
