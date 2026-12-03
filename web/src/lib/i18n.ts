// Langue du site : ?lang= dans l'URL (une URL par langue pour Google), sinon le choix enregistré,
// sinon la langue du navigateur (anglais si ce n'est pas du français).
// Elle est fixée au chargement : changer de langue recharge la page, donc pas besoin de contexte React.
export type Lang = 'fr' | 'en';

const KEY = 'lang';

const isLang = (v: unknown): v is Lang => v === 'fr' || v === 'en';

function detect(): Lang {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (isLang(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch { /* stockage bloqué (navigation privée stricte) : on suit le navigateur */ }
  // première langue préférée qu'on sait afficher
  const pref = navigator.languages?.find(l => /^(fr|en)\b/i.test(l)) ?? navigator.language ?? '';
  return pref.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export const lang: Lang = detect();

// L('Bonjour', 'Hello') : renvoie la version de la langue courante
export const L = <T,>(fr: T, en: T): T => (lang === 'fr' ? fr : en);

export function setLang(l: Lang) {
  try { localStorage.setItem(KEY, l); } catch { /* tant pis, le choix ne sera pas retenu */ }
  // passe par l'URL : la page rechargée est aussi celle que Google indexe pour cette langue
  const u = new URL(location.href);
  u.searchParams.set('lang', l);
  location.assign(u);
}
