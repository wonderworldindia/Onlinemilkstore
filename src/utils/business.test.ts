import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUpiUri,
  buildWhatsAppUrl,
  calculateCartTotals,
  calculateLoyaltyPointsEarned,
  calculateMonthKhata,
  checkDataIntegrity,
  computeZReport,
  copyMonthPattern,
  cycleDeliveryStatus,
  deductStockFromBill,
  getExpiryStatus,
  getStockStatus,
  matchVoiceQuery,
  shiftMonthKey,
  validateSplitPayment,
} from './business';
import { createInitialSeedState, INITIAL_PRODUCTS } from '../data/store';

test('stock status classification works accurately', () => {
  assert.equal(getStockStatus(0, 5), 'out');
  assert.equal(getStockStatus(-2, 5), 'out');
  assert.equal(getStockStatus(4, 5), 'low');
  assert.equal(getStockStatus(5, 5), 'low');
  assert.equal(getStockStatus(12, 5), 'in');
});

test('cart totals compute subtotal and item counts', () => {
  const res = calculateCartTotals(
    [
      { productId: 'prod-buffalo-milk', qty: 2 },
      { productId: 'prod-malai-paneer', qty: 1 },
    ],
    INITIAL_PRODUCTS
  );
  assert.equal(res.itemCount, 3);
  assert.equal(res.subtotal, 72 * 2 + 420);
});

test('khata calendar calculates liters and exact bill', () => {
  const customer = {
    id: 'c1',
    name: 'Test',
    phone: '9999999999',
    address: 'Agra',
    defaultLiters: 1 as const,
    ratePerLiter: 72,
    calendar: {
      '2026-12': { '1': 1 as const, '2': 2 as const, '3': 0 as const, '4': 1 as const },
    },
    paidMonths: [],
  };
  const summary = calculateMonthKhata(customer, '2026-12');
  assert.equal(summary.daysDelivered, 2);
  assert.equal(summary.daysDouble, 1);
  assert.equal(summary.daysAbsent, 1);
  assert.equal(summary.totalLiters, 4);
  assert.equal(summary.totalAmount, 288);
});

test('delivery status cycles 0 -> 1 -> 2 -> 0', () => {
  assert.equal(cycleDeliveryStatus(undefined), 1);
  assert.equal(cycleDeliveryStatus(0), 1);
  assert.equal(cycleDeliveryStatus(1), 2);
  assert.equal(cycleDeliveryStatus(2), 0);
});

test('deduct stock reduces quantity and clamps at zero', () => {
  const updated = deductStockFromBill(INITIAL_PRODUCTS, [
    { productId: 'prod-buffalo-milk', sku: 'KDB-001', nameHi: '', nameEn: '', unitPrice: 72, qty: 10 },
    { productId: 'prod-milk-barfi', sku: 'KDB-010', nameHi: '', nameEn: '', unitPrice: 520, qty: 99 },
  ]);
  assert.equal(updated.find((p) => p.id === 'prod-buffalo-milk')?.stock, 54);
  assert.equal(updated.find((p) => p.id === 'prod-milk-barfi')?.stock, 0);
});

test('split payment validation requires exact match', () => {
  assert.equal(validateSplitPayment(500, 200, 300).valid, true);
  assert.equal(validateSplitPayment(500, 200, 250).valid, false);
  assert.equal(validateSplitPayment(500, -10, 510).valid, false);
});

test('Z-Report aggregates cash, upi, split, expenses, and net profit', () => {
  const seed = createInitialSeedState();
  const today = seed.posBills[0].dateKey;
  const report = computeZReport(seed.posBills, seed.expenses, seed.products, today);
  assert.equal(report.totalBills, 3);
  assert.equal(report.cashTotal, 326);
  assert.equal(report.upiTotal, 1300);
  assert.equal(report.splitTotal, 1000);
  assert.equal(report.splitCashPart, 400);
  assert.equal(report.splitUpiPart, 600);
  assert.equal(report.totalSales, 2626);
  assert.equal(report.totalExpenses, 1390);
  assert.equal(report.netProfit, 1236);
  assert.ok(report.outOfStockItems.length >= 1);
  assert.ok(report.topSellingProducts.length > 0);
});

test('voice query matches Hindi and English terms', () => {
  assert.equal(matchVoiceQuery('paneer', INITIAL_PRODUCTS)[0]?.id, 'prod-malai-paneer');
  assert.equal(matchVoiceQuery('घी', INITIAL_PRODUCTS)[0]?.id, 'prod-desi-ghee');
  assert.equal(matchVoiceQuery('dahi', INITIAL_PRODUCTS)[0]?.id, 'prod-matka-dahi');
  assert.equal(matchVoiceQuery('KDB-009', INITIAL_PRODUCTS)[0]?.id, 'prod-kesar-peda');
});

test('integrity checker flags duplicate SKUs and clean seed has zero errors', () => {
  const seed = createInitialSeedState();
  assert.equal(checkDataIntegrity(seed).filter((i) => i.level === 'error').length, 0);
  const broken = {
    ...seed,
    products: [seed.products[0], { ...seed.products[1], sku: seed.products[0].sku }],
  };
  assert.ok(checkDataIntegrity(broken).some((i) => i.message.includes('Duplicate SKU')));
});

test('WhatsApp URL and UPI URI encode correctly', () => {
  const wa = buildWhatsAppUrl('8273591522', 'Hello Paneer');
  assert.ok(wa.startsWith('https://wa.me/918273591522?text='));
  assert.ok(wa.includes('Hello%20Paneer'));
  const upi = buildUpiUri('8273591522@ybl', 'Kamal Dairy', 250, 'Bill KDB-1');
  assert.ok(upi.startsWith('upi://pay?'));
  assert.ok(upi.includes('am=250.00'));
});

test('expiry status classifies expired, soon, ok, and none', () => {
  assert.deepEqual(getExpiryStatus('2026-12-20', '2026-12-25', 3), { state: 'expired', daysLeft: -5 });
  assert.deepEqual(getExpiryStatus('2026-12-25', '2026-12-25', 3), { state: 'soon', daysLeft: 0 });
  assert.deepEqual(getExpiryStatus('2026-12-28', '2026-12-25', 3), { state: 'soon', daysLeft: 3 });
  assert.deepEqual(getExpiryStatus('2027-01-10', '2026-12-25', 3), { state: 'ok', daysLeft: 16 });
  assert.equal(getExpiryStatus('', '2026-12-25').state, 'none');
});

test('shiftMonthKey crosses year boundaries cleanly', () => {
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  assert.equal(shiftMonthKey('2026-06', -2), '2026-04');
});

test('loyalty points award 1 point per Rs. 100 spent', () => {
  assert.equal(calculateLoyaltyPointsEarned(99), 0);
  assert.equal(calculateLoyaltyPointsEarned(100), 1);
  assert.equal(calculateLoyaltyPointsEarned(785), 7);
  assert.equal(calculateLoyaltyPointsEarned(-50), 0);
});

test('copyMonthPattern clamps cleanly to target month length', () => {
  const src = { '1': 1 as const, '28': 2 as const, '31': 1 as const };
  const feb = copyMonthPattern(src, '2026-02');
  assert.equal(feb['1'], 1);
  assert.equal(feb['28'], 2);
  assert.equal(feb['31'], undefined);
});

