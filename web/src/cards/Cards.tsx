// Les 6 stories 1080x1920 dans l'esprit d'un Wrapped musical : dégradé liquide en haut,
// fond sombre granuleux, une couleur d'accent par carte et une typo très large.
// data-at (ms) et data-fx décrivent l'entrée animée de chaque élément dans le lecteur (Story.tsx) :
// l'export PNG les ignore et capture la carte finale.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { Share, Stats } from '../lib/stats';
import { big, hour, long, money, MONTHS_LONG, pct, short, shortDate } from '../lib/format';
import { L } from '../lib/i18n';
import { cacheLine, costLine, genres, monthLine, outputCompare, totalCompare } from '../lib/persona';
import { bake, bakedSrc, blob, GRAIN, PALETTES, rng } from '../lib/art';
import { LogoMark } from '../components/Logo';
import { Rich } from '../components/Rich';
import type { Slide } from '../components/Story';

const W = 1080, H = 1920;
const SITE = 'AIWRAPPED.8YZ.EU';
export const BG = '#1a1a1a';
// Archivo à 125 % de largeur : l'équivalent d'une « Expanded Black »
export const WIDE: CSSProperties = { fontFamily: "'Archivo Variable', sans-serif", fontStretch: '125%' };
const BODY: CSSProperties = { fontFamily: "'Archivo Variable', sans-serif", fontStretch: '100%' };

const palOf = (i: number, s: Stats) => PALETTES[(i + s.seed) % PALETTES.length];

interface Art { svg: string; w: number; h: number }

function cardArt(i: number, s: Stats): Art {
  const pal = palOf(i, s);
  const rand = rng(s.seed + i * 7);
  const cx = Math.round(300 + rand() * 480);
  return { svg: blob({ w: W, h: H, seed: s.seed + i, colors: pal.rings, cx, cy: -120 - Math.round(rand() * 120), r: 1050 }), w: W, h: H };
}

function coverArt(s: Stats): Art {
  const cover = PALETTES[(s.seed + 3) % PALETTES.length];
  return { svg: blob({ w: 740, h: 740, seed: s.seed + 99, colors: cover.rings, cx: 370, cy: 370, r: 620, fade: null }), w: 740, h: 740 };
}

// dessine à l'avance tous les fonds des stories, pour que le lecteur n'affiche que des PNG déjà prêts
export function bakeStory(s: Stats) {
  const arts = [...[0, 1, 2, 3, 4, 5].map(i => cardArt(i, s)), coverArt(s)];
  return Promise.all(arts.map(a => bake(a.svg, a.w, a.h)));
}

// fond dessiné en PNG (voir bake) ; rien tant que le PNG n'est pas prêt, pour ne jamais dessiner le SVG à l'écran
function ArtImg({ art, className }: { art: Art; className: string }) {
  const [, setReady] = useState(0);
  const src = bakedSrc(art.svg);
  useEffect(() => {
    if (src) return;
    let alive = true;
    bake(art.svg, art.w, art.h).then(() => alive && setReady(n => n + 1));
    return () => { alive = false; };
  }, [src, art.svg, art.w, art.h]);
  return src ? <img src={src} alt="" className={className} /> : null;
}

// fond d'une carte (dégradé, halo, grain), réutilisé par la vignette « carte suivante » du lecteur :
// object-top garde le haut coloré quand la vignette est petite, et retombe pile sur la carte en plein écran
export function CardBg({ i, s }: { i: number; s: Stats }) {
  const pal = palOf(i, s);
  return (
    <>
      <ArtImg art={cardArt(i, s)} className="absolute inset-0 h-full w-full object-cover object-top" />
      {/* halo de la couleur d'accent dans les coins du bas */}
      <div className="absolute inset-0" style={{ background: `radial-gradient(60% 30% at 0% 100%, ${pal.accent}26, transparent), radial-gradient(50% 25% at 100% 100%, ${pal.accent}1a, transparent)` }} />
      <img src={GRAIN} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[0.18] mix-blend-screen" />
    </>
  );
}

function Frame({ i, s, children }: { i: number; s: Stats; children: ReactNode }) {
  const pal = palOf(i, s);
  return (
    <section
      className="tw-card relative overflow-hidden"
      style={{ width: W, height: H, background: BG, color: pal.accent, ...BODY, ['--c' as string]: pal.accent }}
    >
      <CardBg i={i} s={s} />
      <div className="relative h-full">{children}</div>
      <footer className="absolute inset-x-[72px] bottom-[64px] flex items-center justify-between">
        <span className="flex size-[104px] items-center justify-center rounded-full" style={{ background: pal.accent }}>
          <LogoMark className="size-[54px] text-[#1a1a1a]" />
        </span>
        <span className="text-[46px] font-[750] tracking-[-0.01em]" style={{ ...BODY, fontStretch: '108%' }}>{SITE}</span>
      </footer>
    </section>
  );
}

const Title = ({ children, className = '', at = 300 }: { children: ReactNode; className?: string; at?: number }) => (
  <h2 data-at={at} className={`text-center text-[68px] leading-[1.05] font-[850] tracking-[-0.02em] ${className}`} style={WIDE}>{children}</h2>
);
const Big = ({ children, size = 250, at = 800 }: { children: ReactNode; size?: number; at?: number }) => (
  <div
    data-at={at} data-fx="pop" data-count
    className="text-center leading-none font-[900] tracking-[-0.03em] whitespace-nowrap"
    style={{ ...WIDE, fontSize: size, textShadow: '0 0 90px color-mix(in srgb, var(--c) 55%, transparent)' }}
  >
    {children}
  </div>
);
const P = ({ text, className = '', at }: { text: string; className?: string; at: number }) => (
  <p data-at={at} className={`text-center text-[44px] leading-[1.3] font-[450] ${className}`}>
    <Rich text={text} strong="font-[800]" />
  </p>
);
const Label = ({ children }: { children: ReactNode }) => (
  <div className="text-[36px] font-[450] opacity-90">{children}</div>
);

function List({ rows, at }: { rows: Share[]; at: number }) {
  return (
    <ol className="mx-[80px]">
      {rows.map((r, i) => (
        <li key={r.name} data-at={at + i * 160} data-fx="left" className="flex items-baseline gap-[44px] border-t py-[38px] last:border-b" style={{ borderColor: 'color-mix(in srgb, var(--c) 45%, transparent)' }}>
          <span className="w-[30px] text-[44px] font-[450]">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate text-[62px] leading-none font-[850] tracking-[-0.02em]" style={{ ...WIDE, fontStretch: '112%' }}>{r.name}</span>
          <span className="text-[40px] font-[600] opacity-80">{pct(r.share)}</span>
        </li>
      ))}
    </ol>
  );
}

// taille du nom de genre pour que le mot le plus long tienne sur 920 px
const genreSize = (name: string, max = 190) => Math.min(max, Math.floor(920 / (Math.max(...name.split(' ').map(w => w.length)) * 0.8)));

export function WrappedCards({ s }: { s: Stats }) {
  const [n, unit] = big(s.total);
  const cost = costLine(s);
  const out = outputCompare(s);
  const tc = totalCompare(s);
  const g = genres(s);
  const max = Math.max(...s.months) || 1;

  return [
    <Frame key={1} i={0} s={s}>
      <div className="absolute inset-x-[80px] top-[640px] flex flex-col items-center">
        <Title>{L('Mon année en tokens', 'My year in tokens')}</Title>
        <div className="mt-[70px]"><Big size={300}>{n}</Big></div>
        <div data-at={1300} className="mt-[26px] text-[60px] font-[850]" style={WIDE}>{unit}</div>
        <P at={2600} className="mt-[90px]" text={cacheLine(s)} />
        {tc && <P at={3800} className="mt-[34px]" text={tc} />}
      </div>
    </Frame>,

    <Frame key={2} i={1} s={s}>
      <div className="absolute inset-x-[80px] top-[620px] flex flex-col items-center">
        <Title>{L('Mon année en dollars', 'My year in dollars')}</Title>
        <div className="mt-[70px]"><Big size={s.cost >= 1000 ? 270 : 290}>{money(s.cost)}</Big></div>
        <div data-at={1300} className="mt-[26px] text-[44px] font-[600]">{L('de tokens au prix API', 'in tokens at API prices')}</div>
        <p data-at={2400} className="mt-[80px] text-center text-[54px] leading-[1.2] font-[850]" style={{ ...WIDE, fontStretch: '110%' }}>{cost.quip}</p>
        {cost.eq && <P at={3400} className="mt-[40px]" text={cost.eq} />}
        <P at={4400} className="mt-[30px]" text={L(`Mes agents m'ont écrit **${long(s.output)}** de tokens${out ? ` : ${out}` : ''}.`, `My agents wrote me **${long(s.output)}** tokens${out ? `: ${out}` : ''}.`)} />
      </div>
    </Frame>,

    <Frame key={3} i={2} s={s}>
      <div className="absolute inset-x-[80px] top-[590px] flex flex-col items-center">
        <Title>{L('Mois par mois', 'Month by month')}</Title>
        <div className="mt-[60px] flex h-[520px] w-full items-end justify-between">
          {s.months.map((v, i) => {
            const top = i === s.recordMonth;
            return (
              <div key={i} className="flex h-full w-[62px] flex-col items-center justify-end">
                {top && <span data-at={1700} data-fx="pop" className="mb-[18px] text-[36px] font-[850] whitespace-nowrap" style={WIDE}>{short(v)}</span>}
                <div
                  data-at={700 + i * 70} data-fx="grow"
                  className="w-full origin-bottom rounded-[14px]"
                  style={{
                    height: v ? Math.max(26, (v / max) * 440) : 14,
                    background: 'var(--c)',
                    opacity: top ? 1 : v ? 0.32 : 0.12,
                    boxShadow: top ? '0 0 70px color-mix(in srgb, var(--c) 60%, transparent)' : 'none',
                  }}
                />
              </div>
            );
          })}
        </div>
        <div data-at={600} className="mt-[22px] flex w-full justify-between text-[30px] font-[800]" style={WIDE}>
          {'JFMAMJJASOND'.split('').map((l, i) => (
            <span key={i} className="w-[62px] text-center" style={{ opacity: i === s.recordMonth ? 1 : 0.5 }}>{l}</span>
          ))}
        </div>
        <P at={2400} className="mt-[60px]" text={L(
          `**${MONTHS_LONG[s.recordMonth]}**, mon mois record : **${long(s.months[s.recordMonth])}** de tokens en ${s.monthDays} jours actifs.`,
          `**${MONTHS_LONG[s.recordMonth]}**, my record month: **${long(s.months[s.recordMonth])}** tokens in ${s.monthDays} active days.`,
        )} />
        <P at={3600} className="mt-[30px]" text={monthLine(s)} />
      </div>
    </Frame>,

    <Frame key={4} i={3} s={s}>
      <div className="absolute inset-x-0 top-[560px]">
        <Title className="mb-[70px]">{L('Mes modèles préférés', 'My favorite models')}</Title>
        <List rows={s.models} at={800} />
        {s.famLine && <P at={2200} className="mx-[80px] mt-[56px]" text={L(`${s.famLine.label} : **${pct(s.famLine.share)}** de mes tokens.`, `${s.famLine.label}: **${pct(s.famLine.share)}** of my tokens.`)} />}
      </div>
    </Frame>,

    <Frame key={5} i={4} s={s}>
      <div className="absolute inset-x-[80px] top-[590px] flex flex-col items-center">
        <Title className="mb-[90px]">{L("Mon genre de l'année", 'My genre of the year')}</Title>
        <div
          className="text-center leading-[0.95] font-[900] tracking-[-0.03em]"
          style={{ ...WIDE, fontSize: genreSize(g.name), textShadow: '0 0 80px color-mix(in srgb, var(--c) 50%, transparent)' }}
        >
          {g.name.split(' ').map((w, i) => <div key={i} data-at={900 + i * 240} data-fx="pop">{w}</div>)}
        </div>
        <P at={2400} className="mt-[50px]" text={g.text} />
        {g.also.length > 0 && (
          <div data-at={3400} className="mt-[36px] flex flex-wrap items-center justify-center gap-[14px]">
            <span className="text-[30px] font-[600] opacity-80">{L('aussi', 'also')}</span>
            {g.also.map(a => (
              <span key={a} className="rounded-full border-2 px-[24px] py-[8px] text-[30px] font-[700]" style={{ borderColor: 'color-mix(in srgb, var(--c) 50%, transparent)' }}>{a}</span>
            ))}
          </div>
        )}
      </div>
      <div className="absolute inset-x-[80px] bottom-[230px] grid grid-cols-3 text-center">
        {[
          [L('Jour record', 'Top day'), shortDate(s.recordDay.date)],
          [L('Heure de pointe', 'Peak hour'), hour(s.peak.hour)],
          [L('Série', 'Streak'), L(`${s.streak} j`, `${s.streak} d`)],
        ].map(([l, v], i) => (
          <div key={l} data-at={4300 + i * 150}>
            <Label>{l}</Label>
            <div className="mt-[10px] text-[58px] font-[900] whitespace-nowrap" style={WIDE}>{v}</div>
          </div>
        ))}
      </div>
    </Frame>,

    <Frame key={6} i={5} s={s}>
      {/* « pochette » générée à partir des stats, comme une cover d'album */}
      <div data-at={200} data-fx="pop" className="absolute top-[110px] left-[170px] size-[740px] overflow-hidden" style={{ background: '#111', boxShadow: '0 30px 80px rgb(0 0 0 / 0.5)' }}>
        <ArtImg art={coverArt(s)} className="absolute inset-0 size-full" />
        <img src={GRAIN} alt="" className="absolute inset-0 size-full object-cover opacity-[0.15] mix-blend-screen" />
        <div className="absolute bottom-[34px] left-[40px] text-[120px] leading-none font-[900] tracking-[-0.03em] text-white" style={{ ...WIDE, textShadow: '0 4px 40px rgb(0 0 0 / 0.35)' }}>{s.year}</div>
        <LogoMark className="absolute top-[40px] right-[40px] size-[64px] text-white" />
      </div>
      <div className="absolute inset-x-[80px] top-[960px] grid grid-cols-2 gap-x-[50px]">
        {[[L('Top modèles', 'Top models'), s.models], ['Top agents', s.tools]].map(([label, rows], i) => (
          <div key={label as string} data-at={1100 + i * 200}>
            <Label>{label as string}</Label>
            <ol className="mt-[22px] space-y-[14px]">
              {(rows as Share[]).slice(0, 5).map((r, i) => (
                <li key={r.name} className="flex gap-[18px] text-[42px] leading-[1.15] font-[750]">
                  <span>{i + 1}</span><span className="min-w-0 truncate">{r.name}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <div data-at={1900} className="mt-[70px]">
          <Label>Tokens</Label>
          <div className="mt-[16px] text-[72px] leading-none font-[900] tracking-[-0.03em] whitespace-nowrap" style={WIDE}>{short(s.total)}</div>
        </div>
        <div data-at={2100} className="mt-[70px]">
          <Label>Genre</Label>
          <div className="mt-[16px] leading-[1.05] font-[900] tracking-[-0.03em]" style={{ ...WIDE, fontSize: Math.min(72, Math.floor(440 / (Math.max(...g.name.split(' ').map(w => w.length)) * 0.82))) }}>{g.name}</div>
        </div>
      </div>
    </Frame>,
  ];
}

// écran d'ouverture du lecteur (pas exporté) : l'année en très grand, comme une pochette
function IntroCard({ s }: { s: Stats }) {
  const accent = palOf(0, s).accent;
  const y = String(s.year);
  return (
    <section className="relative overflow-hidden" style={{ width: W, height: H, background: BG, color: accent, ...BODY }}>
      <img src={GRAIN} alt="" className="absolute inset-0 h-full w-full opacity-[0.18] mix-blend-screen" />
      <div
        className="absolute top-[430px] left-[56px] text-[480px] leading-[0.84] font-[900] tracking-[-0.04em]"
        style={{ ...WIDE, textShadow: `0 0 120px ${accent}55` }}
      >
        <div data-at={150}>{y.slice(0, 2)}</div>
        <div data-at={330}>{y.slice(2)}</div>
      </div>
      <div className="absolute inset-x-[72px] bottom-[110px] flex items-end justify-between gap-[40px]">
        <p data-at={1100} className="text-[64px] leading-[1.08] font-[850] text-[#f7f8f8]" style={{ ...WIDE, fontStretch: '110%' }}>
          {L('Ton année en tokens', 'Your year in tokens')}<br />{L('est prête.', 'is ready.')}
        </p>
        <span data-at={1700} className="shrink-0 font-mono text-[34px] font-bold tracking-[0.08em] uppercase">{L('Touche →', 'Tap →')}</span>
      </div>
    </section>
  );
}

// durée d'affichage de chaque carte dans le lecteur (ms), calée sur ses data-at
const DURATIONS = [8000, 9000, 8500, 8000, 9000, 8000];

export function storySlides(s: Stats): Slide[] {
  return [
    { node: <IntroCard s={s} />, accent: '#f7f8f8', duration: 4500 },
    ...WrappedCards({ s }).map((node, i) => ({ node, bg: <CardBg i={i} s={s} />, accent: palOf(i, s).accent, duration: DURATIONS[i] })),
  ];
}
