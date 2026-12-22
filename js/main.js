/* ==========================================================================
   Dorvim Sandbox — Instant-Play Bootstrap, Adaptive Loop & Live FPS Monitor
   ========================================================================== */

(function () {
  const I18n = window.DorvimI18n;
  const EngineMod = window.DorvimEngine;
  const UIMod = window.DorvimUI;

  const stage = document.getElementById('stage');
  const simCanvas = document.getElementById('sim-canvas');
  const fxCanvas = document.getElementById('fx-canvas');

  const params = new URLSearchParams(window.location.search);
  const qLang = params.get('lang');
  const qWorld = params.get('world');
  const qView = params.get('view');

  // Instant play: auto-detect language with zero blocking welcome modal!
  if (qLang === 'pt' || qLang === 'en') {
    I18n.setLang(qLang);
  } else {
    I18n.setLang(I18n.detectDefaultLang());
  }

  const engine = EngineMod.createEngine(simCanvas, fxCanvas);
  engine.resize(stage.clientWidth, stage.clientHeight, false);

  // Lite mode: ?quality=lite|full, else the player's choice, else measure the machine.
  let quality = params.get('quality');
  if (quality !== 'lite' && quality !== 'full') {
    try { quality = localStorage.getItem('dorvim_quality'); } catch (e) { quality = null; }
  }
  if (quality !== 'lite' && quality !== 'full') {
    quality = EngineMod.pickQuality({
      stepMs: engine.measureStepMs(),
      cores: navigator.hardwareConcurrency,
      memoryGb: navigator.deviceMemory
    });
  }
  engine.setQuality(quality);
  engine.resize(stage.clientWidth, stage.clientHeight, false);

  const ui = UIMod.createUI(engine);
  window.dorvim = { engine, ui }; // handy for the browser console and tests

  // Open on a small playground; ?world=blank starts with an empty canvas.
  if (window.DorvimDioramas) {
    window.DorvimDioramas.load(engine, qWorld || 'backyard');
    if (qWorld) ui.dismissWelcomeHint();
    if (qWorld === 'campfire' && !qView) engine.setViewMode(2);
    for (let k = 0; k < 56; k++) engine.step();
  }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    engine.setScreenShake(false);
  }
  if (qView === 'thermal') engine.setViewMode(1);
  else if (qView === 'night') engine.setViewMode(2);
  else if (qView === 'flow') engine.setViewMode(3);

  ui.refreshIconsAndLabels();

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      engine.resize(stage.clientWidth, stage.clientHeight, true);
    }, 90);
  });

  // Smooth adaptive 60fps loop with live FPS readout
  let lastTime = performance.now();
  let accumulator = 0;
  let fpsFrames = 0;
  let fpsWindowStart = lastTime;
  const BASE_DT = 1000 / 60;

  let stepMs = 0;      // recent cost of one simulation step
  let slowSince = 0;   // when the frame rate dropped, to fall back to lite mode

  function frame(now) {
    const rawDt = now - lastTime;
    const dt = Math.min(50, rawDt);
    lastTime = now;

    // Still slow after a few seconds: drop glow and effects (the grid stays as it is).
    if (rawDt > 30 && rawDt < 250 && engine.getQuality() === 'full') {
      if (!slowSince) slowSince = now;
      else if (now - slowSince > 4000) {
        engine.setQuality('lite');
        ui.onAutoLite();
      }
    } else {
      slowSince = 0;
    }

    ui.tickContinuousPaint();

    if (!engine.isPaused()) {
      const speed = ui.getSimSpeed();
      accumulator += dt * speed;
      for (let n = EngineMod.stepsForFrame(accumulator, stepMs, speed); n > 0; n--) {
        const t = performance.now();
        engine.step();
        stepMs += (performance.now() - t - stepMs) * 0.1;
        accumulator -= BASE_DT;
      }
      if (accumulator > BASE_DT * 3) accumulator = 0;
    }

    engine.render();

    fpsFrames++;
    const elapsed = now - fpsWindowStart;
    if (elapsed >= 450) {
      ui.setFps(Math.min(60, Math.round((fpsFrames * 1000) / elapsed)));
      fpsFrames = 0;
      fpsWindowStart = now;
    }

    requestAnimationFrame(frame);
  }

  engine.render();
  requestAnimationFrame(frame);
})();
