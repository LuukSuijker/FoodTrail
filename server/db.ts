import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, "..", "data");
mkdirSync(dataDir, { recursive: true });

export const db = new Database(join(dataDir, "foodtrail.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
// Verwijderde gegevens overschrijven met nullen i.p.v. alleen als vrij markeren (recht op vergetelheid).
db.pragma("secure_delete = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_name TEXT NOT NULL,
    address TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    cuisine TEXT,
    rating INTEGER,
    price_level INTEGER,
    notes TEXT,
    dish TEXT,
    photo TEXT,
    visited_on TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS wishlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_name TEXT NOT NULL,
    address TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    cuisine TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Betalingen vallen onder de fiscale bewaarplicht (AVG art. 17 lid 3 sub b) en worden
  -- daarom NIET mee gewist met het account: user_id wordt NULL en de factuurgegevens blijven
  -- tot retain_until bewaard. Gesimuleerde betalingen (simulated = 1) hebben die plicht niet.
  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reference TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    interval TEXT NOT NULL,
    simulated INTEGER NOT NULL DEFAULT 0,
    customer_name TEXT,
    customer_email TEXT,
    account_deleted_at TEXT,
    retain_until TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_visits_user ON visits(user_id);
  CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlist(user_id);
  CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
`);

// --- Migraties: kolommen die later zijn toegevoegd (abonnement) ---
function addColumn(table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

addColumn("users", "plan", "TEXT NOT NULL DEFAULT 'free'");
addColumn("users", "plus_until", "TEXT");
addColumn("users", "plus_auto_renew", "INTEGER NOT NULL DEFAULT 0");
addColumn("users", "billing_interval", "TEXT");
addColumn("users", "token_version", "INTEGER NOT NULL DEFAULT 0");

// Oude payments-tabel (NOT NULL + ON DELETE CASCADE) ombouwen naar de bewaar-variant.
// SQLite kan constraints niet wijzigen, dus: nieuwe tabel, data kopiëren, omwisselen.
const paymentsSql = (
  db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='payments'").get() as
    | { sql: string }
    | undefined
)?.sql;
if (paymentsSql?.includes("ON DELETE CASCADE")) {
  db.pragma("foreign_keys = OFF");
  db.transaction(() => {
    db.exec(`
      CREATE TABLE payments_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        reference TEXT NOT NULL,
        amount_cents INTEGER NOT NULL,
        interval TEXT NOT NULL,
        simulated INTEGER NOT NULL DEFAULT 0,
        customer_name TEXT,
        customer_email TEXT,
        account_deleted_at TEXT,
        retain_until TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      -- Alle bestaande betalingen komen uit de gesimuleerde checkout.
      INSERT INTO payments_new (id, user_id, reference, amount_cents, interval, simulated, created_at)
        SELECT id, user_id, reference, amount_cents, interval, 1, created_at FROM payments;
      DROP TABLE payments;
      ALTER TABLE payments_new RENAME TO payments;
      CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
    `);
  })();
  db.pragma("foreign_keys = ON");
}

// Bewaarde betalingen van verwijderde accounts opruimen zodra de bewaartermijn verstreken is.
export function purgeExpiredPayments(): number {
  return db
    .prepare("DELETE FROM payments WHERE user_id IS NULL AND retain_until IS NOT NULL AND retain_until < datetime('now')")
    .run().changes;
}
