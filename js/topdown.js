/* RIVALS ARENA — Top-Down Arena mode: twin-stick 2D renderer + gameplay */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var G = null, canvas = null, ctx = null, W = 0, H = 0, dpr = 1;
  var camX = 0, camY = 0, scale = 24, shake = 0;
  var IN = null;
  var mouse = { x: 0, y: 0, has: false, down: false };
  var FX = { tracers: [], parts: [], nums: [], rings: [], flashes: [] };
  var TD = RA.TD = { FX: FX };
  var STEP = 0.56, PR = 0.42, PH = 1.78;

  var BOTW = {
    ar: { dmg: 12, headMul: 1.5, interval: 0.13, range: 40, pellets: 1, errMul: 1, sfx: 'ar', pref: [7, 14] },
    sniper: { dmg: 54, headMul: 1.9, interval: 1.9, range: 44, pellets: 1, errMul: 0.45, sfx: 'sniper', pref: [14, 24] },
    shotgun: { dmg: 8, headMul: 1.2, interval: 1.0, range: 14, pellets: 6, errMul: 2.4, sfx: 'shotgun', pref: [3, 6] },
    katana: { melee: true, dmg: 26, interval: 0.8, range: 2.8, sfx: 'katana', pref: [0, 2.2] },
    knife: { melee: true, dmg: 22, interval: 0.55, range: 2.3, sfx: 'knife', pref: [0, 2.0] },
    smg: { dmg: 7, headMul: 1.4, interval: 0.075, range: 26, pellets: 1, errMul: 1.35, sfx: 'smg', pref: [5, 11] },
    revolver: { dmg: 26, headMul: 1.9, interval: 0.95, range: 32, pellets: 1, errMul: 0.7, sfx: 'revolver', pref: [7, 15] },
    minigun: { dmg: 6, headMul: 1.3, interval: 0.06, range: 24, pellets: 1, errMul: 1.7, sfx: 'minigun', pref: [6, 12] },
    bow: { dmg: 34, headMul: 1.7, interval: 1.6, range: 34, pellets: 1, errMul: 0.6, sfx: 'bow', pref: [9, 20] },
    rpg: { dmg: 52, headMul: 1.0, interval: 2.2, range: 32, pellets: 1, errMul: 0.9, sfx: 'rpg', pref: [8, 18] },
    railgun: { dmg: 48, headMul: 1.5, interval: 2.0, range: 40, pellets: 1, errMul: 0.45, sfx: 'railgun', pref: [10, 22] },
    pistol: { dmg: 10, headMul: 1.6, interval: 0.35, range: 26, pellets: 1, errMul: 1.0, sfx: 'pistol', pref: [5, 11] },
    burst: { dmg: 9, headMul: 1.5, interval: 0.5, range: 30, pellets: 1, errMul: 0.8, sfx: 'burst', pref: [8, 16] },
    deagle: { dmg: 24, headMul: 1.9, interval: 1.1, range: 30, pellets: 1, errMul: 0.7, sfx: 'deagle', pref: [6, 14] },
    crossbow: { dmg: 32, headMul: 1.6, interval: 1.6, range: 34, pellets: 1, errMul: 0.5, sfx: 'crossbow', pref: [9, 20], aimTime: 0.5 },
    flare: { dmg: 10, headMul: 1.1, interval: 0.9, range: 28, pellets: 1, errMul: 1.4, sfx: 'flare', pref: [6, 15] },
    freeze: { dmg: 12, headMul: 1.2, interval: 0.9, range: 26, pellets: 1, errMul: 1.2, sfx: 'freeze', pref: [6, 14] },
    hammer: { melee: true, dmg: 28, interval: 1.0, range: 2.6, sfx: 'hammer', pref: [0, 2.2] },
    plasma: { dmg: 10, headMul: 1.4, interval: 0.14, range: 28, pellets: 1, errMul: 1.25, sfx: 'plasma', pref: [7, 14] },
    dual: { dmg: 7, headMul: 1.4, interval: 0.14, range: 24, pellets: 1, errMul: 1.3, sfx: 'dual', pref: [4, 10] },
    db: { dmg: 9, headMul: 1.2, interval: 1.15, range: 12, pellets: 6, errMul: 2.6, sfx: 'db', pref: [2, 5] },
    auto_shot: { dmg: 6, headMul: 1.2, interval: 0.32, range: 11, pellets: 5, errMul: 2.6, sfx: 'auto_shot', pref: [2, 5] },
    lmg: { dmg: 9, headMul: 1.5, interval: 0.1, range: 32, pellets: 1, errMul: 1.5, sfx: 'lmg', pref: [8, 16] },
    sniper_auto: { dmg: 30, headMul: 1.9, interval: 1.15, range: 42, pellets: 1, errMul: 0.55, sfx: 'sniper_auto', pref: [10, 22], aimTime: 0.6 },
    axe: { melee: true, dmg: 30, interval: 0.9, range: 2.7, sfx: 'axe', pref: [0, 2.3] },
    flamethrower: { dmg: 3, headMul: 1.0, interval: 0.09, range: 7, pellets: 1, errMul: 2.2, sfx: 'flamethrower', pref: [1.5, 4.5] },
    laser: { dmg: 6, headMul: 1.3, interval: 0.09, range: 30, pellets: 1, errMul: 0.8, sfx: 'laser', pref: [6, 14] },
    silenced: { dmg: 13, headMul: 1.9, interval: 0.6, range: 28, pellets: 1, errMul: 0.75, sfx: 'silenced', pref: [6, 13] },
    tac_ar: { dmg: 10, headMul: 1.5, interval: 0.13, range: 32, pellets: 1, errMul: 0.85, sfx: 'tac_ar', pref: [8, 16] },
    ak: { dmg: 13, headMul: 1.6, interval: 0.15, range: 28, pellets: 1, errMul: 1.1, sfx: 'ak', pref: [6, 14] },
    p90: { dmg: 6, headMul: 1.3, interval: 0.065, range: 22, pellets: 1, errMul: 1.4, sfx: 'p90', pref: [4, 10] },
    ump: { dmg: 9, headMul: 1.4, interval: 0.11, range: 24, pellets: 1, errMul: 1.15, sfx: 'ump', pref: [5, 11] },
    pump: { dmg: 9, headMul: 1.25, interval: 1.05, range: 12, pellets: 6, errMul: 2.4, sfx: 'pump', pref: [3, 6] },
    sawed: { dmg: 9, headMul: 1.15, interval: 1.0, range: 9, pellets: 7, errMul: 2.8, sfx: 'sawed', pref: [1.5, 4] },
    rail_pistol: { dmg: 30, headMul: 1.5, interval: 1.5, range: 34, pellets: 1, errMul: 0.5, sfx: 'rail_pistol', pref: [8, 18] },
    ice_staff: { dmg: 11, headMul: 1.15, interval: 1.3, range: 26, pellets: 1, errMul: 1.2, sfx: 'ice_staff', pref: [6, 14] },
    plasma_rpg: { dmg: 46, headMul: 1.0, interval: 2.3, range: 30, pellets: 1, errMul: 0.9, sfx: 'plasma_rpg', pref: [8, 18] },
    shuriken: { dmg: 12, headMul: 1.3, interval: 0.6, range: 24, pellets: 1, errMul: 1.2, sfx: 'shuriken', pref: [5, 11] },
    baseball: { melee: true, dmg: 24, interval: 0.75, range: 2.4, sfx: 'baseball', pref: [0, 2.0] }
  };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function hexRGB(hex) { return RA.Geo.hexRGB(hex); }
  function shade(hex, k) { var c = hexRGB(hex); return 'rgb(' + Math.round(clamp(c[0] * k, 0, 1) * 255) + ',' + Math.round(clamp(c[1] * k, 0, 1) * 255) + ',' + Math.round(clamp(c[2] * k, 0, 1) * 255) + ')'; }
  function rgba(hex, a) { var c = hexRGB(hex); return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + a + ')'; }
  function skinOf(wid) { var w = RA.WEAPONS[wid]; if (w && w.opSkin) return w.opSkin; return RA.SKIN_BY_ID[G.save['skin_' + wid] || 'classic'] || RA.SKINS[0]; }
  function currentWeapon() { return RA.WEAPONS[G.ents[0].weapon]; }

  /* Admin combat cheats — getters are gated by a verified admin session in Core. */
  function cheatInfAmmo() { return !!(RA.Core && RA.Core.cheatActive && RA.Core.cheatActive('infiniteAmmo')); }
  function cheatSpeedMul() { return (RA.Core && RA.Core.cheatSpeed) ? RA.Core.cheatSpeed() : 1; }

  TD.init = function (g, cv) {
    G = g; canvas = cv; ctx = canvas.getContext('2d'); IN = RA.FPS.IN;
    // v4.4 — track the mouse at window level: overlay layers (#lookZone when a hybrid touch laptop
    // starts in touch mode) must never stop top-down aiming. Firing/ADS on PC mouse is handled by
    // the unified window-level mouse handler in fps.js (works for both 3D and top-down).
    window.addEventListener('mousemove', function (e) {
      if (!G || G.screen !== 'game' || !G.topdown) return;
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.has = true;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };

  TD.onKey = function (code, down) {
    if (!G || !G.topdown) return;
    if (!down) return;
    if (code === 'ShiftLeft' || code === 'ShiftRight') IN.dash = true;
    else if (code === 'KeyC' || code === 'ControlLeft') IN.slide = true;
    else if (code === 'KeyR') IN.reload = true;
  };

  TD.loadMap = function (map) {
    TD.resetFX();
  };

  TD.resetFX = function () {
    FX.tracers.length = 0; FX.parts.length = 0; FX.nums.length = 0; FX.rings.length = 0; FX.flashes.length = 0;
  };

  TD.startRound = function () {
    var p = G.ents[0];
    p.vel.x = 0; p.vel.z = 0; p.vel.y = 0; p.onGround = true;
    p.fireCd = 0.35; p.reloading = false; p.reloadT = 0; p.reloadTotal = 1; p.autoReloadT = 0; p.boltT = 0;
    p.ads = 0; p.adsEased = 0; p.dashCd = 0; p.dashT = 0; p.slideCd = 0; p.slideT = 0; p.padBoost = 0; p.padCd = 0; p.hurtFlash = 0; p.hitFlash = 0; p.revealT = 0; p.vmSpin = 0; p.spinCd = 0;
    p.ammo = {};
    var allIds = RA.ALL_WEAPON_IDS || RA.WEAPON_ORDER;
    for (var wi = 0; wi < allIds.length; wi++) {
      var wp0 = RA.WEAPONS[allIds[wi]];
      if (wp0 && !wp0.melee && !wp0.grenade) p.ammo[wp0.id] = wp0.mag;
    }
    var lw = G.save.last_weapon;
    var loList = (RA.FPS && RA.FPS.loadoutList) ? RA.FPS.loadoutList() : ['ar'];
    var uw0 = RA.WEAPONS[loList[3]];
    p.grenades = (uw0 && uw0.grenadeCount) ? uw0.grenadeCount : 1;
    if (lw && loList.indexOf(lw) >= 0 && (!RA.WEAPONS[lw] || !RA.WEAPONS[lw].grenade)) p.weapon = lw;
    else {
      var firstUsable = loList.filter(function (wid) { return RA.WEAPONS[wid] && !RA.WEAPONS[wid].grenade; })[0];
      p.weapon = firstUsable || 'ar';
    }
    p.pendingBurst = 0; p.dualSide = 0; p.slowT = 0; p.slowMul = 1; p.burn = null;
    RA.Core.questEvent('weapon', p.weapon);
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i];
      e.vel.x = 0; e.vel.z = 0; e.pitch = 0; e.hitFlash = 0; e.revealT = 0;
      e.burn = null; e.slowT = 0; e.slowMul = 1;
      e.yaw = e.spawnYaw || 0;
      initBotAI(e);
    }
    TD.resetFX();
    RA.FPS.updateHotbar();
    RA.FPS.clearInput();
    var b = document.getElementById('btnAds'); if (b) b.classList.remove('on');
    camX = p.pos.x; camY = p.pos.z;
    mouse.has = false;
  };

  function initBotAI(e) {
    e.ai = {
      thinkT: Math.random() * 0.2, path: null, pathIdx: 0, pathT: 0, strafeDir: Math.random() < 0.5 ? 1 : -1, strafeT: rand(0.5, 1.4),
      reactT: 0, los: false, losT: 0, fireCd: rand(0.5, 1.3), burstLeft: 0, burstCd: 0, dashCd: 0, dashT: 0,
      stuckT: 0, lx: e.pos.x, lz: e.pos.z, aimYaw: e.yaw, moving: 0, target: null, velX: 0, velZ: 0, mvx: 0, mvz: 0, sniperAim: 0, walkPhase: 0, dashX: 0, dashZ: 0, knockT: 0, knockX: 0, knockZ: 0
    };
  }

  /* ---------------- 2D ray helpers ---------------- */
  function ray2D(ox, oz, dx, dz, maxT, minTop) {
    // returns nearest t of a box with top >= minTop
    var boxes = G.map.boxes, best = maxT;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.y + b.h < minTop) continue;
      if (b.h <= 0.25) continue;
      var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
      var tmin = 0, tmax = best;
      if (Math.abs(dx) < 1e-6) { if (ox < x0 || ox > x1) continue; }
      else {
        var t1 = (x0 - ox) / dx, t2 = (x1 - ox) / dx; if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) continue;
      }
      if (Math.abs(dz) < 1e-6) { if (oz < z0 || oz > z1) continue; }
      else {
        var t3 = (z0 - oz) / dz, t4 = (z1 - oz) / dz; if (t3 > t4) { var t5 = t3; t3 = t4; t4 = t5; }
        tmin = Math.max(tmin, t3); tmax = Math.min(tmax, t4); if (tmin > tmax) continue;
      }
      if (tmin < best && tmin > 0.01) best = tmin;
    }
    return best;
  }
  function los2D(ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.05) return true;
    dx /= d; dz /= d;
    return ray2D(ax, az, dx, dz, d, 1.1) >= d - 0.05;
  }
  function rayCircle(ox, oz, dx, dz, cx, cz, r) {
    var fx = ox - cx, fz = oz - cz;
    var b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r;
    var disc = b * b - 4 * c;
    if (disc < 0) return -1;
    var t = (-b - Math.sqrt(disc)) / 2;
    return t > 0.01 ? t : -1;
  }
  function pointBlocked(x, z) {
    var boxes = G.map.boxes;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.h > STEP && b.y + b.h > 1 && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) return true;
    }
    return false;
  }

  /* ---------------- FX ---------------- */
  function addTracer(x1, z1, x2, z2, color, life, w) {
    if (FX.tracers.length > 70) FX.tracers.shift();
    FX.tracers.push({ x1: x1, z1: z1, x2: x2, z2: z2, t: 0, life: life || 0.09, color: color || '#fff', w: w || 2 });
  }
  function addParts(x, z, n, color, speed, life, size) {
    if (FX.parts.length > 220) n = Math.min(n, 4);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = speed * rand(0.25, 1);
      FX.parts.push({ x: x, z: z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, t: 0, life: life * rand(0.5, 1.1), size: size * rand(0.6, 1.3), color: color });
    }
  }
  function addNumber(x, z, text, color, big) {
    if (FX.nums.length > 40) FX.nums.shift();
    FX.nums.push({ x: x + rand(-0.2, 0.2), z: z, text: text, color: color || '#fff', t: 0, life: 0.8, big: !!big });
  }
  function addRing(x, z, r1, color, life, type) {
    if (FX.rings.length > 24) FX.rings.shift();
    FX.rings.push({ x: x, z: z, r0: 0.3, r1: r1, t: 0, life: life || 0.45, color: color, type: type || 'shock' });
  }
  function addFlash(x, z, size, color, life) {
    if (FX.flashes.length > 30) FX.flashes.shift();
    FX.flashes.push({ x: x, z: z, t: 0, life: life || 0.06, size: size || 0.6, color: color || '#fff' });
  }
  TD.knifeSpin = function (p) {
    // v3.5 top-down twirl flourish: pure FX ring + glint, ZERO displacement
    addRing(p.pos.x, p.pos.z, 2.5, '#bff8ff', 0.5, 'shock');
    addRing(p.pos.x, p.pos.z, 1.7, '#ffffff', 0.4, 'shock');
    addParts(p.pos.x, p.pos.z, 10, '#d8fbff', 3.2, 0.35, 0.07);
  };
  TD.addArc = function (ax, az) {
    var p = G.ents[0];
    FX.rings.push({ x: p.pos.x, z: p.pos.z, r0: 1.0, r1: 1.05, t: 0, life: 0.9, color: '#FF3B5C', type: 'arc', yaw: Math.atan2(ax - p.pos.x, -(az - p.pos.z)) });
  };
  TD.fxExplosion = function (x, z, radius, color) {
    addRing(x, z, radius, color || '#ffb347', 0.5, 'explosion');
    addRing(x, z, radius * 0.65, '#ffffff', 0.28, 'shock');
    addRing(x, z, radius * 1.05, '#ff8a3d', 0.7, 'shock');
    addParts(x, z, 30, '#ffbe5c', 9, 0.7, 0.12);
    addParts(x, z, 16, '#ff5a2e', 6, 0.9, 0.15);
    addParts(x, z, 12, '#55555f', 3.5, 1.1, 0.24);
    addFlash(x, z, radius * 0.8, '#ffd9a0', 0.16);
  };
  TD.hitSpark = function (x, z, color, head) { addParts(x, z, head ? 8 : 5, head ? '#FFD34D' : (color || '#ffffff'), 5, 0.32, 0.06); };
  TD.addNumber = addNumber;
  TD.addFlash = addFlash;
  TD.fxAnnihilator = function () {
    var p = G.ents && G.ents[0]; if (!p) return;
    var half = (G.map && G.map.half ? G.map.half : 22) * 1.6;
    addRing(p.pos.x, p.pos.z, half, '#ffd23f', 1.1, 'shock');
    addRing(p.pos.x, p.pos.z, half * 0.7, '#ff7a2e', 0.8, 'shock');
    addRing(p.pos.x, p.pos.z, half * 0.4, '#fff3b0', 0.5, 'shock');
    addFlash(p.pos.x, p.pos.z, 8, '#ffe45c', 0.35);
    addParts(p.pos.x, p.pos.z, 40, '#ffa032', 14, 1.0, 0.2);
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive || e.team === 0) continue;
      TD.fxExplosion(e.pos.x, e.pos.z, 5.5, '#ff9a3e');
      addRing(e.pos.x, e.pos.z, 7.5, '#ffd23f', 0.7, 'shock');
      addParts(e.pos.x, e.pos.z, 22, '#ff7a2e', 10, 0.9, 0.15);
    }
    shake = Math.min(22, shake + 18);
  };
  TD.fxBotDeath = function (e, color) {
    addParts(e.pos.x, e.pos.z, 22, color || '#FF3B5C', 6, 0.7, 0.1);
    addParts(e.pos.x, e.pos.z, 12, '#ffffff', 4, 0.4, 0.06);
    addRing(e.pos.x, e.pos.z, 2.2, color || '#FF3B5C', 0.35, 'shock');
  };

  /* ---------------- Player ---------------- */
  function startReload() {
    var p = G.ents[0], w = currentWeapon();
    if (p.reloading || w.melee || w.grenade) return;
    if (cheatInfAmmo() && w.mag !== Infinity) {
      p.ammo[w.id] = w.mag; p.reloading = false; p.autoReloadT = 0; RA.FPS.updateHotbar(); return;
    }
    if (p.ammo[w.id] >= w.mag) return;
    p.reloading = true; p.reloadT = 0; p.reloadTotal = w.reload;
    RA.Sfx.play('reload');
  }

  function updatePlayer(dt) {
    var p = G.ents[0], w = currentWeapon(), map = G.map;
    var playing = G.state === 'playing' && p.alive;
    p.hurtFlash = Math.max(0, p.hurtFlash - dt * 1.5);
    p.hitFlash = Math.max(0, (p.hitFlash || 0) - dt * 2.5);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.vmSpin = Math.max(0, (p.vmSpin || 0) - dt);
    p.spinCd = Math.max(0, (p.spinCd || 0) - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.slideCd = Math.max(0, p.slideCd - dt);
    p.padCd = Math.max(0, (p.padCd || 0) - dt);
    p.padBoost = Math.max(0, (p.padBoost || 0) - dt);

    // ---- aim ----
    if (playing) {
      if (IN.aimActive) {
        var ax = IN.aimDX, ay = IN.aimDY;
        if (Math.abs(ax) + Math.abs(ay) > 5) p.yaw = Math.atan2(ax, -ay);
      } else if (mouse.has && (!RA.Core || RA.Core.isPcInput())) {
        var psx = (p.pos.x - camX) * scale + W / 2, psy = (p.pos.z - camY) * scale + H / 2;
        var mdx = mouse.x - psx, mdy = mouse.y - psy;
        if (Math.abs(mdx) + Math.abs(mdy) > 6) p.yaw = Math.atan2(mdx, -mdy);
      }
    }
    if (p.yaw > Math.PI * 2) p.yaw -= Math.PI * 2; if (p.yaw < -Math.PI * 2) p.yaw += Math.PI * 2;

    // ---- move ----
    var kx = ((IN.keys.KeyD || IN.keys.ArrowRight) ? 1 : 0) - ((IN.keys.KeyA || IN.keys.ArrowLeft) ? 1 : 0);
    var ky = ((IN.keys.KeyW || IN.keys.ArrowUp) ? 1 : 0) - ((IN.keys.KeyS || IN.keys.ArrowDown) ? 1 : 0);
    var mx = clamp((playing ? IN.mx : 0) + kx, -1, 1), my = clamp((playing ? IN.my : 0) - ky, -1, 1);
    // stick my positive = up (north, -z)
    var wlen = Math.sqrt(mx * mx + my * my);
    if (wlen > 1) { mx /= wlen; my /= wlen; wlen = 1; }
    var wishX = mx, wishZ = -my;
    var fYawX = Math.sin(p.yaw), fYawZ = -Math.cos(p.yaw);

    var wantAds = playing && IN.adsHeld && w.ads && !w.melee && !w.grenade;
    p.ads = clamp(p.ads + (wantAds ? dt * 8 : -dt * 10), 0, 1);
    p.adsEased = p.ads * p.ads * (3 - 2 * p.ads);

    var spdMul = cheatSpeedMul();
    if (playing) {
      if (IN.slide && p.slideCd <= 0 && p.slideT <= 0) {
        var sx = wlen > 0.15 ? wishX / wlen : fYawX, sz = wlen > 0.15 ? wishZ / wlen : fYawZ;
        p.slideT = 0.3; p.slideCd = 1.2; p.vel.x = sx * 11 * spdMul; p.vel.z = sz * 11 * spdMul; RA.Sfx.play('slide');
      }
      if (IN.dash && p.dashCd <= 0) {
        var dx2 = wlen > 0.15 ? wishX / wlen : fYawX, dz2 = wlen > 0.15 ? wishZ / wlen : fYawZ;
        p.dashT = 0.16; p.dashCd = 1.5; p.vel.x = dx2 * 15 * spdMul; p.vel.z = dz2 * 15 * spdMul; RA.Sfx.play('dash');
      }
    }
    IN.dash = false; IN.slide = false; IN.jump = false;
    // v4.3 dance / teabag (top-down): keep the bounce phase ticking, cancel on fire / ADS / move / reload
    if (RA.FPS && RA.FPS.dance && RA.FPS.dance.on) {
      var dCancelTD = !p.alive || IN.fire || IN.firePressed || IN.adsHeld || IN.reload || (playing && (Math.abs(mx) > 0.05 || Math.abs(my) > 0.05));
      RA.FPS.tickDance(dt, dCancelTD);
    }
    p.dashT = Math.max(0, p.dashT - dt);

    if (!playing) { p.vel.x = 0; p.vel.z = 0; }
    else if (p.slideT > 0) { p.slideT -= dt; var fr = Math.exp(-dt * 3.2); p.vel.x *= fr; p.vel.z *= fr; }
    else if (p.dashT > 0) { /* burst */ }
    else {
      var speed = 6.5 * (w.moveMul || 1) * lerp(1, 0.72, p.adsEased) * (p.padBoost > 0 ? 1.35 : 1) * (p.slowT > 0 ? (p.slowMul || 1) : 1) * spdMul;
      var k = 1 - Math.exp(-dt * 14);
      p.vel.x += (wishX * speed - p.vel.x) * k; p.vel.z += (wishZ * speed - p.vel.z) * k;
    }
    if (playing) {
      RA.Core.moveXZ(map, p.pos, p.vel.x * dt, p.vel.z * dt, PR, PH, 0, STEP);
      // speed pads
      for (var i = 0; i < map.pads.length; i++) {
        var pad = map.pads[i];
        var pdx = p.pos.x - pad.x, pdz = p.pos.z - pad.z;
        if (pdx * pdx + pdz * pdz < pad.r * pad.r && p.padCd <= 0) {
          p.padCd = 1.4; p.padBoost = 1.1;
          p.vel.x += (p.vel.x || fYawX) * 0.6 + fYawX * 3; p.vel.z += (p.vel.z || fYawZ) * 0.6 + fYawZ * 3;
          RA.Sfx.play('pad', 0.8); addRing(pad.x, pad.z, 2.4, pad.color, 0.4, 'shock'); RA.Core.questEvent('pad', 1);
        }
      }
    }
    p.pos.y = 0;

    // ---- ADS ----
    if (!playing) IN.firePressed = false;

    // ---- reload ----
    if (p.reloading) {
      p.reloadT += dt;
      if (p.reloadT >= (p.reloadTotal || 1)) { p.reloading = false; p.reloadT = 0; if (!w.melee && !w.grenade) p.ammo[w.id] = w.mag; RA.Sfx.play('reloadDone'); RA.FPS.updateHotbar(); }
    } else if (playing && IN.reload) startReload();
    IN.reload = false;
    if (playing && p.autoReloadT > 0) { p.autoReloadT -= dt; if (p.autoReloadT <= 0 && !w.melee && !w.grenade && p.ammo[w.id] <= 0 && !p.reloading) startReload(); }

    // ---- firing ----
    if (playing) {
      if (cheatInfAmmo() && !w.melee && !w.grenade && w.mag !== Infinity && p.ammo[w.id] < w.mag) {
        p.ammo[w.id] = w.mag; p.reloading = false; p.autoReloadT = 0;
      }
      var auto = false;
      // Fair play: on PC (keyboard + mouse) auto-fire / auto-aim assist is STRICTLY OFF.
      var allowAuto = !!(RA.Core && RA.Core.isAutoFireAllowed && RA.Core.isAutoFireAllowed());
      if (allowAuto && G.save.autofire && !w.grenade && p.fireCd <= 0 && !p.reloading && (w.melee || p.ammo[w.id] > 0)) {
        var a0x = Math.sin(p.yaw), a0z = -Math.cos(p.yaw);
        if (w.melee) {
          for (var ae = 1; ae < G.ents.length; ae++) {
            var aen = G.ents[ae]; if (!aen.alive || aen.team === p.team) continue;
            var adx = aen.pos.x - p.pos.x, adz = aen.pos.z - p.pos.z, ad = Math.sqrt(adx * adx + adz * adz) || 0.001;
            if (ad < w.range + 0.4 && Math.acos(clamp((adx * a0x + adz * a0z) / ad, -1, 1)) < w.arc) { auto = true; break; }
          }
        } else {
          var btA = ray2D(p.pos.x, p.pos.z, a0x, a0z, w.range, 1.1);
          for (var ae2 = 1; ae2 < G.ents.length; ae2++) {
            var aen2 = G.ents[ae2]; if (!aen2.alive || aen2.team === p.team) continue;
            var at2 = rayCircle(p.pos.x, p.pos.z, a0x, a0z, aen2.pos.x, aen2.pos.z, 0.52);
            if (at2 > 0 && at2 < btA) { auto = true; break; }
          }
        }
      }
      IN.fireAuto = allowAuto && auto;
      var pressed = IN.firePressed, held = IN.fire || (allowAuto && auto);
      if (pressed && w.melee && p.vmSpin > 0) p.vmSpin = 0; // LMB/Fire cancels the spin into a slash
      if (p.pendingBurst > 0) {
        if (p.reloading) p.pendingBurst = 0;
        else if (p.fireCd <= 0) {
          if (p.ammo[w.id] <= 0) { p.pendingBurst = 0; startReload(); }
          else { p.pendingBurst--; shootGun(p, w, true); if (p.pendingBurst <= 0) p.fireCd = w.interval; }
        }
      } else if (pressed || held) {
        if (p.fireCd <= 0 && !p.reloading) {
          var want = w.auto ? held : (pressed || (allowAuto && auto));
          if (want) {
            if (w.grenade) { throwGrenade(p, w); IN.firePressed = false; }
            else if (w.melee) { doSlash(p, w); IN.firePressed = false; }
            else if (p.ammo[w.id] <= 0) { RA.Sfx.play('empty'); p.fireCd = 0.25; startReload(); }
            else if (w.beam) { shootBeam(p, w); IN.firePressed = false; }
            else if (w.projectile) { fireProjectile(p, w); IN.firePressed = false; }
            else { shootGun(p, w); if (w.burst && w.burst > 1) IN.firePressed = false; }
          }
        }
      }
    }
    IN.firePressed = false;
  }

  function shootGun(p, w, fromBurst) {
    var skin = skinOf(w.id);
    if (cheatInfAmmo()) { if (w.mag !== Infinity) p.ammo[w.id] = w.mag; } else p.ammo[w.id]--; p.fireCd = (w.burst && w.burst > 1) ? (w.burstGap || 0.06) : w.interval;
    RA.Sfx.play(w.sfx);
    if (w.flame) addParts(p.pos.x + Math.sin(p.yaw) * 3, p.pos.z - Math.cos(p.yaw) * 3, 3, '#ff9a3e', 3, 0.25, 0.25);
    var spread = lerp(w.spread, w.adsSpread || w.spread * 0.35, p.adsEased);
    var mv = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
    spread *= 1 + clamp(mv / 6.5, 0, 1) * 0.4 + (p.slideT > 0 ? 0.6 : 0);
    var pellets = w.pellets || 1;
    var hitAny = false;
    var baseYaw = p.yaw;
    for (var i = 0; i < pellets; i++) {
      var ang = baseYaw + Math.sqrt(Math.random()) * spread * 2.2 * (Math.random() < 0.5 ? -1 : 1) + rand(-0.5, 0.5) * spread;
      var dx = Math.sin(ang), dz = -Math.cos(ang);
      var maxT = w.range;
      var tWorld = ray2D(p.pos.x, p.pos.z, dx, dz, maxT, 1.1);
      var bestT = tWorld, hitEnt = null, hitHead = false;
      for (var k = 0; k < G.ents.length; k++) {
        var e = G.ents[k];
        if (!e.alive || e.team === p.team) continue;
        var tt = rayCircle(p.pos.x, p.pos.z, dx, dz, e.pos.x, e.pos.z, 0.5);
        if (tt > 0 && tt < bestT) {
          bestT = tt; hitEnt = e;
          var perp = Math.abs(-(e.pos.z - (p.pos.z + dz * tt)) * dx + (e.pos.x - (p.pos.x + dx * tt)) * dz);
          hitHead = perp < 0.17;
        }
      }
      var ex = p.pos.x + dx * bestT, ez = p.pos.z + dz * bestT;
      addTracer(p.pos.x + dx * 0.7, p.pos.z + dz * 0.7, ex, ez, skin.proj || '#fff', 0.085, pellets > 1 ? 1.6 : 2.4);
      addFlash(p.pos.x + dx * 0.8, p.pos.z + dz * 0.8, 0.55, skin.proj || '#fff', 0.055);
      if (hitEnt) {
        hitAny = true;
        var mult = 1;
        if (w.falloff) {
          var f0 = w.falloff[0], f1 = w.falloff[1], fm = w.falloff[2];
          mult = bestT <= f0 ? 1 : (bestT >= f1 ? fm : lerp(1, fm, (bestT - f0) / (f1 - f0)));
        }
        TD.hitSpark(ex, ez, skin.proj || '#fff', hitHead);
        RA.Core.damageEnt(hitEnt, w.dmg * mult * (hitHead ? w.headMul : 1), p, hitHead, w.id, ex, ez);
        if (w.burn) RA.Core.applyBurn(hitEnt, p, w.id, w.burn);
        if (w.slow) RA.Core.applySlow(hitEnt, w.slow.mul, w.slow.time);
      } else if (tWorld < maxT) {
        addParts(ex, ez, 3, '#dfe6ee', 3, 0.22, 0.05);
      }
    }
    if (w.burst && w.burst > 1 && !fromBurst) p.pendingBurst = p.ammo[w.id] > 0 ? (w.burst - 1) : 0;
    if (p.ammo[w.id] <= 0) { p.pendingBurst = 0; p.autoReloadT = 0.28; }
    RA.FPS.updateHotbar();
  }

  function backstabDot(victim, attacker) {
    // dot(toAttackerFromVictim, victimForward): -1 = directly behind, +1 = directly in front
    var fx = Math.sin(victim.yaw), fz = -Math.cos(victim.yaw);
    var dx = attacker.pos.x - victim.pos.x, dz = attacker.pos.z - victim.pos.z;
    var d = Math.sqrt(dx * dx + dz * dz) || 0.001;
    return (fx * dx + fz * dz) / d;
  }
  TD.backstabDot = backstabDot;
  function backstabbedTD(victim, attacker) {
    // Generous rear cone (~140° behind the bot's facing): dot < -0.25 (~104.5° off front or more)
    return backstabDot(victim, attacker) < -0.25;
  }
  TD.backstabbed = backstabbedTD;
  function doSlash(p, w) {
    var isKnife = w.id === 'knife';
    var skin = skinOf(w.id);
    p.fireCd = w.interval * 0.9;
    p.vmSpin = 0; // LMB slash cancels a knife spin flourish
    RA.Sfx.play(w.sfx);
    var fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    var lunge = (w.lunge || 5.5) * 0.85;
    p.vel.x += fx * lunge; p.vel.z += fz * lunge;
    FX.rings.push({ x: p.pos.x + fx * 1.4, z: p.pos.z + fz * 1.4, r0: 0.5, r1: w.range, t: 0, life: 0.26, color: skin.glow || '#fff', type: 'slash', yaw: p.yaw });
    for (var k = 0; k < G.ents.length; k++) {
      var e = G.ents[k];
      if (!e.alive || e.team === p.team) continue;
      var dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.sqrt(dx * dx + dz * dz) || 0.001;
      if (d > w.range + 0.5) continue;
      var ang = Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1));
      if (ang > w.arc) continue;
      var back = isKnife && backstabbedTD(e, p);
      TD.hitSpark(e.pos.x, e.pos.z, back ? '#ffd34d' : (skin.proj || '#fff'), back);
      addParts(e.pos.x, e.pos.z, back ? 18 : 10, back ? '#ff4d6a' : (skin.proj || '#fff'), 6, 0.35, 0.07);
      if (back) { RA.Core.showCallout('BACKSTAB!', '칼찌!', 1.6); RA.Sfx.play('backstab'); RA.Core.questEvent('backstab', 1); }
      RA.Core.damageEnt(e, back ? (w.backstab || 150) : w.dmg, p, false, w.id, e.pos.x, e.pos.z, undefined, false, !!back);
      if (w.knockback) RA.Core.knockback(e, p.pos.x, p.pos.z, w.knockback);
    }
  }

  // v4.2 — 2D jagged lightning tracer for the ⚡ 번개 레일건
  function lightningBolt2D(x1, z1, x2, z2, colA, colB) {
    var dx = x2 - x1, dz = z2 - z1, len = Math.sqrt(dx * dx + dz * dz) || 1;
    var px = -dz / len, pz = dx / len, amp = Math.min(0.8, len * 0.028 + 0.16), segs = 9;
    var lx = x1, lz = z1;
    for (var i = 1; i <= segs; i++) {
      var tt = i / segs, jx = (i < segs) ? px * amp * (Math.random() - 0.5) * 2 : 0, jz = (i < segs) ? pz * amp * (Math.random() - 0.5) * 2 : 0;
      var nx = x1 + dx * tt + jx, nz = z1 + dz * tt + jz;
      addTracer(lx, lz, nx, nz, (i % 2 ? colA : colB), 0.3, i === segs ? 3.4 : 2.4);
      lx = nx; lz = nz;
    }
    addTracer(x1, z1, x2, z2, colA, 0.22, 1.2);
    for (var f = 0; f < 3; f++) {
      var ft = 0.3 + Math.random() * 0.5, fx0 = x1 + dx * ft, fz0 = z1 + dz * ft, fl = 1.4 + Math.random() * 1.6, sgn = Math.random() < 0.5 ? -1 : 1;
      addTracer(fx0, fz0, fx0 + px * fl * sgn, fz0 + pz * fl * sgn, colB, 0.26, 1.8);
    }
  }

  function fireProjectile(p, w) {
    var skin = skinOf(w.id);
    if (cheatInfAmmo()) { if (w.mag !== Infinity) p.ammo[w.id] = w.mag; } else p.ammo[w.id]--;
    p.fireCd = w.interval;
    RA.Sfx.play(w.sfx);
    var spread = lerp(w.spread || 0, w.adsSpread != null ? w.adsSpread : (w.spread || 0), p.adsEased);
    var ang = p.yaw + rand(-1, 1) * spread * 2.2;
    var dx = Math.sin(ang), dz = -Math.cos(ang);
    var spd = w.projSpeed || 40;
    var isRocketKind = (w.projectile === 'rocket' || w.projectile === 'plasma_rpg');
    addFlash(p.pos.x + dx * 0.8, p.pos.z + dz * 0.8, isRocketKind ? 0.7 : 0.35, (w.fxColor || skin.proj || '#fff'), 0.055);
    G.projectiles.push({
      kind: w.projectile, x: p.pos.x + dx * 0.7, y: 1.15, z: p.pos.z + dz * 0.7,
      vx: dx * spd + p.vel.x * 0.3, vz: dz * spd + p.vel.z * 0.3,
      owner: p, team: p.team, weapon: w.id, color: (w.fxColor || skin.proj || '#fff'), trail: [],
      life: w.projLife || 3.0, spin: 0, dmg: w.dmg, headMul: w.headMul || 1, splash: w.splash || 0, radius: isRocketKind ? 0.16 : 0.07,
      burn: w.burn || null, slow: w.slow || null, slowRadius: w.slowRadius || 0, burnRadius: w.burnRadius || 0,
      homing: w.homing || 0, homingRange: w.homingRange || 0, homingCone: w.homingCone || 0.9,
      fullRadius: !!w.fullRadius, megaBlast: !!w.megaBlast
    });
    if (p.ammo[w.id] <= 0) p.autoReloadT = 0.28;
    RA.FPS.updateHotbar();
  }

  function shootBeam(p, w) {
    var skin = skinOf(w.id);
    if (cheatInfAmmo()) { if (w.mag !== Infinity) p.ammo[w.id] = w.mag; } else p.ammo[w.id]--; p.fireCd = w.interval;
    RA.Sfx.play(w.sfx);
    var dx = Math.sin(p.yaw), dz = -Math.cos(p.yaw);
    var worldT = ray2D(p.pos.x, p.pos.z, dx, dz, w.range, 1.1);
    var hits = [];
    for (var k = 0; k < G.ents.length; k++) {
      var e = G.ents[k];
      if (!e.alive || e.team === p.team) continue;
      var tt = rayCircle(p.pos.x, p.pos.z, dx, dz, e.pos.x, e.pos.z, 0.5);
      if (tt > 0 && tt < worldT) {
        var perp = Math.abs(-(e.pos.z - (p.pos.z + dz * tt)) * dx + (e.pos.x - (p.pos.x + dx * tt)) * dz);
        hits.push({ ent: e, t: tt, head: perp < 0.17 });
      }
    }
    hits.sort(function (a, b) { return a.t - b.t; });
    var pierce = w.pierceFull ? 9999 : (w.pierce || 1), far = worldT;
    for (var hi = 0; hi < hits.length && hi < pierce; hi++) {
      var h = hits[hi], ex = p.pos.x + dx * h.t, ez = p.pos.z + dz * h.t;
      TD.hitSpark(ex, ez, skin.glow || '#9df6ff', h.head);
      RA.Core.damageEnt(h.ent, w.dmg * (h.head ? w.headMul : 1) * ((w.pierceFull || hi === 0) ? 1 : 0.7), p, h.head, w.id, ex, ez);
      far = Math.min(worldT, h.t + 0.6);
    }
    addTracer(p.pos.x + dx * 0.5, p.pos.z + dz * 0.5, p.pos.x + dx * far, p.pos.z + dz * far, (w.fxGlow || skin.glow || '#9df6ff'), 0.24, 5.5);
    addTracer(p.pos.x + dx * 0.5, p.pos.z + dz * 0.5, p.pos.x + dx * far, p.pos.z + dz * far, '#ffffff', 0.2, 2);
    if (w.lightning) lightningBolt2D(p.pos.x + dx * 0.5, p.pos.z + dz * 0.5, p.pos.x + dx * far, p.pos.z + dz * far, w.fxColor || '#6ee7ff', w.fxGlow || '#ffe45c');
    if (p.ammo[w.id] <= 0) p.autoReloadT = 0.28;
    RA.FPS.updateHotbar();
  }

  function explodeRocketTD(g, x, z) {
    var w = RA.WEAPONS[g.weapon] || RA.WEAPONS.rpg;
    var radius = g.splash || w.splash || 5.6;
    var isP = g.kind === 'plasma_rpg';
    if (w.megaBlast) {
      TD.fxExplosion(x, z, radius * 1.2, '#ffb347');
      addRing(x, z, radius * 1.45, '#ff7a2e', 0.75, 'shock');
      addRing(x, z, radius * 0.9, '#ffe45c', 0.5, 'shock');
      addParts(x, z, 26, '#ff7a2e', 11, 0.9, 0.16);
      addFlash(x, z, radius * 1.3, '#ffd9a0', 0.22);
    } else {
      TD.fxExplosion(x, z, radius, isP ? '#6ef2ff' : '#ffb347');
      if (isP) addRing(x, z, radius * 0.8, '#ff5cf0', 0.45, 'shock');
    }
    var p = G.ents[0];
    var pd = Math.sqrt((p.pos.x - x) * (p.pos.x - x) + (p.pos.z - z) * (p.pos.z - z));
    RA.Sfx.play('explode', clamp(1 - pd / 45, 0.15, 1));
    if (pd < 26) shake = Math.min(14, shake + (1 - pd / 26) * (w.megaBlast ? 14 : 12));
    if (pd < radius) p.hurtFlash = Math.max(p.hurtFlash, 0.5);
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive) continue;
      var dx = e.pos.x - x, dz = e.pos.z - z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > radius) continue;
      if (e.team === g.team && !e.isPlayer) continue;
      var mult = w.fullRadius ? 1 : Math.max(0.14, 1 - Math.pow(d / radius, 1.25));
      if (d > 0.4 && !w.fullRadius && ray2D(x, z, dx / d, dz / d, d, 1.1) < d - 0.3) mult *= 0.35;
      if (e.isPlayer) mult *= 0.42;
      RA.Core.damageEnt(e, g.dmg * mult, g.owner, false, g.weapon, e.pos.x, e.pos.z, true);
    }
  }

  function throwGrenade(p, w) {
    if (!cheatInfAmmo() && p.grenades <= 0) { RA.Sfx.play('empty'); p.fireCd = 0.25; return; }
    if (w.annihilator) {
      if (!cheatInfAmmo()) p.grenades--; p.fireCd = w.interval;
      RA.Sfx.play('throw');
      G.annihilator = { t: w.charge || 0.45, dur: w.charge || 0.45, owner: p, team: p.team };
      RA.Core.showCallout('☢️ 초토화 준비', '0.4초 후 맵 전체 초토화!', 1.0, 's3');
      RA.FPS.updateHotbar();
      return;
    }
    if (cheatInfAmmo()) p.grenades = Math.max(1, p.grenades || 1); else p.grenades--; p.fireCd = w.interval;
    RA.Sfx.play('throw');
    var fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    var skin = skinOf(w.id);
    G.projectiles.push({
      kind: 'grenade', weapon: w.id, blackhole: !!w.blackhole, fullRadius: !!w.fullRadius,
      x: p.pos.x + fx * 0.7, z: p.pos.z + fz * 0.7, y: 1.1, vx: fx * 15 + p.vel.x * 0.4, vz: fz * 15 + p.vel.z * 0.4,
      fuse: w.fuse, owner: p, team: p.team, radius: 0.2, trail: [], color: (w.fxColor || skin.proj || '#9be7ff'), spin: 0
    });
    RA.FPS.updateHotbar();
  }

  function projectileStatusTD(g, hx, hz, hitEnt) {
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
      addRing(hx, hz, rad, g.color || '#8fe8ff', 0.4, 'shock');
      addParts(hx, hz, 16, g.color || '#8fe8ff', 5, 0.5, 0.08);
    }
  }

  function updateProjectiles(dt) {
    var ps = G.projectiles;
    for (var i = ps.length - 1; i >= 0; i--) {
      var g = ps[i];
      if (g.kind === 'grenade') {
        g.fuse -= dt; g.spin += dt * 10;
        var steps = 3, sdt = dt / steps;
        for (var s = 0; s < steps; s++) {
          var nx = g.x + g.vx * sdt, nz = g.z + g.vz * sdt;
          if (pointBlocked(nx, g.z)) { g.vx = -g.vx * 0.45; g.vz *= 0.85; nx = g.x; }
          if (pointBlocked(nx, nz)) { g.vz = -g.vz * 0.45; g.vx *= 0.85; nz = g.z; }
          var fr = Math.exp(-sdt * 1.4); g.vx *= fr; g.vz *= fr;
          g.x = nx; g.z = nz;
        }
        g.trail.push({ x: g.x, z: g.z });
        if (g.trail.length > 10) g.trail.shift();
        if (g.fuse <= 0) {
          if (g.blackhole) {
            var bhw = RA.WEAPONS[g.weapon] || RA.WEAPONS.op_blackhole_grenade;
            g.kind = 'blackhole'; g.t = 0; g.dur = bhw.pullDur || 0.85; g.pullR = bhw.pullRadius || 9; g.orbit = 0;
            g.vx = 0; g.vz = 0;
            addRing(g.x, g.z, 2.2, '#b26bff', 0.45, 'shock');
            RA.Sfx.play('explode', 0.35);
          } else { explodeGrenade(g); ps.splice(i, 1); }
          if (g.kind === 'blackhole') continue;
        }
        continue;
      }
      if (g.kind === 'blackhole') {
        // 🌀 블랙홀 수류탄 — 0.85s purple vortex pulls enemies in, then 200 dmg full-radius blast
        var bhw2 = RA.WEAPONS[g.weapon] || RA.WEAPONS.op_blackhole_grenade;
        g.t += dt; g.orbit += dt * 12;
        for (var bk = 0; bk < G.ents.length; bk++) {
          var be = G.ents[bk];
          if (!be.alive || be.team === g.team) continue; // enemies only
          var bdx = g.x - be.pos.x, bdz = g.z - be.pos.z, bd = Math.sqrt(bdx * bdx + bdz * bdz);
          if (bd > g.pullR || bd < 0.55) continue;
          var pullSp = Math.min(bd - 0.45, (9 + 18 * (g.t / g.dur)) * dt);
          RA.Core.moveXZ(G.map, be.pos, (bdx / (bd || 1)) * pullSp, (bdz / (bd || 1)) * pullSp, 0.42, 1.7, be.pos.y, 0.55);
          if (Math.random() < 0.35) addParts(be.pos.x, be.pos.z, 1, '#b26bff', 2.5, 0.3, 0.07);
        }
        addParts(g.x + Math.cos(g.orbit) * 1.2, g.z + Math.sin(g.orbit) * 1.2, 2, '#b26bff', 1.4, 0.28, 0.09);
        addParts(g.x - Math.cos(g.orbit) * 0.7, g.z - Math.sin(g.orbit) * 0.7, 1, '#e2c6ff', 1.2, 0.24, 0.06);
        if (g.t >= g.dur) { explodeBlackholeTD(g); ps.splice(i, 1); }
        continue;
      }
      // rocket / arrow / plasma (top-down)
      g.life -= dt; g.spin += dt * 12;
      // v4.2 — gentle homing (플라즈마 권총)
      if (g.homing > 0) {
        var spdH = Math.sqrt(g.vx * g.vx + g.vz * g.vz) || 1;
        var bestE = null, bestD = g.homingRange || 30, cone = g.homingCone || 0.9;
        for (var hk = 0; hk < G.ents.length; hk++) {
          var he = G.ents[hk];
          if (!he.alive || he.team === g.team) continue;
          var hdx = he.pos.x - g.x, hdz = he.pos.z - g.z, hd = Math.sqrt(hdx * hdx + hdz * hdz) || 0.001;
          if (hd > bestD || hd < 1.1) continue;
          var dotH = (g.vx * hdx + g.vz * hdz) / (spdH * hd);
          if (dotH < cone) continue;
          bestD = hd; bestE = he;
        }
        if (bestE) {
          var hdx2 = bestE.pos.x - g.x, hdz2 = bestE.pos.z - g.z, hl = Math.sqrt(hdx2 * hdx2 + hdz2 * hdz2) || 1;
          var kH = Math.min(1, g.homing * dt);
          g.vx += (hdx2 / hl * spdH - g.vx) * kH; g.vz += (hdz2 / hl * spdH - g.vz) * kH;
          var nH = Math.sqrt(g.vx * g.vx + g.vz * g.vz) || 1;
          g.vx = g.vx / nH * spdH; g.vz = g.vz / nH * spdH;
        }
      }
      var spd = Math.sqrt(g.vx * g.vx + g.vz * g.vz) || 1;
      var sub = Math.max(1, Math.ceil(spd * dt / 0.6));
      var sdt2 = dt / sub, dead = false;
      for (var st = 0; st < sub && !dead; st++) {
        var sx = g.vx * sdt2, sz = g.vz * sdt2, seg = Math.sqrt(sx * sx + sz * sz) || 0.0001;
        var ux = sx / seg, uz = sz / seg;
        var wT = ray2D(g.x, g.z, ux, uz, seg, 1.1);
        var bestT = wT < seg - 1e-4 ? wT : seg + 1, hitEnt = null, hitHead = false;
        for (var k = 0; k < G.ents.length; k++) {
          var e = G.ents[k];
          if (e === g.owner || !e.alive || e.team === g.team) continue;
          var tt = rayCircle(g.x, g.z, ux, uz, e.pos.x, e.pos.z, 0.5);
          if (tt > 0 && tt < bestT) {
            bestT = tt; hitEnt = e;
            var perp = Math.abs(-(e.pos.z - (g.z + uz * tt)) * ux + (e.pos.x - (g.x + ux * tt)) * uz);
            hitHead = perp < 0.17;
          }
        }
        if (bestT <= seg) {
          var hx = g.x + ux * bestT, hz = g.z + uz * bestT;
          if (g.kind === 'rocket' || g.kind === 'plasma_rpg') explodeRocketTD(g, hx, hz);
          else {
            if (hitEnt) {
              TD.hitSpark(hx, hz, g.color || '#fff', hitHead);
              RA.Core.damageEnt(hitEnt, g.dmg * (hitHead ? g.headMul : 1), g.owner, hitHead, g.weapon, hx, hz);
            } else addParts(hx, hz, 3, '#dfe6ee', 3, 0.22, 0.05);
            projectileStatusTD(g, hx, hz, hitEnt);
            RA.Sfx.play('hit', 0.4);
          }
          dead = true; break;
        }
        g.x += sx; g.z += sz;
      }
      var hw = G.map.half || 23;
      if (Math.abs(g.x) > hw || Math.abs(g.z) > hw) { if (g.kind === 'rocket' || g.kind === 'plasma_rpg') explodeRocketTD(g, g.x, g.z); else projectileStatusTD(g, g.x, g.z, null); dead = true; }
      g.trail.push({ x: g.x, z: g.z });
      var tmax = (g.kind === 'rocket' || g.kind === 'plasma_rpg') ? 14 : (g.kind === 'plasma' ? 8 : 5);
      if (g.trail.length > tmax) g.trail.shift();
      if (g.kind === 'rocket') addParts(g.x, g.z, 1, '#9a9aa8', 0.6, 0.45, 0.14);
      else if (g.kind === 'plasma_rpg') addParts(g.x, g.z, 1, '#6ef2ff', 0.6, 0.4, 0.18);
      if (dead || g.life <= 0) { if (!dead && (g.kind === 'rocket' || g.kind === 'plasma_rpg')) explodeRocketTD(g, g.x, g.z); ps.splice(i, 1); }
    }
  }

  function explodeGrenade(g) {
    var w = RA.WEAPONS[g.weapon] || RA.WEAPONS.grenade, map = G.map;
    TD.fxExplosion(g.x, g.z, w.radius, w.fxColor || '#ffb347');
    var p = G.ents[0];
    var pd = Math.sqrt((p.pos.x - g.x) * (p.pos.x - g.x) + (p.pos.z - g.z) * (p.pos.z - g.z));
    RA.Sfx.play('explode', clamp(1 - pd / 45, 0.15, 1));
    if (pd < 26) shake = Math.min(14, shake + (1 - pd / 26) * 12);
    if (pd < w.radius) p.hurtFlash = Math.max(p.hurtFlash, 0.5);
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive) continue;
      var dx = e.pos.x - g.x, dz = e.pos.z - g.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > w.radius) continue;
      if (e.team === g.team && !e.isPlayer) continue;
      var mult = w.fullRadius ? 1 : Math.max(0.12, 1 - Math.pow(d / w.radius, 1.25));
      if (d > 0.3 && !w.fullRadius && ray2D(g.x, g.z, dx / (d || 1), dz / (d || 1), d, 1.1) < d - 0.3) mult *= 0.3;
      if (e.isPlayer) mult *= 0.42;
      RA.Core.damageEnt(e, w.dmg * mult, g.owner, false, w.id || 'grenade', e.pos.x, e.pos.z, true);
    }
  }

  // 🌀 블랙홀 수류탄 — 200 dmg full-radius purple blast (enemies only)
  function explodeBlackholeTD(g) {
    var w = RA.WEAPONS[g.weapon] || RA.WEAPONS.op_blackhole_grenade;
    var rad = w.radius || 7.5;
    TD.fxExplosion(g.x, g.z, rad, '#b26bff');
    addRing(g.x, g.z, rad * 1.15, '#e2c6ff', 0.7, 'shock');
    addRing(g.x, g.z, rad * 0.7, '#8b5cff', 0.45, 'shock');
    addParts(g.x, g.z, 30, '#b26bff', 9, 0.8, 0.14);
    addFlash(g.x, g.z, rad * 1.0, '#e2c6ff', 0.2);
    var p = G.ents[0];
    var pd = Math.sqrt((p.pos.x - g.x) * (p.pos.x - g.x) + (p.pos.z - g.z) * (p.pos.z - g.z));
    RA.Sfx.play('explode', clamp(1 - pd / 50, 0.15, 1));
    if (pd < 30) shake = Math.min(16, shake + (1 - pd / 30) * 14);
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive || e.team === g.team) continue; // enemies only
      var dx = e.pos.x - g.x, dz = e.pos.z - g.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > rad) continue;
      RA.Core.damageEnt(e, w.dmg || 200, g.owner, false, w.id || 'op_blackhole_grenade', e.pos.x, e.pos.z, true);
    }
  }

  /* ---------------- Bots ---------------- */
  function updateBots(dt) {
    var map = G.map, diff = RA.DIFFS[G.match.diff];
    var playing = G.state === 'playing';
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i]; if (!e.alive) continue;
      if (!e.ai) initBotAI(e);
      var ai = e.ai;
      e.hitFlash = Math.max(0, (e.hitFlash || 0) - dt * 2.5);
      e.revealT = Math.max(0, (e.revealT || 0) - dt);
      if (!playing) { ai.velX = 0; ai.velZ = 0; continue; }
      var w = BOTW[e.botWeapon] || BOTW.ar;
      ai.thinkT -= dt; ai.losT -= dt; ai.strafeT -= dt;
      ai.dashCd = Math.max(0, ai.dashCd - dt); ai.fireCd = Math.max(0, ai.fireCd - dt); ai.burstCd = Math.max(0, ai.burstCd - dt);
      if (ai.reactT > 0) ai.reactT -= dt;
      if (ai.alertT > 0) ai.alertT -= dt;

      if (ai.thinkT <= 0 || !ai.target || !ai.target.alive) {
        ai.thinkT = rand(0.16, 0.28);
        var best = null, bd = 1e9;
        for (var j = 0; j < G.ents.length; j++) {
          var o = G.ents[j]; if (!o.alive || o.team === e.team) continue;
          var dd = Math.sqrt((o.pos.x - e.pos.x) * (o.pos.x - e.pos.x) + (o.pos.z - e.pos.z) * (o.pos.z - e.pos.z)) + Math.random() * 2;
          if (dd < bd) { bd = dd; best = o; }
        }
        var wasSeeing = ai.los && ai.target === best;
        ai.target = best;
        if (best) {
          ai.los = los2D(e.pos.x, e.pos.z, best.pos.x, best.pos.z);
          if (ai.los && !wasSeeing) ai.reactT = diff.react * rand(0.8, 1.3);
        } else { ai.los = false; }
      }
      if (ai.target && ai.target.alive && ai.losT <= 0) {
        ai.losT = 0.12;
        var ln = los2D(e.pos.x, e.pos.z, ai.target.pos.x, ai.target.pos.z);
        if (ln && !ai.los) ai.reactT = diff.react * rand(0.8, 1.3);
        ai.los = ln;
      }

      var mvx = 0, mvz = 0, speed = 5.4 * diff.speed * (e.slowT > 0 ? (e.slowMul || 1) : 1);
      var tgt = ai.target;
      if (tgt && tgt.alive) {
        var dx = tgt.pos.x - e.pos.x, dz = tgt.pos.z - e.pos.z;
        var dist = Math.sqrt(dx * dx + dz * dz) || 0.001;
        var nx = dx / dist, nz = dz / dist;
        var desiredYaw = Math.atan2(dx, -dz);
        var turnRate = clamp(8.5 - diff.react * 7.5, 3.0, 9.0);
        // Rear blind spot: target sneaking up from behind at close range isn't noticed at once,
        // keeping the bot's back exposed for knife backstabs.
        var fwdX0 = Math.sin(e.yaw), fwdZ0 = -Math.cos(e.yaw);
        var behindClose = (nx * fwdX0 + nz * fwdZ0) < -0.25 && dist < 6.5 && !(ai.alertT > 0);
        if (behindClose) ai.rearT = (ai.rearT || 0) + dt; else ai.rearT = 0;
        var unaware = behindClose && (ai.rearT || 0) < 1.8;
        if (unaware) {
          mvx = fwdX0 * 0.25; mvz = fwdZ0 * 0.25;
        } else {
        ai.aimYaw += angDiff(desiredYaw, ai.aimYaw) * Math.min(1, dt * turnRate);
        e.yaw = ai.aimYaw;
        if (ai.los) {
          if (ai.strafeT <= 0) { ai.strafeT = rand(0.45, 1.15); if (Math.random() < 0.55 + diff.strafe * 0.3) ai.strafeDir *= -1; }
          var pref = w.pref, adv = 0;
          if (dist > pref[1]) adv = 1; else if (dist < pref[0]) adv = -1;
          var sa = 0.72 + diff.strafe * 0.5;
          var px2 = -nz * ai.strafeDir, pz2 = nx * ai.strafeDir;
          mvx = nx * adv * 0.9 + px2 * sa; mvz = nz * adv * 0.9 + pz2 * sa;
          if (ai.dashCd <= 0 && Math.random() < 0.2 * diff.dash) {
            var ddx = px2 + nx * adv * 0.4, ddz = pz2 + nz * adv * 0.4, dl = Math.sqrt(ddx * ddx + ddz * ddz) || 1;
            ai.dashT = 0.16; ai.dashCd = rand(2.2, 4.2); ai.dashX = ddx / dl * 13; ai.dashZ = ddz / dl * 13;
          }
          if (ai.reactT <= 0 && Math.abs(angDiff(desiredYaw, ai.aimYaw)) < 0.22 && ai.fireCd <= 0 && ai.burstCd <= 0 && dist <= w.range) botAttack(e, tgt, w, diff, dist);
        } else {
          ai.pathT -= dt;
          if (!ai.path || ai.pathT <= 0) {
            ai.pathT = rand(0.5, 0.85);
            var path = RA.Core.findPath(map, e.pos.x, e.pos.z, tgt.pos.x, tgt.pos.z);
            if (path && path.length) { ai.path = path; ai.pathIdx = 0; } else ai.path = null;
          }
          if (ai.path && ai.pathIdx < ai.path.length) {
            var wp = ai.path[ai.pathIdx];
            var wx = wp.x - e.pos.x, wz = wp.z - e.pos.z, wl = Math.sqrt(wx * wx + wz * wz);
            if (wl < 0.7) { ai.pathIdx++; } else { mvx = wx / wl; mvz = wz / wl; var wy = Math.atan2(wx, -wz); ai.aimYaw += angDiff(wy, ai.aimYaw) * Math.min(1, dt * 5); e.yaw = ai.aimYaw; }
          } else { mvx = nx; mvz = nz; }
        }
        }
      }
      if (ai.knockT > 0) {
        ai.knockT -= dt; var kkKn = Math.max(0, ai.knockT) / 0.26;
        ai.velX = ai.knockX * kkKn; ai.velZ = ai.knockZ * kkKn;
      } else if (ai.dashT > 0) { ai.dashT -= dt; ai.velX = ai.dashX; ai.velZ = ai.dashZ; }
      else {
        for (var k = 1; k < G.ents.length; k++) {
          var o2 = G.ents[k]; if (o2 === e || !o2.alive) continue;
          var sx = e.pos.x - o2.pos.x, sz = e.pos.z - o2.pos.z, sd = Math.sqrt(sx * sx + sz * sz);
          if (sd < 1.25 && sd > 0.001) { mvx += sx / sd * 0.8; mvz += sz / sd * 0.8; }
        }
        var ml = Math.sqrt(mvx * mvx + mvz * mvz); if (ml > 1) { mvx /= ml; mvz /= ml; }
        var kk = 1 - Math.exp(-dt * 9);
        ai.velX += (mvx * speed - ai.velX) * kk; ai.velZ += (mvz * speed - ai.velZ) * kk;
      }
      ai.stuckT += dt;
      if (ai.stuckT > 0.7) {
        var moved = Math.sqrt((e.pos.x - ai.lx) * (e.pos.x - ai.lx) + (e.pos.z - ai.lz) * (e.pos.z - ai.lz));
        if (moved < 0.22 && (Math.abs(mvx) + Math.abs(mvz) > 0.2)) { ai.strafeDir *= -1; ai.path = null; ai.pathT = 0; }
        ai.lx = e.pos.x; ai.lz = e.pos.z; ai.stuckT = 0;
      }
      RA.Core.moveXZ(map, e.pos, ai.velX * dt, ai.velZ * dt, 0.4, PH, 0, STEP);
      e.pos.y = 0;
      ai.moving = Math.sqrt(ai.velX * ai.velX + ai.velZ * ai.velZ);
      ai.walkPhase += dt * (2 + ai.moving * 1.6);
    }
  }

  function botAttack(e, tgt, w, diff, dist0) {
    var ai = e.ai, col = e.team === 0 ? '#6df3ff' : '#ff5570';
    if (w.melee) {
      ai.fireCd = w.interval * diff.fireMul * rand(0.85, 1.15);
      addTracer(e.pos.x, e.pos.z, tgt.pos.x, tgt.pos.z, col, 0.06, 2);
      TD.hitSpark(tgt.pos.x, tgt.pos.z, col, false);
      if (dist0 < w.range + 0.35) RA.Core.damageEnt(tgt, w.dmg, e, false, 'katana', tgt.pos.x, tgt.pos.z);
      RA.Sfx.play('katana', clamp(1 - dist0 / 35, 0.1, 0.6));
      return;
    }
    var tgtSpeed = Math.sqrt(tgt.vel.x * tgt.vel.x + tgt.vel.z * tgt.vel.z);
    var err = diff.aimErr * w.errMul * (1 + dist0 * 0.02 + tgtSpeed * 0.04);
    if (tgt.isPlayer) err *= 0.92;
    if (w.sfx === 'sniper') { ai.sniperAim += 0.1; if (ai.sniperAim < 0.7) { ai.fireCd = 0.1; return; } ai.sniperAim = 0; }
    var pellets = w.pellets || 1;
    RA.FPS.addFlash && 0;
    addFlash(e.pos.x + Math.sin(e.yaw) * 0.6, e.pos.z - Math.cos(e.yaw) * 0.6, 0.5, col, 0.055);
    RA.Sfx.play(w.sfx, clamp(1 - dist0 / 45, 0.05, 0.55));
    var map = G.map;
    for (var i = 0; i < pellets; i++) {
      var ang = e.yaw + Math.sqrt(Math.random()) * err * 2.0 * (Math.random() < 0.5 ? -1 : 1) + rand(-0.5, 0.5) * err;
      var dx = Math.sin(ang), dz = -Math.cos(ang);
      var bestT = ray2D(e.pos.x, e.pos.z, dx, dz, w.range, 1.1), hit = null, head = false;
      for (var k = 0; k < G.ents.length; k++) {
        var o = G.ents[k]; if (!o.alive || o.team === e.team) continue;
        var tt = rayCircle(e.pos.x, e.pos.z, dx, dz, o.pos.x, o.pos.z, 0.5);
        if (tt > 0 && tt < bestT) {
          bestT = tt; hit = o;
          var perp = Math.abs(-(o.pos.z - (e.pos.z + dz * tt)) * dx + (o.pos.x - (e.pos.x + dx * tt)) * dz);
          head = perp < 0.17;
        }
      }
      var ex = e.pos.x + dx * bestT, ez = e.pos.z + dz * bestT;
      addTracer(e.pos.x + dx * 0.6, e.pos.z + dz * 0.6, ex, ez, col, 0.085, pellets > 1 ? 1.4 : 2.2);
      if (hit) {
        var mult = 1;
        if ((w.pellets || 1) > 1) mult = bestT < 6 ? 1 : Math.max(0.25, 1 - (bestT - 6) / 10 * 0.75);
        if (e.team === 0) mult *= 0.8;
        RA.Core.damageEnt(hit, w.dmg * mult * (head ? w.headMul : 1), e, head, w.sfx, ex, ez);
        var bw = RA.WEAPONS[w.sfx];
        if (bw && bw.burn) RA.Core.applyBurn(hit, e, w.sfx, bw.burn);
        else if (bw && bw.slow) RA.Core.applySlow(hit, bw.slow.mul, bw.slow.time);
        TD.hitSpark(ex, ez, col, head);
      }
    }
    ai.fireCd = w.interval * diff.fireMul * rand(0.85, 1.2);
    if (w.sfx === 'ar') {
      ai.burstLeft = (ai.burstLeft || 0) - 1;
      if (ai.burstLeft <= 0) { ai.burstLeft = diff.burst; ai.burstCd = rand(0.45, 0.95) * (1.25 - diff.strafe * 0.35); }
    }
    e.revealT = Math.max(e.revealT || 0, 0.6);
  }

  /* ---------------- Update ---------------- */
  TD.update = function (dt) {
    updatePlayer(dt);
    updateBots(dt);
    updateProjectiles(dt);
    // camera (v3.7: rides the spectated alive ally when the player is down in 3v3)
    var p = G.ents[0];
    var spT = (RA.Core && RA.Core.spectateTarget) ? RA.Core.spectateTarget() : null;
    var focus = spT || p;
    var lead = 1.4;
    var tx = focus.pos.x + Math.sin(focus.yaw) * lead, tz = focus.pos.z - Math.cos(focus.yaw) * lead;
    var k = 1 - Math.exp(-dt * 8);
    camX += (tx - camX) * k; camY += (tz - camY) * k;
    shake *= Math.exp(-dt * 8);
    // fx decay
    var i;
    for (i = FX.tracers.length - 1; i >= 0; i--) { FX.tracers[i].t += dt; if (FX.tracers[i].t >= FX.tracers[i].life) FX.tracers.splice(i, 1); }
    for (i = FX.parts.length - 1; i >= 0; i--) {
      var pa = FX.parts[i]; pa.t += dt;
      if (pa.t >= pa.life) { FX.parts.splice(i, 1); continue; }
      pa.x += pa.vx * dt; pa.z += pa.vz * dt; pa.vx *= Math.exp(-dt * 2.5); pa.vz *= Math.exp(-dt * 2.5);
    }
    for (i = FX.nums.length - 1; i >= 0; i--) { FX.nums[i].t += dt; if (FX.nums[i].t >= FX.nums[i].life) FX.nums.splice(i, 1); }
    for (i = FX.rings.length - 1; i >= 0; i--) { FX.rings[i].t += dt; if (FX.rings[i].t >= FX.rings[i].life) FX.rings.splice(i, 1); }
    for (i = FX.flashes.length - 1; i >= 0; i--) { FX.flashes[i].t += dt; if (FX.flashes[i].t >= FX.flashes[i].life) FX.flashes.splice(i, 1); }
  };

  /* ---------------- Render ---------------- */
  function resize() {
    var w = Math.max(2, canvas.clientWidth || window.innerWidth || 2), h = Math.max(2, canvas.clientHeight || window.innerHeight || 2);
    var d = Number(window.devicePixelRatio);
    if (!(d > 0) || !isFinite(d)) d = 1;
    dpr = Math.min(Math.max(d, 1), 2);
    var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (cw * ch > 4194304) { var k = Math.sqrt(4194304 / (cw * ch)); cw = Math.max(2, Math.floor(cw * k)); ch = Math.max(2, Math.floor(ch * k)); dpr = Math.min(cw / w, ch / h); }
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    W = w; H = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  TD.render = function (time) {
    if (!ctx || !G || !G.map) return;
    resize();
    var map = G.map, p = G.ents[0];
    scale = clamp(Math.min(W, H) / 26, 16, 30) * (1 + p.adsEased * 0.16);
    var sxOff = shake > 0.1 ? rand(-shake, shake) : 0, syOff = shake > 0.1 ? rand(-shake, shake) : 0;
    function SX(wx) { return (wx - camX) * scale + W / 2 + sxOff; }
    function SY(wz) { return (wz - camY) * scale + H / 2 + syOff; }

    // ---- ground ----
    var mini = map.mini || {};
    var bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    bg.addColorStop(0, shade(mini.floor || '#dbe9f5', 1.08));
    bg.addColorStop(1, shade(mini.floor || '#dbe9f5', 0.84));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // grid
    ctx.strokeStyle = 'rgba(27,43,69,.09)'; ctx.lineWidth = 1;
    var gx0 = Math.floor((camX - W / 2 / scale) / 2) * 2;
    for (var gx = gx0; gx < camX + W / 2 / scale + 2; gx += 2) { var px = SX(gx); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke(); }
    var gz0 = Math.floor((camY - H / 2 / scale) / 2) * 2;
    for (var gz = gz0; gz < camY + H / 2 / scale + 2; gz += 2) { var py = SY(gz); ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke(); }
    // arena floor markings: centre ring + centre line
    ctx.save();
    ctx.strokeStyle = 'rgba(47,139,255,.32)'; ctx.lineWidth = 2; ctx.setLineDash([9, 9]);
    ctx.beginPath(); ctx.arc(SX(0), SY(0), 12.5 * scale, 0, 6.3); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(27,43,69,.13)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(SX(-23), SY(0)); ctx.lineTo(SX(23), SY(0)); ctx.stroke();
    ctx.strokeStyle = 'rgba(47,139,255,.42)'; ctx.beginPath(); ctx.arc(SX(map.spawns[0][0].x + 2.5), SY(0), 4.2 * scale, 0, 6.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,70,85,.42)'; ctx.beginPath(); ctx.arc(SX(map.spawns[1][0].x - 2.5), SY(0), 4.2 * scale, 0, 6.3); ctx.stroke();
    ctx.restore();

    // ---- glowing ground decals (lava, ice sheen, lane markings) ----
    for (i = 0; i < map.boxes.length; i++) {
      var gb = map.boxes[i];
      if (!(gb.em && gb.h > 0.01 && gb.h <= 0.25)) continue;
      var gdx = SX(gb.x - gb.w / 2), gdy = SY(gb.z - gb.d / 2), gdw = gb.w * scale, gdh = gb.d * scale;
      if (gdx > W + 20 || gdy > H + 20 || gdx + gdw < -20 || gdy + gdh < -20) continue;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.shadowColor = gb.color; ctx.shadowBlur = 10;
      ctx.fillStyle = shade(gb.color, 1.05);
      ctx.fillRect(gdx, gdy, gdw, gdh);
      ctx.restore();
    }

    // ---- boxes (pseudo-3D: shadow → side → top) ----
    var boxes = map.boxes, i, b;
    for (i = 0; i < boxes.length; i++) {
      b = boxes[i];
      if (b.h <= 0.25) continue;
      var x0 = SX(b.x - b.w / 2), y0 = SY(b.z - b.d / 2), bw = b.w * scale, bh = b.d * scale;
      if (x0 > W + 40 || y0 > H + 40 || x0 + bw < -40 || y0 + bh < -40) continue;
      var lift = (b.y || 0) * scale * 0.0;
      var topShift = (b.y > 0.1 ? 5 : 0) + Math.min(10, b.h * 1.6);
      var em = b.em ? 1 : 0;
      // shadow
      ctx.fillStyle = 'rgba(20,40,70,.22)';
      ctx.fillRect(x0 + 3, y0 + 4, bw, bh);
      // side / body
      ctx.fillStyle = shade(b.color, em ? 1.15 : 0.72);
      ctx.fillRect(x0, y0 - topShift + 3, bw, bh);
      // top face
      var bright = em ? 1.28 : (b.tile === 6 ? 1.22 : (b.y > 0.1 ? 1.04 : 1.0));
      ctx.fillStyle = shade(b.color, bright);
      if (em) { ctx.shadowColor = b.color; ctx.shadowBlur = 14; }
      ctx.fillRect(x0 + 0.5, y0 - topShift, bw - 1, bh - 1);
      ctx.shadowBlur = 0;
      // crisp edge highlight
      ctx.strokeStyle = em ? 'rgba(255,255,255,.6)' : 'rgba(27,45,70,.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 + 0.5, y0 - topShift + 0.5, bw - 1, bh - 1);
      // panel line detail
      if (!em && bw > 26 && bh > 26) {
        ctx.strokeStyle = 'rgba(27,45,70,.14)'; ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 3.5, y0 - topShift + 3.5, bw - 7, bh - 7);
        if (b.tile === 3) {
          ctx.strokeStyle = 'rgba(0,0,0,.15)';
          for (var c = x0 + 8; c < x0 + bw - 4; c += 8) { ctx.beginPath(); ctx.moveTo(c, y0 - topShift + 3); ctx.lineTo(c, y0 - topShift + bh - 3); ctx.stroke(); }
        }
      }
    }

    // ---- jump pads ----
    for (i = 0; i < map.pads.length; i++) {
      var pad = map.pads[i];
      var cx = SX(pad.x), cy = SY(pad.z), pr = pad.r * scale;
      var pulse = 0.5 + 0.5 * Math.sin(time * 4 + i);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr * 1.5);
      grd.addColorStop(0, rgba(pad.color, 0.4 + pulse * 0.25));
      grd.addColorStop(1, rgba(pad.color, 0));
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(cx, cy, pr * 1.5, 0, 6.3); ctx.fill();
      ctx.strokeStyle = rgba(pad.color, 0.7); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, pr * (0.7 + pulse * 0.25), 0, 6.3); ctx.stroke();
      ctx.restore();
    }

    // ---- grenades, blackhole vortex, rockets, arrows & trails ----
    for (i = 0; i < G.projectiles.length; i++) {
      var g = G.projectiles[i];
      if (g.kind === 'blackhole') {
        // 🌀 blackhole vortex — glowing purple swirl rings + dark core
        var bxx = SX(g.x), byy = SY(g.z), bhr = (g.pullR || 9) * scale * 0.55, bp = 1 - (g.t || 0) / (g.dur || 0.85);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var bhg = ctx.createRadialGradient(bxx, byy, 0, bxx, byy, bhr * 1.6);
        bhg.addColorStop(0, 'rgba(255,255,255,' + (0.85 * bp + 0.15) + ')');
        bhg.addColorStop(0.22, 'rgba(178,107,255,' + (0.8 * bp + 0.2) + ')');
        bhg.addColorStop(0.6, 'rgba(70,20,140,' + (0.45 * bp + 0.1) + ')');
        bhg.addColorStop(1, 'rgba(10,5,25,0)');
        ctx.fillStyle = bhg; ctx.beginPath(); ctx.arc(bxx, byy, bhr * 1.6, 0, 6.3); ctx.fill();
        for (var bhi = 0; bhi < 4; bhi++) {
          var ba = (g.orbit || 0) * (1 + bhi * 0.35) + bhi * 1.57;
          ctx.strokeStyle = 'rgba(226,198,255,' + (0.55 + 0.35 * bp) + ')';
          ctx.lineWidth = 2.6; ctx.shadowColor = '#b26bff'; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.ellipse(bxx, byy, bhr * (1.25 - bhi * 0.16), bhr * (0.5 - bhi * 0.06), ba, 0, 4.4); ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (g.kind === 'grenade') {
        for (var tr = 0; tr < g.trail.length; tr++) {
          ctx.fillStyle = rgba(g.color || '#9be7ff', 0.12 + tr / g.trail.length * 0.3);
          ctx.beginPath(); ctx.arc(SX(g.trail[tr].x), SY(g.trail[tr].z), 2 + tr * 0.3, 0, 6.3); ctx.fill();
        }
        var blink = g.fuse < 0.5 ? (Math.sin(time * 40) > 0 ? 1 : 0.3) : 1;
        ctx.save(); ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 12;
        ctx.fillStyle = '#2e3745'; ctx.beginPath(); ctx.arc(SX(g.x), SY(g.z), 0.24 * scale, 0, 6.3); ctx.fill();
        ctx.strokeStyle = rgba(g.color || '#9be7ff', blink); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(SX(g.x), SY(g.z), 0.24 * scale, 0, 6.3); ctx.stroke();
        ctx.restore();
      } else if (g.kind === 'rocket' || g.kind === 'plasma_rpg') {
        var isPR = g.kind === 'plasma_rpg';
        var trc = isPR ? '#6ef2ff' : '#b0b0bc';
        for (var tr2 = 0; tr2 < g.trail.length; tr2++) {
          ctx.fillStyle = rgba(trc, 0.10 + tr2 / g.trail.length * 0.35);
          ctx.beginPath(); ctx.arc(SX(g.trail[tr2].x), SY(g.trail[tr2].z), 2.5 + tr2 * 0.35, 0, 6.3); ctx.fill();
        }
        var rxp = SX(g.x), ryp = SY(g.z);
        var rdx = g.vx, rdz = g.vz, rl = Math.sqrt(rdx * rdx + rdz * rdz) || 1;
        ctx.save(); ctx.shadowColor = isPR ? '#6ef2ff' : '#ffb347'; ctx.shadowBlur = 16; ctx.lineCap = 'round';
        ctx.strokeStyle = isPR ? '#bff8ff' : '#ffd9a0'; ctx.lineWidth = isPR ? 7 : 5;
        ctx.beginPath(); ctx.moveTo(rxp - rdx / rl * 12, ryp - rdz / rl * 12); ctx.lineTo(rxp + rdx / rl * 6, ryp + rdz / rl * 6); ctx.stroke();
        ctx.fillStyle = isPR ? '#ffffff' : (g.color || '#ff8a3d');
        ctx.beginPath(); ctx.arc(rxp + rdx / rl * 8, ryp + rdz / rl * 8, (isPR ? 0.34 : 0.26) * scale, 0, 6.3); ctx.fill();
        ctx.restore();
      } else {
        var pl = (g.kind === 'plasma' || g.kind === 'frost' || g.kind === 'flare');
        for (var tr3 = 0; tr3 < g.trail.length; tr3++) {
          ctx.fillStyle = rgba(g.color || '#9be7ff', 0.08 + tr3 / g.trail.length * 0.24);
          ctx.beginPath(); ctx.arc(SX(g.trail[tr3].x), SY(g.trail[tr3].z), pl ? 2.4 : 1.8, 0, 6.3); ctx.fill();
        }
        var axp = SX(g.x), ayp = SY(g.z);
        var adx = g.vx, adz = g.vz, al = Math.sqrt(adx * adx + adz * adz) || 1;
        ctx.save(); ctx.shadowColor = g.color || '#9be7ff'; ctx.shadowBlur = pl ? 14 : 8; ctx.strokeStyle = g.color || '#9be7ff'; ctx.lineWidth = g.kind === 'plasma' ? 4.4 : 2.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(axp - adx / al * 12, ayp - adz / al * 12); ctx.lineTo(axp + adx / al * 8, ayp + adz / al * 8); ctx.stroke();
        if (g.kind === 'star') { ctx.translate(axp, ayp); ctx.rotate(g.spin * 2); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke(); }
        ctx.restore();
      }
    }

    // ---- tracers ----
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (i = 0; i < FX.tracers.length; i++) {
      var t = FX.tracers[i], a = 1 - t.t / t.life;
      ctx.strokeStyle = rgba(t.color, a); ctx.lineWidth = t.w;
      ctx.shadowColor = t.color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(SX(t.x1), SY(t.z1)); ctx.lineTo(SX(t.x2), SY(t.z2)); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // particles
    for (i = 0; i < FX.parts.length; i++) {
      var pa = FX.parts[i], pk = 1 - pa.t / pa.life;
      ctx.fillStyle = rgba(pa.color, pk);
      ctx.beginPath(); ctx.arc(SX(pa.x), SY(pa.z), Math.max(1, pa.size * scale * 0.55), 0, 6.3); ctx.fill();
    }
    // rings
    for (i = 0; i < FX.rings.length; i++) {
      var rg = FX.rings[i], kk = rg.t / rg.life, ea = 1 - Math.pow(1 - kk, 2.2), rw = lerp(rg.r0, rg.r1, ea), al = 1 - kk;
      var rx = SX(rg.x), ry = SY(rg.z), rr = rw * scale;
      if (rg.type === 'explosion') {
        var eg = ctx.createRadialGradient(rx, ry, 0, rx, ry, Math.max(4, rr));
        eg.addColorStop(0, 'rgba(255,245,210,' + (al * 0.95) + ')');
        eg.addColorStop(0.4, rgba(rg.color, al * 0.75));
        eg.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(rx, ry, Math.max(4, rr), 0, 6.3); ctx.fill();
        ctx.strokeStyle = rgba(rg.color, al); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(rx, ry, Math.max(4, rr), 0, 6.3); ctx.stroke();
      } else if (rg.type === 'slash') {
        ctx.strokeStyle = rgba(rg.color, al * 0.9); ctx.lineWidth = 12 * al + 2;
        ctx.beginPath(); ctx.arc(rx, ry, rr, -rg.yaw - 1.2 - Math.PI / 2, -rg.yaw + 1.2 - Math.PI / 2, false); ctx.stroke();
      } else if (rg.type === 'arc') {
        ctx.strokeStyle = rgba(rg.color, al * 0.9); ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(SX(p.pos.x), SY(p.pos.z), 1.0 * scale + 6, -rg.yaw - 0.35 - Math.PI / 2, -rg.yaw + 0.35 - Math.PI / 2); ctx.stroke();
      } else {
        ctx.strokeStyle = rgba(rg.color, al * 0.85); ctx.lineWidth = Math.max(1, 4 * al);
        ctx.beginPath(); ctx.arc(rx, ry, Math.max(2, rr), 0, 6.3); ctx.stroke();
      }
    }
    // flashes
    for (i = 0; i < FX.flashes.length; i++) {
      var fl = FX.flashes[i], fk = 1 - fl.t / fl.life, fr = fl.size * scale * (0.6 + fk * 0.4);
      var fg = ctx.createRadialGradient(SX(fl.x), SY(fl.z), 0, SX(fl.x), SY(fl.z), fr * 1.8);
      fg.addColorStop(0, 'rgba(255,250,235,' + (fk * 0.95) + ')'); fg.addColorStop(0.45, rgba(fl.color, fk * 0.8)); fg.addColorStop(1, rgba(fl.color, 0));
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(SX(fl.x), SY(fl.z), fr * 1.8, 0, 6.3); ctx.fill();
    }
    ctx.restore();

    // ---- aim line & reticle ----
    if (p.alive && G.state === 'playing') {
      var ax1 = SX(p.pos.x), ay1 = SY(p.pos.z);
      var fx0 = Math.sin(p.yaw), fz0 = -Math.cos(p.yaw);
      var rl = 4.2, rxp = SX(p.pos.x + fx0 * rl), ryp = SY(p.pos.z + fz0 * rl);
      ctx.save();
      var lg = ctx.createLinearGradient(ax1, ay1, rxp, ryp);
      lg.addColorStop(0, 'rgba(0,229,255,.0)'); lg.addColorStop(0.25, 'rgba(0,229,255,.35)'); lg.addColorStop(1, 'rgba(0,229,255,.75)');
      ctx.strokeStyle = lg; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ax1, ay1); ctx.lineTo(rxp, ryp); ctx.stroke();
      ctx.strokeStyle = '#7df6ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rxp, ryp, 8, 0, 6.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rxp - 12, ryp); ctx.lineTo(rxp - 4, ryp); ctx.moveTo(rxp + 4, ryp); ctx.lineTo(rxp + 12, ryp);
      ctx.moveTo(rxp, ryp - 12); ctx.lineTo(rxp, ryp - 4); ctx.moveTo(rxp, ryp + 4); ctx.lineTo(rxp, ryp + 12); ctx.stroke();
      ctx.restore();
    }

    // ---- entities ----
    for (i = 1; i < G.ents.length; i++) drawBot(G.ents[i], SX, SY, time);
    drawPlayer(p, SX, SY, time);
    // v3.7 spectate ring: highlight the ally the camera is following
    var spFoc = (RA.Core && RA.Core.spectateTarget) ? RA.Core.spectateTarget() : null;
    if (spFoc) {
      var spx = SX(spFoc.pos.x), spy = SY(spFoc.pos.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(125,246,255,.95)'; ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0,229,255,.85)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(spx, spy + 3, 0.82 * scale, 0.52 * scale, 0, 0, 6.3); ctx.stroke();
      ctx.restore();
    }

    // ---- v4.2 ☢️ annihilator 0.45s warning — hazard flash + sky beams over every enemy ----
    var anTD = G.annihilator;
    if (anTD) {
      var anP = 1 - Math.max(0, anTD.t) / (anTD.dur || 0.45);
      var fla = 0.16 + 0.3 * Math.abs(Math.sin(time * 34));
      var ang2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.72);
      ang2.addColorStop(0, 'rgba(255,80,30,0)'); ang2.addColorStop(0.7, 'rgba(255,100,20,' + (fla * 0.7) + ')'); ang2.addColorStop(1, 'rgba(255,40,20,' + fla + ')');
      ctx.fillStyle = ang2; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (i = 1; i < G.ents.length; i++) {
        var ae = G.ents[i]; if (!ae.alive || ae.team === 0) continue;
        var ax2 = SX(ae.pos.x), ay2 = SY(ae.pos.z), ba2 = 0.45 + 0.45 * Math.abs(Math.sin(time * 26 + i));
        ctx.strokeStyle = 'rgba(255,200,60,' + ba2 + ')'; ctx.lineWidth = Math.max(3, 0.22 * scale); ctx.lineCap = 'round';
        ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.moveTo(ax2, ay2); ctx.lineTo(ax2, -20); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
      ctx.save(); ctx.textAlign = 'center';
      ctx.font = '900 ' + Math.round(Math.min(W, H) * 0.075) + 'px "Black Han Sans", "Do Hyeon", sans-serif';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(27,43,69,.9)';
      ctx.fillStyle = 'rgba(255,220,70,' + (0.65 + 0.35 * Math.abs(Math.sin(time * 22))) + ')';
      ctx.strokeText('☢️ 초토화', W / 2, H * 0.3); ctx.fillText('☢️ 초토화', W / 2, H * 0.3);
      ctx.restore();
    }
    // ---- damage numbers ----
    ctx.save(); ctx.textAlign = 'center';
    for (i = 0; i < FX.nums.length; i++) {
      var nu = FX.nums[i], na = 1 - Math.pow(nu.t / nu.life, 2.2);
      ctx.font = '800 ' + (nu.big ? 25 : 18) + 'px "Barlow Condensed", "Do Hyeon", sans-serif';
      ctx.lineWidth = nu.big ? 5 : 4; ctx.strokeStyle = 'rgba(27,43,69,' + (0.92 * na) + ')';
      ctx.fillStyle = rgba(nu.color || '#fff', na); ctx.globalAlpha = nu.color && nu.color.indexOf('rgb') === 0 ? na : 1;
      var nx = SX(nu.x), ny = SY(nu.z) - 22 - nu.t * 38;
      ctx.strokeText(nu.text, nx, ny); ctx.fillText(nu.text, nx, ny);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // ---- screen vignettes handled by Core DOM; hurt pulse on canvas ----
    if (p.hurtFlash > 0.02) {
      var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(255,30,60,0)'); vg.addColorStop(1, 'rgba(255,30,60,' + clamp(p.hurtFlash * 0.9, 0, 0.55) + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
  };

  function drawPlayer(p, SX, SY, time) {
    var x = SX(p.pos.x), y = SY(p.pos.z), rad = 0.46 * scale;
    // soft ground shadow
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath(); ctx.ellipse(x + 2, y + 4, rad * 1.1, rad * 0.62, 0, 0, 6.3); ctx.fill();
    ctx.restore();
    if (!p.alive) { ctx.fillStyle = 'rgba(90,100,120,.5)'; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.3); ctx.fill(); return; }
    var avO = (RA.Core && RA.Core.avatar) ? RA.Core.avatar('outfit') : null;
    var avBody = avO ? avO.body : '#1c8fb5';
    var avTrim = avO ? avO.trim : '#00E5FF';
    var fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    ctx.save();
    // v4.3 dance: cute bouncy wobble + music note (top-down)
    var danceOn = !!(RA.FPS && RA.FPS.dance && RA.FPS.dance.on);
    var dPh = danceOn ? RA.FPS.dance.phase : 0;
    var dSw = danceOn ? Math.sin(dPh * 0.5) : 0;
    var dHop = danceOn ? Math.abs(Math.sin(dPh * 0.5)) : 0;
    if (danceOn) {
      ctx.translate(x, y); ctx.rotate(dSw * 0.3); ctx.scale(1 + dHop * 0.09, 1 - dHop * 0.11); ctx.translate(-x, -y - dHop * 5);
    }
    // glow ring
    ctx.shadowColor = avTrim; ctx.shadowBlur = 18;
    ctx.fillStyle = p.hitFlash > 0.35 ? '#ffffff' : avBody;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.3); ctx.fill();
    ctx.strokeStyle = avTrim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, rad + 2, 0, 6.3); ctx.stroke();
    ctx.shadowBlur = 0;
    // gun
    ctx.strokeStyle = '#e6f6ff'; ctx.lineWidth = Math.max(4, scale * 0.2); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + fx * rad * 0.3, y + fz * rad * 0.3); ctx.lineTo(x + fx * rad * 1.55, y + fz * rad * 1.55); ctx.stroke();
    // v3.5 knife spin / twirl flourish arc (pure visual, no movement)
    if (p.vmSpin > 0) {
      var spq = 1 - clamp(p.vmSpin / 0.55, 0, 1);
      var spa = spq * Math.PI * 2, spal = Math.sin(spq * Math.PI);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(190,248,255,' + (spal * 0.92) + ')'; ctx.lineWidth = 5;
      ctx.shadowColor = '#9be7ff'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(x, y, rad * 2.15, spa, spa + 1.9); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (spal * 0.95) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, rad * 1.98, spa + 0.2, spa + 1.5); ctx.stroke();
      ctx.restore();
    }
    // direction triangle
    ctx.fillStyle = avTrim;
    ctx.beginPath();
    ctx.moveTo(x + fx * (rad + 9), y + fz * (rad + 9));
    ctx.lineTo(x - fz * 5 + fx * rad * 0.4, y + fx * 5 + fz * rad * 0.4);
    ctx.lineTo(x + fz * 5 + fx * rad * 0.4, y - fx * 5 + fz * rad * 0.4);
    ctx.closePath(); ctx.fill();
    if (danceOn) {
      ctx.font = '700 ' + Math.round(Math.max(11, scale * 0.62)) + 'px "Do Hyeon", "Pretendard", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(27,43,69,.85)'; ctx.fillStyle = '#ffe066';
      var dNx = x + dSw * rad * 1.5, dNy = y - rad * 1.75;
      ctx.strokeText('♪', dNx, dNy); ctx.fillText('♪', dNx, dNy);
    }
    ctx.restore();
    // label
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = '800 12px "Barlow Condensed", sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(27,43,69,.92)';
    ctx.fillStyle = '#ffe066';
    ctx.strokeText('YOU', x, y - rad - 13); ctx.fillText('YOU', x, y - rad - 13);
    ctx.restore();
    // hp bar
    var bw = 46;
    ctx.fillStyle = '#1b2b45'; ctx.fillRect(x - bw / 2 - 1.5, y - rad - 10, bw + 3, 8);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - bw / 2, y - rad - 9, bw, 6);
    ctx.fillStyle = '#2ed573'; ctx.fillRect(x - bw / 2, y - rad - 9, bw * clamp(p.hp / p.maxHp, 0, 1), 6);
  }

  function drawBot(e, SX, SY, time) {
    if (!e.alive) return;
    var x = SX(e.pos.x), y = SY(e.pos.z), rad = 0.46 * scale;
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
    // soft ground shadow
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.30)';
    ctx.beginPath(); ctx.ellipse(x + 2, y + 4, rad * 1.08, rad * 0.6, 0, 0, 6.3); ctx.fill();
    ctx.restore();
    var ally = e.team === 0;
    var accent = ally ? '#6aeeff' : '#ff6b80';
    var body = e.hitFlash > 0.35 ? '#ffffff' : (ally ? '#19a9e0' : '#e6283f');
    if (e.hitFlash <= 0.35 && e.slowT > 0) { body = '#3fa8ff'; accent = '#c4f0ff'; }
    if (e.hitFlash <= 0.35 && e.burn) { body = '#ff7a2a'; accent = '#ffd27a'; }
    var fx = Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    ctx.save();
    ctx.shadowColor = accent; ctx.shadowBlur = ally ? 8 : 14;
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.3); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#1b2b45'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(x, y, rad + 1.5, 0, 6.3); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, rad + 1.5, 0, 6.3); ctx.stroke();
    // gun
    ctx.strokeStyle = e.hitFlash > 0.35 ? '#ffffff' : '#1a222e'; ctx.lineWidth = Math.max(3, scale * 0.16); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + fx * rad * 0.3, y + fz * rad * 0.3); ctx.lineTo(x + fx * rad * 1.45, y + fz * rad * 1.45); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + fx * rad * 0.9, y + fz * rad * 0.9); ctx.lineTo(x + fx * rad * 1.5, y + fz * rad * 1.5); ctx.stroke();
    // visor
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(x + fx * rad * 0.42, y + fz * rad * 0.42, Math.max(2, rad * 0.22), 0, 6.3); ctx.fill();
    ctx.restore();
    // name + hp
    var bw = 44;
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = '700 12px "Barlow Condensed", sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(27,43,69,.9)';
    ctx.fillStyle = ally ? '#bfe9ff' : '#ffc2cc';
    ctx.strokeText(e.name, x, y - rad - 15); ctx.fillText(e.name, x, y - rad - 15);
    ctx.fillStyle = '#1b2b45'; ctx.fillRect(x - bw / 2 - 1.5, y - rad - 12, bw + 3, 8);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - bw / 2, y - rad - 11, bw, 6);
    ctx.fillStyle = ally ? '#2f8bff' : '#ff4655'; ctx.fillRect(x - bw / 2, y - rad - 11, bw * clamp(e.hp / e.maxHp, 0, 1), 6);
    ctx.restore();
  }

  RA.TD = TD;
})(window.RA);
