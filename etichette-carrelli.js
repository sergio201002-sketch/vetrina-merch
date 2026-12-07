'use strict';
/* ════════════════════════════════════════════════════════════
   ETICHETTE CARRELLI (#/etichette/carrelli[/ID composizione]) — un'etichetta 40 × 30 mm per ogni carrello degli espositori
   girevoli. Metà sopra = campione di sinistra (lato A): freccia ◀ sul bordo sinistro, testo a sinistra. Metà sotto = campione
   di destra (lato B): freccia ▶ sul bordo destro, testo a destra. In mezzo una linea grigia sottile.
   Per ogni campione: la SERIE (maiuscolo, grassetto 8,6 pt) e sotto il colore (grassetto 8 pt) · la finitura (normale, grigia),
   solo R9 / R10 / R11 / Lappato / Lappato Antique. Niente marchio, formato, spessore o numero del carrello.
   Serie, colore e finitura vengono dai campioni negli espositori; si correggono nella scheda del carrello (la correzione resta
   ricordata per quel campione, ui.ecTxt). Sfondo bianco o nero. Foglio A4 da ritagliare (4 × 9, centrato, bordo di taglio)
   oppure un'etichetta 40 × 30 mm per pagina (stampante di etichette); in JPEG un'immagine per etichetta, solo l'etichetta.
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
.ec-grp { background: #fff; border: 1px solid #e4e0d8; border-radius: 12px; margin: 0 0 10px; }
.ec-disp { display: flex; align-items: center; gap: 12px; padding: 6px 14px; }
.ec-disp input { width: 18px; height: 18px; margin: 0; flex: none; accent-color: var(--red); cursor: pointer; }
.ec-tog { flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; border: none; background: none; padding: 8px 0; cursor: pointer; text-align: left; font: inherit; color: inherit; }
.ec-tog .ic { flex: none; transition: transform .15s; color: var(--mid); }
.ec-grp.open .ec-tog .ic { transform: rotate(90deg); }
.ec-tog b { font: 700 16px var(--font-display); color: #1d1d20; }
.ec-tog .ec-sub { font-size: 12.5px; color: var(--mid); }
.ec-tog .ec-cnt { margin-left: auto; font-size: 12.5px; font-weight: 600; color: var(--mid); }
.ec-tog .ec-cnt .r { color: var(--red); }
.ec-tog .ec-cnt .a { color: #9a6200; }
.ec-grp > .ec-list { padding: 4px 14px 14px; }
.ec-grp:not(.open) > .ec-list { display: none; }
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
.ec-card .ec-alts { display: flex; gap: 4px; flex-wrap: wrap; }
.ec-card .ec-alts[hidden] { display: none; }
.ec-card .ec-alts button { border: 1px solid #e3b25a; background: #fff8ea; color: #7a4d00; border-radius: 6px; padding: 4px 9px; font: 700 11.5px var(--font-body); cursor: pointer; }
.ec-card .ec-alt { font-size: 11.5px; color: #9a6200; font-weight: 600; }
.ec-card .ec-alt:empty { display: none; }
</style>`);

const EC_W = 40, EC_H = 30, EC_FINS = ['R9', 'R10', 'R11', 'Lappato', 'Lappato Antique'];
const EC_PT = 0.3528;                                   // mm per punto
// misure del codice di riferimento (layoutD4 / drawD4): margine, inizio del testo dopo la freccia, margine verticale di ogni metà (mm)
const EC_PAD = 1.6, EC_AX = 4.4, EC_VP = 1.3;
const EC_TH = { w: { bg: '#ffffff', fg: '#111111', fin: '#555555', line: '#999999' }, n: { bg: '#111111', fg: '#ffffff', fin: '#c4c4c4', line: '#8a8a8a' } };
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
let ecOpen = new Set();                                  // espositori aperti (la pagina parte con l'elenco chiuso)

/* finiture per l'etichetta: solo la sigla R9 / R10 / R11, oppure Lappato / Lappato Antique.
   Campione messo senza scegliere il codice, con più finiture: sull'etichetta tutte ("R10 / R11") finché non si tocca quella giusta */
const ecFins = s => EC_FINS.filter(x => (s.f || []).some(f => (/lappato antique/i.test(f) ? 'Lappato Antique' : /lappat/i.test(f) ? 'Lappato' : ((/\bR(9|10|11)\b/.exec(f) || [])[0] || '')) === x));
/* un lato del carrello: il campione del posto, con la correzione ricordata per quel campione */
function ecSide(c, i) {
  const k = c.slots[i], s = k && SAMPLE[k]; if (!s) return null;
  const my = (ui.ecTxt || {})[k], fs = ecFins(s), f = my ? my.f : fs.join(' / ');
  return { k, i, s: my ? my.s : String(s.s || '').toUpperCase(), c: my ? my.c : String(s.c || ''), f, mod: !!my, alt: fs.length > 1 && f === fs.join(' / ') ? fs : [] };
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

/* ── impaginazione in mm (y dei testi = linea di base): { k: 'rect' | 'line' | 'tri' | 't' }.
   Misure e calcolo della dimensione del testo come layoutD4 / drawD4 del codice di riferimento ── */
function ecLayout(cart, th) {
  const T = EC_TH[th] || EC_TH.w, out = [{ k: 'rect', x: 0, y: 0, w: EC_W, h: EC_H, col: T.bg }];
  out.push({ k: 'line', x1: EC_PAD, y1: EC_H / 2, x2: EC_W - EC_PAD, y2: EC_H / 2, w: 0.15, col: T.line });
  [cart.l, cart.r].forEach((sd, half) => { if (sd) ecHalf(out, sd, half, T); });
  return out;
}
/* il testo in righe larghe al massimo w mm (non più di max): senza force null se una parola non ci sta o servono più righe;
   con force la parola si spezza e l'ultima riga finisce con … */
function ecWrap(text, p, b, w, max, force) {
  const tw = t => ecW(t, p, b), words = text.split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (let wd of words) {
    if (tw(wd) > w) {
      if (!force) return null;
      while (tw(wd) > w && wd.length > 1) { let k = wd.length - 1; while (k > 1 && tw(wd.slice(0, k)) > w) k--; if (cur) { lines.push(cur); cur = ''; } lines.push(wd.slice(0, k)); wd = wd.slice(k); }
    }
    const tr = cur ? cur + ' ' + wd : wd;
    if (tw(tr) <= w) cur = tr; else { lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) {
    if (!force) return null;
    const l = lines.slice(0, max); let last = l[max - 1] + '…';
    while (tw(last) > w && last.length > 2) last = last.slice(0, -2) + '…';
    l[max - 1] = last; return l;
  }
  return lines;
}
/* metà etichetta: sopra (half 0) il campione di sinistra, sotto (half 1) quello di destra.
   Serie 8,6 pt, su due righe quando non sta su una; colore · finitura 8 pt (non più della serie), che si rimpicciolisce
   fino a circa due terzi e poi va a capo (colore e finitura su righe loro). Se il blocco non sta nella metà, si riduce tutto. */
function ecHalf(out, sd, half, T) {
  const right = half === 1, w = EC_W - EC_PAD - EC_AX, hh = EC_H / 2 - 2 * EC_VP, y0 = half * EC_H / 2;
  const ser = String(sd.s || '').toUpperCase().trim(), col = String(sd.c || '').trim(), fin = sd.f && sd.f !== '-' ? sd.f : '';
  const runW = r => r.reduce((a, q) => a + ecW(q.t, q.p, q.b), 0);
  let rows = [], h = 0;
  for (let g = 1; g >= 0.4; g -= 0.03) {
    const force = g < 0.43;
    let y = 0, sp = 8.6 * g, ls = null;
    rows = [];
    if (ser) {
      let s = 1;
      while (s > 0.45 && !(ls = ecWrap(ser, sp * s, 1, w, 2, false))) s -= 0.03;
      if (!ls) ls = ecWrap(ser, sp * s, 1, w, 2, true);
      sp *= s;
      ls.forEach(t => { rows.push({ y, r: [{ t, p: sp, b: 1, col: T.fg }] }); y += sp * EC_PT * 1.12; });
      y += 0.5;
    }
    let ip = Math.min(8 * g, ser ? sp * 0.95 : 99);
    if (col || fin) {
      const one = () => [col && { t: col, p: ip, b: 1, col: T.fg }, col && fin && { t: ' · ', p: ip, b: 0, col: T.fin }, fin && { t: fin, p: ip, b: 0, col: T.fin }].filter(Boolean);
      for (let s = 1; s > 0.6 && runW(one()) > w; s -= 0.03) ip *= 0.97;
      if (runW(one()) <= w) { rows.push({ y, r: one() }); y += ip * EC_PT * 1.15; }
      else [[col, 1, T.fg], [fin, 0, T.fin]].forEach(([t, b, c]) => {
        if (t) ecWrap(t, ip, b, w, 2, true).forEach(l => { rows.push({ y, r: [{ t: l, p: ip, b, col: c }] }); y += ip * EC_PT * 1.15; });
      });
    }
    h = y;
    if (y <= hh || force) break;
  }
  // il blocco centrato nella metà; la freccia a metà della prima riga
  const oy = y0 + EC_VP + Math.max(0, (hh - h) / 2), x = right ? EC_W - EC_AX : EC_AX;
  let mid = y0 + EC_H / 4;
  rows.forEach((row, j) => {
    const p = row.r[0].p, base = oy + row.y + p * EC_PT * 0.92;
    if (!j) mid = base - p * EC_PT * 0.36;
    let xx = right ? x - runW(row.r) : x;
    row.r.forEach(q => { out.push({ k: 't', t: q.t, x: xx, y: base, p: q.p, b: q.b, col: q.col }); xx += ecW(q.t, q.p, q.b); });
  });
  out.push({ k: 'tri', col: T.fg, p: right ? [[EC_W - 1.3, mid], [EC_W - 3.3, mid - 1.5], [EC_W - 3.3, mid + 1.5]] : [[1.3, mid], [3.3, mid - 1.5], [3.3, mid + 1.5]] });
}
/* la stessa lista disegnata su un canvas (S = pixel per mm) e nel PDF (ox, oy = angolo dell'etichetta nella pagina, mm) */
function ecPaint(cv, els, S) {
  cv.width = Math.round(EC_W * S); cv.height = Math.round(EC_H * S);
  const g = cv.getContext('2d'); g.textBaseline = 'alphabetic';
  els.forEach(e => {
    if (e.k === 'rect') { g.fillStyle = e.col; g.fillRect(e.x * S, e.y * S, Math.ceil(e.w * S), Math.ceil(e.h * S)); }   // fino all'ultimo pixel (nel JPEG niente filo scuro sul bordo)
    else if (e.k === 'line') { g.strokeStyle = e.col; g.lineWidth = e.w * S; g.beginPath(); g.moveTo(e.x1 * S, e.y1 * S); g.lineTo(e.x2 * S, e.y2 * S); g.stroke(); }
    else if (e.k === 'tri') { g.fillStyle = e.col; g.beginPath(); e.p.forEach(([x, y], i) => i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S)); g.closePath(); g.fill(); }
    else {   // stirato alla larghezza che avrà nel PDF
      g.fillStyle = e.col; g.font = `${e.b ? 'bold ' : ''}${e.p * EC_PT * S}px Arial, Helvetica, sans-serif`;   // Arial prima: ha le misure di Helvetica e il grassetto vero anche dove è installata una Helvetica solo normale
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
  `<button class="${cur === 'nere' ? 'on' : ''}" onclick="go('#/etichette/nere')">Nere 50 × 20</button>` +
  `<button class="${cur === 'carrelli' ? 'on' : ''}" onclick="go('#/etichette/carrelli')">Carrelli girevoli 40 × 30</button></div>`;
const ecAll = () => ecComps(ecCtx).flatMap(ecCarts);
const ecSel = () => ecAll().filter(x => !ecOff.has(x.id));

function renderCarrelli(only) {
  const v = document.getElementById('viewEtichette'), ctxs = ecCtxs();
  // arrivando da un espositore: il suo cliente, con scelti solo i suoi carrelli
  if (only && comps[only]) {
    ecCtx = comps[only].client || '';
    ecOff = new Set(ecComps(ecCtx).filter(c => c.id !== only).flatMap(c => ecCarts(c).map(x => x.id)));
    ecOpen = new Set([only]);
    history.replaceState(null, '', '#/etichette/carrelli');
  }
  if (ecCtx == null || !ctxs.some(x => x.id === ecCtx)) ecCtx = ctxs.some(x => x.id === ui.ecCtx) ? ui.ecCtx : ctxs.length ? ctxs[0].id : '';
  const list = ecComps(ecCtx);
  if (list.length === 1) ecOpen.add(list[0].id);         // un espositore solo: già aperto
  const seg = (k, val, lbl) => `<button class="${(ui[k] || (k === 'ecTheme' ? 'w' : 'a4')) === val ? 'on' : ''}" onclick="ecSet('${k}', '${val}')">${lbl}</button>`;
  v.innerHTML = `<div class="vwrap">
    <div class="vhead"><button class="btn" onclick="go('#/')"><svg class="ic"><use href="#i-left"/></svg> Clienti</button><h2>Etichette carrelli</h2>
      ${list.length ? `<button class="btn" id="ecJpg" onclick="ecJPEG()" title="Un'immagine per ogni etichetta scelta, solo l'etichetta 40 × 30 mm (600 dpi), per l'app della stampante"><svg class="ic"><use href="#i-image"/></svg> Scarica JPEG <span class="et-c"></span></button>
      <button class="btn red" id="ecPdf" onclick="ecPDF()" title="Il PDF a misura reale delle etichette scelte"><svg class="ic"><use href="#i-printer"/></svg> Crea PDF <span class="et-c"></span></button>` : ''}</div>
    ${ecModes('carrelli')}
    <div class="et-intro">Un'etichetta 40 × 30 mm per ogni carrello degli espositori girevoli: sopra il campione di <b>sinistra</b> (lato A),
      sotto quello di <b>destra</b> (lato B). Serie, colore e finitura vengono dai campioni negli espositori: quello che manca è in rosso,
      correggilo sotto l'anteprima (resta ricordato per quel campione). Tocca un espositore per aprire i suoi carrelli; tocca l'anteprima per togliere o rimettere un carrello.
      Il PDF è il foglio A4 da ritagliare o una pagina per etichetta; in JPEG esce un'immagine per ogni etichetta, solo l'etichetta.</div>
    ${ctxs.length ? `<div class="ec-bar">
      <label>Espositori di<select id="ecCtx">${ctxs.map(x => `<option value="${esc(x.id)}"${x.id === ecCtx ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <span class="ec-seg">Sfondo <span>${seg('ecTheme', 'w', 'Bianco')}${seg('ecTheme', 'n', 'Nero')}</span></span>
      <span class="ec-seg">PDF <span>${seg('ecFmt', 'a4', 'Foglio A4 (4 × 9)')}${seg('ecFmt', 'lab', 'Stampante etichette')}</span></span></div>
    <div class="et-bar"><b id="ecTot"></b><span id="ecCp"></span>
      <button class="btn" onclick="ecPick(true)"><svg class="ic"><use href="#i-select"/></svg> Tutti</button><button class="btn" onclick="ecPick(false)"><svg class="ic"><use href="#i-square"/></svg> Nessuno</button>
      <button class="btn" id="ecOpenAll" onclick="ecOpenAll()"></button></div>`
    : `<div class="card" style="padding:18px">Nessun espositore girevole con campioni. Metti i campioni in un girevole (60×120, 100×100, 120×120, 160×160 o slabs 120×278) e torna qui.</div>`}
    ${list.map(c => {
      const d = DISP[c.disp], carts = ecCarts(c);
      const open = ecOpen.has(c.id);
      return `<section class="ec-grp${open ? ' open' : ''}" data-grp="${esc(c.id)}">
        <div class="ec-disp"><input type="checkbox" data-comp="${esc(c.id)}" title="Stampa tutti i carrelli di questo espositore">
          <button class="ec-tog" aria-expanded="${open}"><svg class="ic"><use href="#i-cright"/></svg><b>${esc(c.name)}</b>
            <span class="ec-sub">${esc(d.name)} · ${carts.length} ${carts.length === 1 ? 'carrello' : 'carrelli'}</span><span class="ec-cnt"></span></button></div>
        <div class="et-list ec-list">${carts.map(x => ecCardHTML(x, d)).join('')}</div></section>`;
    }).join('')}
  </div>`;
  const sel = document.getElementById('ecCtx');
  if (sel) sel.addEventListener('change', () => { ecCtx = sel.value; ui.ecCtx = ecCtx; saveUI(); renderCarrelli(); });
  const byId = Object.fromEntries(ecAll().map(x => [x.id, x]));
  // la correzione vale per il campione: si aggiornano tutti i carrelli dove c'è (campi, anteprima, avvisi)
  const refresh = k => v.querySelectorAll('.ec-card').forEach(card => {
    const x = byId[card.dataset.id]; let ch = false;
    ['l', 'r'].forEach(sk => {
      if (!x[sk] || x[sk].k !== k) return;
      x[sk] = ecSide(x.c, x[sk].i); ch = true;
      card.querySelectorAll(`[data-side="${sk}"]`).forEach(el => { if (el !== document.activeElement) el.value = x[sk][el.dataset.f]; });
    });
    if (ch) { ecDraw(card.querySelector('canvas'), x); ecMark(card, x); }
  });
  v.querySelectorAll('.ec-card').forEach(card => {
    const cart = byId[card.dataset.id], cv = card.querySelector('canvas');
    ecDraw(cv, cart);
    card.querySelectorAll('[data-side]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
      const sd = byId[card.dataset.id][el.dataset.side], box = card.querySelector(`.ec-side[data-s="${el.dataset.side}"]`);
      const val = f => box.querySelector(`[data-f="${f}"]`).value;
      ui.ecTxt = Object.assign({}, ui.ecTxt, { [sd.k]: { s: val('s').toUpperCase(), c: val('c'), f: val('f') } });   // ricordata per il campione
      saveUI(); refresh(sd.k); ecSync();
    }));
    card.querySelectorAll('[data-alt]').forEach(b => b.addEventListener('click', ev => {   // la finitura giusta con un tocco
      ev.stopPropagation(); const sel = card.querySelector(`select[data-side="${b.dataset.alt}"]`);
      sel.value = b.dataset.v; sel.dispatchEvent(new Event('change'));
    }));
    card.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation(); const t = Object.assign({}, ui.ecTxt); delete t[cart[b.dataset.reset].k]; ui.ecTxt = t; saveUI(); renderCarrelli();
    }));
    const ck = card.querySelector('input[data-on]'), set = on => { if (on) ecOff.delete(cart.id); else ecOff.add(cart.id); ecSync(); };
    ck.addEventListener('change', () => set(ck.checked));
    cv.addEventListener('click', () => set(ecOff.has(cart.id)));
    ecMark(card, cart);
  });
  v.querySelectorAll('.ec-tog').forEach(b => b.addEventListener('click', () => {
    const g = b.closest('.ec-grp'), id = g.dataset.grp, open = !ecOpen.has(id);
    if (open) ecOpen.add(id); else ecOpen.delete(id);
    g.classList.toggle('open', open); b.setAttribute('aria-expanded', open); ecSync();
  }));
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
      <select data-side="${k}" data-f="f"><option value=""${!sd.f ? ' selected' : ''}>Finitura da scegliere</option>${fins.map(f => `<option${f === sd.f ? ' selected' : ''}>${esc(f)}</option>`).join('')}<option value="-"${sd.f === '-' ? ' selected' : ''}>Nessuna finitura</option></select>
      ${sd.alt.length ? `<div class="ec-alts">${sd.alt.map(f => `<button data-alt="${k}" data-v="${esc(f)}">${esc(f)}</button>`).join('')}</div>` : ''}</div>`;
  };
  return `<div class="card et-card ec-card" data-id="${esc(x.id)}">
    <label class="et-sel"><input type="checkbox" data-on> Carrello ${x.h + 1}</label><canvas title="Tocca per sceglierlo o toglierlo"></canvas>
    <div class="ec-sides">${side('l', x.h, '◀ Sinistra')}${side('r', x.h + L, 'Destra ▶')}</div><div class="ec-miss"></div><div class="ec-alt"></div></div>`;
}
/* dati che mancano: in rosso (si stampa lo stesso, senza quella parte) */
function ecMark(card, cart) {
  const miss = [], alt = [];
  ['l', 'r'].forEach(k => {
    const m = ecMissing(cart[k]), box = card.querySelector(`.ec-side[data-s="${k}"]`), many = !!(cart[k] && cart[k].alt.length);
    box.querySelectorAll('[data-f]').forEach(el => el.classList.toggle('bad', m.includes({ s: 'serie', c: 'colore', f: 'finitura' }[el.dataset.f])));
    if (m.length) miss.push((k === 'l' ? 'sinistra' : 'destra') + ': ' + m.join(', '));
    const ch = box.querySelector('.ec-alts'); if (ch) ch.hidden = !many;
    if (many) alt.push(k === 'l' ? 'sinistra' : 'destra');
  });
  card.classList.toggle('miss', !!miss.length);
  card.querySelector('.ec-miss').textContent = miss.length ? 'Manca ' + miss.join(' · ') : '';
  // più finiture: si stampano tutte, ma conviene toccare quella del campione
  card.querySelector('.ec-alt').textContent = alt.length ? `Più finiture a ${alt.join(' e ')}: sull'etichetta ci sono tutte, tocca quella del campione` : '';
}
function ecSync() {
  const v = document.getElementById('viewEtichette'), all = ecAll(), sel = all.filter(x => !ecOff.has(x.id));
  v.querySelectorAll('.ec-card').forEach(c => { const on = !ecOff.has(c.dataset.id); c.classList.toggle('off', !on); c.querySelector('input[data-on]').checked = on; });
  v.querySelectorAll('input[data-comp]').forEach(ck => {
    const carts = all.filter(x => x.c.id === ck.dataset.comp), n = carts.filter(x => !ecOff.has(x.id)).length;
    ck.checked = n === carts.length; ck.indeterminate = n > 0 && n < carts.length;
    // da chiuso si vede quanti carrelli si stampano e dove manca qualcosa o ci sono più finiture
    const miss = carts.filter(x => ecMissing(x.l).length || ecMissing(x.r).length).length, alt = carts.filter(x => [x.l, x.r].some(sd => sd && sd.alt.length)).length;
    const cnt = ck.parentNode.querySelector('.ec-cnt');
    if (cnt) cnt.innerHTML = `${n} da stampare` + (miss ? ` · <span class="r">${miss} da completare</span>` : '') + (alt ? ` · <span class="a">${alt} con più finiture</span>` : '');
  });
  const oa = v.querySelector('#ecOpenAll'), allOpen = v.querySelectorAll('.ec-grp').length === v.querySelectorAll('.ec-grp.open').length;
  if (oa) oa.innerHTML = allOpen ? '<svg class="ic"><use href="#i-cup"/></svg> Chiudi tutti' : '<svg class="ic"><use href="#i-cdown"/></svg> Apri tutti';
  const a4 = ui.ecFmt !== 'lab', pages = a4 ? Math.ceil(sel.length / 36) : sel.length;
  const t = v.querySelector('#ecTot'); if (t) t.textContent = `${sel.length} di ${all.length} ${all.length === 1 ? 'carrello scelto' : 'carrelli scelti'}`;
  const c = v.querySelector('#ecCp'); if (c) c.textContent = sel.length ? `· nel PDF ${pages} ${a4 ? (pages === 1 ? 'foglio A4' : 'fogli A4') : (pages === 1 ? 'pagina 40 × 30' : 'pagine 40 × 30')}, in JPEG ${sel.length} ${sel.length === 1 ? 'immagine' : 'immagini'}` : '· nessuno da stampare';
  ['#ecPdf', '#ecJpg'].forEach(id => { const b = v.querySelector(id); if (b) { b.disabled = !sel.length; b.querySelector('.et-c').textContent = sel.length ? `(${sel.length})` : ''; } });
}
function ecOpenAll() {   // apre tutte le tendine, o le chiude se sono già tutte aperte
  const v = document.getElementById('viewEtichette'), gs = [...v.querySelectorAll('.ec-grp')], open = gs.some(g => !g.classList.contains('open'));
  gs.forEach(g => { g.classList.toggle('open', open); g.querySelector('.ec-tog').setAttribute('aria-expanded', open); if (open) ecOpen.add(g.dataset.grp); else ecOpen.delete(g.dataset.grp); });
  ecSync();
}
function ecPick(all) { ecAll().forEach(x => { if (all) ecOff.delete(x.id); else ecOff.add(x.id); }); ecSync(); }
function ecSet(k, val) {   // sfondo (bianco / nero) e formato (foglio A4 / stampante di etichette)
  ui[k] = val; saveUI();
  const v = document.getElementById('viewEtichette');
  v.querySelectorAll(`.ec-seg button[onclick*="'${k}'"]`).forEach(b => b.classList.toggle('on', b.getAttribute('onclick').includes(`'${val}'`)));
  if (k === 'ecTheme') { const byId = Object.fromEntries(ecAll().map(x => [x.id, x])); v.querySelectorAll('.ec-card').forEach(card => ecDraw(card.querySelector('canvas'), byId[card.dataset.id])); }
  ecSync();
}
const ecSlug = t => String(t).toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
const ecWho = () => ecSlug(ecCtx ? (clients[ecCtx] || {}).name || 'cliente' : 'senza-cliente');   // nel nome dei file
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
      pdf.setDrawColor(200, 200, 200); pdf.setLineWidth(0.1); pdf.rect(ox, oy, EC_W, EC_H, 'S');
    });
  } else {
    pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: [EC_W, EC_H], compress: true });
    list.forEach((cart, i) => { if (i) pdf.addPage([EC_W, EC_H], 'landscape'); ecPdfDraw(pdf, ecLayout(cart, th), 0, 0); });
  }
  schDeliver(pdf, `etichette-carrelli-${ecWho()}.pdf`, list.length === 1 ? 'Etichetta carrello' : list.length + ' etichette carrelli');
}
/* in JPEG: un'immagine per etichetta, solo l'etichetta (945 × 709 pixel = 40 × 30 mm a 600 dpi), disegnata come l'anteprima;
   i dpi sono scritti nel file, così si apre e si stampa alla misura giusta */
async function ecJPEG() {
  const list = ecSel();
  if (!list.length) return toast('Nessun carrello scelto: scegline almeno uno');
  const th = ecTheme(), dpi = 600, cv = document.createElement('canvas'), files = [], used = {};
  for (const cart of list) {
    ecPaint(cv, ecLayout(cart, th), dpi / 25.4);
    const b = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.95))).arrayBuffer());
    // densità nell'intestazione JFIF: unità pollici, 600 × 600
    if (b[2] === 0xFF && b[3] === 0xE0 && String.fromCharCode(...b.slice(6, 11)) === 'JFIF\0') { b[13] = 1; b[14] = dpi >> 8; b[15] = dpi & 255; b[16] = dpi >> 8; b[17] = dpi & 255; }
    const base = `${ecSlug(cart.c.name) || 'espositore'}-carrello-${cart.h + 1}`, k = used[base] = (used[base] || 0) + 1;
    files.push(new File([b], base + (k > 1 ? '-' + k : '') + '.jpg', { type: 'image/jpeg' }));
  }
  cv.width = cv.height = 0;
  etShare(files);
}
