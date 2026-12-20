import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSupabaseEnabled, readRelationalDb } from '../db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, '..', 'unico-local-turbo.json');

if (!isSupabaseEnabled()) {
  console.error('Supabase chua duoc cau hinh trong .env nen khong the dong bo snapshot.');
  process.exit(1);
}

const started = Date.now();
const data = await readRelationalDb();
fs.writeFileSync(OUT_FILE, JSON.stringify(data, null, 2), 'utf8');
console.log(
  `[UniCo Local Turbo] Da dong bo snapshot tu Supabase trong ${Date.now() - started}ms: ` +
    `${data.users.length} users, ${data.listings.length} listings, ${data.orders.length} orders, ${data.messages.length} messages.`
);
