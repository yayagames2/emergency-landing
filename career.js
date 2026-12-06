// Pilot career: experience levels and ranks, daily missions with a streak, and a flight logbook – stored in this browser.
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export const RANKS = [
  [1, 'צוער', 0], [3, 'חניך טיסה', 1], [5, 'טייס משנה', 1], [8, 'טייס', 2], [12, 'קפטן', 3],
  [17, 'קפטן בכיר', 3], [23, 'מפקד טייסת', 4], [30, 'אגדת שמיים', 4]
];
export const xpNeed = lv => 220 + (lv - 1) * 90;            // XP needed to go from level lv to lv+1
export const rankOf = lv => RANKS.filter(r => lv >= r[0]).pop();
export const nextRank = lv => RANKS.find(r => r[0] > lv);
export const PAX = { liner: 180, jet: 9, cargo: 3 };        // people on board, for the logbook

// epaulette with 1–4 gold stripes (by rank) and wings
export function insignia(lv, cls = '') {
  const s = rankOf(lv)[2] + 1;
  let bars = '';
  for (let i = 0; i < s; i++) bars += `<rect x="10" y="${34 - i * 7}" width="44" height="4" rx="1" fill="#ffc93c"/>`;
  return `<svg class="ins ${cls}" viewBox="0 0 64 48" aria-hidden="true"><rect x="6" y="${36 - s * 7 - 4}" width="52" height="${s * 7 + 10}" rx="5" fill="#141c38" stroke="#ffc93c66"/>${bars}<path d="M32 3l2.4 5.6 6-.6-4.6 4 1.6 5.8L32 14.6 26.6 17.8l1.6-5.8-4.6-4 6 .6z" fill="#ffe08a"/></svg>`;
}

// mission pool: each test reads the flight record r and returns progress to add
const POOL = [
  { id: 'land3', t: 'בצע 3 נחיתות', n: 3, xp: 120, c: 60, f: r => r.win ? 1 : 0 },
  { id: 'rings12', t: 'אסוף 12 טבעות', n: 12, xp: 120, c: 60, f: r => r.rings },
  { id: 'soft', t: 'נחיתה רכה – פחות מ־2 מ׳ לשנייה', n: 1, xp: 150, c: 80, f: r => r.win && r.sink < 2 ? 1 : 0 },
  { id: 'center', t: 'נחת פחות מ־2 מ׳ מקו האמצע', n: 1, xp: 150, c: 80, f: r => r.win && r.off < 2 ? 1 : 0 },
  { id: 'fuel', t: 'נחת עם יותר מ־40% דלק', n: 1, xp: 120, c: 70, f: r => r.win && r.fuel > 40 ? 1 : 0 },
  { id: 'emg2', t: 'טפל ב־2 תקלות חירום', n: 2, xp: 160, c: 90, f: r => r.handled },
  { id: 'random', t: 'נחת בעיר אקראית', n: 1, xp: 120, c: 70, f: r => r.win && r.random ? 1 : 0 },
  { id: 'three', t: 'קבל 3 כוכבים בשלב', n: 1, xp: 180, c: 100, f: r => r.win && r.stars === 3 ? 1 : 0 },
  { id: 'dark', t: 'נחת בלילה או בסערה', n: 1, xp: 150, c: 80, f: r => r.win && (r.night || r.storm) ? 1 : 0 },
  { id: 'chk', t: 'השלם את רשימת התיוג ונחת', n: 1, xp: 130, c: 70, f: r => r.win && r.chk ? 1 : 0 },
  { id: 'km', t: 'טוס 12 ק״מ בסך הכול', n: 12, xp: 120, c: 60, f: r => r.dist / 1000 },
  { id: 'nocrash', t: '2 נחיתות ברצף בלי התרסקות', n: 2, xp: 160, c: 90, f: r => r.win ? 1 : -99 }
];
export const BONUS = { xp: 250, c: 150 };                  // for finishing all three missions of the day

const today = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
function hash(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
function pickMissions(day) {
  let h = hash('el' + day); const pool = POOL.slice(), out = [];
  while (out.length < 3) { h = Math.imul(h ^ (h >>> 13), 1103515245) + 12345 >>> 0; out.push(pool.splice(h % pool.length, 1)[0].id); }
  return out.map(id => ({ id, p: 0, done: false }));
}
const LOG0 = { flights: 0, landings: 0, crashes: 0, soft: null, center: null, handled: 0, rings: 0, dist: 0, time: 0, pax: 0, three: 0 };

export const career = {
  xp: load('el_xp', 0), lv: load('el_lv', 1),
  log: Object.assign({}, LOG0, load('el_log', {})),
  day: load('el_day', null), streak: load('el_streak', 0), lastFull: load('el_lastFull', null),
  get missions() {
    const d = today();
    if (!this.day || this.day.d !== d) { this.day = { d, m: pickMissions(d), bonus: false }; save('el_day', this.day); }
    return this.day.m.map(m => Object.assign({}, POOL.find(p => p.id === m.id), m));
  },
  // time until new missions, as h:mm
  resetIn() { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n, h = Math.floor(t / 36e5), m = Math.floor(t / 6e4) % 60; return h + ':' + String(m).padStart(2, '0'); },
  open() { return this.missions.filter(m => !m.done).length; },
  // call once at the end of every flight; returns what changed for the end screen
  record(r) {
    const L = this.log, out = { xp: 0, coins: 0, done: [], bonus: false, from: { lv: this.lv, xp: this.xp }, levels: [] };
    L.flights++; L.rings += r.rings; L.dist += r.dist; L.time += r.time; L.handled += r.handled;
    if (r.win) {
      L.landings++; L.pax += PAX[r.plane] || 0; if (r.stars === 3) L.three++;
      if (L.soft == null || r.sink < L.soft) L.soft = +r.sink.toFixed(2);
      if (L.center == null || r.off < L.center) L.center = +r.off.toFixed(2);
    } else L.crashes++;
    save('el_log', L);
    out.xp = r.win ? 100 + r.stars * 40 + r.rings * 8 + r.handled * 40 + (r.chk ? 20 : 0) : 15 + r.rings * 4 + r.handled * 20;
    this.missions;                                          // make sure today's missions exist
    for (const m of this.day.m) {
      if (m.done) continue;
      const def = POOL.find(p => p.id === m.id), add = def.f(r);
      m.p = add < 0 ? 0 : Math.min(def.n, m.p + add);
      if (m.p >= def.n - 1e-9) { m.done = true; out.done.push(def); out.xp += def.xp; out.coins += def.c; }
    }
    if (!this.day.bonus && this.day.m.every(m => m.done)) {
      this.day.bonus = true; out.bonus = true; out.xp += BONUS.xp; out.coins += BONUS.c;
      const y = new Date(); y.setDate(y.getDate() - 1);
      this.streak = this.lastFull === today(y) ? this.streak + 1 : 1; this.lastFull = this.day.d;
      out.coins += Math.min(5, this.streak - 1) * 30;        // streak bonus, up to +150
      save('el_streak', this.streak); save('el_lastFull', this.lastFull);
    }
    save('el_day', this.day);
    this.xp += out.xp;
    while (this.xp >= xpNeed(this.lv)) {
      this.xp -= xpNeed(this.lv); this.lv++;
      const rc = 40 + this.lv * 10; out.coins += rc;
      out.levels.push({ lv: this.lv, coins: rc, rank: RANKS.find(x => x[0] === this.lv)?.[1] });
    }
    save('el_xp', this.xp); save('el_lv', this.lv);
    out.to = { lv: this.lv, xp: this.xp };
    return out;
  },
  streakNow() { const y = new Date(); y.setDate(y.getDate() - 1); return this.lastFull === today() || this.lastFull === today(y) ? this.streak : 0; }
};
