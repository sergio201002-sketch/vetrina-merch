'use strict';
/* ════════════════════════════════════════════════════════════
   COSTRUZIONE DEL BOX ("cantiere"): il box da solo, staccato da terra, col pavimento tagliato (soletta, isolante,
   massetto) e i muri in laterizio intonacati. Poi come in cantiere: la colla stesa a strisce con la spatola dentata,
   il pavimento posato piastrella per piastrella dal fondo, poi colla e piastrelle su ogni parete (da sotto),
   alla fine lo stucco nelle fughe. Stessi pezzi, tagli e grafiche del box in 3D (boxSurfacePosa / posaPieceList).
   Un 3D tutto suo (three.js), sopra a tutto: si apre dall'editor del box e dal tour del negozio.
   Misure in cm: x verso destra lungo la parete di fondo, y in alto, z verso il davanti; la parete di fondo sta a z = 0.
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
#cantiere { position: fixed; inset: 0; z-index: 1200; background: radial-gradient(ellipse at 50% 38%, #f6f5f2 0%, #e2dfd8 62%, #cfcbc2 100%); user-select: none; -webkit-user-select: none; }
#cantiere canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
#cantiere canvas:active { cursor: grabbing; }
.cn-top { position: absolute; left: 16px; right: 16px; top: 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; pointer-events: none; }
.cn-title b { display: block; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; color: #1c1c1e; }
.cn-title span { display: block; font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; color: #6d6a63; margin-top: 3px; }
.cn-btns { display: flex; gap: 6px; pointer-events: auto; }
.cn-btns button { border: none; height: 38px; min-width: 38px; padding: 0 13px; border-radius: 19px; background: rgba(20,21,24,.82); color: #fff; font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.cn-btns button:hover { background: #000; }
.cn-btns button.on { background: var(--red, #c0102a); }
.cn-step { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); width: min(560px, calc(100% - 32px)); background: rgba(20,21,24,.82); color: #fff; border-radius: 18px; padding: 12px 16px 13px;
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); box-shadow: 0 10px 30px rgba(0,0,0,.25); }
.cn-step small { display: block; font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; opacity: .6; }
.cn-step b { display: block; font-size: 16px; margin: 3px 0 9px; }
.cn-bar { height: 4px; border-radius: 2px; background: rgba(255,255,255,.18); overflow: hidden; }
.cn-bar i { display: block; height: 100%; width: 0; background: #fff; border-radius: 2px; }
.cn-tags { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.cn-tag { position: absolute; left: 0; top: 0; display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; color: #2a2926; white-space: nowrap; transition: opacity .4s; }
.cn-tag::before { content: ''; width: 26px; height: 1.5px; background: #2a2926; opacity: .55; }
.cn-tag.l { flex-direction: row-reverse; }
.cn-tag em { font-style: normal; font-weight: 600; color: #6d6a63; }
.cn-load { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #55524b; }
@media (max-width: 720px) {
  .cn-top { left: 10px; right: 10px; top: 10px; flex-wrap: wrap; }
  .cn-btns button { height: 34px; min-width: 34px; padding: 0 10px; font-size: 10px; }
  .cn-btns .lb { display: none; }
  .cn-step { bottom: 10px; width: calc(100% - 20px); padding: 10px 12px 11px; }
  .cn-step b { font-size: 14px; }
  .cn-tag { font-size: 10px; }
  .cn-tag em { display: none; }
  .cn-tag::before { width: 14px; }
}
</style>`);

const CT = { on: false };
const CT_GLUE = 0.5, CT_TILE = 0.9, CT_STRIP = 40;       // colla, spessore della piastrella, larghezza della spatola (cm, quella per i grandi formati)
const CT_LAYERS = [['Massetto', 6, 'sabbia e cemento'], ['Isolante', 4, 'polistirene'], ['Soletta', 12, 'calcestruzzo']];   // dall'alto
const CT_SLAB = CT_LAYERS.reduce((a, l) => a + l[1], 0);

/* ── texture disegnate (sezioni, intonaci, colla rigata) ── */
function ctCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function ctNoise(x, w, h, amt, base) {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  x.putImageData(d, 0, 0);
}
function ctDots(x, w, h, n, rmin, rmax, cols) {
  for (let k = 0; k < n; k++) { x.fillStyle = cols[k % cols.length]; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, rmin + Math.random() * (rmax - rmin), rmin + Math.random() * (rmax - rmin) * 0.8, Math.random() * 3, 0, 7); x.fill(); }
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
  return ctCanvas(256, 256, (x, W, H) => {
    x.fillStyle = '#b9b3a7'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 4;
    for (let k = 0; k < 26; k++) { x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 20 + Math.random() * 50, Math.random() * 6, Math.random() * 6 + 1.5); x.stroke(); }
    ctDots(x, W, H, 700, 0.3, 0.9, ['#958f83', '#d0cabe']);
    ctNoise(x, W, H, 14);
  });
}
/* intonaco: grezzo (dove va la colla) o bianco (fuori), 100 × 100 cm */
function ctPlasterCanvas(white) {
  return ctCanvas(256, 256, (x, W, H) => {
    x.fillStyle = white ? '#efede8' : '#cdc7bb'; x.fillRect(0, 0, W, H);
    if (!white) { x.globalAlpha = .05; for (let k = 0; k < 40; k++) { x.fillStyle = k % 2 ? '#a69f92' : '#e2ddd3'; x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, 8 + Math.random() * 30, 6 + Math.random() * 20, Math.random() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; }
    ctNoise(x, W, H, white ? 6 : 22);
  });
}
/* muro tagliato: intonaco ai due lati e laterizio forato in mezzo (spessore 10 cm); lungo il muro 50 cm, fughe ogni 25 */
function ctBrickCanvas(alongV) {
  const L = 256, T = 52;                                  // 5,12 px per cm
  const c = ctCanvas(L, T, (x) => {
    x.fillStyle = '#d6d1c7'; x.fillRect(0, 0, L, T);
    x.fillStyle = '#b75b3c'; x.fillRect(0, 8, L, T - 16);
    x.fillStyle = '#7d3422';
    for (let b = 0; b < 2; b++) for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) x.fillRect(b * 128 + 8 + k * 23, 11 + r * 11.5, 17, 7);
    x.fillStyle = '#cfc6b6'; x.fillRect(126, 8, 4, T - 16); x.fillRect(0, 8, 2, T - 16); x.fillRect(254, 8, 2, T - 16);
    ctNoise(x, L, T, 18);
  });
  if (!alongV) return c;
  return ctCanvas(T, L, (x) => { x.translate(T, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); });   // girata: il muro lungo v
}
/* colla stesa con la spatola dentata: righe lungo la passata (u), 40 × 40 cm (un dente ogni 1,1 cm) */
function ctGlueCanvas() {
  return ctCanvas(256, 256, (x, W, H) => {
    x.fillStyle = '#dcdbd6'; x.fillRect(0, 0, W, H);
    const n = 36, step = H / n;
    for (let r = 0; r < n; r++) for (let u = 0; u < W; u += 2) {
      const y = r * step + Math.sin(u / 23 + r * 1.7) * 0.9 + Math.sin(u / 7 + r) * 0.3;
      const g = x.createLinearGradient(0, y, 0, y + step);
      g.addColorStop(0, '#77746e'); g.addColorStop(0.32, '#f3f2ee'); g.addColorStop(0.62, '#d8d6d0'); g.addColorStop(1, '#75726c');
      x.fillStyle = g; x.fillRect(u, y, 2.2, step);
    }
    ctNoise(x, W, H, 12);
  });
}
/* spatola dentata: lama con i denti sul bordo (alfa) */
function ctTeethCanvas() {
  return ctCanvas(256, 96, (x, W, H) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#000'; const n = 26, s = W / n;
    for (let k = 0; k < n; k++) { x.beginPath(); x.moveTo(k * s + s * 0.15, H); x.lineTo(k * s + s * 0.5, H - 9); x.lineTo(k * s + s * 0.85, H); x.fill(); }
  });
}
/* texture da un disegno: i pixel si copiano subito (il browser può svuotare le tele che non sono nella pagina) */
function ctTex(cv, rep) {
  const T3 = window.THREE, w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) d.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);   // righe dal basso: v = 0 sotto
  const tx = new T3.DataTexture(d, w, h, T3.RGBAFormat);
  Object.assign(tx, { magFilter: T3.LinearFilter, minFilter: T3.LinearMipmapLinearFilter, generateMipmaps: true, encoding: T3.sRGBEncoding, anisotropy: CT.aniso || 1, needsUpdate: true });
  if (rep) tx.wrapS = tx.wrapT = T3.RepeatWrapping;
  cv.width = cv.height = 0; CT.texs.push(tx);
  return tx;
}
function ctShadowCanvas() {
  return ctCanvas(256, 256, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(40,36,30,.42)'); g.addColorStop(0.55, 'rgba(40,36,30,.16)'); g.addColorStop(1, 'rgba(40,36,30,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
}

/* ── apertura ── */
async function cantiere(cid) {
  const c = comps[cid];
  if (!c || !DISP[c.disp] || DISP[c.disp].mode !== 'box') return;
  if (![0, 1, 2, 3].some(i => boxHas(c, i))) { toast('Scegli prima i materiali del box'); return; }
  ctClose();
  const host = document.fullscreenElement || document.body;   // nel tour a schermo intero: dentro lo schermo intero
  host.insertAdjacentHTML('beforeend', `<div id="cantiere"><div class="cn-load">Preparo il cantiere…</div>
    <div class="cn-tags"></div>
    <div class="cn-top"><div class="cn-title"><b>${esc(c.name)}</b><span>Costruzione del box · ${boxOf(c).L} × ${boxOf(c).P} cm</span></div>
      <div class="cn-btns"><button data-a="play" title="Pausa / continua"></button><button data-a="fast" title="Più veloce">2×</button>
        <button data-a="again" title="Da capo"><svg class="ic"><use href="#i-undo"/></svg><span class="lb">Da capo</span></button><button data-a="end" title="Vai alla fine"><span class="lb">Finito</span> ⏭</button>
        <button data-a="x" title="Chiudi (Esc)">✕</button></div></div>
    <div class="cn-step"><small></small><b></b><div class="cn-bar"><i></i></div></div></div>`);
  const el = document.getElementById('cantiere');
  el.querySelectorAll('.cn-btns button').forEach(b => b.onclick = ev => { ev.stopPropagation(); ctButton(b.dataset.a); });
  try { await loadThree(); } catch (e) { toast('Il 3D non è disponibile (three.js non raggiungibile)'); ctClose(); return; }
  if (!document.getElementById('cantiere')) return;
  try { await ctBuild(c, el); } catch (e) { console.error(e); toast('Non riesco a costruire il box: ' + e.message); ctClose(); return; }
  el.querySelector('.cn-load').remove();
  ctRestart();
}
function ctClose() {
  const el = document.getElementById('cantiere');
  cancelAnimationFrame(CT.raf); CT.raf = 0; CT.on = false;
  if (CT.ro) { CT.ro.disconnect(); CT.ro = null; }
  if (CT.scene) CT.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
  (CT.texs || []).forEach(t => t.dispose());
  if (CT.rdr) { CT.rdr.dispose(); if (CT.rdr.forceContextLoss) CT.rdr.forceContextLoss(); }
  Object.assign(CT, { scene: null, rdr: null, texs: [], tl: null, tags: null, camNow: null, camTo: null, capNow: null });
  if (el) el.remove();
}
function ctButton(a) {
  if (a === 'x') return ctClose();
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
window.addEventListener('keydown', e => {
  if (!document.getElementById('cantiere')) return;
  if (e.key === 'Escape') { ctClose(); e.preventDefault(); e.stopImmediatePropagation(); }
  else if (e.key === ' ') { ctButton('play'); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

/* ── il box: pavimento tagliato, muri, superfici da posare ── */
async function ctBuild(c, el) {
  const T3 = window.THREE, b = boxOf(c), { L, P, H, P2, P3 } = b, t = BOX_T, has = i => boxHas(c, i);
  const wl = has(2), wr = has(3), x0 = wl ? -t : 0, x1 = L + (wr ? t : 0), zf = Math.max(P, wl ? P2 : 0, wr ? P3 : 0);
  const yb = has(1) ? CT_GLUE + CT_TILE : 0, WH = H + BOX_BAND + yb;   // le pareti si posano sopra il pavimento finito
  const rdr = CT.rdr = new T3.WebGLRenderer({ antialias: true, alpha: true });
  rdr.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); rdr.outputEncoding = T3.sRGBEncoding;
  rdr.shadowMap.enabled = true; rdr.shadowMap.type = T3.PCFSoftShadowMap;
  el.insertBefore(rdr.domElement, el.firstChild);
  const scene = CT.scene = new T3.Scene(); CT.texs = [];
  const aniso = CT.aniso = rdr.capabilities.getMaxAnisotropy(), ctex = ctTex;
  const std = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: 0.92, metalness: 0, side: T3.DoubleSide }, o));
  const M = {
    sect: std({ map: ctex(ctSectionCanvas(), true) }), screed: std({ map: ctex(ctScreedCanvas(), true) }),
    rough: std({ map: ctex(ctPlasterCanvas(false), true) }), white: std({ map: ctex(ctPlasterCanvas(true), true) }),
    brickU: std({ map: ctex(ctBrickCanvas(false), true) }), brickV: std({ map: ctex(ctBrickCanvas(true), true) }),
    under: std({ color: new T3.Color('#6d6a65') }),
  };
  const glueTex = ctex(ctGlueCanvas(), true);
  const V = (x, y, z) => new T3.Vector3(x, y, z);
  /* un rettangolo: angolo o, lati u (w cm) e v (h cm); la texture si ripete ogni su × sv cm */
  const quad = (o, u, v, w, h, mat, su = w, sv = h, shadow = true) => {
    const g = new T3.BufferGeometry(), p = [o, o.clone().addScaledVector(u, w), o.clone().addScaledVector(v, h), o.clone().addScaledVector(u, w).addScaledVector(v, h)];
    g.setAttribute('position', new T3.Float32BufferAttribute(p.flatMap(q => [q.x, q.y, q.z]), 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute([0, 0, w / su, 0, 0, h / sv, w / su, h / sv], 2));
    g.setIndex([0, 1, 2, 2, 1, 3]); g.computeVertexNormals();
    const m = new T3.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
  };
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nX = V(-1, 0, 0), nZ = V(0, 0, -1);
  // pavimento tagliato: sopra il massetto (si vede finché non c'è il pavimento), ai lati gli strati, sotto la soletta
  const zb = -t, D = zf - zb, Wd = x1 - x0;
  quad(V(x0, 0, zb), X, Z, Wd, D, M.screed, 100, 100);
  quad(V(x0, -CT_SLAB, zf), X, Y, Wd, CT_SLAB, M.sect, 100, CT_SLAB);            // davanti
  quad(V(x0, -CT_SLAB, zb), X, Y, Wd, CT_SLAB, M.sect, 100, CT_SLAB);            // dietro
  quad(V(x0, -CT_SLAB, zb), Z, Y, D, CT_SLAB, M.sect, 100, CT_SLAB);             // a sinistra
  quad(V(x1, -CT_SLAB, zb), Z, Y, D, CT_SLAB, M.sect, 100, CT_SLAB);             // a destra
  quad(V(x0, -CT_SLAB, zb), X, Z, Wd, D, M.under, Wd, D);
  // muri in laterizio intonacati: dentro intonaco grezzo (dove va la colla), fuori bianco, sopra e in testa il taglio
  const wall = (o, u, len, n, inner) => {                 // o = angolo in basso sul filo interno, u lungo il muro, n verso l'interno del box
    const back = o.clone().addScaledVector(n, -t);
    quad(o, u, Y, len, WH, inner ? M.rough : M.white, 100, 100);
    quad(back, u, Y, len, WH, M.white, 100, 100);
    quad(back.clone().setY(WH), u, n, len, t, M.brickU, 50, t);
    quad(back, n, Y, t, WH, M.brickV, t, 50);
    quad(back.clone().addScaledVector(u, len), n, Y, t, WH, M.brickV, t, 50);
  };
  wall(V(x0, 0, 0), X, x1 - x0, Z, true);
  if (wl) wall(V(0, 0, P2), nZ, P2, X, true);
  if (wr) wall(V(L, 0, 0), Z, P3, nX, true);
  // ombra morbida sotto il box sospeso
  const sh = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: ctex(ctShadowCanvas()), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(Wd * 1.5, D * 1.6, 1); sh.position.set((x0 + x1) / 2, -CT_SLAB - Math.max(70, Math.max(Wd, WH) * 0.28), (zb + zf) / 2); scene.add(sh);
  // luci
  scene.add(new T3.HemisphereLight(0xffffff, 0xb9b2a5, 0.66));
  const R = Math.hypot(Wd, WH + CT_SLAB, D) / 2, ctr = V((x0 + x1) / 2, (WH - CT_SLAB) / 2, (zb + zf) / 2);
  const sun = new T3.DirectionalLight(0xfff3e4, 0.62); sun.position.copy(ctr).add(V(-0.55 * R * 2, 1.6 * R * 2, 1.1 * R * 2)); sun.target.position.copy(ctr);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -R * 1.3, right: R * 1.3, top: R * 1.3, bottom: -R * 1.3, near: 1, far: R * 8 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.4; scene.add(sun, sun.target);
  const fill = new T3.DirectionalLight(0xe8eefc, 0.22); fill.position.copy(ctr).add(V(R * 2, R, R * 1.5)); scene.add(fill);
  CT.ctr = ctr; CT.R = R;
  CT.cam = new T3.PerspectiveCamera(32, 1, 2, R * 40);
  CT.geo = { x0, x1, zb, zf, yb, WH, L, P, H };

  /* le superfici da posare: pavimento, fondo, sinistra, destra (con le fasce), ognuna col suo sistema di riferimento */
  const FR = [
    { i: 1, name: 'pavimento', W: L, H: P, O: V(0, 0, 0), U: X, Vd: Z, N: Y, bottom: false, right: false },
    { i: 0, name: 'parete di fondo', W: L, H, O: V(0, H + yb, 0), U: X, Vd: V(0, -1, 0), N: Z, bottom: true, right: false },
    { i: 2, name: 'parete sinistra', W: P2, H, O: V(0, H + yb, P2), U: nZ, Vd: V(0, -1, 0), N: X, bottom: true, right: true },
    { i: 3, name: 'parete destra', W: P3, H, O: V(L, H + yb, 0), U: Z, Vd: V(0, -1, 0), N: nX, bottom: true, right: false },
  ].filter(f => has(f.i));
  const loader = new T3.TextureLoader(), texOf = {}, waits = [];
  const photo = url => {
    if (!texOf[url]) {
      const tx = loader.load(url, () => {}, undefined, () => {}); tx.encoding = T3.sRGBEncoding; tx.anisotropy = aniso; CT.texs.push(tx);
      texOf[url] = tx; waits.push(new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = url; }));
    }
    return texOf[url];
  };
  const tl = [];                                         // cosa succede e quando (secondi)
  let T = 0;
  const step = (txt, sub, dur, cam) => { tl.push({ k: 'cap', t0: T, txt, sub, cam }); T += dur; };
  step('Il massetto', 'Pavimento tagliato: massetto, isolante e soletta · muri in laterizio intonacati', 2.6, { az: 34, el: 16, d: 1 });
  FR.forEach(f => {
    const bands = f.i === 1 ? [{ s: 1, x: 0, w: L, n: 0 }] : boxBands(c, f.i, f.W);
    // la colla: a strisce larghe come la spatola, sul pavimento dal fondo verso il davanti, sulle pareti da sotto
    const n = Math.ceil(f.H / CT_STRIP - 1e-6), sd = Math.max(0.3, Math.min(0.85, 5.2 / n - 0.16)), strips = [];
    step(f.i === 1 ? 'Colla sul pavimento' : 'Colla sulla ' + f.name, 'Stesa con la spatola dentata, una striscia dopo l\'altra', 0.35, ctCamFor(f.i));
    for (let k = 0; k < n; k++) {
      const a = f.i === 1 ? k * CT_STRIP : Math.max(0, f.H - (k + 1) * CT_STRIP), w = Math.min(CT_STRIP, f.i === 1 ? f.H - a : f.H - k * CT_STRIP);
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(new Float32Array(8), 2)); g.setIndex([0, 1, 2, 2, 1, 3]);
      const m = new T3.Mesh(g, std({ map: glueTex, roughness: 0.95 })); m.receiveShadow = true; m.visible = false; scene.add(m);
      const s = { k: 'glue', f, m, a, w, t0: T, dur: sd, len: f.W }; strips.push(s); tl.push(s);
      T += sd + 0.16;
    }
    tl.push({ k: 'trowel', f, strips, t0: strips[0].t0 - 0.35, t1: T + 0.2 });
    T += 0.45;
    // le piastrelle: pezzo per pezzo, dal fondo (pavimento) o da sotto (pareti), dall'angolo
    const tiles = [];
    bands.forEach(p => {
      const ps = boxSurfacePosa(c, p.s, f.bottom, f.i === 1 ? false : boxBandRight(p, f.W, f.right), p.n); if (!ps) return;
      const { s, lay, grout } = ps, D0 = (lay.st && f.i !== 1) ? BOX_OFF : 0;
      const list = posaPieceList(s, p.w, f.H, lay, ps.B, ps.R, ps.hash, 700);
      const tint = backTint(s), body = std({ color: new T3.Color(tint ? `rgb(${tint.split(',').map(v => Math.round(v * 0.82)).join(',')})` : '#cfc8bb'), roughness: 0.8, side: T3.FrontSide });
      const url = list ? list.url : (hasPhoto(s) ? imgFor(photoKey(s)) : null);
      const face = url ? std({ map: photo(url), roughness: 0.55, side: T3.FrontSide }) : null;
      if (!f.grout) f.grout = grout;
      const place = (w, h, cx, cy, uvf, mat) => {          // un pezzo w × h col centro in (cx, cy) sulla superficie
        const g = new T3.BoxGeometry(w, h, CT_TILE), uv = g.attributes.uv, pos = g.attributes.position;
        for (let v = 16; v < 20; v++) { const q = uvf(pos.getX(v), -pos.getY(v)); uv.setXY(v, q[0], q[1]); }
        const m = new T3.Mesh(g, [body, body, body, body, mat, body]); m.castShadow = true; m.receiveShadow = true;
        const ctrW = f.O.clone().addScaledVector(f.U, p.x + cx).addScaledVector(f.Vd, cy).addScaledVector(f.N, D0 + CT_GLUE + CT_TILE / 2);
        m.matrixAutoUpdate = false; m.userData.base = new T3.Matrix4().makeBasis(f.U, f.Vd.clone().negate(), f.N).setPosition(ctrW);
        m.visible = false; scene.add(m); tiles.push({ m, cx: p.x + cx, cy });
      };
      if (list) {
        const g = lay.cont ? 0 : BOX_GAP / 2;
        list.ps.forEach(q => {
          const mat = face || std({ color: new T3.Color(rgb(placeholderRGB(s), (ps.hash(q.k, q.r) % 15) - 7)), roughness: 0.5, side: T3.FrontSide });
          place(q.w - 2 * g, q.h - 2 * g, q.x + q.w / 2, q.y + q.h / 2, ctPieceUV(q, lay, list.turn, g), mat);
        });
      } else {
        // formati piccolissimi (mosaici): una fila alla volta, la foto ripetuta
        const rt = face && photo(url).clone(); if (rt) { rt.wrapS = rt.wrapT = T3.RepeatWrapping; rt.needsUpdate = true; CT.texs.push(rt); }
        const rm = rt ? std({ map: rt, roughness: 0.42, side: T3.FrontSide }) : std({ color: new T3.Color(rgb(placeholderRGB(s), 0)), side: T3.FrontSide });
        for (let y = 0; y < f.H - 0.01; y += lay.th) {
          const h = Math.min(lay.th, f.H - y), yy = f.bottom ? f.H - y - h : y;
          place(p.w, h, p.w / 2, yy + h / 2, (lx, ly) => [(lx + p.w / 2) / lay.tw, 1 - (ly + h / 2) / lay.th], rm);
        }
      }
    });
    if (!tiles.length) return;
    // ordine di posa: dal fondo verso il davanti (pavimento), da sotto in su (pareti); nella fila dall'angolo
    tiles.sort((a, b) => f.i === 1 ? (a.cy - b.cy) || (a.cx - b.cx) : (b.cy - a.cy) || (f.right ? b.cx - a.cx : a.cx - b.cx));
    const rows = []; tiles.forEach(o => { const r = rows.find(r => Math.abs(r.y - o.cy) < 1); if (r) r.l.push(o); else rows.push({ y: o.cy, l: [o] }); });
    const dt = Math.max(0.025, Math.min(0.24, 4.6 / tiles.length));
    step(f.i === 1 ? 'Posa del pavimento' : 'Posa della ' + f.name, `${tiles.length} pezzi, ognuno premuto sulla colla`, 0.01, ctCamFor(f.i));
    T -= 0.01;
    tiles.forEach((o, j) => tl.push({ k: 'tile', f, m: o.m, t0: T + j * dt, dur: 0.5 }));
    T += tiles.length * dt + 0.6;
  });
  // stucco nelle fughe: copre la colla che si vede tra i pezzi
  if (FR.length) {
    step('Stucco nelle fughe', 'Le fughe si riempiono e il box è finito', 0.01, { az: 30, el: 26, d: 1 });
    T -= 0.01;
    FR.forEach(f => {
      const col = new T3.Color(f.grout || '#a9a49b'), mat = std({ color: col, roughness: 0.9, transparent: true, opacity: 0 });
      const o = f.O.clone().addScaledVector(f.N, CT_GLUE + CT_TILE - 0.25);
      const m = quad(o, f.U, f.Vd, f.W, f.H, mat, f.W, f.H, false); m.visible = false;
      tl.push({ k: 'grout', m, t0: T, dur: 1.6 });
    });
    T += 2;
  }
  step('Finito', `${c.name} · trascina per girarlo, rotella per avvicinarti`, 0.01, { az: 30, el: 24, d: 1, spin: true });
  CT.tl = tl; CT.T = T; CT.trowel = ctTrowel(T3, scene); CT.speed = 1; CT.on = true;
  // etichette degli strati sulla sezione davanti
  const tags = el.querySelector('.cn-tags');
  const tagDef = [['Piastrella', '', yb ? CT_GLUE + CT_TILE / 2 : null], ['Colla', '', yb ? CT_GLUE / 2 : null]];
  let y = 0; CT_LAYERS.forEach(([n, th, d]) => { tagDef.push([n, `${th} cm · ${d}`, -(y + th / 2)]); y += th; });
  CT.tags = tagDef.filter(d => d[2] != null).map(([n, d, yy]) => { const e = document.createElement('div'); e.className = 'cn-tag'; e.innerHTML = `${n}${d ? ` <em>${d}</em>` : ''}`; tags.appendChild(e); return { e, y: yy, n }; });
  await Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 6000))]);
  ctBind(rdr.domElement);
  CT.ro = new ResizeObserver(() => ctResize()); CT.ro.observe(el); ctResize();
}
/* telecamera di ogni fase (az = giro intorno, el = da quanto in alto, gradi) */
function ctCamFor(i) { return [{ az: 14, el: 16, d: 0.95 }, { az: 28, el: 36, d: 0.95 }, { az: 42, el: 16, d: 0.95 }, { az: -42, el: 16, d: 0.95 }][i]; }
/* coordinate nella foto di un punto del pezzo (lx, ly dal centro, y verso il basso), come il CSS di posaPiecesHTML:
   foto girata di 90° (turn), grafica girata o specchiata (q.v), pezzo tagliato (la sua parte di foto) */
function ctPieceUV(q, lay, turn, g) {
  const { tw, th, cont } = lay, w = q.w - 2 * g, h = q.h - 2 * g, fx = q.w / tw, fy = q.h / th;
  const [ew, eh, sx, sy] = turn ? [h, w, fy, fx] : [w, h, fx, fy];
  const [a, b, c, d] = mmul(turn ? BOX_M['rotate(90deg)'] : [1, 0, 0, 1], BOX_M[q.v || '']);
  const ou = !cont ? 0 : turn ? q.oy / th : q.ox / tw, ov = !cont ? 0 : turn ? (tw - q.ox - w) / tw : q.oy / th;
  return (lx, ly) => { const ex = a * lx + c * ly + ew / 2, ey = b * lx + d * ly + eh / 2; return [ex / ew * sx + ou, 1 - (ey / eh * sy + ov)]; };
}
/* spatola dentata: lama d'acciaio coi denti e manico */
function ctTrowel(T3, scene) {
  const g = new T3.Group(), alpha = ctTex(ctTeethCanvas());
  alpha.encoding = T3.LinearEncoding;
  const steel = new T3.MeshStandardMaterial({ color: 0xd4d8dc, metalness: 0.35, roughness: 0.38, alphaMap: alpha, alphaTest: 0.5, side: T3.DoubleSide });
  const blade = new T3.Mesh(new T3.PlaneGeometry(38, 13), steel); blade.position.set(0, 6.5, 0); blade.castShadow = true;
  const handleM = new T3.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.6 });
  const brk = new T3.Mesh(new T3.BoxGeometry(4, 6, 0.8), steel.clone()); brk.material.alphaMap = null; brk.material.alphaTest = 0; brk.position.set(0, 14, 1);
  const hd = new T3.Mesh(new T3.CylinderGeometry(2.2, 2, 17, 16), handleM); hd.rotation.z = Math.PI / 2; hd.position.set(0, 18, 2); hd.castShadow = true;
  const cap = new T3.Mesh(new T3.SphereGeometry(2.2, 14, 10), new T3.MeshStandardMaterial({ color: 0xc0102a, roughness: 0.5 })); cap.position.set(8.5, 18, 2);
  g.add(blade, brk, hd, cap); g.visible = false; g.matrixAutoUpdate = false; scene.add(g);
  return g;
}

/* ── animazione ── */
const ctEase = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const ctOut = t => 1 - Math.pow(1 - t, 3);
function ctLoop(now) {
  CT.raf = 0;
  if (!CT.on || !document.getElementById('cantiere')) return;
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
      const p = Math.max(0, Math.min(1, (t - e.t0) / e.dur)); e.m.visible = p > 0;
      if (p > 0 && e.p !== p) { e.p = p; ctStrip(e, p * e.len); }
      continue;
    }
    if (e.k === 'trowel') { if (t >= e.t0 && t <= e.t1) tro = e; continue; }
    if (e.k === 'tile') {
      const p = Math.max(0, Math.min(1, (t - e.t0) / e.dur)), m = e.m; m.visible = p > 0;
      if (p > 0 && e.p !== p) {
        e.p = p; const k = ctOut(p), up = (1 - k) * 28, tilt = (1 - k) * 0.35;
        // arriva da davanti alla superficie, un po' inclinato, e si appoggia sulla colla
        m.matrix.copy(m.userData.base).multiply(new T3.Matrix4().makeTranslation(0, 0, up)).multiply(new T3.Matrix4().makeRotationX(tilt));
        m.matrixWorldNeedsUpdate = true;
      }
      continue;
    }
    if (e.k === 'grout') { const p = Math.max(0, Math.min(1, (t - e.t0) / e.dur)); e.m.visible = p > 0; e.m.material.opacity = p; }
  }
  // spatola
  const g = CT.trowel;
  g.visible = !!tro;
  if (tro) ctTrowelAt(tro, t);
  // didascalia, barra, telecamera
  const el = document.getElementById('cantiere');
  if (cap && CT.capNow !== cap) {
    CT.capNow = cap; el.querySelector('.cn-step small').textContent = cap.sub; el.querySelector('.cn-step b').textContent = cap.txt;
    if (cap.cam && !CT.manual) CT.camTo = Object.assign({}, cap.cam);
  }
  el.querySelector('.cn-bar i').style.width = (CT.T ? t / CT.T * 100 : 0).toFixed(1) + '%';
  ctCamUpdate(dt);
  // le etichette: Piastrella e Colla solo quando ci sono
  const fl = CT.tl.filter(e => e.k === 'tile' && e.f.i === 1), gl = CT.tl.filter(e => e.k === 'glue' && e.f.i === 1);
  const shown = { Piastrella: fl.some(e => e.p > 0), Colla: gl.some(e => e.p > 0) };
  ctTags(shown);
}
/* striscia di colla lunga l (cm) */
function ctStrip(e, l) {
  const f = e.f, o = f.O.clone().addScaledVector(f.Vd, e.a).addScaledVector(f.N, 0.3), U = f.U, Vd = f.Vd;
  const p = [o, o.clone().addScaledVector(U, l), o.clone().addScaledVector(Vd, e.w), o.clone().addScaledVector(U, l).addScaledVector(Vd, e.w)];
  const pos = e.m.geometry.attributes.position, uv = e.m.geometry.attributes.uv;
  p.forEach((q, i) => pos.setXYZ(i, q.x, q.y, q.z));
  [[0, 0], [l / CT_STRIP, 0], [0, e.w / CT_STRIP], [l / CT_STRIP, e.w / CT_STRIP]].forEach(([u, v], i) => uv.setXY(i, u, v));
  pos.needsUpdate = uv.needsUpdate = true; e.m.geometry.computeVertexNormals(); e.m.geometry.computeBoundingSphere();
}
/* dove sta la spatola al tempo t: sulla striscia che si sta stendendo, sollevata tra una striscia e l'altra */
function ctTrowelAt(e, t) {
  const T3 = window.THREE, f = e.f, S = e.strips;
  const pt = (s, u, lift) => f.O.clone().addScaledVector(f.Vd, s.a + s.w / 2).addScaledVector(f.U, u).addScaledVector(f.N, CT_GLUE + lift);
  let P;
  const i = S.findIndex(s => t < s.t0 + s.dur);
  if (i < 0) { const s = S[S.length - 1], k = ctOut(Math.min(1, (t - s.t0 - s.dur) / 0.35)); P = pt(s, s.len, k * 45); }
  else {
    const s = S[i];
    if (t >= s.t0) P = pt(s, (t - s.t0) / s.dur * s.len, 0);
    else if (i === 0) { const k = ctOut(Math.max(0, 1 - (s.t0 - t) / 0.35)); P = pt(s, 0, (1 - k) * 45); }
    else { const a = S[i - 1], k = ctEase(Math.max(0, Math.min(1, (t - a.t0 - a.dur) / (s.t0 - a.t0 - a.dur)))); P = pt(a, a.len, 0).lerp(pt(s, 0, 0), k).addScaledVector(f.N, Math.sin(k * Math.PI) * 9); }
  }
  // lama di traverso alla passata, inclinata di 60° all'indietro; i denti sulla colla
  const a = 60 * Math.PI / 180, up = f.N.clone().multiplyScalar(Math.sin(a)).addScaledVector(f.U, -Math.cos(a)), across = f.Vd.clone(), nz = across.clone().cross(up);
  CT.trowel.matrix.makeBasis(across, up, nz).setPosition(P); CT.trowel.matrixWorldNeedsUpdate = true;
}
/* telecamera: va verso quella della fase (finché non la giri tu), alla fine gira piano da sola */
function ctCamUpdate(dt) {
  if (!CT.camNow) CT.camNow = { az: 58, el: 34, d: 1.35 };
  const c = CT.camNow, to = CT.camTo || c, k = 1 - Math.pow(0.12, dt);
  if (!CT.manual) {
    if (to.spin) to.az = 30 + Math.sin(performance.now() / 4200) * 26;
    c.az += (to.az - c.az) * k; c.el += (to.el - c.el) * k; c.d += (to.d - c.d) * k;
  }
  const cam = CT.cam, el = document.getElementById('cantiere'), W = el.clientWidth, H = el.clientHeight;
  // distanza per vedere tutto il box (non troppo vicino): sfera che lo contiene nel campo più stretto
  const fv = cam.fov * Math.PI / 360, fh = Math.atan(Math.tan(fv) * W / H), dist = CT.R / Math.sin(Math.min(fv, fh)) * (W < H * 0.8 ? 1.08 : 1.3) * c.d;   // telefono in verticale: un po' più vicino
  const a = c.az * Math.PI / 180, e = c.el * Math.PI / 180, ctr = CT.ctr;
  cam.position.set(ctr.x + Math.sin(a) * Math.cos(e) * dist, ctr.y + Math.sin(e) * dist, ctr.z + Math.cos(a) * Math.cos(e) * dist);
  // il box un po' più in alto della scheda in basso
  cam.lookAt(ctr.x, ctr.y - CT.R * 0.27, ctr.z);
}
function ctResize() {
  const el = document.getElementById('cantiere'); if (!el || !CT.rdr) return;
  const W = el.clientWidth, H = el.clientHeight; CT.rdr.setSize(W, H, false); CT.cam.aspect = W / H; CT.cam.updateProjectionMatrix();
}
/* etichette degli strati: accanto all'angolo davanti a destra della sezione */
function ctTags(shown) {
  const el = document.getElementById('cantiere'); if (!el || !CT.tags) return;
  const g = CT.geo, cam = CT.cam, W = el.clientWidth, H = el.clientHeight, T3 = window.THREE;
  const at = x => { const v = new T3.Vector3(x, 0, g.zf).project(cam); return (v.x + 1) / 2 * W; };
  // dal lato della sezione che si vede di più; se a destra non c'è posto per le scritte, a sinistra
  const need = W < 600 ? 90 : 200, rr = W - at(g.x1), rl = at(g.x0);
  let right = Math.sin(CT.camNow.az * Math.PI / 180) >= 0;
  if (right ? rr < need : rl < need) right = rr >= rl;
  const x = right ? g.x1 : g.x0;
  let lastY = -1e9;
  CT.tags.forEach(o => {
    const v = new T3.Vector3(x, o.y, g.zf).project(cam);
    let sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H;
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
    CT.manual = true; CT.camNow.az = st.az - dx * 0.3; CT.camNow.el = Math.max(-10, Math.min(85, st.el + dy * 0.25));
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) st = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); CT.manual = true; CT.camNow.d = Math.max(0.35, Math.min(2.5, CT.camNow.d * (e.deltaY < 0 ? 0.9 : 1.1))); }, { passive: false });
}
