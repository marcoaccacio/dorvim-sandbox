/* ==========================================================================
   Dorvim Sandbox — Procedural Cozy Indie Audio Engine (Web Audio API)
   Warm pentatonic marimba clicks, organic textures, bird chirps & soft FX
   ========================================================================== */

window.DorvimAudio = (function () {
  const MUTE_KEY = 'dorvim_sandbox_muted';
  let ctx = null;
  let noiseBuf = null;
  let muted = false;
  let masterGain = null;

  const cooldowns = Object.create(null);
  // Warm pentatonic scale (C4, D4, E4, G4, A4, C5, D5) for joyful tactile taps
  const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
  let noteStep = 0;

  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (_) {}

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.42;
      masterGain.connect(ctx.destination);
      noiseBuf = buildNoiseBuffer(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function buildNoiseBuffer(audioCtx) {
    const length = audioCtx.sampleRate * 1.2;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = lastOut * 2.4;
    }
    return buffer;
  }

  function canPlay(tag, minGapMs) {
    const now = performance.now();
    if (cooldowns[tag] && now - cooldowns[tag] < minGapMs) return false;
    cooldowns[tag] = now;
    return true;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = !!val;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.02);
    }
  }

  function toggleMute() {
    setMuted(!muted);
    if (!muted) playClick(1.1);
    return muted;
  }

  // Warm wooden marimba / kalimba tactile click
  function playClick(pitchMul) {
    const c = ensureContext();
    if (!c || !canPlay('click', 26)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    const mul = pitchMul || 1;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320 * mul + Math.random() * 22, t);
    osc.frequency.exponentialRampToValueAtTime(155 * mul, t + 0.038);
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.046);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  // Soft melodic wooden note when selecting an element chip
  function playSelect(idxHint) {
    const c = ensureContext();
    if (!c || !canPlay('select', 35)) return;
    const t = c.currentTime;
    const freq = PENTA[(idxHint != null ? idxHint : noteStep++) % PENTA.length];
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, t + 0.075);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.10, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // Warm kalimba arpeggio chime for diorama / welcome
  function playChime() {
    const c = ensureContext();
    if (!c || !canPlay('chime', 180)) return;
    const t = c.currentTime;
    const freqs = [392, 493.88, 587.33, 783.99];
    freqs.forEach((f, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.052);
      gain.gain.setValueAtTime(0.001, t + idx * 0.052);
      gain.gain.linearRampToValueAtTime(0.08, t + idx * 0.052 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.052 + 0.28);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t + idx * 0.052);
      osc.stop(t + idx * 0.052 + 0.3);
    });
  }

  // Delicate happy bird chirp (very infrequent!)
  function playChirp() {
    const c = ensureContext();
    if (!c || !canPlay('chirp', 2200)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    const base = 1480 + Math.random() * 420;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.38, t + 0.045);
    osc.frequency.exponentialRampToValueAtTime(base * 1.1, t + 0.09);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // Subtle tactile painting sound based on material feel
  function playPaint(kind) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime;

    if (kind === 'liquid') {
      if (!canPlay('paint_liq', 78)) return;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      const base = 310 + Math.random() * 230;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.42, t + 0.045);
      gain.gain.setValueAtTime(0.042, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.06);
      return;
    }

    if (kind === 'gas' || kind === 'wind') {
      if (!canPlay('paint_wind', 95)) return;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'wind' ? 600 + Math.random() * 200 : 880, t);
      filter.Q.value = 2.2;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(t, Math.random() * 0.5, 0.17);
      return;
    }

    if (kind === 'solid') {
      if (!canPlay('paint_sol', 65)) return;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190 + Math.random() * 40, t);
      osc.frequency.exponentialRampToValueAtTime(112, t + 0.025);
      gain.gain.setValueAtTime(0.042, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.034);
      return;
    }

    if (!canPlay('paint_pow', 58)) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1550 + Math.random() * 680, t);
    filter.Q.value = 1.6;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t, Math.random() * 0.6, 0.05);
  }

  // Layered boom: sharp crack, low thump, rolling noise and a tail of debris.
  function playExplosion(strength) {
    const c = ensureContext();
    if (!c || !canPlay('boom', 90)) return;
    const t = c.currentTime;
    const s = Math.min(1.5, Math.max(0.4, strength || 1));

    const noise = (at, dur, type, from, to, level) => {
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(from, at);
      filter.frequency.exponentialRampToValueAtTime(to, at + dur);
      const gain = c.createGain();
      gain.gain.setValueAtTime(level, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(at, Math.random() * 0.3);
      src.stop(at + dur + 0.02);
    };

    noise(t, 0.05, 'highpass', 1800, 900, 0.14 * s);          // crack
    noise(t, 0.55 * s, 'lowpass', 950, 70, 0.24 * s);         // body
    noise(t + 0.09, 0.95 * s, 'lowpass', 260, 45, 0.13 * s);  // rumble
    const crumbs = 2 + Math.round(s * 4);
    for (let k = 0; k < crumbs; k++) {
      noise(t + 0.14 + Math.random() * 0.5 * s, 0.035, 'bandpass', 900 + Math.random() * 1800, 600, 0.05);
    }

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105 - s * 20, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.4 * s);
    gain.gain.setValueAtTime(0.3 * s, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5 * s);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.52 * s);
  }

  function playPop(high) {
    const c = ensureContext();
    if (!c || !canPlay(high ? 'pop_hi' : 'pop_lo', 45)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    const startF = high ? 580 + Math.random() * 260 : 280 + Math.random() * 140;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(startF * (high ? 1.8 : 0.42), t + 0.055);
    gain.gain.setValueAtTime(0.10, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  function playZap(big) {
    const c = ensureContext();
    if (!c || !canPlay(big ? 'thunder' : 'zap', big ? 220 : 85)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(big ? 420 : 680 + Math.random() * 260, t);
    osc.frequency.exponentialRampToValueAtTime(big ? 75 : 190, t + (big ? 0.18 : 0.06));
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = big ? 700 : 1800;
    gain.gain.setValueAtTime(big ? 0.15 : 0.065, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.22 : 0.07));
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + (big ? 0.24 : 0.08));
  }

  function playSizzle() {
    const c = ensureContext();
    if (!c || !canPlay('sizzle', 130)) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.042, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t, Math.random() * 0.5, 0.12);
  }

  function playCrackle() {
    const c = ensureContext();
    if (!c || !canPlay('crackle', 200)) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200 + Math.random() * 1400;
    filter.Q.value = 3;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.028, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t, Math.random() * 0.6, 0.038);
  }

  function playBounce() {
    const c = ensureContext();
    if (!c || !canPlay('bounce', 80)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(460, t + 0.09);
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  // Tactile soft suction pop when grabbing / releasing with Agarrar tool
  function playGrab(pickingUp) {
    const c = ensureContext();
    if (!c || !canPlay('grab', 70)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    if (pickingUp) {
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.065);
    } else {
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(165, t + 0.06);
    }
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  // Crisp crystalline glass/ice shatter on shockwave impact
  function playShatter() {
    const c = ensureContext();
    if (!c || !canPlay('shatter', 90)) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3400;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t, Math.random() * 0.5, 0.1);
  }

  // Subtle authentic Geiger counter tick inside active nuclear reactors
  function playGeiger() {
    const c = ensureContext();
    if (!c || !canPlay('geiger', 140)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2400 + Math.random() * 900, t);
    gain.gain.setValueAtTime(0.022, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.012);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.014);
  }

  // Organic water droplet splash & bubbly plop
  function playSplash() {
    const c = ensureContext();
    if (!c || !canPlay('splash', 110)) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    const f0 = 260 + Math.random() * 190;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.85, t + 0.055);
    gain.gain.setValueAtTime(0.036, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.068);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.072);

    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100 + Math.random() * 600;
    filter.Q.value = 1.4;
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.028, t);
    nGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(masterGain);
    src.start(t, Math.random() * 0.5, 0.08);
  }

  // Effervescent fizz (baking soda + vinegar, mentos + soda, electrolysis)
  function playFizz() {
    const c = ensureContext();
    if (!c || !canPlay('fizz', 120)) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3400 + Math.random() * 900;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.032, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t, Math.random() * 0.5, 0.14);
  }

  // Joyful bright discovery sparkle for the Reaction Almanac
  function playDiscover() {
    const c = ensureContext();
    if (!c || !canPlay('discover', 400)) return;
    const t = c.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      const at = t + idx * 0.048;
      osc.frequency.setValueAtTime(f, at);
      gain.gain.setValueAtTime(0.001, at);
      gain.gain.linearRampToValueAtTime(0.075, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, at + 0.22);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(at);
      osc.stop(at + 0.24);
    });
  }

  return {
    ensureContext,
    isMuted,
    setMuted,
    toggleMute,
    playClick,
    playSelect,
    playChime,
    playChirp,
    playPaint,
    playExplosion,
    playPop,
    playZap,
    playSizzle,
    playCrackle,
    playBounce,
    playGrab,
    playShatter,
    playGeiger,
    playSplash,
    playFizz,
    playDiscover
  };
})();
