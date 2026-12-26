// Themes the player can pick in Settings. Cinema is the original look and takes its colours from WORLDS.
// Every scene is drawn in playfield units: the playfield is 0..540 wide, l and r are the window edges,
// t and e its top and bottom. looks holds one palette per world.
"use strict";
const pick = (i) => {
  const x = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
}; // fixed scatter, so repaints match
const fade = (g, y0, y1, ...c) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k));
  return q;
};
const blob = (g, x, y, r, c) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c);
  q.addColorStop(1, c.slice(0, 7) + "00");
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
const sparkle = (g, x, y, r) => {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      k = i % 2 ? r * 0.28 : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.fill();
};
const beams = {};
// a soft-edged cone of light, painted once per colour and then only turned and stretched
const beam = (g, x, y, a, w, len, c) => {
  let s = beams[c + w];
  if (!s) {
    s = beams[c + w] = document.createElement("canvas");
    s.width = 512;
    s.height = Math.ceil(Math.tan(w) * 1024);
    const q = s.getContext("2d"),
      im = q.createImageData(s.width, s.height),
      n = parseInt(c.slice(1, 7), 16),
      top = parseInt(c.slice(7), 16);
    for (let i = 0; i < s.width * s.height; i++) {
      const u = (i % 512) + 0.5,
        v = ((i / 512) | 0) + 0.5 - s.height / 2,
        r = Math.hypot(u, v) / 512,
        side = Math.max(0, 1 - Math.abs(Math.atan2(v, u)) / w);
      im.data.set(
        [
          n >> 16,
          (n >> 8) & 255,
          n & 255,
          top *
            side *
            side *
            (3 - 2 * side) *
            Math.max(0, 1 - r) *
            Math.min(1, r * 8),
        ],
        i * 4,
      );
    }
    q.putImageData(im, 0, 0);
  }
  const h = (s.height / 512) * len;
  g.save();
  g.globalCompositeOperation = "lighter";
  g.translate(x, y);
  g.rotate(a);
  g.drawImage(s, 0, -h / 2, len, h);
  g.restore();
};

const THEMES = [
  {
    id: "cinema",
    name: "Cinema",
    dust: "#fff3c8",
    disco: ["#ffe14a", "#ff5a2b", "#fff6e0"],
    live(g, w, c, l, r, t, e) {
      for (const s of [-1, 1])
        for (let k = 0; k < 2; k++)
          beam(
            g,
            s < 0 ? l * (0.25 + k * 0.5) : r - (r - 540) * (0.25 + k * 0.5),
            t - 20,
            Math.PI / 2 + Math.sin(c * (0.35 + k * 0.13) + s + k * 2) * 0.32,
            0.16,
            e - t,
            "#fff0c85c",
          );
    },
  },
  {
    id: "neon",
    name: "Neon arcade",
    glow: 1,
    dust: "#8ff6ff",
    disco: ["#ff3fb4", "#27e0e6", "#b26bff"],
    lamp: "#96dcff",
    looks: [
      { bg: ["#3a1580", "#12062e"], frame: "#2af0f0" },
      { bg: ["#6b1273", "#1e0530"], frame: "#ff6fd6" },
      { bg: ["#0f3f80", "#060f30"], frame: "#7dff8a" },
      { bg: ["#7a184c", "#23061f"], frame: "#ffb02e" },
    ],
    scene(b, w, l, r, t, e, H) {
      const z = H * 0.7;
      b.fillStyle = fade(b, t, z, w.bg[1], w.bg[0], "#ff4fa0");
      b.fillRect(l, t, r - l, z - t);
      b.fillStyle = "#fff";
      for (let i = 0; i < 110; i++) {
        b.globalAlpha = 0.2 + pick(i) * 0.6;
        b.fillRect(
          l + pick(i + 200) * (r - l),
          t + pick(i + 400) * (z - t) * 0.6,
          2,
          2,
        );
      }
      b.globalAlpha = 1;
      b.save();
      b.beginPath();
      b.rect(l, t, r - l, z - t);
      b.clip();
      blob(b, 270, z - 60, 760, "#ff4fa055");
      circ(
        b,
        fade(b, z - 520, z, "#ffe66b", "#ff8a3c", "#ff2f8e"),
        270,
        z - 70,
        450,
      );
      b.fillStyle = w.bg[0];
      for (let i = 0; i < 9; i++)
        b.fillRect(l, z - 330 + i * 38, r - l, 3 + i * 1.8);
      b.restore();
      for (const [k, c] of [
        [1, "#2a0f5c"],
        [0, "#0d0526"],
      ])
        for (let x = l - 20, i = k * 90; x < r; i++) {
          const bw = 38 + pick(i) * 44,
            bh = 50 + pick(i + 50) * (k ? 210 : 130);
          b.fillStyle = c;
          b.fillRect(x, z - bh, bw + 1, bh);
          if (!k)
            for (let y = z - bh + 10; y < z - 8; y += 15)
              for (let u = 7; u < bw - 8; u += 13)
                if (pick(x + y * 3 + u) > 0.58) {
                  b.fillStyle = pick(y + u) > 0.5 ? "#ffd76b" : "#38e8f0";
                  b.globalAlpha = 0.8;
                  b.fillRect(x + u, y, 5, 7);
                  b.globalAlpha = 1;
                }
          x += bw;
        }
      b.fillStyle = fade(b, z, e, "#3c0f7a", "#0b0422");
      b.fillRect(l, z, r - l, e - z);
      b.strokeStyle = "#ff4fd0";
      b.lineWidth = 2;
      b.globalAlpha = 0.75;
      for (let i = -34; i <= 34; i++) {
        b.beginPath();
        b.moveTo(270 + i * 34, z);
        b.lineTo(270 + i * 190, e);
        b.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const y = z + (e - z) * (i / 9) ** 2;
        b.beginPath();
        b.moveTo(l, y);
        b.lineTo(r, y);
        b.stroke();
      }
      b.globalAlpha = 1;
      b.shadowColor = "#ff4fd0";
      b.shadowBlur = 24;
      b.fillStyle = "#ffd0f4";
      b.fillRect(l, z - 2, r - l, 4);
      for (const [y, c] of [
        [14, w.frame],
        [26, "#ff4fd0"],
      ]) {
        b.shadowColor = c;
        b.fillStyle = c;
        b.fillRect(l, t + y, r - l, 4);
      }
      b.shadowBlur = 0;
    },
    inner(b, w, H) {
      b.strokeStyle = w.frame;
      b.lineWidth = 1.5;
      const z = H - 150;
      b.globalAlpha = 0.3;
      for (let i = -9; i <= 9; i++) {
        b.beginPath();
        b.moveTo(270 + i * 30, z);
        b.lineTo(270 + i * 95, H + 30);
        b.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const y = z + 180 * (i / 6) ** 1.7;
        b.beginPath();
        b.moveTo(0, y);
        b.lineTo(540, y);
        b.stroke();
      }
      b.globalAlpha = 1;
    },
    live(g, w, c, l, r, t, e, H) {
      const z = H * 0.7;
      g.fillStyle = "#ff9be8";
      for (let i = 0; i < 5; i++) {
        const k = (c * 0.22 + i / 5) % 1;
        g.globalAlpha = k * 0.8;
        g.fillRect(l, z + (e - z) * k * k, r - l, 1 + k * 4);
      } // the floor rushes towards you
      for (let i = 0; i < 4; i++) {
        const k = (c * (0.05 + i * 0.014) + i * 0.27) % 1,
          x = i % 2 ? r - k * (r - l) : l + k * (r - l),
          y = z - 250 - i * 55;
        g.globalAlpha = 0.9;
        g.fillStyle = i % 2 ? "#ff5fa8" : "#6ff5ff";
        g.fillRect(x, y, 14, 3);
        g.globalAlpha = 0.3;
        g.fillRect(i % 2 ? x + 14 : x - 40, y + 0.5, 40, 2);
      } // flying cars
      g.globalAlpha = 1;
    },
  },
  {
    id: "space",
    name: "Space cruise",
    glow: 1,
    dust: "#ffffff",
    star: 1,
    disco: ["#ffb84a", "#7a5cff", "#6fd8ff"],
    lamp: "#bed2ff",
    looks: [
      { bg: ["#26348a", "#080b26"], frame: "#ffb84a" },
      { bg: ["#5a2a8c", "#150a30"], frame: "#8fd8ff" },
      { bg: ["#0f5a78", "#04131f"], frame: "#ffd27a" },
      { bg: ["#7d2f45", "#1c0814"], frame: "#ffc9a0" },
    ],
    scene(b, w, l, r, t, e, H) {
      b.fillStyle = fade(b, t, e, w.bg[1], "#0b0d2e", w.bg[1]);
      b.fillRect(l, t, r - l, e - t);
      for (const [x, y, s, c] of [
        [l * 0.75, H * 0.3, 420, "#7a3ce070"],
        [l * 0.2, H * 0.8, 380, "#1f7fd660"],
        [540 + (r - 540) * 0.7, H * 0.62, 460, "#d0408050"],
        [540 + (r - 540) * 0.25, H * 0.15, 340, "#2f9fd050"],
      ])
        blob(b, x, y, s, c);
      for (let i = 0; i < 260; i++) {
        b.globalAlpha = 0.25 + pick(i) * 0.75;
        circ(
          b,
          i % 9 ? "#fff" : "#ffd98a",
          l + pick(i + 300) * (r - l),
          t + pick(i + 600) * (e - t),
          0.8 + pick(i + 900) * 1.7,
        );
      }
      b.globalAlpha = 1;
      const s = Math.min(150, -l * 0.3),
        px = l * 0.6,
        py = H * 0.56; // a caramel planet with a ring
      const ring = (a0, a1) => {
        for (const [k, c] of [
          [1.75, "#ffdf9ad0"],
          [1.56, "#e8a24ad0"],
        ]) {
          b.strokeStyle = c;
          b.lineWidth = s * 0.09;
          b.beginPath();
          b.ellipse(px, py, s * k, s * k * 0.28, -0.32, a0, a1);
          b.stroke();
        }
      };
      blob(b, px, py, s * 2, "#ffb84a40");
      ring(Math.PI, Math.PI * 2);
      b.save();
      b.beginPath();
      b.arc(px, py, s, 0, 7);
      b.clip();
      b.fillStyle = "#e8893a";
      b.fillRect(px - s, py - s, s * 2, s * 2);
      [
        ["#ffc36b", -0.75, 0.3],
        ["#c9622a", -0.28, 0.16],
        ["#ffd89a", 0.02, 0.2],
        ["#b9531f", 0.42, 0.22],
      ].forEach(([c, y, h]) => {
        b.save();
        b.translate(px, py);
        b.rotate(-0.32);
        b.fillStyle = c;
        b.fillRect(-s * 1.5, y * s, s * 3, h * s);
        b.restore();
      });
      const q = b.createRadialGradient(
        px - s * 0.4,
        py - s * 0.4,
        s * 0.3,
        px,
        py,
        s * 1.1,
      );
      q.addColorStop(0, "rgba(255,255,255,.2)");
      q.addColorStop(1, "rgba(10,4,40,.75)");
      b.fillStyle = q;
      b.fillRect(px - s, py - s, s * 2, s * 2);
      b.restore();
      ring(0, Math.PI);
      const mx = 540 + (r - 540) * 0.6,
        my = H * 0.34,
        m = s * 0.62;
      blob(b, mx, my, m * 2, "#b8c8ff40");
      circ(b, "#c9d3f0", mx, my, m);
      [
        [-0.3, -0.2, 0.24],
        [0.35, 0.1, 0.17],
        [-0.1, 0.45, 0.2],
        [0.25, -0.5, 0.12],
      ].forEach(([x, y, k]) => {
        circ(b, "#a3b0d8", mx + x * m, my + y * m, k * m);
        circ(b, "#b6c2e4", mx + x * m + 2, my + y * m + 2, k * m * 0.8);
      });
      for (const [k, c] of [
        [60, "#1a2258"],
        [0, "#0c1136"],
      ]) {
        b.fillStyle = c;
        b.beginPath();
        b.moveTo(l, e);
        for (let x = l; x <= r + 30; x += 30)
          b.lineTo(
            x,
            H - 70 - k - Math.sin(x * 0.011 + k) * 26 - Math.sin(x * 0.031) * 9,
          );
        b.lineTo(r, e);
        b.fill();
      }
      for (let i = 0; i < 16; i++) {
        b.fillStyle = "#080b28";
        b.beginPath();
        b.ellipse(
          l + pick(i + 40) * (r - l),
          H - 24 + pick(i) * 20,
          18 + pick(i + 9) * 26,
          6 + pick(i) * 5,
          0,
          0,
          7,
        );
        b.fill();
      }
    },
    inner(b, w, H) {
      blob(b, 90, H * 0.72, 300, w.frame + "30");
      blob(b, 480, H * 0.2, 300, "#7a5cff40");
      for (let i = 0; i < 90; i++) {
        b.globalAlpha = 0.15 + pick(i) * 0.5;
        circ(
          b,
          "#fff",
          pick(i + 31) * 540,
          pick(i + 77) * H,
          0.7 + pick(i + 5) * 1.3,
        );
      }
      b.globalAlpha = 1;
    },
    live(g, w, c, l, r, t, e, H) {
      g.fillStyle = "#fff";
      for (let i = 0; i < 22; i++) {
        const x = i % 2 ? l * pick(i + 3) : 540 + (r - 540) * pick(i + 3);
        g.globalAlpha = 0.5 + 0.5 * Math.sin(c * (1 + pick(i) * 2) + i);
        sparkle(g, x, t + pick(i + 60) * (H - 160), 4 + pick(i + 8) * 6);
      }
      const k = (c % 5) / 1.1;
      if (k < 1) {
        const n = Math.floor(c / 5),
          x = l + pick(n) * (r - l) * 0.9 + k * 420,
          y = t + 60 + pick(n + 7) * 260 + k * 190;
        g.strokeStyle = "#fff";
        g.lineWidth = 3;
        g.lineCap = "round";
        g.globalAlpha = 1 - k;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - 90, y - 41);
        g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 6; i++) {
        const f = (c * 0.012 + pick(i + 12)) % 1,
          x =
            i % 2
              ? l * (0.12 + pick(i) * 0.8)
              : 540 + (r - 540) * (0.12 + pick(i) * 0.8),
          y = e + 40 - f * (e - t + 80),
          z = 30 + pick(i + 2) * 26;
        g.save();
        g.translate(x + Math.sin(c * 0.5 + i) * 16, y);
        g.rotate(c * 0.3 + i);
        g.drawImage(SPR.corn[i % 3], -z / 2, -z / 2, z, z);
        g.restore();
      } // popcorn without gravity
    },
  },
  {
    id: "gold",
    name: "Golden gala",
    dust: "#ffe08a",
    star: 1,
    disco: ["#ffe08a", "#c8314e", "#fff4cf"],
    lamp: "#ffdc8c",
    looks: [
      { bg: ["#43321f", "#120d08"], frame: "#f2c14e" },
      { bg: ["#561d33", "#16060d"], frame: "#f7cf74" },
      { bg: ["#17495a", "#060f13"], frame: "#f2c14e" },
      { bg: ["#5a2f10", "#160a03"], frame: "#ffdb8a" },
    ],
    scene(b, w, l, r, t, e, H) {
      b.fillStyle = w.bg[1];
      b.fillRect(l, t, r - l, e - t);
      const R = r - l;
      for (let i = 0; i < 44; i++) {
        const a = Math.PI + (i * Math.PI) / 44;
        b.fillStyle = i % 2 ? w.bg[0] : "#00000000";
        b.beginPath();
        b.moveTo(270, H * 0.8);
        b.arc(270, H * 0.8, R, a, a + Math.PI / 44);
        b.fill();
      }
      blob(b, 270, H * 0.75, 900, w.frame + "30");
      b.lineWidth = 2;
      b.strokeStyle = w.frame;
      b.globalAlpha = 0.2;
      for (let i = 0; i <= 44; i += 2) {
        const a = Math.PI + (i * Math.PI) / 44;
        b.beginPath();
        b.moveTo(270, H * 0.8);
        b.lineTo(270 + Math.cos(a) * R, H * 0.8 + Math.sin(a) * R);
        b.stroke();
      }
      b.globalAlpha = 1;
      const fan = (x, y, s) => {
        circ(b, w.bg[1], x, y, s);
        b.strokeStyle = w.frame;
        for (const [k, h] of [
          [1, 5],
          [0.78, 2],
          [0.56, 3],
          [0.3, 2],
        ]) {
          b.lineWidth = h;
          b.beginPath();
          b.arc(x, y, s * k, Math.PI, 0);
          b.stroke();
        }
        b.lineWidth = 1.5;
        for (let i = 1; i < 8; i++) {
          const a = Math.PI + (i * Math.PI) / 8;
          b.beginPath();
          b.moveTo(x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3);
          b.lineTo(x + Math.cos(a) * s * 0.78, y + Math.sin(a) * s * 0.78);
          b.stroke();
        }
      };
      const n = Math.ceil(r / 120) + 1;
      for (let k = 0; k < 2; k++)
        for (let i = -n; i < n; i++)
          fan(270 + i * 120 + (k ? 0 : 60), H - 40 + k * 52, 60); // art deco fans along the front of the stage
      for (const [y, h] of [
        [0, 30],
        [38, 5],
        [49, 2],
      ]) {
        b.fillStyle =
          h > 9 ? fade(b, t, t + 30, "#fff0bd", w.frame, "#8a5e12") : w.frame;
        b.fillRect(l, t + y, R, h);
      }
      b.fillStyle = w.bg[1];
      for (let i = -n * 3; i < n * 3; i++) {
        const x = 270 + i * 40;
        b.beginPath();
        b.moveTo(x - 9, t + 15);
        b.lineTo(x, t + 6);
        b.lineTo(x + 9, t + 15);
        b.lineTo(x, t + 24);
        b.fill();
      }
    },
    inner(b, w, H) {
      b.strokeStyle = w.frame;
      b.globalAlpha = 0.26;
      b.lineWidth = 2;
      for (let k = 0; k < 2; k++)
        for (let i = -1; i < 6; i++)
          for (const s of [54, 38, 20]) {
            b.beginPath();
            b.arc(i * 108 + (k ? 54 : 0), H - 10 + k * 46, s, Math.PI, 0);
            b.stroke();
          }
      b.globalAlpha = 1;
    },
    live(g, w, c, l, r, t, e, H) {
      for (const s of [-1, 1])
        beam(
          g,
          s < 0 ? l * 0.5 : 540 + (r - 540) * 0.5,
          e - 20,
          -Math.PI / 2 + Math.sin(c * 0.4 + s) * 0.5,
          0.08,
          (e - t) * 1.1,
          "#ffe9a850",
        );
      for (let i = 0; i < 34; i++) {
        const f = (c * (0.03 + pick(i) * 0.035) + pick(i + 5)) % 1,
          x =
            (i % 2 ? l * pick(i + 9) : 540 + (r - 540) * pick(i + 9)) +
            Math.sin(c + i) * 14,
          y = t + 50 + f * (e - t);
        g.fillStyle = i % 3 ? "#ffd766" : "#fff4cf";
        g.globalAlpha = 0.9;
        g.fillRect(x, y, 7, 2 + 6 * Math.abs(Math.sin(c * 3 + i)));
      }
      g.globalAlpha = 1; // gold confetti
    },
  },
];
const theme = () => THEMES[S.opt.theme] || THEMES[0];
