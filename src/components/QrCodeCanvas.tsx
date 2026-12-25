import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  label?: string;
  onDataUrl?: (url: string) => void;
  className?: string;
}

export const QrCodeCanvas: React.FC<QrCodeCanvasProps> = ({
  value,
  size = 180,
  label = 'QR Code',
  onDataUrl,
  className = '',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: '#0D1B33', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        onDataUrl?.(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [value, size, onDataUrl]);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-dashed border-[var(--kdb-border-strong)] bg-white text-xs text-slate-600 p-3 text-center ${className}`}
        style={{ width: size, height: size }}
      >
        QR unavailable
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`rounded-lg kdb-shimmer ${className}`}
        style={{ width: size, height: size }}
        aria-label={label}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={label}
      width={size}
      height={size}
      className={`rounded-lg bg-white p-1.5 border border-[var(--kdb-border)] ${className}`}
    />
  );
};
