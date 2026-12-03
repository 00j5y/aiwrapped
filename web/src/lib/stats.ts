// Calcule les stats du Wrapped à partir du JSON produit par collect.py
import { PRICES } from './prices';
import { L } from './i18n';

export interface ModelUsage { input: number; cache_write: number; cache_read: number; output: number }
export interface WrappedFile {
  version: 1;
  year: number;
  responses: number;
  tools: Record<string, { tokens: number; sessions: number }>;
  models: Record<string, ModelUsage>;
  days: Record<string, number>;
  hours: Record<string, number>;
}
export interface Share { name: string; share: number; tokens: number; sessions?: number; id?: string }
export interface Stats {
  year: number; total: number; cacheShare: number; cost: number; output: number;
  first: string; last: string; activeDays: number; sessions: number;
  models: Share[]; tools: Share[]; famLine: { label: string; share: number } | null;
  recordDay: { date: string; tokens: number }; streak: number;
  months: number[]; recordMonth: number; monthDays: number;
  peak: { hour: number; n: number }; night: number; lateHour: { hour: number; rank: number };
  morning: number; office: number; weekend: number; subShare: number; vendors: number; burst: number;
  seed: number;
}

// premier mot de l'id du modèle -> éditeur
const VENDOR: Record<string, string> = {
  claude: 'Anthropic', gpt: 'OpenAI', codex: 'OpenAI', o1: 'OpenAI', o3: 'OpenAI', o4: 'OpenAI',
  gemini: 'Google', gemma: 'Google', grok: 'xAI', deepseek: 'DeepSeek',
  mistral: 'Mistral', devstral: 'Mistral', codestral: 'Mistral', magistral: 'Mistral', ministral: 'Mistral', pixtral: 'Mistral',
  qwen: 'Qwen', qwq: 'Qwen', qwen3: 'Qwen', kimi: 'Moonshot', glm: 'Zhipu', minimax: 'MiniMax',
  llama: 'Meta', command: 'Cohere', sonar: 'Perplexity', nova: 'Amazon',
};

const clean = (id: string) => id.replace(/^.*\//, '').replace(/-\d{8}$/, '').toLowerCase();

export function priceOf(id: string) {
  const k = clean(id);
  if (PRICES[k]) return PRICES[k];
  // sinon le plus long préfixe connu (ex : claude-sonnet-4-5-xyz -> claude-sonnet-4-5)
  let best: string | null = null;
  for (const key in PRICES) if (k.startsWith(key) && (!best || key.length > best.length)) best = key;
  // sinon la variante la plus proche (ex : gemini-3-flash -> gemini-3-flash-preview, gemini-pro -> gemini-pro-latest)
  if (!best) for (const key in PRICES) if (key.startsWith(`${k}-`) && (!best || key.length < best.length)) best = key;
  return best ? PRICES[best] : null;
}

// "claude-opus-5-5" -> "Claude Opus 5.5", "gpt-6.1-sol" -> "GPT-6.1 Sol"
export function prettyModel(id: string) {
  const out: string[] = [];
  for (const p of clean(id).split('-')) {
    const last = out[out.length - 1];
    if (/^\d+(\.\d+)?$/.test(p) && last && /\d$/.test(last)) out[out.length - 1] = `${last}.${p}`;
    else if (p === 'gpt' || p === 'glm') out.push(p.toUpperCase());
    else if (/^\d/.test(p) && (last === 'GPT' || last === 'GLM')) out[out.length - 1] = `${last}-${p}`;
    else out.push(p.charAt(0).toUpperCase() + p.slice(1));
  }
  return out.join(' ');
}

const family = (id: string) => {
  const p = clean(id).split('-');
  return p[0] === 'claude' ? p[1] ?? 'claude' : p[0];
};

// collect.py nomme les agents en français (« Sous-agents Claude ») : traduit pour l'affichage
const toolName = (n: string) => L(n, n.replace(/^Sous-agents (.+)$/, '$1 subagents'));

export function isWrappedFile(d: unknown): d is WrappedFile {
  const f = d as WrappedFile;
  return !!f && f.version === 1 && typeof f.tools === 'object' && typeof f.models === 'object' && typeof f.days === 'object';
}

export function computeStats(d: WrappedFile): Stats {
  const tools = Object.entries(d.tools).filter(([, t]) => t.tokens > 0).sort((a, b) => b[1].tokens - a[1].tokens);
  const total = tools.reduce((s, [, t]) => s + t.tokens, 0);
  if (!total) throw new Error(L('Aucun token trouvé dans ce fichier.', 'No tokens found in this file.'));

  let cacheRead = 0, output = 0, cost = 0;
  const models: Share[] = [];
  for (const [id, m] of Object.entries(d.models)) {
    const t = m.input + m.cache_write + m.cache_read + m.output;
    cacheRead += m.cache_read;
    output += m.output;
    const p = priceOf(id);
    if (p) cost += (m.input * p[0] + m.output * p[1] + m.cache_read * p[2] + m.cache_write * p[3]) / 1e6;
    if (t > 0 && id !== 'inconnu') models.push({ id, name: prettyModel(id), tokens: t, share: t / total });
  }
  models.sort((a, b) => b.tokens - a.tokens);

  // famille dominante (Opus, Sonnet, GPT...) ou, à défaut, l'éditeur dominant
  const fam: Record<string, { tokens: number; n: number }> = {};
  const vendor: Record<string, number> = {};
  for (const m of models) {
    const f = family(m.id!);
    fam[f] ??= { tokens: 0, n: 0 };
    fam[f].tokens += m.tokens;
    fam[f].n++;
    const v = VENDOR[clean(m.id!).split('-')[0]] ?? 'autres';
    vendor[v] = (vendor[v] ?? 0) + m.tokens;
  }
  const topFam = Object.entries(fam).sort((a, b) => b[1].tokens - a[1].tokens)[0];
  const topVendor = Object.entries(vendor).sort((a, b) => b[1] - a[1])[0];
  const famLine = topFam && topFam[1].n > 1
    ? { label: `${topFam[0].charAt(0).toUpperCase()}${topFam[0].slice(1)}${L(', toutes versions confondues', ', all versions combined')}`, share: topFam[1].tokens / total }
    : topVendor ? { label: `${topVendor[0]}${L(', tous modèles confondus', ', all models combined')}`, share: topVendor[1] / total } : null;

  // jours, mois, série
  const days = Object.entries(d.days).filter(([, v]) => v > 0).sort(([a], [b]) => a.localeCompare(b));
  const months = Array<number>(12).fill(0);
  for (const [k, v] of days) months[+k.slice(5, 7) - 1] += v;
  const recordDay = days.reduce((a, b) => (b[1] > a[1] ? b : a), days[0]);
  let streak = 1, cur = 1;
  for (let i = 1; i < days.length; i++) {
    cur = (Date.parse(days[i][0]) - Date.parse(days[i - 1][0])) / 864e5 === 1 ? cur + 1 : 1;
    streak = Math.max(streak, cur);
  }
  const recordMonth = months.indexOf(Math.max(...months));
  const monthDays = days.filter(([k]) => +k.slice(5, 7) - 1 === recordMonth).length;

  // heures
  const hours = Array<number>(24).fill(0);
  for (const [h, n] of Object.entries(d.hours)) hours[+h] += n;
  const responses = hours.reduce((a, b) => a + b, 0) || 1;
  const rank = [...hours.keys()].sort((a, b) => hours[b] - hours[a]);
  const share = (a: number, b: number) => hours.slice(a, b).reduce((x, y) => x + y, 0) / responses;
  const lateHour = [0, 1, 2, 3, 4].sort((a, b) => hours[b] - hours[a])[0];
  const weekend = days.reduce((x, [k, v]) => x + ([0, 6].includes(new Date(`${k}T12:00`).getDay()) ? v : 0), 0) / total;
  const subShare = tools.filter(([n]) => n.startsWith('Sous-agents')).reduce((x, [, t]) => x + t.tokens, 0) / total;

  return {
    year: d.year, total, cacheShare: cacheRead / total, cost, output,
    first: days[0][0], last: days[days.length - 1][0], activeDays: days.length,
    sessions: tools.reduce((s, [, t]) => s + t.sessions, 0),
    models: models.slice(0, 5), famLine,
    tools: tools.slice(0, 5).map(([name, t]) => ({ name: toolName(name), tokens: t.tokens, share: t.tokens / total, sessions: t.sessions })),
    recordDay: { date: recordDay[0], tokens: recordDay[1] }, streak, months, recordMonth, monthDays,
    peak: { hour: rank[0], n: hours[rank[0]] }, night: share(22, 24) + share(0, 6),
    lateHour: { hour: lateHour, rank: rank.indexOf(lateHour) + 1 },
    morning: share(5, 10), office: share(9, 18), weekend, subShare,
    vendors: Object.values(vendor).filter(v => v / total >= 0.05).length,
    burst: recordDay[1] / total, seed: total % 9973,
  };
}
