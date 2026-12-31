import crypto from 'node:crypto';

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 ngày

function getTokenSecret() {
  const explicit = String(process.env.AUTH_TOKEN_SECRET || '').trim();
  if (explicit) return explicit;
  const derivedSeed = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_KEY ||
    'unico-local-dev-secret-change-in-production'
  ).trim();
  return crypto.createHash('sha256').update(`unico-jwt-secret:${derivedSeed}`).digest('hex');
}

export function hashPassword(plainPassword) {
  const clean = String(plainPassword || '');
  if (clean.length < 6) {
    const err = new Error('Mật khẩu phải có ít nhất 6 ký tự.');
    err.statusCode = 400;
    throw err;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (!storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derivedBuf = crypto.scryptSync(String(plainPassword || ''), salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64url');
}

function base64UrlDecode(str) {
  return Buffer.from(String(str), 'base64url').toString('utf8');
}

export function signSessionToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      role: user.isAdmin ? 'admin' : 'user',
      iat: now,
      exp: now + TOKEN_TTL_SECONDS
    })
  );
  const signingInput = `${header}.${payload}`;
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const signingInput = `${header}.${payload}`;
  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(signingInput)
    .digest('base64url');
  try {
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(payload));
    if (!decoded || !decoded.sub) return null;
    const now = Math.floor(Date.now() / 1000);
    const exp = Number(decoded.exp);
    if (!Number.isFinite(exp) || now > exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const authHeader = String(req.headers?.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

export function sanitizeUser(user) {
  if (!user || typeof user !== 'object') return null;
  const {
    _uuid: _hiddenUuid,
    _passwordHash: _hiddenPass,
    passwordHash: _hiddenPass2,
    password_hash: _hiddenPass3,
    ...pub
  } = user;
  return {
    ...pub,
    verified: Boolean(pub.verified),
    isAdmin: Boolean(pub.isAdmin || String(pub.role || '').toLowerCase().includes('quản trị') || pub.role === 'admin')
  };
}
