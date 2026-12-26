// Recorded and studio-produced CC0 audio. Sources are listed in CREDITS-audio.txt.
"use strict";
const Sound = {
  x: null,
  sfx: true,
  mus: true,
  allowed: true,
  hold: false,
  last: {},
  raw: {},
  buf: {},
  world: 0,
  cur: -1,
  job: 0,
  src: null,
  rate: 1,
  VOL: {
    hit: 0.3,
    pop: 0.6,
    pan: 0.35,
    tick: 0.5,
    boom: 0.6,
    gift: 0.5,
    lose: 0.6,
    win: 0.8,
    riot: 0.8,
    coin: 0.6,
    boss: 0.4,
  },
  async load(step) {
    // fetch now, decode once the first tap allows audio
    await Promise.all(
      Object.keys(this.VOL).map(async (n) => {
        try {
          const r = await fetch(`audio/${n}.mp3`);
          if (r.ok) {
            this.raw[n] = await r.arrayBuffer();
            this.decode(n);
          }
        } catch (e) {}
        step();
      }),
    );
  },
  decode(n) {
    const r = this.raw[n];
    if (!this.x || !r) return;
    delete this.raw[n];
    this.x.decodeAudioData(
      r,
      (b) => {
        this.buf[n] = b;
      },
      () => {},
    );
  },
  wake() {
    try {
      if (!this.x) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        const x = (this.x = new A());
        this.out = x.createGain();
        this.out.connect(x.destination);
        this.fx = x.createGain();
        this.mu = x.createGain();
        this.fx.connect(this.out);
        this.mu.connect(this.out);
        for (const n in this.VOL) this.decode(n);
      }
      this.resume();
      this.mix();
    } catch (e) {}
  },
  mix() {
    if (!this.x) return;
    this.out.gain.value = this.allowed && !this.hold ? 1 : 0;
    this.fx.gain.value = this.sfx ? 0.8 : 0;
    this.mu.gain.value = this.mus ? 0.45 : 0;
    if (this.mus) this.music();
  },
  // Mutes rather than suspends: a suspend can finish after a later resume and leave the game silent.
  duck(v) {
    this.hold = v;
    this.mix();
    if (!v) this.resume();
  },
  resume() {
    if (this.x && this.x.state !== "running") this.x.resume().catch(() => {});
  }, // phones stop audio themselves when locked
  set fast(v) {
    this.rate = v ? 1.12 : 1;
    if (this.src) this.src.playbackRate.value = this.rate;
  },
  play(n, k = 0) {
    const b = this.buf[n];
    if (!b || !this.sfx || this.x.state !== "running") return;
    const now = this.x.currentTime,
      gap =
        {
          hit: 0.035,
          pop: 0.05,
          pan: 0.05,
          tick: 0.04,
          boom: 0.06,
          boss: 0.06,
        }[n] || 0.02;
    if (now - (this.last[n] || 0) < gap) return;
    this.last[n] = now;
    const s = this.x.createBufferSource(),
      g = this.x.createGain(),
      i = k % 10;
    s.buffer = b;
    g.gain.value = this.VOL[n];
    s.connect(g);
    g.connect(this.fx);
    // combos climb a pentatonic scale
    s.playbackRate.value =
      n === "hit"
        ? 0.6 * 2 ** (([0, 2, 4, 7, 9][i % 5] + 12 * ((i / 5) | 0)) / 12)
        : n === "pop"
          ? 0.7 + k * 0.2
          : 1;
    s.start();
  },
  async music() {
    // one track per world, loaded only when it is needed
    const w = this.world;
    if (this.cur === w) return;
    this.cur = w;
    const job = ++this.job;
    if (this.src) this.src.stop();
    this.src = null;
    try {
      const r = await fetch(`audio/music${w + 1}.mp3`),
        b = await this.x.decodeAudioData(await r.arrayBuffer());
      if (job !== this.job) return;
      const s = (this.src = this.x.createBufferSource());
      s.buffer = b;
      s.loop = true;
      s.playbackRate.value = this.rate;
      s.connect(this.mu);
      s.start();
    } catch (e) {
      if (job === this.job) this.cur = -1;
    }
  },
};
