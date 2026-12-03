// Lecteur plein écran des stories, mécanique reprise de git-wrapped.com et habillée aux couleurs des cartes :
// - une seule horloge par carte pilote toutes les entrées (data-at = ms d'apparition, data-fx = effet),
//   donc maintenir appuyé (ou espace) fige tout, compteurs compris ;
// - pour avancer, la vignette de la carte suivante grandit jusqu'à couvrir l'écran (« portail ») ;
//   pour reculer, l'écran se rétracte dans la vignette de la carte précédente.
// Animations en Web Animations API : pas de dépendance, et les courbes restent celles du site d'origine.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { L } from '../lib/i18n';
import { LOCALE } from '../lib/format';
import { BG, WIDE } from '../cards/Cards';

export interface Slide { node: ReactNode; bg?: ReactNode; accent: string; duration: number }

const W = 1080, H = 1920;
const OUT = 'cubic-bezier(.16,1,.3,1)';
const IN_OUT = 'cubic-bezier(.65,0,.35,1)';
// vignette « carte suivante », en pixels de carte : en haut à droite, sur le dégradé, sous les boutons
const TILE = { left: 856, top: 196, width: 176, height: 176 };
const FULL = { left: 0, top: 0, width: W, height: H };
const SHADOW = '12px 12px 0 #0b0b0b';
const px = (b: typeof TILE) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, `${v}px`]));
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(r));

// effets d'entrée : [keyframes, durée en ms], tous joués avec la courbe OUT
const FX: Record<string, [Keyframe[], number]> = {
  up: [[{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], 560],
  left: [[{ opacity: 0, transform: 'translateX(-90px)' }, { opacity: 1, transform: 'none' }], 560],
  pop: [[{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.05)', offset: 0.6 }, { opacity: 1, transform: 'none' }], 760],
  grow: [[{ transform: 'scaleY(0)' }, { transform: 'none' }], 700],
  sticker: [[{ opacity: 0, transform: 'scale(.3) rotate(-30deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(4deg)', offset: 0.65 }, { opacity: 1, transform: 'none' }], 720],
};

// compteur : remplace le premier nombre du texte par sa valeur à p (0 → 1), avec ses décimales d'origine
const NUM = /\d(?:[\d\s.,]*\d)?/;
const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4;
export function countText(text: string, p: number) {
  if (p >= 1) return text;
  return text.replace(NUM, m => {
    const [int, frac = ''] = m.split(L(',', '.'));
    const v = Number(`${int.replace(/\D/g, '')}.${frac.replace(/\D/g, '') || 0}`) * p;
    return v.toLocaleString(LOCALE, { minimumFractionDigits: frac.length, maximumFractionDigits: frac.length });
  });
}

function Round({ label, onClick, children, size = 88 }: { label: string; onClick: () => void; children: ReactNode; size?: number }) {
  return (
    <button
      type="button" aria-label={label} title={label} onClick={onClick}
      className="flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition hover:bg-black/60"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {children}
    </button>
  );
}

export function Story({ slides, onClose, onDownload }: { slides: Slide[]; onClose: () => void; onDownload: (card: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [back, setBack] = useState(false); // arrivée par un retour : la vignette est déjà posée
  const [cover, setCover] = useState<ReactNode>(null);
  const [vp, setVp] = useState({ w: innerWidth, h: innerHeight });
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const coverEl = useRef<HTMLDivElement>(null);
  const clock = useRef({ t: 0, hold: false, pause: false, busy: false });
  const anims = useRef<Animation[]>([]);
  const counts = useRef<{ el: HTMLElement; text: string; at: number }[]>([]);
  const press = useRef<{ x: number; y: number; timer: number } | null>(null);
  const idxRef = useRef(0);
  idxRef.current = idx;
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const current = () => stage.current!.querySelector<HTMLElement>('[data-slide]')!;

  const desktop = vp.w >= 640;
  const scale = desktop ? Math.min((vp.h - 48) / H, (vp.w - 160) / W) : Math.min(vp.w / W, vp.h / H);
  const accent = slides[idx].accent;
  const next = slides[idx + 1];

  // monte la timeline de la carte affichée : toutes les entrées en pause, l'horloge les fait avancer
  useLayoutEffect(() => {
    const root = current();
    clock.current.t = 0;
    anims.current = reduced ? [] : [...root.querySelectorAll<HTMLElement>('[data-at]')].map(el => {
      const [kf, duration] = FX[el.dataset.fx ?? 'up'];
      const a = el.animate(kf, { duration, delay: Number(el.dataset.at), easing: OUT, fill: 'both' });
      a.pause();
      a.currentTime = 0;
      return a;
    });
    counts.current = reduced ? [] : [...root.querySelectorAll<HTMLElement>('[data-count]')].map(el => ({ el, text: el.textContent ?? '', at: Number(el.dataset.at ?? 0) }));
    return () => counts.current.forEach(c => (c.el.textContent = c.text));
  }, [idx, reduced]);

  const go = useCallback(async (n: number) => {
    const c = clock.current, cur = idxRef.current;
    if (c.busy || n < 0 || n >= slides.length || n === cur) return;
    if (reduced) { setBack(false); setIdx(n); return; }
    c.busy = true;
    const root = current();
    // le contenu de la carte courante s'efface vers le haut
    for (const el of root.querySelectorAll<HTMLElement>('[data-at]:not([data-tile])')) {
      el.animate([{ opacity: 0, transform: 'translateY(-40px)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
    }
    const tile = root.querySelector<HTMLElement>('[data-tile]');
    if (n > cur && tile && n === cur + 1) {
      // portail : petit enfoncement, puis la vignette s'étend à toute la carte et devient la suivante
      anims.current.find(a => (a.effect as KeyframeEffect).target === tile)?.finish();
      tile.querySelector('[data-tile-n]')?.animate([{ opacity: 0 }], { duration: 150, fill: 'forwards' });
      await tile.animate([{ scale: 1 }, { scale: 0.92 }], { duration: 120, easing: 'ease-out', fill: 'forwards' }).finished;
      tile.animate(
        [{ ...px(TILE), rotate: '8deg', borderRadius: '36px', boxShadow: SHADOW, scale: 0.92 },
          { ...px(FULL), rotate: '0deg', borderRadius: '0px', boxShadow: '0 0 0 #0b0b0b', scale: 1 }],
        { duration: 560, easing: OUT, fill: 'forwards' },
      );
      await wait(460);
    } else if (n < cur && slides[cur].bg) {
      await wait(160);
      setCover(slides[cur].bg);
    } else {
      await wait(240);
    }
    setBack(n < cur);
    setIdx(n);
    if (n < cur) {
      await frame();
      await frame();
      // retour : la carte quittée se rétracte dans la vignette de la précédente
      await coverEl.current?.animate(
        [{ ...px(FULL), rotate: '0deg', borderRadius: '0px', boxShadow: '0 0 0 #0b0b0b' },
          { ...px(TILE), rotate: '8deg', borderRadius: '36px', boxShadow: SHADOW }],
        { duration: 500, easing: IN_OUT, fill: 'forwards' },
      ).finished;
      setCover(null);
    }
    c.busy = false;
  }, [slides, reduced]);

  // horloge : avance hors pause et hors transition, met à jour entrées, compteurs et barre
  useEffect(() => {
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const c = clock.current, s = slides[idxRef.current];
      if (!c.busy) {
        if (!c.hold && !c.pause) c.t = Math.min(c.t + Math.min(now - last, 100), s.duration);
        for (const a of anims.current) a.currentTime = c.t;
        for (const k of counts.current) k.el.textContent = countText(k.text, ease((c.t - k.at) / 1400));
        if (c.t >= s.duration) go(idxRef.current + 1);
      }
      if (bar.current) bar.current.style.transform = `scaleX(${c.t / s.duration})`;
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [slides, go]);

  useEffect(() => {
    const resize = () => setVp({ w: innerWidth, h: innerHeight });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(idxRef.current + 1);
      else if (e.key === 'ArrowLeft') go(idxRef.current - 1);
      else if (e.key === 'Escape') onClose();
      else if (e.key === ' ') { e.preventDefault(); clock.current.pause = !clock.current.pause; }
    };
    addEventListener('resize', resize);
    addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('resize', resize); removeEventListener('keydown', key); document.body.style.overflow = overflow; };
  }, [go, onClose]);

  // tap à gauche = retour, ailleurs = suivant ; glisser = changer ; maintenir = pause
  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || !e.isPrimary) return;
    press.current = { x: e.clientX, y: e.clientY, timer: window.setTimeout(() => (clock.current.hold = true), 220) };
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (clock.current.hold) { clock.current.hold = false; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) { go(idx + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    const r = e.currentTarget.getBoundingClientRect();
    go(idx + ((e.clientX - r.left) / r.width < 0.3 ? -1 : 1));
  };
  const cancel = () => { if (press.current) clearTimeout(press.current.timer); press.current = null; clock.current.hold = false; };

  const arrow = (side: -1 | 1) => (
    <div className="absolute top-1/2 -translate-y-1/2" style={{ left: `calc(50% + ${side * (W * scale / 2 + 56)}px - 22px)` }}>
      <button
        type="button" onClick={() => go(idx + side)} disabled={!slides[idx + side]}
        aria-label={side < 0 ? L('Story précédente', 'Previous story') : L('Story suivante', 'Next story')}
        className="flex size-11 items-center justify-center rounded-full border border-white/15 text-white/80 transition hover:bg-white/[0.06] disabled:opacity-25"
      >
        {side < 0 ? '←' : '→'}
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: desktop ? '#08090a' : BG }} role="dialog" aria-modal="true" aria-label="AI Wrapped">
      {desktop && arrow(-1)}
      <div
        className="relative touch-none overflow-hidden select-none [-webkit-touch-callout:none]"
        style={{ width: W * scale, height: H * scale, borderRadius: desktop ? 28 : 0, boxShadow: desktop ? `0 0 140px ${accent}2e` : 'none', transition: 'box-shadow 400ms linear' }}
        onPointerDown={down} onPointerUp={up} onPointerCancel={cancel} onPointerLeave={cancel}
        onContextMenu={e => e.preventDefault()}
      >
        <div ref={stage} className="absolute top-0 left-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})` }}>
          <div key={idx} data-slide className="absolute inset-0">
            {slides[idx].node}
            {next?.bg && (
              <div
                data-tile
                {...(back ? {} : { 'data-at': 1400, 'data-fx': 'sticker' })}
                className="absolute overflow-hidden"
                style={{ ...TILE, rotate: '8deg', borderRadius: 36, background: BG, boxShadow: SHADOW }}
              >
                {next.bg}
                <span data-tile-n className="absolute bottom-[16px] left-[20px] text-[60px] leading-none font-[900] text-white" style={{ ...WIDE, textShadow: '0 2px 18px rgb(0 0 0 / 0.45)' }}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
            )}
          </div>

          {cover && <div ref={coverEl} className="absolute z-[5] overflow-hidden" style={{ ...FULL, background: BG }}>{cover}</div>}

          {/* barre de progression et boutons, aux couleurs de la carte en cours */}
          <div className="absolute inset-x-0 top-0 z-10 px-[30px] pt-[30px]">
            <div className="flex gap-[10px]">
              {slides.map((_, i) => (
                <div
                  key={i} className="h-[8px] flex-1 overflow-hidden rounded-full"
                  style={{ background: i < idx ? accent : `color-mix(in srgb, ${accent} 28%, transparent)`, transition: 'background-color 240ms linear' }}
                >
                  {i === idx && <div ref={bar} className="h-full origin-left" style={{ background: accent, transform: 'scaleX(0)' }} />}
                </div>
              ))}
            </div>
            <div className="mt-[22px] flex justify-end gap-[16px]">
              {idx > 0 && <Round label={L('Télécharger cette carte', 'Download this card')} onClick={() => onDownload(idx - 1)}>↓</Round>}
              <Round label={L('Fermer', 'Close')} onClick={onClose}>✕</Round>
            </div>
          </div>
        </div>
      </div>
      {desktop && arrow(1)}
    </div>
  );
}
