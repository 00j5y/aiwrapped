import { computeStats } from './stats.js';
import { renderCards } from './cards.js';

const $ = id => document.getElementById(id);
const year = new Date().getFullYear();
$('y1').textContent = year;

// commande d'installation, avec l'origine réelle du site
const cmd = `curl -fsSL ${location.origin}/collect.py | python3 -`;
$('cmd').textContent = cmd;
$('copy').onclick = async () => {
  await navigator.clipboard.writeText(cmd);
  $('copy').textContent = 'Copié ✓';
  setTimeout(() => ($('copy').textContent = 'Copier'), 1500);
};

// prompt pour faire lancer le script par l'agent de l'utilisateur
const prompt = `Lis le script ${location.origin}/collect.py : il compte uniquement les tokens dans les logs locaux de mes agents IA, sans lire mes prompts. S'il te paraît sûr, télécharge-le et lance-le avec python3 depuis mon dossier personnel, puis donne-moi le chemin complet du fichier token-wrapped.json qu'il a créé.`;
$('prompt').textContent = prompt;
$('copy2').onclick = async () => {
  await navigator.clipboard.writeText(prompt);
  $('copy2').textContent = 'Copié ✓';
  setTimeout(() => ($('copy2').textContent = 'Copier le prompt'), 1500);
};

// effet "texte chiffré" façon Evervault : les caractères se brouillent puis se figent
const CHARS = 'ABCDEF0123456789';
const TAGS = ['claude-opus', 'gpt-sol', 'gemini-pro', 'cache_read', 'output', 'sous-agent'];
const cipher = $('cipher');
const cells = TAGS.map(t => {
  const el = document.createElement('span');
  cipher.append(el);
  return { el, t, code: [...Array(8)].map(() => CHARS[Math.random() * 16 | 0]).join('') };
});
setInterval(() => {
  for (const c of cells) {
    if (Math.random() < 0.35) c.code = c.code.slice(1) + CHARS[Math.random() * 16 | 0];
    c.el.innerHTML = `TK:${c.code} <b>${c.t}</b>`;
  }
}, 120);

// dépôt du fichier
const drop = $('drop');
['dragenter', 'dragover'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(e => drop.addEventListener(e, () => drop.classList.remove('over')));
drop.addEventListener('drop', ev => { ev.preventDefault(); load(ev.dataTransfer.files[0]); });
$('file').onchange = e => load(e.target.files[0]);

async function load(file) {
  $('err').textContent = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.version !== 1 || !data.tools || !data.models) throw new Error('Ce fichier ne vient pas de collect.py.');
    show(computeStats(data));
  } catch (e) {
    $('err').textContent = e instanceof SyntaxError ? 'Fichier JSON illisible.' : e.message;
  }
}

function show(s) {
  const reel = $('reel');
  reel.innerHTML = '';
  renderCards(s).forEach((html, i) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.innerHTML = `<div class="frame">${html}</div><button class="btn dark">Télécharger la carte ${i + 1}</button>`;
    slot.querySelector('button').onclick = () => download(slot.querySelector('.card'), i + 1);
    reel.append(slot);
  });
  $('sum').textContent = `● ${(s.total / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Md tokens analysés`;
  $('result').classList.add('on');
  $('result').scrollIntoView({ behavior: 'smooth' });
}

let lib;
async function download(card, n) {
  lib ||= await import('https://esm.sh/html-to-image@1.11.11');
  // on exporte la carte en taille réelle, sans la réduction d'affichage
  const url = await lib.toPng(card, { width: 1080, height: 1920, pixelRatio: 1, style: { transform: 'none' } });
  const a = Object.assign(document.createElement('a'), { href: url, download: `token-wrapped-${year}-${n}.png` });
  a.click();
}

$('all').onclick = async () => {
  const cards = document.querySelectorAll('#reel .card');
  for (let i = 0; i < cards.length; i++) await download(cards[i], i + 1);
};
