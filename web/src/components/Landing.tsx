// Sections de la landing, en DA Linear : sombre, titres en deux tons, labels mono, filets fins
import type { ReactNode } from 'react';
import { Logo, LogoMark } from './Logo';
import { Scaled } from './Scaled';
import { WrappedCards } from '../cards/Cards';
import { computeStats } from '../lib/stats';
import { demoFile } from '../lib/demo';
import { L, lang, setLang } from '../lib/i18n';

const demo = computeStats(demoFile());
const demoCards = WrappedCards({ s: demo });

const Container = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto max-w-[1200px] px-6 ${className}`}>{children}</div>
);

export const Pill = ({ href, children, ghost = false }: { href: string; children: ReactNode; ghost?: boolean }) => (
  <a
    href={href}
    className={ghost
      ? 'inline-flex h-10 items-center rounded-full px-4 text-[15px] text-muted transition hover:text-fg'
      : 'inline-flex h-10 items-center rounded-full bg-[#e5e5e6] px-4 text-[15px] font-medium text-bg transition hover:bg-white'}
  >
    {children}
  </a>
);

export function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
      <Container className="flex h-16 items-center justify-between">
        <a href="#" className="text-fg"><Logo /></a>
        <nav className="hidden items-center gap-7 text-[13px] text-muted md:flex">
          <a href="#how" className="transition hover:text-fg">{L('Fonctionnement', 'How it works')}</a>
          <a href="#providers" className="transition hover:text-fg">Agents</a>
          <a href="#genres" className="transition hover:text-fg">Genres</a>
          <a href="#privacy" className="transition hover:text-fg">{L('Vie privée', 'Privacy')}</a>
          <a href="/collect.py" target="_blank" className="transition hover:text-fg">Script</a>
        </nav>
        <div className="flex items-center gap-3">
          {/* bascule de langue : la détection automatique se trompe parfois (navigateur en anglais, etc.) */}
          <button
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            aria-label={L('Switch to English', 'Passer en français')}
            className="font-mono text-[12px] text-muted transition hover:text-fg"
          >
            {lang === 'fr' ? 'EN' : 'FR'}
          </button>
          <a href="#start" className="inline-flex h-8 items-center rounded-full bg-[#e5e5e6] px-3.5 text-[13px] font-medium text-bg transition hover:bg-white">
            {L('Générer mon Wrapped', 'Make my Wrapped')}
          </a>
        </div>
      </Container>
    </header>
  );
}

const SIDEBAR = L(['Total', 'Coût', 'Mois par mois', 'Modèles', 'Genre', 'Résumé'], ['Total', 'Cost', 'Month by month', 'Models', 'Genre', 'Summary']);

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[700px] bg-[radial-gradient(60%_50%_at_30%_0%,rgb(143_166_255/0.12),transparent_70%)]" />
      <Container className="relative pt-24 md:pt-32">
        <a href="#start" className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] py-1 pr-3 pl-1 text-[13px] text-muted transition hover:text-fg">
          <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-fg">{L('Nouveau', 'New')}</span>
          {L('Mistral, DeepSeek, Qwen… 14 éditeurs de modèles reconnus →', 'Mistral, DeepSeek, Qwen… 14 model makers supported →')}
        </a>
        <h1 className="mt-8 max-w-[1000px] text-[48px] leading-[1.02] font-[590] tracking-[-0.03em] md:text-[72px]">
          {L('Ton Wrapped Spotify,', 'Your Spotify Wrapped,')}<br />{L('mais pour tes agents IA', 'but for your AI agents')}
        </h1>
        <p className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-muted md:text-lg">
          {L(
            'Ton année avec Claude Code, Codex, Gemini CLI, OpenCode… AI Wrapped lit les logs de tes agents IA, sur ta machine, et en fait 6 stories à partager. macOS, Linux ou Windows : gratuit, sans compte, sans IA.',
            'Your year with Claude Code, Codex, Gemini CLI, OpenCode… AI Wrapped reads your AI agents\' logs, on your machine, and turns them into 6 shareable stories. macOS, Linux or Windows: free, no account, no AI.',
          )}
        </p>
        <div className="mt-10 flex items-center gap-2">
          <Pill href="#start">{L('Générer mon Wrapped', 'Make my Wrapped')}</Pill>
          <Pill href="#how" ghost>{L('Comment ça marche →', 'How it works →')}</Pill>
        </div>

        {/* fenêtre d'app façon Linear, avec les cartes de démo */}
        <div className="relative mt-20 md:mt-24">
          <div className="overflow-hidden rounded-t-2xl border border-b-0 border-white/10 bg-panel shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_-30px_120px_-20px_rgb(143_166_255/0.15)]">
            <div className="flex h-11 items-center gap-2 border-b border-line px-4">
              {[0, 1, 2].map(i => <span key={i} className="size-3 rounded-full bg-white/10" />)}
              <span className="mx-auto font-mono text-xs text-subtle">aiwrapped.8yz.eu</span>
            </div>
            <div className="flex">
              <aside className="hidden w-[220px] shrink-0 border-r border-line p-3 text-[13px] md:block">
                <div className="flex items-center gap-2 px-2 py-1.5 text-fg"><LogoMark className="size-4" />Wrapped {demo.year}</div>
                <div className="mt-4 px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">Stories</div>
                {SIDEBAR.map((t, i) => (
                  <div key={t} className={`mt-0.5 flex items-center justify-between rounded-md px-2 py-1.5 ${i === 0 ? 'bg-white/[0.06] text-fg' : 'text-muted'}`}>
                    {t}<span className="font-mono text-[11px] text-subtle">0{i + 1}</span>
                  </div>
                ))}
                <div className="mt-6 px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">Agents</div>
                {demo.tools.slice(0, 4).map(t => (
                  <div key={t.name} className="mt-0.5 flex items-center justify-between px-2 py-1.5 text-muted">
                    <span className="truncate">{t.name}</span><span className="font-mono text-[11px] text-subtle">{Math.round(t.share * 100)} %</span>
                  </div>
                ))}
              </aside>
              <div className="flex min-w-0 flex-1 gap-5 overflow-hidden p-6 [mask-image:linear-gradient(90deg,#000_75%,transparent)]">
                {demoCards.slice(0, 4).map((c, i) => (
                  <Scaled key={i} scale={0.26} className="rounded-lg border border-line">{c}</Scaled>
                ))}
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
        </div>
      </Container>
    </section>
  );
}

export function Statement() {
  return (
    <Container className="py-28 md:py-36">
      <p className="max-w-[880px] text-[32px] leading-[1.2] font-[510] tracking-[-0.022em] md:text-[44px]">
        {L('Tes agents comptent chaque token.', 'Your agents count every token.')}{' '}
        <span className="text-muted">{L(
          "AI Wrapped les additionne, les compare et en tire ton profil : modèles préférés, heures de pointe, coût au prix API et ton genre de l'année.",
          'AI Wrapped adds them up, compares them and draws your profile: favorite models, peak hours, cost at API prices and your genre of the year.',
        )}</span>
      </p>
    </Container>
  );
}

// illustrations au trait pour les 3 colonnes
const Fig1 = () => (
  <svg viewBox="0 0 240 140" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1">
    <rect x="60" y="20" width="120" height="84" rx="6" /><path d="M40 116h160l-12 12H52z" />
    <rect x="96" y="48" width="48" height="34" rx="4" /><path d="M106 48v-8a14 14 0 0 1 28 0v8" />
    <circle cx="120" cy="64" r="4" /><path d="M120 68v6" />
  </svg>
);
const Fig2 = () => (
  <svg viewBox="0 0 240 140" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1">
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <rect key={i} x={36 + i * 22} y={110 - [20, 34, 28, 50, 44, 70, 62, 92][i]} width="12" height={[20, 34, 28, 50, 44, 70, 62, 92][i]} rx="2" />)}
    <path d="M30 112h180" strokeDasharray="2 4" />
  </svg>
);
const Fig3 = () => (
  <svg viewBox="0 0 240 140" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1">
    <rect x="70" y="14" width="64" height="112" rx="8" /><rect x="106" y="24" width="64" height="112" rx="8" fill="#08090a" />
    <path d="M118 52h40M118 62h28M118 104h40" /><path d="M118 82h20" strokeWidth="6" />
  </svg>
);

export function Features() {
  const items = [
    { fig: 'FIG 0.1', svg: <Fig1 />, title: L('100 % local', '100% local'), text: L(
      "Le script lit les compteurs de tokens dans tes logs. Il ne lit jamais tes prompts et rien n'est envoyé : tout se calcule dans ton navigateur.",
      'The script reads the token counters in your logs. It never reads your prompts and nothing is uploaded: everything is computed in your browser.') },
    { fig: 'FIG 0.2', svg: <Fig2 />, title: L('Vraiment personnalisé', 'Actually personal'), text: L(
      '10 genres, des dizaines de comparaisons (Wikipédia, kebabs, loyers, romans…) choisies selon tes chiffres. Deux Wrapped ne se ressemblent pas.',
      '10 genres, dozens of comparisons (Wikipedia, burritos, rent, novels…) picked from your numbers. No two Wrappeds look alike.') },
    { fig: 'FIG 0.3', svg: <Fig3 />, title: L('Prêt à poster', 'Ready to post'), text: L(
      '6 stories en 1080x1920, exportées en PNG en un clic. Format Instagram, TikTok, X ou LinkedIn.',
      '6 stories at 1080x1920, exported as PNG in one click. Sized for Instagram, TikTok, X or LinkedIn.') },
  ];
  return (
    <Container className="pb-28">
      <div id="how" className="grid scroll-mt-24 border-t border-line md:grid-cols-3">
        {items.map((it, i) => (
          <div key={it.fig} className={`pt-10 pb-4 md:px-8 ${i ? 'md:border-l md:border-line' : 'md:pl-0'}`}>
            <div className="font-mono text-[11px] tracking-[0.08em] text-subtle">{it.fig}</div>
            <div className="my-8 h-[140px] text-white/25">{it.svg}</div>
            <h3 className="text-[17px] font-[590] tracking-tight">{it.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{it.text}</p>
          </div>
        ))}
      </div>
    </Container>
  );
}

const AGENTS = [
  ['Claude Code', '~/.claude/projects'], ['Codex', '~/.codex/sessions'], ['Gemini CLI', '~/.gemini/tmp'],
  ['Antigravity', '~/.gemini/antigravity'],
  ['Qwen Code', '~/.qwen/tmp'], ['OpenCode', '~/.local/share/opencode'], ['Hermes', '~/.hermes/state.db'],
  ['Cline · Roo · Kilo', 'VS Code globalStorage'],
];
const VENDORS = ['Anthropic', 'OpenAI', 'Google', 'Mistral', 'DeepSeek', 'Qwen', 'Moonshot', 'xAI', 'Zhipu', 'MiniMax', 'Meta', 'Cohere', 'Perplexity', 'Amazon'];

export function Providers() {
  return (
    <Container className="py-28">
      <div id="providers" className="scroll-mt-24 grid gap-16 md:grid-cols-[1fr_1.4fr]">
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.08em] text-subtle">{L('Compatibilité', 'Compatibility')}</div>
          <h2 className="mt-4 text-[36px] leading-[1.1] font-[510] tracking-[-0.022em] md:text-[44px]">
            {L('Tous tes agents.', 'All your agents.')}<br /><span className="text-muted">{L('Tous les modèles.', 'Every model.')}</span>
          </h2>
          <p className="mt-6 max-w-[420px] text-[15px] leading-relaxed text-muted">
            {L(
              'Le coût est estimé au prix API public de 435 modèles. ChatGPT, claude.ai et le chat de Cursor ne gardent pas de compteur de tokens en local : ils ne peuvent pas être comptés.',
              "Cost is estimated from the public API prices of 435 models. ChatGPT, claude.ai and Cursor's chat don't keep token counters locally, so they can't be counted.",
            )}
          </p>
        </div>
        <div>
          <div className="grid border-t border-l border-line sm:grid-cols-2">
            {AGENTS.map(([n, p]) => (
              <div key={n} className="border-r border-b border-line px-5 py-4">
                <div className="text-[15px] font-[510]">{n}</div>
                <div className="mt-1 font-mono text-xs text-subtle">{p}</div>
              </div>
            ))}
            <div className="flex items-center border-r border-b border-line px-5 py-4 text-[13px] text-subtle">{L('Et ton agent ? Ouvre une issue.', 'Missing your agent? Open an issue.')}</div>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {VENDORS.map(v => (
              <span key={v} className="rounded-full border border-line px-3 py-1 text-[13px] text-muted">{v}</span>
            ))}
          </div>
        </div>
      </div>
    </Container>
  );
}

const GENRES = [
  { name: 'Night Shipper', text: L('Plus de 30 % de tes réponses entre 22 h et 6 h. Le code compile mieux au clair de lune.', 'Over 30% of your replies between 10 PM and 6 AM. Code compiles better by moonlight.'), bg: 'bg-[linear-gradient(160deg,#c9c3ff,#8fa6ff)]' },
  { name: L("Chef d'orchestre", 'Conductor'), text: L('Tes sous-agents bossent pendant que tu relis. Tu ne codes plus, tu diriges.', "Your subagents work while you review. You don't code anymore, you conduct."), bg: 'bg-[#e4f222]' },
  { name: 'Cache Wizard', text: L('95 % de cache. Tu payes les tokens au prix du recyclage.', '95% cache. You pay for tokens at recycling prices.'), bg: 'bg-[linear-gradient(160deg,#ffd9b8,#f7bf8b)]' },
  { name: 'Weekend Warrior', text: L("Le samedi, c'est sacré : side project et café froid.", 'Saturdays are sacred: side project and cold coffee.'), bg: 'bg-[linear-gradient(160deg,#b6f0ef,#83dcdc)]' },
];

export function Genres() {
  return (
    <Container className="pb-28">
      <div id="genres" className="scroll-mt-24">
        <div className="font-mono text-xs uppercase tracking-[0.08em] text-subtle">Genres</div>
        <h2 className="mt-4 max-w-[720px] text-[36px] leading-[1.1] font-[510] tracking-[-0.022em] md:text-[44px]">
          {L('Dix genres possibles.', 'Ten possible genres.')}{' '}
          <span className="text-muted">{L('Le tien dépend de tes horaires, de tes modèles et de ta régularité.', 'Yours depends on your hours, your models and how consistent you are.')}</span>
        </h2>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GENRES.map(g => (
            <div key={g.name} className={`flex min-h-[260px] flex-col justify-between rounded-2xl p-6 text-[#08090a] ${g.bg}`}>
              <p className="text-[17px] leading-snug font-[510]">{L(`« ${g.text} »`, `“${g.text}”`)}</p>
              <div className="mt-8 font-mono text-xs uppercase tracking-[0.08em] opacity-70">{g.name}</div>
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}

export function Privacy() {
  const rows = L([
    ['Ce que le script lit', 'Les champs usage (input, output, cache) et les horodatages de tes logs.'],
    ["Ce qu'il ne lit pas", "Tes prompts, les réponses, ton code, tes clés d'API."],
    ['Ce qui sort de ta machine', 'Rien. Le JSON reste chez toi et le site le lit dans ton navigateur.'],
    ['Ce que ça coûte', "0 €. Pas de compte, pas de pub, pas d'appel à une IA, pas de tracking."],
  ], [
    ['What the script reads', 'The usage fields (input, output, cache) and timestamps in your logs.'],
    ["What it doesn't read", 'Your prompts, the replies, your code, your API keys.'],
    ['What leaves your machine', 'Nothing. The JSON stays with you and the site reads it in your browser.'],
    ['What it costs', '$0. No account, no ads, no AI calls, no tracking.'],
  ]);
  return (
    <Container className="pb-28">
      <div id="privacy" className="grid scroll-mt-24 gap-12 border-t border-line pt-16 md:grid-cols-[1fr_1.4fr]">
        <h2 className="text-[36px] leading-[1.1] font-[510] tracking-[-0.022em] md:text-[44px]">
          {L('Tes logs restent', 'Your logs stay')}<br /><span className="text-muted">{L('sur ta machine.', 'on your machine.')}</span>
        </h2>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 border-b border-line py-5 sm:grid-cols-[200px_1fr]">
              <dt className="text-[15px] font-[510]">{k}</dt>
              <dd className="text-[15px] text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Container>
  );
}

export function Cta() {
  return (
    <Container className="pb-32">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-panel px-8 py-20 text-center">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_100%,rgb(143_166_255/0.18),transparent)]" />
        <LogoMark className="relative mx-auto size-12" />
        <h2 className="relative mt-8 text-[36px] leading-[1.1] font-[510] tracking-[-0.022em] md:text-[48px]">
          {L('Prêt à voir ton année ?', 'Ready to see your year?')}
        </h2>
        <p className="relative mt-4 text-muted">{L('Une commande, un fichier, six stories.', 'One command, one file, six stories.')}</p>
        <div className="relative mt-8 flex justify-center"><Pill href="#start">{L('Générer mon Wrapped', 'Make my Wrapped')}</Pill></div>
      </div>
    </Container>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="flex flex-col gap-4 py-10 text-[13px] text-subtle sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 text-muted"><LogoMark className="size-4" />AI Wrapped</span>
        <span>{L('Projet libre et gratuit. Non affilié à Anthropic, OpenAI, Google ni Spotify.', 'Free and open project. Not affiliated with Anthropic, OpenAI, Google or Spotify.')}</span>
        <a href="https://github.com/00j5y/aiwrapped" className="transition hover:text-fg">GitHub</a>
      </Container>
    </footer>
  );
}
