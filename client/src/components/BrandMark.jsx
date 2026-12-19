import { useEffect, useState } from 'react';
import { BRAND } from '../config/brand.js';
import { getLogoIconComponent } from '../lib/themes.js';

export function BrandMark({
  logoType = 'monogram',
  logoIcon = 'store',
  logoText = '',
  logoUrl = '',
  stallName = BRAND.shortName,
  size = 'md',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl, logoType]);

  const sizeMap = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };

  const iconSizeMap = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-7 h-7',
  };

  const boxClass = `${sizeMap[size] || sizeMap.md} rounded-md bg-brand text-text-on-brand font-display font-extrabold flex items-center justify-center shrink-0 overflow-hidden select-none shadow-card ${className}`;

  if (logoType === 'url' && logoUrl && !imgFailed) {
    return (
      <span className={`${sizeMap[size] || sizeMap.md} rounded-md border border-border bg-surface flex items-center justify-center shrink-0 overflow-hidden shadow-card ${className}`}>
        <img
          src={logoUrl}
          alt={stallName || BRAND.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  if (logoType === 'icon') {
    const Icon = getLogoIconComponent(logoIcon);
    return (
      <span className={boxClass} aria-hidden="true">
        <Icon className={iconSizeMap[size] || iconSizeMap.md} />
      </span>
    );
  }

  const fallbackChars = (logoText || stallName || BRAND.shortName)
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <span className={boxClass} aria-hidden="true">
      {fallbackChars}
    </span>
  );
}
