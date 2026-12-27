import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CATALOG_PDF_URL, DAIRY_CATEGORIES, normalizeAssetUrl } from '../data/dairyCatalog';
import { DairyCategoryId, DairyProduct, Lang } from '../types/dairy';

interface Props {
  lang: Lang;
  products: DairyProduct[];
  onOpenAssetModal: (product: DairyProduct) => void;
  onOpenDetailModal: (product: DairyProduct) => void;
  onResetCustomImage: (productId: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

type ImageSourceFilter = 'all' | 'hd' | 'svg' | 'custom';

function getSourceType(p: DairyProduct): 'custom' | 'hd' | 'svg' {
  if (p.customImage) return 'custom';
  if (p.photoUrl) return 'hd';
  return 'svg';
}

export const ImagesPanelView: React.FC<Props> = ({
  lang,
  products,
  onOpenAssetModal,
  onOpenDetailModal,
  onResetCustomImage,
  onNotify,
}) => {
  const [sourceFilter, setSourceFilter] = useState<ImageSourceFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DairyCategoryId>('all');
  const [search, setSearch] = useState('');
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    let hd = 0;
    let svg = 0;
    let custom = 0;
    for (const p of products) {
      const t = getSourceType(p);
      if (t === 'custom') custom += 1;
      else if (t === 'hd') hd += 1;
      else svg += 1;
    }
    return { total: products.length, hd, svg, custom };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const t = getSourceType(p);
      if (sourceFilter !== 'all' && t !== sourceFilter) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.nameHi.toLowerCase().includes(q) ||
        p.containerLabel.toLowerCase().includes(q)
      );
    });
  }, [products, categoryFilter, sourceFilter, search]);

  const handleDownloadSvg = (p: DairyProduct) => {
    try {
      const a = document.createElement('a');
      a.href = p.fallbackSvg;
      a.download = `${p.sku.toLowerCase()}-${p.id}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onNotify(
        lang === 'hi' ? `${p.sku} SVG डाउनलोड हुआ।` : `Downloaded ${p.sku} studio SVG.`,
        'success'
      );
    } catch {
      onNotify(
        lang === 'hi' ? 'डाउनलोड में समस्या आई।' : 'Unable to download SVG.',
        'error'
      );
    }
  };

  return (
    <section className="space-y-6">
      {/* Header Banner */}
      <div className="ak-card rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ak-brand-secondary)]">
            <ImageIcon className="w-4 h-4" />
            <span>{lang === 'hi' ? 'अलग इमेज स्टूडियो पैनल' : 'Dedicated Product Image Panel'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ak-ink)]">
            {lang === 'hi' ? 'सभी 30 डेयरी उत्पाद इमेज गैलरी' : 'All 30 Dairy Product Images'}
          </h1>
          <p className="text-sm text-[var(--ak-ink-muted)] max-w-2xl">
            {lang === 'hi'
              ? 'हर उत्पाद के कंटेनर, HD स्टूडियो फ़ोटो और ऑफ़लाइन वेक्टर विज़ुअल को एक जगह देखें, बदलें या अपलोड करें।'
              : 'Inspect, replace, upload, or download studio HD photos and container-matched offline visuals for every SKU.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={CATALOG_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--ak-gold)] bg-[var(--ak-gold-soft)] text-[var(--ak-gold-ink)] px-4 py-2.5 text-xs font-semibold hover:opacity-90 transition"
          >
            <FileText className="w-4 h-4" />
            <span>{lang === 'hi' ? 'रेफ़रेंस कैटलॉग PDF' : 'Catalog PDF'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            id: 'all' as ImageSourceFilter,
            label: lang === 'hi' ? 'कुल उत्पाद' : 'Total Products',
            value: stats.total,
            sub: lang === 'hi' ? 'AKD-001 से AKD-030' : 'AKD-001 to AKD-030',
            icon: <Layers className="w-4 h-4 text-[var(--ak-brand)]" />,
          },
          {
            id: 'hd' as ImageSourceFilter,
            label: lang === 'hi' ? 'HD स्टूडियो फ़ोटो' : 'HD Studio Photos',
            value: stats.hd,
            sub:
              stats.total > 0 && stats.hd + stats.custom >= stats.total
                ? lang === 'hi'
                  ? `${stats.total}/${stats.total} पूर्ण HD`
                  : `${stats.total}/${stats.total} All HD Ready`
                : lang === 'hi'
                  ? `${stats.hd}/${stats.total} अपडेटेड`
                  : `${stats.hd}/${stats.total} updated`,
            icon: <Camera className="w-4 h-4 text-emerald-600" />,
          },
          {
            id: 'svg' as ImageSourceFilter,
            label: lang === 'hi' ? 'स्टूडियो वेक्टर रेंडर' : 'Studio SVG Visuals',
            value: stats.svg,
            sub:
              stats.svg === 0
                ? lang === 'hi'
                  ? '100% HD फ़ोटो पूर्ण'
                  : '100% HD complete'
                : lang === 'hi'
                  ? 'ऑफ़लाइन रेडी कंटेनर'
                  : 'Offline-ready containers',
            icon: <Sparkles className="w-4 h-4 text-[var(--ak-brand-secondary)]" />,
          },
          {
            id: 'custom' as ImageSourceFilter,
            label: lang === 'hi' ? 'कस्टम अपलोड' : 'Custom Uploaded',
            value: stats.custom,
            sub: lang === 'hi' ? 'आपकी जोड़ी गई इमेज' : 'Shopkeeper overrides',
            icon: <Upload className="w-4 h-4 text-[var(--ak-gold-ink)]" />,
          },
        ].map((card) => {
          const active = sourceFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSourceFilter(card.id)}
              className={`ak-card rounded-xl p-4 text-left transition cursor-pointer ${
                active ? 'ring-2 ring-[var(--ak-gold)]' : 'hover:border-[var(--ak-gold)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--ak-ink-muted)]">
                <span>{card.label}</span>
                {card.icon}
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-[var(--ak-ink)]">
                {card.value}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ak-ink-soft)]">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="ak-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ak-ink-soft)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'SKU, नाम या कंटेनर (उदा. Bottle, Matka, Tin) खोजें...'
                  : 'Search SKU, product name, or container (Bottle, Matka, Tin)...'
              }
              aria-label={lang === 'hi' ? 'इमेज खोजें' : 'Search product images'}
              className="w-full rounded-xl border border-[var(--ak-border)] bg-[var(--ak-bg)] pl-9 pr-3 py-2 text-sm text-[var(--ak-ink)] focus:outline-none focus:border-[var(--ak-brand)]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | DairyCategoryId)}
            aria-label={lang === 'hi' ? 'श्रेणी चुनें' : 'Filter by category'}
            className="rounded-xl border border-[var(--ak-border)] bg-[var(--ak-bg)] px-3 py-2 text-sm text-[var(--ak-ink)] cursor-pointer"
          >
            <option value="all">{lang === 'hi' ? 'सभी श्रेणियाँ (5)' : 'All Categories (5)'}</option>
            {DAIRY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'hi' ? c.labelHi : c.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(
            [
              { id: 'all', hi: `सभी (${stats.total})`, en: `All (${stats.total})` },
              { id: 'hd', hi: `HD फ़ोटो (${stats.hd})`, en: `HD Photos (${stats.hd})` },
              { id: 'svg', hi: `स्टूडियो SVG (${stats.svg})`, en: `Studio SVGs (${stats.svg})` },
              { id: 'custom', hi: `कस्टम (${stats.custom})`, en: `Custom (${stats.custom})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSourceFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold border transition cursor-pointer ${
                sourceFilter === f.id
                  ? 'bg-[var(--ak-brand)] text-white border-[var(--ak-brand)]'
                  : 'bg-[var(--ak-surface)] text-[var(--ak-ink-muted)] border-[var(--ak-border)] hover:border-[var(--ak-gold)]'
              }`}
            >
              {lang === 'hi' ? f.hi : f.en}
            </button>
          ))}
        </div>
      </div>

      {/* Image Grid */}
      {filtered.length === 0 ? (
        <div className="ak-card rounded-2xl p-10 text-center space-y-3">
          <div className="text-sm font-semibold text-[var(--ak-ink)]">
            {lang === 'hi' ? 'इस फ़िल्टर में कोई इमेज नहीं मिली।' : 'No matching product images found.'}
          </div>
          <button
            type="button"
            onClick={() => {
              setSourceFilter('all');
              setCategoryFilter('all');
              setSearch('');
            }}
            className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            {lang === 'hi' ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((product) => {
            const sourceType = getSourceType(product);
            const normalizedPhoto = normalizeAssetUrl(product.photoUrl);
            const imgSrc =
              product.customImage ||
              (!brokenIds[product.id] && normalizedPhoto) ||
              product.fallbackSvg;

            const badgeLabel =
              sourceType === 'custom'
                ? lang === 'hi'
                  ? 'कस्टम अपलोड'
                  : 'Custom'
                : sourceType === 'hd'
                ? 'HD Photo'
                : 'Studio SVG';

            const badgeClass =
              sourceType === 'custom'
                ? 'bg-amber-600 text-white'
                : sourceType === 'hd'
                ? 'bg-emerald-600 text-white'
                : 'bg-[var(--ak-brand-secondary)] text-white';

            return (
              <article key={product.id} className="ak-card rounded-2xl overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() => onOpenDetailModal(product)}
                  aria-label={`Preview ${product.nameEn}`}
                  className="aspect-[4/3] w-full bg-[var(--ak-surface-alt)] overflow-hidden relative cursor-pointer group"
                >
                  <img
                    src={imgSrc}
                    alt={lang === 'hi' ? product.nameHi : product.nameEn}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setBrokenIds((prev) => ({ ...prev, [product.id]: true }))}
                    className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide shadow ${badgeClass}`}
                  >
                    {badgeLabel}
                  </span>
                  <span className="absolute top-2.5 right-2.5 rounded-md bg-black/60 text-white px-2 py-0.5 text-[10px] font-mono-num">
                    {product.sku}
                  </span>
                </button>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <h2 className="font-semibold text-sm text-[var(--ak-ink)] leading-snug">
                      {lang === 'hi' ? product.nameHi : product.nameEn}
                    </h2>
                    <div className="mt-1 text-xs text-[var(--ak-ink-soft)]">
                      {lang === 'hi' ? 'कंटेनर:' : 'Container:'}{' '}
                      <span className="text-[var(--ak-ink-muted)] font-medium">
                        {product.containerLabel}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--ak-border)]">
                    <button
                      type="button"
                      onClick={() => onOpenAssetModal(product)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--ak-brand)] text-white px-3 py-2 text-xs font-semibold hover:opacity-95 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'इमेज बदलें' : 'Change Image'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenDetailModal(product)}
                      title={lang === 'hi' ? 'प्रीव्यू देखें' : 'Preview'}
                      aria-label={`Open preview for ${product.nameEn}`}
                      className="p-2 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] text-[var(--ak-ink-muted)] hover:border-[var(--ak-gold)] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadSvg(product)}
                      title={lang === 'hi' ? 'SVG डाउनलोड' : 'Download Studio SVG'}
                      aria-label={`Download SVG for ${product.nameEn}`}
                      className="p-2 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] text-[var(--ak-ink-muted)] hover:border-[var(--ak-gold)] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    {product.customImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setBrokenIds((prev) => {
                            const next = { ...prev };
                            delete next[product.id];
                            return next;
                          });
                          onResetCustomImage(product.id);
                        }}
                        title={lang === 'hi' ? 'डिफ़ॉल्ट पर रीसेट' : 'Reset to default'}
                        aria-label={`Reset custom image for ${product.nameEn}`}
                        className="p-2 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] text-amber-600 hover:border-amber-500 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
