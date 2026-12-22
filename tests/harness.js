/* ==========================================================================
   Dorvim Sandbox — headless test harness (Node only, zero dependencies)
   Loads the browser scripts with a fake canvas and a fixed random seed so
   the physics can be tested without opening a browser.
   ========================================================================== */
'use strict';
const path = require('path');

const JS = path.join(__dirname, '..', 'js');

function fakeCtx() {
  return new Proxy({}, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'createImageData') {
        return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
      }
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop() {} });
      }
      if (prop === 'getImageData') {
        return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
      }
      return () => {};
    },
    set(target, prop, value) { target[prop] = value; return true; }
  });
}

function fakeCanvas() {
  const ctx = fakeCtx();
  const canvas = {
    width: 0,
    height: 0,
    style: {},
    toDataURL: () => 'data:image/png;base64,'
  };
  canvas.getContext = () => ctx;
  return canvas;
}

// Deterministic Math.random for dioramas and the engine seed.
let seed = 0x2545f491;
function seededRandom() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
}

global.window = {};
global.document = { createElement: () => fakeCanvas(), documentElement: {} };
global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
Math.random = seededRandom;
const realNow = Date.now;
Date.now = () => 1234567;

const audioCalls = [];
window.DorvimAudio = new Proxy({}, {
  get: (_, name) => (...args) => { audioCalls.push([name, args]); }
});

require(path.join(JS, 'i18n.js'));
require(path.join(JS, 'elements.js'));
require(path.join(JS, 'engine.js'));
require(path.join(JS, 'dioramas.js'));
Date.now = realNow;

const E = window.DorvimElements;
const ID = E.ID;

/** A fresh engine sized like a small stage (cellSize 4). */
function makeEngine(stageW = 640, stageH = 400) {
  const eng = window.DorvimEngine.createEngine(fakeCanvas(), fakeCanvas());
  eng.resize(stageW, stageH, false);
  return eng;
}

function fillRect(eng, x0, y0, x1, y1, id) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) eng.setCell(x, y, id);
  }
}

function count(eng, id, x0 = 0, y0 = 0, x1 = eng.getWidth() - 1, y1 = eng.getHeight() - 1) {
  let n = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) if (eng.getCellId(x, y) === id) n++;
  }
  return n;
}

function run(eng, ticks) {
  for (let k = 0; k < ticks; k++) eng.step();
}

/** Lowest (largest y) row that still holds a cell of this id, or -1. */
function lowestY(eng, id) {
  for (let y = eng.getHeight() - 1; y >= 0; y--) {
    for (let x = 0; x < eng.getWidth(); x++) if (eng.getCellId(x, y) === id) return y;
  }
  return -1;
}

/** Height of the column of `id` cells in column x. */
function columnCount(eng, x, id) {
  return count(eng, id, x, 0, x, eng.getHeight() - 1);
}

module.exports = {
  E, ID, window, audioCalls,
  makeEngine, fakeCanvas, fillRect, count, run, lowestY, columnCount
};
