import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  RefreshCw,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BRAND_INFO } from '../data/dairyCatalog';
import {
  cancelOwnNewOrder,
  deleteUserAddress,
  saveUserAddress,
  submitDeletionRequest,
  toggleUserFavorite,
} from '../services/firestoreErp';
import { DairyProduct, Lang } from '../types/dairy';
import { CloudOrder, FavoriteRecord, SavedAddress } from '../types/erp';
import { formatINR } from '../utils/dairyHub';
import {
  buildOrderWhatsAppMessageUrl,
  formatWhatsappDisplay,
  generateSafeId,
  isValidIndianPhone,
  ORDER_STATUS_META,
  parseOrderDateIso,
  resolveActiveWhatsapp,
} from '../utils/erp';
import { AuthGatePanel } from './AuthGatePanel';

interface Props {
  lang: Lang;
  initialSubTab?: 'orders' | 'profile';
  products: DairyProduct[];
  orders: CloudOrder[];
  addresses: SavedAddress[];
  favorites: FavoriteRecord[];
  whatsappPrimary?: string;
  onRepeatOrder: (order: CloudOrder) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const CustomerPortalView: React.FC<Props> = ({
  lang,
  initialSubTab = 'orders',
  products,
  orders,
  addresses,
  favorites,
  whatsappPrimary,
  onRepeatOrder,
  onNotify,
}) => {
  const activeWhatsapp = resolveActiveWhatsapp(whatsappPrimary, BRAND_INFO.whatsapp);
  const activeWhatsappDisplay = formatWhatsappDisplay(activeWhatsapp);
  const { user, loading, logout, resendVerification, refreshProfile } = useAuth();
  const [subTab, setSubTab] = useState<'orders' | 'addresses' | 'favorites' | 'profile'>(
    initialSubTab === 'profile' ? 'profile' : 'orders'
  );
  const [invoiceOrder, setInvoiceOrder] = useState<CloudOrder | null>(null);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrArea, setAddrArea] = useState('Malpura');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [delReason, setDelReason] = useState('');
  const [delSubmitted, setDelSubmitted] = useState(false);

  if (loading) {
    return (
      <div className="ak-card rounded-2xl p-10 text-center text-sm text-[var(--ak-ink-muted)]">
        {lang === 'hi' ? 'खाता स्थिति जाँची जा रही है...' : 'Checking authentication status...'}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6 py-4">
        <AuthGatePanel lang={lang} mode="customer" onNotify={onNotify} />
        <div className="max-w-md mx-auto text-center text-xs text-[var(--ak-ink-muted)] space-y-2">
          <p>
            {lang === 'hi'
              ? 'बिना लॉगिन के ऑर्डर करने के लिए सीधे WhatsApp का उपयोग करें:'
              : 'Prefer guest ordering? Order directly on WhatsApp without signing in:'}
          </p>
          <a
            href={`https://wa.me/${activeWhatsapp}?text=${encodeURIComponent(
              lang === 'hi'
                ? `नमस्ते ${BRAND_INFO.hubTitleHi}, मुझे सहायता / ऑर्डर चाहिए।`
                : `Hello ${BRAND_INFO.hubTitleEn}, I need help placing an order.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ak-btn-wa inline-flex items-center gap-2 rounded-xl px-4 py-2 font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp {activeWhatsappDisplay}
          </a>
        </div>
      </div>
    );
  }

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrName.trim() || !isValidIndianPhone(addrPhone) || addrStreet.trim().length < 5) {
      onNotify(
        lang === 'hi'
          ? 'कृपया सही नाम, 10 अंकों का फोन और पूरा पता दर्ज करें।'
          : 'Please enter a valid recipient name, 10-digit phone, and full street address.',
        'warn'
      );
      return;
    }
    try {
      await saveUserAddress(user.uid, {
        id: generateSafeId('addr'),
        label: addrLabel.trim() || 'Home',
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        area: addrArea.trim(),
        landmark: addrLandmark.trim(),
        isDefault: addresses.length === 0,
      });
      setAddrName('');
      setAddrPhone('');
      setAddrStreet('');
      setAddrLandmark('');
      onNotify(lang === 'hi' ? 'पता सुरक्षित किया गया' : 'Address saved', 'success');
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleCancelOrder = async (ord: CloudOrder) => {
    try {
      await cancelOwnNewOrder(ord, user.email || user.uid);
      onNotify(lang === 'hi' ? 'ऑर्डर रद्द किया गया' : 'Order cancelled', 'info');
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleDeletionRequest = async () => {
    try {
      await submitDeletionRequest(user.uid, user.email || '', delReason);
      setDelSubmitted(true);
      onNotify(
        lang === 'hi'
          ? 'खाता हटाने का अनुरोध भेज दिया गया है।'
          : 'Account deletion request submitted to store admin.',
        'success'
      );
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const favProducts = favorites
    .map((f) => products.find((p) => p.id === f.productId || p.sku === f.sku))
    .filter((p): p is DairyProduct => Boolean(p));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="ak-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[var(--ak-brand)] text-[var(--ak-brand-ink)] flex items-center justify-center font-bold text-base shrink-0">
            {(user.displayName || user.email || 'K')[0].toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-[var(--ak-ink)]">
              {user.displayName || (lang === 'hi' ? 'ग्राहक खाता' : 'Customer Account')}
            </h1>
            <div className="text-xs text-[var(--ak-ink-muted)] flex flex-wrap items-center gap-2">
              <span>{user.email}</span>
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-[var(--ak-ok)] font-semibold">
                  <CheckCircle2 className="w-3 h-3" />
                  {lang === 'hi' ? 'सत्यापित' : 'Verified'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    await resendVerification().catch(() => {});
                    onNotify(lang === 'hi' ? 'सत्यापन ईमेल भेजा गया' : 'Verification email sent', 'info');
                  }}
                  className="text-[var(--ak-warn)] font-semibold underline cursor-pointer"
                >
                  {lang === 'hi' ? 'ईमेल सत्यापित करें' : 'Verify email'}
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshProfile()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'रिफ्रेश' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-bad)]/40 text-[var(--ak-bad)] px-3 py-2 text-xs font-semibold hover:bg-[var(--ak-bad-soft)] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'लॉगआउट' : 'Sign Out'}
          </button>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
        {[
          { id: 'orders' as const, icon: <Package className="w-4 h-4" />, hi: `मेरे ऑर्डर (${orders.length})`, en: `My Orders (${orders.length})` },
          { id: 'addresses' as const, icon: <MapPin className="w-4 h-4" />, hi: `सेव्ड पते (${addresses.length})`, en: `Saved Addresses (${addresses.length})` },
          { id: 'favorites' as const, icon: <Heart className="w-4 h-4" />, hi: `पसंदीदा (${favProducts.length})`, en: `Favorites (${favProducts.length})` },
          { id: 'profile' as const, icon: <User className="w-4 h-4" />, hi: 'प्रोफ़ाइल व सपोर्ट', en: 'Profile & Support' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === t.id
                ? 'ak-btn-primary'
                : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)]'
            }`}
          >
            {t.icon}
            {lang === 'hi' ? t.hi : t.en}
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="ak-card rounded-2xl p-10 text-center space-y-2">
              <Package className="w-8 h-8 mx-auto text-[var(--ak-ink-soft)]" />
              <div className="text-sm font-bold text-[var(--ak-ink)]">
                {lang === 'hi' ? 'अभी कोई क्लाउड ऑर्डर नहीं है' : 'No cloud orders yet'}
              </div>
              <p className="text-xs text-[var(--ak-ink-muted)]">
                {lang === 'hi'
                  ? 'कैटलॉग से उत्पाद कार्ट में जोड़ें और अपना पहला ऑर्डर बुक करें।'
                  : 'Add dairy products to your cart from the catalog to place your first tracked order.'}
              </p>
            </div>
          ) : (
            orders.map((ord) => {
              const st = ORDER_STATUS_META[ord.status];
              return (
                <article key={ord.id} className="ak-card rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ak-border)] pb-3">
                    <div>
                      <div className="font-mono-num text-sm font-bold text-[var(--ak-ink)]">
                        {ord.orderNumber}
                      </div>
                      <div className="text-xs text-[var(--ak-ink-soft)]">
                        {parseOrderDateIso(ord).slice(0, 10) || ord.deliveryDate} · {ord.deliverySlotLabel || ord.deliverySlotId}
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${st.colorClass}`}>
                      {st[lang]}
                    </span>
                  </div>

                  <ul className="text-xs space-y-1 text-[var(--ak-ink-muted)]">
                    {ord.items.map((it, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span>
                          {lang === 'hi' ? it.nameHi : it.nameEn} ({it.variantLabel}) × {it.qty}
                        </span>
                        <span className="font-mono-num font-semibold text-[var(--ak-ink)]">
                          {formatINR(it.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-[var(--ak-border)] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-bold font-mono-num text-[var(--ak-ink)]">
                      {lang === 'hi' ? 'कुल' : 'Total'}: {formatINR(ord.total)}
                      <span className="ml-2 text-xs font-normal text-[var(--ak-ink-soft)]">
                        ({ord.paymentMethod === 'cod' ? 'COD' : 'UPI Record'})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRepeatOrder(ord)}
                        className="ak-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'hi' ? 'दोबारा ऑर्डर' : 'Repeat Order'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(ord)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        {lang === 'hi' ? 'इनवॉइस' : 'Invoice'}
                      </button>
                      <a
                        href={buildOrderWhatsAppMessageUrl(ord, lang, activeWhatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ak-btn-wa inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                      {ord.status === 'new' && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(ord)}
                          className="rounded-lg border border-[var(--ak-bad)]/40 text-[var(--ak-bad)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {subTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleAddAddress} className="ak-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ak-ink)]">
              {lang === 'hi' ? 'नया पता जोड़ें' : 'Add Saved Address'}
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder={lang === 'hi' ? 'लेबल (घर / दुकान)' : 'Label (Home/Shop)'}
                className="ak-input rounded-xl px-3 py-2 text-xs"
              />
              <input
                value={addrArea}
                onChange={(e) => setAddrArea(e.target.value)}
                placeholder={lang === 'hi' ? 'एरिया (उदा. Malpura)' : 'Area (e.g. Malpura)'}
                className="ak-input rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder={lang === 'hi' ? 'प्राप्तकर्ता का नाम' : 'Recipient Name'}
                className="ak-input rounded-xl px-3 py-2 text-xs"
                required
              />
              <input
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder={lang === 'hi' ? '10-अंक मोबाइल नंबर' : '10-digit Mobile'}
                className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num"
                required
              />
            </div>
            <textarea
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              rows={2}
              placeholder={lang === 'hi' ? 'मकान नंबर / गली / पूरा पता' : 'House No, Street, Full Address'}
              className="ak-input w-full rounded-xl px-3 py-2 text-xs"
              required
            />
            <input
              value={addrLandmark}
              onChange={(e) => setAddrLandmark(e.target.value)}
              placeholder={lang === 'hi' ? 'लैंडमार्क (वैकल्पिक)' : 'Landmark (optional)'}
              className="ak-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <button type="submit" className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">
              {lang === 'hi' ? 'पता सहेजें' : 'Save Address'}
            </button>
          </form>

          <div className="space-y-3">
            {addresses.length === 0 ? (
              <div className="ak-card rounded-2xl p-8 text-center text-xs text-[var(--ak-ink-muted)]">
                {lang === 'hi' ? 'कोई सेव्ड पता नहीं।' : 'No saved addresses yet.'}
              </div>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="ak-card rounded-2xl p-4 flex items-start justify-between gap-3">
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-[var(--ak-ink)]">
                      {a.label} · {a.recipientName}
                    </div>
                    <div className="text-[var(--ak-ink-muted)]">{a.street}, {a.area}</div>
                    {a.landmark && <div className="text-[var(--ak-ink-soft)]">{a.landmark}</div>}
                    <div className="font-mono-num text-[var(--ak-ink-soft)]">{a.phone}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteUserAddress(user.uid, a.id)}
                    aria-label="Delete address"
                    className="p-2 rounded-lg text-[var(--ak-bad)] hover:bg-[var(--ak-bad-soft)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Favorites Tab */}
      {subTab === 'favorites' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favProducts.length === 0 ? (
            <div className="ak-card rounded-2xl p-8 text-center text-xs text-[var(--ak-ink-muted)] sm:col-span-2 lg:col-span-3">
              {lang === 'hi' ? 'कोई पसंदीदा उत्पाद नहीं जोड़ा गया।' : 'No favorite products saved yet.'}
            </div>
          ) : (
            favProducts.map((p) => (
              <div key={p.id} className="ak-card rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-[var(--ak-ink)]">
                    {lang === 'hi' ? p.nameHi : p.nameEn}
                  </div>
                  <div className="text-xs font-mono-num text-[var(--ak-ink-soft)]">
                    {p.sku} · {formatINR(p.variants[0]?.price || 0)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleUserFavorite(user.uid, p.id, p.sku, true)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  aria-label="Remove favorite"
                >
                  <Heart className="w-4 h-4 fill-current" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile & Support Tab */}
      {subTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="ak-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ak-ink)]">
              {lang === 'hi' ? 'ग्राहक सहायता' : 'Customer Support'}
            </h2>
            <p className="text-xs text-[var(--ak-ink-muted)]">
              {BRAND_INFO.hubTitleHi} — {lang === 'hi' ? 'किसी भी ऑर्डर या डिलीवरी प्रश्न के लिए संपर्क करें।' : 'Reach our shop team directly for orders, bulk bookings, or delivery updates.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${BRAND_INFO.phone}`} className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold font-mono-num">
                <Phone className="w-3.5 h-3.5" /> {BRAND_INFO.phone}
              </a>
              <a href={`tel:${BRAND_INFO.phoneSecondary}`} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] px-4 py-2 text-xs font-semibold font-mono-num">
                <Phone className="w-3.5 h-3.5" /> {BRAND_INFO.phoneSecondary}
              </a>
              <a href={`https://wa.me/${activeWhatsapp}`} target="_blank" rel="noopener noreferrer" className="ak-btn-wa inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold">
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp {activeWhatsappDisplay}
              </a>
            </div>
          </div>

          <div className="ak-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ak-bad)]">
              {lang === 'hi' ? 'खाता हटाने का अनुरोध' : 'Request Account Deletion'}
            </h2>
            {delSubmitted ? (
              <div className="text-xs text-[var(--ak-ok)] font-medium">
                {lang === 'hi'
                  ? 'आपका अनुरोध एडमिन समीक्षा के लिए सुरक्षित कर दिया गया है।'
                  : 'Your deletion request has been logged for admin review.'}
              </div>
            ) : (
              <>
                <textarea
                  value={delReason}
                  onChange={(e) => setDelReason(e.target.value)}
                  rows={2}
                  placeholder={lang === 'hi' ? 'कारण (वैकल्पिक)' : 'Reason (optional)'}
                  className="ak-input w-full rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleDeletionRequest}
                  className="rounded-xl border border-[var(--ak-bad)]/40 text-[var(--ak-bad)] px-4 py-2 text-xs font-semibold hover:bg-[var(--ak-bad-soft)] cursor-pointer"
                >
                  {lang === 'hi' ? 'अनुरोध भेजें' : 'Submit Deletion Request'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setInvoiceOrder(null)}
        >
          <div
            className="ak-card w-full max-w-lg rounded-2xl p-6 space-y-4 bg-white text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h3 className="font-display text-lg font-bold">{BRAND_INFO.brandName}</h3>
                <p className="text-xs text-slate-600">कमल दूध भण्डार · मलपुरा, जगनेर रोड, आगरा</p>
                <p className="text-xs font-mono-num text-slate-600">Call: {BRAND_INFO.phone}, {BRAND_INFO.phoneSecondary} · WhatsApp: {activeWhatsappDisplay}</p>
              </div>
              <div className="text-right text-xs">
                <div className="font-mono-num font-bold">{invoiceOrder.orderNumber}</div>
                <div className="text-slate-600">{invoiceOrder.deliveryDate}</div>
              </div>
            </div>
            <div className="text-xs space-y-0.5">
              <div><strong>Customer:</strong> {invoiceOrder.customerName} ({invoiceOrder.customerPhone})</div>
              <div><strong>Address:</strong> {invoiceOrder.deliveryAddress}, {invoiceOrder.deliveryArea}</div>
              <div><strong>Slot:</strong> {invoiceOrder.deliverySlotLabel || invoiceOrder.deliverySlotId}</div>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-1.5">Item</th>
                  <th className="py-1.5 text-right">Qty</th>
                  <th className="py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((it, idx) => (
                  <tr key={idx} className="border-b border-slate-200">
                    <td className="py-1.5">{it.nameEn} ({it.variantLabel})</td>
                    <td className="py-1.5 text-right font-mono-num">{it.qty}</td>
                    <td className="py-1.5 text-right font-mono-num">{formatINR(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-xs space-y-1 text-right font-mono-num">
              <div>Subtotal: {formatINR(invoiceOrder.subtotal)}</div>
              {invoiceOrder.discountAmount > 0 && <div>Discount: -{formatINR(invoiceOrder.discountAmount)}</div>}
              <div>Delivery: {formatINR(invoiceOrder.deliveryCharge)}</div>
              <div className="text-sm font-bold pt-1 border-t">Total: {formatINR(invoiceOrder.total)}</div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Invoice
              </button>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
