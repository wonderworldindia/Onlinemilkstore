import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_DAIRY_PRODUCTS } from '../data/dairyCatalog';
import {
  applyStockMovement,
  buildInventoryAuditCsv,
  canSellProduct,
  classifyExpiryStatus,
  createEmptyInventoryLedgerState,
  deductStockForOrderIdempotent,
  normalizeIsoDate,
  restoreStockForCancelledOrderIdempotent,
} from './inventory';

const sampleProduct = INITIAL_DAIRY_PRODUCTS[0]; // AKD-001 Full Cream Milk

test('normalizeIsoDate accepts valid YYYY-MM-DD and rejects invalid calendar dates', () => {
  assert.equal(normalizeIsoDate('2026-12-28'), '2026-12-28');
  assert.equal(normalizeIsoDate('2026-02-30'), null);
  assert.equal(normalizeIsoDate('28-12-2026'), null);
  assert.equal(normalizeIsoDate(''), null);
});

test('missing expiry and stock are marked verification_required rather than invented', () => {
  const exp = classifyExpiryStatus(undefined, '2026-12-26');
  assert.equal(exp.status, 'verification_required');
  assert.equal(exp.earliestDate, null);

  const csv = buildInventoryAuditCsv([sampleProduct], createEmptyInventoryLedgerState(), '2026-12-26');
  assert.match(csv, /VERIFICATION_REQUIRED/);
});

test('applyStockMovement handles opening, inward with batch, FEFO outward, and blocks negative stock', () => {
  let state = createEmptyInventoryLedgerState();

  const openRes = applyStockMovement(state, {
    product: sampleProduct,
    type: 'opening',
    qty: 10,
    actorEmail: 'admin@test.com',
    note: 'Morning opening stock',
    nowIso: '2026-12-26T06:00:00Z',
  });
  assert.equal(openRes.ok, true);
  if (!openRes.ok) return;
  state = openRes.state;

  const in1 = applyStockMovement(state, {
    product: sampleProduct,
    type: 'inward',
    qty: 5,
    batchCode: 'BATCH-LATE',
    expiryDate: '2026-12-30',
    requiresExpiry: true,
    actorEmail: 'admin@test.com',
    note: 'Late batch',
    nowIso: '2026-12-26T07:00:00Z',
  });
  assert.equal(in1.ok, true);
  if (!in1.ok) return;
  state = in1.state;

  const in2 = applyStockMovement(state, {
    product: sampleProduct,
    type: 'inward',
    qty: 3,
    batchCode: 'BATCH-EARLY',
    expiryDate: '2026-12-27',
    requiresExpiry: true,
    actorEmail: 'admin@test.com',
    note: 'Early batch',
    nowIso: '2026-12-26T07:30:00Z',
  });
  assert.equal(in2.ok, true);
  if (!in2.ok) return;
  state = in2.state;

  assert.equal(state.entries[sampleProduct.id].currentStock, 18);
  assert.equal(classifyExpiryStatus(state.entries[sampleProduct.id], '2026-12-26').earliestDate, '2026-12-27');
  assert.equal(classifyExpiryStatus(state.entries[sampleProduct.id], '2026-12-26').status, 'expiring_soon');

  // FEFO outward consumes BATCH-EARLY (3) first
  const outRes = applyStockMovement(state, {
    product: sampleProduct,
    type: 'outward',
    qty: 4,
    actorEmail: 'admin@test.com',
    note: 'Counter sale',
    nowIso: '2026-12-26T08:00:00Z',
  });
  assert.equal(outRes.ok, true);
  if (!outRes.ok) return;
  state = outRes.state;
  assert.equal(state.entries[sampleProduct.id].currentStock, 14);
  assert.equal(state.entries[sampleProduct.id].batches.length, 1);
  assert.equal(state.entries[sampleProduct.id].batches[0].batchCode, 'BATCH-LATE');
  assert.equal(state.entries[sampleProduct.id].batches[0].qty, 4);

  // Prevent negative stock
  const negRes = applyStockMovement(state, {
    product: sampleProduct,
    type: 'outward',
    qty: 99,
    actorEmail: 'admin@test.com',
    note: 'Too much',
  });
  assert.equal(negRes.ok, false);
});

test('canSellProduct blocks expired items and caps insufficient tracked stock', () => {
  let state = createEmptyInventoryLedgerState();
  const inRes = applyStockMovement(state, {
    product: sampleProduct,
    type: 'inward',
    qty: 4,
    batchCode: 'EXP-LOT',
    expiryDate: '2026-12-20',
    requiresExpiry: true,
    actorEmail: 'admin@test.com',
    note: 'Old batch',
    nowIso: '2026-12-19T06:00:00Z',
  });
  assert.equal(inRes.ok, true);
  if (!inRes.ok) return;
  state = inRes.state;

  const expiredCheck = canSellProduct(sampleProduct, 1, state.entries[sampleProduct.id], '2026-12-26');
  assert.equal(expiredCheck.allowed, false);
  assert.equal(expiredCheck.reason, 'expired');

  // Fresh batch check for insufficient stock
  const freshState = applyStockMovement(createEmptyInventoryLedgerState(), {
    product: sampleProduct,
    type: 'inward',
    qty: 2,
    batchCode: 'FRESH-LOT',
    expiryDate: '2026-12-30',
    requiresExpiry: true,
    actorEmail: 'admin@test.com',
    note: 'Fresh batch',
  });
  assert.equal(freshState.ok, true);
  if (!freshState.ok) return;
  assert.equal(canSellProduct(sampleProduct, 2, freshState.state.entries[sampleProduct.id], '2026-12-26').allowed, true);
  assert.equal(canSellProduct(sampleProduct, 3, freshState.state.entries[sampleProduct.id], '2026-12-26').reason, 'insufficient_stock');
});

test('idempotent order deduction and cancelled-order restoration prevent double counting', () => {
  const init = applyStockMovement(createEmptyInventoryLedgerState(), {
    product: sampleProduct,
    type: 'opening',
    qty: 10,
    actorEmail: 'admin@test.com',
    note: 'Opening',
  });
  assert.equal(init.ok, true);
  if (!init.ok) return;

  const order = {
    id: 'ord-test-1',
    orderNumber: 'KDB-20261226-1001',
    items: [{ productId: sampleProduct.id, sku: sampleProduct.sku, qty: 3 }],
  };

  const d1 = deductStockForOrderIdempotent(init.state, order, [sampleProduct], 'admin@test.com');
  assert.equal(d1.ok, true);
  if (!d1.ok) return;
  assert.equal(d1.skipped, false);
  assert.equal(d1.state.entries[sampleProduct.id].currentStock, 7);

  // Duplicate deduction ignored
  const d2 = deductStockForOrderIdempotent(d1.state, order, [sampleProduct], 'admin@test.com');
  assert.equal(d2.ok, true);
  if (!d2.ok) return;
  assert.equal(d2.skipped, true);
  assert.equal(d2.state.entries[sampleProduct.id].currentStock, 7);

  // Restore once
  const r1 = restoreStockForCancelledOrderIdempotent(d2.state, order, [sampleProduct], 'admin@test.com');
  assert.equal(r1.skipped, false);
  assert.equal(r1.state.entries[sampleProduct.id].currentStock, 10);

  // Duplicate restoration ignored
  const r2 = restoreStockForCancelledOrderIdempotent(r1.state, order, [sampleProduct], 'admin@test.com');
  assert.equal(r2.skipped, true);
  assert.equal(r2.state.entries[sampleProduct.id].currentStock, 10);
});
