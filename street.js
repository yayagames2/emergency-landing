// Street life for Emergency Landing: neon signs and billboards, animated LED screens, trees,
// traffic lights, tiny pedestrians and pools of light under the street lamps at night.
import * as THREE from 'three';
import { hasTrees, plantTrees, hasPeople, makeCrowd } from './life.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SIGNS = [
  ['NOVA', '#ff3fb4', 0], ['קפה ענן', '#ffd36a', 1], ['SKYLINE', '#2ad8ff', 0], ['פיצה 24', '#ff5a3a', 1],
  ['HOTEL ORION', '#9d7bff', 0], ['בורגר בר', '#ffb020', 1], ['CINEMA', '#ff2a4a', 0], ['מוזיקה חיה', '#3cff9a', 0],
  ['TECHNO', '#2ad8ff', 1], ['סושי', '#ff6ad0', 0], ['ATLAS BANK', '#e8eef8', 1], ['מלון הים', '#5fd0ff', 0],
  ['ZEN SPA', '#7dffb0', 1], ['גלידה', '#ff9ad8', 0], ['METRO', '#ffd000', 1], ['שוק לילה', '#ff7a2a', 0]
];
const SH = { atlas: null, signMat: null, led: [], ledMat: [], poolMat: null, shaftMat: null, k: 1 };

function atlas() {
  if (SH.atlas) return;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d');
  SIGNS.forEach(([t, col, solid], i) => {
    const x = (i % 2) * 512, y = ((i / 2) | 0) * 128;
    c.save(); c.beginPath(); c.rect(x + 4, y + 4, 504, 120); c.clip();
    if (solid) { const g = c.createLinearGradient(0, y, 0, y + 128); g.addColorStop(0, col); g.addColorStop(1, '#222'); c.fillStyle = g; c.fillRect(x, y, 512, 128); }
    else { c.fillStyle = '#0b0b10'; c.fillRect(x, y, 512, 128); c.strokeStyle = col; c.lineWidth = 6; c.shadowColor = col; c.shadowBlur = 18; c.strokeRect(x + 14, y + 14, 484, 100); }
    c.font = '900 64px Rubik, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = /[א-ת]/.test(t) ? 'rtl' : 'ltr';
    c.shadowColor = solid ? 'rgba(0,0,0,.5)' : col; c.shadowBlur = solid ? 6 : 26; c.fillStyle = solid ? '#fff' : col;
    for (let k = 0; k < (solid ? 1 : 3); k++) c.fillText(t, x + 256, y + 68);
    if (!solid) { c.shadowBlur = 0; c.fillStyle = '#fff'; c.globalAlpha = .55; c.fillText(t, x + 256, y + 68); c.globalAlpha = 1; }
    c.restore();
  });
  SH.atlas = new THREE.CanvasTexture(cv); SH.atlas.colorSpace = THREE.SRGBColorSpace; SH.atlas.anisotropy = 4;
  SH.signMat = new THREE.MeshBasicMaterial({ map: SH.atlas, side: THREE.DoubleSide });
  for (let i = 0; i < 2; i++) {
    const lc = document.createElement('canvas'); lc.width = 256; lc.height = 144;
    const t = new THREE.CanvasTexture(lc); t.colorSpace = THREE.SRGBColorSpace;
    SH.led.push({ c: lc.getContext('2d'), t, i }); SH.ledMat.push(new THREE.MeshBasicMaterial({ map: t }));
  }
  const pc = document.createElement('canvas'); pc.width = pc.height = 64; { const x = pc.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(.5, 'rgba(255,190,120,.35)'); g.addColorStop(1, 'rgba(255,180,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  SH.poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 256; { const x = sc.getContext('2d');
    const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.3, 'rgba(0,0,0,1)'); v.addColorStop(.7, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, 64, 256); }
  SH.shaftMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .1, side: THREE.DoubleSide, fog: false });
}
export const poolMaterial = () => (atlas(), SH.poolMat);

// brightness of signs and light pools for the current atmosphere (A from ATMOS)
export function setStreetAtmo(A) {
  atlas();
  const dark = A.win >= 3 ? 1 : A.win >= 1.5 ? .6 : A.win >= 1 ? .4 : 0;
  SH.k = .85 + dark * 1.6;
  SH.signMat.color.setScalar(SH.k); SH.ledMat.forEach(m => m.color.setScalar(SH.k * .9));
  SH.poolMat.opacity = dark * .75;
  SH.shaftMat.opacity = A.shafts ? .11 : 0;
  SH.shaftMat.color.set(A.sun ? A.sun[0] : 0xffffff);
}

let ledT = 0;
const LED_TXT = [['ברוכים הבאים', 'WELCOME'], ['טיסה בטוחה', 'FLY SAFE']];
function drawLed(dt, t) {
  ledT += dt; if (ledT < .08) return; ledT = 0;
  for (const L of SH.led) {
    const c = L.c, h = (t * 40 + L.i * 140) % 360;
    const g = c.createLinearGradient(0, 0, 256, 144); g.addColorStop(0, `hsl(${h},90%,45%)`); g.addColorStop(1, `hsl(${(h + 80) % 360},90%,35%)`);
    c.fillStyle = g; c.fillRect(0, 0, 256, 144);
    c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 6; i++) { const r = 20 + ((t * 30 + i * 40) % 160); c.beginPath(); c.arc(128, 72, r, 0, 7); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.12)'; c.stroke(); }
    const txt = LED_TXT[L.i][((t / 3) | 0) % 2]; c.font = '900 34px Rubik, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.direction = /[א-ת]/.test(txt) ? 'rtl' : 'ltr'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 6;
    c.fillText(txt, 128 + Math.sin(t * 1.3) * 14, 72); c.shadowBlur = 0;
    for (let y = 0; y < 144; y += 3) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, y, 256, 1); }
    L.t.needsUpdate = true;
  }
}

/*
  opts: group, R, faces [{side, x, z0, z1, h}], center(z), halfW, Z0, ZEND, streets, trees, snow, shafts
*/
export function decorate(o) {
  atlas();
  const { group, R, center, halfW } = o, disposables = [], dmy = new THREE.Object3D();
  const add = m => { group.add(m); return m; };
  /* ---- signs, blade signs and LED screens on the facades facing the avenue ---- */
  const signG = [], ledG = [[], []];
  for (const f of o.faces) {
    if (R() > .62 || f.h < 14) continue;
    const len = f.z1 - f.z0, rotY = f.side > 0 ? -Math.PI / 2 : Math.PI / 2, x = f.x - f.side * .35;
    if (R() < .22 && len > 14 && f.h > 30) {           // LED screen
      const w = Math.min(len - 4, 14 + R() * 8), h = w * .56, y = 12 + R() * Math.max(1, Math.min(f.h - h - 6, 40) - 12);
      const g = new THREE.PlaneGeometry(w, h); g.rotateY(rotY); g.translate(x, y + h / 2, (f.z0 + f.z1) / 2); ledG[(R() * 2) | 0].push(g); continue;
    }
    const cell = (R() * SIGNS.length) | 0, u0 = (cell % 2) * .5, v0 = 1 - (((cell / 2) | 0) + 1) / 8;
    const blade = R() < .35 && f.h > 24;
    const w = blade ? 9 + R() * 6 : Math.min(len - 3, 7 + R() * 9), h = w / 4;
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * .5, v0 + uv.getY(i) / 8);
    const y = 7 + R() * Math.max(1, Math.min(f.h - 8, 46) - 7);
    if (blade) { g.rotateZ(Math.PI / 2); g.translate(x - f.side * (h / 2 + .3), y + w / 2, f.z0 + 3 + R() * (len - 6)); }
    else { g.rotateY(rotY); g.translate(x, y, (f.z0 + f.z1) / 2); }
    signG.push(g);
  }
  if (signG.length) { const g = mergeGeometries(signG); disposables.push(g); add(new THREE.Mesh(g, SH.signMat)); signG.forEach(x => x.dispose()); }
  ledG.forEach((list, i) => { if (!list.length) return; const g = mergeGeometries(list); disposables.push(g); add(new THREE.Mesh(g, SH.ledMat[i])); list.forEach(x => x.dispose()); });

  /* ---- trees ---- */
  const trees = [];
  if (o.trees) for (let z = o.Z0 - 30; z > o.ZEND; z -= 18) for (const s of [-1, 1]) {
    if (o.streets.some(q => Math.abs(q - z) < 15) || R() < .25) continue;
    trees.push([center(z) + s * (halfW + 4.5), z + (R() - .5) * 4, 3.5 + R() * 2.5, R()]);
  }
  if (trees.length && hasTrees()) {   // Blender trees: mostly round crowns, some tall ones
    plantTrees(group, 'Round', trees.filter(a => a[3] < .7).map(a => [a[0], a[1], a[2] + 2, a[3] * 9, a[3]]), { snow: o.snow, disposables });
    plantTrees(group, 'Tall', trees.filter(a => a[3] >= .7).map(a => [a[0], a[1], a[2] + 3.5, a[3] * 9, a[3]]), { snow: o.snow, disposables });
  } else if (trees.length) {
    const tg = new THREE.CylinderGeometry(.25, .35, 1, 6).translate(0, .5, 0), cg = new THREE.IcosahedronGeometry(1, 1);
    const tm = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: .9 }), cm = new THREE.MeshStandardMaterial({ roughness: .85 });
    disposables.push(tg, cg, tm, cm);
    const ti = new THREE.InstancedMesh(tg, tm, trees.length), ci = new THREE.InstancedMesh(cg, cm, trees.length);
    trees.forEach((a, i) => {
      dmy.position.set(a[0], 0, a[1]); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, a[2] * .6, 1); dmy.updateMatrix(); ti.setMatrixAt(i, dmy.matrix);
      dmy.position.set(a[0], a[2] * .6 + a[2] * .35, a[1]); dmy.rotation.set(0, a[3] * 6, 0); dmy.scale.set(a[2] * .75, a[2] * .62, a[2] * .75); dmy.updateMatrix(); ci.setMatrixAt(i, dmy.matrix);
      ci.setColorAt(i, new THREE.Color(o.snow ? 0xe8eef0 : [0x3f6e2e, 0x4f7f34, 0x2f5a28, 0x6a7f2a][(a[3] * 4) | 0]));
    });
    ti.castShadow = ci.castShadow = true; ci.receiveShadow = true; add(ti); add(ci);
  }

  /* ---- traffic lights at every crossing ---- */
  const poles = [], heads = [], lamps = [];
  o.streets.forEach((z, si) => {
    const c = center(z);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = c + sx * (halfW + 2), zz = z + sz * 12;
      poles.push([x, zz]); heads.push([x, zz, sz]);
      for (let k = 0; k < 3; k++) lamps.push({ x, y: 5.6 - k * .55, z: zz + sz * .32, k, si, dir: sz });
    }
  });
  let lampIM = null;
  if (poles.length) {
    const pg = new THREE.CylinderGeometry(.12, .15, 6, 6).translate(0, 3, 0), hg = new THREE.BoxGeometry(.6, 1.9, .5), lg = new THREE.SphereGeometry(.2, 6, 4);
    const pm = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: .5, metalness: .6 }), lm = new THREE.MeshBasicMaterial();
    disposables.push(pg, hg, lg, pm, lm);
    const pi = new THREE.InstancedMesh(pg, pm, poles.length), hi = new THREE.InstancedMesh(hg, pm, heads.length);
    poles.forEach((a, i) => { dmy.position.set(a[0], 0, a[1]); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1, 1); dmy.updateMatrix(); pi.setMatrixAt(i, dmy.matrix); });
    heads.forEach((a, i) => { dmy.position.set(a[0], 5, a[1]); dmy.updateMatrix(); hi.setMatrixAt(i, dmy.matrix); });
    lampIM = new THREE.InstancedMesh(lg, lm, lamps.length);
    lamps.forEach((l, i) => { dmy.position.set(l.x, l.y, l.z); dmy.updateMatrix(); lampIM.setMatrixAt(i, dmy.matrix); lampIM.setColorAt(i, new THREE.Color(.1, .1, .1)); });
    add(pi); add(hi); add(lampIM);
  }
  const LC = [new THREE.Color(3, .25, .15), new THREE.Color(3, 2, .2), new THREE.Color(.3, 3, .8)], OFF = new THREE.Color(.08, .08, .08);
  let lastPhase = -1;

  /* ---- pedestrians on the sidewalks ---- */
  const people = [];
  for (let z = o.Z0 - 10; z > o.ZEND; z -= 6) for (const s of [-1, 1]) if (R() < .5) people.push({ s, z, off: halfW + 2 + R() * 4, v: (R() < .5 ? -1 : 1) * (1 + R() * .8) });
  let pIM = null, crowd = null;
  if (people.length && hasPeople()) crowd = makeCrowd(group, people.map(p => ({ side: p.s, z: p.z, off: p.off, v: p.v })), center, { Z0: o.Z0, ZEND: o.ZEND, disposables });
  else if (people.length) {
    const g = new THREE.CapsuleGeometry(.28, 1.1, 2, 6).translate(0, .85, 0), m = new THREE.MeshStandardMaterial({ roughness: .8 });
    disposables.push(g, m); pIM = new THREE.InstancedMesh(g, m, people.length);
    const pc = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xecf0f1, 0x34495e, 0x8e44ad, 0xe67e22];
    people.forEach((p, i) => pIM.setColorAt(i, new THREE.Color(pc[i % pc.length])));
    pIM.frustumCulled = false; add(pIM);
  }

  /* ---- light pools under the lamps ---- */
  const pools = [];
  for (let z = o.Z0 - 15; z > o.ZEND; z -= 36) { if (o.streets.some(q => Math.abs(z - q) < 14)) continue; pools.push([center(z) - halfW + 3, z], [center(z) + halfW - 3, z]); }
  if (pools.length) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); disposables.push(g);
    const im = new THREE.InstancedMesh(g, SH.poolMat, pools.length);
    pools.forEach((a, i) => { dmy.position.set(a[0], .12, a[1]); dmy.rotation.set(0, 0, 0); dmy.scale.set(20, 1, 20); dmy.updateMatrix(); im.setMatrixAt(i, dmy.matrix); });
    im.renderOrder = 2; add(im);
  }

  /* ---- sun shafts slanting through the cross streets (low sun only) ---- */
  const shafts = [];
  if (o.shafts) {
    const g = new THREE.PlaneGeometry(1, 1); disposables.push(g);
    o.streets.forEach(z => { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(g, SH.shaftMat); m.scale.set(10 + R() * 14, 420, 1);
      m.userData.base = new THREE.Vector3(center(z) + (R() - .5) * 160, 0, z + (R() - .5) * 14); m.renderOrder = 3; add(m); shafts.push(m); } });
  }
  const axis = new THREE.Vector3(), tmp = new THREE.Vector3(), mtx = new THREE.Matrix4(), xa = new THREE.Vector3(), za = new THREE.Vector3();

  function update(dt, t, cam, sunDir) {
    drawLed(dt, t);
    if (lampIM) {   // avenue and cross street take turns every 7 seconds
      const ph = Math.floor(t / 7) % 2, amber = (t % 7) > 6;
      if (ph * 2 + amber !== lastPhase) { lastPhase = ph * 2 + amber;
        const state = amber ? 1 : ph === 0 ? 2 : 0;   // 0 red, 1 amber, 2 green – lamp k is lit when k matches
        lamps.forEach((l, i) => lampIM.setColorAt(i, l.k === state ? LC[state] : OFF));
        lampIM.instanceColor.needsUpdate = true; }
    }
    if (crowd) crowd.update(dt, t, cam);
    if (pIM) { for (let i = 0; i < people.length; i++) { const p = people[i]; p.z += p.v * dt; if (p.z < o.ZEND) p.z = o.Z0; if (p.z > o.Z0) p.z = o.ZEND;
        dmy.position.set(center(p.z) + p.s * p.off, 0, p.z); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1 + Math.sin(t * 6 + i) * .04, 1); dmy.updateMatrix(); pIM.setMatrixAt(i, dmy.matrix); }
      pIM.instanceMatrix.needsUpdate = true; }
    if (shafts.length && cam && SH.shaftMat.opacity > 0) {
      axis.copy(sunDir).normalize();
      for (const m of shafts) {   // a long quad along the sun direction, turned to face the camera
        m.position.copy(m.userData.base).addScaledVector(axis, 200);
        tmp.subVectors(cam.position, m.position); xa.crossVectors(axis, tmp).normalize(); za.crossVectors(xa, axis).normalize();
        mtx.makeBasis(xa, axis, za); m.quaternion.setFromRotationMatrix(mtx);
      }
    }
  }
  return { update, dispose() { for (const d of disposables) d.dispose && d.dispose(); } };
}
