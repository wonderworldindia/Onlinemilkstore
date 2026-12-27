import { BRAND_INFO } from '../data/dairyCatalog';
import {
  DairyCartItem,
  DairyCategoryId,
  DairyHubState,
  DairyProduct,
  DeliverySlotId,
  Lang,
  ProductVariant,
} from '../types/dairy';

export type DairySortKey = 'featured' | 'price-asc' | 'price-desc' | 'name' | 'sku';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getActiveVariant(product: DairyProduct, variantId?: string): ProductVariant {
  if (variantId) {
    const match = product.variants.find((v) => v.id === variantId);
    if (match) return match;
  }
  return product.variants[0];
}

export function getStartingPrice(product: DairyProduct): number {
  if (product.variants.length === 0) return 0;
  return Math.min(...product.variants.map((v) => v.price));
}

export function getCategoryCounts(products: DairyProduct[]): Record<'all' | DairyCategoryId, number> {
  const counts: Record<'all' | DairyCategoryId, number> = {
    all: products.length,
    milk: 0,
    curd: 0,
    paneer: 0,
    ghee: 0,
    sweets: 0,
  };
  for (const p of products) {
    if (counts[p.category] !== undefined) counts[p.category] += 1;
  }
  return counts;
}

export function filterAndSortProducts(
  products: DairyProduct[],
  category: 'all' | DairyCategoryId,
  query: string,
  sortBy: DairySortKey,
  lang: Lang
): DairyProduct[] {
  let list = category === 'all' ? products : products.filter((p) => p.category === category);
  const q = query.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (p) =>
        p.nameEn.toLowerCase().includes(q) ||
        p.nameHi.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.descEn.toLowerCase().includes(q) ||
        p.descHi.toLowerCase().includes(q) ||
        p.containerLabel.toLowerCase().includes(q)
    );
  }
  const sorted = [...list];
  switch (sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => getStartingPrice(a) - getStartingPrice(b));
      break;
    case 'price-desc':
      sorted.sort((a, b) => getStartingPrice(b) - getStartingPrice(a));
      break;
    case 'name':
      sorted.sort((a, b) =>
        lang === 'hi' ? a.nameHi.localeCompare(b.nameHi) : a.nameEn.localeCompare(b.nameEn)
      );
      break;
    case 'sku':
      sorted.sort((a, b) => a.sku.localeCompare(b.sku));
      break;
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.sku.localeCompare(b.sku));
      break;
  }
  return sorted;
}

export interface DetailedCartRow {
  key: string;
  product: DairyProduct;
  variant: ProductVariant;
  qty: number;
  lineTotal: number;
}

export function calculateDairyCart(
  cart: DairyCartItem[],
  products: DairyProduct[]
): { rows: DetailedCartRow[]; subtotal: number; totalSavings: number; itemCount: number } {
  const rows: DetailedCartRow[] = [];
  let subtotal = 0;
  let totalSavings = 0;
  let itemCount = 0;

  for (const entry of cart) {
    if (entry.qty <= 0) continue;
    const product = products.find((p) => p.id === entry.productId);
    if (!product) continue;
    const variant = getActiveVariant(product, entry.variantId);
    const lineTotal = variant.price * entry.qty;
    subtotal += lineTotal;
    if (variant.mrp && variant.mrp > variant.price) {
      totalSavings += (variant.mrp - variant.price) * entry.qty;
    }
    itemCount += entry.qty;
    rows.push({
      key: `${product.id}::${variant.id}`,
      product,
      variant,
      qty: entry.qty,
      lineTotal,
    });
  }

  return { rows, subtotal, totalSavings, itemCount };
}

export function buildDairyWhatsAppOrderUrl(payload: {
  rows: DetailedCartRow[];
  subtotal: number;
  customerName: string;
  customerPhone: string;
  address: string;
  slot: DeliverySlotId;
  note: string;
  lang: Lang;
  whatsapp?: string;
}): string {
  const targetWhatsapp = payload.whatsapp || BRAND_INFO.whatsapp;
  const slotText =
    payload.slot === 'morning'
      ? payload.lang === 'hi'
        ? 'सुबह (6:00 AM – 9:00 AM)'
        : 'Morning (6:00 AM – 9:00 AM)'
      : payload.lang === 'hi'
      ? 'शाम (5:00 PM – 8:30 PM)'
      : 'Evening (5:00 PM – 8:30 PM)';

  const itemsText = payload.rows
    .map(
      (r, idx) =>
        `${idx + 1}. ${payload.lang === 'hi' ? r.product.nameHi : r.product.nameEn} (${r.variant.labelEn}) × ${r.qty} = ${formatINR(r.lineTotal)}`
    )
    .join('\n');

  const message =
    payload.lang === 'hi'
      ? `नमस्ते ${BRAND_INFO.hubTitleHi},\nमैं यह डेयरी ऑर्डर बुक करना चाहता/चाहती हूँ:\n\n${itemsText}\n\n• कुल राशि: ${formatINR(payload.subtotal)}\n• डिलीवरी स्लॉट: ${slotText}\n• नाम: ${payload.customerName}\n• मोबाइल: ${payload.customerPhone}\n• पता: ${payload.address}${payload.note ? `\n• नोट: ${payload.note}` : ''}\n\nकृपया पुष्टि करें। धन्यवाद!`
      : `Hello ${BRAND_INFO.hubTitleEn},\nI would like to place the following dairy order:\n\n${itemsText}\n\n• Total Amount: ${formatINR(payload.subtotal)}\n• Delivery Slot: ${slotText}\n• Name: ${payload.customerName}\n• Phone: ${payload.customerPhone}\n• Address: ${payload.address}${payload.note ? `\n• Note: ${payload.note}` : ''}\n\nPlease confirm availability. Thank you!`;

  return `https://wa.me/${targetWhatsapp}?text=${encodeURIComponent(message)}`;
}

export function buildDairyItemShareUrl(
  product: DairyProduct,
  variant: ProductVariant,
  lang: Lang,
  whatsapp?: string
): string {
  const targetWhatsapp = whatsapp || BRAND_INFO.whatsapp;
  const display =
    targetWhatsapp.length === 12 && targetWhatsapp.startsWith('91')
      ? `+91 ${targetWhatsapp.slice(2, 7)} ${targetWhatsapp.slice(7)}`
      : BRAND_INFO.whatsappDisplay;
  const text =
    lang === 'hi'
      ? `${BRAND_INFO.hubTitleHi}\n${product.nameHi} (${variant.labelHi}) — ${formatINR(variant.price)}\n${product.descHi}\nSKU: ${product.sku}\nऑर्डर करें (WhatsApp): ${display} | ${BRAND_INFO.website}`
      : `${BRAND_INFO.hubTitleEn}\n${product.nameEn} (${variant.labelEn}) — ${formatINR(variant.price)}\n${product.descEn}\nSKU: ${product.sku}\nOrder on WhatsApp: ${display} | ${BRAND_INFO.website}`;
  return `https://wa.me/${targetWhatsapp}?text=${encodeURIComponent(text)}`;
}

export function exportCatalogToCsv(products: DairyProduct[]): string {
  const header = [
    'SKU',
    'Category',
    'Name (EN)',
    'Name (HI)',
    'Container',
    'Featured',
    'In Stock',
    'Variants & Prices (INR)',
  ];
  const rows = products.map((p) => {
    const varSummary = p.variants.map((v) => `${v.labelEn}: Rs.${v.price}`).join(' | ');
    return [
      p.sku,
      p.category,
      `"${p.nameEn.replace(/"/g, '""')}"`,
      `"${p.nameHi.replace(/"/g, '""')}"`,
      `"${p.containerLabel.replace(/"/g, '""')}"`,
      p.featured ? 'Yes' : 'No',
      p.inStock ? 'Yes' : 'No',
      `"${varSummary.replace(/"/g, '""')}"`,
    ];
  });
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function buildPromptsPackJson(products: DairyProduct[]): string {
  const pack = {
    brand: BRAND_INFO.hubTitleEn,
    poweredBy: BRAND_INFO.poweredBy,
    website: BRAND_INFO.website,
    totalItems: products.length,
    generatedAt: new Date().toISOString(),
    items: products.map((p) => ({
      sku: p.sku,
      category: p.category,
      nameEn: p.nameEn,
      nameHi: p.nameHi,
      container: p.containerLabel,
      prompt: p.imagePrompt,
    })),
  };
  return JSON.stringify(pack, null, 2);
}

export function validateImportedCatalog(
  raw: unknown
): { ok: true; state: DairyHubState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'File is not a valid JSON object.' };
  }
  const obj = raw as Partial<DairyHubState>;
  if (!Array.isArray(obj.products) || obj.products.length === 0) {
    return { ok: false, error: 'Backup JSON must include a non-empty products array.' };
  }
  for (const p of obj.products) {
    if (!p.id || !p.sku || !p.nameEn || !Array.isArray(p.variants) || p.variants.length === 0) {
      return { ok: false, error: `Invalid product record detected (${p?.sku || 'missing SKU'}).` };
    }
  }
  return {
    ok: true,
    state: {
      version: obj.version || '6.0.0',
      products: obj.products,
      lastUpdated: new Date().toISOString(),
    },
  };
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
