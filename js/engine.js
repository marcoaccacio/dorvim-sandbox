/* ==========================================================================
   Dorvim Sandbox — High-Performance Physics, Nuclear, Shockwave & Grab Engine
   - Monotonic-stamp chunked sleeping & sparse weathering pass (60fps smooth)
   - Realistic copper patina oxidation, iron rusting & concrete curing
   - Full nuclear fission cycle (Fuel Rod, Moderator, Control Rod, Turbine, Condenser)
   - Physical wind-powder/liquid waves, saltation & spray
   - True propagating occluded explosion shockwaves + ballistic flying cells
   - Tactile Agarrar / Grab tool for pulling, carrying & flinging solids & liquids
   - Atmospheric depth shading, skylight highlights, Cherenkov glow & mipmap bloom
   ========================================================================== */

window.DorvimEngine = (function () {
  const E = window.DorvimElements;
  const ID = E.ID;
  const STATE = E.STATE;
  const PAT = E.PATTERN;
  const LIST = E.list;
  const Audio = window.DorvimAudio;

  const CELL_SIZE = 4;
  const CHUNK_SIZE = 16;
  const WIND_STEP = 8;
  const AMBIENT_TEMP = 22;

  const VIEW_NORMAL = 0;
  const VIEW_THERMAL = 1;
  const VIEW_NIGHT = 2;

  // =========================================================================
  // Precomputed Flat Typed Lookup Tables (Zero object lookups in hot loops)
  // =========================================================================
  const N_ELEMS = LIST.length;
  const elState = new Uint8Array(N_ELEMS);
  const elDensity = new Float32Array(N_ELEMS);
  const elDisp = new Uint8Array(N_ELEMS);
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
  const elWeatherable = new Uint8Array(N_ELEMS);
  const elHasSpecial = new Uint8Array(N_ELEMS);

  const SPECIAL_KEYS = new Set([
    'fire', 'blue_fire', 'cold_fire', 'torch', 'ember', 'thermite', 'sodium', 'phosphorus',
    'dry_ice', 'quicksand', 'gasoline', 'soda', 'yeast', 'honeycomb',
    'smoke', 'mist', 'poison_gas', 'chlorine', 'co2', 'hydrogen', 'helium', 'rainbow',
    'aurora', 'spore', 'star_dust', 'tornado', 'bubble', 'balloon',
    'cloud', 'rain_cloud', 'storm_cloud', 'snow_cloud', 'acid_cloud', 'ash_cloud', 'hail_cloud',
    'steam', 'sunlight', 'spark', 'plasma', 'fireball', 'tesla', 'solar_panel', 'microwave',
    'acid', 'soap', 'liquid_nitrogen', 'liquid_oxygen', 'popcorn_kernel',
    'seed', 'pollen', 'life_seed', 'sapling', 'bamboo', 'kelp', 'coral', 'mold', 'cactus',
    'grass', 'flower', 'leaf', 'moss', 'vine', 'mushroom', 'algae',
    'human', 'human_head', 'bird', 'butterfly', 'duck', 'frog', 'turtle', 'crab', 'fish',
    'bee', 'firefly', 'spider', 'snail', 'ant', 'worm', 'virus',
    'firework', 'firework_spark', 'meteor', 'bomb', 'cluster_bomb', 'cluster_sub',
    'tnt', 'c4', 'nitro', 'landmine', 'thermobaric', 'nuke',
    'fuel_rod', 'uranium', 'plutonium', 'corium', 'neutron', 'radiation',
    'control_rod', 'steam_turbine', 'condenser', 'pump', 'drain', 'sensor',
    'conveyor_r', 'conveyor_l', 'launcher', 'battery', 'lamp', 'led', 'heater', 'cooler',
    'fan', 'spout', 'magnet', 'laser', 'laser_beam', 'cloner', 'pipe', 'spring',
    'portal_blue', 'portal_orange', 'void', 'black_hole', 'white_hole', 'antimatter',
    'strange_matter', 'stasis', 'superconductor', 'midas', 'crystal', 'gray_goo', 'fairy_dust'
  ]);

  const ALWAYS_WAKE_KEYS = new Set([
    'fire', 'blue_fire', 'cold_fire', 'ember', 'smoke', 'steam', 'mist', 'bubble', 'balloon',
    'poison_gas', 'chlorine', 'co2', 'hydrogen', 'helium', 'rainbow', 'aurora', 'tornado', 'spore',
    'cloud', 'rain_cloud', 'storm_cloud', 'snow_cloud', 'acid_cloud', 'ash_cloud', 'hail_cloud',
    'sunlight', 'spark', 'plasma', 'laser', 'laser_beam', 'neutron', 'radiation', 'tesla',
    'solar_panel', 'microwave', 'fireball', 'shock_pulse',
    'firework', 'firework_spark', 'meteor', 'uranium', 'fuel_rod', 'plutonium', 'corium',
    'cluster_sub', 'phosphorus', 'sodium', 'landmine',
    'sapling', 'seed', 'grass', 'flower', 'moss', 'vine', 'bamboo', 'cactus', 'mushroom',
    'mold', 'algae', 'kelp', 'coral', 'human', 'human_head', 'bird', 'butterfly', 'duck',
    'frog', 'turtle', 'crab', 'fish', 'bee', 'ant', 'spider', 'snail', 'firefly', 'worm', 'virus',
    'battery', 'lamp', 'led', 'control_rod', 'steam_turbine', 'condenser', 'pump', 'heater',
    'cooler', 'fan', 'spout', 'drain', 'sensor', 'conveyor_r', 'conveyor_l', 'magnet', 'cloner',
    'pipe', 'spring', 'launcher', 'portal_blue', 'portal_orange',
    'void', 'black_hole', 'white_hole', 'antimatter', 'strange_matter', 'stasis',
    'superconductor', 'midas', 'life_seed', 'crystal', 'gray_goo', 'star_dust',
    'torch', 'dry_ice', 'liquid_nitrogen', 'liquid_oxygen', 'gasoline', 'soda', 'yeast',
    'honeycomb', 'quicksand', 'glitter', 'soap'
  ]);

  const WEATHERABLE_KEYS = new Set(['copper', 'iron', 'wet_concrete', 'glue', 'wood']);

  for (let i = 0; i < N_ELEMS; i++) {
    const el = LIST[i];
    elState[i] = el.state;
    elDensity[i] = el.density;
    elDisp[i] = el.dispersion || 0;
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
    elWeatherable[i] = WEATHERABLE_KEYS.has(el.key) ? 1 : 0;
    elHasSpecial[i] = SPECIAL_KEYS.has(el.key) ? 1 : 0;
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
    if (el.glow) {
      elHasGlow[i] = 1;
      elGlowR[i] = el.glow.r;
      elGlowG[i] = el.glow.g;
      elGlowB[i] = el.glow.b;
      elGlowStr[i] = el.glow.strength;
    }
  }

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

  // Precomputed 512-entry Thermal View LUT (-210°C to +1600°C)
  const THERMAL_MIN = -210;
  const THERMAL_MAX = 1600;
  const THERMAL_LUT_LEN = 512;
  const thermalLUT = new Uint32Array(THERMAL_LUT_LEN);
  const thermalBgLUT = new Uint32Array(THERMAL_LUT_LEN);
  (function buildThermalLUT() {
    for (let i = 0; i < THERMAL_LUT_LEN; i++) {
      const t = THERMAL_MIN + (i / (THERMAL_LUT_LEN - 1)) * (THERMAL_MAX - THERMAL_MIN);
      let r, g, b;
      if (t < -40) {
        const u = Math.max(0, Math.min(1, (t + 200) / 160));
        r = 24 + u * 26; g = 42 + u * 92; b = 136 + u * 92;
      } else if (t < 22) {
        const u = (t + 40) / 62;
        r = 50 - u * 16; g = 134 - u * 86; b = 228 - u * 146;
      } else if (t < 120) {
        const u = (t - 22) / 98;
        r = 34 + u * 150; g = 48 + u * 44; b = 82 - u * 40;
      } else if (t < 480) {
        const u = (t - 120) / 360;
        r = 184 + u * 64; g = 92 + u * 78; b = 42 - u * 12;
      } else {
        const u = Math.min(1, (t - 480) / 800);
        r = 248 + u * 7; g = 170 + u * 82; b = 30 + u * 210;
      }
      thermalLUT[i] = packRGBA(r, g, b, 255);
      thermalBgLUT[i] = packRGBA(r * 0.52, g * 0.52, b * 0.52, 255);
    }
  })();

  const CARD4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const CARD4_DOWN = [[0, 1], [0, -1], [-1, 0], [1, 0]];
  const PUSH_PIPE = [[0, 1], [1, 0], [-1, 0], [0, -1]];
  const CRYSTAL_DIRS = [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0]];
  const DIRS8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const SHOCK_SECTORS = 48;

  function createEngine(simCanvas, fxCanvas) {
    const simCtx = simCanvas.getContext('2d', { alpha: false, desynchronized: true });
    const fxCtx = fxCanvas.getContext('2d');

    // Two tiny mipmap canvases for zero-filter, 60fps velvety warm bloom
    const glowTiny = document.createElement('canvas');
    const glowTinyCtx = glowTiny.getContext('2d');
    const glowMid = document.createElement('canvas');
    const glowMidCtx = glowMid.getContext('2d');
    let glowImg = null;
    let glow32 = null;

    let w = 160;
    let h = 100;
    let size = w * h;

    // Active chunks (16x16 tiles) + sparse weathering chunk mask
    let cw = 10;
    let ch = 7;
    let cTotal = 70;
    let chunkNow = new Uint8Array(cTotal);
    let chunkNext = new Uint8Array(cTotal);
    let chunkWeather = new Uint8Array(cTotal);

    // Typed cell arrays
    let gridId = new Uint16Array(size);
    let gridTemp = new Float32Array(size);
    let gridVar = new Int8Array(size);
    let gridPal = new Uint8Array(size);
    let gridLife = new Uint16Array(size);
    let gridCharge = new Uint8Array(size);
    let gridMeta = new Uint16Array(size);
    let gridUpdated = new Uint8Array(size);
    let stepStamp = 1;

    // Coarse wind field + double-buffer for realistic wind advection
    let windW = 20;
    let windH = 13;
    let windVx = new Float32Array(windW * windH);
    let windVy = new Float32Array(windW * windH);
    let windVxTmp = new Float32Array(windW * windH);
    let windVyTmp = new Float32Array(windW * windH);
    let hasWind = false;

    // Precomputed atmospheric gradient sky rows
    let bgPackedNormal = new Uint32Array(h);
    let bgPackedNight = new Uint32Array(h);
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
    let welcomeFireflies = false;
    let linePreview = null;

    // Starry Night stars & shooting star
    let stars = [];
    let shootingStar = null;
    const welcomeMotes = [];
    for (let k = 0; k < 22; k++) {
      welcomeMotes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00045,
        vy: -0.00012 - Math.random() * 0.00025,
        phase: Math.random() * Math.PI * 2,
        r: 1.5 + Math.random() * 2.2
      });
    }

    // Juice FX, Propagating Shockwaves, Ballistic Flying Cells
    let shakeMag = 0;
    let flashAlpha = 0;
    let flashColor = '255,248,224';
    const fxParticles = [];
    const fxRings = [];
    const fxWindLines = [];
    const shockwaves = [];
    const flyingCells = [];
    const pendingBlasts = []; // delayed secondary shockwaves (thermobaric / chain)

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
    const MAX_GRAB_CELLS = 520;

    // Portal registry (dirty-tracked!)
    let bluePortals = [];
    let orangePortals = [];
    let hasPortals = false;
    let portalsDirty = false;

    // -----------------------------------------------------------------------
    // Chunk Waking Helpers
    // -----------------------------------------------------------------------
    function wake(x, y) {
      const cx = x >> 4;
      const cy = y >> 4;
      const ci = cy * cw + cx;
      chunkNext[ci] = 1;
      const lx = x & 15;
      const ly = y & 15;
      if (lx === 0 && cx > 0) chunkNext[ci - 1] = 1;
      else if (lx === 15 && cx < cw - 1) chunkNext[ci + 1] = 1;
      if (ly === 0 && cy > 0) chunkNext[ci - cw] = 1;
      else if (ly === 15 && cy < ch - 1) chunkNext[ci + cw] = 1;
    }

    function wakeAll() {
      chunkNow.fill(1);
      chunkNext.fill(1);
    }

    function buildSkyGradients() {
      bgPackedNormal = new Uint32Array(h);
      bgPackedNight = new Uint32Array(h);
      bgNormR = new Uint8Array(h);
      bgNormG = new Uint8Array(h);
      bgNormB = new Uint8Array(h);
      bgNightR = new Uint8Array(h);
      bgNightG = new Uint8Array(h);
      bgNightB = new Uint8Array(h);

      for (let y = 0; y < h; y++) {
        const u = y / Math.max(1, h - 1);
        const u2 = u * u;
        // Studio twilight slate -> subtle warm dusk horizon
        const nr = (20 + u * 11 + u2 * 7) | 0;
        const ng = (24 + u * 10 + u2 * 5) | 0;
        const nb = (34 + u * 9 - u2 * 2) | 0;
        bgNormR[y] = nr; bgNormG[y] = ng; bgNormB[y] = nb;
        bgPackedNormal[y] = packRGBA(nr, ng, nb, 255);

        // Starry Night deep indigo -> softly luminous horizon
        const dr = (8 + u * 7 + u2 * 5) | 0;
        const dg = (11 + u * 9 + u2 * 5) | 0;
        const db = (22 + u * 14 + u2 * 6) | 0;
        bgNightR[y] = dr; bgNightG[y] = dg; bgNightB[y] = db;
        bgPackedNight[y] = packRGBA(dr, dg, db, 255);
      }
    }

    // -----------------------------------------------------------------------
    // Sizing & Initialization
    // -----------------------------------------------------------------------
    function resize(stageW, stageH, preserve) {
      const newW = Math.max(80, Math.floor(stageW / CELL_SIZE));
      const newH = Math.max(60, Math.floor(stageH / CELL_SIZE));

      if (newW === w && newH === h && imgData) {
        fxCanvas.width = stageW;
        fxCanvas.height = stageH;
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

      gridId = new Uint16Array(size);
      gridTemp = new Float32Array(size);
      gridVar = new Int8Array(size);
      gridPal = new Uint8Array(size);
      gridLife = new Uint16Array(size);
      gridCharge = new Uint8Array(size);
      gridMeta = new Uint16Array(size);
      gridUpdated = new Uint8Array(size);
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
            if (elWeatherable[id]) chunkWeather[((y + yOffNew) >> 4) * cw + (x >> 4)] = 1;
          }
        }
        portalsDirty = true;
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

      fxCanvas.width = stageW;
      fxCanvas.height = stageH;

      const tw = Math.max(24, Math.ceil(w / 6));
      const th = Math.max(16, Math.ceil(h / 6));
      glowTiny.width = tw;
      glowTiny.height = th;
      glowMid.width = tw * 2;
      glowMid.height = th * 2;
      glowImg = glowTinyCtx.createImageData(tw, th);
      glow32 = new Uint32Array(glowImg.data.buffer);

      // Seed delicate twinkling stars for Starry Night
      stars = [];
      const starCount = Math.min(84, Math.floor((w * h) / 560));
      for (let s = 0; s < starCount; s++) {
        stars.push({
          gx: randInt(w),
          gy: randInt(Math.floor(h * 0.68)),
          phase: rand() * Math.PI * 2,
          speed: 0.025 + rand() * 0.055,
          warm: rand() < 0.38,
          big: rand() < 0.2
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
      windVx.fill(0);
      windVy.fill(0);
      hasWind = false;
      fxParticles.length = 0;
      fxRings.length = 0;
      fxWindLines.length = 0;
      shockwaves.length = 0;
      flyingCells.length = 0;
      pendingBlasts.length = 0;
      grabHeld.length = 0;
      grabActive = false;
      shakeMag = 0;
      flashAlpha = 0;
      hasPortals = false;
      portalsDirty = false;
      bluePortals.length = 0;
      orangePortals.length = 0;
      chunkNow.fill(0);
      chunkNext.fill(0);
      chunkWeather.fill(0);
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

      const el = LIST[elemId] || LIST[0];
      gridId[i] = elemId;
      gridTemp[i] = el.temp;
      gridVar[i] = el.varAmt ? (((rand() * 2 - 1) * el.varAmt) | 0) : 0;
      gridPal[i] = el.palette ? randInt(el.palette.length) : 0;
      gridCharge[i] = 0;
      gridUpdated[i] = stepStamp;
      wake(x, y);

      if (elWeatherable[elemId]) {
        chunkWeather[(y >> 4) * cw + (x >> 4)] = 1;
      }

      if (elemId === ID.fire || elemId === ID.blue_fire || elemId === ID.cold_fire) {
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
      } else if (elemId === ID.balloon) {
        gridLife[i] = 0; gridMeta[i] = 0;
      } else if (elemId === ID.sapling) {
        gridLife[i] = 15 + randInt(13);
        gridMeta[i] = customMeta != null ? customMeta : 0;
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
        hasPortals = true; portalsDirty = true; gridLife[i] = 0; gridMeta[i] = 0;
      } else if (elemId === ID.firework) {
        gridLife[i] = 28 + randInt(34);
        gridMeta[i] = customMeta != null ? customMeta : 1;
      } else if (elemId === ID.firework_spark) {
        gridLife[i] = 24 + randInt(26); gridMeta[i] = customMeta || 0;
      } else if (elemId === ID.meteor) {
        gridLife[i] = 200;
        gridMeta[i] = customMeta != null ? customMeta : (rand() < 0.5 ? 1 : 2);
      } else if (elemId === ID.fireball) {
        gridLife[i] = 120;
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
          gridPal[hi] = randInt(LIST[ID.human_head].palette.length);
          gridVar[hi] = 0;
          gridLife[hi] = 0;
          gridMeta[hi] = gridMeta[i];
          gridUpdated[hi] = stepStamp;
          wake(x, y - 1);
        }
      } else if (
        elemId === ID.fish || elemId === ID.ant || elemId === ID.worm ||
        elemId === ID.bird || elemId === ID.duck || elemId === ID.frog ||
        elemId === ID.crab || elemId === ID.turtle || elemId === ID.snail ||
        elemId === ID.spider || elemId === ID.butterfly
      ) {
        gridLife[i] = randInt(30);
        gridMeta[i] = rand() < 0.5 ? 1 : 2;
      } else if (elemId === ID.bee || elemId === ID.firefly) {
        gridLife[i] = randInt(60);
        gridMeta[i] = randInt(8);
      } else if (elemId === ID.crystal) {
        gridLife[i] = customMeta != null ? customMeta : 10; gridMeta[i] = 0;
      } else if (elemId === ID.poison_gas || elemId === ID.mist || elemId === ID.chlorine) {
        gridLife[i] = 180 + randInt(160); gridMeta[i] = 0;
      } else if (elemId === ID.co2 || elemId === ID.helium || elemId === ID.hydrogen) {
        gridLife[i] = 280 + randInt(200); gridMeta[i] = 0;
      } else if (elemId === ID.spore) {
        gridLife[i] = 100 + randInt(100); gridMeta[i] = 0;
      } else if (elemId === ID.ember) {
        gridLife[i] = 95 + randInt(115); gridMeta[i] = 0;
      } else if (elemId === ID.star_dust) {
        gridLife[i] = randInt(120); gridMeta[i] = 0;
      } else if (elemId === ID.copper || elemId === ID.iron || elemId === ID.wet_concrete || elemId === ID.glue) {
        gridLife[i] = 0; // Weathering / oxidation / curing progress (0..255)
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
      gridId[i] = 0;
      gridTemp[i] = AMBIENT_TEMP;
      gridVar[i] = 0;
      gridPal[i] = 0;
      gridLife[i] = 0;
      gridCharge[i] = 0;
      gridMeta[i] = 0;
      wake(x, y);
    }

    function swapCells(i1, i2, x1, y1, x2, y2) {
      let t;
      t = gridId[i1]; gridId[i1] = gridId[i2]; gridId[i2] = t;
      t = gridTemp[i1]; gridTemp[i1] = gridTemp[i2]; gridTemp[i2] = t;
      t = gridVar[i1]; gridVar[i1] = gridVar[i2]; gridVar[i2] = t;
      t = gridPal[i1]; gridPal[i1] = gridPal[i2]; gridPal[i2] = t;
      t = gridLife[i1]; gridLife[i1] = gridLife[i2]; gridLife[i2] = t;
      t = gridCharge[i1]; gridCharge[i1] = gridCharge[i2]; gridCharge[i2] = t;
      t = gridMeta[i1]; gridMeta[i1] = gridMeta[i2]; gridMeta[i2] = t;
      gridUpdated[i1] = stepStamp;
      gridUpdated[i2] = stepStamp;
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
      gridUpdated[i2] = stepStamp;

      gridId[i1] = 0;
      gridTemp[i1] = AMBIENT_TEMP;
      gridVar[i1] = 0;
      gridPal[i1] = 0;
      gridLife[i1] = 0;
      gridCharge[i1] = 0;
      gridMeta[i1] = 0;
      if (elWeatherable[movedId]) chunkWeather[(y2 >> 4) * cw + (x2 >> 4)] = 1;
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
    }

    // -----------------------------------------------------------------------
    // Enhanced Advecting Wind Field (Really moves powders & liquids!)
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
          // Wake chunks touched by wind so resting sand & water ponds respond IMMEDIATELY
          const px = Math.min(w - 1, Math.max(0, wx * WIND_STEP + 4));
          const py = Math.min(h - 1, Math.max(0, wy * WIND_STEP + 4));
          wake(px, py);
          if (px + 8 < w) wake(px + 8, py);
          if (py + 8 < h) wake(px, py + 8);
        }
      }
      if (!silent && rand() < 0.62 && fxWindLines.length < 85) {
        fxWindLines.push({
          x: gx * CELL_SIZE + (rand() - 0.5) * radius * CELL_SIZE * 1.1,
          y: gy * CELL_SIZE + (rand() - 0.5) * radius * CELL_SIZE * 1.1,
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
        // Gentle advection & diffusion so wind gusts propagate smoothly across the stage!
        for (let wy = 0; wy < windH; wy++) {
          const row = wy * windW;
          for (let wx = 0; wx < windW; wx++) {
            const i = row + wx;
            let vx = windVx[i];
            let vy = windVy[i];
            // Sample slightly upwind + smooth neighbors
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

            // Keep chunks awake where strong wind blows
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
    // Ballistic Flying Cells (Shockwave debris, splashes & Grab flings!)
    // -----------------------------------------------------------------------
    function spawnFlyingCell(x, y, vx, vy, id, temp, pal, varAmt, life, meta) {
      if (id === 0 || flyingCells.length >= 620) return false;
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
          return true;
        }
        return false;
      };

      if (tryPlace(cx, cy)) return true;
      for (let rad = 1; rad <= 4; rad++) {
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
            if (tryPlace(cx + dx, cy + dy)) return true;
          }
        }
      }
      return false;
    }

    function stepFlyingCells() {
      if (flyingCells.length === 0) return;
      for (let i = flyingCells.length - 1; i >= 0; i--) {
        const fc = flyingCells[i];
        fc.age++;
        const prevX = fc.x;
        const prevY = fc.y;

        // Gravity + wind drag
        if (!zeroG) fc.vy += 0.15;
        if (hasWind) {
          const wf = Math.max(0.18, elWind[fc.id]);
          fc.vx += getWindX(fc.x | 0, fc.y | 0) * wf * 0.04;
          fc.vy += getWindY(fc.x | 0, fc.y | 0) * wf * 0.04;
        }
        fc.vx *= 0.992;
        fc.vy *= 0.992;

        // Substep movement so fast debris doesn't skip walls
        const dist = Math.hypot(fc.vx, fc.vy);
        const steps = Math.max(1, Math.min(6, Math.ceil(dist)));
        const sx = fc.vx / steps;
        const sy = fc.vy / steps;
        let hit = false;

        for (let s = 0; s < steps; s++) {
          const nx = fc.x + sx;
          const ny = fc.y + sy;
          const ix = Math.round(nx);
          const iy = Math.round(ny);

          if (ix < 0 || ix >= w || iy < 0 || iy >= h) {
            if (iy >= h - 1 || ix <= 0 || ix >= w - 1) {
              depositCellNear(Math.round(fc.x), Math.round(fc.y), fc);
              hit = true;
              break;
            }
            // Out top -> bounce back slightly or disappear if way above
            if (iy < -16) { hit = true; break; }
            fc.x = nx; fc.y = ny;
            continue;
          }

          const hitId = gridId[iy * w + ix];
          if (hitId !== 0 && elState[hitId] !== STATE.GAS && fc.age > 1) {
            // High-speed impact physics!
            if (fc.id === ID.cluster_sub || fc.id === ID.bomb || fc.id === ID.nitro) {
              explode(ix, iy, fc.id === ID.cluster_sub ? 8 : (fc.id === ID.nitro ? 15 : 11));
              hit = true;
              break;
            }
            if (fc.id === ID.antimatter) {
              explode(ix, iy, 22, { heat: 2600, color: [252, 128, 244] });
              hit = true;
              break;
            }
            // Fast solid chunk smashing fragile glass/ice!
            if (dist > 2.4 && elDensity[fc.id] >= 1.8 && (hitId === ID.glass || hitId === ID.ice)) {
              const shId = elShatterId[hitId] || ID.sand;
              clearCell(ix, iy);
              spawnFlyingCell(ix, iy, fc.vx * 0.6 + (rand() - 0.5) * 1.4, fc.vy * 0.6 - 0.5, shId, 22, 0, 0, 0, 0);
              Audio.playShatter && Audio.playShatter();
              fc.vx *= 0.72; fc.vy *= 0.72;
              fc.x = nx; fc.y = ny;
              continue;
            }
            // Bounce off rubber or spring!
            if ((hitId === ID.rubber || hitId === ID.spring) && fc.age < 90) {
              fc.vy = -Math.abs(fc.vy) * (hitId === ID.spring ? 1.15 : 0.72) - 0.8;
              fc.vx *= 0.85;
              Audio.playBounce();
              break;
            }
            // Land right before impact
            depositCellNear(Math.round(fc.x), Math.round(fc.y), fc);
            hit = true;
            break;
          }

          fc.x = nx;
          fc.y = ny;
        }

        if (hit || fc.age > 180) {
          if (!hit && inBounds(Math.round(fc.x), Math.round(fc.y))) {
            depositCellNear(Math.round(fc.x), Math.round(fc.y), fc);
          }
          // Swap-remove O(1)
          flyingCells[i] = flyingCells[flyingCells.length - 1];
          flyingCells.pop();
        } else {
          fc.prevX = prevX;
          fc.prevY = prevY;
        }
      }
    }

    // -----------------------------------------------------------------------
    // FX, Realistic Propagating Occluded Shockwaves & Explosions
    // -----------------------------------------------------------------------
    function spawnFxParticle(gx, gy, vx, vy, r, g, b, life, sizePx) {
      if (fxParticles.length >= 320) return;
      fxParticles.push({
        x: gx * CELL_SIZE,
        y: gy * CELL_SIZE,
        vx, vy, r, g, b,
        life, maxLife: life,
        size: sizePx || 3
      });
    }

    function spawnRing(gx, gy, maxRadius, r, g, b) {
      if (fxRings.length >= 24) return;
      fxRings.push({
        x: gx * CELL_SIZE,
        y: gy * CELL_SIZE,
        radius: 4,
        maxRadius: maxRadius * CELL_SIZE,
        r, g, b,
        life: 16,
        maxLife: 16
      });
    }

    function spawnShockwave(cx, cy, power, opts) {
      opts = opts || {};
      if (shockwaves.length >= 14) {
        shockwaves.shift();
      }
      const maxR = Math.min(Math.max(w, h) * 0.85, Math.round(power * 3.2 + 8));
      const sectors = new Float32Array(SHOCK_SECTORS);
      sectors.fill(1.0);
      shockwaves.push({
        cx, cy,
        power,
        curR: opts.startR != null ? opts.startR : Math.max(2, power * 0.35),
        maxR,
        speed: 1.9 + power * 0.055,
        sectors,
        color: opts.color || [255, 224, 172],
        nuclear: !!opts.nuclear,
        pureShock: !!opts.pureShock,
        heat: opts.heat || 0
      });
    }

    function stepShockwaves() {
      // Handle delayed secondary blasts (thermobaric double shockwave)
      for (let i = pendingBlasts.length - 1; i >= 0; i--) {
        const pb = pendingBlasts[i];
        pb.delay--;
        if (pb.delay <= 0) {
          explode(pb.cx, pb.cy, pb.radius, pb.opts);
          pendingBlasts[i] = pendingBlasts[pendingBlasts.length - 1];
          pendingBlasts.pop();
        }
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
        const basePressure = sw.power * Math.pow(Math.max(0, 1 - distNorm), 1.32);

        if (basePressure < 0.32) continue;

        // Sample expanding wavefront shell radially
        const numSamples = Math.max(24, Math.min(260, Math.ceil(2 * Math.PI * rMid * 1.1)));
        const angleStep = (Math.PI * 2) / numSamples;
        const radSteps = Math.max(1, Math.ceil(sw.speed));

        for (let a = 0; a < numSamples; a++) {
          const ang = a * angleStep;
          const sec = Math.min(SHOCK_SECTORS - 1, ((a / numSamples) * SHOCK_SECTORS) | 0);
          const secStrength = sw.sectors[sec];
          if (secStrength < 0.08) continue;

          const pressure = basePressure * secStrength;
          if (pressure < 0.32) continue;

          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);

          // Inject radial blast wind along the moving shock front
          if ((a & 3) === 0) {
            const wxp = sw.cx + cosA * rMid;
            const wyp = sw.cy + sinA * rMid;
            if (inBounds(wxp | 0, wyp | 0)) {
              const wImp = Math.min(5.5, pressure * 0.42);
              addWind(wxp, wyp, cosA * wImp, sinA * wImp, Math.max(4, sw.power * 0.45), true);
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

            // Sympathetic chain detonation when shockwave strikes explosives!
            if (
              (cid === ID.nitro && pressure > 1.4) ||
              ((cid === ID.tnt || cid === ID.bomb || cid === ID.c4 || cid === ID.landmine ||
                cid === ID.thermobaric || cid === ID.cluster_bomb || cid === ID.nuke) && pressure > 4.2) ||
              (cid === ID.gunpowder && pressure > 3.2)
            ) {
              gridTemp[idx] = 650;
              gridCharge[idx] = 4;
              wake(x, y);
              gridUpdated[idx] = stepStamp;
              continue;
            }

            if (st === STATE.SOLID) {
              const resist = elBlastResist[cid];

              // Realistic blast shadow / occlusion behind tough solids!
              if (resist >= 0.5) {
                sw.sectors[sec] *= Math.max(0.18, 1 - resist * 0.42);
              }

              // Shatter / dislodgement threshold increases nonlinearly with blast resistance
              const thresh = resist * resist * 22.0 + 1.15;
              if (resist < 0.99 && pressure > thresh) {
                const excess = pressure - thresh;
                const launchProb = Math.min(0.95, 0.28 + excess * 0.14);
                if (rand() < launchProb) {
                  const debrisId = elShatterId[cid] || cid;
                  const spd = Math.min(6.2, 1.3 + excess * 0.36 + rand() * 0.8);
                  const tmp = gridTemp[idx] + (sw.heat ? sw.heat * 0.15 * (1 - distNorm) : 0);
                  const pal = gridPal[idx];
                  clearCell(x, y);
                  if (rand() < 0.65) {
                    spawnFlyingCell(
                      x, y,
                      cosA * spd + (rand() - 0.5) * 0.7,
                      sinA * spd - 0.6 - rand() * 0.7,
                      debrisId, tmp, pal, 0, 0, 0
                    );
                  } else if (debrisId !== cid) {
                    setCell(x, y, debrisId);
                  }
                  if (cid === ID.glass || cid === ID.ice) Audio.playShatter && Audio.playShatter();
                  gridUpdated[idx] = stepStamp;
                }
              } else if (
                (cid === ID.leaf || cid === ID.flower || cid === ID.vine || cid === ID.web || cid === ID.grass) &&
                pressure > 1.2 && rand() < 0.42
              ) {
                const outId = cid === ID.leaf ? ID.petal : (cid === ID.web ? 0 : cid);
                clearCell(x, y);
                if (outId) {
                  const spd = Math.min(4.2, 1.0 + pressure * 0.3);
                  spawnFlyingCell(x, y, cosA * spd, sinA * spd - 0.6, outId, 22, 0, 0, 0, 0);
                }
                gridUpdated[idx] = stepStamp;
              }
            } else if (st === STATE.LIQUID) {
              // Dramatic shockwave impact on liquids: craters, splashes & waves!
              const dens = Math.max(0.65, elDensity[cid]);
              const imp = pressure / dens;
              if (imp > 1.8 && rand() < Math.min(0.88, imp * 0.24)) {
                const spd = Math.min(6.4, 1.1 + imp * 0.38 + rand() * 0.8);
                const tmp = gridTemp[idx];
                const pal = gridPal[idx];
                const v = gridVar[idx];
                clearCell(x, y);
                spawnFlyingCell(
                  x, y,
                  cosA * spd + (rand() - 0.5) * 0.6,
                  sinA * spd - 0.9 - imp * 0.16,
                  cid, tmp, pal, v, 0, 0
                );
                gridUpdated[idx] = stepStamp;
              } else if (imp > 0.55) {
                // Ripple / surge displacement even far from the blast!
                const tx = x + (cosA > 0.25 ? 1 : (cosA < -0.25 ? -1 : 0));
                const ty = y + (sinA > 0.3 ? 1 : -1);
                if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) {
                  moveCell(idx, ty * w + tx, x, y, tx, ty);
                }
              }
            } else if (st === STATE.POWDER || st === STATE.CREATURE) {
              const dens = Math.max(0.45, elDensity[cid]);
              const imp = pressure / dens;
              if (cid === ID.human_head) continue;
              if (imp > 1.25 && rand() < Math.min(0.9, imp * 0.28)) {
                const spd = Math.min(6.5, 1.2 + imp * 0.42 + rand() * 0.8);
                const tmp = gridTemp[idx];
                const pal = gridPal[idx];
                const v = gridVar[idx];
                const meta = gridMeta[idx];
                if (cid === ID.human && y > 0 && gridId[(y - 1) * w + x] === ID.human_head) {
                  clearCell(x, y - 1);
                }
                clearCell(x, y);
                spawnFlyingCell(
                  x, y,
                  cosA * spd + (rand() - 0.5) * 0.7,
                  sinA * spd - 0.85 - imp * 0.14,
                  cid, tmp, pal, v, 0, meta
                );
                gridUpdated[idx] = stepStamp;
              } else if (imp > 0.45) {
                const tx = x + (cosA >= 0 ? 1 : -1);
                const ty = y - (rand() < 0.45 ? 1 : 0);
                if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) {
                  moveCell(idx, ty * w + tx, x, y, tx, ty);
                }
              }
            } else if (st === STATE.GAS || st === STATE.ENERGY) {
              const tx = x + Math.round(cosA * 2);
              const ty = y + Math.round(sinA * 2);
              if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) {
                moveCell(idx, ty * w + tx, x, y, tx, ty);
              }
            }
          }
        }
      }
    }

    function explode(cx, cy, radius, opts) {
      opts = opts || {};
      const r2 = radius * radius;
      const heat = opts.heat || (800 + radius * 45);
      const ringColor = opts.color || [255, 182, 92];
      const spawnLava = !!opts.lava;
      const nuclear = !!opts.nuclear;
      const pureShock = !!opts.pureShock;

      shakeMag = Math.min(18, shakeMag + radius * 0.48);
      if (radius >= 18) {
        flashAlpha = Math.min(0.65, radius * 0.018);
        flashColor = nuclear ? '220,255,216' : `${ringColor[0]},${ringColor[1]},${ringColor[2]}`;
      }
      spawnRing(cx, cy, radius * 1.4, ringColor[0], ringColor[1], ringColor[2]);
      Audio.playExplosion(radius / 11);

      // Launch real physical propagating shockwave scaled to explosion size!
      spawnShockwave(cx, cy, radius, {
        color: ringColor,
        nuclear,
        pureShock,
        heat: pureShock ? 0 : heat,
        startR: pureShock ? 2 : Math.max(2, radius * 0.55)
      });

      if (!pureShock) {
        for (let dy = -radius; dy <= radius; dy++) {
          const y = cy + dy;
          if (y < 0 || y >= h) continue;
          for (let dx = -radius; dx <= radius; dx++) {
            const x = cx + dx;
            if (x < 0 || x >= w) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 > r2) continue;
            const distRatio = Math.sqrt(d2) / Math.max(1, radius);
            const idx = y * w + x;
            const cid = gridId[idx];

            if (cid !== 0 && elBlastResist[cid] >= 1.0) continue;

            if (
              (cid === ID.tnt || cid === ID.bomb || cid === ID.c4 || cid === ID.nitro ||
               cid === ID.thermobaric || cid === ID.nuke || cid === ID.cluster_bomb) &&
              distRatio > 0.24 && rand() < 0.72
            ) {
              gridTemp[idx] = 700;
              gridCharge[idx] = 4;
              wake(x, y);
              continue;
            }

            const breakChance = (1 - distRatio * 0.7) * (1 - elBlastResist[cid] * 0.92);
            if (cid === 0 || rand() < breakChance) {
              if (distRatio < 0.48 && rand() < 0.58) {
                setCell(x, y, spawnLava && rand() < 0.45 ? ID.lava : (nuclear ? ID.plasma : ID.fire));
                gridTemp[idx] = heat;
              } else if (nuclear && rand() < 0.14) {
                setCell(x, y, ID.radiation, randInt(8));
              } else if (rand() < 0.34) {
                setCell(x, y, rand() < 0.45 ? ID.ember : ID.smoke);
                gridTemp[idx] = heat * 0.55;
              } else {
                clearCell(x, y);
              }
            } else {
              gridTemp[idx] = Math.min(2400, gridTemp[idx] + heat * (1 - distRatio) * 0.5);
              wake(x, y);
            }
          }
        }
      }

      // Radial blast wind burst
      const windRings = 10;
      const windStr = Math.min(7.5, 1.8 + radius * 0.22);
      for (let a = 0; a < windRings; a++) {
        const ang = (a / windRings) * Math.PI * 2;
        addWind(
          cx + Math.cos(ang) * radius * 0.45,
          cy + Math.sin(ang) * radius * 0.45,
          Math.cos(ang) * windStr,
          Math.sin(ang) * windStr,
          radius * 0.85,
          true
        );
      }

      // Visual blast sparks
      const count = Math.min(34, Math.floor(radius * 1.9));
      for (let k = 0; k < count; k++) {
        const ang = rand() * Math.PI * 2;
        const spd = 1.6 + rand() * (radius * 0.36);
        spawnFxParticle(
          cx, cy,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 0.7,
          ringColor[0], ringColor[1], ringColor[2],
          16 + rand() * 18,
          2 + rand() * 2.8
        );
      }

      // Nuclear fallout mushroom ash cloud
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
            setCell(x, y, ID.glass);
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
      const el = LIST[ID.firework_spark];
      const col = el.palette[palIdx % el.palette.length];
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
          gridPal[sy * w + sx] = palIdx % el.palette.length;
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
            dx: x - gx,
            dy: y - gy,
            id: cid,
            temp: gridTemp[idx],
            varAmt: gridVar[idx],
            pal: gridPal[idx],
            life: gridLife[idx],
            charge: gridCharge[idx],
            meta: gridMeta[idx],
            isSolid: st === STATE.SOLID
          });
          clearCell(x, y);
          scooped++;

          // Keep human head paired with body!
          if (cid === ID.human && y > 0 && gridId[(y - 1) * w + x] === ID.human_head && grabHeld.length < MAX_GRAB_CELLS) {
            const hi = (y - 1) * w + x;
            grabHeld.push({
              dx: x - gx, dy: y - 1 - gy,
              id: ID.human_head, temp: gridTemp[hi], varAmt: gridVar[hi],
              pal: gridPal[hi], life: 0, charge: 0, meta: gridMeta[hi], isSolid: false
            });
            clearCell(x, y - 1);
          }
        }
      }
      return scooped;
    }

    function startGrab(gx, gy, radius) {
      grabActive = true;
      grabX = gx;
      grabY = gy;
      grabVx = 0;
      grabVy = 0;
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
      grabX = gx;
      grabY = gy;
      grabRadius = Math.max(2, radius);

      // If hand started empty in open air, scoop whatever solid/liquid it touches first!
      if (grabHeld.length === 0) {
        const got = scoopCellsAt(gx, gy, grabRadius, true);
        if (got > 0 && Audio.playGrab) Audio.playGrab(true);
      } else if (grabHeld.length < MAX_GRAB_CELLS * 0.7) {
        // Continuously pull in additional loose liquids & powders touched while dragging!
        scoopCellsAt(gx, gy, Math.max(1, grabRadius - 1), false);
      }
    }

    function tickGrab() {
      if (!grabActive) return;
      grabPulse += 0.14;
      grabVx *= 0.84;
      grabVy *= 0.84;

      // Continuous tactile attraction field: pulls nearby liquids, powders & creatures smoothly toward the hand!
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

          // Pull toward cursor!
          if (rand() < 0.58) {
            const stepX = dx > 0 ? 1 : (dx < 0 ? -1 : 0);
            const stepY = dy > 0 ? 1 : (dy < 0 ? -1 : 0);
            const tx = x + stepX;
            const ty = y + stepY;
            if (inBounds(tx, ty)) {
              const ti = ty * w + tx;
              if (gridId[ti] === 0) {
                moveCell(idx, ti, x, y, tx, ty);
              } else if (d2 <= grabRadius * grabRadius && grabHeld.length < MAX_GRAB_CELLS && rand() < 0.25) {
                grabHeld.push({
                  dx: x - grabX, dy: y - grabY,
                  id: cid, temp: gridTemp[idx], varAmt: gridVar[idx],
                  pal: gridPal[idx], life: gridLife[idx], charge: gridCharge[idx],
                  meta: gridMeta[idx], isSolid: false
                });
                clearCell(x, y);
              }
            }
          }
        }
      }

      // Gently pull held loose liquids/powders slightly tighter into a cohesive floating blob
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
      const clampVx = Math.max(-5.5, Math.min(5.5, grabVx * 1.35));
      const clampVy = Math.max(-5.5, Math.min(5.5, grabVy * 1.35));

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
          // Gentle drop: if placing a solid directly onto liquid, displace liquid neatly!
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
    // Painting & Tools (with optional horizontal Mirror symmetry!)
    // -----------------------------------------------------------------------
    function applyToolSingle(gx, gy, tool, elemId, radius, shape, prevGx, prevGy) {
      if (tool === 'wind') {
        const dx = prevGx != null ? (gx - prevGx) : 0;
        const dy = prevGy != null ? (gy - prevGy) : 0;
        const len = Math.hypot(dx, dy);
        const vx = len > 0.2 ? (dx / len) * 4.2 : 2.6;
        const vy = len > 0.2 ? (dy / len) * 4.2 : -0.6;
        addWind(gx, gy, vx, vy, Math.max(8, radius * 1.9), false);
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

      if (tool === 'brush' && (elemId === ID.human || elemId === ID.meteor || elemId === ID.lightning || elemId === ID.tornado || elemId === ID.fireball) && r <= 3) {
        if (elemId === ID.lightning) {
          strikeLightning(gx, gy);
        } else if (inBounds(gx, gy) && gridId[gy * w + gx] === 0) {
          setCell(gx, gy, elemId);
          Audio.playPaint(LIST[elemId].sound);
        }
        return;
      }

      if (tool === 'brush' && elemId === ID.lightning) {
        strikeLightning(gx, gy);
        return;
      }

      let painted = false;
      const targetEl = LIST[elemId];
      const sparse = tool === 'brush' && (
        elState[elemId] === STATE.CREATURE || elemId === ID.firework ||
        elemId === ID.sapling || elemId === ID.meteor || elemId === ID.balloon ||
        elemId === ID.tornado || elemId === ID.fireball || elemId === ID.life_seed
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
            if (gridId[idx] !== 0) {
              clearCell(x, y);
              painted = true;
            }
          } else if (tool === 'brush') {
            if (sparse && rand() > (r === 0 ? 1 : 0.055)) continue;
            if (gridId[idx] === 0 || elState[elemId] === STATE.SOLID || elState[elemId] === STATE.ENERGY) {
              if (gridId[idx] !== 0 && elState[elemId] !== STATE.SOLID && elState[elemId] !== STATE.ENERGY) continue;
              setCell(x, y, elemId);
              painted = true;
            }
          } else if (tool === 'heat') {
            gridTemp[idx] = Math.min(2400, gridTemp[idx] + 45);
            wake(x, y);
            if (rand() < 0.08) spawnFxParticle(x, y, 0, -0.7, 255, 152, 70, 10, 2);
            painted = true;
          } else if (tool === 'cool') {
            gridTemp[idx] = Math.max(-210, gridTemp[idx] - 36);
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
            if (gridId[idx] !== 0 && elState[gridId[idx]] !== STATE.SOLID) {
              const nx = x + randInt(3) - 1;
              const ny = y + randInt(3) - 1;
              if (inBounds(nx, ny)) {
                const ni = ny * w + nx;
                if (gridId[ni] === 0 || elState[gridId[ni]] !== STATE.SOLID) {
                  swapCells(idx, ni, x, y, nx, ny);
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

    function applyTool(gx, gy, tool, elemId, radius, shape, prevGx, prevGy, mirror) {
      applyToolSingle(gx, gy, tool, elemId, radius, shape, prevGx, prevGy);
      if (mirror) {
        const mx = w - 1 - gx;
        const pmx = prevGx != null ? (w - 1 - prevGx) : null;
        if (mx !== gx) {
          applyToolSingle(mx, gy, tool, elemId, radius, shape, pmx, prevGy);
        }
      }
    }

    function applyLine(x0, y0, x1, y1, tool, elemId, radius, shape, mirror) {
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      let px = x0, py = y0;
      let steps = 0;

      while (true) {
        applyTool(x0, y0, tool, elemId, radius, shape, px, py, mirror);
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

      const maxCells = 16000;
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
    // Physics Movement Helpers (Realistic Wind + Zero-G!)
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
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
          moveCell(i, ny * w + nx, x, y, nx, ny);
        }
      }
      wake(x, y);
    }

    function stepPowder(x, y, i, id) {
      if (zeroG) { stepZeroGDrift(x, y, i, id); return; }

      // REALISTIC WIND INTERACTION WITH BOTH RESTING & FALLING POWDERS!
      if (hasWind) {
        const wf = elWind[id];
        if (wf > 0) {
          const wx = getWindX(x, y);
          const wy = getWindY(x, y);
          const absWx = wx < 0 ? -wx : wx;
          const absWy = wy < 0 ? -wy : wy;
          const airAbove = y > 0 && gridId[i - w] === 0;
          const airBelow = y < h - 1 && gridId[i + w] === 0;

          if (absWx > 0.22 || wy < -0.35) {
            const wDir = wx >= 0 ? 1 : -1;
            if (airBelow) {
              // Mid-air powder deflects strongly with wind & updrafts
              if (absWx > 0.2 && rand() < Math.min(0.94, absWx * wf * 0.45)) {
                const stepDist = absWx * wf > 1.8 ? 2 : 1;
                const nx = x + wDir * stepDist;
                const ny = (wy < -0.45 && y > 0 && rand() < wf * 0.55) ? y - 1 : y;
                if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
                  moveCell(i, ny * w + nx, x, y, nx, ny);
                  return;
                }
              }
              if (wy < -0.55 && y > 0 && rand() < Math.min(0.88, absWy * wf * 0.45) && gridId[i - w] === 0) {
                moveCell(i, i - w, x, y, x, y - 1);
                return;
              }
            } else if (airAbove || (x > 0 && gridId[i - 1] === 0) || (x < w - 1 && gridId[i + 1] === 0)) {
              // Resting exposed surface powder: aerodynamic saltation & lift!
              const liftForce = (absWx + Math.max(0, -wy) * 1.4) * wf;
              if (liftForce > 0.42 && rand() < Math.min(0.85, liftForce * 0.34)) {
                // Strong gust lifts grains upward-downwind into swirling plumes!
                if (liftForce > 1.9 && airAbove && rand() < 0.24) {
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
                if (airAbove && wy < -0.5 && gridId[i - w] === 0) {
                  moveCell(i, i - w, x, y, x, y - 1);
                  return;
                }
              }
            }
          }
        }
      }

      if (elDensity[id] < 0.7 && rand() < 0.42) {
        const sway = rand() < 0.5 ? -1 : 1;
        const nx = x + sway;
        if (inBounds(nx, y) && gridId[y * w + nx] === 0) {
          moveCell(i, y * w + nx, x, y, nx, y);
        } else {
          wake(x, y);
        }
        return;
      }

      if (y >= h - 1) return;

      const below = (y + 1) * w + x;
      const bId = gridId[below];
      if (bId === 0) { moveCell(i, below, x, y, x, y + 1); return; }
      if (canDisplace(id, bId)) { swapCells(i, below, x, y, x, y + 1); return; }

      const dir = rand() < 0.5 ? -1 : 1;
      const x1 = x + dir;
      if (x1 >= 0 && x1 < w) {
        const d1 = (y + 1) * w + x1;
        if (gridId[d1] === 0) { moveCell(i, d1, x, y, x1, y + 1); return; }
        if (canDisplace(id, gridId[d1])) { swapCells(i, d1, x, y, x1, y + 1); return; }
      }
      const x2 = x - dir;
      if (x2 >= 0 && x2 < w) {
        const d2 = (y + 1) * w + x2;
        if (gridId[d2] === 0) { moveCell(i, d2, x, y, x2, y + 1); return; }
        if (canDisplace(id, gridId[d2])) { swapCells(i, d2, x, y, x2, y + 1); return; }
      }
    }

    function stepLiquid(x, y, i, id) {
      if (zeroG) { stepZeroGDrift(x, y, i, id); return; }

      // REALISTIC WIND INTERACTION WITH LIQUIDS (Waves, Surface Surge & Spray!)
      let windBiasDir = 0;
      if (hasWind) {
        const wf = elWind[id];
        if (wf > 0) {
          const wx = getWindX(x, y);
          const wy = getWindY(x, y);
          const absWx = wx < 0 ? -wx : wx;
          const airAbove = y > 0 && gridId[i - w] === 0;
          const airBelow = y < h - 1 && gridId[i + w] === 0;

          if (absWx > 0.25) windBiasDir = wx > 0 ? 1 : -1;

          if (airBelow && (absWx > 0.25 || wy < -0.5)) {
            // Falling liquid stream bends cleanly with the wind!
            if (rand() < Math.min(0.9, absWx * wf * 0.48)) {
              const nx = x + (wx >= 0 ? 1 : -1);
              if (inBounds(nx, y) && gridId[y * w + nx] === 0) {
                moveCell(i, y * w + nx, x, y, nx, y);
                return;
              }
            }
          } else if (airAbove && (absWx > 0.35 || wy < -0.5)) {
            // Surface liquid: rolling waves & airborne spray droplets!
            const pushForce = (absWx + Math.max(0, -wy) * 1.2) * wf;
            if (pushForce > 1.55 && rand() < Math.min(0.28, pushForce * 0.1)) {
              // Whip droplet into the air!
              const tmp = gridTemp[i], pal = gridPal[i], v = gridVar[i];
              clearCell(x, y);
              spawnFlyingCell(
                x, y - 1,
                wx * wf * 0.55 + (rand() - 0.5) * 0.5,
                -0.85 - Math.min(2.4, pushForce * 0.38),
                id, tmp, pal, v, 0, 0
              );
              return;
            }
            if (pushForce > 0.38 && rand() < Math.min(0.86, pushForce * 0.42)) {
              const wDir = wx >= 0 ? 1 : -1;
              // Climb up slightly for wave crest or surge downwind!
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

      if (y < h - 1) {
        const below = (y + 1) * w + x;
        const bId = gridId[below];
        if (bId === 0) { moveCell(i, below, x, y, x, y + 1); return; }
        if (canDisplace(id, bId)) { swapCells(i, below, x, y, x, y + 1); return; }

        const dir = windBiasDir !== 0 && rand() < 0.72 ? windBiasDir : (rand() < 0.5 ? -1 : 1);
        const x1 = x + dir;
        if (x1 >= 0 && x1 < w) {
          const d1 = (y + 1) * w + x1;
          if (gridId[d1] === 0) { moveCell(i, d1, x, y, x1, y + 1); return; }
          if (canDisplace(id, gridId[d1])) { swapCells(i, d1, x, y, x1, y + 1); return; }
        }
        const x2 = x - dir;
        if (x2 >= 0 && x2 < w) {
          const d2 = (y + 1) * w + x2;
          if (gridId[d2] === 0) { moveCell(i, d2, x, y, x2, y + 1); return; }
          if (canDisplace(id, gridId[d2])) { swapCells(i, d2, x, y, x2, y + 1); return; }
        }
      }

      const disp = elDisp[id] || 2;
      const dir = windBiasDir !== 0 && rand() < 0.78 ? windBiasDir : (rand() < 0.5 ? -1 : 1);
      for (let step = 1; step <= disp; step++) {
        const nx = x + dir * step;
        if (nx < 0 || nx >= w) break;
        const ni = y * w + nx;
        const nid = gridId[ni];
        if (nid === 0) { moveCell(i, ni, x, y, nx, y); return; }
        if (canDisplace(id, nid)) { swapCells(i, ni, x, y, nx, y); return; }
        if (nid !== id) break;
      }
      const ox = x - dir;
      if (ox >= 0 && ox < w) {
        const oi = y * w + ox;
        if (gridId[oi] === 0) { moveCell(i, oi, x, y, ox, y); return; }
        if (canDisplace(id, gridId[oi])) { swapCells(i, oi, x, y, ox, y); return; }
      }
    }

    function stepGas(x, y, i, id) {
      const wf = elWind[id];
      const wx = getWindX(x, y);
      const wy = getWindY(x, y);
      const dens = elDensity[id];
      let dx = 0;
      let dy = 0;

      if ((wx > 0.15 || wx < -0.15) && rand() < Math.min(0.92, Math.abs(wx) * wf * 0.45)) {
        dx = wx > 0 ? 1 : -1;
      } else {
        const r = rand();
        if (r < 0.32) dx = -1;
        else if (r > 0.68) dx = 1;
      }

      if ((wy > 0.25 || wy < -0.25) && rand() < Math.min(0.85, Math.abs(wy) * wf * 0.4)) {
        dy = wy > 0 ? 1 : -1;
      } else if (!zeroG && dens > 0.2) {
        // Heavy sinking gases (CO2, Chlorine)!
        dy = rand() < 0.62 ? 1 : 0;
      } else if (!zeroG && dens < -0.15) {
        dy = rand() < (dens < -0.6 ? 0.82 : 0.62) ? -1 : 0;
      } else {
        const r = rand();
        if (r < 0.08) dy = -1;
        else if (r > 0.92) dy = 1;
      }

      const nx = x + dx;
      const ny = y + dy;
      if (inBounds(nx, ny)) {
        const ni = ny * w + nx;
        if (gridId[ni] === 0) {
          moveCell(i, ni, x, y, nx, ny);
        } else if (elState[gridId[ni]] === STATE.GAS && elDensity[gridId[ni]] > dens && rand() < 0.3) {
          swapCells(i, ni, x, y, nx, ny);
        }
      }
    }

    function hasNeighbor(x, y, targetId) {
      if (x > 0 && gridId[y * w + x - 1] === targetId) return true;
      if (x < w - 1 && gridId[y * w + x + 1] === targetId) return true;
      if (y > 0 && gridId[(y - 1) * w + x] === targetId) return true;
      if (y < h - 1 && gridId[(y + 1) * w + x] === targetId) return true;
      return false;
    }

    // -----------------------------------------------------------------------
    // Sparse Environmental Weathering & Oxidation Pass (Every 8 ticks!)
    // Zero cost on empty/non-weatherable chunks — realistic patina & curing!
    // -----------------------------------------------------------------------
    function stepWeathering() {
      for (let cy = 0; cy < ch; cy++) {
        const cRow = cy * cw;
        const yMin = cy * CHUNK_SIZE;
        const yMax = Math.min(h - 1, yMin + CHUNK_SIZE - 1);
        for (let cx = 0; cx < cw; cx++) {
          if (!chunkWeather[cRow + cx]) continue;
          let stillHasWeatherable = false;
          const xMin = cx * CHUNK_SIZE;
          const xMax = Math.min(w - 1, xMin + CHUNK_SIZE - 1);

          for (let y = yMin; y <= yMax; y++) {
            const row = y * w;
            for (let x = xMin; x <= xMax; x++) {
              const i = row + x;
              const id = gridId[i];
              if (!elWeatherable[id]) continue;
              stillHasWeatherable = true;

              // --- COPPER OXIDATION (Real atmospheric patina / verdigris!) ---
              if (id === ID.copper) {
                let exposure = 0;
                for (let k = 0; k < 4; k++) {
                  const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
                  if (!inBounds(nx, ny)) continue;
                  const nid = gridId[ny * w + nx];
                  if (nid === 0) exposure += 1;
                  else if (nid === ID.water || nid === ID.mist || nid === ID.steam || nid === ID.rain_cloud) exposure += 4;
                  else if (nid === ID.salt_water || nid === ID.acid || nid === ID.chlorine) exposure += 9;
                  else if (nid === ID.oxidized_copper) exposure += 0.35;
                }
                if (exposure > 0.5) {
                  // Smooth aging: ~35-50s in dry open air, ~8s in water, ~3s in salt/chlorine!
                  const inc = exposure >= 8 ? (5 + randInt(5))
                    : (exposure >= 3.5 ? (2 + randInt(3))
                    : (rand() < 0.72 ? 1 : 0));
                  if (inc > 0) {
                    const nextL = gridLife[i] + inc;
                    if (nextL >= 255) {
                      setCell(x, y, ID.oxidized_copper);
                    } else {
                      gridLife[i] = nextL;
                    }
                  }
                }
                continue;
              }

              // --- IRON RUSTING (Moisture, Salt Water & Long-Term Open Air) ---
              if (id === ID.iron) {
                let exposure = 0;
                for (let k = 0; k < 4; k++) {
                  const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
                  if (!inBounds(nx, ny)) continue;
                  const nid = gridId[ny * w + nx];
                  if (nid === 0) exposure += 0.25;
                  else if (nid === ID.water || nid === ID.mist || nid === ID.steam) exposure += 4;
                  else if (nid === ID.salt_water || nid === ID.chlorine || nid === ID.acid) exposure += 10;
                  else if (nid === ID.rust) exposure += 0.5;
                }
                if (exposure > 0.2) {
                  const inc = exposure >= 8 ? (6 + randInt(5))
                    : (exposure >= 3 ? (2 + randInt(3))
                    : (rand() < 0.18 ? 1 : 0));
                  if (inc > 0) {
                    const nextL = gridLife[i] + inc;
                    if (nextL >= 255) {
                      setCell(x, y, ID.rust);
                    } else {
                      gridLife[i] = nextL;
                    }
                  }
                }
                continue;
              }

              // --- WET CONCRETE CURING -> SOLID CONCRETE ---
              if (id === ID.wet_concrete) {
                const nextL = gridLife[i] + (5 + randInt(4));
                if (nextL >= 255) setCell(x, y, ID.concrete);
                else gridLife[i] = nextL;
                continue;
              }

              // --- GLUE HARDENING IN AIR ---
              if (id === ID.glue) {
                if (hasNeighbor(x, y, 0)) {
                  const nextL = gridLife[i] + (4 + randInt(4));
                  if (nextL >= 255) setCell(x, y, ID.plastic);
                  else gridLife[i] = nextL;
                }
                continue;
              }

              // --- DAMP WOOD MOSSING / MOLDING ---
              if (id === ID.wood && rand() < 0.015) {
                if (hasNeighbor(x, y, ID.water) && y > 0 && gridId[(y - 1) * w + x] === 0 && rand() < 0.08) {
                  setCell(x, y - 1, ID.moss);
                }
              }
            }
          }
          if (!stillHasWeatherable) chunkWeather[cRow + cx] = 0;
        }
      }
    }

    // -----------------------------------------------------------------------
    // Special Element, Nuclear & Creature Behaviors
    // -----------------------------------------------------------------------
    function stepSpecial(x, y, i, id) {
      // --- FIRE / BLUE FIRE / COLD FIRE ---
      if (id === ID.fire || id === ID.blue_fire || id === ID.cold_fire) {
        const isCold = id === ID.cold_fire;
        const isBlue = id === ID.blue_fire;
        if (gridLife[i] <= 1) {
          if (!isCold && rand() < (isBlue ? 0.12 : 0.28)) setCell(x, y, ID.smoke);
          else if (isCold && rand() < 0.22) setCell(x, y, ID.mist);
          else clearCell(x, y);
          return true;
        }
        gridLife[i]--;
        gridTemp[i] = isCold ? Math.min(gridTemp[i], -125) : Math.max(gridTemp[i], isBlue ? 1050 : 540);
        if (!isCold && rand() < 0.006) Audio.playCrackle();

        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid === 0) continue;

          if (isCold) {
            gridTemp[ni] -= 32;
            wake(nx, ny);
            if (nid === ID.fire || nid === ID.blue_fire) { clearCell(nx, ny); clearCell(x, y); return true; }
            continue;
          }

          gridTemp[ni] += isBlue ? 48 : 22;
          wake(nx, ny);

          if (nid === ID.liquid_oxygen) {
            clearCell(nx, ny);
            explode(nx, ny, 7, { heat: 1600, color: [132, 208, 255] });
            return true;
          }
          if (nid === ID.hydrogen) {
            explode(nx, ny, 10, { heat: 1350, color: [152, 208, 255] });
            return true;
          }
          if (nid === ID.gasoline) {
            explode(nx, ny, 7, { heat: 1100, color: [255, 178, 72] });
            return true;
          }
          if (nid === ID.thermite) {
            gridTemp[ni] = 2400;
            continue;
          }

          const flam = elFlammable[nid];
          if (flam > 0 && rand() < flam * (isBlue ? 0.22 : 0.14)) {
            if (nid === ID.tnt) { explode(nx, ny, 15); return true; }
            if (nid === ID.bomb) { explode(nx, ny, 11); return true; }
            if (nid === ID.cluster_bomb) { detonateCluster(nx, ny); return true; }
            if (nid === ID.thermobaric) { detonateThermobaric(nx, ny); return true; }
            if (nid === ID.nuke) { detonateNuke(nx, ny); return true; }
            if (nid === ID.nitro) { explode(nx, ny, 16, { heat: 1200 }); return true; }
            if (nid === ID.gunpowder) { explode(nx, ny, 5, { heat: 700 }); return true; }
            if (nid === ID.methane) { explode(nx, ny, 8, { heat: 850 }); return true; }
            if (nid === ID.firework) { gridMeta[ni] = 1; gridTemp[ni] = 300; continue; }
            setCell(nx, ny, elBurnIntoId[nid] || id);
            gridTemp[ni] = isBlue ? 950 : 480;
          }
        }

        const wx = getWindX(x, y);
        const dx = (wx > 0.2 || wx < -0.2) && rand() < Math.min(0.88, Math.abs(wx) * 0.45)
          ? (wx > 0 ? 1 : -1) : (randInt(3) - 1);
        const ny = y - 1;
        const nx = x + dx;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
          moveCell(i, ny * w + nx, x, y, nx, ny);
        } else if (inBounds(nx, y) && gridId[y * w + nx] === 0) {
          moveCell(i, y * w + nx, x, y, nx, y);
        }
        return true;
      }

      // --- TORCH ---
      if (id === ID.torch) {
        gridTemp[i] = 195;
        if (y > 0 && gridId[(y - 1) * w + x] === 0 && rand() < 0.30) {
          setCell(x, y - 1, ID.fire);
          gridLife[(y - 1) * w + x] = 8 + randInt(9);
          gridTemp[(y - 1) * w + x] = 320;
        }
        return true;
      }

      // --- EMBER ---
      if (id === ID.ember) {
        gridTemp[i] = Math.max(gridTemp[i], 380);
        if (gridLife[i] <= 1) {
          setCell(x, y, rand() < 0.65 ? ID.ash : ID.charcoal);
          return true;
        }
        gridLife[i]--;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid === ID.fuse && rand() < 0.35) {
            setCell(nx, ny, ID.ember);
            gridLife[ni] = 18;
          } else if (nid === ID.tnt) { explode(nx, ny, 15); return true; }
          else if (nid === ID.bomb) { explode(nx, ny, 11); return true; }
          else if (nid === ID.nitro) { explode(nx, ny, 16); return true; }
          else if (nid === ID.gunpowder && rand() < 0.45) { explode(nx, ny, 5, { heat: 720 }); return true; }
          else if (nid === ID.methane && rand() < 0.5) { explode(nx, ny, 8, { heat: 850 }); return true; }
          else if (nid === ID.hydrogen && rand() < 0.6) { explode(nx, ny, 10, { color: [152, 208, 255] }); return true; }
        }
        if (rand() < 0.09 && y > 0 && gridId[(y - 1) * w + x] === 0) {
          setCell(x, y - 1, ID.fire);
          gridLife[(y - 1) * w + x] = 10 + randInt(12);
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- THERMITE (2600°C white-hot metal-melting reaction!) ---
      if (id === ID.thermite) {
        if (gridTemp[i] >= 420 || gridCharge[i] > 0) {
          gridTemp[i] = 2500;
          for (let k = 0; k < 4; k++) {
            const nx = x + CARD4_DOWN[k][0], ny = y + CARD4_DOWN[k][1];
            if (!inBounds(nx, ny)) continue;
            const ni = ny * w + nx;
            const nid = gridId[ni];
            if (nid !== 0 && elBlastResist[nid] < 0.99) {
              gridTemp[ni] += 420;
              wake(nx, ny);
              if ((nid === ID.iron || nid === ID.steel || nid === ID.copper || nid === ID.rock || nid === ID.concrete) && rand() < 0.22) {
                setCell(nx, ny, ID.molten_metal);
                gridTemp[ni] = 2200;
              }
            }
          }
          if (rand() < 0.35) spawnFxParticle(x, y, (rand() - 0.5) * 2.2, -1.6 - rand() * 1.4, 255, 236, 178, 12, 2.5);
          if (rand() < 0.14) { setCell(x, y, ID.molten_metal); gridTemp[i] = 2300; return true; }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- SODIUM (Violent explosive reaction with Water!) ---
      if (id === ID.sodium) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid === ID.water || nid === ID.salt_water || nid === ID.heavy_water || nid === ID.ice || nid === ID.snow) {
            clearCell(x, y);
            explode(x, y, 7, { heat: 1200, color: [255, 224, 118] });
            return true;
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- WHITE PHOSPHORUS (Auto-ignites on contact with open air; safe underwater!) ---
      if (id === ID.phosphorus) {
        if (hasNeighbor(x, y, 0) && rand() < 0.045) {
          gridTemp[i] = 650;
          if (y > 0 && gridId[(y - 1) * w + x] === 0) setCell(x, y - 1, rand() < 0.5 ? ID.fire : ID.smoke);
          if (rand() < 0.25) { setCell(x, y, ID.ember); return true; }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- DRY ICE (Sublimates into cold sinking CO2 fog!) ---
      if (id === ID.dry_ice) {
        gridTemp[i] = Math.min(gridTemp[i], -78);
        if (rand() < 0.04) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const ni = ny * w + nx;
            if (gridId[ni] === 0) { setCell(nx, ny, ID.co2); gridTemp[ni] = -20; }
            else { gridTemp[ni] -= 14; wake(nx, ny); }
          }
          if (rand() < 0.025) { setCell(x, y, ID.co2); return true; }
        }
        return true;
      }

      // --- QUICKSAND (Slowly swallows heavier powders & creatures!) ---
      if (id === ID.quicksand) {
        if (y > 0) {
          const aboveI = (y - 1) * w + x;
          const aid = gridId[aboveI];
          if (aid !== 0 && aid !== ID.quicksand && (elState[aid] === STATE.CREATURE || (elState[aid] === STATE.POWDER && elDensity[aid] > 1.2))) {
            if (aid !== ID.human_head && rand() < 0.08) {
              swapCells(i, aboveI, x, y, x, y - 1);
              return true;
            }
          }
        }
        stepLiquid(x, y, i, id);
        return true;
      }

      // --- GASOLINE (Emits flammable vapors) ---
      if (id === ID.gasoline) {
        if (y > 0 && gridId[(y - 1) * w + x] === 0 && rand() < 0.004) {
          setCell(x, y - 1, ID.methane);
        }
        stepLiquid(x, y, i, id);
        return true;
      }

      // --- SODA (Fizzy continuous bubbles!) ---
      if (id === ID.soda) {
        if (y > 0 && gridId[(y - 1) * w + x] === 0 && rand() < 0.012) {
          setCell(x, y - 1, ID.bubble);
        }
        stepLiquid(x, y, i, id);
        return true;
      }

      // --- YEAST (Ferments dough & sugar!) ---
      if (id === ID.yeast) {
        if (rand() < 0.03) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid === ID.dough && y > 0 && gridId[(y - 1) * w + x] === 0) {
              setCell(x, y - 1, ID.dough);
              if (rand() < 0.4) { setCell(x, y, ID.co2); return true; }
            } else if (nid === ID.sugar && hasNeighbor(x, y, ID.water)) {
              setCell(nx, ny, ID.alcohol);
              setCell(x, y, ID.co2);
              return true;
            }
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- HONEYCOMB (Slowly drips honey when warm!) ---
      if (id === ID.honeycomb) {
        if (gridTemp[i] > 30 && y < h - 1 && gridId[(y + 1) * w + x] === 0 && rand() < 0.015) {
          setCell(x, y + 1, ID.honey);
        }
        return true;
      }

      // --- SMOKE / MIST / POISON / CHLORINE / CO2 / HYDROGEN / HELIUM / RAINBOW / AURORA / SPORE ---
      if (
        id === ID.smoke || id === ID.mist || id === ID.poison_gas || id === ID.chlorine ||
        id === ID.co2 || id === ID.hydrogen || id === ID.helium || id === ID.rainbow ||
        id === ID.aurora || id === ID.spore || id === ID.star_dust
      ) {
        if (id === ID.star_dust) {
          gridLife[i] = (gridLife[i] + 1) % 120;
          if (rand() < 0.25) stepGas(x, y, i, id);
          return true;
        }
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;

        if ((id === ID.poison_gas || id === ID.chlorine) && rand() < 0.06) {
          const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid === ID.grass || nid === ID.leaf || nid === ID.flower || nid === ID.moss) setCell(nx, ny, ID.ash);
          }
        }
        if (id === ID.spore && y < h - 1) {
          const below = gridId[(y + 1) * w + x];
          if ((below === ID.dirt || below === ID.wood || below === ID.mud) && rand() < 0.14) {
            setCell(x, y, ID.mushroom);
            return true;
          }
        }
        if (id === ID.aurora) {
          // Drift gracefully across the upper sky
          if (rand() < 0.4) {
            const nx = x + (rand() < 0.65 ? 1 : -1);
            const ny = y + (y > h * 0.35 ? -1 : (rand() < 0.2 ? (rand() < 0.5 ? -1 : 1) : 0));
            if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
          }
          return true;
        }
        stepGas(x, y, i, id);
        return true;
      }

      // --- TORNADO (Swirling live wind vortex!) ---
      if (id === ID.tornado) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        const dir = gridMeta[i] === 2 ? -1 : 1;
        // Inject powerful swirling upward wind into the wind grid!
        if ((tickCount + x) % 2 === 0) {
          addWind(x, y, dir * 2.8, -3.4, 14, false);
          addWind(x - 6, y, 2.6, -2.2, 10, true);
          addWind(x + 6, y, -2.6, -2.2, 10, true);
        }
        // Pull nearby loose material into the spinning funnel!
        for (let s = 0; s < 5; s++) {
          const rx = randInt(17) - 8;
          const ry = randInt(17) - 8;
          const px = x + rx, py = y + ry;
          if (!inBounds(px, py)) continue;
          const pi = py * w + px;
          const pid = gridId[pi];
          if (pid !== 0 && pid !== ID.tornado && (elState[pid] === STATE.POWDER || elState[pid] === STATE.LIQUID)) {
            if (rand() < 0.22) {
              const tmp = gridTemp[pi], pal = gridPal[pi], v = gridVar[pi];
              clearCell(px, py);
              spawnFlyingCell(px, py, -rx * 0.35 + dir * 1.4, -2.2 - rand() * 1.4, pid, tmp, pal, v, 0, 0);
            }
          }
        }
        if (rand() < 0.22) {
          const nx = x + dir;
          if (inBounds(nx, y) && gridId[y * w + nx] === 0) moveCell(i, y * w + nx, x, y, nx, y);
          else gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      // --- BUBBLE ---
      if (id === ID.bubble) {
        if (gridLife[i] <= 1 || gridTemp[i] > 55) {
          clearCell(x, y);
          if (gridTemp[i] > 55) Audio.playPop(true);
          return true;
        }
        gridLife[i]--;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid === ID.fire || nid === ID.lava || nid === ID.cactus || nid === ID.crystal || nid === ID.iron) {
            clearCell(x, y);
            Audio.playPop(true);
            return true;
          }
        }
        stepGas(x, y, i, id);
        return true;
      }

      // --- BALLOON ---
      if (id === ID.balloon) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid === ID.fire || nid === ID.lava || nid === ID.cactus || nid === ID.crystal ||
              nid === ID.laser_beam || nid === ID.spark || nid === ID.iron) {
            const col = LIST[ID.balloon].palette[gridPal[i] % LIST[ID.balloon].palette.length];
            clearCell(x, y);
            Audio.playPop(true);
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
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
          moveCell(i, ny * w + nx, x, y, nx, ny);
        }
        return true;
      }

      // --- CLOUDS (Normal, Rain, Storm, Snow, Acid, Ash, Hail) ---
      if (
        id === ID.cloud || id === ID.rain_cloud || id === ID.storm_cloud ||
        id === ID.snow_cloud || id === ID.acid_cloud || id === ID.ash_cloud || id === ID.hail_cloud
      ) {
        const wx = getWindX(x, y);
        const driftForce = (wx > 0.15 || wx < -0.15) ? wx * 0.45 : 0.15;
        if (rand() < Math.min(0.88, Math.abs(driftForce))) {
          const nx = x + (driftForce >= 0 ? 1 : -1);
          if (inBounds(nx, y) && gridId[y * w + nx] === 0) {
            moveCell(i, y * w + nx, x, y, nx, y);
            return true;
          } else if (nx >= w && gridId[y * w] === 0) {
            moveCell(i, y * w, x, y, 0, y);
            return true;
          } else if (nx < 0 && gridId[y * w + (w - 1)] === 0) {
            moveCell(i, y * w + (w - 1), x, y, w - 1, y);
            return true;
          }
        }

        if (id === ID.cloud && y < h - 1 && gridId[(y + 1) * w + x] === ID.steam) {
          clearCell(x, y + 1);
          setCell(x, y, ID.rain_cloud);
          return true;
        }

        if (y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          if (id === ID.cloud && rand() < 0.0016) setCell(x, y + 1, ID.water);
          else if (id === ID.rain_cloud && rand() < 0.015) setCell(x, y + 1, ID.water);
          else if (id === ID.snow_cloud && rand() < 0.013) setCell(x, y + 1, ID.snow);
          else if (id === ID.acid_cloud && rand() < 0.012) setCell(x, y + 1, ID.acid);
          else if (id === ID.ash_cloud && rand() < 0.014) setCell(x, y + 1, rand() < 0.14 ? ID.ember : ID.ash);
          else if (id === ID.hail_cloud && rand() < 0.009) {
            spawnFlyingCell(x, y + 1, (rand() - 0.5) * 0.6 + wx * 0.3, 2.2, ID.ice, -12, 0, 0, 0, 0);
          } else if (id === ID.storm_cloud) {
            if (rand() < 0.022) setCell(x, y + 1, ID.water);
            else if (rand() < 0.00055) strikeLightning(x, y + 1);
          }
        }
        return true;
      }

      // --- STEAM ---
      if (id === ID.steam) {
        if (y <= 3) {
          if (rand() < 0.04) setCell(x, y, ID.cloud);
          else if (rand() < 0.18) clearCell(x, y);
          return true;
        }
        stepGas(x, y, i, id);
        return true;
      }

      // --- SUNLIGHT ---
      if (id === ID.sunlight) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        const ny = y + 1;
        const nx = x + (rand() < 0.25 ? 1 : 0);
        if (inBounds(nx, ny)) {
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid === 0) moveCell(i, ni, x, y, nx, ny);
          else if (nid === ID.solar_panel) { gridCharge[ni] = 4; wake(nx, ny); clearCell(x, y); }
          else if (nid === ID.water || nid === ID.mist) setCell(x, y, ID.rainbow);
          else if (nid === ID.seed) { setCell(nx, ny, rand() < 0.4 ? ID.flower : ID.grass); clearCell(x, y); }
          else if (nid === ID.glass || nid === ID.reinforced_glass || nid === ID.diamond) {
            if (inBounds(nx, ny + 1) && gridId[(ny + 1) * w + nx] === 0) moveCell(i, (ny + 1) * w + nx, x, y, nx, ny + 1);
          } else {
            gridTemp[ni] = Math.min(85, gridTemp[ni] + 1.5);
            wake(nx, ny);
            clearCell(x, y);
          }
        } else {
          clearCell(x, y);
        }
        return true;
      }

      // --- SPARK ---
      if (id === ID.spark) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid === 0) continue;
          if (elConduct[nid] > 0 && gridCharge[ni] === 0) { gridCharge[ni] = 4; wake(nx, ny); }
          else if (nid === ID.methane || nid === ID.gunpowder || nid === ID.gasoline) { explode(nx, ny, 7); return true; }
          else if (nid === ID.hydrogen) { explode(nx, ny, 10, { color: [152, 208, 255] }); return true; }
          else if (nid === ID.tnt) { explode(nx, ny, 15); return true; }
          else if (nid === ID.c4) { explode(nx, ny, 20); return true; }
          else if (nid === ID.nitro) { explode(nx, ny, 16); return true; }
          else if (nid === ID.bomb) { explode(nx, ny, 11); return true; }
          else if (nid === ID.nuke) { detonateNuke(nx, ny); return true; }
        }
        const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
        return true;
      }

      // --- PLASMA ---
      if (id === ID.plasma) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        gridTemp[i] = 2400;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid !== 0 && elBlastResist[nid] < 0.95) {
            gridTemp[ni] += 260;
            wake(nx, ny);
            if (rand() < 0.14) setCell(nx, ny, ID.fire);
          }
        }
        stepGas(x, y, i, id);
        return true;
      }

      // --- FIREBALL ---
      if (id === ID.fireball) {
        const dirX = gridMeta[i] === 2 ? -1 : 1;
        const nx = x + dirX;
        const ny = y + (gridLife[i] < 100 && rand() < 0.35 ? 1 : 0);
        gridLife[i]--;
        if (!inBounds(nx, ny) || gridLife[i] <= 0) { clearCell(x, y); return true; }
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
      }

      // --- TESLA COIL (Zaps nearby conductors with electric arcs!) ---
      if (id === ID.tesla) {
        if ((tickCount + x + y) % 14 === 0) {
          const range = gridCharge[i] > 0 ? 26 : 18;
          for (let tries = 0; tries < 10; tries++) {
            const tx = x + randInt(range * 2 + 1) - range;
            const ty = y + randInt(range * 2 + 1) - range;
            if (!inBounds(tx, ty) || (tx === x && ty === y)) continue;
            const ti = ty * w + tx;
            const tid = gridId[ti];
            if (tid !== 0 && elConduct[tid] > 0.35 && tid !== ID.tesla) {
              gridCharge[ti] = 4;
              wake(tx, ty);
              // Draw lightning arc particles between tesla and target
              const steps = 8;
              for (let s = 1; s < steps; s++) {
                const u = s / steps;
                spawnFxParticle(
                  x + (tx - x) * u + (rand() - 0.5) * 1.6,
                  y + (ty - y) * u + (rand() - 0.5) * 1.6,
                  0, 0, 178, 224, 255, 6, 2.5
                );
              }
              Audio.playZap(false);
              break;
            }
          }
        }
        return true;
      }

      // --- SOLAR PANEL (Generates clean power in daylight or under light!) ---
      if (id === ID.solar_panel) {
        if ((tickCount + x) % 12 === 0 && viewMode !== VIEW_NIGHT) {
          // Check clear sky directly above (fast sample)
          let lit = hasNeighbor(x, y, ID.sunlight) || hasNeighbor(x, y, ID.lamp) || hasNeighbor(x, y, ID.fire);
          if (!lit) {
            lit = true;
            for (let sy = y - 1; sy >= 0; sy -= 3) {
              const sid = gridId[sy * w + x];
              if (sid !== 0 && sid !== ID.glass && sid !== ID.reinforced_glass && elState[sid] !== STATE.GAS) {
                lit = false; break;
              }
            }
          }
          if (lit) {
            gridCharge[i] = 4;
            gridLife[i] = 18;
          }
        } else if (gridLife[i] > 0) {
          gridLife[i]--;
        }
        return true;
      }

      // --- MICROWAVE (Heats food & water through glass!) ---
      if (id === ID.microwave) {
        if ((gridCharge[i] > 0 || tickCount % 4 === 0) && tickCount % 2 === 0) {
          for (let step = 1; step < 36 && x + step < w; step++) {
            const bx = x + step;
            const bi = y * w + bx;
            const bid = gridId[bi];
            if (bid === 0 || bid === ID.glass || bid === ID.plastic || elState[bid] === STATE.GAS) continue;
            if (elConduct[bid] > 0.7) {
              // Metal in a microwave sparks!!
              if (rand() < 0.25 && bx > 0 && gridId[bi - 1] === 0) setCell(bx - 1, y, ID.spark);
              break;
            }
            if (bid === ID.water || elEdible[bid] || bid === ID.popcorn_kernel) {
              gridTemp[bi] += 18;
              wake(bx, y);
              if (rand() < 0.15) spawnFxParticle(bx, y, 0, -0.5, 224, 152, 255, 8, 2);
            } else {
              break;
            }
          }
        }
        return true;
      }

      // --- ACID ---
      if (id === ID.acid) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4_DOWN[k][0], ny = y + CARD4_DOWN[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid !== 0 && !elAcidResist[nid] && nid !== ID.oxidized_copper && nid !== ID.limestone && nid !== ID.bleach && rand() < 0.085) {
            setCell(nx, ny, rand() < 0.45 ? ID.poison_gas : 0);
            if (rand() < 0.65) { clearCell(x, y); Audio.playSizzle(); return true; }
            Audio.playSizzle();
            break;
          }
        }
        stepLiquid(x, y, i, id);
        return true;
      }

      // --- SOAP ---
      if (id === ID.soap) {
        if (hasWind) {
          const wx = getWindX(x, y), wy = getWindY(x, y);
          if ((wx * wx + wy * wy) > 0.42 && y > 0 && gridId[(y - 1) * w + x] === 0 && rand() < 0.06) {
            setCell(x, y - 1, ID.bubble);
          }
        }
        stepLiquid(x, y, i, id);
        return true;
      }

      // --- LIQUID NITROGEN & LIQUID OXYGEN ---
      if (id === ID.liquid_nitrogen || id === ID.liquid_oxygen) {
        const isN2 = id === ID.liquid_nitrogen;
        gridTemp[i] = Math.min(gridTemp[i], isN2 ? -170 : -160);
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          if (gridId[ni] !== 0) { gridTemp[ni] -= isN2 ? 32 : 20; wake(nx, ny); }
        }
        if (rand() < 0.01) { setCell(x, y, ID.mist); return true; }
        stepLiquid(x, y, i, id);
        return true;
      }

      // --- POPCORN KERNEL ---
      if (id === ID.popcorn_kernel) {
        if (gridTemp[i] >= 132) {
          Audio.playPop(true);
          clearCell(x, y);
          spawnFlyingCell(x, y - 1, (rand() - 0.5) * 2.2, -2.6 - rand() * 1.6, ID.popcorn, 95, randInt(3), 0, 0, 0);
          spawnFxParticle(x, y, (rand() - 0.5) * 1.5, -2.4, 250, 240, 200, 12, 2.5);
          return true;
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- SEED / POLLEN / LIFE SEED ---
      if (id === ID.seed || id === ID.pollen) {
        if (y < h - 1) {
          const below = gridId[(y + 1) * w + x];
          if (below === ID.dirt || below === ID.mud || below === ID.moss || below === ID.grass) {
            const wet = below === ID.mud || hasNeighbor(x, y, ID.water);
            if (rand() < (wet ? 0.09 : 0.01)) {
              setCell(x, y, id === ID.pollen || rand() < 0.32 ? ID.flower : ID.grass);
              return true;
            }
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.life_seed) {
        if (y < h - 1 && gridId[(y + 1) * w + x] !== 0) {
          // Bloom a lush magical oasis!
          setCell(x, y, ID.sapling);
          for (let dx = -6; dx <= 6; dx++) {
            const gx = x + dx;
            if (!inBounds(gx, y)) continue;
            if (gridId[y * w + gx] === 0 && rand() < 0.6) setCell(gx, y, rand() < 0.45 ? ID.flower : ID.grass);
            if (y > 4 && gridId[(y - 4) * w + gx] === 0 && rand() < 0.14) setCell(gx, y - 4, rand() < 0.5 ? ID.firefly : ID.butterfly);
          }
          Audio.playChime();
          return true;
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- SAPLING ---
      if (id === ID.sapling) {
        const dirMode = gridMeta[i];
        if (dirMode === 0) {
          const below = y < h - 1 ? gridId[(y + 1) * w + x] : 0;
          if (below === ID.dirt || below === ID.mud || below === ID.grass || below === ID.moss) {
            gridMeta[i] = 1;
          } else {
            stepPowder(x, y, i, id);
            return true;
          }
        }

        const budget = gridLife[i];
        if (budget <= 1) {
          setCell(x, y, ID.leaf);
          const rad = 3 + randInt(2);
          for (let dy = -rad; dy <= 1; dy++) {
            for (let dx = -rad; dx <= rad; dx++) {
              if (dx * dx + dy * dy > rad * rad + 1) continue;
              const lx = x + dx, ly = y + dy;
              if (inBounds(lx, ly) && gridId[ly * w + lx] === 0 && rand() < 0.84) setCell(lx, ly, ID.leaf);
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
          if (inBounds(nx, ny) && (gridId[ny * w + nx] === 0 || gridId[ny * w + nx] === ID.leaf)) {
            setCell(nx, ny, ID.sapling, dirMode || 1);
            gridLife[ny * w + nx] = budget - 1;
            if (budget > 5 && budget < 14 && (dirMode === 1 || dirMode === 0) && rand() < 0.28) {
              const bx = x + (rand() < 0.5 ? -1 : 1);
              if (inBounds(bx, ny) && gridId[ny * w + bx] === 0) {
                setCell(bx, ny, ID.sapling, bx < x ? 2 : 3);
                gridLife[ny * w + bx] = Math.max(4, (budget * 0.55) | 0);
              }
            }
          }
        }
        return true;
      }

      // --- BAMBOO (Fast vertical segmented stalk near dirt/water!) ---
      if (id === ID.bamboo) {
        if (gridLife[i] > 1 && rand() < 0.032 && y > 1 && gridId[(y - 1) * w + x] === 0) {
          const under = y < h - 1 ? gridId[(y + 1) * w + x] : 0;
          if (under === ID.dirt || under === ID.mud || under === ID.grass || under === ID.bamboo) {
            setCell(x, y - 1, ID.bamboo, gridLife[i] - 1);
            gridLife[i] = 1;
            if (rand() < 0.22 && x > 0 && gridId[y * w + x - 1] === 0) setCell(x - 1, y, ID.leaf);
            if (rand() < 0.22 && x < w - 1 && gridId[y * w + x + 1] === 0) setCell(x + 1, y, ID.leaf);
          }
        }
        return true;
      }

      // --- KELP & CORAL (Underwater living ecosystem!) ---
      if (id === ID.kelp) {
        if (gridLife[i] > 1 && rand() < 0.012 && y > 2) {
          const above = gridId[(y - 1) * w + x];
          if (above === ID.water || above === ID.salt_water) {
            const dx = rand() < 0.25 ? (rand() < 0.5 ? -1 : 1) : 0;
            const nx = Math.max(0, Math.min(w - 1, x + dx));
            if (gridId[(y - 1) * w + nx] === ID.water || gridId[(y - 1) * w + nx] === ID.salt_water) {
              setCell(nx, y - 1, ID.kelp, gridLife[i] - 1);
              gridLife[i] = 1;
            }
          }
        }
        return true;
      }

      if (id === ID.coral) {
        if (gridLife[i] > 1 && rand() < 0.008) {
          const d = CRYSTAL_DIRS[randInt(5)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid === ID.salt_water || nid === ID.water) {
              setCell(nx, ny, ID.coral, gridLife[i] - 1);
              gridPal[ny * w + nx] = gridPal[i];
              gridLife[i]--;
            }
          }
        }
        return true;
      }

      // --- MOLD (Spreads on damp food & organic matter) ---
      if (id === ID.mold) {
        if (rand() < 0.014) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid === ID.bread || nid === ID.cake || nid === ID.cheese || nid === ID.wood || nid === ID.paper || nid === ID.cloth) {
              setCell(nx, ny, ID.mold);
            }
          }
        }
        return true;
      }

      // --- CACTUS ---
      if (id === ID.cactus) {
        if (gridLife[i] > 1 && rand() < 0.006 && y > 1 && gridId[(y - 1) * w + x] === 0) {
          const onSand = (y < h - 1 && (gridId[(y + 1) * w + x] === ID.sand || gridId[(y + 1) * w + x] === ID.wet_sand || gridId[(y + 1) * w + x] === ID.cactus));
          if (onSand) {
            setCell(x, y - 1, ID.cactus, gridLife[i] - 1);
            gridLife[i] = 1;
          }
        } else if (gridLife[i] === 1 && y > 1 && gridId[(y - 1) * w + x] === 0 && rand() < 0.002) {
          setCell(x, y - 1, ID.flower);
          gridLife[i] = 0;
        }
        return true;
      }

      // --- GRASS / FLOWER / LEAF / MOSS / VINE / MUSHROOM / ALGAE ---
      if (id === ID.grass) {
        if (rand() < 0.0025) {
          const sx = x + (rand() < 0.5 ? -1 : 1);
          const sy = y + randInt(3) - 1;
          if (inBounds(sx, sy) && gridId[sy * w + sx] === 0 && sy < h - 1) {
            const under = gridId[(sy + 1) * w + sx];
            if (under === ID.dirt || under === ID.mud) setCell(sx, sy, rand() < 0.14 ? ID.flower : ID.grass);
          }
        }
        return true;
      }

      if (id === ID.flower) {
        if (hasWind) {
          const wx = getWindX(x, y);
          if ((wx > 0.65 || wx < -0.65) && y > 0 && gridId[(y - 1) * w + x] === 0 && rand() < 0.02) {
            setCell(x, y - 1, rand() < 0.5 ? ID.petal : ID.pollen);
          }
        }
        return true;
      }

      if (id === ID.leaf) {
        if (hasWind) {
          const wx = getWindX(x, y);
          if ((wx > 1.6 || wx < -1.6) && y < h - 1 && gridId[(y + 1) * w + x] === 0 && rand() < 0.012) {
            setCell(x, y + 1, ID.petal);
            return true;
          }
        }
        if (y < h - 1 && gridId[(y + 1) * w + x] === 0 && rand() < 0.00016) setCell(x, y + 1, ID.berry);
        return true;
      }

      if (id === ID.moss) {
        if (rand() < 0.0035) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
            for (let k = 0; k < 4; k++) {
              const ax = nx + CARD4[k][0], ay = ny + CARD4[k][1];
              if (!inBounds(ax, ay)) continue;
              const aid = gridId[ay * w + ax];
              if (aid === ID.rock || aid === ID.wood || aid === ID.brick || aid === ID.mud) {
                setCell(nx, ny, ID.moss);
                break;
              }
            }
          }
        }
        return true;
      }

      if (id === ID.vine) {
        if (rand() < 0.0055 && y < h - 2 && gridId[(y + 1) * w + x] === 0 && rand() < 0.72) setCell(x, y + 1, ID.vine);
        return true;
      }

      if (id === ID.mushroom) {
        if (rand() < 0.002 && y > 0 && gridId[(y - 1) * w + x] === 0) setCell(x, y - 1, ID.spore);
        return true;
      }

      if (id === ID.algae) {
        if (rand() < 0.004) {
          const d = CARD4[randInt(3)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny) && gridId[ny * w + nx] === ID.water) setCell(nx, ny, ID.algae);
        }
        return true;
      }

      // --- HUMAN ---
      if (id === ID.human) return stepHuman(x, y, i);
      if (id === ID.human_head) {
        if (y >= h - 1 || gridId[(y + 1) * w + x] !== ID.human) {
          if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          else if (rand() < 0.08) clearCell(x, y);
        }
        return true;
      }

      // --- CREATURES (Bird, Butterfly, Duck, Frog, Turtle, Crab, Fish, Bee, Firefly, Ant, Spider, Snail, Worm) ---
      if (id === ID.bird) {
        if (rand() < 0.35) return true;
        let dir = gridMeta[i] === 2 ? -1 : 1;
        const below = y < h - 1 ? gridId[(y + 1) * w + x] : 0;
        if ((below === ID.leaf || below === ID.wood) && rand() < 0.92) {
          if (rand() < 0.004) Audio.playChirp();
          return true;
        }
        if (rand() < 0.0012) Audio.playChirp();
        for (let k = 0; k < 4; k++) {
          const fx = x + CARD4[k][0], fy = y + CARD4[k][1];
          if (inBounds(fx, fy) && (gridId[fy * w + fx] === ID.berry || gridId[fy * w + fx] === ID.seed)) {
            clearCell(fx, fy);
            spawnFxParticle(fx, fy, 0, -0.7, 250, 224, 140, 12, 2);
            Audio.playChirp();
            break;
          }
        }
        if (rand() < 0.04) dir = -dir;
        const dy = y > h * 0.55 ? -1 : (y < 8 ? 1 : (rand() < 0.45 ? (rand() < 0.5 ? -1 : 1) : 0));
        const nx = x + dir, ny = y + dy;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
          gridMeta[i] = dir === 1 ? 1 : 2;
          moveCell(i, ny * w + nx, x, y, nx, ny);
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.butterfly) {
        if (rand() < 0.42) return true;
        let dir = gridMeta[i] === 2 ? -1 : 1;
        if (hasNeighbor(x, y, ID.flower) && rand() < 0.04 && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          setCell(x, y + 1, ID.pollen);
        }
        if (rand() < 0.08) dir = -dir;
        const wx = getWindX(x, y);
        const dx = (wx > 1.0 || wx < -1.0) ? (wx > 0 ? 1 : -1) : dir;
        const dy = rand() < 0.55 ? (rand() < 0.5 ? -1 : 1) : 0;
        const nx = x + dx, ny = y + dy;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
          gridMeta[i] = dx >= 0 ? 1 : 2;
          moveCell(i, ny * w + nx, x, y, nx, ny);
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.duck) {
        if (rand() < 0.5) return true;
        let dir = gridMeta[i] === 2 ? -1 : 1;
        if (y > 0 && (gridId[(y - 1) * w + x] === ID.water || gridId[(y - 1) * w + x] === ID.salt_water)) {
          swapCells(i, (y - 1) * w + x, x, y, x, y - 1);
          return true;
        }
        if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          return true;
        }
        if (rand() < 0.04) dir = -dir;
        const nx = x + dir;
        if (inBounds(nx, y) && gridId[y * w + nx] === 0) {
          gridMeta[i] = dir === 1 ? 1 : 2;
          moveCell(i, y * w + nx, x, y, nx, y);
        } else if (inBounds(nx, y) && gridId[y * w + nx] === ID.water && y > 0 && gridId[(y - 1) * w + nx] === 0) {
          gridMeta[i] = dir === 1 ? 1 : 2;
          moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1);
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.frog) {
        for (let k = 0; k < 4; k++) {
          const bx = x + CARD4[k][0], by = y + CARD4[k][1];
          if (inBounds(bx, by)) {
            const bid = gridId[by * w + bx];
            if (bid === ID.ant || bid === ID.bee || bid === ID.firefly || bid === ID.butterfly) {
              clearCell(bx, by);
              Audio.playPop(true);
              break;
            }
          }
        }
        if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          return true;
        }
        if (rand() < 0.035) {
          const dir = rand() < 0.5 ? -1 : 1;
          const tx = x + dir * (2 + randInt(3));
          const ty = y - (2 + randInt(3));
          if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) {
            moveCell(i, ty * w + tx, x, y, tx, ty);
            Audio.playBounce();
          }
        }
        return true;
      }

      if (id === ID.turtle) {
        if (rand() < 0.68) return true;
        let dir = gridMeta[i] === 2 ? -1 : 1;
        const inW = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.salt_water);
        if (!inW && !zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          return true;
        }
        if (rand() < 0.05) dir = -dir;
        const nx = x + dir;
        const ny = inW && rand() < 0.25 ? y + (rand() < 0.5 ? -1 : 1) : y;
        if (inBounds(nx, ny)) {
          const ni = ny * w + nx;
          if (gridId[ni] === 0 || gridId[ni] === ID.water || gridId[ni] === ID.salt_water) {
            gridMeta[i] = dir === 1 ? 1 : 2;
            swapCells(i, ni, x, y, nx, ny);
          } else {
            gridMeta[i] = dir === 1 ? 2 : 1;
          }
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.crab) {
        if (rand() < 0.45) return true;
        if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          return true;
        }
        let dir = gridMeta[i] === 2 ? -1 : 1;
        if (rand() < 0.06) dir = -dir;
        const nx = x + dir;
        if (inBounds(nx, y)) {
          const ni = y * w + nx;
          if (gridId[ni] === 0 || gridId[ni] === ID.water) {
            gridMeta[i] = dir === 1 ? 1 : 2;
            swapCells(i, ni, x, y, nx, y);
          } else if (y > 0 && gridId[(y - 1) * w + nx] === 0) {
            gridMeta[i] = dir === 1 ? 1 : 2;
            moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1);
          } else {
            gridMeta[i] = dir === 1 ? 2 : 1;
          }
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.fish) {
        let dir = gridMeta[i] === 2 ? -1 : 1;
        const inWater = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.salt_water);
        if (!inWater) {
          if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          else if (rand() < 0.14 && y > 0 && gridId[(y - 1) * w + x] === 0) moveCell(i, (y - 1) * w + x, x, y, x, y - 1);
          return true;
        }
        if (rand() < 0.04) dir = -dir;
        const dy = rand() < 0.18 ? (rand() < 0.5 ? -1 : 1) : 0;
        const nx = x + dir, ny = y + dy;
        if (inBounds(nx, ny)) {
          const nid = gridId[ny * w + nx];
          if (nid === ID.algae) {
            setCell(nx, ny, ID.water);
            spawnFxParticle(nx, ny, 0, -0.5, 160, 235, 175, 12, 2);
          } else if (nid === ID.water || nid === ID.salt_water) {
            gridMeta[i] = dir === 1 ? 1 : 2;
            swapCells(i, ny * w + nx, x, y, nx, ny);
            return true;
          }
        }
        gridMeta[i] = dir === 1 ? 2 : 1;
        return true;
      }

      if (id === ID.bee) {
        if (rand() < 0.45) return true;
        let dx = randInt(3) - 1, dy = randInt(3) - 1;
        let found = false;
        for (let sy = -5; sy <= 5 && !found; sy += 2) {
          for (let sx = -5; sx <= 5; sx += 2) {
            const fx = x + sx, fy = y + sy;
            if (inBounds(fx, fy) && gridId[fy * w + fx] === ID.flower) {
              dx = sx === 0 ? 0 : (sx > 0 ? 1 : -1);
              dy = sy === 0 ? 0 : (sy > 0 ? 1 : -1);
              found = true;
              break;
            }
          }
        }
        if (hasNeighbor(x, y, ID.flower)) {
          if (rand() < 0.05 && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
            setCell(x, y + 1, ID.honey);
            spawnFxParticle(x, y, 0, -0.6, 245, 198, 72, 14, 2);
          } else if (rand() < 0.03 && y > 0 && gridId[(y - 1) * w + x] === 0) {
            setCell(x, y - 1, ID.petal);
          }
        }
        if (hasWind) {
          const wx = getWindX(x, y);
          if (wx > 1.2 || wx < -1.2) dx = wx > 0 ? 1 : -1;
        }
        const nx = x + dx, ny = y + dy;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
        return true;
      }

      if (id === ID.firefly) {
        gridLife[i] = (gridLife[i] + 1) % 120;
        if (rand() < 0.55) return true;
        const wx = getWindX(x, y);
        const dx = (wx > 0.8 || wx < -0.8) ? (wx > 0 ? 1 : -1) : (randInt(3) - 1);
        const dy = rand() < 0.5 ? (Math.sin(gridLife[i] * 0.15) >= 0 ? -1 : 1) : 0;
        const nx = x + dx, ny = y + dy;
        if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) moveCell(i, ny * w + nx, x, y, nx, ny);
        return true;
      }

      if (id === ID.spider) {
        if (rand() < 0.45) return true;
        // Eat touching bugs
        for (let k = 0; k < 4; k++) {
          const bx = x + CARD4[k][0], by = y + CARD4[k][1];
          if (inBounds(bx, by)) {
            const bid = gridId[by * w + bx];
            if (bid === ID.ant || bid === ID.bee || bid === ID.butterfly || bid === ID.firefly) {
              clearCell(bx, by); Audio.playPop(true); break;
            }
          }
        }
        // Climb near walls/webs & spin silk
        const d = CARD4[randInt(4)];
        const nx = x + d[0], ny = y + d[1];
        if (inBounds(nx, ny) && (gridId[ny * w + nx] === 0 || gridId[ny * w + nx] === ID.web)) {
          const hadSolidNear = hasNeighbor(nx, ny, ID.wood) || hasNeighbor(nx, ny, ID.brick) ||
            hasNeighbor(nx, ny, ID.rock) || hasNeighbor(nx, ny, ID.web) || hasNeighbor(nx, ny, ID.wall) ||
            hasNeighbor(nx, ny, ID.leaf);
          if (hadSolidNear || ny > y) {
            const spinWeb = gridId[ny * w + nx] === 0 && rand() < 0.16;
            moveCell(i, ny * w + nx, x, y, nx, ny);
            if (spinWeb) setCell(x, y, ID.web);
          }
        }
        return true;
      }

      if (id === ID.snail) {
        if (rand() < 0.8) return true;
        if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          return true;
        }
        let dir = gridMeta[i] === 2 ? -1 : 1;
        if (rand() < 0.06) dir = -dir;
        const nx = x + dir;
        if (inBounds(nx, y)) {
          const ni = y * w + nx;
          if (gridId[ni] === 0) {
            gridMeta[i] = dir === 1 ? 1 : 2;
            moveCell(i, ni, x, y, nx, y);
            if (rand() < 0.15) setCell(x, y, ID.slime);
          } else if (gridId[ni] === ID.moss || gridId[ni] === ID.leaf) {
            clearCell(nx, y);
          } else if (y > 0 && gridId[(y - 1) * w + nx] === 0) {
            moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1);
          } else {
            gridMeta[i] = dir === 1 ? 2 : 1;
          }
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.ant) {
        if (rand() < 0.3) return true;
        let dir = gridMeta[i] === 2 ? -1 : 1;
        for (let k = 0; k < 4; k++) {
          const fx = x + CARD4[k][0], fy = y + CARD4[k][1];
          if (inBounds(fx, fy) && elEdible[gridId[fy * w + fx]] && rand() < 0.12) {
            clearCell(fx, fy);
            spawnFxParticle(fx, fy, 0, -0.5, 245, 224, 168, 10, 2);
            break;
          }
        }
        const supported = (y >= h - 1 || gridId[(y + 1) * w + x] !== 0) ||
          (x > 0 && gridId[y * w + x - 1] !== 0) ||
          (x < w - 1 && gridId[y * w + x + 1] !== 0);
        if (!zeroG && !supported && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          moveCell(i, (y + 1) * w + x, x, y, x, y + 1);
          return true;
        }
        if (rand() < 0.05) dir = -dir;
        const nx = x + dir;
        if (inBounds(nx, y)) {
          const ni = y * w + nx;
          if (gridId[ni] === 0) { gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, ni, x, y, nx, y); }
          else if ((gridId[ni] === ID.dirt || gridId[ni] === ID.sand) && rand() < 0.18) {
            gridMeta[i] = dir === 1 ? 1 : 2; clearCell(nx, y); moveCell(i, ni, x, y, nx, y);
          } else if (y > 0 && gridId[(y - 1) * w + nx] === 0) {
            gridMeta[i] = dir === 1 ? 1 : 2; moveCell(i, (y - 1) * w + nx, x, y, nx, y - 1);
          } else {
            gridMeta[i] = dir === 1 ? 2 : 1;
          }
        } else {
          gridMeta[i] = dir === 1 ? 2 : 1;
        }
        return true;
      }

      if (id === ID.worm) {
        if (rand() < 0.6) return true;
        const d = CARD4[randInt(4)];
        const nx = x + d[0], ny = y + d[1];
        if (inBounds(nx, ny)) {
          const nid = gridId[ny * w + nx];
          if (nid === ID.dirt || nid === ID.mud) { swapCells(i, ny * w + nx, x, y, nx, ny); return true; }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.virus) {
        if (rand() < 0.07) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid !== 0 && nid !== ID.virus && elOrganic[nid]) setCell(nx, ny, ID.virus);
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      // --- FIREWORK / METEOR / EXPLOSIVES ---
      if (id === ID.firework) {
        if (gridLife[i] <= 1 || y <= 3) {
          const pal = gridPal[i]; clearCell(x, y); burstFirework(x, y, pal); return true;
        }
        gridLife[i]--;
        const dx = rand() < 0.28 ? (rand() < 0.5 ? -1 : 1) : 0;
        const ny = y - 1;
        const nx = Math.max(0, Math.min(w - 1, x + dx));
        if (ny >= 0 && (gridId[ny * w + nx] === 0 || elState[gridId[ny * w + nx]] === STATE.GAS)) {
          moveCell(i, ny * w + nx, x, y, nx, ny);
          if (rand() < 0.65) { setCell(x, y, ID.ember); gridLife[y * w + x] = 8 + randInt(8); }
        } else {
          const pal = gridPal[i]; clearCell(x, y); burstFirework(x, y, pal);
        }
        return true;
      }

      if (id === ID.firework_spark) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        if (rand() < 0.55) stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.meteor) {
        const dirX = gridMeta[i] === 2 ? -1 : 1;
        const nx = x + dirX, ny = y + 1;
        if (!inBounds(nx, ny)) { clearCell(x, y); return true; }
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
      }

      if (id === ID.bomb || id === ID.cluster_bomb || id === ID.cluster_sub) {
        if (gridCharge[i] > 0 || gridTemp[i] >= 170) {
          clearCell(x, y);
          if (id === ID.cluster_bomb) detonateCluster(x, y);
          else explode(x, y, id === ID.cluster_sub ? 8 : 12);
          return true;
        }
        if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          gridMeta[i] = Math.min(20, gridMeta[i] + 1);
          stepPowder(x, y, i, id);
        } else {
          if (gridMeta[i] >= 4) {
            clearCell(x, y);
            if (id === ID.cluster_bomb) detonateCluster(x, y);
            else explode(x, y, id === ID.cluster_sub ? 8 : 12);
            return true;
          }
          gridMeta[i] = 0;
          if (zeroG) stepZeroGDrift(x, y, i, id);
        }
        return true;
      }

      if (id === ID.tnt) {
        if (gridCharge[i] > 0 || gridTemp[i] >= 185) { clearCell(x, y); explode(x, y, 16); }
        return true;
      }

      if (id === ID.c4) {
        // Stable against normal fire — ONLY detonates via electricity/spark/shockwave!
        if (gridCharge[i] > 0 || gridTemp[i] >= 620) {
          clearCell(x, y);
          explode(x, y, 21, { heat: 1300, color: [255, 222, 142] });
        }
        return true;
      }

      if (id === ID.nitro) {
        if (gridCharge[i] > 0 || gridTemp[i] >= 115) {
          clearCell(x, y);
          explode(x, y, 16, { heat: 1200, color: [255, 232, 128] });
          return true;
        }
        if (!zeroG && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          gridMeta[i] = Math.min(20, gridMeta[i] + 1);
          stepLiquid(x, y, i, id);
        } else {
          if (gridMeta[i] >= 5) {
            clearCell(x, y);
            explode(x, y, 16, { heat: 1200, color: [255, 232, 128] });
            return true;
          }
          gridMeta[i] = 0;
          stepLiquid(x, y, i, id);
        }
        return true;
      }

      if (id === ID.landmine) {
        if (gridCharge[i] > 0 || gridTemp[i] >= 200) { clearCell(x, y); explode(x, y, 13); return true; }
        if (y > 0) {
          const above = gridId[(y - 1) * w + x];
          if (above !== 0 && above !== ID.landmine && elState[above] !== STATE.GAS && elState[above] !== STATE.SOLID) {
            clearCell(x, y);
            explode(x, y, 13, { heat: 1000 });
            return true;
          }
        }
        return true;
      }

      if (id === ID.thermobaric) {
        if (gridCharge[i] > 0 || gridTemp[i] >= 165) {
          clearCell(x, y);
          detonateThermobaric(x, y);
        }
        return true;
      }

      if (id === ID.nuke) {
        if (gridCharge[i] > 0 || gridTemp[i] >= 190) {
          clearCell(x, y);
          detonateNuke(x, y);
        }
        return true;
      }

      // =====================================================================
      // FULL NUCLEAR REACTOR PHYSICS (Fuel Rod, Uranium, Plutonium, Corium,
      // Neutron, Radiation, Control Rod, Steam Turbine, Condenser)
      // =====================================================================
      if (id === ID.fuel_rod) {
        // Spontaneous background neutron emission (self-starts reactors smoothly!)
        if (rand() < 0.0055) {
          const dir = randInt(8);
          const nx = x + DIRS8[dir][0], ny = y + DIRS8[dir][1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid === 0) setCell(nx, ny, ID.neutron, dir);
            else if (nid === ID.water || nid === ID.heavy_water || nid === ID.coolant) {
              // Emit thermal neutron into coolant & flash Cherenkov blue!
              gridTemp[ny * w + nx] += 26;
              gridCharge[ny * w + nx] = 3;
              wake(nx, ny);
              const nx2 = nx + DIRS8[dir][0], ny2 = ny + DIRS8[dir][1];
              if (inBounds(nx2, ny2) && gridId[ny2 * w + nx2] === 0) setCell(nx2, ny2, ID.neutron, dir | 8);
            }
          }
        }
        // Steady controlled fission heat when submerged (heats coolant smoothly to boiling!)
        const cooled = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.heavy_water) || hasNeighbor(x, y, ID.coolant);
        if (cooled) {
          if (gridTemp[i] < 240) gridTemp[i] += 8.5;
          if (rand() < 0.08) gridLife[i] = 20; // Cherenkov blue shimmer!
          else if (gridLife[i] > 0) gridLife[i]--;
          // Boil a real surface water cell into rising white steam (conserves mass!)
          if (gridTemp[i] > 105 && rand() < 0.008) {
            let lastFluidY = -1;
            for (let up = 1; up <= 28 && y - up > 1; up++) {
              const uy = y - up;
              const uid = gridId[uy * w + x];
              if (uid === ID.water || uid === ID.heavy_water) {
                lastFluidY = uy;
              } else if (uid === 0 && lastFluidY !== -1) {
                setCell(x, lastFluidY, ID.steam);
                gridTemp[lastFluidY * w + x] = 152;
                break;
              } else if (uid !== ID.fuel_rod) {
                break;
              }
            }
          }
        } else {
          // Dry fuel rod without coolant heats steadily toward meltdown unless controlled!
          if (!hasNeighbor(x, y, ID.control_rod)) gridTemp[i] += 3.2;
          if (gridLife[i] > 0) gridLife[i]--;
        }

        // Meltdown if deprived of cooling & overheated past 1450°C!
        if (gridTemp[i] >= 1450) {
          setCell(x, y, ID.corium);
          gridTemp[i] = 2250;
          if (rand() < 0.12) explode(x, y, 12, { heat: 1600, nuclear: true, color: [152, 248, 138] });
          return true;
        }
        return true;
      }

      if (id === ID.uranium || id === ID.plutonium) {
        const isPu = id === ID.plutonium;
        gridTemp[i] = Math.max(gridTemp[i], isPu ? 68 : 45);
        if (rand() < (isPu ? 0.009 : 0.004)) {
          const dir = randInt(8);
          const nx = x + DIRS8[dir][0], ny = y + DIRS8[dir][1];
          if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) setCell(nx, ny, ID.neutron, dir);
        }
        if (isPu && rand() < 0.005) {
          const dir = randInt(8);
          const nx = x + DIRS8[dir][0], ny = y + DIRS8[dir][1];
          if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) setCell(nx, ny, ID.radiation, dir);
        }
        if (gridTemp[i] > (isPu ? 920 : 1080)) {
          if (isPu || gridTemp[i] > 1280) {
            clearCell(x, y);
            explode(x, y, isPu ? 23 : 18, { heat: 2100, nuclear: true, color: [148, 250, 138] });
          } else {
            setCell(x, y, ID.corium);
          }
          return true;
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.corium) {
        gridTemp[i] = Math.max(gridTemp[i], 2100);
        // China Syndrome: slowly melts through concrete, rock, iron, brick!
        if (y < h - 1 && rand() < 0.035) {
          const bi = (y + 1) * w + x;
          const bid = gridId[bi];
          if (bid !== 0 && bid !== ID.corium && bid !== ID.wall && bid !== ID.titanium && bid !== ID.void && bid !== ID.black_hole) {
            gridTemp[bi] += 480;
            wake(x, y + 1);
            if (elBlastResist[bid] < 0.94 && rand() < 0.18) setCell(x, y + 1, ID.lava);
          }
        }
        if (rand() < 0.015) {
          const dir = randInt(8);
          const nx = x + DIRS8[dir][0], ny = y + DIRS8[dir][1];
          if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) setCell(nx, ny, rand() < 0.5 ? ID.neutron : ID.radiation, dir);
        }
        stepLiquid(x, y, i, id);
        return true;
      }

      if (id === ID.neutron) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        const isThermal = (gridMeta[i] & 8) !== 0;
        const dxy = DIRS8[gridMeta[i] & 7];
        const nx = x + dxy[0], ny = y + dxy[1];
        if (!inBounds(nx, ny)) { clearCell(x, y); return true; }
        const ni = ny * w + nx;
        const nid = gridId[ni];

        if (nid === 0) {
          moveCell(i, ni, x, y, nx, ny);
        } else if (nid === ID.control_rod || nid === ID.lead || nid === ID.wall) {
          // Cleanly absorbed by Control Rods or Lead shielding!
          clearCell(x, y);
        } else if (nid === ID.fuel_rod) {
          const fissionChance = isThermal ? 0.86 : 0.34;
          if (rand() < fissionChance) {
            // Negative temperature feedback keeps cooled reactors smoothly self-regulating!
            const tRod = gridTemp[ni];
            gridTemp[ni] = Math.min(2000, tRod + (isThermal ? 78 : 52));
            gridLife[ni] = 24;
            wake(nx, ny);
            spawnFxParticle(nx, ny, 0, 0, 102, 214, 255, 10, 2.8);
            if (rand() < 0.08 && Audio.playGeiger) Audio.playGeiger();
            clearCell(x, y);
            const emitN = tRod > 620 ? 1 : (rand() < 0.62 ? 2 : 1);
            for (let k = 0; k < emitN; k++) {
              const nd = randInt(8);
              const ox = nx + DIRS8[nd][0], oy = ny + DIRS8[nd][1];
              if (inBounds(ox, oy) && gridId[oy * w + ox] === 0) setCell(ox, oy, ID.neutron, nd);
            }
          } else {
            gridMeta[i] = (gridMeta[i] + 3) & 7;
          }
        } else if (nid === ID.uranium || nid === ID.plutonium) {
          const isPu = nid === ID.plutonium;
          gridTemp[ni] += isPu ? 240 : 165;
          wake(nx, ny);
          spawnFxParticle(nx, ny, 0, 0, 148, 248, 136, 10, 3);
          clearCell(x, y);
          const emitN = isPu ? 3 : 2;
          for (let k = 0; k < emitN; k++) {
            const nd = randInt(8);
            const ox = nx + DIRS8[nd][0], oy = ny + DIRS8[nd][1];
            if (inBounds(ox, oy) && gridId[oy * w + ox] === 0) setCell(ox, oy, ID.neutron, nd);
          }
        } else if (nid === ID.water || nid === ID.heavy_water || nid === ID.coolant) {
          // Moderate neutron into thermal neutron + Cherenkov blue glow + heat coolant!
          gridTemp[ni] += nid === ID.heavy_water ? 24 : (nid === ID.coolant ? 18 : 28);
          gridCharge[ni] = 3; // Triggers Cherenkov glow!
          wake(nx, ny);
          const tx = nx + dxy[0], ty = ny + dxy[1];
          if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) {
            gridMeta[i] |= 8; // thermalized!
            moveCell(i, ty * w + tx, x, y, tx, ty);
          } else if (rand() < 0.45) {
            clearCell(x, y);
          } else {
            gridMeta[i] = ((gridMeta[i] + 2) & 7) | 8;
          }
        } else if (nid === ID.graphite) {
          // Graphite moderator slows fast neutrons into high-efficiency thermal neutrons!
          gridTemp[ni] += 10;
          wake(nx, ny);
          const tx = nx + dxy[0], ty = ny + dxy[1];
          if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) {
            gridMeta[i] |= 8;
            moveCell(i, ty * w + tx, x, y, tx, ty);
          } else {
            gridMeta[i] = ((gridMeta[i] + 3) & 7) | 8;
          }
        } else if (elRadBlock[nid] > 0 && rand() < elRadBlock[nid]) {
          clearCell(x, y);
        } else {
          gridMeta[i] = (gridMeta[i] + 3) & 7;
        }
        return true;
      }

      if (id === ID.radiation) {
        if (gridLife[i] <= 1) { clearCell(x, y); return true; }
        gridLife[i]--;
        const dxy = DIRS8[gridMeta[i] & 7];
        const nx = x + dxy[0], ny = y + dxy[1];
        if (!inBounds(nx, ny)) { clearCell(x, y); return true; }
        const ni = ny * w + nx;
        const nid = gridId[ni];
        if (nid === 0) {
          moveCell(i, ni, x, y, nx, ny);
        } else if (elRadBlock[nid] >= 0.8 || rand() < elRadBlock[nid]) {
          clearCell(x, y);
        } else {
          gridTemp[ni] += 8;
          wake(nx, ny);
          if (elOrganic[nid] && rand() < 0.14) setCell(nx, ny, ID.ash);
          // Pass through light materials
          const tx = nx + dxy[0], ty = ny + dxy[1];
          if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(i, ty * w + tx, x, y, tx, ty);
          else clearCell(x, y);
        }
        return true;
      }

      // --- CONTROL ROD (Boron-Carbide Neutron Absorber!) ---
      if (id === ID.control_rod) {
        // Absorbs adjacent neutrons (wider radius & cooling when electrified!)
        const rad = gridCharge[i] > 0 ? 2 : 1;
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const nx = x + dx, ny = y + dy;
            if (!inBounds(nx, ny)) continue;
            const ni = ny * w + nx;
            if (gridId[ni] === ID.neutron || gridId[ni] === ID.radiation) clearCell(nx, ny);
            else if (gridCharge[i] > 0 && gridTemp[ni] > 60) gridTemp[ni] -= 2.5;
          }
        }
        return true;
      }

      // --- STEAM TURBINE (Converts Steam -> Continuous Electricity!) ---
      if (id === ID.steam_turbine) {
        let hitSteam = false;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          if (gridId[ni] === ID.steam) {
            hitSteam = true;
            // Let steam pass through to opposite side or condense slightly
            const ox = x - CARD4[k][0], oy = y - CARD4[k][1];
            if (inBounds(ox, oy) && gridId[oy * w + ox] === 0 && rand() < 0.65) {
              moveCell(ni, oy * w + ox, nx, ny, ox, oy);
            } else if (rand() < 0.3) {
              setCell(nx, ny, ID.mist);
            }
          }
        }
        if (hitSteam) {
          gridLife[i] = 42;
          gridCharge[i] = 4;
        } else if (gridLife[i] > 0) {
          gridLife[i]--;
          if ((tickCount + x + y) % 5 === 0) gridCharge[i] = 4;
        }
        return true;
      }

      // --- CONDENSER (Cools Steam back into Liquid Water cleanly!) ---
      if (id === ID.condenser) {
        gridTemp[i] += (16 - gridTemp[i]) * 0.22;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx, ny = y + dy;
            if (!inBounds(nx, ny)) continue;
            const ni = ny * w + nx;
            const nid = gridId[ni];
            if (nid === ID.steam || nid === ID.mist) {
              clearCell(nx, ny);
              // Drip condensed cool water out below condenser if free, else right there
              if (y < h - 1 && gridId[(y + 1) * w + x] === 0) setCell(x, y + 1, ID.water);
              else setCell(nx, ny, ID.water);
              gridTemp[ni] = 24;
            } else if (nid === ID.water || nid === ID.heavy_water || nid === ID.coolant) {
              gridTemp[ni] += (22 - gridTemp[ni]) * 0.12;
            }
          }
        }
        return true;
      }

      // --- FLUID PUMP (Draws liquids & lifts them upward!) ---
      if (id === ID.pump) {
        const rate = gridCharge[i] > 0 ? 0.55 : 0.24;
        if (rand() < rate) {
          let foundLiquid = 0, fx = -1, fy = -1;
          // Look below, left, right for liquid
          const dirs = [[0, 1], [-1, 0], [1, 0]];
          for (let k = 0; k < 3; k++) {
            const nx = x + dirs[k][0], ny = y + dirs[k][1];
            if (inBounds(nx, ny) && elState[gridId[ny * w + nx]] === STATE.LIQUID) {
              foundLiquid = gridId[ny * w + nx]; fx = nx; fy = ny; break;
            }
          }
          if (foundLiquid) {
            // Find first empty cell above a vertical stack of pump cells
            let ty = y - 1;
            while (ty > 0 && gridId[ty * w + x] === ID.pump) ty--;
            if (ty >= 0 && gridId[ty * w + x] === 0) {
              moveCell(fy * w + fx, ty * w + x, fx, fy, x, ty);
            }
          }
        }
        return true;
      }

      // --- DRAIN / GRATE (Lets Liquids & Gases pass down, holds Powders/Solids!) ---
      if (id === ID.drain) {
        if (y > 0 && y < h - 1) {
          const aboveI = (y - 1) * w + x;
          const belowI = (y + 1) * w + x;
          const aid = gridId[aboveI];
          if (aid !== 0 && (elState[aid] === STATE.LIQUID || elState[aid] === STATE.GAS) && gridId[belowI] === 0) {
            moveCell(aboveI, belowI, x, y - 1, x, y + 1);
          }
        }
        return true;
      }

      // --- SENSOR (Triggers electricity on Heat > 160°C, Radiation, Fire, or Creatures!) ---
      if (id === ID.sensor) {
        let trig = gridTemp[i] > 160;
        if (!trig) {
          for (let dy = -2; dy <= 2 && !trig; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx, ny = y + dy;
              if (!inBounds(nx, ny)) continue;
              const ni = ny * w + nx;
              const nid = gridId[ni];
              if (nid === ID.radiation || nid === ID.neutron || nid === ID.fire || nid === ID.corium ||
                  elState[nid] === STATE.CREATURE || gridTemp[ni] > 260) {
                trig = true; break;
              }
            }
          }
        }
        if (trig) { gridCharge[i] = 4; gridLife[i] = 16; }
        else if (gridLife[i] > 0) gridLife[i]--;
        return true;
      }

      // --- CONVEYOR BELTS ---
      if (id === ID.conveyor_r || id === ID.conveyor_l) {
        if (y > 0) {
          const dir = id === ID.conveyor_r ? 1 : -1;
          const aboveI = (y - 1) * w + x;
          const aid = gridId[aboveI];
          if (aid !== 0 && aid !== ID.human_head && elState[aid] !== STATE.SOLID && rand() < 0.72) {
            const tx = x + dir;
            if (inBounds(tx, y - 1) && gridId[(y - 1) * w + tx] === 0) {
              if (aid === ID.human && y > 1 && gridId[(y - 2) * w + x] === ID.human_head && gridId[(y - 2) * w + tx] === 0) {
                moveCell((y - 2) * w + x, (y - 2) * w + tx, x, y - 2, tx, y - 2);
              }
              moveCell(aboveI, (y - 1) * w + tx, x, y - 1, tx, y - 1);
            }
          }
        }
        return true;
      }

      // --- LAUNCHER (Catapults objects as ballistic projectiles!) ---
      if (id === ID.launcher) {
        if (y > 1 && (gridCharge[i] > 0 || (tickCount + x) % 18 === 0)) {
          const aboveI = (y - 1) * w + x;
          const aid = gridId[aboveI];
          if (aid !== 0 && aid !== ID.human_head && elState[aid] !== STATE.SOLID) {
            const tmp = gridTemp[aboveI], pal = gridPal[aboveI], v = gridVar[aboveI], meta = gridMeta[aboveI];
            clearCell(x, y - 1);
            spawnFlyingCell(x, y - 2, (rand() - 0.5) * 1.6, -4.4 - rand() * 1.6, aid, tmp, pal, v, 0, meta);
            Audio.playBounce();
            spawnFxParticle(x, y - 1, 0, -2.5, 255, 196, 112, 10, 3);
          }
        }
        return true;
      }

      // --- BATTERY / LAMP / LED / HEATER / COOLER / FAN / SPOUT / MAGNET ---
      if (id === ID.battery) {
        if ((tickCount + x + y) % 10 === 0) {
          for (let k = 0; k < 4; k++) {
            const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
            if (!inBounds(nx, ny)) continue;
            const ni = ny * w + nx;
            if (gridId[ni] !== 0 && elConduct[gridId[ni]] > 0 && gridCharge[ni] === 0) {
              gridCharge[ni] = 4; wake(nx, ny);
            }
          }
        }
        return true;
      }

      if (id === ID.lamp || id === ID.led) {
        if (gridCharge[i] > 0) gridLife[i] = 24;
        else if (gridLife[i] > 0) gridLife[i]--;
        return true;
      }

      if (id === ID.heater) {
        const targetT = gridCharge[i] > 0 ? 680 : 250;
        gridTemp[i] = targetT;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (inBounds(nx, ny)) {
            const ni = ny * w + nx;
            gridTemp[ni] += (targetT - gridTemp[ni]) * 0.14;
            wake(nx, ny);
          }
        }
        return true;
      }

      if (id === ID.cooler) {
        const targetT = gridCharge[i] > 0 ? -130 : -60;
        gridTemp[i] = targetT;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (inBounds(nx, ny)) {
            const ni = ny * w + nx;
            gridTemp[ni] += (targetT - gridTemp[ni]) * 0.14;
            wake(nx, ny);
          }
        }
        return true;
      }

      if (id === ID.fan) {
        const power = gridCharge[i] > 0 ? 3.2 : 1.8;
        if ((tickCount + x + y) % 3 === 0) addWind(x + 4, y, power, -0.06, 12, false);
        return true;
      }

      if (id === ID.spout) {
        if (rand() < 0.22 && y < h - 1 && gridId[(y + 1) * w + x] === 0) {
          setCell(x, y + 1, ID.water);
        }
        return true;
      }

      if (id === ID.magnet) {
        for (let s = 0; s < 8; s++) {
          const rx = randInt(23) - 11;
          const ry = randInt(23) - 11;
          if (rx === 0 && ry === 0) continue;
          const px = x + rx, py = y + ry;
          if (!inBounds(px, py)) continue;
          const pi = py * w + px;
          const pid = gridId[pi];
          if (pid === ID.gold || pid === ID.silver || pid === ID.rust || pid === ID.bomb || pid === ID.molten_metal || pid === ID.spark) {
            const tx = px + (rx > 0 ? -1 : (rx < 0 ? 1 : 0));
            const ty = py + (ry > 0 ? -1 : (ry < 0 ? 1 : 0));
            if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
          }
        }
        return true;
      }

      // --- LASER ---
      if (id === ID.laser) {
        const powered = gridCharge[i] > 0;
        if (powered || tickCount % 3 === 0) {
          let bx = x + 1;
          for (let step = 0; step < 96 && bx < w; step++, bx++) {
            const bi = y * w + bx;
            const bid = gridId[bi];
            if (bid === 0) { setCell(bx, y, ID.laser_beam); gridLife[bi] = 2; }
            else if (bid === ID.laser_beam) gridLife[bi] = 2;
            else if (bid === ID.glass || bid === ID.reinforced_glass || bid === ID.water) continue;
            else if (bid === ID.solar_panel) { gridCharge[bi] = 4; wake(bx, y); break; }
            else if (bid === ID.diamond) {
              // Diamond refracts laser up & down!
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
      }

      if (id === ID.laser_beam) {
        if (gridLife[i] <= 1) clearCell(x, y);
        else gridLife[i]--;
        return true;
      }

      // --- CLONER ---
      if (id === ID.cloner) {
        if (gridMeta[i] === 0) {
          for (let k = 0; k < 4; k++) {
            const nx = x + CARD4_DOWN[k][0], ny = y + CARD4_DOWN[k][1];
            if (!inBounds(nx, ny)) continue;
            const nid = gridId[ny * w + nx];
            if (nid !== 0 && nid !== ID.cloner && nid !== ID.wall && nid !== ID.void &&
                nid !== ID.black_hole && nid !== ID.white_hole && nid !== ID.portal_blue &&
                nid !== ID.portal_orange && nid !== ID.human_head) {
              gridMeta[i] = nid;
              break;
            }
          }
        } else {
          const cloneId = gridMeta[i];
          const isRare = elState[cloneId] === STATE.CREATURE || cloneId === ID.firework || cloneId === ID.meteor || cloneId === ID.bomb || cloneId === ID.balloon || cloneId === ID.nuke;
          if (rand() < (isRare ? 0.014 : 0.12)) {
            const d = CARD4[randInt(4)];
            const nx = x + d[0], ny = y + d[1];
            if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) setCell(nx, ny, cloneId);
          }
        }
        return true;
      }

      // --- PIPE ---
      if (id === ID.pipe) {
        if (gridMeta[i] === 0) {
          for (let k = 0; k < 3; k++) {
            const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
            if (!inBounds(nx, ny)) continue;
            const nid = gridId[ny * w + nx];
            if (nid !== 0 && (elState[nid] === STATE.POWDER || elState[nid] === STATE.LIQUID)) {
              gridMeta[i] = nid; clearCell(nx, ny); break;
            }
          }
        } else {
          const carried = gridMeta[i];
          let moved = false;
          for (let k = 0; k < 4; k++) {
            const nx = x + PUSH_PIPE[k][0], ny = y + PUSH_PIPE[k][1];
            if (!inBounds(nx, ny)) continue;
            const ni = ny * w + nx;
            if (gridId[ni] === ID.pipe && gridMeta[ni] === 0 && gridUpdated[ni] !== stepStamp) {
              gridMeta[ni] = carried; gridMeta[i] = 0; gridUpdated[ni] = stepStamp; wake(nx, ny);
              moved = true; break;
            }
          }
          if (!moved) {
            for (let k = 0; k < 3; k++) {
              const nx = x + PUSH_PIPE[k][0], ny = y + PUSH_PIPE[k][1];
              if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
                setCell(nx, ny, carried); gridMeta[i] = 0; break;
              }
            }
          }
        }
        return true;
      }

      // --- SPRING / BOUNCER ---
      if (id === ID.spring) {
        if (y > 1) {
          const aboveI = (y - 1) * w + x;
          const aid = gridId[aboveI];
          if (aid !== 0 && elState[aid] !== STATE.SOLID && aid !== ID.human_head) {
            const tmp = gridTemp[aboveI], pal = gridPal[aboveI], v = gridVar[aboveI], meta = gridMeta[aboveI];
            if (aid === ID.human && y > 2 && gridId[(y - 2) * w + x] === ID.human_head) clearCell(x, y - 2);
            clearCell(x, y - 1);
            spawnFlyingCell(x, y - 2, (rand() - 0.5) * 1.4, -2.6 - rand() * 1.2, aid, tmp, pal, v, 0, meta);
            Audio.playBounce();
            spawnFxParticle(x, y - 1, 0, -2, 245, 178, 96, 10, 2.5);
          }
        }
        return true;
      }

      // --- PORTALS ---
      if (id === ID.portal_blue || id === ID.portal_orange) {
        const destList = id === ID.portal_blue ? orangePortals : bluePortals;
        if (destList.length === 0) return true;
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const ni = ny * w + nx;
          const nid = gridId[ni];
          if (nid === 0 || elState[nid] === STATE.SOLID || nid === ID.human_head) continue;
          const destIdx = destList[randInt(destList.length)];
          const dx = destIdx % w, dy = (destIdx / w) | 0;
          for (let e = 0; e < 4; e++) {
            const ex = dx + PUSH_PIPE[e][0], ey = dy + PUSH_PIPE[e][1];
            if (inBounds(ex, ey) && gridId[ey * w + ex] === 0) {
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

      // --- SPECIAL WONDER ELEMENTS (Void, Black Hole, White Hole, Antimatter, Strange Matter, Stasis, Superconductor, Midas, Crystal, Gray Goo, Fairy Dust) ---
      if (id === ID.void) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.void && nid !== ID.wall && nid !== ID.black_hole && nid !== ID.white_hole) clearCell(nx, ny);
        }
        return true;
      }

      if (id === ID.black_hole) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.black_hole && nid !== ID.wall && nid !== ID.void && nid !== ID.white_hole) clearCell(nx, ny);
        }
        for (let s = 0; s < 10; s++) {
          const rx = randInt(25) - 12, ry = randInt(25) - 12;
          if (rx === 0 && ry === 0) continue;
          const px = x + rx, py = y + ry;
          if (!inBounds(px, py)) continue;
          const pi = py * w + px;
          const pid = gridId[pi];
          if (pid === 0 || elState[pid] === STATE.SOLID || pid === ID.human_head) continue;
          const tx = px + (rx > 0 ? -1 : (rx < 0 ? 1 : 0));
          const ty = py + (ry > 0 ? -1 : (ry < 0 ? 1 : 0));
          if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
        }
        return true;
      }

      if (id === ID.white_hole) {
        // Repels nearby loose cells radially & occasionally births starry matter!
        for (let s = 0; s < 8; s++) {
          const rx = randInt(21) - 10, ry = randInt(21) - 10;
          if (rx === 0 && ry === 0) continue;
          const px = x + rx, py = y + ry;
          if (!inBounds(px, py)) continue;
          const pi = py * w + px;
          const pid = gridId[pi];
          if (pid === 0 || elState[pid] === STATE.SOLID || pid === ID.human_head) continue;
          const tx = px + (rx > 0 ? 1 : (rx < 0 ? -1 : 0));
          const ty = py + (ry > 0 ? 1 : (ry < 0 ? -1 : 0));
          if (inBounds(tx, ty) && gridId[ty * w + tx] === 0) moveCell(pi, ty * w + tx, px, py, tx, ty);
        }
        if (rand() < 0.04) {
          const d = DIRS8[randInt(8)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny) && gridId[ny * w + nx] === 0) {
            const gifts = [ID.star_dust, ID.glitter, ID.fairy_dust, ID.plasma, ID.spark];
            setCell(nx, ny, gifts[randInt(gifts.length)]);
          }
        }
        return true;
      }

      if (id === ID.antimatter) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.antimatter && nid !== ID.stasis) {
            clearCell(x, y);
            clearCell(nx, ny);
            explode(x, y, 22, { heat: 2800, color: [252, 118, 240] });
            return true;
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.strange_matter) {
        if (rand() < 0.05) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid !== 0 && nid !== ID.strange_matter && nid !== ID.wall && nid !== ID.void && nid !== ID.stasis && nid !== ID.crystal) {
              setCell(nx, ny, rand() < 0.65 ? ID.crystal : ID.strange_matter);
              spawnFxParticle(nx, ny, 0, -0.8, 128, 244, 214, 12, 2);
            }
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.stasis) {
        // Freezes nearby cells in suspended animation!
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx, ny = y + dy;
            if (!inBounds(nx, ny)) continue;
            const ni = ny * w + nx;
            if (gridId[ni] !== 0 && gridId[ni] !== ID.stasis) {
              gridUpdated[ni] = stepStamp;
            }
          }
        }
        return true;
      }

      if (id === ID.superconductor) {
        if (gridCharge[i] > 0) {
          gridTemp[i] = -140;
          // Quantum levitation: floats metallic powders right above!
          for (let dy = 1; dy <= 6; dy++) {
            const ny = y - dy;
            if (ny < 1) break;
            const ni = ny * w + x;
            const nid = gridId[ni];
            if (nid === ID.gold || nid === ID.silver || nid === ID.rust || nid === ID.uranium) {
              if (dy < 4 && gridId[(ny - 1) * w + x] === 0) moveCell(ni, (ny - 1) * w + x, x, ny, x, ny - 1);
              else gridUpdated[ni] = stepStamp;
            }
          }
        }
        return true;
      }

      if (id === ID.midas) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4_DOWN[k][0], ny = y + CARD4_DOWN[k][1];
          if (!inBounds(nx, ny)) continue;
          const nid = gridId[ny * w + nx];
          if (nid !== 0 && nid !== ID.midas && nid !== ID.gold && nid !== ID.wall && nid !== ID.void && rand() < 0.25) {
            setCell(nx, ny, ID.gold);
            spawnFxParticle(nx, ny, 0, -0.7, 255, 218, 96, 12, 2);
            if (rand() < 0.45) { clearCell(x, y); return true; }
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.crystal) {
        if (gridLife[i] > 1 && rand() < 0.012) {
          const boosted = hasNeighbor(x, y, ID.water) || hasNeighbor(x, y, ID.sunlight) || hasNeighbor(x, y, ID.fairy_dust);
          if (boosted || rand() < 0.16) {
            const d = CRYSTAL_DIRS[randInt(5)];
            const nx = x + d[0], ny = y + d[1];
            if (inBounds(nx, ny) && (gridId[ny * w + nx] === 0 || gridId[ny * w + nx] === ID.water)) {
              setCell(nx, ny, ID.crystal, gridLife[i] - 1);
              gridPal[ny * w + nx] = gridPal[i];
              gridLife[i]--;
            }
          }
        }
        return true;
      }

      if (id === ID.gray_goo) {
        if (rand() < 0.045) {
          const d = CARD4[randInt(4)];
          const nx = x + d[0], ny = y + d[1];
          if (inBounds(nx, ny)) {
            const nid = gridId[ny * w + nx];
            if (nid !== 0 && nid !== ID.gray_goo && !elAcidResist[nid]) setCell(nx, ny, ID.gray_goo);
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      if (id === ID.fairy_dust) {
        for (let k = 0; k < 4; k++) {
          const nx = x + CARD4_DOWN[k][0], ny = y + CARD4_DOWN[k][1];
          if (!inBounds(nx, ny)) continue;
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
            setCell(nx, ny, target);
            clearCell(x, y);
            spawnFxParticle(nx, ny, 0, -1, 255, 224, 152, 16, 2.5);
            Audio.playPop(true);
            return true;
          }
        }
        stepPowder(x, y, i, id);
        return true;
      }

      return false;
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
      // Stage 1: Fuel-air aerosol dispersal + blast
      explode(cx, cy, 14, { heat: 1200, color: [255, 198, 112] });
      // Stage 2: Massive delayed overpressure shockwave!
      pendingBlasts.push({
        cx, cy, delay: 9, radius: 24,
        opts: { heat: 1700, color: [255, 142, 58] }
      });
    }

    function detonateNuke(cx, cy) {
      explode(cx, cy, 32, { heat: 3200, nuclear: true, color: [212, 255, 186] });
      pendingBlasts.push({
        cx, cy, delay: 7, radius: 28,
        opts: { pureShock: true, nuclear: true, color: [240, 252, 255] }
      });
    }

    // -----------------------------------------------------------------------
    // Living Person (`human` + `human_head`)
    // -----------------------------------------------------------------------
    function stepHuman(x, y, i) {
      const hasHead = y > 0 && gridId[(y - 1) * w + x] === ID.human_head;
      const headI = hasHead ? (y - 1) * w + x : -1;

      function moveHuman(tx, ty) {
        const ti = ty * w + tx;
        if (hasHead) {
          if (ty <= 0) return false;
          const thi = (ty - 1) * w + tx;
          if (thi !== i && gridId[thi] !== 0 && gridId[thi] !== ID.water && gridId[thi] !== ID.human_head) return false;
          if (ti !== headI && gridId[ti] !== 0 && gridId[ti] !== ID.water) return false;

          const hPal = gridPal[headI], hTemp = gridTemp[headI];
          const bPal = gridPal[i], bTemp = gridTemp[i], bMeta = gridMeta[i], bVar = gridVar[i];
          const oldBodyWasWater = gridId[ti] === ID.water;
          const oldHeadWasWater = gridId[thi] === ID.water;

          clearCell(x, y);
          clearCell(x, y - 1);
          if (oldBodyWasWater) setCell(x, y, ID.water);
          if (oldHeadWasWater) setCell(x, y - 1, ID.water);

          gridId[ti] = ID.human;
          gridPal[ti] = bPal; gridTemp[ti] = bTemp; gridMeta[ti] = bMeta; gridVar[ti] = bVar;
          gridUpdated[ti] = stepStamp; wake(tx, ty);

          gridId[thi] = ID.human_head;
          gridPal[thi] = hPal; gridTemp[thi] = hTemp; gridMeta[thi] = bMeta;
          gridUpdated[thi] = stepStamp; wake(tx, ty - 1);
          return true;
        }
        if (gridId[ti] === 0) { moveCell(i, ti, x, y, tx, ty); return true; }
        return false;
      }

      const hot = gridTemp[i] > 55 || hasNeighbor(x, y, ID.fire) || hasNeighbor(x, y, ID.lava) || hasNeighbor(x, y, ID.acid) || hasNeighbor(x, y, ID.radiation);
      if (gridTemp[i] > 175) {
        if (hasHead) setCell(x, y - 1, ID.fire);
        setCell(x, y, ID.fire);
        return true;
      }

      for (let k = 0; k < 4; k++) {
        const fx = x + CARD4[k][0], fy = y + CARD4[k][1];
        if (inBounds(fx, fy) && elEdible[gridId[fy * w + fx]] && rand() < 0.08) {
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
        if (inBounds(x + dir, y) && moveHuman(x + dir, y)) return true;
        gridMeta[i] = dir === 1 ? 2 : 1;
        return true;
      }

      if (zeroG) {
        if (rand() < 0.14) {
          const nx = x + randInt(3) - 1, ny = y + randInt(3) - 1;
          if (inBounds(nx, ny)) moveHuman(nx, ny);
        }
        return true;
      }

      if (y < h - 1 && gridId[(y + 1) * w + x] === 0) {
        moveHuman(x, y + 1);
        return true;
      }

      if (!hot && rand() < 0.62) return true;
      let dir = gridMeta[i] === 2 ? -1 : 1;
      if (rand() < (hot ? 0.14 : 0.035)) dir = -dir;
      gridMeta[i] = dir === 1 ? 1 : 2;

      const nx = x + dir;
      if (inBounds(nx, y)) {
        if (moveHuman(nx, y)) return true;
        if (y > 1 && moveHuman(nx, y - 1)) return true;
      }
      gridMeta[i] = dir === 1 ? 2 : 1;
      return true;
    }

    // -----------------------------------------------------------------------
    // Ultra-Light Chunked Simulation Tick
    // -----------------------------------------------------------------------
    function step() {
      tickCount++;
      stepStamp++;
      if (stepStamp > 254) {
        gridUpdated.fill(0);
        stepStamp = 1;
      }

      stepWind();
      stepShockwaves();
      stepFlyingCells();
      if (grabActive) tickGrab();
      if ((tickCount & 7) === 0) stepWeathering();

      // Swap active chunk buffers
      const tmp = chunkNow;
      chunkNow = chunkNext;
      chunkNext = tmp;
      chunkNext.fill(0);

      // Rescan portals ONLY when dirty (huge speedup!)
      if (portalsDirty) {
        bluePortals.length = 0;
        orangePortals.length = 0;
        for (let i = 0; i < size; i++) {
          const cid = gridId[i];
          if (cid === ID.portal_blue) bluePortals.push(i);
          else if (cid === ID.portal_orange) orangePortals.push(i);
        }
        hasPortals = bluePortals.length > 0 || orangePortals.length > 0;
        portalsDirty = false;
      }

      const flip = (tickCount & 1) === 1;
      const doHeat = (tickCount & 1) === 0;

      for (let cy = ch - 1; cy >= 0; cy--) {
        const yMax = Math.min(h - 1, (cy + 1) * CHUNK_SIZE - 1);
        const yMin = cy * CHUNK_SIZE;
        const cRow = cy * cw;

        for (let cxi = 0; cxi < cw; cxi++) {
          const cx = flip ? (cw - 1 - cxi) : cxi;
          const ci = cRow + cx;
          if (!chunkNow[ci]) continue;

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
                  if (dt > 0.6 || dt < -0.6) {
                    gridTemp[i] += dt * 0.08;
                    chunkNext[ci] = 1;
                  } else if (dt !== 0) {
                    gridTemp[i] = AMBIENT_TEMP;
                  }
                }
                continue;
              }

              if (gridUpdated[i] === stepStamp) continue;
              if (elAlwaysWake[id]) chunkNext[ci] = 1;

              // 1. Half-rate thermal conduction
              if (doHeat) {
                const hc = elHeatCond[id];
                const tSelf = gridTemp[i];
                if (x < w - 1) {
                  const ni = i + 1;
                  const diff = tSelf - gridTemp[ni];
                  if (diff > 0.5 || diff < -0.5) {
                    const k = (hc < elHeatCond[gridId[ni]] ? hc : elHeatCond[gridId[ni]]) * 1.4;
                    const flow = diff * k;
                    gridTemp[i] -= flow;
                    gridTemp[ni] += flow;
                    wake(x, y);
                    wake(x + 1, y);
                  }
                }
                if (y > 0) {
                  const ni = i - w;
                  const diff = gridTemp[i] - gridTemp[ni];
                  if (diff > 0.5 || diff < -0.5) {
                    const k = (hc < elHeatCond[gridId[ni]] ? hc : elHeatCond[gridId[ni]]) * 1.4;
                    const flow = diff * k;
                    gridTemp[i] -= flow;
                    gridTemp[ni] += flow;
                    wake(x, y);
                    wake(x, y - 1);
                  }
                }
                if (
                  id !== ID.lava && id !== ID.heater && id !== ID.cooler && id !== ID.fire &&
                  id !== ID.blue_fire && id !== ID.cold_fire && id !== ID.liquid_nitrogen &&
                  id !== ID.liquid_oxygen && id !== ID.torch && id !== ID.dry_ice && id !== ID.corium
                ) {
                  const dt = AMBIENT_TEMP - gridTemp[i];
                  if (dt > 0.6 || dt < -0.6) {
                    gridTemp[i] += dt * (id === ID.steam ? 0.0012 : 0.0044);
                    chunkNext[ci] = 1;
                  }
                }
              }

              // 2. Electricity propagation
              if (gridCharge[i] > 0) {
                chunkNext[ci] = 1;
                if (gridCharge[i] === 4) {
                  for (let k = 0; k < 4; k++) {
                    const nx = x + CARD4[k][0], ny = y + CARD4[k][1];
                    if (!inBounds(nx, ny)) continue;
                    const ni = ny * w + nx;
                    const nid = gridId[ni];
                    if (nid !== 0 && elConduct[nid] > 0 && gridCharge[ni] === 0) {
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
                if (id === ID.wet_sponge && y > 0 && gridId[i - w] === 0) setCell(x, y - 1, ID.steam);
                transformCell(i, elStateHighId[id], true);
                continue;
              }
              if (elHasTempLow[id] && temp <= elTempLow[id]) {
                transformCell(i, elStateLowId[id], true);
                continue;
              }
              const flam = elFlammable[id];
              if (flam > 0 && temp >= elBurnTemp[id] && rand() < flam * 0.16) {
                if (id === ID.tnt) { explode(x, y, 16); continue; }
                if (id === ID.bomb) { explode(x, y, 12); continue; }
                if (id === ID.cluster_bomb) { detonateCluster(x, y); continue; }
                if (id === ID.thermobaric) { detonateThermobaric(x, y); continue; }
                if (id === ID.nuke) { detonateNuke(x, y); continue; }
                if (id === ID.nitro) { explode(x, y, 16); continue; }
                if (id === ID.gunpowder) { explode(x, y, 5); continue; }
                if (id === ID.methane) { explode(x, y, 8); continue; }
                if (id === ID.hydrogen) { explode(x, y, 10, { color: [152, 208, 255] }); continue; }
                if (id === ID.gasoline) { explode(x, y, 7); continue; }
                if (id === ID.firework) { gridMeta[i] = 1; }
                else {
                  const bInto = elBurnIntoId[id] || ID.fire;
                  transformCell(i, bInto, true);
                  if (y > 0 && gridId[i - w] === 0) setCell(x, y - 1, id === ID.sulfur || id === ID.alcohol ? ID.blue_fire : ID.fire);
                  continue;
                }
              }

              // 4. Pairwise reactions
              const compiled = LIST[id].compiledReactions;
              if (compiled) {
                let reacted = false;
                for (let k = 0; k < 4; k++) {
                  const nx = x + CARD4_DOWN[k][0], ny = y + CARD4_DOWN[k][1];
                  if (!inBounds(nx, ny)) continue;
                  const ni = ny * w + nx;
                  const nid = gridId[ni];
                  const rx = compiled[nid];
                  if (rx && rand() < rx.chance) {
                    if (rx.to1 !== id) transformCell(i, rx.to1, false);
                    if (rx.to2 !== nid) transformCell(ni, rx.to2, false);
                    if (rx.sound === 'sizzle') Audio.playSizzle();
                    reacted = true;
                    break;
                  }
                }
                if (reacted) continue;
              }

              // 5. Special behaviors & creatures (O(1) guard skips standard cells!)
              if (elHasSpecial[id] && stepSpecial(x, y, i, id)) continue;

              // 6. Standard physics
              const st = elState[id];
              if (st === STATE.POWDER) stepPowder(x, y, i, id);
              else if (st === STATE.LIQUID) stepLiquid(x, y, i, id);
              else if (st === STATE.GAS) stepGas(x, y, i, id);
            }
          }
        }
      }
    }

    // -----------------------------------------------------------------------
    // Ultra-Fast Atmospheric Renderer with Skylight, Depth Shading & Bloom
    // Zero per-pixel object allocations!
    // -----------------------------------------------------------------------
    function render() {
      const isNight = viewMode === VIEW_NIGHT;
      const isThermal = viewMode === VIEW_THERMAL;
      const bgPackedRow = isNight ? bgPackedNight : bgPackedNormal;
      const bgRRow = isNight ? bgNightR : bgNormR;
      const bgGRow = isNight ? bgNightG : bgNormG;
      const bgBRow = isNight ? bgNightB : bgNormB;

      const tw = glowTiny.width;
      const th = glowTiny.height;
      let hasGlow = false;
      if (!isThermal && glow32) glow32.fill(0);

      const tScale = (THERMAL_LUT_LEN - 1) / (THERMAL_MAX - THERMAL_MIN);
      const tAnim = tickCount >> 2;

      for (let y = 0; y < h; y++) {
        const row = y * w;
        const gy = Math.min(th - 1, (y / 6) | 0);
        const gRow = gy * tw;
        const rowBgPacked = bgPackedRow[y];
        const bgr = bgRRow[y], bgg = bgGRow[y], bgb = bgBRow[y];

        for (let x = 0; x < w; x++) {
          const i = row + x;
          const id = gridId[i];

          if (isThermal) {
            let ti = ((gridTemp[i] - THERMAL_MIN) * tScale) | 0;
            if (ti < 0) ti = 0;
            else if (ti >= THERMAL_LUT_LEN) ti = THERMAL_LUT_LEN - 1;
            pixels32[i] = id === 0 ? thermalBgLUT[ti] : thermalLUT[ti];
            continue;
          }

          if (id === 0) {
            pixels32[i] = rowBgPacked;
            continue;
          }

          let r, g, b;
          const v = gridVar[i];
          if (elHasPal[id]) {
            const pal = LIST[id].palette;
            const c = pal[gridPal[i] % pal.length];
            r = c[0] + v; g = c[1] + v; b = c[2] + v;
          } else {
            r = elR[id] + v; g = elG[id] + v; b = elB[id] + v;
          }

          // Numeric-switch procedural textures (zero string compares!)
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
            } else if (pat === PAT.STONE) {
              const st = (((x * 3 + y * 5) & 7) === 0) ? 10 : ((((x * 5 - y * 3) & 7) === 0) ? -11 : 0);
              r += st; g += st; b += st;
            } else if (pat === PAT.CONCRETE) {
              if ((y & 7) === 0) { r -= 14; g -= 14; b -= 14; }
              else if (((x ^ y) & 3) === 0) { r += 6; g += 6; b += 5; }
            } else if (pat === PAT.ROD) {
              // Crisp vertical nuclear rod ribbing!
              const rx = (x & 3);
              if (rx === 0) { r -= 22; g -= 20; b -= 18; }
              else if (rx === 1) { r += 18; g += 18; b += 16; }
              if ((y & 7) === 0) { r -= 16; g -= 16; b -= 14; }
            } else if (pat === PAT.TURBINE) {
              const spin = gridLife[i] > 0 ? tAnim : 0;
              if (((x + y + spin) & 3) === 0) { r += 28; g += 34; b += 38; }
              else if (((x - y - spin) & 3) === 0) { r -= 16; g -= 14; b -= 10; }
            } else if (pat === PAT.PATINA) {
              // Organic mottled verdigris patina streaks!
              if (((x * 7 + y * 3) & 7) === 0) { r += 14; g += 20; b += 12; }
              else if (((x * 3 + y * 11) & 15) === 0) { r -= 18; g -= 8; b -= 12; }
            } else if (pat === PAT.CRYSTAL) {
              if (((x * 2 + y) % 5) === 0) { r += 26; g += 28; b += 30; }
              if (((x * 11 + y * 7 + tAnim) & 31) === 0) { r += 36; g += 36; b += 40; }
            }
          }

          // Subtle skylight top-edge highlight & buried depth shading for tactile 3D look!
          const st = elState[id];
          if (st === STATE.SOLID || st === STATE.POWDER) {
            if (y > 0 && gridId[i - w] === 0) {
              r += 14; g += 13; b += 10;
            } else if (y > 2 && y < h - 1 && gridId[i - w] !== 0 && gridId[i + w] !== 0 &&
                       x > 0 && x < w - 1 && gridId[i - 1] !== 0 && gridId[i + 1] !== 0) {
              r -= 7; g -= 7; b -= 6;
            }
          }

          // Glow scalar channels (zero allocation!)
          let glowFlag = elHasGlow[id];
          let gr = elGlowR[id], gg = elGlowG[id], gb = elGlowB[id], gs = elGlowStr[id];

          // --- Dynamic Material Visuals ---
          if (id === ID.copper && gridLife[i] > 18) {
            // Smooth visual patina progression: bright copper -> warm bronze -> turquoise verdigris!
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
          } else if (id === ID.iron && gridLife[i] > 40) {
            // Subtle surface rust spots appearing before flaking!
            const u = (gridLife[i] - 40) / 215;
            r = r * (1 - u * 0.45) + 168 * u * 0.45;
            g = g * (1 - u * 0.45) + 84 * u * 0.45;
            b = b * (1 - u * 0.45) + 48 * u * 0.45;
          } else if (id === ID.water || id === ID.salt_water || id === ID.heavy_water) {
            // Shimmering water surface wave crest + gentle depth richness + Cherenkov blue glow!
            if (y > 0 && gridId[i - w] === 0) {
              const wave = ((x + tAnim) % 5 === 0) ? 34 : 14;
              r += wave; g += wave + 4; b += wave + 6;
            } else if (y > 4 && gridId[i - w * 4] === id) {
              r -= 10; g -= 8; b -= 2;
            }
            if (gridCharge[i] >= 2) {
              // Ethereal nuclear Cherenkov blue glow!
              r = 72; g = 188; b = 255;
              glowFlag = 1; gr = 56; gg = 184; gb = 255; gs = 0.88;
            }
          } else if (id === ID.fuel_rod) {
            if (gridTemp[i] > 650) {
              // Overheating reactor fuel rod glows warning orange-white!
              const hu = Math.min(1, (gridTemp[i] - 650) / 800);
              r = r + (255 - r) * hu;
              g = g + (120 - g) * hu;
              b = b * (1 - hu * 0.7);
              glowFlag = 1; gr = 255; gg = 128; gb = 52; gs = 0.92;
            } else if (gridLife[i] > 0) {
              // Submerged active fuel rod Cherenkov blue core glow!
              r = 92; g = 216; b = 248;
              glowFlag = 1; gr = 68; gg = 196; gb = 255; gs = 0.82;
            }
          } else if (id === ID.steam_turbine && gridLife[i] > 0) {
            r += 32; g += 56; b += 48;
            glowFlag = 1; gr = 126; gg = 224; gb = 255; gs = 0.62;
          } else if (id === ID.fire) {
            const u = Math.min(1, gridLife[i] / 34);
            r = 216 + u * 39; g = 68 + u * 168; b = 34 + u * 86;
          } else if (id === ID.blue_fire) {
            const u = Math.min(1, gridLife[i] / 34);
            r = 86 + u * 124; g = 164 + u * 82; b = 246 + u * 9;
          } else if (id === ID.cold_fire) {
            const u = Math.min(1, gridLife[i] / 34);
            r = 104 + u * 116; g = 224 + u * 28; b = 246 + u * 9;
          } else if (id === ID.lamp) {
            if (gridCharge[i] > 0 || gridLife[i] > 0) {
              r = 255; g = 234; b = 148;
              glowFlag = 1; gr = 255; gg = 216; gb = 108; gs = 0.98;
            }
          } else if (id === ID.led) {
            if (gridCharge[i] > 0 || gridLife[i] > 0) {
              const blink = (tickCount & 15) < 10;
              r = blink ? 255 : 220; g = blink ? 86 : 48; b = 68;
              glowFlag = 1; gr = 255; gg = 78; gb = 64; gs = blink ? 0.96 : 0.55;
            }
          } else if (id === ID.solar_panel && gridLife[i] > 0) {
            r += 16; g += 28; b += 42;
          } else if (id === ID.firefly) {
            const pulse = 0.55 + 0.45 * Math.sin(gridLife[i] * 0.16);
            r = 205 + 50 * pulse; g = 185 + 65 * pulse; b = 64 + 78 * pulse;
            glowFlag = 1; gr = 255; gg = 228; gb = 96; gs = 0.45 + 0.5 * pulse;
          } else if (id === ID.aurora) {
            const wave = Math.sin(x * 0.08 + tickCount * 0.05) * 0.5 + 0.5;
            r = 82 + wave * 96; g = 236 - wave * 82; b = 186 + wave * 64;
            glowFlag = 1; gr = r | 0; gg = g | 0; gb = b | 0; gs = 0.65;
          } else if (id === ID.glitter || id === ID.gold || id === ID.silver || id === ID.mercury || id === ID.diamond) {
            if (((x * 13 + y * 7 + tAnim) & 15) === 0) {
              r = Math.min(255, r + 52); g = Math.min(255, g + 50); b = Math.min(255, b + 46);
            }
          } else if (id === ID.cloner && gridMeta[i] > 0) {
            if (((x + y) & 1) === 0) {
              const mid = gridMeta[i];
              r = (r + elR[mid]) * 0.5; g = (g + elG[mid]) * 0.5; b = (b + elB[mid]) * 0.5;
            }
          } else if (id === ID.pipe && gridMeta[i] > 0) {
            const mid = gridMeta[i];
            r = r * 0.45 + elR[mid] * 0.55; g = g * 0.45 + elG[mid] * 0.55; b = b * 0.45 + elB[mid] * 0.55;
          }

          if (gridCharge[i] >= 3 && id !== ID.lamp && id !== ID.led && id !== ID.water && id !== ID.heavy_water && id !== ID.salt_water) {
            r = Math.min(255, r + 88); g = Math.min(255, g + 80); b = Math.min(255, b + 36);
            if (!glowFlag) { glowFlag = 1; gr = 255; gg = 228; gb = 122; gs = 0.52; }
          }

          if (!glowFlag && gridTemp[i] > 380 && st === STATE.SOLID) {
            const heatU = Math.min(1, (gridTemp[i] - 380) / 700);
            r = r + (255 - r) * heatU * 0.72;
            g = g + (118 - g) * heatU * 0.52;
            b = b * (1 - heatU * 0.55);
          }

          const a = elAlpha[id];
          if (a < 1) {
            r = r * a + bgr * (1 - a);
            g = g * a + bgg * (1 - a);
            b = b * a + bgb * (1 - a);
          }

          if (isNight && !glowFlag) {
            r = r * 0.42 + 4; g = g * 0.46 + 7; b = b * 0.62 + 13;
          }

          // Fast inline clamp + ABGR little-endian pack
          const ri = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          const gi = g < 0 ? 0 : (g > 255 ? 255 : g | 0);
          const bi = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
          pixels32[i] = isLittleEndian
            ? (0xff000000 | (bi << 16) | (gi << 8) | ri) >>> 0
            : ((ri << 24) | (gi << 16) | (bi << 8) | 0xff) >>> 0;

          if (glowFlag && glow32) {
            const gx = Math.min(tw - 1, (x / 6) | 0);
            const gIdx = gRow + gx;
            const ga = Math.min(255, (gs * 238) | 0);
            if (ga > ((glow32[gIdx] >>> 24) & 255)) {
              glow32[gIdx] = packRGBA(gr, gg, gb, ga);
              hasGlow = true;
            }
          }
        }
      }

      simCtx.putImageData(imgData, 0, 0);

      // =====================================================================
      // FX Canvas Layer (Bloom, Stars, Shockwaves, Ballistic Cells, Grab HUD)
      // =====================================================================
      const fw = fxCanvas.width;
      const fh = fxCanvas.height;
      fxCtx.clearRect(0, 0, fw, fh);

      if (shakeMag > 0.12) {
        const sx = (rand() - 0.5) * shakeMag * 1.45;
        const sy = (rand() - 0.5) * shakeMag * 1.45;
        simCanvas.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        shakeMag *= 0.85;
      } else if (shakeMag > 0) {
        shakeMag = 0;
        simCanvas.style.transform = '';
      }

      // Starry Night Sky + Occasional Shooting Star!
      if (isNight) {
        fxCtx.save();
        for (let s = 0; s < stars.length; s++) {
          const st = stars[s];
          if (gridId[st.gy * w + st.gx] !== 0) continue;
          const twk = 0.25 + 0.62 * (0.5 + 0.5 * Math.sin(tickCount * st.speed + st.phase));
          fxCtx.fillStyle = st.warm
            ? `rgba(250, 232, 182, ${twk.toFixed(2)})`
            : `rgba(202, 224, 252, ${twk.toFixed(2)})`;
          const sz = st.big ? 3 : 2;
          fxCtx.fillRect(st.gx * CELL_SIZE, st.gy * CELL_SIZE, sz, sz);
        }
        // Occasional shooting star
        if (!shootingStar && rand() < 0.004) {
          shootingStar = {
            x: rand() * fw * 0.7 + fw * 0.1,
            y: rand() * fh * 0.28 + 10,
            vx: 5 + rand() * 4,
            vy: 1.5 + rand() * 2,
            life: 24
          };
        }
        if (shootingStar) {
          const ss = shootingStar;
          fxCtx.strokeStyle = `rgba(252, 244, 218, ${(ss.life / 24 * 0.85).toFixed(2)})`;
          fxCtx.lineWidth = 1.6;
          fxCtx.beginPath();
          fxCtx.moveTo(ss.x, ss.y);
          fxCtx.lineTo(ss.x - ss.vx * 4, ss.y - ss.vy * 4);
          fxCtx.stroke();
          ss.x += ss.vx; ss.y += ss.vy; ss.life--;
          if (ss.life <= 0) shootingStar = null;
        }
        // Crescent moon
        const mx = Math.floor(w * 0.12);
        const my = Math.floor(h * 0.14);
        if (inBounds(mx, my) && gridId[my * w + mx] === 0) {
          const px = mx * CELL_SIZE, py = my * CELL_SIZE;
          fxCtx.fillStyle = 'rgba(246, 232, 192, 0.16)';
          fxCtx.beginPath(); fxCtx.arc(px, py, 28, 0, Math.PI * 2); fxCtx.fill();
          fxCtx.fillStyle = 'rgba(250, 236, 196, 0.9)';
          fxCtx.beginPath(); fxCtx.arc(px, py, 12, 0, Math.PI * 2); fxCtx.fill();
          fxCtx.fillStyle = '#090d18';
          fxCtx.beginPath(); fxCtx.arc(px + 5.5, py - 3, 10.5, 0, Math.PI * 2); fxCtx.fill();
        }
        fxCtx.restore();
      }

      // 2-step Mipmap Warm Bloom (ZERO ctx.filter!)
      if (!isThermal && hasGlow && glowImg) {
        glowTinyCtx.putImageData(glowImg, 0, 0);
        glowMidCtx.clearRect(0, 0, glowMid.width, glowMid.height);
        glowMidCtx.imageSmoothingEnabled = true;
        glowMidCtx.drawImage(glowTiny, 0, 0, glowMid.width, glowMid.height);

        fxCtx.save();
        fxCtx.globalCompositeOperation = 'screen';
        fxCtx.imageSmoothingEnabled = true;
        fxCtx.globalAlpha = isNight ? 0.62 : 0.30;
        fxCtx.drawImage(glowMid, 0, 0, fw, fh);
        if (isNight) {
          fxCtx.globalAlpha = 0.26;
          fxCtx.drawImage(glowTiny, 0, 0, fw, fh);
        }
        fxCtx.restore();
      }

      // Ballistic Flying Cells (Shockwave debris, water splashes & Grab throws!)
      if (flyingCells.length > 0) {
        fxCtx.save();
        const scaleX = fw / w;
        const scaleY = fh / h;
        for (let i = 0; i < flyingCells.length; i++) {
          const fc = flyingCells[i];
          const id = fc.id;
          let r = elR[id], g = elG[id], b = elB[id];
          if (elHasPal[id]) {
            const pal = LIST[id].palette;
            const c = pal[fc.pal % pal.length];
            r = c[0]; g = c[1]; b = c[2];
          }
          const px = fc.x * scaleX;
          const py = fc.y * scaleY;
          // Subtle motion trail for fast splashes/debris
          if (fc.vx * fc.vx + fc.vy * fc.vy > 3.5) {
            fxCtx.strokeStyle = `rgba(${r},${g},${b},0.45)`;
            fxCtx.lineWidth = scaleX * 0.85;
            fxCtx.beginPath();
            fxCtx.moveTo(px, py);
            fxCtx.lineTo(px - fc.vx * scaleX * 1.3, py - fc.vy * scaleY * 1.3);
            fxCtx.stroke();
          }
          fxCtx.fillStyle = `rgb(${r},${g},${b})`;
          fxCtx.fillRect(px - scaleX * 0.5, py - scaleY * 0.5, scaleX + 0.5, scaleY + 0.5);
        }
        fxCtx.restore();
      }

      // REAL PROPAGATING SHOCKWAVE VISUALS (Mach front + blast shadow + Wilson condensation!)
      if (shockwaves.length > 0) {
        fxCtx.save();
        const scaleX = fw / w;
        const scaleY = fh / h;
        for (let i = 0; i < shockwaves.length; i++) {
          const sw = shockwaves[i];
          const progress = sw.curR / sw.maxR;
          const fade = Math.pow(Math.max(0, 1 - progress), 1.15);
          const cx = sw.cx * scaleX;
          const cy = sw.cy * scaleY;
          const rad = sw.curR * scaleX;

          // Draw segmented Mach compression arc honoring per-sector wall occlusion!
          const segStep = (Math.PI * 2) / SHOCK_SECTORS;
          for (let s = 0; s < SHOCK_SECTORS; s++) {
            const secStr = sw.sectors[s];
            if (secStr < 0.1) continue;
            const a0 = s * segStep;
            const a1 = a0 + segStep + 0.02;
            const alpha = fade * secStr;

            // Inner low-pressure refractive dark band
            if (rad > 10) {
              fxCtx.strokeStyle = `rgba(10, 14, 24, ${(alpha * 0.34).toFixed(3)})`;
              fxCtx.lineWidth = Math.max(2, (3 + sw.power * 0.18) * (1 - progress * 0.5));
              fxCtx.beginPath();
              fxCtx.arc(cx, cy, rad - 3.5, a0, a1);
              fxCtx.stroke();
            }

            // Leading compressed white-gold shockwave crest
            fxCtx.strokeStyle = `rgba(${sw.color[0]},${sw.color[1]},${sw.color[2]},${(alpha * 0.72).toFixed(3)})`;
            fxCtx.lineWidth = Math.max(1.5, (2.6 + sw.power * 0.12) * (1 - progress * 0.45));
            fxCtx.beginPath();
            fxCtx.arc(cx, cy, rad, a0, a1);
            fxCtx.stroke();

            // Crisp bright outer Mach hairline
            fxCtx.strokeStyle = `rgba(255, 252, 244, ${(alpha * 0.85).toFixed(3)})`;
            fxCtx.lineWidth = 1.2;
            fxCtx.beginPath();
            fxCtx.arc(cx, cy, rad + 1.5, a0, a1);
            fxCtx.stroke();
          }

          // Wilson condensation mist halo on large explosions!
          if (sw.power >= 18 && progress > 0.15 && progress < 0.72) {
            const wAlpha = Math.sin(((progress - 0.15) / 0.57) * Math.PI) * 0.22;
            fxCtx.strokeStyle = `rgba(232, 244, 255, ${wAlpha.toFixed(3)})`;
            fxCtx.lineWidth = 10 + sw.power * 0.35;
            fxCtx.beginPath();
            fxCtx.arc(cx, cy, rad * 0.86, 0, Math.PI * 2);
            fxCtx.stroke();
          }
        }
        fxCtx.restore();
      }

      // Grab ("Agarrar") Live Visual Overlay: held cells + glowing tractor ring!
      if (grabActive) {
        fxCtx.save();
        const scaleX = fw / w;
        const scaleY = fh / h;
        const cx = grabX * scaleX;
        const cy = grabY * scaleY;
        const pr = Math.max(12, grabRadius * scaleX);

        // Soft magnetic pull aura
        const grad = fxCtx.createRadialGradient(cx, cy, pr * 0.2, cx, cy, pr * 2.1);
        grad.addColorStop(0, 'rgba(116, 224, 212, 0.20)');
        grad.addColorStop(0.65, 'rgba(116, 224, 212, 0.08)');
        grad.addColorStop(1, 'rgba(116, 224, 212, 0)');
        fxCtx.fillStyle = grad;
        fxCtx.beginPath();
        fxCtx.arc(cx, cy, pr * 2.1, 0, Math.PI * 2);
        fxCtx.fill();

        // Render held solid & liquid cells smoothly under cursor
        for (let i = 0; i < grabHeld.length; i++) {
          const c = grabHeld[i];
          const id = c.id;
          let r = elR[id], g = elG[id], b = elB[id];
          if (elHasPal[id]) {
            const pal = LIST[id].palette;
            const col = pal[c.pal % pal.length];
            r = col[0]; g = col[1]; b = col[2];
          }
          const px = (grabX + c.dx) * scaleX;
          const py = (grabY + c.dy) * scaleY;
          fxCtx.fillStyle = `rgb(${r},${g},${b})`;
          fxCtx.fillRect(px, py, scaleX + 0.5, scaleY + 0.5);
        }

        // Animated rotating grab brackets
        fxCtx.strokeStyle = 'rgba(148, 240, 226, 0.82)';
        fxCtx.lineWidth = 1.8;
        for (let a = 0; a < 4; a++) {
          const startA = grabPulse * 0.5 + a * (Math.PI * 0.5);
          fxCtx.beginPath();
          fxCtx.arc(cx, cy, pr + 4, startA, startA + 0.65);
          fxCtx.stroke();
        }
        fxCtx.restore();
      }

      // Brief explosive blinding flash on huge blasts (C4 / Nuke / Antimatter)
      if (flashAlpha > 0.01) {
        fxCtx.fillStyle = `rgba(${flashColor},${flashAlpha.toFixed(3)})`;
        fxCtx.fillRect(0, 0, fw, fh);
        flashAlpha *= 0.8;
      }

      // Welcome screen drifting golden fireflies
      if (welcomeFireflies) {
        fxCtx.save();
        for (let k = 0; k < welcomeMotes.length; k++) {
          const m = welcomeMotes[k];
          m.x = (m.x + m.vx + 1) % 1;
          m.y = (m.y + m.vy + 1) % 1;
          m.phase += 0.04;
          const a = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(m.phase));
          const px = m.x * fw, py = m.y * fh;
          fxCtx.fillStyle = `rgba(246, 206, 114, ${(a * 0.28).toFixed(2)})`;
          fxCtx.beginPath(); fxCtx.arc(px, py, m.r * 3.8, 0, Math.PI * 2); fxCtx.fill();
          fxCtx.fillStyle = `rgba(255, 232, 152, ${a.toFixed(2)})`;
          fxCtx.fillRect(px - 1.5, py - 1.5, 3, 3);
        }
        fxCtx.restore();
      }

      // Mirror symmetry vertical center guide
      if (mirrorGuide) {
        fxCtx.save();
        fxCtx.strokeStyle = 'rgba(229, 168, 82, 0.36)';
        fxCtx.lineWidth = 1;
        fxCtx.setLineDash([5, 6]);
        fxCtx.beginPath();
        fxCtx.moveTo(fw * 0.5, 0);
        fxCtx.lineTo(fw * 0.5, fh);
        fxCtx.stroke();
        fxCtx.restore();
      }

      // Shift straight-line preview guide
      if (linePreview) {
        fxCtx.save();
        fxCtx.strokeStyle = 'rgba(248, 224, 174, 0.68)';
        fxCtx.lineWidth = 1.5;
        fxCtx.setLineDash([4, 4]);
        fxCtx.beginPath();
        fxCtx.moveTo(linePreview.x0 * CELL_SIZE + 2, linePreview.y0 * CELL_SIZE + 2);
        fxCtx.lineTo(linePreview.x1 * CELL_SIZE + 2, linePreview.y1 * CELL_SIZE + 2);
        fxCtx.stroke();
        fxCtx.restore();
      }

      // Wind air ribbons (swap-remove!)
      if (fxWindLines.length > 0) {
        fxCtx.save();
        fxCtx.lineCap = 'round';
        for (let i = fxWindLines.length - 1; i >= 0; i--) {
          const wl = fxWindLines[i];
          const alpha = (wl.life / wl.maxLife) * 0.42;
          fxCtx.strokeStyle = `rgba(214, 240, 238, ${alpha.toFixed(3)})`;
          fxCtx.lineWidth = 1.8;
          fxCtx.beginPath();
          fxCtx.moveTo(wl.x, wl.y);
          fxCtx.lineTo(wl.x - wl.vx * 3.6, wl.y - wl.vy * 3.6);
          fxCtx.stroke();
          wl.x += wl.vx; wl.y += wl.vy; wl.life--;
          if (wl.life <= 0) {
            fxWindLines[i] = fxWindLines[fxWindLines.length - 1];
            fxWindLines.pop();
          }
        }
        fxCtx.restore();
      }

      // Soft decorative burst rings
      if (fxRings.length > 0) {
        fxCtx.save();
        for (let i = fxRings.length - 1; i >= 0; i--) {
          const rg = fxRings[i];
          const progress = 1 - rg.life / rg.maxLife;
          const curR = rg.radius + (rg.maxRadius - rg.radius) * (1 - Math.pow(1 - progress, 2));
          const alpha = (rg.life / rg.maxLife) * 0.55;
          fxCtx.strokeStyle = `rgba(${rg.r},${rg.g},${rg.b},${alpha.toFixed(3)})`;
          fxCtx.lineWidth = 2.2 * (1 - progress * 0.6);
          fxCtx.beginPath();
          fxCtx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
          fxCtx.stroke();
          rg.life--;
          if (rg.life <= 0) {
            fxRings[i] = fxRings[fxRings.length - 1];
            fxRings.pop();
          }
        }
        fxCtx.restore();
      }

      // Juicy overlay sparks & particles
      if (fxParticles.length > 0) {
        fxCtx.save();
        for (let i = fxParticles.length - 1; i >= 0; i--) {
          const p = fxParticles[i];
          const alpha = p.life / p.maxLife;
          fxCtx.fillStyle = `rgba(${p.r},${p.g},${p.b},${alpha.toFixed(3)})`;
          fxCtx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
          p.x += p.vx; p.y += p.vy;
          if (!zeroG) p.vy += 0.08;
          p.vx *= 0.985;
          p.life--;
          if (p.life <= 0) {
            fxParticles[i] = fxParticles[fxParticles.length - 1];
            fxParticles.pop();
          }
        }
        fxCtx.restore();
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
      chunkWeather.fill(0);
      portalsDirty = true;
      for (let i = 0; i < size; i++) {
        const id = gridId[i];
        if (id === 0) { gridVar[i] = 0; gridPal[i] = 0; continue; }
        const el = LIST[id];
        if (!gridVar[i] && el.varAmt) gridVar[i] = (((rand() * 2 - 1) * el.varAmt) | 0);
        if (el.palette && gridPal[i] >= el.palette.length) gridPal[i] = 0;
        if (elWeatherable[id]) chunkWeather[((i / w) >> 4) * cw + ((i % w) >> 4)] = 1;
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

      return {
        w, h,
        rle: encodeRLE(),
        thumb: thumbCanvas.toDataURL('image/png'),
        savedAt: Date.now()
      };
    }

    function importSnapshot(snap) {
      if (!snap || !snap.rle) return false;
      clear();
      const tokens = snap.rle.split(',');
      const sw = snap.w || w;
      const sh = snap.h || h;
      const yOff = h - sh;
      const xOff = Math.floor((w - sw) * 0.5);

      let idx = 0;
      for (let t = 0; t < tokens.length; t++) {
        const tok = tokens[t];
        const sep = tok.indexOf('x');
        const val = sep === -1 ? (parseInt(tok, 10) || 0) : (parseInt(tok.slice(0, sep), 10) || 0);
        const len = sep === -1 ? 1 : (parseInt(tok.slice(sep + 1), 10) || 1);
        if (val > 0 && val < LIST.length) {
          for (let k = 0; k < len; k++) {
            const p = idx + k;
            const sx = p % sw;
            const sy = (p / sw) | 0;
            const nx = sx + xOff;
            const ny = sy + yOff;
            if (inBounds(nx, ny)) {
              if (val === ID.human_head) {
                gridId[ny * w + nx] = ID.human_head;
                gridPal[ny * w + nx] = randInt(LIST[ID.human_head].palette.length);
                wake(nx, ny);
              } else {
                setCell(nx, ny, val);
              }
            }
          }
        }
        idx += len;
      }
      portalsDirty = true;
      wakeAll();
      return true;
    }

    function capturePngDataUrl() {
      const out = document.createElement('canvas');
      out.width = fxCanvas.width;
      out.height = fxCanvas.height;
      const octx = out.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.drawImage(simCanvas, 0, 0, out.width, out.height);
      octx.imageSmoothingEnabled = true;
      octx.drawImage(fxCanvas, 0, 0, out.width, out.height);
      return out.toDataURL('image/png');
    }

    function getCellOxidation(x, y) {
      if (!inBounds(x, y)) return -1;
      const i = y * w + x;
      const id = gridId[i];
      if (id === ID.copper || id === ID.iron) {
        return Math.min(100, Math.round((gridLife[i] / 255) * 100));
      }
      return -1;
    }

    return {
      CELL_SIZE,
      VIEW_NORMAL,
      VIEW_THERMAL,
      VIEW_NIGHT,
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
      getCellOxidation,
      setCellMeta: (x, y, m) => { if (inBounds(x, y)) { gridMeta[y * w + x] = m; wake(x, y); } },
      getShockwaveCount: () => shockwaves.length,
      getFlyingCount: () => flyingCells.length,
      getGrabHeldCount: () => grabHeld.length,
      isPaused: () => paused,
      setPaused: (v) => { paused = !!v; },
      getViewMode: () => viewMode,
      setViewMode: (m) => { viewMode = m % 3; },
      isZeroG: () => zeroG,
      setZeroG: (v) => { zeroG = !!v; wakeAll(); },
      setMirrorGuide: (v) => { mirrorGuide = !!v; },
      setWelcomeFireflies: (v) => { welcomeFireflies = !!v; },
      setLinePreview: (lp) => { linePreview = lp; }
    };
  }

  return {
    createEngine,
    CELL_SIZE,
    VIEW_NORMAL,
    VIEW_THERMAL,
    VIEW_NIGHT
  };
})();
