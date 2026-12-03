// Affiche une carte 1080x1920 réduite, sans toucher à l'élément exporté en PNG
import type { ReactNode } from 'react';

export function Scaled({ scale, children, className = '' }: { scale: number; children: ReactNode; className?: string }) {
  return (
    <div className={`shrink-0 overflow-hidden ${className}`} style={{ width: 1080 * scale, height: 1920 * scale }}>
      <div className="origin-top-left" style={{ transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}
