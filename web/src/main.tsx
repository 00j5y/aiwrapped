import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { L, lang } from './lib/i18n';

document.documentElement.lang = lang;
document.title = L('AI Wrapped : ton Wrapped Spotify, mais pour tes agents IA', 'AI Wrapped: your Spotify Wrapped, but for your AI agents');
document.querySelector('meta[name="description"]')?.setAttribute('content', L(
  'Comme ton Wrapped Spotify, mais pour tes agents IA : Claude Code, Codex, Gemini CLI, OpenCode… en 6 stories à partager. 100 % local, gratuit, sans compte.',
  'Like your Spotify Wrapped, but for your AI agents: Claude Code, Codex, Gemini CLI, OpenCode… as 6 shareable stories. 100% local, free, no account.',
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
