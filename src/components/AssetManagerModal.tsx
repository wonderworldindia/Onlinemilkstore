import React, { useRef, useState } from 'react';
import { Check, Copy, Download, ImagePlus, RotateCcw, Upload, X } from 'lucide-react';
import { DairyProduct, Lang } from '../types/dairy';
import { downloadTextFile } from '../utils/dairyHub';

interface AssetManagerModalProps {
  product: DairyProduct | null;
  lang: Lang;
  onClose: () => void;
  onUpdateImage: (productId: string, customImage: string | undefined) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const AssetManagerModal: React.FC<AssetManagerModalProps> = ({
  product,
  lang,
  onClose,
  onUpdateImage,
  onNotify,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!product) return null;

  const activeSrc = product.customImage || product.photoUrl || product.fallbackSvg;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(product.imagePrompt);
      setCopied(true);
      onNotify(lang === 'hi' ? 'HD फोटो प्रॉम्प्ट कॉपी हो गया' : 'HD studio prompt copied', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify(lang === 'hi' ? 'कॉपी नहीं हो सका' : 'Could not copy prompt', 'warn');
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      onNotify(
        lang === 'hi'
          ? 'केवल JPG, PNG या WebP फ़ोटो समर्थित हैं।'
          : 'Only JPG, PNG, or WebP images are supported.',
        'warn'
      );
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify(
        lang === 'hi'
          ? 'फ़ोटो का आकार 5 MB से कम होना चाहिए।'
          : 'Image file size must be 5 MB or less.',
        'warn'
      );
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      onUpdateImage(product.id, dataUrl);
      onNotify(
        lang === 'hi'
          ? `${product.nameHi} की नई फोटो इस डिवाइस पर सेव हुई (क्लाउड सिंक के लिए https:// URL उपयोग करें)।`
          : `Updated photo locally for ${product.nameEn} (use an https:// URL for cloud sync).`,
        'success'
      );
    } catch {
      onNotify(lang === 'hi' ? 'फोटो अपलोड विफल रहा' : 'Image upload failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://') && !trimmed.startsWith('data:image/')) {
      onNotify(lang === 'hi' ? 'कृपया सही https:// इमेज URL दर्ज करें' : 'Enter a valid https:// or data:image/ URL', 'warn');
      return;
    }
    if (trimmed.length > 500 && !trimmed.startsWith('data:image/')) {
      onNotify(lang === 'hi' ? 'URL 500 अक्षरों से छोटा होना चाहिए।' : 'Image URL must be 500 characters or fewer.', 'warn');
      return;
    }
    onUpdateImage(product.id, trimmed);
    setUrlInput('');
    onNotify(lang === 'hi' ? 'इमेज लिंक लागू हो गया' : 'Custom image URL applied', 'success');
  };

  const handleExportSvg = () => {
    try {
      const decoded = decodeURIComponent(product.fallbackSvg.replace('data:image/svg+xml;charset=UTF-8,', ''));
      downloadTextFile(decoded, `${product.sku.toLowerCase()}-fallback.svg`, 'image/svg+xml');
      onNotify(lang === 'hi' ? 'SVG फ़ाइल डाउनलोड हो गई' : 'Offline SVG asset exported', 'success');
    } catch {
      onNotify(lang === 'hi' ? 'SVG एक्सपोर्ट विफल' : 'Could not export SVG', 'error');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'hi' ? `${product.nameHi} इमेज प्रॉम्प्ट व एसेट मैनेजर` : `${product.nameEn} Image Prompt & Asset Manager`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm no-print"
      onClick={onClose}
    >
      <div
        className="ak-card w-full max-w-2xl rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--ak-border)] bg-[var(--ak-surface-alt)]">
          <div className="min-w-0">
            <div className="text-xs font-mono-num text-[var(--ak-ink-soft)]">
              {product.sku} · {product.containerLabel}
            </div>
            <h2 className="text-lg font-bold font-display text-[var(--ak-ink)] truncate">
              {lang === 'hi' ? `${product.nameHi} — HD एसेट मैनेजर` : `${product.nameEn} — HD Asset Manager`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'hi' ? 'बंद करें' : 'Close asset manager'}
            className="p-2 rounded-lg text-[var(--ak-ink-muted)] hover:bg-[var(--ak-surface)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden border border-[var(--ak-border)] bg-[var(--ak-surface-alt)]">
              <img
                src={activeSrc}
                alt={lang === 'hi' ? product.nameHi : product.nameEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 space-y-3">
              <div className="text-xs text-[var(--ak-ink-muted)]">
                {product.customImage
                  ? lang === 'hi'
                    ? 'वर्तमान में कस्टम अपलोड की गई इमेज सक्रिय है।'
                    : 'Using your custom uploaded/linked HD image.'
                  : product.photoUrl
                  ? lang === 'hi'
                    ? 'वर्तमान में बिल्ट-इन HD स्टूडियो फोटो सक्रिय है (ऑफलाइन SVG फ़ॉलबैक सुरक्षित है)।'
                    : 'Using built-in HD studio photography with offline SVG fallback.'
                  : lang === 'hi'
                  ? 'वर्तमान में ऑफलाइन मटेरियल-मैच्ड SVG स्टूडियो रेंडर सक्रिय है।'
                  : 'Using dedicated offline material-matched SVG studio render.'}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="ak-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'अपनी फोटो अपलोड करें' : 'Upload Photo'}
                </button>
                <button
                  type="button"
                  onClick={handleExportSvg}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface)] px-3 py-2 text-xs font-semibold text-[var(--ak-ink)] hover:border-[var(--ak-gold)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export SVG
                </button>
                {product.customImage && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateImage(product.id, undefined);
                      onNotify(lang === 'hi' ? 'डिफ़ॉल्ट इमेज रिस्टोर हुई' : 'Reset to default visual', 'info');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--ak-ink-muted)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />

              <form onSubmit={handleApplyUrl} className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={lang === 'hi' ? 'या HD इमेज URL पेस्ट करें...' : 'Or paste custom image URL...'}
                  className="ak-input flex-1 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="ak-btn-purple inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer shrink-0"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Swap
                </button>
              </form>
            </div>
          </div>

          {/* Dedicated HD Studio Photography Prompt */}
          <div className="rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--ak-ink)]">
                {lang === 'hi' ? 'HD स्टूडियो फोटोग्राफी प्रॉम्प्ट' : 'HD Studio Photography Prompt'}
              </span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="ak-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? (lang === 'hi' ? 'कॉपी हुआ' : 'Copied') : lang === 'hi' ? 'प्रॉम्प्ट कॉपी करें' : 'Copy Prompt'}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ak-ink-muted)] font-mono-num select-all">
              {product.imagePrompt}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
