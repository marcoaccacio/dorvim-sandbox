'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ID, makeEngine, fillRect, count, run } = require('./harness.js');

function floorWorld(w = 640, h = 400) {
  const eng = makeEngine(w, h);
  fillRect(eng, 0, eng.getHeight() - 30, eng.getWidth() - 1, eng.getHeight() - 1, ID.sand);
  return eng;
}

test('an explosion carves a crater and leaves distant ground alone', () => {
  const eng = floorWorld();
  const h = eng.getHeight();
  const near = () => count(eng, ID.sand, 72, h - 30, 88, h - 24);
  const far = () => count(eng, ID.sand, 130, h - 30, 150, h - 1);
  const farBefore = far();
  eng.explode(80, h - 28, 14);
  assert.ok(near() < 119 * 0.25, `${near()} of 119 cells survived at ground zero`);
  assert.equal(far(), farBefore);
});

test('walls that survive a blast are left sooty', () => {
  const eng = floorWorld();
  const h = eng.getHeight();
  fillRect(eng, 92, h - 50, 93, h - 31, ID.wall);
  const shade = () => {
    let sum = 0;
    for (let y = h - 50; y <= h - 31; y++) sum += eng.getCellShade(92, y);
    return sum / 20;
  };
  const before = shade();
  eng.explode(78, h - 40, 14);
  assert.equal(count(eng, ID.wall, 92, h - 50, 93, h - 31), 40, 'wall should survive');
  assert.ok(shade() < before - 12, `shade ${before} -> ${shade()}`);
});

test('a field of TNT goes off as a cascade, a few blasts per tick', () => {
  const eng = floorWorld();
  const h = eng.getHeight(), w = eng.getWidth();
  fillRect(eng, 0, h - 60, w - 1, h - 31, ID.tnt);
  eng.explode(10, h - 45, 10);
  let most = 0, total = 0;
  for (let k = 0; k < 600; k++) {
    eng.step();
    const n = eng.getPerfInfo().blasts;
    most = Math.max(most, n);
    total += n;
  }
  assert.ok(most <= 4, `${most} blasts in a single tick`);
  assert.ok(total >= 12, `only ${total} blasts, the chain died`);
  assert.ok(count(eng, ID.tnt) < w, `${count(eng, ID.tnt)} TNT left`);
});

test('a blast raises a fireball that burns out on its own', () => {
  const eng = floorWorld();
  eng.explode(80, eng.getHeight() - 28, 14);
  assert.ok(eng.getPerfInfo().fireballs >= 1, 'no fireball');
  for (let k = 0; k < 200; k++) { eng.step(); eng.render(); }
  assert.equal(eng.getPerfInfo().fireballs, 0);
  assert.equal(eng.getPerfInfo().puffs, 0);
});

test('a blast throws debris into the air', () => {
  const eng = floorWorld();
  eng.explode(80, eng.getHeight() - 24, 14);
  run(eng, 2);
  assert.ok(eng.getFlyingCount() >= 25, `${eng.getFlyingCount()} pieces`);
});

test('a flame resting on wood sets it alight', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 30, h - 10, 50, h - 1, ID.wood);
  fillRect(eng, 30, h - 11, 50, h - 11, ID.fire);
  const before = count(eng, ID.wood);
  run(eng, 200);
  assert.ok(count(eng, ID.wood) <= before - 6, `${before - count(eng, ID.wood)} cells caught`);
});

test('fire creeps along a wooden beam', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 20, h - 3, 99, h - 1, ID.wood);
  fillRect(eng, 14, h - 5, 19, h - 1, ID.fire);
  fillRect(eng, 20, h - 4, 30, h - 4, ID.fire);
  run(eng, 3000);
  assert.ok(count(eng, ID.wood) < 120, `${count(eng, ID.wood)} of 240 wood cells left`);
});

test('water puts a burning beam out', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 20, h - 3, 99, h - 1, ID.wood);
  fillRect(eng, 20, h - 4, 99, h - 4, ID.fire);
  run(eng, 120);
  fillRect(eng, 20, h - 30, 99, h - 8, ID.water);
  run(eng, 500);
  assert.equal(count(eng, ID.fire) + count(eng, ID.ember), 0);
  assert.ok(count(eng, ID.wood) > 0, 'everything burnt anyway');
});
