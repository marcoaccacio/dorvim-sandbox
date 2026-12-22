'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ID, makeEngine, fillRect, count, run } = require('./harness.js');

/** Row of the single cell of `id` in column x (or -1). */
function rowOf(eng, x, id) {
  for (let y = 0; y < eng.getHeight(); y++) if (eng.getCellId(x, y) === id) return y;
  return -1;
}

test('a falling drop of water never skips more than two cells in a tick', () => {
  const eng = makeEngine(640, 640);
  eng.setCell(40, 0, ID.water);
  let prev = 0;
  for (let k = 0; k < 60; k++) {
    eng.step();
    const y = rowOf(eng, 40, ID.water);
    if (y < 0) break; // splashed on landing
    assert.ok(y - prev <= 2, `jumped ${y - prev} cells on tick ${k}`);
    prev = y;
  }
});

test('water takes its time to fall 60 cells (gentle gravity)', () => {
  const eng = makeEngine(640, 640);
  eng.setCell(40, 0, ID.water);
  let ticks = 0;
  while (ticks < 200 && rowOf(eng, 40, ID.water) < 60) { eng.step(); ticks++; }
  assert.ok(ticks >= 32 && ticks <= 55, `fell 60 cells in ${ticks} ticks`);
});

test('oil and lava are not faster than water', () => {
  for (const id of [ID.oil, ID.lava]) {
    const eng = makeEngine(640, 640);
    eng.setCell(40, 0, id);
    // A lone lava drop crusts over quickly, so watch it over a short drop only.
    for (let k = 0; k < 12; k++) eng.step();
    const y = rowOf(eng, 40, id);
    assert.ok(y >= 0 && y <= 14, `element ${id} at row ${y}`);
  }
});

test('a poured blob of water splashes without spraying a cloud of loose drops', () => {
  const eng = makeEngine(640, 640);
  const h = eng.getHeight();
  fillRect(eng, 0, h - 2, eng.getWidth() - 1, h - 1, ID.rock);
  fillRect(eng, 70, 20, 89, 39, ID.water);
  let worst = 0;
  for (let k = 0; k < 150; k++) {
    eng.step();
    worst = Math.max(worst, eng.getFlyingCount());
  }
  assert.ok(worst <= 14, `${worst} drops in the air at once`);
});

test('water poured in one corner spreads out into a shallow flat sheet', () => {
  const eng = makeEngine(640, 400);
  const w = eng.getWidth(), h = eng.getHeight();
  fillRect(eng, 0, h - 1, w - 1, h - 1, ID.rock);
  fillRect(eng, 0, h - 41, 29, h - 2, ID.water);
  run(eng, 900);
  let tallest = 0;
  for (let x = 0; x < w; x++) tallest = Math.max(tallest, count(eng, ID.water, x, 0, x, h - 2));
  assert.ok(tallest <= 9, `tallest column ${tallest}`);
});

test('pressurised water still jets out of a hole in a dam', () => {
  const eng = makeEngine(640, 400);
  const w = eng.getWidth(), h = eng.getHeight();
  fillRect(eng, 0, h - 2, w - 1, h - 1, ID.rock);
  fillRect(eng, 40, h - 50, 42, h - 3, ID.wall);
  fillRect(eng, 4, h - 50, 6, h - 3, ID.wall);
  fillRect(eng, 7, h - 46, 39, h - 3, ID.water);
  for (let x = 40; x <= 42; x++) eng.clearCell(x, h - 6); // the leak
  let farthest = 0;
  for (let k = 0; k < 90; k++) {
    eng.step();
    for (let x = w - 1; x > farthest; x--) {
      if (count(eng, ID.water, x, 0, x, h - 1) > 0) { farthest = x; break; }
    }
  }
  assert.ok(farthest >= 52, `jet only reached column ${farthest}`);
});

test('a falling drop of lava only turns to stone after it lands (no floating rock)', () => {
  const eng = makeEngine(640, 400);
  const h = eng.getHeight();
  fillRect(eng, 0, h - 2, eng.getWidth() - 1, h - 1, ID.rock);
  eng.setCell(40, 5, ID.lava);
  run(eng, 400);
  let found = -1;
  for (let y = 0; y < h - 2; y++) if (eng.getCellId(40, y) !== 0) found = y;
  assert.ok(found === -1 || found >= h - 4, `something is left hanging at row ${found}`);
});
