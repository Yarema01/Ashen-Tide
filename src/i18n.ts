import { UK } from './data/uk';

export type Lang = 'en' | 'uk';

/** Values for the `{name}` places in a text. */
export type Params = Record<string, string | number>;

let lang: Lang = 'en';
/** English texts that were shown in Ukrainian without a translation. Read by tests. */
export const missing = new Set<string>();

export const getLang = (): Lang => lang;
export function setLang(l: Lang): void {
  lang = l;
}

/** The text in the chosen language. The English text itself is the key. */
export function tr(text: string, params?: Params): string {
  let s = text;
  if (lang === 'uk') {
    const found = UK[text];
    if (found !== undefined) s = found;
    // A text put together from translated parts comes through here again, and so do lists of keys. That is fine.
    else if (/[A-Za-z]{2}/.test(text) && !text.includes(' / ') && !/[А-яЄєІіЇїҐґ]/.test(text)) missing.add(text);
  }
  return params ? s.replace(/\{(\w+)\}/g, (all, k: string) => (k in params ? String(params[k]) : all)) : s;
}

/** Picks the right form for a number: [one, many] in English, [one, few, many] in Ukrainian. */
export function plural(n: number, en: [string, string], uk: [string, string, string]): string {
  if (lang === 'en') return n === 1 ? en[0] : en[1];
  const a = Math.abs(n) % 100;
  const b = a % 10;
  return a > 10 && a < 20 ? uk[2] : b === 1 ? uk[0] : b > 1 && b < 5 ? uk[1] : uk[2];
}

/** Puts speech in the quotation marks of the language. */
export function quote(text: string): string {
  if (lang === 'en') return `“${text}”`;
  // Ukrainian puts the full stop after the closing mark.
  return /[^.]\.$/.test(text) ? `«${text.slice(0, -1)}».` : `«${text}»`;
}

/** The language to start with, before the player has chosen one. */
export const systemLang = (): Lang => (typeof document !== 'undefined' && navigator.language.toLowerCase().startsWith('uk') ? 'uk' : 'en');

/** A number with a fixed count of decimals and the decimal mark of the language. */
export const fixed = (n: number, digits: number): string => (lang === 'uk' ? n.toFixed(digits).replace('.', ',') : n.toFixed(digits));

/** A number with the usual separators of the language. */
export const num = (n: number): string => n.toLocaleString(lang);
