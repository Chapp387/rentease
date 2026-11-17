/**
 * src/db.js
 * ---------------------------------------------------------------
 * Database layer for RentEase.
 *
 *  - Opens (or creates) the SQLite database file.
 *  - Creates all tables if they do not exist yet (the schema).
 *  - Contains a few shared helpers (invoice status, number generators).
 *  - Seeds demo data the first time the app runs (empty users table).
 *
 * We use better-sqlite3, which is synchronous. That keeps the code
 * simple: no callbacks or promises are needed for database calls.
 * All queries use "?" placeholders (parameterised SQL) so user input
 * is never concatenated into SQL strings (prevents SQL injection).
 */
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

// Database file location. Can be changed with the DB_PATH environment variable.
export const DB_PATH = process.env.DB_PATH || path.join(import.meta.dirname, '..', 'data', 'rentease.db');

// Make sure the folder for the database file exists.
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');  // better concurrency for a web app
db.pragma('foreign_keys = ON');   // SQLite does NOT enforce foreign keys unless this is on

/* ---------------------------------------------------------------
 * SCHEMA
 * --------------------------------------------------------------- */
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('admin', 'landlord', 'tenant')),
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS properties (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    landlord_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        TEXT NOT NULL,
    address     TEXT NOT NULL,
    city        TEXT NOT NULL,
    type        TEXT NOT NULL CHECK (type IN ('apartment', 'house', 'duplex', 'hostel', 'commercial')),
    description TEXT,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS units (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    unit_number TEXT NOT NULL,
    bedrooms    INTEGER NOT NULL DEFAULT 1,
    bathrooms   INTEGER NOT NULL DEFAULT 1,
    rent_amount REAL NOT NULL,
    status      TEXT NOT NULL DEFAULT 'vacant' CHECK (status IN ('vacant', 'occupied', 'maintenance')),
    UNIQUE (property_id, unit_number)
  );

  CREATE TABLE IF NOT EXISTS leases (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id        INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    tenant_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_date     TEXT NOT NULL,
    end_date       TEXT NOT NULL,
    rent_amount    REAL NOT NULL,
    deposit        REAL NOT NULL DEFAULT 0,
    rent_frequency TEXT NOT NULL DEFAULT 'yearly' CHECK (rent_frequency IN ('monthly', 'yearly')),
    status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
    created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    lease_id       INTEGER NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
    invoice_number TEXT NOT NULL UNIQUE,
    amount         REAL NOT NULL,
    due_date       TEXT NOT NULL,
    period_label   TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'overdue')),
    created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS payments (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id     INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    amount         REAL NOT NULL,
    method         TEXT NOT NULL CHECK (method IN ('cash', 'transfer', 'pos', 'cheque')),
    reference      TEXT,
    paid_on        TEXT NOT NULL,
    recorded_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    receipt_number TEXT NOT NULL UNIQUE,
    created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS maintenance_requests (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id       INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    tenant_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    description   TEXT NOT NULL,
    priority      TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
    landlord_note TEXT,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

/* ---------------------------------------------------------------
 * DATE HELPERS (dates are stored as 'YYYY-MM-DD' text)
 * --------------------------------------------------------------- */

/** Today's date as 'YYYY-MM-DD'. */
export function today() {
  return toISODate(new Date());
}

/** Convert a JS Date to 'YYYY-MM-DD' (local time). */
export function toISODate(d) {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Add a number of days (can be negative) to a 'YYYY-MM-DD' string. */
export function addDays(isoDate, days) {
  const d = new Date(isoDate + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Add a number of months (can be negative) to a 'YYYY-MM-DD' string. */
export function addMonths(isoDate, months) {
  const d = new Date(isoDate + 'T00:00:00');
  d.setMonth(d.getMonth() + months);
  return toISODate(d);
}

/* ---------------------------------------------------------------
 * INVOICE STATUS — the single place where invoice status is decided
 * ---------------------------------------------------------------
 * Rules:
 *   paid    -> total paid >= invoice amount
 *   overdue -> not fully paid AND the due date has passed
 *   partial -> some money paid (due date not passed yet)
 *   unpaid  -> nothing paid (due date not passed yet)
 */
export function invoiceStatus(amount, totalPaid, dueDate) {
  if (totalPaid >= amount) return 'paid';
  if (dueDate < today()) return 'overdue';   // ISO dates compare correctly as strings
  if (totalPaid > 0) return 'partial';
  return 'unpaid';
}

/**
 * Recalculate and save the status of one invoice (pass an id),
 * or of every invoice (call with no argument).
 * Called after a payment is recorded and before invoices are displayed,
 * so "overdue" is always up to date.
 */
export function refreshInvoiceStatuses(invoiceId = null) {
  const rows = db.prepare(`
    SELECT i.id, i.amount, i.due_date, i.status,
           COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) AS paid
    FROM invoices i
    WHERE (? IS NULL OR i.id = ?)
  `).all(invoiceId, invoiceId);

  const update = db.prepare('UPDATE invoices SET status = ? WHERE id = ?');
  for (const row of rows) {
    const status = invoiceStatus(row.amount, row.paid, row.due_date);
    if (status !== row.status) update.run(status, row.id);
  }
}

/* ---------------------------------------------------------------
 * DOCUMENT NUMBER GENERATORS
 * e.g. INV-2026-0001 for invoices and RCT-2026-0001 for receipts.
 * --------------------------------------------------------------- */
function nextNumber(prefix, table, column) {
  const year = new Date().getFullYear();
  const start = `${prefix}-${year}-`;
  // Find the highest number used so far this year, then add one.
  const row = db.prepare(
    `SELECT ${column} AS num FROM ${table} WHERE ${column} LIKE ? ORDER BY ${column} DESC LIMIT 1`
  ).get(start + '%');
  const last = row ? parseInt(row.num.slice(start.length), 10) : 0;
  return start + String(last + 1).padStart(4, '0');
}
// (table/column names above are fixed strings from our own code, never user input)

export const nextInvoiceNumber = () => nextNumber('INV', 'invoices', 'invoice_number');
export const nextReceiptNumber = () => nextNumber('RCT', 'payments', 'receipt_number');

/**
 * Build a human friendly period label for a lease invoice, e.g.
 *   yearly  -> "2026 Annual Rent"
 *   monthly -> "November 2026 Rent"
 */
export function periodLabel(frequency, isoDate) {
  const d = new Date(isoDate + 'T00:00:00');
  if (frequency === 'yearly') return `${d.getFullYear()} Annual Rent`;
  const month = d.toLocaleString('en-GB', { month: 'long' });
  return `${month} ${d.getFullYear()} Rent`;
}

/**
 * Create a new invoice for a lease and return its id.
 * Used when a lease is created (first invoice) and when a landlord
 * generates another invoice.
 */
export function createInvoice(leaseId, amount, dueDate, label) {
  const result = db.prepare(`
    INSERT INTO invoices (lease_id, invoice_number, amount, due_date, period_label)
    VALUES (?, ?, ?, ?, ?)
  `).run(leaseId, nextInvoiceNumber(), amount, dueDate, label);
  refreshInvoiceStatuses(result.lastInsertRowid);
  return result.lastInsertRowid;
}

/**
 * Record a payment against an invoice, generate its receipt number
 * and update the invoice status. Returns the new payment id.
 */
export function createPayment(invoiceId, amount, method, reference, paidOn, recordedBy) {
  const result = db.prepare(`
    INSERT INTO payments (invoice_id, amount, method, reference, paid_on, recorded_by, receipt_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(invoiceId, amount, method, reference || null, paidOn, recordedBy, nextReceiptNumber());
  refreshInvoiceStatuses(invoiceId);
  return result.lastInsertRowid;
}

/* ---------------------------------------------------------------
 * SEED DATA — only inserted when the users table is empty.
 * Dates are relative to "today" so the demo always shows a paid,
 * a partial and an overdue invoice, plus a lease expiring soon.
 * --------------------------------------------------------------- */
function seed() {
  const hash = (pw) => bcrypt.hashSync(pw, 10);
  const addUser = db.prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)');
  const addProperty = db.prepare('INSERT INTO properties (landlord_id, name, address, city, type, description) VALUES (?, ?, ?, ?, ?, ?)');
  const addUnit = db.prepare('INSERT INTO units (property_id, unit_number, bedrooms, bathrooms, rent_amount, status) VALUES (?, ?, ?, ?, ?, ?)');
  const addLease = db.prepare(`INSERT INTO leases (unit_id, tenant_id, start_date, end_date, rent_amount, deposit, rent_frequency, status)
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const addRequest = db.prepare(`INSERT INTO maintenance_requests (unit_id, tenant_id, title, description, priority, status, landlord_note)
                                 VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const t = today();

  // --- Users -------------------------------------------------------------
  addUser.run('System Administrator', 'admin@rentease.test', '08000000000', hash('admin123'), 'admin');
  const adebayo = addUser.run('Adebayo Johnson', 'landlord@rentease.test', '08031234567', hash('landlord123'), 'landlord').lastInsertRowid;
  const grace = addUser.run('Grace Okafor', 'grace@rentease.test', '08059876543', hash('landlord123'), 'landlord').lastInsertRowid;
  const tunde = addUser.run('Tunde Bakare', 'tenant@rentease.test', '08021112233', hash('tenant123'), 'tenant').lastInsertRowid;
  const amina = addUser.run('Amina Yusuf', 'amina@rentease.test', '08064445566', hash('tenant123'), 'tenant').lastInsertRowid;
  const chidi = addUser.run('Chidi Eze', 'chidi@rentease.test', '08097778899', hash('tenant123'), 'tenant').lastInsertRowid;

  // --- Properties (2 in Lagos, 1 student hostel in Ibadan) ----------------
  const palmGrove = addProperty.run(adebayo, 'Palm Grove Apartments', '12 Admiralty Way, Lekki Phase 1', 'Lagos', 'apartment',
    'Serviced apartments with 24-hour power, security and parking.').lastInsertRowid;
  const lodge = addProperty.run(adebayo, "Scholars' Lodge", '7 Agbowo Road, near University of Ibadan', 'Ibadan', 'hostel',
    'Self-contained student rooms within walking distance of campus.').lastInsertRowid;
  const allen = addProperty.run(grace, 'Allen Court Duplexes', '5 Allen Avenue, Ikeja', 'Lagos', 'duplex',
    'Four-bedroom terrace duplexes in a gated estate.').lastInsertRowid;

  // --- Units (7 units with mixed statuses) --------------------------------
  const a1 = addUnit.run(palmGrove, 'A1', 3, 3, 2500000, 'occupied').lastInsertRowid;
  const a2 = addUnit.run(palmGrove, 'A2', 2, 2, 150000, 'occupied').lastInsertRowid;
  addUnit.run(palmGrove, 'A3', 2, 2, 1800000, 'maintenance');
  addUnit.run(lodge, 'Room 101', 1, 1, 350000, 'vacant');
  const room102 = addUnit.run(lodge, 'Room 102', 1, 1, 350000, 'vacant').lastInsertRowid;
  addUnit.run(lodge, 'Room 103', 1, 1, 300000, 'vacant');
  addUnit.run(allen, 'Duplex 1', 4, 4, 4000000, 'vacant');

  // --- Leases ----------------------------------------------------------------
  // 1) Tunde: yearly lease in Palm Grove A1 that ends in ~20 days (shows in "expiring soon").
  const tundeStart = addDays(addMonths(t, -12), 20);
  const tundeLease = addLease.run(a1, tunde, tundeStart, addDays(addMonths(tundeStart, 12), -1),
    2500000, 500000, 'yearly', 'active').lastInsertRowid;

  // 2) Amina: monthly lease in Palm Grove A2.
  const aminaStart = addDays(addMonths(t, -2), 7);
  const aminaLease = addLease.run(a2, amina, aminaStart, addDays(addMonths(aminaStart, 12), -1),
    150000, 300000, 'monthly', 'active').lastInsertRowid;

  // 3) Chidi: an old, ended lease in Scholars' Lodge Room 102 (lease history).
  const chidiStart = addMonths(t, -14);
  const chidiLease = addLease.run(room102, chidi, chidiStart, addMonths(t, -2),
    350000, 50000, 'yearly', 'ended').lastInsertRowid;

  // --- Invoices + payments ---------------------------------------------------
  // Chidi (ended lease): fully paid
  const inv0 = createInvoice(chidiLease, 350000, chidiStart, periodLabel('yearly', chidiStart));
  createPayment(inv0, 350000, 'transfer', 'GTB-TRF-88231', chidiStart, adebayo);

  // Tunde: annual rent, PAID in two instalments
  const inv1 = createInvoice(tundeLease, 2500000, tundeStart, periodLabel('yearly', tundeStart));
  createPayment(inv1, 1500000, 'transfer', 'ZEN-TRF-10293', tundeStart, adebayo);
  createPayment(inv1, 1000000, 'cash', null, addDays(tundeStart, 14), adebayo);

  // Amina: month 1 PAID, month 2 OVERDUE (nothing paid), month 3 PARTIAL (due in 7 days)
  const inv2 = createInvoice(aminaLease, 150000, aminaStart, periodLabel('monthly', aminaStart));
  createPayment(inv2, 150000, 'pos', 'POS-4471', aminaStart, adebayo);
  const month2 = addMonths(aminaStart, 1);
  createInvoice(aminaLease, 150000, month2, periodLabel('monthly', month2));
  const month3 = addMonths(aminaStart, 2);
  const inv4 = createInvoice(aminaLease, 150000, month3, periodLabel('monthly', month3));
  createPayment(inv4, 50000, 'transfer', 'UBA-TRF-55120', addDays(t, -1), adebayo);

  // --- Maintenance requests (different statuses) ------------------------------
  addRequest.run(a1, tunde, 'Leaking kitchen sink', 'Water drips from the pipe under the kitchen sink and wets the cabinet.',
    'high', 'open', null);
  addRequest.run(a2, amina, 'Air conditioner not cooling', 'The AC in the master bedroom blows warm air.',
    'medium', 'in_progress', 'Technician scheduled to visit on Friday.');
  addRequest.run(a1, tunde, 'Broken window latch', 'The latch on the living room window is broken.',
    'low', 'resolved', 'Latch replaced by the facility manager.');

  console.log('Database seeded with demo data.');
}

// Run the seed inside a transaction (all-or-nothing) if there are no users yet.
const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
if (count === 0) db.transaction(seed)();

export default db;
