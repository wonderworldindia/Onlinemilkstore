import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCartFingerprint,
  buildOrdersCsv,
  calculateDeliveryCharge,
  computeOrderAnalytics,
  DEFAULT_STORE_SETTINGS,
  evaluateCoupon,
  isSafeImageUrl,
  isValidIndianPhone,
  sanitizePlainText,
} from './erp';
import { CloudOrder } from '../types/erp';

const SAMPLE_ORDERS: CloudOrder[] = [
  {
    id: 'ord-a',
    orderNumber: 'KDB-20261225-1001',
    idempotencyKey: 'idem_1',
    userId: 'u1',
    customerName: 'Asha',
    customerPhone: '9876543210',
    deliveryAddress: 'Malpura Road',
    deliveryArea: 'Malpura',
    deliveryDate: '2026-12-25',
    deliverySlotId: 'morning-early',
    items: [
      {
        productId: 'akd-001',
        sku: 'AKD-001',
        nameHi: 'फुल क्रीम दूध',
        nameEn: 'Full Cream Milk',
        variantId: '1l',
        variantLabel: '1 L',
        unitPrice: 68,
        qty: 2,
        lineTotal: 136,
      },
    ],
    subtotal: 136,
    discountAmount: 0,
    deliveryCharge: 20,
    total: 156,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    status: 'delivered',
    statusHistory: [{ status: 'new', at: '2026-12-25T08:00:00.000Z', by: 'u1' }],
    createdAtIso: '2026-12-25T08:00:00.000Z',
  },
  {
    id: 'ord-b',
    orderNumber: 'KDB-20261225-1002',
    idempotencyKey: 'idem_2',
    userId: 'u2',
    customerName: '=HYPERLINK("http://evil")',
    customerPhone: '9876543211',
    deliveryAddress: 'Jagner Road',
    deliveryArea: 'Jagner Road',
    deliveryDate: '2026-12-25',
    deliverySlotId: 'evening-fresh',
    items: [
      {
        productId: 'akd-001',
        sku: 'AKD-001',
        nameHi: 'फुल क्रीम दूध',
        nameEn: 'Full Cream Milk',
        variantId: '1l',
        variantLabel: '1 L',
        unitPrice: 68,
        qty: 1,
        lineTotal: 68,
      },
    ],
    subtotal: 68,
    discountAmount: 0,
    deliveryCharge: 20,
    total: 88,
    paymentMethod: 'upi_record',
    paymentStatus: 'pending',
    status: 'cancelled',
    statusHistory: [{ status: 'cancelled', at: '2026-12-25T09:00:00.000Z', by: 'u2' }],
    createdAtIso: '2026-12-25T09:00:00.000Z',
  },
];

test('evaluateCoupon handles flat, percent, min order, and invalid codes', () => {
  const flatOk = evaluateCoupon('fresh20', 300, DEFAULT_STORE_SETTINGS.coupons);
  assert.equal(flatOk.ok, true);
  if (flatOk.ok) assert.equal(flatOk.discount, 20);

  const pctOk = evaluateCoupon('DAIRY5', 3000, DEFAULT_STORE_SETTINGS.coupons);
  assert.equal(pctOk.ok, true);
  if (pctOk.ok) assert.equal(pctOk.discount, 100); // capped at maxDiscount

  const lowMin = evaluateCoupon('DAIRY5', 200, DEFAULT_STORE_SETTINGS.coupons);
  assert.equal(lowMin.ok, false);

  const invalid = evaluateCoupon('FAKE99', 900, DEFAULT_STORE_SETTINGS.coupons);
  assert.equal(invalid.ok, false);
});

test('calculateDeliveryCharge applies free threshold correctly', () => {
  assert.equal(calculateDeliveryCharge(0, { charge: 20, freeAbove: 399 }), 0);
  assert.equal(calculateDeliveryCharge(250, { charge: 20, freeAbove: 399 }), 20);
  assert.equal(calculateDeliveryCharge(399, { charge: 20, freeAbove: 399 }), 0);
});

test('computeOrderAnalytics derives counts strictly from real records and excludes cancelled sales', () => {
  const stats = computeOrderAnalytics(SAMPLE_ORDERS, new Date('2026-12-25T12:00:00.000Z'));
  assert.equal(stats.totalOrders, 2);
  assert.equal(stats.todayOrders, 2);
  assert.equal(stats.todaySales, 156);
  assert.equal(stats.monthlySales, 156);
  assert.equal(stats.deliveredOrders, 1);
  assert.equal(stats.cancelledOrders, 1);
  assert.equal(stats.pendingOrders, 0);
  assert.equal(stats.bestSellers[0].qtySold, 2);
});

test('security validators block unsafe image URLs, HTML brackets, and CSV formulas', () => {
  assert.equal(isSafeImageUrl('https://example.com/milk.jpg'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/product_fresh_milk_1798199680208.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:image/png;base64,abc'), false);
  assert.equal(sanitizePlainText('<b>Hello</b>  world'), 'bHello/b world');
  assert.equal(isValidIndianPhone('8273591522'), true);
  assert.equal(isValidIndianPhone('12345'), false);

  const csv = buildOrdersCsv(SAMPLE_ORDERS);
  assert.ok(csv.includes('"\'=HYPERLINK'), 'Formula-leading cells must be neutralized');
});

test('buildCartFingerprint is deterministic within time bucket', () => {
  const items = [
    { productId: 'akd-002', variantId: '1l', qty: 1 },
    { productId: 'akd-001', variantId: '500ml', qty: 2 },
  ];
  const a = buildCartFingerprint('u1', items, 'morning-early', '2026-12-25', 60_000);
  const b = buildCartFingerprint('u1', [...items].reverse(), 'morning-early', '2026-12-25', 60_000);
  assert.equal(a, b);
});
