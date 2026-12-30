/* RIVALS ARENA — v14.0 BRIGHT FESTIVAL ARENA LOBBY (js/hub.js)
   v14.0 (user: "아직 너무 허전해 / 어두워도 분위기는 밝게") — same obsidian/charcoal indoor arena, lit up:
     · brighter slate floor + white/gold/cyan court rails, plaza compass ring, brighter walls & sky/fog
     · 6 huge ice-white skylight panels under the vault + 12 soft light shafts falling to the floor
     · LED ribbon tickers wrapping all four walls, hologram spectator stands (3 tiers) flanking the ranking screen
     · 8 glass skin/weapon booths along the spawn lane, 10 mini arcade cabinets (south), 4 score kiosks (mid-field),
       champion trophy showcase (south centre), 44 pennant bunting + 10 hanging banners, 46 twinkling air motes
     · walking stride phase is advanced by distance travelled × RA.Avatar3D.cycleRate (no foot sliding)
   v12.0 RIVALS-Style Dark Indoor Arena Lobby (js/hub.js)
   Obsidian-black futuristic indoor lobby hall (84×84m, vaulted skylight ceiling ~22.5m):
     · matte black / dark charcoal large-tile marble floor + cyan/gold emissive LED guide lines
     · black steel arch trusses + glass barrel-vault skylight with cold blue-white light strips
     · dark gunmetal architectural walls, panoramic dark-glass curtain walls, dark city skyline
     · perimeter VS duel pads: 1v1 · 2v2 · 3v3 rows on the north concourse (BLUE ↔ VS ↔ RED, hologram signs)
     · giant GLOBAL RANKING digital screen on the north wall (live Supabase leaderboard)
     · glass weapon showroom cases along the west wall · 2F glass-railing balconies (east deck + south)
     · central circular fountain + golden trophy podium (v11 water-drop particles)
     · indoor 8-step mini parkour (gold/cyan pads) → 2F east balcony treasure chest (+1 🔑 once a day)
     · v12.0: 3D portal gates removed — navigation is via the bottom dock buttons (매치·무기고·아바타·랭킹·설정)
       plus a dedicated 🎯 사격장 quick button. Static glass uses the v12 gl.js translucent glass pass
       (map.glassVerts). Curved geometry is emitted as raw 13-float vertices; collision stays AABB boxes
       (map.hideBoxes + map.rawVerts). Global chat (💬) keeps working in the Hub (js/chat.js). */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Hub = RA.Hub = {};
  var $ = function (id) { return document.getElementById(id); };
  var G = null, r = null;

  var HALF = 42, WALL = 40, CEIL_EDGE = 14, CEIL_APEX = 22.5;
  var TP = Math.PI * 2, FLAT = 15;
  var SPAWN = { x: 0, z: 3.0, yaw: 0, pitch: -0.05 };
  var FC = { x: 0, z: 16.0, s: 1.5 };            // v13.0 — central fountain plaza enlarged 1.3× (trophy podium + water droplets)
  var PLAZA_R = 8.5;
  var BOARD = { x: 0, y: 10.0, z: -39.25, w: 34.0, h: 10.6 };

  /* v12.0 — VS duel pads: 3 tidy sets along the north perimeter concourse (BLUE pad ↔ VS pylon ↔ RED pad).
     1v1 · 2v2 · 3v3 side by side — visible in the very first frame from the spawn. */
  var DUEL_SETS = [
    { size: 1, x: -23, zb: -25.8, zr: -19.4 },
    { size: 2, x: 0, zb: -26.2, zr: -19.0 },
    { size: 3, x: 23, zb: -26.6, zr: -18.6 }
  ];
  var PADS_DUEL = [];
  DUEL_SETS.forEach(function (s) {
    var rad = 1.72 + s.size * 0.42;             // 1v1 2.14 · 2v2 2.56 · 3v3 2.98
    PADS_DUEL.push({ id: 'd' + s.size + 'a', team: 0, size: s.size, x: s.x, z: s.zb, rad: rad });
    PADS_DUEL.push({ id: 'd' + s.size + 'b', team: 1, size: s.size, x: s.x, z: s.zr, rad: rad });
  });
  var DUEL_ZONE = { x0: -30.5, x1: 30.5, z0: -29.2, z1: -16.2, zmid: -22.7 };

  /* glowing circular jump pads around the central fountain plaza (bounce high!) */
  var PADS = [
    { x: -5.6, z: 10.4, r: 1.45, power: 16.8, color: '#5eefff' }, { x: 5.6, z: 10.4, r: 1.45, power: 16.8, color: '#ffd34d' },
    { x: -5.6, z: 21.6, r: 1.45, power: 16.8, color: '#ffd34d' }, { x: 5.6, z: 21.6, r: 1.45, power: 16.8, color: '#5eefff' }
  ];
  /* v12.0 — indoor 8-step mini parkour on the east concourse → 2F east balcony treasure chest */
  var PARKOUR = [];
  (function () {
    for (var i = 0; i < 8; i++) {
      var t = i / 7;
      PARKOUR.push({ x: 23.5 + 8.5 * t, z: 18.5 - 12.0 * t, y: 0.55 + 0.85 * i });
    }
  })();
  var PK_TOP = { x: 36.8, z: 5.8, y: 7.54 };
  var PK_KEY = 'ra_parkour_key_v1';

  /* east viewing-deck balcony (2F) + south balcony */
  var BAL_E = { x0: 34, x1: 40, z0: -22, z1: 14, y: 7.4 };    // top surface y
  var BAL_S = { x0: -40, x1: 34, z0: 33.5, z1: 40, y: 7.4 };
  var SHOW_Z = [-31, -26.5, -22, -17.5, -2, 2.5, 7, 11.5];    // west-wall glass weapon showroom cases
  var PLANTERS = [
    { x: -24, z: 36.4, s: 1.0, seed: 3 }, { x: 24, z: 36.4, s: 1.0, seed: 5 },
    { x: -31, z: -35, s: 1.05, seed: 7 }, { x: 31, z: -35, s: 1.05, seed: 9 },
    { x: -32, z: 30, s: 0.95, seed: 11 }, { x: 31, z: 30, s: 0.95, seed: 13 }
  ];
  var BENCHES = [
    { x: -6.9, z: 16, w: 0.8, d: 2.5 }, { x: 6.9, z: 16, w: 0.8, d: 2.5 },
    { x: 0, z: 9.6, w: 2.5, d: 0.8 }, { x: 0, z: 22.4, w: 2.5, d: 0.8 }
  ];
  /* hanging banners under the truss arches (cloth animated in buildHubDyn) */
  var BANNERS = [];
  [[-19, -23.4, '#2f8bff', '#7fd6ff'], [19, -23.4, '#ff4655', '#ff9aa7'], [-19, 0, '#ffd34d', '#fff2b0'], [19, 0, '#2f8bff', '#7fd6ff'], [-19, 23.4, '#ff4655', '#ff9aa7'], [19, 23.4, '#ffd34d', '#fff2b0'],
   [-19, -11.7, '#ffd34d', '#fff2b0'], [19, -11.7, '#43e2ff', '#c4f0ff'], [-19, 11.7, '#43e2ff', '#c4f0ff'], [19, 11.7, '#ff4655', '#ff9aa7']]
    .forEach(function (b) { BANNERS.push({ x: b[0], z: b[1], yTop: 19.4, h: 4.3, w: 1.9, color: b[2], glow: b[3] }); });

  /* v13.0 — hologram weapon pedestals flanking the spawn → duel lane (3 per side, mirrored; blue left / red right) */
  var HOLO = [];
  [[8.6, -2.6, 'ar'], [13.8, -8.0, 'katana'], [19.4, -12.6, 'railgun']].forEach(function (l, i) {
    HOLO.push({ x: -l[0], z: l[1], w: l[2], side: 0, col: '#43e2ff', i: i });
    HOLO.push({ x: l[0], z: l[1], w: l[2], side: 1, col: '#ff6a7d', i: i });
  });
  /* v13.0 — e-sports lounge pods (mirrored pair beside the spawn, facing the hall centre) */
  var PODS = [{ x: -17.8, z: 3.4, m: -1, seed: 21, col: '#43e2ff' }, { x: 17.8, z: 3.4, m: 1, seed: 27, col: '#ff6a7d' }];

  var HUB = {
    active: false, map: null, inited: false, bound: false,
    pos: { x: SPAWN.x, y: 0, z: SPAWN.z }, vel: { x: 0, y: 0, z: 0 }, yaw: SPAWN.yaw, pitch: SPAWN.pitch,
    onGround: true, walk: 0, moving: 0, animMove: 0, time: 0, lastTs: 0, jumpQueued: false,
    keys: {}, stick: { id: null, ox: 0, oy: 0, dx: 0, dy: 0, active: false },
    look: { id: null, x: 0, y: 0, active: false },
    near: null, nearId: '',
    portalCdUntil: 0, portalCdId: '', padReentryId: '', padReentryUntil: 0,
    ch: null, joined: false, players: {}, lastSend: 0, lastPresence: 0, myMetaSig: '',
    lb: [], lbLoaded: false, lbErr: false,
    labels: {}, duelLabels: {}, ebubble: null, proj: { x: 0, y: 0, w: 0 },
    padCd: 0, pkCd: 0, pkFxT: 0, pkStep: 0, duel: { target: null, targetId: '', outgoing: null, invite: null, sentAt: 0, invTimer: 0 }
  };
  var tmpP = { x: 0, y: 0, w: 0 }, tmpQ = { x: 0, y: 0, w: 0 };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function r3(v) { return Math.round((Number(v) || 0) * 1000) / 1000; }
  function lerpAngle(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
  function mix(a, b, t) { return RA.Avatar3D && RA.Avatar3D.mixHex ? RA.Avatar3D.mixHex(a, b, t) : a; }
  function vaultY(x) { var t = x / WALL; return CEIL_EDGE + (CEIL_APEX - CEIL_EDGE) * (1 - t * t); }

  /* ============================================================
     v12.0 CURVED-MESH EMITTERS (13-float vertex layout: pos3 n3 uv2 rgba4 tile)
     ============================================================ */
  var geo = RA.Geo || {};
  /* v17.0 — memoise colour lookups: these run hundreds of times per frame (fountain, motes, bunting, banners). */
  var _cACache = Object.create(null), _cGlCache = Object.create(null);
  function cA(hex, em) { var k = (hex || '#ffffff') + '|' + (em || 0), c = _cACache[k]; if (!c) { c = _cACache[k] = geo.colA(hex || '#ffffff', em || 0); } return c; }
  function cGl(hex, alpha) { var k = (hex || '#ffffff') + '|' + alpha, c = _cGlCache[k]; if (!c) { var b = geo.hexRGB(hex || '#ffffff'); c = _cGlCache[k] = [b[0], b[1], b[2], alpha]; } return c; }
  function mv(A, x, y, z, nx, ny, nz, u, v, c, tile) { A.push(x, y, z, nx, ny, nz, u, v, c[0], c[1], c[2], c[3], tile); }
  function wuv(x, z, k) { return [x * k + 0.37, z * k + 0.37]; }
  function mQuad(A, p0, p1, p2, p3, c, tile, uvs) {
    var ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    var P = [p0, p1, p2, p0, p2, p3];
    var U = uvs || [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]];
    var I = [0, 1, 2, 0, 2, 3];
    for (var k = 0; k < 6; k++) { var i = I[k], p = P[k], u = U[i]; mv(A, p[0], p[1], p[2], nx, ny, nz, u[0], u[1], c, tile); }
  }
  /* flat floor quad with top-mapped UVs (uvK repeats every 1/uvK metres) */
  function fQuad(A, x0, z0, x1, z1, y, c, tile, uvK, down) {
    var ny = down ? -1 : 1;
    var P = down ? [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]] : [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
    var U = P.map(function (p) { return uvK ? wuv(p[0], p[2], uvK) : [0.37, 0.37]; });
    var seq = [P[0], P[1], P[2], P[0], P[2], P[3]];
    var uu = [U[0], U[1], U[2], U[0], U[2], U[3]];
    for (var k = 0; k < 6; k++) mv(A, seq[k][0], seq[k][1], seq[k][2], 0, ny, 0, uu[k][0], uu[k][1], c, tile);
  }
  /* flat disc (normal +y / -y) */
  function mDisc(A, cx, cz, y, r, segs, c, tile, uvK, down) {
    var ny = down ? -1 : 1;
    for (var s = 0; s < segs; s++) {
      var a0 = s / segs * TP, a1 = (s + 1) / segs * TP;
      var P0 = [cx + r * Math.cos(a0), y, cz + r * Math.sin(a0)], P1 = [cx + r * Math.cos(a1), y, cz + r * Math.sin(a1)], C0 = [cx, y, cz];
      var seq = down ? [C0, P1, P0, C0, P0, P0] : [C0, P0, P1, C0, P1, P1];
      for (var k = 0; k < 6; k++) { var p = seq[k]; var u = uvK ? wuv(p[0], p[2], uvK) : [0.37, 0.37]; mv(A, p[0], p[1], p[2], 0, ny, 0, u[0], u[1], c, tile); }
    }
  }
  /* flat ring / ring sector (normal +y) */
  function mRing(A, cx, cz, y, r0, r1, segs, c, tile, uvK, a0, a1) {
    a0 = a0 == null ? 0 : a0; a1 = a1 == null ? TP : a1;
    for (var s = 0; s < segs; s++) {
      var t0 = a0 + (a1 - a0) * s / segs, t1 = a0 + (a1 - a0) * (s + 1) / segs;
      var c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      var P0 = [cx + r0 * c0, y, cz + r0 * s0], P1 = [cx + r1 * c0, y, cz + r1 * s0], P2 = [cx + r1 * c1, y, cz + r1 * s1], P3 = [cx + r0 * c1, y, cz + r0 * s1];
      var U = [P0, P3, P2, P1].map(function (p) { return uvK ? wuv(p[0], p[2], uvK) : [0.37, 0.37]; });
      mQuad(A, P0, P3, P2, P1, c, tile, U);
    }
  }
  /* flat star on the floor (normal +y) */
  function mStar(A, cx, cz, y, rOut, rIn, points, rot, c, tile) {
    for (var i = 0; i < points * 2; i++) {
      var a0 = rot + i * Math.PI / points, a1 = rot + (i + 1) * Math.PI / points;
      var r0 = i % 2 ? rIn : rOut, r1 = (i + 1) % 2 ? rIn : rOut;
      var P0 = [cx + r0 * Math.cos(a0), y, cz + r0 * Math.sin(a0)], P1 = [cx + r1 * Math.cos(a1), y, cz + r1 * Math.sin(a1)], T0 = [cx, y, cz];
      var seq = [T0, P1, P0, T0, P0, P0];
      for (var k = 0; k < 6; k++) { var p = seq[k]; mv(A, p[0], p[1], p[2], 0, 1, 0, 0.37, 0.37, c, tile); }
    }
  }
  /* vertical tapered cylinder / cone (optional caps, optional arc) */
  function mCyl(A, cx, cz, y0, y1, r0, r1, segs, c, tile, uvK, capTop, capBot, arc0, arc1) {
    arc0 = arc0 == null ? 0 : arc0; arc1 = arc1 == null ? TP : arc1;
    var dy = y1 - y0, dr = r1 - r0, nr = dy, ny = -dr;
    var full = Math.abs((arc1 - arc0) - TP) < 1e-4;
    for (var s = 0; s < segs; s++) {
      var t0 = arc0 + (arc1 - arc0) * s / segs, t1 = arc0 + (arc1 - arc0) * (s + 1) / segs;
      var c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      var B0 = [cx + r0 * c0, y0, cz + r0 * s0], T0 = [cx + r1 * c0, y1, cz + r1 * s0], T1 = [cx + r1 * c1, y1, cz + r1 * s1], B1 = [cx + r0 * c1, y0, cz + r0 * s1];
      var nA = [nr * c0, ny, nr * s0], nB = [nr * c1, ny, nr * s1];
      var rm = (r0 + r1) * 0.5, u0 = t0 * rm * uvK, u1 = t1 * rm * uvK, v0 = y0 * uvK, v1 = y1 * uvK;
      mv(A, B0[0], B0[1], B0[2], nA[0], nA[1], nA[2], u0, v0, c, tile);
      mv(A, T0[0], T0[1], T0[2], nA[0], nA[1], nA[2], u0, v1, c, tile);
      mv(A, T1[0], T1[1], T1[2], nB[0], nB[1], nB[2], u1, v1, c, tile);
      mv(A, B0[0], B0[1], B0[2], nA[0], nA[1], nA[2], u0, v0, c, tile);
      mv(A, T1[0], T1[1], T1[2], nB[0], nB[1], nB[2], u1, v1, c, tile);
      mv(A, B1[0], B1[1], B1[2], nB[0], nB[1], nB[2], u1, v0, c, tile);
    }
    if (full) {
      if (capTop && r1 > 0.001) mDisc(A, cx, cz, y1, r1, segs, c, tile, uvK, false);
      if (capBot && r0 > 0.001) mDisc(A, cx, cz, y0, r0, segs, c, tile, uvK, true);
    }
  }
  /* uv-sphere (optionally squashed on Y) */
  function mSphere(A, cx, cy, cz, r, rings, segs, c, tile, squash, uvK) {
    uvK = uvK == null ? 0.4 : uvK;
    if (!squash) squash = 1;
    for (var i = 0; i < rings; i++) {
      var f0 = -Math.PI / 2 + Math.PI * i / rings, f1 = -Math.PI / 2 + Math.PI * (i + 1) / rings;
      var cf0 = Math.cos(f0), sf0 = Math.sin(f0), cf1 = Math.cos(f1), sf1 = Math.sin(f1);
      for (var s = 0; s < segs; s++) {
        var t0 = TP * s / segs, t1 = TP * (s + 1) / segs;
        var c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        var P00 = [cx + r * cf0 * c0, cy + r * sf0 * squash, cz + r * cf0 * s0, cf0 * c0, sf0, cf0 * s0];
        var P01 = [cx + r * cf0 * c1, cy + r * sf0 * squash, cz + r * cf0 * s1, cf0 * c1, sf0, cf0 * s1];
        var P11 = [cx + r * cf1 * c1, cy + r * sf1 * squash, cz + r * cf1 * s1, cf1 * c1, sf1, cf1 * s1];
        var P10 = [cx + r * cf1 * c0, cy + r * sf1 * squash, cz + r * cf1 * s0, cf1 * c0, sf1, cf1 * s0];
        var q = [P00, P01, P11, P00, P11, P10];
        for (var k = 0; k < 6; k++) {
          var p = q[k];
          var uu = (k === 0 || k === 3 || k === 5) ? t0 : t1;
          var vv = (k === 0 || k === 1 || k === 3) ? f0 : f1;
          mv(A, p[0], p[1], p[2], p[3], p[4], p[5], uu * uvK + 0.37, vv * uvK + 0.37, c, tile);
        }
      }
    }
  }
  /* torus arc in the plane spanned by (u, up), tube around normal n */
  function mTorus(A, ox, oy, oz, ux, uz, nx, nz, R, tube, th0, th1, segU, segV, c, tile, uvK) {
    uvK = uvK == null ? 0.3 : uvK;
    function pt(th, ph) {
      var ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
      var dx = ux * ct * cp + nx * sp, dy = st * cp, dz = uz * ct * cp + nz * sp;
      return [ox + ux * ct * R + dx * tube, oy + st * R + dy * tube, oz + uz * ct * R + dz * tube, dx, dy, dz];
    }
    for (var i = 0; i < segU; i++) {
      var t0 = th0 + (th1 - th0) * i / segU, t1 = th0 + (th1 - th0) * (i + 1) / segU;
      for (var j = 0; j < segV; j++) {
        var p0 = j / segV * TP, p1 = (j + 1) / segV * TP;
        var A0 = pt(t0, p0), B0 = pt(t0, p1), C0 = pt(t1, p1), D0 = pt(t1, p0);
        var q = [A0, B0, C0, A0, C0, D0];
        for (var k = 0; k < 6; k++) {
          var p = q[k];
          var uu = (k === 0 || k === 1 || k === 3) ? t0 : t1;
          var vv = (k === 0 || k === 3 || k === 5) ? p0 : p1;
          mv(A, p[0], p[1], p[2], p[3], p[4], p[5], uu * R * uvK + 0.37, vv * tube * uvK + 0.37, c, tile);
        }
      }
    }
  }
  /* swept box beam along an XY-plane polyline (constant z) — arches, trusses, light strips */
  function mBeamXY(A, pts, hw, hh, c, tile, z) {
    var n = pts.length, prev = null;
    for (var i = 0; i < n; i++) {
      var p = pts[i], pz = (z == null ? p[2] : z);
      var tx, ty;
      if (i === 0) { tx = pts[1][0] - pts[0][0]; ty = pts[1][1] - pts[0][1]; }
      else if (i === n - 1) { tx = pts[i][0] - pts[i - 1][0]; ty = pts[i][1] - pts[i - 1][1]; }
      else { tx = pts[i + 1][0] - pts[i - 1][0]; ty = pts[i + 1][1] - pts[i - 1][1]; }
      var l = Math.sqrt(tx * tx + ty * ty) || 1; tx /= l; ty /= l;
      var nx = ty, ny = -tx;
      var a = [p[0] + nx * hh, p[1] + ny * hh], b = [p[0] - nx * hh, p[1] - ny * hh];
      var sec = [[a[0], a[1], pz - hw], [a[0], a[1], pz + hw], [b[0], b[1], pz + hw], [b[0], b[1], pz - hw]];
      if (prev) for (var s = 0; s < 4; s++) { var s2 = (s + 1) % 4; mQuad(A, prev[s], prev[s2], sec[s2], sec[s], c, tile, null); }
      if (i === 0) mQuad(A, sec[0], sec[1], sec[2], sec[3], c, tile, null);
      if (i === n - 1) mQuad(A, sec[3], sec[2], sec[1], sec[0], c, tile, null);
      prev = sec;
    }
  }
  /* axis-aligned box pushed into a raw vertex array */
  function hb(A, cx, cy, cz, sx, sy, sz, hex, em, tile, uv) {
    geo.pushBoxR(A, null, 0, 0, 0, cx, cy, cz, sx, sy, sz, cA(hex, em), tile || FLAT, uv || 0.5);
  }
  function mkRnd(seed) { var s = (seed * 9301 + 49297) % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function buildTree(W, x, z, s, seed, planterR) {
    var rnd = mkRnd(seed * 13 + 7);
    // round planter (dark charcoal ring + cyan LED rim)
    mCyl(W, x, z, 0, 0.72, planterR, planterR * 0.94, 22, cA('#5a6d92'), 17, 0.35, true, false);
    mRing(W, x, z, 0.73, planterR - 0.16, planterR + 0.02, 22, cA('#55688c'), 17, 0.4);
    mRing(W, x, z, 0.74, planterR - 0.42, planterR - 0.30, 22, cA('#43e2ff', 1), FLAT, 0);
    mDisc(W, x, z, 0.60, planterR - 0.20, 20, cA('#38533f'), 18, 0.4);
    var trunkH = 2.0 * s + rnd() * 0.5 + 0.6;
    var bark = cA('#8d7658'), barkD = cA('#6f5b42');
    mCyl(W, x, z, 0.6, 1.0 * s + 0.6, 0.34 * s, 0.24 * s, 9, barkD, FLAT, 0.6, false, false);
    mCyl(W, x, z, 1.0 * s + 0.6, trunkH * 0.72, 0.24 * s, 0.17 * s, 9, bark, FLAT, 0.6, false, false);
    mCyl(W, x, z, trunkH * 0.72, trunkH, 0.17 * s, 0.10 * s, 9, barkD, FLAT, 0.6, false, false);
    var greens = ['#3f9e62', '#2f8d55', '#58b874', '#77cf8c'];
    for (var i = 0; i < 4; i++) {
      var ang = i / 4 * TP + rnd() * 0.7;
      var rr = (i === 0 ? 0 : 0.66 + rnd() * 0.32) * s;
      var cx = x + Math.cos(ang) * rr, cz = z + Math.sin(ang) * rr;
      var cy = trunkH + (0.45 + rnd() * 0.45) * s + (i === 0 ? 0.5 * s : 0);
      var rad = (i === 0 ? 1.12 : 0.70 + rnd() * 0.26) * s;
      mSphere(W, cx, cy, cz, rad, 5, 8, cA(greens[i % greens.length]), FLAT, 0.84, 0.5);
    }
  }

  /* ============================================================
     HUB WORLD — v12.0 dark RIVALS-style indoor arena lobby
     ============================================================ */
  function buildHubMap() {
    var W = [];   // static opaque vertices
    var Ga = [];  // translucent glass vertices (drawn with blending in a second pass)
    var B = [];   // collision boxes (invisible: hideBoxes)
    function colBox(x, z, w, d, h, y) { B.push({ x: x, z: z, w: w, d: d, h: h, y: y || 0, color: '#ffffff', tile: 15, uv: 0.5, em: 0 }); }
    var M = FLAT;
    colBox(0, 0, 86, 86, 0.2, -0.2);   // ground support

    /* ---------- 0. exterior: dark night sky ground + city skyline silhouettes ---------- */
    mDisc(W, 0, 0, -0.12, 170, 44, cA('#0a101c'), FLAT, 0.02);
    (function () {
      var cols = ['#2a4574', '#20385e', '#31548a', '#274570'];
      var lits = ['#bfefff', '#ffe066', '#ffb3c0', '#f2f8ff'];
      for (var i = 0; i < 44; i++) {
        var a = i / 44 * TP + (i % 3) * 0.03;
        var rr = 62 + (i % 4) * 11;
        var h = 20 + ((i * 53) % 34);
        var w = 8 + (i % 3) * 4;
        var bx = Math.cos(a) * rr, bz = Math.sin(a) * rr;
        hb(W, bx, h / 2 - 2, bz, w, h, w * 0.9, cols[i % 4], 0, FLAT, 0.25);
        // roof light band + window strip lights (soft glow through the dark glass walls)
        hb(W, bx, h - 2 + 0.25, bz, w * 0.72, 0.5, w * 0.62, lits[i % 4], 1, FLAT, 0.25);
        for (var k = 0; k < 3; k++) {
          hb(W, bx, h * (0.28 + k * 0.2) - 2, bz, w * 0.96, 0.62, w * 0.86, '#5f9bd8', 1, FLAT, 0.25);
        }
      }
    })();

    /* ---------- 1. floor: matte black / dark charcoal large-tile marble + tile grid + LED guide lines ---------- */
    fQuad(W, -WALL, -WALL, WALL, WALL, 0, cA('#46536f'), 16, 1 / 8);   // 8m polished dark marble tiles
    // subtle darker outer concourse border + tile boundary grid lines
    (function () {
      var gl = cA('#667ba6'), i;
      for (i = -40; i <= 40; i += 8) {
        fQuad(W, i - 0.04, -40, i + 0.04, 40, 0.004, gl, FLAT, 0);
        fQuad(W, -40, i - 0.04, 40, i + 0.04, 0.006, gl, FLAT, 0);
      }
    })();
    // perimeter concourse band (slightly lighter slate) around all four walls
    (function () {
      var c = cA('#586884'), t = 5.2;
      fQuad(W, -40, -40, 40, -40 + t, 0.008, c, 16, 1 / 6);
      fQuad(W, -40, 40 - t, 40, 40, 0.008, c, 16, 1 / 6);
      fQuad(W, -40, -40 + t, -40 + t, 40 - t, 0.008, c, 16, 1 / 6);
      fQuad(W, 40 - t, -40 + t, 40, 40 - t, 0.008, c, 16, 1 / 6);
      // thin cyan concourse edge lines
      var ln = cA('#63d4ff', 1);
      fQuad(W, -39.7, -40 + t, 39.7, -40 + t + 0.12, 0.012, ln, FLAT, 0);
      fQuad(W, -39.7, 40 - t - 0.12, 39.7, 40 - t, 0.012, ln, FLAT, 0);
      fQuad(W, -40 + t, -40 + t, -40 + t + 0.12, 40 - t, 0.012, ln, FLAT, 0);
      fQuad(W, 40 - t - 0.12, -40 + t, 40 - t, 40 - t, 0.012, ln, FLAT, 0);
    })();

    // ---- spawn pad (0, SPAWN.z) ----
    mDisc(W, SPAWN.x, SPAWN.z, 0.016, 2.2, 28, cA('#4a5878'), 16, 1 / 6);
    mRing(W, SPAWN.x, SPAWN.z, 0.02, 1.86, 2.06, 28, cA('#43e2ff', 1), FLAT, 0);
    mRing(W, SPAWN.x, SPAWN.z, 0.024, 1.30, 1.40, 24, cA('#ffd34d', 2), FLAT, 0);
    // spawn forward chevrons (pointing north toward the duel concourse)
    [0, 1, 2].forEach(function (k) {
      var zz = SPAWN.z - 0.9 - k * 0.62, w = 0.62 + k * 0.08;
      hb(W, 0, 0.03, zz - 0.16, w, 0.02, 0.16, '#43e2ff', 2, FLAT, 0.3);
      hb(W, -w / 2 + 0.10, 0.03, zz, 0.20, 0.02, 0.20, '#43e2ff', 2, FLAT, 0.3);
      hb(W, w / 2 - 0.10, 0.03, zz, 0.20, 0.02, 0.20, '#43e2ff', 2, FLAT, 0.3);
    });

    // ---- central fountain plaza (FC) ----
    mDisc(W, FC.x, FC.z, 0.014, PLAZA_R, 56, cA('#4c5a76'), 16, 1 / 6);
    mRing(W, FC.x, FC.z, 0.02, PLAZA_R - 0.30, PLAZA_R, 56, cA('#3c4456'), 17, 0.4);
    mRing(W, FC.x, FC.z, 0.024, PLAZA_R - 0.34, PLAZA_R - 0.16, 56, cA('#37d2ff', 1), FLAT, 0);
    mRing(W, FC.x, FC.z, 0.028, 5.35, 5.52, 44, cA('#e8f4ff', 1), FLAT, 0);
    mStar(W, FC.x, FC.z, 0.032, 5.25, 4.25, 12, 0, cA('#57678c'), FLAT);
    mRing(W, FC.x, FC.z, 0.036, 3.32, 3.52, 40, cA('#ffd34d', 2), FLAT, 0);
    mRing(W, FC.x, FC.z, 0.040, 2.72, 2.86, 36, cA('#7fe4ff', 1), FLAT, 0);

    // ---- central golden trophy podium (scaled FC.s) ----
    (function () {
      var s = FC.s, x = FC.x, z = FC.z;
      mCyl(W, x, z, 0.02, 0.18 * s, 1.95 * s, 1.95 * s, 34, cA('#4a5878'), 16, 0.3, true, false);
      mCyl(W, x, z, 0.18 * s, 0.34 * s, 1.35 * s, 1.35 * s, 30, cA('#3a4254'), 17, 0.35, true, false);
      mCyl(W, x, z, 0.34 * s, 0.58 * s, 0.78 * s, 0.74 * s, 26, cA('#3b4966'), 16, 0.4, true, false);
      mRing(W, x, z, 0.59 * s, 0.50 * s, 0.66 * s, 26, cA('#ffd34d', 2), FLAT, 0);
      mCyl(W, x, z, 0.58 * s, 0.78 * s, 0.34 * s, 0.28 * s, 18, cA('#e8ab1e'), 17, 0.5, true, false);
      mCyl(W, x, z, 0.78 * s, 1.18 * s, 0.08 * s, 0.08 * s, 12, cA('#ffd34d', 1), FLAT, 0.6, false, false);
      mCyl(W, x, z, 1.18 * s, 1.76 * s, 0.14 * s, 0.53 * s, 22, cA('#ffd34d', 2), FLAT, 0.6, false, true);
      mRing(W, x, z, 1.765 * s, 0.46 * s, 0.55 * s, 22, cA('#fff3b0', 2), FLAT, 0);
      mSphere(W, x, 1.92 * s, z, 0.15 * s, 4, 10, cA('#fff6c8', 2), FLAT, 1);
      // water basin rim
      mRing(W, x, z, 0.30, 2.42 * s, 2.66 * s, 36, cA('#3f5580'), 17, 0.3);
      mRing(W, x, z, 0.31, 2.62 * s, 2.70 * s, 36, cA('#4fd8ff', 1), FLAT, 0);
      // v13.0 — multi-tier light rings: water-level cyan halo, gold trophy collar rings and a floating halo
      mRing(W, x, z, 0.335, 2.06 * s, 2.24 * s, 36, cA('#7fe4ff', 1), FLAT, 0);
      mRing(W, x, z, 0.62 * s, 1.50 * s, 1.60 * s, 30, cA('#9fe9ff', 2), FLAT, 0);
      mRing(W, x, z, 0.99 * s, 1.06 * s, 1.14 * s, 26, cA('#ffd34d', 1), FLAT, 0);
      mRing(W, x, z, 1.36 * s, 0.78 * s, 0.85 * s, 22, cA('#ffe9a8', 2), FLAT, 0);
      mRing(W, x, z, 0.36, 2.78 * s, 2.84 * s, 40, cA('#3fa8e0', 1), FLAT, 0);
      [1.02, 1.42, 1.82].forEach(function (hh, hi) {
        mTorus(W, x, hh * s, z, 1, 0, 0, 1, (0.74 - hi * 0.09) * s, 0.035 * s, 0, TP, 26, 5, cA(hi % 2 ? '#ffd34d' : '#7fe4ff', 2), FLAT, 0.4);
      });
      colBox(FC.x, FC.z, 3.1 * s, 3.1 * s, 0.18 * s, 0);
      colBox(FC.x, FC.z, 2.4 * s, 2.4 * s, 0.34 * s, 0);
      colBox(FC.x, FC.z, 1.1 * s, 1.1 * s, 0.6 * s, 0.34 * s);
      colBox(FC.x, FC.z, 0.56 * s, 0.56 * s, 1.0 * s, 0.78 * s);
    })();

    /* ---------- 2. VS duel concourse (north) : floor lanes, neon borders, pads, VS pylons, holo emitters ---------- */
    (function () {
      var Z = DUEL_ZONE;
      // blue (wall side) and red (room side) lane panels
      fQuad(W, Z.x0, Z.z0, Z.x1, Z.zmid, 0.012, cA('#14243f'), 16, 1 / 6);
      fQuad(W, Z.x0, Z.zmid, Z.x1, Z.z1, 0.012, cA('#3a1622'), 16, 1 / 6);
      // neon borders
      var bl = cA('#2f9bff', 1), rd = cA('#ff3d55', 1), wt = cA('#dcecff', 2);
      fQuad(W, Z.x0, Z.z0, Z.x1, Z.z0 + 0.18, 0.018, bl, FLAT, 0);
      fQuad(W, Z.x0, Z.zmid - 0.09, Z.x1, Z.zmid + 0.09, 0.018, wt, FLAT, 0);
      fQuad(W, Z.x0, Z.z1 - 0.18, Z.x1, Z.z1, 0.018, rd, FLAT, 0);
      fQuad(W, Z.x0, Z.z0, Z.x0 + 0.18, Z.zmid, 0.018, bl, FLAT, 0);
      fQuad(W, Z.x1 - 0.18, Z.z0, Z.x1, Z.zmid, 0.018, bl, FLAT, 0);
      fQuad(W, Z.x0, Z.zmid, Z.x0 + 0.18, Z.z1, 0.018, rd, FLAT, 0);
      fQuad(W, Z.x1 - 0.18, Z.zmid, Z.x1, Z.z1, 0.018, rd, FLAT, 0);
    })();
    PADS_DUEL.forEach(function (p) {
      var blue = p.team === 0;
      var padC = blue ? '#2f9bff' : '#ff3d55';
      var padLt = blue ? '#8fd6ff' : '#ff9aa7';
      var R = p.rad;
      mDisc(W, p.x, p.z, 0.022, R + 0.16, 34, cA(blue ? '#16233d' : '#3a1622'), 16, 1 / 6);
      mRing(W, p.x, p.z, 0.03, R - 0.16, R + 0.12, 34, cA(padC, 2), FLAT, 0);
      mRing(W, p.x, p.z, 0.036, R - 0.72, R - 0.56, 28, cA(padLt, 2), FLAT, 0);
      mDisc(W, p.x, p.z, 0.04, 0.42, 18, cA(padLt, 2), FLAT, 0);
      // low walkable collision base
      colBox(p.x, p.z, R * 1.9, R * 1.9, 0.06, 0);
      // team light post at the outer side of the pad (blue on left, red on right)
      var sx = p.x + (blue ? -(R + 0.85) : (R + 0.85));
      mCyl(W, sx, p.z, 0, 2.9, 0.085, 0.06, 8, cA('#39465c'), FLAT, 0.5, false, false);
      mSphere(W, sx, 3.02, p.z, 0.16, 4, 8, cA(padLt, 2), FLAT, 1);
      hb(W, sx, 2.35, p.z, 0.08, 0.62, 0.52, padC, 2, FLAT, 0.4);
      colBox(sx, p.z, 0.30, 0.30, 2.4, 0);
    });
    // VS pylons + holo projector beams between each pair
    DUEL_SETS.forEach(function (s) {
      var zm = (s.zb + s.zr) / 2;
      mCyl(W, s.x, zm, 0, 0.22, 0.86, 0.78, 18, cA('#3d4d6c'), 17, 0.4, true, false);
      mCyl(W, s.x, zm, 0.22, 2.5, 0.34, 0.26, 12, cA('#3b4557'), 17, 0.5, false, false);
      mCyl(W, s.x, zm, 2.5, 2.86, 0.26, 0.50, 14, cA('#2c3a58'), 17, 0.5, true, false);
      // glowing VS slab + gold/cyan halo
      hb(W, s.x, 3.38, zm, 1.16, 0.78, 0.22, '#0c1322', 0, FLAT, 0.4);
      hb(W, s.x, 3.38, zm - 0.115, 0.98, 0.62, 0.06, '#ffd34d', 2, FLAT, 0.4);
      mRing(W, s.x, zm, 4.05, 0.58, 0.72, 20, cA('#7fe4ff', 2), FLAT, 0);
      mCyl(W, s.x, zm, 3.8, 4.05, 0.05, 0.04, 6, cA('#39465c'), FLAT, 0.5, false, false);
      // holo emitter disc on top (the DOM hologram sign floats above this)
      mCyl(W, s.x, zm, 4.06, 4.16, 0.30, 0.24, 12, cA('#3d4d6c'), FLAT, 0.5, true, false);
      mRing(W, s.x, zm, 4.17, 0.12, 0.24, 12, cA('#7fe4ff', 2), FLAT, 0);
      colBox(s.x, zm, 0.85, 0.85, 3.6, 0);
    });

    // ---- LED guide lines connecting spawn / plaza / duel concourse / showroom / parkour ----
    (function () {
      var cy = cA('#7fe8ff', 2), cy1 = cA('#4fd2ff', 1), gd = cA('#ffd34d', 2);
      // centre guide: spawn → arena emblem edge (v13.0: the emblem + race rails take over north of it)
      fQuad(W, -0.22, -1.35, 0.22, SPAWN.z - 1.4, 0.028, cy, FLAT, 0);
      function Z0_d() { return DUEL_ZONE.z1; }
      // horizontal guide across the duel concourse front edge + side branches
      fQuad(W, DUEL_ZONE.x0, DUEL_ZONE.z1 + 0.35, DUEL_ZONE.x1, DUEL_ZONE.z1 + 0.57, 0.028, cy, FLAT, 0);
      fQuad(W, -23 - 0.11, DUEL_ZONE.z1 + 0.57, -23 + 0.11, DUEL_ZONE.z1 - 2.4, 0.028, cy, FLAT, 0);
      fQuad(W, 23 - 0.11, DUEL_ZONE.z1 + 0.57, 23 + 0.11, DUEL_ZONE.z1 - 2.4, 0.028, cy, FLAT, 0);
      // plaza → west showroom wall (double gold line)
      fQuad(W, -WALL + 1.6, FC.z - 0.5, -PLAZA_R - 0.2, FC.z - 0.30, 0.028, gd, FLAT, 0);
      fQuad(W, -WALL + 1.6, FC.z + 0.30, -PLAZA_R - 0.2, FC.z + 0.50, 0.028, gd, FLAT, 0);
      // plaza → east parkour steps (cyan line)
      fQuad(W, PLAZA_R + 0.2, FC.z - 0.11, 22.6, FC.z + 0.11, 0.028, cy1, FLAT, 0);
      // plaza → south balcony edge
      fQuad(W, -0.11, FC.z + PLAZA_R + 0.2, 0.11, 32.9, 0.028, cy1, FLAT, 0);
    })();

    /* ---------- 3. walls, pilasters, dark-glass curtain wall, cornice ---------- */
    function WP(side, u, y, d) {
      if (side === 'north') return [u, y, -WALL + d];
      if (side === 'south') return [u, y, WALL - d];
      if (side === 'west') return [-WALL + d, y, u];
      return [WALL - d, y, u];
    }
    function wallQuad(A, side, u0, u1, y0, y1, d, c, tile, uvK) {
      var p0 = WP(side, u0, y0, d), p1 = WP(side, u1, y0, d), p2 = WP(side, u1, y1, d), p3 = WP(side, u0, y1, d);
      var k = uvK || 0.3;
      mQuad(A, p0, p1, p2, p3, c, tile, [[u0 * k + 0.37, y0 * k + 0.37], [u1 * k + 0.37, y0 * k + 0.37], [u1 * k + 0.37, y1 * k + 0.37], [u0 * k + 0.37, y1 * k + 0.37]]);
    }
    function wallBox(A, side, u, y, d, wu, hy, wd, hex, em, tile, uvK) {
      var p = WP(side, u, y, d);
      if (side === 'north' || side === 'south') hb(A, p[0], y, p[2], wu, hy, wd, hex, em, tile, uvK);
      else hb(A, p[0], y, p[2], wd, hy, wu, hex, em, tile, uvK);
    }
    ['north', 'south', 'west', 'east'].forEach(function (side) {
      // lower dark gunmetal panel band 0..4.6
      wallQuad(W, side, -WALL, WALL, 0, 4.6, 0.02, cA('#414e6c'), 17, 0.30);
      // baseboard + cyan/gold accent trim
      wallBox(W, side, 0, 0.30, 0.12, 2 * WALL, 0.60, 0.24, '#1f2939', 0, FLAT, 0.4);
      wallBox(W, side, 0, 4.60, 0.14, 2 * WALL, 0.22, 0.22, '#43e2ff', 2, FLAT, 0.3);
      wallBox(W, side, 0, 4.92, 0.10, 2 * WALL, 0.10, 0.16, '#ffd34d', 1, FLAT, 0.3);
      // upper dark-glass curtain wall 4.6..13.3 (translucent glass pass)
      var gcol = cGl('#86c4ff', 0.11);
      wallQuad(Ga, side, -WALL, WALL, 4.6, 13.3, 0.03, gcol, FLAT, 0.2);
      // vertical steel mullions every 4m + horizontal transom
      for (var u = -WALL; u <= WALL; u += 4) {
        wallBox(W, side, u, 8.95, 0.16, 0.18, 8.7, 0.26, '#0d1119', 0, FLAT, 0.4);
      }
      wallBox(W, side, 0, 9.0, 0.16, 2 * WALL, 0.20, 0.28, '#0d1119', 0, FLAT, 0.4);
      // cornice beam + gold strip
      wallBox(W, side, 0, 13.62, 0.22, 2 * WALL, 0.72, 0.50, '#2c3950', 0, FLAT, 0.4);
      wallBox(W, side, 0, 13.20, 0.18, 2 * WALL, 0.10, 0.26, '#ffd34d', 1, FLAT, 0.3);
      // structural pilasters every 8m
      for (var u2 = -WALL; u2 <= WALL; u2 += 8) {
        wallBox(W, side, u2, 6.7, 0.26, 0.95, 13.4, 0.52, '#5e7196', 0, 16, 0.35);
        wallBox(W, side, u2, 0.25, 0.32, 1.15, 0.5, 0.64, '#1f2939', 0, FLAT, 0.4);
        wallBox(W, side, u2 - 0.40, 6.7, 0.53, 0.08, 12.6, 0.06, '#43e2ff', 1, FLAT, 0.3);
      }
      // gable infill above cornice up to the curved vault (north/south walls only)
      if (side === 'north' || side === 'south') {
        for (var gx = -WALL; gx < WALL; gx += 4) {
          var y0 = 14.0, yA = vaultY(gx), yB = vaultY(gx + 4);
          var g0 = WP(side, gx, y0, 0.02), g1 = WP(side, gx + 4, y0, 0.02), g2 = WP(side, gx + 4, yB, 0.02), g3 = WP(side, gx, yA, 0.02);
          mQuad(W, g0, g1, g2, g3, cA('#364564'), 17, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        }
      }
    });
    // perimeter collision walls (2m thick just outside the inner face)
    colBox(0, -41, 86, 2.2, 30, 0);
    colBox(0, 41, 86, 2.2, 30, 0);
    colBox(-41, 0, 2.2, 86, 30, 0);
    colBox(41, 0, 2.2, 86, 30, 0);

    /* ---------- 4. vaulted glass skylight ceiling + black steel arch trusses + cold LED strips ---------- */
    (function () {
      // glass barrel vault (v12 translucent pass) across X, running along Z
      var NX = 16, NZ = 12, ix, iz;
      for (ix = 0; ix < NX; ix++) {
        var x0 = -WALL + (2 * WALL) * ix / NX, x1 = -WALL + (2 * WALL) * (ix + 1) / NX;
        var yy0 = vaultY(x0), yy1 = vaultY(x1);
        var col0 = (ix % 4 === 0) ? cGl('#6f9fd6', 0.26) : cGl('#274a78', 0.30);
        for (iz = 0; iz < NZ; iz++) {
          var z0 = -WALL + (2 * WALL) * iz / NZ, z1 = -WALL + (2 * WALL) * (iz + 1) / NZ;
          mQuad(Ga, [x0, yy0, z0], [x0, yy0, z1], [x1, yy1, z1], [x1, yy1, z0], col0, FLAT, [[0.37, 0.37], [0.37, 0.47], [0.47, 0.47], [0.47, 0.37]]);
        }
      }
      // 7 black-steel arch trusses with inner chord + zigzag web + cold light strip
      var trussZ = [-35, -23.4, -11.7, 0, 11.7, 23.4, 35];
      var ptsMain = [], ptsInner = [];
      for (ix = 0; ix <= 20; ix++) {
        var xx = -WALL + 2 * WALL * ix / 20;
        ptsMain.push([xx, vaultY(xx) - 0.42]);
        ptsInner.push([xx, vaultY(xx) - 1.62]);
      }
      var cSteel = cA('#0c0f16'), cSteel2 = cA('#3a4a66'), cWeb = cA('#1b2536'), cLamp = cA('#cfe4ff', 2);
      trussZ.forEach(function (tz) {
        mBeamXY(W, ptsMain, 0.30, 0.36, cSteel, FLAT, tz);
        mBeamXY(W, ptsInner, 0.15, 0.17, cSteel2, FLAT, tz);
        mBeamXY(W, ptsInner, 0.06, 0.06, cLamp, FLAT, tz - 0.19);   // cold blue-white arch light
        for (var i = 0; i < 20; i++) {
          var a = (i % 2 === 0) ? ptsMain[i] : ptsInner[i];
          var b = (i % 2 === 0) ? ptsInner[i + 1] : ptsMain[i + 1];
          mBeamXY(W, [[a[0], a[1]], [b[0], b[1]]], 0.085, 0.085, cWeb, FLAT, tz);
        }
      });
      // longitudinal purlins (dark) + ridge beam
      for (var px = -30; px <= 30; px += 10) {
        var pyy = vaultY(px) - 0.34;
        hb(W, px, pyy, 0, px === 0 ? 0.52 : 0.26, px === 0 ? 0.46 : 0.30, 80.6, px === 0 ? '#0b0e14' : '#1a2231', 0, FLAT, 0.3);
      }
      hb(W, 0, vaultY(0) - 0.80, 0, 0.16, 0.12, 80.2, '#9fd0ff', 1, FLAT, 0.3);
      // thin white skylight grid ribs (arch ribs at intermediate Z) + longitudinal mullions
      [-29.2, -17.5, -5.85, 5.85, 17.5, 29.2].forEach(function (rz) {
        mBeamXY(W, ptsMain.map(function (p) { return [p[0], p[1] + 0.28]; }), 0.10, 0.11, cA('#b9cbe4'), FLAT, rz);
      });
      for (var mx = -35; mx <= 35; mx += 5) {
        if (mx % 10 === 0) continue;
        hb(W, mx, vaultY(mx) - 0.42, 0, 0.12, 0.12, 80.2, '#40506a', 0, FLAT, 0.3);
      }
      // linear cold LED light strips along Z (bright ceiling bands)
      [-30, -18, -6, 6, 18, 30].forEach(function (lx) {
        var ly = vaultY(lx) - 0.95;
        hb(W, lx, ly + 0.12, 0, 0.72, 0.16, 80.2, '#0d1119', 0, FLAT, 0.3);
        hb(W, lx, ly, 0, 0.46, 0.08, 79.6, '#dcebff', 2, FLAT, 0.3);
      });
      // halo ring lights: over the fountain and over the duel concourse
      mRing(W, FC.x, FC.z, 15.6, 6.2, 6.62, 44, cA('#a6dcff', 2), FLAT, 0);
      mRing(W, FC.x, FC.z, 16.2, 4.0, 4.18, 36, cA('#ffd34d', 2), FLAT, 0);
      mRing(W, 0, DUEL_ZONE.zmid, 14.4, 8.4, 8.8, 48, cA('#e8f4ff', 2), FLAT, 0);
      mRing(W, 0, DUEL_ZONE.zmid, 15.0, 5.6, 5.74, 36, cA('#ffd34d', 2), FLAT, 0);
      // suspension cables
      [[-6.4, FC.z], [6.4, FC.z], [FC.x, FC.z - 6.4], [FC.x, FC.z + 6.4], [-8.6, DUEL_ZONE.zmid], [8.6, DUEL_ZONE.zmid], [0, DUEL_ZONE.zmid - 8.6], [0, DUEL_ZONE.zmid + 8.6]].forEach(function (c) {
        var cy0 = (c[1] > 0 && c[1] === FC.z) ? 16.2 : 15.0;
        var topY = vaultY(c[0]) - 0.4;
        hb(W, c[0], (cy0 + topY) / 2, c[1], 0.05, Math.max(0.1, topY - cy0), 0.05, '#4a5a74', 0, FLAT, 0.3);
      });
    })();

    /* ---------- 5. 2F balconies (east viewing deck + south terrace) with glass railings ---------- */
    function buildBalcony(b, edges) {
      // slab underside / top / fascia
      hb(W, (b.x0 + b.x1) / 2, b.y - 0.5, (b.z0 + b.z1) / 2, b.x1 - b.x0, 0.9, b.z1 - b.z0, '#33415c', 0, 17, 0.3);
      hb(W, (b.x0 + b.x1) / 2, b.y - 0.09, (b.z0 + b.z1) / 2, (b.x1 - b.x0) + 0.1, 0.18, (b.z1 - b.z0) + 0.1, '#506183', 0, FLAT, 0.4);
      // collision floor
      colBox((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0, 0.22, b.y - 0.22);
      // glowing cyan fascia LED line
      var cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      hb(W, cx, b.y - 0.24, b.z0 - 0.03, b.x1 - b.x0, 0.08, 0.06, '#43e2ff', 2, FLAT, 0.3);
      hb(W, cx, b.y - 0.24, b.z1 + 0.03, b.x1 - b.x0, 0.08, 0.06, '#43e2ff', 2, FLAT, 0.3);
      hb(W, b.x0 - 0.03, b.y - 0.24, cz, 0.06, 0.08, b.z1 - b.z0, '#43e2ff', 2, FLAT, 0.3);
      hb(W, b.x1 + 0.03, b.y - 0.24, cz, 0.06, 0.08, b.z1 - b.z0, '#43e2ff', 2, FLAT, 0.3);
      // glass railing segments: edges = [{axis:'x'|'z', at, a0, a1}] along which railing runs (at = fixed coord)
      edges.forEach(function (e) {
        var len = e.a1 - e.a0, n = Math.max(1, Math.round(len / 4)), i;
        // posts + top rail (dark steel) + LED top strip
        for (i = 0; i <= n; i++) {
          var t = e.a0 + len * i / n;
          var px = e.axis === 'x' ? t : e.at, pz = e.axis === 'x' ? e.at : t;
          hb(W, px, b.y + 0.62, pz, 0.12, 1.24, 0.12, '#0d1119', 0, FLAT, 0.4);
        }
        var mx2 = e.axis === 'x' ? (e.a0 + e.a1) / 2 : e.at, mz2 = e.axis === 'x' ? e.at : (e.a0 + e.a1) / 2;
        if (e.axis === 'x') {
          hb(W, mx2, b.y + 1.24, mz2, len, 0.10, 0.14, '#26303f', 0, FLAT, 0.4);
          hb(W, mx2, b.y + 1.34, mz2, len, 0.035, 0.05, '#9fe4ff', 2, FLAT, 0.3);
          // glass pane (translucent)
          mQuad(Ga, [e.a0, b.y + 0.16, e.at], [e.a1, b.y + 0.16, e.at], [e.a1, b.y + 1.20, e.at], [e.a0, b.y + 1.20, e.at], cGl('#8ecbff', 0.26), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
          colBox(mx2, mz2, len, 0.34, 1.34, b.y);
        } else {
          hb(W, mx2, b.y + 1.24, mz2, 0.14, 0.10, len, '#26303f', 0, FLAT, 0.4);
          hb(W, mx2, b.y + 1.34, mz2, 0.05, 0.035, len, '#9fe4ff', 2, FLAT, 0.3);
          mQuad(Ga, [e.at, b.y + 0.16, e.a0], [e.at, b.y + 0.16, e.a1], [e.at, b.y + 1.20, e.a1], [e.at, b.y + 1.20, e.a0], cGl('#8ecbff', 0.26), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
          colBox(mx2, mz2, 0.34, len, 1.34, b.y);
        }
      });
    }
    // east viewing deck (x 34..40, z -22..14) — railing on inner edge x=34 + both ends
    buildBalcony(BAL_E, [
      { axis: 'z', at: BAL_E.x0, a0: BAL_E.z0, a1: BAL_E.z1 },
      { axis: 'x', at: BAL_E.z0, a0: BAL_E.x0, a1: BAL_E.x1 },
      { axis: 'x', at: BAL_E.z1, a0: BAL_E.x0, a1: BAL_E.x1 }
    ]);
    // south terrace (z 33.5..40, x -40..34) — railing on inner edge z=33.5 + both ends
    buildBalcony(BAL_S, [
      { axis: 'x', at: BAL_S.z0, a0: BAL_S.x0, a1: BAL_S.x1 },
      { axis: 'z', at: BAL_S.x0, a0: BAL_S.z0, a1: BAL_S.z1 },
      { axis: 'z', at: BAL_S.x1, a0: BAL_S.z0, a1: BAL_S.z1 }
    ]);
    // balcony support columns (dark steel + cyan ring)
    [[35.1, -18], [35.1, -8], [35.1, 2], [35.1, 12]].forEach(function (c) {
      hb(W, c[0], 3.5, c[1], 0.62, 7.0, 0.62, '#33425c', 0, 17, 0.4);
      hb(W, c[0], 0.5, c[1], 0.82, 1.0, 0.82, '#1f2939', 0, FLAT, 0.4);
      mRing(W, c[0], c[1], 1.02, 0.34, 0.46, 14, cA('#43e2ff', 1), FLAT, 0);
      colBox(c[0], c[1], 0.75, 0.75, 7.0, 0);
    });
    [[-30, 34.1], [-16, 34.1], [-2, 34.1], [12, 34.1], [26, 34.1]].forEach(function (c) {
      hb(W, c[0], 3.5, c[1], 0.62, 7.0, 0.62, '#33425c', 0, 17, 0.4);
      hb(W, c[0], 0.5, c[1], 0.82, 1.0, 0.82, '#1f2939', 0, FLAT, 0.4);
      mRing(W, c[0], c[1], 1.02, 0.34, 0.46, 14, cA('#43e2ff', 1), FLAT, 0);
      colBox(c[0], c[1], 0.75, 0.75, 7.0, 0);
    });

    /* ---------- 6. giant GLOBAL RANKING digital screen (north upper wall) ---------- */
    (function () {
      var x = BOARD.x, y = BOARD.y, z = BOARD.z, w = BOARD.w, h = BOARD.h;
      hb(W, x, y + h / 2, z - 0.18, w + 1.8, h + 1.2, 0.55, '#080c14', 0, FLAT, 0.4);     // outer bezel
      hb(W, x, y + h / 2, z + 0.14, w + 0.5, h + 0.5, 0.10, '#233150', 0, FLAT, 0.3);    // inner rim
      hb(W, x, y + h / 2, z + 0.22, w, h, 0.12, '#0a1c3a', 0, FLAT, 0.3);                 // screen face
      // LED scan lines across the face
      for (var sl = 0; sl < 10; sl++) hb(W, x, y + 0.6 + sl * (h - 1.2) / 9, z + 0.29, w - 0.8, 0.045, 0.02, '#1b3d6c', 1, FLAT, 0.3);
      hb(W, x, y + h - 1.55, z + 0.30, w - 1.4, 1.20, 0.04, '#12305a', 0, FLAT, 0.3);    // title band
      hb(W, x, y + h - 2.24, z + 0.31, w - 1.4, 0.10, 0.04, '#ffd34d', 2, FLAT, 0.3);     // gold underline
      // LED frame: thick gold top/bottom + cyan sides
      hb(W, x, y + h + 0.38, z + 0.30, w + 1.1, 0.20, 0.18, '#ffd34d', 2, FLAT, 0.3);
      hb(W, x, y - 0.38, z + 0.30, w + 1.1, 0.20, 0.18, '#ffd34d', 2, FLAT, 0.3);
      hb(W, x - w / 2 - 0.34, y + h / 2, z + 0.30, 0.20, h + 0.9, 0.18, '#43e2ff', 2, FLAT, 0.3);
      hb(W, x + w / 2 + 0.34, y + h / 2, z + 0.30, 0.20, h + 0.9, 0.18, '#43e2ff', 2, FLAT, 0.3);
      // side speaker/light columns
      [-1, 1].forEach(function (sg) {
        hb(W, x + sg * (w / 2 + 1.3), y + h / 2 - 0.4, z + 0.05, 0.62, h + 0.4, 0.4, '#2c3a57', 0, FLAT, 0.4);
        hb(W, x + sg * (w / 2 + 1.3), y + h / 2 - 0.2, z + 0.27, 0.14, h - 1.6, 0.08, '#43e2ff', 1, FLAT, 0.3);
        for (var sp2 = 0; sp2 < 4; sp2++) hb(W, x + sg * (w / 2 + 1.3), y + 0.6 + sp2 * 0.55, z + 0.26, 0.34, 0.16, 0.04, '#2a3a58', 0, FLAT, 0.3);
      });
      // vertical accent light bars on the wall beside the screen
      [-1, 1].forEach(function (sg) {
        hb(W, x + sg * (w / 2 + 3.9), y + h / 2 - 0.6, -39.6, 0.35, 6.4, 0.25, '#131a28', 0, FLAT, 0.4);
        hb(W, x + sg * (w / 2 + 3.9), y + h / 2 - 0.6, -39.42, 0.10, 5.4, 0.08, '#43e2ff', 1, FLAT, 0.3);
      });
    })();

    /* ---------- 7. west-wall glass weapon showroom (pure display, no trigger) ---------- */
    (function () {
      // dark backdrop panels behind the cases
      [[-33.6, -14.4], [-5.2, 14.6]].forEach(function (rg) {
        var zc = (rg[0] + rg[1]) / 2, len = rg[1] - rg[0];
        hb(W, -39.82, 2.9, zc, 0.12, 4.6, len, '#2c3a57', 0, 17, 0.35);
        hb(W, -39.74, 4.86, zc, 0.14, 0.10, len, '#43e2ff', 2, FLAT, 0.3);
        hb(W, -39.74, 5.06, zc, 0.14, 0.08, len, '#ffd34d', 1, FLAT, 0.3);
      });
      SHOW_Z.forEach(function (z, idx) {
        // pedestal
        hb(W, -39.25, 0.46, z, 1.55, 0.92, 2.72, '#2c3a58', 0, FLAT, 0.4);
        hb(W, -39.25, 0.95, z, 1.66, 0.08, 2.84, '#39465c', 0, FLAT, 0.4);
        // frame posts (front + back)
        [-1.30, 1.30].forEach(function (dz) {
          hb(W, -38.60, 2.12, z + dz, 0.10, 2.36, 0.10, '#0c1119', 0, FLAT, 0.4);
          hb(W, -39.72, 2.12, z + dz, 0.10, 2.36, 0.10, '#0c1119', 0, FLAT, 0.4);
        });
        // canopy + top light
        hb(W, -39.16, 3.40, z, 1.54, 0.22, 2.90, '#2c3a58', 0, FLAT, 0.4);
        hb(W, -39.16, 3.27, z, 1.10, 0.06, 2.42, '#dcebff', 2, FLAT, 0.3);
        // dark glass back panel
        hb(W, -39.70, 2.12, z, 0.08, 2.36, 2.50, '#1c3a60', 0, FLAT, 0.3);
        // translucent glass front + sides
        mQuad(Ga, [-38.55, 0.99, z - 1.25], [-38.55, 0.99, z + 1.25], [-38.55, 3.30, z + 1.25], [-38.55, 3.30, z - 1.25], cGl('#8ecbff', 0.22), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        mQuad(Ga, [-39.68, 0.99, z - 1.25], [-38.55, 0.99, z - 1.25], [-38.55, 3.30, z - 1.25], [-39.68, 3.30, z - 1.25], cGl('#8ecbff', 0.16), FLAT, null);
        mQuad(Ga, [-38.55, 0.99, z + 1.25], [-39.68, 0.99, z + 1.25], [-39.68, 3.30, z + 1.25], [-38.55, 3.30, z + 1.25], cGl('#8ecbff', 0.16), FLAT, null);
        // neon rim on the case front
        hb(W, -38.55, 2.14, z - 1.26, 0.06, 2.30, 0.05, '#43e2ff', 2, FLAT, 0.3);
        hb(W, -38.55, 2.14, z + 1.26, 0.06, 2.30, 0.05, '#43e2ff', 2, FLAT, 0.3);
        hb(W, -38.55, 3.29, z, 0.06, 0.05, 2.56, '#43e2ff', 2, FLAT, 0.3);
        hb(W, -39.16, 0.925, z, 0.06, 0.05, 2.50, '#43e2ff', 1, FLAT, 0.3);
        // weapon silhouette (rifle display, facing the room along +X) — colour accent cycles per case
        var wc = ['#ffd34d', '#ff8a4d', '#7df6ff', '#e8f1ff'][idx % 4], dk = '#5d6f8c', md = '#9fb4d0';
        hb(W, -39.12, 1.98, z - 0.15, 0.12, 0.17, 1.06, md, 0, FLAT, 0.6);
        hb(W, -39.12, 1.98, z + 0.62, 0.06, 0.075, 0.56, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 1.98, z + 0.94, 0.10, 0.11, 0.15, wc, 2, FLAT, 0.4);
        hb(W, -39.12, 1.88, z + 0.20, 0.085, 0.30, 0.17, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 1.92, z - 0.84, 0.10, 0.17, 0.46, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 2.11, z - 0.05, 0.075, 0.095, 0.40, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 2.185, z - 0.05, 0.055, 0.03, 0.26, wc, 2, FLAT, 0.4);
        hb(W, -39.12, 1.70, z - 0.20, 0.08, 0.22, 0.13, dk, 0, FLAT, 0.6);     // grip
        colBox(-39.15, z, 1.95, 2.95, 3.55, 0);
      });
    })();

    /* ---------- 8. planters + trees, benches, jump pads ---------- */
    PLANTERS.forEach(function (t) { buildTree(W, t.x, t.z, t.s, t.seed, 1.55); colBox(t.x, t.z, 2.4, 2.4, 1.2, 0); });
    BENCHES.forEach(function (b) {
      // seat slab + dark legs + cyan under-glow
      hb(W, b.x, 0.46, b.z, b.w, 0.14, b.d, '#4a5878', 0, 17, 0.4);
      hb(W, b.x, 0.535, b.z, b.w * 1.02, 0.03, b.d * 1.02, '#3d4759', 1, FLAT, 0.3);
      var lx = b.w > b.d ? (b.w / 2 - 0.25) : 0, lz = b.d > b.w ? (b.d / 2 - 0.25) : 0;
      if (b.w > b.d) { hb(W, b.x - lx, 0.21, b.z, 0.16, 0.42, b.d * 0.82, '#1f2939', 0, FLAT, 0.4); hb(W, b.x + lx, 0.21, b.z, 0.16, 0.42, b.d * 0.82, '#1f2939', 0, FLAT, 0.4); }
      else { hb(W, b.x, 0.21, b.z - lz, b.w * 0.82, 0.42, 0.16, '#1f2939', 0, FLAT, 0.4); hb(W, b.x, 0.21, b.z + lz, b.w * 0.82, 0.42, 0.16, '#1f2939', 0, FLAT, 0.4); }
      hb(W, b.x, 0.36, b.z, b.w * 0.86, 0.03, b.d * 0.86, '#43e2ff', 1, FLAT, 0.3);
      colBox(b.x, b.z, b.w, b.d, 0.52, 0);
    });
    PADS.forEach(function (p) {
      mDisc(W, p.x, p.z, 0.02, p.r + 0.08, 24, cA('#3d4d6c'), 17, 0.5);
      mRing(W, p.x, p.z, 0.03, p.r - 0.26, p.r, 24, cA(p.color, 1), FLAT, 0);
      mDisc(W, p.x, p.z, 0.034, 0.42, 14, cA(p.color, 2), FLAT, 0);
    });

    /* ---------- 8b. v13.0 — centre arena emblem, holo weapon pedestals, e-sports lounge pods, suspended jumbo frames ---------- */
    function frect(A, x0, z0, x1, z1, y, c) {
      var ax = Math.min(x0, x1), bx2 = Math.max(x0, x1), az = Math.min(z0, z1), bz2 = Math.max(z0, z1);
      fQuad(A, ax, az, bx2, bz2, y, c, FLAT, 0);
    }
    /* floor chevron pointing north (-z): apex at (cx, cz - w) */
    function chevron(A, cx, cz, y, w, t, c) {
      var x0 = cx - w, x1 = cx + w, za = cz - w, zb = cz, tz = cz - w + t * 1.9;
      mQuad(A, [x0, y, zb], [cx - w, y, tz], [cx, y, tz], [cx, y, za], c, FLAT, null);
      mQuad(A, [cx, y, za], [cx, y, tz], [x1, y, tz], [x1, y, zb], c, FLAT, null);
    }

    // ---- A) central arena emblem + race rails (spawn → duel concourse) ----
    (function () {
      var ex = 0, ez = -6.6;
      mDisc(W, ex, ez, 0.016, 5.25, 52, cA('#34435f'), 16, 1 / 6);
      mRing(W, ex, ez, 0.020, 5.02, 5.24, 52, cA('#3b4a66'), 17, 0.4);
      mRing(W, ex, ez, 0.024, 4.94, 5.07, 52, cA('#ffd34d', 2), FLAT, 0);
      mRing(W, ex, ez, 0.028, 4.50, 4.60, 46, cA('#43b8e8', 1), FLAT, 0);
      mStar(W, ex, ez, 0.034, 4.34, 1.52, 8, 0, cA('#3d4f73'), FLAT);
      mStar(W, ex, ez, 0.038, 2.96, 1.10, 8, Math.PI / 8, cA('#3a4d72'), FLAT);
      mRing(W, ex, ez, 0.042, 1.46, 1.56, 30, cA('#7fe4ff', 1), FLAT, 0);
      mDisc(W, ex, ez, 0.046, 1.0, 24, cA('#2a3a5a'), 16, 1 / 6);
      // north chevrons — launch-lane emblem
      chevron(W, ex, ez + 1.42, 0.052, 0.80, 0.20, cA('#7fe4ff', 2));
      chevron(W, ex, ez + 0.86, 0.052, 0.62, 0.16, cA('#ffd34d', 2));
      chevron(W, ex, ez + 0.34, 0.052, 0.44, 0.12, cA('#7fe4ff', 1));
      // race rails: emblem → duel concourse (two thin cyan rails + gold lane ticks)
      [-1, 1].forEach(function (s) {
        frect(W, s * 0.86 - 0.055, DUEL_ZONE.z1 + 0.4, s * 0.86 + 0.055, ez - 5.25, 0.03, cA('#6fdcff', 1));
        for (var t = 0; t < 5; t++) {
          var zz = ez - 6.0 - t * 1.05;
          frect(W, s * 2.15 - 0.42, zz - 0.16, s * 2.15 + 0.42, zz + 0.02, 0.03, cA('#ffd34d', 1));
        }
        // diagonal gold spur toward the 1v1 / 3v3 pads
        for (var k = 0; k < 9; k++) {
          var f = k / 9, g = (k + 1) / 9;
          var sx0 = ex + s * (5.3 + 17.4 * f), sz0 = ez - 9.4 * f, sx1 = ex + s * (5.3 + 17.4 * g), sz1 = ez - 9.4 * g;
          mQuad(W, [sx0, 0.03, sz0], [sx1, 0.03, sz1], [sx1, 0.03, sz1 - 0.12], [sx0, 0.03, sz0 - 0.12], cA('#43c8f0', 1), FLAT, null);
        }
      });
      // centre guide from the emblem back to the spawn pad (short cyan strip)
      frect(W, -0.06, ez + 5.3, 0.06, SPAWN.z - 2.3, 0.03, cA('#6fdcff', 1));
    })();

    // ---- B) hologram weapon pedestals (6) ----
    HOLO.forEach(function (h) {
      mCyl(W, h.x, h.z, 0, 0.10, 1.0, 0.96, 26, cA('#32425f'), 17, 0.4, true, false);
      mCyl(W, h.x, h.z, 0.10, 0.20, 0.86, 0.80, 24, cA('#41537a'), 17, 0.4, true, false);
      mRing(W, h.x, h.z, 0.205, 0.58, 0.78, 24, cA(h.col, 2), FLAT, 0);
      mRing(W, h.x, h.z, 0.21, 0.88, 0.96, 26, cA('#dcecff', 1), FLAT, 0);
      mCyl(W, h.x, h.z, 0.20, 0.52, 0.32, 0.22, 16, cA('#32425f'), 17, 0.4, false, false);
      mCyl(W, h.x, h.z, 0.52, 0.60, 0.36, 0.32, 18, cA('#45577a'), 17, 0.4, true, false);
      mRing(W, h.x, h.z, 0.605, 0.14, 0.28, 16, cA(h.col, 2), FLAT, 0);
      // translucent projection cone (glass pass)
      mCyl(Ga, h.x, h.z, 0.60, 2.02, 0.30, 0.78, 18, cGl(h.col, 0.10), FLAT, 0.3, false, false);
      mRing(W, h.x, h.z, 2.04, 0.66, 0.80, 22, cA(h.col, 1), FLAT, 0);
      colBox(h.x, h.z, 1.5, 1.5, 0.6, 0);
    });

    // ---- C) e-sports lounge pods (mirrored pair) ----
    PODS.forEach(function (pd) {
      var px = pd.x, pz = pd.z, mx = pd.m, ac = pd.col;
      var a0 = mx < 0 ? (Math.PI - 1.18) : (-1.18), a1 = mx < 0 ? (Math.PI + 1.18) : (1.18);
      // circular slate dais
      mDisc(W, px, pz, 0.018, 2.7, 40, cA('#38486a'), 16, 1 / 6);
      mRing(W, px, pz, 0.022, 2.52, 2.72, 40, cA('#5a6d92'), 17, 0.4);
      mRing(W, px, pz, 0.026, 2.46, 2.54, 40, cA(ac, 1), FLAT, 0);
      // curved bench (seat + base wall + backrest + light hem)
      mCyl(W, px, pz, 0.02, 0.44, 2.30, 2.30, 22, cA('#252e42'), 17, 0.4, false, false, a0, a1);
      mRing(W, px, pz, 0.46, 1.70, 2.34, 24, cA('#39465f'), 17, 0.4, a0, a1);
      mRing(W, px, pz, 0.475, 1.76, 2.28, 24, cA('#46546f'), 17, 0.4, a0, a1);
      mCyl(W, px, pz, 0.46, 1.04, 2.44, 2.36, 24, cA('#45577a'), 17, 0.4, false, false, a0, a1);
      mCyl(W, px, pz, 1.04, 1.09, 2.38, 2.30, 24, cA(ac, 2), FLAT, 0.3, false, false, a0, a1);
      mRing(W, px, pz, 0.05, 2.30, 2.44, 24, cA(ac, 1), FLAT, 0, a0, a1);
      // glass coffee table at the centre
      mCyl(W, px, pz, 0.02, 0.44, 0.22, 0.14, 14, cA('#222b3d'), 17, 0.4, false, false);
      mDisc(Ga, px, pz, 0.50, 0.80, 26, cGl('#a8dcff', 0.26), FLAT, 0.3);
      mCyl(Ga, px, pz, 0.46, 0.50, 0.80, 0.80, 26, cGl('#a8dcff', 0.16), FLAT, 0.3, false, false);
      mRing(W, px, pz, 0.42, 0.30, 0.72, 22, cA(ac, 1), FLAT, 0);
      // round planter + indoor tree at the open end
      buildTree(W, px + mx * 1.02, pz, 0.66, pd.seed, 0.62);
      // glowing bollard lights flanking the opening
      [-1, 1].forEach(function (sg) {
        var ang = sg > 0 ? a1 + 0.30 : a0 - 0.30;
        var bx2 = px + Math.cos(ang) * 2.55, bz2 = pz + Math.sin(ang) * 2.55;
        mCyl(W, bx2, bz2, 0.02, 0.72, 0.10, 0.08, 8, cA('#41537a'), FLAT, 0.5, false, false);
        mCyl(W, bx2, bz2, 0.72, 0.80, 0.13, 0.13, 10, cA(ac, 2), FLAT, 0.3, true, false);
        mRing(W, bx2, bz2, 0.03, 0.22, 0.34, 12, cA(ac, 1), FLAT, 0);
        colBox(bx2, bz2, 0.34, 0.34, 0.8, 0);
      });
      // colliders: table · bench blocks · planter
      colBox(px, pz, 1.30, 1.30, 0.50, 0);
      colBox(px - mx * 2.02, pz, 0.80, 2.90, 0.50, 0);
      colBox(px - mx * 1.42, pz - 1.62, 0.80, 1.55, 0.50, 0);
      colBox(px - mx * 1.42, pz + 1.62, 0.80, 1.55, 0.50, 0);
      colBox(px + mx * 1.02, pz, 1.25, 1.25, 1.1, 0);
    });

    // ---- D) suspended jumbo frames + halo ring (upper space) ----
    (function () {
      // halo ring above the arena emblem (torus + inner gold ring + 4 cables)
      mTorus(W, 0, 15.2, -6.6, 1, 0, 0, 1, 3.8, 0.22, 0, TP, 34, 6, cA('#2a3a56'), FLAT, 0.4);
      mTorus(W, 0, 15.2, -6.6, 1, 0, 0, 1, 3.8, 0.09, 0, TP, 34, 5, cA('#7fe4ff', 2), FLAT, 0.4);
      mTorus(W, 0, 15.2, -6.6, 1, 0, 0, 1, 2.65, 0.08, 0, TP, 30, 5, cA('#ffd34d', 2), FLAT, 0.4);
      [[-2.7, 0], [2.7, 0], [0, -2.7], [0, 2.7]].forEach(function (c) {
        var ty = vaultY(c[0]) - 0.5;
        hb(W, c[0], (15.2 + ty) / 2, -6.6 + c[1], 0.06, ty - 15.2, 0.06, '#3a4a66', 0, FLAT, 0.3);
      });
      // two hanging jumbo screens under the z = -11.7 truss (facing the spawn)
      [-13.6, 13.6].forEach(function (jx, ji) {
        var jy = 14.4, jw = 5.4, jh = 2.5;
        hb(W, jx, jy, -11.7, jw + 0.36, jh + 0.36, 0.34, '#0c111b', 0, FLAT, 0.4);
        hb(W, jx, jy, -11.7 + 0.19, jw, jh, 0.08, '#0d1b33', 0, FLAT, 0.3);
        // team split panels + gold VS seam + neon border
        hb(W, jx - jw / 4, jy, -11.7 + 0.24, jw / 2 - 0.16, jh - 0.24, 0.04, '#1f5fd0', 1, FLAT, 0.3);
        hb(W, jx + jw / 4, jy, -11.7 + 0.24, jw / 2 - 0.16, jh - 0.24, 0.04, '#b8323f', 1, FLAT, 0.3);
        hb(W, jx, jy, -11.7 + 0.26, 0.16, jh - 0.18, 0.04, '#ffd34d', 2, FLAT, 0.3);
        hb(W, jx, jy + jh / 2 + 0.14, -11.7 + 0.22, jw + 0.2, 0.10, 0.08, '#43e2ff', 2, FLAT, 0.3);
        hb(W, jx, jy - jh / 2 - 0.14, -11.7 + 0.22, jw + 0.2, 0.10, 0.08, '#43e2ff', 2, FLAT, 0.3);
        // hanger cables up to the arch chord
        [-1, 1].forEach(function (sg) {
          var ty = vaultY(jx + sg * 2.2) - 1.7;
          hb(W, jx + sg * 2.2, (jy + jh / 2 + ty) / 2, -11.7, 0.06, Math.max(0.2, ty - (jy + jh / 2)), 0.06, '#3a4a66', 0, FLAT, 0.3);
        });
        // under-screen LED
        hb(W, jx, jy - jh / 2 - 0.32, -11.7 + 0.05, jw * 0.8, 0.06, 0.25, '#dcebff', 2, FLAT, 0.3);
      });
    })();

    // ---- E) richer side-wall trim: speaker columns + team flags on the glass curtain walls ----
    (function () {
      ['west', 'east'].forEach(function (side) {
        var sxg = side === 'west' ? -1 : 1, flagA = side === 'west' ? '#1f5fd0' : '#b8323f', flagB = side === 'west' ? '#2f8bff' : '#ff4655';
        [-30, -14, 14, 30].forEach(function (u) {
          // speaker column on the mullion line
          var px2 = sxg * (WALL - 0.42), uu = u;
          hb(W, px2, 8.2, uu, 0.36, 4.6, 1.15, '#141b28', 0, FLAT, 0.4);
          for (var sp = 0; sp < 4; sp++) {
            hb(W, px2 - sxg * 0.20, 6.5 + sp * 1.12, uu, 0.06, 0.62, 0.86, '#2a3a58', 0, FLAT, 0.3);
            hb(W, px2 - sxg * 0.22, 6.5 + sp * 1.12 + 0.25, uu, 0.04, 0.10, 0.7, '#43e2ff', 1, FLAT, 0.3);
          }
        });
        [-38, -22, -6, 6, 22, 38].forEach(function (u, fi) {
          // long team flag hanging on the glass wall
          var fx2 = sxg * (WALL - 0.30), fw = 1.7, fh = 4.6, fy = 10.6;
          hb(W, fx2, fy, u, 0.08, fh, fw, fi % 2 ? flagB : flagA, 1, FLAT, 0.3);
          hb(W, fx2 - sxg * 0.03, fy - fh / 2 + 0.18, u, 0.05, 0.16, fw, '#ffd34d', 2, FLAT, 0.3);
          hb(W, fx2 - sxg * 0.03, fy + fh / 2 - 0.14, u, 0.07, 0.14, fw + 0.12, '#0d1119', 0, FLAT, 0.3);
        });
      });
    })();

    /* ---------- 9. indoor 8-step mini parkour (gold/cyan glowing pads) → east balcony chest ---------- */
    PARKOUR.forEach(function (p, i) {
      var cc2 = i % 2 ? '#7df6ff' : '#ffd34d';
      mCyl(W, p.x, p.z, p.y - 0.24, p.y, 1.12, 1.04, 22, cA('#4a5a7a'), 16, 0.4, true, true);
      mRing(W, p.x, p.z, p.y + 0.008, 0.74, 1.02, 22, cA(cc2, 2), FLAT, 0);
      mRing(W, p.x, p.z, 0.014 + p.y, 0.22, 0.38, 14, cA('#ffffff', 2), FLAT, 0);
      mCyl(W, p.x, p.z, p.y - 0.86, p.y - 0.24, 0.34, 1.06, 18, cA('#34435f'), 16, 0.4, false, false);
      mRing(W, p.x, p.z, p.y - 0.87, 0.26, 0.40, 14, cA(cc2, 1), FLAT, 0);
      // faint support strut down to the floor so the course reads as architecture
      mCyl(W, p.x, p.z, 0, p.y - 0.86, 0.10, 0.14, 8, cA('#3d4e70'), FLAT, 0.4, false, false);
      colBox(p.x, p.z, 2.05, 2.05, 0.22, p.y - 0.22);
    });
    // top platform on the east balcony + treasure chest
    mCyl(W, PK_TOP.x, PK_TOP.z, 7.40, 7.54, 1.78, 1.72, 24, cA('#4a5a7a'), 16, 0.4, true, false);
    mRing(W, PK_TOP.x, PK_TOP.z, 7.55, 1.30, 1.66, 24, cA('#ffd34d', 2), FLAT, 0);
    mRing(W, PK_TOP.x, PK_TOP.z, 7.556, 0.86, 0.98, 20, cA('#7df6ff', 1), FLAT, 0);
    colBox(PK_TOP.x, PK_TOP.z, 3.3, 3.3, 0.14, 7.40);
    (function () {
      var cx = PK_TOP.x, cz = PK_TOP.z - 0.15, cy = PK_TOP.y;
      hb(W, cx, cy + 0.22, cz, 0.94, 0.44, 0.62, '#8a5a30', 0, FLAT, 0.5);
      hb(W, cx, cy + 0.40, cz, 0.94, 0.30, 0.62, '#6f4826', 0, FLAT, 0.5);
      hb(W, cx, cy + 0.55, cz, 0.82, 0.14, 0.52, '#d4a24a', 0, FLAT, 0.5);
      [-0.28, 0.28].forEach(function (ox) { hb(W, cx + ox, cy + 0.30, cz, 0.10, 0.62, 0.66, '#ffd34d', 1, FLAT, 0.5); });
      hb(W, cx, cy + 0.30, cz - 0.325, 0.16, 0.20, 0.03, '#fff3b0', 2, FLAT, 0.5);
      mSphere(W, cx, cy + 0.74, cz, 0.10, 4, 8, cA('#ffe066', 2), FLAT, 1);
      // floating golden key above the chest
      var ky = cy + 1.18;
      hb(W, cx, ky, cz, 0.09, 0.34, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, ky + 0.20, cz, 0.24, 0.12, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, ky - 0.14, cz - 0.09, 0.18, 0.07, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, cy + 0.02, cz, 1.12, 0.05, 0.78, '#43e2ff', 2, FLAT, 0.3);
    })();


    /* ============================================================
       10. v14.0 — BRIGHT FESTIVAL FILL (user: "아직 너무 허전해 / 어두워도 분위기는 밝게")
           skylight panels + light shafts · LED ribbon tickers · hologram spectator stands ·
           skin/weapon booths · arcade & score kiosks · trophy showcase · pennant bunting · gloss rails
       ============================================================ */

    /* 10a. skylight panels (ice-white glowing panes under the vault) + soft light shafts falling to the floor */
    (function () {
      [-29.2, -17.55, -5.85, 5.85, 17.55, 29.2].forEach(function (pz) {
        hb(W, 0, 21.10, pz, 27.0, 0.22, 6.10, '#2a3a5c', 0, FLAT, 0.3);          // frame
        hb(W, 0, 20.96, pz, 25.4, 0.10, 4.70, '#f2f8ff', 2, FLAT, 0.3);          // glowing pane
        hb(W, 0, 20.90, pz, 18.6, 0.05, 1.50, '#a9dfff', 2, FLAT, 0.3);          // cyan core band
        for (var mx2 = -12; mx2 <= 12; mx2 += 4) hb(W, mx2, 20.90, pz, 0.26, 0.07, 4.74, '#33456a', 0, FLAT, 0.3);
        hb(W, 0, 20.90, pz - 2.42, 25.6, 0.06, 0.16, '#43e2ff', 2, FLAT, 0.3);
        hb(W, 0, 20.90, pz + 2.42, 25.6, 0.06, 0.16, '#43e2ff', 2, FLAT, 0.3);
        hb(W, 0, 20.90, pz - 2.26, 25.6, 0.05, 0.10, '#ffd34d', 1, FLAT, 0.3);
        hb(W, 0, 20.90, pz + 2.26, 25.6, 0.05, 0.10, '#ffd34d', 1, FLAT, 0.3);
        // two soft light shafts (translucent pass) from every panel down to the floor
        [-6.6, 6.6].forEach(function (bx) {
          mCyl(Ga, bx, pz, 0.0, 20.7, 3.9, 1.5, 14, cGl(bx < 0 ? '#cfeeff' : '#fff0c4', 0.042), FLAT, 0.2, false, false);
        });
      });
    })();

    /* 10b. LED ribbon tickers (cheering boards) wrapping all four walls just above the gold trim */
    (function () {
      var colsR = ['#43e2ff', '#ffd34d', '#ff5c7a', '#e8f4ff', '#6bff9e'];
      function ribbon(side, y) {
        wallBox(W, side, 0, y, 0.30, 79.6, 0.72, 0.16, '#1c2740', 0, FLAT, 0.3);
        for (var u = -39.0; u < 39.0; u += 2.0) {
          var k2 = Math.round((u + 39.0) / 2.0);
          var w2 = (k2 % 5 === 4) ? 0.55 : 1.56;
          wallBox(W, side, u + 1.0, y, 0.39, w2, 0.36, 0.05, colsR[k2 % colsR.length], 2, FLAT, 0.3);
        }
        wallBox(W, side, 0, y + 0.46, 0.33, 79.6, 0.06, 0.10, '#dcecff', 1, FLAT, 0.3);
        wallBox(W, side, 0, y - 0.46, 0.33, 79.6, 0.06, 0.10, '#ffd34d', 1, FLAT, 0.3);
      }
      ribbon('north', 5.55); ribbon('south', 5.55); ribbon('west', 5.55); ribbon('east', 5.55);
    })();

    /* 10c. hologram spectator stands flanking the north ranking screen (3 stepped tiers + glowing crowd) */
    (function () {
      var teamCols = ['#2f9bff', '#ff3d55', '#43e2ff', '#ffd34d', '#8f7bff', '#ff8a4d'];
      function stands(x0, x1, zFront) {
        var len = x1 - x0, cx = (x0 + x1) / 2;
        for (var t = 0; t < 3; t++) {
          var y = 0.50 + t * 0.60, z = zFront - t * 0.78;
          hb(W, cx, y - 0.30, z, len, 0.60, 0.82, '#3d4e70', 0, 17, 0.35);
          hb(W, cx, y + 0.02, z, len, 0.05, 0.84, t % 2 ? '#43e2ff' : '#ffd34d', 2, FLAT, 0.3);
          var n = Math.floor(len / 1.15);
          for (var i = 0; i < n; i++) {
            var sx = x0 + (i + 0.5) * (len / n);
            var cc = teamCols[(i + t * 3) % teamCols.length];
            var bobH = ((i * 7 + t * 3) % 3) * 0.10;
            hb(W, sx, y + 0.36, z + 0.05, 0.36, 0.44, 0.24, cc, 1, FLAT, 0.4);                // glowing torso
            hb(W, sx, y + 0.70 + bobH, z + 0.05, 0.26, 0.24, 0.24, cc, 2, FLAT, 0.4);         // glowing head
            hb(W, sx, y + 0.08, z + 0.12, 0.30, 0.16, 0.26, mix(cc, '#101a2e', 0.5), 0, FLAT, 0.4); // lap
          }
        }
        colBox(cx, zFront - 0.78, len, 2.7, 1.9, 0);
      }
      stands(-39.5, -22.2, -36.5);
      stands(22.2, 39.5, -36.5);
    })();

    /* 10d. skin / weapon booths — glowing glass display cases lined up along both sides of the spawn lane */
    (function () {
      var pals = [
        { body: '#0f6fd6', pants: '#3f9b4a', sleeve: '#f5d43c', skin: '#f5d43c', trim: '#0b4f9e', glow: '#43e2ff' },
        { body: '#c4203a', pants: '#2a1c22', sleeve: '#ff8a9a', skin: '#f2c69d', trim: '#ffd34d', glow: '#ff6a7d' },
        { body: '#6b3fd6', pants: '#2b2440', sleeve: '#b79cff', skin: '#f2c69d', trim: '#ffe066', glow: '#b28cff' },
        { body: '#0f93b8', pants: '#163642', sleeve: '#5ef2ff', skin: '#f2c69d', trim: '#e8f6ff', glow: '#5ef2ff' }
      ];
      function booth(x, z, pal) {
        hb(W, x, 0.40, z, 1.95, 0.80, 1.95, '#33456a', 0, 17, 0.4);              // pedestal
        hb(W, x, 0.82, z, 2.00, 0.07, 2.00, pal.glow, 2, FLAT, 0.3);             // glowing rim
        [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
          hb(W, x + c[0] * 0.88, 1.80, z + c[1] * 0.88, 0.09, 1.96, 0.09, '#cfeaff', 1, FLAT, 0.4);
        });
        // glass case (4 translucent panes)
        var gl = cGl('#b4e4ff', 0.13);
        mQuad(Ga, [x - 0.9, 0.86, z - 0.9], [x + 0.9, 0.86, z - 0.9], [x + 0.9, 2.78, z - 0.9], [x - 0.9, 2.78, z - 0.9], gl, FLAT, null);
        mQuad(Ga, [x + 0.9, 0.86, z + 0.9], [x - 0.9, 0.86, z + 0.9], [x - 0.9, 2.78, z + 0.9], [x + 0.9, 2.78, z + 0.9], gl, FLAT, null);
        mQuad(Ga, [x - 0.9, 0.86, z + 0.9], [x - 0.9, 0.86, z - 0.9], [x - 0.9, 2.78, z - 0.9], [x - 0.9, 2.78, z + 0.9], gl, FLAT, null);
        mQuad(Ga, [x + 0.9, 0.86, z - 0.9], [x + 0.9, 0.86, z + 0.9], [x + 0.9, 2.78, z + 0.9], [x + 0.9, 2.78, z - 0.9], gl, FLAT, null);
        hb(W, x, 2.88, z, 1.95, 0.18, 1.95, '#33456a', 0, FLAT, 0.4);            // cap
        hb(W, x, 2.77, z, 1.30, 0.06, 1.30, '#f2f8ff', 2, FLAT, 0.3);            // top light
        hb(W, x, 2.985, z, 1.45, 0.05, 1.45, pal.glow, 2, FLAT, 0.3);            // crown light
        // blocky mannequin inside the case
        var my0 = 0.86;
        hb(W, x - 0.095, my0 + 0.16, z, 0.15, 0.32, 0.18, pal.pants, 0, FLAT, 0.6);
        hb(W, x + 0.095, my0 + 0.16, z, 0.15, 0.32, 0.18, pal.pants, 0, FLAT, 0.6);
        hb(W, x, my0 + 0.50, z, 0.40, 0.36, 0.22, pal.body, 0, FLAT, 0.6);
        hb(W, x - 0.27, my0 + 0.50, z, 0.13, 0.34, 0.18, pal.sleeve, 0, FLAT, 0.6);
        hb(W, x + 0.27, my0 + 0.50, z, 0.13, 0.34, 0.18, pal.sleeve, 0, FLAT, 0.6);
        hb(W, x, my0 + 0.50, z - 0.115, 0.10, 0.30, 0.02, pal.trim, 0, FLAT, 0.6);
        hb(W, x, my0 + 0.81, z, 0.28, 0.26, 0.26, pal.skin, 0, FLAT, 0.6);
        mRing(W, x, z, my0 + 1.02, 0.20, 0.265, 14, cA(pal.glow, 2), FLAT, 0);
        colBox(x, z, 2.0, 2.0, 2.95, 0);
      }
      var bz = [-11.8, -7.6, -3.4, 0.8];
      bz.forEach(function (z, i) {
        booth(-29.6, z, pals[i]);
        booth(29.6, z, pals[3 - i]);
      });
    })();

    /* 10e. mini arcade cabinets (south concourse) + score kiosks (mid-field) */
    (function () {
      function arcade(x, z, fx, fz, c1, c2) {
        function fb(off, y, w, h, th, hex, em) {
          if (fz) hb(W, x, y, z + fz * off, w, h, th, hex, em, FLAT, 0.35);
          else hb(W, x + fx * off, y, z, th, h, w, hex, em, FLAT, 0.35);
        }
        hb(W, x, 0.82, z, 0.96, 1.64, 0.96, '#2c3e63', 0, 17, 0.4);
        hb(W, x, 1.70, z, 1.00, 0.16, 1.00, '#22314f', 0, FLAT, 0.4);
        fb(0.485, 1.34, 0.62, 0.52, 0.05, '#12203c', 0);
        fb(0.50, 1.34, 0.52, 0.42, 0.04, c1, 2);
        fb(0.51, 1.50, 0.34, 0.06, 0.03, '#ffffff', 2);
        fb(0.51, 1.22, 0.16, 0.14, 0.03, c2, 2);
        fb(0.485, 1.84, 0.76, 0.24, 0.05, c2, 2);
        fb(0.60, 1.02, 0.88, 0.10, 0.26, '#41577f', 0);
        fb(0.74, 1.07, 0.07, 0.16, 0.07, c1, 2);
        fb(0.52, 0.32, 0.70, 0.34, 0.05, '#1e2c4a', 0);
        fb(0.53, 0.44, 0.20, 0.07, 0.04, '#ffd34d', 2);
        mRing(W, x, z, 0.02, 0.74, 0.84, 18, cA(c1, 1), FLAT, 0);
        colBox(x, z, 1.2, 1.2, 1.78, 0);
      }
      var arcCols = [['#43e2ff', '#ffd34d'], ['#ff5c7a', '#43e2ff'], ['#ffd34d', '#ff5c7a'], ['#6bff9e', '#43e2ff'], ['#b28cff', '#ffd34d']];
      for (var i = 0; i < 5; i++) {
        arcade(-29.2 + i * 2.25, 31.4, 0, -1, arcCols[i][0], arcCols[i][1]);
        arcade(29.2 - i * 2.25, 31.4, 0, -1, arcCols[4 - i][0], arcCols[4 - i][1]);
      }
      function kiosk(x, z, fx, fz, c1, c2) {
        function fb(off, y, w, h, th, hex, em) {
          if (fz) hb(W, x, y, z + fz * off, w, h, th, hex, em, FLAT, 0.35);
          else hb(W, x + fx * off, y, z, th, h, w, hex, em, FLAT, 0.35);
        }
        hb(W, x, 0.22, z, 1.05, 0.44, 1.05, '#2c3e63', 0, 17, 0.4);
        hb(W, x, 1.50, z, 0.78, 2.16, 0.78, '#27375a', 0, FLAT, 0.4);
        fb(0.395, 1.52, 0.64, 1.62, 0.05, '#0f1c36', 0);
        fb(0.41, 1.80, 0.50, 0.18, 0.04, c1, 2);
        fb(0.41, 1.52, 0.40, 0.14, 0.04, c2, 2);
        fb(0.41, 1.26, 0.30, 0.14, 0.04, c1, 2);
        fb(0.41, 1.00, 0.22, 0.14, 0.04, c2, 2);
        hb(W, x, 2.62, z, 0.86, 0.10, 0.86, c1, 2, FLAT, 0.3);
        colBox(x, z, 1.15, 1.15, 2.66, 0);
      }
      kiosk(-24.4, 6.4, 1, 0, '#43e2ff', '#ffd34d');
      kiosk(24.4, 6.4, -1, 0, '#ff5c7a', '#43e2ff');
      kiosk(-24.4, 22.6, 1, 0, '#ffd34d', '#ff5c7a');
      kiosk(24.4, 22.6, -1, 0, '#43e2ff', '#6bff9e');
    })();

    /* 10f. champion trophy showcase (south, facing the fountain) */
    (function () {
      var z0 = 31.9;
      hb(W, 0, 0.55, z0 + 0.15, 6.6, 1.10, 0.9, '#33456a', 0, 17, 0.4);          // plinth
      hb(W, 0, 1.12, z0 + 0.15, 6.72, 0.08, 1.0, '#ffd34d', 2, FLAT, 0.3);
      hb(W, 0, 2.5, z0 + 0.55, 6.6, 2.9, 0.22, '#2b3b60', 0, 17, 0.35);         // back wall
      hb(W, 0, 1.9, z0 + 0.40, 6.4, 0.06, 0.30, '#43e2ff', 1, FLAT, 0.3);       // shelf glow
      hb(W, 0, 3.96, z0 + 0.30, 6.9, 0.20, 0.7, '#27375a', 0, FLAT, 0.4);       // canopy
      hb(W, 0, 3.84, z0 + 0.15, 6.2, 0.07, 0.30, '#f2f8ff', 2, FLAT, 0.3);      // canopy light
      hb(W, 0, 4.16, z0 + 0.30, 6.9, 0.06, 0.5, '#ffd34d', 2, FLAT, 0.3);       // gold crown strip
      mQuad(Ga, [-3.25, 1.16, z0 - 0.25], [3.25, 1.16, z0 - 0.25], [3.25, 3.86, z0 - 0.25], [-3.25, 3.86, z0 - 0.25], cGl('#b4e4ff', 0.16), FLAT, null);
      [-2.3, 0, 2.3].forEach(function (tx, i) {
        var tp = 1.30;
        hb(W, tx, tp - 0.09, z0 + 0.05, 0.92, 0.18, 0.62, '#3d4f78', 0, FLAT, 0.4);   // trophy plinth
        mCyl(W, tx, z0 + 0.05, tp, tp + 0.12, 0.32, 0.26, 14, cA('#ffe066', 2), FLAT, 0.4, true, false);
        mCyl(W, tx, z0 + 0.05, tp + 0.12, tp + 0.34, 0.07, 0.07, 10, cA('#ffd34d', 2), FLAT, 0.4, false, false);
        mCyl(W, tx, z0 + 0.05, tp + 0.34, tp + 0.70, 0.13, 0.30, 16, cA('#ffd34d', 2), FLAT, 0.4, false, false);
        mSphere(W, tx, tp + 0.78, z0 + 0.05, 0.13, 3, 8, cA('#fff3b0', 2), FLAT, 1);
        mRing(W, tx, z0 + 0.05, tp + 0.02, 0.44, 0.54, 16, cA(i === 1 ? '#fff3b0' : '#7fe4ff', 2), FLAT, 0);
        hb(W, tx, 3.60, z0 + 0.10, 0.5, 0.06, 0.24, '#f2f8ff', 2, FLAT, 0.3);          // spot beam
      });
      colBox(0, z0, 6.9, 1.4, 3.6, 0);
    })();

    /* 10g. pennant strings across the upper hall (celebration bunting) */
    (function () {
      var cols2 = ['#43e2ff', '#ffd34d', '#ff5c7a', '#6bff9e', '#b28cff', '#ffffff'];
      function bunting(z, y, halfW, n) {
        for (var i = 0; i < n; i++) {
          var xc = -halfW + (2 * halfW) * (i + 0.5) / n;
          var w = (2 * halfW / n) * 0.70, h = 0.95 + (i % 3) * 0.14;
          var cc = cA(cols2[i % cols2.length], 1);
          mQuad(W, [xc - w / 2, y, z], [xc + w / 2, y, z], [xc, y - h, z], [xc, y - h, z], cc, FLAT, null);
        }
        hb(W, 0, y + 0.07, z, halfW * 2 + 0.6, 0.05, 0.05, '#9fc0e8', 1, FLAT, 0.3);
      }
      bunting(-17.55, 17.7, 15.6, 11);
      bunting(-5.85, 17.4, 15.6, 11);
      bunting(5.85, 17.4, 15.6, 11);
      bunting(17.55, 17.7, 15.6, 11);
    })();

    /* 10h. floor gloss — crisp white / gold / cyan court rails so the bright slate floor reads like a lit arena court */
    (function () {
      var wh = cA('#eaf4ff', 1), gd2 = cA('#ffd34d', 1), cy2 = cA('#7fe8ff', 1);
      mRing(W, FC.x, FC.z, 0.022, 9.2, 9.42, 64, wh, FLAT, 0);                  // compass ring around the plaza
      mRing(W, FC.x, FC.z, 0.026, 9.55, 9.70, 64, cy2, FLAT, 0);
      [-1, 1].forEach(function (s) {
        frect(W, s * 3.1 - 0.07, -1.2, s * 3.1 + 0.07, 6.5, 0.03, gd2);          // launch lane (gold)
        frect(W, s * 3.55 - 0.05, -1.2, s * 3.55 + 0.05, 6.5, 0.03, cy2);        // launch lane (cyan)
      });
      // white perimeter court line just inside the concourse band
      frect(W, -38.7, -38.7, 38.7, -38.6, 0.022, wh);
      frect(W, -38.7, 38.6, 38.7, 38.7, 0.022, wh);
      frect(W, -38.7, -38.7, -38.6, 38.7, 0.022, wh);
      frect(W, 38.6, -38.7, 38.7, 38.7, 0.022, wh);
    })();

    return {
      id: 'hub', name: '3D 로비', sub: 'LIVE HUB', half: HALF, height: 24,
      boxes: B, hideBoxes: true, rawVerts: W, glassVerts: Ga, pads: [],
      spawns: { 0: [{ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw }], 1: [] },
      sky: { top: '#14306c', horizon: '#3f86e0', stars: 0.5, clouds: 0.26, sun: [0.72, 0.82], sunCol: '#a7d8ff', sunPow: 1.25 },
      fog: { color: '#1b2d52', density: 0.0009 }, light: [0.35, 0.85, 0.40],
      mini: { floor: '#1c222e', wall: '#3a4658', pad: '#ffd34d', accent: '#43e2ff' }
    };
  }

  /* ============================================================
     VS DUEL PAD STATE (v10.0 logic kept 100%: step on → light up → opponent on the mirror pad → 3·2·1 → PvP)
     ============================================================ */
  var DUEL = { padId: '', team: -1, size: 0, active: false, ready: false, partnerId: '', scanT: 0 };
  function duelMirrorPad(pad) {
    return PADS_DUEL.filter(function (p) { return p.size === pad.size && p.team !== pad.team; })[0] || null;
  }
  function duelPadUiHtml() {
    var pad = PADS_DUEL.filter(function (p) { return p.id === DUEL.padId; })[0];
    if (!pad) return '';
    var label = pad.size + 'v' + pad.size;
    var h = '<div class="dpu-head"><span class="dpu-badge ' + (DUEL.team === 0 ? 'blue' : 'red') + '">' + (DUEL.team === 0 ? '🔵 BLUE' : '🔴 RED') + '</span><b>' + label + ' 대결 발판</b></div>';
    h += '<div class="dpu-status">' + (DUEL.partnerId ? '상대 입장! 곧 시작합니다…' : '1/2 대기 중… 상대를 기다리는 중') + '</div>';
    if (!DUEL.partnerId) h += '<button type="button" class="dpu-btn ai" data-dpu="ai">🤖 AI와 바로 ' + label + '</button>';
    h += '<button type="button" class="dpu-btn leave" data-dpu="leave">나가기</button>';
    return h;
  }
  function showDuelPadUi(show) {
    var el = $('hubDuelPadUi'); if (!el) return;
    if (!show || !DUEL.active) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.innerHTML = duelPadUiHtml();
    el.classList.remove('hidden');
  }
  function stepDuelPad(pad, on) {
    DUEL.padId = on ? pad.id : '';
    DUEL.team = on ? pad.team : -1;
    DUEL.size = on ? pad.size : 0;
    DUEL.active = on;
    DUEL.partnerId = '';
    DUEL.ready = false;
    DUEL.scanT = 0;
    if (HUB.ch && HUB.joined) { try { HUB.ch.syncPresence(hubPayload()); } catch (e) {} }
    showDuelPadUi(on);
    try { RA.Sfx.play(on ? 'buy' : 'deny'); } catch (e1) {}
  }
  function duelPadStartWith(pid) {
    if (!DUEL.active || DUEL.ready || !pid) return;
    DUEL.partnerId = pid;
    showDuelPadUi(true);
    try { RA.Sfx.play('go'); } catch (e0) {}
    if (String(myCid()) < String(pid)) {
      var code = (RA.PVP && RA.PVP.pairCode) ? RA.PVP.pairCode(myCid(), pid) : '';
      if (code) {
        DUEL.ready = true;
        try { HUB.ch.broadcast('hub_duel_pad_ready', { t: 'hub_duel_pad_ready', code: code, from: myCid(), to: pid }); } catch (e1) {}
        setTimeout(function () { if (DUEL.ready) leaveHubToDuel(code, true, ''); }, 2600); // 3·2·1
      }
    }
  }
  function onDuelPadReady(msg) {
    if (!DUEL.active || DUEL.ready || !msg || !msg.code) return;
    DUEL.ready = true;
    showDuelPadUi(true);
    setTimeout(function () { if (DUEL.ready) leaveHubToDuel(msg.code, false, ''); }, 1200);
  }
  function updateDuelPads(dt) {
    if (!DUEL.active || DUEL.partnerId) return;
    var now = Date.now();
    if (DUEL.scanT && now - DUEL.scanT < 450) return;
    DUEL.scanT = now;
    var myPad = PADS_DUEL.filter(function (p) { return p.id === DUEL.padId; })[0];
    if (!myPad) return;
    var opp = duelMirrorPad(myPad);
    Object.keys(HUB.players).forEach(function (id) {
      if (DUEL.partnerId) return;
      var p = HUB.players[id];
      if (p && p.padId === opp.id) duelPadStartWith(id);
    });
  }
  function onDuelPadAction(act) {
    if (act === 'leave') {
      // v12.0 — 2.5s re-entry cooldown so the pad UI doesn't instantly pop back up while still standing on the pad
      HUB.padReentryId = DUEL.padId || '';
      HUB.padReentryUntil = Date.now() + 2500;
      if (DUEL.active) stepDuelPad(PADS_DUEL.filter(function (p) { return p.id === DUEL.padId; })[0], false);
      showDuelPadUi(false);
    } else if (act === 'ai') {
      var size = DUEL.size || 1;
      if (G) {
        G.sel.mode = size === 1 ? 'duel' : 'team';
        G.sel.teamSize = size === 1 ? 3 : size;
        G.sel.map = ['sakura', 'arena', 'crossroads'][Math.floor(Math.random() * 3)];
      }
      try { RA.Sfx.play('go'); } catch (e) {}
      Hub.hardStop();
      try { RA.Core.startMatch({ skipPicker: true }); } catch (e2) {}
    }
  }

  /* ============================================================
     REALTIME (Supabase Realtime Presence + 10Hz Broadcast on realtime:hub:main)
     ============================================================ */
  function supaNick() { try { return (RA.Supa && RA.Supa.getNickname && RA.Supa.getNickname()) || ''; } catch (e) { return ''; } }
  function hubName() { return supaNick() || '플레이어'; }
  function myCid() { try { if (RA.PVP && RA.PVP.myCid) return RA.PVP.myCid(); } catch (e) {} return 'hub~' + Math.random().toString(36).slice(2, 7); }
  function myBadge() { try { if (RA.PVP && RA.PVP.myRole) return RA.PVP.myRole(); } catch (e) {} return ''; }
  function myAv() { try { if (RA.Avatar3D && RA.Avatar3D.myCompact) return RA.Avatar3D.myCompact(); } catch (e) {} return null; }
  function hubPayload() {
    var py = { kind: 'hub', id: myCid(), pid: (RA.Supa && RA.Supa.playerId) ? RA.Supa.playerId() : '', name: hubName(), badge: myBadge(), av: myAv(), rk: (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze', x: r2(HUB.pos.x), z: r2(HUB.pos.z) };
    if (DUEL.active) { py.padId = DUEL.padId; py.padTeam = DUEL.team; py.padSize = DUEL.size; } // VS pad occupancy
    return py;
  }
  function ensureChannel() {
    if (HUB.ch) return HUB.ch;
    if (!RA.PVP || !RA.PVP.Channel) return null;
    var ch = HUB.ch = new RA.PVP.Channel('hub:main', { presenceKey: myCid() });
    ch.on('joined', function () { HUB.joined = true; ch.syncPresence(hubPayload()); });
    ch.on('presence', onPresence);
    ch.on('b:hub_pos', onPosMsg);
    ch.on('b:hub_emote', onHubEmote);
    ch.on('b:hub_duel_invite', onDuelInvite);
    ch.on('b:hub_duel_accept', onDuelAccept);
    ch.on('b:hub_duel_pad_ready', onDuelPadReady);
    ch.on('b:hub_duel_decline', onDuelDecline);
    ch.on('closed', function () { HUB.joined = false; });
    ch.subscribe();
    return ch;
  }
  function leaveChannel() {
    if (!HUB.ch) return;
    try { HUB.ch.leave(); } catch (e) {}
    HUB.ch = null; HUB.joined = false; HUB.players = {}; HUB.myMetaSig = '';
  }
  Hub.refreshPresence = function () {
    if (!HUB.active || !HUB.ch) return;
    try { HUB.ch.syncPresence(hubPayload()); } catch (e) {}
  };
  /* v12.0 — modal closed: 2.2s portal/pad re-entry cooldown + safe nudge (keeps "안 열림/못 나감" both at 0) */
  Hub.onSheetClosed = function () {
    if (!HUB.active) return;
    var now = Date.now();
    HUB.portalCdUntil = now + 2200;
    HUB.portalCdId = HUB.nearId || '';
    // if the player happens to stand on a duel pad, nudge them off so the pad UI doesn't pop back up immediately
    if (DUEL.active) {
      var pad = PADS_DUEL.filter(function (p) { return p.id === DUEL.padId; })[0];
      if (pad) {
        var dx = HUB.pos.x - pad.x, dz = HUB.pos.z - pad.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
        var out = pad.rad + 1.2;
        HUB.pos.x = pad.x + dx / d * out; HUB.pos.z = pad.z + dz / d * out;
        HUB.pos.x = clamp(HUB.pos.x, -(WALL - 0.9), WALL - 0.9); HUB.pos.z = clamp(HUB.pos.z, -(WALL - 0.9), WALL - 0.9);
      }
      HUB.padReentryId = DUEL.padId || '';
      HUB.padReentryUntil = now + 2500;
      stepDuelPad(null, false);
    }
    var pr = $('hubPrompt'); if (pr) pr.classList.add('hidden');
  };
  function onPresence() {
    var ch = HUB.ch; if (!ch) return;
    var list = ch.list().filter(function (m) { return m && m.kind === 'hub' && m.id; });
    var seen = {}, me = myCid();
    list.forEach(function (m) {
      seen[m.id] = 1;
      if (m.id === me) return;
      var cur = HUB.players[m.id];
      if (!cur) {
        HUB.players[m.id] = {
          id: m.id, name: m.name || '플레이어', badge: m.badge || '', av: m.av || null, rk: m.rk || 'bronze',
          x: +m.x || 0, y: 0, z: +m.z || 0, yaw: 0, tx: +m.x || 0, ty: 0, tz: +m.z || 0, tyaw: 0,
          walk: Math.random() * 6, moving: 0, moveB: 0, lastT: Date.now(), emoteId: '', emoteUntil: 0, padId: m.padId || '', padTeam: (m.padTeam != null) ? m.padTeam : null
        };
      } else {
        cur.name = m.name || cur.name; cur.badge = m.badge || ''; if (m.av) cur.av = m.av; cur.rk = m.rk || cur.rk || 'bronze';
        cur.padId = m.padId || ''; cur.padTeam = (m.padTeam != null) ? m.padTeam : null;
      }
    });
    Object.keys(HUB.players).forEach(function (id) { if (!seen[id]) delete HUB.players[id]; });
    paintOnlineCount();
    syncPlayerLabels();
  }
  function onPosMsg(m) {
    if (!m || !m.id || m.id === myCid()) return;
    var p = HUB.players[m.id]; if (!p) return;
    p.tx = +m.x || 0; p.ty = +m.y || 0; p.tz = +m.z || 0; p.tyaw = +m.yaw || 0; p.moving = m.mv ? 1 : 0; p.lastT = Date.now();
  }
  /* emote broadcast sync: remote players' avatars play the same R6 emote animation */
  function onHubEmote(m) {
    if (!HUB.active || !m || !m.id || m.id === myCid() || !m.em) return;
    var p = HUB.players[m.id]; if (!p) return;
    p.emoteId = String(m.em);
    p.emoteUntil = Date.now() + ((RA.Emotes && RA.Emotes.DUR) ? RA.Emotes.DUR * 1000 : 3000);
  }
  window.addEventListener('ra:emote', function (ev) {
    try {
      if (!HUB.active || !HUB.ch || !HUB.joined) return;
      var id = ev && ev.detail && ev.detail.id; if (!id) return;
      HUB.ch.broadcast('hub_emote', { t: 'hub_emote', id: myCid(), em: id, at: Date.now() });
    } catch (e) {}
  });

  /* ============================================================
     PROXIMITY ⚔️ 1v1 DUEL INVITE (walk close → 신청 → 수락 → both pulled into a 1v1 room)
     ============================================================ */
  function setDuelTarget(p) {
    var id = p ? p.id : '';
    if (id === HUB.duel.targetId) { if (p) HUB.duel.target = p; return; }
    HUB.duel.targetId = id; HUB.duel.target = p || null;
    var btn = $('hubDuelBtn'); if (!btn) return;
    if (p) {
      btn.innerHTML = '<span class="hdb-ic">⚔️</span><span class="hdb-tx"><small>가까이 있는 플레이어</small><b>1v1 신청</b></span><em>' + escHtml(p.name) + '</em>';
      btn.classList.remove('hidden');
    } else btn.classList.add('hidden');
  }
  function sendDuelInvite() {
    var t = HUB.duel.target;
    if (!t || !HUB.ch || !HUB.joined) return;
    var now = Date.now();
    if (now - (HUB.duel.sentAt || 0) < 3500) { try { if (RA.Core && RA.Core.toast) RA.Core.toast('잠시 후 다시 신청할 수 있어요'); } catch (e) {} return; }
    HUB.duel.sentAt = now;
    var elig = (RA.PVP && RA.PVP.eligibleMaps) ? RA.PVP.eligibleMaps(1) : ['sakura'];
    if (!elig.length) elig = ['sakura'];
    var mapId = elig[Math.floor(Math.random() * elig.length)];
    var code = (RA.PVP && RA.PVP.pairCode) ? RA.PVP.pairCode(myCid(), t.id) : '';
    if (!code) return;
    HUB.duel.outgoing = { code: code, mapId: mapId, to: t.id, at: now };
    try { HUB.ch.broadcast('hub_duel_invite', { t: 'hub_duel_invite', code: code, mapId: mapId, from: myCid(), fromName: hubName(), to: t.id }); } catch (e1) {}
    try { RA.Sfx.play('go'); } catch (e2) {}
    try { if (RA.Core && RA.Core.toast) RA.Core.toast('⚔️ 1v1 신청을 보냈어요! 수락을 기다리는 중...'); } catch (e3) {}
  }
  function showDuelInviteUI() {
    var el = $('hubDuelToast'); if (!el) return;
    var inv = HUB.duel.invite;
    if (!inv) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.innerHTML = '<span class="hdt-ic">⚔️</span><span class="hdt-tx"><small>1v1 대결 신청</small><b>' + escHtml(inv.fromName) + '</b></span>' +
      '<button type="button" class="hdt-btn yes" data-duel-act="accept">수락</button><button type="button" class="hdt-btn no" data-duel-act="decline">거절</button>';
    el.classList.remove('hidden');
    clearTimeout(HUB.duel.invTimer);
    HUB.duel.invTimer = setTimeout(function () { if (HUB.duel.invite === inv) { HUB.duel.invite = null; showDuelInviteUI(); } }, 12000);
  }
  function onDuelInvite(m) {
    if (!HUB.active || !m || !m.code || m.to !== myCid() || m.from === myCid()) return;
    if (HUB.duel.invite && Date.now() - HUB.duel.invite.at < 6000) return;
    HUB.duel.invite = { from: m.from, fromName: m.fromName || '플레이어', code: String(m.code).toUpperCase(), mapId: m.mapId || '', at: Date.now() };
    showDuelInviteUI();
    try { RA.Sfx.play('ui'); } catch (e) {}
  }
  function acceptDuel() {
    var inv = HUB.duel.invite; if (!inv) return;
    HUB.duel.invite = null; showDuelInviteUI();
    try { HUB.ch.broadcast('hub_duel_accept', { t: 'hub_duel_accept', code: inv.code, from: myCid(), to: inv.from, mapId: inv.mapId }); } catch (e) {}
    try { RA.Sfx.play('buy'); } catch (e1) {}
    leaveHubToDuel(inv.code, false, inv.mapId);
  }
  function declineDuel() {
    var inv = HUB.duel.invite; if (!inv) return;
    HUB.duel.invite = null; showDuelInviteUI();
    try { HUB.ch.broadcast('hub_duel_decline', { t: 'hub_duel_decline', from: myCid(), to: inv.from }); } catch (e) {}
    try { RA.Sfx.play('deny'); } catch (e1) {}
  }
  function onDuelAccept(m) {
    if (!HUB.active || !m || m.to !== myCid() || !m.code) return;
    var out = HUB.duel.outgoing;
    if (!out || out.code !== m.code) return;
    HUB.duel.outgoing = null;
    leaveHubToDuel(m.code, true, m.mapId || out.mapId);
  }
  function onDuelDecline(m) {
    if (!HUB.active || !m || m.to !== myCid()) return;
    HUB.duel.outgoing = null;
    try { if (RA.Core && RA.Core.toast) RA.Core.toast('1v1 신청이 거절되었습니다'); } catch (e) {}
  }
  function leaveHubToDuel(code, isCreator, mapId) {
    Hub.hardStop();
    try { if (RA.Core && RA.Core.toLobby) RA.Core.toLobby('online'); } catch (e) {}
    try { if (RA.Online && RA.Online.setTab) RA.Online.setTab('quick'); } catch (e2) {}
    setTimeout(function () { try { if (RA.PVP && RA.PVP.enterDuelRoom) RA.PVP.enterDuelRoom(code, isCreator, mapId); } catch (e3) {} }, 70);
  }
  Hub.sendDuelInvite = sendDuelInvite;

  /* ============================================================
     LEADERBOARD (in-world screen data)
     ============================================================ */
  function loadLeaderboard() {
    HUB.lbLoaded = false; HUB.lbErr = false;
    if (!(RA.Supa && RA.Supa.leaderboard)) { HUB.lbLoaded = true; HUB.lbErr = true; paintLbPanel(); return; }
    function done() { HUB.lbLoaded = true; paintLbPanel(); }
    try {
      RA.Supa.leaderboard('rp').then(function (d) {
        if (d && d.ok) {
          HUB.lb = (d.leaderboard || []).slice(0, 5).map(function (p) {
            return { nickname: String(p.nickname || '플레이어'), rp: Math.max(0, parseInt(p.rp, 10) || 0), wins: Math.max(0, parseInt(p.wins, 10) || 0) };
          });
        } else HUB.lbErr = true;
        done();
      }).catch(function () { HUB.lbErr = true; done(); });
    } catch (e) { HUB.lbErr = true; done(); }
  }
  function paintLbPanel() {
    var el = $('hubLbPanel'); if (!el) return;
    if (!HUB.lbLoaded) { el.innerHTML = '<div class="hlb-title">🏆 GLOBAL RANKING</div><div class="hlb-load">불러오는 중...</div>'; return; }
    var h = '<div class="hlb-title">🏆 GLOBAL RANKING</div>';
    if (!HUB.lb.length) h += '<div class="hlb-load">' + (HUB.lbErr ? '오프라인 · 랭킹을 불러올 수 없어요' : '아직 랭킹이 비어 있어요') + '</div>';
    HUB.lb.forEach(function (p, i) {
      var medal = ['🥇', '🥈', '🥉', '4', '5'][i];
      h += '<div class="hlb-row r' + i + '"><span class="hlb-rk">' + medal + '</span><b class="hlb-name">' + escHtml(p.nickname) + '</b><em>' + p.rp + ' RP</em></div>';
    });
    el.innerHTML = h;
  }
  function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function paintOnlineCount() {
    var n = 1 + Object.keys(HUB.players).length;
    var el = $('hubOnline');
    if (el) el.innerHTML = '<span class="hub-live-dot"></span>3D 로비 · <b>' + n + '</b>명 접속';
    HUB.onlineN = n;
  }

  /* ============================================================
     DOM LABELS (duel-set hologram signs + player nameplates + own emote bubble)
     ============================================================ */
  function buildDuelLabels() {
    var wrap = $('hubLabels'); if (!wrap) return;
    DUEL_SETS.forEach(function (s) {
      var d = document.createElement('div');
      d.className = 'hub-dlabel s' + s.size;
      d.dataset.duel = s.size + 'v' + s.size;
      d.innerHTML = '<b>' + s.size + 'v' + s.size + '</b><small><i class="bl">BLUE</i> vs <i class="rd">RED</i></small>';
      wrap.appendChild(d);
      HUB.duelLabels[s.size] = d;
    });
    // own emote bubble (floats above the avatar's head, clear of the R6 head & headgear)
    if (!HUB.ebubble) {
      var eb = document.createElement('div');
      eb.className = 'hub-ebubble hidden';
      wrap.appendChild(eb);
      HUB.ebubble = eb;
    }
  }
  function syncPlayerLabels() {
    var wrap = $('hubLabels'); if (!wrap) return;
    var ids = Object.keys(HUB.players);
    ids.forEach(function (id) {
      if (HUB.labels[id]) return;
      var d = document.createElement('div');
      d.className = 'hub-plr';
      wrap.appendChild(d);
      HUB.labels[id] = d;
    });
    Object.keys(HUB.labels).forEach(function (id) {
      if (HUB.players[id]) return;
      var d = HUB.labels[id]; if (d && d.parentNode) d.parentNode.removeChild(d);
      delete HUB.labels[id];
    });
  }
  function normProj(x, y, z, out) {
    if (!r) return false;
    if (!r.project(x, y, z, out)) return false;
    var cw = (r.canvas && r.canvas.clientWidth) || window.innerWidth || 1;
    var ch = (r.canvas && r.canvas.clientHeight) || window.innerHeight || 1;
    out.x = out.x / r.w * cw; out.y = out.y / r.h * ch;
    return true;
  }
  function updateLabels() {
    var vw = window.innerWidth, vh = window.innerHeight;
    // floating hologram signs above each VS duel set
    DUEL_SETS.forEach(function (s) {
      var el = HUB.duelLabels[s.size]; if (!el) return;
      var sy = 4.35 + Math.sin(HUB.time * 1.7 + s.size) * 0.08;
      if (!normProj(s.x, sy, (s.zb + s.zr) / 2, tmpP)) { el.style.display = 'none'; return; }
      if (tmpP.x < -80 || tmpP.x > vw + 80 || tmpP.y < 30 || tmpP.y > vh + 40) { el.style.display = 'none'; return; }
      var sc = clamp(tmpP.w * 0.022, 0.60, 0.86);
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-100%) scale(' + sc.toFixed(3) + ')';
      el.style.opacity = String(clamp(1.6 - tmpP.w * 0.012, 0.55, 1));
    });
    // player nameplates (raised above the chubby R6 head so they never overlap + emote icon when emoting)
    Object.keys(HUB.players).forEach(function (id) {
      var el = HUB.labels[id], p = HUB.players[id]; if (!el || !p) return;
      var rk = (RA.Core && RA.Core.rankBadge) ? RA.Core.rankBadge(p.rk || 'bronze', { name: false, size: 'sm' }) : '';
      var emR = (p.emoteId && Date.now() < (p.emoteUntil || 0)) ? p.emoteId : '';
      var emIt = emR && RA.Emotes && RA.Emotes.byId ? RA.Emotes.byId(emR) : null;
      if (!normProj(p.x, p.y + 2.74, p.z, tmpP)) { el.style.display = 'none'; return; }
      if (tmpP.x < 4 || tmpP.x > vw - 4 || tmpP.y < 4 || tmpP.y > vh - 4) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-100%)';
      var html = (p.badge === 'owner' ? '<i class="hpr-b owner">👑 OWNER</i>' : (p.badge === 'sub' ? '<i class="hpr-b sub">🛡️</i>' : '')) + rk + '<b>' + escHtml(p.name) + '</b>' + (emIt ? '<i class="hpr-em">' + emIt.icon + '</i>' : '');
      if (el._h !== html) { el._h = html; el.innerHTML = html; }
    });
    // own emote bubble (above own avatar, never on the head)
    if (HUB.ebubble) {
      var cur = (RA.Emotes && RA.Emotes.current) ? RA.Emotes.current() : '';
      var curIt = cur ? RA.Emotes.byId(cur) : null;
      if (!curIt) { HUB.ebubble.classList.add('hidden'); }
      else if (!normProj(HUB.pos.x, HUB.pos.y + 2.55, HUB.pos.z, tmpP)) { HUB.ebubble.classList.add('hidden'); }
      else {
        if (HUB.ebubble._ic !== curIt.icon) { HUB.ebubble._ic = curIt.icon; HUB.ebubble.innerHTML = '<span>' + curIt.icon + '</span>'; }
        HUB.ebubble.classList.remove('hidden');
        var bobY = Math.sin(HUB.time * 6) * 4;
        HUB.ebubble.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y + bobY) + 'px) translate(-50%,-100%)';
      }
    }
    // in-world GLOBAL RANKING screen text panel (fitted to the projected screen size)
    var lbp = $('hubLbPanel');
    if (lbp) {
      var lOk = normProj(BOARD.x, BOARD.y + BOARD.h * 0.5, BOARD.z + 0.45, tmpP) && normProj(BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h * 0.5, BOARD.z + 0.45, tmpQ);
      var topP = { x: 0, y: 0, w: 0 }, botP = { x: 0, y: 0, w: 0 };
      var vOk = lOk && normProj(BOARD.x, BOARD.y + BOARD.h, BOARD.z + 0.45, topP) && normProj(BOARD.x, BOARD.y, BOARD.z + 0.45, botP);
      if (!vOk || tmpP.x < -150 || tmpP.x > vw + 150 || tmpP.y < 0 || tmpP.y > vh + 100) lbp.style.display = 'none';
      else {
        lbp.style.display = '';
        var pxW = Math.abs((tmpQ.x - tmpP.x) * 2);   // full screen width in CSS px
        var pxH = Math.abs(botP.y - topP.y);         // full screen height in CSS px
        // DOM panel base box ≈ 420 × 250 px → fit inside the projected 3D screen (never spills past it)
        var scale = clamp(Math.min(pxW / 420, pxH / 236), 0.24, 1.9);
        lbp.style.left = Math.round(tmpP.x) + 'px';
        lbp.style.top = Math.round(tmpP.y) + 'px';
        lbp.style.transform = 'translate(-50%,-50%) scale(' + scale.toFixed(3) + ')';
        lbp.style.opacity = String(clamp(1.7 - tmpP.w * 0.008, 0.55, 1));
      }
    }
  }

  /* ============================================================
     INPUT (touch joystick / look drag / jump button + WASD keyboard)
     ============================================================ */
  function bindInput() {
    if (HUB.bound) return;
    HUB.bound = true;
    var stickZone = $('hubStickZone'), lookZone = $('hubLookZone');
    if (stickZone) {
      stickZone.addEventListener('pointerdown', function (e) {
        if (!HUB.active || document.body.classList.contains('sheet-open')) return;
        e.preventDefault();
        HUB.stick.id = e.pointerId; HUB.stick.active = true;
        HUB.stick.ox = e.clientX; HUB.stick.oy = e.clientY; HUB.stick.dx = 0; HUB.stick.dy = 0;
        try { stickZone.setPointerCapture(e.pointerId); } catch (e1) {}
        var base = $('hubStickBase');
        if (base) { base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); }
      });
      stickZone.addEventListener('pointermove', function (e) {
        if (!HUB.stick.active || e.pointerId !== HUB.stick.id) return;
        var dx = e.clientX - HUB.stick.ox, dy = e.clientY - HUB.stick.oy;
        var len = Math.sqrt(dx * dx + dy * dy), max = 46;
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        HUB.stick.dx = dx / max; HUB.stick.dy = dy / max;
        var knob = $('hubStickKnob');
        if (knob) { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
      });
      function stickEnd(e) {
        if (e.pointerId !== HUB.stick.id) return;
        HUB.stick.active = false; HUB.stick.id = null; HUB.stick.dx = 0; HUB.stick.dy = 0;
        var base = $('hubStickBase'); if (base) base.classList.remove('on');
        var knob = $('hubStickKnob'); if (knob) knob.style.transform = '';
      }
      stickZone.addEventListener('pointerup', stickEnd);
      stickZone.addEventListener('pointercancel', stickEnd);
    }
    if (lookZone) {
      lookZone.addEventListener('pointerdown', function (e) {
        if (!HUB.active || document.body.classList.contains('sheet-open')) return;
        e.preventDefault();
        HUB.look.id = e.pointerId; HUB.look.active = true; HUB.look.x = e.clientX; HUB.look.y = e.clientY;
        try { lookZone.setPointerCapture(e.pointerId); } catch (e1) {}
      });
      lookZone.addEventListener('pointermove', function (e) {
        if (!HUB.look.active || e.pointerId !== HUB.look.id) return;
        var dx = e.clientX - HUB.look.x, dy = e.clientY - HUB.look.y;
        HUB.look.x = e.clientX; HUB.look.y = e.clientY;
        HUB.yaw += dx * 0.0075;
        HUB.pitch = clamp(HUB.pitch - dy * 0.0055, -0.95, 0.5);
      });
      function lookEnd(e) { if (e.pointerId !== HUB.look.id) return; HUB.look.active = false; HUB.look.id = null; }
      lookZone.addEventListener('pointerup', lookEnd);
      lookZone.addEventListener('pointercancel', lookEnd);
    }
    // PC: drag anywhere on the canvas/HUD background to orbit the camera
    var hubEl = $('hub');
    if (hubEl) {
      hubEl.addEventListener('pointerdown', function (e) {
        if (!HUB.active || e.pointerType === 'touch') return;
        if (e.target && e.target.closest && e.target.closest('button, input, #chatDrawer, #chatFab, #hubLbPanel, #hubPrompt')) return;
        HUB.look.id = e.pointerId; HUB.look.active = true; HUB.look.x = e.clientX; HUB.look.y = e.clientY;
        try { hubEl.setPointerCapture(e.pointerId); } catch (e1) {}
      });
      hubEl.addEventListener('pointermove', function (e) {
        if (!HUB.look.active || e.pointerId !== HUB.look.id || e.pointerType === 'touch') return;
        if (HUB.stick && HUB.stick.active) return;
        var dx = e.clientX - HUB.look.x, dy = e.clientY - HUB.look.y;
        HUB.look.x = e.clientX; HUB.look.y = e.clientY;
        HUB.yaw += dx * 0.0065;
        HUB.pitch = clamp(HUB.pitch - dy * 0.0045, -0.95, 0.5);
      });
      hubEl.addEventListener('pointerup', function (e) { if (e.pointerId === HUB.look.id && e.pointerType !== 'touch') { HUB.look.active = false; HUB.look.id = null; } });
    }
    // keyboard
    window.addEventListener('keydown', function (e) {
      if (!HUB.active) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
      if (document.body.classList.contains('sheet-open')) return; // sheets own the keyboard while open
      HUB.keys[e.code] = true;
      if (e.code === 'Space') { HUB.jumpQueued = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', function (e) { if (HUB.keys[e.code]) HUB.keys[e.code] = false; });
    var jumpBtn = $('hubJumpBtn');
    if (jumpBtn) jumpBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); if (HUB.active) HUB.jumpQueued = true; });
    var exitBtn = $('hubExit');
    if (exitBtn) exitBtn.addEventListener('click', function () { try { RA.Sfx.play('ui'); } catch (e) {} Hub.exit('play'); });
    var duelBtn = $('hubDuelBtn');
    if (duelBtn) duelBtn.addEventListener('click', function (e) { e.preventDefault(); sendDuelInvite(); });
    var dpu = $('hubDuelPadUi');
    if (dpu) dpu.addEventListener('click', function (e) {
      var b2 = e.target && e.target.closest ? e.target.closest('[data-dpu]') : null;
      if (!b2) return;
      e.preventDefault();
      onDuelPadAction(b2.getAttribute('data-dpu'));
    });
    var duelToast = $('hubDuelToast');
    if (duelToast) duelToast.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-duel-act]') : null;
      if (!b) return;
      e.preventDefault();
      if (b.getAttribute('data-duel-act') === 'accept') acceptDuel(); else declineDuel();
    });
    /* bottom dock (⚔️ 매치 · 🔫 무기고 · 🧍 아바타 · 🏆 랭킹 · ⚙️ 설정) — v12.0 navigation */
    var dock = $('hubDock');
    if (dock) dock.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-dock]') : null;
      if (!b) return;
      e.preventDefault();
      try { RA.Sfx.play('ui'); } catch (e1) {}
      var act = b.getAttribute('data-dock');
      if (act === 'match') { if (RA.Core && RA.Core.openMatchSheet) RA.Core.openMatchSheet(); }
      else if (act === 'armory') { if (RA.Core && RA.Core.openSheet) RA.Core.openSheet('armory', { armoryTab: 'skins' }); }
      else if (act === 'avatar') { if (RA.Core && RA.Core.openSheet) RA.Core.openSheet('armory', { armoryTab: 'avatar' }); }
      else if (act === 'rank') { if (RA.Core && RA.Core.openSheet) RA.Core.openSheet('online', { onlineTab: 'ranking' }); }
      else if (act === 'settings') { if (RA.Core && RA.Core.openSettings) RA.Core.openSettings(false); }
    });
    /* v12.0 — 🎯 사격장 quick button (one-tap training range) */
    var trBtn = $('hubTrainBtn');
    if (trBtn) trBtn.addEventListener('click', function (e) {
      e.preventDefault();
      try { RA.Sfx.play('go'); } catch (e1) {}
      if (G) { G.sel.mode = 'train'; G.sel.map = 'arena'; }
      try { RA.Core.startMatch({ skipPicker: true }); } catch (e2) {}
    });
    /* 😊 이모트 toggle → small popup above the toggle */
    var emT = $('hubEmoteToggle'), emB = $('hubEmoteBar');
    if (emT && emB) emT.addEventListener('click', function (e) {
      e.preventDefault();
      var open = emB.classList.contains('hidden');
      emB.classList.toggle('hidden', !open);
      emT.classList.toggle('open', open);
      emT.setAttribute('aria-expanded', open ? 'true' : 'false');
      try { RA.Sfx.play('ui'); } catch (e1) {}
    });
  }

  /* ============================================================
     ENTER / EXIT
     ============================================================ */
  Hub.enter = function () {
    G = RA.G; if (!G) return;
    if (HUB.active || G.screen === 'game') return;
    r = (RA.Core && RA.Core.getRenderer) ? RA.Core.getRenderer() : null;
    if (!r) return;
    HUB.active = true;
    try { if (RA.Sfx && RA.Sfx.init) RA.Sfx.init(); } catch (e0) {}
    if (!HUB.map) HUB.map = buildHubMap();
    r.setMap(HUB.map);
    // hide menu screens
    ['lobby', 'armory', 'quests', 'online'].forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); });
    var hud = $('hud'); if (hud) hud.classList.add('hidden');
    ['modal', 'mapPickModal', 'matchLoadoutModal'].forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); });
    var hub = $('hub'); if (hub) hub.classList.remove('hidden');
    document.body.classList.add('in-hub');
    G.screen = 'hub';
    try { if (RA.Core && RA.Core.syncCursor) RA.Core.syncCursor(); } catch (e1) {}
    // reset spawn
    HUB.pos.x = SPAWN.x; HUB.pos.y = 0; HUB.pos.z = SPAWN.z; HUB.vel.x = 0; HUB.vel.y = 0; HUB.vel.z = 0;
    HUB.yaw = SPAWN.yaw; HUB.pitch = SPAWN.pitch; HUB.onGround = true; HUB.moving = 0; HUB.animMove = 0; HUB.near = null; HUB.nearId = '';
    HUB.lastTs = 0; HUB.lastSend = 0; HUB.lastPresence = 0; HUB.padCd = 0; HUB.portalCdUntil = 0; HUB.portalCdId = '';
    HUB.duel.target = null; HUB.duel.targetId = ''; HUB.duel.invite = null; HUB.duel.outgoing = null; HUB.duel.sentAt = 0;
    DUEL.padId = ''; DUEL.team = -1; DUEL.size = 0; DUEL.active = false; DUEL.ready = false; DUEL.partnerId = '';
    showDuelPadUi(false);
    var hdb = $('hubDuelBtn'); if (hdb) hdb.classList.add('hidden');
    var hdt = $('hubDuelToast'); if (hdt) { hdt.classList.add('hidden'); hdt.innerHTML = ''; }
    HUB.myMetaSig = JSON.stringify([hubName(), myBadge(), myAv(), (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze']);
    bindInput();
    if (!HUB.labelsBuilt) { HUB.labelsBuilt = true; buildDuelLabels(); }
    HUB.lb = []; HUB.lbLoaded = false;
    paintLbPanel(); paintOnlineCount();
    loadLeaderboard();
    var ch = ensureChannel();
    if (ch) { try { ch.syncPresence(hubPayload()); } catch (e2) {} }
    try { if (RA.Mod && RA.Mod.push) RA.Mod.push(); } catch (eModP) {}   /* v16.0 — online where=3D 로비 */
    var pr = $('hubPrompt'); if (pr) pr.classList.add('hidden');
    if (RA.Chat && RA.Chat.syncChrome) { try { RA.Chat.syncChrome(); } catch (e3) {} }
    var tip = $('hubTip');
    if (tip) { tip.classList.remove('fade'); tip.classList.remove('hidden'); clearTimeout(Hub._tipT); Hub._tipT = setTimeout(function () { if (tip) tip.classList.add('fade'); }, 5200); }
    return true;
  };
  Hub.hardStop = function () {
    if (HUB.active) { HUB.active = false; leaveChannel(); }
    try { if (RA.Mod && RA.Mod.push) RA.Mod.push(); } catch (eModP2) {}   /* v16.0 — online where update */
    document.body.classList.remove('in-hub');
    var hub = $('hub'); if (hub) hub.classList.add('hidden');
    var pr = $('hubPrompt'); if (pr) pr.classList.add('hidden');
    var hdb2 = $('hubDuelBtn'); if (hdb2) hdb2.classList.add('hidden');
    var hdt2 = $('hubDuelToast'); if (hdt2) { hdt2.classList.add('hidden'); hdt2.innerHTML = ''; }
    HUB.duel.target = null; HUB.duel.targetId = ''; HUB.duel.invite = null;
    DUEL.padId = ''; DUEL.team = -1; DUEL.size = 0; DUEL.active = false; DUEL.ready = false; DUEL.partnerId = '';
    showDuelPadUi(false);
    if (HUB.duel.invTimer) { clearTimeout(HUB.duel.invTimer); HUB.duel.invTimer = 0; }
    if (HUB.labels) { Object.keys(HUB.labels).forEach(function (id) { var d = HUB.labels[id]; if (d && d.parentNode) d.parentNode.removeChild(d); }); HUB.labels = {}; }
  };
  Hub.exit = function (tab) {
    if (!HUB.active) return;
    Hub.hardStop();
    G = RA.G;
    if (G) G.screen = 'lobby';
    try { if (RA.Core && RA.Core.toLobby) RA.Core.toLobby(tab === 'online' ? 'online' : 'play'); } catch (e) {}
  };
  Hub.isActive = function () { return !!HUB.active; };

  /* ============================================================
     PER-FRAME UPDATE + RENDER (called from Core loop while G.screen === 'hub')
     ============================================================ */
  Hub.frame = function (ts) {
    if (!HUB.active || !r) return;
    if (!HUB.lastTs) { HUB.lastTs = ts; return; }
    var dt = Math.min(0.05, (ts - HUB.lastTs) / 1000);
    HUB.lastTs = ts;
    HUB.time += dt;
    var sheetOpen = document.body.classList.contains('sheet-open');
    if (!sheetOpen) updateMove(dt); else { HUB.moving = 0; HUB.animMove = (HUB.animMove || 0) * Math.max(0, 1 - dt * 10); HUB.stick.dx = 0; HUB.stick.dy = 0; }
    updateRemote(dt);
    renderHub();
    updateLabels();
  };

  function updateMove(dt) {
    var k = HUB.keys;
    var f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + (-HUB.stick.dy);
    var s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + (HUB.stick.dx);
    var len = Math.sqrt(f * f + s * s);
    if (len > 1) { f /= len; s /= len; }
    var moving = Math.min(1, len) > 0.08 ? 1 : 0;
    HUB.moving = moving;
    var shiftK = (k.ShiftLeft || k.ShiftRight) ? 1 : 0;
    // v12.0 — smooth speed-proportional walk blend (decays to 0 when stopping; run = full amplitude)
    var animTarget = moving ? (shiftK ? 1.0 : 0.82) * Math.min(1, len) : 0;
    HUB.animMove = (HUB.animMove || 0) + (animTarget - (HUB.animMove || 0)) * Math.min(1, dt * 12);
    if (HUB.animMove < 0.004) HUB.animMove = 0;
    var spd = shiftK ? 7.6 : 5.5;
    var sy = Math.sin(HUB.yaw), cy = Math.cos(HUB.yaw);
    var mx = (sy * f + cy * s) * spd * dt;
    var mz = (-cy * f + sy * s) * spd * dt;
    var px0 = HUB.pos.x, pz0 = HUB.pos.z;                       // v14.0 — stride phase follows the real displacement
    if (mx || mz) {
      if (RA.Core && RA.Core.moveXZ) RA.Core.moveXZ(HUB.map, HUB.pos, mx, mz, 0.42, 1.8, HUB.pos.y, 0.55);
      else { HUB.pos.x += mx; HUB.pos.z += mz; }
    }
    // glowing jump pads bounce you high!
    HUB.padCd = Math.max(0, (HUB.padCd || 0) - dt);
    if (HUB.onGround && HUB.padCd <= 0 && HUB.pos.y < 1.0) {
      for (var pd2 = 0; pd2 < PADS.length; pd2++) {
        var pdw = PADS[pd2], pdx2 = HUB.pos.x - pdw.x, pdz2 = HUB.pos.z - pdw.z;
        if (pdx2 * pdx2 + pdz2 * pdz2 < pdw.r * pdw.r) {
          HUB.vel.y = pdw.power; HUB.onGround = false; HUB.padCd = 0.5;
          try { RA.Sfx.play('padWhoosh'); } catch (ePd) {}
          break;
        }
      }
    }
    // proximity ⚔️ 1v1 신청: nearest real player within 3.4m
    var nearPl = null, nearD = 3.4;
    Object.keys(HUB.players).forEach(function (pid) {
      var pp = HUB.players[pid]; if (!pp) return;
      var ddx = HUB.pos.x - pp.x, ddz = HUB.pos.z - pp.z, dd = Math.sqrt(ddx * ddx + ddz * ddz);
      if (dd < nearD) { nearD = dd; nearPl = pp; }
    });
    setDuelTarget(nearPl);
    // ⚔️ VS duel pads: standing anywhere on the glowing pad lights it up (mirror-pad occupancy via presence)
    var onPad = null;
    if (!document.body.classList.contains('sheet-open')) {
      var pnow = Date.now();
      for (var dp = 0; dp < PADS_DUEL.length; dp++) {
        var dwp = PADS_DUEL[dp], ddx2 = HUB.pos.x - dwp.x, ddz2 = HUB.pos.z - dwp.z;
        if (ddx2 * ddx2 + ddz2 * ddz2 < dwp.rad * dwp.rad && HUB.pos.y < 1.2) {
          if (pnow < HUB.padReentryUntil && HUB.padReentryId === dwp.id) continue;   // cooldown after 나가기
          onPad = dwp; break;
        }
      }
      if (onPad) { HUB.padReentryId = ''; HUB.padReentryUntil = 0; }
    }
    if (onPad && (!DUEL.active || DUEL.padId !== onPad.id)) stepDuelPad(onPad, true);
    else if (!onPad && DUEL.active) stepDuelPad(onPad, false);
    updateDuelPads(dt);
    // jump + gravity
    if (HUB.jumpQueued) {
      HUB.jumpQueued = false;
      if (HUB.onGround) { HUB.vel.y = 8.8; HUB.onGround = false; try { RA.Sfx.play('jump'); } catch (e0) {} }
    }
    HUB.vel.y -= 25 * dt;
    var ny = HUB.pos.y + HUB.vel.y * dt;
    var ground = RA.Core && RA.Core.supportAt ? RA.Core.supportAt(HUB.map, HUB.pos.x, HUB.pos.z, HUB.pos.y + 0.7) : 0;
    if (HUB.onGround && HUB.vel.y <= 0) {
      if (Math.abs(ground - HUB.pos.y) < 0.6) { HUB.pos.y = ground; HUB.vel.y = 0; }
      else if (ground < HUB.pos.y - 0.05) { HUB.onGround = false; HUB.pos.y = ny; }
    } else if (ny <= ground && HUB.vel.y <= 0) {
      HUB.pos.y = ground; HUB.vel.y = 0; HUB.onGround = true;
    } else {
      HUB.pos.y = ny;
    }
    if (HUB.pos.y < -3) { HUB.pos.x = SPAWN.x; HUB.pos.z = SPAWN.z; HUB.pos.y = 0; HUB.vel.y = 0; }
    // parkour course: reaching the top platform opens the daily treasure (once per day, localStorage)
    HUB.pkFxT = Math.max(0, (HUB.pkFxT || 0) - dt);
    HUB.pkCd = Math.max(0, (HUB.pkCd || 0) - dt);
    if (HUB.pkCd <= 0 && HUB.onGround) {
      var pkdx = HUB.pos.x - PK_TOP.x, pkdz = HUB.pos.z - PK_TOP.z;
      if (pkdx * pkdx + pkdz * pkdz < 1.65 * 1.65 && HUB.pos.y > PK_TOP.y - 0.4) {
        HUB.pkCd = 2.6;
        tryOpenChest();
      }
    }
    // parkour progress (which step the player currently stands on)
    var pkNow = 0;
    for (var pki = 0; pki < PARKOUR.length; pki++) {
      var pkk = PARKOUR[pki], pdx = HUB.pos.x - pkk.x, pdz = HUB.pos.z - pkk.z;
      if (pdx * pdx + pdz * pdz < 1.6 * 1.6 && Math.abs(HUB.pos.y - pkk.y) < 0.45) pkNow = pki + 1;
    }
    if (pkNow !== HUB.pkStep) {
      HUB.pkStep = pkNow;
      if (pkNow > 0) { try { if (RA.Core && RA.Core.questEvent) RA.Core.questEvent('lobby', 'parkour'); } catch (ePk1) {} }
      var pkp = $('hubParkourProg');
      if (pkp) { if (pkNow > 0) { pkp.textContent = '🏃 파쿠르 ' + pkNow + ' / ' + PARKOUR.length; pkp.classList.remove('hidden'); } else pkp.classList.add('hidden'); }
    }
    // walk animation phase (v14.0) — advanced by the distance actually travelled ÷ stride length, so the planted foot never slides;
    // walking at 5.5 m/s gives ~3 steps/s, sprinting at 7.6 m/s ~3.5 steps/s, and the phase freezes the moment you stop.
    var mvd = Math.sqrt((HUB.pos.x - px0) * (HUB.pos.x - px0) + (HUB.pos.z - pz0) * (HUB.pos.z - pz0));
    if (mvd > 0.0005) HUB.walk += mvd * (RA.Avatar3D && RA.Avatar3D.cycleRate ? RA.Avatar3D.cycleRate(HUB.animMove || 0) : 3.4);
    // rectangular hall boundary: keep the player inside the walls
    var lim = WALL - 0.9;
    HUB.pos.x = clamp(HUB.pos.x, -lim, lim);
    HUB.pos.z = clamp(HUB.pos.z, -lim, lim);
    // broadcast own position @10Hz + periodic presence refresh
    var now = Date.now();
    if (HUB.ch && HUB.joined && now - HUB.lastSend >= 100) {
      HUB.lastSend = now;
      try {
        HUB.ch.broadcast('hub_pos', { t: 'hub_pos', id: myCid(), x: r2(HUB.pos.x), y: r2(HUB.pos.y), z: r2(HUB.pos.z), yaw: r3(HUB.yaw), mv: HUB.moving });
      } catch (e1) {}
    }
    if (HUB.ch && now - HUB.lastPresence >= 1500) {
      HUB.lastPresence = now;
      var sig = JSON.stringify([hubName(), myBadge(), myAv(), (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze']);
      if (sig !== HUB.myMetaSig) { HUB.myMetaSig = sig; try { HUB.ch.syncPresence(hubPayload()); } catch (e2) {} }
    }
  }

  function updateRemote(dt) {
    var now = Date.now();
    Object.keys(HUB.players).forEach(function (id) {
      var p = HUB.players[id];
      var k = 1 - Math.exp(-dt * 12);
      var ox2 = p.x, oz2 = p.z;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k;
      p.yaw = lerpAngle(p.yaw, p.tyaw, Math.min(1, dt * 12));
      p.moveB = (p.moveB == null ? p.moving : p.moveB) + ((p.moving ? 0.9 : 0) - (p.moveB == null ? p.moving : p.moveB)) * Math.min(1, dt * 10);
      // v14.0 — remote stride phase also follows interpolated distance (teleport snaps are dropped)
      var pmv = Math.sqrt((p.x - ox2) * (p.x - ox2) + (p.z - oz2) * (p.z - oz2));
      if (pmv > 1.2) pmv = 0;
      if (pmv > 0.0005) p.walk += pmv * (RA.Avatar3D && RA.Avatar3D.cycleRate ? RA.Avatar3D.cycleRate(p.moveB || 0) : 3.4);
      if (now - p.lastT > 8000) { delete HUB.players[id]; }
    });
  }

  /* ---- parkour treasure chest: daily +1 key (localStorage), celebration toast + FX ---- */
  function pkToday() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function pkToast(msg) {
    var el = $('hubParkourToast');
    if (!el) { el = document.createElement('div'); el.id = 'hubParkourToast'; el.className = 'hub-parkour-toast'; (document.getElementById('hub') || document.body).appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(HUB._pkToastT);
    HUB._pkToastT = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }
  function tryOpenChest() {
    HUB.pkFxT = 1.3;
    try { if (RA.Core && RA.Core.questEvent) RA.Core.questEvent('parkour', 1); } catch (ePk0) {}
    var today = pkToday(), last = '';
    try { last = localStorage.getItem(PK_KEY) || ''; } catch (e) {}
    if (last === today) { pkToast('🏃 파쿠르 정복! 오늘의 보물 열쇠는 이미 받았어요 · 내일 다시!'); return false; }
    try { localStorage.setItem(PK_KEY, today); } catch (e2) {}
    try { if (RA.Core && RA.Core.addKeys) RA.Core.addKeys(1); } catch (e3) {}
    pkToast('✨ 보물 상자 발견! +1 🔑 열쇠 획득! (하루 1회)');
    try { RA.Sfx.play('roundFanfare'); } catch (e4) {}
    return true;
  }
  Hub.tryOpenChest = tryOpenChest;
  Hub.parkour = PARKOUR;
  Hub.parkourTop = PK_TOP;
  Hub.pkState = function () {
    var last = ''; try { last = localStorage.getItem(PK_KEY) || ''; } catch (e) {}
    return { step: HUB.pkStep || 0, claimedToday: last === pkToday(), fx: HUB.pkFxT || 0 };
  };

  /* ---- central fountain: sparkling blue water droplets arcing around the trophy podium ---- */
  function pushFountain(arr, time) {
    var N = 9, s = FC.s, ox = FC.x, oz = FC.z;
    for (var j = 0; j < N; j++) {
      var a = j / N * TP + time * 0.22;
      for (var k = 0; k < 5; k++) {
        var t = (time * 0.62 + j * 0.113 + k * 0.2) % 1;
        var y = (0.42 + 4.3 * t - 3.7 * t * t) * s;
        if (y < 0.34 * s) continue;
        var rad = (2.52 + t * 0.95) * s;
        var wx2 = ox + Math.cos(a) * rad, wz2 = oz + Math.sin(a) * rad;
        var sz = 0.042 + 0.034 * (1 - t);
        mSphere(arr, wx2, y, wz2, sz, 3, 5, cA(k % 2 ? '#4fd8ff' : '#9ff6ff', k % 2), FLAT, 1.15, 0.5);
      }
      mSphere(arr, ox + Math.cos(a) * 2.98 * s, 0.52 * s, oz + Math.sin(a) * 2.98 * s, 0.065 + 0.03 * Math.abs(Math.sin(time * 5 + j)), 2, 4, cA('#ffffff', 2), FLAT, 1.0, 0.5);
    }
    mRing(arr, ox, oz, 0.36 * s, 2.42 * s, 2.72 * s, 28, cA('#7df6ff', 1), FLAT, 0);
    mRing(arr, ox, oz, 0.37 * s, 2.9 * s, 3.04 * s, 28, cA('#bfe9ff', 1), FLAT, 0);
  }
  function pushParkourFx(arr, time) {
    if (!(HUB.pkFxT > 0)) return;
    var k = 1 - HUB.pkFxT / 1.3;
    var tp = PK_TOP;
    mRing(arr, tp.x, tp.z, tp.y + 0.2 + k * 0.7, 0.4 + k * 1.9, 0.52 + k * 2.05, 22, cA('#ffd34d', 2), FLAT, 0);
    mRing(arr, tp.x, tp.z, tp.y + 0.3 + k * 1.3, 0.2 + k * 1.2, 0.3 + k * 1.35, 18, cA('#fff3b0', 2), FLAT, 0);
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * TP + time * 2.2, rr = 0.9 + k * 1.8;
      mSphere(arr, tp.x + Math.cos(a) * rr, tp.y + 0.7 + k * 2.4 + Math.sin(a * 2 + time * 6) * 0.22, tp.z + Math.sin(a) * rr, 0.10 + 0.06 * (1 - k), 2, 4, cA(i % 2 ? '#ffe066' : '#fff6c8', 2), FLAT, 1.0, 0.5);
    }
    mSphere(arr, tp.x, tp.y + 1.0 + k * 1.2, tp.z - 0.15, 0.16, 3, 6, cA('#ffe066', 2), FLAT, 1.0, 0.5);
  }

  /* v10.0 — VS pad live effects: glow intensity by occupancy, breathing ring, rising sparks */
  function pushDuelPadFx(arr, time) {
    var st = {};
    Object.keys(HUB.players).forEach(function (id) {
      var p = HUB.players[id];
      if (p && p.padId) st[p.padId] = true;
    });
    if (DUEL.active) st[DUEL.padId] = true;
    PADS_DUEL.forEach(function (p, i) {
      var on = !!st[p.id];
      var blue = p.team === 0;
      var glow = blue ? '#63c8ff' : '#ff7085';
      var pulse = 0.5 + 0.5 * Math.sin(time * (on ? 5.2 : 1.8) + i * 1.3);
      var R = p.rad;
      var r1 = (R - 0.22) + pulse * (on ? 0.22 : 0.08);
      mRing(arr, p.x, p.z, 0.05, r1, r1 + 0.10, 26, cA(glow, on ? 2 : 1), FLAT, 0);
      if (on) {
        mRing(arr, p.x, p.z, 0.055, 0.70 + pulse * 0.16, 0.86 + pulse * 0.16, 20, cA('#ffffff', 2), FLAT, 0);
        for (var k = 0; k < 4; k++) {
          var a = time * 2.4 + k * 1.57 + i;
          var yy = 0.3 + ((time * 1.1 + k * 0.25 + i * 0.2) % 1) * 2.0;
          hb(arr, p.x + Math.cos(a) * (R * 0.55), yy, p.z + Math.sin(a) * (R * 0.55), 0.07, 0.07, 0.07, glow, 2, FLAT, 0.5);
        }
        mCyl(arr, p.x, p.z, 0.08, 1.0 + pulse * 0.12, 0.62 + pulse * 0.06, 0.50, 10, cA(glow, 1), FLAT, 0.3, false, false);
      }
    });
    DUEL_SETS.forEach(function (s, si) {
      var zm = (s.zb + s.zr) / 2;
      var pl = 0.9 + 0.14 * Math.sin(time * 3.4 + si * 1.1);
      mRing(arr, s.x, zm, 4.12, 0.36 * pl, 0.46 * pl, 16, cA('#ffd34d', 2), FLAT, 0);
    });
  }

  function pushPadFx(arr, time) {
    PADS.forEach(function (p, i) {
      var pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + i * 1.5);
      var r1 = 0.90 + pulse * 0.22;
      mRing(arr, p.x, p.z, 0.05, r1, r1 + 0.11, 20, cA(p.color, 2), FLAT, 0);
      mRing(arr, p.x, p.z, 0.055, 0.42 + pulse * 0.10, 0.50 + pulse * 0.10, 16, cA('#ffffff', 2), FLAT, 0);
      for (var k = 0; k < 2; k++) {
        var a = time * 1.8 + k * 3.1416 + i;
        var yy = 0.4 + ((time * 0.9 + k * 0.5 + i * 0.3) % 1) * 1.6;
        hb(arr, p.x + Math.cos(a) * 0.65, yy, p.z + Math.sin(a) * 0.65, 0.08, 0.08, 0.08, p.color, 2, FLAT, 0.5);
      }
    });
  }

  /* v13.0 — slowly rotating hologram weapons floating above the 6 pedestals (dynamic pass) */
  function pushHoloWeapons(arr, time) {
    HOLO.forEach(function (h, idx) {
      var R = RA.Geo.rotY3(time * 0.55 + idx * 1.05);
      var py = 1.66 + Math.sin(time * 1.1 + idx) * 0.06;
      var body = cA(h.col, 2), body2 = cA(mix(h.col, '#ffffff', 0.5), 2), dark = cA('#0e1522', 0), dark2 = cA('#25324a', 0);
      function B(lx, ly, lz, sx, sy, sz, col, tile) {
        RA.Geo.pushBoxR(arr, R, h.x, py, h.z, lx, ly, lz, sx, sy, sz, col, tile == null ? FLAT : tile, 0.5);
      }
      if (h.w === 'ar') {
        B(0, 0.02, 0, 0.86, 0.15, 0.10, body, 1);
        B(0.58, 0.045, 0, 0.40, 0.055, 0.055, body2);
        B(0.80, 0.045, 0, 0.10, 0.09, 0.09, body2);
        B(-0.52, -0.02, 0, 0.30, 0.13, 0.075, dark2, 1);
        B(-0.08, -0.21, 0, 0.11, 0.28, 0.075, dark2, 1);
        B(-0.26, -0.12, 0, 0.09, 0.14, 0.07, dark, 1);
        B(0.06, 0.13, 0, 0.34, 0.06, 0.05, body2);
      } else if (h.w === 'katana') {
        B(0.16, 0, 0, 1.15, 0.055, 0.028, body2);
        B(0.76, 0, 0, 0.12, 0.045, 0.02, body);
        B(-0.52, 0, 0, 0.30, 0.06, 0.06, dark2, 1);
        B(-0.36, 0, 0, 0.045, 0.20, 0.20, body);
        B(-0.68, 0, 0, 0.04, 0.075, 0.075, body2);
      } else {
        B(0, 0.02, 0, 1.05, 0.17, 0.13, dark2, 1);
        B(0.62, 0.06, 0.055, 0.86, 0.05, 0.035, body);
        B(0.62, 0.06, -0.055, 0.86, 0.05, 0.035, body);
        B(0.66, -0.02, 0, 0.72, 0.055, 0.05, body2);
        B(-0.56, -0.01, 0, 0.34, 0.14, 0.085, dark2, 1);
        B(-0.24, -0.15, 0, 0.10, 0.20, 0.07, dark, 1);
        B(0.10, 0.14, 0, 0.44, 0.06, 0.07, body);
      }
      mSphere(arr, h.x, py - 0.36, h.z, 0.09 + 0.02 * Math.sin(time * 2 + idx), 3, 6, cA(h.col, 2), FLAT, 1.0);
      var pu = 0.5 + 0.5 * Math.sin(time * 2.2 + idx * 0.8);
      mRing(arr, h.x, h.z, 0.215, 0.38 + pu * 0.05, 0.46 + pu * 0.05, 18, cA(h.col, 2), FLAT, 0);
    });
  }

  /* hanging banners (cloth sway) */
  function pushBanners(arr, time) {
    BANNERS.forEach(function (b, fi) {
      var segs = 5, yT = b.yTop, yB = b.yTop - b.h, hw = b.w / 2;
      var cc = cA(b.color), cg = cA(b.glow, 1);
      for (var i = 0; i < segs; i++) {
        var f0 = i / segs, f1 = (i + 1) / segs;
        var y0 = yT - b.h * f0, y1 = yT - b.h * f1;
        var w0 = hw * (0.86 + 0.14 * f0), w1 = hw * (0.86 + 0.14 * f1);
        var wv0 = Math.sin(time * 2.4 - f0 * 3.4 + fi * 1.2) * 0.22 * f0;
        var wv1 = Math.sin(time * 2.4 - f1 * 3.4 + fi * 1.2) * 0.22 * f1;
        var P0 = [b.x - w0, y0, b.z + wv0], P1 = [b.x + w0, y0, b.z + wv0], P2 = [b.x + w1, y1, b.z + wv1], P3 = [b.x - w1, y1, b.z + wv1];
        mQuad(arr, P0, P1, P2, P3, cc, FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        // glowing hem / emblem stripe
        if (i === segs - 1) {
          var h0 = y1 + 0.30, h1 = y1;
          mQuad(arr, [b.x - w1, h0, b.z + wv1], [b.x + w1, h0, b.z + wv1], [b.x + w1, h1, b.z + wv1], [b.x - w1, h1, b.z + wv1], cg, FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        }
        if (i === 0) {
          mQuad(arr, [b.x - hw, yT + 0.22, b.z], [b.x + hw, yT + 0.22, b.z], [b.x + hw, yT + 0.10, b.z], [b.x - hw, yT + 0.10, b.z], cg, FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        }
      }
    });
  }

  function pushBoardRows(arr, time) {
    // glowing leaderboard bars (top 5 Supabase players) on the giant north-wall screen
    var rows = HUB.lb && HUB.lb.length ? HUB.lb : [];
    var maxRp = 1; rows.forEach(function (p) { if (p.rp > maxRp) maxRp = p.rp; });
    var colors = ['#ffd34d', '#c9d4e2', '#e8a05a', '#4fa8ff', '#4fa8ff'];
    var innerW = BOARD.w - 2.4;
    for (var i = 0; i < 5; i++) {
      var y = BOARD.y + BOARD.h - 3.0 - i * 1.50;
      var p = rows[i];
      var frac = p ? Math.max(0.12, Math.min(1, p.rp / maxRp)) : 0.4;
      var colr = p ? colors[i] : '#16304f';
      var w = innerW * frac;
      var bx = BOARD.x - innerW / 2 + 1.2 + w / 2;
      hb(arr, bx, y, BOARD.z + 0.26, w, 0.72, 0.03, colr, p ? 1 : 0, FLAT, 0.4);
      hb(arr, bx - w / 2 + 0.42, y, BOARD.z + 0.30, 0.55, 0.72, 0.03, '#ffffff', 1, FLAT, 0.4);
      // subtle scanline sweep
      var sx = BOARD.x - BOARD.w / 2 + 0.8 + ((time * 7 + i * 3.1) % (BOARD.w - 1.6));
      hb(arr, sx, y, BOARD.z + 0.27, 0.16, 0.72, 0.02, '#ffffff', 2, FLAT, 0.4);
    }
  }

  /* v12.0 — indoor ambient life: slow patrol drones + floating dust motes near the skylight */
  function pushCeilLife(arr, time) {
    for (var di = 0; di < 3; di++) {
      var da = time * 0.20 + di * 2.094;
      var dx2 = Math.cos(da) * 14, dz2 = Math.sin(da) * 8 + 2, dy2 = 9.5 + Math.sin(time * 0.9 + di) * 0.5;
      mSphere(arr, dx2, dy2, dz2, 0.22, 4, 7, cA(di ? '#ffd34d' : '#7fe4ff', 2), FLAT, 1);
      hb(arr, dx2, dy2 - 0.32, dz2, 0.5, 0.05, 0.16, '#39465c', 0, FLAT, 0.4);
    }
    for (var i = 0; i < 10; i++) {
      var a = i * 2.4 + time * 0.12, rr = 12 + (i % 4) * 5;
      var mx = Math.cos(a) * rr, mz = Math.sin(a) * rr + 4, my = 8 + (i % 5) * 2.4 + Math.sin(time * 0.7 + i) * 0.4;
      mSphere(arr, mx, my, mz, 0.05, 2, 4, cA('#bfe4ff', 1), FLAT, 1);
    }
    /* v14.0 — 46 twinkling light motes drifting through the hall's upper air (sparkle dust / confetti) */
    for (var si = 0; si < 46; si++) {
      var sa = si * 2.399963 + time * (0.05 + (si % 5) * 0.012);
      var sr = 6 + (si % 9) * 3.8;
      var sx = Math.cos(sa) * sr, sz = Math.sin(sa) * sr * 0.85 + 2;
      var sy = 2.4 + ((si * 7) % 22) * 0.68 + Math.sin(time * (0.5 + (si % 4) * 0.17) + si) * 0.55;
      var tw = 0.5 + 0.5 * Math.sin(time * (1.4 + (si % 3) * 0.8) + si * 1.7);
      var sc = si % 4 === 0 ? '#ffe680' : (si % 4 === 1 ? '#9ee9ff' : (si % 4 === 2 ? '#ffffff' : '#ffb3d9'));
      mSphere(arr, sx, sy, sz, 0.022 + 0.030 * tw, 2, 4, cA(sc, 2), FLAT, 1);
    }
  }

  /* v17.0 — slab raycast target → camera against hub collision boxes (ignores thin floor pads & boxes enclosing the head) */
  function camClear(tx, ty, tz, ex, ey, ez) {
    var bs = HUB.map ? HUB.map.boxes : null;
    if (!bs) return 1;
    var dx = ex - tx, dy = ey - ty, dz = ez - tz, best = 1, pad = 0.24;
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (b.h <= 0.25) continue;
      var x0 = b.x - b.w * 0.5 - pad, x1 = b.x + b.w * 0.5 + pad;
      var y0 = b.y - pad, y1 = b.y + b.h + pad;
      var z0 = b.z - b.d * 0.5 - pad, z1 = b.z + b.d * 0.5 + pad;
      if (tx > x0 && tx < x1 && ty > y0 && ty < y1 && tz > z0 && tz < z1) continue; // target inside → skip this box
      var tmin = 0, tmax = 1, t1, t2, tt;
      if (Math.abs(dx) < 1e-8) { if (tx < x0 || tx > x1) continue; }
      else { t1 = (x0 - tx) / dx; t2 = (x1 - tx) / dx; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) continue; }
      if (Math.abs(dy) < 1e-8) { if (ty < y0 || ty > y1) continue; }
      else { t1 = (y0 - ty) / dy; t2 = (y1 - ty) / dy; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) continue; }
      if (Math.abs(dz) < 1e-8) { if (tz < z0 || tz > z1) continue; }
      else { t1 = (z0 - tz) / dz; t2 = (z1 - tz) / dz; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) continue; }
      if (tmin > 0.03 && tmin < best) best = tmin;
    }
    return best > 0.12 ? best : 0.12;
  }

  function renderHub() {
    var t = HUB.time;
    if (!r.resize()) return;
    var cp = Math.cos(HUB.pitch), sp = Math.sin(HUB.pitch);
    var fx = Math.sin(HUB.yaw) * cp, fy = sp, fz = -Math.cos(HUB.yaw) * cp;
    var tx = HUB.pos.x, ty = HUB.pos.y + 1.28, tz = HUB.pos.z;
    var dist = 4.0;
    var ex = tx - fx * dist, ey = ty - fy * dist + 0.25, ez = tz - fz * dist;
    // keep camera inside the hall walls & above the floor/support
    ex = clamp(ex, -(WALL - 1.2), WALL - 1.2); ez = clamp(ez, -(WALL - 1.2), WALL - 1.2);
    var minY = (RA.Core && RA.Core.supportAt ? RA.Core.supportAt(HUB.map, ex, ez, ty + 2.5) : 0) + 0.42;
    if (ey < minY) ey = minY;
    if (ey > CEIL_APEX - 1.5) ey = CEIL_APEX - 1.5;
    // v17.0 — camera obstacle avoidance: ray from the head toward the camera against every hub collision box
    // (fixes the camera sinking into the south trophy showcase, booths, planters and balcony decks).
    var camT = camClear(tx, ty, tz, ex, ey, ez);
    if (camT < 1) { ex = tx + (ex - tx) * camT; ey = ty + (ey - ty) * camT; ez = tz + (ez - tz) * camT; HUB._camHit = camT; }
    else HUB._camHit = 1;
    HUB._cam = [ex, ey, ez];
    var fov = 74;
    try { r.beginFrame(ex, ey, ez, HUB.yaw, HUB.pitch, fov, t); } catch (e0) { return; }

    if (r.isGL && r.isGL()) {
      try {
        r.clear();
        r.drawSky(HUB.yaw, HUB.pitch, t);
        r.drawWorld();
        if (r.drawGlass) r.drawGlass();
        r.drawDynamic(buildHubDyn(t));
        if (r.sampleGL) r.sampleGL();
      } catch (err) {
        try { console.warn('hub render error', err && err.message ? err.message : err); } catch (eLg) {}
        try { r.failWebGL(true); } catch (e1) {}
        drawHub2D();
      }
    } else {
      drawHub2D();
    }
  }
  function drawHub2D() {
    try {
      r.begin2D();
      r.drawSky2D(HUB.yaw, HUB.pitch, HUB.time);
      r.drawWorld2D(buildHubDyn(HUB.time));
    } catch (e) {}
  }

  var _dynScratch = [];
  var _dynBuf = new Float32Array(0);
  function buildHubDyn(time) {
    var arr = _dynScratch;
    arr.length = 0;
    var A3 = RA.Avatar3D;
    // own avatar (third person)
    var emOwn = (RA.Emotes && RA.Emotes.current) ? RA.Emotes.current() : '';
    if (A3 && A3.pushFigure) {
      A3.pushFigure(arr, {
        x: HUB.pos.x, y: HUB.pos.y, z: HUB.pos.z, yaw: HUB.yaw,
        walk: HUB.walk, moving: emOwn ? 0 : (HUB.animMove || 0), air: !HUB.onGround, time: time, vy: HUB.vel.y,
        av: A3.myCompact(), owner: !!(RA.Core && RA.Core.isOwner && RA.Core.isOwner()),
        team: null, weapon: null, trailId: 'hub:self',
        emote: emOwn, emoteT: emOwn && RA.Emotes.elapsed ? RA.Emotes.elapsed() : 0
      });
    }
    // remote players in the hub (live nickname + cosmetics + badge + rank + emotes)
    Object.keys(HUB.players).forEach(function (id) {
      var p = HUB.players[id];
      var emR = (p.emoteId && Date.now() < (p.emoteUntil || 0)) ? p.emoteId : '';
      if (A3 && A3.pushFigure) {
        A3.pushFigure(arr, {
          x: p.x, y: p.y, z: p.z, yaw: p.yaw, walk: p.walk, moving: emR ? 0 : (p.moveB || 0), air: false, time: time,
          av: p.av, owner: p.badge === 'owner', team: null, weapon: null, trailId: 'hub:' + id,
          emote: emR, emoteT: emR ? (Date.now() - p.emoteUntil + ((RA.Emotes && RA.Emotes.DUR) ? RA.Emotes.DUR * 1000 : 3000)) / 1000 : 0
        });
      }
    });
    pushPadFx(arr, time);
    pushDuelPadFx(arr, time);
    pushBanners(arr, time);
    pushBoardRows(arr, time);
    pushHoloWeapons(arr, time);
    pushCeilLife(arr, time);
    pushFountain(arr, time);
    pushParkourFx(arr, time);
    // v17.0 — reuse a grow-only typed buffer instead of allocating a fresh ~1 MB Float32Array every frame
    if (_dynBuf.length < arr.length) _dynBuf = new Float32Array(Math.ceil(arr.length * 1.2));
    _dynBuf.set(arr);
    return _dynBuf.subarray(0, arr.length);
  }

  Hub.teleport = function (x, z, yaw, y) {
    HUB.pos.x = +x || 0; HUB.pos.z = +z || 0; HUB.pos.y = (+y) || 0; HUB.vel.x = 0; HUB.vel.y = 0; HUB.vel.z = 0;
    if (yaw != null) HUB.yaw = +yaw;
    HUB.onGround = !((+y) > 0.2);
  };
  /* test / camera helper: move the player and orbit camera without input */
  Hub.setView = function (o) {
    o = o || {};
    if (o.x != null) HUB.pos.x = +o.x;
    if (o.z != null) HUB.pos.z = +o.z;
    if (o.y != null) { HUB.pos.y = +o.y; HUB.vel.y = 0; HUB.onGround = true; }
    if (o.yaw != null) HUB.yaw = +o.yaw;
    if (o.pitch != null) HUB.pitch = +o.pitch;
  };
  Hub._state = function () {
    return {
      active: HUB.active, players: Object.keys(HUB.players).length, joined: HUB.joined,
      pos: { x: HUB.pos.x, y: HUB.pos.y, z: HUB.pos.z }, near: HUB.nearId,
      lb: HUB.lb.length, yaw: HUB.yaw, pitch: HUB.pitch, onlineN: HUB.onlineN || 1,
      duelTarget: HUB.duel.targetId || '', duelOutgoing: !!(HUB.duel.outgoing), duelInvite: !!(HUB.duel.invite),
      emote: (RA.Emotes && RA.Emotes.current) ? RA.Emotes.current() : '',
      pkStep: HUB.pkStep || 0, pkFx: HUB.pkFxT || 0,
      walk: +(HUB.walk || 0).toFixed(2), animMove: +(HUB.animMove || 0).toFixed(3), vy: +(HUB.vel.y || 0).toFixed(2),
      portalCd: Math.max(0, HUB.portalCdUntil - Date.now()),
      camHit: +(HUB._camHit == null ? 1 : HUB._camHit).toFixed(3), cam: HUB._cam || null
    };
  };
  Hub._players = function () {
    return Object.keys(HUB.players).map(function (id) {
      var p = HUB.players[id];
      return { id: id, name: p.name, rk: p.rk, x: +p.x.toFixed(2), z: +p.z.toFixed(2), av: p.av || null, emote: (p.emoteId && Date.now() < p.emoteUntil) ? p.emoteId : '' };  /* v15.0: expose av for sync checks */
    });
  };
  Hub.pads = PADS;
  Hub.portals = [];             // v12.0 — 3D portal gates removed (navigation via dock/quick buttons)
  Hub.duelPads = PADS_DUEL;
  Hub.duelSets = DUEL_SETS;
  Hub.duelState = function () { return { active: DUEL.active, padId: DUEL.padId, team: DUEL.team, size: DUEL.size, partner: DUEL.partnerId || '', ready: DUEL.ready }; };
  Hub.duelPadAction = onDuelPadAction;
  Hub.board = BOARD;
  RA.Hub = Hub;
})(window.RA);
