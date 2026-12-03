import { LOGO_PATH } from '../lib/logo-path';

export function LogoMark({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
      <path fill="currentColor" d={LOGO_PATH} />
    </svg>
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight text-[15px] ${className}`}>
      <LogoMark className="size-[18px]" />
      Token Wrapped
    </span>
  );
}
