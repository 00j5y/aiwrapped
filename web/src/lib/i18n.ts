// Langue du site : le choix enregistré, sinon la langue du navigateur (anglais si ce n'est pas du français).
// Elle est fixée au chargement : changer de langue recharge la page, donc pas besoin de contexte React.
export type Lang = 'fr' | 'en';

const KEY = 'lang';

function detect(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'fr' || saved === 'en') return saved;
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
  location.reload();
}
