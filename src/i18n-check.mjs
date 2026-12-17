#!/usr/bin/env node
// Checks the page copy in src/i18n/{lang}.json against Spanish (the source): every file has the same
// keys, arrays of the same length, no empty strings, and every string has the same {placeholders}.
// The languages are the app's ten (dailybible packages/shared APP_LANGUAGES). `npm test` runs it, and
// src/build.mjs refuses to build when it fails.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LANGS = ['es', 'en', 'pt', 'it', 'fr', 'pl', 'ro', 'tl', 'ml', 'ht'];
const DIR = fileURLToPath(new URL('./i18n/', import.meta.url));

export const loadCopy = () =>
  Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(join(DIR, `${l}.json`), 'utf8'))]));

const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join(' ');

export function checkCopy(all = loadCopy()) {
  const errors = [];
  const src = all.es;
  const walk = (a, b, path, lang) => {
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || b.length !== a.length) errors.push(`${lang}: ${path.replace(/\.$/, '')} must be a list of ${a.length}`);
      else a.forEach((v, i) => walk(v, b[i], `${path.replace(/\.$/, '')}[${i}].`, lang));
    } else if (a && typeof a === 'object') {
      if (!b || typeof b !== 'object' || Array.isArray(b)) return errors.push(`${lang}: ${path} must be an object`);
      for (const k of Object.keys(a)) if (!(k in b)) errors.push(`${lang}: missing ${path}${k}`);
      for (const k of Object.keys(b)) if (!(k in a)) errors.push(`${lang}: extra ${path}${k}`);
      for (const k of Object.keys(a)) if (k in b) walk(a[k], b[k], `${path}${k}.`, lang);
    } else if (typeof b !== 'string' || !b.trim()) {
      errors.push(`${lang}: ${path.replace(/\.$/, '')} must be a non-empty string`);
    } else if (holes(a) !== holes(b)) {
      errors.push(`${lang}: ${path.replace(/\.$/, '')} has placeholders "${holes(b)}", Spanish has "${holes(a)}"`);
    } else if (/\{\{|\}\}/.test(b)) {
      errors.push(`${lang}: ${path.replace(/\.$/, '')} uses {{…}}; the site uses {…}`);
    }
  };
  for (const lang of LANGS) walk(src, all[lang], '', lang);
  for (const lang of LANGS) if (all[lang].page.months.length !== 12) errors.push(`${lang}: page.months needs 12 names`);
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const errors = checkCopy();
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log(`i18n ok: ${LANGS.length} languages match Spanish key for key`);
}
