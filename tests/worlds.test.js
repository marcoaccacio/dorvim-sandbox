'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ID, window, makeEngine, count, run } = require('./harness.js');

const Worlds = window.DorvimDioramas;

// Desktop-sized and phone-sized stages.
const SIZES = [[1280, 610], [390, 560]];

function backyard(w, h) {
  const eng = makeEngine(w, h);
  Worlds.load(eng, 'backyard');
  return eng;
}

/** Left-most fuse cell: the loose end the player is invited to light. */
function fuseEnd(eng) {
  for (let x = 0; x < eng.getWidth(); x++) {
    for (let y = 0; y < eng.getHeight(); y++) {
      if (eng.getCellId(x, y) === ID.fuse) return { x, y };
    }
  }
  return null;
}

test('the backyard starter world is listed and calm until touched', () => {
  assert.ok(Worlds.LIST.some(d => d.id === 'backyard'));
  for (const [w, h] of SIZES) {
    const eng = backyard(w, h);
    const tnt = count(eng, ID.tnt);
    const wood = count(eng, ID.wood);
    assert.ok(tnt >= 6, `${w}px: ${tnt} TNT`);
    assert.ok(count(eng, ID.water) > 100, `${w}px: no pond`);
    assert.ok(count(eng, ID.sand) > 60, `${w}px: no sand`);
    run(eng, 900);
    assert.equal(count(eng, ID.tnt), tnt, `${w}px: TNT went off by itself`);
    assert.equal(count(eng, ID.fire) + count(eng, ID.ember), 0, `${w}px: fire by itself`);
    assert.ok(count(eng, ID.wood) >= wood * 0.95, `${w}px: cabin fell apart`);
  }
});

test('lighting the loose end of the fuse sets off the TNT', () => {
  for (const [w, h] of SIZES) {
    const eng = backyard(w, h);
    run(eng, 30);
    const end = fuseEnd(eng);
    assert.ok(end, `${w}px: no fuse`);
    const before = count(eng, ID.tnt);
    for (let dx = -2; dx <= 1; dx++) eng.setCell(end.x + dx, end.y - 1, ID.fire);
    run(eng, 900);
    assert.ok(count(eng, ID.tnt) < before * 0.3, `${w}px: ${count(eng, ID.tnt)} of ${before} TNT left`);
  }
});
