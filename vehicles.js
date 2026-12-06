// Cars and the news helicopter modelled in Blender (vehicles_v1.glb).
// Cars are drawn as instanced meshes: one draw call per car type and material.
import * as THREE from 'three';

let SRC = null;
const KINDS = { Car_Sedan: .3, Car_Hatch: .24, Car_SUV: .22, Car_Taxi: .12, Car_Bus: .08 };

export function initVehicles(root) {
  root.updateMatrixWorld(true);
  SRC = { cars: {}, heli: root.getObjectByName('Heli_Body') };
  for (const name of Object.keys(KINDS)) {
    const node = root.getObjectByName(name); if (!node) continue;
    const box = new THREE.Box3().setFromObject(node), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, y0 = box.min.y;
    const parts = [];
    node.traverse(o => { if (o.isMesh) parts.push({ g: o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-cx, -y0, -cz), m: o.material, paint: o.material.name === 'Paint' }); });
    SRC.cars[name] = { parts, len: box.max.z - box.min.z };
  }
}
export const hasVehicles = () => !!(SRC && Object.keys(SRC.cars).length);

// n cars; colorOf(i) gives the paint colour of car i
export function makeFleet(n, R, colorOf) {
  const kinds = Object.keys(SRC.cars), total = kinds.reduce((a, k) => a + KINDS[k], 0);
  const assign = [], count = {};
  for (let i = 0; i < n; i++) {
    let r = R() * total, k = kinds[0];
    for (const kk of kinds) { r -= KINDS[kk]; if (r <= 0) { k = kk; break; } }
    const slot = count[k] || 0; count[k] = slot + 1; assign.push([k, slot]);
  }
  const group = new THREE.Group(), meshes = {};
  for (const k of kinds) if (count[k]) meshes[k] = SRC.cars[k].parts.map(p => {
    const im = new THREE.InstancedMesh(p.g, p.m, count[k]); im.frustumCulled = false; im.receiveShadow = true; group.add(im); return { im, paint: p.paint };
  });
  assign.forEach(([k, s], i) => { for (const p of meshes[k]) if (p.paint) p.im.setColorAt(s, new THREE.Color(k === 'Car_Taxi' ? 0xf2c218 : colorOf(i))); });
  const d = new THREE.Object3D();
  return {
    group,
    isBus: i => assign[i][0] === 'Car_Bus',
    set(i, x, z, yaw, vis) { const [k, s] = assign[i]; d.position.set(x, 0, z); d.rotation.set(0, yaw, 0); d.scale.setScalar(vis ? 1 : 0); d.updateMatrix(); for (const p of meshes[k]) p.im.setMatrixAt(s, d.matrix); },
    commit() { for (const k in meshes) for (const p of meshes[k]) p.im.instanceMatrix.needsUpdate = true; },
    dispose() { group.removeFromParent(); for (const k in meshes) for (const p of meshes[k]) p.im.dispose(); }
  };
}

export function makeHeli() {
  if (!SRC || !SRC.heli) return null;
  const body = SRC.heli.clone(true); body.position.set(0, 0, 0);
  body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const g = new THREE.Group(); g.add(body);
  return { obj: g, main: body.getObjectByName('MainRotor'), tail: body.getObjectByName('TailRotor') };
}
