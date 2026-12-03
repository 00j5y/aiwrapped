// Génère le HTML des 6 cartes story (1080x1920) à partir des stats
import { cacheLine, totalCompare, outputCompare, costLine, monthLine, genres, closing } from './persona.js';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nb = n => Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' ');
const pct = s => (s < 0.01 ? '&lt;&nbsp;1' : Math.round(s * 100)) + '&nbsp;%';
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_LONG = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const date = iso => { const [, m, d] = iso.split('-'); return `${+d} ${MONTHS[+m - 1]}`; };

// gros nombre + unité : 14,8 milliards / 985 millions / 12 300
function big(n) {
  const f = (v, u) => [v.toLocaleString('fr-FR', { maximumFractionDigits: v < 100 ? 1 : 0 }), u];
  if (n >= 1e9) return f(n / 1e9, 'milliards de tokens');
  if (n >= 1e6) return f(n / 1e6, 'millions de tokens');
  if (n >= 1e3) return f(n / 1e3, 'milliers de tokens');
  return [nb(n), 'tokens'];
}
const short = n => n >= 1e9 ? (n / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Md'
  : n >= 1e6 ? Math.round(n / 1e6) + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' k' : nb(n);
const money = c => c >= 1000 ? (c / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + '&nbsp;k$' : nb(c) + '&nbsp;$';

// fond flou : liste de [left, top, width, height, couleur]
const blobs = list => `<div class="blobs">${list.map(([l, t, w, h, c]) =>
  `<i style="left:${l}px;top:${t}px;width:${w}px;height:${h}px;background:${c}"></i>`).join('')}</div>`;

const frame = (color, blobList, glow, body, pad) => `
<section class="card" style="--c:${color}">
  ${blobs(blobList)}
  <div class="fade"></div><div class="glow-bottom" style="background:${glow}"></div>
  <div class="content" style="padding-top:${pad}px">${body}</div>
  <footer><div class="logo"><i>✦</i>TokenFlex</div><div class="tag">Token Wrapped {YEAR}</div></footer>
  <div class="grain"></div>
</section>`;

export function renderCards(s) {
  const period = `${date(s.first)} → ${date(s.last)}`;
  const [n1, u1] = big(s.total);
  const cards = [];

  cards.push(frame('#dcff4f', [[0, 40, 520, 420, '#4b54d8'], [330, 60, 420, 420, '#ff3f8a'], [520, 20, 380, 330, '#b7e3ea'], [760, 60, 500, 420, '#ff5a3c'], [0, 380, 1300, 330, '#c3e64a']], '#6b8f1a', `
    <h1>Mon Token<br>Wrapped ${s.year}</h1>
    <div class="big">${n1}</div><div class="unit">${u1}</div>
    <p class="lede">${cacheLine(s)}</p>
    ${totalCompare(s) ? `<p class="note" style="color:#fff">${totalCompare(s)}</p>` : ''}`, 650));

  cards.push(frame('#ffab8c', [[-40, 20, 600, 360, '#e9a64c'], [200, 220, 520, 220, '#e2385c'], [480, 80, 360, 360, '#7b4fe0'], [760, 0, 520, 420, '#8d5ae8'], [0, 380, 1300, 330, '#b77a6c']], '#7a3a2a', `
    <h1>Mon année<br>avec les agents</h1>
    <div class="big" style="font-size:${s.cost >= 1000 ? 270 : 300}px">${money(s.cost)}</div>
    <div class="unit" style="font-size:52px">de tokens au prix API</div>
    <p class="lede" style="margin-top:80px">${costLine(s).quip}</p>
    ${costLine(s).eq ? `<p class="note" style="color:#ffd9cc;margin-top:24px">${costLine(s).eq}</p>` : ''}
    <p class="note">Depuis ${MONTHS[+s.first.slice(5, 7) - 1].replace('.', '')}, ils m'ont écrit <b>${short(s.output).replace(' M', ' millions').replace(' Md', ' milliards')}</b> de tokens${outputCompare(s) ? ' : ' + outputCompare(s) : ''}.</p>`, 580));

  const max = Math.max(...s.months) || 1;
  const bars = s.months.map((v, i) => {
    const h = v === 0 ? 14 : Math.max(24, Math.round(v / max * 560));
    const cls = i === s.recordMonth ? ` class="top" data-v="${short(v)}"` : v === 0 ? ' class="off"' : '';
    return `<div${cls}><b style="height:${h}px"></b></div>`;
  }).join('');
  const labels = 'JFMAMJJASOND'.split('').map((l, i) => `<span${i === s.recordMonth ? ' class="on"' : ''}>${l}</span>`).join('');
  cards.push(frame('#dcff4f', [[-60, 0, 520, 360, '#d9407f'], [380, -20, 420, 340, '#4a57d6'], [760, 20, 520, 360, '#9cc24a'], [120, 200, 900, 300, '#e0902f'], [0, 380, 1300, 280, '#6a3d1a']], '#7a4a1a', `
    <h1 style="font-size:76px">Mon année,<br>mois par mois</h1>
    <div class="chart">${bars}</div><div class="months">${labels}</div>
    <p class="lede" style="margin-top:80px;color:#fff"><b style="color:var(--c)">${MONTHS_LONG[s.recordMonth]}</b>, mon mois record :<br><b style="color:var(--c)">${short(s.months[s.recordMonth]).replace(' Md', ' milliards').replace(' M', ' millions')}</b> de tokens en ${s.monthDays} jours actifs.</p>
    <p class="note" style="margin-top:30px;color:#c9c9b2">${monthLine(s)}</p>`, 400));

  const rows = list => list.map((r, i) => `<li><span class="n">${i + 1}</span><span class="name">${esc(r.name)}${r.sub ? `<small>${r.sub}</small>` : ''}</span><span class="pct">${pct(r.share)}</span></li>`).join('');
  cards.push(frame('#c9b6ff', [[-60, 0, 560, 420, '#2fb7b9'], [380, 20, 420, 380, '#6a4ee0'], [760, 40, 520, 420, '#c34fb0'], [0, 200, 1300, 300, '#8f7fb8']], '#5b4b8a', `
    <h1 style="font-size:76px">Mes modèles préférés</h1>
    <div class="sub">part des tokens • ${period}</div>
    <ol>${rows(s.models)}</ol>
    ${s.famLine ? `<p class="note" style="color:#e6e0ff">${esc(s.famLine.label)}<br><b>${pct(s.famLine.share)}</b> de mes tokens.</p>` : ''}`, 440));

  const team = s.tools.map(t => ({ ...t, sub: /^Sous-agents/.test(t.name) ? `${nb(t.sessions)} lancés` : `${nb(t.sessions)} sessions` }));
  cards.push(frame('#8ff5d2', [[-40, 0, 520, 300, '#3b4fd0'], [300, 40, 700, 380, '#2a9c86'], [800, 20, 480, 380, '#7fb9a0'], [0, 330, 1300, 380, '#3d6b55']], '#245c48', `
    <h1 style="font-size:76px">Mon équipe d'agents</h1>
    <div class="sub">part des tokens • ${period}</div>
    <ol class="team">${rows(team)}</ol>
    <div class="trio">
      <div><span>Jour record</span><strong>${date(s.recordDay.date)}</strong><em>${short(s.recordDay.tokens)} de tokens</em></div>
      <div><span>Heure de pointe</span><strong>${s.peak.hour} h</strong><em>${nb(s.peak.n)} réponses</em></div>
      <div><span>Plus longue série</span><strong>${s.streak} j</strong><em>sans un jour off</em></div>
    </div>`, 330));

  const g = genres(s), [bye1, bye2] = closing(s);
  cards.push(frame('#ff8f3f', [[-60, 0, 560, 300, '#e8a33a'], [340, -40, 480, 300, '#d9542a'], [780, 0, 520, 340, '#c9406a'], [0, 200, 1300, 420, '#5b3fb8']], '#4a35a8', `
    <div style="font-size:40px;font-weight:500;color:var(--c)">Mon genre de l'année</div>
    <div class="big" style="font-size:${Math.min(190, Math.floor(1650 / Math.max(...g.name.split(' ').map(w => w.length))))}px;letter-spacing:-7px;line-height:.92;margin-top:40px">${esc(g.name).replace(' ', '<br>')}</div>
    <p class="lede" style="margin-top:60px">${g.text}</p>
    ${g.also.length ? `<div class="also">aussi : ${g.also.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
    <div class="split">
      <p>Mes agents ont bossé ${s.activeDays} jours cette année, sur ${nb(s.sessions)} sessions.</p>
      <strong>${s.activeDays} j<small>actifs en ${s.year}</small></strong>
    </div>
    <p class="lede" style="margin-top:70px">${bye1}<br><b>${bye2}</b></p>`, 480));

  return cards.map(c => c.replace('{YEAR}', s.year));
}
