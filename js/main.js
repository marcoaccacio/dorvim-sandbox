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

  function frame(now) {
    const dt = Math.min(50, now - lastTime);
    lastTime = now;

    ui.tickContinuousPaint();

    if (!engine.isPaused()) {
      const speed = ui.getSimSpeed();
      accumulator += dt * speed;
      const maxSteps = speed >= 2 ? 3 : 2;
      let steps = 0;
      while (accumulator >= BASE_DT && steps < maxSteps) {
        engine.step();
        accumulator -= BASE_DT;
        steps++;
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
