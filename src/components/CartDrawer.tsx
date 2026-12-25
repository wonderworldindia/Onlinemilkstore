import React, { useState } from 'react';
import { CheckCircle2, FileDown, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { DELIVERY_SLOTS, STORE_INFO } from '../data/store';
import { CartItem, Lang, OrderRecord, Product } from '../types';
import { buildWhatsAppUrl, calculateCartTotals, formatINR } from '../utils/business';
import { buildOrderInvoicePdf, saveOrSharePdf } from '../utils/pdf';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  cart: CartItem[];
  products: Product[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    deliverySlot: string;
    note: string;
  }) => OrderRecord;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  lang,
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onNotify,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliverySlot, setDeliverySlot] = useState(DELIVERY_SLOTS[0].id);
  const [note, setNote] = useState('');
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [formError, setFormError] = useState('');

  if (!open) return null;

  const { subtotal, itemCount, detailed } = calculateCartTotals(cart, products);
  const slotObj = DELIVERY_SLOTS.find((s) => s.id === deliverySlot) ?? DELIVERY_SLOTS[0];

  const handleCheckout = (sendWa: boolean) => {
    setFormError('');
    if (detailed.length === 0) return;
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!cleanName) {
      setFormError(lang === 'hi' ? 'कृपया अपना नाम लिखें।' : 'Please enter your name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError(lang === 'hi' ? 'कृपया 10 अंकों का मोबाइल नंबर लिखें।' : 'Please enter a valid 10-digit mobile number.');
      return;
    }

    const order = onPlaceOrder({
      customerName: cleanName,
      customerPhone: cleanPhone,
      deliverySlot: lang === 'hi' ? slotObj.hi : slotObj.en,
      note: note.trim(),
    });
    setLastOrder(order);
    setNote('');

    if (sendWa) {
      const lines = order.items.map(
        (i) => `• ${lang === 'hi' ? i.nameHi : i.nameEn} x${i.qty} = ${formatINR(i.unitPrice * i.qty)}`
      );
      const msg =
        lang === 'hi'
          ? `नया ऑर्डर — ${STORE_INFO.nameHi}\nऑर्डर नं.: ${order.id.toUpperCase()}\nनाम: ${order.customerName} (${order.customerPhone})\nसमय: ${order.deliverySlot}\n\n${lines.join('\n')}\n\nकुल राशि: ${formatINR(order.total)}${order.note ? `\nनोट: ${order.note}` : ''}`
          : `New Order — ${STORE_INFO.nameEn}\nOrder ID: ${order.id.toUpperCase()}\nName: ${order.customerName} (${order.customerPhone})\nSlot: ${order.deliverySlot}\n\n${lines.join('\n')}\n\nTotal: ${formatINR(order.total)}${order.note ? `\nNote: ${order.note}` : ''}`;
      window.open(buildWhatsAppUrl(STORE_INFO.whatsappPrimary, msg), '_blank', 'noopener,noreferrer');
    }
  };

  const handleOrderPdf = async (order: OrderRecord, share: boolean) => {
    const doc = buildOrderInvoicePdf(order);
    const result = await saveOrSharePdf(
      doc,
      `KDB-Order-${order.id}.pdf`,
      `Order ${order.id.toUpperCase()} — Kamal Doodh Bhandar`,
      `Kamal Doodh Bhandar order confirmation for Rs. ${order.total}`,
      share
    );
    onNotify(
      result === 'shared'
        ? lang === 'hi' ? 'PDF WhatsApp शेयर के लिए खुल गया' : 'PDF opened for sharing'
        : lang === 'hi' ? 'ऑर्डर PDF डाउनलोड हो गया' : 'Order PDF downloaded',
      'success'
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={lang === 'hi' ? 'शॉपिंग कार्ट' : 'Shopping Cart'}>
      <div className="kdb-card w-full max-w-md h-full flex flex-col bg-[var(--kdb-surface)] shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--kdb-border)]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--kdb-accent)]" />
            <h2 className="text-lg font-bold font-display text-[var(--kdb-ink)]">
              {lang === 'hi' ? `आपका कार्ट (${itemCount})` : `Your Cart (${itemCount})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setLastOrder(null);
              onClose();
            }}
            aria-label={lang === 'hi' ? 'कार्ट बंद करें' : 'Close cart'}
            className="p-2 rounded-lg hover:bg-[var(--kdb-surface-alt)] text-[var(--kdb-ink-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {lastOrder && detailed.length === 0 ? (
            <div className="rounded-2xl bg-[var(--kdb-ok-soft)] border border-[var(--kdb-border)] p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[var(--kdb-ok)] mx-auto" />
              <h3 className="text-lg font-bold text-[var(--kdb-ink)]">
                {lang === 'hi' ? 'ऑर्डर सफलतापूर्वक दर्ज हुआ!' : 'Order Placed Successfully!'}
              </h3>
              <p className="text-sm text-[var(--kdb-ink-muted)] font-mono-num">
                {lastOrder.id.toUpperCase()} · {formatINR(lastOrder.total)}
              </p>
              <div className="flex flex-wrap gap-2 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => handleOrderPdf(lastOrder, true)}
                  className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  {lang === 'hi' ? 'PDF डाउनलोड / शेयर' : 'Download / Share PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLastOrder(null);
                    onClose();
                  }}
                  className="rounded-xl border border-[var(--kdb-border)] px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  {lang === 'hi' ? 'कैटलॉग देखें' : 'Continue Shopping'}
                </button>
              </div>
            </div>
          ) : detailed.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 mx-auto text-[var(--kdb-ink-soft)]" />
              <p className="text-sm font-medium text-[var(--kdb-ink-muted)]">
                {lang === 'hi' ? 'आपका कार्ट खाली है। ताज़ा दूध, पनीर या मिठाई जोड़ें।' : 'Your cart is empty. Add fresh milk, paneer, or sweets.'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {detailed.map(({ product, qty, lineTotal }) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 rounded-xl bg-[var(--kdb-surface-alt)] p-3 border border-[var(--kdb-border)]"
                  >
                    <img
                      src={product.photoUrl || product.fallbackSvg}
                      alt={lang === 'hi' ? product.nameHi : product.nameEn}
                      className="w-14 h-14 rounded-lg object-cover bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[var(--kdb-ink)] truncate">
                        {lang === 'hi' ? product.nameHi : product.nameEn}
                      </div>
                      <div className="text-xs text-[var(--kdb-ink-muted)] font-mono-num">
                        {formatINR(product.price)} × {qty} = <strong>{formatINR(lineTotal)}</strong>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Decrease ${product.nameEn}`}
                          className="w-7 h-7 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface)] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold font-mono-num w-5 text-center">{qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label={`Increase ${product.nameEn}`}
                          className="w-7 h-7 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface)] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.nameEn}`}
                          className="ml-auto p-1.5 text-[var(--kdb-bad)] hover:bg-[var(--kdb-bad-soft)] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Slot & Customer Details */}
              <div className="space-y-3 pt-3 border-t border-[var(--kdb-border)]">
                <div>
                  <label className="block text-xs font-semibold text-[var(--kdb-ink-muted)] mb-1">
                    {lang === 'hi' ? 'ग्राहक का नाम *' : 'Customer Name *'}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'hi' ? 'जैसे: राजेश शर्मा' : 'e.g. Rajesh Sharma'}
                    className="kdb-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--kdb-ink-muted)] mb-1">
                    {lang === 'hi' ? 'मोबाइल / WhatsApp नंबर *' : 'Mobile / WhatsApp Number *'}
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9837XXXXXX"
                    className="kdb-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--kdb-ink-muted)] mb-1">
                    {lang === 'hi' ? 'डिलीवरी समय चुनें' : 'Delivery Time Slot'}
                  </label>
                  <select
                    value={deliverySlot}
                    onChange={(e) => setDeliverySlot(e.target.value)}
                    className="kdb-input w-full rounded-xl px-3 py-2 text-sm"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {lang === 'hi' ? slot.hi : slot.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--kdb-ink-muted)] mb-1">
                    {lang === 'hi' ? 'विशेष निर्देश (वैकल्पिक)' : 'Customer Note (Optional)'}
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={lang === 'hi' ? 'जैसे: कम चीनी, गिफ्ट बॉक्स पैकिंग...' : 'e.g. Gift box packing, ring bell once...'}
                    className="kdb-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                {formError && (
                  <p className="text-xs font-semibold text-[var(--kdb-bad)]" role="alert">
                    {formError}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {detailed.length > 0 && (
          <div className="p-5 border-t border-[var(--kdb-border)] space-y-3 bg-[var(--kdb-surface)]">
            <div className="flex items-center justify-between text-base font-bold">
              <span>{lang === 'hi' ? 'कुल देय राशि' : 'Subtotal'}</span>
              <span className="font-mono-num text-xl">{formatINR(subtotal)}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCheckout(false)}
                className="kdb-btn-primary rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
              >
                {lang === 'hi' ? 'ऑर्डर दर्ज करें' : 'Save Order'}
              </button>
              <button
                type="button"
                onClick={() => handleCheckout(true)}
                className="kdb-btn-wa inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                {lang === 'hi' ? 'WhatsApp ऑर्डर' : 'Order + WhatsApp'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
