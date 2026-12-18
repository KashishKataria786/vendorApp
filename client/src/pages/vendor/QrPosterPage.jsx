import { useEffect, useState } from 'react';
import { Download, ExternalLink, Printer } from 'lucide-react';
import { getApiUrl } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { BRAND } from '../../config/brand.js';
import { Button } from '../../components/ui/Button.jsx';

export default function QrPosterPage() {
  const { token, vendor } = useAuthStore();
  const { t } = useT(vendor?.language);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!token) return;
    let objectUrl = '';
    fetch(getApiUrl('/api/vendor/qr.png'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setQrUrl(objectUrl);
        }
      })
      .catch(() => {});

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token]);

  const publicUrl = vendor?.slug ? `${window.location.origin}/v/${vendor.slug}` : '';

  function handleDownload() {
    if (!qrUrl) return;
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `${vendor?.slug || 'stall'}-qr.png`;
    a.click();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="font-display text-[28px] leading-[34px]">{t('qr.title')}</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleDownload} disabled={!qrUrl}>
            <Download className="w-4 h-4" />
            <span>{t('qr.download')}</span>
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            <span>{t('qr.print')}</span>
          </Button>
        </div>
      </div>

      {publicUrl && (
        <div className="bg-paper border border-line rounded-card p-3 flex items-center justify-between gap-3 print:hidden">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted">{t('qr.linkLabel')}</p>
            <p className="text-sm font-bold truncate">{publicUrl}</p>
          </div>
          <a
            href={`/v/${vendor.slug}`}
            target="_blank"
            rel="noreferrer"
            className="min-h-[40px] px-3 rounded-btn border border-ink bg-chalk inline-flex items-center gap-1.5 text-sm font-bold shrink-0"
          >
            <span>Open</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      )}

      {/* Printable Poster (A5 / A4 friendly) */}
      <div className="bg-paper border-2 border-ink rounded-card overflow-hidden max-w-md mx-auto print:max-w-none print:border-2 print:shadow-none">
        <div className="shutter-bg text-white px-6 py-5 text-center border-b-2 border-ink">
          <h2 className="font-display text-4xl text-signboard">
            {vendor?.stallName || BRAND.name}
          </h2>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="p-3 bg-white border-2 border-ink rounded-card">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt={`QR code for ${vendor?.stallName || 'stall'}`}
                className="w-64 h-64 print:w-[8.5cm] print:h-[8.5cm] object-contain"
              />
            ) : (
              <div className="w-64 h-64 bg-chalk flex items-center justify-center text-muted">
                Loading QR...
              </div>
            )}
          </div>

          <div className="space-y-1">
            <p className="font-display text-2xl text-ink">Scan, order, enjoy.</p>
            <p className="font-display text-xl text-shutter-strong">
              स्कैन करें, ऑर्डर करें, स्वाद लें
            </p>
          </div>

          <p className="text-xs font-semibold text-muted">{BRAND.name}</p>
        </div>
      </div>
    </div>
  );
}
