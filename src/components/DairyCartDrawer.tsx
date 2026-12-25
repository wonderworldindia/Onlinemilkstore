import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { BRAND_INFO } from '../data/dairyCatalog';
import { DairyCartItem, DairyProduct, DeliverySlotId, Lang } from '../types/dairy';
import { buildDairyWhatsAppOrderUrl, calculateDairyCart, formatINR } from '../utils/dairyHub';

interface DairyCartDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  cart: DairyCartItem[];
  products: DairyProduct[];
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const DairyCartDrawer: React.FC<DairyCartDrawerProps> = ({
  open,
  onClose,
  lang,
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNotify,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [slot, setSlot] = useState<DeliverySlotId>('morning');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const { rows, subtotal, totalSavings, itemCount } = calculateDairyCart(cart, products);

  const handleWhatsAppCheckout = () => {
    setErrorMsg('');
    if (rows.length === 0) return;
    if (!customerName.trim()) {
      setErrorMsg(lang === 'hi' ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your name.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 10) {
      setErrorMsg(lang === 'hi' ? 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!address.trim()) {
      setErrorMsg(lang === 'hi' ? 'कृपया डिलीवरी का पता दर्ज करें।' : 'Please enter your delivery address.');
      return;
    }

    const url = buildDairyWhatsAppOrderUrl({
      rows,
      subtotal,
      customerName: customerName.trim(),
      customerPhone: customerPhone.replace(/\D/g, ''),
      address: address.trim(),
      slot,
      note: note.trim(),
      lang,
    });
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    onNotify(
      lang === 'hi' ? 'WhatsApp ऑर्डर संदेश तैयार है!' : 'WhatsApp order message opened!',
      'success'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs no-print"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'hi' ? 'आपकी कार्ट' : 'Your Shopping Cart'}
        className="w-full max-w-md h-full bg-[var(--ak-surface)] border-l border-[var(--ak-border)] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--ak-border)]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--ak-brand)]" />
            <h2 className="text-base font-bold font-display text-[var(--ak-ink)]">
              {lang === 'hi' ? `आपकी कार्ट (${itemCount})` : `Your Cart (${itemCount})`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {rows.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-semibold text-[var(--ak-bad)] hover:underline cursor-pointer"
              >
                {lang === 'hi' ? 'साफ करें' : 'Clear'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'hi' ? 'कार्ट बंद करें' : 'Close cart'}
              className="p-1.5 rounded-lg text-[var(--ak-ink-muted)] hover:bg-[var(--ak-surface-alt)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {rows.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 mx-auto text-[var(--ak-ink-soft)]" />
              <h3 className="text-sm font-bold text-[var(--ak-ink)]">
                {lang === 'hi' ? 'आपकी कार्ट खाली है' : 'Your cart is empty'}
              </h3>
              <p className="text-xs text-[var(--ak-ink-muted)]">
                {lang === 'hi'
                  ? 'दूध, दही, पनीर, घी या मिठाइयाँ चुनें और सीधे WhatsApp पर ऑर्डर करें।'
                  : 'Select any dairy product and pack size to order directly on WhatsApp.'}
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {rows.map((r) => (
                  <li
                    key={r.key}
                    className="rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-3 flex items-center gap-3"
                  >
                    <img
                      src={r.product.customImage || r.product.photoUrl || r.product.fallbackSvg}
                      alt={lang === 'hi' ? r.product.nameHi : r.product.nameEn}
                      className="w-14 h-12 rounded-lg object-cover border border-[var(--ak-border)] shrink-0 bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[var(--ak-ink)] truncate">
                        {lang === 'hi' ? r.product.nameHi : r.product.nameEn}
                      </div>
                      <div className="text-xs text-[var(--ak-ink-soft)] font-mono-num">
                        {lang === 'hi' ? r.variant.labelHi : r.variant.labelEn} · {formatINR(r.variant.price)}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="font-mono-num text-sm font-bold text-[var(--ak-ink)]">
                        {formatINR(r.lineTotal)}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(r.product.id, r.variant.id, -1)}
                          aria-label={`Decrease ${r.product.nameEn}`}
                          className="w-7 h-7 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-mono-num font-bold">{r.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(r.product.id, r.variant.id, 1)}
                          aria-label={`Increase ${r.product.nameEn}`}
                          className="w-7 h-7 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(r.product.id, r.variant.id)}
                          aria-label={`Remove ${r.product.nameEn}`}
                          className="p-1 text-[var(--ak-bad)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Delivery Slot */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--ak-ink)]">
                  {lang === 'hi' ? 'डिलीवरी स्लॉट चुनें' : 'Delivery Slot'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'morning', hi: 'सुबह · 6–9 AM', en: 'Morning · 6–9 AM' },
                      { id: 'evening', hi: 'शाम · 5–8:30 PM', en: 'Evening · 5–8:30 PM' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSlot(opt.id)}
                      className={`rounded-xl py-2.5 px-3 text-xs font-semibold border cursor-pointer transition ${
                        slot === opt.id
                          ? 'ak-btn-primary border-transparent'
                          : 'border-[var(--ak-border)] bg-[var(--ak-surface-alt)] text-[var(--ak-ink)]'
                      }`}
                    >
                      {lang === 'hi' ? opt.hi : opt.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Details */}
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={lang === 'hi' ? 'आपका नाम *' : 'Full Name *'}
                  className="ak-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={lang === 'hi' ? 'मोबाइल नंबर (10 अंक) *' : 'Mobile Number (10 digits) *'}
                  className="ak-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={lang === 'hi' ? 'पूरा पता / लैंडमार्क (आगरा/UP) *' : 'Delivery Address / Landmark *'}
                  className="ak-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={lang === 'hi' ? 'अतिरिक्त नोट (वैकल्पिक)' : 'Customer note (optional)'}
                  className="ak-input w-full rounded-xl px-3.5 py-2 text-sm resize-none"
                />
                {errorMsg && (
                  <p className="text-xs font-semibold text-[var(--ak-bad)]" role="alert">
                    {errorMsg}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {rows.length > 0 && (
          <div className="p-5 border-t border-[var(--ak-border)] bg-[var(--ak-surface-alt)] space-y-3">
            <div className="space-y-1 text-sm">
              {totalSavings > 0 && (
                <div className="flex justify-between text-xs font-semibold text-[var(--ak-ok)]">
                  <span>{lang === 'hi' ? 'MRP पर बचत' : 'Savings on MRP'}</span>
                  <span className="font-mono-num">-{formatINR(totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline">
                <span className="font-semibold text-[var(--ak-ink)]">
                  {lang === 'hi' ? 'कुल देय राशि' : 'Grand Total'}
                </span>
                <span className="text-2xl font-bold font-mono-num text-[var(--ak-ink)]">
                  {formatINR(subtotal)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleWhatsAppCheckout}
              className="ak-btn-wa w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              {lang === 'hi'
                ? `WhatsApp ऑर्डर भेजें (${BRAND_INFO.phone})`
                : `Send WhatsApp Order (${BRAND_INFO.phone})`}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
