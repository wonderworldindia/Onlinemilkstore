import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Download, History, PackagePlus, ShieldAlert } from 'lucide-react';
import { DairyProduct, Lang } from '../types/dairy';
import { downloadTextFile } from '../utils/dairyHub';
import {
  applyStockMovement,
  buildInventoryAuditCsv,
  classifyExpiryStatus,
  getTodayIsoDate,
  InventoryLedgerState,
  StockMovementType,
} from '../utils/inventory';

interface InventoryExpiryPanelProps {
  lang: Lang;
  products: DairyProduct[];
  ledger: InventoryLedgerState;
  actorEmail: string;
  onUpdateLedger: (next: InventoryLedgerState) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const InventoryExpiryPanel: React.FC<InventoryExpiryPanelProps> = ({
  lang,
  products,
  ledger,
  actorEmail,
  onUpdateLedger,
  onNotify,
}) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [selectedId, setSelectedId] = useState(products[0]?.id || '');
  const [moveType, setMoveType] = useState<StockMovementType>('inward');
  const [qtyInput, setQtyInput] = useState('1');
  const [batchCode, setBatchCode] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [expiryMode, setExpiryMode] = useState<'unchanged' | 'required' | 'not_required'>('unchanged');
  const [note, setNote] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) || products[0],
    [products, selectedId]
  );

  const stats = useMemo(() => {
    let tracked = 0;
    let unverified = 0;
    let lowStock = 0;
    let expiringSoon = 0;
    let expired = 0;
    for (const p of products) {
      const entry = ledger.entries[p.id];
      if (!entry || entry.currentStock === null) {
        unverified += 1;
      } else {
        tracked += 1;
        if (entry.currentStock <= entry.lowStockThreshold) lowStock += 1;
      }
      const exp = classifyExpiryStatus(entry, todayIso);
      if (exp.status === 'expired') expired += 1;
      else if (exp.status === 'expiring_soon') expiringSoon += 1;
    }
    return { tracked, unverified, lowStock, expiringSoon, expired };
  }, [products, ledger, todayIso]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const qty = Number(qtyInput);
    const requiresExpiry =
      expiryMode === 'required' ? true : expiryMode === 'not_required' ? false : undefined;
    const res = applyStockMovement(ledger, {
      product: selectedProduct,
      type: moveType,
      qty,
      actorEmail,
      note: note.trim() || `${moveType} via Admin ERP`,
      batchCode: batchCode.trim() || undefined,
      expiryDate: expiryDate.trim() || undefined,
      requiresExpiry,
    });
    if (!res.ok) {
      onNotify(res.error, 'error');
      return;
    }
    onUpdateLedger(res.state);
    setBatchCode('');
    setExpiryDate('');
    setNote('');
    setExpiryMode('unchanged');
    onNotify(
      lang === 'hi'
        ? `${selectedProduct.sku} स्टॉक मूवमेंट दर्ज हो गया।`
        : `Recorded ${moveType} for ${selectedProduct.sku}.`,
      'success'
    );
  };

  const handleExportCsv = () => {
    const csv = buildInventoryAuditCsv(products, ledger, todayIso);
    downloadTextFile(csv, `kamal-inventory-expiry-audit-${todayIso}.csv`, 'text/csv;charset=utf-8');
    onNotify(
      lang === 'hi' ? 'इन्वेंट्री व एक्सपायरी ऑडिट CSV डाउनलोड हुआ।' : 'Exported inventory & expiry audit CSV.',
      'success'
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Alert Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          {
            label: lang === 'hi' ? 'ट्रैक किए गए SKU' : 'Tracked Stock',
            value: stats.tracked,
            tone: 'text-[var(--ak-ok)]',
          },
          {
            label: lang === 'hi' ? 'सत्यापन आवश्यक' : 'Unverified Stock',
            value: stats.unverified,
            tone: 'text-[var(--ak-ink-muted)]',
          },
          {
            label: lang === 'hi' ? 'कम स्टॉक अलर्ट' : 'Low Stock',
            value: stats.lowStock,
            tone: stats.lowStock > 0 ? 'text-[var(--ak-warn)]' : 'text-[var(--ak-ink)]',
          },
          {
            label: lang === 'hi' ? 'जल्द एक्सपायर (≤2 दिन)' : 'Expiring Soon',
            value: stats.expiringSoon,
            tone: stats.expiringSoon > 0 ? 'text-amber-600' : 'text-[var(--ak-ink)]',
          },
          {
            label: lang === 'hi' ? 'एक्सपायर्ड (बिक्री बंद)' : 'Expired (Blocked)',
            value: stats.expired,
            tone: stats.expired > 0 ? 'text-[var(--ak-bad)]' : 'text-[var(--ak-ink)]',
          },
        ].map((k) => (
          <div key={k.label} className="ak-card rounded-xl p-3.5">
            <div className="text-[11px] text-[var(--ak-ink-muted)]">{k.label}</div>
            <div className={`mt-1 text-xl font-bold font-mono-num ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Stock Movement & Batch/Expiry Entry Form */}
      <form onSubmit={handleApply} className="ak-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--ak-ink)] flex items-center gap-2">
            <PackagePlus className="w-4 h-4 text-[var(--ak-brand)]" />
            {lang === 'hi'
              ? 'बैच, एक्सपायरी व स्टॉक मूवमेंट रजिस्टर'
              : 'Batch, Expiry & Stock Movement Ledger'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              {showHistory
                ? lang === 'hi' ? 'हिस्ट्री छुपाएँ' : 'Hide History'
                : `${lang === 'hi' ? 'हिस्ट्री' : 'History'} (${ledger.movements.length})`}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="ak-btn-purple inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'ऑडिट CSV' : 'Audit CSV'}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-[var(--ak-ink-soft)] leading-relaxed">
          {lang === 'hi'
            ? 'कोई भी स्टॉक या एक्सपायरी तिथि अनुमान से नहीं भरी जाती। जब तक आप सत्यापित डेटा दर्ज न करें, वह VERIFICATION_REQUIRED रहेगी। एक्सपायर्ड बैच की ऑनलाइन बिक्री स्वतः बंद रहती है। (यह बैच लेज़र इस डिवाइस पर स्थानीय रूप से सेव होता है; क्लाउड नियम अपडेट स्वीकृति के बाद सिंक होगा।)'
            : 'No stock or expiry dates are ever fabricated. Unentered values stay VERIFICATION_REQUIRED until verified by store owner. Expired batches are automatically blocked from checkout. (Batch ledger persists locally on this device until updated cloud rules are approved for deployment.)'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Select product"
            className="ak-input rounded-xl px-3 py-2 text-xs lg:col-span-2"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {lang === 'hi' ? p.nameHi : p.nameEn}
              </option>
            ))}
          </select>

          <select
            value={moveType}
            onChange={(e) => setMoveType(e.target.value as StockMovementType)}
            aria-label="Movement type"
            className="ak-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="opening">{lang === 'hi' ? 'ओपनिंग स्टॉक' : 'Opening Stock'}</option>
            <option value="inward">{lang === 'hi' ? 'स्टॉक इनवर्ड (+)' : 'Stock Inward (+)'}</option>
            <option value="outward">{lang === 'hi' ? 'स्टॉक आउटवर्ड (-)' : 'Stock Outward (-)'}</option>
            <option value="adjustment">{lang === 'hi' ? 'स्टॉक सुधार (=)' : 'Adjustment (=)'}</option>
          </select>

          <input
            type="number"
            min="0"
            value={qtyInput}
            onChange={(e) => setQtyInput(e.target.value)}
            placeholder="Qty"
            aria-label="Quantity"
            className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num"
            required
          />

          <input
            value={batchCode}
            onChange={(e) => setBatchCode(e.target.value)}
            placeholder={lang === 'hi' ? 'बैच/लॉट कोड' : 'Batch/Lot (optional)'}
            aria-label="Batch code"
            className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num"
          />

          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            aria-label="Verified expiry date"
            className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={expiryMode}
            onChange={(e) => setExpiryMode(e.target.value as 'unchanged' | 'required' | 'not_required')}
            aria-label="Expiry tracking requirement"
            className="ak-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="unchanged">{lang === 'hi' ? 'एक्सपायरी नियम: अपरिवर्तित' : 'Expiry Rule: Keep unchanged'}</option>
            <option value="required">{lang === 'hi' ? 'एक्सपायरी ट्रैकिंग आवश्यक' : 'Requires Expiry Tracking'}</option>
            <option value="not_required">{lang === 'hi' ? 'एक्सपायरी आवश्यक नहीं' : 'No Expiry Tracking Needed'}</option>
          </select>

          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={lang === 'hi' ? 'कारण / नोट (जैसे सुबह डेयरी आवक)' : 'Reason / note (e.g. Morning dairy delivery)'}
            aria-label="Movement note"
            className="ak-input rounded-xl px-3 py-2 text-xs"
          />

          <button
            type="submit"
            className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {lang === 'hi' ? 'मूवमेंट दर्ज करें' : 'Record Movement'}
          </button>
        </div>
      </form>

      {/* Movement Audit History */}
      {showHistory && (
        <div className="ak-card rounded-2xl p-4 overflow-x-auto space-y-2">
          <h3 className="text-xs font-bold text-[var(--ak-ink)]">
            {lang === 'hi' ? 'स्टॉक मूवमेंट ऑडिट लॉग' : 'Stock Movement Audit Log'} ({ledger.movements.length})
          </h3>
          {ledger.movements.length === 0 ? (
            <p className="text-xs text-[var(--ak-ink-muted)] py-3">
              {lang === 'hi' ? 'अभी कोई स्टॉक मूवमेंट दर्ज नहीं है।' : 'No stock movements recorded yet.'}
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--ak-border)] text-left text-[var(--ak-ink-soft)]">
                  <th className="py-1.5">Time</th>
                  <th className="py-1.5">SKU</th>
                  <th className="py-1.5">Type</th>
                  <th className="py-1.5 text-right">Change</th>
                  <th className="py-1.5 text-right">Balance</th>
                  <th className="py-1.5 pl-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ak-border)]/60">
                {ledger.movements.slice(0, 50).map((m) => (
                  <tr key={m.id}>
                    <td className="py-1.5 font-mono-num text-[11px] text-[var(--ak-ink-soft)] whitespace-nowrap">
                      {m.createdAt.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="py-1.5 font-mono-num font-semibold">{m.sku}</td>
                    <td className="py-1.5 capitalize">{m.type.replace('_', ' ')}</td>
                    <td
                      className={`py-1.5 text-right font-mono-num font-semibold ${
                        m.qtyChange >= 0 ? 'text-[var(--ak-ok)]' : 'text-[var(--ak-bad)]'
                      }`}
                    >
                      {m.qtyChange >= 0 ? `+${m.qtyChange}` : m.qtyChange}
                    </td>
                    <td className="py-1.5 text-right font-mono-num">{m.newStock}</td>
                    <td className="py-1.5 pl-3 text-[var(--ak-ink-muted)]">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Batch & Expiry Status Overview Table */}
      <div className="ak-card rounded-2xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[var(--ak-surface-alt)] border-b border-[var(--ak-border)] text-left">
            <tr>
              <th className="p-2.5">SKU</th>
              <th className="p-2.5">{lang === 'hi' ? 'उत्पाद' : 'Product'}</th>
              <th className="p-2.5 text-right">{lang === 'hi' ? 'ओपनिंग' : 'Open'}</th>
              <th className="p-2.5 text-right">{lang === 'hi' ? 'इन/आउट' : 'In / Out'}</th>
              <th className="p-2.5 text-right">{lang === 'hi' ? 'वर्तमान' : 'Current'}</th>
              <th className="p-2.5">{lang === 'hi' ? 'एक्सपायरी स्थिति' : 'Expiry Status'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ak-border)]/70">
            {products.map((p) => {
              const entry = ledger.entries[p.id];
              const exp = classifyExpiryStatus(entry, todayIso);
              return (
                <tr key={p.id}>
                  <td className="p-2.5 font-mono-num text-[11px]">{p.sku}</td>
                  <td className="p-2.5 font-medium">{lang === 'hi' ? p.nameHi : p.nameEn}</td>
                  <td className="p-2.5 text-right font-mono-num text-[var(--ak-ink-muted)]">
                    {entry?.openingStock ?? '—'}
                  </td>
                  <td className="p-2.5 text-right font-mono-num text-[var(--ak-ink-muted)]">
                    +{entry?.stockInward ?? 0} / -{entry?.stockOutward ?? 0}
                  </td>
                  <td className="p-2.5 text-right font-mono-num font-bold">
                    {entry?.currentStock === null || entry?.currentStock === undefined ? (
                      <span className="text-[10px] font-normal text-[var(--ak-ink-soft)]">VERIF_REQ</span>
                    ) : (
                      entry.currentStock
                    )}
                  </td>
                  <td className="p-2.5">
                    {exp.status === 'expired' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--ak-bad)]">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Expired ({exp.earliestDate})
                      </span>
                    )}
                    {exp.status === 'expiring_soon' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {exp.daysLeft === 0 ? 'Today' : `${exp.daysLeft}d`} ({exp.earliestDate})
                      </span>
                    )}
                    {exp.status === 'fresh' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--ak-ok)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {exp.earliestDate}
                      </span>
                    )}
                    {exp.status === 'not_required' && (
                      <span className="text-[var(--ak-ink-soft)]">Not required</span>
                    )}
                    {exp.status === 'verification_required' && (
                      <span className="inline-flex items-center gap-1 text-[var(--ak-ink-soft)]">
                        <CalendarClock className="w-3.5 h-3.5" />
                        VERIFICATION_REQUIRED
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
