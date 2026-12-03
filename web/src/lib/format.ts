// Formatage des nombres et dates en français
export const nb = (n: number) => Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' ');
export const fr = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
export const pct = (s: number) => (s > 0 && s < 0.01 ? '< 1' : Math.round(s * 100)) + ' %';

export const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const MONTHS_LONG = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
export const shortDate = (iso: string) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]}`;

// 14,7 Md / 985 M / 12 k
export const short = (n: number) =>
  n >= 1e9 ? `${fr(n / 1e9)} Md` : n >= 1e6 ? `${Math.round(n / 1e6)} M` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : nb(n);

// gros nombre + unité : [14,7, "milliards de tokens"]
export function big(n: number): [string, string] {
  const f = (v: number, u: string): [string, string] => [v.toLocaleString('fr-FR', { maximumFractionDigits: v < 100 ? 1 : 0 }), u];
  if (n >= 1e9) return f(n / 1e9, 'milliards de tokens');
  if (n >= 1e6) return f(n / 1e6, 'millions de tokens');
  if (n >= 1e3) return f(n / 1e3, 'milliers de tokens');
  return [nb(n), 'tokens'];
}

export const money = (c: number) => (c >= 1000 ? `${fr(c / 1000)} k$` : `${nb(c)} $`);
