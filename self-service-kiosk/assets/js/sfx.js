/**
 * KOI Thé Self-Service Kiosk — Playful Web Audio Sound Effects Engine
 * Zero external audio files; works offline, on GitHub Pages, and iPadOS Safari.
 * Uses warm marimba, bubble-pop, and sparkling chime tones tailored to KOI Thé.
 */

window.KoiSfx = (() => {
  let ctx = null;
  let enabled = true;

  function getContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /**
   * Unlock AudioContext on first user touch/click (essential for iPadOS / iOS Safari).
   */
  function unlock() {
    const c = getContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    try {
      const buf = c.createBuffer(1, 1, 22050);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start(0);
    } catch (_) {
      // Ignore if already unlocked
    }
  }

  function isEnabled() {
    return enabled;
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    if (enabled) {
      unlock();
      tap();
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  /**
   * Play a single sculpted tone with smooth attack/decay (no harsh clicks).
   */
  function playTone({
    type = 'sine',
    freq = 520,
    endFreq = null,
    startOffset = 0,
    duration = 0.12,
    gain = 0.12,
    attack = 0.008
  }) {
    if (!enabled) return;
    const c = getContext();
    if (!c) return;

    const now = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const amp = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(c.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // -------------------------------------------------------------------------
  // FUN CAFÉ / BOBA SOUND PRESETS
  // -------------------------------------------------------------------------

  /** Soft warm marimba tap for standard navigation & buttons */
  function tap() {
    playTone({ type: 'triangle', freq: 520, endFreq: 660, duration: 0.075, gain: 0.11 });
    playTone({ type: 'sine', freq: 1040, duration: 0.045, gain: 0.04 });
  }

  /** Juicy boba bubble pop (selecting drink, checking topping, + qty) */
  function pop() {
    playTone({ type: 'sine', freq: 310, endFreq: 760, duration: 0.095, gain: 0.15, attack: 0.006 });
    playTone({ type: 'triangle', freq: 620, endFreq: 980, startOffset: 0.02, duration: 0.07, gain: 0.05 });
  }

  /** Gentle downward pop (unchecking topping, - qty, back, close modal) */
  function unpop() {
    playTone({ type: 'sine', freq: 540, endFreq: 290, duration: 0.09, gain: 0.12, attack: 0.006 });
  }

  /** Musical pentatonic marimba key for phone number keypad */
  function numpad(key) {
    if (key === 'back' || key === 'clear') {
      unpop();
      return;
    }
    // Warm C-major pentatonic scale mapped to digits 0-9
    const scale = {
      '1': 523.25, // C5
      '2': 587.33, // D5
      '3': 659.25, // E5
      '4': 783.99, // G5
      '5': 880.00, // A5
      '6': 1046.50, // C6
      '7': 1174.66, // D6
      '8': 1318.51, // E6
      '9': 1567.98, // G6
      '0': 440.00  // A4
    };
    const freq = scale[String(key)] || 659.25;
    playTone({ type: 'triangle', freq, duration: 0.11, gain: 0.12, attack: 0.006 });
    playTone({ type: 'sine', freq: freq * 2, duration: 0.06, gain: 0.035, attack: 0.004 });
  }

  /** Playful sparkle chime when choosing a mood */
  function moodSelect(moodId) {
    const palettes = {
      happy: [587.33, 739.99, 880.0],
      sad: [440.0, 523.25, 659.25],
      tired: [392.0, 493.88, 587.33],
      energetic: [659.25, 880.0, 1174.66],
      stressed: [523.25, 659.25, 783.99],
      'just-because': [523.25, 659.25, 1046.5]
    };
    const notes = palettes[moodId] || [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      playTone({
        type: 'sine',
        freq: f,
        startOffset: idx * 0.055,
        duration: 0.22,
        gain: 0.11
      });
      playTone({
        type: 'triangle',
        freq: f * 2,
        startOffset: idx * 0.055,
        duration: 0.11,
        gain: 0.035
      });
    });
  }

  /** Happy boba-drop + double chime when adding/updating a drink in cart */
  function addToCart() {
    playTone({ type: 'sine', freq: 340, endFreq: 680, startOffset: 0, duration: 0.08, gain: 0.14 });
    playTone({ type: 'triangle', freq: 659.25, startOffset: 0.07, duration: 0.16, gain: 0.13 });
    playTone({ type: 'sine', freq: 987.77, startOffset: 0.14, duration: 0.24, gain: 0.13 });
  }

  /** Soft descending whoosh-pop when removing an item */
  function remove() {
    playTone({ type: 'triangle', freq: 480, endFreq: 260, startOffset: 0, duration: 0.11, gain: 0.11 });
    playTone({ type: 'sine', freq: 320, endFreq: 190, startOffset: 0.06, duration: 0.12, gain: 0.08 });
  }

  /** Gentle wooden double-boop for validation or empty-cart feedback */
  function error() {
    playTone({ type: 'triangle', freq: 240, endFreq: 200, startOffset: 0, duration: 0.09, gain: 0.13 });
    playTone({ type: 'triangle', freq: 200, endFreq: 165, startOffset: 0.11, duration: 0.12, gain: 0.12 });
  }

  /** Friendly QR / Account lookup chime */
  function qrScan() {
    playTone({ type: 'sine', freq: 783.99, startOffset: 0, duration: 0.09, gain: 0.11 });
    playTone({ type: 'sine', freq: 1174.66, startOffset: 0.08, duration: 0.16, gain: 0.12 });
  }

  /** Joyful bear-connected welcome arpeggio */
  function bearConnected() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      playTone({
        type: 'triangle',
        freq: f,
        startOffset: idx * 0.075,
        duration: 0.26,
        gain: 0.12
      });
      playTone({
        type: 'sine',
        freq: f * 2,
        startOffset: idx * 0.075 + 0.015,
        duration: 0.16,
        gain: 0.045
      });
    });
  }

  /** Warm shimmer when starting payment processing */
  function paymentStart() {
    playTone({ type: 'sine', freq: 440, endFreq: 659.25, startOffset: 0, duration: 0.16, gain: 0.11 });
    playTone({ type: 'triangle', freq: 659.25, endFreq: 880, startOffset: 0.11, duration: 0.2, gain: 0.1 });
  }

  /** Celebratory Golden Bubble Pearls victory melody + coin sparkles! */
  function paymentSuccess() {
    const melody = [
      { f: 523.25, t: 0.00, d: 0.18 },
      { f: 659.25, t: 0.09, d: 0.18 },
      { f: 783.99, t: 0.18, d: 0.18 },
      { f: 1046.50, t: 0.28, d: 0.36 }
    ];
    melody.forEach(n => {
      playTone({ type: 'triangle', freq: n.f, startOffset: n.t, duration: n.d, gain: 0.13 });
      playTone({ type: 'sine', freq: n.f * 2, startOffset: n.t + 0.01, duration: n.d * 0.8, gain: 0.045 });
    });

    // Cascading golden bubble pearl sparkles
    const sparkles = [1318.51, 1567.98, 1760.0, 2093.0];
    sparkles.forEach((f, i) => {
      playTone({
        type: 'sine',
        freq: f,
        startOffset: 0.44 + i * 0.065,
        duration: 0.22,
        gain: 0.065
      });
    });
  }

  /** Quick sparkle chime when claiming guest pearls */
  function pearlClaim() {
    const notes = [880, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      playTone({ type: 'sine', freq: f, startOffset: i * 0.06, duration: 0.22, gain: 0.1 });
    });
  }

  // Auto-unlock Web Audio on the very first touch/click anywhere (iPadOS requirement)
  const unlockOnce = () => {
    unlock();
    window.removeEventListener('pointerdown', unlockOnce, true);
    window.removeEventListener('touchstart', unlockOnce, true);
    window.removeEventListener('keydown', unlockOnce, true);
  };
  window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
  window.addEventListener('touchstart', unlockOnce, { capture: true, passive: true });
  window.addEventListener('keydown', unlockOnce, { capture: true, passive: true });

  return {
    unlock,
    isEnabled,
    setEnabled,
    toggle,
    tap,
    pop,
    unpop,
    numpad,
    moodSelect,
    addToCart,
    remove,
    error,
    qrScan,
    bearConnected,
    paymentStart,
    paymentSuccess,
    pearlClaim
  };
})();

/**
 * KOI Thé Self-Service Kiosk — Background Music (BGM) Controller
 * Plays assets/mp3/koi-bgm.mp3 in a smooth loop with iPadOS Safari gesture unlock
 * and independent mute/unmute control.
 */
window.KoiBgm = (() => {
  const TARGET_VOLUME = 0.32;
  let audio = null;
  let muted = false;
  let started = false;
  let fadeTimer = null;

  function getAudio() {
    if (!audio) {
      audio = document.getElementById('koi-bgm-audio');
      if (!audio) {
        audio = new Audio('assets/mp3/koi-bgm.mp3');
        audio.loop = true;
        audio.preload = 'auto';
      }
      audio.loop = true;
      audio.volume = TARGET_VOLUME;
    }
    return audio;
  }

  function fadeVolumeTo(target, durationMs = 350, onDone = null) {
    const a = getAudio();
    window.clearInterval(fadeTimer);
    const startVol = a.volume;
    const steps = 14;
    const stepMs = Math.max(15, Math.round(durationMs / steps));
    let currentStep = 0;

    fadeTimer = window.setInterval(() => {
      currentStep += 1;
      const ratio = Math.min(1, currentStep / steps);
      a.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * ratio));
      if (ratio >= 1) {
        window.clearInterval(fadeTimer);
        fadeTimer = null;
        if (onDone) onDone();
      }
    }, stepMs);
  }

  function tryPlay() {
    if (muted) return;
    const a = getAudio();
    if (!a.paused) {
      started = true;
      return;
    }
    a.volume = 0.02;
    const playPromise = a.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          started = true;
          fadeVolumeTo(TARGET_VOLUME, 500);
        })
        .catch(() => {
          // Autoplay blocked until first gesture (expected on iPadOS Safari)
        });
    } else {
      started = true;
      a.volume = TARGET_VOLUME;
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    const a = getAudio();
    if (muted) {
      fadeVolumeTo(0, 220, () => {
        a.pause();
      });
    } else {
      a.muted = false;
      tryPlay();
    }
    return muted;
  }

  function toggle() {
    return setMuted(!muted);
  }

  // Attempt gentle autoplay on load; if blocked (iPad Safari), unlock on first tap
  // unless the tap was specifically on the mute button itself.
  function handleFirstGesture(event) {
    if (event && event.target && event.target.closest && event.target.closest('[data-bgm-toggle]')) {
      cleanupGestureListeners();
      return;
    }
    if (!muted && !started) {
      tryPlay();
    }
    if (started) {
      cleanupGestureListeners();
    }
  }

  function cleanupGestureListeners() {
    window.removeEventListener('pointerdown', handleFirstGesture, true);
    window.removeEventListener('touchstart', handleFirstGesture, true);
    window.removeEventListener('click', handleFirstGesture, true);
    window.removeEventListener('keydown', handleFirstGesture, true);
  }

  window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', handleFirstGesture, { capture: true, passive: true });
  window.addEventListener('click', handleFirstGesture, { capture: true, passive: true });
  window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryPlay, { once: true });
  } else {
    tryPlay();
  }

  return {
    tryPlay,
    isMuted,
    setMuted,
    toggle
  };
})();
