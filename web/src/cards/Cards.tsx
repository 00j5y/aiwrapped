// Les 6 stories 1080x1920, en DA Linear : fond quasi noir, halo pastel, filets fins, labels mono
import type { CSSProperties, ReactNode } from 'react';
import type { Share, Stats } from '../lib/stats';
import { big, money, MONTHS_LONG, nb, pct, short, shortDate } from '../lib/format';
import { cacheLine, closing, costLine, genres, monthLine, outputCompare, totalCompare } from '../lib/persona';
import { LogoMark } from '../components/Logo';
import { Rich } from '../components/Rich';

// accents pastel repris de la landing Linear
const ACCENTS = ['#8fa6ff', '#f7bf8b', '#e4f222', '#f79ce0', '#83dcdc', '#ffdf9f'];
const SITE = 'tokenwrapped.8yz.eu';

const gradientText: CSSProperties = {
  backgroundImage: 'linear-gradient(180deg, #ffffff 20%, #8a8f98 120%)',
  WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
};

function Frame({ i, s, title, children }: { i: number; s: Stats; title: string; children: ReactNode }) {
  const c = ACCENTS[i];
  return (
    <section
      className="tw-card relative overflow-hidden bg-[#08090a] text-[#f7f8f8]"
      style={{ width: 1080, height: 1920, fontFamily: "'Inter Variable', sans-serif", ['--c' as string]: c }}
    >
      {/* halo coloré en haut + grille fine façon Linear */}
      <div className="absolute inset-x-0 top-0 h-[900px]" style={{ background: `radial-gradient(80% 60% at 50% 0%, ${c}38, transparent 70%)` }} />
      <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '120px 120px', maskImage: 'linear-gradient(180deg, #000, transparent 55%)' }} />
      <div className="absolute inset-x-[80px] top-[96px] flex items-center justify-between font-mono text-[26px] uppercase tracking-[0.08em] text-[#62666d]">
        <span>Token Wrapped {s.year}</span>
        <span>0{i + 1} / 06</span>
      </div>
      <div className="absolute inset-x-[80px] top-[240px] bottom-[220px] flex flex-col">
        <div className="font-mono text-[28px] uppercase tracking-[0.08em]" style={{ color: c }}>{title}</div>
        {children}
      </div>
      <div className="absolute inset-x-[80px] bottom-[90px] flex items-center justify-between border-t border-white/10 pt-[44px]">
        <span className="flex items-center gap-[20px] text-[36px] font-semibold tracking-[-0.02em]">
          <LogoMark className="size-[40px]" />Token Wrapped
        </span>
        <span className="font-mono text-[26px] text-[#62666d]">{SITE}</span>
      </div>
    </section>
  );
}

const H = ({ children }: { children: ReactNode }) => (
  <h2 className="mt-[28px] text-[76px] leading-[1.05] font-semibold tracking-[-0.03em]">{children}</h2>
);
const Big = ({ children, size = 300 }: { children: ReactNode; size?: number }) => (
  <div className="mt-[90px] leading-[0.9] font-semibold whitespace-nowrap" style={{ fontSize: size, letterSpacing: '-0.05em', ...gradientText }}>{children}</div>
);
const P = ({ text, className = '' }: { text: string; className?: string }) => (
  <p className={`text-[44px] leading-[1.35] tracking-[-0.015em] text-[#8a8f98] ${className}`}>
    <Rich text={text} strong="font-semibold text-[#f7f8f8]" />
  </p>
);

function Rows({ rows, sub }: { rows: Share[]; sub?: (r: Share) => string }) {
  const max = rows[0]?.share || 1;
  return (
    <ol className="mt-[60px] border-t border-white/10">
      {rows.map((r, i) => (
        <li key={r.name} className="border-b border-white/10 py-[20px]">
          <div className="flex items-baseline gap-[36px]">
            <span className="w-[50px] font-mono text-[32px] text-[#62666d]">{i + 1}</span>
            <span className="flex-1 truncate text-[52px] font-semibold tracking-[-0.025em]">{r.name}</span>
            <span className="font-mono text-[44px] text-[#f7f8f8]">{pct(r.share)}</span>
          </div>
          <div className="mt-[12px] ml-[86px] flex items-center gap-[24px]">
            <div className="h-[6px] rounded-full" style={{ width: `${Math.max(1, (r.share / max) * 100) * 5.6}px`, background: 'var(--c)' }} />
            {sub && <span className="text-[28px] whitespace-nowrap text-[#62666d]">{sub(r)}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function WrappedCards({ s }: { s: Stats }) {
  const [n, unit] = big(s.total);
  const cost = costLine(s);
  const out = outputCompare(s);
  const tc = totalCompare(s);
  const g = genres(s);
  const [bye1, bye2] = closing(s);
  const max = Math.max(...s.months) || 1;
  const period = `${shortDate(s.first)} → ${shortDate(s.last)}`;

  return [
    <Frame key={1} i={0} s={s} title="Total">
      <H>Mon année<br />en tokens</H>
      <Big>{n}</Big>
      <div className="mt-[30px] text-[56px] font-semibold tracking-[-0.02em]">{unit}</div>
      <P className="mt-[100px]" text={cacheLine(s)} />
      {tc && <P className="mt-[36px]" text={tc} />}
    </Frame>,

    <Frame key={2} i={1} s={s} title="Coût">
      <H>Mon année<br />avec les agents</H>
      <Big size={s.cost >= 1000 ? 280 : 300}>{money(s.cost)}</Big>
      <div className="mt-[30px] text-[52px] font-semibold tracking-[-0.02em]">de tokens au prix API</div>
      <p className="mt-[100px] text-[50px] font-semibold tracking-[-0.02em]" style={{ color: 'var(--c)' }}>{cost.quip}</p>
      {cost.eq && <P className="mt-[30px]" text={cost.eq} />}
      <P className="mt-[30px]" text={`Mes agents m'ont écrit **${short(s.output).replace(' M', ' millions').replace(' Md', ' milliards')}** de tokens${out ? ` : ${out}` : ''}.`} />
    </Frame>,

    <Frame key={3} i={2} s={s} title="Mois par mois">
      <H>Mon année,<br />mois par mois</H>
      <div className="mt-[90px] flex h-[640px] items-end justify-between">
        {s.months.map((v, i) => {
          const top = i === s.recordMonth;
          return (
            <div key={i} className="flex h-full w-[64px] flex-col items-center justify-end">
              {top && <span className="mb-[20px] font-mono text-[34px] whitespace-nowrap" style={{ color: 'var(--c)' }}>{short(v)}</span>}
              <div
                className="w-full rounded-[10px]"
                style={{
                  height: v ? Math.max(24, (v / max) * 560) : 12,
                  background: top ? 'var(--c)' : v ? 'linear-gradient(180deg, #3a3d42, #1c1d20)' : '#ffffff10',
                  boxShadow: top ? '0 0 60px color-mix(in srgb, var(--c) 45%, transparent)' : 'none',
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-[24px] flex justify-between font-mono text-[30px] text-[#62666d]">
        {'JFMAMJJASOND'.split('').map((l, i) => (
          <span key={i} className="w-[64px] text-center" style={i === s.recordMonth ? { color: 'var(--c)' } : undefined}>{l}</span>
        ))}
      </div>
      <P className="mt-[90px]" text={`**${MONTHS_LONG[s.recordMonth]}**, mon mois record : **${short(s.months[s.recordMonth]).replace(' Md', ' milliards').replace(' M', ' millions')}** de tokens en ${s.monthDays} jours actifs.`} />
      <P className="mt-[30px]" text={monthLine(s)} />
    </Frame>,

    <Frame key={4} i={3} s={s} title={`Modèles · ${period}`}>
      <H>Mes modèles<br />préférés</H>
      <Rows rows={s.models} />
      {s.famLine && <P className="mt-[70px]" text={`${s.famLine.label} : **${pct(s.famLine.share)}** de mes tokens.`} />}
    </Frame>,

    <Frame key={5} i={4} s={s} title={`Équipe · ${period}`}>
      <H>Mon équipe<br />d'agents</H>
      <Rows rows={s.tools} sub={r => `${nb(r.sessions ?? 0)} ${r.name.startsWith('Sous-agents') ? 'lancés' : 'sessions'}`} />
      <div className="mt-auto grid grid-cols-3 border border-white/10">
        {[
          ['Jour record', shortDate(s.recordDay.date), `${short(s.recordDay.tokens)} tokens`],
          ['Heure de pointe', `${s.peak.hour} h`, `${nb(s.peak.n)} réponses`],
          ['Plus longue série', `${s.streak} j`, 'sans un jour off'],
        ].map(([a, b, c], i) => (
          <div key={a} className={`px-[32px] py-[24px] ${i ? 'border-l border-white/10' : ''}`}>
            <div className="text-[26px] text-[#62666d]">{a}</div>
            <div className="mt-[14px] text-[64px] font-semibold tracking-[-0.03em] whitespace-nowrap" style={{ color: 'var(--c)' }}>{b}</div>
            <div className="mt-[6px] text-[26px] text-[#8a8f98]">{c}</div>
          </div>
        ))}
      </div>
    </Frame>,

    <Frame key={6} i={5} s={s} title="Mon genre de l'année">
      <div
        className="mt-[150px] leading-[0.92] font-semibold"
        style={{ fontSize: Math.min(210, Math.floor(1600 / Math.max(...g.name.split(' ').map(w => w.length)))), letterSpacing: '-0.05em', ...gradientText }}
      >
        {g.name.split(' ').map((w, i) => <div key={i}>{w}</div>)}
      </div>
      <P className="mt-[70px]" text={g.text} />
      {g.also.length > 0 && (
        <div className="mt-[50px] flex flex-wrap items-center gap-[16px]">
          <span className="font-mono text-[26px] uppercase tracking-[0.08em] text-[#62666d]">aussi</span>
          {g.also.map(a => (
            <span key={a} className="rounded-full border border-white/15 px-[26px] py-[10px] text-[30px] font-medium" style={{ color: 'var(--c)' }}>{a}</span>
          ))}
        </div>
      )}
      <div className="mt-auto grid grid-cols-3 border-t border-white/10">
        {[
          [`${s.activeDays}`, 'jours actifs'],
          [nb(s.sessions), 'sessions'],
          [`${s.vendors || 1}`, s.vendors > 1 ? 'éditeurs de modèles' : 'éditeur de modèles'],
        ].map(([v, l], i) => (
          <div key={l} className={`pt-[44px] ${i ? 'pl-[36px]' : ''}`}>
            <div className="text-[96px] leading-none font-semibold tracking-[-0.04em]" style={{ color: 'var(--c)' }}>{v}</div>
            <div className="mt-[14px] text-[28px] text-[#8a8f98]">{l}</div>
          </div>
        ))}
      </div>
      <p className="mt-[80px] text-[48px] leading-[1.25] font-semibold tracking-[-0.02em]">{bye1}<br /><span className="text-[#8a8f98]">{bye2}</span></p>
    </Frame>,
  ];
}
