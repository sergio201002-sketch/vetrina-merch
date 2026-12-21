'use strict';
/* ════════════════════════════════════════════════════════════
   SALA MOSTRA IN WebGL (three.js): la stanza CSS resta come "scheletro" invisibile (posizioni, aperture, animazioni),
   e una tela WebGL la ridisegna con la scheda grafica: fluida anche sul telefono e foto nitide a ogni distanza
   (texture con mipmap). Il campione aperto usa la foto grande. Clic sui campioni: raggio nel 3D vero.
   Se il WebGL non c'è, resta la sala mostra di prima.
   ════════════════════════════════════════════════════════════ */
document.head.insertAdjacentHTML('beforeend', `<style>
#room3d.gl #roomScene, #room3d.ppbusy #roomScene { visibility: hidden; }
#room3d canvas.glc { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
#room3d.gl .camctl, #room3d.gl .roomhint, #room3d.gl .roomtabs, #room3d.gl .showcard { z-index: 5; }
</style>`);

const RGL_PHONE = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();   // telefono: ombre e riflessi solo in HD
const RGL_PLASTER = new Set(['rgb(235, 233, 227)', 'rgb(220, 217, 209)']), RGL_JAMB = 'rgb(220, 217, 209)';   // muri della pianta (PL_C.face, PL_C.jamb)
const RGL_GLASS = 'rgba(150, 190, 215, 0.3)';   // vetri delle finestre della pianta (PL_C.glass)
const RGL_CHROME = new Set(['rgb(143, 149, 154)', 'rgb(226, 228, 230)', 'rgb(138, 144, 149)', 'rgb(154, 160, 165)', 'rgb(216, 219, 222)', 'rgb(142, 147, 152)', 'rgb(141, 147, 152)']);   // cromo (box.js BXF_CHR, BXF_FIN.cromo, piletta)
const RoomGL = {
  ok: null, on: false, T: null, rdr: null, scene: null, camera: null, view: null, meshes: [], dyn: new Map(), canvas: null,
  until: 0, raf: 0, texCache: {}, imgCache: {}, rev: null, floorTex: null, sharpMeshes: [], bigTex: new Set(),
  wanted() { return ui.roomGL !== false; },
  /* foto: indirizzo originale da qualsiasi versione (medie, sala, galleria) */
  origOf(url) {
    if (!this.rev) {
      this.rev = {};
      [window.FOTO_MED, window.FOTO_ROOM, window.FOTO_GAL, window.FOTO_MINI].forEach(m => Object.entries(m || {}).forEach(([o, v]) => { this.rev[v] = o; }));
    }
    const rel = url.replace(location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''), '');
    return this.rev[decodeURI(rel)] || this.rev[rel] || null;
  },
  // foto della vista generale: 800 px sul PC, 480 px sul telefono (memoria grafica); il campione aperto passa alla grande
  smallUrl(url) { const o = this.origOf(url); const hd = !RGL_PHONE && (typeof roomHD !== 'function' || roomHD()); return o ? ((hd ? window.FOTO_GAL : window.FOTO_ROOM) || {})[o] || FOTO_MED[o] || o : url; },   // PC con HD: 800 px; telefono e senza HD: 480 px (poi rimpicciolite, vedi fit)
  bigUrl(url) { const o = this.origOf(url); if (!o) return url; if (RGL_PHONE) return (window.FOTO_GAL || {})[o] || FOTO_MED[o] || o; return ((typeof AVIF_OK !== 'undefined' && AVIF_OK) || !/\.avif$/i.test(o)) ? o : (FOTO_MED[o] || o); },   // da vicino: sul telefono 800 px (l'originale da 1920 riempie la memoria)
  /* telefono: ogni foto diventa una texture piccola (384 px con HD, 256 senza) e l'originale non resta in memoria.
     Una sala mostra piena sono centinaia di foto: a 800 px erano più di 500 MB di texture e l'iPhone chiudeva la pagina */
  fit(img, big) {
    if (!RGL_PHONE || !img) return img;
    const m = big ? 1024 : (typeof roomHD !== 'function' || roomHD()) ? 384 : 256, k = m / Math.max(img.width, img.height);
    if (k >= 1) return img;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    try { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); } catch (e) { return img; }
    return c;
  },
  /* paracadute: se la pagina si chiude da sola (memoria del telefono) mentre c'è la sala in 3D, al riavvio il 3D riparte
     più leggero, poi spento, poi l'app parte dalla pagina iniziale (crashGuard3d, prima della prima pagina) */
  crashN: 0, bootT: 0, bootK: 0,
  boot() {
    const w = () => { try { localStorage.setItem(RGL_BOOT, JSON.stringify({ t: Date.now(), n: this.crashN })); } catch (e) {} };
    w(); if (this.bootT) return;
    this.bootK = 0;
    this.bootT = setInterval(() => {
      if (!document.getElementById('room3d')) { this.unboot(); return; }
      if (document.hidden) return;
      if (++this.bootK === 2) this.crashN = 0;           // un minuto senza problemi: si ricomincia a contare
      w();
    }, 30000);
  },
  unboot() { clearInterval(this.bootT); this.bootT = 0; try { localStorage.removeItem(RGL_BOOT); } catch (e) {} },

  async attach() {
    const box = document.getElementById('room3d'), root = document.getElementById('roomScene');
    if (box && root) this.boot();
    if (!box || !root || !this.wanted() || this.ok === false) { this.detach(); return; }
    try { await loadThree(); } catch (e) { this.ok = false; return; }
    if (this.realOn()) await ambAreaLib();                // pianta del negozio realistica: pannelli di luce (luce3d.js)
    const T = this.T = window.THREE;
    if (!this.rdr) {
      // profondità precisa (logarithmicDepthBuffer): facce vicine (davanti/retro) senza quadrettature
      try { this.rdr = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', logarithmicDepthBuffer: true }); }
      catch (e) { this.ok = false; toast('Il 3D veloce non è disponibile su questo dispositivo'); return; }
      this.ok = true;
      this.rdr.outputEncoding = T.sRGBEncoding; this.rdr.toneMapping = T.NoToneMapping;   // colori veri delle foto, senza la curva cinema che li spegne
      this.canvas = this.rdr.domElement; this.canvas.className = 'glc';
      if (!this.lis) {   // una volta sola (il motore si ricrea dopo release)
        this.lis = 1;
        ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove'].forEach(ev => window.addEventListener(ev, () => this.poke(), { passive: true }));
        window.addEventListener('resize', () => this.poke());
      }
    }
    if (this.canvas.parentElement !== box) box.insertBefore(this.canvas, box.firstChild);
    box.classList.add('gl'); this.on = true;
    this.build();
  },
  detach() {
    this.on = false; cancelAnimationFrame(this.raf); this.raf = 0;
    const box = document.getElementById('room3d'); if (box) box.classList.remove('gl');
    if (this.canvas && this.canvas.parentElement) this.canvas.remove();
  },
  /* libera tutta la memoria del 3D veloce (motore, foto, luce d'ambiente): sul telefono dopo le foto della proposta PDF,
     prima dei render dei box. attach() lo ricrea da capo */
  release() {
    this.detach();
    try {
      if (this.scene) this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
      Object.values(this.texCache).forEach(t => t.dispose());
      Object.values(this.ambEnvs || {}).forEach(t => t && t.dispose && t.dispose());
      if (this.ceilUff) { this.ceilUff.map.dispose(); this.ceilUff.glow.dispose(); if (this.ceilUff.hot) this.ceilUff.hot.dispose(); this.ceilUff = null; }
      if (this.rt) this.rt.dispose(); if (this.rtF) this.rtF.dispose();
      if (this.rdr) { this.rdr.dispose(); this.rdr.forceContextLoss(); }
    } catch (e) { console.warn(e); }
    if (this.U) { this.U.tRefl.value = null; this.U.tReflH.value = null; }
    this.faoFree();
    if (this.rtH) { this.rtH.dispose(); this.rtH = null; }
    try { this.aoLFree(); this.ssaoFree(); } catch (e) {}
    if (this.aoQ) { ['mat', 'blur', 'mul', 'zmat'].forEach(k => this.aoQ[k].dispose()); this.aoQ.q.geometry.dispose(); this.aoQ = null; }
    this.texCache = {}; this.imgCache = {}; this.bigTex = new Set(); this.ambEnvs = {}; this.rt = null; this.rdr = null; this.canvas = null;
    this.scene = null; this.meshes = []; this.sharpMeshes = []; this.dyn = new Map(); this._w = this._h = this._pr = 0;
  },
  /* immagine → texture (una per foto e ripetizione), con mipmap: nitida vicino e lontano */
  tex(url, rx, ry, cover, pw, ph, onload, big) {
    const T = this.T;
    const im = this.imgCache[url] || (this.imgCache[url] = new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => r(this.fit(i, big)); i.onerror = () => r(null); i.src = url; }));
    return im.then(img => {
      if (!img) return null;
      let sx = 1, sy = 1;
      if (cover) { const pa = pw / ph, ia = img.width / img.height; if (ia > pa) sx = Math.round(pa / ia * 1000) / 1000; else sy = Math.round(ia / pa * 1000) / 1000; }
      const k = url + '|' + rx + '|' + ry + '|' + sx + '|' + sy;
      if (!this.texCache[k]) {
        const t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.anisotropy = this.rdr.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true;
        if (rx > 1.02 || ry > 1.02) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); }
        else if (rx < 0.98 || ry < 0.98) { t.repeat.set(rx, ry); t.offset.set(0, 1 - ry); }   // pezzo tagliato (box in posa): solo una parte della foto
        else if (sx < 1 || sy < 1) { t.repeat.set(sx, sy); t.offset.set((1 - sx) / 2, (1 - sy) / 2); }
        this.texCache[k] = t;
      }
      return this.texCache[k];
    });
  },
  /* elementi che si muovono (aperture, carrelli, cassetti, espositori trascinati): la loro posizione si ricalcola */
  isDyn(e) { return e.classList && (e.classList.contains('ritem') || e.classList.contains('ttile') || e.classList.contains('drawer3d') || e.classList.contains('holder') || e.classList.contains('panel') || e.classList.contains('pgrow')); },   // pgrow: muri che si alzano nel tour
  local(e) {
    const cs = getComputedStyle(e), t = cs.transform && cs.transform !== 'none' ? new DOMMatrix(cs.transform) : new DOMMatrix();
    const [ox = 0, oy = 0, oz = 0] = cs.transformOrigin.split(' ').map(v => parseFloat(v) || 0);
    return new DOMMatrix().translate(e.offsetLeft || 0, e.offsetTop || 0).translate(ox, oy, oz).multiply(t).translate(-ox, -oy, -oz);
  },
  build() {
    const T = this.T, root = document.getElementById('roomScene'); if (!root || !this.on) return;
    // pulizia
    if (this.scene) this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    this.scene = new T.Scene(); this.scene.background = new T.Color(window.TOUR && TOUR.on ? TOUR_BG : 0xf3f2ef);   // tour del negozio: fondo scuro
    this.view = new T.Group(); this.view.matrixAutoUpdate = false; this.scene.add(this.view);
    this.meshes = []; this.dyn = new Map(); this.sharpMeshes = []; this.sprites = [];
    this.faoFree();
    // pianta del negozio: luce, pavimento, pareti e finiture veri (room.plan.amb, luce3d.js); le altre stanze come prima
    const hd = typeof roomHD !== 'function' || roomHD();
    const real = this.real = this.realOn(), A = real ? Object.assign({}, AMB_DEF, room.plan.amb || {}) : null, shadows = real && (!RGL_PHONE || hd);
    this.rdr.toneMapping = real ? T.ACESFilmicToneMapping : T.NoToneMapping;
    this.rdr.shadowMap.enabled = shadows; this.rdr.shadowMap.type = T.PCFSoftShadowMap;
    if (real) this.ambMats(A);
    // pavimento lucido: quanto riflette, quanto di fronte (di sbieco di più), sfocatura di base; poi come un pavimento vero:
    // nitido dove l'espositore tocca terra, più sfocato (cm di sfocatura per cm di altezza) e più debole salendo (cm)
    const tf = real && A.f === 'pt' && this.AM.floor.fin, tn = tf && tf.name;   // pavimento con una mattonella: riflette come la sua finitura
    // lucido netto e brillante, lappato a metà e un po' sfocato, satinato e opaco appena un velo; legno: riflesso diffuso, naturale (niente lucido finto)
    const RF = real && (tf ? (tn === 'lucido' ? [0.85, 0.14, 0.4, 0.05, 220] : tn === 'lappato' ? [0.6, 0.1, 1, 0.07, 160] : tn === 'satinato' ? [0.35, 0.05, 1.6, 0.1, 110] : [0.15, 0.04, 2.4, 0.14, 60])
      : { res: [1, 0.2, 0.3, 0.04, 260], gre: [0.6, 0.07, 1.1, 0.075, 140], rov: [0.5, 0.05, 1.9, 0.11, 90], rsc: [0.55, 0.05, 1.8, 0.1, 100], cem: [0.5, 0.05, 2.1, 0.12, 80] }[A.f]);
    this.reflOn = !!RF && (!RGL_PHONE || hd); this.flat = []; this.floors = []; this.aoSig = null;
    if (real) {
      this.rglU();
      if (RF) { this.U.uRefl.value.set(RF[0], RF[1], RF[2]); this.U.uRefl2.value.set(RF[3], RF[4]); }
      this.reflBg = new T.Color((AMB_WALLS[A.w] || AMB_WALLS.bia)[1]).multiplyScalar(A.l === 'cal' ? 0.3 : 0.85);
    }
    const FLIP = new DOMMatrix().scale(1, -1, 1);
    this.flip = FLIP;
    const dynOf = new Map();                               // elemento → antenato che si muove (o null = la stanza)
    const findDyn = e => { if (dynOf.has(e)) return dynOf.get(e); let p = e.parentElement; while (p && p !== root && !this.isDyn(p)) p = p.parentElement; const r = p && p !== root ? p : null; dynOf.set(e, r); return r; };
    const relTo = (e, stop) => { let m = new DOMMatrix(); for (let x = e; x && x !== stop && x !== root; x = x.parentElement) m = this.local(x).multiply(m); return m; };
    for (const el of root.querySelectorAll('*')) {
      const w = el.offsetWidth, h = el.offsetHeight; if (w < 0.05 || h < 0.05) continue;
      if (el.classList.contains('empty')) continue;
      const cs = getComputedStyle(el); if (cs.display === 'none') continue;
      const bi = cs.backgroundImage, url0 = (bi.match(/url\("?([^")]+)"?\)/) || [])[1];
      let ccol = cssColor(cs.backgroundColor);
      if ((!ccol || ccol.a === 0) && bi && bi !== 'none' && !url0) { const fc = firstColor(bi); if (fc) ccol = cssColor(fc); }
      if (!url0 && (!ccol || ccol.a === 0)) continue;
      const floor = el.classList.contains('rfloor'), wall = el.classList.contains('rwall');
      const face = url0 && !floor && !/retro_/.test(url0);
      // davanti delle piastrelle: la foto com'è (niente luci che la scuriscono o la sbiadiscono); nella pianta realistica
      // la luce vera e la finitura del prodotto (lucido, lappato, opaco, strutturato)
      const fin = face && real ? ctFinish(this.sampleOf(el)) : null, lampEl = real && el.classList.contains('plamp'), glassEl = real && cs.backgroundColor === RGL_GLASS;
      const logoEl = el.classList.contains('plogo');
      const mirEl = real && !url0 && /^(#dfe7ea|#f4f7f8|rgb\(223, 231, 234\)|rgb\(244, 247, 248\))$/i.test(firstColor(bi) || '');   // specchio del lavabo (box.js BXF_MIR, bxfRound)
      const c0 = !url0 && (bi && bi !== 'none' ? firstColor(bi) : cs.backgroundColor) || '';
      const chromeEl = real && !mirEl && RGL_CHROME.has(c0);   // rubinetti, soffione, piletta, scaldasalviette cromo (box.js BXF_CHR)
      const mk = real && !url0 && !mirEl && !chromeEl && ccol && ccol.a === 1 ? cs.getPropertyValue('--m').trim() : '';
      const cerEl = mk === 'cer', woodEl = mk === 'wood';   // sanitari (box.js bxM): ceramica smaltata, mobile in legno
      const vetroEl = real && !glassEl && !url0 && !!ccol && ccol.a > 0 && ccol.a < 0.5 && ccol.c.r + ccol.c.g + ccol.c.b > 2;   // vetro della doccia   // logo sul muro (pianta.js): resta solo la scritta, il trasparente del PNG è muro
      const mat = lampEl ? new T.MeshBasicMaterial({ color: ccol ? ccol.c.clone().multiplyScalar(1.6) : 0xffffff, side: T.DoubleSide, toneMapped: false })
        : glassEl ? new T.MeshBasicMaterial({ map: this.sky(A.l), side: T.DoubleSide, toneMapped: false })
        : fin ? ambTileMat(T, null, fin, T.DoubleSide) : face ? new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, toneMapped: false })
        : new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.3 });
      let photo = null, metal = false, uvMap = null;
      // muri della pianta: grigio chiaro (PL_C.face / jamb) o, con un colore suo (data-wc: pareti divisorie scure), di quel colore
      const plaster = real && el.classList.contains('pwf') && (RGL_PLASTER.has(cs.backgroundColor) || !!el.dataset.wc);
      if (floor && real) {
        const F = this.AM.floor, bp = cs.backgroundPosition.split(' ').map(v => -parseFloat(v) || 0);
        Object.assign(mat, { map: F.map, normalMap: F.normalMap, normalScale: new T.Vector2(F.ns, F.ns), roughness: F.r, envMapIntensity: F.env });
        uvMap = (u, v) => [(u * w + bp[0]) / (F.rx || F.rep), ((1 - v) * h + bp[1]) / (F.ry || F.rep)];
      } else if (plaster && this.AM.wtile && el.classList.contains('ptile') && !el.dataset.wc) {   // pareti rivestite con la mattonella: i pezzi da terra e dall'inizio del muro
        const F = this.AM.wtile, bp = cs.backgroundPosition.split(' ').map(v => -parseFloat(v) || 0), yo = Math.ceil(1000 / F.ry) * F.ry - 1000;
        Object.assign(mat, { map: F.map, normalMap: F.normalMap, normalScale: new T.Vector2(F.ns, F.ns), roughness: F.r, envMapIntensity: F.env });
        uvMap = (u, v) => [(u * w + bp[0]) / F.rx, ((1 - v) * h + bp[1] + yo) / F.ry];
      } else if (plaster) {                               // muri della pianta: intonaco in rilievo del colore scelto
        const Wt = el.dataset.wc && AMB_WALLS[el.dataset.wc] ? this.wallOf(el.dataset.wc) : this.AM.wall;
        Object.assign(mat, { map: Wt.map, normalMap: Wt.normalMap, normalScale: new T.Vector2(0.9, 0.9), roughness: 0.92, envMapIntensity: Wt.env });
        if (cs.backgroundColor === RGL_JAMB) mat.color = new T.Color(0.92, 0.92, 0.92);
        uvMap = (u, v) => [u * w / Wt.rep, (1 - v) * h / Wt.rep];
      } else if (lampEl || glassEl) {
        // (il colore è già quello della luce; fuori dalla finestra il cielo)
      } else if (floor) {
        if (!this.floorTex) { this.floorTex = new T.CanvasTexture(floorTileCanvas()); this.floorTex.encoding = T.sRGBEncoding; this.floorTex.wrapS = this.floorTex.wrapT = T.RepeatWrapping; this.floorTex.anisotropy = 8; }
        const ft = this.floorTex.clone(); ft.needsUpdate = true; ft.repeat.set(w / 60, h / 60); mat.map = ft; mat.roughness = 0.35; mat.color = new T.Color(0xdedcd8);
      } else if (wall) { mat.color = new T.Color(0xf6f5f2).convertSRGBToLinear(); mat.roughness = 0.95; }
      else if (url0) {
        const sz = cs.backgroundSize.split(',').pop().trim().split(/\s+/);
        let rx = 1, ry = 1; if (/%$/.test(sz[0]) && /%$/.test(sz[1] || '')) { rx = Math.round(100 / parseFloat(sz[0]) * 1000) / 1000; ry = Math.round(100 / parseFloat(sz[1]) * 1000) / 1000; }
        const isRetro = /retro_/.test(url0), url = isRetro ? url0 : this.smallUrl(url0);
        photo = { url0, rx, ry, cover: sz[0] === 'cover', w, h };
        this.tex(url, rx, ry, photo.cover, w, h).then(t => {
          if (!t) return;
          mat.map = t;
          if (logoEl) { mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: t, alphaTest: 0.4 }); mesh.customDistanceMaterial = new T.MeshDistanceMaterial({ map: t, alphaTest: 0.4 }); }   // l'ombra delle lettere, non del riquadro
          if (fin && fin.n >= 1.5) { const nm = this.nrmOf(t); if (nm) { mat.normalMap = nm; mat.normalScale = new T.Vector2(fin.n, fin.n); } }   // strutturato: il rilievo dalla foto
          mat.needsUpdate = true; this.poke();
        });
        if (isRetro && ccol) { const c2 = ccol.c.clone(); c2.lerp(new T.Color(1, 1, 1), 0.45); mat.color = c2; }
        if (!face) { mat.roughness = 0.45; mat.envMapIntensity = 0.22; }
        if (logoEl) mat.alphaTest = 0.4;
      } else if (chromeEl) {   // cromo: metallo lucido, riflessi netti della sala
        mat.color = new T.Color(0xdde1e4).convertSRGBToLinear(); mat.metalness = 1; mat.roughness = 0.12; mat.envMapIntensity = 1; mat.userData.metal = true;
      } else if (vetroEl) {   // vetro: quasi trasparente di fronte, riflette di più di sbieco (Fresnel), appena verde
        mat.color = new T.Color(0xe4eeee).convertSRGBToLinear(); mat.roughness = 0.03; mat.metalness = 0; mat.envMapIntensity = 1; mat.transparent = true; mat.opacity = 0.1; mat.depthWrite = false; mat.userData.glass = true;
      } else if (mirEl) {   // specchio: riflette la sala (come il metallo, la stanza chiara dei riflessi), non un disco bianco
        mat.color = new T.Color(0xd5dadc).convertSRGBToLinear(); mat.metalness = 1; mat.roughness = 0.04; mat.envMapIntensity = 0.45; mat.userData.metal = true; mat.userData.mir = true;   // (la stanza dei riflessi è chiara: un po' meno, come la sala vista nello specchio)
        mat.userData.mU = { tMir: { value: null }, uMirM: { value: new T.Matrix4() }, uMirOn: { value: 0 } };   // nelle foto: la sala vista dallo specchio (giOn)
      } else if (cerEl) {   // ceramica smaltata: un bianco (o nero) solo, lucido; i colori a spicchi del CSS facevano le facce
        const l = ccol.c.r + ccol.c.g + ccol.c.b;
        mat.color = l > 2.2 ? new T.Color(0xf7f7f5).convertSRGBToLinear() : l < 0.3 ? new T.Color(0x2c2c2e).convertSRGBToLinear() : ccol.c;
        const gt = /gradient/.test(bi) && w > 6 ? rglGradTex(T, bi, w, h) : null;   // catino, interno della vasca e del wc: la loro sfumatura (la conca)
        if (gt) { mat.map = gt; mat.color = new T.Color(1, 1, 1); }
        mat.roughness = 0.07; mat.envMapIntensity = 0.9;
      } else if (woodEl) {   // mobile in legno: la venatura dell'impiallacciato sul colore della finitura, satinato
        const W = woodMaps(T), wf = cs.getPropertyValue('--wf').trim();
        mat.color = new T.Color(wf === 'noce' ? 0x8a6747 : 0xd2b083).convertSRGBToLinear(); mat.map = W.map; mat.normalMap = W.normal; mat.normalScale = new T.Vector2(0.3, 0.3);
        mat.roughness = 0.5; mat.roughnessMap = W.rough; mat.envMapIntensity = 0.45;
      } else {
        mat.color = ccol.c; const l = ccol.c.r + ccol.c.g + ccol.c.b;
        if (l < 0.5) {   // metallo nero degli espositori: verniciato a polvere, opaco, con la grana "a buccia d'arancia"
          const pm = powderMaps(T); metal = true; mat.userData.metal = true;
          mat.color = new T.Color(real ? 0x2e2e31 : 0x232327).convertSRGBToLinear(); mat.roughness = real ? 0.5 : 0.88; mat.metalness = 0; mat.envMapIntensity = real ? 1 : 0.12;   // realistica: nero verniciato a polvere; i riflessi della sala chiara (envMap a parte, realLights) gli danno il volume
          mat.normalMap = pm.normal; mat.normalScale = new T.Vector2(real ? 0.16 : 0.45, real ? 0.16 : 0.45); mat.roughnessMap = pm.rough;   // realistica: la grana fine, appena visibile nei riflessi
        }
        if (ccol.a < 1) { mat.transparent = true; mat.opacity = ccol.a; }
      }
      // angoli tondi del CSS (specchio tondo, top del lavabo stondato, vasca): la forma vera, non il rettangolo
      let g = roundShape(T, cs, w, h);
      if (!g) {
        g = new T.PlaneGeometry(1, 1); g.translate(0.5, -0.5, 0); g.scale(w, h, 1); g.scale(1, -1, 1);   // piano w×h con origine in alto a sinistra (y verso il basso dopo il ribaltamento)
        // il ribaltamento gira anche il verso dei triangoli: rimesso giusto, se no la luce vera (pianta realistica) arriva dal lato sbagliato
        if (real) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
      }
      // la foto sta sullo stesso piano del pannello sotto: la stacco appena verso chi guarda, così non si mescolano a puntini
      if (photo) g.translate(0, 0, 0.08);
      if (real && g.type === 'PlaneGeometry' && mat.isMeshStandardMaterial) { g.setAttribute('aF', g.attributes.uv.clone()); mat.userData.fao = new T.Vector4(0, 0, 0, 0); }   // ombre tra i pezzi (faoBake): dove sta il punto sulla faccia
      const bevel = metal && real && g.type === 'PlaneGeometry';
      if (bevel) { g.setAttribute('aE', g.attributes.uv.clone()); mat.userData.sz = new T.Vector2(w, h); mat.userData.be = new T.Vector4(1, 1, 1, 1); }   // per gli spigoli: dove è il bordo (0..1), la misura e quali bordi smussare (bevEdges)
      if (metal) { const k = real ? 8 : 18, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / k, uv.getY(i) * h / k); }   // grana sempre della stessa misura (k cm per ripetizione)
      if (woodEl) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 120, uv.getY(i) * h / 60); }   // la tela del legno: 120 × 60 cm
      if (uvMap) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const q = uvMap(uv.getX(i), uv.getY(i)); uv.setXY(i, q[0], q[1]); } }
      const mesh = new T.Mesh(g, mat); mesh.matrixAutoUpdate = false;
      if (real) {
        mesh.receiveShadow = true; mesh.castShadow = shadows && !vetroEl && (logoEl || (!face && !floor && !glassEl && w * h > (metal ? 150 : 1500)));   // anche i montanti: la loro ombra sulle lastre   // ombre: muri, box, pannelli grandi (il vetro lascia passare il sole)
        if (lampEl) { this.glow(mesh, w, h, ccol); mat.userData.lamp = true; }
        if (mirEl && g.type !== 'PlaneGeometry') this.mirHalo(mesh, w, h);   // specchio tondo: la luce LED dietro
        if (fin) mat.userData.fin = fin;
        if (!fin && !floor && !plaster && !metal && !mirEl && !chromeEl && !vetroEl && !cerEl && !woodEl && mat.envMapIntensity > 0.27) mat.envMapIntensity = 0.27;
        if (mat.isMeshStandardMaterial) mat.onBeforeCompile = floor ? (this.reflOn ? rglShR : rglShF) : bevel ? rglShM : vetroEl ? rglShG : mirEl ? rglShMir : rglShO;
        if (floor) this.floors.push(mesh);
        if (floor || el.closest('[data-wall="pbg"]')) this.flat.push(mesh);   // a terra: non si riflettono
      }
      const D = this.isDyn(el) ? el : findDyn(el);
      const staticM = D === el ? new DOMMatrix() : relTo(el, D);   // senza antenato mobile: fino alla stanza
      mesh.userData = { el, D, staticM, self: D === el, item: el.closest('.ritem'), wall: el.closest('[data-wall]'), photo,
        strip: (cerEl || woodEl) && g.type === 'PlaneGeometry' && w <= 6 && h > w };   // spicchio di un angolo tondo (bxRB): normali lisce
      this.view.add(mesh); this.meshes.push(mesh);
      if (D && !this.dyn.has(D)) this.dyn.set(D, null);
    }
    this.lights = null;
    if (real) {   // il soffitto: da dentro (camminata, tour) e nel riflesso del pavimento; dall'alto il negozio resta aperto
      const H = room.h || 300, Wt = this.AM.wall, cg = new T.PlaneGeometry(room.w, room.d), uv = cg.attributes.uv, wc = new T.Color((AMB_WALLS[A.w] || AMB_WALLS.bia)[1]);
      let cm;
      if (A.l === 'uff') {   // luce Ufficio: controsoffitto a quadrotti con i pannelli LED accesi
        const ck = room.w + 'x' + room.d;   // uno solo, rifatto se cambia la misura del negozio
        if (!this.ceilUff || this.ceilUff.k !== ck) {
          if (this.ceilUff) { this.ceilUff.map.dispose(); this.ceilUff.glow.dispose(); if (this.ceilUff.hot) this.ceilUff.hot.dispose(); }
          this.ceilUff = Object.assign(ambCeilUff(room.w, room.d, null, Math.min(8, this.rdr.capabilities.getMaxAnisotropy()), RGL_PHONE ? 1024 : 1600), { k: ck });
        }
        const cu = this.ceilUff;
        const us = (room.plan.lights || []).some(o => o.k !== 'bin');   // coi faretti i pannelli sono più bassi: il soffitto non resta tutto bianco
        cm = new T.MeshStandardMaterial({ map: cu.map, roughness: 0.95, side: T.DoubleSide, envMapIntensity: 0.2, emissive: new T.Color(us ? 0xfff3e6 : 0xffffff), emissiveMap: cu.glow, emissiveIntensity: us ? 1.6 : 3.2 });
      } else {
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * room.w / Wt.rep, uv.getY(i) * room.d / Wt.rep);
        cm = new T.MeshStandardMaterial({ map: Wt.map, normalMap: Wt.normalMap, normalScale: new T.Vector2(0.5, 0.5), roughness: 0.95, side: T.DoubleSide, envMapIntensity: 0.27,
          emissive: wc.clone().convertSRGBToLinear().multiplyScalar(A.l === 'cal' ? 0.03 : 0.22) });
      }
      const ce = this.ceil = new T.Mesh(cg, cm); ce.matrixAutoUpdate = false; ce.visible = false; ce.receiveShadow = false;
      ce.matrix.fromArray(new DOMMatrix().translate(room.w / 2, -H, room.d / 2).rotate(90, 0, 0).toFloat32Array());
      this.view.add(ce);
    } else this.ceil = null;
    if (real) this.realLights(A, shadows);
    else {
      this.scene.add(new T.HemisphereLight(0xffffff, 0xb5b0a6, 0.95));
      const sun = new T.DirectionalLight(0xfff6ec, 0.85); sun.position.set(-0.4, 1, 0.8); this.scene.add(sun);
      if (!this.envTex) this.envTex = showroomEnv(T, this.rdr);
      this.scene.environment = this.envTex;
    }
    this.updateMatrices(true);
    if (real) try { this.smoothStrips(); } catch (e) { console.warn('spicchi', e); }
    if (real) try { this.bevEdges(); } catch (e) { console.warn('spigoli', e); }
    if (real && this.reflOn) this.floorLevel();
    this.poke(2500);
  },
  /* quello che sta a terra negli espositori e nei box (pedane, pavimenti posati: alti meno di 3 cm) non si riflette nel
     pavimento (lo coprirebbe da sotto); i pavimenti posati lucidi e lappati riflettono come il pavimento, ma più netti */
  floorLevel() {
    const T = this.T, v = new T.Vector3(), nz = new T.Vector3();
    for (const m of this.meshes) {
      if (!m.userData.item || this.floors.includes(m)) continue;
      const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox;
      let top = -Infinity;
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { v.set(x, y, z).applyMatrix4(m.matrix); top = Math.max(top, -v.y); }
      if (top > 3) continue;
      this.flat.push(m);
      const t = m.material, f = t.userData && t.userData.fin;
      if (!f || (f.name !== 'lucido' && f.name !== 'lappato') || !t.isMeshStandardMaterial) continue;
      nz.set(0, 0, 1).transformDirection(m.matrix); if (Math.abs(nz.y) < 0.9) continue;   // solo le facce in piano
      t.userData.refl = f.name === 'lucido' ? [new T.Vector3(1, 0.16, 0.3), new T.Vector2(0.045, 230)] : [new T.Vector3(0.7, 0.1, 1), new T.Vector2(0.07, 160)]; t.onBeforeCompile = rglShP; t.needsUpdate = true;
    }
  },
  /* specchio tondo retroilluminato: l'anello di luce LED sul muro intorno al bordo */
  mirHalo(mesh, w, h) {
    const T = this.T;
    if (!this.haloTex) {
      const cv = ctCanvas(256, 256, (x, W, H) => {
        const r0 = 1 / 1.5, g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(r0 - 0.015, 'rgba(255,255,255,0)'); g.addColorStop(r0, 'rgba(255,255,255,1)');
        g.addColorStop(r0 + 0.03, 'rgba(255,255,255,.42)'); g.addColorStop(r0 + 0.11, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
      });
      this.haloTex = ambTex(cv, false, true, null, 1);
    }
    const S = Math.max(w, h) * 1.5, hm = new T.Mesh(new T.PlaneGeometry(S, S), new T.MeshBasicMaterial({ map: this.haloTex, color: new T.Color(0xffd9a6),
      blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide }));
    hm.position.set(w / 2, h / 2, -2.2); mesh.add(hm); (this.sprites || (this.sprites = [])).push(hm);
  },
  /* posizione di ogni pezzo: (antenato che si muove, ricalcolato) × (parte fissa calcolata una volta) */
  updateMatrices(all) {
    const root = document.getElementById('roomScene');
    const memo = new Map();
    const rel = e => { if (!e) return new DOMMatrix(); if (memo.has(e)) return memo.get(e); let p = e.parentElement; while (p && p !== root && !this.isDyn(p)) p = p.parentElement;
      // da e fino al prossimo antenato mobile: parte fissa ricalcolata (pochi livelli)
      let m = new DOMMatrix(); for (let x = e; x && x !== root && (x === e || !this.isDyn(x)); x = x.parentElement) m = this.local(x).multiply(m);
      const r = (p && p !== root ? rel(p) : new DOMMatrix()).multiply(m); memo.set(e, r); return r; };
    for (const mesh of this.meshes) {
      const u = mesh.userData;
      if (!all && !u.D) continue;
      const m = u.D ? (u.self ? rel(u.D) : rel(u.D).multiply(u.staticM)) : u.staticM;
      mesh.matrix.fromArray(m.toFloat32Array()); mesh.matrixWorldNeedsUpdate = true;
    }
  },
  /* angoli tondi dei sanitari (bxRB: spicchi piani uno accanto all'altro): su ogni bordo la normale a metà tra i due spicchi,
     ai bordi esterni quella che continua la curva. La luce e i riflessi scorrono sulla curva senza le facce */
  smoothStrips() {
    const T = this.T, S = this.meshes.filter(m => m.userData.strip);
    if (S.length < 2) return;
    const I = S.map(m => {
      const p = m.geometry.attributes.position; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < p.count; i++) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
      const ym = (y0 + y1) / 2, M3 = new T.Matrix3().setFromMatrix4(m.matrix);
      return { m, x0, x1, E: [new T.Vector3(x0, ym, 0).applyMatrix4(m.matrix), new T.Vector3(x1, ym, 0).applyMatrix4(m.matrix)],
        n: new T.Vector3(0, 0, 1).applyMatrix3(M3.clone().invert().transpose()).normalize(), M3 };
    });
    const nb = (a, e) => { let best = null, bd = 1.3;
      I.forEach(b => { if (b === a || b.n.dot(a.n) < 0.82 || b.n.dot(a.n) > 0.9999) return; b.E.forEach(q => { const d = q.distanceTo(a.E[e]); if (d < bd) { bd = d; best = b; } }); });
      return best; };
    I.forEach(a => {
      const B = [nb(a, 0), nb(a, 1)]; if (!B[0] && !B[1]) return;
      const N = B.map(b => b ? a.n.clone().add(b.n).normalize() : null);
      for (let e = 0; e < 2; e++) if (!N[e]) N[e] = a.n.clone().multiplyScalar(2).sub(N[1 - e]).normalize();   // fine della curva: continua
      const loc = N.map(v => v.clone().applyMatrix3(a.M3.clone().transpose()).normalize()), p = a.m.geometry.attributes.position, nr = a.m.geometry.attributes.normal;
      for (let i = 0; i < p.count; i++) { const v = Math.abs(p.getX(i) - a.x0) < Math.abs(p.getX(i) - a.x1) ? loc[0] : loc[1]; nr.setXYZ(i, v.x, v.y, v.z); }
      nr.needsUpdate = true;
    });
  },
  /* spigoli del metallo nero: smussati solo quelli veri. Niente smusso dove il pezzo continua in un altro sullo stesso piano (una
     traversa o un binario che passa sui montanti, due pezzi uno sopra l'altro: si vedevano come tagli), né sulla base a terra degli
     espositori a carrelli (la vasca: dritta; i carrelli che scorrono sì). Due facce sullo stesso piano che si sovrappongono: la più
     piccola un filo indietro, così vince sempre la grande (prima si alternavano e il bordo della piccola tagliava la grande) */
  /* ombre tra i pezzi degli espositori, per le foto: per ogni faccia una griglia di punti (~3,5 cm) e da ognuno 16 raggi nella
     mezza sfera davanti; quanto sono chiusi entro 35 cm dai pezzi dello stesso espositore (il ripiano sopra, il tozzetto accanto,
     i fianchi della teca, la lastra vicina) = quanta luce della sala arriva lì. Nello shader moltiplica la luce rimbalzata e, come
     le ombre di contatto, quella dei pannelli del soffitto (che nel 3D non sanno fare ombra e passavano attraverso i ripiani).
     Una volta per costruzione della scena (le foto delle viste la riusano) */
  faoBake() {
    this.updateVisibility();
    // rifatta se qualcosa si è mosso o è sparito (un carrello aperto, la pagina col girevole aperto)
    let sig = 0; this.meshes.forEach((m, i) => { if (m.visible && m.userData.item) { const e = m.matrix.elements; sig += (i % 97 + 1) * (e[12] + 3 * e[13] + 7 * e[14] + e[0] + e[5]); } });
    sig = Math.round(sig * 10);
    if (this.fao && this.fao.sig === sig) return this.fao;
    this.faoFree();
    const T = this.T, V = T.Vector3, RM = 35, NR = 12, t0 = performance.now();
    const ms = this.meshes.filter(m => m.visible && m.userData.item && m.geometry && m.geometry.attributes.aF && m.material && m.material.userData && m.material.userData.fao
      && !m.material.userData.glass && !m.material.userData.mir && !m.material.transparent);
    const F = ms.map(m => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, z = (b.min.z + b.max.z) / 2, M = m.matrix;
      const o = new V(b.min.x, b.min.y, z).applyMatrix4(M), ex = new V(b.max.x, b.min.y, z).applyMatrix4(M).sub(o), ey = new V(b.min.x, b.max.y, z).applyMatrix4(M).sub(o);
      const n = ex.clone().cross(ey).normalize(), no = new V(0, 0, 1).applyMatrix3(new T.Matrix3().setFromMatrix4(M).invert().transpose()).normalize();
      return { m, o, ex, ey, n, no, c: o.clone().addScaledVector(ex, 0.5).addScaledVector(ey, 0.5), r: 0.5 * Math.hypot(ex.length(), ey.length()), lx: ex.length(), ly: ey.length(), it: m.userData.item }; });
    const byIt = new Map(); F.forEach(f => { if (!byIt.has(f.it)) byIt.set(f.it, []); byIt.get(f.it).push(f); });
    // direzioni (coseno) ben sparse, girate per ogni punto
    const D = []; for (let i = 0; i < NR; i++) { let x = 0, f = 1, k = i + 1; while (k > 0) { f /= 2; x += f * (k % 2); k >>= 1; } const a = 2 * Math.PI * (i + 0.5) / NR, r = Math.sqrt(x); D.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - x)]); }
    const tiles = []; let total = 0;
    byIt.forEach(L => L.forEach(A => {
      if (A.lx < 0.5 || A.ly < 0.5) return;
      // chi fa ombra: i pezzi vicini, non le strisce sottili (bordi delle piastrelle e dei tozzetti: quasi niente), divisi per lato
      const N0 = A.no, C = L.filter(B => B !== A && Math.min(B.lx, B.ly) >= 1.2 && B.c.distanceTo(A.c) < A.r + B.r + RM);
      const res = L0 => Math.max(2, Math.min(40, Math.round(L0 / Math.min(4, Math.max(2, L0 / 32))) + 1)), rx = res(A.lx), ry = res(A.ly);
      const out = new Uint8Array(rx * ry * 2);
      const side = sg => { const S = C.filter(B => [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => B.o.clone().addScaledVector(B.ex, a).addScaledVector(B.ey, b).sub(A.c).dot(N0) * sg > 0.05));
        const cb = new Float64Array(S.length * 12); S.forEach((B, k) => { const q = k * 12; cb[q] = B.o.x; cb[q + 1] = B.o.y; cb[q + 2] = B.o.z; cb[q + 3] = B.n.x; cb[q + 4] = B.n.y; cb[q + 5] = B.n.z;
          const ex2 = B.ex.lengthSq(), ey2 = B.ey.lengthSq(); cb[q + 6] = B.ex.x / ex2; cb[q + 7] = B.ex.y / ex2; cb[q + 8] = B.ex.z / ex2; cb[q + 9] = B.ey.x / ey2; cb[q + 10] = B.ey.y / ey2; cb[q + 11] = B.ey.z / ey2; });
        return cb; };
      const CB = [side(1), side(-1)];
      if (!CB[0].length && !CB[1].length) { out.fill(255); tiles.push({ A, rx, ry, out }); total += rx * ry; return; }
      const N = A.no, tu = A.ex.clone().normalize(), tv = N.clone().cross(tu).normalize(), ix = Math.min(0.45, 0.4 / A.lx), iy = Math.min(0.45, 0.4 / A.ly);
      for (let j = 0; j < ry; j++) for (let i = 0; i < rx; i++) {
        const u = Math.min(1 - ix, Math.max(ix, i / (rx - 1))), v = Math.min(1 - iy, Math.max(iy, j / (ry - 1)));
        const rot = (i * 0.618 + j * 0.382) * Math.PI * 2, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let sd = 0; sd < 2; sd++) {   // i due lati della faccia (lo shader prende quello che si vede)
        const cb = CB[sd]; if (!cb.length) { out[(j * rx + i) * 2 + sd] = 255; continue; }
        const sg = sd ? -1 : 1, px = A.o.x + A.ex.x * u + A.ey.x * (1 - v) + N.x * 0.15 * sg, py = A.o.y + A.ex.y * u + A.ey.y * (1 - v) + N.y * 0.15 * sg, pz = A.o.z + A.ex.z * u + A.ey.z * (1 - v) + N.z * 0.15 * sg;
        let occ = 0;
        for (const [a0, b0, cz] of D) {
          const a = a0 * cr - b0 * sr, b = a0 * sr + b0 * cr, c = cz * sg, dx = tu.x * a + tv.x * b + N.x * c, dy = tu.y * a + tv.y * b + N.y * c, dz = tu.z * a + tv.z * b + N.z * c;
          let tm = RM;
          for (let q = 0; q < cb.length; q += 12) {
            const den = dx * cb[q + 3] + dy * cb[q + 4] + dz * cb[q + 5]; if (den > -1e-6 && den < 1e-6) continue;
            const t = ((cb[q] - px) * cb[q + 3] + (cb[q + 1] - py) * cb[q + 4] + (cb[q + 2] - pz) * cb[q + 5]) / den; if (t <= 0.05 || t >= tm) continue;
            const qx = px + dx * t - cb[q], qy = py + dy * t - cb[q + 1], qz = pz + dz * t - cb[q + 2], s1 = qx * cb[q + 6] + qy * cb[q + 7] + qz * cb[q + 8]; if (s1 < 0 || s1 > 1) continue;
            const s2 = qx * cb[q + 9] + qy * cb[q + 10] + qz * cb[q + 11]; if (s2 < 0 || s2 > 1) continue;
            tm = t;
          }
          if (tm < RM) { const k = tm / RM; occ += 1 - k * k; }
        }
        out[(j * rx + i) * 2 + sd] = Math.round(255 * (1 - occ / NR));
        }
      }
      // pochi raggi per punto: una sfumatura 3×3 toglie le macchie (dentro la faccia)
      const sm = new Uint8Array(out.length);
      for (let j = 0; j < ry; j++) for (let i = 0; i < rx; i++) for (let sd = 0; sd < 2; sd++) { let t = 0, w = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= rx || y >= ry) continue; const k = (a ? 1 : 2) * (b ? 1 : 2); t += out[(y * rx + x) * 2 + sd] * k; w += k; }
        sm[(j * rx + i) * 2 + sd] = Math.round(t / w); }
      tiles.push({ A, rx, ry, out: sm }); total += rx * ry;
    }));
    if (!tiles.length) return null;
    // tutte le griglie in una texture (a righe)
    const W = 2048; let x = 0, y = 0, rh = 0; tiles.forEach(t => { if (x + t.rx > W) { x = 0; y += rh; rh = 0; } t.x = x; t.y = y; x += t.rx; rh = Math.max(rh, t.ry); });
    const H = y + rh, data = new Uint8Array(W * H * 4).fill(255);
    tiles.forEach(t => { for (let j = 0; j < t.ry; j++) for (let i = 0; i < t.rx; i++) { const p = ((t.y + j) * W + t.x + i) * 4; const q = (j * t.rx + i) * 2; data[p] = t.out[q]; data[p + 1] = t.out[q + 1]; }
      t.A.m.material.userData.fao.set(t.x, t.y, t.rx, t.ry); });
    const tex = new T.DataTexture(data, W, H, T.RGBAFormat); tex.minFilter = tex.magFilter = T.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    this.fao = { tex, W, H, sig, n: tiles.length, ms: Math.round(performance.now() - t0) };
    return this.fao;
  },
  faoFree() {
    if (this.fao) { this.fao.tex.dispose(); this.fao = null; }
    if (this.U) { this.U.uFAOn.value = 0; this.U.tFAO.value = this.U.white; }
  },
  bevEdges() {
    const T = this.T, G = new Map();
    this.meshes.forEach(m => { const t = m.material; if (!t || !t.userData || !t.userData.be || !t.userData.sz) return;
      const it = m.userData.item, D = m.userData.D;
      if (it && D === it && it.querySelector('.holder')) { t.userData.be.set(0, 0, 0, 0); return; }   // la base a terra dei carrelli
      const k = D || it || this; if (!G.has(k)) G.set(k, []); G.get(k).push(m); });
    const v = new T.Vector3();
    G.forEach(L => {
      if (L.length < 2) return;
      const I = L.map(m => { const sz = m.material.userData.sz, inv = m.matrix.clone().invert();
        return { m, w: sz.x, h: sz.y, inv, n: new T.Vector3(0, 0, 1).applyMatrix3(new T.Matrix3().setFromMatrix4(m.matrix).invert().transpose()).normalize() }; });
      const cov = (a, b, x, y) => { v.set(x, y, 0).applyMatrix4(a.m.matrix).applyMatrix4(b.inv); return Math.abs(v.z) < 0.25 && v.x > -0.02 && v.x < b.w + 0.02 && v.y > -0.02 && v.y < b.h + 0.02; };
      I.forEach(a => {
        const P = I.filter(b => b !== a && Math.abs(b.n.dot(a.n)) > 0.99);
        if (!P.length) return;
        const E = [t => [-0.3, t * a.h], t => [a.w + 0.3, t * a.h], t => [t * a.w, -0.3], t => [t * a.w, a.h + 0.3]], be = a.m.material.userData.be;
        E.forEach((f, e) => { let c = 0; for (let i = 0; i < 9; i++) { const [x, y] = f(0.1 + 0.1 * i); if (P.some(b => cov(a, b, x, y))) c++; } be.setComponent(e, c >= 5 ? 0 : 1); });
        // sovrapposta a una più grande sullo stesso piano: un filo indietro
        const A = a.w * a.h; let back = false;
        for (const b of P) { if (b.w * b.h <= A) continue; let hit = 0; for (let i = 1; i < 5 && !hit; i++) for (let j = 1; j < 5; j++) if (cov(a, b, a.w * i / 5, a.h * j / 5)) { hit = 1; break; } if (hit) { back = true; break; } }
        if (back) { a.m.geometry.translate(0, 0, -0.06); a.m.geometry.computeBoundingSphere(); }
      });
    });
  },
  updateVisibility() {
    for (const mesh of this.meshes) {
      const u = mesh.userData;
      mesh.visible = !(u.item && u.item.style.visibility === 'hidden') && !(u.wall && (u.wall.style.display === 'none' || u.wall.style.visibility === 'hidden'));   // muri della pianta tagliati: visibility
    }
  },
  updateCamera() {
    const T = this.T, box = document.getElementById('room3d'), root = document.getElementById('roomScene');
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return false;
    const csb = getComputedStyle(box), P = parseFloat(csb.perspective) || 2400;
    const [pox, poy] = csb.perspectiveOrigin.split(' ').map(v => parseFloat(v) || 0);
    const tr = getComputedStyle(root).transform, view = tr && tr !== 'none' ? new DOMMatrix(tr) : new DOMMatrix();
    this.view.matrix.fromArray(this.flip.multiply(view).toFloat32Array()); this.view.matrixWorldNeedsUpdate = true;
    if (this.U) this.U.uW2S.value.copy(this.view.matrix).invert();
    if (this.lights) this.placeLights();
    const hd = typeof roomHD !== 'function' || roomHD(), pr = this.fixPR || Math.min(window.devicePixelRatio || 1, hd ? (RGL_PHONE ? 2 : 3) : 1.5);   // HD: densità piena dello schermo (telefono al massimo 2×: memoria); fixPR: mentre si fanno le foto della proposta
    if (this._w !== W || this._h !== H || this._pr !== pr) { this.rdr.setPixelRatio(pr); this.rdr.setSize(W, H, false); this._w = W; this._h = H; this._pr = pr; }
    const fw = 2 * Math.max(pox, W - pox), fh = 2 * Math.max(poy, H - poy);
    if (!this.camera) this.camera = new T.PerspectiveCamera(30, 1, 5, 100000);
    // fin dove si vede: tutta la stanza, anche con la telecamera lontana (tour dall'alto sul telefono), se no il fondo si taglia
    let far = P * 6;
    if (typeof room !== 'undefined' && room) for (const x of [0, room.w || 0]) for (const y of [0, -(room.h || 300)]) for (const z of [0, room.d || 0]) far = Math.max(far, (P - view.transformPoint(new DOMPoint(x, y, z)).z) * 1.3);
    const c = this.camera; c.fov = 2 * Math.atan(fh / 2 / P) * 180 / Math.PI; c.aspect = fw / fh; c.near = P * 0.05; c.far = far;
    c.position.set(pox, -poy, P); c.lookAt(pox, -poy, 0); c.setViewOffset(fw, fh, fw / 2 - pox, fh / 2 - poy, W, H); c.updateProjectionMatrix();
    return true;
  },
  /* disegno: nella pianta realistica prima le ombre di contatto aggiornate e il riflesso del pavimento (che calcola anche
     le ombre delle luci), poi la vista che li usa */
  draw(ao) {
    let re = false;
    if (this.ceil) {
      const e = this.camera.position.clone().applyMatrix4(this.U.uW2S.value);   // occhi nelle misure del negozio (y in giù)
      const m = this.ceilAll || 0;   // foto della proposta: anche con la telecamera appena fuori (m cm)
      this.ceilIn = -e.y < (room.h || 300) - 2 && e.x > -m && e.x < room.w + m && e.z > -m && e.z < room.d + m;
      this.ceil.visible = this.ceilIn;
    }
    if (this.real && this.U) { this.aoTick(); if (this.reflOn && this.floors.length) re = this.reflPass(); }
    this.rdr.shadowMap.autoUpdate = !re; this.rdr.render(this.scene, this.camera); this.rdr.shadowMap.autoUpdate = true;
    // ombre di contatto anche nel 3D che giri (le foto realistiche fanno le loro, più fini: ao false)
    if (ao !== false && this.real && this.U && !this.noSSAO && !this.noAOLive && (typeof roomHD !== 'function' || roomHD()) && (this.rdr.capabilities.isWebGL2 || !!this.rdr.extensions.get('WEBGL_depth_texture')))
      try { this.aoLive(typeof ao === 'number' ? ao : 0); } catch (e) { console.warn('ombre di contatto', e); this.noAOLive = true; this.rdr.setRenderTarget(null); }
  },
  /* fuori dalla finestra: cielo chiaro e un po' di verde in basso (giorno), grigio chiaro (ufficio), blu scuro (sera); più luminoso del negozio */
  sky(l) {
    this.skyTex = this.skyTex || {};
    if (!this.skyTex[l]) {
      const C = { nat: ['#d4e6f7', '#f2f6f8', '#e6ece2', '#c9d3bf'], uff: ['#dde5ee', '#f1f3f5', '#e3e6e2', '#cdd1c9'], cal: ['#0b1426', '#1d2940', '#2a3244', '#1a1e28'] }[l] || [];
      const cv = ctCanvas(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, C[0]); g.addColorStop(0.55, C[1]); g.addColorStop(0.62, C[2]); g.addColorStop(1, C[3]); x.fillStyle = g; x.fillRect(0, 0, w, h); });
      this.skyTex[l] = ambTex(cv, false, false, null, 1);
    }
    return this.skyTex[l];
  },
  /* alone intorno alle luci accese (faretti, strisce LED): si vede anche nel riflesso del pavimento */
  glow(mesh, w, h, ccol) {
    const T = this.T;
    this.glowT();
    const n = w > 2 * h ? Math.max(1, Math.round(w / 10)) : 1, sz = n > 1 ? 26 : Math.min(46, Math.max(w, h) * 4);   // striscia LED: tanti aloni piccoli e fitti; la lente di un faretto piccolo, un alone piccolo
    for (let i = 0; i < n; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: this.glowTex, color: ccol ? ccol.c : 0xffffff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: n > 1 ? 0.16 : 0.55, toneMapped: false }));
      sp.position.set(n > 1 ? w * (i + 0.5) / n : w / 2, h / 2, 0); sp.scale.set(sz, sz, 1); mesh.add(sp); (this.sprites || (this.sprites = [])).push(sp);
    }
  },
  glowT() {
    const T = this.T;
    if (!this.glowTex) {
      const cv = ctCanvas(64, 64, (x, W, H) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
      this.glowTex = ambTex(cv, false, true, null, 1);
    }
    return this.glowTex;
  },
  /* le luci in luce vera per i riflessi delle foto: lenti dei faretti ×25 (lamps), pannelli LED del soffitto ×k (solo i pannelli:
     il resto del soffitto si spegne del suo bagliore finto). Ritorna cosa rimettere: hdrLights(st) rimette */
  hdrLights(on, k, lamps = true) {
    if (on !== true) { if (on) on.reverse().forEach(([o, p, v]) => { o[p] = v; }); return null; }
    const T = this.T, st = [], set = (o, p, v) => { st.push([o, p, o[p]]); o[p] = v; };
    try {
    if (lamps) this.meshes.forEach(m => { const t = m.material; if (t && t.userData && t.userData.lamp) set(t, 'color', t.color.clone().multiplyScalar(25)); });
    const cu = this.ceilUff, cm = this.ceil && this.ceil.material;
    if (k && cu && cm && cm.emissiveMap === cu.glow) {
      if (!cu.hot) {   // dal bagliore del soffitto solo i pannelli accesi (DataTexture rgba, o una immagine)
        const src = cu.glow.image;
        if (src && src.data) {
          const a = new Uint8Array(src.data.length);
          for (let i = 0; i < a.length; i += 4) { const v = Math.max(0, Math.min(255, (src.data[i + 1] - 150) * 2.5)); a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
          cu.hot = cu.glow.clone(); cu.hot.image = { data: a, width: src.width, height: src.height }; cu.hot.needsUpdate = true;
        } else if (src && src.width) {
          const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
          const x = cv.getContext('2d'); x.drawImage(src, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data;
          for (let i = 0; i < a.length; i += 4) { const v = Math.max(0, Math.min(255, (a[i + 1] - 150) * 2.5)); a[i] = a[i + 1] = a[i + 2] = v; }
          x.putImageData(d, 0, 0); cu.hot = cu.glow.clone(); cu.hot.image = cv; cu.hot.needsUpdate = true;
        }
      }
      if (cu.hot) { set(cm, 'emissiveMap', cu.hot); set(cm, 'emissiveIntensity', cm.emissiveIntensity * k); }
    }
    } catch (e) { console.warn('luci in luce vera', e); this.hdrLights(st); return null; }
    return st;
  },
  /* i riflessi delle lenti dei faretti sulle lastre lucide, lappate e satinate in piedi (pareti dei box, lastre grandi): dove la
     lente si specchia nella lastra verso chi guarda, se la lente guarda da quella parte e niente la copre, un punto di luce con l'alone
     (lucido piccolo e netto, lappato più largo e morbido, satinato una macchia leggera). I pavimenti li fa il riflesso vero */
  glints() {
    const T = this.T, c = this.camera, out = [], V = () => new T.Vector3(), W2S3 = new T.Matrix3().setFromMatrix4(this.U.uW2S.value);
    const spots = (this.lights || []).map(q => q.l).filter(l => l.isSpotLight && l.userData.us != null && l.intensity > 0);
    if (!spots.length) return out;
    this.updateVisibility(); this.scene.updateMatrixWorld(true);
    const C = V().setFromMatrixPosition(c.matrixWorld), vis = this.meshes.filter(m => m.visible), tex = this.glowT(), inv = new T.Matrix4();
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // per finitura: forza, larghezza dell'alone (per cm di distanza), nucleo, alone, bagliore largo (in misure della lente riflessa)
    const K = { lucido: [1, 1, 3, 9, 20], lappato: [0.9, 1.8, 3.6, 13, 26], satinato: [0.45, 5, 0, 26, 0] };
    const S = spots.map(l => ({ l, p: V().setFromMatrixPosition(l.matrixWorld), ax: V().setFromMatrixPosition(l.target.matrixWorld).sub(V().setFromMatrixPosition(l.matrixWorld)).normalize() }));
    for (const m of vis) {
      const t = m.material, f = t && t.userData && t.userData.fin, k = f && K[f.name];
      if (!k || m.geometry.type !== 'PlaneGeometry') continue;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const B = m.geometry.boundingBox;
      if ((B.max.x - B.min.x) * (B.max.y - B.min.y) < 2500) continue;   // le lastre grandi, non i campioni piccoli
      const nW = V().set(0, 0, 1).transformDirection(m.matrixWorld); if (Math.abs(nW.clone().applyMatrix3(W2S3).normalize().y) > 0.7) continue;
      inv.copy(m.matrixWorld).invert(); const Cl = C.clone().applyMatrix4(inv);
      for (const { l, p, ax } of S) {
        const Sl = p.clone().applyMatrix4(inv); if (Cl.z * Sl.z <= 0) continue;
        const X = Cl.clone().lerp(V().set(Sl.x, Sl.y, -Sl.z), Cl.z / (Cl.z + Sl.z));
        if (X.x < B.min.x + 2 || X.x > B.max.x - 2 || X.y < B.min.y + 2 || X.y > B.max.y - 2) continue;
        const Xw = X.applyMatrix4(m.matrixWorld), d = Xw.clone().sub(p), dist = d.length(); d.normalize();
        // la lente vista dalla lastra: piena dentro il fascio, fuori (di lato) ancora accesa ma meno, di spalle niente
        const ca = ax.dot(d), beam = Math.max(ss(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra)), ca), 0.5 * ss(Math.cos(1.45), Math.cos(0.5), ca)); if (beam < 0.03) continue;
        const ns = nW.clone().multiplyScalar(Cl.z > 0 ? 1 : -1), o = Xw.clone().addScaledVector(ns, 0.5);
        const blk = new T.Raycaster(o, p.clone().sub(o).normalize(), 0, Math.max(1, dist - 14)).intersectObjects(vis, false).find(h => h.object !== m);
        if (blk) continue;
        const vd = C.clone().sub(Xw), dC = vd.length(); vd.normalize();
        const F = 0.04 + 0.96 * Math.pow(1 - Math.abs(vd.dot(nW)), 5), core = Math.max(1.5, 5.4 * dC / (dC + dist)), w = Math.min(1, beam * (0.8 + 3 * F));
        // la lente è molto più luminosa di tutto il resto: anche il 5% che la lastra riflette è bianco pieno (il nucleo), poi l'alone
        // largo quanto la lastra è ruvida e, sulle lucide e lappate, un bagliore tondo più largo e leggero (niente stelle)
        const wh = l.color.clone().lerp(new T.Color(1, 1, 1), 0.6);
        const L = [];
        if (k[2]) L.push([tex, core * k[2], Math.min(1, 1.15 * w), wh]);
        L.push([tex, core * k[3] + dC * 0.012 * k[1], 0.5 * w * k[0], l.color]);
        if (k[4]) L.push([tex, core * k[4] + dC * 0.02 * k[1], 0.2 * w * k[0], l.color]);
        // un poco verso chi guarda (l'alone non entra nella lastra), ingrandito di quanto serve per restare della stessa misura
        L.forEach(([mp, sz, op, col]) => {
          const sh = Math.min(sz * 0.5, dC * 0.3), sp = new T.Sprite(new T.SpriteMaterial({ map: mp, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, toneMapped: false }));
          sp.position.copy(o).addScaledVector(vd, sh); const g = sz * (dC - sh) / dC; sp.scale.set(g, g, 1); sp.renderOrder = 5;
          this.scene.add(sp); out.push(sp);
        });
      }
    }
    return out;
  },
  /* valori in comune tra i materiali della pianta realistica (rglPatch) */
  rglU() {
    if (this.U) return; const T = this.T;
    const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat); white.needsUpdate = true;
    this.U = { uW2S: { value: new T.Matrix4() }, uAOMap: { value: white }, uAOBox: { value: new T.Vector4(0, 0, 1, 1) }, uAOOn: { value: 0 },
      tRefl: { value: null }, uTexMat: { value: new T.Matrix4() }, uRefl: { value: new T.Vector3() },
      tReflH: { value: white }, uRefl2: { value: new T.Vector2(0, 1e6) }, uReflS: { value: new T.Vector2() }, uEnvD: { value: 1 },
      uGI: { value: 0 }, tGI: { value: white }, uGIBox: { value: new T.Vector4(0, 0, 1, 1) }, uGIN: { value: new T.Vector2(1, 1) }, uReflHDR: { value: 0 }, uBev: { value: 0.45 },
      tFAO: { value: white }, uFAOn: { value: 0 }, uFAOs: { value: new T.Vector2(1, 1) } };
    Object.defineProperty(this.U, 'white', { value: white });
  },
  /* ── ombre di contatto (occlusione ambientale): il negozio visto dall'alto, con muri, colonne, scale ed espositori a
     terra che fanno buio intorno a sé (di più negli angoli, dove si sommano). Il pavimento la prende così com'è, pareti
     e box alla loro base, sempre meno salendo ── */
  aoShapes() {
    const P = room.plan, out = [];
    const quad = (cx, cz, r, pts) => { const c = Math.cos(r), s = Math.sin(r); out.push(pts.map(([a, b]) => [cx + a * c + b * s, cz - a * s + b * c])); };
    const rect = (cx, cz, r, ax, az, bx, bz) => quad(cx, cz, r, [[ax, az], [bx, az], [bx, bz], [ax, bz]]);
    const J = plJoints();
    P.walls.forEach(w => {
      const g = plG(w), ht = w.t / 2;
      plPieces(w, J).forEach(q => { if (q.glass || q.y0 > 0.5) return; out.push([[q.a, -ht], [q.b, -ht], [q.b, ht], [q.a, ht]].map(([u, n]) => [w.x1 + g.ux * u + g.nx * n, w.z1 + g.uz * u + g.nz * n])); });
    });
    P.cols.forEach(c => { if (c.round) out.push({ x: c.x, z: c.z, r: c.w / 2 }); else rect(c.x, c.z, 0, -c.w / 2, -c.d / 2, c.w / 2, c.d / 2); });
    P.stairs.forEach(s => rect(s.x, s.z, (s.rot || 0) * Math.PI / 180, -s.w / 2, -s.l / 2, s.w / 2, s.l / 2));
    room.items.forEach(it => {
      const d = DISP[it.disp], m = roomModels[it.id]; if (!d || !m || isUpper(it) || elevY(it) > 1) return;
      const r = (it.rot || 0) * Math.PI / 180, L = m.L / 2, Pz = m.P / 2;
      if (d.mode !== 'box') { rect(it.x, it.z, r, -L, -Pz, L, Pz); return; }
      // box: solo i suoi muri (dentro c'è il suo pavimento)
      const c = comps[it.comp], b = c && boxOf(c), t = BOX_T;
      rect(it.x, it.z, r, -L, -Pz, L, -Pz + t);
      if (b && boxHas(c, 1)) { const [x0, x1] = boxWallX(c, b), cx = (x0 + x1) / 2; rect(it.x, it.z, r, -cx, -Pz + t, b.L - cx, -Pz + t + b.P); out[out.length - 1].low = true; }   // la pedana del pavimento
      if (b && boxHas(c, 2)) rect(it.x, it.z, r, -L, -Pz, -L + t, -Pz + t + b.P2);
      if (b && boxHas(c, 3)) rect(it.x, it.z, r, L - t, -Pz, L, -Pz + t + b.P3);
    });
    return out;
  },
  aoBake() {
    const T = this.T, M = 80, x0 = -M, z0 = -M, W = room.w + 2 * M, D = room.d + 2 * M, k = Math.min(0.5, 1024 / Math.max(W, D));   // pixel per cm
    const cw = Math.ceil(W * k), ch = Math.ceil(D * k), mk = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
    // sagoma di tutto (unione), poi la sua ombra sfocata due volte: larga e leggera, stretta e più scura vicino al contatto
    const shapes = this.aoShapes(), fill = (cx, list) => { cx.fillStyle = '#000'; list.forEach(s => {
      cx.beginPath();
      if (s.r) cx.arc((s.x - x0) * k, (s.z - z0) * k, s.r * k, 0, 7); else s.forEach(([x, z], i) => cx[i ? 'lineTo' : 'moveTo']((x - x0) * k, (z - z0) * k));
      cx.closePath(); cx.fill();
    }); };
    const mask = mk(); fill(mask.getContext('2d'), shapes.filter(s => !s.low));
    const cv = mk(), x = cv.getContext('2d'), OFF = cw + 500;
    x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch);
    for (const [sg, a] of [[34, 0.45], [9, 0.5], [3, 0.4]]) { x.shadowColor = `rgba(0,0,0,${a})`; x.shadowBlur = 2 * sg * k; x.shadowOffsetX = OFF; x.shadowOffsetY = 0; x.drawImage(mask, -OFF, 0); }
    const data = new Uint8Array(x.getImageData(0, 0, cw, ch).data.buffer);
    // pedane dei box (1-2 cm): solo un'ombra stretta attorno, nel canale verde, che usa solo il pavimento della stanza (non la pedana stessa)
    const low = shapes.filter(s => s.low);
    if (low.length) {
      const ml = mk(); fill(ml.getContext('2d'), low);
      for (const [sg, a] of [[5, 0.4], [1.5, 0.5]]) { x.shadowColor = `rgba(0,0,0,${a})`; x.shadowBlur = 2 * sg * k; x.shadowOffsetX = OFF; x.shadowOffsetY = 0; x.drawImage(ml, -OFF, 0); }
      const g = x.getImageData(0, 0, cw, ch).data; for (let i = 1; i < data.length; i += 4) data[i] = g[i];
      ml.width = ml.height = 0;
    }
    mask.width = mask.height = cv.width = cv.height = 0;
    const t = new T.DataTexture(data, cw, ch, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;   // riga 0 = z0: v = (z - z0) / D
    if (this.aoTex) this.aoTex.dispose();
    this.aoTex = this.U.uAOMap.value = t; this.U.uAOBox.value.set(x0, z0, k / cw, k / ch);
  },
  /* rifatte quando gli espositori si spostano (al massimo ogni 150 ms); niente mentre il tour costruisce il negozio */
  aoTick() {
    this.U.uAOOn.value = !this.aoTex || (window.TOUR && TOUR.on && TOUR.mode === 'build') ? 0 : 1;
    const sig = room.items.map(i => i.x + ',' + i.z + ',' + (i.rot || 0) + ',' + elevY(i)).join('|');
    if (sig === this.aoSig) return;
    const now = performance.now();
    if (now - (this.aoT || 0) < 150) { this.poke(250); return; }
    this.aoT = now; this.aoSig = sig;
    try { this.aoBake(); } catch (e) { console.warn('ombre di contatto', e); }
    this.U.uAOOn.value = this.aoTex && !(window.TOUR && TOUR.on && TOUR.mode === 'build') ? 1 : 0;
  },
  /* ── riflesso del pavimento: la scena vista da una telecamera specchiata sotto il pavimento, in una texture
     (metà definizione, sfocata con le mipmap); il pavimento la prende di più guardandolo di sbieco (Fresnel) ── */
  reflPass() {
    const T = this.T, c = this.camera, f = this.floors[0];
    this.scene.updateMatrixWorld();
    const p0 = new T.Vector3().setFromMatrixPosition(f.matrixWorld), n = new T.Vector3(0, 0, 1).transformDirection(f.matrixWorld);
    const side = n.dot(c.position.clone().sub(p0)); if (Math.abs(side) < 1) return false;
    if (side < 0) n.negate();
    const R = v => v.clone().sub(n.clone().multiplyScalar(2 * v.clone().sub(p0).dot(n))), Rd = v => v.clone().sub(n.clone().multiplyScalar(2 * v.dot(n)));
    const v = this.vcam || (this.vcam = new T.PerspectiveCamera());
    const dir = new T.Vector3(0, 0, -1).transformDirection(c.matrixWorld);
    v.position.copy(R(c.position)); v.up.copy(Rd(c.up)); v.lookAt(R(c.position.clone().add(dir))); v.updateMatrixWorld();
    // stessa ottica, specchiata di lato (la telecamera vera può avere il centro spostato)
    v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrix.elements[8] *= -1; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    v.near = c.near; v.far = c.far;
    const pot = q => Math.pow(2, Math.round(Math.log2(Math.max(128, Math.min(1024, q))))), rw = pot(this._w * this._pr / 2), rh = pot(this._h * this._pr / 2);
    const hdr = !!this.hdrR;   // foto: la sala riflessa in luce vera (mezzi float, senza curva dei toni)
    if (!hdr && (!this.rt || this.rt.width !== rw || this.rt.height !== rh)) {
      if (this.rt) this.rt.dispose();
      this.rt = new T.WebGLRenderTarget(rw, rh, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, encoding: T.sRGBEncoding });
    }
    if (hdr && (!this.rtF || this.rtF.width !== rw || this.rtF.height !== rh)) {
      if (this.rtF) this.rtF.dispose();
      this.rtF = new T.WebGLRenderTarget(rw, rh, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
    }
    const rt = hdr ? this.rtF : this.rt; this.U.tRefl.value = rt.texture; this.U.uReflHDR.value = hdr ? 1 : 0;
    this.U.uTexMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const hide = this.flat.filter(m => m.visible), bg = this.scene.background;
    hide.forEach(m => { m.visible = false; }); this.scene.background = this.reflBg; if (this.ceil) this.ceil.visible = true;
    const tm = this.rdr.toneMapping, lit = hdr ? this.hdrLights(true, 8) : null; if (hdr) this.rdr.toneMapping = T.NoToneMapping;
    try { this.rdr.setRenderTarget(rt); this.rdr.render(this.scene, v); } finally { if (hdr) { this.rdr.toneMapping = tm; this.hdrLights(lit); } }
    // quanto sta in alto ogni cosa che si riflette (cm da terra / 300): il pavimento la sfoca e la fa svanire salendo
    const hw = Math.max(64, rw / 2), hh = Math.max(64, rh / 2);
    if (!this.rtH || this.rtH.width !== hw || this.rtH.height !== hh) {
      if (this.rtH) this.rtH.dispose();
      this.rtH = new T.WebGLRenderTarget(hw, hh, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
      this.U.tReflH.value = this.rtH.texture;
    }
    if (!this.hMat) this.hMat = new T.ShaderMaterial({ uniforms: { uW2S: this.U.uW2S }, side: T.DoubleSide,
      vertexShader: 'uniform mat4 uW2S; varying float vH; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vH = -(uW2S * wp).y; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'varying float vH; void main() { gl_FragColor = vec4(clamp(vH / 300.0, 0.0, 1.0), 0.0, 0.0, 1.0); }' });
    const spr = (this.sprites || []).filter(x => x.visible); spr.forEach(x => { x.visible = false; });
    this.scene.overrideMaterial = this.hMat; this.scene.background = this.hBg || (this.hBg = new T.Color(1, 1, 1));
    this.rdr.setRenderTarget(this.rtH); this.rdr.render(this.scene, v);
    this.scene.overrideMaterial = null; spr.forEach(x => { x.visible = true; });
    this.rdr.setRenderTarget(null);
    const sc = new T.Vector3().setFromMatrixColumn(this.view.matrix, 0).length();   // px per cm
    this.U.uReflS.value.set(0.5 * v.projectionMatrix.elements[0] * sc, 0.5 * v.projectionMatrix.elements[5] * sc);
    hide.forEach(m => { m.visible = true; }); this.scene.background = bg; if (this.ceil) this.ceil.visible = !!this.ceilIn;
    return true;
  },
  /* ── pianta del negozio realistica (luce3d.js) ── */
  realOn() { return typeof room !== 'undefined' && !!room && !!room.plan && !(room.plan.amb && room.plan.amb.off); },
  /* il prodotto di una faccia con la foto: posto (data-slot) dell'espositore o del box */
  sampleOf(el) {
    const ri = el.closest('.ritem'), se = el.closest('[data-slot]'); if (!ri || !se || typeof room === 'undefined' || !room) return null;
    const it = room.items.find(i => i.id === ri.dataset.id), c = it && comps[it.comp], k = c && c.slots[+se.dataset.slot];
    return (k && SAMPLE[k]) || null;
  },
  /* pavimento e intonaco scelti (texture tenute finché non cambiano) */
  ambMats(A) {
    this.ambStore = this.ambStore || []; this.ambCache = this.ambCache || {};
    const an = this.rdr.capabilities.getMaxAnisotropy(), C = this.ambCache;
    const fk = A.f === 'pt' ? 'res' : A.f;   // mattonella non trovata: resina
    const wk = AMB_WALLS[A.w] ? A.w : 'bia';   // pareti con la mattonella: intonaco bianco per le teste, gli spalletti e fuori
    this.AM = { floor: (A.f === 'pt' && this.tileFloor(A.ft, an)) || C['f' + fk] || (C['f' + fk] = ambFloor(fk, this.ambStore, an)), wall: C['w' + wk] || (C['w' + wk] = ambWall(wk, this.ambStore, an)),
      wtile: A.w === 'pt' ? this.tileFloor(A.wt, an) : null };
  },
  /* intonaco di un colore (un muro col suo colore, es. le pareti divisorie scure): come quello della stanza, in cache */
  wallOf(k) {
    const C = this.ambCache = this.ambCache || {}; this.ambStore = this.ambStore || [];
    return C['w' + k] || (C['w' + k] = ambWall(k, this.ambStore, this.rdr.capabilities.getMaxAnisotropy()));
  },
  /* pavimento con una mattonella del catalogo (luce3d.js): tenuto finché non cambia; le foto arrivano dopo (le foto per il PDF le aspettano) */
  tileFloor(t, an) {
    const s = t && SAMPLE[t.k]; if (!s) return null;
    const sig = 'pt|' + t.k + '|' + (t.o || '') + '|' + (+t.off || 0) + '|' + (minimaliOf(s) ? 'm' : ''), C = this.ambCache;
    if (C[sig]) return C[sig];
    const F = ambTileFloor(s, t, this.ambStore, an, () => this.poke(400)); if (!F) return null;
    this.imgCache[sig] = F.ready; return (C[sig] = F);
  },
  /* rilievo delle piastrelle strutturate, dalla foto */
  nrmOf(t) {
    this.nrmCache = this.nrmCache || new Map();
    if (!this.nrmCache.has(t.image)) { let n = null; try { n = ambTex(ctNormalCanvas(t.image, 2.2, 768), true, true, this.ambStore, 8); } catch (e) {} this.nrmCache.set(t.image, n); }
    return this.nrmCache.get(t.image);
  },
  /* luci del negozio: le vetrine e le finestre (pannelli di luce), i pannelli a soffitto o i faretti sui box */
  realLights(A, shadows) {
    const T = this.T, P = room.plan, b = { x0: 0, x1: room.w, z0: 0, z1: room.d, fy: 0, top: room.h, wins: [], focus: [] };
    const info = typeof plInfo !== 'undefined' && plInfo;
    if (info) P.doors.forEach(d => {
      const w = d.kind === 'win' && plW(d.wall), n = w && info.perim.has(w.id) && info.nin[w.id]; if (!n) return;
      const g = plG(w), o = w.t / 2 + 1;
      b.wins.push({ x: w.x1 + g.ux * d.c + n[0] * o, z: w.z1 + g.uz * d.c + n[1] * o, y: (d.sill || 0) + d.h / 2, w: d.w, h: d.h, nx: n[0], nz: n[1] });
    });
    room.items.filter(it => !isUpper(it) && DISP[it.disp]).sort((a, c) => (DISP[c.disp].mode === 'box') - (DISP[a.disp].mode === 'box')).slice(0, 5).forEach(it => {
      const r = (it.rot || 0) * Math.PI / 180, m = roomModels[it.id] || {}, H = (m.H || 200) + elevY(it);
      b.focus.push({ x: it.x, y: H * 0.45, z: it.z, px: it.x + Math.sin(r) * 170, pz: it.z + Math.cos(r) * 170 });
    });
    b.user = P.lights || [];
    const res = ambLights(T, A.l, b);
    this.lights = res.items; this.lightR = res.R;
    res.items.forEach(o => { this.scene.add(o.l); if (o.l.target) this.scene.add(o.l.target); });
    if (res.shadow && shadows) {
      const l = res.shadow, ms = RGL_PHONE ? 2048 : 4096; l.castShadow = true; l.shadow.mapSize.set(ms, ms); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.8; l.shadow.radius = 5;
    }
    if (shadows) {   // anche i faretti messi nel negozio fanno ombra: attorno agli espositori il pavimento non resta tutto illuminato (sembravano sospesi)
      // prima i fasci larghi e più forti; tra quelli uguali, i più lontani tra loro (uno per binario, uno per box)
      const ms = RGL_PHONE ? 1024 : 2048, pool = res.items.filter(o => o.l.isSpotLight && o.l.userData.us != null).sort((a, c) => c.l.userData.us - a.l.userData.us), pick = [];
      while (pick.length < (RGL_PHONE ? 2 : 4) && pool.length) {
        const u0 = pool[0].l.userData.us, far = o => pick.length ? Math.min(...pick.map(q => q.p.distanceTo(o.p))) : 0;
        const o = pool.filter(q => q.l.userData.us === u0).reduce((x, q) => far(q) > far(x) ? q : x);
        pick.push(o); pool.splice(pool.indexOf(o), 1);
      }
      pick.forEach(({ l }) => { l.castShadow = true; l.shadow.mapSize.set(ms, ms); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.8; l.shadow.radius = 4; });
    }
    // i faretti puntati che non fanno ombra passerebbero attraverso le pareti dei box (macchie di luce sul pavimento dietro):
    // la loro luce finisce poco oltre il pavimento sotto il punto dove puntano, e dove puntano resta forte come prima.
    // Gli altri: la luce cala piano con la distanza (dove puntano uguale a prima, un po' più forte vicino, più debole lontano;
    // non tanto da bruciare una lastra chiara vicina)
    res.items.forEach(({ l }) => {
      const u = l.userData; if (!l.isSpotLight || !u.td) return;
      if (!l.castShadow && u.cut && u.cut > u.td) { const D = u.cut * 1.08, w = (1 - (u.td / D) ** 4) ** 2; l.distance = D; l.decay = 1; l.intensity /= Math.max(0.35, w); }
      else { l.distance = 5 * u.td; l.decay = 1; l.intensity *= 1.25; }
    });
    this.rdr.toneMappingExposure = res.exp;
    const ek = A.l + '|' + A.w + '|' + A.f; this.ambEnvs = this.ambEnvs || {};
    if (!this.ambEnvs[ek]) this.ambEnvs[ek] = ambEnv(T, this.rdr, A.l, A.w, A.f);
    this.scene.environment = this.ambEnvs[ek];
    const mk = 'm|' + ek;   // il metallo nero: la sala chiara nei riflessi
    if (!this.ambEnvs[mk]) this.ambEnvs[mk] = ambEnv(T, this.rdr, A.l, A.w, A.f, true);
    this.meshes.forEach(m => { const t = m.material; if (t && t.userData && t.userData.metal) t.envMap = this.ambEnvs[mk]; });
  },
  /* le luci stanno nel negozio (y in su, cm): sullo schermo dove lo mette la vista di adesso, grandi in proporzione */
  placeLights() {
    const T = this.T, M = this.view.matrix, s = new T.Vector3().setFromMatrixColumn(M, 0).length(), R = this.lightR || 1000;
    const at = v => new T.Vector3(v.x, -v.y, v.z).applyMatrix4(M);
    this.lights.forEach(o => {
      const l = o.l;
      if (l.isHemisphereLight) { l.position.set(0, -1, 0).transformDirection(M); return; }
      if (o.p) l.position.copy(at(o.p));
      if (o.t) { if (l.target) { l.target.position.copy(at(o.t)); l.target.updateMatrixWorld(); } else l.lookAt(at(o.t)); }
      if (o.u && l.isRectAreaLight) {                    // striscia LED: il lato lungo lungo la striscia
        const P0 = l.position, Z = P0.clone().sub(at(o.t)).normalize(), X = at(o.p.clone().add(o.u)).sub(P0);
        X.sub(Z.clone().multiplyScalar(X.dot(Z))).normalize(); l.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Z.clone().cross(X), Z));
      }
      if (l.isRectAreaLight) { l.width = o.w * s; l.height = o.h * s; }
      if (l.castShadow) {
        const c = l.shadow.camera;
        if (l.isDirectionalLight) Object.assign(c, { left: -R * 1.3 * s, right: R * 1.3 * s, top: R * 1.3 * s, bottom: -R * 1.3 * s, near: 1, far: R * 8 * s });
        else c.far = R * 8 * s;
        c.updateProjectionMatrix();
      }
    });
  },
  /* disegna per un po' (animazioni CSS in corso); fuori da lì non consuma niente */
  poke(ms = 1400) {
    if (!this.on) return;
    this.until = Math.max(this.until, performance.now() + ms);
    if (!this.raf) this.raf = requestAnimationFrame(() => this.loop());
  },
  loop() {
    this.raf = 0;
    if (!this.on || !document.getElementById('roomScene')) return;
    if (this.updateCamera()) { this.updateMatrices(false); this.updateVisibility(); this.draw(); }
    if (performance.now() < this.until) this.raf = requestAnimationFrame(() => this.loop());
  },
  /* foto per la proposta PDF (propnegozio.js): la vista di adesso con pr pixel per ogni px, su fondo bianco.
     pts = punti del negozio (x, y in giù, z, in cm) → dove cadono nell'immagine (0..1); hide(userData) = pezzi da non mostrare */
  shot(pr, pts = [], hide = null) {
    if (!this.on || !this.rdr || !this.updateCamera()) return null;
    const T = this.T, W = this._w, H = this._h, bg = this.scene.background;
    this.rdr.setPixelRatio(pr); this.rdr.setSize(W, H, false); this._pr = pr;
    this.updateMatrices(true); this.updateVisibility();
    if (hide) this.meshes.forEach(m => { if (hide(m.userData)) m.visible = false; });
    this.scene.background = new T.Color(0xffffff);
    this.draw(Math.min(pr, 2));
    const url = this.canvas.toDataURL('image/jpeg', 0.9);
    this.scene.background = bg; this._pr = this.fixPR === pr ? pr : 0; this.updateVisibility();   // alla prossima immagine torna la densità dello schermo (durante le foto della proposta resta quella: niente ridimensionamenti)
    const c = this.camera; c.updateMatrixWorld();
    return { url, w: W * pr, h: H * pr, pts: pts.map(([x, y, z]) => { const v = new T.Vector3(x, y, z).applyMatrix4(this.view.matrix).project(c); return [(v.x + 1) / 2, (1 - v.y) / 2]; }) };
  },
  /* foto «vera» della proposta: la stessa vista disegnata o.n volte, ogni volta spostata di una frazione di pixel e con la luce
     delle ombre spostata di poco (o.soft), poi la media: bordi lisci e ombre morbide come quelle delle luci grandi.
     o.ceil = soffitto anche con la telecamera fuori dal negozio fino a o.ceil cm; o.exp = esposizione; o.bg = fondo;
     o.grade = come una foto: un po' di contrasto, appena più caldo (o.warm false: no, per il fondo bianco), gli angoli appena più scuri (o.vig); o.tick(k, n) a ogni giro */
  /* ── ombre di contatto nelle foto realistiche (occlusione ambientale dallo schermo): la luce morbida (cielo, pannelli,
     riflessi dell'ambiente) non fa ombra, così tra una piastrella e l'altra, tra i carrelli e la struttura, negli angoli
     tutto restava chiaro come le facce libere e sembrava piatto. Dalla profondità di ogni punto si guarda quanto ha
     intorno, entro ~10 cm, e lì si scurisce. A ogni passata i campioni sono girati in un altro modo: la media li liscia ── */
  ssaoMats() {
    if (this.aoQ) return this.aoQ;
    const T = this.T, VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const VZ = 'float vz(vec2 uv) { return -(exp2(texture2D(tD, uv).x * uLF) - 1.0); }';   // profondità logaritmica → z della vista
    const MUL = { depthTest: false, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    const mat = new T.ShaderMaterial(Object.assign({
      uniforms: { tD: { value: null }, uP: { value: new T.Matrix4() }, uPi: { value: new T.Matrix4() }, uRes: { value: new T.Vector2() }, uLF: { value: 1 }, uR: { value: 1 }, uSeed: { value: 0 }, uN: { value: 12 }, uK: { value: 0.72 }, uLive: { value: 0 } },
      vertexShader: VS,
      fragmentShader: `uniform sampler2D tD; uniform mat4 uP, uPi; uniform vec2 uRes; uniform float uLF, uR, uSeed, uK, uLive; uniform int uN; varying vec2 vUv;
          ${VZ}
          vec3 pos(vec2 uv) { vec4 p = uPi * vec4(uv * 2.0 - 1.0, -1.0, 1.0); p.xyz /= p.w; return p.xyz * (vz(uv) / p.z); }
          float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 17.31) * 43758.5453); }
          void main() {
            if (texture2D(tD, vUv).x >= 1.0) { gl_FragColor = vec4(1.0); return; }
            vec2 px = 1.0 / uRes; vec3 P = pos(vUv);
            vec3 l = pos(vUv - vec2(px.x, 0.0)), r = pos(vUv + vec2(px.x, 0.0)), b = pos(vUv - vec2(0.0, px.y)), t = pos(vUv + vec2(0.0, px.y));
            vec3 dx = abs(r.z - P.z) < abs(P.z - l.z) ? r - P : P - l, dy = abs(t.z - P.z) < abs(P.z - b.z) ? t - P : P - b;
            vec3 N = normalize(cross(dx, dy)); if (dot(N, P) > 0.0) N = -N;
            float a0 = hash(gl_FragCoord.xy) * 6.2832, r0 = hash(gl_FragCoord.yx + 3.7);
            if (uLive > 0.5) { vec2 f = mod(floor(gl_FragCoord.xy), 4.0); float id = f.x * 4.0 + f.y; a0 = (id + 0.5) / 16.0 * 6.2832; r0 = fract(id * 0.618034 + 0.31); }   // 3D che giri: 16 giri diversi in ogni quadretto 4×4, poi la sfocatura li media
            vec3 rv = vec3(cos(a0), sin(a0), 0.3), Ta = normalize(rv - N * dot(rv, N)), Bi = cross(N, Ta);
            P += N * uR * 0.02;
            float occ = 0.0, n = float(uN);
            for (int i = 0; i < 32; i++) {
              if (i >= uN) break;
              float u1 = (float(i) + 0.5) / n, ph = 6.2832 * fract(float(i) * 0.618034 + r0), st = sqrt(u1);
              vec3 d = Ta * cos(ph) * st + Bi * sin(ph) * st + N * sqrt(1.0 - u1);
              float k = fract(float(i) * 0.7548777 + r0 * 0.37); k = mix(0.12, 1.0, k * k);
              vec3 S = P + d * uR * k; vec4 q = uP * vec4(S, 1.0); vec2 su = q.xy / q.w * 0.5 + 0.5;
              if (su.x < 0.0 || su.x > 1.0 || su.y < 0.0 || su.y > 1.0) continue;
              float sz = vz(su);
              occ += (sz > S.z + uR * 0.03 ? 1.0 : 0.0) * smoothstep(0.0, 1.0, uR / abs(P.z - sz));
            }
            float o = occ / n; gl_FragColor = vec4(vec3(1.0 - uK * o * (0.45 + 0.55 * o)), 1.0);   // poco chiuso: quasi niente; molto chiuso: scuro
          }`
    }, MUL));
    // 3D che giri: media del quadretto 4×4 intorno, solo tra punti alla stessa profondità (i bordi restano netti)
    const blur = new T.ShaderMaterial({
      uniforms: { tA: { value: null }, tD: { value: null }, uRes: { value: new T.Vector2() }, uLF: { value: 1 }, uR: { value: 1 } },
      vertexShader: VS,
      fragmentShader: `uniform sampler2D tA, tD; uniform vec2 uRes; uniform float uLF, uR; varying vec2 vUv;
          ${VZ}
          void main() {
            vec2 px = 1.0 / uRes; float z0 = vz(vUv), tol = uR * 0.5 + abs(z0) * 0.004, s = 0.0, wt = 0.0;
            for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) {
              vec2 uv = vUv + vec2(float(i), float(j)) * px; float w = max(0.0, 1.0 - abs(vz(uv) - z0) / tol);
              s += texture2D(tA, uv).r * w; wt += w;
            }
            gl_FragColor = vec4(vec3(wt > 0.0 ? s / wt : 1.0), 1.0);
          }`,
      depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending
    });
    const mul = new T.ShaderMaterial(Object.assign({ uniforms: { tA: { value: null } }, vertexShader: VS,
      fragmentShader: 'uniform sampler2D tA; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tA, vUv).rgb, 1.0); }' }, MUL));
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), mat); q.frustumCulled = false;
    const s2 = new T.Scene(); s2.add(q);
    return (this.aoQ = { scene: s2, q, mat, blur, mul, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), zmat: new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }) });
  },
  /* profondità di tutto quello che c'è, tranne vetri e aloni (l'ombra si prende da quello che c'è dietro) */
  ssaoDepth(rt) {
    const rdr = this.rdr, sc = this.scene, Q = this.ssaoMats();
    const hid = []; sc.traverse(x => { if (x.visible && (x.isSprite || (x.material && x.material.transparent))) { x.visible = false; hid.push(x); } });
    const bg = sc.background, au = rdr.shadowMap.autoUpdate;
    sc.overrideMaterial = Q.zmat; sc.background = null; rdr.shadowMap.autoUpdate = false;
    try { rdr.setRenderTarget(rt); rdr.clear(); rdr.render(sc, this.camera); }
    finally { rdr.setRenderTarget(null); sc.overrideMaterial = null; sc.background = bg; rdr.shadowMap.autoUpdate = au; hid.forEach(x => { x.visible = true; }); }
  },
  /* i valori dell'ombra per la vista di adesso (rcm = fin dove guarda, in cm) */
  ssaoSet(dt, w, h, seed, ns, rcm, str, live) {
    const T = this.T, c = this.camera, U = this.aoQ.mat.uniforms, cm = new T.Vector3().setFromMatrixColumn(this.U.uW2S.value, 0).length() || 1;   // cm per unità del 3D
    U.tD.value = dt; U.uP.value.copy(c.projectionMatrix); U.uPi.value.copy(c.projectionMatrix).invert();
    U.uRes.value.set(w, h); U.uLF.value = Math.log2(c.far + 1); U.uR.value = rcm / cm; U.uK.value = str; U.uSeed.value = seed; U.uN.value = ns; U.uLive.value = live ? 1 : 0;
    return U;
  },
  /* disegna il quadro (materiale m) sullo schermo (rt null, moltiplicando) o in rt */
  ssaoQuad(m, rt) {
    const rdr = this.rdr, ac = rdr.autoClear; this.aoQ.q.material = m;
    rdr.setRenderTarget(rt || null); rdr.autoClear = !!rt;
    try { rdr.render(this.aoQ.scene, this.aoQ.cam); } finally { rdr.autoClear = ac; rdr.setRenderTarget(null); }
  },
  ssao(w, h, seed, ns, rcm, str, same) {   // same: la profondità è quella della chiamata prima
    const T = this.T;
    if (!this.aoRT || this.aoRT.width !== w || this.aoRT.height !== h) {
      this.ssaoFree(); same = false;
      const dt = new T.DepthTexture(w, h); dt.type = T.UnsignedIntType;
      this.aoRT = new T.WebGLRenderTarget(w, h, { depthTexture: dt, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    }
    if (!same) this.ssaoDepth(this.aoRT);
    this.ssaoSet(this.aoRT.depthTexture, w, h, seed, ns, rcm, str, false);
    this.ssaoQuad(this.aoQ.mat, null);
  },
  /* luce rimbalzata (illuminazione globale) per le foto: la sala illuminata ripresa in tutte le direzioni da un punto davanti
     alla camera (due volte: la seconda con il primo rimbalzo già acceso). Da lì la luce che arriva dalle pareti, dal soffitto,
     dal pavimento (anche il caldo del legno, il rosso di un box: armoniche sferiche, come una sonda di luce) al posto della luce
     finta uguale dappertutto; e i riflessi veri della sala (pannelli, faretti, box, espositori) su lucidi, lappati, specchio,
     vetro, metallo. In più, dove la scheda video ce la fa, più faretti fanno ombra */
  giOn() {
    const T = this.T, r = this.rdr, S = this.scene, c = this.camera, U = this.U;
    // (sul telefono no: altri programmi della scheda video da preparare, e la memoria finiva già)
    if (RGL_PHONE || !U || !T.LightProbe || !T.PMREMGenerator.prototype.fromCubemap || !r.capabilities.isWebGL2 || !r.extensions.get('EXT_color_buffer_float')) return null;
    const ph = false, st = { hemi: [], env0: S.environment, env: null, mats: [], sp: [], lp: null, tm: r.toneMapping, gt: null, t0: U.tGI.value };
    const S2W = U.uW2S.value.clone().invert(), W2S3 = new T.Matrix3().setFromMatrix4(U.uW2S.value);
    // il punto dei riflessi: dove sta chi guarda, all'altezza degli occhi, al massimo 1 m più avanti se lì è libero (mai dentro un
    // espositore: vedrebbe solo il suo interno nero). La camera sopra il soffitto (viste dall'alto): niente
    const cp = c.position.clone().applyMatrix4(U.uW2S.value), fw = new T.Vector3(0, 0, -1).transformDirection(c.matrixWorld).applyMatrix3(W2S3);
    if (cp.y < -room.h) return null;
    const p = cp.clone(); p.x = Math.max(30, Math.min(room.w - 30, p.x)); p.z = Math.max(30, Math.min(room.d - 30, p.z)); p.y = -Math.min(170, Math.max(110, -cp.y));
    this.updateVisibility(); S.updateMatrixWorld(true);
    const vis = this.meshes.filter(m => m.visible), sides = vis.map(m => m.material && m.material.side);
    vis.forEach(m => { if (m.material) m.material.side = T.DoubleSide; });   // i raggi: anche dall'interno di un mobile
    const free = (q, dirs) => { const o = q.clone().applyMatrix4(S2W); let mn = 1e9;
      dirs.forEach(d => { const h = new T.Raycaster(o, d.clone().applyMatrix4(new T.Matrix4().extractRotation(S2W)).normalize(), 0, 1e4).intersectObjects(vis, false)[0]; if (h) mn = Math.min(mn, h.distance); });
      return mn; };
    const D8 = [0, 1, 2, 3, 4, 5, 6, 7].map(k => new T.Vector3(Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4))).concat([new T.Vector3(0, 1, 0), new T.Vector3(0, -1, 0)]);
    let grid = null;
    try {
      fw.y = 0; if (fw.lengthSq() > 1e-6) p.addScaledVector(fw.normalize(), Math.max(0, Math.min(100, free(p, [fw]) - 80)));
      // le sonde della luce rimbalzata: una griglia nel negozio all'altezza di 1,2 m (sul telefono una sola, quella dei riflessi);
      // una sonda dentro un mobile o attaccata a una parete si sposta un poco, se no prende la media delle vicine
      if (!ph) {
        const nx = Math.max(2, Math.min(5, Math.round(room.w / 230))), nz = Math.max(2, Math.min(5, Math.round(room.d / 230)));
        const dx = room.w / nx, dz = room.d / nz, P = [], ok = [];
        for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
          const c0 = new T.Vector3(dx * (ix + 0.5), -120, dz * (iz + 0.5)); let best = null, bd = -1;
          for (const [ox, oy, oz] of [[0, 0, 0], [0, 50, 0], [0, -40, 0], [45, 0, 0], [-45, 0, 0], [0, 0, 45], [0, 0, -45]]) {
            const q = c0.clone().add(new T.Vector3(ox, -oy, oz)), d = free(q, D8); if (d > bd) { bd = d; best = q; } if (d >= 40) break;
          }
          P.push(best); ok.push(bd >= 25);
        }
        grid = { nx, nz, dx, dz, P, ok, sh: new Float32Array(nx * nz * 9 * 4) };
      }
    } finally { vis.forEach((m, i) => { if (m.material) m.material.side = sides[i]; }); }
    const fl = r.extensions.get('OES_texture_float_linear') ? T.LinearFilter : T.NearestFilter, opt = f => ({ type: T.FloatType, format: T.RGBAFormat, generateMipmaps: false, minFilter: f, magFilter: f });
    const rt = new T.WebGLCubeRenderTarget(ph ? 128 : 256, opt(fl)), cc = new T.CubeCamera(1, 1e5, rt); cc.position.copy(p).applyMatrix4(S2W); cc.updateMatrixWorld(true);
    const rs = grid && new T.WebGLCubeRenderTarget(32, opt(T.NearestFilter)), cs = rs && new T.CubeCamera(1, 1e5, rs);
    (this.lights || []).forEach(q => { if (q.l.isHemisphereLight) { st.hemi.push([q.l, q.l.intensity]); q.l.intensity = 0; } });
    U.uEnvD.value = 0; r.toneMapping = T.NoToneMapping;
    const bgc = S.background, au = r.shadowMap.autoUpdate; S.background = new T.Color(0.5, 0.5, 0.5);
    // per le sonde contano le cose grandi (muri, box, mobili, lastre): le piccole si saltano, così si fa prima
    const sc = new T.Vector3(), small = grid ? this.meshes.filter(m => {
      if (!m.visible || !m.geometry) return false; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      m.matrixWorld.decompose(new T.Vector3(), new T.Quaternion(), sc); return m.geometry.boundingSphere.radius * Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)) < 20;
    }) : [];
    try {
      cc.update(r, S); r.shadowMap.autoUpdate = false;   // le ombre non cambiano tra una ripresa e l'altra
      if (grid) {
        const { nx, nz, P, ok, sh } = grid, gt = new T.DataTexture(sh, 9 * nx, nz, T.RGBAFormat, T.FloatType);
        gt.minFilter = gt.magFilter = T.NearestFilter; st.gt = gt;
        U.uGIBox.value.set(grid.dx / 2, grid.dz / 2, 1 / grid.dx, 1 / grid.dz); U.uGIN.value.set(nx, nz);
        small.forEach(m => { m.visible = false; });
        for (let it = 0; it < 2; it++) {   // due volte: la seconda con il primo rimbalzo già acceso
          const out = new Float32Array(sh.length);
          P.forEach((q, i) => { cs.position.copy(q).applyMatrix4(S2W); cs.updateMatrixWorld(true); cs.update(r, S); this.giSH(rs, W2S3, out, i * 36); });
          P.forEach((q, i) => {   // le sonde non buone: la media delle buone vicine (o di tutte)
            if (ok[i]) return; const ix = i % nx, iz = (i / nx) | 0; let nb = [];
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = ix + a, z = iz + b; if (x >= 0 && z >= 0 && x < nx && z < nz && ok[z * nx + x]) nb.push(z * nx + x); }
            if (!nb.length) nb = ok.map((v, k) => v ? k : -1).filter(k => k >= 0); if (!nb.length) return;
            for (let k = 0; k < 36; k++) out[i * 36 + k] = nb.reduce((t, j) => t + out[j * 36 + k], 0) / nb.length;
          });
          sh.set(out); gt.needsUpdate = true; U.tGI.value = gt; U.uGI.value = 1;
        }
        small.forEach(m => { m.visible = true; });
      } else {
        const lp = new T.LightProbe(); S.add(lp); st.lp = lp;
        const out = new Float32Array(36);
        for (let it = 0; it < 2; it++) { cc.update(r, S); this.giSH(rt, null, out, 0); lp.sh.coefficients.forEach((v, j) => v.set(out[j * 4], out[j * 4 + 1], out[j * 4 + 2])); }
      }
      { const hl = this.hdrLights(true, 6, false); try { cc.update(r, S); } finally { this.hdrLights(hl); } }   // i riflessi: la sala con la luce rimbalzata e i pannelli in luce vera
      // gli specchi: la sala vista da dove si specchia chi guarda (la camera ribaltata oltre lo specchio): esatto e nitido.
      // Ripresa piana stretta sullo specchio (1024 px), quello che sta dietro lo specchio tagliato dal piano (obliquo, come Reflector)
      const mirs = new Map(), Cw = new T.Vector3().setFromMatrixPosition(c.matrixWorld);
      const fru = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
      this.meshes.forEach(m => { const t = m.material; if (m.visible && t && t.userData && t.userData.mir) { const k = m.userData.item || m; if (!mirs.has(k)) mirs.set(k, []); mirs.get(k).push(m); } });
      st.mir = [];
      for (const ms of mirs.values()) {
        if (st.mir.length >= 4) break;
        const bb = new T.Box3(); ms.forEach(m => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); });
        const ctr = bb.getCenter(new T.Vector3()), n = new T.Vector3(0, 0, 1).transformDirection(ms[0].matrixWorld);
        ms.forEach(m => { m.visible = false; });
        const vv = this.meshes.filter(m => m.visible), far = d => { const h = new T.Raycaster(ctr.clone().addScaledVector(d, 2), d, 0, 1e4).intersectObjects(vv, false)[0]; return h ? h.distance : 1e4; };
        if (far(n.clone().negate()) > far(n)) n.negate();   // davanti: dove c'è spazio (dietro c'è la parete del box)
        const dC = Cw.clone().sub(ctr).dot(n);
        if (dC < 2 || !fru.intersectsBox(bb)) { ms.forEach(m => { m.visible = true; }); continue; }   // di spalle o fuori dall'inquadratura
        const Cm = Cw.clone().addScaledVector(n, -2 * dC), rad = bb.getBoundingSphere(new T.Sphere()).radius, dist = Cm.distanceTo(ctr);
        const mc = new T.PerspectiveCamera(2 * Math.asin(Math.min(0.95, rad * 1.04 / dist)) * 180 / Math.PI, 1, 1, c.far || 1e5);
        mc.position.copy(Cm); mc.up.set(0, 1, 0).applyMatrix3(new T.Matrix3().setFromMatrix4(S2W)).normalize(); if (Math.abs(mc.up.dot(ctr.clone().sub(Cm).normalize())) > 0.99) mc.up.set(0, 0, 1);
        mc.lookAt(ctr); mc.updateMatrixWorld(true); mc.updateProjectionMatrix();
        const M = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
        const pl = new T.Plane().setFromNormalAndCoplanarPoint(n, ctr).applyMatrix4(mc.matrixWorldInverse), cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = mc.projectionMatrix.elements;
        const q = new T.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
        cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
        const rm = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
        { const hl = this.hdrLights(true, 12); try { r.setRenderTarget(rm); r.clear(); r.render(S, mc); } finally { this.hdrLights(hl); r.setRenderTarget(null); } }
        ms.forEach(m => { m.visible = true; const u = m.material.userData.mU; if (u) { u.tMir.value = rm.texture; u.uMirM.value.copy(M); u.uMirOn.value = 1; } });
        st.mir.push([rm, ms]);
      }
    } finally { small.forEach(m => { m.visible = true; }); r.toneMapping = st.tm; S.background = bgc; r.shadowMap.autoUpdate = au; r.setRenderTarget(null); if (rs) rs.dispose(); }
    // la luce finta uguale dappertutto resta un poco (gli altri rimbalzi)
    st.hemi.forEach(([l, i]) => { l.intensity = i * 0.3; });
    const pm = new T.PMREMGenerator(r), env = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose();
    S.environment = env; st.env = env;
    // specchio e metalli: la sala vera; lo specchio riflette quasi tutto
    this.meshes.forEach(m => { const t = m.material; if (t && t.userData && t.userData.metal && t.envMap) { st.mats.push([t, t.envMap, t.envMapIntensity]); t.envMap = env; if (t.userData.mir) t.envMapIntensity = 0.85; } });
    // il nero degli espositori (verniciato a polvere): nel 3D che si gira la stanza dei riflessi gli dà anche luce diffusa, qui no
    // (luce rimbalzata vera): col nero di prima (2,7%) restava nero pieno accanto alle lastre chiare. Un nero vero riflette il
    // 4-5% e satinato prende la luce della sala; gli spigoli un poco più tondi la prendono di più
    st.blk = []; const bk = new T.Color(0x3b3b3f).convertSRGBToLinear();
    new Set(this.meshes.map(m => m.material)).forEach(t => { if (t && t.userData && t.userData.metal && !t.userData.mir && t.metalness === 0) { st.blk.push([t, t.color.clone(), t.roughness]); t.color.copy(bk); t.roughness = 0.4; } });
    U.uBev.value = 0.6;
    // più faretti con l'ombra (uno per ogni campionatore libero nella scheda video, al massimo 8)
    if (!ph) {
      const max = Math.min(8, r.capabilities.maxTextures - 12), sp = (this.lights || []).map(q => q.l).filter(l => l.isSpotLight && l.userData.us != null);
      let have = sp.filter(l => l.castShadow).length;
      sp.filter(l => !l.castShadow).sort((a, b) => b.userData.us - a.userData.us).forEach(l => {
        if (have >= max) return; have++; st.sp.push(l);
        l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.8; l.shadow.radius = 4;
      });
    }
    return st;
  },
  giOff(st) {
    const U = this.U, S = this.scene;
    st.hemi.forEach(([l, i]) => { l.intensity = i; });
    st.mats.forEach(([t, e, k]) => { t.envMap = e; t.envMapIntensity = k; });
    (st.blk || []).forEach(([t, c, r]) => { t.color.copy(c); t.roughness = r; }); U.uBev.value = 0.45;
    st.sp.forEach(l => { l.castShadow = false; if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } });
    if (st.lp) S.remove(st.lp);
    S.environment = st.env0; if (st.env) st.env.dispose();
    (st.mir || []).forEach(([rm, ms]) => { ms.forEach(m => { const u = m.material.userData.mU; if (u) { u.uMirOn.value = 0; u.tMir.value = null; } }); rm.dispose(); });
    U.uEnvD.value = 1; U.uGI.value = 0; U.tGI.value = st.t0; if (st.gt) st.gt.dispose();
  },
  /* la luce che arriva in un punto da tutte le direzioni (cubo ripreso dalla CubeCamera) → armoniche sferiche del 2° ordine
     (9 coefficienti rgb in out da o, a passi di 4); m3: le direzioni nel sistema del negozio */
  giSH(rt, m3, out, o) {
    const T = this.T, w = rt.width, buf = new Float32Array(w * w * 4), B = new Array(9).fill(0), co = new T.Vector3(), d = new T.Vector3(), ps = 2 / w, C = new Float32Array(27);
    let tw = 0;
    for (let f = 0; f < 6; f++) {
      this.rdr.readRenderTargetPixels(rt, 0, 0, w, w, buf, f);
      for (let i = 0; i < buf.length; i += 4) {
        const pi = i / 4, col = -1 + (pi % w + 0.5) * ps, row = 1 - (Math.floor(pi / w) + 0.5) * ps;
        switch (f) { case 0: co.set(1, row, -col); break; case 1: co.set(-1, row, col); break; case 2: co.set(col, 1, -row); break;
          case 3: co.set(col, -1, row); break; case 4: co.set(col, row, 1); break; default: co.set(-col, row, -1); }
        const l2 = co.lengthSq(), wt = 4 / (Math.sqrt(l2) * l2); tw += wt;
        d.copy(co); if (m3) d.applyMatrix3(m3); T.SphericalHarmonics3.getBasisAt(d.normalize(), B);
        const R = Math.min(buf[i], 20) * wt, G = Math.min(buf[i + 1], 20) * wt, Bl = Math.min(buf[i + 2], 20) * wt;
        for (let j = 0; j < 9; j++) { C[j * 3] += B[j] * R; C[j * 3 + 1] += B[j] * G; C[j * 3 + 2] += B[j] * Bl; }
      }
    }
    const k = 4 * Math.PI / tw;
    for (let j = 0; j < 9; j++) { out[o + j * 4] = C[j * 3] * k; out[o + j * 4 + 1] = C[j * 3 + 1] * k; out[o + j * 4 + 2] = C[j * 3 + 2] * k; out[o + j * 4 + 3] = 1; }
  },
  ssaoFree() { if (this.aoRT) { this.aoRT.depthTexture.dispose(); this.aoRT.dispose(); this.aoRT = null; } },
  /* ── le stesse ombre di contatto nel 3D che giri: a metà strada tra leggere e belle. Profondità e ombra alla
     definizione dello schermo (non a quella HD), pochi campioni girati in 16 modi in ogni quadretto 4×4, poi la media
     del quadretto (solo tra punti alla stessa profondità) e sopra la vista. Solo con l'HD acceso ── */
  aoLive(s) {
    const T = this.T, Q = this.ssaoMats(), k = s || Math.min(this._pr || 1, 1);
    const w = Math.max(16, Math.round(this._w * k)), h = Math.max(16, Math.round(this._h * k));
    let L = this.aoL;
    if (!L || L.w !== w || L.h !== h) {
      this.aoLFree();
      const dt = new T.DepthTexture(w, h); dt.type = T.UnsignedIntType;
      const o = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: false };
      L = this.aoL = { w, h, d: new T.WebGLRenderTarget(w, h, { depthTexture: dt, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }),
        a: new T.WebGLRenderTarget(w, h, o), b: new T.WebGLRenderTarget(w, h, Object.assign({}, o, { minFilter: T.LinearFilter, magFilter: T.LinearFilter })) };
    }
    this.ssaoDepth(L.d);
    const U = this.ssaoSet(L.d.depthTexture, w, h, 0, RGL_PHONE ? 8 : 12, 10, 0.55, true);
    Q.mat.blending = T.NoBlending; try { this.ssaoQuad(Q.mat, L.a); } finally { Q.mat.blending = T.CustomBlending; }
    const B = Q.blur.uniforms; B.tA.value = L.a.texture; B.tD.value = L.d.depthTexture; B.uRes.value.set(w, h); B.uLF.value = U.uLF.value; B.uR.value = U.uR.value;
    this.ssaoQuad(Q.blur, L.b);
    Q.mul.uniforms.tA.value = L.b.texture; this.ssaoQuad(Q.mul, null);
  },
  aoLFree() { const L = this.aoL; if (L) { L.d.depthTexture.dispose(); L.d.dispose(); L.a.dispose(); L.b.dispose(); this.aoL = null; } },
  async shotHQ(pr, pts = [], hide = null, o = {}) {
    if (!this.on || !this.rdr || !this.updateCamera()) return null;
    const T = this.T, W = this._w, H = this._h, bg = this.scene.background, c = this.camera, n = Math.max(1, Math.min(255, o.n || 12));
    this.rdr.setPixelRatio(pr); this.rdr.setSize(W, H, false); this._pr = pr;
    this.updateMatrices(true);
    const gl = this.rdr.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4), acc = new Uint16Array(w * h * 3), bgc = new T.Color(o.bg != null ? o.bg : 0xffffff);
    const sh = (this.lights || []).map(q => q.l).filter(l => l.castShadow), P0 = sh.map(l => l.position.clone()), T0 = sh.map(l => l.target ? l.target.position.clone() : new T.Vector3());
    const e0 = this.rdr.toneMappingExposure, pm = c.projectionMatrix.clone();
    const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };   // punti ben sparsi
    if (o.exp) this.rdr.toneMappingExposure = e0 * o.exp;
    this.ceilAll = +o.ceil || 0;
    let gi = null, gls = [];
    const ao = this.real && this.U && o.ao !== false && !this.noSSAO && (this.rdr.capabilities.isWebGL2 || !!this.rdr.extensions.get('WEBGL_depth_texture')), ns = n >= 8 ? 12 : n >= 4 ? 20 : 32;   // ombre di contatto: con poche passate più campioni
    try {
    let fao = null;
    if (this.real && this.U && o.fao !== false && !this.noFAO) try { fao = this.faoBake(); if (fao) { this.U.tFAO.value = fao.tex; this.U.uFAOs.value.set(1 / fao.W, 1 / fao.H); this.U.uFAOn.value = 1; } } catch (e) { console.warn('ombre tra i pezzi', e); this.noFAO = true; }
    if (this.real && o.gi !== false && !this.noGI) try { gi = this.giOn(); } catch (e) { console.warn('luce rimbalzata', e); this.noGI = true; gi = null; this.rdr.setRenderTarget(null); }
    // le foto delle viste: riflessi delle luci veri (pavimenti in luce vera, punti di luce sulle lastre in piedi)
    if (this.real && (o.grade || 0) >= 0.3 && !RGL_PHONE && this.rdr.capabilities.isWebGL2 && this.rdr.extensions.get('EXT_color_buffer_float')) {
      if (o.hdr !== false) this.hdrR = true;
      if (o.glints !== false) try { gls = this.glints(); } catch (e) { console.warn('riflessi delle luci', e); }
    }
    // le ombre dei faretti: chi la fa adesso, poi quelli che la fanno ora
    sh.length = 0; P0.length = 0; T0.length = 0;
    (this.lights || []).map(q => q.l).filter(l => l.castShadow).forEach(l => { sh.push(l); P0.push(l.position.clone()); T0.push(l.target ? l.target.position.clone() : new T.Vector3()); });
    // esposizione come un fotografo: se più del 3% dell'immagine è bruciato (bianco pieno) si chiude un po', se è tutta scura
    // (mediana bassa, senza zone chiare) si apre un po'; le lenti dei faretti e i pannelli LED (pochi pixel) non contano
    if (o.grade && o.ae !== false) for (let it = 0; it < 4; it++) {
      this.updateVisibility(); if (hide) this.meshes.forEach(m => { if (hide(m.userData)) m.visible = false; });
      this.scene.background = bgc; this.draw(false);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const hm = new Uint32Array(256), hl = new Uint32Array(256); let N = 0;
      for (let p = 0; p < px.length; p += 28) { const r = px[p], gg = px[p + 1], bb = px[p + 2]; hm[Math.max(r, gg, bb)]++; hl[(0.2126 * r + 0.7152 * gg + 0.0722 * bb) | 0]++; N++; }
      const pct = (hh, q) => { let t = 0; for (let i = 0; i < 256; i++) { t += hh[i]; if (t >= q * N) return i; } return 255; };
      const hi = pct(hm, 0.97), med = pct(hl, 0.5);
      if (it < 3 && hi >= 250) this.rdr.toneMappingExposure *= 0.86;
      else if (it < 3 && med < 70 && hi < 232) this.rdr.toneMappingExposure *= 1.12;
      else break;
    }
      for (let k = 0; k < n; k++) {
        this.updateVisibility(); if (hide) this.meshes.forEach(m => { if (hide(m.userData)) m.visible = false; });
        this.scene.background = bgc;
        c.projectionMatrix.copy(pm);
        if (n > 1) { c.projectionMatrix.elements[8] += (hal(k + 1, 2) - 0.5) * 2 / w; c.projectionMatrix.elements[9] += (hal(k + 1, 3) - 0.5) * 2 / h; }
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
        const a = hal(k + 1, 5) * Math.PI * 2, r = n > 1 ? Math.sqrt(hal(k + 1, 7)) * (o.soft || 0) : 0;
        sh.forEach((l, i) => {
          const d = P0[i].clone().sub(T0[i]), L = d.length(); let u = new T.Vector3(0, 1, 0).cross(d); if (u.lengthSq() < 1e-6) u = new T.Vector3(1, 0, 0).cross(d);
          u.normalize(); const v = d.clone().cross(u).normalize();
          l.position.copy(P0[i]).addScaledVector(u, Math.cos(a) * r * L).addScaledVector(v, Math.sin(a) * r * L); l.updateMatrixWorld();
        });
        this.draw(false);
        if (ao) try {   // vicino (fughe, carrelli, basi) e più largo e leggero (i volumi: sotto i mobili, negli angoli, tra espositore e box)
          this.ssao(w, h, k + 1, ns, o.aoR || 10, o.aoK != null ? o.aoK : 0.55);
          if (o.ao2 !== false) this.ssao(w, h, k + 7, ns, 45, 0.24, true);
        } catch (e) { console.warn('ombre di contatto', e); this.noSSAO = true; this.rdr.setRenderTarget(null); }
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let p = 0, q = 0; p < px.length; p += 4, q += 3) { acc[q] += px[p]; acc[q + 1] += px[p + 1]; acc[q + 2] += px[p + 2]; }
        if (o.tick) o.tick(k + 1, n);
        await new Promise(res => setTimeout(res, 0));
      }
    } finally {
      sh.forEach((l, i) => { l.position.copy(P0[i]); l.updateMatrixWorld(); });
      if (gi) this.giOff(gi);
      if (this.U) this.U.uFAOn.value = 0;
      this.hdrR = false; gls.forEach(sp => { this.scene.remove(sp); sp.material.dispose(); });
      if (this.U && this.U.uReflHDR) { this.U.uReflHDR.value = 0; if (this.rt) this.U.tRefl.value = this.rt.texture; }   // il 3D che si gira: di nuovo il suo riflesso
      if (this.rtF) { this.rtF.dispose(); this.rtF = null; }
      c.projectionMatrix.copy(pm); c.projectionMatrixInverse.copy(pm).invert();
      this.rdr.toneMappingExposure = e0; this.ceilAll = 0; this.scene.background = bg; this.ssaoFree();
      this._pr = this.fixPR === pr ? pr : 0; this.updateVisibility();
    }
    // bilanciamento del bianco come in foto: le zone chiare quasi neutre (muri, soffitto, lastre bianche) vanno a un bianco appena
    // caldo; al massimo ±6% per canale, così le pareti colorate restano del loro colore
    const g = o.grade || 0, wb = [1.02, 1, 0.97];
    if (g && o.warm !== false && o.wb !== false) {
      let sr = 0, sg = 0, sb = 0, N = 0;
      for (let q = 0; q < acc.length; q += 3 * 13) {
        const r = acc[q] / n, gg = acc[q + 1] / n, b = acc[q + 2] / n, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
        if (mx > 120 && mx < 246 && mx - mn < 0.14 * mx) { sr += r; sg += gg; sb += b; N++; }
      }
      if (N > acc.length / 39 * 0.04) { const cl = v => Math.max(0.94, Math.min(1.06, v)); wb[0] = cl(1.03 * sg / sr); wb[2] = cl(0.95 * sg / sb); }
    }
    // la media, poi la curva (contrasto, caldo) e gli angoli
    const lut = [0, 1, 2].map(ch => { const t = new Uint8ClampedArray(256), m = wb[ch];
      // il contrasto solo dai mezzitoni in su: sotto un quarto la curva non scurisce (come la spalla bassa di una foto), se no il
      // nero degli espositori e le zone in ombra diventano nero pieno senza le facce
      for (let i = 0; i < 256; i++) { const x = i / 255, k = Math.min(1, Math.max(0, (x - 0.1) / 0.3)), y = x + g * k * k * (3 - 2 * k) * (x * x * (3 - 2 * x) - x); t[i] = Math.round(255 * Math.min(1, y * (g && o.warm !== false ? m : 1))); } return t; });
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data, inv = 1 / n, vg = g ? (o.vig != null ? o.vig : 0.1) : 0;
    for (let y = 0; y < h; y++) {
      const src = (h - 1 - y) * w * 3, dst = y * w * 4, ny = (y / h - 0.5) * 2;
      for (let x = 0; x < w; x++) {
        const s = src + x * 3, t = dst + x * 4;
        let f = 1; if (vg) { const nx = (x / w - 0.5) * 2, rr = (nx * nx + ny * ny) / 2; f = 1 - vg * rr * rr; }
        d[t] = lut[0][(acc[s] * inv) | 0] * f; d[t + 1] = lut[1][(acc[s + 1] * inv) | 0] * f; d[t + 2] = lut[2][(acc[s + 2] * inv) | 0] * f; d[t + 3] = 255;
      }
    }
    cx.putImageData(im, 0, 0);
    if (g && o.bloom !== false) { const bl = rglBloom(acc, w, h, n); if (bl) { cx.globalCompositeOperation = 'lighter'; cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(bl, 0, 0, w, h); cx.globalCompositeOperation = 'source-over'; bl.width = bl.height = 0; } }
    const url = cv.toDataURL('image/jpeg', 0.9); cv.width = cv.height = 0;
    c.updateMatrixWorld();
    return { url, w, h, pts: pts.map(([x, y, z]) => { const v = new T.Vector3(x, y, z).applyMatrix4(this.view.matrix).project(c); return [(v.x + 1) / 2, (1 - v.y) / 2]; }) };
  },
  /* clic: il pezzo 3D sotto il dito → l'elemento della stanza CSS corrispondente */
  hit(x, y) {
    if (!this.on || !this.camera) return null;
    const r = this.canvas.getBoundingClientRect(), T = this.T;
    const ray = new T.Raycaster(), v = new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.scene.updateMatrixWorld(true); ray.setFromCamera(v, this.camera);
    const hits = ray.intersectObjects(this.meshes.filter(m => m.visible), false);
    const h = hits.find(i => i.object.userData.item);
    return h ? h.object.userData.el : (hits[0] ? hits[0].object.userData.el : null);
  },
  /* campione aperto: foto grande sulle sue facce (al posto di quella leggera) */
  sharp(id, slot) { this.sharpBy(u => { const s = u.el.closest('[data-slot]'); return u.item.dataset.id === id && !!s && +s.dataset.slot === slot; }); },
  /* tour, dentro una tappa: tutte le foto di quell'espositore o box in definizione piena (con HD, al massimo 6 foto) */
  sharpItem(id) {
    const urls = new Set(); this.meshes.forEach(m => { const u = m.userData; if (u.photo && u.item && u.item.dataset.id === id) urls.add(u.photo.url0); });
    if ((typeof roomHD !== 'function' || roomHD()) && urls.size && urls.size <= 6) this.sharpBy(u => u.item.dataset.id === id); else this.unsharp();
  },
  sharpBy(test) {
    this.unsharp();
    this.meshes.forEach(m => {
      const u = m.userData; if (!u.photo || !u.item || !test(u) || /retro_/.test(u.photo.url0)) return;
      const url = this.bigUrl(u.photo.url0); if (url === this.smallUrl(u.photo.url0)) return;
      const prev = m.material.map;
      this.tex(url, u.photo.rx, u.photo.ry, u.photo.cover, u.photo.w, u.photo.h, null, true).then(t => {
        if (!t) return;
        if (this.sharpMeshes.includes(m)) { m.material.map = t; m.material.needsUpdate = true; this.bigTex.add(t); this.poke(); }
        else if (!this.bigTex.has(t)) this.dropTex(t);   // nel frattempo si è andati via
      });
      this.sharpMeshes.push(m); u.prevMap = prev;
    });
  },
  /* di nuovo le foto leggere; le grandi si buttano (memoria grafica: sul telefono è poca) */
  unsharp() {
    this.sharpMeshes.forEach(m => { if (m.userData.prevMap) { m.material.map = m.userData.prevMap; m.material.needsUpdate = true; } }); this.sharpMeshes = [];
    this.bigTex.forEach(t => this.dropTex(t)); this.bigTex = new Set(); this.poke();
  },
  dropTex(t) { for (const k in this.texCache) if (this.texCache[k] === t) { delete this.texCache[k]; delete this.imgCache[k.split('|')[0]]; } t.dispose(); },
};
window.RoomGL = RoomGL;
const RGL_BOOT = 'vm_gl_boot';
/* chiusura normale (altra pagina, app in secondo piano, pagina chiusa): non è un blocco */
window.addEventListener('pagehide', () => { try { localStorage.removeItem(RGL_BOOT); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.hidden) { try { localStorage.removeItem(RGL_BOOT); } catch (e) {} } else if (RoomGL.bootT) { RoomGL.bootT = (clearInterval(RoomGL.bootT), 0); RoomGL.boot(); } });
window.addEventListener('hashchange', () => { if (!/^#\/(ambiente|salamostra)\//.test(location.hash)) RoomGL.unboot(); });
/* all'avvio: la volta prima la pagina si è chiusa con la sala in 3D aperta? */
function crashGuard3d() {
  // la pagina si è chiusa mentre si faceva la proposta PDF: si dice a che punto (e non si spegne il 3D)
  let pp = null; try { pp = JSON.parse(localStorage.getItem('vm_pp_step') || 'null'); localStorage.removeItem('vm_pp_step'); } catch (e) { }
  if (pp && Date.now() - pp.t < 20 * 60000) {
    try { localStorage.removeItem(RGL_BOOT); } catch (e) { }
    setTimeout(() => { if (typeof say === 'function') say(`La Proposta PDF ha fatto chiudere la pagina (memoria del telefono piena) a questo punto:\n\n«${pp.s}»`); }, 1500);
    return;
  }
  let b = null;
  try { b = JSON.parse(localStorage.getItem(RGL_BOOT) || 'null'); localStorage.removeItem(RGL_BOOT); } catch (e) { return; }
  if (!b || !(Date.now() - b.t < 30 * 60000)) return;
  const n = RoomGL.crashN = (b.n || 0) + 1;
  let msg;
  if (n === 1 && ui.hdSala !== false) { ui.hdSala = false; msg = 'La sala in 3D si era chiusa (memoria del telefono piena): l\'ho riaperta più leggera, con HD spento'; }
  else if (n <= 2 && ui.roomGL !== false) { ui.roomGL = false; msg = 'La sala in 3D si chiudeva ancora: ho spento il 3D veloce (il bottone 3D lo riaccende)'; }
  else { if (/^#\/(ambiente|salamostra)\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/'); msg = 'La sala si chiudeva da sola: l\'app è ripartita dalla pagina iniziale'; }
  saveUI();
  setTimeout(() => { if (typeof toast === 'function') toast(msg); }, 1500);
}

/* ombre di contatto e riflesso del pavimento dentro i materiali della pianta realistica (valori in RoomGL.U).
   k: 'o' tutto il resto, 'f' pavimento, 'r' pavimento che riflette. vShop: il punto nelle misure del negozio (cm, y in giù) */
function rglPatch(s, k) {
  const U = RoomGL.U, r = k === 'r', m = k === 'm';
  ['uW2S', 'uAOMap', 'uAOBox', 'uAOOn', 'uEnvD', 'uGI', 'tGI', 'uGIBox', 'uGIN', 'tFAO', 'uFAOn', 'uFAOs'].concat(r ? ['tRefl', 'uTexMat', 'uRefl', 'tReflH', 'uRefl2', 'uReflS', 'uReflHDR'] : []).concat(m ? ['uBev'] : []).forEach(n => { s.uniforms[n] = U[n]; });
  s.uniforms.uFAO = { value: (this && this.userData && this.userData.fao) || new RoomGL.T.Vector4(0, 0, 0, 0) };
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nuniform mat4 uW2S;\nvarying vec3 vShop;\nvarying vec3 vShopN;\nattribute vec2 aF;\nvarying vec2 vF;' + (r ? '\nuniform mat4 uTexMat;\nvarying vec4 vRefl;' : '')
      + (m ? '\nattribute vec2 aE;\nvarying vec2 vE;\nvarying vec3 vEX;\nvarying vec3 vEY;' : ''))
    .replace('#include <project_vertex>', '#include <project_vertex>\nvF = aF;\nvec4 sWp = modelMatrix * vec4(transformed, 1.0);\nvShop = (uW2S * sWp).xyz;\nvShopN = mat3(uW2S) * (mat3(modelMatrix) * objectNormal);' + (r ? '\nvRefl = uTexMat * sWp;' : '')
      + (m ? '\nvE = aE; vEX = normalize((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vEY = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);' : ''));
  // metallo: spigoli appena tondi (uBev: 0,45 cm, nelle foto 0,6): vicino al bordo la normale piega verso fuori e lo spigolo prende la luce
  if (m) s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec2 uSz; uniform vec4 uBE; uniform float uBev; varying vec2 vE; varying vec3 vEX; varying vec3 vEY;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float R = min(uBev, 0.3 * min(uSz.x, uSz.y));
  float dl = vE.x * uSz.x, dr = (1.0 - vE.x) * uSz.x, dt = (1.0 - vE.y) * uSz.y, db = vE.y * uSz.y;
  vec3 b = vEX * (uBE.y * (1.0 - smoothstep(0.0, R, dr)) - uBE.x * (1.0 - smoothstep(0.0, R, dl))) + vEY * (uBE.w * (1.0 - smoothstep(0.0, R, db)) - uBE.z * (1.0 - smoothstep(0.0, R, dt)));
  normal = normalize(normal + b * 0.85);
}`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
uniform sampler2D uAOMap; uniform vec4 uAOBox; uniform float uAOOn; uniform float uEnvD;
uniform sampler2D tFAO; uniform float uFAOn; uniform vec2 uFAOs; uniform vec4 uFAO; varying vec2 vF;
uniform float uGI; uniform sampler2D tGI; uniform vec4 uGIBox; uniform vec2 uGIN;
varying vec3 vShop; varying vec3 vShopN;
vec3 rglSHc(float j, vec2 g) { return texture2D(tGI, vec2((j + 9.0 * g.x + 0.5) / (9.0 * uGIN.x), (g.y + 0.5) / uGIN.y)).rgb; }
vec3 rglGIat(vec2 g, vec3 n) {   // luce che arriva (irradianza) dalla sonda g, armoniche sferiche (come three shGetIrradianceAt)
  return rglSHc(0.0, g) * 0.886227 + 1.023328 * (rglSHc(1.0, g) * n.y + rglSHc(2.0, g) * n.z + rglSHc(3.0, g) * n.x)
    + 0.858086 * (rglSHc(4.0, g) * n.x * n.y + rglSHc(5.0, g) * n.y * n.z + rglSHc(7.0, g) * n.x * n.z)
    + rglSHc(6.0, g) * (0.743125 * n.z * n.z - 0.247708) + rglSHc(8.0, g) * 0.429043 * (n.x * n.x - n.y * n.y);
}
vec3 rglGI(vec3 n) {   // tra le 4 sonde intorno
  vec2 q = clamp((vShop.xz - uGIBox.xy) * uGIBox.zw, vec2(0.0), uGIN - 1.0), i0 = floor(q), f = q - i0, i1 = min(i0 + 1.0, uGIN - 1.0);
  return max(mix(mix(rglGIat(i0, n), rglGIat(vec2(i1.x, i0.y), n), f.x), mix(rglGIat(vec2(i0.x, i1.y), n), rglGIat(i1, n), f.x), f.y), vec3(0.0));
}
${r ? 'uniform sampler2D tRefl; uniform vec3 uRefl; varying vec4 vRefl; uniform sampler2D tReflH; uniform vec2 uRefl2; uniform vec2 uReflS; uniform float uReflHDR;' : ''}
float rglAO(float fd) {
  vec3 n = normalize(vShopN) * fd; float h = -vShop.y, fade = 1.0; vec2 p = vShop.xz;
  if (abs(n.y) > 0.7) { if (h > 6.0) return 1.0; }
  else { p += normalize(n.xz) * 3.0; fade = exp(-max(h, 0.0) / 40.0); }
  vec4 a4 = texture2D(uAOMap, vec2((p.x - uAOBox.x) * uAOBox.z, (p.y - uAOBox.y) * uAOBox.w));
  float a = abs(n.y) > 0.7 && h < 0.6 ? a4.g : a4.r;   // il pavimento della stanza: anche l'ombra delle pedane dei box
  return mix(1.0, a, fade * uAOOn);
}`)
    // con la luce rimbalzata (giOn) la luce diffusa viene dalla sonda della sala, la stanza dei riflessi dà solo i riflessi
    .replace('#include <lights_fragment_maps>', '#if defined( RE_IndirectDiffuse )\nif (uGI > 0.5) irradiance += rglGI(normalize(vShopN) * faceDirection);\n#endif\n'
      + RoomGL.T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getLightProbe', 'iblIrradiance += uEnvD * getLightProbe'))
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
float sAO = rglAO(faceDirection);
if (uFAOn > 0.5 && uFAO.z > 0.5) {   // ombre tra i pezzi (faoBake): il lato che si vede; i pezzi chiari si rischiarano tra loro (più rimbalzi, Jimenez 2016)
  vec2 fo = texture2D(tFAO, (uFAO.xy + vec2(0.5) + clamp(vF, 0.0, 1.0) * (uFAO.zw - 1.0)) * uFAOs).rg;
  float fa = faceDirection > 0.0 ? fo.r : fo.g, al = dot(material.diffuseColor, vec3(0.3333));
  sAO *= max(fa, ((fa * (2.0404 * al - 0.3324) + (0.6417 - 4.7951 * al)) * fa + (2.7552 * al + 0.6903)) * fa);
}
reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO;
reflectedLight.directDiffuse *= mix(1.0, sAO, 0.85); reflectedLight.directSpecular *= mix(1.0, sAO, 0.85);`);
  // il riflesso del pavimento: nelle foto (uReflHDR) la sala riflessa è in luce vera (le lenti dei faretti e i pannelli LED molto
  // più forti di un muro bianco: nel riflesso diventano punti e rettangoli brillanti), si mescola prima della curva dei toni;
  // nel 3D che si gira com'era (riflesso già in toni, dopo la curva)
  const RB = hdr => `{
  // solo il rilievo della texture sposta il riflesso: col pavimento dritto (vNormal) niente, se no il riflesso si stacca dalla base
  // e gli espositori sembrano sospesi
  vec4 rc = vRefl; rc.xy += (normal.xy - normalize(vNormal).xy * faceDirection) * 0.012 * rc.w;
  // quello che si riflette qui quanto sta in alto: nitido dove tocca terra, poi sempre più sfocato e debole
  float hh = texture2DProj(tReflH, rc).r * 300.0, rad = hh * uRefl2.x;
  vec2 ro = rad * uReflS;   // raggio della sfocatura (diviso per la distanza da textureProj)
  float lb = uRefl.z + clamp(log2(max(1.0, rad * uReflS.x / max(rc.w, 1.0) * 256.0)), 0.0, 3.0);   // più è largo, più si legge sfocato
  vec3 rf = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 2.39996 + 0.7, q = sqrt((float(i) + 0.5) / 8.0);
    vec4 c = rc; c.xy += vec2(cos(a), sin(a)) * q * ro;
    vec4 tx = texture2DProj(tRefl, c, lb); rf += ${hdr ? 'tx.rgb' : 'sRGBToLinear(tx).rgb'};
  }
  rf *= 0.125;
  float cv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), fr = uRefl.y + (1.0 - uRefl.y) * pow(1.0 - cv, 5.0);
  float kr = clamp(fr * uRefl.x, 0.0, 0.85);${hdr ? `
  // le luci (oltre il bianco): svaniscono salendo molto più piano del resto; sui lucidi e lappati nitide (il picco) con l'alone,
  // sui ruvidi (legno, opaco) solo una macchia morbida, niente lucido finto
  float sh = clamp(1.4 - 0.6 * uRefl.z, 0.0, 1.0);
  vec3 c0 = texture2DProj(tRefl, rc, uRefl.z * 0.5).rgb, cB = texture2DProj(tRefl, rc, lb + 1.5 * uRefl.z).rgb;
  vec3 hot = (0.5 * sh * (max(c0 - 1.0, 0.0) + max(rf - 1.0, 0.0)) + (1.0 - sh) * max(cB - 1.0, 0.0)) * exp(-hh / (uRefl2.y * 4.0));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, min(rf, vec3(1.0)) * sAO, kr * exp(-hh / uRefl2.y)) + hot * kr * sAO;` : `
  gl_FragColor.rgb = mix(gl_FragColor.rgb, rf * sAO, kr * exp(-hh / uRefl2.y));`}
}`;
  if (r) s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `if (uReflHDR > 0.5) ${RB(true)}
#include <tonemapping_fragment>
if (uReflHDR < 0.5) ${RB(false)}`);
}
function rglShO(s) { rglPatch.call(this, s, 'o'); }
function rglShF(s) { rglPatch.call(this, s, 'f'); }
function rglShR(s) { rglPatch.call(this, s, 'r'); }
function rglShG(s) {   // vetro: più riflesso e meno trasparente di sbieco (Fresnel)
  rglPatch.call(this, s, 'o');
  s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', `#include <output_fragment>
{ float gF = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 5.0); gl_FragColor.a = mix(diffuseColor.a, 1.0, 0.04 + 0.86 * gF); }`);
}
function rglShMir(s) {   // specchio: nelle foto il riflesso è la ripresa dalla camera specchiata (giOn), al posto della stanza dei riflessi
  rglPatch.call(this, s, 'o'); Object.assign(s.uniforms, this.userData.mU);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMirM;\nvarying vec4 vMir;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvMir = uMirM * modelMatrix * vec4(transformed, 1.0);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMir; uniform float uMirOn; varying vec4 vMir;')
    .replace('#include <lights_fragment_end>', '#if defined( RE_IndirectSpecular )\nif (uMirOn > 0.5) radiance = texture2DProj(tMir, vMir).rgb * 1.25;\n#endif\n#include <lights_fragment_end>');
}
function rglShP(s) { rglPatch.call(this, s, 'r'); const r = this.userData.refl; s.uniforms.uRefl = { value: r[0] }; s.uniforms.uRefl2 = { value: r[1] }; }   // pavimento posato lucido: i suoi valori
/* alone delle luci nelle foto realistiche, come l'obiettivo di una macchina fotografica: quello che è quasi bianco (lenti
   dei faretti, pannelli LED, riflessi forti) si allarga in un alone morbido, stretto e chiaro più uno largo e leggero.
   Calcolato a un quarto della misura e poi ingrandito e sommato all'immagine (canvas 'lighter') */
let RGL_BLOOM = 1.1;
function rglBloom(acc, w, h, n) {
  const BL = RGL_BLOOM / 16, k = 4, W = Math.ceil(w / k), H = Math.ceil(h / k), N = W * H, TH = 243, inv = 1 / n;
  const C = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  let any = false;
  for (let y = 0; y < h; y++) {
    const src = (h - 1 - y) * w * 3, row = ((y / k) | 0) * W;
    for (let x = 0; x < w; x++) {
      const s = src + x * 3, r = acc[s] * inv, g = acc[s + 1] * inv, b = acc[s + 2] * inv, m = Math.max(r, g, b);
      if (m <= TH) continue;
      const e = (m - TH) / (255 - TH), q = e * e / 255, i = row + ((x / k) | 0);
      C[0][i] += r * q; C[1][i] += g * q; C[2][i] += b * q; any = true;
    }
  }
  if (!any) return null;
  const tmp = new Float32Array(N), box = (a, o, r) => {   // sfocatura a scatola, in orizzontale poi in verticale
    const d = 1 / (2 * r + 1);
    for (let y = 0; y < H; y++) { const b = y * W; let s = 0; for (let i = -r; i <= r; i++) s += a[b + Math.min(W - 1, Math.max(0, i))];
      for (let x = 0; x < W; x++) { tmp[b + x] = s * d; s += a[b + Math.min(W - 1, x + r + 1)] - a[b + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let i = -r; i <= r; i++) s += tmp[Math.min(H - 1, Math.max(0, i)) * W + x];
      for (let y = 0; y < H; y++) { o[y * W + x] = s * d; s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
  };
  const r1 = Math.max(1, Math.round(W / 260)), r2 = r1 * 6, sm = new Float32Array(N), wd = new Float32Array(N), out = [];
  for (const a of C) {
    sm.set(a); for (let p = 0; p < 3; p++) box(sm, sm, r1);
    wd.set(a); for (let p = 0; p < 3; p++) box(wd, wd, r2);
    const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = (sm[i] * 0.55 + wd[i] * 0.45) * BL; out.push(o);
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), im = cx.createImageData(W, H), d = im.data;
  for (let i = 0, t = 0; i < N; i++, t += 4) { d[t] = Math.min(255, out[0][i] * 255); d[t + 1] = Math.min(255, out[1][i] * 255); d[t + 2] = Math.min(255, out[2][i] * 255); d[t + 3] = 255; }
  cx.putImageData(im, 0, 0); return cv;
}
function rglShM(s) { rglPatch.call(this, s, 'm'); const u = (this && this.userData) || {}; s.uniforms.uSz = { value: u.sz || new RoomGL.T.Vector2(10, 10) }; s.uniforms.uBE = { value: u.be || new RoomGL.T.Vector4(1, 1, 1, 1) }; }

/* forma con gli angoli tondi (border-radius) nelle coordinate del piano: x 0..w, y 0..h verso il basso come nella pagina;
   null se gli angoli sono dritti */
function roundShape(T, cs, w, h) {
  const px = (v, s) => /%$/.test(v) ? parseFloat(v) / 100 * s : parseFloat(v) || 0;
  const r = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map(k => {
    const [a, b = a] = (cs[k] || '0px').split(' '); return [Math.min(px(a, w), w / 2), Math.min(px(b, h), h / 2)]; });
  if (r.every(([a, b]) => a < 0.05 || b < 0.05)) return null;
  const [tl, tr, br, bl] = r, s = new T.Shape(), P = Math.PI;
  s.moveTo(tl[0], 0);
  if (tr[0] < 0.05 || tr[1] < 0.05) s.lineTo(w, 0); else s.absellipse(w - tr[0], tr[1], tr[0], tr[1], -P / 2, 0, false);
  if (br[0] < 0.05 || br[1] < 0.05) s.lineTo(w, h); else s.absellipse(w - br[0], h - br[1], br[0], br[1], 0, P / 2, false);
  if (bl[0] < 0.05 || bl[1] < 0.05) s.lineTo(0, h); else s.absellipse(bl[0], h - bl[1], bl[0], bl[1], P / 2, P, false);
  if (tl[0] < 0.05 || tl[1] < 0.05) s.lineTo(0, 0); else s.absellipse(tl[0], tl[1], tl[0], tl[1], P, 1.5 * P, false);
  const g = new T.ShapeGeometry(s, 12), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w, 1 - pos.getY(i) / h);   // foto e grana come sul piano
  return g;
}
/* sfumatura del CSS (linear-/radial-gradient con colori # o rgb) disegnata su una tela, come la disegna il browser */
function rglGradTex(T, bi, w, h) {
  const m = /^(linear|radial)-gradient\((.*)\)$/.exec(String(bi).trim()); if (!m) return null;
  const parts = m[2].split(/,(?![^(]*\))/).map(v => v.trim()), col = /^(#[0-9a-f]{3,8}|rgba?\([^)]*\))/i;
  const head = col.test(parts[0]) ? '' : parts.shift();
  const S = parts.map(v => [(v.match(col) || [])[1], (v.match(/([\d.]+)%\s*$/) || [])[1]]).filter(v => v[0]).map(([c, p]) => [c, p == null ? null : +p / 100]);
  if (S.length < 2) return null;
  if (S[0][1] == null) S[0][1] = 0; if (S[S.length - 1][1] == null) S[S.length - 1][1] = 1;
  for (let i = 1; i < S.length - 1; i++) if (S[i][1] == null) { let j = i; while (S[j][1] == null) j++; for (let k = i; k < j; k++) S[k][1] = S[i - 1][1] + (S[j][1] - S[i - 1][1]) * (k - i + 1) / (j - i + 1); }
  const k = 256 / Math.max(w, h), cw = Math.max(4, Math.round(w * k)), ch = Math.max(4, Math.round(h * k));
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d');
  let g, sy = 1;
  if (m[1] === 'linear') {
    const a = (head.match(/(-?[\d.]+)deg/) ? parseFloat(head.match(/(-?[\d.]+)deg/)[1]) : 180) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(cw * dx) + Math.abs(ch * dy);
    g = x.createLinearGradient(cw / 2 - dx * L / 2, ch / 2 - dy * L / 2, cw / 2 + dx * L / 2, ch / 2 + dy * L / 2);
  } else {
    const at = head.match(/at\s+([\d.]+)%\s+([\d.]+)%/), px = (at ? +at[1] / 100 : 0.5) * cw, py = (at ? +at[2] / 100 : 0.5) * ch;
    const fx = Math.max(px, cw - px), fy = Math.max(py, ch - py);
    let rx, ry; if (/circle/.test(head)) rx = ry = Math.hypot(fx, fy); else { rx = fx * Math.SQRT2; ry = fy * Math.SQRT2; }   // ellisse fino all'angolo più lontano
    sy = ry / rx; x.translate(px, py); x.scale(1, sy); g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    x.fillStyle = g; S.forEach(([c, p]) => g.addColorStop(Math.max(0, Math.min(1, p)), c)); x.fillRect(-px, -py / sy, cw, ch / sy);
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; return t;
  }
  S.forEach(([c, p]) => g.addColorStop(Math.max(0, Math.min(1, p)), c)); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
  const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; return t;
}
/* impiallacciato dei mobili (rovere, noce): tela di 120 × 60 cm, venatura lungo x con gli anelli che ondeggiano, fibre e pori.
   Chiara (si moltiplica col colore della finitura), rilievo leggero e ruvidità che segue la venatura */
let _wood = null;
function woodMaps(T) {
  if (_wood) return _wood;
  const W = 1024, H = 512, h = new Float32Array(W * H);
  let sd = 90211; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const R = Float32Array.from({ length: 16384 }, rnd), K = 16383, sm = t => t * t * (3 - 2 * t);
  const n1 = x => { const i = Math.floor(x), u = sm(x - i); return R[i & K] + (R[(i + 1) & K] - R[i & K]) * u; };
  const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), a = R[(i + j * 157) & K], b = R[(i + 1 + j * 157) & K], c = R[(i + (j + 1) * 157) & K], d = R[(i + 1 + (j + 1) * 157) & K];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const yy = y + 30 * (n2(x * 0.0025, y * 0.003) - 0.5) + 8 * (n2(x * 0.01, y * 0.012) - 0.5);   // gli anelli ondeggiano lungo la tavola
    // anelli a distanza irregolare (1-3 cm), la riga più o meno marcata lungo la tavola; macchie larghe di tono; fibre; pori a trattini
    const ring = yy * 0.055 + 4 * n1(yy * 0.008) + 1.2 * n1(yy * 0.05), f = ring - Math.floor(ring);
    const late = Math.exp(-Math.pow((f - 0.8) / 0.05, 2)) * (0.55 + 0.45 * n2(x * 0.01, yy * 0.05));
    const fib = (n1(yy * 1.7 + 31) - 0.5) * (0.5 + 0.5 * n2(x * 0.03, yy * 0.25));
    h[y * W + x] = 0.9 - 0.1 * late - 0.09 * (n2(x * 0.0015, yy * 0.01) - 0.5) + 0.05 * fib - (R[((x >> 3) * 7 + (yy | 0) * 131) & K] > 0.986 ? 0.035 : 0);
  }
  const mk = (fn, srgb) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x2 = 0; x2 < W; x2++) { const i = (y * W + x2) * 4, c = fn(x2, y); im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; };
  const Hh = (x, y) => h[((y + H) % H) * W + ((x + W) % W)];
  const map = mk((x, y) => { const v = Math.max(0, Math.min(255, Hh(x, y) * 255)); return [v, v, v]; }, true);
  const normal = mk((x, y) => { const dx = (Hh(x + 1, y) - Hh(x - 1, y)) * 2.2, dy = (Hh(x, y + 1) - Hh(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1);
    return [(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255]; }, false);
  const rough = mk((x, y) => { const v = Math.max(150, Math.min(255, 255 - (Hh(x, y) - 0.75) * 260)); return [v, v, v]; }, false);
  return (_wood = { map, normal, rough });
}
/* texture del metallo verniciato a polvere (nero opaco): rilievo fine e irregolare + ruvidità che varia appena. Ripetibile senza giunte. */
let _powder = null;
function powderMaps(T) {
  if (_powder) return _powder;
  const N = 256, h = new Float32Array(N * N);
  const octave = (P, amp) => {   // rumore a reticolo periodico (si ripete senza giunte)
    const g = Array.from({ length: P * P }, () => Math.random());
    const at = (x, y) => g[((y + P) % P) * P + ((x + P) % P)], sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N * P, fy = y / N * P, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx, b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
      h[y * N + x] += (a + (b - a) * ty) * amp;
    }
  };
  octave(24, 1); octave(48, 0.6); octave(128, 0.35);
  for (let i = 0; i < h.length; i++) h[i] += Math.random() * 0.12;   // grana finissima della polvere
  const cn = document.createElement('canvas'), cr = document.createElement('canvas'); cn.width = cn.height = cr.width = cr.height = N;
  const xn = cn.getContext('2d'), xr = cr.getContext('2d'), dn = xn.createImageData(N, N), dr = xr.createImageData(N, N);
  const H = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 1.6, dy = (H(x, y + 1) - H(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    dn.data[i] = (-dx / l * 0.5 + 0.5) * 255; dn.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; dn.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; dn.data[i + 3] = 255;
    const r = 235 + (H(x, y) - 1.1) * 30; dr.data[i] = dr.data[i + 1] = dr.data[i + 2] = Math.max(150, Math.min(255, r)); dr.data[i + 3] = 255;
  }
  xn.putImageData(dn, 0, 0); xr.putImageData(dr, 0, 0);
  const mk = c => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  return (_powder = { normal: mk(cn), rough: mk(cr) });
}
