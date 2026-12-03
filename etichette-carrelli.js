'use strict';
/* ════════════════════════════════════════════════════════════
   ETICHETTE CARRELLI (#/etichette/carrelli[/ID composizione]) — un'etichetta 40 × 30 mm per ogni carrello degli espositori
   girevoli. Metà sopra = campione di sinistra (lato A): freccia ◀ sul bordo sinistro, testo a sinistra. Metà sotto = campione
   di destra (lato B): freccia ▶ sul bordo destro, testo a destra. In mezzo una linea grigia sottile.
   Per ogni campione: la SERIE (maiuscolo, grassetto 8,6 pt) e sotto il colore (grassetto 8 pt) · la finitura (normale, grigia),
   solo R9 / R10 / R11 / Lappato / Lappato Antique. Niente marchio, formato, spessore o numero del carrello.
   Serie, colore e finitura vengono dai campioni negli espositori; si correggono nella scheda del carrello (la correzione resta
   ricordata per quel campione, ui.ecTxt). Sfondo bianco o nero. PDF: foglio A4 da ritagliare (4 × 9, centrato, bordo di taglio)
   oppure una pagina 40 × 30 mm per etichetta (stampante di etichette).
   Anteprima e PDF si disegnano dalla stessa lista di elementi (ecLayout), così sono identici.
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
.ec-modes { display: flex; gap: 4px; background: #efece6; border-radius: 10px; padding: 3px; width: max-content; max-width: 100%; margin: -4px 0 16px; }
.ec-modes button { border: none; background: none; border-radius: 8px; padding: 7px 14px; font: 700 13px var(--font-body); color: var(--mid); cursor: pointer; }
.ec-modes button.on { background: #fff; color: #1d1d20; box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.ec-bar { display: flex; gap: 10px 18px; align-items: center; flex-wrap: wrap; margin: 0 0 14px; font-size: 13px; color: var(--mid); }
.ec-bar select { font: 600 13px var(--font-body); padding: 7px 9px; border: 1px solid #ddd8cf; border-radius: 8px; background: #fff; color: #1d1d20; margin-left: 6px; max-width: 260px; }
.ec-seg { display: inline-flex; align-items: center; gap: 6px; }
.ec-seg span { display: inline-flex; background: #efece6; border-radius: 9px; padding: 2px; }
.ec-seg button { border: none; background: none; border-radius: 7px; padding: 6px 10px; font: 700 12.5px var(--font-body); color: var(--mid); cursor: pointer; }
.ec-seg button.on { background: #fff; color: #1d1d20; box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.ec-disp { display: flex; align-items: center; gap: 10px; margin: 22px 0 10px; flex-wrap: wrap; }
.ec-disp label { display: flex; align-items: center; gap: 8px; font: 700 16px var(--font-display); color: #1d1d20; cursor: pointer; }
.ec-disp input { width: 18px; height: 18px; margin: 0; accent-color: var(--red); }
.ec-disp span { font-size: 12.5px; color: var(--mid); }
.ec-list { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
.ec-card canvas { aspect-ratio: 4 / 3; max-width: 280px; margin: 0 auto 4px; }
.ec-card .ec-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ec-card .ec-side { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.ec-card .ec-side .t { display: flex; align-items: center; gap: 4px; font: 700 11px var(--font-body); letter-spacing: .04em; text-transform: uppercase; color: var(--mid); }
.ec-card .ec-side .t button { margin-left: auto; border: none; background: none; color: var(--red); cursor: pointer; padding: 0 2px; font: 700 11px var(--font-body); }
.ec-card .ec-side input, .ec-card .ec-side select { width: 100%; box-sizing: border-box; }
.ec-card .ec-side input[data-f="s"] { text-transform: uppercase; }
.ec-card .ec-side input[data-f="c"] { text-transform: none; }
.ec-card .ec-side.empty { color: #aaa; font-size: 12px; }
.ec-card .ec-side .bad { border-color: #e08a80; background: #fff4f2; }
.ec-card.miss { border-color: #e7b8b8; }
.ec-card .ec-miss { font-size: 11.5px; color: var(--red); font-weight: 600; }
.ec-card .ec-miss:empty { display: none; }
</style>`);

const EC_W = 40, EC_H = 30, EC_FINS = ['R9', 'R10', 'R11', 'Lappato', 'Lappato Antique'];
const EC_PT = 0.3528, EC_CAP = 0.718;                  // mm per punto; altezza delle maiuscole di Helvetica
const EC_M = 1.4, EC_AW = 1.9, EC_AH = 2.9, EC_AG = 1.2;   // margine, freccia (larga, alta), spazio freccia-testo (mm)
const EC_TH = { w: { bg: '#ffffff', fg: '#111111', fin: '#555555', line: '#9a9a9a' }, n: { bg: '#121212', fg: '#ffffff', fin: '#bdbdbd', line: '#8c8c8c' } };
/* larghezze dei caratteri di Helvetica e Helvetica-Bold (millesimi di em, metriche Adobe, da spazio a ~): quelle con cui il PDF
   scrive i testi. Il browser misura con il suo carattere (Arial, o un grassetto finto più stretto): le posizioni si calcolano da
   qui e nell'anteprima ogni testo si stira alla sua larghezza vera, così anteprima e PDF coincidono */
const EC_AFM = {
  n: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  b: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]
};
const EC_AFM_X = { 'Æ': [1000, 1000], 'æ': [889, 889], 'Ø': [778, 778], 'ø': [611, 611], 'ß': [611, 611], 'Œ': [1000, 1000], 'œ': [944, 944],
  'Ð': [722, 722], 'ð': [556, 611], 'Þ': [667, 667], 'þ': [556, 611], '·': [278, 278], '«': [556, 556], '»': [556, 556], '°': [400, 400], '×': [584, 584],
  '€': [556, 556], '–': [556, 556], '—': [1000, 1000], '‘': [222, 278], '’': [222, 278], '“': [333, 500], '”': [333, 500], '…': [1000, 1000], '•': [350, 350], '\u00a0': [278, 278] };
/* larghezza (mm) di un testo a p punti; le lettere accentate come la lettera senza accento */
function ecW(t, p, bold) {
  let u = 0;
  for (const ch of String(t)) {
    const x = EC_AFM_X[ch]; if (x) { u += x[bold ? 1 : 0]; continue; }
    let c = ch.charCodeAt(0); if (c < 32 || c > 126) c = ch.normalize('NFD').charCodeAt(0);
    u += c >= 32 && c <= 126 ? EC_AFM[bold ? 'b' : 'n'][c - 32] : 556;
  }
  return u / 1000 * p * EC_PT;
}
let ecCtx = null, ecOff = new Set();                    // cliente scelto ('' = espositori senza cliente); carrelli tolti dalla stampa ('id|n')

/* finitura per l'etichetta: solo la sigla R9 / R10 / R11, oppure Lappato / Lappato Antique.
   Più finiture diverse (campione messo senza scegliere il codice) o nessuna sigla: '' = da scegliere */
function ecFin(s) {
  const v = [...new Set((s.f || []).map(f => /lappato antique/i.test(f) ? 'Lappato Antique' : /lappat/i.test(f) ? 'Lappato' : ((/\bR(9|10|11)\b/.exec(f) || [])[0] || '')))];
  return v.length === 1 ? v[0] : '';
}
/* un lato del carrello: il campione del posto, con la correzione ricordata per quel campione */
function ecSide(c, i) {
  const k = c.slots[i], s = k && SAMPLE[k]; if (!s) return null;
  const my = (ui.ecTxt || {})[k];
  return { k, i, s: my ? my.s : String(s.s || '').toUpperCase(), c: my ? my.c : String(s.c || ''), f: my ? my.f : ecFin(s), mod: !!my };
}
const ecSwing = c => { const d = c && DISP[c.disp]; return !!d && d.mode === 'swing' && d.sides === 2; };
/* i carrelli con almeno un campione: il posto N del lato A a sinistra, il posto N del lato B a destra */
function ecCarts(c) {
  const L = Math.floor(c.slots.length / 2);
  return Array.from({ length: L }, (_, h) => ({ c, h, id: c.id + '|' + h, l: ecSide(c, h), r: ecSide(c, h + L) })).filter(x => x.l || x.r);
}
/* gli espositori girevoli con campioni di un cliente ('' = quelli senza cliente, non nei pacchetti) */
const ecComps = cid => (cid ? visibleComps(cid) : Object.values(comps).filter(c => !c.client && !c.pack).sort((a, b) => a.name.localeCompare(b.name)))
  .filter(c => ecSwing(c) && c.slots.some(k => k && SAMPLE[k]));
function ecCtxs() {
  const out = Object.entries(clients).map(([id, cl]) => ({ id, name: cl.name || 'Cliente' })).filter(x => ecComps(x.id).length).sort((a, b) => a.name.localeCompare(b.name));
  if (ecComps('').length) out.push({ id: '', name: 'Espositori senza cliente' });
  return out;
}
const ecMissing = sd => sd ? [!String(sd.s || '').trim() && 'serie', !String(sd.c || '').trim() && 'colore', !sd.f && 'finitura'].filter(Boolean) : [];

/* ── impaginazione in mm (y dei testi = linea di base): { k: 'rect' | 'line' | 'tri' | 't' } ── */
function ecLayout(cart, th) {
  const T = EC_TH[th] || EC_TH.w, out = [{ k: 'rect', x: 0, y: 0, w: EC_W, h: EC_H, col: T.bg }];
  out.push({ k: 'line', x1: 1.5, y1: EC_H / 2, x2: EC_W - 1.5, y2: EC_H / 2, w: 0.2, col: T.line });
  [cart.l, cart.r].forEach((sd, half) => { if (sd) ecHalf(out, sd, half, T); });
  return out;
}
/* metà etichetta: sopra (half 0) il campione di sinistra, sotto (half 1) quello di destra */
function ecHalf(out, sd, half, T) {
  const right = half === 1, x0 = right ? EC_M : EC_M + EC_AW + EC_AG, x1 = right ? EC_W - EC_M - EC_AW - EC_AG : EC_W - EC_M, W = x1 - x0;
  const ser = String(sd.s || '').toUpperCase().trim(), col = String(sd.c || '').trim(), fin = sd.f && sd.f !== '-' ? sd.f : '';
  const toks = col.split(/\s+/).filter(Boolean).map(t => ({ t, b: 1 }));
  if (fin) toks.push({ t: (toks.length ? '· ' : '') + fin, b: 0 });      // "Colore · Finitura": il puntino va con la finitura
  const tw = (tk, p) => ecW(tk.t, p, !!tk.b), sw = p => ecW(' ', p, false);
  const lineW = (ln, p) => ln.reduce((a, tk, i) => a + tw(tk, p) + (i ? sw(p) : 0), 0);
  const wrap = p => { const ls = []; let cur = []; toks.forEach(tk => { if (cur.length && lineW(cur.concat(tk), p) > W) { ls.push(cur); cur = [tk]; } else cur.push(tk); }); if (cur.length) ls.push(cur); return ls; };
  const lay = k => {   // k: riduzione (1 = misure piene), se il blocco non sta in altezza
    // serie: una riga, che si rimpicciolisce fino a 6,5 pt; se non basta, due righe spezzate il più possibile a metà
    let sp = 8.6 * k, sl = ser ? [ser] : [];
    if (ser) {
      sp = Math.min(8.6 * k, 8.6 * W / ecW(ser, 8.6, true));
      const ws = ser.split(/\s+/);
      if (sp < 6.5 * k && ws.length > 1) {
        let best = null;
        for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(ecW(a, 8.6, true), ecW(b, 8.6, true)); if (!best || m < best.m) best = { m, l: [a, b] }; }
        sl = best.l; sp = Math.min(8.6 * k, 8.6 * W / best.m);
      }
    }
    // colore · finitura: una riga (rimpicciolita fino a 7 pt), se no a capo tra le parole
    let cp = 8 * k, cl = toks.length ? [toks] : [];
    if (toks.length && lineW(toks, cp) > W) {
      const p1 = cp * W / lineW(toks, cp);
      if (p1 >= 7 * k) cp = p1;
      else { cl = wrap(cp); const wm = Math.max(...cl.map(l => lineW(l, cp))); if (wm > W) { cp = Math.max(4.5, cp * W / wm); cl = wrap(cp); } }
    }
    const lsS = sp * EC_PT * 1.18, gap = cp * EC_PT * 1.31, lsC = cp * EC_PT * 1.18, capS = sp * EC_PT * EC_CAP, capC = cp * EC_PT * EC_CAP;
    const h = (sl.length ? capS + (sl.length - 1) * lsS + (cl.length ? gap + (cl.length - 1) * lsC : 0) : cl.length ? capC + (cl.length - 1) * lsC : 0);
    return { sp, sl, cp, cl, lsS, gap, lsC, capS, capC, h };
  };
  let L = lay(1);
  if (L.h > 12.6) L = lay(12.6 / L.h);                  // non sta nella metà (15 mm meno i margini): tutto più piccolo
  // il blocco (dall'alto delle maiuscole della prima riga alla base dell'ultima) centrato nella sua metà
  const top = half * EC_H / 2 + (EC_H / 2 - L.h) / 2;
  let y = top + (L.sl.length ? L.capS : L.capC);
  const ya = L.sl.length ? top + (L.capS + (L.sl.length - 1) * L.lsS) / 2 : top + L.capC / 2;   // freccia: a metà della serie
  out.push({ k: 'tri', col: T.fg, p: right ? [[EC_W - EC_M, ya], [EC_W - EC_M - EC_AW, ya - EC_AH / 2], [EC_W - EC_M - EC_AW, ya + EC_AH / 2]]
    : [[EC_M, ya], [EC_M + EC_AW, ya - EC_AH / 2], [EC_M + EC_AW, ya + EC_AH / 2]] });
  L.sl.forEach((t, i) => {
    if (i) y += L.lsS;
    out.push({ k: 't', t, x: right ? x1 - ecW(t, L.sp, true) : x0, y, p: L.sp, b: 1, col: T.fg });
  });
  L.cl.forEach((ln, i) => {
    y += i ? L.lsC : L.sl.length ? L.gap : 0;
    let x = right ? x1 - lineW(ln, L.cp) : x0;
    ln.forEach(tk => { out.push({ k: 't', t: tk.t, x, y, p: L.cp, b: tk.b, col: tk.b ? T.fg : T.fin }); x += tw(tk, L.cp) + sw(L.cp); });
  });
}
/* la stessa lista disegnata su un canvas (S = pixel per mm) e nel PDF (ox, oy = angolo dell'etichetta nella pagina, mm) */
function ecPaint(cv, els, S) {
  cv.width = Math.round(EC_W * S); cv.height = Math.round(EC_H * S);
  const g = cv.getContext('2d'); g.textBaseline = 'alphabetic';
  els.forEach(e => {
    if (e.k === 'rect') { g.fillStyle = e.col; g.fillRect(e.x * S, e.y * S, e.w * S, e.h * S); }
    else if (e.k === 'line') { g.strokeStyle = e.col; g.lineWidth = e.w * S; g.beginPath(); g.moveTo(e.x1 * S, e.y1 * S); g.lineTo(e.x2 * S, e.y2 * S); g.stroke(); }
    else if (e.k === 'tri') { g.fillStyle = e.col; g.beginPath(); e.p.forEach(([x, y], i) => i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S)); g.closePath(); g.fill(); }
    else {   // stirato alla larghezza che avrà nel PDF
      g.fillStyle = e.col; g.font = `${e.b ? 'bold ' : ''}${e.p * EC_PT * S}px Helvetica, Arial, sans-serif`;
      const m = g.measureText(e.t).width; g.save(); g.translate(e.x * S, e.y * S); if (m > 0) g.scale(ecW(e.t, e.p, e.b) * S / m, 1); g.fillText(e.t, 0, 0); g.restore();
    }
  });
}
const ecRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function ecPdfDraw(pdf, els, ox, oy) {
  els.forEach(e => {
    if (e.k === 'rect') { pdf.setFillColor(...ecRGB(e.col)); pdf.rect(ox + e.x, oy + e.y, e.w, e.h, 'F'); }
    else if (e.k === 'line') { pdf.setDrawColor(...ecRGB(e.col)); pdf.setLineWidth(e.w); pdf.line(ox + e.x1, oy + e.y1, ox + e.x2, oy + e.y2); }
    else if (e.k === 'tri') { const [a, b, c] = e.p; pdf.setFillColor(...ecRGB(e.col)); pdf.triangle(ox + a[0], oy + a[1], ox + b[0], oy + b[1], ox + c[0], oy + c[1], 'F'); }
    else { pdf.setFont('helvetica', e.b ? 'bold' : 'normal'); pdf.setFontSize(e.p); pdf.setTextColor(...ecRGB(e.col)); pdf.text(e.t, ox + e.x, oy + e.y); }
  });
}
const ecTheme = () => ui.ecTheme === 'n' ? 'n' : 'w';
const ecDraw = (cv, cart) => ecPaint(cv, ecLayout(cart, ecTheme()), 14 * (window.devicePixelRatio || 1));

/* scelta tra le etichette dei campioni e quelle dei carrelli (in cima alla sezione Etichette) */
const ecModes = cur => `<div class="ec-modes"><button class="${cur === 'campioni' ? 'on' : ''}" onclick="go('#/etichette')">Campioni 40 × 20</button>` +
  `<button class="${cur === 'carrelli' ? 'on' : ''}" onclick="go('#/etichette/carrelli')">Carrelli girevoli 40 × 30</button></div>`;
const ecAll = () => ecComps(ecCtx).flatMap(ecCarts);
const ecSel = () => ecAll().filter(x => !ecOff.has(x.id));

function renderCarrelli(only) {
  const v = document.getElementById('viewEtichette'), ctxs = ecCtxs();
  // arrivando da un espositore: il suo cliente, con scelti solo i suoi carrelli
  if (only && comps[only]) {
    ecCtx = comps[only].client || '';
    ecOff = new Set(ecComps(ecCtx).filter(c => c.id !== only).flatMap(c => ecCarts(c).map(x => x.id)));
    history.replaceState(null, '', '#/etichette/carrelli');
  }
  if (ecCtx == null || !ctxs.some(x => x.id === ecCtx)) ecCtx = ctxs.some(x => x.id === ui.ecCtx) ? ui.ecCtx : ctxs.length ? ctxs[0].id : '';
  const list = ecComps(ecCtx), seg = (k, val, lbl) => `<button class="${(ui[k] || (k === 'ecTheme' ? 'w' : 'a4')) === val ? 'on' : ''}" onclick="ecSet('${k}', '${val}')">${lbl}</button>`;
  v.innerHTML = `<div class="vwrap">
    <div class="vhead"><button class="btn" onclick="go('#/')"><svg class="ic"><use href="#i-left"/></svg> Clienti</button><h2>Etichette carrelli</h2>
      ${list.length ? `<button class="btn red" id="ecPdf" onclick="ecPDF()" title="Il PDF a misura reale delle etichette scelte"><svg class="ic"><use href="#i-printer"/></svg> Crea PDF <span class="et-c"></span></button>` : ''}</div>
    ${ecModes('carrelli')}
    <div class="et-intro">Un'etichetta 40 × 30 mm per ogni carrello degli espositori girevoli: sopra il campione di <b>sinistra</b> (lato A),
      sotto quello di <b>destra</b> (lato B). Serie, colore e finitura vengono dai campioni negli espositori: quello che manca è in rosso,
      correggilo sotto l'anteprima (resta ricordato per quel campione). Tocca l'anteprima per togliere o rimettere un carrello.</div>
    ${ctxs.length ? `<div class="ec-bar">
      <label>Espositori di<select id="ecCtx">${ctxs.map(x => `<option value="${esc(x.id)}"${x.id === ecCtx ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <span class="ec-seg">Sfondo <span>${seg('ecTheme', 'w', 'Bianco')}${seg('ecTheme', 'n', 'Nero')}</span></span>
      <span class="ec-seg">PDF <span>${seg('ecFmt', 'a4', 'Foglio A4 (4 × 9)')}${seg('ecFmt', 'lab', 'Stampante etichette')}</span></span></div>
    <div class="et-bar"><b id="ecTot"></b><span id="ecCp"></span>
      <button class="btn" onclick="ecPick(true)"><svg class="ic"><use href="#i-select"/></svg> Tutti</button><button class="btn" onclick="ecPick(false)"><svg class="ic"><use href="#i-square"/></svg> Nessuno</button></div>`
    : `<div class="card" style="padding:18px">Nessun espositore girevole con campioni. Metti i campioni in un girevole (60×120, 100×100, 120×120, 160×160 o slabs 120×278) e torna qui.</div>`}
    ${list.map(c => {
      const d = DISP[c.disp], carts = ecCarts(c);
      return `<div class="ec-disp"><label><input type="checkbox" data-comp="${esc(c.id)}"> ${esc(c.name)}</label><span>${esc(d.name)} · ${carts.length} ${carts.length === 1 ? 'carrello' : 'carrelli'}</span></div>
      <div class="et-list ec-list">${carts.map(x => ecCardHTML(x, d)).join('')}</div>`;
    }).join('')}
  </div>`;
  const sel = document.getElementById('ecCtx');
  if (sel) sel.addEventListener('change', () => { ecCtx = sel.value; ui.ecCtx = ecCtx; saveUI(); renderCarrelli(); });
  const byId = Object.fromEntries(ecAll().map(x => [x.id, x]));
  v.querySelectorAll('.ec-card').forEach(card => {
    let cart = byId[card.dataset.id]; const cv = card.querySelector('canvas');
    ecDraw(cv, cart);
    card.querySelectorAll('[data-side]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
      const sd = cart[el.dataset.side], box = card.querySelector(`.ec-side[data-s="${el.dataset.side}"]`);
      const val = f => box.querySelector(`[data-f="${f}"]`).value;
      ui.ecTxt = Object.assign({}, ui.ecTxt, { [sd.k]: { s: val('s').toUpperCase(), c: val('c'), f: val('f') } });   // ricordata per il campione
      saveUI();
      cart = byId[card.dataset.id] = Object.assign({}, cart, { [el.dataset.side]: ecSide(cart.c, sd.i) });
      ecDraw(cv, cart); ecMark(card, cart);
    }));
    card.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation(); const t = Object.assign({}, ui.ecTxt); delete t[cart[b.dataset.reset].k]; ui.ecTxt = t; saveUI(); renderCarrelli();
    }));
    const ck = card.querySelector('input[data-on]'), set = on => { if (on) ecOff.delete(cart.id); else ecOff.add(cart.id); ecSync(); };
    ck.addEventListener('change', () => set(ck.checked));
    cv.addEventListener('click', () => set(ecOff.has(cart.id)));
    ecMark(card, cart);
  });
  v.querySelectorAll('input[data-comp]').forEach(ck => ck.addEventListener('change', () => {
    ecCarts(comps[ck.dataset.comp]).forEach(x => { if (ck.checked) ecOff.delete(x.id); else ecOff.add(x.id); }); ecSync();
  }));
  ecSync();
}
function ecCardHTML(x, d) {
  const n = x.c.slots.length, L = Math.floor(n / 2);
  const side = (k, i, lbl) => {
    const sd = x[k];
    if (!sd) return `<div class="ec-side empty" data-s="${k}"><div class="t">${lbl} · ${esc(slotName(d, i, n, x.c))}</div>vuoto</div>`;
    const fins = EC_FINS.includes(sd.f) || !sd.f || sd.f === '-' ? EC_FINS : EC_FINS.concat(sd.f);
    return `<div class="ec-side" data-s="${k}"><div class="t">${lbl} · ${esc(slotName(d, i, n, x.c))}${sd.mod ? `<button data-reset="${k}" title="Torna ai dati del campione">↺</button>` : ''}</div>
      <input data-side="${k}" data-f="s" value="${esc(sd.s)}" placeholder="Serie">
      <input data-side="${k}" data-f="c" value="${esc(sd.c)}" placeholder="Colore">
      <select data-side="${k}" data-f="f"><option value=""${!sd.f ? ' selected' : ''}>Finitura da scegliere</option>${fins.map(f => `<option${f === sd.f ? ' selected' : ''}>${esc(f)}</option>`).join('')}<option value="-"${sd.f === '-' ? ' selected' : ''}>Nessuna finitura</option></select></div>`;
  };
  return `<div class="card et-card ec-card" data-id="${esc(x.id)}">
    <label class="et-sel"><input type="checkbox" data-on> Carrello ${x.h + 1}</label><canvas title="Tocca per sceglierlo o toglierlo"></canvas>
    <div class="ec-sides">${side('l', x.h, '◀ Sinistra')}${side('r', x.h + L, 'Destra ▶')}</div><div class="ec-miss"></div></div>`;
}
/* dati che mancano: in rosso (si stampa lo stesso, senza quella parte) */
function ecMark(card, cart) {
  const miss = [];
  ['l', 'r'].forEach(k => {
    const m = ecMissing(cart[k]), box = card.querySelector(`.ec-side[data-s="${k}"]`);
    box.querySelectorAll('[data-f]').forEach(el => el.classList.toggle('bad', m.includes({ s: 'serie', c: 'colore', f: 'finitura' }[el.dataset.f])));
    if (m.length) miss.push((k === 'l' ? 'sinistra' : 'destra') + ': ' + m.join(', '));
  });
  card.classList.toggle('miss', !!miss.length);
  card.querySelector('.ec-miss').textContent = miss.length ? 'Manca ' + miss.join(' · ') : '';
}
function ecSync() {
  const v = document.getElementById('viewEtichette'), all = ecAll(), sel = all.filter(x => !ecOff.has(x.id));
  v.querySelectorAll('.ec-card').forEach(c => { const on = !ecOff.has(c.dataset.id); c.classList.toggle('off', !on); c.querySelector('input[data-on]').checked = on; });
  v.querySelectorAll('input[data-comp]').forEach(ck => {
    const ids = ecCarts(comps[ck.dataset.comp]).map(x => x.id), n = ids.filter(id => !ecOff.has(id)).length;
    ck.checked = n === ids.length; ck.indeterminate = n > 0 && n < ids.length;
  });
  const a4 = ui.ecFmt !== 'lab', pages = a4 ? Math.ceil(sel.length / 36) : sel.length;
  const t = v.querySelector('#ecTot'); if (t) t.textContent = `${sel.length} di ${all.length} ${all.length === 1 ? 'carrello scelto' : 'carrelli scelti'}`;
  const c = v.querySelector('#ecCp'); if (c) c.textContent = sel.length ? `· nel PDF ${pages} ${a4 ? (pages === 1 ? 'foglio A4' : 'fogli A4') : (pages === 1 ? 'pagina 40 × 30' : 'pagine 40 × 30')}` : '· nessuno da stampare';
  const b = v.querySelector('#ecPdf'); if (b) { b.disabled = !sel.length; b.querySelector('.et-c').textContent = sel.length ? `(${sel.length})` : ''; }
}
function ecPick(all) { ecAll().forEach(x => { if (all) ecOff.delete(x.id); else ecOff.add(x.id); }); ecSync(); }
function ecSet(k, val) {   // sfondo (bianco / nero) e tipo di PDF (foglio A4 / stampante di etichette)
  ui[k] = val; saveUI();
  const v = document.getElementById('viewEtichette');
  v.querySelectorAll(`.ec-seg button[onclick*="'${k}'"]`).forEach(b => b.classList.toggle('on', b.getAttribute('onclick').includes(`'${val}'`)));
  if (k === 'ecTheme') { const byId = Object.fromEntries(ecAll().map(x => [x.id, x])); v.querySelectorAll('.ec-card').forEach(card => ecDraw(card.querySelector('canvas'), byId[card.dataset.id])); }
  ecSync();
}
/* il PDF a misura reale: foglio A4 con la griglia 4 × 9 centrata (bordo grigio di taglio attorno a ogni etichetta)
   oppure una pagina 40 × 30 mm per etichetta */
async function ecPDF() {
  const list = ecSel();
  if (!list.length) return toast('Nessun carrello scelto: scegline almeno uno');
  try { await loadPdfLibs(); } catch (e) { return toast('Non riesco a preparare il PDF: controlla la connessione'); }
  const th = ecTheme(), a4 = ui.ecFmt !== 'lab';
  let pdf;
  if (a4) {
    const C = 4, R = 9, x0 = (210 - C * EC_W) / 2, y0 = (297 - R * EC_H) / 2;
    pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    list.forEach((cart, i) => {
      const j = i % (C * R); if (i && !j) pdf.addPage('a4', 'portrait');
      const ox = x0 + (j % C) * EC_W, oy = y0 + Math.floor(j / C) * EC_H;
      ecPdfDraw(pdf, ecLayout(cart, th), ox, oy);
      pdf.setDrawColor(170, 170, 170); pdf.setLineWidth(0.1); pdf.rect(ox, oy, EC_W, EC_H, 'S');
    });
  } else {
    pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: [EC_W, EC_H], compress: true });
    list.forEach((cart, i) => { if (i) pdf.addPage([EC_W, EC_H], 'landscape'); ecPdfDraw(pdf, ecLayout(cart, th), 0, 0); });
  }
  const who = ecCtx ? (clients[ecCtx] || {}).name || 'cliente' : 'senza-cliente';
  schDeliver(pdf, `etichette-carrelli-${String(who).toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')}.pdf`, list.length === 1 ? 'Etichetta carrello' : list.length + ' etichette carrelli');
}
