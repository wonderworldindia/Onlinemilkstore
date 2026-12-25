import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Globe,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  Palette,
  Phone,
  Plus,
  Printer,
  Search,
  Settings,
  ShoppingBag,
  Square,
  Store,
  Volume2,
  X,
} from 'lucide-react';
import { AssetManagerModal } from './components/AssetManagerModal';
import { DairyAdminView } from './components/DairyAdminView';
import { DairyCartDrawer } from './components/DairyCartDrawer';
import { PrintCatalogView } from './components/PrintCatalogView';
import { PromptsPackView } from './components/PromptsPackView';
import { BRAND_INFO, createInitialDairyState, DAIRY_CATEGORIES } from './data/dairyCatalog';
import {
  DairyCartItem,
  DairyCategoryId,
  DairyHubState,
  DairyProduct,
  DairyTab,
  Lang,
  ThemeMode,
  ToastItem,
} from './types/dairy';
import {
  buildDairyItemShareUrl,
  calculateDairyCart,
  DairySortKey,
  filterAndSortProducts,
  formatINR,
  getActiveVariant,
  getCategoryCounts,
} from './utils/dairyHub';
import { speakNarration, stopNarration } from './utils/dairySpeech';

const STATE_KEY = 'apna_kirana_dairy_hub_v6';
const CART_KEY = 'apna_kirana_dairy_cart_v6';
const PREFS_KEY = 'apna_kirana_dairy_prefs_v6';

const THEMES: { id: ThemeMode; hi: string; en: string; swatch: string }[] = [
  { id: 'blue-purple', hi: 'ब्लू-पर्पल', en: 'Blue-Purple', swatch: '#3B2B98' },
  { id: 'royal-blue', hi: 'रॉयल ब्लू', en: 'Royal Blue', swatch: '#0E3473' },
  { id: 'light', hi: 'लाइट', en: 'Light', swatch: '#FAF9F6' },
  { id: 'dark', hi: 'डार्क', en: 'Dark', swatch: '#0B1020' },
];

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      return p.lang === 'en' ? 'en' : 'hi';
    } catch {
      return 'hi';
    }
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (['blue-purple', 'royal-blue', 'light', 'dark'].includes(p.theme)) return p.theme as ThemeMode;
      return 'blue-purple';
    } catch {
      return 'blue-purple';
    }
  });
  const [speechRate, setSpeechRate] = useState<number>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      const r = Number(p.speechRate);
      return Number.isFinite(r) && r >= 0.6 && r <= 1.5 ? r : 1.0;
    } catch {
      return 1.0;
    }
  });

  const [state, setState] = useState<DairyHubState>(() => {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DairyHubState;
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default 30-item catalog
    }
    return createInitialDairyState();
  });

  const [cart, setCart] = useState<DairyCartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore corrupt cart cache
    }
    return [];
  });

  const [tab, setTab] = useState<DairyTab>('catalog');
  const [category, setCategory] = useState<'all' | DairyCategoryId>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<DairySortKey>('featured');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [assetProductId, setAssetProductId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<number[]>([]);

  // Apply theme & lang to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    html.setAttribute('lang', lang);
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, theme, speechRate }));
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, theme, speechRate]);

  // Persist catalog & cart in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors (e.g. if user uploads very large photos)
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      stopNarration();
    };
  }, []);

  const notify = useCallback((text: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3000);
    toastTimers.current.push(timer);
  }, []);

  const catCounts = useMemo(() => getCategoryCounts(state.products), [state.products]);
  const visibleProducts = useMemo(
    () => filterAndSortProducts(state.products, category, search, sortBy, lang),
    [state.products, category, search, sortBy, lang]
  );
  const { itemCount: cartCount } = useMemo(
    () => calculateDairyCart(cart, state.products),
    [cart, state.products]
  );

  const activeAssetProduct = useMemo(
    () => state.products.find((p) => p.id === assetProductId) ?? null,
    [state.products, assetProductId]
  );

  const handleSpeak = (text: string) => {
    const ok = speakNarration(
      text,
      lang,
      speechRate,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
    if (!ok) {
      notify(
        lang === 'hi'
          ? 'इस ब्राउज़र में वॉइस नैरेशन उपलब्ध नहीं है।'
          : 'Speech narration is not supported in this browser.',
        'warn'
      );
    }
  };

  const handleAddToCart = (product: DairyProduct) => {
    if (!product.inStock) {
      notify(lang === 'hi' ? 'यह उत्पाद अभी उपलब्ध नहीं है' : 'This item is currently out of stock', 'warn');
      return;
    }
    const variant = getActiveVariant(product, selectedVariants[product.id]);
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === product.id && c.variantId === variant.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { productId: product.id, variantId: variant.id, qty: 1 }];
    });
    notify(
      lang === 'hi'
        ? `${product.nameHi} (${variant.labelHi}) कार्ट में जोड़ा गया`
        : `Added ${product.nameEn} (${variant.labelEn}) to cart`,
      'success'
    );
  };

  const handleUpdateCartQty = (productId: string, variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.productId === productId && c.variantId === variantId ? { ...c, qty: c.qty + delta } : c
        )
        .filter((c) => c.qty > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, variantId: string) => {
    setCart((prev) => prev.filter((c) => !(c.productId === productId && c.variantId === variantId)));
  };

  const handleUpdateImage = (productId: string, customImage: string | undefined) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      products: prev.products.map((p) => (p.id === productId ? { ...p, customImage } : p)),
    }));
  };

  const handleUpdateVariantPrice = (productId: string, variantId: string, price: number) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      products: prev.products.map((p) =>
        p.id === productId
          ? { ...p, variants: p.variants.map((v) => (v.id === variantId ? { ...v, price } : v)) }
          : p
      ),
    }));
  };

  const handleToggleStock = (productId: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      products: prev.products.map((p) => (p.id === productId ? { ...p, inStock: !p.inStock } : p)),
    }));
  };

  const handleToggleFeatured = (productId: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      products: prev.products.map((p) => (p.id === productId ? { ...p, featured: !p.featured } : p)),
    }));
  };

  const handleAddProduct = (product: DairyProduct) => {
    const exists = state.products.some((p) => p.sku.toUpperCase() === product.sku.toUpperCase());
    if (exists) {
      return { ok: false, error: `SKU ${product.sku} already exists.` };
    }
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      products: [...prev.products, product],
    }));
    return { ok: true };
  };

  const handleDeleteProduct = (productId: string) => {
    setState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      products: prev.products.filter((p) => p.id !== productId),
    }));
  };

  const navItems: { id: DairyTab; hi: string; en: string }[] = [
    { id: 'catalog', hi: 'कैटलॉग (30)', en: 'Catalog' },
    { id: 'prompts', hi: 'HD प्रॉम्प्ट्स', en: 'Image Prompts' },
    { id: 'print', hi: 'PDF प्रिंट', en: 'Catalog PDF' },
    { id: 'admin', hi: 'एडमिन व रेट्स', en: 'Admin' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ak-bg)] text-[var(--ak-ink)]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-[56px] ak-glass border-b border-[var(--ak-border)] no-print">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className="font-display text-lg font-bold tracking-tight text-[var(--ak-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {BRAND_INFO.brandName}
          </button>

          {/* Zone 2: Concise single-line desktop nav links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--ak-ink-muted)]"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--ak-ink)] font-semibold border-[var(--ak-gold)]'
                      : 'border-transparent hover:text-[var(--ak-ink)]'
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
              className="ak-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{lang === 'hi' ? 'कार्ट' : 'Cart'}</span>
              <span className="font-mono-num">({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky Workspace Utility Bar: Language, Speech Speed, Standalone Export & 4-Theme Switcher */}
      <div className="border-b border-[var(--ak-border)] bg-[var(--ak-bg-subtle)] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'hi' ? 'en' : 'hi'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] px-2.5 py-1.5 font-semibold text-[var(--ak-ink)] hover:border-[var(--ak-gold)] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--ak-brand-secondary)]" />
              {lang === 'hi' ? 'हिन्दी / EN' : 'English / हि'}
            </button>

            {/* Speech Speed Control (Zero Autoplay) */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] px-2.5 py-1">
              <Volume2 className="w-3.5 h-3.5 text-[var(--ak-brand)] shrink-0" />
              <label htmlFor="speech-rate" className="text-[11px] font-medium text-[var(--ak-ink-muted)] whitespace-nowrap">
                {speechRate.toFixed(1)}x
              </label>
              <input
                id="speech-rate"
                type="range"
                min="0.7"
                max="1.4"
                step="0.1"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                aria-label="Narration speed"
                className="w-16 accent-[var(--ak-brand-secondary)] cursor-pointer"
              />
              {isSpeaking && (
                <button
                  type="button"
                  onClick={() => {
                    stopNarration();
                    setIsSpeaking(false);
                  }}
                  aria-label="Stop narration"
                  className="p-0.5 text-[var(--ak-bad)] cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
              )}
            </div>

            <a
              href={`${import.meta.env.BASE_URL}apna-kirana-standalone.html`}
              download="index.html"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--ak-gold)] bg-[var(--ak-gold-soft)] text-[var(--ak-gold-ink)] px-2.5 py-1.5 font-semibold whitespace-nowrap shrink-0"
            >
              {lang === 'hi' ? 'GitHub HTML डाउनलोड' : 'Download Standalone HTML'}
            </a>
          </div>

          {/* 4-Theme Switcher */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Theme switcher">
            <Palette className="w-3.5 h-3.5 text-[var(--ak-ink-soft)] hidden sm:block" />
            {THEMES.map((t) => {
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
                      ? 'bg-[var(--ak-surface)] text-[var(--ak-ink)] border border-[var(--ak-gold)]'
                      : 'text-[var(--ak-ink-muted)] border border-transparent hover:bg-[var(--ak-surface)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-[var(--ak-border-strong)] shrink-0"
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

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {tab === 'catalog' && (
          <div className="space-y-8">
            {/* Hero Section */}
            <section className="ak-hero-surface rounded-2xl overflow-hidden text-white shadow-lg no-print">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium tracking-wide text-[#F9D984]">
                      {BRAND_INFO.poweredBy} · {lang === 'hi' ? BRAND_INFO.guideHi : BRAND_INFO.guideEn}
                    </p>
                    <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
                      {lang === 'hi'
                        ? BRAND_INFO.hubTitleHi
                        : BRAND_INFO.hubTitleEn}
                    </h1>
                    <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                      {lang === 'hi'
                        ? '5 श्रेणियों में 30 शुद्ध डेयरी उत्पाद — लाइव पैक-साइज रेट, हिन्दी/English वॉइस जानकारी, HD एसेट प्रॉम्प्ट मैनेजर और सीधा WhatsApp ऑर्डर।'
                        : '30 fresh dairy products across 5 categories with live pack-size variant pricing, bilingual touch-to-speak narration, HD asset prompt manager, and direct WhatsApp ordering.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={`https://wa.me/${BRAND_INFO.whatsapp}?text=${encodeURIComponent(
                        lang === 'hi'
                          ? `नमस्ते ${BRAND_INFO.hubTitleHi}, मुझे डेयरी उत्पाद ऑर्डर करने हैं।`
                          : `Hello ${BRAND_INFO.hubTitleEn}, I would like to order fresh dairy products.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ak-btn-wa inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {lang === 'hi' ? 'WhatsApp ऑर्डर' : 'Order on WhatsApp'}
                    </a>
                    <a
                      href={`tel:${BRAND_INFO.phone}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-4 h-4" />
                      <span className="font-mono-num">{BRAND_INFO.phone}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeak(
                          lang === 'hi'
                            ? `${BRAND_INFO.hubTitleHi} में आपका स्वागत है। ${BRAND_INFO.poweredBy}, ${BRAND_INFO.guideHi}। यहाँ 5 श्रेणियों में 30 ताज़ा डेयरी उत्पाद उपलब्ध हैं।`
                            : `Welcome to ${BRAND_INFO.hubTitleEn}, ${BRAND_INFO.poweredBy}, ${BRAND_INFO.guideEn}. Browse 30 fresh dairy items across 5 categories and order directly on WhatsApp.`
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      {lang === 'hi' ? 'सुनें' : 'Listen'}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 relative h-[200px] sm:h-[260px] lg:h-auto lg:min-h-full">
                  <img
                    src={BRAND_INFO.heroImage}
                    alt={BRAND_INFO.hubTitleEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = state.products[0]?.fallbackSvg || '';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#14276B]/60 lg:via-transparent" />
                </div>
              </div>
            </section>

            {/* 4-Column Quick Overview Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 no-print">
              {[
                {
                  label: lang === 'hi' ? 'कुल उत्पाद' : 'Total Catalog',
                  value: `${state.products.length}`,
                  sub: lang === 'hi' ? '5 डेयरी श्रेणियाँ' : '5 dairy categories',
                  onClick: () => document.getElementById('hub-catalog')?.scrollIntoView({ behavior: 'smooth' }),
                },
                {
                  label: lang === 'hi' ? 'प्रीमियम / गोल्ड' : 'Featured Picks',
                  value: `${state.products.filter((p) => p.featured).length}`,
                  sub: lang === 'hi' ? 'ताज़ा चयनित आइटम' : 'Curated bestsellers',
                  onClick: () => {
                    setCategory('all');
                    setSortBy('featured');
                    document.getElementById('hub-catalog')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
                {
                  label: lang === 'hi' ? 'HD प्रॉम्प्ट पैक' : 'HD Asset Studio',
                  value: `${state.products.length}`,
                  sub: lang === 'hi' ? 'बदलें व एक्सपोर्ट करें' : 'Swap & export prompts',
                  onClick: () => setTab('prompts'),
                },
                {
                  label: lang === 'hi' ? 'रेट लिस्ट व बैकअप' : 'PDF & Admin',
                  value: 'A4 PDF',
                  sub: lang === 'hi' ? 'UP/आगरा बाज़ार भाव' : 'UP/Agra market rates',
                  onClick: () => setTab('admin'),
                },
              ].map((kpi) => (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={kpi.onClick}
                  className="ak-card rounded-xl p-4 text-left hover:border-[var(--ak-gold)] transition cursor-pointer"
                >
                  <div className="text-xs text-[var(--ak-ink-muted)]">{kpi.label}</div>
                  <div className="mt-1 text-xl font-bold font-mono-num text-[var(--ak-ink)]">{kpi.value}</div>
                  <div className="mt-0.5 text-xs text-[var(--ak-ink-soft)]">{kpi.sub}</div>
                </button>
              ))}
            </section>

            {/* Search, Sort & 5 Category Filter Tabs */}
            <section id="hub-catalog" className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-xl">
                  <Search className="w-4 h-4 text-[var(--ak-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label={lang === 'hi' ? 'उत्पाद खोजें' : 'Search dairy products'}
                    placeholder={
                      lang === 'hi'
                        ? 'दूध, पनीर, चीज़, घी, लस्सी या SKU खोजें...'
                        : 'Search milk, paneer, cheese, ghee, lassi or SKU...'
                    }
                    className="ak-input w-full rounded-xl pl-10 pr-10 py-2.5 text-sm"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label={lang === 'hi' ? 'खोज साफ करें' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ak-ink-soft)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <ArrowUpDown className="w-4 h-4 text-[var(--ak-ink-soft)]" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as DairySortKey)}
                    aria-label={lang === 'hi' ? 'क्रमबद्ध करें' : 'Sort catalog'}
                    className="ak-input rounded-xl px-3 py-2 text-sm cursor-pointer"
                  >
                    <option value="featured">{lang === 'hi' ? 'प्रीमियम पहले' : 'Featured First'}</option>
                    <option value="price-asc">{lang === 'hi' ? 'कीमत: कम से ज़्यादा' : 'Price: Low to High'}</option>
                    <option value="price-desc">{lang === 'hi' ? 'कीमत: ज़्यादा से कम' : 'Price: High to Low'}</option>
                    <option value="name">{lang === 'hi' ? 'नाम के अनुसार' : 'Name (A–Z)'}</option>
                    <option value="sku">SKU (AKD-001..030)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    category === 'all'
                      ? 'ak-btn-primary'
                      : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)] hover:text-[var(--ak-ink)]'
                  }`}
                >
                  {lang === 'hi' ? `सभी (${catCounts.all})` : `All Items (${catCounts.all})`}
                </button>
                {DAIRY_CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                        active
                          ? 'ak-btn-primary'
                          : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)] hover:text-[var(--ak-ink)]'
                      }`}
                    >
                      {lang === 'hi'
                        ? `${cat.shortHi} (${catCounts[cat.id]})`
                        : `${cat.shortEn} (${catCounts[cat.id]})`}
                    </button>
                  );
                })}
              </div>

              {/* 30-Product Catalog Grid */}
              {visibleProducts.length === 0 ? (
                <div className="ak-card rounded-2xl p-10 text-center space-y-3">
                  <ShoppingBag className="w-8 h-8 mx-auto text-[var(--ak-ink-soft)]" />
                  <h3 className="text-base font-bold text-[var(--ak-ink)]">
                    {lang === 'hi' ? 'कोई उत्पाद नहीं मिला' : 'No matching products found'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategory('all');
                    }}
                    className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'hi' ? 'सभी 30 उत्पाद दिखाएँ' : 'Show All 30 Products'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleProducts.map((product) => {
                    const activeVar = getActiveVariant(product, selectedVariants[product.id]);
                    const imgSrc =
                      product.customImage ||
                      (!imgErrors[product.id] && product.photoUrl) ||
                      product.fallbackSvg;
                    const speakText =
                      lang === 'hi'
                        ? `${product.nameHi}. ${product.descHi} पैक साइज ${activeVar.labelHi}, कीमत ${activeVar.price} रुपये।`
                        : `${product.nameEn}. ${product.descEn} Pack size ${activeVar.labelEn}, price ${activeVar.price} rupees.`;

                    return (
                      <article
                        key={product.id}
                        className={`ak-card rounded-2xl overflow-hidden flex flex-col transition duration-200 hover:-translate-y-0.5 ${
                          product.featured ? 'ring-1 ring-[var(--ak-gold)]/55' : ''
                        }`}
                      >
                        <div className="aspect-[4/3] w-full bg-[var(--ak-surface-alt)] overflow-hidden relative">
                          <img
                            src={imgSrc}
                            alt={lang === 'hi' ? product.nameHi : product.nameEn}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() => setImgErrors((prev) => ({ ...prev, [product.id]: true }))}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="p-4 flex-1 flex flex-col gap-3">
                          {/* Quiet unboxed metadata line */}
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--ak-ink-soft)]">
                            <span className="font-mono-num">
                              {product.sku}
                              {product.featured && (
                                <span className="text-[var(--ak-gold-ink)] font-semibold">
                                  {' '}· {lang === 'hi' ? 'प्रीमियम' : 'Featured'}
                                </span>
                              )}
                            </span>
                            <span
                              className={
                                product.inStock
                                  ? 'text-[var(--ak-ok)] font-semibold'
                                  : 'text-[var(--ak-bad)] font-semibold'
                              }
                            >
                              {product.inStock
                                ? lang === 'hi' ? 'उपलब्ध' : 'In Stock'
                                : lang === 'hi' ? 'समाप्त' : 'Out'}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-base font-bold text-[var(--ak-ink)] leading-snug">
                              {lang === 'hi' ? product.nameHi : product.nameEn}
                            </h3>
                            <p className="text-xs text-[var(--ak-ink-muted)] line-clamp-2 leading-relaxed">
                              {lang === 'hi' ? product.descHi : product.descEn}
                            </p>
                          </div>

                          {/* Interactive Variant / Pack-Size Selector */}
                          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Pack size for ${product.nameEn}`}>
                            {product.variants.map((v) => {
                              const isSelected = v.id === activeVar.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedVariants((prev) => ({ ...prev, [product.id]: v.id }))
                                  }
                                  aria-pressed={isSelected}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                                    isSelected
                                      ? 'ak-btn-purple border-transparent'
                                      : 'border-[var(--ak-border)] bg-[var(--ak-surface-alt)] text-[var(--ak-ink-muted)] hover:text-[var(--ak-ink)]'
                                  }`}
                                >
                                  {lang === 'hi' ? v.labelHi : v.labelEn}
                                </button>
                              );
                            })}
                          </div>

                          <div className="mt-auto pt-3 border-t border-[var(--ak-border)] space-y-2.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold font-mono-num text-[var(--ak-ink)]">
                                  {formatINR(activeVar.price)}
                                </span>
                                {activeVar.mrp && activeVar.mrp > activeVar.price && (
                                  <span className="text-xs font-mono-num line-through text-[var(--ak-ink-soft)]">
                                    {formatINR(activeVar.mrp)}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-[var(--ak-ink-soft)] truncate">
                                {product.containerLabel}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!product.inStock}
                                onClick={() => handleAddToCart(product)}
                                aria-label={
                                  lang === 'hi'
                                    ? `${product.nameHi} (${activeVar.labelHi}) कार्ट में जोड़ें`
                                    : `Add ${product.nameEn} (${activeVar.labelEn}) to cart`
                                }
                                className={`ak-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                  !product.inStock ? 'opacity-45 cursor-not-allowed' : ''
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                {lang === 'hi' ? 'कार्ट में जोड़ें' : 'Add to Cart'}
                              </button>
                              <a
                                href={buildDairyItemShareUrl(product, activeVar, lang)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`WhatsApp share ${product.nameEn}`}
                                title={lang === 'hi' ? 'WhatsApp पर शेयर / ऑर्डर करें' : 'Share or order on WhatsApp'}
                                className="ak-btn-wa inline-flex items-center justify-center rounded-xl p-2 shrink-0"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleSpeak(speakText)}
                                aria-label={`Speak ${product.nameEn}`}
                                title={lang === 'hi' ? 'सुनें' : 'Touch to speak'}
                                className="inline-flex items-center justify-center rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-2 text-[var(--ak-ink-muted)] hover:text-[var(--ak-ink)] cursor-pointer shrink-0"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setAssetProductId(product.id)}
                                aria-label={`HD image manager for ${product.nameEn}`}
                                title={lang === 'hi' ? 'HD इमेज प्रॉम्प्ट / बदलें' : 'Image Prompt / Swap HD Photo'}
                                className="inline-flex items-center justify-center rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-2 text-[var(--ak-brand-secondary)] hover:border-[var(--ak-gold)] cursor-pointer shrink-0"
                              >
                                <ImageIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'prompts' && (
          <PromptsPackView
            lang={lang}
            products={state.products}
            onOpenAssetModal={(p) => setAssetProductId(p.id)}
            onNotify={notify}
          />
        )}

        {tab === 'print' && (
          <PrintCatalogView
            lang={lang}
            products={state.products}
            onBack={() => setTab('catalog')}
          />
        )}

        {tab === 'admin' && (
          <DairyAdminView
            lang={lang}
            state={state}
            onUpdateVariantPrice={handleUpdateVariantPrice}
            onToggleStock={handleToggleStock}
            onToggleFeatured={handleToggleFeatured}
            onAddProduct={handleAddProduct}
            onDeleteProduct={handleDeleteProduct}
            onOpenAssetModal={(p) => setAssetProductId(p.id)}
            onImportState={(next) => setState(next)}
            onResetDefaults={() => setState(createInitialDairyState())}
            onOpenPrintView={() => setTab('print')}
            onNotify={notify}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--ak-border)] bg-[var(--ak-surface)] py-8 px-4 sm:px-6 mb-16 md:mb-0 no-print">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[var(--ak-ink-muted)]">
          <div className="space-y-1.5">
            <div className="font-display text-base font-bold text-[var(--ak-ink)]">
              {BRAND_INFO.hubTitleEn}
            </div>
            <div>{BRAND_INFO.poweredBy}</div>
            <div>{lang === 'hi' ? BRAND_INFO.guideHi : BRAND_INFO.guideEn}</div>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-[var(--ak-ink)]">
              {lang === 'hi' ? 'संपर्क व WhatsApp ऑर्डर' : 'Contact & WhatsApp Orders'}
            </div>
            <div className="flex items-center gap-1.5 font-mono-num">
              <Phone className="w-3.5 h-3.5" />
              <span>+91 {BRAND_INFO.phone}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>{BRAND_INFO.email}</span>
            </div>
          </div>
          <div className="space-y-1.5 md:text-right">
            <div className="font-semibold text-[var(--ak-ink)]">{BRAND_INFO.regionEn}</div>
            <div className="font-mono-num">{BRAND_INFO.website}</div>
            <div>© {new Date().getFullYear()} {BRAND_INFO.brandName} · Offline-First PWA</div>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Navigation (60px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe ak-glass border-t border-[var(--ak-border)] grid grid-cols-5 items-center no-print"
      >
        {[
          { id: 'catalog', label: lang === 'hi' ? 'कैटलॉग' : 'Catalog', icon: <Store className="w-5 h-5" />, badge: 0, onClick: () => setTab('catalog') },
          { id: 'prompts', label: lang === 'hi' ? 'प्रॉम्प्ट' : 'Prompts', icon: <ImageIcon className="w-5 h-5" />, badge: 0, onClick: () => setTab('prompts') },
          { id: 'cart', label: lang === 'hi' ? 'कार्ट' : 'Cart', icon: <ShoppingBag className="w-5 h-5" />, badge: cartCount, onClick: () => setCartOpen(true) },
          { id: 'print', label: 'PDF', icon: <Printer className="w-5 h-5" />, badge: 0, onClick: () => setTab('print') },
          { id: 'admin', label: lang === 'hi' ? 'एडमिन' : 'Admin', icon: <Settings className="w-5 h-5" />, badge: 0, onClick: () => setTab('admin') },
        ].map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[var(--ak-brand)]' : 'text-[var(--ak-ink-muted)]'
              }`}
            >
              <span className="relative">
                {item.icon}
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--ak-gold)] text-[#111834] text-[9px] font-mono-num font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      <AssetManagerModal
        product={activeAssetProduct}
        lang={lang}
        onClose={() => setAssetProductId(null)}
        onUpdateImage={handleUpdateImage}
        onNotify={notify}
      />

      <DairyCartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        lang={lang}
        cart={cart}
        products={state.products}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onNotify={notify}
      />

      {/* Toast Stack */}
      <div
        className="fixed bottom-20 md:bottom-5 right-4 z-50 space-y-2 max-w-xs w-full pointer-events-none no-print"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold shadow-lg border ${
              t.tone === 'success'
                ? 'bg-[var(--ak-ok)] text-white border-transparent'
                : t.tone === 'error'
                ? 'bg-[var(--ak-bad)] text-white border-transparent'
                : t.tone === 'warn'
                ? 'bg-amber-600 text-white border-transparent'
                : 'ak-card text-[var(--ak-ink)]'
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
