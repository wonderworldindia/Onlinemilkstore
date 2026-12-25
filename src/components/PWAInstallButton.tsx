import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { Lang } from '../types';

export const PWAInstallButton: React.FC<{ lang: Lang }> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kdb-border-strong)] bg-[var(--kdb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--kdb-ink)] hover:bg-[var(--kdb-surface-alt)] transition whitespace-nowrap shrink-0 cursor-pointer"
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
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kdb-border-strong)] bg-[var(--kdb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--kdb-ink)] hover:bg-[var(--kdb-surface-alt)] transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {lang === 'hi' ? 'iOS ऐप' : 'Install iOS'}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="kdb-card w-full max-w-sm rounded-2xl p-6 relative">
              <button
                type="button"
                aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-3 right-3 p-2 rounded-lg hover:bg-[var(--kdb-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-lg font-bold font-display">
                {lang === 'hi' ? 'iPhone / iPad पर इंस्टॉल करें' : 'Install on iPhone / iPad'}
              </h3>
              <p className="mt-2 text-sm text-[var(--kdb-ink-muted)] leading-relaxed">
                {lang === 'hi' ? (
                  <>1. Safari में नीचे <strong>Share</strong> बटन दबाएँ।<br />2. <strong>Add to Home Screen</strong> चुनें।</>
                ) : (
                  <>1. Tap the <strong>Share</strong> button in Safari.<br />2. Scroll down and tap <strong>Add to Home Screen</strong>.</>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="kdb-btn-primary mt-5 w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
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

export const OfflineIndicator: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>
        {lang === 'hi' ? 'ऑफ़लाइन मोड — डेटा सुरक्षित है' : 'Offline mode — Local data active'}
      </span>
    </div>
  );
};
