/**
 * src/routes/tenant.js
 * ---------------------------------------------------------------
 * Tenant pages (all URLs start with /tenant).
 * A tenant only ever sees records where tenant_id is their own id.
 */
import { Router } from 'express';
import db, { today } from '../db.js';
import { requireRole } from '../middleware.js';
import * as q from '../queries.js';
import { clean, oneOf, notFound, PRIORITIES, fieldError } from '../validation.js';

const router = Router();
router.use(requireRole('tenant')); // every route below is tenant-only

/** The tenant's current (active) lease, or undefined. */
function activeLease(req) {
  return q.listLeases({ tenantId: req.user.id, status: 'active' })[0];
}

/** Records are only returned when they belong to the logged-in tenant. */
const own = (record, req) => (record && record.tenant_id === req.user.id ? record : null);

/* ------------------------------ DASHBOARD ------------------------------ */
router.get('/', (req, res) => {
  const lease = activeLease(req);
  let daysRemaining = null;
  if (lease) {
    const msPerDay = 24 * 60 * 60 * 1000;
    daysRemaining = Math.round((new Date(lease.end_date + 'T00:00:00') - new Date(today() + 'T00:00:00')) / msPerDay);
  }
  const money = q.moneySummary({ tenantId: req.user.id });
  res.render('tenant/dashboard', {
    title: 'My dashboard',
    lease,
    daysRemaining,
    balance: money.arrears,
    overdueCount: money.overdueCount,
    leases: q.listLeases({ tenantId: req.user.id }),
    openRequests: q.listMaintenance({ tenantId: req.user.id })
      .filter((m) => m.status === 'open' || m.status === 'in_progress').length,
  });
});

/* ------------------------- INVOICES & PAYMENTS ------------------------- */
router.get('/invoices', (req, res) => {
  const invoices = q.listInvoices({ tenantId: req.user.id });
  res.render('tenant/invoices', {
    title: 'My invoices & payments',
    invoices,
    payments: q.listPayments({ tenantId: req.user.id }),
    balance: invoices.reduce((sum, i) => sum + i.balance, 0),
  });
});

router.get('/invoices/:id', (req, res) => {
  const invoice = own(q.getInvoice(req.params.id), req);
  if (!invoice) return notFound(res);
  res.render('invoice', {
    title: invoice.invoice_number, invoice, payments: q.listPayments({ invoiceId: invoice.id }),
    base: '/tenant', canRecordPayment: false, errors: [], values: {},
  });
});

router.get('/payments/:id/receipt', (req, res) => {
  const payment = own(q.getPayment(req.params.id), req);
  if (!payment) return notFound(res);
  res.render('receipt', { title: payment.receipt_number, payment, base: '/tenant' });
});

/* ------------------------------ MAINTENANCE ---------------------------- */

function renderMaintenance(req, res, errors = [], values = { priority: 'medium' }) {
  res.status(errors.length ? 400 : 200).render('tenant/maintenance', {
    title: 'Maintenance requests',
    lease: activeLease(req),
    requests: q.listMaintenance({ tenantId: req.user.id }),
    errors,
    values,
  });
}

router.get('/maintenance', (req, res) => renderMaintenance(req, res));

// Submit a new request for the tenant's CURRENT unit
router.post('/maintenance', (req, res) => {
  const lease = activeLease(req);
  const values = { title: clean(req.body.title), description: clean(req.body.description), priority: clean(req.body.priority) };
  const errors = [];
  if (!lease) errors.push('You need an active lease to submit a maintenance request.');
  if (values.title.length < 3) errors.push(fieldError('title', 'Please enter a short title (at least 3 characters).'));
  if (values.title.length > 120) errors.push(fieldError('title', 'Title is too long (maximum 120 characters).'));
  if (values.description.length < 10) errors.push(fieldError('description', 'Please describe the problem (at least 10 characters).'));
  if (values.description.length > 2000) errors.push(fieldError('description', 'Description is too long (maximum 2000 characters).'));
  if (!oneOf(values.priority, PRIORITIES)) errors.push(fieldError('priority', 'Please choose a priority.'));
  if (errors.length) return renderMaintenance(req, res, errors, values);

  // The unit comes from the tenant's own lease, never from the form.
  db.prepare('INSERT INTO maintenance_requests (unit_id, tenant_id, title, description, priority) VALUES (?, ?, ?, ?, ?)')
    .run(lease.unit_id, req.user.id, values.title, values.description, values.priority);
  req.flash('success', 'Your maintenance request has been sent to your landlord.');
  res.redirect('/tenant/maintenance');
});

export default router;
