import cors from 'cors';
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DEMO_USERS,
  KNOSPAY_FEE_RATE,
  SUPABASE_BUCKET,
  UNVERIFIED_ORDER_LIMIT,
  isSupabaseEnabled,
  readDbAsync,
  resetDbAsync,
  supabase,
  writeDbAsync
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/products', express.static(path.join(__dirname, '..', 'public', 'products')));

const storage = multer.memoryStorage();
const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Chỉ chấp nhận tệp ảnh JPG, PNG, WEBP hoặc GIF.');
    err.statusCode = 400;
    return cb(err);
  }
});

async function persistUploadedImage(file, folder = 'listings') {
  if (!file || !file.buffer) return '';
  const ext = path.extname(file.originalname || '').toLowerCase();
  const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
  const fileName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;

  if (isSupabaseEnabled() && supabase) {
    const objectPath = `${folder}/${fileName}`;
    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype || 'image/jpeg',
        upsert: false
      });
    if (error) {
      const uploadErr = new Error(`Lỗi tải ảnh lên Supabase Storage (${SUPABASE_BUCKET}): ${error.message}`);
      uploadErr.statusCode = 500;
      throw uploadErr;
    }
    const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(objectPath);
    return data?.publicUrl || '';
  }

  const fullPath = path.join(UPLOAD_DIR, fileName);
  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/${fileName}`;
}

async function removeUploadedFile(fileOrUrl) {
  if (!fileOrUrl || typeof fileOrUrl !== 'string') return;
  try {
    if (fileOrUrl.startsWith('/uploads/')) {
      const fileName = path.basename(fileOrUrl);
      const targetPath = path.resolve(UPLOAD_DIR, fileName);
      const resolvedDir = path.resolve(UPLOAD_DIR);
      if (targetPath.startsWith(resolvedDir + path.sep) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      return;
    }
    if (isSupabaseEnabled() && supabase && fileOrUrl.includes(`/storage/v1/object/public/${SUPABASE_BUCKET}/`)) {
      const marker = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;
      const rawKey = decodeURIComponent(fileOrUrl.split(marker)[1] || '').split('?')[0];
      if (rawKey) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([rawKey]);
      }
    }
  } catch {
    // Bỏ qua lỗi dọn tệp tạm để không ảnh hưởng luồng chính
  }
}

async function clearAllUploadedFiles() {
  try {
    if (fs.existsSync(UPLOAD_DIR)) {
      for (const entry of fs.readdirSync(UPLOAD_DIR)) {
        const fullPath = path.join(UPLOAD_DIR, entry);
        if (fs.statSync(fullPath).isFile()) {
          fs.unlinkSync(fullPath);
        }
      }
    }
    if (isSupabaseEnabled() && supabase) {
      for (const folder of ['listings', 'cards']) {
        const { data: files } = await supabase.storage.from(SUPABASE_BUCKET).list(folder, { limit: 500 });
        if (Array.isArray(files) && files.length > 0) {
          const paths = files.filter((f) => f.name).map((f) => `${folder}/${f.name}`);
          if (paths.length > 0) {
            await supabase.storage.from(SUPABASE_BUCKET).remove(paths);
          }
        }
      }
    }
  } catch {
    // Bỏ qua lỗi dọn dẹp bộ nhớ lưu trữ
  }
}

function getActorFromReq(req, db) {
  const actorId = String(req.headers['x-user-id'] || req.body?.actorId || req.body?.sellerId || '').trim();
  const user = actorId ? db.users.find((u) => u.id === actorId) : null;
  return { actorId, user };
}

function buildVietQrUrl({ amount, orderCode, bankId = 'MB', accountNo = '0987654321', accountName = 'UNICO MARKETPLACE' }) {
  const info = encodeURIComponent(`UNICO ${orderCode}`);
  const accName = encodeURIComponent(accountName);
  const amt = Math.max(1000, Math.round(Number(amount) || 0));
  return `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${amt}&addInfo=${info}&accountName=${accName}`;
}

function parseDetailsField(body, type) {
  if (body.details) {
    if (typeof body.details === 'object') return body.details;
    try {
      return JSON.parse(body.details);
    } catch {
      // fallback to flat fields
    }
  }
  if (type === 'service') {
    return {
      turnaround: String(body.turnaround || '24 - 48 giờ').trim(),
      revisions: String(body.revisions || 'Hỗ trợ chỉnh sửa 2 lần').trim(),
      deliveryFormat: String(body.deliveryFormat || 'Bàn giao file online / Google Drive').trim()
    };
  }
  if (type === 'diy') {
    return {
      leadTime: String(body.leadTime || '1 - 2 ngày hoàn thiện').trim(),
      customizable: String(body.customizable || 'Có nhận làm theo yêu cầu').trim(),
      material: String(body.material || 'Nguyên liệu thủ công an toàn').trim()
    };
  }
  return {
    usageDuration: String(body.usageDuration || 'Ít sử dụng').trim(),
    warrantyNote: String(body.warrantyNote || 'Kiểm tra trực tiếp khi giao nhận').trim()
  };
}

function enrichListings(listings, reviews) {
  return listings.map((item) => {
    const itemReviews = reviews.filter((r) => r.listingId === item.id);
    const reviewCount = itemReviews.length;
    const avgRating = reviewCount
      ? Number((itemReviews.reduce((s, r) => s + Number(r.rating || 5), 0) / reviewCount).toFixed(1))
      : 0;
    return { ...item, reviewCount, avgRating };
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'unico-backend',
    storageMode: isSupabaseEnabled() ? 'supabase' : 'local-json',
    unverifiedOrderLimit: UNVERIFIED_ORDER_LIMIT,
    knosPayFeeRate: KNOSPAY_FEE_RATE,
    demoUsers: DEMO_USERS,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/demo/reset', async (_req, res, next) => {
  try {
    await clearAllUploadedFiles();
    const fresh = await resetDbAsync();
    res.json({
      ok: true,
      message: 'Đã khôi phục toàn bộ dữ liệu mẫu UniCo sạch sẽ cho buổi demo.',
      counts: {
        listings: fresh.listings.length,
        orders: fresh.orders.length,
        messages: fresh.messages.length,
        reviews: fresh.reviews.length
      }
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/listings', async (req, res, next) => {
  try {
    const { type = 'all', q = '', category = '', sort = 'newest', school = 'all' } = req.query;
    const db = await readDbAsync();
    let items = enrichListings([...db.listings], db.reviews);

    if (type && type !== 'all') {
      items = items.filter((item) => item.type === type);
    }
    if (category && category !== 'all') {
      items = items.filter((item) => item.category.toLowerCase() === String(category).toLowerCase());
    }
    if (school && school !== 'all') {
      items = items.filter((item) => item.school.toLowerCase() === String(school).toLowerCase());
    }
    if (q && String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      items = items.filter((item) =>
        item.title.toLowerCase().includes(needle) ||
        item.school.toLowerCase().includes(needle) ||
        item.category.toLowerCase().includes(needle) ||
        item.sellerName.toLowerCase().includes(needle) ||
        (item.description || '').toLowerCase().includes(needle)
      );
    }

    if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'popular') items.sort((a, b) => (b.sold || 0) - (a.sold || 0));
    else items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

app.post('/api/listings', upload.single('imageFile'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const db = await readDbAsync();
    const { actorId, user: actorUser } = getActorFromReq(req, db);
    const isVerified = actorUser ? Boolean(actorUser.verified) : (body.verifiedSeller === 'true' || body.verifiedSeller === true);
    if (!isVerified) {
      return res.status(403).json({
        error: 'Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn giá trị thấp. Vui lòng xác thực HSSV để đăng bán.'
      });
    }

    const title = String(body.title || '').trim();
    const price = Number(body.price || 0);
    if (!title || !Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'Thiếu tên tin đăng hoặc giá bán hợp lệ.' });
    }

    const type = ['2hand', 'service', 'diy'].includes(body.type) ? body.type : '2hand';
    const rawStock = Number(body.stock);
    const parsedStock = type === '2hand' ? (Number.isFinite(rawStock) && rawStock >= 1 ? Math.floor(rawStock) : 1) : null;
    const uploadedUrl = req.file ? await persistUploadedImage(req.file, 'listings') : '';
    const fallbackImg = '/products/prod-01.jpg';

    const newListing = {
      id: `lst-${Date.now()}`,
      title,
      category: String(body.category || (type === 'service' ? 'Dịch vụ HSSV' : type === 'diy' ? 'Hoa Len & DIY' : 'Đồ 2hand')).trim(),
      type,
      price,
      oldPrice: Number(body.oldPrice) > price ? Number(body.oldPrice) : Math.round(price * 1.25),
      school: String(body.school || actorUser?.school || 'Trường HSSV').trim(),
      location: String(body.location || 'Giao tại cổng trường').trim(),
      condition: String(body.condition || (type === 'service' ? 'Nhận lịch linh hoạt' : type === 'diy' ? 'Làm thủ công mới 100%' : 'Mới 95%')).trim(),
      sellerName: String(body.sellerName || actorUser?.name || 'Thành viên UniCo').trim(),
      sellerId: String(actorUser?.id || actorId || body.sellerId || 'u-local').trim(),
      verifiedSeller: true,
      featured: false,
      sold: 0,
      stock: parsedStock,
      image: uploadedUrl || String(body.imageUrl || '').trim() || fallbackImg,
      description: String(payload.description || 'Tin đăng trực tiếp trên chợ học sinh sinh viên UniCo.').trim(),
      details: parseDetailsField(body, type),
      createdAt: new Date().toISOString()
    };

    db.listings.unshift(newListing);
    await writeDbAsync(db);
    return res.status(201).json({ item: { ...newListing, reviewCount: 0, avgRating: 0 } });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/listings/:id', upload.single('imageFile'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await readDbAsync();
    const idx = db.listings.findIndex((x) => x.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng.' });
    }

    const { actorId, user: actorUser } = getActorFromReq(req, db);
    if (!actorId || !actorUser?.verified) {
      return res.status(403).json({ error: 'Bạn cần đăng nhập tài khoản HSSV đã xác thực để chỉnh sửa tin đăng.' });
    }
    if (db.listings[idx].sellerId !== actorUser.id) {
      return res.status(403).json({ error: 'Bạn chỉ được phép chỉnh sửa tin đăng do chính tài khoản mình tạo.' });
    }

    const body = req.body || {};
    const allowed = ['title', 'price', 'category', 'type', 'school', 'location', 'condition', 'description'];
    for (const key of allowed) {
      if (body[key] !== undefined) {
        if (key === 'price') {
          const p = Number(body[key]);
          if (!Number.isFinite(p) || p <= 0) {
            return res.status(400).json({ error: 'Giá bán phải lớn hơn 0đ.' });
          }
          db.listings[idx][key] = p;
        } else if (key === 'type') {
          if (['2hand', 'service', 'diy'].includes(body[key])) {
            db.listings[idx][key] = body[key];
          }
        } else {
          db.listings[idx][key] = String(body[key]).trim();
        }
      }
    }
    const previousImage = db.listings[idx].image;
    if (req.file) {
      db.listings[idx].image = await persistUploadedImage(req.file, 'listings');
    }
    if (db.listings[idx].type === '2hand') {
      if (body.stock !== undefined && body.stock !== '') {
        const s = Number(body.stock);
        db.listings[idx].stock = Number.isFinite(s) && s >= 0 ? Math.floor(s) : 1;
      } else if (typeof db.listings[idx].stock !== 'number') {
        db.listings[idx].stock = 1;
      }
    } else {
      db.listings[idx].stock = null;
    }
    if (body.details) {
      let parsedDetails = null;
      if (typeof body.details === 'object') {
        parsedDetails = body.details;
      } else if (typeof body.details === 'string') {
        try {
          parsedDetails = JSON.parse(body.details);
        } catch {
          parsedDetails = null;
        }
      }
      if (parsedDetails && typeof parsedDetails === 'object') {
        db.listings[idx].details = { ...(db.listings[idx].details || {}), ...parsedDetails };
      }
    }
    await writeDbAsync(db);
    if (req.file && previousImage && previousImage !== db.listings[idx].image) {
      await removeUploadedFile(previousImage);
    }
    return res.json({ item: db.listings[idx] });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/listings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await readDbAsync();
    const target = db.listings.find((x) => x.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng để xóa.' });
    }
    const { actorId, user: actorUser } = getActorFromReq(req, db);
    if (!actorId || !actorUser?.verified) {
      return res.status(403).json({ error: 'Bạn cần tài khoản HSSV đã xác thực để xóa tin đăng.' });
    }
    if (target.sellerId !== actorUser.id) {
      return res.status(403).json({ error: 'Bạn chỉ được phép xóa tin đăng của chính mình.' });
    }
    db.listings = db.listings.filter((x) => x.id !== id);
    await writeDbAsync(db);
    await removeUploadedFile(target.image);
    return res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/verify-student', upload.single('studentCardFile'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim() || 'Thành viên HSSV';
    const role = String(body.role || 'Học sinh THPT').trim();
    const school = String(body.school || '').trim();
    const contact = String(body.contact || '').trim();
    const faceMatched = body.faceMatched === 'true' || body.faceMatched === true;

    if (!school || !contact) {
      return res.status(400).json({ error: 'Vui lòng nhập tên trường và email .edu hoặc SĐT/liên hệ.' });
    }

    // TODO (Face-Matching Roadmap): Tích hợp đối chiếu khuôn mặt thật qua webcam (MediaDevices getUserMedia + face-api.js / liveness check)
    // để so khớp khuôn mặt trực tiếp với ảnh chân dung trên thẻ học sinh/sinh viên (req.file) trước khi tự động duyệt verified = true.
    const isEduEmail = /\.edu(\.[a-z]{2})?$/i.test(contact) || contact.toLowerCase().endsWith('.edu.vn');
    const hasCardAndFace = Boolean(req.file) && faceMatched;
    const verified = isEduEmail || hasCardAndFace;

    const cardImageUrl = req.file ? await persistUploadedImage(req.file, 'cards') : null;
    const db = await readDbAsync();
    const user = {
      id: `u-${Date.now()}`,
      name,
      role,
      school,
      contact,
      verifiedMethod: isEduEmail ? 'edu_email' : (hasCardAndFace ? 'card_and_face_placeholder' : 'pending_review'),
      cardImageUrl,
      verified,
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    await writeDbAsync(db);

    return res.json({
      user,
      message: verified
        ? 'Đã xác thực tài khoản HSSV thành công! Bạn đã mở khóa đăng bán & mua đơn không giới hạn.'
        : 'Tài khoản chưa đủ điều kiện xác thực ngay (chỉ mua được đơn <= 200.000đ). Hãy dùng email .edu/.edu.vn hoặc tải ảnh thẻ HSSV.'
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders', async (_req, res, next) => {
  try {
    const db = await readDbAsync();
    res.json({ orders: db.orders });
  } catch (err) {
    next(err);
  }
});

app.post('/api/orders', async (req, res, next) => {
  try {
    const {
      items = [],
      paymentMode = 'knospay_escrow',
      paymentMethod = 'VietQR',
      pickupNote = '',
      orderRequirement = '',
      desiredDeadline = '',
      buyerId = 'guest',
      buyerName = 'Khách vãng lai',
      buyerSchool = 'Chưa xác thực trường',
      buyerVerified = false
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Giỏ hàng đang trống.' });
    }

    const db = await readDbAsync();
    const actorUser = buyerId && buyerId !== 'guest' ? db.users.find((u) => u.id === buyerId) : null;
    const effectiveBuyerVerified = actorUser ? Boolean(actorUser.verified) : Boolean(buyerVerified);
    const effectiveBuyerId = actorUser?.id || String(buyerId || 'guest').trim() || 'guest';

    const aggregatedQty = new Map();
    for (const cartItem of items) {
      const itemId = String(cartItem?.id || '').trim();
      const qty = Math.max(1, Math.floor(Number(cartItem?.qty || 1)));
      if (!itemId) {
        return res.status(400).json({ error: 'Dữ liệu sản phẩm trong giỏ hàng không hợp lệ.' });
      }
      aggregatedQty.set(itemId, (aggregatedQty.get(itemId) || 0) + qty);
    }

    const verifiedItems = [];
    for (const [itemId, qty] of aggregatedQty.entries()) {
      const found = db.listings.find((l) => l.id === itemId);
      if (!found) {
        return res.status(404).json({ error: `Tin đăng (${itemId}) không còn tồn tại trên hệ thống.` });
      }
      if (found.type === '2hand') {
        const avail = typeof found.stock === 'number' ? found.stock : 1;
        if (avail <= 0) {
          return res.status(400).json({ error: `Món 2hand "${found.title}" đã có người đặt mua.` });
        }
        if (qty > avail) {
          return res.status(400).json({ error: `Món 2hand "${found.title}" chỉ còn ${avail} sản phẩm.` });
        }
      }
      verifiedItems.push({
        id: found.id,
        title: found.title,
        type: found.type,
        price: Number(found.price),
        school: found.school,
        sellerId: found.sellerId || 'u-local',
        sellerName: found.sellerName,
        image: found.image,
        qty
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    if (!effectiveBuyerVerified && subtotal > UNVERIFIED_ORDER_LIMIT) {
      return res.status(403).json({
        error: `Tài khoản chưa xác thực HSSV chỉ được mua đơn giá trị thấp tối đa ${UNVERIFIED_ORDER_LIMIT.toLocaleString('vi-VN')}đ. Vui lòng xác thực HSSV để đặt đơn ${subtotal.toLocaleString('vi-VN')}đ.`
      });
    }

    const safePaymentMode = paymentMode === 'direct' ? 'direct' : 'knospay_escrow';
    const effectiveMethod =
      safePaymentMode === 'knospay_escrow' && paymentMethod === 'Campus COD' ? 'VietQR' : paymentMethod;

    const knosPayFee =
      safePaymentMode === 'knospay_escrow'
        ? Math.max(2000, Math.round((subtotal * KNOSPAY_FEE_RATE) / 1000) * 1000)
        : 0;
    const totalAmount = subtotal + knosPayFee;
    const orderCode = `UC${Math.floor(100000 + Math.random() * 900000)}`;

    // Giữ chỗ tồn kho cho đồ 2hand; chỉ cộng sold khi đơn thực sự hoàn tất
    for (const bought of verifiedItems) {
      const found = db.listings.find((l) => l.id === bought.id);
      if (found && found.type === '2hand') {
        const avail = typeof found.stock === 'number' ? found.stock : 1;
        found.stock = Math.max(0, avail - bought.qty);
      }
    }

    const sellerIds = Array.from(new Set(verifiedItems.map((i) => i.sellerId).filter(Boolean)));
    const qrAccountName = safePaymentMode === 'knospay_escrow' ? 'KNOSPAY ESCROW UNICO' : 'NGUOI BAN UNICO';
    const paymentPayload =
      effectiveMethod === 'VietQR'
        ? {
            provider: 'VietQR',
            qrUrl: buildVietQrUrl({ amount: totalAmount, orderCode, accountName: qrAccountName }),
            transferContent: `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
          }
        : effectiveMethod === 'MoMo'
          ? {
              provider: 'MoMo',
              deeplinkHint: `momo://app?amount=${totalAmount}&note=${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'}-${orderCode}`,
              transferContent: `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
            }
          : effectiveMethod === 'ZaloPay'
            ? {
                provider: 'ZaloPay',
                deeplinkHint: `zalopay://app?amount=${totalAmount}&note=${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'}-${orderCode}`,
                transferContent: `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
              }
            : {
                provider: 'Campus COD',
                pickupNote: pickupNote || 'Giao trực tiếp tại cổng trường / KTX (0đ ship)',
                transferContent: orderCode
              };

    const initialStatus =
      safePaymentMode === 'direct' && effectiveMethod === 'Campus COD' ? 'confirmed_pickup' : 'awaiting_payment';

    const order = {
      id: `ord-${Date.now()}`,
      orderCode,
      items: verifiedItems,
      sellerIds,
      subtotal,
      knosPayFee,
      totalAmount,
      paymentMode: safePaymentMode,
      escrowStatus: safePaymentMode === 'knospay_escrow' ? 'awaiting_deposit' : 'none',
      paymentMethod: effectiveMethod,
      paymentPayload,
      buyerId: effectiveBuyerId,
      buyerName,
      buyerSchool,
      buyerVerified: effectiveBuyerVerified,
      pickupNote: String(pickupNote || '').trim(),
      orderRequirement: String(orderRequirement || '').trim(),
      desiredDeadline: String(desiredDeadline || '').trim(),
      status: initialStatus,
      soldCounted: false,
      stockRestored: false,
      reviewed: false,
      reviewedItemIds: [],
      statusHistory: [
        {
          status: initialStatus,
          actorRole: 'buyer',
          at: new Date().toISOString(),
          note: safePaymentMode === 'knospay_escrow' ? 'Tạo đơn bảo vệ KnosPay' : `Tạo đơn thanh toán trực tiếp (${effectiveMethod})`
        }
      ],
      createdAt: new Date().toISOString()
    };

    db.orders.unshift(order);
    await writeDbAsync(db);
    return res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

app.post('/api/orders/:id/confirm-payment', async (req, res, next) => {
  try {
    const db = await readDbAsync();
    const idx = db.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

    const ord = db.orders[idx];
    const { actorId } = getActorFromReq(req, db);
    if (ord.buyerId && ord.buyerId !== 'guest' && actorId && actorId !== ord.buyerId) {
      return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận thanh toán.' });
    }
    if (ord.status !== 'awaiting_payment' && !(ord.paymentMode === 'direct' && ord.status === 'confirmed_pickup')) {
      return res.status(400).json({ error: 'Đơn hàng không ở trạng thái chờ thanh toán.' });
    }
    const now = new Date().toISOString();
    if (ord.paymentMode === 'knospay_escrow') {
      ord.status = 'escrow_holding';
      ord.escrowStatus = 'holding';
    } else {
      ord.status = 'paid';
    }
    ord.paidAt = now;
    ord.updatedAt = now;
    ord.statusHistory = Array.isArray(ord.statusHistory) ? ord.statusHistory : [];
    ord.statusHistory.push({
      status: ord.status,
      actorRole: 'buyer',
      at: now,
      note: ord.paymentMode === 'knospay_escrow' ? 'KnosPay đã nhận và giữ tiền trung gian' : 'Đã xác nhận thanh toán trực tiếp'
    });
    await writeDbAsync(db);
    return res.json({ order: ord });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/orders/:id/status', async (req, res, next) => {
  try {
    const { status, disputeReason = '', actorRole = 'buyer', resolutionNote = '' } = req.body || {};
    const allowed = ['awaiting_payment', 'confirmed_pickup', 'escrow_holding', 'paid', 'delivered', 'completed', 'disputed', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
    }

    const db = await readDbAsync();
    const idx = db.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

    const ord = db.orders[idx];
    const { actorId } = getActorFromReq(req, db);
    const isOrderSeller = Boolean(actorId && Array.isArray(ord.sellerIds) && ord.sellerIds.includes(actorId));
    const isOrderBuyer = !ord.buyerId || ord.buyerId === 'guest' ? true : (actorId === ord.buyerId);

    if (ord.status === 'completed' || ord.status === 'cancelled') {
      return res.status(400).json({ error: 'Đơn hàng đã ở trạng thái kết thúc, không thể thay đổi thêm.' });
    }

    const allowedTransitions = ord.paymentMode === 'knospay_escrow'
      ? {
          awaiting_payment: ['escrow_holding', 'cancelled'],
          escrow_holding: ['delivered', 'completed', 'disputed', 'cancelled'],
          delivered: ['completed', 'disputed', 'cancelled'],
          disputed: ['completed', 'cancelled']
        }
      : {
          awaiting_payment: ['paid', 'cancelled'],
          confirmed_pickup: ['paid', 'delivered', 'completed', 'cancelled'],
          paid: ['delivered', 'completed', 'cancelled'],
          delivered: ['completed', 'cancelled']
        };

    const nextAllowed = allowedTransitions[ord.status] || [];
    if (!nextAllowed.includes(status)) {
      return res.status(400).json({
        error: `Không thể chuyển trạng thái đơn từ "${ord.status}" sang "${status}".`
      });
    }

    if (status === 'escrow_holding' || status === 'paid') {
      if (actorRole !== 'buyer' || !isOrderBuyer) {
        return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận đã thanh toán.' });
      }
    }

    if (status === 'delivered') {
      if (actorRole !== 'seller' || (ord.sellerIds?.length && !isOrderSeller)) {
        return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền báo đã bàn giao.' });
      }
    }

    if (status === 'completed') {
      if (ord.paymentMode === 'knospay_escrow') {
        if (actorRole === 'seller') {
          return res.status(403).json({
            error: 'Người bán không thể tự giải ngân KnosPay. Chỉ người mua xác nhận đã nhận hàng/file hoặc Trọng tài KnosPay xử lý tranh chấp mới được giải ngân.'
          });
        }
        if (ord.status === 'disputed' && actorRole !== 'arbiter') {
          return res.status(403).json({ error: 'Đơn đang trong quá trình khiếu nại — cần Trọng tài KnosPay phân xử.' });
        }
        if (actorRole === 'buyer' && !isOrderBuyer) {
          return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận & giải ngân KnosPay.' });
        }
        if (actorRole !== 'buyer' && actorRole !== 'arbiter') {
          return res.status(403).json({ error: 'Vai trò không có quyền giải ngân KnosPay.' });
        }
      } else if (actorRole === 'buyer' && !isOrderBuyer) {
        return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận hoàn tất.' });
      } else if (actorRole === 'seller' && ord.sellerIds?.length && !isOrderSeller) {
        return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền xác nhận hoàn tất.' });
      }
    }

    if (status === 'disputed') {
      if (ord.paymentMode !== 'knospay_escrow') {
        return res.status(400).json({ error: 'Chỉ đơn dùng KnosPay mới hỗ trợ đóng băng tiền trung gian.' });
      }
      if (actorRole !== 'buyer' || !isOrderBuyer) {
        return res.status(403).json({ error: 'Chỉ người mua mới có thể mở yêu cầu KnosPay giữ tiền đối chiếu.' });
      }
      if (!String(disputeReason || '').trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập lý do khiếu nại để KnosPay đối chiếu.' });
      }
    }

    if (status === 'cancelled') {
      if (ord.status === 'disputed') {
        if (actorRole !== 'arbiter') {
          return res.status(403).json({ error: 'Đơn đang khiếu nại cần Trọng tài KnosPay quyết định hoàn tiền.' });
        }
      } else if (actorRole === 'buyer') {
        if (!isOrderBuyer) {
          return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có thể hủy đơn.' });
        }
        if (ord.paymentMode === 'knospay_escrow' && ord.status !== 'awaiting_payment') {
          return res.status(400).json({ error: 'Đơn KnosPay đã nộp tiền không thể tự hủy — vui lòng mở yêu cầu KnosPay đối chiếu.' });
        }
      } else if (actorRole === 'seller') {
        if (ord.sellerIds?.length && !isOrderSeller) {
          return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền hủy đơn.' });
        }
      } else if (actorRole !== 'arbiter') {
        return res.status(403).json({ error: 'Không có quyền hủy đơn hàng này.' });
      }
    }

    const prevStatus = ord.status;
    const now = new Date().toISOString();
    ord.status = status;
    ord.updatedAt = now;
    ord.statusHistory = Array.isArray(ord.statusHistory) ? ord.statusHistory : [];

    if (ord.paymentMode === 'knospay_escrow') {
      if (status === 'escrow_holding') {
        ord.escrowStatus = 'holding';
        if (!ord.paidAt) ord.paidAt = new Date().toISOString();
      } else if (status === 'delivered') {
        ord.escrowStatus = 'holding_delivered';
      } else if (status === 'completed') {
        ord.escrowStatus = 'released';
        ord.releasedAt = new Date().toISOString();
        if (prevStatus === 'disputed' && actorRole === 'arbiter') {
          ord.disputeResolution = 'release_seller';
          ord.resolutionNote = String(resolutionNote || 'Trọng tài KnosPay xác nhận người bán bàn giao đạt yêu cầu và giải ngân.').trim();
        }
      } else if (status === 'disputed') {
        ord.escrowStatus = 'frozen';
        ord.disputeReason = String(disputeReason).trim();
        ord.disputedAt = new Date().toISOString();
      } else if (status === 'cancelled') {
        ord.escrowStatus = ord.paidAt ? 'refunded' : 'cancelled';
        if (prevStatus === 'disputed' && actorRole === 'arbiter') {
          ord.disputeResolution = 'refund_buyer';
          ord.resolutionNote = String(resolutionNote || 'Trọng tài KnosPay chấp thuận khiếu nại và hoàn tiền về cho người mua.').trim();
        }
      }
    }

    if (status === 'completed' && !ord.soldCounted) {
      for (const bought of ord.items || []) {
        const found = db.listings.find((l) => l.id === bought.id);
        if (found) found.sold = (found.sold || 0) + (Number(bought.qty) || 1);
      }
      ord.soldCounted = true;
    }

    if (status === 'cancelled' && !ord.stockRestored) {
      for (const bought of ord.items || []) {
        const found = db.listings.find((l) => l.id === bought.id);
        if (found && found.type === '2hand') {
          found.stock = (typeof found.stock === 'number' ? found.stock : 0) + (Number(bought.qty) || 1);
        }
      }
      ord.stockRestored = true;
    }

    ord.statusHistory.push({
      status,
      actorRole,
      at: now,
      note: status === 'disputed'
        ? String(disputeReason).trim()
        : (ord.resolutionNote && prevStatus === 'disputed' ? ord.resolutionNote : '')
    });

    await writeDbAsync(db);
    return res.json({ order: ord });
  } catch (err) {
    next(err);
  }
});

app.get('/api/messages', async (req, res, next) => {
  try {
    const { listingId = '' } = req.query;
    const db = await readDbAsync();
    const list = listingId
      ? db.messages.filter((m) => m.listingId === listingId)
      : db.messages;
    res.json({ messages: list });
  } catch (err) {
    next(err);
  }
});

app.post('/api/messages', async (req, res, next) => {
  try {
    const { listingId, listingTitle = '', senderRole = 'buyer', senderName = 'Thành viên UniCo', text = '' } = req.body || {};
    if (!listingId || !String(text).trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung tin nhắn.' });
    }
    const db = await readDbAsync();
    const listing = db.listings.find((l) => l.id === listingId);
    const msg = {
      id: `msg-${Date.now()}`,
      listingId,
      listingTitle: listingTitle || listing?.title || 'Tin đăng UniCo',
      senderRole: senderRole === 'seller' ? 'seller' : 'buyer',
      senderName: String(senderName || 'Thành viên UniCo').trim(),
      text: String(text).trim(),
      createdAt: new Date().toISOString()
    };
    db.messages.push(msg);
    await writeDbAsync(db);
    return res.status(201).json({ message: msg });
  } catch (err) {
    next(err);
  }
});

app.get('/api/reviews', async (req, res, next) => {
  try {
    const { listingId = '' } = req.query;
    const db = await readDbAsync();
    const list = listingId
      ? db.reviews.filter((r) => r.listingId === listingId)
      : db.reviews;
    res.json({ reviews: list });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reviews', async (req, res, next) => {
  try {
    const { listingId, orderId = '', reviewerName = 'Học sinh / Sinh viên', reviewerSchool = '', rating = 5, comment = '' } = req.body || {};
    if (!listingId || !String(comment).trim()) {
      return res.status(400).json({ error: 'Vui lòng chọn số sao và nhập nhận xét.' });
    }
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const db = await readDbAsync();

    const order = orderId ? db.orders.find((o) => o.id === orderId) : null;
    if (orderId && !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng để đánh giá.' });
    }
    if (order) {
      const { actorId } = getActorFromReq(req, db);
      if (order.buyerId && order.buyerId !== 'guest' && actorId && actorId !== order.buyerId) {
        return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có thể đánh giá.' });
      }
      if (order.status !== 'completed') {
        return res.status(400).json({ error: 'Chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất.' });
      }
      const orderItemIds = (order.items || []).map((i) => i.id);
      if (!orderItemIds.includes(listingId)) {
        return res.status(400).json({ error: 'Sản phẩm/dịch vụ không thuộc đơn hàng này.' });
      }
      const reviewedIds = Array.isArray(order.reviewedItemIds) ? order.reviewedItemIds : [];
      if (reviewedIds.includes(listingId)) {
        return res.status(400).json({ error: 'Bạn đã đánh giá sản phẩm/dịch vụ này trong đơn hàng.' });
      }
      order.reviewedItemIds = [...reviewedIds, listingId];
      order.reviewed = orderItemIds.length > 0 && orderItemIds.every((id) => order.reviewedItemIds.includes(id));
    } else if (!db.listings.some((l) => l.id === listingId)) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng để đánh giá.' });
    }
    const review = {
      id: `rev-${Date.now()}`,
      listingId,
      orderId,
      reviewerName: String(reviewerName).trim(),
      reviewerSchool: String(reviewerSchool || 'Thành viên UniCo').trim(),
      rating: safeRating,
      comment: String(comment).trim(),
      usedKnosPay: order?.paymentMode === 'knospay_escrow',
      createdAt: new Date().toISOString()
    };
    db.reviews.unshift(review);
    await writeDbAsync(db);
    return res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      error: err.code === 'LIMIT_FILE_SIZE' ? 'Ảnh tải lên vượt quá giới hạn 5MB.' : `Lỗi tải tệp: ${err.message}`
    });
  }
  const statusCode = Number(err?.statusCode || err?.status) || 500;
  return res.status(statusCode).json({ error: err?.message || 'Lỗi máy chủ nội bộ.' });
});

app.listen(PORT, () => {
  console.log(`UniCo backend running at http://localhost:${PORT}`);
});
