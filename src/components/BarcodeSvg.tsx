import React from 'react';

interface BarcodeSvgProps {
  code: string;
  height?: number;
}

/**
 * Deterministic high-contrast visual SKU barcode SVG for printable shelf & counter labels.
 */
export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({ code, height = 34 }) => {
  const bars: { x: number; w: number }[] = [];
  let x = 4;
  // Guard start bars
  bars.push({ x, w: 2 }); x += 4;
  bars.push({ x, w: 2 }); x += 5;

  for (let i = 0; i < code.length; i++) {
    const c = code.charCodeAt(i);
    const pattern = [(c % 3) + 1, ((c >> 2) % 2) + 1, ((c >> 4) % 3) + 1];
    for (let j = 0; j < pattern.length; j++) {
      bars.push({ x, w: pattern[j] * 1.4 });
      x += pattern[j] * 1.4 + (j % 2 === 0 ? 2 : 3);
    }
  }
  // Guard end bars
  bars.push({ x, w: 2 }); x += 4;
  bars.push({ x, w: 2 }); x += 4;

  return (
    <svg
      viewBox={`0 0 ${x} ${height}`}
      className="w-full max-w-[140px]"
      style={{ height }}
      aria-label={`Barcode ${code}`}
      role="img"
    >
      <rect width={x} height={height} fill="#FFFFFF" />
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={2} width={b.w} height={height - 4} fill="#0D1B33" />
      ))}
    </svg>
  );
};
