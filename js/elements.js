/* ==========================================================================
   Dorvim Sandbox — Handcrafted Element Registry & Realistic Chemistry
   240+ richly interactive elements across 10 categories with nuclear physics,
   oxidation, shockwave shattering, realistic wind coupling & curated palettes
   ========================================================================== */

window.DorvimElements = (function () {
  const CATEGORIES = [
    'terrain',
    'liquids',
    'weather',
    'life',
    'food',
    'building',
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

  // Numeric pattern codes (eliminates string comparisons in render inner loop)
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
    CRYSTAL: 12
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
    crystal: PATTERN.CRYSTAL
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
    color: [24, 28, 36],
    varAmt: 0,
    heatConduct: 0.08,
    acidResist: true
  });

  // =========================================================================
  // 1. TERRAIN / LAND (21 visible + 1 hidden)
  // =========================================================================
  register({
    key: 'sand', cat: 'terrain', state: STATE.POWDER, density: 2.1,
    color: [224, 192, 128], varAmt: 16, tempHigh: 1400, stateHigh: 'molten_glass',
    windFactor: 0.62, sound: 'powder',
    reactions: {
      water: { to1: 'wet_sand', to2: 'empty', chance: 0.12 }
    }
  });

  register({
    key: 'wet_sand', cat: 'terrain', hidden: true, state: STATE.POWDER, density: 2.25,
    color: [176, 142, 88], varAmt: 13, tempHigh: 95, stateHigh: 'sand',
    tempLow: -4, stateLow: 'ice', windFactor: 0.18, sound: 'powder'
  });

  register({
    key: 'dirt', cat: 'terrain', state: STATE.POWDER, density: 1.9,
    color: [128, 92, 64], varAmt: 16, tempHigh: 1200, stateHigh: 'rock',
    windFactor: 0.42, sound: 'powder',
    reactions: {
      water: { to1: 'mud', to2: 'empty', chance: 0.16 }
    }
  });

  register({
    key: 'mud', cat: 'terrain', state: STATE.LIQUID, density: 1.75, dispersion: 1,
    color: [92, 66, 46], varAmt: 12, tempHigh: 105, stateHigh: 'dirt',
    tempLow: -3, stateLow: 'dirt', windFactor: 0.14, sound: 'liquid'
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
    key: 'snow', cat: 'terrain', state: STATE.POWDER, density: 0.65,
    color: [236, 242, 248], varAmt: 8, temp: -6, tempHigh: 2, stateHigh: 'water',
    windFactor: 0.92, heatConduct: 0.2, sound: 'powder'
  });

  register({
    key: 'ice', cat: 'terrain', state: STATE.SOLID, density: 0.92,
    color: [158, 214, 236], varAmt: 9, alpha: 0.9, pattern: 'glass',
    temp: -12, tempHigh: 2, stateHigh: 'water', heatConduct: 0.24,
    blastResist: 0.22, shatterInto: 'snow', sound: 'solid'
  });

  register({
    key: 'moss', cat: 'terrain', state: STATE.SOLID, density: 1.1,
    color: [92, 148, 76], varAmt: 16, flammable: 0.25, burnTemp: 220, burnInto: 'ash',
    organic: true, sound: 'powder'
  });

  register({
    key: 'ash', cat: 'terrain', state: STATE.POWDER, density: 0.72,
    color: [130, 126, 123], varAmt: 14, windFactor: 0.88, sound: 'powder',
    reactions: {
      water: { to1: 'mud', to2: 'empty', chance: 0.08 }
    }
  });

  register({
    key: 'gold', cat: 'terrain', state: STATE.POWDER, density: 6.0,
    color: [236, 192, 74], varAmt: 14, conduct: 0.96, heatConduct: 0.44,
    tempHigh: 1064, stateHigh: 'molten_metal', acidResist: true, blastResist: 0.55,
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
    varAmt: 10, pattern: 'stone', tempHigh: 900, stateHigh: 'ash',
    blastResist: 0.46, radBlock: 0.3, shatterInto: 'gravel', heatConduct: 0.14, sound: 'solid',
    reactions: {
      acid: { to1: 'co2', to2: 'water', chance: 0.28, sound: 'sizzle' }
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
    key: 'sulfur', cat: 'terrain', state: STATE.POWDER, density: 1.75,
    color: [228, 212, 68], varAmt: 12, flammable: 0.72, burnTemp: 195,
    burnInto: 'blue_fire', windFactor: 0.55, sound: 'powder',
    reactions: {
      charcoal: { to1: 'gunpowder', to2: 'gunpowder', chance: 0.04 }
    }
  });

  register({
    key: 'quicksand', cat: 'terrain', state: STATE.LIQUID, density: 1.65, dispersion: 1,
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
    key: 'diamond', cat: 'terrain', state: STATE.SOLID, density: 3.5,
    palette: [[182, 236, 250], [218, 246, 255], [154, 216, 244]],
    varAmt: 6, alpha: 0.84, pattern: 'crystal',
    glow: { r: 192, g: 238, b: 255, strength: 0.34 },
    tempHigh: 3500, stateHigh: 'co2', heatConduct: 0.55,
    acidResist: true, blastResist: 0.96, radBlock: 0.35, sound: 'solid'
  });

  // =========================================================================
  // 2. LIQUIDS (21 visible + 3 hidden)
  // =========================================================================
  register({
    key: 'water', cat: 'liquids', state: STATE.LIQUID, density: 1.0, dispersion: 5,
    color: [74, 158, 204], varAmt: 9, alpha: 0.86, temp: 20,
    tempHigh: 100, stateHigh: 'steam', tempLow: 0, stateLow: 'ice',
    conduct: 0.45, heatConduct: 0.28, radBlock: 0.35, windFactor: 0.65, sound: 'liquid',
    reactions: {
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.55, sound: 'sizzle' },
      fire: { to1: 'steam', to2: 'empty', chance: 0.65, sound: 'sizzle' },
      blue_fire: { to1: 'steam', to2: 'empty', chance: 0.55, sound: 'sizzle' },
      ember: { to1: 'steam', to2: 'charcoal', chance: 0.45, sound: 'sizzle' },
      salt: { to1: 'salt_water', to2: 'empty', chance: 0.3 },
      flour: { to1: 'dough', to2: 'empty', chance: 0.25 },
      cement: { to1: 'wet_concrete', to2: 'wet_concrete', chance: 0.32 },
      iron: { to1: 'water', to2: 'rust', chance: 0.004 },
      sponge: { to1: 'empty', to2: 'wet_sponge', chance: 0.35 }
    }
  });

  register({
    key: 'salt_water', cat: 'liquids', state: STATE.LIQUID, density: 1.08, dispersion: 5,
    color: [64, 144, 182], varAmt: 10, alpha: 0.88, temp: 18,
    tempHigh: 104, stateHigh: 'steam', tempLow: -12, stateLow: 'ice',
    conduct: 0.72, heatConduct: 0.26, radBlock: 0.35, windFactor: 0.62, sound: 'liquid',
    reactions: {
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.55, sound: 'sizzle' },
      fire: { to1: 'steam', to2: 'empty', chance: 0.6, sound: 'sizzle' },
      iron: { to1: 'salt_water', to2: 'rust', chance: 0.012 }
    }
  });

  register({
    key: 'heavy_water', cat: 'liquids', state: STATE.LIQUID, density: 1.12, dispersion: 5,
    color: [56, 138, 212], varAmt: 8, alpha: 0.88, temp: 22,
    tempHigh: 132, stateHigh: 'steam', tempLow: 4, stateLow: 'ice',
    conduct: 0.4, heatConduct: 0.38, radBlock: 0.45, windFactor: 0.58, sound: 'liquid',
    reactions: {
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.5, sound: 'sizzle' },
      fire: { to1: 'steam', to2: 'empty', chance: 0.65, sound: 'sizzle' }
    }
  });

  register({
    key: 'coolant', cat: 'liquids', state: STATE.LIQUID, density: 1.16, dispersion: 5,
    color: [62, 198, 192], varAmt: 8, alpha: 0.9, temp: 10,
    tempHigh: 290, stateHigh: 'steam', tempLow: -45, stateLow: 'ice',
    glow: { r: 78, g: 218, b: 214, strength: 0.24 },
    conduct: 0.15, heatConduct: 0.52, radBlock: 0.4, windFactor: 0.5, sound: 'liquid',
    reactions: {
      fire: { to1: 'coolant', to2: 'empty', chance: 0.7, sound: 'sizzle' },
      lava: { to1: 'steam', to2: 'obsidian', chance: 0.6, sound: 'sizzle' }
    }
  });

  register({
    key: 'oil', cat: 'liquids', state: STATE.LIQUID, density: 0.78, dispersion: 4,
    color: [72, 58, 44], varAmt: 8, alpha: 0.94, flammable: 0.65, burnTemp: 170,
    burnInto: 'smoke', heatConduct: 0.14, windFactor: 0.52, sound: 'liquid'
  });

  register({
    key: 'gasoline', cat: 'liquids', state: STATE.LIQUID, density: 0.71, dispersion: 6,
    color: [204, 174, 86], varAmt: 8, alpha: 0.82, flammable: 0.96, burnTemp: 95,
    burnInto: 'fire', heatConduct: 0.14, windFactor: 0.76, sound: 'liquid'
  });

  register({
    key: 'alcohol', cat: 'liquids', state: STATE.LIQUID, density: 0.79, dispersion: 6,
    color: [198, 224, 238], varAmt: 6, alpha: 0.72, flammable: 0.88, burnTemp: 110,
    burnInto: 'blue_fire', tempHigh: 82, stateHigh: 'methane',
    heatConduct: 0.16, windFactor: 0.75, sound: 'liquid',
    reactions: {
      virus: { to1: 'alcohol', to2: 'empty', chance: 0.75 },
      mold: { to1: 'alcohol', to2: 'empty', chance: 0.75 }
    }
  });

  register({
    key: 'lava', cat: 'liquids', state: STATE.LIQUID, density: 2.8, dispersion: 2,
    palette: [[235, 92, 34], [248, 128, 38], [218, 66, 26]],
    varAmt: 14, temp: 1280, tempLow: 680, stateLow: 'rock',
    glow: { r: 255, g: 112, b: 36, strength: 0.88 },
    heatConduct: 0.34, acidResist: true, windFactor: 0.12, sound: 'liquid',
    reactions: {
      water: { to1: 'obsidian', to2: 'steam', chance: 0.55, sound: 'sizzle' },
      ice: { to1: 'rock', to2: 'steam', chance: 0.5, sound: 'sizzle' },
      snow: { to1: 'rock', to2: 'steam', chance: 0.6, sound: 'sizzle' },
      sand: { to1: 'lava', to2: 'molten_glass', chance: 0.12 }
    }
  });

  register({
    key: 'acid', cat: 'liquids', state: STATE.LIQUID, density: 1.15, dispersion: 4,
    color: [148, 222, 72], varAmt: 12, alpha: 0.9,
    glow: { r: 152, g: 232, b: 74, strength: 0.34 },
    acidResist: true, conduct: 0.5, windFactor: 0.55, sound: 'liquid',
    reactions: {
      bleach: { to1: 'chlorine', to2: 'chlorine', chance: 0.35, sound: 'sizzle' }
    }
  });

  register({
    key: 'bleach', cat: 'liquids', state: STATE.LIQUID, density: 1.11, dispersion: 5,
    color: [232, 238, 214], varAmt: 7, alpha: 0.86, tempHigh: 102, stateHigh: 'chlorine',
    conduct: 0.4, windFactor: 0.6, sound: 'liquid',
    reactions: {
      virus: { to1: 'bleach', to2: 'empty', chance: 0.9 },
      mold: { to1: 'bleach', to2: 'empty', chance: 0.85 },
      algae: { to1: 'bleach', to2: 'empty', chance: 0.65 },
      moss: { to1: 'bleach', to2: 'empty', chance: 0.55 },
      ink: { to1: 'water', to2: 'water', chance: 0.4 },
      acid: { to1: 'chlorine', to2: 'chlorine', chance: 0.35, sound: 'sizzle' }
    }
  });

  register({
    key: 'mercury', cat: 'liquids', state: STATE.LIQUID, density: 8.8, dispersion: 3,
    color: [188, 198, 212], varAmt: 6, alpha: 0.98, temp: 20,
    tempLow: -39, stateLow: 'iron', tempHigh: 357, stateHigh: 'poison_gas',
    conduct: 0.95, heatConduct: 0.36, acidResist: true, radBlock: 0.6,
    windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'tar', cat: 'liquids', state: STATE.LIQUID, density: 1.32, dispersion: 1,
    color: [34, 30, 34], varAmt: 6, alpha: 0.98, flammable: 0.32, burnTemp: 230,
    burnInto: 'smoke', windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'honey', cat: 'liquids', state: STATE.LIQUID, density: 1.42, dispersion: 1,
    color: [226, 160, 42], varAmt: 9, alpha: 0.92,
    tempHigh: 155, stateHigh: 'caramel', edible: true, organic: true,
    windFactor: 0.12, sound: 'liquid'
  });

  register({
    key: 'slime', cat: 'liquids', state: STATE.LIQUID, density: 0.94, dispersion: 1,
    color: [108, 198, 120], varAmt: 10, alpha: 0.86,
    tempHigh: 130, stateHigh: 'steam', windFactor: 0.25, sound: 'liquid'
  });

  register({
    key: 'soap', cat: 'liquids', state: STATE.LIQUID, density: 0.98, dispersion: 4,
    color: [194, 222, 228], varAmt: 10, alpha: 0.84, windFactor: 0.62, sound: 'liquid',
    reactions: {
      water: { to1: 'bubble', to2: 'water', chance: 0.014 }
    }
  });

  register({
    key: 'milk', cat: 'liquids', state: STATE.LIQUID, density: 1.03, dispersion: 4,
    color: [242, 236, 224], varAmt: 5, tempHigh: 105, stateHigh: 'steam',
    tempLow: -2, stateLow: 'ice', edible: true, organic: true,
    windFactor: 0.56, sound: 'liquid',
    reactions: {
      flour: { to1: 'batter', to2: 'empty', chance: 0.25 },
      fire: { to1: 'steam', to2: 'empty', chance: 0.55, sound: 'sizzle' }
    }
  });

  register({
    key: 'juice', cat: 'liquids', state: STATE.LIQUID, density: 1.04, dispersion: 4,
    color: [198, 68, 94], varAmt: 10, alpha: 0.9, tempHigh: 105, stateHigh: 'steam',
    tempLow: -3, stateLow: 'ice', edible: true, organic: true,
    windFactor: 0.58, sound: 'liquid',
    reactions: {
      sugar: { to1: 'jam', to2: 'empty', chance: 0.16 }
    }
  });

  register({
    key: 'ink', cat: 'liquids', state: STATE.LIQUID, density: 1.04, dispersion: 4,
    color: [32, 34, 62], varAmt: 8, alpha: 0.95, tempHigh: 105, stateHigh: 'smoke',
    windFactor: 0.55, sound: 'liquid',
    reactions: {
      water: { to1: 'ink', to2: 'ink', chance: 0.06 }
    }
  });

  register({
    key: 'glue', cat: 'liquids', state: STATE.LIQUID, density: 1.24, dispersion: 1,
    color: [236, 230, 206], varAmt: 6, alpha: 0.92,
    flammable: 0.25, burnTemp: 240, burnInto: 'smoke', windFactor: 0.1, sound: 'liquid'
  });

  register({
    key: 'liquid_nitrogen', cat: 'liquids', state: STATE.LIQUID, density: 0.84, dispersion: 6,
    color: [164, 226, 248], varAmt: 10, alpha: 0.85, temp: -195,
    tempHigh: -110, stateHigh: 'mist', heatConduct: 0.42,
    glow: { r: 150, g: 220, b: 255, strength: 0.28 }, windFactor: 0.72, sound: 'liquid'
  });

  register({
    key: 'liquid_oxygen', cat: 'liquids', state: STATE.LIQUID, density: 1.14, dispersion: 6,
    color: [122, 196, 248], varAmt: 9, alpha: 0.84, temp: -183,
    tempHigh: -90, stateHigh: 'mist', heatConduct: 0.36,
    glow: { r: 112, g: 196, b: 255, strength: 0.32 }, windFactor: 0.68, sound: 'liquid'
  });

  register({
    key: 'molten_glass', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 2.35, dispersion: 1,
    color: [244, 152, 68], varAmt: 12, temp: 1420, tempLow: 820, stateLow: 'glass',
    glow: { r: 255, g: 158, b: 68, strength: 0.72 }, heatConduct: 0.28, acidResist: true,
    windFactor: 0.1, sound: 'liquid'
  });

  register({
    key: 'molten_metal', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 5.5, dispersion: 2,
    color: [252, 168, 66], varAmt: 14, temp: 1350, tempLow: 760, stateLow: 'iron',
    glow: { r: 255, g: 170, b: 70, strength: 0.78 }, conduct: 0.9, heatConduct: 0.4,
    windFactor: 0.08, sound: 'liquid'
  });

  register({
    key: 'molten_plastic', cat: 'liquids', hidden: true, state: STATE.LIQUID, density: 1.1, dispersion: 1,
    color: [212, 114, 152], varAmt: 10, temp: 190, tempLow: 115, stateLow: 'plastic',
    flammable: 0.55, burnTemp: 290, burnInto: 'poison_gas', windFactor: 0.14, sound: 'liquid'
  });

  // =========================================================================
  // 3. WEATHER & GASES (21 visible)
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
    tempLow: 36, stateLow: 'water', heatConduct: 0.012, windFactor: 1.15, sound: 'gas'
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
    key: 'methane', cat: 'weather', state: STATE.GAS, density: -0.4,
    color: [176, 194, 118], varAmt: 10, alpha: 0.56,
    flammable: 0.95, burnTemp: 140, burnInto: 'fire', windFactor: 1.05, sound: 'gas'
  });

  register({
    key: 'hydrogen', cat: 'weather', state: STATE.GAS, density: -0.78,
    color: [212, 186, 242], varAmt: 8, alpha: 0.46,
    flammable: 1.0, burnTemp: 120, burnInto: 'blue_fire', windFactor: 1.28, sound: 'gas'
  });

  register({
    key: 'helium', cat: 'weather', state: STATE.GAS, density: -0.72,
    color: [228, 238, 248], varAmt: 6, alpha: 0.42,
    windFactor: 1.3, sound: 'gas'
  });

  register({
    key: 'co2', cat: 'weather', state: STATE.GAS, density: 0.42,
    color: [158, 168, 178], varAmt: 8, alpha: 0.46, temp: 16,
    tempLow: -78, stateLow: 'dry_ice', windFactor: 0.95, sound: 'gas',
    reactions: {
      fire: { to1: 'co2', to2: 'empty', chance: 0.72 },
      blue_fire: { to1: 'co2', to2: 'empty', chance: 0.65 },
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
  // 4. LIFE & MINI-ECOSYSTEM (33 visible + 2 hidden)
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
    key: 'petal', cat: 'life', state: STATE.POWDER, density: 0.3,
    palette: [[242, 152, 168], [248, 212, 128], [214, 174, 236], [246, 174, 126]],
    varAmt: 6, flammable: 0.6, burnInto: 'ash', organic: true,
    windFactor: 1.25, sound: 'gas'
  });

  register({
    key: 'pollen', cat: 'life', state: STATE.POWDER, density: 0.26,
    color: [246, 216, 102], varAmt: 10, flammable: 0.7, burnTemp: 190,
    burnInto: 'fire', organic: true, windFactor: 1.3, sound: 'gas'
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
    key: 'algae', cat: 'life', state: STATE.LIQUID, density: 0.96, dispersion: 1,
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
    heatConduct: 0.08, blastResist: 0.34, shatterInto: 'ash', organic: true, sound: 'solid'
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
    key: 'duck', cat: 'life', state: STATE.CREATURE, density: 0.75,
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
    key: 'bee', cat: 'life', state: STATE.CREATURE, density: 0.2,
    palette: [[242, 196, 58], [230, 176, 48]],
    varAmt: 6, organic: true, windFactor: 0.55, sound: 'gas'
  });

  register({
    key: 'ant', cat: 'life', state: STATE.CREATURE, density: 1.1,
    color: [78, 52, 46], varAmt: 8, organic: true, sound: 'powder'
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
    key: 'virus', cat: 'life', state: STATE.POWDER, density: 1.0,
    color: [188, 86, 168], varAmt: 14,
    glow: { r: 196, g: 82, b: 174, strength: 0.28 },
    flammable: 0.5, burnTemp: 150, burnInto: 'smoke', windFactor: 0.5, sound: 'powder'
  });

  register({
    key: 'antidote', cat: 'life', state: STATE.LIQUID, density: 0.99, dispersion: 5,
    color: [104, 216, 198], varAmt: 10, alpha: 0.88,
    glow: { r: 104, g: 224, b: 204, strength: 0.3 }, windFactor: 0.6, sound: 'liquid',
    reactions: {
      virus: { to1: 'antidote', to2: 'empty', chance: 0.85 },
      poison_gas: { to1: 'mist', to2: 'empty', chance: 0.65 },
      chlorine: { to1: 'mist', to2: 'empty', chance: 0.6 }
    }
  });

  // =========================================================================
  // 5. KITCHEN / FOOD (25 visible + 15 hidden)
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
      soda: { to1: 'bubble', to2: 'bubble', chance: 0.45 }
    }
  });

  register({
    key: 'salt', cat: 'food', state: STATE.POWDER, density: 1.65,
    color: [232, 234, 238], varAmt: 8, windFactor: 0.45, sound: 'powder',
    reactions: {
      water: { to1: 'empty', to2: 'salt_water', chance: 0.3 },
      ice: { to1: 'empty', to2: 'salt_water', chance: 0.22 },
      snow: { to1: 'empty', to2: 'salt_water', chance: 0.35 },
      soda: { to1: 'bubble', to2: 'bubble', chance: 0.55 }
    }
  });

  register({
    key: 'yeast', cat: 'food', state: STATE.POWDER, density: 1.05,
    color: [222, 198, 152], varAmt: 9, windFactor: 0.72, edible: true, organic: true, sound: 'powder'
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
    color: [76, 46, 28], varAmt: 7, alpha: 0.94, temp: 65,
    tempHigh: 102, stateHigh: 'steam', tempLow: -2, stateLow: 'ice',
    edible: true, organic: true, windFactor: 0.6, sound: 'liquid'
  });

  register({
    key: 'egg', cat: 'food', state: STATE.LIQUID, density: 1.1, dispersion: 3,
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
    key: 'batter', cat: 'food', state: STATE.LIQUID, density: 1.25, dispersion: 2,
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
    key: 'butter', cat: 'food', state: STATE.SOLID, density: 0.95,
    color: [244, 218, 118], varAmt: 6, tempHigh: 36, stateHigh: 'melted_butter',
    edible: true, organic: true, sound: 'solid'
  });

  register({
    key: 'melted_butter', cat: 'food', hidden: true, state: STATE.LIQUID, density: 0.92, dispersion: 4,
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
    color: [244, 198, 72], varAmt: 8, tempLow: 42, stateLow: 'cheese',
    tempHigh: 225, stateHigh: 'charcoal', edible: true, organic: true, windFactor: 0.16, sound: 'liquid'
  });

  register({
    key: 'tomato', cat: 'food', state: STATE.POWDER, density: 1.12,
    color: [216, 64, 58], varAmt: 10, tempHigh: 82, stateHigh: 'sauce',
    edible: true, organic: true, windFactor: 0.2, sound: 'powder'
  });

  register({
    key: 'sauce', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.22, dispersion: 2,
    color: [194, 48, 42], varAmt: 8, alpha: 0.96, tempHigh: 210, stateHigh: 'charcoal',
    edible: true, organic: true, windFactor: 0.22, sound: 'liquid'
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
    key: 'soda', cat: 'food', state: STATE.LIQUID, density: 1.05, dispersion: 5,
    color: [94, 46, 32], varAmt: 8, alpha: 0.9, tempHigh: 100, stateHigh: 'steam',
    tempLow: -3, stateLow: 'ice', edible: true, organic: true, windFactor: 0.62, sound: 'liquid'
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
    color: [176, 48, 86], varAmt: 10, alpha: 0.94,
    tempHigh: 200, stateHigh: 'caramel', edible: true, organic: true, windFactor: 0.14, sound: 'liquid'
  });

  register({
    key: 'caramel', cat: 'food', hidden: true, state: STATE.LIQUID, density: 1.45, dispersion: 1,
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
    key: 'popcorn_kernel', cat: 'food', state: STATE.POWDER, density: 1.45,
    color: [228, 182, 62], varAmt: 10, edible: true, organic: true, windFactor: 0.35, sound: 'powder'
  });

  register({
    key: 'popcorn', cat: 'food', hidden: true, state: STATE.POWDER, density: 0.45,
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
  // 6. BUILDING / SOLIDS (24 visible + 3 hidden)
  // =========================================================================
  register({
    key: 'wall', cat: 'building', state: STATE.SOLID, density: 10.0,
    color: [82, 88, 98], varAmt: 5, pattern: 'metal',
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
    key: 'copper', cat: 'building', state: STATE.SOLID, density: 8.2,
    color: [208, 126, 80], varAmt: 8, pattern: 'metal',
    conduct: 0.98, heatConduct: 0.46, tempHigh: 1085, stateHigh: 'molten_metal',
    blastResist: 0.78, radBlock: 0.5, sound: 'solid'
  });

  register({
    key: 'oxidized_copper', cat: 'building', state: STATE.SOLID, density: 8.0,
    palette: [[96, 176, 148], [82, 162, 138], [114, 188, 156], [88, 148, 128]],
    varAmt: 9, pattern: 'patina',
    conduct: 0.78, heatConduct: 0.34, tempHigh: 1085, stateHigh: 'molten_metal',
    blastResist: 0.74, radBlock: 0.48, sound: 'solid',
    reactions: {
      acid: { to1: 'copper', to2: 'water', chance: 0.22, sound: 'sizzle' }
    }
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
    windFactor: 0.42, sound: 'powder'
  });

  register({
    key: 'torch', cat: 'building', state: STATE.SOLID, density: 2.0,
    color: [176, 118, 66], varAmt: 8, pattern: 'wood', temp: 220,
    glow: { r: 255, g: 168, b: 68, strength: 0.78 },
    blastResist: 0.55, sound: 'solid'
  });

  // =========================================================================
  // 7. ENERGY & FIRE (16 visible + 1 hidden)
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
  // 8. EXPLOSIVES & NUCLEAR (20 visible + 2 hidden)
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
    key: 'nitro', cat: 'explosives', state: STATE.LIQUID, density: 1.58, dispersion: 5,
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
    key: 'napalm', cat: 'explosives', state: STATE.LIQUID, density: 1.15, dispersion: 1,
    color: [212, 118, 52], varAmt: 12, flammable: 0.8, burnTemp: 135,
    burnInto: 'fire', windFactor: 0.2, sound: 'liquid'
  });

  register({
    key: 'thermite', cat: 'explosives', state: STATE.POWDER, density: 3.1,
    color: [148, 72, 62], varAmt: 12, flammable: 0.55, burnTemp: 420,
    burnInto: 'molten_metal', windFactor: 0.3, sound: 'powder'
  });

  register({
    key: 'sodium', cat: 'explosives', state: STATE.POWDER, density: 0.97,
    color: [204, 210, 218], varAmt: 8, flammable: 0.6, burnTemp: 145,
    burnInto: 'fire', conduct: 0.8, windFactor: 0.25, sound: 'solid'
  });

  register({
    key: 'phosphorus', cat: 'explosives', state: STATE.POWDER, density: 1.82,
    color: [238, 232, 186], varAmt: 8, flammable: 0.95, burnTemp: 40,
    burnInto: 'ember', glow: { r: 238, g: 242, b: 162, strength: 0.32 },
    windFactor: 0.3, sound: 'powder'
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
  // 9. MACHINES & NUCLEAR ENGINEERING (24 visible)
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
  // 10. SPECIAL & WONDER (15 visible)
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
    key: 'fairy_dust', cat: 'special', state: STATE.POWDER, density: 0.35,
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
    key: 'glitter', cat: 'special', state: STATE.POWDER, density: 0.5,
    palette: [[252, 234, 148], [246, 176, 212], [156, 228, 248], [246, 242, 226]],
    varAmt: 10,
    glow: { r: 255, g: 238, b: 184, strength: 0.52 },
    windFactor: 1.05, sound: 'gas'
  });

  register({
    key: 'confetti', cat: 'special', state: STATE.POWDER, density: 0.25,
    palette: [
      [238, 108, 114], [244, 186, 84], [116, 198, 144],
      [112, 178, 236], [198, 136, 228], [246, 232, 168]
    ],
    varAmt: 4, flammable: 0.65, burnInto: 'ash',
    windFactor: 1.3, sound: 'gas'
  });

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

  return {
    CATEGORIES,
    STATE,
    PATTERN,
    list,
    byKey,
    ID,
    getByCategory,
    getSearchable,
    getSwatchCss
  };
})();
