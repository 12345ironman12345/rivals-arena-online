/* RIVALS ARENA — First-person 3D FPS mode: player controller, weapons, bots, FX, viewmodel */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var G = null, r = null, fxCanvas = null, ctx = null;
  var W = 0, H = 0;
  var STEP = 0.56, GRAV = 20, PR = 0.4, PH = 1.78, EYE = 1.62;
  var M4 = RA.M4, Geo = RA.Geo;

  var IN = {
    mx: 0, my: 0, lookDX: 0, lookDY: 0,
    fire: false, firePressed: false, adsHeld: false, adsLatched: false, // adsLatched: tap-toggle ADS (v3.7 touch)
    jump: false, dash: false, slide: false, reload: false,
    keys: {}, locked: false
  };
  function syncAdsBtn() {
    var b = document.getElementById('btnAds');
    if (b) b.classList.toggle('on', !!(IN.adsHeld || IN.adsLatched));
  }
  var mousePX = null, mousePY = null; // last non-locked mouse position (PC camera always follows the mouse)
  var FX = { tracers: [], parts: [], nums: [], rings: [], flashes: [], arcs: [], shells: [], decals: [] };
  /* v24.0 — bullet decal pool: a fixed ring buffer (pre-allocated objects, zero GC per shot).
     Each slot holds one surface mark: position · surface normal · skin colours · age/life.
     v25.0 — each slot also carries a skin-family glyph (shape) + random tangent rotation (rot).
     v27.0 — expanded 48 → 96 slots · v29.0 — expanded 96 → 128 slots. */
  var DECAL_MAX = 128, DECAL_POOL = [], decalCursor = 0;
  for (var decalInit = 0; decalInit < DECAL_MAX; decalInit++) {
    DECAL_POOL.push({ active: false, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, t: 0, life: 0, r: 0.1, color: '#ffffff', core: '#ffffff', shape: 'ring', rot: 0 });
  }
  FX.decals = DECAL_POOL; FX.decalMax = DECAL_MAX;
  /* v27.0 — skin kill-burst pool: fixed ring buffer of pre-allocated 3D motes (zero GC per kill).
     Each mote carries the skin palette + a family-specific shape nuance (star/petal/shard/ember/rainbow/spark). */
  var KB_MAX = 224, KB_POOL = [], kbCursor = 0;
  for (var kbInit = 0; kbInit < KB_MAX; kbInit++) {
    KB_POOL.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0, size: 0, color: '#ffffff', color2: '#ffffff', shape: 'spark', grav: 6, rot: 0, vr: 0, tw: 0, ringIdx: 0, wmul: 1, rstyle: '', rdash: '' });
  }
  FX.kb = KB_POOL; FX.kbMax = KB_MAX;
  var vmMuzzle = [0, 0, -1];
  var tmpP = { x: 0, y: 0, w: 0 };
  var tmpP2 = { x: 0, y: 0, w: 0 };
  var hotbarEl = null;

  var BOTW = {
    ar: { name: 'AR', dmg: 12, headMul: 1.5, interval: 0.13, range: 58, pellets: 1, errMul: 1, sfx: 'ar', pref: [8, 16] },
    sniper: { name: 'SNIPER', dmg: 56, headMul: 1.9, interval: 1.9, range: 110, pellets: 1, errMul: 0.42, sfx: 'sniper', pref: [16, 30], aimTime: 0.7 },
    shotgun: { name: 'SHOTGUN', dmg: 8, headMul: 1.2, interval: 1.0, range: 18, pellets: 6, errMul: 2.5, sfx: 'shotgun', pref: [3, 7] },
    katana: { name: 'KATANA', melee: true, dmg: 26, interval: 0.8, range: 3.0, sfx: 'katana', pref: [0, 2.4] },
    knife: { name: 'KNIFE', melee: true, dmg: 22, interval: 0.55, range: 2.4, sfx: 'knife', pref: [0, 2.2] },
    smg: { name: 'SMG', dmg: 7, headMul: 1.4, interval: 0.075, range: 40, pellets: 1, errMul: 1.35, sfx: 'smg', pref: [6, 13] },
    revolver: { name: 'REVOLVER', dmg: 26, headMul: 1.9, interval: 0.95, range: 46, pellets: 1, errMul: 0.7, sfx: 'revolver', pref: [8, 18] },
    minigun: { name: 'MINIGUN', dmg: 6, headMul: 1.3, interval: 0.06, range: 38, pellets: 1, errMul: 1.7, sfx: 'minigun', pref: [7, 15] },
    bow: { name: 'BOW', dmg: 34, headMul: 1.7, interval: 1.6, range: 50, pellets: 1, errMul: 0.6, sfx: 'bow', pref: [12, 26], aimTime: 0.5 },
    rpg: { name: 'RPG', dmg: 52, headMul: 1.0, interval: 2.2, range: 46, pellets: 1, errMul: 0.9, sfx: 'rpg', pref: [10, 24] },
    railgun: { name: 'RAILGUN', dmg: 48, headMul: 1.5, interval: 2.0, range: 60, pellets: 1, errMul: 0.45, sfx: 'railgun', pref: [14, 30] },
    pistol: { name: 'PISTOL', dmg: 10, headMul: 1.6, interval: 0.35, range: 34, pellets: 1, errMul: 1.0, sfx: 'pistol', pref: [6, 14] },
    burst: { name: 'BURST', dmg: 9, headMul: 1.5, interval: 0.5, range: 42, pellets: 1, errMul: 0.8, sfx: 'burst', pref: [10, 20] },
    deagle: { name: 'DEAGLE', dmg: 24, headMul: 1.9, interval: 1.1, range: 40, pellets: 1, errMul: 0.7, sfx: 'deagle', pref: [8, 18] },
    crossbow: { name: 'XBOW', dmg: 32, headMul: 1.6, interval: 1.6, range: 46, pellets: 1, errMul: 0.5, sfx: 'crossbow', pref: [12, 26], aimTime: 0.5 },
    flare: { name: 'FLARE', dmg: 10, headMul: 1.1, interval: 0.9, range: 36, pellets: 1, errMul: 1.4, sfx: 'flare', pref: [8, 20] },
    freeze: { name: 'FREEZE', dmg: 12, headMul: 1.2, interval: 0.9, range: 34, pellets: 1, errMul: 1.2, sfx: 'freeze', pref: [8, 18] },
    hammer: { name: 'HAMMER', melee: true, dmg: 28, interval: 1.0, range: 2.9, sfx: 'hammer', pref: [0, 2.4] },
    plasma: { name: 'PLASMA', dmg: 10, headMul: 1.4, interval: 0.14, range: 40, pellets: 1, errMul: 1.25, sfx: 'plasma', pref: [9, 18] },
    dual: { name: 'DUAL', dmg: 7, headMul: 1.4, interval: 0.14, range: 32, pellets: 1, errMul: 1.3, sfx: 'dual', pref: [5, 12] },
    db: { name: 'DB SG', dmg: 9, headMul: 1.2, interval: 1.15, range: 16, pellets: 6, errMul: 2.6, sfx: 'db', pref: [2, 6] },
    auto_shot: { name: 'AUTO SG', dmg: 6, headMul: 1.2, interval: 0.32, range: 15, pellets: 5, errMul: 2.6, sfx: 'auto_shot', pref: [2, 6] },
    lmg: { name: 'LMG', dmg: 9, headMul: 1.5, interval: 0.1, range: 46, pellets: 1, errMul: 1.5, sfx: 'lmg', pref: [10, 20] },
    sniper_auto: { name: 'DMR', dmg: 30, headMul: 1.9, interval: 1.15, range: 60, pellets: 1, errMul: 0.55, sfx: 'sniper_auto', pref: [14, 28], aimTime: 0.6 },
    axe: { name: 'AXE', melee: true, dmg: 30, interval: 0.9, range: 3.0, sfx: 'axe', pref: [0, 2.5] },
    flamethrower: { name: 'FLAME', dmg: 3, headMul: 1.0, interval: 0.09, range: 9, pellets: 1, errMul: 2.2, sfx: 'flamethrower', pref: [1.5, 5.5] },
    laser: { name: 'LASER', dmg: 6, headMul: 1.3, interval: 0.09, range: 42, pellets: 1, errMul: 0.8, sfx: 'laser', pref: [8, 18] },
    silenced: { name: 'SILENCED', dmg: 13, headMul: 1.9, interval: 0.6, range: 40, pellets: 1, errMul: 0.75, sfx: 'silenced', pref: [7, 16] },
    tac_ar: { name: 'TAC AR', dmg: 10, headMul: 1.5, interval: 0.13, range: 46, pellets: 1, errMul: 0.85, sfx: 'tac_ar', pref: [10, 22] },
    ak: { name: 'AK', dmg: 13, headMul: 1.6, interval: 0.15, range: 42, pellets: 1, errMul: 1.1, sfx: 'ak', pref: [8, 18] },
    p90: { name: 'P90', dmg: 6, headMul: 1.3, interval: 0.065, range: 30, pellets: 1, errMul: 1.4, sfx: 'p90', pref: [5, 12] },
    ump: { name: 'UMP', dmg: 9, headMul: 1.4, interval: 0.11, range: 34, pellets: 1, errMul: 1.15, sfx: 'ump', pref: [6, 14] },
    pump: { name: 'PUMP', dmg: 9, headMul: 1.25, interval: 1.05, range: 16, pellets: 6, errMul: 2.4, sfx: 'pump', pref: [3, 7] },
    sawed: { name: 'SAWED', dmg: 9, headMul: 1.15, interval: 1.0, range: 12, pellets: 7, errMul: 2.8, sfx: 'sawed', pref: [1.5, 5] },
    rail_pistol: { name: 'RAIL-P', dmg: 30, headMul: 1.5, interval: 1.5, range: 48, pellets: 1, errMul: 0.5, sfx: 'rail_pistol', pref: [10, 22] },
    ice_staff: { name: 'ICE STAFF', dmg: 11, headMul: 1.15, interval: 1.3, range: 36, pellets: 1, errMul: 1.2, sfx: 'ice_staff', pref: [8, 20] },
    plasma_rpg: { name: 'P-RPG', dmg: 46, headMul: 1.0, interval: 2.3, range: 44, pellets: 1, errMul: 0.9, sfx: 'plasma_rpg', pref: [10, 24] },
    shuriken: { name: 'SHURIKEN', dmg: 12, headMul: 1.3, interval: 0.6, range: 32, pellets: 1, errMul: 1.2, sfx: 'shuriken', pref: [6, 16] },
    baseball: { name: 'BAT', melee: true, dmg: 24, interval: 0.75, range: 2.7, sfx: 'baseball', pref: [0, 2.2] },
    /* ---- v5.0 new 8 ---- */
    carbine: { name: 'CARBINE', dmg: 9, headMul: 1.5, interval: 0.14, range: 46, pellets: 1, errMul: 1.0, sfx: 'carbine', pref: [8, 18] },
    scout: { name: 'SCOUT', dmg: 22, headMul: 1.9, interval: 0.85, range: 58, pellets: 1, errMul: 0.6, sfx: 'scout', pref: [14, 28], aimTime: 0.4 },
    vector: { name: 'VECTOR', dmg: 6, headMul: 1.4, interval: 0.06, range: 34, pellets: 1, errMul: 1.4, sfx: 'vector', pref: [5, 12] },
    striker: { name: 'STRIKER', dmg: 6, headMul: 1.2, interval: 0.32, range: 16, pellets: 5, errMul: 2.6, sfx: 'striker', pref: [2.5, 6] },
    hunting: { name: 'HUNTER', dmg: 30, headMul: 1.9, interval: 1.5, range: 60, pellets: 1, errMul: 0.55, sfx: 'hunting', pref: [15, 30], aimTime: 0.6 },
    machete: { name: 'MACHETE', melee: true, dmg: 26, interval: 0.7, range: 2.8, sfx: 'machete', pref: [0, 2.4] },
    tesla: { name: 'TESLA', dmg: 8, headMul: 1.3, interval: 0.32, range: 38, pellets: 1, errMul: 0.8, sfx: 'tesla', pref: [8, 18] },
    gl: { name: 'GL', dmg: 30, headMul: 1.0, interval: 2.0, range: 42, pellets: 1, errMul: 0.9, sfx: 'gl', pref: [10, 24] },
    /* ---- v5.0 boss raid AI ---- */
    boss_cannon: { name: 'MEGA CANNON', dmg: 15, headMul: 1.0, interval: 0.62, range: 90, pellets: 1, errMul: 1.15, sfx: 'bossShot', pref: [9, 22] },
    boss_barrage: { name: 'MEGA BARRAGE', dmg: 9, headMul: 1.0, interval: 0.11, range: 90, pellets: 1, errMul: 1.5, sfx: 'bossShot', pref: [9, 22] }
  };
  // v3.6: the in-match hotbar is strictly the 4-slot loadout (keys 1~4)
  var HB_KEYS = ['1', '2', '3', '4'];
  var WKEY_MAP = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function hexCol(hex) { return Geo.colA(hex, 0); }
  function rgba4(c, a) { return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + a + ')'; }
  function skinOf(wid) {
    var w = RA.WEAPONS[wid];
    if (w && w.opSkin) return w.opSkin;
    return RA.SKIN_BY_ID[G.save['skin_' + wid] || 'classic'] || RA.SKINS[0];
  }
  /* v23.0 — skin-driven firing FX palette: tracer ribbon (tr) + core (tr2) · muzzle flash tint · impact spark · killfeed accent.
     Prism (rainbow:true) cycles its hue over time so every shot is a different rainbow band. */
  function hslHex(h, sat, l) {
    h = ((h % 1) + 1) % 1;
    function hue2rgb(p2, q2, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p2 + (q2 - p2) * 6 * t; if (t < 1 / 2) return q2; if (t < 2 / 3) return p2 + (q2 - p2) * (2 / 3 - t) * 6; return p2; }
    var q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p2 = 2 * l - q;
    var r = hue2rgb(p2, q, h + 1 / 3), g = hue2rgb(p2, q, h), b = hue2rgb(p2, q, h - 1 / 3);
    function hx(v) { var n = Math.round(Math.max(0, Math.min(255, v * 255))); return (n < 16 ? '0' : '') + n.toString(16); }
    return '#' + hx(r) + hx(g) + hx(b);
  }
  function skinFx(skin) {
    var fx = skin && skin.fx;
    /* v25.0 — skin family glyph for decals + sound nuance tint for hit/kill feedback */
    var shp = (RA.skinDecalShape ? RA.skinDecalShape(skin) : 'ring');
    var tnt = (RA.skinTint ? RA.skinTint(skin) : '');
    if (!fx) {
      var pcol = (skin && skin.proj) || '#ffffff', gcol = (skin && skin.glow) || '#ffffff';
      return { tr: pcol, tr2: '#ffffff', muzzle: gcol, spark: pcol, feed: (skin && skin.accent) || '#ffffff', hm: pcol, ring: pcol, decal: pcol, shape: shp, tint: tnt };
    }
    if (fx.rainbow) {
      var t = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) / 1000;
      var h1 = (t * 0.85) % 1;
      var hmc = hslHex(h1 + 0.45, 1, 0.70);
      return { tr: hslHex(h1, 1, 0.62), tr2: hslHex(h1 + 0.33, 1, 0.74), muzzle: hslHex(h1 + 0.66, 1, 0.70), spark: hmc, feed: hslHex(h1, 1, 0.62), hm: hmc, ring: hslHex(h1 + 0.55, 1, 0.72), decal: hslHex(h1 + 0.33, 1, 0.74), shape: shp, tint: tnt, rainbow: true };
    }
    return { tr: fx.tr, tr2: fx.tr2, muzzle: fx.muzzle, spark: fx.spark, feed: fx.feed, hm: fx.hm, ring: fx.ring, decal: fx.decal, shape: shp, tint: tnt, rainbow: false };
  }
  function fxOf(wid) { return skinFx(skinOf(wid)); }
  function col4(hex, em) { var c = Geo.hexRGB(hex); return [c[0], c[1], c[2], em ? (em > 1 ? 2 : 1) : 0]; }

  var FPS = RA.FPS = {};
  FPS.skinFx = skinFx; FPS.fxOf = fxOf;
  FPS.IN = IN; FPS.FX = FX;
  FPS.vmMuzzle = vmMuzzle;
  FPS.view = { fov: 80, scoped: false, eyeH: EYE, danceY: 0 };

  /* ============================================================
     v22.0 — KILL HIT-STOP + IMPACT PUNCH
     A couple of real-time ms of slowed simulation on an elimination makes the
     kill land hard without touching aim/responsiveness in normal play.
     ============================================================ */
  var HITSTOP = { until: 0, scale: 1 };
  function rtNow() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  FPS.hitstop = function (ms, scale) {
    var end = rtNow() + ms;
    if (end > HITSTOP.until) { HITSTOP.until = end; HITSTOP.scale = scale || 0.22; }
  };
  FPS.timeScale = function () {
    if (rtNow() < HITSTOP.until) return HITSTOP.scale;
    return 1;
  };
  FPS.killImpact = function (isHead) {
    FPS.hitstop(isHead ? 85 : 55, isHead ? 0.16 : 0.22);
    var p = G && G.ents && G.ents[0];
    if (p) {
      p.fovKick = Math.min(p.fovKick || 0, isHead ? -4.2 : -3.0); // zoom punch-in
      p.shake = Math.min(1.6, (p.shake || 0) + (isHead ? 0.36 : 0.24));
      p.camKick = Math.min(0.2, (p.camKick || 0) + (isHead ? 0.07 : 0.04));
    }
  };

  /* ============================================================
     v4.3 DANCE / TEABAG CELEBRATION
     Toggle on: fast squat-stand camera bounce + viewmodel sway + tiny ditty.
     Cancels instantly on fire / ADS / move / jump / dash / slide / reload / weapon swap,
     and auto-OFF on round start, death, pause, match end or lobby return.
     ============================================================ */
  var DANCE_F = 4.3; // squat-stand bounces per second
  var DANCE = { on: false, t: 0, phase: 0, bounce: 0, swayX: 0, swayY: 0, rotZ: 0, vmX: 0, vmY: 0, vmZ: 0, presses: 0 };
  FPS.dance = DANCE;
  function syncDanceUI() {
    var b = document.getElementById('btnDance');
    if (b) { b.classList.toggle('on', DANCE.on); b.setAttribute('aria-pressed', DANCE.on ? 'true' : 'false'); }
    var c = document.getElementById('danceCallout');
    if (c) c.classList.toggle('show', DANCE.on);
    var hud = document.getElementById('hud');
    if (hud) hud.classList.toggle('dancing', DANCE.on);
  }
  function canDance() {
    if (!G || G.screen !== 'game' || !G.match) return false;
    if (G.paused) return false;
    if (G.state !== 'playing' && G.state !== 'roundend') return false;
    var p = G.ents && G.ents[0];
    if (!p || !p.alive) return false;
    if (RA.Core && RA.Core.spectating && RA.Core.spectating()) return false;
    return true;
  }
  function stopDance() {
    DANCE.on = false; DANCE.t = 0; DANCE.phase = 0;
    DANCE.bounce = 0; DANCE.swayX = 0; DANCE.swayY = 0; DANCE.rotZ = 0;
    DANCE.vmX = 0; DANCE.vmY = 0; DANCE.vmZ = 0;
    FPS.view.danceY = 0;
    syncDanceUI();
  }
  function startDance() {
    if (!canDance()) return false;
    if (DANCE.on) return true;
    IN.adsHeld = false; IN.adsLatched = false; syncAdsBtn();
    DANCE.on = true; DANCE.t = 0; DANCE.phase = 0; DANCE.presses++;
    DANCE.bounce = 0; DANCE.swayX = 0; DANCE.swayY = 0; DANCE.rotZ = 0; DANCE.vmX = 0; DANCE.vmY = 0; DANCE.vmZ = 0;
    if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('dance');
    syncDanceUI();
    return true;
  }
  function toggleDance() {
    if (DANCE.on) { stopDance(); return false; }
    return startDance();
  }
  function tickDance(dt, cancel) {
    if (!DANCE.on) return;
    if (cancel || !canDance()) { stopDance(); return; }
    DANCE.t += dt;
    var wph = DANCE.t * Math.PI * 2 * DANCE_F;
    var sq = 0.5 - 0.5 * Math.cos(wph);
    sq = Math.pow(sq, 1.08);
    var sw = Math.sin(wph * 0.5);
    DANCE.phase = wph;
    DANCE.bounce = 0.34 * sq;          // camera squat (m)
    DANCE.swayX = 0.075 * sw;          // camera side sway (m)
    DANCE.swayY = -0.035 * sq;
    DANCE.rotZ = 0.30 * sw;
    DANCE.vmX = 0.09 * sw;             // viewmodel left-right sway (m)
    DANCE.vmY = -0.26 * DANCE.bounce;  // viewmodel dip (m)
    DANCE.vmZ = 0.44 * sw;             // viewmodel tilt (rad)
  }
  FPS.startDance = startDance; FPS.stopDance = stopDance; FPS.toggleDance = toggleDance; FPS.tickDance = tickDance;
  FPS.danceAllowed = canDance;

  /* ============================================================
     INIT & INPUT
     ============================================================ */
  FPS.init = function (g, renderer, fx) {
    G = g; r = renderer; fxCanvas = fx;
    ctx = fxCanvas.getContext('2d');
    hotbarEl = document.getElementById('hotbar');
    FPS.buildHotbar();
    FPS.bind();
    var bi = document.getElementById('btnInspect');
    if (bi) bi.addEventListener('click', function (e) { e.preventDefault(); FPS.startInspect(); });
  };

  FPS.unlockedList = function () {
    var C = RA.Core;
    var ids = RA.WEAPON_ORDER.slice();
    if (C && C.opAllowed && C.opAllowed() && RA.OP_WEAPON_ORDER) ids = ids.concat(RA.OP_WEAPON_ORDER);
    var all = ids.filter(function (wid) { return !C || !C.isWeaponUnlocked || C.isWeaponUnlocked(wid); });
    if (!all.length) all = RA.STARTER_WEAPONS.slice();
    return all;
  };
  // The 4 equipped loadout weapons in slot order [primary, secondary, melee, utility]
  FPS.loadoutList = function () {
    var C = RA.Core;
    if (C && C.loadoutWeapons) return C.loadoutWeapons();
    var d = RA.DEFAULT_LOADOUT || { primary: 'ar', secondary: 'pistol', melee: 'knife', utility: 'grenade' };
    return ['primary', 'secondary', 'melee', 'utility'].map(function (slot) { return d[slot]; });
  };
  /* v11.0 — special modes: fixed / rotating weapons */
  var GG_ORDER = ['ar', 'smg', 'shotgun', 'pistol', 'sniper', 'ak', 'deagle', 'minigun', 'katana', 'knife'];
  FPS.GUN_GAME_ORDER = GG_ORDER;
  FPS.forcedWeapon = function () {
    if (!G || !G.match) return '';
    if (G.match.sniperOne) return 'sniper';
    if (G.match.meleeOnly) return G.match.meleeWeapon || 'katana';
    if (G.match.gunGame) return G.match.ggWeapon || 'ar';
    return '';
  };
  FPS.activeList = function () {
    var fw = FPS.forcedWeapon();
    if (fw) return [fw];
    return FPS.loadoutList();
  };
  FPS.gunGameAdvance = function (p) {
    if (!G || !G.match || !G.match.gunGame) return;
    var cur = GG_ORDER.indexOf(G.match.ggWeapon || 'ar'); if (cur < 0) cur = 0;
    var nxt = GG_ORDER[Math.min(GG_ORDER.length - 1, cur + 1)];
    G.match.ggWeapon = nxt;
    p = p || G.ents[0];
    p.weapon = nxt; p.reloading = false; p.reloadT = 0; p.vmEquip = 1; p.pendingBurst = 0; p.ads = 0;
    var w = RA.WEAPONS[nxt];
    if (w && !w.melee && !w.grenade) p.ammo[nxt] = w.mag;
    FPS.buildHotbar(); FPS.updateHotbar();
    if (RA.Core && RA.Core.showWeaponSwitch) { try { RA.Core.showWeaponSwitch(nxt); } catch (e1) {} }
    if (RA.Core && RA.Core.showCallout) { try { RA.Core.showCallout('GUN GAME', '무기 교체 → ' + (w ? w.name : nxt), 1.3, 's2'); } catch (e2) {} }
    if (RA.Sfx && RA.Sfx.play) { try { RA.Sfx.play('swapClick'); } catch (e3) {} }
  };
  function cycleWeapon(dir) {
    if (!G) return;
    var list = FPS.activeList(); if (!list.length || list.length < 2) return;
    var p = G.ents[0]; if (!p) return;
    var idx = list.indexOf(p.weapon); if (idx < 0) idx = 0;
    for (var s = 1; s <= list.length; s++) {
      var wid = list[(idx + dir * s + list.length * 4) % list.length];
      if (wid !== p.weapon) { FPS.setWeapon(wid, true); return; }
    }
  }
  FPS.cycleWeapon = cycleWeapon;

  FPS.buildHotbar = function () {
    if (!hotbarEl) return;
    hotbarEl.innerHTML = '';
    var list = FPS.activeList();
    var slots = ['primary', 'secondary', 'melee', 'utility'];
    list.forEach(function (wid, i) {
      var w = RA.WEAPONS[wid];
      if (!w) return;
      var slot = (RA.slotOf && RA.slotOf(wid)) || slots[i] || 'primary';
      var slotMeta = (RA.SLOT_BY_ID && RA.SLOT_BY_ID[slot]) || { name: '' };
      var b = document.createElement('button');
      b.className = 'hb'; b.dataset.weapon = wid; b.dataset.slot = slot; b.type = 'button';
      b.setAttribute('aria-label', (HB_KEYS[i] || '') + ' ' + slotMeta.name + ' · ' + w.name);
      b.innerHTML = '<span class="hb-key">' + (HB_KEYS[i] || '') + '</span><svg class="ic"><use href="#i-' + w.icon + '"></use></svg><span class="hb-n"></span>';
      // Tap detection with a small movement threshold; pointerup + click both work (iPhone WKWebView).
      // The hotbar is a fixed 4-slot bar (no horizontal scrolling anymore).
      var sx = 0, sy = 0, downId = null, moved = false, lastSwitch = 0;
      b.addEventListener('pointerdown', function (e) { downId = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; });
      b.addEventListener('pointermove', function (e) { if (downId === e.pointerId && (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9)) moved = true; });
      b.addEventListener('pointerup', function (e) {
        if (downId !== e.pointerId) return;
        downId = null;
        if (!moved && G && G.screen === 'game') { lastSwitch = Date.now(); FPS.setWeapon(wid, true); }
      });
      b.addEventListener('pointercancel', function () { downId = null; });
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (Date.now() - lastSwitch < 450) return; // already handled on pointerup
        if (G && G.screen === 'game') FPS.setWeapon(wid, true);
      });
      hotbarEl.appendChild(b);
    });
    FPS.updateHotbar();
  };

  FPS.updateHotbar = function () {
    if (!hotbarEl || !G) return;
    var p = G.ents[0]; if (!p) return;
    var kids = hotbarEl.children;
    for (var i = 0; i < kids.length; i++) {
      var wid = kids[i].dataset.weapon;
      var wd = RA.WEAPONS[wid];
      kids[i].classList.toggle('active', wid === p.weapon);
      var n = kids[i].querySelector('.hb-n');
      if (wd && wd.grenade) { n.textContent = 'x' + (p.grenades || 0); kids[i].classList.toggle('empty', !p.grenades); }
      else if (wd && wd.mag === Infinity) { n.textContent = '∞'; kids[i].classList.remove('empty'); }
      else { n.textContent = p.ammo ? p.ammo[wid] : 0; kids[i].classList.toggle('empty', !p.ammo || p.ammo[wid] <= 0); }
    }
  };

  var TDKeys = function (code, down) { if (RA.TD && RA.TD.onKey) RA.TD.onKey(code, down); };

  FPS.bind = function () {
    // ---- touch stick ----
    var stickZone = document.getElementById('stickZone'), stickBase = document.getElementById('stickBase'), stickKnob = document.getElementById('stickKnob');
    var aimBase = document.getElementById('aimBase'), aimKnob = document.getElementById('aimKnob');
    var stickId = null, sx0 = 0, sy0 = 0;
    stickZone.addEventListener('pointerdown', function (e) {
      if (e.pointerType && e.pointerType !== 'touch') return; // v4.4 — mouse/pen must never drive the touch stick
      if (stickId !== null || G.screen !== 'game') return;
      e.preventDefault(); stickId = e.pointerId;
      try { stickZone.setPointerCapture(e.pointerId); } catch (er) {}
      sx0 = e.clientX; sy0 = e.clientY;
      stickBase.style.left = sx0 + 'px'; stickBase.style.top = sy0 + 'px';
      stickBase.classList.add('on'); stickKnob.style.transform = 'translate(0px,0px)';
    });
    stickZone.addEventListener('pointermove', function (e) {
      if (e.pointerId !== stickId) return;
      var dx = e.clientX - sx0, dy = e.clientY - sy0, R = 52;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > R) { dx = dx / len * R; dy = dy / len * R; }
      stickKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      IN.mx = dx / R; IN.my = -dy / R;
    });
    function endStick(e) {
      if (e.pointerId !== stickId) return;
      stickId = null; IN.mx = 0; IN.my = 0; stickBase.classList.remove('on');
    }
    stickZone.addEventListener('pointerup', endStick);
    stickZone.addEventListener('pointercancel', endStick);

    // ---- touch look / aim ----
    var lookZone = document.getElementById('lookZone');
    var lookId = null, lx = 0, ly = 0, lsx = 0, lsy = 0;
    lookZone.addEventListener('pointerdown', function (e) {
      if (e.pointerType && e.pointerType !== 'touch') return; // v4.4 — mouse/pen must never drive the touch look pad
      if (lookId !== null || G.screen !== 'game') return;
      e.preventDefault(); lookId = e.pointerId;
      try { lookZone.setPointerCapture(e.pointerId); } catch (er) {}
      lx = e.clientX; ly = e.clientY; lsx = e.clientX; lsy = e.clientY;
      if (G.topdown) {
        aimBase.style.left = lx + 'px'; aimBase.style.top = ly + 'px';
        aimBase.classList.add('on'); aimKnob.style.transform = 'translate(0px,0px)';
        IN.aimActive = true; IN.aimDX = 0; IN.aimDY = 0; IN.aimX = lx; IN.aimY = ly;
      }
    });
    lookZone.addEventListener('pointermove', function (e) {
      if (e.pointerId !== lookId) return;
      var dx, dy;
      if (G.topdown) {
        dx = e.clientX - lsx; dy = e.clientY - lsy;
        var R = 46, len = Math.sqrt(dx * dx + dy * dy);
        if (len > R) { dx = dx / len * R; dy = dy / len * R; }
        aimKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        IN.aimDX = dx; IN.aimDY = dy;
      } else {
        dx = e.clientX - lx; dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
        IN.lookDX += dx; IN.lookDY += dy;
      }
    });
    function endLook(e) {
      if (e.pointerId !== lookId) return;
      lookId = null;
      if (G.topdown) { aimBase.classList.remove('on'); IN.aimActive = false; IN.aimDX = 0; IN.aimDY = 0; }
    }
    lookZone.addEventListener('pointerup', endLook);
    lookZone.addEventListener('pointercancel', endLook);

    // ---- touch buttons ----
    // v3.7: any held touch button forwards its drag deltas to the look input, so the aiming
    // thumb can start on a button (ADS / fire / jump ...) and keep turning the camera.
    function hold(id, down, up) {
      var el = document.getElementById(id);
      if (!el) return;
      var pid = null, lx0 = 0, ly0 = 0;
      el.addEventListener('pointerdown', function (e) {
        if (e.pointerType && e.pointerType !== 'touch') return; // v4.4 — touch buttons are touch-only
        if (G.screen !== 'game' || pid !== null) return;
        e.preventDefault(); e.stopPropagation();
        pid = e.pointerId; lx0 = e.clientX; ly0 = e.clientY;
        try { el.setPointerCapture(e.pointerId); } catch (er) {}
        el.classList.add('down'); if (down) down(e);
      });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerId !== pid) return;
        var dx = e.clientX - lx0, dy = e.clientY - ly0; lx0 = e.clientX; ly0 = e.clientY;
        if (!G.topdown) { IN.lookDX += dx; IN.lookDY += dy; }
      });
      function end(e) {
        if (e && e.pointerId != null && e.pointerId !== pid) return;
        if (pid === null) return;
        pid = null; el.classList.remove('down'); if (up) up();
      }
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
    }
    hold('btnFire', function () { IN.fire = true; IN.firePressed = true; }, function () { IN.fire = false; });
    hold('btnReload', function () { IN.reload = true; });
    hold('btnJump', function () { IN.jump = true; });
    hold('btnDash', function () { IN.dash = true; });
    hold('btnSlide', function () { IN.slide = true; });

    // ---- v4.3 dance / teabag button (HUD, tap = toggle; works on touch & PC) ----
    var danceBtn = document.getElementById('btnDance');
    if (danceBtn) {
      var dPid = null, dSX = 0, dSY = 0, dMoved = false, dLast = 0;
      danceBtn.addEventListener('pointerdown', function (e) {
        if (!G || G.screen !== 'game') return;
        dPid = e.pointerId; dSX = e.clientX; dSY = e.clientY; dMoved = false;
        danceBtn.classList.add('down');
      });
      danceBtn.addEventListener('pointermove', function (e) {
        if (dPid === null || e.pointerId !== dPid) return;
        if (Math.abs(e.clientX - dSX) > 10 || Math.abs(e.clientY - dSY) > 10) dMoved = true;
      });
      danceBtn.addEventListener('pointerup', function (e) {
        if (dPid === null || e.pointerId !== dPid) return;
        dPid = null; danceBtn.classList.remove('down');
        if (!dMoved) { dLast = Date.now(); toggleDance(); }
      });
      danceBtn.addEventListener('pointercancel', function () { dPid = null; danceBtn.classList.remove('down'); });
      danceBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (Date.now() - dLast < 450) return; // already handled on pointerup
        if (G && G.screen === 'game') toggleDance();
      });
    }

    // ---- touch ADS button (v3.7) ----
    // FPS: tap = toggle ADS ON/OFF (latched, Rivals-style), and dragging right on the button
    // rotates the aim (pointer captured, deltas forwarded). Pressing while OFF turns ADS on
    // instantly and keeps it on after release; pressing while ON and moving aims (stays ON),
    // while a still tap toggles it OFF. Top-down: stays a plain toggle.
    var adsBtn = document.getElementById('btnAds');
    var adsPid = null, adsLX = 0, adsLY = 0, adsMoved = 0;
    function adsEndHold(cancel) {
      if (adsPid === null) return;
      adsBtn.classList.remove('down');
      if (G.topdown) { adsPid = null; return; }
      var isTap = !cancel && adsMoved < 12;
      if (cancel) {
        if (!IN.adsLatched) IN.adsHeld = false;
      } else if (IN.adsLatched) {
        if (isTap) { IN.adsLatched = false; IN.adsHeld = false; } // tap again → ADS OFF
      } else {
        var wA = RA.WEAPONS[G.ents[0].weapon];
        if (wA && wA.ads && !wA.melee && !wA.grenade) { IN.adsLatched = true; IN.adsHeld = true; }
        else { IN.adsHeld = false; }
      }
      adsPid = null;
      syncAdsBtn();
    }
    if (adsBtn) {
      adsBtn.addEventListener('pointerdown', function (e) {
        if (G.screen !== 'game' || adsPid !== null) return;
        e.preventDefault(); e.stopPropagation();
        adsPid = e.pointerId;
        adsLX = e.clientX; adsLY = e.clientY; adsMoved = 0;
        try { adsBtn.setPointerCapture(e.pointerId); } catch (er) {}
        adsBtn.classList.add('down');
        if (G.topdown) {
          IN.adsHeld = !IN.adsHeld;
        } else if (!IN.adsLatched) {
          var w0 = RA.WEAPONS[G.ents[0].weapon];
          if (w0 && w0.ads && !w0.melee && !w0.grenade) IN.adsHeld = true; // instant ADS on press
        }
        syncAdsBtn();
        FPS.startKnifeSpin(); // knife/katana: ADS button twirls the blade (no dash, no movement)
      });
      adsBtn.addEventListener('pointermove', function (e) {
        if (e.pointerId !== adsPid) return;
        var dx = e.clientX - adsLX, dy = e.clientY - adsLY;
        adsLX = e.clientX; adsLY = e.clientY;
        adsMoved += Math.abs(dx) + Math.abs(dy);
        if (!G.topdown) { IN.lookDX += dx; IN.lookDY += dy; }
      });
      adsBtn.addEventListener('pointerup', function (e) { if (e.pointerId === adsPid) adsEndHold(false); });
      adsBtn.addEventListener('pointercancel', function (e) { if (e.pointerId === adsPid) adsEndHold(true); });
      adsBtn.addEventListener('lostpointercapture', function (e) { if (e.pointerId === adsPid) adsEndHold(false); });
      FPS._resetAdsPointer = function () { adsPid = null; adsBtn.classList.remove('down'); };
    }

    // ---- desktop mouse (v4.4: window-level, 3D AND top-down) ----
    // Classic PC FPS controls:
    //   * Moving the mouse ALWAYS turns the camera (yaw/pitch): movementX/Y while
    //     Pointer Lock is active, otherwise clientX/Y delta tracking (no button needed).
    //   * Right Mouse Button (button 2) holds ADS / aim while the mouse keeps turning
    //     (top-down: toggles ADS, as before).
    //   * Left Mouse Button (button 0) is pure manual fire — no auto-aim / auto-fire on PC.
    // Bound at window level (not only on #gl) so that a non-button overlay (#lookZone /
    // #stickZone on a hybrid touchscreen laptop, #hud, #fx ...) can never swallow a click,
    // and the very first mouse click works even if the page started in touch mode.
    var gl = document.getElementById('gl');
    if (!gl.requestPointerLock) IN.lockFailed = true;
    var lastPtrDownAt = 0;
    function uiBlocksFire(t) {
      if (!t || t.nodeType !== 1) return false;
      return !!(t.closest && t.closest('button, a, input, select, textarea, label, [role="dialog"], .ra-modal, #modal, #crateOverlay, #adminCheatDrawer, #hotbar, #touchBtns, #scoreboard, #spectateBar, #onlineHudChip, #weaponToast, #toast'));
    }
    function gameMouseActive() {
      return !!(G && G.screen === 'game' && !G.paused && G.state !== 'matchend');
    }
    function requestLockIfNeeded() {
      if (G.topdown || IN.locked || IN.lockFailed || !gl.requestPointerLock) return;
      try {
        var pr = gl.requestPointerLock();
        if (pr && pr.catch) pr.catch(function () { IN.lockFailed = true; });
      } catch (er) { IN.lockFailed = true; }
    }
    function pcMouseDown(e) {
      if (!gameMouseActive() || uiBlocksFire(e.target)) return false;
      mousePX = e.clientX; mousePY = e.clientY;
      if (e.button === 0) {
        IN.fire = true; IN.firePressed = true;
        requestLockIfNeeded();
        return true;
      } else if (e.button === 2) {
        if (G.topdown) {
          IN.adsHeld = !IN.adsHeld;
          var b = document.getElementById('btnAds'); if (b) b.classList.toggle('on', IN.adsHeld);
        } else {
          IN.adsHeld = true; // RMB holds ADS; mouse movement keeps rotating the camera
          syncAdsBtn();
          FPS.startKnifeSpin(); // knife/katana: RMB also twirls the blade (no dash, no movement)
        }
        return true;
      }
      return false;
    }
    function pcMouseUp(e) {
      if (e.button === 0) IN.fire = false;
      if (e.button === 2) {
        if (G && G.topdown) return; // top-down ADS is a toggle, not a hold
        IN.adsHeld = false; syncAdsBtn();
      }
    }
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return; // touch drives the touch controls; pen stays touch-like
      lastPtrDownAt = Date.now();
      if (pcMouseDown(e) && e.cancelable) e.preventDefault();
    }, true);
    window.addEventListener('mousedown', function (e) {
      if (Date.now() - lastPtrDownAt < 400) return; // already handled by pointerdown
      if (pcMouseDown(e) && e.cancelable) e.preventDefault();
    }, false);
    window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') pcMouseUp(e); }, true);
    window.addEventListener('mouseup', pcMouseUp, false);
    window.addEventListener('pointercancel', function (e) { if (e.pointerType === 'mouse') { IN.fire = false; } }, true);
    // Never let the browser context menu block right-click ADS inside the arena.
    gl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var appEl = document.getElementById('app');
    if (appEl) appEl.addEventListener('contextmenu', function (e) { if (G && G.screen === 'game') e.preventDefault(); });
    document.addEventListener('pointerlockchange', function () {
      IN.locked = document.pointerLockElement === gl;
      if (IN.locked) IN.lockFailed = false;
      mousePX = null; mousePY = null; // avoid a jump when lock state changes
    });
    document.addEventListener('pointerlockerror', function () { IN.lockFailed = true; });
    document.addEventListener('mousemove', function (e) {
      if (!G || G.screen !== 'game' || G.topdown) return;
      if (G.paused) { mousePX = e.clientX; mousePY = e.clientY; return; }
      if (IN.locked) {
        var ldx = e.movementX || 0, ldy = e.movementY || 0;
        // Some environments report 0 movementX/Y even when locked: fall back to client deltas.
        if (ldx === 0 && ldy === 0 && mousePX !== null && mousePY !== null) {
          var fdx = e.clientX - mousePX, fdy = e.clientY - mousePY;
          if (Math.abs(fdx) < 400 && Math.abs(fdy) < 400) { ldx = fdx; ldy = fdy; }
        }
        IN.lookDX += ldx; IN.lookDY += ldy;
        mousePX = e.clientX; mousePY = e.clientY;
        return;
      }
      // Non-locked fallback (also when Pointer Lock is unavailable): the screen follows the mouse.
      var mx = e.clientX, my = e.clientY;
      if (mousePX === null || mousePY === null) { mousePX = mx; mousePY = my; return; }
      var dx = mx - mousePX, dy = my - mousePY;
      mousePX = mx; mousePY = my;
      if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return; // ignore absurd jumps (focus / lock transitions)
      IN.lookDX += dx * 0.9; IN.lookDY += dy * 0.9;
    });

    // ---- keyboard ----
    window.addEventListener('keydown', function (e) {
      if (G.screen !== 'game') return;
      if (G.state === 'matchend') return; // v4.0: rematch loadout picker owns the keys here
      var c = e.code;
      if (c === 'Escape') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(c) >= 0) e.preventDefault();
      if (c === 'Tab') { if (RA.Core && RA.Core.scoreboardHold) RA.Core.scoreboardHold(true); return; }
      if (e.repeat) return;
      if (c === 'KeyF' && FPS.startKnifeSpin()) { e.preventDefault(); return; }
      if (c === 'KeyT') { e.preventDefault(); toggleDance(); return; } // v4.3 dance toggle (PC) — T
      if (c === 'KeyI') { e.preventDefault(); FPS.startInspect(); return; } // v8.0 weapon inspect — I
      if (RA.Core && RA.Core.spectating && RA.Core.spectating()) {
        if (c === 'KeyQ' || c === 'KeyE' || c === 'ArrowRight' || c === 'ArrowLeft') { RA.Core.spectateNext(c === 'ArrowLeft' || c === 'KeyQ' ? -1 : 1); e.preventDefault(); return; }
      }
      IN.keys[c] = true;
      var wlist = FPS.loadoutList();
      if (G.topdown) {
        TDKeys(c, true);
        if (c === 'KeyQ') { cycleWeapon(-1); return; }
        if (c === 'KeyE') { cycleWeapon(1); return; }
        if (WKEY_MAP[c] !== undefined) { var kwT = wlist[WKEY_MAP[c]]; if (kwT) FPS.setWeapon(kwT, true); }
        return;
      }
      if (c === 'KeyQ') { cycleWeapon(-1); return; }
      if (c === 'KeyE') { cycleWeapon(1); return; }
      if (c === 'Space') IN.jump = true;
      else if (c === 'ShiftLeft' || c === 'ShiftRight') IN.dash = true;
      else if (c === 'KeyC' || c === 'ControlLeft') IN.slide = true;
      else if (c === 'KeyR') IN.reload = true;
      else if (WKEY_MAP[c] !== undefined) { var kw = wlist[WKEY_MAP[c]]; if (kw) FPS.setWeapon(kw, true); }
    });
    window.addEventListener('wheel', function (e) {
      if (!G || G.screen !== 'game' || G.paused || G.state === 'matchend') return;
      if (Math.abs(e.deltaY) < 1) return;
      cycleWeapon(e.deltaY > 0 ? 1 : -1);
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    window.addEventListener('keyup', function (e) {
      IN.keys[e.code] = false;
      if (e.code === 'Tab' && RA.Core && RA.Core.scoreboardHold) RA.Core.scoreboardHold(false);
      if (G.topdown) TDKeys(e.code, false);
    });
    window.addEventListener('blur', function () { IN.keys = {}; IN.fire = false; IN.adsHeld = false; IN.mx = 0; IN.my = 0; mousePX = null; mousePY = null; syncAdsBtn(); });
  };

  /* v8.0 — weapon inspect (🔍 button / I key): quick show-off flourish, never locks firing input */
  FPS.INSPECT_DUR = 1.05;
  FPS.startInspect = function () {
    if (!G || G.screen !== 'game' || G.state !== 'playing' || G.paused) return false;
    var p = G.ents && G.ents[0]; if (!p || !p.alive) return false;
    if ((p.vmInspect || 0) > 0) return false;
    p.vmInspect = FPS.INSPECT_DUR;
    try { RA.Sfx.play('swapClick', 0.55); RA.Sfx.play('inspectGlint', 0.5); } catch (e) {}
    var btn = document.getElementById('btnInspect');
    if (btn) { btn.classList.add('on'); setTimeout(function () { btn.classList.remove('on'); }, 400); }
    return true;
  };
  FPS.clearInput = function () {
    IN.mx = 0; IN.my = 0; IN.lookDX = 0; IN.lookDY = 0; IN.fire = false; IN.firePressed = false; IN.fireAuto = false; IN.adsHeld = false; IN.adsLatched = false;
    IN.jump = false; IN.dash = false; IN.slide = false; IN.reload = false; IN.keys = {};
    mousePX = null; mousePY = null;
    if (FPS._resetAdsPointer) FPS._resetAdsPointer();
    syncAdsBtn();
    stopDance(); // v4.3: round start / death / pause / lobby auto-OFF
  };
  FPS.syncAdsBtn = syncAdsBtn;

  /* Knife Spin / Twirl flourish (v3.5) — RMB / ADS / F with knife or katana.
     Pure flourish: NO player displacement/dash, NO aim-lock. LMB cancels into a stab. */
  FPS.KNIFE_SPIN_DUR = 0.55;
  FPS.KNIFE_SPIN_CD = 1.2;
  FPS.startKnifeSpin = function () {
    if (!G || !G.match) return false;
    var p = G.ents[0];
    if (!p || !p.alive || G.state !== 'playing') return false;
    if (p.weapon !== 'knife' && p.weapon !== 'katana' && p.weapon !== 'op_lightsaber') return false;
    if ((p.spinCd || 0) > 0 || (p.vmSpin || 0) > 0) return false;
    if (DANCE.on) stopDance(); // v4.3: blade twirl is its own flourish
    p.vmSpin = FPS.KNIFE_SPIN_DUR;
    p.spinCd = FPS.KNIFE_SPIN_CD;
    if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('knifeSpin');
    if (G.topdown && RA.TD && RA.TD.knifeSpin) RA.TD.knifeSpin(p);
    return true;
  };

  /* ============================================================
     MATCH / ROUND LIFECYCLE
     ============================================================ */
  FPS.loadMap = function (map) { r.setMap(map); FPS.resetFX(); };

  FPS.resetFX = function () {
    FX.tracers.length = 0; FX.parts.length = 0; FX.nums.length = 0; FX.rings.length = 0; FX.flashes.length = 0; FX.arcs.length = 0; FX.shells.length = 0;
    for (var di = 0; di < DECAL_MAX; di++) DECAL_POOL[di].active = false;
    decalCursor = 0;
    for (var ki = 0; ki < KB_MAX; ki++) KB_POOL[ki].active = false;
    kbCursor = 0;
    if (ctx) ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  };

  FPS.startRound = function () {
    var p = G.ents[0];
    FPS.clearInput();
    p.vel.x = 0; p.vel.y = 0; p.vel.z = 0;
    p.onGround = true; p.padCd = 0; p.dashCd = 0; p.dashT = 0; p.slideCd = 0; p.slideT = 0;
    p.reloading = false; p.reloadT = 0; p.reloadTotal = 1; p.fireCd = 0.35; p.boltSfx = 0;
    p.ads = 0; p.adsEased = 0; p.eyeY = EYE; p.bobPhase = 0; p.bobAmt = 0; p.camKick = 0; p.fovKick = 0; p.shake = 0; p.hurtFlash = 0;
    p.vmRecoil = 0; p.vmRecoilV = 0; p.muzzleT = 0; p.vmEquip = 1; p.vmThrow = 0; p.vmSlash = 0; p.vmSpin = 0; p.spinCd = 0; p.vmInspect = 0; p.autoReloadT = 0; p.recoilYaw = 0; p.stepT = 0; p.landV = 0; p.vmSwayX = 0; p.vmSwayY = 0;
    p.bhopT = 0; p.slideDirX = 0; p.slideDirZ = 0; p.slideRoll = 0;
    p.pitch = 0; p.hitFlash = 0; p.revealT = 0;
    p.ammo = {};
    var allIds = RA.ALL_WEAPON_IDS || RA.WEAPON_ORDER;
    for (var wi = 0; wi < allIds.length; wi++) {
      var wp0 = RA.WEAPONS[allIds[wi]];
      if (wp0 && !wp0.melee && !wp0.grenade) p.ammo[wp0.id] = wp0.mag;
    }
    var lw = G.save.last_weapon;
    var loList = FPS.loadoutList();
    var uw0 = RA.WEAPONS[loList[3]];
    p.grenades = (G.match && G.match.training) ? 99 : ((uw0 && uw0.grenadeCount) ? uw0.grenadeCount : 1);
    p.weapon = (lw && loList.indexOf(lw) >= 0) ? lw : (loList[0] || 'ar');
    if (G.match && G.match.training) p.weapon = loList[0] || 'ar';
    if (G.save && G.save.loadout && G.save.loadout.primary && loList[0] === G.save.loadout.primary && G.match && G.match.round > 1 && p.weapon !== loList[0]) p.weapon = loList[0]; // v6.0 — intermission swap: new primary opens the next round
    // v11.0 — special modes override the loadout weapon after the intermission swap
    if (G.match && G.match.sniperOne) {
      p.ammo.sniper = RA.WEAPONS.sniper.mag; p.weapon = 'sniper';
    } else if (G.match && G.match.meleeOnly) {
      p.weapon = G.match.meleeWeapon || 'katana';
    } else if (G.match && G.match.gunGame) {
      if (!G.match.ggWeapon) G.match.ggWeapon = GG_ORDER[0];
      p.weapon = G.match.ggWeapon;
      var ggw = RA.WEAPONS[p.weapon];
      if (ggw && !ggw.melee && !ggw.grenade) p.ammo[p.weapon] = ggw.mag;
    }
    FPS.buildHotbar();
    p.pendingBurst = 0; p.dualSide = 0; p.slowT = 0; p.slowMul = 1; p.burn = null;
    RA.Core.questEvent('weapon', p.weapon);
    IN.adsHeld = false;
    // reset bots
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i];
      e.vel.x = 0; e.vel.y = 0; e.vel.z = 0; e.onGround = true; e.padCd = 0; e.pitch = 0; e.hitFlash = 0; e.revealT = 0;
      e.burn = null; e.slowT = 0; e.slowMul = 1;
      e.yaw = e.spawnYaw || 0; e.kills = e.kills || 0;
      initBotAI(e);
    }
    FPS.resetFX();
    FPS.updateHotbar();
    if (G.match && G.match.training) {
      G.train = { time: 60, score: 0, shots: 0, hits: 0, infiniteAmmo: true, hsCombo: 0, hsComboBest: 0 };
      (G.targets || []).forEach(function (t) { t.alive = true; t.hp = t.maxHp; t.respawnT = 0; t.hitFlash = 0; t.z = t.baseZ; t.dir = 1; t.ph = 0; });
      var el = document.getElementById('btnInfinite'); if (el) el.classList.add('on');
    }
    document.getElementById('scope').classList.add('hidden');
    document.getElementById('crosshair').classList.remove('scoped');
    document.getElementById('reloadBar').classList.add('hidden');
  };

  FPS.setWeapon = function (wid, userAction) {
    var p = G.ents[0]; if (!p || !RA.WEAPONS[wid]) return;
    var fwM = FPS.forcedWeapon();
    if (fwM && wid !== fwM) return; // v11.0 special mode: weapon is locked
    if (RA.Core && RA.Core.isWeaponUnlocked && !RA.Core.isWeaponUnlocked(wid)) return;
    if (p.weapon === wid) return;
    if (DANCE.on) stopDance(); // v4.3: switching weapons ends the dance
    p.weapon = wid;
    if (!RA.WEAPONS[wid].ads || RA.WEAPONS[wid].melee || RA.WEAPONS[wid].grenade) IN.adsLatched = false;
    syncAdsBtn();
    p.reloading = false; p.reloadT = 0;
    p.ads = 0; p.fireCd = Math.max(p.fireCd, 0.22);
    p.vmEquip = 1; p.vmSlash = 0; p.vmThrow = 0; p.vmSpin = 0; p.spinCd = 0; p.pendingBurst = 0; p.dualSide = 0; p.vmInspect = 0;
    if (userAction) {
      RA.Sfx.play('swapClick');
      if (G.match && !G.match.training) RA.Core.saveSet('last_weapon', wid);
    }
    RA.Core.questEvent('weapon', wid);
    FPS.updateHotbar();
    // v4.0 quick weapon switch feedback: weapon-name toast + active hotbar slot pulse
    if (G.screen === 'game' && G.state === 'playing' && RA.Core && RA.Core.showWeaponSwitch) RA.Core.showWeaponSwitch(wid);
    if (hotbarEl) {
      var kids = hotbarEl.children;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].dataset.weapon === wid) {
          (function (k) {
            k.classList.add('pressed');
            k.classList.remove('spop'); void k.offsetWidth; k.classList.add('spop');
            setTimeout(function () { k.classList.remove('pressed'); }, 120);
            setTimeout(function () { k.classList.remove('spop'); }, 420);
          })(kids[i]);
          if (userAction && hotbarEl.scrollWidth > hotbarEl.clientWidth + 4) {
            var hr = hotbarEl.getBoundingClientRect(), kr = kids[i].getBoundingClientRect();
            var tgt = hotbarEl.scrollLeft + (kr.left - hr.left) - (hr.width - kr.width) / 2;
            try { hotbarEl.scrollTo({ left: Math.max(0, tgt), behavior: 'smooth' }); } catch (e2) { hotbarEl.scrollLeft = Math.max(0, tgt); }
          }
        }
      }
    }
  };

  /* ============================================================
     FX HELPERS
     ============================================================ */
  function kickViewmodel(p, w) {
    var cls = vmClassOf(w.id);
    var power = (cls === 'heavy' || cls === 'launcher' || w.scope) ? 1.45 : (cls === 'pistol' ? 0.9 : (cls === 'shotgun' ? 1.22 : 1.05));
    p.vmRecoil = Math.min(1.9, p.vmRecoil + 1.0 * power);
    p.vmRecoilV = Math.min(11, (p.vmRecoilV || 0) + 3.0 * power);
    p.muzzleT = (w.pellets || 1) > 1 ? 0.1 : (w.scope ? 0.09 : 0.062);
  }
  function addShell(p, w) {
    if (w.melee || w.grenade || w.flame || w.beam) return;
    var cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    FX.shells.push({
      x: p.pos.x + cy * 0.24 + sy * 0.34, y: p.pos.y + p.eyeY - 0.07, z: p.pos.z + sy * 0.24 - cy * 0.34,
      vx: cy * rand(2.0, 3.4) + sy * rand(-0.5, 0.5), vy: rand(1.5, 2.7), vz: sy * rand(2.0, 3.4) - cy * rand(-0.5, 0.5),
      rot: rand(0, 6.3), vr: rand(-16, 16), t: 0, life: 0.9, col: (w.pellets || 1) > 1 ? '#ff5a6e' : '#ffd166'
    });
    if (FX.shells.length > 22) FX.shells.shift();
  }
  function addTracer(x1, y1, z1, x2, y2, z2, color, life, w, c2) {
    if (FX.tracers.length > 70) FX.tracers.shift();
    FX.tracers.push({ x1: x1, y1: y1, z1: z1, x2: x2, y2: y2, z2: z2, t: 0, life: life || 0.08, color: color || '#fff', c2: c2 || '#ffffff', w: w || 1.6 });
  }
  function addParts(x, y, z, n, color, speed, life, size, grav) {
    if (FX.parts.length > 240) n = Math.min(n, 4);
    for (var i = 0; i < n; i++) {
      var th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-0.6, 1)), sp = speed * rand(0.3, 1);
      FX.parts.push({
        x: x, y: y, z: z,
        vx: Math.sin(ph) * Math.cos(th) * sp, vy: Math.cos(ph) * sp + speed * 0.15, vz: Math.sin(ph) * Math.sin(th) * sp,
        t: 0, life: life * rand(0.5, 1.1), size: size * rand(0.6, 1.3), color: color, grav: grav == null ? 10 : grav
      });
    }
  }
  function addNumber(x, y, z, text, color, big) {
    if (FX.nums.length > 40) FX.nums.shift();
    FX.nums.push({ x: x, y: y, z: z, text: text, color: color || '#fff', t: 0, life: 0.75, big: !!big, ox: rand(-0.25, 0.25) });
  }
  function addRing(x, y, z, r1, color, life, type, r0) {
    if (FX.rings.length > 40) FX.rings.shift();
    FX.rings.push({ x: x, y: y, z: z, r0: (r0 == null ? 0.3 : r0), r1: r1, t: 0, life: life || 0.45, color: color, type: type || 'ring' });
  }
  function addFlash(x, y, z, size, color, life) {
    if (FX.flashes.length > 30) FX.flashes.shift();
    FX.flashes.push({ x: x, y: y, z: z, t: 0, life: life || 0.05, size: size || 0.45, color: color || '#fff' });
  }
  /* v24.0 — skin-coloured impact FX: instant expanding ring at the hit point + a surface decal that lingers */
  function addImpactRing(x, y, z, color, r1, life, r0) {
    addRing(x, y, z, r1 || 0.5, hexCol(color || '#ffffff'), life || 0.22, 'impact', r0 == null ? 0.06 : r0);
  }
  function boxNormal(b, x, y, z) {
    var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y, y1 = b.y + b.h, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    var dx0 = Math.abs(x - x0), dx1 = Math.abs(x1 - x), dy0 = Math.abs(y - y0), dy1 = Math.abs(y1 - y), dz0 = Math.abs(z - z0), dz1 = Math.abs(z1 - z);
    var m = Math.min(dx0, dx1, dy0, dy1, dz0, dz1);
    if (m === dx0) return [-1, 0, 0];
    if (m === dx1) return [1, 0, 0];
    if (m === dy0) return [0, -1, 0];
    if (m === dy1) return [0, 1, 0];
    if (m === dz0) return [0, 0, -1];
    return [0, 0, 1];
  }
  /* v26.0 — bullet decal option · v28.0 — decal lifetime in seconds: off / 3 / 6 / 12
     (legacy stored values auto-map: basic → 3초, long → 6초) — stored in G.save.decal_mode */
  var DECAL_LIFE_SEC = { '3': 3.0, '6': 6.0, '12': 12.0 };
  function decalMode() {
    var m = (G && G.save && G.save.decal_mode) || '3';
    if (m === 'off') return 'off';
    if (m === '12') return '12';
    if (m === '6' || m === 'long') return '6';
    return '3';
  }
  FPS.decalMode = decalMode;
  FPS.DECAL_LIFE_SEC = DECAL_LIFE_SEC;
  FPS.decalLifeSec = function () { var m = decalMode(); return m === 'off' ? 0 : (DECAL_LIFE_SEC[m] || 3); };
  FPS.decalLifeMul = function () { var m = decalMode(); return m === 'off' ? 0 : ((DECAL_LIFE_SEC[m] || 3) / 3.4); };
  /* v27.0 — decal size option (settings: 작게 / 기본 / 크게) — stored in G.save.decal_size */
  function decalSizeMode() { var m = (G && G.save && G.save.decal_size) || 'basic'; return (m === 'small' || m === 'large') ? m : 'basic'; }
  FPS.decalSizeMode = decalSizeMode;
  FPS.decalSizeMul = function () { var m = decalSizeMode(); return m === 'small' ? 0.68 : (m === 'large' ? 1.5 : 1); };
  /* v29.0 — decal fade curve option (settings: 부드럽게 smooth / 선명하게 crisp) — stored in G.save.decal_fade.
     smooth = steady exponential fade · crisp = hold full opacity, then drop sharply over the last 40% of life. */
  function decalFadeMode() { var m = (G && G.save && G.save.decal_fade) || 'smooth'; return m === 'crisp' ? 'crisp' : 'smooth'; }
  FPS.decalFadeMode = decalFadeMode;
  /* v31.0 — decal slot usage badge source: active decals in the 128-slot ring buffer */
  FPS.decalSlotUsage = function () {
    var a = 0; for (var i = 0; i < DECAL_MAX; i++) if (DECAL_POOL[i].active) a++;
    return { active: a, max: DECAL_MAX, pct: Math.round(a / DECAL_MAX * 1000) / 10 };
  };
  FPS.decalFadeAlpha = function (k) {
    k = clamp(k, 0, 1);
    if (decalFadeMode() === 'crisp') {
      if (k <= 0.6) return 1;
      var c = 1 - (k - 0.6) / 0.4;
      return c * c;
    }
    return Math.pow(1 - k, 1.25);
  };
  /* v27.0 — skin kill burst: pooled 3D mote explosion at the victim, tinted by the killer's weapon skin.
     galaxy=star twinkles · sakura=petals · ice=shards · magma=embers · prism=rainbow · default=sparks.
     v28.0 — 3 more families: gold/royal=crest (gold crown shards) · void=void (purple black-hole swirl) ·
     crimson_dragon/tiger=dragon (blazing scale-flame). Intensity option ra_killburst_mode: off / basic / strong.
     Consecutive kills (double/triple+) within 2.4s mix gold/cyan accent motes into the burst. */
  var KB_SHAPE = { galaxy: 'star', sakura: 'petal', ice: 'shard', magma: 'ember', prism: 'rainbow',
    gold: 'crest', gold_damascus: 'crest', royal: 'crest', void: 'void', void_glow: 'void',
    crimson_dragon: 'dragon', tiger: 'dragon' };
  /* v29.0 — kill-burst exclusive SE tint families (audio.js SKIN_KILL_TINTS): crest · void · dragon
     v30.0 — + star (galaxy) · petal (sakura) · shard (ice) → 6 burst-tint families (10 SE families total) */
  var KB_TINT = { crest: 'crest', void: 'void', dragon: 'dragon', star: 'star', petal: 'petal', shard: 'shard' };
  var KB_RING_LIFE = [0.26, 0.36, 0.5, 0.62], KB_RING_SIZE = [0.72, 1.12, 1.62, 2.12];
  FPS.killBurstTint = function (wid) { return KB_TINT[burstShapeOf(wid)] || ''; };
  FPS.KB_TINT = KB_TINT;
  /* v30.0 — shockwave ring count option (ra_killring_count): 1 / 3 / 4 · default 3 · same 224-slot KB_POOL ring buffer (GC 0) */
  function kbRingCount() { var n = (G && G.save) ? parseInt(G.save.killring_count, 10) : 3; return (n === 1 || n === 4) ? n : 3; }
  FPS.killRingCount = kbRingCount;
  /* v31.0 — shockwave ring thickness option (ra_killring_width): thin ×0.65 · basic ×1 · thick ×1.55 — same 224-slot KB_POOL */
  function kbRingWidth() { var m = (G && G.save && G.save.killring_width) || 'basic'; return (m === 'thin' || m === 'thick') ? m : 'basic'; }
  function kbRingWidthMul() { var m = kbRingWidth(); return m === 'thin' ? 0.65 : (m === 'thick' ? 1.55 : 1); }
  FPS.killRingWidth = kbRingWidth;
  FPS.killRingWidthMul = kbRingWidthMul;
  /* v32.0 — shockwave ring colour option (ra_killring_color): skin (default) / gold / cyan / white — ring strokes + shadow only */
  var KB_RING_COLORS = { gold: '#ffd23f', cyan: '#3fe3ff', white: '#ffffff' };
  function kbRingColor() { var c = (G && G.save && G.save.killring_color) || 'skin'; return (c === 'gold' || c === 'cyan' || c === 'white') ? c : 'skin'; }
  function kbRingColorHex() { return KB_RING_COLORS[kbRingColor()] || ''; }
  FPS.killRingColor = kbRingColor;
  FPS.killRingColorHex = kbRingColorHex;
  FPS.KB_RING_COLORS = KB_RING_COLORS;
  /* v33.0 — shockwave ring style option (ra_killring_style): solid (default) / dashed / double */
  var KB_RING_STYLES = ['solid', 'dashed', 'double'];
  function kbRingStyle() { var s = (G && G.save && G.save.killring_style) || 'solid'; return (s === 'dashed' || s === 'double') ? s : 'solid'; }
  FPS.killRingStyle = kbRingStyle;
  FPS.KB_RING_STYLES = KB_RING_STYLES;
  /* v34.0 — shockwave ring spin speed option (ra_killring_spin): slow ×0.4 / basic ×1 / fast ×2.4 — speed of the rotating dashed ring pattern */
  var KB_RING_SPINS = ['slow', 'basic', 'fast'];
  function kbRingSpin() { var s = (G && G.save && G.save.killring_spin) || 'basic'; return (s === 'slow' || s === 'fast') ? s : 'basic'; }
  function kbRingSpinMul() { var s = kbRingSpin(); return s === 'slow' ? 0.4 : (s === 'fast' ? 2.4 : 1); }
  FPS.killRingSpin = kbRingSpin;
  FPS.killRingSpinMul = kbRingSpinMul;
  FPS.KB_RING_SPINS = KB_RING_SPINS;
  /* v35.0 — shockwave ring dash spacing option (ra_killring_dash): tight / basic / wide — dash & gap length of the dashed ring pattern
     tight  [0.24, 0.12] (short dashes, tight gap) · basic [0.42, 0.24] (v33 default) · wide [0.72, 0.44] (long dashes, wide gap) */
  var KB_RING_DASH = { tight: [0.24, 0.12], basic: [0.42, 0.24], wide: [0.72, 0.44] };
  var KB_RING_DASH_MIN = { tight: [2.4, 1.6], basic: [4, 2.6], wide: [5.2, 3.6] };
  function kbRingDash() { var d = (G && G.save && G.save.killring_dash) || 'basic'; return (d === 'tight' || d === 'wide') ? d : 'basic'; }
  function kbRingDashPattern(px, dashRaw) {
    var d = dashRaw || kbRingDash();
    if (d !== 'tight' && d !== 'wide') d = 'basic';
    var p = KB_RING_DASH[d], mn = KB_RING_DASH_MIN[d], w = Number(px) || 0;
    return [Math.max(mn[0], w * p[0]), Math.max(mn[1], w * p[1])];
  }
  FPS.killRingDash = kbRingDash;
  FPS.killRingDashPattern = kbRingDashPattern;
  FPS.KB_RING_DASH = KB_RING_DASH;
  FPS.KB_RING_DASH_MIN = KB_RING_DASH_MIN;
  var KB_COMBO_WINDOW = 2400, KB_ACCENTS = ['#ffd23f', '#3fe3ff'];
  var kbComboN = 0, kbComboAt = 0;
  function kbMode() { var m = (G && G.save && G.save.killburst_mode) || 'basic'; return m === 'off' ? 'off' : (m === 'strong' ? 'strong' : 'basic'); }
  FPS.killBurstMode = kbMode;
  FPS.killBurstCombo = function () { return { combo: kbComboN, at: kbComboAt, window: KB_COMBO_WINDOW, accents: KB_ACCENTS.slice() }; };
  FPS.killBurstResetCombo = function () { kbComboN = 0; kbComboAt = 0; G.kbCombo = { combo: 0, at: 0 }; };
  function burstShapeOf(wid) {
    var sk = wid ? skinOf(wid) : null;
    return (sk && KB_SHAPE[sk.id]) || 'spark';
  }
  FPS.burstShapeOf = burstShapeOf;
  function kbActiveCount() {
    var c = 0; for (var i = 0; i < KB_MAX; i++) if (KB_POOL[i].active) c++;
    return c;
  }
  function killBurst(x, y, z, wid, isHead) {
    var fx = wid ? fxOf(wid) : { feed: '#ffffff', tr2: '#ffffff', spark: '#ffffff', tr: '#ffffff' };
    var sk = wid ? skinOf(wid) : null;
    var shape = burstShapeOf(wid);
    var mode = kbMode();
    if (mode === 'off') {
      G.kbLast = { at: Date.now(), mode: 'off', weapon: wid || '', skin: (sk && sk.id) || 'classic', shape: shape, count: 0, motes: 0, rings: 0, ringCount: 0, cores: 0, head: !!isHead, combo: 0, mixed: false, mixedMotes: 0, accents: [], colors: [], se: '', seVol: 0, ringWidth: kbRingWidth(), ringWidthMul: 0, ringColor: kbRingColor(), ringColorHex: kbRingColorHex(), ringStyle: kbRingStyle(), ringSpin: kbRingSpin(), ringSpinMul: kbRingSpinMul(), ringDash: kbRingDash(), dashPattern: KB_RING_DASH[kbRingDash()].slice(), active: kbActiveCount() };
      return G.kbLast;
    }
    var now = Date.now();
    if (kbComboAt && (now - kbComboAt) <= KB_COMBO_WINDOW) kbComboN++; else kbComboN = 1;
    kbComboAt = now;
    var combo = kbComboN, mixed = combo >= 2;
    G.kbCombo = { combo: combo, at: now };
    var c1 = fx.feed || fx.spark || '#ffffff', c2 = fx.tr2 || '#ffffff', c3 = fx.spark || c1;
    var head = !!isHead, strong = mode === 'strong';
    var n = Math.round((head ? 38 : 28) * (strong ? 1.45 : 1)), speed = (head ? 8.6 : 7.0) * (strong ? 1.28 : 1);
    var szMul = (head ? 1.15 : 1) * (strong ? 1.22 : 1), lifeMul = (head ? 1.18 : 1) * (strong ? 1.12 : 1);
    var mixedMotes = 0;
    for (var i = 0; i < n; i++) {
      var b = KB_POOL[kbCursor];
      kbCursor = (kbCursor + 1) % KB_MAX;
      var th = Math.random() * 6.2832, ph = Math.acos(rand(-0.7, 1));
      var sp = speed * rand(0.35, 1.12);
      b.active = true; b.t = 0;
      b.x = x + rand(-0.14, 0.14); b.y = y + rand(-0.35, 0.45); b.z = z + rand(-0.14, 0.14);
      b.vx = Math.sin(ph) * Math.cos(th) * sp; b.vy = Math.cos(ph) * sp * 0.82 + speed * 0.22; b.vz = Math.sin(ph) * Math.sin(th) * sp;
      b.life = rand(0.42, 0.9) * lifeMul;
      b.size = rand(0.15, 0.34) * szMul;
      b.shape = shape;
      var pick = i % 3;
      b.color = pick === 0 ? c1 : (pick === 1 ? c2 : c3);
      b.color2 = pick === 0 ? c2 : c1;
      /* v28.0 — multi-kill (double/triple+) accent mix: every 4th mote alternates gold / cyan */
      if (mixed && (i % 4 === 3)) {
        var ai = (i >> 2) & 1;
        b.color = KB_ACCENTS[ai]; b.color2 = KB_ACCENTS[1 - ai]; mixedMotes++;
      }
      b.grav = shape === 'ember' ? -2.6 : (shape === 'petal' ? 2.2 : (shape === 'star' ? 1.4 : (shape === 'shard' ? 9.5 : (shape === 'rainbow' ? 2.4 : (shape === 'crest' ? 5.5 : (shape === 'void' ? -0.6 : (shape === 'dragon' ? 3.4 : 7.5)))))));
      b.rot = Math.random() * 6.2832; b.vr = rand(-7, 7); b.tw = rand(9, 17);
    }
    /* v29.0 — pooled TRIPLE shockwave rings (inner → mid → outer, staggered life + stronger expansion fade) + skin-coloured core flash.
       v30.0 — ring count option 1 / 3 / 4 (ra_killring_count) · same 224-slot KB ring buffer — zero allocation, zero GC. */
    var ringN = kbRingCount();
    var ringW = kbRingWidth(), ringWM = kbRingWidthMul();
    var ringS = kbRingStyle();
    var ringD = kbRingDash();
    for (var ri = -1; ri < ringN; ri++) {
      var rb2 = KB_POOL[kbCursor];
      kbCursor = (kbCursor + 1) % KB_MAX;
      rb2.active = true; rb2.t = 0; rb2.shape = ri < 0 ? 'core' : 'ring'; rb2.ringIdx = ri < 0 ? 0 : ri; rb2.wmul = ringWM;
      rb2.rstyle = ri < 0 ? '' : ringS;
      rb2.rdash = ri < 0 ? '' : ringD;
      rb2.x = x; rb2.y = y + (ri > 0 ? 0.05 * ri : 0); rb2.z = z;
      rb2.vx = 0; rb2.vy = 0; rb2.vz = 0; rb2.grav = 0; rb2.rot = 0; rb2.vr = 0; rb2.tw = 0;
      rb2.life = (ri < 0 ? 0.2 : KB_RING_LIFE[ri]) * (strong ? 1.12 : 1);
      rb2.size = (ri < 0 ? 1.0 : KB_RING_SIZE[ri]) * (head ? 1.25 : 1) * (strong ? 1.15 : 1);
      rb2.color = ri < 0 ? c1 : (ri === 0 ? c1 : (ri === 1 ? c2 : (mixed ? KB_ACCENTS[0] : c1)));
      rb2.color2 = ri < 0 ? c2 : (ri === 1 ? (mixed ? KB_ACCENTS[1] : c1) : c2);
      /* v32.0 — ring colour override: gold / cyan / white replaces the skin colour on ring strokes only (core flash stays skin) */
      if (ri >= 0) { var rcolHex = kbRingColorHex(); if (rcolHex) { rb2.color = rcolHex; rb2.color2 = rcolHex; } }
    }
    /* v29.0 — kill-burst exclusive SE tint: crest (golden chime) · void (deep reverse whoop/sub) · dragon (flame crackle) */
    var seTint = KB_TINT[shape] || '', seVol = seTint ? (strong ? 1.1 : (head ? 1.0 : 0.9)) : 0;
    if (seTint && RA.Sfx && RA.Sfx.play) { try { RA.Sfx.play('killBurst', seVol, seTint); } catch (eKbSe) {} }
    G.kbLast = { at: now, mode: mode, weapon: wid || '', skin: (sk && sk.id) || 'classic', shape: shape, count: n + ringN + 1, motes: n, rings: ringN, ringCount: ringN, cores: 1, head: head,
      combo: combo, mixed: mixed, mixedMotes: mixedMotes, accents: mixed ? KB_ACCENTS.slice() : [], colors: [c1, c2, c3],
      se: seTint, seVol: seTint ? Math.round(seVol * 100) / 100 : 0, ringWidth: ringW, ringWidthMul: ringWM, ringColor: kbRingColor(), ringColorHex: kbRingColorHex(), ringStyle: ringS, ringSpin: kbRingSpin(), ringSpinMul: kbRingSpinMul(), ringDash: ringD, dashPattern: KB_RING_DASH[ringD].slice(), active: kbActiveCount() };
    return G.kbLast;
  }
  FPS.killBurst = killBurst;
  function addDecal(x, y, z, nx, ny, nz, color, core, life, dist, shape) {
    var dmam = decalMode();
    if (dmam === 'off') return null;
    var d = DECAL_POOL[decalCursor];
    decalCursor = (decalCursor + 1) % DECAL_MAX;
    d.active = true; d.x = x; d.y = y; d.z = z; d.nx = nx; d.ny = ny; d.nz = nz; d.t = 0;
    d.life = (DECAL_LIFE_SEC[dmam] || 3) * ((life || 3.4) / 3.4);
    d.r = clamp((0.075 + (dist || 8) * 0.0045) * FPS.decalSizeMul(), 0.05, 0.42);
    d.color = color || '#ffffff'; d.core = core || color || '#ffffff';
    d.shape = shape || 'ring'; d.rot = Math.random() * 6.2832;
    return d;
  }
  FPS.addTracer = addTracer; FPS.addParts = addParts; FPS.addNumber = addNumber; FPS.addRing = addRing; FPS.addFlash = addFlash;
  FPS.addImpactRing = addImpactRing; FPS.addDecal = addDecal;
  FPS.addArc = function (attackerX, attackerZ) {
    var p = G.ents[0];
    FX.arcs.push({ yaw: Math.atan2(attackerX - p.pos.x, -(attackerZ - p.pos.z)), t: 0, life: 1.0 });
  };
  FPS.fxExplosion = function (x, y, z, radius, color) {
    var col = hexCol(color || '#ffb347');
    addRing(x, y, z, radius, col, 0.5, 'explosion');
    addRing(x, y + 0.1, z, radius * 0.62, [255, 255, 255], 0.28, 'shock');
    addRing(x, y + 0.05, z, radius * 1.02, [255, 130, 40], 0.7, 'shock');
    addParts(x, y, z, 34, [255, 190, 90], 11, 0.75, 0.11, 8);
    addParts(x, y, z, 18, [255, 80, 40], 7, 0.9, 0.14, 6);
    addParts(x, y, z, 14, [70, 70, 80], 4, 1.2, 0.22, -1);
    addFlash(x, y + 0.3, z, radius * 0.9, '#ffd9a0', 0.16);
  };
  FPS.fxHitSpark = function (x, y, z, color, head) {
    addParts(x, y, z, head ? 8 : 5, head ? [255, 205, 70] : (color || [255, 255, 255]), 5, 0.32, 0.045, 6);
  };
  FPS.fxBotDeath = function (ent, color) {
    var c = hexCol(color || '#FF3B5C');
    var S = ent.boss ? 2.4 : 1;
    // v5.0 — bigger kill particle burst (team color + white flash + gold sparks + double shock ring)
    addParts(ent.pos.x, ent.pos.y + 1.1 * S, ent.pos.z, ent.boss ? 60 : 30, c, 7 * S, 0.8, 0.09 * S, 9);
    addParts(ent.pos.x, ent.pos.y + 1.1 * S, ent.pos.z, ent.boss ? 30 : 14, [255, 255, 255], 5 * S, 0.4, 0.05 * S, 5);
    addParts(ent.pos.x, ent.pos.y + 1.2 * S, ent.pos.z, ent.boss ? 26 : 10, [255, 210, 90], 9 * S, 0.55, 0.07 * S, 7);
    addRing(ent.pos.x, ent.pos.y + 0.9, ent.pos.z, 2.6 * S, c, 0.35, 'shock');
    addRing(ent.pos.x, ent.pos.y + 1.1 * S, ent.pos.z, 1.5 * S, hexCol('#ffe45c'), 0.28, 'shock');
  };

  /* ============================================================
     PLAYER CONTROLLER
     ============================================================ */
  function currentWeapon() { return RA.WEAPONS[G.ents[0].weapon]; }

  /* Admin combat cheats — read from window.RA.AdminCheats (owner console toggles, all OFF by
     default) with safe fallbacks so non-admins see zero behaviour change. */
  function adminCheatOn(key) {
    var A = (typeof window !== 'undefined' && window.RA) ? window.RA.AdminCheats : null;
    if (A && A.active === true && A[key] === true) return true;
    return !!(RA.Core && RA.Core.cheatActive && RA.Core.cheatActive(key));
  }
  function adminCheatMul(key) {
    var A = (typeof window !== 'undefined' && window.RA) ? window.RA.AdminCheats : null;
    var v = (A && A.active === true) ? Number(A[key]) : NaN;
    if (v === v && v >= 1) return v > 2.5 ? 2.5 : v;
    return 1;
  }
  function cheatInfAmmo() { return adminCheatOn('infiniteAmmo'); }
  function cheatNoCool() { return adminCheatOn('noCooldown'); }
  function cheatSpeedMul() {
    var m = adminCheatMul('speed');
    if (m !== 1) return m;
    return (RA.Core && RA.Core.cheatSpeed) ? RA.Core.cheatSpeed() : 1;
  }
  function cheatJumpMul() {
    var m = adminCheatMul('jump');
    if (m !== 1) return m;
    return (RA.Core && RA.Core.cheatJump) ? RA.Core.cheatJump() : 1;
  }

  function startReload() {
    var p = G.ents[0], w = currentWeapon();
    if (p.reloading || w.melee || w.grenade) return;
    if (cheatInfAmmo() && w.mag !== Infinity) {
      p.ammo[w.id] = w.mag; p.reloading = false; p.autoReloadT = 0; FPS.updateHotbar(); return;
    }
    if (p.ammo[w.id] >= w.mag) return;
    p.reloading = true; p.reloadT = 0;
    p.reloadTotal = cheatNoCool() ? 0.05 : ((G.match && G.match.training && G.train.infiniteAmmo) ? 0.06 : w.reload);
    RA.Sfx.play('reload', 1, (RA.skinTint ? RA.skinTint(skinOf(w.id)) : ''));
    RA.Sfx.play('reloadClick', 0.8, (RA.skinTint ? RA.skinTint(skinOf(w.id)) : ''));
  }

  function updatePlayer(dt) {
    var p = G.ents[0], map = G.map, w = currentWeapon();
    var playing = G.state === 'playing' && p.alive;

    // ---- look ----
    // v3.7: ADS stays clearly responsive (hip 1x · ADS 0.68x · sniper scope 0.42x)
    // and feeds a viewmodel look-sway so the gun muzzle visibly follows the aim in ADS.
    if (playing) {
      var sens = (G.save.sens != null ? G.save.sens : 1);
      var lookScale = 0.0026 * sens * (w.scope ? lerp(1, 0.42, p.adsEased) : lerp(1, 0.68, p.adsEased));
      p.yaw += IN.lookDX * lookScale;
      p.pitch = clamp(p.pitch - IN.lookDY * lookScale, -1.45, 1.45);
      if (p.yaw > Math.PI * 2) p.yaw -= Math.PI * 2; if (p.yaw < -Math.PI * 2) p.yaw += Math.PI * 2;
      p.vmSwayX = clamp((p.vmSwayX || 0) * 0.82 + clamp(-IN.lookDX * 0.0012, -0.045, 0.045), -0.06, 0.06);
      p.vmSwayY = clamp((p.vmSwayY || 0) * 0.82 + clamp(IN.lookDY * 0.0010, -0.035, 0.035), -0.05, 0.05);
    } else {
      p.vmSwayX = (p.vmSwayX || 0) * 0.85; p.vmSwayY = (p.vmSwayY || 0) * 0.85;
    }
    IN.lookDX = 0; IN.lookDY = 0;

    // ---- movement input ----
    var kx = ((IN.keys.KeyD || IN.keys.ArrowRight) ? 1 : 0) - ((IN.keys.KeyA || IN.keys.ArrowLeft) ? 1 : 0);
    var ky = ((IN.keys.KeyW || IN.keys.ArrowUp) ? 1 : 0) - ((IN.keys.KeyS || IN.keys.ArrowDown) ? 1 : 0);
    var mx = clamp(IN.mx + kx, -1, 1), my = clamp(IN.my + ky, -1, 1);
    if (!playing) { mx = 0; my = 0; }

    // ---- v4.3 dance / teabag (cancel immediately on fire / ADS / move / jump / dash / slide / reload) ----
    if (DANCE.on) {
      var dCancel = false;
      if (!p.alive || (RA.Core && RA.Core.spectating && RA.Core.spectating())) dCancel = true;
      else if (IN.fire || IN.firePressed || IN.fireAuto) dCancel = true;
      else if (IN.adsHeld || IN.adsLatched) dCancel = true;
      else if (IN.jump || IN.dash || IN.slide || IN.reload) dCancel = true;
      else if (Math.abs(mx) > 0.05 || Math.abs(my) > 0.05) dCancel = true;
      else if (p.reloading) dCancel = true;
      else if (playing && (p.vel.x * p.vel.x + p.vel.z * p.vel.z) > 0.6) dCancel = true;
      tickDance(dt, dCancel);
    }
    var cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    var fwdX = sy, fwdZ = -cy, rightX = cy, rightZ = sy;
    var wishX = fwdX * my + rightX * mx, wishZ = fwdZ * my + rightZ * mx;
    var wlen = Math.sqrt(wishX * wishX + wishZ * wishZ);
    if (wlen > 1) { wishX /= wlen; wishZ /= wlen; wlen = 1; }

    p.padCd = Math.max(0, p.padCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.slideCd = Math.max(0, p.slideCd - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);
    if (cheatNoCool()) { p.fireCd = 0; p.dashCd = 0; p.slideCd = 0; }
    p.boltSfx = Math.max(0, p.boltSfx - dt);
    p.camKick *= Math.exp(-dt * 11);
    p.fovKick *= Math.exp(-dt * 6.5);
    p.shake *= Math.exp(-dt * 9);
    p.recoilYaw *= Math.exp(-dt * 7);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt * 1.5);
    p.vmRecoilV = (p.vmRecoilV || 0) + (-p.vmRecoil * 210 - p.vmRecoilV * 22) * dt;
    p.vmRecoil += p.vmRecoilV * dt;
    if (p.vmRecoil < -0.32) { p.vmRecoil = -0.32; p.vmRecoilV = 0; }
    if (p.bhopT > 0) p.bhopT = Math.max(0, p.bhopT - dt);
    if (p.muzzleT > 0) p.muzzleT = Math.max(0, p.muzzleT - dt);
    p.vmEquip = Math.max(0, p.vmEquip - dt * 4.2);
    p.vmThrow = Math.max(0, p.vmThrow - dt * 2.6);
    p.vmSlash = Math.max(0, p.vmSlash - dt * 2.9);
    p.vmSpin = Math.max(0, (p.vmSpin || 0) - dt);
    p.vmInspect = Math.max(0, (p.vmInspect || 0) - dt);
    p.spinCd = Math.max(0, (p.spinCd || 0) - dt);
    p.hitFlash = Math.max(0, (p.hitFlash || 0) - dt * 2.5);
    if (p.boltSfx > 0 && p.boltSfx - dt <= 0) RA.Sfx.play('reload', 0.6, (RA.skinTint ? RA.skinTint(skinOf(currentWeapon().id)) : ''));

    // ---- ADS ----
    var wantAds = playing && (IN.adsHeld || IN.adsLatched) && w.ads && !p.reloading;
    p.ads = clamp(p.ads + (wantAds ? dt * 6.8 : -dt * 8.4), 0, 1);
    p.adsEased = p.ads * p.ads * (3 - 2 * p.ads);

    // ---- slide / dash / jump triggers ----
    var spdMul = cheatSpeedMul();
    if (G.match && G.match.turbo) spdMul *= 1.35; // v19.0 turbo speed: faster run, dash & slide
    if (playing) {
      /* v22.0 — SLIDE BOOST: running into a slide converts forward momentum into a burst (min 12.8 m/s → 17.5) */
      if (IN.slide && p.slideCd <= 0 && p.onGround && p.slideT <= 0) {
        var dirX = wlen > 0.2 ? wishX / wlen : fwdX, dirZ = wlen > 0.2 ? wishZ / wlen : fwdZ;
        var curSp = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
        var curDot = p.vel.x * dirX + p.vel.z * dirZ;
        var boost = Math.max(11.6, curDot > 0 ? curDot * 1.32 : 0) + 4.2;
        boost = Math.min(boost, 17.5) * spdMul;
        p.slideT = 0.55; p.slideCd = 1.15;
        p.slideDirX = dirX; p.slideDirZ = dirZ;
        p.vel.x = dirX * boost; p.vel.z = dirZ * boost;
        p.fovKick = Math.max(p.fovKick, 10.5);
        p.camKick = Math.min(0.12, (p.camKick || 0) + 0.05);
        RA.Sfx.play('slide');
      }
      if (IN.dash && p.dashCd <= 0) {
        var ddx = wlen > 0.2 ? wishX / wlen : fwdX, ddz = wlen > 0.2 ? wishZ / wlen : fwdZ;
        p.dashT = 0.17; p.dashCd = 1.6;
        p.vel.x = ddx * 14.5 * spdMul; p.vel.z = ddz * 14.5 * spdMul;
        p.fovKick = Math.max(p.fovKick, 11);
        RA.Sfx.play('dash');
      }
      if (IN.jump && p.onGround) {
        var jumpV = (G.match && G.match.sniperOne) ? 9.4 : 7.5; // v11.0 sniper one-shot: faster jump
        if (G.match && G.match.lowGrav) jumpV *= 1.3; // v19.0 low gravity: higher jump + long hang time
        if (p.slideT > 0) {
          /* v22.0 — SLIDE JUMP (bunny hop): hop out of a slide keeping (and slightly boosting) its momentum */
          var shSp = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
          if (shSp > 0.6) {
            var shMul = Math.min(1.14, 1.05 + (0.55 - p.slideT) * 0.16); // jumping later in the slide carries more speed
            var ns = Math.min(18.2, Math.max(shSp * shMul, 9.5 * spdMul));
            p.vel.x = p.vel.x / shSp * ns; p.vel.z = p.vel.z / shSp * ns;
          }
          p.bhopT = 0.42;
          p.slideT = 0;
          p.fovKick = Math.max(p.fovKick, 9);
          RA.Sfx.play('hop');
        } else {
          RA.Sfx.play('jump');
        }
        p.vel.y = jumpV * cheatJumpMul(); p.onGround = false;
      }
    }
    IN.jump = false; IN.dash = false; IN.slide = false;

    // ---- horizontal velocity ----
    p.dashT = Math.max(0, p.dashT - dt);
    if (!playing) { p.vel.x = 0; p.vel.z = 0; }
    else if (p.slideT > 0) {
      p.slideT -= dt;
      var fr = Math.exp(-dt * 1.15); // v22.0 — loose slide friction so the boost actually carries
      p.vel.x *= fr; p.vel.z *= fr;
      p.vel.x += wishX * dt * 2.6; p.vel.z += wishZ * dt * 2.6;
    } else if (p.dashT > 0) {
      // keep dash burst velocity
    } else {
      var modeSpd = (G.match && G.match.meleeOnly) ? 1.2 : 1; // v11.0 melee-only: 1.2x speed (turbo is in spdMul)
      var speed = 6.3 * (w.moveMul || 1) * modeSpd * lerp(1, 0.7, p.adsEased) * (p.reloading ? 0.9 : 1) * (p.slowT > 0 ? (p.slowMul || 1) : 1) * spdMul;
      var tx = wishX * speed, tz = wishZ * speed;
      var curSpG = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
      if (p.bhopT > 0 && curSpG > speed && p.onGround) {
        /* v22.0 — bunny-hop carry: landing out of a slide-jump keeps the extra speed while still moving forward */
        var carry = Math.exp(-dt * 2.4);
        p.vel.x *= carry; p.vel.z *= carry;
        if (wlen > 0.1) { p.vel.x += wishX * dt * 5.5; p.vel.z += wishZ * dt * 5.5; }
        else { p.vel.x *= Math.exp(-dt * 6); p.vel.z *= Math.exp(-dt * 6); }
      } else if (p.bhopT > 0 && curSpG > speed && !p.onGround) {
        /* v22.0 — air-strafe carry: the slide-jump keeps its burst through the air, with light steering only */
        var airK = Math.exp(-dt * 0.35);
        p.vel.x *= airK; p.vel.z *= airK;
        if (wlen > 0.1) { p.vel.x += wishX * dt * 2.4; p.vel.z += wishZ * dt * 2.4; }
      } else {
        var acc = p.onGround ? 15 : 4.2;
        var k = 1 - Math.exp(-dt * acc);
        p.vel.x += (tx - p.vel.x) * k; p.vel.z += (tz - p.vel.z) * k;
      }
    }
    // v22.0 — slide camera tilt (roll) eases in/out
    var slideTargetRoll = p.slideT > 0 ? -0.115 : 0;
    p.slideRoll = (p.slideRoll || 0) + (slideTargetRoll - (p.slideRoll || 0)) * Math.min(1, dt * (p.slideT > 0 ? 14 : 9));
    if (playing) RA.Core.moveXZ(map, p.pos, p.vel.x * dt, p.vel.z * dt, PR, PH, p.pos.y, STEP);
    else { p.vel.x = 0; p.vel.z = 0; if (p.slideT > 0) p.slideT -= dt; }

    // ---- vertical physics + jump pads ----
    var prevVy = p.vel.y;
    verticalPhysics(p, dt, true);
    if (p.onGround && prevVy < -5) { p.camKick = Math.min(0.12, -prevVy * 0.008); }
    p.landV = prevVy;

    // ---- smooth eye height ----
    var targetEye = p.slideT > 0 ? 0.86 : EYE;
    if (!p.alive) targetEye = 0.45;
    p.eyeY += (targetEye - p.eyeY) * Math.min(1, dt * 14);

    // ---- head bob ----
    var hsp = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
    if (p.onGround && hsp > 0.6 && playing) {
      p.bobPhase += dt * (6.5 + hsp * 0.55);
      p.stepT -= dt;
      if (p.stepT <= 0) {
        p.stepT = 0.34;
        // v5.0 — footsteps in every mode (soft, slightly louder in training range)
        if (hsp > 3) RA.Sfx.play('step', (G.match && G.match.training) ? 0.3 : 0.24);
      }
    }
    p.bobAmt = lerp(p.bobAmt || 0, (p.onGround && playing) ? clamp(hsp / 6.3, 0, 1.2) : 0, Math.min(1, dt * 8));

    // ---- reload progress ----
    if (p.reloading) {
      p.reloadT += dt;
      if (p.reloadT >= (p.reloadTotal || 1)) {
        p.reloading = false; p.reloadT = 0;
        if (!w.melee && !w.grenade) p.ammo[w.id] = w.mag;
        RA.Sfx.play('reloadDone');
        FPS.updateHotbar();
      }
    } else if (playing && IN.reload) {
      startReload();
    }
    IN.reload = false;
    if (playing && p.autoReloadT > 0) {
      p.autoReloadT -= dt;
      if (p.autoReloadT <= 0 && !w.melee && !w.grenade && p.ammo[w.id] <= 0 && !p.reloading) startReload();
    }

    // ---- firing ----
    if (playing) {
      var auto = false;
      // Fair play: on PC (keyboard + mouse) auto-fire / auto-aim assist is STRICTLY OFF.
      // Weapons fire only on an actual mouse click / hold; the crosshair hits only where aimed.
      var allowAuto = !!(RA.Core && RA.Core.isAutoFireAllowed && RA.Core.isAutoFireAllowed());
      if (allowAuto && G.save.autofire && !w.grenade && p.fireCd <= 0 && !p.reloading && (w.melee || p.ammo[w.id] > 0)) {
        if (!w.melee) {
          var fwA = aimDir(p.yaw, p.pitch), mwA = muzzleWorld(p);
          var whA = RA.Core.raycastWorld(map, mwA[0], mwA[1], mwA[2], fwA[0], fwA[1], fwA[2], w.range);
          var btA = whA ? whA.t : w.range;
          for (var ai = 1; ai < G.ents.length; ai++) {
            var enA = G.ents[ai]; if (!enA.alive || enA.team === p.team) continue;
            var rhA = RA.Core.rayEnt(enA, mwA[0], mwA[1], mwA[2], fwA[0], fwA[1], fwA[2]);
            if (rhA && rhA.t < btA) { auto = true; break; }
          }
          if (!auto && G.match.training && G.targets) {
            for (var at = 0; at < G.targets.length; at++) {
              var tgA = G.targets[at]; if (!tgA.alive) continue;
              var rtA = RA.Core.rayTarget(tgA, mwA[0], mwA[1], mwA[2], fwA[0], fwA[1], fwA[2]);
              if (rtA && rtA.t < btA) { auto = true; break; }
            }
          }
        } else {
          var fwdA = aimDir(p.yaw, 0);
          for (var aj = 1; aj < G.ents.length; aj++) {
            var ej = G.ents[aj]; if (!ej.alive || ej.team === p.team) continue;
            var ddx = ej.pos.x - p.pos.x, ddz = ej.pos.z - p.pos.z, dd = Math.sqrt(ddx * ddx + ddz * ddz) || 0.001;
            if (dd < w.range + 0.4 && Math.abs(ej.pos.y - p.pos.y) < 2 && Math.acos(clamp((ddx * fwdA[0] + ddz * fwdA[2]) / dd, -1, 1)) < w.arc) { auto = true; break; }
          }
        }
      }
      IN.fireAuto = allowAuto && auto;
      handleFireInput(dt, p, w);
    }
    IN.firePressed = false;

    // ---- training timer ----
    if (G.match && G.match.training && G.state === 'playing') {
      G.train.time -= dt;
      if (G.train.time <= 0) { G.train.time = 0; RA.Core.finishTraining(); }
    }
  }

  function verticalPhysics(ent, dt, isPlayer) {
    var map = G.map, i, pad;
    if (ent.onGround) {
      var sup = RA.Core.supportAt(map, ent.pos.x, ent.pos.z, ent.pos.y + STEP);
      if (sup > ent.pos.y - 0.7 && sup <= ent.pos.y + STEP) {
        ent.pos.y += (sup - ent.pos.y) * Math.min(1, dt * 20);
        if (Math.abs(sup - ent.pos.y) < 0.02) ent.pos.y = sup;
      } else if (sup < ent.pos.y - 0.05) {
        ent.onGround = false;
      }
      if (ent.alive !== false) {
        for (i = 0; i < map.pads.length; i++) {
          pad = map.pads[i];
          var pdx = ent.pos.x - pad.x, pdz = ent.pos.z - pad.z;
          if (pdx * pdx + pdz * pdz < pad.r * pad.r && (ent.padCd || 0) <= 0 && (ent.pos.y || 0) < 1.0) {
            ent.vel.y = pad.power; ent.onGround = false; ent.padCd = 0.4;
            if (isPlayer) { RA.Sfx.play('padWhoosh'); G.ents[0].fovKick = Math.max(G.ents[0].fovKick, 7); addRing(pad.x, 0.2, pad.z, 2.8, hexCol(pad.color), 0.4, 'shock'); RA.Core.questEvent('pad', 1); }
            else addRing(pad.x, 0.2, pad.z, 2.0, hexCol(pad.color), 0.35, 'shock');
            break;
          }
        }
      }
    } else {
      ent.vel.y -= GRAV * ((G.match && G.match.lowGrav) ? 0.45 : 1) * dt; // v19.0 low gravity: 0.45x gravity
      ent.pos.y += ent.vel.y * dt;
      var sup2 = RA.Core.supportAt(map, ent.pos.x, ent.pos.z, ent.pos.y + STEP);
      if (ent.pos.y <= sup2 && ent.vel.y <= 0) {
        ent.pos.y = sup2; ent.vel.y = 0; ent.onGround = true;
      }
    }
    if (!map.voidFall && ent.pos.y < 0) { ent.pos.y = 0; ent.vel.y = 0; ent.onGround = true; } // v8.0 — skycastle lets you fall into the clouds
  }

  /* ============================================================
     WEAPON LOGIC — PLAYER
     ============================================================ */
  function aimDir(yaw, pitch) {
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [Math.sin(yaw) * cp, sp, -Math.cos(yaw) * cp];
  }

  function handleFireInput(dt, p, w) {
    var allowAuto = !!(RA.Core && RA.Core.isAutoFireAllowed && RA.Core.isAutoFireAllowed());
    if (cheatInfAmmo() && !w.melee && !w.grenade && w.mag !== Infinity && p.ammo[w.id] < w.mag) {
      p.ammo[w.id] = w.mag; p.reloading = false; p.autoReloadT = 0;
    }
    var pressed = IN.firePressed, held = IN.fire || (allowAuto && IN.fireAuto);
    if (pressed && w.melee && p.vmSpin > 0) p.vmSpin = 0; // clicking LMB/Fire cancels the spin into a stab
    if (p.pendingBurst > 0) {
      if (p.reloading) { p.pendingBurst = 0; return; }
      if (p.fireCd > 0) return;
      if (p.ammo[w.id] <= 0) { p.pendingBurst = 0; RA.Sfx.play('empty'); p.fireCd = 0.25; if (!p.reloading) startReload(); return; }
      p.pendingBurst--;
      shootGun(p, w, true);
      if (p.pendingBurst <= 0) p.fireCd = w.interval;
      return;
    }
    if (!pressed && !held) return;
    if (G.match && G.match.training && G.train.infiniteAmmo && !w.grenade && !w.melee && p.ammo[w.id] <= 0 && !p.reloading) {
      p.reloading = true; p.reloadT = 0; p.reloadTotal = 0.06; return;
    }
    if (p.fireCd > 0 || p.reloading) return;
    var want = w.auto ? (held || pressed) : (pressed || (allowAuto && IN.fireAuto));
    if (!want) return;
    if (w.grenade) { throwGrenade(p, w); IN.firePressed = false; return; }
    if (w.melee) { doSlash(p, w); IN.firePressed = false; return; }
    if (p.ammo[w.id] <= 0) { RA.Sfx.play('empty'); p.fireCd = 0.25; if (!p.reloading) startReload(); return; }
    if (w.beam) { shootBeam(p, w); IN.firePressed = false; return; }
    if (w.projectile) { fireProjectile(p, w); IN.firePressed = false; return; }
    shootGun(p, w);
    if (w.burst && w.burst > 1) { IN.firePressed = false; }
  }

  function muzzleWorld(p) {
    var d = aimDir(p.yaw, p.pitch);
    var cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    return [p.pos.x + cy * 0.18 + d[0] * 0.55, p.pos.y + p.eyeY - 0.16 + d[1] * 0.55, p.pos.z + sy * 0.18 + d[2] * 0.55];
  }

  function shootGun(p, w, fromBurst) {
    var skin = skinOf(w.id), fx = skinFx(skin);
    if (cheatInfAmmo()) { if (w.mag !== Infinity) p.ammo[w.id] = w.mag; } else p.ammo[w.id]--;
    p.fireCd = (w.burst && w.burst > 1) ? (w.burstGap || 0.06) : w.interval;
    kickViewmodel(p, w);
    addShell(p, w);
    var snK = (G.match && G.match.sniperOne) ? 1.35 : 1;
    p.camKick = Math.min(0.22, p.camKick + w.kick * snK * 1.18);
    p.pitch = clamp(p.pitch + w.recoil * snK * lerp(1, 0.62, p.adsEased), -1.45, 1.45);
    p.recoilYaw += rand(-1, 1) * w.recoil * 0.55 * snK;
    p.shake = Math.min(1.3, p.shake + w.kick * 1.85 * snK);
    RA.Sfx.play(w.sfx);
    if (w.boltT) p.boltSfx = 0.35;

    var mw = muzzleWorld(p);
    if (w.dual) {
      var sideX = (p.dualSide ? 1 : -1) * 0.17;
      mw[0] += Math.cos(p.yaw) * sideX; mw[2] += Math.sin(p.yaw) * sideX;
      p.dualSide = p.dualSide ? 0 : 1;
    }
    var flSize = (w.pellets || 1) > 1 ? 0.55 : (w.scope ? 0.5 : ((w.id === 'rpg' || w.id === 'plasma_rpg') ? 0.55 : (w.flame ? 0.38 : 0.32)));
    addFlash(mw[0], mw[1], mw[2], flSize, fx.muzzle, 0.055);
    if (w.flame) {
      var fdir0 = aimDir(p.yaw, p.pitch);
      for (var fpi = 0; fpi < 3; fpi++) {
        var fa = rand(-0.11, 0.11), fb = rand(-0.08, 0.08);
        addParts(mw[0] + fdir0[0] * 0.4, mw[1] + fdir0[1] * 0.4, mw[2] + fdir0[2] * 0.4, 1, [255, rand(120, 200) | 0, 40], 7, 0.24, 0.08, -1);
      }
    }

    var hsp = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
    var moveMul = 1 + (p.onGround ? 0 : 1.8) + clamp(hsp / 6.3, 0, 1.2) * 0.7;
    var spread = lerp(w.spread, w.adsSpread, p.adsEased) * moveMul;
    if (w.scope && p.adsEased < 0.4) spread = w.spread * 1.6 * moveMul;
    var fwd = aimDir(p.yaw, p.pitch);
    if (G.pvp && RA.PVP && RA.PVP.onLocalShot) { try { RA.PVP.onLocalShot(p, w, 'gun', mw, fwd); } catch (ePvS1) {} }
    var right = [Math.cos(p.yaw), 0, Math.sin(p.yaw)];
    var up = [-Math.sin(p.yaw) * Math.sin(p.pitch), Math.cos(p.pitch), -Math.cos(p.yaw) * Math.sin(p.pitch)];
    var map = G.map, hitAny = false;
    var pellets = w.pellets || 1;
    var projCol = fx.tr, projCore = fx.tr2, sparkCol = fx.spark;

    for (var i = 0; i < pellets; i++) {
      var rr = Math.sqrt(Math.random()) * spread, th = Math.random() * Math.PI * 2;
      var dx = fwd[0] + right[0] * Math.cos(th) * rr + up[0] * Math.sin(th) * rr;
      var dy = fwd[1] + right[1] * Math.cos(th) * rr + up[1] * Math.sin(th) * rr;
      var dz = fwd[2] + right[2] * Math.cos(th) * rr + up[2] * Math.sin(th) * rr;
      var dl = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= dl; dy /= dl; dz /= dl;

      var maxT = w.range;
      var wh = RA.Core.raycastWorld(map, mw[0], mw[1], mw[2], dx, dy, dz, maxT);
      var bestT = wh ? wh.t : maxT;
      var hitEnt = null, hitHead = false, hitTarget = null;
      for (var k = 0; k < G.ents.length; k++) {
        var e = G.ents[k];
        if (!e.alive || e.team === p.team) continue;
        var rh = RA.Core.rayEnt(e, mw[0], mw[1], mw[2], dx, dy, dz);
        if (rh && rh.t < bestT) { bestT = rh.t; hitEnt = e; hitHead = rh.head; hitTarget = null; }
      }
      if (G.match && G.match.training && G.targets) {
        for (var t2 = 0; t2 < G.targets.length; t2++) {
          var tg = G.targets[t2];
          if (!tg.alive) continue;
          var rt = RA.Core.rayTarget(tg, mw[0], mw[1], mw[2], dx, dy, dz);
          if (rt && rt.t < bestT) { bestT = rt.t; hitTarget = tg; hitEnt = null; hitHead = rt.head; }
        }
      }
      var ex = mw[0] + dx * bestT, ey = mw[1] + dy * bestT, ez = mw[2] + dz * bestT;
      addTracer(mw[0], mw[1], mw[2], ex, ey, ez, projCol, 0.085, pellets > 1 ? 1.4 : 2.1, projCore);

      if (hitEnt) {
        hitAny = true;
        var mult = 1;
        if (w.falloff) {
          var f0 = w.falloff[0], f1 = w.falloff[1], fm = w.falloff[2];
          mult = bestT <= f0 ? 1 : (bestT >= f1 ? fm : lerp(1, fm, (bestT - f0) / (f1 - f0)));
        }
        var dmg = w.dmg * mult * (hitHead ? w.headMul : 1);
        FPS.fxHitSpark(ex, ey, ez, hexCol(sparkCol), hitHead);
        addFlash(ex, ey, ez, 0.15, sparkCol, 0.05);
        addImpactRing(ex, ey, ez, hitHead ? '#ffd23f' : (fx.ring || sparkCol), hitHead ? 0.5 : 0.42, 0.2, 0.05);
        RA.Core.damageEnt(hitEnt, dmg, p, hitHead, w.id, ex, ey, ez);
        if (w.burn) RA.Core.applyBurn(hitEnt, p, w.id, w.burn);
        if (w.slow) RA.Core.applySlow(hitEnt, w.slow.mul, w.slow.time);
      } else if (hitTarget) {
        hitAny = true;
        var tmult = 1;
        if (w.falloff) {
          var f02 = w.falloff[0], f12 = w.falloff[1], fm2 = w.falloff[2];
          tmult = bestT <= f02 ? 1 : (bestT >= f12 ? fm2 : lerp(1, fm2, (bestT - f02) / (f12 - f02)));
        }
        FPS.fxHitSpark(ex, ey, ez, hexCol(sparkCol), hitHead);
        addFlash(ex, ey, ez, 0.15, sparkCol, 0.05);
        addImpactRing(ex, ey, ez, hitHead ? '#ffd23f' : (fx.ring || sparkCol), hitHead ? 0.5 : 0.42, 0.2, 0.05);
        FPS.hitTarget(hitTarget, w.dmg * tmult * (hitHead ? w.headMul : 1), hitHead, ex, ey, ez, w.id);
      } else if (wh) {
        FPS.fxHitSpark(ex, ey, ez, hexCol(sparkCol), false);
        addFlash(ex, ey, ez, 0.13, sparkCol, 0.045);
        /* v24.0 — skin-coloured impact ring + lingering surface decal (fixed ring-buffer pool) */
        var wn = boxNormal(wh.box, ex, ey, ez);
        addImpactRing(ex, ey, ez, fx.ring || sparkCol, 0.62 + Math.min(0.45, bestT * 0.02), 0.26, 0.07);
        addFlash(ex, ey, ez, 0.26, fx.decal || sparkCol, 0.07);
        addDecal(ex + wn[0] * 0.012, ey + wn[1] * 0.012, ez + wn[2] * 0.012, wn[0], wn[1], wn[2], fx.decal || fx.ring || sparkCol, fx.tr2 || '#ffffff', 3.4, bestT, fx.shape || 'ring');
      }
    }
    if (G.match && G.match.training) { G.train.shots++; if (hitAny) G.train.hits++; }
    p.shotsFired = (p.shotsFired || 0) + 1;
    if (w.burst && w.burst > 1 && !fromBurst) {
      p.pendingBurst = p.ammo[w.id] > 0 ? (w.burst - 1) : 0;
    }
    if (p.ammo[w.id] <= 0) { p.pendingBurst = 0; p.autoReloadT = 0.28; }
    FPS.updateHotbar();
  }

  function backstabDot(victim, attacker) {
    // dot(toAttackerFromVictim, victimForward): -1 = directly behind, +1 = directly in front
    var fx = Math.sin(victim.yaw), fz = -Math.cos(victim.yaw);
    var dx = attacker.pos.x - victim.pos.x, dz = attacker.pos.z - victim.pos.z;
    var d = Math.sqrt(dx * dx + dz * dz) || 0.001;
    return (fx * dx + fz * dz) / d;
  }
  FPS.backstabDot = backstabDot;
  function backstabbed(victim, attacker) {
    // Generous rear cone (~140° behind the bot's facing): dot < -0.25 (~104.5° off front or more)
    return backstabDot(victim, attacker) < -0.25;
  }
  FPS.backstabbed = backstabbed;
  function doSlash(p, w) {
    var isKnife = w.id === 'knife';
    var heavy = (w.id === 'hammer' || w.id === 'axe' || w.id === 'baseball');
    var skin = skinOf(w.id), fx = skinFx(skin), slSpark = fx.spark;
    p.fireCd = w.interval * 0.9;
    p.vmSlash = 1;
    p.vmSpin = 0; // LMB slash/stab cancels a knife spin flourish
    p.camKick = Math.min(0.22, p.camKick + (heavy ? 0.065 : 0.035));
    p.shake = Math.min(1.2, p.shake + (isKnife ? 0.16 : (heavy ? 0.34 : 0.22)));
    RA.Sfx.play(w.sfx);
    var fwd = aimDir(p.yaw, 0);
    if (G.pvp && RA.PVP && RA.PVP.onLocalShot) { try { RA.PVP.onLocalShot(p, w, 'melee', [p.pos.x, (p.pos.y || 0) + 1.3, p.pos.z], fwd); } catch (ePvS3) {} }
    var lunge = w.lunge || 5.4;
    p.vel.x += fwd[0] * lunge; p.vel.z += fwd[2] * lunge;
    if (p.onGround) p.fovKick = Math.max(p.fovKick, isKnife ? 4 : (heavy ? 7 : 5));
    var hitAny = false;
    for (var k = 0; k < G.ents.length; k++) {
      var e = G.ents[k];
      if (!e.alive || e.team === p.team) continue;
      var dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z;
      var d = Math.sqrt(dx * dx + dz * dz) || 0.001;
      if (d > w.range + 0.45) continue;
      if (e.pos.y - p.pos.y > 2.2 || p.pos.y - e.pos.y > 1.8) continue;
      var ang = Math.acos(clamp((dx * fwd[0] + dz * fwd[2]) / d, -1, 1));
      if (ang > w.arc) continue;
      hitAny = true;
      var back = isKnife && backstabbed(e, p);
      var dmg = back ? (w.backstab || 150) : w.dmg;
      FPS.fxHitSpark(p.pos.x + dx * 0.8, e.pos.y + 1.2, p.pos.z + dz * 0.8, hexCol(back ? '#ffd34d' : slSpark), back);
      addParts(e.pos.x, e.pos.y + 1.2, e.pos.z, back ? 18 : (heavy ? 16 : 10), hexCol(back ? '#ff4d6a' : fx.tr), 6, 0.35, 0.06, 6);
      if (back) {
        RA.Core.showCallout('BACKSTAB!', '칼찌!', 1.6);
        RA.Sfx.play('backstab');
        p.shake = Math.min(1.4, p.shake + 0.5);
        RA.Core.questEvent('backstab', 1);
      }
      RA.Core.damageEnt(e, dmg, p, false, w.id, e.pos.x, e.pos.y + 1.2, e.pos.z, false, !!back);
      if (w.knockback) RA.Core.knockback(e, p.pos.x, p.pos.z, w.knockback);
    }
    if (G.match && G.match.training && G.targets) {
      for (var t = 0; t < G.targets.length; t++) {
        var tg = G.targets[t]; if (!tg.alive) continue;
        var tdx = tg.x - p.pos.x, tdz = tg.z - p.pos.z, td = Math.sqrt(tdx * tdx + tdz * tdz) || 0.001;
        if (td > w.range + 0.6) continue;
        var tang = Math.acos(clamp((tdx * fwd[0] + tdz * fwd[2]) / td, -1, 1));
        if (tang > w.arc) continue;
        hitAny = true;
        FPS.fxHitSpark(tg.x, 1.2, tg.z, hexCol(slSpark), false);
        FPS.hitTarget(tg, w.dmg, false, tg.x, 1.2, tg.z, w.id);
      }
    }
    if (G.match && G.match.training) { G.train.shots++; if (hitAny) G.train.hits++; }
  }

  function throwGrenade(p, w) {
    if (!cheatInfAmmo() && p.grenades <= 0) { RA.Sfx.play('empty'); p.fireCd = 0.25; return; }
    if (w.annihilator) {
      // ☢️ 초토화 — 0.45s warning, then Core.tickAnnihilator wipes every living enemy on the map
      if (!cheatInfAmmo()) p.grenades--; p.fireCd = w.interval; p.vmThrow = 1;
      RA.Sfx.play('throw');
      G.annihilator = { t: w.charge || 0.45, dur: w.charge || 0.45, owner: p, team: p.team };
      RA.Core.showCallout('☢️ 초토화 준비', '0.4초 후 맵 전체 초토화!', 1.0, 's3');
      FPS.updateHotbar();
      return;
    }
    if (cheatInfAmmo()) p.grenades = Math.max(1, p.grenades || 1); else p.grenades--;
    p.fireCd = w.interval; p.vmThrow = 1;
    RA.Sfx.play('throw');
    var fwd = aimDir(p.yaw, p.pitch);
    var cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    var skin = skinOf(w.id);
    G.projectiles.push({
      kind: 'grenade', weapon: w.id, blackhole: !!w.blackhole, fullRadius: !!w.fullRadius,
      x: p.pos.x + cy * 0.25 + fwd[0] * 0.6, y: p.pos.y + p.eyeY - 0.05 + fwd[1] * 0.5, z: p.pos.z + sy * 0.25 + fwd[2] * 0.6,
      vx: fwd[0] * 14.5 + p.vel.x * 0.5, vy: fwd[1] * 14.5 + 3.4 + p.vel.y * 0.3, vz: fwd[2] * 14.5 + p.vel.z * 0.5,
      fuse: w.fuse, owner: p, team: p.team, radius: 0.15, trail: [], color: (w.fxColor || skin.proj || '#9be7ff'), spin: 0
    });
    FPS.updateHotbar();
  }

  FPS.hitTarget = function (tg, dmg, head, x, y, z, wid) {
    var tr = G.train; if (!tr) return;
    // v11.0 training 2.0 — consecutive headshot combo counter + bonus points
    if (head) {
      tr.hsCombo = (tr.hsCombo || 0) + 1;
      if (tr.hsCombo > (tr.hsComboBest || 0)) tr.hsComboBest = tr.hsCombo;
    } else if (dmg > 0) {
      tr.hsCombo = 0;
    }
    var comboBonus = head ? Math.min(80, Math.max(0, (tr.hsCombo || 1) - 1) * 10) : 0;
    var pts = Math.round(dmg) + (head ? 40 + comboBonus : 0);
    tg.hp -= dmg; tg.hitFlash = 1;
    tr.score += pts;
    addNumber(x, y + 0.35, z, '+' + pts + (head ? (' HS' + (tr.hsCombo >= 2 ? ' ×' + tr.hsCombo : '')) : ''), head ? '#FFD34D' : '#ffffff', head);
    RA.Core.showHitmarker(head, false, false, wid);
    var htint = (RA.skinTint ? RA.skinTint(skinOf(wid)) : '');
    RA.Sfx.play(head ? 'hsDing' : 'hitTick', 0.8, htint);
    if (head && tr.hsCombo === 4) { try { RA.Core.showCallout('HEADSHOT COMBO!', '헤드샷 4연속! 보너스 점수 폭발', 1.4, 's3'); } catch (eC) {} }
    if (tg.hp <= 0 && tg.alive) {
      tg.alive = false; tg.respawnT = 1.05; tg.hp = tg.maxHp;
      tr.score += 100;
      addParts(tg.x, 1.2, tg.z, 20, [255, 170, 70], 7, 0.6, 0.08, 8);
      addRing(tg.x, 1.1, tg.z, 1.8, [255, 180, 80], 0.3, 'shock');
      addNumber(tg.x, 1.8, tg.z, 'DESTROY +100', '#FFD34D', true);
      RA.Sfx.play('killChime', 0.8, htint);
    }
  };

  function fireProjectile(p, w) {
    var skin = skinOf(w.id), fx = skinFx(skin);
    if (cheatInfAmmo()) { if (w.mag !== Infinity) p.ammo[w.id] = w.mag; } else p.ammo[w.id]--; // Infinity stays Infinity (bow)
    p.fireCd = w.interval;
    kickViewmodel(p, w);
    p.camKick = Math.min(0.2, p.camKick + (w.kick || 0));
    p.pitch = clamp(p.pitch + (w.recoil || 0) * lerp(1, 0.62, p.adsEased), -1.45, 1.45);
    p.shake = Math.min(1.2, p.shake + (w.kick || 0) * 1.6);
    RA.Sfx.play(w.sfx);
    var mw = muzzleWorld(p);
    var fwd = aimDir(p.yaw, p.pitch);
    var right = [Math.cos(p.yaw), 0, Math.sin(p.yaw)];
    var up = [-Math.sin(p.yaw) * Math.sin(p.pitch), Math.cos(p.pitch), -Math.cos(p.yaw) * Math.sin(p.pitch)];
    var hsp = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
    var moveMul = 1 + (p.onGround ? 0 : 1.2) + clamp(hsp / 6.3, 0, 1.2) * 0.6;
    var spread = lerp(w.spread || 0, w.adsSpread != null ? w.adsSpread : (w.spread || 0), p.adsEased) * moveMul;
    var rr = Math.sqrt(Math.random()) * spread, th = Math.random() * Math.PI * 2;
    var dx = fwd[0] + right[0] * Math.cos(th) * rr + up[0] * Math.sin(th) * rr;
    var dy = fwd[1] + right[1] * Math.cos(th) * rr + up[1] * Math.sin(th) * rr;
    var dz = fwd[2] + right[2] * Math.cos(th) * rr + up[2] * Math.sin(th) * rr;
    var dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    var isRocketKind = (w.projectile === 'rocket' || w.projectile === 'plasma_rpg');
    addFlash(mw[0], mw[1], mw[2], isRocketKind ? 0.55 : ((w.projectile === 'plasma' || w.projectile === 'flare' || w.projectile === 'frost') ? 0.3 : 0.24), fx.muzzle, 0.055);
    var spd = w.projSpeed || 40;
    G.projectiles.push({
      kind: w.projectile, x: mw[0], y: mw[1], z: mw[2],
      vx: dx * spd + p.vel.x * 0.35, vy: dy * spd + (isRocketKind ? 0 : p.vel.y * 0.2), vz: dz * spd + p.vel.z * 0.35,
      owner: p, team: p.team, weapon: w.id, color: (w.fxColor || fx.tr), glow: (w.fxGlow || fx.tr2), trail: [],
      life: w.projLife || 3.0, spin: 0, dmg: w.dmg, headMul: w.headMul || 1, splash: w.splash || 0,
      grav: w.projGrav || 0, radius: isRocketKind ? 0.16 : (w.projectile === 'plasma' ? 0.11 : (w.projectile === 'star' ? 0.13 : 0.07)),
      burn: w.burn || null, slow: w.slow || null, slowRadius: w.slowRadius || 0, burnRadius: w.burnRadius || 0,
      homing: w.homing || 0, homingRange: w.homingRange || 0, homingCone: w.homingCone || 0.9,
      fullRadius: !!w.fullRadius, megaBlast: !!w.megaBlast
    });
    if (G.match && G.match.training) G.train.shots++;
    p.shotsFired = (p.shotsFired || 0) + 1;
    if (p.ammo[w.id] <= 0) p.autoReloadT = 0.28;
    FPS.updateHotbar();
  }

  function shootBeam(p, w) {
    var skin = skinOf(w.id), fx = skinFx(skin);
    if (cheatInfAmmo()) { if (w.mag !== Infinity) p.ammo[w.id] = w.mag; } else p.ammo[w.id]--;
    p.fireCd = w.interval;
    kickViewmodel(p, w);
    p.camKick = Math.min(0.2, p.camKick + (w.kick || 0));
    p.pitch = clamp(p.pitch + (w.recoil || 0) * lerp(1, 0.62, p.adsEased), -1.45, 1.45);
    p.recoilYaw += rand(-1, 1) * (w.recoil || 0) * 0.55;
    p.shake = Math.min(1.2, p.shake + (w.kick || 0) * 1.6);
    RA.Sfx.play(w.sfx);
    var mw = muzzleWorld(p);
    var fwd = aimDir(p.yaw, p.pitch);
    if (G.pvp && RA.PVP && RA.PVP.onLocalShot) { try { RA.PVP.onLocalShot(p, w, 'beam', mw, fwd); } catch (ePvS2) {} }
    var map = G.map;
    var wh = RA.Core.raycastWorld(map, mw[0], mw[1], mw[2], fwd[0], fwd[1], fwd[2], w.range);
    var bestT = wh ? wh.t : w.range;
    var hits = [];
    for (var k = 0; k < G.ents.length; k++) {
      var e = G.ents[k];
      if (!e.alive || e.team === p.team) continue;
      var rh = RA.Core.rayEnt(e, mw[0], mw[1], mw[2], fwd[0], fwd[1], fwd[2]);
      if (rh && rh.t < bestT) hits.push({ ent: e, t: rh.t, head: rh.head });
    }
    if (G.match && G.match.training && G.targets) {
      for (var t2 = 0; t2 < G.targets.length; t2++) {
        var tg = G.targets[t2];
        if (!tg.alive) continue;
        var rt = RA.Core.rayTarget(tg, mw[0], mw[1], mw[2], fwd[0], fwd[1], fwd[2]);
        if (rt && rt.t < bestT) hits.push({ target: tg, t: rt.t, head: rt.head });
      }
    }
    hits.sort(function (a, b) { return a.t - b.t; });
    var pierce = w.pierceFull ? 9999 : (w.pierce || 1);
    var far = bestT, hitAny = hits.length > 0;
    for (var hi = 0; hi < hits.length && hi < pierce; hi++) {
      var h = hits[hi];
      var hx = mw[0] + fwd[0] * h.t, hy = mw[1] + fwd[1] * h.t, hz = mw[2] + fwd[2] * h.t;
      var dmg = w.dmg * (h.head ? w.headMul : 1) * ((w.pierceFull || hi === 0) ? 1 : 0.7);
      FPS.fxHitSpark(hx, hy, hz, hexCol(fx.spark), h.head);
      addFlash(hx, hy, hz, 0.16, fx.spark, 0.05);
      addImpactRing(hx, hy, hz, h.head ? '#ffd23f' : (fx.ring || fx.spark), h.head ? 0.5 : 0.42, 0.2, 0.05);
      if (h.ent) RA.Core.damageEnt(h.ent, dmg, p, h.head, w.id, hx, hy, hz);
      else if (h.target) FPS.hitTarget(h.target, dmg, h.head, hx, hy, hz, w.id);
      far = Math.min(bestT, h.t + 0.6);
    }
    var ex = mw[0] + fwd[0] * far, ey = mw[1] + fwd[1] * far, ez = mw[2] + fwd[2] * far;
    addTracer(mw[0], mw[1], mw[2], ex, ey, ez, fx.tr, 0.24, 4.6, fx.tr2);
    addTracer(mw[0], mw[1], mw[2], ex, ey, ez, fx.tr2, 0.2, 1.8, fx.tr2);
    if (w.lightning) lightningBolt3D(mw[0], mw[1], mw[2], ex, ey, ez, w.fxColor || fx.tr, w.fxGlow || fx.tr2);
    addFlash(mw[0], mw[1], mw[2], 0.5, fx.muzzle, 0.08);
    if (wh && far >= bestT - 0.01) {
      /* v24.0 — beam impact on world: skin impact ring + decal */
      var bn = boxNormal(wh.box, ex, ey, ez);
      addImpactRing(ex, ey, ez, fx.ring || fx.spark, 0.68, 0.26, 0.07);
      addFlash(ex, ey, ez, 0.3, fx.decal || fx.spark, 0.08);
      addDecal(ex + bn[0] * 0.012, ey + bn[1] * 0.012, ez + bn[2] * 0.012, bn[0], bn[1], bn[2], fx.decal || fx.ring || fx.spark, fx.tr2 || '#ffffff', 3.4, bestT, fx.shape || 'ring');
    }
    if (G.match && G.match.training) { G.train.shots++; if (hitAny) G.train.hits++; }
    p.shotsFired = (p.shotsFired || 0) + 1;
    if (p.ammo[w.id] <= 0) p.autoReloadT = 0.28;
    FPS.updateHotbar();
  }

  // v4.2 — jagged lightning tracer for the ⚡ 번개 레일건 (blue + yellow bolts)
  function lightningBolt3D(x1, y1, z1, x2, y2, z2, colA, colB) {
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var ux = dx / len, uy = dy / len, uz = dz / len;
    var px = -uz, pz = ux, pl = Math.sqrt(px * px + pz * pz) || 1; px /= pl; pz /= pl;
    var py = 0.6;
    var segs = 9, amp = Math.min(0.9, len * 0.025 + 0.18);
    var prevX = x1, prevY = y1, prevZ = z1;
    for (var i = 1; i <= segs; i++) {
      var tt = i / segs, jx = 0, jy = 0, jz = 0;
      if (i < segs) {
        var j = amp * (0.35 + Math.random() * 0.65);
        jx = px * j + (Math.random() - 0.5) * j * 0.8;
        jy = py * j + (Math.random() - 0.5) * j * 0.8;
        jz = pz * j + (Math.random() - 0.5) * j * 0.8;
      }
      var nx = x1 + dx * tt + jx, ny = y1 + dy * tt + jy, nz = z1 + dz * tt + jz;
      addTracer(prevX, prevY, prevZ, nx, ny, nz, (i % 2 ? colA : colB), 0.3, i === segs ? 3.2 : 2.2);
      prevX = nx; prevY = ny; prevZ = nz;
    }
    addTracer(x1, y1, z1, x2, y2, z2, colA, 0.22, 1.2);
    for (var f = 0; f < 3; f++) {
      var ft = 0.3 + Math.random() * 0.5, fx0 = x1 + dx * ft, fy0 = y1 + dy * ft, fz0 = z1 + dz * ft;
      var fl = 1.4 + Math.random() * 1.6, sgn = Math.random() < 0.5 ? -1 : 1;
      var fx1 = fx0 + px * fl * sgn + (Math.random() - 0.5) * 1.2, fy1 = fy0 + (Math.random() - 0.3) * 1.4, fz1 = fz0 + pz * fl * sgn + (Math.random() - 0.5) * 1.2;
      addTracer(fx0, fy0, fz0, fx1, fy1, fz1, colB, 0.26, 1.8);
    }
  }

  function explodeRocket(g, x, y, z) {
    var w = RA.WEAPONS[g.weapon] || RA.WEAPONS.rpg;
    var radius = g.splash || w.splash || 5.6;
    var isP = g.kind === 'plasma_rpg';
    if (w.megaBlast) {
      FPS.fxExplosion(x, y, z, radius * 1.2, '#ffb347');
      addRing(x, y + 0.1, z, radius * 1.45, hexCol('#ff7a2e'), 0.75, 'shock');
      addRing(x, y + 0.2, z, radius * 0.9, hexCol('#ffe45c'), 0.5, 'shock');
      addParts(x, y + 0.4, z, 26, [255, 120, 40], 13, 0.95, 0.16, 6);
      addFlash(x, y + 0.6, z, radius * 1.3, '#ffd9a0', 0.22);
    } else {
      FPS.fxExplosion(x, y, z, radius, isP ? '#6ef2ff' : '#ffb347');
      if (isP) addRing(x, y + 0.1, z, radius * 0.8, hexCol('#ff5cf0'), 0.45, 'shock');
    }
    var p = G.ents[0];
    var pd = Math.sqrt((p.pos.x - x) * (p.pos.x - x) + (p.pos.z - z) * (p.pos.z - z) + (p.pos.y + 1 - y) * (p.pos.y + 1 - y));
    RA.Sfx.play('explode', clamp(1 - pd / 50, 0.15, 1));
    if (pd < 30) p.shake = Math.min(1.8, p.shake + (1 - pd / 30) * (w.megaBlast ? 1.9 : 1.6));
    if (pd < radius) p.hurtFlash = Math.max(p.hurtFlash, 0.5);
    var map = G.map;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (!e.alive) continue;
      var dx = e.pos.x - x, dy = (e.pos.y + 1.1) - y, dz = e.pos.z - z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > radius) continue;
      if (e.team === g.team && !e.isPlayer) continue;
      var mult = w.fullRadius ? 1 : Math.max(0.14, 1 - Math.pow(d / radius, 1.25));
      if (d > 0.4 && !w.fullRadius && RA.Core.raycastWorld(map, x, y + 0.25, z, dx / d, dy / d, dz / d, d)) mult *= 0.35;
      if (e.isPlayer) mult *= 0.42;
      RA.Core.damageEnt(e, g.dmg * mult, g.owner, false, g.weapon, e.pos.x, e.pos.y + 1.1, e.pos.z, true);
    }
    if (G.match && G.match.training && G.targets) {
      for (var t = 0; t < G.targets.length; t++) {
        var tg = G.targets[t];
        if (!tg.alive) continue;
        var tdx = tg.x - x, tdz = tg.z - z, td = Math.sqrt(tdx * tdx + tdz * tdz + (1.15 - y) * (1.15 - y));
        if (td > radius) continue;
        var tMult = w.fullRadius ? 1 : Math.max(0.2, 1 - td / radius);
        FPS.hitTarget(tg, 170 * tMult * (w.megaBlast ? 1.6 : 1), false, tg.x, 1.3, tg.z);
      }
    }
  }

  function projectileStatus(g, hx, hy, hz, hitEnt) {
    if (hitEnt) {
      if (g.burn) RA.Core.applyBurn(hitEnt, g.owner, g.weapon, g.burn);
      if (g.slow) RA.Core.applySlow(hitEnt, g.slow.mul, g.slow.time);
    }
    var rad = g.slowRadius || g.burnRadius || 0;
    if (rad > 0 && g.owner && G.ents) {
      for (var i = 0; i < G.ents.length; i++) {
        var e = G.ents[i]; if (!e.alive || e.team === g.team || e === hitEnt) continue;
        var d = Math.sqrt((e.pos.x - hx) * (e.pos.x - hx) + (e.pos.z - hz) * (e.pos.z - hz));
        if (d <= rad) {
          if (g.slow) RA.Core.applySlow(e, g.slow.mul, g.slow.time);
          if (g.burn) RA.Core.applyBurn(e, g.owner, g.weapon, g.burn);
        }
      }
      addRing(hx, 0.3, hz, rad, hexCol(g.color || '#8fe8ff'), 0.4, 'shock');
      addParts(hx, 0.4, hz, 16, hexCol(g.color || '#8fe8ff'), 5, 0.5, 0.07, 3);
    }
  }

  /* ============================================================
     GRENADE PROJECTILES
     ============================================================ */
  function updateProjectiles(dt) {
    var map = G.map, ps = G.projectiles;
    for (var i = ps.length - 1; i >= 0; i--) {
      var g = ps[i];
      if (g.kind === 'grenade') {
        g.fuse -= dt; g.spin += dt * 9;
        g.vy -= GRAV * dt;
        var steps = 2, sdt = dt / steps;
        for (var s = 0; s < steps; s++) {
          var nx = g.x + g.vx * sdt, ny = g.y + g.vy * sdt, nz = g.z + g.vz * sdt;
          if (RA.Core.pointSolid(map, nx, g.y, g.z, g.radius)) { g.vx = -g.vx * 0.42; g.vz *= 0.86; nx = g.x; }
          if (RA.Core.pointSolid(map, nx, g.y, nz, g.radius)) { g.vz = -g.vz * 0.42; g.vx *= 0.86; nz = g.z; }
          if (ny < g.radius) { ny = g.radius; g.vy = -g.vy * 0.42; g.vx *= 0.72; g.vz *= 0.72; if (Math.abs(g.vy) < 1.0) g.vy = 0; }
          else if (RA.Core.pointSolid(map, nx, ny, nz, g.radius)) {
            if (g.vy < 0) { g.vy = -g.vy * 0.38; g.vx *= 0.8; g.vz *= 0.8; ny = g.y; if (Math.abs(g.vy) < 1.0) g.vy = 0; }
            else { g.vy = 0; ny = g.y; }
          }
          g.x = nx; g.y = ny; g.z = nz;
        }
        g.trail.push({ x: g.x, y: g.y, z: g.z });
        if (g.trail.length > 12) g.trail.shift();
        if (g.fuse <= 0) {
          if (g.blackhole) {
            var bhw = RA.WEAPONS[g.weapon] || RA.WEAPONS.op_blackhole_grenade;
            g.kind = 'blackhole'; g.t = 0; g.dur = bhw.pullDur || 0.85; g.pullR = bhw.pullRadius || 9; g.orbit = 0;
            g.vx = 0; g.vy = 0; g.vz = 0;
            addRing(g.x, g.y, g.z, 2.2, hexCol('#b26bff'), 0.45, 'shock');
            RA.Sfx.play('explode', 0.35);
          } else { explodeGrenade(g); ps.splice(i, 1); }
          if (g.kind === 'blackhole') continue;
        }
        continue;
      }
      if (g.kind === 'blackhole') {
        // 🌀 블랙홀 수류탄 — 0.85s purple vortex that pulls nearby enemies inward, then 200 dmg blast
        var bw = RA.WEAPONS[g.weapon] || RA.WEAPONS.op_blackhole_grenade;
        g.t += dt; g.orbit += dt * 12;
        var cxB = g.x, cyB = g.y + 0.15, czB = g.z;
        for (var bk = 0; bk < G.ents.length; bk++) {
          var be = G.ents[bk];
          if (!be.alive || be.team === g.team) continue; // enemies only (allies & player untouched)
          var bdx = cxB - be.pos.x, bdz = czB - be.pos.z, bd = Math.sqrt(bdx * bdx + bdz * bdz);
          if (bd > g.pullR || bd < 0.55) continue;
          var pullSp = Math.min(bd - 0.45, (9 + 18 * (g.t / g.dur)) * dt);
          RA.Core.moveXZ(G.map, be.pos, (bdx / (bd || 1)) * pullSp, (bdz / (bd || 1)) * pullSp, 0.42, 1.7, be.pos.y, 0.55);
          if (Math.random() < 0.35) addParts(be.pos.x, be.pos.y + 1.1, be.pos.z, 1, [178, 107, 255], 2.5, 0.3, 0.06, -6);
        }
        // swirling purple vortex particles around the core
        var ox0 = Math.cos(g.orbit) * 1.2, oz0 = Math.sin(g.orbit) * 1.2;
        addParts(cxB + ox0, cyB + rand(-0.4, 0.8), czB + oz0, 2, [178, 107, 255], 1.4, 0.28, 0.09, -8);
        addParts(cxB - ox0 * 0.6, cyB + rand(0.1, 1.0), czB - oz0 * 0.6, 1, [226, 198, 255], 1.2, 0.24, 0.06, -8);
        if (g.t >= g.dur) { explodeBlackhole(g); ps.splice(i, 1); }
        continue;
      }
      // ---- rocket (rpg) & arrow (bow) & plasma/bolt projectiles ----
      g.life -= dt; g.spin += dt * 14;
      if (g.grav) g.vy -= g.grav * dt;
      // v4.2 — gentle homing (플라즈마 권총): steers toward an enemy near the aim line
      if (g.homing > 0) {
        var spdH = Math.sqrt(g.vx * g.vx + g.vy * g.vy + g.vz * g.vz) || 1;
        var bestE = null, bestD = g.homingRange || 30, cone = g.homingCone || 0.9;
        for (var hk = 0; hk < G.ents.length; hk++) {
          var he = G.ents[hk];
          if (!he.alive || he.team === g.team) continue;
          var tdxH = he.pos.x - g.x, tdyH = (he.pos.y + 1.15) - g.y, tdzH = he.pos.z - g.z;
          var tdH = Math.sqrt(tdxH * tdxH + tdyH * tdyH + tdzH * tdzH) || 0.001;
          if (tdH > bestD || tdH < 1.2) continue;
          var dotH = (g.vx * tdxH + g.vy * tdyH + g.vz * tdzH) / (spdH * tdH);
          if (dotH < cone) continue;
          bestD = tdH; bestE = he;
        }
        if (bestE) {
          var hdx = bestE.pos.x - g.x, hdy = (bestE.pos.y + 1.15) - g.y, hdz = bestE.pos.z - g.z;
          var hl = Math.sqrt(hdx * hdx + hdy * hdy + hdz * hdz) || 1;
          var kH = Math.min(1, g.homing * dt);
          g.vx += (hdx / hl * spdH - g.vx) * kH; g.vy += (hdy / hl * spdH - g.vy) * kH; g.vz += (hdz / hl * spdH - g.vz) * kH;
          var nH = Math.sqrt(g.vx * g.vx + g.vy * g.vy + g.vz * g.vz) || 1;
          g.vx = g.vx / nH * spdH; g.vy = g.vy / nH * spdH; g.vz = g.vz / nH * spdH;
        }
      }
      var spd = Math.sqrt(g.vx * g.vx + g.vy * g.vy + g.vz * g.vz) || 1;
      var sub = Math.max(1, Math.ceil(spd * dt / 0.7));
      var sdt2 = dt / sub, dead = false;
      for (var st = 0; st < sub && !dead; st++) {
        var sx = g.vx * sdt2, sy = g.vy * sdt2, sz = g.vz * sdt2;
        var seg = Math.sqrt(sx * sx + sy * sy + sz * sz) || 0.0001;
        var ux = sx / seg, uy = sy / seg, uz = sz / seg;
        var wh = RA.Core.raycastWorld(map, g.x, g.y, g.z, ux, uy, uz, seg);
        var bestT = wh ? wh.t : seg + 1, hitEnt = null, hitHead = false, hitTarget = null;
        for (var k = 0; k < G.ents.length; k++) {
          var e = G.ents[k];
          if (e === g.owner || !e.alive || e.team === g.team) continue;
          var rh = RA.Core.rayEnt(e, g.x, g.y, g.z, ux, uy, uz);
          if (rh && rh.t < bestT) { bestT = rh.t; hitEnt = e; hitHead = rh.head; hitTarget = null; }
        }
        if (G.match && G.match.training && G.targets) {
          for (var t2 = 0; t2 < G.targets.length; t2++) {
            var tg = G.targets[t2]; if (!tg.alive) continue;
            var rt = RA.Core.rayTarget(tg, g.x, g.y, g.z, ux, uy, uz);
            if (rt && rt.t < bestT) { bestT = rt.t; hitTarget = tg; hitEnt = null; hitHead = rt.head; }
          }
        }
        if (bestT <= seg) {
          var hx = g.x + ux * bestT, hy = g.y + uy * bestT, hz = g.z + uz * bestT;
          if (g.kind === 'rocket' || g.kind === 'plasma_rpg') {
            explodeRocket(g, hx, hy, hz);
          } else {
            if (hitEnt) {
              FPS.fxHitSpark(hx, hy, hz, hexCol(g.color), hitHead);
              RA.Core.damageEnt(hitEnt, g.dmg * (hitHead ? g.headMul : 1), g.owner, hitHead, g.weapon, hx, hy, hz);
            } else if (hitTarget) {
              FPS.fxHitSpark(hx, hy, hz, hexCol('#ffb347'), hitHead);
              FPS.hitTarget(hitTarget, g.dmg * (hitHead ? g.headMul : 1), hitHead, hx, hy, hz);
              if (G.match && G.match.training) G.train.hits++;
            } else {
              FPS.fxHitSpark(hx, hy, hz, hexCol('#cfd8e3'), false);
            }
            projectileStatus(g, hx, hy, hz, hitEnt);
            RA.Sfx.play('hit', 0.45);
          }
          dead = true; break;
        }
        g.x += sx; g.y += sy; g.z += sz;
        if (g.y < 0.08) {
          g.y = 0.08;
          if (g.kind === 'rocket' || g.kind === 'plasma_rpg') explodeRocket(g, g.x, g.y, g.z);
          else { FPS.fxHitSpark(g.x, g.y, g.z, hexCol('#cfd8e3'), false); projectileStatus(g, g.x, g.y, g.z, null); }
          dead = true; break;
        }
      }
      g.trail.push({ x: g.x, y: g.y, z: g.z });
      var trailMax = (g.kind === 'rocket' || g.kind === 'plasma_rpg') ? 16 : (g.kind === 'plasma' ? 9 : 6);
      if (g.trail.length > trailMax) g.trail.shift();
      if (g.kind === 'rocket') addParts(g.x, g.y, g.z, 1, [150, 150, 165], 0.9, 0.5, 0.16, -1.5);
      else if (g.kind === 'plasma_rpg') addParts(g.x, g.y, g.z, 1, [110, 240, 255], 0.8, 0.4, 0.2, -1.2);
      if (dead || g.life <= 0) { if (!dead && (g.kind === 'rocket' || g.kind === 'plasma_rpg')) explodeRocket(g, g.x, g.y, g.z); ps.splice(i, 1); }
    }
  }

  function explodeGrenade(g) {
    var w = RA.WEAPONS[g.weapon] || RA.WEAPONS.grenade, map = G.map;
    FPS.fxExplosion(g.x, g.y, g.z, w.radius, w.fxColor || '#ffb347');
    var p = G.ents[0];
    var pd = Math.sqrt((p.pos.x - g.x) * (p.pos.x - g.x) + (p.pos.z - g.z) * (p.pos.z - g.z) + (p.pos.y + 1 - g.y) * (p.pos.y + 1 - g.y));
    RA.Sfx.play('explode', clamp(1 - pd / 50, 0.15, 1));
    if (pd < 30) p.shake = Math.min(1.8, p.shake + (1 - pd / 30) * 1.5);
    if (pd < w.radius) p.hurtFlash = Math.max(p.hurtFlash, 0.5);
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive) continue;
      var dx = e.pos.x - g.x, dy = (e.pos.y + 1.1) - g.y, dz = e.pos.z - g.z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > w.radius) continue;
      if (e.team === g.team && !e.isPlayer) continue;
      var mult = w.fullRadius ? 1 : Math.max(0.12, 1 - Math.pow(d / w.radius, 1.25));
      if (d > 0.4 && !w.fullRadius && RA.Core.raycastWorld(map, g.x, g.y + 0.25, g.z, dx / (d || 1), (e.pos.y + 1.0 - g.y) / (d || 1), dz / (d || 1), d)) mult *= 0.3;
      if (e.isPlayer) mult *= 0.42;
      RA.Core.damageEnt(e, w.dmg * mult, g.owner, false, w.id || 'grenade', e.pos.x, e.pos.y + 1.1, e.pos.z, true);
    }
    if (G.match && G.match.training && G.targets) {
      for (var t = 0; t < G.targets.length; t++) {
        var tg = G.targets[t]; if (!tg.alive) continue;
        var tdx = tg.x - g.x, tdz = tg.z - g.z, td = Math.sqrt(tdx * tdx + tdz * tdz + (1.15 - g.y) * (1.15 - g.y));
        if (td > w.radius) continue;
        FPS.hitTarget(tg, 160 * Math.max(0.2, 1 - td / w.radius), false, tg.x, 1.3, tg.z);
      }
    }
  }

  // 🌀 블랙홀 수류탄 — 200 dmg full-radius purple implosion (enemies only; player/allies safe)
  function explodeBlackhole(g) {
    var w = RA.WEAPONS[g.weapon] || RA.WEAPONS.op_blackhole_grenade;
    var rad = w.radius || 7.5;
    FPS.fxExplosion(g.x, g.y, g.z, rad, '#b26bff');
    addRing(g.x, g.y + 0.2, g.z, rad * 1.15, hexCol('#e2c6ff'), 0.7, 'shock');
    addRing(g.x, g.y + 0.1, g.z, rad * 0.7, hexCol('#8b5cff'), 0.45, 'shock');
    addParts(g.x, g.y + 0.6, g.z, 30, [178, 107, 255], 10, 0.8, 0.14, 4);
    addFlash(g.x, g.y + 0.5, g.z, rad * 1.1, '#e2c6ff', 0.2);
    var p = G.ents[0];
    var pd = Math.sqrt((p.pos.x - g.x) * (p.pos.x - g.x) + (p.pos.z - g.z) * (p.pos.z - g.z));
    RA.Sfx.play('explode', clamp(1 - pd / 55, 0.15, 1));
    if (pd < 34) p.shake = Math.min(1.9, p.shake + (1 - pd / 34) * 1.7);
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive || e.team === g.team) continue; // enemies only
      var dx = e.pos.x - g.x, dy = (e.pos.y + 1.1) - g.y, dz = e.pos.z - g.z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > rad) continue;
      RA.Core.damageEnt(e, w.dmg || 200, g.owner, false, w.id || 'op_blackhole_grenade', e.pos.x, e.pos.y + 1.1, e.pos.z, true);
    }
    if (G.match && G.match.training && G.targets) {
      for (var t = 0; t < G.targets.length; t++) {
        var tg = G.targets[t]; if (!tg.alive) continue;
        var tdx = tg.x - g.x, tdz = tg.z - g.z, td = Math.sqrt(tdx * tdx + tdz * tdz + (1.15 - g.y) * (1.15 - g.y));
        if (td > rad) continue;
        FPS.hitTarget(tg, 9999, false, tg.x, 1.3, tg.z);
      }
    }
  }

  /* ============================================================
     BOTS — AI + COMBAT + PHYSICS
     ============================================================ */
  function botMuzzle(e) {
    var S = e.boss ? 2.4 : 1;
    var fx = Math.sin(e.yaw), fz = -Math.cos(e.yaw), cx = Math.cos(e.yaw), sx = Math.sin(e.yaw);
    return [e.pos.x + (fx * 0.72 + cx * 0.28) * S, e.pos.y + 1.22 * S, e.pos.z + (fz * 0.72 + sx * 0.28) * S];
  }
  function botEye(e) { return [e.pos.x, e.pos.y + 1.58 * (e.boss ? 2.4 : 1), e.pos.z]; }

  function initBotAI(e) {
    e.ai = {
      thinkT: Math.random() * 0.2, path: null, pathIdx: 0, pathT: 0, strafeDir: Math.random() < 0.5 ? 1 : -1, strafeT: rand(0.5, 1.4),
      reactT: 0, los: false, losT: 0, fireCd: rand(0.5, 1.3), burstLeft: 0, burstCd: 0, dashCd: 0, jumpCd: rand(1, 3), dashT: 0,
      padTarget: null, stuckT: 0, lx: e.pos.x, lz: e.pos.z, aimYaw: e.yaw, aimPitch: 0, moving: 0, walkPhase: Math.random() * 6, wx: e.pos.x, wz: e.pos.z,
      target: null, strafeMove: 0, velX: 0, velZ: 0, sniperAim: 0, mvx: 0, mvz: 0, knockT: 0, knockX: 0, knockZ: 0,
      bossDashT: rand(4.0, 6.0), bossBarrageT: rand(3.0, 4.5), bossWarnT: 0, bossChargeT: 0, bossChargeX: 0, bossChargeZ: 0,
      bossHitDone: false, bossBarrageLeft: 0, bossRingT: 0
    };
    e.padCd = 0;
  }

  function chooseBotTarget(e) {
    var best = null, bestD = 1e9, map = G.map, eye = botEye(e);
    for (var i = 0; i < G.ents.length; i++) {
      var o = G.ents[i];
      if (!o.alive || o.team === e.team) continue;
      var d = Math.sqrt((o.pos.x - e.pos.x) * (o.pos.x - e.pos.x) + (o.pos.z - e.pos.z) * (o.pos.z - e.pos.z)) + Math.random() * 2;
      if (d < bestD) { bestD = d; best = o; }
    }
    if (!best) return null;
    var los = RA.Core.hasLOS(map, eye[0], eye[1], eye[2], best.pos.x, best.pos.y + 1.2, best.pos.z) ||
      RA.Core.hasLOS(map, eye[0], eye[1], eye[2], best.pos.x, best.pos.y + 1.72, best.pos.z);
    return { ent: best, los: los, dist: bestD };
  }

  function updateBots(dt) {
    var map = G.map, diff = RA.DIFFS[G.match.diff];
    var playing = G.state === 'playing';
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (e.isRemote) continue; // v5.1 — real-time PvP remote players / mirrored bots are driven by network interpolation
      if (!e.alive) continue;
      if (!e.ai) initBotAI(e);
      var ai = e.ai;
      e.padCd = Math.max(0, (e.padCd || 0) - dt);
      e.hitFlash = Math.max(0, (e.hitFlash || 0) - dt * 2.5);
      if (!playing) { ai.velX = 0; ai.velZ = 0; verticalPhysics(e, dt, false); continue; }
      var w = BOTW[e.botWeapon] || BOTW.ar;
      ai.thinkT -= dt; ai.losT -= dt; ai.strafeT -= dt;
      ai.dashCd = Math.max(0, ai.dashCd - dt); ai.jumpCd = Math.max(0, ai.jumpCd - dt);
      ai.fireCd = Math.max(0, ai.fireCd - dt); ai.burstCd = Math.max(0, ai.burstCd - dt);
      if (ai.reactT > 0) ai.reactT -= dt;
      if (ai.alertT > 0) ai.alertT -= dt;

      if (ai.thinkT <= 0 || !ai.target || !ai.target.alive) {
        ai.thinkT = rand(0.18, 0.3);
        var res = chooseBotTarget(e);
        if (res) {
          var wasSeeing = ai.los && ai.target === res.ent;
          ai.target = res.ent; ai.los = res.los;
          if (res.los && !wasSeeing) ai.reactT = diff.react * rand(0.8, 1.3);
        } else { ai.target = null; ai.los = false; }
      }
      if (ai.target && ai.target.alive && ai.losT <= 0) {
        ai.losT = 0.12;
        var eye = botEye(e);
        var losNow = RA.Core.hasLOS(map, eye[0], eye[1], eye[2], ai.target.pos.x, ai.target.pos.y + 1.2, ai.target.pos.z) ||
          RA.Core.hasLOS(map, eye[0], eye[1], eye[2], ai.target.pos.x, ai.target.pos.y + 1.72, ai.target.pos.z);
        if (losNow && !ai.los) ai.reactT = diff.react * rand(0.8, 1.3);
        ai.los = losNow;
      }

      var isBoss = !!e.boss, bossCharging = false, bossLocked = false;
      var mvx = 0, mvz = 0, speed = (isBoss ? 3.6 : 5.6) * diff.speed * (e.slowT > 0 ? (e.slowMul || 1) : 1) * ((G.match && G.match.turbo) ? 1.35 : 1);
      var tgt = ai.target;
      // ---- v5.0 — MEGA BOSS patterns: telegraph ring + charge, rapid barrage ----
      if (isBoss) {
        if (ai.bossDashT == null) ai.bossDashT = rand(4.0, 6.0);
        if (ai.bossBarrageT == null) ai.bossBarrageT = rand(3.0, 4.5);
        if (ai.bossChargeT > 0) {
          bossCharging = true; bossLocked = true;
          ai.bossChargeT -= dt;
          ai.velX = ai.bossChargeX; ai.velZ = ai.bossChargeZ;
          var bp0 = G.ents[0];
          if (bp0 && bp0.alive && !ai.bossHitDone) {
            var bdx0 = bp0.pos.x - e.pos.x, bdz0 = bp0.pos.z - e.pos.z, bd0 = Math.sqrt(bdx0 * bdx0 + bdz0 * bdz0);
            if (bd0 < 3.8) {
              ai.bossHitDone = true;
              RA.Core.damageEnt(bp0, 46, e, false, 'boss_charge', bp0.pos.x, bp0.pos.y + 1.2, bp0.pos.z);
              RA.Sfx.play('explode', 0.65);
              addRing(e.pos.x, 0.4, e.pos.z, 4.6, hexCol('#ff4655'), 0.4, 'shock');
              addParts(e.pos.x, 1.2, e.pos.z, 18, [255, 90, 60], 8, 0.5, 0.1, 7);
            }
          }
          if (ai.bossChargeT <= 0) { ai.bossChargeT = 0; ai.bossHitDone = false; ai.velX *= 0.15; ai.velZ *= 0.15; }
        } else if (ai.bossWarnT > 0) {
          bossLocked = true;
          ai.bossWarnT -= dt;
          ai.bossRingT = (ai.bossRingT || 0) - dt;
          if (ai.bossRingT <= 0) { ai.bossRingT = 0.15; addRing(e.pos.x, 0.12, e.pos.z, 5.6, hexCol('#ff4655'), 0.4, 'shock'); }
          if (ai.bossWarnT <= 0) {
            var bp1 = G.ents[0];
            var cdx = (bp1 && bp1.alive) ? (bp1.pos.x - e.pos.x) : Math.sin(e.yaw);
            var cdz = (bp1 && bp1.alive) ? (bp1.pos.z - e.pos.z) : -Math.cos(e.yaw);
            var cl = Math.sqrt(cdx * cdx + cdz * cdz) || 1;
            ai.bossChargeX = cdx / cl * 15.5 * diff.speed; ai.bossChargeZ = cdz / cl * 15.5 * diff.speed;
            ai.bossChargeT = 0.9; ai.bossHitDone = false;
            RA.Sfx.play('bossCharge', 0.9);
          }
        } else {
          ai.bossDashT -= dt; ai.bossBarrageT -= dt;
          if (ai.bossBarrageLeft > 0) ai.bossBarrageLeft -= dt;
          if (ai.bossBarrageLeft <= 0 && ai.bossBarrageT <= 0 && tgt && tgt.alive) {
            ai.bossBarrageT = rand(5.5, 7.5);
            ai.bossBarrageLeft = 1.8;
            RA.Core.showCallout('⚡ 연사 포격', '메가 보스가 연속 사격을 시작합니다!', 1.3, 's3');
            RA.Sfx.play('bossBarrage', 0.9);
          }
          if (ai.bossDashT <= 0 && tgt && tgt.alive) {
            ai.bossDashT = rand(6.0, 8.5);
            ai.bossWarnT = 1.15; ai.bossRingT = 0;
            RA.Core.showCallout('⚠️ 돌진 예고', '메가 보스가 돌진합니다! 옆으로 피하세요!', 1.25, 's4');
            RA.Sfx.play('bossWarn', 1);
            addRing(e.pos.x, 0.12, e.pos.z, 5.6, hexCol('#ff4655'), 0.45, 'shock');
          }
        }
        if (ai.bossBarrageLeft > 0) w = BOTW.boss_barrage;
      }
      if (tgt && tgt.alive && !bossLocked) {
        var dx = tgt.pos.x - e.pos.x, dz = tgt.pos.z - e.pos.z;
        var dist = Math.sqrt(dx * dx + dz * dz) || 0.001;
        var nx = dx / dist, nz = dz / dist;
        var desiredYaw = Math.atan2(dx, -dz);
        var desiredPitch = Math.atan2((tgt.pos.y + 1.25) - (e.pos.y + 1.55), dist);
        var turnRate = clamp(8.5 - diff.react * 7.5, 3.0, 9.0);
        // Rear blind spot: if the target is sneaking up from behind at close range, the bot
        // needs a moment to notice — its back stays exposed so knife backstabs work.
        var fwdX0 = Math.sin(e.yaw), fwdZ0 = -Math.cos(e.yaw);
        var behindClose = (nx * fwdX0 + nz * fwdZ0) < -0.25 && dist < 6.5 && !(ai.alertT > 0);
        if (behindClose) ai.rearT = (ai.rearT || 0) + dt; else ai.rearT = 0;
        var unaware = behindClose && (ai.rearT || 0) < 1.8;
        if (unaware) {
          mvx = fwdX0 * 0.25; mvz = fwdZ0 * 0.25;
          ai.aimPitch *= (1 - dt * 4); e.pitch = ai.aimPitch;
        } else {
        ai.aimYaw += angDiff(desiredYaw, ai.aimYaw) * Math.min(1, dt * turnRate);
        ai.aimPitch += (desiredPitch - ai.aimPitch) * Math.min(1, dt * 6);
        e.yaw = ai.aimYaw; e.pitch = ai.aimPitch;

        if (ai.los) {
          if (ai.strafeT <= 0) { ai.strafeT = rand(0.45, 1.15); if (Math.random() < 0.55 + diff.strafe * 0.3) ai.strafeDir *= -1; }
          var pref = w.pref, adv = 0;
          if (dist > pref[1]) adv = 1; else if (dist < pref[0]) adv = -1;
          var strafeAmt = 0.7 + diff.strafe * 0.5;
          var px2 = -nz * ai.strafeDir, pz2 = nx * ai.strafeDir;
          mvx = nx * adv * 0.9 + px2 * strafeAmt;
          mvz = nz * adv * 0.9 + pz2 * strafeAmt;
          if (ai.jumpCd <= 0 && Math.random() < 0.25 * diff.strafe) { if (e.onGround) { e.vel.y = 6.8 * ((G.match && G.match.lowGrav) ? 1.3 : 1); e.onGround = false; } ai.jumpCd = rand(1.6, 3.4); }
          if (ai.dashCd <= 0 && Math.random() < 0.22 * diff.dash) {
            var ddx = px2 + nx * adv * 0.4, ddz = pz2 + nz * adv * 0.4;
            var dl = Math.sqrt(ddx * ddx + ddz * ddz) || 1;
            ai.dashT = 0.16; ai.dashCd = rand(2.2, 4.2); ai.dashX = ddx / dl * 13; ai.dashZ = ddz / dl * 13;
          }
          var aimErrNow = Math.abs(angDiff(desiredYaw, ai.aimYaw));
          if (ai.reactT <= 0 && aimErrNow < 0.22 && ai.fireCd <= 0 && ai.burstCd <= 0 && dist <= w.range) botAttack(e, tgt, w, diff);
        } else {
          ai.pathT -= dt;
          if (!ai.path || ai.pathT <= 0) { ai.pathT = rand(0.55, 0.9); planBotPath(e, tgt, diff); }
          followPath(e, ai);
          mvx = ai.mvx; mvz = ai.mvz;
          if (ai.path && ai.pathIdx < ai.path.length) {
            var wp = ai.path[ai.pathIdx];
            if (wp) { var wy = Math.atan2(wp.x - e.pos.x, -(wp.z - e.pos.z)); ai.aimYaw += angDiff(wy, ai.aimYaw) * Math.min(1, dt * 5); e.yaw = ai.aimYaw; ai.aimPitch *= (1 - dt * 4); e.pitch = ai.aimPitch; }
          }
        }
        }
      } else if (bossLocked) {
        mvx = 0; mvz = 0;
      } else {
        mvx = -e.pos.x * 0.02 + (e.team === 0 ? 1 : -1) * 0.3; mvz = -e.pos.z * 0.02;
      }

      if (ai.knockT > 0) {
        ai.knockT -= dt;
        var kkKn = Math.max(0, ai.knockT) / 0.26;
        ai.velX = ai.knockX * kkKn; ai.velZ = ai.knockZ * kkKn;
      } else if (ai.dashT > 0) {
        ai.dashT -= dt; ai.velX = ai.dashX; ai.velZ = ai.dashZ;
      } else if (bossCharging) {
        // charge velocity was set by the boss pattern above
      } else if (bossLocked) {
        ai.velX = 0; ai.velZ = 0;
      } else {
        for (var j = 1; j < G.ents.length; j++) {
          var o = G.ents[j]; if (o === e || !o.alive) continue;
          var sx = e.pos.x - o.pos.x, sz = e.pos.z - o.pos.z, sd = Math.sqrt(sx * sx + sz * sz);
          if (sd < 1.3 && sd > 0.001) { mvx += sx / sd * 0.8; mvz += sz / sd * 0.8; }
        }
        var ml = Math.sqrt(mvx * mvx + mvz * mvz);
        if (ml > 1) { mvx /= ml; mvz /= ml; }
        var k = 1 - Math.exp(-dt * 9);
        ai.velX += (mvx * speed - ai.velX) * k;
        ai.velZ += (mvz * speed - ai.velZ) * k;
      }

      ai.stuckT += dt;
      if (ai.stuckT > 0.7) {
        var moved = Math.sqrt((e.pos.x - ai.lx) * (e.pos.x - ai.lx) + (e.pos.z - ai.lz) * (e.pos.z - ai.lz));
        if (moved < 0.25 && (Math.abs(mvx) + Math.abs(mvz) > 0.2)) {
          ai.strafeDir *= -1; ai.path = null; ai.pathT = 0;
          if (e.onGround && Math.random() < 0.5) { e.vel.y = 6.5 * ((G.match && G.match.lowGrav) ? 1.3 : 1); e.onGround = false; }
        }
        ai.lx = e.pos.x; ai.lz = e.pos.z; ai.stuckT = 0;
      }

      RA.Core.moveXZ(map, e.pos, ai.velX * dt, ai.velZ * dt, 0.4, PH, e.pos.y, STEP);
      verticalPhysics(e, dt, false);
      var sp = Math.sqrt(ai.velX * ai.velX + ai.velZ * ai.velZ);
      ai.moving = sp;
      // v14.0 — bot stride phase advances by distance actually covered ÷ stride length (matches Avatar3D.pushFigure's R6 rig)
      var md2 = Math.sqrt((e.pos.x - ai.wx) * (e.pos.x - ai.wx) + (e.pos.z - ai.wz) * (e.pos.z - ai.wz));
      if (md2 > 2.5) md2 = 0;
      if (md2 > 0.0005) ai.walkPhase += md2 * (RA.Avatar3D && RA.Avatar3D.cycleRate ? RA.Avatar3D.cycleRate(clamp(sp / 4.2, 0, 1)) : 3.4);
      ai.wx = e.pos.x; ai.wz = e.pos.z;
      e.revealT = Math.max(0, (e.revealT || 0) - dt);
    }
  }

  function planBotPath(e, tgt, diff) {
    var map = G.map, ai = e.ai;
    var tx = tgt.pos.x, tz = tgt.pos.z;
    if (diff.pad > 0 && Math.random() < diff.pad * 0.55) {
      var bestPad = null, bd = 8;
      for (var i = 0; i < map.pads.length; i++) {
        var pad = map.pads[i];
        var d1 = Math.sqrt((pad.x - e.pos.x) * (pad.x - e.pos.x) + (pad.z - e.pos.z) * (pad.z - e.pos.z));
        if (d1 > 2.5 && d1 < bd) { bd = d1; bestPad = pad; }
      }
      if (bestPad) { tx = bestPad.x; tz = bestPad.z; }
    }
    var path = RA.Core.findPath(map, e.pos.x, e.pos.z, tx, tz);
    if (path && path.length) { ai.path = path; ai.pathIdx = 0; } else { ai.path = null; ai.pathIdx = 0; }
  }

  function followPath(e, ai) {
    ai.mvx = 0; ai.mvz = 0;
    if (!ai.path || ai.pathIdx >= ai.path.length) {
      var tgt = ai.target;
      if (tgt) { var dx = tgt.pos.x - e.pos.x, dz = tgt.pos.z - e.pos.z, dl = Math.sqrt(dx * dx + dz * dz) || 1; ai.mvx = dx / dl; ai.mvz = dz / dl; }
      return;
    }
    var wp = ai.path[ai.pathIdx];
    var dx2 = wp.x - e.pos.x, dz2 = wp.z - e.pos.z, d = Math.sqrt(dx2 * dx2 + dz2 * dz2);
    if (d < 0.75) { ai.pathIdx++; if (ai.pathIdx >= ai.path.length) ai.path = null; return; }
    ai.mvx = dx2 / d; ai.mvz = dz2 / d;
  }

  function botAttack(e, tgt, w, diff) {
    var ai = e.ai, mw = botMuzzle(e);
    var col = e.team === 0 ? '#6df3ff' : '#ff5570';
    var dist0 = Math.sqrt((tgt.pos.x - e.pos.x) * (tgt.pos.x - e.pos.x) + (tgt.pos.z - e.pos.z) * (tgt.pos.z - e.pos.z));
    if (w.melee) {
      ai.fireCd = w.interval * diff.fireMul * rand(0.85, 1.15);
      addFlash(mw[0], mw[1], mw[2], 0.3, col, 0.06);
      addTracer(mw[0], mw[1], mw[2], tgt.pos.x, tgt.pos.y + 1.2, tgt.pos.z, col, 0.07, 1.7);
      FPS.fxHitSpark(tgt.pos.x, tgt.pos.y + 1.2, tgt.pos.z, hexCol(col), false);
      if (dist0 < w.range + 0.35) RA.Core.damageEnt(tgt, w.dmg, e, false, 'katana', tgt.pos.x, tgt.pos.y + 1.2, tgt.pos.z);
      RA.Sfx.play('katana', clamp(1 - dist0 / 40, 0.12, 0.6));
      return;
    }
    var tx = tgt.pos.x, ty = tgt.pos.y + 1.25, tz = tgt.pos.z;
    var dx = tx - mw[0], dy = ty - mw[1], dz = tz - mw[2];
    var baseDist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var tgtSpeed = Math.sqrt(tgt.vel.x * tgt.vel.x + tgt.vel.z * tgt.vel.z);
    var err = diff.aimErr * w.errMul * (1 + baseDist * 0.014 + tgtSpeed * 0.035);
    if (tgt.isPlayer) err *= 0.92;
    if (w.aimTime) { ai.sniperAim += 0.1; if (ai.sniperAim < w.aimTime) { ai.fireCd = 0.1; return; } ai.sniperAim = 0; }
    var pellets = w.pellets || 1;
    addFlash(mw[0], mw[1], mw[2], w.sfx === 'sniper' ? 0.5 : 0.32, col, 0.055);
    RA.Sfx.play(w.sfx, clamp(1 - baseDist / 55, 0.06, 0.6));
    var map = G.map;
    for (var i = 0; i < pellets; i++) {
      var off = Math.sqrt(Math.random()) * err, th = Math.random() * Math.PI * 2;
      var hx = -dz, hz = dx, hl = Math.sqrt(hx * hx + hz * hz) || 1; hx /= hl; hz /= hl;
      var pxp = tx + hx * Math.cos(th) * off * baseDist;
      var pyp = ty + Math.sin(th) * off * baseDist;
      var pzp = tz + hz * Math.cos(th) * off * baseDist;
      var ddx = pxp - mw[0], ddy = pyp - mw[1], ddz = pzp - mw[2];
      var dl = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) || 1; ddx /= dl; ddy /= dl; ddz /= dl;
      var wh = RA.Core.raycastWorld(map, mw[0], mw[1], mw[2], ddx, ddy, ddz, w.range);
      var bestT = wh ? wh.t : w.range;
      var hit = null, head = false;
      for (var k = 0; k < G.ents.length; k++) {
        var o = G.ents[k];
        if (!o.alive || o.team === e.team) continue;
        var rh = RA.Core.rayEnt(o, mw[0], mw[1], mw[2], ddx, ddy, ddz);
        if (rh && rh.t < bestT) { bestT = rh.t; hit = o; head = rh.head; }
      }
      var ex = mw[0] + ddx * bestT, ey = mw[1] + ddy * bestT, ez = mw[2] + ddz * bestT;
      addTracer(mw[0], mw[1], mw[2], ex, ey, ez, col, 0.09, pellets > 1 ? 1.35 : 2.0);
      if (hit) {
        var mult = 1;
        if ((w.pellets || 1) > 1) mult = bestT < 6 ? 1 : Math.max(0.25, 1 - (bestT - 6) / 12 * 0.75);
        if (e.team === 0) mult *= 0.8; // allies a touch weaker so the player is the star
        RA.Core.damageEnt(hit, w.dmg * mult * (head ? w.headMul : 1), e, head, w.sfx, ex, ey, ez);
        var bw = RA.WEAPONS[w.sfx];
        if (bw && bw.burn) RA.Core.applyBurn(hit, e, w.sfx, bw.burn);
        else if (bw && bw.slow) RA.Core.applySlow(hit, bw.slow.mul, bw.slow.time);
        FPS.fxHitSpark(ex, ey, ez, hexCol(col), head);
      } else if (wh) {
        addParts(ex, ey, ez, 2, [220, 225, 235], 3, 0.2, 0.035, 6);
      }
    }
    ai.fireCd = w.interval * diff.fireMul * rand(0.85, 1.2);
    if (w.sfx === 'ar') {
      ai.burstLeft = (ai.burstLeft || 0) - 1;
      if (ai.fireCd > 0 && ai.burstLeft <= 0) {
        ai.burstLeft = diff.burst;
        ai.burstCd = rand(0.45, 0.95) * (1.25 - diff.strafe * 0.35);
      }
    }
    e.revealT = Math.max(e.revealT || 0, 0.6);
  }

  /* ============================================================
     TRAINING TARGETS
     ============================================================ */
  function updateTargets(dt) {
    if (!G.targets || !G.targets.length) return;
    for (var i = 0; i < G.targets.length; i++) {
      var t = G.targets[i];
      t.hitFlash = Math.max(0, (t.hitFlash || 0) - dt * 4);
      if (!t.alive) {
        t.respawnT -= dt;
        if (t.respawnT <= 0) { t.alive = true; t.hp = t.maxHp; t.z = t.baseZ; t.dir = 1; addRing(t.x, 0.1, t.z, 1.4, [255, 180, 80], 0.3, 'shock'); }
        continue;
      }
      if (t.type === 'strafe' && G.state === 'playing') {
        t.z += t.dir * t.speed * dt;
        if (t.z > t.baseZ + t.amp) { t.z = t.baseZ + t.amp; t.dir = -1; }
        if (t.z < t.baseZ - t.amp) { t.z = t.baseZ - t.amp; t.dir = 1; }
      } else if (t.type === 'sweep' && G.state === 'playing') {
        // v11.0 training 2.0 — smooth left-right sweeping target
        t.ph = (t.ph || 0) + t.speed * 0.6 * dt;
        t.z = t.baseZ + Math.sin(t.ph) * t.amp;
      }
    }
  }

  /* ============================================================
     UPDATE / RENDER ENTRY
     ============================================================ */
  FPS.update = function (dt) {
    updatePlayer(dt);
    updateBots(dt);
    updateProjectiles(dt);
    updateTargets(dt);
    updateFX(dt);
  };

  function updateFX(dt) {
    var i;
    for (i = FX.tracers.length - 1; i >= 0; i--) { var a = FX.tracers[i]; a.t += dt; if (a.t >= a.life) FX.tracers.splice(i, 1); }
    for (i = FX.parts.length - 1; i >= 0; i--) {
      var p = FX.parts[i]; p.t += dt;
      if (p.t >= p.life) { FX.parts.splice(i, 1); continue; }
      p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.03) { p.y = 0.03; p.vy = -p.vy * 0.35; p.vx *= 0.7; p.vz *= 0.7; }
    }
    for (i = FX.nums.length - 1; i >= 0; i--) { var n = FX.nums[i]; n.t += dt; if (n.t >= n.life) FX.nums.splice(i, 1); }
    for (i = FX.rings.length - 1; i >= 0; i--) { var rg = FX.rings[i]; rg.t += dt; if (rg.t >= rg.life) FX.rings.splice(i, 1); }
    for (i = 0; i < DECAL_MAX; i++) { var dc = DECAL_POOL[i]; if (dc.active) { dc.t += dt; if (dc.t >= dc.life) dc.active = false; } }
    for (i = 0; i < KB_MAX; i++) {
      var kb = KB_POOL[i]; if (!kb.active) continue;
      kb.t += dt; if (kb.t >= kb.life) { kb.active = false; continue; }
      kb.vy -= kb.grav * dt; kb.x += kb.vx * dt; kb.y += kb.vy * dt; kb.z += kb.vz * dt;
      kb.rot += kb.vr * dt;
      if (kb.y < 0.04) { kb.y = 0.04; kb.vy = -kb.vy * 0.3; kb.vx *= 0.6; kb.vz *= 0.6; }
    }
    for (i = FX.flashes.length - 1; i >= 0; i--) { var fl = FX.flashes[i]; fl.t += dt; if (fl.t >= fl.life) FX.flashes.splice(i, 1); }
    for (i = FX.arcs.length - 1; i >= 0; i--) { var ar = FX.arcs[i]; ar.t += dt; if (ar.t >= ar.life) FX.arcs.splice(i, 1); }
    for (i = FX.shells.length - 1; i >= 0; i--) {
      var sh = FX.shells[i]; sh.t += dt;
      if (sh.t >= sh.life) { FX.shells.splice(i, 1); continue; }
      sh.vy -= 12 * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.z += sh.vz * dt;
      if (sh.y < 0.05) { sh.y = 0.05; sh.vy = -sh.vy * 0.3; sh.vx *= 0.55; sh.vz *= 0.55; }
      sh.rot += sh.vr * dt;
    }
  }

  /* ============================================================
     3D MODEL BUILDERS — BOTS, TARGETS, PROPS
     ============================================================ */
  function buildDyn(time) {
    var arr = [];
    // v3.7: hide the ally we are spectating (camera sits at their eye — never draw their own body/head)
    var spHide = (RA.Core && RA.Core.spectateTarget) ? RA.Core.spectateTarget() : null;
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive || e === spHide) continue;
      pushBot(arr, e, time, i);
    }
    if (G.targets) for (var t = 0; t < G.targets.length; t++) pushTarget(arr, G.targets[t]);
    // projectiles: grenades, rockets, arrows
    for (var g = 0; g < G.projectiles.length; g++) {
      var pr = G.projectiles[g];
      if (pr.kind === 'grenade') {
        var R = Geo.rotEuler(pr.spin, pr.spin * 0.7, 0);
        var c = hexCol('classic');
        var skinCol = col4(pr.color || '#9be7ff', 0);
        Geo.pushBoxR(arr, R, pr.x, pr.y, pr.z, 0, 0, 0, 0.22, 0.26, 0.22, col4('#3a4450', 0), 4, 0.9);
        Geo.pushBoxR(arr, R, pr.x, pr.y, pr.z, 0, 0.04, 0, 0.235, 0.06, 0.235, skinCol, 6, 0.9, null, skinCol);
        Geo.pushBoxR(arr, R, pr.x, pr.y, pr.z, 0, 0.13, 0, 0.09, 0.05, 0.09, col4('#1c2330', 0), 4, 0.9);
        Geo.pushBoxR(arr, null, pr.x, pr.y, pr.z, 0, 0.145, 0, 0.16, 0.015, 0.016, col4(pr.color || '#9be7ff', 2), 6, 0.9);
        continue;
      }
      if (pr.kind === 'blackhole') {
        // 🌀 blackhole vortex core — pulsing purple orb with orbiting rings
        var pulseB = 1 + 0.18 * Math.sin(pr.orbit || 0);
        Geo.pushBoxR(arr, null, pr.x, pr.y + 0.15, pr.z, 0, 0, 0, 0.75 * pulseB, 0.75 * pulseB, 0.75 * pulseB, col4('#8b5cff', 2), 6, 0.9);
        Geo.pushBoxR(arr, Geo.rotY3(pr.orbit || 0), pr.x, pr.y + 0.15, pr.z, 0, 0, 0, 0.42 * pulseB, 0.42 * pulseB, 0.42 * pulseB, col4('#0a0516', 0), 4, 0.9);
        var RB1 = Geo.rotX3(1.1);
        Geo.pushBoxR(arr, Geo.mul3(Geo.rotY3(pr.orbit || 0), RB1), pr.x, pr.y + 0.15, pr.z, 0, 0, 0, 1.9, 0.05, 0.05, col4('#e2c6ff', 2), 6, 0.9);
        Geo.pushBoxR(arr, Geo.mul3(Geo.rotY3(-(pr.orbit || 0) * 0.7), RB1), pr.x, pr.y + 0.15, pr.z, 0, 0, 0, 1.5, 0.05, 0.05, col4('#b26bff', 2), 6, 0.9);
        continue;
      }
      var yawP = Math.atan2(pr.vx, -pr.vz);
      var pitchP = Math.atan2(pr.vy, Math.sqrt(pr.vx * pr.vx + pr.vz * pr.vz) || 1);
      var RP = Geo.mul3(Geo.rotY3(-yawP), Geo.rotX3(pitchP));
      if (pr.kind === 'rocket') {
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.13, 0.13, 0.5, col4('#2c313c', 0), 15, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, -0.32, 0.17, 0.17, 0.16, col4(pr.color || '#ff8a3d', 1), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.3, 0.15, 0.15, 0.1, col4('#ffd9a0', 2), 6, 0.9);
      } else if (pr.kind === 'plasma_rpg') {
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.34, 0.34, 0.34, col4(pr.color || '#6ef2ff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.24, 0.24, 0.24, col4('#ffffff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, -0.26, 0.22, 0.22, 0.3, col4(pr.glow || '#ff5cf0', 2), 6, 0.9);
      } else if (pr.kind === 'star') {
        var RSt = Geo.mul3(RP, Geo.rotZ3(pr.spin * 2.2));
        Geo.pushBoxR(arr, RSt, pr.x, pr.y, pr.z, 0, 0, 0, 0.46, 0.05, 0.1, col4('#d8e2f0', 1), 15, 0.9);
        Geo.pushBoxR(arr, RSt, pr.x, pr.y, pr.z, 0, 0, 0, 0.1, 0.05, 0.46, col4('#d8e2f0', 1), 15, 0.9);
        Geo.pushBoxR(arr, RSt, pr.x, pr.y, pr.z, 0, 0, 0, 0.14, 0.08, 0.14, col4('#ffffff', 2), 6, 0.9);
      } else if (pr.kind === 'plasma') {
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.2, 0.2, 0.44, col4(pr.color || '#6ef2ff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.04, 0.11, 0.11, 0.34, col4('#ffffff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, -0.27, 0.13, 0.13, 0.2, col4(pr.glow || '#ff5cf0', 2), 6, 0.9);
      } else if (pr.kind === 'flare') {
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.16, 0.16, 0.44, col4('#ff9a2e', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.12, 0.1, 0.1, 0.26, col4('#ffe066', 2), 6, 0.9);
      } else if (pr.kind === 'freeze' || pr.kind === 'frost') {
        var icy = pr.kind === 'frost' ? 0.32 : 0.18;
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, icy, icy, 0.54, col4('#8fe8ff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, icy * 0.55, icy * 0.55, 0.42, col4('#ffffff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, -0.3, icy * 0.8, icy * 0.8, 0.16, col4('#3fb8ff', 2), 6, 0.9);
      } else if (pr.kind === 'bolt') {
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.05, 0.05, 0.8, col4('#c8a36a', 0), 15, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, -0.42, 0.09, 0.09, 0.16, col4('#8fe8ff', 2), 6, 0.9);
      } else {
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.0, 0.03, 0.03, 0.72, col4('#c8a36a', 0), 15, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, -0.4, 0.06, 0.06, 0.14, col4(pr.color || '#9be7ff', 2), 6, 0.9);
        Geo.pushBoxR(arr, RP, pr.x, pr.y, pr.z, 0, 0, 0.33, 0.07, 0.07, 0.14, col4(pr.color || '#ff8a3d', 1), 6, 0.9);
      }
    }
    // jump pad animated chevrons
    var map = G.map;
    for (var pi = 0; pi < map.pads.length; pi++) {
      var pad = map.pads[pi];
      var ang = time * 1.8 + pi;
      var pc = col4(pad.color, 2);
      for (var q = 0; q < 4; q++) {
        var a2 = ang + q * Math.PI / 2;
        var rr = 0.92 + 0.16 * Math.sin(time * 4 + q);
        Geo.pushBoxR(arr, Geo.rotY3(a2), pad.x + Math.cos(a2) * rr, 0.24 + 0.12 * Math.sin(time * 3 + q * 1.4), pad.z + Math.sin(a2) * rr, 0, 0, 0, 0.26, 0.1, 0.12, pc, 6, 0.8);
      }
    }
    return new Float32Array(arr);
  }

  function nameSeed(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function pushBot(arr, e, time, idx) {
    // v7.0 — classic blocky R6 avatar + expanded cosmetics via the shared js/avatar3d.js renderer.
    // Team colour (BLUE ally / RED enemy) stays readable on trim, headband, shoulder caps & sneakers.
    var ally = (e.pvpTeam != null) ? e.pvpTeam === 0 : e.team === 0;
    var team = ally ? '#19a9e0' : '#e6283f';
    var teamLt = ally ? '#6aeeff' : '#ff6b80';
    // v6.0 — remote gun picks up the live weapon (PvP pos packet w:) — OP weapons glow in their own skin
    var gunDark = '#202733', gunLt = '#3d4654';
    var gunDef = (RA.WEAPONS && RA.WEAPONS[e.weapon || e.botWeapon]) || null;
    if (gunDef && gunDef.opSkin) { gunDark = gunDef.opSkin.dark || gunDark; gunLt = gunDef.opSkin.glow || gunDef.opSkin.accent || gunLt; }
    else if (gunDef && (gunDef.beam || gunDef.projectile || gunDef.fxColor)) { gunLt = gunDef.fxColor || gunLt; }
    if (e.av == null && RA.Avatar3D && RA.Avatar3D.botAvatar) {
      var seed = nameSeed(e.name) + Math.round((e.spawn ? e.spawn.x * 3 + e.spawn.z * 5 : (e.pos ? e.pos.x * 3 + e.pos.z * 5 : 0)));
      e.av = RA.Avatar3D.botAvatar(seed || 7);
    }
    if (RA.Avatar3D && RA.Avatar3D.pushFigure) {
      RA.Avatar3D.pushFigure(arr, {
        x: e.pos.x, y: e.pos.y || 0, z: e.pos.z, yaw: e.yaw,
        walk: e.ai ? e.ai.walkPhase : 0, moving: e.ai ? clamp(e.ai.moving / 4.2, 0, 1) : 0,
        air: !e.onGround, vy: (e.vel && e.vel.y) || 0, time: time || 0, av: e.av, team: { c: team, lt: teamLt },
        flash: e.hitFlash > 0.35, slow: e.slowT > 0, burn: !!e.burn, owner: !!e.owner, boss: !!e.boss,
        hit: clamp(e.hitFlash || 0, 0, 1), slide: e.slideT ? clamp(e.slideT / 0.55, 0, 1) : 0,
        weapon: e.weapon || e.botWeapon || 'ar', pitch: e.pitch || 0, gunDark: gunDark, gunLt: gunLt,
        trailId: 'fps:' + (e.pvpSlotKey || e.name || 'bot') + ':' + (idx || 0),
        emote: (e.emoteId && Date.now() < (e.emoteUntil || 0)) ? e.emoteId : '',
        emoteT: (e.emoteId && Date.now() < (e.emoteUntil || 0)) ? (Date.now() - ((e.emoteUntil || 0) - 3000)) / 1000 : 0
      });
    }
  }


  function pushTarget(arr, t) {
    if (!t.alive) return;
    var R = Geo.rotY3(-t.yaw);
    var tx = t.x, ty = 0, tz = t.z;
    var flash = t.hitFlash > 0.4;
    function pb(cx, cy, cz, sx, sy, sz, hex, tile, em, colOverride) {
      Geo.pushBoxR(arr, R, tx, ty, tz, cx, cy, cz, sx, sy, sz, colOverride || col4(hex, em), tile || 4, 0.9);
    }
    pb(0, 0.08, 0, 0.9, 0.16, 0.9, '#3b4658', 1);
    pb(-0.22, 0.5, 0, 0.18, 0.82, 0.24, '#5c6b80', 4);
    pb(0.22, 0.5, 0, 0.18, 0.82, 0.24, '#5c6b80', 4);
    // torso with bullseye plate
    pb(0, 1.12, 0, 0.72, 0.7, 0.34, flash ? '#ffffff' : '#e8eef4', 4);
    Geo.pushBoxR(arr, R, tx, ty, tz, 0, 1.14, -0.185, 0.56, 0.58, 0.05, [1, 1, 1, 0], 13, 1.0);
    // shoulders
    pb(-0.47, 1.36, 0, 0.26, 0.26, 0.36, '#ff9a3d', 4);
    pb(0.47, 1.36, 0, 0.26, 0.26, 0.36, '#ff9a3d', 4);
    // head with bullseye face
    pb(0, 1.7, 0, 0.42, 0.42, 0.42, flash ? '#ffffff' : '#ffb347', 4);
    Geo.pushBoxR(arr, R, tx, ty, tz, 0, 1.7, -0.215, 0.34, 0.34, 0.04, [1, 1, 1, 0], 13, 1.0);
    pb(0, 1.95, 0, 0.14, 0.1, 0.16, '#ffd34d', 6, 1);
  }

  /* ============================================================
     VIEWMODEL (camera space)
     ============================================================ */
  var VM_PARTS = {
    ar: [
      [0, 0.02, -0.22, 0.09, 0.12, 0.46, 'body', 4, 0],
      [0, 0.095, -0.20, 0.055, 0.035, 0.36, 'dark', 1, 0],
      [0, 0.03, -0.54, 0.045, 0.045, 0.22, 'dark', 4, 0],
      [0, 0.03, -0.67, 0.065, 0.065, 0.07, 'accent', 4, 0],
      [0, 0.0, 0.12, 0.075, 0.11, 0.24, 'dark', 4, 0],
      [0, -0.145, -0.10, 0.055, 0.24, 0.10, 'accent', 4, 0],
      [0, -0.115, 0.03, 0.055, 0.17, 0.075, 'dark', 4, 0],
      [0, 0.13, -0.20, 0.05, 0.04, 0.10, 'dark', 4, 0],
      [0, 0.165, -0.22, 0.055, 0.05, 0.03, 'glow', 6, 2],
      [0.048, 0.045, -0.26, 0.012, 0.028, 0.22, 'glow', 6, 1],
      [-0.048, 0.045, -0.26, 0.012, 0.028, 0.16, 'accent', 6, 1],
      [0.05, -0.115, 0.07, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.115, -0.32, 0.10, 0.11, 0.14, 'glove', 4, 0],
      [0.09, -0.16, 0.24, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    sniper: [
      [0, 0.01, -0.28, 0.085, 0.11, 0.72, 'body', 4, 0],
      [0, 0.03, -0.82, 0.04, 0.04, 0.46, 'dark', 4, 0],
      [0, 0.03, -1.06, 0.07, 0.07, 0.09, 'accent', 4, 0],
      [0, -0.02, 0.20, 0.08, 0.13, 0.30, 'dark', 4, 0],
      [0, 0.075, 0.16, 0.07, 0.05, 0.2, 'body', 4, 0],
      [0, 0.135, -0.28, 0.075, 0.075, 0.40, 'dark', 4, 0],
      [0, 0.135, -0.50, 0.095, 0.095, 0.05, 'accent', 4, 0],
      [0, 0.135, -0.53, 0.07, 0.07, 0.02, 'glow', 6, 2],
      [0, 0.135, -0.07, 0.09, 0.09, 0.04, 'accent', 4, 0],
      [0, 0.09, -0.16, 0.05, 0.05, 0.05, 'dark', 4, 0],
      [0, 0.09, -0.40, 0.05, 0.05, 0.05, 'dark', 4, 0],
      [0.048, 0.02, -0.34, 0.01, 0.025, 0.3, 'glow', 6, 1],
      [0.055, -0.10, 0.08, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.105, -0.40, 0.10, 0.11, 0.14, 'glove', 4, 0]
    ],
    shotgun: [
      [0, 0.02, -0.24, 0.11, 0.13, 0.5, 'body', 4, 0],
      [0, 0.045, -0.62, 0.075, 0.075, 0.40, 'dark', 4, 0],
      [0, -0.02, -0.56, 0.055, 0.055, 0.32, 'dark', 4, 0],
      [0, -0.045, -0.42, 0.105, 0.085, 0.18, 'accent', 4, 0],
      [0, -0.03, 0.14, 0.09, 0.15, 0.28, 'body', 4, 0],
      [0, -0.03, 0.29, 0.10, 0.17, 0.05, 'accent', 4, 0],
      [0.068, 0.0, -0.2, 0.03, 0.06, 0.07, 'glow', 6, 2],
      [0.068, 0.0, -0.28, 0.03, 0.06, 0.07, 'glow', 6, 2],
      [0.068, 0.0, -0.36, 0.03, 0.06, 0.07, 'glow', 6, 2],
      [0.06, -0.11, 0.09, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.09, -0.42, 0.11, 0.11, 0.15, 'glove', 4, 0]
    ],
    katana: [
      [0, 0, 0.20, 0.055, 0.065, 0.32, 'dark', 4, 0],
      [0, 0, 0.14, 0.06, 0.07, 0.06, 'accent', 4, 0],
      [0, 0, 0.30, 0.06, 0.07, 0.05, 'accent', 4, 0],
      [0, 0, 0.035, 0.16, 0.035, 0.04, 'accent', 4, 0],
      [0, 0, -0.48, 0.028, 0.075, 1.0, 'glow', 6, 1],
      [0, 0.045, -0.48, 0.036, 0.02, 1.0, 'glow', 6, 2],
      [0, -0.04, -0.48, 0.03, 0.012, 1.0, 'accent', 6, 1],
      [0.02, -0.03, 0.22, 0.10, 0.11, 0.13, 'glove', 4, 0]
    ],
    grenade: [
      [0, 0, -0.02, 0.17, 0.21, 0.17, 'body', 4, 0],
      [0, 0.02, -0.02, 0.18, 0.05, 0.18, 'accent', 4, 0],
      [0, 0.13, -0.02, 0.07, 0.05, 0.07, 'dark', 4, 0],
      [0.07, 0.15, -0.02, 0.07, 0.03, 0.03, 'glow', 6, 2],
      [0, 0.02, -0.108, 0.06, 0.06, 0.012, 'glow', 6, 2],
      [0.07, -0.05, 0.05, 0.11, 0.12, 0.14, 'glove', 4, 0]
    ],
    knife: [
      [0, 0, 0.16, 0.05, 0.055, 0.20, 'dark', 4, 0],
      [0, 0, 0.10, 0.054, 0.06, 0.035, 'accent', 4, 0],
      [0, 0, 0.22, 0.054, 0.06, 0.035, 'accent', 4, 0],
      [0, 0, 0.045, 0.12, 0.03, 0.04, 'dark', 4, 0],
      [0, 0, -0.10, 0.035, 0.075, 0.30, 'glow', 6, 1],
      [0, 0.036, -0.12, 0.03, 0.02, 0.27, 'glow', 6, 2],
      [0, 0, -0.29, 0.02, 0.05, 0.10, 'accent', 6, 1],
      [0.02, -0.03, 0.18, 0.10, 0.11, 0.13, 'glove', 4, 0]
    ],
    smg: [
      [0, 0.02, -0.18, 0.085, 0.115, 0.34, 'body', 4, 0],
      [0, 0.085, -0.18, 0.05, 0.03, 0.26, 'dark', 4, 0],
      [-0.03, 0.095, -0.26, 0.02, 0.03, 0.05, 'glow', 6, 2],
      [0, 0.03, -0.42, 0.04, 0.04, 0.18, 'dark', 4, 0],
      [0, 0.03, -0.52, 0.055, 0.055, 0.05, 'accent', 4, 0],
      [0, -0.135, -0.10, 0.045, 0.21, 0.075, 'dark', 4, 0],
      [0, -0.12, -0.28, 0.04, 0.14, 0.06, 'accent', 4, 0],
      [0, 0.0, 0.05, 0.06, 0.10, 0.16, 'dark', 4, 0],
      [0.045, 0.05, -0.24, 0.012, 0.026, 0.24, 'glow', 6, 1],
      [-0.045, 0.05, -0.24, 0.012, 0.026, 0.16, 'accent', 6, 1],
      [0.05, -0.11, 0.04, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.11, -0.3, 0.09, 0.10, 0.12, 'glove', 4, 0],
      [0.09, -0.16, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    revolver: [
      [0, 0.02, -0.34, 0.05, 0.065, 0.50, 'body', 4, 0],
      [0, -0.02, -0.20, 0.075, 0.085, 0.09, 'dark', 4, 0],
      [0, 0.065, -0.34, 0.02, 0.022, 0.44, 'glow', 6, 1],
      [0, 0.055, -0.58, 0.02, 0.05, 0.04, 'accent', 4, 0],
      [0, -0.02, -0.10, 0.08, 0.13, 0.16, 'dark', 4, 0],
      [0.052, -0.02, -0.10, 0.012, 0.085, 0.085, 'accent', 4, 0],
      [-0.052, -0.02, -0.10, 0.012, 0.085, 0.085, 'accent', 4, 0],
      [0, -0.13, 0.03, 0.06, 0.17, 0.105, 'body', 4, 0],
      [0, 0.075, -0.10, 0.03, 0.03, 0.08, 'dark', 4, 0],
      [0.05, -0.11, 0.06, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.23, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    minigun: [
      [0, 0.01, -0.10, 0.16, 0.17, 0.34, 'body', 4, 0],
      [0, 0.01, -0.36, 0.12, 0.12, 0.14, 'dark', 4, 0],
      [0, 0.01, -0.52, 0.085, 0.085, 0.24, 'dark', 4, 0],
      [0, 0.01, -0.66, 0.075, 0.075, 0.05, 'glow', 6, 2],
      [0.05, 0.01, -0.60, 0.03, 0.03, 0.2, 'accent', 4, 0],
      [-0.05, 0.01, -0.60, 0.03, 0.03, 0.2, 'accent', 4, 0],
      [0.035, 0.055, -0.60, 0.022, 0.022, 0.2, 'accent', 4, 0],
      [-0.035, -0.035, -0.60, 0.022, 0.022, 0.2, 'accent', 4, 0],
      [0, 0.115, -0.16, 0.05, 0.04, 0.26, 'dark', 4, 0],
      [0, -0.2, 0.0, 0.22, 0.2, 0.24, 'accent', 4, 0],
      [0, -0.2, 0.0, 0.23, 0.05, 0.25, 'glow', 6, 1],
      [0.05, -0.1, 0.16, 0.11, 0.12, 0.13, 'glove', 4, 0],
      [-0.02, -0.09, -0.3, 0.1, 0.11, 0.13, 'glove', 4, 0],
      [0.1, -0.16, 0.32, 0.12, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    bow: [
      [0.02, 0.0, -0.06, 0.05, 0.34, 0.07, 'dark', 4, 0],
      [0.02, 0.19, -0.02, 0.035, 0.24, 0.06, 'body', 4, 0],
      [0.02, -0.19, -0.02, 0.035, 0.24, 0.06, 'body', 4, 0],
      [0.02, 0.32, 0.04, 0.028, 0.12, 0.05, 'accent', 4, 0],
      [0.02, -0.32, 0.04, 0.028, 0.12, 0.05, 'accent', 4, 0],
      [0.02, 0.0, 0.08, 0.012, 0.72, 0.012, 'glow', 6, 1],
      [0.02, 0.0, -0.5, 0.022, 0.022, 0.86, 'accent', 4, 0],
      [0.02, 0.0, -0.95, 0.05, 0.05, 0.09, 'glow', 6, 2],
      [0.04, 0.0, -0.12, 0.03, 0.06, 0.1, 'body', 4, 0],
      [0.05, -0.08, -0.02, 0.1, 0.12, 0.13, 'glove', 4, 0],
      [0.1, -0.16, 0.16, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    rpg: [
      [0, 0.03, 0.0, 0.12, 0.12, 0.9, 'body', 4, 0],
      [0, 0.03, -0.48, 0.15, 0.15, 0.12, 'dark', 4, 0],
      [0, 0.03, -0.62, 0.10, 0.10, 0.2, 'dark', 4, 0],
      [0, 0.03, -0.78, 0.16, 0.16, 0.18, 'accent', 4, 0],
      [0, 0.03, -0.90, 0.09, 0.09, 0.1, 'glow', 6, 2],
      [0, 0.03, 0.48, 0.17, 0.17, 0.12, 'dark', 4, 0],
      [0, 0.03, 0.56, 0.1, 0.1, 0.06, 'glow', 6, 1],
      [0, 0.115, -0.05, 0.045, 0.055, 0.26, 'dark', 4, 0],
      [0, 0.15, -0.16, 0.05, 0.03, 0.03, 'glow', 6, 2],
      [0, -0.1, -0.12, 0.05, 0.14, 0.07, 'body', 4, 0],
      [0.05, -0.08, -0.12, 0.1, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, 0.1, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.1, -0.16, 0.26, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    railgun: [
      [0, 0.02, -0.12, 0.10, 0.11, 0.44, 'body', 4, 0],
      [0.042, 0.08, -0.62, 0.03, 0.03, 0.72, 'dark', 4, 0],
      [-0.042, 0.08, -0.62, 0.03, 0.03, 0.72, 'dark', 4, 0],
      [0.042, -0.02, -0.62, 0.03, 0.03, 0.72, 'dark', 4, 0],
      [-0.042, -0.02, -0.62, 0.03, 0.03, 0.72, 'dark', 4, 0],
      [0, 0.03, -0.30, 0.13, 0.05, 0.05, 'glow', 6, 2],
      [0, 0.03, -0.52, 0.13, 0.05, 0.05, 'glow', 6, 2],
      [0, 0.03, -0.74, 0.13, 0.05, 0.05, 'glow', 6, 2],
      [0, 0.03, -0.98, 0.05, 0.05, 0.05, 'glow', 6, 2],
      [0, 0.075, -0.1, 0.04, 0.045, 0.32, 'accent', 4, 0],
      [0, -0.02, 0.12, 0.085, 0.13, 0.28, 'dark', 4, 0],
      [0, -0.02, 0.2, 0.07, 0.06, 0.08, 'glow', 6, 1],
      [0.05, -0.1, -0.14, 0.1, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, 0.02, 0.10, 0.11, 0.14, 'glove', 4, 0],
      [0.1, -0.16, 0.3, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    pistol: [
      [0, 0.02, -0.26, 0.075, 0.10, 0.42, 'body', 4, 0], [0, 0.065, -0.26, 0.045, 0.035, 0.30, 'dark', 4, 0],
      [0, 0.02, -0.47, 0.05, 0.05, 0.05, 'accent', 4, 0], [0, -0.09, 0.0, 0.06, 0.16, 0.09, 'dark', 4, 0],
      [0.042, 0.03, -0.3, 0.01, 0.02, 0.22, 'glow', 6, 1], [0.045, -0.1, 0.05, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    burst: [
      [0, 0.02, -0.18, 0.085, 0.12, 0.56, 'body', 4, 0], [0, 0.09, -0.2, 0.05, 0.035, 0.4, 'dark', 4, 0],
      [0, 0.02, -0.52, 0.05, 0.05, 0.26, 'dark', 4, 0], [0, 0.02, -0.67, 0.065, 0.065, 0.06, 'accent', 4, 0],
      [0, 0.115, -0.16, 0.05, 0.05, 0.16, 'glow', 6, 2], [0, -0.08, -0.06, 0.06, 0.16, 0.1, 'dark', 4, 0],
      [0, -0.11, 0.16, 0.07, 0.12, 0.16, 'body', 4, 0], [0.05, 0.03, -0.28, 0.012, 0.026, 0.24, 'glow', 6, 1],
      [-0.05, 0.03, -0.28, 0.012, 0.026, 0.24, 'accent', 6, 1], [0.05, -0.1, 0.06, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.1, -0.36, 0.1, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.24, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    deagle: [
      [0, 0.02, -0.30, 0.085, 0.115, 0.56, 'body', 4, 0], [0, 0.075, -0.32, 0.04, 0.035, 0.46, 'dark', 4, 0],
      [0, 0.02, -0.62, 0.055, 0.055, 0.08, 'accent', 4, 0], [0, -0.11, -0.02, 0.065, 0.2, 0.10, 'dark', 4, 0],
      [0.048, 0.03, -0.36, 0.012, 0.024, 0.34, 'glow', 6, 1], [0.05, -0.11, 0.07, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.24, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    crossbow: [
      [0, 0.0, -0.18, 0.07, 0.08, 0.5, 'body', 4, 0], [0, 0.03, -0.56, 0.03, 0.03, 0.5, 'dark', 4, 0],
      [0, 0.03, -0.84, 0.05, 0.05, 0.07, 'accent', 4, 0], [0.30, 0.0, -0.56, 0.04, 0.26, 0.06, 'accent', 4, 0],
      [-0.30, 0.0, -0.56, 0.04, 0.26, 0.06, 'accent', 4, 0], [0.30, 0.0, -0.50, 0.024, 0.24, 0.02, 'glow', 6, 1],
      [-0.30, 0.0, -0.50, 0.024, 0.24, 0.02, 'glow', 6, 1], [0, 0.0, -0.52, 0.02, 0.02, 0.92, 'glow', 6, 1],
      [0, -0.09, -0.1, 0.06, 0.1, 0.16, 'dark', 4, 0], [0.05, -0.1, 0.04, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.1, -0.3, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    flare: [
      [0, 0.02, -0.26, 0.11, 0.11, 0.46, 'body', 4, 0], [0, 0.02, -0.52, 0.09, 0.09, 0.22, 'dark', 4, 0],
      [0, 0.02, -0.66, 0.11, 0.11, 0.08, 'accent', 4, 0], [0, 0.02, -0.71, 0.075, 0.075, 0.03, 'glow', 6, 2],
      [0, -0.11, -0.08, 0.055, 0.18, 0.09, 'dark', 4, 0], [0, 0.1, -0.2, 0.04, 0.04, 0.24, 'accent', 4, 0],
      [0.05, -0.1, 0.04, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.01, -0.1, -0.28, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    freeze: [
      [0, 0.02, -0.24, 0.09, 0.11, 0.44, 'body', 4, 0], [0, 0.09, -0.26, 0.05, 0.04, 0.36, 'dark', 4, 0],
      [0, 0.02, -0.48, 0.07, 0.07, 0.14, 'dark', 4, 0], [0, 0.02, -0.58, 0.095, 0.095, 0.07, 'accent', 4, 0],
      [0, 0.02, -0.63, 0.065, 0.065, 0.03, 'glow', 6, 2], [0.05, 0.075, -0.32, 0.022, 0.022, 0.28, 'glow', 6, 1],
      [-0.05, 0.075, -0.32, 0.022, 0.022, 0.28, 'glow', 6, 1], [0, -0.11, -0.1, 0.055, 0.18, 0.09, 'dark', 4, 0],
      [0.05, -0.1, 0.04, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.01, -0.1, -0.3, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    hammer: [
      [0, 0, 0.16, 0.055, 0.06, 0.6, 'dark', 4, 0], [0, 0, -0.42, 0.06, 0.065, 0.62, 'body', 4, 0],
      [0, 0, -0.78, 0.26, 0.3, 0.22, 'body', 4, 0], [0, 0, -0.78, 0.27, 0.1, 0.23, 'accent', 4, 0],
      [0, 0, -0.92, 0.18, 0.2, 0.08, 'dark', 4, 0], [0, 0, -0.63, 0.08, 0.09, 0.08, 'accent', 4, 0],
      [0.02, -0.03, 0.18, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.02, -0.03, -0.16, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.06, -0.14, 0.34, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    plasma: [
      [0, 0.02, -0.2, 0.09, 0.12, 0.5, 'body', 4, 0], [0, 0.095, -0.22, 0.055, 0.04, 0.34, 'dark', 1, 0],
      [0, 0.02, -0.52, 0.07, 0.07, 0.26, 'dark', 4, 0], [0, 0.02, -0.68, 0.09, 0.09, 0.08, 'accent', 4, 0],
      [0, 0.02, -0.73, 0.06, 0.06, 0.03, 'glow', 6, 2], [0.055, 0.05, -0.42, 0.03, 0.03, 0.1, 'glow', 6, 2],
      [-0.055, 0.05, -0.42, 0.03, 0.03, 0.1, 'glow', 6, 2], [0.055, 0.05, -0.26, 0.03, 0.03, 0.1, 'glow', 6, 2],
      [-0.055, 0.05, -0.26, 0.03, 0.03, 0.1, 'glow', 6, 2], [0, 0.13, -0.14, 0.05, 0.04, 0.12, 'glow', 6, 1],
      [0, -0.11, -0.04, 0.055, 0.18, 0.09, 'dark', 4, 0], [0.05, -0.1, 0.04, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, -0.3, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    dual: [
      [-0.19, 0.02, -0.28, 0.075, 0.10, 0.4, 'body', 4, 0], [0.19, 0.02, -0.28, 0.075, 0.10, 0.4, 'body', 4, 0],
      [-0.19, 0.06, -0.28, 0.04, 0.03, 0.26, 'dark', 4, 0], [0.19, 0.06, -0.28, 0.04, 0.03, 0.26, 'dark', 4, 0],
      [-0.19, 0.02, -0.48, 0.05, 0.05, 0.05, 'accent', 4, 0], [0.19, 0.02, -0.48, 0.05, 0.05, 0.05, 'accent', 4, 0],
      [-0.19, -0.09, -0.02, 0.06, 0.15, 0.09, 'dark', 4, 0], [0.19, -0.09, -0.02, 0.06, 0.15, 0.09, 'dark', 4, 0],
      [-0.19, -0.1, 0.06, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.19, -0.1, 0.06, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.24, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0], [0.24, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    db: [
      [0, 0.05, -0.4, 0.19, 0.075, 0.56, 'dark', 4, 0], [0, -0.035, -0.4, 0.19, 0.075, 0.56, 'dark', 4, 0],
      [0, 0.05, -0.7, 0.2, 0.085, 0.08, 'accent', 4, 0], [0, -0.035, -0.7, 0.2, 0.085, 0.08, 'accent', 4, 0],
      [0, 0.0, 0.02, 0.11, 0.15, 0.34, 'body', 4, 0], [0, -0.02, 0.22, 0.10, 0.17, 0.08, 'accent', 4, 0],
      [0, -0.14, 0.02, 0.07, 0.18, 0.12, 'dark', 4, 0], [0.06, -0.12, 0.14, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.1, -0.36, 0.11, 0.11, 0.15, 'glove', 4, 0], [0.09, -0.16, 0.3, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    auto_shot: [
      [0, 0.02, -0.26, 0.105, 0.125, 0.52, 'body', 4, 0], [0, 0.045, -0.62, 0.07, 0.07, 0.34, 'dark', 4, 0],
      [0, 0.045, -0.8, 0.085, 0.085, 0.06, 'accent', 4, 0], [0, -0.09, -0.3, 0.09, 0.09, 0.09, 'dark', 4, 0],
      [0, -0.16, -0.14, 0.19, 0.19, 0.2, 'accent', 4, 0], [0, -0.16, -0.14, 0.20, 0.05, 0.21, 'glow', 6, 1],
      [0, 0.02, 0.08, 0.09, 0.14, 0.26, 'body', 4, 0], [0, -0.02, 0.24, 0.10, 0.16, 0.06, 'accent', 4, 0],
      [0.05, -0.11, 0.08, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.01, -0.1, -0.4, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.26, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    lmg: [
      [0, 0.02, -0.2, 0.11, 0.14, 0.62, 'body', 4, 0], [0, 0.02, -0.66, 0.055, 0.055, 0.44, 'dark', 4, 0],
      [0, 0.02, -0.9, 0.075, 0.075, 0.07, 'accent', 4, 0], [0, 0.105, -0.24, 0.05, 0.04, 0.32, 'dark', 1, 0],
      [0, -0.13, -0.12, 0.075, 0.18, 0.14, 'dark', 4, 0], [0, -0.2, -0.1, 0.11, 0.14, 0.11, 'accent', 4, 0],
      [0, 0.02, 0.16, 0.09, 0.14, 0.26, 'body', 4, 0], [0.08, 0.0, -0.5, 0.03, 0.04, 0.34, 'dark', 1, 0],
      [-0.08, 0.0, -0.5, 0.03, 0.04, 0.34, 'dark', 1, 0], [0.05, -0.1, 0.04, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, -0.36, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.3, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    sniper_auto: [
      [0, 0.02, -0.26, 0.085, 0.11, 0.66, 'body', 4, 0], [0, 0.02, -0.78, 0.04, 0.04, 0.44, 'dark', 4, 0],
      [0, 0.02, -1.0, 0.06, 0.06, 0.08, 'accent', 4, 0], [0, 0.13, -0.3, 0.07, 0.07, 0.34, 'dark', 4, 0],
      [0, 0.13, -0.49, 0.09, 0.09, 0.05, 'accent', 4, 0], [0, 0.13, -0.52, 0.06, 0.06, 0.02, 'glow', 6, 2],
      [0, -0.02, 0.14, 0.08, 0.13, 0.28, 'dark', 4, 0], [0, -0.12, -0.1, 0.055, 0.2, 0.1, 'accent', 4, 0],
      [0.048, 0.02, -0.36, 0.01, 0.024, 0.28, 'glow', 6, 1], [0.055, -0.1, 0.08, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.105, -0.38, 0.10, 0.11, 0.14, 'glove', 4, 0], [0.09, -0.16, 0.26, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    axe: [
      [0, 0, 0.16, 0.055, 0.06, 0.56, 'dark', 4, 0], [0, 0, -0.4, 0.06, 0.065, 0.7, 'body', 4, 0],
      [0, 0.06, -0.78, 0.3, 0.3, 0.1, 'accent', 4, 0], [0, 0.06, -0.84, 0.26, 0.24, 0.06, 'glow', 6, 1],
      [0, -0.08, -0.76, 0.16, 0.16, 0.07, 'body', 4, 0], [0.02, -0.03, 0.18, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.03, -0.14, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.06, -0.14, 0.34, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    flamethrower: [
      [0, 0.03, -0.24, 0.1, 0.12, 0.44, 'body', 4, 0], [0, 0.03, -0.52, 0.06, 0.06, 0.26, 'dark', 4, 0],
      [0, 0.03, -0.68, 0.085, 0.085, 0.07, 'accent', 4, 0], [0, 0.03, -0.73, 0.055, 0.055, 0.03, 'glow', 6, 2],
      [-0.14, -0.06, -0.08, 0.15, 0.22, 0.44, 'accent', 4, 0], [0.14, -0.06, -0.08, 0.12, 0.2, 0.38, 'dark', 4, 0],
      [-0.14, -0.02, -0.08, 0.155, 0.06, 0.45, 'glow', 6, 1], [0, 0.11, -0.22, 0.045, 0.04, 0.2, 'dark', 4, 0],
      [0.05, -0.12, 0.02, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.01, -0.1, -0.32, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.1, -0.18, 0.2, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    laser: [
      [0, 0.02, -0.22, 0.085, 0.105, 0.48, 'body', 4, 0], [0, 0.09, -0.24, 0.05, 0.035, 0.34, 'dark', 4, 0],
      [0.05, 0.06, -0.58, 0.03, 0.03, 0.56, 'dark', 4, 0], [-0.05, 0.06, -0.58, 0.03, 0.03, 0.56, 'dark', 4, 0],
      [0, 0.06, -0.44, 0.14, 0.035, 0.04, 'glow', 6, 2], [0, 0.06, -0.62, 0.14, 0.035, 0.04, 'glow', 6, 2],
      [0, 0.06, -0.84, 0.06, 0.06, 0.05, 'glow', 6, 2], [0, -0.1, -0.02, 0.055, 0.17, 0.09, 'dark', 4, 0],
      [0.05, -0.1, 0.05, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.01, -0.1, -0.3, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    silenced: [
      [0, 0.02, -0.24, 0.075, 0.1, 0.4, 'body', 4, 0], [0, 0.02, -0.52, 0.06, 0.075, 0.3, 'dark', 4, 0],
      [0, 0.02, -0.7, 0.07, 0.085, 0.05, 'accent', 4, 0], [0, 0.065, -0.24, 0.04, 0.03, 0.26, 'dark', 4, 0],
      [0, -0.09, 0.0, 0.06, 0.15, 0.09, 'dark', 4, 0], [0.042, 0.03, -0.26, 0.01, 0.02, 0.18, 'glow', 6, 1],
      [0.05, -0.1, 0.05, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    tac_ar: [
      [0, 0.02, -0.22, 0.085, 0.115, 0.48, 'body', 4, 0], [0, 0.095, -0.22, 0.05, 0.035, 0.4, 'dark', 1, 0],
      [0, 0.02, -0.56, 0.045, 0.045, 0.24, 'dark', 4, 0], [0, 0.02, -0.69, 0.065, 0.065, 0.07, 'accent', 4, 0],
      [0, 0.135, -0.2, 0.045, 0.04, 0.26, 'dark', 1, 0], [0, 0.165, -0.2, 0.04, 0.02, 0.14, 'glow', 6, 1],
      [0, -0.02, 0.12, 0.075, 0.11, 0.24, 'dark', 4, 0], [0, -0.145, -0.1, 0.055, 0.24, 0.1, 'accent', 4, 0],
      [0.048, 0.045, -0.28, 0.012, 0.028, 0.24, 'glow', 6, 1], [-0.048, 0.045, -0.28, 0.012, 0.028, 0.18, 'accent', 6, 1],
      [0.05, -0.115, 0.07, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.02, -0.115, -0.32, 0.10, 0.11, 0.14, 'glove', 4, 0],
      [0.09, -0.16, 0.24, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    ak: [
      [0, 0.02, -0.22, 0.09, 0.12, 0.5, 'body', 4, 0], [0, 0.02, -0.55, 0.05, 0.05, 0.24, 'dark', 4, 0],
      [0, 0.02, -0.68, 0.07, 0.07, 0.07, 'accent', 4, 0], [0, -0.03, -0.34, 0.10, 0.09, 0.26, 'accent', 4, 0],
      [0, 0.09, -0.26, 0.05, 0.04, 0.34, 'dark', 1, 0], [0, 0.13, -0.42, 0.045, 0.05, 0.05, 'dark', 4, 0],
      [0, -0.16, -0.14, 0.06, 0.24, 0.11, 'dark', 4, 0], [0, -0.22, -0.18, 0.055, 0.12, 0.11, 'dark', 4, 0],
      [0, 0.0, 0.13, 0.075, 0.11, 0.26, 'accent', 4, 0], [0.048, 0.045, -0.28, 0.012, 0.028, 0.24, 'glow', 6, 1],
      [0.05, -0.115, 0.07, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.02, -0.115, -0.34, 0.10, 0.11, 0.14, 'glove', 4, 0],
      [0.09, -0.16, 0.27, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    p90: [
      [0, 0.02, -0.18, 0.1, 0.13, 0.46, 'body', 4, 0], [0, 0.095, -0.2, 0.055, 0.035, 0.4, 'dark', 4, 0],
      [0, 0.02, -0.46, 0.05, 0.05, 0.14, 'dark', 4, 0], [0, 0.02, -0.56, 0.07, 0.07, 0.06, 'accent', 4, 0],
      [0, 0.1, -0.38, 0.07, 0.05, 0.06, 'glow', 6, 2], [0, -0.08, 0.02, 0.1, 0.08, 0.22, 'dark', 4, 0],
      [0, -0.12, 0.14, 0.08, 0.14, 0.1, 'accent', 4, 0], [0.045, 0.045, -0.26, 0.012, 0.026, 0.2, 'glow', 6, 1],
      [-0.045, 0.045, -0.26, 0.012, 0.026, 0.2, 'accent', 6, 1], [0.05, -0.1, 0.02, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.1, -0.3, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.18, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    ump: [
      [0, 0.02, -0.2, 0.085, 0.12, 0.44, 'body', 4, 0], [0, 0.09, -0.2, 0.05, 0.035, 0.34, 'dark', 4, 0],
      [0, 0.02, -0.48, 0.045, 0.045, 0.18, 'dark', 4, 0], [0, 0.02, -0.59, 0.06, 0.06, 0.05, 'accent', 4, 0],
      [0, -0.13, -0.1, 0.05, 0.22, 0.085, 'dark', 4, 0], [0, -0.16, 0.0, 0.05, 0.1, 0.07, 'dark', 4, 0],
      [0, -0.02, 0.1, 0.07, 0.1, 0.2, 'dark', 4, 0], [0.045, 0.045, -0.26, 0.012, 0.026, 0.22, 'glow', 6, 1],
      [-0.045, 0.045, -0.26, 0.012, 0.026, 0.18, 'accent', 6, 1], [0.05, -0.11, 0.06, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.115, -0.3, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    pump: [
      [0, 0.02, -0.24, 0.095, 0.12, 0.5, 'body', 4, 0], [0, 0.04, -0.62, 0.06, 0.06, 0.42, 'dark', 4, 0],
      [0, 0.04, -0.85, 0.075, 0.075, 0.06, 'accent', 4, 0], [0, -0.03, -0.56, 0.085, 0.075, 0.26, 'accent', 4, 0],
      [0, -0.02, 0.16, 0.085, 0.14, 0.3, 'accent', 4, 0], [0, -0.02, 0.32, 0.095, 0.16, 0.05, 'dark', 4, 0],
      [0.07, 0.0, -0.24, 0.03, 0.06, 0.22, 'glow', 6, 1], [0.06, -0.11, 0.12, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, -0.5, 0.11, 0.11, 0.15, 'glove', 4, 0], [0.09, -0.16, 0.3, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    sawed: [
      [0, 0.05, -0.34, 0.17, 0.075, 0.42, 'dark', 4, 0], [0, -0.03, -0.34, 0.17, 0.075, 0.42, 'dark', 4, 0],
      [0, 0.05, -0.55, 0.18, 0.085, 0.06, 'accent', 4, 0], [0, -0.03, -0.55, 0.18, 0.085, 0.06, 'accent', 4, 0],
      [0, 0.0, 0.02, 0.11, 0.14, 0.28, 'body', 4, 0], [0, -0.02, 0.17, 0.1, 0.16, 0.07, 'accent', 4, 0],
      [0.06, -0.11, 0.1, 0.10, 0.11, 0.13, 'glove', 4, 0], [-0.02, -0.1, -0.3, 0.11, 0.11, 0.15, 'glove', 4, 0],
      [0.09, -0.16, 0.24, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    rail_pistol: [
      [0, 0.02, -0.2, 0.085, 0.105, 0.4, 'body', 4, 0], [0.04, 0.055, -0.56, 0.025, 0.025, 0.46, 'dark', 4, 0],
      [-0.04, 0.055, -0.56, 0.025, 0.025, 0.46, 'dark', 4, 0], [0, 0.055, -0.34, 0.12, 0.03, 0.04, 'glow', 6, 2],
      [0, 0.055, -0.58, 0.12, 0.03, 0.04, 'glow', 6, 2], [0, 0.055, -0.79, 0.05, 0.05, 0.04, 'glow', 6, 2],
      [0, 0.09, -0.22, 0.04, 0.03, 0.24, 'accent', 4, 0], [0, -0.09, 0.0, 0.06, 0.16, 0.09, 'dark', 4, 0],
      [0.05, -0.1, 0.05, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.09, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    ice_staff: [
      [0, 0, 0.2, 0.055, 0.06, 0.5, 'dark', 4, 0], [0, 0, -0.28, 0.06, 0.065, 0.72, 'body', 4, 0],
      [0, 0, -0.66, 0.09, 0.09, 0.09, 'accent', 4, 0], [0, 0, -0.82, 0.17, 0.17, 0.28, 'glow', 6, 2],
      [0, 0, -0.82, 0.11, 0.11, 0.34, 'body', 6, 1], [0.12, 0, -0.82, 0.1, 0.05, 0.05, 'glow', 6, 1],
      [-0.12, 0, -0.82, 0.1, 0.05, 0.05, 'glow', 6, 1], [0, 0.12, -0.82, 0.05, 0.1, 0.05, 'glow', 6, 1],
      [0, -0.12, -0.82, 0.05, 0.1, 0.05, 'glow', 6, 1], [0.02, -0.03, 0.22, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.02, -0.03, -0.06, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.06, -0.14, 0.36, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    plasma_rpg: [
      [0, 0.03, 0.0, 0.15, 0.15, 0.86, 'body', 4, 0], [0, 0.03, -0.46, 0.19, 0.19, 0.14, 'dark', 4, 0],
      [0, 0.03, -0.62, 0.13, 0.13, 0.2, 'dark', 4, 0], [0, 0.03, -0.78, 0.2, 0.2, 0.16, 'accent', 4, 0],
      [0, 0.03, -0.88, 0.13, 0.13, 0.08, 'glow', 6, 2], [0, 0.03, 0.46, 0.2, 0.2, 0.12, 'dark', 4, 0],
      [0, 0.03, 0.55, 0.13, 0.13, 0.06, 'glow', 6, 1], [0, 0.16, -0.3, 0.07, 0.05, 0.22, 'glow', 6, 1],
      [0, -0.14, -0.1, 0.06, 0.14, 0.08, 'body', 4, 0], [0.06, -0.1, -0.1, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, 0.1, 0.10, 0.11, 0.13, 'glove', 4, 0], [0.1, -0.18, 0.26, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    shuriken: [
      [0, 0.0, -0.34, 0.4, 0.045, 0.09, 'body', 1, 0], [0, 0.0, -0.34, 0.09, 0.045, 0.4, 'body', 1, 0],
      [0, 0.0, -0.34, 0.11, 0.07, 0.11, 'glow', 6, 2], [0.02, -0.04, 0.02, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.14, 0.22, 0.11, 0.12, 0.22, 'sleeve', 4, 0]
    ],
    baseball: [
      [0, 0.02, 0.16, 0.05, 0.055, 0.34, 'dark', 4, 0], [0, 0.02, -0.1, 0.06, 0.065, 0.34, 'body', 4, 0],
      [0, 0.02, -0.5, 0.09, 0.095, 0.56, 'accent', 4, 0], [0, 0.02, -0.82, 0.11, 0.115, 0.14, 'body', 4, 0],
      [0, 0.02, -0.9, 0.105, 0.11, 0.03, 'dark', 4, 0], [0.02, -0.03, 0.18, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.06, -0.14, 0.34, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    /* ---- v4.2 OP admin-only weapon viewmodels ---- */
    op_railgun: [
      [0, 0.02, -0.12, 0.10, 0.11, 0.46, 'body', 4, 0],
      [0.055, 0.08, -0.62, 0.03, 0.03, 0.78, 'dark', 4, 0],
      [-0.055, 0.08, -0.62, 0.03, 0.03, 0.78, 'dark', 4, 0],
      [0.055, -0.03, -0.62, 0.03, 0.03, 0.78, 'dark', 4, 0],
      [-0.055, -0.03, -0.62, 0.03, 0.03, 0.78, 'dark', 4, 0],
      [0, 0.03, -0.30, 0.135, 0.055, 0.05, 'glow', 6, 2],
      [0, 0.03, -0.52, 0.135, 0.06, 0.05, 'glow', 6, 2],
      [0, 0.03, -0.74, 0.135, 0.07, 0.05, 'accent', 4, 0],
      [0, 0.03, -0.95, 0.14, 0.08, 0.06, 'glow', 6, 2],
      [0, 0.03, -1.02, 0.05, 0.05, 0.08, 'accent', 4, 0],
      [0, 0.095, -0.12, 0.04, 0.05, 0.34, 'accent', 4, 0],
      [0, -0.02, 0.14, 0.085, 0.13, 0.28, 'dark', 4, 0],
      [0, -0.02, 0.22, 0.07, 0.06, 0.08, 'glow', 6, 1],
      [0.05, -0.1, -0.14, 0.1, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, 0.02, 0.10, 0.11, 0.14, 'glove', 4, 0],
      [0.09, -0.16, 0.28, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    op_mega_launcher: [
      [0, 0.03, 0.0, 0.16, 0.16, 0.9, 'body', 4, 0],
      [0, 0.03, -0.46, 0.20, 0.20, 0.14, 'dark', 4, 0],
      [0, 0.03, -0.60, 0.14, 0.14, 0.18, 'dark', 4, 0],
      [0, 0.03, -0.78, 0.235, 0.235, 0.16, 'accent', 4, 0],
      [0, 0.03, -0.89, 0.16, 0.16, 0.08, 'glow', 6, 2],
      [0, 0.03, 0.46, 0.21, 0.21, 0.12, 'dark', 4, 0],
      [0, 0.03, 0.55, 0.14, 0.14, 0.06, 'glow', 6, 1],
      [0, 0.17, -0.3, 0.08, 0.06, 0.24, 'glow', 6, 1],
      [0, -0.15, -0.08, 0.07, 0.16, 0.09, 'body', 4, 0],
      [0.06, -0.1, -0.1, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [-0.01, -0.1, 0.1, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.1, -0.18, 0.28, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    op_gold_minigun: [
      [0, 0.01, -0.10, 0.17, 0.18, 0.36, 'accent', 4, 0],
      [0, 0.01, -0.36, 0.13, 0.13, 0.15, 'body', 4, 0],
      [0, 0.01, -0.60, 0.05, 0.05, 0.4, 'accent', 4, 0],
      [0.055, 0.01, -0.60, 0.035, 0.035, 0.4, 'accent', 4, 0],
      [-0.055, 0.01, -0.60, 0.035, 0.035, 0.4, 'accent', 4, 0],
      [0.035, 0.065, -0.60, 0.03, 0.03, 0.4, 'body', 4, 0],
      [-0.035, -0.045, -0.60, 0.03, 0.03, 0.4, 'body', 4, 0],
      [0, 0.01, -0.80, 0.10, 0.10, 0.05, 'glow', 6, 2],
      [0, 0.12, -0.16, 0.055, 0.045, 0.28, 'body', 4, 0],
      [0, -0.2, 0.0, 0.24, 0.22, 0.26, 'accent', 4, 0],
      [0, -0.2, 0.0, 0.25, 0.06, 0.27, 'glow', 6, 1],
      [0.05, -0.1, 0.16, 0.11, 0.12, 0.13, 'glove', 4, 0],
      [-0.02, -0.09, -0.3, 0.11, 0.12, 0.14, 'glove', 4, 0],
      [0.1, -0.16, 0.32, 0.12, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    op_lightsaber: [
      [0, 0, 0.16, 0.062, 0.07, 0.24, 'dark', 4, 0],
      [0, 0, 0.05, 0.075, 0.085, 0.05, 'accent', 4, 0],
      [0, 0, -0.02, 0.085, 0.095, 0.035, 'body', 4, 0],
      [0, 0, -0.06, 0.06, 0.07, 0.05, 'dark', 4, 0],
      [0, 0, -0.56, 0.05, 0.05, 0.98, 'glow', 6, 2],
      [0, 0, -0.56, 0.09, 0.09, 0.94, 'glow', 6, 1],
      [0, 0, -1.06, 0.035, 0.035, 0.08, 'glow', 6, 2],
      [0.03, -0.04, 0.18, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.06, -0.14, 0.34, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    op_blackhole_grenade: [
      [0, 0.02, -0.02, 0.18, 0.2, 0.18, 'dark', 4, 0],
      [0, 0.02, -0.02, 0.14, 0.14, 0.14, 'glow', 6, 2],
      [0, 0.02, -0.02, 0.21, 0.04, 0.21, 'accent', 4, 0],
      [0, 0.13, -0.02, 0.07, 0.05, 0.07, 'accent', 4, 0],
      [0.07, 0.15, -0.02, 0.07, 0.03, 0.03, 'glow', 6, 2],
      [0.07, -0.05, 0.05, 0.11, 0.12, 0.14, 'glove', 4, 0]
    ],
    op_plasma_pistol: [
      [0, 0.03, -0.20, 0.085, 0.10, 0.36, 'body', 4, 0],
      [0, 0.075, -0.24, 0.05, 0.03, 0.26, 'accent', 4, 0],
      [0, 0.03, -0.40, 0.065, 0.065, 0.06, 'dark', 4, 0],
      [0, 0.03, -0.435, 0.05, 0.05, 0.02, 'glow', 6, 2],
      [0, 0.03, -0.28, 0.09, 0.035, 0.04, 'glow', 6, 2],
      [0, -0.09, 0.0, 0.06, 0.15, 0.09, 'dark', 4, 0],
      [0.045, 0.03, -0.22, 0.012, 0.02, 0.2, 'glow', 6, 1],
      [-0.045, 0.03, -0.22, 0.012, 0.02, 0.16, 'accent', 6, 1],
      [0.05, -0.1, 0.05, 0.10, 0.11, 0.13, 'glove', 4, 0],
      [0.09, -0.16, 0.22, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ],
    op_annihilator: [
      [0, 0.02, -0.02, 0.19, 0.23, 0.19, 'body', 4, 0],
      [0, 0.02, -0.02, 0.21, 0.06, 0.21, 'accent', 4, 0],
      [0, 0.02, -0.12, 0.12, 0.12, 0.05, 'glow', 6, 2],
      [0, 0.02, 0.08, 0.12, 0.12, 0.05, 'glow', 6, 2],
      [0, 0.14, -0.02, 0.08, 0.05, 0.08, 'dark', 4, 0],
      [0, 0.18, -0.02, 0.2, 0.03, 0.03, 'accent', 4, 0],
      [0.07, -0.05, 0.05, 0.11, 0.12, 0.14, 'glove', 4, 0],
      [0.1, -0.16, 0.24, 0.11, 0.12, 0.2, 'sleeve', 4, 0]
    ]
  };
  var VM_MUZZLE = {
    ar: [0, 0.03, -0.73], sniper: [0, 0.03, -1.13], shotgun: [0, 0.045, -0.84], katana: [0, 0, -0.98], knife: [0, 0, -0.36],
    grenade: [0, 0.1, -0.1], smg: [0, 0.03, -0.56], revolver: [0, 0.02, -0.60], minigun: [0, 0.01, -0.72], bow: [0, 0, -0.98],
    rpg: [0, 0.03, -0.72], railgun: [0, 0.03, -1.02],
    pistol: [0, 0.02, -0.52], burst: [0, 0.02, -0.74], deagle: [0, 0.02, -0.7], crossbow: [0, 0.0, -1.0], flare: [0, 0.02, -0.76],
    freeze: [0, 0.02, -0.68], hammer: [0, 0, -0.92], plasma: [0, 0.02, -0.78], dual: [0.19, 0.02, -0.54], db: [0, 0.0, -0.78],
    auto_shot: [0, 0.045, -0.86], lmg: [0, 0.02, -0.96], sniper_auto: [0, 0.02, -1.06], axe: [0, 0.05, -0.88],
    flamethrower: [0, 0.03, -0.78], laser: [0, 0.06, -0.88], silenced: [0, 0.02, -0.76], tac_ar: [0, 0.02, -0.75], ak: [0, 0.02, -0.74],
    p90: [0, 0.02, -0.62], ump: [0, 0.02, -0.64], pump: [0, 0.04, -0.9], sawed: [0, 0.0, -0.62], rail_pistol: [0, 0.055, -0.84],
    ice_staff: [0, 0, -1.0], plasma_rpg: [0, 0.03, -0.95], shuriken: [0, 0, -0.34], baseball: [0, 0.02, -0.92],
    op_railgun: [0, 0.03, -1.08], op_mega_launcher: [0, 0.03, -0.98], op_gold_minigun: [0, 0.01, -0.86],
    op_lightsaber: [0, 0, -1.1], op_blackhole_grenade: [0, 0.1, -0.1], op_plasma_pistol: [0, 0.03, -0.5], op_annihilator: [0, 0.1, -0.1],
    op_orbital_laser: [0, 0.03, -1.04], op_star_blaster: [0, 0.02, -0.8]
  };

  /* ---- v3: weapon class viewmodel enrichment (optics, rails, grips, brakes, glowing cores) ---- */
  var VM_CLASSES = {
    ar: 'rifle', burst: 'rifle', tac_ar: 'rifle', ak: 'rifle', lmg: 'heavy', minigun: 'heavy',
    smg: 'smg', p90: 'smg', ump: 'smg',
    pistol: 'pistol', silenced: 'pistol', deagle: 'pistol', revolver: 'pistol', dual: 'pistol', rail_pistol: 'pistol',
    sniper: 'sniper', sniper_auto: 'sniper', crossbow: 'sniper', bow: 'bow',
    shotgun: 'shotgun', auto_shot: 'shotgun', db: 'shotgun', pump: 'shotgun', sawed: 'shotgun',
    katana: 'melee', knife: 'melee', hammer: 'melee', axe: 'melee', baseball: 'melee',
    rpg: 'launcher', plasma_rpg: 'launcher', flamethrower: 'launcher',
    plasma: 'energy', laser: 'energy', freeze: 'energy', flare: 'energy', ice_staff: 'energy', shuriken: 'energy',
    grenade: 'grenade',
    op_railgun: 'sniper', op_mega_launcher: 'launcher', op_gold_minigun: 'heavy', op_lightsaber: 'melee',
    op_blackhole_grenade: 'grenade', op_plasma_pistol: 'pistol', op_annihilator: 'grenade',
    carbine: 'rifle', scout: 'sniper', vector: 'smg', striker: 'shotgun', hunting: 'sniper', machete: 'melee', tesla: 'energy', gl: 'launcher',
    op_orbital_laser: 'sniper', op_star_blaster: 'energy'
  };
  function vmClassOf(wid) { return VM_CLASSES[wid] || 'rifle'; }
  // v5.0 — new weapons reuse a close existing viewmodel model (no extra geometry assets needed)
  var VM_ALIAS = { carbine: 'ar', scout: 'sniper', vector: 'smg', striker: 'shotgun', hunting: 'sniper', machete: 'knife', tesla: 'laser', gl: 'rpg', op_orbital_laser: 'railgun', op_star_blaster: 'plasma' };
  var VM_WOOD = { ak: 1, pump: 1, sawed: 1, db: 1, crossbow: 1, bow: 1, ice_staff: 1, baseball: 1, sniper: 1, sniper_auto: 1, shotgun: 1, flamethrower: 1 };
  function mixHexJS(a, b, t) {
    function p6(h) { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
    var ca = p6(a), cb = p6(b);
    function h2(n) { n = Math.round(clamp(n, 0, 255)); return (n < 16 ? '0' : '') + n.toString(16); }
    return '#' + h2(ca[0] + (cb[0] - ca[0]) * t) + h2(ca[1] + (cb[1] - ca[1]) * t) + h2(ca[2] + (cb[2] - ca[2]) * t);
  }
  // extra parts: [x,y,z, w,h,d, colorTag, tile, em]
  var VM_EXTRAS = {
    rifle: [
      [0, 0.108, -0.22, 0.04, 0.024, 0.40, 'steel', 15, 0],
      [0, 0.128, -0.03, 0.032, 0.032, 0.05, 'dark', 4, 0],
      [0, 0.128, -0.41, 0.026, 0.036, 0.045, 'dark', 4, 0],
      [0, 0.152, -0.41, 0.02, 0.016, 0.02, 'glow', 6, 2],
      [0, 0.142, -0.20, 0.045, 0.032, 0.09, 'dark', 4, 0],
      [0, 0.152, -0.20, 0.026, 0.014, 0.026, 'glow', 6, 1],
      [0, -0.10, -0.34, 0.05, 0.11, 0.06, 'dark', 4, 0],
      [0, -0.155, -0.34, 0.06, 0.03, 0.075, 'accent', 4, 0],
      [0, 0.02, -0.725, 0.088, 0.088, 0.055, 'steel', 4, 0],
      [0, 0.02, -0.756, 0.05, 0.05, 0.014, 'glow', 6, 2],
      [0.052, 0.02, -0.62, 0.012, 0.05, 0.12, 'accent', 4, 0],
      [-0.052, 0.02, -0.62, 0.012, 0.05, 0.12, 'accent', 4, 0],
      [0, -0.04, -0.20, 0.012, 0.022, 0.30, 'glow', 6, 1]
    ],
    smg: [
      [0, 0.098, -0.19, 0.038, 0.022, 0.30, 'steel', 15, 0],
      [0, 0.115, -0.32, 0.026, 0.032, 0.04, 'dark', 4, 0],
      [0, 0.135, -0.32, 0.018, 0.015, 0.018, 'glow', 6, 2],
      [0, -0.105, -0.31, 0.045, 0.09, 0.055, 'dark', 4, 0],
      [0, 0.03, -0.585, 0.075, 0.075, 0.045, 'steel', 4, 0],
      [0, 0.03, -0.61, 0.045, 0.045, 0.012, 'glow', 6, 2],
      [0.05, 0.02, -0.44, 0.012, 0.04, 0.12, 'accent', 4, 0],
      [-0.05, 0.02, -0.44, 0.012, 0.04, 0.12, 'accent', 4, 0],
      [0, -0.03, -0.15, 0.012, 0.02, 0.24, 'glow', 6, 1]
    ],
    pistol: [
      [0, 0.078, -0.26, 0.045, 0.02, 0.30, 'steel', 15, 0],
      [0, 0.094, -0.38, 0.022, 0.03, 0.035, 'dark', 4, 0],
      [0, 0.112, -0.38, 0.014, 0.014, 0.014, 'glow', 6, 2],
      [0, -0.03, -0.34, 0.055, 0.045, 0.10, 'dark', 4, 0],
      [0, -0.03, -0.395, 0.03, 0.03, 0.02, 'glow', 6, 1],
      [0.042, 0.02, -0.30, 0.01, 0.03, 0.18, 'accent', 4, 0],
      [-0.042, 0.02, -0.30, 0.01, 0.03, 0.18, 'accent', 4, 0]
    ],
    sniper: [
      [0, 0.135, -0.28, 0.05, 0.022, 0.22, 'steel', 15, 0],
      [0, 0.205, -0.20, 0.03, 0.03, 0.03, 'dark', 4, 0],
      [0, 0.225, -0.20, 0.02, 0.014, 0.02, 'glow', 6, 2],
      [-0.06, -0.09, -0.72, 0.024, 0.024, 0.34, 'dark', 4, 0],
      [0.06, -0.09, -0.72, 0.024, 0.024, 0.34, 'dark', 4, 0],
      [-0.05, -0.15, -0.90, 0.045, 0.022, 0.24, 'steel', 4, 0],
      [0.05, -0.15, -0.90, 0.045, 0.022, 0.24, 'steel', 4, 0],
      [0, 0.135, -0.57, 0.11, 0.11, 0.045, 'steel', 4, 0],
      [0, 0.07, -0.03, 0.10, 0.045, 0.16, 'dark', 4, 0],
      [0, 0.02, -1.125, 0.062, 0.062, 0.07, 'steel', 4, 0],
      [0, 0.02, -1.165, 0.036, 0.036, 0.012, 'glow', 6, 2],
      [0.052, 0.03, -0.92, 0.012, 0.03, 0.20, 'glow', 6, 1]
    ],
    shotgun: [
      [0, 0.095, -0.60, 0.05, 0.022, 0.34, 'steel', 15, 0],
      [0, 0.04, -0.86, 0.088, 0.088, 0.055, 'steel', 4, 0],
      [0, 0.04, -0.895, 0.048, 0.048, 0.012, 'glow', 6, 2],
      [-0.085, -0.01, -0.16, 0.035, 0.11, 0.20, 'dark', 4, 0],
      [-0.085, -0.01, -0.10, 0.045, 0.05, 0.05, 'accent', 4, 0],
      [-0.085, -0.01, -0.18, 0.045, 0.05, 0.05, 'accent', 4, 0],
      [0.085, 0.02, -0.30, 0.02, 0.04, 0.18, 'glow', 6, 1],
      [0, -0.05, -0.56, 0.115, 0.02, 0.26, 'steel', 4, 0]
    ],
    melee: [
      [0, 0, 0.155, 0.062, 0.072, 0.035, 'steel', 4, 0],
      [0, 0, 0.195, 0.062, 0.072, 0.045, 'accent', 4, 0],
      [0, 0, 0.26, 0.062, 0.072, 0.045, 'dark', 4, 0],
      [0, 0, 0.325, 0.068, 0.078, 0.035, 'steel', 4, 0],
      [0, 0, 0.36, 0.075, 0.085, 0.04, 'wood', 4, 0],
      [0, 0.04, 0.10, 0.02, 0.016, 0.07, 'glow', 6, 1]
    ],
    heavy: [
      [0, 0.03, -0.52, 0.15, 0.05, 0.08, 'steel', 4, 0],
      [0, 0.03, -0.66, 0.16, 0.06, 0.06, 'steel', 4, 0],
      [0.10, -0.02, -0.12, 0.07, 0.14, 0.20, 'dark', 4, 0],
      [0.10, 0.03, -0.12, 0.075, 0.03, 0.21, 'accent', 4, 0],
      [0, 0.125, -0.16, 0.05, 0.04, 0.26, 'steel', 15, 0],
      [0, 0.155, -0.26, 0.03, 0.03, 0.04, 'glow', 6, 2],
      [0, 0.03, -0.38, 0.014, 0.03, 0.32, 'glow', 6, 1]
    ],
    launcher: [
      [0, 0.155, -0.14, 0.05, 0.04, 0.20, 'steel', 4, 0],
      [0, 0.18, -0.22, 0.03, 0.03, 0.04, 'glow', 6, 2],
      [0, 0.03, -0.34, 0.17, 0.17, 0.035, 'steel', 4, 0],
      [0, 0.03, -0.52, 0.17, 0.17, 0.035, 'steel', 4, 0],
      [0, -0.12, -0.20, 0.045, 0.12, 0.06, 'dark', 4, 0],
      [0, 0.03, 0.0, 0.03, 0.03, 0.36, 'glow', 6, 1],
      [0.12, 0.03, 0.06, 0.03, 0.10, 0.10, 'accent', 4, 0],
      [-0.12, 0.03, 0.06, 0.03, 0.10, 0.10, 'accent', 4, 0]
    ],
    energy: [
      [0, 0.05, -0.33, 0.075, 0.075, 0.03, 'steel', 4, 0],
      [0, 0.05, -0.42, 0.055, 0.055, 0.025, 'glow', 6, 2],
      [0, 0.05, -0.50, 0.075, 0.075, 0.03, 'steel', 4, 0],
      [0, 0.05, -0.58, 0.055, 0.055, 0.025, 'glow', 6, 2],
      [0.075, 0.0, -0.10, 0.035, 0.10, 0.16, 'dark', 4, 0],
      [0.075, 0.03, -0.10, 0.04, 0.03, 0.16, 'glow', 6, 1],
      [-0.075, 0.0, -0.10, 0.035, 0.08, 0.14, 'accent', 4, 0],
      [0, 0.075, 0.0, 0.012, 0.016, 0.24, 'glow', 6, 1]
    ],
    bow: [
      [0.02, 0.14, -0.02, 0.05, 0.05, 0.07, 'steel', 4, 0],
      [0.02, -0.14, -0.02, 0.05, 0.05, 0.07, 'steel', 4, 0],
      [0.02, 0.0, -0.14, 0.035, 0.085, 0.07, 'dark', 4, 0],
      [0.02, 0.10, -0.34, 0.02, 0.02, 0.14, 'glow', 6, 1]
    ],
    grenade: [
      [0, 0.125, -0.02, 0.10, 0.03, 0.03, 'steel', 4, 0],
      [0.09, 0.11, -0.02, 0.035, 0.035, 0.035, 'glow', 6, 2],
      [0, 0.02, -0.02, 0.185, 0.03, 0.185, 'steel', 4, 0]
    ]
  };
  var VM_EXTRAS_W = {
    knife: [
      [0, 0, 0.235, 0.058, 0.066, 0.03, 'steel', 4, 0],
      [0, 0.02, -0.24, 0.014, 0.022, 0.14, 'glow', 6, 2],
      [0, -0.03, -0.18, 0.012, 0.03, 0.16, 'accent', 6, 1]
    ],
    katana: [
      [0, 0, 0.20, 0.064, 0.074, 0.035, 'steel', 4, 0],
      [0, 0, 0.25, 0.064, 0.074, 0.05, 'accent', 4, 0],
      [0, 0, 0.31, 0.064, 0.074, 0.05, 'dark', 4, 0],
      [0, 0, -0.02, 0.19, 0.05, 0.035, 'steel', 4, 0],
      [0, 0, -0.30, 0.022, 0.022, 0.44, 'glow', 6, 2]
    ],
    shuriken: [
      [0, 0.0, -0.34, 0.14, 0.05, 0.14, 'glow', 6, 1],
      [0.02, -0.04, 0.12, 0.05, 0.06, 0.05, 'steel', 4, 0]
    ]
  };


  /* ============================================================
     v7.0 — UPGRADED 3D WEAPON VIEWMODELS: detail kit per weapon class
     (picatinny rail teeth, iron/red-dot sights, charging handles, mag plates,
      suppressors/muzzle brakes, foregrips, lasers, frequency coils, glowing OP cores)
     Every added part uses the skin tags (dark/body/accent/steel/glow) so all 10 skins
     wrap around the upgraded parts identically.
     ============================================================ */
  var VM_DETAIL = {
    rifle: [
      [0, 0.142, -0.05, 0.038, 0.02, 0.04, 'steel', 4, 0], [0, 0.142, -0.12, 0.038, 0.02, 0.04, 'steel', 4, 0],
      [0, 0.142, -0.19, 0.038, 0.02, 0.04, 'steel', 4, 0], [0, 0.142, -0.26, 0.038, 0.02, 0.04, 'steel', 4, 0],
      [0, 0.142, -0.33, 0.038, 0.02, 0.04, 'steel', 4, 0], [0, 0.142, -0.40, 0.038, 0.02, 0.04, 'steel', 4, 0],
      [0, 0.168, -0.05, 0.042, 0.03, 0.016, 'dark', 4, 0], [0, 0.172, -0.05, 0.02, 0.02, 0.012, 'glow', 6, 1],
      [0, 0.172, -0.50, 0.018, 0.05, 0.02, 'steel', 4, 0], [0, 0.196, -0.50, 0.042, 0.014, 0.02, 'glow', 6, 1],
      [0.062, 0.10, -0.10, 0.045, 0.022, 0.06, 'steel', 4, 0],
      [0.052, 0.072, -0.24, 0.012, 0.04, 0.10, 'dark', 4, 0],
      [0, -0.115, -0.46, 0.045, 0.11, 0.09, 'dark', 4, 0], [0, -0.10, -0.40, 0.05, 0.06, 0.10, 'steel', 4, 0],
      [0, -0.275, -0.10, 0.07, 0.035, 0.115, 'accent', 4, 0],
      [0, -0.18, -0.10, 0.066, 0.012, 0.106, 'steel', 4, 0], [0, -0.22, -0.10, 0.066, 0.012, 0.106, 'steel', 4, 0],
      [0.03, 0.03, -0.765, 0.02, 0.05, 0.065, 'steel', 4, 0], [-0.03, 0.03, -0.765, 0.02, 0.05, 0.065, 'steel', 4, 0],
      [0, 0.03, -0.80, 0.04, 0.04, 0.03, 'glow', 6, 2],
      [0.055, 0.0, -0.50, 0.03, 0.035, 0.10, 'dark', 4, 0], [0.055, 0.0, -0.56, 0.018, 0.018, 0.02, 'glow', 6, 2],
      [0.047, 0.045, -0.36, 0.008, 0.02, 0.18, 'glow', 6, 1], [-0.047, 0.045, -0.36, 0.008, 0.02, 0.18, 'glow', 6, 1]
    ],
    smg: [
      [0, 0.108, -0.05, 0.036, 0.02, 0.04, 'steel', 4, 0], [0, 0.108, -0.12, 0.036, 0.02, 0.04, 'steel', 4, 0],
      [0, 0.108, -0.19, 0.036, 0.02, 0.04, 'steel', 4, 0], [0, 0.108, -0.26, 0.036, 0.02, 0.04, 'steel', 4, 0],
      [0, 0.14, -0.20, 0.06, 0.05, 0.03, 'dark', 4, 0], [0, 0.155, -0.20, 0.032, 0.03, 0.02, 'glow', 6, 2],
      [0.034, 0.145, -0.20, 0.012, 0.06, 0.03, 'dark', 4, 0], [-0.034, 0.145, -0.20, 0.012, 0.06, 0.03, 'dark', 4, 0],
      [0, 0.03, -0.585, 0.072, 0.072, 0.10, 'dark', 4, 0], [0, 0.03, -0.63, 0.078, 0.03, 0.03, 'steel', 4, 0],
      [0, -0.19, -0.34, 0.045, 0.12, 0.06, 'dark', 4, 0], [0, -0.25, -0.10, 0.052, 0.05, 0.082, 'accent', 4, 0],
      [0.03, 0.02, 0.06, 0.014, 0.05, 0.14, 'steel', 4, 0], [-0.03, 0.02, 0.06, 0.014, 0.05, 0.14, 'steel', 4, 0],
      [0, 0.102, -0.05, 0.03, 0.03, 0.05, 'steel', 4, 0],
      [0.05, 0.02, -0.36, 0.028, 0.03, 0.08, 'dark', 4, 0], [0.05, 0.02, -0.405, 0.016, 0.016, 0.02, 'glow', 6, 2],
      [0.045, 0.05, -0.24, 0.008, 0.018, 0.16, 'glow', 6, 1], [-0.045, 0.05, -0.24, 0.008, 0.018, 0.16, 'accent', 6, 1]
    ],
    pistol: [
      [0.048, 0.03, -0.12, 0.012, 0.05, 0.012, 'accent', 4, 0], [0.048, 0.03, -0.16, 0.012, 0.05, 0.012, 'accent', 4, 0],
      [0.048, 0.03, -0.20, 0.012, 0.05, 0.012, 'accent', 4, 0],
      [0, 0.106, -0.06, 0.036, 0.022, 0.02, 'dark', 4, 0], [0, 0.11, -0.06, 0.01, 0.02, 0.01, 'glow', 6, 1],
      [0, 0.102, -0.46, 0.016, 0.022, 0.02, 'steel', 4, 0],
      [0, -0.035, -0.36, 0.04, 0.025, 0.16, 'dark', 4, 0],
      [0, -0.052, -0.31, 0.042, 0.012, 0.025, 'steel', 4, 0], [0, -0.052, -0.37, 0.042, 0.012, 0.025, 'steel', 4, 0], [0, -0.052, -0.43, 0.042, 0.012, 0.025, 'steel', 4, 0],
      [0, 0.02, -0.525, 0.046, 0.046, 0.03, 'glow', 6, 2],
      [0, -0.055, -0.06, 0.035, 0.03, 0.08, 'dark', 4, 0],
      [0.04, 0.04, -0.30, 0.01, 0.016, 0.16, 'glow', 6, 1], [-0.04, 0.04, -0.30, 0.01, 0.016, 0.16, 'glow', 6, 1]
    ],
    sniper: [
      [0, 0.135, -0.585, 0.115, 0.115, 0.03, 'steel', 4, 0], [0, 0.135, -0.605, 0.086, 0.086, 0.02, 'glow', 6, 2],
      [0.062, 0.135, -0.30, 0.03, 0.03, 0.03, 'dark', 4, 0], [0, 0.20, -0.30, 0.03, 0.03, 0.03, 'dark', 4, 0],
      [0.06, 0.06, -0.02, 0.05, 0.02, 0.08, 'steel', 4, 0], [0.10, 0.045, 0.0, 0.03, 0.03, 0.03, 'steel', 4, 0],
      [0, 0.085, 0.18, 0.06, 0.045, 0.16, 'dark', 4, 0],
      [0.055, -0.14, -0.80, 0.02, 0.22, 0.02, 'steel', 4, 0], [-0.055, -0.14, -0.80, 0.02, 0.22, 0.02, 'steel', 4, 0],
      [0.07, -0.255, -0.80, 0.035, 0.02, 0.05, 'dark', 4, 0], [-0.07, -0.255, -0.80, 0.035, 0.02, 0.05, 'dark', 4, 0],
      [0.05, 0.02, -0.34, 0.012, 0.03, 0.24, 'glow', 6, 1],
      [0, 0.03, -1.115, 0.088, 0.088, 0.05, 'steel', 4, 0], [0.03, 0.03, -1.125, 0.02, 0.03, 0.03, 'glow', 6, 2], [-0.03, 0.03, -1.125, 0.02, 0.03, 0.03, 'glow', 6, 2],
      [0, -0.29, -0.16, 0.06, 0.02, 0.09, 'steel', 4, 0],
      [0.052, 0.03, -0.92, 0.01, 0.024, 0.20, 'glow', 6, 1]
    ],
    shotgun: [
      [0, 0.098, -0.55, 0.022, 0.018, 0.46, 'steel', 4, 0],
      [0, 0.122, -0.80, 0.024, 0.024, 0.024, 'glow', 6, 2],
      [-0.065, -0.02, -0.10, 0.035, 0.06, 0.05, 'accent', 4, 0], [-0.065, -0.02, -0.17, 0.035, 0.06, 0.05, 'accent', 4, 0], [-0.065, -0.02, -0.24, 0.035, 0.06, 0.05, 'accent', 4, 0],
      [0, -0.03, -0.50, 0.09, 0.07, 0.025, 'dark', 4, 0], [0, -0.03, -0.56, 0.09, 0.07, 0.025, 'dark', 4, 0], [0, -0.03, -0.62, 0.09, 0.07, 0.025, 'dark', 4, 0],
      [0, 0.06, -0.50, 0.06, 0.025, 0.30, 'dark', 4, 0],
      [0, -0.03, 0.318, 0.095, 0.16, 0.025, 'dark', 4, 0],
      [0, 0.04, -0.858, 0.086, 0.086, 0.04, 'steel', 4, 0], [0, 0.04, -0.876, 0.05, 0.05, 0.02, 'glow', 6, 2],
      [0.06, -0.02, -0.72, 0.03, 0.035, 0.08, 'dark', 4, 0], [0.06, -0.02, -0.77, 0.022, 0.022, 0.015, 'glow', 6, 2],
      [0.07, 0.0, -0.24, 0.03, 0.06, 0.22, 'glow', 6, 1]
    ],
    melee: [
      [0, 0.031, -0.12, 0.03, 0.012, 0.32, 'steel', 4, 0],
      [0, 0, 0.06, 0.135, 0.04, 0.02, 'steel', 4, 0],
      [0, 0, 0.24, 0.06, 0.066, 0.03, 'accent', 4, 0],
      [0, 0, -0.10, 0.008, 0.016, 0.22, 'glow', 6, 1],
      [0, -0.04, 0.22, 0.03, 0.03, 0.02, 'dark', 4, 0],
      [0, 0, 0.16, 0.054, 0.06, 0.02, 'dark', 4, 0], [0, 0, 0.19, 0.054, 0.06, 0.02, 'dark', 4, 0]
    ],
    blunt: [
      [0, 0, 0.20, 0.06, 0.066, 0.03, 'accent', 4, 0], [0, 0, 0.10, 0.06, 0.066, 0.02, 'accent', 4, 0],
      [0, 0, -0.30, 0.065, 0.07, 0.03, 'steel', 4, 0],
      [0, 0.05, -0.60, 0.04, 0.03, 0.04, 'glow', 6, 2],
      [0, 0.02, -0.78, 0.24, 0.04, 0.16, 'steel', 4, 0],
      [0, -0.02, 0.02, 0.062, 0.07, 0.04, 'dark', 4, 0]
    ],
    heavy: [
      [0.0, -0.14, -0.24, 0.05, 0.045, 0.035, 'accent', 4, 0], [0.0, -0.17, -0.29, 0.05, 0.045, 0.035, 'accent', 4, 0],
      [0.0, -0.19, -0.34, 0.05, 0.045, 0.035, 'accent', 4, 0], [0.0, -0.19, -0.34, 0.02, 0.02, 0.04, 'glow', 6, 1],
      [0, 0.075, -0.52, 0.05, 0.025, 0.05, 'steel', 4, 0], [0, 0.075, -0.62, 0.05, 0.025, 0.05, 'steel', 4, 0],
      [0, 0.075, -0.72, 0.05, 0.025, 0.05, 'steel', 4, 0], [0, 0.075, -0.82, 0.05, 0.025, 0.05, 'steel', 4, 0],
      [0, 0.14, -0.24, 0.04, 0.03, 0.22, 'dark', 4, 0],
      [0, -0.27, -0.12, 0.12, 0.03, 0.12, 'steel', 4, 0],
      [0, 0.02, -0.90, 0.09, 0.09, 0.04, 'steel', 4, 0],
      [0.05, 0.02, -0.92, 0.022, 0.03, 0.03, 'glow', 6, 2], [-0.05, 0.02, -0.92, 0.022, 0.03, 0.03, 'glow', 6, 2],
      [0, -0.20, -0.50, 0.045, 0.06, 0.05, 'dark', 4, 0],
      [0, 0.05, -0.36, 0.06, 0.03, 0.14, 'glow', 6, 2],
      [0.105, 0.02, -0.30, 0.01, 0.02, 0.24, 'glow', 6, 1], [-0.105, 0.02, -0.30, 0.01, 0.02, 0.24, 'glow', 6, 1]
    ],
    launcher: [
      [0, 0.03, -0.20, 0.165, 0.165, 0.035, 'steel', 4, 0], [0, 0.03, 0.25, 0.155, 0.155, 0.035, 'steel', 4, 0],
      [0, 0.16, -0.30, 0.03, 0.09, 0.02, 'dark', 4, 0], [0, 0.20, -0.30, 0.06, 0.02, 0.02, 'steel', 4, 0],
      [0, -0.12, -0.05, 0.05, 0.04, 0.08, 'dark', 4, 0],
      [0, 0.03, 0.40, 0.11, 0.11, 0.05, 'glow', 6, 1],
      [0, 0.03, -0.86, 0.145, 0.145, 0.04, 'steel', 4, 0],
      [0.09, 0.03, -0.10, 0.012, 0.03, 0.30, 'glow', 6, 1], [-0.09, 0.03, -0.10, 0.012, 0.03, 0.30, 'accent', 4, 0]
    ],
    energy: [
      [0, 0.06, -0.30, 0.09, 0.09, 0.03, 'steel', 4, 0], [0, 0.06, -0.30, 0.06, 0.06, 0.036, 'glow', 6, 2],
      [0, 0.06, -0.42, 0.09, 0.09, 0.03, 'steel', 4, 0], [0, 0.06, -0.42, 0.06, 0.06, 0.036, 'glow', 6, 2],
      [0, 0.06, -0.54, 0.09, 0.09, 0.03, 'steel', 4, 0], [0, 0.06, -0.54, 0.06, 0.06, 0.036, 'glow', 6, 2],
      [0.06, 0.02, -0.10, 0.015, 0.08, 0.14, 'dark', 4, 0], [-0.06, 0.02, -0.10, 0.015, 0.08, 0.14, 'dark', 4, 0],
      [0, 0.13, -0.10, 0.04, 0.05, 0.12, 'glow', 6, 2],
      [0, 0.05, -0.81, 0.082, 0.082, 0.03, 'steel', 4, 0], [0, 0.05, -0.835, 0.055, 0.055, 0.02, 'glow', 6, 2],
      [0, 0.02, -0.40, 0.012, 0.02, 0.30, 'glow', 6, 1]
    ],
    bow: [
      [0.02, 0.0, -0.08, 0.03, 0.03, 0.04, 'glow', 6, 2],
      [0.02, 0.0, -0.14, 0.03, 0.03, 0.10, 'dark', 4, 0],
      [0.02, 0.0, -0.99, 0.06, 0.06, 0.03, 'glow', 6, 2],
      [0.10, 0.0, -0.06, 0.035, 0.20, 0.05, 'dark', 4, 0],
      [0.10, 0.11, -0.06, 0.03, 0.03, 0.03, 'accent', 4, 0], [0.10, -0.11, -0.06, 0.03, 0.03, 0.03, 'accent', 4, 0],
      [0.02, 0.0, 0.09, 0.02, 0.05, 0.05, 'accent', 4, 0]
    ],
    grenade: [
      [0.10, 0.11, -0.02, 0.035, 0.012, 0.035, 'steel', 4, 0], [0.02, 0.15, 0.02, 0.02, 0.02, 0.10, 'steel', 4, 0],
      [0, 0.02, -0.02, 0.185, 0.03, 0.185, 'steel', 4, 0], [0, 0.13, -0.02, 0.05, 0.03, 0.05, 'dark', 4, 0],
      [0, 0.02, -0.10, 0.08, 0.08, 0.012, 'glow', 6, 2]
    ]
  };
  /* v7.0 — extra glowing energy cores / fins / coils for ALL 9 owner OP weapons (plus aliases) */
  var VM_OP_KIT = {
    op_railgun: [
      [0, 0.03, -0.40, 0.16, 0.07, 0.04, 'glow', 6, 2], [0, 0.03, -0.64, 0.16, 0.08, 0.04, 'glow', 6, 2],
      [0, 0.03, -0.86, 0.15, 0.09, 0.04, 'glow', 6, 2], [0.055, 0.09, -0.10, 0.035, 0.06, 0.22, 'glow', 6, 2],
      [0, 0.12, -0.15, 0.05, 0.03, 0.28, 'accent', 4, 0], [0, 0.03, -1.06, 0.12, 0.12, 0.03, 'glow', 6, 2],
      [0, 0.15, -0.40, 0.03, 0.02, 0.05, 'steel', 4, 0], [0, 0.15, -0.52, 0.03, 0.02, 0.05, 'steel', 4, 0],
      [0.07, 0.03, -0.26, 0.012, 0.03, 0.16, 'glow', 6, 1], [-0.07, 0.03, -0.26, 0.012, 0.03, 0.16, 'glow', 6, 1],
      [0.07, 0.03, -0.80, 0.012, 0.03, 0.16, 'glow', 6, 1], [-0.07, 0.03, -0.80, 0.012, 0.03, 0.16, 'glow', 6, 1]
    ],
    op_mega_launcher: [
      [0.12, 0.03, -0.52, 0.03, 0.18, 0.12, 'accent', 4, 0], [-0.12, 0.03, -0.52, 0.03, 0.18, 0.12, 'accent', 4, 0],
      [0, 0.03, -0.66, 0.17, 0.17, 0.05, 'glow', 6, 2], [0, 0.03, -0.84, 0.26, 0.26, 0.04, 'accent', 4, 0],
      [0, 0.03, -0.895, 0.19, 0.19, 0.03, 'glow', 6, 2], [0, 0.03, 0.57, 0.15, 0.15, 0.04, 'glow', 6, 2],
      [0.10, 0.03, -0.20, 0.012, 0.03, 0.26, 'glow', 6, 1], [-0.10, 0.03, -0.20, 0.012, 0.03, 0.26, 'glow', 6, 1],
      [0.10, 0.03, 0.15, 0.012, 0.03, 0.20, 'glow', 6, 1], [-0.10, 0.03, 0.15, 0.012, 0.03, 0.20, 'glow', 6, 1]
    ],
    op_gold_minigun: [
      [0, 0.01, -0.42, 0.16, 0.16, 0.04, 'accent', 4, 0], [0, 0.01, -0.66, 0.15, 0.15, 0.04, 'accent', 4, 0],
      [0, 0.06, -0.30, 0.08, 0.05, 0.20, 'glow', 6, 2], [0, -0.2, 0.0, 0.26, 0.03, 0.28, 'glow', 6, 1],
      [0, 0.01, -0.85, 0.13, 0.13, 0.04, 'glow', 6, 2],
      [0.10, 0.14, -0.16, 0.025, 0.06, 0.10, 'glow', 6, 2], [-0.10, 0.14, -0.16, 0.025, 0.06, 0.10, 'glow', 6, 2],
      [0, 0.14, -0.16, 0.025, 0.07, 0.10, 'glow', 6, 2],
      [0.065, -0.10, -0.30, 0.012, 0.03, 0.24, 'glow', 6, 1], [-0.065, -0.10, -0.30, 0.012, 0.03, 0.24, 'glow', 6, 1]
    ],
    op_lightsaber: [
      [0, 0, -0.56, 0.032, 0.032, 1.0, 'glow', 6, 2],
      [0, 0, -0.05, 0.11, 0.12, 0.03, 'glow', 6, 2],
      [0, 0, 0.10, 0.07, 0.08, 0.02, 'accent', 4, 0], [0, 0, 0.20, 0.07, 0.08, 0.02, 'accent', 4, 0],
      [0, 0, 0.30, 0.07, 0.08, 0.03, 'glow', 6, 1],
      [0.05, 0, -0.50, 0.015, 0.015, 0.7, 'glow', 6, 1], [-0.05, 0, -0.50, 0.015, 0.015, 0.7, 'glow', 6, 1],
      [0, 0.05, -0.50, 0.015, 0.015, 0.7, 'glow', 6, 1], [0, -0.05, -0.50, 0.015, 0.015, 0.7, 'glow', 6, 1],
      [0, 0, -1.10, 0.055, 0.055, 0.04, 'glow', 6, 2]
    ],
    op_blackhole_grenade: [
      [0, 0.02, -0.02, 0.27, 0.27, 0.02, 'glow', 6, 2], [0, 0.02, -0.02, 0.10, 0.10, 0.10, 'glow', 6, 2],
      [0.15, 0.02, -0.02, 0.025, 0.03, 0.03, 'accent', 4, 0], [-0.15, 0.02, -0.02, 0.025, 0.03, 0.03, 'accent', 4, 0],
      [0, 0.02, 0.12, 0.025, 0.03, 0.03, 'accent', 4, 0], [0, 0.02, -0.16, 0.025, 0.03, 0.03, 'accent', 4, 0],
      [0, 0.17, -0.02, 0.03, 0.025, 0.03, 'accent', 4, 0],
      [0, 0.02, -0.02, 0.05, 0.29, 0.02, 'glow', 6, 1], [0, 0.02, -0.02, 0.29, 0.05, 0.02, 'glow', 6, 1]
    ],
    op_plasma_pistol: [
      [0, 0.03, -0.20, 0.035, 0.025, 0.20, 'glow', 6, 2],
      [0, 0.03, -0.45, 0.07, 0.07, 0.03, 'glow', 6, 2],
      [0, 0.06, -0.30, 0.09, 0.055, 0.025, 'steel', 4, 0], [0, 0.06, -0.18, 0.09, 0.055, 0.025, 'steel', 4, 0],
      [0.048, 0.02, -0.18, 0.01, 0.03, 0.10, 'glow', 6, 1], [-0.048, 0.02, -0.18, 0.01, 0.03, 0.10, 'glow', 6, 1],
      [0, 0.115, -0.18, 0.02, 0.03, 0.10, 'glow', 6, 2], [0, -0.09, 0.0, 0.04, 0.03, 0.05, 'glow', 6, 1]
    ],
    op_annihilator: [
      [0.19, 0.02, -0.02, 0.03, 0.06, 0.06, 'glow', 6, 2], [-0.19, 0.02, -0.02, 0.03, 0.06, 0.06, 'glow', 6, 2],
      [0, 0.21, -0.02, 0.06, 0.03, 0.06, 'glow', 6, 2], [0, -0.17, -0.02, 0.06, 0.03, 0.06, 'glow', 6, 2],
      [0, 0.02, -0.02, 0.09, 0.09, 0.20, 'glow', 6, 2],
      [0.12, 0.0, -0.02, 0.03, 0.08, 0.05, 'accent', 4, 0], [-0.12, 0.0, -0.02, 0.03, 0.08, 0.05, 'accent', 4, 0],
      [0.14, 0.15, -0.02, 0.02, 0.02, 0.02, 'glow', 6, 1], [-0.14, 0.15, -0.02, 0.02, 0.02, 0.02, 'glow', 6, 1],
      [0.14, -0.11, -0.02, 0.02, 0.02, 0.02, 'glow', 6, 1], [-0.14, -0.11, -0.02, 0.02, 0.02, 0.02, 'glow', 6, 1]
    ],
    op_orbital_laser: [
      [0, 0.10, -0.30, 0.16, 0.04, 0.16, 'steel', 4, 0], [0, 0.03, -0.72, 0.14, 0.05, 0.05, 'glow', 6, 2],
      [0, 0.14, -0.50, 0.05, 0.05, 0.05, 'glow', 6, 2], [0, 0.03, -0.40, 0.16, 0.07, 0.04, 'glow', 6, 2],
      [0, 0.03, -0.64, 0.16, 0.08, 0.04, 'glow', 6, 2], [0, 0.03, -0.86, 0.15, 0.09, 0.04, 'glow', 6, 2],
      [0, 0.03, -1.06, 0.12, 0.12, 0.03, 'glow', 6, 2], [0.07, 0.03, -0.26, 0.012, 0.03, 0.16, 'glow', 6, 1],
      [-0.07, 0.03, -0.26, 0.012, 0.03, 0.16, 'glow', 6, 1]
    ],
    op_star_blaster: [
      [0, 0.02, -0.80, 0.05, 0.16, 0.03, 'glow', 6, 2], [0, 0.02, -0.80, 0.16, 0.05, 0.03, 'glow', 6, 2],
      [0, 0.02, -0.50, 0.09, 0.09, 0.04, 'glow', 6, 2],
      [0.08, 0.06, -0.20, 0.02, 0.10, 0.16, 'accent', 4, 0], [-0.08, 0.06, -0.20, 0.02, 0.10, 0.16, 'accent', 4, 0],
      [0, 0.06, -0.30, 0.09, 0.09, 0.03, 'steel', 4, 0], [0, 0.06, -0.42, 0.09, 0.09, 0.03, 'steel', 4, 0],
      [0, 0.06, -0.30, 0.06, 0.06, 0.036, 'glow', 6, 2], [0, 0.06, -0.42, 0.06, 0.06, 0.036, 'glow', 6, 2],
      [0, 0.13, -0.10, 0.04, 0.05, 0.12, 'glow', 6, 2],
      [0, 0.02, -0.40, 0.012, 0.02, 0.30, 'glow', 6, 1]
    ]
  };

  function buildViewmodel(p, time) {
    var arr = [];
    var w = RA.WEAPONS[p.weapon], skin = skinOf(p.weapon);
    var adsE = (w.ads ? p.adsEased : 0);
    var moveAmt = clamp(p.bobAmt || 0, 0, 1.2);
    var bobX = Math.sin(p.bobPhase) * 0.013 * moveAmt * (1 - adsE * 0.75) + Math.sin(time * 1.7) * 0.0022 * (1 - adsE * 0.5);
    var bobY = -Math.abs(Math.cos(p.bobPhase)) * 0.012 * moveAmt * (1 - adsE * 0.75) - Math.abs(Math.sin(time * 1.3)) * 0.0018;
    var rc = p.vmRecoil, eq = p.vmEquip, thr = p.vmThrow, sl = p.vmSlash;
    var slide = p.slideT > 0 ? clamp(p.slideT / 0.55, 0, 1) : 0;
    var relT = p.reloading ? Math.min(1, p.reloadT / (p.reloadTotal || 1)) : 0;
    var rel = p.reloading ? Math.sin(relT * Math.PI) : 0;
    /* v22.0 — reload timeline: 0 gun tilts in → mag drops out → fresh mag rises → gun snaps back up */
    var relEnv = p.reloading ? Math.sin(Math.min(1, relT * 1.05) * Math.PI) : 0;
    var magOff = 0;
    if (p.reloading) {
      if (relT < 0.12) magOff = 0;
      else if (relT < 0.34) magOff = (relT - 0.12) / 0.22;
      else if (relT < 0.52) magOff = 1;
      else if (relT < 0.78) magOff = 1 - (relT - 0.52) / 0.26;
      else magOff = 0;
    }
    var hspV2 = p.vel.x * p.vel.x + p.vel.z * p.vel.z;
    var sprintAmt = clamp(hspV2 / 39.7, 0, 1.2) * ((p.onGround && p.alive && !p.reloading) ? 1 : 0) * (1 - adsE * 0.85);
    var sprX = Math.sin(p.bobPhase * 0.5) * 0.03 * sprintAmt;
    var sprY = -Math.abs(Math.sin(p.bobPhase)) * 0.018 * sprintAmt;
    var sprZ = Math.sin(p.bobPhase) * 0.022 * sprintAmt;
    var sprRY = Math.sin(p.bobPhase * 0.5 + 0.4) * 0.08 * sprintAmt;
    var sprRZ = Math.sin(p.bobPhase * 0.5) * 0.16 * sprintAmt;
    var ox, oy, oz, rx, ry, rz;
    var VS = 0.88 * (1 - adsE * 0.10); // v22.0 — slight aim-down-sights zoom-out of the model so the rear receiver never fills the frame
    var baseX = 0.232, baseY = -0.222, baseZ = -0.55;
    if (w.melee) {
      var isKn = p.weapon === 'knife';
      var heavyW = (p.weapon === 'hammer' || p.weapon === 'axe' || p.weapon === 'baseball');
      ox = 0.20 + bobX; oy = -0.22 + bobY - eq * 0.25; oz = isKn ? -0.50 : (heavyW ? -0.56 : -0.58);
      rx = isKn ? 0.12 : 0.16; ry = (isKn ? -0.52 : -0.60) + Math.sin(time * 1.4) * 0.025; rz = (isKn ? 0.30 : 0.40) - slide * 0.2;
      if (sl > 0) {
        var q = 1 - sl, e2 = q * q * (3 - 2 * q);
        if (isKn) {
          var jab = Math.sin(q * Math.PI);
          oz -= jab * 0.46; oy += jab * 0.06; rx += jab * 0.22;
          ry = -0.52 + jab * 0.2; rz = 0.30 - jab * 0.12;
        } else if (heavyW) {
          rx = -0.1 + Math.sin(q * Math.PI) * 1.25 - (q > 0.72 ? (q - 0.72) * 2.2 : 0);
          oy = -0.20 + Math.sin(q * Math.PI) * 0.14 - (q > 0.72 ? (q - 0.72) * 0.9 : 0);
          oz = -0.56 - Math.sin(q * Math.PI) * 0.18;
          ry = -0.35 - Math.sin(q * Math.PI) * 0.28; rz = 0.30 - Math.sin(q * Math.PI) * 0.25;
        } else {
          ry = lerp(0.95, -1.95, e2); rz = lerp(-0.2, 0.8, e2); rx = -0.1 + Math.sin(q * Math.PI) * 0.35;
          ox = 0.26 - Math.sin(q * Math.PI) * 0.24; oy = -0.22 + Math.sin(q * Math.PI) * 0.08; oz = -0.60;
        }
      }
      if (p.vmSpin > 0) {
        // v3.5 knife twirl: full 360° blade spin with wrist roll + subtle pop toward centre
        var spq = 1 - clamp(p.vmSpin / 0.55, 0, 1);
        var spl = Math.sin(spq * Math.PI);
        var spAng = spq * Math.PI * 2;
        ox += -0.07 * spl; oy += 0.15 * spl; oz -= 0.08 * spl;
        rx += 0.42 * spl;
        ry += spAng;
        rz += spAng * 0.45 + 0.65 * spl;
      }
    } else if (w.grenade) {
      if (thr < 0.3) return arr; // thrown: arm hidden briefly
      ox = 0.175 + bobX * 0.6; oy = -0.185 + bobY * 0.6 - eq * 0.25; oz = -0.50;
      rx = -0.12; ry = 0.12; rz = -0.08 - slide * 0.1;
      if (thr > 0) {
        var q2 = 1 - thr;
        rx = -0.15 + Math.sin(q2 * Math.PI) * 1.15 - q2 * 0.6;
        oy += Math.sin(q2 * Math.PI) * 0.14; oz += Math.sin(q2 * Math.PI) * 0.22;
      }
      if (rel > 0) { oy -= rel * 0.12; }
    } else {
      var tx = adsE * 0.055 + (1 - adsE) * baseX;
      var ty = adsE * -0.165 + (1 - adsE) * baseY;
      var tz = adsE * -0.58 + (1 - adsE) * baseZ; // v22.0 — a touch farther/lower in ADS so recoil never pushes the stock into the near plane
      var rcK = 1 - adsE * 0.6;
      ox = tx + bobX * (1 - adsE * 0.8) - relEnv * 0.03 - eq * 0.06;
      oy = ty + bobY * (1 - adsE * 0.8) - relEnv * 0.12 - eq * 0.36 + rc * 0.02 * rcK;
      oz = tz + rc * 0.085 * rcK + eq * 0.12;
      rx = -rc * 0.13 * rcK - relEnv * 0.46 + eq * 0.85 - p.camKick * 0.6;
      ry = 0.035 + relEnv * 0.22 + eq * 0.12;
      rz = -0.02 + relEnv * 0.52 - slide * 0.2 - (p.dashT > 0 ? 0.10 : 0) + eq * 0.22;
      ry *= (1 - adsE); rz *= (1 - adsE);
    }
    if (!p.alive) { oy -= 0.3; rx += 0.4; }
    ox += sprX; oy += sprY; oz += sprZ; ry += sprRY; rz += sprRZ;
    // v3.7: look-sway + subtle ADS breathing — the muzzle visibly follows the drag while aiming
    var swXp = p.vmSwayX || 0, swYp = p.vmSwayY || 0;
    ry += swXp * 0.9; rx += swYp * 0.9;
    ox += swXp * 0.16; oy += swYp * 0.14;
    if (adsE > 0.01) {
      ox += Math.sin(time * 1.15) * 0.0016 * adsE;
      oy += Math.sin(time * 1.55 + 0.6) * 0.0013 * adsE;
      rz += Math.sin(time * 0.95) * 0.005 * adsE;
    }
    // v4.3 dance: weapon viewmodel swings left-right + dips with the squat
    if (DANCE.on) {
      ox += DANCE.vmX; oy += DANCE.vmY; oz += Math.sin(DANCE.phase) * 0.018;
      rz += DANCE.vmZ; ry += DANCE.vmX * 1.8; rx += Math.sin(DANCE.phase) * 0.06;
    }
    // v8.0 — smooth equip dip-up draw animation (extra bounce on weapon switch)
    if (eq > 0) { oy -= eq * 0.15; rx += eq * 0.32; rz += eq * 0.18; }
    // v8.0 — weapon inspect (I / 🔍): a quick show-off twirl, zero input lock · v18.0: added shimmer micro-tilt
    if (p.vmInspect > 0) {
      var iq = 1 - clamp(p.vmInspect / FPS.INSPECT_DUR, 0, 1);
      var ienv = Math.sin(iq * Math.PI);
      ox += -0.08 * ienv; oy += 0.11 * ienv; oz += -0.05 * ienv;
      rz += 0.85 * ienv + Math.sin(iq * Math.PI * 2) * 0.22 * ienv;
      ry += -0.85 * ienv; rx += 0.38 * ienv + Math.sin(iq * Math.PI * 3) * 0.055 * ienv;
    }
    // v8.0 — own emote: little first-person viewmodel groove while emoting
    var emCur = (RA.Emotes && RA.Emotes.current) ? RA.Emotes.current() : '';
    if (emCur) {
      var emT = RA.Emotes.elapsed();
      if (emCur === 'dance' || emCur === 'taunt') { ox += Math.sin(emT * 9) * 0.05; oy += Math.abs(Math.sin(emT * 9)) * 0.05; rz += Math.sin(emT * 9) * 0.16; }
      else { ox += Math.sin(emT * 10) * 0.02; oy += 0.03; rz += Math.sin(emT * 5) * 0.1; }
    }
    var R = Geo.mul3(Geo.rotX3(rx), Geo.mul3(Geo.rotY3(ry), Geo.rotZ3(rz)));
    var parts = VM_PARTS[p.weapon] || VM_PARTS[VM_ALIAS[p.weapon]] || VM_PARTS.ar;
    var avOut = (RA.Core && RA.Core.avatar) ? RA.Core.avatar('outfit') : null;
    var sleeveHex = avOut ? avOut.sleeve : '#27344a';
    var steelHex = mixHexJS(skin.accent, '#ffffff', 0.5);
    var woodHex = VM_WOOD[p.weapon] ? mixHexJS(skin.dark, '#a06a38', 0.72) : steelHex;
    /* v21.0 — RIVALS-style two-tone viewmodel: bright 'lite' metal, dark tactical gloves, grip tape */
    var liteHex = mixHexJS(skin.body, '#ffffff', 0.62);
    var gloveHex = mixHexJS(skin.dark, '#131c29', 0.55);
    var tapeHex = mixHexJS(skin.dark, '#000000', 0.42);
    function colorFor(tag) {
      if (tag === 'glove') return gloveHex;
      if (tag === 'sleeve') return sleeveHex;
      if (tag === 'lite') return liteHex;
      if (tag === 'tape') return tapeHex;
      if (tag === 'dark') return skin.dark;
      if (tag === 'body') return skin.body;
      if (tag === 'accent') return skin.accent;
      if (tag === 'steel') return steelHex;
      if (tag === 'wood') return woodHex;
      return skin.glow;
    }
    var clsV = vmClassOf(p.weapon);
    // v11.0 — sleek curved weapon models (js/vm3d.js): chamfered receivers, round barrels, scopes, coils...
    var usedV11 = false;
    if (RA.WeaponVM && RA.WeaponVM.has && RA.WeaponVM.has(p.weapon)) {
      try { usedV11 = RA.WeaponVM.build(arr, p.weapon, R, ox, oy, oz, VS, colorFor); } catch (eVm) { usedV11 = false; }
    }
    if (!usedV11) {
    var extras = VM_EXTRAS_W[p.weapon] || VM_EXTRAS[clsV] || VM_EXTRAS.rifle;
    for (var i = 0; i < parts.length; i++) {
      var pt = parts[i];
      var hex = colorFor(pt[6]);
      var tile = (pt[7] === 4 || pt[7] === 1) ? 15 : pt[7];
      Geo.pushBoxR(arr, R, ox, oy, oz, pt[0] * VS, pt[1] * VS, pt[2] * VS, pt[3] * VS, pt[4] * VS, pt[5] * VS, col4(hex, pt[8] || 0), tile, 0.95);
    }
    for (var ei = 0; ei < extras.length; ei++) {
      var ex = extras[ei];
      var exHex = colorFor(ex[6]);
      var exTile = (ex[7] === 4 || ex[7] === 1) ? 15 : ex[7];
      Geo.pushBoxR(arr, R, ox, oy, oz, ex[0] * VS, ex[1] * VS, ex[2] * VS, ex[3] * VS, ex[4] * VS, ex[5] * VS, col4(exHex, ex[8] || 0), exTile, 0.95);
    }
    // v7.0 — upgraded detail kit (rails, sights, brakes, mags, coils) + OP glowing cores
    var blunty = (p.weapon === 'hammer' || p.weapon === 'axe' || p.weapon === 'baseball');
    var kit = blunty ? VM_DETAIL.blunt : (VM_DETAIL[clsV] || VM_DETAIL.rifle);
    if (p.weapon === 'op_orbital_laser') kit = VM_DETAIL.energy;
    if (p.weapon === 'op_star_blaster') kit = VM_DETAIL.energy;
    for (var di = 0; di < kit.length; di++) {
      var dp = kit[di];
      var dHex = colorFor(dp[6]);
      var dTile = (dp[7] === 4 || dp[7] === 1) ? 15 : dp[7];
      Geo.pushBoxR(arr, R, ox, oy, oz, dp[0] * VS, dp[1] * VS, dp[2] * VS, dp[3] * VS, dp[4] * VS, dp[5] * VS, col4(dHex, dp[8] || 0), dTile, 0.95);
    }
    var opKit = VM_OP_KIT[p.weapon] || VM_OP_KIT[VM_ALIAS[p.weapon]];
    if (opKit) {
      for (var oi = 0; oi < opKit.length; oi++) {
        var op = opKit[oi];
        var oHex = colorFor(op[6]);
        var oTile = (op[7] === 4 || op[7] === 1) ? 15 : op[7];
        Geo.pushBoxR(arr, R, ox, oy, oz, op[0] * VS, op[1] * VS, op[2] * VS, op[3] * VS, op[4] * VS, op[5] * VS, col4(oHex, op[8] || 0), oTile, 0.95);
      }
    }
    }
    // v22.0 — reload mag-drop: a magazine block slides out of the mag well and a fresh one rises back in
    if (p.reloading && magOff > 0.01 && !w.melee && !w.grenade && !w.beam) {
      var magY = -0.16 - magOff * 0.34, magZ = -0.12 + magOff * 0.05;
      var RM = Geo.mul3(R, Geo.rotX3(-magOff * 0.38));
      Geo.pushBoxR(arr, RM, ox, oy, oz, 0.0, magY, magZ, 0.075, 0.22, 0.10, col4(tapeHex, 0), 15, 0.95);
      Geo.pushBoxR(arr, RM, ox, oy, oz, 0.0, magY - 0.10, magZ, 0.082, 0.04, 0.106, col4(skin.accent, 0), 15, 0.95);
    }
    // muzzle in camera space
    var ml = VM_MUZZLE[p.weapon] || VM_MUZZLE[VM_ALIAS[p.weapon]] || VM_MUZZLE.ar;
    var m0 = ml[0] * VS, m1 = ml[1] * VS, m2 = ml[2] * VS;
    vmMuzzle[0] = R[0] * m0 + R[1] * m1 + R[2] * m2 + ox;
    vmMuzzle[1] = R[3] * m0 + R[4] * m1 + R[5] * m2 + oy;
    vmMuzzle[2] = R[6] * m0 + R[7] * m1 + R[8] * m2 + oz;
    var vmOut = new Float32Array(arr);
    vmOut._pat = (skin && skin.pat) ? skin.pat : 0; // v22.2 — procedural skin pattern id for the viewmodel shader
    return vmOut;
  }

  /* ============================================================
     2D FX OVERLAY
     ============================================================ */
  function sizeFx() {
    var w = Math.max(2, fxCanvas.clientWidth || window.innerWidth || 2);
    var h = Math.max(2, fxCanvas.clientHeight || window.innerHeight || 2);
    var d = Number(window.devicePixelRatio);
    if (!(d > 0) || !isFinite(d)) d = 1;
    var dpr = Math.min(Math.max(d, 1), 2);
    var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (cw * ch > 4194304) { var k = Math.sqrt(4194304 / (cw * ch)); cw = Math.max(2, Math.floor(cw * k)); ch = Math.max(2, Math.floor(ch * k)); dpr = Math.min(cw / w, ch / h); }
    if (fxCanvas.width !== cw || fxCanvas.height !== ch) {
      fxCanvas.width = cw; fxCanvas.height = ch;
    }
    W = w; H = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function computeBaseFov() {
    var aspect = W / Math.max(1, H);
    if (aspect < 0.7) return 92;
    if (aspect < 1.3) return 78;
    return 68;
  }

  /* v25.0 — skin-family bullet decal glyphs, cached once per shape (unit tangent-plane coordinates).
     galaxy=star/nebula · magma=crack · ice=snowflake · sakura=petal · cyber/holo=hex circuit ·
     crimson_dragon/tiger=claw scratch. 'ring' keeps the v24 scorch ring path. */
  var DECAL_PATHS = {};
  function decalBasePaths(shape) {
    if (DECAL_PATHS[shape]) return DECAL_PATHS[shape];
    var paths = [], i, a;
    function circlePts(cx, cy, r2, n2) { var out = []; for (var q = 0; q <= n2; q++) { var an2 = q / n2 * 6.2832; out.push([cx + Math.cos(an2) * r2, cy + Math.sin(an2) * r2]); } return out; }
    if (shape === 'star') {
      var st = [];
      for (i = 0; i < 8; i++) { a = i / 8 * 6.2832; var rr = (i % 2) ? 0.36 : 1.0; st.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      st.push(st[0]); paths.push(st);
      [[0.98, 0.42, 0.3], [-0.86, -0.55, 0.22], [-0.35, 0.92, 0.16]].forEach(function (s2) {
        paths.push([[s2[0] - s2[2], s2[1]], [s2[0] + s2[2], s2[1]]]);
        paths.push([[s2[0], s2[1] - s2[2]], [s2[0], s2[1] + s2[2]]]);
      });
    } else if (shape === 'crack') {
      for (i = 0; i < 6; i++) {
        a = i / 6 * 6.2832 + (i % 2 ? 0.24 : -0.14);
        var ln = [], len = (i % 2) ? 0.82 : 1.0;
        var ca = Math.cos(a), sa = Math.sin(a);
        for (var j = 0; j <= 4; j++) {
          var t = 0.1 + j / 4 * (len - 0.1);
          var jw = (j === 0 || j === 4) ? 0 : (j % 2 ? 0.11 : -0.1);
          ln.push([ca * t - sa * jw, sa * t + ca * jw]);
        }
        paths.push(ln);
      }
      var c0 = []; for (i = 0; i < 5; i++) { a = i / 5 * 6.2832; c0.push([Math.cos(a) * 0.16, Math.sin(a) * 0.16]); } paths.push(c0);
    } else if (shape === 'snow') {
      for (i = 0; i < 6; i++) {
        a = i / 6 * 6.2832;
        var ca2 = Math.cos(a), sa2 = Math.sin(a);
        paths.push([[ca2 * 0.1, sa2 * 0.1], [ca2, sa2]]);
        [0.48, 0.72].forEach(function (bt) {
          var bl = 0.3 * (1 - bt * 0.42);
          var bx = ca2 * bt, by = sa2 * bt;
          paths.push([[bx, by], [bx + Math.cos(a + 0.62) * bl, by + Math.sin(a + 0.62) * bl]]);
          paths.push([[bx, by], [bx + Math.cos(a - 0.62) * bl, by + Math.sin(a - 0.62) * bl]]);
        });
      }
      var hx = []; for (i = 0; i <= 6; i++) { a = i / 6 * 6.2832; hx.push([Math.cos(a) * 0.18, Math.sin(a) * 0.18]); } paths.push(hx);
    } else if (shape === 'petal') {
      for (i = 0; i < 5; i++) {
        a = i / 5 * 6.2832;
        var ca3 = Math.cos(a), sa3 = Math.sin(a);
        var pet = [];
        for (var k2 = 0; k2 <= 10; k2++) {
          var ang = k2 / 10 * 6.2832;
          var pu = 0.56 + Math.cos(ang) * 0.33, pv = Math.sin(ang) * 0.19;
          pet.push([ca3 * pu - sa3 * pv, sa3 * pu + ca3 * pv]);
        }
        paths.push(pet);
      }
      var pc = []; for (i = 0; i <= 6; i++) { a = i / 6 * 6.2832; pc.push([Math.cos(a) * 0.14, Math.sin(a) * 0.14]); } paths.push(pc);
    } else if (shape === 'hex') {
      for (var hi = 0; hi < 2; hi++) {
        var hr = hi ? 0.52 : 0.98, hp = [];
        for (i = 0; i <= 6; i++) { a = i / 6 * 6.2832 + 0.5236; hp.push([Math.cos(a) * hr, Math.sin(a) * hr]); }
        paths.push(hp);
      }
      for (i = 0; i < 6; i++) {
        a = i / 6 * 6.2832 + 0.5236;
        paths.push([[Math.cos(a) * 0.52, Math.sin(a) * 0.52], [Math.cos(a) * 0.98, Math.sin(a) * 0.98]]);
        if (i % 2 === 0) paths.push([[Math.cos(a) * 0.98, Math.sin(a) * 0.98], [Math.cos(a) * 1.34, Math.sin(a) * 1.34]]);
      }
    } else if (shape === 'claw') {
      for (i = -1; i <= 1; i++) {
        var cl = [];
        for (var k3 = 0; k3 <= 6; k3++) {
          var u3 = -0.95 + k3 / 6 * 1.9;
          var v3 = i * 0.44 + Math.sin((u3 + 1) * 1.6 + i * 0.8) * 0.1 + (0.36 - u3 * u3) * 0.3;
          cl.push([u3, v3 - 0.18]);
        }
        paths.push(cl);
      }
    } else if (shape === 'crest') {
      /* v26.0 — gold damascus royal crest: crown silhouette + double band + gem diamond + peak studs */
      paths.push([[-0.92, -0.42], [-0.92, 0.46], [-0.48, -0.04], [0, 0.78], [0.48, -0.04], [0.92, 0.46], [0.92, -0.42], [-0.92, -0.42]]);
      paths.push([[-0.84, -0.66], [0.84, -0.66]]);
      paths.push([[-0.84, -0.86], [0.84, -0.86]]);
      paths.push([[0, 0.32], [0.21, 0.06], [0, -0.2], [-0.21, 0.06], [0, 0.32]]);
      paths.push([[-0.62, 0.0], [-0.48, -0.16], [-0.62, -0.32], [-0.76, -0.16], [-0.62, 0.0]]);
      paths.push([[0.62, 0.0], [0.76, -0.16], [0.62, -0.32], [0.48, -0.16], [0.62, 0.0]]);
      paths.push(circlePts(0, 0.98, 0.1, 6));
      paths.push(circlePts(-0.92, 0.66, 0.09, 6));
      paths.push(circlePts(0.92, 0.66, 0.09, 6));
    } else if (shape === 'prism') {
      /* v26.0 — chroma prism: outer + inner triangle, one incoming beam split into three refracted rays */
      paths.push([[0, 0.94], [-0.86, -0.62], [0.86, -0.62], [0, 0.94]]);
      paths.push([[0, 0.42], [-0.42, -0.34], [0.42, -0.34], [0, 0.42]]);
      paths.push([[-1.38, 0.16], [-0.46, 0.16]]);
      paths.push([[0.44, 0.02], [1.34, 0.66]]);
      paths.push([[0.44, 0.02], [1.38, 0.12]]);
      paths.push([[0.44, 0.02], [1.28, -0.42]]);
      paths.push([[0.06, 0.0], [0.44, 0.02]]);
      paths.push([[-0.62, -0.62], [-0.78, -0.2], [-0.44, -0.2]]);
      paths.push([[0.62, -0.62], [0.44, -0.2], [0.78, -0.2]]);
    } else if (shape === 'void') {
      /* v26.0 — void glow: accretion spiral + three outer arc fragments + event-horizon ring */
      var vsp = [];
      for (i = 0; i <= 36; i++) { var vt = i / 36, va = vt * 6.2832 * 1.75, vr = 0.07 + vt * 0.92; vsp.push([Math.cos(va) * vr, Math.sin(va) * vr]); }
      paths.push(vsp);
      for (var vk = 0; vk < 3; vk++) {
        var varc = [], v0 = vk / 3 * 6.2832 + 0.28;
        for (var vq = 0; vq <= 6; vq++) { var vaa = v0 + vq / 6 * 0.92; varc.push([Math.cos(vaa) * 1.14, Math.sin(vaa) * 1.14]); }
        paths.push(varc);
      }
      paths.push(circlePts(0, 0, 0.2, 8));
    } else if (shape === 'pixel') {
      /* v26.0 — digital camo: scattered pixel blocks (irregular grid of squares) */
      var pblocks = [[-0.88, -0.62, 0.34], [-0.44, -0.86, 0.26], [0.1, -0.68, 0.4], [0.6, -0.8, 0.24],
        [-0.74, -0.16, 0.26], [-0.26, -0.2, 0.34], [0.28, -0.14, 0.3], [0.72, -0.22, 0.26],
        [-0.58, 0.36, 0.3], [0.02, 0.44, 0.34], [0.5, 0.4, 0.3], [-0.22, 0.82, 0.22], [0.36, 0.84, 0.22]];
      for (var pb = 0; pb < pblocks.length; pb++) {
        var pxx = pblocks[pb][0], pyy = pblocks[pb][1], pss = pblocks[pb][2];
        paths.push([[pxx, pyy], [pxx + pss, pyy], [pxx + pss, pyy + pss], [pxx, pyy + pss], [pxx, pyy]]);
      }
    }
    DECAL_PATHS[shape] = paths;
    return paths;
  }
  FPS.decalBasePaths = decalBasePaths;

  function drawFX(time) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    var p = G.ents[0];
    var spCam = (RA.Core && RA.Core.spectateTarget) ? RA.Core.spectateTarget() : null;
    var camYawV = spCam ? spCam.yaw : p.yaw;
    var camPX = spCam ? spCam.pos.x : p.pos.x, camPY = spCam ? spCam.pos.y : p.pos.y, camPZ = spCam ? spCam.pos.z : p.pos.z;
    var fovRad = FPS.view.fov * Math.PI / 180;
    var focal = (H / 2) / Math.tan(fovRad / 2);
    var i, k, a;

    // ---- speed lines (dash / slide) ----
    var lineAmt = (p.dashT > 0 && p.alive) ? clamp(p.dashT / 0.17, 0, 1) * 0.65 : ((p.slideT > 0 && p.alive) ? clamp(p.slideT / 0.55, 0, 1) * 0.42 : 0);
    if (lineAmt > 0.02) {
      ctx.save();
      ctx.strokeStyle = 'rgba(200,245,255,' + lineAmt.toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      var cx0 = W / 2, cy0 = H / 2, R0 = Math.min(W, H) * 0.52;
      for (var s = 0; s < 26; s++) {
        var ang = (s / 26) * Math.PI * 2 + Math.sin(time * 9 + s) * 0.05;
        var r1 = R0 * (0.82 + (s % 5) * 0.04), r2 = R0 * (1.5 + (s % 3) * 0.12);
        ctx.beginPath(); ctx.moveTo(cx0 + Math.cos(ang) * r1, cy0 + Math.sin(ang) * r1 * 1.25); ctx.lineTo(cx0 + Math.cos(ang) * r2, cy0 + Math.sin(ang) * r2 * 1.25); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    // ---- explosions / rings ----
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < FX.rings.length; i++) {
      var rg = FX.rings[i];
      if (!M4.project(r.vp, W, H, rg.x, rg.y, rg.z, tmpP)) continue;
      var kk = rg.t / rg.life;
      var ease = 1 - Math.pow(1 - kk, 2.2);
      var rw = lerp(rg.r0, rg.r1, ease);
      var rpx = rw * focal / Math.max(0.5, tmpP.w);
      var al = (1 - kk);
      if (rg.type === 'explosion') {
        var grd = ctx.createRadialGradient(tmpP.x, tmpP.y, 0, tmpP.x, tmpP.y, Math.max(4, rpx));
        grd.addColorStop(0, 'rgba(255,245,210,' + (al * 0.95) + ')');
        grd.addColorStop(0.35, rgba4(rg.color, al * 0.75));
        grd.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, Math.max(4, rpx), 0, 6.3); ctx.fill();
        ctx.strokeStyle = rgba4(rg.color, al * 0.9); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, Math.max(4, rpx), 0, 6.3); ctx.stroke();
      } else if (rg.type === 'impact') {
        /* v24.0 — crisp expanding impact ring (skin colour) + thin white inner ring */
        ctx.strokeStyle = rgba4(rg.color, al * 0.95);
        ctx.lineWidth = Math.max(1.1, 3.4 * (1 - kk) + 0.8);
        ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, Math.max(1.6, rpx), 0, 6.3); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (al * 0.55) + ')';
        ctx.lineWidth = Math.max(0.8, 1.4 * al);
        ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, Math.max(1, rpx * 0.6), 0, 6.3); ctx.stroke();
      } else {
        ctx.strokeStyle = rgba4(rg.color, al * 0.85);
        ctx.lineWidth = Math.max(1.2, 5 * al);
        ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, Math.max(2, rpx), 0, 6.3); ctx.stroke();
      }
    }
    // ---- v4.2 🌀 blackhole vortex (world-projected purple swirl) ----
    for (i = 0; i < G.projectiles.length; i++) {
      var bh = G.projectiles[i];
      if (bh.kind !== 'blackhole') continue;
      if (!M4.project(r.vp, W, H, bh.x, bh.y + 0.6, bh.z, tmpP)) continue;
      var bhR = Math.max(12, 2.4 * focal / Math.max(0.5, tmpP.w));
      var bhP = 1 - (bh.t || 0) / (bh.dur || 0.85);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var bg1 = ctx.createRadialGradient(tmpP.x, tmpP.y, 0, tmpP.x, tmpP.y, bhR);
      bg1.addColorStop(0, 'rgba(255,255,255,' + (0.85 * bhP + 0.15) + ')');
      bg1.addColorStop(0.25, 'rgba(178,107,255,' + (0.8 * bhP + 0.2) + ')');
      bg1.addColorStop(0.65, 'rgba(70,20,140,' + (0.45 * bhP + 0.1) + ')');
      bg1.addColorStop(1, 'rgba(10,5,25,0)');
      ctx.fillStyle = bg1; ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, bhR, 0, 6.3); ctx.fill();
      for (var bhi = 0; bhi < 4; bhi++) {
        var ba = (bh.orbit || 0) * (1 + bhi * 0.35) + bhi * 1.57;
        ctx.strokeStyle = 'rgba(226,198,255,' + (0.55 + 0.35 * bhP) + ')';
        ctx.lineWidth = 2.4; ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.ellipse(tmpP.x, tmpP.y, bhR * (0.95 - bhi * 0.12), bhR * (0.36 - bhi * 0.03), ba, 0, 4.4); ctx.stroke();
      }
      ctx.restore();
    }
    // ---- v4.2 ☢️ annihilator 0.45s warning — pulsing hazard flash + sky beams above every enemy ----
    var an = G.annihilator;
    if (an) {
      var anP = 1 - Math.max(0, an.t) / (an.dur || 0.45);
      var flashA = 0.16 + 0.3 * Math.abs(Math.sin(time * 34));
      var ag = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.72);
      ag.addColorStop(0, 'rgba(255,80,30,0)');
      ag.addColorStop(0.72, 'rgba(255,100,20,' + (flashA * 0.7) + ')');
      ag.addColorStop(1, 'rgba(255,40,20,' + flashA + ')');
      ctx.fillStyle = ag; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (i = 1; i < G.ents.length; i++) {
        var ae = G.ents[i]; if (!ae.alive || ae.team === 0) continue;
        if (!M4.project(r.vp, W, H, ae.pos.x, ae.pos.y + 0.2, ae.pos.z, tmpP)) continue;
        if (!M4.project(r.vp, W, H, ae.pos.x, ae.pos.y + 9.5, ae.pos.z, tmpP2)) continue;
        var beamA = 0.45 + 0.45 * Math.abs(Math.sin(time * 26 + i));
        var bgr = ctx.createLinearGradient(tmpP2.x, tmpP2.y, tmpP.x, tmpP.y);
        bgr.addColorStop(0, 'rgba(255,220,90,0)'); bgr.addColorStop(0.5, 'rgba(255,180,50,' + beamA + ')'); bgr.addColorStop(1, 'rgba(255,255,255,' + beamA + ')');
        ctx.strokeStyle = bgr; ctx.lineWidth = Math.max(2, 0.16 * focal / Math.max(0.5, tmpP.w)); ctx.lineCap = 'round';
        ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.moveTo(tmpP2.x, tmpP2.y); ctx.lineTo(tmpP.x, tmpP.y); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 ' + Math.round(Math.min(W, H) * 0.075) + 'px "Black Han Sans", "Do Hyeon", sans-serif';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(27,43,69,.9)';
      ctx.fillStyle = 'rgba(255,220,70,' + (0.65 + 0.35 * Math.abs(Math.sin(time * 22))) + ')';
      ctx.strokeText('☢️ 초토화', W / 2, H * 0.3); ctx.fillText('☢️ 초토화', W / 2, H * 0.3);
      ctx.restore();
    }
    // ---- v3 ambient floating dust / map spark motes ----
    var accCol = (G.map && G.map.mini && G.map.mini.accent) || '#ffffff';
    for (i = 0; i < 26; i++) {
      var seed = i * 12.9898 + 78.233;
      var rx = (Math.sin(seed + time * 0.22 * (0.5 + (i % 3) * 0.25)) + 1) * 0.5;
      var ry = 0.2 + ((i * 0.37) % 1) * 0.85 + Math.sin(time * 0.6 + i) * 0.03;
      var rz = (Math.cos(seed * 1.7 + time * 0.16) + 1) * 0.5;
      var angM = camYawV + (rx - 0.5) * 3.2;
      var distM = 2.5 + rz * 9;
      var wxM = camPX + Math.sin(angM) * distM, wzM = camPZ - Math.cos(angM) * distM;
      var wyM = camPY + ry * 3.4 + Math.sin(time * 0.8 + i * 1.9) * 0.16;
      if (!M4.project(r.vp, W, H, wxM, wyM, wzM, tmpP)) continue;
      var dsize = clamp(0.028 * focal / Math.max(0.5, tmpP.w), 0.9, 4.6);
      ctx.globalAlpha = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(time * 1.5 + i * 2.3));
      ctx.fillStyle = i % 4 === 0 ? accCol : '#ffffff';
      ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, dsize, 0, 6.3); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // ---- muzzle flashes (world) ----
    for (i = 0; i < FX.flashes.length; i++) {
      var fl = FX.flashes[i];
      if (!M4.project(r.vp, W, H, fl.x, fl.y, fl.z, tmpP)) continue;
      var fk = 1 - fl.t / fl.life;
      var fr = Math.max(3, fl.size * focal / Math.max(0.5, tmpP.w));
      if (tmpP.w < 1.3) fr = Math.min(fr, 22); // v22.0 — subtle near-camera muzzle flash (no giant screen burst)
      var g2 = ctx.createRadialGradient(tmpP.x, tmpP.y, 0, tmpP.x, tmpP.y, fr * 2.6);
      g2.addColorStop(0, 'rgba(255,250,230,' + (fk * 0.95) + ')');
      g2.addColorStop(0.3, hexToRgba(fl.color, fk * 0.8));
      g2.addColorStop(1, hexToRgba(fl.color, 0));
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, fr * 2.6, 0, 6.3); ctx.fill();
    }
    // ---- v22.0 bullet tracers: hot ribbon, faded at the muzzle → bright at impact + glowing head ----
    for (i = 0; i < FX.tracers.length; i++) {
      var tr = FX.tracers[i];
      var ok1 = M4.project(r.vp, W, H, tr.x1, tr.y1, tr.z1, tmpP);
      var x1 = tmpP.x, y1 = tmpP.y;
      if (!ok1) continue;
      var ok2 = M4.project(r.vp, W, H, tr.x2, tr.y2, tr.z2, tmpP);
      if (!ok2) continue;
      var x2p = tmpP.x, y2p = tmpP.y;
      var ta = Math.pow(1 - tr.t / tr.life, 0.62);
      var tdx = x2p - x1, tdy = y2p - y1, tdl = Math.sqrt(tdx * tdx + tdy * tdy) || 1;
      var tux = tdx / tdl, tuy = tdy / tdl, tnx = -tuy, tny = tux;
      var w0 = Math.max(0.6, tr.w * 0.55), w1 = Math.max(1.5, tr.w * 1.9);
      var lg = ctx.createLinearGradient(x1, y1, x2p, y2p);
      lg.addColorStop(0, hexToRgba(tr.color, 0));
      lg.addColorStop(0.35, hexToRgba(tr.color, ta * 0.5));
      lg.addColorStop(1, hexToRgba(tr.color, ta * 0.95));
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(x1 + tnx * w0, y1 + tny * w0);
      ctx.lineTo(x2p + tnx * w1, y2p + tny * w1);
      ctx.lineTo(x2p - tnx * w1, y2p - tny * w1);
      ctx.lineTo(x1 - tnx * w0, y1 - tny * w0);
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = tr.color; ctx.shadowBlur = 12;
      ctx.strokeStyle = hexToRgba(tr.c2 || '#ffffff', ta * 0.92);
      ctx.lineWidth = Math.max(0.7, tr.w * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1 + tux * tdl * 0.25, y1 + tuy * tdl * 0.25); ctx.lineTo(x2p, y2p); ctx.stroke();
      ctx.shadowBlur = 0;
      var hr = Math.max(1.6, tr.w * 1.5);
      var hg = ctx.createRadialGradient(x2p, y2p, 0, x2p, y2p, hr * 3.2);
      hg.addColorStop(0, hexToRgba(tr.c2 || '#ffffff', ta * 0.95));
      hg.addColorStop(0.45, hexToRgba(tr.color, ta * 0.78));
      hg.addColorStop(1, hexToRgba(tr.color, 0));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x2p, y2p, hr * 3.2, 0, 6.3); ctx.fill();
    }
    // ---- ejected shell casings ----
    for (i = 0; i < FX.shells.length; i++) {
      var shl = FX.shells[i];
      if (!M4.project(r.vp, W, H, shl.x, shl.y, shl.z, tmpP)) continue;
      var shk = 1 - shl.t / shl.life;
      var shs = clamp(0.034 * focal / Math.max(0.5, tmpP.w), 1.6, 9);
      ctx.save();
      ctx.translate(tmpP.x, tmpP.y); ctx.rotate(shl.rot);
      ctx.globalAlpha = Math.min(1, shk * 2.2);
      ctx.fillStyle = shl.col; ctx.fillRect(-shs, -shs * 0.42, shs * 2, shs * 0.84);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-shs, -shs * 0.42, shs * 2, shs * 0.24);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // ---- particles ----
    for (i = 0; i < FX.parts.length; i++) {
      var pa = FX.parts[i];
      if (!M4.project(r.vp, W, H, pa.x, pa.y, pa.z, tmpP)) continue;
      var pk = 1 - pa.t / pa.life;
      var pr2 = clamp(pa.size * focal / Math.max(0.5, tmpP.w), 0.7, 22);
      ctx.fillStyle = rgba4(pa.color, pk * 0.95);
      ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, pr2, 0, 6.3); ctx.fill();
    }
    // ---- v27.0 skin kill-burst motes (pooled ring buffer): shape nuance per skin family ----
    for (i = 0; i < KB_MAX; i++) {
      var km2 = KB_POOL[i]; if (!km2.active) continue;
      var kbk = km2.t / km2.life;
      var kba = Math.pow(1 - kbk, 1.35); if (kba <= 0.02) continue;
      if (!M4.project(r.vp, W, H, km2.x, km2.y, km2.z, tmpP)) continue;
      var kx = tmpP.x, ky = tmpP.y;
      if (kx < -40 || kx > W + 40 || ky < -40 || ky > H + 40) continue;
      var kcol = km2.shape === 'rainbow' ? hslHex((time * 0.55 + i * 0.11 + kbk * 0.4) % 1, 1, 0.66) : km2.color;
      if (km2.shape === 'core') {
        var kce = 1 - Math.pow(1 - kbk, 2.2);
        var kcr = Math.max(6, km2.size * (0.35 + 0.9 * kce) * focal / Math.max(0.5, tmpP.w));
        var kcg = ctx.createRadialGradient(kx, ky, 0, kx, ky, kcr);
        kcg.addColorStop(0, 'rgba(255,255,255,' + (kba * 0.85) + ')');
        kcg.addColorStop(0.35, hexToRgba(kcol, kba * 0.7));
        kcg.addColorStop(0.72, hexToRgba(km2.color2 || kcol, kba * 0.38));
        kcg.addColorStop(1, hexToRgba(kcol, 0));
        ctx.fillStyle = kcg; ctx.beginPath(); ctx.arc(kx, ky, kcr, 0, 6.3); ctx.fill();
        continue;
      }
      if (km2.shape === 'ring') {
        /* v29.0 — triple shockwave: inner ring is crisp & fast, mid/outer rings expand wider with a sharper fade
           v31.0 — ring thickness option (thin ×0.65 / basic ×1 / thick ×1.55) via km2.wmul
           v33.0 — ring style option: solid (default) · dashed (rotating dash pattern) · double (concentric second ring) */
        var kri = km2.ringIdx || 0;
        var kwm = km2.wmul || 1;
        /* v32.0 — ring colour option (gold / cyan / white) overrides the skin colour on the shockwave ring strokes */
        var kcolR = kbRingColorHex() || kcol;
        var krst = km2.rstyle || kbRingStyle();
        var kre = 1 - Math.pow(1 - kbk, 2.55 - kri * 0.22);
        var kra = Math.pow(1 - kbk, 0.55 + kri * 0.16);
        var krpx = Math.max(3, km2.size * (0.18 + 1.5 * kre) * focal / Math.max(0.5, tmpP.w));
        ctx.save();
        ctx.strokeStyle = hexToRgba(kcolR, kra * 0.95);
        ctx.shadowColor = kcolR; ctx.shadowBlur = (16 + kri * 5) * (0.7 + 0.3 * kwm);
        var kwBase = ((6.2 - kri * 1.2) * (1 - kbk) + 0.9) * kwm;
        if (krst === 'dashed') {
          /* v35.0 — dash spacing option (ra_killring_dash: tight / basic / wide) → dash & gap length of the rotating pattern */
          ctx.setLineDash(kbRingDashPattern(krpx, km2.rdash));
          /* v34.0 — dashed ring rotation speed follows ra_killring_spin (slow ×0.4 / basic ×1 / fast ×2.4) */
          ctx.lineDashOffset = -(km2.t * 70 * kbRingSpinMul() + kri * 9);
        } else ctx.setLineDash([]);
        ctx.lineWidth = Math.max(1.1, kwBase);
        ctx.beginPath(); ctx.arc(kx, ky, krpx, 0, 6.3); ctx.stroke();
        if (krst === 'double') {
          /* v33.0 — double ring: a second concentric ring just inside the main shockwave ring */
          ctx.strokeStyle = hexToRgba(kcolR, kra * 0.86);
          ctx.lineWidth = Math.max(0.9, kwBase * 0.66);
          ctx.beginPath(); ctx.arc(kx, ky, krpx * 0.84, 0, 6.3); ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,' + (kra * 0.6) + ')';
        ctx.lineWidth = Math.max(0.7, 1.6 * kra * kwm);
        ctx.beginPath(); ctx.arc(kx, ky, krpx * (krst === 'double' ? 0.66 : 0.72) - kri * 0.05 * krpx, 0, 6.3); ctx.stroke();
        ctx.restore();
        continue;
      }
      var ksz = clamp(km2.size * focal / Math.max(0.5, tmpP.w), 2.4, 44) * (0.6 + 0.4 * (1 - kbk));
      ctx.fillStyle = hexToRgba(kcol, kba * 0.95);
      ctx.strokeStyle = hexToRgba(kcol, kba * 0.9);
      ctx.shadowColor = kcol; ctx.shadowBlur = 12;
      if (km2.shape === 'star') {
        /* v31.0 — twinkling star gets a gentle spin + a thinner 45° secondary sparkle cross */
        var kst = ksz * (0.72 + 0.36 * Math.sin(km2.t * km2.tw + km2.rot));
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(km2.rot + km2.t * (km2.vr || 0) * 0.55);
        ctx.lineWidth = Math.max(1, kst * 0.28); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-kst, 0); ctx.lineTo(kst, 0); ctx.moveTo(0, -kst); ctx.lineTo(0, kst); ctx.stroke();
        var kst2 = kst * (0.44 + 0.18 * Math.sin(km2.t * km2.tw * 1.7 + km2.rot * 2));
        ctx.rotate(Math.PI / 4);
        ctx.lineWidth = Math.max(0.8, kst2 * 0.26);
        ctx.beginPath(); ctx.moveTo(-kst2, 0); ctx.lineTo(kst2, 0); ctx.moveTo(0, -kst2); ctx.lineTo(0, kst2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, kst * 0.3), 0, 6.3); ctx.fill();
        ctx.restore();
      } else if (km2.shape === 'petal') {
        /* v31.0 — sakura petal drifts with a soft spin, flutter and inner highlight */
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(km2.rot + km2.t * (km2.vr || 0) * 0.8);
        var kpf = 0.86 + 0.14 * Math.sin(km2.t * km2.tw * 0.9 + km2.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, ksz * 1.05 * kpf, ksz * 0.52 * (1.9 - kpf), 0, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,' + (kba * 0.34) + ')';
        ctx.beginPath(); ctx.ellipse(-ksz * 0.16, -ksz * 0.08, ksz * 0.34 * kpf, ksz * 0.15, 0, 0, 6.3); ctx.fill();
        ctx.restore();
      } else if (km2.shape === 'shard') {
        if (M4.project(r.vp, W, H, km2.x + km2.vx * 0.045, km2.y + km2.vy * 0.045, km2.z + km2.vz * 0.045, tmpP2)) {
          var sdx = tmpP2.x - kx, sdy = tmpP2.y - ky, sl = Math.sqrt(sdx * sdx + sdy * sdy) || 1;
          var sux = sdx / sl, suy = sdy / sl, shw = Math.max(1.2, ksz * 0.32), shl = Math.max(4, ksz * 2.1);
          ctx.beginPath(); ctx.moveTo(kx + sux * shl, ky + suy * shl); ctx.lineTo(kx - suy * shw, ky + sux * shw); ctx.lineTo(kx - sux * shl * 0.35, ky - suy * shl * 0.35); ctx.lineTo(kx + suy * shw, ky - sux * shw); ctx.closePath(); ctx.fill();
        } else { ctx.beginPath(); ctx.arc(kx, ky, ksz * 0.7, 0, 6.3); ctx.fill(); }
      } else if (km2.shape === 'ember') {
        ctx.beginPath(); ctx.arc(kx, ky, ksz * 0.66, 0, 6.3); ctx.fill();
        ctx.lineWidth = Math.max(1.2, ksz * 0.34); ctx.lineCap = 'round';
        if (M4.project(r.vp, W, H, km2.x - km2.vx * 0.05, km2.y - km2.vy * 0.05, km2.z - km2.vz * 0.05, tmpP2)) {
          ctx.beginPath(); ctx.moveTo(tmpP2.x, tmpP2.y); ctx.lineTo(kx, ky); ctx.stroke();
        }
      } else if (km2.shape === 'rainbow') {
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(km2.rot);
        var krr = ksz * 0.8;
        ctx.beginPath(); ctx.moveTo(0, -krr); ctx.lineTo(krr, 0); ctx.lineTo(0, krr); ctx.lineTo(-krr, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (km2.shape === 'crest') {
        /* v28.0 gold_damascus / royal — golden crown crest shard */
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(km2.rot * 0.45);
        var kcrw = ksz * 0.95;
        ctx.beginPath();
        ctx.moveTo(-kcrw, kcrw * 0.58); ctx.lineTo(-kcrw * 1.05, -kcrw * 0.42); ctx.lineTo(-kcrw * 0.44, kcrw * 0.04);
        ctx.lineTo(0, -kcrw * 0.74); ctx.lineTo(kcrw * 0.44, kcrw * 0.04); ctx.lineTo(kcrw * 1.05, -kcrw * 0.42);
        ctx.lineTo(kcrw, kcrw * 0.58); ctx.closePath(); ctx.fill();
        ctx.lineWidth = Math.max(1, kcrw * 0.16); ctx.strokeStyle = 'rgba(255,255,255,' + (kba * 0.65) + ')'; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, kcrw * 0.2, Math.max(1, kcrw * 0.2), 0, 6.3); ctx.fill();
        ctx.restore();
      } else if (km2.shape === 'void') {
        /* v28.0 void_glow — purple black-hole swirl */
        ctx.save(); ctx.translate(kx, ky);
        ctx.lineWidth = Math.max(1.2, ksz * 0.2); ctx.lineCap = 'round';
        ctx.beginPath();
        var kvor = km2.rot + km2.t * 5.2, kvs;
        for (kvs = 0; kvs <= 14; kvs++) {
          var kva = kvs / 14 * 4.6, kvr = ksz * (0.16 + kva * 0.17);
          var kvx = Math.cos(kva + kvor) * kvr, kvy = Math.sin(kva + kvor) * kvr;
          if (kvs === 0) ctx.moveTo(kvx, kvy); else ctx.lineTo(kvx, kvy);
        }
        ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, ksz * 0.24), 0, 6.3); ctx.fill();
        ctx.restore();
      } else if (km2.shape === 'dragon') {
        /* v28.0 crimson_dragon / tiger — blazing scale-flame */
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(km2.rot);
        ctx.beginPath(); ctx.moveTo(0, -ksz);
        ctx.quadraticCurveTo(ksz * 0.95, 0, 0, ksz);
        ctx.quadraticCurveTo(-ksz * 0.95, 0, 0, -ksz); ctx.fill();
        ctx.beginPath(); ctx.arc(0, ksz * 0.1, Math.max(1, ksz * 0.28), 0, 6.3);
        ctx.fillStyle = 'rgba(255,255,255,' + (kba * 0.55) + ')'; ctx.fill();
        ctx.restore();
      } else {
        if (M4.project(r.vp, W, H, km2.x - km2.vx * 0.035, km2.y - km2.vy * 0.035, km2.z - km2.vz * 0.035, tmpP2)) {
          ctx.lineWidth = Math.max(1.2, ksz * 0.62); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(tmpP2.x, tmpP2.y); ctx.lineTo(kx, ky); ctx.stroke();
        } else { ctx.beginPath(); ctx.arc(kx, ky, ksz * 0.55, 0, 6.3); ctx.fill(); }
      }
    }
    ctx.shadowBlur = 0;
    ctx.restore();

    // ---- v24.0 bullet decals (fixed 48-slot ring buffer): dark scorch + skin-coloured energy ring, projected on the surface ----
    ctx.save();
    for (i = 0; i < DECAL_MAX; i++) {
      var dcl = DECAL_POOL[i]; if (!dcl.active) continue;
      var dkk = dcl.t / dcl.life;
      var dal = FPS.decalFadeAlpha(dkk); /* v29.0 — smooth / crisp fade curve option */
      if (dal <= 0.015) continue;
      if (!M4.project(r.vp, W, H, dcl.x, dcl.y, dcl.z, tmpP)) continue;
      var dcx = tmpP.x, dcy = tmpP.y;
      if (dcx < -90 || dcx > W + 90 || dcy < -90 || dcy > H + 90) continue;
      // tangent basis on the surface plane (normal = dcl.nx/ny/nz)
      var dnx = dcl.nx, dny = dcl.ny, dnz = dcl.nz;
      var ux = 0, uy = 1, uz = 0; if (Math.abs(dny) > 0.9) { ux = 1; uy = 0; }
      var t1x = dny * uz - dnz * uy, t1y = dnz * ux - dnx * uz, t1z = dnx * uy - dny * ux;
      var t1l = Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z) || 1; t1x /= t1l; t1y /= t1l; t1z /= t1l;
      var t2x = dny * t1z - dnz * t1y, t2y = dnz * t1x - dnx * t1z, t2z = dnx * t1y - dny * t1x;
      var dpts = [], drad = 0, dok = true;
      for (var dqi = 0; dqi < 8; dqi++) {
        var dqa = dqi / 8 * Math.PI * 2, dca = Math.cos(dqa) * dcl.r, dsa = Math.sin(dqa) * dcl.r;
        if (!M4.project(r.vp, W, H, dcl.x + t1x * dca + t2x * dsa, dcl.y + t1y * dca + t2y * dsa, dcl.z + t1z * dca + t2z * dsa, tmpP)) { dok = false; break; }
        dpts.push(tmpP.x, tmpP.y);
        drad += Math.sqrt((tmpP.x - dcx) * (tmpP.x - dcx) + (tmpP.y - dcy) * (tmpP.y - dcy));
      }
      if (!dok) continue;
      drad /= 8;
      if (drad < 1.2) continue;
      function decalPath() {
        ctx.beginPath();
        if (drad < 2.6) { ctx.arc(dcx, dcy, 2.6, 0, 6.3); return; }
        ctx.moveTo(dpts[0], dpts[1]);
        for (var pi = 2; pi < 16; pi += 2) ctx.lineTo(dpts[pi], dpts[pi + 1]);
        ctx.closePath();
      }
      var dshape = dcl.shape || 'ring';
      if (dshape === 'ring') {
      ctx.globalCompositeOperation = 'source-over';
      decalPath();
      ctx.fillStyle = 'rgba(8,7,6,' + (0.52 * dal).toFixed(3) + ')';
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      decalPath();
      ctx.strokeStyle = hexToRgba(dcl.color, 0.92 * dal);
      ctx.lineWidth = Math.max(1, (drad < 2.6 ? 1.4 : drad * 0.22) * dal + 0.6);
      ctx.stroke();
      var dcoreR = Math.max(1, (drad < 2.6 ? 1.1 : drad * 0.42));
      var dcg = ctx.createRadialGradient(dcx, dcy, 0, dcx, dcy, dcoreR * 1.6);
      dcg.addColorStop(0, hexToRgba(dcl.core || dcl.color, 0.9 * dal));
      dcg.addColorStop(0.55, hexToRgba(dcl.color, 0.55 * dal));
      dcg.addColorStop(1, hexToRgba(dcl.color, 0));
      ctx.fillStyle = dcg; ctx.beginPath(); ctx.arc(dcx, dcy, dcoreR * 1.6, 0, 6.3); ctx.fill();
      continue;
      }
      /* v25.0 — skin-family glyph: dark scorch blot + glowing glyph strokes projected on the surface plane */
      var dcr = Math.cos(dcl.rot || 0), dsr = Math.sin(dcl.rot || 0);
      ctx.globalCompositeOperation = 'source-over';
      var blotR = Math.max(2.6, drad * 1.05);
      var dbl = ctx.createRadialGradient(dcx, dcy, 0, dcx, dcy, blotR);
      dbl.addColorStop(0, 'rgba(8,7,6,' + (0.55 * dal).toFixed(3) + ')');
      dbl.addColorStop(0.7, 'rgba(8,7,6,' + (0.32 * dal).toFixed(3) + ')');
      dbl.addColorStop(1, 'rgba(8,7,6,0)');
      ctx.fillStyle = dbl; ctx.beginPath(); ctx.arc(dcx, dcy, blotR, 0, 6.3); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = hexToRgba(dcl.color, 0.95 * dal);
      ctx.shadowColor = dcl.color; ctx.shadowBlur = Math.max(2, drad * 0.55);
      ctx.lineWidth = Math.max(1, drad * 0.13);
      var dpaths = decalBasePaths(dshape);
      for (var dpi = 0; dpi < dpaths.length; dpi++) {
        var pl = dpaths[dpi];
        ctx.beginPath();
        var pok = true;
        for (var dq = 0; dq < pl.length; dq++) {
          var uu = pl[dq][0], vv = pl[dq][1];
          var ru = (uu * dcr - vv * dsr) * dcl.r, rv = (uu * dsr + vv * dcr) * dcl.r;
          if (!M4.project(r.vp, W, H, dcl.x + t1x * ru + t2x * rv, dcl.y + t1y * ru + t2y * rv, dcl.z + t1z * ru + t2z * rv, tmpP)) { pok = false; break; }
          if (dq === 0) ctx.moveTo(tmpP.x, tmpP.y); else ctx.lineTo(tmpP.x, tmpP.y);
        }
        if (pok) ctx.stroke();
      }
      ctx.shadowBlur = 0;
      var dcoreR2 = Math.max(1.4, drad * 0.34);
      var dcg2 = ctx.createRadialGradient(dcx, dcy, 0, dcx, dcy, dcoreR2 * 1.8);
      dcg2.addColorStop(0, hexToRgba(dcl.core || dcl.color, 0.95 * dal));
      dcg2.addColorStop(0.5, hexToRgba(dcl.color, 0.6 * dal));
      dcg2.addColorStop(1, hexToRgba(dcl.color, 0));
      ctx.fillStyle = dcg2; ctx.beginPath(); ctx.arc(dcx, dcy, dcoreR2 * 1.8, 0, 6.3); ctx.fill();
    }
    ctx.restore();

    // ---- soft dark ground shadows under bots (grounded feel) ----
    ctx.save();
    for (i = 1; i < G.ents.length; i++) {
      var es = G.ents[i]; if (!es.alive) continue;
      if (!M4.project(r.vp, W, H, es.pos.x, es.pos.y + 0.012, es.pos.z, tmpP)) continue;
      var shK = clamp(1 - (es.pos.y || 0) * 0.22, 0.35, 1);
      var srx = 0.56 * focal / Math.max(0.5, tmpP.w) * shK;
      var sry = srx * 0.34;
      if (srx < 2 || tmpP.x < -srx * 2 || tmpP.x > W + srx * 2 || tmpP.y < -srx * 2 || tmpP.y > H + srx * 2) continue;
      ctx.save();
      ctx.translate(tmpP.x, tmpP.y);
      ctx.scale(1, sry / srx);
      var shg = ctx.createRadialGradient(0, 0, 0, 0, 0, srx);
      shg.addColorStop(0, 'rgba(0,0,0,' + (0.44 * shK).toFixed(3) + ')');
      shg.addColorStop(0.55, 'rgba(0,0,0,' + (0.24 * shK).toFixed(3) + ')');
      shg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shg;
      ctx.beginPath(); ctx.arc(0, 0, srx, 0, 6.3); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // ---- bot health bars & nameplates ----
    ctx.save();
    ctx.textAlign = 'center';
    for (i = 1; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive || e === spCam) continue;
      var dcam = Math.sqrt((e.pos.x - camPX) * (e.pos.x - camPX) + (e.pos.z - camPZ) * (e.pos.z - camPZ));
      if (dcam > 36 || (e.team !== p.team && (e.hp >= e.maxHp && dcam > 20 && (e.revealT || 0) <= 0))) continue;
      if (!M4.project(r.vp, W, H, e.pos.x, e.pos.y + 2.15, e.pos.z, tmpP)) continue;
      if (tmpP.x < -60 || tmpP.x > W + 60 || tmpP.y < -30 || tmpP.y > H + 30) continue;
      var alpha = clamp(1.15 - dcam / 40, 0.25, 1);
      var bw = clamp(62 - dcam * 0.8, 34, 62), bh = 4;
      var ally = e.team === p.team;
      ctx.font = '700 ' + (H < 500 ? 10 : 11) + 'px "Barlow Condensed", sans-serif';
      ctx.fillStyle = ally ? 'rgba(140,246,255,' + alpha + ')' : 'rgba(255,150,168,' + alpha + ')';
      ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 3;
      ctx.fillText((e.owner ? '👑 OWNER · ' : '') + e.name, tmpP.x, tmpP.y - 8);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(4,8,14,' + (0.65 * alpha) + ')';
      ctx.fillRect(tmpP.x - bw / 2 - 1, tmpP.y - 4, bw + 2, bh + 2);
      ctx.fillStyle = ally ? '#38e6ff' : '#ff5a72';
      ctx.fillRect(tmpP.x - bw / 2, tmpP.y - 3, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
    }
    ctx.restore();

    // ---- v22.0 floating 3D damage popups (pop-scale, dark outline, crit glow + accent bar) ----
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (i = 0; i < FX.nums.length; i++) {
      var nu = FX.nums[i];
      if (!M4.project(r.vp, W, H, nu.x + nu.ox, nu.y + nu.t * 1.05, nu.z, tmpP)) continue;
      var na = 1 - Math.pow(nu.t / nu.life, 2.4);
      var popK = nu.t < 0.09 ? 0.62 + (nu.t / 0.09) * 0.55 : 1.17 - Math.min(0.17, (nu.t - 0.09) * 0.9);
      var fs = (nu.big ? 34 : 23) * popK;
      var yy = tmpP.y - nu.t * 58;
      ctx.font = '900 ' + fs.toFixed(1) + 'px "Barlow Condensed", "Pretendard", "Apple SD Gothic Neo", sans-serif';
      ctx.lineJoin = 'round';
      ctx.lineWidth = nu.big ? 6 : 4.5; ctx.strokeStyle = 'rgba(8,11,18,' + (0.9 * na).toFixed(3) + ')';
      ctx.shadowColor = nu.big ? 'rgba(255,120,40,.95)' : 'rgba(0,0,0,.45)';
      ctx.shadowBlur = nu.big ? 14 : 5;
      ctx.strokeText(nu.text, tmpP.x, yy);
      ctx.shadowBlur = 0;
      ctx.fillStyle = hexToRgba(nu.color, na);
      ctx.fillText(nu.text, tmpP.x, yy);
      if (nu.big) {
        var uw = fs * 0.62;
        ctx.strokeStyle = hexToRgba('#ff7a3c', na * 0.9); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(tmpP.x - uw, yy + fs * 0.56); ctx.lineTo(tmpP.x + uw, yy + fs * 0.56); ctx.stroke();
      }
    }
    ctx.restore();

    // ---- directional damage arcs ----
    if (FX.arcs.length) {
      ctx.save();
      ctx.lineCap = 'round';
      for (i = 0; i < FX.arcs.length; i++) {
        var arc = FX.arcs[i];
        var rel = arc.yaw - camYawV;
        var ang2 = -Math.PI / 2 + rel;
        var al2 = (1 - arc.t / arc.life);
        var rrA = Math.min(W, H) * 0.205, aA = al2 * 0.82;
        ctx.strokeStyle = 'rgba(255,70,100,' + (aA * 0.32).toFixed(3) + ')';
        ctx.lineWidth = 9; ctx.shadowColor = 'rgba(255,40,70,.7)'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(W / 2, H / 2, rrA, ang2 - 0.27, ang2 + 0.27); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,128,146,' + aA.toFixed(3) + ')';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(W / 2, H / 2, rrA, ang2 - 0.2, ang2 + 0.2); ctx.stroke();
      }
      ctx.restore();
    }

    // ---- training markers ----
    if (G.match && G.match.training && G.map && G.map.markers) {
      ctx.save(); ctx.textAlign = 'center';
      for (i = 0; i < G.map.markers.length; i++) {
        var mk = G.map.markers[i];
        [-12.6].forEach(function (mz) {
          if (!M4.project(r.vp, W, H, mk.x, 3.1, mz, tmpP)) return;
          if (tmpP.w > 52 || tmpP.w < 3) return;
          var al3 = clamp(1.25 - tmpP.w / 42, 0.15, 0.95);
          ctx.font = '700 14px "Barlow Condensed", sans-serif';
          ctx.fillStyle = 'rgba(150,240,255,' + al3 + ')';
          ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4;
          ctx.fillText(mk.range + 'M', tmpP.x, tmpP.y);
          ctx.shadowBlur = 0;
        });
      }
      ctx.restore();
    }

    // ---- grenade arc preview ----
    if (p.alive && RA.WEAPONS[p.weapon] && RA.WEAPONS[p.weapon].grenade && !RA.WEAPONS[p.weapon].annihilator && p.grenades > 0 && G.state === 'playing') {
      var fwd = aimDir(p.yaw, p.pitch);
      var cyv = Math.cos(p.yaw), syv = Math.sin(p.yaw);
      var sx0 = p.pos.x + cyv * 0.25 + fwd[0] * 0.6, sy0 = p.pos.y + p.eyeY - 0.05 + fwd[1] * 0.5, sz0 = p.pos.z + syv * 0.25 + fwd[2] * 0.6;
      var vx = fwd[0] * 14.5 + p.vel.x * 0.5, vy = fwd[1] * 14.5 + 3.4, vz = fwd[2] * 14.5 + p.vel.z * 0.5;
      var skinG = skinOf(p.weapon);
      ctx.save();
      for (var st = 1; st <= 30; st++) {
        var sdt = 0.045;
        vy -= GRAV * sdt; sx0 += vx * sdt; sy0 += vy * sdt; sz0 += vz * sdt;
        if (sy0 < 0.15) break;
        if (st % 2 === 0 && M4.project(r.vp, W, H, sx0, sy0, sz0, tmpP)) {
          ctx.fillStyle = hexToRgba(skinG.proj || '#9be7ff', clamp(0.75 - st * 0.02, 0.1, 0.8));
          ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, clamp(4.2 - st * 0.08, 1.5, 4.2), 0, 6.3); ctx.fill();
        }
      }
      ctx.restore();
    }

    // ---- melee slash arc ----
    if (p.vmSlash > 0 && p.alive && RA.WEAPONS[p.weapon] && RA.WEAPONS[p.weapon].melee) {
      var isKn2 = p.weapon === 'knife';
      var heavyArc = (p.weapon === 'hammer' || p.weapon === 'axe' || p.weapon === 'baseball');
      var sk = skinOf(p.weapon), skfx = skinFx(sk);
      var q3 = 1 - p.vmSlash;
      var ccx = isKn2 ? W * 0.5 : W * 0.56, ccy = isKn2 ? H * 0.56 : H * 0.60, rad = Math.min(W, H) * (isKn2 ? 0.34 : (heavyArc ? 0.56 : 0.50));
      var a0 = (isKn2 ? -1.9 : -2.15) + q3 * (isKn2 ? 1.5 : 2.0);
      var arcSpan = isKn2 ? 0.9 : (heavyArc ? 1.75 : 1.35);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = hexToRgba(skfx.tr2 || '#fff', Math.sin(q3 * Math.PI) * 0.92);
      ctx.lineWidth = (isKn2 ? 8 : (heavyArc ? 20 : 15)) * (1 - q3 * 0.5);
      ctx.shadowColor = skfx.tr || '#fff'; ctx.shadowBlur = isKn2 ? 14 : (heavyArc ? 32 : 26);
      ctx.beginPath(); ctx.arc(ccx, ccy, rad, a0, a0 + arcSpan * (0.5 + q3 * 0.6)); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (Math.sin(q3 * Math.PI) * 0.95) + ')';
      ctx.lineWidth = isKn2 ? 2.5 : (heavyArc ? 5 : 4);
      ctx.beginPath(); ctx.arc(ccx, ccy, rad - 4, a0 + 0.1, a0 + arcSpan * 0.85 * (0.5 + q3 * 0.6)); ctx.stroke();
      ctx.restore();
    }

    // ---- knife spin / twirl glint streak (v3.5) ----
    if (p.vmSpin > 0 && p.alive && (p.weapon === 'knife' || p.weapon === 'katana' || p.weapon === 'op_lightsaber')) {
      var spq2 = 1 - clamp(p.vmSpin / 0.55, 0, 1);
      var skS = skinOf(p.weapon);
      var alphaS = Math.sin(spq2 * Math.PI);
      var gcx = W * 0.54, gcy = H * 0.56, grad = Math.min(W, H) * 0.27;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (var gi2 = 0; gi2 < 3; gi2++) {
        var a0s = spq2 * Math.PI * 2 + gi2 * (Math.PI * 2 / 3);
        ctx.strokeStyle = 'rgba(190, 248, 255,' + (alphaS * (gi2 === 0 ? 0.92 : 0.5)) + ')';
        ctx.lineWidth = (gi2 === 0 ? 5.5 : 2.5) * (0.6 + alphaS * 0.6);
        ctx.shadowColor = skS.proj || '#9be7ff'; ctx.shadowBlur = gi2 === 0 ? 18 : 10;
        ctx.beginPath();
        ctx.ellipse(gcx, gcy, grad * 1.05, grad * 0.42, -0.5, a0s, a0s + 0.85);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (alphaS * (gi2 === 0 ? 0.95 : 0.55)) + ')';
        ctx.lineWidth = gi2 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.ellipse(gcx, gcy, grad * 1.0, grad * 0.40, -0.5, a0s + 0.08, a0s + 0.62);
        ctx.stroke();
      }
      var gx2 = gcx + Math.cos(spq2 * Math.PI * 2) * grad * 0.55, gy2 = gcy + Math.sin(spq2 * Math.PI * 2) * grad * 0.24;
      var grdS = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, 42 * alphaS + 6);
      grdS.addColorStop(0, 'rgba(255,255,255,' + (0.95 * alphaS) + ')');
      grdS.addColorStop(0.35, 'rgba(160,244,255,' + (0.6 * alphaS) + ')');
      grdS.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = grdS; ctx.beginPath(); ctx.arc(gx2, gy2, 42 * alphaS + 6, 0, 6.3); ctx.fill();
      ctx.restore();
    }

    // ---- viewmodel muzzle flash starburst ----
    if (p.alive && p.muzzleT > 0) {
      var wk = RA.WEAPONS[p.weapon];
      if (!wk.melee && !wk.grenade) {
        if (M4.project(r.proj, W, H, vmMuzzle[0], vmMuzzle[1], vmMuzzle[2], tmpP)) {
          var sk2 = skinOf(p.weapon), fx2 = skinFx(sk2);
          var mk = clamp(p.muzzleT / 0.06, 0, 1.2) * (0.78 + Math.random() * 0.34);
          var mr = ((wk.pellets || 1) > 1 ? 54 : (wk.scope ? 52 : ((wk.id === 'rpg' || wk.id === 'plasma_rpg') ? 66 : (wk.flame ? 48 : (wk.beam ? 44 : 34))))) * (0.55 + mk * 0.6) * (H / 700 + 0.35) * 0.62;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var mg = ctx.createRadialGradient(tmpP.x, tmpP.y, 0, tmpP.x, tmpP.y, mr * 1.25);
          mg.addColorStop(0, hexToRgba(fx2.tr2 || '#ffffff', 0.96 * mk));
          mg.addColorStop(0.32, hexToRgba(fx2.muzzle || '#fff', 0.88 * mk));
          mg.addColorStop(1, hexToRgba(fx2.muzzle || '#fff', 0));
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(tmpP.x, tmpP.y, mr * 1.25, 0, 6.3); ctx.fill();
          ctx.translate(tmpP.x, tmpP.y);
          ctx.rotate(Math.random() * 6.3);
          var spikes = 8;
          ctx.fillStyle = hexToRgba(fx2.tr2 || '#ffe9c4', 0.93 * mk);
          ctx.beginPath();
          for (var sp = 0; sp < spikes; sp++) {
            var aOut = sp * Math.PI * 2 / spikes, lenO = mr * (sp % 2 === 0 ? 1.7 : 1.05);
            ctx.lineTo(Math.cos(aOut) * lenO, Math.sin(aOut) * lenO);
            var aIn = aOut + Math.PI / spikes, lenI = mr * (sp % 2 === 0 ? 0.36 : 0.52);
            ctx.lineTo(Math.cos(aIn) * lenI, Math.sin(aIn) * lenI);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,' + (0.95 * mk) + ')';
          ctx.beginPath(); ctx.arc(0, 0, mr * 0.42, 0, 6.3); ctx.fill();
          ctx.strokeStyle = hexToRgba(fx2.tr || '#fff', 0.88 * mk);
          ctx.lineWidth = 2.2; ctx.lineCap = 'round';
          for (var sj = 0; sj < 4; sj++) {
            var sa = sj * Math.PI / 2 + 0.4;
            ctx.beginPath(); ctx.moveTo(Math.cos(sa) * mr * 0.5, Math.sin(sa) * mr * 0.5);
            ctx.lineTo(Math.cos(sa) * mr * 2.2, Math.sin(sa) * mr * 2.2); ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
  }

  // v4.2 — ☢️ 초토화 detonation FX: map-wide orange shockwaves, fire pillars and debris
  FPS.fxAnnihilator = function () {
    var p = G.ents && G.ents[0]; if (!p) return;
    var map = G.map || {};
    var half = (map.half || 22) * 1.6;
    addRing(p.pos.x, 0.4, p.pos.z, half, hexCol('#ffd23f'), 1.1, 'shock');
    addRing(p.pos.x, 0.8, p.pos.z, half * 0.7, hexCol('#ff7a2e'), 0.8, 'shock');
    addRing(p.pos.x, 1.2, p.pos.z, half * 0.4, hexCol('#fff3b0'), 0.5, 'shock');
    addFlash(p.pos.x, 3.5, p.pos.z, 9, '#ffe45c', 0.35);
    addParts(p.pos.x, 3.0, p.pos.z, 40, [255, 160, 50], 16, 1.0, 0.2, 8);
    addParts(p.pos.x, 5.0, p.pos.z, 26, [255, 220, 90], 11, 1.2, 0.16, 4);
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive || e.team === 0) continue;
      FPS.fxExplosion(e.pos.x, e.pos.y + 1.0, e.pos.z, 5.5, '#ff9a3e');
      addRing(e.pos.x, 0.5, e.pos.z, 7.5, hexCol('#ffd23f'), 0.7, 'shock');
      addParts(e.pos.x, 1.4, e.pos.z, 22, [255, 120, 40], 12, 0.9, 0.15, 6);
      addFlash(e.pos.x, 2.0, e.pos.z, 5.0, '#fff3b0', 0.3);
    }
    if (G.match && G.match.training && G.targets) {
      for (var t = 0; t < G.targets.length; t++) {
        var tg = G.targets[t];
        addRing(tg.x, 0.4, tg.z, 5.0, hexCol('#ffd23f'), 0.6, 'shock');
        addParts(tg.x, 1.2, tg.z, 16, [255, 150, 60], 10, 0.8, 0.12, 6);
      }
    }
    addFlash(p.pos.x, p.pos.y + p.eyeY - 0.1, p.pos.z, 3.6, '#fff3b0', 0.22);
  };

  var hexCache2 = {};
  function hexToRgba(hex, a) {
    if (hex && hex.indexOf('rgb') === 0) return hex.replace('rgb(', 'rgba(').replace(')', ',' + a + ')');
    var c = hexCache2[hex];
    if (!c) { c = Geo.hexRGB(hex || '#ffffff'); hexCache2[hex] = c; }
    return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + a + ')';
  }

  /* ============================================================
     RENDER
     ============================================================ */
  FPS.render = function (time) {
    if (!G || !G.map) return;
    if (!r.resize()) return;
    sizeFx();
    var p = G.ents[0], w = currentWeapon();
    var baseFov = computeBaseFov();
    var zoom = lerp(1, w.adsZoom || 1, p.adsEased);
    var fov = clamp(baseFov / zoom + p.fovKick + (p.dashT > 0 ? 4 : 0), 11, 125);
    FPS.view.fov = fov;
    var scoped = !!(w.scope && p.adsEased > 0.6 && p.alive);
    FPS.view.scoped = scoped;
    var scopeEl = document.getElementById('scope');
    var crossEl = document.getElementById('crosshair');
    if (scoped) scopeEl.classList.remove('hidden'); else scopeEl.classList.add('hidden');
    var touchEl = document.getElementById('touch'); if (touchEl) touchEl.classList.toggle('scoped', scoped);
    crossEl.classList.toggle('scoped', scoped);
    crossEl.classList.toggle('ads', p.adsEased > 0.55 && !scoped);
    if (w.scope) document.getElementById('scopeZoom').textContent = (w.adsZoom || 1).toFixed(1) + 'x';

    var shake = p.shake;
    var spEnt = (RA.Core && RA.Core.spectateTarget) ? RA.Core.spectateTarget() : null;
    var yaw, pitch, ex, ez, ey, rollCam = 0;
    if (spEnt) {
      // v3.7 teammate spectate: camera rides the alive ally's eye position + facing (yaw / aim pitch)
      yaw = spEnt.yaw;
      pitch = clamp(spEnt.pitch || 0, -1.2, 1.2);
      ex = spEnt.pos.x; ez = spEnt.pos.z; ey = spEnt.pos.y + 1.58 + Math.sin(time * 2.1) * 0.012;
      fov = baseFov; FPS.view.fov = fov; FPS.view.danceY = 0;
    } else {
      // v4.3 dance: rhythmic teabag squat (camera Y bounce) + left-right sway
      var danceY = DANCE.on ? DANCE.bounce : 0;
      var danceSide = DANCE.on ? DANCE.swayX : 0;
      FPS.view.danceY = danceY;
      yaw = p.yaw + p.recoilYaw + Math.sin(time * 61) * 0.011 * shake + (DANCE.on ? DANCE.swayX * 0.45 : 0);
      pitch = clamp(p.pitch + p.camKick * 0.32 + Math.cos(time * 53) * 0.009 * shake + (DANCE.on ? Math.sin(DANCE.phase) * 0.022 : 0), -1.5, 1.5);
      if (!p.alive) pitch = clamp(pitch - 0.22, -1.5, 1.5);
      var bobY = Math.abs(Math.sin(p.bobPhase)) * 0.04 * (p.bobAmt || 0) * (1 - p.adsEased * 0.7);
      var bobX = Math.cos(p.bobPhase) * 0.024 * (p.bobAmt || 0) * (1 - p.adsEased * 0.7);
      ex = p.pos.x + Math.cos(p.yaw) * (bobX + danceSide);
      ez = p.pos.z + Math.sin(p.yaw) * (bobX + danceSide);
      ey = p.pos.y + p.eyeY + bobY + Math.sin(time * 47) * 0.018 * shake - danceY;
      // v22.0 — camera roll: slide tilt + subtle strafe lean
      var localRight = p.vel.x * Math.cos(p.yaw) + p.vel.z * Math.sin(p.yaw);
      rollCam = (p.slideRoll || 0) + clamp(localRight / 7.5, -1, 1) * 0.016;
    }
    if (r.setMuzzleLight) r.setMuzzleLight((!spEnt && p.alive && p.muzzleT > 0) ? clamp(p.muzzleT / 0.06, 0, 1) * 0.85 : 0);
    r.beginFrame(ex, ey, ez, yaw, pitch, fov, time, rollCam);

    if (r.isGL()) {
      try {
        r.clear();
        r.drawSky(yaw, pitch, time);
        r.drawWorld();
        r.drawDynamic(buildDyn(time));
        if (!scoped && p.alive) {
          var vmArr = buildViewmodel(p, time);
          if (vmArr.length) r.drawViewmodel(vmArr, vmArr._pat || 0);
        }
        r.sampleGL();
      } catch (err) {
        // WebGL broke mid-frame (driver reset / context loss): fall back to 2D and draw now.
        r.failWebGL(false);
        r.begin2D();
        r.drawSky2D(yaw, pitch, time);
        r.drawWorld2D(buildDyn(time));
        if (!scoped && p.alive) { var vmArrF = buildViewmodel(p, time); if (vmArrF.length) r.drawViewmodel2D(vmArrF); }
      }
    } else {
      r.begin2D();
      r.drawSky2D(yaw, pitch, time);
      r.drawWorld2D(buildDyn(time));
      if (!scoped && p.alive) {
        var vmArr2 = buildViewmodel(p, time);
        if (vmArr2.length) r.drawViewmodel2D(vmArr2);
      }
    }
    drawFX(time);
  };

  RA.FPS = FPS;
})(window.RA);
