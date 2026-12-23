const SECOND_HAND_PRICE_RATIO = 0.55;
const AVG_LOCAL_SHIPPING_SAVED = 20000;

function normalizeVi(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function calculateTrustScore({
  verified = false,
  avgRating = 0,
  reviewCount = 0,
  completedOrSoldCount = 0,
  disputedCount = 0
} = {}) {
  const verifiedScore = verified ? 35 : 0;
  const hasReviews = Number(reviewCount) > 0 && Number(avgRating) > 0;
  const clampedRating = Math.min(5, Math.max(0, Number(avgRating) || 0));
  const ratingScore = hasReviews ? Math.round((clampedRating / 5) * 30) : 15;
  const safeTx = Math.max(0, Math.floor(Number(completedOrSoldCount) || 0));
  const txScore = Math.min(25, safeTx * 5);
  const safeDisputes = Math.max(0, Math.floor(Number(disputedCount) || 0));
  const disputeScore = Math.max(0, 10 - safeDisputes * 5);

  const score = Math.min(100, Math.max(0, verifiedScore + ratingScore + txScore + disputeScore));

  let tier = { label: 'Thành viên mới', tone: 'neutral' };
  if (score >= 85) {
    tier = { label: 'Tin cậy cao', tone: 'positive' };
  } else if (score >= 65) {
    tier = { label: 'Uy tín tốt', tone: 'accent' };
  }

  return {
    score,
    tier,
    breakdown: {
      verified: Boolean(verified),
      verifiedScore,
      hasReviews,
      avgRating: hasReviews ? Number(clampedRating.toFixed(1)) : null,
      reviewCount: Math.max(0, Math.floor(Number(reviewCount) || 0)),
      ratingScore,
      completedOrSoldCount: safeTx,
      txScore,
      disputedCount: safeDisputes,
      disputeScore
    }
  };
}

export function calculateListingTrust(item) {
  if (!item || typeof item !== 'object') {
    return calculateTrustScore();
  }
  return calculateTrustScore({
    verified: Boolean(item.verifiedSeller),
    avgRating: Number(item.avgRating) || 0,
    reviewCount: Number(item.reviewCount) || 0,
    completedOrSoldCount: Number(item.sold) || 0,
    disputedCount: 0
  });
}

export function calculateSellerTrustFromData({
  sellerId,
  sellerName,
  verified = false,
  listings = [],
  reviews = [],
  orders = []
} = {}) {
  const sellerListings = (listings || []).filter((item) => {
    if (sellerId && (item.sellerId || 'u-local') !== sellerId) return false;
    if (sellerName && item.sellerName && item.sellerName !== sellerName) return false;
    return true;
  });

  const listingIds = new Set(sellerListings.map((x) => x.id));
  const sellerReviews = (reviews || []).filter((r) => listingIds.has(r.listingId));
  const reviewCount = sellerReviews.length;
  const avgRating = reviewCount
    ? sellerReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviewCount
    : 0;

  const soldFromListings = sellerListings.reduce((sum, x) => sum + Math.max(0, Number(x.sold) || 0), 0);
  const sellerOrders = (orders || []).filter((o) => {
    if (!o) return false;
    if (sellerId && (o.sellerId === sellerId || (Array.isArray(o.sellerIds) && o.sellerIds.includes(sellerId)))) {
      return true;
    }
    if (Array.isArray(o.items) && o.items.some((it) => listingIds.has(it.listingId || it.id))) {
      return true;
    }
    return false;
  });
  const completedOrders = sellerOrders.filter((o) => o.status === 'completed' || o.status === 'paid').length;
  const disputedCount = sellerOrders.filter((o) => o.status === 'disputed').length;
  const isVerified = Boolean(verified || sellerListings.some((x) => x.verifiedSeller));

  return calculateTrustScore({
    verified: isVerified,
    avgRating,
    reviewCount,
    completedOrSoldCount: Math.max(soldFromListings, completedOrders),
    disputedCount
  });
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function roundToStep(val, step = 5000) {
  const n = Math.max(step, Math.round((Number(val) || 0) / step) * step);
  return n;
}

function getConditionFactor(type, condition) {
  if (type !== '2hand') return 1;
  const norm = normalizeVi(condition);
  if (!norm) return 1;
  if (norm.includes('100') || norm.includes('99') || norm.includes('98') || norm.includes('nhu moi') || norm.includes('chua dung')) {
    return 1.08;
  }
  if (norm.includes('95') || norm.includes('90') || norm.includes('rat tot')) {
    return 1.0;
  }
  if (norm.includes('85') || norm.includes('80') || norm.includes('kha')) {
    return 0.92;
  }
  if (norm.includes('cu') || norm.includes('nhieu') || norm.includes('70') || norm.includes('60')) {
    return 0.84;
  }
  return 1;
}

export function suggestPriceRange({ listings = [], type = '2hand', category = '', condition = '', excludeId = null } = {}) {
  const validPool = (listings || []).filter(
    (item) => item && item.id !== excludeId && Number(item.price) > 0
  );
  const normCat = normalizeVi(category);

  const sameCategory = validPool.filter(
    (item) => item.type === type && normCat && normalizeVi(item.category) === normCat
  );
  const sameType = validPool.filter((item) => item.type === type);

  const useCategory = sameCategory.length >= 3;
  const sample = useCategory ? sameCategory : sameType;
  if (sample.length < 2) return null;

  const prices = sample.map((x) => Number(x.price)).sort((a, b) => a - b);
  const p25 = roundToStep(percentile(prices, 0.25));
  const median = roundToStep(percentile(prices, 0.5));
  const p75 = roundToStep(percentile(prices, 0.75));
  const factor = getConditionFactor(type, condition);
  const recommended = roundToStep(percentile(prices, 0.5) * factor);

  return {
    min: Math.min(p25, median),
    median,
    max: Math.max(p75, median),
    recommended,
    sampleCount: sample.length,
    scopeLabel: useCategory ? `cùng danh mục "${category}"` : 'cùng mảng giao dịch'
  };
}

function estimateCo2KgPerItem(category, title) {
  const text = `${normalizeVi(category)} ${normalizeVi(title)}`;
  if (
    text.includes('dien tu') ||
    text.includes('may tinh') ||
    text.includes('casio') ||
    text.includes('laptop') ||
    text.includes('tai nghe') ||
    text.includes('ban phim') ||
    text.includes('chuot') ||
    text.includes('den hoc') ||
    text.includes('ipad') ||
    text.includes('loa')
  ) {
    return 3.5;
  }
  if (
    text.includes('sach') ||
    text.includes('giao trinh') ||
    text.includes('de cuong') ||
    text.includes('tai lieu') ||
    text.includes('truyen')
  ) {
    return 1.0;
  }
  return 0.8;
}

export function calculateCampusEsgImpact({ orders = [], listings = [], useCatalogStats = false } = {}) {
  const listingMap = new Map((listings || []).map((l) => [l.id, l]));

  let secondHandGmv = 0;
  let reusedItemsCount = 0;
  let co2SavedKg = 0;
  let completedPickupOrders = 0;

  if (!useCatalogStats && (orders || []).length > 0) {
    const completed = orders.filter((o) => o && (o.status === 'completed' || o.status === 'paid'));
    completedPickupOrders = completed.length;

    for (const o of completed) {
      const items = Array.isArray(o.items) ? o.items : [];
      if (items.length === 0) continue;
      for (const it of items) {
        const ref = listingMap.get(it.listingId || it.id);
        const itemType = it.type || ref?.type || '2hand';
        if (itemType !== '2hand') continue;
        const qty = Math.max(1, Number(it.qty ?? it.quantity ?? 1));
        const price = Math.max(0, Number(it.price || ref?.price || 0));
        secondHandGmv += price * qty;
        reusedItemsCount += qty;
        co2SavedKg += estimateCo2KgPerItem(it.category || ref?.category, it.title || ref?.title) * qty;
      }
    }
  } else {
    for (const item of listings || []) {
      if (!item) continue;
      const sold = Math.max(0, Number(item.sold || 0));
      completedPickupOrders += sold;
      if (item.type === '2hand' && sold > 0) {
        const price = Math.max(0, Number(item.price || 0));
        secondHandGmv += price * sold;
        reusedItemsCount += sold;
        co2SavedKg += estimateCo2KgPerItem(item.category, item.title) * sold;
      }
    }
  }

  const studentMoneySaved = Math.round((secondHandGmv * (1 / SECOND_HAND_PRICE_RATIO - 1)) / 1000) * 1000;
  const shippingMoneySaved = completedPickupOrders * AVG_LOCAL_SHIPPING_SAVED;
  const totalEconomicSaved = studentMoneySaved + shippingMoneySaved;

  return {
    studentMoneySaved,
    shippingMoneySaved,
    totalEconomicSaved,
    reusedItemsCount,
    co2SavedKg: Number(co2SavedKg.toFixed(1)),
    completedPickupOrders,
    dataSourceLabel: !useCatalogStats && (orders || []).length > 0
      ? 'Dựa trên đơn hàng thực tế'
      : 'Ước tính từ dữ liệu danh mục'
  };
}
