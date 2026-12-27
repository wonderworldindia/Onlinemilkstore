import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Globe,
  Heart,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  Package,
  Palette,
  Phone,
  Plus,
  Search,
  Share2,
  Settings,
  ShoppingBag,
  Square,
  Store,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { AdminErpView } from './components/AdminErpView';
import { AssetManagerModal } from './components/AssetManagerModal';
import { CustomerPortalView } from './components/CustomerPortalView';
import { DairyCartDrawer } from './components/DairyCartDrawer';
import { ImagesPanelView } from './components/ImagesPanelView';
import { PrintCatalogView } from './components/PrintCatalogView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { PromptsPackView } from './components/PromptsPackView';
import { OfflineIndicator, PWAInstallButton, PWAUpdateBanner } from './components/PWAInstallButton';
import { useAuth } from './context/AuthContext';
import {
  BRAND_INFO,
  createInitialDairyState,
  DAIRY_CATEGORIES,
  normalizeAssetUrl,
} from './data/dairyCatalog';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  createCloudOrder,
  subscribeDeliverySlots,
  subscribePublicProducts,
  subscribeStoreSettings,
  subscribeUserAddresses,
  subscribeUserFavorites,
  subscribeUserOrders,
  toggleUserFavorite,
} from './services/firestoreErp';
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
  CloudOrder,
  DeliverySlotConfig,
  FavoriteRecord,
  OfflinePendingOrder,
  SavedAddress,
  StoreSettingsConfig,
} from './types/erp';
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
import {
  DEFAULT_DELIVERY_SLOTS,
  DEFAULT_STORE_SETTINGS,
  formatWhatsappDisplay,
  resolveActiveWhatsapp,
} from './utils/erp';
import {
  canSellProduct,
  createEmptyInventoryLedgerState,
  InventoryLedgerState,
} from './utils/inventory';

const STATE_KEY = 'apna_kirana_dairy_hub_v6';
const CART_KEY = 'apna_kirana_dairy_cart_v6';
const PREFS_KEY = 'apna_kirana_dairy_prefs_v6';
const QUEUE_KEY = 'kdb_offline_order_queue_v2';
const INVENTORY_LEDGER_KEY = 'kdb_inventory_ledger_v2';

const THEMES: { id: ThemeMode; hi: string; en: string; swatch: string }[] = [
  { id: 'royal-blue', hi: 'रॉयल ब्लू', en: 'Blue & White', swatch: '#0E3473' },
  { id: 'blue-purple', hi: 'ब्लू-पर्पल', en: 'Royal Indigo', swatch: '#3B2B98' },
  { id: 'light', hi: 'लाइट', en: 'Light', swatch: '#FAF9F6' },
  { id: 'dark', hi: 'डार्क', en: 'Dark', swatch: '#0B1020' },
];

export default function App() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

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
      return 'royal-blue';
    } catch {
      return 'royal-blue';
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
    const initial = createInitialDairyState();
    const initialById = new Map(initial.products.map((p) => [p.id, p]));
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DairyHubState;
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          const mergedProducts = parsed.products.map((p) => {
            const fresh = initialById.get(p.id);
            if (!fresh) return p;
            return {
              ...p,
              photoUrl: fresh.photoUrl || normalizeAssetUrl(p.photoUrl),
              fallbackSvg: fresh.fallbackSvg,
            };
          });
          return { ...parsed, products: mergedProducts };
        }
      }
    } catch {
      // Fallback to default 30-item catalog
    }
    return initial;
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

  const [offlineQueue, setOfflineQueue] = useState<OfflinePendingOrder[]>(() => {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [inventoryLedger, setInventoryLedger] = useState<InventoryLedgerState>(() => {
    try {
      const raw = localStorage.getItem(INVENTORY_LEDGER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InventoryLedgerState;
        if (parsed && parsed.entries && Array.isArray(parsed.movements)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to empty unverified ledger (never fabricate stock/expiry)
    }
    return createEmptyInventoryLedgerState();
  });

  // Cloud-synced ERP state
  const [deliverySlots, setDeliverySlots] = useState<DeliverySlotConfig[]>(
    DEFAULT_DELIVERY_SLOTS as DeliverySlotConfig[]
  );
  const [storeSettings, setStoreSettings] = useState<
    StoreSettingsConfig | Omit<StoreSettingsConfig, 'updatedAt'>
  >(DEFAULT_STORE_SETTINGS);
  const [userOrders, setUserOrders] = useState<CloudOrder[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);

  const [tab, setTab] = useState<DairyTab>('catalog');
  const [category, setCategory] = useState<'all' | DairyCategoryId>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<DairySortKey>('featured');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [assetProductId, setAssetProductId] = useState<string | null>(null);
  const [detailProductId, setDetailProductId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<number[]>([]);

  const notify = useCallback((text: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3200);
    toastTimers.current.push(timer);
  }, []);

  const handleShareApp = useCallback(async () => {
    const shareData = {
      title: BRAND_INFO.hubTitleEn,
      text:
        lang === 'hi'
          ? 'कमल दूध भण्डार का ऑनलाइन डेयरी कैटलॉग देखें और आसानी से ऑर्डर करें।'
          : 'Explore the Kamal Doodh Bhandar online dairy catalogue and order easily.',
      url: `${window.location.origin}${window.location.pathname}`,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        notify(lang === 'hi' ? 'शेयर नहीं हो पाया। दोबारा कोशिश करें।' : 'Could not share. Please try again.', 'error');
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(shareData.url);
      notify(lang === 'hi' ? 'ऐप लिंक कॉपी हो गया। अब WhatsApp पर शेयर करें।' : 'App link copied. Share it on WhatsApp.', 'success');
    } catch {
      notify(lang === 'hi' ? 'लिंक कॉपी नहीं हो पाया।' : 'Could not copy the app link.', 'error');
    }
  }, [lang, notify]);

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

  // Persist local catalog cache, cart & offline order queue
  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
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
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // Ignore
    }
  }, [offlineQueue]);

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORY_LEDGER_KEY, JSON.stringify(inventoryLedger));
    } catch {
      // Ignore
    }
  }, [inventoryLedger]);

  // Live Firestore public subscriptions (falls back silently to bundled 30 items if empty/offline)
  useEffect(() => {
    const initialById = new Map(createInitialDairyState().products.map((p) => [p.id, p]));
    const unsubProducts = subscribePublicProducts((cloudProds) => {
      if (cloudProds.length > 0) {
        const merged = cloudProds.map((cp) => {
          const fresh = initialById.get(cp.id);
          const normalizedCloudUrl = normalizeAssetUrl(cp.photoUrl);
          return {
            ...cp,
            photoUrl:
              (normalizedCloudUrl && !normalizedCloudUrl.includes('/src/assets/images/')
                ? normalizedCloudUrl
                : fresh?.photoUrl || normalizedCloudUrl),
            fallbackSvg: fresh?.fallbackSvg || cp.fallbackSvg,
          };
        });
        setImgErrors({});
        setState((prev) => ({
          ...prev,
          products: merged,
          lastUpdated: new Date().toISOString(),
        }));
      }
    });
    const unsubSlots = subscribeDeliverySlots((slots) => {
      if (slots.length > 0) setDeliverySlots(slots);
    });
    const unsubSettings = subscribeStoreSettings((s) => {
      setStoreSettings(s);
    });
    return () => {
      unsubProducts();
      unsubSlots();
      unsubSettings();
    };
  }, []);

  // Signed-in user subscriptions (orders, saved addresses, favorites)
  useEffect(() => {
    if (!user) {
      setUserOrders([]);
      setSavedAddresses([]);
      setFavorites([]);
      return;
    }
    const unsubOrders = subscribeUserOrders(user.uid, setUserOrders);
    const unsubAddr = subscribeUserAddresses(user.uid, setSavedAddresses);
    const unsubFav = subscribeUserFavorites(user.uid, setFavorites);
    return () => {
      unsubOrders();
      unsubAddr();
      unsubFav();
    };
  }, [user]);

  // Reconnection sync for queued offline orders
  useEffect(() => {
    if (!isOnline || !user || offlineQueue.length === 0) return;
    let active = true;
    (async () => {
      const remaining: OfflinePendingOrder[] = [];
      let synced = 0;
      for (const item of offlineQueue) {
        if (item.payload.userId !== user.uid) {
          remaining.push(item);
          continue;
        }
        try {
          await createCloudOrder(item.payload);
          synced += 1;
        } catch {
          remaining.push(item);
        }
      }
      if (!active) return;
      if (synced > 0) {
        setOfflineQueue(remaining);
        notify(
          lang === 'hi'
            ? `${synced} ऑफ़लाइन ऑर्डर क्लाउड में सिंक हो गए!`
            : `Synced ${synced} queued offline order(s) to cloud.`,
          'success'
        );
      }
    })();
    return () => {
      active = false;
    };
  }, [isOnline, user, offlineQueue, lang, notify]);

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

  const enabledProducts = useMemo(
    () => state.products.filter((p) => p.enabled !== false),
    [state.products]
  );
  const catCounts = useMemo(() => getCategoryCounts(enabledProducts), [enabledProducts]);
  const visibleProducts = useMemo(
    () => filterAndSortProducts(enabledProducts, category, search, sortBy, lang),
    [enabledProducts, category, search, sortBy, lang]
  );
  const { itemCount: cartCount } = useMemo(
    () => calculateDairyCart(cart, state.products),
    [cart, state.products]
  );

  const favSet = useMemo(
    () => new Set(favorites.map((f) => f.productId)),
    [favorites]
  );

  const activeAssetProduct = useMemo(
    () => state.products.find((p) => p.id === assetProductId) ?? null,
    [state.products, assetProductId]
  );

  const activeDetailProduct = useMemo(
    () => state.products.find((p) => p.id === detailProductId) ?? null,
    [state.products, detailProductId]
  );

  const activeWhatsapp = useMemo(
    () => resolveActiveWhatsapp(storeSettings.whatsappPrimary, BRAND_INFO.whatsapp),
    [storeSettings.whatsappPrimary]
  );
  const activeWhatsappDisplay = useMemo(
    () => formatWhatsappDisplay(activeWhatsapp),
    [activeWhatsapp]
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
    const variant = getActiveVariant(product, selectedVariants[product.id]);
    const existingQty =
      cart.find((c) => c.productId === product.id && c.variantId === variant.id)?.qty ?? 0;
    const sellCheck = canSellProduct(
      product,
      existingQty + 1,
      inventoryLedger.entries[product.id]
    );
    if (!sellCheck.allowed) {
      if (sellCheck.reason === 'expired') {
        notify(
          lang === 'hi'
            ? `${product.nameHi} एक्सपायर्ड है — इसकी बिक्री बंद है।`
            : `${product.nameEn} is expired and blocked from sale.`,
          'error'
        );
      } else if (sellCheck.reason === 'insufficient_stock') {
        notify(
          lang === 'hi'
            ? `केवल ${sellCheck.available} पैक स्टॉक में उपलब्ध हैं।`
            : `Only ${sellCheck.available} unit(s) available in stock.`,
          'warn'
        );
      } else {
        notify(lang === 'hi' ? 'यह उत्पाद अभी उपलब्ध नहीं है' : 'This item is currently out of stock', 'warn');
      }
      return;
    }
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

  const handleToggleFavorite = async (product: DairyProduct) => {
    if (!user) {
      notify(
        lang === 'hi'
          ? 'पसंदीदा सूची सेव करने के लिए साइन-इन करें।'
          : 'Please sign in under Account to save favorites.',
        'info'
      );
      setTab('account');
      return;
    }
    const isFav = favSet.has(product.id);
    try {
      await toggleUserFavorite(user.uid, product.id, product.sku, isFav);
      notify(
        isFav
          ? lang === 'hi' ? 'पसंदीदा से हटाया गया' : 'Removed from favorites'
          : lang === 'hi' ? 'पसंदीदा में जोड़ा गया' : 'Added to favorites',
        'success'
      );
    } catch (err) {
      notify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleRepeatOrder = (order: CloudOrder) => {
    const nextItems: DairyCartItem[] = [];
    for (const it of order.items) {
      const prod = state.products.find((p) => p.id === it.productId || p.sku === it.sku);
      if (prod && canSellProduct(prod, it.qty, inventoryLedger.entries[prod.id]).allowed) {
        nextItems.push({ productId: prod.id, variantId: it.variantId || prod.variants[0].id, qty: it.qty });
      }
    }
    if (nextItems.length === 0) {
      notify(lang === 'hi' ? 'इस ऑर्डर के उत्पाद अभी उपलब्ध नहीं हैं।' : 'Items in this order are currently unavailable.', 'warn');
      return;
    }
    setCart(nextItems);
    setCartOpen(true);
    notify(lang === 'hi' ? 'आइटम कार्ट में जोड़ दिए गए हैं' : 'Order items added to your cart', 'success');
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
    { id: 'catalog', hi: 'कैटलॉग', en: 'Catalog' },
    { id: 'images', hi: 'इमेज पैनल', en: 'Images' },
    { id: 'orders', hi: 'ऑर्डर', en: 'Orders' },
    { id: 'account', hi: 'खाता', en: 'Account' },
    { id: 'prompts', hi: 'प्रॉम्प्ट्स', en: 'Prompts' },
    { id: 'print', hi: 'PDF', en: 'PDF' },
    { id: 'admin', hi: 'एडमिन', en: 'Admin' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ak-bg)] text-[var(--ak-ink)]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-[56px] ak-glass border-b border-[var(--ak-border)] no-print">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--ak-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {BRAND_INFO.brandName}
          </button>

          <nav
            className="hidden md:flex items-center gap-5 text-sm font-medium text-[var(--ak-ink-muted)]"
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

      {/* Non-sticky Workspace Utility Bar */}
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

            <PWAInstallButton lang={lang} />

            <button
              type="button"
              onClick={() => setTab('images')}
              className={`md:hidden inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'images'
                  ? 'border-[var(--ak-brand)] bg-[var(--ak-brand)] text-white'
                  : 'border-[var(--ak-border)] bg-[var(--ak-surface)] text-[var(--ak-ink)]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'इमेज पैनल' : 'Images'}</span>
            </button>

            <a
              href={`${import.meta.env.BASE_URL}apna-kirana-standalone.html`}
              download="index.html"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--ak-gold)] bg-[var(--ak-gold-soft)] text-[var(--ak-gold-ink)] px-2.5 py-1.5 font-semibold whitespace-nowrap shrink-0"
            >
              {lang === 'hi' ? 'ऑफ़लाइन HTML' : 'Offline HTML'}
            </a>
          </div>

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
            <section className="ak-hero-surface rounded-2xl overflow-hidden text-white shadow-lg no-print">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium tracking-wide text-[#F9D984]">
                      {BRAND_INFO.poweredBy} · {lang === 'hi' ? BRAND_INFO.guideHi : BRAND_INFO.guideEn}
                    </p>
                    <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
                      {lang === 'hi' ? BRAND_INFO.hubTitleHi : BRAND_INFO.hubTitleEn}
                    </h1>
                    <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                      {lang === 'hi'
                        ? '5 श्रेणियों में 30 शुद्ध डेयरी उत्पाद — लाइव पैक-साइज रेट, कूपन छूट, क्लाउड ऑर्डर ट्रैकिंग, HD प्रॉम्प्ट स्टूडियो और सीधा WhatsApp ऑर्डर।'
                        : '30 fresh dairy products across 5 categories with live pack-size pricing, coupons, tracked orders, HD asset manager, and direct WhatsApp ordering.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={`https://wa.me/${activeWhatsapp}?text=${encodeURIComponent(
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
                    <button
                      type="button"
                      onClick={handleShareApp}
                      className="group inline-flex items-center gap-2 rounded-xl border-2 border-[#FFE08A] bg-gradient-to-r from-[#FFE08A] via-[#FFC94A] to-[#F4A928] px-5 py-2.5 text-sm font-extrabold text-[#38220A] shadow-[0_0_0_3px_rgba(255,224,138,0.18),0_8px_24px_rgba(0,0,0,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 whitespace-nowrap shrink-0 cursor-pointer"
                      aria-label={lang === 'hi' ? 'ऐप शेयर करें' : 'Share app'}
                    >
                      <Share2 className="w-4 h-4" />
                      {lang === 'hi' ? 'ऐप शेयर करें' : 'Share App'}
                    </button>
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
                            ? `${BRAND_INFO.hubTitleHi} में आपका स्वागत है। यहाँ 5 श्रेणियों में 30 ताज़ा डेयरी उत्पाद उपलब्ध हैं।`
                            : `Welcome to ${BRAND_INFO.hubTitleEn}. Browse 30 fresh dairy items across 5 categories and order directly online or on WhatsApp.`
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0A2049]/60 lg:via-transparent" />
                </div>
              </div>
            </section>

            {/* 4-Column Quick Overview Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 no-print">
              {[
                {
                  label: lang === 'hi' ? 'कुल उत्पाद' : 'Total Catalog',
                  value: `${enabledProducts.length}`,
                  sub: lang === 'hi' ? '5 डेयरी श्रेणियाँ' : '5 dairy categories',
                  onClick: () => document.getElementById('hub-catalog')?.scrollIntoView({ behavior: 'smooth' }),
                },
                {
                  label: lang === 'hi' ? 'प्रीमियम चयन' : 'Featured Picks',
                  value: `${enabledProducts.filter((p) => p.featured).length}`,
                  sub: lang === 'hi' ? 'ताज़ा चयनित आइटम' : 'Curated bestsellers',
                  onClick: () => {
                    setCategory('all');
                    setSortBy('featured');
                    document.getElementById('hub-catalog')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
                {
                  label: lang === 'hi' ? 'सक्रिय कूपन' : 'Active Offer',
                  value: (storeSettings.coupons || []).find((c) => c.active)?.code || '—',
                  sub: lang === 'hi' ? `₹${storeSettings.freeDeliveryAbove}+ पर मुफ़्त डिलीवरी` : `Free delivery ₹${storeSettings.freeDeliveryAbove}+`,
                  onClick: () => setCartOpen(true),
                },
                {
                  label: lang === 'hi' ? 'ऑर्डर ट्रैकिंग' : 'Cloud Orders',
                  value: user ? `${userOrders.length}` : lang === 'hi' ? 'साइन इन' : 'Sign In',
                  sub: lang === 'hi' ? 'ऑर्डर स्थिति व इनवॉइस' : 'Track status & invoices',
                  onClick: () => setTab('orders'),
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

            {/* Search, Sort & Category Filters */}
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
                    const isFav = favSet.has(product.id);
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
                        <button
                          type="button"
                          onClick={() => setDetailProductId(product.id)}
                          aria-label={`View details for ${product.nameEn}`}
                          className="aspect-[4/3] w-full bg-[var(--ak-surface-alt)] overflow-hidden relative cursor-pointer text-left"
                        >
                          <img
                            src={imgSrc}
                            alt={lang === 'hi' ? product.nameHi : product.nameEn}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() => setImgErrors((prev) => ({ ...prev, [product.id]: true }))}
                            className="w-full h-full object-cover"
                          />
                        </button>

                        <div className="p-4 flex-1 flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--ak-ink-soft)]">
                            <span className="font-mono-num">
                              {product.sku}
                              {product.featured && (
                                <span className="text-[var(--ak-gold-ink)] font-semibold">
                                  {' '}· {lang === 'hi' ? 'प्रीमियम' : 'Featured'}
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-2">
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
                              <button
                                type="button"
                                onClick={() => handleToggleFavorite(product)}
                                aria-label={isFav ? `Remove ${product.nameEn} from favorites` : `Save ${product.nameEn} to favorites`}
                                className={`cursor-pointer ${isFav ? 'text-rose-500' : 'text-[var(--ak-ink-soft)] hover:text-rose-500'}`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => setDetailProductId(product.id)}
                              className="text-left text-base font-bold text-[var(--ak-ink)] leading-snug hover:text-[var(--ak-brand)] cursor-pointer"
                            >
                              {lang === 'hi' ? product.nameHi : product.nameEn}
                            </button>
                            <p className="text-xs text-[var(--ak-ink-muted)] line-clamp-2 leading-relaxed">
                              {lang === 'hi' ? product.descHi : product.descEn}
                            </p>
                          </div>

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
                                className={`ak-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                  !product.inStock ? 'opacity-45 cursor-not-allowed' : ''
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                {lang === 'hi' ? 'कार्ट में जोड़ें' : 'Add to Cart'}
                              </button>
                              <a
                                href={buildDairyItemShareUrl(product, activeVar, lang, activeWhatsapp)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`WhatsApp share ${product.nameEn}`}
                                className="ak-btn-wa inline-flex items-center justify-center rounded-xl p-2 shrink-0"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleSpeak(speakText)}
                                aria-label={`Speak ${product.nameEn}`}
                                className="inline-flex items-center justify-center rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-2 text-[var(--ak-ink-muted)] hover:text-[var(--ak-ink)] cursor-pointer shrink-0"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setAssetProductId(product.id)}
                                aria-label={`HD image manager for ${product.nameEn}`}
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

        {(tab === 'orders' || tab === 'account') && (
          <CustomerPortalView
            lang={lang}
            initialSubTab={tab === 'account' ? 'profile' : 'orders'}
            products={state.products}
            orders={userOrders}
            addresses={savedAddresses}
            favorites={favorites}
            whatsappPrimary={activeWhatsapp}
            onRepeatOrder={handleRepeatOrder}
            onNotify={notify}
          />
        )}

        {tab === 'images' && (
          <ImagesPanelView
            lang={lang}
            products={state.products}
            onOpenAssetModal={(p) => setAssetProductId(p.id)}
            onOpenDetailModal={(p) => setDetailProductId(p.id)}
            onResetCustomImage={(productId) => {
              handleUpdateImage(productId, undefined);
              notify(
                lang === 'hi' ? 'डिफ़ॉल्ट इमेज पुनर्स्थापित हुई।' : 'Restored default image.',
                'info'
              );
            }}
            onNotify={notify}
          />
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
          <AdminErpView
            lang={lang}
            state={state}
            deliverySlots={deliverySlots}
            storeSettings={storeSettings}
            inventoryLedger={inventoryLedger}
            onUpdateInventoryLedger={setInventoryLedger}
            onUpdateVariantPrice={handleUpdateVariantPrice}
            onToggleStock={handleToggleStock}
            onToggleFeatured={handleToggleFeatured}
            onAddProductLocal={handleAddProduct}
            onDeleteProductLocal={handleDeleteProduct}
            onOpenAssetModal={(p) => setAssetProductId(p.id)}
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
              <span>Call: +91 {BRAND_INFO.phone}, {BRAND_INFO.phoneSecondary}</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono-num">
              <MessageCircle className="w-3.5 h-3.5 text-[var(--ak-ok)]" />
              <span>WhatsApp: {activeWhatsappDisplay}</span>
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
          { id: 'orders', label: lang === 'hi' ? 'ऑर्डर' : 'Orders', icon: <Package className="w-5 h-5" />, badge: userOrders.length, onClick: () => setTab('orders') },
          { id: 'cart', label: lang === 'hi' ? 'कार्ट' : 'Cart', icon: <ShoppingBag className="w-5 h-5" />, badge: cartCount, onClick: () => setCartOpen(true) },
          { id: 'account', label: lang === 'hi' ? 'खाता' : 'Account', icon: <User className="w-5 h-5" />, badge: 0, onClick: () => setTab('account') },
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
      <ProductDetailModal
        product={activeDetailProduct}
        lang={lang}
        selectedVariantId={activeDetailProduct ? selectedVariants[activeDetailProduct.id] : undefined}
        onSelectVariant={(variantId) => {
          if (activeDetailProduct) {
            setSelectedVariants((prev) => ({ ...prev, [activeDetailProduct.id]: variantId }));
          }
        }}
        isFavorite={activeDetailProduct ? favSet.has(activeDetailProduct.id) : false}
        whatsappPrimary={activeWhatsapp}
        inventoryEntry={activeDetailProduct ? inventoryLedger.entries[activeDetailProduct.id] : undefined}
        onToggleFavorite={handleToggleFavorite}
        onAddToCart={handleAddToCart}
        onSpeak={handleSpeak}
        onOpenAssetModal={(p) => setAssetProductId(p.id)}
        onClose={() => setDetailProductId(null)}
      />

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
        deliverySlots={deliverySlots}
        storeSettings={storeSettings}
        savedAddresses={savedAddresses}
        inventoryLedger={inventoryLedger}
        isOnline={isOnline}
        onQueueOfflineOrder={(payload) =>
          setOfflineQueue((prev) => [...prev, { localId: payload.id, createdAt: new Date().toISOString(), payload }])
        }
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOpenAccount={() => setTab('orders')}
        onNotify={notify}
      />

      <OfflineIndicator lang={lang} queuedCount={offlineQueue.length} />
      <PWAUpdateBanner
        lang={lang}
        onOfflineReady={() =>
          notify(
            lang === 'hi' ? 'ऐप अब ऑफ़लाइन उपयोग के लिए तैयार है।' : 'App is ready to work offline.',
            'info'
          )
        }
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
