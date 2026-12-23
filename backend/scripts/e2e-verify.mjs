import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SOURCE_DB = path.join(ROOT, 'backend', 'unico-data.json');
const TEMP_DB = path.join(os.tmpdir(), `unico-e2e-${process.pid}-${Date.now()}.json`);
const TEST_PORT = 4599;
const BASE = `http://127.0.0.1:${TEST_PORT}`;

const ADMIN_EMAIL = 'admin.e2e@unico.test';
const ADMIN_PASSWORD = 'AdminPassword123!';

fs.copyFileSync(SOURCE_DB, TEMP_DB);

let serverProc = null;
let passed = 0;
let failed = 0;

async function req(pathname, { method = 'GET', token = '', body = undefined, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  let payload = body;
  if (body && !(body instanceof FormData) && typeof body === 'object') {
    reqHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers: reqHeaders,
    body: payload
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}: ${err.message}`);
  }
}

async function waitForServer(timeoutMs = 10000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/ping`);
      if (res.ok) return;
    } catch {
      // wait
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Test server did not become ready in time');
}

async function run() {
  serverProc = spawn(process.execPath, [path.join(ROOT, 'backend', 'server.js')], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      UNICO_LOCAL_MODE: '1',
      UNICO_LOCAL_DB_FILE: TEMP_DB,
      SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      AUTH_TOKEN_SECRET: 'e2e-test-secret-key-at-least-32-characters-long',
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
      ADMIN_NAME: 'Admin E2E'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await waitForServer();
  console.log(`UniCo E2E Test Suite running against ${BASE}\n`);

  let userToken = '';
  let userId = '';
  let buyerToken = '';
  let adminToken = '';
  let createdListingId = '';
  let createdOrderId = '';

  await test('GET /api/ping returns 200', async () => {
    const r = await req('/api/ping');
    assert.equal(r.status, 200);
    assert.equal(r.data.ok, true);
  });

  await test('GET /api/health returns healthy status', async () => {
    const r = await req('/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.ok, true);
  });

  await test('GET /api/bootstrap returns listings and reviews', async () => {
    const r = await req('/api/bootstrap');
    assert.equal(r.status, 200);
    assert.ok(Array.isArray(r.data.listings) && r.data.listings.length > 0);
    assert.ok(Array.isArray(r.data.reviews));
  });

  await test('Vietnamese diacritic-insensitive search (đèn vs den)', async () => {
    const a = await req('/api/listings?q=' + encodeURIComponent('đèn'));
    const b = await req('/api/listings?q=den');
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(a.data.total, b.data.total);
    assert.ok(a.data.total > 0);
  });

  await test('Listings sorting price-asc and price-desc', async () => {
    const asc = await req('/api/listings?sort=price-asc');
    const desc = await req('/api/listings?sort=price-desc');
    assert.equal(asc.status, 200);
    assert.equal(desc.status, 200);
    assert.ok(asc.data.items[0].price <= asc.data.items[asc.data.items.length - 1].price);
    assert.ok(desc.data.items[0].price >= desc.data.items[desc.data.items.length - 1].price);
  });

  await test('Register unverified email account & fetch /api/auth/me', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Nguyễn Văn Test',
        role: 'Học sinh THPT',
        school: 'THPT Tùng Thiện',
        contact: 'e2e.seller@gmail.com',
        password: 'Password123!'
      }
    });
    assert.equal(r.status, 201);
    assert.ok(r.data.token);
    assert.equal(r.data.user.verified, false);
    userToken = r.data.token;
    userId = r.data.user.id;

    const me = await req('/api/auth/me', { token: userToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.id, userId);
  });

  await test('Register and login with phone number contact', async () => {
    const reg = await req('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Trần Thị Buyer',
        role: 'Sinh viên Đại học / Cao đẳng',
        school: 'THPT Sơn Tây',
        contact: '0987654321',
        password: 'BuyerPass123!'
      }
    });
    assert.equal(reg.status, 201);
    const login = await req('/api/auth/login', {
      method: 'POST',
      body: { contact: '0987654321', password: 'BuyerPass123!' }
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    buyerToken = login.data.token;
  });

  await test('PATCH /api/auth/me updates profile name & school', async () => {
    const upd = await req('/api/auth/me', {
      method: 'PATCH',
      token: userToken,
      body: { name: 'Nguyễn Văn Updated', school: 'THPT Sơn Tây' }
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.user.name, 'Nguyễn Văn Updated');
    assert.equal(upd.data.user.school, 'THPT Sơn Tây');
    userToken = upd.data.token;
  });

  await test('POST /api/auth/change-password validates current password & updates', async () => {
    const wrong = await req('/api/auth/change-password', {
      method: 'POST',
      token: userToken,
      body: { currentPassword: 'WrongPassword', newPassword: 'NewPassword456!' }
    });
    assert.equal(wrong.status, 401);

    const ok = await req('/api/auth/change-password', {
      method: 'POST',
      token: userToken,
      body: { currentPassword: 'Password123!', newPassword: 'NewPassword456!' }
    });
    assert.equal(ok.status, 200);

    const relogin = await req('/api/auth/login', {
      method: 'POST',
      body: { contact: 'e2e.seller@gmail.com', password: 'NewPassword456!' }
    });
    assert.equal(relogin.status, 200);
    userToken = relogin.data.token;
  });

  await test('Unverified user blocked from creating listing (403)', async () => {
    const r = await req('/api/listings', {
      method: 'POST',
      token: userToken,
      body: { title: 'Test Blocked', price: 100000, type: '2hand' }
    });
    assert.equal(r.status, 403);
  });

  await test('Security: unauthenticated /api/orders (401) & non-admin /api/admin/users (403)', async () => {
    const r1 = await req('/api/orders');
    assert.equal(r1.status, 401);
    const r2 = await req('/api/admin/users', { token: userToken });
    assert.equal(r2.status, 403);
  });

  await test('Admin login & verify user account', async () => {
    const login = await req('/api/auth/login', {
      method: 'POST',
      body: { contact: ADMIN_EMAIL, password: ADMIN_PASSWORD }
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.isAdmin, true);
    adminToken = login.data.token;

    const ver = await req(`/api/admin/users/${encodeURIComponent(userId)}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { verified: true, verifiedMethod: 'student_card' }
    });
    assert.equal(ver.status, 200);
    assert.equal(ver.data.user.verified, true);
  });

  await test('Verified user creates and updates listing', async () => {
    const created = await req('/api/listings', {
      method: 'POST',
      token: userToken,
      body: {
        title: 'Giáo trình Giải tích E2E',
        price: 150000,
        type: '2hand',
        stock: 2,
        school: 'THPT Sơn Tây'
      }
    });
    assert.equal(created.status, 201);
    assert.ok(created.data.item?.id);
    createdListingId = created.data.item.id;

    const patched = await req(`/api/listings/${encodeURIComponent(createdListingId)}`, {
      method: 'PATCH',
      token: userToken,
      body: { price: 140000, title: 'Giáo trình Giải tích E2E (Đã cập nhật)' }
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.data.item.price, 140000);
  });

  await test('Buyer creates KnosPay order, confirms payment & completes delivery', async () => {
    const created = await req('/api/orders', {
      method: 'POST',
      token: buyerToken,
      body: {
        items: [{ id: createdListingId, qty: 1 }],
        paymentMode: 'knospay',
        paymentMethod: 'VietQR'
      }
    });
    assert.equal(created.status, 201);
    const ord = created.data.order;
    assert.ok(ord?.id);
    assert.equal(ord.knosPayFee, Math.round(140000 * 0.05));
    createdOrderId = ord.id;

    const paid = await req(`/api/orders/${encodeURIComponent(createdOrderId)}/confirm-payment`, {
      method: 'POST',
      token: buyerToken
    });
    assert.equal(paid.status, 200);
    assert.equal(paid.data.order.status, 'escrow_holding');

    const delivered = await req(`/api/orders/${encodeURIComponent(createdOrderId)}/status`, {
      method: 'PATCH',
      token: userToken,
      body: { status: 'delivered', actorRole: 'seller' }
    });
    assert.equal(delivered.status, 200);

    const completed = await req(`/api/orders/${encodeURIComponent(createdOrderId)}/status`, {
      method: 'PATCH',
      token: buyerToken,
      body: { status: 'completed', actorRole: 'buyer' }
    });
    assert.equal(completed.status, 200);
    assert.equal(completed.data.order.status, 'completed');
  });

  await test('Self-review blocked (403) & buyer review succeeds (201)', async () => {
    const selfRev = await req('/api/reviews', {
      method: 'POST',
      token: userToken,
      body: { listingId: createdListingId, rating: 5, comment: 'Self review' }
    });
    assert.equal(selfRev.status, 403);

    const buyerRev = await req('/api/reviews', {
      method: 'POST',
      token: buyerToken,
      body: { listingId: createdListingId, orderId: createdOrderId, rating: 5, comment: 'Sách đẹp, giao đúng giờ!' }
    });
    assert.equal(buyerRev.status, 201);
  });

  await test('Messaging send and user-scoped inbox fetch', async () => {
    const sent = await req('/api/messages', {
      method: 'POST',
      token: buyerToken,
      body: { listingId: createdListingId, text: 'Chiều 5h gặp cổng trường nhé!' }
    });
    assert.equal(sent.status, 201);
    const inbox = await req('/api/messages', { token: userToken });
    assert.equal(inbox.status, 200);
    assert.ok(inbox.data.messages.some((m) => m.listingId === createdListingId));
  });

  await test('Admin revokes user verification', async () => {
    const rev = await req(`/api/admin/users/${encodeURIComponent(userId)}/verify`, {
      method: 'PATCH',
      token: adminToken,
      body: { verified: false }
    });
    assert.equal(rev.status, 200);
    assert.equal(rev.data.user.verified, false);
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exitCode = 1;
}

run()
  .catch((err) => {
    console.error('Fatal E2E error:', err);
    process.exitCode = 1;
  })
  .finally(() => {
    if (serverProc) serverProc.kill('SIGTERM');
    try {
      fs.unlinkSync(TEMP_DB);
    } catch {
      // ignore
    }
  });
