'use strict';
/* ════════════════════════════════════════════════════════════
   TOUR DEL NEGOZIO (pianta del negozio, pianta.js): si arriva dall'alto, i muri si alzano dalla pianta (anche
   dalla piantina del cliente, se è sotto il disegno) e box ed espositori arrivano al loro posto. Sopra ognuno un
   punto numerato, in basso la scheda con l'elenco. Clic su un punto (o "Entra") = si vola dentro all'altezza degli
   occhi, davanti all'espositore o dentro il box: trascina per guardarti intorno, ‹ › per il prossimo, "Torna su"
   per la vista dall'alto. "Giro" li fa vedere tutti da solo.
   Usa la telecamera della camminata (cam.walk) con in più l'altezza degli occhi (cam.walk.y).
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
#viewRoom.tour .room-side, #viewRoom.tour .room-plan, #viewRoom.tour .camctl, #viewRoom.tour .roomhint, #viewRoom.tour .roomtabs.float, #viewRoom.tour .showcard,
#viewRoom.tour .mislines, #viewRoom.tour .mislbl, #viewRoom.tour .misdim, #viewRoom.tour .misfp { display: none !important; }
#viewRoom.tour .room-3d { position: fixed; inset: 0; z-index: 1000; background: radial-gradient(ellipse at 50% 35%, #2a2c31 0%, #131416 75%); }
#viewRoom.tour.tr-in .room-3d { background: linear-gradient(180deg, #e9e7e2 0%, #d9d6cf 100%); }
#viewRoom.tour #room3d::after { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(ellipse 80% 75% at 50% 46%, transparent 58%, rgba(0,0,0,.2) 100%); }
#viewRoom.tour:not(.tr-in) .walkpad { display: none; }
#viewRoom.tour .walkpad { bottom: 130px; }
.tr-anc { position: absolute; left: 0; top: 0; width: 1px; height: 1px; }
.tr-ui { position: absolute; inset: 0; z-index: 7; pointer-events: none; color: #fff; }
.tr-glass { background: rgba(20,21,24,.66); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,.13); box-shadow: 0 10px 30px rgba(0,0,0,.3); }
.tr-top { position: absolute; left: 16px; right: 16px; top: 14px; display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.tr-title { text-shadow: 0 1px 8px rgba(0,0,0,.5); min-width: 0; }
.tr-title b { display: block; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tr-title span { display: block; font-size: 10.5px; opacity: .72; letter-spacing: .14em; text-transform: uppercase; margin-top: 3px; }
.tr-seg { display: flex; gap: 2px; padding: 3px; border-radius: 22px; pointer-events: auto; flex: none; }
.tr-seg button, .tr-ic { border: none; background: transparent; color: #fff; font-size: 10.5px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; padding: 8px 13px; border-radius: 18px; cursor: pointer; white-space: nowrap; }
.tr-seg button:hover { background: rgba(255,255,255,.12); }
.tr-seg button.on { background: #fff; color: #111; }
.tr-right { display: flex; gap: 6px; flex: none; pointer-events: auto; }
.tr-ic { width: 38px; height: 38px; padding: 0; border-radius: 50%; font-size: 17px; display: inline-flex; align-items: center; justify-content: center; }
.tr-ic svg { width: 16px; height: 16px; }
.tr-pins { position: absolute; inset: 0; overflow: hidden; }
.tr-pin { position: absolute; left: -100px; top: -100px; width: 32px; height: 32px; margin: -16px 0 0 -16px; border-radius: 50%; padding: 0; border: 2px solid rgba(255,255,255,.92);
  background: rgba(17,17,19,.8); color: #fff; font: 800 11px/1 var(--font-body, system-ui); letter-spacing: .04em; cursor: pointer; pointer-events: auto;
  box-shadow: 0 4px 16px rgba(0,0,0,.45); transition: transform .15s, background .15s, color .15s; }
.tr-pin:hover, .tr-pin.on { background: #fff; color: #111; transform: scale(1.18); z-index: 2; }
.tr-pin::after { content: ''; position: absolute; left: 50%; top: 100%; width: 2px; height: 14px; margin-left: -1px; background: linear-gradient(rgba(255,255,255,.85), rgba(255,255,255,0)); }
.tr-tip { position: absolute; left: 50%; bottom: calc(100% + 10px); width: 190px; margin-left: -95px; border-radius: 14px; padding: 6px; text-align: left; display: none; pointer-events: none; color: #fff; }
.tr-pin:hover .tr-tip { display: block; }
.tr-pin.dn .tr-tip { bottom: auto; top: calc(100% + 18px); }
.tr-tip i { display: block; height: 96px; border-radius: 10px; background: #3a3b40 center / cover no-repeat; }
.tr-tip b { display: block; font-size: 12.5px; margin: 7px 4px 2px; letter-spacing: 0; }
.tr-tip span { display: block; font-size: 10.5px; opacity: .7; margin: 0 4px 3px; font-weight: 600; letter-spacing: 0; line-height: 1.3; }
.tr-card { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); width: min(600px, calc(100% - 32px)); border-radius: 20px; padding: 12px 14px 14px; pointer-events: auto; }
.tr-head { display: flex; align-items: center; gap: 6px; font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; opacity: .75; margin-bottom: 8px; }
.tr-head button { border: none; background: rgba(255,255,255,.1); color: #fff; border-radius: 12px; padding: 4px 9px; font: inherit; letter-spacing: .12em; cursor: pointer; }
.tr-head button:hover { background: rgba(255,255,255,.2); }
.tr-row { display: flex; align-items: center; gap: 14px; }
.tr-num { font-size: 42px; font-weight: 300; line-height: 1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; flex: none; }
.tr-sw { width: 52px; height: 52px; border-radius: 12px; background: #3a3b40 center / cover no-repeat; flex: none; }
.tr-txt { min-width: 0; flex: 1; }
.tr-txt small { display: block; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; opacity: .6; font-weight: 800; }
.tr-txt b { display: block; font-size: 18px; margin: 2px 0 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tr-txt span { display: block; font-size: 12px; opacity: .72; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tr-btns { display: flex; gap: 6px; flex: none; }
.tr-btn { border: none; border-radius: 22px; padding: 10px 16px; font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; cursor: pointer; background: rgba(255,255,255,.13); color: #fff; white-space: nowrap; }
.tr-btn:hover { background: rgba(255,255,255,.24); }
.tr-btn.w { background: #fff; color: #111; }
.tr-btn.w:hover { background: #e9e9e9; }
.tr-btn.sq { padding: 10px 13px; }
.tr-list { max-height: 34vh; overflow: auto; margin: 0 -4px 10px; display: grid; gap: 2px; }
.tr-li { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 10px; cursor: pointer; border: none; background: transparent; color: #fff; text-align: left; font: inherit; }
.tr-li:hover, .tr-li.on { background: rgba(255,255,255,.1); }
.tr-li em { font-style: normal; font-size: 12px; font-weight: 800; opacity: .6; width: 22px; flex: none; font-variant-numeric: tabular-nums; }
.tr-li i { width: 30px; height: 30px; border-radius: 7px; background: #3a3b40 center / cover no-repeat; flex: none; }
.tr-li span { font-size: 13px; font-weight: 700; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tr-li small { font-size: 11px; opacity: .6; white-space: nowrap; }
.tr-btn:disabled { opacity: .35; cursor: default; }
.tr-swrow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.12); }
.tr-swrow .tr-seg { background: rgba(255,255,255,.08); }
.tr-swnav { display: flex; align-items: center; gap: 8px; font-size: 12px; white-space: nowrap; }
.tr-swnav b { font-size: 15px; }
.tr-swinfo { display: flex; gap: 4px 12px; justify-content: space-between; flex-wrap: wrap; margin-top: 9px; font-size: 12.5px; }
.tr-swinfo span { opacity: .65; }
.tr-comp[hidden] { display: none; }
.tr-comp { position: absolute; left: 16px; top: 74px; display: flex; gap: 10px; align-items: center; border-radius: 30px; padding: 6px 14px 6px 6px; }
.tr-comp svg { width: 42px; height: 42px; flex: none; }
.tr-comp b { display: block; font-size: 19px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.tr-comp span { display: block; font-size: 9.5px; letter-spacing: .14em; text-transform: uppercase; opacity: .7; margin-top: 4px; font-weight: 800; }
.tr-msg { position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%); font-size: 11px; font-weight: 800; letter-spacing: .2em; text-transform: uppercase; padding: 10px 18px; border-radius: 22px; transition: opacity .5s; white-space: nowrap; }
.tr-msg[hidden] { display: block; opacity: 0; }
@media (max-width: 960px) {                       /* finestra stretta: i bottoni vanno sotto il titolo, centrati */
  .tr-top { flex-wrap: wrap; }
  .tr-title { flex: 1 1 calc(100% - 100px); }
  .tr-seg { order: 3; margin: 0 auto; }
}
@media (max-width: 720px) {
  .tr-top { flex-wrap: wrap; left: 10px; right: 10px; top: 10px; }
  .tr-title { flex: 1 1 calc(100% - 100px); }
  .tr-title span { display: none; }
  .tr-seg { order: 3; flex: 1 1 100%; justify-content: center; flex-wrap: wrap; border-radius: 18px; }
  .tr-seg button { padding: 7px 7px; font-size: 9.5px; letter-spacing: .05em; }
  .tr-card { bottom: 10px; width: calc(100% - 20px); padding: 10px 12px 12px; }
  .tr-row { flex-wrap: wrap; gap: 10px; }
  .tr-num { font-size: 32px; }
  .tr-sw { width: 42px; height: 42px; }
  .tr-btns { width: 100%; }
  .tr-btns .tr-btn { flex: 1; }
  .tr-comp { top: 108px; left: 10px; }
  .tr-swrow { gap: 6px; margin-top: 10px; padding-top: 10px; }
  .tr-swnav { flex: 1 1 100%; justify-content: center; }
  .tr-swrow .tr-seg { order: 0; flex: 1 1 auto; justify-content: center; }
  #viewRoom.tour .walkpad { bottom: 150px; right: 8px; grid-template-columns: repeat(3, 40px); grid-auto-rows: 40px; opacity: .85; }
}
</style>`);

const TOUR_BG = 0x16171a;    // fondo del 3D veloce durante il tour
const TOUR = { on: false, mode: 'over', i: 0, stops: [], ov: null, anim: 0, auto: 0, building: 0, floorBg: false, prev: null, list: false, act: false, msgT: 0, sw: null, swTok: 0 };
window.TOUR = TOUR;
const trPad = i => String(i + 1).padStart(2, '0');

/* ── tappe: box ed espositori (gli impilati con quello sotto), in giro dal più vicino all'ingresso ── */
function tourStops() {
  const left = room.items.filter(it => !isUpper(it) && DISP[it.disp]), out = [];
  let p = plEntrance();
  while (left.length) {
    let bi = 0, bd = Infinity;
    left.forEach((it, i) => { const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < bd) { bd = d; bi = i; } });
    p = left.splice(bi, 1)[0]; out.push(p);
  }
  return out.map(it => {
    const c = comps[it.comp], d = DISP[it.disp], box = d.mode === 'box' && !!c, m = roomModels[it.id] || (roomModels[it.id] = roomModel(it));
    const k = c && c.slots ? c.slots.find(x => x && SAMPLE[x]) : null, s = k && SAMPLE[k];
    let sub;
    if (box) { const was = LITE3D; let b; LITE3D = true; try { b = boxOf(c); } finally { LITE3D = was; } sub = `Box in posa · ${b.L} × ${b.P} cm · ${filledOf(c)} superfici`; }
    else sub = (c && c.name !== d.name ? d.name + ' · ' : '') + (c ? filledOf(c) + ' campioni' : 'vuoto') + (d.mode === 'swing' && d.geo && d.geo.ext ? ` · aperto ${plFmt(d.geo.ext)} cm` : '');
    // altezza: anche i mobili impilati sopra
    const top = Math.max(...[it, ...stackedAbove(it)].map(o => elevY(o) + ((roomModels[o.id] || roomModel(o)).H || 100)));
    return { it, box, m, top, name: c ? c.name : d.name, sub, sw: s ? swatchStyle(s) : '' };
  });
}

/* ── telecamera: dall'alto (gira intorno al centro del negozio) e davanti a una tappa ── */
const TOUR_F_IN = 0.62;       // obiettivo dentro il negozio: più grandangolo, come le foto degli ambienti (dall'alto 0,85 come la camminata)
function tourView(f = 0.85) {
  const box = document.getElementById('room3d'), W = box.clientWidth || 800, H = box.clientHeight || 600, P = Math.max(260, Math.round(H * f));
  return { tH: (W / 2) / P, tV: (H / 2) / P };
}
/* distanza dall'alto che fa stare tutto il negozio tra la barra in alto e la scheda in basso: si cerca guardando
   dove cadono sullo schermo gli spigoli del negozio (stessi calcoli del CSS 3D) */
function tourFit(o = TOUR.ov) {
  const box = document.getElementById('room3d'), W = box.clientWidth || 800, H = box.clientHeight || 600, P = Math.max(260, Math.round(H * 0.85));
  const u = box.querySelector('.tr-ui'), top = u ? u.querySelector('.tr-top').getBoundingClientRect().bottom - box.getBoundingClientRect().top + 50 : 90;
  const card = u && u.querySelector('.tr-card'), bot = card ? card.offsetHeight + 46 : 150;
  const C = []; for (const x of [0, room.w]) for (const z of [0, room.d]) for (const y of [0, -room.h]) C.push([x, y, z]);
  const fits = R => {
    const p = tourOverPose(Object.assign({}, o, { R })), m = new DOMMatrix(`rotateX(${p.pitch}deg) rotateY(${p.yaw}deg)`);
    return C.every(([x, y, z]) => {
      const v = m.transformPoint(new DOMPoint(x - p.x, y + p.y, z - p.z)); if (v.z > -5) return false;
      const sx = v.x * P / -v.z + W / 2, sy = v.y * P / -v.z + H / 2;
      return sx > 18 && sx < W - 18 && sy > top && sy < H - bot;
    });
  };
  let lo = 50, hi = 50000;
  if (!fits(hi)) return Math.hypot(room.w, room.d) * 2;
  for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  return hi;
}
function tourOverPose(o) {
  // si guarda un punto un po' più vicino del centro: il negozio sta più in alto nello schermo, sopra la scheda (px, pz: vista spostata)
  const a = o.yaw * Math.PI / 180, f = o.phi * Math.PI / 180, sh = o.R * 0.07 * Math.cos(f), cx = room.w / 2 + (o.px || 0) - Math.sin(a) * sh, cz = room.d / 2 + (o.pz || 0) + Math.cos(a) * sh;
  return { x: cx - Math.sin(a) * o.R * Math.cos(f), z: cz + Math.cos(a) * o.R * Math.cos(f), y: o.R * Math.sin(f), yaw: o.yaw, pitch: -o.phi, f: 0.85 };
}
function tourStopPose(st) {
  const it = st.it, m = st.m, { tH, tV } = tourView(TOUR_F_IN), r = (it.rot || 0) * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r);
  // da quanto lontano si vede tutto (largo e alto): dal fondo del box, dal davanti dell'espositore
  // (con un po' d'aria intorno: il box si vede intero, pavimento compreso, sopra la scheda in basso)
  const need = Math.min(800, Math.max((m.L / 2) / tH * (st.box ? 1.45 : 1.25), (st.top / 2 + 30) / tV * 1.15, st.box ? m.P + 90 : 0));
  let front = st.box ? Math.max(35, need - m.P) : Math.max(140, need);
  // più vicino se dietro c'è un muro o un altro espositore
  const J = plJoints(), at = f => ({ x: it.x + fx * (m.P / 2 + f), z: it.z + fz * (m.P / 2 + f) });
  while (front > 30 && plBlocked(at(front).x, at(front).z, J)) front -= 10;
  const { x, z } = at(Math.max(25, front));
  const dist = front + (st.box ? m.P : m.P / 2);
  const pitch = Math.max(-24, Math.min(10, Math.atan2(Math.min(st.top, 260) * 0.32 - PL_EYE, dist) * 180 / Math.PI));
  return { x, z, y: PL_EYE, yaw: Math.atan2(-fx, fz) * 180 / Math.PI, pitch, f: TOUR_F_IN };
}
/* volo da dove sei a "to" (arc: quanto si alza a metà strada, per passare sopra i muri da una tappa all'altra) */
function tourFly(to, ms, done, o = {}) {
  cancelAnimationFrame(TOUR.anim);
  const from = Object.assign({ y: PL_EYE }, cam.walk || to);
  cam.walk = Object.assign({}, from);
  const dyaw = ((to.yaw - from.yaw) % 360 + 540) % 360 - 180, t0 = performance.now();
  const step = now => {
    if (!TOUR.on) return;
    const t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, b = Math.sin(Math.PI * e), k = cam.walk;
    k.x = from.x + (to.x - from.x) * e; k.z = from.z + (to.z - from.z) * e;
    k.y = from.y + (to.y - from.y) * e + (o.arc || 0) * b;
    k.yaw = from.yaw + dyaw * e; k.pitch = from.pitch + (to.pitch - from.pitch) * e + (o.dip || 0) * b;
    k.f = (from.f || 0.85) + ((to.f || 0.85) - (from.f || 0.85)) * e;
    applyCam();
    if (t < 1) TOUR.anim = requestAnimationFrame(step);
    else { TOUR.anim = 0; k.yaw = to.yaw; if (done) done(); }
  };
  TOUR.anim = requestAnimationFrame(step);
}

/* ── apertura e chiusura ── */
function tourStart() {
  if (!room || !room.plan) return;
  if (roomMode === 'show' && showSel) closeSample();
  TOUR.prev = { walk: cam.walk ? Object.assign({}, cam.walk) : null, yaw: cam.yaw, tilt: cam.tilt, zoom: cam.zoom, sel: roomSel };
  TOUR.on = true; TOUR.i = 0; TOUR.list = false; TOUR.ov = { yaw: -22, phi: 58, R: 0 }; TOUR.built = false;
  roomSel = null; cam.focus = null;
  document.getElementById('viewRoom').classList.add('tour');
  const box = document.getElementById('room3d');
  box.insertAdjacentHTML('beforeend', `<div class="tr-ui"><div class="tr-pins"></div><div class="tr-top"></div><div class="tr-comp tr-glass" hidden></div>
    <div class="tr-msg tr-glass" hidden></div><div class="tr-card tr-glass"></div></div>`);
  requestAnimationFrame(tourBuild);
}
/* chiusura (Esc o ×): si torna alla pianta com'era */
function tourEnd() {
  const p = TOUR.prev;
  tourReset(); TOUR.sw = null; if (window.RoomGL) RoomGL.unsharp();
  document.getElementById('viewRoom').classList.remove('tour', 'tr-in');
  if (p) { cam.walk = p.walk; cam.yaw = p.yaw; cam.tilt = p.tilt; cam.zoom = p.zoom; roomSel = p.sel; }
  renderRoom();
  requestAnimationFrame(() => { applyCam(); if (room && room.plan) planFit(); });
}
/* ferma tutto (anche quando si cambia pagina col tour aperto) */
function tourReset() {
  tourStopAuto(); cancelAnimationFrame(TOUR.anim); TOUR.anim = 0; clearTimeout(TOUR.building); TOUR.building = 0;
  TOUR.on = false; TOUR.floorBg = false;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const u = document.querySelector('#room3d .tr-ui'); if (u) u.remove();
}

/* ── costruzione: la pianta sul pavimento, i muri si alzano uno dopo l'altro, poi arrivano box ed espositori ── */
function tourBuild() {
  if (!TOUR.on) return;
  tourStopAuto(); clearTimeout(TOUR.building);
  const bg = room.plan.bg;
  TOUR.floorBg = !!(bg && !bg.hide && IMG[bg.ik]);
  TOUR.mode = 'build'; TOUR.sw = null; ++TOUR.swTok; document.getElementById('viewRoom').classList.remove('tr-in');
  TOUR.stops = tourStops(); tourUI();               // prima la scheda: serve per sapere quanto schermo resta al negozio
  if (!TOUR.built) {
    // la prima volta: il verso in cui il negozio viene più grande (sul telefono in verticale il lato lungo va in verticale),
    // meglio se con l'ingresso dalla parte di chi guarda
    const box = document.getElementById('room3d'), port = box.clientHeight > box.clientWidth * 1.15, e = plEntrance();
    const ex = e.x - room.w / 2, ez = e.z - room.d / 2, el = Math.hypot(ex, ez) || 1;
    let best = null;
    [0, 90, 180, -90].forEach(b => {
      const o = { yaw: b + (port ? -12 : -22), phi: 58 }, a = o.yaw * Math.PI / 180, dot = (-Math.sin(a) * ex + Math.cos(a) * ez) / el;
      const sc = tourFit(o) * (1 + 0.3 * (1 - dot) / 2); if (!best || sc < best.sc) best = { o, sc };
    });
    TOUR.ov = Object.assign(best.o, { R: 0 }); TOUR.built = true;
  }
  TOUR.ov.R = tourFit();
  cam.walk = tourOverPose({ yaw: TOUR.ov.yaw - 60, phi: 84, R: TOUR.ov.R * 1.6 });
  renderRoom();                                     // il 3D veloce si ricostruisce subito dopo: vede i muri già "bassi"
  const sc = document.getElementById('roomScene');
  sc.querySelectorAll('.tr-anc').forEach(a => a.remove());   // ancore dei punti: si rifanno con le tappe nuove
  const walls = [...sc.querySelectorAll('.pwall')].filter(e => e.dataset.wall !== 'pbg'), items = [...sc.querySelectorAll('.ritem')];
  walls.forEach(el => { el.classList.add('pgrow'); el.dataset.tf = el.style.transform; el.style.transform = el.dataset.tf + ' scale3d(1,0.002,1)'; });
  items.forEach(el => { el.dataset.tf = el.style.transform; el.style.transform = el.dataset.tf + ' translate3d(0px,-180px,0px) scale3d(0.01,0.01,0.01)'; });
  const order = new Map(TOUR.stops.map((s, i) => [s.it.id, i])), t0 = TOUR.floorBg ? 1100 : 500, tw = Math.min(1800, 110 * walls.length);
  const ti = t0 + tw + 600, si = Math.min(280, 1600 / Math.max(1, items.length));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!TOUR.on) return;
    walls.forEach((el, i) => { el.style.transition = `transform 1s cubic-bezier(.3,.7,.2,1) ${Math.round(t0 + i * tw / Math.max(1, walls.length))}ms`; el.style.transform = el.dataset.tf; });
    items.forEach(el => {
      const st = TOUR.stops[order.get(el.dataset.id)], k = order.has(el.dataset.id) ? order.get(el.dataset.id) : TOUR.stops.findIndex(s => stackedAbove(s.it).some(o => o.id === el.dataset.id));
      el.style.transition = `transform .8s cubic-bezier(.25,1.3,.4,1) ${Math.round(ti + Math.max(0, k) * si + (st ? 0 : 160))}ms`; el.style.transform = el.dataset.tf;
    });
  }));
  const total = ti + items.length * si + 900;
  if (window.RoomGL) RoomGL.poke(total + 800);
  tourFly(tourOverPose(TOUR.ov), Math.max(3000, total - 200));
  TOUR.building = setTimeout(tourBuilt, total);
  tourUI();
}
function tourBuilt() {
  if (!TOUR.on) return;
  clearTimeout(TOUR.building); TOUR.building = 0;
  const sc = document.getElementById('roomScene'); if (!sc) return;
  sc.querySelectorAll('.pwall, .ritem').forEach(el => { el.style.transition = ''; if (el.dataset.tf) { el.style.transform = el.dataset.tf; delete el.dataset.tf; } });
  const pb = sc.querySelector('[data-wall="pbg"]'); if (pb) pb.style.visibility = 'hidden';   // finita la costruzione il pavimento torna quello del negozio
  TOUR.floorBg = false;
  if (window.RoomGL) RoomGL.poke(800);
  if (TOUR.mode === 'build') { TOUR.mode = 'over'; tourUI(); applyCam(); }
}
/* clic durante la costruzione: subito tutto al suo posto */
function tourSkip() {
  if (TOUR.mode !== 'build') return;
  tourBuilt(); cam.walk = tourOverPose(TOUR.ov); cancelAnimationFrame(TOUR.anim); TOUR.anim = 0; applyCam();
}

/* ── tappe ── */
function tourGo(i, o = {}) {
  if (!TOUR.stops.length || TOUR.mode === 'build') return;
  if (!o.auto) tourStopAuto();
  tourSwShut();
  i = (i + TOUR.stops.length) % TOUR.stops.length;
  const st = TOUR.stops[i], to = tourStopPose(st), from = cam.walk || to, inside = TOUR.mode === 'in' || (TOUR.mode === 'fly' && TOUR.wasIn);
  const far = Math.hypot(to.x - from.x, to.z - from.z);
  TOUR.i = i; TOUR.mode = 'fly'; TOUR.wasIn = true; TOUR.list = false;
  document.getElementById('viewRoom').classList.add('tr-in');
  tourUI(); if (window.RoomGL) RoomGL.unsharp();
  tourFly(to, inside ? Math.min(2400, 1100 + far * 0.8) : 2300, () => {
    TOUR.mode = 'in'; tourUI();
    if (window.RoomGL && RoomGL.on) RoomGL.sharpItem(st.it.id);   // da vicino: le foto in definizione piena
    if (!o.auto) tourMsg(tourSwOk(st) ? 'Tocca un carrello per aprirlo' : 'Trascina per guardarti intorno');
    if (o.after) o.after();
  }, inside ? { arc: Math.min(260, 60 + far * 0.18), dip: -14 } : {});
}
function tourUp() {
  tourStopAuto(); tourSwShut();
  TOUR.mode = 'fly'; TOUR.wasIn = false; TOUR.list = false;
  document.getElementById('viewRoom').classList.remove('tr-in');
  tourUI(); if (window.RoomGL) RoomGL.unsharp();
  tourFly(tourOverPose(TOUR.ov), 1900, () => { TOUR.mode = 'over'; tourUI(); applyCam(); });
}
/* giro automatico: ogni tappa, uno sguardo intorno, poi la prossima; alla fine si torna su */
function tourAuto() {
  if (TOUR.auto) { tourStopAuto(); tourUI(); return; }
  if (!TOUR.stops.length || TOUR.mode === 'build') return;
  TOUR.auto = 1;
  const next = i => {
    if (!TOUR.auto || !TOUR.on) return;
    if (i >= TOUR.stops.length) { tourUp(); return; }
    tourGo(i, { auto: true, after: () => tourLook(() => next(i + 1)) });
  };
  next(TOUR.mode === 'in' ? TOUR.i + 1 : 0);
  tourUI();
}
function tourStopAuto() { if (TOUR.auto) { TOUR.auto = 0; if (TOUR.mode === 'in') cancelAnimationFrame(TOUR.anim); } }
function tourLook(done) {
  const k = cam.walk, y0 = k.yaw, t0 = performance.now(), ms = 3800;
  const step = now => {
    if (!TOUR.auto || TOUR.mode !== 'in' || !TOUR.on) return;
    const t = Math.min(1, (now - t0) / ms);
    k.yaw = y0 + 24 * Math.sin(t * Math.PI * 2); applyCam();
    if (t < 1) TOUR.anim = requestAnimationFrame(step); else { TOUR.anim = 0; done(); }
  };
  TOUR.anim = requestAnimationFrame(step);
}

/* ── comandi dal 3D (ambiente.js: bindOrbit) e dalla tastiera (pianta.js) ── */
function tourDrag(dx, dy, st) {
  tourStopAuto();
  if (TOUR.mode === 'in') return false;            // dentro: ti guardi intorno come nella camminata
  if (TOUR.mode !== 'over') return true;
  if (!st.tov) st.tov = { yaw: TOUR.ov.yaw, phi: TOUR.ov.phi };
  TOUR.ov.yaw = st.tov.yaw + dx * 0.25; TOUR.ov.phi = Math.max(20, Math.min(89, st.tov.phi + dy * 0.2));
  cam.walk = tourOverPose(TOUR.ov); applyCam();
  return true;
}
/* dall'alto il negozio segue il mouse (tasto destro) o le due dita */
function tourPan(dx, dy) {
  if (TOUR.mode !== 'over' || !TOUR.ov) return;
  tourStopAuto();
  const o = TOUR.ov, a = o.yaw * Math.PI / 180, f = Math.max(0.35, Math.sin(o.phi * Math.PI / 180));
  const box = document.getElementById('room3d'), k = o.R / Math.max(260, Math.round((box.clientHeight || 600) * 0.85)), u = -dx * k, v = dy * k / f;
  // a destra sullo schermo = (cos a, sin a), in avanti sul pavimento = (sin a, -cos a)
  o.px = Math.max(-room.w / 2, Math.min(room.w / 2, (o.px || 0) + u * Math.cos(a) + v * Math.sin(a)));
  o.pz = Math.max(-room.d / 2, Math.min(room.d / 2, (o.pz || 0) + u * Math.sin(a) - v * Math.cos(a)));
  cam.walk = tourOverPose(o); applyCam();
}
function tourWheel(e) {
  if (TOUR.mode === 'in') { tourStopAuto(); return false; }
  if (TOUR.mode !== 'over') return true;
  const f = tourFit(); TOUR.ov.R = Math.max(f * 0.35, Math.min(f * 2.5, TOUR.ov.R * (e.deltaY < 0 ? 0.9 : 1.1)));
  cam.walk = tourOverPose(TOUR.ov); applyCam();
  return true;
}
function tourClick(id, hit) {
  if (TOUR.mode === 'build') { tourSkip(); return; }
  if (!id || TOUR.mode === 'fly') return;
  // un mobile impilato: la tappa è quello sotto
  const i = TOUR.stops.findIndex(s => s.it.id === id || stackedAbove(s.it).some(o => o.id === id));
  // dentro il negozio (anche camminando lontano dalla tappa): clic su un carrello di un girevole = esce quello, col lato
  // che hai toccato, e tu resti dove sei; clic sul carrello già aperto = rientra
  if ((TOUR.mode === 'in' || (TOUR.mode === 'over' && TOUR.act)) && i >= 0 && tourSwOk(TOUR.stops[i]) && hit && hit.closest) {
    const st = TOUR.stops[i], L = tourSwGeo(st.it).g.L, se = hit.closest('[data-slot]'), ho = hit.closest('.holder');
    let h = null, side = null;
    if (se) { const k = +se.dataset.slot; h = k % L; side = k >= L ? 'B' : 'A'; } else if (ho) h = +ho.dataset.h;
    if (h != null) {
      if (TOUR.sw && TOUR.sw.id !== st.it.id) tourSwShut();
      TOUR.i = i;
      const s = tourSwOf(st);
      if (s.pose !== 'in' && s.h === h) tourSwTo({ h, pose: 'in', side: s.side }, { stay: true });
      else tourSwTo({ h, pose: s.pose === 'in' ? 'out' : s.pose, side: side || s.side }, { stay: true });
      return;
    }
  }
  if (i >= 0 && !(TOUR.mode === 'in' && i === TOUR.i)) tourGo(i);
}
function tourKey(e) {
  if (document.getElementById('cantiere')) return false;   // costruzione del box aperta: i tasti sono suoi (cantiere.js)
  const k = e.key, m = TOUR.mode;
  if (k === 'Escape') { if (TOUR.list) { TOUR.list = false; tourUI(); } else if ((m === 'in' || m === 'over') && TOUR.sw && TOUR.sw.pose !== 'in') tourSwSet('in'); else if (m === 'in' || m === 'fly') tourUp(); else tourEnd(); return true; }
  if (m === 'build') { if (k === ' ' || k === 'Enter') { tourSkip(); return true; } return false; }
  if (m === 'over') {
    if (k === 'ArrowRight' || k === 'ArrowLeft') { TOUR.i = (TOUR.i + (k === 'ArrowRight' ? 1 : -1) + TOUR.stops.length) % Math.max(1, TOUR.stops.length); tourUI(); return true; }
    if (k === 'Enter' || k === ' ') { tourGo(TOUR.i); return true; }
    return false;
  }
  if (m !== 'in') return false;
  if (k === 'PageDown' || k === 'Enter') { tourGo(TOUR.i + 1); return true; }
  if (k === 'PageUp') { tourGo(TOUR.i - 1); return true; }
  const kl = k.toLowerCase(), mv = { arrowup: [1, 0], w: [1, 0], arrowdown: [-1, 0], s: [-1, 0], a: [0, -1], d: [0, 1] }[kl];
  if (mv) { tourStopAuto(); plWalkMove(mv[0] * 25, mv[1] * 22); return true; }
  if (kl === 'arrowleft' || kl === 'arrowright') { tourStopAuto(); plWalkTurn(kl === 'arrowleft' ? -6 : 6); return true; }
  return false;
}
function tourFull() {
  const box = document.getElementById('room3d');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
  setTimeout(() => applyCam(), 300);
}

/* ── disegno dei comandi ── */
function tourMsg(s) {
  const el = document.querySelector('#room3d .tr-msg'); if (!el) return;
  el.textContent = s; el.hidden = false; clearTimeout(TOUR.msgT); TOUR.msgT = setTimeout(() => { el.hidden = true; }, 2200);
}
function tourUI() {
  const u = document.querySelector('#room3d .tr-ui'); if (!u || !room) return;
  const m = TOUR.mode, inside = m === 'in' || (m === 'fly' && TOUR.wasIn), S = TOUR.stops, st = S[TOUR.i], cl = clients[room.client];
  u.querySelector('.tr-top').innerHTML = `<div class="tr-title"><b>${esc(cl ? cl.name : room.name)}</b><span>${esc(room.name)} · ${plFmt(room.w / 100)} × ${plFmt(room.d / 100)} m</span></div>
    <div class="tr-seg tr-glass"><button class="${!inside && !TOUR.auto ? 'on' : ''}" onclick="tourUp()">Dall'alto</button><button class="${TOUR.auto ? 'on' : ''}" onclick="tourAuto()">${TOUR.auto ? 'Ferma il giro' : 'Giro'}</button><button class="${m === 'build' ? 'on' : ''}" onclick="tourBuild()">Costruisci</button>${inside ? '' : `<button class="${ui.planLow ? 'on' : ''}" onclick="planLowToggle(); tourUI()" title="Muri tagliati bassi: si vede dentro tutto il negozio">Muri bassi</button><button class="${camPan ? 'on' : ''}" onclick="toggleCamPan()" title="Acceso: trascinando ti sposti a destra, a sinistra, avanti e indietro invece di girare">Sposta</button><button class="${TOUR.act ? 'on' : ''}" onclick="tourActToggle()" title="Acceso: tocchi un carrello di un girevole e si apre lì, senza entrare">Interagisci</button>`}</div>
    <div class="tr-right"><button class="tr-ic tr-glass" onclick="plShotAdd()" title="Aggiungi questa vista alla proposta PDF"><svg class="ic"><use href="#i-camera"/></svg></button>${document.fullscreenEnabled ? `<button class="tr-ic tr-glass" onclick="tourFull()" title="Schermo intero"><svg class="ic"><use href="#i-maximize"/></svg></button>` : ''}<button class="tr-ic tr-glass" onclick="tourEnd()" title="Chiudi il tour (Esc)">✕</button></div>`;
  // punti numerati sopra le tappe
  const pins = u.querySelector('.tr-pins');
  if (pins.childElementCount !== S.length || pins.dataset.room !== room.id) {
    pins.dataset.room = room.id;
    pins.innerHTML = S.map((s, i) => `<button class="tr-pin" data-i="${i}">${trPad(i)}<span class="tr-tip tr-glass"><i style="${s.sw}"></i><b>${esc(s.name)}</b><span>${esc(s.sub)}</span></span></button>`).join('');
    pins.querySelectorAll('.tr-pin').forEach(b => { b.onclick = ev => { ev.stopPropagation(); tourGo(+b.dataset.i); }; b.onmouseenter = () => { if (TOUR.mode === 'over') { TOUR.i = +b.dataset.i; tourCard(); } }; });
  }
  pins.querySelectorAll('.tr-pin').forEach(b => b.classList.toggle('on', +b.dataset.i === TOUR.i));
  tourCard();
  tourPins();
}
function tourCard() {
  const c = document.querySelector('#room3d .tr-card'); if (!c) return;
  const m = TOUR.mode, inside = m === 'in' || (m === 'fly' && TOUR.wasIn), S = TOUR.stops, st = S[TOUR.i];
  document.querySelectorAll('#room3d .tr-pin').forEach(b => b.classList.toggle('on', +b.dataset.i === TOUR.i));
  if (!S.length) {
    c.innerHTML = `<div class="tr-row"><div class="tr-txt"><small>${m === 'build' ? 'Costruzione' : 'Pianta del negozio'}</small><b>Nessun espositore nel negozio</b><span>Mettili nella pianta (box in posa ed espositori) e torna qui.</span></div>
      <div class="tr-btns"><button class="tr-btn w" onclick="tourEnd()">Torna alla pianta</button></div></div>`;
    return;
  }
  const list = TOUR.list ? `<div class="tr-list">${S.map((s, i) => `<button class="tr-li ${i === TOUR.i ? 'on' : ''}" onclick="tourGo(${i})"><em>${trPad(i)}</em><i style="${s.sw}"></i><span>${esc(s.name)}</span><small>${s.box ? 'Box' : 'Espositore'}</small></button>`).join('')}</div>` : '';
  const head = `<div class="tr-head"><button onclick="tourStep(-1)" title="Precedente">‹</button><button onclick="tourStep(1)" title="Prossimo">›</button>
    <button onclick="TOUR.list = !TOUR.list; tourCard()">${TOUR.list ? 'Chiudi elenco' : `Elenco · ${S.length}`}</button>${m === 'build' ? '<span style="margin-left:auto">Costruzione… clic per saltare</span>' : ''}</div>`;
  const what = inside ? (st.box ? 'Dentro il box' : 'Davanti all\'espositore') : (st.box ? 'Box in posa' : 'Espositore');
  // box: anche la costruzione (colla, piastrelle, fughe), da solo e staccato da terra
  const build = st.box ? `<button class="tr-btn" onclick="tourStopAuto(); cantiere('${st.it.comp}', room.plan && room.plan.amb)" title="Il box da solo, col pavimento tagliato: colla stesa con la spatola e piastrelle posate una per una">Costruisci</button>` : '';
  // girevole: "Apri" fa uscire un carrello; aperto, sotto ci sono carrello, posizione e lato
  const swOk = (inside || m === 'over') && tourSwOk(st), sw = swOk && tourSwOf(st), swOpen = !!sw && sw.pose !== 'in';
  const open = swOk && !swOpen ? `<button class="tr-btn" onclick="tourSwSet('out', { stay: ${inside ? 'false' : 'true'} })" title="Un carrello esce verso di te, come nelle schede del catalogo (ingombro aperto). Camminando puoi anche toccare il carrello che vuoi">Apri</button>` : '';
  const btns = inside ? `<button class="tr-btn sq" onclick="tourGo(TOUR.i - 1)" title="Precedente">‹</button><button class="tr-btn sq" onclick="tourGo(TOUR.i + 1)" title="Prossimo">›</button>${build}${open}<button class="tr-btn w" onclick="tourUp()">Torna su</button>`
    : `${build}${open}<button class="tr-btn w" onclick="tourGo(TOUR.i)">Entra</button>`;
  c.innerHTML = `${inside ? '' : head}${list}<div class="tr-row"><div class="tr-num">${trPad(TOUR.i)}</div><i class="tr-sw" style="${st.sw}"></i>
    <div class="tr-txt"><small>${what} · ${TOUR.i + 1} di ${S.length}</small><b>${esc(st.name)}</b><span>${esc(st.sub)}</span></div><div class="tr-btns">${btns}</div></div>${swOpen ? tourSwHTML(st, sw) : ''}`;
}
/* ── girevoli: nella tappa si apre un carrello. Esce verso di te come nelle schede del catalogo (ingombro aperto = d.geo.ext),
   si gira a tavolo (lato A o B sopra), ‹ › per gli altri carrelli. La telecamera va di fianco alla piastrella aperta
   (davanti e dall'alto per il tavolo); chiudendo torna davanti all'espositore ── */
const tourSwOk = st => !!st && !st.box && !!DISP[st.it.disp] && DISP[st.it.disp].mode === 'swing' && !!comps[st.it.comp];
const tourSwOf = st => TOUR.sw && st && TOUR.sw.id === st.it.id ? TOUR.sw : { id: st ? st.it.id : null, h: 0, pose: 'in', side: 'A' };
function tourSwGeo(it) { const d = DISP[it.disp], c = comps[it.comp]; return { d, c, g: swingDims(d, c, 1) }; }
/* da coordinate dell'espositore (x a destra guardandolo di fronte, z verso chi lo guarda) a quelle del negozio */
function tourLoc(it, lx, lz) { const r = (it.rot || 0) * Math.PI / 180; return { x: it.x + lx * Math.cos(r) + lz * Math.sin(r), z: it.z - lx * Math.sin(r) + lz * Math.cos(r) }; }
/* centro della piastrella aperta (x, z dell'espositore e altezza da terra); a tavolo ruota sulla cerniera in cima ai montanti */
function tourSwCenter(g, s) {
  const v = g.hingeY - g.Ht + g.h / 2, table = s.pose === 'table';
  return { lx: -(swingZ(g, s.h) + (table ? (s.side === 'A' ? v : -v) : 0)), lz: g.x0 + g.travel + g.w / 2, y: table ? g.hingeY : g.yb + g.h / 2 };
}
function tourSwPose(st, s) {
  const it = st.it, { g } = tourSwGeo(it), { tH, tV: tV0 } = tourView(TOUR_F_IN), J = plJoints(), table = s.pose === 'table';
  const C = tourSwCenter(g, s), T = tourLoc(it, C.lx, C.lz), ty = elevY(it) + C.y, r = (it.rot || 0) * Math.PI / 180;
  // spazio libero tra la barra in alto e la scheda in basso: la piastrella va lì in mezzo (sul telefono la scheda è alta)
  const box = document.getElementById('room3d'), BH = box.clientHeight || 600, PP = Math.max(260, Math.round(BH * TOUR_F_IN)), card = box.querySelector('.tr-card');
  const fb = card ? card.getBoundingClientRect().top - box.getBoundingClientRect().top - 10 : BH, ft = Math.min(fb - 150, 70);
  const tV = tV0 * Math.max(0.55, Math.min(1, (fb - ft) / BH)), shift = Math.atan((BH / 2 - (ft + fb) / 2) / PP) * 180 / Math.PI;
  // da quanto lontano: la piastrella intera nell'inquadratura (a tavolo il lato lungo va di traverso)
  const need = Math.min(700, table ? Math.max(140, (g.h / 2) / tH * 1.3 + g.w / 2, (g.w / 2 + 25) / tV * 1.8) : Math.max(155, (g.w / 2) / tH * 1.6 + g.w * 0.3, (g.h / 2 + 20) / tV * 1.3 + g.w * 0.3));   // di sbieco il bordo vicino viene più grande
  // direzioni (gradi dalla faccia verso il davanti): la prima libera da muri ed espositori
  const sd = s.side === 'A' ? -1 : 1;
  let best = null;
  for (const a of table ? [80, 62, 98] : [35, 52, 70]) {
    const t = a * Math.PI / 180, lx = sd * Math.cos(t), lz = Math.sin(t), dw = { x: lx * Math.cos(r) + lz * Math.sin(r), z: -lx * Math.sin(r) + lz * Math.cos(r) };
    let D = need; while (D > 70 && plBlocked(T.x + dw.x * D, T.z + dw.z * D, J)) D -= 10;
    if (!best || D > best.D + 5) best = { D, dw };
    if (D >= need * 0.8) break;
  }
  const { D, dw } = best, x = T.x + dw.x * D, z = T.z + dw.z * D;
  const y = table ? Math.min(235, Math.max(PL_EYE, ty + D * 0.55)) : PL_EYE;
  return { x, z, y, yaw: Math.atan2(T.x - x, -(T.z - z)) * 180 / Math.PI, pitch: Math.max(-60, Math.min(20, Math.atan2(ty - y, D) * 180 / Math.PI - shift)), f: TOUR_F_IN };
}
/* il carrello aperto va dentro un muro, una colonna o un altro espositore? */
function tourSwHit(st, s) {
  const it = st.it, { g } = tourSwGeo(it), J = plJoints(), z0 = g.W / 2, z1 = g.x0 + g.travel + g.w + g.gap + g.post, pts = [];
  for (let k = 1; k <= 6; k++) pts.push([-swingZ(g, s.h), z0 + (z1 - z0) * k / 6]);
  if (s.pose === 'table') { const C = tourSwCenter(g, s); [-1, 1].forEach(a => [C.lz - g.w / 2, C.lz + g.w / 2].forEach(lz => pts.push([C.lx + a * g.h / 2, lz]))); }
  const solid = (x, z) => {
    if (x < 0 || z < 0 || x > room.w || z > room.d) return true;
    for (const w of room.plan.walls) {
      const gg = plG(w);
      for (const p of plPieces(w, J)) if (p.y0 < 60 && plSeg(x, z, w.x1 + gg.ux * p.a, w.z1 + gg.uz * p.a, w.x1 + gg.ux * p.b, w.z1 + gg.uz * p.b).d < w.t / 2) return true;
    }
    for (const c of room.plan.cols) if (c.round ? Math.hypot(x - c.x, z - c.z) < c.w / 2 : Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) return true;
    for (const o of room.items) { if (o === it || elevY(o) > 150 || !roomModels[o.id]) continue; const e = extOf(o); if (Math.abs(x - o.x) < e.hx && Math.abs(z - o.z) < e.hz) return true; }
    return false;
  };
  return pts.some(([lx, lz]) => { const p = tourLoc(it, lx, lz); return solid(p.x, p.z); });
}
/* muove i pezzi a passi, come nel configuratore: rientra il vecchio carrello, esce il nuovo, si gira a tavolo */
function tourSwMove(it, g, from, to) {
  const root = itemEl(it.id); if (!root) return;
  const holderT = (h, p) => `translate3d(${g.x0 + (p === 'in' ? 0 : g.travel)}px,0,${swingZ(g, h)}px)`;
  const panelT = (p, side) => p === 'table' ? (side === 'A' ? 'rotateX(90deg)' : 'rotateX(-90deg)') : 'rotateX(0deg)';
  const order = ['in', 'out', 'table'], seq = [];
  const walk = (h, a, b, side) => { let ia = order.indexOf(a), ib = order.indexOf(b); while (ia !== ib) { ia += ia < ib ? 1 : -1; seq.push([h, order[ia], side]); } };
  if (from.h !== to.h) { walk(from.h, from.pose, 'in', from.side); walk(to.h, 'in', to.pose, to.side); }
  else walk(to.h, from.pose, to.pose, to.side);
  if (from.h === to.h && to.pose === 'table' && from.pose === 'table' && from.side !== to.side) seq.push([to.h, 'table', to.side]);
  const tok = ++TOUR.swTok;
  seq.forEach(([h, p, side], i) => setTimeout(() => {
    if (tok !== TOUR.swTok) return;
    const el = root.querySelector(`.holder[data-h="${h}"]`); if (!el) return;
    el.style.transform = holderT(h, p); const pn = el.querySelector('.panel'); if (pn) pn.style.transform = panelT(p, side);
  }, i * 580));
  if (window.RoomGL) RoomGL.poke(seq.length * 580 + 1000);
}
/* sei in mezzo a dove esce il carrello? (allora la telecamera si sposta anche camminando) */
function tourSwInWay(st, s) {
  const k = cam.walk; if (!k) return false;
  const it = st.it, { g } = tourSwGeo(it), r = (it.rot || 0) * Math.PI / 180, dx = k.x - it.x, dz = k.z - it.z, M = 35;
  const lx = dx * Math.cos(r) - dz * Math.sin(r), lz = dx * Math.sin(r) + dz * Math.cos(r);
  if (s.pose === 'table') { const C = tourSwCenter(g, s); return Math.abs(lx - C.lx) < g.h / 2 + M && Math.abs(lz - C.lz) < g.w / 2 + M; }
  return Math.abs(lx + swingZ(g, s.h)) < 10 + M && lz > g.W / 2 - M && lz < g.x0 + g.travel + g.w + g.gap + g.post + M;
}
/* o.stay: aperto toccandolo nel 3D, mentre cammini: la telecamera resta dov'è (vale anche per i comandi dopo, finché non si chiude);
   con "Apri" la telecamera va a inquadrarlo */
const tourSwSt = () => (TOUR.sw && TOUR.stops.find(s => s.it.id === TOUR.sw.id)) || TOUR.stops[TOUR.i];
function tourSwTo(next, o = {}) {
  const st = tourSwSt(); if (!TOUR.on || (TOUR.mode !== 'in' && TOUR.mode !== 'over') || !tourSwOk(st)) return;
  tourStopAuto();
  if (TOUR.mode === 'over') o = Object.assign({}, o, { stay: true });   // dall'alto: si apre lì, tu resti dove sei
  const it = st.it, { d, c, g } = tourSwGeo(it), from = tourSwOf(st);
  const to = { id: it.id, h: Math.max(0, Math.min(g.L - 1, next.h)), pose: d.noTable && next.pose === 'table' ? 'out' : next.pose, side: next.side === 'B' ? 'B' : 'A' };
  tourSwMove(it, g, from, to);
  if (o.stay != null) TOUR.swStay = o.stay;
  TOUR.sw = to; tourCard();
  if (to.pose === 'in') {
    const sh = () => { if (window.RoomGL && RoomGL.on) RoomGL.sharpItem(it.id); };
    if (TOUR.swStay) sh(); else tourFly(tourStopPose(st), 1300, sh);
    return;
  }
  if (from.pose === 'in' && tourSwHit(st, to)) tourMsg('Aperto tocca un muro o un espositore');
  const slots = [to.h, to.h + g.L];
  // da vicino: le due facce del carrello aperto in definizione piena
  const sharp = () => { if (window.RoomGL && RoomGL.on && TOUR.sw === to) RoomGL.sharpBy(u => { const e = u.el.closest('[data-slot]'); return u.item.dataset.id === it.id && !!e && slots.includes(+e.dataset.slot); }); };
  if (TOUR.swStay && (TOUR.mode === 'over' || !tourSwInWay(st, to))) { sharp(); return; }
  tourFly(tourSwPose(st, to), from.pose === 'in' ? 1500 : 1100, sharp);
}
function tourSwSet(p, o) { const s = tourSwOf(tourSwSt()); tourSwTo({ h: s.h, pose: p, side: s.side }, o); }
function tourSwStep(dh) { const s = tourSwOf(tourSwSt()); tourSwTo({ h: s.h + dh, pose: s.pose === 'in' ? 'out' : s.pose, side: s.side }); }
function tourSwSide(side) { const s = tourSwOf(tourSwSt()); tourSwTo({ h: s.h, pose: s.pose === 'in' ? 'out' : s.pose, side }); }
/* Interagisci (dall'alto): toccando un carrello si apre senza entrare nella tappa */
function tourActToggle() {
  TOUR.act = !TOUR.act; tourUI();
  tourMsg(TOUR.act ? 'Tocca un carrello per aprirlo' : 'Tocca un espositore per entrare');
}
/* uscendo dalla tappa il carrello rientra (senza muovere la telecamera) */
function tourSwShut() {
  const s = TOUR.sw; TOUR.sw = null; TOUR.swStay = false; if (!s || s.pose === 'in') return;
  const it = room && room.items.find(o => o.id === s.id); if (!it || !DISP[it.disp] || !comps[it.comp]) return;
  tourSwMove(it, swingDims(DISP[it.disp], comps[it.comp], 1), s, Object.assign({}, s, { pose: 'in' }));
}
function tourSwHTML(st, s) {
  const { d, c, g } = tourSwGeo(st.it), [nA, nB] = d.sideNames || ['A', 'B'], smp = SAMPLE[c.slots[s.h + (s.side === 'B' ? g.L : 0)]];
  const b = (on, fn, t) => `<button class="${on ? 'on' : ''}" onclick="${fn}">${t}</button>`;
  return `<div class="tr-swrow">
    <div class="tr-swnav"><button class="tr-btn sq" onclick="tourSwStep(-1)" title="Carrello a sinistra"${s.h > 0 ? '' : ' disabled'}>‹</button><span>Carrello <b>${s.h + 1}</b> di ${g.L}</span><button class="tr-btn sq" onclick="tourSwStep(1)" title="Carrello a destra"${s.h < g.L - 1 ? '' : ' disabled'}>›</button></div>
    <div class="tr-seg">${b(false, "tourSwSet('in')", 'Chiudi')}${b(s.pose === 'out', "tourSwSet('out')", 'Aperto')}${d.noTable ? '' : b(s.pose === 'table', "tourSwSet('table')", 'A tavolo')}</div>
    <div class="tr-seg">${b(s.side === 'A', "tourSwSide('A')", 'Lato ' + nA)}${b(s.side === 'B', "tourSwSide('B')", 'Lato ' + nB)}</div></div>
    <div class="tr-swinfo"><b>${smp ? `${esc(smp.s)} · ${esc(smp.c)}` : 'Posto vuoto'}</b>${d.geo && d.geo.ext ? `<span>Ingombro aperto ${plFmt(d.geo.ext)} cm · chiuso ${plFmt(d.geo.w)} cm</span>` : ''}</div>`;
}
function tourStep(d) { if (!TOUR.stops.length) return; TOUR.i = (TOUR.i + d + TOUR.stops.length) % TOUR.stops.length; tourCard(); }
/* a ogni immagine: punti numerati sopra le tappe (dall'alto) e bussola (dentro) */
function tourPins() {
  const u = document.querySelector('#room3d .tr-ui'), sc = document.getElementById('roomScene'); if (!u || !sc) return;
  const pins = u.querySelector('.tr-pins'), comp = u.querySelector('.tr-comp'), k = cam.walk;
  const inside = TOUR.mode === 'in' || (TOUR.mode === 'fly' && TOUR.wasIn);
  if (comp) {
    comp.hidden = !inside || !k;
    if (inside && k) {
      const deg = Math.round(((k.yaw % 360) + 360) % 360);
      comp.innerHTML = `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
        <g transform="rotate(${-deg} 22 22)"><text x="22" y="9" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">N</text></g>
        <path d="M22 22L15 8A16 16 0 0 1 29 8Z" fill="rgba(255,255,255,.28)"/><circle cx="22" cy="22" r="3" fill="#fff"/></svg>
        <div><b>${deg}°</b><span>Trascina per guardarti intorno</span></div>`;
    }
  }
  // sopra i muri (niente soffitto): chiaro quando sei dentro, scuro dall'alto
  if (k && window.RoomGL && RoomGL.on && RoomGL.scene) {
    const t = Math.max(0, Math.min(1, ((k.y != null ? k.y : PL_EYE) - room.h - 60) / 500)), A = [0xe4, 0xe2, 0xdd], B = [0x16, 0x17, 0x1a];
    RoomGL.scene.background.setRGB(...A.map((a, i) => (a + (B[i] - a) * t) / 255));
  }
  const show = TOUR.mode === 'over' || TOUR.mode === 'build';
  pins.style.visibility = show && TOUR.mode === 'over' ? '' : 'hidden';
  if (!show) return;
  // ancore invisibili nella stanza (sopra ogni tappa): dove cadono sullo schermo
  if (!sc.querySelector('.tr-anc')) sc.insertAdjacentHTML('beforeend', TOUR.stops.map((s, i) => `<i class="tr-anc" data-i="${i}" style="transform:translate3d(${s.it.x}px,${-(s.top + 40)}px,${s.it.z}px)"></i>`).join(''));
  const r0 = document.getElementById('room3d').getBoundingClientRect();
  sc.querySelectorAll('.tr-anc').forEach(a => {
    const p = pins.children[+a.dataset.i]; if (!p) return;
    const r = a.getBoundingClientRect(), y = r.top - r0.top; p.style.left = (r.left - r0.left).toFixed(1) + 'px'; p.style.top = y.toFixed(1) + 'px';
    p.classList.toggle('dn', y < 240);                // vicino alla barra in alto: l'anteprima va sotto il punto
  });
}
