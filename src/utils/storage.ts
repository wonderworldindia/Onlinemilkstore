import { AppDataState } from '../types';
import { createInitialSeedState } from '../data/store';

const STORAGE_KEY = 'kdb_v5_pro_state';
const IDB_NAME = 'KamalDoodhBhandarDB';
const IDB_STORE = 'state';
const IDB_KEY = 'primary';

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadAppState(): Promise<AppDataState> {
  // 1. Try IndexedDB first for high capacity & offline durability
  const db = await openIdb();
  if (db) {
    try {
      const data = await new Promise<AppDataState | null>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve((req.result as AppDataState) ?? null);
        req.onerror = () => resolve(null);
      });
      if (data && Array.isArray(data.products) && data.products.length > 0) {
        return data;
      }
    } catch {
      // Fallback to localStorage below
    }
  }

  // 2. Fallback to localStorage mirror
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDataState;
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed localStorage
  }

  const seed = createInitialSeedState();
  await saveAppState(seed);
  return seed;
}

export async function saveAppState(state: AppDataState): Promise<{ idbOk: boolean; lsOk: boolean }> {
  let lsOk = false;
  let idbOk = false;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    lsOk = true;
  } catch {
    lsOk = false;
  }

  const db = await openIdb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const req = tx.objectStore(IDB_STORE).put(state, IDB_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      idbOk = true;
    } catch {
      idbOk = false;
    }
  }

  return { idbOk, lsOk };
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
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

export function exportStateAsJson(state: AppDataState): void {
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(
    JSON.stringify(state, null, 2),
    `kamal-doodh-bhandar-backup-${stamp}.json`,
    'application/json'
  );
}

export function exportSalesAsCsv(state: AppDataState): void {
  const header = ['Bill No', 'Date', 'Customer', 'Payment Mode', 'Cash', 'UPI', 'Subtotal', 'Discount', 'Total'];
  const rows = state.posBills.map((b) => [
    b.billNo,
    b.dateKey,
    `"${b.customerName.replace(/"/g, '""')}"`,
    b.paymentMode,
    b.cashAmount.toFixed(2),
    b.upiAmount.toFixed(2),
    b.subtotal.toFixed(2),
    b.discount.toFixed(2),
    b.total.toFixed(2),
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(csv, `kamal-sales-${stamp}.csv`, 'text/csv;charset=utf-8;');
}

export function exportProductsAsCsv(state: AppDataState): void {
  const header = ['SKU', 'Name (EN)', 'Name (HI)', 'Category', 'Price', 'Stock', 'Batch', 'Expiry'];
  const rows = state.products.map((p) => [
    p.sku,
    `"${p.nameEn.replace(/"/g, '""')}"`,
    `"${p.nameHi.replace(/"/g, '""')}"`,
    p.category,
    p.price,
    p.stock,
    p.batchCode,
    p.expiryDate,
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(csv, `kamal-inventory-${stamp}.csv`, 'text/csv;charset=utf-8;');
}

export function validateImportedBackup(raw: unknown): { ok: true; state: AppDataState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Partial<AppDataState>;
  if (!Array.isArray(obj.products) || !Array.isArray(obj.khataCustomers) || !Array.isArray(obj.posBills)) {
    return { ok: false, error: 'Missing required collections (products, khataCustomers, or posBills).' };
  }
  if (obj.products.length === 0) {
    return { ok: false, error: 'Backup contains zero products.' };
  }
  const seed = createInitialSeedState();
  return {
    ok: true,
    state: {
      version: obj.version || '5.0.0',
      products: obj.products,
      orders: Array.isArray(obj.orders) ? obj.orders : [],
      khataCustomers: obj.khataCustomers,
      posBills: obj.posBills,
      expenses: Array.isArray(obj.expenses) ? obj.expenses : [],
      loyaltyMembers: Array.isArray(obj.loyaltyMembers) ? obj.loyaltyMembers : [],
      staff: Array.isArray(obj.staff) ? obj.staff : [],
      settings: obj.settings ? { ...seed.settings, ...obj.settings } : seed.settings,
    },
  };
}
