"use strict";
const $ = (s) => document.querySelector(s),
  cv = $("#c"),
  g = cv.getContext("2d"),
  ui = $("#ui"),
  hud = $("#hud");
const TAU = Math.PI * 2,
  CELL = 12,
  GX = 18,
  GY = 88,
  AW = 540,
  STEP = 1 / 120,
  CAP = 380,
  STAGES = 24;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- save ---------- */
const DEF = {
  v: 1,
  coins: 0,
  stars: {},
  up: { pan: 0, start: 0, luck: 0, riot: 0, heat: 0, coin: 0 },
  skin: 0,
  own: [0],
  ach: {},
  day: "",
  streak: 0,
  best: 0,
  tot: { blocks: 0, pops: 0, riots: 0, bosses: 0, peak: 0 },
  opt: { sfx: 1, mus: 1, shake: calm ? 0 : 1, theme: 0 },
};
let S = structuredClone(DEF);
const save = () => Platform.save(S);
const UPS = [
  ["pan", "Wider pan", "More room to catch", 120],
  ["start", "Extra kernels", "Start each life with one more", 260],
  ["luck", "Lucky gifts", "Gift blocks show up more often", 100],
  ["riot", "Longer riot", "One more second of riot", 140],
  ["heat", "Quick heat", "Popcorn turns back to gold sooner", 180],
  ["coin", "Extra butter", "15% more coins", 160],
];
const upCost = (k, c) => Math.round((c * 1.75 ** S.up[k]) / 10) * 10;
const ACH = [
  ["first", "First pop", "Split a kernel", 20, () => S.tot.pops >= 1],
  [
    "hundred",
    "Full bucket",
    "Have 100 kernels at once",
    60,
    () => S.tot.peak >= 100,
  ],
  [
    "three",
    "Overflow",
    "Split kernels 3,000 times",
    150,
    () => S.tot.pops >= 3000,
  ],
  [
    "blocks",
    "Hungry crowd",
    "Break 10,000 blocks",
    120,
    () => S.tot.blocks >= 1e4,
  ],
  [
    "big",
    "Clean plate",
    "Break 100,000 blocks",
    500,
    () => S.tot.blocks >= 1e5,
  ],
  ["riot", "Ringleader", "Start 25 riots", 150, () => S.tot.riots >= 25],
  ["boss", "Bye, Bernie", "Beat the first boss", 100, () => S.stars[6]],
  [
    "perfect",
    "Five star show",
    "Get 3 stars on 12 stages",
    300,
    () => Object.values(S.stars).filter((s) => s === 3).length >= 12,
  ],
  ["end", "Night shift", "Score 5,000 in Endless", 250, () => S.best >= 5000],
  ["credits", "Roll credits", "Beat all 24 stages", 600, () => S.stars[24]],
];
let toastT;
function toast(h) {
  const t = $("#toast");
  t.innerHTML = h;
  t.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("on"), 2600);
}
function achieve() {
  for (const [k, n, , c, ok] of ACH)
    if (!S.ach[k] && ok()) {
      S.ach[k] = 1;
      S.coins += c;
      toast(`Trophy: ${n}<br>+${c} coins`);
      Sound.play("gift");
      Platform.msg("player_got_achievement");
      save();
      break;
    }
}

/* ---------- view ---------- */
let vw,
  vh,
  sc,
  ox,
  oy,
  H = 900,
  dpr,
  bgC,
  world = 0;
function resize() {
  vw = Math.max(1, innerWidth);
  vh = Math.max(1, innerHeight);
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = vw * dpr;
  cv.height = vh * dpr;
  const old = H;
  H = clamp((AW * vh) / vw, 860, 1140);
  sc = Math.min(vw / AW, vh / H);
  ox = (vw - AW * sc) / 2;
  oy = (vh - H * sc) / 2;
  Object.assign(hud.style, {
    left: ox + "px",
    top: oy + "px",
    width: AW * sc + "px",
    height: H * sc + "px",
  });
  hud.style.setProperty("--u", sc + "px");
  hud.style.setProperty("--side", ox);
  hud.classList.toggle("wide", ox > 170);
  hud.classList.toggle("beside", ox > 52 && ox <= 170); // just enough room beside the screen for the Riot button
  document.documentElement.style.setProperty("--ox", ox + "px");
  document.documentElement.style.setProperty("--top", 71 * sc + 8 + "px");
  document.body.classList.toggle("roomy", ox > 170);
  document.body.classList.toggle("snug", ox > 170 && ox <= 330); // phones held sideways, small windows
  if (G) G.pan.y = H - 112;
  if (old !== H && G)
    for (const b of G.balls) if (b.y > G.pan.y - 8) b.y = G.pan.y - 9;
  paintBg();
}
// the bottom bar of the screen frame: on the screen edge on phones, a little above it where scenery shows beside the screen
const footOf = (ox, oy, sc, H) =>
  ox <= 60 ? H + Math.max(0, oy) / sc - 5 : H - 20;
const paintBg = () => {
  bgC = scenery(theme(), world, vw, vh, dpr);
};
function scenery(th, world, vw, vh, dpr) {
  // also paints the small previews in Settings
  const H = clamp((AW * vh) / vw, 860, 1140),
    sc = Math.min(vw / AW, vh / H),
    ox = (vw - AW * sc) / 2,
    oy = (vh - H * sc) / 2;
  const w = th.looks ? th.looks[world] : WORLDS[world],
    c = document.createElement("canvas");
  c.width = vw * dpr;
  c.height = vh * dpr;
  const b = c.getContext("2d");
  b.scale(dpr, dpr);
  b.fillStyle = w.bg[1];
  b.fillRect(0, 0, vw, vh);
  const foot = footOf(ox, oy, sc, H);
  const lid = ox > 170 ? 66 : 0; // with the score beside the screen, scenery carries on above the frame
  // curtains, or the theme's own scene
  if (th.scene) {
    b.save();
    b.translate(ox, oy);
    b.scale(sc, sc);
    th.scene(b, w, -ox / sc, AW + ox / sc, -oy / sc, H + oy / sc, H);
    b.restore();
  } else {
    const fw = 46;
    for (let x = -20, i = 0; x < vw; x += fw, i++) {
      const q = b.createLinearGradient(x, 0, x + fw, 0);
      q.addColorStop(0, w.bg[1]);
      q.addColorStop(0.45, w.bg[0]);
      q.addColorStop(1, w.bg[1]);
      b.fillStyle = q;
      b.fillRect(x, 0, fw + 1, vh);
    }
  }
  if (ox > 60) {
    // valance over the side curtains, and a glow spilling out of the screen
    if (!th.scene) {
      const s = b.createRadialGradient(
        vw / 2,
        vh / 2,
        0,
        vw / 2,
        vh / 2,
        vw * 0.6,
      );
      s.addColorStop(0.3, world ? "rgba(255,255,255,.07)" : w.frame + "1c"); // a tint of the frame turns blue curtains to mud
      s.addColorStop(1, "rgba(0,0,0,.5)");
      b.fillStyle = s;
      b.fillRect(0, 0, vw, vh);
      b.save();
      b.translate(ox, oy);
      b.scale(sc, sc);
      const e = Math.ceil(ox / sc / 77) + 1;
      for (let r = 0; r < 3; r++)
        for (let i = -e; i < 7 + e; i++) {
          const x = ((i + (r % 2) / 2) * AW) / 7 - 33,
            y = H - 104 + r * 34;
          rr(b, "rgba(0,0,0,.35)", x - 3, y - 4, 72, 120, 22);
          const q = b.createLinearGradient(0, y, 0, y + 60);
          q.addColorStop(0, w.bg[0]);
          q.addColorStop(1, w.bg[1]);
          rr(b, q, x, y, 66, 120, 20);
          rr(b, "rgba(255,255,255,.13)", x + 10, y + 5, 46, 5, 3);
          rr(b, `rgba(16,0,8,${0.42 - r * 0.1})`, x, y, 66, 120, 20);
        }
      b.restore();
    }
    b.save();
    b.shadowColor = "rgba(0,0,0,.6)";
    b.shadowBlur = 40 * dpr;
    b.fillStyle = w.bg[1];
    b.fillRect(ox, oy + lid * sc, AW * sc, (Math.min(H, foot) - lid) * sc);
    b.restore();
  }
  b.translate(ox, oy);
  b.scale(sc, sc);
  const q = b.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, w.bg[1]);
  q.addColorStop(0.62, w.bg[0]);
  q.addColorStop(1, w.bg[1]);
  b.fillStyle = q;
  const over = Math.max(0, oy) / sc, // on very tall phones the screen runs on to both ends
    full = [0, lid - over, AW, Math.min(H + over, foot) - lid + over];
  b.fillRect(...full);
  // projector light and rows of seats
  b.save();
  b.beginPath();
  b.rect(...full);
  b.clip();
  beam(b, AW / 2, H + 60, -Math.PI / 2, 0.42, H * 1.25, (th.lamp || "#fff0c8") + "60");
  if (th.inner) th.inner(b, w, H);
  else
    for (let r = 0; r < 3; r++)
      for (let i = -1; i < 8; i++) {
        b.fillStyle = `rgba(20,0,10,${0.16 + r * 0.1})`;
        b.beginPath();
        b.roundRect(i * 80 + (r % 2) * 40 - 10, H - 74 + r * 26, 66, 90, 20);
        b.fill();
        b.strokeStyle = "rgba(255,220,190,.1)";
        b.lineWidth = 2;
        b.stroke();
      }
  const vig = b.createRadialGradient(
    AW / 2,
    H * 0.45,
    AW * 0.45,
    AW / 2,
    H * 0.45,
    H * 0.75,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(12,0,6,.5)");
  b.fillStyle = vig;
  b.fillRect(...full);
  b.restore();
  if (world === 2)
    for (let i = 0; i < 60; i++) {
      b.fillStyle = `rgba(255,255,255,${rnd(0.5, 0.1)})`;
      b.fillRect(rnd(AW), rnd(H * 0.7), 2, 2);
    }
  // marquee frame
  b.strokeStyle = "rgba(0,0,0,.45)";
  b.lineWidth = 14;
  b.strokeRect(5, 71, AW - 10, foot - 71);
  b.strokeStyle = w.frame;
  b.lineWidth = 9;
  if (th.glow) {
    b.shadowColor = w.frame;
    b.shadowBlur = 26 * dpr;
  }
  b.strokeRect(5, 71, AW - 10, foot - 71);
  b.shadowBlur = 0;
  b.strokeStyle = "rgba(255,255,255,.45)";
  b.lineWidth = 2;
  b.strokeRect(3, 69, AW - 6, foot - 67);
  if (ox > 170 && !th.scene) {
    // one unbroken valance across the whole stage, sized to the space above the screen
    const l = -ox / sc,
      r = AW - l,
      top = -oy / sc,
      W = 90,
      n = Math.ceil(r / W) + 1;
    for (const [c, d] of [
      ["rgba(0,0,0,.35)", 9],
      [w.frame, 4],
      [null, 0],
    ]) {
      const q = b.createLinearGradient(0, top, 0, 60);
      q.addColorStop(0, w.bg[1]);
      q.addColorStop(1, w.bg[0]);
      b.fillStyle = c || q;
      b.beginPath();
      b.rect(l, top, r - l, 34 + d - top);
      for (let i = -n; i < n; i++) {
        const x = AW / 2 + i * W;
        b.moveTo(x + W, 32 + d);
        b.ellipse(x + W / 2, 32 + d, W / 2, 24, 0, 0, Math.PI);
      }
      b.fill();
    }
    for (let i = -n; i < n; i++) {
      const x = AW / 2 + i * W;
      circ(b, w.frame, x, 37, 5);
      circ(b, "rgba(255,255,255,.5)", x - 1.5, 35.5, 1.6);
    }
  }
  return c;
}

/* ---------- game state ---------- */
let G = null,
  screen = "boot",
  demo = true;
const grid = document.createElement("canvas");
grid.width = grid.height = N * CELL * 2;
const gg = grid.getContext("2d");
gg.scale(2, 2);
const shadow = document.createElement("canvas");
shadow.width = shadow.height = N * CELL;
const sg = shadow.getContext("2d");
const rr = (g, c, x, y, w, h, r) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const wOf = (n) => Math.min(3, ((n - 1) / 6) | 0),
  isBoss = (n) => n % 6 === 0;

function shade(h, k) {
  const n = parseInt(h.slice(1), 16),
    f = (v) => clamp(v + k, 0, 255) | 0;
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const shades = {};
function paintCell(i) {
  const x = (i % N) * CELL,
    y = ((i / N) | 0) * CELL,
    c = G.cells[i];
  gg.clearRect(x, y, CELL, CELL);
  sg.clearRect(x, y, CELL, CELL);
  if (!c) return;
  sg.fillRect(x, y, CELL, CELL);
  const s = (shades[c.col] ||= [shade(c.col, 45), shade(c.col, -48)]);
  rr(gg, s[1], x + 0.3, y + 0.3, 11.4, 11.4, 2.8);
  rr(gg, c.col, x + 0.3, y + 0.3, 11.4, 9.2, 2.8);
  rr(gg, s[0], x + 1.4, y + 1.1, 9.2, 2.5, 1.2);
  if (c.hp > 1) {
    gg.strokeStyle = shade(c.col, 105);
    gg.lineWidth = 1.6;
    gg.beginPath();
    gg.roundRect(x + 1.8, y + 1.8, 8.4, 8.4, 2);
    gg.stroke();
  }
  if (c.t === 1) {
    rr(gg, "#2a0d14", x + 0.3, y + 0.3, 11.4, 11.4, 3);
    gg.fillStyle = "#ff5a1f";
    gg.beginPath();
    gg.arc(x + 6, y + 6, 3.6, 0, 7);
    gg.fill();
    gg.fillStyle = "#ffe14a";
    gg.fillRect(x + 5, y + 5, 2, 2);
  }
  if (c.t === 2) {
    rr(gg, "#e0218a", x + 0.3, y + 0.3, 11.4, 11.4, 2.4);
    rr(gg, "#ff6cc0", x + 1.4, y + 1.1, 9.2, 2.5, 1.2);
    gg.fillStyle = "#ffe14a";
    gg.beginPath();
    gg.moveTo(x + 6, y + 2);
    gg.lineTo(x + 10, y + 6);
    gg.lineTo(x + 6, y + 10);
    gg.lineTo(x + 2, y + 6);
    gg.fill();
  }
}
const put = (i, col, hp = 1, t = 0) => {
  G.cells[i] = { col, hp, t };
};

// a gentler start: stage 1 gets two steps of help, stages 2 and 3 get one; each loss in a row adds one more, three at most
let help = { n: 0, steps: 0 }; // extra steps for stage n, kept in memory only
const ease = (n, mode) => {
  if (demo || mode !== "stage") return 0;
  const early = n > 3 ? 0 : n === 1 ? 2 : 1;
  return Math.min(3, early + (n === help.n ? help.steps : 0));
};
function build(n, mode) {
  const wi = mode === "endless" ? (n - 1) % 4 : wOf(n);
  world = demo ? 0 : wi; // the menu always wears the theme's main colours
  Sound.fast = false;
  if (!demo) {
    Sound.world = world;
    Sound.mix();
  }
  const up = demo ? DEF.up : S.up,
    eased = ease(n, mode),
    wide = 112 + up.pan * 11 + eased * 12;
  G = {
    n,
    mode,
    eased, // fixed for the whole try, so a loss only helps the next one
    cells: new Array(N * N).fill(null),
    left: 0,
    total: 0,
    balls: [],
    parts: [],
    drops: [],
    texts: [],
    shots: [],
    soot: [],
    bumps: [],
    bar: null,
    boss: null,
    pan: {
      x: AW / 2,
      y: H - 112,
      base: wide,
      w: wide,
      vx: 0,
      sq: 0,
    },
    fx: {},
    riot: 0,
    riotT: 0,
    lives: 3,
    lost: 0,
    revived: false,
    coins: 0,
    score: 0,
    combo: 0,
    t: 0,
    idle: 0,
    shake: 0,
    freeze: 0,
    stage: "aim",
    end: 0,
    rowT: 0,
    tip: "",
    hits: 0,
    chain: 0,
  };
  const luck = 0.013 + up.luck * 0.003;
  if (mode === "endless") {
    for (let r = 0; r < 12; r++) endlessRow(r, r);
  } else if (isBoss(n)) {
    G.boss = {
      x: AW / 2,
      y: 230,
      r: 66,
      hp: [180, 320, 480, 700][wi],
      max: [180, 320, 480, 700][wi],
      hurt: 0,
      t: 0,
      cd: 3,
    };
    const cs = [WORLDS[wi].frame, "#fff6e0", WORLDS[wi].bh, "#ff8c2b"];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - 20.5, (y - 12) * 1.1);
        let c = null;
        if (y > 26 && y < 37 && (x + y * 2) % 14 < 8) c = cs[((y / 3) | 0) % 4];
        if ((x < 3 || x > 38) && y < 30) c = cs[(y >> 2) & 3];
        if (d > 100) c = null;
        if (c)
          put(
            y * N + x,
            c,
            wi > 1 && y > 33 ? 2 : 1,
            Math.random() < luck * 1.6 ? 2 : Math.random() < 0.012 ? 1 : 0,
          );
      }
  } else {
    const px = rasterise(WORLDS[wi].pics[(n - 1) % 6]),
      cnt = {};
    px.forEach((c) => c && (cnt[c] = (cnt[c] || 0) + 1));
    const tough = Object.entries(cnt)
      .sort((a, b) => a[1] - b[1])
      .slice(0, wi)
      .map((e) => e[0]);
    px.forEach((c, i) => {
      if (!c) return;
      const e = Math.random();
      if (e < luck) put(i, c, 1, 2);
      else if (e < luck + 0.004 + wi * 0.002) put(i, c, 1, 1);
      else put(i, c, tough.includes(c) ? 2 : 1);
    });
    if (n === 1)
      for (const i of [35 * N + 12, 38 * N + 28])
        if (G.cells[i]) G.cells[i] = { col: R, hp: 1, t: 2 };
    if (wi === 1)
      G.bumps = [
        [120, 640, 22],
        [420, 640, 22],
      ];
    if (wi === 2) G.bar = { x: 270, y: 640, w: 130, t: 0 };
    if (wi === 3) {
      G.bumps = [
        [90, 625, 20],
        [450, 625, 20],
      ];
      G.bar = { x: 270, y: 660, w: 110, t: 0 };
    }
    if (n % 6 === 1)
      G.bumps = G.bumps.slice(0, 1).map((b) => [270, b[1], b[2]]);
  }
  G.left = G.total = G.cells.reduce((a, c) => a + (c ? 1 : 0), 0);
  for (let i = 0; i < N * N; i++) paintCell(i);
  load();
  paintBg();
}
function endlessRow(r, seed) {
  const cs = [
      [Y, R, W, O],
      [P, B, W, "#a8e6cf"],
      [V, B, Y, O],
      [R, O, Y, "#7a4636"],
    ][world],
    q = seed + (G.rowN || 0);
  let k = 0;
  for (let x = 0; x < N; x++) {
    const on =
      Math.sin(x * 0.38 + q * 0.31) + Math.sin(q * 0.17 - x * 0.21) > -0.55;
    if (!on) continue;
    k++;
    put(
      r * N + x,
      cs[Math.floor((Math.sin(x * 0.2 + q * 0.12) + 1) * 2) % 4],
      q < 0 && (x - q * 3) % 12 < G.t / 20 ? (G.t > 200 ? 4 : 2) : 1,
      Math.random() < 0.007 + S.up.luck * 0.002
        ? 2
        : Math.random() < 0.006
          ? 1
          : 0,
    );
  }
  return k;
}
function load() {
  // put fresh kernels on the pan
  G.stage = "aim";
  G.wait = 0;
  G.fx = {};
  G.soot = [];
  G.chain = 0;
  G.allX = 3;
  const n = 1 + (demo ? 0 : S.up.start) + G.eased;
  for (let i = 0; i < n; i++)
    G.balls.push({
      x: G.pan.x,
      y: G.pan.y - 9,
      vx: 0,
      vy: 0,
      s: 0,
      h: 99,
      on: (i - (n - 1) / 2) * 16,
      k: i % 3,
      a: 0,
    });
}
const speed = () =>
  (400 + (G.mode === "endless" ? Math.min(90, G.t * 0.6) : world * 22)) *
  (G.fx.slow ? 0.66 : 1) *
  (G.riotT > 0 ? 1.25 : 1);
function launch() {
  if (G.stage !== "aim") return;
  G.stage = "play";
  for (const b of G.balls)
    if (b.on !== undefined) {
      const a = -Math.PI / 2 + b.on * 0.012 + rnd(0.12, -0.12);
      b.vx = Math.cos(a);
      b.vy = Math.sin(a);
      delete b.on;
    }
  Sound.play("pan");
  G.tip = "";
}
const need = () =>
  Math.max(1, 4 + (world > 1) - G.eased - (demo ? 0 : S.up.heat) * 0.7);
const say = (x, y, t, c = "#fff", z = 26) => {
  if (z > 60) G.texts = G.texts.filter((q) => q.z <= 60);
  if (G.texts.length < 26) G.texts.push({ x, y, t, c, z, l: 1 });
};
function bits(x, y, c, n, v = 160) {
  for (let i = 0; i < n && G.parts.length < 420; i++)
    G.parts.push({
      x,
      y,
      vx: rnd(v, -v),
      vy: rnd(v * 0.4, -v * 1.2),
      l: rnd(0.75, 0.35),
      c,
      r: rnd(6, 2.5),
      a: rnd(TAU),
      w: rnd(12, -12),
    });
}

function split(b, m, free) {
  // one kernel becomes m
  const n = Math.min(m - 1, CAP - G.balls.length);
  const a0 = Math.atan2(b.vy, b.vx);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * (0.22 + (i >> 1) * 0.22);
    G.balls.push({
      x: b.x,
      y: b.y,
      vx: Math.cos(a),
      vy: Math.sin(a),
      s: b.s,
      h: free ? b.h : 0,
      k: (Math.random() * 3) | 0,
      a: rnd(TAU),
    });
  }
  if (!demo) {
    S.tot.pops++;
    S.tot.peak = Math.max(S.tot.peak, G.balls.length);
  }
}
function catchBall(b) {
  const p = G.pan,
    o = clamp((b.x - p.x) / (p.w / 2), -1, 1),
    a = -Math.PI / 2 + o * 1.02;
  b.vx = Math.cos(a);
  b.vy = Math.sin(a);
  b.y = p.y - 9;
  p.sq = 1;
  G.combo = 0;
  if (b.h >= need() || G.riotT > 0) {
    // hot kernel: pops x2 first, x3 next time
    const m = b.s ? 3 : 2;
    b.s ^= 1;
    b.h = 0;
    split(b, m);
    if (
      G.balls.length < CAP &&
      G.t - (G.sayT || 0) > (G.balls.length > 40 ? 0.4 : 0.16)
    ) {
      G.sayT = G.t;
      say(
        b.x,
        p.y - 26,
        "×" + m,
        m === 3 ? "#ff6a3d" : "#ffd54a",
        m === 3 ? 38 : 30,
      );
      bits(b.x, p.y - 8, "#fff6e0", 5);
    }
    Sound.play("pop", m);
    if (!demo && S.tot.pops === 1) achieve();
    if (++G.chain >= 5) {
      // five hot catches: the whole screen pops, x2 then x3 in turn
      G.chain = 0;
      const all = (G.allX = G.allX === 2 ? 3 : 2);
      for (const q of G.balls.slice())
        if (q.on === undefined) split(q, all, true);
      say(
        AW / 2,
        H * 0.6,
        "All ×" + all + "!",
        all === 3 ? "#ff7a4d" : "#ffe14a",
        74,
      );
      G.shake += 7;
      Sound.play("gift");
      if (!demo) achieve();
    }
  } else Sound.play("pan");
}
function hit(i, b, dmg = 1) {
  const c = G.cells[i];
  if (!c) return;
  G.idle = 0;
  if (b) b.h++;
  const x = GX + ((i % N) + 0.5) * CELL,
    y = GY + (((i / N) | 0) + 0.5) * CELL;
  c.hp -= dmg;
  if (c.hp > 0) {
    paintCell(i);
    Sound.play("hit", 0);
    return;
  }
  G.cells[i] = null;
  paintCell(i);
  G.left--;
  G.score += 1;
  G.combo++;
  G.hits++;
  if (!demo) S.tot.blocks++;
  if (G.riotT <= 0) G.riot = Math.min(100, G.riot + 0.32);
  if (G.parts.length < 90)
    G.parts.push({ x, y, vx: 0, vy: 0, l: 0.16, c: "#fff", r: 11, f: 1 });
  const cheer = { 40: "Crunchy!", 90: "Buttery!", 180: "Blockbuster!" }[
    G.combo
  ];
  if (cheer && !demo) say(AW / 2, H * 0.62, cheer, "#ffe14a", 46);
  if (Math.random() < 0.45) bits(x, y, c.col, 2);
  Sound.play("hit", G.combo);
  if (G.hits % 12 === 0) G.coins++;
  if (c.t === 1) boom(x, y, 52);
  if (c.t === 2) gift(x, y);
}
function boom(x, y, r) {
  G.shake = Math.min(14, G.shake + 6);
  Sound.play("boom");
  bits(x, y, "#ff8c2b", 14, 260);
  bits(x, y, "#ffe14a", 8, 200);
  const n = Math.ceil(r / CELL),
    cx = ((x - GX) / CELL) | 0,
    cy = ((y - GY) / CELL) | 0;
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const X = cx + i,
        Y2 = cy + j;
      if (X >= 0 && X < N && Y2 >= 0 && Y2 < N && i * i + j * j < n * n)
        hit(Y2 * N + X, null, 3);
    }
}
const GIFTS = {
  x2: ["×2", "#ffc930"],
  x3: ["×3", "#ff5a2b"],
  wide: ["Wide", "#19a7a0"],
  fire: ["Fire", "#e63946"],
  net: ["Net", "#4cc9f0"],
  slow: ["Slow", "#8e5bd6"],
  shot: ["Shots", "#e0218a"],
  coin: ["Coins", "#f0a500"],
};
const LAST = { wide: 12, fire: 6, net: 9, slow: 7, shot: 7 };
function gift(x, y) {
  const k = [
    "x2",
    "x2",
    "x3",
    "wide",
    "wide",
    "fire",
    "net",
    "slow",
    "shot",
    "coin",
  ];
  G.drops.push({
    x,
    y,
    vy: -120,
    k: G.n === 1 && !G.gave ? "x3" : k[(Math.random() * k.length) | 0],
    t: 0,
  });
  G.gave = 1;
}
function take(k) {
  Sound.play("gift");
  say(G.pan.x, G.pan.y - 44, GIFTS[k][0], "#fff", 32);
  bits(G.pan.x, G.pan.y - 10, GIFTS[k][1], 12);
  if (k === "x2" || k === "x3") {
    const m = +k[1];
    for (const b of G.balls.slice()) if (b.on === undefined) split(b, m, true);
    G.shake += 4;
  } else if (k === "coin") {
    G.coins += 15;
    Sound.play("coin");
  } else G.fx[k] = LAST[k];
}
function riot() {
  if (
    !G ||
    demo ||
    G.riot < 100 ||
    G.riotT > 0 ||
    G.stage !== "play" ||
    screen !== "play"
  )
    return;
  G.riotT = 5 + S.up.riot;
  G.riotM = G.riotT;
  G.riot = 0;
  S.tot.riots++;
  Sound.play("riot");
  Sound.fast = true;
  G.shake = 12;
  say(AW / 2, H * 0.55, "Riot!", "#ffe14a", 92);
  achieve();
}

/* ---------- simulation ---------- */
function moveBall(b, v) {
  const p = G.pan,
    burn = G.fx.fire || G.riotT > 0;
  if (b.on !== undefined) {
    b.x = p.x + b.on;
    b.y = p.y - 9;
    return true;
  }
  if (Math.abs(b.vy) < 0.16) {
    b.vy = b.vy < 0 ? -0.17 : 0.17;
    const m = Math.hypot(b.vx, b.vy);
    b.vx /= m;
    b.vy /= m;
  }
  const cell = (x, y) => {
    const cx = Math.floor((x - GX) / CELL),
      cy = Math.floor((y - GY) / CELL);
    return cx < 0 || cy < 0 || cx >= N || cy >= N ? -1 : cy * N + cx;
  };
  b.x += b.vx * v;
  let i = cell(b.x + Math.sign(b.vx) * 5, b.y);
  if (i >= 0 && G.cells[i]) {
    hit(i, b, burn ? 3 : 1);
    if (!burn) {
      b.x -= b.vx * v;
      b.vx *= -1;
    }
  }
  b.y += b.vy * v;
  i = cell(b.x, b.y + Math.sign(b.vy) * 5);
  if (i >= 0 && G.cells[i]) {
    hit(i, b, burn ? 3 : 1);
    if (!burn) {
      b.y -= b.vy * v;
      b.vy *= -1;
    }
  }
  if (b.x < 16) {
    b.x = 16;
    b.vx = Math.abs(b.vx);
  }
  if (b.x > AW - 16) {
    b.x = AW - 16;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y < 83) {
    b.y = 83;
    b.vy = Math.abs(b.vy);
  }
  for (const q of G.bumps) round(b, q[0], q[1], q[2] + 6, q);
  if (G.boss && G.boss.hp > 0 && round(b, G.boss.x, G.boss.y, G.boss.r + 8))
    hurtBoss(burn ? 2 : 1, b);
  const B2 = G.bar;
  if (B2 && Math.abs(b.y - B2.y) < 11 && Math.abs(b.x - B2.x) < B2.w / 2 + 4) {
    b.vy = b.y < B2.y ? -Math.abs(b.vy) : Math.abs(b.vy);
    b.y = B2.y + (b.y < B2.y ? -11 : 11);
  }
  if (
    b.vy > 0 &&
    b.y > p.y - 9 &&
    b.y < p.y + 14 &&
    Math.abs(b.x - p.x) < p.w / 2 + 7
  )
    catchBall(b);
  if (G.fx.net && b.y > H - 40 && b.vy > 0) {
    b.vy *= -1;
    b.y = H - 40;
  }
  b.a += v * 0.02;
  return b.y < H + 20;
}
function round(b, x, y, r, q) {
  const dx = b.x - x,
    dy = b.y - y,
    d = Math.hypot(dx, dy);
  if (d >= r || !d) return false;
  const nx = dx / d,
    ny = dy / d,
    k = b.vx * nx + b.vy * ny;
  b.x = x + nx * r;
  b.y = y + ny * r;
  if (k < 0) {
    b.vx -= 2 * k * nx;
    b.vy -= 2 * k * ny;
  }
  if (q) q[3] = 1;
  return true;
}
function hurtBoss(n, b) {
  const o = G.boss;
  o.hp -= n;
  o.hurt = 0.08;
  G.idle = 0;
  if (b) b.h += 2;
  G.riot = Math.min(100, G.riot + 0.5);
  Sound.play("boss");
  if (Math.random() < 0.2)
    bits(o.x + rnd(50, -50), o.y + 50, WORLDS[world].bc, 2);
  if (o.hp <= 0) {
    G.freeze = 0.25;
    G.shake = 26;
    Sound.play("boom");
    bits(o.x, o.y, "#fff6e0", 90, 520);
    bits(o.x, o.y, WORLDS[world].bh, 60, 420);
    G.coins += 60;
    if (!demo) S.tot.bosses++;
    finish();
  }
}
function finish() {
  if (G.stage === "won") return;
  G.stage = "won";
  G.end = 1.7;
  G.sweep = 1;
}

function sim(dt) {
  const p = G.pan;
  G.t += dt;
  if (G.riotT > 0 && (G.riotT -= dt) <= 0) Sound.fast = false;
  for (const k in G.fx) if ((G.fx[k] -= dt) <= 0) delete G.fx[k];
  // pan
  const want = p.base * (G.fx.wide ? 1.6 : 1) * (G.sooty > 0 ? 0.62 : 1);
  G.sooty = Math.max(0, (G.sooty || 0) - dt);
  p.w += (want - p.w) * Math.min(1, dt * 12);
  p.sq = Math.max(0, p.sq - dt * 7);
  if (demo) {
    let t = null;
    for (const b of G.balls) if (b.vy > 0 && (!t || b.y > t.y)) t = b;
    if (t)
      p.x += clamp(t.x + Math.sin(G.t * 3) * 25 - p.x, -620 * dt, 620 * dt);
    if (G.stage === "aim" && G.t > 0.5) launch();
  } else {
    const d = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    p.vx += (d * 760 - p.vx) * Math.min(1, dt * 16);
    p.x += p.vx * dt;
    if (
      G.n === 1 &&
      G.mode === "stage" &&
      G.stage === "aim" &&
      !document.getElementById("loading-overlay") && // the portal's cover still hides the game
      (G.wait += dt) >= 3
    )
      launch();
  }
  p.x = clamp(p.x, p.w / 2 + 10, AW - p.w / 2 - 10);
  if (G.bar) {
    G.bar.t += dt;
    G.bar.x = 270 + Math.sin(G.bar.t * 0.9) * 170;
  }
  if (G.stage === "play" || G.stage === "won") {
    const v = speed() * dt;
    let k = 0;
    for (let i = 0; i < G.balls.length; i++) {
      const b = G.balls[i];
      if (moveBall(b, v)) G.balls[k++] = b;
    }
    G.balls.length = k;
  } else for (const b of G.balls) moveBall(b, 0);
  // drops
  G.drops = G.drops.filter((d) => {
    d.vy = Math.min(170, d.vy + 420 * dt);
    d.y += d.vy * dt;
    d.t += dt;
    d.x = clamp(d.x, 40, AW - 40);
    if (
      d.y > p.y - 14 &&
      d.y < p.y + 24 &&
      Math.abs(d.x - p.x) < p.w / 2 + 24
    ) {
      take(d.k);
      return false;
    }
    return d.y < H + 30;
  });
  if (G.fx.shot && G.stage === "play") {
    G.shotT = (G.shotT || 0) - dt;
    if (G.shotT <= 0) {
      G.shotT = 0.13;
      for (const s of [-1, 1])
        G.shots.push({ x: p.x + s * p.w * 0.4, y: p.y - 8 });
    }
  }
  G.shots = G.shots.filter((s) => {
    s.y -= 720 * dt;
    const cx = ((s.x - GX) / CELL) | 0,
      cy = ((s.y - GY) / CELL) | 0;
    if (cy >= 0 && cy < N && cx >= 0 && cx < N && G.cells[cy * N + cx]) {
      hit(cy * N + cx, null, 2);
      return false;
    }
    const o = G.boss;
    if (o && o.hp > 0 && Math.hypot(s.x - o.x, s.y - o.y) < o.r) {
      hurtBoss(2);
      return false;
    }
    return s.y > 80;
  });
  // boss
  const o = G.boss;
  if (o && o.hp > 0 && G.stage === "play") {
    o.t += dt;
    o.hurt -= dt;
    o.x = AW / 2 + Math.sin(o.t * (0.6 + world * 0.12)) * 130;
    o.y = 230 + Math.sin(o.t * 1.3) * 26;
    if ((o.cd -= dt) <= 0) {
      o.cd = 2.7 - world * 0.35 - (1 - o.hp / o.max);
      const n = 1 + (o.hp < o.max / 2) + (world > 2);
      for (let i = 0; i < n; i++)
        G.soot.push({
          x: o.x + (i - (n - 1) / 2) * 60,
          y: o.y + 50,
          vx: (p.x - o.x) * 0.25 + (i - (n - 1) / 2) * 60,
        });
    }
  }
  G.soot = G.soot.filter((s) => {
    s.y += (190 + world * 25) * dt;
    s.x += s.vx * dt;
    if (
      s.y > p.y - 12 &&
      s.y < p.y + 20 &&
      Math.abs(s.x - p.x) < p.w / 2 + 10
    ) {
      G.sooty = 3;
      G.shake = 8;
      say(p.x, p.y - 40, "Sooty!", "#d9c4cc", 26);
      Sound.play("lose");
      return false;
    }
    return s.y < H + 20;
  });
  // endless rows
  if (G.mode === "endless" && G.stage === "play") {
    G.rowT += dt;
    const every = Math.max(0.22, 2.6 - G.t * 0.015);
    if (G.rowT > every) {
      G.rowT = 0;
      pushRow();
    }
  }
  // stuck helper
  if (G.stage === "play" && (G.idle += dt) > 5) {
    G.idle = 0;
    for (const b of G.balls) {
      const a = Math.atan2(b.vy, b.vx) + rnd(0.7, -0.7);
      b.vx = Math.cos(a);
      b.vy = Math.sin(a);
    }
  }
  if (
    G.stage === "play" &&
    G.mode !== "endless" &&
    !G.boss &&
    G.left <= G.total * 0.035
  )
    finish();
  if (G.stage === "play" && !G.balls.length) die();
  if (G.stage === "won") {
    // leftover blocks go off in a chain
    let n = Math.ceil(G.total * dt * 0.5);
    for (let t = 0; t < 400 && n > 0 && G.left > 0; t++) {
      const i = (Math.random() * N * N) | 0;
      if (G.cells[i]) {
        bits(GX + (i % N) * CELL, GY + ((i / N) | 0) * CELL, "#fff6e0", 3, 240);
        hit(i, null, 9);
        n--;
      }
    }
    if ((G.end -= dt) <= 0 && !G.over) {
      G.over = 1;
      demo
        ? build(
            1 + ((Math.random() * 5) | 0) + 6 * ((Math.random() * 4) | 0),
            "stage",
          )
        : win();
    }
  }
}
function pushRow() {
  for (let x = 0; x < N; x++)
    if (G.cells[(N - 1) * N + x]) {
      G.lives = 0;
      Sound.play("lose");
      return fail();
    }
  G.rowN = (G.rowN || 0) - 1;
  for (let i = N * N - 1; i >= N; i--) G.cells[i] = G.cells[i - N];
  for (let x = 0; x < N; x++) G.cells[x] = null;
  G.left += endlessRow(0, 0);
  for (let i = 0; i < N * N; i++) paintCell(i);
  if (G.left > 1450 && !G.warn) {
    G.warn = 1;
    say(AW / 2, 650, "Too full!", "#ffe14a", 44);
  }
}
function die() {
  G.drops = [];
  G.riotT = 0;
  Sound.fast = false;
  Sound.play("lose");
  G.shake = 14;
  if (demo) {
    load();
    return;
  }
  G.lives--;
  G.lost++;
  if (G.lives <= 0) fail();
  else {
    say(
      AW / 2,
      H * 0.6,
      G.lives === 1 ? "Last life" : G.lives + " lives left",
      "#fff",
      40,
    );
    load();
  }
}

/* ---------- drawing ---------- */
function text(t, x, y, z, c, lw = z * 0.2) {
  g.font = `${z}px Lilita,"Arial Black",sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = lw;
  g.strokeStyle = "rgba(42,8,16,.9)";
  g.strokeText(t, x, y);
  g.fillStyle = c;
  g.fillText(t, x, y);
}
let clock = 0;
// on upright phones the Riot button sits in the corner, so the five dots stop short of it
const dots = () => (ox > 52 ? 0 : Math.min(0, 424 - G.pan.x));
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(bgC, 0, 0);
  if (!G) return;
  const th = theme();
  if (ox > 60 && !calm) {
    // moving scenery, only beside the playfield
    const l = -ox / sc,
      t = -oy / sc;
    g.save();
    g.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr);
    g.beginPath();
    g.rect(l, t, -l, H - 2 * t);
    g.rect(AW, t, -l, H - 2 * t);
    g.clip();
    th.live(
      g,
      th.looks ? th.looks[world] : WORLDS[world],
      clock,
      l,
      AW - l,
      t,
      H - t,
      H,
    );
    g.restore();
  }
  const k = S.opt.shake ? G.shake : 0;
  g.setTransform(
    sc * dpr,
    0,
    0,
    sc * dpr,
    ox * dpr,
    oy * dpr,
  );
  // marquee bulbs show how full the riot meter is
  const lit = G.riotT > 0 ? 1 : G.riot / 100,
    total = 30;
  for (let i = 0; i < total * 2; i++) {
    const s = i % 2,
      j = i >> 1,
      y = H - 50 - j * ((H - 130) / total),
      on = j / total < lit;
    g.fillStyle = on
      ? G.riotT > 0 && (j + ((clock * 14) | 0)) % 3 === 0
        ? "#fff"
        : "#fff1a6"
      : !calm && ((j - clock * 9) | 0) % 10 === 0
        ? "rgba(255,255,255,.85)"
        : "rgba(60,10,20,.5)";
    g.beginPath();
    g.arc(s ? AW - 5 : 5, y, on ? 3.4 : 2.6, 0, 7);
    g.fill();
  }
  g.save();
  g.beginPath();
  g.rect(10, 76, AW - 20, footOf(ox, oy, sc, H) - 80);
  g.clip();
  g.translate(rnd(k, -k), rnd(k, -k)); // only the picture shakes, never the frame around it
  if (S.opt.shake)
    for (let i = 0; i < 16; i++) {
      g.globalAlpha = 0.1 + 0.1 * Math.sin(clock + i);
      const x = 30 + ((i * 137 + Math.sin(clock * 0.3 + i) * 40) % 480),
        y = H - ((clock * (8 + (i % 5) * 3) + i * 97) % (H - 90));
      if (th.star) {
        g.fillStyle = th.dust;
        sparkle(g, x, y, 3 + (i % 3) * 2);
      } else circ(g, th.dust, x, y, 1.5 + (i % 3));
    }
  g.globalAlpha = 1; // dust in the projector beam
  if (G.riotT > 0 && !calm) {
    g.globalAlpha = Math.min(1, G.riotT);
    th.disco.forEach((c, i) => {
      for (const s of [-1, 1])
        beam(
          g,
          AW / 2 + s * 210,
          76,
          Math.PI / 2 + Math.sin(clock * (1.3 + i * 0.35) + i * 2.1) * s * 0.8,
          0.13,
          H,
          c + "58",
        );
    });
    g.globalAlpha = 1;
  } // disco lights
  g.globalAlpha = 0.32;
  g.drawImage(shadow, GX + 3, GY + 6);
  g.globalAlpha = 1;
  g.drawImage(grid, GX, GY, N * CELL, N * CELL);
  g.globalAlpha = 0.2 + 0.2 * Math.sin(clock * 5);
  for (let i = 0; i < N * N; i++) {
    const c = G.cells[i];
    if (!c || !c.t) continue;
    rr(
      g,
      c.t === 1 ? "#ff7a2b" : "#fff",
      GX + (i % N) * CELL + 0.3,
      GY + ((i / N) | 0) * CELL + 0.3,
      11.4,
      11.4,
      2.8,
    );
  }
  g.globalAlpha = 1;
  if (G.mode === "endless") {
    g.strokeStyle = "rgba(255,255,255,.5)";
    g.setLineDash([10, 8]);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(14, GY + N * CELL + 2);
    g.lineTo(AW - 14, GY + N * CELL + 2);
    g.stroke();
    g.setLineDash([]);
  }
  for (const q of G.bumps) {
    q[3] = Math.max(0, (q[3] || 0) - 0.08);
    const r = q[2] + q[3] * 5;
    circ(g, "rgba(0,0,0,.3)", q[0], q[1] + 5, r);
    circ(g, "#fff6e0", q[0], q[1], r);
    circ(g, WORLDS[world].bh, q[0], q[1], r * 0.74);
    circ(g, "#fff6e0", q[0], q[1], r * 0.42);
  }
  if (G.bar) {
    g.fillStyle = "rgba(0,0,0,.3)";
    g.beginPath();
    g.roundRect(G.bar.x - G.bar.w / 2, G.bar.y - 2, G.bar.w, 14, 7);
    g.fill();
    g.fillStyle = "#c8d3dc";
    g.beginPath();
    g.roundRect(G.bar.x - G.bar.w / 2, G.bar.y - 7, G.bar.w, 13, 6);
    g.fill();
    g.fillStyle = "#fff";
    g.fillRect(G.bar.x - G.bar.w / 2 + 6, G.bar.y - 5, G.bar.w - 12, 3);
  }
  if (G.boss && G.boss.hp > 0) {
    const o = G.boss;
    drawBoss(
      g,
      o.x,
      o.y,
      o.r,
      world,
      o.hurt > 0,
      G.t,
      clamp((G.pan.x - o.x) / 100, -1, 1),
    );
  }
  if (G.fx.net) {
    g.strokeStyle = "#bdf1ff";
    g.lineWidth = 4;
    g.globalAlpha = G.fx.net < 2 && (clock * 6) % 1 < 0.5 ? 0.3 : 0.9;
    g.beginPath();
    for (let x = 10; x <= AW - 10; x += 20)
      g.lineTo(x, H - 32 + (((x / 20) % 2) | 0) * 6);
    g.stroke();
    g.globalAlpha = 1;
  }
  for (const s of G.shots) {
    g.fillStyle = "#ffe14a";
    g.fillRect(s.x - 2.5, s.y - 8, 5, 16);
  }
  for (const s of G.soot) {
    circ(g, "#1d0b12", s.x, s.y, 13);
    circ(g, "#4a2a35", s.x - 3, s.y - 4, 7);
    circ(g, "#ff6a2b", s.x + 3, s.y + 3, 3);
  }
  const nd = need(),
    burn = G.fx.fire || G.riotT > 0;
  let low = null;
  for (const b of G.balls) {
    if (!low || b.y > low.y) low = b;
    const hot = b.h >= nd,
      im = burn ? SPR.fire : hot ? (b.s ? SPR.red : SPR.gold) : SPR.corn[b.k],
      z = burn ? 22 : hot ? 21 : 19;
    if (G.balls.length < 60 && b.on === undefined) {
      g.strokeStyle = burn ? "#ff8c2b" : hot ? "#ffd54a" : "#fff6e0";
      g.globalAlpha = 0.35;
      g.lineWidth = 6;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - b.vx * 22, b.y - b.vy * 22);
      g.stroke();
      g.globalAlpha = 1;
    }
    if (G.balls.length < 140) {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.a);
      g.drawImage(im, -z / 2, -z / 2, z, z);
      g.restore();
    } else g.drawImage(im, b.x - z / 2, b.y - z / 2, z, z);
  }
  for (const q of G.parts) {
    g.fillStyle = q.c;
    if (q.f) {
      const r = q.r + (0.16 - q.l) * 60;
      g.globalAlpha = q.l * 5;
      g.fillRect(q.x - r / 2, q.y - r / 2, r, r);
      continue;
    }
    g.globalAlpha = Math.min(1, q.l * 3);
    const h = q.r * (0.3 + 0.7 * Math.abs(Math.sin(q.a + q.l * q.w)));
    g.fillRect(q.x - q.r / 2, q.y - h / 2, q.r, h);
  }
  g.globalAlpha = 1;
  const p = G.pan;
  g.save();
  g.translate(p.x, p.y);
  g.scale(1 + p.sq * 0.05, 1 - p.sq * 0.16);
  drawPan(
    g,
    0,
    0,
    p.w,
    demo ? 0 : S.skin,
    low ? [low.x - p.x, low.y - p.y] : [0, 1],
    G.riotT > 0 ? 2 : 0,
  );
  for (let i = 0; i < 5; i++)
    circ(
      g,
      i < G.chain ? "#ffc930" : "rgba(0,0,0,.45)",
      (i - 2) * 13 + dots(),
      42,
      4.5,
    );
  if (G.sooty > 0) {
    g.globalAlpha = 0.55;
    g.fillStyle = "#1d0b12";
    g.beginPath();
    g.ellipse(-p.w * 0.25, 4, 16, 9, 0, 0, 7);
    g.ellipse(p.w * 0.22, 8, 12, 8, 0, 0, 7);
    g.fill();
  }
  g.restore();
  for (const d of G.drops) {
    const [t, c] = GIFTS[d.k],
      y = d.y + Math.sin(d.t * 6) * 2;
    g.fillStyle = "#2a0d14";
    g.beginPath();
    g.roundRect(d.x - 32, y - 16, 64, 34, 17);
    g.fill();
    g.fillStyle = "#fff6e0";
    g.beginPath();
    g.roundRect(d.x - 32, y - 18, 64, 32, 16);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(d.x - 28, y - 14, 56, 24, 12);
    g.fill();
    text(t, d.x, y - 1, 18, "#fff", 3);
  }
  for (const t of G.texts) {
    g.globalAlpha = Math.min(1, t.l * 2.5);
    text(t.t, t.x, t.y, t.z * (t.l > 0.85 ? 1 + (t.l - 0.85) * 3 : 1), t.c);
  }
  g.globalAlpha = 1;
  if (!demo && G.riot >= 100 && !S.tot.riots && G.stage === "play")
    text(
      touch ? "Meter full! Tap Riot" : "Meter full! Click for a riot",
      AW / 2,
      p.y - 90,
      27,
      "#ffe14a",
    );
  if (G.stage === "aim" && G.n === 1 && !demo && screen === "play")
    for (const s of [-1, 1]) {
      const x = p.x + s * (p.w / 2 + 62 + Math.sin(clock * 5) * 7);
      if (x < 40 || x > AW - 40) continue;
      g.fillStyle = "#ffe14a";
      g.strokeStyle = "rgba(42,8,16,.9)";
      g.lineWidth = 6;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(x + s * 15, p.y + 8);
      g.lineTo(x, p.y - 6);
      g.lineTo(x, p.y + 22);
      g.closePath();
      g.stroke();
      g.fill();
    }
  if (G.stage === "aim" && !demo && screen === "play") {
    const tx = touch
      ? "Slide to move, tap to launch"
      : "Move the mouse, click to launch";
    text(
      G.n === 1 && G.mode === "stage"
        ? "Gold pops ×2, red pops ×3"
        : G.boss
          ? WORLDS[world].boss
          : "",
      AW / 2,
      H - 206,
      G.boss ? 44 : 25,
      "#ffe14a",
    );
    text(tx, AW / 2, H - 164, 23, "#fff");
    if (G.n === 1 && G.mode === "stage")
      text("Fill the 5 dots: everything pops!", AW / 2, H - 44, 21, "#fff");
  }
  g.restore();
}
let hudKey = "";
function drawHud() {
  if (demo || !G) return;
  const pr =
    G.mode === "endless"
      ? clamp(G.left / 1500, 0, 1)
      : G.boss
        ? 1 - Math.max(0, G.boss.hp) / G.boss.max
        : clamp((G.total - G.left) / (G.total * 0.965), 0, 1);
  const pw = Object.keys(G.fx),
    key = [
      G.n,
      G.mode,
      G.lives,
      G.balls.length,
      G.coins,
      pr.toFixed(3),
      G.riot | 0,
      G.riotT > 0,
      G.score,
      pw,
      (clock * 5) | 0,
    ].join();
  if (key === hudKey) return;
  hudKey = key;
  $("#hStage").textContent =
    G.mode === "endless" ? G.score.toLocaleString("en") : `Stage ${G.n}`;
  $("#hLives").innerHTML = [0, 1, 2]
    .map(
      (i) =>
        `<svg width="15" height="18" viewBox="0 0 20 24"><path d="M10 23C15 20 21 4 10 1C-1 4 5 20 10 23Z" fill="${i < G.lives ? "#ffc930" : "rgba(0,0,0,.4)"}" stroke="#fff3d6" stroke-width="1.6"/></svg>`,
    )
    .join("");
  $("#hBalls").textContent = G.balls.length;
  $("#hCoins").textContent = G.coins;
  $("#bar i").style.width = pr * 100 + "%";
  const r = $("#riot");
  r.classList.toggle("full", G.riot >= 100);
  r.textContent = G.riot >= 100 && !touch ? "Click!" : "Riot";
  r.style.setProperty("--p", G.riotT > 0 ? (G.riotT / G.riotM) * 100 : G.riot);
  $("#pw").innerHTML = pw
    .map(
      (k) =>
        `<div>${GIFTS[k][0]}<i style="width:${(G.fx[k] / LAST[k]) * 100}%"></i></div>`,
    )
    .join("");
}
let lastT = 0,
  acc = 0;
function frame(t) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (t - lastT) / 1000 || 0);
  lastT = t;
  clock += dt;
  const live =
    G &&
    !Platform.busy &&
    !halted &&
    (screen === "play" || (demo && !document.hidden));
  if (live) {
    if (G.freeze > 0) G.freeze -= dt;
    else {
      acc += dt;
      const q = G;
      while (acc >= STEP) {
        acc -= STEP;
        sim(STEP);
        if (G !== q || (screen !== "play" && !demo)) {
          acc = 0;
          break;
        }
      }
    }
  }
  if (G) {
    G.shake *= Math.exp(-dt * 9);
    let k = 0;
    for (const p of G.parts) {
      p.l -= dt;
      if (!p.f) p.vy += 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.l > 0) G.parts[k++] = p;
    }
    G.parts.length = k;
    G.texts = G.texts.filter(
      (x) => (x.l -= dt * 1.15) > 0 && ((x.y -= dt * 42), 1),
    );
  }
  draw();
  drawHud();
}

/* ---------- input ---------- */
const keys = {};
let touch = matchMedia("(pointer:coarse)").matches,
  held = null,
  halted = false;
cv.addEventListener("pointerdown", (e) => {
  Sound.wake();
  if (screen !== "play" || halted) return;
  held = { id: e.pointerId, x: e.clientX };
  const finger = e.pointerType === "touch";
  if (!finger) G.pan.x = (e.clientX - ox) / sc;
  if (G.stage === "aim") launch();
  else if (!finger) riot();
});
addEventListener("pointermove", (e) => {
  if (screen !== "play" || !G || halted) return;
  if (e.pointerType === "touch") {
    if (held && held.id === e.pointerId) {
      G.pan.x += ((e.clientX - held.x) / sc) * 1.35;
      held.x = e.clientX;
    }
  } else G.pan.x = (e.clientX - ox) / sc;
});
addEventListener("pointerup", (e) => {
  if (held && held.id === e.pointerId) held = null;
});
addEventListener("pointercancel", () => (held = null));
for (const e of ["touchend", "click"])
  addEventListener(e, () => Sound.wake(), { passive: true });
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  const k = e.code;
  Sound.wake();
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(k) &&
    screen === "play"
  )
    e.preventDefault();
  if (k === "ArrowLeft" || k === "KeyA") keys.l = 1;
  if (k === "ArrowRight" || k === "KeyD") keys.r = 1;
  if (screen !== "play") {
    if (k === "KeyP" && !e.repeat && screen === "pause") resume();
    return;
  }
  if (e.repeat) return;
  if (k === "Space" || k === "ArrowUp" || k === "KeyW")
    G.stage === "aim" ? launch() : riot();
  if (k === "KeyP") pause();
});
addEventListener("keyup", (e) => {
  const k = e.code;
  if (k === "ArrowLeft" || k === "KeyA") keys.l = 0;
  if (k === "ArrowRight" || k === "KeyD") keys.r = 0;
});
addEventListener("blur", () => {
  keys.l = keys.r = 0;
});
$("#riot").onclick = (e) => {
  e.currentTarget.blur();
  riot();
};
$("#pause").onclick = () => pause();
const hush = () => Sound.duck(document.hidden || Platform.busy || halted); // one place decides, so an ad ending never unmutes a hidden tab
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(nextT);
    pause();
    save();
  }
  hush();
});
Platform.onAd = hush;
Platform.onPause = (p) => {
  halted = p;
  if (p) {
    clearTimeout(nextT);
    pause();
  }
  hush();
};
Platform.onAudio = (a) => {
  Sound.allowed = a;
  Sound.mix();
};
addEventListener("resize", resize);

/* ---------- screens ---------- */
const coin = (n) => `<i class="coin"></i> ${n.toLocaleString("en")}`;
const svg = (d, z = 22) =>
  `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const STAR =
  '<path d="M12 1.6l3.1 6.5 7.2.9-5.3 4.9 1.4 7.1L12 17.5 5.6 21 7 13.900 1.700 9l7.200-.9z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>';
const CROWN = '<path d="M2 19 1 6l6 5 5-8 5 8 6-5-1 13z"/>';
const ICON = {
  map: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  endless:
    '<path d="M7 7c4 0 6 10 10 10a5 5 0 0 0 0-10C13 7 11 17 7 17A5 5 0 0 1 7 7z" fill="none" stroke="currentColor" stroke-width="3.200"/>',
  shop: '<path d="M12 2l9 10h-5v9H8v-9H3z"/>',
  pans: '<path d="M1 9h15l6-1.500a1.500 1.500 0 0 1 .5 3L16 12c-.5 4-3 6-7.500 6S1.500 15 1 9z"/>',
  daily:
    '<path d="M2 8h9v4H2zM13 8h9v4h-9zM3 13.500h8V22H3zM13 13.500h8V22h-8zM12 7C8 7 5 5 7 3s5 1 5 4c0-3 3-6 5-4s-1 4-5 4z"/>',
  ach: '<path d="M6 2h12v2h4c0 5-2 7-5 7.500-1 2-2 3-3.500 3.500v3H17v3H7v-3h3.500v-3C9 14.500 8 13.500 7 11.500 4 11 2 9 2 4h4z"/>',
  opt: '<path fill-rule="evenodd" d="M10 1h4l.6 3 2 .9L19.300 3.200l2 2.800-1.700 2.500.6 2L23 11.500v3l-3 .8-.9 2 1.500 2.700-2.500 2-2.500-1.500-2 .7L13 24h-3l-.8-2.800-2-.8L4.500 22l-2-2.400L4 17l-.8-2L1 14v-3l2.500-.8.8-2L3 5.500 5.200 3.300 8 4.700l1.500-.7zM12 8.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
};
const VID =
  '<svg width="24" height="18" viewBox="0 0 24 18"><rect width="24" height="18" rx="4" fill="#3a0d14"/><path d="M9 4.5v9l7-4.5z" fill="#fff"/></svg>';
function show(name, html, dim = true) {
  screen = name;
  ui.className = "on s-" + name + (dim ? " dim" : "");
  ui.innerHTML = html;
  hud.style.display = demo ? "none" : "block";
}
const card = (t, b, c = "") =>
  `<div class="card ${c}"><header><h2>${t}</h2></header><div class="in">${b}</div></div>`;
const btn = (a, t, c = "", d = "") =>
  `<button class="btn ${c}" data-a="${a}" ${d}>${t}</button>`;
const BACK = btn("home", "Back", "pale back");
const nextStage = () => {
  for (let i = 1; i <= STAGES; i++) if (!S.stars[i]) return i;
  return STAGES;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

function start(n, mode = "stage") {
  demo = false;
  if (mode === "stage") {
    if (n !== help.n) help = { n, steps: 0 };
    if (help.steps) toast("Extra kernel!");
  }
  build(n, mode);
  screen = "play";
  ui.className = "";
  const o = $("#iris");
  o.className = "";
  o.offsetWidth;
  o.className = "go";
  hud.style.display = "block";
  hudKey = "";
  Platform.msg("level_started", {
    world: wOf(n) + 1,
    level: mode === "endless" ? "endless" : n,
  });
}
function home() {
  if (!demo) {
    demo = true;
    build(1 + ((Math.random() * 5) | 0), "stage");
  }
  save();
  show(
    "home",
    `<div id="home"><div class="purse">${coin(S.coins)}</div><h1>Kernel<br>Riot</h1><div class="menu">${btn("go", S.stars[STAGES] ? "Play again" : "Play stage " + nextStage(), "big")}<div class="duo">${btn("map", svg(ICON.map) + "Stages", "red")}${btn("endless", S.stars[3] ? svg(ICON.endless) + "Endless" : "Endless: beat stage 3", "red", S.stars[3] ? "" : 'disabled style="font-size:15px"')}${btn("shop", svg(ICON.shop) + "Upgrades", "teal")}${btn("pans", svg(ICON.pans) + "Pans", "teal")}</div><div class="trio">${btn("daily", svg(ICON.daily, 19) + (S.day === today() ? "Gift" : "Gift!"), S.day === today() ? "pale" : "new")}${btn("ach", svg(ICON.ach, 19) + "Trophies", "pale")}${btn("opt", svg(ICON.opt, 19) + "Settings", "pale")}</div></div></div>`,
    false,
  );
}
function map() {
  const op = nextStage();
  show(
    "map",
    card(
      "Stages",
      '<div class="list maps">' +
        WORLDS.map(
          (w, i) =>
            `<div><div class="world"><span>${w.name}</span><span>${[1, 2, 3, 4, 5, 6].reduce((a, k) => a + (S.stars[i * 6 + k] || 0), 0)}/18 ★</span></div><div class="map" style="--w:${w.bg[0]}">${[
              1, 2, 3, 4, 5, 6,
            ]
              .map((k) => {
                const n = i * 6 + k,
                  o = n <= op;
                return `<button data-a="s${n}" class="${o ? "open" : ""}${n === op ? " now" : ""}" ${o ? "" : "disabled"} aria-label="Stage ${n}${k === 6 ? ", boss" : ""}">${k === 6 ? svg(CROWN) : n}<small>${"★".repeat(S.stars[n] || 0) || "&nbsp;"}</small></button>`;
              })
              .join("")}</div></div>`,
        ).join("") +
        "</div>" +
        BACK,
      "long",
    ),
  );
}
function shop() {
  show(
    "shop",
    card(
      "Upgrades",
      `<p class="num" style="font-size:22px">${coin(S.coins)}</p><div class="list">${UPS.map(
        ([k, n, d, c]) => {
          const l = S.up[k],
            m = l >= 5,
            p = upCost(k, c);
          return `<div class="row"><div><h3>${n}</h3><p>${d}</p><div class="pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < l ? "f" : ""}"></i>`).join("")}</div></div>${btn("u" + k, m ? "Full" : coin(p), "", m || S.coins < p ? "disabled" : "")}</div>`;
        },
      ).join("")}</div>${BACK}`,
      "long",
    ),
  );
}
function pans() {
  show(
    "pans",
    card(
      "Pans",
      `<p class="num" style="font-size:22px">${coin(S.coins)}</p><div class="list">${PANS.map(
        (p, i) => {
          const o = S.own.includes(i);
          return `<div class="row"><div><h3>${p.name}</h3><canvas data-pan="${i}" width="320" height="92"></canvas></div>${btn("k" + i, S.skin === i ? "In use" : o ? "Use" : coin(p.cost), o ? "teal" : "", S.skin === i || (!o && S.coins < p.cost) ? "disabled" : "")}</div>`;
        },
      ).join("")}</div>${BACK}`,
      "long",
    ),
  );
  ui.querySelectorAll("[data-pan]").forEach((c) => {
    const x = c.getContext("2d");
    x.scale(2, 2);
    drawPan(x, 60, 9, 108, +c.dataset.pan, [1, -0.4]);
  });
}
const GIFT = [30, 40, 60, 80, 100, 130, 250];
function daily() {
  const got = S.day === today(),
    y = new Date(Date.now() - 864e5),
    ys = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  const i = got ? (S.streak - 1) % 7 : S.day === ys ? S.streak % 7 : 0;
  show(
    "daily",
    card(
      "Daily gift",
      `<p>${got ? "You have today’s gift. The next one is bigger, so come back tomorrow." : "A gift every day. Seven in a row pays the most."}</p><div class="days">${GIFT.map((c, k) => `<div class="${k < i || (got && k === i) ? "d" : k === i ? "n" : ""}">Day ${k + 1}<br><i class="coin"></i><br>${c}</div>`).join("")}</div>${got ? "" : btn("claim" + i, `Collect ${coin(GIFT[i])}`)}${btn("home", "Back", "pale")}`,
    ),
  );
}
function trophies() {
  show(
    "ach",
    card(
      "Trophies",
      `<div class="list">${ACH.map(([k, n, d, c]) => `<div class="row"><div><h3>${n}</h3><p>${d}</p></div><span class="num" style="${S.ach[k] ? "color:var(--done,var(--teal))" : ""}">${S.ach[k] ? "Done" : coin(c)}</span></div>`).join("")}</div>${BACK}`,
      "long",
    ),
  );
}
const togs = () =>
  [
    ["sfx", "Sounds"],
    ["mus", "Music"],
    ["shake", "Screen shake"],
  ]
    .map(
      ([k, n]) =>
        `<div class="tog"><span class="num" style="font-size:19px">${n}</span><button data-a="t${k}" class="${S.opt[k] ? "y" : ""}" aria-pressed="${!!S.opt[k]}">${S.opt[k] ? "On" : "Off"}</button></div>`,
    )
    .join("");
function opts() {
  show(
    "opt",
    card(
      "Settings",
      `<div class="list maps"><div class="togs">${togs()}</div><div class="themes" role="group" aria-label="Theme"><h3>Theme</h3>${THEMES.map((t, i) => `<button data-a="look${i}" aria-pressed="${t === theme()}"><span></span>${t.name}</button>`).join("")}</div></div>${BACK}`,
      "long",
    ),
  );
  ui.querySelectorAll(".themes span").forEach((e, i) =>
    e.append(scenery(THEMES[i], 0, 1000, 560, 0.3)),
  );
}
function wear() {
  document.body.dataset.theme = theme().id;
  paintBg();
}
function pause() {
  if (screen !== "play") return;
  keys.l = keys.r = 0;
  held = null;
  Platform.msg("level_paused");
  show(
    "pause",
    card(
      "Paused",
      togs() +
        btn("resume", "Keep playing") +
        btn("retry", "Start over", "red") +
        btn("home", "Leave", "pale"),
    ),
  );
}
function resume() {
  if (halted) return;
  G.freeze = 0.5;
  screen = "play";
  ui.className = "";
  Platform.msg("level_resumed");
}

let watched = false,
  nextT; // stage 1 moves on to stage 2 by itself
function win() {
  const st = G.lost === 0 ? 3 : G.lost === 1 ? 2 : 1,
    first = !S.stars[G.n];
  watched = false;
  help.steps = 0;
  let c = Math.round(
    (G.coins + st * 10 + (first ? 25 : 0)) * (1 + S.up.coin * 0.15),
  );
  G.pay = c;
  S.stars[G.n] = Math.max(S.stars[G.n] || 0, st);
  S.coins += c;
  save();
  achieve();
  Sound.play("win");
  for (const k of ["#ffe14a", "#ff5a2b", "#4cc9f0", "#fff6e0"])
    bits(AW / 2, H * 0.45, k, 40, 620);
  Platform.msg("level_completed", { world: world + 1, level: G.n });
  winCard();
  clearTimeout(nextT);
  if (G.n === 1) nextT = setTimeout(() => screen === "win" && start(2), 2500);
}
function winCard(x2) {
  const n = G.n,
    pic = isBoss(n)
      ? WORLDS[world].boss + " is toast"
      : WORLDS[world].pics[(n - 1) % 6] + " popped";
  show(
    "win",
    card(
      n === STAGES ? "The end!" : pic,
      `<div class="stars">${[1, 2, 3].map((i) => (i <= S.stars[n] && i <= 3 - Math.min(2, G.lost) ? svg(STAR).replace("<svg", '<svg class="y"') : svg(STAR))).join("")}</div><p class="num" style="font-size:28px">${coin(x2 ? G.pay * 2 : G.pay)}</p>${G.lost ? "<p>Lose no lives for three stars.</p>" : ""}${!x2 && Platform.rewarded ? btn("double", `${VID} Watch ad: double coins`, "teal") : ""}${btn("next", n === STAGES ? "Back home" : isBoss(n) ? "Next: " + WORLDS[world + 1].name : "Next stage")}<div class="duo">${btn("retry", "Replay", "pale")}${btn("home", "Home", "pale")}</div>`,
    ),
  );
}
function fail() {
  G.stage = "dead";
  save();
  Platform.msg("level_failed", { world: world + 1, level: G.n });
  if (G.mode === "endless") {
    const c = Math.round((G.coins + G.score / 40) * (1 + S.up.coin * 0.15)),
      rec = G.score > S.best;
    S.best = Math.max(S.best, G.score);
    S.coins += c;
    save();
    achieve();
    Platform.score(G.score);
    return show(
      "fail",
      card(
        rec ? "New record!" : "Show’s over",
        `<p class="num" style="font-size:52px;line-height:1">${G.score.toLocaleString("en")}</p><p>blocks broken. Your best is ${S.best.toLocaleString("en")}.</p><p class="num" style="font-size:24px">${coin(c)}</p>${btn("retry", "Play again")}${btn("home", "Home", "pale")}`,
      ),
    );
  }
  if (!G.revived) help.steps = Math.min(2, help.steps + 1);
  const left = G.boss
      ? Math.ceil((G.boss.hp / G.boss.max) * 100)
      : Math.ceil((G.left / G.total) * 100),
    can = !G.revived;
  show(
    "fail",
    card(
      "Out of kernels",
      `<p>${left}% ${G.boss ? "of the boss" : "of the picture"} left.</p>${can && Platform.rewarded ? btn("revad", `${VID} Watch ad: keep going`, "teal") : ""}${can ? btn("revcoin", `Keep going ${coin(60)}`, "teal", S.coins < 60 ? "disabled" : "") : ""}${btn("retry", "Try again")}${btn("home", "Home", "pale")}`,
    ),
  );
}
function revive() {
  G.revived = true;
  G.lives = 1;
  load();
  G.balls.forEach((b) => (b.s = 1));
  if (G.balls.length < 3)
    for (const o of [-24, 24]) G.balls.push({ ...G.balls[0], on: o });
  screen = "play";
  ui.className = "";
  Platform.msg("level_resumed");
}

const adAgain = (b) => {
  b.disabled = false;
  b.textContent = "Try the ad again";
};
ui.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || b.disabled || Platform.busy) return;
  clearTimeout(nextT);
  const a = b.dataset.a;
  Sound.wake();
  Sound.play("tick");
  if (a === "go") start(nextStage());
  else if (a === "map") map();
  else if (a === "endless") start(1 + ((Math.random() * 4) | 0), "endless");
  else if (a === "shop") shop();
  else if (a === "pans") pans();
  else if (a === "daily") daily();
  else if (a === "ach") trophies();
  else if (a === "opt") opts();
  else if (a === "home") home();
  else if (a === "resume") resume();
  else if (a === "retry") start(G.n, G.mode);
  else if (/^s\d/.test(a)) start(+a.slice(1));
  else if (/^k\d/.test(a)) {
    const i = +a.slice(1);
    if (!S.own.includes(i)) {
      S.coins -= PANS[i].cost;
      S.own.push(i);
      Sound.play("coin");
    }
    S.skin = i;
    save();
    const y = $(".in").scrollTop;
    pans();
    $(".in").scrollTop = y;
  } else if (a.startsWith("claim")) {
    const i = +a.slice(5);
    S.streak = i + 1;
    S.day = today();
    S.coins += GIFT[i];
    Sound.play("coin");
    save();
    daily();
  } else if (a.startsWith("look")) {
    S.opt.theme = +a.slice(4);
    save();
    wear();
    ui.querySelectorAll(".themes button").forEach((e, i) =>
      e.setAttribute("aria-pressed", i === S.opt.theme),
    );
  } else if (a[0] === "t") {
    const k = a.slice(1);
    S.opt[k] ^= 1;
    Sound.sfx = !!S.opt.sfx;
    Sound.mus = !!S.opt.mus;
    Sound.mix();
    save();
    b.className = S.opt[k] ? "y" : "";
    b.textContent = S.opt[k] ? "On" : "Off";
    b.setAttribute("aria-pressed", !!S.opt[k]);
  } else if (a[0] === "u") {
    const u = UPS.find((x) => x[0] === a.slice(1));
    S.coins -= upCost(u[0], u[3]);
    S.up[u[0]]++;
    Sound.play("coin");
    save();
    const y = $(".in").scrollTop;
    shop();
    $(".in").scrollTop = y;
  } else if (a === "next") {
    const n = G.n;
    if (n >= 3 && !watched)
      await Platform.ad("interstitial", "stage_complete");
    n === STAGES ? home() : start(n + 1);
  } else if (a === "double") {
    b.disabled = true;
    if (await Platform.ad("rewarded", "double_coins")) {
      watched = true;
      S.coins += G.pay;
      save();
      Sound.play("coin");
      winCard(true);
    } else adAgain(b);
  } else if (a === "revad") {
    b.disabled = true;
    if (await Platform.ad("rewarded", "revive")) revive();
    else adAgain(b);
  } else if (a === "revcoin") {
    S.coins -= 60;
    save();
    revive();
  }
});

/* ---------- boot ---------- */
(async () => {
  await Platform.init();
  if (Platform.device) touch = /mobile|tablet/.test(Platform.device);
  document.body.classList.toggle("touch", touch);
  const all = Object.keys(Sound.VOL).length + 2,
    late = new Promise((r) => setTimeout(r, 6000));
  let n = 0;
  const step = () => Platform.progress(Math.round((++n / all) * 95));
  const fonts = Promise.all([
    document.fonts.load("20px Lilita"),
    document.fonts.load("800 16px NunitoX"),
  ])
    .catch(() => {})
    .then(step);
  const [s] = await Promise.all([
    Platform.load().then((s) => (step(), s)),
    Promise.race([Promise.all([fonts, Sound.load(step)]), late]),
  ]);
  if (s)
    S = {
      ...structuredClone(DEF),
      ...s,
      up: { ...DEF.up, ...s.up },
      tot: { ...DEF.tot, ...s.tot },
      opt: { ...DEF.opt, ...s.opt },
    };
  Sound.sfx = !!S.opt.sfx;
  Sound.mus = !!S.opt.mus;
  $(".corn").style.backgroundImage = `url(${SPR.corn[0].toDataURL()})`;
  resize();
  wear();
  build(1, "stage");
  frame(performance.now());
  Platform.progress(100);
  Platform.msg("game_ready");
  // Newcomers land straight in stage 1; everyone else gets the menu.
  if (Object.keys(S.stars).length) home();
  else start(1);
})();
