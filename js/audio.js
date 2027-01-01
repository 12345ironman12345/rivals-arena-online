/* RIVALS ARENA — procedural sound effects (Web Audio API, fully guarded) */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var ctx = null, master = null, noiseBuf = null, enabled = true, ready = false;

  function AC() { return window.AudioContext || window.webkitAudioContext; }

  function ensure() {
    if (ready) { if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } return true; }
    try {
      var C = AC();
      if (!C) return false;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      // 1 second white noise buffer
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ready = true;
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e2) {} }
      return true;
    } catch (e) { ready = false; return false; }
  }

  function tone(o) {
    // o: freq, to, dur, type, gain, delay, attack
    if (!enabled || !ready && !ensure()) return;
    try {
      var t0 = ctx.currentTime + (o.delay || 0);
      var osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.freq), t0);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.dur);
      var gv = o.gain == null ? 0.2 : o.gain;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gv), t0 + (o.attack || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + o.dur + 0.03);
    } catch (e) {}
  }

  function noise(o) {
    // o: dur, gain, freq, to, q, type, delay
    if (!enabled || !ready && !ensure()) return;
    try {
      var t0 = ctx.currentTime + (o.delay || 0);
      var src = ctx.createBufferSource(); src.buffer = noiseBuf;
      src.loop = true;
      var f = ctx.createBiquadFilter();
      f.type = o.type || 'lowpass';
      f.frequency.setValueAtTime(o.freq || 1200, t0);
      if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.to), t0 + o.dur);
      f.Q.value = o.q || 0.7;
      var g = ctx.createGain();
      var gv = o.gain == null ? 0.25 : o.gain;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gv), t0 + (o.attack || 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0, Math.random() * 0.5); src.stop(t0 + o.dur + 0.05);
    } catch (e) {}
  }

  // v3: punchy category gunfire layer [lowFreq, lowDur, weight]
  var GUN_LAYER = {
    ar: [150, 0.09, 0.11], tac_ar: [155, 0.085, 0.1], ak: [115, 0.11, 0.16], burst: [160, 0.08, 0.1],
    smg: [190, 0.06, 0.08], p90: [205, 0.05, 0.07], ump: [175, 0.07, 0.09],
    lmg: [120, 0.1, 0.14], minigun: [130, 0.06, 0.1],
    pistol: [210, 0.07, 0.1], silenced: [260, 0.05, 0.06], deagle: [100, 0.16, 0.2], revolver: [110, 0.14, 0.18], dual: [200, 0.07, 0.09], rail_pistol: [180, 0.1, 0.12],
    shotgun: [85, 0.2, 0.22], pump: [90, 0.19, 0.2], auto_shot: [100, 0.14, 0.16], db: [80, 0.24, 0.26], sawed: [85, 0.22, 0.24],
    sniper: [62, 0.34, 0.3], sniper_auto: [70, 0.24, 0.24], crossbow: [110, 0.1, 0.12],
    carbine: [170, 0.085, 0.11], vector: [195, 0.055, 0.075], striker: [95, 0.15, 0.17], scout: [88, 0.24, 0.22],
    hunting: [66, 0.3, 0.27], gl: [100, 0.2, 0.19], tesla: [280, 0.07, 0.06], op_orbital_laser: [180, 0.16, 0.17], op_star_blaster: [210, 0.06, 0.09]
  };

  /* v25.0 — skin-family nuance tint layer for hitmarker · headshot · kill confirm sounds.
     Layers a subtle texture on top of the existing cue without changing its readability:
     ice = crystal ping · magma = low sizzle · cyber = digital tick · sakura = soft chime · dragon = deep punch. */
  var SKIN_TINTS = {
    ice: function (v) {
      tone({ freq: 5274, dur: 0.085, type: 'sine', gain: 0.05 * v });
      tone({ freq: 3951, dur: 0.055, type: 'sine', gain: 0.03 * v, delay: 0.02 });
    },
    magma: function (v) {
      noise({ dur: 0.1, gain: 0.065 * v, freq: 430, to: 130, q: 0.9, type: 'bandpass' });
      tone({ freq: 74, to: 44, dur: 0.13, type: 'sawtooth', gain: 0.055 * v });
    },
    cyber: function (v) {
      tone({ freq: 2816, dur: 0.018, type: 'square', gain: 0.04 * v });
      tone({ freq: 4224, dur: 0.012, type: 'square', gain: 0.028 * v, delay: 0.014 });
    },
    sakura: function (v) {
      tone({ freq: 1568, to: 2093, dur: 0.12, type: 'sine', gain: 0.055 * v });
      tone({ freq: 2637, dur: 0.1, type: 'sine', gain: 0.028 * v, delay: 0.05 });
    },
    dragon: function (v) {
      tone({ freq: 92, to: 48, dur: 0.13, type: 'sine', gain: 0.16 * v });
      noise({ dur: 0.05, gain: 0.05 * v, freq: 320, to: 120, q: 1.0 });
      noise({ dur: 0.032, gain: 0.045 * v, freq: 2400, to: 900, q: 1.4, type: 'bandpass' });
    }
  };
  /* v26.0 — reload + kill-confirm skin nuance layers: same five families, subtler than the hit cue,
     layered on top of the mechanical reload click-clack and the kill confirm chime. */
  var SKIN_RELOAD_TINTS = {
    ice: function (v) { tone({ freq: 4186, dur: 0.05, type: 'sine', gain: 0.035 * v, delay: 0.06 }); noise({ dur: 0.03, gain: 0.03 * v, freq: 5200, to: 3000, q: 1.6, type: 'bandpass', delay: 0.05 }); },
    magma: function (v) { noise({ dur: 0.09, gain: 0.045 * v, freq: 420, to: 150, q: 0.9, type: 'bandpass', delay: 0.04 }); },
    cyber: function (v) { tone({ freq: 2816, dur: 0.014, type: 'square', gain: 0.03 * v, delay: 0.05 }); tone({ freq: 3520, dur: 0.012, type: 'square', gain: 0.022 * v, delay: 0.09 }); },
    sakura: function (v) { tone({ freq: 1760, to: 2349, dur: 0.09, type: 'sine', gain: 0.04 * v, delay: 0.05 }); },
    dragon: function (v) { tone({ freq: 84, to: 46, dur: 0.11, type: 'sine', gain: 0.1 * v, delay: 0.04 }); noise({ dur: 0.04, gain: 0.035 * v, freq: 280, to: 110, q: 1.0, delay: 0.04 }); }
  };
  var SKIN_KILL_TINTS = {
    ice: function (v) { tone({ freq: 6272, dur: 0.16, type: 'sine', gain: 0.05 * v, delay: 0.08 }); tone({ freq: 4186, dur: 0.2, type: 'sine', gain: 0.03 * v, delay: 0.12 }); },
    magma: function (v) { noise({ dur: 0.16, gain: 0.06 * v, freq: 380, to: 90, q: 0.8, type: 'bandpass', delay: 0.07 }); tone({ freq: 68, to: 38, dur: 0.2, type: 'sawtooth', gain: 0.06 * v, delay: 0.06 }); },
    cyber: function (v) { tone({ freq: 3136, dur: 0.016, type: 'square', gain: 0.04 * v, delay: 0.08 }); tone({ freq: 4698, dur: 0.014, type: 'square', gain: 0.03 * v, delay: 0.11 }); tone({ freq: 6272, dur: 0.02, type: 'square', gain: 0.024 * v, delay: 0.14 }); },
    sakura: function (v) { tone({ freq: 2093, to: 2637, dur: 0.16, type: 'sine', gain: 0.055 * v, delay: 0.08 }); tone({ freq: 3136, dur: 0.16, type: 'sine', gain: 0.03 * v, delay: 0.14 }); },
    /* v29.0 — dragon upgraded to a layered flame crackle (crimson_dragon / tiger kill-burst SE) */
    dragon: function (v) { tone({ freq: 98, to: 44, dur: 0.24, type: 'sine', gain: 0.14 * v, delay: 0.06 }); noise({ dur: 0.06, gain: 0.055 * v, freq: 3400, to: 1200, q: 2.4, type: 'bandpass', delay: 0.06 }); noise({ dur: 0.05, gain: 0.05 * v, freq: 2600, to: 900, q: 2.8, type: 'bandpass', delay: 0.12 }); noise({ dur: 0.07, gain: 0.045 * v, freq: 4200, to: 1500, q: 2.2, type: 'bandpass', delay: 0.18 }); noise({ dur: 0.09, gain: 0.04 * v, freq: 700, to: 260, q: 1.3, type: 'bandpass', delay: 0.07 }); },
    /* v29.0 — kill-burst exclusive SE tints: crest (golden chime) · void (deep reverse whoop / sub) */
    crest: function (v) { tone({ freq: 1568, dur: 0.18, type: 'sine', gain: 0.05 * v, delay: 0.04 }); tone({ freq: 2093, dur: 0.18, type: 'sine', gain: 0.044 * v, delay: 0.1 }); tone({ freq: 3136, dur: 0.26, type: 'sine', gain: 0.036 * v, delay: 0.16 }); tone({ freq: 1046, dur: 0.24, type: 'triangle', gain: 0.03 * v, delay: 0.04 }); },
    void: function (v) { tone({ freq: 96, to: 34, dur: 0.36, type: 'sine', gain: 0.16 * v, delay: 0.04 }); tone({ freq: 230, to: 52, dur: 0.28, type: 'sawtooth', gain: 0.048 * v, delay: 0.02 }); noise({ dur: 0.2, gain: 0.036 * v, freq: 170, to: 58, q: 1.2, type: 'bandpass', delay: 0.02 }); },
    /* v30.0 — star (galaxy 별빛 트윙클) · petal (sakura 부드러운 차임) · shard (ice 유리 파편) → total 10 kill-burst SE families */
    star: function (v) { tone({ freq: 2637, dur: 0.1, type: 'sine', gain: 0.055 * v, delay: 0.05 }); tone({ freq: 3520, dur: 0.12, type: 'sine', gain: 0.045 * v, delay: 0.11 }); tone({ freq: 5274, dur: 0.18, type: 'sine', gain: 0.04 * v, delay: 0.17 }); tone({ freq: 1319, dur: 0.22, type: 'triangle', gain: 0.03 * v, delay: 0.05 }); noise({ dur: 0.05, gain: 0.022 * v, freq: 6800, to: 5200, q: 3.2, type: 'bandpass', delay: 0.08 }); },
    petal: function (v) { tone({ freq: 1319, to: 1568, dur: 0.16, type: 'sine', gain: 0.06 * v, delay: 0.06 }); tone({ freq: 1976, dur: 0.18, type: 'sine', gain: 0.042 * v, delay: 0.13 }); tone({ freq: 2637, dur: 0.2, type: 'sine', gain: 0.03 * v, delay: 0.2 }); noise({ dur: 0.1, gain: 0.02 * v, freq: 3200, to: 5200, q: 1.1, type: 'bandpass', delay: 0.1 }); },
    shard: function (v) { noise({ dur: 0.09, gain: 0.07 * v, freq: 6200, to: 4100, q: 3.4, type: 'bandpass', delay: 0.04 }); tone({ freq: 4186, dur: 0.07, type: 'triangle', gain: 0.045 * v, delay: 0.05 }); tone({ freq: 5588, dur: 0.06, type: 'triangle', gain: 0.035 * v, delay: 0.1 }); tone({ freq: 6272, dur: 0.16, type: 'sine', gain: 0.032 * v, delay: 0.14 }); }
  };

  var SFX = {
    killTints: Object.keys(SKIN_KILL_TINTS),
    init: function () { ensure(); },
    setEnabled: function (v) { enabled = !!v; },
    last: { name: '', tint: '' },
    play: function (name, vol, tint) {
      if (!enabled) return;
      if (!ready && !ensure()) return;
      var v = vol == null ? 1 : vol;
      SFX.last = { name: name, tint: tint || '' };
      switch (name) {
        case 'ar':
          noise({ dur: 0.075, gain: 0.3 * v, freq: 2600, to: 600, q: 0.8 });
          tone({ freq: 190, to: 70, dur: 0.07, type: 'square', gain: 0.1 * v });
          break;
        case 'sniper':
          noise({ dur: 0.3, gain: 0.5 * v, freq: 3800, to: 260, q: 0.6 });
          tone({ freq: 150, to: 38, dur: 0.32, type: 'sawtooth', gain: 0.22 * v });
          noise({ dur: 0.8, gain: 0.12 * v, freq: 900, to: 120, delay: 0.04 });
          break;
        case 'shotgun':
          noise({ dur: 0.24, gain: 0.5 * v, freq: 1700, to: 180, q: 0.7 });
          tone({ freq: 120, to: 34, dur: 0.25, type: 'square', gain: 0.2 * v });
          break;
        case 'smg':
          noise({ dur: 0.045, gain: 0.22 * v, freq: 3000, to: 1100, q: 0.9 });
          tone({ freq: 260, to: 120, dur: 0.045, type: 'square', gain: 0.07 * v });
          break;
        case 'revolver':
          noise({ dur: 0.16, gain: 0.42 * v, freq: 2200, to: 320, q: 0.6 });
          tone({ freq: 140, to: 44, dur: 0.18, type: 'sawtooth', gain: 0.2 * v });
          noise({ dur: 0.32, gain: 0.1 * v, freq: 900, to: 160, delay: 0.03 });
          break;
        case 'minigun':
          noise({ dur: 0.04, gain: 0.2 * v, freq: 2000, to: 700, q: 0.8 });
          tone({ freq: 150, to: 80, dur: 0.04, type: 'square', gain: 0.08 * v });
          break;
        case 'bow':
          noise({ dur: 0.09, gain: 0.12 * v, freq: 600, to: 2400, q: 2.2, type: 'bandpass' });
          tone({ freq: 220, to: 130, dur: 0.12, type: 'triangle', gain: 0.1 * v });
          break;
        case 'rpg':
          noise({ dur: 0.36, gain: 0.46 * v, freq: 1400, to: 180, q: 0.5 });
          tone({ freq: 110, to: 40, dur: 0.34, type: 'sawtooth', gain: 0.2 * v });
          noise({ dur: 0.5, gain: 0.12 * v, freq: 500, to: 2600, q: 1.2, type: 'bandpass', delay: 0.05 });
          break;
        case 'railgun':
          tone({ freq: 2400, to: 180, dur: 0.24, type: 'sawtooth', gain: 0.14 * v });
          tone({ freq: 1200, to: 2600, dur: 0.12, type: 'sine', gain: 0.12 * v, delay: 0.01 });
          noise({ dur: 0.22, gain: 0.24 * v, freq: 5200, to: 600, q: 1.4, type: 'bandpass' });
          break;
        case 'knife':
          noise({ dur: 0.1, gain: 0.18 * v, freq: 900, to: 5200, q: 2.8, type: 'bandpass' });
          tone({ freq: 1700, to: 1100, dur: 0.09, type: 'triangle', gain: 0.06 * v });
          break;
        case 'backstab':
          noise({ dur: 0.14, gain: 0.3 * v, freq: 600, to: 4200, q: 2.0, type: 'bandpass' });
          tone({ freq: 1400, to: 400, dur: 0.2, type: 'sawtooth', gain: 0.14 * v });
          tone({ freq: 880, to: 1760, dur: 0.16, type: 'triangle', gain: 0.12 * v, delay: 0.03 });
          break;
        case 'katana':
          noise({ dur: 0.16, gain: 0.22 * v, freq: 700, to: 4200, q: 2.5, type: 'bandpass' });
          tone({ freq: 1450, to: 820, dur: 0.14, type: 'triangle', gain: 0.07 * v });
          break;
        case 'knifeSpin':
          // v3.5 crisp metallic "씽!" twirl swoosh (blade flourish, no boom)
          noise({ dur: 0.30, gain: 0.2 * v, freq: 700, to: 5600, q: 3.4, type: 'bandpass' });
          noise({ dur: 0.22, gain: 0.13 * v, freq: 2600, to: 900, q: 2.2, type: 'bandpass', delay: 0.17 });
          tone({ freq: 2100, to: 3200, dur: 0.22, type: 'sine', gain: 0.065 * v, delay: 0.03 });
          tone({ freq: 3300, to: 2400, dur: 0.18, type: 'triangle', gain: 0.045 * v, delay: 0.13 });
          break;
        case 'dance':
          // v4.3 playful teabag dance ditty — bouncy boing + two quick happy notes (AudioContext guarded)
          tone({ freq: 220, to: 520, dur: 0.12, type: 'triangle', gain: 0.14 * v });
          tone({ freq: 440, dur: 0.09, type: 'square', gain: 0.06 * v, delay: 0.11 });
          tone({ freq: 660, dur: 0.09, type: 'triangle', gain: 0.11 * v, delay: 0.20 });
          tone({ freq: 330, to: 660, dur: 0.12, type: 'sine', gain: 0.13 * v, delay: 0.29 });
          noise({ dur: 0.05, gain: 0.06 * v, freq: 1800, to: 900, q: 1.2, type: 'bandpass', delay: 0.29 });
          break;
        case 'throw':
          noise({ dur: 0.2, gain: 0.14 * v, freq: 400, to: 1500, q: 1.5, type: 'bandpass' });
          break;
        case 'explode':
          noise({ dur: 0.9, gain: 0.62 * v, freq: 1200, to: 70, q: 0.5 });
          tone({ freq: 82, to: 24, dur: 0.8, type: 'sine', gain: 0.4 * v });
          noise({ dur: 0.35, gain: 0.25 * v, freq: 5000, to: 800, delay: 0.02 });
          break;
        case 'hit':
          tone({ freq: 1100, to: 900, dur: 0.045, type: 'triangle', gain: 0.13 * v });
          break;
        case 'headshot':
          tone({ freq: 1900, to: 2500, dur: 0.09, type: 'triangle', gain: 0.2 * v });
          tone({ freq: 2800, dur: 0.16, type: 'sine', gain: 0.11 * v, delay: 0.03 });
          tone({ freq: 3720, dur: 0.24, type: 'sine', gain: 0.08 * v, delay: 0.02 });
          tone({ freq: 4550, dur: 0.2, type: 'sine', gain: 0.05 * v, delay: 0.03 });
          noise({ dur: 0.05, gain: 0.12 * v, freq: 6400, to: 3800, q: 2.4, type: 'bandpass', delay: 0.01 });
          break;
        case 'kill':
          tone({ freq: 720, to: 1180, dur: 0.1, type: 'triangle', gain: 0.18 * v });
          tone({ freq: 1480, dur: 0.16, type: 'sine', gain: 0.12 * v, delay: 0.07 });
          break;
        case 'hurt':
          noise({ dur: 0.13, gain: 0.26 * v, freq: 520, to: 160, q: 0.8 });
          tone({ freq: 110, to: 60, dur: 0.14, type: 'sawtooth', gain: 0.16 * v });
          break;
        case 'dash':
          noise({ dur: 0.18, gain: 0.18 * v, freq: 500, to: 2400, q: 1.2, type: 'bandpass' });
          break;
        case 'slide':
          // v22.0 — gritty slide friction: bandpass scrape + low rolling rumble + fabric hiss
          noise({ dur: 0.38, gain: 0.24 * v, freq: 3400, to: 320, q: 1.25, type: 'bandpass' });
          noise({ dur: 0.42, gain: 0.20 * v, freq: 380, to: 90, q: 0.7, type: 'lowpass' });
          noise({ dur: 0.20, gain: 0.09 * v, freq: 6200, to: 2400, q: 0.9, type: 'highpass', delay: 0.02 });
          break;
        case 'hop':
          // v22.0 — slide-jump (bunny hop): snappy push-off whoosh with a light springy lift
          noise({ dur: 0.16, gain: 0.20 * v, freq: 520, to: 2800, q: 1.1, type: 'bandpass' });
          tone({ freq: 190, to: 520, dur: 0.14, type: 'triangle', gain: 0.12 * v });
          tone({ freq: 760, to: 1480, dur: 0.10, type: 'sine', gain: 0.05 * v, delay: 0.01 });
          break;
        case 'jump':
          tone({ freq: 240, to: 430, dur: 0.11, type: 'sine', gain: 0.09 * v });
          break;
        case 'pad':
          tone({ freq: 260, to: 880, dur: 0.28, type: 'triangle', gain: 0.16 * v });
          tone({ freq: 520, to: 1320, dur: 0.3, type: 'sine', gain: 0.08 * v, delay: 0.02 });
          break;
        case 'reload':
          // v22.0 — click-clack reload: mag release click → mag slide-out → fresh mag seat → bolt rack
          tone({ freq: 420, to: 240, dur: 0.045, type: 'square', gain: 0.075 * v });
          noise({ dur: 0.035, gain: 0.14 * v, freq: 3600, to: 1500, q: 1.8, type: 'bandpass', delay: 0.015 });
          noise({ dur: 0.12, gain: 0.10 * v, freq: 1200, to: 420, q: 1.0, type: 'bandpass', delay: 0.07 });
          tone({ freq: 300, to: 190, dur: 0.05, type: 'triangle', gain: 0.06 * v, delay: 0.07 });
          noise({ dur: 0.06, gain: 0.16 * v, freq: 1900, to: 700, q: 1.2, type: 'bandpass', delay: 0.22 });
          tone({ freq: 560, to: 340, dur: 0.05, type: 'square', gain: 0.07 * v, delay: 0.22 });
          noise({ dur: 0.05, gain: 0.13 * v, freq: 2800, to: 1000, q: 1.6, type: 'bandpass', delay: 0.30 });
          break;
        case 'reloadDone':
          // crisp bolt-rack clack then a tiny metallic ring
          noise({ dur: 0.05, gain: 0.18 * v, freq: 2900, to: 900, q: 1.5, type: 'bandpass' });
          tone({ freq: 620, to: 420, dur: 0.04, type: 'square', gain: 0.075 * v });
          noise({ dur: 0.06, gain: 0.17 * v, freq: 2300, to: 800, q: 1.3, type: 'bandpass', delay: 0.06 });
          tone({ freq: 880, to: 1240, dur: 0.05, type: 'square', gain: 0.06 * v, delay: 0.07 });
          tone({ freq: 2200, dur: 0.10, type: 'sine', gain: 0.035 * v, delay: 0.08 });
          break;
        case 'empty':
          tone({ freq: 180, to: 140, dur: 0.05, type: 'square', gain: 0.07 * v });
          break;
        case 'click':
          tone({ freq: 600, to: 480, dur: 0.035, type: 'triangle', gain: 0.07 * v });
          break;
        case 'ui':
          tone({ freq: 760, to: 1020, dur: 0.07, type: 'sine', gain: 0.09 * v });
          break;
        case 'countdown':
          tone({ freq: 520, dur: 0.12, type: 'square', gain: 0.1 * v });
          break;
        case 'go':
          tone({ freq: 780, to: 1180, dur: 0.22, type: 'square', gain: 0.12 * v });
          [784, 988, 1319].forEach(function (f, i) { tone({ freq: f, dur: 0.16, type: 'triangle', gain: 0.1 * v, delay: i * 0.05 }); });
          break;
        case 'roundWin':
          [523, 659, 784, 1046].forEach(function (f, i) { tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.13 * v, delay: i * 0.09 }); });
          break;
        case 'roundLose':
          [392, 330, 262].forEach(function (f, i) { tone({ freq: f, dur: 0.24, type: 'triangle', gain: 0.12 * v, delay: i * 0.12 }); });
          break;
        case 'matchWin':
          [392, 523, 659, 784, 1046, 1318].forEach(function (f, i) { tone({ freq: f, dur: 0.28, type: 'triangle', gain: 0.14 * v, delay: i * 0.1 }); });
          tone({ freq: 1568, dur: 0.6, type: 'sine', gain: 0.1 * v, delay: 0.65 });
          break;
        case 'matchLose':
          [392, 349, 294, 220].forEach(function (f, i) { tone({ freq: f, dur: 0.32, type: 'triangle', gain: 0.12 * v, delay: i * 0.16 }); });
          break;
        case 'buy':
          [660, 880, 1320].forEach(function (f, i) { tone({ freq: f, dur: 0.13, type: 'triangle', gain: 0.12 * v, delay: i * 0.06 }); });
          break;
        case 'equip':
          tone({ freq: 880, to: 1170, dur: 0.09, type: 'triangle', gain: 0.1 * v });
          break;
        case 'deny':
          tone({ freq: 220, to: 150, dur: 0.16, type: 'sawtooth', gain: 0.1 * v });
          break;
        case 'death':
          tone({ freq: 300, to: 70, dur: 0.5, type: 'sawtooth', gain: 0.13 * v });
          noise({ dur: 0.25, gain: 0.14 * v, freq: 800, to: 120 });
          break;
        case 'multi':
          tone({ freq: 990, to: 1480, dur: 0.12, type: 'triangle', gain: 0.14 * v });
          tone({ freq: 1480, dur: 0.2, type: 'sine', gain: 0.1 * v, delay: 0.09 });
          break;
        case 'pistol':
          noise({ dur: 0.07, gain: 0.28 * v, freq: 2700, to: 800, q: 0.8 });
          tone({ freq: 420, to: 150, dur: 0.07, type: 'square', gain: 0.09 * v });
          break;
        case 'burst':
          noise({ dur: 0.05, gain: 0.24 * v, freq: 3200, to: 900, q: 0.9 });
          tone({ freq: 520, to: 210, dur: 0.05, type: 'triangle', gain: 0.1 * v });
          break;
        case 'deagle':
          noise({ dur: 0.2, gain: 0.5 * v, freq: 1600, to: 220, q: 0.6 });
          tone({ freq: 125, to: 38, dur: 0.22, type: 'sawtooth', gain: 0.24 * v });
          noise({ dur: 0.34, gain: 0.1 * v, freq: 800, to: 150, delay: 0.03 });
          break;
        case 'crossbow':
          tone({ freq: 340, to: 130, dur: 0.12, type: 'triangle', gain: 0.16 * v });
          noise({ dur: 0.14, gain: 0.14 * v, freq: 700, to: 3000, q: 2.2, type: 'bandpass' });
          break;
        case 'flare':
          noise({ dur: 0.32, gain: 0.26 * v, freq: 500, to: 2400, q: 1.4, type: 'bandpass' });
          tone({ freq: 520, to: 170, dur: 0.26, type: 'triangle', gain: 0.14 * v });
          break;
        case 'freeze':
          tone({ freq: 1700, to: 2700, dur: 0.12, type: 'sine', gain: 0.14 * v });
          tone({ freq: 860, to: 1560, dur: 0.16, type: 'triangle', gain: 0.1 * v, delay: 0.01 });
          noise({ dur: 0.14, gain: 0.14 * v, freq: 4200, to: 1600, q: 1.2, type: 'highpass' });
          break;
        case 'hammer':
          noise({ dur: 0.17, gain: 0.5 * v, freq: 520, to: 80, q: 0.5 });
          tone({ freq: 92, to: 32, dur: 0.24, type: 'sine', gain: 0.32 * v });
          tone({ freq: 230, to: 88, dur: 0.09, type: 'square', gain: 0.1 * v });
          break;
        case 'plasma':
          tone({ freq: 960, to: 270, dur: 0.1, type: 'sawtooth', gain: 0.12 * v });
          tone({ freq: 1600, to: 620, dur: 0.12, type: 'sine', gain: 0.11 * v, delay: 0.01 });
          break;
        case 'dual':
          noise({ dur: 0.05, gain: 0.22 * v, freq: 2900, to: 900, q: 0.9 });
          tone({ freq: 400, to: 150, dur: 0.05, type: 'square', gain: 0.08 * v });
          noise({ dur: 0.05, gain: 0.2 * v, freq: 2600, to: 800, q: 0.9, delay: 0.045 });
          tone({ freq: 360, to: 140, dur: 0.05, type: 'square', gain: 0.07 * v, delay: 0.045 });
          break;
        case 'db':
          noise({ dur: 0.3, gain: 0.56 * v, freq: 1500, to: 140, q: 0.6 });
          tone({ freq: 100, to: 30, dur: 0.3, type: 'square', gain: 0.26 * v });
          break;
        case 'auto_shot':
          noise({ dur: 0.13, gain: 0.36 * v, freq: 1900, to: 300, q: 0.7 });
          tone({ freq: 150, to: 58, dur: 0.13, type: 'square', gain: 0.16 * v });
          break;
        case 'lmg':
          noise({ dur: 0.09, gain: 0.32 * v, freq: 2200, to: 480, q: 0.8 });
          tone({ freq: 170, to: 62, dur: 0.08, type: 'square', gain: 0.13 * v });
          break;
        case 'sniper_auto':
          noise({ dur: 0.22, gain: 0.44 * v, freq: 3200, to: 250, q: 0.6 });
          tone({ freq: 140, to: 42, dur: 0.24, type: 'sawtooth', gain: 0.2 * v });
          noise({ dur: 0.5, gain: 0.1 * v, freq: 900, to: 140, delay: 0.04 });
          break;
        case 'axe':
          noise({ dur: 0.18, gain: 0.22 * v, freq: 520, to: 3200, q: 2.4, type: 'bandpass' });
          tone({ freq: 260, to: 92, dur: 0.12, type: 'triangle', gain: 0.12 * v, delay: 0.03 });
          break;
        case 'flamethrower':
          noise({ dur: 0.12, gain: 0.2 * v, freq: 760, to: 1900, q: 1.0, type: 'bandpass' });
          tone({ freq: 92, to: 124, dur: 0.08, type: 'sawtooth', gain: 0.05 * v });
          break;
        case 'laser':
          tone({ freq: 2300, to: 680, dur: 0.08, type: 'sawtooth', gain: 0.1 * v });
          tone({ freq: 1400, to: 2700, dur: 0.06, type: 'sine', gain: 0.09 * v });
          break;
        case 'silenced':
          noise({ dur: 0.06, gain: 0.11 * v, freq: 1300, to: 380, q: 0.9 });
          tone({ freq: 310, to: 160, dur: 0.055, type: 'triangle', gain: 0.06 * v });
          break;
        case 'tac_ar':
          noise({ dur: 0.065, gain: 0.26 * v, freq: 2900, to: 700, q: 0.85 });
          tone({ freq: 215, to: 92, dur: 0.06, type: 'square', gain: 0.09 * v });
          break;
        case 'ak':
          noise({ dur: 0.1, gain: 0.36 * v, freq: 1900, to: 380, q: 0.7 });
          tone({ freq: 140, to: 52, dur: 0.09, type: 'sawtooth', gain: 0.17 * v });
          break;
        case 'p90':
          noise({ dur: 0.035, gain: 0.19 * v, freq: 3300, to: 1250, q: 0.95 });
          tone({ freq: 300, to: 140, dur: 0.035, type: 'square', gain: 0.06 * v });
          break;
        case 'ump':
          noise({ dur: 0.06, gain: 0.25 * v, freq: 2400, to: 700, q: 0.85 });
          tone({ freq: 200, to: 88, dur: 0.06, type: 'square', gain: 0.1 * v });
          break;
        case 'pump':
          noise({ dur: 0.22, gain: 0.46 * v, freq: 1600, to: 200, q: 0.65 });
          tone({ freq: 120, to: 40, dur: 0.2, type: 'square', gain: 0.2 * v });
          noise({ dur: 0.06, gain: 0.16 * v, freq: 2600, to: 1200, delay: 0.34, type: 'bandpass', q: 1.6 });
          break;
        case 'sawed':
          noise({ dur: 0.28, gain: 0.52 * v, freq: 1400, to: 160, q: 0.55 });
          tone({ freq: 95, to: 30, dur: 0.26, type: 'square', gain: 0.24 * v });
          break;
        case 'rail_pistol':
          tone({ freq: 1900, to: 240, dur: 0.16, type: 'sawtooth', gain: 0.14 * v });
          tone({ freq: 700, to: 2500, dur: 0.08, type: 'sine', gain: 0.11 * v, delay: 0.01 });
          noise({ dur: 0.16, gain: 0.16 * v, freq: 5200, to: 900, q: 1.4, type: 'bandpass' });
          break;
        case 'ice_staff':
          tone({ freq: 1320, dur: 0.18, type: 'sine', gain: 0.12 * v });
          tone({ freq: 1760, dur: 0.18, type: 'sine', gain: 0.1 * v, delay: 0.05 });
          tone({ freq: 2210, dur: 0.22, type: 'triangle', gain: 0.08 * v, delay: 0.1 });
          noise({ dur: 0.18, gain: 0.12 * v, freq: 4600, to: 1800, type: 'highpass' });
          break;
        case 'plasma_rpg':
          noise({ dur: 0.34, gain: 0.4 * v, freq: 420, to: 2500, q: 1.3, type: 'bandpass' });
          tone({ freq: 170, to: 58, dur: 0.3, type: 'sawtooth', gain: 0.2 * v });
          tone({ freq: 760, to: 300, dur: 0.22, type: 'sine', gain: 0.12 * v, delay: 0.02 });
          break;
        case 'shuriken':
          noise({ dur: 0.08, gain: 0.14 * v, freq: 1500, to: 5400, q: 2.6, type: 'bandpass' });
          tone({ freq: 2000, to: 1350, dur: 0.05, type: 'triangle', gain: 0.05 * v });
          break;
        case 'baseball':
          noise({ dur: 0.1, gain: 0.5 * v, freq: 1300, to: 220, q: 0.6 });
          tone({ freq: 330, to: 112, dur: 0.08, type: 'triangle', gain: 0.16 * v });
          noise({ dur: 0.06, gain: 0.16 * v, freq: 2600, to: 900, q: 1.2, type: 'bandpass', delay: 0.01 });
          break;
        /* ---- v5.0 new weapon sounds ---- */
        case 'carbine':
          noise({ dur: 0.06, gain: 0.24 * v, freq: 2900, to: 800, q: 0.9 });
          tone({ freq: 210, to: 90, dur: 0.055, type: 'square', gain: 0.085 * v });
          break;
        case 'scout':
          noise({ dur: 0.2, gain: 0.4 * v, freq: 3200, to: 380, q: 0.6 });
          tone({ freq: 140, to: 46, dur: 0.22, type: 'sawtooth', gain: 0.17 * v });
          noise({ dur: 0.4, gain: 0.09 * v, freq: 900, to: 160, delay: 0.04 });
          break;
        case 'vector':
          noise({ dur: 0.035, gain: 0.2 * v, freq: 3300, to: 1300, q: 1.0 });
          tone({ freq: 300, to: 140, dur: 0.03, type: 'square', gain: 0.055 * v });
          break;
        case 'striker':
          noise({ dur: 0.16, gain: 0.36 * v, freq: 1500, to: 240, q: 0.7 });
          tone({ freq: 125, to: 42, dur: 0.15, type: 'square', gain: 0.15 * v });
          break;
        case 'hunting':
          noise({ dur: 0.32, gain: 0.48 * v, freq: 3000, to: 220, q: 0.5 });
          tone({ freq: 115, to: 34, dur: 0.34, type: 'sawtooth', gain: 0.21 * v });
          noise({ dur: 0.7, gain: 0.1 * v, freq: 750, to: 110, delay: 0.05 });
          break;
        case 'machete':
          noise({ dur: 0.14, gain: 0.22 * v, freq: 650, to: 4400, q: 2.6, type: 'bandpass' });
          tone({ freq: 1250, to: 720, dur: 0.12, type: 'triangle', gain: 0.07 * v });
          break;
        case 'tesla':
          tone({ freq: 1800, to: 420, dur: 0.14, type: 'sawtooth', gain: 0.1 * v });
          tone({ freq: 900, to: 2600, dur: 0.1, type: 'square', gain: 0.06 * v, delay: 0.01 });
          noise({ dur: 0.16, gain: 0.18 * v, freq: 6200, to: 1400, q: 2.2, type: 'bandpass' });
          break;
        case 'gl':
          noise({ dur: 0.24, gain: 0.4 * v, freq: 900, to: 150, q: 0.5 });
          tone({ freq: 95, to: 34, dur: 0.24, type: 'sine', gain: 0.2 * v });
          noise({ dur: 0.1, gain: 0.1 * v, freq: 2000, to: 600, q: 1.0, type: 'bandpass', delay: 0.03 });
          break;
        case 'op_orbital_laser':
          tone({ freq: 3200, to: 240, dur: 0.3, type: 'sawtooth', gain: 0.15 * v });
          tone({ freq: 1400, to: 3400, dur: 0.18, type: 'sine', gain: 0.12 * v, delay: 0.01 });
          noise({ dur: 0.3, gain: 0.26 * v, freq: 6400, to: 700, q: 1.3, type: 'bandpass' });
          tone({ freq: 180, to: 90, dur: 0.26, type: 'square', gain: 0.08 * v, delay: 0.02 });
          break;
        case 'op_star_blaster':
          tone({ freq: 1500, to: 620, dur: 0.09, type: 'square', gain: 0.1 * v });
          tone({ freq: 2600, to: 1300, dur: 0.1, type: 'sine', gain: 0.09 * v, delay: 0.01 });
          noise({ dur: 0.08, gain: 0.14 * v, freq: 4200, to: 1600, q: 1.6, type: 'bandpass' });
          break;
        /* ---- v5.0 boss / polish sounds ---- */
        case 'bossWarn':
          tone({ freq: 98, to: 62, dur: 0.55, type: 'sawtooth', gain: 0.22 * v });
          tone({ freq: 147, to: 92, dur: 0.5, type: 'square', gain: 0.1 * v, delay: 0.02 });
          noise({ dur: 0.5, gain: 0.14 * v, freq: 420, to: 160, q: 0.8 });
          break;
        case 'bossCharge':
          noise({ dur: 0.45, gain: 0.26 * v, freq: 300, to: 3000, q: 1.1, type: 'bandpass' });
          tone({ freq: 140, to: 420, dur: 0.4, type: 'sawtooth', gain: 0.14 * v });
          break;
        case 'bossBarrage':
          [0, 0.13, 0.26].forEach(function (d) { tone({ freq: 880, to: 1180, dur: 0.1, type: 'square', gain: 0.09 * v, delay: d }); });
          noise({ dur: 0.32, gain: 0.1 * v, freq: 2200, to: 900, q: 1.4, type: 'bandpass' });
          break;
        case 'bossShot':
          noise({ dur: 0.14, gain: 0.3 * v, freq: 1900, to: 400, q: 0.7 });
          tone({ freq: 150, to: 52, dur: 0.14, type: 'square', gain: 0.13 * v });
          break;
        case 'step':
          noise({ dur: 0.06, gain: 0.1 * v, freq: 420, to: 140, q: 0.7 });
          tone({ freq: 88, to: 60, dur: 0.05, type: 'sine', gain: 0.05 * v });
          break;
        case 'reloadClick':
          tone({ freq: 940, to: 620, dur: 0.03, type: 'square', gain: 0.08 * v });
          noise({ dur: 0.03, gain: 0.1 * v, freq: 3600, to: 1800, q: 1.6, type: 'bandpass', delay: 0.01 });
          tone({ freq: 700, to: 480, dur: 0.03, type: 'square', gain: 0.06 * v, delay: 0.09 });
          break;
        case 'reward':
          [660, 880, 1100, 1320].forEach(function (f, i) { tone({ freq: f, dur: 0.16, type: 'triangle', gain: 0.16 * v, delay: i * 0.07 }); });
          tone({ freq: 1760, dur: 0.3, type: 'sine', gain: 0.14 * v, delay: 0.28 });
          break;
        case 'unlock':
          [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.15 * v, delay: i * 0.06 }); });
          tone({ freq: 2093, dur: 0.4, type: 'sine', gain: 0.12 * v, delay: 0.32 });
          noise({ dur: 0.3, gain: 0.08 * v, freq: 4200, to: 1500, q: 1.4, type: 'bandpass', delay: 0.05 });
          break;
        case 'quest':
          tone({ freq: 880, dur: 0.09, type: 'triangle', gain: 0.12 * v });
          tone({ freq: 1175, dur: 0.12, type: 'triangle', gain: 0.1 * v, delay: 0.06 });
          break;
        case 'tick':
          tone({ freq: 1500, to: 1050, dur: 0.022, type: 'square', gain: 0.06 * v });
          noise({ dur: 0.018, gain: 0.07 * v, freq: 5200, to: 2600, q: 1.4, type: 'bandpass' });
          break;
        case 'streak2':
          tone({ freq: 880, to: 1320, dur: 0.12, type: 'triangle', gain: 0.15 * v });
          tone({ freq: 1320, dur: 0.2, type: 'sine', gain: 0.11 * v, delay: 0.09 });
          break;
        case 'streak3':
          tone({ freq: 1040, to: 1560, dur: 0.12, type: 'triangle', gain: 0.16 * v });
          tone({ freq: 1560, dur: 0.22, type: 'sine', gain: 0.12 * v, delay: 0.08 });
          tone({ freq: 2080, dur: 0.18, type: 'sine', gain: 0.08 * v, delay: 0.16 });
          break;
        case 'streak4':
          tone({ freq: 1240, to: 1860, dur: 0.13, type: 'triangle', gain: 0.17 * v });
          tone({ freq: 1860, dur: 0.24, type: 'sine', gain: 0.13 * v, delay: 0.08 });
          tone({ freq: 2480, dur: 0.2, type: 'sine', gain: 0.09 * v, delay: 0.16 });
          break;
        case 'streak5':
          [1047, 1319, 1568, 2093].forEach(function (f, i) { tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.16 * v, delay: i * 0.06 }); });
          tone({ freq: 2637, dur: 0.45, type: 'sine', gain: 0.13 * v, delay: 0.26 });
          break;
        case 'crateReveal':
          [523, 659, 784, 1047].forEach(function (f, i) { tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.14 * v, delay: i * 0.08 }); });
          tone({ freq: 1568, dur: 0.5, type: 'sine', gain: 0.12 * v, delay: 0.34 });
          noise({ dur: 0.5, gain: 0.1 * v, freq: 5200, to: 1400, q: 1.2, type: 'bandpass', delay: 0.05 });
          break;
        case 'crateEpic':
          [659, 831, 988, 1319].forEach(function (f, i) { tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.13 * v, delay: i * 0.07 }); });
          tone({ freq: 1976, dur: 0.5, type: 'sine', gain: 0.1 * v, delay: 0.3 });
          break;
        case 'crateLegend':
          [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone({ freq: f, dur: 0.28, type: 'triangle', gain: 0.16 * v, delay: i * 0.07 }); });
          tone({ freq: 2093, dur: 0.9, type: 'sine', gain: 0.16 * v, delay: 0.45 });
          noise({ dur: 0.8, gain: 0.12 * v, freq: 6000, to: 1800, q: 1.2, type: 'bandpass', delay: 0.1 });
          break;
        /* ---- v24.0 — PATTERN CRATE dedicated draw sounds: latch+riser · rarity stingers · legendary fanfare · duplicate refund ---- */
        case 'patternOpen':
          noise({ dur: 0.05, gain: 0.18 * v, freq: 2600, to: 900, q: 1.6, type: 'bandpass' });
          tone({ freq: 420, to: 180, dur: 0.07, type: 'square', gain: 0.12 * v });
          tone({ freq: 220, to: 880, dur: 0.85, type: 'triangle', gain: 0.10 * v, delay: 0.06 });
          noise({ dur: 0.9, gain: 0.09 * v, freq: 700, to: 5200, q: 1.3, type: 'bandpass', delay: 0.06 });
          tone({ freq: 1760, dur: 0.18, type: 'sine', gain: 0.06 * v, delay: 0.82 });
          break;
        case 'patternRare':
          [784, 1047, 1319, 1568].forEach(function (f, i) { tone({ freq: f, dur: 0.16, type: 'triangle', gain: 0.12 * v, delay: i * 0.055 }); });
          tone({ freq: 2637, dur: 0.4, type: 'sine', gain: 0.09 * v, delay: 0.24 });
          noise({ dur: 0.45, gain: 0.09 * v, freq: 6400, to: 2200, q: 1.2, type: 'bandpass', delay: 0.02 });
          break;
        case 'patternEpic':
          [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.13 * v, delay: i * 0.06 }); });
          tone({ freq: 392, dur: 0.5, type: 'sine', gain: 0.12 * v });
          tone({ freq: 2093, dur: 0.55, type: 'sine', gain: 0.11 * v, delay: 0.34 });
          noise({ dur: 0.7, gain: 0.1 * v, freq: 5200, to: 1600, q: 1.2, type: 'bandpass', delay: 0.04 });
          break;
        case 'patternLegend':
          tone({ freq: 160, to: 50, dur: 0.28, type: 'sine', gain: 0.28 * v });
          noise({ dur: 0.22, gain: 0.16 * v, freq: 2600, to: 600, q: 0.8 });
          [523, 659, 784].forEach(function (f) { tone({ freq: f, dur: 0.5, type: 'square', gain: 0.05 * v, delay: 0.05 }); tone({ freq: f, dur: 0.55, type: 'triangle', gain: 0.14 * v, delay: 0.05 }); });
          [1047, 1319, 1568, 2093, 2637].forEach(function (f, i) { tone({ freq: f, dur: 0.26, type: 'triangle', gain: 0.15 * v, delay: 0.24 + i * 0.085 }); });
          tone({ freq: 2093, dur: 1.0, type: 'sine', gain: 0.17 * v, delay: 0.68 });
          tone({ freq: 3136, dur: 0.9, type: 'sine', gain: 0.10 * v, delay: 0.76 });
          noise({ dur: 1.1, gain: 0.13 * v, freq: 6800, to: 1800, q: 1.2, type: 'bandpass', delay: 0.1 });
          break;
        case 'dupRefund':
          tone({ freq: 1320, to: 1760, dur: 0.07, type: 'triangle', gain: 0.16 * v });
          tone({ freq: 1760, dur: 0.16, type: 'sine', gain: 0.14 * v, delay: 0.05 });
          tone({ freq: 2637, dur: 0.2, type: 'sine', gain: 0.10 * v, delay: 0.09 });
          noise({ dur: 0.05, gain: 0.12 * v, freq: 5200, to: 2400, q: 2.0, type: 'bandpass' });
          break;
        /* ---- v8.0 combat juice & audio polish ---- */
        case 'hitTick':
          // v22.0 — meaty hitmarker tick: sharp transient + short tonal snap + tiny body knock (pitch jitter ±6%)
          (function () { var pv = 0.94 + Math.random() * 0.12;
            noise({ dur: 0.014, gain: 0.16 * v, freq: 6800 * pv, to: 3200 * pv, q: 1.4, type: 'bandpass' });
            tone({ freq: 1850 * pv, to: 1250 * pv, dur: 0.028, type: 'square', gain: 0.13 * v });
            tone({ freq: 320 * pv, to: 180 * pv, dur: 0.045, type: 'sine', gain: 0.10 * v });
            tone({ freq: 3400 * pv, dur: 0.014, type: 'triangle', gain: 0.04 * v, delay: 0.006 });
          })();
          break;
        case 'inspectGlint':
          // v18.0 — weapon inspect: soft metallic glint (show-off shimmer)
          tone({ freq: 1320, to: 1480, dur: 0.09, type: 'triangle', gain: 0.06 * v });
          tone({ freq: 1980, dur: 0.12, type: 'sine', gain: 0.055 * v, delay: 0.07 });
          tone({ freq: 2640, dur: 0.16, type: 'sine', gain: 0.03 * v, delay: 0.13 });
          noise({ dur: 0.06, gain: 0.03 * v, freq: 6200, to: 4200, q: 2.4, type: 'bandpass', delay: 0.05 });
          break;
        case 'hsDing':
          // v22.0 — headshot: bright crystal bell with shimmering inharmonic partials + sparkle tail
          noise({ dur: 0.018, gain: 0.14 * v, freq: 7800, to: 4200, q: 1.8, type: 'bandpass' });
          tone({ freq: 2093, dur: 0.09, type: 'sine', gain: 0.20 * v });
          tone({ freq: 3136, dur: 0.20, type: 'sine', gain: 0.16 * v, delay: 0.045 });
          tone({ freq: 4186, dur: 0.26, type: 'sine', gain: 0.10 * v, delay: 0.085 });
          tone({ freq: 6272, dur: 0.18, type: 'triangle', gain: 0.045 * v, delay: 0.088 });
          tone({ freq: 1046, dur: 0.05, type: 'sine', gain: 0.10 * v });
          break;
        case 'killBurst':
          /* v29.0 — kill-burst impact thump under the skin-family tint layer (crest / void / dragon) */
          noise({ dur: 0.12, gain: 0.1 * v, freq: 1800, to: 260, q: 0.7 });
          tone({ freq: 132, to: 50, dur: 0.15, type: 'sine', gain: 0.12 * v });
          break;
        case 'killChime':
          // v22.0 — kill confirm: punchy sub thump + bright rising confirm chime with a shimmer tail
          tone({ freq: 150, to: 52, dur: 0.16, type: 'sine', gain: 0.26 * v });
          noise({ dur: 0.07, gain: 0.14 * v, freq: 2400, to: 500, q: 0.8 });
          [880, 1320, 1760].forEach(function (f, i) { tone({ freq: f, dur: 0.14, type: 'triangle', gain: 0.17 * v, delay: i * 0.05 }); });
          tone({ freq: 2637, dur: 0.30, type: 'sine', gain: 0.12 * v, delay: 0.12 });
          tone({ freq: 3520, dur: 0.24, type: 'sine', gain: 0.06 * v, delay: 0.16 });
          noise({ dur: 0.06, gain: 0.07 * v, freq: 6200, to: 2800, q: 1.6, type: 'bandpass', delay: 0.02 });
          break;
        case 'roundFanfare':
          // round win fanfare — bright brass-like call
          [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ freq: f, dur: i === 4 ? 0.42 : 0.14, type: 'square', gain: 0.075 * v, delay: i * 0.085 }); });
          [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ freq: f, dur: i === 4 ? 0.5 : 0.18, type: 'triangle', gain: 0.13 * v, delay: i * 0.085 }); });
          tone({ freq: 2093, dur: 0.5, type: 'sine', gain: 0.08 * v, delay: 0.45 });
          break;
        case 'swapClick':
          // weapon swap — mechanical click-clack
          tone({ freq: 720, to: 480, dur: 0.03, type: 'square', gain: 0.09 * v });
          noise({ dur: 0.035, gain: 0.14 * v, freq: 3400, to: 1400, q: 1.5, type: 'bandpass', delay: 0.005 });
          tone({ freq: 520, to: 360, dur: 0.035, type: 'triangle', gain: 0.09 * v, delay: 0.07 });
          noise({ dur: 0.04, gain: 0.12 * v, freq: 2600, to: 1000, q: 1.3, type: 'bandpass', delay: 0.075 });
          break;
        case 'padWhoosh':
          // jump pad — springy rising whoosh
          noise({ dur: 0.34, gain: 0.2 * v, freq: 380, to: 3600, q: 1.1, type: 'bandpass' });
          tone({ freq: 220, to: 1240, dur: 0.3, type: 'triangle', gain: 0.15 * v });
          tone({ freq: 660, to: 1900, dur: 0.24, type: 'sine', gain: 0.07 * v, delay: 0.02 });
          break;
        default:
          tone({ freq: 500, dur: 0.05, type: 'sine', gain: 0.06 * v });
      }
      if (GUN_LAYER[name]) {
        /* v22.0 — layered gunshot: sharp high transient crack → mid body noise → sub punch → room tail → bolt-metal tick */
        var gl2 = GUN_LAYER[name];
        var lowF = gl2[0], lowD = gl2[1], wt = gl2[2] / 0.12;
        noise({ dur: 0.022, gain: 0.13 * v, freq: 7200, to: 2800, q: 0.8, type: 'highpass' });                          // crack
        noise({ dur: Math.max(0.08, lowD * 1.25), gain: 0.20 * v * wt, freq: lowF * 15, to: lowF * 3.4, q: 0.9, type: 'bandpass' });  // body
        tone({ freq: lowF * 1.1, to: lowF * 0.32, dur: lowD * 1.35, type: 'sine', gain: 0.30 * v * wt });                 // sub punch
        tone({ freq: lowF * 2.3, to: lowF * 0.6, dur: lowD * 0.8, type: 'triangle', gain: 0.10 * v });                  // growl
        noise({ dur: lowD * 2.4, gain: 0.075 * v, freq: 850, to: 110, q: 0.5, delay: 0.035 });                          // room tail
        noise({ dur: 0.03, gain: 0.06 * v, freq: 3600, to: 1200, q: 1.6, type: 'bandpass', delay: 0.055 });              // bolt tick
      }
      /* v25.0 — skin nuance layer on hit / headshot / kill confirm cues */
      if (tint && SKIN_TINTS[tint] && (name === 'hitTick' || name === 'hsDing' || name === 'killChime')) {
        try { SKIN_TINTS[tint](v * (name === 'killChime' ? 0.9 : 1)); } catch (eT) {}
      }
      /* v26.0 — reload and kill-confirm skin nuance layers */
      if (tint && (name === 'reload' || name === 'reloadClick') && SKIN_RELOAD_TINTS[tint]) {
        try { SKIN_RELOAD_TINTS[tint](v * (name === 'reloadClick' ? 0.55 : 0.7)); } catch (eR) {}
      }
      if (tint && name === 'killChime' && SKIN_KILL_TINTS[tint]) {
        try { SKIN_KILL_TINTS[tint](v * 0.9); } catch (eK) {}
      }
      /* v29.0 — kill-burst exclusive SE tint layer (crest golden chime · void deep reverse whoop/sub · dragon flame crackle) */
      if (tint && name === 'killBurst' && SKIN_KILL_TINTS[tint]) {
        try { SKIN_KILL_TINTS[tint](v * 0.9); } catch (eKB) {}
      }
    }
  };
  /* v8.0 — unlock the AudioContext cleanly on the first real user gesture (tap / click / key). */
  function unlockOnGesture() { try { ensure(); } catch (e) {} }
  if (typeof window !== 'undefined' && window.addEventListener) {
    ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
      try { window.addEventListener(ev, unlockOnGesture, { passive: true }); } catch (e1) { window.addEventListener(ev, unlockOnGesture, false); }
    });
  }
  RA.Sfx = SFX;
})(window.RA);
