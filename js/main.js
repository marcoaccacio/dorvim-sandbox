/* ==========================================================================
   Dorvim Sandbox — Bootstrap, Welcome Fireflies & Adaptive Speed Loop
   ========================================================================== */

(function () {
  const I18n = window.DorvimI18n;
  const Audio = window.DorvimAudio;
  const EngineMod = window.DorvimEngine;
  const UIMod = window.DorvimUI;

  const stage = document.getElementById('stage');
  const simCanvas = document.getElementById('sim-canvas');
  const fxCanvas = document.getElementById('fx-canvas');
  const langOverlay = document.getElementById('lang-overlay');
  const pickPt = document.getElementById('pick-pt');
  const pickEn = document.getElementById('pick-en');

  const engine = EngineMod.createEngine(simCanvas, fxCanvas);
  engine.resize(stage.clientWidth, stage.clientHeight, false);

  const params = new URLSearchParams(window.location.search);
  const qLang = params.get('lang');
  const qWorld = params.get('world');
  const qView = params.get('view');

  if (qLang === 'pt' || qLang === 'en') {
    I18n.setLang(qLang);
  } else {
    I18n.setLang(I18n.getSavedLang() || 'pt');
    if (!qWorld) {
      langOverlay.classList.remove('hidden');
      engine.setWelcomeFireflies(true);
    }
  }

  if (qWorld && window.DorvimDioramas) {
    window.DorvimDioramas.load(engine, qWorld);
    if (qWorld === 'campfire' && !qView) engine.setViewMode(2);
    for (let k = 0; k < 48; k++) engine.step();
  }
  if (qView === 'thermal') engine.setViewMode(1);
  else if (qView === 'night') engine.setViewMode(2);

  const ui = UIMod.createUI(engine);

  function chooseLanguage(lang) {
    I18n.setLang(lang);
    Audio.ensureContext();
    Audio.playChime();
    langOverlay.classList.add('hidden');
    engine.setWelcomeFireflies(false);
    ui.refreshIconsAndLabels();
  }

  pickPt.addEventListener('click', () => chooseLanguage('pt'));
  pickEn.addEventListener('click', () => chooseLanguage('en'));

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      engine.resize(stage.clientWidth, stage.clientHeight, true);
    }, 90);
  });

  // Adaptive simulation loop honoring 0.5x / 1x / 2x speed cleanly
  let lastTime = performance.now();
  let accumulator = 0;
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
    requestAnimationFrame(frame);
  }

  engine.render();
  requestAnimationFrame(frame);
})();
