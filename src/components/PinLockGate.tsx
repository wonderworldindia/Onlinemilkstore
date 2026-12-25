import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { Lang } from '../types';

interface PinLockGateProps {
  lang: Lang;
  expectedPin: string;
  sectionLabel: string;
  onUnlock: () => void;
}

export const PinLockGate: React.FC<PinLockGateProps> = ({
  lang,
  expectedPin,
  sectionLabel,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === expectedPin) {
      setError('');
      onUnlock();
    } else {
      setError(lang === 'hi' ? 'गलत पिन! डिफ़ॉल्ट पिन 1234 है।' : 'Incorrect PIN. Default owner PIN is 1234.');
      setPin('');
    }
  };

  return (
    <div className="max-w-sm mx-auto py-10">
      <form onSubmit={handleSubmit} className="kdb-card rounded-2xl p-6 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[var(--kdb-accent-soft)] text-[var(--kdb-accent-ink)] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold font-display text-[var(--kdb-ink)]">
            {lang === 'hi' ? 'मालिक पिन सुरक्षा' : 'Owner PIN Protection'}
          </h2>
          <p className="text-xs text-[var(--kdb-ink-muted)]">
            {lang === 'hi'
              ? `${sectionLabel} खोलने के लिए 4 अंकों का पिन दर्ज करें (डिफ़ॉल्ट: 1234)`
              : `Enter your 4-digit PIN to open ${sectionLabel} (default: 1234)`}
          </p>
        </div>

        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="••••"
          aria-label="4-digit Owner PIN"
          className="kdb-input w-full rounded-xl py-3 text-center text-2xl font-mono-num tracking-[0.6em]"
        />

        {error && (
          <p className="text-xs font-semibold text-[var(--kdb-bad)]" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="kdb-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
        >
          {lang === 'hi' ? 'अनलॉक करें' : 'Unlock'}
        </button>
      </form>
    </div>
  );
};
