import { ChefHat, Coffee, CupSoda, Flame, Sparkles, Store, UtensilsCrossed, Zap } from 'lucide-react';

export const DEFAULT_CUSTOM_THEME = {
  themePrimary: '#FC8019',
  themeSurface: '#FFF9F3',
  themeInk: '#1C1917',
  themeSidebar: '#181615',
  customerLayout: 'grid',
  cardRadius: 'soft',
};

export const LOGO_ICONS = [
  { id: 'store', label: 'Stall', Icon: Store },
  { id: 'coffee', label: 'Chai', Icon: Coffee },
  { id: 'utensils', label: 'Kitchen', Icon: UtensilsCrossed },
  { id: 'flame', label: 'Grill', Icon: Flame },
  { id: 'cup', label: 'Drinks', Icon: CupSoda },
  { id: 'chef', label: 'Chef', Icon: ChefHat },
  { id: 'zap', label: 'Express', Icon: Zap },
  { id: 'sparkles', label: 'Special', Icon: Sparkles },
];

export function getLogoIconComponent(iconId) {
  return LOGO_ICONS.find((entry) => entry.id === iconId)?.Icon || Store;
}

function parseHex(hex) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) return null;
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

function mixHex(hexA, hexB, weightB) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return hexA;
  const w = Math.max(0, Math.min(1, weightB));
  return toHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w
  );
}

function isLightHex(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return true;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.62;
}

const RADIUS_PRESETS = {
  sharp: { sm: '2px', md: '4px', card: '4px', lg: '6px', sheet: '8px' },
  soft: { sm: '6px', md: '8px', card: '12px', lg: '16px', sheet: '20px' },
  pill: { sm: '10px', md: '14px', card: '20px', lg: '24px', sheet: '28px' },
};

const CUSTOM_CSS_KEYS = [
  '--brand',
  '--brand-strong',
  '--brand-soft',
  '--brand-tint',
  '--brand-rgb',
  '--text-on-brand',
  '--background',
  '--surface-secondary',
  '--border',
  '--divider',
  '--text-primary',
  '--text-secondary',
  '--border-strong',
  '--sidebar-bg',
  '--sidebar-surface',
  '--sidebar-border',
  '--radius-sm',
  '--radius-md',
  '--radius-card',
  '--radius-lg',
  '--radius-sheet',
];

export function resetCustomTheme() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const prop of CUSTOM_CSS_KEYS) {
    root.style.removeProperty(prop);
  }
}

export function applyCustomTheme(config = {}) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isNight = root.getAttribute('data-theme') === 'night';

  const primary = parseHex(config.themePrimary) ? config.themePrimary : DEFAULT_CUSTOM_THEME.themePrimary;
  const surface = parseHex(config.themeSurface) ? config.themeSurface : DEFAULT_CUSTOM_THEME.themeSurface;
  const ink = parseHex(config.themeInk) ? config.themeInk : DEFAULT_CUSTOM_THEME.themeInk;
  const sidebar = parseHex(config.themeSidebar) ? config.themeSidebar : DEFAULT_CUSTOM_THEME.themeSidebar;
  const rgb = parseHex(primary);

  root.style.setProperty('--brand', primary);
  root.style.setProperty('--brand-strong', mixHex(primary, '#000000', 0.12));
  root.style.setProperty(
    '--brand-soft',
    isNight ? mixHex(primary, '#141210', 0.82) : mixHex(primary, '#FFFFFF', 0.88)
  );
  root.style.setProperty(
    '--brand-tint',
    isNight ? mixHex(primary, '#141210', 0.88) : mixHex(primary, '#FFFFFF', 0.94)
  );
  if (rgb) {
    root.style.setProperty('--brand-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  }
  root.style.setProperty('--text-on-brand', isLightHex(primary) ? '#1C1917' : '#FFFFFF');

  if (!isNight) {
    root.style.setProperty('--background', surface);
    root.style.setProperty('--surface-secondary', mixHex(surface, ink, 0.05));
    root.style.setProperty('--border', mixHex(surface, ink, 0.14));
    root.style.setProperty('--divider', mixHex(surface, ink, 0.08));
    root.style.setProperty('--text-primary', ink);
    root.style.setProperty('--text-secondary', mixHex(ink, surface, 0.34));
    root.style.setProperty('--border-strong', ink);
    root.style.setProperty('--sidebar-bg', sidebar);
    root.style.setProperty('--sidebar-surface', mixHex(sidebar, '#FFFFFF', 0.08));
    root.style.setProperty('--sidebar-border', mixHex(sidebar, '#FFFFFF', 0.14));
  } else {
    root.style.removeProperty('--background');
    root.style.removeProperty('--surface-secondary');
    root.style.removeProperty('--border');
    root.style.removeProperty('--divider');
    root.style.removeProperty('--text-primary');
    root.style.removeProperty('--text-secondary');
    root.style.removeProperty('--border-strong');
    root.style.removeProperty('--sidebar-bg');
    root.style.removeProperty('--sidebar-surface');
    root.style.removeProperty('--sidebar-border');
  }

  const radii = RADIUS_PRESETS[config.cardRadius] || RADIUS_PRESETS.soft;
  root.style.setProperty('--radius-sm', radii.sm);
  root.style.setProperty('--radius-md', radii.md);
  root.style.setProperty('--radius-card', radii.card);
  root.style.setProperty('--radius-lg', radii.lg);
  root.style.setProperty('--radius-sheet', radii.sheet);
}
