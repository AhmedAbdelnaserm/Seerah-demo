import ar from './ar.js'; import en from './en.js';
const dicts = { ar, en }; let cur = 'ar';
export const setLang = (l) => { cur = dicts[l] ? l : 'ar'; };
export const getLang = () => cur;
export const t = (k) => dicts[cur][k] ?? dicts.ar[k] ?? k;
