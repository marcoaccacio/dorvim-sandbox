/* ==========================================================================
   Dorvim Sandbox — High-Performance Hydrodynamic & Sandboxels Physics Engine
   - Realistic liquid hydrodynamics: momentum (Vx/Vy), gravity acceleration,
     kinetic splashes, aeration foam, hydrostatic pressure, U-tube equalizing,
     pressurized dam jets, temperature-dependent viscosity, surface tension,
     buoyancy, thermal convection & hydraulic erosion
   - Ultra-light architecture: O(1) special dispatch table, flat reaction LUT,
     sparse sleeping ecology/weathering chunks, adaptive cell cap (60fps!)
   - Full nuclear fission, pH/alchemy chemistry, cooking, logic gates, smart
     ecosystems, occluded shockwaves, Grab/Fling & 4 View Modes (Normal/
     Thermal/Night/Flow & Pressure)
   ========================================================================== */

window.DorvimEngine = (function () {
  const E = window.DorvimElements;
  const ID = E.ID;
  const STATE = E.STATE;
  const PAT = E.PATTERN;
  const LIST = E.list;
  const Audio = window.DorvimAudio;

  const BASE_CELL_SIZE = 4;
  // Two levels of quality. 'lite' is for weak computers: about half the cells,
  // no glow, fewer flying bits and a smaller effects layer.
  const QUALITY = {
    full: { maxCells: 74000, fxPx: 2, glow: true, flying: 680, ejecta: 520, puffs: 90, particles: 280, shock: 320 },
    lite: { maxCells: 36000, fxPx: 1, glow: false, flying: 320, ejecta: 220, puffs: 36, particles: 110, shock: 180 }
  };
  const SLOW_STEP_MS = 6;    // a step during play
  const SLOW_BENCH_MS = 13;  // a step of the cold startup test (about 5 ms on a desktop)

  // How many simulation steps this frame should run. A machine that cannot keep
  // up runs one: catching up would only make the next frame slower.
  function stepsForFrame(pendingMs, stepMs, speed) {
    const slow = stepMs > SLOW_STEP_MS;
    const most = speed >= 2 ? (slow ? 2 : 3) : (slow ? 1 : 2);
    return Math.min(most, Math.floor((pendingMs + 1) / (1000 / 60)));
  }

  // What to start with, from a short timing and what the browser says it has.
  function pickQuality(info) {
    if (info.cores && info.cores <= 2) return 'lite';
    if (info.memoryGb && info.memoryGb <= 2) return 'lite';
    return info.stepMs > SLOW_BENCH_MS ? 'lite' : 'full';
  }
  const CHUNK_SIZE = 16;
  const WIND_STEP = 8;
  const AMBIENT_TEMP = 22;

  const VIEW_NORMAL = 0;
  const VIEW_THERMAL = 1;
  const VIEW_NIGHT = 2;
  const VIEW_FLOW = 3;

  // =========================================================================
  // Precomputed Flat Typed Lookup Tables (Zero object lookups in hot loops!)
  // =========================================================================
  const N_ELEMS = LIST.length;
  const elState = new Uint8Array(N_ELEMS);
  const elDensity = new Float32Array(N_ELEMS);
  const elDisp = new Uint8Array(N_ELEMS);
  const elVisc = new Float32Array(N_ELEMS);
  const elSurfTen = new Float32Array(N_ELEMS);
  const elTempVisc = new Uint8Array(N_ELEMS);
  const elBuoyant = new Uint8Array(N_ELEMS);
  const elConduct = new Float32Array(N_ELEMS);
  const elHeatCond = new Float32Array(N_ELEMS);
  const elWind = new Float32Array(N_ELEMS);
  const elFlammable = new Float32Array(N_ELEMS);
  const elBurnTemp = new Float32Array(N_ELEMS);
  const elAcidResist = new Uint8Array(N_ELEMS);
  const elBlastResist = new Float32Array(N_ELEMS);
  const elRadBlock = new Float32Array(N_ELEMS);
  const elOrganic = new Uint8Array(N_ELEMS);
  const elEdible = new Uint8Array(N_ELEMS);
  const elAlwaysWake = new Uint8Array(N_ELEMS);
  const elSlowEco = new Uint8Array(N_ELEMS);
  const elWeatherable = new Uint8Array(N_ELEMS);
  const elHasReact = new Uint8Array(N_ELEMS);
  const elReactTable = new Array(N_ELEMS);
  const elHasTempHigh = new Uint8Array(N_ELEMS);
  const elHasTempLow = new Uint8Array(N_ELEMS);
  const elTempHigh = new Float32Array(N_ELEMS);
  const elTempLow = new Float32Array(N_ELEMS);
  const elStateHighId = new Uint16Array(N_ELEMS);
  const elStateLowId = new Uint16Array(N_ELEMS);
  const elBurnIntoId = new Uint16Array(N_ELEMS);
  const elShatterId = new Uint16Array(N_ELEMS);
  const elPattern = new Uint8Array(N_ELEMS);
  const elR = new Uint8Array(N_ELEMS);
  const elG = new Uint8Array(N_ELEMS);
  const elB = new Uint8Array(N_ELEMS);
  const elAlpha = new Float32Array(N_ELEMS);
  const elHasGlow = new Uint8Array(N_ELEMS);
  const elGlowR = new Uint8Array(N_ELEMS);
  const elGlowG = new Uint8Array(N_ELEMS);
  const elGlowB = new Uint8Array(N_ELEMS);
  const elGlowStr = new Float32Array(N_ELEMS);
  const elHasPal = new Uint8Array(N_ELEMS);
  const elPalettes = new Array(N_ELEMS);
  const elPalLens = new Uint8Array(N_ELEMS);
  const elIsWaterLike = new Uint8Array(N_ELEMS);

  // Elements that genuinely need 60Hz ticks when present
  const ALWAYS_WAKE_KEYS = new Set([
    'fire', 'blue_fire', 'purple_fire', 'cold_fire', 'ember', 'sparkler',
    'smoke', 'steam', 'mist', 'fog', 'bubble', 'balloon', 'oxygen', 'propane',
    'poison_gas', 'chlorine', 'co2', 'hydrogen', 'helium', 'neon_gas',
    'rainbow', 'aurora', 'tornado', 'spore', 'star_dust',
    'cloud', 'rain_cloud', 'storm_cloud', 'snow_cloud', 'acid_cloud', 'ash_cloud', 'hail_cloud',
    'sunlight', 'spark', 'plasma', 'laser', 'laser_beam', 'neutron', 'radiation',
    'tesla', 'solar_panel', 'microwave', 'fireball', 'shock_pulse',
    'firework', 'firework_spark', 'meteor', 'uranium', 'fuel_rod', 'plutonium', 'corium',
    'cluster_sub', 'phosphorus', 'sodium', 'potassium', 'magnesium', 'landmine',
    'sapling', 'human', 'human_head', 'cat', 'mouse', 'chicken', 'bird', 'butterfly',
    'duck', 'frog', 'turtle', 'crab', 'fish', 'shark', 'jellyfish', 'bee', 'ant',
    'termite', 'spider', 'snail', 'slug', 'firefly', 'worm', 'virus', 'bacteria', 'nanobots',
    'battery', 'lamp', 'led', 'diode', 'inverter', 'pressure_plate', 'e_wall', 'wifi',
    'water_wheel', 'wind_turbine', 'sprinkler', 'crusher', 'control_rod', 'steam_turbine',
    'condenser', 'pump', 'heater', 'cooler', 'fan', 'spout', 'drain', 'sensor',
    'conveyor_r', 'conveyor_l', 'magnet', 'cloner', 'pipe', 'spring', 'launcher',
    'portal_blue', 'portal_orange',
    'void', 'black_hole', 'white_hole', 'repulsor', 'bouncy_ball', 'ice_nine',
    'antimatter', 'strange_matter', 'stasis', 'superconductor', 'midas', 'life_seed',
    'gray_goo', 'fairy_dust', 'torch', 'dry_ice', 'liquid_nitrogen', 'liquid_oxygen',
    'liquid_helium', 'mentos', 'quicklime', 'cooking_oil', 'primordial_soup', 'tungsten',
    'carnivorous_plant',
    'dynamite', 'grenade', 'rocket', 'ice_bomb', 'water_bomb', 'seed_bomb', 'implosion_bomb', 'paint',
    'ferrofluid', 'resin', 'extinguisher', 'pop_rocks', 'mystery_powder', 'zombie', 'rabbit', 'penguin',
    'lily_pad', 'dandelion', 'cherry_sapling', 'pine_sapling', 'blossom', 'ball_lightning', 'mini_sun',
    'wisp', 'geyser', 'volcano_vent', 'firework_battery'
  ]);

  // Peaceful living/slow elements ticked sparsely (8x lighter CPU on big worlds!)
  const SLOW_ECO_KEYS = new Set([
    'grass', 'flower', 'sunflower', 'wheat', 'leaf', 'moss', 'vine', 'bamboo',
    'cactus', 'mushroom', 'mold', 'algae', 'kelp', 'coral', 'crystal',
    'honeycomb', 'gasoline', 'soda', 'yeast', 'quicksand', 'soap', 'foam', 'wine'
  ]);

  const WEATHERABLE_KEYS = new Set(['copper', 'iron', 'wet_concrete', 'glue', 'wood']);

  const WATER_LIKE_KEYS = new Set(['water', 'salt_water', 'heavy_water', 'coolant', 'primordial_soup']);

  for (let i = 0; i < N_ELEMS; i++) {
    const el = LIST[i];
    elState[i] = el.state;
    elDensity[i] = el.density;
    elDisp[i] = el.dispersion || 0;
    elVisc[i] = el.viscosity || 0;
    elSurfTen[i] = el.surfaceTension || 0;
    elTempVisc[i] = el.tempVisc ? 1 : 0;
    elBuoyant[i] = el.buoyant ? 1 : 0;
    elConduct[i] = el.conduct || 0;
    elHeatCond[i] = el.heatConduct || 0.1;
    elWind[i] = el.windFactor || 0;
    elFlammable[i] = el.flammable || 0;
    elBurnTemp[i] = el.burnTemp || 280;
    elAcidResist[i] = el.acidResist ? 1 : 0;
    elBlastResist[i] = el.blastResist || 0;
    elRadBlock[i] = el.radBlock || 0;
    elOrganic[i] = el.organic ? 1 : 0;
    elEdible[i] = el.edible ? 1 : 0;
    elAlwaysWake[i] = ALWAYS_WAKE_KEYS.has(el.key) ? 1 : 0;
    elSlowEco[i] = SLOW_ECO_KEYS.has(el.key) ? 1 : 0;
    elWeatherable[i] = WEATHERABLE_KEYS.has(el.key) ? 1 : 0;
    elIsWaterLike[i] = WATER_LIKE_KEYS.has(el.key) ? 1 : 0;
    if (el.compiledReactions) {
      elHasReact[i] = 1;
      elReactTable[i] = el.compiledReactions;
    } else {
      elReactTable[i] = null;
    }
    if (el.tempHigh != null) { elHasTempHigh[i] = 1; elTempHigh[i] = el.tempHigh; }
    if (el.tempLow != null) { elHasTempLow[i] = 1; elTempLow[i] = el.tempLow; }
    elStateHighId[i] = el.stateHighId || 0;
    elStateLowId[i] = el.stateLowId || 0;
    elBurnIntoId[i] = el.burnIntoId || 0;
    elShatterId[i] = el.shatterIntoId || 0;
    elPattern[i] = el.patternCode || 0;
    const baseC = el.palette ? el.palette[0] : el.color;
    elR[i] = baseC[0];
    elG[i] = baseC[1];
    elB[i] = baseC[2];
    elAlpha[i] = el.alpha != null ? el.alpha : 1;
    elHasPal[i] = el.palette ? 1 : 0;
    elPalettes[i] = el.palette || null;
    elPalLens[i] = el.palette ? el.palette.length : 0;
    if (el.glow) {
      elHasGlow[i] = 1;
      elGlowR[i] = el.glow.r;
      elGlowG[i] = el.glow.g;
      elGlowB[i] = el.glow.b;
      elGlowStr[i] = el.glow.strength;
    }
  }

  // Renderer tables: flat palettes, draw family and static stone grain.
  const DRAW_PLAIN = 0, DRAW_WATER = 1, DRAW_LIQUID = 2, DRAW_FIRE = 3, DRAW_GAS = 4, DRAW_SPECIAL = 5, DRAW_SPARKLE = 6;
  const SPECIAL_KEYS = ['copper', 'iron', 'e_wall', 'tungsten', 'fuel_rod', 'steam_turbine', 'water_wheel',
    'wind_turbine', 'lamp', 'led', 'solar_panel', 'firefly', 'aurora', 'cloner', 'pipe'];
  const SPARKLE_KEYS = ['glitter', 'gold', 'silver', 'mercury', 'diamond'];
  const FIRE_KEYS = ['fire', 'blue_fire', 'purple_fire', 'cold_fire'];
  const SMOOTH_KEYS = ['rock', 'basalt', 'granite', 'limestone', 'marble', 'sandstone', 'coal', 'concrete',
    'permafrost', 'obsidian', 'wall', 'dirt', 'clay', 'brick', 'cement'];
  const elDrawKind = new Uint8Array(N_ELEMS);
  const elSmoothTex = new Uint8Array(N_ELEMS);
  const palR = new Uint8Array(N_ELEMS * 8);
  const palG = new Uint8Array(N_ELEMS * 8);
  const palB = new Uint8Array(N_ELEMS * 8);
  const cssCache = new Array(N_ELEMS * 8);

  for (let i = 0; i < N_ELEMS; i++) {
    const el = LIST[i];
    if (elIsWaterLike[i]) elDrawKind[i] = DRAW_WATER;
    else if (FIRE_KEYS.includes(el.key)) elDrawKind[i] = DRAW_FIRE;
    else if (SPECIAL_KEYS.includes(el.key)) elDrawKind[i] = DRAW_SPECIAL;
    else if (SPARKLE_KEYS.includes(el.key) || el.key === 'molten_gallium') elDrawKind[i] = DRAW_SPARKLE;
    else if (el.state === STATE.LIQUID) elDrawKind[i] = DRAW_LIQUID;
    else if (el.state === STATE.GAS) elDrawKind[i] = DRAW_GAS;
    elSmoothTex[i] = SMOOTH_KEYS.includes(el.key) && el.state === STATE.SOLID ? 1 : 0;
    // Stone keeps its palette but with half the contrast, so it reads as rock.
    const soften = elSmoothTex[i] && el.palette ? 0.72 : 0;
    const mean = [0, 1, 2].map(k => el.palette
      ? el.palette.reduce((sum, c) => sum + c[k], 0) / el.palette.length
      : el.color[k]);
    for (let p = 0; p < 8; p++) {
      const c = el.palette ? el.palette[p % el.palette.length] : el.color;
      palR[i * 8 + p] = c[0] + (mean[0] - c[0]) * soften;
      palG[i * 8 + p] = c[1] + (mean[1] - c[1]) * soften;
      palB[i * 8 + p] = c[2] + (mean[2] - c[2]) * soften;
    }
  }

  function cssColor(k) {
    return cssCache[k] || (cssCache[k] = `rgb(${palR[k]},${palG[k]},${palB[k]})`);
  }

  // Smooth two-octave value noise (64x64, wraps) so rock reads as stone, not static.
  const grain = new Int8Array(64 * 64);
  const patch = new Uint8Array(64 * 64); // palette patches for stone
  (function buildGrain() {
    let seed = 1234567;
    const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const lattice = (n) => Array.from({ length: n * n }, () => next() * 2 - 1);
    const coarse = lattice(8), fine = lattice(16);
    const sample = (grid, n, x, y) => {
      const step = 64 / n;
      const gx = Math.floor(x / step), gy = Math.floor(y / step);
      const fx = x / step - gx, fy = y / step - gy;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (i, j) => grid[((j % n) * n) + (i % n)];
      const top = at(gx, gy) + (at(gx + 1, gy) - at(gx, gy)) * sx;
      const bot = at(gx, gy + 1) + (at(gx + 1, gy + 1) - at(gx, gy + 1)) * sx;
      return top + (bot - top) * sy;
    };
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const big = sample(coarse, 8, x, y), small = sample(fine, 16, x, y);
        const strata = ((y + Math.round(big * 5)) % 13 === 0) ? -7 : 0;
        grain[y * 64 + x] = Math.round(big * 8 + small * 7 + (next() - 0.5) * 8 + strata);
        patch[y * 64 + x] = next() < 0.72 ? 0 : Math.min(3, Math.max(0, Math.floor((small + 1) * 2)));
      }
    }
  })();

  // Heat sources and cryogens hold their own temperature.
  const elKeepsTemp = new Uint8Array(N_ELEMS);
  for (const key of ['lava', 'heater', 'cooler', 'fire', 'blue_fire', 'purple_fire', 'cold_fire',
    'liquid_nitrogen', 'liquid_oxygen', 'liquid_helium', 'torch', 'dry_ice', 'corium']) {
    elKeepsTemp[ID[key]] = 1;
  }

  // Explosives that react to fire, sparks and blasts through their own handler.
  const FUSE_KEYS = ['dynamite', 'grenade', 'rocket', 'ice_bomb', 'water_bomb', 'seed_bomb', 'implosion_bomb', 'fertilizer'];
  const elFuse = new Uint8Array(N_ELEMS);
  for (const key of FUSE_KEYS) elFuse[ID[key]] = 1;

  // Fuels that stay liquid while they burn: a flame on the surface eats them
  // slowly (gridLife counts down) instead of turning a whole cell to smoke.
  const POOL_FUELS = ['oil', 'kerosene', 'cooking_oil', 'tar', 'napalm'];
  const elPoolFuel = new Uint8Array(N_ELEMS);
  for (const key of POOL_FUELS) elPoolFuel[ID[key]] = 1;

  // Fast Xorshift32 PRNG
  let rngState = (Date.now() ^ 0x5f3759df) >>> 0 || 0x12345678;
  function rand() {
    rngState ^= rngState << 13;
    rngState ^= rngState >>> 17;
    rngState ^= rngState << 5;
    return (rngState >>> 0) * 2.3283064365386963e-10;
  }
  function randInt(n) {
    return (rand() * n) | 0;
  }

  const isLittleEndian = (function () {
    const b = new ArrayBuffer(4);
    new Uint32Array(b)[0] = 0x0a0b0c0d;
    return new Uint8Array(b)[0] === 0x0d;
  })();

  function packRGBA(r, g, b, a) {
    r = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
    g = g < 0 ? 0 : (g > 255 ? 255 : g | 0);
    b = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
    a = a == null ? 255 : (a < 0 ? 0 : (a > 255 ? 255 : a | 0));
    return isLittleEndian
      ? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0
      : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
  }

  const FLOW_CHARGE = packRGBA(255, 224, 96, 255);
  const FLOW_FAST = packRGBA(244, 252, 255, 255);
  const FLOW_SOLID = packRGBA(44, 50, 62, 255);
  const FLOW_OTHER = packRGBA(92, 108, 128, 255);

  // Precomputed 512-entry Thermal View LUT (-270°C to +1800°C)
  const THERMAL_MIN = -270;
  const THERMAL_MAX = 1800;
  const THERMAL_LUT_LEN = 512;
  const thermalLUT = new Uint32Array(THERMAL_LUT_LEN);
  const thermalBgLUT = new Uint32Array(THERMAL_LUT_LEN);
  (function buildThermalLUT() {
    for (let i = 0; i < THERMAL_LUT_LEN; i++) {
      const t = THERMAL_MIN + (i / (THERMAL_LUT_LEN - 1)) * (THERMAL_MAX - THERMAL_MIN);
      let r, g, b;
      if (t < -40) {
        const u = Math.max(0, Math.min(1, (t + 260) / 220));
        r = 18 + u * 32; g = 38 + u * 102; b = 148 + u * 90;
      } else if (t < 22) {
        const u = (t + 40) / 62;
        r = 50 - u * 18; g = 140 - u * 92; b = 238 - u * 158;
      } else if (t < 120) {
        const u = (t - 22) / 98;
        r = 32 + u * 158; g = 48 + u * 44; b = 80 - u * 42;
      } else if (t < 480) {
        const u = (t - 120) / 360;
        r = 190 + u * 60; g = 92 + u * 82; b = 38 - u * 12;
      } else {
        const u = Math.min(1, (t - 480) / 900);
        r = 250 + u * 5; g = 174 + u * 81; b = 26 + u * 224;
      }
      thermalLUT[i] = packRGBA(r, g, b, 255);
      thermalBgLUT[i] = packRGBA(r * 0.44, g * 0.44, b * 0.44, 255);
    }
  })();

  // Precomputed 256-entry Pressure/Flow View LUT (deep indigo -> teal -> emerald -> gold -> coral)
  const flowPressLUT = new Uint32Array(256);
  (function buildFlowLUT() {
    for (let i = 0; i < 256; i++) {
      const u = Math.min(1, i / 90);
      let r, g, b;
      if (u < 0.35) {
        const k = u / 0.35;
        r = 28 + k * 14; g = 104 + k * 96; b = 198 + k * 42;
      } else if (u < 0.7) {
        const k = (u - 0.35) / 0.35;
        r = 42 + k * 146; g = 200 + k * 34; b = 240 - k * 140;
      } else {
        const k = (u - 0.7) / 0.3;
        r = 188 + k * 67; g = 234 - k * 108; b = 100 - k * 42;
      }
      flowPressLUT[i] = packRGBA(r, g, b, 255);
    }
  })();

  // Flat direction tables (faster than array-of-arrays)
  const DX4 = new Int8Array([-1, 1, 0, 0]);
  const DY4 = new Int8Array([0, 0, -1, 1]);
  const DX4_D = new Int8Array([0, 0, -1, 1]);
  const DY4_D = new Int8Array([1, -1, 0, 0]);
  const DX_PIPE = new Int8Array([0, 1, -1, 0]);
  const DY_PIPE = new Int8Array([1, 0, 0, -1]);
  const DX_CRYS = new Int8Array([0, -1, 1, -1, 1]);
  const DY_CRYS = new Int8Array([-1, -1, -1, 0, 0]);
  const DX8 = new Int8Array([1, 1, 0, -1, -1, -1, 0, 1]);
  const DY8 = new Int8Array([0, 1, 1, 1, 0, -1, -1, -1]);
  const SHOCK_SECTORS = 48;

  function createEngine(simCanvas, fxCanvas) {
    const simCtx = simCanvas.getContext('2d', { alpha: false, desynchronized: true });
    const fxCtx = fxCanvas.getContext('2d');

    // Tiny mipmap canvases for lightweight bloom (toggleable!)
    const glowTiny = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const glowTinyCtx = glowTiny ? glowTiny.getContext('2d') : null;
    const glowMid = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const glowMidCtx = glowMid ? glowMid.getContext('2d') : null;
    let glowImg = null;
    let glow32 = null;
    let glowW = 1;
    let glowChunks = 0;
    let glowDirty = false;
    let glowBaked = false;
    let fxShown = true;
    let viewW = 640, viewH = 400; // the stage, in screen pixels
    let wanted = QUALITY.full;   // chosen by the player or the machine
    let active = QUALITY.full;   // what the current grid was built with
    let renderFrame = 0;
    let lastChunksDrawn = 0;
    const fireballs = [];
    const puffs = [];
    // Blasts beyond this many per tick wait their turn, so chains ripple out.
    const MAX_BLASTS_PER_TICK = 4;
    let blastsThisTick = 0;
    let lastFlashTick = -99;
    const fireSprite = makeSprite([[0, 'rgba(255,250,216,1)'], [0.28, 'rgba(255,212,84,0.98)'],
      [0.56, 'rgba(255,118,28,0.9)'], [0.8, 'rgba(196,48,18,0.55)'], [1, 'rgba(120,26,16,0)']]);
    const nukeSprite = makeSprite([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(236,255,214,0.92)'],
      [0.6, 'rgba(255,190,90,0.6)'], [1, 'rgba(150,70,40,0)']]);
    const smokeSprite = makeSprite([[0, 'rgba(116,102,100,0.95)'], [0.55, 'rgba(92,82,86,0.7)'], [1, 'rgba(70,64,72,0)']]);

    function makeSprite(stops) {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [at, color] of stops) grad.addColorStop(at, color);
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return c;
    }

    let cellSize = BASE_CELL_SIZE;
    let w = 160;
    let h = 100;
    let size = w * h;

    // Active chunks (16x16 tiles) + sparse weathering & slow-ecology masks
    let cw = 10;
    let ch = 7;
    let cTotal = 70;
    let chunkNow = new Uint8Array(cTotal);
    let chunkNext = new Uint8Array(cTotal);
    let chunkWeather = new Uint8Array(cTotal);
    let chunkEco = new Uint8Array(cTotal);
    let chunkVisDirty = new Uint8Array(cTotal);
    let chunkAnim = new Uint8Array(cTotal); // 0 still, 1 slow shimmer (every 4th frame), 2 animates every frame
    let chunkGlow = new Uint8Array(cTotal);
    let fullRenderDirty = true;
    let lastAwakeChunks = 0;
    let siphonBudget = 16;

    // Typed cell arrays (compact & L2-cache friendly)
    let gridId = new Uint16Array(size);
    let gridTemp = new Float32Array(size);
    let gridVar = new Int8Array(size);
    let gridPal = new Uint8Array(size);
    let gridLife = new Uint16Array(size);
    let gridCharge = new Uint8Array(size);
    let gridMeta = new Uint16Array(size);
    let gridVx = new Int8Array(size);     // Hydrodynamic horizontal momentum (-8..+8)
    let gridVy = new Int8Array(size);     // Hydrodynamic vertical velocity (-6..+8)
    let gridPress = new Uint16Array(size);// Piezometric hydraulic head (4*(512 - y_surface))
    let gridUpdated = new Uint8Array(size);
    let stepStamp = 1;
    // Preallocated zero-GC BFS buffers for exact communicating-vessel U-tube / siphon physics
    const SIPHON_MAX = 960;
    const siphonQx = new Int16Array(SIPHON_MAX);
    const siphonQy = new Int16Array(SIPHON_MAX);
    let siphonVis = new Uint16Array(size);
    let siphonStamp = 1;

    // Coarse wind field + double-buffer for realistic wind advection
    let windW = 20;
    let windH = 13;
    let windVx = new Float32Array(windW * windH);
    let windVy = new Float32Array(windW * windH);
    let windVxTmp = new Float32Array(windW * windH);
    let windVyTmp = new Float32Array(windW * windH);
    let hasWind = false;

    // Precomputed atmospheric backgrounds
    let bgDay32 = new Uint32Array(size);
    let bgNight32 = new Uint32Array(size);
    let bgFlow32 = new Uint32Array(size);
    let bgNormR = new Uint8Array(h);
    let bgNormG = new Uint8Array(h);
    let bgNormB = new Uint8Array(h);
    let bgNightR = new Uint8Array(h);
    let bgNightG = new Uint8Array(h);
    let bgNightB = new Uint8Array(h);

    // Image buffers
    let imgData = null;
    let pixels32 = null;

    // Simulation state
    let tickCount = 0;
    let paused = false;
    let viewMode = VIEW_NORMAL;
    let zeroG = false;
    let mirrorGuide = false;
    let bloomEnabled = true;
    let linePreview = null;
    let rainbowHueTick = 0;

    // Discovery callback & fast dedupe array
    let onDiscoverCallback = null;
    const discoveredSeen = new Uint8Array(N_ELEMS);

    function notifyDiscover(elemId) {
      if (!onDiscoverCallback || elemId <= 0 || elemId >= N_ELEMS) return;
      if (discoveredSeen[elemId]) return;
      discoveredSeen[elemId] = 1;
      const el = LIST[elemId];
      if (el && E.RECIPE_BY_RESULT[el.key]) {
        onDiscoverCallback(el.key);
      }
    }

    // Starry Night stars & shooting star
    let stars = [];
    let shootingStar = null;

    // Juice FX, Propagating Shockwaves, Ballistic Flying Cells
    let shakeMag = 0;
    let shakeScale = 1;
    let flashAlpha = 0;
    let flashColor = '255,248,224';
    const fxParticles = [];
    const fxRings = [];
    const fxWindLines = [];
    const shockwaves = [];
    const flyingCells = [];
    const pendingBlasts = [];

    // Grab ("Agarrar") tool live state
    let grabActive = false;
    let grabX = 0;
    let grabY = 0;
    let grabVx = 0;
    let grabVy = 0;
    let grabRadius = 5;
    let grabPulse = 0;
    let grabLastMoveMs = 0;
    const grabHeld = [];
    const MAX_GRAB_CELLS = 540;

    // Portal & Wireless Radio (Wi-Fi) registries (dirty-tracked!)
    let bluePortals = [];
    let orangePortals = [];
    let wifiNodes = [];
    let portalsDirty = false;
    let wifiDirty = false;
    let wifiPulseChannel = -1; // Temperature channel (bucketed by 25°C) pulsed this tick

    // -----------------------------------------------------------------------
    // Chunk Waking Helpers
    // -----------------------------------------------------------------------
    function wake(x, y) {
      const cx = x >> 4;
      const cy = y >> 4;
      const ci = cy * cw + cx;
      chunkNext[ci] = 1;
      chunkVisDirty[ci] = 1;
      const lx = x & 15;
      const ly = y & 15;
      if (lx === 0 && cx > 0) { chunkNext[ci - 1] = 1; chunkVisDirty[ci - 1] = 1; }
      else if (lx === 15 && cx < cw - 1) { chunkNext[ci + 1] = 1; chunkVisDirty[ci + 1] = 1; }
      if (ly === 0 && cy > 0) { chunkNext[ci - cw] = 1; chunkVisDirty[ci - cw] = 1; }
      else if (ly === 15 && cy < ch - 1) { chunkNext[ci + cw] = 1; chunkVisDirty[ci + cw] = 1; }
    }

    function wakeAll() {
      chunkNow.fill(1);
      chunkNext.fill(1);
      chunkVisDirty.fill(1);
      fullRenderDirty = true;
    }

    function buildSkyGradients() {
      bgDay32 = new Uint32Array(size);
      bgNight32 = new Uint32Array(size);
      bgFlow32 = new Uint32Array(size);
      bgNormR = new Uint8Array(h);
      bgNormG = new Uint8Array(h);
      bgNormB = new Uint8Array(h);
      bgNightR = new Uint8Array(h);
      bgNightG = new Uint8Array(h);
      bgNightB = new Uint8Array(h);
      const flow = packRGBA(11, 14, 20, 255);

      for (let y = 0; y < h; y++) {
        const u = y / Math.max(1, h - 1);
        // Dusk studio sky: deep indigo at the top, warm plum near the floor.
        const nr = 17 + u * u * 26, ng = 19 + u * 11, nb = 36 + u * 9;
        bgNormR[y] = nr; bgNormG[y] = ng; bgNormB[y] = nb;
        // Starry night
        const dr = 5 + u * 8, dg = 8 + u * 10, db = 20 + u * 18;
        bgNightR[y] = dr; bgNightG[y] = dg; bgNightB[y] = db;

        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const ex = (x / Math.max(1, w - 1)) * 2 - 1;
          const shade = 1.08 - ex * ex * 0.26;
          const dither = ((x * 7 + y * 13) & 3) * 0.3 - 0.45;
          bgDay32[i] = packRGBA(nr * shade + dither, ng * shade + dither, nb * shade + dither, 255);
          bgNight32[i] = packRGBA(dr * shade + dither, dg * shade + dither, db * shade + dither, 255);
          bgFlow32[i] = flow;
        }
      }
    }

    // -----------------------------------------------------------------------
    // Sizing & Initialization (Adaptive cellSize caps load for 60fps!)
    // -----------------------------------------------------------------------
    function resize(stageW, stageH, preserve) {
      const sw = Math.max(320, stageW || 800);
      const sh = Math.max(240, stageH || 500);
      // A new resolution only takes effect on a fresh grid, never under a live world.
      if (!preserve) active = wanted;
      viewW = sw;
      viewH = sh;
      cellSize = Math.max(BASE_CELL_SIZE, Math.ceil(Math.sqrt((sw * sh) / active.maxCells)));
      const newW = Math.max(80, Math.floor(sw / cellSize));
      const newH = Math.max(60, Math.floor(sh / cellSize));

      if (newW === w && newH === h && imgData) {
        fxCanvas.width = w * active.fxPx;
        fxCanvas.height = h * active.fxPx;
        return;
      }

      const oldW = w, oldH = h;
      const oldId = gridId, oldTemp = gridTemp, oldVar = gridVar;
      const oldPal = gridPal, oldLife = gridLife, oldCharge = gridCharge, oldMeta = gridMeta;

      w = newW;
      h = newH;
      size = w * h;

      cw = Math.ceil(w / CHUNK_SIZE);
      ch = Math.ceil(h / CHUNK_SIZE);
      cTotal = cw * ch;
      chunkNow = new Uint8Array(cTotal);
      chunkNext = new Uint8Array(cTotal);
      chunkWeather = new Uint8Array(cTotal);
      chunkEco = new Uint8Array(cTotal);
      chunkVisDirty = new Uint8Array(cTotal);
      chunkAnim = new Uint8Array(cTotal);
      chunkGlow = new Uint8Array(cTotal);
      glowChunks = 0;
      fullRenderDirty = true;

      gridId = new Uint16Array(size);
      gridTemp = new Float32Array(size);
      gridVar = new Int8Array(size);
      gridPal = new Uint8Array(size);
      gridLife = new Uint16Array(size);
      gridCharge = new Uint8Array(size);
      gridMeta = new Uint16Array(size);
      gridVx = new Int8Array(size);
      gridVy = new Int8Array(size);
      gridPress = new Uint16Array(size);
      gridUpdated = new Uint8Array(size);
      siphonVis = new Uint16Array(size);
      siphonStamp = 1;
      stepStamp = 1;
      gridTemp.fill(AMBIENT_TEMP);

      if (preserve && imgData) {
        const copyW = Math.min(oldW, w);
        const copyH = Math.min(oldH, h);
        const yOffOld = Math.max(0, oldH - copyH);
        const yOffNew = Math.max(0, h - copyH);
        for (let y = 0; y < copyH; y++) {
          for (let x = 0; x < copyW; x++) {
            const oi = (y + yOffOld) * oldW + x;
            const ni = (y + yOffNew) * w + x;
            const id = oldId[oi];
            gridId[ni] = id;
            gridTemp[ni] = oldTemp[oi];
            gridVar[ni] = oldVar[oi];
            gridPal[ni] = oldPal[oi];
            gridLife[ni] = oldLife[oi];
            gridCharge[ni] = oldCharge[oi];
            gridMeta[ni] = oldMeta[oi];
            const ci = ((y + yOffNew) >> 4) * cw + (x >> 4);
            if (elWeatherable[id]) chunkWeather[ci] = 1;
            if (elSlowEco[id]) chunkEco[ci] = 1;
          }
        }
        portalsDirty = true;
        wifiDirty = true;
      }

      windW = Math.ceil(w / WIND_STEP) + 1;
      windH = Math.ceil(h / WIND_STEP) + 1;
      windVx = new Float32Array(windW * windH);
      windVy = new Float32Array(windW * windH);
      windVxTmp = new Float32Array(windW * windH);
      windVyTmp = new Float32Array(windW * windH);
      hasWind = false;

      buildSkyGradients();

      simCanvas.width = w;
      simCanvas.height = h;
      imgData = simCtx.createImageData(w, h);
      pixels32 = new Uint32Array(imgData.data.buffer);

      fxCanvas.width = w * active.fxPx;
      fxCanvas.height = h * active.fxPx;
      glowBaked = false;

      if (glowTiny && glowMid) {
        const tw = Math.ceil(w / 4);
        const th = Math.ceil(h / 4);
        glowW = tw;
        glowTiny.width = tw;
        glowTiny.height = th;
        glowMid.width = Math.ceil(tw / 2);
        glowMid.height = Math.ceil(th / 2);
        glowImg = glowTinyCtx.createImageData(tw, th);
        glow32 = new Uint32Array(glowImg.data.buffer);
      }

      stars = [];
      const starCount = Math.min(80, Math.floor((w * h) / 600));
      for (let s = 0; s < starCount; s++) {
        stars.push({
          gx: randInt(w),
          gy: randInt(Math.floor(h * 0.68)),
          phase: rand() * Math.PI * 2,
          speed: 0.025 + rand() * 0.05,
          warm: rand() < 0.38,
          big: rand() < 0.18
        });
      }

      wakeAll();
    }

    function clear() {
      gridId.fill(0);
      gridTemp.fill(AMBIENT_TEMP);
      gridVar.fill(0);
      gridPal.fill(0);
      gridLife.fill(0);
      gridCharge.fill(0);
      gridMeta.fill(0);
      gridVx.fill(0);
      gridVy.fill(0);
      gridPress.fill(0);
      windVx.fill(0);
      windVy.fill(0);
      hasWind = false;
      fxParticles.length = 0;
      fxRings.length = 0;
      fxWindLines.length = 0;
      shockwaves.length = 0;
      flyingCells.length = 0;
      pendingBlasts.length = 0;
      fireballs.length = 0;
      puffs.length = 0;
      grabHeld.length = 0;
      grabActive = false;
      shakeMag = 0;
      flashAlpha = 0;
      portalsDirty = false;
      wifiDirty = false;
      bluePortals.length = 0;
      orangePortals.length = 0;
      wifiNodes.length = 0;
      chunkNow.fill(0);
      chunkNext.fill(0);
      chunkWeather.fill(0);
      chunkEco.fill(0);
      chunkVisDirty.fill(1);
      chunkAnim.fill(0);
      fullRenderDirty = true;
    }

    // -----------------------------------------------------------------------
    // Cell Helpers
    // -----------------------------------------------------------------------
    function inBounds(x, y) {
      return x >= 0 && x < w && y >= 0 && y < h;
    }

    function setCell(x, y, elemId, customMeta) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const i = y * w + x;
      const prevId = gridId[i];
      if (prevId === ID.portal_blue || prevId === ID.portal_orange) portalsDirty = true;
      else if (prevId === ID.wifi) wifiDirty = true;

      const el = LIST[elemId] || LIST[0];
      gridId[i] = elemId;
      gridTemp[i] = el.temp;
      gridVar[i] = el.varAmt ? (((rand() * 2 - 1) * el.varAmt) | 0) : 0;
      gridPal[i] = elemId === ID.rainbow_sand
        ? (rainbowHueTick % elPalLens[elemId])
        : (elPalLens[elemId] ? randInt(elPalLens[elemId]) : 0);
      gridCharge[i] = 0;
      gridVx[i] = 0;
      gridVy[i] = 0;
      gridPress[i] = elState[elemId] === STATE.LIQUID ? ((512 - y) << 2) : 0;
      gridUpdated[i] = stepStamp;
      wake(x, y);

      const ci = (y >> 4) * cw + (x >> 4);
      if (elWeatherable[elemId]) chunkWeather[ci] = 1;
      if (elSlowEco[elemId]) chunkEco[ci] = 1;

      if (elemId === ID.fire || elemId === ID.blue_fire || elemId === ID.purple_fire || elemId === ID.cold_fire) {
        gridLife[i] = 16 + randInt(28); gridMeta[i] = 0;
      } else if (elemId === ID.smoke) {
        gridLife[i] = 68 + randInt(86); gridMeta[i] = 0;
      } else if (elemId === ID.spark) {
        gridLife[i] = 10 + randInt(12); gridMeta[i] = 0;
      } else if (elemId === ID.plasma) {
        gridLife[i] = 18 + randInt(24); gridMeta[i] = 0;
      } else if (elemId === ID.sunlight) {
        gridLife[i] = 18 + randInt(22); gridMeta[i] = 0;
      } else if (elemId === ID.rainbow || elemId === ID.aurora) {
        gridLife[i] = 110 + randInt(120); gridMeta[i] = 0;
      } else if (elemId === ID.tornado) {
        gridLife[i] = 260 + randInt(180);
        gridMeta[i] = rand() < 0.5 ? 1 : 2;
      } else if (elemId === ID.bubble) {
        gridLife[i] = 140 + randInt(160); gridMeta[i] = 0;
      } else if (elemId === ID.foam) {
        gridLife[i] = 420 + randInt(260); gridMeta[i] = 0;
      } else if (elemId === ID.sapling) {
        gridLife[i] = 15 + randInt(13);
        gridMeta[i] = customMeta != null ? customMeta : 0;
      } else if (elemId === ID.sunflower) {
        gridLife[i] = customMeta != null ? customMeta : (7 + randInt(5));
        gridMeta[i] = 0;
      } else if (elemId === ID.wheat) {
        gridLife[i] = customMeta != null ? customMeta : (5 + randInt(4));
        gridMeta[i] = 0;
      } else if (elemId === ID.bamboo) {
        gridLife[i] = customMeta != null ? customMeta : (14 + randInt(14));
        gridMeta[i] = 0;
      } else if (elemId === ID.kelp) {
        gridLife[i] = customMeta != null ? customMeta : (12 + randInt(14));
        gridMeta[i] = 0;
      } else if (elemId === ID.coral) {
        gridLife[i] = customMeta != null ? customMeta : (8 + randInt(10));
        gridMeta[i] = 0;
      } else if (elemId === ID.cactus) {
        gridLife[i] = customMeta != null ? customMeta : (7 + randInt(7));
        gridMeta[i] = 0;
      } else if (elemId === ID.portal_blue || elemId === ID.portal_orange) {
        portalsDirty = true; gridLife[i] = 0; gridMeta[i] = 0;
      } else if (elemId === ID.wifi) {
        wifiDirty = true; gridLife[i] = 0; gridMeta[i] = 0;
      } else if (elemId === ID.firework) {
        gridLife[i] = 28 + randInt(34);
        gridMeta[i] = customMeta != null ? customMeta : 1;
      } else if (elemId === ID.firework_spark) {
        gridLife[i] = 24 + randInt(26); gridMeta[i] = customMeta || 0;
      } else if (elemId === ID.meteor || elemId === ID.fireball) {
        gridLife[i] = elemId === ID.meteor ? 200 : 120;
        gridMeta[i] = customMeta != null ? customMeta : (rand() < 0.5 ? 1 : 2);
      } else if (elemId === ID.neutron) {
        gridLife[i] = 56 + randInt(44);
        gridMeta[i] = customMeta != null ? customMeta : randInt(8);
      } else if (elemId === ID.radiation) {
        gridLife[i] = 36 + randInt(36);
        gridMeta[i] = customMeta != null ? customMeta : randInt(8);
      } else if (elemId === ID.laser_beam) {
        gridLife[i] = 3; gridMeta[i] = customMeta || 0;
      } else if (elemId === ID.human) {
        gridLife[i] = 0;
        gridMeta[i] = customMeta != null ? customMeta : (rand() < 0.5 ? 1 : 2);
        if (y > 0 && gridId[(y - 1) * w + x] === 0) {
          const hi = (y - 1) * w + x;
          gridId[hi] = ID.human_head;
          gridTemp[hi] = 36;
          gridPal[hi] = randInt(elPalLens[ID.human_head]);
          gridVar[hi] = 0;
          gridLife[hi] = 0;
          gridMeta[hi] = gridMeta[i];
          gridUpdated[hi] = stepStamp;
          wake(x, y - 1);
        }
      } else if (elState[elemId] === STATE.CREATURE) {
        gridLife[i] = randInt(40);
        gridMeta[i] = rand() < 0.5 ? 1 : 2;
      } else if (elemId === ID.crystal) {
        gridLife[i] = customMeta != null ? customMeta : 10; gridMeta[i] = 0;
      } else if (elemId === ID.poison_gas || elemId === ID.mist || elemId === ID.fog || elemId === ID.chlorine) {
        gridLife[i] = 190 + randInt(170); gridMeta[i] = 0;
      } else if (elemId === ID.co2 || elemId === ID.helium || elemId === ID.hydrogen || elemId === ID.oxygen || elemId === ID.propane) {
        gridLife[i] = 300 + randInt(220); gridMeta[i] = 0;
      } else if (elemId === ID.spore) {
        gridLife[i] = 100 + randInt(100); gridMeta[i] = 0;
      } else if (elemId === ID.ember) {
        gridLife[i] = 95 + randInt(115); gridMeta[i] = 0;
      } else if (elemId === ID.star_dust) {
        gridLife[i] = randInt(120); gridMeta[i] = 0;
      } else if (elemId === ID.bouncy_ball) {
        gridVx[i] = rand() < 0.5 ? -2 : 2;
        gridVy[i] = -2;
        gridLife[i] = 0; gridMeta[i] = 0;
      } else if (elemId === ID.grenade) {
        gridLife[i] = 90 + randInt(24); gridMeta[i] = 0;
      } else if (elemId === ID.rocket) {
        gridLife[i] = 70 + randInt(24); gridMeta[i] = 6;
      } else if (elemId === ID.ice_bomb) {
        gridLife[i] = 240; gridMeta[i] = 0;
      } else if (elemId === ID.implosion_bomb) {
        gridLife[i] = 80; gridMeta[i] = 0;
      } else if (elemId === ID.ball_lightning) {
        gridLife[i] = 260 + randInt(240); gridMeta[i] = 0;
      } else if (elemId === ID.wisp) {
        gridLife[i] = 1400 + randInt(800); gridMeta[i] = 0;
      } else if (elemId === ID.cherry_sapling || elemId === ID.pine_sapling) {
        gridLife[i] = (elemId === ID.pine_sapling ? 12 : 9) + randInt(3);
        gridMeta[i] = customMeta != null ? customMeta : 0;
      } else if (elemId === ID.paint) {
        // The hue drifts over time, so each stroke comes out a new colour.
        gridPal[i] = (tickCount / 75) % 6 | 0;
        gridLife[i] = 0; gridMeta[i] = 0;
      } else if (elemId === ID.copper || elemId === ID.iron || elemId === ID.wet_concrete || elemId === ID.glue) {
        gridLife[i] = 0;
        gridMeta[i] = customMeta != null ? customMeta : 0;
      } else {
        gridLife[i] = 0;
        gridMeta[i] = customMeta != null ? customMeta : 0;
      }
    }

    function clearCell(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const i = y * w + x;
      const prev = gridId[i];
      if (prev === 0) return;
      if (prev === ID.portal_blue || prev === ID.portal_orange) portalsDirty = true;
      else if (prev === ID.wifi) wifiDirty = true;
      gridId[i] = 0;
      gridTemp[i] = AMBIENT_TEMP;
      gridVar[i] = 0;
      gridPal[i] = 0;
      gridLife[i] = 0;
      gridCharge[i] = 0;
      gridMeta[i] = 0;
      gridVx[i] = 0;
      gridVy[i] = 0;
      gridPress[i] = 0;
      wake(x, y);
    }

    function swapCells(i1, i2, x1, y1, x2, y2) {
      let t;
      const id1 = gridId[i1], id2 = gridId[i2];
      gridId[i1] = id2; gridId[i2] = id1;
      t = gridTemp[i1]; gridTemp[i1] = gridTemp[i2]; gridTemp[i2] = t;
      t = gridVar[i1]; gridVar[i1] = gridVar[i2]; gridVar[i2] = t;
      t = gridPal[i1]; gridPal[i1] = gridPal[i2]; gridPal[i2] = t;
      t = gridLife[i1]; gridLife[i1] = gridLife[i2]; gridLife[i2] = t;
      t = gridCharge[i1]; gridCharge[i1] = gridCharge[i2]; gridCharge[i2] = t;
      t = gridMeta[i1]; gridMeta[i1] = gridMeta[i2]; gridMeta[i2] = t;
      t = gridVx[i1]; gridVx[i1] = gridVx[i2]; gridVx[i2] = t;
      t = gridVy[i1]; gridVy[i1] = gridVy[i2]; gridVy[i2] = t;
      t = gridPress[i1]; gridPress[i1] = gridPress[i2]; gridPress[i2] = t;
      gridUpdated[i1] = stepStamp;
      gridUpdated[i2] = stepStamp;
      if (elSlowEco[id1]) chunkEco[(y2 >> 4) * cw + (x2 >> 4)] = 1;
      if (elSlowEco[id2]) chunkEco[(y1 >> 4) * cw + (x1 >> 4)] = 1;
      wake(x1, y1);
      wake(x2, y2);
    }

    function moveCell(i1, i2, x1, y1, x2, y2) {
      const movedId = gridId[i1];
      gridId[i2] = movedId;
      gridTemp[i2] = gridTemp[i1];
      gridVar[i2] = gridVar[i1];
      gridPal[i2] = gridPal[i1];
      gridLife[i2] = gridLife[i1];
      gridCharge[i2] = gridCharge[i1];
      gridMeta[i2] = gridMeta[i1];
      gridVx[i2] = gridVx[i1];
      gridVy[i2] = gridVy[i1];
      gridPress[i2] = gridPress[i1];
      gridUpdated[i2] = stepStamp;

      gridId[i1] = 0;
      gridTemp[i1] = AMBIENT_TEMP;
      gridVar[i1] = 0;
      gridPal[i1] = 0;
      gridLife[i1] = 0;
      gridCharge[i1] = 0;
      gridMeta[i1] = 0;
      gridVx[i1] = 0;
      gridVy[i1] = 0;
      gridPress[i1] = 0;
      const ci2 = (y2 >> 4) * cw + (x2 >> 4);
      if (elWeatherable[movedId]) chunkWeather[ci2] = 1;
      if (elSlowEco[movedId]) chunkEco[ci2] = 1;
      wake(x1, y1);
      wake(x2, y2);
    }

    function transformCell(i, newId, keepTemp) {
      const x = i % w;
      const y = (i / w) | 0;
      if (newId === 0) {
        clearCell(x, y);
        return;
      }
      const prevTemp = gridTemp[i];
      setCell(x, y, newId);
      if (keepTemp) gridTemp[i] = prevTemp;
      notifyDiscover(newId);
    }

    function hasNeighbor(x, y, targetId) {
      if (x > 0 && gridId[y * w + x - 1] === targetId) return true;
      if (x < w - 1 && gridId[y * w + x + 1] === targetId) return true;
      if (y > 0 && gridId[(y - 1) * w + x] === targetId) return true;
      if (y < h - 1 && gridId[(y + 1) * w + x] === targetId) return true;
      return false;
    }

    // -----------------------------------------------------------------------
    // Advecting Wind Field (Really moves powders, waves & sails!)
    // -----------------------------------------------------------------------
    function addWind(gx, gy, vx, vy, radius, silent) {
      const r = Math.max(1, Math.ceil(radius / WIND_STEP));
      const cx = (gx / WIND_STEP) | 0;
      const cy = (gy / WIND_STEP) | 0;
      hasWind = true;
      for (let dy = -r; dy <= r; dy++) {
        const wy = cy + dy;
        if (wy < 0 || wy >= windH) continue;
        for (let dx = -r; dx <= r; dx++) {
          const wx = cx + dx;
          if (wx < 0 || wx >= windW) continue;
          const dist = Math.hypot(dx, dy);
          if (dist > r + 0.6) continue;
          const falloff = 1 - dist / (r + 1.1);
          const wi = wy * windW + wx;
          windVx[wi] = Math.max(-10, Math.min(10, windVx[wi] + vx * falloff));
          windVy[wi] = Math.max(-10, Math.min(10, windVy[wi] + vy * falloff));
          const px = Math.min(w - 1, Math.max(0, wx * WIND_STEP + 4));
          const py = Math.min(h - 1, Math.max(0, wy * WIND_STEP + 4));
          wake(px, py);
          if (px + 8 < w) wake(px + 8, py);
          if (py + 8 < h) wake(px, py + 8);
        }
      }
      if (!silent && rand() < 0.62 && fxWindLines.length < 90) {
        fxWindLines.push({
          x: gx * cellSize + (rand() - 0.5) * radius * cellSize * 1.1,
          y: gy * cellSize + (rand() - 0.5) * radius * cellSize * 1.1,
          vx: vx * 2.8,
          vy: vy * 2.8,
          life: 16 + rand() * 14,
          maxLife: 30
        });
      }
    }

    function getWindX(gx, gy) {
      if (!hasWind) return 0;
      const wx = gx / WIND_STEP | 0;
      const wy = gy / WIND_STEP | 0;
      return windVx[(wy < windH ? wy : windH - 1) * windW + (wx < windW ? wx : windW - 1)];
    }

    function getWindY(gx, gy) {
      if (!hasWind) return 0;
      const wx = gx / WIND_STEP | 0;
      const wy = gy / WIND_STEP | 0;
      return windVy[(wy < windH ? wy : windH - 1) * windW + (wx < windW ? wx : windW - 1)];
    }

    function stepWind() {
      if (!hasWind) return;
      let any = false;
      const doDiffuse = (tickCount & 1) === 0;
      const n = windW * windH;

      if (doDiffuse) {
        for (let wy = 0; wy < windH; wy++) {
          const row = wy * windW;
          for (let wx = 0; wx < windW; wx++) {
            const i = row + wx;
            let vx = windVx[i];
            let vy = windVy[i];
            const sx = wx - (vx > 0.6 ? 1 : (vx < -0.6 ? -1 : 0));
            const sy = wy - (vy > 0.6 ? 1 : (vy < -0.6 ? -1 : 0));
            if (sx >= 0 && sx < windW && sy >= 0 && sy < windH && (sx !== wx || sy !== wy)) {
              const si = sy * windW + sx;
              vx = vx * 0.78 + windVx[si] * 0.22;
              vy = vy * 0.78 + windVy[si] * 0.22;
            }
            vx *= 0.968;
            vy *= 0.968;
            if (vx > -0.02 && vx < 0.02) vx = 0; else any = true;
            if (vy > -0.02 && vy < 0.02) vy = 0; else any = true;
            windVxTmp[i] = vx;
            windVyTmp[i] = vy;

            if (vx > 0.35 || vx < -0.35 || vy > 0.35 || vy < -0.35) {
              const gx = Math.min(w - 1, wx * WIND_STEP + 4);
              const gy = Math.min(h - 1, wy * WIND_STEP + 4);
              chunkNext[(gy >> 4) * cw + (gx >> 4)] = 1;
            }
          }
        }
        const tvx = windVx; windVx = windVxTmp; windVxTmp = tvx;
        const tvy = windVy; windVy = windVyTmp; windVyTmp = tvy;
      } else {
        for (let i = 0; i < n; i++) {
          let vx = windVx[i] * 0.976;
          let vy = windVy[i] * 0.976;
          if (vx > -0.02 && vx < 0.02) vx = 0; else any = true;
          if (vy > -0.02 && vy < 0.02) vy = 0; else any = true;
          windVx[i] = vx;
          windVy[i] = vy;
        }
      }
      hasWind = any;
    }

    // -----------------------------------------------------------------------
    // Ballistic Flying Cells (Splashes, Pressurized Jets, Debris & Flings!)
    // -----------------------------------------------------------------------
    function spawnFlyingCell(x, y, vx, vy, id, temp, pal, varAmt, life, meta) {
      if (id === 0 || flyingCells.length >= wanted.flying) return false;
      flyingCells.push({
        x, y, vx, vy, id,
        temp: temp != null ? temp : LIST[id].temp,
        pal: pal || 0,
        varAmt: varAmt || 0,
        life: life || 0,
        meta: meta || 0,
        age: 0
      });
      return true;
    }

    // Ask before lifting a cell off the grid: if the air is full it would be lost.
    function airRoom() {
      return flyingCells.length < wanted.flying;
    }

    function depositCellNear(gx, gy, fc) {
      const cx = Math.max(0, Math.min(w - 1, gx));
      const cy = Math.max(0, Math.min(h - 1, gy));
      const tryPlace = (px, py) => {
        if (px < 0 || px >= w || py < 0 || py >= h) return false;
        const pi = py * w + px;
        if (gridId[pi] === 0) {
          setCell(px, py, fc.id, fc.meta);
          gridTemp[pi] = fc.temp;
          gridPal[pi] = fc.pal;
          gridVar[pi] = fc.varAmt;
          if (fc.life) gridLife[pi] = fc.life;
          // Preserve kinetic momentum upon landing for continuous liquid splashes!
          if (elState[fc.id] === STATE.LIQUID) {
            gridVx[pi] = Math.max(-7, Math.min(7, Math.round(fc.vx * 1.4)));
            gridVy[pi] = Math.max(0, Math.min(4, Math.round(fc.vy)));
            if (elIsWaterLike[fc.id]) gridLife[pi] = Math.min(20, Math.max(gridLife[pi], 10));
          }
          return true;
        }
        return false;
      };

      if (tryPlace(cx, cy)) return true;
      // Search outward ONLY through non-solid reachable cells (never phase through walls!)
      const checkOrder = [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
      for (let k = 0; k < checkOrder.length; k++) {
        if (tryPlace(cx + checkOrder[k][0], cy + checkOrder[k][1])) return true;
      }
      // Second ring only if an intermediate cell wasn't a solid wall
      for (let k = 0; k < 4; k++) {
        const mx = cx + DX4[k], my = cy + DY4[k];
        if (mx < 0 || mx >= w || my < 0 || my >= h) continue;
        if (elState[gridId[my * w + mx]] === STATE.SOLID) continue;
        if (tryPlace(cx + DX4[k] * 2, cy + DY4[k] * 2)) return true;
      }
      // Buried: come up in the same column rather than vanish, never through a solid.
      for (let py = cy - 1; py >= 0; py--) {
        if (tryPlace(cx, py)) return true;
        if (elState[gridId[py * w + cx]] === STATE.SOLID) break;
      }
      return false;
    }

    function stepFlyingCells() {
      if (flyingCells.length === 0) return;
      for (let i = flyingCells.length - 1; i >= 0; i--) {
        const fc = flyingCells[i];
        fc.age++;

        if (!zeroG) fc.vy += 0.13;
        if (hasWind) {
          const wf = Math.max(0.18, elWind[fc.id]);
          fc.vx += getWindX(fc.x | 0, fc.y | 0) * wf * 0.04;
          fc.vy += getWindY(fc.x | 0, fc.y | 0) * wf * 0.04;
        }
        fc.vx *= 0.993;
        fc.vy *= 0.993;

        const dist = Math.hypot(fc.vx, fc.vy);
        const steps = Math.max(1, Math.min(10, Math.ceil(dist)));
        const sx = fc.vx / steps;
        const sy = fc.vy / steps;
        let hit = false;

        for (let s = 0; s < steps; s++) {
          const nx = fc.x + sx;
          const ny = fc.y + sy;
          const ix = Math.round(nx);
          const iy = Math.round(ny);

          if (ix < 0 || ix >= w || iy < 0 || iy >= h) {
            if (fc.id === ID.bouncy_ball && fc.age < 150) {
              if (ix < 0 || ix >= w) fc.vx = -fc.vx * 0.84;
              if (iy >= h) { fc.vy = -Math.abs(fc.vy) * 0.84; if (Math.abs(fc.vy) < 0.7) { depositCellNear(Math.round(fc.x), h - 1, fc); hit = true; } }
              if (iy < 0) fc.vy = Math.abs(fc.vy) * 0.8;
              Audio.playBounce();
              break;
            }
            if (iy >= h - 1 || ix <= 0 || ix >= w - 1) {
              depositCellNear(Math.round(fc.x), Math.round(fc.y), fc);
              hit = true;
              break;
            }
            if (iy < -16) { hit = true; break; }
            fc.x = nx; fc.y = ny;
            continue;
          }

          const hitIdx = iy * w + ix;
          const hitId = gridId[hitIdx];
          if (hitId !== 0 && elState[hitId] !== STATE.GAS && fc.age > 1) {
            // Pass through electrified open E-Wall!
            if (hitId === ID.e_wall && gridCharge[hitIdx] > 0) {
              fc.x = nx; fc.y = ny;
              continue;
            }
            if (fc.id === ID.cluster_sub || fc.id === ID.bomb || fc.id === ID.nitro || fc.id === ID.flashbang) {
              if (fc.id === ID.flashbang) detonateFlashbang(ix, iy);
              else explode(ix, iy, fc.id === ID.cluster_sub ? 8 : (fc.id === ID.nitro ? 15 : 11));
              hit = true;
              break;
            }
            if (fc.id === ID.antimatter) {
              explode(ix, iy, 22, { heat: 2600, color: [252, 128, 244] });
              hit = true;
              break;
            }
            // Fast heavy chunk smashing fragile glass/ice!
            if (dist > 2.4 && elDensity[fc.id] >= 1.8 && (hitId === ID.glass || hitId === ID.stained_glass || hitId === ID.ice) && airRoom()) {
              const shId = elShatterId[hitId] || ID.sand;
              clearCell(ix, iy);
              spawnFlyingCell(ix, iy, fc.vx * 0.6 + (rand() - 0.5) * 1.4, fc.vy * 0.6 - 0.5, shId, 22, 0, 0, 0, 0);
              Audio.playShatter && Audio.playShatter();
              fc.vx *= 0.72; fc.vy *= 0.72;
              fc.x = nx; fc.y = ny;
              continue;
            }
            // Bouncy ball or rubber/spring elastic bounce!
            if ((fc.id === ID.bouncy_ball || hitId === ID.rubber || hitId === ID.spring) && fc.age < 130 && dist > 0.75) {
              const restit = hitId === ID.spring ? 1.14 : (fc.id === ID.bouncy_ball ? 0.84 : 0.72);
              // Determine surface normal roughly
              const sideHit = (Math.round(fc.x) !== ix);
              const vertHit = (Math.round(fc.y) !== iy);
              if (sideHit && !vertHit) fc.vx = -fc.vx * restit;
              else {
                fc.vy = -Math.abs(fc.vy) * restit - (hitId === ID.spring ? 1.2 : 0.25);
                fc.vx *= 0.92;
              }
              Audio.playBounce();
              break;
            }
            // Splash impulse when falling into liquid!
            if (elState[hitId] === STATE.LIQUID) {
              const pushDir = fc.vx >= 0 ? 1 : -1;
              gridVx[hitIdx] = Math.max(-7, Math.min(7, gridVx[hitIdx] + pushDir * 3));
              if (elIsWaterLike[hitId]) gridLife[hitIdx] = 16;
              wake(ix, iy);
              if (dist > 2.0 && Audio.playSplash) Audio.playSplash();
            }
            depositCellNear(Math.round(fc.x), Math.round(fc.y), fc);
            hit = true;
            break;
          }

          fc.x = nx;
          fc.y = ny;
        }

        if (hit || fc.age > 190) {
          if (!hit && inBounds(Math.round(fc.x), Math.round(fc.y))) {
            depositCellNear(Math.round(fc.x), Math.round(fc.y), fc);
          }
          flyingCells[i] = flyingCells[flyingCells.length - 1];
          flyingCells.pop();
        }
      }
    }

    // -----------------------------------------------------------------------
    // FX, Propagating Occluded Shockwaves & Explosions
    // -----------------------------------------------------------------------
    function spawnFxParticle(gx, gy, vx, vy, r, g, b, life, sizePx) {
      if (fxParticles.length >= wanted.particles) return;
      fxParticles.push({
        x: gx * cellSize,
        y: gy * cellSize,
        vx, vy,
        color: `rgb(${r | 0},${g | 0},${b | 0})`,
        life, maxLife: life,
        size: sizePx || 3
      });
    }

    function spawnRing(gx, gy, maxRadius, r, g, b) {
      if (fxRings.length >= 20) return;
      fxRings.push({
        x: gx * cellSize,
        y: gy * cellSize,
        radius: 4,
        maxRadius: maxRadius * cellSize,
        color: `rgb(${r | 0},${g | 0},${b | 0})`,
        life: 16,
        maxLife: 16
      });
    }

    function spawnShockwave(cx, cy, power, opts) {
      opts = opts || {};
      if (shockwaves.length >= 12) shockwaves.shift();
      // Gas pops and gunpowder stay local; real explosives (about 13 and up) carry far.
      const big = Math.max(0, Math.min(1, (power - 10) / 3));
      const maxR = Math.min(Math.max(w, h) * 0.9, Math.round(power * (3.2 + 2.3 * big) + 8 + 6 * big));
      const sectors = new Float32Array(SHOCK_SECTORS);
      sectors.fill(1.0);
      shockwaves.push({
        cx, cy, power,
        curR: opts.startR != null ? opts.startR : Math.max(2, power * 0.35),
        maxR,
        crushR: power * 3.4 + 8,   // structures only break this close
        speed: 4 + power * 0.08,
        sectors,
        color: opts.color || [255, 224, 172],
        nuclear: !!opts.nuclear,
        pureShock: !!opts.pureShock,
        heat: opts.heat || 0
      });
    }

    function stepShockwaves() {
      if (pendingBlasts.length > 0) {
        const due = [];
        for (let i = 0; i < pendingBlasts.length; i++) {
          if (--pendingBlasts[i].delay <= 0) {
            due.push(pendingBlasts[i]);
            pendingBlasts.splice(i--, 1);
          }
        }
        for (const pb of due) explode(pb.cx, pb.cy, pb.radius, pb.opts);
      }

      if (shockwaves.length === 0) return;

      for (let si = shockwaves.length - 1; si >= 0; si--) {
        const sw = shockwaves[si];
        const prevR = sw.curR;
        sw.curR += sw.speed;

        if (sw.curR > sw.maxR) {
          shockwaves[si] = shockwaves[shockwaves.length - 1];
          shockwaves.pop();
          continue;
        }

        const rMid = (prevR + sw.curR) * 0.5;
        const distNorm = rMid / sw.maxR;
        // Two pressures: the push carries far, the force that wrecks structures does not.
        const push = sw.power * Math.pow(Math.max(0, 1 - distNorm), 1.2);
        const crush = sw.power * 1.15 * Math.pow(Math.max(0, 1 - rMid / sw.crushR), 1.32);
        if (push < 0.32) continue;

        const numSamples = Math.max(24, Math.min(wanted.shock, Math.ceil(2 * Math.PI * rMid * 1.05)));
        const angleStep = (Math.PI * 2) / numSamples;
        const radSteps = Math.max(1, Math.ceil(sw.speed));
        const tailR = rMid - sw.speed * 2.5;   // the suction that follows the front

        pushFlyingCells(sw, prevR, push);

        for (let a = 0; a < numSamples; a++) {
          const ang = a * angleStep;
          const sec = Math.min(SHOCK_SECTORS - 1, ((a / numSamples) * SHOCK_SECTORS) | 0);
          const secStrength = sw.sectors[sec];
          if (secStrength < 0.08) continue;

          const pressure = push * secStrength;
          if (pressure < 0.32) continue;
          const force = crush * secStrength;

          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);

          if ((a & 3) === 0) {
            const wxp = sw.cx + cosA * rMid;
            const wyp = sw.cy + sinA * rMid;
            if (wxp >= 0 && wxp < w && wyp >= 0 && wyp < h) {
              const wImp = Math.min(7.5, pressure * 0.55);
              addWind(wxp, wyp, cosA * wImp, sinA * wImp, Math.max(4, sw.power * 0.45), true);
            }
            if (tailR > 4 && (a & 7) === 0) {
              const txp = sw.cx + cosA * tailR;
              const typ = sw.cy + sinA * tailR;
              if (txp >= 0 && txp < w && typ >= 0 && typ < h) {
                const back = Math.min(3, pressure * 0.22);
                addWind(txp, typ, -cosA * back, -sinA * back, 4, true);
              }
            }
          }

          for (let rs = 0; rs < radSteps; rs++) {
            const rCur = prevR + rs * (sw.speed / radSteps);
            const x = Math.round(sw.cx + cosA * rCur);
            const y = Math.round(sw.cy + sinA * rCur);
            if (x < 0 || x >= w || y < 0 || y >= h) continue;

            const idx = y * w + x;
            const cid = gridId[idx];
            if (cid === 0 || gridUpdated[idx] === stepStamp) continue;

            const st = elState[cid];

            // Sympathetic chain detonation!
            if (
              (cid === ID.nitro && force > 1.4) ||
              ((cid === ID.tnt || cid === ID.bomb || cid === ID.c4 || cid === ID.landmine ||
                cid === ID.thermobaric || cid === ID.cluster_bomb || cid === ID.nuke || cid === ID.flashbang || elFuse[cid]) && force > 4.2) ||
              (cid === ID.gunpowder && force > 3.2)
            ) {
              gridTemp[idx] = 650;
              gridCharge[idx] = 4;
              wake(x, y);
              gridUpdated[idx] = stepStamp;
              continue;
            }

            if (st === STATE.SOLID) {
              const resist = elBlastResist[cid];
              if (resist >= 0.5) sw.sectors[sec] *= Math.max(0.18, 1 - resist * 0.42);

              // Window glass gives way to the far-reaching push.
              const fragile = cid === ID.glass || cid === ID.stained_glass;
              const load = fragile ? pressure : force;
              const thresh = resist * resist * 22.0 + 1.15;
              if (resist < 0.99 && load > thresh) {
                const excess = load - thresh;
                const launchProb = Math.min(0.95, 0.28 + excess * 0.14);
                if (rand() < launchProb) {
                  const debrisId = elShatterId[cid] || cid;
                  const spd = Math.min(6.2, 1.3 + excess * 0.36 + rand() * 0.8);
                  const tmp = gridTemp[idx] + (sw.heat ? sw.heat * 0.15 * (1 - distNorm) : 0);
                  const pal = gridPal[idx];
                  if (rand() < 0.65 && spawnFlyingCell(x, y, cosA * spd + (rand() - 0.5) * 0.7, sinA * spd - 0.6 - rand() * 0.7, debrisId, tmp, pal, 0, 0, 0)) {
                    clearCell(x, y);
                  } else if (debrisId !== cid) {
                    setCell(x, y, debrisId);
                  }
                  if (cid === ID.glass || cid === ID.stained_glass || cid === ID.ice) Audio.playShatter && Audio.playShatter();
                  gridUpdated[idx] = stepStamp;
                }
              } else if ((cid === ID.leaf || cid === ID.flower || cid === ID.vine || cid === ID.web || cid === ID.grass) && pressure > 1.2 && rand() < 0.42) {
                const outId = cid === ID.leaf ? ID.petal : (cid === ID.web ? 0 : cid);
                const spd = Math.min(4.2, 1.0 + pressure * 0.3);
                if (!outId || spawnFlyingCell(x, y, cosA * spd, sinA * spd - 0.6, outId, 22, 0, 0, 0, 0)) clearCell(x, y);
                gridUpdated[idx] = stepStamp;
              }
            } else if (st === STATE.LIQUID) {
              // Oobleck resists shockwaves by hardening momentarily!
              if (cid === ID.oobleck) {
                gridLife[idx] = 24;
                sw.sectors[sec] *= 0.85;
                gridUpdated[idx] = stepStamp;
                continue;
              }
              const dens = Math.max(0.65, elDensity[cid]);
              const imp = pressure / dens;
              let thrown = false;
              if (imp > 1.6 && isExposed(x, y, cosA, imp) && rand() < Math.min(0.88, imp * 0.26)) {
                const spd = Math.min(6.8, 1.1 + imp * 0.45 + rand() * 0.8);
                thrown = spawnFlyingCell(x, y, cosA * spd + (rand() - 0.5) * 0.6, sinA * spd - 0.9 - imp * 0.16,
                  cid, gridTemp[idx], gridPal[idx], gridVar[idx], 16, 0);
                if (thrown) {
                  clearCell(x, y);
                  gridUpdated[idx] = stepStamp;
                }
              }
              if (!thrown && imp > 0.45) {
                // Inject real hydrodynamic wave surge!
                gridVx[idx] = Math.max(-7, Math.min(7, gridVx[idx] + Math.round(cosA * 4)));
                if (elIsWaterLike[cid]) gridLife[idx] = 18;
                wake(x, y);
                const tx = x + (cosA > 0.25 ? 1 : (cosA < -0.25 ? -1 : 0));
                const ty = y + (sinA > 0.3 ? 1 : -1);
                if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(idx, ty * w + tx, x, y, tx, ty);
              }
            } else if (st === STATE.POWDER || st === STATE.CREATURE) {
              const dens = Math.max(0.45, elDensity[cid]);
              const imp = pressure / dens;
              if (cid === ID.human_head) continue;
              // Loose material only leaves from a surface the wave can actually reach.
              if (st === STATE.POWDER && !isExposed(x, y, cosA, imp)) continue;
              if (y > 0 && gridId[idx - w] === 0 && rand() < 0.05) {
                spawnFxParticle(x, y - 1, cosA * pressure * 0.3, -0.5 - rand(), 178, 152, 118, 14 + rand() * 14, 2.6);
              }
              let thrown = false;
              if (imp > 1.0 && rand() < Math.min(0.9, imp * 0.3)) {
                const spd = Math.min(6.8, 1.3 + imp * 0.5 + rand() * 0.8);
                const tmp = gridTemp[idx], pal = gridPal[idx], v = gridVar[idx], meta = gridMeta[idx];
                thrown = spawnFlyingCell(x, y, cosA * spd + (rand() - 0.5) * 0.7, sinA * spd - 0.85 - imp * 0.14, cid, tmp, pal, v, 0, meta);
                if (thrown) {
                  if (cid === ID.human && y > 0 && gridId[idx - w] === ID.human_head) clearCell(x, y - 1);
                  clearCell(x, y);
                  gridUpdated[idx] = stepStamp;
                }
              }
              if (!thrown && imp > 0.45) {
                const tx = x + (cosA >= 0 ? 1 : -1);
                const ty = y - (rand() < 0.45 ? 1 : 0);
                if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(idx, ty * w + tx, x, y, tx, ty);
              }
            } else if (st === STATE.GAS || st === STATE.ENERGY) {
              const tx = x + Math.round(cosA * 3);
              const ty = y + Math.round(sinA * 3);
              if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(idx, ty * w + tx, x, y, tx, ty);
            }
          }
        }
      }
    }

    // Is there open air above, or on the side facing the blast, within reach of this pressure?
    function isExposed(x, y, cosA, imp) {
      const depth = imp > 3 ? 3 : (imp > 1.8 ? 2 : 1);
      const side = cosA > 0.35 ? -1 : (cosA < -0.35 ? 1 : 0);
      for (let k = 1; k <= depth; k++) {
        if (y - k >= 0 && isOpen((y - k) * w + x)) return true;
        if (side !== 0 && x + side * k >= 0 && x + side * k < w && isOpen(y * w + x + side * k)) return true;
      }
      return false;
    }

    // A cell the wave has just emptied does not count, or it would dig through the whole pile.
    function isOpen(idx) {
      if (gridUpdated[idx] === stepStamp) return false;
      const id = gridId[idx];
      return id === 0 || elState[id] === STATE.GAS || elState[id] === STATE.ENERGY;
    }

    // Debris already in the air gets caught by the front too.
    function pushFlyingCells(sw, prevR, push) {
      const inner = Math.max(0, prevR - 1);
      for (let i = 0; i < flyingCells.length; i++) {
        const fc = flyingCells[i];
        const dx = fc.x - sw.cx, dy = fc.y - sw.cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < inner || d >= sw.curR || d < 1) continue;
        const kick = Math.min(1.8, push * 0.14);
        fc.vx += (dx / d) * kick;
        fc.vy += (dy / d) * kick;
      }
    }

    function queueBlast(cx, cy, radius, opts) {
      for (let i = 0; i < pendingBlasts.length; i++) {
        const pb = pendingBlasts[i];
        if (Math.abs(pb.cx - cx) <= 5 && Math.abs(pb.cy - cy) <= 5) return;
      }
      if (pendingBlasts.length < 48) pendingBlasts.push({ cx, cy, radius, opts, delay: 1 });
    }

    // Soot darkens whatever survives near a blast.
    function scorch(idx, x, y, amount) {
      const id = gridId[idx];
      const st = elState[id];
      if (st !== STATE.SOLID && st !== STATE.POWDER) return;
      const soot = -((34 + Math.min(1, amount) * 34) | 0);
      if (gridVar[idx] > soot) {
        gridVar[idx] = soot;
        wake(x, y);
      }
    }

    function explode(cx, cy, radius, opts) {
      opts = opts || {};
      if (blastsThisTick >= MAX_BLASTS_PER_TICK) {
        queueBlast(cx, cy, radius, opts);
        return;
      }
      blastsThisTick++;

      const heat = opts.heat || (800 + radius * 45);
      const ringColor = opts.color || [255, 182, 92];
      const spawnLava = !!opts.lava;
      const nuclear = !!opts.nuclear;
      const pureShock = !!opts.pureShock;
      const fireId = opts.fireId || (nuclear ? ID.plasma : ID.fire);

      shakeMag = Math.min(20, shakeMag + radius * 0.55);
      if ((radius >= 9 || opts.flash) && tickCount - lastFlashTick > 8) {
        lastFlashTick = tickCount;
        flashAlpha = Math.min(0.6, opts.flash || (radius * 0.011));
        flashColor = nuclear ? '232,255,222' : '255,232,190';
      }
      Audio.playExplosion(radius / 11);

      spawnShockwave(cx, cy, radius, {
        color: ringColor,
        nuclear,
        pureShock,
        heat: pureShock ? 0 : heat,
        startR: pureShock ? 2 : Math.max(2, radius * 0.55)
      });

      if (!pureShock) {
        addFireball(cx, cy, radius, nuclear);
        const reach = Math.ceil(radius * 1.6);
        const reach2 = reach * reach;
        for (let dy = -reach; dy <= reach; dy++) {
          const y = cy + dy;
          if (y < 0 || y >= h) continue;
          for (let dx = -reach; dx <= reach; dx++) {
            const x = cx + dx;
            if (x < 0 || x >= w) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 > reach2) continue;
            const idx = y * w + x;
            const cid = gridId[idx];
            const dist = Math.sqrt(d2);
            const d = dist / Math.max(1, radius);

            if (d > 1) {
              if (cid !== 0) scorch(idx, x, y, (1.6 - d) / 0.6);
              continue;
            }
            if (cid !== 0 && elBlastResist[cid] >= 1.0) {
              scorch(idx, x, y, 1.2 - d);
              continue;
            }

            if (
              (cid === ID.tnt || cid === ID.bomb || cid === ID.c4 || cid === ID.nitro ||
               cid === ID.thermobaric || cid === ID.nuke || cid === ID.cluster_bomb || elFuse[cid]) &&
              d > 0.24 && rand() < 0.72
            ) {
              gridTemp[idx] = 700;
              gridCharge[idx] = 4;
              wake(x, y);
              continue;
            }

            if (cid === 0) {
              if (d < 0.45 && rand() < 0.5) {
                setCell(x, y, spawnLava && rand() < 0.45 ? ID.lava : fireId);
                gridTemp[idx] = heat;
              } else if (nuclear && rand() < 0.1) {
                setCell(x, y, ID.radiation, randInt(8));
              } else if (rand() < 0.07) {
                setCell(x, y, rand() < 0.3 ? ID.ember : ID.smoke);
                gridTemp[idx] = heat * 0.55;
              }
              continue;
            }

            const resist = elBlastResist[cid];
            const breakChance = d < 0.5 ? 1 - resist * resist : (1 - (d - 0.5) * 1.3) * (1 - resist * 0.92);
            if (rand() >= breakChance) {
              gridTemp[idx] = Math.min(2400, gridTemp[idx] + heat * (1 - d) * 0.5);
              scorch(idx, x, y, 1 - d);
              wake(x, y);
              continue;
            }

            const st = elState[cid];
            const loose = st === STATE.POWDER || st === STATE.LIQUID || st === STATE.SOLID;
            if (loose && d > 0.3 && flyingCells.length < wanted.ejecta && rand() < 0.4) {
              // Ejecta: rubble and spray thrown out and up from the crater.
              const spd = 1.1 + (1 - d) * 3.2 + rand() * 1.2;
              const away = Math.max(1, dist);
              const debris = st === STATE.SOLID ? (elShatterId[cid] || cid) : cid;
              const temp = Math.min(2400, gridTemp[idx] + (st === STATE.LIQUID ? 0 : heat * 0.12));
              spawnFlyingCell(x, y, (dx / away) * spd + (rand() - 0.5) * 0.8,
                (dy / away) * spd - 1.3 - rand(), debris, temp, gridPal[idx], gridVar[idx], 0, 0);
              clearCell(x, y);
            } else if (d < 0.48 && rand() < 0.58) {
              setCell(x, y, spawnLava && rand() < 0.45 ? ID.lava : fireId);
              gridTemp[idx] = heat;
            } else if (nuclear && rand() < 0.14) {
              setCell(x, y, ID.radiation, randInt(8));
            } else if (rand() < 0.16) {
              setCell(x, y, rand() < 0.4 ? ID.ember : ID.smoke);
              gridTemp[idx] = heat * 0.55;
            } else {
              clearCell(x, y);
            }
          }
        }
      }

      const windRings = 10;
      const windStr = Math.min(7.5, 1.8 + radius * 0.22);
      for (let a = 0; a < windRings; a++) {
        const ang = (a / windRings) * Math.PI * 2;
        addWind(cx + Math.cos(ang) * radius * 0.45, cy + Math.sin(ang) * radius * 0.45, Math.cos(ang) * windStr, Math.sin(ang) * windStr, radius * 0.85, true);
      }

      const count = Math.min(32, Math.floor(radius * 1.8));
      for (let k = 0; k < count; k++) {
        const ang = rand() * Math.PI * 2;
        const spd = 1.6 + rand() * (radius * 0.36);
        spawnFxParticle(cx, cy, Math.cos(ang) * spd, Math.sin(ang) * spd - 0.7, ringColor[0], ringColor[1], ringColor[2], 16 + rand() * 18, 2 + rand() * 2.8);
      }

      if (nuclear && radius >= 24) {
        for (let k = 0; k < 22; k++) {
          const ax = cx + randInt(radius) - (radius >> 1);
          const ay = Math.max(2, cy - randInt(Math.floor(radius * 0.8)));
          if (inBounds(ax, ay) && gridId[ay * w + ax] === 0) {
            setCell(ax, ay, rand() < 0.45 ? ID.ash_cloud : ID.radiation);
          }
        }
      }
    }

    // Fireball and smoke are drawn light effects, not cells: cheap and smooth.
    function addFireball(cx, cy, radius, nuclear) {
      if (fireballs.length >= 24) fireballs.shift();
      // A few offset lobes give the fireball a ragged, boiling outline.
      const lobes = [{ x: 0, y: 0, s: 1 }];
      for (let k = 0; k < 4; k++) {
        const ang = rand() * Math.PI * 2;
        lobes.push({ x: Math.cos(ang) * 0.55, y: Math.sin(ang) * 0.42 - 0.12, s: 0.5 + rand() * 0.3 });
      }
      fireballs.push({ x: cx, y: cy, r: radius, age: 0, life: (24 + radius * 1.1) | 0, nuclear, lobes });
      const n = Math.min(12, 3 + ((radius * 0.35) | 0));
      for (let k = 0; k < n && puffs.length < wanted.puffs; k++) {
        const ang = rand() * Math.PI * 2;
        const off = Math.sqrt(rand()) * radius * 0.6;
        puffs.push({
          x: cx + Math.cos(ang) * off,
          y: cy + Math.sin(ang) * off * 0.6,
          vx: (rand() - 0.5) * 0.24,
          vy: -0.16 - rand() * 0.32,
          r: radius * (0.28 + rand() * 0.34),
          age: -((6 + rand() * 14) | 0),
          life: 70 + ((rand() * 70) | 0)
        });
      }
    }

    function stepBlastFx() {
      for (let i = fireballs.length - 1; i >= 0; i--) {
        if (++fireballs[i].age >= fireballs[i].life) fireballs.splice(i, 1);
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        if (++p.age >= p.life) { puffs.splice(i, 1); continue; }
        if (p.age <= 0) continue;
        p.x += p.vx;
        p.y += p.vy;
        p.vy *= 0.992;
        p.r *= 1.011;
      }
    }

    function detonateCluster(cx, cy) {
      explode(cx, cy, 11, { heat: 950, color: [255, 162, 72] });
      for (let k = 0; k < 7; k++) {
        const ang = -Math.PI * 0.15 - rand() * Math.PI * 0.7;
        const spd = 2.6 + rand() * 2.2;
        spawnFlyingCell(cx, Math.max(1, cy - 2), Math.cos(ang) * spd, Math.sin(ang) * spd, ID.cluster_sub, 200, 0, 0, 0, 0);
      }
    }

    function detonateThermobaric(cx, cy) {
      explode(cx, cy, 14, { heat: 1200, color: [255, 198, 112] });
      pendingBlasts.push({ cx, cy, delay: 9, radius: 24, opts: { heat: 1700, color: [255, 142, 58] } });
    }

    function detonateFlashbang(cx, cy) {
      explode(cx, cy, 14, { pureShock: true, flash: 0.82, color: [248, 252, 255] });
      for (let k = 0; k < 14; k++) {
        const ang = rand() * Math.PI * 2;
        const sx = Math.round(cx + Math.cos(ang) * 3);
        const sy = Math.round(cy + Math.sin(ang) * 3);
        if (inBounds(sx, sy) && gridId[sy * w + sx] === 0) setCell(sx, sy, ID.spark);
      }
    }

    function detonateNuke(cx, cy) {
      explode(cx, cy, 32, { heat: 3200, nuclear: true, color: [212, 255, 186] });
      pendingBlasts.push({ cx, cy, delay: 7, radius: 28, opts: { pureShock: true, nuclear: true, color: [240, 252, 255] } });
    }

    function strikeLightning(startX, startY) {
      Audio.playZap(true);
      shakeMag = Math.min(5.5, shakeMag + 2.0);
      let x = startX;
      let y = startY;
      for (let step = 0; step < h; step++) {
        if (y >= h) break;
        const idx = y * w + x;
        const cid = gridId[idx];

        if (cid !== 0 && cid !== ID.storm_cloud && cid !== ID.rain_cloud && cid !== ID.cloud &&
            cid !== ID.acid_cloud && cid !== ID.hail_cloud && elState[cid] !== STATE.GAS) {
          gridTemp[idx] = Math.min(2200, gridTemp[idx] + 1100);
          wake(x, y);
          if (cid === ID.sand || cid === ID.wet_sand) {
            transformCell(idx, ID.glass, false);
          } else if (cid === ID.primordial_soup) {
            // Lightning + Primordial Soup -> Origin of Life!
            const births = [ID.algae, ID.bacteria, ID.fish, ID.worm, ID.seed, ID.jellyfish];
            const chosen = births[randInt(births.length)];
            transformCell(idx, chosen, false);
            notifyDiscover(ID.algae);
            Audio.playChime();
          } else if (elConduct[cid] > 0.2) {
            gridCharge[idx] = 4;
          } else if (elFlammable[cid] > 0.2) {
            setCell(x, y, ID.fire);
          } else if (cid === ID.tnt || cid === ID.bomb || cid === ID.c4 || cid === ID.nitro) {
            explode(x, y, cid === ID.c4 ? 20 : 14);
          }
          spawnRing(x, y, 6, 200, 224, 255);
          break;
        }

        spawnFxParticle(x, y, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5, 224, 238, 255, 7, 3.2);
        if (cid === 0 && rand() < 0.42) {
          setCell(x, y, ID.spark);
          gridLife[y * w + x] = 5;
        }

        y++;
        const drift = rand();
        if (drift < 0.34 && x > 1) x--;
        else if (drift > 0.66 && x < w - 2) x++;
      }
    }

    function burstFirework(cx, cy, palIdx) {
      const pal = elPalettes[ID.firework_spark];
      const col = pal[palIdx % pal.length];
      Audio.playPop(false);
      spawnRing(cx, cy, 10, col[0], col[1], col[2]);

      const rays = 16 + randInt(10);
      for (let k = 0; k < rays; k++) {
        const ang = (k / rays) * Math.PI * 2 + (rand() - 0.5) * 0.22;
        const spd = 1.6 + rand() * 2.5;
        spawnFxParticle(cx, cy, Math.cos(ang) * spd, Math.sin(ang) * spd, col[0], col[1], col[2], 24 + rand() * 20, 3);
        const sx = Math.round(cx + Math.cos(ang) * (2 + rand() * 3));
        const sy = Math.round(cy + Math.sin(ang) * (2 + rand() * 3));
        if (inBounds(sx, sy) && gridId[sy * w + sx] === 0) {
          setCell(sx, sy, ID.firework_spark, palIdx);
          gridPal[sy * w + sx] = palIdx % pal.length;
        }
      }
    }

    // -----------------------------------------------------------------------
    // Agarrar / Grab Tool (Pulls, Carries & Flings Liquids, Powders & Solids!)
    // -----------------------------------------------------------------------
    function scoopCellsAt(gx, gy, rad, allowSolids) {
      const r = Math.max(1, rad);
      const r2 = (r + 0.5) * (r + 0.5);
      let scooped = 0;
      for (let dy = -r; dy <= r; dy++) {
        const y = gy + dy;
        if (y < 0 || y >= h) continue;
        for (let dx = -r; dx <= r; dx++) {
          if (grabHeld.length >= MAX_GRAB_CELLS) return scooped;
          if (dx * dx + dy * dy > r2) continue;
          const x = gx + dx;
          if (x < 0 || x >= w) continue;
          const idx = y * w + x;
          const cid = gridId[idx];
          if (cid === 0) continue;
          const st = elState[cid];
          if (!allowSolids && st === STATE.SOLID) continue;

          grabHeld.push({
            dx: x - gx, dy: y - gy, id: cid,
            temp: gridTemp[idx], varAmt: gridVar[idx], pal: gridPal[idx],
            life: gridLife[idx], charge: gridCharge[idx], meta: gridMeta[idx],
            isSolid: st === STATE.SOLID
          });
          clearCell(x, y);
          scooped++;

          if (cid === ID.human && y > 0 && gridId[(y - 1) * w + x] === ID.human_head && grabHeld.length < MAX_GRAB_CELLS) {
            const hi = (y - 1) * w + x;
            grabHeld.push({
              dx: x - gx, dy: y - 1 - gy, id: ID.human_head,
              temp: gridTemp[hi], varAmt: gridVar[hi], pal: gridPal[hi],
              life: 0, charge: 0, meta: gridMeta[hi], isSolid: false
            });
            clearCell(x, y - 1);
          }
        }
      }
      return scooped;
    }

    function startGrab(gx, gy, radius) {
      grabActive = true;
      grabX = gx; grabY = gy; grabVx = 0; grabVy = 0;
      grabRadius = Math.max(2, radius);
      grabHeld.length = 0;
      const got = scoopCellsAt(gx, gy, grabRadius, true);
      if (got > 0 && Audio.playGrab) Audio.playGrab(true);
      else Audio.playClick(1.1);
    }

    function moveGrab(gx, gy, radius) {
      if (!grabActive) return;
      const dx = gx - grabX;
      const dy = gy - grabY;
      if (dx !== 0 || dy !== 0) {
        grabVx = grabVx * 0.5 + dx * 0.5;
        grabVy = grabVy * 0.5 + dy * 0.5;
        grabLastMoveMs = performance.now();
      }
      grabX = gx; grabY = gy;
      grabRadius = Math.max(2, radius);

      if (grabHeld.length === 0) {
        const got = scoopCellsAt(gx, gy, grabRadius, true);
        if (got > 0 && Audio.playGrab) Audio.playGrab(true);
      } else if (grabHeld.length < MAX_GRAB_CELLS * 0.72) {
        scoopCellsAt(gx, gy, Math.max(1, grabRadius - 1), false);
      }
    }

    function tickGrab() {
      if (!grabActive) return;
      grabPulse += 0.14;
      grabVx *= 0.84;
      grabVy *= 0.84;

      const pullR = Math.min(26, Math.round(grabRadius * 2.1 + 3));
      const r2 = pullR * pullR;
      const minX = Math.max(0, grabX - pullR);
      const maxX = Math.min(w - 1, grabX + pullR);
      const minY = Math.max(0, grabY - pullR);
      const maxY = Math.min(h - 1, grabY + pullR);

      for (let y = minY; y <= maxY; y++) {
        const row = y * w;
        const dy = grabY - y;
        for (let x = minX; x <= maxX; x++) {
          const dx = grabX - x;
          const d2 = dx * dx + dy * dy;
          if (d2 > r2 || d2 < 2) continue;
          const idx = row + x;
          const cid = gridId[idx];
          if (cid === 0 || gridUpdated[idx] === stepStamp) continue;
          const st = elState[cid];
          if (st !== STATE.LIQUID && st !== STATE.POWDER && st !== STATE.CREATURE) continue;
          if (cid === ID.human_head) continue;

          if (rand() < 0.58) {
            const tx = x + (dx > 0 ? 1 : (dx < 0 ? -1 : 0));
            const ty = y + (dy > 0 ? 1 : (dy < 0 ? -1 : 0));
            if (inBounds(tx, ty)) {
              const ti = ty * w + tx;
              if (gridId[ti] === 0) {
                moveCell(idx, ti, x, y, tx, ty);
              } else if (d2 <= grabRadius * grabRadius && grabHeld.length < MAX_GRAB_CELLS && rand() < 0.25) {
                grabHeld.push({
                  dx: x - grabX, dy: y - grabY, id: cid,
                  temp: gridTemp[idx], varAmt: gridVar[idx], pal: gridPal[idx],
                  life: gridLife[idx], charge: gridCharge[idx], meta: gridMeta[idx], isSolid: false
                });
                clearCell(x, y);
              }
            }
          }
        }
      }

      for (let i = 0; i < grabHeld.length; i++) {
        const c = grabHeld[i];
        if (!c.isSolid) {
          c.dx = c.dx * 0.96 + (rand() - 0.5) * 0.3;
          c.dy = c.dy * 0.96 + (rand() - 0.5) * 0.3;
        }
      }
    }

    function endGrab() {
      if (!grabActive) return;
      grabActive = false;
      const spd = Math.hypot(grabVx, grabVy);
      const recentMove = (performance.now() - grabLastMoveMs) < 90;
      const isFling = !paused && recentMove && spd >= 0.9;
      const clampVx = Math.max(-5.8, Math.min(5.8, grabVx * 1.4));
      const clampVy = Math.max(-5.8, Math.min(5.8, grabVy * 1.4));

      if (grabHeld.length > 0 && Audio.playGrab) Audio.playGrab(false);

      for (let i = 0; i < grabHeld.length; i++) {
        const c = grabHeld[i];
        const tx = Math.round(grabX + c.dx);
        const ty = Math.round(grabY + c.dy);
        if (isFling && c.id !== ID.human_head) {
          spawnFlyingCell(
            Math.max(0, Math.min(w - 1, tx)),
            Math.max(0, Math.min(h - 1, ty)),
            clampVx + (rand() - 0.5) * 0.55,
            clampVy + (rand() - 0.5) * 0.55,
            c.id, c.temp, c.pal, c.varAmt, c.life, c.meta
          );
        } else {
          if (c.isSolid && inBounds(tx, ty)) {
            const ti = ty * w + tx;
            const exist = gridId[ti];
            if (exist !== 0 && (elState[exist] === STATE.LIQUID || elState[exist] === STATE.GAS)) {
              const displaced = {
                id: exist, temp: gridTemp[ti], pal: gridPal[ti],
                varAmt: gridVar[ti], life: gridLife[ti], meta: gridMeta[ti]
              };
              clearCell(tx, ty);
              depositCellNear(tx, ty - 1, displaced);
            }
          }
          depositCellNear(tx, ty, c);
        }
      }
      grabHeld.length = 0;
      wakeAll();
    }

    // -----------------------------------------------------------------------
    // Painting & Tools (with Replace Mode + Mirror Symmetry!)
    // -----------------------------------------------------------------------
    function applyToolSingle(gx, gy, tool, elemId, radius, shape, prevGx, prevGy, replaceMode) {
      if (tool === 'wind') {
        const dx = prevGx != null ? (gx - prevGx) : 0;
        const dy = prevGy != null ? (gy - prevGy) : 0;
        const len = Math.hypot(dx, dy);
        const vx = len > 0.2 ? (dx / len) * 4.4 : 2.6;
        const vy = len > 0.2 ? (dy / len) * 4.4 : -0.6;
        addWind(gx, gy, vx, vy, Math.max(8, radius * 1.95), false);
        Audio.playPaint('wind');
        return;
      }

      if (tool === 'fill') {
        floodFill(gx, gy, elemId);
        return;
      }

      if (tool === 'brush' && elemId === ID.shock_pulse) {
        explode(gx, gy, Math.max(10, radius * 2.2), { pureShock: true, color: [216, 238, 255] });
        return;
      }

      const r = Math.max(0, radius - 1);
      const r2 = (r + 0.5) * (r + 0.5);

      if (tool === 'brush' && elemId === ID.lightning) {
        strikeLightning(gx, gy);
        return;
      }

      if (tool === 'brush' && (elemId === ID.human || elemId === ID.meteor || elemId === ID.tornado || elemId === ID.fireball) && r <= 3) {
        if (inBounds(gx, gy) && (replaceMode || gridId[gy * w + gx] === 0)) {
          setCell(gx, gy, elemId);
          Audio.playPaint(LIST[elemId].sound);
        }
        return;
      }

      let painted = false;
      const targetEl = LIST[elemId];
      const sparse = tool === 'brush' && (
        elState[elemId] === STATE.CREATURE || elemId === ID.firework ||
        elemId === ID.sapling || elemId === ID.meteor || elemId === ID.balloon ||
        elemId === ID.tornado || elemId === ID.fireball || elemId === ID.life_seed ||
        elemId === ID.bouncy_ball
      );

      for (let dy = -r; dy <= r; dy++) {
        const y = gy + dy;
        if (y < 0 || y >= h) continue;
        for (let dx = -r; dx <= r; dx++) {
          const x = gx + dx;
          if (x < 0 || x >= w) continue;
          if (shape === 'circle' && dx * dx + dy * dy > r2) continue;
          if (shape === 'spray') {
            if (dx * dx + dy * dy > r2) continue;
            if (rand() > 0.22) continue;
          }

          const idx = y * w + x;
          if (tool === 'erase') {
            if (gridId[idx] !== 0) { clearCell(x, y); painted = true; }
          } else if (tool === 'brush') {
            if (sparse && rand() > (r === 0 ? 1 : 0.055)) continue;
            const canOverwrite = replaceMode || gridId[idx] === 0 || elState[elemId] === STATE.SOLID || elState[elemId] === STATE.ENERGY;
            if (canOverwrite) {
              setCell(x, y, elemId);
              if (elState[elemId] === STATE.LIQUID && prevGx != null) {
                const mvx = Math.max(-5, Math.min(5, gx - prevGx));
                if (mvx !== 0) gridVx[idx] = mvx;
              }
              painted = true;
            }
          } else if (tool === 'heat') {
            gridTemp[idx] = Math.min(2600, gridTemp[idx] + 48);
            wake(x, y);
            if (rand() < 0.08) spawnFxParticle(x, y, 0, -0.7, 255, 152, 70, 10, 2);
            painted = true;
          } else if (tool === 'cool') {
            gridTemp[idx] = Math.max(-270, gridTemp[idx] - 38);
            wake(x, y);
            if (rand() < 0.08) spawnFxParticle(x, y, 0, 0.5, 138, 214, 248, 10, 2);
            painted = true;
          } else if (tool === 'shock') {
            if (gridId[idx] !== 0 && elConduct[gridId[idx]] > 0) {
              gridCharge[idx] = 4;
              wake(x, y);
              painted = true;
            } else if (gridId[idx] === 0 && rand() < 0.14) {
              setCell(x, y, ID.spark);
              painted = true;
            }
          } else if (tool === 'mix') {
            const cid = gridId[idx];
            if (cid !== 0 && elState[cid] !== STATE.SOLID) {
              // True swirling vortex mix!
              const sx = x + (dy > 0 ? -1 : (dy < 0 ? 1 : (randInt(3) - 1)));
              const sy = y + (dx > 0 ? 1 : (dx < 0 ? -1 : (randInt(3) - 1)));
              if (inBounds(sx, sy)) {
                const ni = sy * w + sx;
                if (gridId[ni] === 0 || elState[gridId[ni]] !== STATE.SOLID) {
                  swapCells(idx, ni, x, y, sx, sy);
                  if (elState[cid] === STATE.LIQUID) {
                    gridVx[ni] = dy > 0 ? -3 : 3;
                    if (elIsWaterLike[cid]) gridLife[ni] = 12;
                  }
                  painted = true;
                }
              }
            }
          }
        }
      }

      if (painted) {
        if (tool === 'brush') Audio.playPaint(targetEl.sound);
        else if (tool === 'shock') Audio.playZap(false);
        else if (tool === 'erase') Audio.playPaint('solid');
        else if (tool === 'mix') Audio.playPaint('liquid');
        else if (tool === 'heat' || tool === 'cool') Audio.playPaint('gas');
      }
    }

    function applyTool(gx, gy, tool, elemId, radius, shape, prevGx, prevGy, mirror, replaceMode) {
      applyToolSingle(gx, gy, tool, elemId, radius, shape, prevGx, prevGy, replaceMode);
      if (mirror) {
        const mx = w - 1 - gx;
        const pmx = prevGx != null ? (w - 1 - prevGx) : null;
        if (mx !== gx) {
          applyToolSingle(mx, gy, tool, elemId, radius, shape, pmx, prevGy, replaceMode);
        }
      }
    }

    function applyLine(x0, y0, x1, y1, tool, elemId, radius, shape, mirror, replaceMode) {
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      let px = x0, py = y0;
      let steps = 0;

      while (true) {
        applyTool(x0, y0, tool, elemId, radius, shape, px, py, mirror, replaceMode);
        if (x0 === x1 && y0 === y1) break;
        if (++steps > 600) break;
        px = x0; py = y0;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    }

    function floodFill(startX, startY, newElemId) {
      if (!inBounds(startX, startY)) return;
      const targetId = gridId[startY * w + startX];
      if (targetId === newElemId) return;

      const maxCells = 18000;
      const stack = [startX, startY];
      const visited = new Uint8Array(size);
      let count = 0;

      while (stack.length > 0 && count < maxCells) {
        const y = stack.pop();
        const x = stack.pop();
        const i = y * w + x;
        if (visited[i] || gridId[i] !== targetId) continue;
        visited[i] = 1;
        setCell(x, y, newElemId);
        count++;
        if (x > 0) stack.push(x - 1, y);
        if (x < w - 1) stack.push(x + 1, y);
        if (y > 0) stack.push(x, y - 1);
        if (y < h - 1) stack.push(x, y + 1);
      }
      if (count > 0) Audio.playPaint(LIST[newElemId].sound);
    }

    // -----------------------------------------------------------------------
    // REALISTIC PHYSICS: Powders, Buoyancy, TRUE Hydrodynamic Liquids & Gases
    // -----------------------------------------------------------------------
    function canDisplace(moverId, targetId) {
      if (targetId === 0) return true;
      const ts = elState[targetId];
      if (ts === STATE.SOLID || ts === STATE.CREATURE) return false;
      const ms = elState[moverId];
      if (ms === STATE.POWDER || ms === STATE.LIQUID) {
        return (ts === STATE.LIQUID || ts === STATE.GAS) && elDensity[moverId] > elDensity[targetId];
      }
      return false;
    }

    function stepZeroGDrift(x, y, i, id) {
      const wf = Math.max(0.45, elWind[id]);
      const wx = getWindX(x, y);
      const wy = getWindY(x, y);
      let dx = 0, dy = 0;
      if (wx > 0.15 || wx < -0.15) {
        if (rand() < Math.min(0.92, Math.abs(wx) * wf * 0.5)) dx = wx > 0 ? 1 : -1;
      } else if (rand() < 0.08) {
        dx = rand() < 0.5 ? -1 : 1;
      }
      if (wy > 0.15 || wy < -0.15) {
        if (rand() < Math.min(0.92, Math.abs(wy) * wf * 0.5)) dy = wy > 0 ? 1 : -1;
      } else if (rand() < 0.08) {
        dy = rand() < 0.5 ? -1 : 1;
      }
      if (dx !== 0 || dy !== 0) {
        const nx = x + dx, ny = y + dy;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      }
      wake(x, y);
    }

    function stepPowder(x, y, i, id) {
      if (zeroG) { stepZeroGDrift(x, y, i, id); return; }

      // Buoyant powders & chunks float upward inside denser liquids & surf waves!
      if (elBuoyant[id]) {
        if (y > 0) {
          const ai = i - w;
          const aid = gridId[ai];
          if (elState[aid] === STATE.LIQUID && elDensity[aid] > elDensity[id]) {
            swapCells(i, ai, x, y, x, y - 1);
            return;
          }
        }
        // Surf horizontal liquid current when floating on surface!
        if (y < h - 1) {
          const bi = i + w;
          const bid = gridId[bi];
          if (elState[bid] === STATE.LIQUID && elDensity[bid] > elDensity[id]) {
            const curVx = gridVx[bi];
            if (curVx !== 0 && rand() < 0.55) {
              const nx = x + (curVx > 0 ? 1 : -1);
              if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) {
                moveCell(i, y * w + nx, x, y, nx, y);
                return;
              }
            }
          }
        }
      }

      // Realistic wind interaction (mid-air deflection + aerodynamic saltation!)
      if (hasWind) {
        const wf = elWind[id];
        if (wf > 0) {
          const wx = getWindX(x, y);
          const wy = getWindY(x, y);
          const absWx = wx < 0 ? -wx : wx;
          const airAbove = y > 0 && gridId[i - w] === 0;
          const airBelow = y < h - 1 && gridId[i + w] === 0;

          if (absWx > 0.22 || wy < -0.35) {
            const wDir = wx >= 0 ? 1 : -1;
            if (airBelow) {
              if (absWx > 0.2 && rand() < Math.min(0.94, absWx * wf * 0.45)) {
                const stepDist = absWx * wf > 1.8 ? 2 : 1;
                const nx = x + wDir * stepDist;
                const ny = (wy < -0.45 && y > 0 && rand() < wf * 0.55) ? y - 1 : y;
                if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
                  moveCell(i, ny * w + nx, x, y, nx, ny);
                  return;
                }
              }
              if (wy < -0.55 && y > 0 && rand() < Math.min(0.88, -wy * wf * 0.45) && gridId[i - w] === 0) {
                moveCell(i, i - w, x, y, x, y - 1);
                return;
              }
            } else if (airAbove || (x > 0 && gridId[i - 1] === 0) || (x < w - 1 && gridId[i + 1] === 0)) {
              const liftForce = (absWx + Math.max(0, -wy) * 1.4) * wf;
              if (liftForce > 0.42 && rand() < Math.min(0.85, liftForce * 0.34)) {
                if (liftForce > 1.9 && airAbove && rand() < 0.24 && airRoom()) {
                  const tmp = gridTemp[i], pal = gridPal[i], v = gridVar[i], meta = gridMeta[i];
                  clearCell(x, y);
                  spawnFlyingCell(x, y - 1, wx * wf * 0.45 + (rand() - 0.5) * 0.4, -0.9 - Math.min(2.2, liftForce * 0.35), id, tmp, pal, v, 0, meta);
                  return;
                }
                const nx = x + wDir;
                const ny = (airAbove && (wy < -0.25 || liftForce > 0.95) && rand() < 0.62) ? y - 1 : y;
                if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
                  moveCell(i, ny * w + nx, x, y, nx, ny);
                  return;
                }
              }
            }
          }
        }
      }

      // Light powders flutter gently
      if (elDensity[id] < 0.55 && rand() < 0.42) {
        const sway = rand() < 0.5 ? -1 : 1;
        const nx = x + sway;
        if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) {
          moveCell(i, y * w + nx, x, y, nx, y);
        } else {
          wake(x, y);
        }
        return;
      }

      if (y >= h - 1) { gridVy[i] = 0; return; }

      const below = i + w;
      const bId = gridId[below];
      if (bId === 0) {
        // Gravity acceleration for falling powders!
        let vy = gridVy[i];
        if (vy < 4) vy++;
        gridVy[i] = vy;
        let ty = y + 1;
        const maxFall = 1 + (vy >> 1);
        for (let s = 2; s <= maxFall && y + s < h; s++) {
          if (gridId[(y + s) * w + x] === 0) ty = y + s;
          else break;
        }
        moveCell(i, ty * w + x, x, y, x, ty);
        return;
      }

      // Pass through open E-Wall!
      if (bId === ID.e_wall && gridCharge[below] > 0 && y + 2 < h && gridId[below + w] === 0) {
        moveCell(i, below + w, x, y, x, y + 2);
        return;
      }

      // Splash on landing into liquid!
      if (gridVy[i] >= 2 && elState[bId] === STATE.LIQUID) {
        gridVx[below] = (rand() < 0.5 ? -1 : 1) * 3;
        if (elIsWaterLike[bId]) gridLife[below] = 15;
        if (gridVy[i] >= 3 && Audio.playSplash) Audio.playSplash();
      }
      gridVy[i] = 0;

      if (canDisplace(id, bId)) { swapCells(i, below, x, y, x, y + 1); return; }

      const dir = rand() < 0.5 ? -1 : 1;
      const x1 = x + dir;
      if (x1 >= 0 && x1 < w) {
        const d1 = below + dir;
        const id1 = gridId[d1];
        if (id1 === 0) { moveCell(i, d1, x, y, x1, y + 1); return; }
        if (canDisplace(id, id1)) { swapCells(i, d1, x, y, x1, y + 1); return; }
      }
      const x2 = x - dir;
      if (x2 >= 0 && x2 < w) {
        const d2 = below - dir;
        const id2 = gridId[d2];
        if (id2 === 0) { moveCell(i, d2, x, y, x2, y + 1); return; }
        if (canDisplace(id, id2)) { swapCells(i, d2, x, y, x2, y + 1); return; }
      }
    }

    // -----------------------------------------------------------------------
    // REAL HYDRODYNAMIC LIQUID ENGINE (Momentum, Splashes, Viscosity,
    // Hydrostatic Pressure, U-Tube Communicating Vessels, Dam Jets, Erosion!)
    // -----------------------------------------------------------------------
    function stepLiquid(x, y, i, id) {
      if (zeroG) { stepZeroGDrift(x, y, i, id); return; }

      // Fade water aeration foam smoothly
      if (elIsWaterLike[id] && gridLife[i] > 0) {
        gridLife[i]--;
      }

      // Non-Newtonian Oobleck hardens momentarily under high stress/impact!
      if (id === ID.oobleck) {
        if (gridLife[i] > 0) {
          gridLife[i]--;
          wake(x, y);
          return;
        }
        if (gridVy[i] >= 3 || gridVx[i] >= 4 || gridVx[i] <= -4) {
          gridLife[i] = 14;
          gridVx[i] = 0;
          gridVy[i] = 0;
          wake(x, y);
          return;
        }
      }

      // Effective temperature-dependent viscosity
      let visc = elVisc[id];
      if (elTempVisc[id]) {
        const t = gridTemp[i];
        if (id === ID.lava || id === ID.molten_glass || id === ID.molten_metal || id === ID.molten_copper) {
          // Hotter lava flows far more freely; cooler lava thickens!
          visc = Math.max(0.22, Math.min(0.95, visc - (t - 1050) * 0.00055));
        } else {
          // Honey, tar, wax, chocolate, caramel get runny when warm!
          visc = Math.max(0.12, Math.min(0.95, visc - (t - 25) * 0.0065));
        }
      }

      // 1. Discrete Pascal's Law Piezometric Head (H = 4 * (512 - y_surface))
      // Every connected liquid cell converges cleanly to the highest connected surface level!
      const aboveId = y > 0 ? gridId[i - w] : 0;
      const aboveSt = elState[aboveId];
      const leftId = x > 0 ? gridId[i - 1] : 0;
      const rightId = x < w - 1 ? gridId[i + 1] : 0;
      const belowId0 = y < h - 1 ? gridId[i + w] : 0;
      const ownHead = (512 - y) << 2;

      const aboveH = (y > 0 && aboveSt === STATE.LIQUID) ? gridPress[i - w] : 0;
      const leftH = (x > 0 && elState[leftId] === STATE.LIQUID) ? gridPress[i - 1] : 0;
      const rightH = (x < w - 1 && elState[rightId] === STATE.LIQUID) ? gridPress[i + 1] : 0;
      const belowH = (y < h - 1 && elState[belowId0] === STATE.LIQUID) ? gridPress[i + w] : 0;
      const maxNbH = Math.max(aboveH, leftH, rightH, belowH);

      const oldH = gridPress[i];
      let head;
      // Treat as true open atmospheric surface ONLY if not a 1-2 cell transient shear gap inside a draining pool!
      const gap1 = (aboveId === 0 && y > 1 && elState[gridId[i - w * 2]] === STATE.LIQUID);
      const gap2 = (!gap1 && aboveId === 0 && y > 2 && gridId[i - w * 2] === 0 && elState[gridId[i - w * 3]] === STATE.LIQUID);
      const isTransientGap = gap1 || gap2;
      if (!isTransientGap && (aboveId === 0 || aboveSt === STATE.GAS || aboveSt === STATE.ENERGY)) {
        // Open liquid surface is always anchored at atmospheric elevation ownHead!
        head = ownHead;
      } else {
        // Exact vertical hydrostatic transmission from above (0 loss); lateral/upward loses 1/4 cell friction
        const effAboveH = gap1 ? gridPress[i - w * 2] : (gap2 ? gridPress[i - w * 3] : aboveH);
        const sideBotMax = Math.max(leftH, rightH, belowH);
        const propSide = sideBotMax > 1 ? sideBotMax - 1 : ownHead;
        head = effAboveH > propSide ? effAboveH : propSide;
        if (ownHead > head) head = ownHead;
      }
      gridPress[i] = head;
      if (head !== oldH) wake(x, y);

      // Fast-path for completely interior submerged liquid (90%+ of deep pools & aquariums!)
      // Pressure & convection already updated; interior cannot displace identical neighbors!
      if (aboveId === id && belowId0 === id && leftId === id && rightId === id) {
        if (gridVx[i] !== 0) gridVx[i] = gridVx[i] > 0 ? gridVx[i] - 1 : gridVx[i] + 1;
        gridVy[i] = 0;
        return;
      }

      // True local hydrostatic pressure depth in pixels (Torricelli head!)
      const p = Math.max(0, ((head > maxNbH ? head : maxNbH) - ownHead) >> 2);
      const leftP = leftH > ownHead ? ((leftH - ownHead) >> 2) : 0;
      const rightP = rightH > ownHead ? ((rightH - ownHead) >> 2) : 0;

      // 2. Wind-Water Coupling (Waves, Rolling Crests & Wind Spray!)
      let windBiasDir = 0;
      if (hasWind) {
        const wf = elWind[id];
        if (wf > 0) {
          const wx = getWindX(x, y);
          const wy = getWindY(x, y);
          const absWx = wx < 0 ? -wx : wx;
          const airAbove = y > 0 && aboveId === 0;
          const airBelow = y < h - 1 && gridId[i + w] === 0;

          if (absWx > 0.25) windBiasDir = wx > 0 ? 1 : -1;

          if (airBelow && (absWx > 0.25 || wy < -0.5)) {
            if (rand() < Math.min(0.9, absWx * wf * 0.48)) {
              const nx = x + (wx >= 0 ? 1 : -1);
              if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) {
                gridVx[i] = Math.max(-6, Math.min(6, gridVx[i] + (wx > 0 ? 1 : -1)));
                moveCell(i, y * w + nx, x, y, nx, y);
                return;
              }
            }
          } else if (airAbove && (absWx > 0.35 || wy < -0.5)) {
            const pushForce = (absWx + Math.max(0, -wy) * 1.2) * wf;
            if (pushForce > 1.55 && rand() < Math.min(0.28, pushForce * 0.1) && airRoom()) {
              const tmp = gridTemp[i], pal = gridPal[i], v = gridVar[i];
              clearCell(x, y);
              spawnFlyingCell(x, y - 1, wx * wf * 0.55 + (rand() - 0.5) * 0.5, -0.85 - Math.min(2.4, pushForce * 0.38), id, tmp, pal, v, 16, 0);
              return;
            }
            if (pushForce > 0.35 && rand() < Math.min(0.86, pushForce * 0.44)) {
              const wDir = wx >= 0 ? 1 : -1;
              gridVx[i] = Math.max(-6, Math.min(6, wDir * Math.ceil(pushForce * 1.8)));
              if (elIsWaterLike[id] && pushForce > 0.85) gridLife[i] = 14;
              const nx = x + wDir;
              const ny = (pushForce > 0.85 && y > 0 && rand() < 0.42) ? y - 1 : y;
              if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
                moveCell(i, ny * w + nx, x, y, nx, ny);
                return;
              }
            }
          }
        }
      }

      // 3. Superfluid Liquid Helium slight wall-creeping!
      if (id === ID.liquid_helium && y > 0 && aboveId === 0 && rand() < 0.14) {
        if ((x > 0 && elState[leftId] === STATE.SOLID) || (x < w - 1 && elState[rightId] === STATE.SOLID)) {
          moveCell(i, i - w, x, y, x, y - 1);
          return;
        }
      }

      // 4. Gravity: a gentle build-up to at most 2 cells per tick (thick liquids 1).
      if (y < h - 1) {
        const below = i + w;
        const bId = gridId[below];
        if (bId === 0) {
          let vy = gridVy[i];
          if (vy < 5) vy++;
          gridVy[i] = vy;
          let ty = y + 1;
          if (vy >= 5 && visc <= 0.2 && y + 2 < h && gridId[(y + 2) * w + x] === 0) ty = y + 2;
          // Long falls aerate into white foam.
          if (elIsWaterLike[id] && vy >= 5) gridLife[i] = 14;
          moveCell(i, ty * w + x, x, y, x, ty);
          return;
        }

        // Open electrified E-Wall lets liquids pour right through!
        if (bId === ID.e_wall && gridCharge[below] > 0 && y + 2 < h && gridId[below + w] === 0) {
          gridVy[i] = Math.min(5, gridVy[i] + 1);
          moveCell(i, below + w, x, y, x, y + 2);
          return;
        }

        // Impact conversion: vertical kinetic energy -> horizontal wave + airborne splash!
        const impactVy = gridVy[i];
        if (impactVy >= 2) {
          gridVy[i] = 0;
          const splashDir = gridVx[i] !== 0 ? (gridVx[i] > 0 ? 1 : -1) : (rand() < 0.5 ? -1 : 1);
          const outVx = Math.min(6, impactVy + 1);
          gridVx[i] = splashDir * outVx;
          if (elIsWaterLike[id]) {
            gridLife[i] = Math.min(22, 10 + impactVy * 3);
            if (elState[bId] === STATE.LIQUID) {
              gridVx[below] = Math.max(-7, Math.min(7, gridVx[below] + splashDir * 2));
              if (elIsWaterLike[bId]) gridLife[below] = 18;
            }
          }
          // A few airborne droplets after a long fall.
          if (impactVy >= 5 && visc < 0.4 && y > 1 && aboveId === 0 && rand() < 0.08 && airRoom()) {
            const tmp = gridTemp[i], pal = gridPal[i], v = gridVar[i];
            clearCell(x, y);
            spawnFlyingCell(
              x, y - 1,
              splashDir * (0.5 + rand() * 1.1),
              -0.8 - rand() * (impactVy * 0.22),
              id, tmp, pal, v, 18, 0
            );
            if (Audio.playSplash) Audio.playSplash();
            return;
          }
          if (impactVy >= 3 && Audio.playSplash) Audio.playSplash();
        } else {
          gridVy[i] = 0;
        }

        // Density stratification (heavier liquid sinks beneath lighter liquid!)
        if (canDisplace(id, bId)) {
          if (visc < 0.55 || rand() > visc * 0.7) {
            swapCells(i, below, x, y, x, y + 1);
            return;
          }
        }

        // Diagonal down-slide (preserves & builds downhill river momentum!)
        if (visc < 0.05 || rand() > visc * 0.72) {
          const prefDir = gridVx[i] !== 0 ? (gridVx[i] > 0 ? 1 : -1) : (windBiasDir || (rand() < 0.5 ? -1 : 1));
          const x1 = x + prefDir;
          if (x1 >= 0 && x1 < w) {
            const d1 = below + prefDir;
            const id1 = gridId[d1];
            if (id1 === 0) {
              gridVx[i] = Math.max(-6, Math.min(6, prefDir * Math.max(2, Math.abs(gridVx[i]))));
              moveCell(i, d1, x, y, x1, y + 1);
              return;
            }
            if (canDisplace(id, id1)) { swapCells(i, d1, x, y, x1, y + 1); return; }
          }
          const x2 = x - prefDir;
          if (x2 >= 0 && x2 < w) {
            const d2 = below - prefDir;
            const id2 = gridId[d2];
            if (id2 === 0) {
              gridVx[i] = -prefDir * 2;
              moveCell(i, d2, x, y, x2, y + 1);
              return;
            }
            if (canDisplace(id, id2)) { swapCells(i, d2, x, y, x2, y + 1); return; }
          }
        }
      } else {
        gridVy[i] = 0;
      }

      // 5. Hydrostatic Pressure: Exact Communicating Vessels (U-Tube/Siphon) & Torricelli Dam Jets!
      if (visc < 0.55) {
        // U-Tube Communicating Vessels: exact zero-GC BFS through connected pressurized liquid
        // Bounded per-tick siphonBudget guarantees <0.2ms worst-case cost even in full oceans!
        if (siphonBudget > 0 && y > 0 && aboveId === 0 && maxNbH > ownHead + 10 && rand() < 0.65) {
          siphonBudget--;
          siphonStamp++;
          if (siphonStamp > 65000) { siphonVis.fill(0); siphonStamp = 1; }
          let qHead = 0, qTail = 0;
          siphonQx[qTail] = x; siphonQy[qTail] = y; qTail++;
          siphonVis[i] = siphonStamp;
          const minTargetH = ownHead + 6;
          let foundSrc = -1;

          while (qHead < qTail && foundSrc === -1) {
            const cx = siphonQx[qHead], cy = siphonQy[qHead];
            qHead++;
            for (let k = 0; k < 4; k++) {
              const nx = cx + DX4[k], ny = cy + DY4[k];
              if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
              const ni = ny * w + nx;
              if (siphonVis[ni] === siphonStamp) continue;
              if (elState[gridId[ni]] !== STATE.LIQUID) continue;
              if (gridPress[ni] < minTargetH) continue;
              siphonVis[ni] = siphonStamp;
              if (ny < y - 1 && (ny === 0 || gridId[ni - w] === 0)) {
                foundSrc = ni;
                break;
              }
              if (qTail < SIPHON_MAX) {
                siphonQx[qTail] = nx; siphonQy[qTail] = ny; qTail++;
              }
            }
          }

          if (foundSrc !== -1) {
            const srcX = foundSrc % w, srcY = (foundSrc / w) | 0;
            moveCell(foundSrc, i - w, srcX, srcY, x, y - 1);
            gridPress[i - w] = ownHead + 4;
            if (elIsWaterLike[id]) gridLife[i - w] = 8;
            wake(x, y);
            wake(srcX, srcY);
            if (srcY + 1 < h) wake(srcX, srcY + 1);
            return;
          }
        }

        // Torricelli's Law Pressurized Horizontal Dam Jet into open air!
        // Requires pressurized liquid behind pushing out into genuine open air (prevents same-tick domino chains!)
        const inOpening = (y > 0 && elState[aboveId] === STATE.SOLID) ||
          (y < h - 1 && elState[belowId0] === STATE.SOLID);
        if (p >= 6 && inOpening && airRoom()) {
          if (x < w - 3 && x > 0 && elState[leftId] === STATE.LIQUID &&
              rightId === 0 && gridUpdated[i + 1] !== stepStamp &&
              gridId[i + 2] === 0 && gridId[i + 3] === 0 &&
              (y === 0 || y === h - 1 || elState[gridId[i + 2 - w]] !== STATE.LIQUID || elState[gridId[i + 2 + w]] !== STATE.LIQUID)) {
            const tmp = gridTemp[i], pal = gridPal[i], v = gridVar[i];
            const jetVx = Math.min(4.2, 1.0 + Math.sqrt(p) * 0.45);
            clearCell(x, y);
            gridUpdated[i] = stepStamp;
            spawnFlyingCell(x + 1, y, jetVx, -0.1 + (rand() - 0.5) * 0.18, id, tmp, pal, v, 16, 0);
            return;
          }
          if (x > 2 && x < w - 1 && elState[rightId] === STATE.LIQUID &&
              leftId === 0 && gridUpdated[i - 1] !== stepStamp &&
              gridId[i - 2] === 0 && gridId[i - 3] === 0 &&
              (y === 0 || y === h - 1 || elState[gridId[i - 2 - w]] !== STATE.LIQUID || elState[gridId[i - 2 + w]] !== STATE.LIQUID)) {
            const tmp = gridTemp[i], pal = gridPal[i], v = gridVar[i];
            const jetVx = -Math.min(4.2, 1.0 + Math.sqrt(p) * 0.45);
            clearCell(x, y);
            gridUpdated[i] = stepStamp;
            spawnFlyingCell(x - 1, y, jetVx, -0.1 + (rand() - 0.5) * 0.18, id, tmp, pal, v, 16, 0);
            return;
          }
        }
      }

      // 6. Viscous drag gate for thick fluids (honey, tar, lava, caramel)
      if (visc > 0.15 && rand() < visc * 0.88) {
        if (gridVx[i] !== 0) {
          gridVx[i] = gridVx[i] > 0 ? gridVx[i] - 1 : gridVx[i] + 1;
          wake(x, y);
        }
        return;
      }

      // 7. Surface Tension Cohesion (Mercury beads pull into tight shiny droplets!)
      const stn = elSurfTen[id];
      if (stn > 0.5 && aboveId === 0) {
        const hasL = x > 0 && leftId === id;
        const hasR = x < w - 1 && rightId === id;
        if (!hasL && !hasR) {
          // Look 2..3 cells left/right to coalesce with nearby droplet
          for (let d = 2; d <= 3; d++) {
            if (x + d < w && gridId[i + d] === id && gridId[i + 1] === 0) {
              moveCell(i, i + 1, x, y, x + 1, y);
              return;
            }
            if (x - d >= 0 && gridId[i - d] === id && gridId[i - 1] === 0) {
              moveCell(i, i - 1, x, y, x - 1, y);
              return;
            }
          }
        }
      }

      // 8. Momentum-Driven Horizontal Flow, Wave Sloshing & Current Entrainment!
      let vx = gridVx[i];
      // Entrain horizontal flow from neighbors so pools slosh as cohesive waves!
      if (vx === 0) {
        if (leftId === id && gridVx[i - 1] > 1) vx = gridVx[i - 1] - 1;
        else if (rightId === id && gridVx[i + 1] < -1) vx = gridVx[i + 1] + 1;
      }

      // Pressure gradient nudges flow from higher pressure to lower pressure!
      let dir;
      if (vx > 0) dir = 1;
      else if (vx < 0) dir = -1;
      else if (windBiasDir !== 0 && rand() < 0.8) dir = windBiasDir;
      else if (leftP > rightP + 1) dir = 1;
      else if (rightP > leftP + 1) dir = -1;
      else dir = rand() < 0.5 ? -1 : 1;

      const absVx = vx < 0 ? -vx : vx;
      const baseDisp = elDisp[id] || 2;
      const reach = Math.min(6, baseDisp + (absVx >> 1) + (p > 10 ? 2 : 0));

      for (let step = 1; step <= reach; step++) {
        const nx = x + dir * step;
        if (nx < 0 || nx >= w) {
          // Bounce wave off canvas edge!
          if (absVx >= 2) {
            gridVx[i] = -Math.ceil(vx * 0.65);
            wake(x, y);
          }
          break;
        }
        const ni = y * w + nx;
        const nid = gridId[ni];

        if (nid === 0) {
          // Maintain momentum as liquid glides across floors!
          let nextVx = vx;
          if (nextVx === 0) nextVx = dir * (p > 8 ? 3 : 1);
          else if (rand() < 0.22 + visc * 0.5) nextVx = nextVx > 0 ? nextVx - 1 : nextVx + 1;
          gridVx[i] = nextVx;
          if (elIsWaterLike[id] && absVx >= 3) gridLife[i] = Math.max(gridLife[i], 10);
          moveCell(i, ni, x, y, nx, y);

          // Hydraulic Erosion: fast rushing water erodes loose sand & dirt beneath it!
          if (absVx >= 2 && y < h - 1 && rand() < 0.018) {
            const bedI = (y + 1) * w + nx;
            const bedId = gridId[bedI];
            if ((bedId === ID.sand || bedId === ID.wet_sand || bedId === ID.dirt || bedId === ID.mud) &&
                nx + dir >= 0 && nx + dir < w && gridId[ni + dir] === 0) {
              moveCell(bedI, ni + dir, nx, y + 1, nx + dir, y);
            }
          }
          return;
        }

        if (canDisplace(id, nid)) {
          swapCells(i, ni, x, y, nx, y);
          return;
        }

        if (nid !== id) {
          // Open electrified E-Wall lets water burst horizontally right through!
          if (nid === ID.e_wall && gridCharge[ni] > 0) {
            const beyondX = nx + dir;
            if (beyondX >= 0 && beyondX < w && gridId[y * w + beyondX] === 0) {
              gridVx[i] = dir * Math.max(3, absVx);
              moveCell(i, y * w + beyondX, x, y, beyondX, y);
              return;
            }
          }
          // Wave hitting a solid wall: surge UP the wall & reflect back (true sloshing!!)!
          if (step === 1 && absVx >= 2 && elState[nid] === STATE.SOLID) {
            if (y > 0 && aboveId === 0 && absVx >= 3 && rand() < 0.48) {
              gridVx[i] = -Math.ceil(vx * 0.65);
              if (elIsWaterLike[id]) gridLife[i] = 16;
              moveCell(i, i - w, x, y, x, y - 1);
              return;
            }
            gridVx[i] = -Math.ceil(vx * 0.6);
            wake(x, y);
          }
          break;
        }
      }

      // Fallback opposite-side equalization (prevents stagnant ridges)
      const ox = x - dir;
      if (ox >= 0 && ox < w) {
        const oi = y * w + ox;
        const oid = gridId[oi];
        if (oid === 0) {
          gridVx[i] = -dir;
          moveCell(i, oi, x, y, ox, y);
          return;
        }
        if (canDisplace(id, oid)) {
          swapCells(i, oi, x, y, ox, y);
          return;
        }
      }

      // Gently damp trapped velocity so calm pools settle cleanly to sleep!
      if (vx !== 0) {
        gridVx[i] = vx > 0 ? vx - 1 : vx + 1;
        wake(x, y);
      }
    }

    function stepGas(x, y, i, id) {
      const wf = elWind[id];
      const wx = getWindX(x, y);
      const wy = getWindY(x, y);
      const dens = elDensity[id];
      let dx = 0, dy = 0;

      if ((wx > 0.15 || wx < -0.15) && rand() < Math.min(0.92, Math.abs(wx) * wf * 0.45)) {
        dx = wx > 0 ? 1 : -1;
      } else {
        const r = rand();
        if (r < 0.32) dx = -1;
        else if (r > 0.68) dx = 1;
      }

      if ((wy > 0.25 || wy < -0.25) && rand() < Math.min(0.85, Math.abs(wy) * wf * 0.4)) {
        dy = wy > 0 ? 1 : -1;
      } else if (!zeroG && dens > 0.14) {
        dy = rand() < 0.62 ? 1 : 0;
      } else if (!zeroG && dens < -0.15) {
        dy = rand() < (dens < -0.6 ? 0.82 : 0.62) ? -1 : 0;
      } else {
        const r = rand();
        if (r < 0.1) dy = -1;
        else if (r > 0.9) dy = 1;
      }

      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid === 0) moveCell(i, ni, x, y, nx, ny);
        else if (elState[nid] === STATE.GAS && elDensity[nid] > dens && rand() < 0.3) swapCells(i, ni, x, y, nx, ny);
        else if (ny < y && elState[nid] === STATE.LIQUID && rand() < 0.72) swapCells(i, ni, x, y, nx, ny);
      }
    }

    // -----------------------------------------------------------------------
    // Sparse Weathering Pass (Every 8 ticks — Copper Patina, Rust, Concrete!)
    // -----------------------------------------------------------------------
    function stepWeathering() {
      for (let cy = 0; cy < ch; cy++) {
        const cRow = cy * cw;
        const yMin = cy * CHUNK_SIZE;
        const yMax = Math.min(h - 1, yMin + CHUNK_SIZE - 1);
        for (let cx = 0; cx < cw; cx++) {
          if (!chunkWeather[cRow + cx]) continue;
          let stillHas = false;
          const xMin = cx * CHUNK_SIZE;
          const xMax = Math.min(w - 1, xMin + CHUNK_SIZE - 1);

          for (let y = yMin; y <= yMax; y++) {
            const row = y * w;
            for (let x = xMin; x <= xMax; x++) {
              const i = row + x;
              const id = gridId[i];
              if (!elWeatherable[id]) continue;
              stillHas = true;

              if (id === ID.copper) {
                let exposure = 0;
                for (let k = 0; k < 4; k++) {
                  const nx = x + DX4[k], ny = y + DY4[k];
                  if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                  const nid = gridId[ny * w + nx];
                  if (nid === 0) exposure += 1;
                  else if (nid === ID.water || nid === ID.mist || nid === ID.steam || nid === ID.rain_cloud) exposure += 4;
                  else if (nid === ID.salt_water || nid === ID.acid || nid === ID.chlorine) exposure += 9;
                  else if (nid === ID.oxidized_copper) exposure += 0.35;
                }
                if (exposure > 0.5) {
                  const inc = exposure >= 8 ? (5 + randInt(5)) : (exposure >= 3.5 ? (2 + randInt(3)) : (rand() < 0.72 ? 1 : 0));
                  if (inc > 0) {
                    const nextL = gridLife[i] + inc;
                    if (nextL >= 255) transformCell(i, ID.oxidized_copper, false);
                    else { gridLife[i] = nextL; chunkVisDirty[cRow + cx] = 1; }
                  }
                }
              } else if (id === ID.iron) {
                let exposure = 0;
                for (let k = 0; k < 4; k++) {
                  const nx = x + DX4[k], ny = y + DY4[k];
                  if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                  const nid = gridId[ny * w + nx];
                  if (nid === 0) exposure += 0.25;
                  else if (nid === ID.water || nid === ID.mist || nid === ID.steam) exposure += 4;
                  else if (nid === ID.salt_water || nid === ID.chlorine || nid === ID.acid) exposure += 10;
                  else if (nid === ID.rust) exposure += 0.5;
                }
                if (exposure > 0.2) {
                  const inc = exposure >= 8 ? (6 + randInt(5)) : (exposure >= 3 ? (2 + randInt(3)) : (rand() < 0.18 ? 1 : 0));
                  if (inc > 0) {
                    const nextL = gridLife[i] + inc;
                    if (nextL >= 255) transformCell(i, ID.rust, false);
                    else { gridLife[i] = nextL; chunkVisDirty[cRow + cx] = 1; }
                  }
                }
              } else if (id === ID.wet_concrete) {
                const nextL = gridLife[i] + (5 + randInt(4));
                if (nextL >= 255) transformCell(i, ID.concrete, false);
                else gridLife[i] = nextL;
              } else if (id === ID.glue) {
                if (hasNeighbor(x, y, 0)) {
                  const nextL = gridLife[i] + (4 + randInt(4));
                  if (nextL >= 255) transformCell(i, ID.plastic, false);
                  else gridLife[i] = nextL;
                }
              } else if (id === ID.wood && rand() < 0.015) {
                if (hasNeighbor(x, y, ID.water) && y > 0 && gridId[i - w] === 0 && rand() < 0.08) {
                  setCell(x, y - 1, ID.moss);
                }
              }
            }
          }
          if (!stillHas) chunkWeather[cRow + cx] = 0;
        }
      }
    }

    // -----------------------------------------------------------------------
    // Sparse Slow-Ecology Pass (Every 8 ticks — MASSIVE CPU savings on forests!)
    // -----------------------------------------------------------------------
    function stepSlowEcology() {
      for (let cy = 0; cy < ch; cy++) {
        const cRow = cy * cw;
        const yMin = cy * CHUNK_SIZE;
        const yMax = Math.min(h - 1, yMin + CHUNK_SIZE - 1);
        for (let cx = 0; cx < cw; cx++) {
          if (!chunkEco[cRow + cx]) continue;
          let stillHas = false;
          const xMin = cx * CHUNK_SIZE;
          const xMax = Math.min(w - 1, xMin + CHUNK_SIZE - 1);

          for (let y = yMin; y <= yMax; y++) {
            const row = y * w;
            for (let x = xMin; x <= xMax; x++) {
              const i = row + x;
              const id = gridId[i];
              if (!elSlowEco[id]) continue;
              stillHas = true;

              if (id === ID.grass) {
                if (rand() < 0.02) {
                  const sx = x + (rand() < 0.5 ? -1 : 1);
                  const sy = y + randInt(3) - 1;
                  if (sx >= 0 && sx < w && sy >= 0 && sy < h - 1 && gridId[sy * w + sx] === 0) {
                    const under = gridId[(sy + 1) * w + sx];
                    if (under === ID.dirt || under === ID.mud) setCell(sx, sy, rand() < 0.14 ? ID.flower : ID.grass);
                  }
                }
              } else if (id === ID.flower) {
                if (hasWind) {
                  const wx = getWindX(x, y);
                  if ((wx > 0.65 || wx < -0.65) && y > 0 && gridId[i - w] === 0 && rand() < 0.14) {
                    setCell(x, y - 1, rand() < 0.5 ? ID.petal : ID.pollen);
                  }
                }
              } else if (id === ID.sunflower) {
                if (gridLife[i] > 1 && y > 1 && gridId[i - w] === 0 && rand() < 0.18) {
                  setCell(x, y - 1, ID.sunflower, gridLife[i] - 1);
                  gridLife[i] = 0;
                  gridPal[i] = 2; // green-brown stalk
                } else if (gridLife[i] === 1 && y > 2) {
                  // Crown bloom!
                  for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                      const bx = x + dx, by = y + dy;
                      if (inBounds(bx, by) && gridId[by * w + bx] === 0) {
                        setCell(bx, by, ID.sunflower, 0);
                        gridPal[by * w + bx] = (dx === 0 && dy === 0) ? 2 : (rand() < 0.5 ? 0 : 1);
                      }
                    }
                  }
                  gridLife[i] = 0;
                } else if (y < h - 1 && gridId[i + w] === 0 && rand() < 0.008) {
                  setCell(x, y + 1, ID.seed);
                }
              } else if (id === ID.wheat) {
                if (gridLife[i] > 1 && y > 1 && gridId[i - w] === 0 && rand() < 0.14) {
                  const under = y < h - 1 ? gridId[i + w] : 0;
                  if (under === ID.dirt || under === ID.mud || under === ID.grass || under === ID.wheat) {
                    setCell(x, y - 1, ID.wheat, gridLife[i] - 1);
                    gridLife[i] = 1;
                  }
                }
              } else if (id === ID.leaf) {
                if (hasWind) {
                  const wx = getWindX(x, y);
                  if ((wx > 1.6 || wx < -1.6) && y < h - 1 && gridId[i + w] === 0 && rand() < 0.09) {
                    setCell(x, y + 1, ID.petal);
                  }
                }
                if (y < h - 1 && gridId[i + w] === 0 && rand() < 0.0014) setCell(x, y + 1, ID.berry);
              } else if (id === ID.moss) {
                if (rand() < 0.025) {
                  const k = randInt(4);
                  const nx = x + DX4[k], ny = y + DY4[k];
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) {
                    for (let j = 0; j < 4; j++) {
                      const ax = nx + DX4[j], ay = ny + DY4[j];
                      if (ax >= 0 && ax < w && ay >= 0 && ay < h) {
                        const aid = gridId[ay * w + ax];
                        if (aid === ID.rock || aid === ID.wood || aid === ID.brick || aid === ID.mud) {
                          setCell(nx, ny, ID.moss); break;
                        }
                      }
                    }
                  }
                }
              } else if (id === ID.vine) {
                if (rand() < 0.04 && y < h - 2 && gridId[i + w] === 0) setCell(x, y + 1, ID.vine);
              } else if (id === ID.bamboo) {
                if (gridLife[i] > 1 && rand() < 0.22 && y > 1 && gridId[i - w] === 0) {
                  const under = y < h - 1 ? gridId[i + w] : 0;
                  if (under === ID.dirt || under === ID.mud || under === ID.grass || under === ID.bamboo) {
                    setCell(x, y - 1, ID.bamboo, gridLife[i] - 1);
                    gridLife[i] = 1;
                    if (rand() < 0.22 && x > 0 && gridId[i - 1] === 0) setCell(x - 1, y, ID.leaf);
                    if (rand() < 0.22 && x < w - 1 && gridId[i + 1] === 0) setCell(x + 1, y, ID.leaf);
                  }
                }
              } else if (id === ID.cactus) {
                if (gridLife[i] > 1 && rand() < 0.05 && y > 1 && gridId[i - w] === 0) {
                  const under = y < h - 1 ? gridId[i + w] : 0;
                  if (under === ID.sand || under === ID.wet_sand || under === ID.cactus) {
                    setCell(x, y - 1, ID.cactus, gridLife[i] - 1);
                    gridLife[i] = 1;
                  }
                } else if (gridLife[i] === 1 && y > 1 && gridId[i - w] === 0 && rand() < 0.015) {
                  setCell(x, y - 1, ID.flower);
                  gridLife[i] = 0;
                }
              } else if (id === ID.mushroom) {
                if (rand() < 0.016 && y > 0 && gridId[i - w] === 0) setCell(x, y - 1, ID.spore);
              } else if (id === ID.mold) {
                if (rand() < 0.1) {
                  const k = randInt(4);
                  const nx = x + DX4[k], ny = y + DY4[k];
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    const nid = gridId[ny * w + nx];
                    if (nid === ID.bread || nid === ID.cake || nid === ID.cheese || nid === ID.wood || nid === ID.paper || nid === ID.cloth) {
                      setCell(nx, ny, ID.mold);
                    }
                  }
                }
              } else if (id === ID.algae) {
                if (rand() < 0.03) {
                  const k = randInt(3);
                  const nx = x + DX4[k], ny = y + DY4[k];
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === ID.water) setCell(nx, ny, ID.algae);
                }
              } else if (id === ID.kelp) {
                if (gridLife[i] > 1 && rand() < 0.09 && y > 2) {
                  const above = gridId[i - w];
                  if (above === ID.water || above === ID.salt_water) {
                    const dx = rand() < 0.25 ? (rand() < 0.5 ? -1 : 1) : 0;
                    const nx = Math.max(0, Math.min(w - 1, x + dx));
                    const aid = gridId[(y - 1) * w + nx];
                    if (aid === ID.water || aid === ID.salt_water) {
                      setCell(nx, y - 1, ID.kelp, gridLife[i] - 1);
                      gridLife[i] = 1;
                    }
                  }
                }
              } else if (id === ID.coral) {
                if (gridLife[i] > 1 && rand() < 0.06) {
                  const k = randInt(5);
                  const nx = x + DX_CRYS[k], ny = y + DY_CRYS[k];
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    const nid = gridId[ny * w + nx];
                    if (nid === ID.salt_water || nid === ID.water) {
                      setCell(nx, ny, ID.coral, gridLife[i] - 1);
                      gridPal[ny * w + nx] = gridPal[i];
                      gridLife[i]--;
                    }
                  }
                }
              } else if (id === ID.crystal) {
                if (gridLife[i] > 1 && rand() < 0.09) {
                  const boosted = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.sunlight) || hasNeighbor(x, y, ID.fairy_dust);
                  if (boosted || rand() < 0.16) {
                    const k = randInt(5);
                    const nx = x + DX_CRYS[k], ny = y + DY_CRYS[k];
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h && (gridId[ny * w + nx] === 0 || gridId[ny * w + nx] === ID.water)) {
                      setCell(nx, ny, ID.crystal, gridLife[i] - 1);
                      gridPal[ny * w + nx] = gridPal[i];
                      gridLife[i]--;
                    }
                  }
                }
              } else if (id === ID.honeycomb) {
                if (gridTemp[i] > 30 && y < h - 1 && gridId[i + w] === 0 && rand() < 0.1) setCell(x, y + 1, ID.honey);
              } else if (id === ID.gasoline) {
                if (y > 0 && gridId[i - w] === 0 && rand() < 0.03) setCell(x, y - 1, ID.methane);
              } else if (id === ID.soda) {
                if (y > 0 && gridId[i - w] === 0 && rand() < 0.08) setCell(x, y - 1, ID.bubble);
              } else if (id === ID.foam) {
                if (gridLife[i] <= 8) clearCell(x, y);
                else gridLife[i] -= 8;
              } else if (id === ID.wine) {
                // Wine exposed to open air ages into Vinegar!
                if (hasNeighbor(x, y, 0) && rand() < 0.008) transformCell(i, ID.vinegar, true);
              } else if (id === ID.yeast) {
                if (rand() < 0.22) {
                  const k = randInt(4);
                  const nx = x + DX4[k], ny = y + DY4[k];
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    const nid = gridId[ny * w + nx];
                    if (nid === ID.dough && y > 0 && gridId[i - w] === 0) {
                      setCell(x, y - 1, ID.dough);
                      if (rand() < 0.4) transformCell(i, ID.co2, false);
                    } else if (nid === ID.sugar && hasNeighbor(x, y, ID.water)) {
                      transformCell(ny * w + nx, ID.alcohol, false);
                      transformCell(i, ID.co2, false);
                    }
                  }
                }
              } else if (id === ID.quicksand) {
                if (y > 0) {
                  const aboveI = i - w;
                  const aid = gridId[aboveI];
                  if (aid !== 0 && aid !== ID.quicksand && aid !== ID.human_head &&
                      (elState[aid] === STATE.CREATURE || (elState[aid] === STATE.POWDER && elDensity[aid] > 1.2)) && rand() < 0.45) {
                    swapCells(i, aboveI, x, y, x, y - 1);
                  }
                }
              } else if (id === ID.soap) {
                if (hasWind) {
                  const wx = getWindX(x, y), wy = getWindY(x, y);
                  if ((wx * wx + wy * wy) > 0.42 && y > 0 && gridId[i - w] === 0 && rand() < 0.35) setCell(x, y - 1, ID.bubble);
                }
              }
            }
          }
          if (!stillHas) chunkEco[cRow + cx] = 0;
        }
      }
    }

    // -----------------------------------------------------------------------
    // Living Person (`human` + `human_head`)
    // -----------------------------------------------------------------------
    function stepHuman(x, y, i) {
      const hasHead = y > 0 && gridId[i - w] === ID.human_head;
      const headI = hasHead ? i - w : -1;

      function moveHuman(tx, ty) {
        const ti = ty * w + tx;
        const tId = gridId[ti];
        const passT = tId === 0 || tId === ID.water || tId === ID.scaffold || (tId === ID.e_wall && gridCharge[ti] > 0);
        if (hasHead) {
          if (ty <= 0) return false;
          const thi = ti - w;
          const thId = gridId[thi];
          const passH = thi === i || thId === 0 || thId === ID.water || thId === ID.human_head || thId === ID.scaffold;
          if (!passH || (ti !== headI && !passT)) return false;

          const hPal = gridPal[headI], hTemp = gridTemp[headI];
          const bPal = gridPal[i], bTemp = gridTemp[i], bMeta = gridMeta[i], bVar = gridVar[i];
          const restoreB = (tId === ID.water || tId === ID.scaffold) ? tId : 0;
          const restoreH = (thId === ID.water || thId === ID.scaffold) ? thId : 0;

          clearCell(x, y);
          clearCell(x, y - 1);
          if (restoreB) setCell(x, y, restoreB);
          if (restoreH) setCell(x, y - 1, restoreH);

          gridId[ti] = ID.human;
          gridPal[ti] = bPal; gridTemp[ti] = bTemp; gridMeta[ti] = bMeta; gridVar[ti] = bVar;
          gridUpdated[ti] = stepStamp; wake(tx, ty);

          gridId[thi] = ID.human_head;
          gridPal[thi] = hPal; gridTemp[thi] = hTemp; gridMeta[thi] = bMeta;
          gridUpdated[thi] = stepStamp; wake(tx, ty - 1);
          return true;
        }
        if (tId === 0) { moveCell(i, ti, x, y, tx, ty); return true; }
        return false;
      }

      const hot = gridTemp[i] > 55 || hasNeighbor(x, y, ID.fire) || hasNeighbor(x, y, ID.lava) ||
        hasNeighbor(x, y, ID.acid) || hasNeighbor(x, y, ID.radiation) || hasNeighbor(x, y, ID.purple_fire);
      if (gridTemp[i] > 175) {
        if (hasHead) setCell(x, y - 1, ID.fire);
        setCell(x, y, ID.fire);
        return true;
      }

      for (let k = 0; k < 4; k++) {
        const fx = x + DX4[k], fy = y + DY4[k];
        if (fx >= 0 && fx < w && fy >= 0 && fy < h && elEdible[gridId[fy * w + fx]] && rand() < 0.08) {
          const spicy = gridId[fy * w + fx] === ID.pepper;
          clearCell(fx, fy);
          spawnFxParticle(x, y - 1, 0, -1.1, spicy ? 255 : 250, spicy ? 92 : 218, spicy ? 64 : 118, 16, 2.5);
          Audio.playPop(true);
          if (spicy && y > 3) moveHuman(x, y - 2);
          break;
        }
      }

      const inWater = hasNeighbor(x, y, ID.water) || (hasHead && hasNeighbor(x, y - 1, ID.water));
      if (inWater) {
        if (rand() < 0.45 && y > 1 && moveHuman(x, y - 1)) return true;
        const dir = gridMeta[i] === 2 ? -1 : 1;
        if (x + dir >= 0 && x + dir < w && moveHuman(x + dir, y)) return true;
        gridMeta[i] = dir === 1 ? 2 : 1;
        return true;
      }

      if (zeroG) {
        if (rand() < 0.14) {
          const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
          if (nx >= 0 && nx < w && ny > 0 && ny < h) moveHuman(nx, ny);
        }
        return true;
      }

      if (y < h - 1 && gridId[i + w] === 0) { moveHuman(x, y + 1); return true; }

      if (!hot && rand() < 0.62) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < (hot ? 0.14 : 0.035)) dir = -dir;
      gridMeta[i] = dir === 1 ? 1 : 2;

      const nx = x + dir;
      if (nx >= 0 && nx < w) {
        if (moveHuman(nx, y)) return true;
        if (y > 1 && moveHuman(nx, y - 1)) return true;
      }
      gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    }

    // -----------------------------------------------------------------------
    // O(1) SPECIAL HANDLER DISPATCH TABLE (Zero 80-if chain overhead!)
    // -----------------------------------------------------------------------
    const specialFn = new Array(N_ELEMS);

    // Fire / Blue Fire / Purple Fire / Cold Fire
    function fnFire(x, y, i, id) {
      const isCold = id === ID.cold_fire;
      const isBlue = id === ID.blue_fire;
      const isPurple = id === ID.purple_fire;
      if (gridLife[i] <= 1) {
        if (!isCold && rand() < (isBlue ? 0.12 : 0.28)) setCell(x, y, ID.smoke);
        else if (isCold && rand() < 0.22) setCell(x, y, ID.mist);
        else clearCell(x, y);
        return true;
      }
      gridLife[i]--;
      gridTemp[i] = isCold ? Math.min(gridTemp[i], -125) : Math.max(gridTemp[i], isBlue ? 1050 : (isPurple ? 920 : 540));
      if (!isCold && rand() < 0.006) Audio.playCrackle();

      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid === 0) continue;

        if (isCold) {
          gridTemp[ni] -= 32;
          wake(nx, ny);
          if (nid === ID.fire || nid === ID.blue_fire || nid === ID.purple_fire) { clearCell(nx, ny); clearCell(x, y); return true; }
          continue;
        }

        gridTemp[ni] += isBlue ? 48 : 24;
        wake(nx, ny);

        // Oxygen feeds fire into super-hot roaring blue flames!
        if (nid === ID.oxygen) {
          clearCell(nx, ny);
          setCell(x, y, ID.blue_fire);
          gridLife[i] = 36;
          return true;
        }
        if (nid === ID.liquid_oxygen) {
          clearCell(nx, ny);
          explode(nx, ny, 7, { heat: 1600, color: [132, 208, 255] });
          return true;
        }
        if (nid === ID.hydrogen) { explode(nx, ny, 10, { heat: 1350, color: [152, 208, 255] }); return true; }
        if (nid === ID.propane) { explode(nx, ny, 9, { heat: 1200, color: [156, 212, 255] }); return true; }
        if (nid === ID.gasoline) { explode(nx, ny, 7, { heat: 1100, color: [255, 178, 72] }); return true; }
        if (nid === ID.sawdust && ny > 0 && gridId[ni - w] === 0 && rand() < 0.35) {
          // Airborne sawdust dust explosion!
          explode(nx, ny, 6, { heat: 950, color: [255, 186, 86] });
          return true;
        }
        if (nid === ID.thermite) { gridTemp[ni] = 2400; continue; }
        if (elFuse[nid]) { gridTemp[ni] = Math.max(gridTemp[ni], 260); continue; }

        const flam = elFlammable[nid];
        // Open fuel surfaces take light readily.
        if (flam > 0 && rand() < flam * (elPoolFuel[nid] ? 0.45 : (isBlue ? 0.22 : 0.14))) {
          if (nid === ID.tnt) { explode(nx, ny, 15); return true; }
          if (nid === ID.bomb) { explode(nx, ny, 11); return true; }
          if (nid === ID.cluster_bomb) { detonateCluster(nx, ny); return true; }
          if (nid === ID.thermobaric) { detonateThermobaric(nx, ny); return true; }
          if (nid === ID.flashbang) { clearCell(nx, ny); detonateFlashbang(nx, ny); return true; }
          if (nid === ID.smoke_bomb) { gridMeta[ni] = 1; gridLife[ni] = 95; continue; }
          if (nid === ID.nuke) { detonateNuke(nx, ny); return true; }
          if (nid === ID.nitro) { explode(nx, ny, 16, { heat: 1200 }); return true; }
          if (nid === ID.gunpowder) { explode(nx, ny, 5, { heat: 700 }); return true; }
          if (nid === ID.methane) { explode(nx, ny, 8, { heat: 850 }); return true; }
          if (nid === ID.firework) { gridMeta[ni] = 1; gridTemp[ni] = 300; continue; }
          if (nid === ID.sparkler) { gridMeta[ni] = 1; continue; }
          if (elPoolFuel[nid]) { kindle(ni); continue; }
          setCell(nx, ny, elBurnIntoId[nid] || id);
          gridTemp[ni] = isBlue ? 950 : 480;
        }
      }

      // A flame licking fuel clings to it for a while instead of floating away.
      if (!isCold && rand() < 0.93 && touchesFuel(x, y)) return true;

      const wx = getWindX(x, y);
      const dx = (wx > 0.2 || wx < -0.2) && rand() < Math.min(0.88, Math.abs(wx) * 0.45)
        ? (wx > 0 ? 1 : -1) : (randInt(3) - 1);
      const ny = y - 1;
      const nx = x + dx;
      if (nx >= 0 && nx < w && ny >= 0 && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      else if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) moveCell(i, y * w + nx, x, y, nx, y);
      return true;
    }
    function isAir(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return false;
      const st = elState[gridId[y * w + x]];
      return st === STATE.EMPTY || st === STATE.GAS || st === STATE.ENERGY;
    }

    // Air reaches a cell directly or through one loose layer of ash.
    function touchesAir(x, y) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (isAir(nx, ny)) return true;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === ID.ash && isAir(nx + DX4[k], ny + DY4[k])) return true;
      }
      return false;
    }

    function touchesFuel(x, y) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && elFlammable[gridId[ny * w + nx]] > 0) return true;
      }
      return false;
    }

    function kindle(i) {
      if (gridLife[i] > 0) return;
      gridLife[i] = 70 + randInt(90);
      gridTemp[i] = 420;
    }

    function fnPoolFuel(x, y, i, id) {
      if (gridLife[i] > 0) {
        const above = y > 0 ? gridId[i - w] : ID.wall;
        const open = above === 0 || elState[above] === STATE.GAS || elState[above] === STATE.ENERGY;
        if (!open || gridTemp[i] < 150) {
          // Smothered, covered or cooled down: the flame goes out.
          gridLife[i] = 0;
          if (gridTemp[i] > 150) gridTemp[i] = 150;
        } else {
          gridTemp[i] = 420;
          wake(x, y);
          if (above === 0 && rand() < 0.3) {
            setCell(x, y - 1, ID.fire);
            gridLife[i - w] = 8 + randInt(14);
          }
          for (let dir = -1; dir <= 1; dir += 2) {
            const nx = x + dir;
            if (nx >= 0 && nx < w && gridId[y * w + nx] === id && rand() < 0.09) kindle(y * w + nx);
          }
          if (--gridLife[i] === 0) {
            setCell(x, y, rand() < 0.5 ? ID.smoke : ID.fire);
            return true;
          }
        }
      }
      stepLiquid(x, y, i, id);
      return true;
    }
    for (const key of POOL_FUELS) specialFn[ID[key]] = fnPoolFuel;

    specialFn[ID.fire] = fnFire;
    specialFn[ID.blue_fire] = fnFire;
    specialFn[ID.purple_fire] = fnFire;
    specialFn[ID.cold_fire] = fnFire;

    specialFn[ID.torch] = function (x, y, i) {
      gridTemp[i] = 195;
      if (y > 0 && gridId[i - w] === 0 && rand() < 0.3) {
        setCell(x, y - 1, ID.fire);
        gridLife[i - w] = 8 + randInt(9);
        gridTemp[i - w] = 320;
      }
      return true;
    };

    specialFn[ID.sparkler] = function (x, y, i) {
      if (gridMeta[i] === 1 || gridTemp[i] >= 170 || gridCharge[i] > 0) {
        gridMeta[i] = 1;
        gridTemp[i] = 480;
        if (rand() < 0.35) {
          const ang = rand() * Math.PI * 2;
          spawnFxParticle(x, y, Math.cos(ang) * 2.4, Math.sin(ang) * 2.4 - 0.6, 255, 224, 128, 14, 2.5);
          Audio.playCrackle();
        }
        // Ignite touching sparklers slowly
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === ID.sparkler && rand() < 0.06) {
            gridMeta[ny * w + nx] = 1;
          }
        }
        if (rand() < 0.04) clearCell(x, y);
      }
      return true;
    };

    specialFn[ID.ember] = function (x, y, i, id) {
      gridTemp[i] = Math.max(gridTemp[i], 380);
      if (gridLife[i] <= 1) { setCell(x, y, rand() < 0.65 ? ID.ash : ID.charcoal); return true; }
      gridLife[i]--;
      // Fire needs air: a buried ember smothers.
      if (rand() < 0.04 && !touchesAir(x, y)) {
        setCell(x, y, ID.charcoal);
        gridTemp[i] = 30;
        return true;
      }
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (elFuse[nid]) { gridTemp[ni] = Math.max(gridTemp[ni], 260); }
        else if (nid === ID.fuse && rand() < 0.35) { setCell(nx, ny, ID.ember); gridLife[ni] = 18; }
        else if (nid === ID.tnt) { explode(nx, ny, 15); return true; }
        else if (nid === ID.bomb) { explode(nx, ny, 11); return true; }
        else if (nid === ID.nitro) { explode(nx, ny, 16); return true; }
        else if (nid === ID.gunpowder && rand() < 0.45) { explode(nx, ny, 5, { heat: 720 }); return true; }
        else if (nid === ID.methane && rand() < 0.5) { explode(nx, ny, 8, { heat: 850 }); return true; }
        else if (nid === ID.hydrogen && rand() < 0.6) { explode(nx, ny, 10, { color: [152, 208, 255] }); return true; }
        // Glowing embers pass the fire on to neighbouring fuel.
        else if (elFlammable[nid] > 0 && elBurnIntoId[nid] === ID.ember && rand() < elFlammable[nid] * 0.08) {
          setCell(nx, ny, ID.ember);
        } else if (elIsWaterLike[nid]) {
          // Water douses an ember with a hiss.
          if (rand() < 0.5) setCell(nx, ny, ID.steam);
          setCell(x, y, ID.charcoal);
          gridTemp[i] = 30;
          Audio.playSizzle();
          return true;
        }
      }
      if (rand() < 0.09 && y > 0 && gridId[i - w] === 0) {
        setCell(x, y - 1, ID.fire);
        gridLife[i - w] = 10 + randInt(12);
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // Chemistry Specials: Thermite, Sodium, Potassium, Magnesium, Quicklime, Phosphorus, Mentos, Cooking Oil, Water Electrolysis
    specialFn[ID.thermite] = function (x, y, i, id) {
      if (gridTemp[i] >= 420 || gridCharge[i] > 0) {
        gridTemp[i] = 2500;
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4_D[k], ny = y + DY4_D[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid !== 0 && elBlastResist[nid] < 0.99) {
            gridTemp[ni] += 420;
            wake(nx, ny);
            if ((nid === ID.iron || nid === ID.steel || nid === ID.copper || nid === ID.rock || nid === ID.concrete) && rand() < 0.22) {
              setCell(nx, ny, ID.molten_metal); gridTemp[ni] = 2200;
            }
          }
        }
        if (rand() < 0.35) spawnFxParticle(x, y, (rand() - 0.5) * 2.2, -1.6 - rand() * 1.4, 255, 236, 178, 12, 2.5);
        if (rand() < 0.14) { setCell(x, y, ID.molten_metal); gridTemp[i] = 2300; return true; }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.sodium] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid === ID.water || nid === ID.salt_water || nid === ID.heavy_water || nid === ID.ice || nid === ID.snow) {
          clearCell(x, y);
          explode(x, y, 7, { heat: 1200, color: [255, 224, 118] });
          return true;
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.potassium] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid === ID.water || nid === ID.salt_water || nid === ID.heavy_water || nid === ID.ice || nid === ID.snow) {
          clearCell(x, y);
          explode(x, y, 10, { heat: 1450, color: [224, 132, 255], fireId: ID.purple_fire });
          notifyDiscover(ID.purple_fire);
          return true;
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.magnesium] = function (x, y, i, id) {
      if (gridTemp[i] >= 340 || gridCharge[i] > 0) {
        gridTemp[i] = 2200;
        spawnFxParticle(x, y, (rand() - 0.5) * 3.2, -1.5 - rand() * 2.2, 255, 255, 245, 14, 3);
        if (rand() < 0.08) Audio.playCrackle();
        // Burns even underwater! Water splits into hydrogen + blinding light!
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          gridTemp[ni] += 180;
          if (gridId[ni] === ID.water && rand() < 0.16) setCell(nx, ny, ID.hydrogen);
          else if (gridId[ni] === ID.magnesium && rand() < 0.35) gridTemp[ni] = 1200;
        }
        if (rand() < 0.09) { setCell(x, y, ID.ash); return true; }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.quicklime] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (gridId[ni] === ID.water || gridId[ni] === ID.salt_water) {
          gridTemp[i] = 290;
          gridTemp[ni] = 190;
          setCell(nx, ny, ID.steam);
          setCell(x, y, ID.clay);
          Audio.playSizzle();
          return true;
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.phosphorus] = function (x, y, i, id) {
      if (hasNeighbor(x, y, 0) && rand() < 0.045) {
        gridTemp[i] = 650;
        if (y > 0 && gridId[i - w] === 0) setCell(x, y - 1, rand() < 0.5 ? ID.fire : ID.smoke);
        if (rand() < 0.25) { setCell(x, y, ID.ember); return true; }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // MENTOS + SODA = EPIC FOAMING GEYSER!!
    specialFn[ID.mentos] = function (x, y, i, id) {
      let hitSoda = false;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (gridId[ni] === ID.soda && airRoom()) {
          hitSoda = true;
          clearCell(nx, ny);
          const jetId = rand() < 0.65 ? ID.foam : ID.soda;
          spawnFlyingCell(nx, Math.max(1, ny - 1), (rand() - 0.5) * 1.4, -3.8 - rand() * 3.2, jetId, 20, 0, 0, 260, 0);
          notifyDiscover(ID.foam);
        }
      }
      if (hitSoda) {
        if (Audio.playFizz) Audio.playFizz();
        else Audio.playSizzle();
        addWind(x, y - 2, (rand() - 0.5) * 0.8, -3.5, 8, true);
        if (rand() < 0.08) { transformCell(i, ID.foam, false); return true; }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // COOKING OIL: Deep-frying + REAL Grease Fire Explosion when hitting Water!
    specialFn[ID.cooking_oil] = function (x, y, i, id) {
      const t = gridTemp[i];
      if (t > 130) {
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid === ID.potato && rand() < 0.14) { transformCell(ni, ID.fries, true); Audio.playSizzle(); }
          else if (nid === ID.dough && rand() < 0.14) { transformCell(ni, ID.donut, true); Audio.playSizzle(); }
          else if (nid === ID.egg && rand() < 0.18) { transformCell(ni, ID.fried_egg, true); Audio.playSizzle(); }
          else if (nid === ID.meat && rand() < 0.14) { transformCell(ni, ID.cooked_meat, true); Audio.playSizzle(); }
          else if (nid === ID.bacon && rand() < 0.16) { transformCell(ni, ID.cooked_bacon, true); Audio.playSizzle(); }
          else if (t > 240 && (nid === ID.water || nid === ID.ice || nid === ID.snow)) {
            // GREASE FIRE STEAM-FLASH ERUPTION!!
            clearCell(nx, ny);
            clearCell(x, y);
            explode(x, y, 8, { heat: 1150, color: [255, 168, 52] });
            for (let f = 0; f < 5; f++) {
              spawnFlyingCell(x, Math.max(1, y - 1), (rand() - 0.5) * 3.5, -2.5 - rand() * 2.5, ID.fire, 700, 0, 0, 32, 0);
            }
            return true;
          }
        }
      }
      return fnPoolFuel(x, y, i, id);
    };

    // Water & Salt Water Electrolysis (Electricity splits water into H2 + O2!)
    // Gas forms only where current enters the water: at a live electrode, a
    // battery or a spark. A lightning strike charges a sea without boiling it off.
    function atElectrode(x, y) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx, nid = gridId[ni];
        if (nid === ID.battery || nid === ID.spark) return true;
        if (elState[nid] === STATE.SOLID && elConduct[nid] > 0 && gridCharge[ni] > 0) return true;
      }
      return false;
    }

    function fnWaterElectrolysis(x, y, i, id) {
      if (gridCharge[i] >= 3 && atElectrode(x, y)) {
        const rate = id === ID.salt_water ? 0.08 : 0.038;
        if (rand() < rate) {
          const outGas = rand() < 0.66 ? ID.hydrogen : ID.oxygen;
          transformCell(i, outGas, false);
          if (Audio.playFizz) Audio.playFizz();
          return true;
        }
      }
      stepLiquid(x, y, i, id);
      return true;
    }
    specialFn[ID.water] = fnWaterElectrolysis;
    specialFn[ID.salt_water] = fnWaterElectrolysis;

    // Primordial Soup: sparks/electricity spawn life!
    specialFn[ID.primordial_soup] = function (x, y, i, id) {
      if (gridCharge[i] > 0 && rand() < 0.12) {
        const lifeChoices = [ID.algae, ID.bacteria, ID.worm, ID.fish, ID.seed, ID.jellyfish];
        transformCell(i, lifeChoices[randInt(lifeChoices.length)], false);
        notifyDiscover(ID.algae);
        spawnFxParticle(x, y, 0, -1, 134, 248, 188, 16, 2.5);
        return true;
      }
      stepLiquid(x, y, i, id);
      return true;
    };

    specialFn[ID.dry_ice] = function (x, y, i) {
      gridTemp[i] = Math.min(gridTemp[i], -78);
      if (rand() < 0.04) {
        const k = randInt(4);
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          if (gridId[ni] === 0) { setCell(nx, ny, ID.co2); gridTemp[ni] = -20; }
          else { gridTemp[ni] -= 14; wake(nx, ny); }
        }
        if (rand() < 0.025) { setCell(x, y, ID.co2); return true; }
      }
      return true;
    };

    // Short-lived & reactive gases
    function fnGasLifetime(x, y, i, id) {
      if (id === ID.star_dust) {
        gridLife[i] = (gridLife[i] + 1) % 120;
        if (rand() < 0.25) stepGas(x, y, i, id);
        return true;
      }
      if (id === ID.neon_gas) {
        if (gridCharge[i] > 0) gridLife[i] = 20;
        else if (gridLife[i] > 0) gridLife[i]--;
        stepGas(x, y, i, id);
        return true;
      }
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;

      if ((id === ID.poison_gas || id === ID.chlorine) && rand() < 0.06) {
        const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (nid === ID.grass || nid === ID.leaf || nid === ID.flower || nid === ID.moss) setCell(nx, ny, ID.ash);
        }
      }
      if (id === ID.spore && y < h - 1) {
        const below = gridId[i + w];
        if ((below === ID.dirt || below === ID.wood || below === ID.mud) && rand() < 0.14) {
          setCell(x, y, ID.mushroom); return true;
        }
      }
      if (id === ID.aurora) {
        if (rand() < 0.4) {
          const nx = x + (rand() < 0.65 ? 1 : -1);
          const ny = y + (y > h * 0.35 ? -1 : (rand() < 0.2 ? (rand() < 0.5 ? -1 : 1) : 0));
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
        }
        return true;
      }
      stepGas(x, y, i, id);
      return true;
    }
    [ID.smoke, ID.mist, ID.fog, ID.poison_gas, ID.chlorine, ID.co2, ID.hydrogen, ID.helium,
     ID.oxygen, ID.propane, ID.neon_gas, ID.rainbow, ID.aurora, ID.spore, ID.star_dust].forEach(gid => {
      specialFn[gid] = fnGasLifetime;
    });

    specialFn[ID.tornado] = function (x, y, i) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      const dir = gridMeta[i] === 2 ? -1 : 1;
      if ((tickCount + x) % 2 === 0) {
        addWind(x, y, dir * 2.8, -3.4, 14, false);
        addWind(x - 6, y, 2.6, -2.2, 10, true);
        addWind(x + 6, y, -2.6, -2.2, 10, true);
      }
      for (let s = 0; s < 5; s++) {
        const rx = randInt(17) - 8, ry = randInt(17) - 8;
        const px = x + rx, py = y + ry;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const pi = py * w + px;
        const pid = gridId[pi];
        if (pid !== 0 && pid !== ID.tornado && (elState[pid] === STATE.POWDER || elState[pid] === STATE.LIQUID) && rand() < 0.22 && airRoom()) {
          const tmp = gridTemp[pi], pal = gridPal[pi], v = gridVar[pi];
          clearCell(px, py);
          spawnFlyingCell(px, py, -rx * 0.35 + dir * 1.4, -2.2 - rand() * 1.4, pid, tmp, pal, v, 0, 0);
        }
      }
      if (rand() < 0.22) {
        const nx = x + dir;
        if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) moveCell(i, y * w + nx, x, y, nx, y);
        else gridMeta[i] = dir === 1 ? 2 : 1;
      }
      return true;
    };

    specialFn[ID.bubble] = function (x, y, i, id) {
      if (gridLife[i] <= 1 || gridTemp[i] > 55) {
        clearCell(x, y);
        if (gridTemp[i] > 55) Audio.playPop(true);
        return true;
      }
      gridLife[i]--;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid === ID.fire || nid === ID.lava || nid === ID.cactus || nid === ID.crystal || nid === ID.iron) {
          clearCell(x, y); Audio.playPop(true); return true;
        }
      }
      stepGas(x, y, i, id);
      return true;
    };

    specialFn[ID.balloon] = function (x, y, i) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid === ID.fire || nid === ID.lava || nid === ID.cactus || nid === ID.crystal ||
            nid === ID.laser_beam || nid === ID.spark || nid === ID.iron) {
          const pal = elPalettes[ID.balloon];
          const col = pal[gridPal[i] % pal.length];
          clearCell(x, y); Audio.playPop(true);
          for (let p = 0; p < 7; p++) {
            const ang = rand() * Math.PI * 2;
            spawnFxParticle(x, y, Math.cos(ang) * 1.8, Math.sin(ang) * 1.8, col[0], col[1], col[2], 14, 2.5);
          }
          return true;
        }
      }
      const wx = getWindX(x, y);
      const dx = (wx > 0.25 || wx < -0.25) ? (wx > 0 ? 1 : -1) : (rand() < 0.28 ? (rand() < 0.5 ? -1 : 1) : 0);
      const dy = zeroG ? (rand() < 0.12 ? (rand() < 0.5 ? -1 : 1) : 0) : (rand() < 0.65 ? -1 : 0);
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      return true;
    };

    function fnCloud(x, y, i, id) {
      const wx = getWindX(x, y);
      const driftForce = (wx > 0.15 || wx < -0.15) ? wx * 0.45 : 0.15;
      if (rand() < Math.min(0.88, Math.abs(driftForce))) {
        const nx = x + (driftForce >= 0 ? 1 : -1);
        if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) { moveCell(i, y * w + nx, x, y, nx, y); return true; }
        else if (nx >= w && gridId[y * w] === 0) { moveCell(i, y * w, x, y, 0, y); return true; }
        else if (nx < 0 && gridId[y * w + w - 1] === 0) { moveCell(i, y * w + w - 1, x, y, w - 1, y); return true; }
      }
      if (id === ID.cloud && y < h - 1 && gridId[i + w] === ID.steam) {
        clearCell(x, y + 1); setCell(x, y, ID.rain_cloud); return true;
      }
      if (y < h - 1 && gridId[i + w] === 0) {
        if (id === ID.cloud && rand() < 0.0016) setCell(x, y + 1, ID.water);
        else if (id === ID.rain_cloud && rand() < 0.015) setCell(x, y + 1, ID.water);
        else if (id === ID.snow_cloud && rand() < 0.013) setCell(x, y + 1, ID.snow);
        else if (id === ID.acid_cloud && rand() < 0.012) setCell(x, y + 1, ID.acid);
        else if (id === ID.ash_cloud && rand() < 0.014) setCell(x, y + 1, rand() < 0.14 ? ID.ember : ID.ash);
        else if (id === ID.hail_cloud && rand() < 0.009) spawnFlyingCell(x, y + 1, (rand() - 0.5) * 0.6 + wx * 0.3, 2.2, ID.ice_chunk, -12, 0, 0, 0, 0);
        else if (id === ID.storm_cloud) {
          if (rand() < 0.022) setCell(x, y + 1, ID.water);
          else if (rand() < 0.00055) strikeLightning(x, y + 1);
        }
      }
      return true;
    }
    [ID.cloud, ID.rain_cloud, ID.storm_cloud, ID.snow_cloud, ID.acid_cloud, ID.ash_cloud, ID.hail_cloud].forEach(cid => {
      specialFn[cid] = fnCloud;
    });

    specialFn[ID.steam] = function (x, y, i, id) {
      if (y <= 3) {
        if (rand() < 0.04) setCell(x, y, ID.cloud);
        else if (rand() < 0.18) clearCell(x, y);
        return true;
      }
      stepGas(x, y, i, id);
      return true;
    };

    specialFn[ID.sunlight] = function (x, y, i) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      const ny = y + 1, nx = x + (rand() < 0.25 ? 1 : 0);
      if (nx < w && ny < h) {
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid === 0) moveCell(i, ni, x, y, nx, ny);
        else if (nid === ID.solar_panel) { gridCharge[ni] = 4; wake(nx, ny); clearCell(x, y); }
        else if (nid === ID.water || nid === ID.mist) transformCell(i, ID.rainbow, false);
        else if (nid === ID.seed) { setCell(nx, ny, rand() < 0.4 ? ID.flower : ID.grass); clearCell(x, y); }
        else if (nid === ID.glass || nid === ID.stained_glass || nid === ID.reinforced_glass || nid === ID.diamond) {
          if (ny + 1 < h && gridId[(ny + 1) * w + nx] === 0) moveCell(i, (ny + 1) * w + nx, x, y, nx, ny + 1);
        } else {
          gridTemp[ni] = Math.min(85, gridTemp[ni] + 1.5); wake(nx, ny); clearCell(x, y);
        }
      } else clearCell(x, y);
      return true;
    };

    specialFn[ID.spark] = function (x, y, i) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid === 0) continue;
        if (elConduct[nid] > 0 && gridCharge[ni] === 0) { gridCharge[ni] = 4; wake(nx, ny); }
        else if (nid === ID.methane || nid === ID.gunpowder || nid === ID.gasoline || nid === ID.propane) { explode(nx, ny, 7); return true; }
        else if (nid === ID.hydrogen) { explode(nx, ny, 10, { color: [152, 208, 255] }); return true; }
        else if (nid === ID.tnt) { explode(nx, ny, 15); return true; }
        else if (nid === ID.c4) { explode(nx, ny, 20); return true; }
        else if (nid === ID.nitro) { explode(nx, ny, 16); return true; }
        else if (nid === ID.bomb) { explode(nx, ny, 11); return true; }
        else if (nid === ID.flashbang) { clearCell(nx, ny); detonateFlashbang(nx, ny); return true; }
        else if (nid === ID.nuke) { detonateNuke(nx, ny); return true; }
      }
      const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      return true;
    };

    specialFn[ID.plasma] = function (x, y, i, id) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      gridTemp[i] = 2400;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid !== 0 && elBlastResist[nid] < 0.95) {
          gridTemp[ni] += 260; wake(nx, ny);
          if (rand() < 0.14) setCell(nx, ny, ID.fire);
        }
      }
      stepGas(x, y, i, id);
      return true;
    };

    specialFn[ID.fireball] = function (x, y, i) {
      const dirX = gridMeta[i] === 2 ? -1 : 1;
      const nx = x + dirX, ny = y + (gridLife[i] < 100 && rand() < 0.35 ? 1 : 0);
      gridLife[i]--;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h || gridLife[i] <= 0) { clearCell(x, y); return true; }
      const nid = gridId[ny * w + nx];
      if (nid === 0 || elState[nid] === STATE.GAS || nid === ID.fire) {
        moveCell(i, ny * w + nx, x, y, nx, ny);
        setCell(x, y, ID.fire);
        spawnFxParticle(x, y, -dirX * 0.6, -0.5, 255, 168, 72, 10, 3);
      } else {
        clearCell(x, y);
        explode(x, y, 8, { heat: 1200, color: [255, 146, 56] });
      }
      return true;
    };

    specialFn[ID.tungsten] = function (x, y, i) {
      if (gridCharge[i] > 0) {
        gridTemp[i] = Math.min(2600, gridTemp[i] + 120);
        gridLife[i] = 22;
      } else if (gridLife[i] > 0) {
        gridLife[i]--;
      }
      return true;
    };

    specialFn[ID.tesla] = function (x, y, i) {
      if ((tickCount + x + y) % 14 === 0) {
        const range = gridCharge[i] > 0 ? 26 : 18;
        for (let tries = 0; tries < 10; tries++) {
          const tx = x + randInt(range * 2 + 1) - range;
          const ty = y + randInt(range * 2 + 1) - range;
          if (tx < 0 || tx >= w || ty < 0 || ty >= h || (tx === x && ty === y)) continue;
          const ti = ty * w + tx;
          const tid = gridId[ti];
          if (tid !== 0 && elConduct[tid] > 0.35 && tid !== ID.tesla) {
            gridCharge[ti] = 4; wake(tx, ty);
            for (let s = 1; s < 8; s++) {
              const u = s / 8;
              spawnFxParticle(x + (tx - x) * u + (rand() - 0.5) * 1.6, y + (ty - y) * u + (rand() - 0.5) * 1.6, 0, 0, 178, 224, 255, 6, 2.5);
            }
            Audio.playZap(false);
            break;
          }
        }
      }
      return true;
    };

    specialFn[ID.solar_panel] = function (x, y, i) {
      if ((tickCount + x) % 12 === 0 && viewMode !== VIEW_NIGHT) {
        let lit = hasNeighbor(x, y, ID.sunlight) || hasNeighbor(x, y, ID.lamp) || hasNeighbor(x, y, ID.fire);
        if (!lit) {
          lit = true;
          for (let sy = y - 1; sy >= 0; sy -= 3) {
            const sid = gridId[sy * w + x];
            if (sid !== 0 && sid !== ID.glass && sid !== ID.stained_glass && sid !== ID.reinforced_glass && elState[sid] !== STATE.GAS) {
              lit = false; break;
            }
          }
        }
        if (lit) { gridCharge[i] = 4; gridLife[i] = 18; }
      } else if (gridLife[i] > 0) gridLife[i]--;
      return true;
    };

    specialFn[ID.microwave] = function (x, y, i) {
      if ((gridCharge[i] > 0 || tickCount % 4 === 0) && tickCount % 2 === 0) {
        for (let step = 1; step < 36 && x + step < w; step++) {
          const bx = x + step;
          const bi = y * w + bx;
          const bid = gridId[bi];
          if (bid === 0 || bid === ID.glass || bid === ID.plastic || elState[bid] === STATE.GAS) continue;
          if (elConduct[bid] > 0.7) {
            if (rand() < 0.25 && bx > 0 && gridId[bi - 1] === 0) setCell(bx - 1, y, ID.spark);
            break;
          }
          if (bid === ID.water || elEdible[bid] || bid === ID.popcorn_kernel) {
            gridTemp[bi] += 18; wake(bx, y);
            if (rand() < 0.15) spawnFxParticle(bx, y, 0, -0.5, 224, 152, 255, 8, 2);
          } else break;
        }
      }
      return true;
    };

    specialFn[ID.acid] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4_D[k], ny = y + DY4_D[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid !== 0 && !elAcidResist[nid] && nid !== ID.oxidized_copper && nid !== ID.limestone &&
            nid !== ID.bleach && nid !== ID.lye && nid !== ID.ammonia && nid !== ID.baking_soda && nid !== ID.zinc && rand() < 0.085) {
          setCell(nx, ny, rand() < 0.45 ? ID.poison_gas : 0);
          if (rand() < 0.65) { clearCell(x, y); Audio.playSizzle(); return true; }
          Audio.playSizzle();
          break;
        }
      }
      stepLiquid(x, y, i, id);
      return true;
    };

    function fnCryoLiquid(x, y, i, id) {
      const targetT = id === ID.liquid_helium ? -265 : (id === ID.liquid_nitrogen ? -175 : -160);
      gridTemp[i] = Math.min(gridTemp[i], targetT);
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (gridId[ni] !== 0) { gridTemp[ni] -= (id === ID.liquid_helium ? 45 : 30); wake(nx, ny); }
      }
      if (rand() < 0.009) { setCell(x, y, id === ID.liquid_helium ? ID.helium : (id === ID.liquid_oxygen ? ID.oxygen : ID.mist)); return true; }
      stepLiquid(x, y, i, id);
      return true;
    }
    specialFn[ID.liquid_nitrogen] = fnCryoLiquid;
    specialFn[ID.liquid_oxygen] = fnCryoLiquid;
    specialFn[ID.liquid_helium] = fnCryoLiquid;

    specialFn[ID.popcorn_kernel] = function (x, y, i, id) {
      if (gridTemp[i] >= 132 && airRoom()) {
        Audio.playPop(true);
        clearCell(x, y);
        spawnFlyingCell(x, y - 1, (rand() - 0.5) * 2.2, -2.6 - rand() * 1.6, ID.popcorn, 95, randInt(3), 0, 0, 0);
        spawnFxParticle(x, y, (rand() - 0.5) * 1.5, -2.4, 250, 240, 200, 12, 2.5);
        notifyDiscover(ID.popcorn);
        return true;
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // Seeds, Saplings, Carnivorous Plant
    function fnSeed(x, y, i, id) {
      if (y < h - 1) {
        const below = gridId[i + w];
        if (below === ID.dirt || below === ID.mud || below === ID.moss || below === ID.grass) {
          const wet = below === ID.mud || hasNeighbor(x, y, ID.water);
          const fed = hasNeighbor(x, y, ID.fertilizer);
          if (rand() < (fed ? 0.25 : (wet ? 0.09 : 0.01))) {
            setCell(x, y, id === ID.pollen || rand() < 0.32 ? ID.flower : ID.grass);
            return true;
          }
        }
      }
      stepPowder(x, y, i, id);
      return true;
    }
    specialFn[ID.seed] = fnSeed;
    specialFn[ID.pollen] = fnSeed;

    specialFn[ID.life_seed] = function (x, y, i, id) {
      if (y < h - 1 && gridId[i + w] !== 0) {
        setCell(x, y, ID.sapling);
        for (let dx = -6; dx <= 6; dx++) {
          const gx = x + dx;
          if (gx < 0 || gx >= w) continue;
          if (gridId[y * w + gx] === 0 && rand() < 0.6) setCell(gx, y, rand() < 0.45 ? ID.flower : ID.grass);
          if (y > 4 && gridId[(y - 4) * w + gx] === 0 && rand() < 0.14) setCell(gx, y - 4, rand() < 0.5 ? ID.firefly : ID.butterfly);
        }
        Audio.playChime();
        return true;
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.sapling] = function (x, y, i, id) {
      const dirMode = gridMeta[i];
      if (dirMode === 0) {
        const below = y < h - 1 ? gridId[i + w] : 0;
        if (below === ID.dirt || below === ID.mud || below === ID.grass || below === ID.moss) gridMeta[i] = 1;
        else { stepPowder(x, y, i, id); return true; }
      }
      const budget = gridLife[i];
      if (budget <= 1) {
        setCell(x, y, ID.leaf);
        const rad = 3 + randInt(2);
        for (let dy = -rad; dy <= 1; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            if (dx * dx + dy * dy > rad * rad + 1) continue;
            const lx = x + dx, ly = y + dy;
            if (lx >= 0 && lx < w && ly >= 0 && ly < h && gridId[ly * w + lx] === 0 && rand() < 0.84) setCell(lx, ly, ID.leaf);
          }
        }
        if (y + 2 < h && gridId[(y + 2) * w + x] === 0 && rand() < 0.45) setCell(x, y + 2, ID.berry);
        return true;
      }
      if (rand() < 0.16) {
        let dx = 0;
        if (dirMode === 2) dx = rand() < 0.65 ? -1 : 0;
        else if (dirMode === 3) dx = rand() < 0.65 ? 1 : 0;
        else if (rand() < 0.24) dx = rand() < 0.5 ? -1 : 1;

        const nx = x + dx, ny = y - 1;
        setCell(x, y, ID.wood);
        if (nx >= 0 && nx < w && ny >= 0 && (gridId[ny * w + nx] === 0 || gridId[ny * w + nx] === ID.leaf)) {
          setCell(nx, ny, ID.sapling, dirMode || 1);
          gridLife[ny * w + nx] = budget - 1;
          if (budget > 5 && budget < 14 && (dirMode === 1 || dirMode === 0) && rand() < 0.28) {
            const bx = x + (rand() < 0.5 ? -1 : 1);
            if (bx >= 0 && bx < w && gridId[ny * w + bx] === 0) {
              setCell(bx, ny, ID.sapling, bx < x ? 2 : 3);
              gridLife[ny * w + bx] = Math.max(4, (budget * 0.55) | 0);
            }
          }
        }
      }
      return true;
    };

    specialFn[ID.carnivorous_plant] = function (x, y, i) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nid = gridId[ny * w + nx];
          if (nid === ID.bee || nid === ID.ant || nid === ID.butterfly || nid === ID.firefly || nid === ID.spider || nid === ID.termite) {
            clearCell(nx, ny);
            Audio.playPop(true);
            spawnFxParticle(x, y, 0, -0.8, 224, 92, 108, 12, 2.5);
            return true;
          }
        }
      }
      return true;
    };

    // Creatures!
    specialFn[ID.human] = stepHuman;
    specialFn[ID.human_head] = function (x, y, i) {
      if (y >= h - 1 || gridId[i + w] !== ID.human) {
        if (!zeroG && y < h - 1 && gridId[i + w] === 0) moveCell(i, i + w, x, y, x, y + 1);
        else if (rand() < 0.08) clearCell(x, y);
      }
      return true;
    };

    // Cat: hunts mice & fish, leaps obstacles, hates water!
    specialFn[ID.cat] = function (x, y, i) {
      if (rand() < 0.35) return true;
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      // Leap out of water!
      if (hasNeighbor(x, y, ID.water) && y > 2 && gridId[i - w * 2] === 0) {
        moveCell(i, i - w * 2, x, y, x, y - 2);
        Audio.playBounce();
        return true;
      }
      // Look for mouse or fish nearby
      for (let sx = -8; sx <= 8; sx += 2) {
        const px = x + sx;
        if (px >= 0 && px < w) {
          const pid = gridId[y * w + px];
          if (pid === ID.mouse || pid === ID.fish) {
            if (Math.abs(sx) <= 2) { clearCell(px, y); Audio.playPop(true); spawnFxParticle(px, y, 0, -1, 245, 206, 118, 12, 2); return true; }
            dir = sx > 0 ? 1 : -1;
            break;
          }
        }
      }
      if (rand() < 0.05) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w) {
        const ni = y * w + nx;
        if (gridId[ni] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, ni, x, y, nx, y); }
        else if (y > 1 && gridId[(y - 1) * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1); }
        else gridMeta[i] = dir === 1 ? 2 : 1;
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    // Mouse: seeks cheese/bread/seeds, flees cats!
    specialFn[ID.mouse] = function (x, y, i) {
      if (rand() < 0.25) return true;
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      for (let sx = -7; sx <= 7; sx++) {
        const px = x + sx;
        if (px < 0 || px >= w || sx === 0) continue;
        const pid = gridId[y * w + px];
        if (pid === ID.cat) { dir = sx > 0 ? -1 : 1; break; }
        if (pid === ID.cheese || pid === ID.bread || pid === ID.seed) {
          if (Math.abs(sx) === 1) { clearCell(px, y); Audio.playPop(true); return true; }
          dir = sx > 0 ? 1 : -1;
        }
      }
      if (rand() < 0.06) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w) {
        if (gridId[y * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, y * w + nx, x, y, nx, y); }
        else if (y > 0 && gridId[(y - 1) * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1); }
        else gridMeta[i] = dir === 1 ? 2 : 1;
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    // Chicken: pecks seeds/bugs & lays eggs!
    specialFn[ID.chicken] = function (x, y, i) {
      if (rand() < 0.42) return true;
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (nid === ID.seed || nid === ID.wheat || nid === ID.worm || nid === ID.ant) {
            clearCell(nx, ny);
            gridLife[i] = Math.min(200, gridLife[i] + 50);
            Audio.playChirp();
            break;
          }
        }
      }
      // Lay an egg when fed!
      if (gridLife[i] >= 50 && rand() < 0.04 && y > 0 && gridId[i - w] === 0) {
        setCell(x, y - 1, ID.egg);
        gridLife[i] -= 50;
        Audio.playPop(true);
      }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < 0.06) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, y * w + nx, x, y, nx, y); }
      else if (nx >= 0 && nx < w && y > 0 && gridId[(y - 1) * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1); }
      else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.shark] = function (x, y, i) {
      let dir = gridMeta[i] === 2 ? -1 : 1;
      const inWater = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.salt_water);
      if (!inWater) {
        if (!zeroG && y < h - 1 && gridId[i + w] === 0) moveCell(i, i + w, x, y, x, y + 1);
        else if (rand() < 0.16 && y > 0 && gridId[i - w] === 0) moveCell(i, i - w, x, y, x, y - 1);
        return true;
      }
      // Hunt fish!
      for (let k = 0; k < 4; k++) {
        const fx = x + DX4[k], fy = y + DY4[k];
        if (fx >= 0 && fx < w && fy >= 0 && fy < h && gridId[fy * w + fx] === ID.fish) {
          setCell(fx, fy, ID.water);
          spawnFxParticle(fx, fy, 0, -0.6, 232, 108, 98, 12, 2.5);
          Audio.playPop(false);
          break;
        }
      }
      if (rand() < 0.03) dir = -dir;
      const dy = rand() < 0.16 ? (rand() < 0.5 ? -1 : 1) : 0;
      const nx = x + dir, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const nid = gridId[ny * w + nx];
        if (nid === ID.water || nid === ID.salt_water) {
          gridMeta[i] = dir === 1 ? 1 : 2;
          swapCells(i, ny * w + nx, x, y, nx, ny);
          return true;
        }
      }
      gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.jellyfish] = function (x, y, i) {
      gridLife[i] = (gridLife[i] + 1) % 60;
      if (rand() < 0.52) return true;
      const inWater = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.salt_water);
      if (!inWater) {
        if (!zeroG && y < h - 1 && gridId[i + w] === 0) moveCell(i, i + w, x, y, x, y + 1);
        return true;
      }
      // Gentle electric pulse occasionally!
      if (gridLife[i] === 0 && rand() < 0.18) {
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && elConduct[gridId[ny * w + nx]] > 0) gridCharge[ny * w + nx] = 2;
        }
      }
      const dy = gridLife[i] < 24 ? -1 : (rand() < 0.5 ? 1 : 0);
      const dx = rand() < 0.35 ? (rand() < 0.5 ? -1 : 1) : 0;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const nid = gridId[ny * w + nx];
        if (nid === ID.water || nid === ID.salt_water) swapCells(i, ny * w + nx, x, y, nx, ny);
      }
      return true;
    };

    specialFn[ID.termite] = function (x, y, i) {
      if (rand() < 0.34) return true;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && (gridId[ny * w + nx] === ID.wood || gridId[ny * w + nx] === ID.bamboo || gridId[ny * w + nx] === ID.paper) && rand() < 0.28) {
          setCell(nx, ny, ID.sawdust);
          moveCell(i, ny * w + nx, x, y, nx, ny);
          setCell(x, y, ID.sawdust);
          return true;
        }
      }
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < 0.08) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, y * w + nx, x, y, nx, y); }
      else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.slug] = function (x, y, i) {
      if (rand() < 0.72) return true;
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < 0.08) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) {
        gridMeta[i] = dir === 1 ? 1 : 2;
        moveCell(i, y * w + nx, x, y, nx, y);
        if (rand() < 0.14) setCell(x, y, ID.slime);
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.bacteria] = function (x, y, i, id) {
      if (rand() < 0.03) {
        const k = randInt(4);
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (elEdible[nid] || nid === ID.mud) setCell(nx, ny, ID.bacteria);
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.bird] = function (x, y, i) {
      if (rand() < 0.35) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      const below = y < h - 1 ? gridId[i + w] : 0;
      if ((below === ID.leaf || below === ID.wood) && rand() < 0.92) {
        if (rand() < 0.004) Audio.playChirp();
        return true;
      }
      if (rand() < 0.0012) Audio.playChirp();
      for (let k = 0; k < 4; k++) {
        const fx = x + DX4[k], fy = y + DY4[k];
        if (fx >= 0 && fx < w && fy >= 0 && fy < h && (gridId[fy * w + fx] === ID.berry || gridId[fy * w + fx] === ID.seed)) {
          clearCell(fx, fy); spawnFxParticle(fx, fy, 0, -0.7, 250, 224, 140, 12, 2); Audio.playChirp(); break;
        }
      }
      if (rand() < 0.04) dir = -dir;
      const dy = y > h * 0.55 ? -1 : (y < 8 ? 1 : (rand() < 0.45 ? (rand() < 0.5 ? -1 : 1) : 0));
      const nx = x + dir, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) {
        gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, ny * w + nx, x, y, nx, ny);
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.butterfly] = function (x, y, i) {
      if (rand() < 0.42) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (hasNeighbor(x, y, ID.flower) && rand() < 0.04 && y < h - 1 && gridId[i + w] === 0) setCell(x, y + 1, ID.pollen);
      if (rand() < 0.08) dir = -dir;
      const wx = getWindX(x, y);
      const dx = (wx > 1.0 || wx < -1.0) ? (wx > 0 ? 1 : -1) : dir;
      const dy = rand() < 0.55 ? (rand() < 0.5 ? -1 : 1) : 0;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) {
        gridMeta[i] = dx >= 0 ? 1 : 2; moveCell(i, ny * w + nx, x, y, nx, ny);
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.duck] = function (x, y, i) {
      if (rand() < 0.46) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (y > 0 && (gridId[i - w] === ID.water || gridId[i - w] === ID.salt_water)) {
        swapCells(i, i - w, x, y, x, y - 1); return true;
      }
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      // Surf water current!
      if (y < h - 1 && elState[gridId[i + w]] === STATE.LIQUID && gridVx[i + w] !== 0) {
        dir = gridVx[i + w] > 0 ? 1 : -1;
      } else if (rand() < 0.04) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w && gridId[y * w + nx] === 0) {
        gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, y * w + nx, x, y, nx, y);
      } else if (nx >= 0 && nx < w && gridId[y * w + nx] === ID.water && y > 0 && gridId[(y - 1) * w + nx] === 0) {
        gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1);
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.frog] = function (x, y, i) {
      for (let k = 0; k < 4; k++) {
        const bx = x + DX4[k], by = y + DY4[k];
        if (bx >= 0 && bx < w && by >= 0 && by < h) {
          const bid = gridId[by * w + bx];
          if (bid === ID.ant || bid === ID.bee || bid === ID.firefly || bid === ID.butterfly) {
            clearCell(bx, by); Audio.playPop(true); break;
          }
        }
      }
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      if (rand() < 0.035) {
        const dir = rand() < 0.5 ? -1 : 1;
        const tx = x + dir * (2 + randInt(3)), ty = y - (2 + randInt(3));
        if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) {
          moveCell(i, ty * w + tx, x, y, tx, ty); Audio.playBounce();
        }
      }
      return true;
    };

    specialFn[ID.turtle] = function (x, y, i) {
      if (rand() < 0.68) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      const inW = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.salt_water);
      if (!inW && !zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      if (rand() < 0.05) dir = -dir;
      const nx = x + dir, ny = inW && rand() < 0.25 ? y + (rand() < 0.5 ? -1 : 1) : y;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const ni = ny * w + nx;
        if (gridId[ni] === 0 || gridId[ni] === ID.water || gridId[ni] === ID.salt_water) {
          gridMeta[i] = dir === 1 ? 1 : 2; swapCells(i, ni, x, y, nx, ny);
        } else gridMeta[i] = dir === 1 ? 2 : 1;
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.crab] = function (x, y, i) {
      if (rand() < 0.45) return true;
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < 0.06) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w) {
        const ni = y * w + nx;
        if (gridId[ni] === 0 || gridId[ni] === ID.water) { gridMeta[i] = dir === 1 ? 1 : 2; swapCells(i, ni, x, y, nx, y); }
        else if (y > 0 && gridId[(y - 1) * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1); }
        else gridMeta[i] = dir === 1 ? 2 : 1;
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.fish] = function (x, y, i) {
      let dir = gridMeta[i] === 2 ? -1 : 1;
      const inWater = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.salt_water);
      if (!inWater) {
        if (!zeroG && y < h - 1 && gridId[i + w] === 0) moveCell(i, i + w, x, y, x, y + 1);
        else if (rand() < 0.14 && y > 0 && gridId[i - w] === 0) moveCell(i, i - w, x, y, x, y - 1);
        return true;
      }
      if (rand() < 0.04) dir = -dir;
      const dy = rand() < 0.18 ? (rand() < 0.5 ? -1 : 1) : 0;
      const nx = x + dir, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const nid = gridId[ny * w + nx];
        if (nid === ID.algae) { setCell(nx, ny, ID.water); spawnFxParticle(nx, ny, 0, -0.5, 160, 235, 175, 12, 2); }
        else if (nid === ID.water || nid === ID.salt_water) { gridMeta[i] = dir === 1 ? 1 : 2; swapCells(i, ny * w + nx, x, y, nx, ny); return true; }
      }
      gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.bee] = function (x, y, i) {
      if (rand() < 0.45) return true;
      let dx = randInt(3) - 1, dy = randInt(3) - 1;
      let found = false;
      for (let sy = -5; sy <= 5 && !found; sy += 2) {
        for (let sx = -5; sx <= 5; sx += 2) {
          const fx = x + sx, fy = y + sy;
          if (fx >= 0 && fx < w && fy >= 0 && fy < h && (gridId[fy * w + fx] === ID.flower || gridId[fy * w + fx] === ID.sunflower)) {
            dx = sx === 0 ? 0 : (sx > 0 ? 1 : -1);
            dy = sy === 0 ? 0 : (sy > 0 ? 1 : -1);
            found = true; break;
          }
        }
      }
      if (hasNeighbor(x, y, ID.flower) || hasNeighbor(x, y, ID.sunflower)) {
        if (rand() < 0.04 && y < h - 1 && gridId[i + w] === 0) {
          setCell(x, y + 1, rand() < 0.25 ? ID.honeycomb : ID.honey);
          spawnFxParticle(x, y, 0, -0.6, 245, 198, 72, 14, 2);
        }
      }
      if (hasWind) {
        const wx = getWindX(x, y);
        if (wx > 1.2 || wx < -1.2) dx = wx > 0 ? 1 : -1;
      }
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      return true;
    };

    specialFn[ID.firefly] = function (x, y, i) {
      gridLife[i] = (gridLife[i] + 1) % 120;
      if (rand() < 0.55) return true;
      const wx = getWindX(x, y);
      const dx = (wx > 0.8 || wx < -0.8) ? (wx > 0 ? 1 : -1) : (randInt(3) - 1);
      const dy = rand() < 0.5 ? (Math.sin(gridLife[i] * 0.15) >= 0 ? -1 : 1) : 0;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      return true;
    };

    specialFn[ID.spider] = function (x, y, i) {
      if (rand() < 0.45) return true;
      for (let k = 0; k < 4; k++) {
        const bx = x + DX4[k], by = y + DY4[k];
        if (bx >= 0 && bx < w && by >= 0 && by < h) {
          const bid = gridId[by * w + bx];
          if (bid === ID.ant || bid === ID.bee || bid === ID.butterfly || bid === ID.firefly) {
            clearCell(bx, by); Audio.playPop(true); break;
          }
        }
      }
      const k = randInt(4);
      const nx = x + DX4[k], ny = y + DY4[k];
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && (gridId[ny * w + nx] === 0 || gridId[ny * w + nx] === ID.web)) {
        const hadSolid = hasNeighbor(nx, ny, ID.wood) || hasNeighbor(nx, ny, ID.brick) ||
          hasNeighbor(nx, ny, ID.rock) || hasNeighbor(nx, ny, ID.web) || hasNeighbor(nx, ny, ID.wall) || hasNeighbor(nx, ny, ID.leaf);
        if (hadSolid || ny > y) {
          const spinWeb = gridId[ny * w + nx] === 0 && rand() < 0.16;
          moveCell(i, ny * w + nx, x, y, nx, ny);
          if (spinWeb) setCell(x, y, ID.web);
        }
      }
      return true;
    };

    specialFn[ID.snail] = function (x, y, i) {
      if (rand() < 0.8) return true;
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < 0.06) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w) {
        const ni = y * w + nx;
        if (gridId[ni] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, ni, x, y, nx, y); if (rand() < 0.15) setCell(x, y, ID.slime); }
        else if (gridId[ni] === ID.moss || gridId[ni] === ID.leaf) clearCell(nx, y);
        else if (y > 0 && gridId[(y - 1) * w + nx] === 0) moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1);
        else gridMeta[i] = dir === 1 ? 2 : 1;
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.ant] = function (x, y, i) {
      if (rand() < 0.3) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      for (let k = 0; k < 4; k++) {
        const fx = x + DX4[k], fy = y + DY4[k];
        if (fx >= 0 && fx < w && fy >= 0 && fy < h && elEdible[gridId[fy * w + fx]] && rand() < 0.12) {
          clearCell(fx, fy); spawnFxParticle(fx, fy, 0, -0.5, 245, 224, 168, 10, 2); break;
        }
      }
      const supported = (y >= h - 1 || gridId[i + w] !== 0) || (x > 0 && gridId[i - 1] !== 0) || (x < w - 1 && gridId[i + 1] !== 0);
      if (!zeroG && !supported && y < h - 1 && gridId[i + w] === 0) { moveCell(i, i + w, x, y, x, y + 1); return true; }
      if (rand() < 0.05) dir = -dir;
      const nx = x + dir;
      if (nx >= 0 && nx < w) {
        const ni = y * w + nx;
        if (gridId[ni] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, ni, x, y, nx, y); }
        else if ((gridId[ni] === ID.dirt || gridId[ni] === ID.sand) && rand() < 0.18) { gridMeta[i] = dir === 1 ? 1 : 2; clearCell(nx, y); moveCell(i, ni, x, y, nx, y); }
        else if (y > 0 && gridId[(y - 1) * w + nx] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1); }
        else gridMeta[i] = dir === 1 ? 2 : 1;
      } else gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    };

    specialFn[ID.worm] = function (x, y, i, id) {
      if (rand() < 0.6) return true;
      const k = randInt(4);
      const nx = x + DX4[k], ny = y + DY4[k];
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const nid = gridId[ny * w + nx];
        if (nid === ID.dirt || nid === ID.mud) { swapCells(i, ny * w + nx, x, y, nx, ny); return true; }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.virus] = function (x, y, i, id) {
      if (rand() < 0.07) {
        const k = randInt(4);
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.virus && elOrganic[nid]) setCell(nx, ny, ID.virus);
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // Explosives & Fireworks
    specialFn[ID.firework] = function (x, y, i) {
      if (gridLife[i] <= 1 || y <= 3) { const pal = gridPal[i]; clearCell(x, y); burstFirework(x, y, pal); return true; }
      gridLife[i]--;
      const dx = rand() < 0.28 ? (rand() < 0.5 ? -1 : 1) : 0;
      const ny = y - 1, nx = Math.max(0, Math.min(w - 1, x + dx));
      if (ny >= 0 && (gridId[ny * w + nx] === 0 || elState[gridId[ny * w + nx]] === STATE.GAS)) {
        moveCell(i, ny * w + nx, x, y, nx, ny);
        if (rand() < 0.65) { setCell(x, y, ID.ember); gridLife[y * w + x] = 8 + randInt(8); }
      } else { const pal = gridPal[i]; clearCell(x, y); burstFirework(x, y, pal); }
      return true;
    };

    specialFn[ID.firework_spark] = function (x, y, i, id) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      if (rand() < 0.55) stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.meteor] = function (x, y, i) {
      const dirX = gridMeta[i] === 2 ? -1 : 1;
      const nx = x + dirX, ny = y + 1;
      if (nx < 0 || nx >= w || ny >= h) { clearCell(x, y); return true; }
      const nid = gridId[ny * w + nx];
      if (nid === 0 || elState[nid] === STATE.GAS || nid === ID.fire) {
        moveCell(i, ny * w + nx, x, y, nx, ny);
        setCell(x, y, rand() < 0.6 ? ID.fire : ID.smoke);
        spawnFxParticle(x, y, -dirX * 0.8, -0.8, 255, 164, 72, 14, 3);
      } else {
        clearCell(x, y);
        explode(x, y, 16, { heat: 1650, lava: true, color: [255, 138, 56] });
      }
      return true;
    };

    function fnBomb(x, y, i, id) {
      if (gridCharge[i] > 0 || gridTemp[i] >= 165) {
        clearCell(x, y);
        if (id === ID.cluster_bomb) detonateCluster(x, y);
        else if (id === ID.flashbang) detonateFlashbang(x, y);
        else explode(x, y, id === ID.cluster_sub ? 8 : 12);
        return true;
      }
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) {
        gridMeta[i] = Math.min(20, gridMeta[i] + 1);
        stepPowder(x, y, i, id);
      } else {
        if (gridMeta[i] >= 4) {
          clearCell(x, y);
          if (id === ID.cluster_bomb) detonateCluster(x, y);
          else if (id === ID.flashbang) detonateFlashbang(x, y);
          else explode(x, y, id === ID.cluster_sub ? 8 : 12);
          return true;
        }
        gridMeta[i] = 0;
        if (zeroG) stepZeroGDrift(x, y, i, id);
      }
      return true;
    }
    specialFn[ID.bomb] = fnBomb;
    specialFn[ID.cluster_bomb] = fnBomb;
    specialFn[ID.cluster_sub] = fnBomb;
    specialFn[ID.flashbang] = fnBomb;

    specialFn[ID.smoke_bomb] = function (x, y, i, id) {
      if (gridMeta[i] === 1 || gridCharge[i] > 0 || gridTemp[i] >= 155) {
        if (gridMeta[i] === 0) { gridMeta[i] = 1; gridLife[i] = 95; Audio.playSizzle(); }
        gridLife[i]--;
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0 && rand() < 0.55) {
            setCell(nx, ny, rand() < 0.2 ? ID.mist : ID.smoke);
          }
        }
        if (gridLife[i] <= 1) clearCell(x, y);
        return true;
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.tnt] = function (x, y, i) { if (gridCharge[i] > 0 || gridTemp[i] >= 185) { clearCell(x, y); explode(x, y, 16); } return true; };
    specialFn[ID.c4] = function (x, y, i) { if (gridCharge[i] > 0 || gridTemp[i] >= 620) { clearCell(x, y); explode(x, y, 21, { heat: 1300, color: [255, 222, 142] }); } return true; };
    specialFn[ID.thermobaric] = function (x, y, i) { if (gridCharge[i] > 0 || gridTemp[i] >= 165) { clearCell(x, y); detonateThermobaric(x, y); } return true; };
    specialFn[ID.nuke] = function (x, y, i) { if (gridCharge[i] > 0 || gridTemp[i] >= 190) { clearCell(x, y); detonateNuke(x, y); } return true; };

    specialFn[ID.nitro] = function (x, y, i, id) {
      if (gridCharge[i] > 0 || gridTemp[i] >= 115) { clearCell(x, y); explode(x, y, 16, { heat: 1200, color: [255, 232, 128] }); return true; }
      if (!zeroG && y < h - 1 && gridId[i + w] === 0) {
        gridMeta[i] = Math.min(20, gridMeta[i] + 1);
        stepLiquid(x, y, i, id);
      } else {
        if (gridMeta[i] >= 5) { clearCell(x, y); explode(x, y, 16, { heat: 1200, color: [255, 232, 128] }); return true; }
        gridMeta[i] = 0;
        stepLiquid(x, y, i, id);
      }
      return true;
    };

    specialFn[ID.landmine] = function (x, y, i) {
      if (gridCharge[i] > 0 || gridTemp[i] >= 200) { clearCell(x, y); explode(x, y, 13); return true; }
      if (y > 0) {
        const above = gridId[i - w];
        if (above !== 0 && above !== ID.landmine && elState[above] !== STATE.GAS && elState[above] !== STATE.SOLID) {
          clearCell(x, y); explode(x, y, 13, { heat: 1000 }); return true;
        }
      }
      return true;
    };

    // Nuclear Fission Core
    specialFn[ID.fuel_rod] = function (x, y, i) {
      if (rand() < 0.0055) {
        const dir = randInt(8);
        const nx = x + DX8[dir], ny = y + DY8[dir];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (nid === 0) setCell(nx, ny, ID.neutron, dir);
          else if (nid === ID.water || nid === ID.heavy_water || nid === ID.coolant) {
            gridTemp[ny * w + nx] += 26;
            gridCharge[ny * w + nx] = 3;
            wake(nx, ny);
            const nx2 = nx + DX8[dir], ny2 = ny + DY8[dir];
            if (nx2 >= 0 && nx2 < w && ny2 >= 0 && ny2 < h && gridId[ny2 * w + nx2] === 0) setCell(nx2, ny2, ID.neutron, dir | 8);
          }
        }
      }
      const cooled = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.heavy_water) || hasNeighbor(x, y, ID.coolant);
      if (cooled) {
        if (gridTemp[i] < 240) gridTemp[i] += 8.5;
        if (rand() < 0.08) gridLife[i] = 20;
        else if (gridLife[i] > 0) gridLife[i]--;
        if (gridTemp[i] > 105 && rand() < 0.008) {
          let lastFluidY = -1;
          for (let up = 1; up <= 28 && y - up > 1; up++) {
            const uy = y - up;
            const uid = gridId[uy * w + x];
            if (uid === ID.water || uid === ID.heavy_water) lastFluidY = uy;
            else if (uid === 0 && lastFluidY !== -1) { setCell(x, lastFluidY, ID.steam); gridTemp[lastFluidY * w + x] = 152; break; }
            else if (uid !== ID.fuel_rod) break;
          }
        }
      } else {
        if (!hasNeighbor(x, y, ID.control_rod)) gridTemp[i] += 3.2;
        if (gridLife[i] > 0) gridLife[i]--;
      }
      if (gridTemp[i] >= 1450) {
        transformCell(i, ID.corium, false);
        gridTemp[i] = 2250;
        if (rand() < 0.12) explode(x, y, 12, { heat: 1600, nuclear: true, color: [152, 248, 138] });
      }
      return true;
    };

    function fnRadioactivePowder(x, y, i, id) {
      const isPu = id === ID.plutonium;
      gridTemp[i] = Math.max(gridTemp[i], isPu ? 68 : 45);
      if (rand() < (isPu ? 0.009 : 0.004)) {
        const dir = randInt(8);
        const nx = x + DX8[dir], ny = y + DY8[dir];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) setCell(nx, ny, ID.neutron, dir);
      }
      if (isPu && rand() < 0.005) {
        const dir = randInt(8);
        const nx = x + DX8[dir], ny = y + DY8[dir];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) setCell(nx, ny, ID.radiation, dir);
      }
      if (gridTemp[i] > (isPu ? 920 : 1080)) {
        if (isPu || gridTemp[i] > 1280) { clearCell(x, y); explode(x, y, isPu ? 23 : 18, { heat: 2100, nuclear: true, color: [148, 250, 138] }); }
        else transformCell(i, ID.corium, false);
        return true;
      }
      stepPowder(x, y, i, id);
      return true;
    }
    specialFn[ID.uranium] = fnRadioactivePowder;
    specialFn[ID.plutonium] = fnRadioactivePowder;

    specialFn[ID.corium] = function (x, y, i, id) {
      gridTemp[i] = Math.max(gridTemp[i], 2100);
      if (y < h - 1 && rand() < 0.035) {
        const bi = i + w, bid = gridId[bi];
        if (bid !== 0 && bid !== ID.corium && bid !== ID.wall && bid !== ID.titanium && bid !== ID.void && bid !== ID.black_hole) {
          gridTemp[bi] += 480; wake(x, y + 1);
          if (elBlastResist[bid] < 0.94 && rand() < 0.18) setCell(x, y + 1, ID.lava);
        }
      }
      if (rand() < 0.015) {
        const dir = randInt(8);
        const nx = x + DX8[dir], ny = y + DY8[dir];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) setCell(nx, ny, rand() < 0.5 ? ID.neutron : ID.radiation, dir);
      }
      stepLiquid(x, y, i, id);
      return true;
    };

    specialFn[ID.neutron] = function (x, y, i) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      const isThermal = (gridMeta[i] & 8) !== 0;
      const d = gridMeta[i] & 7;
      const nx = x + DX8[d], ny = y + DY8[d];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) { clearCell(x, y); return true; }
      const ni = ny * w + nx, nid = gridId[ni];

      if (nid === 0) moveCell(i, ni, x, y, nx, ny);
      else if (nid === ID.control_rod || nid === ID.lead || nid === ID.wall) clearCell(x, y);
      else if (nid === ID.fuel_rod) {
        if (rand() < (isThermal ? 0.86 : 0.34)) {
          const tRod = gridTemp[ni];
          gridTemp[ni] = Math.min(2000, tRod + (isThermal ? 78 : 52));
          gridLife[ni] = 24; wake(nx, ny);
          spawnFxParticle(nx, ny, 0, 0, 102, 214, 255, 10, 2.8);
          if (rand() < 0.08 && Audio.playGeiger) Audio.playGeiger();
          clearCell(x, y);
          const emitN = tRod > 620 ? 1 : (rand() < 0.62 ? 2 : 1);
          for (let k = 0; k < emitN; k++) {
            const nd = randInt(8);
            const ox = nx + DX8[nd], oy = ny + DY8[nd];
            if (ox >= 0 && ox < w && oy >= 0 && oy < h && gridId[oy * w + ox] === 0) setCell(ox, oy, ID.neutron, nd);
          }
        } else gridMeta[i] = (gridMeta[i] + 3) & 7;
      } else if (nid === ID.uranium || nid === ID.plutonium) {
        const isPu = nid === ID.plutonium;
        gridTemp[ni] += isPu ? 240 : 165; wake(nx, ny);
        spawnFxParticle(nx, ny, 0, 0, 148, 248, 136, 10, 3);
        clearCell(x, y);
        for (let k = 0; k < (isPu ? 3 : 2); k++) {
          const nd = randInt(8);
          const ox = nx + DX8[nd], oy = ny + DY8[nd];
          if (ox >= 0 && ox < w && oy >= 0 && oy < h && gridId[oy * w + ox] === 0) setCell(ox, oy, ID.neutron, nd);
        }
      } else if (nid === ID.water || nid === ID.heavy_water || nid === ID.coolant) {
        gridTemp[ni] += nid === ID.heavy_water ? 24 : (nid === ID.coolant ? 18 : 28);
        gridCharge[ni] = 3; wake(nx, ny);
        const tx = nx + DX8[d], ty = ny + DY8[d];
        if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) { gridMeta[i] |= 8; moveCell(i, ty * w + tx, x, y, tx, ty); }
        else if (rand() < 0.45) clearCell(x, y);
        else gridMeta[i] = ((gridMeta[i] + 2) & 7) | 8;
      } else if (nid === ID.graphite) {
        gridTemp[ni] += 10; wake(nx, ny);
        const tx = nx + DX8[d], ty = ny + DY8[d];
        if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) { gridMeta[i] |= 8; moveCell(i, ty * w + tx, x, y, tx, ty); }
        else gridMeta[i] = ((gridMeta[i] + 3) & 7) | 8;
      } else if (elRadBlock[nid] > 0 && rand() < elRadBlock[nid]) clearCell(x, y);
      else gridMeta[i] = (gridMeta[i] + 3) & 7;
      return true;
    };

    specialFn[ID.radiation] = function (x, y, i) {
      if (gridLife[i] <= 1) { clearCell(x, y); return true; }
      gridLife[i]--;
      const d = gridMeta[i] & 7;
      const nx = x + DX8[d], ny = y + DY8[d];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) { clearCell(x, y); return true; }
      const ni = ny * w + nx, nid = gridId[ni];
      if (nid === 0) moveCell(i, ni, x, y, nx, ny);
      else if (elRadBlock[nid] >= 0.8 || rand() < elRadBlock[nid]) clearCell(x, y);
      else {
        gridTemp[ni] += 8; wake(nx, ny);
        if (elOrganic[nid] && rand() < 0.14) setCell(nx, ny, ID.ash);
        const tx = nx + DX8[d], ty = ny + DY8[d];
        if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) moveCell(i, ty * w + tx, x, y, tx, ty);
        else clearCell(x, y);
      }
      return true;
    };

    // Machines & Logic Gates (NEW: Diode, Inverter, Pressure Plate, E-Wall, Wi-Fi, Water Wheel, Wind Turbine, Sprinkler, Crusher!)
    specialFn[ID.diode] = function (x, y, i) {
      // One-way conductor: only transmits charge from left to right!
      if (gridCharge[i] === 4 && x < w - 1) {
        const ri = i + 1;
        if (gridId[ri] !== 0 && elConduct[gridId[ri]] > 0 && gridCharge[ri] === 0) {
          gridCharge[ri] = 4; wake(x + 1, y);
        }
      }
      return true;
    };

    specialFn[ID.inverter] = function (x, y, i) {
      // NOT Gate: if no neighbor is currently charged, emit charge every 12 ticks!
      if ((tickCount + x + y) % 12 === 0) {
        let inputHigh = gridCharge[i] > 0;
        if (!inputHigh) {
          for (let k = 0; k < 4; k++) {
            const nx = x + DX4[k], ny = y + DY4[k];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] !== ID.inverter && gridCharge[ny * w + nx] > 0) {
              inputHigh = true; break;
            }
          }
        }
        if (!inputHigh) {
          gridLife[i] = 10;
          if (x < w - 1 && elConduct[gridId[i + 1]] > 0 && gridCharge[i + 1] === 0) {
            gridCharge[i + 1] = 4; wake(x + 1, y);
          }
        } else {
          gridLife[i] = 0;
        }
      }
      return true;
    };

    specialFn[ID.pressure_plate] = function (x, y, i) {
      if (y > 0) {
        const aid = gridId[i - w];
        if (aid !== 0 && elState[aid] !== STATE.GAS && elState[aid] !== STATE.SOLID) {
          gridCharge[i] = 4;
          gridLife[i] = 12;
          return true;
        }
      }
      if (gridLife[i] > 0) gridLife[i]--;
      return true;
    };

    specialFn[ID.e_wall] = function (x, y, i) {
      // Solid barrier unless electrified (stays open briefly while charged!)
      if (gridCharge[i] > 0) gridLife[i] = 16;
      else if (gridLife[i] > 0) { gridLife[i]--; gridCharge[i] = 2; }
      return true;
    };

    specialFn[ID.wifi] = function (x, y, i) {
      const chan = Math.round(gridTemp[i] / 25);
      if (gridCharge[i] === 4 && gridLife[i] === 0) {
        wifiPulseChannel = chan;
        gridLife[i] = 14;
        // Broadcast to all matching Wi-Fi blocks!
        for (let wIdx = 0; wIdx < wifiNodes.length; wIdx++) {
          const ni = wifiNodes[wIdx];
          if (ni !== i && gridId[ni] === ID.wifi && Math.round(gridTemp[ni] / 25) === chan) {
            gridCharge[ni] = 4;
            gridLife[ni] = 14;
            wake(ni % w, (ni / w) | 0);
          }
        }
      } else if (gridLife[i] > 0) {
        gridLife[i]--;
      }
      return true;
    };

    // HYDROELECTRIC WATER WHEEL! Spins & generates electricity from flowing/falling water!
    specialFn[ID.water_wheel] = function (x, y, i) {
      let spinHit = false;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (elState[nid] === STATE.LIQUID) {
          const nDepth = Math.max(0, (gridPress[ni] - ((512 - ny) << 2)) >> 2);
          if (gridVx[ni] !== 0 || gridVy[ni] !== 0 || nDepth >= 3 || k === 2) {
            spinHit = true;
            // Push liquid slightly forward/around the wheel paddles!
            if (k === 2 && x < w - 1 && gridId[y * w + x + 1] === 0) {
              gridVx[ni] = 3;
              moveCell(ni, y * w + x + 1, nx, ny, x + 1, y);
            }
          }
        }
      }
      if (spinHit) {
        gridLife[i] = 34;
        if ((tickCount + x + y) % 4 === 0) gridCharge[i] = 4;
      } else if (gridLife[i] > 0) {
        gridLife[i]--;
        if ((tickCount + x + y) % 6 === 0) gridCharge[i] = 4;
      }
      return true;
    };

    // WIND TURBINE! Spins & generates clean power from moving wind!
    specialFn[ID.wind_turbine] = function (x, y, i) {
      if (hasWind) {
        const wx = getWindX(x, y), wy = getWindY(x, y);
        if (wx * wx + wy * wy > 0.35) {
          gridLife[i] = 36;
          if ((tickCount + x + y) % 5 === 0) gridCharge[i] = 4;
          return true;
        }
      }
      if (gridLife[i] > 0) {
        gridLife[i]--;
        if ((tickCount + x + y) % 7 === 0) gridCharge[i] = 4;
      }
      return true;
    };

    // AUTOMATIC FIRE SPRINKLER!
    specialFn[ID.sprinkler] = function (x, y, i) {
      let active = gridCharge[i] > 0 || gridTemp[i] > 65;
      if (!active && (tickCount + x) % 6 === 0) {
        for (let dy = -5; dy <= 5 && !active; dy += 2) {
          for (let dx = -5; dx <= 5; dx += 2) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const nid = gridId[ny * w + nx];
            if (nid === ID.fire || nid === ID.blue_fire || nid === ID.purple_fire || nid === ID.smoke || nid === ID.ember) {
              active = true; break;
            }
          }
        }
      }
      if (active) gridLife[i] = 45;
      if (gridLife[i] > 0) {
        gridLife[i]--;
        if (y < h - 1 && gridId[i + w] === 0 && rand() < 0.45) {
          spawnFlyingCell(x, y + 1, (rand() - 0.5) * 2.4, 0.8 + rand() * 0.8, ID.water, 16, 0, 0, 12, 0);
        }
      }
      return true;
    };

    // MECHANICAL CRUSHER / GRINDER!
    specialFn[ID.crusher] = function (x, y, i) {
      if (y > 0 && y < h - 1 && (tickCount + x) % 3 === 0) {
        const aid = gridId[i - w];
        let out = 0;
        if (aid === ID.rock || aid === ID.granite || aid === ID.marble || aid === ID.limestone || aid === ID.brick || aid === ID.concrete || aid === ID.basalt) out = ID.gravel;
        else if (aid === ID.gravel || aid === ID.sandstone || aid === ID.glass || aid === ID.stained_glass) out = ID.sand;
        else if (aid === ID.wood || aid === ID.bamboo) out = ID.sawdust;
        else if (aid === ID.wheat) out = ID.flour;
        else if (aid === ID.ice || aid === ID.ice_chunk) out = ID.snow;
        else if (aid === ID.coal) out = ID.charcoal;
        else if (aid === ID.grape || aid === ID.berry) out = ID.juice;
        else if (aid === ID.tomato) out = ID.sauce;
        if (out && gridId[i + w] === 0) {
          clearCell(x, y - 1);
          setCell(x, y + 1, out);
          gridLife[i] = 18;
          if (Audio.playPaint) Audio.playPaint('powder');
        }
      }
      if (gridLife[i] > 0) gridLife[i]--;
      return true;
    };

    specialFn[ID.control_rod] = function (x, y, i) {
      const rad = gridCharge[i] > 0 ? 2 : 1;
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          if (gridId[ni] === ID.neutron || gridId[ni] === ID.radiation) clearCell(nx, ny);
          else if (gridCharge[i] > 0 && gridTemp[ni] > 60) gridTemp[ni] -= 2.5;
        }
      }
      return true;
    };

    specialFn[ID.steam_turbine] = function (x, y, i) {
      let hitSteam = false;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (gridId[ni] === ID.steam) {
          hitSteam = true;
          const ox = x - DX4[k], oy = y - DY4[k];
          if (ox >= 0 && ox < w && oy >= 0 && oy < h && gridId[oy * w + ox] === 0 && rand() < 0.65) moveCell(ni, oy * w + ox, nx, ny, ox, oy);
          else if (rand() < 0.3) setCell(nx, ny, ID.mist);
        }
      }
      if (hitSteam) { gridLife[i] = 42; gridCharge[i] = 4; }
      else if (gridLife[i] > 0) { gridLife[i]--; if ((tickCount + x + y) % 5 === 0) gridCharge[i] = 4; }
      return true;
    };

    specialFn[ID.condenser] = function (x, y, i) {
      gridTemp[i] += (16 - gridTemp[i]) * 0.22;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx, nid = gridId[ni];
          if (nid === ID.steam || nid === ID.mist) {
            clearCell(nx, ny);
            if (y < h - 1 && gridId[i + w] === 0) setCell(x, y + 1, ID.water);
            else setCell(nx, ny, ID.water);
            gridTemp[ni] = 24;
          } else if (nid === ID.water || nid === ID.heavy_water || nid === ID.coolant) {
            gridTemp[ni] += (22 - gridTemp[ni]) * 0.12;
          }
        }
      }
      return true;
    };

    specialFn[ID.pump] = function (x, y, i) {
      const rate = gridCharge[i] > 0 ? 0.58 : 0.26;
      if (rand() < rate) {
        let found = 0, fx = -1, fy = -1;
        for (let k = 0; k < 3; k++) {
          const nx = x + DX_PIPE[k], ny = y + DY_PIPE[k];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && elState[gridId[ny * w + nx]] === STATE.LIQUID) {
            found = gridId[ny * w + nx]; fx = nx; fy = ny; break;
          }
        }
        if (found) {
          let ty = y - 1;
          while (ty > 0 && gridId[ty * w + x] === ID.pump) ty--;
          if (ty >= 0 && gridId[ty * w + x] === 0) {
            moveCell(fy * w + fx, ty * w + x, fx, fy, x, ty);
            gridVy[ty * w + x] = -2;
          }
        }
      }
      return true;
    };

    specialFn[ID.drain] = function (x, y, i) {
      if (y > 0 && y < h - 1) {
        const aid = gridId[i - w];
        if (aid !== 0 && (elState[aid] === STATE.LIQUID || elState[aid] === STATE.GAS) && gridId[i + w] === 0) {
          moveCell(i - w, i + w, x, y - 1, x, y + 1);
        }
      }
      return true;
    };

    specialFn[ID.sensor] = function (x, y, i) {
      let trig = gridTemp[i] > 160;
      if (!trig) {
        for (let dy = -2; dy <= 2 && !trig; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const ni = ny * w + nx, nid = gridId[ni];
            if (nid === ID.radiation || nid === ID.neutron || nid === ID.fire || nid === ID.corium ||
                elState[nid] === STATE.CREATURE || gridTemp[ni] > 260) { trig = true; break; }
          }
        }
      }
      if (trig) { gridCharge[i] = 4; gridLife[i] = 16; }
      else if (gridLife[i] > 0) gridLife[i]--;
      return true;
    };

    function fnConveyor(x, y, i, id) {
      if (y > 0) {
        const dir = id === ID.conveyor_r ? 1 : -1;
        const aboveI = i - w, aid = gridId[aboveI];
        if (aid !== 0 && aid !== ID.human_head && elState[aid] !== STATE.SOLID && rand() < 0.72) {
          const tx = x + dir;
          if (tx >= 0 && tx < w && gridId[(y - 1) * w + tx] === 0) {
            if (aid === ID.human && y > 1 && gridId[(y - 2) * w + x] === ID.human_head && gridId[(y - 2) * w + tx] === 0) {
              moveCell((y - 2) * w + x, (y - 2) * w + tx, x, y - 2, tx, y - 2);
            }
            moveCell(aboveI, (y - 1) * w + tx, x, y - 1, tx, y - 1);
          }
        }
      }
      return true;
    }
    specialFn[ID.conveyor_r] = fnConveyor;
    specialFn[ID.conveyor_l] = fnConveyor;

    specialFn[ID.launcher] = function (x, y, i) {
      if (y > 1 && (gridCharge[i] > 0 || (tickCount + x) % 18 === 0)) {
        const aboveI = i - w, aid = gridId[aboveI];
        if (aid !== 0 && aid !== ID.human_head && elState[aid] !== STATE.SOLID && airRoom()) {
          const tmp = gridTemp[aboveI], pal = gridPal[aboveI], v = gridVar[aboveI], meta = gridMeta[aboveI];
          clearCell(x, y - 1);
          spawnFlyingCell(x, y - 2, (rand() - 0.5) * 1.6, -4.4 - rand() * 1.6, aid, tmp, pal, v, 0, meta);
          Audio.playBounce();
          spawnFxParticle(x, y - 1, 0, -2.5, 255, 196, 112, 10, 3);
        }
      }
      return true;
    };

    specialFn[ID.battery] = function (x, y, i) {
      if ((tickCount + x + y) % 10 === 0) {
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          if (gridId[ni] !== 0 && elConduct[gridId[ni]] > 0 && gridCharge[ni] === 0) { gridCharge[ni] = 4; wake(nx, ny); }
        }
      }
      return true;
    };

    function fnLight(x, y, i) {
      if (gridCharge[i] > 0) gridLife[i] = 24;
      else if (gridLife[i] > 0) gridLife[i]--;
      return true;
    }
    specialFn[ID.lamp] = fnLight;
    specialFn[ID.led] = fnLight;

    specialFn[ID.heater] = function (x, y, i) {
      const targetT = gridCharge[i] > 0 ? 680 : 250;
      gridTemp[i] = targetT;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          gridTemp[ni] += (targetT - gridTemp[ni]) * 0.14; wake(nx, ny);
        }
      }
      return true;
    };

    specialFn[ID.cooler] = function (x, y, i) {
      const targetT = gridCharge[i] > 0 ? -130 : -60;
      gridTemp[i] = targetT;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          gridTemp[ni] += (targetT - gridTemp[ni]) * 0.14; wake(nx, ny);
        }
      }
      return true;
    };

    specialFn[ID.fan] = function (x, y, i) {
      const power = gridCharge[i] > 0 ? 3.2 : 1.8;
      if ((tickCount + x + y) % 3 === 0) addWind(x + 4, y, power, -0.06, 12, false);
      return true;
    };

    specialFn[ID.spout] = function (x, y, i) {
      if (rand() < 0.25 && y < h - 1 && gridId[i + w] === 0) {
        setCell(x, y + 1, ID.water);
        gridVy[i + w] = 1;
      }
      return true;
    };

    specialFn[ID.magnet] = function (x, y) {
      attractMagnetics(x, y);
      for (let s = 0; s < 8; s++) {
        const rx = randInt(23) - 11, ry = randInt(23) - 11;
        if (rx === 0 && ry === 0) continue;
        const px = x + rx, py = y + ry;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const pi = py * w + px, pid = gridId[pi];
        if (pid === ID.gold || pid === ID.silver || pid === ID.rust || pid === ID.bomb || pid === ID.molten_metal || pid === ID.spark) {
          const tx = px + (rx > 0 ? -1 : (rx < 0 ? 1 : 0));
          const ty = py + (ry > 0 ? -1 : (ry < 0 ? 1 : 0));
          if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
        }
      }
      return true;
    };

    specialFn[ID.laser] = function (x, y, i) {
      const powered = gridCharge[i] > 0;
      if (powered || tickCount % 3 === 0) {
        for (let step = 1, bx = x + 1; step < 96 && bx < w; step++, bx++) {
          const bi = y * w + bx, bid = gridId[bi];
          if (bid === 0) { setCell(bx, y, ID.laser_beam); gridLife[bi] = 2; }
          else if (bid === ID.laser_beam) gridLife[bi] = 2;
          else if (bid === ID.glass || bid === ID.stained_glass || bid === ID.reinforced_glass || bid === ID.water) continue;
          else if (bid === ID.solar_panel) { gridCharge[bi] = 4; wake(bx, y); break; }
          else if (bid === ID.diamond) {
            if (y > 1 && gridId[(y - 1) * w + bx] === 0) setCell(bx, y - 1, ID.laser_beam);
            if (y < h - 2 && gridId[(y + 1) * w + bx] === 0) setCell(bx, y + 1, ID.laser_beam);
            continue;
          } else {
            gridTemp[bi] += powered ? 95 : 36; wake(bx, y);
            if (elFlammable[bid] > 0.25 && rand() < 0.18) setCell(bx, y, ID.fire);
            else if (bid === ID.tnt || bid === ID.bomb || bid === ID.nitro) explode(bx, y, 14);
            break;
          }
        }
      }
      return true;
    };

    specialFn[ID.laser_beam] = function (x, y, i) { if (gridLife[i] <= 1) clearCell(x, y); else gridLife[i]--; return true; };

    specialFn[ID.cloner] = function (x, y, i) {
      if (gridMeta[i] === 0) {
        for (let k = 0; k < 4; k++) {
          const nx = x + DX4_D[k], ny = y + DY4_D[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.cloner && nid !== ID.wall && nid !== ID.void &&
              nid !== ID.black_hole && nid !== ID.white_hole && nid !== ID.portal_blue &&
              nid !== ID.portal_orange && nid !== ID.human_head) { gridMeta[i] = nid; break; }
        }
      } else {
        const cloneId = gridMeta[i];
        const isRare = elState[cloneId] === STATE.CREATURE || cloneId === ID.firework || cloneId === ID.meteor ||
          cloneId === ID.bomb || cloneId === ID.balloon || cloneId === ID.nuke || cloneId === ID.bouncy_ball;
        if (rand() < (isRare ? 0.014 : 0.12)) {
          const k = randInt(4);
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) setCell(nx, ny, cloneId);
        }
      }
      return true;
    };

    specialFn[ID.pipe] = function (x, y, i) {
      if (gridMeta[i] === 0) {
        for (let k = 0; k < 3; k++) {
          const nx = x + DX4[k], ny = y + DY4[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && (elState[nid] === STATE.POWDER || elState[nid] === STATE.LIQUID)) {
            gridMeta[i] = nid; clearCell(nx, ny); break;
          }
        }
      } else {
        const carried = gridMeta[i];
        let moved = false;
        for (let k = 0; k < 4; k++) {
          const nx = x + DX_PIPE[k], ny = y + DY_PIPE[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = ny * w + nx;
          if (gridId[ni] === ID.pipe && gridMeta[ni] === 0 && gridUpdated[ni] !== stepStamp) {
            gridMeta[ni] = carried; gridMeta[i] = 0; gridUpdated[ni] = stepStamp; wake(nx, ny); moved = true; break;
          }
        }
        if (!moved) {
          for (let k = 0; k < 3; k++) {
            const nx = x + DX_PIPE[k], ny = y + DY_PIPE[k];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) {
              setCell(nx, ny, carried); gridMeta[i] = 0; break;
            }
          }
        }
      }
      return true;
    };

    specialFn[ID.spring] = function (x, y, i) {
      if (y > 1) {
        const aboveI = i - w, aid = gridId[aboveI];
        if (aid !== 0 && elState[aid] !== STATE.SOLID && aid !== ID.human_head && airRoom()) {
          const tmp = gridTemp[aboveI], pal = gridPal[aboveI], v = gridVar[aboveI], meta = gridMeta[aboveI];
          if (aid === ID.human && y > 2 && gridId[(y - 2) * w + x] === ID.human_head) clearCell(x, y - 2);
          clearCell(x, y - 1);
          spawnFlyingCell(x, y - 2, (rand() - 0.5) * 1.4, -2.8 - rand() * 1.3, aid, tmp, pal, v, 0, meta);
          Audio.playBounce();
          spawnFxParticle(x, y - 1, 0, -2, 245, 178, 96, 10, 2.5);
        }
      }
      return true;
    };

    function fnPortal(x, y, i, id) {
      const destList = id === ID.portal_blue ? orangePortals : bluePortals;
      if (destList.length === 0) return true;
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx, nid = gridId[ni];
        if (nid === 0 || elState[nid] === STATE.SOLID || nid === ID.human_head) continue;
        const destIdx = destList[randInt(destList.length)];
        const dx = destIdx % w, dy = (destIdx / w) | 0;
        for (let e = 0; e < 4; e++) {
          const ex = dx + DX_PIPE[e], ey = dy + DY_PIPE[e];
          if (ex >= 0 && ex < w && ey >= 0 && ey < h && gridId[ey * w + ex] === 0) {
            if (nid === ID.human && ny > 0 && gridId[(ny - 1) * w + nx] === ID.human_head && ey > 0 && gridId[(ey - 1) * w + ex] === 0) {
              moveCell((ny - 1) * w + nx, (ey - 1) * w + ex, nx, ny - 1, ex, ey - 1);
            }
            moveCell(ni, ey * w + ex, nx, ny, ex, ey);
            const col = id === ID.portal_blue ? [255, 168, 76] : [96, 194, 255];
            spawnFxParticle(ex, ey, (rand() - 0.5) * 1.5, (rand() - 0.5) * 1.5, col[0], col[1], col[2], 12, 2.5);
            break;
          }
        }
        break;
      }
      return true;
    }
    specialFn[ID.portal_blue] = fnPortal;
    specialFn[ID.portal_orange] = fnPortal;

    // Special & Toys (NEW: Bouncy Ball, Repulsor, Nanobots, Ice-Nine!)
    specialFn[ID.bouncy_ball] = function (x, y, i) {
      // Launch into ballistic bouncing flight when falling fast or nudged!
      if (!zeroG && y < h - 1 && gridId[i + w] === 0 && airRoom()) {
        const pal = gridPal[i], vx = gridVx[i] || ((rand() - 0.5) * 3);
        clearCell(x, y);
        spawnFlyingCell(x, y, vx, 1.4, ID.bouncy_ball, 22, pal, 0, 0, 0);
        return true;
      }
      if (hasWind) {
        const wx = getWindX(x, y);
        if (Math.abs(wx) > 0.6 && airRoom()) {
          const pal = gridPal[i];
          clearCell(x, y);
          spawnFlyingCell(x, y - 1, wx * 0.9, -1.6, ID.bouncy_ball, 22, pal, 0, 0, 0);
          return true;
        }
      }
      return true;
    };

    specialFn[ID.repulsor] = function (x, y) {
      for (let s = 0; s < 10; s++) {
        const rx = randInt(23) - 11, ry = randInt(23) - 11;
        if (rx === 0 && ry === 0) continue;
        const px = x + rx, py = y + ry;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const pi = py * w + px, pid = gridId[pi];
        if (pid === 0 || elState[pid] === STATE.SOLID || pid === ID.human_head) continue;
        const dist = Math.hypot(rx, ry);
        if (dist < 10 && rand() < 0.35 && airRoom()) {
          const tmp = gridTemp[pi], pal = gridPal[pi], v = gridVar[pi];
          clearCell(px, py);
          spawnFlyingCell(px, py, (rx / dist) * 3.4, (ry / dist) * 3.4 - 0.5, pid, tmp, pal, v, 0, 0);
        }
      }
      return true;
    };

    specialFn[ID.ice_nine] = function (x, y) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx, nid = gridId[ni];
        if (nid === ID.water || nid === ID.salt_water || nid === ID.heavy_water || nid === ID.milk || nid === ID.juice) {
          setCell(nx, ny, ID.ice_nine);
          gridUpdated[ni] = 0; // Allow rapid chain crystallization!
          if (rand() < 0.12) spawnFxParticle(nx, ny, 0, -0.5, 138, 224, 255, 10, 2);
        }
      }
      return true;
    };

    specialFn[ID.nanobots] = function (x, y, i) {
      // Extinguish fire, clean acid/rust/virus, repair damaged iron!
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx, nid = gridId[ni];
        if (nid === ID.fire || nid === ID.blue_fire || nid === ID.purple_fire || nid === ID.virus || nid === ID.gray_goo) {
          clearCell(nx, ny);
          spawnFxParticle(nx, ny, 0, -0.8, 108, 242, 232, 12, 2);
          return true;
        }
        if (nid === ID.rust && rand() < 0.25) { setCell(nx, ny, ID.iron); return true; }
        if (nid === ID.oxidized_copper && rand() < 0.25) { setCell(nx, ny, ID.copper); return true; }
      }
      const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
      return true;
    };

    specialFn[ID.void] = function (x, y) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid !== 0 && nid !== ID.void && nid !== ID.wall && nid !== ID.black_hole && nid !== ID.white_hole) clearCell(nx, ny);
      }
      return true;
    };

    specialFn[ID.black_hole] = function (x, y) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid !== 0 && nid !== ID.black_hole && nid !== ID.wall && nid !== ID.void && nid !== ID.white_hole) clearCell(nx, ny);
      }
      for (let s = 0; s < 10; s++) {
        const rx = randInt(25) - 12, ry = randInt(25) - 12;
        if (rx === 0 && ry === 0) continue;
        const px = x + rx, py = y + ry;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const pi = py * w + px, pid = gridId[pi];
        if (pid === 0 || elState[pid] === STATE.SOLID || pid === ID.human_head) continue;
        const tx = px + (rx > 0 ? -1 : (rx < 0 ? 1 : 0));
        const ty = py + (ry > 0 ? -1 : (ry < 0 ? 1 : 0));
        if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
      }
      return true;
    };

    specialFn[ID.white_hole] = function (x, y) {
      for (let s = 0; s < 8; s++) {
        const rx = randInt(21) - 10, ry = randInt(21) - 10;
        if (rx === 0 && ry === 0) continue;
        const px = x + rx, py = y + ry;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const pi = py * w + px, pid = gridId[pi];
        if (pid === 0 || elState[pid] === STATE.SOLID || pid === ID.human_head) continue;
        const tx = px + (rx > 0 ? 1 : (rx < 0 ? -1 : 0));
        const ty = py + (ry > 0 ? 1 : (ry < 0 ? -1 : 0));
        if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
      }
      if (rand() < 0.04) {
        const d = randInt(8);
        const nx = x + DX8[d], ny = y + DY8[d];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && gridId[ny * w + nx] === 0) {
          const gifts = [ID.star_dust, ID.glitter, ID.fairy_dust, ID.plasma, ID.spark];
          setCell(nx, ny, gifts[randInt(gifts.length)]);
        }
      }
      return true;
    };

    specialFn[ID.antimatter] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid !== 0 && nid !== ID.antimatter && nid !== ID.stasis) {
          clearCell(x, y); clearCell(nx, ny);
          explode(x, y, 22, { heat: 2800, color: [252, 118, 240] });
          return true;
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.strange_matter] = function (x, y, i, id) {
      if (rand() < 0.05) {
        const k = randInt(4);
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.strange_matter && nid !== ID.wall && nid !== ID.void && nid !== ID.stasis && nid !== ID.crystal) {
            setCell(nx, ny, rand() < 0.65 ? ID.crystal : ID.strange_matter);
            spawnFxParticle(nx, ny, 0, -0.8, 128, 244, 214, 12, 2);
          }
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.stasis] = function (x, y) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const ni = ny * w + nx;
            if (gridId[ni] !== 0 && gridId[ni] !== ID.stasis) gridUpdated[ni] = stepStamp;
          }
        }
      }
      return true;
    };

    specialFn[ID.superconductor] = function (x, y, i) {
      if (gridCharge[i] > 0) {
        gridTemp[i] = -140;
        for (let dy = 1; dy <= 6; dy++) {
          const ny = y - dy;
          if (ny < 1) break;
          const ni = ny * w + x, nid = gridId[ni];
          if (nid === ID.gold || nid === ID.silver || nid === ID.rust || nid === ID.uranium) {
            if (dy < 4 && gridId[(ny - 1) * w + x] === 0) moveCell(ni, (ny - 1) * w + x, x, ny, x, ny - 1);
            else gridUpdated[ni] = stepStamp;
          }
        }
      }
      return true;
    };

    specialFn[ID.midas] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4_D[k], ny = y + DY4_D[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid !== 0 && nid !== ID.midas && nid !== ID.gold && nid !== ID.wall && nid !== ID.void && rand() < 0.25) {
          setCell(nx, ny, ID.gold);
          spawnFxParticle(nx, ny, 0, -0.7, 255, 218, 96, 12, 2);
          if (rand() < 0.45) { clearCell(x, y); return true; }
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.gray_goo] = function (x, y, i, id) {
      if (rand() < 0.045) {
        const k = randInt(4);
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.gray_goo && !elAcidResist[nid]) setCell(nx, ny, ID.gray_goo);
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.fairy_dust] = function (x, y, i, id) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4_D[k], ny = y + DY4_D[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if (nid === 0 || nid === ID.fairy_dust) continue;
        let target = 0;
        if (nid === ID.sand || nid === ID.wet_sand) target = ID.gold;
        else if (nid === ID.rock || nid === ID.gravel) target = ID.crystal;
        else if (nid === ID.dirt || nid === ID.mud) target = ID.flower;
        else if (nid === ID.water) target = ID.bubble;
        else if (nid === ID.snow || nid === ID.ice) target = ID.rainbow;
        else if (nid === ID.charcoal || nid === ID.ash) target = ID.ember;
        else if (nid === ID.wood) target = ID.leaf;
        else if (nid === ID.copper) target = ID.oxidized_copper;
        if (target) {
          setCell(nx, ny, target); clearCell(x, y);
          spawnFxParticle(nx, ny, 0, -1, 255, 224, 152, 16, 2.5);
          Audio.playPop(true);
          return true;
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // -----------------------------------------------------------------------
    // v3.0 elements
    // -----------------------------------------------------------------------
    function isHot(i) {
      return gridTemp[i] >= 150 || gridCharge[i] > 0;
    }

    function hasGroundBelow(x, y) {
      if (y >= h - 1) return true;
      const id = gridId[(y + 1) * w + x];
      return id !== 0 && elState[id] !== STATE.GAS && elState[id] !== STATE.ENERGY;
    }

    // Dynamite: any heat or spark lights the fuse; it blows a second later.
    specialFn[ID.dynamite] = function (x, y, i, id) {
      if (gridLife[i] === 0 && isHot(i)) gridLife[i] = 55;
      if (gridLife[i] > 0) {
        if (--gridLife[i] === 0) { clearCell(x, y); explode(x, y, 13); return true; }
        if (rand() < 0.35) spawnFxParticle(x, y - 0.5, (rand() - 0.5) * 1.4, -1.2 - rand(), 255, 226, 120, 10, 2);
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.grenade] = function (x, y, i, id) {
      if (isHot(i) || --gridLife[i] === 0) { clearCell(x, y); explode(x, y, 11); return true; }
      if (gridLife[i] < 40 && (gridLife[i] & 7) === 0) spawnFxParticle(x, y, 0, -0.6, 255, 80, 60, 6, 3);
      stepPowder(x, y, i, id);
      return true;
    };

    // Rocket: short countdown, then climbs two cells per tick until it hits.
    specialFn[ID.rocket] = function (x, y, i) {
      if (gridMeta[i] > 0) {
        gridMeta[i]--;
        if (!zeroG && !hasGroundBelow(x, y)) moveCell(i, i + w, x, y, x, y + 1);
        return true;
      }
      const boom = () => { clearCell(x, y); explode(x, y, 10, { color: [255, 196, 110] }); return true; };
      if (--gridLife[i] === 0) return boom();
      const nx = Math.max(0, Math.min(w - 1, x + (rand() < 0.12 ? (rand() < 0.5 ? -1 : 1) : 0)));
      for (let s = 1; s <= 2; s++) {
        const ty = y - s;
        if (ty < 2) return boom();
        const above = gridId[ty * w + nx];
        if (above !== 0 && elState[above] !== STATE.GAS && elState[above] !== STATE.ENERGY) return boom();
      }
      moveCell(i, (y - 2) * w + nx, x, y, nx, y - 2);
      if (gridId[i] === 0 && rand() < 0.6) { setCell(x, y, rand() < 0.5 ? ID.fire : ID.smoke); gridLife[i] = 8 + randInt(10); }
      spawnFxParticle(nx, y - 1, (rand() - 0.5) * 0.8, 1.6 + rand(), 255, 190, 90, 12, 3);
      return true;
    };

    function cryoBurst(cx, cy, radius) {
      const r2 = radius * radius;
      for (let y = Math.max(0, cy - radius); y <= Math.min(h - 1, cy + radius); y++) {
        for (let x = Math.max(0, cx - radius); x <= Math.min(w - 1, cx + radius); x++) {
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r2) continue;
          const i = y * w + x, id = gridId[i];
          if (id === 0) {
            if (rand() < 0.04) setCell(x, y, ID.snow);
            continue;
          }
          if (elIsWaterLike[id]) { transformCell(i, ID.ice, false); gridTemp[i] = -90; }
          else if (FIRE_KEYS.includes(LIST[id].key) || id === ID.ember) clearCell(x, y);
          else if (elState[id] === STATE.LIQUID && elTempLow[id] > 100) transformCell(i, elStateLowId[id], false);
          else { gridTemp[i] = Math.min(gridTemp[i], -40); wake(x, y); }
        }
      }
      spawnRing(cx, cy, radius * 1.3, 170, 228, 255);
      for (let k = 0; k < 24; k++) {
        const a = rand() * Math.PI * 2, spd = 1 + rand() * 4;
        spawnFxParticle(cx, cy, Math.cos(a) * spd, Math.sin(a) * spd, 196, 238, 255, 22, 3);
      }
      shakeMag = Math.min(16, shakeMag + 4);
      Audio.playShatter && Audio.playShatter();
    }

    // Counts cells fallen in gridMeta and reports when the bomb has touched down.
    function fallAndLand(x, y, i, id, minFall) {
      if (!zeroG && !hasGroundBelow(x, y)) {
        gridMeta[i]++;
        stepPowder(x, y, i, id);
        return false;
      }
      return gridMeta[i] >= minFall;
    }

    specialFn[ID.ice_bomb] = function (x, y, i, id) {
      if (isHot(i) || --gridLife[i] === 0 || fallAndLand(x, y, i, id, 3)) {
        if (gridId[i] === ID.ice_bomb) { clearCell(x, y); cryoBurst(x, y, 16); }
      }
      return true;
    };

    specialFn[ID.water_bomb] = function (x, y, i, id) {
      if (!isHot(i) && !fallAndLand(x, y, i, id, 6)) return true;
      if (gridId[i] !== ID.water_bomb) return true;
      clearCell(x, y);
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const d2 = dx * dx + dy * dy, tx = x + dx, ty = y + dy;
          if (d2 > 36 || tx < 0 || tx >= w || ty < 0 || ty >= h || gridId[ty * w + tx] !== 0) continue;
          if (d2 > 16 && rand() < 0.5) spawnFlyingCell(tx, ty, dx * 0.34, dy * 0.2 - 1.1, ID.water, 18, 0, 0, 0, 0);
          else setCell(tx, ty, ID.water);
        }
      }
      Audio.playSplash && Audio.playSplash();
      return true;
    };

    specialFn[ID.seed_bomb] = function (x, y, i, id) {
      if (!isHot(i) && !fallAndLand(x, y, i, id, 6)) return true;
      if (gridId[i] !== ID.seed_bomb) return true;
      clearCell(x, y);
      // Plant grass and flowers on the bare ground around the landing spot.
      for (let dx = -16; dx <= 16; dx++) {
        const tx = x + dx;
        if (tx < 0 || tx >= w) continue;
        for (let ty = Math.max(1, y - 8); ty < Math.min(h, y + 9); ty++) {
          const ground = gridId[ty * w + tx];
          if (ground === 0 || gridId[(ty - 1) * w + tx] !== 0) continue;
          if ((ground === ID.dirt || ground === ID.mud || ground === ID.sand) && rand() < 0.75) {
            const pick = rand();
            setCell(tx, ty - 1, pick < 0.6 ? ID.grass : (pick < 0.9 ? ID.flower : ID.seed));
          }
          break;
        }
      }
      for (let k = 0; k < 18; k++) {
        spawnFlyingCell(x, y - 1, (rand() - 0.5) * 4, -1.2 - rand() * 2, ID.seed, 22, 0, 0, 0, 0);
      }
      Audio.playChime();
      return true;
    };

    // Implosion: sits still, drags loose matter inwards, then bursts.
    specialFn[ID.implosion_bomb] = function (x, y, i, id) {
      const life = --gridLife[i];
      if (life === 0 || gridTemp[i] >= 600) { clearCell(x, y); explode(x, y, 15, { color: [190, 130, 255] }); return true; }
      if (life > 45) { stepPowder(x, y, i, id); return true; }
      for (let n = 0; n < 40; n++) {
        const a = rand() * Math.PI * 2, d = 6 + rand() * 20;
        const tx = Math.round(x + Math.cos(a) * d), ty = Math.round(y + Math.sin(a) * d * 0.8);
        if (tx < 0 || tx >= w || ty < 0 || ty >= h) continue;
        const ti = ty * w + tx, tid = gridId[ti];
        const st = elState[tid];
        if (tid === 0 || (st !== STATE.POWDER && st !== STATE.LIQUID && st !== STATE.CREATURE)) continue;
        const temp = gridTemp[ti], pal = gridPal[ti], v = gridVar[ti];
        if (spawnFlyingCell(tx, ty, (x - tx) * 0.11, (y - ty) * 0.11 - 0.9, tid, temp, pal, v, 0, 0)) clearCell(tx, ty);
      }
      spawnFxParticle(x + (rand() - 0.5) * 30, y + (rand() - 0.5) * 24, 0, 0, 180, 130, 255, 8, 3);
      return true;
    };

    // Paint flows, then dries once it has something to rest on.
    specialFn[ID.paint] = function (x, y, i, id) {
      const below = y < h - 1 ? gridId[i + w] : ID.wall;
      if (below === ID.dried_paint || elState[below] === STATE.SOLID) {
        if (++gridMeta[i] > 240 && rand() < 0.02) {
          const pal = gridPal[i];
          setCell(x, y, ID.dried_paint);
          gridPal[i] = pal;
          return true;
        }
      }
      stepLiquid(x, y, i, id);
      return true;
    };

    // Ferrofluid and filings hang in place while a magnet holds them.
    function fnMagnetic(x, y, i, id) {
      if (gridMeta[i] > 0) {
        gridMeta[i]--;
        wake(x, y);
        return true;
      }
      if (id === ID.ferrofluid) stepLiquid(x, y, i, id);
      else stepPowder(x, y, i, id);
      return true;
    }
    specialFn[ID.ferrofluid] = fnMagnetic;
    specialFn[ID.iron_filings] = fnMagnetic;

    function attractMagnetics(x, y) {
      const R = 12;
      // Walk from the nearest rows outwards so a column can rise together.
      for (let d = 1; d <= R; d++) {
        for (let dy = -d; dy <= d; dy++) {
          for (let dx = -d; dx <= d; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
            const px = x + dx, py = y + dy;
            if (px < 0 || px >= w || py < 0 || py >= h) continue;
            const pi = py * w + px, pid = gridId[pi];
            if (pid !== ID.ferrofluid && pid !== ID.iron_filings) continue;
            gridMeta[pi] = 3;
            wake(px, py);
            if (rand() > 0.3) continue;
            const tx = px - Math.sign(dx), ty = py - Math.sign(dy);
            if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
          }
        }
      }
    }

    specialFn[ID.resin] = function (x, y, i, id) {
      if (++gridLife[i] > 620 && rand() < 0.012) {
        setCell(x, y, ID.amber);
        notifyDiscover(ID.amber);
        return true;
      }
      stepLiquid(x, y, i, id);
      return true;
    };

    specialFn[ID.fertilizer] = function (x, y, i, id) {
      if (gridTemp[i] >= 220) { clearCell(x, y); explode(x, y, 9); return true; }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.extinguisher] = function (x, y, i, id) {
      let used = false;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const tx = x + dx, ty = y + dy;
          if (tx < 0 || tx >= w || ty < 0 || ty >= h) continue;
          const ti = ty * w + tx, tid = gridId[ti];
          if (tid === ID.fire || tid === ID.blue_fire || tid === ID.purple_fire) { clearCell(tx, ty); used = true; }
          else if (tid === ID.ember) { setCell(tx, ty, ID.charcoal); used = true; }
          else if (tid !== 0 && gridTemp[ti] > 200 && !elKeepsTemp[tid]) { gridTemp[ti] = 60; wake(tx, ty); }
        }
      }
      if (used && rand() < 0.3) { setCell(x, y, ID.smoke); return true; }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.pop_rocks] = function (x, y, i, id) {
      let wet = false;
      for (let k = 0; k < 4 && !wet; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        wet = elIsWaterLike[nid] === 1 || nid === ID.soda || nid === ID.juice || nid === ID.milk;
      }
      if (wet && rand() < 0.06) {
        spawnFxParticle(x, y, (rand() - 0.5) * 2, -1.5 - rand(), 255, 140, 200, 14, 2.5);
        Audio.playPop(true);
        if (rand() < 0.35) { clearCell(x, y); return true; }
        if (spawnFlyingCell(x, y - 1, (rand() - 0.5) * 3, -2 - rand() * 1.6, id, gridTemp[i], gridPal[i], gridVar[i], 0, 0)) {
          clearCell(x, y);
          return true;
        }
      }
      stepPowder(x, y, i, id);
      return true;
    };

    const SURPRISES = [ID.water, ID.lava, ID.slime, ID.gold, ID.diamond, ID.flower, ID.firefly, ID.popcorn_kernel,
      ID.confetti, ID.glitter, ID.bouncy_ball, ID.snow, ID.honey, ID.butterfly, ID.frog, ID.gunpowder, ID.paint,
      ID.soap, ID.seed, ID.marshmallow];
    specialFn[ID.mystery_powder] = function (x, y, i, id) {
      if (hasGroundBelow(x, y) && rand() < 0.08) {
        const next = SURPRISES[randInt(SURPRISES.length)];
        setCell(x, y, next);
        spawnFxParticle(x, y, (rand() - 0.5), -1.2, 210, 160, 255, 16, 3);
        return true;
      }
      stepPowder(x, y, i, id);
      return true;
    };

    // One ground step in direction gridMeta (1 right, 2 left), climbing 1 cell.
    function walk(x, y, i) {
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < 0.05) dir = -dir;
      const nx = x + dir;
      gridMeta[i] = dir === 1 ? 1 : 2;
      if (nx >= 0 && nx < w) {
        if (gridId[y * w + nx] === 0) { moveCell(i, y * w + nx, x, y, nx, y); return; }
        if (y > 0 && gridId[(y - 1) * w + nx] === 0) { moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1); return; }
      }
      gridMeta[i] = dir === 1 ? 2 : 1;
    }

    function fallIfAirborne(x, y, i) {
      if (zeroG || y >= h - 1 || gridId[i + w] !== 0) return false;
      moveCell(i, i + w, x, y, x, y + 1);
      return true;
    }

    specialFn[ID.zombie] = function (x, y, i) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const tx = x + dx, ty = y + dy;
          if (tx < 0 || tx >= w || ty < 0 || ty >= h || gridId[ty * w + tx] !== ID.human) continue;
          if (rand() < 0.08) {
            if (ty > 0 && gridId[(ty - 1) * w + tx] === ID.human_head) clearCell(tx, ty - 1);
            setCell(tx, ty, ID.zombie);
            notifyDiscover(ID.zombie);
            Audio.playPop(false);
            return true;
          }
        }
      }
      if (fallIfAirborne(x, y, i) || rand() < 0.72) return true;
      for (let sx = 1; sx <= 24; sx++) {
        if (x + sx < w && gridId[y * w + x + sx] === ID.human) { gridMeta[i] = 1; break; }
        if (x - sx >= 0 && gridId[y * w + x - sx] === ID.human) { gridMeta[i] = 2; break; }
      }
      walk(x, y, i);
      return true;
    };

    specialFn[ID.rabbit] = function (x, y, i) {
      for (let k = 0; k < 4; k++) {
        const nx = x + DX4[k], ny = y + DY4[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nid = gridId[ny * w + nx];
        if ((nid === ID.grass || nid === ID.flower || nid === ID.wheat || nid === ID.dandelion) && rand() < 0.02) {
          clearCell(nx, ny);
          Audio.playPop(true);
          if (++gridLife[i] >= 6) {
            gridLife[i] = 0;
            let family = 0;
            for (let sx = -12; sx <= 12; sx++) if (x + sx >= 0 && x + sx < w && gridId[y * w + x + sx] === ID.rabbit) family++;
            if (family < 4 && y > 0 && gridId[i - w] === 0) setCell(x, y - 1, ID.rabbit);
          }
          return true;
        }
      }
      if (fallIfAirborne(x, y, i) || rand() < 0.8) return true;
      if (rand() < 0.25 && y > 2 && gridId[i - w] === 0 && gridId[i - w * 2] === 0) {
        moveCell(i, i - w * 2, x, y, x, y - 2);
        return true;
      }
      walk(x, y, i);
      return true;
    };

    specialFn[ID.penguin] = function (x, y, i) {
      if (rand() < 0.6) return true;
      const above = y > 0 ? gridId[i - w] : 0;
      if (elIsWaterLike[above]) { swapCells(i, i - w, x, y, x, y - 1); return true; }
      if (fallIfAirborne(x, y, i)) return true;
      const dir = gridMeta[i] === 2 ? -1 : 1;
      const nx = x + dir;
      if (nx >= 0 && nx < w && elIsWaterLike[gridId[y * w + nx]]) { swapCells(i, y * w + nx, x, y, nx, y); return true; }
      walk(x, y, i);
      return true;
    };

    specialFn[ID.lily_pad] = function (x, y, i, id) {
      if (rand() < 0.0006 && y > 0 && gridId[i - w] === 0) {
        spawnFlyingCell(x, y - 1, (rand() - 0.5) * 0.8, -1.4, ID.petal, 22, randInt(3), 0, 0, 0);
      }
      stepPowder(x, y, i, id);
      return true;
    };

    specialFn[ID.dandelion] = function (x, y, i, id) {
      if (!hasGroundBelow(x, y)) { stepPowder(x, y, i, id); return true; }
      if (rand() < 0.008 && y > 1 && gridId[i - w] === 0) {
        spawnFlyingCell(x, y - 1, (rand() - 0.5) * 2.4 + getWindX(x, y) * 0.5, -1.8 - rand(), ID.pollen, 22, 0, 0, 0, 0);
      }
      return true;
    };

    // Trees: the sapling climbs, leaving a trunk, then opens its crown.
    function crown(cx, cy, rx, ry, leafId, fill) {
      for (let dy = -ry; dy <= ry; dy++) {
        for (let dx = -rx; dx <= rx; dx++) {
          if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1.05) continue;
          const tx = cx + dx, ty = cy + dy;
          if (tx >= 0 && tx < w && ty >= 0 && ty < h && gridId[ty * w + tx] === 0 && rand() < fill) setCell(tx, ty, leafId);
        }
      }
    }

    function fnTree(x, y, i, id) {
      if (gridMeta[i] === 0) {
        const below = y < h - 1 ? gridId[i + w] : 0;
        if (below === ID.dirt || below === ID.mud || below === ID.grass || below === ID.moss) gridMeta[i] = 1;
        else { stepPowder(x, y, i, id); return true; }
      }
      if (rand() >= 0.12) return true;
      const pine = id === ID.pine_sapling;
      const leaf = pine ? ID.pine_needles : ID.blossom;
      const budget = gridLife[i];
      const above = y > 1 ? gridId[i - w] : ID.wall;
      if (budget <= 1 || (above !== 0 && above !== leaf)) {
        setCell(x, y, leaf);
        if (pine) crown(x, y, 1, 2, leaf, 0.95);
        else {
          crown(x, y - 1, 6, 4, leaf, 0.86);
          crown(x - 5, y + 2, 3, 2, leaf, 0.8);
          crown(x + 5, y + 2, 3, 2, leaf, 0.8);
        }
        return true;
      }
      setCell(x, y, ID.wood);
      setCell(x, y - 1, id);
      gridLife[i - w] = budget - 1;
      gridMeta[i - w] = 1;
      if (pine && budget < 11 && (budget & 1) === 0) {
        const half = 1 + (budget >> 1);
        for (let dx = -half; dx <= half; dx++) {
          const tx = x + dx;
          if (dx === 0 || tx < 0 || tx >= w) continue;
          if (gridId[y * w + tx] === 0) setCell(tx, y, leaf);
          if (Math.abs(dx) < half - 1 && gridId[(y - 1) * w + tx] === 0) setCell(tx, y - 1, leaf);
        }
      }
      return true;
    }
    specialFn[ID.cherry_sapling] = fnTree;
    specialFn[ID.pine_sapling] = fnTree;

    specialFn[ID.blossom] = function (x, y, i) {
      if (rand() < 0.0004 && y < h - 1 && gridId[i + w] === 0) {
        spawnFlyingCell(x, y + 1, (rand() - 0.5) * 0.9, 0.1, ID.petal, 22, randInt(3), 0, 0, 0);
      }
      return true;
    };

    // Drifting orbs: keep a heading, turn now and then, bounce off matter.
    function drift(x, y, i, liftBias) {
      let dir = gridMeta[i] % 9;
      if (dir === 0 || rand() < 0.08) dir = 1 + randInt(8);
      let dx = DX8[dir - 1], dy = DY8[dir - 1];
      if (liftBias !== 0 && rand() < 0.5) dy = liftBias;
      const nx = x + dx, ny = y + dy;
      gridMeta[i] = dir;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) { gridMeta[i] = 0; return; }
      const ni = ny * w + nx;
      if (gridId[ni] === 0 || elState[gridId[ni]] === STATE.GAS) swapCells(i, ni, x, y, nx, ny);
      else gridMeta[i] = 0;
    }

    specialFn[ID.ball_lightning] = function (x, y, i) {
      if (--gridLife[i] === 0) { clearCell(x, y); return true; }
      for (let k = 0; k < 8; k++) {
        const nx = x + DX8[k], ny = y + DY8[k];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx, nid = gridId[ni];
        if (nid === 0) continue;
        if (elConduct[nid] > 0 && gridCharge[ni] === 0) { gridCharge[ni] = 4; wake(nx, ny); }
        if (elFuse[nid]) gridTemp[ni] = 600;
        if (elFlammable[nid] > 0 && rand() < 0.18) setCell(nx, ny, ID.fire);
      }
      if (rand() < 0.3) spawnFxParticle(x, y, (rand() - 0.5) * 3, (rand() - 0.5) * 3, 180, 214, 255, 9, 2);
      if (rand() < 0.45) drift(x, y, i, 0);
      return true;
    };

    specialFn[ID.wisp] = function (x, y, i) {
      if (--gridLife[i] === 0) { clearCell(x, y); return true; }
      let ground = 0;
      for (let d = 1; d <= 22 && !ground; d++) if (y + d >= h || gridId[(y + d) * w + x] !== 0) ground = d;
      if (rand() < 0.2) drift(x, y, i, ground && ground < 12 ? -1 : (ground ? 0 : 1));
      else gridTemp[i] = AMBIENT_TEMP;
      return true;
    };

    specialFn[ID.mini_sun] = function (x, y, i) {
      gridTemp[i] = 900;
      for (let n = 0; n < 16; n++) {
        const tx = x + randInt(23) - 11, ty = y + randInt(23) - 11;
        if (tx < 0 || tx >= w || ty < 0 || ty >= h) continue;
        const ti = ty * w + tx, tid = gridId[ti];
        if (tid === 0 || tid === ID.mini_sun) continue;
        gridTemp[ti] = Math.min(1400, gridTemp[ti] + 45);
        wake(tx, ty);
      }
      if (rand() < 0.08) spawnFxParticle(x, y, (rand() - 0.5) * 2, (rand() - 0.5) * 2, 255, 220, 120, 18, 3);
      return true;
    };

    specialFn[ID.geyser] = function (x, y, i) {
      gridLife[i] = (gridLife[i] + 1) % 300;
      if (gridLife[i] < 60 && y > 2 && elState[gridId[i - w]] !== STATE.SOLID) {
        spawnFlyingCell(x, y - 1, (rand() - 0.5) * 0.9, -3.4 - rand() * 1.4, ID.water, 60, 0, 0, 0, 0);
        if (rand() < 0.2 && gridId[i - w] === 0) setCell(x, y - 1, ID.steam);
      }
      return true;
    };

    specialFn[ID.volcano_vent] = function (x, y, i) {
      gridLife[i] = (gridLife[i] + 1) % 420;
      if (gridLife[i] < 90 && y > 2 && elState[gridId[i - w]] !== STATE.SOLID) {
        if (rand() < 0.45) spawnFlyingCell(x, y - 1, (rand() - 0.5) * 2.2, -2.4 - rand() * 2, ID.lava, 1280, randInt(3), 0, 0, 0);
        if (rand() < 0.12 && gridId[i - w] === 0) setCell(x, y - 1, rand() < 0.5 ? ID.smoke : ID.ash);
      }
      return true;
    };

    specialFn[ID.firework_battery] = function (x, y, i) {
      if (++gridLife[i] >= 70) {
        gridLife[i] = 0;
        if (y > 1 && gridId[i - w] === 0) { setCell(x, y - 1, ID.firework); Audio.playPop(false); }
      }
      return true;
    };

    // -----------------------------------------------------------------------
    // Ultra-Light Chunked Simulation Tick
    // -----------------------------------------------------------------------
    function step() {
      tickCount++;
      siphonBudget = 12;
      blastsThisTick = 0;
      if ((tickCount & 7) === 0) rainbowHueTick++;
      stepStamp++;
      if (stepStamp > 254) {
        gridUpdated.fill(0);
        stepStamp = 1;
      }

      stepWind();
      stepShockwaves();
      stepFlyingCells();
      stepBlastFx();
      if (grabActive) tickGrab();
      if ((tickCount & 7) === 0) stepWeathering();
      if ((tickCount & 7) === 4) stepSlowEcology();

      // Swap active chunk buffers
      const tmp = chunkNow;
      chunkNow = chunkNext;
      chunkNext = tmp;
      chunkNext.fill(0);

      // Rescan portals / Wi-Fi ONLY when dirty!
      if (portalsDirty || wifiDirty) {
        if (portalsDirty) { bluePortals.length = 0; orangePortals.length = 0; }
        if (wifiDirty) { wifiNodes.length = 0; }
        for (let i = 0; i < size; i++) {
          const cid = gridId[i];
          if (portalsDirty) {
            if (cid === ID.portal_blue) bluePortals.push(i);
            else if (cid === ID.portal_orange) orangePortals.push(i);
          }
          if (wifiDirty && cid === ID.wifi) wifiNodes.push(i);
        }
        portalsDirty = false;
        wifiDirty = false;
      }

      const flip = (tickCount & 1) === 1;
      const doHeat = (tickCount & 1) === 0;
      let awakeCount = 0;

      for (let cy = ch - 1; cy >= 0; cy--) {
        const yMax = Math.min(h - 1, (cy + 1) * CHUNK_SIZE - 1);
        const yMin = cy * CHUNK_SIZE;
        const cRow = cy * cw;

        for (let cxi = 0; cxi < cw; cxi++) {
          const cx = flip ? (cw - 1 - cxi) : cxi;
          const ci = cRow + cx;
          if (!chunkNow[ci]) continue;
          awakeCount++;

          const xMin = cx * CHUNK_SIZE;
          const xMax = Math.min(w - 1, xMin + CHUNK_SIZE - 1);

          for (let y = yMax; y >= yMin; y--) {
            const row = y * w;
            for (let x = flip ? xMax : xMin; flip ? (x >= xMin) : (x <= xMax); flip ? x-- : x++) {
              const i = row + x;
              const id = gridId[i];

              if (id === 0) {
                if (doHeat) {
                  const dt = AMBIENT_TEMP - gridTemp[i];
                  if (dt > 1.2 || dt < -1.2) {
                    gridTemp[i] += dt * 0.08;
                    chunkNext[ci] = 1;
                  } else if (dt !== 0) {
                    gridTemp[i] = AMBIENT_TEMP;
                  }
                }
                continue;
              }

              if (gridUpdated[i] === stepStamp) continue;
              // Deep inside a body of one liquid nothing can happen: every other tick is enough.
              if (!doHeat && elState[id] === STATE.LIQUID && gridCharge[i] === 0 && x > 0 && x < w - 1 && y > 0 && y < h - 1 &&
                  gridId[i - w] === id && gridId[i + w] === id && gridId[i - 1] === id && gridId[i + 1] === id) continue;
              if (elAlwaysWake[id]) chunkNext[ci] = 1;

              // 1. Half-rate thermal conduction + Liquid Thermal Convection!
              if (doHeat) {
                const hc = elHeatCond[id];
                const tSelf = gridTemp[i];
                if (x < w - 1) {
                  const ni = i + 1;
                  const diff = tSelf - gridTemp[ni];
                  if (diff > 1.0 || diff < -1.0) {
                    const hcN = elHeatCond[gridId[ni]];
                    const k = (hc < hcN ? hc : hcN) * 1.4;
                    const flow = diff * k;
                    gridTemp[i] -= flow;
                    gridTemp[ni] += flow;
                    if (diff > 2.0 || diff < -2.0) { wake(x, y); wake(x + 1, y); }
                  }
                }
                if (y > 0) {
                  const ni = i - w;
                  const nid = gridId[ni];
                  const diff = gridTemp[i] - gridTemp[ni];
                  if (diff > 1.0 || diff < -1.0) {
                    const hcN = elHeatCond[nid];
                    const k = (hc < hcN ? hc : hcN) * 1.4;
                    const flow = diff * k;
                    gridTemp[i] -= flow;
                    gridTemp[ni] += flow;
                    if (diff > 2.0 || diff < -2.0) { wake(x, y); wake(x, y - 1); }
                  }
                  // REAL THERMAL CONVECTION: Hotter liquid rises above cooler same liquid!
                  if (nid === id && elState[id] === STATE.LIQUID && diff > 10 && rand() < 0.24) {
                    swapCells(i, ni, x, y, x, y - 1);
                    continue;
                  }
                }
                if (!elKeepsTemp[id]) {
                  const dt = AMBIENT_TEMP - gridTemp[i];
                  if (dt > 1.0 || dt < -1.0) {
                    gridTemp[i] += dt * (id === ID.steam ? 0.0012 : 0.0044);
                    chunkNext[ci] = 1;
                  }
                }
              }

              // 2. Electricity propagation (respecting one-way Diode & NOT Inverter!)
              if (gridCharge[i] > 0) {
                chunkNext[ci] = 1;
                if (gridCharge[i] === 4 && id !== ID.diode && id !== ID.inverter) {
                  for (let k = 0; k < 4; k++) {
                    const nx = x + DX4[k], ny = y + DY4[k];
                    if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                    const ni = ny * w + nx;
                    const nid = gridId[ni];
                    if (nid !== 0 && elConduct[nid] > 0 && gridCharge[ni] === 0) {
                      // Diode only accepts input from its left!
                      if (nid === ID.diode && k !== 1) continue;
                      gridCharge[ni] = 4;
                      wake(nx, ny);
                    }
                  }
                }
                gridCharge[i]--;
              }

              // 3. Temperature phase changes & auto-ignition
              const temp = gridTemp[i];
              if (elHasTempHigh[id] && temp >= elTempHigh[id]) {
                if (id === ID.salt_water) {
                  transformCell(i, rand() < 0.28 ? ID.salt : ID.steam, true);
                  continue;
                }
                if (id === ID.bacon && y < h - 1 && gridId[i + w] === 0) setCell(x, y + 1, ID.cooking_oil);
                if (id === ID.wet_sponge && y > 0 && gridId[i - w] === 0) setCell(x, y - 1, ID.steam);
                transformCell(i, elStateHighId[id], true);
                continue;
              }
              if (elHasTempLow[id] && temp <= elTempLow[id]) {
                // Molten drops stay liquid while falling, so no rock hangs mid-air.
                const airborneMelt = elTempLow[id] > 100 && elState[id] === STATE.LIQUID &&
                  y < h - 1 && gridId[i + w] === 0 && !zeroG;
                if (!airborneMelt) {
                  transformCell(i, elStateLowId[id], true);
                  continue;
                }
              }
              const flam = elFlammable[id];
              if (flam > 0 && temp >= elBurnTemp[id] && rand() < flam * 0.16) {
                if (id === ID.tnt) { explode(x, y, 16); continue; }
                if (id === ID.bomb) { explode(x, y, 12); continue; }
                if (id === ID.cluster_bomb) { detonateCluster(x, y); continue; }
                if (id === ID.thermobaric) { detonateThermobaric(x, y); continue; }
                if (id === ID.flashbang) { clearCell(x, y); detonateFlashbang(x, y); continue; }
                if (id === ID.nuke) { detonateNuke(x, y); continue; }
                if (id === ID.nitro) { explode(x, y, 16); continue; }
                if (id === ID.gunpowder) { explode(x, y, 5); continue; }
                if (id === ID.methane) { explode(x, y, 8); continue; }
                if (id === ID.propane) { explode(x, y, 9, { color: [152, 208, 255] }); continue; }
                if (id === ID.hydrogen) { explode(x, y, 10, { color: [152, 208, 255] }); continue; }
                if (id === ID.gasoline) { explode(x, y, 7); continue; }
                if (elPoolFuel[id]) { kindle(i); }
                else if (id === ID.firework) { gridMeta[i] = 1; }
                else {
                  const bInto = elBurnIntoId[id] || ID.fire;
                  transformCell(i, bInto, true);
                  if (y > 0 && gridId[i - w] === 0) {
                    const flameId = (id === ID.sulfur || id === ID.alcohol) ? ID.blue_fire : (id === ID.potassium || id === ID.saltpeter ? ID.purple_fire : ID.fire);
                    setCell(x, y - 1, flameId);
                  }
                  continue;
                }
              }

              // 4. Flat O(1) pairwise reactions (skip empty & self-neighbors!)
              if (elHasReact[id]) {
                const compiled = elReactTable[id];
                let reacted = false;
                for (let k = 0; k < 4; k++) {
                  const nx = x + DX4_D[k], ny = y + DY4_D[k];
                  if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                  const ni = ny * w + nx;
                  const nid = gridId[ni];
                  if (nid === 0 || nid === id) continue;
                  const rx = compiled[nid];
                  if (rx && rand() < rx.chance) {
                    if (rx.to1 !== id) transformCell(i, rx.to1, false);
                    if (rx.to2 !== nid) transformCell(ni, rx.to2, false);
                    if (rx.sound === 'sizzle') Audio.playSizzle();
                    else if (rx.sound === 'fizz' && Audio.playFizz) Audio.playFizz();
                    reacted = true;
                    break;
                  }
                }
                if (reacted) continue;
              }

              // 5. O(1) Special Handler Dispatch!
              const fn = specialFn[id];
              if (fn && fn(x, y, i, id)) continue;

              // 6. Standard Physics
              const st = elState[id];
              if (st === STATE.POWDER) stepPowder(x, y, i, id);
              else if (st === STATE.LIQUID) stepLiquid(x, y, i, id);
              else if (st === STATE.GAS) stepGas(x, y, i, id);
            }
          }
        }
      }
      lastAwakeChunks = awakeCount;
    }

    // -----------------------------------------------------------------------
    // Renderer: redraws only chunks that changed (or animate), keeps glow per
    // chunk and only repaints the FX layer while something is moving.
    // -----------------------------------------------------------------------
    function render() {
      renderFrame++;
      const isNight = viewMode === VIEW_NIGHT;
      const isThermal = viewMode === VIEW_THERMAL;
      const isFlow = viewMode === VIEW_FLOW;
      const bg32 = isNight ? bgNight32 : (isFlow ? bgFlow32 : bgDay32);
      const doBloom = bloomEnabled && !isThermal && !isFlow && glow32 != null;

      const forceFull = fullRenderDirty;
      fullRenderDirty = false;
      if (forceFull && glow32) { glow32.fill(0); chunkGlow.fill(0); glowChunks = 0; glowDirty = true; }

      let drawn = 0;
      let minCx = cw, minCy = ch, maxCx = -1, maxCy = -1;
      const slowPhase = renderFrame & 3;

      for (let cy = 0; cy < ch; cy++) {
        const cRow = cy * cw;
        for (let cx = 0; cx < cw; cx++) {
          const ci = cRow + cx;
          if (!forceFull && !chunkVisDirty[ci] && !chunkNow[ci]) {
            const anim = chunkAnim[ci];
            if (anim === 0 || (anim === 1 && ((ci & 3) !== slowPhase))) continue;
          }
          chunkVisDirty[ci] = 0;
          drawn++;
          if (cx < minCx) minCx = cx;
          if (cx > maxCx) maxCx = cx;
          if (cy < minCy) minCy = cy;
          if (cy > maxCy) maxCy = cy;

          const xMin = cx * CHUNK_SIZE;
          const xMax = Math.min(w - 1, xMin + CHUNK_SIZE - 1);
          const yMin = cy * CHUNK_SIZE;
          const yMax = Math.min(h - 1, yMin + CHUNK_SIZE - 1);

          if (chunkGlow[ci]) {
            clearGlowTiles(xMin, yMin, xMax, yMax);
            chunkGlow[ci] = 0;
            glowChunks--;
            glowDirty = true;
          }

          if (isThermal) drawThermalChunk(xMin, yMin, xMax, yMax);
          else if (isFlow) chunkAnim[ci] = drawFlowChunk(xMin, yMin, xMax, yMax, bg32);
          else chunkAnim[ci] = drawChunk(xMin, yMin, xMax, yMax, ci, bg32, isNight, doBloom);
        }
      }
      lastChunksDrawn = drawn;

      const glowOn = doBloom && glowImg != null && glowChunks > 0;
      if (glowOn ? (drawn > 0 || glowDirty || !glowBaked) : glowBaked) {
        // The glow is painted over the picture, so put the whole picture back first.
        simCtx.putImageData(imgData, 0, 0);
        if (glowOn) bakeGlow(isNight);
        glowBaked = glowOn;
      } else if (drawn > 0) {
        const px = minCx * CHUNK_SIZE, py = minCy * CHUNK_SIZE;
        const pw = Math.min(w, (maxCx + 1) * CHUNK_SIZE) - px;
        const ph = Math.min(h, (maxCy + 1) * CHUNK_SIZE) - py;
        simCtx.putImageData(imgData, 0, 0, px, py, pw, ph);
      }

      renderFx(isNight, isFlow);
    }

    // Drawn at grid resolution: a few thousand pixels instead of the whole screen.
    function bakeGlow(isNight) {
      if (glowDirty || !glowBaked) {
        glowTinyCtx.putImageData(glowImg, 0, 0);
        glowMidCtx.clearRect(0, 0, glowMid.width, glowMid.height);
        glowMidCtx.imageSmoothingEnabled = true;
        glowMidCtx.drawImage(glowTiny, 0, 0, glowMid.width, glowMid.height);
        glowDirty = false;
      }
      simCtx.imageSmoothingEnabled = true;
      simCtx.globalAlpha = isNight ? 0.62 : 0.3;
      simCtx.drawImage(glowMid, 0, 0, glowMid.width, glowMid.height, 0, 0, glowMid.width * 8, glowMid.height * 8);
      simCtx.globalAlpha = isNight ? 0.3 : 0.16;
      simCtx.drawImage(glowTiny, 0, 0, glowTiny.width, glowTiny.height, 0, 0, glowTiny.width * 4, glowTiny.height * 4);
      simCtx.globalAlpha = 1;
    }

    function clearGlowTiles(xMin, yMin, xMax, yMax) {
      const gw = glowW;
      for (let gy = yMin >> 2; gy <= (yMax >> 2); gy++) {
        const row = gy * gw;
        for (let gx = xMin >> 2; gx <= (xMax >> 2); gx++) glow32[row + gx] = 0;
      }
    }

    function drawThermalChunk(xMin, yMin, xMax, yMax) {
      const tScale = (THERMAL_LUT_LEN - 1) / (THERMAL_MAX - THERMAL_MIN);
      for (let y = yMin; y <= yMax; y++) {
        const row = y * w;
        for (let x = xMin; x <= xMax; x++) {
          const i = row + x;
          let ti = ((gridTemp[i] - THERMAL_MIN) * tScale) | 0;
          if (ti < 0) ti = 0;
          else if (ti >= THERMAL_LUT_LEN) ti = THERMAL_LUT_LEN - 1;
          pixels32[i] = gridId[i] === 0 ? thermalBgLUT[ti] : thermalLUT[ti];
        }
      }
    }

    function drawFlowChunk(xMin, yMin, xMax, yMax, bg32) {
      let anim = 0;
      for (let y = yMin; y <= yMax; y++) {
        const row = y * w;
        for (let x = xMin; x <= xMax; x++) {
          const i = row + x;
          const id = gridId[i];
          if (id === 0) {
            pixels32[i] = bg32[i];
          } else if (gridCharge[i] > 0) {
            pixels32[i] = FLOW_CHARGE;
            anim = 2;
          } else if (elState[id] === STATE.LIQUID) {
            const depthP = Math.max(0, (gridPress[i] - ((512 - y) << 2)) >> 2);
            const spd = Math.abs(gridVx[i]) + Math.abs(gridVy[i]);
            pixels32[i] = spd >= 4 ? FLOW_FAST : flowPressLUT[Math.min(255, depthP * 3 + spd * 14)];
          } else if (elState[id] === STATE.SOLID) {
            pixels32[i] = FLOW_SOLID;
          } else {
            pixels32[i] = FLOW_OTHER;
          }
        }
      }
      return anim;
    }

    function drawChunk(xMin, yMin, xMax, yMax, ci, bg32, isNight, doBloom) {
      let anim = 0;
      let chunkHasGlow = false;
      const tAnim = tickCount >> 2;
      const gw = glowW;

      for (let y = yMin; y <= yMax; y++) {
        const row = y * w;
        const bgr = isNight ? bgNightR[y] : bgNormR[y];
        const bgg = isNight ? bgNightG[y] : bgNormG[y];
        const bgb = isNight ? bgNightB[y] : bgNormB[y];
        const nRow = (y & 63) << 6;

        for (let x = xMin; x <= xMax; x++) {
          const i = row + x;
          const id = gridId[i];
          if (id === 0) { pixels32[i] = bg32[i]; continue; }

          const st = elState[id];
          const kind = elDrawKind[id];
          let k, v = gridVar[i];
          if (elSmoothTex[id]) {
            // Sampled twice as wide as tall, so it reads as layered rock.
            const n = nRow | ((x >> 1) & 63);
            k = (id << 3) | patch[n];
            v = ((grain[n] * 0.55 + v * 0.35) | 0) + (v < -30 ? v : 0); // -30 and below is soot
          } else {
            k = (id << 3) | (gridPal[i] & 7);
          }
          let r = palR[k] + v, g = palG[k] + v, b = palB[k] + v;

          const pat = elPattern[id];
          if (pat !== 0) {
            if (pat === PAT.BRICK) {
              if ((y & 3) === 0 || ((x + ((y >> 2) & 1) * 4) & 7) === 0) { r -= 40; g -= 24; b -= 18; }
            } else if (pat === PAT.WOOD) {
              const gr = ((y + ((x >> 2) & 1)) % 3 === 0) ? -12 : 7;
              r += gr; g += gr * 0.7; b += gr * 0.5;
            } else if (pat === PAT.GLASS) {
              if (((x + y) % 7) === 0) { r += 26; g += 26; b += 24; }
            } else if (pat === PAT.METAL) {
              const bd = ((x + y * 2) % 6 === 0) ? 13 : (((x + y) % 5 === 0) ? -9 : 0);
              r += bd; g += bd; b += bd;
            } else if (pat === PAT.TNT) {
              if (y % 5 === 2) { r = 236; g = 228; b = 208; }
            } else if (pat === PAT.WIRE) {
              if (((x + y) & 1) === 0) { r += 11; g += 9; b += 5; }
            } else if (pat === PAT.CONCRETE) {
              if ((y & 7) === 0) { r -= 14; g -= 14; b -= 14; }
              else if (((x ^ y) & 3) === 0) { r += 6; g += 6; b += 5; }
            } else if (pat === PAT.ROD) {
              const rx = x & 3;
              if (rx === 0) { r -= 22; g -= 20; b -= 18; }
              else if (rx === 1) { r += 18; g += 18; b += 16; }
              if ((y & 7) === 0) { r -= 16; g -= 16; b -= 14; }
            } else if (pat === PAT.TURBINE) {
              const spin = gridLife[i] > 0 ? tAnim : 0;
              if (spin) anim = 2;
              if (((x + y + spin) & 3) === 0) { r += 28; g += 34; b += 38; }
              else if (((x - y - spin) & 3) === 0) { r -= 16; g -= 14; b -= 10; }
            } else if (pat === PAT.PATINA) {
              if (((x * 7 + y * 3) & 7) === 0) { r += 14; g += 20; b += 12; }
              else if (((x * 3 + y * 11) & 15) === 0) { r -= 18; g -= 8; b -= 12; }
            } else if (pat === PAT.CRYSTAL) {
              if (anim === 0) anim = 1;
              if (((x * 2 + y) % 5) === 0) { r += 26; g += 28; b += 30; }
              if (((x * 11 + y * 7 + tAnim) & 31) === 0) { r += 36; g += 36; b += 40; }
            } else if (pat === PAT.SCAFFOLD) {
              if (((x & 3) === 0) || ((y & 3) === 0)) { r += 14; g += 12; b += 8; }
              else { r = (r + bgr) * 0.5; g = (g + bgg) * 0.5; b = (b + bgb) * 0.5; }
            }
          }

          // Top-edge light and buried shading give solids and powders volume.
          if (st === STATE.SOLID || st === STATE.POWDER) {
            if (y > 0 && gridId[i - w] === 0) { r += 20; g += 18; b += 14; }
            else if (y > 1 && gridId[i - w * 2] === 0) { r += 8; g += 7; b += 5; }
            else if (y > 2 && y < h - 1 && gridId[i - w] !== 0 && gridId[i + w] !== 0 &&
                     x > 0 && x < w - 1 && gridId[i - 1] !== 0 && gridId[i + 1] !== 0) {
              r -= 8; g -= 8; b -= 6;
            }
          }

          let glowFlag = elHasGlow[id];
          let gr = elGlowR[id], gg = elGlowG[id], gb = elGlowB[id], gs = elGlowStr[id];

          if (kind === DRAW_WATER) {
            if (anim === 0) anim = 1;
            const press = gridPress[i] - ((512 - y) << 2);
            const depth = press > 0 ? (press > 176 ? 44 : press >> 2) : 0;
            const surface = y > 0 && (gridId[i - w] === 0 || elState[gridId[i - w]] === STATE.GAS);
            if (surface) {
              const ripple = (((x + tAnim + (gridVx[i] > 0 ? 1 : 0)) & 7) < 2) ? 62 : 38;
              r += ripple; g += ripple + 8; b += ripple + 6;
            } else {
              const near = y > 1 && gridId[i - w * 2] === 0;
              r += (near ? 14 : 0) - depth * 0.75;
              g += (near ? 18 : 0) - depth * 0.95;
              b += (near ? 16 : 0) - depth * 0.6;
              if (depth < 20 && (((x + y * 2 + tAnim + ((y >> 2) & 3)) & 23) === 0)) { r += 14; g += 20; b += 16; }
            }
            const speed = Math.abs(gridVx[i]) + Math.abs(gridVy[i]);
            const foam = gridLife[i];
            if (foam > 4 || speed >= 5) {
              const f = Math.min(0.7, foam * 0.032 + (speed >= 5 ? 0.25 : 0));
              r += (232 - r) * f; g += (244 - g) * f; b += (252 - b) * f;
              if (anim === 0) anim = 1;
            }
            if (gridCharge[i] >= 2) {
              r = 72; g = 188; b = 255; anim = 2;
              glowFlag = 1; gr = 56; gg = 184; gb = 255; gs = 0.88;
            }
          } else if (kind === DRAW_LIQUID) {
            const surface = y > 0 && gridId[i - w] === 0;
            if (surface) { r += 26; g += 24; b += 22; }
            else {
              const press = gridPress[i] - ((512 - y) << 2);
              const depth = press > 0 ? (press > 120 ? 30 : press >> 2) : 0;
              r -= depth * 0.8; g -= depth * 0.8; b -= depth * 0.6;
            }
            if (glowFlag) {
              // Molten materials churn slowly.
              const n = grain[(((y - (tAnim >> 2)) & 63) << 6) | ((x + (tAnim >> 3)) & 63)];
              r += n * 2; g += n * 1.6; b += n * 0.5;
              if (anim === 0) anim = 1;
            }
          } else if (kind === DRAW_FIRE) {
            anim = 2;
            const flick = ((x * 7 + y * 13 + renderFrame * 3) & 7) - 3;
            let u = gridLife[i] / 34;
            u = u > 1 ? 1 : u;
            if (id === ID.fire) { r = 188 + u * 67 + flick * 3; g = 34 + u * u * 200 + flick * 7; b = 18 + u * u * u * 130; }
            else if (id === ID.blue_fire) { r = 50 + u * u * 160 + flick * 3; g = 110 + u * 136 + flick * 5; b = 232 + u * 23; }
            else if (id === ID.purple_fire) { r = 128 + u * 124 + flick * 4; g = 40 + u * u * 160; b = 200 + u * 55; }
            else { r = 90 + u * 130; g = 196 + u * 56 + flick * 4; b = 240 + u * 15; }
            if (u < 0.3) {
              const fade = 0.45 + u * 1.8;
              r = bgr + (r - bgr) * fade; g = bgg + (g - bgg) * fade; b = bgb + (b - bgb) * fade;
            }
          } else if (kind === DRAW_GAS) {
            // Smoke and steam thin out as they die.
            const life = gridLife[i];
            let a = elAlpha[id];
            if (life > 0 && life < 40) a *= 0.25 + life / 53;
            if (y < h - 1 && gridId[i + w] === 0) { r -= 8; g -= 8; b -= 6; }
            else if (y > 0 && gridId[i - w] === 0) { r += 10; g += 10; b += 10; }
            r = r * a + bgr * (1 - a); g = g * a + bgg * (1 - a); b = b * a + bgb * (1 - a);
            if (gridCharge[i] > 0 && id === ID.neon_gas) {
              r = 255; g = 92; b = 128; anim = 2;
              glowFlag = 1; gr = 255; gg = 82; gb = 132; gs = 0.92;
            } else if (id === ID.neon_gas && gridLife[i] > 0) {
              r = 255; g = 92; b = 128; anim = 2;
              glowFlag = 1; gr = 255; gg = 82; gb = 132; gs = 0.92;
            }
          } else if (kind === DRAW_SPECIAL) {
            if (id === ID.copper) {
              if (gridLife[i] > 18) {
                const ox = gridLife[i] / 255;
                if (ox < 0.5) {
                  const u = ox * 2;
                  r = r * (1 - u * 0.32) + 128 * u * 0.32;
                  g = g * (1 - u * 0.25) + 92 * u * 0.25;
                  b = b * (1 - u * 0.2) + 74 * u * 0.2;
                } else {
                  const u = (ox - 0.5) * 2;
                  r = (r * 0.68 + 41) * (1 - u) + 96 * u;
                  g = (g * 0.75 + 23) * (1 - u) + 176 * u;
                  b = (b * 0.8 + 15) * (1 - u) + 148 * u;
                }
              }
            } else if (id === ID.iron) {
              if (gridLife[i] > 40) {
                const u = (gridLife[i] - 40) / 215;
                r = r * (1 - u * 0.45) + 168 * u * 0.45;
                g = g * (1 - u * 0.45) + 84 * u * 0.45;
                b = b * (1 - u * 0.45) + 48 * u * 0.45;
              }
            } else if (id === ID.e_wall) {
              if (gridCharge[i] > 0 || gridLife[i] > 0) {
                r = bgr * 0.65 + 27; g = bgg * 0.65 + 76; b = bgb * 0.65 + 83; anim = 2;
                glowFlag = 1; gr = 86; gg = 224; gb = 248; gs = 0.45;
              }
            } else if (id === ID.tungsten) {
              if (gridCharge[i] > 0 || gridLife[i] > 0 || gridTemp[i] > 900) {
                r = 255; g = 244; b = 204; anim = 2;
                glowFlag = 1; gr = 255; gg = 236; gb = 172; gs = 1.0;
              }
            } else if (id === ID.fuel_rod) {
              if (gridTemp[i] > 650) {
                const hu = Math.min(1, (gridTemp[i] - 650) / 800);
                r = r + (255 - r) * hu; g = g + (120 - g) * hu; b = b * (1 - hu * 0.7); anim = 2;
                glowFlag = 1; gr = 255; gg = 128; gb = 52; gs = 0.92;
              } else if (gridLife[i] > 0) {
                r = 92; g = 216; b = 248; anim = 2;
                glowFlag = 1; gr = 68; gg = 196; gb = 255; gs = 0.82;
              }
            } else if (id === ID.steam_turbine || id === ID.water_wheel || id === ID.wind_turbine) {
              if (gridLife[i] > 0) {
                r += 32; g += 56; b += 48; anim = 2;
                glowFlag = 1; gr = 126; gg = 224; gb = 255; gs = 0.56;
              }
            } else if (id === ID.lamp) {
              if (gridCharge[i] > 0 || gridLife[i] > 0) {
                r = 255; g = 234; b = 148; anim = 2;
                glowFlag = 1; gr = 255; gg = 216; gb = 108; gs = 0.98;
              }
            } else if (id === ID.led) {
              if (gridCharge[i] > 0 || gridLife[i] > 0) {
                const blink = (tickCount & 15) < 10;
                r = blink ? 255 : 220; g = blink ? 86 : 48; b = 68; anim = 2;
                glowFlag = 1; gr = 255; gg = 78; gb = 64; gs = blink ? 0.96 : 0.55;
              }
            } else if (id === ID.solar_panel) {
              if (gridLife[i] > 0) { r += 16; g += 28; b += 42; anim = 2; }
            } else if (id === ID.firefly) {
              const pulse = 0.55 + 0.45 * Math.sin(gridLife[i] * 0.16);
              r = 205 + 50 * pulse; g = 185 + 65 * pulse; b = 64 + 78 * pulse; anim = 2;
              glowFlag = 1; gr = 255; gg = 228; gb = 96; gs = 0.45 + 0.5 * pulse;
            } else if (id === ID.aurora) {
              const wave = Math.sin(x * 0.08 + tickCount * 0.05) * 0.5 + 0.5;
              r = 82 + wave * 96; g = 236 - wave * 82; b = 186 + wave * 64; anim = 2;
              glowFlag = 1; gr = r | 0; gg = g | 0; gb = b | 0; gs = 0.65;
            } else if (id === ID.cloner) {
              if (gridMeta[i] > 0 && ((x + y) & 1) === 0) {
                const mid = gridMeta[i];
                r = (r + elR[mid]) * 0.5; g = (g + elG[mid]) * 0.5; b = (b + elB[mid]) * 0.5;
              }
            } else if (id === ID.pipe) {
              if (gridMeta[i] > 0) {
                const mid = gridMeta[i];
                r = r * 0.45 + elR[mid] * 0.55; g = g * 0.45 + elG[mid] * 0.55; b = b * 0.45 + elB[mid] * 0.55;
              }
            }
          } else if (kind === DRAW_SPARKLE) {
            if (anim === 0) anim = 1;
            if (((x * 13 + y * 7 + tAnim) & 15) === 0) { r += 52; g += 50; b += 46; }
          }

          if (gridCharge[i] > 0) {
            if (anim < 2) anim = 2;
            if (gridCharge[i] >= 3 && kind !== DRAW_WATER && id !== ID.lamp && id !== ID.led &&
                id !== ID.e_wall && id !== ID.tungsten && id !== ID.neon_gas) {
              r += 88; g += 80; b += 36;
              if (!glowFlag) { glowFlag = 1; gr = 255; gg = 228; gb = 122; gs = 0.52; }
            }
          }

          if (!glowFlag && st === STATE.SOLID && gridTemp[i] > 380) {
            const heatU = Math.min(1, (gridTemp[i] - 380) / 700);
            r += (255 - r) * heatU * 0.72;
            g += (118 - g) * heatU * 0.52;
            b *= 1 - heatU * 0.55;
          }

          if (kind !== DRAW_GAS) {
            const a = elAlpha[id];
            if (a < 1) {
              r = r * a + bgr * (1 - a);
              g = g * a + bgg * (1 - a);
              b = b * a + bgb * (1 - a);
            }
          }

          if (isNight && !glowFlag) {
            r = r * 0.42 + 4; g = g * 0.46 + 7; b = b * 0.62 + 13;
          }

          const ri = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          const gi = g < 0 ? 0 : (g > 255 ? 255 : g | 0);
          const bi = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
          pixels32[i] = isLittleEndian
            ? (0xff000000 | (bi << 16) | (gi << 8) | ri) >>> 0
            : ((ri << 24) | (gi << 16) | (bi << 8) | 0xff) >>> 0;

          if (doBloom && glowFlag) {
            const gIdx = (y >> 2) * gw + (x >> 2);
            const ga = Math.min(255, (gs * 236) | 0);
            if (ga > ((isLittleEndian ? glow32[gIdx] >>> 24 : glow32[gIdx]) & 255)) {
              glow32[gIdx] = packRGBA(gr, gg, gb, ga);
              chunkHasGlow = true;
            }
          }
        }
      }

      if (chunkHasGlow) {
        chunkGlow[ci] = 1;
        glowChunks++;
        glowDirty = true;
      }
      return anim;
    }

    // Lightweight FX layer: skipped entirely while nothing on it changes.
    function renderFx(isNight, isFlow) {
      const fw = viewW;
      const fh = viewH;

      if (shakeMag > 0.12) {
        const sx = (rand() - 0.5) * shakeMag * 1.4 * shakeScale;
        const sy = (rand() - 0.5) * shakeMag * 1.4 * shakeScale;
        const tf = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        simCanvas.style.transform = tf;
        fxCanvas.style.transform = tf;
        shakeMag *= 0.86;
      } else if (shakeMag > 0) {
        shakeMag = 0;
        simCanvas.style.transform = '';
        fxCanvas.style.transform = '';
      }

      const dynamic = flyingCells.length > 0 || shockwaves.length > 0 || fireballs.length > 0 ||
        puffs.length > 0 || fxParticles.length > 0 || fxRings.length > 0 || fxWindLines.length > 0 ||
        grabActive || flashAlpha > 0.01 || mirrorGuide || linePreview !== null || isNight ||
        (isFlow && hasWind);
      // An empty layer still costs the browser a full-screen blend: take it away.
      if (fxShown !== dynamic) {
        fxShown = dynamic;
        fxCanvas.style.visibility = dynamic ? '' : 'hidden';
      }
      if (!dynamic) return;
      // Everything below is written in screen pixels, whatever the layer's size.
      fxCtx.setTransform(fxCanvas.width / fw, 0, 0, fxCanvas.height / fh, 0, 0);
      fxCtx.clearRect(0, 0, fw, fh);

      const sx = fw / w, sy = fh / h;

      if (isFlow && hasWind) {
        fxCtx.strokeStyle = 'rgba(130, 232, 224, 0.55)';
        fxCtx.lineWidth = 1.4;
        fxCtx.beginPath();
        for (let wy = 0; wy < windH; wy++) {
          for (let wx = 0; wx < windW; wx++) {
            const wi = wy * windW + wx;
            const vx = windVx[wi], vy = windVy[wi];
            if (vx * vx + vy * vy < 0.08) continue;
            const px = (wx * WIND_STEP + 4) * sx;
            const py = (wy * WIND_STEP + 4) * sy;
            fxCtx.moveTo(px, py);
            fxCtx.lineTo(px + vx * 6, py + vy * 6);
          }
        }
        fxCtx.stroke();
      }

      if (isNight) drawNightSky(fw, fh);

      drawPuffs(sx, sy);

      // Ballistic cells (splashes, jets, debris, bouncy balls)
      for (let i = 0; i < flyingCells.length; i++) {
        const fc = flyingCells[i];
        const color = cssColor((fc.id << 3) | (fc.pal & 7));
        const px = fc.x * sx, py = fc.y * sy;
        if (fc.vx * fc.vx + fc.vy * fc.vy > 3.2) {
          fxCtx.globalAlpha = 0.4;
          fxCtx.strokeStyle = color;
          fxCtx.lineWidth = sx * 0.75;
          fxCtx.beginPath();
          fxCtx.moveTo(px, py);
          fxCtx.lineTo(px - fc.vx * sx * 1.2, py - fc.vy * sy * 1.2);
          fxCtx.stroke();
          fxCtx.globalAlpha = 1;
        }
        fxCtx.fillStyle = color;
        fxCtx.fillRect(px - sx * 0.5, py - sy * 0.5, sx + 0.5, sy + 0.5);
      }

      drawFireballs(sx, sy);
      drawShockwaves(sx, sy);
      if (grabActive) drawGrab(sx, sy);

      if (flashAlpha > 0.01) {
        fxCtx.fillStyle = `rgba(${flashColor},${flashAlpha.toFixed(3)})`;
        fxCtx.fillRect(0, 0, fw, fh);
        flashAlpha *= 0.78;
      }

      if (mirrorGuide) {
        fxCtx.save();
        fxCtx.strokeStyle = 'rgba(240, 178, 86, 0.42)';
        fxCtx.lineWidth = 1;
        fxCtx.setLineDash([5, 6]);
        fxCtx.beginPath(); fxCtx.moveTo(fw * 0.5, 0); fxCtx.lineTo(fw * 0.5, fh); fxCtx.stroke();
        fxCtx.restore();
      }

      if (linePreview) {
        fxCtx.save();
        fxCtx.strokeStyle = 'rgba(248, 224, 174, 0.72)';
        fxCtx.lineWidth = 1.5;
        fxCtx.setLineDash([4, 4]);
        fxCtx.beginPath();
        fxCtx.moveTo(linePreview.x0 * cellSize + cellSize * 0.5, linePreview.y0 * cellSize + cellSize * 0.5);
        fxCtx.lineTo(linePreview.x1 * cellSize + cellSize * 0.5, linePreview.y1 * cellSize + cellSize * 0.5);
        fxCtx.stroke();
        fxCtx.restore();
      }

      if (fxWindLines.length > 0) {
        fxCtx.save();
        fxCtx.lineCap = 'round';
        fxCtx.lineWidth = 1.8;
        fxCtx.strokeStyle = 'rgb(214, 240, 238)';
        for (let i = fxWindLines.length - 1; i >= 0; i--) {
          const wl = fxWindLines[i];
          fxCtx.globalAlpha = (wl.life / wl.maxLife) * 0.44;
          fxCtx.beginPath(); fxCtx.moveTo(wl.x, wl.y); fxCtx.lineTo(wl.x - wl.vx * 3.6, wl.y - wl.vy * 3.6); fxCtx.stroke();
          wl.x += wl.vx; wl.y += wl.vy; wl.life--;
          if (wl.life <= 0) { fxWindLines[i] = fxWindLines[fxWindLines.length - 1]; fxWindLines.pop(); }
        }
        fxCtx.restore();
      }

      if (fxRings.length > 0) {
        for (let i = fxRings.length - 1; i >= 0; i--) {
          const rg = fxRings[i];
          const progress = 1 - rg.life / rg.maxLife;
          const curR = rg.radius + (rg.maxRadius - rg.radius) * (1 - Math.pow(1 - progress, 2));
          fxCtx.globalAlpha = (rg.life / rg.maxLife) * 0.55;
          fxCtx.strokeStyle = rg.color;
          fxCtx.lineWidth = 2.2 * (1 - progress * 0.6);
          fxCtx.beginPath(); fxCtx.arc(rg.x, rg.y, curR, 0, Math.PI * 2); fxCtx.stroke();
          rg.life--;
          if (rg.life <= 0) { fxRings[i] = fxRings[fxRings.length - 1]; fxRings.pop(); }
        }
        fxCtx.globalAlpha = 1;
      }

      if (fxParticles.length > 0) {
        for (let i = fxParticles.length - 1; i >= 0; i--) {
          const p = fxParticles[i];
          fxCtx.globalAlpha = p.life / p.maxLife;
          fxCtx.fillStyle = p.color;
          fxCtx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
          p.x += p.vx; p.y += p.vy;
          if (!zeroG) p.vy += 0.08;
          p.vx *= 0.985;
          p.life--;
          if (p.life <= 0) { fxParticles[i] = fxParticles[fxParticles.length - 1]; fxParticles.pop(); }
        }
        fxCtx.globalAlpha = 1;
      }
    }

    function drawNightSky(fw, fh) {
      for (let s = 0; s < stars.length; s++) {
        const st = stars[s];
        if (gridId[st.gy * w + st.gx] !== 0) continue;
        const twk = 0.25 + 0.62 * (0.5 + 0.5 * Math.sin(tickCount * st.speed + st.phase));
        fxCtx.globalAlpha = twk;
        fxCtx.fillStyle = st.warm ? 'rgb(250, 232, 182)' : 'rgb(202, 224, 252)';
        const sz = st.big ? 3 : 2;
        fxCtx.fillRect(st.gx * cellSize, st.gy * cellSize, sz, sz);
      }
      fxCtx.globalAlpha = 1;
      if (!shootingStar && rand() < 0.004) {
        shootingStar = { x: rand() * fw * 0.7 + fw * 0.1, y: rand() * fh * 0.28 + 10, vx: 5 + rand() * 4, vy: 1.5 + rand() * 2, life: 24 };
      }
      if (shootingStar) {
        const ss = shootingStar;
        fxCtx.strokeStyle = `rgba(252, 244, 218, ${(ss.life / 24 * 0.85).toFixed(2)})`;
        fxCtx.lineWidth = 1.6;
        fxCtx.beginPath(); fxCtx.moveTo(ss.x, ss.y); fxCtx.lineTo(ss.x - ss.vx * 4, ss.y - ss.vy * 4); fxCtx.stroke();
        ss.x += ss.vx; ss.y += ss.vy; ss.life--;
        if (ss.life <= 0) shootingStar = null;
      }
      const mx = Math.floor(w * 0.12), my = Math.floor(h * 0.14);
      if (mx < w && my < h && gridId[my * w + mx] === 0) {
        const px = mx * cellSize, py = my * cellSize;
        fxCtx.fillStyle = 'rgba(246, 232, 192, 0.15)';
        fxCtx.beginPath(); fxCtx.arc(px, py, 26, 0, Math.PI * 2); fxCtx.fill();
        fxCtx.fillStyle = 'rgba(250, 236, 196, 0.9)';
        fxCtx.beginPath(); fxCtx.arc(px, py, 11, 0, Math.PI * 2); fxCtx.fill();
        fxCtx.fillStyle = '#070a14';
        fxCtx.beginPath(); fxCtx.arc(px + 5, py - 3, 10, 0, Math.PI * 2); fxCtx.fill();
      }
    }

    function drawShockwaves(sx, sy) {
      const seg = (Math.PI * 2) / SHOCK_SECTORS;
      for (let n = 0; n < shockwaves.length; n++) {
        const sw = shockwaves[n];
        const progress = sw.curR / sw.maxR;
        const fade = Math.pow(Math.max(0, 1 - progress), 0.9);
        if (fade < 0.03) continue;
        const cx = sw.cx * sx, cy = sw.cy * sy, rad = sw.curR * sx;
        fxCtx.beginPath();
        let open = false;
        for (let s = 0; s < SHOCK_SECTORS; s++) {
          if (sw.sectors[s] < 0.1) { open = false; continue; }
          const a0 = s * seg;
          if (!open) { fxCtx.moveTo(cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad); open = true; }
          fxCtx.arc(cx, cy, rad, a0, a0 + seg);
        }
        fxCtx.globalAlpha = fade * 0.34;
        fxCtx.strokeStyle = `rgb(${sw.color[0]},${sw.color[1]},${sw.color[2]})`;
        fxCtx.lineWidth = (4 + sw.power * 0.3) * sx * (1 - progress * 0.5);
        fxCtx.stroke();
        fxCtx.globalAlpha = fade * 0.9;
        fxCtx.strokeStyle = '#fffaf0';
        fxCtx.lineWidth = 1.6 + fade * 2;
        fxCtx.stroke();
        const tail = rad - sw.speed * 2.5 * sx;
        if (tail > 6) {
          fxCtx.beginPath();
          open = false;
          for (let s = 0; s < SHOCK_SECTORS; s++) {
            if (sw.sectors[s] < 0.1) { open = false; continue; }
            const a0 = s * seg;
            if (!open) { fxCtx.moveTo(cx + Math.cos(a0) * tail, cy + Math.sin(a0) * tail); open = true; }
            fxCtx.arc(cx, cy, tail, a0, a0 + seg);
          }
          fxCtx.globalAlpha = fade * 0.3;
          fxCtx.strokeStyle = '#080b16';
          fxCtx.lineWidth = (3 + sw.power * 0.22) * sx;
          fxCtx.stroke();
        }
      }
      fxCtx.globalAlpha = 1;
    }

    function drawPuffs(sx, sy) {
      if (!smokeSprite) return;
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        if (p.age <= 0) continue;
        const u = p.age / p.life;
        fxCtx.globalAlpha = 0.78 * Math.min(1, p.age / 8) * (1 - u * u);
        const d = p.r * 2 * sx;
        fxCtx.drawImage(smokeSprite, p.x * sx - d / 2, p.y * sy - d / 2, d, d);
      }
      fxCtx.globalAlpha = 1;
    }

    function drawFireballs(sx, sy) {
      if (!fireSprite || fireballs.length === 0) return;
      fxCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < fireballs.length; i++) {
        const f = fireballs[i];
        const u = f.age / f.life;
        const grow = 1 - (1 - u) * (1 - u) * (1 - u);
        const size = f.r * (1.0 + grow * 1.35);
        fxCtx.globalAlpha = u < 0.45 ? 1 : Math.max(0, (1 - u) / 0.55);
        const rise = u * u * f.r * 0.55;
        const sprite = f.nuclear ? nukeSprite : fireSprite;
        for (let k = 0; k < f.lobes.length; k++) {
          const l = f.lobes[k];
          const d = size * l.s * 1.25 * sx;
          const px = (f.x + l.x * size * 0.7) * sx;
          const py = (f.y + l.y * size * 0.7 - rise) * sy;
          fxCtx.drawImage(sprite, px - d / 2, py - d / 2, d, d);
        }
      }
      fxCtx.globalAlpha = 1;
      fxCtx.globalCompositeOperation = 'source-over';
    }

    function drawGrab(sx, sy) {
      const cx = grabX * sx, cy = grabY * sy;
      const pr = Math.max(12, grabRadius * sx);
      fxCtx.strokeStyle = 'rgba(108, 232, 214, 0.24)';
      fxCtx.lineWidth = 1.5;
      fxCtx.beginPath(); fxCtx.arc(cx, cy, pr * 2.0, 0, Math.PI * 2); fxCtx.stroke();
      for (let i = 0; i < grabHeld.length; i++) {
        const c = grabHeld[i];
        fxCtx.fillStyle = cssColor((c.id << 3) | (c.pal & 7));
        fxCtx.fillRect((grabX + c.dx) * sx, (grabY + c.dy) * sy, sx + 0.5, sy + 0.5);
      }
      fxCtx.strokeStyle = 'rgba(128, 240, 224, 0.88)';
      fxCtx.lineWidth = 2;
      for (let a = 0; a < 4; a++) {
        const startA = grabPulse * 0.5 + a * (Math.PI * 0.5);
        fxCtx.beginPath(); fxCtx.arc(cx, cy, pr + 4, startA, startA + 0.65); fxCtx.stroke();
      }
    }

    // -----------------------------------------------------------------------
    // Fast Undo/Redo & Save Serialization
    // -----------------------------------------------------------------------
    function encodeRLE() {
      const runs = [];
      let i = 0;
      while (i < size) {
        const val = gridId[i];
        let len = 1;
        while (i + len < size && gridId[i + len] === val && len < 4096) len++;
        runs.push(len === 1 ? String(val) : `${val}x${len}`);
        i += len;
      }
      return runs.join(',');
    }

    function captureUndoState() {
      return {
        w, h,
        ids: new Uint16Array(gridId),
        temps: new Float32Array(gridTemp),
        meta: new Uint16Array(gridMeta),
        life: new Uint16Array(gridLife)
      };
    }

    function restoreUndoState(st) {
      if (!st || st.w !== w || st.h !== h) return false;
      gridId.set(st.ids);
      gridTemp.set(st.temps);
      gridMeta.set(st.meta);
      if (st.life) gridLife.set(st.life);
      gridCharge.fill(0);
      gridVx.fill(0);
      gridVy.fill(0);
      gridPress.fill(0);
      chunkWeather.fill(0);
      chunkEco.fill(0);
      portalsDirty = true;
      wifiDirty = true;
      for (let i = 0; i < size; i++) {
        const id = gridId[i];
        if (id === 0) { gridVar[i] = 0; gridPal[i] = 0; continue; }
        const el = LIST[id];
        if (!gridVar[i] && el.varAmt) gridVar[i] = (((rand() * 2 - 1) * el.varAmt) | 0);
        if (elPalLens[id] && gridPal[i] >= elPalLens[id]) gridPal[i] = 0;
        const ci = ((i / w) >> 4) * cw + ((i % w) >> 4);
        if (elWeatherable[id]) chunkWeather[ci] = 1;
        if (elSlowEco[id]) chunkEco[ci] = 1;
      }
      wakeAll();
      return true;
    }

    function exportSnapshot() {
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 96;
      thumbCanvas.height = 60;
      const tctx = thumbCanvas.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(simCanvas, 0, 0, 96, 60);
      return { w, h, rle: encodeRLE(), thumb: thumbCanvas.toDataURL('image/png'), savedAt: Date.now() };
    }

    function importSnapshot(snap) {
      if (!snap || !snap.rle) return false;
      clear();
      const tokens = snap.rle.split(',');
      const sw = snap.w || w, sh = snap.h || h;
      const yOff = h - sh, xOff = Math.floor((w - sw) * 0.5);
      let idx = 0;
      for (let t = 0; t < tokens.length; t++) {
        const tok = tokens[t];
        const sep = tok.indexOf('x');
        const val = sep === -1 ? (parseInt(tok, 10) || 0) : (parseInt(tok.slice(0, sep), 10) || 0);
        const len = sep === -1 ? 1 : (parseInt(tok.slice(sep + 1), 10) || 1);
        if (val > 0 && val < LIST.length) {
          for (let k = 0; k < len; k++) {
            const p = idx + k;
            const nx = (p % sw) + xOff;
            const ny = ((p / sw) | 0) + yOff;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              if (val === ID.human_head) {
                gridId[ny * w + nx] = ID.human_head;
                gridPal[ny * w + nx] = randInt(elPalLens[ID.human_head]);
                wake(nx, ny);
              } else setCell(nx, ny, val);
            }
          }
        }
        idx += len;
      }
      portalsDirty = true;
      wifiDirty = true;
      wakeAll();
      return true;
    }

    function capturePngDataUrl() {
      const out = document.createElement('canvas');
      out.width = viewW;
      out.height = viewH;
      const octx = out.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.drawImage(simCanvas, 0, 0, out.width, out.height);
      octx.imageSmoothingEnabled = true;
      if (fxShown) octx.drawImage(fxCanvas, 0, 0, out.width, out.height);
      return out.toDataURL('image/png');
    }

    function getCellOxidation(x, y) {
      if (!inBounds(x, y)) return -1;
      const i = y * w + x, id = gridId[i];
      if (id === ID.copper || id === ID.iron) return Math.min(100, Math.round((gridLife[i] / 255) * 100));
      return -1;
    }

    function getCellPressure(x, y) {
      if (!inBounds(x, y)) return 0;
      const i = y * w + x;
      if (elState[gridId[i]] !== STATE.LIQUID) return 0;
      return Math.max(0, (gridPress[i] - ((512 - y) << 2)) >> 2);
    }

    function countParticles() {
      let n = 0;
      for (let i = 0; i < size; i++) if (gridId[i] !== 0) n++;
      return n;
    }

    return {
      get CELL_SIZE() { return cellSize; },
      VIEW_NORMAL,
      VIEW_THERMAL,
      VIEW_NIGHT,
      VIEW_FLOW,
      resize,
      clear,
      step,
      render,
      setCell,
      clearCell,
      inBounds,
      applyTool,
      applyLine,
      startGrab,
      moveGrab,
      endGrab,
      isGrabbing: () => grabActive,
      addWind,
      explode,
      spawnShockwave,
      strikeLightning,
      captureUndoState,
      restoreUndoState,
      exportSnapshot,
      importSnapshot,
      capturePngDataUrl,
      getWidth: () => w,
      getHeight: () => h,
      getCellId: (x, y) => inBounds(x, y) ? gridId[y * w + x] : 0,
      getCellTemp: (x, y) => inBounds(x, y) ? gridTemp[y * w + x] : AMBIENT_TEMP,
      getCellShade: (x, y) => inBounds(x, y) ? gridVar[y * w + x] : 0,
      getCellOxidation,
      getCellPressure,
      getCellVx: (x, y) => inBounds(x, y) ? gridVx[y * w + x] : 0,
      getCellVy: (x, y) => inBounds(x, y) ? gridVy[y * w + x] : 0,
      setCellMeta: (x, y, m) => { if (inBounds(x, y)) { gridMeta[y * w + x] = m; wake(x, y); } },
      getShockwaveCount: () => shockwaves.length,
      getFlyingCount: () => flyingCells.length,
      getGrabHeldCount: () => grabHeld.length,
      getPerfInfo: () => ({ awakeChunks: lastAwakeChunks, totalChunks: cTotal, chunksDrawn: lastChunksDrawn,
        blasts: blastsThisTick, fireballs: fireballs.length, puffs: puffs.length, w, h, cellSize }),
      countParticles,
      setOnDiscover: (cb) => { onDiscoverCallback = cb; },
      setScreenShake: (on) => { shakeScale = on ? 1 : 0; },
      resetDiscoveredSeen: () => { discoveredSeen.fill(0); },
      isPaused: () => paused,
      setPaused: (v) => { paused = !!v; },
      getViewMode: () => viewMode,
      setViewMode: (m) => { viewMode = ((m % 4) + 4) % 4; fullRenderDirty = true; },
      isZeroG: () => zeroG,
      setZeroG: (v) => { zeroG = !!v; wakeAll(); },
      // Times the physics on a tank of falling water. Leaves the grid empty.
      measureStepMs: () => {
        clear();
        for (let y = (h * 0.1) | 0; y < h * 0.6; y++) {
          for (let x = 0; x < w; x++) setCell(x, y, ID.water);
        }
        const times = [];
        for (let k = 0; k < 12; k++) {
          const t = performance.now();
          step();
          if (k >= 5) times.push(performance.now() - t);
        }
        clear();
        times.sort((a, b) => a - b);
        return times[times.length >> 1];
      },
      getQuality: () => (wanted === QUALITY.lite ? 'lite' : 'full'),
      setQuality: (name) => {
        wanted = name === 'lite' ? QUALITY.lite : QUALITY.full;
        bloomEnabled = wanted.glow;
        fullRenderDirty = true;
      },
      isBloomEnabled: () => bloomEnabled,
      setBloomEnabled: (v) => { bloomEnabled = !!v; fullRenderDirty = true; },
      setMirrorGuide: (v) => { mirrorGuide = !!v; },
      setLinePreview: (lp) => { linePreview = lp; }
    };
  }

  return {
    createEngine,
    stepsForFrame,
    pickQuality,
    BASE_CELL_SIZE,
    VIEW_NORMAL,
    VIEW_THERMAL,
    VIEW_NIGHT,
    VIEW_FLOW
  };
})();
