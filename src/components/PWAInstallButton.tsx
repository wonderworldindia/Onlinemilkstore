import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { Lang } from '../types/dairy';

export const PWAInstallButton: React.FC<{ lang: Lang }> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ak-brand)]/40 bg-[var(--ak-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ak-brand)] hover:bg-[var(--ak-surface-alt)] transition whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        {lang === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install App'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ak-ink)] hover:bg-[var(--ak-surface-alt)] transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {lang === 'hi' ? 'iOS ऐप' : 'Install iOS'}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="ak-card w-full max-w-sm rounded-2xl p-6 relative">
              <button
                type="button"
                aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-3 right-3 p-2 rounded-lg hover:bg-[var(--ak-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-lg font-bold font-display">
                {lang === 'hi' ? 'iPhone / iPad पर इंस्टॉल करें' : 'Install on iPhone / iPad'}
              </h3>
              <p className="mt-2 text-sm text-[var(--ak-ink-muted)] leading-relaxed">
                {lang === 'hi' ? (
                  <>1. Safari में नीचे <strong>Share</strong> बटन दबाएँ।<br />2. <strong>Add to Home Screen</strong> चुनें।</>
                ) : (
                  <>1. Tap the <strong>Share</strong> button in Safari.<br />2. Scroll down and tap <strong>Add to Home Screen</strong>.</>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="ak-btn-primary mt-5 w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
              >
                {lang === 'hi' ? 'समझ गया' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ lang: Lang; queuedCount?: number }> = ({ lang, queuedCount = 0 }) => {
  const isOnline = useOnlineStatus();
  if (isOnline && queuedCount === 0) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg no-print"
    >
      {isOnline ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <WifiOff className="w-3.5 h-3.5" />}
      <span>
        {!isOnline
          ? lang === 'hi'
            ? `ऑफ़लाइन मोड — ${queuedCount > 0 ? `${queuedCount} ऑर्डर कतार में` : 'कैटलॉग सुरक्षित है'}`
            : `Offline mode — ${queuedCount > 0 ? `${queuedCount} order(s) queued` : 'local catalog active'}`
          : lang === 'hi'
            ? `${queuedCount} ऑफ़लाइन ऑर्डर सिंक हो रहे हैं...`
            : `Syncing ${queuedCount} queued order(s)...`}
      </span>
    </div>
  );
};

export const PWAUpdateBanner: React.FC<{
  lang: Lang;
  onOfflineReady?: () => void;
}> = ({ lang, onOfflineReady }) => {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [applyUpdate, setApplyUpdate] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    let mounted = true;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (!mounted) return;
        const updateSW = registerSW({
          onNeedRefresh() {
            if (mounted) setNeedRefresh(true);
          },
          onOfflineReady() {
            if (mounted && onOfflineReady) onOfflineReady();
          },
        });
        setApplyUpdate(() => () => updateSW(true));
      })
      .catch(() => {
        // Ignore registration errors inside restricted iframes/previews.
      });
    return () => {
      mounted = false;
    };
  }, [onOfflineReady]);

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-50 ak-card flex items-center gap-3 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xl border border-[var(--ak-gold)]/60 no-print"
    >
      <RefreshCw className="w-4 h-4 text-[var(--ak-brand)] shrink-0" />
      <span className="text-[var(--ak-ink)] whitespace-nowrap">
        {lang === 'hi' ? 'नया वर्ज़न उपलब्ध है!' : 'A new update is ready!'}
      </span>
      <button
        type="button"
        onClick={() => {
          if (applyUpdate) void applyUpdate();
          else window.location.reload();
        }}
        className="ak-btn-primary rounded-lg px-3 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
      >
        {lang === 'hi' ? 'अपडेट करें' : 'Reload'}
      </button>
      <button
        type="button"
        aria-label={lang === 'hi' ? 'बंद करें' : 'Dismiss update notice'}
        onClick={() => setNeedRefresh(false)}
        className="p-1 rounded-md text-[var(--ak-ink-soft)] hover:text-[var(--ak-ink)] cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
