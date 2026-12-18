import { customAlphabet } from 'nanoid';

const nanoid4 = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 4);

export function slugify(text) {
  const base = String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'stall';
}

export function makeUniqueSlug(stallName) {
  return `${slugify(stallName)}-${nanoid4()}`;
}
