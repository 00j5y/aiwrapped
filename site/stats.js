// Calcule les stats du Wrapped à partir du JSON produit par collect.py
import { PRICES } from './prices.js';

const FAMILY_VENDOR = { claude: 'Anthropic', gpt: 'OpenAI', codex: 'OpenAI', o3: 'OpenAI', o4: 'OpenAI', gemini: 'Google', grok: 'xAI', deepseek: 'DeepSeek', mistral: 'Mistral', kimi: 'Moonshot', glm: 'Zhipu', qwen: 'Qwen' };

const clean = id => id.replace(/^.*\//, '').replace(/-\d{8}$/, '').toLowerCase();

export function priceOf(id) {
  const k = clean(id);
  if (PRICES[k]) return PRICES[k];
  // sinon le plus long préfixe connu (ex : claude-sonnet-4-5-xyz -> claude-sonnet-4-5)
  let best = null;
  for (const key in PRICES) if (k.startsWith(key) && (!best || key.length > best.length)) best = key;
  return best && PRICES[best];
}

// "claude-opus-5-5" -> "Claude Opus 5.5", "gpt-6.1-sol" -> "GPT-6.1 Sol"
export function prettyModel(id) {
  const parts = clean(id).split('-');
  const out = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (/^\d+(\.\d+)?$/.test(p) && last && /\d$/.test(last)) out[out.length - 1] = last + '.' + p;
    else if (p === 'gpt' || p === 'glm') out.push(p.toUpperCase());
    else if (/^\d/.test(p) && (last === 'GPT' || last === 'GLM')) out[out.length - 1] = last + '-' + p;
    else out.push(p.charAt(0).toUpperCase() + p.slice(1));
  }
  return out.join(' ');
}

const family = id => {
  const p = clean(id).split('-');
  return p[0] === 'claude' ? 'claude ' + (p[1] || '') : p[0];
};

export function computeStats(d) {
  const tools = Object.entries(d.tools).filter(([, t]) => t.tokens > 0).sort((a, b) => b[1].tokens - a[1].tokens);
  const total = tools.reduce((s, [, t]) => s + t.tokens, 0);
  if (!total) throw new Error('Aucun token trouvé dans ce fichier.');

  let cacheRead = 0, output = 0, cost = 0;
  const models = [];
  for (const [id, m] of Object.entries(d.models)) {
    const t = m.input + m.cache_write + m.cache_read + m.output;
    cacheRead += m.cache_read; output += m.output;
    const p = priceOf(id);
    if (p) cost += (m.input * p[0] + m.output * p[1] + m.cache_read * p[2] + m.cache_write * p[3]) / 1e6;
    if (t > 0 && id !== 'inconnu') models.push({ id, name: prettyModel(id), tokens: t });
  }
  models.sort((a, b) => b.tokens - a.tokens);

  // famille dominante (Opus, Sonnet, GPT...) ou, à défaut, l'éditeur dominant
  const fam = {}, vendor = {};
  for (const m of models) {
    const f = family(m.id);
    (fam[f] ||= { tokens: 0, n: 0 }); fam[f].tokens += m.tokens; fam[f].n++;
    const v = FAMILY_VENDOR[clean(m.id).split('-')[0]] || 'autres';
    vendor[v] = (vendor[v] || 0) + m.tokens;
  }
  const topFam = Object.entries(fam).sort((a, b) => b[1].tokens - a[1].tokens)[0];
  const topVendor = Object.entries(vendor).sort((a, b) => b[1] - a[1])[0];
  const famLine = topFam && topFam[1].n > 1
    ? { label: topFam[0].replace(/^claude /, '').replace(/^./, c => c.toUpperCase()) + ', toutes versions confondues :', share: topFam[1].tokens / total }
    : topVendor && { label: `${topVendor[0]}, tous modèles confondus :`, share: topVendor[1] / total };

  // jours, mois, série
  const days = Object.entries(d.days).filter(([, v]) => v > 0).sort();
  const months = Array(12).fill(0);
  for (const [k, v] of days) months[+k.slice(5, 7) - 1] += v;
  const recordDay = days.reduce((a, b) => (b[1] > a[1] ? b : a), days[0]);
  let streak = 1, cur = 1;
  for (let i = 1; i < days.length; i++) {
    cur = (new Date(days[i][0]) - new Date(days[i - 1][0])) / 864e5 === 1 ? cur + 1 : 1;
    streak = Math.max(streak, cur);
  }
  const recordMonth = months.indexOf(Math.max(...months));
  const monthDays = new Set(days.filter(([k]) => +k.slice(5, 7) - 1 === recordMonth).map(([k]) => k)).size;

  // heures
  const hours = Array(24).fill(0);
  for (const [h, n] of Object.entries(d.hours)) hours[+h] += n;
  const responses = hours.reduce((a, b) => a + b, 0) || 1;
  const rank = [...hours.keys()].sort((a, b) => hours[b] - hours[a]);
  const night = hours.reduce((s, n, h) => s + (h >= 22 || h < 6 ? n : 0), 0) / responses;
  const lateHour = [0, 1, 2, 3, 4].sort((a, b) => hours[b] - hours[a])[0];
  const peak = rank[0];
  const share = (a, b) => hours.slice(a, b).reduce((x, y) => x + y, 0) / responses;
  const weekend = days.reduce((x, [k, v]) => x + ([0, 6].includes(new Date(k + 'T12:00').getDay()) ? v : 0), 0) / total;
  const subShare = tools.filter(([n]) => /^Sous-agents/.test(n)).reduce((x, [, t]) => x + t.tokens, 0) / total;
  const vendors = Object.values(vendor).filter(v => v / total >= 0.05).length;

  return {
    year: d.year, total, cacheShare: cacheRead / total, cost, output, novels: output / 130000,
    first: days[0][0], last: days[days.length - 1][0], activeDays: days.length,
    models: models.slice(0, 5).map(m => ({ ...m, share: m.tokens / total })), famLine,
    tools: tools.slice(0, 5).map(([name, t]) => ({ name, share: t.tokens / total, sessions: t.sessions })),
    recordDay: { date: recordDay[0], tokens: recordDay[1] }, streak, months, recordMonth, monthDays,
    peak: { hour: peak, n: hours[peak] }, night, lateHour: { hour: lateHour, rank: rank.indexOf(lateHour) + 1 },
    morning: share(5, 10), office: share(9, 18), weekend, subShare, vendors, burst: recordDay[1] / total,
    seed: total % 9973,
    sessions: tools.reduce((s, [, t]) => s + t.sessions, 0),
  };
}
