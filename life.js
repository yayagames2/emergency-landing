// Trees and people modelled in Blender (trees_v1.glb, people_v1.glb).
// Trees: four kinds (round, tall, palm, pine), drawn as instanced meshes with a little colour variation.
// People: six body parts with joints at their origins, animated here – they walk the sidewalks,
// and when the plane roars past they stop, turn, look up and point (or wave, or grab their heads).
import * as THREE from 'three';

const TREES = {}, PEOPLE = { parts: null };
export const LOOK = { at: new THREE.Vector3(0, -999, 0), speed: 0 };   // the plane, set by the game every frame

function prims(node) {
  const out = [];
  node.updateMatrixWorld(true);
  const inv = node.matrixWorld.clone().invert();
  node.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    out.push({ geo: g, mat: o.material });
  });
  return out;
}
export function initTrees(root) {
  for (const k of ['Round', 'Tall', 'Palm', 'Pine']) {
    const n = root.getObjectByName('Tree_' + k); if (!n) continue;
    const ps = prims(n), box = new THREE.Box3();
    for (const p of ps) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    TREES[k] = { ps, h: box.max.y - box.min.y };
  }
}
export const hasTrees = () => !!TREES.Round;

// list: [x, z, height, rotation, random 0..1]
export function plantTrees(group, kind, list, { snow = false, disposables = [] } = {}) {
  const T = TREES[kind]; if (!T || !list.length) return false;
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (const p of T.ps) {
    const leaf = !/Bark/.test(p.mat.name);
    let mat = p.mat;
    if (leaf && snow) { mat = p.mat.clone(); mat.color.set(0xeef3f6); disposables.push(mat); }
    const im = new THREE.InstancedMesh(p.geo, mat, list.length);
    list.forEach((a, i) => {
      const s = a[2] / T.h;
      d.position.set(a[0], 0, a[1]); d.rotation.set(0, a[3], 0); d.scale.set(s * (.9 + a[4] * .25), s, s * (.9 + a[4] * .25)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      if (leaf) { const k = .78 + a[4] * .42; c.setRGB(k * (1.05 - a[4] * .15), k, k * (.9 + a[4] * .2)); im.setColorAt(i, c); }
    });
    im.castShadow = true; im.receiveShadow = true; group.add(im);
  }
  return true;
}

/* ---------------- people ---------------- */
const PART = ['P_Torso', 'P_Head', 'P_ArmL', 'P_ArmR', 'P_LegL', 'P_LegR'];
export function initPeople(root) {
  const parts = [];
  for (const name of PART) {
    const n = root.getObjectByName(name); if (!n) return;
    const joint = n.position.clone(), ps = [];
    n.traverse(o => { if (o.isMesh) ps.push({ geo: o.geometry, mat: o.material }); });
    parts.push({ name, joint, ps });
  }
  PEOPLE.parts = parts;
}
export const hasPeople = () => !!PEOPLE.parts;

const SHIRT = [0xd64541, 0x3a7bd5, 0xf2c94c, 0x27ae60, 0xf5f5f5, 0x2c3e50, 0x9b59b6, 0xe67e22, 0x1abc9c, 0xff6f91, 0x795548],
  PANTS = [0x2b3a55, 0x1e1e24, 0x5d4037, 0x3e5c76, 0x6d6d6d, 0x8c7a5b, 0x22313f],
  SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0xd9a066],
  HAIR = [0x2b1a10, 0x5a3a1a, 0x111111, 0xb5873a, 0x8a8a8a, 0x6b2f1a];

// people: [{x0, z, side, off, v}] – x is recomputed from the avenue centre each frame
export function makeCrowd(group, people, center, { Z0, ZEND, disposables = [] }) {
  if (!PEOPLE.parts || !people.length) return null;
  const N = people.length, ims = [], c = new THREE.Color();
  const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];
  people.forEach((p, i) => { const r = (k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
    p.ph = r(1) * 6.3; p.shirt = pick(SHIRT, r(2)); p.pants = pick(PANTS, r(3)); p.skin = pick(SKIN, r(4)); p.hair = pick(HAIR, r(5));
    p.react = r(6) < .45 ? 0 : r(6) < .75 ? 1 : 2;   // 0 point, 1 wave both arms, 2 hands on head
    p.hand = r(7) < .5 ? 1 : -1; p.h = .92 + r(8) * .18; p.watch = 0; p.yaw = p.v > 0 ? Math.PI : 0; });
  for (const part of PEOPLE.parts) for (const pr of part.ps) {
    const im = new THREE.InstancedMesh(pr.geo, pr.mat, N); im.castShadow = true; im.frustumCulled = false;
    const key = (pr.mat.name || '').replace('P_', '');
    if (key !== 'Shoe') people.forEach((p, i) => { c.set(key === 'Shirt' ? p.shirt : key === 'Pants' ? p.pants : key === 'Hair' ? p.hair : p.skin); im.setColorAt(i, c); });
    group.add(im); ims.push({ im, part: part.name, joint: part.joint });
  }
  const base = new THREE.Matrix4(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const pose = {};
  function update(dt, t, cam) {
    const cz = cam ? cam.position.z : 0, A = LOOK.at;
    for (let i = 0; i < N; i++) {
      const p = people[i], dzc = p.z - cz;
      if (cam && (dzc < -420 || dzc > 90)) { if (p.parked) continue; p.parked = true; }   // far away: pose once, then leave alone
      else p.parked = false;
      const x = center(p.z) + p.side * p.off;
      // does the plane roar past? (close, and not far above)
      const dx = A.x - x, dz = A.z - p.z, dy = A.y, hd = Math.hypot(dx, dz);
      if (hd < 150 && dy < 110) p.watch = Math.min(1, p.watch + dt * 3); else p.watch = Math.max(0, p.watch - dt * .35);
      const w = p.watch;
      if (w < .05) { p.z += p.v * dt; if (p.z < ZEND) p.z = Z0; if (p.z > Z0) p.z = ZEND; }
      const walkYaw = p.v > 0 ? 0 : Math.PI, look = Math.atan2(dx, dz);
      let dyaw = look - walkYaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      p.yaw = walkYaw + dyaw * w;
      p.ph += dt * Math.abs(p.v) * 4.2 * (1 - w);
      const sw = Math.sin(p.ph) * (1 - w), up = Math.min(1.15, Math.atan2(Math.max(0, dy - 1.5), hd + 1));
      pose.P_LegL = [sw * .5, 0]; pose.P_LegR = [-sw * .5, 0];
      pose.P_Head = [-up * w, 0];
      const armW = -sw * .4, wave = Math.sin(t * 9 + i) * .35;
      let aL = [armW, 0], aR = [-armW, 0];
      if (w > .05) {
        if (p.react === 0) { const pt = [-(Math.PI / 2 + up) * w, 0]; if (p.hand > 0) aL = pt; else aR = pt; }
        else if (p.react === 1) { aL = [-2.7 * w, (.35 + wave) * w]; aR = [-2.7 * w, (-.35 - wave) * w]; }
        else { aL = [-2.55 * w, -.9 * w]; aR = [-2.55 * w, .9 * w]; }
      }
      pose.P_ArmL = aL; pose.P_ArmR = aR; pose.P_Torso = [0, 0];
      const bob = Math.abs(Math.cos(p.ph)) * .035 * (1 - w) + (p.react === 1 ? Math.max(0, Math.sin(t * 7 + i)) * .12 * w : 0);
      e.set(0, p.yaw, 0); q.setFromEuler(e); sc.set(p.h, p.h, p.h);
      base.compose(v.set(x, bob, p.z), q, sc);
      for (const o of ims) {
        const r = pose[o.part]; e.set(r[0], 0, r[1]); q.setFromEuler(e);
        m.compose(o.joint, q, one); m.premultiply(base); o.im.setMatrixAt(i, m);
      }
    }
    for (const o of ims) o.im.instanceMatrix.needsUpdate = true;
  }
  update(0, 0, null);
  return { update };
}
