// Landmarks modelled in Blender (landmarks_v1.glb): Eiffel-style tower, Burj-style supertall,
// clock tower, needle tower, red suspension bridge, lighthouse and a hot-air balloon.
// Each landmark's visible parts are merged per material; its COL_ boxes become collision boxes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LM = {};
export const LANDMARK_NAMES = { Eiffel: 'מגדל אייפל', Burj: 'מגדל המחט הענק', Clock: 'מגדל השעון', Needle: 'מחט החלל', Bridge: 'הגשר התלוי', Lighthouse: 'המגדלור', Balloon: 'כדור פורח', Carrier: 'נושאת המטוסים' };

export function initLandmarks(root) {
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!node.name || !node.name.startsWith('LM_')) return;
    const key = node.name.slice(3), inv = node.matrixWorld.clone().invert(), byMat = new Map(), cols = [];
    node.traverse(o => {
      if (!o.isMesh) return;
      let top = o; while (top.parent && top.parent !== node) top = top.parent;
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      if (top.name.startsWith('COL_')) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(m); b.part = top.name.replace(/\.\d+$/, ''); cols.push(b); return; }
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(m);
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(g);
    });
    LM[key] = { parts: [...byMat].map(([mat, gs]) => ({ mat, geo: mergeGeometries(gs) })), cols };
  });
}
export const hasLandmarks = () => Object.keys(LM).length > 0;

// place a landmark; rot in quarter turns keeps the collision boxes tight
export function placeLandmark(key, x, z, quarter = 0, parent) {
  const L = LM[key]; if (!L) return null;
  const obj = new THREE.Group(); obj.position.set(x, 0, z); obj.rotation.y = quarter * Math.PI / 2;
  for (const p of L.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true; obj.add(m); }
  parent.add(obj); obj.updateMatrixWorld(true);
  const boxes = L.cols.map(b => { const w = b.clone().applyMatrix4(obj.matrixWorld); w.name = 'LM_' + key; w.part = b.part; return w; });
  return { obj, boxes, local: L.cols };
}
