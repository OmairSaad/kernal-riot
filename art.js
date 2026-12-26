// Pictures that the player breaks, and the sprites. Every picture is drawn small,
// then each pixel becomes one block.
"use strict";
const N = 42; // grid is 42 x 42 blocks

function pen(g, pal) {
  const f = (c) => {
    g.fillStyle = c;
    pal.add(c);
  };
  return {
    c(col, x, y, r) {
      f(col);
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    },
    e(col, x, y, a, b, t = 0) {
      f(col);
      g.beginPath();
      g.ellipse(x, y, a, b, t, 0, 7);
      g.fill();
    },
    r(col, x, y, w, h) {
      f(col);
      g.fillRect(x, y, w, h);
    },
    p(col, ...a) {
      f(col);
      g.beginPath();
      for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
      g.fill();
    },
    cut(x, y, r) {
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.restore();
    },
  };
}
const Y = "#ffd54a",
  R = "#e63946",
  W = "#fff6e0",
  K = "#2d3357",
  B = "#4cc9f0",
  T = "#16a596",
  O = "#ff8c2b",
  P = "#ff7bac",
  GN = "#66bb4a",
  C = "#b5651d",
  V = "#8e5bd6",
  SV = "#a9b8c6";

const PICS = {
  Popcorn: (d) => {
    for (let i = 0; i < 7; i++)
      d.p(
        i % 2 ? W : R,
        5 + (i * 32) / 7,
        20,
        5 + ((i + 1) * 32) / 7,
        20,
        9 + ((i + 1) * 24) / 7,
        42,
        9 + (i * 24) / 7,
        42,
      );
    d.r(Y, 4, 19, 34, 3);
    [
      [7, 15],
      [35, 15],
      [14, 16],
      [28, 16],
      [21, 16],
      [11, 9],
      [31, 9],
      [21, 9],
      [16, 5],
      [26, 5],
    ].forEach(([x, y], i) => {
      d.c(O, x, y + 0.8, 5);
      d.c(i % 3 ? "#ffe9a0" : Y, x, y, 4.8);
      d.c(W, x - 1, y - 1.2, 2.8);
    });
  },
  Ticket: (d) => {
    d.r(Y, 2, 9, 38, 24);
    d.r(R, 5, 12, 32, 18);
    d.cut(2, 21, 4);
    d.cut(40, 21, 4);
    d.p(
      W,
      21,
      13,
      23.5,
      18.5,
      29,
      19,
      25,
      22.5,
      26.5,
      28,
      21,
      25,
      15.5,
      28,
      17,
      22.5,
      13,
      19,
      18.5,
      18.5,
    );
  },
  Reel: (d) => {
    d.c(SV, 21, 21, 20);
    d.c(K, 21, 21, 17);
    d.c(SV, 21, 21, 14.5);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 - 1.57;
      d.c(B, 21 + Math.cos(a) * 9, 21 + Math.sin(a) * 9, 3.7);
    }
    d.c(R, 21, 21, 3);
  },
  "Movie specs": (d) => {
    d.r(W, 1, 11, 40, 20);
    d.r(R, 4, 14, 14, 14);
    d.r(B, 24, 14, 14, 14);
    d.p("#ff9aa2", 6, 15, 11, 15, 6, 24);
    d.p("#b8ecff", 26, 15, 31, 15, 26, 24);
    d.p(K, 1, 8, 41, 8, 41, 11, 1, 11);
    d.cut(21, 33, 5);
  },
  Clapper: (d) => {
    d.r(K, 3, 17, 36, 23);
    d.r(W, 3, 11, 36, 6);
    for (let i = 0; i < 5; i++)
      d.p(K, 4 + i * 8, 11, 8 + i * 8, 11, 5 + i * 8, 17, 1 + i * 8, 17);
    d.p(Y, 3, 9, 37, 1, 38, 6, 4, 12);
    d.r(SV, 7, 22, 28, 2);
    d.r(SV, 7, 28, 12, 2);
    d.r(R, 23, 28, 12, 8);
  },
  Donut: (d) => {
    d.c("#e0a35a", 21, 21, 20);
    d.c(P, 21, 20, 17.5);
    [
      [10, 14, Y],
      [16, 8, B],
      [27, 9, W],
      [33, 17, Y],
      [32, 27, B],
      [24, 33, W],
      [13, 31, Y],
      [7, 23, B],
      [21, 6, Y],
      [28, 32, GN],
    ].forEach(([x, y, c]) => d.r(c, x, y, 3, 2));
    d.c("#e0a35a", 21, 21, 8);
    d.cut(21, 21, 6);
  },
  "Ice cream": (d) => {
    d.p(C, 9, 20, 33, 20, 21, 42);
    d.p("#e0a35a", 13, 21, 18, 21, 25, 33, 22, 38);
    d.c(P, 13, 15, 8);
    d.c("#a8e6cf", 29, 15, 8);
    d.c(W, 21, 9, 8.5);
    d.c(R, 21, 2.5, 2.6);
    d.r(P, 7, 18, 28, 4);
  },
  Lollipop: (d) => {
    d.r(W, 19.5, 26, 3, 16);
    d.c(R, 21, 15, 14.5);
    for (let i = 0; i < 26; i++) {
      const a = i * 0.5,
        r = i * 0.5;
      d.c(i % 2 ? W : Y, 21 + Math.cos(a) * r, 15 + Math.sin(a) * r, 1.9);
    }
    d.p(B, 21, 30, 12, 25, 12, 35);
    d.p(B, 21, 30, 30, 25, 30, 35);
  },
  Cupcake: (d) => {
    d.p(T, 8, 24, 34, 24, 30, 41, 12, 41);
    for (let i = 0; i < 4; i++) d.r("#8fe0d4", 12 + i * 5, 25, 2, 16);
    d.e(P, 21, 21, 17, 6);
    d.e(W, 21, 15, 13, 6);
    d.e(P, 21, 9.5, 8.5, 5);
    d.c(R, 21, 4, 3.6);
  },
  "Gummy bear": (d) => {
    d.c(O, 12, 6, 5);
    d.c(O, 30, 6, 5);
    d.c(O, 21, 12, 11);
    d.e(O, 21, 29, 12, 12);
    d.e(R, 7, 24, 4, 6, 0.6);
    d.e(R, 35, 24, 4, 6, -0.6);
    d.e(R, 12, 38, 5, 4);
    d.e(R, 30, 38, 5, 4);
    d.e(Y, 21, 29, 7, 7);
    d.c(K, 17, 10, 1.7);
    d.c(K, 25, 10, 1.7);
    d.e(Y, 21, 15, 4, 2.6);
  },
  "Drive-in car": (d) => {
    d.p(B, 10, 20, 15, 9, 30, 9, 36, 20);
    d.p(W, 13, 19, 17, 11, 22, 11, 22, 19);
    d.p(W, 24, 19, 24, 11, 28.5, 11, 33, 19);
    d.r(R, 1, 19, 40, 13);
    d.r(W, 1, 24, 40, 2.5);
    d.c(K, 10, 33, 6);
    d.c(K, 32, 33, 6);
    d.c(SV, 10, 33, 2.8);
    d.c(SV, 32, 33, 2.8);
    d.c(Y, 39, 22, 2);
  },
  Moonlight: (d) => {
    d.c(Y, 19, 21, 18.5);
    d.cut(28, 16, 15);
    d.c(O, 9, 27, 2.6);
    d.c(O, 14, 34, 2);
    [
      [31, 12, 7],
      [36, 27, 5],
      [24, 24, 4],
    ].forEach(([x, y, r]) => {
      d.p(
        W,
        x,
        y - r,
        x + r * 0.35,
        y - r * 0.35,
        x + r,
        y,
        x + r * 0.35,
        y + r * 0.35,
        x,
        y + r,
        x - r * 0.35,
        y + r * 0.35,
        x - r,
        y,
        x - r * 0.35,
        y - r * 0.35,
      );
    });
  },
  "Night owl": (d) => {
    d.p(V, 7, 2, 16, 8, 26, 8, 35, 2, 36, 18, 6, 18);
    d.e(V, 21, 24, 16, 17);
    d.e("#c9a7ff", 21, 30, 10, 10);
    d.c(W, 14, 15, 6.6);
    d.c(W, 28, 15, 6.6);
    d.c(K, 14.5, 15, 3.2);
    d.c(K, 27.5, 15, 3.2);
    d.p(O, 18, 19, 24, 19, 21, 25);
    d.r(O, 14, 39, 4, 3);
    d.r(O, 24, 39, 4, 3);
  },
  Burger: (d) => {
    d.e("#e79a3c", 21, 15, 19, 13);
    d.r(GN, 1, 19, 40, 4);
    d.p(Y, 3, 23, 39, 23, 30, 29, 23, 24, 14, 30);
    d.r("#7a3b1d", 2, 26, 38, 6);
    d.r(R, 3, 23, 36, 3);
    d.r("#e79a3c", 3, 32, 36, 7);
    [
      [12, 8],
      [20, 5],
      [28, 8],
      [16, 12],
      [25, 12],
    ].forEach(([x, y]) => d.r(W, x, y, 2, 1.6));
  },
  Rocket: (d) => {
    d.p(R, 12, 24, 4, 36, 14, 34);
    d.p(R, 30, 24, 38, 36, 28, 34);
    d.e(W, 21, 19, 10, 18);
    d.p(R, 21, 0, 28, 9, 14, 9);
    d.c(K, 21, 17, 5.4);
    d.c(B, 21, 17, 3.8);
    d.p(O, 14, 34, 28, 34, 21, 42);
    d.p(Y, 17, 34, 25, 34, 21, 39);
  },
  "Hot chilli": (d) => {
    d.e(R, 25, 18, 10, 12, 0.5);
    d.e(R, 18, 28, 7, 12, 0.9);
    d.e(R, 10, 35, 9, 4, 0.1);
    d.e("#ff8a8a", 28, 16, 2, 6, 0.5);
    d.p(GN, 24, 9, 38, 12, 35, 5, 29, 4);
    d.p("#3f8f2f", 31, 5, 34, 0, 37, 1, 35, 6);
  },
  "Fried egg": (d) => {
    d.c(K, 17, 21, 17);
    d.c("#6b4555", 17, 21, 14.6);
    d.r(C, 32, 18, 10, 6);
    d.c(W, 13, 19, 8);
    d.c(W, 21, 24, 8);
    d.c(W, 19, 15, 6);
    d.c(Y, 17, 21, 5.2);
    d.c("#fff2a8", 15.5, 19.5, 1.6);
  },
  Pizza: (d) => {
    d.p(C, 1, 3, 41, 3, 39, 10, 3, 10);
    d.p(Y, 4, 10, 38, 10, 21, 41);
    d.c(R, 13, 15, 4);
    d.c(R, 27, 16, 4.4);
    d.c(R, 20, 26, 4);
    d.c(GN, 20, 14, 1.8);
    d.c(GN, 15, 23, 1.6);
    d.c(K, 25, 23, 1.8);
    d.c(K, 21, 33, 1.5);
  },
  Volcano: (d) => {
    d.p("#7a4636", 13, 16, 29, 16, 41, 41, 1, 41);
    d.p(
      R,
      13,
      16,
      29,
      16,
      32,
      24,
      28,
      22,
      26,
      32,
      22,
      23,
      18,
      34,
      15,
      22,
      11,
      26,
    );
    d.p(O, 16, 16, 26, 16, 24, 21, 18, 21);
    d.c(SV, 14, 8, 5);
    d.c(SV, 27, 7, 6);
    d.c(W, 20, 5, 5);
    d.c(Y, 21, 13, 3.4);
  },
  "Dragon fire": (d) => {
    d.p(R, 21, 0, 33, 14, 37, 26, 31, 39, 11, 39, 5, 26, 8, 15, 14, 18);
    d.e(R, 21, 28, 16, 13);
    d.p(O, 22, 10, 30, 23, 30, 35, 12, 35, 11, 24, 17, 25);
    d.e(Y, 21, 32, 7, 8);
    d.c(K, 17, 30, 1.8);
    d.c(K, 25, 30, 1.8);
    d.r(K, 18, 35, 6, 1.6);
  },
};
const WORLDS = [
  {
    name: "Matinee",
    bg: ["#b3202c", "#6d0f1f"],
    frame: "#ffc930",
    boss: "Burnt Bernie",
    bc: "#5a3440",
    bh: "#ffc930",
    pics: ["Popcorn", "Ticket", "Reel", "Movie specs", "Clapper"],
  },
  {
    name: "Sweet Counter",
    bg: ["#c2307c", "#5f1149"],
    frame: "#8fe8dc",
    boss: "Jawbreaker Jo",
    bc: "#19a7a0",
    bh: "#ff7bac",
    pics: ["Donut", "Ice cream", "Lollipop", "Cupcake", "Gummy bear"],
  },
  {
    name: "Drive-in",
    bg: ["#17606f", "#08293a"],
    frame: "#ff8c5a",
    boss: "The Night Usher",
    bc: "#7a50c8",
    bh: "#ffd54a",
    pics: ["Drive-in car", "Moonlight", "Night owl", "Burger", "Rocket"],
  },
  {
    name: "Hot Kitchen",
    bg: ["#c4531a", "#5c1d0c"],
    frame: "#fff3d6",
    boss: "Chef Cinder",
    bc: "#d5262f",
    bh: "#fff6e0",
    pics: ["Hot chilli", "Fried egg", "Pizza", "Volcano", "Dragon fire"],
  },
];

// Returns a 42x42 array of colours (or null for empty)
function rasterise(name) {
  const Q = 5,
    c = document.createElement("canvas");
  c.width = c.height = N * Q; // drawn 5x, so soft edges never pick a stray colour
  const g = c.getContext("2d", { willReadFrequently: true }),
    pal = new Set();
  g.scale(Q, Q);
  PICS[name](pen(g, pal));
  const key = (r, g, b) => (r << 16) | (g << 8) | b,
    cols = new Map([...pal].map((h) => [parseInt(h.slice(1), 16), h]));
  const d = g.getImageData(0, 0, N * Q, N * Q).data,
    out = [];
  for (let n = 0; n < N * N; n++) {
    // each block takes the pure colour that covers most of it
    const votes = new Map();
    let empty = 0,
      best = null,
      top = 0;
    for (let k = 0; k < Q * Q; k++) {
      const i =
        ((((n / N) | 0) * Q + ((k / Q) | 0)) * N * Q + (n % N) * Q + (k % Q)) *
        4;
      if (d[i + 3] < 130) {
        empty++;
        continue;
      }
      const h = cols.get(key(d[i], d[i + 1], d[i + 2]));
      if (h) votes.set(h, (votes.get(h) || 0) + 1);
    }
    if (empty <= (Q * Q) / 2)
      for (const [h, v] of votes)
        if (v > top) {
          top = v;
          best = h;
        }
    out.push(best);
  }
  return out;
}

function sprite(w, h, draw, k = 4) {
  const c = document.createElement("canvas");
  c.width = w * k;
  c.height = h * k;
  const g = c.getContext("2d");
  g.scale(k, k);
  draw(g);
  return c;
}
const circ = (g, c, x, y, r) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const kernelSprite = (a, b, hi) =>
  sprite(20, 20, (g) => {
    const o = g.createRadialGradient(10, 10, 3, 10, 10, 10);
    o.addColorStop(0, a);
    o.addColorStop(1, a + "00");
    g.fillStyle = o;
    g.fillRect(0, 0, 20, 20); // glow, so hot kernels stand out
    const s = (c, k) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(10, 10 + 7 * k);
      g.bezierCurveTo(
        10 + 4 * k,
        10 + 5 * k,
        10 + 9 * k,
        10 - 6 * k,
        10,
        10 - 7 * k,
      );
      g.bezierCurveTo(
        10 - 9 * k,
        10 - 6 * k,
        10 - 4 * k,
        10 + 5 * k,
        10,
        10 + 7 * k,
      );
      g.fill();
    };
    s(b, 1.25);
    s(a, 1);
    g.fillStyle = hi;
    g.beginPath();
    g.ellipse(7.6, 7, 1.6, 2.6, 0.4, 0, 7);
    g.fill();
    s("rgba(255,255,255,0)", 1);
    g.fillStyle = "#fff6e0";
    g.beginPath();
    g.ellipse(10, 15.4, 1.6, 1.4, 0, 0, 7);
    g.fill();
  });
const SPR = {
  gold: kernelSprite("#ffc21a", "#a85b00", "#fff3b0"),
  red: kernelSprite("#ff4a2b", "#7d0d0d", "#ffc4a8"),
  fire: sprite(24, 24, (g) => {
    circ(g, "rgba(255,120,0,.45)", 12, 12, 12);
    circ(g, "#ff7a00", 12, 12, 8);
    circ(g, "#ffe14a", 12, 12, 5);
    circ(g, "#fff", 12, 12, 2.5);
  }),
  corn: [0, 1, 2].map((v) =>
    sprite(22, 22, (g) => {
      const q = [
        [7, 8],
        [14.5, 7.5],
        [15.5, 14],
        [8, 15],
        [11, 11],
      ].map(([x, y], i) => [
        x + Math.sin(v * 3 + i) * 0.9,
        y + Math.cos(v * 2 + i) * 0.9,
        4.3 + ((i + v) % 2) * 0.5,
      ]);
      q.forEach(([x, y, r]) => circ(g, "#b9803a", x, y + 0.6, r + 1));
      q.forEach(([x, y, r]) => circ(g, "#fff0cc", x, y, r));
      q.forEach(([x, y, r]) => circ(g, "#fffdf4", x - 1, y - 1, r * 0.55));
      circ(g, "#eda92e", 11.5, 12, 1.7);
    }),
  ),
};

const PANS = [
  {
    id: "iron",
    name: "House pan",
    cost: 0,
    a: "#4b4f5c",
    b: "#2b2e38",
    rim: "#8b92a3",
    h: "#d5262f",
  },
  {
    id: "copper",
    name: "Copper top",
    cost: 250,
    a: "#d9793e",
    b: "#94431c",
    rim: "#ffc79a",
    h: "#5a2a1a",
  },
  {
    id: "mint",
    name: "Mint chip",
    cost: 500,
    a: "#3fc9b0",
    b: "#19826f",
    rim: "#d8fff5",
    h: "#5b3425",
  },
  {
    id: "berry",
    name: "Berry blast",
    cost: 900,
    a: "#e04a93",
    b: "#8f1c58",
    rim: "#ffd0e6",
    h: "#f7e7c8",
  },
  {
    id: "star",
    name: "Starlight",
    cost: 1500,
    a: "#6a53d1",
    b: "#36278a",
    rim: "#ffe27a",
    h: "#ffe27a",
  },
  {
    id: "gold",
    name: "Golden reel",
    cost: 3000,
    a: "#ffc930",
    b: "#c47a00",
    rim: "#fff6c9",
    h: "#d5262f",
  },
];
// w is the catching width; look is where the eyes point; mood 0 calm, 1 happy, 2 riot
function drawPan(g, x, y, w, skin, look = [0, -1], mood = 0) {
  const p = PANS[skin] || PANS[0],
    h = w / 2,
    d = 30;
  g.fillStyle = p.b;
  g.fillRect(x + h - 8, y + 5, 26, 9);
  g.fillStyle = p.h;
  g.beginPath();
  g.roundRect(x + h + 12, y + 2, 30, 14, 7);
  g.fill();
  g.fillStyle = p.b;
  g.beginPath();
  g.moveTo(x - h, y);
  g.bezierCurveTo(x - h + 4, y + d * 1.3, x + h - 4, y + d * 1.3, x + h, y);
  g.fill();
  g.fillStyle = p.a;
  g.beginPath();
  g.moveTo(x - h + 3, y);
  g.bezierCurveTo(
    x - h + 8,
    y + d * 1.05,
    x + h - 24,
    y + d * 1.1,
    x + h - 14,
    y,
  );
  g.fill();
  g.fillStyle = p.rim;
  g.beginPath();
  g.roundRect(x - h, y - 4, w, 9, 5);
  g.fill();
  const m = Math.hypot(...look) || 1;
  for (const s of [-1, 1]) {
    circ(g, "#fff", x + s * 11, y + 13, 7);
    circ(
      g,
      "#2a0d14",
      x + s * 11 + (look[0] / m) * 3,
      y + 13 + (look[1] / m) * 3,
      3.6,
    );
  }
  if (mood === 2) {
    g.strokeStyle = "#2a0d14";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x - 19, y + 5);
    g.lineTo(x - 5, y + 10);
    g.moveTo(x + 19, y + 5);
    g.lineTo(x + 5, y + 10);
    g.stroke();
  }
}
function drawBoss(g, x, y, r, wi, hurt, t, look = 0) {
  const w = WORLDS[wi];
  g.save();
  g.translate(x, y);
  g.rotate(Math.sin(t * 2) * 0.06);
  g.scale(r / 70, r / 70);
  const lob = [
    [-44, -28, 34],
    [0, -46, 38],
    [44, -28, 34],
    [-50, 18, 32],
    [50, 18, 32],
    [-22, 44, 32],
    [24, 44, 32],
    [0, 0, 56],
  ];
  lob.forEach(([a, b, c]) => circ(g, "#2a0d14", a, b, c + 5));
  lob.forEach(([a, b, c]) => circ(g, hurt ? "#fff" : w.bc, a, b, c));
  g.globalAlpha = 0.25;
  lob
    .slice(0, 3)
    .forEach(([a, b, c]) => circ(g, "#fff", a - 6, b - 8, c * 0.5));
  g.globalAlpha = 1;
  for (const s of [-1, 1]) {
    circ(g, "#fff6e0", s * 24, -6, 17);
    circ(g, "#2a0d14", s * 24 + look * 6, -2, 8);
    g.fillStyle = "#2a0d14";
    g.save();
    g.translate(s * 25, -27);
    g.rotate(s * -0.35);
    g.fillRect(-18, -5, 36, 9);
    g.restore();
  }
  g.beginPath();
  g.ellipse(0, 32, 26, 13 + Math.sin(t * 5) * 4, 0, 0, 7);
  g.fill();
  g.fillStyle = "#fff6e0";
  for (let i = -1; i < 2; i++) g.fillRect(i * 14 - 5, 20, 10, 8);
  g.fillStyle = w.bh;
  g.strokeStyle = "#2a0d14";
  g.lineWidth = 5;
  g.beginPath();
  if (wi === 0) {
    g.moveTo(-40, -66);
    g.lineTo(-46, -104);
    g.lineTo(-20, -84);
    g.lineTo(0, -112);
    g.lineTo(20, -84);
    g.lineTo(46, -104);
    g.lineTo(40, -66);
  } else if (wi === 1) {
    g.moveTo(0, -80);
    g.lineTo(-44, -104);
    g.lineTo(-44, -58);
    g.lineTo(0, -80);
    g.lineTo(44, -104);
    g.lineTo(44, -58);
  } else if (wi === 2) {
    g.rect(-40, -100, 80, 30);
    g.rect(-52, -74, 104, 10);
  } else {
    g.arc(-26, -98, 20, 0, 7);
    g.arc(4, -106, 24, 0, 7);
    g.arc(32, -96, 18, 0, 7);
    g.rect(-34, -96, 68, 32);
  }
  g.closePath();
  g.stroke();
  g.fill();
  g.restore();
}
