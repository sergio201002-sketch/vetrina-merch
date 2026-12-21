'use strict';
/* ════════════════════════════════════════════════════════════
   PROPOSTA PDF DELLA PIANTA DEL NEGOZIO, come i progetti dell'ufficio tecnico (A3 orizzontale): copertina, pianta
   con le misure dei muri e l'altezza del soffitto, vista dall'alto con i nomi degli espositori e dei box, le viste 3D
   (quelle scelte con "Aggiungi questa vista"; se non ce ne sono, dall'ingresso e dagli angoli), la pianta con i
   girevoli aperti e una pagina per box con i prodotti numerati (le pagine della Proposta dei box, scheda.js).
   Le immagini sono il 3D veloce fotografato in grande (RoomGL.shot): per un momento la vista 3D si ingrandisce dietro
   al messaggio "Preparo la proposta", con le proporzioni del riquadro della pagina, e la telecamera è quella della
   camminata (cam.walk): dall'alto quasi senza prospettiva per le piante, in prospettiva per la vista con i nomi.
   Viste scelte: room.plan.shots = [{ id, x, z, y, yaw, pitch, f, cut, tx, tz } (strumento Scatto della pianta: guarda tx, tz;
   camminata e tour: senza tx, tz) | { o: { yaw, tilt, zoom, px, pz } }]
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
.pp-shots { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
.pp-shots small { color: var(--mid); font-size: 11.5px; line-height: 1.4; }
.pp-chip { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: #fff; }
.pp-chip button { border: none; background: transparent; font-size: 12px; font-weight: 700; padding: 4px 8px; cursor: pointer; color: var(--dark); }
.pp-chip button:hover { background: #efeee9; }
.pp-chip button + button { border-left: 1px solid var(--border); color: var(--mid); padding: 4px 7px; }
.roomtabs.float:not(.proptabs) ~ .proptabs { top: 50px; }
#viewRoom.tour .proptabs { display: none; }
.pp-who { width: 100%; box-sizing: border-box; border: 1px solid var(--border); border-radius: 8px; padding: 9px 10px; font: inherit; font-weight: 700; }
</style>`);

const PP_MAX = 12;                     // viste scelte al massimo
const PP_PR = RGL_PHONE ? 1.3 : 2;     // pixel delle immagini per ogni px della vista grande (1400 px): sul telefono meno, per la memoria
const PP_PLAN = [26, 31, 318, 240];    // riquadro delle piante nella pagina (x, y, larghezza, altezza in mm)
const PP_VIEW = [0, 0, 420, 270];         // viste 3D: a tutta pagina, sopra il piede
const PP_PINK = [230, 0, 126], PP_CYAN = [0, 160, 227];
const ppNoLamp = u => u.el.classList.contains('plamp') || !!u.el.closest('.plfix');   // dall'alto i faretti e i binari a soffitto resterebbero sospesi nel vuoto

/* ── viste scelte per la proposta: quella che c'è adesso nel 3D (vista, camminata o tour) ── */
function plShotAdd() {
  if (!room || !room.plan) return;
  if (cam.focus) return toast('Chiudi prima il campione aperto');
  const S = room.plan.shots = room.plan.shots || [];
  if (S.length >= PP_MAX) return toast(`Ci sono già ${PP_MAX} viste per la proposta: togline una`);
  const k = cam.walk, r = v => Math.round(v * 10) / 10;
  if (k) {
    const low = window.TOUR && TOUR.on && !!ui.planLow && TOUR.mode === 'over';   // dal tour con i muri bassi: tutti tagliati
    S.push({ id: uid(), x: r(k.x), z: r(k.z), y: r(k.y != null ? k.y : PL_EYE), yaw: r(k.yaw), pitch: r(k.pitch), f: k.f || 0.85, cut: low ? 'all' : '' });
  } else S.push({ o: { yaw: r(cam.yaw), tilt: r(cam.tilt), zoom: cam.zoom || 1, px: r(cam.px || 0), pz: r(cam.pz || 0) } });
  saveRoom(); plPropRefresh();
  toast(plPropName() ? `Vista ${S.length} della ${plPropName()} aggiunta al PDF` : `Vista ${S.length} aggiunta alla proposta PDF`);
}
function plShotGo(i) {
  const s = room && room.plan && (room.plan.shots || [])[i]; if (!s || (window.TOUR && TOUR.on)) return;
  // con la pianta aperta: si sceglie lo scatto nella pianta (senza muovere il 3D)
  if (!s.o && s.id && document.getElementById('plSvg')) { PLS.sel = { k: 'shot', id: s.id }; if (roomSel) { roomSel = null; renderRoom(); } else { plStatic = null; planDraw(); plSideRefresh(); } return; }
  cam.focus = null;
  if (s.o) { cam.walk = null; Object.assign(cam, s.o); applyCam(true); }
  else { cam.walk = { x: s.x, z: s.z, y: s.y, yaw: s.yaw, pitch: s.pitch, f: s.f }; applyCam(); }
  if (window.plWalkPlan) plWalkPlan();
}
/* «Scarica negozio»: un file con solo questo negozio (non tutto il backup), da mandare o da ricaricare con importBackup:
   la stanza (pianta, proposte, scatti, distanze), le composizioni dei box e degli espositori che ci sono (anche nelle altre
   proposte), il cliente, le novità che usano e le foto tue (pianta da ricalcare, quadri, foto dei campioni caricate da te;
   quelle del sito no). Stesso formato del backup, kind: 'negozio' */
async function ppExportShop() {
  const r = room; if (!r) return;
  toast('Preparo il negozio…');
  const sj = JSON.stringify(r), cs = {};
  Object.keys(comps).forEach(id => { if (sj.includes('"' + id + '"')) cs[id] = comps[id]; });
  const cj = JSON.stringify(cs), nov = {};
  Object.keys(novita || {}).forEach(id => { if ((cj + sj).includes('NEW|' + id + '|')) nov[id] = novita[id]; });
  const keys = new Set(Object.keys(IMG).filter(k => sj.includes('"' + k + '"') || Object.keys(nov).some(id => k.startsWith('NEW|' + id + '|'))));
  Object.values(cs).forEach(c => (c.slots || []).forEach(k => { const s = k && SAMPLE[k]; if (!s) return; [photoKey(s), s.ik, s.pkey, s.key, s.base].forEach(x => { if (x && IMG[x]) keys.add(x); }); }));
  const fl = r.plan && r.plan.amb; [fl && fl.ft, fl && fl.wt].forEach(t => { const s = t && SAMPLE[t.k]; if (s) [photoKey(s), s.ik].forEach(x => { if (x && IMG[x]) keys.add(x); }); });
  const folder = new Set([...Object.values(FOTO), ...Object.values(window.FOTO_Z || {}), ...Object.values(window.FOTO_SITO || {}), ...Object.values(window.FOTO_COD || {})].map(p => encodeURI(p)));
  const images = {};
  for (const k of keys) {
    const u = IMG[k]; if (!u || folder.has(u) || /^(foto|merch|minimali)\//.test(u)) continue;   // quelle del sito ci sono già
    try { images[k] = { name: k, upd: Date.now(), data: /^data:/.test(u) ? decodeURI(u) : await blobToDataURL(await (await fetch(u)).blob()) }; } catch (e) {}
  }
  const cl = clients[r.client], date = new Date().toISOString();
  const blob = new Blob([JSON.stringify({ app: 'vetrina-merch', v: 2, kind: 'negozio', name: r.name || 'Negozio', client: cl ? cl.name : '', date,
    comps: cs, current: {}, clients: cl ? { [cl.id]: cl } : {}, scenes: { [r.id]: r }, novita: nov, images })], { type: 'application/json' });
  const fname = 'negozio-' + String((cl ? cl.name + '-' : '') + (r.name || '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') + '-' + date.slice(0, 10) + '.json';
  if (window.Sync && Sync.mode === 'cloud') { await Sync.download(fname, blob); return; }   // online: il file lo salva il visualizzatore
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(`Scaricato il negozio: ${Object.keys(cs).length} tra box ed espositori, ${Object.keys(images).length} foto`);
}
function plShotDel(i) { const S = room.plan.shots || []; S.splice(i, 1); saveRoom(); plPropRefresh(); }
function plPropHTML() {
  const S = room.plan.shots || [];
  return `<h4>Proposta PDF</h4>
    <div class="s">Come i progetti dell'ufficio tecnico (A3): pianta con le misure, vista dall'alto con i nomi, viste 3D, girevoli aperti e i box con i prodotti.</div>
    <button class="btn red" onclick="plPropAsk()" style="width:100%;margin-bottom:6px"><svg class="ic"><use href="#i-clipboard"/></svg> Proposta PDF</button>
    <div class="btns" style="margin:0 0 6px"><button class="btn" onclick="ppExportShop()" title="Un file con solo questo negozio: pianta, proposte, box ed espositori, le novità che usano e le tue foto. Si ricarica con «Carica negozio» (o Ripristina in alto)"><svg class="ic"><use href="#i-download"/></svg> Scarica negozio</button>
      <button class="btn" onclick="document.getElementById('importFile').click()" title="Carica un negozio scaricato con «Scarica negozio»: se c'è già, viene sostituito da quello del file"><svg class="ic"><use href="#i-upload"/></svg> Carica negozio</button></div>
    <div class="btns" style="margin:0"><button class="btn" onclick="plTool('cam')" title="Metti la telecamera sulla pianta e trascina il pallino dove deve guardare: non serve il 3D"><svg class="ic"><use href="#i-camera"/></svg> Scatto sulla pianta</button>
      <button class="btn" onclick="plShotAdd()" title="La vista che c'è adesso nel 3D (anche camminando) diventa una pagina della proposta">Aggiungi questa vista</button></div>
    <button class="btn" onclick="plTool('dist')" style="width:100%;margin-top:6px" title="Le misure della pagina «Pianta con le distanze»: togli quelle che non vuoi, scegli da dove partono sui box, aggiungi le tue"><svg class="ic"><use href="#i-ruler"/></svg> Scegli le distanze</button>
    ${S.some(s => !s.o) ? `<button class="btn dark" onclick="plCamView()" style="width:100%;margin-top:6px" title="Quello che vedono le telecamere, come nel PDF: gira e fai lo zoom"><svg class="ic"><use href="#i-monitor"/></svg> Visualizza cam</button>` : ''}
    <div class="pp-shots">${S.length ? S.map((s, i) => `<span class="pp-chip"><button onclick="plShotGo(${i})" title="Vai a questa vista">Vista ${i + 1}</button><button onclick="plShotDel(${i})" title="Togli questa vista">✕</button></span>`).join('')
      : `<small>Viste 3D: «Scatto sulla pianta» e clicca dove mettere la telecamera (non serve il 3D), oppure gira nel 3D e premi «Aggiungi questa vista». Senza, il PDF ne fa 5 intorno agli espositori.</small>`}</div>`;
}
/* ── «Visualizza cam»: quello che vede la telecamera di uno scatto, a tutto schermo con le proporzioni della foto del PDF
   (i muri davanti abbassati come nel PDF). Trascina = gira (cam.walk come nella camminata), rotella / due dita / barra = zoom
   (obiettivo f), frecce = sposta. Va col 3D veloce spento (la scena normale); Fatto salva nello scatto, Annulla lo rimette ── */
window.PCV = { on: false };
document.head.insertAdjacentHTML('beforeend', `<style>
.pcv-shade { position: fixed; inset: 0; background: #151517; z-index: 58; }
#viewRoom.camview { z-index: 300 !important; }   /* la vista è un livello a sé: tutto quello che c'è dentro sta sopra il resto */
#viewRoom.camview #room3d { position: fixed !important; z-index: 59; margin: 0 !important; border-radius: 0 !important; flex: none !important; min-height: 0 !important; }
#viewRoom.camview #room3d > :not(#roomScene):not(.glc) { display: none !important; }
.pcv-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; background: #1f1f22; color: #eee; padding: 8px 10px calc(8px + env(safe-area-inset-bottom)); display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; justify-content: center; font-size: 13px; }
.pcv-g { display: inline-flex; align-items: center; gap: 5px; }
.pcv-bar button { border: 1px solid #47474c; background: #2c2c30; color: #fff; border-radius: 8px; font: inherit; font-weight: 700; padding: 6px 10px; cursor: pointer; min-width: 34px; }
.pcv-bar button.on { background: #fff; color: #111; }
.pcv-bar button.red { background: #c0102a; border-color: #c0102a; }
.pcv-bar input[type=range] { width: 130px; accent-color: #c0102a; }
.pcv-hint { position: fixed; top: 0; left: 0; right: 0; z-index: 60; color: #bbb; font-size: 12px; text-align: center; padding: 6px 10px; }
</style>`);
function plCamView(i) {
  const S = (room && room.plan && room.plan.shots) || [];
  if (typeof i !== 'number' || i < 0) i = PCV.on ? PCV.i : S.findIndex(s => !s.o);
  if (!S[i] || S[i].o) { toast('Metti prima uno scatto sulla pianta (strumento Scatto)'); return; }
  if (window.TOUR && TOUR.on) return;
  if (!PCV.on) {
    plPush(); PCV.undo = JSON.stringify(S); PCV.back = { walk: cam.walk, focus: cam.focus }; PCV.on = true;
    if (roomSel) { roomSel = null; renderRoom(); }
    const vr = document.getElementById('viewRoom'); vr.classList.add('camview');
    vr.insertAdjacentHTML('beforeend', `<div class="pcv-shade"></div><div class="pcv-hint"></div><div class="pcv-bar"></div>`);
  } else pcvStore();
  PCV.i = i; cam.focus = null; cam.walk = ppShotPose(S[i]);
  if (S[i].id) PLS.sel = { k: 'shot', id: S[i].id };
  pcvBar(); pcvLay();
}
function pcvBar() {
  const S = room.plan.shots, s = S[PCV.i], k = cam.walk, n = S.filter(v => !v.o).length, low = s.cut !== 'none';
  const bar = document.querySelector('.pcv-bar'), hint = document.querySelector('.pcv-hint'); if (!bar) return;
  hint.textContent = `Vista ${PCV.i + 1}: quello che vede la telecamera, come nel PDF · trascina per girarla · rotella, due dita o la barra = zoom · frecce = spostala`
    + (innerHeight > innerWidth ? ' · gira il telefono per vederla più grande' : '');
  bar.innerHTML = `${n > 1 ? `<span class="pcv-g"><button onclick="pcvGo(-1)" title="Vista prima">◀</button><b>Vista ${PCV.i + 1}</b><button onclick="pcvGo(1)" title="Vista dopo">▶</button></span>` : `<b>Vista ${PCV.i + 1}</b>`}
    <span class="pcv-g">Zoom <button onclick="pcvZoom(1 / 1.1)">−</button><input id="pcvF" type="range" min="0.45" max="1.8" step="0.01" value="${k.f}" oninput="pcvZoomTo(+this.value, true)"><button onclick="pcvZoom(1.1)">+</button></span>
    <span class="pcv-g">Altezza <button onclick="pcvH(-10)">−</button><b id="pcvY">${Math.round(k.y)} cm</b><button onclick="pcvH(10)">+</button></span>
    <span class="pcv-g">Muri davanti <button class="${low ? 'on' : ''}" onclick="pcvCut(1)">Abbassati</button><button class="${low ? '' : 'on'}" onclick="pcvCut(0)">Come sono</button></span>
    <span class="pcv-g"><button onclick="pcvClose(false)">Annulla</button><button class="red" onclick="pcvClose(true)">Fatto</button></span>`;
}
/* il 3D grande quanto si può tra la scritta in alto e i comandi in basso, con le proporzioni della foto */
function pcvLay() {
  const box = document.getElementById('room3d'), bar = document.querySelector('.pcv-bar'), hint = document.querySelector('.pcv-hint'); if (!box || !bar) return;
  const A = PP_VIEW[2] / PP_VIEW[3], top = hint ? hint.offsetHeight : 0, W = innerWidth, H = innerHeight - bar.offsetHeight - top;
  const w = Math.min(W, H * A), h = w / A;
  Object.assign(box.style, { left: ((W - w) / 2).toFixed(1) + 'px', top: (top + (H - h) / 2).toFixed(1) + 'px', width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px' });
  applyCam();
}
window.addEventListener('resize', () => { if (PCV.on) { pcvBar(); pcvLay(); } });
function pcvZoomTo(f, fromBar) {
  if (!PCV.on || !cam.walk) return;
  cam.walk.f = Math.max(0.45, Math.min(1.8, f)); applyCam();
  const r = document.getElementById('pcvF'); if (r && !fromBar) r.value = cam.walk.f;
}
const pcvZoom = m => cam.walk && pcvZoomTo((cam.walk.f || 0.85) * m);
function pcvH(dh) {
  if (!PCV.on || !cam.walk) return;
  cam.walk.y = Math.max(20, Math.min(2000, (cam.walk.y || PL_EYE) + dh)); applyCam();
  const b = document.getElementById('pcvY'); if (b) b.textContent = Math.round(cam.walk.y) + ' cm';
}
function pcvCut(low) {
  const s = room.plan.shots[PCV.i]; pcvStore();
  s.cut = low ? (s.tx != null ? 'see' : '') : 'none';
  cam.walk = ppShotPose(s); applyCam(); pcvBar();
}
function pcvGo(d) {
  const S = room.plan.shots, n = S.length; let i = PCV.i;
  for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!S[i].o) break; }
  plCamView(i);
}
/* quello che si vede adesso torna nello scatto: posto, direzione, inclinazione (da ora non più automatica), zoom, altezza;
   il punto guardato resta alla stessa distanza */
function pcvStore() {
  const s = room.plan.shots[PCV.i], k = cam.walk; if (!s || s.o || !k) return;
  const r = v => Math.round(v * 10) / 10, d = s.tx != null ? Math.hypot(s.tx - s.x, s.tz - s.z) : 0, tilt = Math.abs(r(k.pitch) - (s.pitch || 0)) > 0.05;
  Object.assign(s, { x: r(k.x), z: r(k.z), y: r(k.y), yaw: r(k.yaw), pitch: r(k.pitch), f: Math.round(k.f * 100) / 100 });
  if (s.tx != null) { const a = k.yaw * Math.PI / 180; s.tx = r(s.x + Math.sin(a) * d); s.tz = r(s.z - Math.cos(a) * d); if (tilt) s.pm = 1; }
}
function pcvClose(keep) {
  if (!PCV.on) return;
  if (keep) pcvStore(); else { room.plan.shots = JSON.parse(PCV.undo); plUndo.pop(); }
  PCV.on = false;
  document.querySelectorAll('.pcv-shade, .pcv-hint, .pcv-bar').forEach(e => e.remove());
  document.getElementById('viewRoom').classList.remove('camview');
  const box = document.getElementById('room3d'); if (box) ['left', 'top', 'width', 'height'].forEach(p => { box.style[p] = ''; });
  cam.walk = PCV.back.walk; cam.focus = PCV.back.focus;
  saveRoom(); applyCam(); plStatic = null; if (document.getElementById('plSvg')) planDraw(); plSideRefresh(); plPropRefresh();
  if (keep) toast(`Vista ${PCV.i + 1} salvata: nel PDF esce così`);
}
function plPropRefresh() { const el = document.getElementById('plPropSec'); if (el && room && room.plan) el.innerHTML = plPropHTML(); }

/* ════════════════════════════════════════════════════════════
   PIÙ PROPOSTE DELLO STESSO NEGOZIO: il cliente sceglie quale.
   Muri, pareti, porte, finestre, colonne, scale, piantina e altezza sono in comune; ogni proposta ha i suoi espositori e box
   (room.items), le luci, luce e pavimento del 3D, le scritte e le viste scelte (room.plan.lights / amb / texts / shots).
   room.props = [{ id, name, d }], room.propCur = quella aperta: i suoi dati sono al loro posto (senza d), le altre li tengono in d.
   Copia di una proposta: anche gli espositori e i box sono copie (si cambiano i materiali senza toccare l'altra).
   ════════════════════════════════════════════════════════════ */
const PP_OWN = ['lights', 'amb', 'texts', 'shots', 'dist'];
const plProps = () => room && room.plan && room.props && room.props.length ? room.props : null;
const ppPropCur = () => { const P = plProps(); return P && P.find(p => p.id === room.propCur); };
function plPropName() { const P = plProps(), c = ppPropCur(); return P && P.length > 1 && c ? c.name : ''; }   // function: si legge anche da ambiente.js (window)
function ppPropTake() { const d = { items: room.items }; PP_OWN.forEach(k => { if (room.plan[k] !== undefined) d[k] = room.plan[k]; }); return d; }
function ppPropPut(d) {
  room.items = d.items || [];
  PP_OWN.forEach(k => { if (d[k] !== undefined) room.plan[k] = d[k]; else delete room.plan[k]; });
  room.plan.lights = room.plan.lights || []; room.plan.texts = room.plan.texts || [];
  room.items.forEach(it => { it.free = true; });
}
/* sempre una (e una sola) proposta aperta senza d */
function ppPropFix() {
  const P = room && room.props; if (!P || !P.length) return;
  if (!P.some(p => p.id === room.propCur)) room.propCur = (P.find(p => !p.d) || P[0]).id;
  P.forEach(p => { if (p.id === room.propCur) delete p.d; else if (!p.d) p.d = { items: [] }; });
}
function ppPropEnsure() { if (!plProps()) { room.props = [{ id: uid(), name: 'Proposta 1' }]; room.propCur = room.props[0].id; } }
/* mette al suo posto la proposta id (senza salvare né ridisegnare) */
function ppPropSwap(id) {
  const P = plProps(), cur = ppPropCur(), nx = P && P.find(p => p.id === id);
  if (!nx || !cur || nx === cur) return false;
  cur.d = ppPropTake(); ppPropPut(nx.d || { items: [] }); delete nx.d; room.propCur = id;
  roomModels = {}; return true;
}
const ppPropItems = p => p.id === room.propCur ? room.items : (p.d && p.d.items) || [];
function ppPropAfter() {
  roomSel = null; if (window.PLS) { PLS.sel = null; PLS.multi = []; }
  plUndo = []; plRedo = []; plStatic = null;
  saveRoom(); renderRoom(); plPropsRefresh();
}
function ppPropLeave() { if (window.TOUR && TOUR.on) tourEnd(); if (showSel) closeSample(); }
function plPropGo(id) {
  if (!plProps() || id === room.propCur) return;
  ppPropLeave();
  if (!ppPropSwap(id)) return;
  ppPropAfter();
  toast(`${ppPropCur().name}: ${room.items.length ? `${room.items.length} tra espositori e box` : 'ancora vuota, metti gli espositori'}`);
}
function ppPropNextName() { const P = plProps() || []; let k = P.length + 1; while (P.some(p => p.name === 'Proposta ' + k)) k++; return 'Proposta ' + k; }
/* copia degli espositori di una proposta: gli stessi, con id nuovi; anche gli espositori e i box del cliente sono copie */
function ppPropCopyItems(items) {
  const map = {}, out = JSON.parse(JSON.stringify(items));
  out.forEach(it => {
    it.id = uid(); it.free = true;
    const c = comps[it.comp]; if (!c) return;
    if (!map[c.id]) { const x = JSON.parse(JSON.stringify(c)); x.id = uid(); x.upd = Date.now(); comps[x.id] = x; map[c.id] = x.id; }
    it.comp = map[c.id];
  });
  return out;
}
function plPropNew(copy) {
  if (!room || !room.plan) return;
  ppPropLeave(); ppPropEnsure();
  const cur = ppPropCur(), now = ppPropTake(), cl = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const d = copy ? { items: ppPropCopyItems(now.items), lights: cl(now.lights), amb: cl(now.amb), texts: cl(now.texts), shots: cl(now.shots) }
    : { items: [], lights: [], amb: cl(now.amb), texts: [], shots: [] };
  if (copy && now.dist) {   // le distanze scelte valgono anche nella copia (con gli id nuovi degli espositori)
    const ids = new Map(now.items.map((it, i) => [it.id, d.items[i].id]));
    const re = k => {   // «idA|idBx» (tra due, in ordine) o «id|w10» (al muro)
      const [a, b] = k.split('|'); if (b == null) return k;
      const nb = ids.get(b.slice(0, -1)); if (nb) return [ids.get(a) || a, nb].sort().join('|') + b.slice(-1);
      return (ids.get(a) || a) + '|' + b;
    };
    const D = cl(now.dist);
    if (D.hide) D.hide = Object.fromEntries(Object.entries(D.hide).map(([k, v]) => [re(k), v]));
    if (D.ref) D.ref = Object.fromEntries(Object.entries(D.ref).map(([k, r]) => [re(k), Object.fromEntries(Object.entries(r).map(([id, v]) => [ids.get(id) || id, v]))]));
    if (D.pairs) D.pairs = D.pairs.map(re);
    d.dist = D;
  }
  if (copy) saveComps();
  const p = { id: uid(), name: ppPropNextName(), d };
  room.props.push(p); ppPropSwap(p.id); ppPropAfter();
  toast(copy ? `${p.name}: copia della ${cur.name}. Espositori e box sono copie: cambiali senza toccare l'altra` : `${p.name}: stesso negozio, ancora vuota. Metti espositori e box`, 5000);
}
/* da un'altra pianta dello stesso cliente (fatta duplicando il negozio): i suoi espositori diventano una proposta di questo */
async function plPropFrom(sid) {
  const s = scenes[sid]; if (!s || !s.plan || !room || !room.plan) return;
  ppPropLeave(); ppPropEnsure();
  const cl = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const parts = s.props && s.props.length ? s.props.map(p => ({ name: p.name, d: p.id === s.propCur ? Object.assign({ items: s.items }, ...PP_OWN.map(k => ({ [k]: s.plan[k] }))) : p.d || { items: [] } }))
    : [{ name: s.name, d: Object.assign({ items: s.items }, ...PP_OWN.map(k => ({ [k]: s.plan[k] }))) }];
  let first = null;
  parts.forEach(x => {
    const d = { items: cl(x.d.items || []) }; PP_OWN.forEach(k => { if (x.d[k] !== undefined) d[k] = cl(x.d[k]); });
    d.items.forEach(it => { it.id = uid(); it.free = true; });
    const name = x.name && x.name !== room.name && !/\(copia\)/.test(x.name) && !room.props.some(p => p.name === x.name) ? x.name : ppPropNextName();
    const p = { id: uid(), name, d }; room.props.push(p); if (!first) first = p;
  });
  ppPropSwap(first.id); ppPropAfter();
  const n = parts.length;
  if (await ask(`${n > 1 ? `Le ${n} proposte di «${s.name}» ora sono proposte di questo negozio.` : `Gli espositori di «${s.name}» ora sono una proposta di questo negozio: «${first.name}».`}\n\nEliminare la pianta «${s.name}»? Gli espositori e i box restano (sono nella proposta).`, { ok: 'Elimina' })) {
    delete scenes[sid];
    const c = clients[s.client]; if (c && c.showroom === sid) { const r = showRooms(s.client)[0]; c.showroom = r ? r.id : ''; saveClients(); }
    saveScenes(); plPropsRefresh();
  }
}
/* espositori e box che sono solo in queste proposte (non in altre proposte, stanze o pacchetti): si eliminano con loro */
function ppOnlyComps(ids) {
  const gone = new Set(ids), mine = new Set();
  room.props.forEach(p => { if (gone.has(p.id)) ppPropItems(p).forEach(it => { if (it.comp) mine.add(it.comp); }); });
  Object.values(scenes).forEach(s => {
    const lists = s === room ? room.props.filter(p => !gone.has(p.id)).map(ppPropItems) : [s.items || [], ...(s.props || []).map(p => (p.d && p.d.items) || [])];
    lists.forEach(l => l.forEach(it => mine.delete(it.comp)));
  });
  return [...mine].filter(id => comps[id]);
}
async function ppPropDrop(ids, msg) {
  const only = ppOnlyComps(ids);
  if (!await ask(msg + (only.length ? `\n\n${only.length === 1 ? 'Si elimina anche l\'espositore (o il box) che c\'è solo lì' : `Si eliminano anche i ${only.length} espositori e box che ci sono solo lì`}.` : ''), { ok: 'Elimina' })) return false;
  ppPropLeave();
  if (ids.includes(room.propCur)) ppPropSwap(room.props.find(p => !ids.includes(p.id)).id);
  room.props = room.props.filter(p => !ids.includes(p.id));
  only.forEach(id => delete comps[id]); if (only.length) saveComps();
  ppPropAfter(); return true;
}
function plPropDel() {
  const P = plProps(), c = ppPropCur(); if (!P || P.length < 2) return;
  ppPropDrop([c.id], `Eliminare «${c.name}»?`).then(ok => { if (ok) toast(`Proposta eliminata: adesso c'è la ${ppPropCur().name}`); });
}
function plPropKeep() {
  const P = plProps(), c = ppPropCur(); if (!P || P.length < 2) return;
  const others = P.filter(p => p !== c);
  ppPropDrop(others.map(p => p.id), `Il cliente ha scelto «${c.name}»: elimino ${others.length === 1 ? `«${others[0].name}»` : `le altre ${others.length} proposte`}?`).then(ok => { if (ok) toast(`Resta «${c.name}»`); });
}
function plPropRename(v) { const c = ppPropCur(); if (!c || !v.trim()) return plPropsRefresh(); c.name = v.trim(); saveRoom(); plPropsRefresh(); renderRoomSide(); }
/* le altre piante dello stesso cliente (per prenderne gli espositori) */
const ppOtherPlans = () => Object.values(scenes).filter(s => s.plan && s.client === room.client && s.id !== room.id && !s.pack).sort((a, b) => (b.upd || 0) - (a.upd || 0));
function plPropsHTML() {
  const P = plProps(), c = ppPropCur(), oth = ppOtherPlans().filter(s => !/ · prima di dividere$/.test(s.name)), bak = plSplitBak();
  return `<h4>Proposte${P && P.length > 1 ? ' · ' + P.length : ''}</h4>
    ${bak ? `<button class="btn red" onclick="plSplitUndo()" style="width:100%;margin-bottom:8px" title="Il negozio torna com'era prima di «Dividi in proposte»: muri e tutti gli espositori"><svg class="ic"><use href="#i-undo"/></svg> Torna com'era prima di dividere</button>` : ''}
    ${P && P.length > 1 ? `<div class="roomtabs" style="margin-bottom:8px">${P.map(p => `<button class="${p === c ? 'on' : ''}" onclick="plPropGo('${p.id}')">${esc(p.name)}</button>`).join('')}</div>` : ''}
    ${P ? `<div class="row">Nome <input type="text" value="${esc(c.name)}" onchange="plPropRename(this.value)"></div>`
      : `<div class="s">Più disposizioni dello stesso negozio da far scegliere al cliente: muri, porte e finestre in comune, espositori e box diversi.</div>`}
    <div class="btns"><button class="btn" onclick="plPropNew(1)" title="Una proposta nuova uguale a questa: poi sposti, togli o cambi espositori e box (sono copie)"><svg class="ic"><use href="#i-copy"/></svg> Nuova: copia di questa</button>
      <button class="btn" onclick="plPropNew(0)" title="Una proposta nuova con lo stesso negozio e senza espositori"><svg class="ic"><use href="#i-plus"/></svg> Nuova vuota</button></div>
    ${P && P.length > 1 ? '' : `<button class="btn" onclick="plSplitAsk()" style="width:100%" title="Hai disegnato lo stesso negozio più volte, uno accanto all'altro, con espositori diversi? Ogni copia diventa una proposta e resta un negozio solo"><svg class="ic"><use href="#i-copy"/></svg> Dividi in proposte</button>
      <div class="s" style="margin-top:6px">Negozio disegnato più volte uno accanto all'altro? Con «Dividi in proposte» ogni copia diventa una proposta e nel PDF si vede un negozio solo.</div>`}
    ${P && P.length > 1 ? `<div class="btns"><button class="btn" onclick="plPropKeep()" title="Restano solo questa proposta e i suoi espositori: le altre si eliminano">Il cliente ha scelto questa</button>
      <button class="btn" onclick="plPropDel()" title="Elimina questa proposta"><svg class="ic"><use href="#i-trash"/></svg></button></div>
      <div class="s">Muri, porte, finestre, colonne e scale sono in comune: se li cambi, cambiano in tutte. Ogni proposta ha i suoi espositori, box, luci, pavimento e viste. Nel PDF ci sono tutte.</div>` : ''}
    ${oth.length ? `<details class="plq"><summary>Prendi da un'altra pianta del cliente</summary>
      <div class="s">Se hai duplicato il negozio: gli espositori di quella pianta diventano una proposta di questa (stessi muri).</div>
      <div class="btns">${oth.map(s => `<button class="btn" onclick="plPropFrom('${s.id}')">${esc(s.name)} · ${s.items.length} espositori${s.props && s.props.length > 1 ? ` · ${s.props.length} proposte` : ''}</button>`).join('')}</div></details>` : ''}`;
}
/* schede in alto a sinistra nel 3D (e nella sala mostra) per passare da una proposta all'altra */
function plPropsRefresh() {
  const P = plProps(), box = document.getElementById('room3d');
  const sec = document.getElementById('plPropsSec'); if (sec && room && room.plan) sec.innerHTML = plPropsHTML();
  const ss = document.getElementById('plPropsShow');
  if (ss) { ss.hidden = !(P && P.length > 1); ss.innerHTML = P && P.length > 1 ? `<h4>Proposte</h4><div class="roomtabs">${P.map(p => `<button class="${p.id === room.propCur ? 'on' : ''}" onclick="plPropGo('${p.id}')">${esc(p.name)}</button>`).join('')}</div>` : ''; }
  let t = document.getElementById('plPropTabs');
  if (!box || !(P && P.length > 1)) { if (t) t.remove(); }
  else {
    if (!t) { const cc = box.querySelector('.camctl'); if (!cc) return; cc.insertAdjacentHTML('beforebegin', '<div class="roomtabs float proptabs" id="plPropTabs"></div>'); t = document.getElementById('plPropTabs'); }
    t.innerHTML = P.map(p => `<button class="${p.id === room.propCur ? 'on' : ''}" onclick="event.stopPropagation(); plPropGo('${p.id}')">${esc(p.name)}</button>`).join('');
  }
  plPropRefresh(); const a = document.getElementById('plAmbSec'); if (a && window.plAmbHTML) a.innerHTML = plAmbHTML();
}
/* ── DIVIDERE IN PROPOSTE un negozio disegnato più volte, una copia accanto all'altra ──
   Le linee di taglio le mette l'utente: si parte da quelle trovate da sole (dove non passano espositori né muri), si trascinano
   e si agganciano ai muri. I muri restano quelli di una parte; gli espositori, le scritte, le luci e le viste di ogni parte
   diventano una proposta, spostati di quanto la loro copia è spostata rispetto a quella che resta (dall'angolo dei muri di
   ogni parte), più gli spostamenti a mano fatti nell'anteprima "Come viene ogni proposta". */
const PP_SPLIT_COL = ['#d71920', '#0a7bc2', '#2e9a46', '#c77d00'];
function ppSplitGeo() {
  const ax = room.w >= room.d ? 'x' : 'z', oz = ax === 'x' ? 'z' : 'x';
  return { ax, L: ax === 'x' ? room.w : room.d, D: ax === 'x' ? room.d : room.w, A1: ax + '1', A2: ax + '2', B1: oz + '1', B2: oz + '2' };
}
function ppSplitCalc(N, cuts0) {
  const P = room.plan, { ax, L, D, A1, A2, B1, B2 } = ppSplitGeo(), par = w => Math.abs(w[A1] - w[A2]) < 1;
  const its = room.items.filter(it => !isUpper(it) && DISP[it.disp]);
  const iExt = it => { const e = extOf(it), h = ax === 'x' ? e.hx : e.hz; return [it[ax] - h, it[ax] + h]; };
  const score = c => {
    let s = 0;
    P.walls.forEach(w => {
      if (par(w)) { if (Math.abs(w[A1] - c) <= w.t / 2 + 0.5 && Math.abs(w[B1] - w[B2]) > D * 0.4) s -= 5; return; }   // lungo una parete che divide: meglio
      const a = Math.min(w[A1], w[A2]) + w.t, b = Math.max(w[A1], w[A2]) - w.t; if (c > a && c < b) s += 10;   // attraversa un muro (non nell'angolo con un altro)
    });
    its.forEach(it => { const [a, b] = iExt(it); if (c > a && c < b) s += 100; });
    P.cols.forEach(o => { if (Math.abs(o[ax] - c) < Math.max(o.w || 0, o.d || 0) / 2) s += 100; });
    P.stairs.forEach(o => { if (Math.abs(o[ax] - c) < Math.max(o.w, o.l) / 2) s += 100; });
    return s;
  };
  let cuts = [], sc = [];
  if (cuts0) { cuts = cuts0.slice().sort((a, b) => a - b); sc = cuts.map(score); }
  else for (let k = 1; k < N; k++) {
    const c0 = L * k / N, win = L / N * 0.35, lo = Math.max(cuts.length ? cuts[cuts.length - 1] + 60 : 60, c0 - win), hi = Math.min(L - 60, c0 + win), C = [];
    for (let c = lo; c <= hi; c += 2) C.push([c, score(c)]);
    if (!C.length) { cuts.push(c0); sc.push(999); continue; }
    const m = Math.min(...C.map(q => q[1])), runs = [];
    C.forEach(([c, s], i) => { if (s !== m) return; const r = runs[runs.length - 1]; if (r && i === r.i + 1) { r.b = c; r.i = i; } else runs.push({ a: c, b: c, i }); });
    const dist = r => c0 < r.a ? r.a - c0 : c0 > r.b ? c0 - r.b : 0, r = runs.sort((p, q) => dist(p) - dist(q))[0];
    let c = dist(r) ? (r.a + r.b) / 2 : Math.max(r.a, Math.min(r.b, c0));
    const lw = P.walls.filter(w => par(w) && Math.abs(w[B1] - w[B2]) > D * 0.4);
    const on = lw.find(w => Math.abs(w[A1] - c) <= w.t / 2 + 0.5); if (on) c = on[A1];   // sulla parete che divide: nel suo mezzo
    const nb = lw.filter(w => Math.abs(w[A1] - c) > 1 && Math.abs(w[A1] - c) < 150).sort((p, q) => Math.abs(p[A1] - c) - Math.abs(q[A1] - c))[0];
    if (on && nb && score((c + nb[A1]) / 2) < 100) c = (c + nb[A1]) / 2;   // due copie una accanto all'altra: nel mezzo fra i loro muri
    cuts.push(c); sc.push(m);
  }
  const n = cuts.length + 1, bounds = [-Infinity, ...cuts, Infinity];
  // pezzo di un muro dentro una parte (i muri lunghi si tagliano; una parete proprio sul taglio va in tutte e due)
  const piece = (w, lo, hi) => {
    if (par(w)) { const v = w[A1]; return (v >= lo && v <= hi) || Math.abs(v - lo) < w.t + 5 || Math.abs(v - hi) < w.t + 5 ? Object.assign({}, w, { _ta: 0 }) : null; }   // vicino al taglio: in tutte e due, poi si sceglie
    const a = w[A1], b = w[A2], t0 = (lo - a) / (b - a), t1 = (hi - a) / (b - a), ta = Math.max(0, Math.min(t0, t1)), tb = Math.min(1, Math.max(t0, t1));
    const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1), l = (tb - ta) * len; if (l < 5 || ((ta > 0 || tb < 1) && l < 60)) return null;   // via i pezzetti dei muri delle copie accanto
    return Object.assign({}, w, { x1: w.x1 + (w.x2 - w.x1) * ta, z1: w.z1 + (w.z2 - w.z1) * ta, x2: w.x1 + (w.x2 - w.x1) * tb, z2: w.z1 + (w.z2 - w.z1) * tb, _ta: ta * len });
  };
  const inPart = (v, k) => v >= bounds[k] && v < bounds[k + 1], at = (o, k) => inPart(o[ax], k);
  const lpos = l => l[ax] != null ? l[ax] : (l[A1] + l[A2]) / 2;
  const parts = [];
  for (let k = 0; k < n; k++) parts.push({
    walls: P.walls.map(w => piece(w, bounds[k], bounds[k + 1])).filter(Boolean),
    items: room.items.filter(it => at(it, k)), texts: (P.texts || []).filter(o => at(o, k)), lights: (P.lights || []).filter(l => inPart(lpos(l), k)),
    shots: (P.shots || []).filter(s => s.o ? k === 0 : at(s, k)), cols: P.cols.filter(o => at(o, k)), stairs: P.stairs.filter(o => at(o, k)),
    lo: k ? cuts[k - 1] : 0, hi: k < n - 1 ? cuts[k] : L
  });
  // vicino a un taglio ci possono essere i muri di due copie (attaccati, sovrapposti, o la parete in comune): ogni parte tiene
  // il suo, cioè quello più dentro che fa angolo con gli altri muri della parte; la parete in comune resta a tutte e due
  const span = w => [Math.min(w[B1], w[B2]), Math.max(w[B1], w[B2])];
  const ovl = (a, b) => { const [a0, a1] = span(a), [b0, b1] = span(b); return Math.min(a1, b1) - Math.max(a0, b0) >= Math.min(a1 - a0, b1 - b0) * 0.5; };
  parts.forEach((p, k) => {
    const pw = p.walls.filter(par), mid = (p.lo + p.hi) / 2, drop = new Set(), ids = new Set(p.walls.map(w => w.id));
    const ends = w => [[w.x1, w.z1], [w.x2, w.z2]], orig = P.walls.filter(w => ids.has(w.id) && !par(w));
    const conn = w => { const o = P.walls.find(x => x.id === w.id) || w; return ends(o).filter(([x, z]) => orig.some(q => ends(q).some(([a, b]) => Math.hypot(a - x, b - z) < 5))).length; };   // quanti angoli fa con i muri della parte
    const onCut = w => (k && Math.abs(w[A1] - p.lo) < w.t + 5) || (k < n - 1 && Math.abs(w[A1] - p.hi) < w.t + 5);
    pw.filter(onCut).sort((a, b) => Math.abs(b[A1] - mid) - Math.abs(a[A1] - mid)).forEach(w => {
      const cw = conn(w), tw = (q) => Math.abs(q[A1] - w[A1]) <= (q.t + w.t) / 2 + 5;
      const inner = q => Math.abs(q[A1] - mid) < Math.abs(w[A1] - mid) || Math.abs(q[A1] - w[A1]) < 1;   // più dentro, o proprio sopra
      if (pw.some(q => q !== w && !drop.has(q) && Math.abs(q[A1] - w[A1]) < 150 && ovl(q, w) && (conn(q) > cw ? inner(q) || tw(q) : conn(q) === cw && tw(q) && inner(q)))) drop.add(w);
    });
    if (drop.size) p.walls = p.walls.filter(w => !drop.has(w));
    // i muri della parte tagliati poco prima del loro angolo: si rimette l'angolo
    const kp = p.walls.filter(par).map(q => P.walls.find(y => y.id === q.id) || q), near = (x, z) => kp.some(q => ends(q).some(([a, b]) => Math.hypot(a - x, b - z) < 5));
    p.walls = p.walls.map(w => {
      const o = par(w) ? null : P.walls.find(y => y.id === w.id); if (!o) return w;
      const d1 = Math.hypot(w.x1 - o.x1, w.z1 - o.z1), d2 = Math.hypot(w.x2 - o.x2, w.z2 - o.z2);
      if (d1 > 0.5 && d1 < 60 && near(o.x1, o.z1)) w = Object.assign({}, w, { x1: o.x1, z1: o.z1, _ta: 0 });
      if (d2 > 0.5 && d2 < 60 && near(o.x2, o.z2)) w = Object.assign({}, w, { x2: o.x2, z2: o.z2 });
      return w;
    });
  });
  return { N: n, ax, L, D, cuts, sc, parts };
}
/* di quanto si sposta ogni parte per stare sul negozio che resta: angolo dei suoi muri su quello dei muri che restano, più gli spostamenti a mano */
function ppSplitShifts(S, ref, nudge = {}) {
  const bb = p => {   // il primo muro da sinistra e il primo dall'alto (muri interi; altrimenti gli spigoli)
    if (!p.walls.length) return null;
    const xs = p.walls.filter(w => Math.abs(w.x1 - w.x2) < 1).map(w => w.x1), zs = p.walls.filter(w => Math.abs(w.z1 - w.z2) < 1).map(w => w.z1);
    return [Math.min(...(xs.length ? xs : p.walls.flatMap(w => [w.x1, w.x2]))), Math.min(...(zs.length ? zs : p.walls.flatMap(w => [w.z1, w.z2])))];
  };
  const R = bb(S.parts[ref]);
  return S.parts.map((p, k) => {
    const n = nudge[k] || [0, 0]; if (k === ref) return [n[0], n[1]];
    const Q = bb(p), d = R && Q ? [R[0] - Q[0], R[1] - Q[1]] : S.ax === 'x' ? [S.parts[ref].lo - p.lo, 0] : [0, S.parts[ref].lo - p.lo];
    return [d[0] + n[0], d[1] + n[1]];
  });
}
const ppSplitItemRect = (it, col, dx = 0, dz = 0, sw = 1) => { const e = extOf(it); return `<rect x="${it.x + dx - e.hx}" y="${it.z + dz - e.hz}" width="${e.hx * 2}" height="${e.hz * 2}" fill="${col}" fill-opacity=".55" stroke="${col}" stroke-width="${sw}"/>`; };
/* la pianta intera: le parti colorate, gli espositori del colore della loro proposta, le linee di taglio da trascinare */
function ppSplitCutSVG(S, ref) {
  const P = room.plan, W = room.w, H = room.d, u = Math.max(W, H) / 100, X = S.ax === 'x';
  let g = S.parts.map((p, k) => { const a = p.lo, b = p.hi - p.lo; return `<rect x="${X ? a : 0}" y="${X ? 0 : a}" width="${X ? b : W}" height="${X ? H : b}" fill="${PP_SPLIT_COL[k % 4]}" fill-opacity="${k === ref ? 0.13 : 0.05}"/>`; }).join('');
  P.walls.forEach(w => { g += `<line x1="${w.x1}" y1="${w.z1}" x2="${w.x2}" y2="${w.z2}" stroke="#3a3a3a" stroke-width="${w.t}" stroke-linecap="square"/>`; });
  S.parts.forEach((p, k) => p.items.forEach(it => { if (!isUpper(it)) g += ppSplitItemRect(it, PP_SPLIT_COL[k % 4], 0, 0, u * 0.25); }));
  S.parts.forEach((p, k) => {
    const m = (p.lo + p.hi) / 2, fs = Math.min(u * 4.5, (p.hi - p.lo) / 7);
    g += `<text x="${X ? m : W / 2}" y="${X ? H / 2 : p.lo + (p.hi - p.lo) / 2}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-weight="800" fill="${PP_SPLIT_COL[k % 4]}" paint-order="stroke" stroke="#fff" stroke-width="${fs * 0.3}" pointer-events="none">Proposta ${k + 1}${k === ref ? ' · muri' : ''}</text>`;
  });
  S.cuts.forEach((c, i) => {
    const l = (sw, col, dash) => `<line x1="${X ? c : -u}" y1="${X ? -u : c}" x2="${X ? c : W + u}" y2="${X ? H + u : c}" stroke="${col}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${u * 2.4} ${u * 1.4}"` : ''}/>`;
    g += `<g class="ppcut" data-i="${i}" style="cursor:${X ? 'ew' : 'ns'}-resize">${l(u * 5, 'transparent')}${l(u * 0.8, '#d71920', 1)}
      <circle cx="${X ? c : -u * 0.2}" cy="${X ? -u * 0.2 : c}" r="${u * 1.9}" fill="#d71920"/><circle cx="${X ? c : W + u * 0.2}" cy="${X ? H + u * 0.2 : c}" r="${u * 1.9}" fill="#d71920"/></g>`;
  });
  return `<svg id="ppCutSvg" viewBox="${-u * 3} ${-u * 3} ${W + 6 * u} ${H + 6 * u}" style="width:100%;max-height:44vh;flex:none;display:block;background:#fff;border:1px solid var(--border);border-radius:8px;touch-action:none;user-select:none">${g}</svg>`;
}
/* come viene la proposta k: i muri che restano e i suoi espositori, spostati */
function ppSplitResSVG(S, ref, sh, k) {
  const R = S.parts[ref]; if (!R.walls.length) return '<div class="s">La parte con i muri da tenere non ha muri.</div>';
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  R.walls.forEach(w => { x0 = Math.min(x0, w.x1 - w.t / 2, w.x2 - w.t / 2); x1 = Math.max(x1, w.x1 + w.t / 2, w.x2 + w.t / 2); z0 = Math.min(z0, w.z1 - w.t / 2, w.z2 - w.t / 2); z1 = Math.max(z1, w.z1 + w.t / 2, w.z2 + w.t / 2); });
  const u = Math.max(x1 - x0, z1 - z0) / 100, [dx, dz] = sh[k];
  let g = `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="#f6f4ef"/>`;
  R.walls.forEach(w => { g += `<line x1="${w.x1}" y1="${w.z1}" x2="${w.x2}" y2="${w.z2}" stroke="#3a3a3a" stroke-width="${w.t}" stroke-linecap="square"/>`; });
  S.parts[k].items.forEach(it => { if (!isUpper(it)) g += ppSplitItemRect(it, PP_SPLIT_COL[k % 4], dx, dz, u * 0.3); });
  return `<svg viewBox="${x0 - u * 3} ${z0 - u * 3} ${x1 - x0 + u * 6} ${z1 - z0 + u * 6}" style="width:100%;height:min(40vh,420px);flex:none;display:block;background:#fff;border:1px solid var(--border);border-radius:8px">${g}</svg>`;
}
function ppSplitAuto() {
  const clean = lim => [4, 3, 2].find(n => ppSplitCalc(n).sc.every(s => s <= lim));
  return clean(0) || clean(15) || clean(99) || 3;
}
function plSplitAsk() {
  if (!room || !room.plan) return;
  if (plProps() && plProps().length > 1) return say('Il negozio ha già più proposte: si divide solo una pianta che non ne ha.');
  if (room.plan.walls.length < 4 || room.items.length < 2) return say('Per dividere in proposte disegna prima il negozio più volte, uno accanto all\'altro, ognuno con i suoi espositori.');
  ppPropLeave(); roomSel = null;
  const G = ppSplitGeo(), X = G.ax === 'x';
  // dove si agganciano le linee: le facce e il mezzo dei muri lunghi nel verso del taglio
  const sw = room.plan.walls.filter(w => Math.abs(w[G.A1] - w[G.A2]) < 1 && Math.abs(w[G.B1] - w[G.B2]) > G.D * 0.25).map(w => w[G.A1]).sort((a, b) => a - b);
  const snaps = sw.concat(sw.slice(1).map((v, i) => v - sw[i] < 150 && v - sw[i] > 1 ? (v + sw[i]) / 2 : null).filter(v => v != null));   // il mezzo dei muri e il mezzo fra due muri vicini
  let S = ppSplitCalc(ppSplitAuto()), ref = S.N % 2 ? (S.N - 1) / 2 : 0, view = ref, nudge = {}, files = false;
  let m = document.getElementById('ppSplit'); if (m) m.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="modal open" id="ppSplit" style="z-index:280"><div class="mbox" style="max-width:1000px;width:calc(100vw - 24px)">
    <div class="mhead"><h3><svg class="ic"><use href="#i-copy"/></svg> Dividi in proposte · ${esc(room.name)}</h3></div>
    <div id="ppSplitIn" style="padding:6px 16px 16px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 110px);overflow:auto"></div></div></div>`);
  m = document.getElementById('ppSplit');
  const place = (i, v) => {   // linea i in v (dentro le vicine, agganciata ai muri vicini)
    const lo = i ? S.cuts[i - 1] + 60 : 60, hi = i < S.cuts.length - 1 ? S.cuts[i + 1] - 60 : S.L - 60;
    v = Math.max(lo, Math.min(hi, v));
    const s = snaps.reduce((b, p) => Math.abs(p - v) < Math.abs(b - v) ? p : b, Infinity);
    return Math.abs(s - v) < S.L / 140 ? s : Math.round(v);
  };
  const draw = () => {
    // negozi separati: ogni parte tiene i suoi muri, niente da spostare
    const sh = files ? S.parts.map(() => [0, 0]) : ppSplitShifts(S, ref, nudge), bad = S.sc.some(s => s >= 100), nd = nudge[view];
    m.querySelector('#ppSplitIn').innerHTML = `
      <div style="font-size:13px;color:var(--mid)"><b style="color:var(--dark)">Trascina le linee rosse</b> (o tocca la pianta) dove finisce una copia del negozio e comincia l'altra: si agganciano ai muri. Ogni espositore prende il colore della sua proposta.</div>
      ${ppSplitCutSVG(S, files ? -1 : ref)}
      ${bad ? '<div style="color:#b0101a;font-size:12.5px;font-weight:700">Una linea passa sopra un espositore: va nella proposta dove c\'è il suo centro.</div>' : ''}
      <div style="display:flex;gap:10px 22px;flex-wrap:wrap">
        <div><div class="sch-t">Parti</div><div class="roomtabs">${[2, 3, 4].map(n => `<button class="${n === S.N ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}</div></div>
        <div><div class="sch-t">Come le vuoi</div><div class="roomtabs"><button class="${files ? '' : 'on'}" data-f="0">Proposte nello stesso negozio</button><button class="${files ? 'on' : ''}" data-f="1">Negozi separati</button></div></div>
        ${files ? '' : `<div><div class="sch-t">Muri da tenere (il negozio che resta)</div><div class="roomtabs">${S.parts.map((p, k) => `<button class="${k === ref ? 'on' : ''}" data-r="${k}">Proposta ${k + 1}</button>`).join('')}</div></div>`}</div>
      <div style="font-size:12.5px;color:var(--mid)">${files
        ? `<b style="color:var(--dark)">Negozi separati:</b> «${esc(room.name)}» intero resta com'è. Faccio ${S.N} negozi nuovi, ${S.parts.map((p, k) => `«Proposta ${k + 1} · ${esc(room.name)}»`).join(', ')}: ognuno con i suoi muri, porte, espositori, luci e scatti. Ognuno ha il suo PDF.`
        : `<b style="color:var(--dark)">Proposte nello stesso negozio:</b> resta un negozio solo con i muri scelti, e in alto nel 3D passi da una proposta all'altra.`}</div>
      <div class="sch-t">Come viene ogni proposta</div>
      <div class="roomtabs">${S.parts.map((p, k) => `<button class="${k === view ? 'on' : ''}" data-v="${k}"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${PP_SPLIT_COL[k % 4]};margin-right:5px"></span>Proposta ${k + 1} · ${p.items.filter(it => !isUpper(it)).length} espositori</button>`).join('')}</div>
      ${ppSplitResSVG(S, files ? view : ref, sh, view)}
      <div style="display:${files ? 'none' : 'flex'};gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px">Se gli espositori non sono al loro posto, spostali:
        ${[['←', -10, 0], ['→', 10, 0], ['↑', 0, -10], ['↓', 0, 10]].map(([t, a, b]) => `<button class="btn" data-nd="${a},${b}" style="padding:5px 11px">${t}</button>`).join('')}
        <span style="color:var(--mid)">10 cm${nd && (nd[0] || nd[1]) ? ` · spostati di ${nd[0]}, ${nd[1]} cm <button class="btn" data-nd="0,0,1" style="padding:3px 8px">Rimetti</button>` : ''}</span></div>
      ${files ? '' : `<div class="s" style="font-size:12px;color:var(--mid)">Prima di dividere salvo una copia della pianta com'è adesso («${esc(room.name)} · prima di dividere»): con «Torna com'era» si rimette tutto come prima.</div>`}
      <button class="btn red" id="ppSplitGo" style="justify-content:center;padding:12px"><svg class="ic"><use href="#i-copy"/></svg> ${files ? `Crea ${S.N} negozi separati` : `Dividi in ${S.N} proposte`}</button>
      <button class="btn" id="ppSplitNo">Annulla</button>`;
    m.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { S = ppSplitCalc(+b.dataset.n); ref = S.N % 2 ? (S.N - 1) / 2 : 0; view = ref; nudge = {}; draw(); });
    m.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { ref = +b.dataset.r; view = ref; nudge = {}; draw(); });
    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { files = b.dataset.f === '1'; draw(); });
    m.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { view = +b.dataset.v; draw(); });
    m.querySelectorAll('[data-nd]').forEach(b => b.onclick = () => { const [a, c, z] = b.dataset.nd.split(',').map(Number), o = nudge[view] || [0, 0]; nudge[view] = z ? [0, 0] : [o[0] + a, o[1] + c]; draw(); });
    m.querySelector('#ppSplitNo').onclick = () => m.remove();
    m.querySelector('#ppSplitGo').onclick = () => { m.remove(); if (files) ppSplitFiles(S); else ppSplitDo(S, ref, nudge); };
    // linee da trascinare; un tocco sulla pianta porta lì la linea più vicina
    const svg = m.querySelector('#ppCutSvg');
    const at = ev => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return X ? q.x : q.y; };
    svg.addEventListener('pointerdown', e => {
      e.preventDefault();
      const g = e.target.closest('.ppcut'), v0 = at(e);
      const i = g ? +g.dataset.i : S.cuts.reduce((b, c, j) => Math.abs(c - v0) < Math.abs(S.cuts[b] - v0) ? j : b, 0);
      const el = svg.querySelector(`.ppcut[data-i="${i}"]`); if (!el) return;
      let c = place(i, v0);
      const show = () => el.setAttribute('transform', X ? `translate(${c - S.cuts[i]},0)` : `translate(0,${c - S.cuts[i]})`);
      show(); svg.setPointerCapture(e.pointerId);
      const move = ev => { c = place(i, at(ev)); show(); };
      const up = () => {
        svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up);
        const cs = S.cuts.slice(); cs[i] = c; S = ppSplitCalc(S.N, cs); draw();
      };
      svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    });
  };
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  draw();
}
function ppSplitDo(S, ref, nudge = {}) {
  const P = room.plan, R = S.parts[ref], cl = v => JSON.parse(JSON.stringify(v)), sh = ppSplitShifts(S, ref, nudge);
  // copia di sicurezza: la pianta com'era (tra le ambientazioni, non nella sala mostra)
  const b = cl(room); b.id = uid(); b.name = room.name + ' · prima di dividere'; b.upd = b.created = Date.now();
  delete b.showroom; delete b.order; delete b.props; delete b.propCur; b.splitOf = room.id; b.items.forEach(it => { it.id = uid(); });
  scenes[b.id] = b;
  const kept = new Map(R.walls.map(w => [w.id, w]));
  const onW = l => l.map(d => { const w = kept.get(d.wall); if (!w) return null; const c = d.c - (w._ta || 0), len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1); return c > 0 && c < len ? Object.assign({}, d, { c }) : null; }).filter(Boolean);
  const doors = onW(P.doors), pics = onW(P.pics || []);   // porte, finestre e quadri dei muri che restano
  const mv = ([dx, dz]) => o => { ['x', 'x1', 'x2', 'tx'].forEach(k => { if (o[k] != null) o[k] += dx; }); ['z', 'z1', 'z2', 'tz'].forEach(k => { if (o[k] != null) o[k] += dz; }); };
  const props = S.parts.map((p, k) => {
    const f = mv(sh[k]), d = { items: cl(p.items), texts: cl(p.texts), lights: cl(p.lights), shots: cl(p.shots) };
    d.items.forEach(f); d.texts.forEach(f); d.lights.forEach(f); d.shots.forEach(s => { if (!s.o) f(s); });
    if (P.amb) d.amb = cl(P.amb);
    return { id: uid(), name: 'Proposta ' + (k + 1), d };
  });
  P.walls = R.walls.map(w => { const x = Object.assign({}, w); delete x._ta; return x; });
  P.doors = doors; P.pics = pics; P.cols = cl(R.cols); P.stairs = cl(R.stairs);
  room.props = props; room.propCur = props[ref].id; ppPropPut(props[ref].d); delete props[ref].d;
  roomModels = {}; plInfo = null; plStatic = null; plUndo = []; plRedo = []; plLastWalk = null; cam.walk = null; cam.focus = null;
  Object.assign(cam, PLAN_VIEWS.persp, { zoom: 1, px: 0, pz: 0 });
  plCommit(); saveScenes(); plPropsRefresh();
  requestAnimationFrame(() => { planFit(true); applyCam(); });
  toast(`Fatto: ${S.N} proposte dello stesso negozio. In alto a sinistra nel 3D passi dall'una all'altra. Se non va, «Torna com'era»`, 6000);
}
/* ── negozi separati: il negozio intero resta com'è; ogni parte diventa un negozio nuovo («Proposta 1 · Negozio»…) con i
   suoi muri (i pezzi tagliati), porte, colonne, scale, espositori, scritte, luci e scatti, riportato all'origine. Stessa
   altezza, luce e pavimento, piantina sotto; nella sala mostra dopo le stanze che ci sono, se lo era quello intero ── */
async function ppSplitFiles(S) {
  const P = room.plan, cl = v => JSON.parse(JSON.stringify(v)), made = [], n0 = room.showroom ? showRooms(room.client).length : 0, t = Date.now();
  S.parts.forEach((p, k) => {
    const kept = new Map(p.walls.map(w => [w.id, w]));
    const onW = l => l.map(d => { const w = kept.get(d.wall); if (!w) return null; const c = d.c - (w._ta || 0), len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1); return c > 0 && c < len ? Object.assign({}, d, { c }) : null; }).filter(Boolean);
    const doors = onW(P.doors), pics = onW(P.pics || []);
    const s = cl(room);
    ['props', 'propCur', 'splitOf', 'order'].forEach(x => { delete s[x]; });
    Object.assign(s, { id: uid(), name: `Proposta ${k + 1} · ${room.name}`, created: t + k, upd: t + k, items: cl(p.items) });
    s.items.forEach(it => { it.id = uid(); });
    Object.assign(s.plan, { walls: p.walls.map(w => { const x = Object.assign({}, w); delete x._ta; return x; }), doors: cl(doors), pics: cl(pics), cols: cl(p.cols), stairs: cl(p.stairs),
      texts: cl(p.texts), lights: cl(p.lights), shots: cl(p.shots) });
    delete s.plan.dist;   // le distanze scelte valgono per gli espositori di prima (gli id cambiano)
    if (s.showroom) s.order = n0 + k;
    plNormalize(s);
    scenes[s.id] = s; made.push(s);
  });
  saveScenes();
  if (await ask(`Fatto: ${made.length} negozi nuovi, ${made.map(s => `«${s.name}»`).join(', ')}.\n\n«${room.name}» intero è rimasto com'è. Li trovi nella pagina del cliente, ${room.showroom ? 'nella Sala mostra' : 'tra le ambientazioni'}.`, { ok: `Apri la ${made[0].name.split(' · ')[0]}` }))
    go('#/ambiente/' + made[0].id);
}
/* ── tornare a com'era prima di dividere: la copia di sicurezza torna al posto della pianta (stesso nome, sala mostra, ordine) ── */
function plSplitBak(r = room) {
  if (!r || !r.plan) return null;
  const all = Object.values(scenes).filter(s => s !== r && s.plan && s.client === r.client && (s.splitOf === r.id || / · prima di dividere$/.test(s.name)));
  const free = all.filter(s => !s.splitOf);   // copie fatte prima che ricordassero la pianta: per nome, o l'unica se questa pianta è stata divisa (ha le proposte)
  return all.find(s => s.splitOf === r.id) || free.find(s => s.name === r.name + ' · prima di dividere') || (free.length === 1 && r.props && r.props.length > 1 ? free[0] : null);
}
async function plSplitUndo(rid) {
  const r = rid ? scenes[rid] : room, b = plSplitBak(r); if (!r || !b) return say('Non trovo la copia della pianta di prima di dividere.');
  if (!await ask(`Tornare al negozio «${r.name}» com'era prima di dividerlo?\n\nTornano i muri e tutti gli espositori com'erano (${b.items.length} espositori); le proposte si tolgono.`, { ok: 'Torna com\'era' })) return;
  const open = r === room;
  if (open) ppPropLeave();
  const keep = { id: r.id, name: r.name, client: r.client, showroom: r.showroom, order: r.order, created: r.created }, x = JSON.parse(JSON.stringify(b));
  Object.keys(r).forEach(k => delete r[k]);
  Object.assign(r, x, keep, { upd: Date.now() });
  ['splitOf', 'props', 'propCur'].forEach(k => delete r[k]);
  if (!keep.showroom) delete r.showroom; if (keep.order == null) delete r.order;
  delete scenes[b.id]; saveScenes();
  if (open) {
    roomSel = null; roomModels = {}; plUndo = []; plRedo = []; plStatic = null; plInfo = null; plLastWalk = null; plRoomId = null; cam.walk = null; cam.focus = null;
    openRoom(r.id, roomMode);
    requestAnimationFrame(() => { if (window.planFit) planFit(true); applyCam(); });
  } else if (window.renderClient && document.body.dataset.view !== 'room') renderClient(r.client);
  toast(`«${r.name}» è tornato com'era prima di dividerlo`, 5000);
}
/* dove sono gli espositori: nome della proposta, per gli elenchi (cliente e stanza) */
function plPropWhere(cid, only) {
  const m = new Map();
  Object.values(scenes).forEach(s => {
    if (s.client !== cid || !s.plan || !s.props || s.props.length < 2 || (only && s !== only)) return;
    s.props.forEach(p => {
      if (only && p.id === s.propCur) return;
      (p.id === s.propCur ? s.items : (p.d && p.d.items) || []).forEach(it => { if (!it.comp) return; const a = m.get(it.comp) || []; if (!a.includes(p.name)) a.push(p.name); m.set(it.comp, a); });
    });
  });
  return m;
}

/* ── che cosa c'è nel negozio ── */
const ppMain = () => room.items.filter(it => !isUpper(it) && DISP[it.disp]);
const ppSwings = () => ppMain().filter(it => DISP[it.disp].mode === 'swing' && comps[it.comp] && DISP[it.disp].geo && DISP[it.disp].geo.ext);
function ppBoxes() {   // in giro dall'ingresso, come le tappe del tour; un box messo due volte, una pagina sola
  const order = window.tourStops ? tourStops().map(s => s.it) : ppMain();
  return [...new Map(propBoxes(order.filter(it => DISP[it.disp].mode === 'box').map(it => comps[it.comp])).map(c => [c.id, c])).values()];
}

/* ── finestra prima del PDF: nome in copertina, proposte e pagine ── */
function ppCountOf(items) {
  const main = items.filter(it => !isUpper(it) && DISP[it.disp]), bxs = main.filter(it => DISP[it.disp].mode === 'box');
  return { n: main.length - bxs.length, b: bxs.length,
    sw: main.filter(it => DISP[it.disp].mode === 'swing' && comps[it.comp] && DISP[it.disp].geo && DISP[it.disp].geo.ext).length,
    bx: new Set(propBoxes(bxs.map(it => comps[it.comp])).map(c => c.id)).size };
}
const ppCountTxt = k => [k.n ? `${k.n} espositor${k.n === 1 ? 'e' : 'i'}` : '', k.b ? `${k.b} box` : ''].filter(Boolean).join(' · ') || 'vuota';
function plPropAsk() {
  if (!room || !room.plan) return;
  if (window.TOUR && TOUR.on) tourEnd();
  const o = Object.assign({ plan: 1, dist: 1, top: 1, list: 1, prod: 1, cmp: 1, views: 1, real: 1, swing: 1, box: 1, full: 0, sint: 0, dw: 1 }, ui.propPl || {});
  const P = plProps(), multi = !!(P && P.length > 1), cnt = (multi ? P.map(ppPropItems) : [room.items]).map(ppCountOf);
  const nsw = Math.max(...cnt.map(k => k.sw)), nbx = Math.max(...cnt.map(k => k.bx)), S = room.plan.shots || [], cl = clients[room.client];
  const row = (k, t, d, off) => `<label class="sch-one"${off ? ' style="opacity:.45"' : ''}><input type="checkbox" data-k="${k}"${o[k] && !off ? ' checked' : ''}${off ? ' disabled' : ''}>
    <span><b>${t}</b><br><small>${d}</small></span></label>`;
  let m = document.getElementById('ppAsk'); if (m) m.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="modal open" id="ppAsk" style="z-index:280"><div class="mbox" style="max-width:480px;width:calc(100vw - 32px)">
    <div class="mhead"><h3><svg class="ic"><use href="#i-clipboard"/></svg> Proposta PDF · ${esc(room.name)}</h3></div>
    <div style="padding:6px 18px 18px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 120px);overflow:auto">
      <div class="sch-t">Nome in copertina</div>
      <input class="pp-who" id="ppWho" value="${esc(cl ? cl.name : room.name)}">
      ${multi ? `<div class="sch-t">Quale proposta</div>
        ${P.map((p, i) => `<label class="sch-one"><input type="radio" name="ppWhich" value="${p.id}"${p.id === ppPropCur().id ? ' checked' : ''}><span><b>${esc(p.name)}${p.id === ppPropCur().id ? ' · quella aperta' : ''}</b><br><small>${ppCountTxt(cnt[i])}</small></span></label>`).join('')}
        <label class="sch-one"><input type="radio" name="ppWhich" value="*"><span><b>Tutte e ${P.length} in un PDF solo</b><br><small>${RGL_PHONE ? 'Sul telefono è pesante: meglio una alla volta' : 'Una dopo l\'altra, ognuna con la sua pagina d\'inizio'}</small></span></label>
        <label class="sch-one"><input type="radio" name="ppWhich" value="cmp"><span><b>Solo il confronto tra le proposte</b><br><small>La copertina e le proposte una accanto all'altra: leggero, va bene anche sul telefono</small></span></label>` : ''}
      <div class="sch-t">Tipo di proposta</div>
      <div class="roomtabs"><button data-sint="0" class="${o.sint ? '' : 'on'}">Completa</button><button data-sint="1" class="${o.sint ? 'on' : ''}">Sintetica</button></div>
      <small id="ppSintTxt" style="color:var(--mid);font-size:12px;line-height:1.4"></small>
      <div class="sch-t">Pagine</div>
      ${row('plan', 'Pianta con le misure', "Dall'alto, con le misure dei muri da muro a muro e l'altezza del soffitto")}
      ${row('dist', 'Pianta con le distanze', 'Le distanze tra un box e l\'altro, tra gli espositori e dai muri, più le misure dei muri')}
      <div class="roomtabs" style="margin:-4px 0 0 30px"><button data-dw="1" class="${o.dw !== 0 ? 'on' : ''}">Anche dai muri</button><button data-dw="0" class="${o.dw === 0 ? 'on' : ''}">Solo tra box ed espositori</button></div>
      ${row('top', "Vista dall'alto con i nomi", 'In prospettiva, con il nome di ogni espositore e di ogni box')}
      ${row('list', 'Elenco espositori con i numeri', 'Un numero su ogni espositore e box nella pianta e nella vista dall\'alto; la tabella con nome, modello, codice d\'ordine, misure L × P × H e il riepilogo delle quantità')}
      ${row('prod', 'Prodotti esposti', 'Tutte le serie e i colori, con la foto, il codice e in quale espositore stanno')}
      ${multi ? row('cmp', 'Confronto tra le proposte', 'Dopo la copertina: le proposte una accanto all\'altra, con la piantina, quanti espositori e box, campioni, serie e spazio a terra') : ''}
      ${row('views', 'Viste 3D', multi ? "Le viste scelte in ogni proposta; senza, fino a 5 viste da dentro il negozio, all'altezza degli occhi" : S.length ? (S.length === 1 ? 'La vista che hai scelto' : `Le ${S.length} viste che hai scelto, una per pagina`) : "Fino a 5 viste da dentro il negozio, all'altezza degli occhi, da dove si vede il davanti dei box (le tue: «Aggiungi questa vista» nel 3D o nel tour)")}
      ${row('real', 'Viste realistiche', `Come foto vere: bordi lisci, ombre morbide, luce calibrata e il soffitto. Ci mette di più (circa ${RGL_PHONE ? 8 : 5} secondi per vista)`)}
      ${row('swing', nsw > 1 || multi ? 'Girevoli aperti' : 'Girevole aperto', nsw ? (multi ? 'La pianta con i girevoli aperti e quanto spazio prendono' : `La pianta con ${nsw > 1 ? `i ${nsw} girevoli aperti` : 'il girevole aperto'} e quanto spazio prende${nsw > 1 ? 'no' : ''}`) : 'Nel negozio non ci sono girevoli', !nsw)}
      ${row('box', 'Box con i prodotti', nbx ? (multi ? "I box di ogni proposta: render con i numeri sulle superfici e l'elenco dei prodotti (un box uguale in più proposte, una volta sola)" : `${nbx === 1 ? 'Il box' : `I ${nbx} box`}: render con i numeri sulle superfici e l'elenco dei prodotti`) : 'Nel negozio non ci sono box con i materiali', !nbx)}
      ${row('full', 'Box: anche viste e misure', 'Per ogni box altre 3 pagine: viste, pianta e vista frontale con le quote', !nbx)}
      <button class="btn red" id="ppGo" style="justify-content:center;padding:12px"><svg class="ic"><use href="#i-download"/></svg> Crea il PDF</button>
      <button class="btn" id="ppNo">Annulla</button></div></div></div>`);
  m = document.getElementById('ppAsk');
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  // sintetica: poche pagine (pianta con le distanze, vista dall'alto, 3 viste, i box due per pagina); completa: tutto
  let sint = !!o.sint;
  const sintTxt = () => { m.querySelector('#ppSintTxt').textContent = sint
    ? `Poche pagine: pianta con le misure e le distanze, vista dall'alto con i nomi, ${S.length ? 'le viste scelte' : '3 viste 3D'} e i box due per pagina con i prodotti.`
    : 'Tutte le pagine, come i progetti dell\'ufficio tecnico: ogni box nella sua pagina.'; };
  const setK = (k, v) => { const i = m.querySelector(`input[data-k="${k}"]`); if (i && !i.disabled) i.checked = !!v; };
  // nella sintetica i box sono due per pagina: «anche viste e misure» non c'è (spento, la scelta resta per la completa)
  const fullI = m.querySelector('input[data-k="full"]'), fullOff = !fullI || fullI.disabled;
  const fullSet = () => { if (fullOff) return; fullI.disabled = sint; fullI.closest('label').style.opacity = sint ? '.45' : ''; fullI.checked = !sint && !!o.full; };
  m.querySelectorAll('[data-sint]').forEach(b => b.onclick = () => {
    sint = b.dataset.sint === '1'; m.querySelectorAll('[data-sint]').forEach(x => x.classList.toggle('on', x === b));
    fullSet();
    Object.entries(sint ? { plan: 0, dist: 1, top: 1, list: 1, prod: 0, cmp: 1, views: 1, swing: 0, box: 1 } : { plan: 1, dist: 1, top: 1, list: 1, prod: 1, cmp: 1, views: 1, swing: 1, box: 1 }).forEach(([k, v]) => setK(k, v));
    sintTxt();
  });
  fullSet(); sintTxt();
  // distanze: anche dai muri, o solo tra box ed espositori
  let dw = o.dw === 0 ? 0 : 1;
  m.querySelectorAll('[data-dw]').forEach(b => b.onclick = () => { dw = +b.dataset.dw; m.querySelectorAll('[data-dw]').forEach(x => x.classList.toggle('on', x === b)); });
  m.querySelector('#ppNo').onclick = () => m.remove();
  m.querySelector('#ppGo').onclick = () => {
    const which = (m.querySelector('input[name="ppWhich"]:checked') || {}).value, cmpOnly = multi && which === 'cmp', props = !multi || cmpOnly ? [] : which === '*' ? P.map(p => p.id) : which ? [which] : [];
    if (multi && !props.length && !cmpOnly) return toast('Scegli una proposta');
    const c = { sint: sint ? 1 : 0, dw }; m.querySelectorAll('input[data-k]').forEach(i => { if (!i.disabled) c[i.dataset.k] = i.checked ? 1 : 0; });
    ui.propPl = Object.assign({}, ui.propPl || {}, c); saveUI();
    const who = m.querySelector('#ppWho').value.trim(), x = Object.assign({}, o, c);
    m.remove();
    plPropExport(Object.assign(x, { who, props, cmpOnly, swing: !!(nsw && x.swing), box: !!(nbx && x.box), full: !!(nbx && x.box && x.full && !x.sint) }));
  };
}

/* ── telecamera per le foto ── */
/* la vista 3D grande per un momento, con le proporzioni del riquadro della pagina (dietro al messaggio); sul telefono più piccola, per la memoria */
function ppBox(box, aspect) {
  const L = RGL_PHONE ? 1150 : 1400, W = Math.round(aspect >= 1 ? L : L * aspect), H = Math.round(aspect >= 1 ? L / aspect : L);
  Object.assign(box.style, { position: 'fixed', left: '0px', top: '0px', width: W + 'px', height: H + 'px', flex: 'none', zIndex: '590', maxWidth: 'none', maxHeight: 'none', minHeight: '0px' });
  return { W, H };
}
/* dall'alto davanti al negozio, inclinata di phi gradi (90 = dritta giù); f = obiettivo (8: quasi senza prospettiva) */
const ppOver = (phi, f, cut, B) => R => { const p = phi * Math.PI / 180, b = B || ppRoomB(); return { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 + R * Math.cos(p), y: R * Math.sin(p), yaw: 0, pitch: -phi, f, cut }; };
const ppRoomB = () => ({ x0: 0, z0: 0, x1: room.w, z1: room.d });
/* dove sono gli espositori (a terra), con un margine: il gruppo che le viste inquadrano */
function ppSet(m = 30) {
  const its = room.items.filter(it => !isUpper(it)); if (!its.length) return ppRoomB();
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  its.forEach(it => { const q = extOf(it); x0 = Math.min(x0, it.x - q.hx); z0 = Math.min(z0, it.z - q.hz); x1 = Math.max(x1, it.x + q.hx); z1 = Math.max(z1, it.z + q.hz); });
  return { x0: Math.max(0, x0 - m), z0: Math.max(0, z0 - m), x1: Math.min(room.w, x1 + m), z1: Math.min(room.d, z1 + m) };
}
/* distanza che fa stare tutto il negozio nell'immagine W × H (margini mx, my in frazione): stessi calcoli del 3D (planCam) */
function ppFits(p, W, H, mx, my, B, top = room.h) {
  const P = Math.max(260, Math.round(H * p.f)), m = new DOMMatrix(`rotateX(${p.pitch}deg) rotateY(${p.yaw}deg)`);
  for (const x of [B.x0, B.x1]) for (const z of [B.z0, B.z1]) for (const y of [0, -top]) {
    const v = m.transformPoint(new DOMPoint(x - p.x, y + p.y, z - p.z)); if (v.z > -5) return false;
    const sx = v.x * P / -v.z + W / 2, sy = v.y * P / -v.z + H / 2;
    if (!(sx > W * mx && sx < W * (1 - mx) && sy > H * my && sy < H * (1 - my))) return false;
  }
  return true;
}
function ppFit(pose, W, H, mx, my, B = ppRoomB(), top = room.h) {
  const fits = R => ppFits(pose(R), W, H, mx, my, B, top);
  let lo = 50, hi = 400000;
  if (fits(hi)) for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  return pose(hi);
}
/* foto: telecamera al suo posto, foto delle facce arrivate, poi l'immagine grande */
/* «Viste realistiche»: come fare le foto vere (RoomGL.shotHQ) per tipo; null = foto veloci. tick: a che punto è */
let ppHQ = null;
function ppHQSet(on, tick) {
  const ph = RGL_PHONE;
  ppHQ = on ? { tick, view: { n: ph ? 6 : 14, soft: 0.1, ceil: 150, exp: 0.88, grade: 0.35, bg: 0xedebe7 },
    top: { n: ph ? 4 : 8, soft: 0.1, exp: 0.94, grade: 0.18, vig: 0, warm: false }, plan: { n: ph ? 3 : 5, soft: 0.08 } } : null;
}
async function ppSnap(pose, pts, hide, kind) {
  cam.focus = null;
  if (pose.o) { cam.walk = null; Object.assign(cam, pose.o); } else cam.walk = Object.assign({}, pose);
  applyCam();
  for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 90)); await Promise.all(Object.values(RoomGL.imgCache)); }
  const hq = kind && ppHQ && ppHQ[kind];
  return hq && RoomGL.shotHQ ? RoomGL.shotHQ(PP_PR, pts || [], hide, Object.assign({ tick: ppHQ.tick }, hq)) : RoomGL.shot(PP_PR, pts || [], hide);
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
/* distanze per la pianta con le distanze: da ogni espositore e box (a terra) in ognuna delle 4 direzioni, la cosa più vicina
   davanti alla sua faccia: un altro espositore (la distanza tra i due, una volta sola) o il muro. Accostati (meno di 3 cm) niente.
   La quota sta sulla linea tra le due facce, a metà del tratto in cui si guardano. Più le misure dei muri della pianta.
   Le scelte sono in room.plan.dist (una per proposta): hide { chiave: 1 tolta / 0 messa }, auto false = automatiche spente,
   ref { chiave: { id del box: 'floor' | 'walls' | 'back' } } da dove parte la misura sul davanti del box, add [{ id, x1, z1, x2, z2 }] le tue */
const PP_REF = [['floor', 'Pavimento'], ['walls', 'Pareti laterali'], ['back', 'Parete di fondo']];
// box girato dritto: verso dove guarda il davanti e le facce che si possono scegliere (coordinata su quell'asse)
function ppBoxFaces(it) {
  const d = DISP[it.disp], c = comps[it.comp]; if (!d || d.mode !== 'box' || !c) return null;
  const rot = it.rot || 0; if (Math.abs(rot / 90 - Math.round(rot / 90)) > 0.01) return null;
  const m = roomModels[it.id] || (roomModels[it.id] = roomModel(it)), b = boxOf(c), t = BOX_T, back = -m.P / 2, r = rot * Math.PI / 180;
  const dx = Math.round(Math.sin(r)), dz = Math.round(Math.cos(r)), c0 = dx ? it.x : it.z, sg = dx || dz, at = lz => c0 + sg * lz, f = {};
  if (boxHas(c, 1)) f.floor = at(back + t + b.P);
  const wl = boxHas(c, 2), wr = boxHas(c, 3); if (wl || wr) f.walls = at(back + t + Math.max(wl ? b.P2 : 0, wr ? b.P3 : 0));
  f.back = at(back + t);
  return { dx, dz, f };
}
const ppItemName = it => { const c = comps[it.comp], d = DISP[it.disp]; return (c && c.name) || (d && d.name) || 'Espositore'; };
// dal punto (px, pz) nella direzione (dx, dz): quanto manca alla faccia del muro più vicino
function ppWallAt(px, pz, dx, dz) {
  let best = Infinity;
  room.plan.walls.forEach(w => {
    const ex = w.x2 - w.x1, ez = w.z2 - w.z1, den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) {   // muro nel verso della quota: se ci si va dentro, conta la sua testa
      const L = Math.hypot(ex, ez) || 1; if (Math.abs((px - w.x1) * ez - (pz - w.z1) * ex) / L > w.t / 2 + 0.5) return;
      [[w.x1, w.z1], [w.x2, w.z2]].forEach(([x, z]) => { const f = (x - px) * dx + (z - pz) * dz; if (f > -1 && f < best) best = f; });
      return;
    }
    const t = ((w.x1 - px) * ez - (w.z1 - pz) * ex) / den, u = ((w.x1 - px) * dz - (w.z1 - pz) * dx) / den;
    if (u < -0.001 || u > 1.001) return;
    const cos = Math.abs(-dx * ez + dz * ex) / (Math.hypot(ex, ez) || 1), f = t - w.t / 2 / Math.max(0.2, cos);
    if (f > -1 && f < best) best = f;
  });
  return best;
}
/* tutte le distanze: { k chiave, X sull'asse x, dir verso (da ends[0] a ends[1] o al muro), a, b punti, v cm,
   off tolta, u tua (due punti), p scelta da te tra due cose, ends: [{ id, name, refs (scelte possibili), ref, cur }] } */
// gli espositori a terra col loro ingombro (e i box con le facce del davanti) e le scelte della proposta
function ppDistCtx() {
  const S = room.plan.dist || {}, B = room.items.filter(it => !isUpper(it)).map(it => { const q = extOf(it); return { it, id: it.id, x0: it.x - q.hx, x1: it.x + q.hx, z0: it.z - q.hz, z1: it.z + q.hz, bf: ppBoxFaces(it) }; });
  return { S, B, by: new Map(B.map(o => [o.id, o])), REF: S.ref || {}, hide: S.hide || {} };
}
const ppOuter = (o, dx, dz) => dx > 0 ? o.x1 : dx < 0 ? o.x0 : dz > 0 ? o.z1 : o.z0;
// l'estremità sull'espositore o: la faccia verso (dx, dz); sul davanti di un box quella scelta
function ppDistEnd(o, dx, dz, rf) {
  const fr = o.bf && o.bf.dx === dx && o.bf.dz === dz ? o.bf : null, refs = fr ? PP_REF.filter(([k]) => fr.f[k] != null).map(([k]) => k) : [];
  const ref = rf && refs.includes(rf[o.id]) ? rf[o.id] : null, out = ppOuter(o, dx, dz);
  return { id: o.id, name: ppItemName(o.it), refs, ref, cur: ref || refs.find(k => Math.abs(fr.f[k] - out) < 0.6) || null, c: ref ? fr.f[ref] : out };
}
/* la distanza di una chiave: tra due espositori «idA|idBx» (id in ordine, x o z l'asse) o dall'espositore al muro «id|w10»
   (verso +x; w-10 -x, w01 +z, w0-1 -z). m: dove passa la linea di traverso (se no a metà del tratto che hanno in comune) */
function ppDistOf(C, k, m) {
  const [ia, r] = k.split('|'), A = C.by.get(ia); if (r == null || !A) return null;
  const rf = C.REF[k];
  if (r[0] === 'w' && !C.by.has(r.slice(0, -1))) {
    const q = r.slice(1).match(/^(-?\d)(-?\d)$/); if (!q) return null;
    const dx = +q[1], dz = +q[2], X = dx !== 0, e1 = ppDistEnd(A, dx, dz, rf), c = m != null ? m : X ? (A.z0 + A.z1) / 2 : (A.x0 + A.x1) / 2;
    const wd = X ? ppWallAt(e1.c, c, dx, 0) : ppWallAt(c, e1.c, 0, dz); if (!(wd < 3000)) return null;
    const c2 = e1.c + (X ? dx : dz) * wd;
    return { k, X, w: true, dir: [dx, dz], a: X ? { x: e1.c, z: c } : { x: c, z: e1.c }, b: X ? { x: c2, z: c } : { x: c, z: c2 }, v: wd, ends: [e1] };
  }
  const Bo = C.by.get(r.slice(0, -1)), X = r.slice(-1) === 'x'; if (!Bo) return null;
  const s = Math.sign(X ? Bo.x0 + Bo.x1 - A.x0 - A.x1 : Bo.z0 + Bo.z1 - A.z0 - A.z1) || 1, dx = X ? s : 0, dz = X ? 0 : s;
  const e1 = ppDistEnd(A, dx, dz, rf), e2 = ppDistEnd(Bo, -dx, -dz, rf);
  const lo = Math.max(X ? A.z0 : A.x0, X ? Bo.z0 : Bo.x0), hi = Math.min(X ? A.z1 : A.x1, X ? Bo.z1 : Bo.x1);
  const mm = m != null ? m : (lo + hi) / 2;   // non sono uno di fronte all'altro: a metà dello spazio tra i due
  // linee di richiamo (tratteggiate) dove la misura non tocca l'espositore
  const ext = [];
  [[A, e1], [Bo, e2]].forEach(([o, e]) => { const l = X ? o.z0 : o.x0, h = X ? o.z1 : o.x1, c = Math.max(l, Math.min(h, mm));
    if (Math.abs(c - mm) > 0.5) ext.push(X ? [{ x: e.c, z: c }, { x: e.c, z: mm }] : [{ x: c, z: e.c }, { x: mm, z: e.c }]); });
  return { k, X, dir: [dx, dz], a: X ? { x: e1.c, z: mm } : { x: mm, z: e1.c }, b: X ? { x: e2.c, z: mm } : { x: mm, z: e2.c }, v: (e2.c - e1.c) * s, ends: [e1, e2], ext };
}
// la chiave tra due espositori: l'asse dove sono più staccati (uno accanto all'altro → x, uno davanti all'altro → z)
function ppDistKey(ia, ib) {
  const C = ppDistCtx(), A = C.by.get(ia), B = C.by.get(ib); if (!A || !B) return null;
  const gx = Math.max(B.x0 - A.x1, A.x0 - B.x1), gz = Math.max(B.z0 - A.z1, A.z0 - B.z1);
  const X = gx > -1 || gz > -1 ? gx >= gz : Math.abs(B.x0 + B.x1 - A.x0 - A.x1) >= Math.abs(B.z0 + B.z1 - A.z0 - A.z1);
  return [ia, ib].sort().join('|') + (X ? 'x' : 'z');
}
// nel PDF le distanze dai muri sì o no (scelta della Proposta PDF, uguale per tutti i negozi)
const ppNoWall = () => !!(ui.propPl && ui.propPl.dw === 0);
function ppDistList() {
  const C = ppDistCtx(), { S, B, hide } = C, MIN = 3, seen = new Set(), span = new Set(), keys = [], out = [];
  const noWall = ppNoWall();   // proposta «solo tra box ed espositori»: niente misure dai muri
  const isOff = k => k in hide ? !!hide[k] : S.auto === false;
  B.forEach(a => {
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
      const X = dx !== 0, face = ppOuter(a, dx, dz), lo = X ? a.z0 : a.x0, hi = X ? a.z1 : a.x1;
      let near = null, gap = Infinity;
      B.forEach(b => {
        if (b === a) return;
        const blo = X ? b.z0 : b.x0, bhi = X ? b.z1 : b.x1, ov = Math.min(hi, bhi) - Math.max(lo, blo); if (ov < 5) return;
        const g = X ? (dx > 0 ? b.x0 - face : face - b.x1) : (dz > 0 ? b.z0 - face : face - b.z1);
        if (g >= -1 && g < gap) { gap = g; near = { b, m: (Math.max(lo, blo) + Math.min(hi, bhi)) / 2 }; }
      });
      const c = (lo + hi) / 2, wd = X ? ppWallAt(face, c, dx, 0) : ppWallAt(c, face, 0, dz);
      if (near && gap <= wd) {
        const k = [a.id, near.b.id].sort().join('|') + (X ? 'x' : 'z'); if (gap < MIN || seen.has(k)) return; seen.add(k);
        keys.push([k, near.m]);
      } else if (wd >= MIN && wd < 3000) keys.push([`${a.id}|w${dx}${dz}`, c]);
    });
  });
  // la stessa misura (stesso tratto sullo stesso asse) una volta sola: espositori in fila contro un muro ne hanno una
  keys.forEach(([k, m]) => {
    const d = ppDistOf(C, k, m); if (!d) return; d.off = isOff(k) || !!(d.w && noWall);
    const c1 = d.X ? d.a.x : d.a.z, c2 = d.X ? d.b.x : d.b.z, sk = (d.X ? 'x' : 'z') + Math.round(Math.min(c1, c2) / 4) + ',' + Math.round(Math.max(c1, c2) / 4);
    if (!d.off) { if (span.has(sk)) return; span.add(sk); }
    out.push(d);
  });
  // senza i muri: chi è rimasto senza misure prende quella dall'espositore più vicino (anche di sbieco, con le linee di richiamo)
  if (noWall) B.forEach(a => {
    if (out.some(d => !d.off && d.ends.some(e => e.id === a.id))) return;
    let best = null;
    B.forEach(b => { if (b === a) return; const g = Math.max(b.x0 - a.x1, a.x0 - b.x1, b.z0 - a.z1, a.z0 - b.z1); if (g > -1 && (!best || g < best.g)) best = { b, g }; });
    if (!best) return;
    const gx = Math.max(best.b.x0 - a.x1, a.x0 - best.b.x1), gz = Math.max(best.b.z0 - a.z1, a.z0 - best.b.z1);
    const k = [a.id, best.b.id].sort().join('|') + (gx >= gz ? 'x' : 'z'); if (out.some(d => d.k === k)) return;
    const d = ppDistOf(C, k); if (!d || d.v < MIN) return; d.off = isOff(k); out.push(d);
  });
  // quelle scelte da te tra due cose (anche se non sono vicine)
  (S.pairs || []).forEach(k => { if (out.some(d => d.k === k)) return; const d = ppDistOf(C, k); if (!d) return; d.p = true; d.off = !!hide[k] || !!(d.w && noWall); out.push(d); });
  (S.add || []).forEach(d => { const k = 'u:' + d.id; out.push({ k, u: true, a: { x: d.x1, z: d.z1 }, b: { x: d.x2, z: d.z2 }, v: Math.hypot(d.x2 - d.x1, d.z2 - d.z1), off: !!hide[k], ends: [] }); });
  return out;
}
function ppDistMarks() {
  const mk = ppPlanMarks(), add = (x, z) => mk.pts.push([x, 0, z]) - 1;
  mk.ext = [];
  ppDistList().forEach(d => { if (d.off || d.v < 0.5) return;
    mk.dims.push({ a: add(d.a.x, d.a.z), b: add(d.b.x, d.b.z), out: add(d.a.x, d.a.z), v: Math.round(d.v * 10) / 10, gap: 1 });
    (d.ext || []).forEach(([p, q]) => mk.ext.push([add(p.x, p.z), add(q.x, q.z)])); });
  return mk;
}
/* box della proposta sintetica: due per pagina, il render con i numeri e sotto il nome e i prodotti */
function ppBoxMini(D, list, shots) {
  const { pdf } = D;
  for (let j = 0; j < list.length; j += 2) {
    const two = list.slice(j, j + 2);
    D.head(two.length > 1 ? 'BOX' : propBoxTitle(two[0], propProducts(two[0])).title, two.length > 1 ? null : two[0]);
    two.forEach((c, q) => {
      const shot = shots[j + q], keys = propProducts(c), num = new Map(keys.map((k, i) => [k, i + 1])), { ser, title } = propBoxTitle(c, keys);
      const X = q ? 212.6 : 14.6, W = 192;
      if (shot && shot[0]) D.view(c, num, shot[0], X, 34.4, W, 160, 2.2, 7.5);
      let y = 205; D.ink(); D.font(11.5, true); const tl = pdf.splitTextToSize(title, W - 4); pdf.text(tl, X + 2, y); y += (tl.length - 1) * 4.8 + 2.6;
      pdf.setLineWidth(0.3); pdf.line(X + 2, y, X + W - 2, y); y += 5;
      const bare = t => t.toUpperCase().replace(/[^A-Z0-9]+/g, ''), sole = ser.length === 1 && bare(title).includes(bare(ser[0]));
      keys.forEach((key, i) => {
        const s = SAMPLE[key], code = (s.k || []).join('/'), rest = [sole ? '' : s.s, s.c, propFin(s), s.z].filter(Boolean).join(' ').toUpperCase();
        D.font(9.5); const ls = pdf.splitTextToSize(`${i + 1}. ${code ? code + '_ ' : ''}${rest}`, W - 6);
        if (y + ls.length * 4.2 > 272) return;
        pdf.text(ls, X + 2, y); y += ls.length * 4.2 + 0.8;
      });
    });
    D.foot();
  }
}
async function ppShotPlan(box, mk = ppPlanMarks()) {
  const { W, H } = ppBox(box, PP_PLAN[2] / PP_PLAN[3]);
  const s = await ppSnap(ppFit(ppOver(90, 8, ''), W, H, 0.1, 0.1), mk.pts, ppNoLamp, 'plan');
  if (s) s.marks = mk; return s;
}
/* i nomi: box (BOX + nome o serie) ed espositori (quelli impilati insieme, come nei progetti) */
function ppLabelItems(N) {
  const NM = ppNames(N || ppNums());   // «ESPOSITORE GIREVOLE 120×120 2», come nell'elenco
  return ppMain().map(it => {
    const d = DISP[it.disp], c = comps[it.comp], st = [it, ...stackedAbove(it)];
    let lines;
    if (d.mode === 'box') {
      // nella proposta del negozio: BOX 1, BOX 2… (lo stesso numero della pagina del box)
      const k = c ? ppBoxNo(c) : 0, keys = c && !k ? propProducts(c) : [], t = c && !k ? (keys.length ? propBoxTitle(c, keys).title : c.name.toUpperCase()) : '';
      lines = k ? ['BOX ' + k] : ['BOX', t.replace(/^BOX\b\s*/, '')].filter(Boolean);
      if (k && N && N.get(it.id) === k) return { lines, p: [it.x, 0, it.z] };   // «BOX 3», non «3. BOX 3»
    } else if (st.length === 1 && NM.get(it.id)) lines = [NM.get(it.id).toUpperCase()];
    else {
      lines = st.map(o => { const dd = DISP[o.disp]; return (dd.name + (st.length > 1 && dd.system ? (isUpper(o) ? ' superiore' : ' inferiore') : '')).toUpperCase(); });
      if (lines.length > 1) lines = lines.map(l => '-' + l);
    }
    if (N && N.get(it.id)) lines = [N.get(it.id) + '. ' + lines[0].replace(/^-/, ''), ...lines.slice(1)];
    const top = Math.max(...st.map(o => elevY(o) + ((roomModels[o.id] || (roomModels[o.id] = roomModel(o))).H || 100)));
    return { lines, p: [it.x, d.mode === 'box' ? 0 : -top, it.z] };
  });
}
/* larghezza / altezza del negozio visto dalla telecamera p in una vista W × H */
function ppSpan(p, W, H, B = ppRoomB()) {
  const P = Math.max(260, Math.round(H * p.f)), m = new DOMMatrix(`rotateX(${p.pitch}deg) rotateY(${p.yaw}deg)`), xs = [], ys = [];
  for (const x of [B.x0, B.x1]) for (const z of [B.z0, B.z1]) for (const y of [0, -room.h]) { const v = m.transformPoint(new DOMPoint(x - p.x, y + p.y, z - p.z)); xs.push(v.x * P / -v.z); ys.push(v.y * P / -v.z); }
  return (Math.max(...xs) - Math.min(...xs)) / Math.max(1, Math.max(...ys) - Math.min(...ys));
}
/* vista con i nomi: il riquadro con le proporzioni del negozio visto così, più grande possibile, e le scritte ai lati */
async function ppShotTop(box, N) {
  // negozio grande con gli espositori raccolti in una parte: si inquadra quella parte (con un po' di pavimento intorno)
  let B = ppSet(150); if ((B.x1 - B.x0) * (B.z1 - B.z0) > 0.6 * room.w * room.d) B = ppRoomB();
  const pose = ppOver(68, 0.85, 'front', B), L = ppLabelItems(N);
  let a = 1.4, A, p;
  for (let k = 0; k < 3; k++) {
    A = a >= 272 / 240 ? [74, 30 + (240 - 272 / a) / 2, 272, 272 / a] : [210 - 120 * a, 30, 240 * a, 240];
    const { W, H } = ppBox(box, A[2] / A[3]); p = ppFit(pose, W, H, 0.03, 0.03, B); a = ppSpan(p, W, H, B);
  }
  const s = await ppSnap(p, L.map(l => l.p), ppNoLamp, 'top');
  if (s) { s.labels = L; s.area = A; } return s;
}
const ppShotPose = s => s.o ? { o: s.o } : Object.assign({ x: s.x, z: s.z, y: s.y || PL_EYE, yaw: s.yaw, pitch: s.pitch || 0, f: s.f || 0.85 },
  s.cut === 'none' ? { cut: 'none' } : s.tx != null ? { cut: 'see', aimD: Math.hypot(s.tx - s.x, s.tz - s.z) } : { cut: s.cut === 'all' ? 'all' : 'out' });
/* viste 3D: quelle scelte (se la telecamera è fuori dal negozio, i muri davanti si abbassano); se no come le foto di un
   negozio vero: la telecamera dentro il negozio all'altezza degli occhi, guarda il gruppo degli espositori da più lati (grandangolo,
   più largo solo se serve per farli stare nella foto; i muri tra lei e il gruppo si abbassano, anche le pareti divisorie).
   Si scelgono le direzioni da cui si vede il davanti dei box e degli espositori, almeno 55° l'una dall'altra; se dentro non c'è
   posto, la telecamera sta fuori come nei progetti dell'ufficio tecnico */
function ppViews(A = PP_VIEW[2] / PP_VIEW[3]) {
  const S = room.plan.shots || [];
  if (S.length) return S.map(ppShotPose);
  const B = ppSet(30), cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, R = Math.PI / 180, Y = 155, W = 1000 * A, H = 1000;
  const its = room.items.filter(it => !isUpper(it)), C = [];
  const top = Math.min(room.h || 300, Math.max(130, ...its.map(it => ((roomModels[it.id] || {}).H || 150) + elevY(it))) + 35);   // fino a poco sopra gli espositori, non al soffitto
  const poly = plInfo && plInfo.poly && plInfo.poly.length > 2 ? plInfo.poly : [[0, 0], [room.w, 0], [room.w, room.d], [0, room.d]];
  const walls = room.plan.walls || [];
  const free = (x, z) => plPip(x, z, poly) && walls.every(w => plSeg(x, z, w.x1, w.z1, w.x2, w.z2).d > (w.t || 10) / 2 + 30)
    && its.every(it => { const q = extOf(it); return Math.abs(x - it.x) > q.hx + 25 || Math.abs(z - it.z) > q.hz + 25; });
  for (let a = 0; a < 360; a += 15) {
    const t = a * R, ux = Math.sin(t), uz = -Math.cos(t);
    const pose = (D, f) => ({ x: cx - ux * D, z: cz - uz * D, y: Y, yaw: a, pitch: -Math.atan2(Y - 95, Math.max(D, 150)) / R, f, cut: 'see', see: [B.x0, B.z0, B.x1, B.z1] });
    const fit = ppFit(D => pose(D, 0.8), W, H, 0.05, 0.04, B, top), Df = Math.hypot(fit.x - cx, fit.z - cz);
    let v = null, inside = true;
    for (let D = Df; D >= 100; D -= 10) if (free(cx - ux * D, cz - uz * D)) {
      if (D >= Df - 1) { v = fit; break; }
      // più vicino del necessario: obiettivo più largo quanto basta (fino a 0,68: oltre deforma troppo; allora si taglia un po')
      let lo = 0.68, hi = 0.8; if (!ppFits(pose(D, lo), W, H, 0.03, 0.02, B, top)) hi = lo;
      else for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (ppFits(pose(D, m), W, H, 0.03, 0.02, B, top)) lo = m; else hi = m; }
      v = pose(D, lo); break;
    }
    if (!v) { inside = false; v = ppFit(D => Object.assign(pose(D, 0.72), { pitch: -Math.atan2(170 - 110, D) / R, y: 170 }), W, H, 0.07, 0.02, B); }
    let sc = 0;
    its.forEach(it => { const r = (it.rot || 0) * R, L = Math.hypot(v.x - it.x, v.z - it.z) || 1; sc += Math.max(-0.3, (Math.sin(r) * (v.x - it.x) + Math.cos(r) * (v.z - it.z)) / L) * (DISP[it.disp] && DISP[it.disp].mode === 'box' ? 2 : 1); });
    const d = Math.hypot(v.x - cx, v.z - cz);
    if (!inside) sc -= Math.abs(sc) * 0.35 + 0.2;   // da fuori: solo se dentro non va
    if (d < 160) sc -= Math.abs(sc) * 0.4;         // troppo vicino: si vede poco
    C.push({ a, sc, v });
  }
  const out = [], gap = (p, q) => Math.abs(((p - q) % 360 + 540) % 360 - 180), best = Math.max(...C.map(c => c.sc));
  C.slice().sort((p, q) => q.sc - p.sc).forEach(c => { if (out.length < 5 && out.every(o => gap(o.a, c.a) >= 55) && (out.length < 2 || c.sc >= best * 0.35)) out.push(c); });
  const a0 = out[0].a;   // dalla migliore, poi in giro intorno
  return out.sort((p, q) => (p.a - a0 + 360) % 360 - (q.a - a0 + 360) % 360).map(c => c.v);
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
  try { const s = await ppSnap(ppFit(ppOver(90, 8, ''), W, H, 0.1, 0.1), mk.pts, ppNoLamp, 'plan'); if (s) s.marks = mk; return s; }
  finally { keep.reverse().forEach(([e, t, tr]) => { e.style.transform = t; e.style.transition = tr; }); }
}
/* senza 3D veloce: la pianta disegnata (muri, espositori, quote) come immagine */
async function ppPlanSVG(mk) {   // mk: le quote da mettere sopra nel PDF (allora non quelle disegnate)
  const W = Math.round(PP_PLAN[2] * 8), H = Math.round(PP_PLAN[3] * 8), bg = room.plan.bg, keep = { v: plV, sel: PLS.sel, rs: roomSel, q: PLS.quote, hide: bg && bg.hide };
  try {
    const w = Math.max(100, room.w), d = Math.max(100, room.d), s = Math.min(W * 0.84 / w, H * 0.84 / d);
    plV = { s, ox: (W - w * s) / 2, oy: (H - d * s) / 2 }; PLS.sel = null; roomSel = null; PLS.quote = !mk; if (bg) bg.hide = true;
    const pts = mk ? mk.pts.map(([x, , z]) => [(plV.ox + x * s) / W, (plV.oy + z * s) / H]) : [], NM = ppNames();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${plStaticSVG(W, H,
      { noShots: 1, name: (it, c, d) => d && d.mode === 'box' ? (c && ppBoxNo(c) ? 'Box ' + ppBoxNo(c) : '') : NM.get(it.id) || '' })}</svg>`;   // nel PDF niente telecamere; «Box 1», «Espositore girevole 120×120 2»…
    const im = await schLoadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
    return { url: cv.toDataURL('image/jpeg', 0.9), w: W, h: H, pts, marks: mk || { pts: [], dims: [], notes: [], open: [] } };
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
/* distanza dentro la pianta (tra due espositori, o dall'espositore al muro): la linea tra le due facce con le stanghette;
   la scritta lungo la linea, o se non ci sta di fianco su fondo bianco */
function ppGap(D, A, B, txt, placed = []) {
  const { pdf } = D, L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.6) return;
  let ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L; if (ux < -0.01 || (Math.abs(ux) <= 0.01 && uy > 0)) { ux = -ux; uy = -uy; }
  const nx = uy, ny = -ux;
  D.red(0.22); pdf.line(A[0], A[1], B[0], B[1]);
  [A, B].forEach(p => pdf.line(p[0] - nx * 1.1, p[1] - ny * 1.1, p[0] + nx * 1.1, p[1] + ny * 1.1));
  D.font(7.5); const tw = pdf.getTextWidth(txt), capH = 7.5 * 0.3528 * 0.72, along = tw + 2.5 <= L;
  // dove va la scritta col punto t della linea (0,5 = a metà): punto di partenza e riquadro
  const at = t => {
    const mx = A[0] + (B[0] - A[0]) * t, my = A[1] + (B[1] - A[1]) * t;
    if (along) {   // lungo la linea
      const sx = mx - ux * tw / 2 + nx * 1.1, sy = my - uy * tw / 2 + ny * 1.1, xs = [sx, sx + ux * tw, sx + nx * capH, sx + ux * tw + nx * capH], ys = [sy, sy + uy * tw, sy + ny * capH, sy + uy * tw + ny * capH];
      const x0 = Math.min(...xs), y0 = Math.min(...ys); return { sx, sy, r: [x0 - 0.5, y0 - 0.5, Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1] };
    }
    const hor = Math.abs(ux) > 0.7, x = hor ? mx - tw / 2 : mx + 1.8, y = hor ? my - 2 : my + capH / 2;   // corta: di fianco
    return { sx: x, sy: y, r: [x - 0.7, y - capH - 0.7, tw + 1.4, capH + 1.4] };
  };
  const hit = r => placed.some(q => r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && r[1] < q[1] + q[3] && q[1] < r[1] + r[3]);
  const ts = along ? [0.5, 0.35, 0.65, 0.22, 0.78] : [0.5], p = ts.map(at).find(c => !hit(c.r)) || at(0.5);
  placed.push(p.r);
  pdf.setFillColor(255, 255, 255); pdf.rect(...p.r, 'F');   // su un fondino bianco: se un'altra quota ci passa sopra si legge lo stesso
  if (along) pdf.text(txt, p.sx, p.sy, { angle: Math.atan2(-uy, ux) * 180 / Math.PI }); else pdf.text(txt, p.sx, p.sy);
}
/* scritta della pianta (es. "parete da costruire"): riquadro azzurro come nei progetti */
function ppNote(D, x, y, txt) {
  const { pdf } = D; D.font(7.5, true);
  const ls = pdf.splitTextToSize(txt.toUpperCase(), 62), w = Math.max(...ls.map(l => pdf.getTextWidth(l))) + 4, h = ls.length * 3.2 + 2.4;
  pdf.setFillColor(...(D.lux ? LX.ink : PP_CYAN)); pdf.rect(x - w / 2, y - h / 2, w, h, 'F');
  pdf.setTextColor(255, 255, 255); ls.forEach((l, i) => pdf.text(l, x, y - h / 2 + 3.6 + i * 3.2, { align: 'center' }));
}
function ppPagePlan(D, s, title, ceil) {
  const { pdf } = D;
  D.head(title);
  const g = ppImg(D, s, ...PP_PLAN), mk = s.marks || {}, P = i => [g.dx + s.pts[i][0] * g.dw, g.dy + s.pts[i][1] * g.dh];
  const dir = (a, o) => { const L = Math.hypot(o[0] - a[0], o[1] - a[1]) || 1; return [(o[0] - a[0]) / L, (o[1] - a[1]) / L]; };
  const placed = [];   // scritte delle distanze già messe: una non va sopra l'altra
  if ((mk.ext || []).length) { D.red(0.15); pdf.setLineDashPattern([1, 0.7], 0); mk.ext.forEach(([a, b]) => { const p = P(a), q = P(b); pdf.line(p[0], p[1], q[0], q[1]); }); pdf.setLineDashPattern([], 0); }
  (mk.dims || []).forEach(d => { const a = P(d.a); if (d.gap) ppGap(D, a, P(d.b), D.cm(d.v), placed); else ppDim(D, a, P(d.b), dir(a, P(d.out)), 7, D.cm(d.v)); });
  (mk.open || []).forEach(d => { const a = P(d.a); ppDim(D, a, P(d.b), dir(a, P(d.out)), 6, 'APERTO ' + D.cm(d.v)); });
  (mk.notes || []).forEach(n => ppNote(D, ...P(n.i), n.s));
  (mk.nums || []).forEach(q => {
    const [x, y] = P(q.i); pdf.setFillColor(...PROP_INK); pdf.setDrawColor(255, 255, 255); pdf.setLineWidth(0.45); pdf.circle(x, y, 3.4, 'FD');
    pdf.setTextColor(255, 255, 255); D.font(q.n > 99 ? 7.5 : 9.5, true); pdf.text(String(q.n), x, y + (q.n > 99 ? 0.95 : 1.2), { align: 'center' });
  });
  if (ceil && D.lux) { D.kicker('Altezza soffitto', 352, 42, LX.mute); D.light(15); pdf.setTextColor(...LX.ink); pdf.text('H ' + D.cm(room.h), 352, 49.5); }
  else if (ceil) { D.ink(); D.font(9.5, true); pdf.text(['ALTEZZA', 'SOFFITTO'], 352, 46); D.font(9.5); pdf.text('H ' + D.cm(room.h), 352, 54.6); }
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
      const lc = D.lux ? LX.ink : PP_PINK; pdf.setDrawColor(...lc); pdf.setFillColor(...(D.lux ? LX.acc : PP_PINK)); pdf.setLineWidth(D.lux ? 0.18 : 0.3);
      pdf.line(al === 'right' ? X + 1.8 : X - 1.8, t.ly + t.h / 2, t.x, t.y); pdf.circle(t.x, t.y, D.lux ? 0.9 : 0.75, 'F');
      if (D.lux) { pdf.setDrawColor(255, 255, 255); pdf.setLineWidth(0.25); pdf.circle(t.x, t.y, 0.9, 'S'); }
      D.ink(); D.font(8.5, true); t.ls.forEach((l, i) => pdf.text(l, X, t.ly + LH * (i + 0.78), { align: al }));
    });
  });
  D.foot();
}

/* ── numeri, elenco degli espositori, prodotti esposti, confronto tra le proposte ── */
/* numero di ogni espositore e box a terra, in fila per tipo: prima i box, poi gli espositori uguali uno dopo l'altro
   (i modelli nell'ordine in cui si incontrano), i mobili alla fine; dentro ogni tipo l'ordine delle tappe del tour */
function ppNums() {
  const order = window.tourStops ? tourStops().map(s => s.it) : ppMain(), seen = new Set(), list = [];
  [...order, ...ppMain()].forEach(it => { if (it && !seen.has(it.id)) { seen.add(it.id); list.push(it); } });
  const rank = it => { const d = DISP[it.disp]; return !d ? 1 : d.mode === 'box' ? 0 : /^mobili/i.test(d.family || '') ? 2 : 1; };
  const grp = it => { const d = DISP[it.disp]; return d ? d.name.replace(/\s*\(.*\)\s*$/, '').replace(/\s+(DX|SX)$/i, '') : ''; };
  const first = new Map(), pos = new Map(list.map((it, i) => [it.id, i]));
  list.forEach((it, i) => { const g = grp(it); if (!first.has(g)) first.set(g, i); });
  // i box già numerati (BOX 1, BOX 2… anche da una proposta prima) vanno in quell'ordine
  const bn = it => { const c = comps[it.comp]; return (PP_BXN && c && rank(it) === 0 && PP_BXN.get(ppSig(c))) || 1e9; };
  list.sort((a, b) => rank(a) - rank(b) || bn(a) - bn(b) || first.get(grp(a)) - first.get(grp(b)) || pos.get(a.id) - pos.get(b.id));
  const m = new Map(); list.forEach(it => m.set(it.id, m.size + 1));
  return m;
}
/* i numeri nella pianta: un punto al centro di ogni espositore, il pallino lo disegna la pagina */
function ppWithNums(mk, N) {
  mk.nums = [];
  ppMain().forEach(it => { const n = N.get(it.id); if (n) mk.nums.push({ i: mk.pts.push([it.x, 0, it.z]) - 1, n }); });
  return mk;
}
/* i box nella proposta del negozio: numerati BOX 1, BOX 2… in tutto il PDF (un box uguale in più proposte ha lo stesso numero) */
let PP_BXN = null;
const ppBoxNo = c => { if (!PP_BXN || !c) return 0; const s = ppSig(c); if (!PP_BXN.has(s)) PP_BXN.set(s, PP_BXN.size + 1); return PP_BXN.get(s); };
/* serie e colori del box: «Tele di Marmo Lumia Golden Ambra, Ivory Gioiello + Nòrdea Dorato» */
function ppBoxDesc(c) {
  const G = new Map(), cap = t => glTitle(t).replace(/ (Di|De|Del|Della|Delle|Dei|E) /g, m => m.toLowerCase());
  propProducts(c).forEach(k => {
    const s = SAMPLE[k], t = cap(s.s), col = String(s.c || '').trim(), cc = /[a-zà-ÿ]/.test(col) ? col : cap(col);
    if (!G.has(t)) G.set(t, []); if (cc && !G.get(t).includes(cc)) G.get(t).push(cc);
  });
  return [...G].map(([t, cs]) => [t, cs.join(', ')].filter(Boolean).join(' ')).join(' + ');
}
const ppBoxName = c => { const k = ppBoxNo(c), d = ppBoxDesc(c); return d ? (k ? 'Box ' + k : 'Box') + ' · ' + d : c.name; };
const ppDims = s => s ? `${misFmt(s.L)} × ${misFmt(s.P)} × ${misFmt(s.H)}` + (s.openP || s.openL ? ` · aperto ${misFmt(s.openP || s.openL)}` : '') : '';
/* nomi degli espositori nel PDF: il modello, con 1, 2, 3… se nella proposta ce n'è più d'uno uguale (nell'ordine dei numeri
   della pianta), es. «Espositore girevole 120×120 2», «Mobile teca DX 1»; i box hanno «Box k» (ppBoxName) */
function ppNames(N = ppNums()) {
  const its = [...N.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => room.items.find(i => i.id === id)).filter(it => it && DISP[it.disp] && DISP[it.disp].mode !== 'box');
  const base = it => DISP[it.disp].name.replace(/\s*\(.*\)\s*$/, ''), cnt = new Map(), k = new Map(), m = new Map();
  its.forEach(it => cnt.set(base(it), (cnt.get(base(it)) || 0) + 1));
  its.forEach(it => { const b = base(it); if (cnt.get(b) > 1) k.set(b, (k.get(b) || 0) + 1); m.set(it.id, cnt.get(b) > 1 ? b + ' ' + k.get(b) : b); });
  return m;
}
/* righe dell'elenco: ogni espositore col suo numero; i mobili agganciati sopra sotto al loro, senza numero */
function ppListRows(N) {
  const rows = [], NM = ppNames(N);
  [...N.entries()].sort((a, b) => a[1] - b[1]).forEach(([id, n], gi) => {
    const it = room.items.find(i => i.id === id); if (!it) return;
    [it, ...stackedAbove(it)].forEach((o, j) => {
      const d = DISP[o.disp], c = comps[o.comp], box = d.mode === 'box', s = typeof misSize === 'function' ? misSize(o) : null;
      let model = box ? 'Box in posa' : itemLabel(o);
      const cat = typeof misCat === 'function' ? misCat(d) : {};
      if (cat.perMod) { const k = cullaMods(d, (c && c.slots || []).length || defVariant(d)); model += ` · ${k} modul${k > 1 ? 'i' : 'o'}`; }
      const what = box ? (c ? propProducts(c).length + ' prodotti' : '') : d.slots ? (c ? filledOf(c) + ' campioni' : 'vuoto') : '';
      rows.push({ c: [j ? '' : String(n), (j ? '- ' : '') + (box ? (c ? ppBoxName(c) : 'Box') : NM.get(o.id) || (j ? itemLabel(o) : c ? c.name : d.name)), model, box ? '' : itemCode(o) || d.code || '', ppDims(s), what],
        shade: gi % 2 === 1, box, key: box ? 'Box in posa|' + ppDims(s) : [model, itemCode(o) || d.code || '', ppDims(s)].join('|') });
    });
  });
  return rows;
}
/* tutti i prodotti dei campioni e dei box, una volta sola, per serie; in quali espositori stanno */
function ppProdData(N) {
  const base = new Map(); ppMain().forEach(it => [it, ...stackedAbove(it)].forEach(o => base.set(o.id, it.id)));
  const by = new Map(), NM = ppNames(N);
  room.items.forEach(o => {
    const c = comps[o.comp], d = DISP[o.disp]; if (!c || !d || !c.slots) return;
    const n = N.get(base.get(o.id) || o.id), nm = d.mode === 'box' ? ppBoxName(c) : NM.get(o.id) || c.name;
    c.slots.forEach(k => { const sm = k && SAMPLE[k]; if (!sm) return; let e = by.get(k); if (!e) by.set(k, e = { k, s: sm, n: new Set(), names: new Set() }); if (n) e.n.add(n); e.names.add(nm); });
  });
  // pavimento e pareti del negozio con una mattonella (Luce e pavimento del 3D)
  const A = room.plan.amb || {};
  [['f', 'ft', 'Pavimento del negozio'], ['w', 'wt', 'Pareti del negozio']].forEach(([w, K, nm]) => {
    const k = !A.off && A[w] === 'pt' && A[K] && A[K].k, sm = k && SAMPLE[k]; if (!sm) return;
    let e = by.get(k); if (!e) by.set(k, e = { k, s: sm, n: new Set(), names: new Set() }); e.names.add(nm);
  });
  const G = new Map();
  by.forEach(e => { const t = glTitle(e.s.s); if (!G.has(t)) G.set(t, { t, b: e.s.b, list: [] }); G.get(t).list.push(e); });
  return [...G.values()].sort((a, b) => a.t.localeCompare(b.t, 'it')).map(g => { g.list.sort((a, b) => String(a.s.c).localeCompare(String(b.s.c), 'it')); return g; });
}
/* foto quadrate piccole dei prodotti (4 alla volta) */
async function ppProdPhotos(parts, step) {
  const keys = [...new Set(parts.flatMap(pt => (pt.prod || []).flatMap(g => g.list.map(e => e.k))))], ph = new Map();
  let next = 0, done = 0;
  const work = async () => { while (next < keys.length) {
    const k = keys[next++]; let d = '';
    try { const u = glPhoto(SAMPLE[k]); if (u) d = await srJpeg(u, 240, 1); } catch (e) { }
    ph.set(k, d); if (++done % 6 === 0 || done === keys.length) step.textContent = `Preparo le foto dei prodotti: ${done} di ${keys.length}…`;
  } };
  await Promise.all(Array.from({ length: 4 }, work));
  return ph;
}
/* numeri per il confronto */
function ppFloorM2() {   // dentro i muri: il giro sulla mezzeria dei muri, meno mezzo spessore di ogni muro del perimetro
  const info = plInfo || plTopology(), p = info && info.poly; if (!p) return room.w * room.d / 10000;
  let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; });
  a = Math.abs(a) / 2; room.plan.walls.forEach(w => { if (info.perim.has(w.id)) a -= plG(w).L * w.t / 2; });
  return Math.max(1, a) / 10000;
}
function ppCmpData() {
  const keys = new Set(), ser = new Set(), bk = new Set(), models = new Map(); let camp = 0, area = 0;
  room.items.forEach(o => {
    const c = comps[o.comp], d = DISP[o.disp]; if (!c || !d || !c.slots) return;
    const ks = c.slots.filter(x => x && SAMPLE[x]);
    if (d.mode === 'box') ks.forEach(x => bk.add(x)); else camp += ks.length;
    ks.forEach(x => { keys.add(x); ser.add(glTitle(SAMPLE[x].s)); });
  });
  ppMain().forEach(it => {
    const s = typeof misSize === 'function' ? misSize(it) : null, e = extOf(it); area += s ? s.L * s.P : 4 * e.hx * e.hz;
    [it, ...stackedAbove(it)].forEach(o => { const nm = DISP[o.disp].mode === 'box' ? 'Box in posa' : itemLabel(o); models.set(nm, (models.get(nm) || 0) + 1); });
  });
  return { k: ppCountOf(room.items), sw: ppSwings().length, camp, bxp: bk.size, ser: ser.size, area: area / 10000, models: [...models].sort((a, b) => b[1] - a[1]) };
}

/* pagine con una tabella che può continuare: intestazione "(SEGUE)" sulle pagine dopo */
function ppPager(D, title) {
  const pg = { y: 0, n: 0 };
  pg.page = () => { if (pg.n++) D.foot(); D.head(pg.n > 1 ? title + ' (SEGUE)' : title); pg.y = 36; };
  pg.need = h => { if (pg.y + h > 268) { pg.page(); return true; } return false; };
  return pg;
}
/* testo in una cella: si stringe un po', poi si taglia con i puntini */
function ppCell(D, t, x, w, y, size, bold, al) {
  const { pdf } = D, mw = w - 2.4; D.font(size, bold); let s = String(t == null ? '' : t);
  if (pdf.getTextWidth(s) > mw) {
    pdf.setFontSize(size * Math.max(0.78, mw / pdf.getTextWidth(s)));
    if (pdf.getTextWidth(s) > mw) { let k = s.length; while (k > 1 && pdf.getTextWidth(s.slice(0, k) + '...') > mw) k--; s = s.slice(0, k).trimEnd() + '...'; }
  }
  if (al === 'center') pdf.text(s, x + w / 2, y, { align: 'center' }); else if (al === 'right') pdf.text(s, x + w - 1.2, y, { align: 'right' }); else pdf.text(s, x + 1.2, y);
}
function ppTable(D, pg, cols, rows) {
  const { pdf } = D, X = D.lux ? 18 : 16.4, W = cols.reduce((a, c) => a + c[1], 0), RH = D.lux ? 8.4 : 7.4, HH = 8.2;
  const head = () => {
    if (D.lux) {
      let x = X; cols.forEach(([t, w, al]) => { D.kicker(t, al === 'center' ? x + w / 2 : al === 'right' ? x + w - 1.2 : x + 1.2, pg.y + 5.2, LX.mute, al === 'center' || al === 'right' ? al : null, 6.6); x += w; });
      D.hair(X, pg.y + HH - 0.4, X + W, pg.y + HH - 0.4, LX.ink, 0.35); pg.y += HH; return;
    }
    pdf.setFillColor(...PROP_INK); pdf.rect(X, pg.y, W, HH, 'F'); pdf.setTextColor(255, 255, 255);
    let x = X; cols.forEach(([t, w, al]) => { ppCell(D, t, x, w, pg.y + 5.5, 8, true, al); x += w; }); pg.y += HH;
  };
  pg.need(HH + RH); head();
  const FS = D.lux ? 8.8 : 9, LH = 3.9, bold = j => j === 0 || (D.lux && j === 1);
  rows.forEach(r => {
    // colonne 'w': un testo lungo va su due righe e la riga della tabella si alza
    const wr = {}; let rh = RH;
    cols.forEach(([, w, , kind], j) => {
      if (kind !== 'w' || r.c[j] == null || r.c[j] === '') return;
      D.font(FS, bold(j)); const ls = pdf.splitTextToSize(String(r.c[j]), w - 2.4);
      if (ls.length > 1) { wr[j] = [ls[0], ls.slice(1).join(' ')]; rh = RH + LH; }
    });
    if (pg.need(rh)) head();
    if (r.shade) { pdf.setFillColor(...(D.lux ? [248, 246, 243] : [246, 244, 240])); pdf.rect(X, pg.y, W, rh, 'F'); }
    pdf.setDrawColor(...(D.lux ? LX.hair : [222, 218, 210])); pdf.setLineWidth(0.15); pdf.line(X, pg.y + rh, X + W, pg.y + rh);
    D.ink(); let x = X; const ty = pg.y + (D.lux ? 5.4 : 4.95);
    cols.forEach(([, w, al, kind], j) => {
      const v = r.c[j];
      if (D.lux && kind === 'n' && v !== '' && v != null) {   // il numero nel pallino, come sulla pianta
        const cx = x + w / 2, cy = pg.y + rh / 2; pdf.setFillColor(...LX.ink); pdf.circle(cx, cy, 2.75, 'F');
        pdf.setTextColor(255, 255, 255); D.font(String(v).length > 2 ? 6 : 7.6, true); pdf.text(String(v), cx, cy + 0.95, { align: 'center' }); D.ink();
      } else if (wr[j]) wr[j].forEach((l, i) => ppCell(D, l, x, w, ty + i * LH, FS, bold(j), al));
      else ppCell(D, v, x, w, ty + (rh - RH) / 2, FS, bold(j), al);
      x += w;
    });
    pg.y += rh;
  });
  pg.y += 7;
}
/* titolo di una parte della pagina: piccolo e spaziato, con la riga sottile */
function ppSub(D, t, y) {
  const { pdf } = D;
  if (D.lux) { D.kicker(t, 18, y + 3, LX.red, null, 7.6); return; }
  D.ink(); D.font(12, true); pdf.text(t, 16.4, y + 3);
}
/* elenco degli espositori con i numeri della pianta, poi il riepilogo per codice (quanti di ognuno) */
function ppPageList(D, pt) {
  const { pdf } = D, pg = ppPager(D, 'ELENCO ESPOSITORI'); pg.page();
  ppTable(D, pg, [['N.', 14, 'center', 'n'], ['ESPOSITORE', 92, null, 'w'], ['MODELLO', 100], ['CODICE', 54], ['MISURE L × P × H (CM)', 80], ['CONTENUTO', D.lux ? 44 : 47.6]], pt.rows);
  const sum = new Map();
  pt.rows.forEach(r => { const e = sum.get(r.key); if (e) e.q++; else sum.set(r.key, { q: 1, c: r.box ? ['Box in posa', '', r.c[4]] : [r.c[2], r.c[3], r.c[4]] }); });
  pg.need(8.2 + 7.4 + 10); ppSub(D, 'RIEPILOGO PER CODICE', pg.y); pg.y += 7;
  ppTable(D, pg, [['QUANTITÀ', 28, 'center'], ['MODELLO', 150], ['CODICE', 70], ['MISURE L × P × H (CM)', 90]], [...sum.values()].map((e, i) => ({ c: [String(e.q), ...e.c], shade: i % 2 === 1 })));
  const nt = 'Misure dal catalogo, in cm: larghezza × profondità × altezza (box: fuori tutto). I numeri sono quelli della pianta.';
  if (D.lux) {
    pg.need(22); pdf.setFillColor(...LX.panel); pdf.rect(18, pg.y - 3, 248, 15, 'F');
    D.kicker('Totale', 24, pg.y + 2.6, LX.red); D.light(15); pdf.setTextColor(...LX.ink); pdf.text(ppCountTxt(pt.k), 24, pg.y + 9.4);
    D.font(7.6); pdf.setTextColor(...LX.mute); pdf.text(nt, 18, pg.y + 19);
  } else {
    pg.need(8); D.ink(); D.font(11, true); pdf.text('TOTALE: ' + ppCountTxt(pt.k).toUpperCase(), 16.4, pg.y + 1);
    D.font(8); pdf.setTextColor(110, 110, 110); pdf.text(nt, 16.4, pg.y + 6);
  }
  D.foot();
}
/* prodotti esposti: per serie, la foto e in quali espositori stanno */
function ppPageProd(D, pt, ph, useN) {
  const L = !!D.lux, { pdf } = D, pg = ppPager(D, 'PRODOTTI ESPOSTI'), X = L ? 18 : 16.4, FW = L ? 384 : 387.6, NC = 5, GAP = L ? 6 : 5, CW = (FW - GAP * (NC - 1)) / NC, PH = L ? 24 : 20, CH = L ? 25 : 21.5, RG = L ? 4.4 : 3.6, TW = CW - PH - 3;
  pg.page();
  const head = (g, more) => {
    if (L) {
      const t = g.t.toUpperCase(); D.light(15); pdf.setTextColor(...LX.ink); pdf.text(t, X, pg.y + 4.6); const w = pdf.getTextWidth(t);
      D.kicker([g.b ? String(g.b) : '', more ? 'segue' : g.list.length + (g.list.length > 1 ? ' prodotti' : ' prodotto')].filter(Boolean).join('  ·  '), X + w + 4, pg.y + 4.4, LX.mute, null, 6.6);
      D.hair(X, pg.y + 7.2, X + FW, pg.y + 7.2); pg.y += 11; return;
    }
    D.ink(); D.font(11.5, true); const t = g.t.toUpperCase(); pdf.text(t, X, pg.y + 4); const w = pdf.getTextWidth(t);
    D.font(8.5); pdf.setTextColor(110, 110, 110); pdf.text([g.b ? String(g.b).toUpperCase() : '', more ? 'segue' : g.list.length + (g.list.length > 1 ? ' prodotti' : ' prodotto')].filter(Boolean).join('  ·  '), X + w + 3, pg.y + 4);
    pdf.setDrawColor(...PROP_INK); pdf.setLineWidth(0.3); pdf.line(X, pg.y + 6, X + 387.6, pg.y + 6); pg.y += 9.5;
  };
  const card = (e, x, y) => {
    const im = ph.get(e.k), sm = e.s;
    if (im) pdf.addImage(im, 'JPEG', x, y, PH, PH, 'pr_' + e.k, 'NONE');
    else if (L) { pdf.setFillColor(...LX.panel); pdf.rect(x, y, PH, PH, 'F'); }
    else { pdf.setFillColor(242, 239, 234); pdf.rect(x, y, PH, PH, 'F'); pdf.setDrawColor(...PROP_INK); pdf.setLineWidth(0.3); pdf.line(x, y, x + PH, y + PH); pdf.line(x + PH, y, x, y + PH); }
    if (!L) { pdf.setDrawColor(222, 218, 210); pdf.setLineWidth(0.15); pdf.rect(x, y, PH, PH, 'S'); }
    const tx = x + PH + 3; let ty = y + (L ? 3.6 : 3.1);
    D.ink(); D.font(8.5, true); pdf.splitTextToSize(String(sm.c || '').toUpperCase(), TW).slice(0, 2).forEach(l => { pdf.text(l, tx, ty); ty += 3.3; });
    D.font(7.2); if (L) pdf.setTextColor(...LX.mute); pdf.splitTextToSize([sm.toz ? 'tozzetto ' + fmt(sm.z) : fmt(sm.z), propFin(sm)].filter(Boolean).join(' · '), TW).slice(0, 2).forEach(l => { pdf.text(l, tx, ty); ty += 2.9; });
    D.ink();
    const code = (sm.k || []).join('/'); if (code) { ppCell(D, code, tx - 1.2, TW + 2.4, ty, 7.2, true); ty += 2.9; }
    const ns = [...e.n].sort((a, b) => a - b), where = useN && ns.length ? (ns.length > 1 ? 'Espositori ' : 'Espositore ') + ns.join(', ') : [...e.names].join(', ');
    pdf.setTextColor(...PROP_RED); ppCell(D, where, tx - 1.2, TW + 2.4, Math.min(ty + 0.4, y + PH), 7.2, true);
  };
  pt.prod.forEach(g => {
    let hd = false;
    for (let i = 0; i < g.list.length; i += NC) {
      if (pg.y + (hd ? 0 : 9.5) + CH > 268) { pg.page(); hd = false; }
      if (!hd) { head(g, i > 0); hd = true; }
      g.list.slice(i, i + NC).forEach((e, j) => card(e, X + j * (CW + GAP), pg.y));
      pg.y += CH + RG;
    }
    pg.y += 2.5;
  });
  D.foot();
}
/* confronto: le proposte una accanto all'altra (al massimo 4 per pagina) con la piantina e i numeri */
function ppPageCmp(D, cmp) {
  const { pdf } = D, fl = ppFloorM2(), anySw = cmp.some(c => c.st.sw);
  for (let p0 = 0; p0 < cmp.length; p0 += 4) {
    const L = cmp.slice(p0, p0 + 4), n = L.length, G = D.lux ? 10 : 8, CW = ((D.lux ? 384 : 387.6) - G * (n - 1)) / n, X = D.lux ? 18 : 16.4;
    D.head('CONFRONTO TRA LE PROPOSTE');
    L.forEach((c, i) => {
      const x = X + i * (CW + G), st = c.st, t = c.name.toUpperCase();
      if (D.lux) {
        D.light(30); pdf.setTextColor(...LX.red); pdf.text(String(p0 + i + 1).padStart(2, '0'), x, 45);
        const nw = pdf.getTextWidth(String(p0 + i + 1).padStart(2, '0')); D.title(t, x + nw + 4, 44.5, 15, CW - nw - 6);
        D.kicker(ppCountTxt(st.k), x + nw + 4.2, 37, LX.mute, null, 6.6);
      } else {
        D.ink(); D.fit(t, 17, CW - 4, true); pdf.text(t, x + CW / 2, 40, { align: 'center' });
        D.font(10); pdf.setTextColor(110, 110, 110); pdf.text(ppCountTxt(st.k).toUpperCase(), x + CW / 2, 46.5, { align: 'center' });
      }
      const by = 51, bh = 100;
      pdf.setDrawColor(...(D.lux ? LX.hair : [222, 218, 210])); pdf.setLineWidth(0.2); pdf.rect(x, by, CW, bh, 'S');
      if (c.mini) { const s = c.mini, k = Math.min((CW - 4) / s.w, (bh - 4) / s.h), w = s.w * k, h = s.h * k; pdf.addImage(s.url, 'JPEG', x + (CW - w) / 2, by + (bh - h) / 2, w, h, `cmp${p0}_${i}`, 'NONE'); }
      let y = by + bh + 9;
      const row = (k, v) => {
        pdf.setDrawColor(...(D.lux ? LX.hair : [225, 221, 214])); pdf.setLineWidth(0.15); pdf.line(x, y + 2.6, x + CW, y + 2.6);
        pdf.setTextColor(...(D.lux ? LX.mute : [110, 110, 110])); ppCell(D, k, x - (D.lux ? 1.2 : 0), CW * 0.62, y, D.lux ? 9 : 9.5);
        if (D.lux) { D.light(13); pdf.setTextColor(...LX.ink); pdf.text(String(v), x + CW, y + 0.2, { align: 'right' }); } else { D.ink(); ppCell(D, v, x + CW * 0.5, CW * 0.5, y, 10.5, true, 'right'); }
        y += 7.8;
      };
      row('Espositori', st.k.n); row('Box in posa', st.k.b); if (anySw) row('Girevoli', st.sw);
      row('Campioni negli espositori', st.camp); row('Prodotti nei box', st.bxp); row('Serie esposte', st.ser);
      row('Spazio a terra', `${misFmt(Math.round(st.area * 10) / 10)} m²` + (fl > 1 ? ` (${Math.round(st.area / fl * 100)}%)` : ''));
      y += 3; if (D.lux) D.kicker("Cosa c'è", x, y, LX.red); else { D.ink(); D.font(9, true); pdf.text("COSA C'È", x + 1, y); } y += 5; D.ink();
      D.font(9); const max = Math.max(1, Math.floor((269 - y) / 4.4)), ms = st.models, k = ms.length > max ? max - 1 : max;
      ms.slice(0, k).forEach(([nm, q]) => { ppCell(D, `${q} × ${nm}`, x - 0.2, CW, y, 9); y += 4.4; });
      if (ms.length > k) { D.font(9); pdf.text(`e altri ${ms.length - k}...`, x + 1, y); }
    });
    D.font(D.lux ? 7.6 : 8); pdf.setTextColor(...(D.lux ? LX.mute : [110, 110, 110])); pdf.text(`Spazio a terra: l'ingombro degli espositori e dei box${fl > 1 ? `, e quanto è del negozio (circa ${misFmt(Math.round(fl))} m²)` : ''}.`, X, 271.5);
    D.foot();
  }
}

/* ── stile della proposta: pulito, come un catalogo ── */
const LX = { ink: [35, 31, 32], mute: [128, 122, 116], hair: [219, 214, 207], panel: [245, 243, 239], red: [124, 6, 18], acc: [215, 25, 32] };
const LX_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
let lxFontData = null;
/* i caratteri (Inter leggero, normale e seminero) dentro il PDF: si scaricano una volta; senza internet si resta su Helvetica */
async function lxFonts() {
  if (lxFontData) return lxFontData;
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 9000);
  try {
    const b64 = buf => { const u = new Uint8Array(buf); let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t); };
    lxFontData = await Promise.all([['ppL', 300], ['ppR', 400], ['ppB', 600]].map(async ([n, w]) => {
      const r = await fetch(`https://cdn.jsdelivr.net/fontsource/fonts/inter@5.1.0/latin-${w}-normal.ttf`, { signal: ac.signal }); if (!r.ok) throw new Error(r.status);
      return [n, b64(await r.arrayBuffer())];
    }));
  } catch (e) { console.warn('caratteri della proposta', e); lxFontData = null; }
  clearTimeout(to);
  return lxFontData;
}
/* lo stile dato al PDF della proposta (propDoc): caratteri, testata, piede, foto a tutta pagina, copertina, pagina d'inizio */
const lxStyle = fonts => D => {
  const { pdf } = D;
  if (fonts) try { fonts.forEach(([n, b]) => { pdf.addFileToVFS(n + '.ttf', b); pdf.addFont(n + '.ttf', n, 'normal'); }); D.FN = ['ppR', 'normal']; D.FB = ['ppB', 'normal']; D.FL = ['ppL', 'normal']; } catch (e) { console.warn(e); }
  D.lux = true;
  pdf.setCharSpace(0);   // ogni scritta con la sua spaziatura (se no quella di una parola spaziata resta alle altre)
  D.light = size => { pdf.setFont(...(D.FL || D.FN)); pdf.setFontSize(size); };
  // scritta con le lettere spaziate (cs mm): la larghezza contando la spaziatura, allineata a mano
  const spaced = D.spaced = (t, x, y, cs, al) => { const w = pdf.getTextWidth(t) + cs * Math.max(0, t.length - 1); pdf.text(t, al === 'right' ? x - w : al === 'center' ? x - w / 2 : x, y, { charSpace: cs }); return w; };
  // parola piccola, maiuscola e spaziata (sopra i titoli)
  D.kicker = (t, x, y, c = LX.red, al, size = 7.2) => { D.font(size, true); pdf.setTextColor(...c); return spaced(String(t).toUpperCase(), x, y, size * 0.12, al); };
  // titolo leggero e grande; si stringe se non ci sta
  D.title = (t, x, y, size, maxW, al) => { D.light(size); pdf.setTextColor(...LX.ink); const w = pdf.getTextWidth(t); if (w > maxW) pdf.setFontSize(size * maxW / w); pdf.text(t, x, y, al ? { align: al } : undefined); };
  const logo = (x, y, h, right) => { if (!D.logo) return 0; const w = h * D.logo.naturalWidth / D.logo.naturalHeight; pdf.addImage(D.logo, 'PNG', right ? x - w : x, y, w, h, 'logo', 'SLOW'); return w; };
  const hair = (x1, y1, x2, y2, c = LX.hair, w = 0.2) => { pdf.setDrawColor(...c); pdf.setLineWidth(w); pdf.line(x1, y1, x2, y2); };
  D.hair = hair;
  D.blank = () => { pdf.addPage('a3', 'landscape'); D.pn++; };
  // in alto: cliente e proposta piccoli, il titolo grande e leggero, il marchio a destra, una riga sottile
  D.head = (title, c) => {
    D.blank();
    const who = String(D.hd || (c && c.client && clients[c.client] ? clients[c.client].name : '') || '').toUpperCase();
    let x = 18; if (who) x += D.kicker(who, x, 12.2, LX.mute) + 2.6;
    if (D.kick) { if (who) x += D.kicker('/', x, 12.2, LX.hair) + 2.6; D.kicker(D.kick, x, 12.2, LX.red); }
    if (title) { const t = String(title).toUpperCase(); D.light(17); pdf.setTextColor(...LX.ink); const w = pdf.getTextWidth(t) + 0.3 * t.length; if (w > 320) pdf.setFontSize(17 * 320 / w); spaced(t, 18, 21.6, 0.3); }
    logo(402, 10.4, 5.4, true);
    hair(18, 26.2, 402, 26.2);
  };
  // in fondo: la nota piccola, il numero della pagina
  D.foot = () => {
    hair(18, 275.6, 402, 275.6);
    const N = PROP_NOTE; pdf.setTextColor(...LX.mute);
    D.font(5.4, true); pdf.setFontSize(Math.min(5.4, 5.4 * 330 / pdf.getTextWidth(N[0]))); pdf.text(N[0], 18, 280.2);
    D.font(5); pdf.setFontSize(Math.min(5, ...N.slice(1).map(t => 5 * 330 / pdf.getTextWidth(t)))); N.slice(1).forEach((t, i) => pdf.text(t, 18, 282.9 + i * 2.45));
    hair(395.5, 279.6, 402, 279.6, LX.acc, 0.6);
    D.light(15); pdf.setTextColor(...LX.ink); pdf.text(String(D.pn).padStart(2, '0'), 402, 289, { align: 'right' });
  };
  // immagine che riempie il riquadro (tagliata ai lati o sopra e sotto, non deformata); ay: da dove si taglia in altezza (0 = tiene il sopra)
  D.fill = (s, X, Y, BW, BH, alias, ay = 0.5) => {
    const k = Math.max(BW / s.w, BH / s.h), w = s.w * k, h = s.h * k;
    pdf.saveGraphicsState(); pdf.rect(X, Y, BW, BH, null); pdf.clip(); pdf.discardPath();
    pdf.addImage(s.url, 'JPEG', X + (BW - w) / 2, Y + (BH - h) * ay, w, h, alias, 'NONE');
    pdf.restoreGraphicsState();
  };
  // foto a tutta pagina con la didascalia in alto a sinistra
  D.photo = (s, cap, alias) => {
    D.blank(); D.fill(s, ...PP_VIEW, alias);
    if (cap) { D.font(7.2, true); const t = cap.toUpperCase(), w = pdf.getTextWidth(t) + 0.864 * (t.length - 1); pdf.setFillColor(255, 255, 255); pdf.rect(18, 14, w + 9, 9, 'F'); D.kicker(t, 22.5, 19.9, LX.ink); }
    D.foot();
  };
  // copertina (pagina 1): la foto in alto a tutta larghezza; sotto il marchio, il cliente, la data
  D.cover = o => {
    const H = 206;
    if (o.hero) D.fill(o.hero, 0, 0, 420, H, o.alias || 'hero', 0.55);
    else {
      pdf.setFillColor(...LX.panel); pdf.rect(0, 0, 420, H, 'F');
      if (o.plan) { const s = o.plan, k = Math.min(330 / s.w, (H - 30) / s.h); pdf.addImage(s.url, 'JPEG', 210 - s.w * k / 2, H / 2 - s.h * k / 2, s.w * k, s.h * k, 'cvplan', 'NONE'); }
    }
    logo(18, 233.5, 13.6);
    hair(88, 222, 88, 268);
    D.kicker(o.kick, 100, 228.5, LX.red, null, 8);
    const nm = String(D.who || ''); D.light(34); let fs = 34; const w0 = pdf.getTextWidth(nm); if (w0 > 200) fs = Math.max(20, 34 * 200 / w0);
    D.light(fs); pdf.setTextColor(...LX.ink); const ls = pdf.splitTextToSize(nm, 200).slice(0, 2); pdf.text(ls, 100, 243.5, { lineHeightFactor: 1.08 });
    let y = 243.5 + (ls.length - 1) * fs * 0.381 + 9.5;
    hair(100, y - 4.2, 112, y - 4.2, LX.acc, 0.6);
    D.font(10.5); pdf.setTextColor(...LX.mute); (o.sub || []).forEach(t => { pdf.text(t, 100, y + 1.6); y += 5.2; });
    D.kicker(`${D.now.getDate()} ${LX_MESI[D.now.getMonth()]} ${D.now.getFullYear()}`, 402, 228.5, LX.ink, 'right', 8);
    D.font(10.5); pdf.setTextColor(...LX.mute); (o.right || []).forEach((t, i) => pdf.text(t, 402, 237 + i * 5.2, { align: 'right' }));
  };
  // pagina che apre una proposta: il numero grande, il nome, cosa c'è; la foto a destra
  D.divider = o => {
    D.blank();
    if (o.hero) D.fill(o.hero, 152, 0, 268, 270, o.alias, 0.55); else { pdf.setFillColor(...LX.panel); pdf.rect(152, 0, 268, 270, 'F'); }
    if (D.hd) D.kicker(D.hd, 18, 22, LX.mute);
    D.light(92); pdf.setTextColor(...LX.red); pdf.text(String(o.num).padStart(2, '0'), 15.5, 76);
    D.light(28); pdf.setTextColor(...LX.ink); const ls = pdf.splitTextToSize(String(o.name).toUpperCase(), 118).slice(0, 2); pdf.text(ls, 18, 98, { lineHeightFactor: 1.1 });
    let y = 98 + (ls.length - 1) * 11.4 + 8;
    hair(18, y, 30, y, LX.acc, 0.6); y += 8;
    D.font(10.5); pdf.setTextColor(...LX.mute); pdf.text(o.count, 18, y); y += 14;
    if ((o.models || []).length) {
      D.kicker("Cosa c'è", 18, y, LX.ink); y += 3; hair(18, y, 132, y); y += 6;
      const max = Math.floor((262 - y) / 6.2), L = o.models, k = L.length > max ? max - 1 : L.length;
      L.slice(0, k).forEach(([nm, q]) => {
        D.font(9.5, true); pdf.setTextColor(...LX.ink); pdf.text(String(q), 22, y, { align: 'right' });
        D.font(9.5); const t = pdf.splitTextToSize(nm, 104)[0]; pdf.text(t, 27, y); y += 6.2;
      });
      if (L.length > k) { D.font(9.5); pdf.setTextColor(...LX.mute); pdf.text(`e altri ${L.length - k}...`, 27, y); }
    }
    D.foot();
  };
  return D;
};
/* ── la proposta ── */
/* pagina che apre una proposta (quando nel PDF ce n'è più di una) */
function ppPageDivider(D, pt, i) {
  D.divider({ num: i + 1, name: pt.name, count: ppCountTxt(pt.k), models: pt.models, hero: pt.img.hero, alias: pt.img.heroA });
}
/* firma del box senza id e date: i campi in ordine alfabetico, perché i dati salvati online tornano con l'ordine cambiato */
const ppStable = v => Array.isArray(v) ? '[' + v.map(x => x === undefined ? 'null' : ppStable(x)).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + ppStable(v[k])).join(',') + '}' : JSON.stringify(v);
const ppSig = c => ppStable(Object.assign({}, c, { id: 0, upd: 0, client: 0, explicit: 0 }));
async function plPropExport(o) {
  const box = document.getElementById('room3d'); if (!room || !room.plan || !box) return;
  if (window.TOUR && TOUR.on) tourEnd();
  if (showSel) closeSample();
  if (roomSel) { roomSel = null; renderRoom(); }   // il riquadro rosso della selezione non va nelle immagini
  const P = plProps(), named = !!(P && P.length > 1);
  const ids = o.cmpOnly ? [] : named ? (o.props && o.props.length ? o.props : P.map(p => p.id)).filter(id => P.some(p => p.id === id)) : [null];
  const wait = document.createElement('div'); wait.className = 'sch-wait'; document.body.appendChild(wait);
  // a che punto si è: anche in memoria, così se la pagina si chiude (telefono) al riavvio si sa dove (crashGuard3d)
  const step = { set textContent(t) { wait.textContent = t; try { localStorage.setItem('vm_pp_step', JSON.stringify({ t: Date.now(), s: t })); } catch (e) { } }, get textContent() { return wait.textContent; } };
  const done = () => { wait.remove(); try { localStorage.removeItem('vm_pp_step'); } catch (e) { } };
  step.textContent = 'Preparo la proposta…';
  // telefono: la sala disegnata (CSS) resta nascosta fino alla fine e il 3D veloce, dopo le foto, si libera del tutto
  // prima dei render dei box (due motori 3D insieme finivano la memoria); alla fine si ricrea
  const phone = RGL_PHONE && window.RoomGL && RoomGL.release, gl0 = ui.roomGL; let relGL = false;
  if (phone) box.classList.add('ppbusy');
  const orig = room.propCur, parts = [], cmp = [];
  let gl = false; PP_BXN = new Map();
  try {
    await loadPdfLibs();
    const [[logo, mark], fonts] = await Promise.all([propMarks(), lxFonts()]);
    let stepBase = '';
    ppHQSet(!!o.real, (k, n) => { step.textContent = stepBase + (n > 1 ? ` ${Math.round(k / n * 100)}%` : ''); });
    const keep = { cam: JSON.parse(JSON.stringify(cam)), css: box.style.cssText, gl: ui.roomGL, plV: plV ? Object.assign({}, plV) : null };
    try {
      // confronto: ogni proposta con la piantina disegnata (leggera, senza 3D) e i suoi numeri
      if (named && (o.cmp || o.cmpOnly)) for (const p of P) {
        step.textContent = `Confronto: ${p.name}…`;
        if (p.id !== room.propCur) { ppPropSwap(p.id); renderRoom(); await new Promise(r => setTimeout(r, 150)); }
        ppBoxes().forEach(ppBoxNo);
        cmp.push({ name: p.name, st: ppCmpData(), mini: await ppPlanSVG({ pts: [], dims: [], notes: [], open: [] }) });
      }
      for (const [pi, id] of ids.entries()) {
        // una proposta dopo l'altra al suo posto nel negozio (poi si torna a quella aperta)
        if (id && id !== room.propCur) { ppPropSwap(id); renderRoom(); await new Promise(r => setTimeout(r, 150)); }
        const pt = { name: id ? ppPropCur().name : '', k: ppCountOf(room.items), sw: o.swing ? ppSwings() : [], bx: o.box ? ppBoxes() : [], img: {} }, img = pt.img;
        parts.push(pt); pt.models = ppCmpData().models;
        ppBoxes().forEach(ppBoxNo);   // BOX 1, BOX 2… nell'ordine delle pagine dei box
        const N = ppNums(), num = mk => o.list ? ppWithNums(mk, N) : mk;
        if (o.list) pt.rows = ppListRows(N);
        if (o.prod) pt.prod = ppProdData(N);
        const say2 = t => { step.textContent = stepBase = (named ? pt.name + ' · ' : '') + t; };
        if (o.plan || o.dist || o.top || o.views || pt.sw.length || pi === 0 || ids.length > 1) {
          // il 3D veloce serve per le immagini: se è spento si accende per un momento
          if (!(window.RoomGL && RoomGL.on)) { ui.roomGL = true; await RoomGL.attach(); }
          if (window.RoomGL) RoomGL.fixPR = PP_PR;   // tra una foto e l'altra la vista grande si disegna come la foto, non alla densità dello schermo (sul telefono la memoria finiva)
          gl = !!(window.RoomGL && RoomGL.on && RoomGL.rdr);
          if (gl && o.plan) { say2('preparo la pianta…'); img.plan = await ppShotPlan(box, num(ppPlanMarks())); }
          if (gl && o.dist) { say2('preparo la pianta con le distanze…'); img.dist = await ppShotPlan(box, num(ppDistMarks())); }
          if (gl && o.top) { say2("preparo la vista dall'alto…"); img.top = await ppShotTop(box, o.list ? N : null); }
          if (gl && o.views) {
            // sintetica: delle viste automatiche le prime 3 (quelle scelte tutte)
            const V = ppViews().slice(0, o.sint && !(room.plan.shots || []).length ? 3 : 99); img.views = [];
            ppBox(box, PP_VIEW[2] / PP_VIEW[3]);
            for (const [i, v] of V.entries()) { say2(`preparo le viste 3D: ${i + 1} di ${V.length}…`); const s = await ppSnap(v, [], null, 'view'); if (s) img.views.push(s); }
          }
          // la foto della copertina (e della pagina d'inizio di ogni proposta): la prima vista, o una fatta apposta
          if (gl && (pi === 0 || ids.length > 1)) {
            if (img.views && img.views.length) { img.hero = img.views[0]; img.heroA = `vw${pi}_0`; }
            else { say2('preparo la foto della copertina…'); ppBox(box, PP_VIEW[2] / PP_VIEW[3]); const v = ppViews()[0], s = v && await ppSnap(v, [], null, 'view'); if (s) { img.hero = s; img.heroA = `hero${pi}`; } }
          }
          if (gl && pt.sw.length) { say2(pt.sw.length > 1 ? 'apro i girevoli…' : 'apro il girevole…'); img.swing = await ppShotSwing(box, pt.sw); }
        }
        if (!img.plan && o.plan) img.planSvg = await ppPlanSVG(o.list ? num(ppPlanMarks()) : undefined);   // senza 3D veloce: la pianta disegnata
        if (!img.dist && o.dist) img.distSvg = await ppPlanSVG(num(ppDistMarks()));
      }
    } finally {
      ppHQSet(false);
      if (window.RoomGL) RoomGL.fixPR = 0;
      if (phone && (RoomGL.rdr || RoomGL.on)) { relGL = keep.gl !== false; RoomGL.release(); ui.roomGL = false; }   // spento fino alla fine (se no la sala ridisegnata lo ricrea)
      else if (keep.gl === false) { ui.roomGL = false; if (window.RoomGL) RoomGL.detach(); }
      box.style.cssText = keep.css;
      Object.keys(cam).forEach(k => { if (!(k in keep.cam)) delete cam[k]; }); Object.assign(cam, keep.cam);
      if (keep.gl === false) ui.roomGL = false;
      if (orig && room.propCur !== orig) { ppPropSwap(orig); renderRoom(); }
      applyCam();
      if (keep.plV && document.getElementById('plSvg')) { plV = keep.plV; plStatic = null; planDraw(); }
      if (window.RoomGL) RoomGL.poke(800);
    }
    // i box: un box uguale in più proposte (stessi materiali e stesso nome) si fotografa e si mette una volta sola
    const all = [], seen = new Map();
    parts.forEach(pt => { pt.bi = []; pt.bx.forEach(c => { const s = ppSig(c); if (!seen.has(s)) { seen.set(s, all.length); pt.bi.push(all.length); all.push(c); } }); });
    const bshots = all.length ? await propBoxShots(all, step, !!o.full, !!o.sint) : [];
    // nelle pagine dei box il titolo è «BOX 1 · serie e colori», come nell'elenco e nella vista dall'alto
    const allN = all.map(c => { const d = ppBoxDesc(c), k = ppBoxNo(c); return d && k ? Object.assign({}, c, { name: `Box ${k} · ${d}` }) : c; });
    const photos = parts.some(pt => pt.prod && pt.prod.length) ? await ppProdPhotos(parts, step) : new Map();
    step.textContent = 'Creo il PDF…';
    const cl = clients[room.client], who = o.who || (cl ? cl.name : room.name);
    const D = propDoc(logo, mark, who, who, ids.length > 1 || o.cmpOnly ? 'PROPOSTE' : 'PROPOSTA', lxStyle(fonts)), p0 = parts[0], more = ids.length > 1 || o.cmpOnly;
    D.cover({ hero: p0 && p0.img.hero, alias: p0 && p0.img.heroA, plan: (p0 && (p0.img.plan || p0.img.planSvg)) || (cmp[0] && cmp[0].mini),
      kick: more ? 'Proposte di allestimento' : 'Proposta di allestimento', sub: [cl && cl.city, named && !more && p0 ? p0.name : ''].filter(Boolean),
      right: more ? [`${o.cmpOnly ? P.length : ids.length} proposte`] : p0 ? [ppCountTxt(p0.k)] : [] });
    let divs = 0;
    if (cmp.length > 1) { D.kick = ''; ppPageCmp(D, cmp); }
    parts.forEach((pt, pi) => {
      D.kick = named ? pt.name : '';
      if (ids.length > 1) { ppPageDivider(D, pt, pi); divs++; }
      if (pt.img.plan) ppPagePlan(D, pt.img.plan, 'PIANTA', true);
      else if (pt.img.planSvg) ppPagePlan(D, pt.img.planSvg, 'PIANTA', true);
      if (pt.img.dist || pt.img.distSvg) ppPagePlan(D, pt.img.dist || pt.img.distSvg, 'PIANTA CON LE DISTANZE', !pt.img.plan && !pt.img.planSvg);
      if (pt.img.top) ppPageTop(D, pt.img.top);
      if (pt.rows && pt.rows.length) ppPageList(D, pt);
      if (pt.prod && pt.prod.length) ppPageProd(D, pt, photos, !!o.list);
      (pt.img.views || []).forEach((s, j) => D.photo(s, `${named ? pt.name + '  ·  ' : ''}Vista ${j + 1}`, `vw${pi}_${j}`));
      if (pt.img.swing) ppPagePlan(D, pt.img.swing, pt.sw.length > 1 ? 'PIANTA CON ESPOSITORI GIREVOLI APERTI' : 'PIANTA CON ESPOSITORE GIREVOLE APERTO');
      if (pt.bi.length) (o.sint ? ppBoxMini : propBoxPages)(D, pt.bi.map(i => allN[i]), pt.bi.map(i => bshots[i]), !!o.full);
    });
    D.kick = ''; const pages = D.pn - 1 - divs;
    step.textContent = 'Preparo il file PDF…'; wait.remove();
    if (!pages) return say('Nella proposta non c\'è nessuna pagina: scegline almeno una.');
    if (!gl && !o.cmpOnly && (o.top || o.views || parts.some(pt => pt.sw.length))) toast('Senza il 3D veloce la proposta ha solo la pianta disegnata e i box', 4500);
    const fn = o.cmpOnly ? 'Confronto' : ids.length > 1 ? 'Proposte' : named ? parts[0].name.replace(/[^\w]+/g, '') || 'Proposta' : 'Proposta';
    return schDeliver(D.pdf, `${D.ymd}_${who.replace(/[^\w]+/g, '') || 'Negozio'}_${fn}.pdf`, o.cmpOnly ? 'Il confronto è pronto' : ids.length > 1 ? 'Le proposte sono pronte' : named ? parts[0].name + ' è pronta' : 'La proposta è pronta');
  } catch (e) { console.error(e); done(); say('Non riesco a creare la proposta (serve internet per il motore 3D e il PDF). Riprova.'); }
  finally {
    done(); PP_BXN = null;
    if (phone) {
      box.classList.remove('ppbusy');
      if (relGL) { ui.roomGL = gl0; if (room && document.getElementById('room3d')) RoomGL.attach().then(() => { applyCam(); RoomGL.poke(800); }); }
    }
  }
}
