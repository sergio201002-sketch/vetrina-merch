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
const AMB_FLOORS = { res: 'Resina', rov: 'Rovere', cem: 'Cemento', gre: 'Gres' };
const AMB_WALLS = { bia: ['Bianche', '#eeece7'], cal: ['Calde', '#e3d7c4'], scu: ['Scure', '#4b4b4f'] };
const AMB_FLOOR_REP = { res: 300, rov: 240, cem: 200, gre: 120 };   // quanti cm copre una ripetizione della texture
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
/* pavimenti: resina 300 cm, rovere 240 (doghe da 20), cemento 200, gres 60×60 (120 cm) */
function ctFloorCanvas(k) {
  if (k === 'rov') return ctCanvas(1024, 1024, (x, W, H) => {
    const px = W / 240, pw = 20 * px;
    for (let c = 0; c < 12; c++) {
      let y = -Math.random() * 160 * px;
      while (y < H) {
        const len = (150 + Math.random() * 90) * px, j = Math.random() * 16 - 8, base = [182 + j, 148 + j * 0.85, 108 + j * 0.7];
        x.fillStyle = `rgb(${base.map(Math.round).join(',')})`; x.fillRect(c * pw, y, pw, len);
        for (let g = 0; g < 26; g++) {   // venature
          const gx = c * pw + Math.random() * pw, ph = Math.random() * 6, a = 0.03 + Math.random() * 0.06;
          x.strokeStyle = `rgba(${Math.random() < 0.5 ? '90,58,30' : '235,205,160'},${a})`; x.lineWidth = 0.6 + Math.random() * 1.6; x.beginPath();
          for (let t = 0; t <= len; t += 8) x.lineTo(gx + Math.sin(t / (30 + g * 3) + ph) * 2.2, y + t);
          x.stroke();
        }
        if (Math.random() < 0.08) { x.fillStyle = 'rgba(80,50,25,.25)'; x.beginPath(); x.ellipse(c * pw + Math.random() * pw, y + Math.random() * len, 3, 6, 0, 0, 7); x.fill(); }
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
  if (k === 'gre') return ctCanvas(512, 512, (x, W, H) => {   // gres chiaro 60×60, fughe sottili
    const t = W / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const v = (Math.random() - 0.5) * 8; x.fillStyle = `rgb(${Math.round(214 + v)},${Math.round(210 + v)},${Math.round(203 + v)})`; x.fillRect(i * t, j * t, t, t);
      x.save(); x.beginPath(); x.rect(i * t, j * t, t, t); x.clip(); ctClouds(x, W, H, 14, 20, 80, ['#cbc7bf', '#e2dfd9'], 0.25); x.restore();
    }
    ctNoise(x, W, H, 7);
    x.fillStyle = '#a9a59d'; for (let i = 0; i < 2; i++) { x.fillRect(i * t, 0, 1.6, H); x.fillRect(0, i * t, W, 1.6); }
  });
  return ctCanvas(512, 512, (x, W, H) => {
    x.fillStyle = '#d3d0ca'; x.fillRect(0, 0, W, H);
    ctClouds(x, W, H, 20, 90, 220, ['#cbc8c1', '#dbd8d2'], 0.06);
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
  const p = ambPair(ctFloorCanvas(k), k === 'rov' ? 2.5 : k === 'cem' ? 2.2 : k === 'gre' ? 1.6 : 1.2, store, aniso);
  return Object.assign(p, { rep: AMB_FLOOR_REP[k] || 300, ns: k === 'rov' ? 0.7 : 0.4, r: k === 'res' ? 0.22 : k === 'rov' ? 0.5 : k === 'gre' ? 0.32 : 0.6, env: k === 'res' || k === 'gre' ? 0.55 : 0.35 });
}
function ambWall(k, store, aniso) { return Object.assign(ambPair(ctPlasterCanvas((AMB_WALLS[k] || AMB_WALLS.bia)[1], false), 2.2, store, aniso), { rep: 150, env: 0.27 }); }

/* la finitura del prodotto decide la superficie: r ruvidità, cc vetrificato (lucido sopra), n rilievo, env riflessi */
function ctFinish(s) {
  const f = String((s && s.f && s.f[0]) || '').toLowerCase();
  if (/lux|lucid|levigat|polish|gloss|brillant/.test(f)) return { r: 0.02, cc: 1, ccr: 0.01, n: 0, env: 1.25, name: 'lucido' };
  if (/lappat/.test(f)) return { r: 0.05, cc: 1, ccr: 0.03, n: 0, env: 1.15, name: 'lappato' };
  if (/struttur|bocciard|tecnica|grip|r11|r12/.test(f)) return { r: 0.85, cc: 0, n: 1.6, env: 0.3, name: 'strutturato' };
  if (/silk/.test(f)) return { r: 0.45, cc: 0, n: 0.45, env: 0.5, name: 'satinato' };
  return { r: 0.72, cc: 0, n: 0.6, env: 0.35, name: 'opaco' };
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
    document.head.appendChild(s);
  }).then(ok => { window.AMB_AREA_OK = ok; return ok; }));
}
/* luci della scena. b = { x0, x1, z0, z1, fy (pavimento), top (soffitto), wins: [{ x, y, z, nx, nz, w, h }], focus: [{ x, y, z, px, pz }] }
   Dà { exp, items: [{ l, p, t, w, h }], shadow }: p / t dove sta la luce e dove guarda (chi la usa la mette lì) */
function ambLights(T3, key, b) {
  const V = (x, y, z) => new T3.Vector3(x, y, z), out = [], cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  const W = b.x1 - b.x0, D = b.z1 - b.z0, H = b.top - b.fy, R = Math.hypot(W, D, H) / 2, area = !!window.AMB_AREA_OK;
  const add = (l, p, t, w, h) => { out.push({ l, p, t, w, h }); return l; };
  // pannello: luce rettangolare morbida (senza i suoi dati, un faretto largo al suo posto)
  const rect = (col, I, w, h, p, t) => area ? add(new T3.RectAreaLight(col, I, w, h), p, t, w, h) : add(new T3.SpotLight(col, I * Math.min(1.2, w * h / 25000), 0, 1.2, 1, 1), p, t);
  let exp = 1, shadow = null;
  if (key === 'uff') {
    // pannelli LED a soffitto, luce uniforme e fredda; poca luce diretta per le ombre
    add(new T3.HemisphereLight(0xf2f5ff, 0x9a978f, 0.14));
    const nx = Math.max(1, Math.min(3, Math.round(W / 320))), nz = Math.max(1, Math.min(2, Math.round(D / 320)));
    const pw = Math.min(180, W / nx * 0.5), pd = Math.min(180, D / nz * 0.5);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = b.x0 + W * (i + 0.5) / nx, z = b.z0 + D * (j + 0.5) / nz;
      rect(0xf3f6ff, 6, pw, pd, V(x, b.top - 1, z), V(x, b.fy, z));
    }
    shadow = add(new T3.DirectionalLight(0xf4f7ff, 0.45), V(cx - R * 0.3, b.top + R * 2, cz + R * 0.9), V(cx, b.fy, cz));
    exp = 0.85;
  } else if (key === 'cal') {
    // sera: faretti caldi sui prodotti, una luce calda diffusa dal soffitto, poco intorno
    add(new T3.HemisphereLight(0xffe0c0, 0x3a2e25, 0.06));
    rect(0xffcf98, 1.4, Math.min(400, W * 0.6), Math.min(400, D * 0.6), V(cx, b.top - 1, cz), V(cx, b.fy, cz));
    const fs = (b.focus && b.focus.length ? b.focus : [{ x: cx, y: b.fy + H * 0.4, z: cz }]).slice(0, 5);
    fs.forEach((f, i) => {
      const s = add(new T3.SpotLight(0xffc48a, 1.35, 0, 0.42, 0.75, 1), V(f.px != null ? f.px : f.x, b.top - 4, f.pz != null ? f.pz : f.z + 150), V(f.x, f.y, f.z));
      if (!i) shadow = s;
    });
    exp = 0.95;
  } else {
    // giorno: le finestre sono pannelli di luce, il cielo dà la luce diffusa, il sole entra morbido dal davanti
    add(new T3.HemisphereLight(0xdfe8ff, 0x8a8172, 0.15));
    (b.wins || []).slice().sort((a, c) => c.w * c.h - a.w * a.h).slice(0, 4)
      .forEach(o => rect(0xf3f7ff, 5.5, o.w, o.h, V(o.x, o.y, o.z), V(o.x + o.nx * 100, o.y - 25, o.z + o.nz * 100)));
    if (!(b.wins || []).length) rect(0xf3f7ff, 3, Math.min(300, W * 0.6), Math.min(300, D * 0.6), V(cx, b.top - 1, cz), V(cx, b.fy, cz));
    shadow = add(new T3.DirectionalLight(0xfff1de, 0.6), V(cx - R * 0.8, b.top + R * 1.6, b.z1 + R * 1.4), V(cx, b.fy, cz));
    exp = 0.85;
  }
  return { exp, items: out, shadow, R };
}
/* riflessi: una stanza col colore delle pareti e del pavimento, mobili scuri e tanta luce da riflettere (pannelli a
   soffitto, una vetrata dietro chi guarda e una di lato): sui lucidi e sui lappati si vedono, sugli opachi no */
function ambEnv(T3, rdr, key, wk, fk) {
  const env = new T3.Scene(), dk = key === 'cal', wc = new T3.Color((AMB_WALLS[wk] || AMB_WALLS.bia)[1]).multiplyScalar(dk ? 0.18 : 0.42);
  env.add(new T3.Mesh(new T3.BoxGeometry(20, 8, 20), new T3.MeshBasicMaterial({ color: wc, side: T3.BackSide })));
  const fc = new T3.Color(fk === 'rov' ? '#6e4c2f' : fk === 'cem' ? '#6c6964' : fk === 'gre' ? '#93908a' : '#7f7c76'); if (dk) fc.multiplyScalar(0.3);
  const fl = new T3.Mesh(new T3.PlaneGeometry(20, 20), new T3.MeshBasicMaterial({ color: fc })); fl.rotation.x = -Math.PI / 2; fl.position.y = -3.9; env.add(fl);
  const lamp = c => new T3.MeshBasicMaterial({ color: c, side: T3.DoubleSide }), dark = new T3.MeshBasicMaterial({ color: dk ? 0x0b0908 : 0x222224, side: T3.DoubleSide });
  const put = (m, x, y, z, ry, rx) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; env.add(m); return m; };
  // mobili scuri lungo le pareti (contrasto nei riflessi)
  [[9.9, -4, 3.5, 4.5, Math.PI / 2], [9.9, 4, 2.5, 3, Math.PI / 2], [-2, -9.9, 5, 3, 0], [-9.9, -5, 3, 2.5, Math.PI / 2], [4, 9.9, 4, 2.2, 0]]
    .forEach(([x, z, w, h, ry]) => put(new T3.Mesh(new T3.PlaneGeometry(w, h), dark), x, -3.9 + h / 2, z, ry));
  // vetrate (dietro chi guarda e di lato): ante strette chiare con i telai scuri, così nel riflesso si riconoscono
  const glassC = key === 'nat' ? new T3.Color(6, 6, 5.7) : key === 'uff' ? new T3.Color(2.4, 2.6, 2.9) : new T3.Color(0.05, 0.08, 0.14);
  const win = (x, z, n, ry) => {
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * 1.9;
      put(new T3.Mesh(new T3.PlaneGeometry(1.5, 5.4), lamp(glassC)), ry ? x : x + o, 0.4, ry ? z + o : z, ry);
      put(new T3.Mesh(new T3.PlaneGeometry(1.5, 0.14), dark), ry ? x + 0.03 : x + o, 0.9, ry ? z + o : z - 0.03 * Math.sign(z), ry);
    }
  };
  win(0, 9.9, 5, 0); win(-9.9, 2, 3, Math.PI / 2);
  // luci a soffitto: pannelli (giorno, ufficio) o faretti caldi (sera)
  if (!dk) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j += 2) put(new T3.Mesh(new T3.PlaneGeometry(2.6, 1.4), lamp(key === 'uff' ? new T3.Color(5, 5.1, 5.4) : new T3.Color(2.6, 2.6, 2.5))), i * 5.5, 3.95, j * 3.5, 0, Math.PI / 2);
  else for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j += 2) put(new T3.Mesh(new T3.CircleGeometry(0.35, 20), lamp(new T3.Color(8, 5.4, 2.8))), i * 3.5, 3.95, j * 3, 0, Math.PI / 2);
  const pm = new T3.PMREMGenerator(rdr), tex = pm.fromScene(env, 0.01).texture; pm.dispose();
  env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return tex;
}
