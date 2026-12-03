// Textes personnalisés : genres, comparaisons et punchlines choisis selon les stats.
// Les passages entre **...** sont mis en valeur à l'affichage (voir <Rich>).
// Chaque texte existe en français et en anglais : L(fr, en) garde celui de la langue du site.
import type { Stats } from './stats';
import { dec, hour, nb, pct } from './format';
import { L } from './i18n';

// choix stable par personne : même fichier = mêmes textes, deux personnes = textes différents
const pick = <T,>(list: T[], seed: number): T | null => (list.length ? list[Math.abs(Math.floor(seed)) % list.length] : null);

interface Compare { unit: number; text: (n: number) => string }

// une comparaison n'est retenue que si elle donne un nombre "parlant" (entre 2 et 9 999)
function compare(defs: Compare[], value: number, seed: number) {
  const ok = defs.map(d => ({ ...d, n: value / d.unit })).filter(d => d.n >= 2 && d.n < 1e4);
  const c = pick(ok, seed);
  return c ? c.text(c.n) : null;
}

// 1st, 2nd, 3rd, 4th… (11th, 12th, 13th)
const ord = (n: number) => L(`${n}e`, `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`);

const WORDS_PER_TOKEN = 0.75;

// sur le total (tout ce que les modèles ont lu + écrit)
const TOTAL: Compare[] = [
  { unit: 6e9, text: n => L(`C'est **${dec(n)} fois Wikipédia** en anglais, en entier.`, `That's **${dec(n)} times** the whole of English Wikipedia.`) },
  { unit: 1.45e6, text: n => L(`C'est **${nb(n)} fois** la saga Harry Potter. Les 7 tomes.`, `That's the Harry Potter saga **${nb(n)} times**. All 7 books.`) },
  { unit: 1e6, text: n => L(`De quoi relire la Bible **${nb(n)} fois**. Amen.`, `Enough to read the Bible **${nb(n)} times**. Amen.`) },
  { unit: 4e8, text: n => L(`L'équivalent de **${dec(n)} fois** le code source de Linux.`, `The Linux source code, **${dec(n)} times** over.`) },
  { unit: (150 / WORDS_PER_TOKEN) * 60 * 24 * 365, text: n => L(`Lu à voix haute sans pause, il faudrait **${dec(n)} ans**.`, `Read out loud without a break, it would take **${dec(n)} years**.`) },
  // une page A4 ≈ 500 mots et 0,1 mm d'épaisseur, tour Eiffel 330 m
  { unit: (500 / WORDS_PER_TOKEN) * 3.3e6, text: n => L(`Imprimé, ça ferait une pile haute comme **${dec(n)} tours Eiffel**.`, `Printed out, the stack would be **${dec(n)} Eiffel Towers** tall.`) },
];

// sur ce que les agents ont écrit
const OUTPUT: Compare[] = [
  { unit: 130000, text: n => L(`l'équivalent de **${nb(n)} romans**`, `that's **${nb(n)} novels**`) },
  { unit: 70, text: n => L(`de quoi poster **${nb(n)} tweets**`, `enough for **${nb(n)} tweets**`) },
  { unit: 520, text: n => L(`soit **${nb(n)} lettres de motivation**`, `or **${nb(n)} cover letters**`) },
  { unit: 10, text: n => L(`environ **${nb(n)} lignes de code**`, `about **${nb(n)} lines of code**`) },
  { unit: (40 / WORDS_PER_TOKEN) * 60 * 8, text: n => L(`**${nb(n)} journées de 8 h** si je l'avais tapé moi-même`, `**${nb(n)} 8-hour days** if I'd typed it myself`) },
  { unit: 4000, text: n => L(`**${nb(n)} mémoires de stage**`, `**${nb(n)} term papers**`) },
];

// sur le coût API, en dollars
const COST: Compare[] = [
  { unit: 3.5, text: n => L(`${nb(n)} cafés en terrasse`, `${nb(n)} lattes`) },
  { unit: 9, text: n => L(`${nb(n)} kebabs`, `${nb(n)} burritos`) },
  { unit: 1229, text: n => L(`${dec(n)} iPhone neufs`, `${dec(n)} brand-new iPhones`) },
  { unit: 750, text: n => L(`${dec(n)} mois de loyer étudiant`, `${dec(n)} months of student rent`) },
  { unit: 70, text: n => L(`${nb(n)} jeux vidéo à leur sortie`, `${nb(n)} video games on launch day`) },
  { unit: 12, text: n => L(`${nb(n)} mois de Spotify`, `${nb(n)} months of Spotify`) },
];

export function cacheLine(s: Stats) {
  const p = pct(s.cacheShare);
  if (s.cacheShare >= 0.9) return pick(L([
    `Mes agents ont relu **${p}** de tout ça depuis leur cache. Ils ont une meilleure mémoire que moi.`,
    `**${p}** venait du cache. Mes agents connaissent mon code mieux que moi.`,
    `**${p}** de déjà-vu. Mes agents relisent plus que moi avant un partiel.`,
  ], [
    `My agents re-read **${p}** of it from cache. Their memory beats mine.`,
    `**${p}** came from cache. My agents know my code better than I do.`,
    `**${p}** déjà vu. My agents review more than I do before a final.`,
  ]), s.seed)!;
  if (s.cacheShare >= 0.6) return L(`**${p}** venait du cache. Mes agents radotent, mais efficacement.`, `**${p}** came from cache. My agents repeat themselves, efficiently.`);
  return L(`Seulement **${p}** depuis le cache : chaque conversation était une première rencontre.`, `Only **${p}** from cache: every chat was a first date.`);
}

export const totalCompare = (s: Stats) => compare(TOTAL, s.total, s.seed);
export const outputCompare = (s: Stats) => compare(OUTPUT, s.output, s.seed + 1);

export function costLine(s: Stats) {
  const c = s.cost;
  const quip = c < 20 ? L("Même pas le prix d'une pizza.", 'Less than a pizza.')
    : c < 300 ? L("Moins cher qu'une salle de sport à l'année.", 'Cheaper than a year at the gym.')
    : c < 3000 ? L("J'aurais pu m'acheter un PC gamer à la place.", 'Could have bought a gaming PC instead.')
    : L('Heureusement que je suis sur abonnement.', 'Thank god for subscriptions.');
  const eq = compare(COST, c, s.seed + 2);
  return { quip, eq: eq ? L(`Au prix API, c'est ${eq}.`, `At API prices, that's ${eq}.`) : null };
}

export function monthLine(s: Stats) {
  const active = s.months.filter(v => v > 0);
  if (active.length < 2) return L('Un seul mois, mais quel mois.', 'Just one month, but what a month.');
  const x = s.months[s.recordMonth] / (active.reduce((a, b) => a + b, 0) / active.length);
  if (x >= 2.5) return L(`C'est **${dec(x)} fois** ma moyenne mensuelle. Il s'est passé quelque chose.`, `That's **${dec(x)}x** my monthly average. Something happened.`);
  if (x >= 1.4) return L(`**${dec(x)} fois** ma moyenne. Le mois où tout s'est accéléré.`, `**${dec(x)}x** my average. The month it all sped up.`);
  return L('Une année régulière, sans gros pic. Discipline.', 'A steady year, no big spikes. Discipline.');
}

// ---------- genres : chacun a un score (à quel point c'est marqué), >= 1 = le genre s'applique ----------
interface Genre { name: string; score: (s: Stats) => number; text: (s: Stats) => string }
const GENRES: Genre[] = [
  { name: 'Night Shipper', score: s => s.night / 0.3, text: s => L(
    `**${pct(s.night)}** des réponses de mes agents tombent entre 22 h et 6 h. ${hour(s.lateHour.hour)} du matin est ma ${ord(s.lateHour.rank)} heure la plus chargée.`,
    `**${pct(s.night)}** of my agents' replies land between 10 PM and 6 AM. ${hour(s.lateHour.hour)} is my ${ord(s.lateHour.rank)} busiest hour.`) },
  { name: 'Early Bird', score: s => s.morning / 0.25, text: s => L(
    `**${pct(s.morning)}** de mes réponses arrivent entre 5 h et 10 h. Je code avant même mon café.`,
    `**${pct(s.morning)}** of my replies come in between 5 and 10 AM. Coding before coffee.`) },
  { name: 'Weekend Warrior', score: s => s.weekend / 0.4, text: s => L(
    `**${pct(s.weekend)}** de mes tokens tombent le week-end. Le samedi, c'est fait pour shipper.`,
    `**${pct(s.weekend)}** of my tokens land on weekends. Saturdays are for shipping.`) },
  { name: L("Chef d'orchestre", 'Conductor'), score: s => s.subShare / 0.15, text: s => L(
    `**${pct(s.subShare)}** de mes tokens viennent de sous-agents. Je délègue, ils exécutent.`,
    `**${pct(s.subShare)}** of my tokens come from subagents. I delegate, they execute.`) },
  { name: L('Marathonien', 'Marathoner'), score: s => s.streak / 30, text: s => L(
    `**${s.streak} jours** d'affilée sans lâcher mes agents. Pas un seul jour off.`,
    `**${s.streak} days** in a row with my agents. Not a single day off.`) },
  { name: 'Binge Coder', score: s => s.burst / 0.06, text: s => L(
    `Mon jour record pèse **${pct(s.burst)}** de toute mon année. Quand je m'y mets, je m'y mets.`,
    `My biggest day was **${pct(s.burst)}** of my whole year. When I'm in, I'm all in.`) },
  { name: L('Polyglotte', 'Polyglot'), score: s => s.vendors / 3, text: s => L(
    `**${s.vendors} éditeurs** de modèles utilisés sérieusement. Aucune loyauté, que des résultats.`,
    `**${s.vendors} model makers** used for real. No loyalty, just results.`) },
  { name: L('Fidèle', 'Loyalist'), score: s => (s.models[0]?.share ?? 0) / 0.7, text: s => L(
    `**${pct(s.models[0].share)}** de mes tokens sur ${s.models[0].name}. On ne change pas une équipe qui gagne.`,
    `**${pct(s.models[0].share)}** of my tokens on ${s.models[0].name}. Never change a winning team.`) },
  { name: 'Cache Wizard', score: s => (s.cacheShare - 0.8) / 0.15, text: s => L(
    `**${pct(s.cacheShare)}** de cache. Mes prompts sont recyclés comme jamais.`,
    `**${pct(s.cacheShare)}** cache hits. My prompts have never been so recycled.`) },
  { name: '9-to-5 Dev', score: s => s.office / 0.6, text: s => L(
    `**${pct(s.office)}** de mes réponses entre 9 h et 18 h. Horaires de bureau, carré.`,
    `**${pct(s.office)}** of my replies between 9 AM and 6 PM. Office hours, by the book.`) },
];

export function genres(s: Stats) {
  const ranked = GENRES.map(g => ({ ...g, v: g.score(s) })).filter(g => g.v >= 1).sort((a, b) => b.v - a.v);
  const main = ranked[0];
  return main
    ? { name: main.name, text: main.text(s), also: ranked.slice(1, 4).map(g => g.name) }
    : { name: 'Golden Hour Coder', text: L(`Mon heure de pointe : **${hour(s.peak.hour)}**. Un rythme bien à moi.`, `My peak hour: **${hour(s.peak.hour)}**. A rhythm all my own.`), also: [] };
}

export function closing(s: Stats): [string, string] {
  return pick<[string, string]>(L([
    [`On se revoit en ${s.year + 1}.`, 'Eux ne dorment pas.'],
    [`Rendez-vous en ${s.year + 1}.`, 'Mes agents ont déjà commencé.'],
    ["À l'année prochaine.", "Le contexte, lui, ne s'efface pas."],
  ], [
    [`See you in ${s.year + 1}.`, 'They never sleep.'],
    [`Same time in ${s.year + 1}.`, 'My agents already started.'],
    ['Until next year.', 'The context never fades.'],
  ]), s.seed)!;
}
