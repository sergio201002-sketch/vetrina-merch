'use strict';
/* ════════════════════════════════════════════════════════════
   ESPOSITORI 3D REALISTICI, costruiti sulle schede del catalogo (misure reali, 1 px = 1 cm):
   • Fly / Megaesp Fly / Fly slabs  → due ali di pagine appese a una colonna centrale, che si sfogliano
   • Flipper / Espositore slabs     → pila di pagine che girano come un libro attorno a un montante
   • Lavagna / Totem                → lastra su base nera (lavagna inclinata, totem fronte e retro)
   • Cassettiere 60×120 / 120×120 / 120×240 e cubo → cassetti con la lastra distesa, che si estraggono
   • Carrellati, basi culla, basi piane 20 mm, culla legni → piastrelle in piedi negli incavi
   • Espositori da banco            → vassoio nero con i tozzetti in piedi
   Ogni modello usa la stessa firma dei modelli della stanza: (d, c, op) → { html, L, P, H, after, focus }.
   Lo stesso modello disegna anche il configuratore (renderModel3D) e la sala mostra.
   ════════════════════════════════════════════════════════════ */

const bx3 = (x, y, z, w, h, dd) => box3d(x, y, z, w, h, dd, METAL);
document.head.insertAdjacentHTML('beforeend', `<style>
.boxghost { border: 2px dashed rgba(200,16,46,.55); background: rgba(255,255,255,.55); display: flex; align-items: center; justify-content: center; text-align: center; cursor: pointer; box-sizing: border-box; }
.boxghost span { font: 800 13px var(--font-body); color: #8a8780; line-height: 1.3; }
.boxghost small { font-weight: 600; font-size: 11px; }
.boxbar label { display: inline-flex; align-items: center; gap: 3px; color: #ddd; font-size: 11.5px; font-weight: 700; }
.boxbar input { width: 54px; padding: 3px 5px; border-radius: 6px; border: none; font: 700 12px var(--font-body); }
</style>`);
/* piastrella con faccia (senza scritte) e spessore; i = posto → animabile e cliccabile */
const tileOf = (d, c, i, w, h, tiled, tf, extra) =>
  tileDiv(w, h, tf + (extra || ''), rface(d, c, i, w, h, tiled) + tileBody(d, c, i, w, h, tiled, 1), i);
const rn = n => Math.round(n * 100) / 100;

/* ── Fly, Megaesp Fly, Fly slabs: due ali di pagine appese, colonna al centro ──
   Chiuso: le pagine sono una dietro l'altra, parallele al muro. Aperto sul posto N: le pagine davanti
   alla N, della stessa ala, si aprono di 90° attorno alla colonna e si vede la N di fronte. */
function bookWings(d, c, op) {
  const { L: L0, P: P0, H: H0 } = parseDims(d), [fw, fh] = d.face, n = c.slots.length;
  const half = Math.ceil(n / 2), L = Math.max(L0, 2 * fw + 24), P = Math.max(P0, 70), H = Math.max(H0, fh + 28);
  const GAP = 3, yb = 12, zf = P / 2 - 16, pitch = Math.min(8, (P - 40) / Math.max(1, half - 1));
  const left = i => i < half, jOf = i => left(i) ? i : i - half;
  const zOf = i => zf - jOf(i) * pitch, xOf = i => left(i) ? -GAP - fw : GAP;
  const closedT = i => tr(xOf(i), -yb - fh, zOf(i));
  const openT = i => tr(xOf(i), -yb - fh, zOf(i), left(i) ? 'rotateY(90deg)' : 'rotateY(-90deg)');
  let h = bx3(-L / 2, -8, P / 2, L, 8, P);                                           // base
  h += bx3(-L / 2, -H, -P / 2 + 4, L, H - 8, 3);                                     // pannello posteriore (fissaggio a muro)
  h += bx3(-L / 2, -H, P / 2 - 6, 6, H - 8, P - 8) + bx3(L / 2 - 6, -H, P / 2 - 6, 6, H - 8, P - 8);   // fianchi
  h += bx3(-L / 2, -H, P / 2 - 6, L, 5, P - 8);                                       // cielo
  h += bx3(-1.5, -H + 5, zf + 8, 3, H - 13, zf + 8 + P / 2 - 8);                       // colonna delle cerniere
  for (let i = 0; i < n; i++) h += tileOf(d, c, i, fw, fh, true, 'transform:' + closedT(i), left(i) ? ';transform-origin:100% 0' : '');
  const m = { html: h, L, P, H, fitW: L };
  if (op >= 0) {
    const wing = left(op), jo = jOf(op);
    m.after = [];
    for (let i = 0; i < n; i++) if (left(i) === wing && jOf(i) < jo) m.after.push([`.ttile[data-t="${i}"]`, openT(i)]);
    m.focus = { x: xOf(op) + fw / 2, y: -yb - fh / 2, z: zOf(op), w: fw, h: fh, yaw: 0, tilt: 4 };
  }
  return m;
}

/* ── Flipper (100×200) ed Espositore slabs (120×278): pagine in pila che girano come un libro ──
   Chiuso: pagine di taglio lungo la profondità (si vedono i bordi). Aperto sul posto N: le pagine 0…N
   si aprono davanti attorno al montante anteriore, la N resta in primo piano di fronte. */
function bookStack(d, c, op) {
  const { L: L0, P: P0, H: H0 } = parseDims(d), [fw, fh] = d.face, n = c.slots.length;
  const L = Math.max(L0, 40), P = Math.max(P0, fw + 8), H = Math.max(H0, fh + 28), yb = 12;
  const pitch = (L - 14) / Math.max(1, n), zf = P / 2 - 4, xs = -L / 2 + 6;
  const xOf = j => xs + (n - 1 - j) * pitch;
  const closedT = j => tr(xOf(j), -yb - fh, zf, 'rotateY(90deg)');
  const openT = j => tr(xOf(j), -yb - fh, zf + j * 0.7, 'rotateY(0deg)');
  let h = bx3(-L / 2, -10, P / 2, L, 10, P);                                         // base
  h += bx3(-L / 2, -H, -P / 2 + 4, L, H - 10, 3);                                    // schienale
  h += bx3(-L / 2, -H, P / 2, 4, H - 10, P);                                          // fianco sinistro (copertina nera)
  h += bx3(-L / 2, -H, P / 2, L, 4, P);                                               // cielo
  h += bx3(L / 2 - 3, -H + 4, -P / 2 + 6, 3, 14, P - 8);                              // traversa destra in alto
  for (let j = 0; j < n; j++) h += tileOf(d, c, j, fw, fh, true, 'transform:' + closedT(j));
  const m = { html: h, L, P, H, fitW: L + fw };
  if (op >= 0) {
    m.after = [];
    for (let j = 0; j <= op; j++) m.after.push([`.ttile[data-t="${j}"]`, openT(j)]);
    m.focus = { x: xOf(op) + fw / 2, y: -yb - fh / 2, z: zf + op * 0.7, w: fw, h: fh, yaw: 0, tilt: 4 };
  }
  return m;
}

/* ── Lavagna 160×160 e Totem slabs 120×278 ── */
function wallBoard(d, c, op) {
  const { L: L0, P, H: H0 } = parseDims(d), [fw, fh] = d.face, n = c.slots.length;
  if (d.id === 'PWA') {   // lavagna: lastra appoggiata, inclinata all'indietro, su base nera con labbro anteriore
    const L = Math.max(L0, fw + 4), BH = 14, tilt = 8, zs = P / 2 - 12;
    let h = bx3(-L / 2, -BH, P / 2, L, BH, P);
    h += bx3(-L / 2, -BH - 11, P / 2, L, 11, 4);                                      // labbro che trattiene la lastra
    const plane = (x, w, hh, col, z, ex) => `<div class="bx" style="width:${w}px;height:${hh}px;background:${col};transform-origin:0 100%;transform:translate3d(${x}px,${-BH - hh}px,${z}px) rotateX(${tilt}deg)${ex || ''}"></div>`;
    h += plane(-fw / 2 - 4, fw + 8, fh + 10, METAL.front, zs - 4);                      // telaio posteriore nero
    h += tileDiv(fw, fh, `transform:translate3d(${-fw / 2}px,${-BH - fh}px,${zs}px) rotateX(${tilt}deg);transform-origin:0 100%`, rface(d, c, 0, fw, fh, true) + tileBody(d, c, 0, fw, fh, true, 1), 0);
    const m = { html: h, L, P, H: Math.max(H0, fh + BH + 8) };
    if (op >= 0) m.focus = { x: 0, y: -BH - fh / 2, z: zs, w: fw, h: fh, yaw: 0, tilt: 4 };
    return m;
  }
  // totem: lastra in piedi, con profilo nero sui lati e piastra di base; fronte e retro
  const L = Math.max(L0, fw + 8), top = -Math.max(H0, fh + 10), zz = 0;
  let h = bx3(-L / 2, -8, P / 2, L, 8, P);
  h += bx3(-fw / 2 - 3, top, zz + 3, 3, -top - 8, 6) + bx3(fw / 2, top, zz + 3, 3, -top - 8, 6);   // profili laterali
  h += bx3(-fw / 2 - 3, top, zz + 3, fw + 6, 3, 6);                                                  // testata
  h += tileDiv(fw, fh, T(-fw / 2, top + 3, zz + 1.5), rface(d, c, 0, fw, fh, true) + (n > 1 ? rface(d, c, 1, fw, fh, true, true) : rplain('metal', true)), 0);
  const m = { html: h, L, P, H: -top };
  if (op >= 0) m.focus = { x: 0, y: top + 3 + fh / 2, z: zz + 1.5, w: fw, h: fh, yaw: op === 1 ? 180 : 0, tilt: 4 };
  return m;
}

/* ── Cassettiere (PMV 60×120, PMI 120×120, PMJ 120×240) e cubo (PMK) ──
   Ogni cassetto ha frontale nero, fondo e la lastra distesa. PMI/PMJ hanno il fronte a gradoni. */
function drawerCabinet(d, c, op) {
  const { L, P, H } = parseDims(d), [fw0, fh0] = d.face, n = c.slots.length;
  const cube = d.id === 'PMK', wide = d.id === 'PMI' || d.id === 'PMJ';
  const t = 2.5, plinth = cube ? 14 : 7, top = 3;
  const area = H - plinth - top, pitch = area / n, frontH = cube ? 0 : Math.max(2.5, pitch - 1);
  const step = wide ? 5 : 0;
  const yBot = i => -plinth - (n - 1 - i) * pitch;                       // fondo del cassetto i (0 = in alto)
  const zFront = i => P / 2 - (n - 1 - i) * step;
  const pull = Math.min(P * 0.9, fh0 + 24);
  const tileT = i => tr(-fw0 / 2, yBot(i) - 1.8, zFront(i) - 3 - fh0, 'rotateX(90deg)');
  var fw = Math.min(fw0, L - 2 * t - 4);
  let h = bx3(-L / 2, -H, -P / 2 + 3, L, H - plinth + 1, 3);                     // schienale
  if (!step) h += bx3(-L / 2, -H, P / 2, t, H - plinth, P) + bx3(L / 2 - t, -H, P / 2, t, H - plinth, P);   // fianchi
  else for (let i = 0; i < n; i++) {                                              // fianchi a gradoni
    h += bx3(-L / 2, yBot(i) - pitch, zFront(i), t, pitch, zFront(i) + P / 2 - 3) + bx3(L / 2 - t, yBot(i) - pitch, zFront(i), t, pitch, zFront(i) + P / 2 - 3);
  }
  h += bx3(-L / 2, -H, zFront(0), L, top, zFront(0) + P / 2 - 3);                   // piano
  h += bx3(-L / 2 + 4, -plinth, P / 2 - 3, L - 8, plinth, P - 8);                   // zoccolo
  if (cube) h += bx3(-L / 2, -plinth, P / 2, L, plinth - 2, 2);                      // pannello frontale del basamento
  for (let i = 0; i < n; i++) {
    const zf = zFront(i), y = yBot(i), dep = zf + P / 2 - 5;
    h += `<div class="bx drawer3d" data-dr="${i}" style="transform:translate3d(0,0,0);transform-style:preserve-3d">`;
    h += bx3(-(L - 2 * t) / 2, y - 1.5, zf - 1, L - 2 * t, 1.5, dep);                // fondo
    if (!cube) {
      h += `<div class="bx rf metal" data-slot="${i}" style="width:${L - 2 * t}px;height:${frontH}px;transform:translate3d(${-(L - 2 * t) / 2}px,${y - frontH}px,${zf + 0.4}px)"></div>`;   // frontale
      h += bx3(-(L - 2 * t) / 2, y - 4, zf - 1, 1.2, 2.5, dep) + bx3((L - 2 * t) / 2 - 1.2, y - 4, zf - 1, 1.2, 2.5, dep);    // sponde basse
    }
    h += tileDiv(fw0, fh0, tileT(i).replace(/^/, 'transform:') + ';transform-style:preserve-3d', rface(d, c, i, fw0, fh0, true) + tileBody(d, c, i, fw0, fh0, true, 1), i);
    h += `</div>`;
  }
  const m = { html: h, L, P, H };
  if (op >= 0 && op < n) {
    m.after = [[`.drawer3d[data-dr="${op}"]`, `translate3d(0,0,${pull}px)`]];
    m.focus = { x: 0, y: yBot(op) - 2, z: zFront(op) - 3 - fh0 / 2 + pull, w: fw0, h: fh0 * 0.9, yaw: 0, tilt: 52 };
  }
  return m;
}

/* ── Cassettiera 60×120 (PMV), come nella foto del catalogo: mobile nero con fianchi e cielo spessi,
   davanti nessun frontale: si vedono i bordi delle 18 lastre una sopra l'altra. Ogni cassetto è un vassoio
   grigio sottile con due piccole maniglie nere agli angoli; il cassetto scelto esce con la lastra sopra. */
const TRAY = { front: 'linear-gradient(180deg,#a9a9ab,#8e8e90)', top: '#b9b9bb', side: '#7d7d80' };
function cassettiera60(d, c, op, o) {
  const { L, P, H } = parseDims(d), [fw, fh] = d.face, n = c.slots.length, flat = o && o.flat;
  // il cassetto esce del tutto (la lastra intera fuori dal mobile), così alzandosi non tocca il cassetto di sopra
  const t = 4.5, top = 4.5, plinth = 4, Wi = L - 2 * t, zf = P / 2 - 1.5, pitch = (H - plinth - top - 2) / n, pull = flat ? fh - 4 : fh + 6;   // dall'alto: il cassetto esce come nella realtà e la lastra resta dentro, distesa
  const yb = i => -plinth - 1 - (n - 1 - i) * pitch;                         // piano del vassoio i (0 = in alto)
  let h = bx3(-L / 2, -H, -P / 2 + 2, L, H, 2);                              // schienale
  h += bx3(-L / 2, -H, P / 2, t, H, P) + bx3(L / 2 - t, -H, P / 2, t, H, P); // fianchi
  h += bx3(-L / 2, -H, P / 2, L, top, P) + bx3(-L / 2, -plinth, P / 2, L, plinth, P);   // cielo e base
  for (let i = 0; i < n; i++) {
    const y = yb(i), s = SAMPLE[c.slots[i]], T = Math.max(1, tileThickCm(d, c, i)), yf = y - 0.6 - T;
    h += `<div class="bx drawer3d" data-dr="${i}" data-slot="${i}" style="transform:translate3d(0,0,0);transform-style:preserve-3d">`;
    h += box3d(-Wi / 2 + 0.5, y - 0.6, zf, Wi - 1, 0.6, fh + 4, TRAY);                                     // vassoio
    h += bx3(-Wi / 2 + 1, y - 2.2, zf + 2, 5, 1.6, 2.5) + bx3(Wi / 2 - 6, y - 2.2, zf + 2, 5, 1.6, 2.5);   // maniglie
    if (s) {
      // distesa, perno sul bordo davanti (transform-origin in basso): alzandosi gira su quel bordo
      h += tileDiv(fw, fh, `transform:${tr(-fw / 2, yf - fh, zf - 1, 'rotateX(90deg)')};transform-origin:50% 100%;transform-style:preserve-3d`, rface(d, c, i, fw, fh, true) + tileBody(d, c, i, fw, fh, true, 1), i);
      h += `<div class="bx cedge" data-e="${i}" style="width:${fw}px;height:${T}px;${faceBg(s, fw, T * 2, false)}transform:translate3d(${-fw / 2}px,${yf}px,${zf - 0.95}px)"></div>`;   // bordo della lastra, del suo colore
    }
    h += `</div>`;
  }
  const m = { html: h, L, P, H };
  if (op >= 0 && op < n) {
    // il cassetto esce tutto, poi la lastra si alza in piedi girando sul bordo davanti (appena inclinata indietro):
    // così si vede tutta la 60×120 di fronte. Vista "dall'alto": resta distesa nel cassetto
    const y = yb(op), T = Math.max(1, tileThickCm(d, c, op)), yf = y - 0.6 - T, a = 10, ra = a * Math.PI / 180;
    m.after = [[`.drawer3d[data-dr="${op}"]`, `translate3d(0,0,${pull}px)`]];
    if (flat) {
      m.focus = { x: 0, y: yf, z: zf - 1 - fh / 2 + pull, w: fw, h: fh, yaw: 0, tilt: 80 };
      m.overview = { x: 0, y: (yf - H) / 2, z: (zf + pull - P / 2) / 2, w: L + 10, d: P + pull, h: H };   // inquadratura dall'alto: mobile + cassetto aperto
    }
    else {
      m.after.push([`.ttile[data-t="${op}"]`, tr(-fw / 2, yf - fh, zf - 1, `rotateX(${a}deg)`), 560],
                   [`.cedge[data-e="${op}"]`, `translate3d(${-fw / 2}px,${yf}px,${zf - 0.95}px) scale3d(0,0,0)`, 560]);
      m.focus = { x: 0, y: yf - fh / 2 * Math.cos(ra), z: zf - 1 + pull - fh / 2 * Math.sin(ra), w: fw, h: fh, yaw: 0, tilt: 6 };
    }
  }
  return m;
}

/* ── Carrellati (OYQ, PEX), basi culla (PL5 inclinata, PL8 piana), basi piane 20 mm (PJR, PJT, PJU) ──
   Piastrelle in piedi negli incavi, una dietro l'altra, leggermente inclinate all'indietro. */
function rackStack(d, c, op) {
  const { L, P: P0, H: H0 } = parseDims(d), n = c.slots.length;
  const sizes = (d.accept.sizes || [d.face.join('x')]).map(parseSize).map(sorted2);
  const maxH = Math.max(...sizes.map(s => s[1]));
  const cart = d.id === 'OYQ' || d.id === 'PEX', wedge = d.id === 'PL5';
  const P = Math.max(P0, 30), tilt = wedge ? 18 : cart ? 7 : 6;
  const plat = cart ? 22 : Math.max(5, H0);
  const pitch = (P - 10) / Math.max(1, n), zOf = i => P / 2 - 6 - i * pitch;
  const baseY = i => wedge ? 8 + Math.min(3, Math.floor(((P / 2 - zOf(i)) / P) * 4)) * 6.7 : plat;       // la base inclinata sale verso il retro
  let h = '';
  if (cart) {
    h += bx3(-L / 2, -plat, P / 2, L, plat - 8, P);                                      // vasca con gli incavi
    [[-L / 2 + 5, P / 2 - 7], [L / 2 - 10, P / 2 - 7], [-L / 2 + 5, -P / 2 + 12], [L / 2 - 10, -P / 2 + 12]].forEach(([x, z]) => { h += bx3(x, -8, z, 5, 8, 5); });   // ruote
    h += bx3(-L / 2, -plat - 55, P / 2, 3, 55, P) + bx3(L / 2 - 3, -plat - 55, P / 2, 3, 55, P);       // fianchi laterali
    h += bx3(-L / 2, -H0, -P / 2 + 5, 3, H0 - plat, 4) + bx3(L / 2 - 3, -H0, -P / 2 + 5, 3, H0 - plat, 4) + bx3(-L / 2, -H0, -P / 2 + 5, L, 3, 4);   // telaio con maniglia
  } else if (wedge) {
    for (let k = 0; k < 4; k++) h += bx3(-L / 2, -(8 + k * 6.7), P / 2 - k * P / 4, L, 8 + k * 6.7, P / 4);
  } else h += bx3(-L / 2, -plat, P / 2, L, plat, P);
  const openZ = P / 2 + 12;
  let pos = [];
  for (let i = 0; i < n; i++) {
    const [w, th] = sizeOfSlot(c, i, sizes[0]), by = baseY(i);
    h += tileOf(d, c, i, w, th, false, `transform:${tr(-w / 2, -by - th, zOf(i), `rotateX(${tilt}deg)`)};transform-origin:0 100%`);
    pos[i] = { w, th, by };
  }
  const m = { html: h, L, P, H: (cart ? H0 : plat + maxH) };
  if (op >= 0 && pos[op]) {
    const { w, th, by } = pos[op];
    m.after = [[`.ttile[data-t="${op}"]`, tr(-w / 2, -by - th - 6, openZ, 'rotateX(0deg)')]];
    m.focus = { x: 0, y: -by - 6 - th / 2, z: openZ, w, h: th, yaw: 0, tilt: 6 };
  }
  return m;
}

/* ── Culla base legni 20×120: doghe in piedi lungo la base, inclinate come in una culla ── */
function rackPlanks(d, c, op) {
  const { L, P, H } = parseDims(d), n = c.slots.length;
  const [w, th] = [20, 120], plat = Math.max(5, H), pitch = (L - 14) / Math.max(1, n);
  let h = bx3(-L / 2, -plat, P / 2, L, plat, P);
  h += bx3(-L / 2 + 2, -plat - 2, P / 2 - 1.5, L - 4, 2, 2) + bx3(-L / 2 + 2, -plat - 2, -P / 2 + 3, L - 4, 2, 2);   // guide degli incavi
  const xOf = i => -L / 2 + 7 + i * pitch;
  for (let i = 0; i < n; i++) h += tileOf(d, c, i, w, th, false, 'transform:' + tr(xOf(i), -plat - th, P / 2 - 8, 'rotateY(62deg)'));
  const m = { html: h, L, P, H: plat + th, fitW: L };
  if (op >= 0) {
    const xo = Math.max(-L / 2 - 5, Math.min(L / 2 - w + 5, xOf(op)));
    m.after = [[`.ttile[data-t="${op}"]`, tr(xo, -plat - th - 4, P / 2 + 20, 'rotateY(0deg)')]];
    m.focus = { x: xo + w / 2, y: -plat - 4 - th / 2, z: P / 2 + 20, w: w * 2.2, h: th, yaw: 0, tilt: 6 };
  }
  return m;
}

/* ── Espositori da banco 19,5×29,5 / 20×20: vassoio nero con bordo, file di tozzetti in piedi su gradini ── */
function benchTray(d, c, op) {
  const { L, P, H } = parseDims(d), n = c.slots.length, cols = d.cols || 5, rows = Math.ceil(n / cols), [fw, fh] = faceOf(d, c);
  const cw = Math.min(fw, (L - 6) / cols - 1), chh = cw * fh / fw, rz = (P - 6) / rows, rim = 1.5, riser = 1.6;
  const xOf = i => -L / 2 + 3 + (i % cols) * (cw + 1), r = i => Math.floor(i / cols);
  const zOf = i => P / 2 - 3 - r(i) * rz, yOf = i => -H - (rows - 1 - r(i)) * riser;
  let h = bx3(-L / 2, -H, P / 2, L, H, P);
  h += bx3(-L / 2, -H - rim, P / 2, L, rim, 1.5) + bx3(-L / 2, -H - rim, P / 2, 1.5, rim, P) + bx3(L / 2 - 1.5, -H - rim, P / 2, 1.5, rim, P);   // bordo
  for (let k = 0; k < rows; k++) h += bx3(-L / 2 + 1.5, -H - k * riser, P / 2 - 1.5 - k * rz, L - 3, k * riser + 0.1, 1);   // gradini di appoggio
  for (let i = 0; i < n; i++) h += tileOf(d, c, i, cw, chh, true, `transform:${tr(xOf(i), yOf(i) - chh, zOf(i), 'rotateX(-12deg)')};transform-origin:0 100%`);
  const m = { html: h, L, P, H: H + chh };
  if (op >= 0) {
    m.after = [[`.ttile[data-t="${op}"]`, tr(xOf(op), yOf(op) - chh - 10, P / 2 + 10, 'rotateX(0deg)')]];
    m.focus = { x: xOf(op) + cw / 2, y: yOf(op) - 10 - chh / 2, z: P / 2 + 10, w: cw * 2, h: chh, yaw: 0, tilt: 8 };
  }
  return m;
}

MODELS.book = (d, c, op) => (d.id === 'PMH' || d.id === 'PGM' ? bookStack : bookWings)(d, c, op);
MODELS.wall = wallBoard;
MODELS.drawers = (d, c, op, o) => (d.id === 'PMV' ? cassettiera60 : drawerCabinet)(d, c, op, o);
/* ── Carrellati 60×120 / 60×60 (OYQ) e 100×100 (PEX), come nella foto del catalogo: pannello nero alto dietro,
   piastrelle in piedi una accanto all'altra (di taglio verso chi guarda,
   la faccia verso sinistra). Ogni piastrella sta nel suo carrellino con una rotellina davanti: staccata da terra 1,5 cm.
   Aperto: il carrellino scorre in avanti (senza girare) e la piastrella si vede intera di lato. */
function cartHolders(d, c, op) {
  const { L, P: P0, H: H0 } = parseDims(d), n = c.slots.length;
  const sizes = (d.accept.sizes || [d.face.join('x')]).map(parseSize).map(sorted2);
  const P = Math.max(P0, sizes[0][0] + 2), lift = 1.5, guard = 3, prof = 1.2, back = 3;
  const pitch = (L - guard - 4) / n, xOf = i => -L / 2 + guard + 1 + pitch * (i + 0.5), z0 = P / 2 - 1;
  let h = bx3(-L / 2, -H0, -P / 2 + back, L, H0, back);                                 // pannello alto dietro
  h += bx3(-L / 2, -1, P / 2, L, 1, 3);                                                 // traversa a terra davanti
  const pos = [];
  for (let i = 0; i < n; i++) {
    const [w, th] = sizeOfSlot(c, i, sizes[0]), x = xOf(i);
    pos[i] = { w, th };
    h += bx3(x - 1.2, -0.6, z0, 2.4, 0.6, P - back - 1);                               // binario a terra
    h += `<div class="bx drawer3d" data-dr="${i}" style="transform:translate3d(0,0,0);transform-style:preserve-3d">`;
    h += bx3(x - 1, -lift - 1, z0, 2, 1, w);                                            // telaio sotto la piastrella
    h += bx3(x - 1.4, -lift - 0.4, z0 - 0.5, 2.8, lift + 0.4, 3);                       // rotellina davanti
    h += bx3(x - prof / 2 - 0.6, -lift - th, z0 + prof, prof + 1.2, th, prof);          // profilo nero sul bordo davanti
    h += tileOf(d, c, i, w, th, false, `transform:${tr(x, -lift - th, z0 - w, 'rotateY(-90deg)')}`);
    h += `</div>`;
  }
  const m = { html: h, L, P, H: H0 };
  if (op >= 0 && pos[op]) {
    const { w, th } = pos[op], pull = w + 4;
    m.after = [[`.drawer3d[data-dr="${op}"]`, `translate3d(0,0,${pull}px)`]];
    m.focus = { x: xOf(op), y: -lift - th / 2, z: z0 - w / 2 + pull, w, h: th, yaw: 72, tilt: 6 };   // dal lato delle facce (non dal retro)
  }
  return m;
}

/* ── Megastone 45° DX / SX: 10 lastre 120×278 parallele, a 45° rispetto al fronte, una dietro l'altra e spostate
   di lato (come un mazzo di carte aperto), su una base nera a parallelogramma. Aperto sul posto N: la lastra N scorre
   in avanti lungo la sua diagonale (con una ruota sotto la punta) e si vede tutta.
   DX: le lastre guardano a sinistra e escono verso destra; SX speculare. L'ingombro della scheda (L323 × P175)
   comprende la lastra tirata fuori: la pila sta dietro, sul lato opposto all'uscita. */
function megaSlide(d, c, op) {
  const { L, P, H: H0 } = parseDims(d), [fw, fh] = d.face, n = c.slots.length, R = Math.SQRT1_2;
  const dx = d.side !== 'SX', s = dx ? 1 : -1, fp = fw * R, m = 8, e = 3, pt = 3;
  const yb = Math.max(6, H0 - fh);                                    // piede delle lastre (H289 − 278)
  const p = Math.max(6, (L - P) / Math.max(1, n - 1)), q = p * R;     // passo lungo il fronte; q = lo stesso lungo e attraverso la lastra
  const OUT = Math.max(fw - q + 4, (P - m - fp) / R);                 // corsa: la lastra esce tutta dalla pila
  // le lastre stanno in un riquadro girato di 45°: x lungo la lastra (verso l'uscita), z verso chi le guarda
  const O = { x: -s * (L / 2 - m), z: -P / 2 + m };
  const xOf = i => dx ? i * q : -i * q - fw, zOf = i => -i * q;
  const slabT = (i, out) => tr(xOf(i) + (out ? s * OUT : 0), -yb - fh, zOf(i));
  const glob = (lx, lz) => ({ x: O.x + lx * R - lz * s * R, z: O.z + lx * s * R + lz * R });
  const clips = x => [0.26, 0.5, 0.74].map(f => `<div class="bx" style="width:1.4px;height:3.2px;background:#1a1a1c;transform:translate3d(${rn(x - 0.7)}px,${rn(fh * f - 1.6)}px,0.6px)"></div>`).join('');
  let slabs = '';
  for (let i = 0; i < n; i++) {
    const face = rface(d, c, i, fw, fh, true);
    if (LITE3D && !face) continue;                                  // posto vuoto in sala mostra: niente lastra
    slabs += tileDiv(fw, fh, 'transform:' + slabT(i, false), face + tileBody(d, c, i, fw, fh, true, 1) + clips(0) + clips(fw) +
      `<div class="bx" style="width:${fw}px;height:${yb - pt}px;background:#1d1d20;transform:translate3d(0,${fh}px,0)"></div>` +   // carrello
      bx3(dx ? fw - 7 : 2, fh + yb - 7, 2.5, 5, 7, 5), i);                                                                        // ruota sotto la punta
  }
  // base: parallelogramma basso sotto la pila (lati lungo il fronte e lungo le lastre)
  const Wp = (n - 1) * p + 2 * e * Math.SQRT2, Hp = fp + 2 * e, zb = O.z - e, xa = -L / 2 + m - e - e * Math.SQRT2;
  const x0 = dx ? xa : -(xa + Wp), xf = dx ? xa + Hp : -(xa + Wp + Hp), col = 'background:#1d1d20;';
  const plane = (w, h, tf) => `<div class="bx" style="width:${rn(w)}px;height:${rn(h)}px;${col}transform:${tf}"></div>`;
  let h = plane(Wp, Hp, `${tr(x0, -pt, zb)} rotateX(90deg) skewX(${s * 45}deg)`);
  h += plane(Wp, pt, tr(x0, -pt, zb)) + plane(Wp, pt, tr(xf, -pt, zb + Hp));
  (dx ? [xa, xa + Wp] : [-(xa + Wp), -xa]).forEach(x => { h += plane(Hp * Math.SQRT2, pt, tr(x, -pt, zb, `rotateY(${dx ? -45 : -135}deg)`)); });
  h += `<div class="bx" style="transform:${tr(O.x, 0, O.z, `rotateY(${-s * 45}deg)`)};transform-style:preserve-3d">${slabs}</div>`;
  const mm = { html: h, L, P, H: yb + fh, fitW: L };
  // scheda PDF: come nella foto del catalogo, l'ultima lastra piena tirata fuori
  const last = c.slots.map((k, i) => k && SAMPLE[k] ? i : -1).filter(i => i >= 0).pop();
  if (last != null) mm.pose = [[`.ttile[data-t="${last}"]`, slabT(last, true)]];
  if (op >= 0) {
    const g = glob(xOf(op) + s * OUT + fw / 2, zOf(op));
    mm.after = [[`.ttile[data-t="${op}"]`, slabT(op, true)]];
    mm.focus = { x: g.x, y: -(yb + fh / 2), z: g.z, w: fw, h: fh, yaw: 28 * s, flatYaw: 45 * s, tilt: 6 };
  }
  return mm;
}
MODELS.slide45 = megaSlide;

/* ── Box in posa: parete di fondo con la mattonella posata e, se le scegli, pavimento e pareti laterali ──
   Posti: 0 parete di fondo, 1 pavimento, 2 parete sinistra, 3 parete destra (posto vuoto = quella superficie non c'è;
   nel configuratore resta tratteggiata per sceglierla). Pezzi in griglia con la fuga, tagliati ai bordi, posati da terra
   e dall'angolo. La grafica di ogni pezzo è girata o specchiata in modo diverso dai vicini: la posa non sembra fatta
   di pezzi tutti uguali (c.box.seed cambia la disposizione). Misure in c.box: L, P, H (altezza della posa); P2 / P3 =
   larghezza della sola parete sinistra / destra (dal fondo verso il davanti; se manca è P, come il pavimento).
   Composizione di una parete (c.box.zones[i]): fasce affiancate da sinistra a destra, come le vede chi è nel box, ognuna
   col suo posto (c.slots[s], dal 4 in poi; la stessa fascia ai due lati = lo stesso posto). La fascia del posto della parete
   prende la larghezza che resta, le altre la loro (w; se manca, un pezzo della loro mattonella). Con le fasce segnate f
   è il contrario: quando cambia la larghezza della parete cambiano loro (in parti uguali) e il centro resta com'è. */
const BOX_T = 10, BOX_BAND = 20, BOX_GAP = 0.3;    // spessore delle pareti, fascia bianca sopra la posa, fuga (cm)
const BOX_WHITE = { front: '#f3f2ee', top: '#e8e6e1', side: '#e2e0da' };
/* colore dei muri del box (c.box.wc): bianchi (di serie) o grigio antracite, come le sale con i box scuri */
const BOX_WALLS = { scu: ['Antracite', { front: '#4b4847', top: '#434040', side: '#3d3a3a' }] };
const boxWallCol = c => { const k = c && c.box && c.box.wc; return BOX_WALLS[k] ? BOX_WALLS[k][1] : BOX_WHITE; };
const BOX_VAR = ['', 'rotate(180deg)', 'scaleX(-1)', 'scaleY(-1)'];
const BOX_VAR_SQ = BOX_VAR.concat(['rotate(90deg)', 'rotate(270deg)', 'rotate(90deg) scaleX(-1)', 'rotate(90deg) scaleY(-1)']);
// le stesse trasformazioni come matrici 2×2 [a, b, c, d] (x' = a x + b y, y' = c x + d y; y verso il basso come nel CSS)
const BOX_M = { '': [1, 0, 0, 1], 'rotate(180deg)': [-1, 0, 0, -1], 'scaleX(-1)': [-1, 0, 0, 1], 'scaleY(-1)': [1, 0, 0, -1], 'rotate(90deg)': [0, -1, 1, 0],
  'rotate(270deg)': [0, 1, -1, 0], 'rotate(90deg) scaleX(-1)': [0, -1, -1, 0], 'rotate(90deg) scaleY(-1)': [0, 1, 1, 0] };
const mmul = (A, B) => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]];
/* posa di un posto: o = 'v' (lato lungo in verticale) / 'h'; off = sfalsamento tra le file (0, 1/2, 1/3);
   tw × th = il pezzo come sta sulla superficie (larghezza × altezza; sul pavimento: lungo la larghezza × verso il fronte);
   cont = posa continua (mosaici in foglio, s.cont): niente fughe né sfalsamento, il foglio dritto come nella foto */
function boxLay(c, i) {
  const s = SAMPLE[c.slots[i]], l = ((c.box || {}).lay || {})[i] || {}, cont = !!(s && s.cont), wh = cont && dimOf(photoKey(s));
  const [a, z] = s && parseSize(s.z) ? sorted2(parseSize(s.z)) : [60, 60];
  const o = l.o || (wh ? (wh[1] > wh[0] ? 'v' : 'h') : i >= 4 || (i !== 1 && z >= 200) ? 'v' : 'h');   // fasce: lato lungo in verticale
  const off = cont ? 0 : l.off != null ? l.off : i === 1 && z / a >= 4 ? 1 / 3 : 0;   // listoni a pavimento: sfalsati di un terzo
  return { o, off, cont, tw: o === 'v' ? a : z, th: o === 'v' ? z : a, sq: Math.abs(a - z) < 0.5, st: i !== 1 && l.st || 0,
    ls: l.ls != null ? l.ls : 'lrt', lc: l.lc === 'c' ? 'c' : 'w',   // LED: lati accesi (l sinistra, t sopra, r destra), luce calda / fredda
    // avanzo (il pezzo tagliato) scelto: cx 'l' a sinistra, 'r' a destra, 'c' ai due lati (un pezzo intero al centro);
    // cy sulle pareti 't' sopra / 'b' sotto, sul pavimento 'f' davanti / 'b' dietro (contro la parete di fondo)
    cx: l.cx || (l.mid ? 'c' : ''), cy: l.cy || '', mid: (l.cx || (l.mid ? 'c' : '')) === 'c' };
}
/* misure del box: finché non le cambi seguono la mattonella della parete (pezzi interi: 120×278 → 240 × 278) */
function boxOf(c) {
  const b = (c && c.box) || {}, P = b.P || 150, side = { P2: b.P2 || P, P3: b.P3 || P };
  if (b.fit === false) return Object.assign({ L: b.L, P, H: b.H, LW: Math.max(b.L, b.LW || 0), seed: b.seed || 1, fit: false }, side);
  let L = 240, H = 278;
  const z = boxZones(c, 0), fix = z ? z.reduce((t, p) => t + (p.s ? boxBandW(c, p) : 0), 0) : 0;   // fasce della parete di fondo: si aggiungono pezzi interi in mezzo
  if (c && SAMPLE[c.slots[0]]) { const { tw, th } = boxLay(c, 0); L = fix + tw * Math.max(1, Math.round((240 - fix) / tw)); H = th > 280 ? th : th * Math.max(1, Math.floor(280 / th)); }
  else if (fix) L = fix + Math.max(60, 240 - fix);
  if (z && z.some(p => p.f)) L = z.reduce((t, p) => t + boxBandW(c, p), 0);   // si allargano le fasce: il centro com'è, le fasce di un pezzo
  return Object.assign({ L: +L.toFixed(1), P, H: +H.toFixed(1), LW: Math.max(+L.toFixed(1), b.LW || 0), seed: b.seed || 1, fit: true }, side);   // 33,2 × 7 = 232,4 (non 232,40000000000003)
}
/* il muro di fondo può essere più largo della posa (b.LW, es. 260 con la posa di 240): la posa resta al centro e il muro sporge
   dai lati senza parete laterale (con una parete laterale sola, sporge tutto dall'altro lato). [x0, x1] = da dove a dove va il muro */
function boxWallX(c, b) {
  b = b || boxOf(c); const t = BOX_T, wl = boxHas(c, 2), wr = boxHas(c, 3), e = Math.max(0, (b.LW || 0) - b.L);
  return [wl ? -t : -(wr ? e : e / 2), b.L + (wr ? t : wl ? e : e / 2)];
}
/* fasce della parete i (null = tutta un materiale); il pavimento non ne ha */
function boxZones(c, i) {
  const z = i !== 1 && c && c.box && c.box.zones && c.box.zones[i];
  return Array.isArray(z) && z.length > 1 && z.some(p => p.s === i) ? z : null;
}
/* parete di un posto (le fasce stanno nella loro parete); -1 = posto di una fascia tolta */
function boxWallOf(c, s) {
  if (s < 4) return s;
  const zs = (c && c.box && c.box.zones) || {};
  for (const i of [0, 2, 3]) if (boxZones(c, i) && zs[i].some(p => p.s === s)) return i;
  return -1;
}
/* larghezza di una fascia: la sua, o un pezzo della sua mattonella (60×120 in verticale = 60) */
const boxBandW = (c, p) => p.w || (SAMPLE[c.slots[p.s]] ? boxLay(c, p.s).tw : 60);
/* le fasce di una superficie larga W, in ordine: { s posto, x da dove parte, w larghezza, n quale fascia } */
function boxBands(c, i, W) {
  const z = boxZones(c, i); if (!z) return [{ s: i, x: 0, w: W, n: 0 }];
  const fl = boxFlexSides(z) ? p => !!p.f : p => p.s === i, nf = z.filter(fl).length;   // chi prende la larghezza che resta
  const ws = z.map(p => fl(p) ? 0 : boxBandW(c, p)), fix = ws.reduce((a, b) => a + b, 0), k = fix > W ? W / fix : 1;
  let x = 0;
  return z.map((p, n) => { const w = fl(p) ? (W - fix * k) / nf : ws[n] * k, o = { s: p.s, x, w, n }; x += w; return o; }).filter(o => o.w > 0.5);
}
/* le fasce seguono la larghezza della parete (e non il centro) */
const boxFlexSides = z => !!z && z.some(p => p.f);
/* la superficie i ha del materiale (anche solo in una fascia) */
const boxHas = (c, i) => !!SAMPLE[c.slots[i]] || (boxZones(c, i) || []).some(p => SAMPLE[c.slots[p.s]]);
/* com'è composta la parete: '' tutta un materiale, 'lati' fasce ai due lati, 'sx' / 'dx' una fascia sola */
function boxCompMode(c, i) {
  const z = boxZones(c, i); if (!z) return '';
  const m = z.findIndex(p => p.s === i);
  return m > 0 && m < z.length - 1 ? 'lati' : m > 0 ? 'sx' : 'dx';
}
/* nome del posto di una fascia: "Parete di fondo · fasce ai lati" */
function boxBandName(c, s) {
  const i = c ? boxWallOf(c, s) : -1; if (i < 0) return 'Fascia';
  const z = boxZones(c, i), m = z.findIndex(p => p.s === i), at = z.map((p, n) => p.s === s ? n : -1).filter(n => n >= 0);
  return `${DISP.BOX.slotNames[i]} · ${at.some(n => n < m) && at.some(n => n > m) ? 'fasce ai lati' : at[0] < m ? 'fascia sinistra' : 'fascia destra'}`;
}
/* profondità di tutto il box: il pavimento o la parete laterale più lunga (nel configuratore anche quella ancora vuota) */
const boxDeep = (c, b) => Math.max(b.P, boxHas(c, 2) || !LITE3D ? b.P2 : 0, boxHas(c, 3) || !LITE3D ? b.P3 : 0);
/* larghezza × altezza di ogni superficie */
const boxSurf = (c, i) => { const { L, P, H, P2, P3 } = boxOf(c); return [[L, H], [L, P], [P2, H], [P3, H]][i]; };
/* quanto materiale va nel posto s: metri quadri e pezzi (contati anche quelli tagliati), sommando le sue fasce */
function boxQty(c, s) {
  const i = boxWallOf(c, s); if (i < 0) return null;
  const [W, H] = boxSurf(c, i), l = boxLay(c, s), ps = boxBands(c, i, W).filter(p => p.s === s);   // nessuna: coperta tutta dalle fasce
  return ps.length ? ps.reduce((q, p) => ({ m2: q.m2 + p.w * H / 10000, n: q.n + boxPieces(p.w, H, l.tw, l.th, l.off, false, false, l.mid).length }), { m2: 0, n: 0 }) : null;
}
/* pezzi della posa su una superficie W×H: file da sotto (bottom) o da sopra, colonne da destra (right) o da sinistra,
   oppure (mid) con un pezzo intero al centro e i tagli uguali ai due lati (midY: lo stesso in altezza);
   ox, oy = dove comincia la parte che si vede di un pezzo tagliato (per la posa continua) */
function boxPieces(W, H, tw, th, off, bottom, right, mid, midY) {
  const out = [], b0 = mid ? ((W - tw) / 2) % tw : 0, x0 = b0 > 0.01 ? b0 - tw : b0;
  const c0 = midY ? ((H - th) / 2) % th : 0, y00 = c0 > 0.01 ? c0 - th : c0, rows = Math.ceil((H - y00) / th - 1e-6);
  for (let r = 0; r < rows; r++) {
    const y0 = midY ? y00 + r * th : bottom ? H - (r + 1) * th : r * th, y1 = y0 + th, sh = off ? ((r * off) % 1) * tw : 0;
    for (let k = 0, x = x0 - sh; x < W - 0.01; k++, x += tw) {
      let a = Math.max(0, x), b = Math.min(W, x + tw);
      const c0 = Math.max(0, y0), c1 = Math.min(H, y1);
      if (b - a < 0.3 || c1 - c0 < 0.3) continue;
      const ox = right ? x + tw - b : a - x;
      if (right) [a, b] = [W - b, W - a];
      out.push({ r, k, x: a, y: c0, w: b - a, h: c1 - c0, ox, oy: c0 - y0, full: b - a > tw - 0.05 && c1 - c0 > th - 0.05 });
    }
  }
  return out;
}
/* una superficie posata: contenitore (colore della fuga) con i pezzi; tf = dove sta nel box; salt = quale fascia della parete
   (le due fasce ai lati, dello stesso posto, con le grafiche girate in modo diverso) */
/* la posa del posto i: mattonella, posa, fuga, scelta delle grafiche (hash) e da dove si parte (B file da sotto,
   R colonne da destra); null se il posto è vuoto. La usano il box in 3D e la costruzione del box (cantiere.js) */
function boxSurfacePosa(c, i, bottom, right, salt) {
  const s = SAMPLE[c.slots[i]]; if (!s) return null;
  const lay = boxLay(c, i), grout = posaGrout(s, lay.cont);
  const seed = boxOf(c).seed, hash = (a, b) => { let x = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(seed * 7 + i + 1 + (salt || 0) * 131, 83492791); x = Math.imul(x ^ (x >>> 13), 1274126177); return (x ^ (x >>> 16)) >>> 0; };
  // dove va l'avanzo, se l'hai scelto (altrimenti come dice chi disegna la superficie: dall'angolo o dal bordo della fascia)
  const R = lay.cx === 'l' ? true : lay.cx === 'r' ? false : right, B = !lay.cy ? bottom : i === 1 ? lay.cy === 'b' : lay.cy !== 'b';
  return { s, lay, grout, hash, R, B };
}
function boxSurfaceHTML(c, i, W, H, tf, bottom, right, sel, salt) {
  const s = SAMPLE[c.slots[i]], { L } = boxOf(c);
  const box = (cls, inner, st) => `<div class="bx${cls}" data-slot="${i}" style="width:${rn(W)}px;height:${rn(H)}px;transform:${tf};transform-style:preserve-3d;${st || ''}">${inner}</div>`;
  const ring = sel ? `<div class="bx" style="width:${rn(W)}px;height:${rn(H)}px;box-shadow:inset 0 0 0 ${Math.max(1.2, L / 200)}px rgba(200,16,46,.9);transform:translateZ(0.5px)"></div>` : '';
  if (!s) return LITE3D ? '' : box(' empty boxghost', `<span>${i >= 4 ? 'Fascia' : esc(slotName(DISP.BOX || {}, i, 4))}<br><small>scegli la mattonella</small></span>${ring}`);
  const { lay, grout, hash, R, B } = boxSurfacePosa(c, i, bottom, right, salt);
  const ps = posaPiecesHTML(s, W, H, lay, B, R, hash, LITE3D ? ROOM_RES : FACE_RES, grout);
  if (ps == null) return box('', '', `background-color:${grout};${faceBg(s, W, H, true)}`);   // formati piccolissimi: posa ripetuta, senza variare i pezzi
  return box('', ps + ring, `background-color:${grout}`);
}
/* colore della fuga: quello della piastrella, più scuro (posa continua: lo stesso, il disegno prosegue) */
function posaGrout(s, cont) { const t = backTint(s); return t ? `rgb(${cont ? t : t.split(',').map(v => Math.round(v * 0.72)).join(',')})` : '#a9a49b'; }
/* i pezzi di una posa su una superficie W×H (box in posa e pannelli posati): lay = { tw, th, off, cont, mid, sq, col };
   B / R = file da sotto / colonne da destra; hash(r, k) sceglie la grafica di ogni pezzo; r = risoluzione delle foto.
   col: sfalsate le colonne in altezza invece delle file di lato (pezzi in verticale: si sfalsa lungo il lato lungo).
   null se i pezzi sono più di max (formati piccolissimi).
   posaPieceList: i pezzi con la grafica di ognuno (p.v, una di BOX_VAR) e se la foto va girata di 90° (turn); posaPiecesHTML li disegna */
/* minimali (minimali.js): le grafiche vere del prodotto, più facce diverse per lo stesso formato e colore. Coi minimali ogni
   pezzo della posa prende una faccia (mai la stessa del pezzo accanto e di quello sotto) girata solo come la gira il posatore:
   dritta o capovolta (i quadrati anche di 90°), mai specchiata. { f: foto, wh: [l, h] in pixel } o null */
function minimaliOf(s) {
  const M = window.MINIMALI; if (!M || !s || s.toz) return null;
  const k = [s.key, s.base, s.pkey].find(x => x && M[x]); if (k) return M[k];
  const C = window.MINIMALI_COD || {}, c = (s.k || []).find(x => C[String(x).toUpperCase()]);   // per codice: anche le Novità
  return c ? C[String(c).toUpperCase()] : null;
}
const MIN_VAR = ['', 'rotate(180deg)'], MIN_VAR_SQ = ['', 'rotate(90deg)', 'rotate(180deg)', 'rotate(270deg)'];
function posaPieceList(s, W, H, lay, B, R, hash, max = 600) {
  const mins = !lay.cont && minimaliOf(s);
  if (mins) return posaMinList(s, W, H, lay, B, R, hash, max, mins);
  const { tw, th, cont } = lay, k = photoKey(s), url = hasPhoto(s) ? imgFor(k) : null, col = lay.col && lay.off && !cont;
  // posa continua: la foto si gira solo se il foglio è posato di traverso rispetto alla foto, anche se è quasi quadrata
  const wh = cont && url && dimOf(k), turn = wh ? Math.abs(wh[0] - wh[1]) > 1 && (wh[1] > wh[0]) !== (th > tw) : !!url && photoTurn(k, th > tw);
  const ps = !col ? boxPieces(W, H, tw, th, lay.off, B, R, lay.mid)
    : boxPieces(H, W, th, tw, lay.off, false, B, false, lay.mid).map(p => ({ r: p.r, k: p.k, x: p.y, y: p.x, w: p.h, h: p.w, ox: p.oy, oy: p.ox, full: p.full }));   // colonne: la posa girata e poi rimessa dritta
  if (ps.length > max) return null;
  const [MX, MY] = col ? ['scaleY(-1)', 'scaleX(-1)'] : ['scaleX(-1)', 'scaleY(-1)'];   // colonne: il pezzo prima nella colonna sta sopra, non a fianco
  // ogni pezzo: mai uguale al pezzo accanto e a quello della fila prima, e mai il loro specchio sulla fuga in comune
  // (si vedrebbe la "V" delle venature che si specchiano); conta come appare davvero (anche la foto girata di 90°)
  const got = new Map(), TM = BOX_M[turn ? 'rotate(90deg)' : ''];
  ps.forEach(p => {
    const vars = p.full && lay.sq ? BOX_VAR_SQ : BOX_VAR, lf = got.get(p.r + '|' + (p.k - 1)), dn = got.get((p.r - 1) + '|' + p.k), bad = new Set();
    if (lf) bad.add(lf.join()).add(mmul(BOX_M[MX], lf).join());
    if (dn) bad.add(dn.join()).add(mmul(BOX_M[MY], dn).join());
    let v = cont ? 0 : hash(p.r, p.k) % vars.length;   // continua: tutti i fogli uguali, il disegno prosegue
    for (let n = 0; !cont && n < vars.length && bad.has(mmul(TM, BOX_M[vars[v]]).join()); n++) v = (v + 1) % vars.length;
    got.set(p.r + '|' + p.k, mmul(TM, BOX_M[vars[v]]));
    p.v = vars[v];
  });
  return { ps, turn, url, k };
}
/* la posa coi minimali: stessi pezzi, ma ogni pezzo ha la sua faccia (p.u) */
function posaMinList(s, W, H, lay, B, R, hash, max, mins) {
  const { tw, th } = lay, col = lay.col && lay.off, wh = mins.wh, turn = !!wh && Math.abs(wh[0] - wh[1]) > 1 && (wh[1] > wh[0]) !== (th > tw);
  const ps = !col ? boxPieces(W, H, tw, th, lay.off, B, R, lay.mid)
    : boxPieces(H, W, th, tw, lay.off, false, B, false, lay.mid).map(p => ({ r: p.r, k: p.k, x: p.y, y: p.x, w: p.h, h: p.w, ox: p.oy, oy: p.ox, full: p.full }));
  if (ps.length > max) return null;
  const n = mins.f.length, got = new Map();
  ps.forEach(p => {
    const lf = got.get(p.r + '|' + (p.k - 1)), dn = got.get((p.r - 1) + '|' + p.k), h = hash(p.r, p.k);
    let f = h % n;
    for (let t = 0; t < n && ((lf != null && f === lf) || (n > 2 && dn != null && f === dn)); t++) f = (f + 1) % n;
    got.set(p.r + '|' + p.k, f);
    const vars = p.full && lay.sq ? MIN_VAR_SQ : MIN_VAR;
    p.u = mins.f[f]; p.v = vars[(h >>> 8) % vars.length];
  });
  return { ps, turn, url: mins.f[0], k: null, min: true };
}
function posaPiecesHTML(s, W, H, lay, B, R, hash, r, grout, max = 600) {
  const list = posaPieceList(s, W, H, lay, B, R, hash, max); if (!list) return null;
  const { tw, th, cont } = lay, { turn, url } = list, g = cont ? 0 : BOX_GAP / 2, out = [];
  list.ps.forEach(p => {
    const w = p.w - 2 * g, h = p.h - 2 * g, fx = p.w / tw, fy = p.h / th;
    const [ew, eh, sx, sy] = turn ? [h, w, fy, fx] : [w, h, fx, fy];     // foto girata di 90°: il pezzo si disegna coricato e si gira
    const pos = !cont ? '0 0' : turn ? `${rn(-p.oy * r)}px ${rn(-(tw - p.ox - w) * r)}px` : `${rn(-p.ox * r)}px ${rn(-p.oy * r)}px`;   // pezzo tagliato: la sua parte di foglio
    const bg = url ? `background-image:url(${p.u || url});background-size:${rn(100 / sx)}% ${rn(100 / sy)}%;background-position:${pos};background-repeat:no-repeat;background-color:${grout}`
      : `background:${rgb(placeholderRGB(s), (hash(p.k, p.r) % 15) - 7)}`;
    out.push(`<div class="bx" style="width:${rn(ew * r)}px;height:${rn(eh * r)}px;${bg};transform:translate3d(${rn(p.x + g)}px,${rn(p.y + g)}px,0.1px) scale(${(1 / r).toFixed(5)}) translate(${rn(w * r / 2)}px,${rn(h * r / 2)}px)${turn ? ' rotate(90deg)' : ''} ${p.v} translate(${rn(-ew * r / 2)}px,${rn(-eh * r / 2)}px)"></div>`);
  });
  return out.join('');
}
/* ── Pannelli posati (Fly, Megaesp Fly, Flipper, cassettiera 120×240: espositori con d.accept.fit) ──
   la piastrella sul pannello pezzo per pezzo come nel box, con la posa scelta per il posto: c.posa[i] = { o: 'v' / 'h', off: 0 / ½ / ⅓ }.
   Di serie: lato lungo come il pannello, dritta; pezzi interi da sotto e tagli uguali ai due lati. null = niente da posare (un pezzo solo) */
function panelLay(d, c, i, W, H) {
  const s = c && SAMPLE[c.slots[i]], sz = s && !s.pan && d && d.accept && d.accept.fit && parseSize(s.toz ? '19.5x29.5' : s.z);
  if (!sz) return null;
  if (!W) [W, H] = d.face;
  const [a, z] = sorted2(sz), l = (c.posa || {})[i] || {}, sq = Math.abs(a - z) < 0.5;
  const o = sq ? 'v' : l.o || (H >= W ? 'v' : 'h'), tw = o === 'v' ? a : z, th = o === 'v' ? z : a;
  if (tw >= W - 0.5 && th >= H - 0.5) return null;
  return { o, off: s.cont ? 0 : +l.off || 0, cont: !!s.cont, tw, th, sq, mid: true, col: o === 'v' };   // in verticale si sfalsa in altezza
}
/* il pannello posato (W×H cm, r = risoluzione delle foto); '' = la faccia di sempre (photoLayer) */
function panelPosaHTML(d, c, i, W, H, r) {
  const lay = panelLay(d, c, i, W, H); if (!lay) return '';
  const s = SAMPLE[c.slots[i]], grout = posaGrout(s, lay.cont), seed = hashN(c.id) + i * 131;
  const hash = (a, b) => { let x = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(seed, 83492791); x = Math.imul(x ^ (x >>> 13), 1274126177); return (x ^ (x >>> 16)) >>> 0; };
  const ps = posaPiecesHTML(s, W, H, lay, true, false, hash, r, grout, 300);
  return ps == null ? '' : `<div class="bx" style="width:${rn(W)}px;height:${rn(H)}px;background-color:${grout};transform-style:preserve-3d">${ps}</div>`;
}
/* scelta della posa: negli Espositori (where 'edit', sotto "Posto selezionato") e in Sistema i campioni ('board', con la finitura) */
document.head.insertAdjacentHTML('beforeend', `<style>
.posa-ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; }
.posa-ctl .l { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: var(--mid); }
.posa-ctl .em { color: var(--mid); font-style: italic; }
.posa-ctl .seg { display: inline-flex; background: var(--bg2); border-radius: 8px; padding: 2px; }
.posa-ctl .seg button, .posa-ctl .pall { border: none; background: transparent; padding: 5px 10px; border-radius: 6px; font: 650 12px var(--font-body); cursor: pointer; color: var(--dark); white-space: nowrap; }
.posa-ctl .seg button.on { background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.14); color: var(--red); }
.posa-ctl .pall { border: 1px solid var(--border); background: #fff; }
.pickhead .posa-ctl { margin: 8px 0 2px; }
.posa-prev { margin: 4px auto 0; border-radius: 4px; overflow: hidden; position: relative; box-shadow: 0 2px 10px rgba(0,0,0,.18); }
</style>`);
const POSA_OFF = [[0, 'Dritta', 'Fughe allineate'], [0.5, 'Sfalsata ½', 'Ogni fila spostata di mezzo pezzo, lungo il lato lungo'], [1 / 3, 'Sfalsata ⅓', 'Ogni fila spostata di un terzo di pezzo, lungo il lato lungo']];
const posaOffName = off => (POSA_OFF.find(([v]) => Math.abs(v - off) < 0.01) || POSA_OFF[0])[1];
function posaControlsHTML(c, i, where) {
  const d = DISP[c.disp], l = panelLay(d, c, i); if (!l) return '';
  const seg = items => `<span class="seg">${items.map(([txt, on, k, v, tip]) => `<button class="${on ? 'on' : ''}" title="${esc(tip)}" onclick="setPosa('${c.id}',${i},'${k}',${v},'${where}')">${txt}</button>`).join('')}</span>`;
  const others = c.slots.some((k, j) => j !== i && panelLay(d, c, j));
  return `<div class="posa-ctl"><span class="l">Posa</span>`
    + (l.sq ? '' : seg([['Verticale', l.o === 'v', 'o', "'v'", 'Lato lungo in verticale'], ['Orizzontale', l.o === 'h', 'o', "'h'", 'Lato lungo in orizzontale']]))
    + (l.cont ? '<span class="em">posa continua, senza fughe</span>' : seg(POSA_OFF.map(([v, t, tip]) => [t, Math.abs(l.off - v) < 0.01, 'off', v, tip])))
    + (others ? `<button class="pall" onclick="setPosaAll('${c.id}',${i},'${where}')" title="La stessa posa su tutti i pannelli di questo espositore">Uguale su tutti</button>` : '') + '</div>';
}
/* anteprima del pannello posato (alta h px) */
function posaPreviewHTML(c, i, h) {
  const d = DISP[c.disp], [W, H] = d.face, k = h / H, html = panelPosaHTML(d, c, i, W, H, 2);
  return html ? `<div class="posa-prev" style="width:${rn(W * k)}px;height:${rn(h)}px"><div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(${k.toFixed(4)});transform-origin:0 0">${html}</div></div>` : '';
}
function setPosa(cid, i, k, v, where) {
  const c = comps[cid]; if (!c) return;
  c.posa = Object.assign({}, c.posa, { [i]: Object.assign({}, (c.posa || {})[i], { [k]: v }) });   // sempre un oggetto nuovo: le copie della composizione non cambiano
  c.upd = Date.now(); saveComps(); posaRefresh(c, i, where);
}
function setPosaAll(cid, i, where) {
  const c = comps[cid], d = c && DISP[c.disp], l = c && panelLay(d, c, i); if (!l) return;
  const q = l.sq ? { off: l.off } : { o: l.o, off: l.off }, now = c.posa || {}, out = {};
  c.slots.forEach((k, j) => { if (panelLay(d, c, j)) out[j] = Object.assign({}, now[j], q); });
  c.posa = out; c.upd = Date.now(); saveComps(); posaRefresh(c, i, where);
  toast(`Stessa posa su tutti i pannelli: ${l.sq ? '' : l.o === 'v' ? 'verticale, ' : 'orizzontale, '}${posaOffName(l.off).toLowerCase()}`);
}
function posaRefresh(c, i, where) {
  if (where === 'board') { if (typeof csFinPick === 'function') csFinPick(c.id, i); if (typeof renderSampleBoard === 'function') renderSampleBoard(); }
  else { renderStage(); renderPicker(false); }
}
/* una parete con la sua composizione: ogni fascia è una superficie posata a sé, spostata lungo la parete;
   le fasce del bordo si posano dal loro bordo (il pezzo tagliato, se c'è, va verso il centro).
   Posto staccato dal muro (lay.st: 1 staccato, 2 con i LED dietro): la lastra sta BOX_OFF cm davanti al muro, se ne vede
   lo spessore sui lati e in alto; coi LED il muro dietro si illumina attorno (in alto e ai lati, sotto c'è il pavimento) */
const BOX_OFF = 5, BOX_SLAB = 1.2, BOX_LED = 20;
const boxBandRight = (p, W, right) => p.w > W - 0.5 ? right : !p.x ? false : p.x + p.w > W - 0.5 ? true : right;   // posata da destra?
/* dove va l'avanzo se non l'hai scelto: 'r' a destra, 'l' a sinistra ('' = le due fasce ai lati, ognuna verso il centro) */
function boxCutDef(c, s) {
  const i = boxWallOf(c, s); if (i < 0) return '';
  if (i === 1) return 'r';
  const W = boxSurf(c, i)[0], rs = boxBands(c, i, W).filter(p => p.s === s).map(p => boxBandRight(p, W, i === 2));
  return rs.every(v => v === rs[0]) ? (rs[0] ? 'l' : 'r') : '';
}
function boxWallHTML(c, i, W, H, tf, bottom, right, op) {
  const pre = tf === 'none' ? '' : tf + ' ', at = (x, y, z, r) => x || y || z || r ? `${pre}translate3d(${rn(x)}px,${rn(y)}px,${z}px)${r ? ' ' + r : ''}` : tf;
  return boxBands(c, i, W).map(p => {
    const s = SAMPLE[c.slots[p.s]], ly = boxLay(c, p.s), st = s && ly.st, D = st ? BOX_OFF : 0;
    let h = boxSurfaceHTML(c, p.s, p.w, H, at(p.x, 0, D), bottom, boxBandRight(p, W, right), !LITE3D && op === p.s, p.n);
    if (!D) return h;
    const t = backTint(s), ed = `background:${t ? `rgb(${t.split(',').map(v => Math.round(v * 0.82)).join(',')})` : '#b9b4ab'}`, T = BOX_SLAB;
    h += `<div class="bx" style="width:${T}px;height:${rn(H)}px;${ed};transform:${at(p.x, 0, D - T, 'rotateY(-90deg)')}"></div>`
      + `<div class="bx" style="width:${T}px;height:${rn(H)}px;${ed};transform:${at(p.x + p.w, 0, D - T, 'rotateY(-90deg)')}"></div>`
      + `<div class="bx" style="width:${rn(p.w)}px;height:${T}px;${ed};transform:${at(p.x, 0, D - T, 'rotateX(90deg)')}"></div>`;
    // la luce sul muro e sulle fasce accanto (davanti a loro, dietro la lastra), solo dai lati accesi; in sala mostra niente: è trasparente
    const G = BOX_LED * 2, on = k => ly.ls.includes(k) ? -G : 0, [o, n] = ly.lc === 'c' ? ['185,218,255,.72', '238,246,255,.95'] : ['255,212,135,.72', '255,246,220,.95'];
    if (st === 2 && /[ltr]/.test(ly.ls)) h += `<div class="bx" style="width:${rn(p.w)}px;height:${rn(H)}px;box-shadow:0 0 ${BOX_LED}px ${BOX_LED / 4}px rgba(${o}),0 0 ${BOX_LED / 4}px ${BOX_LED / 10}px rgba(${n});`
      + `clip-path:inset(${on('t')}px ${on('r')}px 0 ${on('l')}px);transform:${at(p.x, 0, 0.6)}"></div>`;
    return h;
  }).join('');
}
function boxModel(d, c, op) {
  const b = boxOf(c), { L, P, H, P2, P3 } = b, t = BOX_T, WH = H + BOX_BAND, has = i => boxHas(c, i), Pm = boxDeep(c, b);
  const wl = has(2), wr = has(3), [x0, x1] = boxWallX(c, b), cx = (x0 + x1) / 2, cz = (Pm - t) / 2, WC = boxWallCol(c);
  const X = x => x - cx, Z = z => z - cz, sel = i => !LITE3D && op === i;
  // muri bianchi del box (con la fascia sopra la posa); le pareti laterali partono dal fondo, ognuna lunga la sua misura
  let h = box3d(X(x0), -WH, Z(0), x1 - x0, WH, t, WC);
  if (wl) h += box3d(X(-t), -WH, Z(P2), t, WH, P2, WC);
  if (wr) h += box3d(X(L), -WH, Z(P3), t, WH, P3, WC);
  if (has(1)) h += box3d(X(0), -1.2, Z(P), L, 1.2, P, { front: '#cdcac3', top: '#d9d6d0', side: '#c8c5be' });   // pedana del pavimento
  // superfici posate: parete di fondo e laterali da terra e dall'angolo in fondo, pavimento dal fondo a sinistra
  h += boxWallHTML(c, 0, L, H, tr(X(0), -H, Z(0) + 0.1), true, false, op);
  h += boxSurfaceHTML(c, 1, L, P, tr(X(0), has(1) ? -1.3 : -0.3, Z(0), 'rotateX(90deg)'), false, false, sel(1));
  h += boxWallHTML(c, 2, P2, H, tr(X(0) + 0.1, -H, Z(P2), 'rotateY(90deg)'), true, true, op);
  h += boxWallHTML(c, 3, P3, H, tr(X(L) - 0.1, -H, Z(0), 'rotateY(-90deg)'), true, false, op);
  if (typeof boxFurnHTML === 'function') h += boxFurnHTML(c);   // arredo bagno (box.js)
  const m = { html: h, L: x1 - x0, P: Pm + t, H: WH, fitW: x1 - x0 };
  if (op >= 0) m.focus = [
    { x: X(L / 2), y: -H / 2, z: Z(0), w: L, h: H, yaw: 0, tilt: 6 },
    { x: X(L / 2), y: -1, z: Z(P / 2), w: L, h: P, yaw: 0, tilt: 50, flatTilt: 86 },
    { x: X(0), y: -H / 2, z: Z(P2 / 2), w: P2, h: H, yaw: -60, flatYaw: -90, tilt: 6 },
    { x: X(L), y: -H / 2, z: Z(P3 / 2), w: P3, h: H, yaw: 60, flatYaw: 90, tilt: 6 },
  ][boxWallOf(c, op)];   // fascia: la sua parete
  return m;
}
MODELS.box = boxModel;
/* configuratore del box: misure, posa del posto scelto, grafiche rimescolate */
function boxEdit(fn) { const c = comp(), cur = boxOf(c); c.box = Object.assign({}, c.box); fn(c.box, cur); touch(); renderStage(); }
function setBoxDim(k, v) { boxEdit((b, cur) => { Object.assign(b, { fit: false, L: cur.L, P: cur.P, H: cur.H }); b[k] = Math.max(20, Math.min(1500, Math.round(+v) || cur[k])); }); }
/* larghezza della sola parete laterale i (2 sinistra, 3 destra); uguale al pavimento = torna a seguirlo */
function setBoxSide(i, v) { boxEdit((b, cur) => { const k = 'P' + i, n = Math.max(20, Math.min(1500, Math.round(+v) || cur[k])); if (n === cur.P) delete b[k]; else b[k] = n; }); }
/* larghezza del muro di fondo; uguale o più stretto della posa = largo come la posa */
function setBoxWall(v) { boxEdit((b, cur) => { const n = Math.round(+v * 10) / 10; if (!(n > cur.L)) delete b.LW; else b.LW = Math.min(2000, n); }); }
function setBoxWallCol(k) { boxEdit(b => { if (BOX_WALLS[k]) b.wc = k; else delete b.wc; }); }
function fitBox() { boxEdit(b => { b.fit = true; delete b.L; delete b.H; }); toast('Misure adattate alla mattonella della parete: solo pezzi interi'); }
function setBoxLay(i, k, v) { boxEdit(b => { b.lay = Object.assign({}, b.lay); b.lay[i] = Object.assign({}, b.lay[i], { [k]: v }); }); }
function shuffleBox() { boxEdit(b => { b.seed = (b.seed || 1) + 1; }); toast('Grafiche dei pezzi girate in un altro modo'); }
/* nuove fasce della parete i (nz = null: tutta un materiale); i posti delle fasce tolte si svuotano, sel = posto da scegliere */
function boxZonesSet(i, nz, sel) {
  const c = comp(); c.box = Object.assign({}, c.box);
  const zs = c.box.zones = Object.assign({}, c.box.zones);
  if (nz) zs[i] = nz.map(p => Object.assign({}, p)); else delete zs[i];
  if (!Object.keys(zs).length) delete c.box.zones;
  const used = new Set(Object.values(zs).flat().map(p => p.s));
  for (let s = 4; s < c.slots.length; s++) if (!used.has(s) && (c.slots[s] || (c.box.lay || {})[s])) { c.slots[s] = null; c.box.lay = Object.assign({}, c.box.lay); delete c.box.lay[s]; }
  while (c.slots.length > 4 && !c.slots[c.slots.length - 1] && !used.has(c.slots.length - 1)) c.slots.pop();
  selSlot = sel != null ? sel : selSlot >= 4 && !used.has(selSlot) ? i : selSlot;
  touch(); renderToolbar(); renderStage(); renderStrip(); renderList();
  if (sel != null && !c.slots[sel]) { bxF = null; bxDrawer(true); }   // fascia nuova: si sceglie subito il materiale
  if (ui.tab === 'pick') renderPicker(false);
}
/* un posto libero per una fascia nuova */
function boxFreeSlot(c) {
  const used = new Set(Object.values((c.box && c.box.zones) || {}).flat().map(p => p.s));
  let s = 4; while (c.slots[s] || used.has(s)) s++;
  while (c.slots.length <= s) c.slots.push(null);
  return s;
}
/* composizione della parete i: '' tutta un materiale, 'lati' fasce ai due lati (lo stesso materiale), 'sx' / 'dx' una fascia;
   le fasce che c'erano restano col loro materiale */
function setBoxComp(i, mode) {
  const c = comp(), z = boxZones(c, i) || [], m = z.findIndex(p => p.s === i), mb = z[m] || { s: i };
  const l = m > 0 ? z[0] : null, r = m >= 0 && m < z.length - 1 ? z[z.length - 1] : null;
  let fresh = null; const band = () => fresh || (fresh = Object.assign({ s: boxFreeSlot(c) }, boxFlexSides(z) ? { f: 1 } : {}));
  const nz = mode === 'lati' ? [l || r || band(), mb, r || l || band()] : mode === 'sx' ? [l || r || band(), mb] : mode === 'dx' ? [mb, r || l || band()] : null;
  boxZonesSet(i, nz, fresh ? fresh.s : null);
  if (fresh) toast(mode === 'lati' ? 'Scegli il materiale delle fasce ai lati' : 'Scegli il materiale della fascia');
}
/* larghezza delle fasce del posto s (0 = un pezzo della sua mattonella) */
function setBandW(s, v) {
  const c = comp(), i = boxWallOf(c, s), n = Math.round(+v * 10) / 10; if (i < 0) return;
  boxEdit(b => { b.zones = Object.assign({}, b.zones); b.zones[i] = b.zones[i].map(p => p.s !== s ? p : n > 0 ? Object.assign({}, p, { w: Math.max(5, Math.min(1500, n)) }) : (({ w, ...q }) => q)(p)); });
}
/* parete i: quando cambia la sua larghezza cambiano le fasce (sides) o il centro; la parte che smette di adattarsi
   resta larga com'è adesso (se è un pezzo della sua mattonella, resta "un pezzo") */
function setBoxFlex(i, sides) {
  const c = comp(), z = boxZones(c, i); if (!z || boxFlexSides(z) === sides) return;
  const now = boxBands(c, i, boxSurf(c, i)[0]);
  const keep = p => { const cur = +((now.find(o => o.s === p.s) || {}).w || 0).toFixed(1), nat = boxBandW(c, { s: p.s }); return cur && Math.abs(cur - nat) > 0.05 ? { s: p.s, w: cur } : { s: p.s }; };
  boxEdit(b => { b.zones = Object.assign({}, b.zones); b.zones[i] = z.map(p => p.s === i ? (sides ? keep(p) : { s: p.s }) : sides ? { s: p.s, f: 1 } : keep(p)); });
  toast(sides ? "Ora cambiando la larghezza della parete cambiano le fasce, il centro resta com'è" : 'Ora cambiando la larghezza della parete cambia il centro, le fasce restano come sono');
}
/* fasce ai lati: same = tutte e due col materiale del posto s; altrimenti la destra diventa un posto suo (per cambiarle il materiale) */
function setBoxSides(i, s, same) {
  const c = comp(), z = boxZones(c, i); if (!z) return;
  const l = z[0], r = z[z.length - 1];
  if (same) { boxZonesSet(i, [Object.assign({}, l, { s }), ...z.slice(1, -1), Object.assign({}, r, { s })], s); toast('Fasce ai lati uguali'); return; }
  const n = boxFreeSlot(c), lay = c.box.lay && c.box.lay[r.s]; c.slots[n] = c.slots[r.s];   // la destra parte uguale alla sinistra
  if (lay) c.box = Object.assign({}, c.box, { lay: Object.assign({}, c.box.lay, { [n]: lay }) });
  boxZonesSet(i, [...z.slice(0, -1), Object.assign({}, r, { s: n })], n);
  toast('Ora la fascia destra si sceglie da sola: cambiale il materiale');
}
/* striscia sottile sopra la vista (box.js): misure, posa della superficie scelta, materiale, grafiche, dettaglio */
function boxBar(d, c, st, op) {
  const host = document.getElementById('bxTools'); if (!host) return;
  if (typeof bxLockUpd === 'function') bxLockUpd(c);                     // lucchetto degli arredi (box.js)
  if (typeof bxFurnBar === 'function' && bxFurnBar(c, host)) return;   // un arredo scelto: la striscia è sua
  const b = boxOf(c), s = SAMPLE[c.slots[op]], lay = boxLay(c, op), fk = document.activeElement && document.activeElement.dataset.bk;
  const seg = items => `<span class="seg">${items.map(([txt, on, fn, tip]) => `<button class="${on ? 'on' : ''}" title="${esc(tip)}" onclick="${fn}">${txt}</button>`).join('')}</span>`;
  const num = (k, tip) => `<label title="${tip}">${k}<input type="number" min="20" max="1500" step="1" data-bk="${k}" value="${b[k]}" onchange="setBoxDim('${k}', this.value)"></label>`;
  // composizione della parete del posto scelto (anche di una sua fascia): fasce ai lati / a sinistra / a destra
  const wi = boxWallOf(c, op), cm = wi === 0 || wi === 2 || wi === 3 ? boxCompMode(c, wi) : null, z = cm && boxZones(c, wi);
  const fx = boxFlexSides(z), now = z ? boxBands(c, wi, boxSurf(c, wi)[0]) : [], wNow = s => +((now.find(p => p.s === s) || {}).w || 0).toFixed(1);
  const band = op >= 4 && z && z.find(p => p.s === op), mid = z && op < 4 && z.find(p => p.s === op), lati = cm === 'lati';
  const ends = lati && band && (z[0].s === op || z[z.length - 1].s === op), same = ends && z[0].s === z[z.length - 1].s;
  const wIn = (lbl, tip, p) => `<label title="${tip}">${lbl}<input type="number" min="5" max="1500" step="0.1" data-bk="bw" value="${+boxBandW(c, p).toFixed(1)}" onchange="setBandW(${op}, this.value)"></label> cm`;
  const compo = cm == null ? '' : `<span class="sep"></span>
    <span class="g"><span class="l t">Composizione</span>${seg([['Intera', !cm, `setBoxComp(${wi},'')`, 'Tutta la parete con un materiale'],
        ['Ai lati', lati, `setBoxComp(${wi},'lati')`, 'Una fascia di un altro materiale a sinistra e a destra (es. 60×120 ai lati e una lastra al centro)'],
        ['<span class="t">A </span>sinistra', cm === 'sx', `setBoxComp(${wi},'sx')`, 'Una fascia di un altro materiale solo a sinistra'],
        ['<span class="t">A </span>destra', cm === 'dx', `setBoxComp(${wi},'dx')`, 'Una fascia di un altro materiale solo a destra']])}
      ${cm ? `<span class="l" title="Quando cambi la larghezza della parete, quale parte cambia">↔ cambia</span>${seg([[lati ? 'il centro' : 'il resto', !fx, `setBoxFlex(${wi},false)`, `Cambiando la larghezza della parete cambia ${lati ? 'la parte al centro' : 'la parte senza fascia'}: ${lati ? 'le fasce restano' : 'la fascia resta'} com${lati ? 'e sono' : "'è"}`],
        [lati ? 'i lati' : 'la fascia', fx, `setBoxFlex(${wi},true)`, `Cambiando la larghezza della parete ${lati ? 'cambiano le fasce ai lati (sempre uguali tra loro)' : 'cambia la fascia'}: ${lati ? 'il centro' : 'il resto'} resta com'è`]])}` : ''}
      ${band ? (band.f ? `<span class="em" title="Si allarga e si stringe con la parete">${wNow(op)} cm, segue la parete</span>`
        : wIn('Larg.', `Larghezza ${same ? 'di ognuna delle due fasce' : 'della fascia'}`, band) + (band.w ? ` <button class="bt" onclick="setBandW(${op}, 0)" title="Larga un pezzo della sua mattonella">Un pezzo</button>` : '')) : ''}
      ${mid ? (fx ? wIn(lati ? 'Centro' : 'Resto', `Larghezza ${lati ? 'della parte al centro' : 'della parte senza fascia'} (le fasce prendono il resto della parete)`, mid)
        : `<span class="em" title="Quello che resta della parete, tolte le fasce">${lati ? 'al centro' : 'il resto'} ${wNow(op)} cm</span>`) : ''}
      ${ends ? `<button class="bt" onclick="setBoxSides(${wi}, ${op}, ${!same})" title="${same ? 'La fascia destra con un materiale diverso dalla sinistra' : 'Tutte e due le fasce con questo materiale'}">${same ? 'Lati diversi' : 'Lati uguali'}</button>` : ''}</span>`;
  host.innerHTML = `<span class="g"><span class="l t">Misure</span>${num('L', 'Larghezza della parete posata')}<span class="x">×</span>${num('H', 'Altezza della posa (sopra resta una fascia bianca)')}<span class="x">×</span>${num('P', 'Profondità del pavimento e delle pareti laterali (una parete laterale si può cambiare da sola: sceglila)')} cm
      ${b.fit ? '' : `<button class="bt" onclick="fitBox()" title="Misure con solo pezzi interi della mattonella della parete">Adatta</button>`}
      ${boxHas(c, 2) && boxHas(c, 3) ? '' : `<label title="Larghezza del muro di fondo: se è più largo della posa, la posa resta al centro e il muro sporge ai lati (le piastrelle non cambiano)">Muro<input type="number" min="20" max="2000" step="1" data-bk="LW" value="${b.LW}" onchange="setBoxWall(this.value)"></label> cm`}
      ${seg([['Bianco', !BOX_WALLS[(c.box || {}).wc], "setBoxWallCol('')", 'Muri del box bianchi'], ...Object.entries(BOX_WALLS).map(([k, [n]]) => [n, (c.box || {}).wc === k, `setBoxWallCol('${k}')`, `Muri del box ${n.toLowerCase()} (la posa non cambia)`])])}</span>
    <span class="sep"></span>
    <span class="g"><span class="l"><b>${esc(slotName(d, op, c.slots.length, c))}</b></span>
      ${op === 2 || op === 3 ? `<label title="Larghezza solo di questa parete, dal fondo verso il davanti">Larg.<input type="number" min="20" max="1500" step="1" data-bk="P${op}" value="${b['P' + op]}" onchange="setBoxSide(${op}, this.value)"></label> cm
        ${b['P' + op] !== b.P ? `<button class="bt" onclick="setBoxSide(${op}, ${b.P})" title="Di nuovo profonda come il pavimento (${b.P} cm)">= pavimento</button>` : ''}` : ''}
      ${s ? (lay.sq ? '' : seg([['Verticale', lay.o === 'v', `setBoxLay(${op},'o','v')`, op === 1 ? 'Lato lungo verso il fronte' : 'Lato lungo in verticale'],
                             ['Orizzontale', lay.o === 'h', `setBoxLay(${op},'o','h')`, op === 1 ? 'Lato lungo lungo la parete' : 'Lato lungo in orizzontale']])) +
        (lay.cont ? '<span class="em">posa continua, senza fughe</span>' : seg([['Dritta', !lay.off, `setBoxLay(${op},'off',0)`, 'Fughe allineate'], ['<span class="t">Sfalsata </span>½', lay.off === 0.5, `setBoxLay(${op},'off',0.5)`, 'Ogni fila spostata di mezzo pezzo'],
             ['⅓', Math.abs(lay.off - 1 / 3) < 0.01, `setBoxLay(${op},'off',${1 / 3})`, 'Ogni fila spostata di un terzo']])) +
        `<span class="l" title="Dove va il pezzo tagliato (se la misura non è un multiplo del pezzo)">Avanzo</span>` + seg([['Sinistra', (lay.cx || boxCutDef(c, op)) === 'l', `setBoxLay(${op},'cx','l')`, 'Il pezzo tagliato va a sinistra'],
          ['Ai lati', lay.cx === 'c', `setBoxLay(${op},'cx','c')`, 'Un pezzo intero al centro e i tagli uguali ai due lati'],
          ['Destra', (lay.cx || boxCutDef(c, op)) === 'r', `setBoxLay(${op},'cx','r')`, 'Il pezzo tagliato va a destra']]) +
        seg(op === 1 ? [['Dietro', lay.cy === 'b', `setBoxLay(${op},'cy','b')`, 'Il pezzo tagliato va dietro, contro la parete di fondo'], ['Davanti', lay.cy !== 'b', `setBoxLay(${op},'cy','f')`, 'Il pezzo tagliato va davanti, verso chi guarda']]
          : [['Sopra', lay.cy !== 'b', `setBoxLay(${op},'cy','t')`, 'Il pezzo tagliato va in alto: da terra si parte con pezzi interi'], ['Sotto', lay.cy === 'b', `setBoxLay(${op},'cy','b')`, 'Il pezzo tagliato va in basso, a terra: in alto pezzi interi']]) +
        (op === 1 ? '' : seg([['Al muro', !lay.st, `setBoxLay(${op},'st',0)`, 'Posata attaccata al muro'],
          ['Staccata', lay.st === 1, `setBoxLay(${op},'st',1)`, `Staccata dal muro di ${BOX_OFF} cm (si vede lo spessore della lastra)`],
          ['<svg class="ic"><use href="#i-sun"/></svg> LED', lay.st === 2, `setBoxLay(${op},'st',2)`, `Staccata dal muro di ${BOX_OFF} cm con i LED dietro: il muro si illumina attorno`]])) +
        (lay.st === 2 ? `<span class="l">Luce</span>` + seg([['Sinistra', 'l'], ['Sopra', 't'], ['Destra', 'r']].map(([txt, k]) => { const on = lay.ls.includes(k);
            return [txt, on, `setBoxLay(${op},'ls','${['l', 't', 'r'].filter(x => x === k ? !on : lay.ls.includes(x)).join('')}')`, `${on ? 'Spegni' : 'Accendi'} i LED ${k === 't' ? 'in alto' : k === 'l' ? 'a sinistra' : 'a destra'} (si può accendere un lato, due o tutti)`]; }))
          + seg([['Calda', lay.lc === 'w', `setBoxLay(${op},'lc','w')`, 'Luce calda (circa 3000 K)'], ['Fredda', lay.lc === 'c', `setBoxLay(${op},'lc','c')`, 'Luce fredda (circa 6000 K)']]) : '') : '<span class="em">nessun materiale</span>'}
      <button class="bt${s ? '' : ' red'}" onclick="bxDrawer(true)">${s ? 'Cambia<span class="t"> materiale</span>' : 'Scegli il materiale'}</button></span>${compo}
    <span class="sep"></span>
    <button class="bt" onclick="shuffleBox()" title="Ogni pezzo con la grafica girata in un altro modo"><svg class="ic"><use href="#i-sync"/></svg><span class="t"> Gira le grafiche</span></button>
    <span class="sp"></span>
    <button class="bt dk" onclick="openBoxDetail(${op})"${s ? '' : ' disabled'} title="La mattonella e la posa a tutto schermo, da ingrandire"><svg class="ic"><use href="#i-zoom"/></svg> Dettaglio<span class="t"> materiale</span></button>`;
  if (fk) host.querySelector(`[data-bk="${fk}"]`)?.focus();
}

MODELS.rack = (d, c, op) => (d.id === 'PP2' ? rackPlanks : d.id === 'PMK' ? drawerCabinet : d.id === 'OYQ' || d.id === 'PEX' ? cartHolders : rackStack)(d, c, op);
MODELS.grid = benchTray;

/* ════════════════════════════════════════════════════════════
   CONFIGURATORE: lo stesso modello della sala mostra, con telecamera trascinabile
   ════════════════════════════════════════════════════════════ */
let gcam = { yaw: -30, tilt: 14, zoom: 1 }, gToken = 0;
/* viste a pulsante (come nel girevole): [id, nome, yaw, tilt]; trascinando si gira liberamente */
const GVIEWS = {
  OYQ: [['A', 'Lato A', 62, 8], ['B', 'Lato B', -62, 8]],
  PEX: [['A', 'Lato A', 62, 8], ['B', 'Lato B', -62, 8]],
  PMV: [['front', 'Di fronte', -14, 16], ['top', "Dall'alto", 0, 88]],
  Q8T: [['front', 'Di fronte', 45, 6], ['side', 'Di sbieco', 16, 14]],
  Q8U: [['front', 'Di fronte', -45, 6], ['side', 'Di sbieco', -16, 14]],
  BOX: [['front', 'Di fronte', 0, 6], ['pl', 'Da sinistra', -32, 16], ['pr', 'Da destra', 32, 16], ['alto', "Dall'alto", 0, 64]],
};
function setGView(id) {
  const v = (GVIEWS[gcam.mode] || []).find(x => x[0] === id); if (!v) return;
  gcam.view = id; gcam.yaw = v[2]; gcam.tilt = v[3]; renderStage();
}
/* box: telecamera che inquadra sempre tutto il box al centro dello spazio libero (tra la scritta in alto e i pulsanti in basso),
   con la prospettiva vera della scena: si proiettano gli 8 spigoli e si aggiustano scala e posizione */
function boxFrame(m, W, H, st) {
  const ya = gcam.yaw * Math.PI / 180, ta = gcam.tilt * Math.PI / 180, cy = Math.cos(ya), sy = Math.sin(ya), ct = Math.cos(ta), stt = Math.sin(ta);
  const pts = [];
  for (const x of [-m.L / 2, m.L / 2]) for (const y of [-m.H, 0]) for (const z of [-m.P / 2, m.P / 2]) {
    const z1 = -x * sy + z * cy;
    pts.push([x * cy + z * sy, y * ct + z1 * stt, -y * stt + z1 * ct]);
  }
  if (!st._persp || st._persp.W !== W || st._persp.H !== H) {
    const cs = getComputedStyle(st), o = cs.perspectiveOrigin.split(' ').map(parseFloat);
    st._persp = { W, H, D: parseFloat(cs.perspective) || 1800, ox: isNaN(o[0]) ? W / 2 : o[0], oy: isNaN(o[1]) ? H * 0.35 : o[1] };
  }
  const { D, ox, oy } = st._persp, top = 44, bot = W < 720 ? 58 : 66, aw = W * 0.86, ah = Math.max(80, H - top - bot) * 0.9, tx = W / 2, ty = top + Math.max(80, H - top - bot) / 2;
  const ext = (k, X, Y, persp) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    pts.forEach(([x, y, z]) => {
      const f = persp ? D / Math.max(D * 0.2, D - k * z) : 1, px = ox + (X + k * x - ox) * f, py = oy + (Y + k * y - oy) * f;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    });
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  let e = ext(1, 0, 0, false), k = Math.min(aw / Math.max(1, e.w), ah / Math.max(1, e.h)), X = tx - k * e.cx, Y = ty - k * e.cy;
  for (let i = 0; i < 4; i++) {   // la prospettiva ingrandisce ciò che è vicino: si corregge in pochi passi
    e = ext(k, X, Y, true);
    const s = Math.min(aw / Math.max(1, e.w), ah / Math.max(1, e.h));
    X = tx + (X - tx) * s; Y = ty + (Y - ty) * s; k *= s;
    e = ext(k, X, Y, true); X += tx - e.cx; Y += ty - e.cy;
  }
  const z = gcam.zoom; k *= z; X = tx - (tx - X) * z; Y = ty - (ty - Y) * z;   // zoom attorno al centro della vista
  return `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0) rotateX(${-gcam.tilt}deg) rotateY(${gcam.yaw}deg) scale3d(${k.toFixed(4)},${k.toFixed(4)},${k.toFixed(4)})`;
}
function renderModel3D(d, c, sc, W, H, st) {
  const n = c.slots.length, op = Math.max(0, Math.min(n - 1, selSlot)), views = GVIEWS[d.id];
  if (gcam.mode !== d.id) {
    gcam.mode = d.id; gcam.view = views ? views[0][0] : null;
    gcam.yaw = views ? views[0][2] : -30; gcam.tilt = views ? views[0][3] : { drawers: 34, grid: 30, rack: 17 }[d.mode] || 14;   // inclinazione di partenza: dall'alto per i cassetti
  }
  const m = MODELS[d.mode](d, c, op, { flat: gcam.view === 'top' });
  const big = d.mode === 'box', k = gcam.zoom * Math.min((H * (big ? 0.74 : 0.62)) / Math.max(30, m.H), (W * (big ? 0.72 : 0.56)) / Math.max(40, m.fitW || m.L));
  const fw = (m.L || 100) + 80, fd = (m.P || 60) + 80, f = views && ui.zoom && m.focus;   // zoom: dritto davanti alla piastrella aperta (di lato per i carrellati)
  // anche la profondità in scala (con scale() i mobili sembravano schiacciati); con lo Zoom la telecamera va sul campione aperto
  const ov = !f && gcam.view === 'top' && m.overview, ta = gcam.tilt * Math.PI / 180;
  const camT = () => ov
    ? (kz => `translate3d(${W / 2}px,${H * 0.4}px,0) rotateX(${-gcam.tilt}deg) rotateY(${gcam.yaw}deg) scale3d(${kz},${kz},${kz}) translate3d(${-ov.x}px,${-ov.y}px,${-ov.z}px)`)
        ((gcam.zoom * Math.min(W * 0.8 / ov.w, H * 0.8 / (ov.d * Math.sin(ta) + ov.h * Math.cos(ta)))).toFixed(4))
    : f
    ? (kz => `translate3d(${W / 2}px,${H * 0.5}px,0) rotateX(${f.flatTilt != null ? -f.flatTilt : gcam.view === 'top' ? -88 : -4}deg) rotateY(${f.flatYaw != null ? f.flatYaw : Math.abs(f.yaw) > 45 ? (gcam.yaw < 0 ? -88 : 88) : 0}deg) scale3d(${kz},${kz},${kz}) translate3d(${-f.x}px,${-f.y}px,${-f.z}px)`)((Math.min(H * 0.8 / f.h, W * 0.8 / f.w) * (big ? gcam.zoom : 1)).toFixed(4))
    : big ? boxFrame(m, W, H, st)
    : `translate3d(${W / 2}px,${H * 0.86}px,0) rotateX(${-gcam.tilt}deg) rotateY(${gcam.yaw}deg) scale3d(${k.toFixed(4)},${k.toFixed(4)},${k.toFixed(4)})`;
  st._cam = big && !f ? camT : null;   // box: anche mentre si trascina resta inquadrato al centro
  sc.innerHTML = `<div class="sw-root room-scene" id="m3d" style="transform:${camT()}">
    <div class="bx" style="width:${fw}px;height:${fd}px;background:radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.26), rgba(0,0,0,0) 62%);transform:translate3d(${-fw / 2}px,0.5px,${fd / 2}px) rotateX(-90deg)"></div>${m.html}</div>`;
  const token = ++gToken;
  if (m.after) requestAnimationFrame(() => requestAnimationFrame(() => {
    if (token !== gToken) return;
    m.after.forEach(([sel, tf, dl]) => {   // dl = secondo tempo (es. cassettiera: esce il cassetto, poi si alza la lastra)
      const el = sc.querySelector(sel); if (!el) return;
      if (!dl) el.style.transform = tf; else setTimeout(() => { if (token === gToken) el.style.transform = tf; }, dl);
    });
  }));
  // telecamera: si trascina per girare, rotella per lo zoom
  if (!st._orbit) {
    st._orbit = true;
    let s = null;
    const root = () => document.getElementById('m3d');
    st.addEventListener('pointerdown', e => { if (e.target.closest('.nav,.pageinfo,.ctrlbar,.eyebtn,.bxf')) return; s = { x: e.clientX, y: e.clientY, yaw: gcam.yaw, tilt: gcam.tilt, moved: false }; });
    st.addEventListener('pointermove', e => {
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.moved && Math.hypot(dx, dy) < 5) return;
      s.moved = true; window._dragMoved = true; gcam.view = null;
      gcam.yaw = Math.max(-80, Math.min(80, s.yaw + dx * 0.4)); gcam.tilt = Math.max(0, Math.min(90, s.tilt + dy * 0.3));
      const r = root(); if (r) { r.style.transition = 'none'; r.style.transform = st._cam ? st._cam() : r.style.transform.replace(/rotateX\([^)]*\) rotateY\([^)]*\)/, `rotateX(${-gcam.tilt}deg) rotateY(${gcam.yaw}deg)`); }
    });
    const end = () => { s = null; setTimeout(() => { window._dragMoved = false; }, 0); };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    st.addEventListener('wheel', e => { if (!['book', 'drawers', 'rack', 'wall', 'grid', 'slide45', 'box'].includes(disp().mode)) return; e.preventDefault(); gcam.zoom = Math.max(0.6, Math.min(disp().mode === 'box' ? 6 : 2.4, gcam.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); renderStage(); }, { passive: false });
  }
  const sm = SAMPLE[c.slots[op]], info = document.createElement('div'); info.className = 'pageinfo';
  info.textContent = `${slotName(d, op, n, c)} · ${sm ? sm.s + ' ' + sm.c : 'vuoto'} — trascina per girare`;
  st.appendChild(info);
  if (!big) st.append(navBtn('l', '‹', op === 0, () => selectSlot(op - 1)), navBtn('r', '›', op >= n - 1, () => selectSlot(op + 1)));
  if (views) {
    const bar = document.createElement('div'); bar.className = 'ctrlbar';
    views.forEach(([id, t]) => {
      const b = document.createElement('button'); b.textContent = t; b.className = gcam.view === id ? 'on' : '';
      b.onclick = e => { e.stopPropagation(); setGView(id); }; bar.appendChild(b);
    });
    const z = document.createElement('button'); z.innerHTML = '<svg class="ic"><use href="#i-zoom"/></svg> Zoom'; z.className = 'zoom' + (ui.zoom ? ' on' : '');
    z.title = 'Primo piano sulla piastrella aperta';
    z.onclick = e => { e.stopPropagation(); ui.zoom = !ui.zoom; saveUI(); renderStage(); };
    bar.appendChild(z); st.appendChild(bar);
  }
  if (d.mode === 'box') boxBar(d, c, st, op);
}
