import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { L, lang } from './lib/i18n';

document.documentElement.lang = lang;
document.title = L('Token Wrapped : ton année en tokens', 'Token Wrapped: your year in tokens');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
