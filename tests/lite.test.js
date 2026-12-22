/* Cheap to run on weak computers: what is drawn, how much is simulated. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ID, window, makeEngine, fakeCanvas, fillRect, count, run } = require('./harness.js');

const Engine = window.DorvimEngine;

function recordingCanvas() {
  const canvas = fakeCanvas();
  const calls = [];
  canvas.getContext().drawImage = (...args) => calls.push(args);
  return { canvas, calls };
}

// Destination width of a drawImage call, whichever of its three forms was used.
const destWidth = args => (args.length === 9 ? args[7] : args.length === 5 ? args[3] : args[0].width);

test('glow is composited on the small simulation canvas, never stretched over the screen', () => {
  const sim = recordingCanvas();
  const fx = recordingCanvas();
  const eng = Engine.createEngine(sim.canvas, fx.canvas);
  eng.resize(1366, 590, false);
  const h = eng.getHeight();
  fillRect(eng, 40, h - 8, 90, h - 1, ID.wall);
  fillRect(eng, 41, h - 7, 89, h - 2, ID.lava);
  for (let k = 0; k < 10; k++) { eng.step(); eng.render(); }
  const stretched = fx.calls.filter(a => destWidth(a) > 1366 * 0.7);
  assert.equal(stretched.length, 0, 'full-screen image drawn on the effects canvas');
  assert.ok(sim.calls.length > 0, 'glow is no longer drawn at all');
});

test('the effects canvas has fewer pixels than the screen', () => {
  const fx = fakeCanvas();
  const eng = Engine.createEngine(fakeCanvas(), fx);
  eng.resize(1366, 590, false);
  assert.equal(fx.width, eng.getWidth() * 2);
  assert.equal(fx.height, eng.getHeight() * 2);
});

test('with nothing moving the effects canvas is taken off the screen', () => {
  const fx = fakeCanvas();
  const eng = Engine.createEngine(fakeCanvas(), fx);
  eng.resize(640, 400, false);
  eng.render();
  eng.render();
  assert.equal(fx.style.visibility, 'hidden');
  eng.explode(80, 50, 12);
  eng.step();
  eng.render();
  assert.equal(fx.style.visibility, '');
});

test('a slow computer runs one simulation step per frame instead of falling further behind', () => {
  assert.equal(Engine.stepsForFrame(40, 10, 1), 1);
  assert.equal(Engine.stepsForFrame(40, 2, 1), 2);
  assert.equal(Engine.stepsForFrame(60, 2, 2), 3);
  assert.equal(Engine.stepsForFrame(60, 10, 2), 2);
  assert.equal(Engine.stepsForFrame(5, 2, 1), 0);
});

test('lite mode simulates about half the cells on a large screen', () => {
  const eng = makeEngine(1920, 900);
  const full = eng.getWidth() * eng.getHeight();
  eng.setQuality('lite');
  eng.resize(1920, 900, false);
  const lite = eng.getWidth() * eng.getHeight();
  assert.ok(lite <= 40000, `${lite} cells`);
  assert.ok(lite < full * 0.6, `${lite} of ${full}`);
});

test('a weak computer is offered lite mode', () => {
  assert.equal(Engine.pickQuality({ stepMs: 2, cores: 8 }), 'full');
  assert.equal(Engine.pickQuality({ stepMs: 14, cores: 8 }), 'lite');
  assert.equal(Engine.pickQuality({ stepMs: 2, cores: 2 }), 'lite');
  assert.equal(Engine.pickQuality({ stepMs: 2, cores: 8, memoryGb: 2 }), 'lite');
});

test('heat still climbs through deep water', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 50, h - 22, 90, h - 1, ID.wall);
  fillRect(eng, 51, h - 21, 89, h - 3, ID.water);
  fillRect(eng, 51, h - 2, 89, h - 2, ID.heater);
  const water = count(eng, ID.water);
  run(eng, 900);
  assert.ok(count(eng, ID.water) < water * 0.9, `${count(eng, ID.water)} of ${water} water left`);
});

test('effects are placed in screen coordinates whatever the size of their layer', () => {
  const fx = fakeCanvas();
  let transform = null;
  fx.getContext().setTransform = (a, b, c, d) => { transform = [a, d]; };
  const eng = Engine.createEngine(fakeCanvas(), fx);
  eng.resize(1366, 590, false);
  eng.explode(80, 50, 12);
  eng.step();
  eng.render();
  assert.deepEqual(transform, [fx.width / 1366, fx.height / 590]);
});
