import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DAIRY_PRODUCTS } from '../data/dairyCatalog';
import {
  buildDairyItemShareUrl,
  buildDairyWhatsAppOrderUrl,
  buildPromptsPackJson,
  calculateDairyCart,
  exportCatalogToCsv,
  filterAndSortProducts,
  getCategoryCounts,
  validateImportedCatalog,
} from './dairyHub';

test('catalog contains exactly 30 unique products across 5 categories', () => {
  assert.equal(INITIAL_DAIRY_PRODUCTS.length, 30);
  const counts = getCategoryCounts(INITIAL_DAIRY_PRODUCTS);
  assert.equal(counts.milk, 6);
  assert.equal(counts.curd, 6);
  assert.equal(counts.paneer, 7);
  assert.equal(counts.ghee, 4);
  assert.equal(counts.sweets, 7);

  const skus = new Set(INITIAL_DAIRY_PRODUCTS.map((p) => p.sku));
  assert.equal(skus.size, 30);
  for (const p of INITIAL_DAIRY_PRODUCTS) {
    assert.ok(p.variants.length >= 1, `${p.sku} should have at least 1 variant`);
    assert.ok(p.imagePrompt.length > 30, `${p.sku} should have an HD image prompt`);
    assert.ok(p.fallbackSvg.startsWith('data:image/svg+xml'), `${p.sku} should have offline SVG fallback`);
  }
});

test('filter and sort handles category, bilingual search, and price sort', () => {
  const gheeOnly = filterAndSortProducts(INITIAL_DAIRY_PRODUCTS, 'ghee', '', 'price-asc', 'en');
  assert.equal(gheeOnly.length, 4);
  assert.ok(gheeOnly[0].variants[0].price <= gheeOnly[gheeOnly.length - 1].variants[0].price);

  const hindiSearch = filterAndSortProducts(INITIAL_DAIRY_PRODUCTS, 'all', 'पनीर', 'featured', 'hi');
  assert.ok(hindiSearch.some((p) => p.sku === 'AKD-013'));
});

test('variant-aware cart totals calculate price and MRP savings accurately', () => {
  const res = calculateDairyCart(
    [
      { productId: 'akd-001', variantId: '1l', qty: 2 }, // 68 * 2 = 136, mrp 72 * 2 = 144 (save 8)
      { productId: 'akd-013', variantId: '500g', qty: 1 }, // 215, mrp 230 (save 15)
    ],
    INITIAL_DAIRY_PRODUCTS
  );
  assert.equal(res.itemCount, 3);
  assert.equal(res.subtotal, 351);
  assert.equal(res.totalSavings, 23);
  assert.equal(res.rows[0].variant.labelEn, '1 L');
});

test('WhatsApp order and item share links point to 918273591522', () => {
  const cart = calculateDairyCart([{ productId: 'akd-020', variantId: '500ml', qty: 1 }], INITIAL_DAIRY_PRODUCTS);
  const url = buildDairyWhatsAppOrderUrl({
    rows: cart.rows,
    subtotal: cart.subtotal,
    customerName: 'Amit',
    customerPhone: '9876543210',
    address: 'Agra Cantt',
    slot: 'morning',
    note: 'Fresh jar',
    lang: 'en',
  });
  assert.ok(url.startsWith('https://wa.me/918273591522?text='));
  assert.ok(url.includes('Morning'));
  assert.ok(url.includes('Pure%20Desi%20Ghee'));

  const itemUrl = buildDairyItemShareUrl(INITIAL_DAIRY_PRODUCTS[0], INITIAL_DAIRY_PRODUCTS[0].variants[1], 'en');
  assert.ok(itemUrl.startsWith('https://wa.me/918273591522?text='));
});

test('CSV export, prompt pack JSON, and backup validator work cleanly', () => {
  const csv = exportCatalogToCsv(INITIAL_DAIRY_PRODUCTS);
  assert.equal(csv.split('\n').length, 31); // header + 30 items

  const prompts = JSON.parse(buildPromptsPackJson(INITIAL_DAIRY_PRODUCTS));
  assert.equal(prompts.totalItems, 30);
  assert.equal(prompts.items.length, 30);

  const ok = validateImportedCatalog({ products: INITIAL_DAIRY_PRODUCTS });
  assert.equal(ok.ok, true);
  const bad = validateImportedCatalog({ products: [] });
  assert.equal(bad.ok, false);
});
