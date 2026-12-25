import React, { useMemo, useState } from 'react';
import {
  Award,
  FileDown,
  History,
  MessageCircle,
  Mic,
  MicOff,
  Minus,
  Plus,
  Printer,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { STORE_INFO } from '../data/store';
import { Lang, LoyaltyMember, PaymentMode, PosBill, PosBillItem, Product, StoreSettings } from '../types';
import {
  buildUpiUri,
  buildWhatsAppUrl,
  calculateLoyaltyPointsEarned,
  formatINR,
  getStockStatus,
  getTodayDateKey,
  matchVoiceQuery,
  validateSplitPayment,
} from '../utils/business';
import { buildPosInvoicePdf, saveOrSharePdf } from '../utils/pdf';
import { startVoiceCapture } from '../utils/speech';
import { QrCodeCanvas } from './QrCodeCanvas';

interface PosViewProps {
  lang: Lang;
  products: Product[];
  bills: PosBill[];
  loyaltyMembers: LoyaltyMember[];
  settings: StoreSettings;
  onGenerateBill: (bill: PosBill) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const PosView: React.FC<PosViewProps> = ({
  lang,
  products,
  bills,
  loyaltyMembers,
  settings,
  onGenerateBill,
  onNotify,
}) => {
  const [skuSearch, setSkuSearch] = useState('');
  const [billSearch, setBillSearch] = useState('');
  const [listening, setListening] = useState(false);
  const [billItems, setBillItems] = useState<PosBillItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');
  const [splitCash, setSplitCash] = useState('0');
  const [receiptWidth, setReceiptWidth] = useState<'58' | '80'>(settings.receiptWidth);
  const [lastBill, setLastBill] = useState<PosBill | null>(bills[0] ?? null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  const cleanCustPhone = customerPhone.replace(/\D/g, '');
  const matchedLoyalty = useMemo(() => {
    if (cleanCustPhone.length < 10) return null;
    return loyaltyMembers.find((m) => m.phone.replace(/\D/g, '').endsWith(cleanCustPhone.slice(-10))) ?? null;
  }, [loyaltyMembers, cleanCustPhone]);

  const filteredBills = useMemo(() => {
    const q = billSearch.trim().toLowerCase();
    const list = q
      ? bills.filter(
          (b) =>
            b.billNo.toLowerCase().includes(q) ||
            b.customerName.toLowerCase().includes(q) ||
            (b.customerPhone || '').includes(q)
        )
      : bills;
    return list.slice(0, 12);
  }, [bills, billSearch]);

  const subtotal = useMemo(
    () => billItems.reduce((sum, i) => sum + i.unitPrice * i.qty, 0),
    [billItems]
  );
  const discountNum = Math.max(0, Math.min(subtotal, Number(discount) || 0));
  const grandTotal = Math.max(0, subtotal - discountNum);
  const splitCashNum = Math.max(0, Number(splitCash) || 0);
  const splitUpiNum = Math.max(0, grandTotal - splitCashNum);

  const upiUri = buildUpiUri(
    settings.upiId,
    settings.upiPayee,
    lastBill && billItems.length === 0 ? lastBill.total : grandTotal,
    `Bill ${lastBill?.billNo ?? 'POS'}`
  );

  const addProductToBill = (product: Product, qty = 1) => {
    if (product.stock <= 0) {
      onNotify(
        lang === 'hi' ? `${product.nameHi} का स्टॉक समाप्त है` : `${product.nameEn} is out of stock`,
        'warn'
      );
      return;
    }
    setBillItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          nameHi: product.nameHi,
          nameEn: product.nameEn,
          unitPrice: product.price,
          qty,
        },
      ];
    });
  };

  const handleVoiceBilling = () => {
    if (listening) return;
    setListening(true);
    startVoiceCapture(
      lang,
      (transcript) => {
        const matches = matchVoiceQuery(transcript, products);
        if (matches.length > 0) {
          addProductToBill(matches[0], 1);
          onNotify(
            lang === 'hi'
              ? `वॉइस बिलिंग: ${matches[0].nameHi} जोड़ा गया`
              : `Voice billing: Added ${matches[0].nameEn}`,
            'success'
          );
        } else {
          setSkuSearch(transcript);
          onNotify(
            lang === 'hi' ? `"${transcript}" नहीं मिला` : `No match for "${transcript}"`,
            'warn'
          );
        }
      },
      () => setListening(false),
      (msg) => {
        setListening(false);
        onNotify(msg, 'warn');
      }
    );
  };

  const handleSkuEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const matches = matchVoiceQuery(skuSearch, products);
    if (matches.length > 0) {
      addProductToBill(matches[0], 1);
      setSkuSearch('');
    }
  };

  const handleCompleteBill = () => {
    setErrorMsg('');
    if (billItems.length === 0) {
      setErrorMsg(lang === 'hi' ? 'बिल बनाने के लिए कम से कम 1 आइटम जोड़ें।' : 'Add at least 1 item to generate a bill.');
      return;
    }

    let cashAmount = 0;
    let upiAmount = 0;
    if (paymentMode === 'cash') {
      cashAmount = grandTotal;
    } else if (paymentMode === 'upi') {
      upiAmount = grandTotal;
    } else {
      const check = validateSplitPayment(grandTotal, splitCashNum, splitUpiNum);
      if (!check.valid) {
        setErrorMsg(check.reason || 'Invalid split amounts');
        return;
      }
      cashAmount = splitCashNum;
      upiAmount = splitUpiNum;
    }

    const billNo = `KDB-${new Date().toISOString().slice(2, 7).replace('-', '')}-${String(bills.length + 1).padStart(3, '0')}`;
    const newBill: PosBill = {
      id: `bill-${Date.now()}`,
      billNo,
      createdAt: new Date().toISOString(),
      dateKey: getTodayDateKey(),
      customerName: customerName.trim() || matchedLoyalty?.name || (lang === 'hi' ? 'वॉक-इन ग्राहक' : 'Walk-in Customer'),
      customerPhone: cleanCustPhone.length >= 10 ? cleanCustPhone.slice(-10) : undefined,
      items: billItems,
      subtotal,
      discount: discountNum,
      total: grandTotal,
      paymentMode,
      cashAmount,
      upiAmount,
    };
    const earnedPts = matchedLoyalty ? calculateLoyaltyPointsEarned(grandTotal) : 0;
    onGenerateBill(newBill);
    setLastBill(newBill);
    setBillItems([]);
    setDiscount('0');
    setSplitCash('0');
    setCustomerName('');
    setCustomerPhone('');
    onNotify(
      earnedPts > 0
        ? lang === 'hi'
          ? `बिल ${billNo} तैयार! +${earnedPts} लॉयल्टी पॉइंट जोड़े गए।`
          : `Bill ${billNo} created! +${earnedPts} loyalty pts added.`
        : lang === 'hi'
        ? `बिल ${billNo} तैयार! स्टॉक अपने आप घट गया।`
        : `Bill ${billNo} created & stock deducted.`,
      'success'
    );
  };

  const handlePdfInvoice = async (bill: PosBill, share: boolean) => {
    const doc = buildPosInvoicePdf(bill, upiQrDataUrl || undefined);
    const res = await saveOrSharePdf(
      doc,
      `${bill.billNo}.pdf`,
      `Invoice ${bill.billNo} — Kamal Doodh Bhandar`,
      `Formal invoice ${bill.billNo} for Rs. ${bill.total.toFixed(2)}`,
      share
    );
    onNotify(
      res === 'shared'
        ? lang === 'hi' ? 'PDF इनवॉइस शेयर करने के लिए खुला' : 'PDF invoice opened for sharing'
        : lang === 'hi' ? 'PDF इनवॉइस डाउनलोड हो गया' : 'PDF invoice downloaded',
      'success'
    );
  };

  const filteredQuickProducts = useMemo(() => {
    const q = skuSearch.trim();
    if (!q) return products;
    const hits = matchVoiceQuery(q, products);
    return hits.length > 0 ? hits : products.filter((p) => p.sku.toLowerCase().includes(q.toLowerCase()));
  }, [products, skuSearch]);

  const activeReceipt = lastBill;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 no-print">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--kdb-ink)]">
            {lang === 'hi' ? 'POS त्वरित बिलिंग, थर्मल रसीद व PDF इनवॉइस' : 'POS Quick Billing, Thermal Print & PDF Invoices'}
          </h1>
          <p className="text-sm text-[var(--kdb-ink-muted)]">
            {lang === 'hi'
              ? 'बोलकर आइटम जोड़ें, Cash/UPI/Split भुगतान लें, स्टॉक अपने आप घटेगा और PDF सीधे WhatsApp पर शेयर करें।'
              : 'Add items by tap, SKU, or voice. Auto-deducts stock, prints 58mm/80mm receipts, and exports formal A4 PDF invoices.'}
          </p>
        </div>
        <select
          value={receiptWidth}
          onChange={(e) => setReceiptWidth(e.target.value as '58' | '80')}
          aria-label="Thermal paper width"
          className="kdb-input rounded-xl px-3 py-2 text-xs font-semibold font-mono-num"
        >
          <option value="58">58mm Thermal</option>
          <option value="80">80mm Thermal</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: SKU / Voice Item Picker */}
        <section className="lg:col-span-7 space-y-4 no-print">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--kdb-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={skuSearch}
              onChange={(e) => setSkuSearch(e.target.value)}
              onKeyDown={handleSkuEnter}
              placeholder={
                lang === 'hi'
                  ? 'SKU कोड (जैसे KDB-003) या नाम लिखकर Enter दबाएँ...'
                  : 'Type SKU (e.g. KDB-003) or item name + Enter...'
              }
              className="kdb-input w-full rounded-xl pl-10 pr-14 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={handleVoiceBilling}
              aria-label={lang === 'hi' ? 'वॉइस से बिल में जोड़ें' : 'Voice billing microphone'}
              title={lang === 'hi' ? 'बोलकर आइटम जोड़ें' : 'Speak to add item'}
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg transition cursor-pointer ${
                listening ? 'bg-red-600 text-white' : 'text-[var(--kdb-ink-muted)] hover:bg-[var(--kdb-surface-alt)]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredQuickProducts.map((p) => {
              const st = getStockStatus(p.stock, p.lowStockThreshold);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={st === 'out'}
                  onClick={() => addProductToBill(p, 1)}
                  className={`kdb-card rounded-xl p-3 text-left transition flex flex-col justify-between gap-2 cursor-pointer ${
                    st === 'out' ? 'opacity-45 cursor-not-allowed' : 'hover:border-[var(--kdb-accent)] active:scale-[0.98]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--kdb-ink-soft)]">
                    <span>{p.sku}</span>
                    <span className={st === 'out' ? 'text-[var(--kdb-bad)]' : st === 'low' ? 'text-[var(--kdb-warn)]' : 'text-[var(--kdb-ok)]'}>
                      {p.stock}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[var(--kdb-ink)] leading-snug">
                    {lang === 'hi' ? p.nameHi : p.nameEn}
                  </div>
                  <div className="text-sm font-mono-num font-bold text-[var(--kdb-accent-ink)]">
                    {formatINR(p.price)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Active Bill + Payment + Thermal/PDF Output */}
        <section className="lg:col-span-5 space-y-5">
          <div className="kdb-card rounded-2xl p-5 space-y-4 no-print">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-[var(--kdb-ink)]">
                {lang === 'hi' ? 'वर्तमान बिल' : 'Active Bill'}
              </h2>
              {billItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBillItems([])}
                  className="text-xs font-semibold text-[var(--kdb-bad)] cursor-pointer"
                >
                  {lang === 'hi' ? 'साफ करें' : 'Clear'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={lang === 'hi' ? 'ग्राहक का नाम (वैकल्पिक)' : 'Customer name (optional)'}
                className="kdb-input w-full rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={lang === 'hi' ? 'मोबाइल (WhatsApp/लॉयल्टी)' : 'Phone (WhatsApp/Loyalty)'}
                aria-label={lang === 'hi' ? 'ग्राहक मोबाइल नंबर' : 'Customer mobile number'}
                className="kdb-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
              />
            </div>

            {matchedLoyalty && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--kdb-ok-soft)] border border-[var(--kdb-ok)]/30 px-3 py-2 text-xs text-[var(--kdb-ok)]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Award className="w-3.5 h-3.5" />
                  {matchedLoyalty.name} ({matchedLoyalty.points} pts)
                </span>
                <span className="font-mono-num font-bold">
                  +{calculateLoyaltyPointsEarned(grandTotal)} pts
                </span>
              </div>
            )}

            {billItems.length === 0 ? (
              <p className="text-xs text-[var(--kdb-ink-muted)] py-6 text-center border border-dashed border-[var(--kdb-border)] rounded-xl">
                {lang === 'hi' ? 'बाईं ओर से उत्पाद चुनें या माइक से बोलें।' : 'Tap products on the left or press the mic to add items.'}
              </p>
            ) : (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {billItems.map((item) => (
                  <li key={item.productId} className="flex items-center justify-between gap-2 text-sm bg-[var(--kdb-surface-alt)] rounded-xl p-2.5">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--kdb-ink)] truncate">
                        {lang === 'hi' ? item.nameHi : item.nameEn}
                      </div>
                      <div className="text-xs font-mono-num text-[var(--kdb-ink-soft)]">
                        {formatINR(item.unitPrice)} × {item.qty}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBillItems((prev) =>
                            prev
                              .map((x) => (x.productId === item.productId ? { ...x, qty: x.qty - 1 } : x))
                              .filter((x) => x.qty > 0)
                          )
                        }
                        className="w-7 h-7 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface)] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-mono-num text-xs font-bold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBillItems((prev) =>
                            prev.map((x) => (x.productId === item.productId ? { ...x, qty: x.qty + 1 } : x))
                          )
                        }
                        className="w-7 h-7 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface)] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillItems((prev) => prev.filter((x) => x.productId !== item.productId))}
                        className="p-1 text-[var(--kdb-bad)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--kdb-border)]">
              <div>
                <label className="block text-[11px] text-[var(--kdb-ink-muted)] mb-1">
                  {lang === 'hi' ? 'छूट (₹)' : 'Discount (₹)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="kdb-input w-full rounded-xl px-3 py-1.5 text-sm font-mono-num"
                />
              </div>
              <div className="flex flex-col justify-end text-right">
                <span className="text-[11px] text-[var(--kdb-ink-muted)]">{lang === 'hi' ? 'कुल बिल' : 'Grand Total'}</span>
                <span className="text-2xl font-bold font-mono-num text-[var(--kdb-ink)]">{formatINR(grandTotal)}</span>
              </div>
            </div>

            {/* Payment Mode Segmented Buttons */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--kdb-surface-alt)] rounded-xl">
              {(['cash', 'upi', 'split'] as PaymentMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`py-2 rounded-lg text-xs font-semibold uppercase tracking-wide transition cursor-pointer ${
                    paymentMode === mode ? 'kdb-btn-primary' : 'text-[var(--kdb-ink-muted)]'
                  }`}
                >
                  {mode === 'cash' ? (lang === 'hi' ? 'नकद' : 'Cash') : mode === 'upi' ? 'UPI' : (lang === 'hi' ? 'स्प्लिट' : 'Split')}
                </button>
              ))}
            </div>

            {paymentMode === 'split' && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[var(--kdb-ink-muted)] mb-1">{lang === 'hi' ? 'नकद भाग (₹)' : 'Cash Part (₹)'}</label>
                  <input
                    type="number"
                    min="0"
                    max={grandTotal}
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                    className="kdb-input w-full rounded-xl px-3 py-1.5 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[var(--kdb-ink-muted)] mb-1">{lang === 'hi' ? 'UPI भाग (₹)' : 'UPI Part (₹)'}</label>
                  <div className="rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] px-3 py-1.5 font-mono-num font-bold">
                    {formatINR(splitUpiNum)}
                  </div>
                </div>
              </div>
            )}

            {(paymentMode === 'upi' || paymentMode === 'split') && grandTotal > 0 && (
              <div className="flex items-center gap-3 rounded-xl bg-[var(--kdb-surface-alt)] p-3 border border-[var(--kdb-border)]">
                <QrCodeCanvas value={upiUri} size={88} label="POS UPI QR" onDataUrl={setUpiQrDataUrl} />
                <div className="text-xs space-y-1">
                  <div className="font-bold text-[var(--kdb-ink)]">{lang === 'hi' ? 'UPI भुगतान QR' : 'Dynamic UPI QR'}</div>
                  <div className="font-mono-num text-[var(--kdb-ink-muted)]">{settings.upiId}</div>
                  <div className="font-mono-num font-bold text-[var(--kdb-accent-ink)]">
                    {formatINR(paymentMode === 'split' ? splitUpiNum : grandTotal)}
                  </div>
                </div>
              </div>
            )}

            {errorMsg && <p className="text-xs font-semibold text-[var(--kdb-bad)]" role="alert">{errorMsg}</p>}

            <button
              type="button"
              onClick={handleCompleteBill}
              className="kdb-btn-primary w-full rounded-xl py-3 text-sm font-bold cursor-pointer"
            >
              {lang === 'hi' ? 'बिल बनाएँ व स्टॉक घटाएँ' : 'Generate Bill & Deduct Stock'}
            </button>
          </div>

          {/* Thermal Receipt Preview + PDF Export */}
          {activeReceipt && (
            <div className="kdb-card rounded-2xl p-5 space-y-4">
              <div className={`mx-auto bg-white text-slate-900 rounded-xl border border-dashed border-slate-300 p-4 font-mono-num print-area ${receiptWidth === '58' ? 'thermal-58 max-w-[260px]' : 'thermal-80 max-w-[330px]'}`}>
                <div className="text-center border-b border-dashed border-slate-400 pb-2">
                  <div className="font-bold text-sm">{STORE_INFO.nameHi}</div>
                  <div className="text-[11px] font-semibold">{STORE_INFO.nameEn}</div>
                  <div className="text-[10px] text-slate-600">{STORE_INFO.addressEn}</div>
                  <div className="text-[10px] text-slate-600">Ph: {STORE_INFO.phonePrimary}</div>
                </div>
                <div className="py-2 text-[10px] border-b border-dashed border-slate-400 space-y-0.5">
                  <div className="flex justify-between"><span>Bill:</span><strong>{activeReceipt.billNo}</strong></div>
                  <div className="flex justify-between"><span>Date:</span><span>{new Date(activeReceipt.createdAt).toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between"><span>Name:</span><span>{activeReceipt.customerName}</span></div>
                </div>
                <div className="py-2 border-b border-dashed border-slate-400 space-y-1 text-[10px]">
                  {activeReceipt.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span className="truncate">{item.nameEn} ×{item.qty}</span>
                      <span>₹{(item.unitPrice * item.qty).toFixed(0)}</span>
                    </div>
                  ))}
                </div>
                <div className="py-2 space-y-0.5 text-[11px]">
                  <div className="flex justify-between"><span>Subtotal:</span><span>₹{activeReceipt.subtotal}</span></div>
                  {activeReceipt.discount > 0 && (
                    <div className="flex justify-between"><span>Discount:</span><span>-₹{activeReceipt.discount}</span></div>
                  )}
                  <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-300">
                    <span>TOTAL:</span><span>₹{activeReceipt.total}</span>
                  </div>
                  <div className="text-[10px] text-slate-600 pt-1">
                    Mode: {activeReceipt.paymentMode.toUpperCase()} (Cash ₹{activeReceipt.cashAmount} / UPI ₹{activeReceipt.upiAmount})
                  </div>
                </div>
                <div className="text-center text-[10px] text-slate-600 border-t border-dashed border-slate-400 pt-2">
                  Thank you! Visit again.
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] py-2 text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'थर्मल प्रिंट' : 'Thermal Print'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePdfInvoice(activeReceipt, false)}
                  className="kdb-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'A4 PDF डाउनलोड' : 'Download PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePdfInvoice(activeReceipt, true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface)] py-2 text-xs font-semibold cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'PDF शेयर' : 'Share PDF'}
                </button>
                <a
                  href={buildWhatsAppUrl(
                    activeReceipt.customerPhone || STORE_INFO.whatsappPrimary,
                    `Invoice ${activeReceipt.billNo} — ${STORE_INFO.nameEn}\nCustomer: ${activeReceipt.customerName}\nTotal: Rs. ${activeReceipt.total} (${activeReceipt.paymentMode.toUpperCase()})\nThank you for shopping with us!`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kdb-btn-wa inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {activeReceipt.customerPhone
                    ? lang === 'hi' ? 'ग्राहक WhatsApp' : 'Customer WA'
                    : 'WhatsApp'}
                </a>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent POS Bills History (Reprint / PDF / Resend) */}
      <section className="kdb-card rounded-2xl p-5 space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--kdb-accent)]" />
            <h2 className="text-base font-bold font-display text-[var(--kdb-ink)]">
              {lang === 'hi' ? `हाल के POS बिल (${bills.length})` : `Recent POS Bills (${bills.length})`}
            </h2>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--kdb-ink-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={billSearch}
              onChange={(e) => setBillSearch(e.target.value)}
              aria-label={lang === 'hi' ? 'बिल खोजें' : 'Search recent bills'}
              placeholder={lang === 'hi' ? 'बिल नं., नाम या फोन...' : 'Bill no., name or phone...'}
              className="kdb-input w-full rounded-xl pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>
        {filteredBills.length === 0 ? (
          <p className="text-xs text-[var(--kdb-ink-muted)] text-center py-4">
            {lang === 'hi' ? 'कोई मिलता बिल नहीं मिला।' : 'No matching bills found.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[var(--kdb-ink-muted)] border-b border-[var(--kdb-border)]">
                <tr>
                  <th className="py-2 pr-3">{lang === 'hi' ? 'बिल नं.' : 'Bill No.'}</th>
                  <th className="py-2 px-3">{lang === 'hi' ? 'तिथि' : 'Date'}</th>
                  <th className="py-2 px-3">{lang === 'hi' ? 'ग्राहक' : 'Customer'}</th>
                  <th className="py-2 px-3">{lang === 'hi' ? 'भुगतान' : 'Mode'}</th>
                  <th className="py-2 px-3 text-right">{lang === 'hi' ? 'राशि' : 'Total'}</th>
                  <th className="py-2 pl-3 text-right">{lang === 'hi' ? 'देखें / PDF' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--kdb-border)]">
                {filteredBills.map((b) => {
                  const selected = activeReceipt?.id === b.id;
                  return (
                    <tr
                      key={b.id}
                      className={selected ? 'bg-[var(--kdb-accent-soft)]/50' : 'hover:bg-[var(--kdb-surface-alt)]/50'}
                    >
                      <td className="py-2.5 pr-3 font-mono-num font-bold text-[var(--kdb-ink)]">{b.billNo}</td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--kdb-ink-muted)]">{b.dateKey}</td>
                      <td className="py-2.5 px-3 text-[var(--kdb-ink)]">
                        {b.customerName}
                        {b.customerPhone && (
                          <span className="ml-1.5 text-[11px] font-mono-num text-[var(--kdb-ink-soft)]">{b.customerPhone}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 uppercase font-mono-num text-[var(--kdb-ink-muted)]">{b.paymentMode}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[var(--kdb-ink)]">{formatINR(b.total)}</td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setLastBill(b)}
                          className="rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface)] px-2.5 py-1 font-semibold hover:border-[var(--kdb-accent)] cursor-pointer"
                        >
                          {selected ? (lang === 'hi' ? 'चयनित' : 'Active') : (lang === 'hi' ? 'रसीद देखें' : 'Preview')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePdfInvoice(b, false)}
                          aria-label={`Download PDF ${b.billNo}`}
                          className="kdb-btn-primary rounded-lg px-2.5 py-1 font-semibold cursor-pointer"
                        >
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
