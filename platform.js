// Saves live in the player's browser. There are no ads here, so the ad buttons stay hidden.
"use strict";
const Platform = {
  busy: false,
  rewarded: false,
  device: null,
  async init() {},
  progress() {},
  msg() {},
  score() {},
  async ad() {
    return false;
  },
  async load() {
    try {
      const s = JSON.parse(localStorage.getItem("kernelriot"));
      return s && typeof s === "object" ? s : null;
    } catch (e) {
      return null;
    }
  },
  save(s) {
    try {
      localStorage.setItem("kernelriot", JSON.stringify(s));
    } catch (e) {}
  },
};
