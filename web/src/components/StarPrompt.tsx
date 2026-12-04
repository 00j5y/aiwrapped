// Pop-up en haut à droite, affichée à la fermeture de la story : invite à mettre une étoile au dépôt GitHub
import { L } from '../lib/i18n';

const REPO = 'https://github.com/00j5y/aiwrapped';
const KEY = 'star-asked';

// une seule fois par navigateur : relancer la story ne doit pas harceler
export function shouldAskStar() {
  try {
    if (localStorage.getItem(KEY)) return false;
    localStorage.setItem(KEY, '1');
  } catch { /* stockage bloqué : on demande quand même */ }
  return true;
}

export function StarPrompt({ onClose }: { onClose: () => void }) {
  return (
    // non modale : la page reste utilisable derrière
    <div
      role="dialog" aria-labelledby="star-title"
      className="fixed top-4 right-4 z-50 w-[calc(100%-32px)] max-w-[340px] rounded-2xl border border-line bg-panel p-5 text-fg shadow-[0_8px_60px_rgb(0_0_0/0.6)] motion-safe:animate-[star-in_300ms_ease-out]"
    >
      <button
        type="button" onClick={onClose} aria-label={L('Fermer', 'Close')}
        className="absolute top-3 right-3 flex size-7 items-center justify-center rounded-full text-muted transition hover:bg-white/[0.06] hover:text-fg"
      >
        ✕
      </button>
      <div className="flex gap-3 pr-6">
        <div className="text-2xl leading-none" aria-hidden>⭐</div>
        <div>
          <h2 id="star-title" className="text-[15px] font-medium tracking-tight">
            {L('Ton Wrapped t’a plu ?', 'Enjoyed your Wrapped?')}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {L(
              'AI Wrapped est libre et gratuit. Une étoile sur GitHub aide le projet à se faire connaître.',
              'AI Wrapped is free and open source. A star on GitHub helps the project get discovered.',
            )}
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <a
          href={REPO} target="_blank" rel="noopener noreferrer" onClick={onClose}
          className="flex h-9 flex-1 items-center justify-center rounded-full bg-lime text-[13px] font-medium text-bg transition hover:brightness-110"
        >
          {L('Mettre une étoile', 'Star on GitHub')}
        </a>
        <button
          type="button" onClick={onClose}
          className="h-9 rounded-full border border-line px-4 text-[13px] text-muted transition hover:bg-white/[0.04] hover:text-fg"
        >
          {L('Plus tard', 'Later')}
        </button>
      </div>
    </div>
  );
}
