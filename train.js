// Passenger train modelled in Blender (train_v1.glb): a locomotive (nose toward +X) and a coach.
// The train is assembled as loco + coach + reversed loco and merged per material,
// so each train on a bridge costs one draw call per material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let SRC = null;
export const TRAIN_LEN = 55.6, TRAIN_H = 5.2, TRAIN_W = 3.1;

export function initTrain(root) {
  root.updateMatrixWorld(true);
  const loco = root.getObjectByName('Train_Loco'), car = root.getObjectByName('Train_Car');
  if (!loco || !car) return;
  const byMat = new Map();
  const put = (node, mx) => {
    const inv = node.matrixWorld.clone().invert();
    node.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(mx, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(g);
    });
  };
  const S = 18.6;   // spacing between vehicle centres
  put(loco, new THREE.Matrix4().makeTranslation(S, 0, 0));
  put(car, new THREE.Matrix4());
  put(loco, new THREE.Matrix4().makeTranslation(-S, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
  SRC = [...byMat].map(([mat, gs]) => ({ mat, geo: mergeGeometries(gs) }));
}
export const hasTrain = () => !!SRC;

// A train running along X between xa and xb at deck height y, centred on z.
// Portals at both ends hide where it enters and leaves (clipping planes cut it there).
export function makeTrain(xa, xb, y, z, R) {
  if (!SRC) return null;
  const clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -xa), new THREE.Plane(new THREE.Vector3(-1, 0, 0), xb)];
  const obj = new THREE.Group(), mats = [];
  for (const p of SRC) {
    const m = p.mat.clone(); m.clippingPlanes = clip; m.clipShadows = true; mats.push(m);
    const mesh = new THREE.Mesh(p.geo, m); mesh.castShadow = true; mesh.receiveShadow = true; obj.add(mesh);
  }
  const dir = R() < .5 ? 1 : -1, v = 16 + R() * 8, gap = 60 + R() * 140, path = xb - xa + TRAIN_LEN + gap, ph = R() * path;
  obj.rotation.y = dir > 0 ? 0 : Math.PI;
  const box = new THREE.Box3(); box.name = 'Train';
  function at(t) {
    const s = ((t * v + ph) % path + path) % path;            // distance travelled in this lap
    const x = dir > 0 ? xa - TRAIN_LEN / 2 + s : xb + TRAIN_LEN / 2 - s;
    obj.position.set(x, y, z);
    obj.visible = x + TRAIN_LEN / 2 > xa && x - TRAIN_LEN / 2 < xb;
    const x0 = Math.max(xa, x - TRAIN_LEN / 2), x1 = Math.min(xb, x + TRAIN_LEN / 2);
    if (obj.visible && x1 > x0) { box.min.set(x0, y + .3, z - TRAIN_W / 2); box.max.set(x1, y + TRAIN_H, z + TRAIN_W / 2); }
    else { box.min.set(0, -999, 0); box.max.set(0, -998, 0); }
  }
  return { obj, box, at, mats };
}
