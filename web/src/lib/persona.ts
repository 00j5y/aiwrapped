// Textes personnalisés : genres, comparaisons et punchlines choisis selon les stats.
// Les passages entre **...** sont mis en valeur à l'affichage (voir <Rich>).
import type { Stats } from './stats';
import { fr, nb, pct } from './format';

// choix stable par personne : même fichier = mêmes textes, deux personnes = textes différents
const pick = <T,>(list: T[], seed: number): T | null => (list.length ? list[Math.abs(Math.floor(seed)) % list.length] : null);

interface Compare { unit: number; text: (n: number) => string }

// une comparaison n'est retenue que si elle donne un nombre "parlant" (entre 2 et 9 999)
function compare(defs: Compare[], value: number, seed: number) {
  const ok = defs.map(d => ({ ...d, n: value / d.unit })).filter(d => d.n >= 2 && d.n < 1e4);
  const c = pick(ok, seed);
  return c ? c.text(c.n) : null;
}

const WORDS_PER_TOKEN = 0.75;

// sur le total (tout ce que les modèles ont lu + écrit)
const TOTAL: Compare[] = [
  { unit: 6e9, text: n => `C'est **${fr(n)} fois Wikipédia** en anglais, en entier.` },
  { unit: 1.45e6, text: n => `C'est **${nb(n)} fois** la saga Harry Potter. Les 7 tomes.` },
  { unit: 1e6, text: n => `De quoi relire la Bible **${nb(n)} fois**. Amen.` },
  { unit: 4e8, text: n => `L'équivalent de **${fr(n)} fois** le code source de Linux.` },
  { unit: (150 / WORDS_PER_TOKEN) * 60 * 24 * 365, text: n => `Lu à voix haute sans pause, il faudrait **${fr(n)} ans**.` },
  // une page A4 ≈ 500 mots et 0,1 mm d'épaisseur, tour Eiffel 330 m
  { unit: (500 / WORDS_PER_TOKEN) * 3.3e6, text: n => `Imprimé, ça ferait une pile haute comme **${fr(n)} tours Eiffel**.` },
];

// sur ce que les agents ont écrit
const OUTPUT: Compare[] = [
  { unit: 130000, text: n => `l'équivalent de **${nb(n)} romans**` },
  { unit: 70, text: n => `de quoi poster **${nb(n)} tweets**` },
  { unit: 520, text: n => `soit **${nb(n)} lettres de motivation**` },
  { unit: 10, text: n => `environ **${nb(n)} lignes de code**` },
  { unit: (40 / WORDS_PER_TOKEN) * 60 * 8, text: n => `**${nb(n)} journées de 8 h** si je l'avais tapé moi-même` },
  { unit: 4000, text: n => `**${nb(n)} mémoires de stage**` },
];

// sur le coût API, en dollars
const COST: Compare[] = [
  { unit: 3.5, text: n => `${nb(n)} cafés en terrasse` },
  { unit: 9, text: n => `${nb(n)} kebabs` },
  { unit: 1229, text: n => `${fr(n)} iPhone neufs` },
  { unit: 750, text: n => `${fr(n)} mois de loyer étudiant` },
  { unit: 70, text: n => `${nb(n)} jeux vidéo à leur sortie` },
  { unit: 12, text: n => `${nb(n)} mois de Spotify` },
];

export function cacheLine(s: Stats) {
  const p = pct(s.cacheShare);
  if (s.cacheShare >= 0.9) return pick([
    `Mes agents ont relu **${p}** de tout ça depuis leur cache. Ils ont une meilleure mémoire que moi.`,
    `**${p}** venait du cache. Mes agents connaissent mon code mieux que moi.`,
    `**${p}** de déjà-vu. Mes agents relisent plus que moi avant un partiel.`,
  ], s.seed)!;
  if (s.cacheShare >= 0.6) return `**${p}** venait du cache. Mes agents radotent, mais efficacement.`;
  return `Seulement **${p}** depuis le cache : chaque conversation était une première rencontre.`;
}

export const totalCompare = (s: Stats) => compare(TOTAL, s.total, s.seed);
export const outputCompare = (s: Stats) => compare(OUTPUT, s.output, s.seed + 1);

export function costLine(s: Stats) {
  const c = s.cost;
  const quip = c < 20 ? "Même pas le prix d'une pizza."
    : c < 300 ? "Moins cher qu'une salle de sport à l'année."
    : c < 3000 ? "J'aurais pu m'acheter un PC gamer à la place."
    : 'Heureusement que je suis sur abonnement.';
  const eq = compare(COST, c, s.seed + 2);
  return { quip, eq: eq ? `Au prix API, c'est ${eq}.` : null };
}

export function monthLine(s: Stats) {
  const active = s.months.filter(v => v > 0);
  if (active.length < 2) return 'Un seul mois, mais quel mois.';
  const x = s.months[s.recordMonth] / (active.reduce((a, b) => a + b, 0) / active.length);
  if (x >= 2.5) return `C'est **${fr(x)} fois** ma moyenne mensuelle. Il s'est passé quelque chose.`;
  if (x >= 1.4) return `**${fr(x)} fois** ma moyenne. Le mois où tout s'est accéléré.`;
  return 'Une année régulière, sans gros pic. Discipline.';
}

// ---------- genres : chacun a un score (à quel point c'est marqué), >= 1 = le genre s'applique ----------
interface Genre { name: string; score: (s: Stats) => number; text: (s: Stats) => string }
const GENRES: Genre[] = [
  { name: 'Night Shipper', score: s => s.night / 0.3, text: s => `**${pct(s.night)}** des réponses de mes agents tombent entre 22 h et 6 h. ${s.lateHour.hour} h du matin est ma ${s.lateHour.rank}e heure la plus chargée.` },
  { name: 'Early Bird', score: s => s.morning / 0.25, text: s => `**${pct(s.morning)}** de mes réponses arrivent entre 5 h et 10 h. Je code avant même mon café.` },
  { name: 'Weekend Warrior', score: s => s.weekend / 0.4, text: s => `**${pct(s.weekend)}** de mes tokens tombent le week-end. Le samedi, c'est fait pour shipper.` },
  { name: "Chef d'orchestre", score: s => s.subShare / 0.15, text: s => `**${pct(s.subShare)}** de mes tokens viennent de sous-agents. Je délègue, ils exécutent.` },
  { name: 'Marathonien', score: s => s.streak / 30, text: s => `**${s.streak} jours** d'affilée sans lâcher mes agents. Pas un seul jour off.` },
  { name: 'Binge Coder', score: s => s.burst / 0.06, text: s => `Mon jour record pèse **${pct(s.burst)}** de toute mon année. Quand je m'y mets, je m'y mets.` },
  { name: 'Polyglotte', score: s => s.vendors / 3, text: s => `**${s.vendors} éditeurs** de modèles utilisés sérieusement. Aucune loyauté, que des résultats.` },
  { name: 'Fidèle', score: s => (s.models[0]?.share ?? 0) / 0.7, text: s => `**${pct(s.models[0].share)}** de mes tokens sur ${s.models[0].name}. On ne change pas une équipe qui gagne.` },
  { name: 'Cache Wizard', score: s => (s.cacheShare - 0.8) / 0.15, text: s => `**${pct(s.cacheShare)}** de cache. Mes prompts sont recyclés comme jamais.` },
  { name: '9-to-5 Dev', score: s => s.office / 0.6, text: s => `**${pct(s.office)}** de mes réponses entre 9 h et 18 h. Horaires de bureau, carré.` },
];

export function genres(s: Stats) {
  const ranked = GENRES.map(g => ({ ...g, v: g.score(s) })).filter(g => g.v >= 1).sort((a, b) => b.v - a.v);
  const main = ranked[0];
  return main
    ? { name: main.name, text: main.text(s), also: ranked.slice(1, 4).map(g => g.name) }
    : { name: 'Golden Hour Coder', text: `Mon heure de pointe : **${s.peak.hour} h**. Un rythme bien à moi.`, also: [] };
}

export function closing(s: Stats): [string, string] {
  return pick<[string, string]>([
    [`On se revoit en ${s.year + 1}.`, 'Eux ne dorment pas.'],
    [`Rendez-vous en ${s.year + 1}.`, 'Mes agents ont déjà commencé.'],
    ["À l'année prochaine.", "Le contexte, lui, ne s'efface pas."],
  ], s.seed)!;
}
