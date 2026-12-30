// Rooftop kit modelled in Blender (roofkit_v1.glb): air-conditioning units, water tanks, antenna masts, stair bulkheads,
// satellite dishes, solar panels, vents and a helipad. Each piece becomes one merged geometry per material, drawn instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const RK = {};
export function initRoofKit(root) {
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!node.name || !node.name.startsWith('RK_')) return;
    const inv = node.matrixWorld.clone().invert(), byMat = new Map();
    node.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(g);
    });
    RK[node.name.slice(3)] = [...byMat].map(([mat, gs]) => ({ mat, geo: mergeGeometries(gs) }));
  });
}
export const hasRoofKit = () => !!RK.AC;
