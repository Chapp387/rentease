/**
 * src/reset.js
 * ---------------------------------------------------------------
 * "pnpm reset-db" — deletes the SQLite database file.
 * The next time the app starts, db.js recreates the tables and
 * seeds the demo data again.
 *
 * (We do not import db.js here, because that would open/create the
 * database we are trying to delete.)
 */
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(import.meta.dirname, '..', 'data', 'rentease.db');

// SQLite in WAL mode also keeps "-wal" and "-shm" side files.
for (const file of [DB_PATH, DB_PATH + '-wal', DB_PATH + '-shm']) {
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
    console.log('Deleted', file);
  }
}
console.log('Database reset. Start the app (pnpm start) to re-create it with demo data.');
