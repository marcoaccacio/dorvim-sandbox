'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { E, ID, window, makeEngine, fillRect, count, run } = require('./harness.js');

const NEW_VISIBLE = [
  'dynamite', 'grenade', 'rocket', 'ice_bomb', 'water_bomb', 'seed_bomb', 'implosion_bomb',
  'paint', 'ferrofluid', 'resin', 'kerosene', 'glow_water',
  'fertilizer', 'extinguisher', 'iron_filings', 'pop_rocks', 'mystery_powder',
  'zombie', 'rabbit', 'penguin', 'lily_pad', 'dandelion', 'cherry_sapling', 'pine_sapling',
  'ball_lightning', 'mini_sun', 'wisp',
  'geyser', 'volcano_vent', 'firework_battery'
];

/** Engine with a rock floor two cells deep. */
function stage(w = 640, h = 400) {
  const eng = makeEngine(w, h);
  fillRect(eng, 0, eng.getHeight() - 2, eng.getWidth() - 1, eng.getHeight() - 1, ID.rock);
  return eng;
}

const floorY = eng => eng.getHeight() - 3;

function topRow(eng, id) {
  for (let y = 0; y < eng.getHeight(); y++) {
    for (let x = 0; x < eng.getWidth(); x++) if (eng.getCellId(x, y) === id) return y;
  }
  return -1;
}

function sawDuring(eng, ticks, probe) {
  let seen = false;
  for (let k = 0; k < ticks; k++) {
    eng.step();
    if (probe()) seen = true;
  }
  return seen;
}

test('all new elements exist, are listed in the palette and named in both languages', () => {
  const I = window.DorvimI18n;
  for (const key of NEW_VISIBLE) {
    const el = E.byKey[key];
    assert.ok(el, `${key} missing`);
    assert.ok(E.getByCategory(el.cat).includes(el), `${key} not in palette`);
    for (const lang of ['pt', 'en']) {
      I.setLang(lang);
      assert.notEqual(I.elemName(key), key, `${key} has no ${lang} name`);
      assert.ok(I.elemHint(key).length > 0, `${key} has no ${lang} hint`);
    }
  }
  I.setLang('pt');
});

test('dynamite burns a fuse before exploding', () => {
  const eng = stage();
  const y = floorY(eng);
  eng.setCell(80, y, ID.dynamite);
  eng.setCell(81, y, ID.fire);
  run(eng, 15);
  assert.equal(count(eng, ID.dynamite), 1, 'exploded with no fuse');
  run(eng, 120);
  assert.equal(count(eng, ID.dynamite), 0, 'never exploded');
});

test('a grenade goes off on its own after a moment', () => {
  const eng = stage();
  eng.setCell(80, floorY(eng), ID.grenade);
  run(eng, 50);
  assert.equal(count(eng, ID.grenade), 1);
  run(eng, 110);
  assert.equal(count(eng, ID.grenade), 0);
});

test('a rocket climbs into the sky', () => {
  const eng = stage();
  const y = floorY(eng);
  eng.setCell(80, y, ID.rocket);
  run(eng, 25);
  const top = topRow(eng, ID.rocket);
  assert.ok(top >= 0 && top <= y - 20, `rocket at row ${top}`);
});

test('an ice bomb freezes the pond without breaking walls', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 60, y - 12, 60, y, ID.wall);
  fillRect(eng, 100, y - 12, 100, y, ID.wall);
  fillRect(eng, 61, y - 6, 99, y, ID.water);
  eng.setCell(80, y - 16, ID.ice_bomb);
  run(eng, 200);
  assert.ok(count(eng, ID.ice) > 60, `${count(eng, ID.ice)} ice`);
  assert.equal(count(eng, ID.wall), 26);
});

test('a water bomb bursts into water when it lands', () => {
  const eng = stage();
  eng.setCell(80, 10, ID.water_bomb);
  run(eng, 250);
  assert.equal(count(eng, ID.water_bomb), 0);
  assert.ok(count(eng, ID.water) >= 40, `${count(eng, ID.water)} water`);
});

test('a seed bomb turns bare dirt green', () => {
  const eng = stage();
  const h = eng.getHeight();
  fillRect(eng, 40, h - 8, 120, h - 3, ID.dirt);
  eng.setCell(80, 10, ID.seed_bomb);
  run(eng, 250);
  const plants = [ID.seed, ID.grass, ID.flower, ID.sapling, ID.leaf, ID.wheat]
    .reduce((sum, id) => sum + count(eng, id), 0);
  assert.equal(count(eng, ID.seed_bomb), 0);
  assert.ok(plants >= 10, `${plants} plants`);
});

test('an implosion bomb drags loose matter inwards before blowing up', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 58, y - 3, 63, y, ID.sand);
  fillRect(eng, 97, y - 3, 102, y, ID.sand);
  eng.setCell(80, y, ID.implosion_bomb);
  const near = () => count(eng, ID.sand, 68, y - 40, 92, y);
  const dragged = sawDuring(eng, 110, () => near() > 4 || eng.getFlyingCount() > 15);
  assert.ok(dragged, 'sand never moved inwards');
  run(eng, 60);
  assert.equal(count(eng, ID.implosion_bomb), 0);
});

test('paint flows and then dries in place', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 70, y - 12, 90, y - 8, ID.paint);
  run(eng, 900);
  assert.ok(count(eng, ID.dried_paint) > 20, `${count(eng, ID.dried_paint)} dried`);
});

test('a magnet lifts ferrofluid and iron filings', () => {
  for (const id of [ID.ferrofluid, ID.iron_filings]) {
    const eng = stage();
    const y = floorY(eng);
    fillRect(eng, 76, y - 1, 84, y, id);
    eng.setCell(80, y - 9, ID.magnet);
    run(eng, 200);
    assert.ok(topRow(eng, id) <= y - 4, `${E.list[id].key} stayed at row ${topRow(eng, id)}`);
  }
});

test('resin slowly hardens into amber', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 70, y - 3, 90, y, ID.resin);
  run(eng, 1200);
  assert.ok(count(eng, ID.amber) > 10, `${count(eng, ID.amber)} amber`);
});

test('fuel pools catch fire and burn down instead of fizzling out', () => {
  for (const fuel of [ID.kerosene, ID.oil, ID.cooking_oil]) {
    const eng = stage();
    const y = floorY(eng);
    fillRect(eng, 60, y - 2, 100, y, fuel);
    const before = count(eng, fuel);
    fillRect(eng, 78, y - 4, 82, y - 3, ID.fire); // a dab of the brush
    run(eng, 90);
    const key = E.list[fuel].key;
    assert.ok(count(eng, ID.fire) > 8, `${key}: flames died, ${count(eng, ID.fire)} left`);
    run(eng, 900);
    assert.ok(count(eng, fuel) < before * 0.4, `${key}: ${count(eng, fuel)} of ${before}`);
  }
});

test('extinguisher powder puts a burning fuel pool out', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 58, y - 8, 58, y, ID.wall);
  fillRect(eng, 102, y - 8, 102, y, ID.wall);
  fillRect(eng, 59, y - 4, 101, y, ID.kerosene);
  fillRect(eng, 78, y - 6, 82, y - 5, ID.fire);
  run(eng, 40);
  fillRect(eng, 59, y - 14, 101, y - 9, ID.extinguisher);
  run(eng, 200);
  assert.equal(count(eng, ID.fire), 0);
  assert.ok(count(eng, ID.kerosene) > 60, `${count(eng, ID.kerosene)} kerosene left`);
});

test('glow water is a glowing liquid that levels like water', () => {
  assert.ok(E.byKey.glow_water.glow);
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 78, y - 20, 82, y, ID.glow_water);
  run(eng, 300);
  assert.ok(topRow(eng, ID.glow_water) >= y - 4);
});

test('fertilizer makes seeds sprout far faster', () => {
  const grown = withFertilizer => {
    const eng = stage();
    const h = eng.getHeight();
    fillRect(eng, 20, h - 6, 140, h - 3, ID.dirt);
    for (let x = 24; x <= 136; x += 4) {
      eng.setCell(x, h - 7, ID.seed);
      if (withFertilizer) eng.setCell(x + 1, h - 7, ID.fertilizer);
    }
    run(eng, 60);
    return (141 - 24) / 4 - count(eng, ID.seed);
  };
  const plain = grown(false), fed = grown(true);
  assert.ok(fed >= plain + 8, `plain ${plain}, fertilised ${fed}`);
});

test('extinguisher powder smothers a fire', () => {
  const eng = stage();
  const h = eng.getHeight();
  fillRect(eng, 40, h - 5, 110, h - 3, ID.wood);
  fillRect(eng, 40, h - 6, 110, h - 6, ID.fire);
  fillRect(eng, 40, h - 12, 110, h - 9, ID.extinguisher);
  run(eng, 90);
  assert.equal(count(eng, ID.fire) + count(eng, ID.ember), 0);
});

test('pop rocks jump apart in water', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 60, y - 4, 100, y, ID.water);
  fillRect(eng, 75, y - 12, 85, y - 10, ID.pop_rocks);
  const before = count(eng, ID.pop_rocks);
  const flew = sawDuring(eng, 200, () => eng.getFlyingCount() > 0);
  assert.ok(flew, 'nothing popped');
  assert.ok(count(eng, ID.pop_rocks) < before * 0.5);
});

test('mystery powder turns into something else on landing', () => {
  const eng = stage();
  fillRect(eng, 70, 10, 89, 14, ID.mystery_powder);
  run(eng, 250);
  assert.ok(ID.mystery_powder > 0);
  assert.equal(count(eng, ID.mystery_powder), 0);
  const h = eng.getHeight();
  const solidAir = (h - 2) * eng.getWidth() - count(eng, 0, 0, 0, eng.getWidth() - 1, h - 3);
  assert.ok(solidAir > 20, `only ${solidAir} cells of new stuff`);
});

test('a zombie infects a person', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 72, y - 6, 72, y, ID.wall);
  fillRect(eng, 80, y - 6, 80, y, ID.wall);
  eng.setCell(74, y, ID.zombie);
  eng.setCell(77, y, ID.human);
  run(eng, 500);
  assert.equal(count(eng, ID.human), 0);
  assert.ok(count(eng, ID.zombie) >= 2);
});

test('a rabbit nibbles the grass', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 60, y, 100, y, ID.grass);
  fillRect(eng, 58, y - 6, 58, y, ID.wall);
  fillRect(eng, 102, y - 6, 102, y, ID.wall);
  const before = count(eng, ID.grass);
  eng.setCell(80, y - 1, ID.rabbit);
  run(eng, 900);
  assert.ok(count(eng, ID.grass) < before - 3, `${count(eng, ID.grass)} of ${before}`);
});

test('a penguin waddles around and keeps its feet', () => {
  const eng = stage();
  const y = floorY(eng);
  eng.setCell(80, y, ID.penguin);
  const moved = sawDuring(eng, 300, () => eng.getCellId(80, y) !== ID.penguin);
  assert.ok(moved);
  assert.equal(count(eng, ID.penguin), 1);
});

test('a lily pad floats on a pond', () => {
  const eng = stage();
  const y = floorY(eng);
  fillRect(eng, 60, y - 20, 60, y, ID.wall);
  fillRect(eng, 100, y - 20, 100, y, ID.wall);
  fillRect(eng, 61, y - 10, 99, y, ID.water);
  eng.setCell(80, y - 1, ID.lily_pad);
  run(eng, 300);
  const top = topRow(eng, ID.lily_pad);
  assert.ok(top >= 0 && top <= y - 9, `lily pad at row ${top}, pond surface near ${y - 10}`);
});

test('a dandelion releases seeds to the wind', () => {
  const eng = stage();
  const h = eng.getHeight();
  fillRect(eng, 60, h - 6, 100, h - 3, ID.dirt);
  eng.setCell(80, h - 7, ID.dandelion);
  assert.ok(sawDuring(eng, 900, () => count(eng, ID.pollen) > 0));
});

test('cherry and pine saplings grow into trees', () => {
  for (const [sapling, foliage] of [[ID.cherry_sapling, ID.blossom], [ID.pine_sapling, ID.pine_needles]]) {
    const eng = stage();
    const h = eng.getHeight();
    fillRect(eng, 60, h - 6, 100, h - 3, ID.dirt);
    eng.setCell(80, h - 7, sapling);
    run(eng, 900);
    assert.ok(count(eng, foliage) >= 12, `${count(eng, foliage)} ${E.list[foliage].key}`);
    assert.ok(count(eng, ID.wood) >= 5, `${count(eng, ID.wood)} wood`);
  }
});

test('ball lightning drifts, sets things alight and fizzles out', () => {
  const eng = stage();
  fillRect(eng, 60, 20, 100, 20, ID.wood);
  fillRect(eng, 60, 40, 100, 40, ID.wood);
  fillRect(eng, 60, 21, 60, 39, ID.wood);
  fillRect(eng, 100, 21, 100, 39, ID.wood);
  eng.setCell(80, 30, ID.ball_lightning);
  const before = count(eng, ID.wood);
  run(eng, 900);
  assert.equal(count(eng, ID.ball_lightning), 0);
  assert.ok(count(eng, ID.wood) < before);
});

test('a miniature sun melts the ice around it', () => {
  const eng = stage();
  fillRect(eng, 70, 30, 90, 50, ID.ice);
  eng.setCell(80, 40, ID.mini_sun);
  const before = count(eng, ID.ice);
  run(eng, 300);
  assert.ok(count(eng, ID.ice) < before - 30);
  assert.equal(count(eng, ID.mini_sun), 1);
});

test('a will-o-wisp stays in the air', () => {
  const eng = stage();
  eng.setCell(80, 40, ID.wisp);
  run(eng, 150);
  const top = topRow(eng, ID.wisp);
  assert.ok(top >= 0 && top < floorY(eng) - 10, `row ${top}`);
});

test('a geyser erupts water', () => {
  const eng = stage();
  eng.setCell(80, floorY(eng), ID.geyser);
  run(eng, 700);
  assert.ok(count(eng, ID.water) >= 20, `${count(eng, ID.water)}`);
});

test('a volcano vent spits lava', () => {
  const eng = stage();
  eng.setCell(80, floorY(eng), ID.volcano_vent);
  const spat = sawDuring(eng, 700, () => count(eng, ID.lava) + count(eng, ID.basalt) > 0);
  assert.ok(spat);
});

test('a firework battery launches rockets by itself', () => {
  const eng = stage();
  eng.setCell(80, floorY(eng), ID.firework_battery);
  assert.ok(sawDuring(eng, 400, () => count(eng, ID.firework) > 0));
});

const NEW_RECIPES = [
  ['dynamite', 'nitro', 'sawdust'],
  ['fertilizer', 'saltpeter', 'ash'],
  ['ferrofluid', 'iron_filings', 'oil'],
  ['glow_water', 'water', 'firefly'],
  ['pop_rocks', 'candy', 'soda'],
  ['ice_bomb', 'bomb', 'liquid_nitrogen'],
  ['water_bomb', 'balloon', 'water'],
  ['seed_bomb', 'gunpowder', 'seed'],
  ['paint', 'oil', 'rainbow_sand'],
  ['resin', 'sap', 'alcohol'],
  ['extinguisher', 'baking_soda', 'salt'],
  ['mini_sun', 'hydrogen', 'plasma'],
  ['ball_lightning', 'plasma', 'lightning'],
  ['iron_filings', 'rust', 'charcoal'],
  ['zombie', 'human', 'virus'],
  ['lily_pad', 'algae', 'flower'],
  ['wisp', 'firefly', 'fog']
];

test('the Almanac has a working recipe for each new combination', () => {
  for (const [result, a, b] of NEW_RECIPES) {
    assert.ok(E.RECIPE_BY_RESULT[result], `no Almanac entry for ${result}`);
    const eng = stage();
    const y = floorY(eng);
    const found = new Set();
    eng.setOnDiscover(key => found.add(key));
    // A small sealed box filled with alternating columns of the two ingredients.
    fillRect(eng, 70, y - 9, 90, y - 9, ID.wall);
    fillRect(eng, 70, y - 8, 70, y, ID.wall);
    fillRect(eng, 90, y - 8, 90, y, ID.wall);
    for (let k = 0; k < 120 && !found.has(result); k++) {
      if (k % 30 === 0) {
        for (let cy = y - 4; cy <= y; cy++) {
          for (let x = 71; x < 90; x++) eng.setCell(x, cy, ID[(x + cy) % 2 ? a : b]);
        }
      }
      eng.step();
    }
    assert.ok(found.has(result), `${a} + ${b} never made ${result}`);
  }
});
