/**
 * src/middleware.js
 * ---------------------------------------------------------------
 * Small Express middleware functions shared by all routes:
 *   - flash messages (one-time messages shown after a redirect)
 *   - loadUser      : loads the logged-in user from the session
 *   - requireAuth   : blocks pages for visitors who are not logged in
 *   - requireRole   : blocks pages for users with the wrong role
 */
import db from './db.js';

/**
 * Flash messages.
 * req.flash('success', 'Saved!') stores a message in the session.
 * On the next request the message is moved into res.locals.flash
 * (so the views can show it) and removed from the session.
 */
export function flash(req, res, next) {
  req.flash = (type, message) => {
    req.session.flash = req.session.flash || [];
    req.session.flash.push({ type, message });
  };
  res.locals.flash = req.session.flash || [];
  delete req.session.flash;
  next();
}

/**
 * Load the current user (if any) from the database using the id
 * saved in the session. Makes the user available as req.user and
 * as currentUser in every view.
 */
export function loadUser(req, res, next) {
  req.user = null;
  if (req.session.userId) {
    req.user = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
      .get(req.session.userId) || null;
    // The account may have been deleted by an admin: forget the stale session id.
    if (!req.user) delete req.session.userId;
  }
  res.locals.currentUser = req.user;
  res.locals.currentPath = req.path;
  next();
}

/** Only allow logged-in users. Visitors are sent to the login page. */
export function requireAuth(req, res, next) {
  if (!req.user) {
    req.flash('error', 'Please log in to continue.');
    return res.redirect('/login');
  }
  next();
}

/**
 * Only allow users with one of the given roles.
 * Example: router.use(requireRole('admin'))
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      req.flash('error', 'Please log in to continue.');
      return res.redirect('/login');
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).render('error', {
        title: 'Access denied',
        status: 403,
        message: 'You do not have permission to view this page.',
      });
    }
    next();
  };
}
