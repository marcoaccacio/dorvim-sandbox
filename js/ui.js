/* ==========================================================================
   Dorvim Sandbox — Tactile Indie Studio UI, Almanac, Recents & Controls
   ========================================================================== */

window.DorvimUI = (function () {
  const I18n = window.DorvimI18n;
  const Audio = window.DorvimAudio;
  const E = window.DorvimElements;
  const Dioramas = window.DorvimDioramas;

  const SAVE_KEY = 'dorvim_sandbox_slots_v1';
  const ALMANAC_KEY = 'dorvim_sandbox_almanac_v1';
  const SLOT_COUNT = 3;
  const MAX_UNDO = 12;
  const MAX_RECENTS = 7;
  const SPEEDS = [0.5, 1, 2];

  const ICONS = {
    play:        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.5v13l11-6.5z"/></svg>',
    pause:       '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1"/><rect x="13.5" y="5" width="4.5" height="14" rx="1"/></svg>',
    step:        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 6v12l8.5-6z"/><rect x="15.5" y="6" width="3.2" height="12" rx="1"/></svg>',
    undo:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    clear:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/><path d="M6.5 7l1 12.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7"/></svg>',
    worlds:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18l5.5-8 4.5 5.5 3.5-4.5L21 18z"/><circle cx="8" cy="7" r="2"/></svg>',
    almanac:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/><path d="M9 7.5h6M9 11h4"/></svg>',
    viewNormal:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>',
    viewThermal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0z"/></svg>',
    viewNight:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    viewFlow:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8c3-3 6 3 9 0s6 3 9 0"/><path d="M3 14c3-3 6 3 9 0s6 3 9 0"/><path d="M3 19c3-2 6 2 9 0"/></svg>',
    gravity:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(-24 12 12)"/></svg>',
    bloom:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>',
    replace:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="10" height="10" rx="1"/><rect x="10" y="10" width="10" height="10" rx="1" fill="currentColor" fill-opacity="0.35"/></svg>',
    mirror:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18" stroke-dasharray="2.5 2.5"/><path d="M8.5 7.5L4 12l4.5 4.5z"/><path d="M15.5 7.5L20 12l-4.5 4.5z"/></svg>',
    save:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4"/><rect x="8" y="13" width="8" height="7" rx="1"/></svg>',
    photo:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13.5" r="3.2"/></svg>',
    soundOn:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    soundOff:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M21 9l-6 6M15 9l6 6"/></svg>',
    eyeOff:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.8 5.2A10.2 10.2 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-3.3 4.3"/><path d="M6.3 6.3C4.1 8 2.5 12 2.5 12s3.5 7 9.5 7c1.6 0 3-.4 4.2-1"/></svg>',
    eyeOn:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    more:        '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>',
    search:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>',

    shapeCircle: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6.5"/></svg>',
    shapeSquare: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
    shapeSpray:  '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="2"/><circle cx="7.5" cy="9" r="1.5"/><circle cx="16.5" cy="9" r="1.5"/><circle cx="8" cy="15.5" r="1.5"/><circle cx="16.5" cy="15.5" r="1.5"/><circle cx="12" cy="6.5" r="1.3"/><circle cx="12" cy="17.5" r="1.3"/></svg>',

    tool_brush: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.5 3.5a2.1 2.1 0 0 1 3 3L11 17l-4.5 1.2L7.7 13.7z"/></svg>',
    tool_erase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20h13"/><path d="M14.5 5.5l4.5 4.5-8.5 8.5H6L3.5 16z"/></svg>',
    tool_grab:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.5L3.3 15a2 2 0 0 1 2.9-2.7L8 14"/></svg>',
    tool_pick:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5l-4 4m2-6l4 4-3 3-4-4z"/><path d="M14 10l-7.5 7.5L4 20l2.5-2.5L14 10z"/></svg>',
    tool_wind:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 13h15a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3 17h7.5"/></svg>',
    tool_heat:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.5 3 5 5.6 5 9.2a5 5 0 1 1-10 0C7 9.8 8.4 7.7 9.5 6.5c.2 1.4 1.1 2.2 2 2.2C11.5 6.5 12 4.8 12 3z"/></svg>',
    tool_cool:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 5.2L12 7l2.5-1.8M9.5 18.8L12 17l2.5 1.8"/></svg>',
    tool_mix:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15.4 6.3"/><path d="M3 12a9 9 0 0 1 15.4-6.3"/><path d="M18 3v4h-4"/><path d="M6 21v-4h4"/></svg>',
    tool_shock: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2L5 13h6l-1.5 9L19 10.5h-6z"/></svg>',
    tool_fill:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 11l-6-6-5 5 6 6z"/><path d="M19 14s2 2.2 2 3.6a2 2 0 1 1-4 0c0-1.4 2-3.6 2-3.6z"/></svg>',

    cat_terrain:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 18l6-10 4.5 6.5 3-4.5L21 18z"/></svg>',
    cat_liquids:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5S6 10.2 6 14.5a6 6 0 0 0 12 0C18 10.2 12 3.5 12 3.5z"/></svg>',
    cat_weather:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18z"/></svg>',
    cat_life:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c1-7 6-13 14-14-1 8-7 13-14 14z"/><path d="M5 19l6-6"/></svg>',
    cat_food:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13a8 5.5 0 0 1 16 0v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9 9.5v2M12 8.8v2.2M15 9.5v2"/></svg>',
    cat_building:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M3.5 12h17M12 5.5V12M8 12v6.5M16 12v6.5"/></svg>',
    cat_chemistry:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v5.5L5 18a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9.5V3"/><path d="M7.5 14.5h9"/></svg>',
    cat_energy:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.8 3.2 5.5 6 5.5 10a5.5 5.5 0 1 1-11 0c0-2.5 1.3-4.6 2.7-6 .3 1.5 1.2 2.4 2.1 2.4.1-2.5.7-4.5.7-6.4z"/></svg>',
    cat_explosives: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="14" r="6"/><path d="M14.5 9.5l2-2M17.5 4.5l1-1.5M19.5 7l1.5-.5M16 4l-.5-1.5"/></svg>',
    cat_machines:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.7 1.7M16.3 16.3L18 18M18 6l-1.7 1.7M7.7 16.3L6 18"/></svg>',
    cat_special:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.3 5.8L20 11l-5.7 2.2L12 19l-2.3-5.8L4 11l5.7-2.2z"/></svg>'
  };

  const TOOLS = ['brush', 'erase', 'grab', 'pick', 'wind', 'heat', 'cool', 'mix', 'shock', 'fill'];
  const SHAPES = ['circle', 'square', 'spray'];

  // Little pixel samples of each material. The outline tells the state of
  // matter: liquids have a surface, powders heap up, gases puff, solids fill.
  const SAMPLE = 12;
  const sampleCache = new Map();

  function paintSample(g, el) {
    const S = E.STATE;
    const colors = el.palette || [el.color];
    const vary = el.varAmt != null ? el.varAmt : 10;
    let seed = (el.id + 7) * 2654435761 >>> 0;
    const rnd = () => {
      seed ^= seed << 13; seed >>>= 0;
      seed ^= seed >>> 17;
      seed ^= seed << 5; seed >>>= 0;
      return seed / 4294967296;
    };
    const dot = (x, y, shade, alpha) => {
      const c = colors[colors.length > 1 ? (rnd() * colors.length) | 0 : 0];
      const d = (rnd() - 0.5) * vary * 2 + shade;
      const ch = v => Math.max(0, Math.min(255, Math.round(v + d)));
      g.fillStyle = 'rgba(' + ch(c[0]) + ',' + ch(c[1]) + ',' + ch(c[2]) + ',' + (alpha == null ? 1 : alpha) + ')';
      g.fillRect(x, y, 1, 1);
    };

    if (el.id === 0) {
      for (let y = 0; y < SAMPLE; y++) {
        for (let x = 0; x < SAMPLE; x++) {
          g.fillStyle = ((x >> 2) + (y >> 2)) & 1 ? '#3a4060' : '#262b44';
          g.fillRect(x, y, 1, 1);
        }
      }
      return;
    }

    for (let y = 0; y < SAMPLE; y++) {
      for (let x = 0; x < SAMPLE; x++) {
        if (el.state === S.LIQUID) {
          const surface = 2 + (((x + 1) % 6) < 3 ? 0 : 1);
          if (y >= surface) dot(x, y, y === surface ? 48 : 16 - y * 4);
        } else if (el.state === S.POWDER) {
          const half = Math.min(6, (y - 1) * 0.66);
          if (y >= 2 && Math.abs(x - 5.5) <= half) dot(x, y, Math.abs(x - 5.5) > half - 1 && x < 6 ? 26 : 0);
        } else if (el.state === S.GAS) {
          const a = Math.max(0, 1 - Math.hypot(x - 4, y - 7) / 4);
          const b = Math.max(0, 1 - Math.hypot(x - 8, y - 4.5) / 3.6);
          const puff = Math.max(a, b);
          if (puff > 0.05) dot(x, y, 0, Math.min(1, 0.45 + puff));
        } else if (el.state === S.ENERGY) {
          const d = Math.hypot(x - 5.5, y - 5.5);
          if (d < 2.6) dot(x, y, 55);
          else if (d < 5.8 && rnd() < 0.42 - (d - 2.6) * 0.07) dot(x, y, 0);
        } else if (el.state === S.CREATURE) {
          const body = y >= 4 && y <= 9 && x >= 2 && x <= 9 && !(y === 4 && (x === 2 || x === 9));
          const legs = y === 10 && (x === 3 || x === 8);
          if (body || legs) dot(x, y, 0);
          if (y === 6 && (x === 6 || x === 8)) { g.fillStyle = '#0b0d18'; g.fillRect(x, y, 1, 1); }
        } else {
          let shade = y < 2 ? 22 : (y > 9 ? -24 : 0);
          if (el.pattern === 'brick' && (y % 4 === 3 || (x + ((y >> 2) % 2) * 3) % 6 === 0)) shade -= 38;
          else if (el.pattern === 'metal' && (x + y) % 9 < 2) shade += 34;
          dot(x, y, shade);
        }
      }
    }
  }

  function sampleUrl(el) {
    let url = sampleCache.get(el.id);
    if (url !== undefined) return url;
    url = '';
    const cv = document.createElement('canvas');
    cv.width = cv.height = SAMPLE;
    const g = cv.getContext('2d');
    if (g) {
      paintSample(g, el);
      url = 'url(' + cv.toDataURL() + ')';
    }
    sampleCache.set(el.id, url);
    return url;
  }

  function applySample(node, el) {
    node.style.backgroundImage = sampleUrl(el);
    node.style.backgroundColor = '';
  }

  function createUI(engine) {
    const state = {
      activeCat: 'liquids',
      activeElemId: E.ID.water,
      activeTool: 'brush',
      brushSize: 5,
      brushShape: 'circle',
      mirror: false,
      replaceMode: false,
      speedIdx: 1,
      searchQuery: '',
      hudHidden: false,
      hintDismissed: false,
      pointerDown: false,
      pointerButton: 0,
      lastGx: null,
      lastGy: null,
      shiftAnchorX: null,
      shiftAnchorY: null,
      shiftHeld: false,
      hoverGx: -1,
      hoverGy: -1,
      undoStack: [],
      redoStack: [],
      recents: [E.ID.water, E.ID.sand, E.ID.concrete, E.ID.fire, E.ID.tnt, E.ID.vinegar, E.ID.baking_soda],
      discovered: loadDiscovered()
    };

    const app = document.getElementById('app');
    const stage = document.getElementById('stage');
    const simCanvas = document.getElementById('sim-canvas');
    const cursorRing = document.getElementById('cursor-ring');
    const cursorPip = document.getElementById('cursor-pip');
    const welcomeHint = document.getElementById('welcome-hint');

    const fpsBadge = document.getElementById('fps-badge');
    const pausePill = document.getElementById('pause-pill');
    const pauseLabel = document.getElementById('pause-label');
    const zerogPill = document.getElementById('zerog-pill');
    const zerogLabel = document.getElementById('zerog-label');
    const viewPill = document.getElementById('view-pill');
    const viewLabel = document.getElementById('view-label');
    const inspectPill = document.getElementById('inspect-pill');
    const inspectSwatch = document.getElementById('inspect-swatch');
    const inspectName = document.getElementById('inspect-name');
    const inspectTemp = document.getElementById('inspect-temp');
    const inspectExtra = document.getElementById('inspect-extra');

    const btnPause = document.getElementById('btn-pause');
    const btnStep = document.getElementById('btn-step');
    const btnSpeed = document.getElementById('btn-speed');
    const btnUndo = document.getElementById('btn-undo');
    const btnClear = document.getElementById('btn-clear');
    const btnDioramas = document.getElementById('btn-dioramas');
    const icoDioramas = document.getElementById('ico-dioramas');
    const txtDioramas = document.getElementById('txt-dioramas');
    const btnAlmanac = document.getElementById('btn-almanac');
    const icoAlmanac = document.getElementById('ico-almanac');
    const txtAlmanac = document.getElementById('txt-almanac');
    const btnView = document.getElementById('btn-view');
    const btnGravity = document.getElementById('btn-gravity');
    const btnBloom = document.getElementById('btn-bloom');
    const btnSaves = document.getElementById('btn-saves');
    const btnPhoto = document.getElementById('btn-photo');
    const btnSound = document.getElementById('btn-sound');
    const btnLang = document.getElementById('btn-lang');
    const btnHideHud = document.getElementById('btn-hide-hud');
    const btnMore = document.getElementById('btn-more');
    const hudRight = document.getElementById('hud-top-right');
    const btnShowHud = document.getElementById('btn-show-hud');

    const popoverDioramas = document.getElementById('popover-dioramas');
    const dioramaTitle = document.getElementById('diorama-title');
    const dioramaList = document.getElementById('diorama-list');
    const popoverAlmanac = document.getElementById('popover-almanac');
    const almanacTitle = document.getElementById('almanac-title');
    const almanacCount = document.getElementById('almanac-count');
    const almanacSub = document.getElementById('almanac-sub');
    const almanacList = document.getElementById('almanac-list');
    const btnAlmanacReset = document.getElementById('btn-almanac-reset');
    const popoverSaves = document.getElementById('popover-saves');
    const savesTitle = document.getElementById('saves-title');
    const savesList = document.getElementById('saves-list');
    const toastEl = document.getElementById('toast');

    const categoryTabs = document.getElementById('category-tabs');
    const toolStrip = document.getElementById('tool-strip');
    const btnBrushShape = document.getElementById('btn-brush-shape');
    const btnReplace = document.getElementById('btn-replace');
    const btnMirror = document.getElementById('btn-mirror');
    const brushSlider = document.getElementById('brush-slider');
    const brushValue = document.getElementById('brush-value');
    const recentStrip = document.getElementById('recent-strip');
    const activeSwatch = document.getElementById('active-swatch');
    const activeName = document.getElementById('active-name');
    const activeState = document.getElementById('active-state');
    const activeHint = document.getElementById('active-hint');
    const icoSearch = document.getElementById('ico-search');
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');
    const elementPalette = document.getElementById('element-palette');

    let toastTimer = null;
    let paletteKey = '';

    function loadDiscovered() {
      try {
        const raw = localStorage.getItem(ALMANAC_KEY);
        if (raw) return new Set(JSON.parse(raw));
      } catch (_) {}
      return new Set();
    }

    function saveDiscovered() {
      try {
        localStorage.setItem(ALMANAC_KEY, JSON.stringify(Array.from(state.discovered)));
      } catch (_) {}
    }

    function dismissWelcomeHint() {
      if (state.hintDismissed) return;
      state.hintDismissed = true;
      if (welcomeHint) {
        welcomeHint.classList.add('fade-out');
        setTimeout(() => welcomeHint.classList.add('hidden'), 300);
      }
    }

    function showToast(text, isDiscover) {
      toastEl.textContent = text;
      toastEl.classList.toggle('discover-toast', !!isDiscover);
      toastEl.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.add('hidden'), isDiscover ? 2200 : 1500);
    }

    function closePopovers() {
      popoverDioramas.classList.add('hidden');
      popoverAlmanac.classList.add('hidden');
      popoverSaves.classList.add('hidden');
      btnDioramas.classList.remove('active');
      btnAlmanac.classList.remove('active');
      btnSaves.classList.remove('active');
    }

    // Hook Engine Discovery Callback -> Reaction Almanac!
    engine.setOnDiscover((resultKey) => {
      const matching = E.RECIPE_BY_RESULT[resultKey];
      if (!matching) return;
      let unlockedNew = false;
      for (let i = 0; i < matching.length; i++) {
        if (!state.discovered.has(matching[i].id)) {
          state.discovered.add(matching[i].id);
          unlockedNew = true;
        }
      }
      if (unlockedNew) {
        saveDiscovered();
        updateAlmanacCounter();
        if (!popoverAlmanac.classList.contains('hidden')) buildAlmanacList();
        if (Audio.playDiscover) Audio.playDiscover();
        showToast(`✦ ${I18n.t('discovered_toast')} ${I18n.elemName(resultKey)}`, true);
      }
    });

    function updateAlmanacCounter() {
      const total = E.RECIPES.length;
      const done = state.discovered.size;
      const txt = `${done}/${total}`;
      txtAlmanac.textContent = txt;
      almanacCount.textContent = txt;
    }

    function buildAlmanacList() {
      almanacList.innerHTML = '';
      const frag = document.createDocumentFragment();
      E.RECIPES.forEach(rec => {
        const unlocked = state.discovered.has(rec.id);
        const row = document.createElement('div');
        row.className = 'recipe-row' + (unlocked ? ' unlocked' : '');

        const elA = E.byKey[rec.a];
        const elB = E.byKey[rec.b];
        const elR = E.byKey[rec.result];

        const pillA = document.createElement('span');
        pillA.className = 'recipe-pill';
        const dotA = document.createElement('span');
        dotA.className = 'recipe-dot';
        dotA.style.background = elA ? E.getSwatchCss(elA) : '#666';
        pillA.appendChild(dotA);
        pillA.appendChild(document.createTextNode(I18n.elemName(rec.a)));

        const plus = document.createElement('span');
        plus.className = 'recipe-op';
        plus.textContent = '+';

        const pillB = document.createElement('span');
        pillB.className = 'recipe-pill' + (unlocked ? '' : ' recipe-locked');
        if (unlocked && elB) {
          const dotB = document.createElement('span');
          dotB.className = 'recipe-dot';
          dotB.style.background = E.getSwatchCss(elB);
          pillB.appendChild(dotB);
          pillB.appendChild(document.createTextNode(I18n.elemName(rec.b)));
        } else {
          pillB.textContent = I18n.t('almanac_unknown');
        }

        const arrow = document.createElement('span');
        arrow.className = 'recipe-op';
        arrow.textContent = '→';

        const res = document.createElement('span');
        res.className = 'recipe-pill recipe-result' + (unlocked ? '' : ' recipe-locked');
        if (unlocked && elR) {
          const dotR = document.createElement('span');
          dotR.className = 'recipe-dot';
          dotR.style.background = E.getSwatchCss(elR);
          res.appendChild(dotR);
          res.appendChild(document.createTextNode(I18n.elemName(rec.result)));
        } else {
          res.textContent = I18n.t('almanac_unknown');
        }

        row.appendChild(pillA);
        row.appendChild(plus);
        row.appendChild(pillB);
        row.appendChild(arrow);
        row.appendChild(res);

        if (unlocked && elR && !elR.hidden) {
          row.addEventListener('click', () => {
            selectElement(elR.id);
            closePopovers();
          });
        }
        frag.appendChild(row);
      });
      almanacList.appendChild(frag);
    }

    // -----------------------------------------------------------------------
    // Undo / Redo & Recents
    // -----------------------------------------------------------------------
    function pushUndo() {
      state.undoStack.push(engine.captureUndoState());
      if (state.undoStack.length > MAX_UNDO) state.undoStack.shift();
      state.redoStack.length = 0;
      btnUndo.disabled = false;
    }

    function doUndo() {
      if (state.undoStack.length === 0) return;
      state.redoStack.push(engine.captureUndoState());
      engine.restoreUndoState(state.undoStack.pop());
      btnUndo.disabled = state.undoStack.length === 0;
      Audio.playClick(0.9);
      showToast(I18n.t('toast_undo'));
    }

    function doRedo() {
      if (state.redoStack.length === 0) return;
      state.undoStack.push(engine.captureUndoState());
      engine.restoreUndoState(state.redoStack.pop());
      btnUndo.disabled = false;
      Audio.playClick(1.12);
      showToast(I18n.t('toast_redo'));
    }

    function pushRecent(elemId) {
      const el = E.list[elemId];
      if (!el || el.id === 0 || el.key === 'human_head') return;
      const idx = state.recents.indexOf(elemId);
      if (idx !== -1) state.recents.splice(idx, 1);
      state.recents.unshift(elemId);
      if (state.recents.length > MAX_RECENTS) state.recents.pop();
      buildRecentStrip();
    }

    function selectElement(elemId, playSoundIdx) {
      const el = E.list[elemId];
      if (!el) return;
      if (playSoundIdx != null) Audio.playSelect(playSoundIdx);
      state.activeElemId = el.id;
      if (!el.hidden) state.activeCat = el.cat;
      if (state.activeTool !== 'brush' && state.activeTool !== 'fill') {
        state.activeTool = 'brush';
        buildToolStrip();
      }
      pushRecent(el.id);
      buildCategoryTabs();
      buildElementPalette();
      updateActiveBadge();
      updateCursorStyle(false);
    }

    function buildRecentStrip() {
      recentStrip.innerHTML = '';
      const frag = document.createDocumentFragment();
      state.recents.forEach(id => {
        const el = E.list[id];
        if (!el) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSel = id === state.activeElemId && (state.activeTool === 'brush' || state.activeTool === 'fill');
        btn.className = 'recent-dot-btn' + (isSel ? ' active' : '');
        applySample(btn, el);
        btn.setAttribute('aria-label', I18n.elemName(el.key));
        btn.setAttribute('data-tip', 'recent');
        btn.setAttribute('data-tip-text', I18n.elemName(el.key));
        btn.addEventListener('click', () => selectElement(id, 3));
        frag.appendChild(btn);
      });
      recentStrip.appendChild(frag);
    }

    // -----------------------------------------------------------------------
    // Toolbar, Palette & Badges
    // -----------------------------------------------------------------------
    function updateActiveBadge() {
      if (state.activeTool !== 'brush' && state.activeTool !== 'fill') {
        activeSwatch.style.backgroundImage = 'none';
        activeSwatch.style.backgroundColor =
          state.activeTool === 'grab' ? '#48cfb8' :
          state.activeTool === 'heat' ? '#f28a44' :
          state.activeTool === 'cool' ? '#6cc8f0' :
          state.activeTool === 'erase' ? '#df5b52' : '#e87a4a';
        activeName.textContent = state.activeTool === 'grab'
          ? I18n.t('tool_grab_short')
          : I18n.t('tool_' + state.activeTool).replace(/\s*\(.*\)$/, '');
        activeState.textContent = `${state.brushSize}px`;
        activeHint.classList.add('hidden');
        return;
      }
      const el = E.list[state.activeElemId];
      if (!el) return;
      applySample(activeSwatch, el);
      activeName.textContent = I18n.elemName(el.key);
      activeState.textContent = I18n.t('state_' + el.state);
      const hint = I18n.elemHint(el.key);
      if (hint) {
        activeHint.textContent = hint;
        activeHint.classList.remove('hidden');
      } else {
        activeHint.classList.add('hidden');
      }
    }

    function refreshToolbarState() {
      btnPause.innerHTML = engine.isPaused() ? ICONS.play : ICONS.pause;
      btnPause.classList.toggle('active', engine.isPaused());
      const spd = SPEEDS[state.speedIdx];
      btnSpeed.textContent = spd + 'x';
      btnSpeed.classList.toggle('active', spd !== 1);
      btnUndo.disabled = state.undoStack.length === 0;

      const vm = engine.getViewMode();
      btnView.innerHTML = vm === 0 ? ICONS.viewNormal
        : (vm === 1 ? ICONS.viewThermal : (vm === 2 ? ICONS.viewNight : ICONS.viewFlow));
      btnView.classList.toggle('active', vm !== 0);
      const vmText = vm === 0 ? ''
        : (vm === 1 ? I18n.t('view_thermal') : (vm === 2 ? I18n.t('view_night') : I18n.t('view_flow')));
      viewLabel.textContent = vmText;
      viewPill.classList.toggle('hidden', !vmText);

      btnGravity.classList.toggle('sky-active', engine.isZeroG());
      zerogLabel.textContent = I18n.t('zero_g');
      zerogPill.classList.toggle('hidden', !engine.isZeroG());

      btnBloom.classList.toggle('active', engine.isBloomEnabled());
      pauseLabel.textContent = I18n.t('paused');
      pausePill.classList.toggle('hidden', !engine.isPaused());

      btnMirror.classList.toggle('active', state.mirror);
      btnReplace.classList.toggle('active', state.replaceMode);
      btnSound.innerHTML = Audio.isMuted() ? ICONS.soundOff : ICONS.soundOn;
      btnSound.classList.toggle('active', !Audio.isMuted());
      btnLang.textContent = I18n.getLang().toUpperCase();
      updateActiveBadge();
    }

    function refreshIconsAndLabels() {
      btnStep.innerHTML = ICONS.step;
      btnUndo.innerHTML = ICONS.undo;
      btnClear.innerHTML = ICONS.clear;
      icoDioramas.innerHTML = ICONS.worlds;
      txtDioramas.textContent = I18n.t('worlds');
      icoAlmanac.innerHTML = ICONS.almanac;
      btnGravity.innerHTML = ICONS.gravity;
      btnBloom.innerHTML = ICONS.bloom;
      btnReplace.innerHTML = ICONS.replace;
      btnMirror.innerHTML = ICONS.mirror;
      btnSaves.innerHTML = ICONS.save;
      btnPhoto.innerHTML = ICONS.photo;
      btnHideHud.innerHTML = ICONS.eyeOff;
      btnMore.innerHTML = ICONS.more;
      btnShowHud.innerHTML = ICONS.eyeOn;
      icoSearch.innerHTML = ICONS.search;

      dioramaTitle.textContent = I18n.t('worlds');
      almanacTitle.textContent = I18n.t('almanac');
      almanacSub.textContent = I18n.t('almanac_sub');
      btnAlmanacReset.textContent = I18n.t('almanac_reset');
      savesTitle.textContent = I18n.t('saves');
      searchInput.placeholder = I18n.t('search_placeholder');
      if (welcomeHint) welcomeHint.textContent = I18n.t('hint_welcome');

      updateAlmanacCounter();
      refreshBrushShapeIcon();
      refreshToolbarState();

      document.querySelectorAll('[data-tip]').forEach(el => {
        const key = el.getAttribute('data-tip');
        if (key && key !== 'recent') el.setAttribute('data-tip-text', I18n.t(key));
      });

      buildCategoryTabs();
      buildToolStrip();
      buildRecentStrip();
      buildElementPalette();
      buildDioramaCards();
      buildAlmanacList();
      buildSaveSlots();
      updateCursorStyle(false);
    }

    function refreshBrushShapeIcon() {
      btnBrushShape.innerHTML =
        state.brushShape === 'circle' ? ICONS.shapeCircle :
        state.brushShape === 'square' ? ICONS.shapeSquare : ICONS.shapeSpray;
    }

    function buildCategoryTabs() {
      const keepScroll = categoryTabs.scrollLeft;
      categoryTabs.innerHTML = '';
      E.CATEGORIES.forEach((cat, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('data-cat', cat);
        btn.className = 'cat-tab' + (cat === state.activeCat && !state.searchQuery ? ' active' : '');
        btn.innerHTML = `${ICONS['cat_' + cat] || ''}<span>${I18n.t('cat_' + cat)}</span>`;
        btn.addEventListener('click', () => {
          Audio.playSelect(idx);
          state.activeCat = cat;
          if (state.searchQuery) {
            state.searchQuery = '';
            searchInput.value = '';
            searchClear.classList.add('hidden');
          }
          if (state.activeTool !== 'brush' && state.activeTool !== 'fill') {
            state.activeTool = 'brush';
            buildToolStrip();
          }
          buildCategoryTabs();
          buildElementPalette();
          updateActiveBadge();
        });
        categoryTabs.appendChild(btn);
      });
      categoryTabs.scrollLeft = keepScroll;
    }

    function buildToolStrip() {
      const keepScroll = toolStrip.scrollLeft;
      toolStrip.innerHTML = '';
      TOOLS.forEach(tool => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isGrab = tool === 'grab';
        btn.className = 'tool-btn'
          + (isGrab ? ' grab-btn' : '')
          + (state.activeTool === tool ? ' active' : '');
        btn.setAttribute('data-tip', 'tool_' + tool);
        btn.setAttribute('data-tip-text', I18n.t('tool_' + tool));
        btn.innerHTML = ICONS['tool_' + tool] + (isGrab ? `<span>${I18n.t('tool_grab_short')}</span>` : '');
        btn.addEventListener('click', () => {
          Audio.playClick(isGrab ? 1.18 : 1.08);
          state.activeTool = tool;
          buildToolStrip();
          buildElementPalette();
          buildRecentStrip();
          updateActiveBadge();
          updateCursorStyle(false);
        });
        toolStrip.appendChild(btn);
      });
      toolStrip.scrollLeft = keepScroll;
    }

    function buildElementPalette() {
      const q = state.searchQuery.trim();
      const viewKey = q ? 'q:' + q : state.activeCat;
      const keepTop = viewKey === paletteKey ? elementPalette.scrollTop : 0;
      const keepLeft = viewKey === paletteKey ? elementPalette.scrollLeft : 0;
      paletteKey = viewKey;
      elementPalette.innerHTML = '';
      const items = q
        ? E.getSearchable().filter(el => I18n.matchesSearch(el.key, q))
        : E.getByCategory(state.activeCat);

      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'palette-empty';
        empty.textContent = I18n.t('search_empty');
        elementPalette.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      items.forEach((el, idx) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        const isSel = el.id === state.activeElemId && (state.activeTool === 'brush' || state.activeTool === 'fill');
        chip.className = 'elem-chip' + (isSel ? ' selected' : '');
        chip.setAttribute('role', 'option');
        chip.setAttribute('aria-selected', isSel ? 'true' : 'false');
        const hint = I18n.elemHint(el.key);
        if (hint) chip.title = hint;

        const swatch = document.createElement('span');
        swatch.className = 'elem-swatch';
        applySample(swatch, el);
        const label = document.createElement('span');
        label.textContent = I18n.elemName(el.key);
        chip.appendChild(swatch);
        chip.appendChild(label);

        chip.addEventListener('click', () => selectElement(el.id, idx));
        frag.appendChild(chip);
      });
      elementPalette.appendChild(frag);
      elementPalette.scrollTop = keepTop;
      elementPalette.scrollLeft = keepLeft;
    }

    function buildDioramaCards() {
      dioramaList.innerHTML = '';
      Dioramas.LIST.forEach(d => {
        const card = document.createElement('button');
        card.type = 'button';
        const isFeatured = d.id === 'hydro' || d.id === 'chemlab' || d.id === 'nuclear';
        card.className = 'diorama-card' + (isFeatured ? ' featured' : '');

        const prev = document.createElement('div');
        prev.className = 'diorama-preview';
        d.colors.forEach(hex => {
          const band = document.createElement('span');
          band.style.background = hex;
          prev.appendChild(band);
        });

        const name = document.createElement('span');
        name.className = 'diorama-name';
        name.textContent = I18n.t(d.i18n);

        card.appendChild(prev);
        card.appendChild(name);
        card.addEventListener('click', () => {
          dismissWelcomeHint();
          pushUndo();
          Audio.playChime();
          Dioramas.load(engine, d.id);
          if (d.id === 'campfire') engine.setViewMode(2);
          else if (engine.getViewMode() === 2 && d.id !== 'storm') engine.setViewMode(0);
          refreshToolbarState();
          closePopovers();
        });
        dioramaList.appendChild(card);
      });
    }

    function readSlots() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      return [null, null, null];
    }

    function writeSlots(slots) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(slots)); return true; }
      catch (_) { return false; }
    }

    function buildSaveSlots() {
      savesList.innerHTML = '';
      const slots = readSlots();
      for (let idx = 0; idx < SLOT_COUNT; idx++) {
        const snap = slots[idx];
        const row = document.createElement('div');
        row.className = 'save-slot';

        let thumbEl;
        if (snap && snap.thumb) {
          thumbEl = document.createElement('img');
          thumbEl.className = 'save-thumb';
          thumbEl.src = snap.thumb;
          thumbEl.alt = '';
        } else {
          thumbEl = document.createElement('div');
          thumbEl.className = 'save-thumb';
        }

        const info = document.createElement('div');
        info.className = 'save-info';
        const title = document.createElement('div');
        title.className = 'save-title';
        title.textContent = `${I18n.t('slot')} ${idx + 1}`;
        const meta = document.createElement('div');
        meta.className = 'save-meta';
        if (snap && snap.savedAt) {
          meta.textContent = new Date(snap.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else {
          meta.textContent = I18n.t('empty_slot');
        }
        info.appendChild(title);
        info.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'save-actions';

        const bSave = document.createElement('button');
        bSave.type = 'button';
        bSave.className = 'slot-btn';
        bSave.textContent = I18n.t('save');
        bSave.addEventListener('click', () => {
          Audio.playClick(1.1);
          const next = readSlots();
          next[idx] = engine.exportSnapshot();
          writeSlots(next);
          buildSaveSlots();
          showToast(I18n.t('toast_saved'));
        });

        const bLoad = document.createElement('button');
        bLoad.type = 'button';
        bLoad.className = 'slot-btn';
        bLoad.textContent = I18n.t('load');
        bLoad.disabled = !snap;
        bLoad.addEventListener('click', () => {
          if (!snap) return;
          dismissWelcomeHint();
          pushUndo();
          Audio.playChime();
          engine.importSnapshot(snap);
          closePopovers();
          showToast(I18n.t('toast_loaded'));
        });

        actions.appendChild(bSave);
        actions.appendChild(bLoad);
        row.appendChild(thumbEl);
        row.appendChild(info);
        row.appendChild(actions);
        savesList.appendChild(row);
      }
    }

    // -----------------------------------------------------------------------
    // Brush Cursor & Pixel Inspector (Temp + Hydrostatic Pressure / Oxidation!)
    // -----------------------------------------------------------------------
    function setBrushSize(sz) {
      state.brushSize = Math.max(1, Math.min(24, Math.round(sz)));
      brushSlider.value = String(state.brushSize);
      brushValue.textContent = String(state.brushSize);
      updateActiveBadge();
      updateCursorStyle(false);
    }

    function updateCursorStyle(isRightDrag) {
      const effectiveTool = isRightDrag ? 'erase' : state.activeTool;
      const pxDiameter = Math.max(10, (state.brushSize * 2 - 1) * engine.CELL_SIZE);
      const small = effectiveTool === 'pick' || effectiveTool === 'fill';
      const d = small ? 14 : pxDiameter;
      cursorRing.style.width = d + 'px';
      cursorRing.style.height = d + 'px';
      cursorRing.className = 'cursor-ring'
        + (state.brushShape === 'square' && !small && effectiveTool !== 'grab' ? ' square' : '')
        + (effectiveTool === 'erase' ? ' erasing' : '')
        + (effectiveTool === 'grab' ? ' tool-grab' : '')
        + (effectiveTool === 'heat' ? ' tool-heat' : '')
        + (effectiveTool === 'cool' ? ' tool-cool' : '')
        + (effectiveTool === 'wind' ? ' tool-wind' : '');

      const activeEl = E.list[state.activeElemId];
      if ((effectiveTool === 'brush' || effectiveTool === 'fill') && activeEl) {
        const rgb = E.getBaseRgb(activeEl);
        cursorPip.style.background = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      } else {
        cursorPip.style.background = '';
      }
    }

    function updateInspector(gx, gy) {
      if (!engine.inBounds(gx, gy)) {
        inspectPill.classList.add('hidden');
        return;
      }
      const cid = engine.getCellId(gx, gy);
      if (cid === 0) {
        inspectPill.classList.add('hidden');
        return;
      }
      const el = E.list[cid];
      const temp = Math.round(engine.getCellTemp(gx, gy));
      inspectSwatch.style.background = E.getSwatchCss(el);
      inspectName.textContent = I18n.elemName(el.key);
      inspectTemp.textContent = `${temp}°C`;

      const ox = engine.getCellOxidation(gx, gy);
      const press = engine.getCellPressure(gx, gy);
      if (ox > 0) {
        inspectExtra.textContent = `${I18n.t('oxidizing')} ${ox}%`;
        inspectExtra.classList.remove('hidden');
      } else if (press >= 2) {
        inspectExtra.textContent = `${I18n.t('pressure')} ${press}`;
        inspectExtra.classList.remove('hidden');
      } else {
        inspectExtra.classList.add('hidden');
      }
      inspectPill.classList.remove('hidden');
    }

    function pickElementAt(gx, gy) {
      const cid = engine.getCellId(gx, gy);
      if (!cid) return;
      const actualId = cid === E.ID.human_head ? E.ID.human : cid;
      selectElement(actualId, 4);
    }

    function updateLinePreview() {
      if (
        state.shiftHeld && state.shiftAnchorX != null && state.hoverGx >= 0 && !state.pointerDown &&
        state.activeTool !== 'fill' && state.activeTool !== 'pick' && state.activeTool !== 'grab'
      ) {
        engine.setLinePreview({
          x0: state.shiftAnchorX, y0: state.shiftAnchorY,
          x1: state.hoverGx, y1: state.hoverGy
        });
      } else {
        engine.setLinePreview(null);
      }
    }

    // -----------------------------------------------------------------------
    // Canvas Pointer Input
    // -----------------------------------------------------------------------
    function clientToGrid(clientX, clientY) {
      const rect = simCanvas.getBoundingClientRect();
      const gx = Math.floor(((clientX - rect.left) / rect.width) * engine.getWidth());
      const gy = Math.floor(((clientY - rect.top) / rect.height) * engine.getHeight());
      return [gx, gy, clientX - rect.left, clientY - rect.top];
    }

    function moveCursorRing(localX, localY) {
      const w = cursorRing.offsetWidth || 24;
      const h = cursorRing.offsetHeight || 24;
      cursorRing.style.transform = `translate(${Math.round(localX - w * 0.5)}px, ${Math.round(localY - h * 0.5)}px)`;
    }

    simCanvas.addEventListener('contextmenu', e => e.preventDefault());

    simCanvas.addEventListener('pointerdown', e => {
      dismissWelcomeHint();
      closePopovers();
      Audio.ensureContext();
      simCanvas.setPointerCapture(e.pointerId);

      const [gx, gy, lx, ly] = clientToGrid(e.clientX, e.clientY);
      moveCursorRing(lx, ly);

      if (e.button === 1) {
        e.preventDefault();
        pickElementAt(gx, gy);
        return;
      }

      const effectiveTool = e.button === 2 ? 'erase' : state.activeTool;
      if (effectiveTool === 'pick') {
        pickElementAt(gx, gy);
        return;
      }

      if (effectiveTool !== 'wind') pushUndo();

      state.pointerDown = true;
      state.pointerButton = e.button;
      updateCursorStyle(e.button === 2);
      engine.setLinePreview(null);

      if (effectiveTool === 'grab') {
        engine.startGrab(gx, gy, state.brushSize);
        state.lastGx = gx; state.lastGy = gy;
        return;
      }

      if (e.shiftKey && state.shiftAnchorX != null && effectiveTool !== 'fill') {
        engine.applyLine(
          state.shiftAnchorX, state.shiftAnchorY, gx, gy,
          effectiveTool, state.activeElemId, state.brushSize, state.brushShape, state.mirror, state.replaceMode
        );
      } else {
        engine.applyTool(
          gx, gy, effectiveTool, state.activeElemId, state.brushSize, state.brushShape,
          gx, gy, state.mirror, state.replaceMode
        );
      }

      state.lastGx = gx; state.lastGy = gy;
      state.shiftAnchorX = gx; state.shiftAnchorY = gy;
    });

    simCanvas.addEventListener('pointermove', e => {
      const [gx, gy, lx, ly] = clientToGrid(e.clientX, e.clientY);
      state.hoverGx = gx; state.hoverGy = gy;
      state.shiftHeld = e.shiftKey;
      moveCursorRing(lx, ly);

      if (!state.pointerDown) { updateLinePreview(); return; }

      const effectiveTool = state.pointerButton === 2 ? 'erase' : state.activeTool;
      if (effectiveTool === 'grab') {
        engine.moveGrab(gx, gy, state.brushSize);
        state.lastGx = gx; state.lastGy = gy;
        return;
      }
      if (effectiveTool === 'fill' || effectiveTool === 'pick') return;

      if (state.lastGx != null && (gx !== state.lastGx || gy !== state.lastGy)) {
        engine.applyLine(
          state.lastGx, state.lastGy, gx, gy,
          effectiveTool, state.activeElemId, state.brushSize, state.brushShape, state.mirror, state.replaceMode
        );
        state.lastGx = gx; state.lastGy = gy;
        state.shiftAnchorX = gx; state.shiftAnchorY = gy;
      }
    });

    function endPointer() {
      if (engine.isGrabbing()) engine.endGrab();
      state.pointerDown = false;
      state.lastGx = null; state.lastGy = null;
      updateCursorStyle(false);
      updateLinePreview();
    }

    simCanvas.addEventListener('pointerup', endPointer);
    simCanvas.addEventListener('pointercancel', endPointer);
    simCanvas.addEventListener('pointerleave', () => {
      state.hoverGx = -1; state.hoverGy = -1;
      cursorRing.style.transform = 'translate(-9999px, -9999px)';
      inspectPill.classList.add('hidden');
      engine.setLinePreview(null);
    });

    stage.addEventListener('wheel', e => {
      e.preventDefault();
      setBrushSize(state.brushSize + (e.deltaY < 0 ? 1 : -1));
    }, { passive: false });

    function tickContinuousPaint() {
      if (state.pointerDown && state.lastGx != null) {
        const effectiveTool = state.pointerButton === 2 ? 'erase' : state.activeTool;
        if (effectiveTool === 'grab') {
          engine.moveGrab(state.lastGx, state.lastGy, state.brushSize);
        } else if (effectiveTool !== 'fill' && effectiveTool !== 'pick' && effectiveTool !== 'wind') {
          engine.applyTool(
            state.lastGx, state.lastGy, effectiveTool, state.activeElemId,
            state.brushSize, state.brushShape, state.lastGx, state.lastGy, state.mirror, state.replaceMode
          );
        }
      }
      if (state.hoverGx >= 0) updateInspector(state.hoverGx, state.hoverGy);
    }

    // -----------------------------------------------------------------------
    // Button Wiring & Keyboard Shortcuts
    // -----------------------------------------------------------------------
    function toggleMirror() {
      state.mirror = !state.mirror;
      engine.setMirrorGuide(state.mirror);
      Audio.playClick(state.mirror ? 1.15 : 0.92);
      refreshToolbarState();
      showToast(I18n.t(state.mirror ? 'toast_mirror_on' : 'toast_mirror_off'));
    }

    function toggleReplace() {
      state.replaceMode = !state.replaceMode;
      Audio.playClick(state.replaceMode ? 1.15 : 0.92);
      refreshToolbarState();
      showToast(I18n.t(state.replaceMode ? 'toast_replace_on' : 'toast_replace_off'));
    }

    function toggleZeroG() {
      const next = !engine.isZeroG();
      engine.setZeroG(next);
      Audio.playClick(next ? 1.2 : 0.88);
      refreshToolbarState();
      showToast(I18n.t(next ? 'toast_zero_g_on' : 'toast_zero_g_off'));
    }

    function toggleAlmanac() {
      Audio.playClick(1.05);
      const willOpen = popoverAlmanac.classList.contains('hidden');
      closePopovers();
      if (willOpen) {
        buildAlmanacList();
        popoverAlmanac.classList.remove('hidden');
        btnAlmanac.classList.add('active');
      }
    }

    btnPause.addEventListener('click', () => { Audio.playClick(0.95); engine.setPaused(!engine.isPaused()); refreshToolbarState(); });
    btnStep.addEventListener('click', () => { Audio.playClick(1.1); if (!engine.isPaused()) engine.setPaused(true); engine.step(); refreshToolbarState(); });
    btnSpeed.addEventListener('click', () => { state.speedIdx = (state.speedIdx + 1) % SPEEDS.length; Audio.playClick(0.85 + state.speedIdx * 0.2); refreshToolbarState(); });
    btnUndo.addEventListener('click', doUndo);
    btnClear.addEventListener('click', () => { pushUndo(); Audio.playClick(0.85); engine.clear(); showToast(I18n.t('toast_cleared')); });

    btnDioramas.addEventListener('click', e => {
      e.stopPropagation();
      Audio.playClick(1.0);
      const willOpen = popoverDioramas.classList.contains('hidden');
      closePopovers();
      if (willOpen) { popoverDioramas.classList.remove('hidden'); btnDioramas.classList.add('active'); }
    });

    btnAlmanac.addEventListener('click', e => { e.stopPropagation(); toggleAlmanac(); });
    btnAlmanacReset.addEventListener('click', () => {
      state.discovered.clear();
      saveDiscovered();
      engine.resetDiscoveredSeen();
      updateAlmanacCounter();
      buildAlmanacList();
      Audio.playClick(0.85);
    });

    btnSaves.addEventListener('click', e => {
      e.stopPropagation();
      Audio.playClick(1.0);
      const willOpen = popoverSaves.classList.contains('hidden');
      closePopovers();
      if (willOpen) { buildSaveSlots(); popoverSaves.classList.remove('hidden'); btnSaves.classList.add('active'); }
    });

    btnView.addEventListener('click', () => { Audio.playClick(1.05); engine.setViewMode((engine.getViewMode() + 1) % 4); refreshToolbarState(); });
    btnGravity.addEventListener('click', toggleZeroG);
    btnBloom.addEventListener('click', () => {
      const full = engine.getQuality() === 'lite';
      engine.setQuality(full ? 'full' : 'lite');
      try { localStorage.setItem('dorvim_quality', full ? 'full' : 'lite'); } catch (e) { /* private mode */ }
      Audio.playClick(full ? 1.15 : 0.9);
      refreshToolbarState();
      showToast(I18n.t(full ? 'toast_bloom_on' : 'toast_bloom_off'));
    });
    btnReplace.addEventListener('click', toggleReplace);
    btnMirror.addEventListener('click', toggleMirror);

    btnPhoto.addEventListener('click', () => {
      Audio.playClick(1.2);
      const url = engine.capturePngDataUrl();
      const a = document.createElement('a');
      a.href = url;
      a.download = `dorvim-sandbox-${Date.now()}.png`;
      a.click();
      showToast(I18n.t('toast_photo'));
    });

    btnSound.addEventListener('click', () => { Audio.toggleMute(); refreshToolbarState(); });
    btnMore.addEventListener('click', () => {
      const open = hudRight.classList.toggle('more-open');
      btnMore.classList.toggle('active', open);
      btnMore.setAttribute('aria-expanded', open ? 'true' : 'false');
      closePopovers();
      Audio.playClick(1.05);
    });
    btnLang.addEventListener('click', () => { Audio.playClick(1.05); I18n.setLang(I18n.getLang() === 'pt' ? 'en' : 'pt'); refreshIconsAndLabels(); });

    function toggleHud() {
      state.hudHidden = !state.hudHidden;
      app.classList.toggle('hud-hidden', state.hudHidden);
      btnShowHud.classList.toggle('hidden', !state.hudHidden);
      closePopovers();
      requestAnimationFrame(() => engine.resize(stage.clientWidth, stage.clientHeight, true));
    }

    btnHideHud.addEventListener('click', () => { Audio.playClick(0.95); toggleHud(); });
    btnShowHud.addEventListener('click', () => { Audio.playClick(1.05); toggleHud(); });

    btnBrushShape.addEventListener('click', () => {
      Audio.playClick(1.05);
      state.brushShape = SHAPES[(SHAPES.indexOf(state.brushShape) + 1) % SHAPES.length];
      refreshBrushShapeIcon();
      updateCursorStyle(false);
    });

    brushSlider.addEventListener('input', () => setBrushSize(parseInt(brushSlider.value, 10) || 5));

    searchInput.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      searchClear.classList.toggle('hidden', !state.searchQuery);
      buildCategoryTabs();
      buildElementPalette();
    });

    searchClear.addEventListener('click', () => {
      state.searchQuery = ''; searchInput.value = '';
      searchClear.classList.add('hidden');
      buildCategoryTabs(); buildElementPalette(); searchInput.focus();
    });

    document.addEventListener('click', e => {
      // A button that rebuilt its own panel is already detached here: not an outside click.
      if (!e.target.isConnected) return;
      if (!popoverDioramas.contains(e.target) && e.target !== btnDioramas &&
          !popoverAlmanac.contains(e.target) && e.target !== btnAlmanac &&
          !popoverSaves.contains(e.target) && e.target !== btnSaves) {
        closePopovers();
      }
    });

    document.addEventListener('keyup', e => {
      if (e.key === 'Shift') { state.shiftHeld = false; engine.setLinePreview(null); }
    });

    document.addEventListener('keydown', e => {
      const inInput = document.activeElement === searchInput;
      if (e.key === 'Shift') { state.shiftHeld = true; updateLinePreview(); }

      if ((e.ctrlKey || e.metaKey) && !inInput) {
        if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
        if (e.key === 'y' || e.key === 'Y') { e.preventDefault(); doRedo(); return; }
      }

      if (e.key === 'Escape') {
        closePopovers();
        if (inInput) {
          searchInput.value = ''; state.searchQuery = '';
          searchClear.classList.add('hidden'); searchInput.blur();
          buildCategoryTabs(); buildElementPalette();
        }
        return;
      }

      if (inInput) return;

      if (e.key === ' ' || e.key === 'p' || e.key === 'P') { e.preventDefault(); engine.setPaused(!engine.isPaused()); refreshToolbarState(); }
      else if (e.key === '.' || e.key === '>') { if (!engine.isPaused()) engine.setPaused(true); engine.step(); refreshToolbarState(); }
      else if (e.key === 'r' || e.key === 'R') { pushUndo(); engine.clear(); showToast(I18n.t('toast_cleared')); }
      else if (e.key === '/' || e.key === 'e' || e.key === 'E') { e.preventDefault(); searchInput.focus(); }
      else if (e.key === '1') { engine.setViewMode(0); refreshToolbarState(); }
      else if (e.key === '2') { engine.setViewMode(1); refreshToolbarState(); }
      else if (e.key === '3') { engine.setViewMode(2); refreshToolbarState(); }
      else if (e.key === '4') { engine.setViewMode(3); refreshToolbarState(); }
      else if (e.key === 'd' || e.key === 'D') { toggleAlmanac(); }
      else if (e.key === 'z' || e.key === 'Z') { toggleZeroG(); }
      else if (e.key === 's' || e.key === 'S') { toggleMirror(); }
      else if (e.key === 'o' || e.key === 'O') { toggleReplace(); }
      else if (e.key === '[' || e.key === '-') { setBrushSize(state.brushSize - 1); }
      else if (e.key === ']' || e.key === '=' || e.key === '+') { setBrushSize(state.brushSize + 1); }
      else if (e.key === 'c' || e.key === 'C') { btnPhoto.click(); }
      else if (e.key === 'm' || e.key === 'M') { Audio.toggleMute(); refreshToolbarState(); }
      else if (e.key === 'Tab' || e.key === 'F1') { e.preventDefault(); toggleHud(); }
      else if (e.key === 'b' || e.key === 'B') { state.activeTool = 'brush'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
      else if (e.key === 'x' || e.key === 'X') { state.activeTool = 'erase'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
      else if (e.key === 'v' || e.key === 'V') { state.activeTool = 'grab'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
      else if (e.key === 'w' || e.key === 'W') { state.activeTool = 'wind'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
      else if (e.key === 'h' || e.key === 'H') { state.activeTool = 'heat'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
      else if (e.key === 'k' || e.key === 'K') { state.activeTool = 'cool'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
      else if (e.key === 'g' || e.key === 'G') { state.activeTool = 'fill'; buildToolStrip(); buildElementPalette(); updateActiveBadge(); updateCursorStyle(false); }
    });

    function setFps(fps) {
      if (!fpsBadge) return;
      fpsBadge.textContent = `${fps} fps`;
      fpsBadge.style.color = fps >= 50 ? '#82cfa0' : (fps >= 30 ? '#e8bd64' : '#e67268');
    }

    refreshIconsAndLabels();
    setBrushSize(5);

    return {
      refreshIconsAndLabels,
      tickContinuousPaint,
      showToast,
      dismissWelcomeHint,
      setFps,
      onAutoLite: () => { refreshToolbarState(); showToast(I18n.t('toast_auto_lite')); },
      getSimSpeed: () => SPEEDS[state.speedIdx]
    };
  }

  return { createUI };
})();
