import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Globe,
  Palette,
  QrCode,
  Receipt,
  Settings,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { AdminSuiteView } from './components/AdminSuiteView';
import { CartDrawer } from './components/CartDrawer';
import { KhataView } from './components/KhataView';
import { OrdersView } from './components/OrdersView';
import { PinLockGate } from './components/PinLockGate';
import { PosView } from './components/PosView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { QrMenuView } from './components/QrMenuView';
import { StorefrontView } from './components/StorefrontView';
import { createInitialSeedState, STORE_INFO } from './data/store';
import {
  AppDataState,
  CartItem,
  ComboDeal,
  DeliveryStatus,
  ExpenseRecord,
  KhataCustomer,
  Lang,
  LoyaltyMember,
  OrderRecord,
  PosBill,
  Product,
  StaffMember,
  StoreSettings,
  TabId,
  ThemeId,
  ToastMessage,
} from './types';
import {
  buildWhatsAppUrl,
  calculateCartTotals,
  calculateLoyaltyPointsEarned,
  copyMonthPattern,
  deductStockFromBill,
  formatINR,
  getStockStatus,
} from './utils/business';
import { fireConfetti } from './utils/confetti';
import { speakText } from './utils/speech';
import { loadAppState, saveAppState } from './utils/storage';

const PREFS_KEY = 'kdb_v5_ui_prefs';

const THEME_OPTIONS: { id: ThemeId; hi: string; en: string; swatch: string }[] = [
  { id: 'royal-blue', hi: 'ब्लू-गोल्ड', en: 'Blue-Gold', swatch: '#0F2B5B' },
  { id: 'royal-purple', hi: 'पर्पल-गोल्ड', en: 'Purple-Gold', swatch: '#441E72' },
  { id: 'light', hi: 'लाइट', en: 'Light', swatch: '#FAF9F6' },
  { id: 'dark', hi: 'डार्क', en: 'Dark', swatch: '#0D111A' },
];

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      return saved.lang === 'en' ? 'en' : 'hi';
    } catch {
      return 'hi';
    }
  });
  const [theme, setTheme] = useState<ThemeId>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (['royal-blue', 'royal-purple', 'light', 'dark'].includes(saved.theme)) {
        return saved.theme as ThemeId;
      }
      return 'royal-blue';
    } catch {
      return 'royal-blue';
    }
  });

  const [state, setState] = useState<AppDataState>(() => createInitialSeedState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('catalog');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimerRef = useRef<number[]>([]);

  // Apply theme & lang attributes to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    html.setAttribute('lang', lang);
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, theme }));
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, theme]);

  // Always start newly selected workspace tab cleanly at top
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  // Hydrate persistent state from IndexedDB / localStorage
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Mirror state updates to hybrid IndexedDB + localStorage
  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
  }, [state, hydrated]);

  // Cleanup toast timers
  useEffect(() => {
    const timers = toastTimerRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    toastTimerRef.current.push(timer);
  }, []);

  const { itemCount: cartCount } = useMemo(
    () => calculateCartTotals(cart, state.products),
    [cart, state.products]
  );

  const lowStockCount = useMemo(
    () => state.products.filter((p) => getStockStatus(p.stock, p.lowStockThreshold) !== 'in').length,
    [state.products]
  );

  // Cart Handlers
  const handleAddToCart = useCallback(
    (productId: string, qty = 1) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        notify(lang === 'hi' ? `${product.nameHi} स्टॉक में नहीं है` : `${product.nameEn} is out of stock`, 'warn');
        return;
      }
      setCart((prev) => {
        const found = prev.find((c) => c.productId === productId);
        if (found) return prev.map((c) => (c.productId === productId ? { ...c, qty: c.qty + qty } : c));
        return [...prev, { productId, qty }];
      });
      notify(
        lang === 'hi' ? `${product.nameHi} कार्ट में जोड़ा गया` : `Added ${product.nameEn} to cart`,
        'success'
      );
    },
    [state.products, lang, notify]
  );

  const handleAddCombo = useCallback(
    (combo: ComboDeal) => {
      setCart((prev) => {
        let next = [...prev];
        for (const item of combo.productIds) {
          const found = next.find((c) => c.productId === item.id);
          if (found) next = next.map((c) => (c.productId === item.id ? { ...c, qty: c.qty + item.qty } : c));
          else next.push({ productId: item.id, qty: item.qty });
        }
        return next;
      });
      notify(
        lang === 'hi' ? `${combo.titleHi} कार्ट में जोड़ा गया!` : `${combo.titleEn} added to cart!`,
        'success'
      );
      setCartOpen(true);
    },
    [lang, notify]
  );

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.productId === productId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const handlePlaceOrder = (payload: {
    customerName: string;
    customerPhone: string;
    deliverySlot: string;
    note: string;
  }): OrderRecord => {
    const { detailed, subtotal } = calculateCartTotals(cart, state.products);
    const order: OrderRecord = {
      id: `ord-${String(1001 + state.orders.length)}`,
      createdAt: new Date().toISOString(),
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deliverySlot: payload.deliverySlot,
      note: payload.note,
      items: detailed.map((d) => ({
        productId: d.product.id,
        nameHi: d.product.nameHi,
        nameEn: d.product.nameEn,
        unitPrice: d.product.price,
        qty: d.qty,
      })),
      total: subtotal,
      status: 'pending',
    };

    setState((prev) => ({
      ...prev,
      orders: [order, ...prev.orders],
      products: deductStockFromBill(
        prev.products,
        order.items.map((i) => ({
          productId: i.productId,
          sku: '',
          nameHi: i.nameHi,
          nameEn: i.nameEn,
          unitPrice: i.unitPrice,
          qty: i.qty,
        }))
      ),
    }));
    setCart([]);
    fireConfetti();
    notify(
      lang === 'hi' ? `ऑर्डर ${order.id.toUpperCase()} दर्ज हुआ!` : `Order ${order.id.toUpperCase()} placed!`,
      'success'
    );
    return order;
  };

  const handleShareProduct = async (product: Product) => {
    const text =
      lang === 'hi'
        ? `${STORE_INFO.nameHi} — ${product.nameHi} (${product.unitHi}): ${formatINR(product.price)}\nपता: ${STORE_INFO.addressHi}\nऑर्डर: ${STORE_INFO.phonePrimary}`
        : `${STORE_INFO.nameEn} — ${product.nameEn} (${product.unitEn}): ${formatINR(product.price)}\n${STORE_INFO.addressEn}\nOrder: ${STORE_INFO.phonePrimary}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.nameEn, text });
        return;
      } catch {
        // Fall through
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      notify(lang === 'hi' ? 'उत्पाद विवरण कॉपी हो गया' : 'Product details copied', 'success');
    } catch {
      window.open(buildWhatsAppUrl(STORE_INFO.whatsappPrimary, text), '_blank', 'noopener,noreferrer');
    }
  };

  const handleSpeak = (text: string) => {
    const ok = speakText(text, lang);
    if (!ok) {
      notify(lang === 'hi' ? 'इस ब्राउज़र में वॉइस रीडर उपलब्ध नहीं है' : 'Speech playback unavailable in this browser', 'warn');
    }
  };

  // Order Handlers
  const handleReorder = (order: OrderRecord) => {
    setCart((prev) => {
      let next = [...prev];
      for (const item of order.items) {
        const found = next.find((c) => c.productId === item.productId);
        if (found) next = next.map((c) => (c.productId === item.productId ? { ...c, qty: c.qty + item.qty } : c));
        else next.push({ productId: item.productId, qty: item.qty });
      }
      return next;
    });
    setCartOpen(true);
    notify(lang === 'hi' ? 'ऑर्डर आइटम कार्ट में जोड़ दिए गए' : 'Order items loaded into cart', 'success');
  };

  const handleOrderStatus = (orderId: string, status: OrderRecord['status']) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    }));
  };

  // Khata Handlers
  const handleKhataDay = (customerId: string, monthKey: string, day: number, status: DeliveryStatus) => {
    setState((prev) => ({
      ...prev,
      khataCustomers: prev.khataCustomers.map((c) => {
        if (c.id !== customerId) return c;
        const mData = { ...(c.calendar[monthKey] ?? {}) };
        mData[String(day)] = status;
        return { ...c, calendar: { ...c.calendar, [monthKey]: mData } };
      }),
    }));
  };

  const handleKhataFillMonth = (customerId: string, monthKey: string, status: DeliveryStatus) => {
    setState((prev) => ({
      ...prev,
      khataCustomers: prev.khataCustomers.map((c) => {
        if (c.id !== customerId) return c;
        const days: Record<string, DeliveryStatus> = {};
        if (status !== 0) {
          for (let d = 1; d <= 31; d++) days[String(d)] = status;
        }
        return { ...c, calendar: { ...c.calendar, [monthKey]: days } };
      }),
    }));
  };

  const handleKhataTogglePaid = (customerId: string, monthKey: string) => {
    setState((prev) => ({
      ...prev,
      khataCustomers: prev.khataCustomers.map((c) => {
        if (c.id !== customerId) return c;
        const paid = c.paidMonths.includes(monthKey)
          ? c.paidMonths.filter((m) => m !== monthKey)
          : [...c.paidMonths, monthKey];
        return { ...c, paidMonths: paid };
      }),
    }));
  };

  const handleAddKhataCustomer = (input: Omit<KhataCustomer, 'id' | 'calendar' | 'paidMonths'>) => {
    const duplicate = state.khataCustomers.some(
      (c) => c.phone.replace(/\D/g, '') === input.phone.replace(/\D/g, '')
    );
    if (duplicate) {
      return {
        ok: false,
        error: lang === 'hi' ? 'यह मोबाइल नंबर पहले से खाते में मौजूद है।' : 'A customer with this phone number already exists.',
      };
    }
    const newCust: KhataCustomer = {
      ...input,
      id: `kh-${Date.now()}`,
      calendar: {},
      paidMonths: [],
    };
    setState((prev) => ({ ...prev, khataCustomers: [newCust, ...prev.khataCustomers] }));
    return { ok: true };
  };

  const handleKhataCopyPrevMonth = (customerId: string, fromMonthKey: string, toMonthKey: string) => {
    setState((prev) => ({
      ...prev,
      khataCustomers: prev.khataCustomers.map((c) => {
        if (c.id !== customerId) return c;
        const copied = copyMonthPattern(c.calendar[fromMonthKey], toMonthKey);
        return { ...c, calendar: { ...c.calendar, [toMonthKey]: copied } };
      }),
    }));
  };

  const handleEditKhataCustomer = (
    customerId: string,
    patch: Pick<KhataCustomer, 'name' | 'address' | 'ratePerLiter' | 'defaultLiters'>
  ) => {
    setState((prev) => ({
      ...prev,
      khataCustomers: prev.khataCustomers.map((c) => (c.id === customerId ? { ...c, ...patch } : c)),
    }));
  };

  const handleDeleteKhataCustomer = (id: string) => {
    setState((prev) => ({ ...prev, khataCustomers: prev.khataCustomers.filter((c) => c.id !== id) }));
  };

  // POS Handler (with auto loyalty points when phone matches)
  const handleGenerateBill = (bill: PosBill) => {
    const cleanPhone = (bill.customerPhone || '').replace(/\D/g, '').slice(-10);
    const earned = calculateLoyaltyPointsEarned(bill.total);
    setState((prev) => ({
      ...prev,
      posBills: [bill, ...prev.posBills],
      products: deductStockFromBill(prev.products, bill.items),
      loyaltyMembers:
        cleanPhone.length === 10
          ? prev.loyaltyMembers.map((m) =>
              m.phone.replace(/\D/g, '').endsWith(cleanPhone)
                ? { ...m, points: m.points + earned, totalSpent: m.totalSpent + bill.total }
                : m
            )
          : prev.loyaltyMembers,
    }));
    fireConfetti();
  };

  // Admin Handlers
  const handleUpdateProduct = (productId: string, patch: Partial<Product>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
    }));
  };

  const handleAddProduct = (product: Product): { ok: boolean; error?: string } => {
    const duplicate = state.products.some((p) => p.sku.toUpperCase() === product.sku.toUpperCase());
    if (duplicate) {
      return {
        ok: false,
        error: lang === 'hi' ? `SKU ${product.sku} पहले से मौजूद है।` : `SKU ${product.sku} already exists.`,
      };
    }
    setState((prev) => ({ ...prev, products: [...prev.products, product] }));
    return { ok: true };
  };

  const handleAddExpense = (exp: Omit<ExpenseRecord, 'id'>) => {
    setState((prev) => ({ ...prev, expenses: [{ ...exp, id: `exp-${Date.now()}` }, ...prev.expenses] }));
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
  };

  const handleAddLoyalty = (m: Omit<LoyaltyMember, 'id'>) => {
    setState((prev) => ({ ...prev, loyaltyMembers: [{ ...m, id: `loy-${Date.now()}` }, ...prev.loyaltyMembers] }));
  };

  const handleUpdateLoyaltyPoints = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      loyaltyMembers: prev.loyaltyMembers.map((m) =>
        m.id === id ? { ...m, points: Math.max(0, m.points + delta) } : m
      ),
    }));
  };

  const handleAddStaff = (s: Omit<StaffMember, 'id' | 'attendance'>) => {
    setState((prev) => ({
      ...prev,
      staff: [{ ...s, id: `stf-${Date.now()}`, attendance: {} }, ...prev.staff],
    }));
  };

  const handleSetAttendance = (id: string, dateKey: string, status: 'present' | 'half' | 'absent') => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) =>
        s.id === id ? { ...s, attendance: { ...s.attendance, [dateKey]: status } } : s
      ),
    }));
  };

  const handleUpdateSettings = (patch: Partial<StoreSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const navItems: { id: TabId; hi: string; en: string }[] = [
    { id: 'catalog', hi: 'कैटलॉग', en: 'Catalog' },
    { id: 'orders', hi: 'मेरे ऑर्डर', en: 'Orders' },
    { id: 'khata', hi: 'दूध खाता', en: 'Khata' },
    { id: 'pos', hi: 'POS बिलिंग', en: 'POS' },
    { id: 'admin', hi: 'व्यापार सुइट', en: 'Admin' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--kdb-bg)] text-[var(--kdb-ink)]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-[56px] kdb-glass border-b border-[var(--kdb-border)] no-print">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className="font-display text-lg font-bold tracking-tight text-[var(--kdb-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'hi' ? STORE_INFO.nameHi : STORE_INFO.nameEn}
          </button>

          {/* Zone 2: Concise single-line desktop navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--kdb-ink-muted)]" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--kdb-ink)] font-semibold border-[var(--kdb-accent)]'
                      : 'border-transparent hover:text-[var(--kdb-ink)]'
                  }`}
                >
                  {lang === 'hi' ? item.hi : item.en}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={lang === 'hi' ? `कार्ट खोलें (${cartCount})` : `Open Cart (${cartCount})`}
              className="kdb-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{lang === 'hi' ? 'कार्ट' : 'Cart'}</span>
              <span className="font-mono-num">({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky Workspace Utility Strip (Language, 4 Themes, QR Studio, PWA Install) */}
      <div className="border-b border-[var(--kdb-border)] bg-[var(--kdb-bg-subtle)] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Bilingual toggle */}
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'hi' ? 'en' : 'hi'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface)] px-2.5 py-1.5 font-semibold text-[var(--kdb-ink)] hover:border-[var(--kdb-accent)] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--kdb-accent)]" />
              {lang === 'hi' ? 'हिन्दी / EN' : 'English / हि'}
            </button>

            {/* QR Menu shortcut */}
            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'qr'
                  ? 'kdb-btn-primary border-transparent'
                  : 'border-[var(--kdb-border)] bg-[var(--kdb-surface)] text-[var(--kdb-ink)] hover:border-[var(--kdb-accent)]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'QR मेनू' : 'QR Menu'}
            </button>

            <PWAInstallButton lang={lang} />
          </div>

          {/* 4-Theme Switcher */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Theme switcher">
            <Palette className="w-3.5 h-3.5 text-[var(--kdb-ink-soft)] hidden sm:block" />
            {THEME_OPTIONS.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  aria-pressed={active}
                  aria-label={`${lang === 'hi' ? t.hi : t.en} theme`}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--kdb-surface)] text-[var(--kdb-ink)] border border-[var(--kdb-accent)]'
                      : 'text-[var(--kdb-ink-muted)] border border-transparent hover:bg-[var(--kdb-surface)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-[var(--kdb-border-strong)] shrink-0"
                    style={{ backgroundColor: t.swatch }}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{lang === 'hi' ? t.hi : t.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'catalog' && (
          <StorefrontView
            lang={lang}
            products={state.products}
            onAddToCart={handleAddToCart}
            onAddCombo={handleAddCombo}
            onShareProduct={handleShareProduct}
            onSpeakText={handleSpeak}
            onNotify={notify}
            onJumpToTab={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            lang={lang}
            orders={state.orders}
            onReorder={handleReorder}
            onUpdateStatus={handleOrderStatus}
            onNotify={notify}
          />
        )}

        {activeTab === 'khata' && (
          <KhataView
            lang={lang}
            customers={state.khataCustomers}
            onUpdateCustomerDay={handleKhataDay}
            onFillMonth={handleKhataFillMonth}
            onCopyPrevMonth={handleKhataCopyPrevMonth}
            onTogglePaid={handleKhataTogglePaid}
            onAddCustomer={handleAddKhataCustomer}
            onEditCustomer={handleEditKhataCustomer}
            onDeleteCustomer={handleDeleteKhataCustomer}
            onNotify={notify}
          />
        )}

        {activeTab === 'qr' && (
          <QrMenuView
            lang={lang}
            products={state.products}
            upiId={state.settings.upiId}
            onNotify={notify}
          />
        )}

        {activeTab === 'pos' &&
          (ownerUnlocked ? (
            <PosView
              lang={lang}
              products={state.products}
              bills={state.posBills}
              loyaltyMembers={state.loyaltyMembers}
              settings={state.settings}
              onGenerateBill={handleGenerateBill}
              onNotify={notify}
            />
          ) : (
            <PinLockGate
              lang={lang}
              expectedPin={state.settings.pin}
              sectionLabel={lang === 'hi' ? 'POS बिलिंग' : 'POS Billing'}
              onUnlock={() => {
                setOwnerUnlocked(true);
                notify(lang === 'hi' ? 'मालिक पैनल अनलॉक हुआ' : 'Owner mode unlocked', 'success');
              }}
            />
          ))}

        {activeTab === 'admin' &&
          (ownerUnlocked ? (
            <AdminSuiteView
              lang={lang}
              state={state}
              onUpdateProduct={handleUpdateProduct}
              onAddProduct={handleAddProduct}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onAddLoyalty={handleAddLoyalty}
              onUpdateLoyaltyPoints={handleUpdateLoyaltyPoints}
              onAddStaff={handleAddStaff}
              onSetAttendance={handleSetAttendance}
              onUpdateSettings={handleUpdateSettings}
              onRestoreBackup={(next) => setState(next)}
              onLockNow={() => {
                setOwnerUnlocked(false);
                notify(lang === 'hi' ? 'पैनल लॉक हो गया' : 'Owner panel locked', 'info');
              }}
              onNotify={notify}
            />
          ) : (
            <PinLockGate
              lang={lang}
              expectedPin={state.settings.pin}
              sectionLabel={lang === 'hi' ? 'व्यापार सुइट व एडमिन पैनल' : 'Admin & Business Suite'}
              onUnlock={() => {
                setOwnerUnlocked(true);
                notify(lang === 'hi' ? 'मालिक पैनल अनलॉक हुआ' : 'Owner mode unlocked', 'success');
              }}
            />
          ))}
      </main>

      {/* Heritage Footer */}
      <footer className="border-t border-[var(--kdb-border)] bg-[var(--kdb-surface)] py-8 px-4 sm:px-6 mb-16 md:mb-0 no-print">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[var(--kdb-ink-muted)]">
          <div className="space-y-1.5">
            <div className="font-display text-base font-bold text-[var(--kdb-ink)]">
              {STORE_INFO.nameHi} · {STORE_INFO.nameEn}
            </div>
            <div>{lang === 'hi' ? `प्रोपराइटर: ${STORE_INFO.proprietorHi}` : `Proprietor: ${STORE_INFO.proprietorEn}`}</div>
            <div>{lang === 'hi' ? STORE_INFO.addressHi : STORE_INFO.addressEn}</div>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[var(--kdb-ink)]">
              {lang === 'hi' ? 'संपर्क व WhatsApp' : 'Contact & WhatsApp'}
            </div>
            <div className="font-mono-num">
              {STORE_INFO.phonePrimary} · {STORE_INFO.phoneSecondary}
            </div>
            <div>{lang === 'hi' ? STORE_INFO.hoursHi : STORE_INFO.hoursEn}</div>
          </div>
          <div className="space-y-1.5 md:text-right">
            <div className="font-semibold text-[var(--kdb-ink)]">{STORE_INFO.ecosystemEn}</div>
            <div className="font-mono-num">{STORE_INFO.website} · {STORE_INFO.techPhone}</div>
            <div>© {new Date().getFullYear()} {STORE_INFO.nameEn}</div>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Navigation (thumb-friendly, compact 60px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe kdb-glass border-t border-[var(--kdb-border)] grid grid-cols-5 items-center no-print"
      >
        {[
          { id: 'catalog', label: lang === 'hi' ? 'कैटलॉग' : 'Catalog', icon: <Store className="w-5 h-5" />, badge: 0, onClick: () => setActiveTab('catalog') },
          { id: 'cart', label: lang === 'hi' ? 'कार्ट' : 'Cart', icon: <ShoppingBag className="w-5 h-5" />, badge: cartCount, onClick: () => setCartOpen(true) },
          { id: 'khata', label: lang === 'hi' ? 'खाता' : 'Khata', icon: <BookOpen className="w-5 h-5" />, badge: state.khataCustomers.length, onClick: () => setActiveTab('khata') },
          { id: 'pos', label: 'POS', icon: <Receipt className="w-5 h-5" />, badge: 0, onClick: () => setActiveTab('pos') },
          { id: 'admin', label: lang === 'hi' ? 'एडमिन' : 'More', icon: <Settings className="w-5 h-5" />, badge: lowStockCount, onClick: () => setActiveTab('admin') },
        ].map((item) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[var(--kdb-accent-ink)]' : 'text-[var(--kdb-ink-muted)]'
              }`}
            >
              <span className="relative">
                {item.icon}
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--kdb-accent)] text-[#0D1B33] text-[9px] font-mono-num font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Cart Slide-Over Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        lang={lang}
        cart={cart}
        products={state.products}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onNotify={notify}
      />

      {/* Offline Status Indicator */}
      <OfflineIndicator lang={lang} />

      {/* Toast Notifications */}
      <div className="fixed bottom-20 md:bottom-5 right-4 z-50 space-y-2 max-w-xs w-full pointer-events-none no-print" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg border ${
              t.tone === 'success'
                ? 'bg-[var(--kdb-ok)] text-white border-transparent'
                : t.tone === 'error'
                ? 'bg-[var(--kdb-bad)] text-white border-transparent'
                : t.tone === 'warn'
                ? 'bg-amber-600 text-white border-transparent'
                : 'kdb-card text-[var(--kdb-ink)]'
            }`}
          >
            <span>{t.text}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}
