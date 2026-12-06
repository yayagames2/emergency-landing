// Animated title art: the painted poster comes alive – left engine catches fire, smoke trails, the right fan spins,
// beacon and strobes blink, runway lights run, city windows twinkle. Everything is drawn in the poster's own pixels (852×1846).
const IW = 852, IH = 1846;
const ENG_L = { x: 150, y: 1028, rx: 64, ry: 64 }, ENG_R = { x: 762, y: 1052, rx: 44, ry: 48 };
const BEACON = { x: 472, y: 759 }, STROBE = { x: 836, y: 822 };
const RWY = [[676, 806], [681, 788], [686, 770], [690, 753], [694, 738]];
const RIM = [[62, 990], [70, 962], [86, 940], [108, 925], [134, 916], [160, 914], [186, 918], [206, 930]];

function sprite(stops, r = 64) {
  const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d');
  const gr = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(s => gr.addColorStop(s[0], s[1]));
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c;
}

export function createTitle(canvas, src, opts = {}) {
  const ctx = canvas.getContext('2d');
  const img = new Image(); let ready = false, running = false, raf = 0, t0 = 0, last = 0;
  const FIRE = sprite([[0, 'rgba(255,250,220,1)'], [.25, 'rgba(255,200,80,.95)'], [.55, 'rgba(255,110,20,.55)'], [1, 'rgba(200,30,0,0)']]);
  const SMOKE = sprite([[0, 'rgba(30,28,36,.92)'], [.45, 'rgba(34,32,42,.55)'], [1, 'rgba(34,32,42,0)']]);
  const GLOW = sprite([[0, 'rgba(255,255,255,1)'], [.2, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
  const RED = sprite([[0, 'rgba(255,240,230,1)'], [.15, 'rgba(255,60,50,.9)'], [1, 'rgba(255,0,0,0)']]);
  const ORG = sprite([[0, 'rgba(255,150,50,.9)'], [1, 'rgba(255,80,0,0)']]);
  const MINT = sprite([[0, 'rgba(220,255,245,1)'], [.3, 'rgba(90,255,210,.6)'], [1, 'rgba(60,255,200,0)']]);
  let fanR = null, fanL = null, twinkle = [];
  const parts = [], smoke = [];
  let W = 0, H = 0, dpr = 1, S = 1, OX = 0, OY = 0, shake = 0, back = null;

  img.onload = () => {
    ready = true;
    const crop = (e) => { const c = document.createElement('canvas'); c.width = e.rx * 2; c.height = e.ry * 2;
      c.getContext('2d').drawImage(img, e.x - e.rx, e.y - e.ry, e.rx * 2, e.ry * 2, 0, 0, e.rx * 2, e.ry * 2); return c; };
    fanR = crop(ENG_R); fanL = crop(ENG_L);
    // find warm lit windows in the city to twinkle
    try {
      const c = document.createElement('canvas'); c.width = IW; c.height = 600; const g = c.getContext('2d');
      g.drawImage(img, 0, 300, IW, 600, 0, 0, IW, 600); const d = g.getImageData(0, 0, IW, 600).data, cand = [];
      for (let y = 0; y < 600; y += 3) for (let x = 0; x < IW; x += 3) { const i = (y * IW + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
        if (r > 225 && gg > 160 && b < 170 && !(x > 40 && x < 560 && y + 300 > 820)) cand.push([x, y + 300]); }
      for (let i = 0; i < 70 && cand.length; i++) { const k = Math.random() * cand.length | 0; twinkle.push({ p: cand.splice(k, 1)[0], ph: Math.random() * 9, sp: .6 + Math.random() * 1.6 }); }
    } catch (e) {}
    resize();
  };
  img.src = src;

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    S = Math.max(W / IW, H / IH); OX = (W - IW * S) / 2;
    back = null;
    if (opts.region) { const R = opts.region; S = W / R.w; OX = -R.x * S; OY = -R.y * S; return; }
    if (W > H * 1.05) {                                                        // landscape: poster fits the height on the right
      S = H / 1420; OX = W - IW * S - W * .02; OY = 30;
      back = document.createElement('canvas'); back.width = Math.round(W / 4); back.height = Math.round(H / 4); const g = back.getContext('2d');
      const s2 = Math.max(back.width / IW, back.height / 1400); g.filter = 'blur(6px) brightness(.55) saturate(1.2)';
      g.drawImage(img, (back.width - IW * s2) / 2, (back.height - 1400 * s2) / 2, IW * s2, IH * s2);
    } else OY = Math.min(0, Math.max((H - IH * S) * .28, 66 - 178 * S));   // keep the logo clear of the top bar on short phones                                            // portrait: keep the logo and the plane
  }
  addEventListener('resize', () => ready && resize());

  const rnd = (a, b) => a + Math.random() * (b - a);
  function emitFire(k) {
    const r = RIM[Math.random() * RIM.length | 0];
    parts.push({ x: r[0] + rnd(-6, 6), y: r[1] + rnd(-6, 6), vx: rnd(-130, -40) * k, vy: rnd(-170, -70) * k, a: 0, life: rnd(.55, 1.05), s0: rnd(22, 34), s1: rnd(70, 115) * (.6 + k * .4) });
  }
  function emitSmoke(big) {
    smoke.push({ x: rnd(60, 150), y: rnd(870, 925), vx: rnd(-75, -40), vy: rnd(-110, -70), a: 0, life: rnd(3.2, 4.8), s0: big ? 80 : 50, s1: rnd(190, 300) });
  }

  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0;
    if (!ready || !W) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const t = (now - t0) / 1000;
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize();
    // timeline: calm → bang → burning (with flare-ups)
    const IGN = 1.4, fireK = t < IGN ? 0 : Math.min(1, (t - IGN) / 1.6), flare = 1 + .35 * Math.max(0, Math.sin(t * 1.3) * Math.sin(t * 3.1));
    if (t >= IGN && t - dt < IGN) { shake = 1; for (let i = 0; i < 26; i++) emitFire(1.6); for (let i = 0; i < 5; i++) emitSmoke(true);
      for (let i = 0; i < 24; i++) parts.push({ x: 150, y: 960, vx: rnd(-260, 120), vy: rnd(-260, 60), a: 0, life: rnd(.3, .7), s0: 5, s1: 3, spark: 1 }); }
    if (fireK > 0) { const n = (fireK * 95 * flare) * dt; for (let i = 0; i < n + (Math.random() < n % 1 ? 1 : 0); i++) emitFire(fireK);
      if (Math.random() < dt * 14 * fireK) emitSmoke(false);
      if (Math.random() < dt * .8) for (let i = 0; i < 6; i++) parts.push({ x: rnd(70, 200), y: rnd(915, 960), vx: rnd(-200, 40), vy: rnd(-220, -60), a: 0, life: rnd(.4, .8), s0: 4, s1: 2, spark: 1 }); }
    shake = Math.max(0, shake - dt * 2.2);

    // gentle drift, like a slow camera move
    const still = !!opts.region, z = still ? 1 : 1.02 + .012 * Math.sin(t * .23), px = still ? 0 : 6 * Math.sin(t * .17), py = still ? 0 : 5 * Math.sin(t * .21 + 1);
    const sh = shake * shake * 7, sx = (Math.random() - .5) * sh, sy = (Math.random() - .5) * sh;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#121a38'; ctx.fillRect(0, 0, W, H); if (back) ctx.drawImage(back, 0, 0, W, H);
    const k = S * z, cx = IW / 2, cy = 950;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (OX + cx * S - cx * k + px + sx), dpr * (OY + cy * S - cy * k + py + sy));
    ctx.drawImage(img, 0, 0);

    // city windows twinkle
    ctx.globalCompositeOperation = 'lighter';
    for (const w of twinkle) { const a = Math.max(0, Math.sin(t * w.sp + w.ph)); if (a < .55) continue; ctx.globalAlpha = (a - .55) * 1.6; ctx.drawImage(ORG, w.p[0] - 7, w.p[1] - 7, 14, 14); }
    // runway: edge lights shimmer + a running "rabbit" toward the far end
    const rb = (t * 2.2) % 1.6;
    RWY.forEach((p, i) => { const d = rb - i * .14; if (d < 0 || d > .14) return; ctx.globalAlpha = 1 - d / .14; ctx.drawImage(GLOW, p[0] - 12, p[1] - 12, 24, 24); });
    ctx.globalAlpha = .35 + .25 * Math.sin(t * 7); ctx.drawImage(MINT, 640, 760, 26, 26); ctx.drawImage(MINT, 748, 760, 26, 26);

    ctx.globalCompositeOperation = 'source-over';
    // right engine fan spinning (a little motion blur)
    if (fanR) { const e = ENG_R; ctx.save(); ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx - 3, e.ry - 3, 0, 0, Math.PI * 2); ctx.clip();
      for (let j = 0; j < 3; j++) { ctx.globalAlpha = j ? .35 : 1; ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, e.ry / e.rx); ctx.rotate(t * 5.5 - j * .09); ctx.scale(1, e.rx / e.ry); ctx.drawImage(fanR, -e.rx, -e.ry); ctx.restore(); }
      ctx.restore(); ctx.globalAlpha = 1; }
    // left engine windmills slowly, then glows from inside
    if (fanL) { const e = ENG_L; ctx.save(); ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx - 4, e.ry - 4, 0, 0, Math.PI * 2); ctx.clip();
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(t * (fireK ? .7 : 5.5)); ctx.drawImage(fanL, -e.rx, -e.ry); ctx.restore();
      if (fireK) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fireK * (.45 + .3 * Math.random()) * flare; ctx.drawImage(FIRE, e.x - 70, e.y - 76, 140, 140); }
      ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }

    // smoke (behind the flames)
    for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.a += dt; const q = p.a / p.life; if (q >= 1) { smoke.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx -= 6 * dt; const s = p.s0 + (p.s1 - p.s0) * q;
      ctx.globalAlpha = Math.min(1, q * 5) * (1 - q) * .9; ctx.drawImage(SMOKE, p.x - s / 2, p.y - s / 2, s, s); }
    // flames + sparks
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.a += dt; const q = p.a / p.life; if (q >= 1) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.spark) { p.vy += 380 * dt; ctx.globalAlpha = 1 - q; ctx.drawImage(GLOW, p.x - 4, p.y - 4, 8, 8); continue; }
      p.vx *= 1 - dt * .8; const s = p.s0 + (p.s1 - p.s0) * Math.sin(q * Math.PI * .7); ctx.globalAlpha = (1 - q) * .85; ctx.drawImage(FIRE, p.x - s / 2, p.y - s / 2, s, s); }
    // firelight spilling onto the wing and fuselage
    if (fireK) { ctx.globalAlpha = fireK * (.16 + .08 * Math.random()) * flare; ctx.drawImage(ORG, -110, 720, 520, 420); }
    if (t >= IGN && t < IGN + .35) { ctx.globalAlpha = 1 - (t - IGN) / .35; ctx.drawImage(FIRE, 20, 860, 260, 260); }
    // red beacon and white wingtip strobe
    const bc = (t % 1.1) / 1.1; ctx.globalAlpha = bc < .18 ? 1 - bc / .18 : 0; if (ctx.globalAlpha) ctx.drawImage(RED, BEACON.x - 50, BEACON.y - 50, 100, 100);
    const st = t % 1.6; ctx.globalAlpha = st < .06 || (st > .16 && st < .22) ? 1 : 0; if (ctx.globalAlpha) ctx.drawImage(GLOW, STROBE.x - 40, STROBE.y - 40, 80, 80);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (back) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const x = OX, g = ctx.createLinearGradient(x - 60, 0, x + 70, 0);
      g.addColorStop(0, 'rgba(16,18,44,0)'); g.addColorStop(.45, 'rgba(16,18,44,.75)'); g.addColorStop(1, 'rgba(16,18,44,0)'); ctx.fillStyle = g; ctx.fillRect(x - 60, 0, 130, H); }
  }

  return {
    start() { if (running) return; running = true; t0 = last = performance.now(); parts.length = smoke.length = 0; raf = requestAnimationFrame(frame); },
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    get running() { return running; }
  };
}
