/* GAME: rules, controls and camera. Change the numbers in RULES to tune it. */
const RULES = {
  zone: 35, boss: 40, micro: 12,            // seconds (4 zones + boss = 3 minutes)
  lane: 2.4,
  saves: 3, melTime: 5, ghostTime: 5, ghostWait: 18, bossHp: 80, gunTime: 10
};
/* The player picks one of these. danger = how many potholes and big things show up. */
const LEVELS = {
  easy: { name: 'Easy', speed: 26, speedUp: 8, danger: .7, score: 1 },
  medium: { name: 'Medium', speed: 32, speedUp: 12, danger: 1.5, score: 1.5 },
  hard: { name: 'Hard', speed: 39, speedUp: 14, danger: 3.4, score: 2 }
};
const TOTAL = RULES.zone * 4 + RULES.boss;
const STOP_AT = 12;                          // seconds into the zone
const CARD_TIMES = [9, 16, 44, 51, 79, 86, 114];
const PAINTS = [['stock', 'Original', 0], ['lava', 'Lava red', 400], ['slime', 'Slime green', 400], ['pink', 'Hot pink', 400], ['purple', 'Purple', 800], ['night', 'Midnight', 1500], ['gold', 'Solid gold', 5000]];
const GEAR = [['horns', 'Bull horns', 900, 'truck'], ['wheels', 'Monster wheels', 2500, 'truck'], ['booster', 'Rocket boosters', 3500, 'truck'], ['cape', 'Hero cape', 1300, 'hagen'], ['ballHead', 'Football helmet', 1800, 'hagen'],
  ['shades', 'Cool shades', 500, 'dog'], ['dogcape', 'Super cape', 700, 'dog'], ['doghat', 'Cowboy hat', 900, 'dog'], ['dogjet', 'Jet pack', 1500, 'dog'], ['dogcrown', 'Gold crown', 2500, 'dog']];

/* Blasters: rate = seconds between taps, hurt = damage to the boss, splash = also pops bots in the next lane,
   pierce = keeps going through bots, smash = breaks small things too, toast = burns up the bots' broccoli (not the boss's giant one),
   grow = swells as it flies, wide = extra reach to the sides, puffs = extra flames that are only for looks. */
const WEAPONS = {
  ball: { name: 'Footballs', cost: 0, about: 'The classic', shots: ['ball'], v: 66, spin: 18, hurt: 1, range: 52, bits: ['#8f4a20', '#ffffff'], snd: 'shoot' },
  goo: { name: 'Slime blaster', cost: 800, about: 'Splats the next lane too', shots: ['shot_slime'], v: 60, spin: 2, hurt: 1, range: 52, splash: 3, bits: ['#6be03a', '#3fae1f', '#8df25e'], snd: 'goo' },
  paint: { name: 'Triple paint', cost: 1600, about: 'Hits all 3 lanes', shots: ['shot_paint0', 'shot_paint1', 'shot_paint2'], v: 66, spin: 0, hurt: .45, range: 52, bits: ['#ff3b5f', '#ffd23c', '#2f8fff'], snd: 'shoot' },
  pizza: { name: 'Pizza launcher', cost: 2600, about: 'Flies right through bots', shots: ['shot_pizza'], v: 58, flat: 20, hurt: 1.1, range: 62, pierce: true, bits: ['#ffc93c', '#c9301d', '#d99a4e'], snd: 'shoot' },
  fire: { name: 'Flamethrower', cost: 3400, about: 'Short range. Toasts flying broccoli!', shots: ['shot_fire0'], puffs: ['shot_fire1', 'shot_fire2', 'shot_fire0'], v: 46, spin: 5, grow: 2.3, hurt: 1.3, range: 33, wide: .35, pierce: true, smash: true, toast: true, glow: true, bits: ['#ffd23c', '#ff9a1f', '#ff5a1f'], snd: 'fire' },
  laser: { name: 'Rainbow laser', cost: 4500, about: 'Super fast. Smashes crates too', shots: ['shot_laser'], v: 150, spin: 0, hurt: 1.2, range: 80, pierce: true, smash: true, glow: true, bits: ['#ff3b3b', '#ffe03c', '#4fd95a', '#3fa8ff', '#a05bff'], snd: 'zap' }
};
/* Garage tabs. Two items in the same slot can't be worn together. */
const TABS = [['paint', 'Colors'], ['truck', 'Ride'], ['hagen', 'Hagen'], ['dog', 'Douglas'], ['gun', 'Blasters']];
const SLOT = { doghat: 'doghead', dogcrown: 'doghead' };

{
  const T = THREE, M = Models, $ = id => document.getElementById(id), rnd = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hagen-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('hagen-' + k, JSON.stringify(v)); } catch { } } };

  /* A Home Screen copy on iPad or iPhone starts with empty storage, so its web address carries the saved game over once. */
  const SAVED = ['best', 'best-austin', 'best-twin', 'best-chicago', 'city', 'ride', 'wallet', 'owned', 'paint', 'gear', 'weapon', 'level'];
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (standalone && !store.get('moved')) {
    try { const d = JSON.parse(new URLSearchParams(location.search).get('save')); if (d && store.get('wallet') === undefined) for (const k of SAVED) if (d[k] != null) store.set(k, d[k]); } catch { }
    store.set('moved', 1);
  }
  const carrySave = () => { try { const d = {}; for (const k of SAVED) { const v = store.get(k); if (v !== undefined) d[k] = v; } history.replaceState(null, '', '?save=' + encodeURIComponent(JSON.stringify(d))); } catch { } };

  let city = CITIES[store.get('city', 'sf')] ? store.get('city', 'sf') : 'sf', C = CITIES[city];
  const bestKey = () => city === 'sf' ? 'best' : 'best-' + city;

  /* ---------- stage ---------- */
  const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true });
  let dpr = Math.min(devicePixelRatio || 1, 2);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 420);
  scene.fog = new T.Fog('#c9ecff', 55, 135);
  scene.add(new T.HemisphereLight('#ffffff', '#93a0c0', .72));
  const sun = new T.DirectionalLight('#fff4dc', .62); sun.position.set(-5, 9, 7); scene.add(sun);
  function size() {
    const w = innerWidth, h = innerHeight; R.setPixelRatio(dpr); R.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = clamp(2 * Math.atan(Math.tan(.39) / cam.aspect) * 57.3, 52, 84); cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();

  /* ---------- hero ---------- */
  const hero = new T.Group(), tilt = new T.Group(), body = new T.Group(); hero.add(tilt); tilt.add(body); tilt.position.y = 1.2; body.position.y = -1.2; scene.add(hero);
  const blob = M.mesh('blob', M.warn); scene.add(blob);
  const hagen = new T.Group(), hHead = M.mesh('hagenHead', M.hero), hBody = M.mesh('hagenBody', M.hero), dog = M.mesh('dog', M.hero);
  hHead.position.y = .62; const capeM = M.mesh('cape', M.hero), gunM = M.mesh('gun_ball', M.hero), dogWear = {}; for (const k of ['shades', 'dogcape', 'doghat', 'dogjet', 'dogcrown']) dog.add(dogWear[k] = M.mesh(k, M.hero)); let dogY = 1.4; hBody.add(gunM); hagen.add(hBody, hHead, capeM); hagen.scale.setScalar(1.12);
  let ride = clamp(store.get('ride', 0), 0, M.rides.length - 1), wheels = [], jets = [], lean = 0;
  let wallet = +store.get('wallet', 0) || 0, owned = store.get('owned', ['stock']), paint = store.get('paint', 'stock'), gear = store.get('gear', []), weapon = WEAPONS[store.get('weapon', 'ball')] ? store.get('weapon', 'ball') : 'ball', pick = null;
  if (!owned.includes('ball')) owned.push('ball');
  let level = LEVELS[store.get('level', 'medium')] ? store.get('level', 'medium') : 'medium', L = LEVELS[level];
  function buildRide() {
    /* an item being looked at in the garage shows on the truck before it is bought */
    const has = k => pick === k || (gear.includes(k) && !(pick && SLOT[k] && SLOT[k] === SLOT[pick])), coat = pick && PAINTS.some(p => p[0] === pick) ? pick : paint;
    const r = M.rides[ride], big = has('wheels') ? 1.3 : 1, up = r.r * (big - 1) * 1.6; body.clear(); wheels = []; jets = [];
    const add = (k, x, y, z, m = M.hero) => { const o = M.mesh(k, m); o.position.set(x, y + up, z); body.add(o); return o; };
    add(r.key + (coat === 'stock' ? '' : '-' + coat), 0, 0, 0);
    if (has('horns')) add('horns', 0, ...r.horn).scale.setScalar(r.hornS || 1);
    if (has('booster')) for (const s of [-1, 1]) { const x = s * (r.boostX || .62), z = r.boostZ || 2.55; add('booster', x, r.boost, z).scale.setScalar(r.boostX ? .75 : .95); const f = add('flame', x, r.boost, z + (r.boostX ? .48 : .6), M.glow); jets.push(f); }
    else for (const p of r.pipes || []) { const f = add('flame', ...p, M.glow); f.rotation.x = -.18; f.big = .8; jets.push(f); }
    hHead.geometry = M.geo(has('ballHead') ? 'ballHead' : 'hagenHead'); capeM.visible = has('cape'); for (const k in dogWear) dogWear[k].visible = has(k); gunM.geometry = M.geo('gun_' + (WEAPONS[pick] ? pick : weapon));
    const ax = r.ax || [-1, 1].flatMap(x => [-1, 1].map(z => [r.wheel, x * r.wx * (big > 1 ? 1.12 : 1), z * r.wz, r.r]));
    for (const [k, x, z, rad] of ax) { const w = M.mesh(k, M.hero); w.scale.setScalar(big); w.position.set(x, rad * big, z); body.add(w); wheels.push(w); }
    blob.scale.set(r.slim || 1, 1, r.slim ? .85 : 1); lean = r.lean || 0;
    hagen.position.set(0, r.hat + up, r.hz); dog.position.set(...r.dog); dogY = r.dog[1] + up; body.add(hagen, dog);
    $('carname').textContent = r.name; store.set('ride', ride);
  }
  const mel = new T.Group(), mHead = M.mesh('melHead'); mHead.position.set(0, 2.36, .16); const fires = [-.44, .44].map(x => { const f = M.mesh('flame', M.glow); f.position.set(x, .9, 1.62); f.rotation.x = -.18; return f; }); mel.add(M.mesh('bike'), mHead, ...fires); mel.scale.setScalar(1.4); mel.visible = false; scene.add(mel);
  const crab = new T.Group(); let clawL, clawR; crab.visible = false; scene.add(crab);   // crab = whichever boss this city has
  const bats = Array.from({ length: 34 }, (_, i) => { const m = M.mesh('bat', M.far); m.visible = false; m.p = [Math.random() * 6.3, (i % 17 - 8) * 1.5, 7 + Math.random() * 7, -Math.random() * 90, .6 + Math.random() * .7]; m.scale.setScalar(m.p[4]); scene.add(m); return m; });
  const strips = [0, 1, 2].map(i => { const m = M.mesh('lane', M.warn); m.position.x = (i - 1) * RULES.lane; m.visible = false; scene.add(m); return m; });

  /* ---------- scenery ---------- */
  const FAR = ['city', 'warmcity', 'headlands', 'austin', 'hillc', 'mountains', 'chicago', 'nightline'], fars = {}; for (const k of [...FAR, 'clouds']) { const m = M.mesh(k, M.far); m.position.set(0, -6, -260); m.visible = k === 'clouds'; scene.add(m); fars[k] = m; }
  let lands = [];
  function buildCity() {
    const [ax, ay, az] = C.boss.at; clawL = M.mesh(C.boss.arms[0]); clawR = M.mesh(C.boss.arms[1]); clawL.position.set(-ax, ay, az); clawR.position.set(ax, ay, az); crab.clear(); crab.add(M.mesh(C.boss.body), clawL, clawR);
    lands.forEach(l => scene.remove(l.m)); lands = C.lands.map(l => { const m = M.mesh(l.k, M.far); m.position.set(l.x, l.y, l.z); m.scale.setScalar(l.s); m.visible = false; scene.add(m); return { ...l, m }; });
    $('boss').firstChild.data = C.boss.name; document.querySelectorAll('.cities button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === city));
  }
  const segs = []; let segN = 0, stopSeen = -1;
  function dress(s, t) {
    const zi = Math.min(4, t / RULES.zone | 0), stop = zi < 3 && t - zi * RULES.zone >= STOP_AT, z = stop ? C.stops[zi] : C.zones[zi]; s.clear(); segN++; s.edge = !!z.edge;
    s.add(M.mesh(z.seg));
    for (const side of [1, -1]) {
      for (const dz of [-5, 5]) {
        const add = k => { if (!k) return; const m = M.mesh(k); m.position.z = dz; if (side < 0) m.rotation.y = Math.PI; s.add(m); };
        add(rnd(z.side)); if (dz < 0) add(rnd(z.extra));
      }
    }
    if (z.over) { for (const dz of [-5, 5]) { const m = M.mesh(z.over); m.position.z = dz; s.add(m); } }
    if (stop && z.first && stopSeen !== zi) { const m = M.mesh(z.first); m.position.z = 8; s.add(m); }
    if (stop) stopSeen = zi;
    if (z.arch && segN % 6 === 0) s.add(M.mesh(z.arch));
  }
  for (let i = 0; i < 9; i++) { const s = new T.Group(); s.position.z = 10 - i * M.L; scene.add(s); segs.push(s); }

  /* ---------- confetti ---------- */
  const N = 220, conf = new T.InstancedMesh(M.geo('cube'), M.world, N), bits = [], dm = new T.Object3D(), cc = new T.Color(); let bi = 0;
  conf.frustumCulled = false; for (let i = 0; i < N; i++) { bits.push({ life: 0 }); conf.setColorAt(i, cc.set('#fff')); dm.scale.setScalar(0); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix); } scene.add(conf);
  function burst(x, y, z, n, cols = ['#ff5f8f', '#ffd23c', '#4fd2ff', '#8dff6b', '#ffffff'], pow = 7) {
    for (let i = 0; i < n; i++) { const b = bits[bi], a = Math.random() * 6.3; Object.assign(b, { x, y, z, vx: Math.cos(a) * pow * Math.random(), vy: 3 + Math.random() * pow, vz: Math.sin(a) * pow * Math.random(), life: .9, s: .16 + Math.random() * .2, r: a }); conf.setColorAt(bi, cc.set(rnd(cols))); bi = (bi + 1) % N; }
    conf.instanceColor.needsUpdate = true;
  }

  /* ---------- state ---------- */
  let G = { mode: 'home', clock: 0 }, ents = [], balls = [], melShots = [];
  function reset() {
    ents.concat(balls, melShots).forEach(e => scene.remove(e.m)); ents = []; balls = []; melShots = [];
    G = { mode: 'run', clock: 0, t: 0, lane: 1, x: 0, y: 0, vy: 0, air: false, flip: 0, flipTo: 0, flips: 0, slow: 0, safe: 0, dash: 0, dashCd: 0, ghost: 0, ghostCh: 8, mel: 0, gold: 0, hold: false, fall: 0, tap: 0, saves: RULES.saves, warned: false, melAge: 0, danger: L.danger, fetch: 0, fetchCd: 9, shot: 0, score: 0, combo: 0, next: 30, zone: -1, micro: -1, hit: 0, tot: 0, row: 0, cards: [], cardSent: 0, stop: -1, banked: false, stat: { bots: 0, coins: 0, flips: 0, saves: 0 }, boss: null, shake: 0, wave: 0, end: 0, face: 0, last: 1 };
    crab.visible = mel.visible = false; strips.forEach(s => s.visible = false); $('boss').hidden = $('say').hidden = $('fact').hidden = true; $('splat').style.opacity = 0;
    stopSeen = -1; segs.forEach((s, i) => { s.position.z = 10 - i * M.L; dress(s, 0); });
  }
  const mult = () => 1 + Math.min(4, G.combo / 15 | 0);
  function points(n, txt) { G.score += n * mult() * L.score; if (txt) pop(txt); }
  let popT, banT, factT, sayT;
  function replay(el) { el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
  function pop(s) { const e = $('pop'); e.textContent = s; replay(e); clearTimeout(popT); popT = setTimeout(() => e.textContent = '', 900); }
  /* Keyboard hints show on computers, or once someone presses a game key. A touch switches them off again. */
  const setKeys = on => document.body.classList.toggle('keys', on), usingKeys = () => document.body.classList.contains('keys');
  setKeys(matchMedia('(hover: hover) and (pointer: fine)').matches && !/iPad|iPhone|iPod|Android/.test(navigator.userAgent) && !(/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
  const KEYTIPS = { 'Swipe to steer. Tap Shoot!': 'Arrow keys steer. Space shoots!', 'Swipe down to turbo smash': 'Press \u2193 to turbo smash', 'Swipe up to jump': 'Press \u2191 to jump', 'Hold down the button': 'Hold down Space' };
  function banner(a, b, ms = 2200) { if (usingKeys()) b = KEYTIPS[b] || b; $('say').hidden = true; const e = $('banner'); e.firstElementChild.textContent = a; e.lastElementChild.textContent = b; e.hidden = false; replay(e); clearTimeout(banT); banT = setTimeout(() => e.hidden = true, ms); }
  function say(s, ms = 2200) { $('say').firstChild.data = s; $('say').hidden = false; clearTimeout(sayT); sayT = setTimeout(() => $('say').hidden = true, ms); }

  /* ---------- spawning ---------- */
  const lx = l => (l - 1) * RULES.lane;
  function put(kind, model, lane, z, o = {}) {
    const m = M.mesh(model), e = Object.assign({ kind, m, model, x: lx(lane), y: 0, z, d: .6, h: 1.1, vz: 0, spin: 0, age: Math.random() * 6 }, o);
    m.position.set(e.x, e.y, z); scene.add(m); ents.push(e); return e;
  }
  /* a line of coins; arc puts them in the air after a ramp */
  const line = (l, z, n = 4, arc) => { for (let i = 0; i < n; i++) coin(l, z - i * 2.8, arc ? { y: 1.6 + Math.sin((i + 1) / (n + 1) * Math.PI) * 3.4 } : 0); };
  const coin = (l, z, o) => put('coin', 'coin', l, z, Object.assign({ y: 1.25, spin: 3 }, o));
  function low(l, z, zi) { put('block', rnd(C.zones[zi].low), l, z, { d: .5, h: 1.05 }); }
  function tall(l, z, zi) { put('block', C.zones[zi].tall, l, z, { d: 2.6, h: 3.2, tall: 1, vz: C.zones[zi].drive || 0 }); }
  function bot(l, z, zi) { put('bot', Math.random() < .5 ? 'bot' : 'bot2', l, z, { h: 2, d: .5, toss: zi > 0 ? .8 + Math.random() * 2 : 99, slide: zi >= 2 && Math.random() < .5 ? 1 : 0, bx: lx(l) }); }
  function rampAt(l, z) { put('ramp', 'ramp', l, z, { d: 1.9 }); line(l, z - 6, 5, 1); }

  /* Danger rows hold the things that end a run. G.danger sets how many show up. */
  const hole = (l, z) => put('hole', 'hole', l, z, { d: 1 });
  function dangerRow(zi, z, a, b, c) {
    const D = G.danger * (.7 + zi * .2), k = Math.random();
    if (zi && k < .2 * Math.min(1.8, D)) { for (let l = 0; l < 3; l++) hole(l, z); line(a, z + 3, 3, 1); return 1.1; }
    if (k < .62) { hole(a, z); if (Math.random() < .55 * D) hole(b, z - 2); else low(b, z, zi); line(c, z, 2); }
    else { tall(a, z, zi); if (Math.random() < .6 * D) hole(b, z - 1); else bot(b, z, zi); line(c, z); }
    return D > 1.5 ? .85 : 1;
  }
  function row(zi, t) {
    const z = -125, a = Math.random() * 3 | 0, b = (a + 1 + (Math.random() * 2 | 0)) % 3, c = 3 - a - b, n = G.row++;
    if (t > CARD_TIMES[G.cardSent]) { put('card', 'card', a, z, { y: 1.5, spin: 1.6, card: G.cardSent++ }); return .8; }
    if (n < 2) { line(a, z); return .8; }
    if (t > 9 && Math.random() < Math.min(.8, .2 * G.danger * (.75 + zi * .15))) return dangerRow(zi, z, a, b, c);
    const p = (n * 7 + (Math.random() * 3 | 0)) % 10;
    if (p < 2) { bot(a, z, zi); if (zi) bot(b, z, zi); line(c, z, 3); }
    else if (p < 4) { low(a, z, zi); low(b, z, zi); line(c, z, 2); }
    else if (p === 4) { if (G.danger > .6) tall(a, z, zi); else low(a, z, zi); low(b, z, zi); line(c, z); }
    else if (p === 5) { rampAt(a, z); low(b, z, zi); coin(c, z); }
    else if (p === 6) { for (let l = 0; l < 3; l++) low(l, z, zi); coin(a, z, { y: 3 }); coin(b, z, { y: 3 }); }
    else if (p === 7) { bot(a, z, zi); low(b, z, zi); line(c, z, 3); }
    else if (p === 8) { if (n % 2) put('gold', 'gold', a, z, { y: 1.4, spin: 2 }); else coin(a, z); bot(b, z - 8, zi); bot(c, z - 8, zi); }
    else { if (zi && G.danger > .8) { tall(a, z, zi); tall(b, z - 3, zi); } else tall(a, z, zi); line(c, z, 5); }
    return 1;
  }
  let mLane = 1;
  function microRow(zi) {
    const z = -125, mi = C.zones[zi].micro; let l; do l = Math.random() * 3 | 0; while (l === mLane && Math.random() < .8); mLane = l; G.tot++;
    if (mi.type === 'ramp') { put('ramp', 'ramp', l, z, { d: 1.9, mic: 1 }); line(l, z - 6, 4, 1); return 1.5; }
    if (mi.type === 'fall') { const h = 7 + Math.random() * 4; put('coin', mi.model, l, z, { y: h, spin: 3, fall: 1, mic: 1 }); if (G.tot % 2) put('broc', 'broc', (l + 1) % 3, z, { y: h, fall: 1, spin: 3, h: 1.2 }); return .62; }
    if (mi.type === 'catch') { put('lion', mi.model, l, z, { mic: 1, h: 2, d: .5 }); return .95; }
    put('goal', 'goal', l, z, { mic: 1, h: 6, bx: lx(l), slide: .8 }); return 1.05;
  }

  /* ---------- moves ---------- */
  const running = () => G.mode === 'run';
  /* On road with no guardrails, steering past the outside lane sends him over the side. */
  const onEdge = () => segs.some(s => s.edge && Math.abs(s.position.z) <= 10);
  function move(d) {
    if (!running() || G.fall) return; const l = clamp(G.lane + d, 0, 2);
    if (l === G.lane && onEdge() && G.safe <= 0) { G.fall = d; G.last = G.lane; G.lane += d; G.vy = Math.min(G.vy, 2); Sound.play('fall'); pop('Whoa!'); return; }
    if (l !== G.lane) { G.last = G.lane; G.lane = l; Sound.play('whoosh'); } }
  function jump() {
    if (!running() || G.fall) return;
    if (!G.air) { G.vy = 11.8; G.air = true; Sound.play('jump'); }
    else if (G.flipTo < 2 && (G.y > 1.2 || G.vy > 0)) { G.flipTo++; G.vy = Math.max(G.vy, 7.5); Sound.play('flip'); }
  }
  function dash() {
    if (!running() || G.fall) return;
    if (G.air) G.vy = -24;
    if (G.dashCd <= 0) { G.dash = .75; G.dashCd = 2.4; Sound.play('whoosh'); pop('Turbo smash!'); }
  }
  function ghost() { if (running() && G.ghostCh >= RULES.ghostWait) { G.ghost = RULES.ghostTime; G.ghostCh = 0; Sound.play('ghost'); banner('Ghost mode!', 'Drive through anything', 1300); } }
  function sayMel(s) { $('say').lastElementChild.textContent = s; say('I got you, bro!', 2600); }
  /* Smash the button to fire. Holding only works with the machine gun. */
  function fire() {
    if (!running() || G.shot > 0) return;
    /* passing and field goals always use the football */
    const mt = G.micro === G.zone && G.done !== G.micro && C.zones[G.zone]?.micro?.type, w = WEAPONS[mt === 'catch' || mt === 'goal' ? 'ball' : weapon], gun = G.gold > 0; G.shot = gun ? .09 : .11;
    w.shots.forEach((k, i) => {
      const m = M.mesh(k, w.glow ? M.glow : M.world), dx = w.shots.length > 1 ? (i - 1) * RULES.lane : 0; m.position.set(G.x + dx * .15 + (gun ? (Math.random() - .5) * .5 : 0), G.y + 2.6, -1.8); scene.add(m);
      balls.push({ m, w, tx: G.x + dx, hurt: w.hurt * (gun ? .4 : 1), seen: new Set() });
    });
    (w.puffs || []).forEach((k, i) => { const m = M.mesh(k, M.glow); m.position.set(G.x + (Math.random() - .5) * .3, G.y + 2.6, -1.8 - i * .9); m.rotation.z = Math.random() * 6; scene.add(m); balls.push({ m, w, fx: 1, tx: G.x + (Math.random() - .5) * 1.5, s: .7 + Math.random() * .45 }); });
    Sound.play(w.snd); hBody.position.z = .16;
  }
  /* 1 and done: potholes and big things end the run, once Uncle Mel has used up his saves. */
  const what = m => C.what[m] || { hole: 'A pothole', broc: 'Giant broccoli' }[m];
  function wipeout(e) {
    kill(e); G.combo = 0; G.shake = .6; Sound.play('crash'); burst(G.x, 1.4, -2, 22, ['#c9d2de', '#8b95a5', '#ffffff', '#ffd23c'], 8);
    if (G.saves > 0) {
      G.saves--; G.stat.saves++; G.safe = 2.6; G.vy = e.kind === 'edge' ? 19.5 : 13; G.lane = clamp(G.lane, 0, 2); G.air = true; G.flip = G.flipTo = 0; G.slow = .6;
      G.mel = RULES.melTime; G.melAge = 0; G.melShot = 0; if (!mel.visible) { G.melZ = 9; mel.visible = true; } Sound.play('mel'); $('banner').hidden = true; sayMel(G.saves ? `Uncle Mel: ${G.saves} ${G.saves > 1 ? 'saves' : 'save'} left` : 'Uncle Mel: that was my last save!'); return;
    }
    G.mode = 'dead'; G.end = 2.3; G.cause = e.model; G.y = e.kind === 'hole' ? 0 : G.y; G.vy = 0; G.gold = G.ghost = 0; strips.forEach(s => s.visible = false); $('say').hidden = true;
    Sound.stop(); Sound.play('lose'); banner('Wipeout!', e.kind === 'edge' ? 'You fell off the edge' : what(e.model) + ' got you', 2300);
  }
  function crash(kind, e) {
    if (G.safe > 0) return;
    G.combo = 0; G.slow = 1; G.safe = 1.7; G.shake = .5; G.score = Math.max(0, G.score - 150);
    if (kind === 'broc') { Sound.play('splat'); $('splat').style.opacity = .92; setTimeout(() => $('splat').style.opacity = 0, 650); pop('Ewww, broccoli!'); burst(G.x, 1.6, -2, 14, ['#3f9b3a', '#76c94f']); }
    else { Sound.play('crash'); pop('Oof!'); burst(G.x, 1.4, -2.5, 16); }
    if (e) kill(e);
  }
  const kill = e => { e.dead = true; };
  function popBot(e, bonus = 100) {
    if (e.dead) return; kill(e); G.combo++; G.stat.bots++; points(bonus); Sound.play('pop'); burst(e.x, 1.6, e.z, 14);
    put('happy', e.model + 'Happy', 0, e.z, { x: e.x, y: .2, up: 1 });
  }
  function clearIt(e) { if (e.kind === 'bot') popBot(e); else { kill(e); points(40); burst(e.x, 1.2, e.z, 12); Sound.play('pop'); } }

  function take(e) {
    kill(e);
    if (e.kind === 'coin') {
      G.stat.coins++; G.combo += .4; points(25); Sound.play('coin'); if (e.mic) G.hit++;
    }
    if (e.kind === 'gold') { G.gold = RULES.gunTime; points(100); banner('Machine gun!', 'Hold down the button', 1700); Sound.play('ready'); }
    if (e.kind === 'card') { G.cards.push(e.card); points(300); Sound.play('card'); const f = $('fact'); f.textContent = ''; const b = document.createElement('b'); b.textContent = 'Postcard: ' + C.cards[e.card][0]; f.append(b, C.cards[e.card][1]); f.hidden = false; clearTimeout(factT); factT = setTimeout(() => f.hidden = true, 5200); }
    burst(e.x, e.y + .3, Math.min(e.z, -1), 5, ['#ffd23c', '#ffffff'], 4);
  }

  /* ---------- one tick ---------- */
  function step(dt) {
    G.clock += dt;
    if (G.mode === 'home') return;
    G.t += dt; const t = G.t;
    for (const k of ['slow', 'safe', 'dash', 'dashCd', 'ghost', 'gold', 'fetch', 'shake']) G[k] = Math.max(0, G[k] - dt * (k === 'slow' ? .9 : 1));
    const zi = Math.min(4, t / RULES.zone | 0), z0 = zi * RULES.zone;
    const speed = (L.speed + L.speedUp * Math.min(1, t / 140)) * (1 - G.slow * .5) * (G.dash > 0 ? 1.55 : 1) * (G.mel > 0 ? 1.1 : 1) * (G.mode === 'dead' ? 0 : 1);
    G.speed = speed;

    /* zones and micro games */
    if (G.mode === 'run') {
      if (zi !== G.zone) { G.zone = zi; if (zi < 4) { banner(C.zones[zi].name, C.zones[zi].tip); Sound.music('run'); } else startBoss(); }
      if (zi < 3 && G.stop < zi && t > z0 + STOP_AT + 1) { G.stop = zi; banner(C.stops[zi].name, C.stops[zi].tip); }
      if (zi < 4 && G.micro < zi && t > z0 + RULES.zone - RULES.micro) { G.micro = zi; G.hit = 0; banner(C.zones[zi].micro.name, C.zones[zi].micro.tip); Sound.play('ready'); }
      if (G.micro >= 0 && G.done !== G.micro && t > (G.micro + 1) * RULES.zone - .2) {
        G.done = G.micro; const win = G.hit; if (win) { G.score += win * 100 * L.score; G.face = 1.6; Sound.play('win'); } G.tot = 0;
        G.toast = `${win} ${C.zones[G.micro].micro.goal[win === 1 ? 0 : 1]}! +${win * 100 * L.score}`; setTimeout(() => G.toast && pop(G.toast), 1500);
      }
      if (!G.warned && t > 5) { G.warned = true; banner('Watch out!', 'Potholes and big things end your run', 2800); }
      /* new rows arrive from far away, so plan them for when they reach the truck */
      G.next -= speed * dt;
      if (G.next <= 0) {
        const at = t + 125 / speed, z = at / RULES.zone | 0, into = at - z * RULES.zone;
        if (z < 4) { const mic = into > RULES.zone - RULES.micro + 1.2 && into < RULES.zone - .8; G.next = speed * (mic ? microRow(z) : into > RULES.zone - RULES.micro - .6 ? .5 : row(z, at) * (1.05 - .2 * t / 140)); }
        else G.next = 10;
      }
      if (G.boss) bossTick(dt);
      if (t >= TOTAL && !G.boss?.down) finish(false);
    } else if (G.mode === 'dead') {
      G.end -= dt; if (G.cause === 'hole') G.y = Math.max(-1.35, G.y - dt * 7); else if (G.cause === 'edge') G.y = Math.max(-15, G.y - dt * 14); else if (Math.random() < dt * 9) burst(G.x, 1.8, -1.5, 3, ['#8b95a5', '#c9d2de'], 3);
      if (G.end < 1.6) G.face = 1; if (G.end <= 0) results();
    } else if (G.mode === 'party') { G.end -= dt; if (Math.random() < dt * 7) burst((Math.random() - .5) * 9, 4 + Math.random() * 4, -5 - Math.random() * 6, 14); if (G.end <= 0) results(); }

    /* hero */
    const px = G.x; G.x += (lx(G.lane) - G.x) * Math.min(1, dt * 15);
    if (G.fall) {
      if (Math.abs(G.x) > 3.7) { G.vy -= 34 * dt; G.y += G.vy * dt; }
      if (G.y < -3.4) { G.fall = 0; G.flip = G.flipTo = 0; wipeout({ kind: 'edge', model: 'edge', x: G.x }); }
    } else if (G.air) {
      G.vy -= 30 * dt; G.y += G.vy * dt;
      if (G.flipTo) { G.flip += dt * (G.flipTo > 1 ? 10.5 : 7.5); G.flip = Math.min(G.flip, G.flipTo * Math.PI * 2); }
      if (G.y <= 0 && G.vy <= 0) { G.y = 0; G.air = false; if (G.flipTo) { G.stat.flips += G.flipTo; points(150 * G.flipTo, G.flipTo > 1 ? 'Double backflip!' : 'Backflip!'); G.combo += 2; burst(G.x, .3, 0, 10, ['#ffffff', '#ffd23c'], 5); } G.flip = G.flipTo = 0; }
    }
    if (G.mel <= 0 && G.ghost <= 0) { const was = G.ghostCh; G.ghostCh = Math.min(RULES.ghostWait, G.ghostCh + dt); if (was < RULES.ghostWait && G.ghostCh >= RULES.ghostWait) Sound.play('ready'); }
    G.fetchCd -= dt; if (G.fetchCd <= 0 && G.mode === 'run') { G.fetch = 4; G.fetchCd = 15; Sound.play('bark'); pop('Fetch, Douglas!'); }
    if (G.mode === 'run') G.score += speed * dt * .5 * L.score;
    G.face = Math.max(0, G.face - dt);
    hero.position.set(G.x, G.y, 0); blob.position.set(G.x, .03, 0); blob.visible = G.y > -.05;
    tilt.rotation.set(G.mode === 'dead' ? (G.cause === 'hole' ? -.22 : -.12) : G.air ? (G.flip || clamp(G.vy * .025, -.25, .3)) : Math.sin(G.clock * 23) * .008, clamp((px - G.x) / dt * .02, -.35, .35), G.fall || (G.mode === 'dead' && G.cause === 'edge') ? (G.x < 0 ? 1 : -1) * Math.min(1.1, -G.y * .25) : lean ? clamp((G.x - px) / dt * -lean, -.5, .5) : clamp((px - G.x) / dt * -.012, -.2, .2));
    wheels.forEach(w => w.rotation.x -= speed * dt * 1.4);

    /* footballs */
    G.shot -= dt;
    if (G.hold && G.gold > 0) fire();
    hBody.position.z *= .85;
    for (const b of balls) {
      const p = b.m.position, w = b.w; p.z -= w.v * dt; p.y += (1.7 - p.y) * dt * 3; p.x += (b.tx - p.x) * Math.min(1, dt * 7); if (w.flat) b.m.rotation.y += dt * w.flat; else b.m.rotation.z += dt * w.spin;
      const reach = Math.max(1.6, w.v * dt * .6 + .8);
      if (p.z < -w.range) b.dead = true;
      if (w.grow) { const k = clamp(-p.z / w.range, 0, 1); b.m.scale.setScalar(Math.max(.05, (b.s || 1) * (.55 + k * w.grow) * Math.min(1, (1 - k) * 3.5))); if (b.fx) { p.y += k * dt * 7; continue; } }
      if (G.boss && !G.boss.down && p.z < crab.position.z + 3 && Math.abs(p.x - crab.position.x) < 2.6) { b.dead = true; hurt(b.hurt); }
      for (const e of ents) if (!e.dead && !e.got && (e.kind === 'bot' || e.kind === 'lion' || e.kind === 'goal') && Math.abs(e.z - p.z) < reach && Math.abs(e.x - p.x) < 1.15 + (w.wide || 0)) {
        if (e.kind === 'bot') {
          b.dead = !w.pierce; popBot(e); burst(e.x, 1.6, e.z, 8, w.bits, 8);
          if (w.splash) for (const o of ents) if (o.kind === 'bot' && !o.dead && Math.abs(o.x - e.x) < w.splash && Math.abs(o.z - e.z) < 5) popBot(o);
        }
        else { e.got = 1; G.hit++; G.combo++; b.dead = e.kind === 'lion'; points(100, e.kind === 'lion' ? 'Great catch!' : "It's good!"); Sound.play('flip'); burst(e.x, 3, e.z, 14); }
        break;
      }
      if (w.toast) for (const e of ents) if (e.kind === 'broc' && !e.big && !e.dead && Math.abs(e.z - p.z) < reach + .8 && Math.abs(e.x - p.x) < 1.5) { kill(e); points(50, 'Toasted!'); burst(e.x, e.y, e.z, 12, ['#3f9b3a', '#ff9a1f', '#ffd23c'], 7); Sound.play('toast'); }
      if (w.smash) for (const e of ents) if (e.kind === 'block' && !e.tall && !e.dead && Math.abs(e.z - p.z) < reach && Math.abs(e.x - p.x) < 1.15) clearIt(e);
    }

    /* everything on the road */
    const live = G.mode === 'run', magnet = G.mel > 0 || G.fetch > 0;
    for (const e of ents) {
      e.age += dt; e.z += (speed + e.vz) * dt;
      if (e.fall) e.y = Math.max(1.2, 1.2 + (-e.z - 16) * .12);
      if (e.up) { e.y += dt * 6; e.z -= speed * dt * .7; if (e.y > 16) kill(e); }
      if (e.slide) { e.x = clamp(e.bx + Math.sin(e.age * 1.7) * 1.9 * e.slide, -2.5, 2.5); }
      if (e.kind === 'bot') { e.m.rotation.z = Math.sin(e.age * 7) * .09; e.y = Math.abs(Math.sin(e.age * 6)) * .25; e.toss -= e.z > -75 ? dt : 0; if (live && e.toss < 0 && e.z < -28) { e.toss = 2.6; toss(e.x, 1.8, e.z, 17); } }
      if (e.kind === 'lion') { e.m.rotation.y = Math.sin(e.age * 4) * .2; if (e.got || e.z > -17) { e.x += (e.x > 0 || (e.x === 0 && G.x < 0) ? 1 : -1) * dt * 12; e.y = Math.abs(Math.sin(e.age * 9)) * .7; } }
      if (e.kind === 'broc' && e.arc) e.y = 1.1 + Math.max(0, Math.sin(clamp((e.z - e.z0) / -e.z0, 0, 1) * Math.PI)) * 2.4;
      if (e.spin) e.m.rotation.y += e.spin * dt;
      const food = 'coin gold card'.includes(e.kind);
      if (food && magnet && e.z > -17) { const k = Math.min(1, dt * 9); e.x += (G.x - e.x) * k; if (!e.fall) e.y += (G.y + 1.2 - e.y) * k; }
      const near = Math.abs(e.x - G.x);
      if (live && !e.dead) {
        if (food) { if (near < 1.35 && Math.abs(e.z) < 2.4 && Math.abs(e.y - G.y - 1.2) < 2.1) take(e); }
        else if (e.kind === 'ramp') { if (!e.got && near < 1.3 && e.z > -1.4 && e.z < 2 && G.y < 1.2) { e.got = 1; G.vy = 16.4; G.air = true; G.y = Math.max(G.y, .8); G.flipTo = 1; G.flip = 0; Sound.play('flip'); if (e.mic) G.hit++; } }
        else if (e.kind === 'hole') {
          if (G.mel > 0 && G.melZ < 0 && e.z > -12) clearIt(e);
          else if (near < 1.2 && Math.abs(e.z) < 1.7 && G.y < .35 && G.ghost <= 0 && G.safe <= 0) { wipeout(e); break; }
        }
        else if (e.kind === 'block' || e.kind === 'bot' || e.kind === 'broc') {
          if (G.mel > 0 && G.melZ < 0 && e.z > -15) clearIt(e);
          else if (near < 1.5 && e.z > -2.2 - e.d && e.z < 1.9 + e.d && G.y < (e.kind === 'broc' ? 1 : e.h) + (e.kind === 'broc' ? e.y - 1.1 : 0)) {
            if (G.ghost > 0) { if (!e.thru) { e.thru = 1; points(30, 'Boo!'); } }
            else if (G.dash > 0) { clearIt(e); pop('Smash!'); }
            else if (G.safe <= 0) {
              /* a side bump only slows him down; driving straight into something big ends it */
              if ((e.tall && near < 1.25 && e.z < -1.2 - e.d + 1.4) || e.big) { wipeout(e); break; }
              if (e.tall) G.lane = G.last; crash(e.kind, e);
            }
          }
        }
      }
      if (e.z > 14) kill(e);
      e.m.position.set(e.x, e.y + (food ? Math.sin(e.age * 4) * .12 : 0), e.z);
    }
    for (const a of [ents, balls, melShots]) for (let i = a.length; i--;) if (a[i].dead) { scene.remove(a[i].m); a.splice(i, 1); }

    for (const s of melShots) {
      const p = s.m.position, e = s.e, tx = e ? e.x : crab.position.x, ty = e ? e.y + 1.1 : 3, tz = e ? e.z : crab.position.z + 2;
      const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz), go = 85 * dt;
      s.m.rotation.z += dt * 14;
      if ((e && e.dead) || (!e && (!G.boss || G.boss.down)) || !live) s.dead = true;
      else if (d < go + 1.2) { s.dead = true; if (e) clearIt(e); else hurt(2); }
      else { p.x += dx / d * go; p.y += dy / d * go; p.z += dz / d * go; }
    }
    /* Uncle Mel rides in front and clears the road */
    if (mel.visible) {
      fires.forEach((f, i) => f.scale.set(1 + Math.random() * .35, 1 + Math.random() * .35, .75 + Math.random() * .8 + (G.melShot > .1 ? .5 : 0)));
      if (Math.random() < dt * 30) burst(mel.position.x + (Math.random() < .5 ? -.6 : .6), 1.4, G.melZ + 3.4, 1, ['#ff5a1f', '#ffb01f', '#5a5f6b'], 2);
      G.mel -= dt; G.melAge += dt; G.melZ += ((G.mel > 0 ? -8 : -80) - G.melZ) * dt * (G.mel > 0 ? 3.2 : 1.1);
      mel.position.set(G.x * .4 + Math.sin(G.clock * 3) * 2.3, Math.abs(Math.sin(G.clock * 4.5)) * .35, G.melZ);
      mel.rotation.set(G.melAge < 1.2 ? .4 : 0, 0, Math.cos(G.clock * 3) * -.22);
      mHead.rotation.y += ((G.melAge < 2.8 || (G.mel < 1.6 && G.mel > 0) ? Math.PI : 0) - mHead.rotation.y) * dt * 8;
      /* Mel's flaming footballs aims at the closest thing in the way, in any lane */
      G.melShot -= dt;
      if (live && G.mel > 0 && G.melZ < -3 && G.melShot <= 0) {
        let aim = null;
        for (const e of ents) if (!e.dead && !e.aimed && (e.kind === 'block' || e.kind === 'bot' || e.kind === 'broc' || e.kind === 'hole') && e.z < G.melZ - 2 && e.z > -72 && (!aim || e.z > aim.z)) aim = e;
        const boss = !aim && G.boss && !G.boss.down;
        if (aim || boss) {
          if (aim) aim.aimed = 1;
          const m = M.mesh('fireball', M.glow); m.position.set(mel.position.x, 2, G.melZ - 2); scene.add(m); melShots.push({ m, e: aim });
          G.melShot = boss ? .8 : .16; Sound.play('shoot'); burst(mel.position.x, 2.1, G.melZ - 2.4, 3, ['#ffd23c', '#ff7a1a'], 3);
        }
      }
      if (G.melZ < -62) mel.visible = false;
    }

    for (const s of segs) { s.position.z += speed * dt; if (s.position.z > 24) { s.position.z -= segs.length * M.L; dress(s, t + 150 / speed); } }
  }
  function toss(x, y, z, vz) { const l = clamp(Math.round(x / RULES.lane) + 1, 0, 2); put('broc', 'broc', l, z, { x: lx(l), y, vz, spin: 6, d: .3, h: 1.2, arc: 1, z0: z }); }

  /* ---------- boss ---------- */
  function startBoss() { G.boss = { hp: RULES.bossHp, atk: 3, x: 0, n: 0 }; crab.visible = true; crab.position.set(0, 14, -30); crab.scale.setScalar(1); $('boss').hidden = false; banner(C.boss.name, 'Line up and fire!'); Sound.music('boss'); Sound.play('mel'); }
  function bossTick(dt) {
    const b = G.boss, p = crab.position; if (b.down) return;
    p.y += (Math.abs(Math.sin(G.clock * 5)) * .4 - p.y) * dt * 4;
    b.x = Math.sin(G.t * .85) * 2.4; p.x += (b.x - p.x) * dt * 2.4; p.z += (-27 - p.z) * dt * 3; crab.rotation.z = Math.sin(G.clock * 5) * .04;
    clawL.rotation.x = -.3 + Math.sin(G.clock * 4) * .35; clawR.rotation.x = -.3 + Math.cos(G.clock * 4) * .35; clawL.rotation.z = .2; clawR.rotation.z = -.2;
    b.flash = Math.max(0, (b.flash || 0) - dt); crab.scale.setScalar(1 + b.flash * .5);
    b.atk -= dt;
    if (b.atk < 0 && !b.aim) { const a = Math.random() < .55 ? clamp(G.lane, 0, 2) : Math.random() * 3 | 0; b.aim = [a]; if (b.n > 2 && b.n % 2) b.aim.push((a + 1 + (Math.random() * 2 | 0)) % 3); b.wait = clamp(.85 / Math.sqrt(G.danger), .5, 1.1); b.aim.forEach(l => strips[l].visible = true); Sound.play('warn'); }
    if (b.aim) { b.wait -= dt; if (b.wait < 0) { b.aim.forEach(l => { strips[l].visible = false; put('broc', 'broc', l, -24, { y: 3, vz: 3, spin: 6, d: .3, h: 1.2, arc: 1, z0: -24, big: 1 }).m.scale.setScalar(1.7); }); b.aim = null; b.atk = 1.15; b.n++; const l = Math.random() * 3 | 0; if (b.n % 6 === 3) put('gold', 'gold', l, -46, { y: 1.4, spin: 2 }); else { coin(l, -40); coin(l, -44); } } }
  }
  function hurt(n) { const b = G.boss; b.hp -= n; b.flash = .12; G.combo += .5; points(30); Sound.play('hit'); burst(crab.position.x, 3.4, -24, 5, ['#ffb14a', '#ffffff']); if (b.hp <= 0) { b.down = true; finish(true); } }
  function finish(won) {
    G.mode = 'party'; G.won = won; G.end = won ? 4 : 2.4; G.face = 5; strips.forEach(s => s.visible = false); ents.forEach(e => { if (e.kind !== 'happy') { burst(e.x, 1.2, e.z, 4); kill(e); } });
    if (won) { const left = Math.max(0, TOTAL - G.t); G.score += (1000 + Math.round(left) * 50) * L.score; banner(C.boss.short + ' is our friend now!', `+${1000 * L.score} and a time bonus`, 3800); Sound.play('win'); burst(crab.position.x, 4, -24, 90, undefined, 14); } else banner('Time is up!', C.boss.short + ' ran away', 2400);
  }
  const STAR = document.querySelector('.wal svg').outerHTML;
  function bank() { if (G.banked || !G.stat) return; G.banked = true; wallet += G.stat.coins; store.set('wallet', wallet); showWallet(); }
  const showWallet = () => document.querySelectorAll('.wn').forEach(e => e.textContent = wallet.toLocaleString());
  function results() {
    G.mode = 'end'; Sound.stop(); $('hud').hidden = true; crab.visible = false;
    const s = Math.round(G.score), best = store.get(bestKey(), 0); if (s > best) store.set(bestKey(), s);
    $('endt').textContent = G.won ? 'City saved!' : G.cause ? 'Wipeout!' : 'What a ride!'; $('final').textContent = s.toLocaleString(); $('rec').textContent = s > best ? 'New high score!' : 'Best score: ' + best.toLocaleString();
    $('stats').innerHTML = [['bots', 'Bots'], ['coins', 'Coins'], ['flips', 'Backflips'], ['saves', 'Saves used']].map(([k, n]) => `<div><b>${G.stat[k]}</b>${n}</div>`).join('');
    const boss = C.cards.length - 1, got = i => i === boss ? G.won : G.cards.includes(i), miss = C.cards.filter((c, i) => i < boss && !got(i)).map(c => c[0]);
    $('cards').innerHTML = C.cards.map((c, i) => got(i) ? `<div><b>${i === boss ? 'Boss prize: ' : ''}${c[0]}</b>${c[1]}</div>` : '').join('') + (miss.length ? `<div class="no">Postcards still to find: ${miss.join(', ')}</div>` : '') + (G.won ? '' : `<div class="no">Beat ${C.boss.short} to win the last postcard</div>`);
    bank(); $('earn').innerHTML = STAR + `<span>+${G.stat.coins} coins! Total: ${wallet.toLocaleString()}</span>`;
    $('end').hidden = false; $('end').scrollTop = 0;
  }

  /* ---------- draw ---------- */
  const skyA = new T.Color(), skyB = new T.Color(), fogC = new T.Color('#c9ecff'), topC = new T.Color('#2f9df2'), hx = c => '#' + c.getHexString(); let skyKey = '';
  function draw(dt) {
    const zi = G.mode === 'home' ? 0 : Math.min(4, Math.max(0, G.zone ?? 0)), Z = C.zones[zi], k = Math.min(1, dt * 2), home = G.mode === 'home', into = home ? 0 : G.t - zi * RULES.zone, stop = !home && zi < 3 && into > STOP_AT + 1 ? C.stops[zi] : null, sky = stop?.sky || Z.sky;
    topC.lerp(skyA.set(sky[0]), k); fogC.lerp(skyB.set(sky[1]), k); scene.fog.color.copy(fogC);
    const key = hx(topC) + hx(fogC); if (key !== skyKey) { skyKey = key; $('sky').style.background = `linear-gradient(${hx(topC)},${hx(fogC)} 52%)`; }
    for (const f of FAR) fars[f].visible = f === Z.far;
    for (const l of lands) l.m.visible = !home && G.t >= l.from && G.t < l.to;
    for (const b of bats) { b.visible = !!stop?.bats; if (!b.visible) continue; const [a, x, y, z, s] = b.p, w = (G.clock * 15 + z) % 95; b.position.set(x + Math.sin(G.clock * 1.7 + a) * 2.4, y + Math.sin(G.clock * 2.3 + a) * 1.1, -96 + w); b.scale.set(s, s * (.35 + Math.abs(Math.sin(G.clock * 13 + a)) * 1.6), s); b.rotation.z = Math.sin(G.clock * 1.7 + a) * .3; }
    fars.clouds.position.x = Math.sin(G.clock * .02) * 40;
    const hill = home ? 0 : Math.sin(G.clock * .55) * (Z.hill || 0), crook = stop?.crooked && into < RULES.zone - RULES.micro + 2;
    M.bend.value.x += ((G.mode === 'home' ? 0 : crook ? Math.sin(G.clock * 1.9) * (calm ? .002 : .0062) : Math.sin(G.clock * .23) * (Z.straight || stop?.straight ? .0003 : .0013)) - M.bend.value.x) * k; M.bend.value.y += (.0011 + hill - M.bend.value.y) * k;
    const gh = G.ghost > 0, blink = G.safe > 0 && (G.clock * 12 | 0) % 2; M.hero.transparent = gh; M.hero.opacity = gh ? (G.ghost < 1 && blinkOn() ? .8 : .38) : 1; M.hero.emissive.set(gh ? '#1f6fff' : blink ? '#7a2a2a' : '#000000');
    for (let i = 0; i < N; i++) { const b = bits[i]; if (b.life <= 0 && !b.on) continue; b.life -= dt; b.on = b.life > 0; b.vy -= 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; dm.position.set(b.x, b.y, b.z); dm.rotation.set(b.r, b.r += dt * 6, 0); dm.scale.setScalar(b.on ? b.s : 0); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix); }
    conf.instanceMatrix.needsUpdate = true;
    dog.rotation.y = Math.sin(G.clock * 1.3) > .75 ? 2.2 : 0; for (const f of jets) { const k = f.big || 1.1; f.scale.set(k, k, .5 + Math.random() * .5 + (G.dash > 0 ? 1.4 : 0)); } capeM.rotation.x = G.mode === 'home' ? -.1 : -.3 + Math.sin(G.clock * 14) * .1; dog.position.y = dogY + Math.abs(Math.sin(G.clock * 7)) * (G.fetch > 0 ? .3 : .05);
    if (G.mode === 'home') {
      hero.position.set(0, 0, 0); blob.position.set(0, .03, 0); blob.visible = true; tilt.rotation.set(0, 0, 0); hero.rotation.y = inGarage ? G.clock * .9 + 2.2 : 2.55 + Math.sin(G.clock * .5) * .55; hHead.rotation.set(0, Math.sin(G.clock * .9) * .25, 0); hagen.rotation.y = 0;
      const tallS = cam.aspect < 1; cam.position.set(0, tallS ? 3.9 : 3.4, tallS ? (innerHeight < 740 ? 9.2 : 7.7) + (inGarage ? 1.4 : 0) : 9); cam.lookAt(0, (tallS ? 1.25 : 1.4) - (inGarage ? (tallS ? 2.75 : 2.6) : 0), 0);
    } else {
      hero.rotation.y = 0; hagen.rotation.y += ((G.face > 0 ? Math.PI : 0) - hagen.rotation.y) * Math.min(1, dt * 9); hHead.rotation.set(0, 0, G.face > 0 ? Math.sin(G.clock * 9) * .15 : 0);
      const s = calm ? 0 : G.shake * .5; cam.position.set(G.x * .62 + (Math.random() - .5) * s, 5.7 + G.y * .32 + (Math.random() - .5) * s, 9.6 + (G.dash > 0 ? 1.2 : 0)); cam.lookAt(G.x * .5, 2 + G.y * .3, -9);
    }
    R.render(scene, cam);
  }
  const blinkOn = () => (G.clock * 10 | 0) % 2;
  const zs = [...$('zones').children]; const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  function hud() { $('guide').hidden = !(G.mode === 'run' && G.t < 7);
    const left = Math.max(0, Math.ceil(TOTAL - G.t)); txt('clock', (left / 60 | 0) + ':' + String(left % 60).padStart(2, '0')); txt('score', Math.round(G.score).toLocaleString()); const m = mult(); txt('mult', m > 1 ? 'x' + m : '');
    zs.forEach((e, i) => e.style.setProperty('--w', clamp((G.t - i * RULES.zone) / (i < 4 ? RULES.zone : RULES.boss) * 100, 0, 100) + '%'));
    $('ghost').style.setProperty('--p', (G.ghost > 0 ? G.ghost / RULES.ghostTime : G.ghostCh / RULES.ghostWait) * 100 + '%'); $('ghost').classList.toggle('rdy', G.ghostCh >= RULES.ghostWait);
    const gun = G.gold > 0; $('fire').classList.toggle('gun', gun); $('fire').style.setProperty('--p', gun ? G.gold / RULES.gunTime * 100 + '%' : '0%'); txt('firelab', gun ? 'Hold!' : 'Shoot'); [...$('resc').children].forEach((e, i) => e.classList.toggle('off', i >= G.saves)); txt('coins', String(G.stat.coins));
    if (G.boss) $('boss').querySelector('i').style.width = Math.max(0, G.boss.hp / RULES.bossHp * 100) + '%';
  }

  /* ---------- screens and controls ---------- */
  let paused = false;
  function home() { if (location.search.startsWith('?save=') && !standalone) carrySave(); reset(); G.mode = 'home'; hagen.rotation.y = 0; $('home').hidden = false; $('hud').hidden = $('end').hidden = $('paused').hidden = true; txt('best', 'Best score: ' + store.get(bestKey(), 0).toLocaleString()); }
  function pickCity(c) { city = c; C = CITIES[c]; store.set('city', c); buildCity(); home(); draw(2); }
  function pickLevel(l) { level = l; L = LEVELS[l]; store.set('level', l); document.querySelectorAll('.levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l)); }
  document.querySelectorAll('.levels button').forEach(b => { b.onclick = () => pickLevel(b.dataset.l); });
  document.querySelectorAll('.cities button').forEach(b => { b.onclick = () => pickCity(b.dataset.c); });
  function play() { Sound.start(); reset(); $('home').hidden = $('end').hidden = true; $('hud').hidden = false; Sound.music('run'); }
  function pause(p) { if (p && !(G.mode === 'run' || G.mode === 'party')) return; paused = p; $('paused').hidden = !p; p ? Sound.pause() : Sound.resume(); }
  const swap = d => { ride = (ride + d + M.rides.length) % M.rides.length; buildRide(); };
  $('prev').onclick = () => swap(-1); $('next').onclick = () => swap(1); $('play').onclick = $('again').onclick = play; $('tohome').onclick = home;
  $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('quit').onclick = () => { bank(); pause(false); Sound.stop(); home(); };
  $('sound').onclick = () => { $('sound').textContent = 'Sound: ' + (Sound.toggle() ? 'on' : 'off'); };
  /* ---------- full screen ----------
     iPad and iPhone: Safari leaves full screen on any swipe down, which is our Dash, so there we show how to add
     the game to the Home Screen instead. That opens full screen and keeps every swipe. */
  const root = document.documentElement, isApple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const canFull = document.fullscreenEnabled && !!root.requestFullscreen, embedded = window.top !== window;
  const showFull = () => { const on = !!document.fullscreenElement; document.querySelectorAll('.fsb').forEach(b => b.hidden = standalone || (isApple ? embedded : !canFull)); document.querySelectorAll('.fst').forEach(b => b.textContent = on ? 'Exit full screen' : 'Full screen'); $('full').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); };
  $('full').onclick = $('fullp').onclick = () => {
    if (isApple) { carrySave(); $('addhome').hidden = false; return; }
    (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen({ navigationUI: 'hide' })).catch(() => { });
  };
  $('addok').onclick = () => { $('addhome').hidden = true; };
  addEventListener('fullscreenchange', () => { showFull(); if (!document.fullscreenElement) pause(true); }); showFull();
  $('ghost').onpointerdown = ghost;
  let firePid = null; const letGo = e => { if (!e || e.pointerId === firePid) { firePid = null; G.hold = false; } };
  $('fire').onpointerdown = e => { firePid = e.pointerId; G.hold = true; fire(); }; $('fire').onclick = e => e.detail === 0 && fire(); $('fire').oncontextmenu = e => e.preventDefault();
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, letGo); addEventListener('blur', () => letGo());
  addEventListener('keyup', e => { if (e.key === ' ') G.hold = false; });
  $('ghost').onclick = e => e.detail === 0 && ghost();
  addEventListener('visibilitychange', () => document.hidden && pause(true));
  let sx, sy, pid = null;
  addEventListener('pointerdown', e => { if (e.target.closest('button,.cover')) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY; });
  addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return; const dx = e.clientX - sx, dy = e.clientY - sy, far = 26; if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1); else dy < 0 ? jump() : dash(); pid = null;
  });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => pid = null);
  document.addEventListener('touchmove', e => { if (!e.target.closest('.cover')) e.preventDefault(); }, { passive: false });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setKeys(false); }, true);
  /* a mouse click must not leave a button focused, or Space and Enter would press it again */
  addEventListener('click', e => { if (e.detail > 0) e.target.closest('button')?.blur(); });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase(), open = id => !$(id).hidden;
    if (k === 'enter') {
      if (e.repeat || document.activeElement?.tagName === 'BUTTON') return;
      const b = open('how') ? 'howx' : open('addhome') ? 'addok' : open('garage') ? null : open('paused') ? 'resume' : open('end') ? 'again' : open('home') ? 'play' : null;
      if (b) { e.preventDefault(); setKeys(true); $(b).click(); } return;
    }
    if (open('how')) return;
    const f = { arrowleft: () => move(-1), a: () => move(-1), arrowright: () => move(1), d: () => move(1), arrowup: jump, w: jump, arrowdown: dash, s: dash, ' ': () => { G.hold = true; fire(); }, g: ghost, p: () => pause(!paused), escape: () => pause(!paused) }[k];
    if (!f || e.repeat || (G.mode !== 'run' && G.mode !== 'party')) return; e.preventDefault(); setKeys(true); f();
  });

  /* ---------- how to play: pictures are snapshots of the real game models ---------- */
  let inGarage = false;
  function garage(open) {
    if (open) { if (G.mode !== 'home') home(); if (!iconsDone) { shootIcons(); iconsDone = true; } }
    inGarage = open; pick = null; $('garage').hidden = !open; $('home').hidden = open; buildRide(); if (open) { stock(); $('items').scrollTop = 0; }
  }
  let tab = 'paint';
  /* you always have one color and one blaster on, so those swap instead of coming off */
  const isPaint = k => PAINTS.some(p => p[0] === k), swaps = k => isPaint(k) || !!WEAPONS[k], wearing = k => isPaint(k) ? paint === k : WEAPONS[k] ? weapon === k : gear.includes(k), priceOf = k => WEAPONS[k]?.cost ?? PAINTS.concat(GEAR).find(p => p[0] === k)[2];
  function stock() {
    const tile = (k, n, c, pic) => `<button data-k="${k}" class="${wearing(k) ? 'on' : ''}" aria-pressed="${pick === k}">${pic}<span>${n}</span><em>${wearing(k) ? 'On' : owned.includes(k) ? 'Yours' : STAR + c}</em></button>`;
    const stockCol = M.rides[ride].stock;
    $('tabs').innerHTML = TABS.map(([k, n]) => `<button data-t="${k}" aria-pressed="${tab === k}">${n}</button>`).join('');
    $('items').innerHTML = tab === 'paint' ? PAINTS.map(([k, n, c]) => tile(k, n, c, `<i style="background:${k === 'stock' ? stockCol : M.paints[k][0]}"></i>`)).join('')
      : tab === 'gun' ? Object.entries(WEAPONS).map(([k, w]) => tile(k, w.name, w.cost, `<img src="${pics['gun_' + k]}" alt="">`)).join('')
      : GEAR.filter(g => g[3] === tab).map(([k, n, c]) => tile(k, n, c, `<img src="${pics[k]}" alt="">`)).join('');
    $('about').textContent = WEAPONS[pick] ? WEAPONS[pick].about : '';
    const b = $('buy'); b.disabled = !pick;
    if (!pick) b.textContent = 'Tap an item'; else if (!owned.includes(pick)) { const need = priceOf(pick) - wallet; b.disabled = need > 0; b.textContent = need > 0 ? `Need ${need} more` : `Buy for ${priceOf(pick)}`; }
    else if (wearing(pick)) { b.disabled = swaps(pick); b.textContent = swaps(pick) ? 'It is on!' : 'Take off'; } else b.textContent = WEAPONS[pick] ? 'Use this' : 'Put on';
    showWallet();
  }
  $('items').onclick = e => { const b = e.target.closest('button'); if (!b) return; pick = b.dataset.k; const y = $('items').scrollTop; buildRide(); stock(); $('items').scrollTop = y; };
  $('buy').onclick = () => {
    if (!pick) return; const k = pick, y = $('items').scrollTop;
    if (!owned.includes(k)) { const c = priceOf(k); if (wallet < c) return; wallet -= c; owned.push(k); Sound.start(); setTimeout(() => Sound.play('win'), 60); }
    else if (gear.includes(k)) { gear = gear.filter(g => g !== k); pick = null; store.set('gear', gear); buildRide(); stock(); $('items').scrollTop = y; return; }
    if (isPaint(k)) paint = k; else if (WEAPONS[k]) weapon = k; else { gear = gear.filter(g => !(SLOT[g] && SLOT[g] === SLOT[k]) && g !== k); gear.push(k); }
    for (const [n, v] of [['wallet', wallet], ['owned', owned], ['paint', paint], ['gear', gear], ['weapon', weapon]]) store.set(n, v);
    buildRide(); stock(); $('items').scrollTop = y;
  };
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; pick = null; buildRide(); stock(); $('items').scrollTop = 0; };
  $('garb').onclick = $('gare').onclick = () => garage(true); $('gback').onclick = () => garage(false);
  const pics = {};
  function shootIcons() {
    const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 100), out = document.createElement('canvas'), g = out.getContext('2d'); out.width = out.height = 174;
    s.add(new T.HemisphereLight('#ffffff', '#93a0c0', .75)); const l = new T.DirectionalLight('#fff4dc', .6); l.position.set(-4, 8, 7); s.add(l);
    R.setPixelRatio(1); R.setSize(174, 174, false);
    const snap = k => {
      const o = new T.Group();
      if (k === 'mel') { const h = M.mesh('melHead'); h.position.copy(mHead.position); o.add(M.mesh('bike'), h); o.rotation.y = 2.6; } else { o.add(M.mesh(k)); o.rotation.y = { coin: .5, cablecar: .6, cliff: -.5, ramp: .6, gold: .6, shades: 2.7, horns: .3, cape: .4, ballHead: 2.6, wheel62: 1, booster: .7, doghat: .4, dogcape: .5, dogjet: .6, dogcrown: 2.8 }[k] ?? (k.startsWith('gun_') ? 2.2 : .2); }
      s.add(o); const b = new T.Box3().setFromObject(o), m = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2; c.position.set(m.x, m.y + r * (k === 'hole' ? 2.6 : 1.1), m.z + r * 3.4); c.lookAt(m); c.zoom = { mel: 1.5, gold: 1.5, hole: 1.35, bot: 1.2, crab: 1.25, cablecar: 1.2, ramp: 1.2 }[k] || 1.1; c.far = r * 9; c.updateProjectionMatrix();
      const by = M.bend.value.y, bx = M.bend.value.x; M.bend.value.set(0, 0); R.render(s, c); M.bend.value.set(bx, by); g.clearRect(0, 0, 174, 174); g.drawImage($('c'), 0, 0, 174, 174); s.remove(o); return out.toDataURL();
    };
    document.querySelectorAll('#how img').forEach(i => { i.src = snap(i.dataset.m); });
    for (const [k] of GEAR) pics[k] = snap(k === 'wheels' ? 'wheel62' : k); for (const k in WEAPONS) pics['gun_' + k] = snap('gun_' + k);
    size();
  }
  let iconsDone = false;
  function how(open) { if (open && !iconsDone) { shootIcons(); iconsDone = true; } $('how').hidden = !open; $('how').scrollTop = 0; }
  $('howb').onclick = $('howp').onclick = $('howe').onclick = () => how(true); $('howx').onclick = () => how(false);

  buildRide(); buildCity(); pickLevel(level); home(); showWallet();
  let last = 0, slowF = 0, manual = false;
  function frame(now) {
    if (manual) return; requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05); if (paused) return;
    if (G.mode === 'run') { slowF += raw > .024 ? 1 : -1; slowF = Math.max(0, slowF); if (slowF > 50 && dpr > 1) { dpr = Math.max(1, dpr - .4); slowF = 0; size(); } }
    step(dt); draw(dt); if (G.mode !== 'home' && G.mode !== 'end') hud();
  }
  requestAnimationFrame(frame);
  window.Hagen = { pickLevel, setWeapon(w) { weapon = w; buildRide(); }, garage, pickCity, step, draw, hud, play, home, move, jump, dash, ghost, fire, swap, get G() { return G; }, get ents() { return ents; }, get melShots() { return melShots; }, hold() { manual = true; }, info: R.info };
}
