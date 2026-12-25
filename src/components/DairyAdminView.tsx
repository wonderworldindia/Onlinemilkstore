import React, { useRef, useState } from 'react';
import {
  Download,
  FileDown,
  Globe,
  Image as ImageIcon,
  Plus,
  Printer,
  RotateCcw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { BRAND_INFO, DAIRY_CATEGORIES } from '../data/dairyCatalog';
import { DAIRY_SVGS } from '../data/dairySvgArt';
import { DairyCategoryId, DairyHubState, DairyProduct, Lang, ProductVariant } from '../types/dairy';
import {
  buildPromptsPackJson,
  downloadTextFile,
  exportCatalogToCsv,
  formatINR,
  validateImportedCatalog,
} from '../utils/dairyHub';
import { downloadCatalogPdf } from '../utils/dairyPdf';

interface DairyAdminViewProps {
  lang: Lang;
  state: DairyHubState;
  onUpdateVariantPrice: (productId: string, variantId: string, price: number) => void;
  onToggleStock: (productId: string) => void;
  onToggleFeatured: (productId: string) => void;
  onAddProduct: (product: DairyProduct) => { ok: boolean; error?: string };
  onDeleteProduct: (productId: string) => void;
  onOpenAssetModal: (product: DairyProduct) => void;
  onImportState: (next: DairyHubState) => void;
  onResetDefaults: () => void;
  onOpenPrintView: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const DairyAdminView: React.FC<DairyAdminViewProps> = ({
  lang,
  state,
  onUpdateVariantPrice,
  onToggleStock,
  onToggleFeatured,
  onAddProduct,
  onDeleteProduct,
  onOpenAssetModal,
  onImportState,
  onResetDefaults,
  onOpenPrintView,
  onNotify,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | DairyCategoryId>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [sku, setSku] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [category, setCategory] = useState<DairyCategoryId>('milk');
  const [containerLabel, setContainerLabel] = useState('Foil Pouch');
  const [variantLabel, setVariantLabel] = useState('500 ml');
  const [variantPrice, setVariantPrice] = useState('');
  const [formErr, setFormErr] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  const filtered =
    catFilter === 'all' ? state.products : state.products.filter((p) => p.category === catFilter);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    const cleanSku = sku.trim().toUpperCase();
    const numPrice = Number(variantPrice);
    if (!cleanSku || !nameEn.trim() || !numPrice || numPrice <= 0) {
      setFormErr(
        lang === 'hi'
          ? 'SKU, अंग्रेज़ी नाम और सही मूल्य आवश्यक है।'
          : 'SKU, English name, and valid price are required.'
      );
      return;
    }

    const svgMap: Record<DairyCategoryId, string> = {
      milk: DAIRY_SVGS.fullCreamMilk,
      curd: DAIRY_SVGS.matkaCurd,
      paneer: DAIRY_SVGS.malaiPaneer,
      ghee: DAIRY_SVGS.desiGhee,
      sweets: DAIRY_SVGS.pedaPlatter,
    };

    const newVariant: ProductVariant = {
      id: variantLabel.trim().toLowerCase().replace(/\s+/g, '-') || 'std',
      labelHi: variantLabel.trim() || '1 नग',
      labelEn: variantLabel.trim() || '1 unit',
      price: numPrice,
    };

    const newProd: DairyProduct = {
      id: `akd-${Date.now()}`,
      sku: cleanSku,
      category,
      nameHi: nameHi.trim() || nameEn.trim(),
      nameEn: nameEn.trim(),
      descHi: `${nameHi.trim() || nameEn.trim()} — ताज़ा शुद्ध डेयरी उत्पाद।`,
      descEn: `Fresh ${nameEn.trim()} supplied daily via Kamal Doodh Bhandar.`,
      containerLabel: containerLabel.trim() || 'Sealed Dairy Pack',
      featured: false,
      inStock: true,
      variants: [newVariant],
      imagePrompt: `Studio product photography of ${nameEn.trim()} in ${containerLabel.trim() || 'clean dairy packaging'} on bright neutral marble, soft diffused daylight, commercial quality, no text.`,
      fallbackSvg: svgMap[category],
    };

    const res = onAddProduct(newProd);
    if (!res.ok) {
      setFormErr(res.error || 'Could not add product');
      return;
    }
    setSku('');
    setNameEn('');
    setNameHi('');
    setVariantPrice('');
    setShowAdd(false);
    onNotify(
      lang === 'hi' ? `${newProd.nameHi} जोड़ा गया` : `${newProd.nameEn} added to catalog`,
      'success'
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = validateImportedCatalog(parsed);
      if (!res.ok) {
        onNotify(res.error, 'error');
        return;
      }
      onImportState(res.state);
      onNotify(
        lang === 'hi'
          ? `${res.state.products.length} उत्पाद बैकअप से रिस्टोर हुए`
          : `Restored ${res.state.products.length} products from JSON`,
        'success'
      );
    } catch {
      onNotify(lang === 'hi' ? 'अमान्य JSON फ़ाइल' : 'Invalid JSON backup file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportJson = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      JSON.stringify(state, null, 2),
      `kamal-doodh-bhandar-backup-${stamp}.json`,
      'application/json'
    );
    onNotify(lang === 'hi' ? 'JSON बैकअप डाउनलोड हुआ' : 'JSON backup exported', 'success');
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      exportCatalogToCsv(state.products),
      `kamal-doodh-bhandar-rates-${stamp}.csv`,
      'text/csv;charset=utf-8;'
    );
    onNotify(lang === 'hi' ? 'CSV रेट लिस्ट डाउनलोड हुई' : 'CSV rate list exported', 'success');
  };

  const handleExportPrompts = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      buildPromptsPackJson(state.products),
      `kamal-doodh-bhandar-30-image-prompts-${stamp}.json`,
      'application/json'
    );
    onNotify(
      lang === 'hi' ? '30-आइटम HD प्रॉम्प्ट पैक डाउनलोड हुआ' : '30-item HD image prompt pack downloaded',
      'success'
    );
  };

  return (
    <div className="space-y-6 no-print">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--ak-ink)]">
            {lang === 'hi' ? 'एडमिन पैनल व UP/आगरा रेट मैनेजर' : 'Admin Panel & UP/Agra Rate Manager'}
          </h1>
          <p className="text-sm text-[var(--ak-ink-muted)]">
            {lang === 'hi'
              ? 'नए उत्पाद जोड़ें, प्रत्येक पैक साइज का बाज़ार भाव अपडेट करें, JSON/CSV बैकअप लें और Catalog PDF व GitHub HTML डाउनलोड करें।'
              : 'Add or edit products, update live UP/Agra pack rates, backup JSON/CSV, export PDF catalogs, and download standalone GitHub Pages HTML.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {lang === 'hi' ? 'नया उत्पाद जोड़ें' : 'Add Product'}
        </button>
      </div>

      {/* Export / Import / GitHub Standalone Toolbar */}
      <section className="ak-card rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-[var(--ak-ink)]">
          {lang === 'hi' ? 'बैकअप, PDF कैटलॉग व स्टैंडअलोन एक्सपोर्ट' : 'Backup, Catalog PDF & Standalone Export'}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenPrintView}
            className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'Download Catalog PDF (Print View)' : 'Download Catalog PDF (Print View)'}
          </button>
          <button
            type="button"
            onClick={() => {
              downloadCatalogPdf(state.products);
              onNotify(lang === 'hi' ? 'A4 PDF कैटलॉग डाउनलोड हुआ' : 'A4 PDF catalog downloaded', 'success');
            }}
            className="ak-btn-purple inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'A4 PDF रेट लिस्ट' : 'A4 PDF Price List'}
          </button>
          <a
            href="/apna-kirana-standalone.html"
            download="index.html"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-gold)] bg-[var(--ak-gold-soft)] text-[var(--ak-gold-ink)] px-4 py-2 text-xs font-bold hover:opacity-90"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'Standalone index.html (GitHub)' : 'Standalone index.html (GitHub Pages)'}
          </a>
          <button
            type="button"
            onClick={handleExportPrompts}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            {lang === 'hi' ? '30 HD प्रॉम्प्ट JSON' : '30 Prompts JSON'}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border-strong)] bg-[var(--ak-surface)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              onNotify(lang === 'hi' ? '30 डिफ़ॉल्ट उत्पाद रिस्टोर किए गए' : 'Reset to default 30-item catalog', 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] text-[var(--ak-ink-muted)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset 30 Items
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportJson} />
        </div>
        <div className="text-[11px] text-[var(--ak-ink-soft)] font-mono-num">
          {BRAND_INFO.hubTitleEn} · {state.products.length} items · Last updated{' '}
          {new Date(state.lastUpdated).toLocaleString('en-IN')}
        </div>
      </section>

      {/* Add Product Form */}
      {showAdd && (
        <form onSubmit={handleAddSubmit} className="ak-card rounded-2xl p-5 space-y-4">
          <div className="text-sm font-bold text-[var(--ak-ink)]">
            {lang === 'hi' ? 'कैटलॉग में नया डेयरी उत्पाद जोड़ें' : 'Add New Dairy Product'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU (e.g. AKD-031) *" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" />
            <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="English Name *" className="ak-input rounded-xl px-3 py-2 text-xs" />
            <input value={nameHi} onChange={(e) => setNameHi(e.target.value)} placeholder="हिन्दी नाम" className="ak-input rounded-xl px-3 py-2 text-xs" />
            <select value={category} onChange={(e) => setCategory(e.target.value as DairyCategoryId)} className="ak-input rounded-xl px-3 py-2 text-xs">
              {DAIRY_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'hi' ? c.labelHi : c.labelEn}
                </option>
              ))}
            </select>
            <input value={containerLabel} onChange={(e) => setContainerLabel(e.target.value)} placeholder="Container (e.g. Glass Jar)" className="ak-input rounded-xl px-3 py-2 text-xs" />
            <input value={variantLabel} onChange={(e) => setVariantLabel(e.target.value)} placeholder="Pack Size (e.g. 500 ml)" className="ak-input rounded-xl px-3 py-2 text-xs" />
            <input type="number" min="1" value={variantPrice} onChange={(e) => setVariantPrice(e.target.value)} placeholder="Rate ₹ *" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" />
            <button type="submit" className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">
              {lang === 'hi' ? 'उत्पाद सेव करें' : 'Save Product'}
            </button>
          </div>
          {formErr && <p className="text-xs font-semibold text-[var(--ak-bad)]" role="alert">{formErr}</p>}
        </form>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
            catFilter === 'all' ? 'ak-btn-primary' : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)]'
          }`}
        >
          {lang === 'hi' ? `सभी (${state.products.length})` : `All (${state.products.length})`}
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

      {/* UP/Agra Market Rates Table */}
      <div className="ak-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--ak-surface-alt)] text-[var(--ak-ink-muted)] border-b border-[var(--ak-border)]">
              <tr>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">{lang === 'hi' ? 'उत्पाद' : 'Product'}</th>
                <th className="py-3 px-4">{lang === 'hi' ? 'UP/आगरा पैक भाव (₹)' : 'UP/Agra Variant Rates (₹)'}</th>
                <th className="py-3 px-4">{lang === 'hi' ? 'स्थिति' : 'Stock'}</th>
                <th className="py-3 px-4 text-right">{lang === 'hi' ? 'क्रियाएँ' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ak-border)]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--ak-surface-alt)]/50">
                  <td className="py-3 px-4 font-mono-num text-[var(--ak-ink-soft)] whitespace-nowrap">{p.sku}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={p.customImage || p.photoUrl || p.fallbackSvg}
                        alt={p.nameEn}
                        className="w-10 h-8 rounded-md object-cover border border-[var(--ak-border)] shrink-0 bg-white"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--ak-ink)] truncate">
                          {lang === 'hi' ? p.nameHi : p.nameEn}
                        </div>
                        <div className="text-[11px] text-[var(--ak-ink-soft)] truncate">{p.containerLabel}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-2">
                      {p.variants.map((v) => (
                        <label key={v.id} className="inline-flex items-center gap-1 bg-[var(--ak-surface-alt)] border border-[var(--ak-border)] rounded-lg px-2 py-1">
                          <span className="text-[11px] text-[var(--ak-ink-muted)] whitespace-nowrap">{v.labelEn}</span>
                          <input
                            type="number"
                            min="1"
                            aria-label={`${p.nameEn} ${v.labelEn} price`}
                            value={v.price}
                            onChange={(e) => onUpdateVariantPrice(p.id, v.id, Math.max(1, Number(e.target.value) || 1))}
                            className="w-14 bg-transparent text-right font-mono-num font-bold text-[var(--ak-ink)] focus:outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleStock(p.id)}
                      className={`text-[11px] font-semibold cursor-pointer ${
                        p.inStock ? 'text-[var(--ak-ok)]' : 'text-[var(--ak-bad)]'
                      }`}
                    >
                      {p.inStock
                        ? lang === 'hi' ? 'उपलब्ध' : 'In Stock'
                        : lang === 'hi' ? 'समाप्त' : 'Out'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => onToggleFeatured(p.id)}
                      aria-label={`Toggle featured ${p.nameEn}`}
                      title="Toggle featured gold highlight"
                      className={`p-1.5 rounded-lg border border-[var(--ak-border)] cursor-pointer ${
                        p.featured ? 'text-[var(--ak-gold)] bg-[var(--ak-gold-soft)]' : 'text-[var(--ak-ink-soft)]'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" fill={p.featured ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAssetModal(p)}
                      aria-label={`Manage image ${p.nameEn}`}
                      title="HD Image / Prompt Manager"
                      className="p-1.5 rounded-lg border border-[var(--ak-border)] text-[var(--ak-brand)] cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteProduct(p.id);
                        onNotify(lang === 'hi' ? `${p.nameHi} हटाया गया` : `Deleted ${p.nameEn}`, 'info');
                      }}
                      aria-label={`Delete ${p.nameEn}`}
                      className="p-1.5 rounded-lg border border-[var(--ak-border)] text-[var(--ak-bad)] hover:bg-[var(--ak-bad-soft)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Readout Summary */}
      <div className="text-xs text-[var(--ak-ink-soft)]">
        {lang === 'hi'
          ? `प्रमुख (Golden) आइटम: ${state.products.filter((p) => p.featured).length} · शुरुआती न्यूनतम दर: ${formatINR(Math.min(...state.products.flatMap((p) => p.variants.map((v) => v.price))))}`
          : `Featured items: ${state.products.filter((p) => p.featured).length} · Lowest starting pack: ${formatINR(Math.min(...state.products.flatMap((p) => p.variants.map((v) => v.price))))}`}
      </div>
    </div>
  );
};
