// Formatage des nombres, dates et heures dans la langue du site
import { L } from './i18n';

export const LOCALE = L('fr-FR', 'en-US');
export const nb = (n: number) => Math.round(n).toLocaleString(LOCALE).replace(/ /g, ' ');
export const dec = (n: number, d = 1) => n.toLocaleString(LOCALE, { maximumFractionDigits: d });
export const pct = (s: number) => (s > 0 && s < 0.01 ? '< 1' : Math.round(s * 100)) + L(' %', '%');

export const MONTHS = L(
  ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
);
export const MONTHS_LONG = L(
  ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
);
export const shortDate = (iso: string) => {
  const d = +iso.slice(8, 10), m = MONTHS[+iso.slice(5, 7) - 1];
  return L(`${d} ${m}`, `${m} ${d}`);
};

// 17 h / 5 PM
export const hour = (h: number) => L(`${h} h`, `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`);

// 14,7 Md / 985 M / 12 k (14.7B en anglais)
export const short = (n: number) =>
  n >= 1e9 ? `${dec(n / 1e9)}${L(' Md', 'B')}` : n >= 1e6 ? `${Math.round(n / 1e6)}${L(' M', 'M')}` : n >= 1e3 ? `${Math.round(n / 1e3)}${L(' k', 'k')}` : nb(n);

// en toutes lettres pour les phrases : 1,7 milliard / 98 millions / 1.7 billion
export const long = (n: number) =>
  n >= 1e9 ? `${dec(n / 1e9)} ${L(n >= 2e9 ? 'milliards' : 'milliard', 'billion')}`
    : n >= 1e6 ? `${Math.round(n / 1e6)} ${L(n >= 2e6 ? 'millions' : 'million', 'million')}` : nb(n);

// gros nombre + unité : [14,7, "milliards de tokens"]
export function big(n: number): [string, string] {
  const f = (v: number, u: string): [string, string] => [v.toLocaleString(LOCALE, { maximumFractionDigits: v < 100 ? 1 : 0 }), u];
  if (n >= 1e9) return f(n / 1e9, L('milliards de tokens', 'billion tokens'));
  if (n >= 1e6) return f(n / 1e6, L('millions de tokens', 'million tokens'));
  if (n >= 1e3) return f(n / 1e3, L('milliers de tokens', 'thousand tokens'));
  return [nb(n), 'tokens'];
}

export const money = (c: number) =>
  c >= 1000 ? L(`${dec(c / 1000)} k$`, `$${dec(c / 1000)}k`) : L(`${nb(c)} $`, `$${nb(c)}`);
