/* ==========================================================================
   Dorvim Sandbox — Rich Handcrafted Element & Chemistry Registry
   315+ reactive elements across 11 categories, realistic fluid viscosity,
   buoyancy, pH chemistry, metallurgy, cooking, logic, ecosystems & Almanac
   ========================================================================== */

window.DorvimElements = (function () {
  const CATEGORIES = [
    'terrain',
    'liquids',
    'weather',
    'life',
    'food',
    'building',
    'chemistry',
    'energy',
    'explosives',
    'machines',
    'special'
  ];

  // State constants (numeric for tight simulation loops)
  const STATE = {
    EMPTY: 0,
    SOLID: 1,
    POWDER: 2,
    LIQUID: 3,
    GAS: 4,
    ENERGY: 5,
    CREATURE: 6
  };

  // Numeric pattern codes (zero string comparisons in render loop)
  const PATTERN = {
    NONE: 0,
    BRICK: 1,
    WOOD: 2,
    GLASS: 3,
    METAL: 4,
    TNT: 5,
    WIRE: 6,
    STONE: 7,
    CONCRETE: 8,
    ROD: 9,
    TURBINE: 10,
    PATINA: 11,
    CRYSTAL: 12,
    SCAFFOLD: 13
  };

  const PATTERN_MAP = {
    brick: PATTERN.BRICK,
    wood: PATTERN.WOOD,
    glass: PATTERN.GLASS,
    metal: PATTERN.METAL,
    tnt: PATTERN.TNT,
    wire: PATTERN.WIRE,
    stone: PATTERN.STONE,
    concrete: PATTERN.CONCRETE,
    rod: PATTERN.ROD,
    turbine: PATTERN.TURBINE,
    patina: PATTERN.PATINA,
    crystal: PATTERN.CRYSTAL,
    scaffold: PATTERN.SCAFFOLD
  };

  const list = [];                   // id -> def
  const byKey = Object.create(null); // key -> def
  const ID = Object.create(null);    // key -> numeric id

  function register(def) {
    const id = list.length;
    const elem = Object.assign({
      id,
      key: '',
      cat: 'terrain',
      hidden: false,
      state: STATE.SOLID,
      density: 1.0,
      dispersion: 0,
      viscosity: 0,       // 0 = superfluid/water, 1 = ultra thick (honey/tar/lava)
      surfaceTension: 0,  // 0..1 cohesive bead pull (high on mercury, medium on water)
      tempVisc: false,    // true = gets runnier when hot, stiffer when cold
      buoyant: false,     // true = floats upward in denser liquids
      color: [180, 175, 165],
      palette: null,
      varAmt: 10,
      pattern: null,
      alpha: 1,
      glow: null,
      temp: 22,
      tempHigh: null,
      stateHigh: null,
      tempLow: null,
      stateLow: null,
      flammable: 0,
      burnTemp: 280,
      burnInto: 'ash',
      conduct: 0,
      heatConduct: 0.14,
      acidResist: false,
      blastResist: 0.15,
      radBlock: 0,
      shatterInto: null,
      windFactor: 0,
      edible: false,
      organic: false,
      sound: 'powder',
      reactions: null
    }, def);

    list.push(elem);
    byKey[elem.key] = elem;
    ID[elem.key] = id;
    return elem;
  }

  // 0: Empty space
  register({
    key: 'empty',
    cat: 'special',
    hidden: true,
    state: STATE.EMPTY,
    density: 0,
    color: [17, 16, 19],
    varAmt: 0,
    heatConduct: 0.08,
    acidResist: true
  });

  // =========================================================================
  // 1. TERRAIN / LAND
  // =========================================================================
  register({
    key: 'sand', cat: 'terrain', state: STATE.POWDER, density: 2.1,
    color: [226, 194, 130], varAmt: 16, tempHigh: 1400, stateHigh: 'molten_glass',
    windFactor: 0.62, sound: 'powder',
    reactions: {
      water: { to1: 'wet_sand', to2: 'empty', chance: 0.09 }
    }
  });

  register({
    key: 'wet_sand', cat: 'terrain', hidden: true, state: STATE.POWDER, density: 2.28,
    color: [172, 138, 84], varAmt: 13, tempHigh: 95, stateHigh: 'sand',
    tempLow: -4, stateLow: 'ice', windFactor: 0.16, sound: 'powder'
  });

  register({
    key: 'dirt', cat: 'terrain', state: STATE.POWDER, density: 1.9,
    color: [128, 92, 64], varAmt: 16, tempHigh: 1200, stateHigh: 'rock',
    windFactor: 0.42, sound: 'powder',
    reactions: {
      water: { to1: 'mud', to2: 'empty', chance: 0.12 }
    }
  });

  register({
    key: 'mud', cat: 'terrain', state: STATE.LIQUID, density: 1.75, dispersion: 2, viscosity: 0.68,
    color: [92, 66, 46], varAmt: 12, tempHigh: 105, stateHigh: 'dirt',
    tempLow: -3, stateLow: 'permafrost', windFactor: 0.14, sound: 'liquid'
  });

  register({
    key: 'clay', cat: 'terrain', state: STATE.POWDER, density: 2.0,
    color: [181, 121, 93], varAmt: 11, tempHigh: 420, stateHigh: 'brick',
    windFactor: 0.25, sound: 'solid'
  });

  register({
    key: 'gravel', cat: 'terrain', state: STATE.POWDER, density: 2.45,
    palette: [[134, 132, 127], [114, 111, 108], [150, 145, 136], [98, 97, 94]],
    varAmt: 12, tempHigh: 1250, stateHigh: 'lava', blastResist: 0.35,
    windFactor: 0.22, sound: 'powder'
  });

  register({
    key: 'rock', cat: 'terrain', state: STATE.SOLID, density: 3.0,
    color: [122, 120, 116], varAmt: 14, pattern: 'stone',
    tempHigh: 1150, stateHigh: 'lava', blastResist: 0.58, radBlock: 0.35,
    shatterInto: 'gravel', heatConduct: 0.18, sound: 'solid'
  });

  register({
    key: 'basalt', cat: 'terrain', state: STATE.SOLID, density: 3.15,
    palette: [[64, 66, 74], [54, 56, 62], [74, 76, 84]],
    varAmt: 9, pattern: 'stone', tempHigh: 1220, stateHigh: 'lava',
    blastResist: 0.78, radBlock: 0.5, shatterInto: 'gravel', heatConduct: 0.16, sound: 'solid'
  });

  register({
    key: 'pumice', cat: 'terrain', state: STATE.POWDER, density: 0.62, buoyant: true,
    palette: [[196, 188, 174], [180, 172, 158], [210, 202, 188]],
    varAmt: 12, tempHigh: 1180, stateHigh: 'lava', blastResist: 0.28,
    windFactor: 0.45, sound: 'powder'
  });

  register({
    key: 'snow', cat: 'terrain', state: STATE.POWDER, density: 0.58, buoyant: true,
    color: [236, 242, 248], varAmt: 8, temp: -6, tempHigh: 2, stateHigh: 'water',
    windFactor: 0.92, heatConduct: 0.2, sound: 'powder'
  });

  register({
    key: 'ice', cat: 'terrain', state: STATE.SOLID, density: 0.92,
    color: [158, 214, 236], varAmt: 9, alpha: 0.9, pattern: 'glass',
    temp: -12, tempHigh: 2, stateHigh: 'water', heatConduct: 0.24,
    blastResist: 0.22, shatterInto: 'ice_chunk', sound: 'solid'
  });

  register({
    key: 'ice_chunk', cat: 'terrain', state: STATE.POWDER, density: 0.82, buoyant: true,
    palette: [[172, 224, 244], [194, 236, 250], [150, 208, 234]],
    varAmt: 7, alpha: 0.9, temp: -10, tempHigh: 2, stateHigh: 'water',
    heatConduct: 0.24, windFactor: 0.25, sound: 'solid'
  });

  register({
    key: 'permafrost', cat: 'terrain', state: STATE.SOLID, density: 2.05,
    palette: [[112, 128, 134], [98, 114, 122], [126, 138, 140]],
    varAmt: 10, pattern: 'stone', temp: -18, tempHigh: 4, stateHigh: 'mud',
    heatConduct: 0.22, blastResist: 0.45, shatterInto: 'dirt', sound: 'solid'
  });

  register({
    key: 'moss', cat: 'terrain', state: STATE.SOLID, density: 1.1,
    color: [92, 148, 76], varAmt: 16, flammable: 0.25, burnTemp: 220, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'ash', cat: 'terrain', state: STATE.POWDER, density: 0.72, buoyant: true,
    color: [130, 126, 123], varAmt: 14, windFactor: 0.88, sound: 'powder',
    reactions: {
      water: { to1: 'mud', to2: 'empty', chance: 0.08 }
    }
  });

  register({
    key: 'gold', cat: 'terrain', state: STATE.POWDER, density: 6.0,
    color: [236, 192, 74], varAmt: 14, conduct: 0.96, heatConduct: 0.44,
    tempHigh: 1064, stateHigh: 'molten_gold', acidResist: true, blastResist: 0.55,
    radBlock: 0.65, windFactor: 0.12, sound: 'solid'
  });

  register({
    key: 'silver', cat: 'terrain', state: STATE.POWDER, density: 5.2,
    color: [212, 218, 224], varAmt: 12, conduct: 1.0, heatConduct: 0.48,
    tempHigh: 962, stateHigh: 'molten_metal', acidResist: true, blastResist: 0.5,
    radBlock: 0.5, windFactor: 0.14, sound: 'solid'
  });

  register({
    key: 'limestone', cat: 'terrain', state: STATE.SOLID, density: 2.7,
    palette: [[212, 206, 188], [198, 192, 174], [220, 214, 198]],
    varAmt: 10, pattern: 'stone', tempHigh: 860, stateHigh: 'quicklime',
    blastResist: 0.46, radBlock: 0.3, shatterInto: 'gravel', heatConduct: 0.14, sound: 'solid',
    reactions: {
      acid: { to1: 'co2', to2: 'water', chance: 0.28, sound: 'sizzle' },
      vinegar: { to1: 'co2', to2: 'water', chance: 0.12, sound: 'fizz' }
    }
  });

  register({
    key: 'marble', cat: 'terrain', state: STATE.SOLID, density: 2.9,
    palette: [[236, 234, 228], [224, 222, 218], [198, 198, 202]],
    varAmt: 7, pattern: 'stone', tempHigh: 1350, stateHigh: 'lava',
    blastResist: 0.64, radBlock: 0.35, shatterInto: 'gravel', heatConduct: 0.18, sound: 'solid',
    reactions: {
      acid: { to1: 'co2', to2: 'water', chance: 0.08, sound: 'sizzle' }
    }
  });

  register({
    key: 'granite', cat: 'terrain', state: STATE.SOLID, density: 3.3,
    palette: [[138, 130, 126], [108, 102, 100], [164, 152, 146], [88, 84, 86]],
    varAmt: 10, pattern: 'stone', tempHigh: 1320, stateHigh: 'lava',
    blastResist: 0.76, radBlock: 0.48, shatterInto: 'gravel', heatConduct: 0.2, sound: 'solid'
  });

  register({
    key: 'sandstone', cat: 'terrain', state: STATE.SOLID, density: 2.4,
    palette: [[204, 166, 114], [190, 148, 98], [216, 182, 128]],
    varAmt: 10, pattern: 'brick', tempHigh: 1380, stateHigh: 'molten_glass',
    blastResist: 0.38, shatterInto: 'sand', heatConduct: 0.14, sound: 'solid'
  });

  register({
    key: 'coal', cat: 'terrain', state: STATE.SOLID, density: 1.8,
    color: [42, 42, 46], varAmt: 10, pattern: 'stone',
    flammable: 0.22, burnTemp: 310, burnInto: 'ember',
    blastResist: 0.4, shatterInto: 'charcoal', heatConduct: 0.15, sound: 'solid'
  });

  register({
    key: 'quicksand', cat: 'terrain', state: STATE.LIQUID, density: 1.65, dispersion: 1, viscosity: 0.82,
    color: [198, 168, 112], varAmt: 14, tempHigh: 110, stateHigh: 'sand',
    windFactor: 0.18, sound: 'liquid'
  });

  register({
    key: 'dry_ice', cat: 'terrain', state: STATE.SOLID, density: 1.56,
    color: [222, 236, 246], varAmt: 7, pattern: 'glass', temp: -78,
    tempHigh: -52, stateHigh: 'co2', heatConduct: 0.28,
    glow: { r: 175, g: 224, b: 255, strength: 0.22 },
    blastResist: 0.2, shatterInto: 'co2', sound: 'solid'
  });

  register({
    key: 'amber', cat: 'terrain', state: STATE.SOLID, density: 1.08,
    palette: [[224, 134, 34], [242, 164, 46], [198, 106, 24]],
    varAmt: 8, alpha: 0.86, pattern: 'crystal',
    glow: { r: 248, g: 162, b: 48, strength: 0.24 },
    flammable: 0.25, burnTemp: 290, burnInto: 'fire',
    blastResist: 0.32, shatterInto: 'sand', sound: 'solid'
  });

  register({
    key: 'diamond', cat: 'terrain', state: STATE.SOLID, density: 3.5,
    palette: [[182, 236, 250], [218, 246, 255], [154, 216, 244]],
    varAmt: 6, alpha: 0.84, pattern: 'crystal',
    glow: { r: 192, g: 238, b: 255, strength: 0.34 },
    tempHigh: 3500, stateHigh: 'co2', heatConduct: 0.55,
    acidResist: true, blastResist: 0.96, radBlock: 0.35, sound: 'solid'
  });

  // =========================================================================
  // 2. LIQUIDS (with realistic viscosity, surface tension & buoyancy!)
  // =========================================================================
  register({
    key: 'water', cat: 'liquids', state: STATE.LIQUID, density: 1.0, dispersion: 6,
    viscosity: 0.08, surfaceTension: 0.22,
    color: [58, 152, 208], varAmt: 8, alpha: 0.86, temp: 20,
    tempHigh: 100, stateHigh: 'steam', tempLow: 0, stateLow: 'ice',
    conduct: 0.45, heatConduct: 0.28, radBlock: 0.35, windFactor: 0.68, sound: 'liquid',
    reactions: {
      lava: { to1: 'steam', to2: 'basalt', chance: 0.52, sound: 'sizzle' },
      fire: { to1: 'steam', to2: 'empty', chance: 0.65, sound: 'sizzle' },
      blue_fire: { to1: 'steam', to2: 'empty', chance: 0.55, sound: 'sizzle' },
      purple_fire: { to1: 'steam', to2: 'empty', chance: 0.55, sound: 'sizzle' },
      ember: { to1: 'steam', to2: 'charcoal', chance: 0.45, sound: 'sizzle' },
      salt: { to1: 'salt_water', to2: 'empty', chance: 0.3 },
      flour: { to1: 'dough', to2: 'empty', chance: 0.24 },
      cement: { to1: 'wet_concrete', to2: 'wet_concrete', chance: 0.32 },
      iron: { to1: 'water', to2: 'rust', chance: 0.004 },
      sponge: { to1: 'empty', to2: 'wet_sponge', chance: 0.35 }
    }
  });

  register({
    key: 'salt_water', cat: 'liquids', state: STATE.LIQUID, density: 1.08, dispersion: 6,
    viscosity: 0.1, surfaceTension: 0.22,
    color: [48, 138, 184], varAmt: 9, alpha: 0.88, temp: 18,
    tempHigh: 104, stateHigh: 'steam', tempLow: -12, stateLow: 'ice',
    conduct: 0.74, heatConduct: 0.26, radBlock: 0.35, windFactor: 0.64, sound: 'liquid',
    reactions: {
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.52, sound: 'sizzle' },
      fire: { to1: 'steam', to2: 'empty', chance: 0.6, sound: 'sizzle' },
      iron: { to1: 'salt_water', to2: 'rust', chance: 0.012 }
    }
  });

  register({
    key: 'heavy_water', cat: 'liquids', state: STATE.LIQUID, density: 1.14, dispersion: 5,
    viscosity: 0.12, surfaceTension: 0.22,
    color: [46, 130, 212], varAmt: 8, alpha: 0.88, temp: 22,
    tempHigh: 132, stateHigh: 'steam', tempLow: 4, stateLow: 'ice',
    conduct: 0.4, heatConduct: 0.38, radBlock: 0.45, windFactor: 0.58, sound: 'liquid',
    reactions: {
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.5, sound: 'sizzle' },
      fire: { to1: 'steam', to2: 'empty', chance: 0.65, sound: 'sizzle' }
    }
  });

  register({
    key: 'coolant', cat: 'liquids', state: STATE.LIQUID, density: 1.16, dispersion: 5,
    viscosity: 0.14, surfaceTension: 0.2,
    color: [52, 198, 192], varAmt: 8, alpha: 0.9, temp: 10,
    tempHigh: 290, stateHigh: 'steam', tempLow: -45, stateLow: 'ice',
    glow: { r: 78, g: 218, b: 214, strength: 0.24 },
    conduct: 0.15, heatConduct: 0.52, radBlock: 0.4, windFactor: 0.5, sound: 'liquid',
    reactions: {
      fire: { to1: 'coolant', to2: 'empty', chance: 0.7, sound: 'sizzle' },
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.6, sound: 'sizzle' }
    }
  });

  register({
    key: 'oil', cat: 'liquids', state: STATE.LIQUID, density: 0.78, dispersion: 5,
    viscosity: 0.26, tempVisc: true,
    color: [68, 54, 42], varAmt: 8, alpha: 0.94, flammable: 0.65, burnTemp: 170,
    burnInto: 'smoke', heatConduct: 0.14, windFactor: 0.52, sound: 'liquid',
    reactions: {
      lye: { to1: 'soap', to2: 'soap', chance: 0.26 }
    }
  });

  register({
    key: 'gasoline', cat: 'liquids', state: STATE.LIQUID, density: 0.71, dispersion: 7,
    viscosity: 0.04,
    color: [204, 174, 86], varAmt: 8, alpha: 0.82, flammable: 0.96, burnTemp: 95,
    burnInto: 'fire', heatConduct: 0.14, windFactor: 0.78, sound: 'liquid'
  });

  register({
    key: 'alcohol', cat: 'liquids', state: STATE.LIQUID, density: 0.79, dispersion: 7,
    viscosity: 0.06,
    color: [198, 224, 238], varAmt: 6, alpha: 0.72, flammable: 0.88, burnTemp: 110,
    burnInto: 'blue_fire', tempHigh: 82, stateHigh: 'methane',
    heatConduct: 0.16, windFactor: 0.76, sound: 'liquid',
    reactions: {
      virus: { to1: 'alcohol', to2: 'empty', chance: 0.78 },
      bacteria: { to1: 'alcohol', to2: 'empty', chance: 0.85 },
      mold: { to1: 'alcohol', to2: 'empty', chance: 0.75 }
    }
  });

  register({
    key: 'lava', cat: 'liquids', state: STATE.LIQUID, density: 2.8, dispersion: 2,
    viscosity: 0.78, tempVisc: true,
    palette: [[235, 92, 34], [248, 128, 38], [218, 66, 26]],
    varAmt: 14, temp: 1280, tempLow: 680, stateLow: 'basalt',
    glow: { r: 255, g: 112, b: 36, strength: 0.88 },
    heatConduct: 0.34, acidResist: true, windFactor: 0.12, sound: 'liquid',
    reactions: {
      water: { to1: 'basalt', to2: 'steam', chance: 0.55, sound: 'sizzle' },
      ice: { to1: 'rock', to2: 'steam', chance: 0.5, sound: 'sizzle' },
      snow: { to1: 'pumice', to2: 'steam', chance: 0.55, sound: 'sizzle' },
      sand: { to1: 'lava', to2: 'molten_glass', chance: 0.12 }
    }
  });

  register({
    key: 'acid', cat: 'liquids', state: STATE.LIQUID, density: 1.15, dispersion: 5,
    viscosity: 0.12,
    color: [148, 226, 68], varAmt: 12, alpha: 0.9,
    glow: { r: 152, g: 232, b: 74, strength: 0.34 },
    acidResist: true, conduct: 0.52, windFactor: 0.55, sound: 'liquid',
    reactions: {
      bleach: { to1: 'chlorine', to2: 'chlorine', chance: 0.35, sound: 'sizzle' },
      lye: { to1: 'salt_water', to2: 'steam', chance: 0.42, sound: 'sizzle' },
      ammonia: { to1: 'salt_water', to2: 'mist', chance: 0.35, sound: 'sizzle' },
      baking_soda: { to1: 'foam', to2: 'co2', chance: 0.55, sound: 'fizz' },
      zinc: { to1: 'salt_water', to2: 'hydrogen', chance: 0.25, sound: 'fizz' }
    }
  });

  register({
    key: 'mercury', cat: 'liquids', state: STATE.LIQUID, density: 13.6, dispersion: 4,
    viscosity: 0.14, surfaceTension: 0.85,
    color: [192, 202, 216], varAmt: 6, alpha: 0.98, temp: 20,
    tempLow: -39, stateLow: 'iron', tempHigh: 357, stateHigh: 'poison_gas',
    conduct: 0.95, heatConduct: 0.36, acidResist: true, radBlock: 0.65,
    windFactor: 0.06, sound: 'liquid'
  });

  register({
    key: 'tar', cat: 'liquids', state: STATE.LIQUID, density: 1.32, dispersion: 1,
    viscosity: 0.9, tempVisc: true,
    color: [34, 30, 34], varAmt: 6, alpha: 0.98, flammable: 0.32, burnTemp: 230,
    burnInto: 'smoke', windFactor: 0.06, sound: 'liquid'
  });

  register({
    key: 'honey', cat: 'liquids', state: STATE.LIQUID, density: 1.42, dispersion: 2,
    viscosity: 0.76, tempVisc: true,
    color: [228, 162, 40], varAmt: 9, alpha: 0.92,
    tempHigh: 155, stateHigh: 'caramel', edible: true, organic: true,
    windFactor: 0.1, sound: 'liquid'
  });

  register({
    key: 'slime', cat: 'liquids', state: STATE.LIQUID, density: 0.94, dispersion: 2,
    viscosity: 0.66, surfaceTension: 0.35,
    color: [108, 204, 122], varAmt: 10, alpha: 0.86,
    tempHigh: 130, stateHigh: 'steam', windFactor: 0.22, sound: 'liquid'
  });

  register({
    key: 'oobleck', cat: 'liquids', state: STATE.LIQUID, density: 1.48, dispersion: 4,
    viscosity: 0.25,
    palette: [[236, 232, 214], [224, 220, 204], [244, 240, 224]],
    varAmt: 6, alpha: 0.96, tempHigh: 145, stateHigh: 'flour',
    windFactor: 0.18, sound: 'liquid'
  });

  register({
    key: 'soap', cat: 'liquids', state: STATE.LIQUID, density: 0.98, dispersion: 4,
    viscosity: 0.32,
    color: [194, 222, 228], varAmt: 10, alpha: 0.84, windFactor: 0.62, sound: 'liquid',
    reactions: {
      water: { to1: 'foam', to2: 'water', chance: 0.025 }
    }
  });

  register({
    key: 'foam', cat: 'liquids', state: STATE.POWDER, density: 0.28, buoyant: true,
    palette: [[246, 248, 252], [234, 242, 248], [252, 252, 255]],
    varAmt: 6, alpha: 0.9, windFactor: 1.05, sound: 'gas',
    reactions: {
      fire: { to1: 'steam', to2: 'empty', chance: 0.85, sound: 'sizzle' },
      blue_fire: { to1: 'steam', to2: 'empty', chance: 0.8, sound: 'sizzle' },
      purple_fire: { to1: 'steam', to2: 'empty', chance: 0.8, sound: 'sizzle' },
      ember: { to1: 'mist', to2: 'charcoal', chance: 0.65, sound: 'sizzle' }
    }
  });

  register({
    key: 'sap', cat: 'liquids', state: STATE.LIQUID, density: 1.32, dispersion: 1,
    viscosity: 0.82, tempVisc: true,
    color: [212, 134, 44], varAmt: 10, alpha: 0.92,
    tempHigh: 180, stateHigh: 'amber', organic: true, windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'primordial_soup', cat: 'liquids', state: STATE.LIQUID, density: 1.06, dispersion: 5,
    viscosity: 0.16,
    palette: [[86, 152, 128], [114, 142, 166], [96, 164, 118]],
    varAmt: 10, alpha: 0.88,
    glow: { r: 104, g: 212, b: 168, strength: 0.22 },
    conduct: 0.62, organic: true, windFactor: 0.55, sound: 'liquid'
  });

  register({
    key: 'milk', cat: 'liquids', state: STATE.LIQUID, density: 1.03, dispersion: 5,
    viscosity: 0.14,
    color: [242, 236, 224], varAmt: 5, tempHigh: 105, stateHigh: 'steam',
    tempLow: -2, stateLow: 'ice', edible: true, organic: true,
    windFactor: 0.56, sound: 'liquid',
    reactions: {
      flour: { to1: 'batter', to2: 'empty', chance: 0.25 },
      vinegar: { to1: 'cheese', to2: 'water', chance: 0.18 },
      fire: { to1: 'steam', to2: 'empty', chance: 0.55, sound: 'sizzle' }
    }
  });

  register({
    key: 'juice', cat: 'liquids', state: STATE.LIQUID, density: 1.04, dispersion: 5,
    viscosity: 0.14,
    color: [198, 68, 94], varAmt: 10, alpha: 0.9, tempHigh: 105, stateHigh: 'steam',
    tempLow: -3, stateLow: 'ice', edible: true, organic: true,
    windFactor: 0.58, sound: 'liquid',
    reactions: {
      sugar: { to1: 'jam', to2: 'empty', chance: 0.16 },
      yeast: { to1: 'wine', to2: 'co2', chance: 0.18 }
    }
  });

  register({
    key: 'ink', cat: 'liquids', state: STATE.LIQUID, density: 1.04, dispersion: 5,
    viscosity: 0.16,
    color: [32, 34, 62], varAmt: 8, alpha: 0.95, tempHigh: 105, stateHigh: 'smoke',
    windFactor: 0.55, sound: 'liquid',
    reactions: {
      water: { to1: 'ink', to2: 'ink', chance: 0.05 }
    }
  });

  register({
    key: 'glue', cat: 'liquids', state: STATE.LIQUID, density: 1.24, dispersion: 1,
    viscosity: 0.78,
    color: [236, 230, 206], varAmt: 6, alpha: 0.92,
    flammable: 0.25, burnTemp: 240, burnInto: 'smoke', windFactor: 0.1, sound: 'liquid'
  });

  register({
    key: 'liquid_nitrogen', cat: 'liquids', state: STATE.LIQUID, density: 0.84, dispersion: 7,
    viscosity: 0.04,
    color: [164, 226, 248], varAmt: 10, alpha: 0.85, temp: -195,
    tempHigh: -110, stateHigh: 'mist', heatConduct: 0.42,
    glow: { r: 150, g: 220, b: 255, strength: 0.28 }, windFactor: 0.72, sound: 'liquid'
  });

  register({
    key: 'liquid_oxygen', cat: 'liquids', state: STATE.LIQUID, density: 1.14, dispersion: 6,
    viscosity: 0.05,
    color: [122, 196, 248], varAmt: 9, alpha: 0.84, temp: -183,
    tempHigh: -90, stateHigh: 'oxygen', heatConduct: 0.36,
    glow: { r: 112, g: 196, b: 255, strength: 0.32 }, windFactor: 0.68, sound: 'liquid'
  });

  register({
    key: 'liquid_helium', cat: 'liquids', state: STATE.LIQUID, density: 0.15, dispersion: 9,
    viscosity: 0.0, surfaceTension: 0,
    color: [212, 238, 255], varAmt: 5, alpha: 0.72, temp: -269,
    tempHigh: -220, stateHigh: 'helium', heatConduct: 0.65,
    glow: { r: 196, g: 232, b: 255, strength: 0.34 }, windFactor: 0.85, sound: 'liquid'
  });

  register({
    key: 'molten_glass', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 2.35, dispersion: 1,
    viscosity: 0.84, tempVisc: true,
    color: [244, 152, 68], varAmt: 12, temp: 1420, tempLow: 820, stateLow: 'glass',
    glow: { r: 255, g: 158, b: 68, strength: 0.72 }, heatConduct: 0.28, acidResist: true,
    windFactor: 0.1, sound: 'liquid'
  });

  register({
    key: 'molten_metal', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 5.5, dispersion: 3,
    viscosity: 0.42, tempVisc: true,
    color: [252, 168, 66], varAmt: 14, temp: 1350, tempLow: 760, stateLow: 'iron',
    glow: { r: 255, g: 170, b: 70, strength: 0.78 }, conduct: 0.9, heatConduct: 0.4,
    windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'molten_copper', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 7.4, dispersion: 3,
    viscosity: 0.38, tempVisc: true,
    color: [252, 148, 72], varAmt: 12, temp: 1120, tempLow: 820, stateLow: 'copper',
    glow: { r: 255, g: 146, b: 64, strength: 0.72 }, conduct: 0.92, heatConduct: 0.44,
    windFactor: 0.08, sound: 'liquid',
    reactions: {
      tin: { to1: 'molten_bronze', to2: 'molten_bronze', chance: 0.45 },
      zinc: { to1: 'molten_brass', to2: 'molten_brass', chance: 0.45 }
    }
  });

  register({
    key: 'molten_gold', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 8.5, dispersion: 3,
    viscosity: 0.36, tempVisc: true,
    color: [255, 212, 82], varAmt: 10, temp: 1100, tempLow: 820, stateLow: 'gold',
    glow: { r: 255, g: 206, b: 78, strength: 0.72 }, conduct: 0.94, heatConduct: 0.44,
    acidResist: true, windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'molten_bronze', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 7.2, dispersion: 3,
    viscosity: 0.4,
    color: [246, 166, 78], varAmt: 10, temp: 1050, tempLow: 740, stateLow: 'bronze',
    glow: { r: 248, g: 162, b: 72, strength: 0.68 }, conduct: 0.85, heatConduct: 0.38,
    windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'molten_brass', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 7.0, dispersion: 3,
    viscosity: 0.4,
    color: [252, 198, 76], varAmt: 10, temp: 1020, tempLow: 720, stateLow: 'brass',
    glow: { r: 252, g: 196, b: 74, strength: 0.68 }, conduct: 0.88, heatConduct: 0.4,
    windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'molten_plastic', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 1.1, dispersion: 1,
    viscosity: 0.78, tempVisc: true,
    color: [212, 114, 152], varAmt: 10, temp: 190, tempLow: 115, stateLow: 'plastic',
    flammable: 0.55, burnTemp: 290, burnInto: 'poison_gas', windFactor: 0.14, sound: 'liquid'
  });

  register({
    key: 'molten_gallium', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 6.1, dispersion: 5,
    viscosity: 0.16, surfaceTension: 0.72,
    color: [182, 204, 224], varAmt: 6, temp: 34, tempLow: 26, stateLow: 'gallium',
    conduct: 0.9, heatConduct: 0.38, windFactor: 0.1, sound: 'liquid',
    reactions: {
      aluminum: { to1: 'molten_gallium', to2: 'ash', chance: 0.08 }
    }
  });

  // =========================================================================
  // 3. WEATHER & GASES
  // =========================================================================
  register({
    key: 'cloud', cat: 'weather', state: STATE.GAS, density: -0.05,
    color: [228, 230, 234], varAmt: 10, alpha: 0.88, temp: 14,
    tempLow: -4, stateLow: 'snow_cloud', windFactor: 1.0, sound: 'gas'
  });

  register({
    key: 'rain_cloud', cat: 'weather', state: STATE.GAS, density: -0.05,
    color: [148, 164, 182], varAmt: 12, alpha: 0.92, temp: 10,
    tempLow: -4, stateLow: 'snow_cloud', windFactor: 0.95, sound: 'gas'
  });

  register({
    key: 'storm_cloud', cat: 'weather', state: STATE.GAS, density: -0.05,
    color: [84, 94, 114], varAmt: 12, alpha: 0.94, temp: 8,
    windFactor: 0.9, sound: 'gas'
  });

  register({
    key: 'snow_cloud', cat: 'weather', state: STATE.GAS, density: -0.05,
    color: [210, 226, 240], varAmt: 9, alpha: 0.9, temp: -10,
    tempHigh: 18, stateHigh: 'rain_cloud', windFactor: 0.95, sound: 'gas'
  });

  register({
    key: 'acid_cloud', cat: 'weather', state: STATE.GAS, density: -0.05,
    color: [112, 138, 92], varAmt: 12, alpha: 0.92, temp: 16,
    glow: { r: 140, g: 210, b: 82, strength: 0.18 }, windFactor: 0.92, sound: 'gas'
  });

  register({
    key: 'ash_cloud', cat: 'weather', state: STATE.GAS, density: -0.06,
    color: [78, 72, 70], varAmt: 14, alpha: 0.92, temp: 145,
    windFactor: 0.92, sound: 'gas'
  });

  register({
    key: 'hail_cloud', cat: 'weather', state: STATE.GAS, density: -0.05,
    color: [116, 136, 158], varAmt: 11, alpha: 0.93, temp: -14,
    windFactor: 0.9, sound: 'gas'
  });

  register({
    key: 'steam', cat: 'weather', state: STATE.GAS, density: -0.48,
    color: [224, 234, 244], varAmt: 10, alpha: 0.72, temp: 148,
    tempLow: 36, stateLow: 'water', heatConduct: 0.014, windFactor: 1.15, sound: 'gas'
  });

  register({
    key: 'smoke', cat: 'weather', state: STATE.GAS, density: -0.35,
    color: [88, 86, 86], varAmt: 12, alpha: 0.68, temp: 75,
    windFactor: 1.1, sound: 'gas'
  });

  register({
    key: 'mist', cat: 'weather', state: STATE.GAS, density: -0.08,
    color: [198, 216, 228], varAmt: 8, alpha: 0.48, temp: 8,
    windFactor: 1.05, sound: 'gas'
  });

  register({
    key: 'fog', cat: 'weather', state: STATE.GAS, density: 0.16,
    color: [194, 206, 216], varAmt: 8, alpha: 0.42, temp: 10,
    tempHigh: 34, stateHigh: 'empty', windFactor: 0.9, sound: 'gas'
  });

  register({
    key: 'bubble', cat: 'weather', state: STATE.GAS, density: -0.18,
    palette: [[182, 232, 246], [228, 198, 242], [198, 244, 222]],
    varAmt: 6, alpha: 0.74, windFactor: 1.25, sound: 'gas'
  });

  register({
    key: 'balloon', cat: 'weather', state: STATE.GAS, density: -0.32,
    palette: [[236, 108, 118], [244, 194, 88], [116, 188, 232], [192, 138, 224], [126, 206, 148]],
    varAmt: 6, windFactor: 1.18, flammable: 0.9, burnTemp: 110, burnInto: 'empty', sound: 'gas'
  });

  register({
    key: 'oxygen', cat: 'weather', state: STATE.GAS, density: -0.04,
    color: [164, 214, 244], varAmt: 6, alpha: 0.36, temp: 20,
    tempLow: -183, stateLow: 'liquid_oxygen', windFactor: 1.1, sound: 'gas'
  });

  register({
    key: 'methane', cat: 'weather', state: STATE.GAS, density: -0.4,
    color: [176, 194, 118], varAmt: 10, alpha: 0.56,
    flammable: 0.95, burnTemp: 140, burnInto: 'fire', windFactor: 1.05, sound: 'gas'
  });

  register({
    key: 'propane', cat: 'weather', state: STATE.GAS, density: 0.38,
    color: [204, 182, 144], varAmt: 8, alpha: 0.48,
    flammable: 0.96, burnTemp: 135, burnInto: 'blue_fire', windFactor: 0.92, sound: 'gas'
  });

  register({
    key: 'hydrogen', cat: 'weather', state: STATE.GAS, density: -0.78,
    color: [212, 186, 242], varAmt: 8, alpha: 0.46,
    flammable: 1.0, burnTemp: 120, burnInto: 'blue_fire', windFactor: 1.28, sound: 'gas'
  });

  register({
    key: 'helium', cat: 'weather', state: STATE.GAS, density: -0.72,
    color: [228, 238, 248], varAmt: 6, alpha: 0.42,
    tempLow: -265, stateLow: 'liquid_helium', windFactor: 1.3, sound: 'gas'
  });

  register({
    key: 'neon_gas', cat: 'weather', state: STATE.GAS, density: -0.02,
    color: [178, 128, 142], varAmt: 5, alpha: 0.45, conduct: 0.9,
    windFactor: 0.9, sound: 'gas'
  });

  register({
    key: 'co2', cat: 'weather', state: STATE.GAS, density: 0.42,
    color: [158, 168, 178], varAmt: 8, alpha: 0.46, temp: 16,
    tempLow: -78, stateLow: 'dry_ice', windFactor: 0.95, sound: 'gas',
    reactions: {
      fire: { to1: 'co2', to2: 'empty', chance: 0.72 },
      blue_fire: { to1: 'co2', to2: 'empty', chance: 0.65 },
      purple_fire: { to1: 'co2', to2: 'empty', chance: 0.65 },
      ember: { to1: 'co2', to2: 'charcoal', chance: 0.5 }
    }
  });

  register({
    key: 'chlorine', cat: 'weather', state: STATE.GAS, density: 0.48,
    color: [194, 212, 92], varAmt: 11, alpha: 0.64, temp: 22,
    glow: { r: 192, g: 214, b: 86, strength: 0.16 }, windFactor: 0.92, sound: 'gas',
    reactions: {
      iron: { to1: 'chlorine', to2: 'rust', chance: 0.045 },
      copper: { to1: 'chlorine', to2: 'oxidized_copper', chance: 0.055 }
    }
  });

  register({
    key: 'poison_gas', cat: 'weather', state: STATE.GAS, density: -0.22,
    color: [148, 178, 92], varAmt: 12, alpha: 0.62, windFactor: 1.0, sound: 'gas'
  });

  register({
    key: 'rainbow', cat: 'weather', state: STATE.GAS, density: -0.06,
    palette: [
      [238, 122, 126], [244, 176, 108], [244, 224, 124],
      [134, 212, 152], [122, 188, 234], [184, 146, 226]
    ],
    varAmt: 5, alpha: 0.74,
    glow: { r: 235, g: 220, b: 255, strength: 0.28 },
    windFactor: 0.8, sound: 'gas'
  });

  register({
    key: 'aurora', cat: 'weather', state: STATE.GAS, density: -0.1,
    palette: [[92, 236, 182], [108, 212, 246], [164, 134, 248], [134, 244, 162]],
    varAmt: 6, alpha: 0.72,
    glow: { r: 112, g: 242, b: 204, strength: 0.62 },
    windFactor: 0.85, sound: 'gas'
  });

  register({
    key: 'tornado', cat: 'weather', state: STATE.GAS, density: 0.1,
    palette: [[172, 184, 198], [148, 162, 176], [202, 214, 224]],
    varAmt: 10, alpha: 0.78,
    glow: { r: 196, g: 218, b: 234, strength: 0.22 },
    windFactor: 0.4, sound: 'wind'
  });

  // =========================================================================
  // 4. LIFE & ECOSYSTEM
  // =========================================================================
  register({
    key: 'seed', cat: 'life', state: STATE.POWDER, density: 1.4,
    color: [188, 156, 98], varAmt: 12, flammable: 0.4, burnInto: 'ash',
    organic: true, edible: true, windFactor: 0.55, sound: 'powder'
  });

  register({
    key: 'sapling', cat: 'life', state: STATE.POWDER, density: 1.4,
    color: [122, 174, 88], varAmt: 10, flammable: 0.4, burnInto: 'ash',
    organic: true, windFactor: 0.35, sound: 'powder'
  });

  register({
    key: 'grass', cat: 'life', state: STATE.SOLID, density: 1.1,
    palette: [[98, 166, 84], [116, 178, 88], [82, 148, 76]],
    varAmt: 12, flammable: 0.55, burnTemp: 200, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'flower', cat: 'life', state: STATE.SOLID, density: 1.0,
    palette: [
      [234, 118, 136], [242, 198, 86], [192, 142, 224],
      [242, 148, 92], [244, 234, 206]
    ],
    varAmt: 8, flammable: 0.6, burnTemp: 190, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'sunflower', cat: 'life', state: STATE.SOLID, density: 1.05,
    palette: [[246, 204, 58], [238, 186, 42], [118, 84, 48]],
    varAmt: 7, flammable: 0.52, burnTemp: 200, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'wheat', cat: 'life', state: STATE.SOLID, density: 1.05,
    palette: [[224, 192, 92], [212, 176, 78], [236, 206, 108]],
    varAmt: 9, flammable: 0.64, burnTemp: 190, burnInto: 'ash',
    shatterInto: 'flour', organic: true, edible: true, sound: 'powder'
  });

  register({
    key: 'carnivorous_plant', cat: 'life', state: STATE.SOLID, density: 1.15,
    palette: [[96, 164, 72], [202, 74, 86], [84, 146, 66]],
    varAmt: 8, flammable: 0.42, burnTemp: 210, burnInto: 'ash',
    organic: true, sound: 'solid'
  });

  register({
    key: 'petal', cat: 'life', state: STATE.POWDER, density: 0.3, buoyant: true,
    palette: [[242, 152, 168], [248, 212, 128], [214, 174, 236], [246, 174, 126]],
    varAmt: 6, flammable: 0.6, burnInto: 'ash', organic: true,
    windFactor: 1.25, sound: 'gas'
  });

  register({
    key: 'pollen', cat: 'life', state: STATE.POWDER, density: 0.26, buoyant: true,
    color: [246, 216, 102], varAmt: 10, flammable: 0.72, burnTemp: 185,
    burnInto: 'fire', organic: true, windFactor: 1.3, sound: 'gas'
  });

  register({
    key: 'feather', cat: 'life', state: STATE.POWDER, density: 0.2, buoyant: true,
    palette: [[244, 240, 232], [232, 226, 216], [218, 210, 198]],
    varAmt: 5, flammable: 0.75, burnTemp: 180, burnInto: 'ash',
    organic: true, windFactor: 1.45, sound: 'gas'
  });

  register({
    key: 'sawdust', cat: 'life', state: STATE.POWDER, density: 0.55, buoyant: true,
    color: [198, 156, 102], varAmt: 12, flammable: 0.85, burnTemp: 175,
    burnInto: 'fire', organic: true, windFactor: 1.05, sound: 'powder'
  });

  register({
    key: 'vine', cat: 'life', state: STATE.SOLID, density: 1.0,
    color: [74, 134, 72], varAmt: 12, flammable: 0.5, burnTemp: 210, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'bamboo', cat: 'life', state: STATE.SOLID, density: 1.15,
    palette: [[112, 174, 78], [94, 156, 68], [134, 186, 92]],
    varAmt: 8, pattern: 'wood', flammable: 0.35, burnTemp: 260, burnInto: 'ember',
    organic: true, sound: 'solid'
  });

  register({
    key: 'cactus', cat: 'life', state: STATE.SOLID, density: 1.25,
    color: [86, 154, 92], varAmt: 11, flammable: 0.3, burnTemp: 250, burnInto: 'ash',
    organic: true, sound: 'solid'
  });

  register({
    key: 'mushroom', cat: 'life', state: STATE.SOLID, density: 1.05,
    palette: [[212, 108, 88], [228, 208, 178], [196, 132, 86]],
    varAmt: 10, flammable: 0.35, burnInto: 'ash', organic: true, edible: true, sound: 'powder'
  });

  register({
    key: 'spore', cat: 'life', hidden: true, state: STATE.GAS, density: -0.04,
    color: [212, 196, 148], varAmt: 10, windFactor: 1.05, organic: true, sound: 'gas'
  });

  register({
    key: 'mold', cat: 'life', state: STATE.SOLID, density: 0.9,
    palette: [[104, 128, 92], [122, 138, 102], [84, 108, 78]],
    varAmt: 12, flammable: 0.45, burnTemp: 185, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'algae', cat: 'life', state: STATE.LIQUID, density: 0.96, dispersion: 1, viscosity: 0.6,
    color: [66, 148, 96], varAmt: 12, organic: true, edible: true,
    windFactor: 0.25, sound: 'liquid'
  });

  register({
    key: 'kelp', cat: 'life', state: STATE.SOLID, density: 1.02,
    palette: [[48, 126, 86], [58, 142, 92], [38, 108, 76]],
    varAmt: 10, organic: true, edible: true, sound: 'liquid'
  });

  register({
    key: 'coral', cat: 'life', state: STATE.SOLID, density: 2.1,
    palette: [[236, 116, 122], [244, 156, 98], [198, 118, 212], [96, 198, 186]],
    varAmt: 10, blastResist: 0.35, shatterInto: 'sand', organic: true, sound: 'solid'
  });

  register({
    key: 'wood', cat: 'life', state: STATE.SOLID, density: 1.4,
    color: [142, 98, 62], varAmt: 10, pattern: 'wood',
    flammable: 0.24, burnTemp: 290, burnInto: 'ember',
    heatConduct: 0.08, blastResist: 0.34, shatterInto: 'sawdust', organic: true, sound: 'solid'
  });

  register({
    key: 'leaf', cat: 'life', state: STATE.SOLID, density: 0.85,
    palette: [[88, 154, 76], [108, 170, 82], [74, 138, 68], [126, 176, 86]],
    varAmt: 11, flammable: 0.55, burnTemp: 195, burnInto: 'ash',
    shatterInto: 'petal', organic: true, sound: 'powder'
  });

  register({
    key: 'web', cat: 'life', state: STATE.SOLID, density: 0.3,
    color: [226, 230, 236], varAmt: 6, alpha: 0.65,
    flammable: 0.85, burnTemp: 150, burnInto: 'empty', organic: true, sound: 'gas'
  });

  register({
    key: 'human', cat: 'life', state: STATE.CREATURE, density: 1.3,
    palette: [[204, 102, 88], [94, 154, 186], [218, 168, 78], [134, 168, 108], [164, 122, 184]],
    varAmt: 6, flammable: 0.18, burnTemp: 160, burnInto: 'ash',
    organic: true, sound: 'solid'
  });

  register({
    key: 'human_head', cat: 'life', hidden: true, state: STATE.CREATURE, density: 1.3,
    palette: [[238, 198, 164], [216, 172, 134], [174, 124, 92], [244, 212, 184]],
    varAmt: 4, flammable: 0.18, burnTemp: 160, burnInto: 'ash',
    organic: true, sound: 'solid'
  });

  register({
    key: 'cat', cat: 'life', state: STATE.CREATURE, density: 1.2,
    palette: [[228, 148, 76], [96, 94, 102], [238, 228, 212], [68, 62, 66]],
    varAmt: 6, organic: true, sound: 'solid'
  });

  register({
    key: 'mouse', cat: 'life', state: STATE.CREATURE, density: 0.9,
    palette: [[164, 156, 152], [186, 178, 172], [134, 126, 122]],
    varAmt: 6, organic: true, sound: 'powder'
  });

  register({
    key: 'chicken', cat: 'life', state: STATE.CREATURE, density: 0.95,
    palette: [[242, 236, 224], [218, 152, 92], [232, 224, 206]],
    varAmt: 6, organic: true, sound: 'powder'
  });

  register({
    key: 'bird', cat: 'life', state: STATE.CREATURE, density: 0.22,
    palette: [[224, 114, 96], [116, 184, 222], [240, 196, 86], [234, 224, 206]],
    varAmt: 6, organic: true, windFactor: 0.65, sound: 'gas'
  });

  register({
    key: 'butterfly', cat: 'life', state: STATE.CREATURE, density: 0.16,
    palette: [[246, 154, 78], [134, 196, 248], [242, 132, 198], [248, 224, 98]],
    varAmt: 6, organic: true, windFactor: 0.9, sound: 'gas'
  });

  register({
    key: 'duck', cat: 'life', state: STATE.CREATURE, density: 0.75, buoyant: true,
    palette: [[244, 204, 76], [238, 192, 64], [246, 232, 192]],
    varAmt: 6, organic: true, sound: 'liquid'
  });

  register({
    key: 'frog', cat: 'life', state: STATE.CREATURE, density: 1.05,
    palette: [[112, 186, 94], [94, 168, 86], [134, 196, 102]],
    varAmt: 8, organic: true, sound: 'liquid'
  });

  register({
    key: 'turtle', cat: 'life', state: STATE.CREATURE, density: 1.4,
    palette: [[86, 134, 82], [104, 146, 88], [76, 118, 76]],
    varAmt: 7, blastResist: 0.4, organic: true, sound: 'solid'
  });

  register({
    key: 'crab', cat: 'life', state: STATE.CREATURE, density: 1.35,
    palette: [[222, 98, 76], [234, 118, 82]],
    varAmt: 8, organic: true, sound: 'solid'
  });

  register({
    key: 'fish', cat: 'life', state: STATE.CREATURE, density: 1.0,
    palette: [[238, 134, 72], [244, 188, 82], [228, 98, 98], [116, 196, 212]],
    varAmt: 6, organic: true, sound: 'liquid'
  });

  register({
    key: 'shark', cat: 'life', state: STATE.CREATURE, density: 1.05,
    palette: [[108, 126, 142], [92, 112, 128], [124, 142, 158]],
    varAmt: 6, organic: true, sound: 'liquid'
  });

  register({
    key: 'jellyfish', cat: 'life', state: STATE.CREATURE, density: 0.98,
    palette: [[226, 138, 246], [134, 224, 248], [248, 164, 214]],
    varAmt: 6, alpha: 0.85,
    glow: { r: 214, g: 146, b: 255, strength: 0.56 },
    organic: true, sound: 'liquid'
  });

  register({
    key: 'bee', cat: 'life', state: STATE.CREATURE, density: 0.2,
    palette: [[242, 196, 58], [230, 176, 48]],
    varAmt: 6, organic: true, windFactor: 0.55, sound: 'gas'
  });

  register({
    key: 'ant', cat: 'life', state: STATE.CREATURE, density: 1.1,
    color: [78, 52, 46], varAmt: 8, organic: true, sound: 'powder'
  });

  register({
    key: 'termite', cat: 'life', state: STATE.CREATURE, density: 1.05,
    color: [188, 142, 94], varAmt: 8, organic: true, sound: 'powder'
  });

  register({
    key: 'spider', cat: 'life', state: STATE.CREATURE, density: 0.9,
    color: [56, 48, 62], varAmt: 7, organic: true, sound: 'powder'
  });

  register({
    key: 'snail', cat: 'life', state: STATE.CREATURE, density: 1.2,
    palette: [[182, 146, 108], [164, 128, 96], [198, 162, 122]],
    varAmt: 7, organic: true, sound: 'liquid'
  });

  register({
    key: 'slug', cat: 'life', state: STATE.CREATURE, density: 1.1,
    palette: [[148, 146, 92], [128, 126, 78]],
    varAmt: 8, organic: true, sound: 'liquid',
    reactions: {
      salt: { to1: 'slime', to2: 'salt', chance: 0.72, sound: 'fizz' }
    }
  });

  register({
    key: 'firefly', cat: 'life', state: STATE.CREATURE, density: 0.15,
    color: [248, 232, 122], varAmt: 8,
    glow: { r: 252, g: 224, b: 96, strength: 0.78 },
    organic: true, windFactor: 0.65, sound: 'gas'
  });

  register({
    key: 'worm', cat: 'life', state: STATE.CREATURE, density: 1.3,
    color: [212, 134, 124], varAmt: 10, organic: true, sound: 'powder'
  });

  register({
    key: 'bacteria', cat: 'life', state: STATE.POWDER, density: 0.98,
    palette: [[134, 214, 126], [116, 196, 138], [156, 224, 118]],
    varAmt: 10, tempHigh: 88, stateHigh: 'empty', organic: true, windFactor: 0.5, sound: 'liquid'
  });

  register({
    key: 'virus', cat: 'life', state: STATE.POWDER, density: 1.0,
    color: [188, 86, 168], varAmt: 14,
    glow: { r: 196, g: 82, b: 174, strength: 0.28 },
    flammable: 0.5, burnTemp: 150, burnInto: 'smoke', windFactor: 0.5, sound: 'powder'
  });

  register({
    key: 'antidote', cat: 'life', state: STATE.LIQUID, density: 0.99, dispersion: 5, viscosity: 0.12,
    color: [104, 216, 198], varAmt: 10, alpha: 0.88,
    glow: { r: 104, g: 224, b: 204, strength: 0.3 }, windFactor: 0.6, sound: 'liquid',
    reactions: {
      virus: { to1: 'antidote', to2: 'empty', chance: 0.85 },
      bacteria: { to1: 'antidote', to2: 'empty', chance: 0.75 },
      poison_gas: { to1: 'mist', to2: 'empty', chance: 0.65 },
      chlorine: { to1: 'mist', to2: 'empty', chance: 0.6 }
    }
  });

  // =========================================================================
  // 5. KITCHEN / FOOD
  // =========================================================================
  register({
    key: 'flour', cat: 'food', state: STATE.POWDER, density: 1.15,
    color: [242, 232, 212], varAmt: 8, flammable: 0.45, burnTemp: 240, burnInto: 'smoke',
    windFactor: 0.82, edible: true, organic: true, sound: 'powder',
    reactions: {
      water: { to1: 'dough', to2: 'empty', chance: 0.25 },
      milk: { to1: 'batter', to2: 'empty', chance: 0.25 },
      egg: { to1: 'batter', to2: 'empty', chance: 0.3 }
    }
  });

  register({
    key: 'sugar', cat: 'food', state: STATE.POWDER, density: 1.35,
    color: [248, 245, 240], varAmt: 6, tempHigh: 150, stateHigh: 'caramel',
    windFactor: 0.52, edible: true, organic: true, sound: 'powder',
    reactions: {
      berry: { to1: 'jam', to2: 'jam', chance: 0.12 },
      juice: { to1: 'jam', to2: 'empty', chance: 0.16 },
      soda: { to1: 'foam', to2: 'bubble', chance: 0.45, sound: 'fizz' }
    }
  });

  register({
    key: 'salt', cat: 'food', state: STATE.POWDER, density: 1.65,
    color: [232, 234, 238], varAmt: 8, windFactor: 0.45, sound: 'powder',
    reactions: {
      water: { to1: 'empty', to2: 'salt_water', chance: 0.3 },
      ice: { to1: 'empty', to2: 'salt_water', chance: 0.22 },
      ice_chunk: { to1: 'empty', to2: 'salt_water', chance: 0.28 },
      snow: { to1: 'empty', to2: 'salt_water', chance: 0.35 },
      soda: { to1: 'foam', to2: 'bubble', chance: 0.55, sound: 'fizz' }
    }
  });

  register({
    key: 'yeast', cat: 'food', state: STATE.POWDER, density: 1.05,
    color: [222, 198, 152], varAmt: 9, windFactor: 0.72, edible: true, organic: true, sound: 'powder'
  });

  register({
    key: 'cooking_oil', cat: 'food', state: STATE.LIQUID, density: 0.86, dispersion: 5,
    viscosity: 0.24, tempVisc: true,
    color: [234, 198, 78], varAmt: 8, alpha: 0.88, flammable: 0.52, burnTemp: 310,
    burnInto: 'fire', heatConduct: 0.22, edible: true, organic: true, windFactor: 0.5, sound: 'liquid',
    reactions: {
      lye: { to1: 'soap', to2: 'soap', chance: 0.3 }
    }
  });

  register({
    key: 'coffee_powder', cat: 'food', state: STATE.POWDER, density: 1.2,
    color: [86, 56, 38], varAmt: 10, flammable: 0.3, burnTemp: 250, burnInto: 'ash',
    windFactor: 0.65, edible: true, organic: true, sound: 'powder',
    reactions: {
      water: { to1: 'coffee', to2: 'coffee', chance: 0.25 }
    }
  });

  register({
    key: 'coffee', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.02, dispersion: 5,
    viscosity: 0.1,
    color: [76, 46, 28], varAmt: 7, alpha: 0.94, temp: 65,
    tempHigh: 102, stateHigh: 'steam', tempLow: -2, stateLow: 'ice',
    edible: true, organic: true, windFactor: 0.6, sound: 'liquid'
  });

  register({
    key: 'tea_leaf', cat: 'food', state: STATE.POWDER, density: 0.68, buoyant: true,
    palette: [[62, 108, 54], [78, 124, 62], [52, 92, 46]],
    varAmt: 8, flammable: 0.48, burnTemp: 210, burnInto: 'ash',
    windFactor: 0.85, edible: true, organic: true, sound: 'powder',
    reactions: {
      water: { to1: 'tea', to2: 'tea', chance: 0.16 },
      steam: { to1: 'tea', to2: 'empty', chance: 0.35 }
    }
  });

  register({
    key: 'tea', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.01, dispersion: 6,
    viscosity: 0.09,
    color: [176, 108, 44], varAmt: 7, alpha: 0.88, temp: 68,
    tempHigh: 102, stateHigh: 'steam', tempLow: -2, stateLow: 'ice',
    edible: true, organic: true, windFactor: 0.62, sound: 'liquid'
  });

  register({
    key: 'egg', cat: 'food', state: STATE.LIQUID, density: 1.1, dispersion: 3, viscosity: 0.35,
    palette: [[246, 238, 218], [244, 196, 68], [244, 236, 214]],
    varAmt: 6, tempHigh: 68, stateHigh: 'fried_egg',
    edible: true, organic: true, windFactor: 0.35, sound: 'liquid',
    reactions: {
      flour: { to1: 'batter', to2: 'empty', chance: 0.3 }
    }
  });

  register({
    key: 'fried_egg', cat: 'food', hidden: true, state: STATE.SOLID, density: 1.15,
    palette: [[248, 242, 228], [244, 184, 54], [245, 238, 220]],
    varAmt: 6, tempHigh: 240, stateHigh: 'charcoal',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'dough', cat: 'food', state: STATE.POWDER, density: 1.35,
    color: [232, 210, 168], varAmt: 9, tempHigh: 115, stateHigh: 'bread',
    edible: true, organic: true, windFactor: 0.16, sound: 'solid',
    reactions: {
      sauce: { to1: 'pizza', to2: 'pizza', chance: 0.18 }
    }
  });

  register({
    key: 'donut', cat: 'food', hidden: true, state: STATE.SOLID, density: 0.95,
    palette: [[218, 152, 74], [244, 162, 184], [232, 168, 86]],
    varAmt: 7, tempHigh: 235, stateHigh: 'charcoal',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'batter', cat: 'food', state: STATE.LIQUID, density: 1.25, dispersion: 2, viscosity: 0.56,
    color: [242, 224, 178], varAmt: 7, tempHigh: 118, stateHigh: 'cake',
    edible: true, organic: true, windFactor: 0.25, sound: 'liquid'
  });

  register({
    key: 'bread', cat: 'food', state: STATE.SOLID, density: 1.05,
    color: [208, 158, 92], varAmt: 14, tempHigh: 185, stateHigh: 'toast',
    flammable: 0.22, burnTemp: 270, burnInto: 'charcoal',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'toast', cat: 'food', hidden: true, state: STATE.SOLID, density: 1.0,
    color: [164, 108, 56], varAmt: 12, tempHigh: 265, stateHigh: 'charcoal',
    flammable: 0.3, burnInto: 'ash', edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'cake', cat: 'food', state: STATE.SOLID, density: 1.0,
    palette: [[242, 212, 164], [244, 172, 186], [248, 238, 224]],
    varAmt: 8, tempHigh: 230, stateHigh: 'charcoal',
    flammable: 0.25, edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'pizza', cat: 'food', hidden: true, state: STATE.SOLID, density: 1.12,
    palette: [[218, 168, 92], [202, 66, 54], [244, 206, 86]],
    varAmt: 8, tempHigh: 245, stateHigh: 'charcoal',
    flammable: 0.25, edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'rice', cat: 'food', state: STATE.POWDER, density: 1.38,
    color: [244, 240, 228], varAmt: 6, tempHigh: 250, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.42, sound: 'powder',
    reactions: {
      steam: { to1: 'cooked_rice', to2: 'empty', chance: 0.3 }
    }
  });

  register({
    key: 'cooked_rice', cat: 'food', hidden: true, state: STATE.POWDER, density: 1.22,
    color: [252, 249, 242], varAmt: 5, tempHigh: 230, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.2, sound: 'powder'
  });

  register({
    key: 'beans', cat: 'food', state: STATE.POWDER, density: 1.42,
    palette: [[116, 68, 48], [94, 52, 38], [134, 82, 56]],
    varAmt: 8, tempHigh: 250, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.3, sound: 'powder',
    reactions: {
      steam: { to1: 'cooked_beans', to2: 'broth', chance: 0.25 }
    }
  });

  register({
    key: 'cooked_beans', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.36, dispersion: 2,
    viscosity: 0.68,
    palette: [[96, 54, 38], [114, 68, 46], [82, 44, 32]],
    varAmt: 8, tempHigh: 225, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.14, sound: 'liquid'
  });

  register({
    key: 'broth', cat: 'food', state: STATE.LIQUID, density: 1.03, dispersion: 5, viscosity: 0.12,
    color: [216, 168, 78], varAmt: 8, alpha: 0.88, temp: 58,
    tempHigh: 102, stateHigh: 'steam', tempLow: -2, stateLow: 'ice',
    edible: true, organic: true, windFactor: 0.56, sound: 'liquid',
    reactions: {
      potato: { to1: 'soup', to2: 'soup', chance: 0.2 },
      meat: { to1: 'soup', to2: 'soup', chance: 0.2 },
      tomato: { to1: 'soup', to2: 'soup', chance: 0.22 },
      pasta: { to1: 'soup', to2: 'cooked_pasta', chance: 0.2 }
    }
  });

  register({
    key: 'soup', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.12, dispersion: 4,
    viscosity: 0.28,
    palette: [[212, 134, 62], [228, 164, 76], [194, 98, 52]],
    varAmt: 8, alpha: 0.94, temp: 72, tempHigh: 108, stateHigh: 'steam',
    edible: true, organic: true, windFactor: 0.42, sound: 'liquid'
  });

  register({
    key: 'butter', cat: 'food', state: STATE.SOLID, density: 0.95,
    color: [244, 218, 118], varAmt: 6, tempHigh: 36, stateHigh: 'melted_butter',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'melted_butter', cat: 'food', hidden: true, state: STATE.LIQUID, density: 0.92, dispersion: 5,
    viscosity: 0.22,
    color: [244, 208, 86], varAmt: 6, tempLow: 28, stateLow: 'butter',
    tempHigh: 195, stateHigh: 'smoke', edible: true, organic: true, windFactor: 0.5, sound: 'liquid'
  });

  register({
    key: 'chocolate', cat: 'food', state: STATE.SOLID, density: 1.25,
    color: [106, 66, 46], varAmt: 8, tempHigh: 38, stateHigh: 'melted_chocolate',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'melted_chocolate', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.22, dispersion: 2,
    viscosity: 0.68, tempVisc: true,
    color: [92, 54, 36], varAmt: 7, tempLow: 30, stateLow: 'chocolate',
    tempHigh: 210, stateHigh: 'charcoal', edible: true, organic: true, windFactor: 0.25, sound: 'liquid'
  });

  register({
    key: 'cheese', cat: 'food', state: STATE.SOLID, density: 1.12,
    color: [238, 192, 74], varAmt: 10, tempHigh: 62, stateHigh: 'melted_cheese',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'melted_cheese', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.1, dispersion: 1,
    viscosity: 0.8, tempVisc: true,
    color: [244, 198, 72], varAmt: 8, tempLow: 42, stateLow: 'cheese',
    tempHigh: 225, stateHigh: 'charcoal', edible: true, organic: true, windFactor: 0.16, sound: 'liquid'
  });

  register({
    key: 'tomato', cat: 'food', state: STATE.POWDER, density: 1.12,
    color: [216, 64, 58], varAmt: 10, tempHigh: 82, stateHigh: 'sauce',
    edible: true, organic: true, windFactor: 0.2, sound: 'powder'
  });

  register({
    key: 'sauce', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.22, dispersion: 2, viscosity: 0.62,
    color: [194, 48, 42], varAmt: 8, alpha: 0.96, tempHigh: 210, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.22, sound: 'liquid'
  });

  register({
    key: 'ketchup', cat: 'food', state: STATE.LIQUID, density: 1.26, dispersion: 2, viscosity: 0.72,
    color: [198, 42, 38], varAmt: 6, alpha: 0.96, tempHigh: 205, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.18, sound: 'liquid'
  });

  register({
    key: 'potato', cat: 'food', state: STATE.SOLID, density: 1.2,
    color: [204, 174, 114], varAmt: 10, tempHigh: 120, stateHigh: 'fries',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'fries', cat: 'food', hidden: true, state: STATE.POWDER, density: 0.9,
    color: [236, 186, 68], varAmt: 10, tempHigh: 240, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.35, sound: 'powder'
  });

  register({
    key: 'pasta', cat: 'food', state: STATE.POWDER, density: 1.3,
    color: [238, 206, 128], varAmt: 8, tempHigh: 240, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.35, sound: 'powder',
    reactions: {
      steam: { to1: 'cooked_pasta', to2: 'empty', chance: 0.28 },
      sauce: { to1: 'cooked_pasta', to2: 'sauce', chance: 0.12 }
    }
  });

  register({
    key: 'cooked_pasta', cat: 'food', hidden: true, state: STATE.POWDER, density: 1.18,
    color: [246, 224, 154], varAmt: 7, tempHigh: 230, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.2, sound: 'liquid'
  });

  register({
    key: 'soda', cat: 'food', state: STATE.LIQUID, density: 1.05, dispersion: 6, viscosity: 0.08,
    color: [94, 46, 32], varAmt: 8, alpha: 0.9, tempHigh: 100, stateHigh: 'steam',
    tempLow: -3, stateLow: 'ice', edible: true, organic: true, windFactor: 0.64, sound: 'liquid'
  });

  register({
    key: 'mentos', cat: 'food', state: STATE.POWDER, density: 1.52,
    palette: [[244, 248, 250], [224, 246, 242], [238, 248, 252]],
    varAmt: 5, edible: true, organic: true, windFactor: 0.28, sound: 'solid'
  });

  register({
    key: 'grape', cat: 'food', state: STATE.POWDER, density: 1.12,
    palette: [[132, 62, 138], [116, 48, 126], [148, 76, 152]],
    varAmt: 8, tempHigh: 112, stateHigh: 'jam',
    edible: true, organic: true, windFactor: 0.3, sound: 'powder',
    reactions: {
      yeast: { to1: 'wine', to2: 'co2', chance: 0.22 }
    }
  });

  register({
    key: 'wine', cat: 'food', hidden: true, state: STATE.LIQUID, density: 0.99, dispersion: 6,
    viscosity: 0.09,
    color: [132, 34, 56], varAmt: 7, alpha: 0.9, tempHigh: 94, stateHigh: 'steam',
    flammable: 0.16, burnTemp: 175, burnInto: 'blue_fire',
    edible: true, organic: true, windFactor: 0.62, sound: 'liquid'
  });

  register({
    key: 'pepper', cat: 'food', state: STATE.POWDER, density: 1.05,
    palette: [[216, 52, 46], [234, 78, 48], [192, 42, 40]],
    varAmt: 10, flammable: 0.4, burnTemp: 230, burnInto: 'smoke',
    windFactor: 0.72, edible: true, organic: true, sound: 'powder'
  });

  register({
    key: 'honeycomb', cat: 'food', state: STATE.SOLID, density: 1.1,
    color: [228, 174, 58], varAmt: 10, pattern: 'brick',
    tempHigh: 58, stateHigh: 'honey', edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'candy', cat: 'food', state: STATE.POWDER, density: 1.35,
    palette: [[242, 108, 146], [116, 214, 232], [246, 206, 84], [156, 224, 128]],
    varAmt: 6, tempHigh: 145, stateHigh: 'caramel',
    edible: true, organic: true, windFactor: 0.35, sound: 'powder'
  });

  register({
    key: 'berry', cat: 'food', state: STATE.POWDER, density: 1.1,
    palette: [[196, 66, 94], [156, 74, 138], [218, 84, 96]],
    varAmt: 10, tempHigh: 110, stateHigh: 'jam',
    edible: true, organic: true, windFactor: 0.35, sound: 'powder',
    reactions: {
      sugar: { to1: 'jam', to2: 'empty', chance: 0.14 }
    }
  });

  register({
    key: 'jam', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.38, dispersion: 1,
    viscosity: 0.74, tempVisc: true,
    color: [176, 48, 86], varAmt: 10, alpha: 0.94,
    tempHigh: 200, stateHigh: 'caramel', edible: true, organic: true, windFactor: 0.14, sound: 'liquid'
  });

  register({
    key: 'caramel', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.45, dispersion: 1,
    viscosity: 0.82, tempVisc: true,
    color: [194, 114, 44], varAmt: 10, tempHigh: 250, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.12, sound: 'liquid'
  });

  register({
    key: 'meat', cat: 'food', state: STATE.SOLID, density: 1.2,
    color: [194, 92, 86], varAmt: 12, tempHigh: 78, stateHigh: 'cooked_meat',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'cooked_meat', cat: 'food', hidden: true, state: STATE.SOLID, density: 1.2,
    color: [138, 78, 54], varAmt: 12, tempHigh: 255, stateHigh: 'charcoal',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'bacon', cat: 'food', state: STATE.SOLID, density: 1.15,
    palette: [[198, 78, 76], [238, 214, 206], [176, 62, 62]],
    varAmt: 7, pattern: 'wood', tempHigh: 92, stateHigh: 'cooked_bacon',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'cooked_bacon', cat: 'food', hidden: true, state: STATE.SOLID, density: 1.05,
    palette: [[142, 54, 38], [174, 88, 52], [116, 42, 32]],
    varAmt: 7, pattern: 'wood', tempHigh: 245, stateHigh: 'charcoal',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'popcorn_kernel', cat: 'food', state: STATE.POWDER, density: 1.45,
    color: [228, 182, 62], varAmt: 10, edible: true, organic: true, windFactor: 0.35, sound: 'powder'
  });

  register({
    key: 'popcorn', cat: 'food', hidden: true, state: STATE.POWDER, density: 0.45, buoyant: true,
    palette: [[248, 240, 212], [244, 228, 178], [250, 244, 226]],
    varAmt: 6, flammable: 0.4, burnInto: 'ash', windFactor: 0.85,
    edible: true, organic: true, sound: 'powder'
  });

  register({
    key: 'marshmallow', cat: 'food', state: STATE.SOLID, density: 0.7,
    palette: [[248, 244, 238], [246, 222, 228], [246, 238, 218]],
    varAmt: 5, tempHigh: 85, stateHigh: 'toasted_mallow',
    flammable: 0.25, burnTemp: 240, burnInto: 'charcoal',
    edible: true, organic: true, sound: 'powder'
  });

  register({
    key: 'toasted_mallow', cat: 'food', hidden: true, state: STATE.SOLID, density: 0.72,
    color: [212, 152, 86], varAmt: 10, tempHigh: 215, stateHigh: 'charcoal',
    flammable: 0.3, burnInto: 'charcoal', edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'ice_cream', cat: 'food', state: STATE.POWDER, density: 0.92,
    palette: [[244, 186, 196], [248, 240, 222], [178, 224, 174]],
    varAmt: 7, temp: -4, tempHigh: 29, stateHigh: 'milk',
    edible: true, organic: true, windFactor: 0.28, sound: 'powder'
  });

  // =========================================================================
  // 6. BUILDING / SOLIDS
  // =========================================================================
  register({
    key: 'wall', cat: 'building', state: STATE.SOLID, density: 10.0,
    color: [82, 86, 94], varAmt: 5, pattern: 'metal',
    heatConduct: 0.04, acidResist: true, blastResist: 1.0, radBlock: 1.0, sound: 'solid'
  });

  register({
    key: 'brick', cat: 'building', state: STATE.SOLID, density: 3.2,
    color: [176, 94, 72], varAmt: 9, pattern: 'brick',
    tempHigh: 1550, stateHigh: 'lava', heatConduct: 0.11,
    blastResist: 0.7, radBlock: 0.45, shatterInto: 'gravel', sound: 'solid'
  });

  register({
    key: 'concrete', cat: 'building', state: STATE.SOLID, density: 3.6,
    color: [148, 150, 146], varAmt: 8, pattern: 'concrete',
    tempHigh: 1800, stateHigh: 'lava', heatConduct: 0.09,
    blastResist: 0.88, radBlock: 0.85, shatterInto: 'gravel', sound: 'solid'
  });

  register({
    key: 'cement', cat: 'building', state: STATE.POWDER, density: 2.1,
    color: [164, 166, 162], varAmt: 10, windFactor: 0.65, sound: 'powder',
    reactions: {
      water: { to1: 'wet_concrete', to2: 'empty', chance: 0.34 }
    }
  });

  register({
    key: 'wet_concrete', cat: 'building', hidden: true, state: STATE.LIQUID, density: 2.35, dispersion: 1,
    viscosity: 0.86,
    color: [122, 126, 124], varAmt: 7, tempHigh: 140, stateHigh: 'concrete',
    windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'glass', cat: 'building', state: STATE.SOLID, density: 2.5,
    color: [178, 216, 228], varAmt: 5, alpha: 0.62, pattern: 'glass',
    tempHigh: 1420, stateHigh: 'molten_glass', heatConduct: 0.1,
    acidResist: true, blastResist: 0.18, shatterInto: 'sand', sound: 'solid'
  });

  register({
    key: 'stained_glass', cat: 'building', state: STATE.SOLID, density: 2.5,
    palette: [[228, 98, 112], [96, 178, 232], [238, 198, 86], [134, 206, 122], [186, 122, 228]],
    varAmt: 5, alpha: 0.72, pattern: 'glass',
    tempHigh: 1420, stateHigh: 'molten_glass', heatConduct: 0.1,
    acidResist: true, blastResist: 0.2, shatterInto: 'sand', sound: 'solid'
  });

  register({
    key: 'reinforced_glass', cat: 'building', state: STATE.SOLID, density: 3.2,
    color: [152, 204, 214], varAmt: 5, alpha: 0.72, pattern: 'glass',
    tempHigh: 1900, stateHigh: 'molten_glass', heatConduct: 0.09,
    acidResist: true, blastResist: 0.86, radBlock: 0.65, shatterInto: 'sand', sound: 'solid'
  });

  register({
    key: 'iron', cat: 'building', state: STATE.SOLID, density: 7.5,
    color: [148, 154, 164], varAmt: 7, pattern: 'metal',
    conduct: 0.88, heatConduct: 0.36, tempHigh: 1500, stateHigh: 'molten_metal',
    blastResist: 0.82, radBlock: 0.55, sound: 'solid'
  });

  register({
    key: 'steel', cat: 'building', state: STATE.SOLID, density: 7.9,
    color: [122, 132, 146], varAmt: 6, pattern: 'metal',
    conduct: 0.84, heatConduct: 0.32, tempHigh: 1680, stateHigh: 'molten_metal',
    blastResist: 0.91, radBlock: 0.65, sound: 'solid'
  });

  register({
    key: 'titanium', cat: 'building', state: STATE.SOLID, density: 4.6,
    color: [172, 178, 192], varAmt: 6, pattern: 'metal',
    conduct: 0.72, heatConduct: 0.24, tempHigh: 2050, stateHigh: 'molten_metal',
    acidResist: true, blastResist: 0.96, radBlock: 0.72, sound: 'solid'
  });

  register({
    key: 'aluminum', cat: 'building', state: STATE.SOLID, density: 2.7,
    color: [194, 202, 212], varAmt: 6, pattern: 'metal',
    conduct: 0.94, heatConduct: 0.44, tempHigh: 660, stateHigh: 'molten_metal',
    blastResist: 0.68, radBlock: 0.32, sound: 'solid',
    reactions: {
      rust: { to1: 'thermite', to2: 'thermite', chance: 0.28 }
    }
  });

  register({
    key: 'copper', cat: 'building', state: STATE.SOLID, density: 8.2,
    color: [208, 126, 80], varAmt: 8, pattern: 'metal',
    conduct: 0.98, heatConduct: 0.46, tempHigh: 1085, stateHigh: 'molten_copper',
    blastResist: 0.78, radBlock: 0.5, sound: 'solid'
  });

  register({
    key: 'oxidized_copper', cat: 'building', state: STATE.SOLID, density: 8.0,
    palette: [[96, 176, 148], [82, 162, 138], [114, 188, 156], [88, 148, 128]],
    varAmt: 9, pattern: 'patina',
    conduct: 0.78, heatConduct: 0.34, tempHigh: 1085, stateHigh: 'molten_copper',
    blastResist: 0.74, radBlock: 0.48, sound: 'solid',
    reactions: {
      acid: { to1: 'copper', to2: 'water', chance: 0.22, sound: 'sizzle' },
      vinegar: { to1: 'copper', to2: 'water', chance: 0.14 }
    }
  });

  register({
    key: 'bronze', cat: 'building', state: STATE.SOLID, density: 8.6,
    color: [186, 132, 74], varAmt: 7, pattern: 'metal',
    conduct: 0.85, heatConduct: 0.36, tempHigh: 980, stateHigh: 'molten_bronze',
    acidResist: true, blastResist: 0.84, radBlock: 0.55, sound: 'solid'
  });

  register({
    key: 'brass', cat: 'building', state: STATE.SOLID, density: 8.4,
    color: [216, 182, 82], varAmt: 7, pattern: 'metal',
    conduct: 0.88, heatConduct: 0.4, tempHigh: 940, stateHigh: 'molten_brass',
    acidResist: true, blastResist: 0.8, radBlock: 0.52, sound: 'solid'
  });

  register({
    key: 'tungsten', cat: 'building', state: STATE.SOLID, density: 19.2,
    color: [112, 114, 124], varAmt: 5, pattern: 'metal',
    conduct: 0.96, heatConduct: 0.4, tempHigh: 3422, stateHigh: 'molten_metal',
    acidResist: true, blastResist: 0.97, radBlock: 0.95, sound: 'solid'
  });

  register({
    key: 'lead', cat: 'building', state: STATE.SOLID, density: 11.3,
    color: [98, 102, 114], varAmt: 6, pattern: 'metal',
    conduct: 0.65, heatConduct: 0.26, tempHigh: 327, stateHigh: 'molten_metal',
    acidResist: true, blastResist: 0.84, radBlock: 1.0, sound: 'solid'
  });

  register({
    key: 'graphite', cat: 'building', state: STATE.SOLID, density: 2.25,
    color: [66, 68, 76], varAmt: 7, pattern: 'concrete',
    conduct: 0.86, heatConduct: 0.38, flammable: 0.14, burnTemp: 1150, burnInto: 'ember',
    acidResist: true, blastResist: 0.66, radBlock: 0.12, shatterInto: 'charcoal', sound: 'solid'
  });

  register({
    key: 'cork', cat: 'building', state: STATE.POWDER, density: 0.32, buoyant: true,
    palette: [[182, 134, 88], [166, 118, 74], [194, 146, 98]],
    varAmt: 10, flammable: 0.32, burnTemp: 260, burnInto: 'ember',
    heatConduct: 0.03, windFactor: 0.6, organic: true, sound: 'solid'
  });

  register({
    key: 'aerogel', cat: 'building', state: STATE.SOLID, density: 0.12,
    color: [184, 218, 232], varAmt: 5, alpha: 0.46, pattern: 'glass',
    conduct: 0, heatConduct: 0.0005, tempHigh: 1400, stateHigh: 'glass',
    acidResist: true, blastResist: 0.32, shatterInto: 'sand', sound: 'gas'
  });

  register({
    key: 'scaffold', cat: 'building', state: STATE.SOLID, density: 1.8,
    color: [164, 126, 82], varAmt: 5, alpha: 0.85, pattern: 'scaffold',
    flammable: 0.28, burnTemp: 280, burnInto: 'ash',
    blastResist: 0.36, sound: 'solid'
  });

  register({
    key: 'insulator', cat: 'building', state: STATE.SOLID, density: 2.0,
    color: [208, 198, 174], varAmt: 7, pattern: 'brick',
    conduct: 0, heatConduct: 0.002, tempHigh: 2400, stateHigh: 'lava',
    acidResist: true, blastResist: 0.62, radBlock: 0.3, sound: 'solid'
  });

  register({
    key: 'rubber', cat: 'building', state: STATE.SOLID, density: 1.25,
    color: [56, 58, 64], varAmt: 5, conduct: 0, heatConduct: 0.05,
    flammable: 0.35, burnTemp: 310, burnInto: 'smoke', blastResist: 0.55, sound: 'solid'
  });

  register({
    key: 'plastic', cat: 'building', state: STATE.SOLID, density: 1.15,
    palette: [[214, 96, 112], [96, 174, 224], [238, 186, 78], [116, 198, 134]],
    varAmt: 6, conduct: 0, heatConduct: 0.06, tempHigh: 165, stateHigh: 'molten_plastic',
    flammable: 0.45, burnTemp: 280, burnInto: 'poison_gas', acidResist: true,
    blastResist: 0.38, sound: 'solid'
  });

  register({
    key: 'wax', cat: 'building', state: STATE.SOLID, density: 0.95,
    color: [236, 220, 182], varAmt: 6, tempHigh: 56, stateHigh: 'molten_wax',
    flammable: 0.14, burnTemp: 230, burnInto: 'smoke', sound: 'solid'
  });

  register({
    key: 'molten_wax', cat: 'building', hidden: true, state: STATE.LIQUID, density: 0.9, dispersion: 2,
    viscosity: 0.52, tempVisc: true,
    color: [242, 218, 158], varAmt: 6, tempLow: 46, stateLow: 'wax',
    flammable: 0.25, burnTemp: 210, burnInto: 'smoke', windFactor: 0.25, sound: 'liquid'
  });

  register({
    key: 'paper', cat: 'building', state: STATE.SOLID, density: 0.7,
    color: [238, 232, 218], varAmt: 6, flammable: 0.78, burnTemp: 185,
    burnInto: 'ash', organic: true, sound: 'powder'
  });

  register({
    key: 'cloth', cat: 'building', state: STATE.SOLID, density: 0.85,
    palette: [[182, 92, 84], [192, 102, 92], [174, 86, 78]],
    varAmt: 7, flammable: 0.55, burnTemp: 210, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'sponge', cat: 'building', state: STATE.SOLID, density: 0.75,
    color: [218, 186, 86], varAmt: 16, flammable: 0.35, burnTemp: 240,
    burnInto: 'ash', sound: 'powder'
  });

  register({
    key: 'wet_sponge', cat: 'building', hidden: true, state: STATE.SOLID, density: 1.25,
    color: [164, 146, 68], varAmt: 14, tempHigh: 92, stateHigh: 'sponge', sound: 'liquid'
  });

  register({
    key: 'obsidian', cat: 'building', state: STATE.SOLID, density: 3.8,
    color: [54, 46, 68], varAmt: 10, pattern: 'glass',
    tempHigh: 2200, stateHigh: 'lava', acidResist: true, blastResist: 0.93,
    radBlock: 0.65, sound: 'solid'
  });

  register({
    key: 'charcoal', cat: 'building', state: STATE.POWDER, density: 1.25,
    color: [56, 54, 52], varAmt: 10, flammable: 0.16, burnTemp: 260,
    burnInto: 'ember', windFactor: 0.58, sound: 'powder'
  });

  register({
    key: 'rust', cat: 'building', state: STATE.POWDER, density: 2.3,
    color: [164, 82, 48], varAmt: 15, tempHigh: 1450, stateHigh: 'molten_metal',
    windFactor: 0.42, sound: 'powder',
    reactions: {
      aluminum: { to1: 'thermite', to2: 'thermite', chance: 0.28 }
    }
  });

  register({
    key: 'torch', cat: 'building', state: STATE.SOLID, density: 2.0,
    color: [176, 118, 66], varAmt: 8, pattern: 'wood', temp: 220,
    glow: { r: 255, g: 168, b: 68, strength: 0.78 },
    blastResist: 0.55, sound: 'solid'
  });

  // =========================================================================
  // 7. CHEMISTRY & ALCHEMY (Sandboxels signature!)
  // =========================================================================
  register({
    key: 'vinegar', cat: 'chemistry', state: STATE.LIQUID, density: 1.01, dispersion: 6, viscosity: 0.09,
    color: [216, 198, 152], varAmt: 7, alpha: 0.84, tempHigh: 102, stateHigh: 'steam',
    conduct: 0.32, windFactor: 0.62, sound: 'liquid',
    reactions: {
      baking_soda: { to1: 'foam', to2: 'co2', chance: 0.62, sound: 'fizz' },
      lye: { to1: 'salt_water', to2: 'water', chance: 0.4, sound: 'sizzle' },
      rust: { to1: 'water', to2: 'iron', chance: 0.12 }
    }
  });

  register({
    key: 'baking_soda', cat: 'chemistry', state: STATE.POWDER, density: 1.48,
    color: [244, 246, 248], varAmt: 5, windFactor: 0.62, sound: 'powder',
    reactions: {
      vinegar: { to1: 'foam', to2: 'co2', chance: 0.62, sound: 'fizz' },
      acid: { to1: 'foam', to2: 'co2', chance: 0.58, sound: 'fizz' },
      fire: { to1: 'co2', to2: 'empty', chance: 0.65 }
    }
  });

  register({
    key: 'lye', cat: 'chemistry', state: STATE.POWDER, density: 2.1,
    color: [232, 238, 228], varAmt: 7, conduct: 0.62, windFactor: 0.48, sound: 'powder',
    reactions: {
      oil: { to1: 'soap', to2: 'soap', chance: 0.28 },
      cooking_oil: { to1: 'soap', to2: 'soap', chance: 0.32 },
      acid: { to1: 'salt_water', to2: 'steam', chance: 0.45, sound: 'sizzle' },
      aluminum: { to1: 'foam', to2: 'hydrogen', chance: 0.22, sound: 'fizz' }
    }
  });

  register({
    key: 'ammonia', cat: 'chemistry', state: STATE.LIQUID, density: 0.88, dispersion: 6, viscosity: 0.06,
    color: [188, 226, 232], varAmt: 7, alpha: 0.8, tempHigh: 68, stateHigh: 'poison_gas',
    conduct: 0.38, windFactor: 0.68, sound: 'liquid',
    reactions: {
      bleach: { to1: 'chlorine', to2: 'chlorine', chance: 0.42, sound: 'sizzle' },
      acid: { to1: 'salt_water', to2: 'mist', chance: 0.38, sound: 'sizzle' }
    }
  });

  register({
    key: 'bleach', cat: 'chemistry', state: STATE.LIQUID, density: 1.11, dispersion: 5, viscosity: 0.12,
    color: [232, 238, 214], varAmt: 7, alpha: 0.86, tempHigh: 102, stateHigh: 'chlorine',
    conduct: 0.4, windFactor: 0.6, sound: 'liquid',
    reactions: {
      virus: { to1: 'bleach', to2: 'empty', chance: 0.9 },
      bacteria: { to1: 'bleach', to2: 'empty', chance: 0.92 },
      mold: { to1: 'bleach', to2: 'empty', chance: 0.85 },
      algae: { to1: 'bleach', to2: 'empty', chance: 0.65 },
      moss: { to1: 'bleach', to2: 'empty', chance: 0.55 },
      ink: { to1: 'water', to2: 'water', chance: 0.4 },
      acid: { to1: 'chlorine', to2: 'chlorine', chance: 0.35, sound: 'sizzle' },
      ammonia: { to1: 'chlorine', to2: 'chlorine', chance: 0.42, sound: 'sizzle' }
    }
  });

  register({
    key: 'gallium', cat: 'chemistry', state: STATE.SOLID, density: 5.9,
    color: [168, 192, 212], varAmt: 6, pattern: 'metal',
    conduct: 0.92, heatConduct: 0.4, tempHigh: 30, stateHigh: 'molten_gallium',
    blastResist: 0.52, sound: 'solid'
  });

  register({
    key: 'potassium', cat: 'chemistry', state: STATE.POWDER, density: 0.86, buoyant: true,
    color: [192, 184, 214], varAmt: 8, flammable: 0.72, burnTemp: 120,
    burnInto: 'purple_fire', conduct: 0.82, windFactor: 0.25, sound: 'solid'
  });

  register({
    key: 'sodium', cat: 'chemistry', state: STATE.POWDER, density: 0.97, buoyant: true,
    color: [204, 210, 218], varAmt: 8, flammable: 0.6, burnTemp: 145,
    burnInto: 'fire', conduct: 0.8, windFactor: 0.25, sound: 'solid'
  });

  register({
    key: 'magnesium', cat: 'chemistry', state: STATE.POWDER, density: 1.74,
    color: [222, 228, 236], varAmt: 8, flammable: 0.78, burnTemp: 340,
    burnInto: 'spark', conduct: 0.86, windFactor: 0.32, sound: 'powder'
  });

  register({
    key: 'calcium', cat: 'chemistry', state: STATE.POWDER, density: 1.55,
    color: [216, 214, 208], varAmt: 8, conduct: 0.75, windFactor: 0.3, sound: 'powder',
    reactions: {
      water: { to1: 'quicklime', to2: 'hydrogen', chance: 0.26, sound: 'fizz' }
    }
  });

  register({
    key: 'zinc', cat: 'chemistry', state: STATE.POWDER, density: 7.1,
    color: [166, 178, 188], varAmt: 8, conduct: 0.85, heatConduct: 0.38,
    tempHigh: 420, stateHigh: 'molten_metal', windFactor: 0.16, sound: 'solid',
    reactions: {
      acid: { to1: 'salt_water', to2: 'hydrogen', chance: 0.25, sound: 'fizz' },
      molten_copper: { to1: 'molten_brass', to2: 'molten_brass', chance: 0.45 }
    }
  });

  register({
    key: 'tin', cat: 'chemistry', state: STATE.POWDER, density: 7.3,
    color: [198, 204, 210], varAmt: 7, conduct: 0.86, heatConduct: 0.36,
    tempHigh: 232, stateHigh: 'molten_metal', windFactor: 0.15, sound: 'solid',
    reactions: {
      molten_copper: { to1: 'molten_bronze', to2: 'molten_bronze', chance: 0.45 }
    }
  });

  register({
    key: 'quicklime', cat: 'chemistry', state: STATE.POWDER, density: 2.2,
    color: [236, 232, 222], varAmt: 8, windFactor: 0.55, sound: 'powder'
  });

  register({
    key: 'saltpeter', cat: 'chemistry', state: STATE.POWDER, density: 1.85,
    color: [232, 226, 214], varAmt: 9, flammable: 0.32, burnTemp: 320,
    burnInto: 'purple_fire', windFactor: 0.52, sound: 'powder',
    reactions: {
      charcoal: { to1: 'gunpowder', to2: 'gunpowder', chance: 0.12 },
      sulfur: { to1: 'gunpowder', to2: 'gunpowder', chance: 0.12 }
    }
  });

  register({
    key: 'sulfur', cat: 'chemistry', state: STATE.POWDER, density: 1.75,
    color: [228, 212, 68], varAmt: 12, flammable: 0.72, burnTemp: 195,
    burnInto: 'blue_fire', windFactor: 0.55, sound: 'powder',
    reactions: {
      charcoal: { to1: 'gunpowder', to2: 'gunpowder', chance: 0.06 },
      saltpeter: { to1: 'gunpowder', to2: 'gunpowder', chance: 0.12 }
    }
  });

  register({
    key: 'phosphorus', cat: 'chemistry', state: STATE.POWDER, density: 1.82,
    color: [238, 232, 186], varAmt: 8, flammable: 0.95, burnTemp: 40,
    burnInto: 'ember', glow: { r: 238, g: 242, b: 162, strength: 0.32 },
    windFactor: 0.3, sound: 'powder'
  });

  register({
    key: 'thermite', cat: 'chemistry', state: STATE.POWDER, density: 3.1,
    color: [148, 72, 62], varAmt: 12, flammable: 0.55, burnTemp: 420,
    burnInto: 'molten_metal', windFactor: 0.3, sound: 'powder'
  });

  // =========================================================================
  // 8. ENERGY & FIRE
  // =========================================================================
  register({
    key: 'fire', cat: 'energy', state: STATE.ENERGY, density: -0.6,
    palette: [[252, 224, 112], [248, 152, 54], [228, 86, 42]],
    varAmt: 12, temp: 580,
    glow: { r: 255, g: 148, b: 54, strength: 0.92 },
    windFactor: 1.05, acidResist: true, sound: 'gas'
  });

  register({
    key: 'blue_fire', cat: 'energy', state: STATE.ENERGY, density: -0.65,
    palette: [[126, 206, 255], [186, 232, 255], [82, 164, 252]],
    varAmt: 10, temp: 1120,
    glow: { r: 104, g: 196, b: 255, strength: 0.96 },
    windFactor: 1.05, acidResist: true, sound: 'gas'
  });

  register({
    key: 'purple_fire', cat: 'energy', state: STATE.ENERGY, density: -0.62,
    palette: [[212, 118, 252], [246, 178, 255], [166, 78, 242]],
    varAmt: 10, temp: 960,
    glow: { r: 214, g: 116, b: 255, strength: 0.94 },
    windFactor: 1.05, acidResist: true, sound: 'gas'
  });

  register({
    key: 'cold_fire', cat: 'energy', state: STATE.ENERGY, density: -0.5,
    palette: [[138, 242, 248], [198, 252, 255], [96, 212, 236]],
    varAmt: 10, temp: -135,
    glow: { r: 120, g: 240, b: 255, strength: 0.88 },
    windFactor: 1.0, acidResist: true, sound: 'gas'
  });

  register({
    key: 'ember', cat: 'energy', state: STATE.POWDER, density: 0.9,
    palette: [[246, 134, 48], [232, 92, 38], [252, 186, 72]],
    varAmt: 14, temp: 460, tempLow: 160, stateLow: 'charcoal',
    glow: { r: 255, g: 126, b: 44, strength: 0.74 },
    windFactor: 0.78, sound: 'powder'
  });

  register({
    key: 'sparkler', cat: 'energy', state: STATE.SOLID, density: 2.2,
    color: [224, 198, 138], varAmt: 7, pattern: 'rod',
    flammable: 0.85, burnTemp: 170, burnInto: 'ember',
    conduct: 0.7, sound: 'solid'
  });

  register({
    key: 'lightning', cat: 'energy', state: STATE.ENERGY, density: 0,
    color: [244, 246, 255], varAmt: 6, temp: 1800,
    glow: { r: 196, g: 222, b: 255, strength: 1.0 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'spark', cat: 'energy', state: STATE.ENERGY, density: 0,
    color: [252, 232, 128], varAmt: 8, temp: 180,
    glow: { r: 255, g: 228, b: 118, strength: 0.85 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'plasma', cat: 'energy', state: STATE.ENERGY, density: -0.3,
    palette: [[212, 146, 252], [246, 210, 255], [164, 126, 248]],
    varAmt: 12, temp: 2400,
    glow: { r: 204, g: 138, b: 255, strength: 1.0 },
    windFactor: 0.65, acidResist: true, sound: 'gas'
  });

  register({
    key: 'sunlight', cat: 'energy', state: STATE.ENERGY, density: 0,
    color: [254, 234, 152], varAmt: 6, alpha: 0.58, temp: 42,
    glow: { r: 255, g: 230, b: 140, strength: 0.52 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'laser', cat: 'energy', state: STATE.SOLID, density: 6.0,
    color: [188, 72, 76], varAmt: 6, pattern: 'metal',
    glow: { r: 248, g: 82, b: 82, strength: 0.45 },
    conduct: 0.8, acidResist: true, blastResist: 0.8, sound: 'solid'
  });

  register({
    key: 'laser_beam', cat: 'energy', hidden: true, state: STATE.ENERGY, density: 0,
    color: [252, 92, 86], varAmt: 5, temp: 520,
    glow: { r: 255, g: 82, b: 78, strength: 0.92 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'neutron', cat: 'energy', state: STATE.ENERGY, density: 0,
    color: [164, 248, 206], varAmt: 6, temp: 85,
    glow: { r: 132, g: 248, b: 196, strength: 0.72 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'radiation', cat: 'energy', state: STATE.ENERGY, density: 0,
    palette: [[182, 246, 98], [136, 242, 126], [224, 248, 108]],
    varAmt: 8, alpha: 0.82, temp: 90,
    glow: { r: 168, g: 250, b: 96, strength: 0.76 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'tesla', cat: 'energy', state: STATE.SOLID, density: 6.0,
    color: [112, 146, 212], varAmt: 6, pattern: 'wire',
    glow: { r: 138, g: 196, b: 255, strength: 0.56 },
    conduct: 0.95, acidResist: true, blastResist: 0.8, sound: 'solid'
  });

  register({
    key: 'solar_panel', cat: 'energy', state: STATE.SOLID, density: 3.4,
    color: [44, 76, 128], varAmt: 5, pattern: 'glass',
    conduct: 0.92, heatConduct: 0.2, blastResist: 0.52, sound: 'solid'
  });

  register({
    key: 'microwave', cat: 'energy', state: STATE.SOLID, density: 5.5,
    color: [172, 122, 198], varAmt: 6, pattern: 'metal',
    glow: { r: 214, g: 138, b: 248, strength: 0.42 },
    conduct: 0.85, blastResist: 0.76, sound: 'solid'
  });

  register({
    key: 'fireball', cat: 'energy', state: STATE.ENERGY, density: 0.4,
    palette: [[255, 212, 92], [255, 134, 48], [242, 78, 36]],
    varAmt: 10, temp: 1300,
    glow: { r: 255, g: 142, b: 48, strength: 1.0 },
    acidResist: true, sound: 'gas'
  });

  register({
    key: 'shock_pulse', cat: 'energy', state: STATE.ENERGY, density: 0,
    color: [224, 240, 255], varAmt: 4, temp: 25,
    glow: { r: 214, g: 236, b: 255, strength: 0.95 },
    acidResist: true, sound: 'wind'
  });

  // =========================================================================
  // 9. EXPLOSIVES & NUCLEAR
  // =========================================================================
  register({
    key: 'gunpowder', cat: 'explosives', state: STATE.POWDER, density: 1.5,
    color: [72, 70, 74], varAmt: 14, flammable: 0.95, burnTemp: 175,
    burnInto: 'fire', windFactor: 0.58, sound: 'powder'
  });

  register({
    key: 'fuse', cat: 'explosives', state: STATE.SOLID, density: 1.1,
    color: [184, 154, 114], varAmt: 10, flammable: 0.72, burnTemp: 170,
    burnInto: 'ember', sound: 'solid'
  });

  register({
    key: 'tnt', cat: 'explosives', state: STATE.SOLID, density: 2.0,
    color: [204, 72, 62], varAmt: 8, pattern: 'tnt',
    flammable: 0.9, burnTemp: 185, conduct: 0.65, sound: 'solid'
  });

  register({
    key: 'c4', cat: 'explosives', state: STATE.SOLID, density: 2.2,
    color: [212, 206, 178], varAmt: 6, pattern: 'concrete',
    flammable: 0, burnTemp: 9999, conduct: 0.85, blastResist: 0.35, sound: 'solid'
  });

  register({
    key: 'nitro', cat: 'explosives', state: STATE.LIQUID, density: 1.58, dispersion: 5, viscosity: 0.14,
    color: [226, 224, 156], varAmt: 8, alpha: 0.88,
    flammable: 0.98, burnTemp: 115, conduct: 0.4, windFactor: 0.52, sound: 'liquid'
  });

  register({
    key: 'bomb', cat: 'explosives', state: STATE.POWDER, density: 3.5,
    color: [66, 68, 76], varAmt: 6, flammable: 0.9, burnTemp: 170,
    conduct: 0.65, windFactor: 0.14, sound: 'solid'
  });

  register({
    key: 'landmine', cat: 'explosives', state: STATE.SOLID, density: 4.0,
    color: [98, 108, 86], varAmt: 6, pattern: 'metal',
    flammable: 0.8, burnTemp: 200, conduct: 0.7, sound: 'solid'
  });

  register({
    key: 'cluster_bomb', cat: 'explosives', state: STATE.POWDER, density: 3.6,
    color: [176, 104, 62], varAmt: 8, flammable: 0.9, burnTemp: 175,
    conduct: 0.7, windFactor: 0.14, sound: 'solid'
  });

  register({
    key: 'cluster_sub', cat: 'explosives', hidden: true, state: STATE.POWDER, density: 3.2,
    color: [228, 128, 64], varAmt: 8, glow: { r: 255, g: 138, b: 56, strength: 0.6 },
    sound: 'solid'
  });

  register({
    key: 'thermobaric', cat: 'explosives', state: STATE.SOLID, density: 2.5,
    color: [188, 92, 54], varAmt: 7, pattern: 'tnt',
    flammable: 0.92, burnTemp: 165, conduct: 0.75, sound: 'solid'
  });

  register({
    key: 'flashbang', cat: 'explosives', state: STATE.POWDER, density: 2.6,
    color: [224, 232, 240], varAmt: 6, flammable: 0.85, burnTemp: 160,
    conduct: 0.75, sound: 'solid'
  });

  register({
    key: 'smoke_bomb', cat: 'explosives', state: STATE.POWDER, density: 2.2,
    palette: [[126, 118, 142], [116, 134, 126], [142, 126, 116]],
    varAmt: 6, flammable: 0.85, burnTemp: 155, conduct: 0.75, sound: 'solid'
  });

  register({
    key: 'firework', cat: 'explosives', state: STATE.POWDER, density: 1.8,
    palette: [[224, 96, 112], [108, 178, 228], [238, 192, 82], [156, 126, 224], [116, 206, 146]],
    varAmt: 6, flammable: 0.9, burnTemp: 140, conduct: 0.75, windFactor: 0.25, sound: 'solid'
  });

  register({
    key: 'firework_spark', cat: 'explosives', hidden: true, state: STATE.ENERGY, density: 0.4,
    palette: [[252, 122, 138], [254, 214, 96], [122, 214, 252], [192, 148, 252], [132, 238, 158]],
    varAmt: 8, temp: 220,
    glow: { r: 255, g: 215, b: 145, strength: 0.95 },
    windFactor: 0.75, acidResist: true, sound: 'gas'
  });

  register({
    key: 'napalm', cat: 'explosives', state: STATE.LIQUID, density: 1.15, dispersion: 2, viscosity: 0.74,
    color: [212, 118, 52], varAmt: 12, flammable: 0.8, burnTemp: 135,
    burnInto: 'fire', windFactor: 0.2, sound: 'liquid'
  });

  register({
    key: 'meteor', cat: 'explosives', state: STATE.ENERGY, density: 5.0,
    color: [238, 118, 54], varAmt: 14, temp: 1400,
    glow: { r: 255, g: 132, b: 48, strength: 0.98 },
    acidResist: true, sound: 'solid'
  });

  register({
    key: 'uranium', cat: 'explosives', state: STATE.POWDER, density: 6.5,
    color: [122, 212, 112], varAmt: 14, temp: 48,
    glow: { r: 126, g: 236, b: 112, strength: 0.54 },
    conduct: 0.5, heatConduct: 0.34, blastResist: 0.45, windFactor: 0.12, sound: 'powder'
  });

  register({
    key: 'fuel_rod', cat: 'explosives', state: STATE.SOLID, density: 9.2,
    color: [86, 198, 134], varAmt: 7, pattern: 'rod', temp: 68,
    glow: { r: 88, g: 232, b: 164, strength: 0.58 },
    conduct: 0.65, heatConduct: 0.48, acidResist: true, blastResist: 0.78, sound: 'solid'
  });

  register({
    key: 'plutonium', cat: 'explosives', state: STATE.POWDER, density: 8.4,
    color: [152, 238, 116], varAmt: 12, temp: 76,
    glow: { r: 158, g: 252, b: 122, strength: 0.74 },
    conduct: 0.6, heatConduct: 0.36, blastResist: 0.5, windFactor: 0.08, sound: 'powder'
  });

  register({
    key: 'corium', cat: 'explosives', state: STATE.LIQUID, density: 6.8, dispersion: 1,
    viscosity: 0.84, tempVisc: true,
    palette: [[255, 146, 48], [218, 246, 98], [248, 86, 38]],
    varAmt: 12, temp: 2250, tempLow: 1100, stateLow: 'uranium',
    glow: { r: 242, g: 204, b: 78, strength: 0.98 },
    heatConduct: 0.48, acidResist: true, windFactor: 0.05, sound: 'liquid'
  });

  register({
    key: 'nuke', cat: 'explosives', state: STATE.SOLID, density: 5.5,
    color: [222, 186, 58], varAmt: 6, pattern: 'tnt',
    glow: { r: 176, g: 248, b: 112, strength: 0.36 },
    flammable: 0.85, burnTemp: 190, conduct: 0.85, sound: 'solid'
  });

  // =========================================================================
  // 10. MACHINES, LOGIC & HYDRO/NUCLEAR ENGINEERING
  // =========================================================================
  register({
    key: 'wire', cat: 'machines', state: STATE.SOLID, density: 4.0,
    color: [168, 118, 72], varAmt: 6, pattern: 'wire',
    conduct: 1.0, heatConduct: 0.25, blastResist: 0.65, sound: 'solid'
  });

  register({
    key: 'battery', cat: 'machines', state: STATE.SOLID, density: 5.0,
    color: [98, 152, 134], varAmt: 6, pattern: 'metal',
    conduct: 0.9, blastResist: 0.72, sound: 'solid'
  });

  register({
    key: 'lamp', cat: 'machines', state: STATE.SOLID, density: 3.0,
    color: [158, 152, 134], varAmt: 5, pattern: 'glass',
    conduct: 0.92, blastResist: 0.45, sound: 'solid'
  });

  register({
    key: 'led', cat: 'machines', state: STATE.SOLID, density: 3.0,
    color: [148, 92, 92], varAmt: 5, pattern: 'glass',
    conduct: 0.94, blastResist: 0.55, sound: 'solid'
  });

  register({
    key: 'diode', cat: 'machines', state: STATE.SOLID, density: 4.5,
    color: [96, 168, 212], varAmt: 5, pattern: 'wire',
    conduct: 0.95, blastResist: 0.72, sound: 'solid'
  });

  register({
    key: 'inverter', cat: 'machines', state: STATE.SOLID, density: 4.5,
    color: [186, 108, 198], varAmt: 5, pattern: 'wire',
    conduct: 0.95, blastResist: 0.72, sound: 'solid'
  });

  register({
    key: 'pressure_plate', cat: 'machines', state: STATE.SOLID, density: 5.0,
    color: [196, 164, 88], varAmt: 5, pattern: 'metal',
    conduct: 0.92, blastResist: 0.78, sound: 'solid'
  });

  register({
    key: 'e_wall', cat: 'machines', state: STATE.SOLID, density: 8.0,
    color: [86, 136, 178], varAmt: 5, pattern: 'scaffold',
    conduct: 0.96, acidResist: true, blastResist: 0.88, sound: 'solid'
  });

  register({
    key: 'wifi', cat: 'machines', state: STATE.SOLID, density: 4.8,
    color: [86, 196, 168], varAmt: 5, pattern: 'wire',
    glow: { r: 92, g: 224, b: 186, strength: 0.25 },
    conduct: 0.95, acidResist: true, blastResist: 0.76, sound: 'solid'
  });

  register({
    key: 'water_wheel', cat: 'machines', state: STATE.SOLID, density: 5.2,
    color: [132, 168, 124], varAmt: 6, pattern: 'turbine',
    conduct: 0.95, acidResist: true, blastResist: 0.76, sound: 'solid'
  });

  register({
    key: 'wind_turbine', cat: 'machines', state: STATE.SOLID, density: 5.2,
    color: [182, 206, 218], varAmt: 5, pattern: 'turbine',
    conduct: 0.95, acidResist: true, blastResist: 0.76, sound: 'solid'
  });

  register({
    key: 'sprinkler', cat: 'machines', state: STATE.SOLID, density: 5.5,
    color: [82, 152, 196], varAmt: 6, pattern: 'metal',
    conduct: 0.8, acidResist: true, blastResist: 0.82, sound: 'liquid'
  });

  register({
    key: 'crusher', cat: 'machines', state: STATE.SOLID, density: 7.5,
    color: [148, 118, 98], varAmt: 6, pattern: 'turbine',
    conduct: 0.82, acidResist: true, blastResist: 0.88, sound: 'solid'
  });

  register({
    key: 'control_rod', cat: 'machines', state: STATE.SOLID, density: 8.5,
    color: [78, 86, 102], varAmt: 6, pattern: 'rod',
    conduct: 0.82, heatConduct: 0.34, acidResist: true, blastResist: 0.88,
    radBlock: 1.0, sound: 'solid'
  });

  register({
    key: 'steam_turbine', cat: 'machines', state: STATE.SOLID, density: 6.5,
    color: [122, 162, 186], varAmt: 6, pattern: 'turbine',
    conduct: 0.98, heatConduct: 0.3, acidResist: true, blastResist: 0.84, sound: 'solid'
  });

  register({
    key: 'condenser', cat: 'machines', state: STATE.SOLID, density: 5.8,
    color: [86, 168, 186], varAmt: 6, pattern: 'metal', temp: 16,
    glow: { r: 108, g: 212, b: 234, strength: 0.24 },
    conduct: 0.7, heatConduct: 0.44, acidResist: true, blastResist: 0.82, sound: 'solid'
  });

  register({
    key: 'heat_exchanger', cat: 'machines', state: STATE.SOLID, density: 7.2,
    color: [192, 132, 96], varAmt: 6, pattern: 'wire',
    conduct: 0.5, heatConduct: 0.78, acidResist: true, blastResist: 0.86,
    radBlock: 0.55, sound: 'solid'
  });

  register({
    key: 'pump', cat: 'machines', state: STATE.SOLID, density: 6.0,
    color: [72, 138, 164], varAmt: 6, pattern: 'turbine',
    conduct: 0.82, acidResist: true, blastResist: 0.82, sound: 'liquid'
  });

  register({
    key: 'heater', cat: 'machines', state: STATE.SOLID, density: 5.0,
    color: [192, 92, 68], varAmt: 7, pattern: 'metal', temp: 260,
    glow: { r: 238, g: 102, b: 56, strength: 0.42 },
    conduct: 0.85, heatConduct: 0.45, blastResist: 0.8, acidResist: true, sound: 'solid'
  });

  register({
    key: 'cooler', cat: 'machines', state: STATE.SOLID, density: 5.0,
    color: [86, 156, 192], varAmt: 7, pattern: 'metal', temp: -65,
    glow: { r: 112, g: 196, b: 238, strength: 0.34 },
    conduct: 0.85, heatConduct: 0.45, blastResist: 0.8, acidResist: true, sound: 'solid'
  });

  register({
    key: 'fan', cat: 'machines', state: STATE.SOLID, density: 5.0,
    color: [122, 146, 156], varAmt: 6, pattern: 'turbine',
    conduct: 0.8, blastResist: 0.78, sound: 'solid'
  });

  register({
    key: 'spout', cat: 'machines', state: STATE.SOLID, density: 6.0,
    color: [94, 152, 178], varAmt: 7, pattern: 'metal',
    acidResist: true, blastResist: 0.85, sound: 'liquid'
  });

  register({
    key: 'drain', cat: 'machines', state: STATE.SOLID, density: 6.0,
    color: [96, 108, 118], varAmt: 6, pattern: 'wire',
    acidResist: true, blastResist: 0.85, sound: 'solid'
  });

  register({
    key: 'sensor', cat: 'machines', state: STATE.SOLID, density: 4.5,
    color: [176, 146, 86], varAmt: 5, pattern: 'metal',
    conduct: 0.9, acidResist: true, blastResist: 0.76, sound: 'solid'
  });

  register({
    key: 'conveyor_r', cat: 'machines', state: STATE.SOLID, density: 5.5,
    color: [108, 116, 128], varAmt: 5, pattern: 'wire',
    conduct: 0.7, blastResist: 0.8, sound: 'solid'
  });

  register({
    key: 'conveyor_l', cat: 'machines', state: STATE.SOLID, density: 5.5,
    color: [118, 108, 128], varAmt: 5, pattern: 'wire',
    conduct: 0.7, blastResist: 0.8, sound: 'solid'
  });

  register({
    key: 'magnet', cat: 'machines', state: STATE.SOLID, density: 7.0,
    color: [188, 78, 76], varAmt: 6, pattern: 'metal',
    conduct: 0.75, acidResist: true, blastResist: 0.88, sound: 'solid'
  });

  register({
    key: 'cloner', cat: 'machines', state: STATE.SOLID, density: 9.0,
    color: [212, 174, 88], varAmt: 8, pattern: 'wire',
    glow: { r: 228, g: 186, b: 88, strength: 0.28 },
    acidResist: true, blastResist: 0.95, sound: 'solid'
  });

  register({
    key: 'pipe', cat: 'machines', state: STATE.SOLID, density: 6.0,
    color: [112, 128, 142], varAmt: 6, pattern: 'metal',
    acidResist: true, blastResist: 0.85, sound: 'solid'
  });

  register({
    key: 'spring', cat: 'machines', state: STATE.SOLID, density: 4.5,
    color: [224, 134, 78], varAmt: 7, pattern: 'wire',
    blastResist: 0.8, sound: 'solid'
  });

  register({
    key: 'launcher', cat: 'machines', state: STATE.SOLID, density: 6.5,
    color: [212, 104, 72], varAmt: 6, pattern: 'metal',
    conduct: 0.85, acidResist: true, blastResist: 0.88, sound: 'solid'
  });

  register({
    key: 'portal_blue', cat: 'machines', state: STATE.SOLID, density: 10.0,
    color: [84, 176, 242], varAmt: 10,
    glow: { r: 84, g: 182, b: 255, strength: 0.82 },
    acidResist: true, blastResist: 1.0, sound: 'gas'
  });

  register({
    key: 'portal_orange', cat: 'machines', state: STATE.SOLID, density: 10.0,
    color: [244, 152, 68], varAmt: 10,
    glow: { r: 255, g: 152, b: 64, strength: 0.82 },
    acidResist: true, blastResist: 1.0, sound: 'gas'
  });

  // =========================================================================
  // 11. SPECIAL & WONDER
  // =========================================================================
  register({
    key: 'void', cat: 'special', state: STATE.SOLID, density: 10.0,
    color: [26, 20, 34], varAmt: 4,
    acidResist: true, blastResist: 1.0, radBlock: 1.0, sound: 'gas'
  });

  register({
    key: 'black_hole', cat: 'special', state: STATE.SOLID, density: 10.0,
    color: [44, 24, 62], varAmt: 8,
    glow: { r: 146, g: 82, b: 224, strength: 0.78 },
    acidResist: true, blastResist: 1.0, radBlock: 1.0, sound: 'gas'
  });

  register({
    key: 'white_hole', cat: 'special', state: STATE.SOLID, density: 10.0,
    color: [238, 244, 255], varAmt: 6,
    glow: { r: 214, g: 234, b: 255, strength: 0.96 },
    acidResist: true, blastResist: 1.0, sound: 'gas'
  });

  register({
    key: 'repulsor', cat: 'special', state: STATE.SOLID, density: 9.0,
    color: [112, 224, 212], varAmt: 6, pattern: 'crystal',
    glow: { r: 96, g: 236, b: 222, strength: 0.62 },
    acidResist: true, blastResist: 0.96, sound: 'gas'
  });

  register({
    key: 'bouncy_ball', cat: 'special', state: STATE.POWDER, density: 1.2,
    palette: [[244, 86, 112], [78, 214, 168], [248, 202, 68], [108, 168, 250], [214, 112, 244]],
    varAmt: 5, windFactor: 0.45, sound: 'solid'
  });

  register({
    key: 'rainbow_sand', cat: 'special', state: STATE.POWDER, density: 2.0,
    palette: [
      [242, 98, 108], [246, 164, 78], [246, 224, 92],
      [112, 212, 134], [96, 182, 242], [186, 124, 238]
    ],
    varAmt: 6, windFactor: 0.62, sound: 'powder'
  });

  register({
    key: 'ice_nine', cat: 'special', state: STATE.SOLID, density: 1.4,
    color: [126, 218, 252], varAmt: 7, pattern: 'crystal', temp: -40,
    glow: { r: 108, g: 216, b: 255, strength: 0.64 },
    tempHigh: 45, stateHigh: 'water', blastResist: 0.45, sound: 'solid'
  });

  register({
    key: 'nanobots', cat: 'special', state: STATE.CREATURE, density: 1.6,
    palette: [[112, 226, 218], [164, 242, 236], [86, 198, 206]],
    varAmt: 8, glow: { r: 102, g: 234, b: 226, strength: 0.45 },
    conduct: 0.8, acidResist: true, sound: 'gas'
  });

  register({
    key: 'antimatter', cat: 'special', state: STATE.POWDER, density: 0.6,
    palette: [[252, 118, 224], [255, 228, 252], [198, 92, 248]],
    varAmt: 10, glow: { r: 252, g: 112, b: 232, strength: 1.0 },
    windFactor: 0.8, acidResist: true, sound: 'gas'
  });

  register({
    key: 'strange_matter', cat: 'special', state: STATE.POWDER, density: 4.0,
    palette: [[96, 232, 212], [168, 122, 246], [116, 244, 186]],
    varAmt: 12, glow: { r: 118, g: 236, b: 214, strength: 0.72 },
    acidResist: true, blastResist: 0.7, windFactor: 0.3, sound: 'gas'
  });

  register({
    key: 'stasis', cat: 'special', state: STATE.SOLID, density: 10.0,
    color: [122, 204, 218], varAmt: 6, alpha: 0.78, pattern: 'crystal',
    glow: { r: 124, g: 218, b: 238, strength: 0.5 },
    heatConduct: 0, acidResist: true, blastResist: 0.98, sound: 'solid'
  });

  register({
    key: 'superconductor', cat: 'special', state: STATE.SOLID, density: 6.2,
    color: [118, 206, 242], varAmt: 6, pattern: 'metal', temp: -80,
    glow: { r: 126, g: 218, b: 255, strength: 0.44 },
    conduct: 1.0, heatConduct: 0.6, acidResist: true, blastResist: 0.9, sound: 'solid'
  });

  register({
    key: 'midas', cat: 'special', state: STATE.POWDER, density: 3.4,
    palette: [[252, 214, 86], [244, 184, 52], [255, 236, 138]],
    varAmt: 8, glow: { r: 255, g: 212, b: 84, strength: 0.66 },
    windFactor: 0.55, sound: 'powder'
  });

  register({
    key: 'life_seed', cat: 'special', state: STATE.POWDER, density: 1.1,
    palette: [[126, 238, 146], [248, 218, 114], [122, 224, 212]],
    varAmt: 8, glow: { r: 138, g: 244, b: 162, strength: 0.64 },
    organic: true, windFactor: 0.6, sound: 'gas'
  });

  register({
    key: 'crystal', cat: 'special', state: STATE.SOLID, density: 3.0,
    palette: [[166, 126, 224], [192, 148, 242], [134, 186, 232]],
    varAmt: 10, pattern: 'crystal',
    glow: { r: 178, g: 142, b: 244, strength: 0.46 },
    acidResist: true, blastResist: 0.6, shatterInto: 'glitter', sound: 'solid'
  });

  register({
    key: 'gray_goo', cat: 'special', state: STATE.POWDER, density: 2.2,
    color: [148, 154, 156], varAmt: 18,
    tempHigh: 900, stateHigh: 'smoke', windFactor: 0.35, sound: 'powder'
  });

  register({
    key: 'fairy_dust', cat: 'special', state: STATE.POWDER, density: 0.35, buoyant: true,
    palette: [[252, 224, 134], [244, 162, 206], [166, 236, 224]],
    varAmt: 8,
    glow: { r: 255, g: 210, b: 172, strength: 0.78 },
    windFactor: 1.2, sound: 'gas'
  });

  register({
    key: 'star_dust', cat: 'special', state: STATE.GAS, density: -0.02,
    palette: [[254, 234, 156], [176, 212, 255], [246, 178, 242], [164, 246, 224]],
    varAmt: 8, alpha: 0.85,
    glow: { r: 224, g: 218, b: 255, strength: 0.72 },
    windFactor: 1.15, sound: 'gas'
  });

  register({
    key: 'glitter', cat: 'special', state: STATE.POWDER, density: 0.5, buoyant: true,
    palette: [[252, 234, 148], [246, 176, 212], [156, 228, 248], [246, 242, 226]],
    varAmt: 10,
    glow: { r: 255, g: 238, b: 184, strength: 0.52 },
    windFactor: 1.05, sound: 'gas'
  });

  register({
    key: 'confetti', cat: 'special', state: STATE.POWDER, density: 0.25, buoyant: true,
    palette: [
      [238, 108, 114], [244, 186, 84], [116, 198, 144],
      [112, 178, 236], [198, 136, 228], [246, 232, 168]
    ],
    varAmt: 4, flammable: 0.65, burnInto: 'ash',
    windFactor: 1.3, sound: 'gas'
  });

  // =========================================================================
  // v3.0 additions. New elements go at the end so saved worlds keep their ids.
  // =========================================================================
  register({
    key: 'dynamite', cat: 'explosives', state: STATE.POWDER, density: 1.9,
    color: [196, 52, 44], varAmt: 10, pattern: 'rod', sound: 'powder'
  });
  register({
    key: 'grenade', cat: 'explosives', state: STATE.POWDER, density: 2.6,
    palette: [[92, 112, 62], [78, 96, 52]], varAmt: 8, sound: 'solid'
  });
  register({
    key: 'rocket', cat: 'explosives', state: STATE.POWDER, density: 1.6,
    color: [214, 220, 228], varAmt: 6, sound: 'solid'
  });
  register({
    key: 'ice_bomb', cat: 'explosives', state: STATE.POWDER, density: 1.7,
    palette: [[136, 214, 250], [186, 236, 255]], varAmt: 8,
    glow: { r: 130, g: 208, b: 255, strength: 0.4 }, sound: 'solid'
  });
  register({
    key: 'water_bomb', cat: 'explosives', state: STATE.POWDER, density: 1.2,
    palette: [[58, 128, 232], [96, 160, 244]], varAmt: 8, sound: 'liquid'
  });
  register({
    key: 'seed_bomb', cat: 'explosives', state: STATE.POWDER, density: 1.6,
    palette: [[132, 98, 60], [118, 160, 70]], varAmt: 10, sound: 'powder'
  });
  register({
    key: 'implosion_bomb', cat: 'explosives', state: STATE.POWDER, density: 3.2,
    palette: [[72, 40, 108], [112, 64, 168]], varAmt: 8,
    glow: { r: 170, g: 100, b: 255, strength: 0.6 }, sound: 'solid'
  });

  register({
    key: 'paint', cat: 'liquids', state: STATE.LIQUID, density: 1.15, dispersion: 2, viscosity: 0.34,
    palette: [[236, 72, 92], [246, 150, 40], [248, 214, 60], [72, 190, 96], [62, 150, 232], [164, 92, 220]],
    varAmt: 4, sound: 'liquid'
  });
  register({
    key: 'dried_paint', cat: 'liquids', hidden: true, state: STATE.SOLID, density: 1.4,
    palette: [[222, 68, 88], [232, 142, 38], [234, 202, 56], [68, 178, 90], [58, 140, 218], [154, 86, 206]],
    varAmt: 4, flammable: 0.08, burnInto: 'ash', blastResist: 0.2, sound: 'solid'
  });
  register({
    key: 'ferrofluid', cat: 'liquids', state: STATE.LIQUID, density: 2.0, dispersion: 3, viscosity: 0.18,
    palette: [[30, 30, 38], [46, 46, 58], [20, 20, 28]], varAmt: 6, conduct: 0.5, sound: 'liquid'
  });
  register({
    key: 'resin', cat: 'liquids', state: STATE.LIQUID, density: 1.2, dispersion: 1, viscosity: 0.82,
    tempVisc: true, color: [212, 142, 40], varAmt: 10, alpha: 0.9, flammable: 0.3, burnInto: 'smoke',
    sound: 'liquid'
  });
  register({
    key: 'kerosene', cat: 'liquids', state: STATE.LIQUID, density: 0.8, dispersion: 5, viscosity: 0.12,
    color: [198, 190, 126], varAmt: 6, alpha: 0.82, flammable: 0.62, burnTemp: 190, burnInto: 'fire',
    sound: 'liquid'
  });
  register({
    key: 'glow_water', cat: 'liquids', state: STATE.LIQUID, density: 1.0, dispersion: 6, viscosity: 0.08,
    color: [52, 232, 190], varAmt: 10, alpha: 0.9,
    glow: { r: 70, g: 255, b: 200, strength: 0.8 }, tempHigh: 100, stateHigh: 'steam', sound: 'liquid'
  });

  register({
    key: 'fertilizer', cat: 'chemistry', state: STATE.POWDER, density: 1.6,
    palette: [[150, 128, 82], [176, 156, 104], [120, 102, 66]], varAmt: 10,
    windFactor: 0.4, sound: 'powder'
  });
  register({
    key: 'extinguisher', cat: 'chemistry', state: STATE.POWDER, density: 0.9,
    palette: [[244, 240, 246], [232, 214, 232]], varAmt: 6, windFactor: 0.8, sound: 'powder'
  });
  register({
    key: 'iron_filings', cat: 'chemistry', state: STATE.POWDER, density: 3.4,
    palette: [[96, 98, 104], [128, 130, 136], [70, 72, 80]], varAmt: 10, conduct: 0.9, sound: 'powder'
  });
  register({
    key: 'pop_rocks', cat: 'food', state: STATE.POWDER, density: 1.5,
    palette: [[244, 92, 150], [250, 140, 190], [190, 70, 200]], varAmt: 10, edible: true, sound: 'powder'
  });
  register({
    key: 'mystery_powder', cat: 'special', state: STATE.POWDER, density: 1.3,
    palette: [[180, 120, 255], [255, 140, 190], [120, 220, 255], [255, 210, 110]], varAmt: 6,
    glow: { r: 200, g: 150, b: 255, strength: 0.35 }, sound: 'powder'
  });

  register({
    key: 'zombie', cat: 'life', state: STATE.CREATURE, density: 1.05,
    color: [126, 168, 90], varAmt: 10, flammable: 0.3, burnInto: 'ash', organic: true, sound: 'solid'
  });
  register({
    key: 'rabbit', cat: 'life', state: STATE.CREATURE, density: 0.9,
    color: [232, 226, 216], varAmt: 8, flammable: 0.35, burnInto: 'cooked_meat', organic: true, sound: 'solid'
  });
  register({
    key: 'penguin', cat: 'life', state: STATE.CREATURE, density: 0.95,
    palette: [[40, 46, 62], [52, 60, 80]], varAmt: 4, flammable: 0.2, burnInto: 'cooked_meat',
    organic: true, sound: 'solid'
  });
  register({
    key: 'lily_pad', cat: 'life', state: STATE.POWDER, density: 0.2, buoyant: true,
    palette: [[72, 156, 74], [90, 176, 82]], varAmt: 8, flammable: 0.2, burnInto: 'ash',
    organic: true, sound: 'powder'
  });
  register({
    key: 'dandelion', cat: 'life', state: STATE.SOLID, density: 0.6,
    color: [250, 214, 62], varAmt: 8, flammable: 0.6, burnInto: 'ash', organic: true, sound: 'solid'
  });
  register({
    key: 'cherry_sapling', cat: 'life', state: STATE.SOLID, density: 1.0,
    color: [206, 118, 140], varAmt: 8, flammable: 0.3, burnInto: 'ember', organic: true, sound: 'solid'
  });
  register({
    key: 'blossom', cat: 'life', hidden: true, state: STATE.SOLID, density: 0.4,
    palette: [[246, 172, 200], [252, 200, 218], [232, 138, 178]], varAmt: 8,
    flammable: 0.5, burnInto: 'ash', blastResist: 0.05, organic: true, sound: 'solid'
  });
  register({
    key: 'pine_sapling', cat: 'life', state: STATE.SOLID, density: 1.0,
    color: [62, 116, 76], varAmt: 8, flammable: 0.35, burnInto: 'ember', organic: true, sound: 'solid'
  });
  register({
    key: 'pine_needles', cat: 'life', hidden: true, state: STATE.SOLID, density: 0.45,
    palette: [[40, 98, 70], [52, 116, 82], [34, 84, 62]], varAmt: 8,
    flammable: 0.5, burnInto: 'ember', blastResist: 0.05, organic: true, sound: 'solid'
  });

  register({
    key: 'ball_lightning', cat: 'energy', state: STATE.ENERGY, density: -0.01,
    palette: [[200, 232, 255], [140, 188, 255]], varAmt: 10,
    glow: { r: 150, g: 200, b: 255, strength: 1.0 }, temp: 600, sound: 'gas'
  });
  register({
    key: 'mini_sun', cat: 'energy', state: STATE.SOLID, density: 4.0,
    palette: [[255, 236, 120], [255, 196, 60], [255, 250, 200]], varAmt: 10,
    glow: { r: 255, g: 210, b: 90, strength: 1.0 }, temp: 900, blastResist: 1.0, acidResist: true,
    sound: 'solid'
  });
  register({
    key: 'wisp', cat: 'energy', state: STATE.ENERGY, density: -0.01,
    color: [120, 250, 220], varAmt: 10,
    glow: { r: 80, g: 240, b: 210, strength: 0.9 }, sound: 'gas'
  });

  register({
    key: 'geyser', cat: 'machines', state: STATE.SOLID, density: 3.5,
    color: [110, 138, 156], varAmt: 8, pattern: 'concrete', blastResist: 0.8, sound: 'solid'
  });
  register({
    key: 'volcano_vent', cat: 'machines', state: STATE.SOLID, density: 3.8,
    color: [92, 56, 52], varAmt: 10, pattern: 'stone', blastResist: 1.0, sound: 'solid'
  });
  register({
    key: 'firework_battery', cat: 'machines', state: STATE.SOLID, density: 2.4,
    color: [120, 74, 150], varAmt: 8, pattern: 'metal', sound: 'solid'
  });

  // =========================================================================
  // Discoverable Almanac Recipes (Sandboxels / Alchemy Progression!)
  // =========================================================================
  const RECIPES = [
    { id: 'foam_volcano',   result: 'foam',             a: 'baking_soda',    b: 'vinegar' },
    { id: 'soda_geyser',    result: 'foam',             a: 'mentos',         b: 'soda' },
    { id: 'electrolysis',   result: 'hydrogen',         a: 'water',          b: 'spark' },
    { id: 'soap_making',    result: 'soap',             a: 'oil',            b: 'lye' },
    { id: 'thermite_mix',   result: 'thermite',         a: 'rust',           b: 'aluminum' },
    { id: 'gunpowder_mix',  result: 'gunpowder',        a: 'saltpeter',      b: 'charcoal' },
    { id: 'make_glass',     result: 'glass',            a: 'sand',           b: 'fire' },
    { id: 'make_bronze',    result: 'bronze',           a: 'copper',         b: 'tin' },
    { id: 'make_brass',     result: 'brass',            a: 'copper',         b: 'zinc' },
    { id: 'make_concrete',  result: 'concrete',         a: 'cement',         b: 'water' },
    { id: 'copper_patina',  result: 'oxidized_copper',  a: 'copper',         b: 'water' },
    { id: 'make_basalt',    result: 'basalt',           a: 'lava',           b: 'water' },
    { id: 'make_pumice',    result: 'pumice',           a: 'lava',           b: 'snow' },
    { id: 'make_obsidian',  result: 'obsidian',         a: 'lava',           b: 'salt_water' },
    { id: 'make_amber',     result: 'amber',            a: 'sap',            b: 'fire' },
    { id: 'melt_gallium',   result: 'molten_gallium',   a: 'gallium',        b: 'fire' },
    { id: 'make_chlorine',  result: 'chlorine',         a: 'bleach',         b: 'acid' },
    { id: 'make_quicklime', result: 'quicklime',        a: 'limestone',      b: 'fire' },
    { id: 'make_dough',     result: 'dough',            a: 'flour',          b: 'water' },
    { id: 'bake_bread',     result: 'bread',            a: 'dough',          b: 'fire' },
    { id: 'make_toast',     result: 'toast',            a: 'bread',          b: 'fire' },
    { id: 'make_cake',      result: 'cake',             a: 'batter',         b: 'fire' },
    { id: 'make_pizza',     result: 'pizza',            a: 'dough',          b: 'sauce' },
    { id: 'fry_donut',      result: 'donut',            a: 'dough',          b: 'cooking_oil' },
    { id: 'fry_egg',        result: 'fried_egg',        a: 'egg',            b: 'fire' },
    { id: 'fry_fries',      result: 'fries',            a: 'potato',         b: 'cooking_oil' },
    { id: 'cook_rice',      result: 'cooked_rice',      a: 'rice',           b: 'steam' },
    { id: 'cook_beans',     result: 'cooked_beans',     a: 'beans',          b: 'steam' },
    { id: 'cook_pasta',     result: 'cooked_pasta',     a: 'pasta',          b: 'steam' },
    { id: 'cook_soup',      result: 'soup',             a: 'broth',          b: 'potato' },
    { id: 'brew_coffee',    result: 'coffee',           a: 'coffee_powder',  b: 'water' },
    { id: 'brew_tea',       result: 'tea',              a: 'tea_leaf',       b: 'water' },
    { id: 'make_wine',      result: 'wine',             a: 'grape',          b: 'yeast' },
    { id: 'make_cheese',    result: 'cheese',           a: 'milk',           b: 'vinegar' },
    { id: 'make_jam',       result: 'jam',              a: 'berry',          b: 'sugar' },
    { id: 'make_caramel',   result: 'caramel',          a: 'sugar',          b: 'fire' },
    { id: 'pop_popcorn',    result: 'popcorn',          a: 'popcorn_kernel', b: 'fire' },
    { id: 'roast_mallow',   result: 'toasted_mallow',   a: 'marshmallow',    b: 'fire' },
    { id: 'cook_meat',      result: 'cooked_meat',      a: 'meat',           b: 'fire' },
    { id: 'cook_bacon',     result: 'cooked_bacon',     a: 'bacon',          b: 'fire' },
    { id: 'potassium_boom', result: 'purple_fire',      a: 'potassium',      b: 'water' },
    { id: 'make_rainbow',   result: 'rainbow',          a: 'sunlight',       b: 'water' },
    { id: 'make_brick',     result: 'brick',            a: 'clay',           b: 'fire' },
    { id: 'make_corium',    result: 'corium',           a: 'fuel_rod',       b: 'fire' },
    { id: 'origin_of_life', result: 'algae',            a: 'primordial_soup',b: 'lightning' },
    { id: 'make_dynamite',  result: 'dynamite',         a: 'nitro',          b: 'sawdust' },
    { id: 'make_fertilizer',result: 'fertilizer',       a: 'saltpeter',      b: 'ash' },
    { id: 'make_ferrofluid',result: 'ferrofluid',       a: 'iron_filings',   b: 'oil' },
    { id: 'make_glow_water',result: 'glow_water',       a: 'water',          b: 'firefly' },
    { id: 'make_pop_rocks', result: 'pop_rocks',        a: 'candy',          b: 'soda' },
    { id: 'make_ice_bomb',  result: 'ice_bomb',         a: 'bomb',           b: 'liquid_nitrogen' },
    { id: 'make_water_bomb',result: 'water_bomb',       a: 'balloon',        b: 'water' },
    { id: 'make_seed_bomb', result: 'seed_bomb',        a: 'gunpowder',      b: 'seed' },
    { id: 'make_paint',     result: 'paint',            a: 'oil',            b: 'rainbow_sand' },
    { id: 'make_resin',     result: 'resin',            a: 'sap',            b: 'alcohol' },
    { id: 'make_extinguisher', result: 'extinguisher',  a: 'baking_soda',    b: 'salt' },
    { id: 'make_mini_sun',  result: 'mini_sun',         a: 'hydrogen',       b: 'plasma' },
    { id: 'make_ball_lightning', result: 'ball_lightning', a: 'plasma',      b: 'lightning' },
    { id: 'make_filings',   result: 'iron_filings',     a: 'rust',           b: 'charcoal' },
    { id: 'outbreak',       result: 'zombie',           a: 'human',          b: 'virus' },
    { id: 'make_lily_pad',  result: 'lily_pad',         a: 'algae',          b: 'flower' },
    { id: 'make_wisp',      result: 'wisp',             a: 'firefly',        b: 'fog' }
  ];

  // The pairs above that did not already react. a turns into the result.
  function addReaction(a, b, to1, to2, chance) {
    const el = list[ID[a]];
    el.reactions = Object.assign({}, el.reactions, { [b]: { to1, to2, chance } });
  }
  for (const r of RECIPES.slice(45)) {
    addReaction(r.a, r.b, r.result, 'empty', r.id === 'outbreak' ? 0.06 : 0.12);
  }

  // Map result key -> recipe indices for instant discovery notifications
  const RECIPE_BY_RESULT = Object.create(null);
  for (let i = 0; i < RECIPES.length; i++) {
    const rec = RECIPES[i];
    if (!RECIPE_BY_RESULT[rec.result]) RECIPE_BY_RESULT[rec.result] = [];
    RECIPE_BY_RESULT[rec.result].push(rec);
  }

  // Resolve string targets & numeric pattern codes
  for (let i = 0; i < list.length; i++) {
    const el = list[i];
    el.stateHighId = el.stateHigh ? (ID[el.stateHigh] || 0) : 0;
    el.stateLowId = el.stateLow ? (ID[el.stateLow] || 0) : 0;
    el.burnIntoId = el.burnInto ? (ID[el.burnInto] || 0) : 0;
    el.shatterIntoId = el.shatterInto ? (ID[el.shatterInto] || 0) : 0;
    el.patternCode = el.pattern ? (PATTERN_MAP[el.pattern] || 0) : 0;

    if (el.reactions) {
      const compiled = Object.create(null);
      for (const nKey in el.reactions) {
        const nId = ID[nKey];
        if (!nId) continue;
        const r = el.reactions[nKey];
        compiled[nId] = {
          to1: r.to1 === 'empty' ? 0 : (ID[r.to1] || el.id),
          to2: r.to2 === 'empty' ? 0 : (ID[r.to2] || nId),
          chance: r.chance != null ? r.chance : 0.2,
          sound: r.sound || null
        };
      }
      el.compiledReactions = compiled;
    } else {
      el.compiledReactions = null;
    }
  }

  // Pre-cached category lists for instant tab switches
  const byCategoryCache = Object.create(null);
  for (let c = 0; c < CATEGORIES.length; c++) {
    const cat = CATEGORIES[c];
    byCategoryCache[cat] = list.filter(e => e.id !== 0 && !e.hidden && e.cat === cat);
  }
  const searchableCache = list.filter(e =>
    e.id !== 0 && e.key !== 'human_head' && e.key !== 'laser_beam' &&
    e.key !== 'firework_spark' && e.key !== 'cluster_sub'
  );

  function getByCategory(cat) {
    return byCategoryCache[cat] || [];
  }

  function getSearchable() {
    return searchableCache;
  }

  function getSwatchCss(elem) {
    if (elem.palette && elem.palette.length >= 2) {
      const a = elem.palette[0];
      const b = elem.palette[1];
      return `linear-gradient(135deg, rgb(${a[0]},${a[1]},${a[2]}) 0%, rgb(${b[0]},${b[1]},${b[2]}) 100%)`;
    }
    const c = elem.palette ? elem.palette[0] : elem.color;
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  }

  function getBaseRgb(elem) {
    return elem.palette ? elem.palette[0] : elem.color;
  }

  return {
    CATEGORIES,
    STATE,
    PATTERN,
    RECIPES,
    RECIPE_BY_RESULT,
    list,
    byKey,
    ID,
    getByCategory,
    getSearchable,
    getSwatchCss,
    getBaseRgb
  };
})();
