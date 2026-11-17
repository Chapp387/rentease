/**
 * src/routes/landlord.js
 * ---------------------------------------------------------------
 * Landlord pages (all URLs start with /landlord).
 *
 * IMPORTANT: a landlord may only see and change their OWN data.
 * Every route that receives an id loads the record through one of
 * the "owned...()" helpers below. If the record does not exist OR
 * belongs to another landlord, the helper returns null and we send
 * a 404 page — so other landlords' data cannot even be confirmed
 * to exist.
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db, { today, addDays, addMonths, createInvoice, createPayment, periodLabel } from '../db.js';
import { requireRole } from '../middleware.js';
import * as q from '../queries.js';
import {
  clean, isEmail, isDate, toNumber, toInt, oneOf, notFound,
  PROPERTY_TYPES, UNIT_STATUSES, RENT_FREQUENCIES, PAYMENT_METHODS, MAINTENANCE_STATUSES, INVOICE_STATUSES,
  fieldError,
} from '../validation.js';

const router = Router();
router.use(requireRole('landlord')); // every route below is landlord-only

/* ------------------------- OWNERSHIP HELPERS -------------------------- */
// Each returns the record only if it belongs to the logged-in landlord.
const mine = (record, req) => (record && record.landlord_id === req.user.id ? record : null);
const ownedProperty = (req, id) => mine(q.getProperty(id), req);
const ownedUnit = (req, id) => mine(q.getUnit(id), req);
const ownedLease = (req, id) => mine(q.getLease(id), req);
const ownedInvoice = (req, id) => mine(q.getInvoice(id), req);
const ownedPayment = (req, id) => mine(q.getPayment(id), req);
const ownedRequest = (req, id) => mine(q.getMaintenance(id), req);

/* ------------------------------ DASHBOARD ------------------------------ */
router.get('/', (req, res) => {
  const me = req.user.id;
  const units = q.listUnits({ landlordId: me });
  const activeLeases = q.listLeases({ landlordId: me, status: 'active' });

  // Expected rent per year: monthly leases x 12 + yearly leases.
  const expectedRent = activeLeases.reduce(
    (sum, l) => sum + (l.rent_frequency === 'monthly' ? l.rent_amount * 12 : l.rent_amount), 0);

  // Payments received this calendar year
  const year = String(new Date().getFullYear());
  const collectedThisYear = q.listPayments({ landlordId: me })
    .filter((p) => p.paid_on.startsWith(year))
    .reduce((sum, p) => sum + p.amount, 0);

  // Active leases ending within the next 30 days
  const in30Days = addDays(today(), 30);
  const expiring = activeLeases.filter((l) => l.end_date >= today() && l.end_date <= in30Days);

  const openRequests = q.listMaintenance({ landlordId: me })
    .filter((m) => m.status === 'open' || m.status === 'in_progress');

  res.render('landlord/dashboard', {
    title: 'Landlord dashboard',
    propertyCount: q.listProperties({ landlordId: me }).length,
    unitCount: units.length,
    occupied: units.filter((u) => u.status === 'occupied').length,
    vacant: units.filter((u) => u.status === 'vacant').length,
    activeLeaseCount: activeLeases.length,
    expectedRent,
    collectedThisYear,
    totals: q.moneySummary({ landlordId: me }),
    overdueInvoices: q.listInvoices({ landlordId: me, status: 'overdue' }),
    expiring,
    openRequests,
    chart: q.monthlyCollected({ landlordId: me }), // rent collected per month (bar chart)
  });
});

/* ------------------------------ PROPERTIES ----------------------------- */

router.get('/properties', (req, res) => {
  res.render('landlord/properties', { title: 'My properties', properties: q.listProperties({ landlordId: req.user.id }) });
});

router.get('/properties/new', (req, res) => {
  res.render('landlord/property-form', { title: 'New property', errors: [], values: { type: 'apartment' }, property: null });
});

function validateProperty(body) {
  const values = {
    name: clean(body.name),
    address: clean(body.address),
    city: clean(body.city),
    type: clean(body.type),
    description: clean(body.description),
  };
  const errors = [];
  if (!values.name) errors.push(fieldError('name', 'Property name is required.'));
  if (!values.address) errors.push(fieldError('address', 'Address is required.'));
  if (!values.city) errors.push(fieldError('city', 'City is required.'));
  if (!oneOf(values.type, PROPERTY_TYPES)) errors.push(fieldError('type', 'Please choose a property type.'));
  return { values, errors };
}

router.post('/properties', (req, res) => {
  const { values, errors } = validateProperty(req.body);
  if (errors.length) {
    return res.status(400).render('landlord/property-form', { title: 'New property', errors, values, property: null });
  }
  const result = db.prepare('INSERT INTO properties (landlord_id, name, address, city, type, description) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, values.name, values.address, values.city, values.type, values.description || null);
  req.flash('success', 'Property added. Now add its units.');
  res.redirect(`/landlord/properties/${result.lastInsertRowid}`);
});

// Property page: details + its units
router.get('/properties/:id', (req, res) => {
  const property = ownedProperty(req, req.params.id);
  if (!property) return notFound(res);
  res.render('landlord/property', { title: property.name, property, units: q.listUnits({ propertyId: property.id }) });
});

router.get('/properties/:id/edit', (req, res) => {
  const property = ownedProperty(req, req.params.id);
  if (!property) return notFound(res);
  res.render('landlord/property-form', { title: 'Edit property', errors: [], values: property, property });
});

router.post('/properties/:id', (req, res) => {
  const property = ownedProperty(req, req.params.id);
  if (!property) return notFound(res);
  const { values, errors } = validateProperty(req.body);
  if (errors.length) {
    return res.status(400).render('landlord/property-form', { title: 'Edit property', errors, values, property });
  }
  db.prepare('UPDATE properties SET name = ?, address = ?, city = ?, type = ?, description = ? WHERE id = ?')
    .run(values.name, values.address, values.city, values.type, values.description || null, property.id);
  req.flash('success', 'Property updated.');
  res.redirect(`/landlord/properties/${property.id}`);
});

router.post('/properties/:id/delete', (req, res) => {
  const property = ownedProperty(req, req.params.id);
  if (!property) return notFound(res);
  // Block delete while any unit has an active lease.
  const active = db.prepare(`SELECT 1 FROM leases le JOIN units u ON u.id = le.unit_id
                             WHERE u.property_id = ? AND le.status = 'active'`).get(property.id);
  if (active) {
    req.flash('error', 'This property has units with active leases. End those leases before deleting it.');
    return res.redirect(`/landlord/properties/${property.id}`);
  }
  db.prepare('DELETE FROM properties WHERE id = ?').run(property.id); // units etc. are removed by CASCADE
  req.flash('success', `Property "${property.name}" deleted.`);
  res.redirect('/landlord/properties');
});

/* -------------------------------- UNITS -------------------------------- */

function validateUnit(body) {
  const values = {
    unit_number: clean(body.unit_number),
    bedrooms: toInt(body.bedrooms),
    bathrooms: toInt(body.bathrooms),
    rent_amount: toNumber(body.rent_amount),
    status: clean(body.status) || 'vacant',
  };
  const errors = [];
  if (!values.unit_number) errors.push(fieldError('unit_number', 'Unit number/name is required.'));
  if (!(values.bedrooms >= 0)) errors.push(fieldError('bedrooms', 'Bedrooms must be a whole number (0 or more).'));
  if (!(values.bathrooms >= 0)) errors.push(fieldError('bathrooms', 'Bathrooms must be a whole number (0 or more).'));
  if (!(values.rent_amount > 0)) errors.push(fieldError('rent_amount', 'Rent amount must be a number greater than 0.'));
  if (!oneOf(values.status, UNIT_STATUSES)) errors.push(fieldError('status', 'Please choose a valid status.'));
  return { values, errors };
}

/** Is this unit number already used in the property? (excluding the unit being edited) */
function duplicateUnit(propertyId, unitNumber, exceptId = 0) {
  return !!db.prepare('SELECT 1 FROM units WHERE property_id = ? AND unit_number = ? AND id != ?')
    .get(propertyId, unitNumber, exceptId);
}

router.get('/properties/:id/units/new', (req, res) => {
  const property = ownedProperty(req, req.params.id);
  if (!property) return notFound(res);
  res.render('landlord/unit-form', {
    title: 'Add unit', errors: [], property, unit: null, values: { bedrooms: 1, bathrooms: 1, status: 'vacant' },
  });
});

router.post('/properties/:id/units', (req, res) => {
  const property = ownedProperty(req, req.params.id);
  if (!property) return notFound(res);
  const { values, errors } = validateUnit(req.body);
  // A new unit has no lease yet, so it cannot start as "occupied".
  if (values.status === 'occupied') errors.push(fieldError('status', 'A new unit cannot be occupied. Create a lease to occupy it.'));
  if (values.unit_number && duplicateUnit(property.id, values.unit_number)) errors.push(fieldError('unit_number', 'This unit number already exists in this property.'));
  if (errors.length) {
    return res.status(400).render('landlord/unit-form', { title: 'Add unit', errors, property, unit: null, values });
  }
  db.prepare('INSERT INTO units (property_id, unit_number, bedrooms, bathrooms, rent_amount, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(property.id, values.unit_number, values.bedrooms, values.bathrooms, values.rent_amount, values.status);
  req.flash('success', `Unit ${values.unit_number} added.`);
  res.redirect(`/landlord/properties/${property.id}`);
});

router.get('/units/:id/edit', (req, res) => {
  const unit = ownedUnit(req, req.params.id);
  if (!unit) return notFound(res);
  const property = q.getProperty(unit.property_id);
  res.render('landlord/unit-form', { title: 'Edit unit', errors: [], property, unit, values: unit });
});

router.post('/units/:id', (req, res) => {
  const unit = ownedUnit(req, req.params.id);
  if (!unit) return notFound(res);
  const property = q.getProperty(unit.property_id);
  const { values, errors } = validateUnit(req.body);

  // The "occupied" status is controlled by leases.
  const leased = q.unitHasActiveLease(unit.id);
  if (leased && values.status !== 'occupied') errors.push(fieldError('status', 'This unit has an active lease. End the lease to change its status.'));
  if (!leased && values.status === 'occupied') errors.push(fieldError('status', 'Create a lease to mark this unit as occupied.'));
  if (values.unit_number && duplicateUnit(property.id, values.unit_number, unit.id)) errors.push(fieldError('unit_number', 'This unit number already exists in this property.'));
  if (errors.length) {
    return res.status(400).render('landlord/unit-form', { title: 'Edit unit', errors, property, unit, values });
  }
  db.prepare('UPDATE units SET unit_number = ?, bedrooms = ?, bathrooms = ?, rent_amount = ?, status = ? WHERE id = ?')
    .run(values.unit_number, values.bedrooms, values.bathrooms, values.rent_amount, values.status, unit.id);
  req.flash('success', `Unit ${values.unit_number} updated.`);
  res.redirect(`/landlord/properties/${property.id}`);
});

// Quick status change from the property page (vacant <-> maintenance)
router.post('/units/:id/status', (req, res) => {
  const unit = ownedUnit(req, req.params.id);
  if (!unit) return notFound(res);
  const status = clean(req.body.status);
  if (!oneOf(status, ['vacant', 'maintenance'])) {
    req.flash('error', 'Invalid status.');
  } else if (q.unitHasActiveLease(unit.id)) {
    req.flash('error', 'This unit has an active lease. End the lease first.');
  } else {
    db.prepare('UPDATE units SET status = ? WHERE id = ?').run(status, unit.id);
    req.flash('success', `Unit ${unit.unit_number} marked as ${status}.`);
  }
  res.redirect(`/landlord/properties/${unit.property_id}`);
});

router.post('/units/:id/delete', (req, res) => {
  const unit = ownedUnit(req, req.params.id);
  if (!unit) return notFound(res);
  if (q.unitHasActiveLease(unit.id)) {
    req.flash('error', 'This unit has an active lease. End the lease before deleting it.');
  } else {
    db.prepare('DELETE FROM units WHERE id = ?').run(unit.id);
    req.flash('success', `Unit ${unit.unit_number} deleted.`);
  }
  res.redirect(`/landlord/properties/${unit.property_id}`);
});

/* ------------------------------- TENANTS ------------------------------- */

// Tenants who have (or had) a lease in one of my properties
router.get('/tenants', (req, res) => {
  const tenants = db.prepare(`
    SELECT t.id, t.name, t.email, t.phone,
           COUNT(le.id) AS lease_count,
           SUM(CASE WHEN le.status = 'active' THEN 1 ELSE 0 END) AS active_count,
           (SELECT p2.name || ' - ' || u2.unit_number FROM leases l2
              JOIN units u2 ON u2.id = l2.unit_id JOIN properties p2 ON p2.id = u2.property_id
             WHERE l2.tenant_id = t.id AND l2.status = 'active' AND p2.landlord_id = ? LIMIT 1) AS current_unit
    FROM users t
    JOIN leases le ON le.tenant_id = t.id
    JOIN units u ON u.id = le.unit_id
    JOIN properties p ON p.id = u.property_id
    WHERE p.landlord_id = ?
    GROUP BY t.id
    ORDER BY t.name
  `).all(req.user.id, req.user.id);
  res.render('landlord/tenants', { title: 'My tenants', tenants });
});

router.get('/tenants/new', (req, res) => {
  res.render('landlord/tenant-form', { title: 'New tenant account', errors: [], values: {} });
});

router.post('/tenants', (req, res) => {
  const values = { name: clean(req.body.name), email: clean(req.body.email).toLowerCase(), phone: clean(req.body.phone) };
  const password = req.body.password || '';
  const errors = [];
  if (values.name.length < 2) errors.push(fieldError('name', "Tenant's full name is required."));
  if (!isEmail(values.email)) errors.push(fieldError('email', 'A valid email address is required.'));
  if (password.length < 6) errors.push(fieldError('password', 'Password must be at least 6 characters.'));
  if (isEmail(values.email) && db.prepare('SELECT 1 FROM users WHERE email = ?').get(values.email)) {
    errors.push(fieldError('email', 'An account with this email already exists.'));
  }
  if (errors.length) {
    return res.status(400).render('landlord/tenant-form', { title: 'New tenant account', errors, values });
  }
  db.prepare("INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'tenant')")
    .run(values.name, values.email, values.phone || null, bcrypt.hashSync(password, 10));
  req.flash('success', `Tenant account for ${values.name} created. You can now create a lease for them.`);
  res.redirect('/landlord/leases/new');
});

/* -------------------------------- LEASES ------------------------------- */

router.get('/leases', (req, res) => {
  const status = oneOf(req.query.status, ['active', 'ended']) ? req.query.status : null;
  res.render('landlord/leases', { title: 'Leases', leases: q.listLeases({ landlordId: req.user.id, status }), status });
});

/** Data needed by the "new lease" form: my vacant units and all tenants. */
function leaseFormData(req) {
  return {
    vacantUnits: q.listUnits({ landlordId: req.user.id, status: 'vacant' }),
    tenants: db.prepare("SELECT id, name, email FROM users WHERE role = 'tenant' ORDER BY name").all(),
  };
}

router.get('/leases/new', (req, res) => {
  const data = leaseFormData(req);
  // Pre-fill from ?unit_id=... (the "Lease" button on the property page)
  const unit = data.vacantUnits.find((u) => String(u.id) === String(req.query.unit_id));
  const start = today();
  res.render('landlord/lease-form', {
    title: 'New lease', errors: [], ...data,
    values: {
      unit_id: unit ? unit.id : '',
      start_date: start,
      end_date: addDays(addMonths(start, 12), -1),
      rent_amount: unit ? unit.rent_amount : '',
      deposit: 0,
      rent_frequency: 'yearly',
    },
  });
});

router.post('/leases', (req, res) => {
  const values = {
    unit_id: toInt(req.body.unit_id),
    tenant_id: toInt(req.body.tenant_id),
    start_date: clean(req.body.start_date),
    end_date: clean(req.body.end_date),
    rent_amount: clean(req.body.rent_amount),
    deposit: clean(req.body.deposit),
    rent_frequency: clean(req.body.rent_frequency),
  };
  const errors = [];

  const unit = ownedUnit(req, values.unit_id);
  if (!unit) errors.push(fieldError('unit_id', 'Please choose one of your units.'));
  else if (unit.status !== 'vacant' || q.unitHasActiveLease(unit.id)) errors.push(fieldError('unit_id', 'Leases can only be created on vacant units.'));

  const tenant = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'tenant'").get(values.tenant_id);
  if (!tenant) errors.push(fieldError('tenant_id', 'Please choose a tenant.'));
  else if (db.prepare("SELECT 1 FROM leases WHERE tenant_id = ? AND status = 'active'").get(tenant.id)) {
    errors.push(fieldError('tenant_id', `${tenant.name} already has an active lease.`));
  }

  if (!isDate(values.start_date)) errors.push(fieldError('start_date', 'Start date is required.'));
  if (!isDate(values.end_date)) errors.push(fieldError('end_date', 'End date is required.'));
  if (isDate(values.start_date) && isDate(values.end_date) && values.end_date <= values.start_date) {
    errors.push(fieldError('end_date', 'End date must be after the start date.'));
  }
  // Rent defaults to the unit's rent when left blank.
  const rent = values.rent_amount === '' && unit ? unit.rent_amount : toNumber(values.rent_amount);
  const deposit = values.deposit === '' ? 0 : toNumber(values.deposit);
  if (!(rent > 0)) errors.push(fieldError('rent_amount', 'Rent amount must be greater than 0.'));
  if (!(deposit >= 0)) errors.push(fieldError('deposit', 'Deposit must be 0 or more.'));
  if (!oneOf(values.rent_frequency, RENT_FREQUENCIES)) errors.push(fieldError('rent_frequency', 'Please choose a rent frequency.'));

  if (errors.length) {
    return res.status(400).render('landlord/lease-form', { title: 'New lease', errors, values, ...leaseFormData(req) });
  }

  // Create the lease, occupy the unit and raise the first invoice — all in one transaction.
  const leaseId = db.transaction(() => {
    const result = db.prepare(`INSERT INTO leases (unit_id, tenant_id, start_date, end_date, rent_amount, deposit, rent_frequency)
                               VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(unit.id, tenant.id, values.start_date, values.end_date, rent, deposit, values.rent_frequency);
    db.prepare("UPDATE units SET status = 'occupied' WHERE id = ?").run(unit.id);
    createInvoice(result.lastInsertRowid, rent, values.start_date, periodLabel(values.rent_frequency, values.start_date));
    return result.lastInsertRowid;
  })();

  req.flash('success', `Lease created for ${tenant.name}. The unit is now occupied and the first invoice was generated.`);
  res.redirect(`/landlord/leases/${leaseId}`);
});

router.get('/leases/:id', (req, res) => {
  const lease = ownedLease(req, req.params.id);
  if (!lease) return notFound(res);
  res.render('landlord/lease', { title: 'Lease details', lease, invoices: q.listInvoices({ leaseId: lease.id }) });
});

// End a lease: lease becomes "ended" and the unit becomes "vacant".
router.post('/leases/:id/end', (req, res) => {
  const lease = ownedLease(req, req.params.id);
  if (!lease) return notFound(res);
  if (lease.status !== 'active') {
    req.flash('error', 'This lease has already ended.');
  } else {
    db.transaction(() => {
      db.prepare("UPDATE leases SET status = 'ended' WHERE id = ?").run(lease.id);
      db.prepare("UPDATE units SET status = 'vacant' WHERE id = ?").run(lease.unit_id);
    })();
    req.flash('success', `Lease ended. ${lease.property_name} - ${lease.unit_number} is now vacant.`);
  }
  res.redirect(`/landlord/leases/${lease.id}`);
});

/* ------------------------------- INVOICES ------------------------------ */

router.get('/invoices', (req, res) => {
  const status = oneOf(req.query.status, INVOICE_STATUSES) ? req.query.status : null;
  res.render('landlord/invoices', { title: 'Invoices', invoices: q.listInvoices({ landlordId: req.user.id, status }), status });
});

/** Suggest the next invoice for a lease: one period after its latest invoice. */
function suggestInvoice(lease) {
  const last = db.prepare('SELECT due_date FROM invoices WHERE lease_id = ? ORDER BY due_date DESC LIMIT 1').get(lease.id);
  const months = lease.rent_frequency === 'monthly' ? 1 : 12;
  const due = last ? addMonths(last.due_date, months) : lease.start_date;
  return { lease_id: lease.id, amount: lease.rent_amount, due_date: due, period_label: periodLabel(lease.rent_frequency, due) };
}

router.get('/invoices/new', (req, res) => {
  const leases = q.listLeases({ landlordId: req.user.id, status: 'active' });
  const lease = leases.find((l) => String(l.id) === String(req.query.lease_id));
  res.render('landlord/invoice-form', {
    title: 'Generate invoice', errors: [], leases,
    values: lease ? suggestInvoice(lease) : { due_date: today() },
  });
});

router.post('/invoices', (req, res) => {
  const values = {
    lease_id: toInt(req.body.lease_id),
    amount: toNumber(req.body.amount),
    due_date: clean(req.body.due_date),
    period_label: clean(req.body.period_label),
  };
  const errors = [];
  const lease = ownedLease(req, values.lease_id);
  if (!lease || lease.status !== 'active') errors.push(fieldError('lease_id', 'Please choose one of your active leases.'));
  if (!(values.amount > 0)) errors.push(fieldError('amount', 'Amount must be greater than 0.'));
  if (!isDate(values.due_date)) errors.push(fieldError('due_date', 'Due date is required.'));
  if (!values.period_label) errors.push(fieldError('period_label', 'Period label is required (e.g. "2026 Annual Rent").'));
  if (errors.length) {
    const leases = q.listLeases({ landlordId: req.user.id, status: 'active' });
    return res.status(400).render('landlord/invoice-form', { title: 'Generate invoice', errors, leases, values });
  }
  const id = createInvoice(lease.id, values.amount, values.due_date, values.period_label);
  req.flash('success', 'Invoice generated.');
  res.redirect(`/landlord/invoices/${id}`);
});

/** Render the invoice page (used by GET and when the payment form has errors). */
function renderInvoice(res, invoice, errors = [], values = {}) {
  res.status(errors.length ? 400 : 200).render('invoice', {
    title: invoice.invoice_number,
    invoice,
    payments: q.listPayments({ invoiceId: invoice.id }),
    base: '/landlord',
    canRecordPayment: invoice.balance > 0,
    errors,
    values: { paid_on: today(), method: 'transfer', amount: invoice.balance, ...values },
  });
}

router.get('/invoices/:id', (req, res) => {
  const invoice = ownedInvoice(req, req.params.id);
  if (!invoice) return notFound(res);
  renderInvoice(res, invoice);
});

/* ------------------------------- PAYMENTS ------------------------------ */

// Record a payment against an invoice
router.post('/invoices/:id/payments', (req, res) => {
  const invoice = ownedInvoice(req, req.params.id);
  if (!invoice) return notFound(res);

  const values = {
    amount: toNumber(req.body.amount),
    method: clean(req.body.method),
    reference: clean(req.body.reference),
    paid_on: clean(req.body.paid_on),
  };
  const errors = [];
  if (invoice.balance <= 0) errors.push('This invoice is already fully paid.');
  if (!(values.amount > 0)) errors.push(fieldError('amount', 'Amount must be greater than 0.'));
  // Small tolerance (half a kobo) for decimal rounding.
  else if (values.amount > invoice.balance + 0.005) errors.push(fieldError('amount', `Amount cannot be more than the balance of ${res.app.locals.money(invoice.balance)}.`));
  if (!oneOf(values.method, PAYMENT_METHODS)) errors.push(fieldError('method', 'Please choose a payment method.'));
  if (!isDate(values.paid_on)) errors.push(fieldError('paid_on', 'Payment date is required.'));
  else if (values.paid_on > today()) errors.push(fieldError('paid_on', 'Payment date cannot be in the future.'));
  if (errors.length) return renderInvoice(res, invoice, errors, values);

  const paymentId = createPayment(invoice.id, values.amount, values.method, values.reference, values.paid_on, req.user.id);
  req.flash('success', 'Payment recorded and receipt generated.');
  res.redirect(`/landlord/payments/${paymentId}/receipt`);
});

router.get('/payments', (req, res) => {
  res.render('landlord/payments', { title: 'Payments', payments: q.listPayments({ landlordId: req.user.id }) });
});

// Printable receipt
router.get('/payments/:id/receipt', (req, res) => {
  const payment = ownedPayment(req, req.params.id);
  if (!payment) return notFound(res);
  res.render('receipt', { title: payment.receipt_number, payment, base: '/landlord' });
});

/* ------------------------------ MAINTENANCE ---------------------------- */

router.get('/maintenance', (req, res) => {
  const status = oneOf(req.query.status, MAINTENANCE_STATUSES) ? req.query.status : null;
  res.render('landlord/maintenance', {
    title: 'Maintenance requests', requests: q.listMaintenance({ landlordId: req.user.id, status }), status,
  });
});

// Update the status of a request and add/replace the landlord's note
router.post('/maintenance/:id', (req, res) => {
  const request = ownedRequest(req, req.params.id);
  if (!request) return notFound(res);
  const status = clean(req.body.status);
  const note = clean(req.body.landlord_note);
  if (!oneOf(status, MAINTENANCE_STATUSES)) {
    req.flash('error', 'Please choose a valid status.');
  } else if (note.length > 1000) {
    req.flash('error', 'The note is too long (maximum 1000 characters).');
  } else {
    db.prepare('UPDATE maintenance_requests SET status = ?, landlord_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(status, note || null, request.id);
    req.flash('success', `Request "${request.title}" updated.`);
  }
  res.redirect('/landlord/maintenance');
});

export default router;
