import React, { useEffect } from 'react';
import { Heart, Image as ImageIcon, MessageCircle, Plus, Volume2, X } from 'lucide-react';
import { DairyProduct, Lang, ProductVariant } from '../types/dairy';
import { buildDairyItemShareUrl, formatINR } from '../utils/dairyHub';
import { classifyExpiryStatus, ProductInventoryLedger } from '../utils/inventory';

interface Props {
  product: DairyProduct | null;
  lang: Lang;
  selectedVariantId?: string;
  onSelectVariant: (variantId: string) => void;
  isFavorite: boolean;
  whatsappPrimary?: string;
  inventoryEntry?: ProductInventoryLedger;
  onToggleFavorite: (product: DairyProduct) => void;
  onAddToCart: (product: DairyProduct) => void;
  onSpeak: (text: string) => void;
  onOpenAssetModal: (product: DairyProduct) => void;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({
  product,
  lang,
  selectedVariantId,
  onSelectVariant,
  isFavorite,
  whatsappPrimary,
  inventoryEntry,
  onToggleFavorite,
  onAddToCart,
  onSpeak,
  onOpenAssetModal,
  onClose,
}) => {
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;
  const activeVar: ProductVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const imgSrc = product.customImage || product.photoUrl || product.fallbackSvg;
  const speakText =
    lang === 'hi'
      ? `${product.nameHi}. ${product.descHi} पैक ${activeVar.labelHi}, कीमत ${activeVar.price} रुपये।`
      : `${product.nameEn}. ${product.descEn} Pack ${activeVar.labelEn}, price ${activeVar.price} rupees.`;
  const lowStock =
    typeof product.stockQty === 'number' &&
    typeof product.lowStockThreshold === 'number' &&
    product.stockQty > 0 &&
    product.stockQty <= product.lowStockThreshold;
  const expiryInfo = classifyExpiryStatus(inventoryEntry);
  const isExpired = expiryInfo.status === 'expired';
  const buyDisabled = !product.inStock || isExpired;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'hi' ? product.nameHi : product.nameEn}
      onClick={onClose}
    >
      <div
        className="ak-card w-full max-w-2xl rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--ak-border)]">
          <div className="text-xs font-mono-num text-[var(--ak-ink-soft)]">
            {product.sku} · {product.containerLabel}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-[var(--ak-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-0">
          <div className="aspect-[4/3] md:aspect-auto md:min-h-[300px] bg-[var(--ak-surface-alt)] relative">
            <img
              src={imgSrc}
              alt={lang === 'hi' ? product.nameHi : product.nameEn}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = product.fallbackSvg;
              }}
            />
          </div>

          <div className="p-5 flex flex-col gap-4">
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[var(--ak-ink)] leading-snug">
                  {lang === 'hi' ? product.nameHi : product.nameEn}
                </h2>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(product)}
                  aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
                  className={`p-2 rounded-xl border transition cursor-pointer shrink-0 ${
                    isFavorite
                      ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                      : 'border-[var(--ak-border)] text-[var(--ak-ink-muted)] hover:border-rose-300'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>
              <p className="text-xs text-[var(--ak-ink-soft)]">
                {lang === 'hi' ? product.nameEn : product.nameHi}
              </p>
              <p className="text-sm text-[var(--ak-ink-muted)] leading-relaxed pt-1">
                {lang === 'hi' ? product.descHi : product.descEn}
              </p>
            </div>

            <div className="text-xs flex flex-wrap items-center gap-x-4 gap-y-1">
              {isExpired ? (
                <span className="font-semibold text-[var(--ak-bad)]">
                  {lang === 'hi'
                    ? `एक्सपायर्ड (${expiryInfo.earliestDate}) — बिक्री बंद`
                    : `Expired (${expiryInfo.earliestDate}) — Sale Blocked`}
                </span>
              ) : (
                <span
                  className={
                    product.inStock
                      ? 'font-semibold text-[var(--ak-ok)]'
                      : 'font-semibold text-[var(--ak-bad)]'
                  }
                >
                  {product.inStock
                    ? lang === 'hi' ? 'उपलब्ध (In Stock)' : 'In Stock'
                    : lang === 'hi' ? 'समाप्त (Out of Stock)' : 'Out of Stock'}
                </span>
              )}
              {(expiryInfo.status === 'expiring_soon' || expiryInfo.status === 'fresh') && expiryInfo.earliestDate && (
                <span className={`font-mono-num font-semibold ${expiryInfo.status === 'expiring_soon' ? 'text-amber-600' : 'text-[var(--ak-ink-soft)]'}`}>
                  {lang === 'hi' ? `एक्सपायरी: ${expiryInfo.earliestDate}` : `Expiry: ${expiryInfo.earliestDate}`}
                </span>
              )}
              {lowStock && (
                <span className="font-semibold text-[var(--ak-warn)]">
                  {lang === 'hi'
                    ? `केवल ${product.stockQty} पैक शेष`
                    : `Low stock: ${product.stockQty} left`}
                </span>
              )}
              {typeof product.dailyStockLimit === 'number' && product.dailyStockLimit > 0 && (
                <span className="text-[var(--ak-ink-soft)] font-mono-num">
                  {lang === 'hi'
                    ? `दैनिक सीमा: ${product.dailyStockLimit}`
                    : `Daily limit: ${product.dailyStockLimit}`}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--ak-ink-muted)]">
                {lang === 'hi' ? 'पैक साइज चुनें:' : 'Select Pack Size:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = v.id === activeVar.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVariant(v.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'ak-btn-purple border-transparent'
                          : 'border-[var(--ak-border)] bg-[var(--ak-surface-alt)] text-[var(--ak-ink-muted)]'
                      }`}
                    >
                      {lang === 'hi' ? v.labelHi : v.labelEn} · {formatINR(v.price)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-[var(--ak-border)] space-y-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-bold font-mono-num text-[var(--ak-ink)]">
                  {formatINR(activeVar.price)}
                </span>
                {activeVar.mrp && activeVar.mrp > activeVar.price && (
                  <span className="text-sm font-mono-num line-through text-[var(--ak-ink-soft)]">
                    {formatINR(activeVar.mrp)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={buyDisabled}
                  onClick={() => onAddToCart(product)}
                  className={`ak-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold cursor-pointer ${
                    buyDisabled ? 'opacity-45 cursor-not-allowed' : ''
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  {isExpired
                    ? lang === 'hi' ? 'एक्सपायर्ड' : 'Expired'
                    : lang === 'hi' ? 'कार्ट में जोड़ें' : 'Add to Cart'}
                </button>
                <a
                  href={buildDairyItemShareUrl(product, activeVar, lang, whatsappPrimary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Order via WhatsApp"
                  className="ak-btn-wa inline-flex items-center justify-center rounded-xl p-2.5"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onSpeak(speakText)}
                  aria-label="Listen"
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-2.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAssetModal(product);
                  }}
                  aria-label="Asset manager"
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-2.5 text-[var(--ak-brand-secondary)] cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
