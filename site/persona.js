// Textes personnalisés : genres, comparaisons et punchlines choisis selon les stats
const nb = n => Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' ');
const fr = (n, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const pct = s => Math.round(s * 100) + '&nbsp;%';

// choix stable par personne : même fichier = mêmes textes, deux personnes = textes différents
function pick(list, seed) {
  if (!list.length) return null;
  return list[Math.abs(Math.floor(seed)) % list.length];
}

// une comparaison n'est retenue que si elle donne un nombre "parlant" (entre 2 et 9 999)
function comparisons(defs, value, seed) {
  const ok = defs.map(d => ({ ...d, n: value / d.unit })).filter(d => d.n >= 2 && d.n < 1e4);
  const c = pick(ok, seed);
  return c ? c.text(c.n) : null;
}

const WORDS_PER_TOKEN = 0.75;

// sur le total (tout ce que les modèles ont lu + écrit)
const TOTAL_COMPARE = [
  { unit: 6e9, text: n => `C'est <b>${fr(n)} fois Wikipédia</b> en anglais, en entier.` },
  { unit: 1.45e6, text: n => `C'est <b>${nb(n)} fois</b> la saga Harry Potter. Les 7 tomes.` },
  { unit: 1e6, text: n => `De quoi relire la Bible <b>${nb(n)} fois</b>. Amen.` },
  { unit: 4e8, text: n => `L'équivalent de <b>${fr(n)} fois</b> le code source de Linux.` },
  { unit: 150 / WORDS_PER_TOKEN * 60 * 24 * 365, text: n => `Lu à voix haute sans pause, il faudrait <b>${fr(n)} ans</b>.` },
  // une page A4 ≈ 500 mots, 0,1 mm d'épaisseur, tour Eiffel 330 m
  { unit: 500 / WORDS_PER_TOKEN * 3.3e6, text: n => `Imprimé, ça ferait une pile de papier haute comme <b>${fr(n)} tours Eiffel</b>.` },
];

// sur ce que les agents ont écrit
const OUTPUT_COMPARE = [
  { unit: 130000, text: n => `l'équivalent de <b>${nb(n)} romans</b>` },
  { unit: 70, text: n => `de quoi poster <b>${nb(n)} tweets</b>` },
  { unit: 520, text: n => `soit <b>${nb(n)} lettres de motivation</b>` },
  { unit: 10, text: n => `environ <b>${nb(n)} lignes de code</b>` },
  { unit: 40 / WORDS_PER_TOKEN * 60 * 8, text: n => `<b>${nb(n)} journées de 8 h</b> si je l'avais tapé moi-même` },
  { unit: 4000, text: n => `<b>${nb(n)} mémoires de stage</b>` },
];

// sur le coût API, en dollars
const COST_COMPARE = [
  { unit: 3.5, text: n => `${nb(n)} cafés en terrasse` },
  { unit: 9, text: n => `${nb(n)} kebabs` },
  { unit: 1229, text: n => `${fr(n)} iPhone neufs` },
  { unit: 750, text: n => `${fr(n)} mois de loyer étudiant` },
  { unit: 70, text: n => `${nb(n)} jeux vidéo à leur sortie` },
  { unit: 12, text: n => `${nb(n)} mois de Spotify` },
];

export function cacheLine(s) {
  const p = pct(s.cacheShare);
  if (s.cacheShare >= 0.9) return pick([
    `Mes agents ont relu <b>${p}</b> de tout ça depuis leur cache. Ils ont une meilleure mémoire que moi.`,
    `<b>${p}</b> venait du cache. Mes agents connaissent mon code mieux que moi.`,
    `<b>${p}</b> de déjà-vu. Mes agents relisent plus que moi avant un partiel.`,
  ], s.seed);
  if (s.cacheShare >= 0.6) return `<b>${p}</b> venait du cache. Mes agents radotent, mais efficacement.`;
  return `Seulement <b>${p}</b> depuis le cache : chaque conversation était une première rencontre.`;
}

export const totalCompare = s => comparisons(TOTAL_COMPARE, s.total, s.seed);
export const outputCompare = s => comparisons(OUTPUT_COMPARE, s.output, s.seed + 1);

export function costLine(s) {
  const c = s.cost;
  const quip = c < 20 ? 'Même pas le prix d\'une pizza.'
    : c < 300 ? 'Moins cher qu\'une salle de sport à l\'année.'
    : c < 3000 ? 'J\'aurais pu m\'acheter un PC gamer à la place.'
    : 'Heureusement que je suis sur abonnement.';
  const eq = comparisons(COST_COMPARE, c, s.seed + 2);
  return { quip, eq: eq && `Au prix API, c'est ${eq}.` };
}

export function monthLine(s) {
  const active = s.months.filter(v => v > 0);
  const avg = active.reduce((a, b) => a + b, 0) / active.length;
  const x = s.months[s.recordMonth] / avg;
  if (active.length < 2) return 'Un seul mois, mais quel mois.';
  if (x >= 2.5) return `C'est <b>${fr(x)} fois</b> ma moyenne mensuelle. Il s'est passé quelque chose.`;
  if (x >= 1.4) return `<b>${fr(x)} fois</b> ma moyenne. Le mois où tout s'est accéléré.`;
  return 'Une année régulière, sans gros pic. Discipline.';
}

// ---------- genres : chacun a une condition et un score (à quel point c'est marqué) ----------
const GENRES = [
  { name: 'Night Shipper', score: s => s.night / 0.3, text: s => `<b>${pct(s.night)}</b> des réponses de mes agents tombent entre 22 h et 6 h. ${s.lateHour.hour} h du matin est ma ${s.lateHour.rank}<sup>e</sup> heure la plus chargée.` },
  { name: 'Early Bird', score: s => s.morning / 0.25, text: s => `<b>${pct(s.morning)}</b> de mes réponses arrivent entre 5 h et 10 h. Je code avant même mon café.` },
  { name: 'Weekend Warrior', score: s => s.weekend / 0.4, text: s => `<b>${pct(s.weekend)}</b> de mes tokens tombent le week-end. Le samedi, c'est fait pour shipper.` },
  { name: 'Chef d\'orchestre', score: s => s.subShare / 0.15, text: s => `<b>${pct(s.subShare)}</b> de mes tokens viennent de sous-agents. Je délègue, ils exécutent.` },
  { name: 'Marathonien', score: s => s.streak / 30, text: s => `<b>${s.streak} jours</b> d'affilée sans lâcher mes agents. Pas un seul jour off.` },
  { name: 'Binge Coder', score: s => s.burst / 0.06, text: s => `Mon jour record pèse <b>${pct(s.burst)}</b> de toute mon année. Quand je m'y mets, je m'y mets.` },
  { name: 'Polyglotte', score: s => s.vendors / 3, text: s => `<b>${s.vendors} éditeurs</b> de modèles utilisés sérieusement. Aucune loyauté, que des résultats.` },
  { name: 'Fidèle', score: s => (s.models[0]?.share || 0) / 0.7, text: s => `<b>${pct(s.models[0].share)}</b> de mes tokens sur ${s.models[0].name}. On ne change pas une équipe qui gagne.` },
  { name: 'Cache Wizard', score: s => (s.cacheShare - 0.8) / 0.15, text: s => `<b>${pct(s.cacheShare)}</b> de cache. Mes prompts sont recyclés comme jamais.` },
  { name: '9-to-5 Dev', score: s => s.office / 0.6, text: s => `<b>${pct(s.office)}</b> de mes réponses entre 9 h et 18 h. Horaires de bureau, carré.` },
];

export function genres(s) {
  const ranked = GENRES.map(g => ({ ...g, v: g.score(s) })).filter(g => g.v >= 1).sort((a, b) => b.v - a.v);
  const main = ranked[0] || { name: 'Golden Hour Coder', text: () => `Mon heure de pointe : <b>${s.peak.hour} h</b>. Un rythme bien à moi.` };
  return { name: main.name, text: main.text(s), also: ranked.slice(1, 4).map(g => g.name) };
}

export function closing(s) {
  return pick([
    ['On se revoit en ' + (s.year + 1) + '.', 'Eux ne dorment pas.'],
    ['Rendez-vous en ' + (s.year + 1) + '.', 'Mes agents ont déjà commencé.'],
    ['À l\'année prochaine.', 'Le contexte, lui, ne s\'efface pas.'],
  ], s.seed);
}
