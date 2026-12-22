/* What a player sees when something explodes: a fast front that reaches far. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ID, makeEngine, fillRect, count, run } = require('./harness.js');

const BLAST_X = 60;

// Where every cell of `id` sits, so that a test can tell which ones were moved.
function positions(eng, id, [x0, y0, x1, y1]) {
  const found = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) if (eng.getCellId(x, y) === id) found.push([x, y]);
  }
  return found;
}
const stillThere = (eng, id, cells) => cells.filter(([x, y]) => eng.getCellId(x, y) === id).length;

// A wide stage with a floor nothing can break.
function range() {
  const eng = makeEngine(1280, 660);
  const h = eng.getHeight();
  fillRect(eng, 0, h - 3, eng.getWidth() - 1, h - 1, ID.wall);
  return { eng, h, blast: () => eng.explode(BLAST_X, h - 12, 16) };
}

test('the front throws loose sand far beyond the crater within a quarter second', () => {
  const { eng, h, blast } = range();
  fillRect(eng, BLAST_X + 52, h - 10, BLAST_X + 58, h - 4, ID.sand);
  run(eng, 120);
  const pile = positions(eng, ID.sand, [BLAST_X + 40, h - 20, BLAST_X + 70, h - 4]);
  blast();
  run(eng, 14);
  const left = stillThere(eng, ID.sand, pile);
  assert.ok(left < pile.length * 0.7, `${left} of ${pile.length} still in place`);
});

test('windows shatter far from the blast', () => {
  const { eng, h, blast } = range();
  const pane = [BLAST_X + 70, h - 20, BLAST_X + 70, h - 4];
  fillRect(eng, ...pane, ID.glass);
  const before = count(eng, ID.glass, ...pane);
  blast();
  run(eng, 30);
  const left = count(eng, ID.glass, ...pane);
  assert.ok(left < before * 0.75, `${left} of ${before} still standing`);
});

test('a wooden wall away from the blast stays standing', () => {
  const { eng, h, blast } = range();
  const wall = [BLAST_X + 48, h - 20, BLAST_X + 49, h - 4];
  fillRect(eng, ...wall, ID.wood);
  const before = count(eng, ID.wood, ...wall);
  blast();
  run(eng, 30);
  const left = count(eng, ID.wood, ...wall);
  assert.ok(left >= before - 2, `${left} of ${before} still standing`);
});

test('a concrete barrier shields what is behind it', () => {
  const { eng, h, blast } = range();
  fillRect(eng, BLAST_X + 34, h - 40, BLAST_X + 36, h - 4, ID.concrete);
  fillRect(eng, BLAST_X + 46, h - 7, BLAST_X + 52, h - 4, ID.sand);
  run(eng, 120);
  const pile = positions(eng, ID.sand, [BLAST_X + 40, h - 16, BLAST_X + 60, h - 4]);
  blast();
  run(eng, 30);
  assert.equal(stillThere(eng, ID.sand, pile), pile.length);
});

test('water far from the blast is splashed into the air', () => {
  const { eng, h, blast } = range();
  fillRect(eng, 0, h - 10, eng.getWidth() - 1, h - 4, ID.wall);
  fillRect(eng, BLAST_X + 62, h - 10, BLAST_X + 92, h - 3, ID.water);
  blast();
  run(eng, 24);
  const airborne = count(eng, ID.water, 0, 0, eng.getWidth() - 1, h - 12) + eng.getFlyingCount();
  assert.ok(airborne > 8, `${airborne} cells airborne`);
});

test('the wave skims the surface and leaves buried ground where it is', () => {
  const eng = makeEngine(1280, 660);
  const h = eng.getHeight();
  fillRect(eng, 0, h - 30, eng.getWidth() - 1, h - 1, ID.sand);
  const deep = [BLAST_X + 24, h - 20, BLAST_X + 40, h - 4];
  const shades = () => {
    const list = [];
    for (let y = deep[1]; y <= deep[3]; y++) {
      for (let x = deep[0]; x <= deep[2]; x++) list.push(eng.getCellShade(x, y));
    }
    return list;
  };
  const before = shades();
  eng.explode(BLAST_X, h - 36, 12);
  run(eng, 12);
  assert.deepEqual(shades(), before, 'buried grains changed places');
});

test('no material vanishes when there is too much debris to throw', () => {
  const eng = makeEngine(1280, 660);
  eng.setQuality('lite');
  eng.resize(1280, 660, false);
  const w = eng.getWidth(), h = eng.getHeight();
  fillRect(eng, 0, h - 20, w - 1, h - 1, ID.sand);
  const before = count(eng, ID.sand);
  for (const fx of [0.2, 0.4, 0.6, 0.8]) eng.explode((w * fx) | 0, h - 28, 20, { pureShock: true });
  run(eng, 500);
  const after = count(eng, ID.sand) + eng.getFlyingCount();
  assert.ok(after >= before * 0.99, `${after} of ${before} left`);
});

test('a small gas pop stays local: windows a little way off survive', () => {
  const { eng, h } = range();
  const pane = [BLAST_X + 45, h - 20, BLAST_X + 45, h - 4];
  fillRect(eng, ...pane, ID.glass);
  const before = count(eng, ID.glass, ...pane);
  eng.explode(BLAST_X, h - 12, 10);
  run(eng, 30);
  assert.equal(count(eng, ID.glass, ...pane), before);
});
