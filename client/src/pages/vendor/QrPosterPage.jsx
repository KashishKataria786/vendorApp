import { useEffect, useState } from 'react';
import { Download, ExternalLink, Printer } from 'lucide-react';
import { getApiUrl } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { BRAND } from '../../config/brand.js';
import { Button } from '../../components/ui/Button.jsx';
import { BrandMark } from '../../components/BrandMark.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';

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
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-divider print:hidden">
        <h1 className="font-display text-2xl font-extrabold text-text-primary">
          {t('qr.title')}
        </h1>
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
        <div className="bg-surface border border-border rounded-card p-3.5 flex items-center justify-between gap-3 print:hidden">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {t('qr.linkLabel')}
            </p>
            <p className="text-sm font-mono font-semibold text-text-primary truncate">{publicUrl}</p>
          </div>
          <a
            href={`/v/${vendor.slug}`}
            target="_blank"
            rel="noreferrer"
            className="min-h-[38px] px-3 rounded-md border border-border bg-surface-secondary text-text-primary hover:border-brand inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider shrink-0"
          >
            <span>Open</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Printable Poster (A5 / A4 friendly) */}
      <div className="bg-surface border-2 border-border-strong rounded-lg overflow-hidden max-w-md mx-auto print:max-w-none print:shadow-none">
        <div className="bg-sidebar-bg text-sidebar-text px-5 py-3 flex items-center justify-between border-b-2 border-border-strong">
          <span className="text-xs font-bold uppercase tracking-widest">{BRAND.name}</span>
          <span className="text-[11px] font-mono text-sidebar-muted">/v/{vendor?.slug}</span>
        </div>

        <div className="p-8 flex flex-col items-center text-center space-y-5">
          <div className="flex flex-col items-center gap-2">
            <BrandMark
              logoType={vendor?.logoType}
              logoIcon={vendor?.logoIcon}
              logoText={vendor?.logoText}
              logoUrl={vendor?.logoUrl}
              stallName={vendor?.stallName || BRAND.name}
              size="lg"
            />
            <h2 className="font-display text-3xl font-extrabold text-text-primary">
              {vendor?.stallName || BRAND.name}
            </h2>
          </div>

          <div className="p-4 bg-white border-2 border-border-strong rounded-card">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt={`QR code for ${vendor?.stallName || 'stall'}`}
                className="w-64 h-64 print:w-[8.5cm] print:h-[8.5cm] object-contain"
              />
            ) : (
              <div className="w-64 h-64 bg-surface-secondary flex flex-col items-center justify-center gap-2.5 text-text-muted text-xs font-bold uppercase">
                <Spinner size="lg" />
                <span>Generating QR...</span>
              </div>
            )}
          </div>

          <div className="space-y-1 pt-2 border-t border-dashed border-border w-full">
            <p className="font-display text-lg font-bold text-text-primary">
              Scan to view menu and order
            </p>
            <p className="font-display text-base font-semibold text-brand-strong">
              मेनू देखने और ऑर्डर करने के लिए स्कैन करें
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
