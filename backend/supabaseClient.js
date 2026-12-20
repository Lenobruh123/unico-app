import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));
loadEnvFile(path.join(ROOT_DIR, '.env.local'));

function detectKeyType(key) {
  if (!key) return 'none';
  if (key.startsWith('sb_secret_')) return 'service_secret';
  if (key.startsWith('sb_publishable_')) return 'publishable_anon';
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload?.role) return String(payload.role);
    } catch {
      // ignore non-JWT keys
    }
  }
  return 'custom';
}

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim();
const SUPABASE_KEY = String(
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY || ''
).trim();

export const SUPABASE_KEY_TYPE = detectKeyType(SUPABASE_KEY);

if (SUPABASE_URL && SUPABASE_KEY && (SUPABASE_KEY_TYPE === 'anon' || SUPABASE_KEY_TYPE === 'publishable_anon')) {
  console.warn(
    '[Supabase] CẢNH BÁO: Backend đang dùng key anon/publishable thay vì SUPABASE_SERVICE_ROLE_KEY (sb_secret_...). Điều này sẽ gây lỗi 42501 permission denied khi RLS bật.'
  );
}

export const IS_LOCAL_TURBO_MODE =
  process.env.UNICO_LOCAL_MODE === '1' ||
  String(process.env.UNICO_LOCAL_MODE || '').toLowerCase() === 'true';

export const supabase = !IS_LOCAL_TURBO_MODE && SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    })
  : null;

export function isSupabaseEnabled() {
  return Boolean(supabase);
}
