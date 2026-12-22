'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ID, makeEngine, fillRect, run } = require('./harness.js');

function averageChunksDrawn(eng, frames) {
  let drawn = 0;
  for (let k = 0; k < frames; k++) {
    eng.step();
    eng.render();
    drawn += eng.getPerfInfo().chunksDrawn;
  }
  return drawn / frames;
}

test('a calm pool redraws only a fraction of the screen per frame', () => {
  const eng = makeEngine(1280, 660);
  fillRect(eng, 0, eng.getHeight() >> 1, eng.getWidth() - 1, eng.getHeight() - 1, ID.water);
  run(eng, 600);
  eng.render();
  const total = eng.getPerfInfo().totalChunks;
  const avg = averageChunksDrawn(eng, 40);
  assert.ok(avg < total * 0.2, `drew ${avg} of ${total} chunks per frame`);
});

test('an untouched scene of solids costs no redraw', () => {
  const eng = makeEngine(1280, 660);
  fillRect(eng, 0, eng.getHeight() - 20, eng.getWidth() - 1, eng.getHeight() - 1, ID.rock);
  run(eng, 120);
  eng.render();
  assert.equal(averageChunksDrawn(eng, 20), 0);
});
