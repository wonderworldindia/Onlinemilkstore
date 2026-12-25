import React, { useState } from 'react';
import { Check, Copy, Download, ImagePlus } from 'lucide-react';
import { DAIRY_CATEGORIES } from '../data/dairyCatalog';
import { DairyCategoryId, DairyProduct, Lang } from '../types/dairy';
import { buildPromptsPackJson, downloadTextFile } from '../utils/dairyHub';

interface PromptsPackViewProps {
  lang: Lang;
  products: DairyProduct[];
  onOpenAssetModal: (product: DairyProduct) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const PromptsPackView: React.FC<PromptsPackViewProps> = ({
  lang,
  products,
  onOpenAssetModal,
  onNotify,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | DairyCategoryId>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items =
    catFilter === 'all' ? products : products.filter((p) => p.category === catFilter);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify(lang === 'hi' ? 'प्रॉम्प्ट कॉपी हुआ' : 'Prompt copied to clipboard', 'success');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      onNotify(lang === 'hi' ? 'कॉपी नहीं हो सका' : 'Clipboard copy failed', 'warn');
    }
  };

  const handleExportAll = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      buildPromptsPackJson(products),
      `kamal-doodh-bhandar-30-hd-prompts-${stamp}.json`,
      'application/json'
    );
    onNotify(lang === 'hi' ? 'सभी 30 प्रॉम्प्ट JSON में डाउनलोड हुए' : 'Exported all 30 HD prompts JSON', 'success');
  };

  return (
    <div className="space-y-6 no-print">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--ak-ink)]">
            {lang === 'hi' ? '30-आइटम HD स्टूडियो इमेज प्रॉम्प्ट पैक' : '30-Item HD Studio Image Prompt Pack'}
          </h1>
          <p className="text-sm text-[var(--ak-ink-muted)]">
            {lang === 'hi'
              ? 'प्रत्येक डेयरी उत्पाद के वास्तविक कंटेनर (ग्लास बोतल, स्टील जग, मिट्टी मटका, गोल्डन घी जार आदि) के अनुसार सटीक प्रॉम्प्ट।'
              : 'Container-accurate studio photography prompts for every item — copy any prompt, swap its live image, or export the full JSON pack.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportAll}
          className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          {lang === 'hi' ? 'सभी 30 प्रॉम्प्ट (JSON)' : 'Export All Prompts (JSON)'}
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
            catFilter === 'all' ? 'ak-btn-primary' : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)]'
          }`}
        >
          {lang === 'hi' ? `सभी (${products.length})` : `All (${products.length})`}
        </button>
        {DAIRY_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCatFilter(c.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
              catFilter === c.id ? 'ak-btn-primary' : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)]'
            }`}
          >
            {lang === 'hi' ? c.shortHi : c.shortEn}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((p) => (
          <article key={p.id} className="ak-card rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <img
                src={p.customImage || p.photoUrl || p.fallbackSvg}
                alt={p.nameEn}
                referrerPolicy="no-referrer"
                className="w-20 h-16 rounded-xl object-cover border border-[var(--ak-border)] shrink-0 bg-white"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-mono-num text-[var(--ak-ink-soft)]">
                  {p.sku} · {p.containerLabel}
                </div>
                <h2 className="text-sm font-bold text-[var(--ak-ink)] truncate">
                  {lang === 'hi' ? `${p.nameHi} (${p.nameEn})` : p.nameEn}
                </h2>
                <div className="mt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(p.id, p.imagePrompt)}
                    className="ak-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    {copiedId === p.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedId === p.id ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAssetModal(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ak-ink)] cursor-pointer"
                  >
                    <ImagePlus className="w-3 h-3" />
                    {lang === 'hi' ? 'इमेज बदलें' : 'Swap Image'}
                  </button>
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ak-ink-muted)] font-mono-num bg-[var(--ak-surface-alt)] border border-[var(--ak-border)] rounded-xl p-3 select-all">
              {p.imagePrompt}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
};
