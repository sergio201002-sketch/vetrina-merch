'use strict';
/* ════════════════════════════════════════════════════════════
   COSTRUZIONE DEL BOX ("cantiere"): il box in un ambiente vero (pavimento e pareti intonacate, finestra), sospeso su uno
   zoccolo scuro col pavimento tagliato (massetto, isolante, soletta) e i muri in laterizio intonacati. Poi come in
   cantiere: la colla stesa con la spatola dentata (righe in rilievo, il cordolo davanti alla lama), il pavimento posato
   piastrella per piastrella dal fondo, colla e piastrelle su ogni parete da sotto, lo stucco nelle fughe.
   Stessi pezzi, tagli e grafiche del box in 3D (boxSurfacePosa / posaPieceList), foto originali; la finitura decide la
   superficie: Naturale / Matt opaca, Silktech satinata, Lappato semilucida, Lux / lucido vetrificata (riflessi),
   strutturate (R11, Bocciardato, Tecnica…) in rilievo. Luce naturale, da ufficio o calda; pavimento e pareti a scelta.
   Un 3D tutto suo (three.js), sopra a tutto: si apre dall'editor del box e dal tour del negozio.
   Misure in cm: x verso destra lungo la parete di fondo, y in alto, z verso il davanti; la parete di fondo sta a z = 0.
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
#cantiere { position: fixed; inset: 0; z-index: 1200; background: var(--cn-bg, #e7e4de); user-select: none; -webkit-user-select: none; transition: background .6s; }
#cantiere canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
#cantiere canvas:active { cursor: grabbing; }
.cn-top { position: absolute; left: 16px; right: 16px; top: 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; pointer-events: none; }
.cn-title b { display: block; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; color: var(--cn-ink, #1c1c1e); }
.cn-title span { display: block; font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--cn-ink, #1c1c1e); opacity: .6; margin-top: 3px; }
.cn-btns { display: flex; gap: 6px; pointer-events: auto; flex-wrap: wrap; justify-content: flex-end; }
.cn-btns button { border: none; height: 38px; min-width: 38px; padding: 0 13px; border-radius: 19px; background: rgba(20,21,24,.82); color: #fff; font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.cn-btns button:hover { background: #000; }
.cn-btns button.on { background: var(--red, #c0102a); }
.cn-opts { position: absolute; left: 16px; top: 62px; display: grid; gap: 6px; pointer-events: auto; }
.cn-opts[hidden] { display: none; }
.cn-row { display: flex; align-items: center; gap: 4px; background: rgba(20,21,24,.78); border-radius: 18px; padding: 3px 3px 3px 12px; color: #fff; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.cn-row > span { font-size: 9.5px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; opacity: .6; min-width: 66px; }
.cn-row button { border: none; background: transparent; color: #fff; font-size: 11px; font-weight: 700; padding: 6px 10px; border-radius: 14px; cursor: pointer; white-space: nowrap; }
.cn-row button:hover { background: rgba(255,255,255,.12); }
.cn-row button.on { background: #fff; color: #111; }
.cn-step { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); width: min(560px, calc(100% - 32px)); background: rgba(20,21,24,.82); color: #fff; border-radius: 18px; padding: 12px 16px 13px;
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); box-shadow: 0 10px 30px rgba(0,0,0,.25); }
.cn-step small { display: block; font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; opacity: .6; }
.cn-step b { display: block; font-size: 16px; margin: 3px 0 9px; }
.cn-bar { height: 4px; border-radius: 2px; background: rgba(255,255,255,.18); overflow: hidden; }
.cn-bar i { display: block; height: 100%; width: 0; background: #fff; border-radius: 2px; }
.cn-tags { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.cn-tag { position: absolute; left: 0; top: 0; display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; color: var(--cn-ink, #2a2926); white-space: nowrap; transition: opacity .4s; text-shadow: 0 0 6px var(--cn-bg, #e7e4de); }
.cn-tag::before { content: ''; width: 26px; height: 1.5px; background: currentColor; opacity: .55; }
.cn-tag.l { flex-direction: row-reverse; }
.cn-tag.l em { display: none; }
.cn-tag em { font-style: normal; font-weight: 600; opacity: .7; }
.cn-load { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: var(--cn-ink, #55524b); }
@media (max-width: 720px) {
  .cn-top { left: 10px; right: 10px; top: 10px; flex-wrap: wrap; }
  .cn-btns button { height: 34px; min-width: 34px; padding: 0 10px; font-size: 10px; }
  .cn-btns .lb { display: none; }
  .cn-opts { left: 10px; right: 10px; top: 96px; }
  .cn-row > span { min-width: 0; }
  .cn-row button { padding: 6px 8px; font-size: 10.5px; }
  .cn-step { bottom: 10px; width: calc(100% - 20px); padding: 10px 12px 11px; }
  .cn-step b { font-size: 14px; }
  .cn-tag { font-size: 10px; }
  .cn-tag em { display: none; }
  .cn-tag::before { width: 14px; }
}
</style>`);

const CT = { on: false, texs: [] };
const CT_GLUE = 0.62, CT_TILE = 0.9, CT_STRIP = 40;     // colla (fino alla cima delle righe), spessore della piastrella, larghezza della spatola (cm)
const CT_PLINTH = 12;                                    // zoccolo scuro sotto il box: sembra sospeso
const CT_LAYERS = [['Massetto', 6, 'sabbia e cemento'], ['Isolante', 4, 'polistirene'], ['Soletta', 12, 'calcestruzzo']];   // dall'alto
const CT_SLAB = CT_LAYERS.reduce((a, l) => a + l[1], 0);
/* luci: naturale dalla finestra, da ufficio (pannelli freddi dall'alto), calda (faretti di sera) */
const CT_LIGHTS = {
  nat: { name: 'Naturale', bg: '#e8e5df', ink: '#1c1c1e', exp: 0.9, glass: '#f3f7ff' },
  uff: { name: 'Ufficio', bg: '#e3e6e9', ink: '#1c1c1e', exp: 0.85, glass: '#d9e3ee' },
  cal: { name: 'Calda', bg: '#2a2420', ink: '#f2ebe3', exp: 1.0, glass: '#1f2a3b' },
};
const CT_FLOORS = { res: 'Resina', rov: 'Rovere', cem: 'Cemento' };
const CT_WALLS = { bia: ['Bianche', '#eeece7'], cal: ['Calde', '#e3d7c4'], scu: ['Scure', '#4b4b4f'] };

/* ── texture disegnate (sezioni, intonaci, pavimenti) e il loro rilievo ── */
function ctCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function ctNoise(x, w, h, amt) {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  x.putImageData(d, 0, 0);
}
function ctDots(x, w, h, n, rmin, rmax, cols) {
  for (let k = 0; k < n; k++) { x.fillStyle = cols[k % cols.length]; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, rmin + Math.random() * (rmax - rmin), rmin + Math.random() * (rmax - rmin) * 0.8, Math.random() * 3, 0, 7); x.fill(); }
}
/* macchie morbide (intonaci, resina, cemento) */
function ctClouds(x, w, h, n, rmin, rmax, cols, alpha) {
  x.globalAlpha = alpha;
  for (let k = 0; k < n; k++) {
    const cx = Math.random() * w, cy = Math.random() * h, r = rmin + Math.random() * (rmax - rmin), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, cols[k % cols.length]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { x.save(); x.translate(dx, dy); x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.restore(); }   // ripetibile senza giunte
  }
  x.globalAlpha = 1;
}
/* sezione del pavimento: 100 cm di lunghezza × gli strati (massetto, isolante, soletta), 5,12 px per cm */
function ctSectionCanvas() {
  const K = 5.12, W = 512, H = Math.round(CT_SLAB * K);
  return ctCanvas(W, H, (x) => {
    let y = 0;
    CT_LAYERS.forEach(([n, t]) => {
      const h = Math.round(t * K), y0 = y;
      x.save(); x.beginPath(); x.rect(0, y0, W, h); x.clip();
      if (n === 'Massetto') { x.fillStyle = '#b3ada1'; x.fillRect(0, y0, W, h); ctDots(x, W, H, 900, 0.4, 1.3, ['#8f897d', '#cfc9bd', '#9d978b', '#c2bcb0']); }
      else if (n === 'Isolante') { x.fillStyle = '#eeede8'; x.fillRect(0, y0, W, h); x.strokeStyle = 'rgba(150,148,140,.35)'; x.lineWidth = 0.8;
        for (let k = 0; k < 260; k++) { x.beginPath(); x.arc(Math.random() * W, y0 + Math.random() * h, 1.5 + Math.random() * 2.2, 0, 7); x.stroke(); } }
      else { x.fillStyle = '#8d8a84'; x.fillRect(0, y0, W, h); ctDots(x, W, H, 520, 1.2, 4.5, ['#6f6c66', '#a7a39b', '#7e7b74', '#b9b4aa', '#5f5c57']); }
      x.restore();
      x.fillStyle = 'rgba(40,38,34,.35)'; x.fillRect(0, y0 + h - 1, W, 1);
      y += h;
    });
    ctNoise(x, W, H, 16);
  });
}
/* massetto visto da sopra (frattazzato): 100 × 100 cm */
function ctScreedCanvas() {
  return ctCanvas(512, 512, (x, W, H) => {
    x.fillStyle = '#b9b3a7'; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, 30, 30, 120, ['#a59e91', '#cbc5b8'], 0.14);
    ctDots(x, W, H, 2600, 0.3, 1.1, ['#958f83', '#d0cabe', '#a8a296']);
    ctNoise(x, W, H, 18);
  });
}
/* intonaco: grezzo (dove va la colla) o finito del colore delle pareti, 100 × 100 cm */
function ctPlasterCanvas(col, rough) {
  return ctCanvas(512, 512, (x, W, H) => {
    x.fillStyle = col; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, rough ? 90 : 60, 8, rough ? 30 : 50, ['rgba(0,0,0,.3)', 'rgba(255,255,255,.5)'], rough ? 0.05 : 0.025);
    ctDots(x, W, H, rough ? 5000 : 2500, 0.3, rough ? 1.2 : 0.8, rough ? ['rgba(0,0,0,.12)', 'rgba(255,255,255,.18)'] : ['rgba(0,0,0,.05)', 'rgba(255,255,255,.08)']);
    ctNoise(x, W, H, rough ? 22 : 8);
  });
}
/* muro tagliato: intonaco ai due lati e laterizio forato in mezzo (spessore 10 cm); lungo il muro 50 cm, fughe ogni 25 */
function ctBrickCanvas(alongV) {
  const L = 256, T = 52;                                  // 5,12 px per cm
  const c = ctCanvas(L, T, (x) => {
    x.fillStyle = '#d6d1c7'; x.fillRect(0, 0, L, T);
    x.fillStyle = '#b75b3c'; x.fillRect(0, 8, L, T - 16);
    x.fillStyle = '#5e2618';
    for (let b = 0; b < 2; b++) for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) x.fillRect(b * 128 + 8 + k * 23, 11 + r * 11.5, 17, 7);
    x.fillStyle = '#cfc6b6'; x.fillRect(126, 8, 4, T - 16); x.fillRect(0, 8, 2, T - 16); x.fillRect(254, 8, 2, T - 16);
    ctNoise(x, L, T, 18);
  });
  if (!alongV) return c;
  return ctCanvas(T, L, (x) => { x.translate(T, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); });   // girata: il muro lungo v
}
/* pavimenti della stanza */
function ctFloorCanvas(k) {
  if (k === 'rov') return ctCanvas(1024, 1024, (x, W, H) => {   // parquet di rovere: 240 × 240 cm, doghe da 20 cm
    const px = W / 240, pw = 20 * px;
    for (let c = 0; c < 12; c++) {
      let y = -Math.random() * 160 * px;
      while (y < H) {
        const len = (150 + Math.random() * 90) * px, j = Math.random() * 16 - 8, base = [182 + j, 148 + j * 0.85, 108 + j * 0.7];
        x.fillStyle = `rgb(${base.map(Math.round).join(',')})`; x.fillRect(c * pw, y, pw, len);
        for (let g = 0; g < 26; g++) {   // venature
          const gx = c * pw + Math.random() * pw, ph = Math.random() * 6, a = 0.03 + Math.random() * 0.06;
          x.strokeStyle = `rgba(${Math.random() < 0.5 ? '90,58,30' : '235,205,160'},${a})`; x.lineWidth = 0.6 + Math.random() * 1.6; x.beginPath();
          for (let t = 0; t <= len; t += 8) x.lineTo(gx + Math.sin(t / (30 + g * 3) + ph) * 2.2, y + t);
          x.stroke();
        }
        if (Math.random() < 0.08) { x.fillStyle = 'rgba(80,50,25,.25)'; x.beginPath(); x.ellipse(c * pw + Math.random() * pw, y + Math.random() * len, 3, 6, 0, 0, 7); x.fill(); }
        x.fillStyle = 'rgba(40,24,10,.55)'; x.fillRect(c * pw, y, pw, 1.5);
        y += len;
      }
      x.fillStyle = 'rgba(40,24,10,.55)'; x.fillRect(c * pw, 0, 1.5, H);
    }
    ctNoise(x, W, H, 10);
  });
  if (k === 'cem') return ctCanvas(512, 512, (x, W, H) => {     // microcemento: 200 × 200 cm
    x.fillStyle = '#aeaba4'; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, 70, 15, 90, ['#9a9791', '#c4c1ba', '#a5a29b'], 0.18);
    x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 9;
    for (let k = 0; k < 30; k++) { x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 40 + Math.random() * 90, Math.random() * 6, Math.random() * 6 + 1); x.stroke(); }
    ctNoise(x, W, H, 14);
  });
  return ctCanvas(512, 512, (x, W, H) => {                      // resina chiara: 300 × 300 cm
    x.fillStyle = '#d3d0ca'; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, 26, 60, 180, ['#c6c3bc', '#dedbd5'], 0.12);
    ctNoise(x, W, H, 6);
  });
}
/* rilievo da un disegno (chiaro = in alto): mappa delle normali (tangente, y in su come nella texture) */
function ctNormalCanvas(src, strength, max = 1024) {
  const k = Math.min(1, max / Math.max(src.width, src.height)), w = Math.max(2, Math.round(src.width * k)), h = Math.max(2, Math.round(src.height * k));
  const tmp = ctCanvas(w, h, x => x.drawImage(src, 0, 0, w, h)), d = tmp.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  tmp.width = tmp.height = 0;
  const at = (x, y) => L[((y + h) % h) * w + ((x + w) % w)];
  return ctCanvas(w, h, (x) => {
    const o = x.createImageData(w, h), a = o.data;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const dx = (at(xx + 1, y) - at(xx - 1, y)) * strength, dy = (at(xx, y + 1) - at(xx, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + xx) * 4;
      a[i] = (-dx / l * 0.5 + 0.5) * 255; a[i + 1] = (dy / l * 0.5 + 0.5) * 255; a[i + 2] = (1 / l * 0.5 + 0.5) * 255; a[i + 3] = 255;
    }
    x.putImageData(o, 0, 0);
  });
}
/* spatola dentata: lama con i denti sul bordo (alfa) */
function ctTeethCanvas() {
  return ctCanvas(256, 96, (x, W, H) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#000'; const n = 30, s = W / n;
    for (let k = 0; k < n; k++) x.fillRect(k * s + s * 0.5, H - 8, s * 0.5, 8);   // denti quadri
  });
}
function ctShadowCanvas() {
  return ctCanvas(256, 256, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(20,18,15,.55)'); g.addColorStop(0.6, 'rgba(20,18,15,.18)'); g.addColorStop(1, 'rgba(20,18,15,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
}
/* texture da un disegno: i pixel si copiano subito (il browser può svuotare le tele che non sono nella pagina) */
function ctTex(cv, rep, linear) {
  const T3 = window.THREE, w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) d.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);   // righe dal basso: v = 0 sotto
  const tx = new T3.DataTexture(d, w, h, T3.RGBAFormat);
  Object.assign(tx, { magFilter: T3.LinearFilter, minFilter: T3.LinearMipmapLinearFilter, generateMipmaps: true, encoding: linear ? T3.LinearEncoding : T3.sRGBEncoding, anisotropy: CT.aniso || 1, needsUpdate: true });
  if (rep) tx.wrapS = tx.wrapT = T3.RepeatWrapping;
  cv.width = cv.height = 0; CT.texs.push(tx);
  return tx;
}
/* colore e rilievo dallo stesso disegno */
function ctPair(cv, strength) { const n = ctTex(ctNormalCanvas(cv, strength), true, true); return { map: ctTex(cv, true), normalMap: n }; }

/* la finitura del prodotto decide la superficie: r ruvidità, cc vetrificato, n rilievo, env riflessi */
function ctFinish(s) {
  const f = String((s && s.f && s.f[0]) || '').toLowerCase();
  if (/lux|lucid|levigat|polish|gloss|brillant/.test(f)) return { r: 0.07, cc: 1, n: 0, env: 1.3, name: 'lucido' };
  if (/lappat/.test(f)) return { r: 0.2, cc: 0.4, n: 0.15, env: 1.05, name: 'lappato' };
  if (/struttur|bocciard|tecnica|grip|r11|r12/.test(f)) return { r: 0.85, cc: 0, n: 1.6, env: 0.45, name: 'strutturato' };
  if (/silk/.test(f)) return { r: 0.52, cc: 0, n: 0.5, env: 0.7, name: 'satinato' };
  return { r: 0.74, cc: 0, n: 0.7, env: 0.55, name: 'opaco' };
}

/* ── apertura ── */
async function cantiere(cid) {
  const c = comps[cid];
  if (!c || !DISP[c.disp] || DISP[c.disp].mode !== 'box') return;
  if (![0, 1, 2, 3].some(i => boxHas(c, i))) { toast('Scegli prima i materiali del box'); return; }
  ctClose();
  if (CT.cid !== cid) CT.lost = 0;
  CT.cid = cid;
  const amb = CT.amb = Object.assign({ l: 'nat', f: 'res', w: 'bia' }, ui.ctAmb || {});
  const host = document.fullscreenElement || document.body;   // nel tour a schermo intero: dentro lo schermo intero
  const seg = (k, lab, opts) => `<div class="cn-row" data-k="${k}"><span>${lab}</span>${Object.entries(opts).map(([v, n]) => `<button data-v="${v}" class="${amb[k] === v ? 'on' : ''}">${Array.isArray(n) ? n[0] : n.name || n}</button>`).join('')}</div>`;
  host.insertAdjacentHTML('beforeend', `<div id="cantiere"><div class="cn-load">Preparo il cantiere…</div>
    <div class="cn-tags"></div>
    <div class="cn-top"><div class="cn-title"><b>${esc(c.name)}</b><span>Costruzione del box · ${boxOf(c).L} × ${boxOf(c).P} cm</span></div>
      <div class="cn-btns"><button data-a="amb" title="Luce, pavimento e pareti"><span class="lb">Ambiente</span> ☀</button><button data-a="play" title="Pausa / continua"></button><button data-a="fast" title="Più veloce">2×</button>
        <button data-a="again" title="Da capo"><svg class="ic"><use href="#i-undo"/></svg><span class="lb">Da capo</span></button><button data-a="end" title="Vai alla fine"><span class="lb">Finito</span> ⏭</button>
        <button data-a="x" title="Chiudi (Esc)">✕</button></div></div>
    <div class="cn-opts" ${window.innerWidth < 720 ? 'hidden' : ''}>${seg('l', 'Luce', CT_LIGHTS)}${seg('f', 'Pavimento', CT_FLOORS)}${seg('w', 'Pareti', CT_WALLS)}</div>
    <div class="cn-step"><small></small><b></b><div class="cn-bar"><i></i></div></div></div>`);
  const el = document.getElementById('cantiere');
  el.querySelectorAll('.cn-btns button').forEach(b => b.onclick = ev => { ev.stopPropagation(); ctButton(b.dataset.a); });
  el.querySelectorAll('.cn-row button').forEach(b => b.onclick = ev => { ev.stopPropagation(); ctAmbSet(b.parentElement.dataset.k, b.dataset.v); });
  ctAmbCss();
  try { await loadThree(); } catch (e) { toast('Il 3D non è disponibile (three.js non raggiungibile)'); ctClose(); return; }
  if (!document.getElementById('cantiere')) return;
  try { await ctBuild(c, el); } catch (e) { console.error(e); toast('Non riesco a costruire il box: ' + e.message); ctClose(); return; }
  if (!document.getElementById('cantiere')) return;
  el.querySelector('.cn-load').remove();
  ctRestart();
}
function ctClose() {
  const el = document.getElementById('cantiere');
  cancelAnimationFrame(CT.raf); CT.raf = 0; CT.on = false;
  if (CT.ro) { CT.ro.disconnect(); CT.ro = null; }
  if (CT.scene) CT.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
  (CT.texs || []).forEach(t => t.dispose());
  Object.values(CT.envs || {}).forEach(t => t.dispose());
  // il motore 3D resta (CT.rdr0) per la prossima volta: crearne e distruggerne tanti fa bloccare il 3D al browser
  if (CT.rdr) { CT.rdr.renderLists.dispose(); CT.rdr.shadowMap.needsUpdate = true; }
  Object.assign(CT, { scene: null, rdr: null, texs: [], envs: {}, roomTex: null, tl: null, tags: null, camNow: null, camTo: null, capNow: null, lightG: null });
  if (el) el.remove();
}
function ctButton(a) {
  if (a === 'x') return ctClose();
  if (a === 'amb') { const o = document.querySelector('#cantiere .cn-opts'); if (o) o.hidden = !o.hidden; return; }
  if (a === 'play') { if (CT.t >= CT.T) { ctRestart(); return; } CT.pause = !CT.pause; }
  if (a === 'fast') CT.speed = CT.speed > 1 ? 1 : 2;
  if (a === 'again') ctRestart();
  if (a === 'end') { CT.t = CT.T; CT.pause = false; }
  ctButtons();
}
function ctButtons() {
  const el = document.getElementById('cantiere'); if (!el) return;
  const p = el.querySelector('[data-a="play"]'), f = el.querySelector('[data-a="fast"]');
  p.innerHTML = CT.t >= CT.T ? '▶ <span class="lb">Rivedi</span>' : CT.pause ? '▶' : '❚❚';
  f.classList.toggle('on', CT.speed > 1);
}
function ctRestart() {
  Object.assign(CT, { t: 0, pause: false, manual: false, capNow: null, camNow: null, camTo: null, done: false, last: performance.now() });
  ctButtons(); if (!CT.raf) CT.raf = requestAnimationFrame(ctLoop);
}
/* luce, pavimento e pareti: si cambiano mentre gira (e restano per la prossima volta) */
function ctAmbSet(k, v) {
  CT.amb[k] = v; ui.ctAmb = Object.assign({}, CT.amb); saveUI();
  document.querySelectorAll(`#cantiere .cn-row[data-k="${k}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
  ctAmbCss();
  if (!CT.scene) return;
  if (k === 'l') ctLights();
  else { ctRoomMats(); ctLights(); }                      // pareti e pavimento cambiano anche i riflessi
}
function ctAmbCss() {
  const el = document.getElementById('cantiere'); if (!el) return;
  const L = CT_LIGHTS[CT.amb.l]; el.style.setProperty('--cn-bg', L.bg); el.style.setProperty('--cn-ink', L.ink);
}
window.addEventListener('keydown', e => {
  if (!document.getElementById('cantiere')) return;
  if (e.key === 'Escape') { ctClose(); e.preventDefault(); e.stopImmediatePropagation(); }
  else if (e.key === ' ') { ctButton('play'); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

/* ── il box nella stanza: zoccolo, pavimento tagliato, muri, superfici da posare ── */
async function ctBuild(c, el) {
  const T3 = window.THREE, b = boxOf(c), { L, P, H, P2, P3 } = b, t = BOX_T, has = i => boxHas(c, i);
  const wl = has(2), wr = has(3), x0 = wl ? -t : 0, x1 = L + (wr ? t : 0), zf = Math.max(P, wl ? P2 : 0, wr ? P3 : 0);
  const yb = has(1) ? CT_GLUE + CT_TILE : 0, WH = H + BOX_BAND + yb;   // le pareti si posano sopra il pavimento finito
  const fresh = !CT.rdr0;
  const rdr = CT.rdr = CT.rdr0 || (CT.rdr0 = new T3.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }));
  rdr.setPixelRatio(Math.min(2, Math.max(window.devicePixelRatio || 1, LOWMEM ? 1 : 1.5)));   // più nitido anche sugli schermi normali
  rdr.outputEncoding = T3.sRGBEncoding; rdr.toneMapping = T3.ACESFilmicToneMapping;
  rdr.shadowMap.enabled = true; rdr.shadowMap.type = T3.PCFSoftShadowMap;
  rdr.shadowMap.autoUpdate = false;                      // le ombre (muri, zoccolo, stanza) si rifanno solo quando cambia la luce: tutto più fluido
  el.insertBefore(rdr.domElement, el.firstChild);
  // la scheda grafica a volte si ferma (troppa memoria): un motore nuovo e si riapre da sola, una volta o due
  if (fresh) rdr.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault(); if (CT.rdr0 === rdr) CT.rdr0 = null;
    const cid = CT.cid, t = CT.t;
    if (!document.getElementById('cantiere') || CT.rdr !== rdr) return;
    CT.rdr = null; CT.on = false;
    if ((CT.lost = (CT.lost || 0) + 1) > 2) { toast('Il 3D si è fermato: chiudi e riapri la costruzione'); return; }
    setTimeout(async () => { if (!document.getElementById('cantiere')) return; await cantiere(cid); if (CT.on) CT.t = Math.min(t, CT.T); }, 400);
  });
  const scene = CT.scene = new T3.Scene(); CT.texs = []; CT.envs = {};
  CT.aniso = rdr.capabilities.getMaxAnisotropy();
  // materiali del cantiere: la luce diffusa della stanza (riflessi) conta meno, se no la luce del sole li appiattisce nel bianco
  const std = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: 0.92, metalness: 0, side: T3.DoubleSide, envMapIntensity: 0.45 }, o));
  const nv = s => new T3.Vector2(s, s);
  const M = {
    sect: std(Object.assign(ctPair(ctSectionCanvas(), 3), { normalScale: nv(0.8) })), screed: std(Object.assign(ctPair(ctScreedCanvas(), 2.5), { normalScale: nv(0.7) })),
    rough: std(Object.assign(ctPair(ctPlasterCanvas('#cdc7bb', true), 3.5), { normalScale: nv(1) })),
    brickU: std(Object.assign(ctPair(ctBrickCanvas(false), 3), { normalScale: nv(1) })), brickV: std(Object.assign(ctPair(ctBrickCanvas(true), 3), { normalScale: nv(1) })),
    plinth: std({ color: new T3.Color('#1b1b1d'), roughness: 0.6 }),
  };
  M.outer = std({ roughness: 0.9 });                     // fuori dal box: intonaco del colore delle pareti (ctRoomMats)
  CT.M = M;
  const V = (x, y, z) => new T3.Vector3(x, y, z);
  /* un rettangolo: angolo o, lati u (w cm) e v (h cm); la texture si ripete ogni su × sv cm */
  const quad = (o, u, v, w, h, mat, su = w, sv = h, shadow = true) => {
    const g = new T3.BufferGeometry(), p = [o, o.clone().addScaledVector(u, w), o.clone().addScaledVector(v, h), o.clone().addScaledVector(u, w).addScaledVector(v, h)];
    g.setAttribute('position', new T3.Float32BufferAttribute(p.flatMap(q => [q.x, q.y, q.z]), 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute([0, 0, w / su, 0, 0, h / sv, w / su, h / sv], 2));
    g.setIndex([0, 1, 2, 2, 1, 3]); g.computeVertexNormals();
    const m = new T3.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
  };
  CT.quad = quad;
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nX = V(-1, 0, 0), nZ = V(0, 0, -1);
  // pavimento tagliato: sopra il massetto (si vede finché non c'è il pavimento), ai lati gli strati
  const zb = -t, D = zf - zb, Wd = x1 - x0;
  quad(V(x0, 0, zb), X, Z, Wd, D, M.screed, 100, 100);
  quad(V(x0, -CT_SLAB, zf), X, Y, Wd, CT_SLAB, M.sect, 100, CT_SLAB);            // davanti
  quad(V(x0, -CT_SLAB, zb), X, Y, Wd, CT_SLAB, M.sect, 100, CT_SLAB);            // dietro
  quad(V(x0, -CT_SLAB, zb), Z, Y, D, CT_SLAB, M.sect, 100, CT_SLAB);             // a sinistra
  quad(V(x1, -CT_SLAB, zb), Z, Y, D, CT_SLAB, M.sect, 100, CT_SLAB);             // a destra
  quad(V(x0, -CT_SLAB, zb), X, Z, Wd, D, M.plinth, Wd, D);
  // zoccolo scuro rientrato: il box sembra sospeso sopra il pavimento della stanza
  const pi = 9, fy = -CT_SLAB - CT_PLINTH;
  const pl = new T3.Mesh(new T3.BoxGeometry(Wd - 2 * pi, CT_PLINTH, D - 2 * pi), M.plinth); pl.position.set((x0 + x1) / 2, fy + CT_PLINTH / 2, (zb + zf) / 2); pl.castShadow = pl.receiveShadow = true; scene.add(pl);
  // muri in laterizio intonacati: dentro intonaco grezzo (dove va la colla), fuori finito, sopra e in testa il taglio
  const wall = (o, u, len, n) => {                        // o = angolo in basso sul filo interno, u lungo il muro, n verso l'interno del box
    const back = o.clone().addScaledVector(n, -t);
    quad(o, u, Y, len, WH, M.rough, 100, 100);
    quad(back, u, Y, len, WH, M.outer, 100, 100);
    quad(back.clone().setY(WH), u, n, len, t, M.brickU, 50, t);
    quad(back, n, Y, t, WH, M.brickV, t, 50);
    quad(back.clone().addScaledVector(u, len), n, Y, t, WH, M.brickV, t, 50);
  };
  wall(V(x0, 0, 0), X, x1 - x0, Z);
  if (wl) wall(V(0, 0, P2), nZ, P2, X);
  if (wr) wall(V(L, 0, 0), Z, P3, nX);
  // la stanza: pavimento, parete dietro e parete a sinistra con la finestra, battiscopa
  const R = Math.hypot(Wd, WH + CT_SLAB + CT_PLINTH, D) / 2, ctr = V((x0 + x1) / 2, (WH - CT_SLAB) / 2, (zb + zf) / 2);
  CT.ctr = ctr; CT.R = R; CT.geo = { x0, x1, zb, zf, yb, WH, L, P, H, fy };
  ctRoom(T3, scene, quad);
  // ombra di contatto sotto lo zoccolo
  const sh = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: ctTex(ctShadowCanvas()), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(Wd + 70, D + 70, 1); sh.position.set((x0 + x1) / 2, fy + 0.15, (zb + zf) / 2); scene.add(sh);
  CT.cam = new T3.PerspectiveCamera(32, 1, 2, R * 60);
  ctRoomMats();

  /* le superfici da posare: pavimento, fondo, sinistra, destra (con le fasce), ognuna col suo sistema di riferimento */
  const FR = [
    { i: 1, name: 'pavimento', W: L, H: P, O: V(0, 0, 0), U: X, Vd: Z, N: Y, bottom: false, right: false },
    { i: 0, name: 'parete di fondo', W: L, H, O: V(0, H + yb, 0), U: X, Vd: V(0, -1, 0), N: Z, bottom: true, right: false },
    { i: 2, name: 'parete sinistra', W: P2, H, O: V(0, H + yb, P2), U: nZ, Vd: V(0, -1, 0), N: X, bottom: true, right: true },
    { i: 3, name: 'parete destra', W: P3, H, O: V(L, H + yb, 0), U: Z, Vd: V(0, -1, 0), N: nX, bottom: true, right: false },
  ].filter(f => has(f.i));
  const photos = {}, waits = [];
  const photo = (url, fin) => {                          // foto originale (nitida), col rilievo della finitura
    const key = url + '|' + fin.name;
    if (photos[key]) return photos[key];
    const mat = new T3.MeshPhysicalMaterial({ roughness: fin.r, metalness: 0, clearcoat: fin.cc, clearcoatRoughness: 0.05, envMapIntensity: fin.env, color: 0xffffff });
    photos[key] = mat;
    waits.push(new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => {
        const tx = new T3.Texture(im); tx.encoding = T3.sRGBEncoding; tx.anisotropy = CT.aniso; tx.minFilter = T3.LinearMipmapLinearFilter; tx.needsUpdate = true; CT.texs.push(tx);
        mat.map = tx;
        if (fin.n) { try { mat.normalMap = ctTex(ctNormalCanvas(im, 2.2, 1024), false, true); mat.normalScale = nv(fin.n); } catch (e) {} }
        mat.needsUpdate = true; res();
      };
      im.onerror = () => res();
      im.src = url;
    }));
    return mat;
  };
  const tl = [];                                         // cosa succede e quando (secondi)
  let T = 0;
  const step = (txt, sub, dur, cam) => { tl.push({ k: 'cap', t0: T, txt, sub, cam }); T += dur; };
  step('Il massetto', 'Pavimento tagliato: massetto, isolante e soletta · muri in laterizio intonacati', 1.4, { az: 32, el: 17, d: 1 });
  const glueMat = std({ color: new T3.Color('#b9b7b0'), roughness: 0.6 });    // colla cementizia grigia, appena stesa
  FR.forEach(f => {
    const bands = f.i === 1 ? [{ s: 1, x: 0, w: L, n: 0 }] : boxBands(c, f.i, f.W);
    // la colla: a strisce larghe come la spatola, sul pavimento dal fondo verso il davanti, sulle pareti da sotto
    const n = Math.ceil(f.H / CT_STRIP - 1e-6), sd = Math.max(0.24, Math.min(0.5, 2.1 / n - 0.08)), strips = [];
    step(f.i === 1 ? 'Colla sul pavimento' : 'Colla sulla ' + f.name, 'Stesa con la spatola dentata: le righe tengono la piastrella', 0.25, ctCamFor(f.i));
    for (let k = 0; k < n; k++) {
      const a = f.i === 1 ? k * CT_STRIP : Math.max(0, f.H - (k + 1) * CT_STRIP), w = Math.min(CT_STRIP, f.i === 1 ? f.H - a : f.H - k * CT_STRIP);
      const g = ctGlueStrip(T3, w, f.W, glueMat); scene.add(g.m);
      const s = { k: 'glue', f, g, a, w, t0: T, dur: sd, len: f.W }; strips.push(s); tl.push(s);
      T += sd + 0.08;
    }
    tl.push({ k: 'trowel', f, strips, t0: strips[0].t0 - 0.3, t1: T + 0.2 });
    T += 0.3;
    // le piastrelle: pezzo per pezzo, dal fondo (pavimento) o da sotto (pareti), dall'angolo
    const tiles = [];
    bands.forEach(p => {
      const ps = boxSurfacePosa(c, p.s, f.bottom, f.i === 1 ? false : boxBandRight(p, f.W, f.right), p.n); if (!ps) return;
      const { s, lay, grout } = ps, D0 = (lay.st && f.i !== 1) ? BOX_OFF : 0, fin = ctFinish(s);
      const list = posaPieceList(s, p.w, f.H, lay, ps.B, ps.R, ps.hash, 700);
      const tint = backTint(s), body = std({ color: new T3.Color(tint ? `rgb(${tint.split(',').map(v => Math.round(v * 0.82)).join(',')})` : '#cfc8bb'), roughness: 0.8, side: T3.FrontSide });
      const o = hasPhoto(s) && IMG[photoKey(s)], url = o && ((typeof AVIF_OK !== 'undefined' && AVIF_OK) || !/\.avif$/i.test(o) ? o : (FOTO_MED[o] || o));   // sempre la foto originale
      const face = url ? photo(url, fin) : null;
      if (!f.grout) f.grout = grout;
      const place = (w, h, cx, cy, uvf, mat) => {          // un pezzo w × h col centro in (cx, cy) sulla superficie
        const g = new T3.BoxGeometry(w, h, CT_TILE), uv = g.attributes.uv, pos = g.attributes.position, ix = Array.from(g.index.array);
        for (let v = 16; v < 20; v++) { const q = uvf(pos.getX(v), -pos.getY(v)); uv.setXY(v, q[0], q[1]); }
        // due disegni per pezzo (i bordi insieme, poi la faccia con la foto) invece di sei
        g.setIndex(ix.slice(0, 24).concat(ix.slice(30, 36), ix.slice(24, 30))); g.clearGroups(); g.addGroup(0, 30, 0); g.addGroup(30, 6, 1);
        const m = new T3.Mesh(g, [body, mat]); m.receiveShadow = true;   // piatte e incollate: niente ombra da calcolare
        const ctrW = f.O.clone().addScaledVector(f.U, p.x + cx).addScaledVector(f.Vd, cy).addScaledVector(f.N, D0 + CT_GLUE + CT_TILE / 2);
        m.matrixAutoUpdate = false; m.userData.base = new T3.Matrix4().makeBasis(f.U, f.Vd.clone().negate(), f.N).setPosition(ctrW);
        m.visible = false; scene.add(m); tiles.push({ m, cx: p.x + cx, cy });
      };
      if (list) {
        const g = lay.cont ? 0 : BOX_GAP / 2;
        list.ps.forEach(q => {
          const mat = face || std({ color: new T3.Color(rgb(placeholderRGB(s), (ps.hash(q.k, q.r) % 15) - 7)), roughness: fin.r, side: T3.FrontSide });
          place(q.w - 2 * g, q.h - 2 * g, q.x + q.w / 2, q.y + q.h / 2, ctPieceUV(q, lay, list.turn, g), mat);
        });
      } else {
        // formati piccolissimi (mosaici): una fila alla volta, la foto ripetuta
        let rm = std({ color: new T3.Color(rgb(placeholderRGB(s), 0)), side: T3.FrontSide });
        if (face) {
          rm = face.clone(); const w8 = () => { if (face.map) { const rt = face.map.clone(); rt.wrapS = rt.wrapT = T3.RepeatWrapping; rt.needsUpdate = true; CT.texs.push(rt); rm.map = rt; rm.normalMap = null; rm.needsUpdate = true; } };
          waits.push(Promise.all(waits.slice()).then(w8));
        }
        for (let y = 0; y < f.H - 0.01; y += lay.th) {
          const h = Math.min(lay.th, f.H - y), yy = f.bottom ? f.H - y - h : y;
          place(p.w, h, p.w / 2, yy + h / 2, (lx, ly) => [(lx + p.w / 2) / lay.tw, 1 - (ly + h / 2) / lay.th], rm);
        }
      }
    });
    if (!tiles.length) return;
    // ordine di posa: dal fondo verso il davanti (pavimento), da sotto in su (pareti); nella fila dall'angolo
    tiles.sort((a, b) => f.i === 1 ? (a.cy - b.cy) || (a.cx - b.cx) : (b.cy - a.cy) || (f.right ? b.cx - a.cx : a.cx - b.cx));
    const dt = Math.max(0.015, Math.min(0.14, 2.2 / tiles.length));
    step(f.i === 1 ? 'Posa del pavimento' : 'Posa della ' + f.name, `${tiles.length} pezzi, ognuno premuto e battuto sulla colla`, 0.01, ctCamFor(f.i));
    T -= 0.01;
    tiles.forEach((o, j) => tl.push({ k: 'tile', f, m: o.m, t0: T + j * dt, dur: 0.5 }));
    T += tiles.length * dt + 0.45;
  });
  // stucco nelle fughe: copre la colla che si vede tra i pezzi
  if (FR.length) {
    step('Stucco nelle fughe', 'Le fughe si riempiono e il box è finito', 0.01, { az: 30, el: 22, d: 1 });
    T -= 0.01;
    FR.forEach(f => {
      const mat = std({ color: new T3.Color(f.grout || '#a9a49b'), roughness: 0.9, transparent: true, opacity: 0 });
      const o = f.O.clone().addScaledVector(f.N, CT_GLUE + CT_TILE - 0.25);
      const m = quad(o, f.U, f.Vd, f.W, f.H, mat, f.W, f.H, false); m.visible = false;
      tl.push({ k: 'grout', m, t0: T, dur: 1.2 });
    });
    T += 1.5;
  }
  step('Finito', `${c.name} · trascina per girarlo, rotella per avvicinarti`, 0.01, { az: 30, el: 20, d: 1, spin: true });
  CT.tl = tl; CT.T = T; CT.trowel = ctTrowel(T3, scene, glueMat); CT.speed = 1; CT.on = true;
  ctLights();
  // etichette degli strati sulla sezione davanti
  const tags = el.querySelector('.cn-tags');
  const tagDef = [['Piastrella', '', yb ? CT_GLUE + CT_TILE / 2 : null], ['Colla', '', yb ? CT_GLUE / 2 : null]];
  let y = 0; CT_LAYERS.forEach(([n, th, d]) => { tagDef.push([n, `${th} cm · ${d}`, -(y + th / 2)]); y += th; });
  CT.tags = tagDef.filter(d => d[2] != null).map(([n, d, yy]) => { const e = document.createElement('div'); e.className = 'cn-tag'; e.innerHTML = `${n}${d ? ` <em>${d}</em>` : ''}`; tags.appendChild(e); return { e, y: yy, n }; });
  await Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 8000))]);
  ctBind(rdr.domElement);
  CT.ro = new ResizeObserver(() => ctResize()); CT.ro.observe(el); ctResize();
}
/* la stanza intorno al box: pavimento grande, parete dietro e parete a sinistra con la finestra e il battiscopa */
function ctRoom(T3, scene, quad) {
  const g = CT.geo, V = (x, y, z) => new T3.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const bz = g.zb - 170, lx = g.x0 - 260, fy = g.fy, RH = 330, fx1 = g.x1 + 900, fz1 = g.zf + 900;
  CT.room = { bz, lx, fy };
  const DS = T3.DoubleSide, mats = CT.RM = { floor: new T3.MeshStandardMaterial({ roughness: 0.5, side: DS }), wall: new T3.MeshStandardMaterial({ roughness: 0.92, side: DS, envMapIntensity: 0.45 }), skirt: new T3.MeshStandardMaterial({ roughness: 0.5, side: DS, envMapIntensity: 0.45 }),
    frame: new T3.MeshStandardMaterial({ color: new T3.Color('#2c2d30'), roughness: 0.45, metalness: 0.5 }), glass: new T3.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }) };
  const fl = quad(V(lx, fy, bz), X, Z, fx1 - lx, fz1 - bz, mats.floor, 240, 240, false); CT.floorMesh = fl;
  // parete dietro
  const back = new T3.Group(); scene.add(back);
  const addTo = (grp, m) => { scene.remove(m); grp.add(m); return m; };
  addTo(back, quad(V(lx, fy, bz), X, Y, fx1 - lx, RH, mats.wall, 150, 150, false));
  addTo(back, quad(V(lx, fy, bz + 1.2), X, Y, fx1 - lx, 9, mats.skirt, 100, 9, false));
  // parete a sinistra con la finestra (davanti al box, così la luce entra di lato)
  const left = new T3.Group(); scene.add(left);
  const wz0 = (g.zb + g.zf) / 2 + 20, ww = 190, wy0 = 55, wh = 215;
  [[bz, wz0 - bz, 0, RH], [wz0 + ww, fz1 - wz0 - ww, 0, RH], [wz0, ww, 0, wy0], [wz0, ww, wy0 + wh, RH - wy0 - wh]].forEach(([z, w, y, h]) => addTo(left, quad(V(lx, fy + y, z), Z, Y, w, h, mats.wall, 150, 150, false)));
  addTo(left, quad(V(lx + 1.2, fy, bz), Z, Y, wz0 - bz, 9, mats.skirt, 100, 9, false));
  addTo(left, quad(V(lx + 1.2, fy, wz0 + ww), Z, Y, fz1 - wz0 - ww, 9, mats.skirt, 100, 9, false));
  const glass = new T3.Mesh(new T3.PlaneGeometry(ww, wh), mats.glass); glass.rotation.y = Math.PI / 2; glass.position.set(lx - 8, fy + wy0 + wh / 2, wz0 + ww / 2); left.add(glass);
  const fr = (w, h, d, x, y, z) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), mats.frame); m.position.set(x, y, z); m.castShadow = true; left.add(m); };
  const cy = fy + wy0 + wh / 2, czw = wz0 + ww / 2;
  fr(10, 6, ww + 6, lx - 3, fy + wy0, czw); fr(10, 6, ww + 6, lx - 3, fy + wy0 + wh, czw); fr(10, wh, 6, lx - 3, cy, wz0); fr(10, wh, 6, lx - 3, cy, wz0 + ww); fr(6, wh, 4, lx - 3, cy, czw);
  fr(16, 3, ww + 14, lx + 4, fy + wy0 - 1.5, czw);         // davanzale
  CT.backG = back; CT.leftG = left;
}
/* materiali della stanza secondo le scelte (pavimento e pareti) */
function ctRoomMats() {
  const T3 = window.THREE, a = CT.amb, R = CT.RM; if (!R) return;
  const fk = a.f, wk = a.w, cache = CT.roomTex || (CT.roomTex = {});
  if (!cache['f' + fk]) cache['f' + fk] = ctPair(ctFloorCanvas(fk), fk === 'rov' ? 2.5 : fk === 'cem' ? 2.2 : 1.2);
  const F = cache['f' + fk];
  Object.assign(R.floor, { map: F.map, normalMap: F.normalMap, normalScale: new T3.Vector2(fk === 'rov' ? 0.7 : 0.4, fk === 'rov' ? 0.7 : 0.4), roughness: fk === 'res' ? 0.26 : fk === 'rov' ? 0.55 : 0.62, envMapIntensity: fk === 'res' ? 0.8 : 0.5 });
  // la texture del pavimento: resina 300 cm, rovere 240, cemento 200
  const rep = fk === 'res' ? 300 : fk === 'rov' ? 240 : 200, uv = CT.floorMesh.geometry.attributes.uv, pos = CT.floorMesh.geometry.attributes.position;
  for (let i = 0; i < 4; i++) uv.setXY(i, (pos.getX(i) - CT.room.lx) / rep, (pos.getZ(i) - CT.room.bz) / rep);
  uv.needsUpdate = true;
  if (!cache['w' + wk]) cache['w' + wk] = ctPair(ctPlasterCanvas(CT_WALLS[wk][1], false), 2.2);
  const Wt = cache['w' + wk];
  [R.wall, CT.M.outer].forEach(m => Object.assign(m, { map: Wt.map, normalMap: Wt.normalMap, normalScale: new T3.Vector2(0.9, 0.9) }));
  R.skirt.color = new T3.Color(wk === 'scu' ? '#2a2a2c' : '#f4f2ee');
  [R.floor, R.wall, CT.M.outer, R.skirt].forEach(m => { m.needsUpdate = true; });
}
/* luci ed ambiente dei riflessi */
function ctLights() {
  const T3 = window.THREE, scene = CT.scene, rdr = CT.rdr, a = CT.amb, Lk = a.l, L = CT_LIGHTS[Lk], ctr = CT.ctr, R = CT.R, g = CT.geo, room = CT.room;
  if (CT.lightG) { scene.remove(CT.lightG); CT.lightG.traverse(o => { if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }
  const G = CT.lightG = new T3.Group(); scene.add(G);
  rdr.toneMappingExposure = L.exp;
  CT.RM.glass.color = new T3.Color(L.glass);
  const V = (x, y, z) => new T3.Vector3(x, y, z), top = room.fy + 330;
  const shadowed = (l, size) => {
    l.castShadow = true; l.shadow.mapSize.set(LOWMEM ? 2048 : 4096, LOWMEM ? 2048 : 4096); l.shadow.bias = -0.0003; l.shadow.normalBias = 0.6;
    if (l.isDirectionalLight) Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: R * 12 });
    else { l.shadow.camera.near = 20; l.shadow.camera.far = R * 10; }
    if ('radius' in l.shadow) l.shadow.radius = 4;
  };
  if (Lk === 'nat') {
    // giorno: cielo chiaro, sole dalla finestra (a sinistra, davanti), luce che rimbalza dal pavimento
    G.add(new T3.HemisphereLight(0xe6eeff, 0x9a8d7c, 0.12));
    const sun = new T3.DirectionalLight(0xfff0dc, 1.35); sun.position.copy(ctr).add(V(-R * 1.4, R * 2.8, R * 2.4)); sun.target.position.copy(ctr); shadowed(sun, R * 1.9); G.add(sun, sun.target);
    const sky = new T3.DirectionalLight(0xdfe8ff, 0.15); sky.position.copy(ctr).add(V(R * 2, R * 1.5, R * 2.5)); G.add(sky);
  } else if (Lk === 'uff') {
    // ufficio: pannelli LED freddi dal soffitto, luce uniforme
    G.add(new T3.HemisphereLight(0xf3f6ff, 0xa6a39d, 0.15));
    const main = new T3.DirectionalLight(0xf4f7ff, 1.0); main.position.copy(ctr).add(V(-R * 0.6, R * 3.5, R * 1.4)); main.target.position.copy(ctr); shadowed(main, R * 1.9); G.add(main, main.target);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => { const p = new T3.PointLight(0xeef3ff, 0.16, 0, 1); p.position.set(ctr.x + i * R * 0.9, top, ctr.z + j * R * 0.9); G.add(p); });
  } else {
    // sera: faretti caldi dall'alto sul box, poca luce intorno
    G.add(new T3.HemisphereLight(0xffe2c2, 0x3b2f26, 0.08));
    const spot = (x, z, I, tgt, sh) => {
      const s = new T3.SpotLight(0xffc48a, I, 0, 0.5, 0.65, 1); s.position.set(x, top, z); s.target.position.copy(tgt); if (sh) shadowed(s); G.add(s, s.target); return s;
    };
    spot(ctr.x, g.zf + R * 1.3, 2.0, V(ctr.x, g.H * 0.4, (g.zb + g.zf) / 2), true);
    spot(g.x0 + 40, g.zf + R * 0.6, 1.0, V(g.x0 + 20, g.H * 0.6, 0));
    spot(g.x1 - 40, g.zf + R * 0.6, 1.0, V(g.x1 - 20, g.H * 0.6, 0));
    const fill = new T3.PointLight(0xffb873, 0.2, 0, 1); fill.position.set(ctr.x + R * 1.5, g.fy + 60, g.zf + R * 1.5); G.add(fill);
  }
  // riflessi: una stanza col colore delle pareti, la finestra (giorno), i pannelli (ufficio) o i faretti (sera)
  const ek = Lk + '|' + a.w + '|' + a.f;
  if (!CT.envs[ek]) {
    // con un po' di contrasto (pavimento più scuro, montanti della finestra, mobili scuri): sul lucido si vede il riflesso
    const env = new T3.Scene(), wc = new T3.Color(CT_WALLS[a.w][1]).multiplyScalar(0.72);
    if (Lk === 'cal') wc.multiplyScalar(0.3);
    env.add(new T3.Mesh(new T3.BoxGeometry(20, 8, 20), new T3.MeshBasicMaterial({ color: wc, side: T3.BackSide })));
    const fc = new T3.Color(a.f === 'rov' ? '#7a5636' : a.f === 'cem' ? '#77746f' : '#8f8c86'); if (Lk === 'cal') fc.multiplyScalar(0.35);
    const fl = new T3.Mesh(new T3.PlaneGeometry(20, 20), new T3.MeshBasicMaterial({ color: fc })); fl.rotation.x = -Math.PI / 2; fl.position.y = -3.9; env.add(fl);
    const lamp = c => new T3.MeshBasicMaterial({ color: c, side: T3.DoubleSide }), dark = new T3.MeshBasicMaterial({ color: Lk === 'cal' ? 0x0d0b0a : 0x2a2a2c, side: T3.DoubleSide });
    [[9.9, -4, 3.5, 4.5], [9.9, 4, 2.5, 3], [-2, -9.9, 5, 3]].forEach(([x, z, w, h], i) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), dark); m.position.set(x, -3.9 + h / 2, z); if (i < 2) m.rotation.y = Math.PI / 2; env.add(m); });
    if (Lk === 'nat') {
      const w = new T3.Mesh(new T3.PlaneGeometry(6, 5), lamp(new T3.Color(5, 5, 4.7))); w.rotation.y = Math.PI / 2; w.position.set(-9.9, 0.5, 1.5); env.add(w);
      [[0, 5.2, 0.18], [0, 0.18, 6.2]].forEach(([, h, wd]) => { const bar = new T3.Mesh(new T3.PlaneGeometry(wd, h), dark); bar.rotation.y = Math.PI / 2; bar.position.set(-9.85, 0.5, 1.5); env.add(bar); });
    }
    else if (Lk === 'uff') for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const p = new T3.Mesh(new T3.PlaneGeometry(2.4, 2.4), lamp(new T3.Color(3, 3.1, 3.3))); p.rotation.x = Math.PI / 2; p.position.set(i * 6, 3.95, j * 6); env.add(p); }
    else for (let i = -1; i <= 1; i++) { const p = new T3.Mesh(new T3.CircleGeometry(0.5, 20), lamp(new T3.Color(6, 4.2, 2.4))); p.rotation.x = Math.PI / 2; p.position.set(i * 3, 3.95, 2); env.add(p); }
    const pm = new T3.PMREMGenerator(rdr); CT.envs[ek] = pm.fromScene(env, 0.02).texture; pm.dispose();
    env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  scene.environment = CT.envs[ek];
  rdr.shadowMap.needsUpdate = true;
  scene.fog = new T3.Fog(new T3.Color(L.bg), R * 5, R * 14);
}
/* telecamera di ogni fase (az = giro intorno, el = da quanto in alto, gradi) */
function ctCamFor(i) { return [{ az: 14, el: 15, d: 0.95 }, { az: 28, el: 34, d: 0.95 }, { az: 40, el: 15, d: 0.95 }, { az: -40, el: 15, d: 0.95 }][i]; }
/* coordinate nella foto di un punto del pezzo (lx, ly dal centro, y verso il basso), come il CSS di posaPiecesHTML:
   foto girata di 90° (turn), grafica girata o specchiata (q.v), pezzo tagliato (la sua parte di foto) */
function ctPieceUV(q, lay, turn, g) {
  const { tw, th, cont } = lay, w = q.w - 2 * g, h = q.h - 2 * g, fx = q.w / tw, fy = q.h / th;
  const [ew, eh, sx, sy] = turn ? [h, w, fy, fx] : [w, h, fx, fy];
  const [a, b, c, d] = mmul(turn ? BOX_M['rotate(90deg)'] : [1, 0, 0, 1], BOX_M[q.v || '']);
  const ou = !cont ? 0 : turn ? q.oy / th : q.ox / tw, ov = !cont ? 0 : turn ? (tw - q.ox - w) / tw : q.oy / th;
  return (lx, ly) => { const ex = a * lx + c * ly + ew / 2, ey = b * lx + d * ly + eh / 2; return [ex / ew * sx + ou, 1 - (ey / eh * sy + ov)]; };
}
/* striscia di colla con le righe in rilievo (sezione a dentini, un po' mossa dalla mano), lunga fino a len lungo la passata */
function ctGlueStrip(T3, w, len, mat) {
  const ridges = Math.max(2, Math.round(w / 1.25)), Np = ridges * 4 + 1, seg = 7, Nr = Math.max(2, Math.ceil(len / seg) + 1);
  const vs = new Float32Array(Np), hs = new Float32Array(Np);
  for (let j = 0; j < Np; j++) {
    const v = j / (Np - 1) * w, t = (v / (w / ridges)) % 1, edge = Math.min(1, v / 1.2, (w - v) / 1.2);
    // dentino col bordo un po' squadrato (spatola a denti quadri) sopra uno strato sottile
    const bead = Math.min(1, Math.max(0, 1.5 * (0.5 - 0.5 * Math.cos(2 * Math.PI * t)) - 0.12));
    vs[j] = v; hs[j] = (0.07 + 0.48 * bead) * Math.max(0.2, edge);
  }
  const us = Array.from({ length: Nr }, (_, i) => Math.min(len, i * seg)), pos = new Float32Array(Nr * Np * 3), idx = [];
  for (let i = 0; i < Nr - 1; i++) for (let j = 0; j < Np - 1; j++) { const A = i * Np + j, B = A + 1, C = A + Np, D = C + 1; idx.push(A, C, B, B, C, D); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new T3.Mesh(g, mat); m.receiveShadow = true; m.visible = false; m.frustumCulled = false;
  return { m, vs, hs, us, Np, Nr, ph: Math.random() * 6 };
}
function ctGlueSet(e, l) {
  const f = e.f, S = e.g, a = S.m.geometry.attributes.position.array;
  for (let i = 0; i < S.Nr; i++) {
    const u = Math.min(S.us[i], l), wob = 0.3 * Math.sin(u / 11 + S.ph) + 0.12 * Math.sin(u / 4.3 + S.ph * 2);
    // in testa (dove sta passando la spatola) le righe si stanno formando: più basse
    const head = l < e.len - 0.5 ? Math.min(1, (l - u) / 3 + 0.35) : 1;
    for (let j = 0; j < S.Np; j++) {
      const k = (i * S.Np + j) * 3, v = e.a + S.vs[j] + wob * Math.min(1, S.vs[j] / 2, (e.w - S.vs[j]) / 2), h = S.hs[j] * head;
      a[k] = f.O.x + f.U.x * u + f.Vd.x * v + f.N.x * h;
      a[k + 1] = f.O.y + f.U.y * u + f.Vd.y * v + f.N.y * h;
      a[k + 2] = f.O.z + f.U.z * u + f.Vd.z * v + f.N.z * h;
    }
  }
  const geo = S.m.geometry; geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
}
/* spatola dentata: lama d'acciaio coi denti, manico, e il cordolo di colla che spinge davanti */
function ctTrowel(T3, scene, glueMat) {
  const g = new T3.Group(), alpha = ctTex(ctTeethCanvas(), false, true);
  const steel = new T3.MeshStandardMaterial({ color: 0xd8dcdf, metalness: 0.9, roughness: 0.28, alphaMap: alpha, alphaTest: 0.5, side: T3.DoubleSide });
  const blade = new T3.Mesh(new T3.PlaneGeometry(38, 13), steel); blade.position.set(0, 6.5, 0);
  const handleM = new T3.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.55 });
  const brk = new T3.Mesh(new T3.BoxGeometry(4, 6, 0.8), new T3.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.9, roughness: 0.3 })); brk.position.set(0, 14, 1);
  const hd = new T3.Mesh(new T3.CylinderGeometry(2.2, 2, 17, 20), handleM); hd.rotation.z = Math.PI / 2; hd.position.set(0, 18, 2);
  const cap = new T3.Mesh(new T3.SphereGeometry(2.2, 16, 12), new T3.MeshStandardMaterial({ color: 0xc0102a, roughness: 0.4 })); cap.position.set(8.5, 18, 2);
  g.add(blade, brk, hd, cap); g.visible = false; g.matrixAutoUpdate = false; scene.add(g);
  // cordolo di colla davanti alla lama (si vede solo mentre stende)
  const bead = new T3.Mesh(new T3.CylinderGeometry(1, 1, 37, 14, 1), glueMat); bead.matrixAutoUpdate = false; bead.visible = false; scene.add(bead);
  CT.bead = bead;
  return g;
}

/* ── animazione ── */
const ctEase = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const ctOut = t => 1 - Math.pow(1 - t, 3);
function ctLoop(now) {
  CT.raf = 0;
  if (!CT.on || !CT.rdr || !document.getElementById('cantiere')) return;
  const dt = Math.min(0.1, (now - (CT.last || now)) / 1000); CT.last = now;
  if (!CT.pause && CT.t < CT.T) CT.t = Math.min(CT.T, CT.t + dt * CT.speed);
  if ((CT.t >= CT.T) !== !!CT.done) { CT.done = CT.t >= CT.T; ctButtons(); }
  ctApply(CT.t, dt);
  CT.rdr.render(CT.scene, CT.cam);
  CT.raf = requestAnimationFrame(ctLoop);
}
function ctApply(t, dt) {
  const T3 = window.THREE, tl = CT.tl; let cap = null, tro = null;
  for (const e of tl) {
    if (e.k === 'cap') { if (t >= e.t0) cap = e; continue; }
    if (e.k === 'glue') {
      const p = Math.max(0, Math.min(1, (t - e.t0) / e.dur)); e.g.m.visible = p > 0;
      if (p > 0 && e.p !== p) { e.p = p; ctGlueSet(e, ctEase(p) * e.len); }
      continue;
    }
    if (e.k === 'trowel') { if (t >= e.t0 && t <= e.t1) tro = e; continue; }
    if (e.k === 'tile') {
      const p = Math.max(0, Math.min(1, (t - e.t0) / e.dur)), m = e.m; m.visible = p > 0;
      if (p > 0 && e.p !== p) {
        e.p = p;
        // arriva da davanti alla superficie un po' inclinato, si appoggia e si batte (un piccolo affondo nella colla)
        const k = ctOut(Math.min(1, p / 0.75)), up = (1 - k) * 22 - (p > 0.75 ? Math.sin((p - 0.75) / 0.25 * Math.PI) * 0.22 : 0), tilt = (1 - k) * 0.3;
        m.matrix.copy(m.userData.base).multiply(new T3.Matrix4().makeTranslation(0, 0, up)).multiply(new T3.Matrix4().makeRotationX(tilt));
        m.matrixWorldNeedsUpdate = true;
      }
      continue;
    }
    if (e.k === 'grout') { const p = Math.max(0, Math.min(1, (t - e.t0) / e.dur)); e.m.visible = p > 0; e.m.material.opacity = p; }
  }
  // spatola
  CT.trowel.visible = !!tro; CT.bead.visible = false;
  if (tro) ctTrowelAt(tro, t);
  // didascalia, barra, telecamera
  const el = document.getElementById('cantiere');
  if (cap && CT.capNow !== cap) {
    CT.capNow = cap; el.querySelector('.cn-step small').textContent = cap.sub; el.querySelector('.cn-step b').textContent = cap.txt;
    if (cap.cam && !CT.manual) CT.camTo = Object.assign({}, cap.cam);
  }
  el.querySelector('.cn-bar i').style.width = (CT.T ? t / CT.T * 100 : 0).toFixed(1) + '%';
  ctCamUpdate(dt);
  // le pareti della stanza tra la telecamera e il box non si vedono
  const cp = CT.cam.position; CT.backG.visible = cp.z > CT.room.bz + 5; CT.leftG.visible = cp.x > CT.room.lx + 5;
  // le etichette: Piastrella e Colla solo quando ci sono
  const fl = tl.filter(e => e.k === 'tile' && e.f.i === 1), gl = tl.filter(e => e.k === 'glue' && e.f.i === 1);
  ctTags({ Piastrella: fl.some(e => e.p > 0), Colla: gl.some(e => e.p > 0) });
}
/* dove sta la spatola al tempo t: sulla striscia che si sta stendendo, sollevata tra una striscia e l'altra */
function ctTrowelAt(e, t) {
  const f = e.f, S = e.strips;
  const pt = (s, u, lift) => f.O.clone().addScaledVector(f.Vd, s.a + s.w / 2).addScaledVector(f.U, u).addScaledVector(f.N, CT_GLUE + lift);
  let P, stroke = false;
  const i = S.findIndex(s => t < s.t0 + s.dur);
  if (i < 0) { const s = S[S.length - 1], k = ctOut(Math.min(1, (t - s.t0 - s.dur) / 0.3)); P = pt(s, s.len, k * 45); }
  else {
    const s = S[i];
    if (t >= s.t0) { P = pt(s, ctEase((t - s.t0) / s.dur) * s.len, 0); stroke = true; }
    else if (i === 0) { const k = ctOut(Math.max(0, 1 - (s.t0 - t) / 0.3)); P = pt(s, 0, (1 - k) * 45); }
    else { const a = S[i - 1], k = ctEase(Math.max(0, Math.min(1, (t - a.t0 - a.dur) / (s.t0 - a.t0 - a.dur)))); P = pt(a, a.len, 0).lerp(pt(s, 0, 0), k).addScaledVector(f.N, Math.sin(k * Math.PI) * 9); }
  }
  // lama di traverso alla passata, inclinata di 60° all'indietro; i denti sulla colla
  const a = 60 * Math.PI / 180, up = f.N.clone().multiplyScalar(Math.sin(a)).addScaledVector(f.U, -Math.cos(a)), across = f.Vd.clone(), nz = across.clone().cross(up);
  CT.trowel.matrix.makeBasis(across, up, nz).setPosition(P); CT.trowel.matrixWorldNeedsUpdate = true;
  if (stroke) {                                          // il cordolo: davanti alla lama, appoggiato sulla colla
    const bp = P.clone().addScaledVector(f.U, 1.3).addScaledVector(f.N, 0.6);
    CT.bead.matrix.makeBasis(f.U, across, f.U.clone().cross(across)).setPosition(bp); CT.bead.matrixWorldNeedsUpdate = true; CT.bead.visible = true;
  }
}
/* telecamera: va piano verso quella della fase (finché non la giri tu), alla fine gira lenta da sola */
function ctCamUpdate(dt) {
  if (!CT.camNow) CT.camNow = { az: 58, el: 30, d: 1.35 };
  const c = CT.camNow, to = CT.camTo || c, k = 1 - Math.pow(0.22, dt);
  if (!CT.manual) {
    if (to.spin) to.az = 30 + Math.sin(performance.now() / 5200) * 26;
    c.az += (to.az - c.az) * k; c.el += (to.el - c.el) * k; c.d += (to.d - c.d) * k;
  }
  const cam = CT.cam, el = document.getElementById('cantiere'), W = el.clientWidth, H = el.clientHeight;
  // distanza per vedere tutto il box (non troppo vicino): sfera che lo contiene nel campo più stretto
  const fv = cam.fov * Math.PI / 360, fh = Math.atan(Math.tan(fv) * W / H), dist = CT.R / Math.sin(Math.min(fv, fh)) * (W < H * 0.8 ? 1.08 : 1.25) * c.d;   // telefono in verticale: un po' più vicino
  const a = c.az * Math.PI / 180, e = Math.max(3, c.el) * Math.PI / 180, ctr = CT.ctr;
  cam.position.set(ctr.x + Math.sin(a) * Math.cos(e) * dist, ctr.y + Math.sin(e) * dist, ctr.z + Math.cos(a) * Math.cos(e) * dist);
  cam.position.y = Math.max(CT.geo.fy + 25, cam.position.y);
  // il box un po' più in alto della scheda in basso
  cam.lookAt(ctr.x, ctr.y - CT.R * 0.27, ctr.z);
}
function ctResize() {
  const el = document.getElementById('cantiere'); if (!el || !CT.rdr) return;
  const W = el.clientWidth, H = el.clientHeight; CT.rdr.setSize(W, H, false); CT.cam.aspect = W / H; CT.cam.updateProjectionMatrix(); CT.rdr.shadowMap.needsUpdate = true;
}
/* etichette degli strati: accanto all'angolo davanti della sezione, dal lato dove c'è più posto */
function ctTags(shown) {
  const el = document.getElementById('cantiere'); if (!el || !CT.tags) return;
  const g = CT.geo, cam = CT.cam, W = el.clientWidth, H = el.clientHeight, T3 = window.THREE;
  const at = x => { const v = new T3.Vector3(x, 0, g.zf).project(cam); return (v.x + 1) / 2 * W; };
  const need = W < 600 ? 90 : 200, rr = W - at(g.x1), rl = at(g.x0);
  let right = Math.sin(CT.camNow.az * Math.PI / 180) >= 0;
  if (right ? rr < need : rl < need) right = rr >= rl;
  const x = right ? g.x1 : g.x0;
  let lastY = -1e9;
  CT.tags.forEach(o => {
    const v = new T3.Vector3(x, o.y, g.zf).project(cam);
    const sx = (v.x + 1) / 2 * W; let sy = (1 - v.y) / 2 * H;
    sy = Math.max(sy, lastY + 17); lastY = sy;
    o.e.style.opacity = (o.n in shown ? shown[o.n] : true) ? 1 : 0;
    o.e.classList.toggle('l', !right);                   // sezione a sinistra: l'etichetta va a sinistra
    o.e.style.transform = `translate(${(sx + (right ? 6 : -6)).toFixed(1)}px,${(sy - 7).toFixed(1)}px)${right ? '' : ' translateX(-100%)'}`;
  });
}
/* trascina per girare, rotella o due dita per avvicinarti */
function ctBind(cv) {
  const ptrs = new Map(); let st = null, pinch = null;
  ['pointerdown', 'pointermove', 'pointerup', 'click'].forEach(k => cv.addEventListener(k, e => e.stopPropagation()));
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), d0: CT.camNow.d }; st = null; }
    else st = { x: e.clientX, y: e.clientY, az: CT.camNow.az, el: CT.camNow.el }; });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; CT.camNow.d = Math.max(0.35, Math.min(2.5, pinch.d0 * pinch.d / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])))); CT.manual = true; return; }
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.abs(dx) + Math.abs(dy) < 3) return;
    CT.manual = true; CT.camNow.az = st.az - dx * 0.3; CT.camNow.el = Math.max(3, Math.min(85, st.el + dy * 0.25));
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) st = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); CT.manual = true; CT.camNow.d = Math.max(0.35, Math.min(2.5, CT.camNow.d * (e.deltaY < 0 ? 0.9 : 1.1))); }, { passive: false });
}
