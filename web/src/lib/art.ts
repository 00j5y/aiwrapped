// Dégradés « liquides » des cartes : anneaux de couleur déformés par du bruit, flous, puis fondus.
// Tout est en SVG (data URI) : pas d'image à télécharger et l'export PNG le capture tel quel.

export interface Palette { accent: string; rings: string[] }

// une couleur d'accent par carte, et les couleurs des anneaux qui vont avec
export const PALETTES: Palette[] = [
  { accent: '#cdf564', rings: ['#cdf564', '#4f7d1c', '#ff6b5e', '#a7b0ff', '#eaf6ff', '#5fd0ff', '#2a5a12'] },
  { accent: '#ffa592', rings: ['#ff7a5c', '#27d97a', '#3d8bff', '#f3e27a', '#ff4f6d', '#2c1a6b', '#9df2c9'] },
  { accent: '#a9a6ff', rings: ['#7c6bff', '#2f22c9', '#53d6ff', '#f5c443', '#5bc94f', '#d7d2ff', '#1b1466'] },
  { accent: '#ff9fe0', rings: ['#ff6fd1', '#7b2cff', '#ffcf5c', '#36e0c2', '#ff4d6a', '#ffe1f4', '#3b0f5c'] },
  { accent: '#7fe6d6', rings: ['#3fe0c5', '#1355c9', '#ffd35c', '#ff6b8a', '#b8fff2', '#0c3d4f', '#8a7bff'] },
  { accent: '#ffd25e', rings: ['#ffb020', '#ff4f3a', '#6a5cff', '#2fd47a', '#fff1b8', '#5a1a0a', '#ff8ad8'] },
];

// petit générateur pseudo-aléatoire déterministe : même fichier, mêmes dégradés
export function rng(seed: number) {
  let x = (seed * 9301 + 49297) % 233280 || 1;
  return () => (x = (x * 9301 + 49297) % 233280) / 233280;
}

const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

interface BlobOpts {
  w: number; h: number; seed: number; colors: string[];
  cx: number; cy: number; r: number; // centre et rayon des anneaux
  fade?: [number, number] | null; // fondu vertical (début, fin) en fraction de la hauteur, null = pas de fondu
  flip?: boolean; // fondu vers le haut au lieu du bas
}

export function blob({ w, h, seed, colors, cx, cy, r, fade = [0.14, 0.34], flip = false }: BlobOpts) {
  const rand = rng(seed);
  const n = 9;
  const step = r / n;
  // anneaux du plus grand au plus petit, légèrement aplatis et tournés
  const rot = Math.round(rand() * 60 - 30);
  const rings = Array.from({ length: n }, (_, k) => {
    const rr = r - k * step;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rr.toFixed(0)}" ry="${(rr * 0.62).toFixed(0)}" fill="${colors[(k + seed) % colors.length]}"/>`;
  }).join('');
  const fx = (0.0011 + rand() * 0.0008).toFixed(4);
  const fy = (0.0016 + rand() * 0.001).toFixed(4);
  const mask = fade
    ? `<linearGradient id="f" x1="0" y1="${flip ? 1 : 0}" x2="0" y2="${flip ? 0 : 1}">
         <stop offset="${fade[0]}" stop-color="#fff"/><stop offset="${fade[1]}" stop-color="#000"/>
       </linearGradient><mask id="m"><rect width="${w}" height="${h}" fill="url(#f)"/></mask>`
    : '';
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <filter id="l" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="1" seed="${seed % 1000}" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="${Math.round(r * 0.75)}" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feGaussianBlur in="d" stdDeviation="26"/>
      </filter>
      ${mask}
    </defs>
    <g ${fade ? 'mask="url(#m)"' : ''}><g filter="url(#l)" transform="rotate(${rot} ${cx} ${cy})">${rings}</g></g>
  </svg>`);
}

// grain argentique posé sur toute la carte
export const GRAIN = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960">
  <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/>
  <feColorMatrix type="saturate" values="0"/></filter>
  <rect width="540" height="960" filter="url(#g)"/></svg>`);
