import {
  CloudOrder,
  CouponConfig,
  CustomerRecord,
  DeliverySlotConfig,
  OrderAnalyticsSummary,
  OrderStatus,
  StoreSettingsConfig,
} from '../types/erp';
import { DairyProduct } from '../types/dairy';

export const DEFAULT_STORE_SETTINGS: Omit<StoreSettingsConfig, 'updatedAt'> = {
  storeNameHi: 'कमल दूध भण्डार',
  storeNameEn: 'Kamal Doodh Bhandar',
  phonePrimary: '8273591522',
  phoneSecondary: '7217228823',
  whatsappPrimary: '917217228823',
  addressHi: 'मलपुरा (थाने के सामने), जगनेर रोड, आगरा',
  addressEn: 'Malpura (Opp. Thana), Jagner Road, Agra',
  upiId: '8273591522@ybl',
  defaultDeliveryCharge: 20,
  freeDeliveryAbove: 399,
  coupons: [
    {
      code: 'FRESH20',
      type: 'flat',
      value: 20,
      minOrder: 250,
      maxDiscount: 20,
      active: true,
      labelHi: '₹250+ पर ₹20 छूट',
      labelEn: 'Flat ₹20 off on ₹250+',
    },
    {
      code: 'DAIRY5',
      type: 'percent',
      value: 5,
      minOrder: 500,
      maxDiscount: 100,
      active: true,
      labelHi: '₹500+ पर 5% छूट (अधिकतम ₹100)',
      labelEn: '5% off on ₹500+ (up to ₹100)',
    },
  ],
  onlinePaymentsEnabled: false,
};

export const DEFAULT_DELIVERY_SLOTS: Omit<DeliverySlotConfig, 'updatedAt'>[] = [
  {
    id: 'morning-early',
    labelHi: 'सुबह (6:00 AM – 8:30 AM)',
    labelEn: 'Morning (6:00 AM – 8:30 AM)',
    windowText: '6:00 AM – 8:30 AM',
    areas: ['Malpura', 'Jagner Road', 'Bank Colony', 'Patholi', 'Rohta', 'Dhanauli', 'Agra Cantt'],
    charge: 20,
    freeAbove: 399,
    capacity: 60,
    active: true,
  },
  {
    id: 'evening-fresh',
    labelHi: 'शाम (5:00 PM – 8:30 PM)',
    labelEn: 'Evening (5:00 PM – 8:30 PM)',
    windowText: '5:00 PM – 8:30 PM',
    areas: ['Malpura', 'Jagner Road', 'Bank Colony', 'Patholi', 'Rohta', 'Dhanauli', 'Agra Cantt'],
    charge: 20,
    freeAbove: 399,
    capacity: 60,
    active: true,
  },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { hi: string; en: string; colorClass: string }
> = {
  new: { hi: 'नया ऑर्डर', en: 'New Order', colorClass: 'bg-blue-600 text-white' },
  confirmed: { hi: 'पुष्ट', en: 'Confirmed', colorClass: 'bg-indigo-600 text-white' },
  preparing: { hi: 'तैयारी में', en: 'Preparing', colorClass: 'bg-amber-600 text-white' },
  out_for_delivery: { hi: 'डिलीवरी हेतु निकला', en: 'Out for Delivery', colorClass: 'bg-purple-600 text-white' },
  delivered: { hi: 'डिलीवर हुआ', en: 'Delivered', colorClass: 'bg-emerald-600 text-white' },
  cancelled: { hi: 'रद्द', en: 'Cancelled', colorClass: 'bg-red-600 text-white' },
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'new',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function generateSafeId(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${rand}`;
}

export function generateOrderNumber(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const tail = Math.floor(1000 + Math.random() * 9000);
  return `KDB-${y}${m}${d}-${tail}`;
}

export function buildCartFingerprint(
  userId: string,
  items: { productId: string; variantId: string; qty: number }[],
  slotId: string,
  deliveryDate: string,
  bucketMs = 30000
): string {
  const normalized = [...items]
    .sort((a, b) => `${a.productId}:${a.variantId}`.localeCompare(`${b.productId}:${b.variantId}`))
    .map((i) => `${i.productId}_${i.variantId}_${i.qty}`)
    .join('|');
  const timeBucket = Math.floor(Date.now() / bucketMs);
  const raw = `${userId}::${slotId}::${deliveryDate}::${normalized}::${timeBucket}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `idem_${(hash >>> 0).toString(16)}`;
}

export function sanitizePlainText(input: string, maxLen = 300): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  if (trimmed.length > 500) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/') ||
    /^\/[a-zA-Z0-9_./-]+\.(png|jpg|jpeg|webp)$/i.test(trimmed)
  );
}

export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
}

export function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(0, 10);
}

export function calculateDeliveryCharge(
  subtotal: number,
  slot: { charge: number; freeAbove: number } | undefined,
  fallbackCharge = 20,
  fallbackFreeAbove = 399
): number {
  if (subtotal <= 0) return 0;
  const charge = slot ? slot.charge : fallbackCharge;
  const freeAbove = slot ? slot.freeAbove : fallbackFreeAbove;
  return subtotal >= freeAbove ? 0 : Math.max(0, Math.round(charge));
}

export function evaluateCoupon(
  codeRaw: string,
  subtotal: number,
  coupons: CouponConfig[]
): { ok: true; coupon: CouponConfig; discount: number } | { ok: false; error: string } {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false, error: 'Please enter a coupon code.' };
  const match = coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!match) return { ok: false, error: `Coupon "${code}" is invalid or inactive.` };
  if (subtotal < match.minOrder) {
    return {
      ok: false,
      error: `Minimum order ₹${match.minOrder} required for ${match.code}.`,
    };
  }
  const rawDiscount =
    match.type === 'flat' ? match.value : Math.round((subtotal * match.value) / 100);
  const capped = Math.min(rawDiscount, match.maxDiscount || rawDiscount, subtotal);
  return { ok: true, coupon: match, discount: Math.max(0, Math.round(capped)) };
}

export function parseOrderDateIso(order: CloudOrder): string {
  if (order.createdAtIso) return order.createdAtIso;
  const ts = order.createdAt as { toDate?: () => Date; seconds?: number } | undefined;
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts.seconds === 'number') {
    return new Date(ts.seconds * 1000).toISOString();
  }
  return '';
}

export function computeOrderAnalytics(orders: CloudOrder[], now = new Date()): OrderAnalyticsSummary {
  const todayPrefix = now.toISOString().slice(0, 10);
  const monthPrefix = now.toISOString().slice(0, 7);

  let todayOrders = 0;
  let todaySales = 0;
  let monthlySales = 0;
  let pendingOrders = 0;
  let deliveredOrders = 0;
  let cancelledOrders = 0;
  const skuMap = new Map<string, { sku: string; nameEn: string; nameHi: string; qtySold: number; revenue: number }>();

  for (const ord of orders) {
    const iso = parseOrderDateIso(ord);
    const activeSale = ord.status !== 'cancelled';

    if (ord.status === 'cancelled') cancelledOrders += 1;
    else if (ord.status === 'delivered') deliveredOrders += 1;
    else pendingOrders += 1;

    if (iso.startsWith(todayPrefix)) {
      todayOrders += 1;
      if (activeSale) todaySales += ord.total;
    }
    if (iso.startsWith(monthPrefix) && activeSale) {
      monthlySales += ord.total;
    }

    if (activeSale && Array.isArray(ord.items)) {
      for (const item of ord.items) {
        const prev = skuMap.get(item.sku) || {
          sku: item.sku,
          nameEn: item.nameEn,
          nameHi: item.nameHi,
          qtySold: 0,
          revenue: 0,
        };
        prev.qtySold += item.qty;
        prev.revenue += item.lineTotal;
        skuMap.set(item.sku, prev);
      }
    }
  }

  const bestSellers = [...skuMap.values()]
    .sort((a, b) => b.qtySold - a.qtySold || b.revenue - a.revenue)
    .slice(0, 6);

  return {
    totalOrders: orders.length,
    todayOrders,
    todaySales: Math.round(todaySales),
    monthlySales: Math.round(monthlySales),
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
    bestSellers,
  };
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildOrdersCsv(orders: CloudOrder[]): string {
  const header = [
    'Order No',
    'Date',
    'Customer',
    'Phone',
    'Area',
    'Address',
    'Slot',
    'Items',
    'Subtotal',
    'Discount',
    'Delivery',
    'Total',
    'Payment',
    'Payment Status',
    'Status',
    'Delivery Person',
  ];
  const rows = orders.map((o) => [
    o.orderNumber,
    parseOrderDateIso(o).slice(0, 10) || o.deliveryDate,
    o.customerName,
    o.customerPhone,
    o.deliveryArea,
    o.deliveryAddress,
    o.deliverySlotLabel || o.deliverySlotId,
    o.items.map((i) => `${i.nameEn} (${i.variantLabel}) x${i.qty}`).join(' | '),
    o.subtotal,
    o.discountAmount,
    o.deliveryCharge,
    o.total,
    o.paymentMethod,
    o.paymentStatus,
    o.status,
    o.assignedDeliveryName || '',
  ]);
  return [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
}

export function buildCustomersCsv(customers: CustomerRecord[]): string {
  const header = ['UID', 'Name', 'Phone', 'Email', 'Area', 'Address', 'Total Orders', 'Total Spent', 'Deletion Requested'];
  const rows = customers.map((c) => [
    c.uid,
    c.name,
    c.phone,
    c.email || '',
    c.defaultArea || '',
    c.defaultAddress || '',
    c.totalOrders,
    c.totalSpent,
    c.deletionRequested ? 'Yes' : 'No',
  ]);
  return [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
}

export function buildStockReportCsv(
  products: (DairyProduct & { stockQty?: number; lowStockThreshold?: number; dailyStockLimit?: number; enabled?: boolean })[]
): string {
  const header = ['SKU', 'Category', 'Name (EN)', 'Name (HI)', 'In Stock', 'Enabled', 'Stock Qty', 'Low Alert', 'Daily Limit', 'Starting Price'];
  const rows = products.map((p) => [
    p.sku,
    p.category,
    p.nameEn,
    p.nameHi,
    p.inStock ? 'Yes' : 'No',
    p.enabled !== false ? 'Yes' : 'No',
    p.stockQty ?? '',
    p.lowStockThreshold ?? '',
    p.dailyStockLimit ?? '',
    Math.min(...p.variants.map((v) => v.price)),
  ]);
  return [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
}

export function buildSalesReportCsv(orders: CloudOrder[], mode: 'daily' | 'monthly'): string {
  const map = new Map<string, { orders: number; gross: number; discounts: number; delivery: number; net: number }>();
  for (const o of orders) {
    if (o.status === 'cancelled') continue;
    const iso = parseOrderDateIso(o) || o.deliveryDate;
    const key = mode === 'daily' ? iso.slice(0, 10) : iso.slice(0, 7);
    const prev = map.get(key) || { orders: 0, gross: 0, discounts: 0, delivery: 0, net: 0 };
    prev.orders += 1;
    prev.gross += o.subtotal;
    prev.discounts += o.discountAmount;
    prev.delivery += o.deliveryCharge;
    prev.net += o.total;
    map.set(key, prev);
  }
  const header = [mode === 'daily' ? 'Date' : 'Month', 'Active Orders', 'Subtotal (INR)', 'Discounts (INR)', 'Delivery Fees (INR)', 'Net Total (INR)'];
  const rows = [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([k, v]) => [k, v.orders, v.gross, v.discounts, v.delivery, v.net]);
  return [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
}

export function buildDeliveryReportCsv(orders: CloudOrder[]): string {
  const header = ['Order No', 'Delivery Date', 'Slot', 'Area', 'Customer', 'Phone', 'Address', 'Status', 'Assigned Rider', 'Rider Phone', 'Collect Amount'];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.deliveryDate,
    o.deliverySlotLabel || o.deliverySlotId,
    o.deliveryArea,
    o.customerName,
    o.customerPhone,
    o.deliveryAddress,
    o.status,
    o.assignedDeliveryName || 'Unassigned',
    o.assignedDeliveryPhone || '',
    o.paymentStatus === 'verified' ? 0 : o.total,
  ]);
  return [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
}

export function buildOrderWhatsAppMessageUrl(order: CloudOrder, lang: 'hi' | 'en', whatsapp = '917217228823'): string {
  const statusLabel = ORDER_STATUS_META[order.status][lang];
  const itemsText = order.items
    .map((i, idx) => `${idx + 1}. ${lang === 'hi' ? i.nameHi : i.nameEn} (${i.variantLabel}) × ${i.qty} = ₹${i.lineTotal}`)
    .join('\n');
  const text =
    lang === 'hi'
      ? `कमल दूध भण्डार — ऑर्डर अपडेट\nऑर्डर नं.: ${order.orderNumber}\nस्थिति: ${statusLabel}\n\n${itemsText}\n\n• कुल राशि: ₹${order.total}\n• भुगतान: ${order.paymentMethod === 'cod' ? 'कैश ऑन डिलीवरी (COD)' : 'UPI रिकॉर्ड'}\n• डिलीवरी: ${order.deliveryDate} (${order.deliverySlotLabel || order.deliverySlotId})\n• पता: ${order.deliveryAddress}, ${order.deliveryArea}${order.assignedDeliveryName ? `\n• डिलीवरी साथी: ${order.assignedDeliveryName} (${order.assignedDeliveryPhone || ''})` : ''}`
      : `Kamal Doodh Bhandar — Order Update\nOrder No: ${order.orderNumber}\nStatus: ${statusLabel}\n\n${itemsText}\n\n• Total: ₹${order.total}\n• Payment: ${order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'UPI Record'}\n• Delivery: ${order.deliveryDate} (${order.deliverySlotLabel || order.deliverySlotId})\n• Address: ${order.deliveryAddress}, ${order.deliveryArea}${order.assignedDeliveryName ? `\n• Delivery Partner: ${order.assignedDeliveryName} (${order.assignedDeliveryPhone || ''})` : ''}`;
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
}

export function normalizeWhatsappNumber(input: string, fallback = '917217228823'): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return fallback;
}

export function resolveActiveWhatsapp(
  cloudWhatsapp?: string,
  defaultWhatsapp = '917217228823'
): string {
  const normalized = normalizeWhatsappNumber(cloudWhatsapp || defaultWhatsapp, defaultWhatsapp);
  // Protect against pre-upgrade seeded settings/store documents still holding the previous number.
  if (!cloudWhatsapp || normalized === '918273591522') {
    return normalizeWhatsappNumber(defaultWhatsapp, '917217228823');
  }
  return normalized;
}

export function formatWhatsappDisplay(whatsappDigits: string): string {
  const digits = normalizeWhatsappNumber(whatsappDigits);
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function buildErpBackupJson(payload: {
  exportedAt?: string;
  products: DairyProduct[];
  storeSettings: StoreSettingsConfig | Omit<StoreSettingsConfig, 'updatedAt'>;
  deliverySlots: DeliverySlotConfig[];
  orders: CloudOrder[];
  customers: CustomerRecord[];
}): string {
  const safeBackup = {
    schemaVersion: '2.0',
    app: 'Kamal Doodh Bhandar Cloud ERP',
    exportedAt: payload.exportedAt || new Date().toISOString(),
    counts: {
      products: payload.products.length,
      deliverySlots: payload.deliverySlots.length,
      orders: payload.orders.length,
      customers: payload.customers.length,
    },
    storeSettings: {
      storeNameHi: payload.storeSettings.storeNameHi,
      storeNameEn: payload.storeSettings.storeNameEn,
      phonePrimary: payload.storeSettings.phonePrimary,
      phoneSecondary: payload.storeSettings.phoneSecondary,
      whatsappPrimary: normalizeWhatsappNumber(payload.storeSettings.whatsappPrimary),
      addressHi: payload.storeSettings.addressHi || '',
      addressEn: payload.storeSettings.addressEn || '',
      upiId: payload.storeSettings.upiId || '',
      defaultDeliveryCharge: payload.storeSettings.defaultDeliveryCharge,
      freeDeliveryAbove: payload.storeSettings.freeDeliveryAbove,
      coupons: payload.storeSettings.coupons || [],
      onlinePaymentsEnabled: false,
    },
    deliverySlots: payload.deliverySlots,
    products: payload.products.map((p) => ({
      ...p,
      // Omit oversized embedded base64 data URIs from JSON backup to keep files lightweight & portable.
      fallbackSvg: p.fallbackSvg.startsWith('data:') ? '[embedded-svg-omitted]' : p.fallbackSvg,
      customImage: p.customImage && p.customImage.startsWith('data:') ? undefined : p.customImage,
    })),
    orders: payload.orders,
    customers: payload.customers,
  };
  return JSON.stringify(safeBackup, null, 2);
}

export async function hashConveniencePin(pin: string, existingSalt?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = new Uint8Array(12);
  if (!existingSalt) {
    crypto.getRandomValues(saltBytes);
  }
  const salt = existingSalt || Array.from(saltBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const encoded = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { hash, salt };
}
