import en from './en';
import ta from './ta';
import hi from './hi';

export const DICTIONARIES = { en, ta, hi };

export const LANGUAGES = [
  { id: 'en', label: 'English', speechLang: 'en-IN' },
  { id: 'ta', label: 'தமிழ்', speechLang: 'ta-IN' },
  { id: 'hi', label: 'हिन्दी', speechLang: 'hi-IN' },
];

export function t(lang, key, vars = {}) {
  const dict = DICTIONARIES[lang] || en;
  const template = dict[key] ?? en[key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}
