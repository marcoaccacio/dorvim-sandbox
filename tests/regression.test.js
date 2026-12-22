'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { E, ID, window, makeEngine, fillRect, count, run, lowestY } = require('./harness.js');

const BASE_KEYS = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'fixtures', 'element-ids-v2.json'), 'utf8')
);

test('element ids of v2.0 never change (old save slots keep working)', () => {
  assert.deepEqual(E.list.slice(0, BASE_KEYS.length).map(e => e.key), BASE_KEYS);
});

test('every element has a Portuguese and an English name', () => {
  const I = window.DorvimI18n;
  for (const lang of ['pt', 'en']) {
    I.setLang(lang);
    const missing = E.list.filter(e => e.id !== 0 && I.elemName(e.key) === e.key).map(e => e.key);
    // a handful of English names equal the key (e.g. "sand" vs "Sand" differ by case)
    assert.deepEqual(missing, [], `missing ${lang} names`);
  }
  I.setLang('pt');
});

test('every recipe references existing elements and a real reaction', () => {
  for (const r of E.RECIPES) {
    for (const key of [r.result, r.a, r.b]) assert.ok(E.byKey[key], `recipe ${r.id}: ${key}`);
  }
});

test('every reaction target exists', () => {
  for (const el of E.list) {
    for (const [other, rx] of Object.entries(el.reactions || {})) {
      assert.ok(E.byKey[other], `${el.key}: unknown reactant ${other}`);
      for (const t of [rx.to1, rx.to2]) {
        assert.ok(t == null || t === 'empty' || E.byKey[t], `${el.key}+${other}: unknown product ${t}`);
      }
    }
  }
});

test('sand falls to the floor', () => {
  const eng = makeEngine();
  eng.setCell(40, 5, ID.sand);
  run(eng, 300);
  assert.equal(lowestY(eng, ID.sand), eng.getHeight() - 1);
});

test('a water column levels out across a walled tank', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 10, h - 30, 10, h - 1, ID.wall);
  fillRect(eng, 71, h - 30, 71, h - 1, ID.wall);
  fillRect(eng, 11, h - 24, 25, h - 1, ID.water);
  run(eng, 600);
  const counts = [];
  for (let x = 13; x <= 68; x += 5) counts.push(count(eng, ID.water, x, 0, x, h - 1));
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 2, `uneven surface: ${counts}`);
});

test('communicating vessels: water rises in the second arm of a U-tube', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 20, h - 50, 20, h - 1, ID.wall);
  fillRect(eng, 30, h - 50, 30, h - 12, ID.wall);
  fillRect(eng, 40, h - 50, 40, h - 1, ID.wall);
  fillRect(eng, 21, h - 46, 29, h - 1, ID.water);
  run(eng, 900);
  assert.ok(count(eng, ID.water, 31, h - 50, 39, h - 14) > 60, 'right arm stayed empty');
});

test('TNT touched by fire explodes', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 40, h - 5, 46, h - 1, ID.tnt);
  fillRect(eng, 40, h - 6, 46, h - 6, ID.fire);
  run(eng, 200);
  assert.equal(count(eng, ID.tnt), 0);
});

test('save/load round-trip keeps every cell id', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 5, h - 4, 20, h - 1, ID.rock);
  fillRect(eng, 25, h - 4, 30, h - 1, ID.gold);
  const snap = eng.exportSnapshot();
  const other = makeEngine();
  assert.equal(other.importSnapshot(snap), true);
  assert.equal(count(other, ID.rock), count(eng, ID.rock));
  assert.equal(count(other, ID.gold), count(eng, ID.gold));
});

test('every world loads and simulates without errors', () => {
  const eng = makeEngine(960, 560);
  for (const world of window.DorvimDioramas.LIST) {
    eng.clear();
    window.DorvimDioramas.load(eng, world.id);
    assert.doesNotThrow(() => {
      for (let k = 0; k < 90; k++) { eng.step(); eng.render(); }
    }, world.id);
  }
});

test('every element survives being painted and simulated', () => {
  const eng = makeEngine(480, 320);
  const h = eng.getHeight();
  for (const el of E.list) {
    if (el.id === 0) continue;
    eng.clear();
    fillRect(eng, 20, h - 12, 26, h - 6, el.id);
    fillRect(eng, 10, h - 2, 60, h - 1, ID.rock);
    assert.doesNotThrow(() => {
      for (let k = 0; k < 20; k++) { eng.step(); }
      eng.render();
    }, el.key);
  }
});

test('water poured on very hot cooking oil still erupts (grease fire)', () => {
  const eng = makeEngine();
  const h = eng.getHeight();
  fillRect(eng, 60, h - 7, 100, h - 1, ID.wall);
  fillRect(eng, 61, h - 6, 99, h - 2, ID.cooking_oil);
  for (let k = 0; k < 120 && eng.getCellTemp(80, h - 6) <= 260; k++) {
    for (let x = 66; x <= 96; x += 6) eng.applyTool(x, h - 4, 'heat', ID.cooking_oil, 5, 'circle', x, h - 4, false, false);
  }
  assert.ok(eng.getCellTemp(80, h - 6) > 260, `oil only reached ${eng.getCellTemp(80, h - 6)} °C`);
  fillRect(eng, 76, h - 7, 84, h - 7, ID.water);
  let erupted = false;
  for (let k = 0; k < 30 && !erupted; k++) {
    eng.step();
    erupted = eng.getPerfInfo().fireballs > 0;
  }
  assert.ok(erupted, 'no eruption');
});
