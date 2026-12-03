import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { L, lang } from './lib/i18n';

document.documentElement.lang = lang;
document.title = L('Token Wrapped : ton année en tokens', 'Token Wrapped: your year in tokens');
document.querySelector('meta[name="description"]')?.setAttribute('content', L(
  'Le récap annuel de tes agents IA (Claude Code, Codex, Gemini CLI, OpenCode…) en 6 stories à partager. 100 % local, gratuit, sans compte.',
  'The yearly recap of your AI coding agents (Claude Code, Codex, Gemini CLI, OpenCode…) as 6 shareable stories. 100% local, free, no account.',
));
// une URL canonique par langue, seulement quand elle est explicite (la racine reste la version x-default)
if (new URLSearchParams(location.search).has('lang')) {
  Object.assign(document.head.appendChild(document.createElement('link')), { rel: 'canonical', href: `${location.origin}/?lang=${lang}` });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
