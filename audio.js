// Procedural sound for Emergency Landing – no audio files, everything is synthesised with Web Audio.
export class Sound {
  constructor() { this.ctx = null; this.on = true; this.alarmPhase = 0; this.mood = 'sunset'; this.step = 0; this.nextT = 0; }

  // must be called from a tap / click
  start() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // play even with the iPhone silent switch on
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.on ? .9 : 0;
      const comp = c.createDynamicsCompressor(); this.master.connect(comp).connect(c.destination);
      // shared white noise
      const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      // engine: two detuned saws through a low-pass + a turbine whine
      this.engF = c.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.Q.value = 2;
      this.engG = c.createGain(); this.engG.gain.value = 0;
      this.saw1 = c.createOscillator(); this.saw1.type = 'sawtooth';
      this.saw2 = c.createOscillator(); this.saw2.type = 'sawtooth'; this.saw2.detune.value = 14;
      this.saw1.connect(this.engF); this.saw2.connect(this.engF); this.engF.connect(this.engG).connect(this.master);
      this.whine = c.createOscillator(); this.whine.type = 'sine'; this.whineG = c.createGain(); this.whineG.gain.value = 0;
      this.whine.connect(this.whineG).connect(this.master);
      // damaged engine sputter (noise, gated randomly)
      this.sput = this.noise(); this.sputF = c.createBiquadFilter(); this.sputF.type = 'bandpass'; this.sputF.frequency.value = 600; this.sputF.Q.value = .8;
      this.sputG = c.createGain(); this.sputG.gain.value = 0; this.sput.connect(this.sputF).connect(this.sputG).connect(this.master);
      // wind
      this.wind = this.noise(); this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass';
      this.windG = c.createGain(); this.windG.gain.value = 0; this.wind.connect(this.windF).connect(this.windG).connect(this.master);
      // runway rumble
      this.rum = this.noise(); this.rumF = c.createBiquadFilter(); this.rumF.type = 'lowpass'; this.rumF.frequency.value = 180;
      this.rumG = c.createGain(); this.rumG.gain.value = 0; this.rum.connect(this.rumF).connect(this.rumG).connect(this.master);
      // rain on the fuselage
      this.rain = this.noise(); this.rainF = c.createBiquadFilter(); this.rainF.type = 'highpass'; this.rainF.frequency.value = 1200;
      this.rainG = c.createGain(); this.rainG.gain.value = 0; this.rain.connect(this.rainF).connect(this.rainG).connect(this.master);
      // cockpit alarm voice
      this.al = c.createOscillator(); this.al.type = 'square'; this.alF = c.createBiquadFilter(); this.alF.type = 'lowpass'; this.alF.frequency.value = 2400;
      this.alG = c.createGain(); this.alG.gain.value = 0; this.al.connect(this.alF).connect(this.alG).connect(this.master);
      // music bus: soft and under the effects
      this.mus = c.createGain(); this.mus.gain.value = .5; const mf = c.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 5200;
      const dl = c.createDelay(); dl.delayTime.value = .32; const fb = c.createGain(); fb.gain.value = .28; const wet = c.createGain(); wet.gain.value = .22;
      this.mus.connect(mf).connect(this.master); mf.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(this.master);
      for (const o of [this.saw1, this.saw2, this.whine, this.sput, this.wind, this.rum, this.rain, this.al]) o.start();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  noise() { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.loopStart = Math.random(); return s; }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? .9 : 0, this.ctx.currentTime, .05); }

  // called every frame. s = {engine:0..1 throttle, speed m/s, running, rolling, alarm:'gear'|'stall'|'pull'|'ceil'|''}
  update(dt, s) {
    const c = this.ctx; if (!c) return;
    this.music(); const t = c.currentTime, k = .08;
    const run = s.running ? 1 : 0, thr = s.fuel > 0 ? s.engine : 0;
    const f = 42 + thr * 38 + s.speed * .25;
    this.saw1.frequency.setTargetAtTime(f, t, .2); this.saw2.frequency.setTargetAtTime(f * 1.5, t, .2);
    this.engF.frequency.setTargetAtTime(260 + thr * 1300, t, .2);
    this.engG.gain.setTargetAtTime(run * (.05 + thr * .13), t, k);
    this.whine.frequency.setTargetAtTime(1500 + thr * 1700, t, .3);
    this.whineG.gain.setTargetAtTime(run * (.006 + thr * .018), t, k);
    // the burning left engine coughs now and then
    const cough = run && Math.random() < dt * 3 ? .25 + Math.random() * .25 : 0;
    if (cough) { this.sputG.gain.cancelScheduledValues(t); this.sputG.gain.setValueAtTime(cough, t); this.sputG.gain.setTargetAtTime(0, t + .04, .06); }
    const sp = Math.max(0, s.speed);
    this.windF.frequency.setTargetAtTime(300 + sp * 22, t, .2);
    this.windG.gain.setTargetAtTime((s.running || s.rolling) ? Math.min(.35, (sp / 70) ** 2 * .32) : 0, t, k);
    this.rainG.gain.setTargetAtTime(s.rain ? .09 : 0, t, .3);
    this.rumG.gain.setTargetAtTime(s.rolling ? Math.min(.6, sp / 60) : 0, t, .05);
    // alarms: each with its own pitch and rhythm
    this.alarmPhase += dt;
    let g = 0, fr = 800; const ph = this.alarmPhase;
    switch (s.alarm) {
      case 'pull': fr = 1050; g = (ph * 5 % 1) < .55 ? .09 : 0; break;            // fast beeps
      case 'stall': fr = 320; g = (ph * 14 % 1) < .4 ? .11 : 0; break;            // stick-shaker clatter
      case 'gear': fr = 620; g = (ph * 1.6 % 1) < .7 ? .07 : 0; break;            // gear horn
      case 'ceil': fr = (ph * 1.2 % 1) < .25 ? 880 : 660; g = (ph * 1.2 % 1) < .5 ? .06 : 0; break; // two-tone chime
      case 'fuel': fr = 500; g = (ph * .8 % 1) < .18 ? .07 : 0; break;
    }
    this.al.frequency.setValueAtTime(fr, t);
    this.alG.gain.setTargetAtTime(g, t, .008);
    if (!s.alarm) this.alarmPhase = 0;
  }

  /* ---------- music: a small generative score per mood ---------- */
  setMusic(mood) { if (mood !== this.mood) { this.mood = mood; this.step = 0; } }
  music() {
    const c = this.ctx; if (!c || !this.mus) return;
    const M = MOODS[this.mood] || MOODS.sunset, spb = 60 / M.bpm / 4;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + .05;
    while (this.nextT < c.currentTime + .25) {
      const st = this.step % 64, bar = (this.step / 16 | 0) % M.prog.length, ch = M.prog[bar], t = this.nextT;
      if (st % 16 === 0) for (const n of ch) this.voice(n, t, spb * 16, M.pad, .045);            // pad chord
      if (st % 4 === 0) this.voice(ch[0] - 12, t, spb * 3, 'sine', .11);                           // bass
      if (M.arp && st % M.arp === 0) { const n = ch[(this.step / M.arp | 0) % ch.length] + 12; this.voice(n, t, spb * 1.6, 'triangle', .04); }
      if (M.kick && st % 8 === 0) this.kick(t);
      if (M.hat && st % 2 === 1) this.hat(t);
      this.step++; this.nextT += spb;
    }
  }
  voice(midi, t, dur, type, g) {
    const c = this.ctx, o = c.createOscillator(), e = c.createGain(), f = 440 * 2 ** ((midi - 69) / 12);
    o.type = type; o.frequency.value = f; if (type === 'sawtooth') o.detune.value = (Math.random() - .5) * 12;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = type === 'sawtooth' ? 900 : 4000;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + Math.min(.6, dur * .3)); e.gain.setTargetAtTime(0, t + dur * .7, dur * .25);
    o.connect(lp).connect(e).connect(this.mus); o.start(t); o.stop(t + dur * 1.6);
  }
  kick(t) { const c = this.ctx, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .18);
    e.gain.setValueAtTime(.35, t); e.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(e).connect(this.mus); o.start(t); o.stop(t + .32); }
  hat(t) { const c = this.ctx, n = this.noise(), f = c.createBiquadFilter(), e = c.createGain(); f.type = 'highpass'; f.frequency.value = 7000;
    e.gain.setValueAtTime(.05, t); e.gain.exponentialRampToValueAtTime(.001, t + .05); n.connect(f).connect(e).connect(this.mus); n.start(t); n.stop(t + .06); }

  /* ---------- one-shots ---------- */
  burst({ dur = .5, f0 = 1000, f1 = 300, q = 1, gain = .4, type = 'bandpass', pan = 0, at = 0 }) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const n = this.noise(), fl = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null;
    fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.05, dur * .2)); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    n.connect(fl).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(this.master); } else g.connect(this.master);
    n.start(t); n.stop(t + dur + .05);
  }
  tone({ f0 = 440, f1 = f0, dur = .3, gain = .2, type = 'sine', at = 0 }) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + .05);
  }
  whoosh(pan) { this.burst({ dur: .7, f0: 2200, f1: 260, q: 1.4, gain: .55, pan: Math.max(-1, Math.min(1, pan)) }); }
  gear(down) { this.tone({ f0: 130, f1: 95, dur: 1.4, gain: .05, type: 'sawtooth' }); this.tone({ f0: 70, f1: 40, dur: .25, gain: .35, at: 1.35 }); this.burst({ dur: .15, f0: 400, f1: 200, gain: .3, at: 1.35, type: 'lowpass' }); }
  touchdown(k) {
    this.tone({ f0: 90, f1: 35, dur: .45, gain: .5 + k * .4 });
    this.burst({ dur: .6, f0: 2800, f1: 1800, q: 9, gain: .25 });
    this.burst({ dur: .35, f0: 3300, f1: 2200, q: 9, gain: .18, at: .18 });
  }
  crash() {
    this.burst({ dur: .12, f0: 7000, f1: 2500, q: 1, gain: .9 });                              // the crack of the impact
    this.burst({ dur: 3.4, f0: 3200, f1: 45, q: .5, gain: 1, type: 'lowpass' });               // the blast
    this.tone({ f0: 85, f1: 22, dur: 2.2, gain: 1 });
    this.tone({ f0: 42, f1: 18, dur: 3, gain: .7, at: .05 });                                   // deep rumble
    this.burst({ dur: 1.6, f0: 5000, f1: 1200, q: 2, gain: .3, at: .1 });                      // tearing metal
    this.burst({ dur: 4.5, f0: 900, f1: 300, q: .6, gain: .22, type: 'lowpass', at: .9 });     // fire roar afterwards
  }
  boom(k = .6) {
    this.burst({ dur: 1.6, f0: 2200, f1: 50, q: .5, gain: .5 + k * .5, type: 'lowpass' });
    this.tone({ f0: 70, f1: 24, dur: 1.2, gain: .5 + k * .5 });
  }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone({ f0: f, dur: .5, gain: .12, type: 'triangle', at: .9 + i * .13 })); }
  thunder() {
    const d = .3 + Math.random() * 1.2;   // light first, sound a moment later
    this.burst({ dur: .5, f0: 4000, f1: 800, q: .7, gain: .5, type: 'lowpass', at: d });
    this.burst({ dur: 3.2, f0: 600, f1: 40, q: .4, gain: .9, type: 'lowpass', at: d + .1 });
    this.tone({ f0: 45, f1: 28, dur: 2.5, gain: .5, at: d + .15 });
  }
  ring() { this.tone({ f0: 988, dur: .12, gain: .1, type: 'triangle' }); this.tone({ f0: 1480, dur: .25, gain: .1, type: 'triangle', at: .07 }); }
  achieve() { [784, 988, 1175, 1568].forEach((f, i) => this.tone({ f0: f, dur: .35, gain: .09, type: 'triangle', at: i * .09 })); }
  // cabin chime before the captain speaks
  chime() { this.tone({ f0: 784, dur: .9, gain: .12, type: 'sine' }); this.tone({ f0: 587, dur: 1.3, gain: .12, type: 'sine', at: .45 }); }
  // passengers: a crowd "oooh" – several voices through vowel formants
  gasp(k = 1) {
    const c = this.ctx; if (!c) return; const t0 = c.currentTime;
    for (let i = 0; i < 7; i++) {
      const t = t0 + Math.random() * .12, o = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(), base = 170 + Math.random() * 190;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 1.25, t); o.frequency.exponentialRampToValueAtTime(base * .8, t + 1.1);
      f1.type = 'bandpass'; f1.frequency.value = 420 + Math.random() * 90; f1.Q.value = 6; f2.type = 'bandpass'; f2.frequency.value = 820 + Math.random() * 120; f2.Q.value = 7;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * k, t + .12); g.gain.exponentialRampToValueAtTime(.001, t + 1.2);
      o.connect(f1).connect(g); o.connect(f2).connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.3);
    }
  }
  // passengers clapping (and whistling on a perfect landing)
  applause(k = 1, cheer = false) {
    const c = this.ctx; if (!c) return; const t0 = c.currentTime + .25, dur = 2.8 + k * 1.6, n = Math.round(60 + k * 160);
    for (let i = 0; i < n; i++) {
      const at = Math.random() * dur, fade = Math.min(1, (dur - at) / 1.2) * Math.min(1, at / .4);
      this.burst({ dur: .05 + Math.random() * .04, f0: 1400 + Math.random() * 1600, f1: 900 + Math.random() * 600, q: 1.2, gain: (.06 + Math.random() * .08) * fade, pan: Math.random() * 1.6 - .8, at: .25 + at });
    }
    if (cheer) for (let i = 0; i < 3; i++) { const at = .5 + i * .7 + Math.random() * .3, f = 1800 + Math.random() * 600; this.tone({ f0: f, f1: f * 1.5, dur: .35, gain: .05, at }); this.tone({ f0: f * 1.5, f1: f * .9, dur: .4, gain: .05, at: at + .35 }); }
  }
  coin() { this.tone({ f0: 1320, dur: .08, gain: .08, type: 'square' }); this.tone({ f0: 1760, dur: .18, gain: .08, type: 'square', at: .06 }); }
  radio() { this.burst({ dur: .18, f0: 2200, f1: 1600, q: 3, gain: .12 }); this.burst({ dur: .12, f0: 1800, f1: 1400, q: 3, gain: .08, at: .2 }); }
  alarmOnce() { [0, .25, .5].forEach(a => { this.tone({ f0: 880, dur: .12, gain: .12, type: 'square', at: a }); this.tone({ f0: 660, dur: .1, gain: .1, type: 'square', at: a + .12 }); }); }
  click() { this.tone({ f0: 1200, f1: 900, dur: .06, gain: .06, type: 'square' }); }
}

// chords as MIDI notes; each mood has its own tempo, sound and groove
const MOODS = {
  sunset: { bpm: 84, pad: 'sawtooth', arp: 2, prog: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]] },
  day: { bpm: 104, pad: 'triangle', arp: 2, kick: 1, prog: [[43, 50, 55, 59], [38, 45, 50, 54], [40, 47, 52, 55], [36, 43, 48, 52]] },
  night: { bpm: 76, pad: 'sawtooth', arp: 3, prog: [[45, 52, 55, 60, 64], [41, 48, 52, 57], [38, 45, 48, 53], [40, 47, 50, 56]] },
  storm: { bpm: 120, pad: 'sawtooth', arp: 1, kick: 1, hat: 1, prog: [[38, 45, 50, 53], [34, 41, 46, 50], [31, 38, 43, 46], [33, 40, 45, 49]] },
  snow: { bpm: 70, pad: 'triangle', arp: 4, prog: [[41, 48, 52, 57, 64], [36, 43, 47, 52, 59], [38, 45, 48, 53, 60], [43, 50, 53, 58]] }
};
