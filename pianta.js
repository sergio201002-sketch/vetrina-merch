'use strict';
/* ════════════════════════════════════════════════════════════
   PIANTA DEL NEGOZIO — un'ambientazione con la pianta vera del negozio: muri, pareti, colonne, scale, porte,
   finestre e scritte disegnati come in un CAD (misure in cm, griglia, aggancio agli spigoli, quote da muro a muro,
   annulla), e sopra la stanza 3D con gli espositori del cliente e la camminata dentro il negozio.
   Dati in room.plan: { walls: [{ id, x1, z1, x2, z2, t, h }], cols: [{ id, x, z, w, d, round, h }],
     stairs: [{ id, x, z, w, l, n, h, rot }], doors: [{ id, wall, c, w, h, kind: 'door' | 'win', sill, flip }],
     texts: [{ id, x, z, s, size }], lights: [{ id, k: 'spot' (x, z, tx, tz, ty: dove punta; bin: id del binario dove sta) | 'led' (x1, z1, x2, z2) | 'bin' (binario bianco a soffitto, x1, z1, x2, z2: non fa luce, ci stanno i faretti),
     t: cal / neu / fre, p: potenza 0-2, a: fascio str / lar, h: altezza }],
     pics: [{ id, wall, c, side: 1 | -1 (faccia del muro), y: da terra (bordo basso), w, h, ik (foto caricata) | logo (PL_LOGOS), ar: h / w della foto,
     free: proporzioni libere, fr: cornice '' | 'k' nera | 'w' bianca }] }  (c = centro della porta o del quadro, in cm dall'inizio del muro).
   Stesse coordinate della stanza: x verso destra, z verso il basso della pianta, 1 = 1 cm. Dopo ogni modifica
   tutto si sposta perché la pianta parta da 0, 0, e room.w × room.d è l'ingombro (pavimento e vista 3D).
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
#viewRoom.planroom .room-plan { flex: 1.3; background: #fbfbf9; }
#viewRoom.planroom.pl-big .room-plan { flex: 3; }
#viewRoom.planroom.pl-big .room-3d { flex: 1; min-height: 150px; }
#viewRoom.planroom.pl-3d .room-plan { flex: .6; }
.pwall { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-style: preserve-3d; }
.pbgf { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.pl-svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; user-select: none; -webkit-user-select: none; }
.pl-bar { position: absolute; left: 6px; right: 6px; top: 6px; display: flex; gap: 6px; flex-wrap: wrap; justify-content: space-between; z-index: 3; pointer-events: none; }
.pl-bar > div { display: flex; gap: 2px; flex-wrap: wrap; pointer-events: auto; background: rgba(255,255,255,.94); border: 1px solid var(--border); border-radius: 10px; padding: 3px; box-shadow: 0 2px 8px rgba(0,0,0,.06); }
.pl-bar button { border: none; background: transparent; font-size: 12px; font-weight: 700; padding: 5px 8px; border-radius: 7px; cursor: pointer; color: var(--dark); display: inline-flex; align-items: center; gap: 4px; }
.pl-bar button:hover { background: #efeee9; }
.pl-bar button.on { background: var(--dark); color: #fff; }
.pl-bar button:disabled { opacity: .3; cursor: default; background: transparent; }
.pl-bar svg { width: 15px; height: 15px; flex: none; }
/* la misura scelta con lo strumento Distanze: le sue scelte sopra la pianta (anche sul telefono, senza scendere) */
.pl-dcard { position: absolute; left: 8px; bottom: 40px; z-index: 4; width: min(330px, calc(100% - 16px)); max-height: 60%; overflow: auto; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 8px 10px; box-shadow: 0 6px 18px rgba(0,0,0,.14); font-size: 12.5px; }
.pl-dcard h4 { margin: 0 0 2px; font-size: 14px; }
.pl-dcard .s { margin: 6px 0 3px; color: var(--mid); font-size: 12px; }
.pl-dcard .btns { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; }
.pl-dcard .btn { padding: 5px 9px; font-size: 12px; }
.pl-dcard h4 .w { font-weight: 500; font-size: 12px; color: var(--mid); }
.pl-dcard .r { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 5px; }
.pl-dcard .r .l { color: var(--mid); font-size: 12px; margin-right: 2px; }
.pl-dcard input { padding: 4px 6px; font-size: 13px; }
.pl-dcard.pl-dside { position: static; width: auto; max-height: none; overflow: visible; box-shadow: none; border: 0; padding: 0; font-size: 13px; }
.pl-dcard.pl-dside h4 { text-transform: none; letter-spacing: 0; font-size: 15px; color: var(--dark); margin: 0 0 4px; }
.pl-dcard.below { position: static; width: auto; max-height: none; margin: 8px 10px 12px; order: 1; flex-shrink: 0; }
.pl-hint { position: absolute; left: 8px; right: 8px; bottom: 6px; z-index: 3; font-size: 11.5px; color: #55524b; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; pointer-events: none; }
.pl-hint > span { background: rgba(255,255,255,.9); padding: 3px 8px; border-radius: 8px; }
.pl-hint .pl-len { pointer-events: auto; display: inline-flex; gap: 3px; align-items: center; background: var(--dark); color: #fff; padding: 3px 4px 3px 9px; border-radius: 9px; font-weight: 700; }
.pl-hint .pl-len[hidden] { display: none; }
.pl-len input { width: 66px; border: none; border-radius: 6px; padding: 4px 6px; font: inherit; font-weight: 800; color: var(--dark); }
.pl-len button { border: none; background: rgba(255,255,255,.16); color: #fff; border-radius: 6px; padding: 4px 7px; font-weight: 800; cursor: pointer; font-size: 12px; }
.pl-len button:hover { background: var(--red); }
.walkpad { position: absolute; right: 14px; bottom: 14px; z-index: 6; display: grid; grid-template-columns: repeat(3, 46px); grid-auto-rows: 46px; gap: 5px; }
.walkpad button { border: none; border-radius: 12px; background: rgba(17,17,17,.78); color: #fff; font-size: 18px; font-weight: 800; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; }
.walkpad button:active { background: var(--red); }
.plprops .t { font-weight: 800; font-size: 14px; margin-bottom: 6px; }
.plprops .s { font-size: 12px; color: var(--mid); margin: 2px 0 8px; }
.plprops .btns { display: flex; gap: 5px; flex-wrap: wrap; margin: 6px 0; }
.plprops .row input[type=text] { flex: 1; min-width: 0; border: 1px solid var(--border); border-radius: 6px; padding: 5px 6px; background: var(--bg); }
.plhelp { font-size: 12px; color: var(--mid); line-height: 1.5; }
.plhelp p { margin: 0 0 6px; }
.plhelp b { color: var(--dark); }
details.plq { margin-top: 8px; font-size: 12px; }
details.plq summary { cursor: pointer; font-weight: 700; color: var(--dark); margin-bottom: 8px; }
.pl-link { position: absolute; left: 6px; right: 6px; bottom: 6px; z-index: 4; background: rgba(255,255,255,.96); border: 1px solid var(--border); border-radius: 12px; padding: 7px 8px; box-shadow: 0 4px 16px rgba(0,0,0,.1); font-size: 12px; }
.pl-link[hidden], .pl-linking .pl-hint { display: none; }
.pl-link .h { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; color: var(--mid); }
.pl-link .h b { color: #1f6fd1; font-size: 13px; }
.pl-link .l { margin: 4px 0 6px; color: var(--dark); font-weight: 700; line-height: 1.6; }
.pl-link .l i { font-style: normal; display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px; border-radius: 50%; background: #1f6fd1; color: #fff; font-size: 10.5px; margin-right: 3px; }
.pl-link .b { display: flex; gap: 4px; flex-wrap: wrap; }
.pl-link button { border: 1px solid var(--border); background: #fff; font-size: 12px; font-weight: 700; padding: 6px 9px; border-radius: 8px; cursor: pointer; color: var(--dark); }
.pl-link button:hover { background: #efeee9; }
.pl-link button:disabled { opacity: .35; cursor: default; background: #fff; }
.pl-link button.dark { background: var(--dark); color: #fff; border-color: var(--dark); }
.pl-link button.blue { background: #1f6fd1; color: #fff; border-color: #1f6fd1; }
.pl-link .g { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; margin: -2px 0 6px; color: var(--mid); font-weight: 700; }
@media (max-width: 1000px) { .pl-tools .lb { display: none; } .pl-bar button { padding: 6px 7px; } }
@media (max-width: 720px) { #viewRoom.planroom .room-main { height: 88vh; } #viewRoom.planroom .room-plan { flex: 1.5; } #plHintTxt { display: none; } }
</style>`);

const PL_EYE = 160;          // occhi a 1,60 m da terra nella camminata
const PL_LOW = 14;           // muri "tagliati": restano alti 14 cm, come in una sezione
const PL_C = { face: '#ebe9e3', jamb: '#dcd9d1', top: '#a8a49b', low: '#9a968c', glass: 'rgba(150,190,215,.30)', frame: '#3a3b3f', handle: '#c9ccd0', tread: '#dcd8cf', riser: '#ebe8e1', sside: '#cdc8bd', col: '#eceae5' };
const PL_KEY = { wall: 'walls', col: 'cols', stair: 'stairs', door: 'doors', text: 'texts', light: 'lights', shot: 'shots', pic: 'pics' };
// viste della pianta: più dall'alto delle stanze normali (un negozio intero è largo e basso)
const PLAN_VIEWS = { front: { yaw: 0, tilt: 30 }, persp: { yaw: -30, tilt: 34 }, persp2: { yaw: 30, tilt: 34 }, top: { yaw: 0, tilt: 85 } };
let plV = null;               // vista della pianta: s = px per cm, ox / oy = dove sta lo 0, 0 sullo schermo
let plStatic = null;          // disegno fisso della pianta (si rifà solo quando cambia qualcosa)
let plInfo = null;            // perimetro, verso l'interno di ogni muro, pavimento
let plUndo = [], plRedo = [], plRoomId = null, plLastWalk = null;
const PLS = { tool: 'sel', sel: null, chain: null, cur: null, meas: null, ortho: true, quote: true, shift: false, drag: null, ptrs: new Map(), pinch: null, hoverNode: null, multi: [] };

/* ── geometria ── */
const plList = k => room.plan[PL_KEY[k]];
const plEl = (k, id) => { const l = plList(k); return l ? l.find(x => x.id === id) : null; };
const plW = id => room.plan.walls.find(w => w.id === id);
const plWH = w => w.h || room.h;
const plSame = (ax, az, bx, bz) => Math.abs(ax - bx) < 0.6 && Math.abs(az - bz) < 0.6;
const plFmt = v => String(Math.round(v * 10) / 10).replace('.', ',');
const plR5 = v => Math.round(v / 5) * 5;
const plR1 = v => Math.round(v * 10) / 10;
const plCenterOn = () => ui.plCenter !== false;       // ancoraggio al centro dei muri (bottone "Centro")
function plG(w) { const dx = w.x2 - w.x1, dz = w.z2 - w.z1, L = Math.hypot(dx, dz) || 0.001; return { L, ux: dx / L, uz: dz / L, nx: -dz / L, nz: dx / L }; }
function plSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1e-6;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / L2)), x = x1 + t * dx, z = z1 + t * dz;
  return { d: Math.hypot(px - x, pz - z), t, x, z };
}
function plPip(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
/* punto nelle coordinate di un oggetto girato (scala, espositore): come rotateY del CSS */
function plLocal(o, x, z) { const a = (o.rot || 0) * Math.PI / 180, dx = x - o.x, dz = z - o.z; return { x: dx * Math.cos(a) - dz * Math.sin(a), z: dx * Math.sin(a) + dz * Math.cos(a) }; }
function plEndsAt(x, z) {
  const out = [];
  room.plan.walls.forEach(w => { if (plSame(x, z, w.x1, w.z1)) out.push({ o: w, e: 'a' }); if (plSame(x, z, w.x2, w.z2)) out.push({ o: w, e: 'b' }); });
  return out;
}
const plSetEnd = (o, e, x, z) => { if (e === 'a') { o.x1 = x; o.z1 = z; } else { o.x2 = x; o.z2 = z; } };
/* porte, finestre e quadri restano dove sono quando si spostano gli spigoli dei muri: prima se ne prende il punto, poi si rimette */
function plDoorAbs() { return [...room.plan.doors, ...(room.plan.pics || [])].map(d => { const w = plW(d.wall); if (!w) return null; const g = plG(w); return { d, x: w.x1 + g.ux * d.c, z: w.z1 + g.uz * d.c }; }).filter(Boolean); }
function plDoorFix(abs) { abs.forEach(({ d, x, z }) => { const w = plW(d.wall); if (!w) return; const g = plG(w); d.c = plR1(Math.max(d.w / 2, Math.min(g.L - d.w / 2, (x - w.x1) * g.ux + (z - w.z1) * g.uz))); }); }

/* Incroci: in un angolo un muro si allunga fino alla faccia esterna dell'altro e l'altro si ferma sulla sua faccia
   interna (niente buchi né pezzi doppi negli spigoli); a "T" il muro che arriva si ferma sulla faccia di quello che passa.
   Per ogni estremo: e = quanto si allunga (negativo = si accorcia), o = spessore del muro che c'è lì (per le misure
   da muro a muro), j = attaccato a un altro muro (la testa non si vede) */
function plJoints() {
  const W = room.plan.walls, J = {};
  W.forEach(w => { J[w.id] = { a: { e: 0, o: 0, j: false }, b: { e: 0, o: 0, j: false } }; });
  W.forEach((w, i) => {
    const g = plG(w);
    [['a', w.x1, w.z1], ['b', w.x2, w.z2]].forEach(([end, px, pz]) => {
      const at = [], r = J[w.id][end];
      let tee = null;
      W.forEach((o, k) => {
        if (o === w) return;
        if (plSame(px, pz, o.x1, o.z1) || plSame(px, pz, o.x2, o.z2)) at.push(k);
        else if (!tee) { const s = plSeg(px, pz, o.x1, o.z1, o.x2, o.z2); if (s.d < 0.6 && s.t > 0.001 && s.t < 0.999) tee = o; }
      });
      if (tee) { const go = plG(tee), sn = Math.abs(g.ux * go.uz - g.uz * go.ux) || 1; Object.assign(r, { e: -Math.min(tee.t * 2, tee.t / 2 / sn), o: tee.t, j: true }); return; }
      if (at.length !== 1) { r.j = at.length > 1; return; }
      const o = W[at[0]], go = plG(o), sn = Math.abs(g.ux * go.uz - g.uz * go.ux);
      r.j = true;
      if (sn < 0.05) return;                                   // in fila: si toccano di testa
      r.o = o.t;
      r.e = (i < at[0] ? 1 : -1) * Math.min(o.t * 2, o.t / 2 / sn);
    });
  });
  return J;
}
const plIn = (w, J) => plG(w).L - (J[w.id].a.o + J[w.id].b.o) / 2;   // lunghezza da muro a muro (filo interno)
const plDoorsOf = w => room.plan.doors.filter(d => d.wall === w.id).sort((a, b) => a.c - b.c);
/* pezzi del muro lungo la sua lunghezza (a, b) e in altezza (y0, y1, in cm da terra): pieni, sopra le porte,
   sotto e sopra le finestre, vetro */
function plPieces(w, J) {
  const g = plG(w), H = plWH(w), j = J[w.id], s0 = -j.a.e, s1 = g.L + j.b.e, out = [];
  let s = s0, first = true;
  plDoorsOf(w).forEach(d => {
    const a = Math.max(0, d.c - d.w / 2), b = Math.min(g.L, d.c + d.w / 2);
    if (b - a < 1 || a < s - 0.1) return;
    if (a > s + 0.1) out.push({ a: s, b: a, y0: 0, y1: H, ea: first && j.a.j, eb: false });
    first = false;
    if (d.kind === 'win') {
      const sill = Math.min(H, Math.max(0, d.sill || 0)), top = Math.min(H, sill + (d.h || 150));
      if (sill > 0.5) out.push({ a, b, y0: 0, y1: sill, op: 1 });
      if (top < H - 0.5) out.push({ a, b, y0: top, y1: H, op: 1 });
      if (top > sill) out.push({ a, b, y0: sill, y1: top, glass: 1 });
    } else { const dh = Math.min(H, d.h || 210); if (dh < H - 0.5) out.push({ a, b, y0: dh, y1: H, op: 1 }); }
    s = b;
  });
  if (s1 > s + 0.1) out.push({ a: s, b: s1, y0: 0, y1: H, ea: first && j.a.j, eb: j.b.j });
  return out;
}
/* Perimetro: il giro chiuso più grande formato dai muri (facce della pianta). Serve per il pavimento, per sapere da che
   parte è l'interno di ogni muro e per "tagliare" in 3D i muri esterni che stanno davanti alla telecamera */
function plTopology() {
  const W = room.plan.walls, pts = [];
  const key = (x, z) => { for (let i = 0; i < pts.length; i++) if (plSame(pts[i][0], pts[i][1], x, z)) return i; pts.push([x, z]); return pts.length - 1; };
  W.forEach(w => { key(w.x1, w.z1); key(w.x2, w.z2); });
  const n0 = pts.length, edges = [];
  W.forEach(w => {
    const on = [];
    for (let k = 0; k < n0; k++) { const s = plSeg(pts[k][0], pts[k][1], w.x1, w.z1, w.x2, w.z2); if (s.d < 0.6 && s.t > 0.001 && s.t < 0.999) on.push([s.t, k]); }
    on.sort((p, q) => p[0] - q[0]);
    const seq = [key(w.x1, w.z1), ...on.map(o => o[1]), key(w.x2, w.z2)];
    for (let i = 0; i + 1 < seq.length; i++) if (seq[i] !== seq[i + 1]) edges.push([seq[i], seq[i + 1], w.id]);
  });
  const out = pts.map(() => []);
  edges.forEach(([u, v, id], e) => {
    out[u].push({ to: v, e, id, a: Math.atan2(pts[v][1] - pts[u][1], pts[v][0] - pts[u][0]) });
    out[v].push({ to: u, e, id, a: Math.atan2(pts[u][1] - pts[v][1], pts[u][0] - pts[v][0]) });
  });
  out.forEach(l => l.sort((p, q) => p.a - q.a));
  const used = new Set(); let best = null;
  out.forEach((l, u0) => l.forEach(h0 => {
    let u = u0, h = h0, guard = 0; const face = [];
    while (guard++ < 4000) {
      const k = u + '>' + h.e; if (used.has(k)) break; used.add(k);
      face.push([pts[u][0], pts[u][1], h.id, h.e]);
      const l2 = out[h.to], back = l2.findIndex(x => x.e === h.e);
      const nx = l2[(back + l2.length - 1) % l2.length];
      u = h.to; h = nx;
    }
    if (face.length < 3) return;
    let A = 0; face.forEach((p, i) => { const q = face[(i + 1) % face.length]; A += p[0] * q[1] - q[0] * p[1]; });
    if (!best || Math.abs(A) > best.A) best = { A: Math.abs(A), face };
  }));
  const poly = best && best.A / 2 > 5000 ? best.face.map(p => [p[0], p[1]]) : null, perim = new Set(), nin = {};
  // muri del giro: i lati percorsi una volta sola (una parete che entra nel negozio e finisce si percorre andata e ritorno)
  if (poly) { const cnt = {}; best.face.forEach(p => { cnt[p[3]] = (cnt[p[3]] || 0) + 1; }); best.face.forEach(p => { if (cnt[p[3]] === 1) perim.add(p[2]); }); }
  W.forEach(w => {
    const g = plG(w), mx = (w.x1 + w.x2) / 2, mz = (w.z1 + w.z2) / 2, k = w.t / 2 + 4;
    const s = poly ? (plPip(mx + g.nx * k, mz + g.nz * k, poly) ? 1 : -1) : (((room.w / 2 - mx) * g.nx + (room.d / 2 - mz) * g.nz) >= 0 ? 1 : -1);
    nin[w.id] = [g.nx * s, g.nz * s];
    if (!poly) perim.add(w.id);               // nessun giro chiuso: ogni muro si può tagliare
  });
  return { poly, perim, nin };
}
/* pavimento dentro il perimetro, a rettangoli (anche per le piante a L); i lati obliqui seguiti a gradini fitti */
function plFloorRects(poly) {
  if (!poly) return [{ x0: 0, z0: 0, x1: room.w, z1: room.d }];
  const xs = new Set(), zs = new Set();
  poly.forEach((p, i) => {
    xs.add(Math.round(p[0])); zs.add(Math.round(p[1]));
    const q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dz = q[1] - p[1];
    if (Math.abs(dx) > 1 && Math.abs(dz) > 1) {
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 20);
      for (let k = 1; k < n; k++) { xs.add(Math.round(p[0] + dx * k / n)); zs.add(Math.round(p[1] + dz * k / n)); }
    }
  });
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b), rows = [];
  for (let j = 0; j + 1 < Z.length; j++) {
    let run = null;
    for (let i = 0; i + 1 < X.length; i++) {
      if (plPip((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2, poly)) { if (run) run.x1 = X[i + 1]; else rows.push(run = { x0: X[i], x1: X[i + 1], z0: Z[j], z1: Z[j + 1] }); }
      else run = null;
    }
  }
  const outR = [];
  rows.forEach(r => { const up = outR.find(o => o.x0 === r.x0 && o.x1 === r.x1 && o.z1 === r.z0); if (up) up.z1 = r.z1; else outR.push(r); });
  return outR;
}

/* ════════════════════════════════════════════════════════════
   3D: muri, colonne, scale e pavimento come facce CSS (le ridisegna anche il 3D veloce, roomgl.js)
   ════════════════════════════════════════════════════════════ */
const plFace = (w, h, bg, tf, extra = '') => `<div class="bx pwf" style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background:${bg};transform:${tf}${extra}"></div>`;
const plT3 = (x, y, z, r) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px)${r ? ' ' + r : ''}`;
/* parallelepipedo lungo il muro: da a a b, da y0 a y1 (cm da terra), spesso t centrato; ea / eb = senza testa (attaccato).
   tile = le facce (1 = +z, -1 = -z) dentro al negozio: classe ptile e background-position = dove sta la faccia sul muro
   (x dall'inizio del muro, y da 1000 cm da terra in giù), per il rivestimento con la mattonella (roomgl.js) */
function plBox(a, b, y0, y1, t, ea, eb, top, tile, wc) {
  const L = b - a, H = y1 - y0; if (L < 0.2 || H < 0.2) return '';
  const fcol = wc ? AMB_WALLS[wc][1] : PL_C.face, jcol = wc ? fcol : PL_C.jamb;   // muro col suo colore: niente rivestimento
  if (wc) tile = null;
  const fc = sd => { const f = plFace(L, H, fcol, plT3(a, -y1, sd * t / 2), tile && tile.includes(sd) ? `;background-position:${(-a).toFixed(1)}px ${(y1 - 1000).toFixed(1)}px` : '');
    return tile && tile.includes(sd) ? f.replace('class="bx pwf"', 'class="bx pwf ptile"') : f; };
  let h = fc(1) + fc(-1) + plFace(L, t, top, plT3(a, -y1, t / 2, 'rotateX(-90deg)'));
  if (y0 > 0.5) h += plFace(L, t, jcol, plT3(a, -y0, t / 2, 'rotateX(-90deg)'));
  if (!ea) h += plFace(t, H, jcol, plT3(a, -y1, t / 2, 'rotateY(90deg)'));
  if (!eb) h += plFace(t, H, jcol, plT3(b, -y1, t / 2, 'rotateY(90deg)'));
  return wc ? h.replace(/class="bx pwf"/g, `class="bx pwf" data-wc="${wc}"`) : h;
}
/* un muro: intero (data-wall="pw…") e tagliato basso (data-wall="pl…"), uno dei due nascosto secondo la vista */
function plWall3D(w, i, J) {
  const g = plG(w), rot = `rotateY(${(Math.atan2(-g.uz, g.ux) * 180 / Math.PI).toFixed(3)}deg)`;
  let full = '', low = '';
  const tile = plInfo && plInfo.perim.has(w.id) ? [plWallSide(w)] : [1, -1];   // rivestimento: dentro al negozio (le pareti interne da tutti e due i lati)
  const wc = w.col && AMB_WALLS[w.col] ? w.col : null;   // colore suo (es. pareti divisorie scure coi muri bianchi)
  plPieces(w, J).forEach(p => {
    if (p.glass) {
      const gw = p.b - p.a, gh = p.y1 - p.y0, f = 5, fr = (x, y, w, h) => [1, -1].map(s => plFace(w, h, PL_C.frame, plT3(p.a + x, -(p.y0 + y + h), s * 0.8))).join('');
      full += plFace(gw, gh, PL_C.glass, plT3(p.a, -p.y1, 0)) + fr(0, 0, f, gh) + fr(gw - f, 0, f, gh) + fr(0, 0, gw, f) + fr(0, gh - f, gw, f) + (gw > 160 ? fr(gw / 2 - f / 2, 0, f, gh) : '');
      return;
    }
    full += plBox(p.a, p.b, p.y0, p.y1, w.t, p.ea, p.eb, PL_C.top, tile, wc);
    if (p.y0 < 0.5) low += plBox(p.a, p.b, 0, Math.min(p.y1, PL_LOW), w.t, p.ea, p.eb, PL_C.low, tile, wc);
  });
  // porta d'ingresso (muri del perimetro): a vetri col telaio, a due ante se è larga, maniglioni in acciaio; le porte interne restano aperte
  if (plInfo && plInfo.perim.has(w.id)) plDoorsOf(w).forEach(d => {
    if (d.kind === 'win') return;
    const a = Math.max(0, d.c - d.w / 2), dw = Math.min(g.L, d.c + d.w / 2) - a, dh = Math.min(plWH(w), d.h || 210), f = 6, two = dw > 110;
    if (dw < 30) return;
    const fr = (x, y, ww, hh, col, z) => [1, -1].map(s => plFace(ww, hh, col || PL_C.frame, plT3(a + x, -(y + hh), s * (z || 0.8)))).join('');
    full += plFace(dw, dh, PL_C.glass, plT3(a, -dh, 0)) + fr(0, 0, f, dh) + fr(dw - f, 0, f, dh) + fr(0, dh - f, dw, f) + fr(0, 0, dw, 4) + (two ? fr(dw / 2 - f / 2, 0, f, dh) : '');
    (two ? [dw / 2 - 16, dw / 2 + 13.5] : [dw - 18]).forEach(x => { full += fr(x, dh * 0.5 - 55, 2.5, 110, PL_C.handle, 4); });
  });
  plPicsOf(w).forEach(q => { full += plPic3D(w, q); });   // quadri e loghi: stanno col muro intero (col muro tagliato basso non si vedono)
  const tf = `transform:translate3d(${w.x1}px,0px,${w.z1}px) ${rot}`;
  return `<div class="pwall" data-wall="pw${i}" style="${tf}">${full}</div><div class="pwall" data-wall="pl${i}" style="${tf};visibility:hidden">${low}</div>`;
}
function plCol3D(c) {
  const H = c.h || room.h;
  let h = '';
  if (c.round) {
    const r = c.w / 2, n = 16, fw = 2 * r * Math.sin(Math.PI / n), ap = r * Math.cos(Math.PI / n);
    for (let k = 0; k < n; k++) h += plFace(fw + 0.4, H, k % 2 ? PL_C.col : PL_C.face, `translate3d(0px,${(-H).toFixed(1)}px,0px) rotateY(${(360 * k / n).toFixed(2)}deg) translate3d(${(-fw / 2 - 0.2).toFixed(2)}px,0px,${ap.toFixed(2)}px)`);
    h += plFace(2 * r, 2 * r, PL_C.top, plT3(-r, -H, r, 'rotateX(-90deg)'), ';border-radius:50%');
  } else {
    const w = c.w, d = c.d;
    h = plFace(w, H, PL_C.face, plT3(-w / 2, -H, d / 2)) + plFace(w, H, PL_C.face, plT3(-w / 2, -H, -d / 2))
      + plFace(d, H, PL_C.jamb, plT3(-w / 2, -H, d / 2, 'rotateY(90deg)')) + plFace(d, H, PL_C.jamb, plT3(w / 2, -H, d / 2, 'rotateY(90deg)'))
      + plFace(w, d, PL_C.top, plT3(-w / 2, -H, d / 2, 'rotateX(-90deg)'));
  }
  return `<div class="pwall" style="transform:translate3d(${c.x}px,0px,${c.z}px)">${h}</div>`;
}
/* scala dritta: sale verso il fondo (z negativo nelle sue coordinate), gradini pieni fino a terra */
function plStair3D(s) {
  const n = Math.max(2, s.n | 0), H = s.h || room.h, rise = H / n, run = s.l / n, w = s.w;
  let h = '';
  for (let k = 0; k < n; k++) {
    const zf = s.l / 2 - k * run, hk = (k + 1) * rise;
    h += plFace(w, hk, PL_C.riser, plT3(-w / 2, -hk, zf)) + plFace(w, run, PL_C.tread, plT3(-w / 2, -hk, zf, 'rotateX(-90deg)'))
      + plFace(run, hk, PL_C.sside, plT3(-w / 2, -hk, zf, 'rotateY(90deg)')) + plFace(run, hk, PL_C.sside, plT3(w / 2, -hk, zf, 'rotateY(90deg)'));
  }
  h += plFace(w, H, PL_C.sside, plT3(-w / 2, -H, -s.l / 2));
  return `<div class="pwall" style="transform:translate3d(${s.x}px,0px,${s.z}px) rotateY(${s.rot || 0}deg)">${h}</div>`;
}
/* ── quadri e loghi sui muri (room.plan.pics): attaccati a un muro come le porte, su una delle sue due facce ──
   Quadro: la foto caricata (chiave 'QUADRO|' + id, con le altre foto: IMG, IndexedDB e copia online), un pannello spesso 2,5 cm
   con la cornice se c'è. Logo: in rilievo 1,2 cm dal muro, solo la scritta (il trasparente del PNG resta muro) e la sua ombra */
const PL_LOGOS = { emil: ['Emilgroup', 'img/prop_logo.png', 584 / 2400], emark: ['Simbolo Emilgroup', 'img/prop_mark.png', 384 / 394],
  emilceramica: ['Emilceramica', 'loghi/emilceramica.png', 348 / 900], ergon: ['Ergon', 'loghi/ergon.png', 231 / 900],
  provenza: ['Provenza', 'loghi/provenza.png', 61 / 872], viva: ['Viva', 'loghi/viva.png', 166 / 210] };
const plPicsOf = w => (room.plan.pics || []).filter(q => q.wall === w.id);
const plIsLogo = q => !!(q.logo || q.png);
/* dentro al suo muro: non più largo, non oltre le estremità né sopra l'altezza del muro */
function plPicFit(q) {
  const w = plW(q.wall); if (!w) return;
  const L = plG(w).L, H = plWH(w);
  if (q.w > L) { q.w = plR1(L); if (q.ar && (plIsLogo(q) || !q.free)) q.h = plR1(q.w * q.ar); }
  if (q.h > H) { q.h = plR1(H); if (q.ar && (plIsLogo(q) || !q.free)) q.w = plR1(q.h / q.ar); }
  q.c = plR1(Math.max(q.w / 2, Math.min(L - q.w / 2, q.c))); q.y = plR1(Math.max(0, Math.min(H - q.h, q.y)));
}
function plPicUrl(q) { return q.logo ? (PL_LOGOS[q.logo] || PL_LOGOS.emil)[1] : q.ik && IMG[q.ik] ? IMG[q.ik] : null; }
/* la faccia del muro dalla parte del punto (lato 1 = verso la normale del muro); senza punto quella dentro al negozio */
function plWallSide(w, p) {
  const g = plG(w);
  if (p) return ((p.x - w.x1) * g.nx + (p.z - w.z1) * g.nz) >= 0 ? 1 : -1;
  const n = plInfo && plInfo.nin[w.id]; return n && n[0] * g.nx + n[1] * g.nz < 0 ? -1 : 1;
}
function plPic3D(w, q) {
  const s = q.side < 0 ? -1 : 1, t = w.t / 2, logo = plIsLogo(q), dd = logo ? 1.2 : 2.5, u = plPicUrl(q), top = q.y + q.h;
  const zf = s * (t + dd), z0 = s > 0 ? t + dd : -t, xa = q.c - q.w / 2, xb = q.c + q.w / 2;
  // davanti: dall'altra faccia del muro girato di 180° (la foto non si legge allo specchio)
  const front = (x, y, ww, hh, bg, cls, dz = 0) => `<div class="bx ${cls}" style="width:${ww.toFixed(1)}px;height:${hh.toFixed(1)}px;background:${bg};transform:${plT3(s > 0 ? x : x + ww, -y, zf + s * dz, s > 0 ? '' : 'rotateY(180deg)')}"></div>`;
  const bg = u ? `url('${u}') center / ${logo ? '100% 100%' : 'cover'} no-repeat` : '#d9d6cf';
  let h = front(xa, top, q.w, q.h, bg, logo ? 'plogo' : 'ppic');
  if (logo) return h;
  const ec = q.fr === 'k' ? '#2a2a2e' : q.fr === 'w' ? '#f3f2ee' : '#e6e4df', fw = Math.min(4, q.w / 8, q.h / 8);
  // spessore del pannello (sopra, sotto, ai lati) e cornice davanti
  h += plFace(q.w, dd, ec, plT3(xa, -top, z0, 'rotateX(-90deg)')) + plFace(q.w, dd, ec, plT3(xa, -q.y, z0, 'rotateX(-90deg)'))
    + plFace(dd, q.h, ec, plT3(xa, -top, z0, 'rotateY(90deg)')) + plFace(dd, q.h, ec, plT3(xb, -top, z0, 'rotateY(90deg)'));
  if (q.fr === 'k' || q.fr === 'w') h += front(xa, top, q.w, fw, ec, 'pfr', 0.2) + front(xa, q.y + fw, q.w, fw, ec, 'pfr', 0.2)
    + front(xa, top - fw, fw, q.h - 2 * fw, ec, 'pfr', 0.2) + front(xb - fw, top - fw, fw, q.h - 2 * fw, ec, 'pfr', 0.2);
  return h;
}
/* nella pianta: una riga spessa sulla faccia del muro (blu i quadri, arancione i loghi, rossa quello scelto) */
function plPicSVG(w, g, q, px) {
  const s = q.side < 0 ? -1 : 1, o = s * (w.t / 2 + 3.5 * px), a = Math.max(0, q.c - q.w / 2), b = Math.min(g.L, q.c + q.w / 2);
  const sel = PLS.sel && PLS.sel.k === 'pic' && PLS.sel.id === q.id, col = sel ? '#c0102a' : plIsLogo(q) ? '#e8890c' : '#1f6fd1';
  const P = (sx, oo) => plPt([w.x1 + g.ux * sx + g.nx * oo, w.z1 + g.uz * sx + g.nz * oo]);
  return `<path d="M${P(a, o)}L${P(b, o)}" stroke="${col}" stroke-width="${sel ? 7 : 5}" ${plNS}/>`;
}
/* nuovo quadro o logo sul muro, nel punto p (o al centro del muro scelto) */
function plPicNew(w, p, o) {
  const g = plG(w), wd = Math.min(o.w, Math.max(20, g.L - 10)), c = p ? plSeg(p.x, p.z, w.x1, w.z1, w.x2, w.z2).t * g.L : g.L / 2;
  return Object.assign({ id: uid(), wall: w.id, side: plWallSide(w, p), c: plR5(Math.max(wd / 2, Math.min(g.L - wd / 2, c))), w: wd }, o, { w: wd });
}
function plPicFile(png, cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = png ? 'image/png,image/*' : 'image/*';
  inp.onchange = () => { if (inp.files[0]) cb(inp.files[0]); };
  inp.click();
}
/* la foto (o il logo PNG col trasparente) ridotta e messa con le altre foto: sempre una chiave nuova (un quadro duplicato
   tiene la sua); quella di prima si toglie se non la usa più nessuno */
async function plPicStore(file, png) {
  const bmp = await createImageBitmap(file), k = Math.min(1, (png ? 1200 : 1600) / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); if (bmp.close) bmp.close();
  const blob = await new Promise(r => cv.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.86)), ik = 'QUADRO|' + uid(), ar = cv.height / cv.width;
  cv.width = cv.height = 0;
  try { await idbPut(ik, { blob, name: file.name, upd: Date.now() }); } catch (e) {}
  IMG[ik] = URL.createObjectURL(blob);
  if (typeof uploadPhotoToDisk === 'function') uploadPhotoToDisk(ik, blob);   // copia online (PC e telefono)
  return { ik, ar };
}
const plPicBlobs = {};   // foto dei quadri tolti, per Annulla
async function plPicForget(ik) {
  if (!ik || !ik.startsWith('QUADRO|') || Object.values(scenes).some(s => s.plan && (s.plan.pics || []).some(q => q.ik === ik))) return;
  try { if (IMG[ik]) plPicBlobs[ik] = await (await fetch(IMG[ik])).blob(); } catch (e) {}
  try { await idbDel(ik); } catch (e) {}
  if (typeof deletePhotoFromDisk === 'function') deletePhotoFromDisk(ik);
}
function plPicsForget(before) { const now = new Set((room.plan.pics || []).map(q => q.ik)); before.forEach(q => { if (q.ik && !now.has(q.ik)) plPicForget(q.ik); }); }
/* dopo Annulla / Rifai: le foto dei quadri tornati si rimettono (sul telefono e online) */
async function plPicRevive() {
  for (const q of room.plan.pics || []) {
    const b = q.ik && plPicBlobs[q.ik]; if (!b) continue;
    delete plPicBlobs[q.ik];
    try { await idbPut(q.ik, { blob: b, name: 'quadro', upd: Date.now() }); } catch (e) {}
    if (typeof uploadPhotoToDisk === 'function') uploadPhotoToDisk(q.ik, b);
  }
}
async function plAddPic(p, kind, wall) {
  const best = wall ? { w: wall } : plNearWall(p, 16);
  if (!best) { toast('Clicca sopra un muro, dalla parte dove va appeso'); return; }
  const w = best.w;
  if (kind === 'logo') {
    plPush(); const q = plPicNew(w, p, { logo: 'emil', ar: PL_LOGOS.emil[2], w: 100, y: 200 }); q.h = plR1(q.w * q.ar); plPicFit(q);
    room.plan.pics = room.plan.pics || []; room.plan.pics.push(q);
    PLS.sel = { k: 'pic', id: q.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
    toast('Logo Emilgroup sul muro: a sinistra scegli un altro marchio o carica il tuo');
    return;
  }
  plPicFile(false, async f => {
    toast('Carico la foto del quadro…');
    let r; try { r = await plPicStore(f, false); } catch (e) { toast('Non riesco a leggere la foto: ' + e.message); return; }
    const W0 = r.ar > 1.2 ? 70 : 100;
    plPush(); const q = plPicNew(plW(w.id) || w, p, { ik: r.ik, ar: r.ar, w: W0, h: plR1(W0 * r.ar), fr: '' });
    q.y = plR5(Math.max(20, 160 - q.h / 2)); plPicFit(q);        // centro a 1,60 m da terra
    room.plan.pics = room.plan.pics || []; room.plan.pics.push(q);
    PLS.sel = { k: 'pic', id: q.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
  });
}
/* logo scelto tra quelli dei marchi, o il proprio (PNG col fondo trasparente) */
function plPicLogo(key) {
  const s = PLS.sel, q = s && s.k === 'pic' && plEl('pic', s.id); if (!q) return;
  const set = (o) => { plPush(); const old = q.ik; delete q.ik; delete q.png; delete q.logo; Object.assign(q, o); q.h = plR1(q.w * q.ar); plPicFit(q); plCommit(); plSideRefresh(); if (old && old !== q.ik) plPicForget(old); };
  if (key !== 'own') { set({ logo: key, ar: PL_LOGOS[key][2] }); return; }
  plPicFile(true, async f => {
    let r; try { r = await plPicStore(f, true); } catch (e) { toast('Non riesco a leggere il file: ' + e.message); return; }
    set({ ik: r.ik, ar: r.ar, png: true });
    toast('Logo caricato. Se ha il fondo trasparente (PNG) sul muro resta solo la scritta');
  });
}
function plPicPhoto() {
  const s = PLS.sel, q = s && s.k === 'pic' && plEl('pic', s.id); if (!q) return;
  plPicFile(false, async f => {
    let r; try { r = await plPicStore(f, false); } catch (e) { toast('Non riesco a leggere la foto: ' + e.message); return; }
    plPush(); const old = q.ik; q.ik = r.ik; q.ar = r.ar; if (!q.free) q.h = plR1(q.w * q.ar);
    plPicFit(q); plCommit(); plSideRefresh(); if (old) plPicForget(old);
  });
}
function planScene3D() {
  plInfo = plTopology();
  const J = plJoints();
  let h = plFloorRects(plInfo.poly).map(r => `<div class="rfloor${room.grid !== false ? ' grid' : ''}" style="width:${r.x1 - r.x0}px;height:${r.z1 - r.z0}px;transform:translate3d(${r.x0}px,0px,${r.z0}px) rotateX(90deg);background-position:${-r.x0}px ${-r.z0}px"></div>`).join('');
  // nella costruzione del tour la piantina del cliente sta sul pavimento e i muri si alzano dalle sue righe
  const bg = room.plan.bg;
  if (window.TOUR && TOUR.floorBg && bg && !bg.hide && IMG[bg.ik])
    h += `<div class="pwall" data-wall="pbg"><div class="pbgf" style="width:${(bg.iw * bg.s).toFixed(1)}px;height:${(bg.ih * bg.s).toFixed(1)}px;transform:translate3d(${bg.x}px,-0.8px,${bg.z}px) rotateX(90deg);background:url('${IMG[bg.ik]}') 0 0 / 100% 100% no-repeat"></div></div>`;
  (room.plan.lights || []).forEach(l => {
    const col = (AMB_TEMP[l.t] || AMB_TEMP.neu)[2], y = -Math.min(room.h - 1, l.h || room.h - 1);
    if (l.k === 'bin') { const L = Math.hypot(l.x2 - l.x1, l.z2 - l.z1), a = Math.atan2(-(l.z2 - l.z1), l.x2 - l.x1) * 180 / Math.PI;
      h += `<div class="pwall plfix" style="transform:translate3d(${l.x1}px,${y}px,${l.z1}px) rotateY(${a.toFixed(2)}deg)">${plBox6(0, 0, PL_BIN.w / 2, L, PL_BIN.h, PL_BIN.w, PL_FIX)}</div>`; return; }
    if (l.k === 'spot' && l.tx != null) { h += plSpot3D(l, -y, col); return; }
    if (l.k === 'led') { const L = Math.hypot(l.x2 - l.x1, l.z2 - l.z1), a = Math.atan2(-(l.z2 - l.z1), l.x2 - l.x1) * 180 / Math.PI;
      h += `<div class="pwall" style="transform:translate3d(${l.x1}px,${y}px,${l.z1}px) rotateY(${a.toFixed(2)}deg)"><div class="bx plamp" style="width:${L.toFixed(1)}px;height:4px;background:${col};transform:translate3d(0px,0px,-2px) rotateX(90deg)"></div></div>`; }
    else h += `<div class="pwall" style="transform:translate3d(${l.x}px,${y}px,${l.z}px)"><div class="bx plamp" style="width:12px;height:12px;border-radius:50%;background:${col};transform:translate3d(-6px,0px,-6px) rotateX(90deg)"></div></div>`;
  });
  room.plan.walls.forEach((w, i) => { h += plWall3D(w, i, J); });
  room.plan.cols.forEach(c => { h += plCol3D(c); });
  room.plan.stairs.forEach(s => { h += plStair3D(s); });
  return h;
}
/* muri del perimetro tra la telecamera e il negozio: si vedono tagliati bassi (come nei programmi di arredo) */
function planCutaway() {
  if (!plInfo || !room || !room.plan) return;
  // proposta PDF (k.cut, propnegozio.js): dall'alto i muri davanti si tagliano come nella vista 3D ('front'), o tutti ('all');
  // 'out': viste da fuori del negozio, bassi i muri del perimetro tra la telecamera e il negozio (lei è dalla parte di fuori);
  // 'see': bassi tutti i muri (anche le pareti divisorie) tra la telecamera e quello che guarda (plSeeTris); 'none': muri come sono
  const k = cam.walk && !cam.focus ? cam.walk : null, walk = !!k && !k.cut, yaw = k && k.cut ? k.yaw : cam.yaw, tilt = k && k.cut ? -k.pitch : cam.tilt;
  const a = yaw * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
  const T = k && k.cut === 'see' ? plSeeTris(k) : null;
  // tour: muri bassi solo se scelti, e solo dall'alto (dentro e mentre si costruisce i muri sono interi)
  const tour = window.TOUR && TOUR.on, tourLow = tour && !!ui.planLow && (TOUR.mode === 'over' || (TOUR.mode === 'fly' && !TOUR.wasIn));
  room.plan.walls.forEach((w, i) => {
    const n = plInfo.nin[w.id] || [0, 0];
    const cut = tour ? tourLow : k && k.cut === 'none' ? false : k && k.cut === 'all' ? true : T ? plWallIn(w, T) : k && k.cut === 'out' ? plInfo.perim.has(w.id) && (k.x - w.x1) * n[0] + (k.z - w.z1) * n[1] < -w.t / 2
      : !walk && (!!ui.planLow || (plInfo.perim.has(w.id) && tilt < 75 && dx * n[0] + dz * n[1] > 0.3));
    const f = document.querySelector(`#roomScene [data-wall="pw${i}"]`), l = document.querySelector(`#roomScene [data-wall="pl${i}"]`);
    if (f) f.style.visibility = cut ? 'hidden' : '';
    if (l) l.style.visibility = cut ? '' : 'hidden';
  });
}
/* scatti coi muri davanti abbassati ('see'): lo spazio tra la telecamera e quello che guarda, in triangoli.
   k.tri = [[x, z], [x, z]] o k.aimD (distanza del punto guardato): scatti messi sulla pianta, la parte centrale dell'inquadratura; k.see = [x0, z0, x1, z1]: il gruppo
   degli espositori (viste automatiche della proposta), coi suoi lati rivolti verso la telecamera */
function plSeeTris(k) {
  const T = [], c = [k.x, k.z];
  if (k.tri) T.push([c, k.tri[0], k.tri[1]]);
  else if (k.aimD) { const a = k.yaw * Math.PI / 180; T.push([c, ...plShotTri({ x: k.x, z: k.z, yaw: k.yaw, f: k.f, tx: k.x + Math.sin(a) * k.aimD, tz: k.z - Math.cos(a) * k.aimD }, true)]); }
  else if (k.see) { const [x0, z0, x1, z1] = k.see, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    P.forEach((a, i) => { const b = P[(i + 1) % 4]; if ((k.x - a[0]) * (b[1] - a[1]) - (k.z - a[1]) * (b[0] - a[0]) > 0) T.push([c, a, b]); }); }
  return T;
}
/* il muro (anche solo un pezzo, compreso lo spessore) sta dentro uno dei triangoli */
function plWallIn(w, T) {
  const inT = (x, z) => T.some(([a, b, c]) => { const s1 = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]), s2 = (c[0] - b[0]) * (z - b[1]) - (c[1] - b[1]) * (x - b[0]), s3 = (a[0] - c[0]) * (z - c[1]) - (a[1] - c[1]) * (x - c[0]);
    return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0); });
  const L = Math.hypot(w.x2 - w.x1, w.z2 - w.z1) || 1, n = Math.max(2, Math.ceil(L / 15)), ox = -(w.z2 - w.z1) / L * w.t / 2, oz = (w.x2 - w.x1) / L * w.t / 2;
  for (let q = 0; q <= n; q++) { const x = w.x1 + (w.x2 - w.x1) * q / n, z = w.z1 + (w.z2 - w.z1) * q / n; if (inT(x, z) || inT(x + ox, z + oz) || inT(x - ox, z - oz)) return true; }
  return false;
}
/* ── scatti per la proposta PDF messi sulla pianta (strumento Scatto): la telecamera in x, z a y cm da terra, che guarda
   il punto tx, tz. Senza 3D: nel PDF la foto la fa il 3D bello. Le viste prese camminando nel 3D non hanno tx, tz ── */
const PL_SHOT_A = 420 / 270;   // proporzioni delle viste 3D nella pagina del PDF (PP_VIEW: a tutta pagina)
const plShotEnd = v => v.tx != null ? { x: v.tx, z: v.tz } : { x: v.x + Math.sin(v.yaw * Math.PI / 180) * 300, z: v.z - Math.cos(v.yaw * Math.PI / 180) * 300 };
/* il fondo dell'inquadratura alla distanza del punto guardato; cut: la parte che si libera dai muri, il centro della foto
   (60% della larghezza) fino a poco prima del punto guardato. I muri ai lati della foto restano */
function plShotTri(v, cut) {
  const e = plShotEnd(v), d = Math.max(50, Math.hypot(e.x - v.x, e.z - v.z)) * (cut ? 0.92 : 1), a = v.yaw * Math.PI / 180, ux = Math.sin(a), uz = -Math.cos(a);
  const h = d * PL_SHOT_A / 2 / (v.f || 0.72) * (cut ? 0.6 : 1);
  return [[v.x + ux * d - uz * h, v.z + uz * d + ux * h], [v.x + ux * d + uz * h, v.z + uz * d - ux * h]];
}
/* direzione verso il punto guardato, e inclinazione per avere al centro della foto quello che c'è a 1,20 m da terra
   (se non l'hai girata tu in «Visualizza cam», v.pm) */
function plShotAim(v) {
  if (v.tx == null) return;
  const d = Math.max(30, Math.hypot(v.tx - v.x, v.tz - v.z));
  v.yaw = plR1(Math.atan2(v.tx - v.x, -(v.tz - v.z)) * 180 / Math.PI);
  if (!v.pm) v.pitch = plR1(Math.max(-40, Math.min(10, -Math.atan2((v.y || 170) - 120, d) * 180 / Math.PI)));
}
function plAddShot(p) {
  const S = room.plan.shots = room.plan.shots || [], max = typeof PP_MAX !== 'undefined' ? PP_MAX : 12;
  if (S.length >= max) { toast(`Ci sono già ${max} viste per la proposta: togline una`); return; }
  plPush();
  // guarda gli espositori (il centro del gruppo); se è lì vicino, il centro del negozio
  const B = window.ppSet ? ppSet(30) : { x0: 0, z0: 0, x1: room.w, z1: room.d };
  let tx = (B.x0 + B.x1) / 2, tz = (B.z0 + B.z1) / 2;
  if (Math.hypot(tx - p.x, tz - p.z) < 120) { tx = room.w / 2; tz = room.d / 2; }
  if (Math.hypot(tx - p.x, tz - p.z) < 120) { tx = p.x; tz = p.z - 300; }
  const v = { id: uid(), x: plR5(p.x), z: plR5(p.z), y: 170, f: 0.72, cut: 'see', tx: plR5(tx), tz: plR5(tz) }; plShotAim(v);
  S.push(v); PLS.sel = { k: 'shot', id: v.id }; PLS.tool = 'sel'; roomSel = null; plCommit(); plHintSync();
  if (window.plPropRefresh) plPropRefresh();
}
function planLowToggle() {
  ui.planLow = !ui.planLow; saveUI();
  document.querySelectorAll('.rLow').forEach(b => b.classList.toggle('on', !!ui.planLow));
  applyCam(); toast(ui.planLow ? 'Muri bassi: vedi tutto il negozio dall\'alto' : 'Muri interi (quelli davanti si tagliano da soli)');
}

/* ── camminata: telecamera all'altezza degli occhi dentro il negozio ── */
function planCam(box, sc) {
  const walk = !!(room && room.plan && cam.walk && !cam.focus);
  plWalkUI(walk);
  if (!walk) { if (box.dataset.walk) { box.style.perspective = ''; box.style.perspectiveOrigin = ''; delete box.dataset.walk; } return false; }
  const k = cam.walk, W = box.clientWidth, H = box.clientHeight, P = Math.max(260, Math.round(H * (k.f || 0.85))), ey = k.y != null ? k.y : PL_EYE;   // k.f: obiettivo (più piccolo = più grandangolo)
  box.style.perspective = P + 'px'; box.style.perspectiveOrigin = '50% 50%'; box.dataset.walk = '1';
  // il mondo un po' rimpicciolito intorno agli occhi nei negozi grandi (stessa immagine): resta dentro la profondità del 3D veloce;
  // nel tour la telecamera vola anche in alto (k.y), e il negozio deve starci tutto
  const s = Math.min(1, P * 5.5 / Math.max(1, Math.hypot(room.w, room.d) + Math.max(0, ey - PL_EYE) * 1.4));
  sc.style.transition = 'none';
  sc.style.transform = `translate3d(${W / 2}px,${H / 2}px,${P}px) scale(${s.toFixed(4)}) rotateX(${k.pitch.toFixed(2)}deg) rotateY(${k.yaw.toFixed(2)}deg) translate3d(${(-k.x).toFixed(1)}px,${ey.toFixed(1)}px,${(-k.z).toFixed(1)}px)`;
  planCutaway(); hideBlockers();
  if (window.RoomGL) RoomGL.poke(400);
  if (window.TOUR && TOUR.on) tourPins();
  return true;
}
function plWalkStart() {
  if (plLastWalk && plLastWalk.id === room.id) return plLastWalk.k;
  return plEntrance();
}
function plEntrance() {
  const info = plInfo || plTopology();
  // dalla porta d'ingresso (una porta di un muro esterno), 1,2 m dentro, guardando verso l'interno
  const d = room.plan.doors.find(o => o.kind !== 'win' && info.perim.has(o.wall) && plW(o.wall));
  if (d) {
    const w = plW(d.wall), g = plG(w), n = info.nin[w.id], x = w.x1 + g.ux * d.c + n[0] * (w.t / 2 + 120), z = w.z1 + g.uz * d.c + n[1] * (w.t / 2 + 120);
    return { x, z, yaw: Math.atan2(n[0], -n[1]) * 180 / Math.PI, pitch: 0 };
  }
  return { x: room.w / 2, z: Math.max(room.d - 150, room.d / 2), yaw: 0, pitch: 0 };
}
function planWalk(on) {
  if (!room || !room.plan) return;
  on = on == null ? !cam.walk : on;
  if (on) {
    if (roomMode === 'show' && showSel) closeSample();
    cam.walk = cam.walk || plWalkStart(); cam.focus = null;
    toast('Sei dentro il negozio: trascina per guardarti intorno, frecce (o i tasti in basso) per camminare');
  } else { plLastWalk = { id: room.id, k: cam.walk }; cam.walk = null; }
  applyCam(); plWalkPlan();
}
function plWalkPlan() { if (document.getElementById('plSvg')) planDraw(true); }
function plWalkUI(on) {
  const box = document.getElementById('room3d'); if (!box) return;
  document.querySelectorAll('.rWalk').forEach(b => b.classList.toggle('on', on));
  let pad = box.querySelector('.walkpad');
  if (on && !pad) {
    box.insertAdjacentHTML('beforeend', `<div class="walkpad"><button data-m="tl" title="Gira a sinistra">⟲</button><button data-m="f" title="Avanti">▲</button><button data-m="tr" title="Gira a destra">⟳</button>
      <button data-m="sl" title="Passo a sinistra">◀</button><button data-m="b" title="Indietro">▼</button><button data-m="sr" title="Passo a destra">▶</button></div>`);
    pad = box.querySelector('.walkpad');
    pad.querySelectorAll('button').forEach(b => {
      let tm = null;
      const stop = () => { clearInterval(tm); tm = null; };
      b.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) {}
        const m = b.dataset.m, f = () => m === 'f' ? plWalkMove(7, 0) : m === 'b' ? plWalkMove(-7, 0) : m === 'sl' ? plWalkMove(0, -6) : m === 'sr' ? plWalkMove(0, 6) : plWalkTurn(m === 'tl' ? -2.4 : 2.4);
        f(); stop(); tm = setInterval(f, 40);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, stop));
    });
  } else if (!on && pad) pad.remove();
  const hint = box.querySelector('.roomhint');
  if (hint) { if (!hint.dataset.orig) hint.dataset.orig = hint.textContent; hint.textContent = on ? 'Trascina per guardarti intorno · frecce o W A S D per camminare · rotella avanti e indietro' : hint.dataset.orig; }
}
/* si cammina, ma non attraverso muri, finestre, colonne, scale ed espositori (le porte si attraversano) */
function plBlocked(x, z, J) {
  const R = 22;
  if (x < 0 || z < 0 || x > room.w || z > room.d) return true;
  for (const w of room.plan.walls) {
    const g = plG(w);
    for (const p of plPieces(w, J)) {
      if (p.y0 > 60) continue;                                  // sopra le porte si passa sotto
      if (plSeg(x, z, w.x1 + g.ux * p.a, w.z1 + g.uz * p.a, w.x1 + g.ux * p.b, w.z1 + g.uz * p.b).d < w.t / 2 + R) return true;
    }
  }
  for (const c of room.plan.cols) if (c.round ? Math.hypot(x - c.x, z - c.z) < c.w / 2 + R : Math.abs(x - c.x) < c.w / 2 + R && Math.abs(z - c.z) < c.d / 2 + R) return true;
  for (const s of room.plan.stairs) { const l = plLocal(s, x, z); if (Math.abs(l.x) < s.w / 2 + R && Math.abs(l.z) < s.l / 2 + R) return true; }
  // nei box in posa si entra (niente ostacolo)
  for (const it of room.items) { if (elevY(it) > 60 || !roomModels[it.id] || (DISP[it.disp] && DISP[it.disp].mode === 'box')) continue; const e = extOf(it); if (Math.abs(x - it.x) < e.hx + R && Math.abs(z - it.z) < e.hz + R) return true; }
  return false;
}
function plWalkMove(fwd, side) {
  const k = cam.walk; if (!k || !room || !room.plan) return;
  const a = k.yaw * Math.PI / 180, dx = Math.sin(a) * fwd + Math.cos(a) * side, dz = -Math.cos(a) * fwd + Math.sin(a) * side, J = plJoints();
  const stuck = plBlocked(k.x, k.z, J), ok = (x, z) => { if (!stuck && plBlocked(x, z, J)) return false; k.x = x; k.z = z; return true; };
  if (!ok(k.x + dx, k.z + dz) && !ok(k.x + dx, k.z)) ok(k.x, k.z + dz);   // contro un muro: scivola lungo il muro
  applyCam(); plWalkPlan();
}
function plWalkTurn(d) { const k = cam.walk; if (!k) return; k.yaw += d; applyCam(); plWalkPlan(); }

/* ════════════════════════════════════════════════════════════
   ESPOSITORI NELLA PIANTA: vicino a un muro ci si appoggiano così come sono girati (li gira solo l'utente); lungo il muro si accostano
   agli altri e negli angoli; in mezzo al negozio si accostano di fianco o schiena contro schiena
   ════════════════════════════════════════════════════════════ */
function planSnapItem(it, skip) {
  it.free = true; PLS.cmark = [];
  const m = roomModels[it.id] || (roomModels[it.id] = roomModel(it)), S = 18, JJ = plJoints();
  // centro del muro (da muro a muro, come le quote): punto sulla faccia e posizione lungo il muro
  const mid = w => { const g = plG(w), J = JJ[w.id], ua = J.a.o / 2, ub = g.L - J.b.o / 2; return { g, ua, ub, uc: (ua + ub) / 2 }; };
  const others = room.items.filter(o => o !== it && !(skip && skip.has(o.id)) && !isUpper(o) && roomModels[o.id]);
  const r = (it.rot || 0) * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r);
  let best = null;
  room.plan.walls.forEach(w => {
    const g = plG(w), s = plSeg(it.x, it.z, w.x1, w.z1, w.x2, w.z2);
    if (s.t <= 0.001 || s.t >= 0.999) return;
    const side = Math.sign((it.x - w.x1) * g.nx + (it.z - w.z1) * g.nz) || 1, nx = g.nx * side, nz = g.nz * side;
    const facing = Math.abs(fx * nx + fz * nz) > 0.5;           // fronte o retro verso il muro (non di fianco)
    const half = facing ? m.P / 2 : m.L / 2, gap = s.d - w.t / 2 - half;
    if (gap > S || gap < -half) return;
    if (!best || gap < best.gap) best = { w, g, s, nx, nz, facing, half, gap };
  });
  if (best) {
    const { w, g } = best;
    const off = w.t / 2 + best.half + wallGap(it);
    it.x = best.s.x + best.nx * off; it.z = best.s.z + best.nz * off;
    const u = (it.x - w.x1) * g.ux + (it.z - w.z1) * g.uz, hl = best.facing ? m.L / 2 : m.P / 2, dI = Math.abs((it.x - w.x1) * g.nx + (it.z - w.z1) * g.nz) - best.half;
    let bu = null;
    const tryU = cu => { const dd = Math.abs(cu - u); if (dd < S && (!bu || dd < bu.d)) bu = { d: dd, u: cu }; };
    others.forEach(o => {
      const mo = roomModels[o.id], ro = (o.rot || 0) * Math.PI / 180, ofc = Math.abs(Math.sin(ro) * best.nx + Math.cos(ro) * best.nz) > 0.5;
      const dO = Math.abs((o.x - w.x1) * g.nx + (o.z - w.z1) * g.nz) - (ofc ? mo.P : mo.L) / 2;
      if (Math.abs(dO - dI) > 8) return;                         // non è appoggiato allo stesso muro
      const uo = (o.x - w.x1) * g.ux + (o.z - w.z1) * g.uz, ho = ofc ? mo.L / 2 : mo.P / 2, gp = pairGap(it, o);
      tryU(uo + ho + hl + gp); tryU(uo - ho - hl - gp);
    });
    const J = JJ[w.id];
    tryU(J.a.o / 2 + wallGap(it) + hl); tryU(g.L - J.b.o / 2 - wallGap(it) - hl);   // negli angoli
    // "Centro": al centro del muro il centro dell'espositore o uno dei suoi lati, anche se lì vicino c'è un altro aggancio
    const c = mid(w);
    if (plCenterOn()) {
      let bc = null;
      [[0, Math.max(35, (c.ub - c.ua) * 0.05)], [-hl, 25], [hl, 25]].forEach(([o, lim]) => {
        const cu = c.uc + o, d = Math.abs(cu - u);
        if (d < lim && cu - hl >= c.ua - 0.5 && cu + hl <= c.ub + 0.5 && (!bc || d < bc.d)) bc = { d, u: cu };
      });
      if (bc) {
        bu = { d: 0, u: bc.u };
        PLS.cmark.push({ x1: w.x1 + g.ux * c.uc + best.nx * w.t / 2, z1: w.z1 + g.uz * c.uc + best.nz * w.t / 2, dx: best.nx, dz: best.nz, w, uc: c.uc, hu: hl });
      }
    }
    if (bu) { it.x += g.ux * (bu.u - u); it.z += g.uz * (bu.u - u); }
  } else {
    // "Centro": in mezzo al negozio si allinea al centro dei muri (il più vicino per ogni direzione), col centro o con un lato
    if (plCenterOn()) {
      const dirs = [];
      room.plan.walls.map(w => ({ w, s: plSeg(it.x, it.z, w.x1, w.z1, w.x2, w.z2) })).filter(o => o.s.t > 0.001 && o.s.t < 0.999)
        .sort((a, b) => a.s.d - b.s.d).forEach(({ w }) => {
          const c = mid(w), g = c.g; if (dirs.some(d => Math.abs(d.ux * g.ux + d.uz * g.uz) > 0.7)) return;
          dirs.push(g);
          const ex = extOf(it), hu = Math.abs(g.ux) * ex.hx + Math.abs(g.uz) * ex.hz, u = (it.x - w.x1) * g.ux + (it.z - w.z1) * g.uz;
          let bd = null;
          [0, -hu, hu].forEach(o => { const d = c.uc + o - u; if (Math.abs(d) < 25 && (bd == null || Math.abs(d) < Math.abs(bd))) bd = d; });
          if (bd == null) return;
          it.x += g.ux * bd; it.z += g.uz * bd;
          const sd = Math.sign((it.x - w.x1) * g.nx + (it.z - w.z1) * g.nz) || 1;
          PLS.cmark.push({ x1: w.x1 + g.ux * c.uc + g.nx * sd * w.t / 2, z1: w.z1 + g.uz * c.uc + g.nz * sd * w.t / 2, dx: g.nx * sd, dz: g.nz * sd, w, uc: c.uc, hu });
        });
    }
    const e = extOf(it); let bx = null, bz = null;
    others.forEach(o => {
      const eo = extOf(o), gp = pairGap(it, o);
      if (Math.abs(o.z - it.z) < Math.max(e.hz, eo.hz)) [o.x + eo.hx + e.hx + gp, o.x - eo.hx - e.hx - gp].forEach(cx => { const dd = Math.abs(cx - it.x); if (dd < S && (!bx || dd < bx.d)) bx = { d: dd, x: cx, z: Math.abs(o.z - it.z) < S ? o.z : null }; });
      if (Math.abs(o.x - it.x) < Math.max(e.hx, eo.hx)) [o.z + eo.hz + e.hz + gp, o.z - eo.hz - e.hz - gp].forEach(cz => { const dd = Math.abs(cz - it.z); if (dd < S && (!bz || dd < bz.d)) bz = { d: dd, z: cz, x: Math.abs(o.x - it.x) < S ? o.x : null }; });
    });
    if (bx) { it.x = bx.x; if (bx.z != null) it.z = bx.z; }
    else if (bz) { it.z = bz.z; if (bz.x != null) it.x = bz.x; }
  }
  it.x = plR1(Math.max(0, Math.min(room.w, it.x))); it.z = plR1(Math.max(0, Math.min(room.d, it.z)));
  PLS.cmark = PLS.cmark.filter(k => { const g = plG(k.w), du = (it.x - k.w.x1) * g.ux + (it.z - k.w.z1) * g.uz - k.uc; return [0, -k.hu, k.hu].some(o => Math.abs(du - o) < 0.6); });
  return best ? 'muro' : '';
}
/* "Al muro": al muro più vicino, senza girarlo; "Al centro del muro" (c): anche nel mezzo del muro */
function planToWall(c) {
  const it = selItem(); if (!it) return;
  const m = roomModels[it.id] || roomModel(it), kids = stackedAbove(it);
  let best = null;
  room.plan.walls.forEach(w => { const s = plSeg(it.x, it.z, w.x1, w.z1, w.x2, w.z2); if (s.t > 0.02 && s.t < 0.98 && (!best || s.d - w.t / 2 < best.d)) best = { w, s, d: s.d - w.t / 2 }; });
  if (!best) { toast('Nella pianta non ci sono muri'); return; }
  const g = plG(best.w), side = Math.sign((it.x - best.w.x1) * g.nx + (it.z - best.w.z1) * g.nz) || 1, nx = g.nx * side, nz = g.nz * side;
  const r = (it.rot || 0) * Math.PI / 180, facing = Math.abs(Math.sin(r) * nx + Math.cos(r) * nz) > 0.5;   // fronte o retro verso il muro
  const off = best.w.t / 2 + (facing ? m.P : m.L) / 2 + wallGap(it);
  it.x = best.s.x + nx * off; it.z = best.s.z + nz * off;
  if (c) { const J = plJoints()[best.w.id], du = (J.a.o / 2 + g.L - J.b.o / 2) / 2 - (it.x - best.w.x1) * g.ux - (it.z - best.w.z1) * g.uz; it.x += g.ux * du; it.z += g.uz * du; }
  it.x = plR1(it.x); it.z = plR1(it.z);
  kids.forEach(o => { o.rot = it.rot; o.x = it.x; o.z = it.z; });
  delete roomModels[it.id]; saveRoom(); renderRoom();
  if (c) toast('Al centro del muro');
}
/* ════════════════════════════════════════════════════════════
   COLLEGATI: elementi con lo stesso grp si spostano insieme; "Collega" sceglie gli elementi e li mette precisi
   tra loro (centro su centro, allineati, in mezzo a due). r = { k, id }, k = item (espositore o box) o un elemento della pianta
   ════════════════════════════════════════════════════════════ */
const PL_LINKABLE = ['item', 'wall', 'col', 'stair', 'text', 'light'];
const plObj = r => r.k === 'item' ? room.items.find(i => i.id === r.id) : plEl(r.k, r.id);
function plRefs() {
  const out = room.items.map(it => ({ k: 'item', id: it.id }));
  PL_LINKABLE.slice(1).forEach(k => (plList(k) || []).forEach(o => out.push({ k, id: o.id })));
  return out;
}
function plGroupOf(r) { const o = plObj(r); if (!o || !o.grp) return [r]; return plRefs().filter(q => { const x = plObj(q); return x && x.grp === o.grp; }); }
function plName(r) {
  const o = plObj(r); if (!o) return '';
  if (r.k === 'item') { const c = comps[o.comp], d = DISP[o.disp]; return c ? c.name : d ? d.name : 'Espositore'; }
  if (r.k === 'wall') return (o.t >= 20 ? 'Muro ' : 'Parete ') + plFmt(Math.round(plG(o).L) / 100) + ' m';
  if (r.k === 'light') return o.k === 'led' ? 'Striscia LED' : o.k === 'bin' ? 'Binario' : 'Faretto';
  return { col: 'Colonna', stair: 'Scala' }[r.k] || '"' + o.s + '"';
}
/* centro: dei muri quello da muro a muro (come le quote e l'ancoraggio al centro) */
function plCenterOf(r) {
  const o = plObj(r);
  if (r.k === 'wall') { const g = plG(o), J = plJoints()[o.id], u = (J.a.o / 2 + g.L - J.b.o / 2) / 2; return { x: o.x1 + g.ux * u, z: o.z1 + g.uz * u }; }
  if (r.k === 'light' && plLine(o)) return { x: (o.x1 + o.x2) / 2, z: (o.z1 + o.z2) / 2 };
  return { x: o.x, z: o.z };
}
/* metà ingombro nella direzione dx, dz */
function plHalf(r, dx, dz) {
  const o = plObj(r), ab = Math.abs;
  const rot = (w, l) => { const a = (o.rot || 0) * Math.PI / 180; return ab(dx * Math.cos(a) - dz * Math.sin(a)) * w / 2 + ab(dx * Math.sin(a) + dz * Math.cos(a)) * l / 2; };
  if (r.k === 'item') { const m = roomModels[o.id] || (roomModels[o.id] = roomModel(o)); return rot(m.L, m.P); }
  if (r.k === 'stair') return rot(o.w, o.l);
  if (r.k === 'wall') { const g = plG(o); return ab(dx * g.ux + dz * g.uz) * g.L / 2 + ab(dx * g.nx + dz * g.nz) * o.t / 2; }
  if (r.k === 'col') return o.round ? o.w / 2 : ab(dx) * o.w / 2 + ab(dz) * o.d / 2;
  if (r.k === 'light' && plLine(o)) return ab(dx * (o.x2 - o.x1) + dz * (o.z2 - o.z1)) / 2;
  return 0;
}
/* da dove partono, per spostarli insieme: i muri si spostano interi e quelli attaccati si allungano (come trascinando un muro) */
function plGrab(refs) {
  const ends = new Map(), els = [], seen = new Set(), wids = new Set(refs.filter(r => r.k === 'wall').map(r => r.id));
  const keep = (o, keys, item) => { if (seen.has(o)) return; seen.add(o); const st = {}; keys.forEach(k => { if (o[k] != null) st[k] = o[k]; }); els.push({ o, s: st, item }); };
  refs.forEach(r => {
    const o = plObj(r); if (!o) return;
    if (r.k === 'wall') [[o.x1, o.z1], [o.x2, o.z2]].forEach(([x, z]) => plEndsAt(x, z).forEach(E => ends.set(E.o.id + E.e, { o: E.o, e: E.e, x, z })));
    else if (r.k === 'item') [o, ...stackedAbove(o)].forEach(it => keep(it, ['x', 'z'], true));
    else keep(o, ['x', 'z', 'x1', 'z1', 'x2', 'z2', 'tx', 'tz'], false);
  });
  return { ends: [...ends.values()], els, abs: plDoorAbs().filter(a => !wids.has(a.d.wall)) };
}
function plMoveGrab(G, mx, mz) {
  G.ends.forEach(E => plSetEnd(E.o, E.e, plR1(E.x + mx), plR1(E.z + mz)));
  G.els.forEach(({ o, s: st }) => Object.keys(st).forEach(k => { o[k] = plR1(st[k] + (k[0] === 'x' || k === 'tx' ? mx : mz)); }));
  plDoorFix(G.abs);
}
function plLinkStart(k, id) { plTool('link'); PLS.multi = [{ k, id }]; planDraw(true); plSideRefresh(); }
function plMultiClear() { PLS.multi = []; planDraw(true); plSideRefresh(); }
function plLinkGo() {
  const M = PLS.multi.filter(r => plObj(r)); if (M.length < 2) return;
  plPush(); const g = 'g' + uid(), all = [];
  M.forEach(r => plGroupOf(r).forEach(q => all.push(q)));   // anche quelli già collegati a uno di loro
  all.forEach(q => { plObj(q).grp = g; });
  plCommit(); toast(`Collegati ${new Set(all.map(q => q.k + q.id)).size} elementi: trascinandone uno si spostano insieme`);
}
function plUnlink(refs) {
  refs = refs.filter(r => plObj(r)); if (!refs.length) return;
  plPush(); refs.forEach(r => { delete plObj(r).grp; });
  const n = {}; plRefs().forEach(q => { const o = plObj(q); if (o.grp) n[o.grp] = (n[o.grp] || 0) + 1; });
  plRefs().forEach(q => { const o = plObj(q); if (o.grp && n[o.grp] < 2) delete o.grp; });   // un gruppo di uno solo non serve
  plCommit(); toast('Scollegato');
}
/* composizioni collegate: si allinea il centro di tutta la composizione (ui.plAlGrp, di serie acceso) oppure solo del pezzo toccato */
const plAlGrp = () => ui.plAlGrp !== false;
function plAlGrpSet(v) { ui.plAlGrp = !!v; saveUI(); planDraw(true); plSideRefresh(); }
/* riquadro di più elementi: box, espositori, muri, colonne, scale (scritte e luci solo se non c'è altro) */
function plUnitBox(refs) {
  const solid = refs.filter(r => ['item', 'wall', 'col', 'stair'].includes(r.k)), use = solid.length ? solid : refs;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  use.forEach(r => {
    const o = plObj(r); if (!o) return;
    const c = r.k === 'wall' || (r.k === 'light' && plLine(o)) ? { x: (o.x1 + o.x2) / 2, z: (o.z1 + o.z2) / 2 } : { x: o.x, z: o.z };
    const hx = plHalf(r, 1, 0), hz = plHalf(r, 0, 1);
    x0 = Math.min(x0, c.x - hx); x1 = Math.max(x1, c.x + hx); z0 = Math.min(z0, c.z - hz); z1 = Math.max(z1, c.z + hz);
  });
  return { x0, x1, z0, z1 };
}
/* cosa si allinea toccando r: il pezzo, o la sua composizione. fixed = gruppi che restano fermi (del n. 1 e del n. 2):
   lì si muove solo il pezzo. anchor = il n. 1 / n. 2: un muro resta il muro (centrati sul muro) */
function plUnit(r, fixed, anchor) {
  const o = plObj(r), one = { refs: [r], c: plCenterOf(r), half: (dx, dz) => plHalf(r, dx, dz), wall: r.k === 'wall' };
  if (!o.grp || (fixed && fixed.has(o.grp))) return one;
  const refs = plGroupOf(r);
  if (!plAlGrp() || (anchor && r.k === 'wall')) return Object.assign(one, { refs });
  const b = plUnitBox(refs);
  return { refs, grp: o.grp, c: { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }, half: (dx, dz) => Math.abs(dx) * (b.x1 - b.x0) / 2 + Math.abs(dz) * (b.z1 - b.z0) / 2, wall: false };
}
/* mettili precisi rispetto al n. 1 (che resta fermo): c = centro su centro (sul muro: centrato sul muro), x = stessa colonna,
   z = stessa riga, mid = il 3 (e gli altri) in mezzo tra 1 e 2, con lo stesso spazio dai due lati.
   Chi si sposta si porta dietro i suoi collegati (se non sono collegati anche al n. 1); di una composizione conta il centro di tutta */
function plAlign(mode) {
  const M = PLS.multi.filter(r => plObj(r)); if (M.length < (mode === 'mid' ? 3 : 2)) return;
  const A = M[0], ga = plObj(A).grp, ua = plUnit(A, null, true), ca = ua.c;
  const fixed = new Set([ga].filter(Boolean)), done = new Set();
  const movers = rs => rs.map(r => plUnit(r, fixed)).filter(u => { if (!u.grp) return true; if (done.has(u.grp)) return false; done.add(u.grp); return true; });
  const move = (u, mx, mz) => {
    if (Math.abs(mx) < 0.05 && Math.abs(mz) < 0.05) return;
    plMoveGrab(plGrab(u.refs), mx, mz);
  };
  if (mode === 'mid') {
    const B = M[1], gb = plObj(B).grp, ub = plUnit(B, fixed, true), cb = ub.c;
    if (gb) fixed.add(gb);
    let d;
    if (ua.wall || ub.wall) { const g = plG(plObj(ua.wall ? A : B)); d = { x: g.nx, z: g.nz }; }
    else {
      const L = Math.hypot(cb.x - ca.x, cb.z - ca.z); if (L < 1) { toast('1 e 2 sono nello stesso punto'); return; }
      d = { x: (cb.x - ca.x) / L, z: (cb.z - ca.z) / L };
      if (Math.abs(d.x) > 0.966) d = { x: Math.sign(d.x), z: 0 }; else if (Math.abs(d.z) > 0.966) d = { x: 0, z: Math.sign(d.z) };   // quasi dritti: in orizzontale o in verticale
    }
    if ((cb.x - ca.x) * d.x + (cb.z - ca.z) * d.z < 0) d = { x: -d.x, z: -d.z };
    const pr = c => c.x * d.x + c.z * d.z, t = ((pr(ca) + ua.half(d.x, d.z)) + (pr(cb) - ub.half(d.x, d.z))) / 2;
    plPush();
    movers(M.slice(2)).forEach(u => { const k = t - pr(u.c); move(u, d.x * k, d.z * k); });
  } else {
    plPush();
    movers(M.slice(1)).forEach(u => {
      const c = u.c; let mx = ca.x - c.x, mz = ca.z - c.z;
      if (mode === 'x') mz = 0;
      if (mode === 'z') mx = 0;
      if (mode === 'c' && ua.wall) { const g = plG(plObj(A)), k = mx * g.ux + mz * g.uz; mx = g.ux * k; mz = g.uz * k; }
      move(u, mx, mz);
    });
  }
  settleStacks(); plCommit();
  const grp = plAlGrp() && M.some(r => plObj(r).grp);
  toast({ c: 'Centro su centro', x: 'Allineati in verticale', z: 'Allineati in orizzontale', mid: 'In mezzo tra 1 e 2' }[mode] + (grp ? ' (composizioni intere)' : ''));
}
/* nel pannello di un elemento: collegarlo ad altri, o scollegarlo */
// da un espositore scelto: «Distanza da…» (poi tocchi l'altra cosa e scrivi i cm)
function plDistFrom(id) { plTool('dist'); PLS.dfrom = id; plStatic = null; planDraw(); plSideRefresh(); plHintSync(); }
function plLinkRow(r) {
  if (!r || !PL_LINKABLE.includes(r.k)) return '';
  const o = plObj(r); if (!o) return '';
  const n = o.grp ? plGroupOf(r).length - 1 : 0;
  return `<div class="btns"><button class="btn" onclick="plLinkStart('${r.k}', '${r.id}')" title="Collegalo ad altri elementi per spostarli insieme, o mettili precisi tra loro"><svg class="ic"><use href="#i-link"/></svg> ${n ? 'Collega o allinea' : 'Collega ad altri'}</button>${n ? `<button class="btn" onclick="plUnlink([{ k: '${r.k}', id: '${r.id}' }])">Scollega</button>` : ''}</div>
    ${n ? `<div class="s" style="margin-top:0">Collegato con ${n} element${n > 1 ? 'i' : 'o'} (contorno blu): trascinandolo si spostano insieme.</div>` : ''}`
    + (r.k === 'item' && !isUpper(o) ? `<div class="btns"><button class="btn" onclick="plDistFrom('${r.id}')" title="Mettilo alla distanza che vuoi da un altro box, da un espositore o dal muro"><svg class="ic"><use href="#i-ruler"/></svg> Distanza da…</button><button class="btn" onclick="plDispPick('${r.id}')" title="Lui e altri box insieme: le distanze dal centro, in asse o no"><svg class="ic"><use href="#i-move"/></svg> Disposizione con altri…</button></div>` : '');
}
/* riquadro in basso nella pianta, mentre si collega */
function plLinkSync(box) {
  const el = box.querySelector('#plLink'); if (!el) return;
  const on = PLS.tool === 'link'; box.classList.toggle('pl-linking', on); el.hidden = !on; if (!on) { el.innerHTML = ''; return; }
  const M = PLS.multi.filter(r => plObj(r)), n = M.length, key = PLS.tool + plAlGrp() + M.map(r => r.k + r.id + (plObj(r).grp || '')).join();
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  const b = (fn, lab, ok, tip, cl) => `<button ${cl ? `class="${cl}"` : ''} onclick="${fn}" ${ok ? '' : 'disabled'} title="${tip || ''}">${lab}</button>`;
  el.innerHTML = `<div class="h"><b>Collega e allinea</b><span>${n ? 'il n. 1 resta fermo' : 'tocca gli elementi uno dopo l\'altro'}</span></div>
    <div class="l">${n ? M.map((r, i) => `<span><i>${i + 1}</i>${esc(plName(r))}${plObj(r).grp ? ' 🔗' : ''}</span>`).join(' &nbsp; ') : '<span style="color:var(--mid);font-weight:600">box, espositori, muri, pareti, colonne, scale, scritte, luci</span>'}</div>
    ${M.some(r => plObj(r).grp) ? `<div class="g">Centro di ${b('plAlGrpSet(1)', 'Tutta la composizione', true, 'Di un pezzo collegato conta il centro di tutta la sua composizione (contorno tratteggiato)', plAlGrp() ? 'blue' : '')}${b('plAlGrpSet(0)', 'Solo il pezzo toccato', true, 'Conta il centro del solo pezzo toccato; i collegati si spostano lo stesso insieme', plAlGrp() ? '' : 'blue')}</div>` : ''}
    <div class="b">${b('plLinkGo()', '🔗 Collega', n >= 2, 'Si spostano insieme', 'blue')}${M.some(r => plObj(r).grp) ? b('plUnlink(PLS.multi)', 'Scollega', true) : ''}
      ${b("plAlign('c')", 'Centro su centro', n >= 2, 'Gli altri con il centro sul centro del n. 1 (sul muro: centrati sul muro)')}
      ${b("plAlign('z')", 'Allinea ↔', n >= 2, 'Stessa riga del n. 1 (in orizzontale)')}${b("plAlign('x')", 'Allinea ↕', n >= 2, 'Stessa colonna del n. 1 (in verticale)')}
      ${b("plAlign('mid')", 'In mezzo tra 1 e 2', n >= 3, 'Il n. 3 (e gli altri) alla stessa distanza da 1 e 2')}
      ${b('plDispLink()', 'Disposizione', M.filter(r => r.k === 'item').length >= 2, 'Solo questi: le distanze dal centro, le scrivi tu, in asse o no')}
      ${b('plMultiClear()', 'Ricomincia', n > 0)}${b("plTool('sel')", 'Fatto', true, '', 'dark')}</div>`;
}
function plOutline(r, num) {
  const o = plObj(r); if (!o) return '';
  const px = 1 / plV.s, p = 4 * px, st = `fill="none" stroke="#1f6fd1" stroke-width="2.5"${num ? '' : ' stroke-dasharray="6 4"'} ${plNS}`;
  const box = (x, z, rot, w, l) => `<rect transform="translate(${x} ${z}) rotate(${-(rot || 0)})" x="${-w / 2 - p}" y="${-l / 2 - p}" width="${w + 2 * p}" height="${l + 2 * p}" ${st}/>`;
  let h = '';
  if (r.k === 'item') { const m = roomModels[o.id] || (roomModels[o.id] = roomModel(o)); h = box(o.x, o.z, o.rot, m.L, m.P); }
  else if (r.k === 'stair') h = box(o.x, o.z, o.rot, o.w, o.l);
  else if (r.k === 'col') h = o.round ? `<circle cx="${o.x}" cy="${o.z}" r="${o.w / 2 + p}" ${st}/>` : box(o.x, o.z, 0, o.w, o.d);
  else if (r.k === 'text') { const sz = o.size || 30; h = box(o.x, o.z, 0, sz * 0.66 * o.s.length, sz); }
  else if (r.k === 'wall') {
    const g = plG(o), a = o.t / 2 + p, P = (u, v) => plPt([o.x1 + g.ux * u + g.nx * v, o.z1 + g.uz * u + g.nz * v]);
    h = `<polygon points="${P(-p, -a)} ${P(g.L + p, -a)} ${P(g.L + p, a)} ${P(-p, a)}" ${st}/>`;
  } else if (r.k === 'light') h = o.k === 'led' ? `<path d="M${o.x1} ${o.z1}L${o.x2} ${o.z2}" stroke="#1f6fd1" stroke-width="${(16 * px).toFixed(2)}" stroke-linecap="round" opacity=".35"/>`
    : `<circle cx="${o.x}" cy="${o.z}" r="${(Math.max(10, 7 * px) * 1.9 + p).toFixed(1)}" ${st}/>`;
  if (num) {
    // il numero: sullo spigolo in alto a sinistra (sui muri e sulle luci nel mezzo), così non copre il nome
    const c0 = plCenterOf(r), mid = r.k === 'wall' || r.k === 'light', c = mid ? c0 : { x: c0.x - plHalf(r, 1, 0) - p, z: c0.z - plHalf(r, 0, 1) - p };
    h += `<circle cx="${c.x}" cy="${c.z}" r="${9 * px}" fill="#1f6fd1" stroke="#fff" stroke-width="1.5" ${plNS}/><text x="${c.x}" y="${c.z}" font-size="${11 * px}" fill="#fff" font-weight="800" text-anchor="middle" dominant-baseline="central">${num}</text>`;
  }
  return h;
}
/* posto libero per un espositore nuovo: dentro il negozio, lontano da muri, colonne, scale e altri espositori
   (si parte dal muro di fondo, così si appoggia subito lì) */
function planFreeSpot(L, P) {
  const poly = plInfo && plInfo.poly, R = Math.max(L, P) / 2;
  for (let z = P / 2 + 40; z < room.d; z += 40)
    for (let x = L / 2 + 40; x < room.w - L / 2; x += 20) {
      if (poly && !plPip(x, z, poly)) continue;
      if (room.plan.walls.some(w => plSeg(x, z, w.x1, w.z1, w.x2, w.z2).d < w.t / 2 + Math.min(L, P) / 2 + 5)) continue;
      if (room.plan.cols.some(c => Math.abs(x - c.x) < c.w / 2 + L / 2 + 5 && Math.abs(z - c.z) < (c.round ? c.w : c.d) / 2 + P / 2 + 5)) continue;
      if (room.plan.stairs.some(s => Math.hypot(x - s.x, z - s.z) < Math.hypot(s.w, s.l) / 2 + R)) continue;
      if (room.items.some(o => { if (!roomModels[o.id]) return false; const e = extOf(o); return Math.abs(o.x - x) < e.hx + L / 2 + 10 && Math.abs(o.z - z) < e.hz + P / 2 + 10; })) continue;
      return { x: plR5(x), z: plR5(z) };
    }
  return { x: room.w / 2, z: room.d / 2 };
}

/* ════════════════════════════════════════════════════════════
   MODIFICHE: annulla / rifai, ripartenza da 0, 0, salvataggio
   ════════════════════════════════════════════════════════════ */
function plSnapshot() { return JSON.stringify({ plan: room.plan, items: room.items.map(it => [it.id, it.x, it.z, it.rot || 0, it.grp || '']), props: room.props || null }); }   // props: le altre proposte (si spostano con i muri)
function plPush() { plUndo.push(plSnapshot()); if (plUndo.length > 80) plUndo.shift(); plRedo = []; }
function plRestore(s) {
  const o = JSON.parse(s), pics0 = room.plan.pics || []; room.plan = o.plan;
  plPicsForget(pics0); plPicRevive();   // quadri tolti o tornati: le loro foto
  if (o.props && room.props) { const nm = new Map(room.props.map(p => [p.id, p.name])); room.props = o.props; room.props.forEach(p => { if (nm.has(p.id)) p.name = nm.get(p.id); }); }
  o.items.forEach(([id, x, z, r, g]) => { const it = room.items.find(i => i.id === id); if (it) { it.x = x; it.z = z; it.rot = r; if (g) it.grp = g; else delete it.grp; delete roomModels[it.id]; } });
  PLS.sel = null; PLS.chain = null; plCommit();
}
function plUndoGo() { if (!plUndo.length) { toast('Niente da annullare'); return; } plRedo.push(plSnapshot()); plRestore(plUndo.pop()); }
function plRedoGo() { if (!plRedo.length) return; plUndo.push(plSnapshot()); plRestore(plRedo.pop()); }
/* r: un'altra pianta (es. i negozi separati di «Dividi in proposte»): solo lei, senza vista, camminata e disegno in corso */
function plNormalize(r = room) {
  const P = r.plan, cur = r === room; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  const add = (x, z, hx, hz) => { x0 = Math.min(x0, x - hx); x1 = Math.max(x1, x + hx); z0 = Math.min(z0, z - hz); z1 = Math.max(z1, z + hz); };
  P.walls.forEach(w => { add(w.x1, w.z1, w.t / 2, w.t / 2); add(w.x2, w.z2, w.t / 2, w.t / 2); });
  P.cols.forEach(c => add(c.x, c.z, c.w / 2, (c.round ? c.w : c.d) / 2));
  P.stairs.forEach(s => { const a = (s.rot || 0) * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); add(s.x, s.z, (cs * s.w + sn * s.l) / 2, (sn * s.w + cs * s.l) / 2); });
  if (!isFinite(x0)) return;
  const dx = Math.floor(x0), dz = Math.floor(z0);
  if (dx || dz) {
    P.walls.forEach(w => { w.x1 -= dx; w.x2 -= dx; w.z1 -= dz; w.z2 -= dz; });
    [P.cols, P.stairs, P.texts, r.items].forEach(l => l.forEach(o => { o.x -= dx; o.z -= dz; }));
    if (P.bg) { P.bg.x -= dx; P.bg.z -= dz; }
    const lsh = l => { ['x', 'x1', 'x2', 'tx'].forEach(k => { if (l[k] != null) l[k] -= dx; }); ['z', 'z1', 'z2', 'tz'].forEach(k => { if (l[k] != null) l[k] -= dz; }); };
    const vsh = v => { if (!v.o) lsh(v); };   // viste scelte per la proposta PDF (e il punto che guardano)
    (P.lights || []).forEach(lsh); (P.shots || []).forEach(vsh); ((P.dist || {}).add || []).forEach(lsh);
    // le altre proposte dello stesso negozio: espositori, scritte, luci e viste si spostano con i muri
    (r.props || []).forEach(p => { const d = p.d; if (!d) return; [d.items, d.texts].forEach(l => (l || []).forEach(o => { o.x -= dx; o.z -= dz; })); (d.lights || []).forEach(lsh); (d.shots || []).forEach(vsh); ((d.dist || {}).add || []).forEach(lsh); });
    if (cur && cam.walk) { cam.walk.x -= dx; cam.walk.z -= dz; }
    const C = cur && PLS.chain; if (C) { C.start.x -= dx; C.start.z -= dz; C.last.x -= dx; C.last.z -= dz; }
    if (cur && PLS.meas) [PLS.meas.a, PLS.meas.b].forEach(p => { if (p) { p.x -= dx; p.z -= dz; } });
    if (cur && PLS.dm) { PLS.dm.x -= dx; PLS.dm.z -= dz; }
    if (cur && PLS.dgrp) { PLS.dgrp.cx -= dx; PLS.dgrp.cz -= dz; }
    if (cur && plV) { plV.ox += dx * plV.s; plV.oy += dz * plV.s; }
  }
  r.w = Math.max(100, Math.ceil(x1 - dx)); r.d = Math.max(100, Math.ceil(z1 - dz));
}
function plCommit() { plNormalize(); plStatic = null; saveRoom(); renderRoom(); }

/* ── muri a 4 lati (misure interne) e pianta nuova ── */
function plRectWalls(W, D, t) {
  const a = t / 2, X = W + t * 1.5, Z = D + t * 1.5, P = [[a, a], [X, a], [X, Z], [a, Z]];
  return P.map((p, i) => { const q = P[(i + 1) % 4]; return { id: uid(), x1: p[0], z1: p[1], x2: q[0], z2: q[1], t }; });
}
function planNew(cid, showroom) {
  const W = 1000, D = 700, t = 30, walls = plRectWalls(W, D, t), front = walls[2], fl = plG(front).L;
  const doors = [{ id: uid(), wall: front.id, c: fl / 2, w: 140, h: 240, kind: 'door', sill: 0, flip: 0 },
    { id: uid(), wall: front.id, c: fl / 2 - 300, w: 220, h: 220, kind: 'win', sill: 30, flip: 0 },
    { id: uid(), wall: front.id, c: fl / 2 + 300, w: 220, h: 220, kind: 'win', sill: 30, flip: 0 }];
  const s = { id: uid(), client: cid, name: showroom ? 'Negozio' : 'Pianta negozio', w: W + 2 * t, d: D + 2 * t, h: 300, grid: true, swingFront: true, items: [], upd: Date.now(), created: Date.now(),
    plan: { v: 1, walls, cols: [], stairs: [], doors, texts: [] } };
  if (showroom) { s.showroom = true; s.order = showRooms(cid).length; if (!clients[cid].showroom) { clients[cid].showroom = s.id; saveClients(); } }
  scenes[s.id] = s; saveScenes(); go('#/ambiente/' + s.id);
  toast('Pianta creata: 10 × 7 m interni. Cambia le misure o ridisegna i muri, poi metti gli espositori');
}
async function plQuickRect() {
  const W = +document.getElementById('plqW').value, D = +document.getElementById('plqD').value, t = +document.getElementById('plqT').value || 30;
  if (!(W >= 100 && D >= 100)) { toast('Scrivi larghezza e profondità interne (almeno 100 cm)'); return; }
  if (room.plan.walls.length && !await ask('Sostituire i muri disegnati con la stanza rettangolare?\n\nPorte, finestre e quadri dei muri vecchi si tolgono; colonne, scale ed espositori restano.', { ok: 'Sostituisci' })) return;
  plPush();
  const pics0 = room.plan.pics || [];
  room.plan.walls = plRectWalls(W, D, Math.max(5, t)); room.plan.doors = []; room.plan.pics = [];
  PLS.sel = null; plCommit(); planFit(); plPicsForget(pics0);
}

/* ════════════════════════════════════════════════════════════
   EDITOR 2D (la pianta sotto la vista 3D)
   ════════════════════════════════════════════════════════════ */
const PL_GLY = {
  sel: '<path d="M4 2l8.5 6.2-3.9.6 2.2 4.4-1.6.8-2.2-4.4L4 12.3z" fill="currentColor"/>',
  wall: '<rect x="1.5" y="6" width="13" height="4" fill="currentColor"/>',
  part: '<rect x="1.5" y="7.2" width="13" height="1.6" fill="currentColor"/>',
  col: '<rect x="4.5" y="4.5" width="7" height="7" fill="currentColor"/>',
  stair: '<path d="M2 14h3v-3h3V8h3V5h3V2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  door: '<path d="M3 14V3M3 3a11 11 0 0 1 11 11M3 14h11" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  win: '<path d="M1.5 6h13M1.5 10h13M1.5 6v4M14.5 6v4M1.5 8h13" fill="none" stroke="currentColor" stroke-width="1.3"/>',
  text: '<path d="M3 3.5h10M8 3.5V14" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  meas: '<path d="M1.5 8h13M1.5 4.5v7M14.5 4.5v7M5 6.5v3M8 6.5v3M11 6.5v3" fill="none" stroke="currentColor" stroke-width="1.3"/>',
  dist: '<rect x="1" y="4" width="3.5" height="8" fill="currentColor"/><rect x="11.5" y="4" width="3.5" height="8" fill="currentColor"/><path d="M5 8h6M6.8 6.3 5 8l1.8 1.7M9.2 6.3 11 8 9.2 9.7" fill="none" stroke="currentColor" stroke-width="1.2"/>',
  spot: '<circle cx="8" cy="6" r="3" fill="currentColor"/><path d="M5 10l-2 4M8 10v4.5M11 10l2 4" fill="none" stroke="currentColor" stroke-width="1.3"/>',
  led: '<rect x="1" y="6.5" width="14" height="3" rx="1.5" fill="currentColor"/><path d="M3 11.5v2M6 11.5v2M10 11.5v2M13 11.5v2" stroke="currentColor" stroke-width="1.2"/>',
  bin: '<rect x="0.5" y="2" width="15" height="2.4" fill="currentColor"/><path d="M4 4.4v2.2M12 4.4v2.2" stroke="currentColor" stroke-width="1.3"/><path d="M2.3 7.2l3.4-.8 1 4.2-3.4.8zM9.3 6.4l3.4.8-1 4.2-3.4-.8z" fill="currentColor"/>',
  cam: '<rect x="1.5" y="5" width="10" height="8" rx="1.5" fill="currentColor"/><path d="M11.5 8l3.5-2v6l-3.5-2z" fill="currentColor"/>',
  pic: '<rect x="1.5" y="2.5" width="13" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 11.5l3.2-3.8 2.3 2.6 1.6-1.7 2 2.9z" fill="currentColor"/><circle cx="10.8" cy="5.6" r="1.3" fill="currentColor"/>',
  logo: '<circle cx="5.5" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.2 6h2.6M4.2 8h2.2M4.2 10h2.6M4.2 6v4M10.5 6h4M10.5 8h3M10.5 10h4" stroke="currentColor" stroke-width="1.3" fill="none"/>',
  link: '<path d="M6.6 9.4a2.9 2.9 0 0 0 4.1 0l2.5-2.5a2.9 2.9 0 0 0-4.1-4.1L8 3.9M9.4 6.6a2.9 2.9 0 0 0-4.1 0L2.8 9.1a2.9 2.9 0 0 0 4.1 4.1L8 12.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
};
const PL_TOOLS = [['sel', 'Seleziona'], ['wall', 'Muro'], ['part', 'Parete'], ['col', 'Colonna'], ['stair', 'Scala'], ['door', 'Porta'], ['win', 'Finestra'], ['text', 'Testo'], ['logo', 'Logo'], ['meas', 'Misura'], ['dist', 'Distanze'], ['spot', 'Faretto'], ['led', 'LED'], ['bin', 'Binario'], ['cam', 'Scatto'], ['link', 'Collega']];
const PL_HINT = {
  sel: 'Clicca un elemento per cambiarne le misure · trascinalo per spostarlo · trascina gli spigoli dei muri · trascina il vuoto per spostare la pianta · rotella o due dita = zoom',
  wall: 'Muro (30 cm): clicca il primo punto, poi gli altri. Chiudendo sul primo punto la linea è il filo interno e lo spessore va verso l\'esterno',
  part: 'Parete (10 cm): clicca il primo punto, poi gli altri (anche sopra un muro, si attacca da sola)',
  col: 'Colonna: clicca dove metterla', stair: 'Scala: clicca dove metterla (poi misure e giro a sinistra)',
  pic: 'Quadro: clicca sul muro dalla parte dove va appeso, poi scegli la foto', logo: 'Logo: clicca sul muro dalla parte dove va (poi scegli il marchio o carica il tuo)',
  door: 'Porta: clicca sopra un muro', win: 'Finestra o vetrina: clicca sopra un muro', text: 'Testo: clicca dove scriverlo (es. Magazzino)', meas: 'Misura: clicca due punti',
  spot: 'Faretto: clicca dove metterlo (poi colore della luce, potenza, fascio, e se puntarlo su un box)',
  led: 'Striscia LED: clicca dove comincia e dove finisce (sul soffitto)',
  bin: 'Binario: clicca dove comincia e dove finisce (sul soffitto), poi aggiungi i faretti e puntali sui box',
  dist: 'Distanze del PDF: clicca una misura per toglierla o rimetterla (e sui box scegli da dove parte) · clicca due punti per aggiungerne una tua',
  cam: 'Scatto per la proposta PDF: clicca dove mettere la telecamera (guarda gli espositori), poi trascina il pallino rosso per dire dove guarda',
  link: 'Collega: tocca gli elementi uno dopo l\'altro (il primo resta fermo), poi Collega per spostarli insieme o i comandi per metterli precisi',
  bgscale: 'Metti in scala la piantina: clicca le due estremità di una misura che conosci (es. una quota scritta), poi scrivi quanti cm è',
  bgmove: 'Sposta la piantina: trascinala sotto i muri · Esc per finire',
};
function planOpen() {
  const v = document.getElementById('viewRoom');
  const fresh = plRoomId !== room.id;
  if (fresh) { plUndo = []; plRedo = []; plRoomId = room.id; plLastWalk = null; Object.assign(cam, PLAN_VIEWS.persp, { zoom: 1 }); }
  Object.assign(PLS, { tool: 'sel', sel: null, chain: null, cur: null, meas: null, drag: null, pinch: null, hoverNode: null, multi: [] }); PLS.ptrs.clear();
  plV = null; plStatic = null; plInfo = null;
  ['walls', 'cols', 'stairs', 'doors', 'texts', 'lights', 'pics'].forEach(k => { room.plan[k] = room.plan[k] || []; });
  if (window.ppPropFix) ppPropFix();               // più proposte dello stesso negozio (propnegozio.js)
  room.items.forEach(it => { it.free = true; });
  v.classList.add('planroom'); v.classList.toggle('pl-big', ui.planLay === 1); v.classList.toggle('pl-3d', ui.planLay === 2);
  if (window.plPropsRefresh) plPropsRefresh();      // schede delle proposte nel 3D
}
function planSideHTML() {
  return `<div class="sec"><h4>${room.showroom ? 'Sala mostra · pianta del negozio' : 'Pianta del negozio'}</h4>
      <input class="search" id="roomName" value="${esc(room.name)}">
      <div class="row" style="margin-top:10px">Altezza muri <input type="number" id="rH" min="200" max="1000" step="10" value="${room.h}"> cm</div>
      <div class="row"><label><input type="checkbox" id="rG" ${room.grid !== false ? 'checked' : ''}> Griglia 50 cm sul pavimento</label></div>
      <details class="plq"><summary>Stanza rettangolare veloce</summary>
        <div class="row">Larghezza interna <input type="number" id="plqW" value="1000" step="5"> cm</div>
        <div class="row">Profondità interna <input type="number" id="plqD" value="700" step="5"> cm</div>
        <div class="row">Spessore muri <input type="number" id="plqT" value="30" step="1"> cm</div>
        <button class="btn dark" onclick="plQuickRect()" style="width:100%">Crea i 4 muri</button></details></div>
    ${window.plPropsHTML ? `<div class="sec plprops" id="plPropsSec">${plPropsHTML()}</div>` : ''}
    ${window.plPropHTML ? `<div class="sec plprops" id="plPropSec">${plPropHTML()}</div>` : ''}
    <div class="sec plprops" id="plAmbSec">${plAmbHTML()}</div>
    <div class="sec plprops" id="plBgSec">${plBgHTML()}</div>
    <div class="sec selbox plprops" id="planSelBox"></div>`;
}

/* ════════════════════════════════════════════════════════════
   PIANTINA DEL CLIENTE DA RICALCARE: foto o PDF sotto il disegno, in scala con due punti di cui si sa la misura.
   room.plan.bg = { ik, x, z, s, iw, ih, op, hide }: s = cm per pixel della foto, x / z = angolo in alto a sinistra.
   La foto sta con le altre foto caricate (IMG, IndexedDB e copia online), chiave 'PIANTA|' + id della stanza.
   ════════════════════════════════════════════════════════════ */
const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
function plBgHTML() {
  const bg = room.plan.bg;
  if (!bg || !IMG[bg.ik]) return `<h4>Piantina del cliente</h4>
    <div class="plhelp"><p>Carica la foto o il PDF della piantina del negozio: la vedi sotto il disegno, la metti in scala e ricalchi i muri sopra.</p></div>
    <button class="btn" onclick="plBgPick()" style="width:100%"><svg class="ic"><use href="#i-upload"/></svg> Carica foto o PDF</button>`;
  return `<h4>Piantina del cliente</h4>
    <div class="row">Si vede <input type="range" min="10" max="100" step="5" value="${Math.round((bg.op != null ? bg.op : 0.6) * 100)}" oninput="plBgSet('op', this.value / 100)" style="flex:1"></div>
    <div class="btns"><button class="btn ${PLS.tool === 'bgscale' ? 'dark' : ''}" onclick="plTool('bgscale')"><svg class="ic"><use href="#i-ruler"/></svg> Metti in scala</button>
      <button class="btn ${PLS.tool === 'bgmove' ? 'dark' : ''}" onclick="plTool(PLS.tool === 'bgmove' ? 'sel' : 'bgmove')"><svg class="ic"><use href="#i-move"/></svg> Sposta</button>
      <button class="btn" onclick="plBgSet('hide', !room.plan.bg.hide)">${bg.hide ? 'Mostra' : 'Nascondi'}</button></div>
    <div class="s">Adesso la piantina è larga ${plFmt(bg.iw * bg.s / 100)} m. Poi disegna i muri sopra col Muro: si agganciano tra loro come sempre.</div>
    <div class="btns"><button class="btn" onclick="plBgRetrace()" title="Toglie muri, porte e finestre disegnati (colonne, scale ed espositori restano) e prende il Muro">Togli i muri e ricalca</button>
      <button class="btn" onclick="plBgPick()">Cambia</button><button class="btn" onclick="plBgDel()"><svg class="ic"><use href="#i-trash"/></svg></button></div>`;
}
/* ── luci del negozio (room.plan.lights): faretti e strisce LED ── */
function plAddLight(o) {
  plPush(); const l = Object.assign({ id: uid(), t: 'neu', p: 1 }, o, o.k === 'spot' ? { a: 'lar' } : {});
  room.plan.lights = room.plan.lights || []; room.plan.lights.push(l);
  PLS.sel = { k: 'light', id: l.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
  if (room.plan.amb && room.plan.amb.off) toast('Le luci si vedono col 3D realistico: accendilo in "Luce e pavimento del 3D"');
}
/* la fine della striscia LED: dritta (orto) se manca poco, 5 cm */
function plLedEnd(a, p) {
  let x = plR5(p.x), z = plR5(p.z);
  if (PLS.ortho !== PLS.shift) { if (Math.abs(x - a.x) > Math.abs(z - a.z)) z = a.z; else x = a.x; }
  return { x, z };
}
function plNearItem(x, z) {
  let best = null, bd = 450;
  room.items.forEach(it => { if (isUpper(it)) return; const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } });
  return best;
}
/* binari a soffitto (k 'bin') e strisce LED: fatti da un segmento */
const plLine = o => !!o && (o.k === 'led' || o.k === 'bin');
const PL_BIN = { w: 3.6, h: 3.2 };   // sezione del binario (cm)
const PL_FIX = { front: '#f3f3f1', top: '#fbfbf9', side: '#e2e2df' };   // binario e faretti bianchi, come nei negozi
/* un parallelepipedo chiuso anche sotto (box3d non ha la faccia di sotto: le luci a soffitto si guardano da sotto) */
const plBox6 = (x, y, z, w, h, d, col) => box3d(x, y, z, w, h, d, col)
  + `<div class="bx" style="width:${w}px;height:${d}px;background:${col.side};transform:translate3d(${x}px,${y + h}px,${z}px) rotateX(-90deg)"></div>`;
/* faretto orientabile (sul binario o con la sua base a soffitto): il corpo bianco girato verso dove punta, la lente accesa davanti */
function plSpot3D(l, hL, col) {
  const hp = hL - 9, dx = l.tx - l.x, dz = l.tz - l.z, dy = hp - (l.ty != null ? l.ty : 0);
  const a = Math.atan2(dx, dz) * 180 / Math.PI, p = Math.atan2(dy, Math.hypot(dx, dz) || 0.01) * 180 / Math.PI;
  let h = `<div class="pwall plfix" style="transform:translate3d(${l.x}px,${-hL}px,${l.z}px)">${l.bin ? '' : plBox6(-4, 0, 4, 8, 1.4, 8, PL_FIX)}${plBox6(-1.2, l.bin ? PL_BIN.h : 1.4, 1.2, 2.4, 9 - (l.bin ? PL_BIN.h : 1.4), 2.4, PL_FIX)}</div>`;
  h += `<div class="pwall plfix" style="transform:translate3d(${l.x}px,${-hp}px,${l.z}px) rotateY(${a.toFixed(2)}deg) rotateX(${(-p).toFixed(2)}deg)">${plBox6(-3.6, -3.6, 9, 7.2, 7.2, 12, PL_FIX)}`
    + `<div class="bx plamp" style="width:5.4px;height:5.4px;border-radius:50%;background:${col};transform:translate3d(-2.7px,-2.7px,9.15px)"></div></div>`;
  return h;
}
/* dove punta un faretto: sul box più vicino la parete di fondo davanti a lui (a metà della posa), sugli espositori il centro */
function plSpotAim(l, box) {
  const it = (box && plNearBox(l.x, l.z)) || plNearItem(l.x, l.z); if (!it) return false;
  const m = roomModels[it.id] || (roomModels[it.id] = roomModel(it)), c = comps[it.comp], r = (it.rot || 0) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
  if (DISP[it.disp] && DISP[it.disp].mode === 'box') {
    const dx = l.x - it.x, dz = l.z - it.z, u = Math.max(-m.L / 2 + 25, Math.min(m.L / 2 - 25, dx * cs - dz * sn)), v = -m.P / 2 + BOX_T + 2;
    l.tx = plR1(it.x + u * cs + v * sn); l.tz = plR1(it.z - u * sn + v * cs); l.ty = Math.round((c ? boxOf(c).H : m.H || 240) * 0.55 + elevY(it));
  } else { l.tx = it.x; l.tz = it.z; l.ty = ((m.H || 200) + elevY(it)) * 0.45; }
  return true;
}
/* il box con la parete di fondo più vicina (entro 4,5 m), guardando dal davanti: è lì che si puntano i faretti dei binari */
function plNearBox(x, z) {
  let best = null, bd = 450;
  room.items.forEach(it => {
    if (isUpper(it) || !DISP[it.disp] || DISP[it.disp].mode !== 'box') return;
    const m = roomModels[it.id] || (roomModels[it.id] = roomModel(it)), r = (it.rot || 0) * Math.PI / 180, dx = x - it.x, dz = z - it.z;
    const u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r) - (-m.P / 2 + BOX_T);
    if (v <= 0) return;
    const d = Math.hypot(Math.max(0, Math.abs(u) - m.L / 2), v); if (d < bd) { bd = d; best = it; }
  });
  return best;
}
/* i faretti di un binario, in ordine lungo il binario */
const plBinSpots = B => room.plan.lights.filter(q => q.bin === B.id).sort((p, q) => plSeg(p.x, p.z, B.x1, B.z1, B.x2, B.z2).t - plSeg(q.x, q.z, B.x1, B.z1, B.x2, B.z2).t);
/* faretti sparsi uguali lungo il binario */
function plBinLay(B) {
  const S = plBinSpots(B), n = S.length;
  S.forEach((q, i) => { const t = (i + 0.5) / n; q.x = plR1(B.x1 + (B.x2 - B.x1) * t); q.z = plR1(B.z1 + (B.z2 - B.z1) * t); if (B.h) q.h = B.h; else delete q.h; });
  return S;
}
/* un faretto in più (d 1) o in meno (d -1) sul binario: si rimettono a distanza uguale e si puntano sul box più vicino */
function plBinSpot(id, d) {
  const B = room.plan.lights.find(q => q.id === id); if (!B) return;
  const S = plBinSpots(B);
  if (d < 0 && !S.length) return;
  plPush();
  if (d > 0) {
    const q = { id: uid(), k: 'spot', t: (S[0] && S[0].t) || 'neu', p: S[0] && S[0].p != null ? S[0].p : 1, a: 'str', bin: B.id, x: B.x2, z: B.z2 };
    room.plan.lights.push(q);
  } else { const q = S[S.length - 1]; room.plan.lights = room.plan.lights.filter(x => x !== q); }
  plBinLay(B).forEach(q => { if (!plSpotAim(q, true)) { q.tx = q.x; q.tz = q.z; q.ty = 0; } });   // spostati: si ripuntano
  plCommit();
}
/* tutti i faretti del binario sul box (o espositore) più vicino a ognuno */
function plBinAim(id) {
  const B = room.plan.lights.find(q => q.id === id); if (!B) return;
  plPush(); plBinSpots(B).forEach(q => plSpotAim(q, true)); plCommit(); toast('Faretti puntati sui box più vicini');
}
/* un faretto davanti a ogni box ed espositore, puntato su di lui (quelli che ci sono già restano) */
function plSpotsOnItems() {
  const its = room.items.filter(it => !isUpper(it) && DISP[it.disp]); if (!its.length) { toast('Metti prima box o espositori nella pianta'); return; }
  plPush(); room.plan.lights = room.plan.lights || [];
  its.forEach(it => {
    const r = (it.rot || 0) * Math.PI / 180, m = roomModels[it.id] || {}, d = (m.P || 100) / 2 + 110;
    room.plan.lights.push({ id: uid(), k: 'spot', t: 'neu', p: 1, a: 'str', x: plR5(it.x + Math.sin(r) * d), z: plR5(it.z + Math.cos(r) * d), tx: it.x, tz: it.z, ty: ((m.H || 200) + elevY(it)) * 0.45 });
  });
  plCommit(); toast(`${its.length} faretti, uno per ogni box ed espositore: cliccali per cambiarli`);
}
/* ── luce e pavimento del 3D (realistico, luce3d.js): room.plan.amb = { l luce, f pavimento, w pareti, off } ── */
function plAmbHTML() {
  const A = Object.assign({}, AMB_DEF, room.plan.amb || {}), off = !!A.off;
  const row = (k, lab, opts) => `<div class="s" style="margin:8px 0 4px">${lab}</div><div class="btns" style="margin:0">${Object.entries(opts).map(([v, n]) => `<button class="btn ${A[k] === v ? 'dark' : ''}" onclick="plAmbSet('${k}','${v}')" ${off ? 'disabled' : ''}>${Array.isArray(n) ? n[0] : n.name || n}</button>`).join('')}</div>`;
  return `<h4>Luce e pavimento del 3D</h4>
    <div class="btns"><button class="btn ${!off ? 'dark' : ''}" onclick="plAmbSet('off', false)">Realistico</button><button class="btn ${off ? 'dark' : ''}" onclick="plAmbSet('off', true)" title="Il 3D di prima: più leggero, foto senza luci">Semplice</button></div>
    ${row('l', 'Luce', AMB_LIGHTS)}${row('f', 'Pavimento del negozio', AMB_FLOORS).replace(/<\/div>$/, `<button class="btn ${A.f === 'pt' ? 'dark' : ''}" onclick="plTilePick('f')" ${off ? 'disabled' : ''} title="Un prodotto del catalogo posato sul pavimento del negozio">Mattonella…</button></div>`)}
    ${!off ? plTileHTML(A, 'f') : ''}${row('w', 'Pareti', AMB_WALLS).replace(/<\/div>$/, `<button class="btn ${A.w === 'pt' ? 'dark' : ''}" onclick="plTilePick('w')" ${off ? 'disabled' : ''} title="Le pareti del negozio rivestite con un prodotto del catalogo, dal pavimento al soffitto">Mattonella…</button></div>`)}
    ${!off ? plTileHTML(A, 'w') : ''}
    <div class="s" style="margin:10px 0 4px">Luci del negozio${(room.plan.lights || []).length ? ` · ${room.plan.lights.length}` : ''}</div>
    <div class="btns" style="margin:0"><button class="btn" onclick="plTool('spot')">+ Faretto</button><button class="btn" onclick="plTool('led')">+ Striscia LED</button><button class="btn" onclick="plTool('bin')" title="Binario a soffitto con i faretti, come nei negozi">+ Binario</button>
      <button class="btn" onclick="plSpotsOnItems()" title="Un faretto davanti a ogni box ed espositore, puntato su di lui">Faretti su ogni box</button></div>
    <div class="s" style="margin-top:8px">${ui.roomGL === false ? 'Accendi il 3D veloce (bottone 3D in alto) per vedere luci e materiali.' : 'Le vetrine e le finestre della pianta fanno entrare la luce; i prodotti lucidi e lappati riflettono, quelli opachi no.'}</div>`;
}
/* ── pavimento e pareti del negozio con una mattonella del catalogo (luce3d.js ambTileFloor):
   amb.f = 'pt' + amb.ft = { k, o, off } (pavimento), amb.w = 'pt' + amb.wt (pareti, dentro al negozio, da terra al soffitto) ── */
let plTileQ = null, plTileFor = 'f';   // ricerca e per cosa (pavimento / pareti), mentre si sceglie (null = lista chiusa)
const plTileKey = w => w === 'w' ? 'wt' : 'ft';
function plTileHTML(A, w) {
  const t = A[plTileKey(w)] || {}, s = A[w] === 'pt' && SAMPLE[t.k];
  let h = '';
  if (s) {
    const sz = parseSize(s.z), sq = sz && Math.abs(sz[0] - sz[1]) < 0.5, m = minimaliOf(s), seg = (k, opts, cur) => `<div class="btns" style="margin:4px 0 0">${opts.map(([v, l, tip]) => `<button class="btn ${String(cur) === String(v) ? 'dark' : ''}" title="${tip || ''}" onclick="plTileSet('${w}', '${k}', '${v}')">${l}</button>`).join('')}</div>`;
    h += `<div style="display:flex;gap:8px;align-items:center;margin:8px 0 2px"><span style="flex:none;width:38px;height:38px;border-radius:6px;background-size:cover;background-position:center;${swatchStyle(s)}"></span>
      <div style="font-size:12.5px;line-height:1.3"><b>${esc(s.s)}</b> ${esc(s.c)}<br><span style="color:var(--mid)">${esc(fmt(s.z))} · ${esc(s.f[0] || '')}</span></div></div>
      ${sq ? '' : seg('o', w === 'w' ? [['h', 'Orizzontale', 'Il lato lungo in orizzontale'], ['v', 'Verticale', 'Il lato lungo in verticale']] : [['h', 'Lato lungo ↔', 'Il lato lungo lungo la larghezza del negozio'], ['v', 'Lato lungo ↕', 'Il lato lungo lungo la profondità del negozio']], t.o === 'v' ? 'v' : 'h')}
      ${s.cont ? '' : seg('off', POSA_OFF.map(([v, l, tip]) => [v, l, tip]), +t.off || 0)}
      <div class="s" style="margin-top:6px">${m && m.d ? `${m.f.length} facce diverse tagliate dalla foto del formato grande (in attesa dei minimali veri), girate come fa il posatore.` : m ? `Posata con le grafiche vere del prodotto (${m.f.length} ${m.f.length > 1 ? 'facce diverse' : 'faccia'}), girate come fa il posatore.` : 'Per questo colore non ci sono i minimali: la foto del campione, girata pezzo per pezzo.'} Si vede nel 3D realistico, nel tour e nelle foto della proposta.</div>`;
  }
  if (plTileQ != null && plTileFor === w) h += `<div style="margin-top:8px"><input id="plTileQ" value="${esc(plTileQ)}" placeholder="Cerca serie, colore, formato o codice…" oninput="plTileQ=this.value; plTileList()" style="width:100%;box-sizing:border-box">
      <div id="plTileRes" style="max-height:300px;overflow:auto;margin-top:6px">${plTileListHTML()}</div><div class="btns"><button class="btn" onclick="plTilePick(null)">Chiudi</button></div></div>`;
  return h;
}
function plTileListHTML() {
  const q = normTxt(plTileQ || '').split(/\s+/).filter(Boolean);
  let L = expandFin(SAMPLES).filter(s => !s.toz && !s.sp && parseSize(s.z));
  if (q.length) L = L.filter(s => { const t = normTxt([s.b, s.s, s.c, fmt(s.z), s.z, (s.k || []).join(' '), s.f[0]].join(' ')); return q.every(w => t.includes(w)); });
  else L = L.filter(s => minimaliOf(s));   // senza ricerca: quelli con le grafiche vere
  const rk = s => { const m = minimaliOf(s); return m ? (m.d ? 1 : 2) : 0; };   // prima i minimali veri, poi le facce ricavate
  L.sort((a, b) => rk(b) - rk(a));
  const n = L.length; L = L.slice(0, 60);
  if (!n) return `<div class="s">${q.length ? 'Nessun prodotto trovato' : 'Scrivi la serie o il colore'}</div>`;
  return L.map(s => `<button class="btn" data-k="${esc(s.key)}" onclick="plTileSet(plTileFor, 'k', this.dataset.k)" style="display:flex;width:100%;gap:8px;align-items:center;text-align:left;margin:0 0 4px;padding:5px 8px">
    <span style="flex:none;width:30px;height:30px;border-radius:5px;background-size:cover;background-position:center;${swatchStyle(s)}"></span>
    <span style="font-size:12px;line-height:1.25;font-weight:600"><b>${esc(s.s)}</b> ${esc(s.c)}<br><span style="color:var(--mid);font-weight:500">${esc(fmt(s.z))} · ${esc(s.f[0] || '')}${rk(s) === 2 ? ' · <b style="color:#1f7a3a">grafiche vere</b>' : rk(s) === 1 ? ' · <b style="color:#8a6d1f">più facce</b>' : ''}</span></span></button>`).join('')
    + (n > 60 ? `<div class="s">Altri ${n - 60}: scrivi di più</div>` : '');
}
function plTileList() { const el = document.getElementById('plTileRes'); if (el) el.innerHTML = plTileListHTML(); }
/* w = 'f' pavimento / 'w' pareti: apre la scelta (se c'era già una mattonella, prima torna quella); null = chiude */
function plTilePick(w) {
  if (w) { if (plTileFor !== w) plTileQ = null; plTileFor = w; plTileQ = plTileQ || ''; } else plTileQ = null;
  const A = room.plan.amb || {}, t = w && A[plTileKey(w)];
  if (w && A[w] !== 'pt' && t && SAMPLE[t.k]) { plAmbSet(w, 'pt'); return; }
  const el = document.getElementById('plAmbSec'); if (el) el.innerHTML = plAmbHTML();
  const i = document.getElementById('plTileQ'); if (i) try { i.focus({ preventScroll: true }); } catch (e) {}
}
function plTileSet(w, k, v) {
  const A = Object.assign({}, AMB_DEF, room.plan.amb || {}), K = plTileKey(w), t = Object.assign({}, A[K] || {});
  if (k === 'k') { t.k = v; plTileQ = null; } else if (k === 'off') t.off = +v; else t[k] = v;
  room.plan.amb = Object.assign(A, { [w]: 'pt', [K]: t });
  saveRoom(); renderRoom();
  const el = document.getElementById('plAmbSec'); if (el) el.innerHTML = plAmbHTML();
  if (ui.roomGL === false) toast('La mattonella si vede col 3D veloce acceso (bottone 3D in alto)');
}
function plAmbSet(k, v) {
  room.plan.amb = Object.assign({}, AMB_DEF, room.plan.amb || {}, { [k]: v });
  saveRoom(); renderRoom();
  const el = document.getElementById('plAmbSec'); if (el) el.innerHTML = plAmbHTML();
}
function plBgRefresh() { const el = document.getElementById('plBgSec'); if (el && room && room.plan) el.innerHTML = plBgHTML(); }
function plBgPick() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,.pdf,application/pdf';
  inp.onchange = () => { if (inp.files[0]) plBgLoad(inp.files[0]); };
  inp.click();
}
/* una pagina del PDF come foto (lettore PDF caricato solo quando serve) */
async function plPdfPage(file) {
  if (!window.pdfjsLib) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS_URL; s.onload = res; s.onerror = () => rej(new Error('lettore PDF non raggiungibile')); document.head.appendChild(s); });
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_URL.replace('pdf.min.js', 'pdf.worker.min.js');
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  let n = 1;
  if (pdf.numPages > 1) { const v = await askText(`Il PDF ha ${pdf.numPages} pagine: in quale c'è la piantina?`, '1'); if (v == null) return null; n = Math.max(1, Math.min(pdf.numPages, parseInt(v, 10) || 1)); }
  const pg = await pdf.getPage(n), v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(5, 2400 / Math.max(v0.width, v0.height)) });
  const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  await pg.render({ canvasContext: cx, viewport: vp }).promise;
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85)); cv.width = cv.height = 0;
  pdf.destroy();
  return blob;
}
async function plBgLoad(file) {
  toast('Carico la piantina…');
  let blob;
  try { blob = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name) ? await plPdfPage(file) : await resizeImage(file, 2400); }
  catch (e) { toast('Non riesco a leggere il file: ' + e.message); return; }
  if (!blob) return;
  const bmp = await createImageBitmap(blob), iw = bmp.width, ih = bmp.height; if (bmp.close) bmp.close();
  const ik = 'PIANTA|' + room.id, old = room.plan.bg;
  try { await idbPut(ik, { blob, name: file.name, upd: Date.now() }); } catch (e) {}
  if (IMG[ik] && IMG[ik].startsWith('blob:')) URL.revokeObjectURL(IMG[ik]);
  IMG[ik] = URL.createObjectURL(blob);
  plPush();
  // all'inizio larga come il negozio disegnato (una piantina nuova al posto di quella vecchia: stessa larghezza); poi si mette in scala
  room.plan.bg = { ik, x: old ? old.x : 0, z: old ? old.z : 0, s: old && old.iw ? old.s * old.iw / iw : Math.max(300, room.w) / iw, iw, ih, op: old && old.op != null ? old.op : 0.6 };
  saveRoom(); planFit(); plTool('bgscale'); plBgRefresh();
  toast('Piantina caricata. Mettila in scala: clicca le due estremità di una misura che conosci', 6000);
  if (typeof uploadPhotoToDisk === 'function') uploadPhotoToDisk(ik, blob);   // copia online (PC e telefono)
}
async function plBgScaleClick(p) {
  const bg = room.plan.bg; if (!bg) return;
  if (!PLS.meas || PLS.meas.b || !PLS.meas.bg) { PLS.meas = { a: { x: p.x, z: p.z }, bg: true }; planDraw(true); return; }
  const a = PLS.meas.a, b = PLS.meas.b = { x: p.x, z: p.z }, L = Math.hypot(b.x - a.x, b.z - a.z);
  planDraw(true);
  if (L < 1) { PLS.meas = null; return; }
  const v = await askText(`Quanto misura davvero questo tratto?\nScrivi i cm (es. 450) o i metri (es. 4,5). Adesso è ${plFmt(L)} cm.`, '');
  PLS.meas = null;
  let real = parseFloat(String(v || '').replace(',', '.'));
  if (!(real > 0)) { planDraw(true); return; }
  if (real < 30) real *= 100;                          // scritto in metri
  plPush();
  // si ingrandisce intorno al primo punto, che resta dov'è
  const k = real / L; bg.s *= k; bg.x = plR1(a.x - (a.x - bg.x) * k); bg.z = plR1(a.z - (a.z - bg.z) * k);
  saveRoom(); plTool('sel'); planFit(); plBgRefresh();
  toast(`Piantina in scala: larga ${plFmt(bg.iw * bg.s / 100)} m. Con "Sposta" la metti sotto i muri, poi ricalca col Muro`, 6000);
}
function plBgSet(f, v) {
  const bg = room.plan.bg; if (!bg) return;
  bg[f] = v; saveRoom(); plStatic = null; planDraw();
  if (f === 'hide') plBgRefresh();
}
async function plBgRetrace() {
  if (room.plan.walls.length && !await ask('Togliere i muri disegnati per ricalcarli sopra la piantina?\n\nPorte, finestre e quadri si tolgono con i muri; colonne, scale, scritte ed espositori restano. Puoi sempre annullare (Ctrl+Z).', { ok: 'Togli i muri' })) return;
  const pics0 = room.plan.pics || [];
  plPush(); room.plan.walls = []; room.plan.doors = []; room.plan.pics = []; PLS.sel = null;
  plCommit(); planFit(); plTool('wall'); plPicsForget(pics0);
  toast('Ricalca i muri sopra la piantina: clicca gli spigoli uno dopo l\'altro e chiudi sul primo', 6000);
}
async function plBgDel() {
  const bg = room.plan.bg; if (!bg) return;
  if (!await ask('Togliere la piantina del cliente da sotto il disegno? I muri disegnati restano.', { ok: 'Togli' })) return;
  delete room.plan.bg; saveRoom();
  if (!Object.values(scenes).some(s => s.plan && s.plan.bg && s.plan.bg.ik === bg.ik)) {
    try { await idbDel(bg.ik); } catch (e) {}
    if (typeof deletePhotoFromDisk === 'function') deletePhotoFromDisk(bg.ik);
    if (IMG[bg.ik] && IMG[bg.ik].startsWith('blob:')) URL.revokeObjectURL(IMG[bg.ik]);
    delete IMG[bg.ik];
  }
  if (PLS.tool === 'bgscale' || PLS.tool === 'bgmove') PLS.tool = 'sel';
  plStatic = null; planDraw(); plBgRefresh();
}
function planShell(box) {
  box.innerHTML = `<svg class="pl-svg" id="plSvg" xmlns="http://www.w3.org/2000/svg"></svg>
    <div class="pl-bar"><div class="pl-tools">${PL_TOOLS.map(([k, l]) => `<button data-t="${k}" title="${l}"><svg viewBox="0 0 16 16">${PL_GLY[k]}</svg><span class="lb">${l}</span></button>`).join('')}</div>
      <div><button id="plUndoB" title="Annulla (Ctrl+Z)"><svg class="ic"><use href="#i-undo"/></svg></button><button id="plRedoB" title="Rifai (Ctrl+Y)"><svg class="ic" style="transform:scaleX(-1)"><use href="#i-undo"/></svg></button>
        <button id="plFitB" title="Tutta la pianta nello schermo">Adatta</button><button id="plOrthoB" title="Muri dritti (orizzontali e verticali). Tieni premuto Maiusc per l'opposto">Orto</button>
        <button id="plCenterB" title="Ancoraggio al centro: box ed espositori si agganciano al centro dei muri (e in mezzo al negozio sull'asse del centro)">Centro</button><button id="plQuoteB" title="Misure da muro a muro">Quote</button><button id="plLayB" title="Pianta più grande o più piccola"></button></div></div>
    <div class="pl-hint"><span id="plHintTxt"></span><span class="pl-len" id="plLenBox" hidden>Lunghezza <input id="plLen" inputmode="decimal" autocomplete="off"> cm
      <button onclick="plLenGo()" title="Nella direzione del mouse">OK</button><button onclick="plLenGo('r')" title="Verso destra">→</button><button onclick="plLenGo('d')" title="Verso il basso">↓</button><button onclick="plLenGo('l')" title="Verso sinistra">←</button><button onclick="plLenGo('u')" title="Verso l'alto">↑</button></span></div>
    <div class="pl-link" id="plLink" hidden></div>
    <div class="plan-room" style="display:none"></div>`;
  box.querySelectorAll('.pl-tools button').forEach(b => { b.onclick = () => plTool(b.dataset.t); });
  box.querySelector('#plUndoB').onclick = plUndoGo; box.querySelector('#plRedoB').onclick = plRedoGo;
  box.querySelector('#plFitB').onclick = () => planFit();
  box.querySelector('#plOrthoB').onclick = () => { PLS.ortho = !PLS.ortho; planDraw(true); toast(PLS.ortho ? 'Orto: muri dritti, orizzontali e verticali' : 'Angoli liberi (si agganciano a 45°)'); };
  box.querySelector('#plQuoteB').onclick = () => { PLS.quote = !PLS.quote; plStatic = null; planDraw(); };
  box.querySelector('#plCenterB').onclick = () => { ui.plCenter = !plCenterOn(); saveUI(); planDraw(true); toast(plCenterOn() ? 'Ancoraggio al centro: trascinando un box vicino a un muro si ferma al centro del muro' : 'Ancoraggio al centro spento'); };
  box.querySelector('#plLayB').onclick = plLay;
  box.onpointerdown = null;                     // (la pianta rettangolare usava questo per deselezionare)
  planBind(box.querySelector('#plSvg'));
  plHintSync();
}
function plToolbarSync() {
  const box = document.getElementById('roomPlan'); if (!box) return;
  box.querySelectorAll('.pl-tools button').forEach(b => b.classList.toggle('on', b.dataset.t === PLS.tool));
  const u = box.querySelector('#plUndoB'), r = box.querySelector('#plRedoB');
  if (u) u.disabled = !plUndo.length; if (r) r.disabled = !plRedo.length;
  const o = box.querySelector('#plOrthoB'), q = box.querySelector('#plQuoteB'), l = box.querySelector('#plLayB');
  if (o) o.classList.toggle('on', PLS.ortho); if (q) q.classList.toggle('on', PLS.quote);
  plLinkSync(box);
  const ce = box.querySelector('#plCenterB'); if (ce) ce.classList.toggle('on', plCenterOn());
  if (l) l.textContent = ['Pianta grande', '3D grande', 'Metà e metà'][ui.planLay || 0];
}
function plHintSync() {
  const t = document.getElementById('plHintTxt'), lb = document.getElementById('plLenBox'); if (!t) return;
  let s = PL_HINT[PLS.tool] || '';
  if (PLS.chain) s = PLS.tool === 'part' ? 'Clicca il punto dopo, oppure scrivi la lunghezza · Esc o doppio clic per finire'
    : 'Clicca il punto dopo, oppure scrivi la lunghezza · chiudi sul primo punto · Esc o doppio clic per finire';
  if (PLS.tool === 'dist' && PLS.dm) s = 'Clicca il secondo punto (si aggancia a box, espositori e muri) · Esc per annullare';
  if (PLS.tool === 'dist' && PLS.dfrom) s = 'Tocca l\'altra cosa: un box, un espositore o un muro · Esc per annullare';
  if (PLS.tool === 'dist' && PLS.dpick) s = 'Tocca i box o gli espositori da mettere insieme · poi «Apri la disposizione» · Esc per annullare';
  if (PLS.tool === 'dist' && PLS.dgrp) s = 'Disposizione: scrivi i cm nella scheda · tocca un altro box per aggiungerlo, uno dei suoi per toglierlo · Esc per chiudere';
  if (PLS.tool === 'meas' && PLS.meas && PLS.meas.b) s = `Distanza ${plFmt(Math.hypot(PLS.meas.b.x - PLS.meas.a.x, PLS.meas.b.z - PLS.meas.a.z))} cm · clicca per misurare di nuovo`;
  t.textContent = s; if (lb) lb.hidden = !PLS.chain;
}
function plTool(t) {
  PLS.tool = t; PLS.chain = null; PLS.meas = null; PLS.led = null; PLS.dm = null; PLS.dsel = null; PLS.dfrom = null; PLS.dtmp = null; PLS.dpick = null; PLS.dgrp = null; if (t !== 'link') PLS.multi = [];
  if (window.innerWidth < 720 && t !== 'sel') toast(PL_HINT[t]);   // sul telefono la riga dei suggerimenti è nascosta
  if (t !== 'sel') { PLS.sel = null; if (roomSel) { plHintSync(); selectItem(null); return; } }
  plStatic = null; planDraw(); plHintSync(); plSideRefresh();
}
function plLay() {
  ui.planLay = ((ui.planLay || 0) + 1) % 3; saveUI();
  const v = document.getElementById('viewRoom'); v.classList.toggle('pl-big', ui.planLay === 1); v.classList.toggle('pl-3d', ui.planLay === 2);
  requestAnimationFrame(() => { applyCam(); planFit(); });
}
function planFit(silent) {
  const box = document.getElementById('roomPlan'); if (!box || !room) return;
  const bar = box.querySelector('.pl-bar'), W = box.clientWidth, H = box.clientHeight, top = (bar ? bar.offsetHeight + 6 : 40) + 26, bot = 46, pad = 36;
  // il negozio disegnato e la piantina del cliente sotto (se c'è)
  let X0 = 0, Z0 = 0, X1 = Math.max(100, room.w), Z1 = Math.max(100, room.d);
  const bg = room.plan && room.plan.bg;
  if (bg && !bg.hide && IMG[bg.ik]) { X0 = Math.min(X0, bg.x); Z0 = Math.min(Z0, bg.z); X1 = Math.max(X1, bg.x + bg.iw * bg.s); Z1 = Math.max(Z1, bg.z + bg.ih * bg.s); }
  const w = X1 - X0, d = Z1 - Z0, s = Math.max(0.02, Math.min((W - pad * 2) / w, (H - top - bot) / d));
  plV = { s, ox: (W - w * s) / 2 - X0 * s, oy: top + (H - top - bot - d * s) / 2 - Z0 * s };
  plStatic = null; if (!silent) planDraw();
}
/* disegno: dyn = solo le cose che si muovono col mouse (anteprima del muro, misura, camminatore) */
function planDraw(dyn) {
  const box = document.getElementById('roomPlan'); if (!box || !room || !room.plan) return;
  if (!box.querySelector('#plSvg')) planShell(box);
  const svg = box.querySelector('#plSvg'), W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  if (!plV) planFit(true);
  if (roomSel && PLS.sel) PLS.sel = null;
  if (!dyn || plStatic == null) {
    plStatic = plStaticSVG(W, H); PLS.dl = PLS.tool === 'dist' && window.ppDistList ? ppDistList() : null; PLS.dg = null;
    // la distanza scelta con «Distanza da…» che non è tra quelle del PDF: si vede finché la tieni scelta
    if (PLS.dl && PLS.dtmp && !PLS.dl.some(d => d.k === PLS.dtmp)) { const d = ppDistOf(ppDistCtx(), PLS.dtmp); if (d) { d.tmp = true; d.off = true; PLS.dl.push(d); } }
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = plStatic + plOverlaySVG();
  planS = plV.s;                                      // per le misure degli espositori (misure.js)
  const pr = box.querySelector('.plan-room'); if (pr) { pr.style.left = plV.ox + 'px'; pr.style.top = plV.oy + 'px'; }
  plToolbarSync();
}
const plPt = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
const plNS = 'vector-effect="non-scaling-stroke"';
/* o (per il PDF): noShots = senza le telecamere degli scatti; name(it, c, d) = un altro nome sull'espositore */
function plStaticSVG(W, H, o = {}) {
  const { s, ox, oy } = plV, P = room.plan, px = 1 / s, J = plJoints(), info = plInfo = plTopology();
  let g = '';
  // griglia: 10 cm (da vicino), 50 o 100 cm; righe più scure ogni metro
  const x0 = -ox / s, x1 = (W - ox) / s, z0 = -oy / s, z1 = (H - oy) / s;
  const step = s * 10 >= 7 ? 10 : s * 50 >= 7 ? 50 : 100;
  const lines = st => { let d = ''; for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) d += `M${x} ${z0.toFixed(0)}V${z1.toFixed(0)}`; for (let z = Math.ceil(z0 / st) * st; z <= z1; z += st) d += `M${x0.toFixed(0)} ${z}H${x1.toFixed(0)}`; return d; };
  g += `<path d="${lines(step)}" stroke="#ecebe6" stroke-width="1" ${plNS} fill="none"/>`;
  if (step < 100) g += `<path d="${lines(100)}" stroke="#dddbd4" stroke-width="1" ${plNS} fill="none"/>`;
  // pavimento
  g += info.poly ? `<path d="M${info.poly.map(plPt).join('L')}Z" fill="#efede7"/>` : `<rect x="0" y="0" width="${room.w}" height="${room.d}" fill="#f2f0eb"/>`;
  // piantina del cliente da ricalcare (foto o PDF), sotto i muri
  const bg = P.bg, bgu = bg && !bg.hide && IMG[bg.ik];
  if (bgu) g += `<image href="${bgu}" x="${bg.x}" y="${bg.z}" width="${(bg.iw * bg.s).toFixed(2)}" height="${(bg.ih * bg.s).toFixed(2)}" opacity="${bg.op != null ? bg.op : 0.6}" preserveAspectRatio="none"/>`;
  // scale (sotto i muri)
  P.stairs.forEach(st => {
    const sel = PLS.sel && PLS.sel.k === 'stair' && PLS.sel.id === st.id, n = Math.max(2, st.n | 0), run = st.l / n, col = sel ? '#c0102a' : '#55534d', ah = Math.min(st.w * 0.25, 18);
    let d = ''; for (let k = 1; k < n; k++) d += `M${-st.w / 2} ${(st.l / 2 - k * run).toFixed(1)}H${st.w / 2}`;
    g += `<g transform="translate(${st.x} ${st.z}) rotate(${-(st.rot || 0)})"><rect x="${-st.w / 2}" y="${-st.l / 2}" width="${st.w}" height="${st.l}" fill="#f8f7f3" stroke="${col}" stroke-width="${sel ? 2.5 : 1.3}" ${plNS}/>
      <path d="${d}" stroke="${col}" stroke-width="1" ${plNS}/>
      <path d="M0 ${st.l / 2 - run / 2}V${-st.l / 2 + 4}M${-ah / 2} ${-st.l / 2 + 4 + ah}L0 ${-st.l / 2 + 4}L${ah / 2} ${-st.l / 2 + 4 + ah}" stroke="${col}" stroke-width="1.8" fill="none" ${plNS}/>
      ${st.w * s > 40 ? `<text x="${st.w / 4}" y="${st.l / 2 - run * 0.3}" font-size="${Math.min(run * 0.6, 11 * px)}" fill="${col}" font-weight="800" text-anchor="middle">SALE</text>` : ''}</g>`;
  });
  // muri (pieni), porte e finestre
  P.walls.forEach(w => {
    const gg = plG(w), sel = PLS.sel && PLS.sel.k === 'wall' && PLS.sel.id === w.id;
    const col = sel ? '#c0102a' : plWH(w) < room.h - 1 ? '#86847c' : '#2c2c30';
    const pt = (a, o) => plPt([w.x1 + gg.ux * a + gg.nx * o, w.z1 + gg.uz * a + gg.nz * o]);
    plPieces(w, J).forEach(p => { if (!p.glass && !p.op && p.y0 < 0.5) g += `<polygon points="${pt(p.a, -w.t / 2)} ${pt(p.b, -w.t / 2)} ${pt(p.b, w.t / 2)} ${pt(p.a, w.t / 2)}" fill="${col}"/>`; });
    plDoorsOf(w).forEach(d => { g += plDoorSVG(w, gg, d); });
    plPicsOf(w).forEach(q => { g += plPicSVG(w, gg, q, px); });
  });
  // colonne
  P.cols.forEach(c => {
    const col = PLS.sel && PLS.sel.k === 'col' && PLS.sel.id === c.id ? '#c0102a' : '#2c2c30';
    g += c.round ? `<circle cx="${c.x}" cy="${c.z}" r="${c.w / 2}" fill="${col}"/>` : `<rect x="${c.x - c.w / 2}" y="${c.z - c.d / 2}" width="${c.w}" height="${c.d}" fill="${col}"/>`;
  });
  // espositori
  room.items.slice().sort((a, b) => elevY(a) - elevY(b)).forEach(it => {
    const m = roomModels[it.id] || (roomModels[it.id] = roomModel(it)), c = comps[it.comp], d = DISP[it.disp], sel = it.id === roomSel, up = elevY(it) > 1;
    const name = ((o.name && o.name(it, c, d)) || (c ? c.name : d ? d.name : '')).slice(0, 40), fs = Math.min(m.P * 0.5, m.L / (0.62 * Math.max(3, name.length))), tri = Math.min(8, m.L / 4);
    const body = d && d.mode === 'box' && c ? plBoxSVG(c, m, sel, name, s, it.rot || 0)
      : `<rect x="${-m.L / 2}" y="${-m.P / 2}" width="${m.L}" height="${m.P}" rx="1.5" fill="${up ? '#6c6c72' : '#2a2a2d'}"${sel ? ` stroke="#c0102a" stroke-width="3" ${plNS}` : ''}/>
      ${fs * s >= 6 ? `<text x="0" y="0" font-size="${fs.toFixed(1)}" fill="#fff" text-anchor="middle" dominant-baseline="central" font-weight="700">${esc(name)}</text>` : ''}`;
    // girevoli: tratteggiato lo spazio che serve per aprirli (carrello fuori, misura aperta delle schede del catalogo)
    const ext = d && d.mode === 'swing' && d.geo && d.geo.ext && !up ? d.geo.ext * m.P / d.geo.w - m.P : 0;
    const open = ext > 1 ? `<rect x="${-m.L / 2}" y="${m.P / 2}" width="${m.L}" height="${ext}" fill="rgba(192,16,46,.04)" stroke="#5a5852" stroke-width="1" stroke-dasharray="4 3" ${plNS}/>
      ${11 * px * 5.5 < Math.max(m.L, ext) && 11 * px * 1.6 < Math.min(m.L, ext) ? `<text transform="translate(0 ${(m.P / 2 + ext / 2).toFixed(1)})${ext > m.L * 1.3 ? ' rotate(-90)' : ''}" font-size="${(10 * px).toFixed(2)}" fill="#5a5852" text-anchor="middle" dominant-baseline="central" font-weight="700">aperto ${plFmt(d.geo.ext)}</text>` : ''}` : '';
    g += `<g transform="translate(${it.x} ${it.z}) rotate(${-(it.rot || 0)})">${open}${body}<path d="M${-tri} ${m.P / 2}L0 ${m.P / 2 + tri}L${tri} ${m.P / 2}Z" fill="#c0102a"/></g>`;
  });
  // scritte
  P.texts.forEach(t => {
    const sel = PLS.sel && PLS.sel.k === 'text' && PLS.sel.id === t.id;
    g += `<text x="${t.x}" y="${t.z}" font-size="${t.size || 30}" text-anchor="middle" dominant-baseline="central" fill="${sel ? '#c0102a' : '#77746b'}" font-weight="800" letter-spacing="1">${esc(t.s)}</text>`;
  });
  // luci: faretti (pallino giallo, e dove puntano) e strisce LED
  (P.lights || []).forEach(l => {
    const sel = PLS.sel && PLS.sel.k === 'light' && PLS.sel.id === l.id, st = sel ? '#c0102a' : '#6b5400', col = (AMB_TEMP[l.t] || AMB_TEMP.neu)[2];
    if (l.k === 'bin') g += `<path d="M${l.x1} ${l.z1}L${l.x2} ${l.z2}" stroke="${sel ? '#c0102a' : '#7d7a73'}" stroke-width="${(8 * px).toFixed(2)}" stroke-linecap="square"/><path d="M${l.x1} ${l.z1}L${l.x2} ${l.z2}" stroke="#fbfbf9" stroke-width="${(5 * px).toFixed(2)}" stroke-linecap="square"/>`;
    else if (l.k === 'led') g += `<path d="M${l.x1} ${l.z1}L${l.x2} ${l.z2}" stroke="${st}" stroke-width="${(9 * px).toFixed(2)}" stroke-linecap="round"/><path d="M${l.x1} ${l.z1}L${l.x2} ${l.z2}" stroke="${col}" stroke-width="${(5 * px).toFixed(2)}" stroke-linecap="round"/>`;
    else {
      const r = Math.max(9, 7 * px);
      if (l.tx != null) g += `<path d="M${l.x} ${l.z}L${l.tx} ${l.tz}" stroke="${st}" stroke-width="1.2" stroke-dasharray="4 3" ${plNS}/>`;
      g += `<circle cx="${l.x}" cy="${l.z}" r="${(r * 1.9).toFixed(1)}" fill="${col}" opacity=".35"/><circle cx="${l.x}" cy="${l.z}" r="${r.toFixed(1)}" fill="${col}" stroke="${st}" stroke-width="${sel ? 2.5 : 1.5}" ${plNS}/>`;
    }
  });
  // scatti per la proposta PDF: la telecamera col numero della vista, cosa inquadra fino al punto guardato
  // (scelto: il pallino da trascinare e in rosso i muri che nella foto si abbassano)
  (o.noShots ? [] : P.shots || []).forEach((v, i) => {
    if (v.o) return; if (!v.id) v.id = uid();
    const sel = PLS.sel && PLS.sel.k === 'shot' && PLS.sel.id === v.id, st = sel ? '#c0102a' : '#1f6fd1', e = plShotEnd(v), tri = plShotTri(v);
    if (sel && v.cut !== 'none') { const T = [[[v.x, v.z], ...plShotTri(v, true)]]; P.walls.forEach(w => { if (v.tx != null && plWallIn(w, T)) g += `<path d="M${w.x1} ${w.z1}L${w.x2} ${w.z2}" stroke="#c0102a" stroke-width="${w.t + 6 * px}" opacity=".45"/>`; }); }
    g += `<path d="M${v.x} ${v.z}L${plPt(tri[0])}L${plPt(tri[1])}Z" fill="${sel ? 'rgba(192,16,42,.10)' : 'rgba(31,111,209,.06)'}" stroke="${st}" stroke-width="1" stroke-dasharray="5 4" ${plNS}/>`;
    g += sel ? `<path d="M${v.x} ${v.z}L${e.x} ${e.z}" stroke="${st}" stroke-width="1" ${plNS}/><circle cx="${e.x}" cy="${e.z}" r="${(9 * px).toFixed(2)}" fill="#fff" stroke="${st}" stroke-width="2.5" ${plNS}/><circle cx="${e.x}" cy="${e.z}" r="${(3.5 * px).toFixed(2)}" fill="${st}"/>`
      : `<circle cx="${e.x}" cy="${e.z}" r="${(3 * px).toFixed(2)}" fill="${st}"/>`;
    g += `<g transform="translate(${v.x} ${v.z}) rotate(${v.yaw})"><path d="M${-5 * px} ${-7 * px}L${-9 * px} ${-14 * px}L${9 * px} ${-14 * px}L${5 * px} ${-7 * px}Z" fill="${st}"/><rect x="${-10 * px}" y="${-7 * px}" width="${20 * px}" height="${15 * px}" rx="${3 * px}" fill="${st}" stroke="#fff" stroke-width="1.5" ${plNS}/></g>
      <text x="${v.x}" y="${v.z + 0.5 * px}" font-size="${(10 * px).toFixed(2)}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-weight="800">${i + 1}</text>`;
  });
  // quote: da muro a muro, fuori dal negozio per i muri esterni
  if (PLS.quote) P.walls.forEach(w => {
    const gg = plG(w), L = plIn(w, J); if (L < 15) return;
    const n = info.nin[w.id] || [gg.nx, gg.nz], sg = (n[0] * gg.nx + n[1] * gg.nz) >= 0 ? 1 : -1, side = info.poly && info.perim.has(w.id) ? -sg : sg;
    const sa = J[w.id].a.o / 2, sb = gg.L - J[w.id].b.o / 2, o = side * (w.t / 2 + 16 * px), tk = 4 * px;
    const P2 = (a, oo) => [w.x1 + gg.ux * a + gg.nx * oo, w.z1 + gg.uz * a + gg.nz * oo], mid = P2((sa + sb) / 2, o);
    let ang = Math.atan2(gg.uz, gg.ux) * 180 / Math.PI; if (ang > 90.5) ang -= 180; if (ang < -89.5) ang += 180;
    g += `<path d="M${plPt(P2(sa, o))}L${plPt(P2(sb, o))}M${plPt(P2(sa, o - tk))}L${plPt(P2(sa, o + tk))}M${plPt(P2(sb, o - tk))}L${plPt(P2(sb, o + tk))}" stroke="#8d8a80" stroke-width="1" ${plNS}/>
      <text transform="translate(${plPt(mid)}) rotate(${ang.toFixed(2)})" font-size="${(11 * px).toFixed(2)}" text-anchor="middle" dominant-baseline="central" fill="#4d4a43" font-weight="700" stroke="#fbfbf9" stroke-width="${(4 * px).toFixed(2)}" paint-order="stroke">${plFmt(L)}</text>`;
  });
  return `<g transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s.toFixed(5)})">${g}</g>`;
}
/* box in posa nella pianta: il pavimento del colore della mattonella, le pareti del box (fondo e lati) e il nome;
   stesse misure del modello 3D in sala (boxModel, origine al centro dell'ingombro) */
function plBoxSVG(c, m, sel, name, s, rot = 0) {   // rot: come è girato, per scrivere il nome mai capovolto
  const was = LITE3D; let b, Pm; LITE3D = true;
  try { b = boxOf(c); Pm = boxDeep(c, b); } finally { LITE3D = was; }
  const t = BOX_T, wl = boxHas(c, 2), wr = boxHas(c, 3), [x0, x1] = boxWallX(c, b), cx = (x0 + x1) / 2, cz = (Pm - t) / 2;
  const X = x => (x - cx).toFixed(1), Z = z => (z - cz).toFixed(1), tint = i => { const sm = SAMPLE[c.slots[i]], tt = sm && backTint(sm); return tt ? `rgb(${tt})` : null; };
  const wc = sel ? '#c0102a' : '#4a4a50', fs = Math.min(b.P * 0.22, b.L / (0.62 * Math.max(3, name.length)));
  let h = `<rect x="${X(0)}" y="${Z(0)}" width="${b.L}" height="${b.P}" fill="${tint(1) || '#ebe7df'}"/>`;
  if (boxHas(c, 0)) h += `<rect x="${X(0)}" y="${Z(0)}" width="${b.L}" height="${Math.min(5, b.P / 12)}" fill="${tint(0) || '#bdb8ae'}"/>`;   // la posa sulla parete di fondo
  h += `<rect x="${X(x0)}" y="${(Pm - t) / -2 - t}" width="${x1 - x0}" height="${t}" fill="${wc}"/>`;
  if (wl) h += `<rect x="${X(-t)}" y="${Z(0)}" width="${t}" height="${b.P2}" fill="${wc}"/>`;
  if (wr) h += `<rect x="${X(b.L)}" y="${Z(0)}" width="${t}" height="${b.P3}" fill="${wc}"/>`;
  if (sel) h += `<rect x="${-m.L / 2}" y="${-m.P / 2}" width="${m.L}" height="${m.P}" fill="none" stroke="#c0102a" stroke-width="2" stroke-dasharray="6 4" ${plNS}/>`;
  const ra = ((-rot % 360) + 360) % 360, flip = ra >= 90 && ra < 270;
  if (fs * s >= 6) h += `<text x="${X(b.L / 2)}" y="${Z(b.P / 2)}"${flip ? ` transform="rotate(180 ${X(b.L / 2)} ${Z(b.P / 2)})"` : ''} font-size="${fs.toFixed(1)}" fill="#2c2b28" text-anchor="middle" dominant-baseline="central" font-weight="800" stroke="rgba(255,255,255,.75)" stroke-width="${(3 / s).toFixed(2)}" paint-order="stroke">${esc(name)}</text>`;
  return h;
}
function plDoorSVG(w, g, d) {
  const a = Math.max(0, d.c - d.w / 2), b = Math.min(g.L, d.c + d.w / 2), t = w.t, sel = PLS.sel && PLS.sel.k === 'door' && PLS.sel.id === d.id;
  const P = (sx, o) => [w.x1 + g.ux * sx + g.nx * o, w.z1 + g.uz * sx + g.nz * o], col = sel ? '#c0102a' : '#5a5852';
  let h = `<polygon points="${plPt(P(a, -t / 2))} ${plPt(P(b, -t / 2))} ${plPt(P(b, t / 2))} ${plPt(P(a, t / 2))}" fill="#fff" stroke="${col}" stroke-width="${sel ? 2 : 1}" ${plNS}/>`;
  if (d.kind === 'win') h += `<path d="M${plPt(P(a, -t / 6))}L${plPt(P(b, -t / 6))}M${plPt(P(a, t / 6))}L${plPt(P(b, t / 6))}" stroke="${col}" stroke-width="1.2" ${plNS} fill="none"/>`;
  else {
    const fl = d.flip || 0, hinge = fl & 1 ? b : a, other = fl & 1 ? a : b, side = fl & 2 ? -1 : 1, o = side * t / 2, r = b - a;
    let arc = `M${plPt(P(hinge, o + side * r))}`;
    for (let k = 1; k <= 14; k++) { const an = k / 14 * Math.PI / 2; arc += `L${plPt(P(hinge + (other - hinge) * Math.sin(an), o + side * r * Math.cos(an)))}`; }
    h += `<path d="M${plPt(P(hinge, o))}L${plPt(P(hinge, o + side * r))}" stroke="${col}" stroke-width="2" ${plNS}/><path d="${arc}" stroke="${col}" stroke-width="1" stroke-dasharray="4 3" fill="none" ${plNS}/>`;
  }
  return h;
}
function plOverlaySVG() {
  const { s, ox, oy } = plV, px = 1 / s; let g = '';
  const mark = (q, col) => `<rect x="${q.x - 4 * px}" y="${q.z - 4 * px}" width="${8 * px}" height="${8 * px}" fill="none" stroke="${col}" stroke-width="2" ${plNS}/>`;
  const label = (x, z, txt) => `<text x="${x}" y="${z}" font-size="${12 * px}" text-anchor="middle" dominant-baseline="central" fill="#c0102a" font-weight="800" stroke="#fff" stroke-width="${4 * px}" paint-order="stroke">${txt}</text>`;
  const qcol = q => q.kind === 'pt' ? '#16883a' : q.kind === 'seg' ? '#1f6fd1' : '#c0102a';
  const C = PLS.chain;
  if (C && PLS.cur) {
    const q = plSnap(PLS.cur, C.last, { shift: PLS.shift }), dx = q.x - C.last.x, dz = q.z - C.last.z, L = Math.hypot(dx, dz);
    if (L > 0.5) {
      const nx = -dz / L * C.t / 2, nz = dx / L * C.t / 2;
      g += `<polygon points="${plPt([C.last.x + nx, C.last.z + nz])} ${plPt([q.x + nx, q.z + nz])} ${plPt([q.x - nx, q.z - nz])} ${plPt([C.last.x - nx, C.last.z - nz])}" fill="rgba(192,16,42,.32)" stroke="#c0102a" stroke-width="1" ${plNS}/>`;
      g += label((C.last.x + q.x) / 2 - dz / L * (C.t / 2 + 14 * px), (C.last.z + q.z) / 2 + dx / L * (C.t / 2 + 14 * px), plFmt(L) + ' cm');
    }
    if (q.guide) g += `<path d="M${q.guide[0]} ${q.guide[1]}L${q.x} ${q.z}" stroke="#1f6fd1" stroke-width="1" stroke-dasharray="3 3" ${plNS}/>`;
    g += mark(q, qcol(q));
  } else if (PLS.cur && ['wall', 'part', 'col', 'stair', 'text', 'meas'].includes(PLS.tool) && !(PLS.meas && !PLS.meas.b)) {
    const q = plSnap(PLS.cur, null, {}); g += mark(q, qcol(q));
  }
  if (C) g += `<circle cx="${C.start.x}" cy="${C.start.z}" r="${5 * px}" fill="#fff" stroke="#c0102a" stroke-width="2" ${plNS}/>`;
  if (PLS.tool === 'dist') {
    const fi = PLS.dfrom && room.items.find(i => i.id === PLS.dfrom);
    if (fi) { const q = extOf(fi); g += `<rect x="${fi.x - q.hx}" y="${fi.z - q.hz}" width="${q.hx * 2}" height="${q.hz * 2}" fill="rgba(31,111,209,.12)" stroke="#1f6fd1" stroke-width="2.5" ${plNS}/>`; }
    if (PLS.dgrp || PLS.dpick) g += plDispSVG(px); else g += plDistSVG(px);
    if (PLS.dgrp || PLS.dpick) { /* niente misure nuove mentre disponi */ }
    else if (PLS.dm) {
      const a = PLS.dm, b = PLS.cur && plDistSnap(PLS.cur, a, PLS.shift);
      g += `<circle cx="${a.x}" cy="${a.z}" r="${3 * px}" fill="#1f6fd1"/>`;
      if (b) g += `<path d="M${a.x} ${a.z}L${b.x} ${b.z}" stroke="#1f6fd1" stroke-width="2" stroke-dasharray="6 4" ${plNS}/>` + mark(b, b.kind === 'pt' ? '#16883a' : '#1f6fd1')
        + label((a.x + b.x) / 2, (a.z + b.z) / 2 - 12 * px, plFmt(Math.hypot(b.x - a.x, b.z - a.z)) + ' cm');
    } else if (PLS.cur) { const q = plDistSnap(PLS.cur); if (q.kind !== 'grid') g += mark(q, q.kind === 'pt' ? '#16883a' : '#1f6fd1'); }
  }
  if (PLS.tool === 'link') {
    PLS.multi.forEach((r, i) => { g += plOutline(r, i + 1); });
    if (plAlGrp()) { const seen = new Set(PLS.multi.map(r => r.k + r.id));   // composizioni: il resto tratteggiato e il centro di tutta
      PLS.multi.forEach(r => { const o = plObj(r); if (!o || !o.grp || seen.has('g' + o.grp)) return; seen.add('g' + o.grp);
        const G = plGroupOf(r); G.forEach(q => { if (!seen.has(q.k + q.id)) g += plOutline(q); });
        const b = plUnitBox(G), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, k = 9 * px;
        g += `<path d="M${cx - k} ${cz}H${cx + k}M${cx} ${cz - k}V${cz + k}" stroke="#1f6fd1" stroke-width="2" ${plNS}/><circle cx="${cx}" cy="${cz}" r="${4 * px}" fill="none" stroke="#1f6fd1" stroke-width="1.5" ${plNS}/>`; });
    }
  }
  else {
    const r = roomSel ? { k: 'item', id: roomSel } : PLS.sel, o = r && PL_LINKABLE.includes(r.k) && plObj(r);
    if (o && o.grp) plGroupOf(r).forEach(q => { if (q.k !== r.k || q.id !== r.id) g += plOutline(q); });
  }
  // ancoraggio al centro: l'asse dal centro del muro attraverso l'espositore, e la scritta "centro" oltre
  if (PLS.drag && PLS.drag.it && (PLS.drag.kind === 'item' || PLS.drag.kind === 'group') && PLS.cmark) PLS.cmark.forEach(k => {
    const gg = plG(k.w), tk = 9 * px, it = PLS.drag.it, dx = k.dx, dz = k.dz, e = extOf(it);
    const r = (it.x - k.x1) * dx + (it.z - k.z1) * dz + Math.abs(dx) * e.hx + Math.abs(dz) * e.hz + 8 * px, q = 22 * px;
    g += `<path d="M${k.x1} ${k.z1}L${k.x1 + dx * r} ${k.z1 + dz * r}" stroke="#c0102a" stroke-width="1.5" stroke-dasharray="5 4" ${plNS}/>
      <path d="M${k.x1 - gg.ux * tk} ${k.z1 - gg.uz * tk}L${k.x1 + gg.ux * tk} ${k.z1 + gg.uz * tk}" stroke="#c0102a" stroke-width="3" ${plNS}/>`
      + label(k.x1 + dx * (r + q), k.z1 + dz * (r + q), 'centro');
  });
  if (PLS.led && PLS.cur) { const a = PLS.led, b = plLedEnd(a, PLS.cur); g += `<path d="M${a.x} ${a.z}L${b.x} ${b.z}" stroke="#e0a800" stroke-width="${(6 * px).toFixed(2)}" stroke-linecap="round" opacity=".8"/>` + label((a.x + b.x) / 2, (a.z + b.z) / 2 - 14 * px, plFmt(Math.hypot(b.x - a.x, b.z - a.z)) + ' cm'); }
  if (PLS.meas) {
    const a = PLS.meas.a, b = PLS.meas.b || (PLS.cur && (PLS.meas.bg ? PLS.cur : plSnap(PLS.cur, a, { shift: PLS.shift, noSeg: true })));
    g += `<circle cx="${a.x}" cy="${a.z}" r="${3 * px}" fill="#1f6fd1"/>`;
    if (b) g += `<path d="M${a.x} ${a.z}L${b.x} ${b.z}" stroke="#1f6fd1" stroke-width="2" stroke-dasharray="6 4" ${plNS}/><circle cx="${b.x}" cy="${b.z}" r="${3 * px}" fill="#1f6fd1"/>`
      + label((a.x + b.x) / 2, (a.z + b.z) / 2 - 12 * px, plFmt(Math.hypot(b.x - a.x, b.z - a.z)) + ' cm');
  }
  const sw = PLS.sel && PLS.sel.k === 'wall' && plW(PLS.sel.id);
  if (sw) [[sw.x1, sw.z1], [sw.x2, sw.z2]].forEach(([x, z]) => { g += `<circle cx="${x}" cy="${z}" r="${6 * px}" fill="#fff" stroke="#c0102a" stroke-width="2" ${plNS}/>`; });
  if (PLS.hoverNode && PLS.tool === 'sel') g += `<circle cx="${PLS.hoverNode.x}" cy="${PLS.hoverNode.z}" r="${7 * px}" fill="rgba(192,16,42,.15)" stroke="#c0102a" stroke-width="1.5" ${plNS}/>`;
  if (cam.walk) {
    const k = cam.walk, a = k.yaw * Math.PI / 180, L = 80 * px, cone = (d) => [k.x + Math.sin(a + d) * L, k.z - Math.cos(a + d) * L];
    g += `<path d="M${k.x} ${k.z}L${plPt(cone(-0.55))}L${plPt(cone(0.55))}Z" fill="rgba(192,16,42,.18)" stroke="#c0102a" stroke-width="1" ${plNS}/><circle cx="${k.x}" cy="${k.z}" r="${7 * px}" fill="#c0102a" stroke="#fff" stroke-width="2" ${plNS}/>`;
  }
  return `<g transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s.toFixed(5)})">${g}</g>`;
}

/* ── aggancio del puntatore: spigoli dei muri, direzione (orto o 45°) con lunghezza a 5 cm, allineamento agli
   spigoli, sopra un muro (attacco a T), griglia 5 cm ── */
function plSnap(p, from, o = {}) {
  const P = room.plan, tol = 10 / plV.s;
  let best = null;
  P.walls.forEach(w => [['a', w.x1, w.z1], ['b', w.x2, w.z2]].forEach(([e, x, z]) => {
    if (o.skip && o.skip.has(w.id + e)) return;
    const d = Math.hypot(p.x - x, p.z - z); if (d < tol && (!best || d < best.d)) best = { d, x, z, kind: 'pt' };
  }));
  if (best) return best;
  const ortho = PLS.ortho !== !!o.shift;
  let q = { x: plR5(p.x), z: plR5(p.z), kind: 'grid' };
  if (from) {
    const dx = p.x - from.x, dz = p.z - from.z;
    let a = Math.atan2(dz, dx);
    const st = ortho ? Math.PI / 2 : Math.PI / 4, as = Math.round(a / st) * st;
    if (ortho || Math.abs(as - a) < 0.09) {
      a = as;
      const ux = Math.round(Math.cos(a) * 1e6) / 1e6, uz = Math.round(Math.sin(a) * 1e6) / 1e6, Lr = plR5(Math.max(0, dx * ux + dz * uz));
      q = { x: plR1(from.x + ux * Lr), z: plR1(from.z + uz * Lr), kind: 'dir' };
      // allineato a uno spigolo che c'è già (stessa x o stessa z), come il puntamento del CAD
      if (ux === 0 || uz === 0) {
        let al = null;
        P.walls.forEach(w => [['a', w.x1, w.z1], ['b', w.x2, w.z2]].forEach(([e, x, z]) => {
          if (o.skip && o.skip.has(w.id + e)) return;
          const dd = uz === 0 ? Math.abs(x - q.x) : Math.abs(z - q.z);
          if (dd < tol && dd > 0.01 && (!al || dd < al.d)) al = { d: dd, x, z };
        }));
        if (al) { if (uz === 0) q.x = al.x; else q.z = al.z; q.guide = [al.x, al.z]; }
      }
    }
  }
  if (!o.noSeg) {
    let bs = null;
    P.walls.forEach(w => { if (o.skipW && o.skipW.has(w.id)) return; const s = plSeg(q.x, q.z, w.x1, w.z1, w.x2, w.z2); if (s.d < tol && s.t > 0.01 && s.t < 0.99 && (!bs || s.d < bs.d)) bs = { w, s }; });
    if (bs) {
      if (from && q.kind === 'dir') { const X = plIsect(from, q, bs.w); if (X && Math.hypot(X.x - q.x, X.z - q.z) < tol * 2) return { x: plR1(X.x), z: plR1(X.z), kind: 'seg', w: bs.w }; }
      return { x: plR1(bs.s.x), z: plR1(bs.s.z), kind: 'seg', w: bs.w };
    }
  }
  return q;
}
function plIsect(p, q, w) {
  const rx = q.x - p.x, rz = q.z - p.z, sx = w.x2 - w.x1, sz = w.z2 - w.z1, den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((w.x1 - p.x) * sz - (w.z1 - p.z) * sx) / den;
  return { x: p.x + rx * t, z: p.z + rz * t };
}

/* ── muri a catena ── */
function plChainClick(p) {
  const C = PLS.chain;
  if (!C) {
    const q = plSnap(p, null, {});
    // partendo sopra un muro, la prima lunghezza scritta si misura dalla faccia del muro (off = mezzo spessore)
    PLS.chain = { start: { x: q.x, z: q.z }, last: { x: q.x, z: q.z }, t: PLS.tool === 'part' ? 10 : 30, ids: [], off: q.kind === 'seg' && q.w ? q.w.t / 2 : 0 };
    planDraw(true); plHintSync(); return;
  }
  plChainTo(plSnap(p, C.last, { shift: PLS.shift }));
}
function plChainTo(q) {
  const C = PLS.chain; if (!C || plSame(q.x, q.z, C.last.x, C.last.z)) return;
  plPush();
  const w = { id: uid(), x1: C.last.x, z1: C.last.z, x2: q.x, z2: q.z, t: C.t };
  room.plan.walls.push(w); C.ids.push(w.id);
  const closed = C.ids.length >= 3 && plSame(q.x, q.z, C.start.x, C.start.z);
  C.last = { x: q.x, z: q.z };
  if (closed) {
    if (C.t >= 20) plOffsetOut(C.ids);
    PLS.chain = null; toast(C.t >= 20 ? 'Perimetro chiuso: le misure che hai disegnato sono quelle interne' : 'Pareti chiuse');
  }
  plCommit(); plHintSync();
}
function plEndChain() { PLS.chain = null; planDraw(true); plHintSync(); }
/* perimetro chiuso con il Muro: la linea disegnata diventa il filo interno, lo spessore va verso l'esterno
   (se ai suoi spigoli sono attaccati altri muri resta centrato, per non staccarli) */
function plOffsetOut(ids) {
  const W = ids.map(plW).filter(Boolean), n = W.length; if (n < 3) return;
  const V = W.map(w => [w.x1, w.z1]), o = W[0].t / 2;
  if (room.plan.walls.some(x => !ids.includes(x.id) && V.some(v => plSeg(v[0], v[1], x.x1, x.z1, x.x2, x.z2).d < 0.6))) return;
  const N = W.map(w => { const g = plG(w), out = !plPip((w.x1 + w.x2) / 2 + g.nx, (w.z1 + w.z2) / 2 + g.nz, V); return { nx: out ? g.nx : -g.nx, nz: out ? g.nz : -g.nz, g }; });
  const NV = V.map((v, i) => {
    const A = N[(i + n - 1) % n], B = N[i];               // muro che arriva e muro che parte da questo spigolo
    const p1 = [v[0] + A.nx * o, v[1] + A.nz * o], p2 = [v[0] + B.nx * o, v[1] + B.nz * o];
    const den = A.g.ux * B.g.uz - A.g.uz * B.g.ux;
    if (Math.abs(den) < 1e-3) return p2;
    const t = ((p2[0] - p1[0]) * B.g.uz - (p2[1] - p1[1]) * B.g.ux) / den;
    return [p1[0] + A.g.ux * t, p1[1] + A.g.uz * t];
  });
  W.forEach((w, i) => { const a = NV[i], b = NV[(i + 1) % n]; w.x1 = plR1(a[0]); w.z1 = plR1(a[1]); w.x2 = plR1(b[0]); w.z2 = plR1(b[1]); });
}
function plLenGo(dir) {
  const C = PLS.chain, inp = document.getElementById('plLen'); if (!C || !inp) return;
  let L = parseFloat(String(inp.value).replace(',', '.'));
  if (!(L > 0)) { toast('Scrivi la lunghezza in cm'); inp.focus(); return; }
  let ux, uz;
  if (dir) [ux, uz] = { r: [1, 0], d: [0, 1], l: [-1, 0], u: [0, -1] }[dir];
  else {
    const q = PLS.cur ? plSnap(PLS.cur, C.last, { shift: PLS.shift, noSeg: true }) : null;
    let dx = q ? q.x - C.last.x : 0, dz = q ? q.z - C.last.z : 0;
    if (Math.hypot(dx, dz) < 1) { const lw = plW(C.ids[C.ids.length - 1]); if (lw) { dx = lw.x2 - lw.x1; dz = lw.z2 - lw.z1; } else { dx = 1; dz = 0; } }
    const LL = Math.hypot(dx, dz); ux = dx / LL; uz = dz / LL;
  }
  if (!C.ids.length) L += C.off || 0;
  inp.value = '';
  plChainTo({ x: plR1(C.last.x + ux * L), z: plR1(C.last.z + uz * L), kind: 'len' });
  setTimeout(() => { const i2 = document.getElementById('plLen'); if (i2 && PLS.chain) i2.focus(); }, 0);
}

/* ── altri elementi ── */
function plAddCol(p) {
  const q = plSnap(p, null, { noSeg: true }); plPush();
  const c = { id: uid(), x: q.x, z: q.z, w: 40, d: 40, round: false }; room.plan.cols.push(c);
  PLS.sel = { k: 'col', id: c.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
}
function plAddStair(p) {
  const q = plSnap(p, null, { noSeg: true }), H = room.h, n = Math.max(3, Math.round(H / 17.5)); plPush();
  const s = { id: uid(), x: q.x, z: q.z, w: 100, l: n * 28, n, h: H, rot: 0 }; room.plan.stairs.push(s);
  PLS.sel = { k: 'stair', id: s.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
}
function plNearWall(p, tolPx) {
  const tol = tolPx / plV.s; let best = null;
  room.plan.walls.forEach(w => { const s = plSeg(p.x, p.z, w.x1, w.z1, w.x2, w.z2), d = s.d - w.t / 2; if (d < tol && (!best || d < best.d)) best = { w, s, d }; });
  return best;
}
function plAddDoor(p, kind, wall) {
  const best = wall ? { w: wall, s: { t: 0.5 } } : plNearWall(p, 14);
  if (!best) { toast('Clicca sopra un muro'); return; }
  const g = plG(best.w), dw = kind === 'win' ? 150 : 90;
  if (g.L < dw + 10) { toast('Il muro è troppo corto'); return; }
  plPush();
  const d = { id: uid(), wall: best.w.id, c: Math.max(dw / 2, Math.min(g.L - dw / 2, plR5(best.s.t * g.L))), w: dw, h: kind === 'win' ? 150 : 210, kind, sill: kind === 'win' ? 90 : 0, flip: 0 };
  room.plan.doors.push(d); PLS.sel = { k: 'door', id: d.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
}
async function plAddText(p) {
  const q = plSnap(p, null, { noSeg: true }), s = await askText('Scritta da mettere nella pianta (es. Magazzino, Ufficio, Bagno, Cassa)', '');
  if (!s || !s.trim()) return;
  plPush(); const t = { id: uid(), x: q.x, z: q.z, s: s.trim().slice(0, 40), size: 30 }; room.plan.texts.push(t);
  PLS.sel = { k: 'text', id: t.id }; PLS.tool = 'sel'; plCommit(); plHintSync();
}
function plDelete() {
  const s = PLS.sel; if (!s || !plEl(s.k, s.id)) return;
  plPush(); const P = room.plan;
  const pics0 = P.pics || [];
  if (s.k === 'wall') { P.walls = P.walls.filter(w => w.id !== s.id); P.doors = P.doors.filter(d => d.wall !== s.id); P.pics = pics0.filter(q => q.wall !== s.id); }
  else P[PL_KEY[s.k]] = P[PL_KEY[s.k]].filter(x => x.id !== s.id && !(s.k === 'light' && x.bin === s.id));   // col binario se ne vanno i suoi faretti
  PLS.sel = null; plCommit(); plPicsForget(pics0);
  if (s.k === 'shot' && window.plPropRefresh) plPropRefresh();
}
function plDup() {
  const s = PLS.sel, el = s && plEl(s.k, s.id); if (!el || !['col', 'stair', 'text', 'light', 'pic'].includes(s.k)) return;
  if (s.k === 'pic') {
    const w = plW(el.wall), L = w ? plG(w).L : 0, r = el.c + el.w + 10, l = el.c - el.w - 10;
    const c = r + el.w / 2 <= L ? r : l - el.w / 2 >= 0 ? l : null; if (c == null) { toast('Sul muro non c\'è posto per un altro uguale'); return; }
    plPush(); const q = Object.assign({}, el, { id: uid(), c }); room.plan.pics.push(q); PLS.sel = { k: 'pic', id: q.id }; plCommit(); return;
  }
  plPush();
  const x = s.k === 'light' ? Object.assign({}, el, plLine(el) ? { id: uid(), z1: el.z1 + 80, z2: el.z2 + 80 } : { id: uid(), x: el.x + 100, tx: el.tx != null ? el.tx + 100 : undefined, bin: undefined })
    : Object.assign({}, el, { id: uid(), x: el.x + (s.k === 'stair' ? el.w : el.w || 60) + 40 });
  delete x.grp; plList(s.k).push(x);
  PLS.sel = { k: s.k, id: x.id }; plCommit();
}
function plSplit() {
  const w = PLS.sel && PLS.sel.k === 'wall' && plW(PLS.sel.id); if (!w) return;
  plPush();
  const mx = plR1((w.x1 + w.x2) / 2), mz = plR1((w.z1 + w.z2) / 2), L1 = Math.hypot(mx - w.x1, mz - w.z1);
  const w2 = Object.assign({}, w, { id: uid(), x1: mx, z1: mz }); w.x2 = mx; w.z2 = mz;
  room.plan.walls.push(w2);
  [...room.plan.doors, ...(room.plan.pics || [])].forEach(d => { if (d.wall === w.id && d.c > L1) { d.wall = w2.id; d.c -= L1; } });
  plCommit(); toast('Muro diviso in due: trascina lo spigolo nel mezzo per piegarlo');
}
/* lunghezza nuova: si sposta l'estremo finale; i muri attaccati di traverso si spostano interi (la stanza si allunga) */
function plWallLen(w, Lnew) {
  const g = plG(w), d = Lnew - g.L; if (Math.abs(d) < 0.05) return;
  const mx = g.ux * d, mz = g.uz * d, nodes = [[w.x2, w.z2]];
  plEndsAt(w.x2, w.z2).forEach(({ o, e }) => { if (o === w) return; const go = plG(o); if (Math.abs(g.ux * go.uz - g.uz * go.ux) > 0.05) nodes.push(e === 'a' ? [o.x2, o.z2] : [o.x1, o.z1]); });
  const ends = nodes.flatMap(([x, z]) => plEndsAt(x, z)), seen = new Set();
  ends.forEach(({ o, e }) => { const k = o.id + e; if (seen.has(k)) return; seen.add(k); if (e === 'a') { o.x1 = plR1(o.x1 + mx); o.z1 = plR1(o.z1 + mz); } else { o.x2 = plR1(o.x2 + mx); o.z2 = plR1(o.z2 + mz); } });
}
/* spessore nuovo: i muri esterni crescono verso fuori (le misure interne restano), gli altri restano centrati */
function plWallT(w, t) {
  const info = plTopology(), dt = t - w.t;
  if (info.poly && info.perim.has(w.id) && Math.abs(dt) > 0.05) {
    const n = info.nin[w.id], mx = -n[0] * dt / 2, mz = -n[1] * dt / 2, seen = new Set();
    [...plEndsAt(w.x1, w.z1), ...plEndsAt(w.x2, w.z2)].forEach(({ o, e }) => { const k = o.id + e; if (seen.has(k)) return; seen.add(k); if (e === 'a') { o.x1 = plR1(o.x1 + mx); o.z1 = plR1(o.z1 + mz); } else { o.x2 = plR1(o.x2 + mx); o.z2 = plR1(o.z2 + mz); } });
  }
  w.t = t;
}
function plSet(f, v) {
  const s = PLS.sel, el = s && plEl(s.k, s.id); if (!el) return;
  const n = parseFloat(String(v).replace(',', '.')), num = Number.isFinite(n);
  plPush();
  if (s.k === 'wall') {
    const J = plJoints()[el.id], abs = plDoorAbs();
    if (f === 'len' && num && n > 5) plWallLen(el, n + (J.a.o + J.b.o) / 2);
    if (f === 't' && num && n >= 2) plWallT(el, Math.min(200, n));
    plDoorFix(abs.filter(o => o.d.wall !== el.id || f !== 'len'));
    if (f === 'h') { if (num && n > 5 && Math.abs(n - room.h) > 0.5) el.h = Math.min(1000, n); else delete el.h; }
    if (f === 'col') { if (AMB_WALLS[v]) el.col = v; else delete el.col; }
    (room.plan.pics || []).forEach(plPicFit);   // i quadri restano dentro ai muri
  } else if (s.k === 'door') {
    const w = plW(el.wall), g = plG(w), J = plJoints()[w.id];
    if (f === 'kind') { el.kind = v; if (v === 'win') { el.sill = el.sill || 90; el.h = Math.min(el.h, 150); } else { el.sill = 0; el.h = Math.max(el.h, 210); } }
    if (f === 'w' && num && n >= 20) el.w = Math.min(g.L, n);
    if (f === 'h' && num && n >= 20) el.h = n;
    if (f === 'sill' && num && n >= 0) el.sill = n;
    if (f === 'da' && num) el.c = n + J.a.o / 2 + el.w / 2;
    if (f === 'db' && num) el.c = g.L - J.b.o / 2 - n - el.w / 2;
    if (f === 'flip') el.flip = ((el.flip || 0) + 1) % 4;
    el.c = plR1(Math.max(el.w / 2, Math.min(g.L - el.w / 2, el.c)));
  } else if (s.k === 'pic') {
    const w = plW(el.wall), g = plG(w), J = plJoints()[w.id], lock = plIsLogo(el) || !el.free, ar = el.ar || el.h / el.w;
    if (f === 'w' && num && n >= 5) { el.w = Math.min(g.L, n); if (lock) el.h = plR1(el.w * ar); }
    if (f === 'h' && num && n >= 5) { el.h = n; if (lock) el.w = plR1(Math.min(g.L, n / ar)); if (lock) el.h = plR1(el.w * ar); }
    if (f === 'y' && num && n >= 0) el.y = n;
    if (f === 'yc' && num) el.y = plR1(Math.max(0, n - el.h / 2));
    if (f === 'da' && num) el.c = n + J.a.o / 2 + el.w / 2;
    if (f === 'db' && num) el.c = g.L - J.b.o / 2 - n - el.w / 2;
    if (f === 'mid') el.c = (J.a.o / 2 + g.L - J.b.o / 2) / 2;
    if (f === 'side') el.side = el.side < 0 ? 1 : -1;
    if (f === 'fr') el.fr = v;
    if (f === 'free') { el.free = !el.free; if (!el.free && el.ar) el.h = plR1(el.w * el.ar); }
    plPicFit(el);
  } else if (s.k === 'col') {
    if (f === 'round') el.round = v === true || v === 'true';
    if ((f === 'w' || f === 'd') && num && n >= 5) el[f] = n;
    if (f === 'h') { if (num && n > 5 && Math.abs(n - room.h) > 0.5) el.h = n; else delete el.h; }
    if ((f === 'x' || f === 'z') && num) el[f] = n;
  } else if (s.k === 'stair') {
    if ((f === 'w' || f === 'l' || f === 'h') && num && n >= 20) el[f] = n;
    if (f === 'n' && num && n >= 2) el.n = Math.min(60, Math.round(n));
    if (f === 'rot' && num) el.rot = ((Math.round(n) % 360) + 360) % 360;
    if (f === 'rot+') el.rot = (((el.rot || 0) + +v) % 360 + 360) % 360;
  } else if (s.k === 'text') {
    if (f === 's' && String(v).trim()) el.s = String(v).trim().slice(0, 40);
    if (f === 'size' && num && n >= 5) el.size = n;
  } else if (s.k === 'shot') {
    if (f === 'f' && num && n > 0.3) el.f = n;
    if (f === 'cut') el.cut = v;
    if (f === 'y' && num && n >= 20) el.y = Math.min(2000, n);
    plShotAim(el);
  } else if (s.k === 'light') {
    if (f === 't' || f === 'a') el[f] = v;
    if (f === 'p') el.p = +v;
    if (f === 'h') { if (num && n >= 50) el.h = Math.min(room.h, n); else delete el.h; }
    if (f === 'len' && num && n >= 20) { const L = Math.hypot(el.x2 - el.x1, el.z2 - el.z1) || 1; el.x2 = plR1(el.x1 + (el.x2 - el.x1) / L * n); el.z2 = plR1(el.z1 + (el.z2 - el.z1) / L * n); }
    if (el.k === 'bin' && (f === 'h' || f === 'len')) plBinLay(el);
    if (f === 'aim') {
      if (v === 'down') { delete el.tx; delete el.tz; delete el.ty; }
      else if (!plSpotAim(el)) toast('Nessun box o espositore vicino');
    }
  }
  plCommit();
}
/* pannello a sinistra: misure dell'elemento scelto, o come si disegna */
function plSideRefresh() {
  plBgRefresh();
  const box = document.getElementById('planSelBox'); if (!box) return;
  const rb = document.getElementById('roomSelBox'); if (rb) rb.hidden = !roomSel || PLS.tool === 'link';
  if (PLS.tool === 'link') {
    box.hidden = false;
    box.innerHTML = `<h4>Collega e allinea</h4><div class="plhelp">
      <p>Tocca nella pianta gli elementi uno dopo l'altro: box, espositori, muri, pareti, colonne, scale, scritte, luci. Si vedono col contorno blu e il numero.</p>
      <p><b>Collega</b>: da quel momento trascinandone uno si spostano tutti insieme (i muri attaccati si allungano). <b>Scollega</b> li separa.</p>
      <p><b>Centro su centro</b>, <b>Allinea ↔ / ↕</b>: gli altri si mettono rispetto al n. 1, che resta fermo (sul muro: centrati sul muro).
        <b>In mezzo tra 1 e 2</b>: il 3 va alla stessa distanza dai due.</p>
      <p>Se tocchi un pezzo di una <b>composizione collegata</b>, conta il centro di tutta la composizione (gli altri pezzi tratteggiati, il centro con la crocetta). Per centrare solo quel pezzo scegli «Solo il pezzo toccato».</p>
      <p>I comandi sono in basso nella pianta. Esc o Fatto per finire.</p></div>`;
    return;
  }
  if (PLS.tool === 'dist') {   // la disposizione sul computer sta qui a sinistra (sopra la pianta coprirebbe i box), sul telefono sotto la pianta
    box.hidden = false; box.innerHTML = (PLS.dgrp || PLS.dpick) && !plPhone() ? `<div class="pl-dcard pl-dside">${plDispSide()}</div>` : plDistSide(true); plDistCard(); return;
  }
  plDistCard();
  const s = PLS.sel, el = s && plEl(s.k, s.id);
  if (!el) {
    box.hidden = !!roomSel;
    box.innerHTML = `<h4>Come si disegna</h4><div class="plhelp">
      <p><b>Muro</b> e <b>Parete</b>: clicca i punti uno dopo l'altro. Per una misura esatta scrivi i cm e premi Invio (o una freccia).
        Chiudendo sul primo punto, la linea disegnata è il filo interno: lo spessore del muro va verso l'esterno.</p>
      <p><b>Seleziona</b>: clicca un muro, una porta, una colonna… per cambiarne le misure qui. Trascina per spostare, trascina gli spigoli per allungare.</p>
      <p><b>Porta</b> e <b>Finestra</b>: clicca sopra un muro. Le quote sono le misure da muro a muro.</p>
      <p>Ctrl+Z annulla · Canc elimina · Esc finisce · Maiusc: muri dritti o angoli liberi.<br>Nel 3D premi <b>Tour</b> per presentarlo al cliente (i muri si alzano, poi entri nei box e davanti agli espositori) o <b>Cammina</b> per girarci dentro.</p>
      <p style="color:var(--dark)">Ingombro esterno ${plFmt(room.w / 100)} × ${plFmt(room.d / 100)} m</p></div>`;
    return;
  }
  box.hidden = false;
  const inp = (lab, f, val, unit = 'cm', step = 1) => `<div class="row">${lab} <input type="number" step="${step}" value="${plR1(val)}" onchange="plSet('${f}', this.value)"> ${unit}</div>`;
  const tail = (dup) => plLinkRow(s) + `<div class="btns">${dup ? `<button class="btn" onclick="plDup()"><svg class="ic"><use href="#i-copy"/></svg> Duplica</button>` : ''}<button class="btn" onclick="plDelete()"><svg class="ic"><use href="#i-trash"/></svg> Elimina</button></div>`;
  let h = '';
  if (s.k === 'wall') {
    const J = plJoints(), g = plG(el), ds = plDoorsOf(el).length;
    h = `<h4>${el.t >= 20 ? 'Muro' : 'Parete'} selezionato</h4>
      ${inp('Lunghezza da muro a muro', 'len', plIn(el, J))}
      ${inp('Spessore', 't', el.t)}
      <div class="btns">${[8, 10, 12, 15, 20, 30, 40].map(t => `<button class="btn ${el.t === t ? 'dark' : ''}" onclick="plSet('t', ${t})">${t}</button>`).join('')}</div>
      ${inp('Altezza', 'h', plWH(el))}
      <div class="s">Asse ${plFmt(g.L)} cm · ${plFmt(((Math.atan2(-g.uz, g.ux) * 180 / Math.PI) + 360) % 360)}°${ds ? ` · ${ds} tra porte e finestre` : ''}. Più basso dei muri = muretto (grigio chiaro nella pianta).</div>
      <div class="s" style="margin-top:8px">Colore ${el.t >= 20 ? 'del muro' : 'della parete'}</div>
      <div class="btns"><button class="btn ${!el.col ? 'dark' : ''}" onclick="plSet('col', '')" title="Il colore scelto per tutte le pareti nell'ambiente">Come gli altri</button>${Object.keys(AMB_WALLS).map(k => `<button class="btn ${el.col === k ? 'dark' : ''}" onclick="plSet('col', '${k}')"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${AMB_WALLS[k][1]};border:1px solid rgba(0,0,0,.25);vertical-align:-1px;margin-right:4px"></span>${{ bia: 'Bianco', cal: 'Caldo', scu: 'Scuro' }[k] || AMB_WALLS[k][0]}</button>`).join('')}</div>
      <div class="btns"><button class="btn" onclick="plWallDoor('door')">+ Porta</button><button class="btn" onclick="plWallDoor('win')">+ Finestra</button>
        <button class="btn" onclick="plWallPic('logo')" title="Il logo sulla faccia del muro dentro al negozio">+ Logo</button>
        <button class="btn" onclick="plSplit()" title="Due muri con uno spigolo nel mezzo: trascinandolo il muro si piega">Dividi in due</button></div>
      ${plPicsOf(el).length ? `<div class="s">Sul muro</div><div class="btns">${plPicsOf(el).sort((a, b) => a.c - b.c).map(q => `<button class="btn" onclick="plPick('pic', '${q.id}')">${plIsLogo(q) ? 'Logo' + (q.logo ? ' ' + esc(PL_LOGOS[q.logo][0]) : '') : 'Quadro ' + plFmt(q.w) + '×' + plFmt(q.h)}</button>`).join('')}</div>` : ''}${tail(false)}`;
  } else if (s.k === 'door') {
    const w = plW(el.wall), g = plG(w), J = plJoints()[w.id], win = el.kind === 'win';
    h = `<h4>${win ? 'Finestra / vetrina' : 'Porta'} selezionata</h4>
      <div class="btns"><button class="btn ${!win ? 'dark' : ''}" onclick="plSet('kind', 'door')">Porta</button><button class="btn ${win ? 'dark' : ''}" onclick="plSet('kind', 'win')">Finestra</button></div>
      ${inp('Larghezza', 'w', el.w)}${inp('Altezza', 'h', el.h)}${win ? inp('Da terra', 'sill', el.sill || 0) : ''}
      ${inp('Distanza da un lato', 'da', el.c - el.w / 2 - J.a.o / 2)}${inp('dall\'altro lato', 'db', g.L - J.b.o / 2 - el.c - el.w / 2)}
      ${win ? '<div class="s">Da terra 0 = vetrina fino al pavimento.</div>' : `<div class="btns"><button class="btn" onclick="plSet('flip')">Gira l'apertura</button></div>`}${tail(false)}`;
  } else if (s.k === 'pic') {
    const w = plW(el.wall), g = plG(w), J = plJoints()[w.id], logo = plIsLogo(el), u = plPicUrl(el), seg = (f, opts, cur) => `<div class="btns">${opts.map(([v, l]) => `<button class="btn ${cur === v ? 'dark' : ''}" onclick="plSet('${f}', '${v}')">${l}</button>`).join('')}</div>`;
    h = `<h4>${logo ? 'Logo' : 'Quadro'} sul muro</h4>
      ${u ? `<div style="height:74px;margin:2px 0 8px;border-radius:8px;border:1px solid var(--border);background:${logo ? '#efede8' : '#fff'} url('${u}') center / contain no-repeat"></div>` : `<div class="s">La foto non c'è su questo dispositivo: caricala di nuovo.</div>`}
      ${logo ? `<div class="btns">${Object.entries(PL_LOGOS).map(([k, o]) => `<button class="btn ${el.logo === k ? 'dark' : ''}" onclick="plPicLogo('${k}')">${o[0]}</button>`).join('')}<button class="btn ${el.png ? 'dark' : ''}" onclick="plPicLogo('own')" title="Un PNG col fondo trasparente: sul muro resta solo la scritta">Carica il tuo</button></div>`
        : `<div class="btns"><button class="btn" onclick="plPicPhoto()"><svg class="ic"><use href="#i-upload"/></svg> Cambia foto</button></div>
        <div class="s">Cornice</div>${seg('fr', [['', 'Nessuna'], ['k', 'Nera'], ['w', 'Bianca']], el.fr || '')}`}
      ${inp('Larghezza', 'w', el.w)}${inp('Altezza', 'h', el.h)}
      ${logo ? '' : `<div class="btns"><button class="btn ${!el.free ? 'dark' : ''}" onclick="${el.free ? `plSet('free')` : ''}">Proporzioni della foto</button><button class="btn ${el.free ? 'dark' : ''}" onclick="${el.free ? '' : `plSet('free')`}" title="Misure libere: la foto si taglia per riempire il quadro">Libere</button></div>`}
      ${inp('Da terra (sotto)', 'y', el.y)}${inp('Centro da terra', 'yc', el.y + el.h / 2)}
      ${inp('Distanza da un lato', 'da', el.c - el.w / 2 - J.a.o / 2)}${inp('dall\'altro lato', 'db', g.L - J.b.o / 2 - el.c - el.w / 2)}
      <div class="btns"><button class="btn" onclick="plSet('mid')">Al centro del muro</button><button class="btn" onclick="plSet('side')" title="Sull'altra faccia del muro">Gira dall'altra parte</button></div>
      <div class="s">Trascinalo nella pianta per spostarlo sul muro; vicino a un altro muro ci passa. Si vede nel 3D, nel tour e nelle foto della proposta PDF.</div>${tail(true)}`;
  } else if (s.k === 'col') {
    h = `<h4>Colonna selezionata</h4>
      <div class="btns"><button class="btn ${!el.round ? 'dark' : ''}" onclick="plSet('round', false)">Quadrata</button><button class="btn ${el.round ? 'dark' : ''}" onclick="plSet('round', true)">Tonda</button></div>
      ${inp(el.round ? 'Diametro' : 'Larghezza', 'w', el.w)}${el.round ? '' : inp('Profondità', 'd', el.d)}${inp('Altezza', 'h', el.h || room.h)}
      ${inp('X', 'x', el.x)}${inp('Y', 'z', el.z)}${tail(true)}`;
  } else if (s.k === 'stair') {
    const n = Math.max(2, el.n | 0);
    h = `<h4>Scala selezionata</h4>
      ${inp('Larghezza', 'w', el.w)}${inp('Lunghezza', 'l', el.l)}${inp('Gradini', 'n', n, '')}${inp('Altezza da salire', 'h', el.h || room.h)}
      <div class="s">Alzata ${plFmt((el.h || room.h) / n)} cm · pedata ${plFmt(el.l / n)} cm. La freccia indica dove sale.</div>
      <div class="btns"><button class="btn" onclick="plSet('rot+', -90)">⟲ 90°</button><button class="btn" onclick="plSet('rot+', 90)">⟳ 90°</button><button class="btn" onclick="plSet('rot+', 180)">Gira 180°</button></div>
      ${inp('Rotazione', 'rot', el.rot || 0, '°', 5)}${tail(true)}`;
  } else if (s.k === 'light' && el.k === 'bin') {
    const n = plBinSpots(el).length;
    h = `<h4>Binario selezionato</h4>
      ${inp('Lunghezza', 'len', Math.hypot(el.x2 - el.x1, el.z2 - el.z1))}${inp('Altezza da terra', 'h', el.h || room.h)}
      <div class="s">Faretti sul binario: <b>${n}</b> (messi a distanza uguale; cliccane uno per la luce, la potenza e dove punta)</div>
      <div class="btns"><button class="btn" onclick="plBinSpot('${el.id}', -1)" ${n ? '' : 'disabled'}>− Faretto</button><button class="btn dark" onclick="plBinSpot('${el.id}', 1)">+ Faretto</button>
        <button class="btn" onclick="plBinAim('${el.id}')" ${n ? '' : 'disabled'} title="Ogni faretto sul box o espositore più vicino">Punta sui box</button></div>
      <div class="s">Si vede col 3D realistico. Eliminando il binario si tolgono anche i suoi faretti.</div>${tail(true)}`;
  } else if (s.k === 'light') {
    const led = el.k === 'led', seg = (f, opts, cur) => `<div class="btns">${opts.map(([v, l]) => `<button class="btn ${cur === v ? 'dark' : ''}" onclick="plSet('${f}', '${v}')">${l}</button>`).join('')}</div>`;
    h = `<h4>${led ? 'Striscia LED' : 'Faretto'} selezionat${led ? 'a' : 'o'}</h4>
      <div class="s">Colore della luce</div>${seg('t', Object.entries(AMB_TEMP).map(([v, o]) => [v, o[0]]), el.t || 'neu')}
      <div class="s">Potenza</div>${seg('p', AMB_POW.map((l, i) => [String(i), l]), String(el.p != null ? el.p : 1))}
      ${led ? inp('Lunghezza', 'len', Math.hypot(el.x2 - el.x1, el.z2 - el.z1)) : `<div class="s">Fascio</div>${seg('a', [['str', 'Stretto'], ['lar', 'Largo']], el.a || 'lar')}
        <div class="s">Puntato</div><div class="btns"><button class="btn ${el.tx == null ? 'dark' : ''}" onclick="plSet('aim', 'down')">In giù</button><button class="btn ${el.tx != null ? 'dark' : ''}" onclick="plSet('aim', 'item')">Sul box o espositore più vicino</button></div>`}
      ${inp('Altezza da terra', 'h', el.h || room.h)}
      ${el.bin ? '<div class="s">Sta su un binario: trascinandolo scorre lungo il binario.</div>' : ''}<div class="s">Si vede col 3D realistico (Luce e pavimento del 3D).</div>${tail(true)}`;
  } else if (s.k === 'shot') {
    const n = room.plan.shots.indexOf(el) + 1, seg = (f, opts, cur) => `<div class="btns">${opts.map(([v, l]) => `<button class="btn ${cur === v ? 'dark' : ''}" onclick="plSet('${f}', '${v}')">${l}</button>`).join('')}</div>`;
    const fk = el.f >= 0.8 ? '0.85' : el.f >= 0.66 ? '0.72' : '0.6', low = el.cut !== 'none';
    h = `<h4>Vista ${n} della proposta PDF</h4>
      <div class="s">Trascina la telecamera per spostarla${el.tx != null ? ' e il pallino rosso per dire dove guarda' : ''}. Non serve il 3D: la foto la fa il PDF, col 3D bello.</div>
      <div class="s">Obiettivo</div>${seg('f', [['0.85', 'Normale'], ['0.72', 'Largo'], ['0.6', 'Grandangolo']], fk)}
      <div class="s">Muri davanti alla telecamera</div>${seg('cut', [['see', 'Abbassati'], ['none', 'Come sono']], low ? 'see' : 'none')}
      ${inp('Altezza della telecamera', 'y', el.y || 170)}
      <div class="s">${low && el.tx != null ? 'In rosso i muri che nella foto si abbassano. ' : ''}160–170 cm = altezza degli occhi; più in alto per vedere dall'alto.</div>
      <div class="btns"><button class="btn dark" onclick="plCamView(${n - 1})"><svg class="ic"><use href="#i-monitor"/></svg> Visualizza cam</button><button class="btn" onclick="plDelete()"><svg class="ic"><use href="#i-trash"/></svg> Elimina</button></div>`;
  } else if (s.k === 'text') {
    h = `<h4>Scritta selezionata</h4>
      <div class="row"><input type="text" value="${esc(el.s)}" onchange="plSet('s', this.value)"></div>${inp('Grandezza', 'size', el.size || 30)}${tail(true)}`;
  }
  box.innerHTML = h;
}
/* ── Distanze del PDF (strumento «Distanze»): le misure della pagina «Pianta con le distanze» (ppDistList in propnegozio.js).
   Clic su una misura = la scegli (pannello: nel PDF sì/no, da dove parte sul box); clic altrove = due punti per una misura tua ── */
function plDistSVG(px) {
  let g = ''; const placed = [];
  const lab = (x, z, t, col) => `<text x="${x}" y="${z}" font-size="${11 * px}" text-anchor="middle" dominant-baseline="central" fill="${col}" font-weight="800" stroke="#fff" stroke-width="${4 * px}" paint-order="stroke">${t}</text>`;
  (PLS.dl || []).forEach(d => {
    const sel = d.k === PLS.dsel, col = sel ? '#1f6fd1' : d.off ? '#9d9d9d' : '#c0102a', L = Math.hypot(d.b.x - d.a.x, d.b.z - d.a.z) || 1;
    const nx = -(d.b.z - d.a.z) / L * 5 * px, nz = (d.b.x - d.a.x) / L * 5 * px, H = Math.abs(d.b.x - d.a.x) >= Math.abs(d.b.z - d.a.z);
    g += `<path d="M${d.a.x} ${d.a.z}L${d.b.x} ${d.b.z}M${d.a.x - nx} ${d.a.z - nz}L${d.a.x + nx} ${d.a.z + nz}M${d.b.x - nx} ${d.b.z - nz}L${d.b.x + nx} ${d.b.z + nz}" stroke="${col}" stroke-width="${sel ? 3 : 1.6}"${d.off ? ' stroke-dasharray="5 4"' : ''} fill="none" ${plNS}/>`;
    (d.ext || []).forEach(([p, q]) => { g += `<path d="M${p.x} ${p.z}L${q.x} ${q.z}" stroke="${col}" stroke-width="1" stroke-dasharray="3 3" fill="none" ${plNS}/>`; });
    // la scritta lungo la linea dove non ne copre un'altra
    const t = plFmt(d.v), w = (t.length * 7 + 6) * px, h = 14 * px, oz = H ? 8 * px : 0;
    let at = null;
    for (const f of [0.5, 0.35, 0.65, 0.22, 0.78]) {
      const x = d.a.x + (d.b.x - d.a.x) * f, z = d.a.z + (d.b.z - d.a.z) * f - oz, r = [x - w / 2, z - h / 2, x + w / 2, z + h / 2];
      if (!at) at = { x, z, r };
      if (!placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { at = { x, z, r }; break; }
    }
    placed.push(at.r); g += lab(at.x, at.z, t, col);
  });
  return g;
}
// spigoli e bordi a cui si aggancia una misura: espositori (fuori tutto e, sui box, pavimento / pareti / fondo) e facce dei muri
function plDistGeo() {
  const pts = [], segs = [];
  room.items.filter(it => !isUpper(it)).forEach(it => {
    const q = extOf(it), x0 = it.x - q.hx, x1 = it.x + q.hx, z0 = it.z - q.hz, z1 = it.z + q.hz;
    pts.push([x0, z0], [x1, z0], [x0, z1], [x1, z1]);
    segs.push({ v: 'x', c: x0, lo: z0, hi: z1 }, { v: 'x', c: x1, lo: z0, hi: z1 }, { v: 'z', c: z0, lo: x0, hi: x1 }, { v: 'z', c: z1, lo: x0, hi: x1 });
    const bf = window.ppBoxFaces && ppBoxFaces(it);
    if (bf) Object.values(bf.f).forEach(c => { if (bf.dx) { pts.push([c, z0], [c, z1]); segs.push({ v: 'x', c, lo: z0, hi: z1 }); } else { pts.push([x0, c], [x1, c]); segs.push({ v: 'z', c, lo: x0, hi: x1 }); } });
  });
  room.plan.walls.forEach(w => {
    const L = Math.hypot(w.x2 - w.x1, w.z2 - w.z1) || 1, nx = -(w.z2 - w.z1) / L * w.t / 2, nz = (w.x2 - w.x1) / L * w.t / 2;
    pts.push([w.x1 + nx, w.z1 + nz], [w.x1 - nx, w.z1 - nz], [w.x2 + nx, w.z2 + nz], [w.x2 - nx, w.z2 - nz]);
    if (Math.abs(w.x2 - w.x1) < 0.5) { const lo = Math.min(w.z1, w.z2) - w.t / 2, hi = Math.max(w.z1, w.z2) + w.t / 2; segs.push({ v: 'x', c: w.x1 - w.t / 2, lo, hi }, { v: 'x', c: w.x1 + w.t / 2, lo, hi }); }
    else if (Math.abs(w.z2 - w.z1) < 0.5) { const lo = Math.min(w.x1, w.x2) - w.t / 2, hi = Math.max(w.x1, w.x2) + w.t / 2; segs.push({ v: 'z', c: w.z1 - w.t / 2, lo, hi }, { v: 'z', c: w.z1 + w.t / 2, lo, hi }); }
  });
  return { pts, segs };
}
// il punto agganciato; col primo punto (from) la misura va dritta e finisce sul bordo più vicino che la taglia (Maiusc = storta)
function plDistSnap(p, from, shift) {
  const G = PLS.dg || (PLS.dg = plDistGeo()), tol = 10 / plV.s;
  if (from && PLS.ortho !== !!shift) {
    const H = Math.abs(p.x - from.x) >= Math.abs(p.z - from.z), v = H ? p.x : p.z, cr = H ? from.z : from.x;
    let bl = null; G.segs.forEach(s => { if (s.v !== (H ? 'x' : 'z') || cr < s.lo - 0.5 || cr > s.hi + 0.5) return; const d = Math.abs(s.c - v); if (d < tol && (!bl || d < bl.d)) bl = { d, c: s.c }; });
    const c = bl ? bl.c : plR1(v);
    return H ? { x: c, z: from.z, kind: bl ? 'pt' : 'dir' } : { x: from.x, z: c, kind: bl ? 'pt' : 'dir' };
  }
  let best = null; G.pts.forEach(([x, z]) => { const d = Math.hypot(p.x - x, p.z - z); if (d < tol && (!best || d < best.d)) best = { d, x, z }; });
  if (best) return { x: best.x, z: best.z, kind: 'pt' };
  let bs = null; G.segs.forEach(s => { const al = s.v === 'x' ? p.z : p.x, d = Math.abs((s.v === 'x' ? p.x : p.z) - s.c); if (al < s.lo || al > s.hi || d >= tol || (bs && d >= bs.d)) return; bs = { d, s }; });
  if (bs) return bs.s.v === 'x' ? { x: bs.s.c, z: plR1(p.z), kind: 'seg' } : { x: plR1(p.x), z: bs.s.c, kind: 'seg' };
  return { x: plR1(p.x), z: plR1(p.z), kind: 'grid' };
}
function plDistClick(p, e) {
  if (PLS.dm) {
    const a = PLS.dm, b = plDistSnap(p, a, e && e.shiftKey); PLS.dm = null;
    if (Math.hypot(b.x - a.x, b.z - a.z) < 1) { planDraw(true); plHintSync(); return; }
    plPush(); const S = room.plan.dist || (room.plan.dist = {}), id = uid();
    (S.add || (S.add = [])).push({ id, x1: plR1(a.x), z1: plR1(a.z), x2: plR1(b.x), z2: plR1(b.z) });
    PLS.dsel = 'u:' + id; plDistSave(); return;
  }
  // «Distanza da…»: la seconda cosa (espositore o muro); si sposta la prima
  const inIt = () => room.items.filter(it => !isUpper(it)).find(it => { const q = extOf(it); return Math.abs(p.x - it.x) <= q.hx && Math.abs(p.z - it.z) <= q.hz; });
  if (PLS.dpick || PLS.dgrp) {   // disposizione: tocchi per aggiungere o togliere
    const it = inIt(); if (!it) return;
    if (PLS.dpick) { const i = PLS.dpick.indexOf(it.id); if (i >= 0) PLS.dpick.splice(i, 1); else PLS.dpick.push(it.id); planDraw(true); plSideRefresh(); return; }
    const G = PLS.dgrp, i = G.ids.indexOf(it.id);
    if (i >= 0) { if (G.ids.length > 2) G.ids.splice(i, 1); else { toast('Ne servono almeno due'); return; } } else G.ids.push(it.id);
    plStatic = null; planDraw(); plSideRefresh(); return;
  }
  if (e && (e.ctrlKey || e.metaKey || e.shiftKey) && !PLS.dfrom) { const it = inIt(); if (it) { plDispPick(it.id); return; } }   // Ctrl+clic: più box insieme
  if (PLS.dfrom) {
    const a = room.items.find(i => i.id === PLS.dfrom), b = inIt(); let k = null;
    if (b && b.id !== PLS.dfrom) k = ppDistKey(PLS.dfrom, b.id);
    else if (!b) { const nw = plNearWall(p, 12); if (nw && a) { const w = nw.w, ex = w.x2 - w.x1, ez = w.z2 - w.z1;
      k = Math.abs(ex) < Math.abs(ez) ? `${a.id}|w${Math.sign(nw.s.x - a.x) || 1}0` : `${a.id}|w0${Math.sign(nw.s.z - a.z) || 1}`; } }
    if (!k) { toast('Tocca un box, un espositore o un muro'); return; }
    PLS.dmov = PLS.dfrom; PLS.dfrom = null; PLS.dsel = k; PLS.dtmp = k; plStatic = null; planDraw(); plSideRefresh(); plHintSync();
    if (!(PLS.dl || []).some(d => d.k === k)) { PLS.dsel = PLS.dtmp = null; plSideRefresh(); toast('Da qui non trovo la distanza: prova dall\'altra parte'); }
    return;
  }
  const tol = 9 / plV.s; let best = null;
  (PLS.dl || []).forEach(d => { const s = plSeg(p.x, p.z, d.a.x, d.a.z, d.b.x, d.b.z); if (s.d < tol && (!best || s.d < best.d)) best = { k: d.k, d: s.d }; });
  if (best) { if (PLS.dtmp && best.k !== PLS.dtmp) PLS.dtmp = null; PLS.dsel = best.k; plStatic = null; planDraw(); plSideRefresh(); return; }   // le scelte nella scheda sopra la pianta
  if (PLS.dsel) { plDistClose(); return; }
  const it = inIt(), q = plDistSnap(p);
  if (it && q.kind === 'grid') { PLS.dfrom = it.id; planDraw(true); plSideRefresh(); plHintSync(); return; }   // dentro un espositore: da lui all'altra cosa
  PLS.dm = q; planDraw(true); plHintSync();
}
function plDistSave() { saveRoom(); plStatic = null; planDraw(); plSideRefresh(); plHintSync(); }
function plDistSet(f, v, id) {
  const d = (PLS.dl || []).find(x => x.k === PLS.dsel); if (!d) return;
  plPush(); const S = room.plan.dist || (room.plan.dist = {});
  if (f === 'off' && d.tmp) { if (!v) { (S.pairs || (S.pairs = [])).push(d.k); if (S.hide) delete S.hide[d.k]; PLS.dtmp = null; } }
  else if (f === 'off') (S.hide || (S.hide = {}))[d.k] = v ? 1 : 0;
  else if (f === 'ref') { const R = S.ref || (S.ref = {}), r = R[d.k] || (R[d.k] = {}); if (v) r[id] = v; else delete r[id]; if (!Object.keys(r).length) delete R[d.k]; }
  plDistSave();
}
// la tua si cancella, quella automatica si toglie dal PDF
function plDistDel() {
  const k = PLS.dsel; if (!k) return; const S = room.plan.dist || (room.plan.dist = {});
  plPush();
  const d = (PLS.dl || []).find(x => x.k === k);
  if (k.startsWith('u:')) { S.add = (S.add || []).filter(d => 'u:' + d.id !== k); if (S.hide) delete S.hide[k]; PLS.dsel = null; }
  else if (d && d.p) { S.pairs = (S.pairs || []).filter(x => x !== k); if (S.hide) delete S.hide[k]; PLS.dsel = null; }
  else if (d && d.tmp) { plUndo.pop(); PLS.dsel = PLS.dtmp = null; plStatic = null; planDraw(); plSideRefresh(); return; }
  else (S.hide || (S.hide = {}))[k] = 1;
  plDistSave();
}
// automatiche tutte o nessuna (le tue restano come sono)
function plDistAll(on) {
  plPush(); const S = room.plan.dist || (room.plan.dist = {});
  S.auto = !!on; S.hide = Object.fromEntries(Object.entries(S.hide || {}).filter(([k]) => k.startsWith('u:'))); plDistSave();
}
// la scheda della misura scelta, dentro la pianta
function plDistCard() {
  const P = document.getElementById('roomPlan'); if (!P) return;
  let c = document.getElementById('plDistCard');
  const disp = (PLS.dpick || PLS.dgrp) && plPhone();
  if (PLS.tool !== 'dist' || !PLS.dfrom && !disp && (PLS.dpick || PLS.dgrp || !PLS.dsel || !(PLS.dl || []).some(x => x.k === PLS.dsel))) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('div'); c.id = 'plDistCard'; c.className = 'pl-dcard'; ['pointerdown', 'wheel'].forEach(t => c.addEventListener(t, e => e.stopPropagation())); }
  // sul telefono la pianta è bassa: la scheda va subito sotto (se no copre i box che sposti); sul computer sopra la pianta
  const M = plPhone() && P.closest('.room-main');
  if (M) { if (c.previousElementSibling !== M) M.after(c); c.classList.add('below'); } else { if (c.parentNode !== P) P.appendChild(c); c.classList.remove('below'); }
  c.innerHTML = plDistSide();
}
// nel PDF anche le misure dai muri (1) o solo tra box ed espositori (0): la stessa scelta della finestra Proposta PDF
function plDistWalls(on) {
  ui.propPl = Object.assign({}, ui.propPl || {}, { dw: on ? 1 : 0 }); saveUI();
  plStatic = null; planDraw(); plSideRefresh();
  toast(on ? 'Nel PDF anche le misure dai muri' : 'Nel PDF solo le distanze tra box ed espositori');
}
function plDistClose() { PLS.dsel = null; PLS.dtmp = null; PLS.dv = null; plStatic = null; planDraw(); plSideRefresh(); }
/* sposta uno dei due (o l'espositore dal muro) perché la distanza diventi quella scritta: lungo la linea della misura,
   con quelli collegati a lui e quelli sopra */
function plDistMove() {
  const d = (PLS.dl || []).find(x => x.k === PLS.dsel), inp = document.getElementById('plDistV'); if (!d || !inp || !d.ends.length) return;
  const v = parseFloat(String(inp.value).replace(',', '.')); if (!(v >= 0)) { toast('Scrivi la distanza in cm'); return; }
  // si sposta uno dei due, o tutti e due di metà (PLS.dmov '*': il centro tra loro resta dov'è, per le composizioni simmetriche)
  const both = d.ends.length > 1 && PLS.dmov === '*', mi = d.ends.length > 1 && d.ends[1].id === PLS.dmov ? 1 : 0;
  const it = room.items.find(i => i.id === d.ends[mi].id); if (!it) return;
  const o = d.ends.length > 1 && room.items.find(i => i.id === d.ends[1 - mi].id);
  if (o && it.grp && it.grp === o.grp) { toast('Sono collegati: si spostano insieme. Scollegali per cambiare la distanza', 5000); return; }
  const delta = v - d.v; if (Math.abs(delta) < 0.05) return;
  plPush();
  const mv = (id, f) => plMoveGrab(plGrab(plGroupOf({ k: 'item', id })), d.dir[0] * delta * f, d.dir[1] * delta * f);
  if (both) { mv(d.ends[0].id, -0.5); mv(d.ends[1].id, 0.5); } else mv(it.id, mi === 0 ? -1 : 1);
  if (!both) PLS.dmov = it.id; if (!d.p && !d.u) PLS.dtmp = d.k;   // resta scelta anche se dopo non è più tra quelle automatiche
  PLS.dv = null; settleStacks(); plCommit(); plStatic = null; planDraw(); plSideRefresh();
  toast(both ? `Spostati tutti e due di ${plFmt(Math.abs(delta) / 2)} cm: ora ${plFmt(v)} cm` : `${d.ends[mi].name} spostato: ora ${plFmt(v)} cm`);
}
function plDistSide(help) {
  if (!help && (PLS.dpick || PLS.dgrp)) return plDispSide();
  if (!help && PLS.dfrom) {
    const it = room.items.find(i => i.id === PLS.dfrom);
    return `<h4>${esc(it ? ppItemName(it) : '')}: distanza da…</h4><div class="s">Tocca nella pianta l'altra cosa: un box, un espositore o un muro. Poi scrivi quanti cm vuoi e si sposta.</div>
      <div class="btns"><button class="btn" onclick="PLS.dfrom = null; planDraw(true); plSideRefresh(); plHintSync()">Annulla</button></div>`;
  }
  const all = PLS.dl || [], d = !help && PLS.dsel && all.find(x => x.k === PLS.dsel);
  if (!d) {
    const on = all.filter(x => !x.off).length, mine = all.filter(x => x.u).length;
    return `<h4>Distanze del PDF</h4><div class="plhelp">
      <p>In <b style="color:#c0102a">rosso</b> le misure della pagina «Pianta con le distanze», in <b style="color:#8a8a8a">grigio tratteggiato</b> quelle che hai tolto.</p>
      <p><b>Clicca una misura</b> per toglierla o rimetterla. Se tocca il davanti di un box scegli da dove parte: dal pavimento, dalle pareti laterali o dalla parete di fondo.</p>
      <p><b>Per aggiungerne una tua</b> clicca due punti: si aggancia agli spigoli e ai bordi di box, espositori e muri e va dritta (Maiusc = storta).</p>
      <p><b>Per mettere un box alla distanza che vuoi</b> tocca la misura (o tocca il box e poi l'altra cosa: un box, un espositore o un muro), scrivi i cm e premi Sposta.</p>
      <p><b>Più box insieme</b> (es. quattro a croce): «Disposizione», tocca i box e vedi solo loro, con le distanze dal centro che resta fermo. Le scrivi tu e scegli se tenerli in asse.</p>
      <p style="color:var(--dark)">${on} nel PDF${mine ? ` · ${mine} tue` : ''}</p></div>
      <div class="btns"><button class="btn" onclick="plDispPick()"><svg class="ic"><use href="#i-move"/></svg> Disposizione: più box insieme</button></div>
      <div class="s">Misure automatiche</div><div class="btns"><button class="btn" onclick="plDistAll(1)">Tutte</button><button class="btn" onclick="plDistAll(0)">Nessuna</button></div>
      <div class="s">Nel PDF</div><div class="btns"><button class="btn ${ppNoWall() ? '' : 'dark'}" onclick="plDistWalls(1)">Anche dai muri</button><button class="btn ${ppNoWall() ? 'dark' : ''}" onclick="plDistWalls(0)">Solo tra box ed espositori</button></div>
      <div class="btns"><button class="btn dark" onclick="plTool('sel')"><svg class="ic"><use href="#i-check"/></svg> Fatto</button></div>`;
  }
  const what = d.u ? 'Misura tua' : d.ends.length > 1 ? `Da ${esc(d.ends[0].name)} a ${esc(d.ends[1].name)}` : `Da ${esc(d.ends[0].name)} al muro`;
  // compatta: sul telefono la scheda sta sopra la pianta e deve lasciare vedere il box che si sposta
  const row = (lab, body) => `<div class="r"><span class="l">${lab}</span>${body}</div>`, bt = (on, js, t) => `<button class="btn ${on ? 'dark' : ''}" onclick="${js}">${t}</button>`;
  let h = `<h4>${plFmt(d.v)} cm <span class="w">${what}</span></h4>`;
  if (d.ends.length) {   // la distanza che vuoi: si sposta uno dei due
    const both = d.ends.length > 1 && PLS.dmov === '*', mi = !both && d.ends.length > 1 && d.ends[1].id === PLS.dmov ? 1 : 0;
    const val = PLS.dv && PLS.dv[0] === d.k ? PLS.dv[1] : plR1(d.v);   // quello che hai scritto resta anche se cambi chi si sposta
    h += row('La voglio di', `<input type="number" id="plDistV" value="${esc(String(val))}" min="0" step="1" style="width:76px" oninput="PLS.dv = [PLS.dsel, this.value]" onkeydown="if (event.key === 'Enter') plDistMove()"> cm
      <button class="btn dark" onclick="plDistMove()"><svg class="ic"><use href="#i-move"/></svg> Sposta</button>`);
    // uguale a un'altra distanza tra due espositori (es. i box a croce: davanti-dietro come sinistra-destra)
    const same = [...new Map((PLS.dl || []).filter(x => x.k !== d.k && x.ends.length > 1 && !x.tmp && Math.abs(x.v - d.v) >= 0.5)
      .map(x => [plR1(x.v), x])).values()].sort((a, b) => Math.abs(a.v - d.v) - Math.abs(b.v - d.v)).slice(0, 4);
    if (same.length) h += row('Uguale a', same.map(x => `<button class="btn" title="${esc(x.ends[0].name + ' – ' + x.ends[1].name)}" onclick="PLS.dv = [PLS.dsel, '${plR1(x.v)}']; document.getElementById('plDistV').value = '${plR1(x.v)}'">${plFmt(x.v)}</button>`).join(''));
    h += row('Si sposta', d.ends.length > 1 ? d.ends.map((e, i) => bt(!both && i === mi, `PLS.dmov = '${e.id}'; plSideRefresh()`, esc(e.name))).join('') + bt(both, `PLS.dmov = '*'; plSideRefresh()`, 'Tutti e due')
      : `<span>${esc(d.ends[0].name)} (il muro resta)</span>`);
  }
  if (d.w && ppNoWall()) h += row('Nel PDF', `<span>No: le misure dai muri sono spente</span>${bt(false, 'plDistWalls(1)', 'Rimettile')}`);
  else h += row('Nel PDF', bt(!d.off, "plDistSet('off', 0)", 'Sì') + bt(d.off, "plDistSet('off', 1)", 'No'));
  d.ends.forEach(e => {
    if (!e.refs.length) return;
    h += row(`${esc(e.name)} parte da`, PP_REF.filter(([k]) => e.refs.includes(k)).map(([k, l]) => bt(e.cur === k, `plDistSet('ref', '${k}', '${e.id}')`, l)).join(''));
  });
  return h + `<div class="r" style="margin-top:6px">${d.u || d.p ? `<button class="btn" onclick="plDistDel()"><svg class="ic"><use href="#i-trash"/></svg> Elimina</button>` : ''}<button class="btn" onclick="plDistClose()">Chiudi</button></div>`;
}
/* ── Disposizione: più box (o espositori) insieme intorno a un centro che resta fermo ──
   PLS.dpick = id scelti (mentre li tocchi) · PLS.dgrp = { ids, cx, cz, ref: { id: 'floor'|'walls'|'back' } } aperta.
   Ognuno ha il suo braccio: la linea dal centro alla sua faccia verso il centro (sui box quella scelta). */
function plDispPick(id) {
  if (PLS.tool !== 'dist') plTool('dist');
  PLS.dsel = PLS.dtmp = PLS.dfrom = PLS.dgrp = null; PLS.dm = null; PLS.dpick = id ? [id] : [];
  plStatic = null; planDraw(); plSideRefresh(); plHintSync(); plDispShow();
}
function plDispOpen(ids) {
  ids = [...new Set(ids)].filter(id => room.items.some(i => i.id === id && !isUpper(i)));
  if (ids.length < 2) { toast('Scegli almeno due box o espositori'); return; }
  if (PLS.tool !== 'dist') plTool('dist');
  const its = ids.map(id => room.items.find(i => i.id === id)), q = its.map(extOf);
  const x0 = Math.min(...its.map((it, i) => it.x - q[i].hx)), x1 = Math.max(...its.map((it, i) => it.x + q[i].hx));
  const z0 = Math.min(...its.map((it, i) => it.z - q[i].hz)), z1 = Math.max(...its.map((it, i) => it.z + q[i].hz));
  PLS.dpick = null; PLS.dsel = PLS.dtmp = PLS.dfrom = null; PLS.dm = null;
  PLS.dgrp = { ids, cx: plR1((x0 + x1) / 2), cz: plR1((z0 + z1) / 2), ref: {} };
  plStatic = null; planDraw(); plSideRefresh(); plHintSync(); plDispShow();
}
const plPhone = () => innerWidth <= 720;
// sul computer la scheda della disposizione è in alto nella colonna a sinistra: portala in vista
function plDispShow() { if (plPhone()) return; const b = document.querySelector('.pl-dside'); if (b) b.scrollIntoView({ block: 'nearest' }); }
function plDispLink() { plDispOpen(PLS.multi.filter(r => r.k === 'item').map(r => r.id)); }
function plDispClose() { PLS.dgrp = PLS.dpick = null; plStatic = null; planDraw(); plSideRefresh(); plHintSync(); }
// i bracci (uno per elemento) e le coppie uno di fronte all'altro sullo stesso asse
function plDispGeo() {
  const G = PLS.dgrp; if (!G || !window.ppDistCtx) return null;
  const C = ppDistCtx(), arms = [];
  G.ids.forEach(id => {
    const o = C.by.get(id); if (!o) return;
    const ox = o.it.x - G.cx, oz = o.it.z - G.cz, X = Math.abs(ox) >= Math.abs(oz), s = Math.sign(X ? ox : oz);
    if (!s || Math.max(Math.abs(ox), Math.abs(oz)) < 1) { arms.push({ id, o, name: ppItemName(o.it), mid: true }); return; }
    const e = ppDistEnd(o, X ? -s : 0, X ? 0 : -s, G.ref), v = ((X ? e.c - G.cx : e.c - G.cz) * s);
    const a = { x: G.cx, z: G.cz }, b = X ? { x: e.c, z: G.cz } : { x: G.cx, z: e.c };
    const lo = X ? o.z0 : o.x0, hi = X ? o.z1 : o.x1, cc = X ? G.cz : G.cx, cl = Math.max(lo, Math.min(hi, cc));
    const ext = Math.abs(cl - cc) > 0.5 ? (X ? [{ x: e.c, z: cl }, b] : [{ x: cl, z: e.c }, b]) : null;
    arms.push({ id, o, e, name: e.name, X, s, v, a, b, ext, off: X ? o.it.z - G.cz : o.it.x - G.cx });
  });
  const pairs = [];
  [true, false].forEach(X => {
    const m = arms.filter(r => !r.mid && r.X === X), n = m.filter(r => r.s < 0), p = m.filter(r => r.s > 0);
    if (n.length === 1 && p.length === 1) pairs.push({ X, a: n[0], b: p[0], v: n[0].v + p[0].v });
  });
  return { arms, pairs };
}
// sposta un elemento della disposizione (con quelli collegati a lui che non sono nella disposizione, e quelli sopra)
function plDispMv(id, mx, mz) {
  if (Math.abs(mx) < 0.05 && Math.abs(mz) < 0.05) return;
  const G = PLS.dgrp, refs = plGroupOf({ k: 'item', id }).filter(q => !(q.k === 'item' && q.id !== id && G.ids.includes(q.id)));
  plMoveGrab(plGrab(refs), mx, mz);
}
function plDispDone(msg) { settleStacks(); plCommit(); plStatic = null; planDraw(); plSideRefresh(); if (msg) toast(msg); }
const plDispNum = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
// f: 'arm' (id, cm dal centro) · 'pair' (asse 'x'|'z', cm tra i due: metà per parte) · 'all' (cm tra loro per tutti) · 'mid' (id o '*': in asse col centro)
function plDispSet(f, key, val) {
  const g = plDispGeo(); if (!g) return;
  const setArm = (r, v) => { const d = v - r.v; plDispMv(r.id, r.X ? r.s * d : 0, r.X ? 0 : r.s * d); };
  if (f === 'mid') {
    const L = g.arms.filter(r => !r.mid && (key === '*' || r.id === key) && Math.abs(r.off) >= 0.05); if (!L.length) return;
    plPush(); L.forEach(r => plDispMv(r.id, r.X ? 0 : -r.off, r.X ? -r.off : 0));
    plDispDone(key === '*' ? 'Tutti in asse col centro' : 'In asse col centro'); return;
  }
  const v = plDispNum(val); if (v == null) { toast('Scrivi i cm'); return; }
  if (f === 'arm') { const r = g.arms.find(r => r.id === key && !r.mid); if (!r || Math.abs(v - r.v) < 0.05) return; plPush(); setArm(r, v); plDispDone(`${r.name}: ${plFmt(v)} cm dal centro`); return; }
  if (f === 'pair') { const p = g.pairs.find(p => (p.X ? 'x' : 'z') === key); if (!p) return; plPush(); setArm(p.a, v / 2); setArm(p.b, v / 2); plDispDone(`${p.a.name} – ${p.b.name}: ${plFmt(v)} cm, centrati`); return; }
  if (f === 'all') {
    plPush(); const inPair = new Set(); g.pairs.forEach(p => { setArm(p.a, v / 2); setArm(p.b, v / 2); inPair.add(p.a.id); inPair.add(p.b.id); });
    g.arms.forEach(r => { if (!r.mid && !inPair.has(r.id)) setArm(r, v / 2); });
    plDispDone(`Tutti a ${plFmt(v)} cm tra loro (${plFmt(v / 2)} dal centro)`);
  }
}
function plDispRef(k) {
  const g = plDispGeo(); if (!g) return;
  g.arms.forEach(r => { if (r.e && r.e.refs.includes(k)) PLS.dgrp.ref[r.id] = k; });
  plStatic = null; planDraw(); plSideRefresh();
}
// sulla pianta: il resto sbiadito, il centro, i bracci con i cm
function plDispSVG(px) {
  const G = PLS.dgrp, P = PLS.dpick; if (!G && !P) return '';
  const ids = G ? G.ids : P, its = ids.map(id => room.items.find(i => i.id === id)).filter(Boolean), m = 6 * px;
  let g = '';
  if (G) {
    g += `<mask id="plDispMask"><rect x="-100000" y="-100000" width="200000" height="200000" fill="#fff"/>${its.map(it => { const q = extOf(it); return `<rect x="${it.x - q.hx - m}" y="${it.z - q.hz - m}" width="${q.hx * 2 + 2 * m}" height="${q.hz * 2 + 2 * m}" fill="#000"/>`; }).join('')}</mask>
      <rect x="-100000" y="-100000" width="200000" height="200000" fill="#fbfbf9" fill-opacity=".72" mask="url(#plDispMask)" pointer-events="none"/>`;
  }
  its.forEach((it, i) => { g += plOutline({ k: 'item', id: it.id }, G ? 0 : i + 1); });
  if (!G) return g;
  const geo = plDispGeo(); if (!geo) return g;
  const col = '#1f6fd1', placed = [], c = { x: G.cx, z: G.cz };
  const x0 = Math.min(...its.map(it => it.x - extOf(it).hx)) - 30, x1 = Math.max(...its.map(it => it.x + extOf(it).hx)) + 30;
  const z0 = Math.min(...its.map(it => it.z - extOf(it).hz)) - 30, z1 = Math.max(...its.map(it => it.z + extOf(it).hz)) + 30;
  g += `<path d="M${x0} ${c.z}H${x1}M${c.x} ${z0}V${z1}" stroke="#7a8796" stroke-width="1" stroke-dasharray="8 3 2 3" fill="none" ${plNS}/>`;
  geo.arms.forEach(r => {
    if (r.mid) return;
    const nx = r.X ? 0 : 5 * px, nz = r.X ? 5 * px : 0;
    g += `<path d="M${r.a.x} ${r.a.z}L${r.b.x} ${r.b.z}M${r.b.x - nx} ${r.b.z - nz}L${r.b.x + nx} ${r.b.z + nz}" stroke="${col}" stroke-width="2.2" fill="none" ${plNS}/>`;
    if (r.ext) g += `<path d="M${r.ext[0].x} ${r.ext[0].z}L${r.ext[1].x} ${r.ext[1].z}" stroke="${col}" stroke-width="1" stroke-dasharray="3 3" fill="none" ${plNS}/>`;
    const t = plFmt(r.v), w = (t.length * 7 + 6) * px, h = 14 * px;
    let at = null;
    for (const f of [0.5, 0.65, 0.35, 0.8]) {
      const x = r.a.x + (r.b.x - r.a.x) * f, z = r.a.z + (r.b.z - r.a.z) * f - (r.X ? 9 * px : 0), q = [x - w / 2, z - h / 2, x + w / 2, z + h / 2];
      if (!at) at = { x, z, q };
      if (!placed.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) { at = { x, z, q }; break; }
    }
    placed.push(at.q);
    g += `<text x="${at.x}" y="${at.z}" font-size="${11.5 * px}" text-anchor="middle" dominant-baseline="central" fill="${col}" font-weight="800" stroke="#fff" stroke-width="${4 * px}" paint-order="stroke">${t}</text>`;
  });
  g += `<circle cx="${c.x}" cy="${c.z}" r="${5 * px}" fill="#fff" stroke="${col}" stroke-width="2" ${plNS}/><circle cx="${c.x}" cy="${c.z}" r="${1.8 * px}" fill="${col}"/>`;
  return g;
}
// la scheda: mentre scegli, o la disposizione aperta
function plDispSide() {
  const row = (lab, body) => `<div class="r"><span class="l">${lab}</span>${body}</div>`, bt = (on, js, t, tip) => `<button class="btn ${on ? 'dark' : ''}" onclick="${js}"${tip ? ` title="${tip}"` : ''}>${t}</button>`;
  if (PLS.dpick) {
    const n = PLS.dpick.length, nm = PLS.dpick.map(id => room.items.find(i => i.id === id)).filter(Boolean).map(ppItemName);
    return `<h4>Disposizione <span class="w">tocca i box o gli espositori da mettere insieme (di nuovo per toglierli)</span></h4>
      <div class="s">${n ? nm.map((x, i) => `<b>${i + 1}</b> ${esc(x)}`).join(' &nbsp; ') : 'Nessuno ancora'}</div>
      <div class="r">${bt(n >= 2, 'plDispOpen(PLS.dpick)', `Apri la disposizione${n >= 2 ? ` (${n})` : ''}`)}${bt(false, 'plDispClose()', 'Annulla')}</div>`;
  }
  const g = plDispGeo(); if (!g) return '';
  const inp = (js, v, w = 70) => `<input type="number" value="${plR1(v)}" step="1" style="width:${w}px" onchange="${js}" onkeydown="if (event.key === 'Enter') this.blur()"> cm`;
  let h = `<h4>Disposizione di ${g.arms.length} <span class="w">il centro (●) resta fermo · scrivi i cm e premi Invio</span></h4>`;
  if (g.pairs.length) {
    const top = Math.max(...g.pairs.map(p => p.v));
    h += `<div class="s">Uno di fronte all'altro (si spostano tutti e due, centrati)</div>`;
    g.pairs.forEach(p => { h += row(`${esc(p.a.name)} ↔ ${esc(p.b.name)}`, inp(`plDispSet('pair', '${p.X ? 'x' : 'z'}', this.value)`, p.v)); });
    if (g.pairs.length > 1 || g.arms.some(r => !r.mid && !g.pairs.some(p => p.a === r || p.b === r)))
      h += row('Tutti uguali tra loro', `<input type="number" id="plDispAll" value="${plR1(top)}" step="1" style="width:70px" onkeydown="if (event.key === 'Enter') plDispSet('all', 0, this.value)"> cm ${bt(true, "plDispSet('all', 0, document.getElementById('plDispAll').value)", 'Metti')}`);
  }
  h += `<div class="s">Dal centro (si sposta solo quello)</div>`;
  g.arms.forEach(r => {
    if (r.mid) { h += row(esc(r.name), '<span>sul centro</span>'); return; }
    const ok = Math.abs(r.off) < 0.05;
    h += row(esc(r.name), inp(`plDispSet('arm', '${r.id}', this.value)`, r.v) + ' ' + (ok ? `<span style="color:#16883a;font-weight:700">✓ in asse</span>`
      : bt(false, `plDispSet('mid', '${r.id}')`, `Centra (fuori di ${plFmt(Math.abs(r.off))})`, 'Mettilo in asse col centro: sulla stessa linea degli altri')));
  });
  const refs = PP_REF.filter(([k]) => g.arms.some(r => r.e && r.e.refs.includes(k)));
  if (refs.length) { const cur = k => g.arms.every(r => !r.e || !r.e.refs.length || r.e.cur === k);
    h += row('Le misure partono da', refs.map(([k, l]) => bt(cur(k), `plDispRef('${k}')`, l)).join('')); }
  const nOff = g.arms.filter(r => !r.mid && Math.abs(r.off) >= 0.05).length;
  return h + `<div class="r" style="margin-top:6px">${nOff ? bt(false, "plDispSet('mid', '*')", 'Centra tutti', 'Tutti in asse col centro') : ''}${bt(true, 'plDispClose()', 'Fatto')}</div>`;
}
function plWallDoor(kind) { const w = PLS.sel && PLS.sel.k === 'wall' && plW(PLS.sel.id); if (w) plAddDoor(null, kind, w); }
function plWallPic(kind) { const w = PLS.sel && PLS.sel.k === 'wall' && plW(PLS.sel.id); if (w) plAddPic(null, kind, w); }
function plPick(k, id) { if (!plEl(k, id)) return; PLS.sel = { k, id }; plStatic = null; planDraw(); plSideRefresh(); }

/* ── mouse e dita sulla pianta ── */
function plToW(e) { const r = e.currentTarget.getBoundingClientRect ? e.currentTarget.getBoundingClientRect() : document.getElementById('plSvg').getBoundingClientRect(); return { x: (e.clientX - r.left - plV.ox) / plV.s, z: (e.clientY - r.top - plV.oy) / plV.s }; }
function plZoomAt(mx, my, f) {
  const s = Math.max(0.02, Math.min(12, plV.s * f)), wx = (mx - plV.ox) / plV.s, wz = (my - plV.oy) / plV.s;
  plV = { s, ox: mx - wx * s, oy: my - wz * s }; plStatic = null; planDraw();
}
function plHit(p) {
  const tol = 8 / plV.s, P = room.plan;
  if (cam.walk && Math.hypot(p.x - cam.walk.x, p.z - cam.walk.z) < tol * 2) return { k: 'walker' };
  for (const v of P.shots || []) {
    if (v.o || !v.id) continue; const e = plShotEnd(v);
    if (PLS.sel && PLS.sel.k === 'shot' && PLS.sel.id === v.id && Math.hypot(p.x - e.x, p.z - e.z) < 10 / plV.s + tol) return { k: 'shot', id: v.id, aim: true };
    if (Math.hypot(p.x - v.x, p.z - v.z) < 12 / plV.s + tol) return { k: 'shot', id: v.id };
  }
  for (const l of (P.lights || []).slice().sort((a, c) => (a.k === 'bin') - (c.k === 'bin'))) {   // i faretti prima del loro binario
    if (plLine(l) ? plSeg(p.x, p.z, l.x1, l.z1, l.x2, l.z2).d < tol * 1.2 : Math.hypot(p.x - l.x, p.z - l.z) < Math.max(10, 9 / plV.s) + tol) return { k: 'light', id: l.id };
  }
  for (const w of P.walls) { if (Math.hypot(p.x - w.x1, p.z - w.z1) < tol) return { k: 'node', x: w.x1, z: w.z1 }; if (Math.hypot(p.x - w.x2, p.z - w.z2) < tol) return { k: 'node', x: w.x2, z: w.z2 }; }
  for (const q of P.pics || []) {   // quadri: dalla loro parte del muro, poco fuori dalla faccia
    const w = plW(q.wall); if (!w) continue; const g = plG(w), s = plSeg(p.x, p.z, w.x1, w.z1, w.x2, w.z2), o = ((p.x - w.x1) * g.nx + (p.z - w.z1) * g.nz) * (q.side < 0 ? -1 : 1);
    if (o > w.t / 2 - tol / 2 && o < w.t / 2 + 8 / plV.s && Math.abs(s.t * g.L - q.c) < q.w / 2) return { k: 'pic', id: q.id };
  }
  for (const d of P.doors) { const w = plW(d.wall); if (!w) continue; const g = plG(w), s = plSeg(p.x, p.z, w.x1, w.z1, w.x2, w.z2); if (s.d < w.t / 2 + tol && Math.abs(s.t * g.L - d.c) < d.w / 2) return { k: 'door', id: d.id }; }
  for (const it of room.items.slice().sort((a, b) => elevY(b) - elevY(a))) { const m = roomModels[it.id]; if (!m) continue; const l = plLocal(it, p.x, p.z); if (Math.abs(l.x) <= m.L / 2 + 2 && Math.abs(l.z) <= m.P / 2 + 2) return { k: 'item', id: it.id }; }
  for (const c of P.cols) if (c.round ? Math.hypot(p.x - c.x, p.z - c.z) < c.w / 2 + tol : Math.abs(p.x - c.x) < c.w / 2 + tol && Math.abs(p.z - c.z) < c.d / 2 + tol) return { k: 'col', id: c.id };
  for (const t of P.texts) { const sz = t.size || 30; if (Math.abs(p.x - t.x) < sz * 0.33 * t.s.length + tol && Math.abs(p.z - t.z) < sz / 2 + tol) return { k: 'text', id: t.id }; }
  for (const s of P.stairs) { const l = plLocal(s, p.x, p.z); if (Math.abs(l.x) < s.w / 2 + tol && Math.abs(l.z) < s.l / 2 + tol) return { k: 'stair', id: s.id }; }
  const nw = plNearWall(p, 8);
  return nw ? { k: 'wall', id: nw.w.id } : null;
}
function plItemDom(it) { const el = document.querySelector(`#roomScene .ritem[data-id="${it.id}"]`); if (el) el.style.transform = itemT(it); if (window.RoomGL) RoomGL.poke(); }
function plDragStart(D) {
  const h = D.hit;
  if (PLS.tool === 'bgmove' && room.plan.bg) { plPush(); D.kind = 'bg'; D.o = { x: room.plan.bg.x, z: room.plan.bg.z }; return; }
  if (!h || PLS.tool === 'link') { D.kind = 'pan'; return; }
  D.kind = h.k;
  if (h.k === 'walker') return;
  // collegato ad altri: si spostano tutti insieme (un espositore trascinato si aggancia come sempre, gli altri lo seguono)
  const o0 = PL_LINKABLE.includes(h.k) && plObj(h);
  if (o0 && o0.grp) {
    plPush(); D.kind = 'group'; D.G = plGrab(plGroupOf(h));
    if (h.k === 'item') {
      Object.assign(D, { it: o0, lo: { x: o0.x, z: o0.z }, skip: new Set(D.G.els.filter(e => e.item).map(e => e.o.id)) });
      if (roomSel !== o0.id) { roomSel = o0.id; PLS.sel = null; renderRoom(); }
    } else { PLS.sel = { k: h.k, id: h.id }; if (roomSel) { roomSel = null; renderRoom(); } else plSideRefresh(); }
    return;
  }
  if (h.k === 'item') {
    const it = room.items.find(i => i.id === h.id); if (!it) { D.kind = 'pan'; return; }
    if (roomSel !== it.id) { roomSel = it.id; PLS.sel = null; renderRoom(); }
    const carry = stackedAbove(it);
    Object.assign(D, { it, skip: new Set(carry.map(o => o.id)), o: { x: it.x, z: it.z, y: elevY(it) }, kids: carry.map(o => ({ o, dx: o.x - it.x, dz: o.z - it.z, dy: elevY(o) - elevY(it) })) });
    return;
  }
  plPush();
  if (h.k === 'node' || h.k === 'wall') D.abs = plDoorAbs();
  if (h.k === 'node') {
    D.ends = plEndsAt(h.x, h.z); D.skip = new Set(D.ends.map(E => E.o.id + E.e)); D.skipW = new Set(D.ends.map(E => E.o.id));
    const E = D.ends[0]; D.from = D.ends.length === 1 ? (E.e === 'a' ? { x: E.o.x2, z: E.o.z2 } : { x: E.o.x1, z: E.o.z1 }) : null;
  } else if (h.k === 'wall') {
    const w = plW(h.id); PLS.sel = { k: 'wall', id: w.id }; D.w = w;
    D.ends = [...plEndsAt(w.x1, w.z1), ...plEndsAt(w.x2, w.z2)].map(E => ({ o: E.o, e: E.e, x: E.e === 'a' ? E.o.x1 : E.o.x2, z: E.e === 'a' ? E.o.z1 : E.o.z2 }));
  } else if (h.k === 'door') { PLS.sel = { k: 'door', id: h.id }; D.d = plEl('door', h.id); }
  else if (h.k === 'pic') { PLS.sel = { k: 'pic', id: h.id }; D.q = plEl('pic', h.id); }
  else { const el = plEl(h.k, h.id); PLS.sel = { k: h.k, id: h.id }; D.el = el; D.o = Object.assign({}, el); }
  if (roomSel) { roomSel = null; renderRoomSide(); }
  plSideRefresh();
}
function plDragMove(D, p, e) {
  const dx = p.x - D.p0.x, dz = p.z - D.p0.z;
  switch (D.kind) {
    case 'pan': plV.ox = D.ox + (e.clientX - D.sx); plV.oy = D.oy + (e.clientY - D.sy); plStatic = null; planDraw(); return;
    case 'bg': room.plan.bg.x = plR1(D.o.x + dx); room.plan.bg.z = plR1(D.o.z + dz); plStatic = null; planDraw(); return;
    case 'walker': cam.walk.x = p.x; cam.walk.z = p.z; applyCam(); planDraw(true); return;
    case 'group': {
      let mx = plR5(dx), mz = plR5(dz); const L = D.it;
      if (L && !D.G.ends.length) { L.x = D.lo.x + mx; L.z = D.lo.z + mz; snapItem(L, D.skip); mx = L.x - D.lo.x; mz = L.z - D.lo.z; }   // con dei muri collegati niente agganci (si aggancerebbe ai suoi muri)
      plMoveGrab(D.G, mx, mz); D.G.els.forEach(e => { if (e.item) plItemDom(e.o); });
      break;
    }
    case 'item': {
      const it = D.it; it.x = plR5(D.o.x + dx); it.z = plR5(D.o.z + dz); if (!isSystem(it)) it.y = D.o.y;
      snapItem(it, D.skip);
      D.kids.forEach(k => { k.o.x = it.x + k.dx; k.o.z = it.z + k.dz; k.o.y = elevY(it) + k.dy; k.o.rot = it.rot; plItemDom(k.o); });
      plItemDom(it); plStatic = null; planDraw(); return;
    }
    case 'node': { const q = plSnap(p, D.from, { skip: D.skip, skipW: D.skipW, shift: e.shiftKey }); D.ends.forEach(E => plSetEnd(E.o, E.e, q.x, q.z)); plDoorFix(D.abs); break; }
    case 'wall': {
      let mx = dx, mz = dz; const g = plG(D.w);
      if (PLS.ortho !== e.shiftKey) { const k = plR5(mx * g.nx + mz * g.nz); mx = g.nx * k; mz = g.nz * k; } else { mx = plR5(mx); mz = plR5(mz); }
      D.ends.forEach(E => plSetEnd(E.o, E.e, plR1(E.x + mx), plR1(E.z + mz))); plDoorFix(D.abs); break;
    }
    case 'door': { const w = plW(D.d.wall), g = plG(w), s = plSeg(p.x, p.z, w.x1, w.z1, w.x2, w.z2); D.d.c = Math.max(D.d.w / 2, Math.min(g.L - D.d.w / 2, plR5(s.t * g.L))); break; }
    case 'pic': {   // scorre sul suo muro; portato vicino a un altro muro (o all'altra faccia) ci passa
      const q = D.q, nw = plNearWall(p, 22), w = nw && plG(nw.w).L >= Math.min(q.w, 40) ? nw.w : plW(q.wall), g = plG(w), s = plSeg(p.x, p.z, w.x1, w.z1, w.x2, w.z2);
      if (w.id !== q.wall) { q.wall = w.id; q.w = Math.min(q.w, g.L); if (q.ar && !q.free) q.h = plR1(q.w * q.ar); }
      if (nw) { const o = (p.x - w.x1) * g.nx + (p.z - w.z1) * g.nz; if (Math.abs(o) > w.t / 2 - 1) q.side = o >= 0 ? 1 : -1; }
      q.c = Math.max(q.w / 2, Math.min(g.L - q.w / 2, plR5(s.t * g.L))); plPicFit(q); break; }
    case 'light': { const L = D.el, o = D.o;
      if (plLine(L)) { const px0 = L.x1, pz0 = L.z1; L.x1 = plR5(o.x1 + dx); L.z1 = plR5(o.z1 + dz); L.x2 = L.x1 + (o.x2 - o.x1); L.z2 = L.z1 + (o.z2 - o.z1);
        if (L.k === 'bin') room.plan.lights.forEach(q => { if (q.bin === L.id) { q.x += L.x1 - px0; q.z += L.z1 - pz0; } }); }
      else { const B = L.bin && room.plan.lights.find(q => q.id === L.bin);
        if (B) { const g = plSeg(o.x + dx, o.z + dz, B.x1, B.z1, B.x2, B.z2); L.x = plR1(g.x); L.z = plR1(g.z); } else { L.x = plR5(o.x + dx); L.z = plR5(o.z + dz); } }
      break; }
    case 'shot': { const v = D.el, o = D.o;
      if (D.hit.aim) { v.tx = plR5(p.x); v.tz = plR5(p.z); delete v.pm; } else { v.x = plR5(o.x + dx); v.z = plR5(o.z + dz); }
      plShotAim(v); break; }
    default: D.el.x = plR5(D.o.x + dx); D.el.z = plR5(D.o.z + dz);
  }
  plStatic = null; planDraw();
}
function plDragEnd(D) {
  if (D.kind === 'pan' || D.kind === 'walker') return;
  if (D.kind === 'bg') { saveRoom(); return; }
  if (D.kind === 'item') { settleStacks(); saveRoom(); renderRoom(); return; }
  if (D.kind === 'group') settleStacks();
  plCommit();
}
function plClick(p, hit, e) {
  switch (PLS.tool) {
    case 'sel':
      if (!hit) {
        if (cam.walk) { cam.walk.x = p.x; cam.walk.z = p.z; applyCam(); planDraw(true); return; }
        if (roomSel) { PLS.sel = null; selectItem(null); return; }
        if (PLS.sel) { PLS.sel = null; plStatic = null; planDraw(); plSideRefresh(); }
        return;
      }
      if (hit.k === 'walker') return;
      if (hit.k === 'item') { PLS.sel = null; selectItem(hit.id); return; }
      if (hit.k === 'node') { const nw = plNearWall(p, 10); if (!nw) return; hit = { k: 'wall', id: nw.w.id }; }
      PLS.sel = { k: hit.k, id: hit.id };
      if (roomSel) { roomSel = null; renderRoom(); } else { plStatic = null; planDraw(); plSideRefresh(); }
      return;
    case 'wall': case 'part': plChainClick(p); return;
    case 'col': plAddCol(p); return;
    case 'stair': plAddStair(p); return;
    case 'door': case 'win': plAddDoor(p, PLS.tool); return;
    case 'pic': case 'logo': plAddPic(p, PLS.tool); return;
    case 'text': plAddText(p); return;
    case 'meas': {
      const q = plSnap(p, PLS.meas && !PLS.meas.b ? PLS.meas.a : null, { shift: e.shiftKey, noSeg: true });
      if (!PLS.meas || PLS.meas.b) PLS.meas = { a: q }; else PLS.meas.b = q;
      planDraw(true); plHintSync(); return;
    }
    case 'bgscale': plBgScaleClick(p); return;
    case 'link': {
      if (hit && hit.k === 'node') { const nw = plNearWall(p, 10); hit = nw ? { k: 'wall', id: nw.w.id } : null; }
      if (!hit || !PL_LINKABLE.includes(hit.k)) return;
      const i = PLS.multi.findIndex(r => r.k === hit.k && r.id === hit.id);
      if (i >= 0) PLS.multi.splice(i, 1); else PLS.multi.push({ k: hit.k, id: hit.id });
      planDraw(true); plSideRefresh(); return;
    }
    case 'spot': plAddLight({ k: 'spot', x: plR5(p.x), z: plR5(p.z) }); return;
    case 'cam': plAddShot(p); return;
    case 'dist': plDistClick(p, e); return;
    case 'led': case 'bin':
      if (!PLS.led) { PLS.led = { x: plR5(p.x), z: plR5(p.z) }; planDraw(true); return; }
      { const a = PLS.led, b = plLedEnd(a, p); PLS.led = null; if (Math.hypot(b.x - a.x, b.z - a.z) >= 20) plAddLight({ k: PLS.tool, x1: a.x, z1: a.z, x2: b.x, z2: b.z }); else planDraw(true); }
      return;
  }
}
function planBind(svg) {
  svg.addEventListener('pointerdown', e => {
    if (e.button === 2) return;
    try { svg.setPointerCapture(e.pointerId); } catch (er) {}
    PLS.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (PLS.ptrs.size === 2) {                          // due dita: zoom e spostamento
      const [a, b] = [...PLS.ptrs.values()];
      if (PLS.drag && PLS.drag.moved && PLS.drag.kind !== 'pan') plDragEnd(PLS.drag);
      PLS.drag = null; PLS.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s: plV.s, ox: plV.ox, oy: plV.oy };
      return;
    }
    const p = plToW(e); PLS.shift = e.shiftKey;
    PLS.drag = { hit: PLS.tool === 'sel' || PLS.tool === 'link' ? plHit(p) : null, p0: p, sx: e.clientX, sy: e.clientY, moved: false, ox: plV.ox, oy: plV.oy };
  });
  svg.addEventListener('pointermove', e => {
    if (PLS.ptrs.has(e.pointerId)) PLS.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (PLS.pinch) {
      if (PLS.ptrs.size < 2) return;
      const [a, b] = [...PLS.ptrs.values()], P0 = PLS.pinch, r = svg.getBoundingClientRect();
      const s = Math.max(0.02, Math.min(12, P0.s * Math.hypot(a.x - b.x, a.y - b.y) / P0.d));
      const wx = (P0.mx - r.left - P0.ox) / P0.s, wz = (P0.my - r.top - P0.oy) / P0.s;
      plV = { s, ox: (a.x + b.x) / 2 - r.left - wx * s, oy: (a.y + b.y) / 2 - r.top - wz * s }; plStatic = null; planDraw(); return;
    }
    const p = plToW(e); PLS.shift = e.shiftKey;
    const D = PLS.drag;
    if (D) {
      if (!D.moved && Math.abs(e.clientX - D.sx) + Math.abs(e.clientY - D.sy) > 4) { D.moved = true; plDragStart(D); }
      if (D.moved) plDragMove(D, p, e);
      return;
    }
    PLS.cur = p;
    if (PLS.tool === 'sel') { const h = plHit(p); svg.style.cursor = !h ? 'grab' : h.k === 'node' ? 'crosshair' : 'move'; PLS.hoverNode = h && h.k === 'node' ? h : null; }
    else { svg.style.cursor = PLS.tool === 'bgmove' ? 'move' : 'crosshair'; PLS.hoverNode = null; }
    planDraw(true);
  });
  svg.addEventListener('pointerup', e => {
    PLS.ptrs.delete(e.pointerId);
    if (PLS.pinch) { if (PLS.ptrs.size < 2) PLS.pinch = null; PLS.drag = null; return; }
    const D = PLS.drag; PLS.drag = null; if (!D) return;
    if (D.moved) { plDragEnd(D); return; }
    PLS.cur = plToW(e);
    plClick(D.p0, D.hit, e);
  });
  svg.addEventListener('pointercancel', e => { PLS.ptrs.delete(e.pointerId); if (PLS.drag && PLS.drag.moved) plDragEnd(PLS.drag); PLS.drag = null; PLS.pinch = null; });
  svg.addEventListener('pointerleave', () => { if (!PLS.drag) { PLS.cur = null; PLS.hoverNode = null; planDraw(true); } });
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); plZoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  svg.addEventListener('dblclick', e => {
    if (PLS.chain) { e.preventDefault(); plEndChain(); return; }
    if (PLS.tool === 'sel') { const h = plHit(plToW(e)); if (h && h.k === 'shot' && window.plCamView) { plCamView(room.plan.shots.findIndex(v => v.id === h.id)); return; } if (h && h.k === 'item' && DISP[(room.items.find(i => i.id === h.id) || {}).disp] && DISP[room.items.find(i => i.id === h.id).disp].slots) { roomSel = h.id; editItem(); } }
  });
  svg.addEventListener('contextmenu', e => { e.preventDefault(); if (PLS.chain) plEndChain(); else if (PLS.tool !== 'sel') plTool('sel'); });
}

/* ── tastiera: camminata, annulla, Esc, Canc, lunghezza dei muri, frecce ── */
window.addEventListener('keydown', e => {
  const view = document.body.dataset.view;
  if (!room || !room.plan || (view !== 'room' && view !== 'show')) return;
  const inInput = e.target.matches && e.target.matches('input, select, textarea'), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (window.TOUR && TOUR.on) { if (!inInput && tourKey(e)) stop(); return; }   // tour del negozio (tour.js)
  const pcv = window.PCV && PCV.on;   // «Visualizza cam» (propnegozio.js): Esc chiude, le frecce spostano la telecamera
  if (pcv && e.key === 'Escape') { pcvClose(false); stop(); return; }
  if (cam.walk && !cam.focus && !inInput && !e.ctrlKey && !e.metaKey) {
    const k = e.key.toLowerCase(), m = { arrowup: [1, 0], w: [1, 0], arrowdown: [-1, 0], s: [-1, 0], a: [0, -1], d: [0, 1] }[k];
    if (m) { plWalkMove(m[0] * 25, m[1] * 22); stop(); return; }
    if (k === 'arrowleft' || k === 'arrowright') { plWalkTurn(k === 'arrowleft' ? -6 : 6); stop(); return; }
  }
  if (pcv) return;
  if (view !== 'room') return;
  if (e.target.id === 'plLen') { if (e.key === 'Enter') { plLenGo(); stop(); } else if (e.key === 'Escape') { e.target.blur(); plEndChain(); stop(); } return; }
  if (inInput) return;
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (ctrl && k === 'z') { if (e.shiftKey) plRedoGo(); else plUndoGo(); stop(); return; }
  if (ctrl && k === 'y') { plRedoGo(); stop(); return; }
  if (e.key === 'Escape') {
    if (PLS.chain) plEndChain(); else if (PLS.led) { PLS.led = null; planDraw(true); } else if (PLS.meas) { PLS.meas = null; planDraw(true); plHintSync(); }
    else if (PLS.dm) { PLS.dm = null; planDraw(true); plHintSync(); } else if (PLS.dfrom) { PLS.dfrom = null; planDraw(true); plSideRefresh(); plHintSync(); }
    else if (PLS.dgrp || PLS.dpick) plDispClose();
    else if (PLS.dsel) { plDistClose(); }
    else if (PLS.tool !== 'sel') plTool('sel'); else if (PLS.sel) { PLS.sel = null; plStatic = null; planDraw(); plSideRefresh(); }
    else return;
    stop(); return;
  }
  if (PLS.chain && /^[0-9]$/.test(e.key)) { const i = document.getElementById('plLen'); if (i) { i.focus(); i.value = e.key; stop(); } return; }
  if (PLS.tool === 'dist' && PLS.dsel && (e.key === 'Delete' || e.key === 'Backspace')) { plDistDel(); stop(); return; }
  if (PLS.sel && (e.key === 'Delete' || e.key === 'Backspace')) { plDelete(); stop(); return; }
  if (PLS.sel && e.key.startsWith('Arrow') && ['col', 'stair', 'text', 'door', 'pic'].includes(PLS.sel.k)) {
    const el = plEl(PLS.sel.k, PLS.sel.id); if (!el) return;
    const st = e.shiftKey ? 50 : 5, dx = { ArrowLeft: -st, ArrowRight: st }[e.key] || 0, dz = { ArrowUp: -st, ArrowDown: st }[e.key] || 0;
    plPush();
    if (PLS.sel.k === 'door' || PLS.sel.k === 'pic') { const g = plG(plW(el.wall)); el.c = Math.max(el.w / 2, Math.min(g.L - el.w / 2, el.c + (dx || dz))); }
    else { el.x += dx; el.z += dz; }
    plCommit(); stop(); return;
  }
  if (e.key === 'Shift' && !PLS.shift) { PLS.shift = true; if (PLS.chain || PLS.meas) planDraw(true); }
}, true);
window.addEventListener('keyup', e => { if (e.key === 'Shift' && PLS.shift) { PLS.shift = false; if (room && room.plan && (PLS.chain || PLS.meas)) planDraw(true); } });
