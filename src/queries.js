/**
 * src/queries.js
 * ---------------------------------------------------------------
 * Reusable read queries shared by the admin, landlord and tenant
 * routes. Each list function accepts optional filters; a filter
 * left as null is ignored thanks to the "(? IS NULL OR column = ?)"
 * pattern. Every value is passed as a parameter (no string building).
 *
 * Ownership: landlordId filters by properties.landlord_id and
 * tenantId by leases.tenant_id / maintenance_requests.tenant_id,
 * so each role only ever receives its own rows.
 */
import db from './db.js';

/* ------------------------------ PROPERTIES ------------------------------ */

export function listProperties({ landlordId = null } = {}) {
  return db.prepare(`
    SELECT p.*, l.name AS landlord_name,
           (SELECT COUNT(*) FROM units u WHERE u.property_id = p.id) AS unit_count,
           (SELECT COUNT(*) FROM units u WHERE u.property_id = p.id AND u.status = 'occupied') AS occupied_count
    FROM properties p
    JOIN users l ON l.id = p.landlord_id
    WHERE (? IS NULL OR p.landlord_id = ?)
    ORDER BY p.name
  `).all(landlordId, landlordId);
}

export function getProperty(id) {
  return db.prepare('SELECT * FROM properties WHERE id = ?').get(id);
}

/* -------------------------------- UNITS --------------------------------- */

export function listUnits({ propertyId = null, landlordId = null, status = null } = {}) {
  return db.prepare(`
    SELECT u.*, p.name AS property_name, p.landlord_id,
           (SELECT t.name FROM leases le JOIN users t ON t.id = le.tenant_id
             WHERE le.unit_id = u.id AND le.status = 'active' LIMIT 1) AS tenant_name
    FROM units u
    JOIN properties p ON p.id = u.property_id
    WHERE (? IS NULL OR u.property_id = ?)
      AND (? IS NULL OR p.landlord_id = ?)
      AND (? IS NULL OR u.status = ?)
    ORDER BY p.name, u.unit_number
  `).all(propertyId, propertyId, landlordId, landlordId, status, status);
}

/** One unit together with its property name and landlord id (for ownership checks). */
export function getUnit(id) {
  return db.prepare(`
    SELECT u.*, p.name AS property_name, p.landlord_id
    FROM units u JOIN properties p ON p.id = u.property_id
    WHERE u.id = ?
  `).get(id);
}

/** Does this unit have an active lease? (used to block deletes) */
export function unitHasActiveLease(unitId) {
  return !!db.prepare("SELECT 1 FROM leases WHERE unit_id = ? AND status = 'active'").get(unitId);
}

/* -------------------------------- LEASES -------------------------------- */

const LEASE_SELECT = `
  SELECT le.*, u.unit_number, u.id AS unit_id, p.id AS property_id, p.name AS property_name,
         p.address, p.city, p.landlord_id,
         t.name AS tenant_name, t.email AS tenant_email, t.phone AS tenant_phone,
         ll.name AS landlord_name, ll.email AS landlord_email, ll.phone AS landlord_phone
  FROM leases le
  JOIN units u ON u.id = le.unit_id
  JOIN properties p ON p.id = u.property_id
  JOIN users t ON t.id = le.tenant_id
  JOIN users ll ON ll.id = p.landlord_id
`;

export function listLeases({ landlordId = null, tenantId = null, status = null } = {}) {
  return db.prepare(`${LEASE_SELECT}
    WHERE (? IS NULL OR p.landlord_id = ?)
      AND (? IS NULL OR le.tenant_id = ?)
      AND (? IS NULL OR le.status = ?)
    ORDER BY le.status, le.start_date DESC
  `).all(landlordId, landlordId, tenantId, tenantId, status, status);
}

export function getLease(id) {
  return db.prepare(`${LEASE_SELECT} WHERE le.id = ?`).get(id);
}

/* ------------------------------- INVOICES ------------------------------- */

const INVOICE_SELECT = `
  SELECT i.*, le.tenant_id, le.rent_frequency, le.status AS lease_status,
         u.unit_number, p.name AS property_name, p.address, p.city, p.landlord_id,
         t.name AS tenant_name, t.email AS tenant_email, t.phone AS tenant_phone,
         ll.name AS landlord_name, ll.email AS landlord_email, ll.phone AS landlord_phone,
         COALESCE((SELECT SUM(pa.amount) FROM payments pa WHERE pa.invoice_id = i.id), 0) AS paid
  FROM invoices i
  JOIN leases le ON le.id = i.lease_id
  JOIN units u ON u.id = le.unit_id
  JOIN properties p ON p.id = u.property_id
  JOIN users t ON t.id = le.tenant_id
  JOIN users ll ON ll.id = p.landlord_id
`;

/** Adds the "balance" (amount still owed) to an invoice row. */
function withBalance(invoice) {
  if (invoice) invoice.balance = Math.max(invoice.amount - invoice.paid, 0);
  return invoice;
}

export function listInvoices({ landlordId = null, tenantId = null, leaseId = null, status = null } = {}) {
  return db.prepare(`${INVOICE_SELECT}
    WHERE (? IS NULL OR p.landlord_id = ?)
      AND (? IS NULL OR le.tenant_id = ?)
      AND (? IS NULL OR i.lease_id = ?)
      AND (? IS NULL OR i.status = ?)
    ORDER BY i.due_date DESC, i.id DESC
  `).all(landlordId, landlordId, tenantId, tenantId, leaseId, leaseId, status, status).map(withBalance);
}

export function getInvoice(id) {
  return withBalance(db.prepare(`${INVOICE_SELECT} WHERE i.id = ?`).get(id));
}

/* ------------------------------- PAYMENTS ------------------------------- */

const PAYMENT_SELECT = `
  SELECT pa.*, i.invoice_number, i.period_label, i.amount AS invoice_amount, i.due_date,
         le.tenant_id, u.unit_number, p.name AS property_name, p.address, p.city, p.landlord_id,
         t.name AS tenant_name, t.email AS tenant_email, t.phone AS tenant_phone,
         ll.name AS landlord_name, ll.email AS landlord_email, ll.phone AS landlord_phone,
         r.name AS recorded_by_name
  FROM payments pa
  JOIN invoices i ON i.id = pa.invoice_id
  JOIN leases le ON le.id = i.lease_id
  JOIN units u ON u.id = le.unit_id
  JOIN properties p ON p.id = u.property_id
  JOIN users t ON t.id = le.tenant_id
  JOIN users ll ON ll.id = p.landlord_id
  LEFT JOIN users r ON r.id = pa.recorded_by
`;

export function listPayments({ landlordId = null, tenantId = null, invoiceId = null } = {}) {
  return db.prepare(`${PAYMENT_SELECT}
    WHERE (? IS NULL OR p.landlord_id = ?)
      AND (? IS NULL OR le.tenant_id = ?)
      AND (? IS NULL OR pa.invoice_id = ?)
    ORDER BY pa.paid_on DESC, pa.id DESC
  `).all(landlordId, landlordId, tenantId, tenantId, invoiceId, invoiceId);
}

/** One payment with everything needed to print a receipt. */
export function getPayment(id) {
  const payment = db.prepare(`${PAYMENT_SELECT} WHERE pa.id = ?`).get(id);
  if (payment) {
    // Balance left on the invoice right after THIS payment was recorded
    // (this payment plus every earlier one), so old receipts stay correct.
    const { paid } = db.prepare('SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE invoice_id = ? AND id <= ?')
      .get(payment.invoice_id, payment.id);
    payment.invoice_balance = Math.max(payment.invoice_amount - paid, 0);
  }
  return payment;
}

/* ------------------------------ MAINTENANCE ----------------------------- */

const MAINTENANCE_SELECT = `
  SELECT m.*, u.unit_number, p.name AS property_name, p.landlord_id,
         t.name AS tenant_name, t.phone AS tenant_phone
  FROM maintenance_requests m
  JOIN units u ON u.id = m.unit_id
  JOIN properties p ON p.id = u.property_id
  JOIN users t ON t.id = m.tenant_id
`;

export function listMaintenance({ landlordId = null, tenantId = null, status = null } = {}) {
  return db.prepare(`${MAINTENANCE_SELECT}
    WHERE (? IS NULL OR p.landlord_id = ?)
      AND (? IS NULL OR m.tenant_id = ?)
      AND (? IS NULL OR m.status = ?)
    ORDER BY CASE m.status WHEN 'open' THEN 1 WHEN 'in_progress' THEN 2 WHEN 'resolved' THEN 3 ELSE 4 END,
             CASE m.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
             m.created_at DESC
  `).all(landlordId, landlordId, tenantId, tenantId, status, status);
}

export function getMaintenance(id) {
  return db.prepare(`${MAINTENANCE_SELECT} WHERE m.id = ?`).get(id);
}

/* ------------------------------- SUMMARIES ------------------------------ */

/**
 * Money totals: total invoiced, total collected and outstanding arrears
 * (balance still owed). Pass landlordId / tenantId to limit the totals.
 */
export function moneySummary({ landlordId = null, tenantId = null } = {}) {
  const invoices = listInvoices({ landlordId, tenantId });
  const invoiced = invoices.reduce((sum, i) => sum + i.amount, 0);
  const collected = invoices.reduce((sum, i) => sum + i.paid, 0);
  const arrears = invoices.reduce((sum, i) => sum + i.balance, 0);
  const overdueCount = invoices.filter((i) => i.status === 'overdue').length;
  return { invoiced, collected, arrears, overdueCount };
}

/**
 * Rent collected per month for the last 12 months (oldest first), for the
 * dashboard bar chart. Pass landlordId to limit it to one landlord.
 * Returns [{ key: '2026-11', label: 'Nov', value: 200000, current: true }, ...]
 */
export function monthlyCollected({ landlordId = null } = {}) {
  const rows = db.prepare(`
    SELECT substr(pa.paid_on, 1, 7) AS ym, SUM(pa.amount) AS total
    FROM payments pa
    JOIN invoices i ON i.id = pa.invoice_id
    JOIN leases le ON le.id = i.lease_id
    JOIN units u ON u.id = le.unit_id
    JOIN properties p ON p.id = u.property_id
    WHERE (? IS NULL OR p.landlord_id = ?)
    GROUP BY ym
  `).all(landlordId, landlordId);
  const totals = Object.fromEntries(rows.map((r) => [r.ym, r.total]));

  const months = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: d.toLocaleString('en-GB', { month: 'short' }).slice(0, 3),
      year: d.getFullYear(),
      value: totals[key] || 0,
      current: i === 0,
    });
  }
  return months;
}
