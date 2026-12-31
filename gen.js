// Procedural city generator for Emergency Landing.
// Every city keeps the same flight corridor idea (an avenue running toward -Z that ends at the runway),
// but the avenue bends, and each theme has its own buildings, landmarks, obstacles and decor.
import * as THREE from 'three';
import { rng, getMats, FACADE_FLOORS, SUN_DIR } from './city.js';
import { decorate, poolMaterial } from './street.js';
import { hasVehicles, makeFleet } from './vehicles.js';
import { hasLandmarks, placeLandmark } from './landmarks.js';
import { hasTrain, makeTrain } from './train.js';
import { plantTrees } from './life.js';
import { RK, hasRoofKit } from './roofkit.js';

export const THEMES = {
  downtown: { name: 'מרכז העסקים', styles: ['glass', 'dark', 'white', 'brick', 'beige'], h: [30, 210], amp: 38, halfW: 35, ground: 0x2c2a2a,
    obstacles: ['tower', 'bridge', 'swing', 'crane', 'tower', 'bridge', 'swing'], ceil: 85, lm: ['Eiffel', 'Burj'], balloons: 2, sky: [40, 200], parapet: 0xb6c0c9 },
  coastal: { name: 'עיר החוף', styles: ['pastel', 'pastel', 'white', 'glass'], h: [14, 120], amp: 48, halfW: 38, ground: 0x6a6a52,
    sea: 1, palms: true, obstacles: ['bridge', 'tower', 'swing', 'bridge', 'tower'], ceil: 75, lm: ['Bridge'], lighthouse: true, balloons: 5, sky: [15, 90], parapet: 0xf4efe6 },
  port: { name: 'עיר הנמל', styles: ['concrete', 'brick', 'concrete', 'dark'], h: [14, 95], amp: 26, halfW: 40, ground: 0x3a3a3c,
    sea: -1, containers: true, obstacles: ['gantry', 'stack', 'swing', 'gantry', 'bridge', 'swing'], ceil: 72, lm: ['Bridge', 'Bridge'], lighthouse: true, sky: [15, 70], parapet: 0x8a8a86 },
  desert: { name: 'עיר המדבר', styles: ['sand', 'sand', 'white', 'glass'], h: [12, 60], amp: 55, halfW: 42, ground: 0xc8a878,
    dunes: true, palms: true, spires: true, obstacles: ['spire', 'arch', 'swing', 'arch', 'spire'], ceil: 85, lm: ['Burj', 'Burj'], balloons: 4, sky: [10, 45], parapet: 0xe6d2ae },
  old: { name: 'העיר העתיקה', styles: ['stone', 'stone', 'beige'], h: [10, 34], amp: 60, halfW: 30, ground: 0x8a7a62,
    domes: true, obstacles: ['minaret', 'arch', 'minaret', 'arch', 'minaret'], ceil: 60, lm: ['Clock', 'Clock'], balloons: 2, sky: [8, 30], parapet: 0xe9dcc2 },
  mountain: { name: 'מעבר הרים', styles: ['rock'], h: [50, 190], amp: 70, halfW: 40, ground: 0x4d5c3a,
    obstacles: ['rockarch', 'cable', 'swing', 'rockarch', 'cable'], ceil: 80, sky: [150, 420], parapet: 0x6a645c, mountains: true, pines: true, noSigns: true, noRoofs: true, balloons: 2 },
  future: { name: 'העיר העתידנית', styles: ['neon', 'dark', 'glass', 'neon'], h: [60, 260], amp: 40, halfW: 36, ground: 0x1a1a22,
    crowns: true, obstacles: ['hoop', 'tube', 'hoop', 'swing', 'tube', 'hoop'], ceil: 95, lm: ['Needle', 'Burj', 'Needle'], sky: [60, 260], parapet: 0x2a2a34 },
  // the avenue is water: a lake through the city, a river in a canyon, an island between two seas, and a smoky industrial zone
  lake: { name: 'עיר האגם', styles: ['glass', 'white', 'pastel', 'beige'], h: [22, 150], amp: 45, halfW: 58, ground: 0x4e6a46, water: true,
    obstacles: ['mast', 'footbridge', 'fountain', 'mast', 'footbridge', 'fountain'], ceil: 82, lm: ['Bridge', 'Needle'], balloons: 4, sky: [25, 140], parapet: 0xe9e6de, boats: true },
  canyon: { name: 'הנהר בקניון', styles: ['rock'], h: [70, 210], amp: 78, halfW: 34, ground: 0x6b5a44, water: true, river: true,
    obstacles: ['stonebridge', 'pylon', 'rockarch', 'stonebridge', 'pylon', 'cable'], ceil: 78, sky: [150, 420], parapet: 0x6a645c, mountains: true, pines: true, noSigns: true, noRoofs: true, balloons: 1, boats: true },
  island: { name: 'האי הטרופי', styles: ['pastel', 'white', 'sand', 'pastel'], h: [8, 48], amp: 42, halfW: 38, ground: 0xcdb98a, sea: 1, isle: true, palms: true,
    obstacles: ['mast', 'bridge', 'swing', 'fountain', 'mast'], ceil: 70, lighthouse: true, balloons: 5, sky: [12, 60], parapet: 0xf6efe0, volcano: true },
  industrial: { name: 'אזור התעשייה', styles: ['concrete', 'brick', 'dark', 'concrete'], h: [16, 85], amp: 30, halfW: 40, ground: 0x393834,
    obstacles: ['chimney', 'pipe', 'gantry', 'chimney', 'pipe', 'crane'], ceil: 88, sky: [25, 100], parapet: 0x77736c, noSigns: true }
};


export function buildCity(themeKey, seed, renderer, opts = {}) {
  const TH = THEMES[themeKey], R = rng(seed), mats = getMats(renderer);
  // opts.zStart: where the avenue begins (30, or the end of the Blender city when continuing it); opts.len: where it ends
  const Z0 = opts.zStart ?? 30, ZEND = -(opts.len || 1115), STREETS = [];
  for (let z = Z0 - 151; z > ZEND + 60; z -= 180) STREETS.push(z);
  const R0 = ZEND - 135, RTHR = R0 - 15, R1 = R0 - 600, RC = R0 - 300;   // runway after the city
  const zA = Z0 - 110, zB = ZEND + 5, top = Z0 > 0 ? 400 : Z0, bot = R1 - 500, span = top - bot, mid = (top + bot) / 2;
  const group = new THREE.Group(); group.name = 'GenCity';
  const boxes = [], avenueBoxes = [], disposables = [];
  const sign = R() < .5 ? -1 : 1, k = (R() < .5 ? 1 : 2) + Math.floor(((opts.zStart ?? 30) + (opts.len || 1115)) / 1300) + (opts.kAdd || 0), amp = TH.amp * (.7 + R() * .3) * (opts.ampMul || 1);
  // avenue centre line: 0 at the start and at the runway, bends in between
  const center = z => { const t = (zA - z) / (zA - zB); if (t <= 0 || t >= 1) return 0; const s = Math.sin(Math.PI * t); return sign * amp * s * s * Math.sin(Math.PI * t * k); };
  const slope = z => (center(z - 1) - center(z + 1)) / 2;   // dx per metre travelled toward -Z
  const halfW = opts.halfW || TH.halfW;   // a level can squeeze the avenue (e.g. a narrow mountain valley)
  const add = (o, cast = true) => { o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  const std = (color, rough = .8, metal = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); disposables.push(m); return m; };
  const glow = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); disposables.push(m); return m; };
  const solid = (name, x0, y0, z0, x1, y1, z1, inAvenue) => { const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); b.name = name; boxes.push(b); if (inAvenue) avenueBoxes.push(b); return b; };
  // a train line on a bridge deck: ballast, two rails, portal stations at both ends, and the train itself
  const trainLine = (xa, xb, y, z, portalH, ground) => {
    if (!hasTrain()) return;
    renderer.localClippingEnabled = true;
    const L = xb - xa, mx = (xa + xb) / 2, rail = std(0x8a9098, .35, .85), bal = std(0x4a4440, .95);
    add(boxMesh(L, .22, 3.4, mx, y + .11, z, bal), false);
    for (const s of [-.72, .72]) add(boxMesh(L, .18, .14, mx, y + .31, z + s, rail), false);
    const pm = std(0x59606a, .7, .2), dark = std(0x111216, .9), lamp = glow(2.4, 1.9, 1.1);
    for (const sd of [-1, 1]) {
      const xf = sd < 0 ? xa : xb, xo = xf + sd * 16, cx = (xf + xo) / 2, y0 = ground ? 0 : y - 4, h = y + portalH - y0;
      add(boxMesh(16, h, 10, cx, y0 + h / 2, z, pm));
      add(boxMesh(.3, 6.2, 4.4, xf + sd * .05, y + 3.1, z, dark), false);
      add(boxMesh(.4, .5, 6.5, xf - sd * .1, y + 6.8, z, lamp), false);
      solid('Station', Math.min(xf, xo), y0, z - 5, Math.max(xf, xo), y + portalH, z + 5, false);
    }
    const T = makeTrain(xa, xb, y + .4, z, R); if (!T) return;
    group.add(T.obj); for (const m of T.mats) disposables.push(m);
    boxes.push(T.box); avenueBoxes.push(T.box);
    dyn.push(t => T.at(t));
  };
  const snow = !!opts.snow;
  const dmy = new THREE.Object3D(), hv = new THREE.Vector3();

  /* ---------- ground, avenue ribbon, streets ---------- */
  const gBot = (opts.carrier || opts.ditch) ? ZEND - 40 : bot;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2600, top - gBot).rotateX(-Math.PI / 2), std(snow ? 0xe8ecf0 : TH.ground, .95));
  ground.position.set(0, -.03, (top + gBot) / 2); add(ground, false);
  const ribbon = (offA, offB, y, mat) => {
    const pos = [], idx = [], uv = []; let n = 0;
    for (let z = Z0 + 10; z >= ZEND - 10; z -= 8) { const c = center(z); pos.push(c + offA, y, z, c + offB, y, z); uv.push(offA / 1400, z / 600, offB / 1400, z / 600); if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    disposables.push(g); return add(new THREE.Mesh(g, mat), false);
  };
  const roadM = opts.wet ? std(0x141518, .16, .4) : std(snow ? 0x6a6e74 : 0x1d1d21, .85), walkM = std(snow ? 0xdfe3e8 : 0x7a7670, .9);
  if (TH.water) {   // lake / river: water between two stone promenades
    ribbon(-halfW, halfW, .05, seaMat());
    const quay = std(TH.river ? 0x6d6152 : 0xb9b2a3, .9);
    ribbon(halfW, halfW + 7, .12, walkM); ribbon(-halfW - 7, -halfW, .12, walkM); ribbon(halfW - .6, halfW, .3, quay); ribbon(-halfW, -halfW + .6, .3, quay);
  } else {
  ribbon(-halfW, halfW, .03, roadM);
  ribbon(halfW, halfW + 7, .12, walkM); ribbon(-halfW - 7, -halfW, .12, walkM);
  for (const z of STREETS) { const st = new THREE.Mesh(new THREE.PlaneGeometry(540, 22).rotateX(-Math.PI / 2), roadM); st.position.set(0, .02, z); add(st, false); }
  }
  // lane dashes
  const dashes = [];
  if (!TH.water) for (let z = Z0; z > ZEND; z -= 24) for (const off of [-halfW / 2, 0, halfW / 2]) dashes.push([center(z) + off, z, Math.atan(slope(z))]);
  instanced(new THREE.BoxGeometry(.5, .05, 7), glow(.9, .9, .85), dashes, (a, d) => { d.position.set(a[0], .07, a[1]); d.rotation.set(0, a[2], 0); }, false);

  /* ---------- sea / beach ---------- */
  let seaEdge = Infinity;   // |x| beyond which the sea starts on the sea side
  if (TH.sea) {
    seaEdge = 175;
    const wm = seaMat();
    if (TH.isle) seaEdge = 150;
    for (const sd of TH.isle ? [-1, 1] : [TH.sea]) {
      const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, span).rotateX(-Math.PI / 2), wm); water.position.set(sd * (seaEdge + 22 + 700), .08, mid); add(water, false);
      const beach = new THREE.Mesh(new THREE.PlaneGeometry(26, span).rotateX(-Math.PI / 2), std(snow ? 0xe8ecf0 : TH.containers ? 0x5d5d5f : 0xe3cf9e, .95));
      beach.position.set(sd * (seaEdge + 9), .1, mid); add(beach, false);
    }
  }

  function seaMat() {
    if (opts.seaMat) return opts.seaMat;
    // a real tiling wave normal map: a sum of sine swells (integer frequencies, so it tiles) turned into surface normals
    const wc = document.createElement('canvas'); wc.width = wc.height = 256; { const N = 256, x = wc.getContext('2d'), im = x.createImageData(N, N), W = [];
      for (let i = 0; i < 22; i++) { const kx = Math.round((R() - .5) * 26), ky = Math.round((R() - .2) * 22) || 1, k = Math.hypot(kx, ky) || 1; W.push([kx, ky, 1.25 / k, R() * 6.283]); }
      const H = new Float32Array(N * N), T = 6.2832 / N;
      for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { let h = 0; for (const w of W) h += w[2] * Math.sin((w[0] * px + w[1] * py) * T + w[3]); H[py * N + px] = h; }
      for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { const l = H[py * N + (px + N - 1) % N], r = H[py * N + (px + 1) % N], u = H[((py + N - 1) % N) * N + px], d = H[((py + 1) % N) * N + px];
        let nx = (l - r) * 1.6, ny = (u - d) * 1.6, nz = 1; const s = 1 / Math.hypot(nx, ny, nz), o = (py * N + px) * 4;
        im.data[o] = (nx * s * .5 + .5) * 255; im.data[o + 1] = (ny * s * .5 + .5) * 255; im.data[o + 2] = (nz * s * .5 + .5) * 255; im.data[o + 3] = 255; }
      x.putImageData(im, 0, 0); }
    const wn = new THREE.CanvasTexture(wc); wn.wrapS = wn.wrapT = THREE.RepeatWrapping; wn.repeat.set(60, 140);
    const wm = new THREE.MeshStandardMaterial({ color: snow ? 0x2c3e4c : 0x0a2a3c, roughness: .05, metalness: 0, normalMap: wn, normalScale: new THREE.Vector2(.6, .6), envMapIntensity: 1.8 });
    wm.name = 'Water'; disposables.push(wn, wm); opts.waterTex = wn; opts.seaMat = wm; return wm;
  }
  /* ---------- buildings ---------- */
  const geo = {}; for (const s of TH.styles) geo[s] = { p: [], n: [], u: [] };
  const roof = { p: [], n: [], u: [] };
  const tiersAll = [];
  // facade pieces from Blender for the wall that faces the avenue: balconies, entrance canopies, shop awnings, fins and ledges
  const fk = hasRoofKit() && RK.Balcony ? { Balcony: [], Canopy: [], Fin: [], Ledge: [], Awning: [] } : null;
  const HOMES = { pastel: 1, white: 1, beige: 1, brick: 1, sand: 1, stone: 1 };
  const dress = (x0, z0, x1, z1, th, style) => {
    const zm = (z0 + z1) / 2, c = center(zm), face = (x0 + x1) / 2 < c ? 1 : -1, wx = face > 0 ? x1 : x0, len = z1 - z0;
    if (Math.abs(wx - c) > 120 || len < 9 || style === 'rock') return;
    const fh = 32 / FACADE_FLOORS(style), nF = Math.floor(th / fh), q = face > 0 ? 1 : 3;
    if (HOMES[style]) {
      const every = R() < .5 ? 1 : 2, top = Math.min(nF, 14);
      let i = 0; for (let z = z0 + 3; z <= z1 - 3; z += 5.2, i++) { if (i % every) continue;
        for (let f = 1; f < top; f++) if (fk.Balcony.length < 2600) fk.Balcony.push([wx, f * fh, z, q]); }
      if (len > 14 && R() < .7) fk.Canopy.push([wx, 0, zm, q]);
      else for (let z = z0 + 3.5; z <= z1 - 3.5; z += 6) if (R() < .7) fk.Awning.push([wx, 0, z, q]);
    } else {
      for (let z = z0 + 2; z <= z1 - 2; z += 4) if (fk.Fin.length < 3000) fk.Fin.push([wx, 0, z, q, 1, th]);
      for (let f = 4; f < nF; f += 4) fk.Ledge.push([wx, f * fh, zm, q, len + .6, 1]);
      if (len > 12) fk.Canopy.push([wx, 0, zm, q]);
    }
  };
  const quad = (G, a, b, c, d, nrm, uv) => { // two triangles a b c, a c d
    for (const [v, t] of [[a, uv[0]], [b, uv[1]], [c, uv[2]], [a, uv[0]], [c, uv[2]], [d, uv[3]]]) { G.p.push(...v); G.n.push(...nrm); G.u.push(...t); }
  };
  const boxFaces = (G, x0, y0, z0, x1, y1, z1, du, dv) => {
    const W = x1 - x0, D = z1 - z0, v0 = 1 - y0 / 8 + dv, v1 = 1 - y1 / 8 + dv;
    const face = (a, b, nrm, len, uo) => quad(G, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], nrm, [[uo, v0], [uo + len / 8, v0], [uo + len / 8, v1], [uo, v1]]);
    face([x0, z1], [x1, z1], [0, 0, 1], W, du); face([x1, z1], [x1, z0], [1, 0, 0], D, du + W / 8);
    face([x1, z0], [x0, z0], [0, 0, -1], W, du + (W + D) / 8); face([x0, z0], [x0, z1], [-1, 0, 0], D, du + (2 * W + D) / 8);
    quad(roof, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  };
  const building = (x0, z0, x1, z1, h, style, inAvenue, name = 'Bld') => {
    const G = geo[style] || (geo[style] = { p: [], n: [], u: [] });
    const tiers = h > 70 ? 1 + ((R() * 3) | 0) : R() < .3 ? 2 : 1;
    let y = 0; const du = R() * 4, dv = Math.floor(R() * FACADE_FLOORS(style)) * 4 / FACADE_FLOORS(style);
    const list = [];
    for (let t = 0; t < tiers; t++) {
      const th = t === tiers - 1 ? h - y : (h - y) * (.45 + R() * .25);
      boxFaces(G, x0, y, z0, x1, y + th, z1, du, dv);
      if (fk && t === 0) dress(x0, z0, x1, z1, th, style);
      solid(name, x0, y, z0, x1, y + th, z1, inAvenue);
      list.push({ x0, x1, z0, z1, y1: y + th, style });
      y += th; const inset = 2.5 + R() * 3;
      if (x1 - x0 < 2 * inset + 8 || z1 - z0 < 2 * inset + 8) break;
      x0 += inset; x1 -= inset; z0 += inset; z1 -= inset;
    }
    tiersAll.push(list);
  };
  const pick = () => TH.styles[(R() * TH.styles.length) | 0];
  /* ---------- landmarks from Blender: planned first so the buildings make room ---------- */
  const reserved = [], lmZ = [], dyn = [], rings = [], faces = [], plumes = [];
  const lms = hasLandmarks() ? (TH.lm || []) : [];
  lms.forEach((key, i) => {
    let z = zA - (i + 1) / (lms.length + 1) * (zA - zB);
    const st = STREETS.find(q => Math.abs(q - z) < 30); if (st !== undefined) z = st - 34;
    const c = center(z), sd = i % 2 ? 1 : -1;
    let x = c;
    if (key === 'Burj') x = c + sd * (halfW + 26);
    if (key === 'Clock') x = c + sd * 13;
    if (key === 'Needle') x = c + sd * 9;
    const L = placeLandmark(key, x, z, 0, group); if (!L) return;
    for (const b of L.boxes) { boxes.push(b); avenueBoxes.push(b); }
    if (L.update) dyn.push(L.update);
    lmZ.push(z);
    if (key === 'Eiffel') { reserved.push([c - 62, c + 62, z - 62, z + 62]); rings.push({ x: c, y: 20, z, special: 1 }); }
    if (key === 'Burj') reserved.push([x - 52, x + 52, z - 52, z + 52]);
    if (key === 'Bridge') { reserved.push([c - 196, c + 196, z - 16, z + 16]); rings.push({ x: c, y: 22, z, special: 1 }); trainLine(c - 166, c + 166, 42.1, z + 4.5, 11, true); }
  });
  if (TH.lighthouse && hasLandmarks()) for (const f of [.3, 1.05]) {
    const z = ZEND * f, L = placeLandmark('Lighthouse', TH.sea * (seaEdge + 14), z, 0, group);
    if (L) for (const b of L.boxes) boxes.push(b);
  }
  const isReserved = (x0, x1, z0, z1) => reserved.some(r => x1 > r[0] - 6 && x0 < r[1] + 6 && z1 > r[2] - 6 && z0 < r[3] + 6);
  // blocks between streets, both sides of the avenue
  const edges = [Z0, ...STREETS.flatMap(z => [z + 11, z - 11]), ZEND];
  for (let b = 0; b < edges.length; b += 2) {
    const zTop = edges[b], zBot = edges[b + 1];
    for (const side of [-1, 1]) {
      let z = zTop - 2 - R() * 4;
      while (z > zBot + 14) {
        const d = Math.min(14 + R() * 28, z - zBot - 2), za = z - d, zb = z;
        let lim = side === 1 ? -Infinity : Infinity;
        for (let zz = za; zz <= zb; zz += 4) lim = side === 1 ? Math.max(lim, center(zz)) : Math.min(lim, center(zz));
        let off = halfW + 8 + R() * 3, col = 0;
        const maxOff = TH.sea === side || TH.isle ? seaEdge - 6 : 262;
        while (true) {
          const w = 14 + R() * 30, xi = lim + side * off, xo = lim + side * (off + w);
          if (Math.abs(xo) > maxOff) break;
          const near = col === 0 ? 1 : col === 1 ? .75 : .5;
          let h = TH.h[0] + (TH.h[1] - TH.h[0]) * R() ** 1.4 * near;
          if (TH.spires && col === 0 && R() < .08) h = 150 + R() * 110;
          if (isReserved(Math.min(xi, xo), Math.max(xi, xo), za, zb)) { off += w + 6; col++; continue; }
          if (TH.containers && col > 0 && TH.sea === side && R() < .5) { containerYard(Math.min(xi, xo), za, Math.max(xi, xo), zb); }
          else { building(Math.min(xi, xo), za, Math.max(xi, xo), zb, h, h > 140 && TH.spires ? 'glass' : pick(), false);
            if (col === 0 && !TH.noSigns) faces.push({ side, x: side > 0 ? Math.min(xi, xo) : Math.max(xi, xo), z0: za, z1: zb, h }); }
          off += w + 5 + R() * 8; col++;
        }
        z = za - 5 - R() * 7;
      }
    }
  }

  /* ---------- obstacles inside the avenue ---------- */
  const nOb = Math.max(TH.obstacles.length, Math.round((Z0 - ZEND) / (opts.obsGap || 115)));   // obsGap: metres between obstacles (difficulty + level)
  for (let i = 0; i < nOb; i++) {
    const type = TH.obstacles[i % TH.obstacles.length];
    let z = zA - 150 - i * (zA - zB - 230) / (nOb - 1) + (R() - .5) * 40;
    const st = STREETS.find(q => Math.abs(q - z) < 16); if (st !== undefined) z = st - 18;
    if (lmZ.some(q => Math.abs(q - z) < 70)) continue;
    const c = center(z), sd = i % 2 ? 1 : -1;
    if (type === 'swing') swing(z, c, sd);
    if (type === 'tower') { const x = c + sd * 16; building(x - 11, z - 11, x + 11, z + 11, 140 + R() * 30, TH.styles[0], true, 'ObstacleTower'); }
    if (type === 'spire') { const x = c + sd * 12; building(x - 10, z - 10, x + 10, z + 10, 200 + R() * 60, 'glass', true, 'Spire'); }
    if (type === 'bridge') { const y = Math.min(TH.ceil - 10, 30 + R() * 50), x0 = c - halfW - 8, x1 = c + halfW + 8;
      add(boxMesh(x1 - x0, 6, 8, (x0 + x1) / 2, y, z, std(0x9aa2aa, .4, .6))); add(boxMesh(x1 - x0, 3, 8.4, (x0 + x1) / 2, y + 1, z, glow(1.4, 1.6, 1.8)), false);
      solid('Skybridge', x0, y - 3, z - 4, x1, y + 3, z + 4, true);
      trainLine(x0, x1, y + 3, z, 9, false); }
    if (type === 'crane') { const xm = c + sd * (halfW + 20), y = 88 + R() * 12;
      add(boxMesh(3, y + 8, 3, xm, (y + 8) / 2, z, std(0xffb20d, .5, .3))); add(boxMesh(80, 2.5, 2.5, xm - sd * 35, y + 6, z, std(0xffb20d, .5, .3)));
      add(boxMesh(.3, 40, .3, xm - sd * 55, y - 14, z, std(0x333333)));
      solid('Crane', xm - 1.5, 0, z - 1.5, xm + 1.5, y + 8, z + 1.5, true); solid('Crane', Math.min(xm, xm - sd * 75), y + 4.7, z - 1.3, Math.max(xm, xm - sd * 75), y + 7.3, z + 1.3, true);
      solid('Crane', xm - sd * 55 - .4, y - 34, z - .4, xm - sd * 55 + .4, y + 6, z + .4, true); }
    if (type === 'gantry') { const y = 52 + R() * 18, col = R() < .5 ? 0xd9531e : 0x2f6db5, m = std(col, .5, .4);
      for (const s2 of [-1, 1]) { const x = c + s2 * (halfW - 5); add(boxMesh(5, y, 5, x, y / 2, z - 7, m)); add(boxMesh(5, y, 5, x, y / 2, z + 7, m)); solid('Gantry', x - 2.5, 0, z - 9.5, x + 2.5, y, z + 9.5, true); }
      add(boxMesh(2 * halfW + 16, 7, 18, c, y + 3.5, z, m)); add(boxMesh(10, 6, 12, c + sd * 10, y - 3, z, std(0x444448)));
      solid('Gantry', c - halfW - 8, y - 6, z - 9, c + halfW + 8, y + 7, z + 9, true); }
    if (type === 'stack') { const x = c + sd * 20; containerYard(x - 8, z - 14, x + 8, z + 14, 6, true); }
    if (type === 'arch') { const y = 32 + R() * 20, m = std(snow ? 0xf0f0f0 : 0xd9c39a, .9), x0 = c - halfW - 6, x1 = c + halfW + 6;
      for (const x of [x0, x1]) { add(boxMesh(8, y, 10, x, y / 2, z, m)); }
      add(boxMesh(x1 - x0 + 8, 9, 10, c, y + 4.5, z, m)); add(boxMesh(x1 - x0 + 12, 2, 12, c, y + 9.5, z, m));
      solid('Arch', x0 - 4, 0, z - 5, x0 + 4, y, z + 5, true); solid('Arch', x1 - 4, 0, z - 5, x1 + 4, y, z + 5, true); solid('Arch', x0 - 4, y, z - 6, x1 + 4, y + 11, z + 6, true); }
    if (type === 'minaret') { const x = c + sd * (8 + R() * 12), h = 55 + R() * 25, m = std(0xeee2c8, .8);
      add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, h, 12), m)).position.set(x, h / 2, z);
      add(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 1.6, 12), m)).position.set(x, h * .78, z);
      add(new THREE.Mesh(new THREE.ConeGeometry(3, 9, 12), std(0x2f6f6a, .5, .3))).position.set(x, h + 4.5, z);
      solid('Minaret', x - 4, 0, z - 4, x + 4, h + 9, z + 4, true); }
    if (type === 'hoop') { const x = c + sd * 6, y = 45 + R() * 30, W = 46, H = 40, t = 4, m = std(0x15151c, .3, .8), g = glow(.5, 2.6, 3.2);
      const bars = [[x, y + H / 2, W + t, t], [x, y - H / 2, W + t, t], [x - W / 2, y, t, H], [x + W / 2, y, t, H]];
      for (const [bx, by, bw, bh] of bars) { add(boxMesh(bw, bh, 4, bx, by, z, m)); add(boxMesh(bw + .2, bh + .2, 1, bx, by, z - 2.2, g), false); solid('Hoop', bx - bw / 2, by - bh / 2, z - 2.5, bx + bw / 2, by + bh / 2, z + 2.5, true); } }
    if (type === 'rockarch') { const y = 26 + R() * 18, m = std(snow ? 0xe8ecf0 : 0x6f685e, .95), x0 = c - halfW - 8, x1 = c + halfW + 8;
      for (const x of [x0, x1]) add(boxMesh(16, y + 4, 18, x, (y + 4) / 2, z, m));
      add(boxMesh(x1 - x0 + 16, 14, 18, c, y + 7, z, m)); add(boxMesh(x1 - x0 - 10, 5, 14, c, y + 15, z, m));
      solid('RockArch', x0 - 8, 0, z - 9, x0 + 8, y + 4, z + 9, true); solid('RockArch', x1 - 8, 0, z - 9, x1 + 8, y + 4, z + 9, true); solid('RockArch', x0 - 8, y, z - 9, x1 + 8, y + 17.5, z + 9, true); }
    if (type === 'cable') cableCar(z, c);
    if (type === 'mast') {   // a sailboat moored in the water: a tall thin mast you must not clip
      const x = c + sd * (halfW * (.25 + R() * .4)), h = 28 + R() * 14, hull = std(R() < .5 ? 0xf4f4f2 : 0x1d3b5c, .5, .1), sail = std(0xf2efe6, .8);
      add(boxMesh(4, 2, 13, x, .8, z, hull)); add(boxMesh(.5, h, .5, x, h / 2 + 1.5, z, std(0xd0d0d0, .3, .8)));
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 3, -.3, 0, h, -.3, 0, 3, -6.5], 3)); sg.computeVertexNormals(); disposables.push(sg);
      const sm = new THREE.Mesh(sg, sail); sm.material.side = THREE.DoubleSide; sm.position.set(x, 0, z); add(sm);
      solid('Mast', x - .6, 0, z - 6.5, x + .6, h + 1.5, z + 6.5, true); }
    if (type === 'footbridge') {   // low pedestrian bridge: go over it, or squeeze underneath
      const y = 13 + R() * 6, x0 = c - halfW - 8, x1 = c + halfW + 8, m = std(snow ? 0xe8ecf0 : 0xd8d2c4, .8), rail = std(0x2c2c30, .4, .7);
      add(boxMesh(x1 - x0, 1.6, 6, c, y, z, m));
      for (const s of [-2.8, 2.8]) add(boxMesh(x1 - x0, 1.1, .2, c, y + 1.35, z + s, rail));
      for (const xx of [x0 + 4, x1 - 4]) add(boxMesh(5, y, 6, xx, y / 2, z, m));
      solid('Footbridge', x0, y - .8, z - 3, x1, y + 1.9, z + 3, true); }
    if (type === 'fountain') {   // a giant water jet in the middle of the lake
      const x = c + sd * (R() * halfW * .3), h = 45 + R() * 25;
      const jm = new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: .55, roughness: .2, emissive: 0x335566, depthWrite: false }); disposables.push(jm);
      const jg = new THREE.CylinderGeometry(1.6, 4.5, h, 14, 1, true).translate(0, h / 2, 0); disposables.push(jg);
      const jet = new THREE.Mesh(jg, jm); jet.position.set(x, 0, z); add(jet, false);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(7, 14, 8), jm); cap.position.set(x, h, z); add(cap, false);
      dyn.push(t => { const k = 1 + Math.sin(t * 2.3 + z) * .06; jet.scale.set(k, 1 + Math.sin(t * 1.7) * .04, k); cap.scale.setScalar(1 + Math.sin(t * 3.1) * .12); });
      solid('Fountain', x - 3.5, 0, z - 3.5, x + 3.5, h + 5, z + 3.5, true); }
    if (type === 'stonebridge') {   // old stone arch bridge across the river
      const y = 22 + R() * 10, x0 = c - halfW - 10, x1 = c + halfW + 10, m = std(snow ? 0xdde2e6 : 0x8a7b66, .95);
      add(boxMesh(x1 - x0, 3.5, 9, c, y, z, m));
      for (let k = 0; k < 3; k++) { const px = x0 + 10 + k * (x1 - x0 - 20) / 2; add(boxMesh(7, y, 9, px, y / 2, z, m)); solid('StoneBridge', px - 3.5, 0, z - 4.5, px + 3.5, y, z + 4.5, true); }
      for (const s of [-4, 4]) add(boxMesh(x1 - x0, 1.4, .8, c, y + 2.4, z + s, m));
      solid('StoneBridge', x0, y - 1.8, z - 4.5, x1, y + 3.1, z + 4.5, true); }
    if (type === 'pylon') {   // power line across the valley: two lattice towers and sagging cables
      const h = 55 + R() * 20, xa = c - halfW - 14, xb = c + halfW + 14, m = std(0x8c8f94, .5, .8);
      for (const x of [xa, xb]) { add(boxMesh(2.4, h, 2.4, x, h / 2, z, m)); add(boxMesh(18, 1.2, 1.2, x, h - 4, z, m)); add(boxMesh(14, 1, 1, x, h - 11, z, m)); solid('Pylon', x - 9, 0, z - 1.5, x + 9, h, z + 1.5, true); }
      const wm = std(0x1a1a1c, .6, .5);
      for (const [dy, dz] of [[-4, -6], [-4, 6], [-11, -4.5], [-11, 4.5]]) {
        const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector3(xa + (xb - xa) * u, h + dy - 9 * Math.sin(Math.PI * u), z + dz * .35)); }
        const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .22, 5); disposables.push(tg); add(new THREE.Mesh(tg, wm), false); }
      solid('PowerLine', xa, h - 22, z - 3, xb, h - 2, z + 3, true); }
    if (type === 'chimney') {   // factory smokestack with a smoke plume drifting across the avenue
      const x = c + sd * (halfW * (.35 + R() * .35)), h = 85 + R() * 45, r = 4.5;
      const sm = std(0xb8b2aa, .85), red = std(0xb3261e, .7);
      const cg = new THREE.CylinderGeometry(r * .8, r, h, 16).translate(0, h / 2, 0); disposables.push(cg); add(new THREE.Mesh(cg, sm)).position.set(x, 0, z);
      for (const yy of [h - 6, h - 16]) { const bg = new THREE.CylinderGeometry(r * .84, r * .86, 4, 16); disposables.push(bg); add(new THREE.Mesh(bg, red)).position.set(x, yy, z); }
      solid('Chimney', x - r, 0, z - r, x + r, h, z + r, true);
      plumes.push({ x, y: h + 2, z }); }
    if (type === 'pipe') {   // pipe bridge: three fat pipes on a steel truss across the avenue
      const y = Math.min(TH.ceil - 12, 18 + R() * 30), x0 = c - halfW - 10, x1 = c + halfW + 10, pm = [std(0x9aa3ad, .35, .8), std(0xc8a03a, .5, .4), std(0x3f6f8f, .4, .6)];
      [-1.8, 0, 1.8].forEach((dz, k) => { const pg = new THREE.CylinderGeometry(1.1, 1.1, x1 - x0, 12).rotateZ(Math.PI / 2); disposables.push(pg); add(new THREE.Mesh(pg, pm[k])).position.set(c, y + 1.1, z + dz); });
      const tm = std(0x4a4a4e, .5, .7); add(boxMesh(x1 - x0, .6, 6, c, y - .3, z, tm));
      for (const xx of [x0 + 3, x1 - 3]) add(boxMesh(3, y, 6, xx, y / 2, z, tm));
      solid('PipeBridge', x0, y - .6, z - 3, x1, y + 2.4, z + 3, true); }
    if (type === 'tube') { const y = Math.min(TH.ceil - 10, 25 + R() * 55), x0 = c - halfW - 30, x1 = c + halfW + 30;
      add(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, x1 - x0, 16).rotateZ(Math.PI / 2), std(0xcfd6e0, .15, .9))).position.set(c, y, z);
      add(boxMesh(x1 - x0, .6, 6.6, c, y + 3.3, z, glow(2.8, .6, 2.2)), false);
      solid('Tube', x0, y - 3.4, z - 3.4, x1, y + 3.4, z + 3.4, true); }
  }

  /* ---------- moving obstacles ---------- */
  function cableCar(z, c) {   // cable car gliding across the valley
    const span = halfW + 30, y = Math.min(TH.ceil - 12, 38 + R() * 25), pm = std(0x9aa0a6, .4, .7);
    for (const s2 of [-1, 1]) { add(boxMesh(4, y + 10, 4, c + s2 * span, (y + 10) / 2, z, pm)); solid('Cable', c + s2 * span - 2, 0, z - 2, c + s2 * span + 2, y + 10, z + 2, true); }
    add(boxMesh(2 * span, .35, .35, c, y + 8, z, std(0x222222))); solid('Cable', c - span, y + 7.6, z - .5, c + span, y + 8.4, z + .5, true);
    const gm = add(boxMesh(5, 4, 4, 0, 0, z, std([0xd9342c, 0xf2c218, 0x2e86c1][(R() * 3) | 0], .4, .3)));
    const hang = add(boxMesh(.3, 4, .3, 0, 0, z, std(0x222222)), false), b = solid('Cable', 0, 0, 0, 0, 0, 0, true), w = .16 + R() * .1, ph = R() * 6;
    dyn.push(t => { const x = c + Math.sin(t * w + ph) * (span - 6); gm.position.set(x, y + 2, z); hang.position.set(x, y + 6, z);
      b.min.set(x - 2.6, y, z - 2.2); b.max.set(x + 2.6, y + 8.4, z + 2.2); });
  }
  function swing(z, c, sd) {   // tower crane swinging a load across the avenue
    const xm = c + sd * (halfW + 12), top = TH.ceil + 18, ym = std(0xffb20d, .5, .3);
    add(boxMesh(3, top, 3, xm, top / 2, z, ym)); add(boxMesh(2 * halfW + 30, 2.4, 2.4, c - sd * 3, top - 3, z, ym));
    solid('Crane', xm - 1.5, 0, z - 1.5, xm + 1.5, top, z + 1.5, true);
    const load = add(boxMesh(3.2, 3.2, 10, 0, 0, z, std([0xc0392b, 0x2e86c1, 0x27ae60][(R() * 3) | 0], .6, .3)));
    const cable = add(boxMesh(.25, 1, .25, 0, 0, z, std(0x222222)), false);
    const b1 = solid('Swing', 0, 0, 0, 0, 0, 0, true), b2 = solid('Swing', 0, 0, 0, 0, 0, 0, true);
    const ly = 24 + R() * Math.max(8, TH.ceil - 45), A = halfW * .72, w = .55 + R() * .35, ph = R() * 6;
    dyn.push(t => { const x = c + A * Math.sin(t * w + ph), y = ly + Math.cos(t * w * 2 + ph) * 1.5;
      load.position.set(x, y, z); load.rotation.z = Math.cos(t * w + ph) * .15;
      cable.position.set(x, (y + top - 3) / 2, z); cable.scale.y = top - 3 - y;
      b1.min.set(x - 2.2, y - 2, z - 5.2); b1.max.set(x + 2.2, y + 2, z + 5.2);
      b2.min.set(x - .4, y, z - .4); b2.max.set(x + .4, top - 3, z + .4); });
  }
  if (hasLandmarks()) for (let i = 0; i < (TH.balloons || 0); i++) {   // hot-air balloons drifting over the avenue
    const z = zA - 100 - R() * (zA - zB - 200), L = placeLandmark('Balloon', 0, z, 0, group); if (!L) break;
    const b = solid('LM_Balloon', 0, 0, 0, 0, 0, 0, true), y0 = 18 + R() * Math.max(6, TH.ceil - 50), A = halfW * (.5 + R() * .5), w = .12 + R() * .1, ph = R() * 6;
    const hue = R(); L.obj.children.forEach(m => { if (m.material && /Bal/.test(m.material.name)) { m.material = m.material.clone(); m.material.color.offsetHSL(hue, 0, 0); disposables.push(m.material); } });
    dyn.push(t => { const x = center(z) + A * Math.sin(t * w + ph), y = y0 + Math.sin(t * .4 + ph) * 4;
      L.obj.position.set(x, y, z); b.min.set(x - 9, y - 1, z - 9); b.max.set(x + 9, y + 27, z + 9); });
  }
  dyn.forEach(f => f(0));

  /* ---------- gold rings along the route ---------- */
  {
    const clear = (x, y, z) => !boxes.some(b => x > b.min.x - 8 && x < b.max.x + 8 && y > b.min.y - 8 && y < b.max.y + 8 && z > b.min.z - 8 && z < b.max.z + 8);
    let off = 0, y = 35;
    for (let z = zA - 60; z > ZEND + 30; z -= 85) {
      if (lmZ.some(q => Math.abs(q - z) < 30)) continue;
      off = Math.max(-.55, Math.min(.55, off + (R() - .5) * .6)); y = Math.max(16, Math.min(TH.ceil - 12, y + (R() - .5) * 30));
      const c = center(z);
      const tries = [[off, y], [off, 18], [off, TH.ceil - 14], [0, y], [-off, 22], [off * .3, 40]];
      for (const [o, yy] of tries) { const x = c + o * halfW; if (clear(x, yy, z)) { rings.push({ x, y: yy, z }); break; } }
    }
    rings.forEach(r => { r.yaw = Math.atan(slope(r.z)); });
  }

  /* ---------- smoke plumes, volcano, boats and fireworks ---------- */
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); disposables.push(t); return t; })();
  if (plumes.length) {   // grey smoke drifting with the wind – it hides what is behind it
    const sm = new THREE.SpriteMaterial({ map: puffTex, color: 0x8d8a86, transparent: true, opacity: .55, depthWrite: false }); disposables.push(sm);
    for (const p of plumes) { const pf = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(sm); group.add(s); pf.push(s); }
      dyn.push(t => pf.forEach((s, i) => { const k = ((t * .12 + i / pf.length) % 1); s.position.set(p.x - k * 70, p.y + k * 26, p.z + Math.sin(k * 5 + i) * 4); s.scale.setScalar(8 + k * 34); })); }
  }
  if (TH.volcano) {   // a smoking volcano on the horizon
    const vz = ZEND * .55, vx = -TH.sea * 900, vm = std(0x3a2f2a, .95), lava = glow(3, .9, .2);
    const vg = new THREE.ConeGeometry(420, 360, 28, 1, true).translate(0, 170, 0); disposables.push(vg); add(new THREE.Mesh(vg, vm), false).position.set(vx, 0, vz);
    const cg = new THREE.CylinderGeometry(70, 80, 8, 20); disposables.push(cg); add(new THREE.Mesh(cg, lava), false).position.set(vx, 344, vz);
    const sm = new THREE.SpriteMaterial({ map: puffTex, color: 0x5a5350, transparent: true, opacity: .6, depthWrite: false }); disposables.push(sm);
    const pf = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(sm); group.add(s); pf.push(s); }
    dyn.push(t => pf.forEach((s, i) => { const k = ((t * .03 + i / pf.length) % 1); s.position.set(vx + k * 160, 360 + k * 300, vz + Math.sin(i) * 40); s.scale.setScalar(80 + k * 260); }));
  }
  if (TH.boats) {   // small boats cruising up and down the water (scenery – no collision)
    const bm = [std(0xf6f6f4, .4, .1), std(0xd23b2f, .5, .1)], boats = [];
    for (let i = 0; i < Math.round((Z0 - ZEND) / 160); i++) { const b = new THREE.Group(); b.add(boxMesh(3.4, 1.4, 9, 0, .6, 0, bm[i % 2])); b.add(boxMesh(2.6, 1.6, 3, 0, 2, 1.2, bm[0])); group.add(b);
      boats.push({ b, z: Z0 - R() * (Z0 - ZEND), off: (R() - .5) * halfW * 1.3, v: (R() < .5 ? -1 : 1) * (5 + R() * 5) }); }
    const wake = new THREE.SpriteMaterial({ map: puffTex, color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }); disposables.push(wake);
    dyn.push(t => { for (const o of boats) { const z = Z0 - (((Z0 - o.z) + t * o.v) % (Z0 - ZEND) + (Z0 - ZEND)) % (Z0 - ZEND);
      o.b.position.set(center(z) + o.off, .1 + Math.sin(t * 2 + o.off) * .15, z); o.b.rotation.y = o.v > 0 ? Math.PI : 0; } });
  }
  if (opts.fireworks) {   // night show over the water: bursts of coloured sparks
    const N = 6, P = 70, pos = new Float32Array(N * P * 3), col = new Float32Array(N * P * 3), vel = [];
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); disposables.push(pg);
    const pm = new THREE.PointsMaterial({ size: 3.2, map: puffTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); disposables.push(pm);
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; group.add(pts);
    const bursts = []; for (let b = 0; b < N; b++) { bursts.push({ t0: -99, c: new THREE.Vector3() }); for (let i = 0; i < P; i++) { const a = R() * 6.28, e = Math.acos(2 * R() - 1); vel.push(new THREE.Vector3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)).multiplyScalar(22 + R() * 8)); } }
    const PAL = [[3, .6, .4], [.5, 2.5, .8], [.6, 1, 3], [3, 2.4, .5], [2.6, .6, 2.6], [3, 3, 3]];
    let next = 0;
    dyn.push(t => { if (!t) return;
      if (t > next) { next = t + .7 + Math.random() * .9; const b = bursts[(Math.random() * N) | 0], zc = (opts.camZ ?? Z0) - 160 - Math.random() * 260;
        b.t0 = t; b.c.set(center(zc) + (Math.random() - .5) * halfW * 2.4, 95 + Math.random() * 60, zc); b.col = PAL[(Math.random() * PAL.length) | 0]; }
      bursts.forEach((b, bi) => { const age = t - b.t0, fade = Math.max(0, 1 - age / 2.2);
        for (let i = 0; i < P; i++) { const k = (bi * P + i) * 3, v = vel[bi * P + i], s = Math.min(age, 2.2) * (1 - Math.min(age, 2.2) * .18);
          pos[k] = b.c.x + v.x * s; pos[k + 1] = b.c.y + v.y * s - age * age * 3; pos[k + 2] = b.c.z + v.z * s;
          const cc = b.col || PAL[0]; col[k] = cc[0] * fade; col[k + 1] = cc[1] * fade; col[k + 2] = cc[2] * fade; } });
      pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; });
  }

  /* ---------- merge building geometry: one draw call per facade style ---------- */
  const mk = (G, mat) => { if (!G.p.length) return; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2));
    g.computeBoundingSphere(); disposables.push(g); add(new THREE.Mesh(g, mat)); };
  for (const s in geo) mk(geo[s], mats[s]);
  mk(roof, std(snow ? 0xf2f4f6 : 0x3a3a40, .95));

  /* ---------- roofs: parapets, units, domes, crowns ---------- */
  const parapets = [], units = [], domes = [], crowns = [];
  const kit = hasRoofKit() ? { AC: [], Tank: [], Mast: [], Stair: [], Dish: [], Solar: [], Vent: [], Helipad: [] } : null;   // detailed rooftop pieces from Blender; plain boxes until they are loaded
  if (!TH.noRoofs) for (const list of tiersAll) list.forEach((t, i) => {
    const w = t.x1 - t.x0, d = t.z1 - t.z0, cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, up = list[i + 1];
    parapets.push([cx, t.y1 + .5, cz, w + .7, 1, d + .7]);
    if (TH.domes && !up && R() < .3) { const r = Math.min(w, d) * .32; domes.push([cx, t.y1 + 1, cz, r, R()]); solid('Dome', cx - r * .72, t.y1, cz - r * .72, cx + r * .72, t.y1 + 1 + r * .78, cz + r * .72, false); }
    else if (kit && !up && t.y1 > 95 && w > 17 && d > 17 && R() < .4) kit.Helipad.push([cx, t.y1 + .05, cz, 0]);
    else { const n = Math.min(6, Math.max(1, (w * d / 200) | 0)), taken = [];
      if (kit && !up && t.y1 > 45 && R() < .55) { kit.Mast.push([cx + (R() - .5) * (w - 8), t.y1, cz + (R() - .5) * (d - 8), (R() * 4) | 0]); }
      for (let j = 0; j < n; j++) { const x = t.x0 + 3 + R() * (w - 6), z = t.z0 + 3 + R() * (d - 6);
        if (up && x > up.x0 - 2 && x < up.x1 + 2 && z > up.z0 - 2 && z < up.z1 + 2) continue;
        if (!kit) { units.push([x, t.y1 + 1, z, 2 + R() * 2.5, 1.2 + R() * 1.4, 2 + R() * 3]); continue; }
        if (taken.some(q => Math.abs(q[0] - x) < 5 && Math.abs(q[1] - z) < 5)) continue; taken.push([x, z]);
        const r = R(), big = w > 13 && d > 13, key = r < .34 ? 'AC' : r < .5 ? 'Vent' : r < .64 ? 'Stair' : r < .76 ? 'Tank' : r < .88 ? (big ? 'Solar' : 'AC') : 'Dish';
        kit[key].push([x, t.y1, z, (R() * 4) | 0]); } }
    if (!up && t.y1 > 110 && (TH.crowns || R() < .5)) crowns.push([cx, t.y1 - 2.2, cz, w + .9, 1.4, d + .9, TH.crowns ? (R() < .5 ? [.4, 2.4, 3.2] : [3, .5, 2.2]) : [3, 2, 1.1]]);
  });
  instanced(new THREE.BoxGeometry(1, 1, 1), std(snow ? 0xf4f6f8 : TH.parapet, .6, .2), parapets, (a, d) => { d.position.set(a[0], a[1], a[2]); d.scale.set(a[3], a[4], a[5]); });
  instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), std(snow ? 0xe6eaee : 0x9da3a8, .5, .6), units, (a, d) => { d.position.set(a[0], a[1], a[2]); d.scale.set(a[3], a[4], a[5]); });
  if (kit && fk) Object.assign(kit, fk);
  if (kit) for (const key in kit) { const list = kit[key]; if (!list.length || !RK[key]) continue;
    for (const part of RK[key]) {   // the kit's geometry and materials are shared by every level, so they are not disposed with the level
      const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
      list.forEach((a, i) => { dmy.position.set(a[0], a[1], a[2]); dmy.rotation.set(0, a[3] * Math.PI / 2, 0); dmy.scale.set(a[4] || 1, a[5] || 1, 1); dmy.updateMatrix(); im.setMatrixAt(i, dmy.matrix); });
      im.castShadow = key !== 'Helipad' && key !== 'Balcony' && key !== 'Fin'; im.receiveShadow = true; group.add(im); } }
  if (domes.length) {
    const dm = instanced(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .7 }), domes, (a, d) => { d.position.set(a[0], a[1], a[2]); d.scale.setScalar(a[3]); });
    domes.forEach((a, i) => dm.setColorAt(i, new THREE.Color(a[4] < .3 ? 0xd9a62a : a[4] < .6 ? 0x2b6fa8 : 0xf1ece2)));
  }
  if (crowns.length) { const cm = instanced(new THREE.BoxGeometry(1, 1, 1), glow(1, 1, 1), crowns, (a, d) => { d.position.set(a[0], a[1], a[2]); d.scale.set(a[3], a[4], a[5]); }, false); crowns.forEach((a, i) => cm.setColorAt(i, new THREE.Color(...a[6]))); }

  /* ---------- containers ---------- */
  function containerYard(x0, z0, x1, z1, maxH = 4, inAvenue = false) {
    const list = [], cols = [0xc0392b, 0x2e86c1, 0x27ae60, 0xf39c12, 0x8e44ad, 0x7f8c8d, 0xd35400];
    let top = 0;
    for (let x = x0 + 2; x < x1 - 3; x += 3.2) for (let z = z0 + 2; z < z1 - 12; z += 13) {
      const n = 1 + ((R() * maxH) | 0); top = Math.max(top, n * 2.7);
      for (let j = 0; j < n; j++) list.push([x + 1.3, j * 2.7 + 1.35, z + 6, cols[(R() * cols.length) | 0]]);
    }
    if (!list.length) return;
    const im = instanced(new THREE.BoxGeometry(2.5, 2.6, 12), std(0xffffff, .6, .3), list, (a, d) => { d.position.set(a[0], a[1], a[2]); });
    list.forEach((a, i) => im.setColorAt(i, new THREE.Color(snow && a[1] > top - 2 ? 0xf2f4f6 : a[3])));
    solid('Containers', x0, 0, z0, x1, top, z1, inAvenue);
  }
  // ships along the port quay
  if (TH.containers) for (let i = 0, n = Math.round((Z0 - ZEND) / 230); i < n; i++) {
    const z = Z0 - 130 - i * 230 - R() * 60, x = TH.sea * (seaEdge + 60 + R() * 40), L = 120 + R() * 60, hm = std(R() < .5 ? 0x1f3a5a : 0x7a1f1f, .5, .4);
    add(boxMesh(22, 14, L, x, 4, z, hm)); add(boxMesh(18, 16, 20, x, 18, z + L / 2 - 14, std(0xf2f2f2, .5)));
    containerYard(x - 9, z - L / 2 + 6, x + 9, z + L / 2 - 30, 3);
  }

  /* ---------- palms, dunes, ferris wheel ---------- */
  if (TH.palms) {
    const palms = []; for (let z = Z0; z > ZEND; z -= 18) for (const s of [-1, 1]) if (!STREETS.some(q => Math.abs(q - z) < 14)) palms.push([center(z) + s * (halfW + 4), z, 7 + R() * 5, R() * 6]);
    if (TH.sea) for (let z = Z0; z > ZEND - 200; z -= 22) for (const sd of TH.isle ? [-1, 1] : [TH.sea]) palms.push([sd * (seaEdge + 4 + R() * 8), z, 8 + R() * 6, R() * 6]);
    if (!plantTrees(group, 'Palm', palms.map(a => [a[0], a[1], a[2] + 1.5, a[3], (a[3] / 6) % 1]), { snow, disposables })) {
    instanced(new THREE.CylinderGeometry(.25, .4, 1, 6).translate(0, .5, 0), std(0x6b4f33, .9), palms, (a, d) => { d.position.set(a[0], 0, a[1]); d.scale.set(1, a[2], 1); d.rotation.set(0, 0, (a[3] - 3) * .03); });
    const leaf = new THREE.ConeGeometry(3.6, 2.4, 7, 1, true).rotateX(Math.PI);
    instanced(leaf, std(snow ? 0xdfe8e0 : 0x2f6b2a, .8), palms, (a, d) => { d.position.set(a[0] + (a[3] - 3) * .03 * a[2] * -1, a[2] + .3, a[1]); d.rotation.set(0, a[3], 0); d.scale.set(1, 1, 1); });
    }
  }
  if (TH.dunes) { const du = []; for (let i = 0; i < 140; i++) { const s = R() < .5 ? -1 : 1; du.push([s * (280 + R() * 700), top - R() * span, 40 + R() * 90, 8 + R() * 22]); }
    instanced(new THREE.SphereGeometry(1, 14, 8), std(snow ? 0xeef0f2 : 0xd8b888, .95), du, (a, d) => { d.position.set(a[0], -a[3] * .3, a[1]); d.scale.set(a[2], a[3], a[2] * 1.4); }, false); }
  if (TH.sea && !TH.containers) { // ferris wheel on the beach
    const wz = Math.round(ZEND * .6), wx = TH.sea * (seaEdge - 2), wg = new THREE.Group(); wg.position.set(wx, 42, wz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(36, .8, 8, 48), std(0xf2f2f2, .4, .5)); ring.rotation.y = Math.PI / 2; wg.add(ring);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(.4, 72, .4), std(0xdddddd)); sp.rotation.x = a; sp.rotation.y = Math.PI / 2; wg.add(sp);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), glow(i % 2 ? 2.6 : .5, i % 2 ? .6 : 2.2, i % 2 ? 1.2 : 2.6)); cab.position.set(0, Math.sin(a) * 36, Math.cos(a) * 36); wg.add(cab); }
    add(wg); add(boxMesh(2, 44, 2, wx, 21, wz - 18, std(0xcccccc))); add(boxMesh(2, 44, 2, wx, 21, wz + 18, std(0xcccccc)));
    solid('Wheel', wx - 4, 4, wz - 38, wx + 4, 80, wz + 38, false);
    opts.spin = wg;
  }

  /* ---------- runway + airport (or an aircraft carrier at sea) ---------- */
  let rabbit = null, papi = null, rabbitZ = [], papiZ = 0, rwy = { x: 22, z0: R0, z1: R1, thr: RTHR, y: 0 };
  const PW = new THREE.Color(4, 4, 3.6), PR = new THREE.Color(4, .3, .2);
  if (opts.carrier) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3200, ZEND - 40 - (bot - 1200)).rotateX(-Math.PI / 2), seaMat()); sea.position.set(0, .05, (ZEND - 40 + bot - 1200) / 2); add(sea, false);
    const SR = opts.seaRun || 0, CR = R0 - SR;   // seaRun: open water between the coast and the carrier
    const L = hasLandmarks() ? placeLandmark('Carrier', 3, CR - 150, 0, group) : null;
    if (L) for (const b of L.boxes) if (b.part !== 'COL_Deck') boxes.push(b);
    rwy = { x: 24, z0: CR, z1: CR - 298, thr: CR - 8, y: 22.5, carrier: true };
    if (SR > 200) {   // ships and a drilling rig on the way – fly over them or through the gap beside them
      const hullM = std(0x2b3440, .7, .2), deckM = std(0x8a2f24, .8), boxC = [0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910, 0x7d3c98].map(c => std(c, .7)), whiteM = std(0xe8e8e8, .6), rigM = std(0xc9a227, .55, .5), lampM = glow(3, .5, .3);
      const n = Math.max(2, Math.round(SR / 260));
      for (let i = 0; i < n; i++) {
        const z = ZEND - 120 - (i + .5) * (SR - 120) / n, sd = i % 2 ? 1 : -1;
        if (i === n - 1 && n > 2) {   // drilling rig: four legs, a deck and a derrick – the gap is under the deck
          const x0 = sd * 14;
          for (const dx of [-16, 16]) for (const dz of [-14, 14]) { add(boxMesh(3, 30, 3, x0 + dx, 15, z + dz, rigM)); solid('Rig', x0 + dx - 1.5, 0, z + dz - 1.5, x0 + dx + 1.5, 30, z + dz + 1.5, true); }
          add(boxMesh(40, 5, 36, x0, 32.5, z, hullM)); solid('Rig', x0 - 20, 30, z - 18, x0 + 20, 35, z + 18, true);
          add(boxMesh(6, 34, 6, x0 + sd * 10, 52, z, rigM)); solid('Rig', x0 + sd * 10 - 3, 35, z - 3, x0 + sd * 10 + 3, 69, z + 3, true);
          add(boxMesh(1, 1, 1, x0 + sd * 10, 69.5, z, lampM), false);
          rings.push({ x: x0, y: 20, z, yaw: 0 });
          continue;
        }
        // cargo ship lying across the route; its open side alternates
        const L2 = 120, xc = sd * 30, x0 = xc - L2 / 2, x1 = xc + L2 / 2;
        add(boxMesh(L2, 9, 18, xc, 4.5, z, hullM)); add(boxMesh(L2 - 4, 1, 17, xc, 9.4, z, deckM));
        solid('Ship', x0, 0, z - 9, x1, 10, z + 9, true);
        for (let j = 0; j < 7; j++) { const h = 1 + ((R() * 3) | 0); add(boxMesh(12, h * 2.6, 15, x0 + 14 + j * 13.5, 10 + h * 1.3, z, boxC[(R() * 5) | 0])); }
        solid('Ship', x0 + 7, 10, z - 7.5, x0 + 104, 18, z + 7.5, true);
        const bx = xc - sd * (L2 / 2 - 8);   // bridge house + mast at the far end
        add(boxMesh(10, 14, 16, bx, 17, z, whiteM)); add(boxMesh(1, 18, 1, bx, 33, z, whiteM)); add(boxMesh(1.2, 1.2, 1.2, bx, 42.6, z, lampM), false);
        solid('Ship', bx - 5, 10, z - 8, bx + 5, 24, z + 8, true); solid('Ship', bx - 1, 24, z - 1, bx + 1, 42, z + 1, true);
        rings.push({ x: -sd * 38, y: 18, z, yaw: 0 });
      }
    }
  } else if (opts.ditch) {
    // open bay after the coast: a rescue lane marked by two rows of buoys, with boats waiting beside it
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3200, ZEND - 40 - (bot - 1200)).rotateX(-Math.PI / 2), seaMat()); sea.position.set(0, .05, (ZEND - 40 + bot - 1200) / 2); add(sea, false);
    const LX = 46, Z1 = R0 - 900, buoys = [], lamps = [];
    for (let z = R0 + 120; z >= Z1; z -= 45) for (const x of [-LX, LX]) { buoys.push([x, .9, z]); lamps.push([x, 2.6, z]); }
    instanced(new THREE.CylinderGeometry(1.1, 1.5, 2.2, 10), std(0xff6a1a, .5), buoys, (a, d) => d.position.set(...a), false);
    { const fm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .32, depthWrite: false }); disposables.push(fm);   // foam around every buoy
      instanced(new THREE.RingGeometry(1.5, 3.4, 20).rotateX(-Math.PI / 2), fm, buoys, (a, d) => d.position.set(a[0], .14, a[2]), false); }
    instanced(new THREE.SphereGeometry(.55, 8, 6), glow(4, 1.6, .3), lamps, (a, d) => d.position.set(...a), false);
    for (const x of [-LX, LX]) for (const z of [RTHR, Z1]) { add(boxMesh(1, 9, 1, x, 4.5, z, std(0xffffff, .6)), false); add(boxMesh(2.2, 2.2, 2.2, x, 9.6, z, glow(.4, 4, .6)), false); }   // green gates: start and end of the lane
    const hullW = std(0xf2f2f2, .5), cabO = std(0xff5a1f, .5), hullD = std(0x26313d, .7);
    for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, z = R0 - 120 - i * 130, x = sd * (LX + 26 + R() * 30);
      add(boxMesh(7, 2.4, 18, x, 1.2, z, hullW)); add(boxMesh(5, 2.6, 7, x, 3.7, z + 2, cabO)); add(boxMesh(.8, .8, .8, x, 5.6, z + 2, glow(.4, 1, 5)), false);
      solid('Ship', x - 3.5, 0, z - 9, x + 3.5, 5, z + 9, true); }
    { const x = -(LX + 110), z = R0 - 420; add(boxMesh(22, 10, 110, x, 5, z, hullD)); add(boxMesh(16, 14, 22, x, 17, z + 34, hullW)); solid('Ship', x - 11, 0, z - 55, x + 11, 24, z + 55, true); }
    rwy = { x: LX - 2, z0: R0 + 100, z1: Z1, thr: RTHR, y: 0, water: true };
  } else if (opts.highway) {
    // a closed stretch of motorway: narrow, short, lamp posts on both sides, a bridge just before it and a police block at the end
    const road = std(snow ? 0x8f959b : 0x25262a, .88), white = std(0xf2f2f2, .6), yellow = std(0xf2c230, .6), conc = std(0x9a9a96, .85), steel = std(0x70757c, .5, .6);
    const HW = 15, Z1 = R0 - 540, ZE = R0 - 760;
    add(boxMesh(260, .1, 900, 0, -.01, RC - 50, std(snow ? 0xeef1f4 : 0x46582f, .95)), false);
    add(boxMesh(HW * 2 + 8, .1, R0 + 40 - ZE, 0, .05, (R0 + 40 + ZE) / 2, road), false);
    // the lines are reflective and every lamp throws a pool of light, so the road reads clearly at night
    const lineG = glow(1.5, 1.5, 1.4), pool = glow(.5, .4, .22);
    for (const x of [-HW, HW]) add(boxMesh(.6, .02, R0 + 40 - ZE, x, .12, (R0 + 40 + ZE) / 2, lineG), false);
    for (const x of [-5, 5]) for (let z = R0 + 30; z > ZE; z -= 24) add(boxMesh(.4, .02, 10, x, .12, z, lineG), false);
    { const pools = []; for (let z = R0 + 20; z >= ZE; z -= 60) for (const sd of [-1, 1]) pools.push([sd * (HW - 5), .09, z]);
      instanced(new THREE.CylinderGeometry(11, 11, .02, 20), pool, pools, (a, d) => d.position.set(...a), false); }
    for (const x of [-HW - 3.6, HW + 3.6]) add(boxMesh(.5, 1, R0 + 40 - ZE, x, .5, (R0 + 40 + ZE) / 2, conc), false);   // crash barriers
    for (const x of [-9, -3, 3, 9]) add(boxMesh(2.2, .02, 22, x, .13, RTHR, glow(2.2, 1.7, .3)), false);                                  // touchdown marks
    const posts = [], heads = [];
    for (let z = R0 + 20; z >= ZE; z -= 60) for (const sd of [-1, 1]) { posts.push([sd * (HW + 6), 6, z]); heads.push([sd * (HW + 4.4), 12, z]);
      solid('Pylon', sd * (HW + 6) - .6, 0, z - .6, sd * (HW + 6) + .6, 12.5, z + .6, true); }
    instanced(new THREE.BoxGeometry(.5, 12, .5), steel, posts, (a, d) => d.position.set(...a), false);
    instanced(new THREE.BoxGeometry(3.4, .4, 1), glow(3.2, 2.6, 1.6), heads, (a, d) => d.position.set(...a), false);
    { const z = R0 + 70;   // road bridge across the approach – come in over it, then drop to the road
      add(boxMesh(150, 2.2, 12, 0, 9.5, z, conc)); for (const x of [-28, 28]) add(boxMesh(3, 9, 8, x, 4.5, z, conc));
      solid('Footbridge', -75, 8.4, z - 6, 75, 11.6, z + 6, true); rings.push({ x: 0, y: 24, z, yaw: 0 }); }
    { const z = Z1 - 60;   // overhead sign gantry + police block at the end of the cleared stretch
      for (const x of [-HW - 5, HW + 5]) { add(boxMesh(.9, 9, .9, x, 4.5, z, steel)); solid('Pylon', x - .6, 0, z - .6, x + .6, 9, z + .6, true); }
      add(boxMesh(HW * 2 + 10, 3.2, .6, 0, 9.2, z, std(0x1f6b3a, .6)));
      const carC = [0xf2f2f2, 0x1b2a4a];
      for (let i = 0; i < 5; i++) { const x = -12 + i * 6, zz = Z1 - 6 - (i % 2) * 5; add(boxMesh(2.2, 1.4, 4.8, x, .8, zz, std(carC[i % 2], .5)));
        add(boxMesh(.8, .35, .5, x - .5, 1.7, zz, glow(.3, .6, 5)), false); add(boxMesh(.8, .35, .5, x + .5, 1.7, zz, glow(5, .3, .3)), false); }
      // traffic held back behind the block
      const cc = [0xc0392b, 0x2e86c1, 0xd8d8d8, 0x444a52, 0xd68910, 0x27ae60].map(c => std(c, .55));
      for (let i = 0; i < 46; i++) { const lane = [-11, -5.5, 5.5, 11][i % 4], zz = Z1 - 30 - Math.floor(i / 4) * 9 - R() * 2; add(boxMesh(2.1, 1.5, 4.6, lane, .8, zz, cc[(R() * 6) | 0]), false); } }
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 7, zz = R0 + 36; add(boxMesh(2.2, 1.4, 4.8, x, .8, zz, std(0xf2f2f2, .5)), false); add(boxMesh(.8, .35, .5, x, 1.7, zz, glow(.3, .6, 5)), false); }
    rwy = { x: HW - 1, z0: R0, z1: Z1, thr: RTHR, y: 0, highway: true };
  } else {
  const rwyM = std(snow ? 0x9aa0a6 : 0x2a2a2e, .85);
  add(boxMesh(260, .1, 800, 0, -.01, RC, std(snow ? 0xeef1f4 : 0x4f6a35, .95)), false);
  add(boxMesh(45, .1, 600, 0, .05, RC, rwyM), false);
  const white = std(snow ? 0xffffff : 0xf2f2f2, .6);
  for (let z = R0 - 60; z > R1 + 50; z -= 40) add(boxMesh(1, .02, 20, 0, .12, z, white), false);
  for (const x of [-21, 21]) add(boxMesh(.8, .02, 600, x, .12, RC, white), false);
  for (const x of [-18, -13.5, -9, -4.5, 4.5, 9, 13.5, 18]) add(boxMesh(2.4, .02, 25, x, .12, RTHR, white), false);
  const lightsW = [], lightsR = [];
  for (let z = R0; z >= R1; z -= 30) for (const x of [-24, 24]) lightsW.push([x, .6, z]);
  for (let z = ZEND + 9; z >= R0 + 18; z -= 18) for (const x of [-6, 0, 6]) lightsR.push([x, 1, z]);
  instanced(new THREE.SphereGeometry(.6, 8, 6), glow(3, 2.9, 2.5), lightsW, (a, d) => d.position.set(...a), false);
  instanced(new THREE.SphereGeometry(.7, 8, 6), glow(3.2, .4, .2), lightsR, (a, d) => d.position.set(...a), false);
  // "rabbit" strobes racing toward the runway along the approach line
  for (let z = ZEND + 20; z >= R0 + 10; z -= 14) rabbitZ.push(z);
  rabbit = instanced(new THREE.SphereGeometry(.9, 8, 6), glow(5, 5, 5), rabbitZ, (z, d) => d.position.set(0, 1.6, z), false);
  // PAPI: four lights beside the touchdown zone, white above the glide path, red below
  papiZ = RTHR - 110; papi = instanced(new THREE.BoxGeometry(1.4, .9, .6), glow(1, 1, 1), [0, 1, 2, 3], (i, d) => d.position.set(-30 - i * 3, .7, papiZ), false);
  // runway number and touchdown bars
  { const nc = document.createElement('canvas'); nc.width = 256; nc.height = 512; const x = nc.getContext('2d');
    x.fillStyle = '#fff'; x.font = '900 230px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('27', 128, 256);
    const nt = new THREE.CanvasTexture(nc); nt.anisotropy = 4; disposables.push(nt);
    const nm = new THREE.MeshStandardMaterial({ map: nt, transparent: true, roughness: .7, color: snow ? 0xdddddd : 0xffffff }); disposables.push(nm);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(9, 18).rotateX(-Math.PI / 2), nm); num.position.set(0, .13, RTHR - 30); add(num, false);
    for (const dz of [70, 140, 210]) for (const x2 of [-12, -8, 8, 12]) add(boxMesh(2.2, .02, 18, x2, .12, RTHR - dz, white), false); }
  add(boxMesh(6, 30, 6, 70, 15, R0 - 200, std(0xd8d8d8, .6))); add(boxMesh(12, 6, 12, 70, 33, R0 - 200, glow(.6, 1.2, 1.5)));
  solid('ControlTower', 67, 0, R0 - 203, 73, 30, R0 - 197, false); solid('ControlTower', 64, 30, R0 - 206, 76, 36, R0 - 194, false);
  }

  /* ---------- far skyline ---------- */
  const far = []; for (let i = 0, n = Math.round(span / 9); i < n; i++) { const s = R() < .5 ? -1 : 1; if (TH.sea === s || TH.isle) continue; const x = s * (290 + R() * 650), z = top - 50 - R() * span;
    far.push([x, z, 18 + R() * 30, TH.sky[0] + R() ** 2 * (TH.sky[1] - TH.sky[0]), 18 + R() * 30]); }
  if (TH.mountains) {
    const peaks = []; for (let i = 0; i < 70; i++) { const s2 = R() < .5 ? -1 : 1; const r = 140 + R() * 220; peaks.push([s2 * (r + 280 + R() * 560), top - R() * span, r, 220 + R() * 420]); }   // the whole base stays outside the flight corridor
    instanced(new THREE.ConeGeometry(1, 1, 7).translate(0, .5, 0), std(0x5a5650, .95), peaks, (a, d) => { d.position.set(a[0], -5, a[1]); d.scale.set(a[2], a[3], a[2] * .9); d.rotation.set(0, a[0], 0); }, false);
    instanced(new THREE.ConeGeometry(1, 1, 7).translate(0, .5, 0), std(0xf4f6f8, .7), peaks, (a, d) => { d.position.set(a[0], -5 + a[3] * .62, a[1]); d.scale.set(a[2] * .385, a[3] * .385, a[2] * .9 * .385); d.rotation.set(0, a[0], 0); }, false);
  } else
  instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), std(0x3a3142, .85, .1), far, (a, d) => { d.position.set(a[0], 0, a[1]); d.scale.set(a[2], a[3], a[4]); }, false);
  if (TH.pines) {
    const pines = []; for (let i = 0; i < 1100; i++) { const z = Z0 - R() * (Z0 - ZEND), s2 = R() < .5 ? -1 : 1, x = center(z) + s2 * (halfW + 9 + R() * 240), h = 9 + R() * 9;
      if (boxes.some(b => x > b.min.x - 3 && x < b.max.x + 3 && z > b.min.z - 3 && z < b.max.z + 3)) continue; pines.push([x, z, h]); }
    if (!plantTrees(group, 'Pine', pines.map(a => [a[0], a[1], a[2] * 1.15, a[0] * 7.1 % 6.28, (a[2] * 3.7) % 1]), { snow, disposables }))
      instanced(new THREE.ConeGeometry(1, 1, 7).translate(0, .5, 0), std(snow ? 0xdfe8e4 : 0x1f3d26, .9), pines, (a, d) => { d.position.set(a[0], 1.2, a[1]); d.scale.set(a[2] * .3, a[2], a[2] * .3); }, true);
  }

  /* ---------- street lamps + traffic following the bend ---------- */
  const lamps = []; for (let z = Z0 - 15; z > ZEND; z -= 36) { if (STREETS.some(q => Math.abs(z - q) < 14)) continue; lamps.push([center(z) - halfW - 1, z, 1], [center(z) + halfW + 1, z, -1]); }
  instanced(new THREE.CylinderGeometry(.18, .25, 9, 6).translate(0, 4.5, 0), std(0x2b2b30, .4, .7), lamps, (a, d) => d.position.set(a[0], 0, a[1]), false);
  instanced(new THREE.BoxGeometry(4.4, .35, .9), glow(3.2, 2.3, 1.3), lamps, (a, d) => d.position.set(a[0] + a[2] * 2.2, 8.9, a[1]), false);
  const deco = decorate({ group, R, faces, center, halfW, Z0, ZEND, streets: STREETS, trees: !TH.palms && !TH.containers, snow, shafts: opts.shafts });
  disposables.push(deco);
  const cars = [], lanes = TH.water ? [] : [-.82, -.6, -.36, .36, .6, .82].map(f => f * halfW);
  for (const l of lanes) { const n = Math.round((Z0 - ZEND) / 70), v = 12 + R() * 9, gap = (Z0 - ZEND) / n;
    for (let i = 0; i < n; i++) cars.push({ ax: 'z', l, z: Z0 - (i + R() * .5) * gap, dir: l < 0 ? 1 : -1, v: v * (.95 + R() * .1) }); }
  if (!TH.water) for (const zs of STREETS) for (const lo of [-5, 5]) { const v = 11 + R() * 8; for (let i = 0; i < 7; i++) cars.push({ ax: 'x', l: zs + lo, z: -260 + (i + R() * .5) * 75, dir: lo < 0 ? 1 : -1, v }); }
  const pal = [0xf2f2f2, 0x1d1d22, 0x8a8f96, 0xb3262b, 0x24477a, 0xd9b21d, 0x3e5e46, 0xe8e2d6];
  const fleet = hasVehicles() ? makeFleet(cars.length, R, i => snow && i % 3 === 0 ? 0xf4f4f4 : pal[i % pal.length]) : null;
  if (fleet) { group.add(fleet.group); disposables.push(fleet); }
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.45, 4.6).translate(0, .85, 0), std(0xffffff, .3, .6), cars.length);
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .3, .12), new THREE.MeshBasicMaterial(), cars.length * 2);
  cars.forEach((c, i) => { bodies.setColorAt(i, new THREE.Color(snow && R() < .4 ? 0xf4f4f4 : pal[i % pal.length])); heads.setColorAt(2 * i, new THREE.Color(3.5, 3.3, 2.8)); heads.setColorAt(2 * i + 1, new THREE.Color(3.2, .25, .15)); });
  if (!fleet) group.add(bodies, heads); disposables.push(bodies.geometry, heads.geometry, heads.material);
  const poolG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); disposables.push(poolG);
  const carPools = new THREE.InstancedMesh(poolG, poolMaterial(), cars.length); carPools.frustumCulled = false; carPools.renderOrder = 2; group.add(carPools);
  function update(dt, t, cam, plane) {
    if (cam) opts.camZ = cam.position.z;
    if (rabbit) { const k = Math.floor(t * 18) % (rabbitZ.length + 6);
      rabbitZ.forEach((z, i) => { dmy.position.set(0, 1.6, z); dmy.rotation.set(0, 0, 0); dmy.scale.setScalar(i === k ? 1.4 : 0); dmy.updateMatrix(); rabbit.setMatrixAt(i, dmy.matrix); });
      rabbit.instanceMatrix.needsUpdate = true; }
    if (plane && papi) { const dist = Math.max(1, plane.z - papiZ), ang = Math.atan2(Math.max(0, plane.y - 2), dist) * 180 / Math.PI;
      [3.5, 5, 6.5, 8].forEach((th, i) => papi.setColorAt(i, ang > th ? PW : PR)); papi.instanceColor.needsUpdate = true; }
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]; c.z += c.dir * c.v * dt;
      let x, zz;
      if (c.ax === 'x') { if (c.z > 270) c.z = -270; if (c.z < -270) c.z = 270; x = c.z; zz = c.l; hv.set(c.dir, 0, 0); }
      else { if (c.z < ZEND) c.z = Z0; if (c.z > Z0) c.z = ZEND; x = center(c.z) + c.l; zz = c.z; hv.set(-slope(c.z) * c.dir, 0, c.dir).normalize(); }
      const hidden = (c.ax === 'x' && TH.sea && (TH.isle ? Math.abs(x) : x * TH.sea) > seaEdge - 4) || avenueBoxes.some(b => b.min.y < 3 && x > b.min.x - 3 && x < b.max.x + 3 && zz > b.min.z - 4 && zz < b.max.z + 4);
      dmy.position.set(x + hv.x * 9, .13, zz + hv.z * 9); dmy.rotation.set(0, Math.atan2(hv.x, hv.z), 0); dmy.scale.set(hidden ? 0 : 6, 1, hidden ? 0 : 14); dmy.updateMatrix(); carPools.setMatrixAt(i, dmy.matrix);
      if (fleet) { fleet.set(i, x, zz, Math.atan2(hv.x, hv.z), !hidden); continue; }
      dmy.position.set(x, 0, zz); dmy.rotation.set(0, Math.atan2(hv.x, hv.z), 0); dmy.scale.setScalar(hidden ? 0 : 1); dmy.updateMatrix(); bodies.setMatrixAt(i, dmy.matrix);
      dmy.position.set(x + hv.x * 2.32, .9, zz + hv.z * 2.32); dmy.updateMatrix(); heads.setMatrixAt(2 * i, dmy.matrix);
      dmy.position.set(x - hv.x * 2.32, .95, zz - hv.z * 2.32); dmy.updateMatrix(); heads.setMatrixAt(2 * i + 1, dmy.matrix);
    }
    carPools.instanceMatrix.needsUpdate = true;
    deco.update(dt, t, cam, SUN_DIR);
    if (opts.waterTex) opts.waterTex.offset.set(t * .004, t * .01);
    if (fleet) fleet.commit(); else bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    if (opts.spin) opts.spin.rotation.x = t * .08;
    for (const f of dyn) f(t);
  }
  update(0, 0);

  function boxMesh(w, h, d, x, y, z, m) { const g = new THREE.BoxGeometry(w, h, d); disposables.push(g); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; }
  function instanced(g, m, list, set, cast = true) {
    const im = new THREE.InstancedMesh(g, m, Math.max(1, list.length)); im.count = list.length;
    list.forEach((a, i) => { dmy.position.set(0, 0, 0); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1, 1); set(a, dmy); dmy.updateMatrix(); im.setMatrixAt(i, dmy.matrix); });
    disposables.push(g, m); im.castShadow = cast; im.receiveShadow = true; group.add(im); return im;
  }

  return {
    group, boxes, center, ceil: TH.ceil, name: TH.name, update,
    rwy, cityEnd: ZEND, rings,
    dispose() { group.removeFromParent(); for (const d of disposables) d.dispose && d.dispose(); }
  };
}
