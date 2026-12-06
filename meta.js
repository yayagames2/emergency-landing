// Progress: coins, plane liveries (paint schemes) and achievements – stored in this browser.
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export const LIVERIES = [
  { id: 'classic', name: 'קלאסי', price: 0 },
  { id: 'midnight', name: 'חצות', price: 150, Body: [0x15171c, .55, .3], Belly: [0x0c0d10], Stripe: [0xd4a64a, .8, .3], Tail: [0x0c0d10], Logo: [0xd4a64a, .9, .25] },
  { id: 'ocean', name: 'אוקיינוס', price: 200, Body: [0xf4f7f8], Belly: [0x1d6f8a], Stripe: [0x18b6c9], Tail: [0x0f5f7a], Logo: [0xffffff] },
  { id: 'sunset', name: 'שקיעה', price: 250, Body: [0xfff1e4], Belly: [0x6a2c70], Stripe: [0xff6a3d], Tail: [0x6a2c70], Logo: [0xffb35c] },
  { id: 'forest', name: 'יער', price: 300, Body: [0xeef2ea], Belly: [0x2f5d3a], Stripe: [0x7bbf4a], Tail: [0x2f5d3a], Logo: [0xf2e2a0] },
  { id: 'fire', name: 'אש', price: 400, Body: [0xb3121c, .3, .3], Belly: [0x2a0a0c], Stripe: [0xffcc00], Tail: [0x1a1a1a], Logo: [0xffcc00] },
  { id: 'gold', name: 'זהב', price: 800, Body: [0xd4af37, .95, .22], Belly: [0x8a6a1a, .9, .3], Stripe: [0x1a1a1a], Tail: [0x1a1a1a], Logo: [0xd4af37, .95, .2] },
  { id: 'chrome', name: 'כרום', price: 1000, Body: [0xe6e9ee, 1, .08], Belly: [0xaab0b8, 1, .15], Stripe: [0x2a6cff], Tail: [0x101318], Logo: [0x2a6cff] }
];
export const swatch = L => L.id === 'classic' ? ['#eceef2', '#ff6b14', '#0f2456'] : [L.Body, L.Stripe, L.Tail].map(c => '#' + c[0].toString(16).padStart(6, '0'));

export const ACH = [
  { id: 'first_ring', t: 'טבעת ראשונה', d: 'לעבור דרך טבעת זהב' },
  { id: 'arch', t: 'מתחת לקשת', d: 'לעבור בטבעת שמתחת לאייפל או לגשר התלוי' },
  { id: 'all_rings', t: 'אספן', d: 'לאסוף את כל הטבעות בשלב אחד' },
  { id: 'soft', t: 'נוצה', d: 'לנחות בקצב ירידה של פחות מ־1.5 מ׳ לשנייה' },
  { id: 'center', t: 'על הקו', d: 'לגעת במסלול פחות ממטר מקו האמצע' },
  { id: 'three', t: 'טייס מושלם', d: 'לקבל 3 כוכבים בשלב' },
  { id: 'storm', t: 'אמיץ', d: 'לנחות בסערה' },
  { id: 'night', t: 'ינשוף', d: 'לנחות בלילה' },
  { id: 'nomad', t: 'נווד', d: 'לנחות 5 פעמים בעיר אקראית' },
  { id: 'captain', t: 'קפטן', d: 'לעבור את כל 8 השלבים' },
  { id: 'calm', t: 'קור רוח', d: 'לטפל בתקלת חירום באמצע טיסה' },
  { id: 'rich', t: 'עשיר', d: 'לצבור 1,000 מטבעות בסך הכול' }
];

export const meta = {
  coins: load('el_coins', 0), earned: load('el_earned', 0), owned: load('el_owned', ['classic']), livery: load('el_livery', 'classic'),
  ach: load('el_ach', {}), nomad: load('el_nomad', 0),
  addCoins(n) { this.coins += n; this.earned += Math.max(0, n); save('el_coins', this.coins); save('el_earned', this.earned); },
  buy(L) { if (this.owned.includes(L.id) || this.coins < L.price) return false; this.coins -= L.price; this.owned.push(L.id); save('el_coins', this.coins); save('el_owned', this.owned); return true; },
  select(id) { this.livery = id; save('el_livery', id); },
  unlock(id) { if (this.ach[id]) return false; this.ach[id] = Date.now(); save('el_ach', this.ach); return true; },
  planes: load('el_planes', ['liner']), plane: load('el_plane', 'liner'),
  buyPlane(P) { if (this.planes.includes(P.id) || this.coins < P.price) return false; this.coins -= P.price; this.planes.push(P.id); save('el_coins', this.coins); save('el_planes', this.planes); return true; },
  selectPlane(id) { this.plane = id; save('el_plane', id); },
  bumpNomad() { this.nomad++; save('el_nomad', this.nomad); return this.nomad; }
};

// paint the plane model: materials are found by their Blender names
const ORIG = new Map();
export function applyLivery(model, id) {
  const L = LIVERIES.find(l => l.id === id) || LIVERIES[0];
  model.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!['Body', 'Belly', 'Stripe', 'Tail', 'Logo'].includes(m.name)) continue;
      if (!ORIG.has(m)) ORIG.set(m, [m.color.getHex(), m.metalness, m.roughness]);
      const v = L[m.name] || ORIG.get(m), o0 = ORIG.get(m);
      m.color.setHex(v[0]); m.metalness = v[1] ?? o0[1]; m.roughness = v[2] ?? o0[2];
    }
  });
}
