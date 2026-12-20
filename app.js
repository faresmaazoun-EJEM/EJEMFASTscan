/* DocScan - scanner de documents 100 % côté client (Canvas + jsPDF + JSZip + IndexedDB) */
{
'use strict';

/* ---------- Utilitaires ---------- */
const $ = (s) => document.querySelector(s);
const P = {
  cam: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  rot: '<path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.8 1 6.5 2.6L21 8"/><path d="M21 3v5h-5"/>',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
  dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  merge: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  split: '<rect x="8" y="2" width="12" height="16" rx="2"/><path d="M4 6v14a2 2 0 0 0 2 2h10"/>',
  zip: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  full: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  pal: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A5.7 5.7 0 0 0 22 9.6C22 5.4 17.5 2 12 2z"/>'
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtSize = (b) => b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} Ko` : `${(b / 1048576).toFixed(1).replace('.', ',')} Mo`;
const fmtDate = (t) => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const tick = () => new Promise((r) => setTimeout(r, 0));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const cleanName = (s) => (s || '').trim().replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_').slice(0, 80) || `Scan_${today()}`;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });

let toastT;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2800);
}

/* ---------- Etat ---------- */
const MAX_SRC = 2400;   // résolution max conservée de la photo source
const PREV = 900;       // aperçu des cartes
/* Qualité du PDF : côté long des pages (px) et qualité JPEG. « Standard » par défaut, choix mémorisé. */
const QUALITY = {
  light: { label: 'Légère', dim: 1200, jq: 0.5, hint: '≈ 100 Ko par page : très léger, petits caractères moins nets' },
  std: { label: 'Standard', dim: 1500, jq: 0.65, hint: '≈ 150 Ko par page : lisible et léger, recommandé' },
  high: { label: 'Haute', dim: 2200, jq: 0.86, hint: '≈ 300 Ko par page : détails fins, fichier lourd' }
};
let quality = 'std';
try { const v = localStorage.getItem('docscan.quality'); if (QUALITY[v]) quality = v; } catch (e) {}
const setQuality = (v) => { if (!QUALITY[v]) return; quality = v; try { localStorage.setItem('docscan.quality', v); } catch (e) {} };
const FILTERS = [['natural', 'Naturel'], ['color', 'Couleur vive'], ['bw', 'Noir & blanc'], ['original', 'Original']];
const DEF_FILTER = 'natural'; // fidèle à la photo, sans dominante jaune, un peu éclaircie (choix de Fares)
const stamp = () => { const d = new Date(); return `Scan_${today()}_${pad(d.getHours())}${pad(d.getMinutes())}`; };
let docName = stamp();
let pages = [];
let mode = 'merge';
let viewTab = 'scan';

/* ---------- Chargement des images ---------- */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image illisible')); };
    img.src = url;
  });
}
/* Ajoute une page à partir d'un canevas source ; hint = coins vus en direct par la caméra */
async function addCanvas(c, hint) {
  if (!pages.length) docName = stamp();
  const p = { id: uid(), src: c, rot: 0, quad: null, auto: false, filter: DEF_FILTER, sel: true, prev: '', busy: true };
  pages.push(p); renderPages(); await tick();
  if (!autoCrop(p) && hint) { p.quad = hint; p.auto = true; }
  await refresh(p);
  return p;
}
async function addFiles(list) {
  const files = [...list].filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
  if (!files.length) return;
  let fails = 0, found = 0;
  for (const f of files) {
    try {
      const img = await loadImage(f);
      const s = Math.min(1, MAX_SRC / Math.max(img.naturalWidth, img.naturalHeight));
      const c = mk(img.naturalWidth * s, img.naturalHeight * s);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      if ((await addCanvas(c)).auto) found++;
    } catch (e) { fails++; }
  }
  if (fails) toast(`${fails} image(s) non lisible(s) (format HEIC ? Choisissez JPEG dans l'appareil photo).`);
  else {
    const ok = files.length;
    if (ok === 1) toast(found ? 'Page ajoutée et recadrée automatiquement' : 'Page ajoutée : bords non trouvés, touchez Recadrer si besoin');
    else toast(found === ok ? `${ok} pages ajoutées et recadrées` : `${ok} pages ajoutées, ${found} recadrées automatiquement`);
  }
}

/* ---------- Traitement d'image ---------- */
function rotated(src, rot, maxDim) {
  const s = Math.min(1, maxDim / Math.max(src.width, src.height));
  const w = src.width * s, h = src.height * s;
  const c = rot % 2 ? mk(h, w) : mk(w, h);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 2); g.drawImage(src, -w / 2, -h / 2, w, h);
  return c;
}
function solve(A, b) { // élimination de Gauss
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let k = i; k < n; k++) A[r][k] -= f * A[i][k]; b[r] -= f * b[i]; }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; }
  return x;
}
function homography(dst, src) { // matrice qui envoie dst -> src
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = dst[i], [x, y] = src[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
  }
  return solve(A, b);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function warp(c, quad, maxOut) {
  const W = c.width, H = c.height;
  const q = quad.map(([x, y]) => [x * W, y * H]);
  let ow = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), oh = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
  const s = Math.min(1, maxOut / Math.max(ow, oh)); ow = Math.max(8, Math.round(ow * s)); oh = Math.max(8, Math.round(oh * s));
  const h = homography([[0, 0], [ow, 0], [ow, oh], [0, oh]], q);
  const sd = ctx2d(c).getImageData(0, 0, W, H).data;
  const out = mk(ow, oh), og = ctx2d(out), od = og.createImageData(ow, oh), o = od.data;
  for (let v = 0; v < oh; v++) {
    for (let u = 0; u < ow; u++) {
      const den = h[6] * u + h[7] * v + 1;
      let x = (h[0] * u + h[1] * v + h[2]) / den, y = (h[3] * u + h[4] * v + h[5]) / den;
      x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(H - 1.001, Math.max(0, y));
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
      const i00 = (y0 * W + x0) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4;
      const k = (v * ow + u) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const top = sd[i00 + ch] + (sd[i10 + ch] - sd[i00 + ch]) * fx;
        const bot = sd[i01 + ch] + (sd[i11 + ch] - sd[i01 + ch]) * fx;
        o[k + ch] = top + (bot - top) * fy;
      }
      o[k + 3] = 255;
    }
  }
  og.putImageData(od, 0, 0);
  return out;
}
/* Estimation de l'éclairage du papier : max local puis flou, sur une grille réduite */
function background(gray, w, h) {
  const cell = Math.max(4, Math.round(Math.max(w, h) / 60));
  const sw = Math.ceil(w / cell), sh = Math.ceil(h / cell);
  let g = new Float32Array(sw * sh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y / cell) | 0) * sw + ((x / cell) | 0); const v = gray[y * w + x]; if (v > g[i]) g[i] = v; }
  const pass = (src, fn) => { const d = new Float32Array(sw * sh); for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { let acc = fn === 'max' ? 0 : 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= sw || yy >= sh) continue; const v = src[yy * sw + xx]; if (fn === 'max') { if (v > acc) acc = v; } else { acc += v; n++; } } d[y * sw + x] = fn === 'max' ? acc : acc / n; } return d; };
  g = pass(g, 'max'); g = pass(g, 'avg'); g = pass(g, 'avg'); g = pass(g, 'avg');
  const bg = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const gy = Math.min(sh - 1, Math.max(0, y / cell - 0.5)), y0 = gy | 0, y1 = Math.min(sh - 1, y0 + 1), fy = gy - y0;
    for (let x = 0; x < w; x++) {
      const gx = Math.min(sw - 1, Math.max(0, x / cell - 0.5)), x0 = gx | 0, x1 = Math.min(sw - 1, x0 + 1), fx = gx - x0;
      const a = g[y0 * sw + x0] + (g[y0 * sw + x1] - g[y0 * sw + x0]) * fx;
      const b = g[y1 * sw + x0] + (g[y1 * sw + x1] - g[y1 * sw + x0]) * fx;
      bg[y * w + x] = Math.max(60, a + (b - a) * fy);
    }
  }
  return bg;
}
/* Naturel : garde l'aspect de la photo, corrige la dominante (papier jaunâtre sous lampe -> blanc neutre),
   éclaircit légèrement et étire un peu les niveaux. Pas de saturation ajoutée. */
function naturalFilter(c) {
  const w = c.width, h = c.height, g = ctx2d(c), id = g.getImageData(0, 0, w, h), d = id.data, n = w * h;
  const hr = new Uint32Array(256), hg = new Uint32Array(256), hb = new Uint32Array(256), hl = new Uint32Array(256);
  for (let i = 0; i < n; i++) { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; hr[r]++; hg[gg]++; hb[b]++; hl[(0.299 * r + 0.587 * gg + 0.114 * b) | 0]++; }
  const pct = (hst, f) => { let acc = 0, v = 0; const lim = n * f; while (v < 255 && (acc += hst[v]) < lim) v++; return v; };
  // blanc du papier = 90e centile de chaque canal ; on le ramène à un blanc neutre légèrement éclairci
  const W = 250, pr = Math.max(60, pct(hr, 0.9)), pg = Math.max(60, pct(hg, 0.9)), pb = Math.max(60, pct(hb, 0.9));
  const gr = Math.min(1.8, W / pr), ggn = Math.min(1.8, W / pg), gb = Math.min(1.8, W / pb);
  const lo = Math.min(45, pct(hl, 0.01)) * 0.6; // noirs un peu plus francs, sans écraser
  const sc = 255 / (255 - lo), lut = (gain) => { const t = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) t[v] = (v * gain - lo) * sc; return t; };
  const lr = lut(gr), lg = lut(ggn), lb = lut(gb);
  for (let i = 0; i < n; i++) { const k = i * 4; d[k] = lr[d[k]]; d[k + 1] = lg[d[k + 1]]; d[k + 2] = lb[d[k + 2]]; }
  g.putImageData(id, 0, 0);
  return c;
}
function applyFilter(c, f) {
  if (f === 'original') return c;
  if (f === 'natural') return naturalFilter(c);
  const w = c.width, h = c.height, g = ctx2d(c), id = g.getImageData(0, 0, w, h), d = id.data, n = w * h;
  const gray = new Float32Array(n);
  for (let i = 0; i < n; i++) gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const bg = background(gray, w, h);
  if (f === 'bw') {
    // N&B façon scanner : normalisation de l'éclairage puis courbe très contrastée
    for (let i = 0; i < n; i++) {
      let t = (gray[i] / bg[i] - 0.58) / (0.88 - 0.58); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const v = 255 * t * t * (3 - 2 * t);
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
    }
  } else {
    // Couleur améliorée : blanchit le papier, étire les niveaux, sature et accentue
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) {
      const k = Math.min(2.2, 242 / bg[i]);
      d[i * 4] = Math.min(255, d[i * 4] * k); d[i * 4 + 1] = Math.min(255, d[i * 4 + 1] * k); d[i * 4 + 2] = Math.min(255, d[i * 4 + 2] * k);
      hist[(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) | 0]++;
    }
    let lo = 0, acc = 0; while (lo < 200 && (acc += hist[lo]) < n * 0.01) lo++;
    const sc = 255 / Math.max(40, 250 - lo);
    for (let i = 0; i < n; i++) {
      let r = (d[i * 4] - lo) * sc, gg = (d[i * 4 + 1] - lo) * sc, b = (d[i * 4 + 2] - lo) * sc;
      const l = 0.299 * r + 0.587 * gg + 0.114 * b;
      d[i * 4] = l + (r - l) * 1.25; d[i * 4 + 1] = l + (gg - l) * 1.25; d[i * 4 + 2] = l + (b - l) * 1.25;
    }
    const src = new Uint8ClampedArray(d);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const m = (src[i + ch - 4] + src[i + ch + 4] + src[i + ch - w * 4] + src[i + ch + w * 4]) / 4;
        d[i + ch] = src[i + ch] + 0.7 * (src[i + ch] - m);
      }
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}
/* ---------- Détection automatique des bords de la feuille ----------
   Deux méthodes sur une image réduite (~420 px), la meilleure gagne :
   A) contours (Sobel) + remplissage depuis le bord de la photo : l'intérieur fermé = la feuille
   B) seuil d'Otsu : la feuille est plus claire que le fond
   Puis enveloppe convexe -> quadrilatère d'aire maximale -> contrôles de forme.
   Renvoie 4 coins normalisés [HG, HD, BD, BG] ou null si rien de fiable. */
const DET = 420;
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0; const o = y * w;
    for (let x = -r; x <= r; x++) acc += src[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { tmp[o + x] = acc / n; acc += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = acc / n; acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
  }
  return out;
}
function dilate(m, w, h, r) {
  const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let d = -r; d <= r && !v; d++) { const xx = x + d; if (xx >= 0 && xx < w && m[y * w + xx]) v = 1; } t[y * w + x] = v; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let d = -r; d <= r && !v; d++) { const yy = y + d; if (yy >= 0 && yy < h && t[yy * w + x]) v = 1; } o[y * w + x] = v; }
  return o;
}
const erode = (m, w, h, r) => { const inv = m.map((v) => 1 - v), d = dilate(inv, w, h, r); return d.map((v) => 1 - v); };
/* plus grande composante connexe (4-voisins) d'un masque, renvoyée comme masque */
function largest(m, w, h) {
  const lab = new Int32Array(w * h), q = new Int32Array(w * h);
  let best = 0, bestId = 0, id = 0;
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || lab[s]) continue;
    id++; let qh = 0, qt = 0, n = 0; q[qt++] = s; lab[s] = id;
    while (qh < qt) {
      const i = q[qh++], x = i % w; n++;
      if (x > 0 && m[i - 1] && !lab[i - 1]) { lab[i - 1] = id; q[qt++] = i - 1; }
      if (x < w - 1 && m[i + 1] && !lab[i + 1]) { lab[i + 1] = id; q[qt++] = i + 1; }
      if (i >= w && m[i - w] && !lab[i - w]) { lab[i - w] = id; q[qt++] = i - w; }
      if (i < w * (h - 1) && m[i + w] && !lab[i + w]) { lab[i + w] = id; q[qt++] = i + w; }
    }
    if (n > best) { best = n; bestId = id; }
  }
  if (!bestId) return null;
  const o = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) o[i] = lab[i] === bestId ? 1 : 0;
  return o;
}
function hull(pts) { // chaîne monotone d'Andrew
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop(); return lo.concat(up);
}
const polyArea = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; } return Math.abs(a) / 2; };
function maxQuad(hp) { // 4 sommets de l'enveloppe donnant l'aire maximale
  let H = hp;
  if (H.length > 48) { const step = H.length / 48; H = Array.from({ length: 48 }, (_, i) => hp[Math.floor(i * step)]); }
  const n = H.length; if (n < 4) return null;
  let best = 0, bq = null;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
    const q = [H[a], H[b], H[c], H[d]], ar = polyArea(q);
    if (ar > best) { best = ar; bq = q; }
  }
  return bq;
}
function orderQuad(q) { // HG, HD, BD, BG
  const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
  const o = q.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  let k = 0; for (let i = 1; i < 4; i++) if (o[i][0] + o[i][1] < o[k][0] + o[k][1]) k = i;
  return [0, 1, 2, 3].map((i) => o[(k + i) % 4]);
}
function quadFromMask(m, w, h, hullMax = 1.08) {
  const pts = []; let fill = 0;
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1; const o = y * w;
    for (let x = 0; x < w; x++) if (m[o + x]) { if (a < 0) a = x; b = x; }
    if (a >= 0) { pts.push([a, y], [b + 1, y], [a, y + 1], [b + 1, y + 1]); fill += b - a + 1; }
  }
  if (pts.length < 8) return null;
  const hp = hull(pts), q = maxQuad(hp); if (!q) return null;
  const qa = polyArea(q), ha = polyArea(hp), img = w * h;
  if (qa < img * 0.08 || qa > img * 0.985) return null;      // trop petit, ou la photo entière
  if (fill / qa < 0.88 || ha / qa > hullMax) return null;          // la forme n'est pas un quadrilatère
  const oq = orderQuad(q);
  for (let i = 0; i < 4; i++) {                                 // angles plausibles (perspective)
    const p = oq[i], a = oq[(i + 3) % 4], b = oq[(i + 1) % 4];
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
    const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
    if (Math.abs(cos) > 0.6) return null;                       // hors 53°–127°
  }
  return { q: oq, score: Math.min(1, fill / qa) - Math.max(0, ha / qa - 1) };
}
function detectQuad(c, size = DET) {
  const s = Math.min(1, size / Math.max(c.width, c.height));
  const sm = mk(c.width * s, c.height * s), g = ctx2d(sm);
  g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, sm.width, sm.height);
  const w = sm.width, h = sm.height, n = w * h, d = g.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(n), sat = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    gray[i] = 0.299 * r + 0.587 * gg + 0.114 * b;
    sat[i] = Math.max(r, gg, b) - Math.min(r, gg, b);
  }
  const bl = boxBlur(boxBlur(gray, w, h, 1), w, h, 1), sb = boxBlur(sat, w, h, 2);
  const cands = [];
  // A) contours fermés
  try {
    const mag = new Float32Array(n), hist = new Uint32Array(1024);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = bl[i - w + 1] + 2 * bl[i + 1] + bl[i + w + 1] - bl[i - w - 1] - 2 * bl[i - 1] - bl[i + w - 1];
      const gy = bl[i + w - 1] + 2 * bl[i + w] + bl[i + w + 1] - bl[i - w - 1] - 2 * bl[i - w] - bl[i - w + 1];
      const sx = sb[i + 1] - sb[i - 1], sy = sb[i + w] - sb[i - w];
      mag[i] = Math.hypot(gx, gy) + 2 * Math.hypot(sx, sy);
      hist[Math.min(1023, mag[i] | 0)]++;
    }
    const pct = (f) => { let acc = 0, p = 0; while (p < 1023 && (acc += hist[p]) < n * f) p++; return p; };
    // plusieurs seuils : un bord peu contrasté (feuille blanche sur table claire) demande un seuil bas
    for (const [f, mn, dr] of [[0.88, 28, 1]]) {
    const th = Math.max(mn, pct(f));
    let edge = new Uint8Array(n); for (let i = 0; i < n; i++) edge[i] = mag[i] > th ? 1 : 0;
    edge = dilate(edge, w, h, dr);
    const bgm = new Uint8Array(n), q = new Int32Array(n); let qh = 0, qt = 0;
    const push = (i) => { if (!edge[i] && !bgm[i]) { bgm[i] = 1; q[qt++] = i; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (qh < qt) { const i = q[qh++], x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
    // tout ce qui n'est pas atteignable depuis le bord = la feuille (texte compris)
    const inner = new Uint8Array(n); for (let i = 0; i < n; i++) inner[i] = bgm[i] ? 0 : 1;
    const comp = largest(erode(inner, w, h, 2), w, h);
    if (comp) { const r = quadFromMask(dilate(comp, w, h, dr), w, h); if (r) { cands.push(r); break; } }
    }
  } catch (e) { /* méthode A indisponible */ }
  // B) feuille claire sur fond plus sombre (Otsu)
  try {
    const hist = new Float64Array(256); for (let i = 0; i < n; i++) hist[bl[i] | 0]++;
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let wB = 0, sB = 0, best = 0, t = 128;
    for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; t = i; } }
    let m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = bl[i] > t ? 1 : 0;
    m = dilate(erode(m, w, h, 2), w, h, 2);
    const comp = largest(m, w, h);
    if (comp) { const r = quadFromMask(comp, w, h); if (r) { r.score -= 0.01; cands.push(r); } }
  } catch (e) { /* méthode B indisponible */ }
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  const inset = 0.012; // on rentre très légèrement pour ne pas garder un liseré de fond
  const cx = cands[0].q.reduce((s2, p) => s2 + p[0], 0) / 4, cy = cands[0].q.reduce((s2, p) => s2 + p[1], 0) / 4;
  return cands[0].q.map(([x, y]) => {
    const nx = x / w, ny = y / h, k = 1 - inset * 2;
    return [Math.min(1, Math.max(0, cx / w + (nx - cx / w) * k)), Math.min(1, Math.max(0, cy / h + (ny - cy / h) * k))];
  });
}
function autoCrop(p) {
  try { const q = detectQuad(rotated(p.src, p.rot, 900)); p.quad = q; p.auto = !!q; return !!q; }
  catch (e) { p.quad = null; p.auto = false; return false; }
}

function render(p, maxDim) {
  let c = rotated(p.src, p.rot, p.quad ? Math.min(MAX_SRC, maxDim * 1.25) : maxDim);
  if (p.quad) c = warp(c, p.quad, maxDim);
  return applyFilter(c, p.filter);
}
async function refresh(p) {
  p.busy = true; renderPages(); await tick();
  const c = render(p, PREV);
  p.prev = c.toDataURL('image/jpeg', 0.82); p.ratio = c.width / c.height; p.busy = false;
  renderPages();
}

/* ---------- Liste des pages ---------- */
function renderPages() {
  const box = $('#pages');
  $('#empty').hidden = pages.length > 0;
  $('#dock').classList.toggle('has', pages.length > 0);
  $('#cScan').hidden = !pages.length; $('#cScan').textContent = pages.length;
  $('#ghead').hidden = !pages.length;
  const ns = pages.filter((p) => p.sel).length, all = ns === pages.length;
  $('#ginfo').innerHTML = `<span>${ns} page${ns > 1 ? 's' : ''} sélectionnée${ns > 1 ? 's' : ''} sur ${pages.length}</span><button class="linkbtn sm" data-a="all">${all ? 'Tout désélectionner' : 'Tout sélectionner'}</button>`;
  $('#bGenN').textContent = ns && !all ? ` (${ns})` : '';
  const fl = Object.fromEntries(FILTERS);
  box.innerHTML = pages.map((p, i) => `
    <div class="tile${p.sel ? '' : ' off'}" data-id="${p.id}">
      <button class="thumb${p.busy ? ' busy' : ''}" data-a="open" aria-label="Retoucher la page ${i + 1}">${p.prev ? `<img src="${p.prev}" alt="">` : ''}<span class="num">${i + 1}</span></button>
      <button class="tsel" data-a="sel" role="checkbox" aria-checked="${p.sel}" aria-label="Inclure la page ${i + 1} dans le PDF">${ic('check')}</button>
      <span class="tfoot"><span class="tcap">${p.sel ? fl[p.filter] + (p.quad ? '' : ' · entière') : 'Non incluse'}</span><button class="tdel" data-a="del" aria-label="Supprimer la page ${i + 1}">${ic('trash')}</button></span>
    </div>`).join('');
  if (pageSheet) pageSheet.update();
}
$('#pages').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'), t = e.target.closest('.tile'); if (!b || !t) return;
  const i = pages.findIndex((x) => x.id === t.dataset.id), p = pages[i]; if (!p) return;
  const a = b.dataset.a;
  if (a === 'open') openPage(p);
  else if (a === 'sel') { p.sel = !p.sel; renderPages(); }
  else if (a === 'del') {
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); b.innerHTML = `${ic('trash')}Supprimer ?`;
      setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.innerHTML = ic('trash'); } }, 3000);
      return;
    }
    pages.splice(i, 1); renderPages(); toast('Page supprimée');
  }
});
$('#ginfo').addEventListener('click', (e) => {
  if (!e.target.closest('[data-a="all"]')) return;
  const all = pages.every((p) => p.sel); pages.forEach((p) => { p.sel = !all; }); renderPages();
});

/* Feuille de retouche d'une page : filtre, recadrage, rotation, ordre, suppression */
let pageSheet = null;
function openPage(p) {
  const s = sheet('<div class="pbox"></div>');
  const box = s.querySelector('.pbox');
  const update = () => {
    const i = pages.indexOf(p);
    if (i < 0) { close(); return; }
    box.innerHTML = `
      <h3>Page ${i + 1} sur ${pages.length}</h3>
      <p class="sub">${p.quad ? (p.auto ? 'Recadrée automatiquement' : 'Recadrée à la main') : 'Photo entière (bords non trouvés)'}</p>
      <div class="pprev${p.busy ? ' busy' : ''}" data-a="view">${p.prev ? `<img src="${p.prev}" alt="Aperçu page ${i + 1}">` : ''}</div>
      <div class="chips" role="group" aria-label="Filtre">${FILTERS.map(([k, l]) => `<button class="chip" data-a="f" data-f="${k}" aria-pressed="${p.filter === k}">${l}</button>`).join('')}</div>
      <div class="ptools">
        <button class="btn btn-s" data-a="crop">${ic('crop')}Recadrer</button>
        <button class="btn btn-s" data-a="rot">${ic('rot')}Pivoter</button>
        <button class="btn btn-s" data-a="up" ${i === 0 ? 'disabled' : ''} aria-label="Déplacer avant">${ic('left')}Avant</button>
        <button class="btn btn-s" data-a="down" ${i === pages.length - 1 ? 'disabled' : ''} aria-label="Déplacer après">Après${ic('right')}</button>
      </div>
      <div class="row2"><button class="btn btn-d" data-a="del">${ic('trash')}Supprimer</button><button class="btn btn-p" data-a="ok">${ic('check')}OK</button></div>`;
  };
  const close = () => { s.remove(); if (pageSheet && pageSheet.s === s) pageSheet = null; };
  pageSheet = { s, update };
  new MutationObserver(() => { if (!s.isConnected && pageSheet && pageSheet.s === s) pageSheet = null; }).observe(document.body, { childList: true });
  update();
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, i = pages.indexOf(p);
    if (a === 'f') { if (p.filter !== b.dataset.f) { p.filter = b.dataset.f; refresh(p); } }
    else if (a === 'rot') {
      p.rot = (p.rot + 1) % 4;
      if (p.quad) { const r = ([x, y]) => [1 - y, x]; const q = p.quad; p.quad = [r(q[3]), r(q[0]), r(q[1]), r(q[2])]; }
      refresh(p);
    }
    else if (a === 'up' && i > 0) { [pages[i - 1], pages[i]] = [pages[i], pages[i - 1]]; renderPages(); }
    else if (a === 'down' && i < pages.length - 1) { [pages[i + 1], pages[i]] = [pages[i], pages[i + 1]]; renderPages(); }
    else if (a === 'del') {
      if (!b.classList.contains('armed')) { b.classList.add('armed'); b.innerHTML = `${ic('trash')}Confirmer`; return; }
      pages.splice(i, 1); close(); renderPages(); toast('Page supprimée');
    }
    else if (a === 'crop') { close(); openCrop(p); }
    else if (a === 'view' && p.prev) openViewer(p.prev);
    else if (a === 'ok') close();
  });
}

function openViewer(src) {
  const v = document.createElement('div'); v.className = 'viewer';
  v.innerHTML = `<button class="ib" aria-label="Fermer">${ic('x')}</button><img alt="Aperçu">`;
  v.querySelector('img').src = src;
  v.addEventListener('click', () => v.remove());
  document.body.appendChild(v);
}

/* ---------- Recadrage 4 coins ---------- */
function openCrop(p) {
  const base = rotated(p.src, p.rot, 1400);
  let q = (p.quad || [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]]).map((a) => a.slice());
  const ed = document.createElement('div'); ed.className = 'editor';
  ed.innerHTML = `
    <div class="ehead"><div class="wrap"><b>Recadrer la page ${pages.indexOf(p) + 1}</b><button class="ib" data-a="x" aria-label="Annuler">${ic('x')}</button></div></div>
    <div class="hint">Ajustez les 4 points sur les coins de la feuille. La page sera redressée.</div>
    <div class="stage"><canvas></canvas><svg class="ov"><path fill="rgba(0,0,0,.55)" fill-rule="evenodd"/><polygon fill="none" stroke="#017E84" stroke-width="2.5"/></svg>${[0, 1, 2, 3].map((k) => `<div class="hd" data-k="${k}" role="slider" aria-label="Coin ${k + 1}"></div>`).join('')}<canvas class="loupe" hidden width="224" height="224"></canvas></div>
    <div class="efoot"><div class="wrap">
      <button class="btn btn-s" data-a="auto">${ic('full')}Détecter</button>
      <button class="btn btn-s" data-a="none">${ic('reset')}Sans recadrage</button>
      <button class="btn btn-p" data-a="ok">${ic('check')}Appliquer</button>
    </div></div>`;
  document.body.appendChild(ed);
  const stage = ed.querySelector('.stage'), cv = ed.querySelector('.stage canvas:not(.loupe)'), mask = ed.querySelector('.ov path'), poly = ed.querySelector('.ov polygon');
  const hds = [...ed.querySelectorAll('.hd')], loupe = ed.querySelector('.loupe'), lg = loupe.getContext('2d');
  let R = { x: 0, y: 0, w: 1, h: 1 };
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight, s = Math.min(W / base.width, H / base.height);
    R = { w: base.width * s, h: base.height * s }; R.x = (W - R.w) / 2; R.y = (H - R.h) / 2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = R.w * dpr; cv.height = R.h * dpr; cv.style.cssText = `left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px`;
    cv.getContext('2d').drawImage(base, 0, 0, cv.width, cv.height);
    draw();
  }
  const pt = (k) => [R.x + q[k][0] * R.w, R.y + q[k][1] * R.h];
  function draw() {
    const pts = [0, 1, 2, 3].map(pt), W = stage.clientWidth, H = stage.clientHeight;
    const s = pts.map((a) => a.join(',')).join(' ');
    poly.setAttribute('points', s);
    mask.setAttribute('d', `M0 0H${W}V${H}H0Z M${pts.map((a) => a.join(' ')).join(' L')}Z`);
    hds.forEach((h, k) => { h.style.left = pts[k][0] + 'px'; h.style.top = pts[k][1] + 'px'; });
  }
  function showLoupe(k) {
    const [px, py] = pt(k), bx = q[k][0] * base.width, by = q[k][1] * base.height, z = 56;
    lg.fillStyle = '#000'; lg.fillRect(0, 0, 224, 224);
    lg.drawImage(base, bx - z / 2, by - z / 2, z, z, 0, 0, 224, 224);
    lg.strokeStyle = '#017E84'; lg.lineWidth = 3; lg.beginPath(); lg.moveTo(112, 92); lg.lineTo(112, 132); lg.moveTo(92, 112); lg.lineTo(132, 112); lg.stroke();
    loupe.hidden = false;
    const left = px < stage.clientWidth / 2 ? px + 40 : px - 152;
    loupe.style.left = Math.max(0, Math.min(stage.clientWidth - 112, left)) + 'px';
    loupe.style.top = Math.max(0, Math.min(stage.clientHeight - 112, py - 140)) + 'px';
  }
  hds.forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault(); h.setPointerCapture(e.pointerId);
      const k = +h.dataset.k, r = stage.getBoundingClientRect();
      const mv = (ev) => {
        q[k] = [Math.min(1, Math.max(0, (ev.clientX - r.left - R.x) / R.w)), Math.min(1, Math.max(0, (ev.clientY - r.top - R.y) / R.h))];
        draw(); showLoupe(k);
      };
      mv(e);
      const up = () => { loupe.hidden = true; h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
  });
  const ro = new ResizeObserver(layout); ro.observe(stage);
  const close = () => { ro.disconnect(); ed.remove(); };
  ed.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'x') close();
    else if (a === 'auto') {
      const d = detectQuad(base);
      if (d) { q = d; draw(); toast('Bords de la feuille détectés'); }
      else toast('Bords non trouvés : placez les coins à la main');
    }
    else if (a === 'none') { p.quad = null; p.auto = false; close(); refresh(p); }
    else if (a === 'ok') {
      const full = q.every((c, i) => Math.abs(c[0] - [0, 1, 1, 0][i]) < 0.005 && Math.abs(c[1] - [0, 0, 1, 1][i]) < 0.005);
      const same = p.quad && q.every((c, i) => Math.abs(c[0] - p.quad[i][0]) < 1e-6 && Math.abs(c[1] - p.quad[i][1]) < 1e-6);
      if (!same) p.auto = false;
      p.quad = full ? null : q; if (!p.quad) p.auto = false; close(); refresh(p);
    }
  });
}

/* ---------- Sauvegarde / partage ---------- */
let dlCap = null;
if (window.claude && typeof window.claude.use === 'function') {
  window.claude.use('downloads').then((d) => { dlCap = d; }).catch(() => {});
}
async function download(blob, name) {
  if (dlCap) {
    try { await dlCap.save({ filename: name, data: blob }); return true; }
    catch (e) { if (e && e.code === 'declined') return false; toast("Téléchargement impossible ici"); return false; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}
const canShareFiles = (files) => { try { return !!(navigator.canShare && navigator.canShare({ files })); } catch (e) { return false; } };
/* Android : Samsung Internet (et d'autres navigateurs) ne sait pas partager un fichier ;
   Chrome le sait. On propose alors d'ouvrir DocScan dans Chrome. */
const UA = navigator.userAgent || '';
const IS_ANDROID = /Android/i.test(UA);
const IS_SAMSUNG = /SamsungBrowser/i.test(UA);
const CHROME_URL = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
function chromeSheet(items) {
  const s = sheet(`
    <h3>Partage impossible dans ce navigateur</h3>
    <p class="sub">${IS_SAMSUNG ? 'Samsung Internet' : 'Ce navigateur'} ne sait pas envoyer un PDF vers WhatsApp, Gmail… Ouvrez DocScan dans <b>Chrome</b> : le bouton Partager y fonctionne. Ensuite, dans Chrome, menu ⋮ → « Ajouter à l'écran d'accueil » pour remplacer l'ancienne icône.</p>
    <a class="btn btn-p full" href="${CHROME_URL}">Ouvrir DocScan dans Chrome</a>
    <div class="row2"><button class="btn btn-s" data-a="dl">${ic('dl')}Télécharger quand même</button><button class="btn btn-s" data-a="x">Fermer</button></div>`);
  s.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'x') s.remove();
    if (a === 'dl') { s.remove(); await saveAll(items); }
  });
}
async function saveAll(items) {
  if (items.length > 1 && window.JSZip) { await download(await zipOf(items), items[0].name.replace(/_p\d+\.pdf$/, '') + '.zip'); }
  else for (const f of items) await download(f.blob, f.name);
  toast(items.length > 1 ? 'Archive .zip téléchargée' : 'PDF téléchargé');
}
async function share(items) { // items : [{blob,name}]
  const files = items.map((f) => new File([f.blob], f.name, { type: 'application/pdf' }));
  if (canShareFiles(files)) {
    try { await navigator.share({ files, title: items.length === 1 ? items[0].name : `${items.length} documents PDF` }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  if (IS_ANDROID) { chromeSheet(items); return; }
  // Repli ordinateur : téléchargement classique
  if (items.length > 1 && window.JSZip) { await download(await zipOf(items), items[0].name.replace(/_p\d+\.pdf$/, '') + '.zip'); }
  else for (const f of items) await download(f.blob, f.name);
  toast(items.length > 1 ? 'Partage indisponible : archive .zip téléchargée' : 'Partage indisponible : PDF téléchargé');
}
async function zipOf(items) {
  const z = new JSZip(); items.forEach((f) => z.file(f.name, f.blob));
  return z.generateAsync({ type: 'blob', compression: 'STORE' });
}
function openPdf(blob, name) {
  const url = URL.createObjectURL(new File([blob], name, { type: 'application/pdf' }));
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ---------- Caméra intégrée façon CamScanner : contour en direct, bouton + Auto, rafale ---------- */
const autoOn = false; // mode Auto retiré à la demande de Fares (19/12) : photo uniquement au bouton
let chain = Promise.resolve();
const enqueue = (fn) => (chain = chain.then(fn).catch((e) => console.error(e)));
const LIVE = 300;        // taille de l'image analysée en direct
const STABLE_MS = 1000;  // feuille immobile pendant 1 s -> photo auto
const TOL = 0.025;       // mouvement toléré des coins (fraction de l'image)
const qdiff = (a, b) => Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1])));

async function openCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('#inCam').click(); return; }
  let stream;
  const want = (deviceId) => ({ audio: false, video: Object.assign(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } }, { width: { ideal: 3840 }, height: { ideal: 2160 } }) });
  try {
    const remembered = localStorage.getItem('docscan.torchCam');
    try { stream = remembered ? await navigator.mediaDevices.getUserMedia(want(remembered)) : null; } catch (e) { localStorage.removeItem('docscan.torchCam'); }
    if (!stream) stream = await navigator.mediaDevices.getUserMedia(want());
  } catch (e) {
    toast(e && e.name === 'NotAllowedError' ? 'Caméra refusée : autorisez-la dans les réglages. Appareil photo du téléphone ouvert.' : 'Caméra indisponible : appareil photo du téléphone ouvert.');
    $('#inCam').click(); return;
  }
  let track = stream.getVideoTracks()[0];
  const cam = document.createElement('div'); cam.className = 'cam'; cam.setAttribute('role', 'dialog'); cam.setAttribute('aria-label', 'Caméra');
  cam.innerHTML = `
    <div class="ctop">
      <button class="cback" data-a="close" aria-label="Retour">${ic('left')}Retour</button>
      <span class="cstat" aria-live="polite">Cadrez la feuille</span>
      <button class="ctorch" data-a="torch" aria-label="Torche" aria-pressed="false">${ic('bolt')}Torche</button>
    </div>
    <div class="cview"><video playsinline muted autoplay></video><svg class="cov"><polygon/></svg><div class="cflash"></div></div>
    <div class="cbar">
      <span class="cleft"><button class="cside" data-a="imp" aria-label="Importer depuis la galerie">${ic('img')}</button><button class="cside cundo" data-a="undo" aria-label="Annuler la dernière photo" hidden>${ic('reset')}<small>Annuler</small></button></span>
      <button class="shutter" data-a="shot" aria-label="Prendre la photo"><i></i></button>
      <button class="cdone" data-a="done"><span class="cthumb"></span><span class="cdl">Terminé</span><span class="ccount" hidden>0</span></button>
    </div>`;
  document.body.appendChild(cam);
  document.body.style.overflow = 'hidden';
  const video = cam.querySelector('video'), poly = cam.querySelector('polygon'), view = cam.querySelector('.cview');
  const stat = cam.querySelector('.cstat'), flash = cam.querySelector('.cflash'), cnt = cam.querySelector('.ccount'), th = cam.querySelector('.cthumb');
  video.srcObject = stream;
  try { await video.play(); } catch (e) {}
  const torchBtn = cam.querySelector('[data-a="torch"]');
  const hasTorch = (t) => { try { return !!(t.getCapabilities && t.getCapabilities().torch); } catch (e) { return false; } };
  // Sur certains Android la capacité « torche » n'apparaît qu'après quelques instants
  const waitTorch = async (t) => { for (const ms of [0, 300, 800, 1500]) { if (ms) await new Promise((r) => setTimeout(r, ms)); if (hasTorch(t)) return true; } return false; };
  async function setTorch(on) {
    try { await track.applyConstraints({ advanced: [{ torch: on }] }); }
    catch (e) { await track.applyConstraints({ torch: on }); }
  }
  // Téléphones à plusieurs objectifs (Samsung…) : le navigateur choisit parfois un objectif sans torche.
  async function findTorchCamera() {
    let devs = [];
    try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); } catch (e) { return false; }
    const cur = track.getSettings ? track.getSettings().deviceId : '';
    const back = devs.filter((d) => d.deviceId !== cur && !/front|avant|user|face/i.test(d.label));
    back.sort((a, b) => (/\b0\b/.test(b.label) ? 1 : 0) - (/\b0\b/.test(a.label) ? 1 : 0)); // objectif principal d'abord
    for (const d of back) {
      let s2 = null;
      try {
        track.stop();
        s2 = await navigator.mediaDevices.getUserMedia(want(d.deviceId));
        const t2 = s2.getVideoTracks()[0];
        if (await waitTorch(t2)) {
          stream = s2; track = t2; video.srcObject = s2; try { await video.play(); } catch (e) {}
          track.addEventListener('ended', ended);
          localStorage.setItem('docscan.torchCam', d.deviceId);
          return true;
        }
        s2.getTracks().forEach((t) => t.stop());
      } catch (e) { if (s2) s2.getTracks().forEach((t) => t.stop()); }
    }
    // aucun objectif avec torche : on revient à la caméra de départ
    try { stream = await navigator.mediaDevices.getUserMedia(want(cur)); track = stream.getVideoTracks()[0]; video.srcObject = stream; await video.play(); track.addEventListener('ended', ended); } catch (e) {}
    return false;
  }
  let torchOk = null; waitTorch(track).then((ok) => { if (torchOk === null) torchOk = ok; });

  let running = true, hist = [], armed = true, lastQ = null, lastShot = 0, shots = 0, torch = false, timer = 0, dark = 0, busy = false;
  const taken = []; // photos de cette session caméra : { cancel, p, thumb }
  const undoBtn = cam.querySelector('[data-a="undo"]'), impBtn = cam.querySelector('[data-a="imp"]');
  const showCount = () => {
    cnt.hidden = !shots; cnt.textContent = shots;
    th.style.backgroundImage = taken.length ? `url(${taken[taken.length - 1].thumb})` : '';
    undoBtn.hidden = !taken.length; impBtn.hidden = !!taken.length;
  };
  function undo() {
    const sh = taken.pop(); if (!sh) return;
    sh.cancel = true;
    if (sh.p) { const i = pages.indexOf(sh.p); if (i >= 0) { pages.splice(i, 1); renderPages(); } }
    shots--; showCount(); armed = true; lastQ = null; hist = []; lastShot = performance.now();
    say(shots ? `Photo annulée : ${shots} page${shots > 1 ? 's' : ''}` : 'Photo annulée');
    try { navigator.vibrate && navigator.vibrate([20, 40, 20]); } catch (e) {}
  }
  const det = mk(1, 1);
  const say = (t) => { if (stat.textContent !== t) stat.textContent = t; };
  function place(q, stable) {
    if (!q) { poly.setAttribute('points', ''); poly.removeAttribute('class'); return; }
    const vw = video.videoWidth, vh = video.videoHeight, cw = view.clientWidth, ch = view.clientHeight;
    const k = Math.max(cw / vw, ch / vh), ox = (cw - vw * k) / 2, oy = (ch - vh * k) / 2;
    poly.setAttribute('points', q.map(([x, y]) => `${ox + x * vw * k},${oy + y * vh * k}`).join(' '));
    poly.setAttribute('class', stable >= 1 ? 'ok full' : 'ok');
    poly.style.fillOpacity = (0.08 + 0.22 * Math.min(1, stable)).toFixed(2);
  }
  function shoot(q) {
    const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return;
    const k = Math.min(1, MAX_SRC / Math.max(vw, vh)), c = mk(vw * k, vh * k), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(video, 0, 0, c.width, c.height);
    lastShot = performance.now(); armed = false; lastQ = q || null; hist = []; shots++;
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
    const t = mk(90, 90 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
    const sh = { cancel: false, p: null, thumb: t.toDataURL('image/jpeg', 0.6) };
    taken.push(sh); showCount();
    say(`Page ${shots} prise : feuille suivante`);
    enqueue(async () => {
      if (sh.cancel) return;
      const pr = addCanvas(c, q); sh.p = pages[pages.length - 1];  // la page est ajoutée tout de suite
      await pr;
      if (sh.cancel) { const i = pages.indexOf(sh.p); if (i >= 0) { pages.splice(i, 1); renderPages(); } }
    });
  }
  function loop() {
    if (!running) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw && video.readyState >= 2) {
      const k = LIVE / Math.max(vw, vh);
      det.width = Math.round(vw * k); det.height = Math.round(vh * k);
      const dg = det.getContext('2d'); dg.drawImage(video, 0, 0, det.width, det.height);
      // luminosité moyenne : si la pièce est trop sombre, on propose la torche
      if (!torch) {
        const px = dg.getImageData(0, 0, det.width, det.height).data; let sum = 0, n = 0;
        for (let i = 0; i < px.length; i += 64) { sum += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; n++; }
        dark = sum / n < 60 ? Math.min(dark + 1, 30) : 0;
        torchBtn.classList.toggle('hint', dark >= 10);
      } else { dark = 0; torchBtn.classList.remove('hint'); }
      let q = null; try { q = detectQuad(det, LIVE); } catch (e) {}
      const now = performance.now();
      if (!q) {
        hist = []; armed = true; place(null);
        if (now - lastShot > 1500) say(dark >= 10 ? 'Peu de lumière : allumez la torche' : 'Cadrez la feuille puis appuyez');
      } else {
        if (!armed && lastQ && qdiff(q, lastQ) > 0.12) armed = true;   // une autre feuille est arrivée
        hist.push({ t: now, q }); hist = hist.filter((h) => now - h.t < 2500);
        let j = hist.length - 1; while (j > 0 && qdiff(hist[j - 1].q, q) < TOL) j--;
        const stable = (now - hist[j].t) / STABLE_MS;
        place(q, autoOn && armed ? stable : 0);
        if (!armed) say(now - lastShot < 1500 ? `Page ${shots} prise : feuille suivante` : 'Changez de feuille');
        else if (autoOn) {
          if (stable >= 1 && now - lastShot > 1500) shoot(q);
          else say('Ne bougez plus…');
        } else say('Feuille détectée : appuyez');
      }
    }
    timer = setTimeout(loop, 90);
  }
  function close() {
    running = false; clearTimeout(timer);
    stream.getTracks().forEach((t) => t.stop());
    cam.remove(); document.body.style.overflow = '';
    document.removeEventListener('visibilitychange', vis);
  }
  const vis = () => { if (document.hidden) { close(); if (shots) toast(`${shots} page${shots > 1 ? 's' : ''} prise${shots > 1 ? 's' : ''}`); } };
  document.addEventListener('visibilitychange', vis);
  function ended(ev) { if (running && ev.target === track && !busy) { close(); toast('Caméra interrompue'); } }
  track.addEventListener('ended', ended);
  cam.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'shot') shoot(hist.length ? hist[hist.length - 1].q : null);
    else if (a === 'torch') {
      if (busy) return;
      busy = true; b.disabled = true;
      try {
        if (torchOk === null) torchOk = await waitTorch(track);
        if (!torchOk && !torch && IS_ANDROID && !localStorage.getItem('docscan.noTorch')) { say('Recherche de la torche…'); torchOk = await findTorchCamera(); if (!torchOk) localStorage.setItem('docscan.noTorch', '1'); }
        if (!torchOk) { toast(IS_ANDROID ? 'Torche indisponible sur ce téléphone : rapprochez-vous d\'une lampe' : 'Torche indisponible dans ce navigateur : rapprochez-vous d\'une lampe'); return; }
        await setTorch(!torch); torch = !torch;
        b.setAttribute('aria-pressed', torch); b.lastChild.textContent = torch ? 'Allumée' : 'Torche';
      } catch (err) { toast('La torche n\'a pas répondu'); }
      finally { busy = false; b.disabled = false; }
    }
    else if (a === 'imp') { close(); $('#inImp').click(); }
    else if (a === 'undo') undo();
    else if (a === 'close' || a === 'done') {
      close();
      if (shots) { toast('Recadrage des pages en cours…'); await chain; toast(`${shots} page${shots > 1 ? 's' : ''} prête${shots > 1 ? 's' : ''}`); }
      window.scrollTo(0, 0);
    }
  });
  loop();
}

/* ---------- IndexedDB ---------- */
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('docscan', 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore('docs', { keyPath: 'id' }); s.createIndex('created', 'created'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction('docs', mode); const out = fn(t.objectStore('docs')); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); });
}
const dbPut = (doc) => tx('readwrite', (s) => s.put(doc));
const dbAll = () => tx('readonly', (s) => s.getAll());
const dbDel = (id) => tx('readwrite', (s) => s.delete(id));
const dbGet = (id) => tx('readonly', (s) => s.get(id));

/* ---------- Génération PDF ---------- */
function busyOverlay(title) {
  const o = document.createElement('div'); o.className = 'busyall';
  o.innerHTML = `<div class="card"><b></b><div class="sub" style="color:var(--mut);font-size:13px;margin-top:4px"></div><div class="bar"><i></i></div></div>`;
  o.querySelector('b').textContent = title; document.body.appendChild(o);
  return { set(i, n) { o.querySelector('.sub').textContent = `Page ${i} sur ${n}`; o.querySelector('i').style.width = `${Math.round(i / n * 100)}%`; }, close() { o.remove(); } };
}
function addPage(doc, c, first, jq) {
  const land = c.width > c.height, fw = land ? 297 : 210, fh = land ? 210 : 297;
  if (!first) doc.addPage('a4', land ? 'l' : 'p');
  const s = Math.min(fw / c.width, fh / c.height), w = c.width * s, h = c.height * s;
  doc.addImage(c.toDataURL('image/jpeg', jq), 'JPEG', (fw - w) / 2, (fh - h) / 2, w, h, undefined, 'FAST');
}
const newDoc = (c) => new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: c.width > c.height ? 'l' : 'p', compress: true });
function thumbOf(c) { const s = 160 / Math.max(c.width, c.height), t = mk(c.width * s, c.height * s); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', 0.7); }

async function generate() {
  if (!window.jspdf) { toast('Librairie PDF non chargée. Rechargez la page.'); return; }
  const list = pages.filter((p) => p.sel);
  const base = cleanName(docName), n = list.length, Q = QUALITY[quality], ov = busyOverlay(mode === 'merge' ? 'Création du PDF…' : 'Création des PDF…');
  const out = [];
  try {
    if (mode === 'merge') {
      let doc = null, thumb = '';
      for (let i = 0; i < n; i++) {
        ov.set(i + 1, n); await tick();
        const c = render(list[i], Q.dim);
        if (!doc) { doc = newDoc(c); thumb = thumbOf(c); }
        addPage(doc, c, i === 0, Q.jq);
      }
      out.push({ name: `${base}.pdf`, blob: doc.output('blob'), pages: n, thumb });
    } else {
      for (let i = 0; i < n; i++) {
        ov.set(i + 1, n); await tick();
        const c = render(list[i], Q.dim), doc = newDoc(c); addPage(doc, c, true, Q.jq);
        out.push({ name: `${base}_p${pad(i + 1)}.pdf`, blob: doc.output('blob'), pages: 1, thumb: thumbOf(c) });
      }
    }
  } catch (e) { ov.close(); toast('Erreur pendant la création du PDF'); console.error(e); return; }
  ov.close();
  const group = out.length > 1 ? uid() : null, now = Date.now();
  let saved = 0;
  for (const [k, f] of out.entries()) {
    try { await dbPut({ id: uid(), name: f.name, blob: f.blob, size: f.blob.size, pages: f.pages, thumb: f.thumb, created: now - k, group, groupName: group ? `${base} (${out.length} fichiers)` : null }); saved++; } catch (e) { /* stockage indisponible */ }
  }
  loadHist();
  showResult(out, base, saved === out.length);
}

/* ---------- Feuilles (bottom sheets) ---------- */
function sheet(html) {
  const s = document.createElement('div'); s.className = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  s.addEventListener('click', (e) => { if (e.target === s) s.remove(); });
  document.body.appendChild(s);
  return s;
}
function openGen() {
  if (!pages.length) return;
  if (pages.some((p) => p.busy)) { toast('Traitement en cours, patientez une seconde'); return; }
  const n = pages.filter((p) => p.sel).length;
  if (!n) { toast('Aucune page sélectionnée : cochez au moins une page'); return; }
  const s = sheet(`
    <h3>Générer le PDF</h3>
    <p class="sub">${n} page${n > 1 ? 's' : ''}</p>
    <label class="qlabel" for="gname">Nom du fichier</label>
    <div class="inrow gname"><input id="gname" autocomplete="off" spellcheck="false" value="${esc(docName)}"><span>.pdf</span></div>
    <button class="opt" role="radio" data-m="merge" aria-checked="${mode === 'merge'}"><span class="oi">${ic('merge')}</span><span><b>Tout fusionner en 1 PDF</b><small>Un seul document de ${n} page${n > 1 ? 's' : ''}</small></span><span class="rd"></span></button>
    <button class="opt" role="radio" data-m="split" aria-checked="${mode === 'split'}"><span class="oi">${ic('split')}</span><span><b>Un PDF par page</b><small>${n} fichier${n > 1 ? 's' : ''} séparé${n > 1 ? 's' : ''}, à partager ou en archive .zip</small></span><span class="rd"></span></button>
    <div class="qlabel">Qualité du PDF</div>
    <div class="seg" role="radiogroup" aria-label="Qualité du PDF">${Object.entries(QUALITY).map(([k, v]) => `<button class="sg" role="radio" data-q="${k}" aria-checked="${quality === k}">${v.label}</button>`).join('')}</div>
    <p class="qhint" id="qhint">${esc(QUALITY[quality].hint)}</p>
    <div class="row2"><button class="btn btn-s" data-a="cancel">Annuler</button><button class="btn btn-p" data-a="go">${ic('file')}Générer</button></div>`);
  s.addEventListener('click', (e) => {
    const sg = e.target.closest('.sg');
    if (sg) { setQuality(sg.dataset.q); s.querySelectorAll('.sg').forEach((x) => x.setAttribute('aria-checked', x === sg)); s.querySelector('#qhint').textContent = QUALITY[quality].hint; return; }
    const o = e.target.closest('.opt');
    if (o) { mode = o.dataset.m; s.querySelectorAll('.opt').forEach((x) => x.setAttribute('aria-checked', x === o)); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'cancel') s.remove();
    if (a === 'go') { docName = cleanName(s.querySelector('#gname').value); s.remove(); generate(); }
  });
}
function showResult(files, base, saved) {
  const multi = files.length > 1, total = files.reduce((a, f) => a + f.blob.size, 0);
  const s = sheet(`
    <p class="okline">${ic('check')}${multi ? `${files.length} PDF créés` : 'PDF créé'}</p>
    <p class="sub">${fmtSize(total)} · ${saved ? 'enregistré dans l\'Historique' : 'non enregistré (stockage indisponible)'}</p>
    <div class="flist">${files.map((f, i) => `<div class="fitem"><span style="color:var(--v)">${ic('file')}</span><span><span class="nm">${esc(f.name)}</span><br><span class="sz">${fmtSize(f.blob.size)}</span></span><button class="ib" data-a="one" data-i="${i}" aria-label="Partager ${esc(f.name)}">${ic('share')}</button></div>`).join('')}</div>
    <button class="btn btn-p full" data-a="all">${ic('share')}${multi ? 'Partager les ' + files.length + ' PDF' : 'Partager'}</button>
    <div class="row2">
      ${multi ? `<button class="btn btn-s" data-a="zip">${ic('zip')}Télécharger .zip</button>` : `<button class="btn btn-s" data-a="dl">${ic('dl')}Télécharger</button>`}
      <button class="btn btn-s" data-a="new">Nouveau scan</button>
    </div>`);
  s.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'one') share([files[+b.dataset.i]]);
    else if (a === 'all') share(files);
    else if (a === 'dl') download(files[0].blob, files[0].name);
    else if (a === 'zip') download(await zipOf(files), `${base}.zip`);
    else if (a === 'new') { pages = []; renderPages(); docName = stamp(); s.remove(); window.scrollTo(0, 0); }
  });
}

/* ---------- Historique ---------- */
let hist = [];
async function loadHist() {
  try { hist = (await dbAll()).sort((a, b) => b.created - a.created); }
  catch (e) { hist = []; $('#hInfo').textContent = 'Stockage local indisponible dans ce navigateur'; }
  $('#cHist').hidden = !hist.length; $('#cHist').textContent = hist.length;
  renderHist();
  try { if (navigator.storage?.estimate) { const { usage } = await navigator.storage.estimate(); $('#hQuota').textContent = `${fmtSize(usage || 0)} utilisés`; } } catch (e) {}
}
function renderHist() {
  const box = $('#hlist');
  if (!hist.length) {
    box.innerHTML = `<div class="card empty"><h2>Historique vide</h2><p>Chaque PDF généré est enregistré ici automatiquement, consultable même sans connexion.</p></div>`;
    return;
  }
  box.innerHTML = hist.map((d) => `
    <article class="card hitem" data-id="${esc(d.id)}">
      <div class="hthumb" style="background-image:url('${d.thumb && d.thumb.startsWith('data:image/') ? d.thumb : ''}')"></div>
      <div>
        <div class="hname">${esc(d.name)}</div>
        <div class="hsub"><span>${d.pages} page${d.pages > 1 ? 's' : ''}</span><span>·</span><span>${fmtSize(d.size)}</span><span>·</span><span>${fmtDate(d.created)}</span>${d.group ? '<span class="badge">Lot séparé</span>' : ''}</div>
        <div class="hact">
          <button class="btn btn-s" data-a="open">${ic('eye')}Ouvrir</button>
          <button class="btn btn-t" data-a="share">${ic('share')}Partager</button>
          <button class="btn btn-d" data-a="del" aria-label="Supprimer">${ic('trash')}</button>
        </div>
      </div>
    </article>`).join('');
}
$('#hlist').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = b.closest('[data-id]').dataset.id, d = hist.find((x) => x.id === id); if (!d) return;
  const a = b.dataset.a;
  if (a === 'open') { if (dlCap) download(d.blob, d.name); else openPdf(d.blob, d.name); }
  else if (a === 'share') share([{ blob: d.blob, name: d.name }]);
  else if (a === 'del') {
    if (!b.classList.contains('armed')) { b.classList.add('armed'); b.innerHTML = `${ic('trash')}Confirmer`; setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.innerHTML = ic('trash'); } }, 3500); return; }
    try { await dbDel(id); toast('Document supprimé'); } catch (err) { toast('Suppression impossible'); }
    loadHist();
  }
});

/* ---------- Navigation & initialisation ---------- */
function setTab(t) {
  viewTab = t;
  $('#tScan').setAttribute('aria-selected', t === 'scan'); $('#tHist').setAttribute('aria-selected', t === 'hist');
  $('#vScan').hidden = t !== 'scan'; $('#vHist').hidden = t !== 'hist'; $('#dock').hidden = t !== 'scan';
  if (t === 'hist') loadHist();
  window.scrollTo(0, 0);
}
$('#tScan').onclick = () => setTab('scan');
$('#tHist').onclick = () => setTab('hist');
$('#bCam').onclick = () => openCamera();
$('#bScan').onclick = () => openCamera();
$('#bImp2').onclick = () => $('#inImp').click();
$('#bImp').onclick = () => $('#inImp').click();
$('#bGen').onclick = openGen;
$('#inCam').onchange = (e) => { addFiles(e.target.files); e.target.value = ''; };
$('#inImp').onchange = (e) => { addFiles(e.target.files); e.target.value = ''; };
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer?.files?.length) { setTab('scan'); addFiles(e.dataTransfer.files); } });
window.addEventListener('beforeunload', (e) => { if (pages.length) { e.preventDefault(); e.returnValue = ''; } });
const net = () => { $('#net').textContent = navigator.onLine ? 'En ligne' : 'Hors ligne'; };
window.addEventListener('online', net); window.addEventListener('offline', net); net();

renderPages();
loadHist();
if (IS_ANDROID && !canShareFiles([new File(['x'], 'test.pdf', { type: 'application/pdf' })])) {
  const b = $('#chromeBar'); b.hidden = false; b.querySelector('a').href = CHROME_URL;
}
try { navigator.storage?.persist?.(); } catch (e) {}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
window.__docscan = { pages: () => pages, addFiles, addCanvas, detectQuad, render, QUALITY, setQuality, openCamera };
}
