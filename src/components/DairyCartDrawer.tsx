import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BRAND_INFO } from '../data/dairyCatalog';
import { createCloudOrder } from '../services/firestoreErp';
import { DairyCartItem, DairyProduct, Lang } from '../types/dairy';
import {
  CloudOrder,
  DeliverySlotConfig,
  PaymentMethod,
  SavedAddress,
  StoreSettingsConfig,
} from '../types/erp';
import { calculateDairyCart, formatINR } from '../utils/dairyHub';
import {
  buildCartFingerprint,
  calculateDeliveryCharge,
  DEFAULT_DELIVERY_SLOTS,
  DEFAULT_STORE_SETTINGS,
  evaluateCoupon,
  formatWhatsappDisplay,
  generateOrderNumber,
  isValidIndianPhone,
  normalizeIndianPhone,
  resolveActiveWhatsapp,
} from '../utils/erp';
import { canSellProduct, InventoryLedgerState } from '../utils/inventory';

interface DairyCartDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  cart: DairyCartItem[];
  products: DairyProduct[];
  deliverySlots: DeliverySlotConfig[];
  storeSettings: StoreSettingsConfig | Omit<StoreSettingsConfig, 'updatedAt'>;
  savedAddresses: SavedAddress[];
  inventoryLedger?: InventoryLedgerState;
  isOnline: boolean;
  onQueueOfflineOrder: (payload: Omit<CloudOrder, 'createdAt' | 'updatedAt'>) => void;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onOpenAccount: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const DairyCartDrawer: React.FC<DairyCartDrawerProps> = ({
  open,
  onClose,
  lang,
  cart,
  products,
  deliverySlots,
  storeSettings,
  savedAddresses,
  inventoryLedger,
  isOnline,
  onQueueOfflineOrder,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenAccount,
  onNotify,
}) => {
  const { user } = useAuth();
  const activeSlots = useMemo(() => {
    const list = deliverySlots.filter((s) => s.active);
    return list.length > 0 ? list : (DEFAULT_DELIVERY_SLOTS as DeliverySlotConfig[]);
  }, [deliverySlots]);

  const effectiveSettings = storeSettings || DEFAULT_STORE_SETTINGS;
  const activeWhatsapp = resolveActiveWhatsapp(effectiveSettings.whatsappPrimary, BRAND_INFO.whatsapp);
  const activeWhatsappDisplay = formatWhatsappDisplay(activeWhatsapp);
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [area, setArea] = useState('Malpura');
  const [address, setAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(todayStr);
  const [slotId, setSlotId] = useState(activeSlots[0]?.id || 'morning-early');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [paymentRef, setPaymentRef] = useState('');
  const [note, setNote] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Omit<CloudOrder, 'createdAt' | 'updatedAt'> | null>(null);

  const hasSyncedUserName = useRef(Boolean(user?.displayName));
  useEffect(() => {
    if (!hasSyncedUserName.current && user?.displayName) {
      hasSyncedUserName.current = true;
      setCustomerName((prev) => prev || user.displayName || '');
    }
  }, [user?.displayName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const { rows, subtotal, totalSavings, itemCount } = calculateDairyCart(cart, products);
  const selectedSlot = activeSlots.find((s) => s.id === slotId) || activeSlots[0];
  const deliveryCharge = calculateDeliveryCharge(
    subtotal,
    selectedSlot,
    effectiveSettings.defaultDeliveryCharge,
    effectiveSettings.freeDeliveryAbove
  );
  const couponEval = appliedCouponCode
    ? evaluateCoupon(appliedCouponCode, subtotal, effectiveSettings.coupons || [])
    : null;
  const discountAmount = couponEval && couponEval.ok ? couponEval.discount : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount + deliveryCharge);

  const handleApplyCoupon = () => {
    setCouponMsg('');
    const res = evaluateCoupon(couponInput, subtotal, effectiveSettings.coupons || []);
    if (!res.ok) {
      setAppliedCouponCode('');
      setCouponMsg(res.error);
      return;
    }
    setAppliedCouponCode(res.coupon.code);
    setCouponMsg(
      lang === 'hi'
        ? `${res.coupon.code} लागू! ${formatINR(res.discount)} की छूट`
        : `${res.coupon.code} applied! Saved ${formatINR(res.discount)}`
    );
  };

  const validateForm = (): boolean => {
    setErrorMsg('');
    if (rows.length === 0) return false;
    for (const r of rows) {
      const check = canSellProduct(r.product, r.qty, inventoryLedger?.entries[r.product.id]);
      if (!check.allowed) {
        if (check.reason === 'expired') {
          setErrorMsg(
            lang === 'hi'
              ? `${r.product.nameHi} एक्सपायर्ड है — कृपया इसे कार्ट से हटाएँ।`
              : `${r.product.nameEn} is expired and blocked from checkout. Please remove it.`
          );
        } else if (check.reason === 'insufficient_stock') {
          setErrorMsg(
            lang === 'hi'
              ? `${r.product.nameHi} का केवल ${check.available} स्टॉक उपलब्ध है।`
              : `Only ${check.available} unit(s) available for ${r.product.nameEn}.`
          );
        } else {
          setErrorMsg(
            lang === 'hi'
              ? `${r.product.nameHi} अभी उपलब्ध नहीं है।`
              : `${r.product.nameEn} is currently out of stock.`
          );
        }
        return false;
      }
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setErrorMsg(lang === 'hi' ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your full name.');
      return false;
    }
    if (!isValidIndianPhone(customerPhone)) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit Indian mobile number.'
      );
      return false;
    }
    if (!area.trim()) {
      setErrorMsg(lang === 'hi' ? 'कृपया अपना एरिया चुनें।' : 'Please select your delivery area.');
      return false;
    }
    if (address.trim().length < 5) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया पूरा डिलीवरी पता (कम से कम 5 अक्षर) दर्ज करें।'
          : 'Please enter your full delivery address (at least 5 characters).'
      );
      return false;
    }
    return true;
  };

  const buildOrderMessageUrl = (orderNumber?: string) => {
    const itemsText = rows
      .map(
        (r, idx) =>
          `${idx + 1}. ${lang === 'hi' ? r.product.nameHi : r.product.nameEn} (${r.variant.labelEn}) × ${r.qty} = ${formatINR(r.lineTotal)}`
      )
      .join('\n');
    const slotText = lang === 'hi' ? selectedSlot?.labelHi : selectedSlot?.labelEn;
    const text =
      lang === 'hi'
        ? `नमस्ते ${BRAND_INFO.hubTitleHi},\n${orderNumber ? `ऑर्डर नं.: ${orderNumber}\n` : ''}मेरा डेयरी ऑर्डर:\n\n${itemsText}\n\n• उप-योग: ${formatINR(subtotal)}${discountAmount > 0 ? `\n• छूट (${appliedCouponCode}): -${formatINR(discountAmount)}` : ''}\n• डिलीवरी शुल्क: ${formatINR(deliveryCharge)}\n• कुल राशि: ${formatINR(grandTotal)}\n• भुगतान: ${paymentMethod === 'cod' ? 'कैश ऑन डिलीवरी (COD)' : `UPI रिकॉर्ड${paymentRef ? ` (${paymentRef})` : ''}`}\n• तारीख/स्लॉट: ${deliveryDate} · ${slotText}\n• नाम: ${customerName.trim()}\n• मोबाइल: ${normalizeIndianPhone(customerPhone)}\n• पता: ${address.trim()}, ${area.trim()}${note.trim() ? `\n• नोट: ${note.trim()}` : ''}`
        : `Hello ${BRAND_INFO.hubTitleEn},\n${orderNumber ? `Order No: ${orderNumber}\n` : ''}My dairy order:\n\n${itemsText}\n\n• Subtotal: ${formatINR(subtotal)}${discountAmount > 0 ? `\n• Discount (${appliedCouponCode}): -${formatINR(discountAmount)}` : ''}\n• Delivery Fee: ${formatINR(deliveryCharge)}\n• Grand Total: ${formatINR(grandTotal)}\n• Payment: ${paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : `UPI Record${paymentRef ? ` (${paymentRef})` : ''}`}\n• Date/Slot: ${deliveryDate} · ${slotText}\n• Name: ${customerName.trim()}\n• Phone: ${normalizeIndianPhone(customerPhone)}\n• Address: ${address.trim()}, ${area.trim()}${note.trim() ? `\n• Note: ${note.trim()}` : ''}`;
    return `https://wa.me/${activeWhatsapp}?text=${encodeURIComponent(text)}`;
  };

  const handlePlaceCloudOrder = async () => {
    if (!user) {
      setErrorMsg(
        lang === 'hi'
          ? 'क्लाउड ऑर्डर ट्रैक करने के लिए पहले Google से साइन-इन करें, या नीचे से सीधा WhatsApp ऑर्डर भेजें।'
          : 'Please sign in to place a tracked cloud order, or use direct WhatsApp checkout below.'
      );
      return;
    }
    if (!validateForm() || submitting) return;

    setSubmitting(true);
    try {
      const fingerprint = buildCartFingerprint(user.uid, cart, selectedSlot.id, deliveryDate);
      const orderId = `ord-${fingerprint}`;
      const orderNumber = generateOrderNumber();

      const payload: Omit<CloudOrder, 'createdAt' | 'updatedAt'> = {
        id: orderId,
        orderNumber,
        idempotencyKey: fingerprint,
        userId: user.uid,
        customerName: customerName.trim(),
        customerPhone: normalizeIndianPhone(customerPhone),
        customerEmail: user.email || undefined,
        deliveryAddress: address.trim(),
        deliveryArea: area.trim(),
        deliveryDate,
        deliverySlotId: selectedSlot.id,
        deliverySlotLabel: selectedSlot.labelEn,
        note: note.trim() || undefined,
        items: rows.map((r) => ({
          productId: r.product.id,
          sku: r.product.sku,
          nameHi: r.product.nameHi,
          nameEn: r.product.nameEn,
          variantId: r.variant.id,
          variantLabel: r.variant.labelEn,
          unitPrice: r.variant.price,
          qty: r.qty,
          lineTotal: r.lineTotal,
        })),
        subtotal,
        discountAmount,
        couponCode: discountAmount > 0 ? appliedCouponCode : undefined,
        deliveryCharge,
        total: grandTotal,
        paymentMethod,
        paymentStatus: 'pending',
        paymentRef: paymentMethod === 'upi_record' && paymentRef.trim() ? paymentRef.trim() : undefined,
        status: 'new',
        statusHistory: [
          {
            status: 'new',
            at: new Date().toISOString(),
            by: user.email || user.uid,
            note: 'Order placed via storefront',
          },
        ],
        createdAtIso: new Date().toISOString(),
      };

      if (!isOnline) {
        onQueueOfflineOrder(payload);
        setConfirmedOrder(payload);
        onClearCart();
        onNotify(
          lang === 'hi'
            ? 'ऑफ़लाइन: ऑर्डर सुरक्षित कतार में है, नेटवर्क आते ही सिंक होगा।'
            : 'Offline: Order queued safely and will sync when back online.',
          'warn'
        );
        return;
      }

      const res = await createCloudOrder(payload);
      setConfirmedOrder(payload);
      onClearCart();
      onNotify(
        res.duplicate
          ? lang === 'hi'
            ? 'डुप्लीकेट ऑर्डर रोका गया — आपका ऑर्डर पहले से दर्ज है।'
            : 'Duplicate submission prevented — order is already recorded.'
          : lang === 'hi'
            ? `ऑर्डर ${orderNumber} सफलतापूर्वक दर्ज हुआ!`
            : `Order ${orderNumber} placed successfully!`,
        res.duplicate ? 'info' : 'success'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'hi'
            ? 'ऑर्डर दर्ज नहीं हो सका। कृपया पुनः प्रयास करें या WhatsApp उपयोग करें।'
            : 'Could not submit cloud order. Please retry or use WhatsApp checkout.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppCheckout = () => {
    if (!validateForm()) return;
    const url = buildOrderMessageUrl(confirmedOrder?.orderNumber);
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
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--ak-border)]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--ak-brand)]" />
            <h2 className="text-base font-bold font-display text-[var(--ak-ink)]">
              {confirmedOrder
                ? lang === 'hi' ? 'ऑर्डर पुष्टि' : 'Order Confirmed'
                : lang === 'hi' ? `आपकी कार्ट (${itemCount})` : `Your Cart (${itemCount})`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {rows.length > 0 && !confirmedOrder && (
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
              onClick={() => {
                setConfirmedOrder(null);
                onClose();
              }}
              aria-label={lang === 'hi' ? 'कार्ट बंद करें' : 'Close cart'}
              className="p-1.5 rounded-lg text-[var(--ak-ink-muted)] hover:bg-[var(--ak-surface-alt)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {confirmedOrder ? (
            <div className="space-y-4 py-4">
              <div className="text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 mx-auto text-[var(--ak-ok)]" />
                <h3 className="font-display text-xl font-bold text-[var(--ak-ink)]">
                  {confirmedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[var(--ak-ink-muted)]">
                  {lang === 'hi'
                    ? 'आपका ऑर्डर दर्ज हो गया है। त्वरित पुष्टि के लिए WhatsApp पर भेजें।'
                    : 'Your order is saved. You can also send a confirmation copy on WhatsApp.'}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--ak-surface-alt)] p-4 text-xs space-y-1.5">
                <div className="flex justify-between"><span>Total</span><strong className="font-mono-num">{formatINR(confirmedOrder.total)}</strong></div>
                <div className="flex justify-between"><span>Slot</span><span>{confirmedOrder.deliveryDate} · {confirmedOrder.deliverySlotLabel}</span></div>
                <div className="flex justify-between"><span>Payment</span><span>{confirmedOrder.paymentMethod === 'cod' ? 'COD' : 'UPI Record'}</span></div>
              </div>
              <a
                href={`https://wa.me/${activeWhatsapp}?text=${encodeURIComponent(
                  lang === 'hi'
                    ? `नमस्ते ${BRAND_INFO.hubTitleHi},\nऑर्डर नं.: ${confirmedOrder.orderNumber}\n\n${confirmedOrder.items
                        .map((i, idx) => `${idx + 1}. ${i.nameHi} (${i.variantLabel}) × ${i.qty} = ${formatINR(i.lineTotal)}`)
                        .join('\n')}\n\n• कुल राशि: ${formatINR(confirmedOrder.total)}\n• भुगतान: ${confirmedOrder.paymentMethod === 'cod' ? 'COD' : 'UPI रिकॉर्ड'}\n• स्लॉट: ${confirmedOrder.deliveryDate} · ${confirmedOrder.deliverySlotLabel || confirmedOrder.deliverySlotId}\n• नाम: ${confirmedOrder.customerName} (${confirmedOrder.customerPhone})\n• पता: ${confirmedOrder.deliveryAddress}, ${confirmedOrder.deliveryArea}`
                    : `Hello ${BRAND_INFO.hubTitleEn},\nOrder No: ${confirmedOrder.orderNumber}\n\n${confirmedOrder.items
                        .map((i, idx) => `${idx + 1}. ${i.nameEn} (${i.variantLabel}) × ${i.qty} = ${formatINR(i.lineTotal)}`)
                        .join('\n')}\n\n• Total: ${formatINR(confirmedOrder.total)}\n• Payment: ${confirmedOrder.paymentMethod === 'cod' ? 'COD' : 'UPI Record'}\n• Slot: ${confirmedOrder.deliveryDate} · ${confirmedOrder.deliverySlotLabel || confirmedOrder.deliverySlotId}\n• Name: ${confirmedOrder.customerName} (${confirmedOrder.customerPhone})\n• Address: ${confirmedOrder.deliveryAddress}, ${confirmedOrder.deliveryArea}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ak-btn-wa w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                {lang === 'hi' ? 'WhatsApp पर पुष्टि भेजें' : 'Send Confirmation on WhatsApp'}
              </a>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                  onOpenAccount();
                }}
                className="ak-btn-primary w-full rounded-xl py-2.5 text-xs font-semibold cursor-pointer"
              >
                {lang === 'hi' ? 'मेरे ऑर्डर देखें' : 'Track My Orders'}
              </button>
            </div>
          ) : rows.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 mx-auto text-[var(--ak-ink-soft)]" />
              <h3 className="text-sm font-bold text-[var(--ak-ink)]">
                {lang === 'hi' ? 'आपकी कार्ट खाली है' : 'Your cart is empty'}
              </h3>
              <p className="text-xs text-[var(--ak-ink-muted)]">
                {lang === 'hi'
                  ? 'दूध, दही, पनीर, घी या मिठाइयाँ चुनें।'
                  : 'Select fresh dairy products and pack sizes to begin checkout.'}
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-2.5">
                {rows.map((r) => (
                  <li
                    key={r.key}
                    className="rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-3 flex items-center gap-3"
                  >
                    <img
                      src={r.product.customImage || r.product.photoUrl || r.product.fallbackSvg}
                      alt={lang === 'hi' ? r.product.nameHi : r.product.nameEn}
                      className="w-12 h-11 rounded-lg object-cover border border-[var(--ak-border)] shrink-0 bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[var(--ak-ink)] truncate">
                        {lang === 'hi' ? r.product.nameHi : r.product.nameEn}
                      </div>
                      <div className="text-[11px] text-[var(--ak-ink-soft)] font-mono-num">
                        {lang === 'hi' ? r.variant.labelHi : r.variant.labelEn} · {formatINR(r.variant.price)}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="font-mono-num text-xs font-bold text-[var(--ak-ink)]">
                        {formatINR(r.lineTotal)}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(r.product.id, r.variant.id, -1)}
                          aria-label={`Decrease ${r.product.nameEn}`}
                          className="w-6 h-6 rounded-md border border-[var(--ak-border)] bg-[var(--ak-surface)] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-mono-num font-bold">{r.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(r.product.id, r.variant.id, 1)}
                          aria-label={`Increase ${r.product.nameEn}`}
                          className="w-6 h-6 rounded-md border border-[var(--ak-border)] bg-[var(--ak-surface)] flex items-center justify-center cursor-pointer"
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

              {/* Coupon Box */}
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ak-ink-soft)]" />
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder={lang === 'hi' ? 'कूपन (FRESH20 / DAIRY5)' : 'Coupon (FRESH20 / DAIRY5)'}
                      className="ak-input w-full rounded-xl pl-8 pr-3 py-2 text-xs font-mono-num"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="ak-btn-purple rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'hi' ? 'लागू' : 'Apply'}
                  </button>
                </div>
                {couponMsg && (
                  <p className={`text-[11px] font-medium ${discountAmount > 0 ? 'text-[var(--ak-ok)]' : 'text-[var(--ak-bad)]'}`}>
                    {couponMsg}
                  </p>
                )}
              </div>

              {/* Saved Addresses quick fill */}
              {savedAddresses.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--ak-ink-muted)]">
                    {lang === 'hi' ? 'सेव्ड पता चुनें:' : 'Quick-fill saved address:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {savedAddresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setCustomerName(a.recipientName);
                          setCustomerPhone(a.phone);
                          setArea(a.area);
                          setAddress(a.landmark ? `${a.street} (${a.landmark})` : a.street);
                        }}
                        className="rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-2.5 py-1 text-[11px] font-semibold cursor-pointer hover:border-[var(--ak-gold)]"
                      >
                        {a.label} · {a.area}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Date, Slot & Area */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--ak-ink-muted)] mb-1">
                    {lang === 'hi' ? 'डिलीवरी तारीख' : 'Delivery Date'}
                  </label>
                  <input
                    type="date"
                    value={deliveryDate}
                    min={todayStr}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="ak-input w-full rounded-xl px-2.5 py-2 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--ak-ink-muted)] mb-1">
                    {lang === 'hi' ? 'एरिया / क्षेत्र' : 'Delivery Area'}
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="ak-input w-full rounded-xl px-2.5 py-2 text-xs"
                  >
                    {(selectedSlot?.areas || ['Malpura', 'Jagner Road', 'Agra Cantt']).map((ar) => (
                      <option key={ar} value={ar}>{ar}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {activeSlots.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSlotId(opt.id)}
                    className={`rounded-xl py-2 px-2.5 text-[11px] font-semibold border cursor-pointer transition ${
                      selectedSlot?.id === opt.id
                        ? 'ak-btn-primary border-transparent'
                        : 'border-[var(--ak-border)] bg-[var(--ak-surface-alt)] text-[var(--ak-ink)]'
                    }`}
                  >
                    {lang === 'hi' ? opt.labelHi : opt.labelEn}
                  </button>
                ))}
              </div>

              {/* Payment Method (Honest: No Online Payment Gateway) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--ak-ink-muted)]">
                  {lang === 'hi'
                    ? 'भुगतान विकल्प (ऑनलाइन गेटवे बंद है)'
                    : 'Payment Method (No online gateway enabled)'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`rounded-xl py-2 text-xs font-semibold border cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'ak-btn-primary border-transparent'
                        : 'border-[var(--ak-border)] bg-[var(--ak-surface-alt)]'
                    }`}
                  >
                    {lang === 'hi' ? 'कैश ऑन डिलीवरी' : 'Cash on Delivery'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi_record')}
                    className={`rounded-xl py-2 text-xs font-semibold border cursor-pointer ${
                      paymentMethod === 'upi_record'
                        ? 'ak-btn-primary border-transparent'
                        : 'border-[var(--ak-border)] bg-[var(--ak-surface-alt)]'
                    }`}
                  >
                    {lang === 'hi' ? 'UPI रिकॉर्ड (मैन्युअल)' : 'UPI Record (Manual)'}
                  </button>
                </div>
                {paymentMethod === 'upi_record' && (
                  <input
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder={
                      lang === 'hi'
                        ? `UPI रेफ़रेंस (Pay to ${effectiveSettings.upiId || '8273591522@ybl'})`
                        : `Optional UTR / Note (UPI: ${effectiveSettings.upiId || '8273591522@ybl'})`
                    }
                    className="ak-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                )}
              </div>

              {/* Customer Inputs */}
              <div className="space-y-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={lang === 'hi' ? 'आपका नाम *' : 'Full Name *'}
                  className="ak-input w-full rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={lang === 'hi' ? 'मोबाइल नंबर (10 अंक) *' : 'Mobile Number (10 digits) *'}
                  className="ak-input w-full rounded-xl px-3 py-2 text-xs font-mono-num"
                />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={lang === 'hi' ? 'पूरा पता / लैंडमार्क *' : 'House No, Street / Landmark *'}
                  className="ak-input w-full rounded-xl px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={lang === 'hi' ? 'डिलीवरी नोट (वैकल्पिक)' : 'Customer note (optional)'}
                  className="ak-input w-full rounded-xl px-3 py-2 text-xs resize-none"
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

        {rows.length > 0 && !confirmedOrder && (
          <div className="p-4 border-t border-[var(--ak-border)] bg-[var(--ak-surface-alt)] space-y-2.5">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[var(--ak-ink-muted)]">
                <span>{lang === 'hi' ? 'उप-योग' : 'Subtotal'}</span>
                <span className="font-mono-num">{formatINR(subtotal)}</span>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-[var(--ak-ok)]">
                  <span>{lang === 'hi' ? 'MRP पर बचत' : 'Savings on MRP'}</span>
                  <span className="font-mono-num">-{formatINR(totalSavings)}</span>
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-[var(--ak-ok)] font-semibold">
                  <span>{appliedCouponCode}</span>
                  <span className="font-mono-num">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--ak-ink-muted)]">
                <span>
                  {lang === 'hi' ? 'डिलीवरी शुल्क' : 'Delivery Fee'}
                  {deliveryCharge > 0 && (
                    <span className="text-[10px] ml-1">
                      ({lang === 'hi' ? `₹${selectedSlot?.freeAbove || 399}+ पर मुफ़्त` : `Free above ₹${selectedSlot?.freeAbove || 399}`})
                    </span>
                  )}
                </span>
                <span className="font-mono-num">
                  {deliveryCharge === 0 ? (lang === 'hi' ? 'मुफ़्त' : 'FREE') : formatINR(deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1 border-t border-[var(--ak-border)]">
                <span className="text-sm font-bold text-[var(--ak-ink)]">
                  {lang === 'hi' ? 'कुल देय राशि' : 'Grand Total'}
                </span>
                <span className="text-xl font-bold font-mono-num text-[var(--ak-ink)]">
                  {formatINR(grandTotal)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceCloudOrder}
                className="ak-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {user
                  ? isOnline
                    ? lang === 'hi' ? 'क्लाउड ऑर्डर बुक करें' : 'Place Tracked Cloud Order'
                    : lang === 'hi' ? 'ऑफ़लाइन ऑर्डर कतार में रखें' : 'Queue Order Offline'
                  : lang === 'hi' ? 'साइन-इन करके ऑर्डर ट्रैक करें' : 'Sign In for Cloud Order'}
              </button>
              <button
                type="button"
                onClick={handleWhatsAppCheckout}
                className="ak-btn-wa w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                {lang === 'hi'
                  ? `WhatsApp ऑर्डर भेजें (${activeWhatsappDisplay})`
                  : `Order via WhatsApp (${activeWhatsappDisplay})`}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
