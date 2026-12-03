// Données de démo synthétiques (aucune vraie personne) pour l'aperçu et le bouton « Essayer »
import type { WrappedFile } from './stats';

export function demoFile(year = new Date().getFullYear()): WrappedFile {
  const days: Record<string, number> = {};
  // activité qui monte en fin d'année, avec des creux le week-end
  for (let d = new Date(`${year}-03-02`); d < new Date(`${year}-12-01`); d.setDate(d.getDate() + 1)) {
    const m = d.getMonth(), wd = d.getDay();
    const base = 2e6 * Math.pow(1.55, m - 2) * (wd === 0 || wd === 6 ? 0.45 : 1);
    days[d.toISOString().slice(0, 10)] = Math.round(base * (0.6 + ((d.getDate() * 37) % 10) / 10));
  }
  const total = Object.values(days).reduce((a, b) => a + b, 0);
  const share = (x: number) => Math.round(total * x);
  const model = (x: number) => ({ input: share(x * 0.02), cache_write: share(x * 0.03), cache_read: share(x * 0.93), output: share(x * 0.02) });
  const hours: Record<string, number> = {};
  [40, 25, 12, 5, 2, 2, 4, 9, 20, 38, 52, 60, 48, 55, 66, 70, 74, 80, 72, 58, 50, 62, 70, 58].forEach((n, h) => (hours[h] = n * 30));
  return {
    version: 1, year, responses: 36000,
    tools: {
      'Claude Code': { tokens: share(0.55), sessions: 410 },
      Codex: { tokens: share(0.24), sessions: 620 },
      'Sous-agents Claude': { tokens: share(0.12), sessions: 380 },
      'Gemini CLI': { tokens: share(0.06), sessions: 90 },
      OpenCode: { tokens: share(0.03), sessions: 41 },
    },
    models: {
      'claude-opus-5-5': model(0.46), 'gpt-6.1-sol': model(0.22), 'claude-sonnet-5-5': model(0.15),
      'gemini-3-pro': model(0.09), 'devstral-2': model(0.05), 'deepseek-v4': model(0.03),
    },
    days, hours,
  };
}
