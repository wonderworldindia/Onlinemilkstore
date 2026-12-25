import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Volume2,
  X,
} from 'lucide-react';
import { COMBO_DEALS, STORE_INFO } from '../data/store';
import { ComboDeal, Lang, Product, ProductCategory } from '../types';
import { buildWhatsAppUrl, formatINR, getStockStatus, matchVoiceQuery } from '../utils/business';
import { startVoiceCapture } from '../utils/speech';

interface StorefrontViewProps {
  lang: Lang;
  products: Product[];
  onAddToCart: (productId: string, qty?: number) => void;
  onAddCombo: (combo: ComboDeal) => void;
  onShareProduct: (product: Product) => void;
  onSpeakText: (text: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
  onJumpToTab: (tab: 'khata' | 'orders' | 'qr' | 'pos') => void;
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'stock-desc' | 'name';

const HERO_IMG = '/src/assets/images/hero_dairy_counter_1798199679161.jpg';

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  lang,
  products,
  onAddToCart,
  onAddCombo,
  onShareProduct,
  onSpeakText,
  onNotify,
  onJumpToTab,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [showCombos, setShowCombos] = useState(true);
  const [listening, setListening] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const categories: { id: 'all' | ProductCategory; hi: string; en: string }[] = [
    { id: 'all', hi: 'सभी उत्पाद', en: 'All Items' },
    { id: 'dairy', hi: 'दूध व पनीर', en: 'Milk & Paneer' },
    { id: 'ghee', hi: 'घी व मक्खन', en: 'Ghee & Butter' },
    { id: 'sweets', hi: 'ताज़ी मिठाई', en: 'Fresh Sweets' },
    { id: 'drinks', hi: 'पेय व लस्सी', en: 'Drinks & Lassi' },
  ];

  const filteredProducts = useMemo(() => {
    let list = products;
    if (category !== 'all') {
      list = list.filter((p) => p.category === category);
    }
    const q = search.trim();
    if (q) {
      const voiceMatches = matchVoiceQuery(q, list);
      if (voiceMatches.length > 0) {
        list = voiceMatches;
      } else {
        const lower = q.toLowerCase();
        list = list.filter(
          (p) =>
            p.nameEn.toLowerCase().includes(lower) ||
            p.nameHi.toLowerCase().includes(lower) ||
            p.sku.toLowerCase().includes(lower) ||
            p.descEn.toLowerCase().includes(lower)
        );
      }
    }

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'stock-desc') sorted.sort((a, b) => b.stock - a.stock);
    else if (sortBy === 'name') {
      sorted.sort((a, b) => (lang === 'hi' ? a.nameHi.localeCompare(b.nameHi) : a.nameEn.localeCompare(b.nameEn)));
    } else {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return sorted;
  }, [products, category, search, sortBy, lang]);

  const handleVoiceSearch = () => {
    if (listening) return;
    setListening(true);
    startVoiceCapture(
      lang,
      (transcript) => {
        setSearch(transcript);
        const hits = matchVoiceQuery(transcript, products);
        if (hits.length > 0) {
          onNotify(
            lang === 'hi'
              ? `"${transcript}" के लिए ${hits.length} उत्पाद मिले`
              : `Found ${hits.length} item(s) for "${transcript}"`,
            'success'
          );
        } else {
          onNotify(
            lang === 'hi' ? `"${transcript}" से कोई उत्पाद नहीं मिला` : `No exact match for "${transcript}"`,
            'warn'
          );
        }
      },
      () => setListening(false),
      (err) => {
        setListening(false);
        onNotify(err, 'warn');
      }
    );
  };

  return (
    <div className="space-y-8">
      {/* Heritage Storefront Hero */}
      <section className="kdb-hero-surface rounded-2xl overflow-hidden text-white shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium tracking-wide text-[#F3CF7A]">
                {lang === 'hi'
                  ? `${STORE_INFO.addressHi} · प्रो. ${STORE_INFO.proprietorHi}`
                  : `${STORE_INFO.addressEn} · Prop. ${STORE_INFO.proprietorEn}`}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
                {lang === 'hi' ? 'शुद्ध ताज़ा दूध, पनीर और आगरा की पारंपरिक मिठाइयाँ' : 'Pure Morning Milk, Fresh Paneer & Heritage Agra Sweets'}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                {lang === 'hi'
                  ? `${STORE_INFO.hoursHi}। हर सुबह 100% शुद्ध भैंस व गाय का दूध, मटका दही, बिलोना देसी घी और ताज़ा खोया-पनीर।`
                  : `Open ${STORE_INFO.hoursEn}. Farm-fresh daily milk delivery, bilona desi ghee, malai paneer, and traditional Braj sweets.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={buildWhatsAppUrl(
                  STORE_INFO.whatsappPrimary,
                  lang === 'hi'
                    ? `नमस्ते ${STORE_INFO.nameHi}, मुझे ताज़ा डेयरी उत्पाद ऑर्डर करने हैं।`
                    : `Hello ${STORE_INFO.nameEn}, I would like to place a fresh dairy order.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="kdb-btn-wa inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                {lang === 'hi' ? 'WhatsApp ऑर्डर' : 'Order on WhatsApp'}
              </a>
              <a
                href={`tel:${STORE_INFO.phonePrimary}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition whitespace-nowrap shrink-0"
              >
                <Phone className="w-4 h-4" />
                <span className="font-mono-num">{STORE_INFO.phonePrimary}</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  onSpeakText(
                    lang === 'hi'
                      ? `कमल दूध भण्डार, मलपुरा, आगरा में आपका स्वागत है। प्रोपराइटर टीकम सिंह राजपूत। यहाँ शुद्ध भैंस व गाय का दूध, पनीर, देसी घी, मटका दही और ताज़ी मिठाइयाँ उपलब्ध हैं।`
                      : `Welcome to Kamal Doodh Bhandar, Malpura, Agra. Proprietor Tikam Singh Rajput. Pure buffalo and cow milk, fresh paneer, desi ghee, matka dahi and sweets are available daily.`
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={lang === 'hi' ? 'दुकान परिचय सुनें' : 'Listen to store intro'}
              >
                <Volume2 className="w-4 h-4" />
                {lang === 'hi' ? 'सुनें' : 'Listen'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-[200px] sm:h-[260px] lg:h-auto lg:min-h-full">
            <img
              src={HERO_IMG}
              alt={lang === 'hi' ? 'कमल दूध भण्डार ताज़ा डेयरी व मिठाई' : 'Kamal Doodh Bhandar fresh dairy and sweets spread'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = products[0]?.fallbackSvg || '';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0A1D3E]/55 lg:via-transparent" />
          </div>
        </div>
      </section>

      {/* Quick Workspace Strip (4-column balanced row below hero) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: lang === 'hi' ? 'कुल उत्पाद' : 'Catalog Items',
            value: `${products.length}`,
            sub: lang === 'hi' ? 'डेयरी व मिठाई' : 'Dairy & sweets',
            action: () => document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' }),
          },
          {
            label: lang === 'hi' ? 'दूध खाता बही' : 'Milk Khata',
            value: lang === 'hi' ? '1–31 दिन' : '1–31 Days',
            sub: lang === 'hi' ? 'मासिक कैलेंडर' : 'Monthly ledger',
            action: () => onJumpToTab('khata'),
          },
          {
            label: lang === 'hi' ? 'मेरे ऑर्डर' : 'My Orders',
            value: lang === 'hi' ? '1-क्लिक' : '1-Click',
            sub: lang === 'hi' ? 'फिर से ऑर्डर करें' : 'Quick reorder',
            action: () => onJumpToTab('orders'),
          },
          {
            label: lang === 'hi' ? 'POS बिलिंग' : 'POS Billing',
            value: lang === 'hi' ? 'PDF व प्रिंट' : 'PDF & Print',
            sub: lang === 'hi' ? 'QR एवं थर्मल रसीद' : 'UPI QR & thermal',
            action: () => onJumpToTab('pos'),
          },
        ].map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={stat.action}
            className="kdb-card rounded-xl p-4 text-left hover:border-[var(--kdb-accent)] transition cursor-pointer"
          >
            <div className="text-xs text-[var(--kdb-ink-muted)]">{stat.label}</div>
            <div className="mt-1 text-xl font-bold font-mono-num text-[var(--kdb-ink)]">{stat.value}</div>
            <div className="mt-0.5 text-xs text-[var(--kdb-ink-soft)]">{stat.sub}</div>
          </button>
        ))}
      </section>

      {/* Dismissible Festival & Combo Deals Strip */}
      {showCombos && (
        <section className="kdb-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-bold font-display text-[var(--kdb-ink)]">
                {lang === 'hi' ? 'त्योहार एवं बचत कॉम्बो पैक' : 'Festival & Savings Combo Packs'}
              </h2>
              <p className="text-xs text-[var(--kdb-ink-muted)]">
                {lang === 'hi' ? 'एक क्लिक में पूरा पैक कार्ट में जोड़ें या WhatsApp पर बुक करें' : 'Add a full combo pack to cart in one click or book on WhatsApp'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCombos(false)}
              aria-label={lang === 'hi' ? 'कॉम्बो पट्टी छुपाएँ' : 'Dismiss combo deals'}
              className="p-2 rounded-lg text-[var(--kdb-ink-muted)] hover:bg-[var(--kdb-surface-alt)] transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COMBO_DEALS.map((combo) => (
              <div
                key={combo.id}
                className="rounded-xl bg-[var(--kdb-surface-alt)] p-4 flex flex-col justify-between gap-3 border border-[var(--kdb-border)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--kdb-accent-ink)]">
                    <span>{lang === 'hi' ? combo.badgeHi : combo.badgeEn}</span>
                    <span className="line-through text-[var(--kdb-ink-soft)] font-mono-num">
                      {formatINR(combo.originalPrice)}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[var(--kdb-ink)]">
                    {lang === 'hi' ? combo.titleHi : combo.titleEn}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--kdb-ink-muted)] leading-relaxed">
                    {lang === 'hi' ? combo.subtitleHi : combo.subtitleEn}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--kdb-border)]">
                  <span className="text-lg font-bold font-mono-num text-[var(--kdb-ink)]">
                    {formatINR(combo.comboPrice)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAddCombo(combo)}
                      className="kdb-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {lang === 'hi' ? '+ कार्ट में जोड़ें' : '+ Add Combo'}
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        STORE_INFO.whatsappPrimary,
                        lang === 'hi'
                          ? `नमस्ते, मुझे कॉम्बो पैक बुक करना है: ${combo.titleHi} (${combo.subtitleHi}) — ${formatINR(combo.comboPrice)}`
                          : `Hello, I want to book: ${combo.titleEn} (${combo.subtitleEn}) — ${formatINR(combo.comboPrice)}`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={lang === 'hi' ? `${combo.titleHi} WhatsApp बुक करें` : `Book ${combo.titleEn} on WhatsApp`}
                      className="kdb-btn-wa rounded-lg p-2 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search, Voice Search, Category Tabs & Sort Controls */}
      <section id="catalog-grid" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-[var(--kdb-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'उत्पाद खोजें या बोलें (जैसे Paneer, Ghee, दही)...'
                  : 'Search or speak an item (e.g., Paneer, Dahi, Ghee)...'
              }
              aria-label={lang === 'hi' ? 'उत्पाद खोजें' : 'Search products'}
              className="kdb-input w-full rounded-xl pl-10 pr-20 py-2.5 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={lang === 'hi' ? 'खोज साफ करें' : 'Clear search'}
                className="absolute right-11 top-1/2 -translate-y-1/2 p-1.5 text-[var(--kdb-ink-soft)] hover:text-[var(--kdb-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label={lang === 'hi' ? 'बोलकर खोजें' : 'Voice search'}
              title={lang === 'hi' ? 'बोलकर खोजें (हिन्दी/English)' : 'Voice search (Hindi/English)'}
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg transition cursor-pointer ${
                listening
                  ? 'bg-red-600 text-white'
                  : 'text-[var(--kdb-ink-muted)] hover:bg-[var(--kdb-surface-alt)] hover:text-[var(--kdb-ink)]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-4 h-4 text-[var(--kdb-ink-soft)]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label={lang === 'hi' ? 'उत्पाद क्रमबद्ध करें' : 'Sort catalog'}
              className="kdb-input rounded-xl px-3 py-2 text-sm cursor-pointer"
            >
              <option value="featured">{lang === 'hi' ? 'प्रमुख पहले' : 'Featured First'}</option>
              <option value="price-asc">{lang === 'hi' ? 'कीमत: कम से ज़्यादा' : 'Price: Low to High'}</option>
              <option value="price-desc">{lang === 'hi' ? 'कीमत: ज़्यादा से कम' : 'Price: High to Low'}</option>
              <option value="stock-desc">{lang === 'hi' ? 'स्टॉक: उपलब्ध पहले' : 'Stock: Highest First'}</option>
              <option value="name">{lang === 'hi' ? 'नाम के अनुसार' : 'Name (A–Z)'}</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'kdb-btn-primary'
                    : 'bg-[var(--kdb-surface)] border border-[var(--kdb-border)] text-[var(--kdb-ink-muted)] hover:text-[var(--kdb-ink)]'
                }`}
              >
                {lang === 'hi' ? cat.hi : cat.en}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="kdb-card rounded-2xl p-10 text-center">
            <ShoppingBag className="w-8 h-8 mx-auto text-[var(--kdb-ink-soft)]" />
            <h3 className="mt-3 text-base font-bold text-[var(--kdb-ink)]">
              {lang === 'hi' ? 'कोई उत्पाद नहीं मिला' : 'No matching items found'}
            </h3>
            <p className="mt-1 text-sm text-[var(--kdb-ink-muted)]">
              {lang === 'hi' ? 'कृपया दूसरा नाम खोजें या सभी श्रेणी चुनें।' : 'Try another keyword or reset the category filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('all');
              }}
              className="kdb-btn-primary mt-4 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              {lang === 'hi' ? 'सभी उत्पाद दिखाएँ' : 'Show All Products'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((product) => {
              const stockState = getStockStatus(product.stock, product.lowStockThreshold);
              const useFallback = !product.photoUrl || imgErrors[product.id];
              const imgSrc = useFallback ? product.fallbackSvg : product.photoUrl!;
              const waText =
                lang === 'hi'
                  ? `नमस्ते ${STORE_INFO.nameHi}, मुझे ऑर्डर करना है:\n• ${product.nameHi} (${product.unitHi}) — ${formatINR(product.price)}\nSKU: ${product.sku}`
                  : `Hello ${STORE_INFO.nameEn}, I would like to order:\n• ${product.nameEn} (${product.unitEn}) — ${formatINR(product.price)}\nSKU: ${product.sku}`;

              return (
                <article
                  key={product.id}
                  className="kdb-card rounded-2xl overflow-hidden flex flex-col transition duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] w-full bg-[var(--kdb-surface-alt)] overflow-hidden relative">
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
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--kdb-ink-soft)]">
                        <span className="font-mono-num">{product.sku}</span>
                        <span
                          className={
                            stockState === 'out'
                              ? 'text-[var(--kdb-bad)] font-semibold'
                              : stockState === 'low'
                              ? 'text-[var(--kdb-warn)] font-semibold'
                              : 'text-[var(--kdb-ok)] font-semibold'
                          }
                        >
                          {stockState === 'out'
                            ? lang === 'hi' ? 'स्टॉक समाप्त' : 'Out of Stock'
                            : stockState === 'low'
                            ? lang === 'hi' ? `कम स्टॉक (${product.stock})` : `Low Stock (${product.stock})`
                            : lang === 'hi' ? `उपलब्ध (${product.stock})` : `In Stock (${product.stock})`}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[var(--kdb-ink)] leading-snug">
                        {lang === 'hi' ? product.nameHi : product.nameEn}
                      </h3>
                      <p className="text-xs text-[var(--kdb-ink-muted)] line-clamp-2 leading-relaxed">
                        {lang === 'hi' ? product.descHi : product.descEn}
                      </p>
                    </div>

                    <div className="mt-auto pt-3 border-t border-[var(--kdb-border)] space-y-2.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-lg font-bold font-mono-num text-[var(--kdb-ink)]">
                          {formatINR(product.price)}
                        </span>
                        <span className="text-xs text-[var(--kdb-ink-soft)]">
                          {lang === 'hi' ? product.unitHi : product.unitEn}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={stockState === 'out'}
                          onClick={() => onAddToCart(product.id, 1)}
                          aria-label={
                            lang === 'hi' ? `${product.nameHi} कार्ट में जोड़ें` : `Add ${product.nameEn} to cart`
                          }
                          className={`kdb-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                            stockState === 'out' ? 'opacity-45 cursor-not-allowed' : ''
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {lang === 'hi' ? 'जोड़ें' : 'Add'}
                        </button>
                        <a
                          href={buildWhatsAppUrl(STORE_INFO.whatsappPrimary, waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={
                            lang === 'hi' ? `${product.nameHi} WhatsApp ऑर्डर` : `Direct WhatsApp order ${product.nameEn}`
                          }
                          title={lang === 'hi' ? 'सीधा WhatsApp ऑर्डर' : 'Direct WhatsApp Order'}
                          className="kdb-btn-wa inline-flex items-center justify-center rounded-xl p-2 shrink-0"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onShareProduct(product)}
                          aria-label={lang === 'hi' ? `${product.nameHi} शेयर करें` : `Share ${product.nameEn}`}
                          title={lang === 'hi' ? 'शेयर करें' : 'Share Item'}
                          className="inline-flex items-center justify-center rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] p-2 text-[var(--kdb-ink-muted)] hover:text-[var(--kdb-ink)] transition shrink-0 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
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
  );
};
