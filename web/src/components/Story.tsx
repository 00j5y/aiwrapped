// Lecteur plein écran des stories, mécanique reprise de git-wrapped.com et habillée aux couleurs des cartes :
// - les entrées (data-at = ms d'apparition, data-fx = effet) et la barre de progression sont des animations
//   natives, jouées par le compositeur du navigateur même quand le JavaScript est occupé ; maintenir appuyé
//   (ou espace) les fige toutes ensemble, et les compteurs suivent le temps de la barre ;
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
// La vignette est un élément à taille de carte, réduit par transform et découpé en carré par clip-path :
// le portail n'anime que transform, translate et clip-path, donc ni mise en page ni redessin du contenu.
// Le carré visible est le haut de la carte (W x W), centré sur ORIGIN.
const K = TILE.width / W;
const ORIGIN = `${W / 2}px ${W / 2}px`;
const TILE_POSE = { transform: `translate(${TILE.left + TILE.width / 2 - W / 2}px, ${TILE.top + TILE.height / 2 - W / 2}px) rotate(8deg) scale(${K})` };
const FULL_POSE = { transform: 'translate(0px, 0px) rotate(0deg) scale(1)' };
const TILE_CLIP = { clipPath: `inset(0px 0px ${H - W}px 0px round ${36 / K}px)` };
const FULL_CLIP = { clipPath: 'inset(0px 0px 0px 0px round 0px)' };
// ombre portée dure de 12 px (à l'échelle de la vignette) : une copie sombre décalée de la découpe
const TILE_SHADOW = { translate: `${12 / K}px ${12 / K}px`, ...TILE_CLIP };
const FULL_SHADOW = { translate: '0px 0px', ...FULL_CLIP };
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

// fait passer une vignette (data-tile-pose) de son carré à la carte entière, ou l'inverse
function morph(pose: HTMLElement, toFull: boolean, timing: KeyframeAnimationOptions) {
  const pair = (tile: Keyframe, full: Keyframe) => (toFull ? [tile, full] : [full, tile]);
  const shadow = pose.querySelector<HTMLElement>('[data-tile-shadow]')!;
  const face = pose.querySelector<HTMLElement>('[data-tile-face]')!;
  return Promise.all([
    pose.animate(pair(TILE_POSE, FULL_POSE), timing).finished,
    shadow.animate(pair(TILE_SHADOW, FULL_SHADOW), timing).finished,
    face.animate(pair(TILE_CLIP, FULL_CLIP), timing).finished,
  ]);
}

function TileShape({ full, children }: { full: boolean; children: ReactNode }) {
  return (
    <>
      <div data-tile-shadow className="absolute inset-0" style={{ background: '#0b0b0b', ...(full ? FULL_SHADOW : TILE_SHADOW) }} />
      <div data-tile-face className="absolute inset-0 overflow-hidden" style={{ background: BG, ...(full ? FULL_CLIP : TILE_CLIP) }}>{children}</div>
    </>
  );
}

const poseStyle = (full: boolean) => ({ width: W, height: H, transformOrigin: ORIGIN, ...(full ? FULL_POSE : TILE_POSE) });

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

export function Story({ slides, onClose, onDownload, onEnd }: { slides: Slide[]; onClose: () => void; onDownload: (card: number) => void; onEnd?: () => void }) {
  const [idx, setIdx] = useState(0);
  const [back, setBack] = useState(false); // arrivée par un retour : la vignette est déjà posée
  const [cover, setCover] = useState<ReactNode>(null);
  const [vp, setVp] = useState({ w: innerWidth, h: innerHeight });
  const stage = useRef<HTMLDivElement>(null);
  const barEl = useRef<HTMLDivElement>(null);
  const coverEl = useRef<HTMLDivElement>(null);
  const clock = useRef({ hold: false, pause: false, busy: false, hidden: false });
  const anims = useRef<Animation[]>([]); // entrées et barre de la carte affichée
  const progress = useRef<Animation | null>(null); // la barre : son temps est celui de la carte
  const counts = useRef<{ el: HTMLElement; text: string; at: number; p: number }[]>([]);
  const press = useRef<{ x: number; y: number; timer: number } | null>(null);
  const idxRef = useRef(0);
  idxRef.current = idx;
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const current = () => stage.current!.querySelector<HTMLElement>('[data-slide]')!;
  const goRef = useRef<(n: number) => unknown>(() => {});

  // joue ou fige toutes les animations de la carte : figées pendant un maintien, une pause, une transition
  // ou quand l'onglet est caché. Une animation finie n'est jamais relancée (play() la rejouerait depuis 0).
  const sync = useCallback(() => {
    const c = clock.current;
    const stop = c.hold || c.pause || c.busy || c.hidden;
    for (const a of anims.current) {
      if (a.playState === 'finished') continue;
      if (stop) a.pause(); else a.play();
    }
  }, []);

  const desktop = vp.w >= 640;
  const scale = desktop ? Math.min((vp.h - 48) / H, (vp.w - 160) / W) : Math.min(vp.w / W, vp.h / H);
  const accent = slides[idx].accent;
  const next = slides[idx + 1];

  // monte la timeline de la carte affichée : les entrées et la barre démarrent ensemble ;
  // la fin de la barre fait passer à la carte suivante
  useLayoutEffect(() => {
    const root = current();
    const entries = reduced ? [] : [...root.querySelectorAll<HTMLElement>('[data-at]')].map(el => {
      const [kf, duration] = FX[el.dataset.fx ?? 'up'];
      return el.animate(kf, { duration, delay: Number(el.dataset.at), easing: OUT, fill: 'both' });
    });
    const bar = barEl.current!.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: slides[idx].duration, fill: 'forwards' });
    // dernière carte : la story reste affichée, on prévient le parent qu'elle est finie
    bar.onfinish = () => (idx + 1 < slides.length ? goRef.current(idx + 1) : endRef.current?.());
    progress.current = bar;
    anims.current = [...entries, bar];
    const cards = reduced ? [] : [...root.querySelectorAll<HTMLElement>('[data-count]')].map(el => ({ el, text: el.textContent ?? '', at: Number(el.dataset.at ?? 0), p: -1 }));
    counts.current = cards;
    sync();
    return () => {
      bar.onfinish = null;
      bar.cancel();
      cards.forEach(c => (c.el.textContent = c.text));
    };
  }, [idx, reduced, slides, sync]);

  const go = useCallback(async (n: number) => {
    const c = clock.current, cur = idxRef.current;
    if (c.busy || n < 0 || n >= slides.length || n === cur) return;
    if (reduced) { setBack(false); setIdx(n); return; }
    c.busy = true;
    sync();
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
      const timing = { duration: 560, easing: OUT, fill: 'forwards' } as const;
      tile.animate([{ scale: 0.92 }, { scale: 1 }], timing);
      morph(tile.closest<HTMLElement>('[data-tile-pose]')!, true, timing);
      await wait(460);
    } else if (n < cur && slides[cur].bg) {
      await wait(160);
      setCover(slides[cur].bg);
    } else {
      await wait(240);
    }
    // les animations de la carte quittée restent figées jusqu'à son démontage
    anims.current = [];
    setBack(n < cur);
    setIdx(n);
    if (n < cur) {
      await frame();
      await frame();
      // retour : la carte quittée se rétracte dans la vignette de la précédente
      if (coverEl.current) await morph(coverEl.current, false, { duration: 500, easing: IN_OUT, fill: 'forwards' });
      setCover(null);
    }
    c.busy = false;
    sync();
  }, [slides, reduced, sync]);
  goRef.current = go;
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  // compteurs : suivent le temps de la barre, et ne touchent au texte que quand la valeur change
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const t = Number(progress.current?.currentTime ?? 0);
      for (const k of counts.current) {
        const p = ease((t - k.at) / 1400);
        if (p !== k.p) { k.p = p; k.el.textContent = countText(k.text, p); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const resize = () => setVp({ w: innerWidth, h: innerHeight });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(idxRef.current + 1);
      else if (e.key === 'ArrowLeft') go(idxRef.current - 1);
      else if (e.key === 'Escape') onClose();
      else if (e.key === ' ') { e.preventDefault(); clock.current.pause = !clock.current.pause; sync(); }
    };
    const visibility = () => { clock.current.hidden = document.hidden; sync(); };
    addEventListener('resize', resize);
    addEventListener('keydown', key);
    document.addEventListener('visibilitychange', visibility);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('resize', resize);
      removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', visibility);
      document.body.style.overflow = overflow;
    };
  }, [go, onClose, sync]);

  // tap à gauche = retour, ailleurs = suivant ; glisser = changer ; maintenir = pause
  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || !e.isPrimary) return;
    press.current = { x: e.clientX, y: e.clientY, timer: window.setTimeout(() => { clock.current.hold = true; sync(); }, 220) };
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (clock.current.hold) { clock.current.hold = false; sync(); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) { go(idx + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    const r = e.currentTarget.getBoundingClientRect();
    go(idx + ((e.clientX - r.left) / r.width < 0.3 ? -1 : 1));
  };
  const cancel = () => { if (press.current) clearTimeout(press.current.timer); press.current = null; if (clock.current.hold) { clock.current.hold = false; sync(); } };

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
              <div data-tile-pose className="pointer-events-none absolute top-0 left-0" style={poseStyle(false)}>
                <div data-tile {...(back ? {} : { 'data-at': 1400, 'data-fx': 'sticker' })} className="absolute inset-0" style={{ transformOrigin: ORIGIN }}>
                  <TileShape full={false}>
                    {next.bg}
                    {/* numéro posé dans un carré à la taille réelle de la vignette */}
                    <div className="absolute top-0 left-0" style={{ width: TILE.width, height: TILE.height, transform: `scale(${1 / K})`, transformOrigin: '0 0' }}>
                      <span data-tile-n className="absolute bottom-[16px] left-[20px] text-[60px] leading-none font-[900] text-white" style={{ ...WIDE, textShadow: '0 2px 18px rgb(0 0 0 / 0.45)' }}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </TileShape>
                </div>
              </div>
            )}
          </div>

          {cover && (
            <div ref={coverEl} data-tile-pose className="pointer-events-none absolute top-0 left-0 z-[5]" style={poseStyle(true)}>
              <TileShape full>{cover}</TileShape>
            </div>
          )}

          {/* barre de progression et boutons, aux couleurs de la carte en cours */}
          <div className="absolute inset-x-0 top-0 z-10 px-[30px] pt-[30px]">
            <div className="flex gap-[10px]">
              {slides.map((_, i) => (
                <div
                  key={i} className="h-[8px] flex-1 overflow-hidden rounded-full"
                  style={{ background: i < idx ? accent : `color-mix(in srgb, ${accent} 28%, transparent)`, transition: 'background-color 240ms linear' }}
                >
                  {i === idx && <div ref={barEl} className="h-full origin-left" style={{ background: accent, transform: 'scaleX(0)' }} />}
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
