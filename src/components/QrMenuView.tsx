import React, { useState } from 'react';
import { Copy, Printer, Share2 } from 'lucide-react';
import { STORE_INFO } from '../data/store';
import { Lang, Product } from '../types';
import { buildUpiUri, buildWhatsAppUrl, formatINR } from '../utils/business';
import { QrCodeCanvas } from './QrCodeCanvas';

interface QrMenuViewProps {
  lang: Lang;
  products: Product[];
  upiId: string;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const QrMenuView: React.FC<QrMenuViewProps> = ({ lang, products, upiId, onNotify }) => {
  const [customAmount, setCustomAmount] = useState('');
  const pageUrl = typeof window !== 'undefined' ? window.location.href : `https://${STORE_INFO.website}`;
  const upiUri = buildUpiUri(upiId, STORE_INFO.defaultUpiPayee, Number(customAmount) || 0, 'Kamal Dairy Payment');

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      onNotify(lang === 'hi' ? 'मेनू लिंक कॉपी हो गया' : 'Menu link copied', 'success');
    } catch {
      onNotify(lang === 'hi' ? 'लिंक कॉपी नहीं हो सका' : 'Could not copy link', 'warn');
    }
  };

  const handleShareMenu = async () => {
    const text =
      lang === 'hi'
        ? `${STORE_INFO.nameHi} — ताज़ा दूध, पनीर, घी व मिठाई का डिजिटल मेनू देखें: ${pageUrl}`
        : `${STORE_INFO.nameEn} — View our fresh dairy & sweets digital menu: ${pageUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: STORE_INFO.nameEn, text, url: pageUrl });
        return;
      } catch {
        // Fallback below
      }
    }
    window.open(buildWhatsAppUrl(STORE_INFO.whatsappPrimary, text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--kdb-ink)]">
            {lang === 'hi' ? 'डिजिटल QR मेनू व शेयर स्टूडियो' : 'Digital QR Menu & Share Studio'}
          </h1>
          <p className="text-sm text-[var(--kdb-ink-muted)]">
            {lang === 'hi'
              ? 'काउंटर पर लगाने के लिए मेनू QR व UPI भुगतान QR तुरंत प्रिंट या शेयर करें।'
              : 'Print or share your storefront QR menu and dynamic UPI payment standee.'}
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'लिंक कॉपी' : 'Copy Link'}
          </button>
          <button
            type="button"
            onClick={handleShareMenu}
            className="kdb-btn-wa inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'शेयर' : 'Share'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'प्रिंट' : 'Print Standee'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-area">
        {/* Digital Menu Standee */}
        <div className="kdb-card rounded-2xl p-6 flex flex-col items-center text-center gap-4">
          <div className="text-xs font-semibold text-[var(--kdb-accent-ink)]">
            {STORE_INFO.addressEn}
          </div>
          <h2 className="text-2xl font-bold font-display text-[var(--kdb-ink)]">
            {STORE_INFO.nameHi}
          </h2>
          <p className="text-sm text-[var(--kdb-ink-muted)] -mt-2">{STORE_INFO.nameEn}</p>
          <QrCodeCanvas value={pageUrl} size={196} label="Storefront Digital Menu QR" />
          <p className="text-xs text-[var(--kdb-ink-muted)] max-w-xs">
            {lang === 'hi'
              ? 'ताज़ा रेट लिस्ट देखने और सीधा WhatsApp ऑर्डर करने के लिए स्कैन करें।'
              : 'Scan to browse today’s fresh dairy & sweets prices and order via WhatsApp.'}
          </p>
          <div className="text-xs font-mono-num text-[var(--kdb-ink-soft)] pt-2 border-t border-[var(--kdb-border)] w-full">
            📞 {STORE_INFO.phonePrimary} · {STORE_INFO.phoneSecondary}
          </div>
        </div>

        {/* Dynamic UPI Payment QR */}
        <div className="kdb-card rounded-2xl p-6 flex flex-col items-center text-center gap-4">
          <div className="text-xs font-semibold text-[var(--kdb-accent-ink)]">
            {lang === 'hi' ? 'त्वरित UPI भुगतान' : 'Instant UPI Payment'}
          </div>
          <h2 className="text-xl font-bold font-display text-[var(--kdb-ink)]">
            {STORE_INFO.defaultUpiPayee}
          </h2>
          <div className="w-full max-w-[220px] no-print">
            <label className="block text-xs text-[var(--kdb-ink-muted)] mb-1">
              {lang === 'hi' ? 'राशि दर्ज करें (वैकल्पिक ₹)' : 'Custom Amount (Optional ₹)'}
            </label>
            <input
              type="number"
              min="0"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder={lang === 'hi' ? 'जैसे: 250' : 'e.g. 250'}
              className="kdb-input w-full rounded-xl px-3 py-2 text-sm text-center font-mono-num"
            />
          </div>
          <QrCodeCanvas value={upiUri} size={196} label="Dynamic UPI Payment QR" />
          <div className="text-xs font-mono-num text-[var(--kdb-ink-muted)]">
            UPI: <strong>{upiId}</strong>
            {Number(customAmount) > 0 && ` · ${formatINR(Number(customAmount))}`}
          </div>
          <p className="text-xs text-[var(--kdb-ink-soft)]">
            PhonePe · Google Pay · Paytm · BHIM
          </p>
        </div>
      </div>

      {/* Printable Rate Sheet */}
      <div className="kdb-card rounded-2xl p-6 print-area">
        <h3 className="text-lg font-bold font-display mb-4 text-[var(--kdb-ink)]">
          {lang === 'hi' ? 'आज की ताज़ा रेट लिस्ट' : 'Today’s Price Rate Sheet'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between py-2 border-b border-[var(--kdb-border)]"
            >
              <span className="truncate pr-2 text-[var(--kdb-ink)]">
                {lang === 'hi' ? p.nameHi : p.nameEn}{' '}
                <span className="text-xs text-[var(--kdb-ink-soft)]">({lang === 'hi' ? p.unitHi : p.unitEn})</span>
              </span>
              <span className="font-mono-num font-bold text-[var(--kdb-ink)] shrink-0">
                {formatINR(p.price)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
