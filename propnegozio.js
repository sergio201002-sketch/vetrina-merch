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
.roomtabs.float:not(.proptabs) ~ .proptabs { top: 50px; }
#viewRoom.tour .proptabs { display: none; }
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
  toast(plPropName() ? `Vista ${S.length} della ${plPropName()} aggiunta al PDF` : `Vista ${S.length} aggiunta alla proposta PDF`);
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

/* ════════════════════════════════════════════════════════════
   PIÙ PROPOSTE DELLO STESSO NEGOZIO: il cliente sceglie quale.
   Muri, pareti, porte, finestre, colonne, scale, piantina e altezza sono in comune; ogni proposta ha i suoi espositori e box
   (room.items), le luci, luce e pavimento del 3D, le scritte e le viste scelte (room.plan.lights / amb / texts / shots).
   room.props = [{ id, name, d }], room.propCur = quella aperta: i suoi dati sono al loro posto (senza d), le altre li tengono in d.
   Copia di una proposta: anche gli espositori e i box sono copie (si cambiano i materiali senza toccare l'altra).
   ════════════════════════════════════════════════════════════ */
const PP_OWN = ['lights', 'amb', 'texts', 'shots'];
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
  const P = plProps(), c = ppPropCur(), oth = ppOtherPlans();
  return `<h4>Proposte${P && P.length > 1 ? ' · ' + P.length : ''}</h4>
    ${P && P.length > 1 ? `<div class="roomtabs" style="margin-bottom:8px">${P.map(p => `<button class="${p === c ? 'on' : ''}" onclick="plPropGo('${p.id}')">${esc(p.name)}</button>`).join('')}</div>` : ''}
    ${P ? `<div class="row">Nome <input type="text" value="${esc(c.name)}" onchange="plPropRename(this.value)"></div>`
      : `<div class="s">Più disposizioni dello stesso negozio da far scegliere al cliente: muri, porte e finestre in comune, espositori e box diversi.</div>`}
    <div class="btns"><button class="btn" onclick="plPropNew(1)" title="Una proposta nuova uguale a questa: poi sposti, togli o cambi espositori e box (sono copie)"><svg class="ic"><use href="#i-copy"/></svg> Nuova: copia di questa</button>
      <button class="btn" onclick="plPropNew(0)" title="Una proposta nuova con lo stesso negozio e senza espositori"><svg class="ic"><use href="#i-plus"/></svg> Nuova vuota</button></div>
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
  const o = Object.assign({ plan: 1, top: 1, views: 1, swing: 1, box: 1, full: 0 }, ui.propPl || {});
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
      ${multi ? `<div class="sch-t">Proposte da mettere</div>
        ${P.map((p, i) => `<label class="sch-one"><input type="checkbox" data-p="${p.id}" checked><span><b>${esc(p.name)}</b><br><small>${ppCountTxt(cnt[i])}</small></span></label>`).join('')}` : ''}
      <div class="sch-t">Pagine${multi ? ' di ogni proposta' : ''}</div>
      ${row('plan', 'Pianta con le misure', "Dall'alto, con le misure dei muri da muro a muro e l'altezza del soffitto")}
      ${row('top', "Vista dall'alto con i nomi", 'In prospettiva, con il nome di ogni espositore e di ogni box')}
      ${row('views', 'Viste 3D', multi ? "Le viste scelte in ogni proposta; senza, dall'ingresso e dagli angoli" : S.length ? (S.length === 1 ? 'La vista che hai scelto' : `Le ${S.length} viste che hai scelto, una per pagina`) : "Dall'ingresso e dagli angoli del negozio (le tue: «Aggiungi questa vista» nel 3D o nel tour)")}
      ${row('swing', nsw > 1 || multi ? 'Girevoli aperti' : 'Girevole aperto', nsw ? (multi ? 'La pianta con i girevoli aperti e quanto spazio prendono' : `La pianta con ${nsw > 1 ? `i ${nsw} girevoli aperti` : 'il girevole aperto'} e quanto spazio prende${nsw > 1 ? 'no' : ''}`) : 'Nel negozio non ci sono girevoli', !nsw)}
      ${row('box', 'Box con i prodotti', nbx ? (multi ? "I box di ogni proposta: render con i numeri sulle superfici e l'elenco dei prodotti (un box uguale in più proposte, una volta sola)" : `${nbx === 1 ? 'Il box' : `I ${nbx} box`}: render con i numeri sulle superfici e l'elenco dei prodotti`) : 'Nel negozio non ci sono box con i materiali', !nbx)}
      ${row('full', 'Box: anche viste e misure', 'Per ogni box altre 3 pagine: viste, pianta e vista frontale con le quote', !nbx)}
      <button class="btn red" id="ppGo" style="justify-content:center;padding:12px"><svg class="ic"><use href="#i-download"/></svg> Crea il PDF</button>
      <button class="btn" id="ppNo">Annulla</button></div></div></div>`);
  m = document.getElementById('ppAsk');
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  m.querySelector('#ppNo').onclick = () => m.remove();
  m.querySelector('#ppGo').onclick = () => {
    const props = [...m.querySelectorAll('input[data-p]')].filter(i => i.checked).map(i => i.dataset.p);
    if (multi && !props.length) return toast('Scegli almeno una proposta');
    const c = {}; m.querySelectorAll('input[data-k]').forEach(i => { if (!i.disabled) c[i.dataset.k] = i.checked ? 1 : 0; });
    ui.propPl = Object.assign({}, ui.propPl || {}, c); saveUI();
    const who = m.querySelector('#ppWho').value.trim(), x = Object.assign({}, o, c);
    m.remove();
    plPropExport(Object.assign(x, { who, props, swing: !!(nsw && x.swing), box: !!(nbx && x.box), full: !!(nbx && x.box && x.full) }));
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
/* pagina che apre una proposta (quando nel PDF ce n'è più di una) */
function ppPageDivider(D, pt) {
  const { pdf } = D, t = pt.name.toUpperCase();
  D.head('');
  D.ink(); D.fit(t, 46, 360, true); pdf.text(t, D.W / 2, 140, { align: 'center' });
  D.font(16); pdf.text(ppCountTxt(pt.k).toUpperCase(), D.W / 2, 156, { align: 'center' });
  D.foot();
}
const ppSig = c => JSON.stringify(Object.assign({}, c, { id: 0, upd: 0, client: 0, explicit: 0 }));
async function plPropExport(o) {
  const box = document.getElementById('room3d'); if (!room || !room.plan || !box) return;
  if (window.TOUR && TOUR.on) tourEnd();
  if (showSel) closeSample();
  if (roomSel) { roomSel = null; renderRoom(); }   // il riquadro rosso della selezione non va nelle immagini
  const P = plProps(), named = !!(P && P.length > 1);
  const ids = named ? (o.props && o.props.length ? o.props : P.map(p => p.id)).filter(id => P.some(p => p.id === id)) : [null];
  const wait = document.createElement('div'); wait.className = 'sch-wait'; wait.textContent = 'Preparo la proposta…'; document.body.appendChild(wait);
  const orig = room.propCur, parts = [];
  let gl = false;
  try {
    await loadPdfLibs();
    const [logo, mark] = await propMarks();
    const keep = { cam: JSON.parse(JSON.stringify(cam)), css: box.style.cssText, gl: ui.roomGL, plV: plV ? Object.assign({}, plV) : null };
    try {
      for (const id of ids) {
        // una proposta dopo l'altra al suo posto nel negozio (poi si torna a quella aperta)
        if (id && id !== room.propCur) { ppPropSwap(id); renderRoom(); await new Promise(r => setTimeout(r, 150)); }
        const pt = { name: id ? ppPropCur().name : '', k: ppCountOf(room.items), sw: o.swing ? ppSwings() : [], bx: o.box ? ppBoxes() : [], img: {} }, img = pt.img;
        parts.push(pt);
        const say2 = t => { wait.textContent = (ids.length > 1 ? pt.name + ' · ' : '') + t; };
        if (o.plan || o.top || o.views || pt.sw.length) {
          // il 3D veloce serve per le immagini: se è spento si accende per un momento
          if (!(window.RoomGL && RoomGL.on)) { ui.roomGL = true; await RoomGL.attach(); }
          gl = !!(window.RoomGL && RoomGL.on && RoomGL.rdr);
          if (gl && o.plan) { say2('preparo la pianta…'); img.plan = await ppShotPlan(box); }
          if (gl && o.top) { say2("preparo la vista dall'alto…"); img.top = await ppShotTop(box); }
          if (gl && o.views) {
            const V = ppViews(); img.views = [];
            ppBox(box, PP_VIEW[2] / PP_VIEW[3]);
            for (const [i, v] of V.entries()) { say2(`preparo le viste 3D: ${i + 1} di ${V.length}…`); const s = await ppSnap(v, []); if (s) img.views.push(s); }
          }
          if (gl && pt.sw.length) { say2(pt.sw.length > 1 ? 'apro i girevoli…' : 'apro il girevole…'); img.swing = await ppShotSwing(box, pt.sw); }
        }
        if (!img.plan && o.plan) img.planSvg = await ppPlanSVG();   // senza 3D veloce: la pianta disegnata
      }
    } finally {
      box.style.cssText = keep.css;
      Object.keys(cam).forEach(k => { if (!(k in keep.cam)) delete cam[k]; }); Object.assign(cam, keep.cam);
      if (keep.gl === false) { ui.roomGL = false; if (window.RoomGL) RoomGL.detach(); }
      if (orig && room.propCur !== orig) { ppPropSwap(orig); renderRoom(); }
      applyCam();
      if (keep.plV && document.getElementById('plSvg')) { plV = keep.plV; plStatic = null; planDraw(); }
      if (window.RoomGL) RoomGL.poke(800);
    }
    // i box: un box uguale in più proposte (stessi materiali e stesso nome) si fotografa e si mette una volta sola
    const all = [], seen = new Map();
    parts.forEach(pt => { pt.bi = []; pt.bx.forEach(c => { const s = ppSig(c); if (!seen.has(s)) { seen.set(s, all.length); pt.bi.push(all.length); all.push(c); } }); });
    const bshots = all.length ? await propBoxShots(all, wait, !!o.full) : [];
    wait.textContent = 'Creo il PDF…';
    const cl = clients[room.client], who = o.who || (cl ? cl.name : room.name);
    const D = propDoc(logo, mark, who.toUpperCase(), who, ids.length > 1 ? 'PROPOSTE' : 'PROPOSTA'), head0 = D.head;
    let pages = 0;
    parts.forEach(pt => {
      const pre = named ? pt.name.toUpperCase() : '';
      D.head = (t, c) => { pages++; head0(pre && t ? `${pre} · ${t}` : pre || t, c); };
      if (ids.length > 1) { ppPageDivider(D, pt); pages--; }
      if (pt.img.plan) ppPagePlan(D, pt.img.plan, 'PIANTA', true);
      else if (pt.img.planSvg) ppPagePlan(D, pt.img.planSvg, 'PIANTA', true);
      if (pt.img.top) ppPageTop(D, pt.img.top);
      (pt.img.views || []).forEach(s => { D.head(''); ppImg(D, s, ...PP_VIEW); D.foot(); });
      if (pt.img.swing) ppPagePlan(D, pt.img.swing, pt.sw.length > 1 ? 'PIANTA CON ESPOSITORI GIREVOLI APERTI' : 'PIANTA CON ESPOSITORE GIREVOLE APERTO');
      if (pt.bi.length) propBoxPages(D, pt.bi.map(i => all[i]), pt.bi.map(i => bshots[i]), !!o.full);
    });
    D.head = head0;
    wait.remove();
    if (!pages) return say('Nella proposta non c\'è nessuna pagina: scegline almeno una.');
    if (!gl && (o.top || o.views || parts.some(pt => pt.sw.length))) toast('Senza il 3D veloce la proposta ha solo la pianta disegnata e i box', 4500);
    return schDeliver(D.pdf, `${D.ymd}_${who.replace(/[^\w]+/g, '') || 'Negozio'}_${ids.length > 1 ? 'Proposte' : 'Proposta'}.pdf`, ids.length > 1 ? 'Le proposte sono pronte' : 'La proposta è pronta');
  } catch (e) { console.error(e); wait.remove(); say('Non riesco a creare la proposta (serve internet per il motore 3D e il PDF). Riprova.'); }
}
