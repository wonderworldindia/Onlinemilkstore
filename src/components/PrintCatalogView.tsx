import React from 'react';
import { ArrowLeft, FileDown, Printer } from 'lucide-react';
import { BRAND_INFO, DAIRY_CATEGORIES } from '../data/dairyCatalog';
import { DairyProduct, Lang } from '../types/dairy';
import { formatINR } from '../utils/dairyHub';
import { downloadCatalogPdf } from '../utils/dairyPdf';

interface PrintCatalogViewProps {
  lang: Lang;
  products: DairyProduct[];
  onBack: () => void;
}

export const PrintCatalogView: React.FC<PrintCatalogViewProps> = ({ lang, products, onBack }) => {
  return (
    <div className="space-y-6">
      {/* Screen-only print actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface)] px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {lang === 'hi' ? 'कैटलॉग पर वापस जाएँ' : 'Back to Catalog'}
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCatalogPdf(products)}
            className="ak-btn-purple inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            {lang === 'hi' ? 'A4 PDF डाउनलोड' : 'Save A4 PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {lang === 'hi' ? 'प्रिंट / PDF के रूप में सेव करें' : 'Print / Save as PDF'}
          </button>
        </div>
      </div>

      {/* Clean A4 Printable Sheet */}
      <article className="bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
        <header className="border-b-2 border-[#1D3587] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D3587]">
              {lang === 'hi' ? BRAND_INFO.hubTitleHi : BRAND_INFO.hubTitleEn}
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              {BRAND_INFO.poweredBy} · {BRAND_INFO.guideEn} · {BRAND_INFO.website}
            </p>
          </div>
          <div className="text-xs font-mono-num text-slate-700 sm:text-right">
            <div>WhatsApp: {BRAND_INFO.whatsappDisplay}</div>
            <div>{BRAND_INFO.email}</div>
            <div>{new Date().toLocaleDateString('en-IN')} · {products.length} Items</div>
          </div>
        </header>

        {DAIRY_CATEGORIES.map((cat) => {
          const items = products.filter((p) => p.category === cat.id);
          if (items.length === 0) return null;
          return (
            <section key={cat.id} className="space-y-3 print-avoid-break">
              <h2 className="text-sm font-bold text-[#5B2B9E] border-b border-slate-200 pb-1">
                {lang === 'hi' ? `${cat.labelHi} (${items.length})` : `${cat.labelEn} (${items.length})`}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((p) => (
                  <div
                    key={p.id}
                    className="border border-slate-200 rounded-xl p-3 flex gap-3 items-center print-avoid-break"
                  >
                    <img
                      src={p.customImage || p.photoUrl || p.fallbackSvg}
                      alt={p.nameEn}
                      className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono-num text-slate-500">
                        {p.sku} · {p.inStock ? 'Available' : 'Out'}
                      </div>
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {lang === 'hi' ? p.nameHi : p.nameEn}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#1D3587] mt-0.5 leading-snug">
                        {p.variants.map((v) => `${v.labelEn}: ${formatINR(v.price)}`).join(' · ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        <footer className="border-t border-slate-200 pt-3 flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
          <span>{BRAND_INFO.hubTitleEn} · {BRAND_INFO.regionEn}</span>
          <span>{BRAND_INFO.poweredBy} · WhatsApp: {BRAND_INFO.whatsappDisplay}</span>
        </footer>
      </article>
    </div>
  );
};
