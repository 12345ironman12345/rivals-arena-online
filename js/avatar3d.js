/* RIVALS ARENA — v7.0 shared 3D avatar renderer.
   Iconic classic blocky R6 silhouette (completely original, no 3rd-party marks):
     · smooth beveled-drum head (crossed boxes → cylinder read) with bright crisp smile & round black eyes
     · chunky flat-sided 2:2:1 rectangular torso + thick blocky rectangular arms & legs (no skinny sticks)
     · articulated shoulder/hip pivots with natural walk / run / idle swing and a weapon-holding match pose
   All expanded cosmetics (hats, eyewear, back gear, auras) anchor cleanly to head / torso / feet.
   Used by the 3D Lobby Hub (own + remote players) and match characters in js/fps.js pushBot(). */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var A3 = RA.Avatar3D = {};
  var FLAT = 15;
  var SKIN = '#f2c69d', HAIR = '#1d222d';

  function col(hex, em) { return RA.Geo.colA(hex || '#ffffff', em || 0); }
  function mixHex(a, b, t) {
    function p6(h) { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
    var ca = p6(a), cb = p6(b);
    function h2(n) { n = Math.round(Math.max(0, Math.min(255, n))); return (n < 16 ? '0' : '') + n.toString(16); }
    return '#' + h2(ca[0] + (cb[0] - ca[0]) * t) + h2(ca[1] + (cb[1] - ca[1]) * t) + h2(ca[2] + (cb[2] - ca[2]) * t);
  }
  A3.mixHex = mixHex;

  /* accept compact {h,f,o,b,a} or full {head,face,outfit,back,aura} → full catalog item objects */
  A3.norm = function (av) {
    av = av || {};
    var C = RA.AVATAR || {};
    function pick(map, id, list) { return (map && id && map[id]) || (list && list[0]) || { id: 'none', name: '기본' }; }
    var h = av.h != null ? av.h : av.head, f = av.f != null ? av.f : av.face, o = av.o != null ? av.o : av.outfit,
        b = av.b != null ? av.b : av.back, a = av.a != null ? av.a : av.aura;
    return {
      head: pick(C.heads_BY_ID, h, C.heads),
      face: pick(C.faces_BY_ID, f, C.faces),
      outfit: pick(C.outfits_BY_ID, o, C.outfits),
      back: pick(C.backs_BY_ID, b, C.backs),
      aura: pick(C.auras_BY_ID, a, C.auras)
    };
  };
  /* compact payload for presence/broadcast (tiny JSON) */
  A3.myCompact = function () {
    try {
      var C = RA.Core;
      return { h: C.avatar('head').id, f: C.avatar('face').id, o: C.avatar('outfit').id, b: C.avatar('back').id, a: C.avatar('aura').id };
    } catch (e) { return { h: 'none', f: 'classic', o: 'classic', b: 'none', a: 'none' }; }
  };
  A3.myFull = function () { return A3.norm(A3.myCompact()); };
  /* deterministic pseudo-random avatar for AI bots */
  A3.botAvatar = function (seed) {
    var C = RA.AVATAR; if (!C) return null;
    seed = Math.abs(parseInt(seed, 10) || 0);
    var heads = ['none', 'cap', 'beanie', 'headset', 'helmet', 'headband', 'bunny', 'cat', 'horns', 'halo'];
    var faces = ['classic', 'smile', 'serious', 'shades', 'visor', 'cyber', 'mask', 'star'];
    var outfits = ['classic', 'charcoal', 'cyan', 'crimson', 'white', 'gold', 'purple', 'sky', 'forest', 'pink', 'shadow'];
    var backs = ['none', 'none', 'backpack', 'cape', 'katana', 'shield', 'wings', 'jetpack'];
    var auras = ['none', 'none', 'none', 'ring', 'spark', 'inferno', 'frost'];
    function h(s, n) { return (s * 2654435761 + 40503) % n; }
    return {
      h: heads[h(seed + 1, heads.length)], f: faces[h(seed + 7, faces.length)], o: outfits[h(seed + 13, outfits.length)],
      b: backs[h(seed + 23, backs.length)], a: auras[h(seed + 31, auras.length)]
    };
  };

  /* =====================================================================
     PUSH FIGURE — classic blocky R6-proportioned character
     Local frame: y up, feet at 0, front = -z, total height 1.92 (matches hitbox 0..1.92).
     o: { x,y,z, yaw, walk, moving, air, time, av, team:{c,lt}|null, flash, slow, burn,
          owner, boss, weapon, pitch, gunDark, gunLt }
     ===================================================================== */
  A3.pushFigure = function (arr, o) {
    var Geo = RA.Geo;
    var av = A3.norm(o.av);
    var headIt = av.head, faceIt = av.face, outIt = av.outfit, backIt = av.back, auraIt = av.aura;
    var S = o.boss ? 2.4 : 1;
    var flash = !!o.flash;
    var owner = !!o.owner;
    var boss = !!o.boss;
    var team = o.team || null;
    var teamC = team ? team.c : null, teamLt = team ? team.lt : null;

    /* palette from the equipped outfit (team tint keeps ally/enemy instantly readable) */
    var body = outIt.body || '#3b4453', dark = outIt.dark || '#242a35', sleeve = outIt.sleeve || '#5b6678',
        trim = outIt.trim || '#00e5ff', pants = outIt.pants || '#262c38', shoe = outIt.shoe || '#00e5ff';
    var skin = outIt.skin || SKIN;
    if (teamC) {
      body = mixHex(body, teamC, 0.34);
      trim = teamLt || trim;
      shoe = teamLt || shoe;
    }
    if (boss) {
      body = '#3a1f5e'; dark = '#1b1424'; sleeve = '#33264a'; trim = '#ffb347'; pants = '#1b1424'; shoe = '#ffb347'; skin = '#b48cff';
    }
    if (flash) { body = '#ffffff'; dark = '#e8eef5'; sleeve = '#ffffff'; trim = '#ffffff'; pants = '#e8eef5'; shoe = '#ffffff'; skin = '#ffffff'; }
    else if (o.slow) { trim = '#c4f0ff'; }
    else if (o.burn) { trim = '#ffd27a'; body = mixHex(body, '#ff7a2a', 0.35); }

    var R = Geo.rotY3(-o.yaw || 0);
    var tx = o.x, ty = o.y || 0, tz = o.z;

    var pb = function (cx, cy, cz, sx, sy, sz, hex, em, tile) {
      Geo.pushBoxR(arr, R, tx, ty, tz, cx * S, cy * S, cz * S, sx * S, sy * S, sz * S, col(hex, em || 0), tile || FLAT, 0.9);
    };
    var pbR = function (m, cx, cy, cz, sx, sy, sz, hex, em) {
      Geo.pushBoxR(arr, m || R, tx, ty, tz, cx * S, cy * S, cz * S, sx * S, sy * S, sz * S, col(hex, em || 0), FLAT, 0.9);
    };

    var moving = o.moving == null ? 0 : o.moving;
    var walk = o.walk || 0;
    var time = o.time || 0;
    var air = !!o.air;
    var stride = Math.sin(walk) * 0.78 * moving;
    var idle = Math.sin(time * 2.1) * 0.02;
    var bob = Math.abs(Math.sin(walk)) * 0.05 * moving + (1 - moving) * (Math.sin(time * 2.1) * 0.008 + 0.008);
    var legL = stride + (air ? 0.42 : 0), legR = -stride - (air ? 0.26 : 0);
    var holding = !!o.weapon;
    var pitch = Math.max(-0.8, Math.min(0.8, o.pitch || 0));
    var armL = -stride * 0.66 + (air ? -0.55 : 0) + idle * (holding ? 0.6 : 2.2);
    var armR = holding ? (1.22 + pitch * 0.5) : (stride * 0.66 + (air ? -0.55 : 0) + idle * 2.2);
    /* v8.0 — 4 playable emotes (R6 arm/body animation): 👋 손 흔들기 · 💃 댄스 · ✌️ 브이 · 🔥 도발 */
    var emote = o.emote || '';
    var et = o.emoteT != null ? o.emoteT : time;
    if (emote === 'wave') {
      armR = 2.72 + Math.sin(et * 11.5) * 0.34;
      armL = -stride * 0.35 + 0.08 + Math.sin(et * 5.6) * 0.05;
      bob += Math.abs(Math.sin(et * 5.6)) * 0.02;
    } else if (emote === 'dance') {
      var dph = et * 7.4;
      armL = 2.35 + Math.sin(dph) * 0.62;
      armR = 2.35 - Math.sin(dph) * 0.62;
      legL = Math.sin(dph) * 0.44; legR = -Math.sin(dph) * 0.44;
      bob += Math.abs(Math.sin(dph)) * 0.12;
    } else if (emote === 'v') {
      armL = 2.86 + Math.sin(et * 3.2) * 0.06;
      armR = 2.86 - Math.sin(et * 3.2) * 0.06;
      bob += Math.abs(Math.sin(et * 4.4)) * 0.025;
    } else if (emote === 'taunt') {
      var tph = et * 8.6;
      armL = 1.55 + Math.sin(tph) * 0.5;
      armR = 1.55 - Math.sin(tph) * 0.5;
      legL = Math.sin(tph) * 0.22; legR = -Math.sin(tph) * 0.22;
      bob += Math.abs(Math.sin(tph)) * 0.06;
    }

    function limb(R0, cx, cy, cz, sx, sy, sz, hex, ang, pivotY, em) {
      cx *= S; cy *= S; cz *= S; sx *= S; sy *= S; sz *= S; pivotY *= S;
      var RR = R0, dy = cy + bob * S, dz = cz;
      if (ang) {
        var c = Math.cos(ang), s = Math.sin(ang), oy = cy - pivotY;
        RR = Geo.mul3(R0, Geo.rotX3(ang));
        dy = oy * c - cz * s + pivotY + bob * S;
        dz = oy * s + cz * c;
      }
      Geo.pushBoxR(arr, RR, tx, ty, tz, cx, dy, dz, sx, sy, sz, col(hex, em || 0), FLAT, 0.9);
    }

    /* ---------------- AURA (glowing ring on the ground) ---------------- */
    if (auraIt && auraIt.id !== 'none' && !flash) {
      var ac = auraIt.color || '#00e5ff', ag = auraIt.glow || ac;
      var spin = time * 1.6;
      var auraCol = o.slow ? '#8fe8ff' : ac;
      for (var ai = 0; ai < 4; ai++) {
        var aa = spin + ai * Math.PI / 2;
        var ax = Math.cos(aa) * 0.68, az = Math.sin(aa) * 0.68;
        var mR = Geo.mul3(R, Geo.rotY3(-aa));
        Geo.pushBoxR(arr, mR, tx, ty, tz, ax * S, 0.06 * S, az * S, 0.62 * S, 0.05 * S, 0.09 * S, col(ai % 2 ? ag : auraCol, 2), FLAT, 0.9);
      }
      // slim crossed ground strips + hub core (reads as a ring, not a flat slab)
      Geo.pushBoxR(arr, R, tx, ty, tz, 0, 0.035 * S, 0, 1.15 * S, 0.02 * S, 0.10 * S, col(auraCol, 1), 15, 0.9);
      Geo.pushBoxR(arr, R, tx, ty, tz, 0, 0.035 * S, 0, 0.10 * S, 0.02 * S, 1.15 * S, col(auraCol, 1), 15, 0.9);
      Geo.pushBoxR(arr, R, tx, ty, tz, 0, 0.04 * S, 0, 0.30 * S, 0.025 * S, 0.30 * S, col(ag, 2), 15, 0.9);
      var moteN = auraIt.id === 'rainbow' ? 5 : 3;
      for (var mi = 0; mi < moteN; mi++) {
        var ma = spin * (1.4 + mi * 0.35) + mi * 2.1;
        var mr = 0.56 + 0.08 * Math.sin(time * 3 + mi);
        var mh = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(time * 2.6 + mi * 1.7));
        var mc = auraIt.id === 'rainbow' ? ['#ff5cf0', '#7df9ff', '#ffe066', '#6bff9e', '#ff8a3d'][mi % 5] : (mi % 2 ? ag : auraCol);
        Geo.pushBoxR(arr, R, tx, ty, tz, Math.cos(ma) * mr * S, mh * S, Math.sin(ma) * mr * S, 0.07 * S, 0.07 * S, 0.07 * S, col(mc, 2), FLAT, 0.9);
      }
    }

    /* ---------------- BACK GEAR (anchored behind the torso, back plane z = +0.15) ---------------- */
    if (backIt && backIt.id !== 'none' && !flash) {
      var bc = backIt.color || '#3b4a63', bt = backIt.trim || '#00e5ff', bg = backIt.glow || bc;
      var sway = Math.sin(walk) * 0.05 * moving;
      if (backIt.id === 'backpack') {
        pb(0, 1.12, 0.27, 0.42, 0.5, 0.20, bc);
        pb(0, 1.22, 0.375, 0.28, 0.16, 0.04, bt);
        pb(0, 0.95, 0.37, 0.30, 0.10, 0.05, mixHex(bc, '#000000', 0.3));
        pb(-0.20, 1.30, 0.15, 0.06, 0.34, 0.06, mixHex(bc, '#000000', 0.25));
        pb(0.20, 1.30, 0.15, 0.06, 0.34, 0.06, mixHex(bc, '#000000', 0.25));
      } else if (backIt.id === 'cape') {
        pb(0, 1.40, 0.20, 0.56, 0.06, 0.08, bt);
        pb(sway, 1.14, 0.24, 0.54, 0.46, 0.045, bc);
        pb(sway * 1.4, 0.72, 0.275, 0.60, 0.38, 0.045, bc);
        pb(sway * 1.8, 0.475, 0.30, 0.66, 0.14, 0.05, bt);
        pb(sway * 1.8, 0.43, 0.30, 0.68, 0.04, 0.055, mixHex(bt, '#ffffff', 0.4));
      } else if (backIt.id === 'katana') {
        var kR = Geo.mul3(R, Geo.rotZ3(0.5));
        Geo.pushBoxR(arr, kR, tx, ty, tz, 0.00 * S, 1.14 * S + bob * S, 0.31 * S, 0.07 * S, 0.92 * S, 0.07 * S, col(bc, 0), FLAT, 0.9);
        Geo.pushBoxR(arr, kR, tx, ty, tz, 0.00 * S, 1.64 * S + bob * S, 0.31 * S, 0.10 * S, 0.12 * S, 0.10 * S, col(bt, 1), FLAT, 0.9);
        Geo.pushBoxR(arr, kR, tx, ty, tz, 0.00 * S, 1.76 * S + bob * S, 0.31 * S, 0.06 * S, 0.20 * S, 0.06 * S, col(bg, 2), FLAT, 0.9);
        pb(-0.18, 1.34, 0.19, 0.30, 0.05, 0.05, mixHex(bc, '#ffffff', 0.2));
      } else if (backIt.id === 'shield') {
        var sR = Geo.mul3(R, Geo.rotZ3(Math.PI / 4));
        Geo.pushBoxR(arr, sR, tx, ty, tz, 0, 1.12 * S + bob * S, 0.31 * S, 0.54 * S, 0.54 * S, 0.06 * S, col(bc, 0), FLAT, 0.9);
        Geo.pushBoxR(arr, sR, tx, ty, tz, 0, 1.12 * S + bob * S, 0.345 * S, 0.36 * S, 0.36 * S, 0.04 * S, col(bt, 1), FLAT, 0.9);
        pb(0, 1.12, 0.37, 0.12, 0.12, 0.03, '#ffffff', 1);
      } else if (backIt.id === 'wings') {
        var flap = Math.sin(time * 3.2) * 0.06 * (moving > 0.1 || air ? 1 : 0.35);
        [-1, 1].forEach(function (sgn) {
          var wR = Geo.mul3(R, Geo.rotZ3(-sgn * (0.28 + flap)));
          Geo.pushBoxR(arr, wR, tx, ty, tz, sgn * 0.44 * S, 1.32 * S + bob * S, 0.30 * S, 0.48 * S, 0.64 * S, 0.05 * S, col(bg, 2), FLAT, 0.9);
          var wR2 = Geo.mul3(R, Geo.rotZ3(-sgn * (0.55 + flap * 1.4)));
          Geo.pushBoxR(arr, wR2, tx, ty, tz, sgn * 0.82 * S, 1.50 * S + bob * S, 0.30 * S, 0.44 * S, 0.36 * S, 0.05 * S, col(bc, 2), FLAT, 0.9);
          var wR3 = Geo.mul3(R, Geo.rotZ3(-sgn * (0.10 + flap * 0.6)));
          Geo.pushBoxR(arr, wR3, tx, ty, tz, sgn * 0.58 * S, 0.98 * S + bob * S, 0.30 * S, 0.42 * S, 0.32 * S, 0.05 * S, col(bg, 1), FLAT, 0.9);
        });
      } else if (backIt.id === 'jetpack') {
        [-1, 1].forEach(function (sgn) {
          pb(sgn * 0.16, 1.14, 0.30, 0.17, 0.48, 0.17, bc);
          pb(sgn * 0.16, 1.39, 0.30, 0.19, 0.07, 0.19, bt);
          pb(sgn * 0.16, 0.91, 0.30, 0.12, 0.06, 0.12, bt);
          if (o.air || moving > 0.4) {
            var fl = 0.18 + 0.12 * Math.sin(time * 18 + sgn);
            pb(sgn * 0.16, 0.80 - fl * 0.5, 0.30, 0.10, fl, 0.10, bg, 2);
            pb(sgn * 0.16, 0.76 - fl, 0.30, 0.05, fl * 0.6, 0.05, '#ffffff', 2);
          }
        });
        pb(0, 1.14, 0.22, 0.36, 0.30, 0.06, bt);
      }
    }

    /* ---------------- LEGS (thick blocky rectangles, hip pivot y = 0.72) ---------------- */
    limb(R, -0.15, 0.38, 0, 0.30, 0.68, 0.30, pants, legL, 0.72);
    limb(R, 0.15, 0.38, 0, 0.30, 0.68, 0.30, pants, legR, 0.72);
    limb(R, -0.15, 0.10, -0.02, 0.31, 0.17, 0.36, shoe, legL, 0.72);
    limb(R, 0.15, 0.10, -0.02, 0.31, 0.17, 0.36, shoe, legR, 0.72);
    limb(R, -0.15, 0.585, 0, 0.305, 0.035, 0.305, mixHex(pants, '#ffffff', 0.2), legL, 0.72);
    limb(R, 0.15, 0.585, 0, 0.305, 0.035, 0.305, mixHex(pants, '#ffffff', 0.2), legR, 0.72);

    /* ---------------- TORSO (chunky flat-sided 2:2:1 block: 0.60 w × 0.72 h × 0.30 d) ---------------- */
    pb(0, 1.08, 0, 0.60, 0.72, 0.30, body);
    pb(0, 1.405, 0, 0.62, 0.07, 0.315, trim);
    pb(0, 1.07, -0.156, 0.045, 0.58, 0.02, trim);
    pb(0, 1.27, -0.157, 0.21, 0.13, 0.02, trim, teamC ? 1 : 0);
    pb(0, 1.27, -0.165, 0.11, 0.07, 0.015, '#ffd34d', 1);
    pb(0, 0.75, 0, 0.62, 0.06, 0.315, dark);
    pb(0, 1.468, 0, 0.52, 0.04, 0.26, mixHex(body, '#ffffff', 0.22));
    // subtle side panels so the flat torso reads crisp from the side
    pb(-0.305, 1.08, 0, 0.012, 0.60, 0.24, mixHex(body, '#000000', 0.16));
    pb(0.305, 1.08, 0, 0.012, 0.60, 0.24, mixHex(body, '#000000', 0.16));

    /* ---------------- ARMS (thick blocky rectangles, shoulder pivot y = 1.40) ---------------- */
    limb(R, -0.45, 1.08, 0, 0.30, 0.64, 0.30, sleeve, armL, 1.40);
    limb(R, 0.45, 1.08, 0, 0.30, 0.64, 0.30, sleeve, armR, 1.40);
    limb(R, -0.45, 0.805, 0, 0.305, 0.075, 0.305, trim, armL, 1.40);
    limb(R, 0.45, 0.805, 0, 0.305, 0.075, 0.305, trim, armR, 1.40);
    limb(R, -0.45, 0.66, 0, 0.29, 0.22, 0.29, sleeve, armL, 1.40);   // blocky lower arm (same blocky sleeve tone)
    limb(R, 0.45, 0.66, 0, 0.29, 0.22, 0.29, sleeve, armR, 1.40);
    limb(R, -0.45, 0.58, 0, 0.27, 0.15, 0.27, skin, armL, 1.40);    // blocky hand
    limb(R, 0.45, 0.58, 0, 0.27, 0.15, 0.27, skin, armR, 1.40);
    // shoulder caps
    pb(-0.45, 1.385, 0, 0.315, 0.075, 0.315, trim);
    pb(0.45, 1.385, 0, 0.315, 0.075, 0.315, trim);

    /* ---------------- HEAD (smooth beveled-drum / cylinder, spans y 1.46 .. 1.92) ---------------- */
    var headSkin = skin;
    var headShade = mixHex(headSkin, '#000000', 0.14);
    var headLt = mixHex(headSkin, '#ffffff', 0.20);
    // smooth drum wall: three crossed boxes → rounded cylinder silhouette from every angle (same tone)
    for (var k = 0; k < 3; k++) {
      var mR = Geo.mul3(R, Geo.rotY3(k * Math.PI / 3));
      Geo.pushBoxR(arr, mR, tx, ty, tz, 0, (1.68 + bob) * S, 0, 0.492 * S, 0.34 * S, 0.492 * S, col(headSkin, 0), FLAT, 0.9);
    }
    // front-facing clean face plane
    pb(0, 1.69, 0, 0.47, 0.36, 0.485, headSkin);
    // beveled top & bottom caps (slightly narrower → rounded drum edge)
    pb(0, 1.893, 0, 0.42, 0.045, 0.42, headLt);
    pb(0, 1.477, 0, 0.42, 0.035, 0.42, headShade);
    if (!headIt || headIt.id === 'none') {
      if (!boss) {
        // subtle side hair blocks (stays close to the iconic bald blocky head)
        pb(0, 1.865, 0.14, 0.40, 0.06, 0.20, HAIR);
        pb(-0.245, 1.80, 0.10, 0.05, 0.13, 0.26, HAIR);
        pb(0.245, 1.80, 0.10, 0.05, 0.13, 0.26, HAIR);
      }
    }

    /* ---------------- FACE (round black eyes + crisp bright smile, or eyewear) ---------------- */
    var fid = faceIt.id || 'classic';
    var eyeCol = faceIt.eyes || '#1b202b';
    var covered = (fid === 'shades' || fid === 'visor' || fid === 'cyber' || fid === 'star' || (headIt.id === 'goggles'));
    var FZ = -0.251;
    function roundEye(ex, ey, w, h, c, em) {
      // rounded eye: center + 4 corner trims → soft oval read on the blocky face
      pb(ex, ey, FZ - 0.006, w, h, 0.02, c, em || 0);
      pb(ex - w * 0.42, ey + h * 0.38, FZ - 0.006, w * 0.5, h * 0.32, 0.02, c, em || 0);
      pb(ex + w * 0.42, ey + h * 0.38, FZ - 0.006, w * 0.5, h * 0.32, 0.02, c, em || 0);
      pb(ex - w * 0.42, ey - h * 0.38, FZ - 0.006, w * 0.5, h * 0.32, 0.02, c, em || 0);
      pb(ex + w * 0.42, ey - h * 0.38, FZ - 0.006, w * 0.5, h * 0.32, 0.02, c, em || 0);
    }
    function drawSmile(big) {
      var y0 = 1.625, w = big ? 0.17 : 0.145;
      pb(0, y0, FZ - 0.008, w, 0.03, 0.02, eyeCol);
      pb(-w * 0.5 - 0.022, y0 + 0.032, FZ - 0.008, 0.04, 0.05, 0.02, eyeCol);
      pb(w * 0.5 + 0.022, y0 + 0.032, FZ - 0.008, 0.04, 0.05, 0.02, eyeCol);
      if (big) pb(0, y0 - 0.02, FZ - 0.008, w * 0.6, 0.03, 0.02, eyeCol);
    }
    if (!covered) {
      if (fid === 'mask') {
        roundEye(-0.115, 1.775, 0.085, 0.105, eyeCol);
        roundEye(0.115, 1.775, 0.085, 0.105, eyeCol);
      } else if (fid === 'neon') {
        roundEye(-0.115, 1.775, 0.085, 0.11, eyeCol, 2);
        roundEye(0.115, 1.775, 0.085, 0.11, eyeCol, 2);
        pb(-0.135, 1.80, FZ - 0.02, 0.024, 0.028, 0.012, '#ffffff', 2);
        pb(0.095, 1.80, FZ - 0.02, 0.024, 0.028, 0.012, '#ffffff', 2);
        drawSmile(false);
      } else if (fid === 'smile') {
        roundEye(-0.115, 1.775, 0.085, 0.115, eyeCol);
        roundEye(0.115, 1.775, 0.085, 0.115, eyeCol);
        pb(-0.135, 1.80, FZ - 0.02, 0.024, 0.028, 0.012, '#ffffff');
        pb(0.095, 1.80, FZ - 0.02, 0.024, 0.028, 0.012, '#ffffff');
        drawSmile(true);
      } else if (fid === 'serious') {
        roundEye(-0.115, 1.765, 0.085, 0.085, eyeCol);
        roundEye(0.115, 1.765, 0.085, 0.085, eyeCol);
        pbR(Geo.mul3(R, Geo.rotZ3(-0.28)), -0.115, 1.835, FZ - 0.006, 0.13, 0.032, 0.022, eyeCol);
        pbR(Geo.mul3(R, Geo.rotZ3(0.28)), 0.115, 1.835, FZ - 0.006, 0.13, 0.032, 0.022, eyeCol);
        pb(0, 1.615, FZ - 0.006, 0.16, 0.032, 0.022, eyeCol);
      } else {
        // classic: bright crisp eyes + friendly smile
        roundEye(-0.115, 1.775, 0.088, 0.115, eyeCol);
        roundEye(0.115, 1.775, 0.088, 0.115, eyeCol);
        pb(-0.137, 1.80, FZ - 0.02, 0.026, 0.03, 0.012, '#ffffff');
        pb(0.093, 1.80, FZ - 0.02, 0.026, 0.03, 0.012, '#ffffff');
        drawSmile(false);
      }
    }

    /* ---------------- EYEWEAR ---------------- */
    var EZ = -0.262;
    if (fid === 'shades') {
      pb(0, 1.775, EZ, 0.46, 0.115, 0.035, eyeCol);
      pb(-0.12, 1.81, EZ - 0.02, 0.10, 0.022, 0.012, 'rgba(255,255,255,.55)');
      pb(-0.245, 1.78, -0.14, 0.03, 0.035, 0.22, '#2a3140');
      pb(0.245, 1.78, -0.14, 0.03, 0.035, 0.22, '#2a3140');
    } else if (fid === 'visor') {
      pb(0, 1.775, EZ, 0.47, 0.13, 0.035, '#0b1d25');
      pb(0, 1.775, EZ - 0.022, 0.40, 0.06, 0.02, eyeCol, 2);
      pb(-0.12, 1.795, EZ - 0.034, 0.14, 0.014, 0.01, '#ffffff', 2);
      pb(-0.245, 1.78, -0.14, 0.03, 0.035, 0.22, '#0b1d25');
      pb(0.245, 1.78, -0.14, 0.03, 0.035, 0.22, '#0b1d25');
    } else if (fid === 'cyber') {
      var fr = faceIt.frame || '#1e2530';
      pb(0, 1.775, EZ, 0.50, 0.16, 0.035, fr);
      [-0.115, 0.115].forEach(function (gx) {
        pb(gx, 1.775, EZ - 0.024, 0.155, 0.10, 0.02, '#0b1d25');
        pb(gx, 1.775, EZ - 0.036, 0.115, 0.065, 0.015, eyeCol, 2);
        pb(gx - 0.03, 1.80, EZ - 0.044, 0.04, 0.018, 0.01, '#ffffff', 2);
      });
      pb(0, 1.775, EZ - 0.024, 0.05, 0.04, 0.025, fr);
      pb(-0.255, 1.78, -0.14, 0.03, 0.05, 0.24, fr);
      pb(0.255, 1.78, -0.14, 0.03, 0.05, 0.24, fr);
      pb(0.17, 1.82, -0.14, 0.03, 0.14, 0.03, eyeCol, 1);
    } else if (fid === 'star') {
      [-0.115, 0.115].forEach(function (gx) {
        pb(gx, 1.775, EZ, 0.125, 0.035, 0.03, eyeCol, 2);
        pb(gx, 1.775, EZ, 0.035, 0.125, 0.03, eyeCol, 2);
        pb(gx, 1.775, EZ - 0.016, 0.05, 0.05, 0.02, '#ffffff', 2);
      });
      pb(0, 1.78, EZ, 0.06, 0.028, 0.03, eyeCol);
      pb(-0.245, 1.78, -0.14, 0.03, 0.03, 0.22, eyeCol, 1);
      pb(0.245, 1.78, -0.14, 0.03, 0.03, 0.22, eyeCol, 1);
    } else if (fid === 'mask') {
      pb(0, 1.565, EZ, 0.42, 0.21, 0.05, faceIt.color || '#2b3444');
      pb(0, 1.60, EZ - 0.03, 0.30, 0.035, 0.02, faceIt.glow || '#00e5ff', 1);
      pb(-0.115, 1.52, EZ - 0.03, 0.10, 0.07, 0.03, faceIt.glow || '#00e5ff', 2);
      pb(0.115, 1.52, EZ - 0.03, 0.10, 0.07, 0.03, faceIt.glow || '#00e5ff', 2);
      pb(-0.225, 1.60, -0.14, 0.03, 0.045, 0.24, faceIt.color || '#2b3444');
      pb(0.225, 1.60, -0.14, 0.03, 0.045, 0.24, faceIt.color || '#2b3444');
    }

    /* ---------------- HEAD GEAR (anchored to head top 1.92 / front -0.25) ---------------- */
    var hid = headIt.id || 'none';
    if (hid === 'cap') {
      var cc = headIt.color || '#e6283f';
      pb(0, 1.895, 0, 0.56, 0.16, 0.52, cc);
      pb(0, 1.83, -0.31, 0.50, 0.05, 0.16, mixHex(cc, '#000000', 0.26));
      pb(0, 1.815, 0.00, 0.57, 0.035, 0.53, mixHex(cc, '#000000', 0.22));
      pb(0, 1.985, 0, 0.10, 0.035, 0.10, mixHex(cc, '#ffffff', 0.35));
    } else if (hid === 'beanie') {
      var bnc = headIt.color || '#2f6df6';
      pb(0, 1.91, 0, 0.555, 0.21, 0.515, bnc);
      pb(0, 1.815, 0, 0.57, 0.09, 0.53, mixHex(bnc, '#000000', 0.24));
      pb(0, 2.035, 0, 0.16, 0.09, 0.16, mixHex(bnc, '#ffffff', 0.22));
    } else if (hid === 'headset') {
      var hc = headIt.color || '#1e2530', hg = headIt.glow || '#00e5ff';
      pb(0, 1.955, 0, 0.44, 0.06, 0.10, hc);
      pb(-0.265, 1.775, 0, 0.075, 0.20, 0.24, hc);
      pb(0.265, 1.775, 0, 0.075, 0.20, 0.24, hc);
      pb(-0.30, 1.775, -0.02, 0.035, 0.09, 0.12, hg, 1);
      pb(0.30, 1.775, -0.02, 0.035, 0.09, 0.12, hg, 1);
      pb(0.19, 1.63, -0.25, 0.06, 0.05, 0.05, hg, 1);
      pb(0.235, 1.63, -0.12, 0.04, 0.04, 0.22, hc);
    } else if (hid === 'goggles') {
      pb(0, 1.90, 0, 0.54, 0.06, 0.52, '#222833');
      [-0.125, 0.125].forEach(function (gx) {
        pb(gx, 1.805, -0.265, 0.20, 0.17, 0.05, headIt.color || '#ffc93c');
        pb(gx, 1.805, -0.29, 0.15, 0.12, 0.025, headIt.glass || '#ffd35a', 1);
        pb(gx - 0.035, 1.84, -0.305, 0.035, 0.03, 0.01, '#ffffff', 1);
      });
      pb(0, 1.805, -0.28, 0.06, 0.05, 0.03, '#222833');
    } else if (hid === 'crown' || owner) {
      var crc = '#ffd34d', gem = '#ff3b5c';
      pb(0, 1.965, 0, 0.50, 0.09, 0.48, crc, 1);
      pb(0, 1.995, 0, 0.48, 0.035, 0.44, mixHex(crc, '#ffffff', 0.35), 1);
      [-0.18, 0, 0.18].forEach(function (sx, i) {
        pb(sx, 2.065, 0, 0.10, 0.15, 0.10, crc, 1);
        pb(sx, 2.15, 0, 0.055, 0.05, 0.055, i === 1 ? gem : '#fff6c8', 2);
        pb(sx, 2.065, -0.25, 0.10, 0.10, 0.04, crc, 1);
      });
      pb(0, 2.02, -0.245, 0.11, 0.11, 0.045, gem, 2);
      pb(-0.14, 2.02, -0.245, 0.055, 0.055, 0.04, '#7df9ff', 2);
      pb(0.14, 2.02, -0.245, 0.055, 0.055, 0.04, '#7df9ff', 2);
    } else if (hid === 'helmet') {
      var hlc = headIt.color || '#3b4a63', hlg = headIt.glow || '#00e5ff';
      pb(0, 1.93, 0, 0.60, 0.22, 0.56, hlc);
      pb(0, 1.81, 0, 0.61, 0.07, 0.57, mixHex(hlc, '#000000', 0.25));
      pb(0, 1.84, -0.265, 0.55, 0.05, 0.14, mixHex(hlc, '#000000', 0.35));
      pb(0, 1.865, -0.30, 0.38, 0.06, 0.03, hlg, 1);
      pb(0, 2.055, 0, 0.12, 0.06, 0.46, hlg, 1);
      pb(-0.30, 1.74, 0, 0.07, 0.20, 0.32, hlc);
      pb(0.30, 1.74, 0, 0.07, 0.20, 0.32, hlc);
    } else if (hid === 'headband') {
      var hbc = headIt.color || '#e6283f';
      pb(0, 1.83, 0, 0.545, 0.085, 0.515, hbc);
      pb(0, 1.83, -0.262, 0.30, 0.06, 0.02, mixHex(hbc, '#ffffff', 0.35));
      var fl2 = Math.sin(time * 6) * 0.05 + Math.sin(walk) * 0.04 * moving;
      pb(-0.05 + fl2 * 0.5, 1.775, 0.31, 0.07, 0.05, 0.24, hbc);
      pb(-0.11 + fl2, 1.715, 0.44, 0.07, 0.05, 0.20, mixHex(hbc, '#000000', 0.2));
    } else if (hid === 'bunny') {
      var bnc2 = headIt.color || '#f4f7fb', bin = headIt.inner || '#ff8fb1';
      var earTw = Math.sin(time * 2.4 + 1) * 0.05;
      [-1, 1].forEach(function (sgn) {
        var eR = Geo.mul3(R, Geo.rotZ3(-sgn * (0.12 + earTw)));
        Geo.pushBoxR(arr, eR, tx, ty, tz, sgn * 0.15 * S, 2.20 * S + bob * S, 0, 0.13 * S, 0.50 * S, 0.10 * S, col(bnc2, 0), FLAT, 0.9);
        Geo.pushBoxR(arr, eR, tx, ty, tz, sgn * 0.15 * S, 2.19 * S + bob * S, -0.05 * S, 0.065 * S, 0.38 * S, 0.03 * S, col(bin, 0), FLAT, 0.9);
      });
      pb(0, 1.935, 0, 0.36, 0.06, 0.36, bnc2);
    } else if (hid === 'cat') {
      var ctc = headIt.color || '#2b3340', cin = headIt.inner || '#ff7aa2';
      [-1, 1].forEach(function (sgn) {
        pb(sgn * 0.20, 1.99, 0, 0.17, 0.14, 0.14, ctc);
        pb(sgn * 0.185, 2.075, 0, 0.085, 0.10, 0.09, ctc);
        pb(sgn * 0.20, 1.995, -0.075, 0.10, 0.09, 0.03, cin);
      });
      pb(-0.27, 1.635, -0.25, 0.08, 0.02, 0.02, '#ffffff');
      pb(0.27, 1.635, -0.25, 0.08, 0.02, 0.02, '#ffffff');
    } else if (hid === 'halo') {
      var hl = headIt.color || '#ffe066', hlg2 = headIt.glow || '#fff3b0';
      var hover = Math.sin(time * 2.2) * 0.035;
      var hy = 2.13 + hover;
      pb(0, hy, 0, 0.54, 0.055, 0.12, hl, 2);
      pb(0, hy, -0.23, 0.54, 0.055, 0.12, hl, 2);
      pb(0, hy, 0.23, 0.54, 0.055, 0.12, hl, 2);
      pb(-0.28, hy, 0, 0.12, 0.055, 0.34, hl, 2);
      pb(0.28, hy, 0, 0.12, 0.055, 0.34, hl, 2);
      pb(0, hy + 0.05, 0, 0.34, 0.02, 0.28, hlg2, 2);
    } else if (hid === 'horns') {
      var hnc = headIt.color || '#e6283f', hng = headIt.glow || '#ff6b80';
      [-1, 1].forEach(function (sgn) {
        var hnR = Geo.mul3(R, Geo.rotZ3(-sgn * 0.32));
        Geo.pushBoxR(arr, hnR, tx, ty, tz, sgn * 0.20 * S, 2.02 * S + bob * S, 0, 0.10 * S, 0.24 * S, 0.10 * S, col(hnc, 1), FLAT, 0.9);
        var hnR2 = Geo.mul3(R, Geo.rotZ3(-sgn * 0.72));
        Geo.pushBoxR(arr, hnR2, tx, ty, tz, sgn * 0.27 * S, 2.17 * S + bob * S, 0, 0.07 * S, 0.16 * S, 0.07 * S, col(hng, 2), FLAT, 0.9);
      });
    }
    if (boss && !owner) {
      pb(-0.22, 2.07, 0, 0.09, 0.30, 0.09, '#ffd34d', 1);
      pb(0.22, 2.07, 0, 0.09, 0.30, 0.09, '#ffd34d', 1);
      pb(-0.115, 1.775, FZ - 0.006, 0.10, 0.07, 0.03, '#ffe45c', 2);
      pb(0.115, 1.775, FZ - 0.006, 0.10, 0.07, 0.03, '#ffe45c', 2);
    }
    if (emote) {
      // floating emote sparks above the head so the emote reads even at a distance
      var ecol = emote === 'taunt' ? '#ff7a3d' : (emote === 'dance' ? '#ff6fd0' : (emote === 'v' ? '#7df6ff' : '#ffe066'));
      for (var ei = 0; ei < 3; ei++) {
        var ea = et * 5.2 + ei * 2.094;
        var ey2 = 2.2 + 0.12 * Math.sin(et * 6 + ei * 1.7);
        Geo.pushBoxR(arr, R, tx, ty, tz, Math.cos(ea) * 0.34 * S, ey2 * S, Math.sin(ea) * 0.34 * S, 0.09 * S, 0.09 * S, 0.09 * S, col(ecol, 2), FLAT, 0.9);
      }
    }
    if (owner) {
      // 👑 OWNER special look: orbiting gold crown sparks
      var owT = time * 1.8;
      for (var oi = 0; oi < 3; oi++) {
        var oa = owT + oi * 2.094;
        Geo.pushBoxR(arr, R, tx, ty, tz, Math.cos(oa) * 0.5 * S, 2.2 * S + Math.sin(owT * 2 + oi) * 0.05 * S, Math.sin(oa) * 0.5 * S, 0.10 * S, 0.10 * S, 0.10 * S, col('#ffe066', 2), FLAT, 0.9);
      }
    }

    /* ---------------- WEAPON held by the right hand (match pose) ---------------- */
    if (holding) {
      var handY = 1.40 - 0.70 * Math.cos(armR) + bob;
      var handZ = -0.70 * Math.sin(armR);
      var gx = 0.45, gy = handY + 0.02, gz = handZ;
      var gd = o.gunDark || '#202733', gl = o.gunLt || '#3d4654';
      pb(gx, gy, gz - 0.30, 0.09, 0.12, 0.62, gd);
      pb(gx, gy + 0.075, gz - 0.36, 0.05, 0.045, 0.34, gl);
      pb(gx, gy, gz - 0.65, 0.055, 0.055, 0.16, gd);
      pb(gx, gy, gz - 0.75, 0.085, 0.085, 0.06, trim, 1);
      pb(gx, gy - 0.12, gz - 0.24, 0.06, 0.16, 0.09, gl);
      pb(gx, gy - 0.02, gz + 0.02, 0.065, 0.10, 0.20, gd);
      pb(gx - 0.045, gy + 0.02, gz - 0.34, 0.02, 0.03, 0.24, gl, 1);
    }
  };

  RA.Avatar3D = A3;
})(window.RA);
