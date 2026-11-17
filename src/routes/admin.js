/**
 * src/routes/admin.js
 * ---------------------------------------------------------------
 * Administrator pages (all URLs start with /admin).
 *   - Dashboard with system-wide statistics
 *   - User management: list / filter, create, edit, delete
 *   - Read-only views of all properties, leases, invoices,
 *     payments and maintenance requests
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { requireRole } from '../middleware.js';
import * as q from '../queries.js';
import { clean, isEmail, oneOf, notFound, ROLES, INVOICE_STATUSES, MAINTENANCE_STATUSES, fieldError } from '../validation.js';

const router = Router();
router.use(requireRole('admin')); // every route below is admin-only

/* ------------------------------ DASHBOARD ------------------------------ */
router.get('/', (req, res) => {
  const count = (sql, ...params) => db.prepare(sql).get(...params).n;

  const roles = {};
  for (const role of ROLES) roles[role] = count('SELECT COUNT(*) AS n FROM users WHERE role = ?', role);

  const units = count('SELECT COUNT(*) AS n FROM units');
  const occupied = count("SELECT COUNT(*) AS n FROM units WHERE status = 'occupied'");

  res.render('admin/dashboard', {
    title: 'Admin dashboard',
    roles,
    properties: count('SELECT COUNT(*) AS n FROM properties'),
    units,
    occupied,
    occupancyRate: units ? Math.round((occupied / units) * 100) : 0,
    activeLeases: count("SELECT COUNT(*) AS n FROM leases WHERE status = 'active'"),
    openRequests: count("SELECT COUNT(*) AS n FROM maintenance_requests WHERE status IN ('open', 'in_progress')"),
    totals: q.moneySummary(),
    recentPayments: q.listPayments().slice(0, 5),
    // Display-only extras for the dashboard: chart + things that need attention
    chart: q.monthlyCollected(),
    overdueInvoices: q.listInvoices({ status: 'overdue' }),
    openRequestList: q.listMaintenance().filter((m) => m.status === 'open' || m.status === 'in_progress'),
  });
});

/* -------------------------------- USERS -------------------------------- */

// List users, optionally filtered by role (?role=tenant)
router.get('/users', (req, res) => {
  const role = oneOf(req.query.role, ROLES) ? req.query.role : null;
  const users = db.prepare('SELECT * FROM users WHERE (? IS NULL OR role = ?) ORDER BY role, name').all(role, role);
  res.render('admin/users', { title: 'Users', users, role });
});

router.get('/users/new', (req, res) => {
  res.render('admin/user-form', { title: 'New user', errors: [], values: { role: 'tenant' }, user: null });
});

/** Validate the user form. `existing` is the user being edited (or null when creating). */
function validateUser(body, existing) {
  const values = {
    name: clean(body.name),
    email: clean(body.email).toLowerCase(),
    phone: clean(body.phone),
    role: clean(body.role),
  };
  const password = body.password || '';
  const errors = [];
  if (values.name.length < 2) errors.push(fieldError('name', 'Name is required.'));
  if (!isEmail(values.email)) errors.push(fieldError('email', 'A valid email address is required.'));
  if (!oneOf(values.role, ROLES)) errors.push(fieldError('role', 'Please choose a valid role.'));
  // Password is required for new users; optional when editing (blank = keep current one).
  if (!existing && password.length < 6) errors.push(fieldError('password', 'Password must be at least 6 characters.'));
  if (existing && password && password.length < 6) errors.push(fieldError('password', 'New password must be at least 6 characters.'));

  const sameEmail = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(values.email, existing ? existing.id : 0);
  if (sameEmail) errors.push(fieldError('email', 'Another account already uses this email.'));

  return { values, password, errors };
}

router.post('/users', (req, res) => {
  const { values, password, errors } = validateUser(req.body, null);
  if (errors.length) {
    return res.status(400).render('admin/user-form', { title: 'New user', errors, values, user: null });
  }
  db.prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(values.name, values.email, values.phone || null, bcrypt.hashSync(password, 10), values.role);
  req.flash('success', `User ${values.name} created.`);
  res.redirect('/admin/users');
});

router.get('/users/:id/edit', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return notFound(res);
  res.render('admin/user-form', { title: 'Edit user', errors: [], values: user, user });
});

router.post('/users/:id', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return notFound(res);

  const { values, password, errors } = validateUser(req.body, user);

  // Changing a role is only allowed when it cannot break existing records.
  if (values.role !== user.role) {
    if (user.id === req.user.id) errors.push(fieldError('role', 'You cannot change your own role.'));
    const ownsProperties = db.prepare('SELECT 1 FROM properties WHERE landlord_id = ?').get(user.id);
    const hasLeases = db.prepare('SELECT 1 FROM leases WHERE tenant_id = ?').get(user.id);
    if (ownsProperties || hasLeases) errors.push(fieldError('role', 'This user has properties or leases, so their role cannot be changed.'));
  }
  if (errors.length) {
    return res.status(400).render('admin/user-form', { title: 'Edit user', errors, values: { ...values, id: user.id }, user });
  }

  db.prepare('UPDATE users SET name = ?, email = ?, phone = ?, role = ? WHERE id = ?')
    .run(values.name, values.email, values.phone || null, values.role, user.id);
  if (password) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), user.id);
  }
  req.flash('success', `User ${values.name} updated.`);
  res.redirect('/admin/users');
});

router.post('/users/:id/delete', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return notFound(res);
  if (user.id === req.user.id) {
    req.flash('error', 'You cannot delete your own account.');
    return res.redirect('/admin/users');
  }

  // Do both steps together (transaction): free the units, then delete the user.
  db.transaction(() => {
    // A tenant with an active lease: mark those units vacant again.
    db.prepare(`UPDATE units SET status = 'vacant'
                WHERE id IN (SELECT unit_id FROM leases WHERE tenant_id = ? AND status = 'active')`).run(user.id);
    // ON DELETE CASCADE removes the user's leases, invoices, payments, properties, etc.
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  })();

  req.flash('success', `User ${user.name} deleted.`);
  res.redirect('/admin/users');
});

/* ------------------------- READ-ONLY OVERVIEWS ------------------------- */

router.get('/properties', (req, res) => {
  res.render('admin/properties', { title: 'All properties', properties: q.listProperties() });
});

router.get('/properties/:id', (req, res) => {
  const property = q.getProperty(req.params.id);
  if (!property) return notFound(res);
  const landlord = db.prepare('SELECT name, email, phone FROM users WHERE id = ?').get(property.landlord_id);
  res.render('admin/property', {
    title: property.name, property, landlord, units: q.listUnits({ propertyId: property.id }),
  });
});

router.get('/leases', (req, res) => {
  const status = oneOf(req.query.status, ['active', 'ended']) ? req.query.status : null;
  res.render('admin/leases', { title: 'All leases', leases: q.listLeases({ status }), status });
});

router.get('/invoices', (req, res) => {
  const status = oneOf(req.query.status, INVOICE_STATUSES) ? req.query.status : null;
  res.render('admin/invoices', {
    title: 'Invoices & payments',
    invoices: q.listInvoices({ status }),
    payments: q.listPayments(),
    status,
  });
});

router.get('/invoices/:id', (req, res) => {
  const invoice = q.getInvoice(req.params.id);
  if (!invoice) return notFound(res);
  res.render('invoice', {
    title: invoice.invoice_number, invoice, payments: q.listPayments({ invoiceId: invoice.id }),
    base: '/admin', canRecordPayment: false, errors: [], values: {},
  });
});

router.get('/payments/:id/receipt', (req, res) => {
  const payment = q.getPayment(req.params.id);
  if (!payment) return notFound(res);
  res.render('receipt', { title: payment.receipt_number, payment, base: '/admin' });
});

router.get('/maintenance', (req, res) => {
  const status = oneOf(req.query.status, MAINTENANCE_STATUSES) ? req.query.status : null;
  res.render('admin/maintenance', { title: 'Maintenance requests', requests: q.listMaintenance({ status }), status });
});

export default router;
