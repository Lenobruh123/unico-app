import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '..', 'unico-data.json');
const FRONTEND_SEED_FILE = path.resolve(__dirname, '..', '..', 'src', 'data', 'seedData.js');

const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

const userIds = new Set(db.users.map((u) => u.id));
const userMap = new Map(db.users.map((u) => [u.id, u]));
const listingIds = new Set(db.listings.map((l) => l.id));
const orderIds = new Set(db.orders.map((o) => o.id));

const errors = [];

for (const l of db.listings) {
  const seller = userMap.get(l.sellerId);
  if (!seller) {
    errors.push(`Listing ${l.id} tham chiếu sellerId không tồn tại: ${l.sellerId}`);
  } else {
    if (l.sellerName && seller.name && l.sellerName !== seller.name) {
      errors.push(`Listing ${l.id} lệch sellerName: "${l.sellerName}" != "${seller.name}"`);
    }
    if (l.school && seller.school && l.school !== seller.school) {
      errors.push(`Listing ${l.id} lệch school: "${l.school}" != "${seller.school}"`);
    }
  }
}

for (const o of db.orders) {
  if (o.buyerId !== 'guest' && !userIds.has(o.buyerId)) {
    errors.push(`Order ${o.id} tham chiếu buyerId không tồn tại: ${o.buyerId}`);
  }
  for (const it of o.items || []) {
    if (!listingIds.has(it.id)) {
      errors.push(`Order ${o.id} chứa sản phẩm không tồn tại: ${it.id}`);
    }
  }
}

for (const m of db.messages) {
  if (m.listingId !== 'general' && !listingIds.has(m.listingId)) {
    errors.push(`Message ${m.id} tham chiếu listingId không tồn tại: ${m.listingId}`);
  }
}

for (const r of db.reviews) {
  if (!listingIds.has(r.listingId)) {
    errors.push(`Review ${r.id} tham chiếu listingId không tồn tại: ${r.listingId}`);
  }
}

for (const [uid, favs] of Object.entries(db.favoriteIdsByUser || {})) {
  if (uid !== 'guest' && !userIds.has(uid)) {
    errors.push(`favoriteIdsByUser có key user không tồn tại: ${uid}`);
  }
  for (const fid of favs) {
    if (!listingIds.has(fid)) {
      errors.push(`favoriteIdsByUser[${uid}] có listingId không tồn tại: ${fid}`);
    }
  }
}

if (errors.length > 0) {
  console.error('LỖI TOÀN VẸN DỮ LIỆU:', errors);
  process.exit(1);
}

const demoUsers = db.users.slice(0, 2);
const normalizeSeedUrl = (u) => (typeof u === 'string' && u.startsWith('/products/') ? `.${u}` : u);
const frontendSeed = {
  ...db,
  listings: db.listings.map((item) => ({
    ...item,
    image: normalizeSeedUrl(item.image),
    ...(Array.isArray(item.images)
      ? { images: item.images.map(normalizeSeedUrl) }
      : {})
  })),
  orders: (db.orders || []).map((ord) => ({
    ...ord,
    items: (ord.items || []).map((it) => ({
      ...it,
      image: normalizeSeedUrl(it.image)
    }))
  }))
};

const outputJs = `export const UNVERIFIED_ORDER_LIMIT = 200000;
export const KNOSPAY_FEE_RATE = 0.05;
export const DEMO_USERS = ${JSON.stringify(demoUsers, null, 2)};
export const SEED_DATA = ${JSON.stringify(frontendSeed, null, 2)};
`;

fs.writeFileSync(FRONTEND_SEED_FILE, outputJs, 'utf8');

const stats = {
  ok: true,
  users: db.users.length,
  listings: {
    total: db.listings.length,
    twoHand: db.listings.filter((x) => x.type === '2hand').length,
    service: db.listings.filter((x) => x.type === 'service').length,
    diy: db.listings.filter((x) => x.type === 'diy').length,
    soldOut2hand: db.listings.filter((x) => x.type === '2hand' && x.stock === 0).length
  },
  orders: {
    total: db.orders.length,
    byStatus: db.orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {})
  },
  messages: {
    total: db.messages.length,
    threads: new Set(db.messages.map((m) => m.listingId)).size
  },
  reviews: db.reviews.length,
  favoritesByUser: Object.fromEntries(
    Object.entries(db.favoriteIdsByUser || {}).map(([k, v]) => [k, v.length])
  )
};

console.log(JSON.stringify(stats, null, 2));
