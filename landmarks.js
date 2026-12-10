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
  const res = { obj, boxes, local: L.cols };
  if (key === 'Clock') res.update = clockFaces(obj);
  return res;
}

// Big Ben: a painted dial on each of the four faces, with hands that show the player's real time
let dialTex = null;
function dial() {
  if (dialTex) return dialTex;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), R = 256;
  const g = x.createRadialGradient(R, R, 40, R, R, R); g.addColorStop(0, '#fffbe8'); g.addColorStop(.85, '#f3e6c0'); g.addColorStop(1, '#c9a24a');
  x.fillStyle = g; x.beginPath(); x.arc(R, R, R - 4, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#2b2116'; x.lineWidth = 10; x.beginPath(); x.arc(R, R, R - 14, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(R, R, R - 70, 0, Math.PI * 2); x.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? R - 34 : R - 46; x.lineWidth = i % 5 ? 3 : 7;
    x.beginPath(); x.moveTo(R + Math.sin(a) * r0, R - Math.cos(a) * r0); x.lineTo(R + Math.sin(a) * (R - 22), R - Math.cos(a) * (R - 22)); x.stroke(); }
  const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  x.fillStyle = '#2b2116'; x.textAlign = 'center'; x.textBaseline = 'middle';
  NUM.forEach((n, i) => { const a = i / 12 * Math.PI * 2; x.save(); x.translate(R + Math.sin(a) * (R - 100), R - Math.cos(a) * (R - 100)); x.rotate(a);
    x.font = `bold ${n.length > 3 ? 34 : 44}px Georgia, serif`; x.fillText(n, 0, 0); x.restore(); });
  x.strokeStyle = '#8a6a2a'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(R, R); x.lineTo(R + Math.sin(a) * (R - 150), R - Math.cos(a) * (R - 150)); x.stroke(); }
  dialTex = new THREE.CanvasTexture(c); dialTex.colorSpace = THREE.SRGBColorSpace; dialTex.anisotropy = 4;
  return dialTex;
}
function clockFaces(obj) {
  const faceM = new THREE.MeshStandardMaterial({ map: dial(), roughness: .6, emissive: 0xfff2c0, emissiveMap: dial(), emissiveIntensity: .35 });
  const handM = new THREE.MeshStandardMaterial({ color: 0x15110c, roughness: .5, metalness: .4 });
  const hourG = new THREE.BoxGeometry(.38, 2.9, .12).translate(0, 1.15, 0), minG = new THREE.BoxGeometry(.24, 4.3, .1).translate(0, 1.75, 0), capG = new THREE.CylinderGeometry(.32, .32, .2, 12).rotateX(Math.PI / 2);
  const faceG = new THREE.CircleGeometry(5.15, 48), hands = [];
  for (const [nx, nz] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
    const f = new THREE.Group(); f.position.set(nx * 8.3, 63, nz * 8.3); f.rotation.y = Math.atan2(nx, nz); obj.add(f);
    const d = new THREE.Mesh(faceG, faceM); f.add(d);
    const h = new THREE.Mesh(hourG, handM), m = new THREE.Mesh(minG, handM), cap = new THREE.Mesh(capG, handM);
    h.position.z = .1; m.position.z = .2; cap.position.z = .3; f.add(h, m, cap); hands.push([h, m]);
  }
  let last = -1;
  return () => {
    const now = new Date(), mins = now.getHours() % 12 * 60 + now.getMinutes() + now.getSeconds() / 60;
    if (Math.abs(mins - last) < .05) return; last = mins;
    for (const [h, m] of hands) { h.rotation.z = -mins / 720 * Math.PI * 2; m.rotation.z = -(mins % 60) / 60 * Math.PI * 2; }
  };
}
