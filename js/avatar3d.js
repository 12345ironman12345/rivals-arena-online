/* RIVALS ARENA — v14.0 shared 3D avatar renderer (js/avatar3d.js)
   v14.0 — R6 locomotion rig rewrite: distance-synced stride phase (A3.cycleRate), floor-hugging bounce, counter-swinging arms
   with folding sprint elbows, forward run-lean shear, rise/apex/fall jump poses driven by vy, touchdown cushion (A3.landAmount).
   v9.0 — shared 3D avatar renderer (js/avatar3d.js)
   Clean classic R6 silhouette built for the RA.Geo vertex stream (boxes + custom lathe/patch quads):
     · smooth 28-segment lathe head (rounded top/bottom bevel, soft radial normals — no faceted seams)
     · atlas face decals curved onto the front of the head (classic / smile / serious / neon) + curved eyewear
     · v10.0 head: wider/lower drum (r 0.27, y 1.46..1.86, bevel 0.10) + big round eyes / wide classic smile
     · classic R6 proportions: torso 0.60 × 0.70 × 0.30 · arms 0.28 × 0.72 (clean sleeve, no cuff bands) · legs 0.285 × 0.68 (leg gap ≈ 0.05)
     · shoulder/hip pivots swing with stride; no shoulder caps poking above the shoulder line
     · back gear anchored strictly behind the torso plane (z ≥ 0.165) — never pierces the arms
     · aura (v13.1) = torso-tracking energy hoops + orbiting motes + a shrinking afterimage trail while moving (never on the floor alone, never crosses the face)
   Local frame: y up, feet at 0, front = -z, total height 1.92. Used by Hub, PvP/matches (fps.js pushBot)
   and the 3D avatar preview in the armory. Catalog IDs stay 100% compatible with v7/v8 data. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var A3 = RA.Avatar3D = {};
  var FLAT = 15;
  var SKIN = '#f2c69d';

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
    function pick(map, id, list) {
      if (id && typeof id === 'object') return id; // full catalog item from Core.avatarCfg()
      return (map && id && map[id]) || (list && list[0]) || { id: 'none', name: '기본' };
    }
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
     v14.0 — R6 STRIDE SYNC & LANDING CUSHION
     · cycleRate(moving) → radians of stride phase per metre travelled. The leg swing amplitude (LEG_AMP · moving^0.9)
       sets the step length (4 · LEG_LEN · sin A per full L-R cycle), so walking the phase forward by distance ÷ stride
       keeps the planted foot glued to the floor at any speed (stops the instant you stop).
     · landAmount(id, air, vy, time) → 1…0 touchdown cushion envelope per entity (o.trailId), driven by the fall speed.
     ===================================================================== */
  var LEG_AMP = 0.90, LEG_LEN = 0.70;
  function legAmpOf(m) { return LEG_AMP * Math.pow(Math.max(0, Math.min(1, m)), 0.9); }
  A3.cycleRate = function (moving) {
    var A = legAmpOf(Math.max(0.08, Math.min(1, moving || 0)));
    var stride = 4 * LEG_LEN * Math.sin(A);
    return 6.2831853 / Math.max(0.45, stride);
  };
  var LANDS = Object.create(null), LAND_KEYS = 0;
  A3.landAmount = function (id, air, vy, time) {
    if (!id) return 0;
    var L = LANDS[id];
    if (!L) {
      L = LANDS[id] = { air: !!air, vy: 0, t: -1e9, amt: 0, seen: Date.now() };
      if (++LAND_KEYS > 96) { var nw = Date.now(); for (var kk in LANDS) { if (nw - LANDS[kk].seen > 8000) { delete LANDS[kk]; LAND_KEYS--; } } }
    }
    L.seen = Date.now();
    if (air) { L.air = true; if (vy < L.vy) L.vy = vy; }
    else if (L.air) {
      L.air = false;
      var hit = -L.vy; L.vy = 0;
      if (hit > 2.2) { L.t = time; L.amt = Math.max(0.35, Math.min(1, hit / 11)); }
    }
    var age = time - L.t;
    if (age < 0 || age > 0.26) return 0;
    var k2 = 1 - age / 0.26;
    return L.amt * k2 * k2;
  };

  /* =====================================================================
     v13.1 — AURA AFTERIMAGE TRAIL
     A fixed 12-slot ring buffer per entity (o.trailId). While the character walks, runs or jumps a glowing
     hoop is dropped at the body's previous world position every ~45 ms; each hoop shrinks and dims over
     0.55 s. Zero per-frame allocation: positions/times live in small typed arrays created once per entity.
     ===================================================================== */
  var TRAILS = Object.create(null), TRAIL_KEYS = 0;
  var TRAIL_N = 12, TRAIL_LIFE = 0.55, TRAIL_GAP = 0.045;
  function trailGet(id) {
    var tr = TRAILS[id];
    if (!tr) {
      var i;
      tr = TRAILS[id] = {
        h: -1, n: 0, lastT: -1, lx: 0, ly: 0, lz: 0, le: -1, seen: Date.now(),
        x: new Float32Array(TRAIL_N), y: new Float32Array(TRAIL_N), z: new Float32Array(TRAIL_N), t0: new Float32Array(TRAIL_N)
      };
      for (i = 0; i < TRAIL_N; i++) tr.t0[i] = -1e9;
      TRAIL_KEYS++;
      if (TRAIL_KEYS > 96) { // prune trails that have not been touched for 8 s
        var now = Date.now(), k;
        for (k in TRAILS) { if (now - TRAILS[k].seen > 8000) { delete TRAILS[k]; TRAIL_KEYS--; } }
      }
    }
    return tr;
  }
  function trailReset(tr, x, y, z, time) {
    for (var i = 0; i < TRAIL_N; i++) tr.t0[i] = -1e9;
    tr.h = -1; tr.n = 0; tr.lx = x; tr.ly = y; tr.lz = z; tr.le = time - 1; tr.lastT = time;
  }
  function pushW(arr, wx, wy, wz, nx, ny, nz, c, tile) {
    arr.push(wx, wy, wz, nx, ny, nz, 0.02, 0.02, c[0], c[1], c[2], c[3], tile);
  }
  function drawAuraTrail(arr, id, x, y, z, time, S, ac, ag, fast) {
    var tr = trailGet(id);
    tr.seen = Date.now();
    if (tr.lastT < 0 || time < tr.lastT || time - tr.lastT > 0.6) { trailReset(tr, x, y, z, time); return; }
    var dt = time - tr.lastT; tr.lastT = time;
    var dx = x - tr.lx, dy = y - tr.ly, dz = z - tr.lz;
    var d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 16) { trailReset(tr, x, y, z, time); return; }              // teleport / respawn — never streak across the map
    var spd = Math.sqrt(d2) / Math.max(dt, 0.001);
    tr.lx = x; tr.ly = y; tr.lz = z;
    if ((fast || spd > 0.9) && time - tr.le >= TRAIL_GAP) {
      tr.le = time;
      tr.h = (tr.h + 1) % TRAIL_N;
      tr.x[tr.h] = x; tr.y[tr.h] = y; tr.z[tr.h] = z; tr.t0[tr.h] = time;
      if (tr.n < TRAIL_N) tr.n++;
    }
    for (var i = 0; i < TRAIL_N; i++) {
      var t0 = tr.t0[i];
      if (t0 < -1e8) continue;
      var age = time - t0;
      if (age < 0 || age > TRAIL_LIFE) continue;
      var k = age / TRAIL_LIFE;                                           // 0 = fresh … 1 = gone
      var sc = (1 - 0.50 * k) * S;                                        // shrinks toward the torso
      var rIn = 0.60 * sc, rOut = (0.74 - 0.11 * k) * sc;                 // …and thins to a hairline as it fades
      var dk = Math.min(1, 0.08 + 0.60 * k);
      var cA = col(mixHex(ac, '#000000', dk), 2), cB = col(mixHex(ag, '#000000', dk), 2);
      var cx = tr.x[i], cy = tr.y[i] + (1.00 + 0.14 * k) * S, cz = tr.z[i];
      var segs = 12;
      for (var s = 0; s < segs; s++) {
        var a0 = s / segs * 6.2831853, a1 = (s + 1) / segs * 6.2831853;
        var x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1);
        var cc = (s & 1) ? cB : cA;
        pushW(arr, cx + rIn * x0, cy, cz + rIn * z0, x0, 0, z0, cc, FLAT);
        pushW(arr, cx + rOut * x0, cy, cz + rOut * z0, x0, 0, z0, cc, FLAT);
        pushW(arr, cx + rOut * x1, cy, cz + rOut * z1, x1, 0, z1, cc, FLAT);
        pushW(arr, cx + rIn * x0, cy, cz + rIn * z0, x0, 0, z0, cc, FLAT);
        pushW(arr, cx + rOut * x1, cy, cz + rOut * z1, x1, 0, z1, cc, FLAT);
        pushW(arr, cx + rIn * x1, cy, cz + rIn * z1, x1, 0, z1, cc, FLAT);
      }
    }
  }

  /* Face decal tiles added to the shared atlas in gl.js (v9.0) */
  var FACE_TILE = { classic: 16, smile: 17, serious: 18, neon: 19 };

  /* =====================================================================
     PUSH FIGURE — classic blocky R6-proportioned character
     o: { x,y,z, yaw, walk, moving, air, time, av, team:{c,lt}|null, flash, slow, burn,
          owner, boss, weapon, pitch, gunDark, gunLt, emote, emoteT }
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
    /* v14.0 — forward run-lean shear about the hip line (local y = HIPY): z -= (y - HIPY) * LN, set in the locomotion block below.
       Every emitter (pushV · pb · pbR · pbP · limb · drawArm) applies it so the whole rig tips forward together. */
    var HIPY = 0.70, LN = 0;

    /* ---- vertex emitters (same 13-float layout as RA.Geo.pushBoxR; every face is 6 vertices) ---- */
    function pushV(lx, ly, lz, nx, ny, nz, u, v, c, tile) {
      if (LN) { lz -= (ly - HIPY) * LN; nz -= ny * LN; }
      var x = lx * S, y = ly * S, z = lz * S;
      var wx = R[0] * x + R[1] * y + R[2] * z + tx;
      var wy = R[3] * x + R[4] * y + R[5] * z + ty;
      var wz = R[6] * x + R[7] * y + R[8] * z + tz;
      var nX = R[0] * nx + R[1] * ny + R[2] * nz;
      var nY = R[3] * nx + R[4] * ny + R[5] * nz;
      var nZ = R[6] * nx + R[7] * ny + R[8] * nz;
      arr.push(wx, wy, wz, nX, nY, nZ, u, v, c[0], c[1], c[2], c[3], tile);
    }

    /* box: centre, size, colour (emissive 1/2), tile, uv scale */
    var pb = function (cx, cy, cz, sx, sy, sz, hex, em, tile, uv) {
      if (LN) cz -= (cy - HIPY) * LN;
      Geo.pushBoxR(arr, R, tx, ty, tz, cx * S, cy * S, cz * S, sx * S, sy * S, sz * S, col(hex, em || 0), tile || FLAT, uv || 0.9);
    };
    var pbR = function (m, cx, cy, cz, sx, sy, sz, hex, em, tile, uv) {
      if (LN) cz -= (cy - HIPY) * LN;
      Geo.pushBoxR(arr, m || R, tx, ty, tz, cx * S, cy * S, cz * S, sx * S, sy * S, sz * S, col(hex, em || 0), tile || FLAT, uv || 0.9);
    };
    /* box rotated IN PLACE about its own centre (compensates pushBoxR rotating the centre with the matrix) */
    var pbP = function (m, px, py, pz, sx, sy, sz, hex, em, tile, uv) {
      if (LN) pz -= (py - HIPY) * LN;
      var cx2 = m[0] * px + m[3] * py + m[6] * pz;
      var cy2 = m[1] * px + m[4] * py + m[7] * pz;
      var cz2 = m[2] * px + m[5] * py + m[8] * pz;
      Geo.pushBoxR(arr, m, tx, ty, tz, cx2 * S, cy2 * S, cz2 * S, sx * S, sy * S, sz * S, col(hex, em || 0), tile || FLAT, uv || 0.9);
    };

    /* lathe shell from a ring list [{y, r, ny, nr}] (solid colour → constant tile-15 uv = clean plastic) */
    function emitRings(rings, cx, cz, segs, c, tile, uvs) {
      var u0 = uvs ? uvs[0] : 0.02, v0 = uvs ? uvs[1] : 0.02;
      for (var i = 0; i < rings.length - 1; i++) {
        var A = rings[i], B = rings[i + 1];
        for (var s = 0; s < segs; s++) {
          var a0 = s / segs * Math.PI * 2, a1 = (s + 1) / segs * Math.PI * 2;
          var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          var A0 = [cx + A.r * c0, A.y, cz + A.r * s0, A.nr * c0, A.ny, A.nr * s0];
          var B0 = [cx + B.r * c0, B.y, cz + B.r * s0, B.nr * c0, B.ny, B.nr * s0];
          var B1 = [cx + B.r * c1, B.y, cz + B.r * s1, B.nr * c1, B.ny, B.nr * s1];
          var A1 = [cx + A.r * c1, A.y, cz + A.r * s1, A.nr * c1, A.ny, A.nr * s1];
          var seq = [A0, B0, B1, A0, B1, A1];
          for (var k = 0; k < 6; k++) pushV(seq[k][0], seq[k][1], seq[k][2], seq[k][3], seq[k][4], seq[k][5], u0, v0, c, tile);
        }
      }
    }
    /* flat disc cap (fan) */
    function emitDisc(y, r, cx, cz, segs, up, c, tile) {
      var ny = up ? 1 : -1;
      for (var s = 0; s < segs; s++) {
        var a0 = s / segs * Math.PI * 2, a1 = (s + 1) / segs * Math.PI * 2;
        var P0 = [cx + r * Math.cos(a0), y, cz + r * Math.sin(a0)];
        var P1 = [cx + r * Math.cos(a1), y, cz + r * Math.sin(a1)];
        var seq = up ? [[cx, y, cz], P0, P1] : [[cx, y, cz], P1, P0];
        var v6 = [seq[0], seq[1], seq[2], seq[0], seq[2], seq[2]];
        for (var k = 0; k < 6; k++) pushV(v6[k][0], v6[k][1], v6[k][2], 0, ny, 0, 0.02, 0.02, c, tile);
      }
    }
    /* closed rounded drum (head / cap dome / beanie): base → bevel → wall → bevel → top cap */
    function emitDrum(cx, cz, yBot, yTop, rad, bevel, segs, c, tile, kb) {
      kb = kb || 4;
      var rings = [];
      var i, th;
      for (i = 0; i <= kb; i++) { th = (i / kb) * Math.PI / 2; rings.push({ y: yBot + bevel * (1 - Math.cos(th)), r: rad - bevel + bevel * Math.sin(th), ny: -Math.cos(th), nr: Math.sin(th) }); }
      rings.push({ y: yTop - bevel, r: rad, ny: 0, nr: 1 });
      for (i = 0; i <= kb; i++) { th = (i / kb) * Math.PI / 2; rings.push({ y: yTop - bevel + bevel * Math.sin(th), r: rad - bevel + bevel * Math.cos(th), ny: Math.sin(th), nr: Math.cos(th) }); }
      emitRings(rings, cx, cz, segs, c, tile);
      emitDisc(yBot, rad - bevel, cx, cz, segs, false, c, tile);
      emitDisc(yTop, rad - bevel, cx, cz, segs, true, c, tile);
    }
    /* open band ring hugging the head (beanie cuff / headband / goggles strap / crown base) */
    function emitBand(cx, cz, y0, y1, rad, segs, c, tile) {
      emitRings([{ y: y0, r: rad, ny: 0, nr: 1 }, { y: y1, r: rad, ny: 0, nr: 1 }], cx, cz, segs, c, tile);
      emitDisc(y0, rad, cx, cz, segs, false, c, tile);
      emitDisc(y1, rad, cx, cz, segs, true, c, tile);
    }
    /* open dome (cap / helmet crown) sitting on a band */
    function emitDome(cx, cz, y0, rad, yTop, segs, c, tile) {
      var rings = [{ y: y0, r: rad * 0.96, ny: 0, nr: 1 }, { y: y0 + (yTop - y0) * 0.35, r: rad, ny: 0, nr: 1 }];
      var h = yTop - (y0 + (yTop - y0) * 0.35);
      var kb = 4;
      for (var i = 1; i <= kb; i++) {
        var th = (i / kb) * Math.PI / 2;
        rings.push({ y: y0 + (yTop - y0) * 0.35 + h * Math.sin(th), r: rad * Math.cos(th), ny: Math.sin(th), nr: Math.cos(th) });
      }
      emitRings(rings, cx, cz, segs, c, tile);
    }
    /* curved patch on the head cylinder front (face decal / visor / mask). φ measured with -π/2 = front. */
    function emitPatch(phiC, halfPhi, yTop, yBot, rad, cols, rows, c, tile, u0, v0, u1, v1, segsCap) {
      for (var ci = 0; ci < cols; ci++) {
        for (var ri = 0; ri < rows; ri++) {
          var ua = ci / cols, ub = (ci + 1) / cols, va = ri / rows, vb = (ri + 1) / rows;
          var pA = phiC - halfPhi + 2 * halfPhi * ua, pB = phiC - halfPhi + 2 * halfPhi * ub;
          var yA = yTop - (yTop - yBot) * va, yB = yTop - (yTop - yBot) * vb;
          var cA = Math.cos(pA), sA = Math.sin(pA), cB = Math.cos(pB), sB = Math.sin(pB);
          var TL = [rad * cA, yA, rad * sA, cA, 0, sA];
          var TR = [rad * cB, yA, rad * sB, cB, 0, sB];
          var BR = [rad * cB, yB, rad * sB, cB, 0, sB];
          var BL = [rad * cA, yB, rad * sA, cA, 0, sA];
          var uA = u0 + (u1 - u0) * ua, uB = u0 + (u1 - u0) * ub, vT = v0 + (v1 - v0) * va, vB2 = v0 + (v1 - v0) * vb;
          var seq = [[TL, uA, vT], [TR, uB, vT], [BR, uB, vB2], [TL, uA, vT], [BR, uB, vB2], [BL, uA, vB2]];
          for (var k = 0; k < 6; k++) {
            var p = seq[k][0];
            pushV(p[0], p[1], p[2], p[3], p[4], p[5], seq[k][1], seq[k][2], c, tile);
          }
        }
      }
    }
    /* flat ground ring (aura) — lies on the floor, normal +y */
    function emitGroundRing(rIn, rOut, y, segs, hexA, hexB) {
      var cA = col(hexA, 2), cB = col(hexB || hexA, 2);
      for (var s = 0; s < segs; s++) {
        var a0 = s / segs * Math.PI * 2, a1 = (s + 1) / segs * Math.PI * 2;
        var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var P = [
          [rIn * c0, y, rIn * s0], [rOut * c0, y, rOut * s0], [rOut * c1, y, rOut * s1],
          [rIn * c0, y, rIn * s0], [rOut * c1, y, rOut * s1], [rIn * c1, y, rIn * s1]
        ];
        var cc = (hexB && (s % 2)) ? cB : cA;
        for (var k = 0; k < 6; k++) pushV(P[k][0], P[k][1], P[k][2], 0, 1, 0, 0.02, 0.02, cc, FLAT);
      }
    }

    var moving = Math.max(0, Math.min(1, o.moving == null ? 0 : o.moving));
    var walk = o.walk || 0;
    var time = o.time || 0;
    var air = !!o.air;
    var vy = o.vy || 0;
    /* v14.0 — R6 LOCOMOTION RIG (walk · run · idle · jump · land)
         · `walk` is a STRIDE PHASE fed by the distance actually travelled (js/hub.js · js/fps.js call A3.cycleRate) → planted feet stop sliding
         · swing amplitude follows `moving` (0 idle … 1 sprint); arms counter-swing the opposite leg
         · body dips at the stride split and lifts through the pass (measured from the swing angle) — rhythmic, never floats
         · run: elbows fold into a sprint pump, arms open a touch, torso leans forward (shear `LN`)
         · air: rise (lead arm punched up) / apex (wide V) / fall (both arms braced high, legs split), blended by o.vy
         · o.land (1 → 0 over ~0.26 s) or automatic per-entity tracking: knee-cushion squash + arm flare on touchdown */
    var mv = moving;
    var legA = LEG_AMP * Math.pow(mv, 0.9);
    var armA = 0.86 * Math.pow(mv, 0.9);
    var run = Math.max(0, Math.min(1, (mv - 0.55) / 0.45));       // 0 = walk … 1 = full sprint
    var wsin = Math.sin(walk);
    var breath = Math.sin(time * 1.55);
    var idleW = 1 - mv;
    var holding = !!o.weapon;
    var pitch = Math.max(-0.8, Math.min(0.8, o.pitch || 0));
    var land = o.land != null ? Math.max(0, Math.min(1, o.land)) : (o.trailId ? A3.landAmount(o.trailId, air, vy, time) : 0);

    /* legs: two rigid R6 blocks swinging about the hip line (opposite phase) */
    var legL = wsin * legA, legR = -wsin * legA;
    var legLZ0 = -0.025 - 0.012 * run, legRZ0 = 0.025 + 0.012 * run;
    var legLZ = legLZ0, legRZ = legRZ0;
    /* arms: counter-swing (left arm back while the left leg leads); elbows fold more the faster we go */
    var armAmp = armA * (holding ? 0.55 : 1);
    var armL = -wsin * armAmp + idleW * breath * 0.024;
    var armR = holding ? (1.22 + pitch * 0.5) : (wsin * armAmp + idleW * breath * 0.024);
    var armLZ0 = (holding ? -0.08 : -0.05) - 0.03 * idleW - 0.13 * run;
    var armRZ0 = (holding ? 0.08 : 0.05) + 0.03 * idleW + 0.13 * run;
    var armLZ = armLZ0, armRZ = armRZ0;
    var elbL = 0.12 + 0.80 * run + 0.05 * idleW * (1 + breath);
    var elbR = holding ? (0.10 + 0.20 * run) : (0.12 + 0.80 * run + 0.05 * idleW * (1 + breath));
    var elbLZ = 0, elbRZ = 0;
    var bob = 0, lean = 0, landSq = 0;

    if (air) {
      var jr = Math.max(-1, Math.min(1, vy / 7.5));            // +1 rising fast … 0 apex … -1 falling fast
      var wUp = Math.max(0, jr), wDn = Math.max(0, -jr), wAp = 1 - Math.abs(jr);
      var k3 = function (a, b, c) { return a * wUp + b * wAp + c * wDn; };
      if (holding) {
        armL = k3(0.60, 0.42, 0.30); armLZ = k3(-0.62, -0.50, -0.42); elbL = k3(0.30, 0.24, 0.20);
      } else {
        armL = k3(0.34, 0.20, 0.12); armR = k3(0.06, 0.20, 0.12);
        armLZ = k3(-1.78, -1.98, -2.56); armRZ = k3(2.46, 1.98, 2.56);   // rise: lead arm punched high · apex: wide V · fall: both braced high
        elbL = k3(0.30, 0.16, 0.36); elbR = k3(0.14, 0.16, 0.36);
      }
      legL = k3(0.58, 0.24, 0.34); legR = k3(-0.34, -0.24, -0.06);
      legLZ = k3(-0.10, -0.20, -0.24); legRZ = k3(0.10, 0.20, 0.24);
      bob = k3(0.05, 0.035, 0.015);
      lean = k3(0.05, 0.02, -0.04);
      land = 0;                                               // the landing cushion only applies on the ground
    } else {
      if (land > 0) {
        /* touchdown cushion: legs scissor apart + arms flare out while the upper body sinks a touch (landSq) */
        legL += 0.55 * land; legR -= 0.55 * land;
        legLZ -= 0.10 * land; legRZ += 0.10 * land;
        if (!holding) { armLZ -= 0.45 * land; armRZ += 0.45 * land; elbL += 0.25 * land; elbR += 0.25 * land; }
        landSq = 0.085 * land;
      }
      /* floor-hugging bob: lower the body by exactly what the swing lifted the lowest shoe corner, so the stance foot
         always touches the floor (no hovering, no sinking) and the body dips rhythmically at the stride split */
      var cL = Math.cos(legL), sL = Math.sin(legL), cR = Math.cos(legR), sR = Math.sin(legR);
      var low = Math.min(-0.70 * cL + 0.20 * sL, -0.70 * cL - 0.16 * sL, -0.70 * cR + 0.20 * sR, -0.70 * cR - 0.16 * sR) + 0.70;
      bob = -Math.max(0, Math.min(0.18, low)) + idleW * (0.004 + 0.004 * breath);
      /* forward run-lean shear about the hip line */
      lean = 0.15 * run * run + 0.014 * idleW * Math.max(0, breath) + 0.04 * land;
    }
    LN = lean;
    var bobLeg = bob;                 // legs keep the floor-hugging bounce (planted feet); torso/head/arms also absorb landSq
    bob -= landSq;
    /* v12.0 — RENEWED EMOTES: shoulder/hip-pivot 2-axis rotations + elbow bends + eased body bounce.
       Every emote blends in/out with an envelope so there is no pop, and the poses stay clear of the torso/head:
         👋 wave   — right arm raised out & up, forearm waves side-to-side, gentle bounce
         💃 dance  — upbeat side-to-side groove, alternating arm pumps, knee lifts + little hops
         ✌️ v      — both arms thrown up in a V, double victory pumps + hop
         🔥 taunt  — forward lean, both arms "come on!" pulls, knee bounce */
    var emote = o.emote || '';
    var et = o.emoteT != null ? o.emoteT : time;
    var EM_DUR = 3.0;
    var emEnv = emote ? Math.max(0, Math.min(1, et / 0.20, (EM_DUR - et) / 0.22)) : 0;
    if (emEnv > 0) {
      var eA = armL, eB = armR, eAZ = 0, eBZ = 0, eLA = 0.05, eLB = 0.05, eLAZ = 0, eLBZ = 0;
      var eLL = legL, eLR = legR, eLLZ = 0, eLRZ = 0, hop = 0;
      if (emote === 'wave') {
        var wv = Math.sin(et * 9.5);
        eB = 0.26; eBZ = 2.46 + wv * 0.08; eLB = 0.16; eLBZ = wv * 0.42;      // raised right arm + forearm wave
        eA = 0.10; eAZ = -0.20; eLA = 0.18; eLAZ = -0.05;                      // left arm relaxed a touch out
        eLL = -0.06; eLR = 0.08;
        hop = Math.abs(Math.sin(et * 4.8)) * 0.055;
      } else if (emote === 'dance') {
        var dp = et * 7.2, sw = Math.sin(dp), sw2 = Math.sin(dp * 0.5);
        eA = 0.42 + sw * 0.30; eAZ = -(1.25 - sw * 0.78); eLA = 0.92 + sw * 0.50; eLAZ = 0.22 * sw;
        eB = 0.42 - sw * 0.30; eBZ = (1.25 + sw * 0.78); eLB = 0.92 - sw * 0.50; eLBZ = 0.22 * sw;
        eLL = Math.max(0, sw) * 0.52 + 0.06; eLR = Math.max(0, -sw) * 0.52 + 0.06;
        eLLZ = 0.16 * sw2; eLRZ = 0.16 * sw2;
        hop = Math.pow(Math.abs(Math.sin(dp)), 1.15) * 0.15;
      } else if (emote === 'v') {
        var vp = Math.abs(Math.sin(et * 4.6));
        eA = 0.16; eAZ = -(2.42 + vp * 0.10); eLA = 0.16 + vp * 0.14; eLAZ = -0.06;
        eB = 0.16; eBZ = (2.42 + vp * 0.10); eLB = 0.16 + vp * 0.14; eLBZ = 0.06;
        eLL = 0.08 + vp * 0.06; eLR = 0.08 + vp * 0.06;
        hop = vp * 0.14;
      } else if (emote === 'taunt') {
        var tp = et * 8.4, sw3 = Math.sin(tp);
        eA = 1.05 + sw3 * 0.50; eAZ = -0.28 - sw3 * 0.12; eLA = 1.28 + sw3 * 0.42; eLAZ = -0.15;
        eB = 1.05 - sw3 * 0.50; eBZ = 0.28 - sw3 * 0.12; eLB = 1.28 - sw3 * 0.42; eLBZ = 0.15;
        eLL = 0.14 + Math.max(0, sw3) * 0.34; eLR = 0.14 + Math.max(0, -sw3) * 0.34;
        hop = Math.abs(sw3) * 0.07;
      }
      armL += (eA - armL) * emEnv; armR += (eB - armR) * emEnv;
      armLZ = armLZ0 + (eAZ - armLZ0) * emEnv; armRZ = armRZ0 + (eBZ - armRZ0) * emEnv;
      elbL = 0.05 + (eLA - 0.05) * emEnv; elbR = 0.05 + (eLB - 0.05) * emEnv;
      elbLZ = eLAZ * emEnv; elbRZ = eLBZ * emEnv;
      legL += (eLL - legL) * emEnv; legR += (eLR - legR) * emEnv;
      legLZ = legLZ0 + (eLLZ - legLZ0) * emEnv; legRZ = legRZ0 + (eLRZ - legRZ0) * emEnv;
      ty += hop * emEnv;
    }

    function rotvM(M, x, y, z) { return [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z]; }
    /* v12.0 — TRUE pivot rotation: pushBoxR rotates the centre by R too, so re-centre C' = C - P + Mᵀ·P
       such that R0·M·C' == R0·(P + M·(C-P)) — a box part now orbits its shoulder / hip / elbow pivot correctly. */
    function pivotCenter(M, C, P) {
      var Mt = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
      var mp = rotvM(Mt, P[0], P[1], P[2]);
      return [C[0] - P[0] + mp[0], C[1] - P[1] + mp[1], C[2] - P[2] + mp[2]];
    }
    /* rotating limb (legs) around a hip pivot — X pitch + optional Z side swing */
    /* v14.0 — apply the lean shear / bounce to a part that is pushed with rotation matrix m (world y = (m · c).y):
       the offset is computed in body space and mapped back through mᵀ, so limbs & arms ride the torso lean exactly. */
    function leanC(m, c, bb) {
      if (LN) {
        // body-space z shift → pre-rotation offset mᵀ·(0,0,d) = (m[6], m[7], m[8])·d
        if (m) { var dL = -((m[3] * c[0] + m[4] * c[1] + m[5] * c[2]) - HIPY) * LN; c[0] += m[6] * dL; c[1] += m[7] * dL; c[2] += m[8] * dL; }
        else c[2] -= (c[1] - HIPY) * LN;
      }
      if (bb) {
        // body-space y lift → pre-rotation offset mᵀ·(0,bb,0) = (m[3], m[4], m[5])·bb
        if (m) { c[0] += m[3] * bb; c[1] += m[4] * bb; c[2] += m[5] * bb; }
        else c[1] += bb;
      }
      return c;
    }
    function limb(R0, cx, cy, cz, sx, sy, sz, hex, ang, pivotY, em, tile, uv, angZ) {
      var RR = R0, C = [cx, cy, cz], ML = null;
      if (ang || angZ) {
        ML = Geo.mul3(Geo.rotZ3(angZ || 0), Geo.rotX3(ang || 0));
        RR = Geo.mul3(R0, ML);
        C = pivotCenter(ML, C, [cx, pivotY, 0]);
      }
      leanC(ML, C, bobLeg);
      Geo.pushBoxR(arr, RR, tx, ty, tz, C[0] * S, C[1] * S, C[2] * S, sx * S, sy * S, sz * S, col(hex, em || 0), tile || FLAT, uv || 0.9);
    }
    /* v12.0 — two-segment R6 arm: shoulder pivot (X pitch + Z abduction) + elbow pivot (X bend + Z wave) */
    var armX2 = 0.465, armPivotY = 1.37;
    /* forearm / hand: rigid shoulder rotation (m1) then elbow bend (m2e) about the rest-pose elbow E0.
       World = R·[ E(world elbow after shoulder) + M2·(p - E0) ] + t → pushBoxR(R·M2, t, C') with
       C' = C - E0 + M2ᵀ·E_world (keeps forearm & hand attached to the sleeve at every angle). */
    function elbowCenter(M, C, E0, Ew) {
      var Mt = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
      var mp = rotvM(Mt, Ew[0], Ew[1], Ew[2]);
      return [C[0] - E0[0] + mp[0], C[1] - E0[1] + mp[1], C[2] - E0[2] + mp[2]];
    }
    function drawArm(sgn, angX, angZ, elbowX, elbowZ) {
      // angZ / elbowZ are already signed in body space (+Z = swing toward +X); no extra sgn here
      var m1 = Geo.mul3(Geo.rotZ3(angZ), Geo.rotX3(angX));
      var R1 = Geo.mul3(R, m1);
      var shX = sgn * armX2;
      var sh = [shX, armPivotY, 0];
      var c1 = pivotCenter(m1, [shX, 1.075, 0], sh);
      leanC(m1, c1, bob);
      Geo.pushBoxR(arr, R1, tx, ty, tz, c1[0] * S, c1[1] * S, c1[2] * S, 0.282 * S, 0.64 * S, 0.30 * S, col(sleeve, 0), FLAT, 0.9);
      // elbow joint: rest-pose E0 rotated with the upper arm
      var E0 = [shX, 0.76, 0];
      var e0 = rotvM(m1, 0, E0[1] - armPivotY, 0);
      var E = [sh[0] + e0[0], sh[1] + e0[1], e0[2]];
      var m2 = Geo.mul3(m1, Geo.mul3(Geo.rotZ3(elbowZ || 0), Geo.rotX3(elbowX || 0)));
      var R2 = Geo.mul3(R, m2);
      var c2 = elbowCenter(m2, [shX, 0.715, 0], E0, E);
      leanC(m2, c2, bob);
      Geo.pushBoxR(arr, R2, tx, ty, tz, c2[0] * S, c2[1] * S, c2[2] * S, 0.265 * S, 0.115 * S, 0.285 * S, col(sleeve, 0), FLAT, 0.9);
      var c3 = elbowCenter(m2, [shX, 0.64, 0], E0, E);
      leanC(m2, c3, bob);
      Geo.pushBoxR(arr, R2, tx, ty, tz, c3[0] * S, c3[1] * S, c3[2] * S, 0.25 * S, 0.08 * S, 0.27 * S, col(skin, 0), FLAT, 0.9);
    }

    /* ---------------- AURA (v13.1 — torso-tracking energy hoops + orbiting motes + afterimage trail) ----------------
       The aura rides the BODY (waist → shoulder band, local y 0.82..1.46) instead of lying flat under the feet:
         · waist hoop + shoulder hoop: emissive energy rings circling the torso, breathing in/out and counter-wobbling
         · orbiting motes: glowing orbs circling the chest/shoulder band
         · a faint secondary floor accent that still follows the character's y (rises on jumps)
         · while walking / running / jumping: a 12-slot ring-buffer afterimage of shrinking, fading hoops behind the body */
    var auraOn = (auraIt && auraIt.id !== 'none' && !flash);
    var ac = o.slow ? '#8fe8ff' : (auraIt && auraIt.color ? auraIt.color : '#00e5ff');
    var ag = o.slow ? '#c4f0ff' : ((auraIt && auraIt.glow) || ac);
    if (auraOn) {
      var aid = auraIt.id;
      var RBC = ['#ff5cf0', '#7df9ff', '#ffe066', '#6bff9e', '#ff8a3d'];
      var isRB = (aid === 'rainbow');
      var spin = time * 1.55;
      var TAU2 = Math.PI * 2;
      var wid = aid === 'spark' ? 0.060 : (aid === 'inferno' ? 0.105 : 0.082);
      var wob = aid === 'inferno' ? 0.075 : (aid === 'frost' ? 0.018 : 0.038);
      var hseg = 26;
      /* emissive hoop around the local body axis (pushV applies the boss S scale, yaw R and world t) */
      function bodyHoop(yc, rIn, rOut, segs, hA, hB, waveA, wavePh, rot, rbMode) {
        var cA = col(hA, 2), cB = col(hB, 2);
        for (var s = 0; s < segs; s++) {
          var a0 = rot + s / segs * TAU2, a1 = rot + (s + 1) / segs * TAU2;
          var yA = yc + waveA * Math.sin(a0 * 2 + wavePh), yB = yc + waveA * Math.sin(a1 * 2 + wavePh);
          var x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1);
          var cc = (s & 1) ? cB : cA;
          if (rbMode) { var ci = (s + Math.floor(time * 2.6)) % 5; if (ci < 0) ci += 5; cc = col(RBC[ci], 2); }
          pushV(rIn * x0, yA, rIn * z0, x0, 0, z0, 0.02, 0.02, cc, FLAT);
          pushV(rOut * x0, yA, rOut * z0, x0, 0, z0, 0.02, 0.02, cc, FLAT);
          pushV(rOut * x1, yB, rOut * z1, x1, 0, z1, 0.02, 0.02, cc, FLAT);
          pushV(rIn * x0, yA, rIn * z0, x0, 0, z0, 0.02, 0.02, cc, FLAT);
          pushV(rOut * x1, yB, rOut * z1, x1, 0, z1, 0.02, 0.02, cc, FLAT);
          pushV(rIn * x1, yB, rIn * z1, x1, 0, z1, 0.02, 0.02, cc, FLAT);
        }
      }
      var breath = 1 + 0.045 * Math.sin(time * 3.0);            // breathing radius pulse
      var baseR = 0.70 * breath;                                 // clears the arms (arm outer edge ≈ 0.605)
      /* waist hoop — main ring around the lower torso */
      bodyHoop(0.92 + bob + 0.02 * Math.sin(time * 2.3), baseR, baseR + wid, hseg, ac, ag, wob, time * 1.7, spin, isRB);
      /* shoulder / chest hoop — tighter, counter-rotating and counter-wobbling */
      var r2 = 0.63 * (2 - breath);
      bodyHoop(1.30 + bob + 0.025 * Math.sin(time * 2.3 + 1.9), r2, r2 + wid * 0.8, hseg, ag, ac, wob * 0.7, -time * 1.4 + 1.2, -spin * 0.8, isRB);
      /* orbiting motes in the waist → shoulder band */
      var moteN = isRB ? 6 : (aid === 'spark' ? 7 : (aid === 'inferno' ? 5 : (aid === 'frost' ? 4 : 4)));
      for (var mi = 0; mi < moteN; mi++) {
        var ma = spin * (1.05 + mi * 0.17) + mi * (TAU2 / moteN);
        var mr = baseR + 0.075 + 0.05 * Math.sin(time * 2.4 + mi * 1.3);
        var mh = 1.14 + 0.32 * Math.sin(time * 2.1 + mi * 1.9);   // 0.82 .. 1.46
        if (aid === 'inferno') mh = 1.06 + 0.20 * Math.sin(time * 3.4 + mi * 1.9) + 0.09 * Math.sin(time * 7 + mi);
        var ms2 = (aid === 'spark' ? 0.074 : 0.060) + 0.016 * Math.sin(time * 5 + mi * 2.2);
        var mc = isRB ? RBC[mi % 5] : (mi % 2 ? ag : ac);
        pb(Math.cos(ma) * mr, mh + bob, Math.sin(ma) * mr, ms2, ms2, ms2, mc, 2, FLAT, 0.6);
      }
      /* faint secondary floor accent — still rides the character's y (goes up with jumps) */
      var gR = 0.50 + 0.02 * Math.sin(time * 2.6);
      if (isRB) {
        emitGroundRing(gR, gR + 0.07, 0.03, 24, mixHex('#ff5cf0', '#0c1420', 0.45), mixHex('#7df9ff', '#0c1420', 0.45));
      } else {
        emitGroundRing(gR, gR + 0.07, 0.03, 24, mixHex(ac, '#0c1420', 0.45), mixHex(ag, '#0c1420', 0.45));
      }
    }
    /* ---------------- AURA AFTERIMAGE TRAIL (v13.1) — per-entity 12-slot ring buffer ---------------- */
    if (auraOn && o.trailId) drawAuraTrail(arr, o.trailId, tx, ty, tz, time, S, ac, ag, (moving > 0.18) || air);

    /* ---------------- BACK GEAR — anchored strictly behind the torso back plane (z = +0.15) ---------------- */
    if (backIt && backIt.id !== 'none' && !flash) {
      var bc = backIt.color || '#3b4a63', bt = backIt.trim || '#00e5ff', bg = backIt.glow || bc;
      var sway = Math.sin(walk) * 0.045 * moving;
      if (backIt.id === 'backpack') {
        pb(0, 1.12, 0.285, 0.42, 0.50, 0.20, bc);                 // main bag: z 0.185..0.385
        pb(0, 1.22, 0.39, 0.28, 0.16, 0.04, bt);                  // front pocket trim
        pb(0, 0.96, 0.385, 0.30, 0.10, 0.05, mixHex(bc, '#000000', 0.3));
        pb(0, 1.39, 0.285, 0.30, 0.05, 0.16, mixHex(bc, '#ffffff', 0.15)); // top handle
        pb(-0.20, 1.30, 0.168, 0.06, 0.34, 0.03, mixHex(bc, '#000000', 0.25));  // straps flat on the back
        pb(0.20, 1.30, 0.168, 0.06, 0.34, 0.03, mixHex(bc, '#000000', 0.25));
      } else if (backIt.id === 'cape') {
        pb(0, 1.385, 0.185, 0.50, 0.06, 0.05, bt);                // collar bar
        pb(sway, 1.13, 0.205, 0.54, 0.46, 0.04, bc);              // upper cape z 0.185..0.225
        pb(sway * 1.4, 0.72, 0.235, 0.60, 0.38, 0.04, bc);
        pb(sway * 1.8, 0.475, 0.26, 0.66, 0.14, 0.05, bt);        // hem
        pb(sway * 1.8, 0.43, 0.26, 0.68, 0.04, 0.055, mixHex(bt, '#ffffff', 0.4));
      } else if (backIt.id === 'katana') {
        var kR = Geo.mul3(R, Geo.rotZ3(0.5));
        pbP(kR, 0, 1.14 + bob, 0.305, 0.07, 0.90, 0.07, bc, 0);
        pbP(kR, 0, 1.63 + bob, 0.305, 0.10, 0.12, 0.10, bt, 1);
        pbP(kR, 0, 1.75 + bob, 0.305, 0.06, 0.20, 0.06, bg, 2);
        pb(-0.16, 1.34, 0.170, 0.30, 0.05, 0.04, mixHex(bc, '#ffffff', 0.2));
      } else if (backIt.id === 'shield') {
        var sR = Geo.mul3(R, Geo.rotZ3(Math.PI / 4));
        pbP(sR, 0, 1.10 + bob, 0.29, 0.52, 0.52, 0.06, bc, 0);
        pbP(sR, 0, 1.10 + bob, 0.325, 0.34, 0.34, 0.04, bt, 1);
        pb(0, 1.10 + bob, 0.35, 0.12, 0.12, 0.03, '#ffffff', 1);
      } else if (backIt.id === 'wings') {
        var flap = Math.sin(time * 3.2) * 0.06 * (moving > 0.1 || air ? 1 : 0.35);
        [-1, 1].forEach(function (sgn) {
          var wA = Geo.mul3(R, Geo.rotZ3(-sgn * (0.22 + flap * 0.6)));
          pbP(wA, sgn * 0.40, 1.33 + bob, 0.268, 0.20, 0.60, 0.05, bg, 2);
          var wB = Geo.mul3(R, Geo.rotZ3(-sgn * (0.48 + flap)));
          pbP(wB, sgn * 0.60, 1.44 + bob, 0.268, 0.20, 0.54, 0.05, bc, 2);
          var wC = Geo.mul3(R, Geo.rotZ3(-sgn * (0.78 + flap * 1.3)));
          pbP(wC, sgn * 0.80, 1.52 + bob, 0.268, 0.17, 0.42, 0.05, bg, 2);
          var wD = Geo.mul3(R, Geo.rotZ3(-sgn * (0.10 + flap * 0.5)));
          pbP(wD, sgn * 0.50, 0.99 + bob, 0.268, 0.30, 0.24, 0.05, bg, 1);
        });
      } else if (backIt.id === 'jetpack') {
        [-1, 1].forEach(function (sgn) {
          pb(sgn * 0.16, 1.13, 0.30, 0.17, 0.48, 0.17, bc);       // z 0.215..0.385
          pb(sgn * 0.16, 1.39, 0.30, 0.19, 0.07, 0.19, bt);
          pb(sgn * 0.16, 0.90, 0.30, 0.12, 0.06, 0.12, bt);
          if (o.air || moving > 0.4) {
            var fl = 0.18 + 0.12 * Math.sin(time * 18 + sgn);
            pb(sgn * 0.16, 0.79 - fl * 0.5, 0.30, 0.10, fl, 0.10, bg, 2);
            pb(sgn * 0.16, 0.75 - fl, 0.30, 0.05, fl * 0.6, 0.05, '#ffffff', 2);
          }
        });
        pb(0, 1.14, 0.23, 0.36, 0.30, 0.06, bt);                  // back plate z 0.20..0.26
      }
    }

    /* ---------------- LEGS — two clearly separated blocks (gap ≈ 0.05), hip pivot y = 0.70 ---------------- */
    var legX = 0.166, legPivot = 0.70;
    limb(R, -legX, 0.38, 0, 0.285, 0.64, 0.31, pants, legL, legPivot, 0, FLAT, 0.9, legLZ);
    limb(R, legX, 0.38, 0, 0.285, 0.64, 0.31, pants, legR, legPivot, 0, FLAT, 0.9, legRZ);
    limb(R, -legX, 0.075, -0.02, 0.295, 0.15, 0.36, shoe, legL, legPivot, 0, FLAT, 0.9, legLZ);
    limb(R, legX, 0.075, -0.02, 0.295, 0.15, 0.36, shoe, legR, legPivot, 0, FLAT, 0.9, legRZ);
    limb(R, -legX, 0.165, -0.02, 0.30, 0.035, 0.365, mixHex(shoe, '#ffffff', 0.25), legL, legPivot, 0, FLAT, 0.9, legLZ);
    limb(R, legX, 0.165, -0.02, 0.30, 0.035, 0.365, mixHex(shoe, '#ffffff', 0.25), legR, legPivot, 0, FLAT, 0.9, legRZ);
    limb(R, -legX, 0.56, 0, 0.29, 0.035, 0.315, mixHex(pants, '#ffffff', 0.18), legL, legPivot, 0, FLAT, 0.9, legLZ);
    limb(R, legX, 0.56, 0, 0.29, 0.035, 0.315, mixHex(pants, '#ffffff', 0.18), legR, legPivot, 0, FLAT, 0.9, legRZ);

    /* ---------------- TORSO (classic 2:2:1 block: 0.60 w × 0.70 h × 0.30 d, y 0.70..1.40) ---------------- */
    /* v14.0 — every torso plate rides the same bounce as the limbs/head (pb picks up `+ bob` via cy) */
    pb(0, 1.05 + bob, 0, 0.60, 0.70, 0.30, body);
    pb(0, 1.368 + bob, 0, 0.615, 0.065, 0.315, trim);                 // collar / shoulder trim
    pb(0, 1.06 + bob, -0.156, 0.045, 0.54, 0.02, trim);               // zipper stripe
    pb(0, 1.245 + bob, -0.157, 0.21, 0.13, 0.02, trim, teamC ? 1 : 0); // chest patch
    pb(0, 0.735 + bob, 0, 0.615, 0.06, 0.315, dark);                  // belt
    pb(0, 1.412 + bob, 0, 0.52, 0.028, 0.26, mixHex(body, '#ffffff', 0.22));
    pb(-0.302, 1.05 + bob, 0, 0.012, 0.58, 0.24, mixHex(body, '#000000', 0.16));
    pb(0.302, 1.05 + bob, 0, 0.012, 0.58, 0.24, mixHex(body, '#000000', 0.16));

    /* ---------------- ARMS — shoulder pivot y = 1.37, arm blocks float 0.025 off the torso ---------------- */
    var armX = 0.465, armPivot = 1.37;
    // v12.0 — sleeve / forearm / hand via shoulder+elbow pivots (identical to v10 look when angles are 0)
    drawArm(-1, armL, armLZ, elbL, elbLZ);
    drawArm(1, armR, armRZ, elbR, elbRZ);

    /* ---------------- NECK ---------------- */
    emitDrum(0, 0, 1.395 + bob, 1.48 + bob, 0.16, 0.02, 18, col(mixHex(skin, '#000000', 0.06), 0), FLAT, 2);
    /* ---------------- HEAD — smooth 28-segment lathe (y 1.46..1.90, radius 0.25, generous round bevel 0.09) ---------------- */
    var HEAD_R = 0.27, HEAD_B = 1.46, HEAD_T = 1.86, HEAD_BEV = 0.10; // v10.0 — squatter, wider R6 head (was the 'egg')
    var headYOff = bob;
    // (bob is applied to the head/headgear below by offsetting every y coordinate through hy())
    var headSkinC = col(skin, 0);
    var rings = [];
    var bi, bth;
    var kb = 4;
    for (bi = 0; bi <= kb; bi++) { bth = (bi / kb) * Math.PI / 2; rings.push({ y: HEAD_B + HEAD_BEV * (1 - Math.cos(bth)) + headYOff, r: HEAD_R - HEAD_BEV + HEAD_BEV * Math.sin(bth), ny: -Math.cos(bth), nr: Math.sin(bth) }); }
    rings.push({ y: HEAD_T - HEAD_BEV + headYOff, r: HEAD_R, ny: 0, nr: 1 });
    for (bi = 0; bi <= kb; bi++) { bth = (bi / kb) * Math.PI / 2; rings.push({ y: HEAD_T - HEAD_BEV + HEAD_BEV * Math.sin(bth) + headYOff, r: HEAD_R - HEAD_BEV + HEAD_BEV * Math.cos(bth), ny: Math.sin(bth), nr: Math.cos(bth) }); }
    emitRings(rings, 0, 0, 28, headSkinC, FLAT);
    emitDisc(HEAD_B + headYOff, HEAD_R - HEAD_BEV, 0, 0, 28, false, headSkinC, FLAT);
    emitDisc(HEAD_T + headYOff, HEAD_R - HEAD_BEV, 0, 0, 28, true, headSkinC, FLAT);

    function hy(y) { return y + headYOff; }
    function headBand(y0, y1, rad, segs, c, tile) {
      emitRings([{ y: y0 + headYOff, r: rad, ny: 0, nr: 1 }, { y: y1 + headYOff, r: rad, ny: 0, nr: 1 }], 0, 0, segs || 28, c, tile || FLAT);
      if (y1 > 1.895) emitDisc(y1 + headYOff, rad, 0, 0, segs || 28, true, c, tile || FLAT); // only cap a band that crowns above the head top
    }
    function headDome(y0, rad, yTop, segs, c, tile) {
      var rr = [{ y: y0 + headYOff, r: rad * 0.97, ny: 0, nr: 1 }, { y: y0 + (yTop - y0) * 0.30 + headYOff, r: rad, ny: 0, nr: 1 }];
      var hh = yTop - (y0 + (yTop - y0) * 0.30);
      var kk = 4;
      for (var i = 1; i <= kk; i++) {
        var th = (i / kk) * Math.PI / 2;
        rr.push({ y: y0 + (yTop - y0) * 0.30 + hh * Math.sin(th) + headYOff, r: rad * Math.cos(th), ny: Math.sin(th), nr: Math.cos(th) });
      }
      emitRings(rr, 0, 0, segs || 28, c, tile || FLAT);
    }
    function headPatch(phiC, halfPhi, yTop, yBot, radOff, cols, rows, c, tile, u0, v0, u1, v1) {
      emitPatch(phiC, halfPhi, yTop + headYOff, yBot + headYOff, HEAD_R + radOff, cols, rows, c, tile, u0, v0, u1, v1);
    }

    /* ---------------- FACE — crisp vector geometry curved onto the head drum (anti-aliased, no texture aliasing) ---------------- */
    var fid = faceIt.id || 'classic';
    var eyeCol = faceIt.eyes || '#1b202b';
    var covered = (fid === 'shades' || fid === 'visor' || fid === 'cyber' || fid === 'star' || (headIt.id === 'goggles'));
    var FACE_C = -Math.PI / 2;
    var inkC = col(eyeCol, 0);

    function faceY(px) { return 1.83 - (px / 128) * 0.26; }            // canvas row → world y (head-local, no bob) — v10.0 lower on the drum
    function facePhi(px) { return FACE_C + ((px / 128) - 0.5) * 1.06; } // canvas col → angle around the drum — v10.0 wider spread
    /* ellipse cap on the drum: yLocal already includes bob */
    function fEllipse(phiC, yLocal, rxPhi, ry, radOff, segs, c) {
      segs = segs || 22;
      var rad = HEAD_R + radOff;
      var p0 = [rad * Math.cos(phiC), yLocal, rad * Math.sin(phiC), Math.cos(phiC), 0, Math.sin(phiC)];
      for (var i = 0; i < segs; i++) {
        var a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2;
        var f0 = phiC + rxPhi * Math.cos(a0), y0 = yLocal + ry * Math.sin(a0);
        var f1 = phiC + rxPhi * Math.cos(a1), y1 = yLocal + ry * Math.sin(a1);
        var q0 = [rad * Math.cos(f0), y0, rad * Math.sin(f0), Math.cos(f0), 0, Math.sin(f0)];
        var q1 = [rad * Math.cos(f1), y1, rad * Math.sin(f1), Math.cos(f1), 0, Math.sin(f1)];
        var seq = [p0, q0, q1, p0, q1, q1];
        for (var k = 0; k < 6; k++) pushV(seq[k][0], seq[k][1], seq[k][2], seq[k][3], seq[k][4], seq[k][5], 0.02, 0.02, c, FLAT);
      }
    }
    /* curved stroke arc (canvas-style centre / radius / angles, +y down) wrapped onto the drum front */
    function fArc(cxPx, cyPx, rPx, a0, a1, wPx, c) {
      var segs = 14, rad = HEAD_R + 0.006;
      var cphi = facePhi(cxPx), cy = faceY(cyPx) + headYOff;
      var rPhi = (rPx / 128) * 0.96, rY = (rPx / 128) * 0.24;
      var hw = (wPx / 128) * 0.24 * 0.5;
      var prev = null;
      for (var i = 0; i <= segs; i++) {
        var a = a0 + (a1 - a0) * i / segs;
        var phi = cphi + rPhi * Math.cos(a);
        var wy = cy - rY * Math.sin(a);
        var tx = -rPhi * Math.sin(a) * HEAD_R, ty = -rY * Math.cos(a);
        var tl = Math.sqrt(tx * tx + ty * ty) || 1;
        var nx = -ty / tl, ny = tx / tl;
        var A = [phi + (nx * hw) / HEAD_R, wy + ny * hw];
        var B = [phi - (nx * hw) / HEAD_R, wy - ny * hw];
        if (prev) {
          var seq = [prev[0], prev[1], B, prev[0], B, A];
          for (var k = 0; k < 6; k++) {
            var v = seq[k];
            pushV(rad * Math.cos(v[0]), v[1], rad * Math.sin(v[0]), Math.cos(v[0]), 0, Math.sin(v[0]), 0.02, 0.02, c, FLAT);
          }
        }
        prev = [A, B];
      }
      fEllipse(cphi + rPhi * Math.cos(a0), cy - rY * Math.sin(a0), hw / HEAD_R, hw, 0.006, 8, c);
      fEllipse(cphi + rPhi * Math.cos(a1), cy - rY * Math.sin(a1), hw / HEAD_R, hw, 0.006, 8, c);
    }
    /* straight stroke between two canvas points wrapped onto the drum */
    function fLine(x0, y0, x1, y1, w, c) {
      var rad = HEAD_R + 0.006, hw = (w / 128) * 0.24 * 0.5;
      var p0 = facePhi(x0), q0 = faceY(y0) + headYOff, p1 = facePhi(x1), q1 = faceY(y1) + headYOff;
      var dx = (p1 - p0) * HEAD_R, dy = q1 - q0, dl = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / dl * hw, ny = dx / dl * hw;
      var A = [p0 + nx / HEAD_R, q0 + ny], B = [p0 - nx / HEAD_R, q0 - ny], C = [p1 + nx / HEAD_R, q1 + ny], D = [p1 - nx / HEAD_R, q1 - ny];
      var seq = [A, B, D, A, D, C];
      for (var k = 0; k < 6; k++) {
        var v = seq[k];
        pushV(rad * Math.cos(v[0]), v[1], rad * Math.sin(v[0]), Math.cos(v[0]), 0, Math.sin(v[0]), 0.02, 0.02, c, FLAT);
      }
      fEllipse(p0, q0, hw / HEAD_R, hw, 0.006, 8, c);
      fEllipse(p1, q1, hw / HEAD_R, hw, 0.006, 8, c);
    }
    function fGlint(phi, yLocal, sgn) {
      fEllipse(phi - 0.032 * (sgn || 1), yLocal + 0.013, 0.019, 0.0075, 0.010, 10, whiteC);
    }
    var whiteC = col('#ffffff', 2);
    if (fid === 'smile') {
      var ySm = faceY(51) + headYOff;
      fEllipse(facePhi(38), ySm, 0.153, 0.054, 0.005, 24, inkC);
      fEllipse(facePhi(90), ySm, 0.153, 0.054, 0.005, 24, inkC);
      fGlint(facePhi(38), ySm, 1); fGlint(facePhi(90), ySm, 1);
      fArc(64, 75, 34, 0.10 * Math.PI, 0.90 * Math.PI, 12, inkC);
    } else if (fid === 'serious') {
      var ySr = faceY(57) + headYOff;
      fEllipse(facePhi(38), ySr, 0.120, 0.0357, 0.005, 22, inkC);
      fEllipse(facePhi(90), ySr, 0.120, 0.0357, 0.005, 22, inkC);
      fLine(24, 36, 56, 46, 8, inkC); fLine(104, 36, 72, 46, 8, inkC);
      fLine(44, 88, 84, 88, 8, inkC);
    } else if (fid === 'neon') {
      var yNe = faceY(52) + headYOff;
      fEllipse(facePhi(38), yNe, 0.137, 0.0497, 0.005, 24, inkC);
      fEllipse(facePhi(90), yNe, 0.137, 0.0497, 0.005, 24, inkC);
      fArc(64, 76, 30, 0.12 * Math.PI, 0.88 * Math.PI, 11, inkC);
      fEllipse(facePhi(38), yNe, 0.129, 0.0448, 0.009, 24, col(eyeCol, 2));
      fEllipse(facePhi(90), yNe, 0.129, 0.0448, 0.009, 24, col(eyeCol, 2));
      fGlint(facePhi(38), yNe, 1); fGlint(facePhi(90), yNe, 1);
    } else if (fid === 'mask') {
      var yMa = faceY(55) + headYOff;
      fEllipse(facePhi(38), yMa, 0.123, 0.0476, 0.005, 24, inkC);
      fEllipse(facePhi(90), yMa, 0.123, 0.0476, 0.005, 24, inkC);
      fGlint(facePhi(38), yMa, 1); fGlint(facePhi(90), yMa, 1);
    } else if (!covered) {
      // classic — big gentle oval eyes + warm smile
      var yCl = faceY(52) + headYOff;
      fEllipse(facePhi(38), yCl, 0.142, 0.0512, 0.005, 24, inkC);
      fEllipse(facePhi(90), yCl, 0.142, 0.0512, 0.005, 24, inkC);
      fGlint(facePhi(38), yCl, 1); fGlint(facePhi(90), yCl, 1);
      fArc(64, 76, 30, 0.12 * Math.PI, 0.88 * Math.PI, 11, inkC);
    }

    /* ---------------- EYEWEAR (curved bands on the head drum) ---------------- */
    if (fid === 'shades') {
      headPatch(FACE_C, 0.68, 1.822, 1.735, 0.016, 8, 1, inkC, FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C - 0.30, 0.12, 1.812, 1.800, 0.022, 2, 1, col('#ffffff', 1), FLAT, 0.02, 0.02, 0.02, 0.02);
      pb(-0.275, 1.78, 0.03, 0.028, 0.035, 0.29, '#2a3140');
      pb(0.275, 1.78, 0.03, 0.028, 0.035, 0.29, '#2a3140');
    } else if (fid === 'visor') {
      headPatch(FACE_C, 0.74, 1.835, 1.725, 0.016, 9, 1, col('#0b1d25', 0), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C, 0.62, 1.805, 1.758, 0.024, 8, 1, col(eyeCol, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C - 0.34, 0.16, 1.797, 1.789, 0.030, 2, 1, col('#ffffff', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      pb(-0.278, 1.78, 0.03, 0.03, 0.05, 0.29, '#0b1d25');
      pb(0.278, 1.78, 0.03, 0.03, 0.05, 0.29, '#0b1d25');
    } else if (fid === 'cyber') {
      var fr = faceIt.frame || '#1e2530';
      headPatch(FACE_C, 0.74, 1.845, 1.725, 0.018, 9, 1, col(fr, 0), FLAT, 0.02, 0.02, 0.02, 0.02);
      [-1, 1].forEach(function (sgn) {
        var gx = FACE_C + sgn * 0.30;
        headPatch(gx, 0.26, 1.83, 1.745, 0.026, 3, 1, col('#0b1d25', 0), FLAT, 0.02, 0.02, 0.02, 0.02);
        headPatch(gx, 0.20, 1.812, 1.762, 0.033, 3, 1, col(eyeCol, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
        headPatch(gx - 0.10, 0.06, 1.798, 1.788, 0.039, 1, 1, col('#ffffff', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      });
      headPatch(FACE_C, 0.05, 1.82, 1.775, 0.030, 1, 1, col(fr, 0), FLAT, 0.02, 0.02, 0.02, 0.02);
      pb(-0.28, 1.78, 0.03, 0.03, 0.05, 0.29, fr);
      pb(0.28, 1.78, 0.03, 0.03, 0.05, 0.29, fr);
      pb(0.23, 1.87, -0.065, 0.03, 0.10, 0.03, eyeCol, 1);
    } else if (fid === 'star') {
      [-1, 1].forEach(function (sgn) {
        var gx = FACE_C + sgn * 0.28;
        headPatch(gx, 0.055, 1.822, 1.752, 0.018, 1, 1, col(eyeCol, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
        headPatch(gx - 0.125, 0.125, 1.794, 1.778, 0.018, 3, 1, col(eyeCol, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
        headPatch(gx, 0.03, 1.805, 1.785, 0.026, 1, 1, col('#ffffff', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      });
      pb(-0.278, 1.78, 0.03, 0.03, 0.03, 0.29, eyeCol, 1);
      pb(0.278, 1.78, 0.03, 0.03, 0.03, 0.29, eyeCol, 1);
    } else if (fid === 'mask') {
      var mc = faceIt.color || '#2b3444', mg = faceIt.glow || '#00e5ff';
      headPatch(FACE_C, 0.62, 1.735, 1.60, 0.016, 8, 2, col(mc, 0), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C, 0.46, 1.712, 1.692, 0.024, 6, 1, col(mg, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C - 0.30, 0.10, 1.678, 1.622, 0.026, 2, 1, col(mg, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C + 0.30, 0.10, 1.678, 1.622, 0.026, 2, 1, col(mg, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      pb(-0.258, 1.665, 0.055, 0.03, 0.06, 0.22, mc);
      pb(0.258, 1.665, 0.055, 0.03, 0.06, 0.22, mc);
    }

    /* ---------------- HEAD GEAR ---------------- */
    var hid = headIt.id || 'none';
    if (hid === 'cap') {
      var cc = headIt.color || '#e6283f';
      headBand(1.80, 1.84, 0.283, 28, col(mixHex(cc, '#000000', 0.2), 0));
      headDome(1.83, 0.283, 1.975, 28, col(cc, 0));
      pb(0, 1.818 + headYOff, -0.315, 0.40, 0.045, 0.17, mixHex(cc, '#000000', 0.26));   // brim
      pb(0, 1.985 + headYOff, 0, 0.09, 0.035, 0.09, mixHex(cc, '#ffffff', 0.35));           // top button
    } else if (hid === 'beanie') {
      var bnc = headIt.color || '#2f6df6';
      headBand(1.775, 1.845, 0.290, 28, col(mixHex(bnc, '#000000', 0.24), 0));
      headDome(1.84, 0.283, 1.975, 28, col(bnc, 0));
      emitDrum(0, 0, 1.955 + headYOff, 2.045 + headYOff, 0.062, 0.05, 16, col(mixHex(bnc, '#ffffff', 0.25), 0), FLAT, 2); // pom-pom
    } else if (hid === 'headset') {
      var hc = headIt.color || '#1e2530', hg = headIt.glow || '#00e5ff';
      for (var hi = -4; hi <= 4; hi++) {
        var ha = hi * 0.27;
        var hR = Geo.mul3(R, Geo.rotZ3(Math.PI / 2 - ha));
        pbP(hR, Math.sin(ha) * 0.283, 1.70 + Math.cos(ha) * 0.283 + headYOff, 0, 0.05, 0.085, 0.12, hc, 0);
      }
      pb(-0.31, 1.72 + headYOff, 0, 0.075, 0.19, 0.20, hc);   // ear cups
      pb(0.31, 1.72 + headYOff, 0, 0.075, 0.19, 0.20, hc);
      pb(-0.355, 1.72 + headYOff, 0, 0.03, 0.08, 0.10, hg, 1);
      pb(0.355, 1.72 + headYOff, 0, 0.03, 0.08, 0.10, hg, 1);
      pb(0.22, 1.63 + headYOff, -0.21, 0.055, 0.045, 0.05, hg, 1);  // mic
      pb(0.28, 1.66 + headYOff, -0.12, 0.035, 0.035, 0.24, hc);
    } else if (hid === 'goggles') {
      headBand(1.81, 1.862, 0.274, 28, col('#222833', 0));
      [-1, 1].forEach(function (sgn) {
        var gx = FACE_C + sgn * 0.30;
        headPatch(gx, 0.235, 1.850, 1.730, 0.018, 3, 1, col(headIt.color || '#ffc93c', 0), FLAT, 0.02, 0.02, 0.02, 0.02);
        headPatch(gx, 0.185, 1.830, 1.750, 0.026, 3, 1, col(headIt.glass || '#ffd35a', 1), FLAT, 0.02, 0.02, 0.02, 0.02);
        headPatch(gx - 0.09, 0.055, 1.812, 1.798, 0.032, 1, 1, col('#ffffff', 1), FLAT, 0.02, 0.02, 0.02, 0.02);
      });
      headPatch(FACE_C, 0.07, 1.812, 1.772, 0.022, 1, 1, col('#222833', 0), FLAT, 0.02, 0.02, 0.02, 0.02);
    } else if (hid === 'crown' || (owner && hid !== 'crown')) {
      var crc = '#ffd34d', gem = '#ff3b5c';
      headBand(1.868, 1.925, 0.280, 28, col(crc, 1));
      for (var ci2 = 0; ci2 < 6; ci2++) {
        var ca2 = ci2 * Math.PI / 3 + Math.PI / 6;
        var cxp = Math.cos(ca2) * 0.235, czp = Math.sin(ca2) * 0.235;
        var crR = Geo.mul3(R, Geo.rotY3(-ca2));
        pbP(crR, cxp, 2.00 + headYOff, czp, 0.10, 0.12, 0.10, crc, 1);
        pbP(crR, cxp, 2.075 + headYOff, czp, 0.055, 0.05, 0.055, ci2 % 2 ? gem : '#fff6c8', 2);
      }
      headPatch(FACE_C, 0.16, 1.915, 1.878, 0.014, 3, 1, col(gem, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C - 0.40, 0.075, 1.905, 1.888, 0.014, 2, 1, col('#7df9ff', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C + 0.40, 0.075, 1.905, 1.888, 0.014, 2, 1, col('#7df9ff', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
    }
    if (hid === 'helmet') {
      var hlc = headIt.color || '#3b4a63', hlg = headIt.glow || '#00e5ff';
      headBand(1.79, 1.85, 0.290, 28, col(mixHex(hlc, '#000000', 0.25), 0));
      headDome(1.84, 0.293, 1.985, 28, col(hlc, 0));
      pb(0, 1.855 + headYOff, -0.30, 0.40, 0.05, 0.11, mixHex(hlc, '#000000', 0.35)); // visor brim
      headPatch(FACE_C, 0.50, 1.875, 1.838, 0.030, 6, 1, col(hlg, 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      pb(0, 2.00 + headYOff, 0, 0.11, 0.05, 0.42, hlg, 1);        // top ridge
      pb(-0.325, 1.72 + headYOff, 0, 0.065, 0.20, 0.30, hlc);      // ear guards (sides of the drum)
      pb(0.325, 1.72 + headYOff, 0, 0.065, 0.20, 0.30, hlc);
    } else if (hid === 'headband') {
      var hbc = headIt.color || '#e6283f';
      headBand(1.80, 1.882, 0.274, 28, col(hbc, 0));
      headPatch(FACE_C, 0.42, 1.868, 1.812, 0.012, 5, 1, col(mixHex(hbc, '#ffffff', 0.35), 0), FLAT, 0.02, 0.02, 0.02, 0.02);
      var fl2 = Math.sin(time * 6) * 0.05 + Math.sin(walk) * 0.04 * moving;
      pb(-0.05 + fl2 * 0.5, 1.80 + headYOff, 0.30, 0.07, 0.05, 0.22, hbc);
      pb(-0.11 + fl2, 1.74 + headYOff, 0.42, 0.07, 0.05, 0.18, mixHex(hbc, '#000000', 0.2));
    } else if (hid === 'bunny') {
      var bnc2 = headIt.color || '#f4f7fb', bin = headIt.inner || '#ff8fb1';
      var earTw = Math.sin(time * 2.4 + 1) * 0.05;
      [-1, 1].forEach(function (sgn) {
        var eR = Geo.mul3(R, Geo.rotZ3(-sgn * (0.10 + earTw)));
        pbP(eR, sgn * 0.16, 2.14 + headYOff, 0, 0.135, 0.46, 0.10, bnc2, 0);
        pbP(eR, sgn * 0.16, 2.13 + headYOff, -0.056, 0.065, 0.34, 0.03, bin, 0);
      });
      pb(0, 1.925 + headYOff, 0, 0.30, 0.05, 0.30, bnc2);
    } else if (hid === 'cat') {
      var ctc = headIt.color || '#2b3340', cin = headIt.inner || '#ff7aa2';
      [-1, 1].forEach(function (sgn) {
        pb(sgn * 0.19, 1.955 + headYOff, 0, 0.17, 0.13, 0.14, ctc);
        pb(sgn * 0.18, 2.045 + headYOff, 0, 0.085, 0.10, 0.085, ctc);
        pb(sgn * 0.19, 1.965 + headYOff, -0.067, 0.10, 0.085, 0.04, cin);
      });
    } else if (hid === 'halo') {
      var hl = headIt.color || '#ffe066', hlg2 = headIt.glow || '#fff3b0';
      var hover = Math.sin(time * 2.2) * 0.03;
      var hy = 2.12 + hover + headYOff;
      for (var hk = 0; hk < 14; hk++) {
        var hf = hk / 14 * Math.PI * 2;
        var hR2 = Geo.mul3(R, Geo.rotY3(-hf));
        pbP(hR2, Math.cos(hf) * 0.285, hy, Math.sin(hf) * 0.285, 0.055, 0.045, 0.15, hl, 2);
      }
      for (var hk2 = 0; hk2 < 10; hk2++) {
        var hf2 = hk2 / 10 * Math.PI * 2;
        var hR3 = Geo.mul3(R, Geo.rotY3(-hf2));
        pbP(hR3, Math.cos(hf2) * 0.195, hy + 0.03, Math.sin(hf2) * 0.195, 0.04, 0.02, 0.09, hlg2, 2);
      }
    } else if (hid === 'horns') {
      var hnc = headIt.color || '#e6283f', hng = headIt.glow || '#ff6b80';
      [-1, 1].forEach(function (sgn) {
        var hnR = Geo.mul3(R, Geo.rotZ3(-sgn * 0.30));
        pbP(hnR, sgn * 0.195, 1.955 + headYOff, 0, 0.10, 0.15, 0.10, hnc, 1);
        var hnR2 = Geo.mul3(R, Geo.rotZ3(-sgn * 0.62));
        pbP(hnR2, sgn * 0.265, 2.06 + headYOff, 0, 0.085, 0.15, 0.085, hnc, 1);
        var hnR3 = Geo.mul3(R, Geo.rotZ3(-sgn * 0.95));
        pbP(hnR3, sgn * 0.335, 2.145 + headYOff, 0, 0.06, 0.12, 0.06, hng, 2);
      });
    }
    if (boss && !owner) {
      pb(-0.20, 2.03 + headYOff, 0, 0.09, 0.26, 0.09, '#ffd34d', 1);
      pb(0.20, 2.03 + headYOff, 0, 0.09, 0.26, 0.09, '#ffd34d', 1);
      headPatch(FACE_C - 0.175, 0.075, 1.80, 1.74, 0.012, 2, 1, col('#ffe45c', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
      headPatch(FACE_C + 0.175, 0.075, 1.80, 1.74, 0.012, 2, 1, col('#ffe45c', 2), FLAT, 0.02, 0.02, 0.02, 0.02);
    }
    if (emote) {
      // v12.0 — sparkle orbit lifted to y≈2.60 so it never touches the chubby R6 head / headgear (halo max ~2.25)
      var ecol = emote === 'taunt' ? '#ff7a3d' : (emote === 'dance' ? '#ff6fd0' : (emote === 'v' ? '#7df6ff' : '#ffe066'));
      for (var ei = 0; ei < 4; ei++) {
        var ea = et * 5.2 + ei * 1.571;
        var ey2 = 2.62 + 0.10 * Math.sin(et * 6 + ei * 1.7);
        Geo.pushBoxR(arr, R, tx, ty, tz, Math.cos(ea) * 0.42 * S, ey2 * S, Math.sin(ea) * 0.42 * S, 0.10 * S, 0.10 * S, 0.10 * S, col(ecol, 2), FLAT, 0.9);
      }
    }
    if (owner) {
      var owT = time * 1.8;
      for (var oi = 0; oi < 3; oi++) {
        var oa = owT + oi * 2.094;
        Geo.pushBoxR(arr, R, tx, ty, tz, Math.cos(oa) * 0.5 * S, (2.32 + Math.sin(owT * 2 + oi) * 0.05) * S, Math.sin(oa) * 0.5 * S, 0.10 * S, 0.10 * S, 0.10 * S, col('#ffe066', 2), FLAT, 0.9);
      }
    }

    /* ---------------- WEAPON held by the right hand (match pose) ---------------- */
    if (holding) {
      var handY = armPivot - 0.67 * Math.cos(armR) + bob;
      var handZ = -0.67 * Math.sin(armR);
      var gx = armX, gy = handY + 0.02, gz = handZ;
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
