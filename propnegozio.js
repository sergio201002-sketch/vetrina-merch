'use strict';
/* ════════════════════════════════════════════════════════════
   PROPOSTA PDF DELLA PIANTA DEL NEGOZIO, come i progetti dell'ufficio tecnico (A3 orizzontale): copertina, pianta
   con le misure dei muri e l'altezza del soffitto, vista dall'alto con i nomi degli espositori e dei box, le viste 3D
   (quelle scelte con "Aggiungi questa vista"; se non ce ne sono, dall'ingresso e dagli angoli), la pianta con i
   girevoli aperti e una pagina per box con i prodotti numerati (le pagine della Proposta dei box, scheda.js).
   Le immagini sono il 3D veloce fotografato in grande (RoomGL.shot): per un momento la vista 3D si ingrandisce dietro
   al messaggio "Preparo la proposta", con le proporzioni del riquadro della pagina, e la telecamera è quella della
   camminata (cam.walk): dall'alto quasi senza prospettiva per le piante, in prospettiva per la vista con i nomi.
   Viste scelte: room.plan.shots = [{ x, z, y, yaw, pitch, f, cut } (camminata e tour) | { o: { yaw, tilt, zoom, px, pz } }]
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
.pp-shots { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
.pp-shots small { color: var(--mid); font-size: 11.5px; line-height: 1.4; }
.pp-chip { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: #fff; }
.pp-chip button { border: none; background: transparent; font-size: 12px; font-weight: 700; padding: 4px 8px; cursor: pointer; color: var(--dark); }
.pp-chip button:hover { background: #efeee9; }
.pp-chip button + button { border-left: 1px solid var(--border); color: var(--mid); padding: 4px 7px; }
.pp-who { width: 100%; box-sizing: border-box; border: 1px solid var(--border); border-radius: 8px; padding: 9px 10px; font: inherit; font-weight: 700; }
</style>`);

const PP_MAX = 12;                     // viste scelte al massimo
const PP_PR = RGL_PHONE ? 1.3 : 2;     // pixel delle immagini per ogni px della vista grande (1400 px): sul telefono meno, per la memoria
const PP_PLAN = [26, 31, 318, 240];    // riquadro delle piante nella pagina (x, y, larghezza, altezza in mm)
const PP_VIEW = [14.6, 34.4, 390.8, 229.6];
const PP_PINK = [230, 0, 126], PP_CYAN = [0, 160, 227];
const ppNoLamp = u => u.el.classList.contains('plamp');   // dall'alto i faretti a soffitto resterebbero sospesi nel vuoto

/* ── viste scelte per la proposta: quella che c'è adesso nel 3D (vista, camminata o tour) ── */
function plShotAdd() {
  if (!room || !room.plan) return;
  if (cam.focus) return toast('Chiudi prima il campione aperto');
  const S = room.plan.shots = room.plan.shots || [];
  if (S.length >= PP_MAX) return toast(`Ci sono già ${PP_MAX} viste per la proposta: togline una`);
  const k = cam.walk, r = v => Math.round(v * 10) / 10;
  if (k) {
    const low = window.TOUR && TOUR.on && !!ui.planLow && TOUR.mode === 'over';   // dal tour con i muri bassi: tutti tagliati
    S.push({ x: r(k.x), z: r(k.z), y: r(k.y != null ? k.y : PL_EYE), yaw: r(k.yaw), pitch: r(k.pitch), f: k.f || 0.85, cut: low ? 'all' : '' });
  } else S.push({ o: { yaw: r(cam.yaw), tilt: r(cam.tilt), zoom: cam.zoom || 1, px: r(cam.px || 0), pz: r(cam.pz || 0) } });
  saveRoom(); plPropRefresh();
  toast(`Vista ${S.length} aggiunta alla proposta PDF`);
}
function plShotGo(i) {
  const s = room && room.plan && (room.plan.shots || [])[i]; if (!s || (window.TOUR && TOUR.on)) return;
  cam.focus = null;
  if (s.o) { cam.walk = null; Object.assign(cam, s.o); applyCam(true); }
  else { cam.walk = { x: s.x, z: s.z, y: s.y, yaw: s.yaw, pitch: s.pitch, f: s.f }; applyCam(); }
  if (window.plWalkPlan) plWalkPlan();
}
function plShotDel(i) { const S = room.plan.shots || []; S.splice(i, 1); saveRoom(); plPropRefresh(); }
function plPropHTML() {
  const S = room.plan.shots || [];
  return `<h4>Proposta PDF</h4>
    <div class="s">Come i progetti dell'ufficio tecnico (A3): pianta con le misure, vista dall'alto con i nomi, viste 3D, girevoli aperti e i box con i prodotti.</div>
    <button class="btn red" onclick="plPropAsk()" style="width:100%;margin-bottom:6px"><svg class="ic"><use href="#i-clipboard"/></svg> Proposta PDF</button>
    <button class="btn" onclick="plShotAdd()" style="width:100%" title="La vista che c'è adesso nel 3D (anche camminando) diventa una pagina della proposta"><svg class="ic"><use href="#i-camera"/></svg> Aggiungi questa vista</button>
    <div class="pp-shots">${S.length ? S.map((s, i) => `<span class="pp-chip"><button onclick="plShotGo(${i})" title="Vai a questa vista">Vista ${i + 1}</button><button onclick="plShotDel(${i})" title="Togli questa vista">✕</button></span>`).join('')
      : `<small>Viste 3D: gira o cammina nel 3D e premi «Aggiungi questa vista» (anche dal tour). Senza, nel PDF ci sono quelle dall'ingresso e dagli angoli.</small>`}</div>`;
}
function plPropRefresh() { const el = document.getElementById('plPropSec'); if (el && room && room.plan) el.innerHTML = plPropHTML(); }

/* ── che cosa c'è nel negozio ── */
const ppMain = () => room.items.filter(it => !isUpper(it) && DISP[it.disp]);
const ppSwings = () => ppMain().filter(it => DISP[it.disp].mode === 'swing' && comps[it.comp] && DISP[it.disp].geo && DISP[it.disp].geo.ext);
function ppBoxes() {   // in giro dall'ingresso, come le tappe del tour; un box messo due volte, una pagina sola
  const order = window.tourStops ? tourStops().map(s => s.it) : ppMain();
  return [...new Map(propBoxes(order.filter(it => DISP[it.disp].mode === 'box').map(it => comps[it.comp])).map(c => [c.id, c])).values()];
}

/* ── finestra prima del PDF: nome in copertina e pagine ── */
function plPropAsk() {
  if (!room || !room.plan) return;
  if (window.TOUR && TOUR.on) tourEnd();
  const o = Object.assign({ plan: 1, top: 1, views: 1, swing: 1, box: 1, full: 0 }, ui.propPl || {});
  const S = room.plan.shots || [], sw = ppSwings(), bx = ppBoxes(), cl = clients[room.client];
  const row = (k, t, d, off) => `<label class="sch-one"${off ? ' style="opacity:.45"' : ''}><input type="checkbox" data-k="${k}"${o[k] && !off ? ' checked' : ''}${off ? ' disabled' : ''}>
    <span><b>${t}</b><br><small>${d}</small></span></label>`;
  let m = document.getElementById('ppAsk'); if (m) m.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="modal open" id="ppAsk" style="z-index:280"><div class="mbox" style="max-width:480px;width:calc(100vw - 32px)">
    <div class="mhead"><h3><svg class="ic"><use href="#i-clipboard"/></svg> Proposta PDF · ${esc(room.name)}</h3></div>
    <div style="padding:6px 18px 18px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 120px);overflow:auto">
      <div class="sch-t">Nome in copertina</div>
      <input class="pp-who" id="ppWho" value="${esc(cl ? cl.name : room.name)}">
      <div class="sch-t">Pagine</div>
      ${row('plan', 'Pianta con le misure', "Dall'alto, con le misure dei muri da muro a muro e l'altezza del soffitto")}
      ${row('top', "Vista dall'alto con i nomi", 'In prospettiva, con il nome di ogni espositore e di ogni box')}
      ${row('views', 'Viste 3D', S.length ? (S.length === 1 ? 'La vista che hai scelto' : `Le ${S.length} viste che hai scelto, una per pagina`) : "Dall'ingresso e dagli angoli del negozio (le tue: «Aggiungi questa vista» nel 3D o nel tour)")}
      ${row('swing', sw.length > 1 ? 'Girevoli aperti' : 'Girevole aperto', sw.length ? `La pianta con ${sw.length > 1 ? `i ${sw.length} girevoli aperti` : 'il girevole aperto'} e quanto spazio prende${sw.length > 1 ? 'no' : ''}` : 'Nel negozio non ci sono girevoli', !sw.length)}
      ${row('box', 'Box con i prodotti', bx.length ? `${bx.length === 1 ? 'Il box' : `I ${bx.length} box`}: render con i numeri sulle superfici e l'elenco dei prodotti` : 'Nel negozio non ci sono box con i materiali', !bx.length)}
      ${row('full', 'Box: anche viste e misure', 'Per ogni box altre 3 pagine: viste, pianta e vista frontale con le quote', !bx.length)}
      <button class="btn red" id="ppGo" style="justify-content:center;padding:12px"><svg class="ic"><use href="#i-download"/></svg> Crea il PDF</button>
      <button class="btn" id="ppNo">Annulla</button></div></div></div>`);
  m = document.getElementById('ppAsk');
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  m.querySelector('#ppNo').onclick = () => m.remove();
  m.querySelector('#ppGo').onclick = () => {
    const c = {}; m.querySelectorAll('input[data-k]').forEach(i => { if (!i.disabled) c[i.dataset.k] = i.checked ? 1 : 0; });
    ui.propPl = Object.assign({}, ui.propPl || {}, c); saveUI();
    const who = m.querySelector('#ppWho').value.trim(), x = Object.assign({}, o, c);
    m.remove();
    plPropExport(Object.assign(x, { who, swing: !!(sw.length && x.swing), box: !!(bx.length && x.box), full: !!(bx.length && x.box && x.full) }));
  };
}

/* ── telecamera per le foto ── */
/* la vista 3D grande per un momento, con le proporzioni del riquadro della pagina (dietro al messaggio) */
function ppBox(box, aspect) {
  const L = 1400, W = Math.round(aspect >= 1 ? L : L * aspect), H = Math.round(aspect >= 1 ? L / aspect : L);
  Object.assign(box.style, { position: 'fixed', left: '0px', top: '0px', width: W + 'px', height: H + 'px', flex: 'none', zIndex: '590', maxWidth: 'none', maxHeight: 'none', minHeight: '0px' });
  return { W, H };
}
/* dall'alto davanti al negozio, inclinata di phi gradi (90 = dritta giù); f = obiettivo (8: quasi senza prospettiva) */
const ppOver = (phi, f, cut) => R => { const p = phi * Math.PI / 180; return { x: room.w / 2, z: room.d / 2 + R * Math.cos(p), y: R * Math.sin(p), yaw: 0, pitch: -phi, f, cut }; };
/* distanza che fa stare tutto il negozio nell'immagine W × H (margini mx, my in frazione): stessi calcoli del 3D (planCam) */
function ppFit(pose, W, H, mx, my) {
  const C = []; for (const x of [0, room.w]) for (const z of [0, room.d]) for (const y of [0, -room.h]) C.push([x, y, z]);
  const fits = R => {
    const p = pose(R), P = Math.max(260, Math.round(H * p.f)), m = new DOMMatrix(`rotateX(${p.pitch}deg) rotateY(${p.yaw}deg)`);
    return C.every(([x, y, z]) => {
      const v = m.transformPoint(new DOMPoint(x - p.x, y + p.y, z - p.z)); if (v.z > -5) return false;
      const sx = v.x * P / -v.z + W / 2, sy = v.y * P / -v.z + H / 2;
      return sx > W * mx && sx < W * (1 - mx) && sy > H * my && sy < H * (1 - my);
    });
  };
  let lo = 50, hi = 400000;
  if (fits(hi)) for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  return pose(hi);
}
/* foto: telecamera al suo posto, foto delle facce arrivate, poi l'immagine grande */
async function ppSnap(pose, pts, hide) {
  cam.focus = null;
  if (pose.o) { cam.walk = null; Object.assign(cam, pose.o); } else cam.walk = Object.assign({}, pose);
  applyCam();
  for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 90)); await Promise.all(Object.values(RoomGL.imgCache)); }
  return RoomGL.shot(PP_PR, pts || [], hide);
}

/* ── le foto ── */
/* misure della pianta: per ogni muro del perimetro la lunghezza da muro a muro, fuori dal negozio; le scritte della pianta */
function ppPlanMarks() {
  const info = plInfo || plTopology(), J = plJoints(), mk = { pts: [], dims: [], notes: [], open: [] };
  const add = (x, z) => mk.pts.push([x, 0, z]) - 1;
  room.plan.walls.forEach(w => {
    if (info.poly && !info.perim.has(w.id)) return;
    const g = plG(w), L = plIn(w, J); if (L < 40) return;
    const n = info.nin[w.id] || [g.nx, g.nz], sa = J[w.id].a.o / 2, sb = g.L - J[w.id].b.o / 2;
    const P = (s, off) => [w.x1 + g.ux * s - n[0] * off, w.z1 + g.uz * s - n[1] * off];   // off > 0: verso fuori
    const a = P(sa, w.t / 2), b = P(sb, w.t / 2), c = P(sa, w.t / 2 + 100);
    mk.dims.push({ a: add(...a), b: add(...b), out: add(...c), v: L });
  });
  room.plan.texts.forEach(t => { if (t.s && t.s.trim()) mk.notes.push({ i: add(t.x, t.z), s: t.s.trim() }); });
  return mk;
}
async function ppShotPlan(box) {
  const { W, H } = ppBox(box, PP_PLAN[2] / PP_PLAN[3]), mk = ppPlanMarks();
  const s = await ppSnap(ppFit(ppOver(90, 8, ''), W, H, 0.1, 0.1), mk.pts, ppNoLamp);
  if (s) s.marks = mk; return s;
}
/* i nomi: box (BOX + nome o serie) ed espositori (quelli impilati insieme, come nei progetti) */
function ppLabelItems() {
  return ppMain().map(it => {
    const d = DISP[it.disp], c = comps[it.comp], st = [it, ...stackedAbove(it)];
    let lines;
    if (d.mode === 'box') {
      const keys = c ? propProducts(c) : [], t = c ? (keys.length ? propBoxTitle(c, keys).title : c.name.toUpperCase()) : '';
      lines = ['BOX', t.replace(/^BOX\b\s*/, '')].filter(Boolean);
    } else {
      lines = st.map(o => { const dd = DISP[o.disp]; return (dd.name + (st.length > 1 && dd.system ? (isUpper(o) ? ' superiore' : ' inferiore') : '')).toUpperCase(); });
      if (lines.length > 1) lines = lines.map(l => '-' + l);
    }
    const top = Math.max(...st.map(o => elevY(o) + ((roomModels[o.id] || (roomModels[o.id] = roomModel(o))).H || 100)));
    return { lines, p: [it.x, d.mode === 'box' ? 0 : -top, it.z] };
  });
}
/* larghezza / altezza del negozio visto dalla telecamera p in una vista W × H */
function ppSpan(p, W, H) {
  const P = Math.max(260, Math.round(H * p.f)), m = new DOMMatrix(`rotateX(${p.pitch}deg) rotateY(${p.yaw}deg)`), xs = [], ys = [];
  for (const x of [0, room.w]) for (const z of [0, room.d]) for (const y of [0, -room.h]) { const v = m.transformPoint(new DOMPoint(x - p.x, y + p.y, z - p.z)); xs.push(v.x * P / -v.z); ys.push(v.y * P / -v.z); }
  return (Math.max(...xs) - Math.min(...xs)) / Math.max(1, Math.max(...ys) - Math.min(...ys));
}
/* vista con i nomi: il riquadro con le proporzioni del negozio visto così, più grande possibile, e le scritte ai lati */
async function ppShotTop(box) {
  const pose = ppOver(68, 0.85, 'front'), L = ppLabelItems();
  let a = 1.4, A, p;
  for (let k = 0; k < 3; k++) {
    A = a >= 272 / 240 ? [74, 30 + (240 - 272 / a) / 2, 272, 272 / a] : [210 - 120 * a, 30, 240 * a, 240];
    const { W, H } = ppBox(box, A[2] / A[3]); p = ppFit(pose, W, H, 0.03, 0.03); a = ppSpan(p, W, H);
  }
  const s = await ppSnap(p, L.map(l => l.p), ppNoLamp);
  if (s) { s.labels = L; s.area = A; } return s;
}
/* viste 3D: quelle scelte, se no dall'ingresso, dagli angoli e da metà dei muri (verso il centro, all'altezza degli occhi).
   Un posto va bene se non è dentro (o dietro) un espositore o un box e davanti all'obiettivo, per un metro e mezzo, è libero */
function ppViews() {
  const S = room.plan.shots || [];
  if (S.length) return S.map(s => s.o ? { o: s.o } : { x: s.x, z: s.z, y: s.y, yaw: s.yaw, pitch: s.pitch, f: s.f, cut: s.cut || '' });
  const e = plEntrance(), out = [{ x: e.x, z: e.z, y: PL_EYE, yaw: e.yaw, pitch: -7, f: TOUR_F_IN }];
  const info = plInfo || plTopology(), J = plJoints(), poly = info.poly || [[0, 0], [room.w, 0], [room.w, room.d], [0, room.d]];
  const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length, cz = poly.reduce((t, p) => t + p[1], 0) / poly.length;
  const inItem = (x, z, m) => room.items.some(it => { if (elevY(it) > 150) return false; const q = extOf(it); return Math.abs(x - it.x) < q.hx + m && Math.abs(z - it.z) < q.hz + m; });
  const clear = (x, z, yaw) => {
    if (!plPip(x, z, poly) || inItem(x, z, 35) || plBlocked(x, z, J)) return false;
    for (const da of [-24, 0, 24]) { const a = (yaw + da) * Math.PI / 180; for (let d = 40; d <= 160; d += 20) { const px = x + Math.sin(a) * d, pz = z - Math.cos(a) * d; if (inItem(px, pz, 0) || plBlocked(px, pz, J)) return false; } }
    return true;
  };
  const spot = (px, pz, steps) => {
    for (const s of steps) {
      const dx = cx - px, dz = cz - pz, L = Math.hypot(dx, dz) || 1, x = px + dx / L * s, z = pz + dz / L * s, yaw = Math.atan2(cx - x, -(cz - z)) * 180 / Math.PI;
      if (clear(x, z, yaw)) return { x, z, L, yaw };
    }
    return null;
  };
  const corners = poly.map(([px, pz]) => spot(px, pz, [70, 100, 140, 190, 250])).filter(Boolean).sort((a, b) => b.L - a.L);
  const mids = room.plan.walls.filter(w => info.perim.has(w.id) && plG(w).L > 300).map(w => spot((w.x1 + w.x2) / 2, (w.z1 + w.z2) / 2, [90, 130, 180])).filter(Boolean);
  corners.concat(mids).forEach(c => {
    if (out.length < 5 && out.every(o => Math.hypot(o.x - c.x, o.z - c.z) > 260)) out.push({ x: c.x, z: c.z, y: PL_EYE, yaw: c.yaw, pitch: -8, f: TOUR_F_IN });
  });
  return out;
}
/* girevoli aperti: il carrello di mezzo fuori, a tavolo se si può, e la quota dello spazio che prendono da aperti */
async function ppShotSwing(box, sw) {
  const { W, H } = ppBox(box, PP_PLAN[2] / PP_PLAN[3]), mk = { pts: [], dims: [], notes: [], open: [] }, keep = [];
  const add = p => mk.pts.push([p.x, 0, p.z]) - 1;
  const set = (e, tf) => { keep.push([e, e.style.transform, e.style.transition]); e.style.transition = 'none'; e.style.transform = tf; };
  sw.forEach(it => {
    const d = DISP[it.disp], g = swingDims(d, comps[it.comp], 1), root = itemEl(it.id); if (!root) return;
    const h = Math.floor(g.L / 2);
    root.querySelectorAll('.holder').forEach(e => {
      const k = +e.dataset.h, out = k === h, pn = e.querySelector('.panel');
      set(e, `translate3d(${g.x0 + (out ? g.travel : 0)}px,0,${swingZ(g, k)}px)`);
      if (pn) set(pn, out && !d.noTable ? 'rotateX(90deg)' : 'rotateX(0deg)');
    });
    const m = roomModels[it.id] || (roomModels[it.id] = roomModel(it)), tot = d.geo.ext * m.P / d.geo.w, lx = m.L / 2;
    mk.open.push({ a: add(tourLoc(it, lx, -m.P / 2)), b: add(tourLoc(it, lx, -m.P / 2 + tot)), out: add(tourLoc(it, lx + 100, -m.P / 2)), v: d.geo.ext });
  });
  try { const s = await ppSnap(ppFit(ppOver(90, 8, ''), W, H, 0.1, 0.1), mk.pts, ppNoLamp); if (s) s.marks = mk; return s; }
  finally { keep.reverse().forEach(([e, t, tr]) => { e.style.transform = t; e.style.transition = tr; }); }
}
/* senza 3D veloce: la pianta disegnata (muri, espositori, quote) come immagine */
async function ppPlanSVG() {
  const W = Math.round(PP_PLAN[2] * 8), H = Math.round(PP_PLAN[3] * 8), bg = room.plan.bg, keep = { v: plV, sel: PLS.sel, rs: roomSel, q: PLS.quote, hide: bg && bg.hide };
  try {
    const w = Math.max(100, room.w), d = Math.max(100, room.d), s = Math.min(W * 0.84 / w, H * 0.84 / d);
    plV = { s, ox: (W - w * s) / 2, oy: (H - d * s) / 2 }; PLS.sel = null; roomSel = null; PLS.quote = true; if (bg) bg.hide = true;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${plStaticSVG(W, H)}</svg>`;
    const im = await schLoadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
    return { url: cv.toDataURL('image/jpeg', 0.9), w: W, h: H, pts: [], marks: { pts: [], dims: [], notes: [], open: [] } };
  } finally { plV = keep.v; PLS.sel = keep.sel; roomSel = keep.rs; PLS.quote = keep.q; if (bg) bg.hide = keep.hide; plStatic = null; }
}

/* ── le pagine ── */
function ppImg(D, s, X0, Y0, BW, BH) {
  const k = Math.min(BW / s.w, BH / s.h), g = { dw: s.w * k, dh: s.h * k }; g.dx = X0 + (BW - g.dw) / 2; g.dy = Y0 + (BH - g.dh) / 2;
  D.pdf.addImage(s.url, 'JPEG', g.dx, g.dy, g.dw, g.dh, 'pp' + D.pn, 'NONE');
  return g;
}
/* quota in rosso tra A e B (punti della pagina), spostata di off mm verso "out": linee di richiamo, trattini e la misura
   scritta per il dritto (da sinistra a destra o dal basso in alto), dal lato di fuori */
function ppDim(D, A, B, out, off, txt) {
  const { pdf } = D, L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 4) return;
  const [ox, oy] = out, a = [A[0] + ox * off, A[1] + oy * off], b = [B[0] + ox * off, B[1] + oy * off];
  D.ext(A[0] + ox, A[1] + oy, a[0] + ox * 1.5, a[1] + oy * 1.5); D.ext(B[0] + ox, B[1] + oy, b[0] + ox * 1.5, b[1] + oy * 1.5);
  D.red(0.25); pdf.line(a[0], a[1], b[0], b[1]);
  [a, b].forEach(p => pdf.line(p[0] - ox * 1.4, p[1] - oy * 1.4, p[0] + ox * 1.4, p[1] + oy * 1.4));
  let ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L; if (ux < -0.01 || (Math.abs(ux) <= 0.01 && uy > 0)) { ux = -ux; uy = -uy; }
  const nx = uy, ny = -ux, tw = D.label(txt, L, 9), capH = pdf.getFontSize() * 0.3528 * 0.72, sh = nx * ox + ny * oy >= 0 ? 1.3 : -(1.3 + capH);
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  pdf.text(txt, mx - ux * tw / 2 + nx * sh, my - uy * tw / 2 + ny * sh, { angle: Math.atan2(-uy, ux) * 180 / Math.PI });
}
/* scritta della pianta (es. "parete da costruire"): riquadro azzurro come nei progetti */
function ppNote(D, x, y, txt) {
  const { pdf } = D; D.font(7.5, true);
  const ls = pdf.splitTextToSize(txt.toUpperCase(), 62), w = Math.max(...ls.map(l => pdf.getTextWidth(l))) + 4, h = ls.length * 3.2 + 2.4;
  pdf.setFillColor(...PP_CYAN); pdf.rect(x - w / 2, y - h / 2, w, h, 'F');
  pdf.setTextColor(255, 255, 255); ls.forEach((l, i) => pdf.text(l, x, y - h / 2 + 3.6 + i * 3.2, { align: 'center' }));
}
function ppPagePlan(D, s, title, ceil) {
  const { pdf } = D;
  D.head(title);
  const g = ppImg(D, s, ...PP_PLAN), mk = s.marks || {}, P = i => [g.dx + s.pts[i][0] * g.dw, g.dy + s.pts[i][1] * g.dh];
  const dir = (a, o) => { const L = Math.hypot(o[0] - a[0], o[1] - a[1]) || 1; return [(o[0] - a[0]) / L, (o[1] - a[1]) / L]; };
  (mk.dims || []).forEach(d => { const a = P(d.a); ppDim(D, a, P(d.b), dir(a, P(d.out)), 7, D.cm(d.v)); });
  (mk.open || []).forEach(d => { const a = P(d.a); ppDim(D, a, P(d.b), dir(a, P(d.out)), 6, 'APERTO ' + D.cm(d.v)); });
  (mk.notes || []).forEach(n => ppNote(D, ...P(n.i), n.s));
  if (ceil) { D.ink(); D.font(9.5, true); pdf.text(['ALTEZZA', 'SOFFITTO'], 352, 46); D.font(9.5); pdf.text('H ' + D.cm(room.h), 352, 54.6); }
  D.foot();
}
/* nomi ai lati della vista dall'alto, con una linea fino all'espositore (vicino alla sua altezza, senza sovrapporsi) */
function ppPageTop(D, s) {
  const { pdf } = D;
  D.head("VISTA DALL'ALTO");
  const g = ppImg(D, s, ...s.area), LH = 3.75, GAP = 3.4, top = g.dy + 4, bot = g.dy + g.dh - 4, mid = g.dx + g.dw / 2;
  const L = s.labels.map((l, i) => ({ lines: l.lines, x: g.dx + s.pts[i][0] * g.dw, y: g.dy + s.pts[i][1] * g.dh }));
  D.font(8.5, true);
  [[L.filter(t => t.x < mid), g.dx - 6, 'right', 14], [L.filter(t => t.x >= mid), g.dx + g.dw + 6, 'left', 406]].forEach(([col, X, al, edge]) => {
    const maxW = Math.abs(edge - X);
    col.forEach(t => { t.ls = [].concat(...t.lines.map(l => pdf.splitTextToSize(l, maxW))); t.h = t.ls.length * LH; });
    col.sort((a, b) => a.y - b.y);
    let y = top; col.forEach(t => { t.ly = Math.max(y, t.y - t.h / 2); y = t.ly + t.h + GAP; });
    let lim = bot; for (let i = col.length - 1; i >= 0; i--) { const t = col[i]; if (t.ly + t.h > lim) t.ly = lim - t.h; lim = t.ly - GAP; }
    col.forEach(t => {
      pdf.setDrawColor(...PP_PINK); pdf.setFillColor(...PP_PINK); pdf.setLineWidth(0.3);
      pdf.line(al === 'right' ? X + 1.8 : X - 1.8, t.ly + t.h / 2, t.x, t.y); pdf.circle(t.x, t.y, 0.75, 'F');
      D.ink(); D.font(8.5, true); t.ls.forEach((l, i) => pdf.text(l, X, t.ly + LH * (i + 0.78), { align: al }));
    });
  });
  D.foot();
}

/* ── la proposta ── */
async function plPropExport(o) {
  const box = document.getElementById('room3d'); if (!room || !room.plan || !box) return;
  if (showSel) closeSample();
  if (roomSel) { roomSel = null; renderRoom(); }   // il riquadro rosso della selezione non va nelle immagini
  const wait = document.createElement('div'); wait.className = 'sch-wait'; wait.textContent = 'Preparo la proposta…'; document.body.appendChild(wait);
  const say2 = t => { wait.textContent = t; }, sw = o.swing ? ppSwings() : [], bx = o.box ? ppBoxes() : [], img = {};
  let gl = false;
  try {
    await loadPdfLibs();
    const [logo, mark] = await propMarks();
    if (o.plan || o.top || o.views || sw.length) {
      const keep = { cam: JSON.parse(JSON.stringify(cam)), css: box.style.cssText, gl: ui.roomGL, plV: plV ? Object.assign({}, plV) : null };
      try {
        // il 3D veloce serve per le immagini: se è spento si accende per un momento
        if (!(window.RoomGL && RoomGL.on)) { ui.roomGL = true; await RoomGL.attach(); }
        gl = !!(window.RoomGL && RoomGL.on && RoomGL.rdr);
        if (gl && o.plan) { say2('Preparo la pianta…'); img.plan = await ppShotPlan(box); }
        if (gl && o.top) { say2("Preparo la vista dall'alto…"); img.top = await ppShotTop(box); }
        if (gl && o.views) {
          const V = ppViews(); img.views = [];
          ppBox(box, PP_VIEW[2] / PP_VIEW[3]);
          for (const [i, v] of V.entries()) { say2(`Preparo le viste 3D: ${i + 1} di ${V.length}…`); const s = await ppSnap(v, []); if (s) img.views.push(s); }
        }
        if (gl && sw.length) { say2(sw.length > 1 ? 'Apro i girevoli…' : 'Apro il girevole…'); img.swing = await ppShotSwing(box, sw); }
      } finally {
        box.style.cssText = keep.css;
        Object.keys(cam).forEach(k => { if (!(k in keep.cam)) delete cam[k]; }); Object.assign(cam, keep.cam);
        if (keep.gl === false) { ui.roomGL = false; if (window.RoomGL) RoomGL.detach(); }
        applyCam();
        if (keep.plV && document.getElementById('plSvg')) { plV = keep.plV; plStatic = null; planDraw(); }
        if (window.RoomGL) RoomGL.poke(800);
      }
    }
    if (!img.plan && o.plan) img.planSvg = await ppPlanSVG();   // senza 3D veloce: la pianta disegnata
    const bshots = bx.length ? await propBoxShots(bx, wait, !!o.full) : [];
    say2('Creo il PDF…');
    const cl = clients[room.client], who = o.who || (cl ? cl.name : room.name);
    const D = propDoc(logo, mark, who.toUpperCase(), who);
    if (img.plan) ppPagePlan(D, img.plan, 'PIANTA', true);
    else if (img.planSvg) ppPagePlan(D, img.planSvg, 'PIANTA', true);
    if (img.top) ppPageTop(D, img.top);
    (img.views || []).forEach(s => { D.head(''); ppImg(D, s, ...PP_VIEW); D.foot(); });
    if (img.swing) ppPagePlan(D, img.swing, sw.length > 1 ? 'PIANTA CON ESPOSITORI GIREVOLI APERTI' : 'PIANTA CON ESPOSITORE GIREVOLE APERTO');
    if (bx.length) propBoxPages(D, bx, bshots, !!o.full);
    wait.remove();
    if (D.pn === 1) return say('Nella proposta non c\'è nessuna pagina: scegline almeno una.');
    if (!gl && (o.top || o.views || sw.length)) toast('Senza il 3D veloce la proposta ha solo la pianta disegnata e i box', 4500);
    return schDeliver(D.pdf, `${D.ymd}_${who.replace(/[^\w]+/g, '') || 'Negozio'}_Proposta.pdf`, 'La proposta è pronta');
  } catch (e) { console.error(e); wait.remove(); say('Non riesco a creare la proposta (serve internet per il motore 3D e il PDF). Riprova.'); }
}
