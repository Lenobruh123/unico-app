import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { isSupabaseEnabled, supabase } from './supabaseClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const LISTING_IMAGES_BUCKET = String(process.env.SUPABASE_LISTING_BUCKET || 'listing-images').trim() || 'listing-images';
export const STUDENT_CARDS_BUCKET = String(process.env.SUPABASE_CARDS_BUCKET || 'student-cards').trim() || 'student-cards';

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Chỉ chấp nhận tệp ảnh JPG, PNG, WEBP hoặc GIF.');
    err.statusCode = 400;
    return cb(err);
  }
});

function sanitizeOwnerSegment(ownerId = 'anonymous') {
  const clean = String(ownerId || 'anonymous').replace(/[^a-zA-Z0-9._-]/g, '_');
  return clean || 'anonymous';
}

export async function persistListingImage(file, ownerId = 'anonymous') {
  if (!file || !file.buffer) return { url: '', path: null };
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const objectPath = `${sanitizeOwnerSegment(ownerId)}/${Date.now()}-${crypto.randomUUID()}${ext}`;

  if (isSupabaseEnabled() && supabase) {
    const { error } = await supabase.storage
      .from(LISTING_IMAGES_BUCKET)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype || 'image/jpeg',
        cacheControl: '31536000',
        upsert: false
      });
    if (error) {
      const uploadErr = new Error(`Lỗi tải ảnh tin đăng lên Supabase Storage (${LISTING_IMAGES_BUCKET}): ${error.message}`);
      uploadErr.statusCode = 500;
      throw uploadErr;
    }
    const { data } = supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(objectPath);
    return { url: data?.publicUrl || '', path: objectPath };
  }

  const localName = `listing-${Date.now()}-${crypto.randomUUID()}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, localName), file.buffer);
  return { url: `/uploads/${localName}`, path: null };
}

export async function persistStudentCardImage(file, ownerId = 'anonymous') {
  if (!file || !file.buffer) return { path: null, localUrl: null };
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const objectPath = `${sanitizeOwnerSegment(ownerId)}/${Date.now()}-${crypto.randomUUID()}${ext}`;

  if (isSupabaseEnabled() && supabase) {
    const { error } = await supabase.storage
      .from(STUDENT_CARDS_BUCKET)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype || 'image/jpeg',
        cacheControl: '3600',
        upsert: false
      });
    if (error) {
      const uploadErr = new Error(`Lỗi tải ảnh thẻ HSSV lên Supabase Storage (${STUDENT_CARDS_BUCKET}): ${error.message}`);
      uploadErr.statusCode = 500;
      throw uploadErr;
    }
    return { path: objectPath, localUrl: null };
  }

  const localName = `card-${Date.now()}-${crypto.randomUUID()}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, localName), file.buffer);
  return { path: `/uploads/${localName}`, localUrl: `/uploads/${localName}` };
}

export async function getSignedStudentCardUrl(cardPath, expiresInSeconds = 300) {
  if (!cardPath || typeof cardPath !== 'string') return null;
  if (cardPath.startsWith('/uploads/') || cardPath.startsWith('http://') || cardPath.startsWith('https://')) {
    return cardPath;
  }
  if (!isSupabaseEnabled() || !supabase) return null;
  const { data, error } = await supabase.storage
    .from(STUDENT_CARDS_BUCKET)
    .createSignedUrl(cardPath, expiresInSeconds);
  if (error) return null;
  return data?.signedUrl || null;
}

export async function removeListingImage(imageUrlOrPath) {
  if (!imageUrlOrPath || typeof imageUrlOrPath !== 'string') return;
  try {
    if (imageUrlOrPath.startsWith('/uploads/')) {
      const fileName = path.basename(imageUrlOrPath);
      const targetPath = path.resolve(UPLOAD_DIR, fileName);
      const resolvedDir = path.resolve(UPLOAD_DIR);
      if (targetPath.startsWith(resolvedDir + path.sep) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      return;
    }
    if (!isSupabaseEnabled() || !supabase) return;
    const marker = `/storage/v1/object/public/${LISTING_IMAGES_BUCKET}/`;
    const objectPath = imageUrlOrPath.includes(marker)
      ? decodeURIComponent(imageUrlOrPath.split(marker)[1] || '').split('?')[0]
      : (!imageUrlOrPath.startsWith('/') && !imageUrlOrPath.startsWith('http') ? imageUrlOrPath : '');
    if (objectPath) {
      await supabase.storage.from(LISTING_IMAGES_BUCKET).remove([objectPath]);
    }
  } catch {
    // Bỏ qua lỗi dọn tệp tạm
  }
}

async function clearSupabaseBucket(bucketName) {
  if (!isSupabaseEnabled() || !supabase) return;
  const { data: rootEntries } = await supabase.storage.from(bucketName).list('', { limit: 500 });
  if (!Array.isArray(rootEntries) || rootEntries.length === 0) return;
  const filesToDelete = [];
  for (const entry of rootEntries) {
    if (!entry?.name) continue;
    if (entry.id) {
      filesToDelete.push(entry.name);
    } else {
      const { data: nested } = await supabase.storage.from(bucketName).list(entry.name, { limit: 500 });
      if (Array.isArray(nested)) {
        for (const f of nested) {
          if (f?.name) filesToDelete.push(`${entry.name}/${f.name}`);
        }
      }
    }
  }
  if (filesToDelete.length > 0) {
    await supabase.storage.from(bucketName).remove(filesToDelete);
  }
}

export async function clearAllUploadedFiles() {
  try {
    if (fs.existsSync(UPLOAD_DIR)) {
      for (const entry of fs.readdirSync(UPLOAD_DIR)) {
        if (entry === '.gitkeep') continue;
        const fullPath = path.join(UPLOAD_DIR, entry);
        if (fs.statSync(fullPath).isFile()) {
          fs.unlinkSync(fullPath);
        }
      }
    }
    await Promise.all([
      clearSupabaseBucket(LISTING_IMAGES_BUCKET),
      clearSupabaseBucket(STUDENT_CARDS_BUCKET)
    ]);
  } catch {
    // Bỏ qua lỗi dọn dẹp Storage
  }
}
