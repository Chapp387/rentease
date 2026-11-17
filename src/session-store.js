/**
 * src/session-store.js
 * ---------------------------------------------------------------
 * A very small session store that keeps express-session data in the
 * same SQLite database (table "sessions").
 *
 * Why? express-session's default MemoryStore loses every login when
 * the server restarts (e.g. on each Dokploy redeploy) and is not
 * meant for production. Saving sessions in SQLite fixes both, with
 * no extra dependency.
 */
import session from 'express-session';
import db from './db.js';

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    sid     TEXT PRIMARY KEY,
    data    TEXT NOT NULL,
    expires INTEGER NOT NULL  -- time in milliseconds when the session expires
  );
`);

const ONE_DAY = 24 * 60 * 60 * 1000;

export default class SQLiteStore extends session.Store {
  /** Load a session by id (or nothing if missing/expired). */
  get(sid, callback) {
    try {
      const row = db.prepare('SELECT data, expires FROM sessions WHERE sid = ?').get(sid);
      if (!row || row.expires < Date.now()) return callback(null, null);
      callback(null, JSON.parse(row.data));
    } catch (err) {
      callback(err);
    }
  }

  /** Save (insert or replace) a session. */
  set(sid, sess, callback) {
    try {
      const expires = sess.cookie && sess.cookie.expires ? new Date(sess.cookie.expires).getTime() : Date.now() + ONE_DAY;
      db.prepare('INSERT OR REPLACE INTO sessions (sid, data, expires) VALUES (?, ?, ?)').run(sid, JSON.stringify(sess), expires);
      // Occasionally clean up expired sessions so the table does not grow forever.
      if (Math.random() < 0.05) db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
      callback && callback(null);
    } catch (err) {
      callback && callback(err);
    }
  }

  /** Delete a session (used on logout). */
  destroy(sid, callback) {
    try {
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      callback && callback(null);
    } catch (err) {
      callback && callback(err);
    }
  }

  /** Extend a session's expiry time when the user is active. */
  touch(sid, sess, callback) {
    this.set(sid, sess, callback);
  }
}
