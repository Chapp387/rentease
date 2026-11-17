/**
 * src/routes/auth.js
 * ---------------------------------------------------------------
 * Authentication and account routes, shared by every role:
 *   GET  /                  -> redirect to the user's dashboard
 *   GET  /login, POST /login
 *   GET  /register, POST /register  (landlord or tenant only)
 *   POST /logout
 *   GET  /profile, POST /profile, POST /profile/password
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { requireAuth } from '../middleware.js';
import { clean, isEmail, oneOf, fieldError } from '../validation.js';

const router = Router();

/** Where each role lands after logging in. */
function dashboardFor(user) {
  return `/${user.role}`; // /admin, /landlord or /tenant
}

// Home page: send logged-in users to their dashboard, others to login.
router.get('/', (req, res) => {
  res.redirect(req.user ? dashboardFor(req.user) : '/login');
});

/* ---------------------------- LOGIN ---------------------------- */
router.get('/login', (req, res) => {
  if (req.user) return res.redirect(dashboardFor(req.user));
  res.render('auth/login', { title: 'Log in', errors: [], values: {} });
});

router.post('/login', (req, res, next) => {
  const email = clean(req.body.email).toLowerCase();
  const password = req.body.password || '';

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  // Use the same message for "no such user" and "wrong password" so attackers
  // cannot find out which email addresses are registered.
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).render('auth/login', {
      title: 'Log in',
      errors: ['Invalid email or password.'],
      values: { email },
    });
  }

  // Create a brand new session id on login (prevents session fixation attacks).
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    req.flash('success', `Welcome back, ${user.name}!`);
    req.session.save(() => res.redirect(dashboardFor(user)));
  });
});

/* --------------------------- REGISTER -------------------------- */
router.get('/register', (req, res) => {
  if (req.user) return res.redirect(dashboardFor(req.user));
  res.render('auth/register', { title: 'Create account', errors: [], values: { role: 'tenant' } });
});

router.post('/register', (req, res, next) => {
  const values = {
    name: clean(req.body.name),
    email: clean(req.body.email).toLowerCase(),
    phone: clean(req.body.phone),
    role: clean(req.body.role),
  };
  const password = req.body.password || '';
  const confirm = req.body.confirm_password || '';

  // Validate the form
  const errors = [];
  if (values.name.length < 2) errors.push(fieldError('name', 'Please enter your full name.'));
  if (!isEmail(values.email)) errors.push(fieldError('email', 'Please enter a valid email address.'));
  // Admin accounts cannot be self-registered: only landlord or tenant is allowed.
  if (!oneOf(values.role, ['landlord', 'tenant'])) errors.push(fieldError('role', 'Please choose Landlord or Tenant.'));
  if (password.length < 6) errors.push(fieldError('password', 'Password must be at least 6 characters.'));
  if (password !== confirm) errors.push(fieldError('confirm_password', 'Passwords do not match.'));
  if (!errors.length && db.prepare('SELECT id FROM users WHERE email = ?').get(values.email)) {
    errors.push(fieldError('email', 'An account with this email already exists.'));
  }
  if (errors.length) {
    return res.status(400).render('auth/register', { title: 'Create account', errors, values });
  }

  const result = db.prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(values.name, values.email, values.phone || null, bcrypt.hashSync(password, 10), values.role);

  // Log the new user in straight away (with a fresh session).
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = result.lastInsertRowid;
    req.flash('success', 'Your account has been created.');
    req.session.save(() => res.redirect(`/${values.role}`));
  });
});

/* ---------------------------- LOGOUT --------------------------- */
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('rentease.sid');
    res.redirect('/login');
  });
});

/* ---------------------------- PROFILE -------------------------- */
router.get('/profile', requireAuth, (req, res) => {
  res.render('profile', { title: 'My profile', errors: [], values: req.user });
});

// Update name and phone number
router.post('/profile', requireAuth, (req, res) => {
  const values = { ...req.user, name: clean(req.body.name), phone: clean(req.body.phone) };
  if (values.name.length < 2) {
    return res.status(400).render('profile', { title: 'My profile', errors: ['Please enter your full name.'], values });
  }
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(values.name, values.phone || null, req.user.id);
  req.flash('success', 'Profile updated.');
  res.redirect('/profile');
});

// Change password (the current password must be entered first)
router.post('/profile/password', requireAuth, (req, res) => {
  const current = req.body.current_password || '';
  const password = req.body.new_password || '';
  const confirm = req.body.confirm_password || '';
  const { password_hash } = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);

  const errors = [];
  if (!bcrypt.compareSync(current, password_hash)) errors.push(fieldError('current_password', 'Your current password is incorrect.'));
  if (password.length < 6) errors.push(fieldError('new_password', 'New password must be at least 6 characters.'));
  if (password !== confirm) errors.push(fieldError('confirm_password', 'New passwords do not match.'));
  if (errors.length) {
    return res.status(400).render('profile', { title: 'My profile', errors, values: req.user });
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), req.user.id);
  req.flash('success', 'Password changed successfully.');
  res.redirect('/profile');
});

export default router;
