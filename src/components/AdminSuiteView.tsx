import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Database,
  Download,
  FileBarChart,
  FileDown,
  Lock,
  MessageCircle,
  Package,
  Plus,
  Printer,
  QrCode,
  Trash2,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import { STORE_INFO } from '../data/store';
import { ITEM_SVGS } from '../data/svgArt';
import { AppDataState, ExpenseRecord, Lang, LoyaltyMember, Product, ProductCategory, StaffMember, StoreSettings } from '../types';
import {
  buildWhatsAppUrl,
  checkDataIntegrity,
  computeZReport,
  formatINR,
  getExpiryStatus,
  getStockStatus,
  getTodayDateKey,
} from '../utils/business';
import { buildZReportPdf, saveOrSharePdf } from '../utils/pdf';
import {
  exportProductsAsCsv,
  exportSalesAsCsv,
  exportStateAsJson,
  validateImportedBackup,
} from '../utils/storage';
import { BarcodeSvg } from './BarcodeSvg';
import { QrCodeCanvas } from './QrCodeCanvas';

type AdminTab = 'stock' | 'zreport' | 'labels' | 'expenses' | 'loyalty' | 'staff' | 'backup';

interface AdminSuiteViewProps {
  lang: Lang;
  state: AppDataState;
  onUpdateProduct: (productId: string, patch: Partial<Product>) => void;
  onAddProduct: (product: Product) => { ok: boolean; error?: string };
  onAddExpense: (exp: Omit<ExpenseRecord, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
  onAddLoyalty: (m: Omit<LoyaltyMember, 'id'>) => void;
  onUpdateLoyaltyPoints: (id: string, delta: number) => void;
  onAddStaff: (s: Omit<StaffMember, 'id' | 'attendance'>) => void;
  onSetAttendance: (id: string, dateKey: string, status: 'present' | 'half' | 'absent') => void;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  onRestoreBackup: (next: AppDataState) => void;
  onLockNow: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const AdminSuiteView: React.FC<AdminSuiteViewProps> = ({
  lang,
  state,
  onUpdateProduct,
  onAddProduct,
  onAddExpense,
  onDeleteExpense,
  onAddLoyalty,
  onUpdateLoyaltyPoints,
  onAddStaff,
  onSetAttendance,
  onUpdateSettings,
  onRestoreBackup,
  onLockNow,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<AdminTab>('stock');
  const [reportDate, setReportDate] = useState(getTodayDateKey());
  const [showAddProd, setShowAddProd] = useState(false);
  const [prodSku, setProdSku] = useState('');
  const [prodNameHi, setProdNameHi] = useState('');
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('sweets');
  const [prodUnit, setProdUnit] = useState('1 Kg');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodExpiry, setProdExpiry] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [prodErr, setProdErr] = useState('');

  // Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState('Milk Procurement');
  const [expAmt, setExpAmt] = useState('');

  // Loyalty form
  const [loyName, setLoyName] = useState('');
  const [loyPhone, setLoyPhone] = useState('');

  // Staff form
  const [stfName, setStfName] = useState('');
  const [stfRole, setStfRole] = useState('');
  const [stfPhone, setStfPhone] = useState('');
  const [stfWage, setStfWage] = useState('450');

  // Settings form
  const [newPin, setNewPin] = useState('');
  const [upiInput, setUpiInput] = useState(state.settings.upiId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const zReport = useMemo(
    () => computeZReport(state.posBills, state.expenses, state.products, reportDate),
    [state.posBills, state.expenses, state.products, reportDate]
  );

  const integrityIssues = useMemo(() => checkDataIntegrity(state), [state]);
  const todayKey = getTodayDateKey();
  const expiringAlerts = useMemo(
    () =>
      state.products
        .map((p) => ({ product: p, exp: getExpiryStatus(p.expiryDate, todayKey, 3) }))
        .filter((item) => item.exp.state === 'expired' || item.exp.state === 'soon'),
    [state.products, todayKey]
  );

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setProdErr('');
    const sku = prodSku.trim().toUpperCase();
    const price = Number(prodPrice);
    const stock = Math.max(0, Number(prodStock) || 0);
    if (!sku || !prodNameEn.trim() || !price || price <= 0) {
      setProdErr(lang === 'hi' ? 'SKU, अंग्रेज़ी नाम और सही मूल्य आवश्यक है।' : 'SKU, English name, and valid price are required.');
      return;
    }
    const categorySvg =
      prodCategory === 'dairy'
        ? ITEM_SVGS.milk
        : prodCategory === 'ghee'
        ? ITEM_SVGS.ghee
        : prodCategory === 'drinks'
        ? ITEM_SVGS.lassi
        : ITEM_SVGS.barfi;
    const newProd: Product = {
      id: `prod-${Date.now()}`,
      sku,
      category: prodCategory,
      nameHi: prodNameHi.trim() || prodNameEn.trim(),
      nameEn: prodNameEn.trim(),
      descHi: `${prodNameHi.trim() || prodNameEn.trim()} — ताज़ा शुद्ध उत्पाद`,
      descEn: `Fresh ${prodNameEn.trim()} prepared daily at Kamal Doodh Bhandar.`,
      unitHi: prodUnit.trim() || '1 नग',
      unitEn: prodUnit.trim() || '1 unit',
      price,
      stock,
      lowStockThreshold: 5,
      batchCode: `B-${todayKey.replace(/-/g, '').slice(4)}`,
      expiryDate: prodExpiry,
      fallbackSvg: categorySvg,
      voiceKeywords: [prodNameEn.trim().toLowerCase(), prodNameHi.trim().toLowerCase(), sku.toLowerCase()].filter(Boolean),
    };
    const res = onAddProduct(newProd);
    if (!res.ok) {
      setProdErr(res.error || 'Could not add product.');
      return;
    }
    setProdSku('');
    setProdNameHi('');
    setProdNameEn('');
    setProdPrice('');
    setProdStock('10');
    setShowAddProd(false);
    onNotify(lang === 'hi' ? `${newProd.nameHi} कैटलॉग में जोड़ा गया` : `${newProd.nameEn} added to catalog`, 'success');
  };

  const tabs: { id: AdminTab; hi: string; en: string; icon: React.ReactNode }[] = [
    { id: 'stock', hi: 'स्टॉक व एक्सपायरी', en: 'Stock & Expiry', icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'zreport', hi: 'आज की Z-रिपोर्ट', en: 'Daily Z-Report', icon: <FileBarChart className="w-3.5 h-3.5" /> },
    { id: 'labels', hi: 'SKU QR लेबल', en: 'Barcode / QR Labels', icon: <QrCode className="w-3.5 h-3.5" /> },
    { id: 'expenses', hi: 'खर्च व लाभ-हानि', en: 'Expenses & P&L', icon: <Wallet className="w-3.5 h-3.5" /> },
    { id: 'loyalty', hi: 'लॉयल्टी क्लब', en: 'Loyalty Club', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'staff', hi: 'स्टाफ हाजिरी', en: 'Staff Attendance', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'backup', hi: 'बैकअप व सेटिंग', en: 'Backup & PIN', icon: <Database className="w-3.5 h-3.5" /> },
  ];

  const handleZReportPdf = async (share: boolean) => {
    const doc = buildZReportPdf(zReport);
    const res = await saveOrSharePdf(
      doc,
      `KDB-ZReport-${zReport.dateKey}.pdf`,
      `Daily Closing Z-Report (${zReport.dateKey})`,
      `Total Sales: Rs. ${zReport.totalSales} | Expenses: Rs. ${zReport.totalExpenses} | Net Profit: Rs. ${zReport.netProfit}`,
      share
    );
    onNotify(
      res === 'shared'
        ? lang === 'hi' ? 'Z-रिपोर्ट PDF शेयर के लिए तैयार' : 'Z-Report PDF ready to share'
        : lang === 'hi' ? 'Z-रिपोर्ट PDF डाउनलोड हो गई' : 'Z-Report PDF downloaded',
      'success'
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const checked = validateImportedBackup(parsed);
      if (!checked.ok) {
        onNotify(checked.error, 'error');
        return;
      }
      onRestoreBackup(checked.state);
      onNotify(lang === 'hi' ? 'बैकअप सफलतापूर्वक रिस्टोर हुआ!' : 'Backup restored successfully!', 'success');
    } catch {
      onNotify(lang === 'hi' ? 'अमान्य JSON फ़ाइल' : 'Invalid JSON backup file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--kdb-ink)]">
            {lang === 'hi' ? 'व्यापार सुइट व एडमिन पैनल' : 'Admin & Business Suite'}
          </h1>
          <p className="text-sm text-[var(--kdb-ink-muted)]">
            {lang === 'hi'
              ? 'लाइव स्टॉक, बैच/एक्सपायरी, Z-रिपोर्ट, बारकोड लेबल, खर्च, स्टाफ और डेटा बैकअप।'
              : 'Manage live stock & expiry, closing Z-Reports, SKU labels, expenses, loyalty, staff, and backups.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onLockNow}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface)] px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0"
        >
          <Lock className="w-3.5 h-3.5" />
          {lang === 'hi' ? 'पैनल लॉक करें' : 'Lock Suite'}
        </button>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-print">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
              subTab === t.id
                ? 'kdb-btn-primary'
                : 'bg-[var(--kdb-surface)] border border-[var(--kdb-border)] text-[var(--kdb-ink-muted)] hover:text-[var(--kdb-ink)]'
            }`}
          >
            {t.icon}
            {lang === 'hi' ? t.hi : t.en}
          </button>
        ))}
      </div>

      {/* 1. LIVE STOCK, BATCH & EXPIRY */}
      {subTab === 'stock' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {expiringAlerts.length > 0 ? (
              <div className="flex-1 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `${expiringAlerts.length} उत्पाद समाप्त या 3 दिन में एक्सपायर होने वाले हैं: `
                    : `${expiringAlerts.length} batch(es) expired or expiring within 3 days: `}
                  <strong>
                    {expiringAlerts
                      .slice(0, 3)
                      .map((x) => `${lang === 'hi' ? x.product.nameHi : x.product.nameEn} (${x.exp.state === 'expired' ? 'Expired' : `${x.exp.daysLeft}d`})`)
                      .join(', ')}
                  </strong>
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[var(--kdb-ok)] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                {lang === 'hi' ? 'सभी बैच ताज़ा हैं (कोई एक्सपायरी अलर्ट नहीं)।' : 'All product batches are fresh (no expiry alerts).'}
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowAddProd((v) => !v)}
              className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              {lang === 'hi' ? 'नया उत्पाद जोड़ें' : 'Add New Product'}
            </button>
          </div>

          {showAddProd && (
            <form onSubmit={handleCreateProduct} className="kdb-card rounded-2xl p-5 space-y-3">
              <div className="text-sm font-bold text-[var(--kdb-ink)]">
                {lang === 'hi' ? 'कैटलॉग में नया उत्पाद जोड़ें' : 'Add New Product to Catalog'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input value={prodSku} onChange={(e) => setProdSku(e.target.value)} placeholder="SKU (e.g. KDB-013) *" className="kdb-input rounded-xl px-3 py-2 text-xs font-mono-num" />
                <input value={prodNameEn} onChange={(e) => setProdNameEn(e.target.value)} placeholder="English Name *" className="kdb-input rounded-xl px-3 py-2 text-xs" />
                <input value={prodNameHi} onChange={(e) => setProdNameHi(e.target.value)} placeholder="हिन्दी नाम" className="kdb-input rounded-xl px-3 py-2 text-xs" />
                <select value={prodCategory} onChange={(e) => setProdCategory(e.target.value as ProductCategory)} className="kdb-input rounded-xl px-3 py-2 text-xs">
                  <option value="dairy">Dairy / दूध व पनीर</option>
                  <option value="ghee">Ghee / घी व मक्खन</option>
                  <option value="sweets">Sweets / मिठाई</option>
                  <option value="drinks">Drinks / लस्सी व पेय</option>
                </select>
                <input value={prodUnit} onChange={(e) => setProdUnit(e.target.value)} placeholder="Unit (e.g. 1 Kg)" className="kdb-input rounded-xl px-3 py-2 text-xs" />
                <input type="number" min="1" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} placeholder="Price (₹) *" className="kdb-input rounded-xl px-3 py-2 text-xs font-mono-num" />
                <input type="number" min="0" value={prodStock} onChange={(e) => setProdStock(e.target.value)} placeholder="Opening Stock" className="kdb-input rounded-xl px-3 py-2 text-xs font-mono-num" />
                <input type="date" value={prodExpiry} onChange={(e) => setProdExpiry(e.target.value)} aria-label="Expiry Date" className="kdb-input rounded-xl px-3 py-2 text-xs font-mono-num" />
              </div>
              {prodErr && <p className="text-xs font-semibold text-[var(--kdb-bad)]" role="alert">{prodErr}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddProd(false)} className="rounded-xl border border-[var(--kdb-border)] px-4 py-1.5 text-xs font-semibold cursor-pointer">
                  {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                </button>
                <button type="submit" className="kdb-btn-primary rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer">
                  {lang === 'hi' ? 'उत्पाद सेव करें' : 'Save Product'}
                </button>
              </div>
            </form>
          )}

          <div className="kdb-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--kdb-surface-alt)] text-xs text-[var(--kdb-ink-muted)] border-b border-[var(--kdb-border)]">
                  <tr>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">{lang === 'hi' ? 'उत्पाद' : 'Product'}</th>
                    <th className="py-3 px-4">{lang === 'hi' ? 'मूल्य (₹)' : 'Price (₹)'}</th>
                    <th className="py-3 px-4">{lang === 'hi' ? 'बैच' : 'Batch'}</th>
                    <th className="py-3 px-4">{lang === 'hi' ? 'एक्सपायरी' : 'Expiry'}</th>
                    <th className="py-3 px-4">{lang === 'hi' ? 'स्टॉक' : 'Stock'}</th>
                    <th className="py-3 px-4 text-right">{lang === 'hi' ? 'त्वरित रीस्टॉक' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--kdb-border)]">
                  {state.products.map((p) => {
                    const st = getStockStatus(p.stock, p.lowStockThreshold);
                    const exp = getExpiryStatus(p.expiryDate, todayKey, 3);
                    return (
                      <tr key={p.id} className="hover:bg-[var(--kdb-surface-alt)]/50">
                        <td className="py-3 px-4 font-mono-num text-xs text-[var(--kdb-ink-soft)]">{p.sku}</td>
                        <td className="py-3 px-4 font-semibold text-[var(--kdb-ink)]">
                          {lang === 'hi' ? p.nameHi : p.nameEn}
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min="1"
                            value={p.price}
                            onChange={(e) => onUpdateProduct(p.id, { price: Math.max(1, Number(e.target.value) || 1) })}
                            className="kdb-input w-20 rounded-lg px-2 py-1 text-xs font-mono-num"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            value={p.batchCode}
                            onChange={(e) => onUpdateProduct(p.id, { batchCode: e.target.value })}
                            className="kdb-input w-24 rounded-lg px-2 py-1 text-xs font-mono-num"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col gap-0.5">
                            <input
                              type="date"
                              value={p.expiryDate}
                              onChange={(e) => onUpdateProduct(p.id, { expiryDate: e.target.value })}
                              className="kdb-input rounded-lg px-2 py-1 text-xs font-mono-num"
                            />
                            {exp.state === 'expired' && (
                              <span className="text-[10px] font-bold text-[var(--kdb-bad)]">
                                {lang === 'hi' ? `एक्सपायर (${Math.abs(exp.daysLeft)} दिन पहले)` : `Expired (${Math.abs(exp.daysLeft)}d ago)`}
                              </span>
                            )}
                            {exp.state === 'soon' && (
                              <span className="text-[10px] font-bold text-[var(--kdb-warn)]">
                                {exp.daysLeft === 0
                                  ? lang === 'hi' ? 'आज एक्सपायर' : 'Expires today'
                                  : lang === 'hi' ? `${exp.daysLeft} दिन शेष` : `${exp.daysLeft}d left`}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num font-bold w-8">{p.stock}</span>
                            <span
                              className={`text-[11px] font-semibold ${
                                st === 'out' ? 'text-[var(--kdb-bad)]' : st === 'low' ? 'text-[var(--kdb-warn)]' : 'text-[var(--kdb-ok)]'
                              }`}
                            >
                              {st === 'out' ? 'Out' : st === 'low' ? 'Low' : 'OK'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateProduct(p.id, { stock: p.stock + 10 });
                              onNotify(
                                lang === 'hi' ? `${p.nameHi} में +10 स्टॉक जोड़ा गया` : `Restocked +10 ${p.nameEn}`,
                                'success'
                              );
                            }}
                            className="kdb-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            Restock +10
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. DAILY CLOSING Z-REPORT */}
      {subTab === 'zreport' && (
        <div className="space-y-5 print-area">
          <div className="kdb-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-[var(--kdb-ink-muted)]">
                {lang === 'hi' ? 'रिपोर्ट तिथि:' : 'Report Date:'}
              </label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="kdb-input rounded-xl px-3 py-1.5 text-sm font-mono-num"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'प्रिंट (A4/थर्मल)' : 'Print Report'}
              </button>
              <button
                type="button"
                onClick={() => handleZReportPdf(false)}
                className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'PDF डाउनलोड' : 'Download PDF'}
              </button>
              <a
                href={buildWhatsAppUrl(
                  STORE_INFO.whatsappPrimary,
                  `Daily Closing Z-Report — ${STORE_INFO.nameEn} (${zReport.dateKey})\nBills: ${zReport.totalBills}\nCash: ${formatINR(zReport.cashTotal)}\nUPI: ${formatINR(zReport.upiTotal)}\nSplit: ${formatINR(zReport.splitTotal)} (Cash ${formatINR(zReport.splitCashPart)} / UPI ${formatINR(zReport.splitUpiPart)})\nGross Sales: ${formatINR(zReport.totalSales)}\nExpenses: ${formatINR(zReport.totalExpenses)}\nNet Profit: ${formatINR(zReport.netProfit)}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="kdb-btn-wa inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: lang === 'hi' ? 'कुल बिक्री' : 'Gross Sales', val: formatINR(zReport.totalSales), sub: `${zReport.totalBills} bills` },
              { label: lang === 'hi' ? 'नकद (Cash)' : 'Cash Total', val: formatINR(zReport.cashTotal + zReport.splitCashPart), sub: `Direct ${formatINR(zReport.cashTotal)}` },
              { label: 'UPI Total', val: formatINR(zReport.upiTotal + zReport.splitUpiPart), sub: `Direct ${formatINR(zReport.upiTotal)}` },
              { label: lang === 'hi' ? 'शुद्ध लाभ (Net Profit)' : 'Net Profit', val: formatINR(zReport.netProfit), sub: `Exp: ${formatINR(zReport.totalExpenses)}` },
            ].map((card) => (
              <div key={card.label} className="kdb-card rounded-2xl p-4">
                <div className="text-xs text-[var(--kdb-ink-muted)]">{card.label}</div>
                <div className="mt-1 text-2xl font-bold font-mono-num text-[var(--kdb-ink)]">{card.val}</div>
                <div className="mt-0.5 text-[11px] font-mono-num text-[var(--kdb-ink-soft)]">{card.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="kdb-card rounded-2xl p-5">
              <h3 className="text-base font-bold font-display mb-3">
                {lang === 'hi' ? 'सर्वाधिक बिकने वाले उत्पाद' : 'Top-Selling Products'}
              </h3>
              {zReport.topSellingProducts.length === 0 ? (
                <p className="text-xs text-[var(--kdb-ink-muted)]">
                  {lang === 'hi' ? 'इस तिथि के लिए कोई बिल नहीं है।' : 'No sales recorded for this date.'}
                </p>
              ) : (
                <ul className="divide-y divide-[var(--kdb-border)] text-sm">
                  {zReport.topSellingProducts.map((p) => (
                    <li key={p.productId} className="py-2 flex items-center justify-between">
                      <span>{lang === 'hi' ? p.nameHi : p.nameEn} ({p.qty})</span>
                      <span className="font-mono-num font-bold">{formatINR(p.revenue)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="kdb-card rounded-2xl p-5">
              <h3 className="text-base font-bold font-display mb-3">
                {lang === 'hi' ? 'कम व समाप्त स्टॉक अलर्ट' : 'Low & Out-of-Stock Items'}
              </h3>
              {zReport.lowStockItems.length + zReport.outOfStockItems.length === 0 ? (
                <p className="text-xs text-[var(--kdb-ok)] font-semibold">
                  {lang === 'hi' ? 'सभी उत्पाद पर्याप्त स्टॉक में हैं।' : 'All items are well stocked.'}
                </p>
              ) : (
                <ul className="divide-y divide-[var(--kdb-border)] text-sm">
                  {[...zReport.outOfStockItems, ...zReport.lowStockItems].map((p) => (
                    <li key={p.id} className="py-2 flex items-center justify-between">
                      <span>{lang === 'hi' ? p.nameHi : p.nameEn}</span>
                      <span className={`font-mono-num font-bold ${p.stock === 0 ? 'text-[var(--kdb-bad)]' : 'text-[var(--kdb-warn)]'}`}>
                        {p.stock} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {expiringAlerts.length > 0 && (
            <div className="kdb-card rounded-2xl p-5">
              <h3 className="text-base font-bold font-display mb-3">
                {lang === 'hi' ? 'बैच एक्सपायरी अलर्ट (3 दिन के भीतर)' : 'Batch Expiry Alerts (Within 3 Days)'}
              </h3>
              <ul className="divide-y divide-[var(--kdb-border)] text-sm">
                {expiringAlerts.map(({ product, exp }) => (
                  <li key={product.id} className="py-2 flex items-center justify-between">
                    <span>
                      {lang === 'hi' ? product.nameHi : product.nameEn}
                      <span className="ml-2 text-xs font-mono-num text-[var(--kdb-ink-soft)]">({product.batchCode})</span>
                    </span>
                    <span className={`font-mono-num text-xs font-bold ${exp.state === 'expired' ? 'text-[var(--kdb-bad)]' : 'text-[var(--kdb-warn)]'}`}>
                      {product.expiryDate} · {exp.state === 'expired' ? 'Expired' : `${exp.daysLeft}d left`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 3. BARCODE / QR LABEL GENERATOR */}
      {subTab === 'labels' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between no-print">
            <p className="text-sm text-[var(--kdb-ink-muted)]">
              {lang === 'hi'
                ? 'रश ऑवर के दौरान तेज़ बिलिंग के लिए उत्पाद SKU QR व बारकोड स्टिकर प्रिंट करें।'
                : 'Print crisp SKU QR and barcode stickers for counter jars, crates, and sweet boxes.'}
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'लेबल शीट प्रिंट करें' : 'Print Label Sheet'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print-area">
            {state.products.map((p) => (
              <div key={p.id} className="bg-white text-slate-900 rounded-xl border border-dashed border-slate-400 p-4 flex flex-col items-center text-center gap-2">
                <div className="text-[10px] font-bold tracking-wide text-slate-600">{STORE_INFO.nameEn}</div>
                <div className="text-xs font-bold leading-snug">{p.nameEn}</div>
                <QrCodeCanvas value={`KDB:${p.sku}:${p.price}`} size={86} label={`QR ${p.sku}`} />
                <BarcodeSvg code={p.sku} height={28} />
                <div className="w-full flex items-center justify-between text-xs font-mono-num pt-1 border-t border-slate-200">
                  <span className="font-bold">{p.sku}</span>
                  <span className="font-bold text-slate-900">{formatINR(p.price)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. EXPENSES & P&L */}
      {subTab === 'expenses' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(expAmt);
              if (!expTitle.trim() || !amt || amt <= 0) return;
              onAddExpense({ dateKey: todayKey, category: expCat, title: expTitle.trim(), amount: amt });
              setExpTitle('');
              setExpAmt('');
              onNotify(lang === 'hi' ? 'खर्च दर्ज हो गया' : 'Expense recorded', 'success');
            }}
            className="kdb-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder={lang === 'hi' ? 'खर्च विवरण *' : 'Expense title *'}
              className="kdb-input rounded-xl px-3 py-2 text-sm sm:col-span-2"
            />
            <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="kdb-input rounded-xl px-3 py-2 text-sm">
              <option value="Milk Procurement">Milk Procurement</option>
              <option value="Packaging">Packaging</option>
              <option value="Fuel & Delivery">Fuel & Delivery</option>
              <option value="Staff Wages">Staff Wages</option>
              <option value="Utilities">Utilities</option>
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                value={expAmt}
                onChange={(e) => setExpAmt(e.target.value)}
                placeholder="₹"
                className="kdb-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
              />
              <button type="submit" className="kdb-btn-primary rounded-xl px-3 py-2 cursor-pointer shrink-0">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="kdb-card rounded-2xl divide-y divide-[var(--kdb-border)]">
            {state.expenses.length === 0 ? (
              <p className="p-6 text-sm text-[var(--kdb-ink-muted)] text-center">No expenses logged yet.</p>
            ) : (
              state.expenses.map((ex) => (
                <div key={ex.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--kdb-ink)]">{ex.title}</div>
                    <div className="text-xs text-[var(--kdb-ink-soft)] font-mono-num">
                      {ex.dateKey} · {ex.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-[var(--kdb-bad)]">-{formatINR(ex.amount)}</span>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(ex.id)}
                      className="p-1.5 rounded-lg text-[var(--kdb-bad)] hover:bg-[var(--kdb-bad-soft)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. LOYALTY CLUB */}
      {subTab === 'loyalty' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!loyName.trim() || loyPhone.replace(/\D/g, '').length < 10) return;
              onAddLoyalty({
                name: loyName.trim(),
                phone: loyPhone.replace(/\D/g, ''),
                points: 20,
                totalSpent: 0,
                joinedAt: todayKey,
              });
              setLoyName('');
              setLoyPhone('');
              onNotify(lang === 'hi' ? 'सदस्य लॉयल्टी क्लब में जुड़ा (+20 बोनस पॉइंट)' : 'Member enrolled (+20 bonus pts)', 'success');
            }}
            className="kdb-card rounded-2xl p-5 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={loyName}
              onChange={(e) => setLoyName(e.target.value)}
              placeholder={lang === 'hi' ? 'सदस्य का नाम' : 'Member name'}
              className="kdb-input flex-1 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="tel"
              value={loyPhone}
              onChange={(e) => setLoyPhone(e.target.value)}
              placeholder={lang === 'hi' ? 'मोबाइल नंबर' : 'Phone number'}
              className="kdb-input flex-1 rounded-xl px-3 py-2 text-sm font-mono-num"
            />
            <button type="submit" className="kdb-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
              {lang === 'hi' ? '+ सदस्य जोड़ें' : '+ Enroll Member'}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.loyaltyMembers.map((m) => (
              <div key={m.id} className="kdb-card rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-[var(--kdb-ink)]">{m.name}</div>
                    <div className="text-xs font-mono-num text-[var(--kdb-ink-soft)]">{m.phone}</div>
                  </div>
                  <span className="font-mono-num font-bold text-lg text-[var(--kdb-accent-ink)]">{m.points} pts</span>
                </div>
                <div className="text-xs text-[var(--kdb-ink-muted)] font-mono-num">
                  Spent: {formatINR(m.totalSpent)} · Joined {m.joinedAt}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateLoyaltyPoints(m.id, 10)}
                    className="kdb-btn-primary flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    +10 pts
                  </button>
                  <button
                    type="button"
                    disabled={m.points < 50}
                    onClick={() => onUpdateLoyaltyPoints(m.id, -50)}
                    className="flex-1 rounded-lg border border-[var(--kdb-border)] py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Redeem 50
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. STAFF ATTENDANCE */}
      {subTab === 'staff' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!stfName.trim()) return;
              onAddStaff({
                name: stfName.trim(),
                role: stfRole.trim() || 'Dairy Staff',
                phone: stfPhone.replace(/\D/g, ''),
                dailyWage: Math.max(100, Number(stfWage) || 450),
              });
              setStfName('');
              setStfRole('');
              setStfPhone('');
              onNotify(lang === 'hi' ? 'स्टाफ सदस्य जोड़ा गया' : 'Staff member added', 'success');
            }}
            className="kdb-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <input value={stfName} onChange={(e) => setStfName(e.target.value)} placeholder={lang === 'hi' ? 'नाम' : 'Name'} className="kdb-input rounded-xl px-3 py-2 text-sm" />
            <input value={stfRole} onChange={(e) => setStfRole(e.target.value)} placeholder={lang === 'hi' ? 'कार्य' : 'Role'} className="kdb-input rounded-xl px-3 py-2 text-sm" />
            <input value={stfPhone} onChange={(e) => setStfPhone(e.target.value)} placeholder={lang === 'hi' ? 'फोन' : 'Phone'} className="kdb-input rounded-xl px-3 py-2 text-sm font-mono-num" />
            <input type="number" value={stfWage} onChange={(e) => setStfWage(e.target.value)} placeholder="Daily ₹" className="kdb-input rounded-xl px-3 py-2 text-sm font-mono-num" />
            <button type="submit" className="kdb-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">+ Add Staff</button>
          </form>

          <div className="space-y-3">
            {state.staff.map((stf) => {
              const status = stf.attendance[todayKey] ?? 'present';
              return (
                <div key={stf.id} className="kdb-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[var(--kdb-ink)]">{stf.name}</div>
                    <div className="text-xs text-[var(--kdb-ink-muted)] font-mono-num">
                      {stf.role} · {stf.phone} · {formatINR(stf.dailyWage)}/day
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['present', 'half', 'absent'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onSetAttendance(stf.id, todayKey, opt)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                          status === opt
                            ? opt === 'present'
                              ? 'bg-[var(--kdb-ok)] text-white'
                              : opt === 'half'
                              ? 'bg-amber-600 text-white'
                              : 'bg-[var(--kdb-bad)] text-white'
                            : 'bg-[var(--kdb-surface-alt)] text-[var(--kdb-ink-muted)] border border-[var(--kdb-border)]'
                        }`}
                      >
                        {opt === 'present' ? 'Present' : opt === 'half' ? 'Half Day' : 'Absent'}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. BACKUP, INTEGRITY & SETTINGS */}
      {subTab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="kdb-card rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold font-display text-[var(--kdb-ink)]">
              {lang === 'hi' ? 'डेटा बैकअप व रिस्टोर (JSON / CSV)' : 'Backup & Restore (JSON / CSV)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  exportStateAsJson(state);
                  onUpdateSettings({ lastBackupAt: new Date().toISOString() });
                  onNotify(lang === 'hi' ? 'JSON बैकअप डाउनलोड हुआ' : 'JSON backup exported', 'success');
                }}
                className="kdb-btn-primary inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export Full JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--kdb-border-strong)] py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Upload className="w-4 h-4" /> Restore JSON
              </button>
              <button
                type="button"
                onClick={() => exportSalesAsCsv(state)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" /> Sales CSV
              </button>
              <button
                type="button"
                onClick={() => exportProductsAsCsv(state)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" /> Inventory CSV
              </button>
            </div>
            <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />

            {/* Data Integrity Check */}
            <div className="pt-3 border-t border-[var(--kdb-border)] space-y-2">
              <div className="text-xs font-bold text-[var(--kdb-ink)]">
                {lang === 'hi' ? 'डेटा सुरक्षा जाँच' : 'Data Integrity Audit'}
              </div>
              {integrityIssues.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-[var(--kdb-ok)] font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'कोई डुप्लीकेट या त्रुटि नहीं मिली।' : 'No duplicate SKUs, phone numbers, or errors detected.'}</span>
                </div>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {integrityIssues.map((iss, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-[var(--kdb-warn)]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{iss.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="kdb-card rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold font-display text-[var(--kdb-ink)]">
              {lang === 'hi' ? 'स्टोर सेटिंग्स व पिन बदलें' : 'Store Settings & Owner PIN'}
            </h3>
            <div>
              <label className="block text-xs text-[var(--kdb-ink-muted)] mb-1">UPI ID</label>
              <div className="flex gap-2">
                <input
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  className="kdb-input flex-1 rounded-xl px-3 py-2 text-sm font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!upiInput.includes('@')) {
                      onNotify('Invalid UPI ID format', 'warn');
                      return;
                    }
                    onUpdateSettings({ upiId: upiInput.trim() });
                    onNotify(lang === 'hi' ? 'UPI ID सेव हुई' : 'UPI ID updated', 'success');
                  }}
                  className="kdb-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[var(--kdb-ink-muted)] mb-1">
                {lang === 'hi' ? 'नया 4 अंकों का पिन' : 'Change 4-Digit Owner PIN'}
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="kdb-input flex-1 rounded-xl px-3 py-2 text-sm font-mono-num tracking-widest"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newPin.length !== 4) {
                      onNotify(lang === 'hi' ? 'पिन 4 अंकों का होना चाहिए' : 'PIN must be exactly 4 digits', 'warn');
                      return;
                    }
                    onUpdateSettings({ pin: newPin });
                    setNewPin('');
                    onNotify(lang === 'hi' ? 'नया पिन सेव हो गया' : 'Owner PIN updated', 'success');
                  }}
                  className="kdb-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
