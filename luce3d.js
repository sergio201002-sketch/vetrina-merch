'use strict';
/* ════════════════════════════════════════════════════════════
   LUCE E MATERIALI 3D REALISTICI, in comune tra la pianta del negozio in 3D (roomgl.js, room.plan.amb) e la
   costruzione del box (cantiere.js):
   • luci: Naturale (le finestre sono pannelli di luce, più il cielo e un sole morbido), Ufficio (pannelli LED a
     soffitto), Calda (faretti caldi di sera). Pannelli = RectAreaLight: luce morbida e uniforme come in una stanza,
     e sui prodotti lucidi si vede il loro riflesso;
   • riflessi: una stanza (pareti, pavimento, mobili scuri, finestra o pannelli) da cui prendono la luce i materiali;
   • pavimenti (resina, rovere, cemento, gres) e intonaci disegnati, col loro rilievo;
   • la finitura del prodotto decide la superficie: Lux / lucido vetrificato, Lappato semilucido, Silktech satinato,
     strutturate (R11, Bocciardato, Tecnica) in rilievo, le altre opache.
   Misure in cm, y verso l'alto.
   ════════════════════════════════════════════════════════════ */
const AMB_LIGHTS = {
  nat: { name: 'Naturale', bg: '#e8e5df', ink: '#1c1c1e', glass: '#f3f7ff' },
  uff: { name: 'Ufficio', bg: '#e3e6e9', ink: '#1c1c1e', glass: '#d9e3ee' },
  cal: { name: 'Calda', bg: '#2a2420', ink: '#f2ebe3', glass: '#1f2a3b' },
};
const AMB_FLOORS = { res: 'Resina', rov: 'Rovere', rsc: 'Rovere scuro', cem: 'Cemento', gre: 'Gres' };
const AMB_WALLS = { bia: ['Bianche', '#eeece7'], cal: ['Calde', '#e3d7c4'], scu: ['Scure', '#625e59'] };   // scure: antracite caldo come le pareti divisorie vere (misurato su foto di sala mostra)
const AMB_FLOOR_REP = { res: 300, rov: 240, rsc: 240, cem: 200, gre: 120 };   // quanti cm copre una ripetizione della texture
const AMB_DEF = { l: 'nat', f: 'res', w: 'bia' };

/* ── disegni (pavimenti, intonaci) e il loro rilievo ── */
function ctCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function ctNoise(x, w, h, amt) {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  x.putImageData(d, 0, 0);
}
function ctDots(x, w, h, n, rmin, rmax, cols) {
  for (let k = 0; k < n; k++) { x.fillStyle = cols[k % cols.length]; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, rmin + Math.random() * (rmax - rmin), rmin + Math.random() * (rmax - rmin) * 0.8, Math.random() * 3, 0, 7); x.fill(); }
}
/* macchie morbide (intonaci, resina, cemento), ripetibili senza giunte */
function ctClouds(x, w, h, n, rmin, rmax, cols, alpha) {
  x.globalAlpha = alpha;
  for (let k = 0; k < n; k++) {
    const cx = Math.random() * w, cy = Math.random() * h, r = rmin + Math.random() * (rmax - rmin), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, cols[k % cols.length]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { x.save(); x.translate(dx, dy); x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.restore(); }
  }
  x.globalAlpha = 1;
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
/* pavimenti: resina 300 cm, rovere 240 (doghe da 20), rovere scuro 240 (doghe da 20 × 120–180, grigio-bruno come i
   laminati dei negozi), cemento 200, gres 60×60 (120 cm) */
function ctFloorCanvas(k) {
  if (k === 'rov' || k === 'rsc') return ctCanvas(1024, 1024, (x, W, H) => {
    const px = W / 240, pw = 20 * px, dk = k === 'rsc';
    for (let c = 0; c < 12; c++) {
      let y = -Math.random() * 160 * px;
      while (y < H) {
        const len = (dk ? 120 + Math.random() * 60 : 150 + Math.random() * 90) * px, j = Math.random() * 16 - 8;
        const base = dk ? [78 + j, 61 + j * 0.85, 47 + j * 0.75] : [182 + j, 148 + j * 0.85, 108 + j * 0.7];
        x.fillStyle = `rgb(${base.map(Math.round).join(',')})`; x.fillRect(c * pw, y, pw, len);
        for (let g = 0; g < 26; g++) {   // venature
          const gx = c * pw + Math.random() * pw, ph = Math.random() * 6, a = 0.03 + Math.random() * 0.06;
          x.strokeStyle = `rgba(${Math.random() < 0.5 ? (dk ? '28,19,13' : '90,58,30') : (dk ? '140,118,96' : '235,205,160')},${dk ? a * 1.6 : a})`; x.lineWidth = 0.6 + Math.random() * 1.6; x.beginPath();
          for (let t = 0; t <= len; t += 8) x.lineTo(gx + Math.sin(t / (30 + g * 3) + ph) * 2.2, y + t);
          x.stroke();
        }
        if (Math.random() < 0.08) { x.fillStyle = dk ? 'rgba(25,16,10,.35)' : 'rgba(80,50,25,.25)'; x.beginPath(); x.ellipse(c * pw + Math.random() * pw, y + Math.random() * len, 3, 6, 0, 0, 7); x.fill(); }
        x.fillStyle = 'rgba(40,24,10,.55)'; x.fillRect(c * pw, y, pw, 1.5);
        y += len;
      }
      x.fillStyle = 'rgba(40,24,10,.55)'; x.fillRect(c * pw, 0, 1.5, H);
    }
    ctNoise(x, W, H, 10);
  });
  if (k === 'cem') return ctCanvas(512, 512, (x, W, H) => {
    x.fillStyle = '#aeaba4'; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, 70, 15, 90, ['#9a9791', '#c4c1ba', '#a5a29b'], 0.18);
    x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 9;
    for (let k = 0; k < 30; k++) { x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 40 + Math.random() * 90, Math.random() * 6, Math.random() * 6 + 1); x.stroke(); }
    ctNoise(x, W, H, 14);
  });
  if (k === 'gre') return ctCanvas(1024, 1024, (x, W, H) => {   // gres effetto pietra chiaro 60×60: velature larghe e venature leggere, fughe sottili
    const t = W / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const v = (Math.random() - 0.5) * 7, X = i * t, Y = j * t;
      x.save(); x.beginPath(); x.rect(X, Y, t, t); x.clip();
      x.fillStyle = `rgb(${Math.round(192 + v)},${Math.round(190 + v)},${Math.round(186 + v)})`; x.fillRect(X, Y, t, t);
      x.translate(X, Y); ctClouds(x, t, t, 10, 120, 320, ['#bdbab4', '#d6d4cf'], 0.09);
      for (let g = 0; g < 7; g++) {   // venature: linee lunghe e morbide, quasi invisibili
        let px = Math.random() * t, py = Math.random() * t; const ang = Math.random() * 6.28, len = 150 + Math.random() * 400;
        x.strokeStyle = Math.random() < 0.6 ? 'rgba(150,146,140,.10)' : 'rgba(238,236,232,.16)'; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); x.moveTo(px, py);
        for (let s = 0; s < len; s += 12) { const a = ang + Math.sin(s / 60 + g) * 0.5; px += Math.cos(a) * 12; py += Math.sin(a) * 12; x.lineTo(px, py); }
        x.stroke();
      }
      x.restore();
    }
    ctDots(x, W, H, 9000, 0.3, 1, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.07)']);
    ctNoise(x, W, H, 5);
    // fughe: 3 mm più scure, con il bordo della piastrella appena smussato (una riga chiara accanto)
    for (let i = 0; i < 2; i++) { x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i * t + 3, 0, 1.5, H); x.fillRect(0, i * t + 3, W, 1.5); x.fillStyle = '#8f8c86'; x.fillRect(i * t, 0, 3, H); x.fillRect(0, i * t, W, 3); }
  });
  return ctCanvas(512, 512, (x, W, H) => {
    x.fillStyle = '#d3d0ca'; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, 20, 90, 220, ['#cbc8c1', '#dbd8d2'], 0.03);   // resina lucida: appena mossa, senza macchie
    ctNoise(x, W, H, 4);
  });
}
/* rilievo da un disegno o da una foto (chiaro = in alto): mappa delle normali (tangente, y in su come nella texture) */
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
/* texture da un disegno: i pixel si copiano subito (il browser può svuotare le tele che non sono nella pagina).
   store = dove si segna per liberarla dopo; aniso = nitidezza di sbieco */
function ambTex(cv, rep, linear, store, aniso) {
  const T3 = window.THREE, w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) d.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);   // righe dal basso: v = 0 sotto
  const tx = new T3.DataTexture(d, w, h, T3.RGBAFormat);
  Object.assign(tx, { magFilter: T3.LinearFilter, minFilter: T3.LinearMipmapLinearFilter, generateMipmaps: true, encoding: linear ? T3.LinearEncoding : T3.sRGBEncoding, anisotropy: aniso || 1, needsUpdate: true });
  if (rep) tx.wrapS = tx.wrapT = T3.RepeatWrapping;
  cv.width = cv.height = 0; if (store) store.push(tx);
  return tx;
}
/* colore e rilievo dallo stesso disegno */
function ambPair(cv, strength, store, aniso) { const n = ambTex(ctNormalCanvas(cv, strength), true, true, store, aniso); return { map: ambTex(cv, true, false, store, aniso), normalMap: n }; }
/* pavimento e intonaco delle pareti della stanza: texture (con rilievo) e come si comportano alla luce */
function ambFloor(k, store, aniso) {
  const wood = k === 'rov' || k === 'rsc';
  const p = ambPair(ctFloorCanvas(k), wood ? 2.5 : k === 'cem' ? 2.2 : k === 'gre' ? 1.6 : 1.2, store, aniso);
  return Object.assign(p, { rep: AMB_FLOOR_REP[k] || 300, ns: wood ? 0.7 : 0.4, r: k === 'res' ? 0.22 : k === 'rov' ? 0.5 : k === 'rsc' ? 0.42 : k === 'gre' ? 0.32 : 0.6, env: k === 'res' || k === 'gre' ? 0.55 : 0.35 });
}
/* controsoffitto a quadrotti 60×60 con i pannelli LED (luce Ufficio), come nei negozi: un disegno solo per tutto il soffitto.
   map = colore; glow = quanto si accende (pannelli pieni, quadrotti appena: prendono la luce che sale dal pavimento) */
function ambCeilUff(W, D, store, aniso, max = 2048) {
  const k = Math.min(1.6, max / Math.max(W, D)), cw = Math.max(2, Math.round(W * k)), ch = Math.max(2, Math.round(D * k));
  const ox = ((W / 2) % 60 + 60) % 60, oz = ((D / 2) % 60 + 60) % 60;   // quadrotti centrati nel negozio
  const nx = Math.max(1, Math.round(W / 240)), nz = Math.max(1, Math.round(D / 240)), cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {   // un pannello ogni 4 quadrotti circa, sulla griglia
    const cx = W * (i + 0.5) / nx, cz = D * (j + 0.5) / nz;
    cells.push([ox + Math.floor((cx - ox) / 60) * 60, oz + Math.floor((cz - oz) / 60) * 60]);
  }
  const grid = (x, line, w) => {
    x.fillStyle = line;
    for (let gx = ox; gx <= W; gx += 60) x.fillRect((gx - w / 2) * k, 0, w * k, ch);
    for (let gz = oz; gz <= D; gz += 60) x.fillRect(0, (gz - w / 2) * k, cw, w * k);
  };
  const map = ctCanvas(cw, ch, (x) => {
    x.fillStyle = '#eeedea'; x.fillRect(0, 0, cw, ch);
    ctDots(x, cw, ch, Math.round(cw * ch / 30), 0.3, 1, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.08)']);   // la fibra dei quadrotti
    ctNoise(x, cw, ch, 6);
    grid(x, '#cfcdc8', 2.4);
    cells.forEach(([a, b]) => { x.fillStyle = '#dcdcda'; x.fillRect(a * k, b * k, 60 * k, 60 * k); x.fillStyle = '#ffffff'; x.fillRect((a + 1.8) * k, (b + 1.8) * k, 56.4 * k, 56.4 * k); });
  });
  const glow = ctCanvas(cw, ch, (x) => {
    const gr = x.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.hypot(cw, ch) / 2);   // la luce che rimbalza arriva meno vicino ai muri e negli angoli
    gr.addColorStop(0, 'rgb(44,44,44)'); gr.addColorStop(0.6, 'rgb(38,38,38)'); gr.addColorStop(1, 'rgb(27,27,27)');
    x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
    grid(x, 'rgb(26,26,26)', 2.4);
    cells.forEach(([a, b]) => { x.fillStyle = '#ffffff'; x.fillRect((a + 1.8) * k, (b + 1.8) * k, 56.4 * k, 56.4 * k); });
  });
  return { map: ambTex(map, false, false, store, aniso), glow: ambTex(glow, false, true, store, aniso) };
}
/* ── pavimento del negozio con una mattonella del catalogo: room.plan.amb.f = 'pt', amb.ft = { k campione, o 'h'/'v', off } ──
   un blocco di pezzi di circa 4 m, disegnato su una tela e ripetuto. Coi minimali (minimali.js) ogni pezzo ha la sua faccia,
   dritta o capovolta (i quadrati anche di 90°), mai uguale a quella del pezzo accanto e di quello sotto; senza minimali la
   foto del campione girata e specchiata come nel box in posa. Fuga di 2-3 mm del colore della mattonella, più scura.
   Tela: x = x del negozio, y = profondità (z); pezzi dall'angolo 0, 0 della pianta, lato lungo lungo x ('h') o lungo z ('v') */
function ambTileBlock(s, o) {
  const sz = s && !s.toz && parseSize(s.z); if (!sz) return null;
  o = o || {};
  const [a, z] = sorted2(sz), sq = Math.abs(a - z) < 0.5, vert = !sq && o.o === 'v';
  const tw = vert ? a : z, th = vert ? z : a, off = s.cont ? 0 : +o.off || 0, per = off ? Math.round(1 / off) : 1;
  const nx = Math.max(2, Math.round(420 / tw)), ny = Math.max(per, Math.ceil(Math.max(2, Math.round(420 / th)) / per) * per);
  return { tw, th, off, nx, ny, BW: nx * tw, BH: ny * th, sq };
}
const ctxVar = (x, v) => String(v || '').split(' ').forEach(t => {   // le trasformazioni CSS dei pezzi (BOX_VAR, MIN_VAR) sulla tela
  const m = /(rotate|scaleX|scaleY)\((-?[\d.]+)/.exec(t); if (!m) return;
  if (m[1] === 'rotate') x.rotate(+m[2] * Math.PI / 180); else if (m[1] === 'scaleX') x.scale(+m[2], 1); else x.scale(1, +m[2]);
});
function ambTileFloor(s, o, store, aniso, done) {
  const T3 = window.THREE, B = ambTileBlock(s, o); if (!B) return null;
  const fin = ctFinish(s), mins = typeof minimaliOf === 'function' ? minimaliOf(s) : null, mob = typeof RGL_PHONE !== 'undefined' && RGL_PHONE;
  const px = Math.min(6, (mob ? 1800 : 3600) / Math.max(B.BW, B.BH)), cw = Math.round(B.BW * px), ch = Math.round(B.BH * px), g = Math.max(1, 0.25 * px);
  const grout = posaGrout(s, false), n = mins ? mins.f.length : 1;
  // i pezzi del blocco e la faccia di ognuno
  const hash = (a, b) => { let v = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ 0x5bd1e995; v = Math.imul(v ^ (v >>> 13), 1274126177); return (v ^ (v >>> 16)) >>> 0; };
  const P = [], got = new Map();
  for (let r = 0; r < B.ny; r++) {
    const sh = ((r * B.off) % 1) * B.tw;
    for (let c = 0; c < B.nx; c++) {
      const h = hash(r, c), vars = mins ? (B.sq ? MIN_VAR_SQ : MIN_VAR) : (B.sq ? BOX_VAR_SQ : BOX_VAR);
      let f = h % n;
      const lf = got.get(r + '|' + (c - 1)), dn = got.get((r - 1) + '|' + c);
      for (let t = 0; t < n && ((lf != null && f === lf) || (n > 2 && dn != null && f === dn)); t++) f = (f + 1) % n;
      got.set(r + '|' + c, f);
      P.push({ x: c * B.tw + sh, y: r * B.th, f, v: vars[(h >>> 8) % vars.length] });
    }
  }
  const each = fn => P.forEach(p => (p.x + B.tw > B.BW + 0.01 ? [p.x, p.x - B.BW] : [p.x]).forEach(x0 => fn(p, x0)));   // l'ultimo pezzo sfalsato rientra da sinistra
  const cv = ctCanvas(cw, ch, x => { x.fillStyle = grout; x.fillRect(0, 0, cw, ch); x.fillStyle = rgb(placeholderRGB(s), 0); each((p, x0) => x.fillRect(x0 * px + g / 2, p.y * px + g / 2, B.tw * px - g, B.th * px - g)); });
  const map = new T3.CanvasTexture(cv);
  // rilievo: solo le fughe (la piastrella è liscia; la sua finitura la dà la ruvidità)
  const mk = Math.min(1, 1024 / Math.max(cw, ch)), mask = ctCanvas(Math.round(cw * mk), Math.round(ch * mk), x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#fff'; const q = px * mk, gg = Math.max(1, g * mk);
    each((p, x0) => x.fillRect(x0 * q + gg / 2, p.y * q + gg / 2, B.tw * q - gg, B.th * q - gg));
  });
  const normalMap = new T3.CanvasTexture(ctNormalCanvas(mask, 1.4, 1024)); mask.width = mask.height = 0;
  [map, normalMap].forEach((t, i) => Object.assign(t, { flipY: false, wrapS: T3.RepeatWrapping, wrapT: T3.RepeatWrapping, anisotropy: aniso || 1, encoding: i ? T3.LinearEncoding : T3.sRGBEncoding }));
  if (store) store.push(map, normalMap);
  // le foto: i minimali, o la foto del campione
  const urls = mins ? mins.f : hasPhoto(s) ? [imgFor(photoKey(s))] : [];
  const ready = Promise.all(urls.map(u => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u; }))).then(ims => {
    if (!ims.some(Boolean)) return;
    const x = cv.getContext('2d');
    each((p, x0) => {
      const im = ims[p.f] || ims.find(Boolean), iw = im.naturalWidth, ih = im.naturalHeight;
      const turn = Math.abs(iw - ih) > 2 && (ih > iw) !== (B.th > B.tw);   // foto coricata in un pezzo in piedi (o il contrario)
      const w = B.tw * px - g, h = B.th * px - g, [ew, eh] = turn ? [h, w] : [w, h];
      x.save(); x.beginPath(); x.rect(x0 * px + g / 2, p.y * px + g / 2, w, h); x.clip();
      x.translate((x0 + B.tw / 2) * px, (p.y + B.th / 2) * px); if (turn) x.rotate(Math.PI / 2); ctxVar(x, p.v);
      x.drawImage(im, -ew / 2, -eh / 2, ew, eh); x.restore();
    });
    map.needsUpdate = true; if (done) done();
  });
  return { map, normalMap, rep: B.BW, rx: B.BW, ry: B.BH, ns: 0.6, r: Math.max(0.1, fin.r), env: Math.min(0.8, fin.env), fin, ready, tile: true };
}
function ambWall(k, store, aniso) { return Object.assign(ambPair(ctPlasterCanvas((AMB_WALLS[k] || AMB_WALLS.bia)[1], false), 2.2, store, aniso), { rep: 150, env: 0.27 }); }

/* la finitura del prodotto decide la superficie: r ruvidità, cc vetrificato (lucido sopra), n rilievo, env riflessi */
function ctFinish(s) {
  const f = String((s && s.f && s.f[0]) || '').toLowerCase();
  // lucido: riflessi netti e brillanti; lappato: a metà, appena satinati; satinato e opaco: diffusi e morbidi, niente effetto plastica
  if (/lux|lucid|levigat|polish|gloss|brillant/.test(f)) return { r: 0.02, cc: 1, ccr: 0.01, n: 0, env: 1, name: 'lucido' };
  if (/lappat/.test(f)) return { r: 0.1, cc: 0.8, ccr: 0.07, n: 0, env: 0.85, name: 'lappato' };
  if (/struttur|bocciard|tecnica|grip|r11|r12/.test(f)) return { r: 0.9, cc: 0, n: 1.6, env: 0.2, name: 'strutturato' };
  if (/silk/.test(f)) return { r: 0.52, cc: 0, n: 0.45, env: 0.4, name: 'satinato' };
  return { r: 0.82, cc: 0, n: 0.6, env: 0.25, name: 'opaco' };
}
/* materiale di una piastrella con la foto: lucidi e lappati con lo strato vetrificato (riflessi netti) */
function ambTileMat(T3, map, fin, side) {
  const o = { map: map || null, roughness: fin.r, metalness: 0, envMapIntensity: fin.env, side: side || T3.FrontSide };
  return fin.cc ? new T3.MeshPhysicalMaterial(Object.assign(o, { clearcoat: fin.cc, clearcoatRoughness: fin.ccr || 0.05 })) : new T3.MeshStandardMaterial(o);
}

/* ── pannelli di luce (RectAreaLight): servono i loro dati, presi una volta sola ── */
let AMB_AREA = null;
function ambAreaLib() {
  if (AMB_AREA) return AMB_AREA;
  return (AMB_AREA = new Promise(res => {
    if (window.THREE && THREE.RectAreaLightUniformsLib) { THREE.RectAreaLightUniformsLib.init(); res(true); return; }
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/lights/RectAreaLightUniformsLib.js';
    s.onload = () => { try { THREE.RectAreaLightUniformsLib.init(); window.AMB_AREA_OK = true; res(true); } catch (e) { res(false); } };
    s.onerror = () => res(false);
    setTimeout(() => res(false), 6000);             // rete lenta o bloccata: il 3D parte lo stesso, senza pannelli di luce
    document.head.appendChild(s);
  }).then(ok => { window.AMB_AREA_OK = ok; return ok; }));
}
/* luci messe nel negozio (room.plan.lights): colore della luce e potenza */
const AMB_TEMP = { cal: ['Calda 3000K', 0xffc98f, '#ffd7a8'], neu: ['Naturale 4000K', 0xfff0dc, '#fff4e4'], fre: ['Fredda 5000K', 0xe8f0ff, '#eef3ff'] };
const AMB_POW = ['Bassa', 'Media', 'Alta'];
/* luci della scena. b = { x0, x1, z0, z1, fy (pavimento), top (soffitto), wins: [{ x, y, z, nx, nz, w, h }], focus: [{ x, y, z, px, pz }],
     user: luci messe nella pianta (al posto dei pannelli e dei faretti automatici), amb: quanta luce diffusa (1 = stanza intera) }
   Dà { exp, items: [{ l, p, t, w, h, u }], shadow }: p / t dove sta la luce e dove guarda, u la direzione della striscia LED */
function ambLights(T3, key, b) {
  const V = (x, y, z) => new T3.Vector3(x, y, z), out = [], cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  const W = b.x1 - b.x0, D = b.z1 - b.z0, H = b.top - b.fy, R = Math.hypot(W, D, H) / 2, area = !!window.AMB_AREA_OK;
  const add = (l, p, t, w, h, u) => { out.push({ l, p, t, w, h, u }); return l; };
  // pannello: luce rettangolare morbida (senza i suoi dati, un faretto largo al suo posto)
  const rect = (col, I, w, h, p, t, u) => area ? add(new T3.RectAreaLight(col, I, w, h), p, t, w, h, u) : add(new T3.SpotLight(col, I * Math.min(1.2, w * h / 25000), 0, 1.2, 1, 1), p, t);
  const UL = (b.user || []).filter(o => o.k !== 'bin'), user = UL.length > 0, A = b.amb != null ? b.amb : 1;   // i binari non fanno luce: ci stanno i faretti
  let exp = 1, shadow = null;
  if (key === 'uff') {
    // pannelli LED a soffitto, luce uniforme e fredda; la luce diffusa della stanza; poca luce diretta per le ombre.
    // Coi faretti messi nel negozio come in una sala vera: pannelli e luce diffusa più bassi e di luce naturale (4000K),
    // così i faretti fanno le loro macchie di luce e il soffitto non è tutto bianco
    add(new T3.HemisphereLight(user ? 0xfff2e4 : 0xf2f5ff, 0x9a978f, 0.55 * A * (user ? 0.7 : 1)));
    const nx = Math.max(1, Math.min(3, Math.round(W / 320))), nz = Math.max(1, Math.min(2, Math.round(D / 320)));
    const pw = Math.min(180, W / nx * 0.5), pd = Math.min(180, D / nz * 0.5);
    // i pannelli restano accesi anche coi faretti (nelle sale vere sono la luce di fondo), un po' più bassi
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = b.x0 + W * (i + 0.5) / nx, z = b.z0 + D * (j + 0.5) / nz;
      rect(user ? 0xffefdc : 0xf3f6ff, user ? 1.9 : 3.5, pw, pd, V(x, b.top - 1, z), V(x, b.fy, z));
    }
    shadow = add(new T3.DirectionalLight(user ? 0xfff4e8 : 0xf4f7ff, user ? 0.25 : 0.35), V(cx - R * 0.3, b.top + R * 2, cz + R * 0.9), V(cx, b.fy, cz));
    exp = user ? 1 : 0.9;
  } else if (key === 'cal') {
    // sera: faretti caldi sui prodotti, una luce calda diffusa dal soffitto, poco intorno
    add(new T3.HemisphereLight(0xffe0c0, 0x3a2e25, 0.2 * A));
    rect(0xffcf98, 0.9, Math.min(400, W * 0.6), Math.min(400, D * 0.6), V(cx, b.top - 1, cz), V(cx, b.fy, cz));
    if (!user) (b.focus && b.focus.length ? b.focus : [{ x: cx, y: b.fy + H * 0.4, z: cz }]).slice(0, 5).forEach((f, i) => {
      const s = add(new T3.SpotLight(0xffc48a, 1.3, 0, 0.42, 0.75, 1), V(f.px != null ? f.px : f.x, b.top - 4, f.pz != null ? f.pz : f.z + 150), V(f.x, f.y, f.z));
      if (!i) shadow = s;
    });
    exp = 1;
  } else {
    // giorno: luce diffusa della stanza, le finestre (pannelli di luce, non troppo forti: niente chiazze), il sole morbido dal davanti
    // con le luci messe nel negozio la luce del giorno è un po' più bassa: le macchie dei faretti si vedono
    const dim = user ? 0.62 : 1;
    add(new T3.HemisphereLight(0xe6edff, 0x9a9184, 0.62 * A * dim));
    (b.wins || []).slice().sort((a, c) => c.w * c.h - a.w * a.h).slice(0, 4)
      .forEach(o => rect(0xf3f7ff, 2.2 * dim, o.w, o.h, V(o.x, o.y, o.z), V(o.x + o.nx * 100, o.y - 25, o.z + o.nz * 100)));
    if (!(b.wins || []).length && !user) rect(0xf3f7ff, 2, Math.min(300, W * 0.6), Math.min(300, D * 0.6), V(cx, b.top - 1, cz), V(cx, b.fy, cz));
    shadow = add(new T3.DirectionalLight(0xfff1de, 0.45 * dim), V(cx - R * 0.8, b.top + R * 1.6, b.z1 + R * 1.4), V(cx, b.fy, cz));
    exp = 0.9;
  }
  // luci messe nel negozio: faretti (in giù o puntati su un prodotto) e strisce LED a soffitto
  UL.slice(0, 24).forEach(o => {
    const col = (AMB_TEMP[o.t] || AMB_TEMP.neu)[1], pw = o.p != null ? o.p : 1, h = Math.min(b.top - 2, o.h || b.top - 2);
    if (o.k === 'led') {
      const dx = o.x2 - o.x1, dz = o.z2 - o.z1, L = Math.hypot(dx, dz) || 1, u = V(dx / L, 0, dz / L), m = V((o.x1 + o.x2) / 2, h, (o.z1 + o.z2) / 2);
      rect(col, [40, 70, 110][pw], L, 4, m, m.clone().setY(b.fy), u);
    } else {
      const tg = o.tx != null ? V(o.tx, o.ty != null ? o.ty : b.fy, o.tz) : V(o.x, b.fy, o.z);
      // faretto orientabile (pianta.js plSpot3D): la luce parte dalla lente, 9 cm sotto il binario e 9 cm avanti verso dove punta
      const P0 = V(o.x, h, o.z); if (o.tx != null) { P0.y -= 9; P0.addScaledVector(tg.clone().sub(P0).normalize(), 9.5); }
      // fascio come i faretti veri: stretto 34°, largo 56°, bordo sfumato (la macchia di luce si vede, senza il cerchio netto);
      // con la luce Ufficio più bassi: sulle lastre chiare la macchia bruciava il bianco e non si vedeva più il disegno
      const sp = add(new T3.SpotLight(col, [1.4, 2.4, 3.5][pw] * (key === 'uff' ? 0.65 : 1), 0, o.a === 'str' ? 0.3 : 0.49, 0.55, 1), P0, tg);
      sp.userData.us = (o.a === 'str' ? 0 : 10) + pw;
      // puntato: quanto è lontano il punto dove punta e il pavimento sotto di lui (roomgl: senza ombra la luce finisce lì, non passa le pareti)
      if (o.tx != null) { sp.userData.td = P0.distanceTo(tg); sp.userData.cut = P0.distanceTo(V(tg.x, b.fy, tg.z)); } else sp.userData.td = Math.max(30, h - b.fy);   // chi fa ombra per primo nel render realistico: i fasci larghi, poi i più forti
    }
  });
  return { exp, items: out, shadow, R };
}
/* riflessi, come nelle foto di prodotto: una stanza scura con pochi pannelli di luce netti (finestre, pannelli a soffitto,
   faretti). Sui lucidi e sui lappati si vede il riflesso preciso delle luci e il colore della piastrella resta il suo
   (una stanza chiara nei riflessi stende un velo bianco su tutto, soprattutto sui colori scuri) */
/* lit = la stanza com'è davvero (pareti e soffitto chiari, pavimento a metà): per il metallo nero, che vive dei riflessi
   della sala (le facce in alto e di lato si schiariscono, gli spigoli prendono luce: si vede il volume) */
function ambEnv(T3, rdr, key, wk, fk, lit) {
  const env = new T3.Scene(), dk = key === 'cal', wc = new T3.Color((AMB_WALLS[wk] || AMB_WALLS.bia)[1]).convertSRGBToLinear().multiplyScalar(lit ? (dk ? 0.1 : 0.62) : dk ? 0.04 : 0.1);
  if (!lit) wc.copy(new T3.Color((AMB_WALLS[wk] || AMB_WALLS.bia)[1]).multiplyScalar(dk ? 0.04 : 0.1));
  env.add(new T3.Mesh(new T3.BoxGeometry(20, 8, 20), new T3.MeshBasicMaterial({ color: wc, side: T3.BackSide })));
  const fc = new T3.Color(fk === 'rov' ? '#6e4c2f' : fk === 'rsc' ? '#4a3c33' : fk === 'cem' ? '#6c6964' : fk === 'gre' ? '#93908a' : '#7f7c76');
  if (lit) fc.convertSRGBToLinear().multiplyScalar(dk ? 0.12 : 0.75); else fc.multiplyScalar(dk ? 0.05 : 0.12);
  const fl = new T3.Mesh(new T3.PlaneGeometry(20, 20), new T3.MeshBasicMaterial({ color: fc })); fl.rotation.x = -Math.PI / 2; fl.position.y = -3.9; env.add(fl);
  if (lit) { const ce = new T3.Mesh(new T3.PlaneGeometry(20, 20), new T3.MeshBasicMaterial({ color: new T3.Color(1, 1, 1).multiplyScalar(dk ? 0.08 : 0.8) })); ce.rotation.x = Math.PI / 2; ce.position.y = 3.98; env.add(ce); }
  const lamp = c => new T3.MeshBasicMaterial({ color: c, side: T3.DoubleSide });
  const put = (m, x, y, z, ry, rx) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; env.add(m); return m; };
  // (niente finestre qui: nei riflessi verrebbero sfocate, un alone; il riflesso netto delle finestre lo fanno i pannelli di luce)
  if (key === 'nat') for (const j of [-1, 1]) put(new T3.Mesh(new T3.PlaneGeometry(3, 1.2), lamp(new T3.Color(2.2, 2.2, 2.1))), 0, 3.95, j * 4, 0, Math.PI / 2);
  else if (key === 'uff') for (let i = -1; i <= 1; i++) for (const j of [-1, 1]) put(new T3.Mesh(new T3.PlaneGeometry(2.2, 1.1), lamp(new T3.Color(3.6, 3.7, 4))), i * 5, 3.95, j * 3.5, 0, Math.PI / 2);
  else for (let i = -2; i <= 2; i++) for (const j of [-1, 1]) put(new T3.Mesh(new T3.CircleGeometry(0.3, 20), lamp(new T3.Color(7, 4.8, 2.5))), i * 3.5, 3.95, j * 3, 0, Math.PI / 2);
  const pm = new T3.PMREMGenerator(rdr), tex = pm.fromScene(env, 0.01).texture; pm.dispose();
  env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return tex;
}
