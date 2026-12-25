import {
  AppDataState,
  CartItem,
  DeliveryStatus,
  ExpenseRecord,
  KhataCustomer,
  PosBill,
  PosBillItem,
  Product,
  StockState,
} from '../types';

export function getStockStatus(stock: number, lowThreshold: number): StockState {
  if (stock <= 0) return 'out';
  if (stock <= lowThreshold) return 'low';
  return 'in';
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateCartTotals(
  cart: CartItem[],
  products: Product[]
): { subtotal: number; itemCount: number; detailed: { product: Product; qty: number; lineTotal: number }[] } {
  const detailed: { product: Product; qty: number; lineTotal: number }[] = [];
  let subtotal = 0;
  let itemCount = 0;
  for (const entry of cart) {
    const product = products.find((p) => p.id === entry.productId);
    if (!product || entry.qty <= 0) continue;
    const lineTotal = product.price * entry.qty;
    subtotal += lineTotal;
    itemCount += entry.qty;
    detailed.push({ product, qty: entry.qty, lineTotal });
  }
  return { subtotal, itemCount, detailed };
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m || m < 1 || m > 12) return 31;
  return new Date(y, m, 0).getDate();
}

export function calculateMonthKhata(
  customer: KhataCustomer,
  monthKey: string
): {
  totalLiters: number;
  daysDelivered: number;
  daysDouble: number;
  daysAbsent: number;
  totalAmount: number;
} {
  const monthData = customer.calendar[monthKey] ?? {};
  let totalLiters = 0;
  let daysDelivered = 0;
  let daysDouble = 0;
  let daysAbsent = 0;

  for (const raw of Object.values(monthData)) {
    const status: DeliveryStatus = raw === 2 ? 2 : raw === 1 ? 1 : 0;
    if (status === 0) {
      daysAbsent += 1;
    } else if (status === 1) {
      daysDelivered += 1;
      totalLiters += 1;
    } else if (status === 2) {
      daysDouble += 1;
      totalLiters += 2;
    }
  }
  return {
    totalLiters,
    daysDelivered,
    daysDouble,
    daysAbsent,
    totalAmount: Math.round(totalLiters * customer.ratePerLiter),
  };
}

export function cycleDeliveryStatus(current: DeliveryStatus | undefined): DeliveryStatus {
  if (current === undefined || current === 0) return 1;
  if (current === 1) return 2;
  return 0;
}

export function deductStockFromBill(products: Product[], billItems: PosBillItem[]): Product[] {
  const qtyById = new Map<string, number>();
  for (const item of billItems) {
    qtyById.set(item.productId, (qtyById.get(item.productId) ?? 0) + item.qty);
  }
  return products.map((product) => {
    const used = qtyById.get(product.id);
    if (!used) return product;
    return { ...product, stock: Math.max(0, product.stock - used) };
  });
}

export function validateSplitPayment(
  total: number,
  cashAmount: number,
  upiAmount: number
): { valid: boolean; reason?: string } {
  if (total < 0 || cashAmount < 0 || upiAmount < 0) {
    return { valid: false, reason: 'Amounts cannot be negative' };
  }
  if (Math.abs(cashAmount + upiAmount - total) > 0.01) {
    return { valid: false, reason: 'Cash + UPI must equal the bill total' };
  }
  return { valid: true };
}

export interface ZReportSummary {
  dateKey: string;
  totalBills: number;
  cashTotal: number;
  upiTotal: number;
  splitTotal: number;
  splitCashPart: number;
  splitUpiPart: number;
  totalSales: number;
  totalExpenses: number;
  netProfit: number;
  lowStockItems: Product[];
  outOfStockItems: Product[];
  topSellingProducts: { productId: string; nameHi: string; nameEn: string; qty: number; revenue: number }[];
}

export function computeZReport(
  bills: PosBill[],
  expenses: ExpenseRecord[],
  products: Product[],
  dateKey: string
): ZReportSummary {
  const dayBills = bills.filter((b) => b.dateKey === dateKey);
  const dayExpenses = expenses.filter((e) => e.dateKey === dateKey);

  let cashTotal = 0;
  let upiTotal = 0;
  let splitTotal = 0;
  let splitCashPart = 0;
  let splitUpiPart = 0;
  let totalSales = 0;

  const productAgg = new Map<string, { productId: string; nameHi: string; nameEn: string; qty: number; revenue: number }>();

  for (const bill of dayBills) {
    totalSales += bill.total;
    if (bill.paymentMode === 'cash') {
      cashTotal += bill.total;
    } else if (bill.paymentMode === 'upi') {
      upiTotal += bill.total;
    } else {
      splitTotal += bill.total;
      splitCashPart += bill.cashAmount;
      splitUpiPart += bill.upiAmount;
    }
    for (const item of bill.items) {
      const existing = productAgg.get(item.productId) ?? {
        productId: item.productId,
        nameHi: item.nameHi,
        nameEn: item.nameEn,
        qty: 0,
        revenue: 0,
      };
      existing.qty += item.qty;
      existing.revenue += item.unitPrice * item.qty;
      productAgg.set(item.productId, existing);
    }
  }

  const totalExpenses = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
  const lowStockItems = products.filter((p) => getStockStatus(p.stock, p.lowStockThreshold) === 'low');
  const outOfStockItems = products.filter((p) => getStockStatus(p.stock, p.lowStockThreshold) === 'out');
  const topSellingProducts = Array.from(productAgg.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    dateKey,
    totalBills: dayBills.length,
    cashTotal,
    upiTotal,
    splitTotal,
    splitCashPart,
    splitUpiPart,
    totalSales,
    totalExpenses,
    netProfit: totalSales - totalExpenses,
    lowStockItems,
    outOfStockItems,
    topSellingProducts,
  };
}

export function matchVoiceQuery(transcript: string, products: Product[]): Product[] {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return [];
  const scored: { product: Product; score: number }[] = [];
  for (const p of products) {
    let score = 0;
    if (p.sku.toLowerCase() === normalized) score += 100;
    if (p.nameEn.toLowerCase().includes(normalized)) score += 60;
    if (p.nameHi.toLowerCase().includes(normalized)) score += 60;
    for (const kw of p.voiceKeywords) {
      const k = kw.toLowerCase();
      if (normalized === k) score += 80;
      else if (normalized.includes(k) || k.includes(normalized)) score += 35;
    }
    if (score > 0) scored.push({ product: p, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.product);
}

export interface IntegrityIssue {
  level: 'warn' | 'error';
  message: string;
}

export function checkDataIntegrity(state: AppDataState): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];
  const skuSet = new Set<string>();
  for (const p of state.products) {
    const key = p.sku.trim().toUpperCase();
    if (!key) issues.push({ level: 'error', message: `Missing SKU for ${p.nameEn}` });
    else if (skuSet.has(key)) issues.push({ level: 'error', message: `Duplicate SKU detected: ${key}` });
    skuSet.add(key);
    if (p.price <= 0) issues.push({ level: 'error', message: `Invalid price on ${p.nameEn}` });
    if (p.stock < 0) issues.push({ level: 'error', message: `Negative stock on ${p.nameEn}` });
  }

  const phoneSet = new Set<string>();
  for (const c of state.khataCustomers) {
    const ph = c.phone.replace(/\D/g, '');
    if (ph.length < 10) issues.push({ level: 'warn', message: `Short phone number for Khata customer: ${c.name}` });
    else if (phoneSet.has(ph)) issues.push({ level: 'warn', message: `Duplicate Khata phone number: ${ph} (${c.name})` });
    phoneSet.add(ph);
  }

  const billNos = new Set<string>();
  for (const b of state.posBills) {
    if (billNos.has(b.billNo)) issues.push({ level: 'error', message: `Duplicate bill number: ${b.billNo}` });
    billNos.add(b.billNo);
  }

  return issues;
}

export function buildWhatsAppUrl(phoneWithCountry: string, message: string): string {
  const cleanPhone = phoneWithCountry.replace(/\D/g, '');
  const full = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function buildUpiUri(upiId: string, payeeName: string, amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim(),
    am: amount > 0 ? amount.toFixed(2) : '',
    cu: 'INR',
    tn: note.trim(),
  });
  if (amount <= 0) params.delete('am');
  return `upi://pay?${params.toString()}`;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export type ExpiryState = 'expired' | 'soon' | 'ok' | 'none';

export function getExpiryStatus(
  expiryDate: string | undefined,
  todayKey = getTodayDateKey(),
  warnDays = 3
): { state: ExpiryState; daysLeft: number } {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
    return { state: 'none', daysLeft: 999 };
  }
  const [ty, tm, td] = todayKey.split('-').map(Number);
  const [ey, em, ed] = expiryDate.split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const expUtc = Date.UTC(ey, em - 1, ed);
  const daysLeft = Math.round((expUtc - todayUtc) / 86400000);
  if (daysLeft < 0) return { state: 'expired', daysLeft };
  if (daysLeft <= warnDays) return { state: 'soon', daysLeft };
  return { state: 'ok', daysLeft };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function calculateLoyaltyPointsEarned(billTotal: number): number {
  if (!Number.isFinite(billTotal) || billTotal < 100) return 0;
  return Math.floor(billTotal / 100);
}

export function copyMonthPattern(
  sourceMonth: Record<string, DeliveryStatus> | undefined,
  targetMonthKey: string
): Record<string, DeliveryStatus> {
  if (!sourceMonth) return {};
  const maxDays = getDaysInMonth(targetMonthKey);
  const result: Record<string, DeliveryStatus> = {};
  for (let d = 1; d <= maxDays; d++) {
    const val = sourceMonth[String(d)];
    if (val === 0 || val === 1 || val === 2) {
      result[String(d)] = val;
    }
  }
  return result;
}

