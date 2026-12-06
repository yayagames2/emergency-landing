// Graphics upgrade for the Emergency Landing prototype:
// sunset sky + reflections, sun shadows, bloom, high-res facades with lit windows,
// roof parapets / rooftop units / crown lights, street lamps, traffic, distant skyline.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import { hasVehicles, makeFleet } from './vehicles.js';

export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const SUN_DIR = new THREE.Vector3(-0.25, 0.25, -1).normalize();   // changes with the atmosphere

/* ---------------- sky (equirect canvas → background + reflections) ---------------- */
function makeSky(p) {
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [o, col] of p.sky) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const R = rng(p.seed || 7);
  if (p.stars) for (let i = 0; i < 900; i++) { const y = R() ** 1.6 * H * .48; c.fillStyle = `rgba(255,255,255,${.25 + R() * .75})`; const r = R() < .97 ? .6 : 1.3; c.fillRect(R() * W, y, r, r); }
  const d = p.dir, u = Math.atan2(d.z, d.x) / (2 * Math.PI) + .5, v = Math.asin(d.y) / Math.PI + .5;
  const sx = u * W, sy = (1 - v) * H;
  if (p.glow) for (const ox of [-W, 0, W]) {
    const r = c.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, p.glowR || 360);
    r.addColorStop(0, p.glow[0]); r.addColorStop(.12, p.glow[1]); r.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = r; c.fillRect(0, 0, W, H);
  }
  if (p.clouds) {
    const [n, lo, hi, cols, a0, a1] = p.clouds;
    for (let i = 0; i < n; i++) {
      const x = R() * W, y = H * (lo + R() * (hi - lo)), w = 60 + R() * 260, h = 4 + R() * 16 * (p.cloudH || 1);
      c.save(); c.translate(x, y); c.scale(w / 50, h / 50);
      const rg = c.createRadialGradient(0, 0, 0, 0, 0, 50), col = cols[(R() * cols.length) | 0];
      rg.addColorStop(0, `rgba(${col},${a0 + R() * (a1 - a0)})`); rg.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = rg; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); c.restore();
    }
  }
  if (p.cityGlow) { const gg = c.createLinearGradient(0, H * .42, 0, H * .5); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, p.cityGlow); c.fillStyle = gg; c.fillRect(0, H * .42, W, H * .08); }
  const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------------- atmospheres ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export const ATMOS = {
  sunset: { grade: [[1.05,.98,.9], [.025,0,.035]], cloud: [0xffc0a0, .85], label: 'שקיעה', shafts: true, dir: V(-.25, .25, -1), sun: [0xffb57a, 3.3], hemi: [0xffd2b0, 0x30243c, .45], fog: [0xd98e74, 280, 1750], exp: 1.05, win: 2.2, bloom: .6,
    disc: [[3, 2.6, 2], 420], glow: ['rgba(255,236,190,.95)', 'rgba(255,190,120,.55)'],
    sky: [[0, '#171a44'], [.2, '#3b3473'], [.33, '#8c4f86'], [.42, '#e07a62'], [.475, '#ffb070'], [.5, '#ffd49a'], [.515, '#c98a73'], [.6, '#4a3446'], [1, '#1d1622']],
    clouds: [46, .3, .47, ['255,205,160', '240,140,140', '200,110,150'], .35, .65] },
  dawn: { grade: [[1.03,.98,1], [.02,0,.025]], cloud: [0xffe0d6, .8], label: 'זריחה', shafts: true, dir: V(.55, .12, -1), sun: [0xffd0a8, 2.6], hemi: [0xc8d4ff, 0x40384a, .6], fog: [0xc9b8c4, 220, 1500], exp: 1.05, win: 1.1, bloom: .45,
    disc: [[2.6, 2.3, 2], 300], glow: ['rgba(255,240,215,.9)', 'rgba(255,200,170,.45)'],
    sky: [[0, '#26335f'], [.25, '#5b6aa0'], [.4, '#b9a6c4'], [.47, '#f4c4ac'], [.5, '#ffe4c8'], [.52, '#b8a6aa'], [.6, '#4d4555'], [1, '#22202a']],
    clouds: [30, .33, .48, ['255,215,200', '230,190,210'], .3, .55] },
  noon: { grade: [[1.02,1.01,.98], [0,0,0]], cloud: [0xffffff, .85], label: 'צהריים', dir: V(.3, 1.4, -.6), sun: [0xfff4e0, 3.2], hemi: [0xd6e8ff, 0x5a5040, .8], fog: [0xb9cde0, 420, 2300], exp: 1, win: .25, bloom: .22,
    disc: [[2.5, 2.5, 2.3], 160], glow: ['rgba(255,255,240,.6)', 'rgba(255,255,230,.15)'], glowR: 200,
    sky: [[0, '#2a62b8'], [.3, '#5d98da'], [.45, '#a8cbea'], [.5, '#dbe9f4'], [.52, '#b8c2c8'], [.6, '#6f6a62'], [1, '#3a3630']],
    clouds: [26, .22, .45, ['255,255,255', '235,242,250'], .45, .8], cloudH: 1.6 },
  desert: { grade: [[1.06,1,.9], [.02,.01,0]], cloud: [0xfff0d8, .55], label: 'אובך מדברי', dir: V(.6, 1, -.8), sun: [0xfff0d0, 3.4], hemi: [0xfff0d8, 0x806040, .8], fog: [0xe8d2ac, 260, 1600], exp: 1, win: .25, bloom: .25,
    disc: [[2.6, 2.4, 2], 200], glow: ['rgba(255,250,225,.7)', 'rgba(255,230,180,.3)'], glowR: 260,
    sky: [[0, '#3d78c0'], [.3, '#7fa6cc'], [.45, '#c9d2cf'], [.5, '#f0dcb8'], [.52, '#d6bd92'], [.6, '#9c8058'], [1, '#5a4a34']] },
  night: { grade: [[.94,1,1.1], [0,.01,.035]], cloud: [0x3a4462, .9], label: 'לילה', dir: V(-.4, .5, -1), sun: [0x9fb4ff, .55], hemi: [0x4060a0, 0x0a0a14, .35], fog: [0x141a30, 260, 1500], exp: 1.15, win: 4, bloom: .9,
    disc: [[1.6, 1.7, 2], 130], glow: ['rgba(200,215,255,.5)', 'rgba(120,140,220,.12)'], glowR: 120, stars: true, cityGlow: 'rgba(120,70,90,.55)',
    sky: [[0, '#02030a'], [.3, '#070b22'], [.45, '#121a3e'], [.5, '#2a2a50'], [.52, '#141628'], [1, '#05060a']] },
  storm: { grade: [[.95,.98,1.03], [.01,.01,.02]], cloud: [0x555c68, .97], label: 'סערה', dir: V(.2, 1, -.3), sun: [0xb0b8c8, .8], hemi: [0x8e98a8, 0x2a2a30, .9], fog: [0x4a525e, 120, 900], exp: 1, win: 1.6, bloom: .5, rain: true, lightning: true,
    sky: [[0, '#14171d'], [.3, '#2b313c'], [.45, '#454d5a'], [.5, '#5a6270'], [.52, '#3a3e46'], [1, '#18191c']],
    clouds: [90, .05, .48, ['70,76,88', '50,54,62', '90,96,108'], .5, .9], cloudH: 3 },
  nightstorm: { grade: [[.92,.97,1.08], [0,.01,.03]], cloud: [0x262a36, .97], label: 'סערת לילה', dir: V(.2, 1, -.3), sun: [0x6070a0, .35], hemi: [0x34405a, 0x08080c, .45], fog: [0x161a24, 110, 800], exp: 1.15, win: 3.6, bloom: .85, rain: true, lightning: true,
    sky: [[0, '#040508'], [.35, '#0c0f18'], [.48, '#1c2130'], [.5, '#262a3a'], [.52, '#101218'], [1, '#040406']],
    clouds: [70, .05, .48, ['40,44,58', '28,30,40'], .5, .9], cloudH: 3, cityGlow: 'rgba(90,60,80,.5)' },
  snow: { grade: [[1,1.01,1.05], [.02,.02,.03]], cloud: [0xe6eaf0, .92], label: 'שלג', dir: V(.1, .8, -.5), sun: [0xe8eef8, 1.3], hemi: [0xe8eef5, 0x9aa0aa, 1.0], fog: [0xd7dde4, 150, 1100], exp: 1, win: 1.0, bloom: .3, snow: true,
    sky: [[0, '#7d8898'], [.35, '#aab3c0'], [.48, '#d4dae2'], [.5, '#e6eaee'], [.52, '#c9cfd6'], [1, '#9aa0a8']],
    clouds: [60, .1, .48, ['235,238,242', '210,215,222'], .4, .8], cloudH: 3 }
};

/* ---------------- facades ---------------- */
const T = 1024, PXM = 32;               // one texture = 32 m of wall
function hexMul(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})`; }
const CFG = { glass: [8, 1.6, .12], white: [8, 2, .2], dark: [8, 1.5, .3], brick: [10, 32 / 12, .22], beige: [9, 4, .18],
  sand: [10, 3.2, .16], pastel: [9, 3.2, .2], neon: [8, 2, .25], stone: [8, 4, .2], concrete: [8, 3.2, .15], rock: [8, 4, 0] };

function facade(style, aniso) {
  const R = rng(style.length * 7919 + style.charCodeAt(0));
  const mk = () => { const v = document.createElement('canvas'); v.width = v.height = T; return v; };
  const C = mk(), E = mk(), M = mk(), c = C.getContext('2d'), e = E.getContext('2d'), m = M.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, T, T);
  const [rows, bay, litP] = CFG[style], cols = Math.round(32 / bay), fh = T / rows, bw = T / cols;
  const MR = (r, mt) => `rgb(0,${Math.round(r * 255)},${Math.round(mt * 255)})`;
  const fillAll = (ctx, col) => { ctx.fillStyle = col; ctx.fillRect(0, 0, T, T); };
  const win = (x, y, w, h, top, bot, refl) => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(1, bot);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    m.fillStyle = MR(.05 + R() * .07, refl); m.fillRect(x, y, w, h);
    if (R() < litP) {
      const r = R(), col = r < .55 ? '#ffc883' : r < .85 ? '#ffeccc' : '#d2e4ff';
      const ge = e.createLinearGradient(0, y, 0, y + h); ge.addColorStop(0, col); ge.addColorStop(1, hexMul(col, .45));
      e.globalAlpha = .45 + R() * .55; e.fillStyle = ge; e.fillRect(x, y, w, h); e.globalAlpha = 1;
      c.globalAlpha = .45; c.fillStyle = col; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      m.fillStyle = MR(.45, .15); m.fillRect(x, y, w, h);
    } else if (R() < .35) {          // half-drawn blinds
      const bh = h * (.2 + R() * .5); c.fillStyle = 'rgba(190,180,165,.35)'; c.fillRect(x, y, w, bh);
    }
  };
  if (style === 'glass') {
    fillAll(c, '#aab5bf'); fillAll(m, MR(.3, .95));
    const sp = fh * .22;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * bw + 2, y = r * fh + 2, w = bw - 4, L = 16 + R() * 9;
      win(x, y, w, fh - 4 - sp, `hsl(203,32%,${L + 12}%)`, `hsl(212,38%,${L}%)`, .92);
      c.fillStyle = `hsl(212,22%,${11 + R() * 3}%)`; c.fillRect(x, y + fh - 4 - sp, w, sp); m.fillStyle = MR(.18, .85); m.fillRect(x, y + fh - 4 - sp, w, sp);
    }
  } else if (style === 'dark') {
    fillAll(c, '#6a5236'); fillAll(m, MR(.3, .95));
    const sp = fh * .18;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * bw + 2.5, y = r * fh + 2.5, w = bw - 5;
      win(x, y, w, fh - 5 - sp, '#2b3442', '#06080c', .95);
      c.fillStyle = '#11141a'; c.fillRect(x, y + fh - 5 - sp, w, sp);
    }
  } else if (style === 'white') {
    fillAll(c, '#e8e4dc'); fillAll(m, MR(.7, 0));
    for (let r = 0; r < rows; r++) {
      const ry = r * fh + fh * .38, rh = fh * .62 - 5;
      c.fillStyle = '#7f8890'; c.fillRect(0, ry, T, rh); m.fillStyle = MR(.3, .9); m.fillRect(0, ry, T, rh);
      for (let k = 0; k < cols; k++) win(k * bw + 3, ry + 2, bw - 6, rh - 4, '#6a7f93', '#232d38', .8);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, ry, T, 5);
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(0, r * fh, T, 2);
    }
  } else if (style === 'brick') {
    fillAll(c, '#b4a08d'); fillAll(m, MR(.88, 0));
    for (let y = 0; y < T; y += 4) { const off = (y / 4) % 2 ? 6 : 0; for (let x = -off; x < T; x += 12) { c.fillStyle = `hsl(${10 + R() * 9},${42 + R() * 14}%,${28 + R() * 11}%)`; c.fillRect(x, y, 11, 3); } }
    const ww = 1.3 * PXM, wh = 1.9 * PXM;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * bw + (bw - ww) / 2, y = r * fh + (fh - wh) * .42;
      c.fillStyle = '#5a2c20'; c.fillRect(x - 6, y - 9, ww + 12, 5);                 // lintel
      c.fillStyle = '#ece6dc'; c.fillRect(x - 4, y - 4, ww + 8, wh + 8);
      c.fillStyle = '#d4ccbf'; c.fillRect(x - 8, y + wh + 4, ww + 16, 6);             // sill
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 8, y + wh + 10, ww + 16, 3);
      win(x, y, ww, wh, '#5d6e80', '#1d242d', .55);
      c.fillStyle = '#ece6dc'; c.fillRect(x + ww / 2 - 1.5, y, 3, wh); c.fillRect(x, y + wh * .34, ww, 3);
    }
  } else if (style === 'rock') {
    fillAll(c, '#7a7369'); fillAll(m, MR(.95, 0));
    for (let y = 0; y < T; y += 6 + R() * 18) { c.fillStyle = `rgba(${R() < .5 ? '40,35,30' : '170,160,145'},${.12 + R() * .2})`; c.fillRect(0, y, T, 2 + R() * 6); }
    for (let i = 0; i < 14000; i++) { const v = 70 + R() * 90 | 0; c.fillStyle = `rgba(${v},${v - 6},${v - 14},.18)`; c.fillRect(R() * T, R() * T, 2 + R() * 9, 2 + R() * 5); }
    for (let i = 0; i < 60; i++) { let x = R() * T, y = R() * T; c.strokeStyle = 'rgba(25,22,20,.45)'; c.lineWidth = 1 + R() * 2; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (R() - .5) * 40; y += 10 + R() * 30; c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < 90; i++) { const x = R() * T, y = R() * T, r = 6 + R() * 26, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(70,95,45,.55)'); g.addColorStop(1, 'rgba(70,95,45,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  } else if (style === 'sand') {
    fillAll(c, '#d8b783'); fillAll(m, MR(.9, 0));
    for (let i = 0; i < 9000; i++) { c.fillStyle = R() < .5 ? 'rgba(120,80,30,.07)' : 'rgba(255,240,210,.07)'; c.fillRect(R() * T, R() * T, 2 + R() * 8, 2 + R() * 5); }
    const ww = 1.1 * PXM, wh = 1.5 * PXM;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = 'rgba(140,95,45,.25)'; c.fillRect(0, r * fh + fh - 6, T, 6);
      for (let k = 0; k < cols; k++) {
        const x = k * bw + (bw - ww) / 2, y = r * fh + (fh - wh) * .45;
        c.fillStyle = '#8a5a2c'; c.fillRect(x - 4, y - 4, ww + 8, wh + 8);
        win(x, y, ww, wh, '#4a4a48', '#18140f', .3);
        c.fillStyle = 'rgba(60,35,15,.5)'; c.fillRect(x, y, ww, 4);
      }
    }
  } else if (style === 'pastel') {
    fillAll(c, '#f1ebe0'); fillAll(m, MR(.75, 0));
    const tint = ['#a9d4cf', '#f2c4bd', '#f4dfa3', '#bcd0ec'];
    for (let r = 0; r < rows; r++) {
      const y0 = r * fh, bh = fh * .16;
      c.fillStyle = '#fbf8f2'; c.fillRect(0, y0 + fh - bh, T, bh);                     // balcony slab
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y0 + fh, T, 4);
      for (let k = 0; k < cols; k++) {
        const x = k * bw + 8, w = bw - 16, h = fh * .62, y = y0 + fh * .14;
        win(x, y, w, h, '#77909f', '#2a343c', .6);
        c.fillStyle = tint[(R() * tint.length) | 0]; if (R() < .55) c.fillRect(x - 2, y - 2, w * .22, h + 4);   // shutters
        c.fillStyle = '#ffffff'; c.fillRect(x, y + h * .5, w, 2);
      }
    }
  } else if (style === 'neon') {
    fillAll(c, '#0c0f16'); fillAll(m, MR(.25, .9));
    const sp = fh * .14;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * bw + 4, y = r * fh + 3, w = bw - 8;
      win(x, y, w, fh - 6 - sp, '#1c2a3c', '#04060a', .95);
      c.fillStyle = '#05070b'; c.fillRect(x, y + fh - 6 - sp, w, sp);
    }
    for (let k = 0; k < cols; k++) { c.fillStyle = k % 2 ? '#2ad8ff' : '#ff4fb8'; c.fillRect(k * bw, 0, 3, T); }
  } else if (style === 'stone') {
    fillAll(c, '#e2d4b8'); fillAll(m, MR(.85, 0));
    for (let y = 0; y < T; y += 16) { const off = (y / 16) % 2 ? 20 : 0; for (let x = -off; x < T; x += 40) { c.fillStyle = `hsl(${36 + R() * 6},${30 + R() * 12}%,${78 + R() * 8}%)`; c.fillRect(x + 1, y + 1, 38, 14); } }
    const ww = 1.5 * PXM, wh = 2.2 * PXM;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = k * bw + (bw - ww) / 2, y = r * fh + (fh - wh) * .6;
      c.fillStyle = '#b49e78'; c.beginPath(); c.moveTo(x - 5, y + wh + 4); c.lineTo(x - 5, y + ww / 2); c.arc(x + ww / 2, y + ww / 2, ww / 2 + 5, Math.PI, 0); c.lineTo(x + ww + 5, y + wh + 4); c.fill();
      c.save(); c.beginPath(); c.moveTo(x, y + wh); c.lineTo(x, y + ww / 2); c.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); c.lineTo(x + ww, y + wh); c.closePath(); c.clip();
      win(x, y, ww, wh, '#5a5040', '#1a1610', .3); c.restore();
      c.fillStyle = '#3a5e7a'; if (R() < .3) { c.fillRect(x - 8, y + ww / 2, 6, wh - ww / 2); c.fillRect(x + ww + 2, y + ww / 2, 6, wh - ww / 2); }
    }
  } else if (style === 'concrete') {
    fillAll(c, '#9a9994'); fillAll(m, MR(.92, 0));
    for (let y = 0; y < T; y += fh / 2) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y, T, 2); }
    for (let x = 0; x < T; x += bw) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, 0, 2, T); }
    for (let i = 0; i < 40; i++) { const x = R() * T, y = R() * T, g2 = c.createLinearGradient(0, y, 0, y + 120); g2.addColorStop(0, 'rgba(110,60,30,.25)'); g2.addColorStop(1, 'rgba(110,60,30,0)'); c.fillStyle = g2; c.fillRect(x, y, 4 + R() * 6, 120); }
    for (let r = 0; r < rows; r++) {
      const y = r * fh + fh * .3, h = fh * .34;
      c.fillStyle = '#3a3d40'; c.fillRect(0, y, T, h);
      for (let k = 0; k < cols * 2; k++) win(k * bw / 2 + 4, y + 3, bw / 2 - 8, h - 6, '#5d6a74', '#22282d', .5);
    }
  } else {   // beige stone
    fillAll(c, '#ccb38d'); fillAll(m, MR(.8, 0));
    for (let y = 0; y < T; y += 19) { c.fillStyle = 'rgba(120,95,65,.35)'; c.fillRect(0, y, T, 1.5); }
    for (let k = 0; k < cols; k++) { c.fillStyle = '#dbc7a3'; c.fillRect(k * bw, 0, 16, T); c.fillStyle = 'rgba(90,70,45,.35)'; c.fillRect(k * bw + 16, 0, 3, T); }
    const ww = 1.8 * PXM, wh = 2.3 * PXM;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = '#e2d2b3'; c.fillRect(0, r * fh, T, 8); c.fillStyle = 'rgba(70,50,30,.35)'; c.fillRect(0, r * fh + 8, T, 4);
      for (let k = 0; k < cols; k++) {
        const x = k * bw + 16 + (bw - 16 - ww) / 2, y = r * fh + (fh - wh) * .55;
        c.fillStyle = '#463b30'; c.fillRect(x - 5, y - 5, ww + 10, wh + 10);
        win(x, y, ww, wh, '#6c7e90', '#222a33', .6);
        c.fillStyle = '#463b30'; c.fillRect(x + ww / 2 - 2, y, 4, wh);
      }
    }
  }
  if (style !== 'glass' && style !== 'dark' && style !== 'neon' && style !== 'rock') {      // grime / variation
    for (let i = 0; i < 5000; i++) { c.fillStyle = R() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.04)'; c.fillRect(R() * T, R() * T, 2 + R() * 6, 2 + R() * 6); }
    const gr = c.createLinearGradient(0, 0, 0, T); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,25,10,.08)'); c.fillStyle = gr; c.fillRect(0, 0, T, T);
  }
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.25, .25); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mr = tex(M, false);
  if (style === 'neon') { // glowing vertical fins on the bay lines
    e.globalAlpha = 1; for (let k = 0; k < cols; k++) { e.fillStyle = k % 2 ? '#20e0ff' : '#ff3fb4'; e.fillRect(k * bw, 0, 3, T); }
  }
  const mat = new THREE.MeshStandardMaterial({ map: tex(C, true), emissiveMap: tex(E, true), emissive: 0xffffff, emissiveIntensity: 2.2,
    roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1, envMapIntensity: style === 'glass' || style === 'dark' ? 1.5 : 1.1 });
  // cheap ambient occlusion: facades get darker toward the street, so the canyon gains depth
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.42, 1.0, smoothstep(0.0, 42.0, vWY));\n#include <opaque_fragment>');
  };
  return mat;
}

const MATS = {};
export function getMats(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const s of Object.keys(CFG)) if (!MATS[s]) MATS[s] = facade(s, aniso);
  return MATS;
}
export const FACADE_FLOORS = s => CFG[s][0];

/* ---------------- building tiers from the facade geometry ---------------- */
function tiersOf(mesh) {
  mesh.updateMatrixWorld(true);
  const p = mesh.geometry.attributes.position, v = new THREE.Vector3(), pts = [];
  for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).clone());
  const uniq = a => [...new Set(a.map(x => Math.round(x * 100) / 100))].sort((a, b) => a - b);
  const xs = uniq(pts.map(q => q.x)), zs = uniq(pts.map(q => q.z));
  const n = Math.min(xs.length, zs.length) / 2 | 0, out = [];
  if (n < 1 || xs.length !== zs.length || xs.length % 2) {
    const b = new THREE.Box3().setFromObject(mesh); return [{ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y }];
  }
  for (let k = 0; k < n; k++) {
    const x0 = xs[k], x1 = xs[xs.length - 1 - k], z0 = zs[k], z1 = zs[zs.length - 1 - k];
    const ys = pts.filter(q => Math.abs(q.x - x0) < .02 || Math.abs(q.x - x1) < .02).map(q => q.y);
    out.push({ x0, x1, z0, z1, y0: Math.min(...ys), y1: Math.max(...ys) });
  }
  return out;
}

/* ---------------- main setup ---------------- */
export function setupGraphics(renderer, scene, cam) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.fog = new THREE.Fog(0xd98e74, 280, 1750);
  const hemi = new THREE.HemisphereLight(0xffd2b0, 0x30243c, .45); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb57a, 3.3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 10, far: 1600 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = .8;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x8f86ff, .35); rim.position.set(300, 200, 600); scene.add(rim);
  // sun / moon disc (bright enough to bloom)
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const x = sc.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fff2c8'); g.addColorStop(.5, 'rgba(255,190,110,.35)'); g.addColorStop(1, 'rgba(255,150,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const sunT = new THREE.CanvasTexture(sc); sunT.colorSpace = THREE.SRGBColorSpace;
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunT, fog: false, depthWrite: false, transparent: true }));
  scene.add(sunS);

  // weather: rain streaks + snow flakes that live around the camera
  const RN = 1800, rainPos = new Float32Array(RN * 6), rainOff = new Float32Array(RN * 3);
  for (let i = 0; i < RN; i++) { rainOff[i * 3] = (Math.random() - .5) * 140; rainOff[i * 3 + 1] = (Math.random() - .5) * 90; rainOff[i * 3 + 2] = (Math.random() - .5) * 140; }
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xc8d2e0, transparent: true, opacity: .4, fog: false }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const SN = 2600, snowPos = new Float32Array(SN * 3), snowOff = new Float32Array(SN * 3);
  for (let i = 0; i < SN * 3; i++) snowOff[i] = (Math.random() - .5) * (i % 3 === 1 ? 90 : 160);
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const fc = document.createElement('canvas'); fc.width = fc.height = 32; { const x = fc.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const snow = new THREE.Points(snowG, new THREE.PointsMaterial({ size: .7, map: new THREE.CanvasTexture(fc), transparent: true, depthWrite: false, color: 0xffffff }));
  snow.frustumCulled = false; snow.visible = false; scene.add(snow);

  // post-processing
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .45, .9);
  composer.addPass(bloom); composer.addPass(new OutputPass());
  // cinematic finish: colour grade, soft vignette, a touch of lens fringing and film grain
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, gain: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3() }, vig: { value: .55 }, ca: { value: .012 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float time,vig,ca;uniform vec3 gain,lift;varying vec2 vUv;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=vUv-.5;float r=dot(d,d);
        vec3 c=vec3(texture2D(tDiffuse,vUv+d*ca*r*4.).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-d*ca*r*4.).b);
        c=c*gain+lift*(1.-c);
        c*=1.-vig*smoothstep(.12,.62,r*1.6);
        c+=(rnd(vUv*vec2(1311.,977.)+fract(time))-.5)*.022;
        gl_FragColor=vec4(c,1.);}`
  });
  composer.addPass(grade);

  // cloud deck that marks the ceiling: two huge tiled layers that follow the camera but stay fixed in the world
  const cc = document.createElement('canvas'); cc.width = cc.height = 512; {
    const x = cc.getContext('2d'), CR = rng(11);
    for (let i = 0; i < 260; i++) { const px = CR() * 512, py = CR() * 512, r = 18 + CR() * 70, a = .05 + CR() * .12;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); } } }
  const cloudTex = [0, 1].map(() => { const t = new THREE.CanvasTexture(cc); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const clouds = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: cloudTex[i], transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 4; scene.add(m); return m; });
  let ceil = 105;

  let Q = 2, A = ATMOS.sunset, envTex = null, flash = 0, nextBolt = 5;
  const size = () => { const pr = Q >= 2 ? Math.min(devicePixelRatio, 1.75) : Q === 1 ? Math.min(devicePixelRatio, 1.3) : 1;
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); };
  const setQ = q => { const hadSh = Q >= 1; Q = q; size();
    if (hadSh !== (q >= 1)) { renderer.shadowMap.enabled = sun.castShadow = q >= 1; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); } };

  function setAtmo(name) {
    A = ATMOS[name] || ATMOS.sunset;
    SUN_DIR.copy(A.dir);
    const sky = makeSky(A);
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.background = sky;
    const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(sky).texture; pm.dispose();
    if (envTex) envTex.dispose(); envTex = env; scene.environment = env;
    scene.fog.color.set(A.fog[0]); scene.fog.near = A.fog[1]; scene.fog.far = A.fog[2];
    sun.color.set(A.sun[0]); sun.intensity = A.sun[1];
    hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); hemi.intensity = A.hemi[2];
    renderer.toneMappingExposure = A.exp; bloom.strength = A.bloom;
    grade.uniforms.gain.value.set(...A.grade[0]); grade.uniforms.lift.value.set(...A.grade[1]);
    clouds.forEach((c, i) => { c.material.color.set(A.cloud[0]).multiplyScalar(i ? 1 : .78); c.material.opacity = A.cloud[1] * (i ? .9 : .75); });
    for (const m of Object.values(MATS)) m.emissiveIntensity = A.win;
    sunS.visible = !!A.disc; if (A.disc) { sunS.material.color.setRGB(...A.disc[0]); sunS.scale.set(A.disc[1], A.disc[1], 1); }
    rain.visible = !!A.rain; snow.visible = !!A.snow;
  }
  setAtmo('sunset');

  let fAcc = 0, fN = 0, lastT = performance.now();
  return {
    sun, size, setAtmo,
    get atmo() { return A; },
    get quality() { return Q; },
    setCeil(c) { ceil = c; },
    fogDefault() { scene.fog.near = A.fog[1]; scene.fog.far = A.fog[2]; },
    follow(p) {
      sun.target.position.copy(p); sun.position.copy(p).addScaledVector(SUN_DIR, 750); sun.target.updateMatrixWorld();
      sunS.position.copy(cam.position).addScaledVector(SUN_DIR, 3300);
      const t = performance.now() / 1000;
      clouds.forEach((c, i) => { c.position.set(Math.round(cam.position.x / 40) * 40, ceil + 16 + i * 16, Math.round(cam.position.z / 40) * 40);
        cloudTex[i].offset.set(c.position.x / 400 + t * (.002 + i * .002), -c.position.z / 400 + i * .37); });
      grade.uniforms.time.value = t;
    },
    get sunSprite() { return sunS; },
    // weather + lightning; returns true on the frame a bolt strikes
    weather(dt, vel) {
      let bolt = false;
      if (A.rain) {
        const cp = cam.position;
        for (let i = 0; i < RN; i++) {
          let oy = rainOff[i * 3 + 1] - 38 * dt; if (oy < -45) oy += 90; rainOff[i * 3 + 1] = oy;
          let ox = rainOff[i * 3] - vel.x * dt * .2, oz = rainOff[i * 3 + 2] - vel.z * dt;
          if (oz < -70) oz += 140; if (oz > 70) oz -= 140; if (ox < -70) ox += 140; if (ox > 70) ox -= 140;
          rainOff[i * 3] = ox; rainOff[i * 3 + 2] = oz;
          const x = cp.x + ox, y = cp.y + oy, z = cp.z + oz, j = i * 6;
          rainPos[j] = x; rainPos[j + 1] = y; rainPos[j + 2] = z;
          rainPos[j + 3] = x + vel.x * .025; rainPos[j + 4] = y + 1.6; rainPos[j + 5] = z + vel.z * .025;
        }
        rainG.attributes.position.needsUpdate = true;
      }
      if (A.snow) {
        const cp = cam.position, t = performance.now() / 1000;
        for (let i = 0; i < SN; i++) {
          let oy = snowOff[i * 3 + 1] - 3 * dt; if (oy < -45) oy += 90; snowOff[i * 3 + 1] = oy;
          let oz = snowOff[i * 3 + 2] - vel.z * dt; if (oz < -80) oz += 160; if (oz > 80) oz -= 160; snowOff[i * 3 + 2] = oz;
          let ox = snowOff[i * 3] - vel.x * dt; if (ox < -80) ox += 160; if (ox > 80) ox -= 160; snowOff[i * 3] = ox;
          snowPos[i * 3] = cp.x + ox + Math.sin(t + i) * .6; snowPos[i * 3 + 1] = cp.y + oy; snowPos[i * 3 + 2] = cp.z + oz;
        }
        snowG.attributes.position.needsUpdate = true;
      }
      if (A.lightning) {
        nextBolt -= dt;
        if (nextBolt <= 0) { nextBolt = 4 + Math.random() * 7; flash = .35; bolt = true; }
        if (flash > 0) { flash -= dt; const f = flash > .25 || (flash > .1 && flash < .17) ? 1 : 0; hemi.intensity = A.hemi[2] + f * 3.5; renderer.toneMappingExposure = A.exp + f * .6; }
        else { hemi.intensity = A.hemi[2]; renderer.toneMappingExposure = A.exp; }
      }
      return bolt;
    },
    render(measure) {
      const now = performance.now();
      if (measure) { fAcc += now - lastT; fN++; if (fAcc > 3000) { const fps = fN * 1000 / fAcc; if (fps < 33 && Q > 0) setQ(Q - 1); fAcc = 0; fN = 0; } }
      lastT = now;
      if (Q >= 2) composer.render(); else renderer.render(scene, cam);
    }
  };
}

export function upgradeCity(city, renderer, obstacleBoxes) {
  const mats = getMats(renderer);
  const R = rng(2026);
  const parapet = [], clutter = [], tanks = [], crowns = [];
  const pCol = { glass: 0xb6c0c9, dark: 0x34343a, white: 0xf0ece4, brick: 0xb7a489, beige: 0xe0d0b0 };
  const facades = [];
  city.traverse(o => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    o.castShadow = !/Dash|Thresh|RwyCenter|RwyEdge|EdgeLight|Approach|Avenue|CrossStreet|Sidewalk|Ground|Runway/.test(o.name);
    const mn = o.material && o.material.name || '';
    const m = mn.match(/^M_Facade_(\w+)/);
    if (m) facades.push([o, m[1].toLowerCase()]);
    if (mn === 'M_Roof') { o.material = o.material.clone(); o.material.color.set(0x3a3a40); o.material.roughness = .95; }
    if (mn === 'M_Ground') o.material.color.set(0x2c2a2a);
  });
  for (const [o, s] of facades) {
    o.material = mats[s];
    // shift the pattern per building so towers don't look identical
    const uv = o.geometry.attributes.uv, du = R() * 4, dv = Math.floor(R() * CFG[s][0]) * 4 / CFG[s][0];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + du, uv.getY(i) + dv);
    uv.needsUpdate = true;
    const tiers = tiersOf(o);
    tiers.forEach((t, k) => {
      const w = t.x1 - t.x0, d = t.z1 - t.z0, cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
      parapet.push([cx, t.y1 + .55, cz, w + .8, 1.1, d + .8, pCol[s]]);
      const up = tiers[k + 1];
      const n = Math.min(9, Math.max(1, (w * d / 160) | 0));
      for (let i = 0; i < n; i++) {
        const x = t.x0 + 3 + R() * (w - 6), z = t.z0 + 3 + R() * (d - 6);
        if (up && x > up.x0 - 2 && x < up.x1 + 2 && z > up.z0 - 2 && z < up.z1 + 2) continue;
        if ((s === 'brick' || s === 'beige') && R() < .3) tanks.push([x, t.y1 + 1.1, z]);
        else clutter.push([x, t.y1 + 1.1, z, 2 + R() * 2.5, 1.2 + R() * 1.4, 2 + R() * 3]);
      }
      if (!up && t.y1 > 115 && (s === 'glass' || s === 'dark' || s === 'white'))
        crowns.push([cx, t.y1 - 2.2, cz, w + .9, 1.4, d + .9, R() < .6 ? [3, 2, 1.1] : [1.1, 2.2, 3.2]]);
    });
  }
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, list, setter, cast = true) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((a, i) => { setter(a, i, im); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = cast; im.receiveShadow = true; city.add(im); return im;
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  inst(box, new THREE.MeshStandardMaterial({ roughness: .6, metalness: .2 }), parapet, (a, i, im) => {
    dummy.position.set(a[0], a[1], a[2]); dummy.scale.set(a[3], a[4], a[5]); dummy.rotation.set(0, 0, 0); im.setColorAt(i, new THREE.Color(a[6]));
  });
  const boxB = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  inst(boxB, new THREE.MeshStandardMaterial({ color: 0x9da3a8, roughness: .5, metalness: .6 }), clutter, a => {
    dummy.position.set(a[0], a[1], a[2]); dummy.scale.set(a[3], a[4], a[5]); dummy.rotation.set(0, R() < .5 ? 0 : Math.PI / 2, 0);
  });
  inst(new THREE.CylinderGeometry(1.6, 1.6, 3.6, 12).translate(0, 3.4, 0), new THREE.MeshStandardMaterial({ color: 0x6b5442, roughness: .9 }), tanks, a => {
    dummy.position.set(a[0], a[1], a[2]); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0);
  });
  if (crowns.length) inst(box, new THREE.MeshBasicMaterial({ color: 0xffffff }), crowns, (a, i, im) => {
    dummy.position.set(a[0], a[1], a[2]); dummy.scale.set(a[3], a[4], a[5]); dummy.rotation.set(0, 0, 0); im.setColorAt(i, new THREE.Color(...a[6]));
  }, false);

  /* street lamps */
  const lamps = [], streets = [-121, -301, -481, -661, -841, -1021];
  for (let z = 15; z > -1110; z -= 36) { if (streets.some(s => Math.abs(z - s) < 14)) continue; lamps.push([-36, z, 1], [36, z, -1]); }
  inst(new THREE.CylinderGeometry(.18, .25, 9, 6).translate(0, 4.5, 0), new THREE.MeshStandardMaterial({ color: 0x2b2b30, metalness: .7, roughness: .4 }), lamps, a => {
    dummy.position.set(a[0], 0, a[1]); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0);
  }, false);
  inst(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.3) }), lamps, a => {
    dummy.position.set(a[0] + a[2] * 2.2, 8.9, a[1]); dummy.scale.set(4.4, .35, .9); dummy.rotation.set(0, 0, 0);
  }, false);

  /* distant skyline beyond the playable blocks */
  const sky = [];
  for (let i = 0; i < 320; i++) {
    const side = R() < .5 ? -1 : 1, x = side * (290 + R() * 650), z = 350 - R() * 2600;
    const h = 18 + R() ** 2 * 190, w = 18 + R() * 30, d = 18 + R() * 30; sky.push([x, z, w, h, d]);
  }
  inst(boxB, new THREE.MeshStandardMaterial({ color: 0x3a3142, roughness: .85, metalness: .1 }), sky, a => {
    dummy.position.set(a[0], 0, a[1]); dummy.scale.set(a[2], a[3], a[4]); dummy.rotation.set(0, 0, 0);
  }, false);

  /* traffic */
  const cars = [];
  for (const x of [-29, -21, -13, 13, 21, 29]) for (let i = 0; i < 12; i++) cars.push({ ax: 'z', lane: x, p: 25 - R() * 1140, dir: x < 0 ? 1 : -1, v: 9 + R() * 7, lo: -1115, hi: 25 });
  for (const s of streets) for (const off of [-5, 5]) for (let i = 0; i < 5; i++) cars.push({ ax: 'x', lane: s + off, p: -270 + R() * 540, dir: off < 0 ? 1 : -1, v: 8 + R() * 6, lo: -270, hi: 270 });
  const palette = [0xf2f2f2, 0x1d1d22, 0x8a8f96, 0xb3262b, 0x24477a, 0xd9b21d, 0x3e5e46, 0xe8e2d6];
  const fleet = hasVehicles() ? makeFleet(cars.length, R, i => palette[i % palette.length]) : null;
  if (fleet) city.add(fleet.group);
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.45, 4.6).translate(0, .85, 0), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .6 }), cars.length);
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .3, .12), new THREE.MeshBasicMaterial(), cars.length * 2);
  cars.forEach((c, i) => { bodies.setColorAt(i, new THREE.Color(palette[i % palette.length])); lights.setColorAt(i * 2, new THREE.Color(3.5, 3.3, 2.8)); lights.setColorAt(i * 2 + 1, new THREE.Color(3.2, .25, .15)); });
  if (!fleet) city.add(bodies, lights);
  const tv = new THREE.Vector3(), hv = new THREE.Vector3();
  const updateCars = dt => {
    cars.forEach((c, i) => {
      c.p += c.dir * c.v * dt; if (c.p < c.lo) c.p = c.hi; if (c.p > c.hi) c.p = c.lo;
      c.ax === 'z' ? (tv.set(c.lane, 0, c.p), hv.set(0, 0, c.dir)) : (tv.set(c.p, 0, c.lane), hv.set(c.dir, 0, 0));
      const hidden = obstacleBoxes.some(b => tv.x > b.min.x - 3 && tv.x < b.max.x + 3 && tv.z > b.min.z - 4 && tv.z < b.max.z + 4);
      const sc = hidden ? 0 : 1, yaw = Math.atan2(hv.x, hv.z);
      if (fleet) { fleet.set(i, tv.x, tv.z, yaw, !hidden); return; }
      dummy.position.copy(tv); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.copy(tv).addScaledVector(hv, 2.32).setY(.9); dummy.updateMatrix(); lights.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.copy(tv).addScaledVector(hv, -2.32).setY(.95); dummy.updateMatrix(); lights.setMatrixAt(i * 2 + 1, dummy.matrix);
    });
    if (fleet) fleet.commit(); else bodies.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true;
  };
  updateCars(0);
  return { update: updateCars };
}
