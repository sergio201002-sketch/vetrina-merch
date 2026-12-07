'use strict';
/* ════════════════════════════════════════════════════════════
   ETICHETTE (#/etichette) — le etichette dei campioni, 40 × 20 mm come quella di esempio: in alto a sinistra il logo
   del marchio (Emilceramica, Ergon, Provenza, Viva; un altro marchio il nome scritto), in alto a destra il codice, sotto la serie
   e la descrizione (formato in mm, colore, finitura abbreviata: "600X1200 ROSSO SIENA SK R").
   Scrivi o incolla i codici (anche più per riga, anche le righe d'ordine 00XXXX01), controlli l'anteprima, correggi serie e
   descrizione se serve (la correzione resta ricordata per quel codice) e crei il PDF: una pagina 40 × 20 mm per etichetta,
   da stampare con la stampante di etichette. Loghi: loghi/<marchio>.png, neri su trasparente.
   ════════════════════════════════════════════════════════════ */
(() => { const v = document.createElement('div'); v.id = 'viewEtichette'; v.className = 'view'; document.body.appendChild(v); })();
document.head.insertAdjacentHTML('beforeend', `<style>
body[data-view="etichette"] #viewEtichette { display: block; }
.et-intro { color: var(--mid); font-size: 13px; margin: -8px 0 16px; max-width: 760px; line-height: 1.5; }
.et-in { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: end; max-width: 760px; margin-bottom: 14px; }
.et-in textarea { width: 100%; min-height: 64px; box-sizing: border-box; font: 600 14px ui-monospace, Menlo, Consolas, monospace; padding: 10px 12px; border: 1px solid #ddd8cf; border-radius: 10px; resize: vertical; text-transform: uppercase; }
.et-miss { max-width: 760px; margin: 0 0 14px; padding: 10px 12px; border-radius: 10px; background: #fff4f2; border: 1px solid #f0cdc8; font-size: 13px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.et-miss b { font-family: ui-monospace, Menlo, Consolas, monospace; }
.et-bar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 4px 0 14px; font-size: 13.5px; }
.et-bar span { color: var(--mid); }
.et-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 14px; }
.et-card { padding: 12px; display: flex; flex-direction: column; gap: 7px; }
.et-card canvas { width: 100%; aspect-ratio: 2 / 1; display: block; background: #fff; border: 1px solid #e3dfd7; border-radius: 4px; box-shadow: 0 1px 4px rgba(0,0,0,.08); margin-bottom: 4px; }
.et-card label { display: grid; grid-template-columns: 78px minmax(0, 1fr); align-items: center; gap: 8px; font-size: 12px; color: var(--mid); }
.et-card input, .et-card select { font: 600 13px var(--font-body); padding: 6px 8px; border: 1px solid #ddd8cf; border-radius: 8px; min-width: 0; background: #fff; color: #1d1d20; }
.et-card input[data-f] { text-transform: uppercase; }
.et-card .row { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--mid); }
.et-card .src { flex: 1; min-width: 0; font-size: 11.5px; line-height: 1.35; }
.et-card .row input { width: 56px; text-align: center; }
.et-card .row .btn { padding: 6px 8px; }
.et-card.man { border-color: #e7b8b8; }
.et-card label.et-sel { display: flex; align-items: center; gap: 8px; font: 700 13px var(--font-body); color: #1d1d20; cursor: pointer; }
.et-card .et-sel input { width: 18px; height: 18px; margin: 0; padding: 0; accent-color: var(--red); }
.et-card .et-sel span { margin-left: auto; font: 700 12px ui-monospace, Menlo, Consolas, monospace; color: var(--mid); }
.et-card canvas { cursor: pointer; transition: opacity .15s; }
.et-card.off { background: #f7f6f3; }
.et-card.off canvas { opacity: .32; }
.et-card.off .et-sel { color: var(--mid); }
.et-c:empty { display: none; }
.et-list.nera canvas { aspect-ratio: 5 / 2; background: #111; border-color: #111; }
.et-card input[data-f="c"] { text-transform: none; }
.et-cal { display: inline-flex; align-items: center; gap: 6px; }
.et-cal input { width: 64px; font: 700 13px var(--font-body); padding: 6px 8px; border: 1px solid #ddd8cf; border-radius: 8px; text-align: center; }
.et-calk { font-size: 12px; color: var(--mid); }
.et-calk a { cursor: pointer; text-decoration: underline; color: var(--red); }
</style>`);

const ET_W = 40, ET_H = 20, ET_X = 3, ET_BRANDS = ['Emilceramica', 'Ergon', 'Provenza', 'Viva'];
const ET_LOGO = { Emilceramica: 'loghi/emilceramica.png', Ergon: 'loghi/ergon.png', Provenza: 'loghi/provenza.png', Viva: 'loghi/viva.png' };
let etList = (ui.etList || []).map(e => Object.assign({}, e)), etMissing = [];   // etichette da creare: { code, b, s, d, n, src, man }
const etImgs = {};
const etLogo = b => etImgs[b] || (etImgs[b] = ET_LOGO[b] ? schLoadImg(ET_LOGO[b]) : Promise.resolve(null));
/* Etichette nere 50 × 20 (#/etichette/nere): in alto l'azienda (il marchio scritto) oppure solo il simbolo Emilgroup senza scritta
   (img/prop_mark.png, rosso o bianco), poi la serie in grande e il colore. Testi bianchi su nero. Stesso elenco di codici delle bianche */
const EN_W = 50, EN_H = 20, EN_X = 3.2;
let etK = '';   // '' = etichette bianche 40 × 20, 'n' = nere 50 × 20
const etDims = () => etK === 'n' ? [EN_W, EN_H] : [ET_W, ET_H];
/* PDF: foglio A4 da ritagliare (le etichette a misura vera, attaccate, in una griglia centrata: nere 4 × 13, bianche 5 × 13)
   oppure una pagina per etichetta (stampante di etichette). Di serie: nere su A4, bianche alla stampante */
const etFmtKey = () => etK === 'n' ? 'enFmt' : 'etFmt', etA4 = () => (ui[etFmtKey()] || (etK === 'n' ? 'a4' : 'lab')) === 'a4';
/* taratura (ui.etCal): quanto misura, stampata, la riga di controllo di 50 mm. Se la stampa rimpicciolisce il foglio («Adatta alla pagina»,
   o dal telefono che non stampa al 100%) il foglio A4 si ingrandisce di 50 / misura e le etichette escono della misura giusta.
   Ingrandito, il foglio va stampato sempre allo stesso modo (che lo rimpicciolisce): ci stanno meno etichette */
const etCalMM = () => { const m = +ui.etCal; return m >= 40 && m <= 60 ? Math.round(m * 10) / 10 : 50; };
const etCalK = () => 50 / etCalMM();
const etGrid = () => {
  const [PW, PH] = etDims(), k = etCalK(), big = k > 1.002, CW = PW * k, CH = PH * k;
  const C = Math.floor((big ? 206 : 200) / CW), R = Math.floor((big ? 270 : 260) / CH);   // ingrandito: la stampa lo rimpicciolisce tutto, i margini piccoli non si perdono
  return { C, R, per: C * R, k, CW, CH, x0: (210 - C * CW) / 2, y0: (297 - R * CH) / 2 };
};
function etSetCal(v) {
  const m = parseFloat(String(v).replace(',', '.'));
  ui.etCal = m >= 40 && m <= 60 ? Math.round(m * 10) / 10 : 50; saveUI(); renderEtichette();
  toast(ui.etCal === 50 ? 'Taratura tolta: il foglio esce a misura vera, da stampare al 100%' : `Il foglio A4 si ingrandisce del ${String(Math.round((50 / ui.etCal - 1) * 1000) / 10).replace('.', ',')}%: stampalo come prima`);
}
/* riga della taratura sotto la scelta del PDF (solo col foglio A4) */
const etCalHTML = () => { const m = etCalMM(), k = etCalK();
  return `<label class="et-cal" title="Stampa un foglio, misura col righello la riga di controllo in alto (deve essere 50 mm) e scrivi qui quanto misura: il PDF si corregge da solo">
    <span><b>Taratura stampa</b>: la riga di controllo stampata misura</span> <input type="number" step="0.1" min="40" max="60" value="${m}" onchange="etSetCal(this.value)"> mm</label>
    <span class="et-calk">${Math.abs(k - 1) < 0.002 ? 'foglio a misura vera: stampa al 100% («Dimensioni effettive»)' : `foglio ingrandito del ${String(Math.round((k - 1) * 1000) / 10).replace('.', ',')}% per la tua stampa · <a onclick="etSetCal(50)">togli</a>`}</span>`; };

const enLogo = () => ui.enTop === 'logo';
function etMark() {
  const red = etImgs._mark || (etImgs._mark = schLoadImg('img/prop_mark.png'));
  if (ui.enLogoCol !== 'w') return red;
  return etImgs._markW || (etImgs._markW = red.then(im => {   // bianco: lo stesso disegno, colorato di bianco
    if (!im) return null;
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c;
  }));
}
const etImgFor = e => etK === 'n' ? (enLogo() ? etMark() : Promise.resolve(null)) : etLogo(e.b);
const etCol = e => e.c != null ? e.c : ((etFind(e.code) || {}).s || {}).c || '';   // etichette messe prima del colore: dal listino

/* descrizione come sulle scatole: formato in mm, colore, finitura abbreviata (Silktech R10 Rett. = SK R) */
const etMM = z => { const p = parseSize(z); return p ? p.map(v => Math.round(v * 10)).join('X') : String(z || '').toUpperCase(); };
const ET_FIN = [[/silktech plus/i, 'SK+'], [/silktech/i, 'SK'], [/full lappato/i, 'FULL LAP'], [/lappato antique/i, 'LAP ANT'], [/lappato/i, 'LAP'],
  [/natural/i, 'NAT'], [/tecnica/i, 'TEC'], [/bocciardato/i, 'BOC'], [/strutturato/i, 'STR'], [/antislip/i, 'ANTISLIP'], [/matt/i, 'MATT'], [/soft/i, 'SOFT'], [/lux/i, 'LUX']];
const etFin = f => { const m = ET_FIN.find(([re]) => re.test(f || '')); return [m ? m[1] : '', /rett/i.test(f || '') ? 'R' : ''].filter(Boolean).join(' '); };
/* il campione di un codice (anche il codice d'ordine 00XXXX01): il prodotto, se no il tozzetto */
function etFind(t) {
  const idx = codeIndex(), k = idx[t] && !idx[t][0].pan ? t : /^00[A-Z0-9]{6}$/.test(t) && idx[t.slice(2, 6)] ? t.slice(2, 6) : null;   // pannelli sinottici: niente etichetta
  return k ? { code: k, s: idx[k].find(x => !x.toz) || idx[k][0] } : null;
}
function etFrom(code, s) {
  const fin = (s.f || [])[0] || s.v || '', mine = (ui.etTxt || {})[code] || {};
  return { code, b: s.b, n: 1, s: mine.s || String(s.s || '').toUpperCase(), c: mine.c != null ? mine.c : String(s.c || ''),
    d: mine.d || [etMM(s.z), String(s.c || '').toUpperCase(), etFin(fin)].filter(Boolean).join(' '),
    src: [s.c, fmt(String(s.z || '').replace(/\s*tozzetto/i, '')) + (s.toz ? ' tozzetto' : ''), fin].filter(Boolean).join(' · ') };
}
const etSave = () => { ui.etList = etList; saveUI(); };

/* impaginazione in mm, come l'etichetta di esempio: logo in alto a sinistra (al massimo 7,3 mm di altezza), codice in alto
   a destra, serie e descrizione in grassetto spaziato. Un testo lungo si stringe (prima la spaziatura, poi il carattere);
   una descrizione che non ci sta nemmeno così va su due righe */
function etLayout(e, img) {
  const W = ET_W - 2 * ET_X - 0.3, tw = (t, f, cs) => schTextW(t, f, true) + cs * Math.max(0, t.length - 1);
  const fit = (t, f, min) => {
    let cs = f * 0.3528 * 0.1;
    if (tw(t, f, cs) > W) cs = Math.max(0, (W - schTextW(t, f, true)) / Math.max(1, t.length - 1));
    if (tw(t, f, cs) > W) f = Math.max(min, f * W / schTextW(t, f, true));
    return { f, cs, ok: tw(t, f, cs) <= W + 0.05 };
  };
  const out = { texts: [], logo: null }, code = String(e.code || '').toUpperCase(), cf = 8.5, cw = schTextW(code, cf, true), cx = ET_W - 3.2 - cw;
  if (code) out.texts.push({ t: code, x: cx, y: 7, f: cf, cs: 0 });
  const maxW = Math.min(21, (code ? cx : ET_W - 3) - 2.5 - 2.5), maxH = 7.3;
  if (img) { const sc = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight), w = img.naturalWidth * sc, h = img.naturalHeight * sc; out.logo = { x: 2.5, y: 2.3 + (maxH - h) / 2, w, h }; }
  else if (e.b) { const f = fit(String(e.b).toUpperCase(), 9, 5); out.texts.push({ t: String(e.b).toUpperCase(), x: ET_X, y: 7, f: Math.min(f.f, 9), cs: f.cs }); }
  const s = String(e.s || '').toUpperCase().trim(), d = String(e.d || '').toUpperCase().trim();
  let dl = [d], df = fit(d, 6.2, 4.6);
  if (d && !df.ok) {   // due righe, spezzate tra le parole il più possibile a metà
    const ws = d.split(/\s+/); let best = null;
    for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(schTextW(a, 5, true), schTextW(b, 5, true)); if (!best || m < best.m) best = { m, l: [a, b] }; }
    if (best) { dl = best.l; df = dl.map(t => fit(t, 5.2, 3.8)).reduce((a, b) => (a.f < b.f ? a : b)); }
  }
  if (s) { const sf = fit(s, 6.2, 4.2); out.texts.push({ t: s, x: ET_X, y: dl.length > 1 ? 12.6 : 13.5, f: sf.f, cs: sf.cs }); }
  if (d) dl.forEach((t, i) => { const g = dl.length > 1 ? fit(t, df.f, df.f) : df; out.texts.push({ t, x: ET_X, y: dl.length > 1 ? [15.9, 18.2][i] : 17.75, f: g.f, cs: g.cs }); });
  return out;
}
/* la stessa impaginazione disegnata su un canvas (S = pixel per mm): l'anteprima e le immagini JPEG */
function etPaint(cv, e, img, S) {
  const L = etLayout(e, img), g = cv.getContext('2d');
  cv.width = Math.round(ET_W * S); cv.height = Math.round(ET_H * S);
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  if (L.logo) { g.imageSmoothingQuality = 'high'; g.drawImage(img, L.logo.x * S, L.logo.y * S, L.logo.w * S, L.logo.h * S); }
  g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
  L.texts.forEach(t => {
    g.font = `bold ${t.f * 0.3528 * S}px Arial, Helvetica, sans-serif`;
    let x = t.x * S; for (const ch of t.t) { g.fillText(ch, x, t.y * S); x += g.measureText(ch).width + t.cs * S; }
  });
}
/* etichetta nera 50 × 20 in mm: azienda piccola e spaziata (o il simbolo Emilgroup alto 5 mm), serie grande, colore;
   un testo lungo si stringe (prima la spaziatura, poi il carattere) */
function enLayout(e, img) {
  const W = EN_W - 2 * EN_X, out = { texts: [], logo: null };
  const fit = (t, f, min, bold, cs) => {
    const tw = (ff, c) => schTextW(t, ff, bold) + c * Math.max(0, t.length - 1);
    if (tw(f, cs) > W) cs = Math.max(0, (W - schTextW(t, f, bold)) / Math.max(1, t.length - 1));
    if (tw(f, cs) > W) f = Math.max(min, f * W / schTextW(t, f, bold));
    return { f, cs };
  };
  const b = String(e.b || '').toUpperCase().trim(), s = String(e.s || '').toUpperCase().trim(), c = String(etCol(e) || '').trim();
  if (img) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, h = 5; out.logo = { x: EN_X - 0.4, y: 1.9, w: iw * h / ih, h }; }
  else if (b) { const g = fit(b, 6.5, 4.5, true, 0.45); out.texts.push({ t: b, x: EN_X, y: 5.6, f: g.f, cs: g.cs, bold: true }); }
  if (s) { const g = fit(s, 12, 6, true, 0.1); out.texts.push({ t: s, x: EN_X, y: 12.1, f: g.f, cs: g.cs, bold: true }); }
  if (c) { const g = fit(c, 8.5, 5, false, 0.05); out.texts.push({ t: c, x: EN_X, y: 16.7, f: g.f, cs: g.cs, bold: false }); }
  return out;
}
function enPaint(cv, e, img, S) {
  const L = enLayout(e, img), g = cv.getContext('2d');
  cv.width = Math.round(EN_W * S); cv.height = Math.round(EN_H * S);
  g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
  if (L.logo) { g.imageSmoothingQuality = 'high'; g.drawImage(img, L.logo.x * S, L.logo.y * S, L.logo.w * S, L.logo.h * S); }
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  L.texts.forEach(t => {
    g.font = `${t.bold ? 'bold ' : ''}${t.f * 0.3528 * S}px Arial, Helvetica, sans-serif`;
    let x = t.x * S; for (const ch of t.t) { g.fillText(ch, x, t.y * S); x += g.measureText(ch).width + t.cs * S; }
  });
}
const etDraw = (cv, e) => etImgFor(e).then(img => (etK === 'n' ? enPaint : etPaint)(cv, e, img, 14 * (window.devicePixelRatio || 1)));
function enSet(k, val) { ui[k] = val; saveUI(); renderEtichette(); }   // nere: in alto azienda / logo, logo rosso / bianco; PDF A4 / stampante
/* da stampare: le etichette scelte (casella «Stampa» o tocco sull'anteprima) con almeno una copia */
const etSel = () => etList.filter(e => e.on !== false && (+e.n || 0) > 0);
function etSync() {
  const v = document.getElementById('viewEtichette'), sel = etSel(), cp = sel.reduce((a, e) => a + e.n, 0), on = etList.filter(e => e.on !== false).length;
  v.querySelectorAll('.et-card').forEach(c => c.classList.toggle('off', etList[+c.dataset.i].on === false));
  const t = v.querySelector('#etTot'); if (t) t.textContent = `${on} di ${etList.length} ${etList.length === 1 ? 'etichetta scelta' : 'etichette scelte'}`;
  const sh = Math.ceil(cp / etGrid().per), pdfTxt = etA4() ? `${sh} ${sh === 1 ? 'foglio' : 'fogli'} A4 con ${cp} ${cp === 1 ? 'etichetta' : 'etichette'}` : `${cp} ${cp === 1 ? 'pagina' : 'pagine'}`;
  const c = v.querySelector('#etCp'); if (c) c.textContent = sel.length ? `· nel PDF ${pdfTxt}, in JPEG ${sel.length} ${sel.length === 1 ? 'immagine' : 'immagini'}` : '· nessuna da stampare';
  [['#etPdf', cp], ['#etJpg', sel.length]].forEach(([id, n]) => { const b = v.querySelector(id); if (b) { b.disabled = !n; b.querySelector('.et-c').textContent = n ? `(${n})` : ''; } });
}
function etPick(all) {   // Tutte / Nessuna
  etList.forEach(e => { e.on = all; }); etSave();
  document.querySelectorAll('#viewEtichette input[data-on]').forEach(ck => { ck.checked = all; });
  etSync();
}
function renderEtichette(kind) {
  if (kind !== undefined) etK = kind;
  const v = document.getElementById('viewEtichette'), nera = etK === 'n', [PW, PH] = etDims();
  const seg = (k, val, lbl, def) => `<button class="${(ui[k] || def) === val ? 'on' : ''}" onclick="enSet('${k}', '${val}')">${lbl}</button>`;
  v.innerHTML = `<div class="vwrap">
    <div class="vhead"><button class="btn" onclick="go('#/')"><svg class="ic"><use href="#i-left"/></svg> Clienti</button><h2>${nera ? 'Etichette nere' : 'Etichette campioni'}</h2>
      ${etList.length ? `<button class="btn" id="etJpg" onclick="etJPEG()" title="Un'immagine ${PW} × ${PH} mm (600 dpi) per ogni etichetta scelta, per l'app della stampante"><svg class="ic"><use href="#i-image"/></svg> Scarica JPEG <span class="et-c"></span></button>
        <button class="btn red" id="etPdf" onclick="etPDF()" title="${etA4() ? `Fogli A4 con le etichette ${PW} × ${PH} mm a misura vera, da ritagliare (${etGrid().per} per foglio)` : `Una pagina ${PW} × ${PH} mm per ogni copia delle etichette scelte`}"><svg class="ic"><use href="#i-printer"/></svg> Crea PDF <span class="et-c"></span></button>` : ''}</div>
    ${typeof ecModes === 'function' ? ecModes(nera ? 'nere' : 'campioni') : ''}
    ${nera ? `<div class="et-intro">Etichette nere 50 × 20 mm con scritte bianche: in alto l'<b>azienda</b> oppure il <b>logo Emilgroup</b> (solo il simbolo, senza scritta),
      sotto la <b>serie</b> e il <b>colore</b>. I codici sono gli stessi delle etichette dei campioni; serie e colore si correggono sotto l'anteprima
      (la correzione resta ricordata per quel codice). <b>Crea PDF</b> fa i fogli A4 con le etichette a misura vera da ritagliare (${etGrid().per} per foglio,
      se sono di più fa altri fogli) oppure una pagina per etichetta per la stampante di etichette; <b>Scarica JPEG</b> un'immagine per etichetta.</div>
    <div class="ec-bar"><span class="ec-seg">In alto <span>${seg('enTop', 'az', 'Azienda', 'az')}${seg('enTop', 'logo', 'Logo Emilgroup', 'az')}</span></span>
      ${enLogo() ? `<span class="ec-seg">Logo <span>${seg('enLogoCol', 'r', 'Rosso', 'r')}${seg('enLogoCol', 'w', 'Bianco', 'r')}</span></span>` : ''}
      <span class="ec-seg">PDF <span>${seg('enFmt', 'a4', `Foglio A4 (${etGrid().C} × ${etGrid().R})`, 'a4')}${seg('enFmt', 'lab', 'Stampante etichette', 'a4')}</span></span></div>
    ${etA4() ? `<div class="ec-bar">${etCalHTML()}</div>` : ''}` : `
    <div class="et-intro">Scrivi o incolla i codici dei campioni: ogni etichetta è 40 × 20 mm, con il logo del marchio, il codice, la serie e la descrizione.
      Se serve correggi serie e descrizione (la correzione resta ricordata per quel codice), scegli quali stampare con la casella <b>Stampa</b>
      (o toccando l'anteprima), poi <b>Crea PDF</b> (una pagina per etichetta, oppure i fogli A4 da ritagliare)
      o <b>Scarica JPEG</b> (un'immagine 40 × 20 mm per etichetta, da aprire con l'app della stampante di etichette).</div>
    <div class="ec-bar"><span class="ec-seg">PDF <span>${seg('etFmt', 'lab', 'Stampante etichette', 'lab')}${seg('etFmt', 'a4', `Foglio A4 (${etGrid().C} × ${etGrid().R})`, 'lab')}</span></span></div>
    ${etA4() ? `<div class="ec-bar">${etCalHTML()}</div>` : ''}`}
    <div class="et-in"><textarea id="etCodes" placeholder="ENM5  ENMK  ENME…   (anche separati da virgole o uno per riga)"></textarea>
      <button class="btn red" onclick="etAdd()"><svg class="ic"><use href="#i-plus"/></svg> Aggiungi</button></div>
    ${etMissing.length ? `<div class="et-miss">Non trovati nel listino: ${etMissing.map(t => `<b>${esc(t)}</b>`).join(', ')}
      <button class="btn" onclick="etManual()"><svg class="ic"><use href="#i-pencil"/></svg> Scrivili a mano</button><button class="btn" onclick="etMissing = []; renderEtichette()">Lascia stare</button></div>` : ''}
    ${etList.length ? `<div class="et-bar"><b id="etTot"></b><span id="etCp"></span>
      <button class="btn" onclick="etPick(true)"><svg class="ic"><use href="#i-select"/></svg> Tutte</button><button class="btn" onclick="etPick(false)"><svg class="ic"><use href="#i-square"/></svg> Nessuna</button>
      <button class="btn" onclick="etClear()"><svg class="ic"><use href="#i-trash"/></svg> Svuota</button></div>` : ''}
    <div class="et-list${nera ? ' nera' : ''}">${etList.map((e, i) => `<div class="card et-card${e.man ? ' man' : ''}" data-i="${i}">
      <label class="et-sel"><input type="checkbox" data-on${e.on !== false ? ' checked' : ''}> Stampa <span>${esc(e.code || '')}</span></label><canvas title="Tocca per sceglierla o toglierla"></canvas>
      <label>${nera ? 'Azienda' : 'Marchio'}<select data-k="b">${ET_BRANDS.concat(ET_BRANDS.includes(e.b) ? [] : [e.b]).map(b => `<option${b === e.b ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
      ${e.man ? `<label>Codice<input data-f="code" value="${esc(e.code)}"></label>` : ''}
      <label>Serie<input data-f="s" value="${esc(e.s)}"></label>
      ${nera ? `<label>Colore<input data-f="c" value="${esc(etCol(e))}"></label>` : `<label>Descrizione<input data-f="d" value="${esc(e.d)}"></label>`}
      <div class="row"><span class="src">${e.man ? 'Scritta a mano' : `<b>${esc(e.code)}</b> · ${esc(e.src || '')}`}</span>
        ${!e.man && (ui.etTxt || {})[e.code] ? `<button class="btn" title="Torna al testo del listino" onclick="etReset(${i})"><svg class="ic"><use href="#i-undo"/></svg></button>` : ''}
        Copie <input type="number" min="0" max="99" data-n value="${+e.n || 0}">
        <button class="btn" title="Togli" onclick="etDel(${i})"><svg class="ic"><use href="#i-trash"/></svg></button></div></div>`).join('')}</div>
  </div>`;
  const ta = document.getElementById('etCodes');
  ta.addEventListener('keydown', ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) etAdd(); });
  v.querySelectorAll('.et-card').forEach(card => {
    const e = etList[+card.dataset.i], cv = card.querySelector('canvas');
    etDraw(cv, e);
    card.querySelectorAll('input[data-f]').forEach(inp => inp.addEventListener('input', () => {
      e[inp.dataset.f] = inp.dataset.f === 'c' ? inp.value : inp.value.toUpperCase();   // il colore resta come lo scrivi
      if (!e.man && inp.dataset.f !== 'code') ui.etTxt = Object.assign({}, ui.etTxt, { [e.code]: Object.assign({ s: e.s, d: e.d }, e.c != null ? { c: e.c } : {}) });   // ricordata per il codice
      etSave(); etDraw(cv, e);
    }));
    card.querySelector('select').addEventListener('change', ev => { e.b = ev.target.value; etSave(); etDraw(cv, e); });
    card.querySelector('input[data-n]').addEventListener('change', ev => { e.n = Math.max(0, Math.min(99, parseInt(ev.target.value, 10) || 0)); ev.target.value = e.n; etSave(); etSync(); });
    const ck = card.querySelector('input[data-on]'), set = on => { e.on = on; ck.checked = on; etSave(); etSync(); };
    ck.addEventListener('change', () => set(ck.checked));
    cv.addEventListener('click', () => set(e.on === false));
  });
  etSync();
}
function etAdd() {
  const ta = document.getElementById('etCodes'), toks = ta.value.toUpperCase().split(/[^A-Z0-9]+/).filter(t => t.length >= 4 && t.length <= 10);
  let n = 0; const miss = [];
  toks.forEach(t => {
    const f = etFind(t);
    if (!f) { if ((t.length === 4 && /[A-Z]/.test(t) || /^00[A-Z0-9]{6}$/.test(t)) && !miss.includes(t)) miss.push(t); return; }
    const same = etList.find(e => !e.man && e.code === f.code);   // lo stesso codice due volte = due copie
    if (same) same.n = (+same.n || 0) + 1; else etList.push(etFrom(f.code, f.s));
    n++;
  });
  etMissing = miss; etSave(); renderEtichette();
  if (!n && !miss.length) toast('Scrivi uno o più codici, per esempio ENM5');
}
function etManual() {
  etMissing.forEach(t => etList.push({ code: t, b: 'Emilceramica', s: '', d: '', n: 1, man: true }));
  etMissing = []; etSave(); renderEtichette();
}
function etDel(i) { etList.splice(i, 1); etSave(); renderEtichette(); }
function etClear() { etList = []; etMissing = []; etSave(); renderEtichette(); }
function etReset(i) {
  const e = etList[i], f = etFind(e.code); if (!f) return;
  const t = Object.assign({}, ui.etTxt); delete t[e.code]; ui.etTxt = t;
  etList[i] = Object.assign(etFrom(f.code, f.s), { n: e.n, b: e.b }); etSave(); renderEtichette();
}
/* il PDF: una pagina 40 × 20 mm per etichetta (le copie una dopo l'altra), testi veri e logo nitido */
async function etPDF() {
  const list = etSel();
  if (!list.length) return toast('Nessuna etichetta da stampare: scegline almeno una (con almeno una copia)');
  try { await loadPdfLibs(); } catch (e) { return toast('Non riesco a preparare il PDF: controlla la connessione'); }
  const nera = etK === 'n', [PW, PH] = etDims(), a4 = etA4(), G = etGrid();
  const pdf = new window.jspdf.jsPDF(a4 ? { orientation: 'portrait', unit: 'mm', format: 'a4', compress: true } : { orientation: 'landscape', unit: 'mm', format: [PW, PH], compress: true });
  if (pdf.viewerPreferences) pdf.viewerPreferences({ PrintScaling: 'None' });   // chi lo legge (Chrome, Acrobat) propone la stampa al 100%
  const k = a4 ? G.k : 1;   // taratura: tutto più grande di k (solo il foglio A4)
  // un'etichetta con l'angolo in alto a sinistra in (ox, oy)
  const draw = (e, img, L, ox, oy) => {
    if (nera) { pdf.setFillColor(17, 17, 17); pdf.rect(ox, oy, PW * k, PH * k, 'F'); }
    if (L.logo) pdf.addImage(img, 'PNG', ox + L.logo.x * k, oy + L.logo.y * k, L.logo.w * k, L.logo.h * k, nera ? 'mark-' + (ui.enLogoCol || 'r') : 'logo-' + e.b);
    pdf.setTextColor(nera ? 255 : 0, nera ? 255 : 0, nera ? 255 : 0);
    L.texts.forEach(t => { pdf.setFont('helvetica', t.bold === false ? 'normal' : 'bold'); pdf.setFontSize(t.f * k); pdf.text(t.t, ox + t.x * k, oy + t.y * k, t.cs > 0.005 ? { charSpace: t.cs * k } : {}); });
  };
  const items = [];
  for (const e of list) { const img = await etImgFor(e), L = nera ? enLayout(e, img) : etLayout(e, img); for (let i = 0; i < e.n; i++) items.push([e, img, L]); }
  const tot = items.length;
  if (!a4) items.forEach(([e, img, L], i) => { if (i) pdf.addPage([PW, PH], 'landscape'); draw(e, img, L, 0, 0); });
  else {
    // fogli A4: etichette attaccate (un taglio solo tra due etichette), riga sottile sui bordi da seguire col taglierino o le forbici,
    // segni di taglio fuori dalla griglia e una riga di controllo lunga 50 mm (la stampa deve essere al 100%)
    const sheets = Math.ceil(tot / G.per);
    for (let p = 0; p < sheets; p++) {
      if (p) pdf.addPage('a4', 'portrait');
      const its = items.slice(p * G.per, (p + 1) * G.per), rows = Math.ceil(its.length / G.C), cols = Math.min(G.C, its.length);
      its.forEach(([e, img, L], j) => draw(e, img, L, G.x0 + (j % G.C) * G.CW, G.y0 + Math.floor(j / G.C) * G.CH));
      pdf.setLineWidth(0.1); pdf.setDrawColor(nera ? 150 : 190, nera ? 150 : 190, nera ? 150 : 190);
      its.forEach((it, j) => pdf.rect(G.x0 + (j % G.C) * G.CW, G.y0 + Math.floor(j / G.C) * G.CH, G.CW, G.CH, 'S'));
      pdf.setDrawColor(60, 60, 60);
      const yb = G.y0 + rows * G.CH, xr = G.x0 + cols * G.CW;
      for (let c = 0; c <= cols; c++) { const x = G.x0 + c * G.CW; pdf.line(x, G.y0 - 1.5, x, G.y0 - 5); pdf.line(x, yb + 1.5, x, yb + 5); }
      for (let r = 0; r <= rows; r++) { const y = G.y0 + r * G.CH; pdf.line(G.x0 - 1.5, y, Math.max(0.5, G.x0 - 4), y); pdf.line(xr + 1.5, y, Math.min(209.5, xr + 4), y); }
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5); pdf.setTextColor(70, 70, 70);
      pdf.text(`Etichette ${nera ? 'nere ' : ''}${PW} × ${PH} mm · foglio ${p + 1} di ${sheets} · ` + (k > 1.002 ? `ingrandito per la tua stampa (taratura ${String(etCalMM()).replace('.', ',')} mm): stampalo come il foglio di prova` : 'stampa al 100% («Dimensioni effettive», non «Adatta alla pagina»)'), G.x0, G.y0 - 11);
      const ry = G.y0 - 7.5, rl = 50 * k; pdf.setLineWidth(0.3); pdf.line(G.x0, ry, G.x0 + rl, ry); pdf.line(G.x0, ry - 1, G.x0, ry + 1); pdf.line(G.x0 + rl, ry - 1, G.x0 + rl, ry + 1);
      pdf.text('stampata deve misurare 50 mm: se no scrivi quanto misura in «Taratura stampa»', G.x0 + rl + 3, ry + 1);
    }
  }
  schDeliver(pdf, `etichette-${nera ? 'nere-' : ''}${a4 ? 'A4-' : ''}${list.length === 1 && tot === 1 ? list[0].code : tot + '-campioni'}.pdf`, tot === 1 ? 'Etichetta' : tot + ' etichette');
}
/* le immagini JPEG: una per etichetta (le copie si scelgono nell'app della stampante), 944 × 472 pixel = 40 × 20 mm a 600 dpi,
   scritto anche dentro il file (così si apre e si stampa alla misura giusta) */
const ET_DPI = 600;
async function etJPEG() {
  const list = etSel();
  if (!list.length) return toast('Nessuna etichetta da stampare: scegline almeno una (con almeno una copia)');
  const cv = document.createElement('canvas'), files = [], used = {};
  for (const e of list) {
    (etK === 'n' ? enPaint : etPaint)(cv, e, await etImgFor(e), ET_DPI / 25.4);
    const b = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.95))).arrayBuffer());
    // densità nell'intestazione JFIF: unità pollici, 600 × 600
    if (b[2] === 0xFF && b[3] === 0xE0 && String.fromCharCode(...b.slice(6, 11)) === 'JFIF\0') { b[13] = 1; b[14] = ET_DPI >> 8; b[15] = ET_DPI & 255; b[16] = ET_DPI >> 8; b[17] = ET_DPI & 255; }
    const base = `etichetta-${etK === 'n' ? 'nera-' : ''}${String(e.code || 'senza-codice').replace(/[^\w-]+/g, '')}`, k = used[base] = (used[base] || 0) + 1;
    files.push(new File([b], base + (k > 1 ? '-' + k : '') + '.jpg', { type: 'image/jpeg' }));
  }
  cv.width = cv.height = 0;
  etShare(files);
}
function etShare(files) {
  const n = files.length, mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const download = () => files.forEach((f, i) => setTimeout(() => {
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }, i * 300));
  const share = navigator.canShare && navigator.canShare({ files });
  if (!mobile || !share) { download(); toast(n === 1 ? 'Immagine scaricata: ' + files[0].name : `${n} immagini in scaricamento (se il browser lo chiede, consenti più download)`); return; }
  // telefono: condividi tutte le immagini con l'app della stampante (o Salva immagini) con un tocco
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:700;background:rgba(10,10,12,.82);display:flex;align-items:center;justify-content:center;padding:20px';
  o.innerHTML = `<div style="background:#fff;border-radius:18px;padding:22px 20px;max-width:360px;width:100%;text-align:center;font-family:var(--font-body)">
      <div style="font:700 18px var(--font-display);margin-bottom:6px">${n === 1 ? 'Etichetta' : n + ' etichette'} in JPEG</div>
      <div style="font-size:13px;color:#666;margin-bottom:16px">Tocca <b>Condividi</b> e scegli l'app della stampante di etichette, o <b>Salva immagini</b>.</div>
      <button class="btn red" id="etShareGo" style="width:100%;padding:13px;font-size:15px;justify-content:center"><svg class="ic"><use href="#i-download"/></svg> Condividi</button>
      <button class="btn" id="etShareDl" style="width:100%;margin-top:8px;justify-content:center">Scarica</button>
      <button class="btn" id="etShareNo" style="width:100%;margin-top:8px;justify-content:center">Chiudi</button></div>`;
  document.body.appendChild(o);
  o.querySelector('#etShareGo').onclick = async () => {
    try { await navigator.share({ files }); o.remove(); } catch (e) { if (!e || e.name !== 'AbortError') download(); }
  };
  o.querySelector('#etShareDl').onclick = download;
  o.querySelector('#etShareNo').onclick = () => o.remove();
}
