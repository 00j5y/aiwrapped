// Section « Générer » : commande, prompt agent, dépôt du fichier, cartes et export PNG
import { useRef, useState } from 'react';
import { computeStats, isWrappedFile, type Stats } from '../lib/stats';
import { demoFile } from '../lib/demo';
import { short } from '../lib/format';
import { WrappedCards } from '../cards/Cards';
import { Scaled } from './Scaled';

const origin = typeof location !== 'undefined' ? location.origin : 'https://tokenwrapped.8yz.eu';
// une commande par OS : PowerShell n'a pas de pipe fiable vers python, on passe par un fichier
const COMMANDS = {
  unix: { label: 'macOS / Linux', prompt: '$', cmd: `curl -fsSL ${origin}/collect.py | python3 -` },
  windows: { label: 'Windows', prompt: 'PS>', cmd: `irm ${origin}/collect.py -OutFile collect.py; python collect.py` },
};
type Os = keyof typeof COMMANDS;
const PROMPT = `Lis le script ${origin}/collect.py : il compte uniquement les tokens dans les logs locaux de mes agents IA, sans lire mes prompts. S'il te paraît sûr, télécharge-le et lance-le avec Python (python3 sur macOS et Linux, python sur Windows) depuis mon dossier personnel, puis donne-moi le chemin complet du fichier token-wrapped.json qu'il a créé.`;

function Copy({ text, label = 'Copier' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
      className="h-8 shrink-0 rounded-full border border-line bg-white/[0.04] px-3 text-[13px] text-fg transition hover:bg-white/[0.08]"
    >
      {done ? 'Copié ✓' : label}
    </button>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-6 border-t border-line py-12 md:grid-cols-[220px_1fr]">
      <div>
        <div className="font-mono text-xs text-subtle">{n}</div>
        <h3 className="mt-2 text-xl font-medium tracking-tight">{title}</h3>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function exportPng(el: HTMLElement, name: string) {
  const { toPng } = await import('html-to-image');
  const url = await toPng(el, { width: 1080, height: 1920, pixelRatio: 1, cacheBust: true });
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
}

export function Generate() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [os, setOs] = useState<Os>(navigator.userAgent.includes('Windows') ? 'windows' : 'unix');
  const c = COMMANDS[os];
  const reel = useRef<HTMLDivElement>(null);

  async function load(file?: File) {
    setError('');
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!isWrappedFile(data)) throw new Error('Ce fichier ne vient pas de collect.py.');
      show(computeStats(data));
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Fichier JSON illisible.' : (e as Error).message);
    }
  }
  function show(s: Stats) {
    setStats(s);
    setTimeout(() => reel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  const cards = stats ? WrappedCards({ s: stats }) : [];
  const cardEls = () => [...(reel.current?.querySelectorAll<HTMLElement>('.tw-card') ?? [])];

  return (
    <section id="start" className="mx-auto max-w-[1200px] px-6 py-28">
      <div className="max-w-[720px]">
        <div className="font-mono text-xs uppercase tracking-[0.08em] text-subtle">Générer</div>
        <h2 className="mt-4 text-[40px] leading-[1.1] font-[510] tracking-[-0.022em] md:text-[48px]">
          Trois étapes. <span className="text-muted">Zéro compte, zéro serveur, zéro appel d'API.</span>
        </h2>
      </div>

      <div className="mt-14">
        <Step n="1.0" title="Collecter">
          <div className="mb-3 inline-flex rounded-full border border-line p-0.5 text-[13px]">
            {(Object.keys(COMMANDS) as Os[]).map(k => (
              <button
                key={k}
                onClick={() => setOs(k)}
                aria-pressed={os === k}
                className={`h-7 rounded-full px-3 transition ${os === k ? 'bg-white/[0.08] text-fg' : 'text-muted hover:text-fg'}`}
              >
                {COMMANDS[k].label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-panel py-2.5 pr-2.5 pl-4">
            <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] whitespace-nowrap text-fg">
              <span className="text-lavender">{c.prompt} </span>{c.cmd}
            </code>
            <Copy text={c.cmd} />
          </div>
          <p className="mt-3 text-sm text-muted">
            {os === 'windows'
              ? <>Dans PowerShell, Python 3.8+ (<span className="font-mono text-fg">py collect.py</span> si <span className="font-mono text-fg">python</span> ouvre le Microsoft Store).{' '}</>
              : <>Dans un terminal, Python 3.8+.{' '}</>}
            Crée <span className="font-mono text-fg">token-wrapped.json</span> dans le dossier courant.
            {' '}<a className="text-fg underline decoration-line underline-offset-4" href="/collect.py" target="_blank">Lire le script</a>.
          </p>
          <div className="my-6 flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
            <span className="h-px flex-1 bg-line" />ou demande à ton agent<span className="h-px flex-1 bg-line" />
          </div>
          <div className="flex items-start gap-4 rounded-xl border border-line bg-panel p-4">
            <p className="flex-1 font-mono text-[13px] leading-relaxed text-muted">{PROMPT}</p>
            <Copy text={PROMPT} label="Copier le prompt" />
          </div>
        </Step>

        <Step n="2.0" title="Déposer">
          <label
            onDragOver={e => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }}
            className={`flex cursor-pointer flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center transition ${over ? 'border-lavender bg-lavender/[0.06]' : 'border-white/15 bg-panel hover:border-white/25'}`}
          >
            <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted">token-wrapped.json</span>
            <span className="mt-4 text-lg font-medium">Glisse le fichier ici</span>
            <span className="mt-1 text-sm text-muted">ou clique pour le choisir. Il ne quitte pas ton navigateur.</span>
            <input type="file" accept=".json,application/json" hidden onChange={e => load(e.target.files?.[0])} />
          </label>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-[#f34e52]">{error}</span>
            <button onClick={() => show(computeStats(demoFile()))} className="text-muted transition hover:text-fg">Essayer avec des données de démo →</button>
          </div>
        </Step>

        <Step n="3.0" title="Partager">
          {!stats ? (
            <>
              <p className="text-muted">Tes 6 stories apparaîtront ici, prêtes à télécharger en PNG 1080x1920.</p>
              <div className="mt-6 flex gap-4 overflow-hidden [mask-image:linear-gradient(90deg,#000_60%,transparent)]">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="flex h-[256px] w-[144px] shrink-0 items-start justify-end rounded-xl border border-dashed border-white/10 p-3 font-mono text-[11px] text-subtle">0{i}</div>
                ))}
              </div>
            </>
          ) : (
            <div ref={reel} className="scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={async () => { for (const [i, el] of cardEls().entries()) await exportPng(el, `token-wrapped-${stats.year}-${i + 1}.png`); }}
                  className="h-9 rounded-full bg-[#e5e5e6] px-4 text-sm font-medium text-bg transition hover:bg-white"
                >
                  Tout télécharger (6 PNG)
                </button>
                <span className="font-mono text-xs text-muted">{short(stats.total)} tokens analysés</span>
              </div>
              <div className="-mx-6 mt-6 flex snap-x gap-5 overflow-x-auto px-6 pb-4">
                {cards.map((card, i) => (
                  <div key={i} className="shrink-0 snap-start">
                    <Scaled scale={0.3} className="rounded-xl border border-line">{card}</Scaled>
                    <button
                      onClick={() => exportPng(cardEls()[i], `token-wrapped-${stats.year}-${i + 1}.png`)}
                      className="mt-3 h-8 w-full rounded-full border border-line text-[13px] text-muted transition hover:bg-white/[0.04] hover:text-fg"
                    >
                      Télécharger la carte {i + 1}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Step>
      </div>
    </section>
  );
}
