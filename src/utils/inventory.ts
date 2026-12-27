import { DairyProduct } from '../types/dairy';

export type ExpiryStatus =
  | 'expired'
  | 'expiring_soon'
  | 'fresh'
  | 'not_required'
  | 'verification_required';

export type StockMovementType =
  | 'opening'
  | 'inward'
  | 'outward'
  | 'order_deduction'
  | 'order_restore'
  | 'adjustment';

export interface InventoryBatch {
  id: string;
  batchCode: string;
  qty: number;
  receivedDate: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD (only when verified)
  note?: string;
}

export interface ProductInventoryLedger {
  productId: string;
  sku: string;
  openingStock: number | null; // null => VERIFICATION_REQUIRED
  currentStock: number | null; // null => VERIFICATION_REQUIRED
  stockInward: number;
  stockOutward: number;
  lowStockThreshold: number;
  requiresExpiry: boolean | null; // null => VERIFICATION_REQUIRED
  batches: InventoryBatch[];
  updatedAt: string;
}

export interface StockMovementEntry {
  id: string;
  productId: string;
  sku: string;
  type: StockMovementType;
  qtyChange: number; // positive for inward/restore, negative for outward/deduction
  previousStock: number | null;
  newStock: number;
  referenceId?: string; // orderId / batchId
  actorEmail: string;
  note: string;
  createdAt: string;
}

export interface InventoryLedgerState {
  version: '2.0';
  entries: Record<string, ProductInventoryLedger>;
  movements: StockMovementEntry[];
  processedOrderIds: string[]; // idempotency guard for order deductions
  restoredOrderIds: string[]; // idempotency guard for cancelled order restorations
}

export function createEmptyInventoryLedgerState(): InventoryLedgerState {
  return {
    version: '2.0',
    entries: {},
    movements: [],
    processedOrderIds: [],
    restoredOrderIds: [],
  };
}

/**
 * Validates and normalizes an ISO calendar date (YYYY-MM-DD) without inventing dates.
 */
export function normalizeIsoDate(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return trimmed;
}

export function getTodayIsoDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function daysUntilExpiry(expiryDate: string, todayIso = getTodayIsoDate()): number | null {
  const exp = normalizeIsoDate(expiryDate);
  const today = normalizeIsoDate(todayIso);
  if (!exp || !today) return null;
  const expMs = Date.parse(`${exp}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  return Math.round((expMs - todayMs) / 86400000);
}

/**
 * Returns the earliest verified expiry date across batches that still have positive qty.
 */
export function getEarliestActiveExpiry(ledger?: ProductInventoryLedger): string | null {
  if (!ledger || ledger.requiresExpiry === false) return null;
  const dates = ledger.batches
    .filter((b) => b.qty > 0)
    .map((b) => normalizeIsoDate(b.expiryDate))
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates.length > 0 ? dates[0] : null;
}

export function classifyExpiryStatus(
  ledger?: ProductInventoryLedger,
  todayIso = getTodayIsoDate(),
  soonThresholdDays = 2
): { status: ExpiryStatus; earliestDate: string | null; daysLeft: number | null } {
  if (!ledger) {
    return { status: 'verification_required', earliestDate: null, daysLeft: null };
  }
  if (ledger.requiresExpiry === false) {
    return { status: 'not_required', earliestDate: null, daysLeft: null };
  }
  if (ledger.requiresExpiry === null) {
    const earliestIfAny = getEarliestActiveExpiry(ledger);
    if (!earliestIfAny) {
      return { status: 'verification_required', earliestDate: null, daysLeft: null };
    }
    const diff = daysUntilExpiry(earliestIfAny, todayIso);
    if (diff === null) {
      return { status: 'verification_required', earliestDate: null, daysLeft: null };
    }
    if (diff < 0) return { status: 'expired', earliestDate: earliestIfAny, daysLeft: diff };
    if (diff <= soonThresholdDays) {
      return { status: 'expiring_soon', earliestDate: earliestIfAny, daysLeft: diff };
    }
    return { status: 'fresh', earliestDate: earliestIfAny, daysLeft: diff };
  }

  const earliest = getEarliestActiveExpiry(ledger);
  if (!earliest) {
    return { status: 'verification_required', earliestDate: null, daysLeft: null };
  }
  const diff = daysUntilExpiry(earliest, todayIso);
  if (diff === null) {
    return { status: 'verification_required', earliestDate: null, daysLeft: null };
  }
  if (diff < 0) return { status: 'expired', earliestDate: earliest, daysLeft: diff };
  if (diff <= soonThresholdDays) {
    return { status: 'expiring_soon', earliestDate: earliest, daysLeft: diff };
  }
  return { status: 'fresh', earliestDate: earliest, daysLeft: diff };
}

/**
 * Prevents expired products, out-of-stock products, or zero-tracked-stock products from being sold.
 * Products with unverified stock (null) still follow product.inStock flag until verified by owner.
 */
export function canSellProduct(
  product: DairyProduct,
  requestedQty: number,
  ledger?: ProductInventoryLedger,
  todayIso = getTodayIsoDate()
): { allowed: boolean; reason?: 'out_of_stock' | 'expired' | 'insufficient_stock'; available?: number } {
  if (!product.inStock) {
    return { allowed: false, reason: 'out_of_stock', available: 0 };
  }
  const expiry = classifyExpiryStatus(ledger, todayIso);
  if (expiry.status === 'expired') {
    return { allowed: false, reason: 'expired', available: 0 };
  }
  const trackedStock =
    ledger && ledger.currentStock !== null
      ? ledger.currentStock
      : typeof product.stockQty === 'number'
        ? product.stockQty
        : null;
  if (trackedStock !== null) {
    if (trackedStock <= 0) {
      return { allowed: false, reason: 'out_of_stock', available: 0 };
    }
    if (requestedQty > trackedStock) {
      return { allowed: false, reason: 'insufficient_stock', available: trackedStock };
    }
  }
  return { allowed: true, available: trackedStock ?? undefined };
}

export function getOrInitLedgerEntry(
  state: InventoryLedgerState,
  product: Pick<DairyProduct, 'id' | 'sku' | 'lowStockThreshold'>,
  nowIso = new Date().toISOString()
): ProductInventoryLedger {
  const existing = state.entries[product.id];
  if (existing) return existing;
  return {
    productId: product.id,
    sku: product.sku,
    openingStock: null,
    currentStock: null,
    stockInward: 0,
    stockOutward: 0,
    lowStockThreshold: product.lowStockThreshold ?? 5,
    requiresExpiry: null,
    batches: [],
    updatedAt: nowIso,
  };
}

function makeMovementId(prefix = 'mov'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Applies a stock movement safely with non-negative stock enforcement.
 */
export function applyStockMovement(
  state: InventoryLedgerState,
  params: {
    product: Pick<DairyProduct, 'id' | 'sku' | 'lowStockThreshold'>;
    type: StockMovementType;
    qty: number;
    actorEmail: string;
    note: string;
    referenceId?: string;
    batchCode?: string;
    expiryDate?: string;
    requiresExpiry?: boolean | null;
    nowIso?: string;
  }
): { ok: true; state: InventoryLedgerState } | { ok: false; error: string } {
  const nowIso = params.nowIso || new Date().toISOString();
  const qty = Math.round(params.qty);
  if (!Number.isFinite(qty) || qty < 0) {
    return { ok: false, error: 'Quantity must be a valid non-negative number.' };
  }
  if (params.type !== 'opening' && params.type !== 'adjustment' && qty === 0) {
    return { ok: false, error: 'Movement quantity must be greater than 0.' };
  }

  let normalizedExpiry: string | undefined;
  if (params.expiryDate && params.expiryDate.trim()) {
    const valid = normalizeIsoDate(params.expiryDate);
    if (!valid) {
      return { ok: false, error: 'Expiry date must be a valid YYYY-MM-DD date.' };
    }
    normalizedExpiry = valid;
  }

  const prevEntry = getOrInitLedgerEntry(state, params.product, nowIso);
  const previousStock = prevEntry.currentStock;
  let newStock = previousStock ?? 0;
  let qtyChange = 0;
  let stockInward = prevEntry.stockInward;
  let stockOutward = prevEntry.stockOutward;
  let openingStock = prevEntry.openingStock;
  let batches = [...prevEntry.batches];

  switch (params.type) {
    case 'opening': {
      openingStock = qty;
      newStock = qty;
      qtyChange = qty - (previousStock ?? 0);
      break;
    }
    case 'inward': {
      if (openingStock === null && previousStock === null) {
        openingStock = 0;
      }
      newStock = (previousStock ?? 0) + qty;
      qtyChange = qty;
      stockInward += qty;
      if (params.batchCode?.trim() || normalizedExpiry) {
        batches.push({
          id: makeMovementId('bat'),
          batchCode: params.batchCode?.trim() || `LOT-${nowIso.slice(0, 10)}`,
          qty,
          receivedDate: nowIso.slice(0, 10),
          ...(normalizedExpiry ? { expiryDate: normalizedExpiry } : {}),
          note: params.note.trim() || undefined,
        });
      }
      break;
    }
    case 'order_restore': {
      newStock = (previousStock ?? 0) + qty;
      qtyChange = qty;
      stockInward += qty;
      break;
    }
    case 'outward':
    case 'order_deduction': {
      const base = previousStock ?? 0;
      if (base - qty < 0) {
        return {
          ok: false,
          error: `Insufficient stock for ${params.product.sku}: available ${base}, requested ${qty}.`,
        };
      }
      newStock = base - qty;
      qtyChange = -qty;
      stockOutward += qty;
      // Deduct from earliest-expiring batches first (FEFO) when batches exist
      let remain = qty;
      const sortedIdx = batches
        .map((b, i) => ({ i, exp: b.expiryDate || '9999-12-31' }))
        .sort((a, b) => a.exp.localeCompare(b.exp));
      for (const { i } of sortedIdx) {
        if (remain <= 0) break;
        const take = Math.min(batches[i].qty, remain);
        batches[i] = { ...batches[i], qty: batches[i].qty - take };
        remain -= take;
      }
      batches = batches.filter((b) => b.qty > 0);
      break;
    }
    case 'adjustment': {
      newStock = qty;
      qtyChange = qty - (previousStock ?? 0);
      break;
    }
  }

  const nextEntry: ProductInventoryLedger = {
    ...prevEntry,
    openingStock,
    currentStock: newStock,
    stockInward,
    stockOutward,
    requiresExpiry:
      params.requiresExpiry !== undefined ? params.requiresExpiry : prevEntry.requiresExpiry,
    batches,
    updatedAt: nowIso,
  };

  const movement: StockMovementEntry = {
    id: makeMovementId('mov'),
    productId: params.product.id,
    sku: params.product.sku,
    type: params.type,
    qtyChange,
    previousStock,
    newStock,
    ...(params.referenceId ? { referenceId: params.referenceId } : {}),
    actorEmail: params.actorEmail,
    note: params.note.trim() || params.type,
    createdAt: nowIso,
  };

  return {
    ok: true,
    state: {
      ...state,
      entries: { ...state.entries, [params.product.id]: nextEntry },
      movements: [movement, ...state.movements].slice(0, 500),
    },
  };
}

/**
 * Idempotently deducts stock for an order once. Duplicate order IDs are safely ignored.
 */
export function deductStockForOrderIdempotent(
  state: InventoryLedgerState,
  order: { id: string; orderNumber: string; items: { productId: string; sku: string; qty: number }[] },
  products: DairyProduct[],
  actorEmail: string,
  nowIso = new Date().toISOString()
): { ok: true; skipped: boolean; state: InventoryLedgerState } | { ok: false; error: string } {
  if (state.processedOrderIds.includes(order.id)) {
    return { ok: true, skipped: true, state };
  }
  let next = state;
  for (const item of order.items) {
    const product = products.find((p) => p.id === item.productId || p.sku === item.sku);
    if (!product) continue;
    const entry = next.entries[product.id];
    if (!entry || entry.currentStock === null) {
      // Do not invent stock numbers for unverified SKUs
      continue;
    }
    const res = applyStockMovement(next, {
      product,
      type: 'order_deduction',
      qty: item.qty,
      actorEmail,
      referenceId: order.id,
      note: `Order deduction (${order.orderNumber})`,
      nowIso,
    });
    if (!res.ok) return res;
    next = res.state;
  }
  return {
    ok: true,
    skipped: false,
    state: {
      ...next,
      processedOrderIds: [order.id, ...next.processedOrderIds].slice(0, 500),
    },
  };
}

/**
 * Idempotently restores stock for a cancelled order ONLY if it was previously deducted.
 */
export function restoreStockForCancelledOrderIdempotent(
  state: InventoryLedgerState,
  order: { id: string; orderNumber: string; items: { productId: string; sku: string; qty: number }[] },
  products: DairyProduct[],
  actorEmail: string,
  nowIso = new Date().toISOString()
): { ok: true; skipped: boolean; state: InventoryLedgerState } {
  if (!state.processedOrderIds.includes(order.id) || state.restoredOrderIds.includes(order.id)) {
    return { ok: true, skipped: true, state };
  }
  let next = state;
  for (const item of order.items) {
    const product = products.find((p) => p.id === item.productId || p.sku === item.sku);
    if (!product) continue;
    const entry = next.entries[product.id];
    if (!entry || entry.currentStock === null) continue;
    const res = applyStockMovement(next, {
      product,
      type: 'order_restore',
      qty: item.qty,
      actorEmail,
      referenceId: order.id,
      note: `Cancelled order stock restoration (${order.orderNumber})`,
      nowIso,
    });
    if (res.ok) next = res.state;
  }
  return {
    ok: true,
    skipped: false,
    state: {
      ...next,
      restoredOrderIds: [order.id, ...next.restoredOrderIds].slice(0, 500),
    },
  };
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildInventoryAuditCsv(
  products: DairyProduct[],
  state: InventoryLedgerState,
  todayIso = getTodayIsoDate()
): string {
  const header = [
    'SKU',
    'Product (EN)',
    'Opening Stock',
    'Inward',
    'Outward',
    'Current Stock',
    'Low Alert',
    'Active Batches',
    'Earliest Expiry',
    'Expiry Status',
  ];
  const rows = products.map((p) => {
    const entry = state.entries[p.id];
    const exp = classifyExpiryStatus(entry, todayIso);
    return [
      p.sku,
      p.nameEn,
      entry?.openingStock ?? 'VERIFICATION_REQUIRED',
      entry?.stockInward ?? 0,
      entry?.stockOutward ?? 0,
      entry?.currentStock ?? 'VERIFICATION_REQUIRED',
      entry?.lowStockThreshold ?? p.lowStockThreshold ?? 5,
      entry?.batches.length ?? 0,
      exp.earliestDate ?? (exp.status === 'not_required' ? 'N/A' : 'VERIFICATION_REQUIRED'),
      exp.status,
    ];
  });
  return [
    header.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');
}
