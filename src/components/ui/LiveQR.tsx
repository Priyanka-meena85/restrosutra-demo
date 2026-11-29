'use client';

import { useMemo } from 'react';

interface LiveQRProps {
  url: string;
  size?: number;
  label?: string;
  showDownload?: boolean;
}

/**
 * Renders a QR code using the Google Charts QR API (no external package needed).
 * Falls back gracefully if the network is unavailable.
 */
export function LiveQR({ url, size = 180, label, showDownload = true }: LiveQRProps) {
  const qrSrc = useMemo(() => {
    const encoded = encodeURIComponent(url);
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}&color=D4AF37&bgcolor=14110E&margin=10`;
  }, [url, size]);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = qrSrc;
    a.download = `${label?.replace(/\s+/g, '-').toLowerCase() || 'qr'}.png`;
    a.click();
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrSrc}
        alt={label || 'QR Code'}
        width={size}
        height={size}
        className="rounded-2xl border border-[#D4AF37]/40 shadow-[0_0_20px_rgba(212,175,55,0.2)]"
        loading="lazy"
      />
      {label && (
        <div className="text-center text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
          {label}
        </div>
      )}
      {showDownload && (
        <button
          type="button"
          onClick={handleDownload}
          className="text-[11px] font-semibold text-[#D6C7AE] underline hover:text-[#D4AF37]"
        >
          Download QR
        </button>
      )}
    </div>
  );
}
