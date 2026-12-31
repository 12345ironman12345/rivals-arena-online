/* RIVALS ARENA — v20.0 BRIGHT CURVED ARENA LOBBY (js/hub.js)
   v20.0 (user 2026-12-31: "몬거 허전해 / 라이벌처럼 뭘 넣어봐" · "어디가 어딘지 모르겠고" · "랭킹이 홀로그랩으로 떠서 불편해" · "벽에 붙여줘" ·
     "좀 세련되게 제대로" · "더 밝게해" · "바닥도 신경써" · "동그랗게 해"):
     · ALL floating holograms removed — no hovering ranking hologram, no floating halo rings, no pennant bunting, no holo
       weapon cones, no holo crowd stands, no air motes or light shafts.
     · WALL-FLUSH rounded LED RANKING wall on the north wall (24 × 8.8 m, brushed-metal rounded frame extruded straight to the
       wall → zero gap), gold light rim, dark-glass screen, live Supabase TOP 10 (rank · nickname · RP · wins, medals for 1-3),
       curved 3-tier champions podium (round 1·2·3 podiums with 7-segment numerals + golden trophy) beneath it.
     · Bright daytime arena: light concrete panel walls, aluminium sky-glass curtain wall, white-steel arched skylight vault,
       light terrazzo floor + concrete concourse + maple court strips + sport-tile zone courts (gl.js tiles 20-23).
     · Curved / rounded architecture everywhere (no boxy blocks): capsule duel courts 1v1 · 2v2 · 3v3 right in front of the
       spawn, soft arch gateway at the spawn exit, round stone columns, curved ring benches around round planters, round
       lounge poufs, round glass booth cases, curved east-balcony terrace, rounded sign plates.
     · Wayfinding: colour-coded curved guide lanes (orange ARMORY · red RANGE · green PARKOUR · cyan DUEL · gold RANKING),
       rounded north-wall boards ARMORY / RANGE, low court plaques, PARKOUR START arch gate, 1v1·2v2·3v3 pylon signs.
     · Kept 100%: VS duel pad logic (1v1/2v2/3v3 pad step-on light-up, pairing, AI match), 8-step parkour → 2F treasure chest
       (+1 🔑), jump pads, fountain plaza, lounge pods, arcades, kiosks, trophy showcase, avatar/emote/nameplates, chat.
   v14.0 (bright festival fill), v13.1 (aura/trail), v13.0 (holo pedestals & pods — pedestals removed in v20.0),
   v12.0 (RIVALS-style indoor arena, dock navigation) — all history kept for reference.
   Static glass uses the gl.js translucent glass pass (map.glassVerts). Curved geometry is emitted as raw 13-float vertices;
   collision stays AABB boxes (map.hideBoxes + map.rawVerts). Global chat (💬) keeps working in the Hub (js/chat.js). */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Hub = RA.Hub = {};
  var $ = function (id) { return document.getElementById(id); };
  var G = null, r = null;

  var HALF = 42, WALL = 40, CEIL_EDGE = 14, CEIL_APEX = 22.5;
  var TP = Math.PI * 2, FLAT = 15;
  var SPAWN = { x: 0, z: 3.0, yaw: 0, pitch: -0.05 };
  var FC = { x: 0, z: 16.0, s: 1.5 };            // v20.0 — champion fountain plaza (trophy podium + water droplets)
  var PLAZA_R = 8.5;

  /* v20.0 — wall-flush rounded LED ranking wall on the north wall (BOARD.y = bottom edge, BOARD.z = screen glass plane) */
  var BOARD = { x: 0, y: 3.70, z: -39.44, w: 24.0, h: 8.8 };

  /* v20.0 — VS duel platforms: 1v1 · 2v2 · 3v3 capsule courts right in front of the spawn (BLUE pad ↔ VS pylon ↔ RED pad) */
  var DUEL_SETS = [
    { size: 1, x: -19, zb: -23.0, zr: -15.0, mid: -19.0, accent: '#27c9a4' },
    { size: 2, x: 0, zb: -23.0, zr: -15.0, mid: -19.0, accent: '#2f8fe8' },
    { size: 3, x: 19, zb: -23.0, zr: -15.0, mid: -19.0, accent: '#ef4f6a' }
  ];
  var PADS_DUEL = [];
  DUEL_SETS.forEach(function (s) {
    var rad = 1.72 + s.size * 0.42;             // 1v1 2.14 · 2v2 2.56 · 3v3 2.98
    PADS_DUEL.push({ id: 'd' + s.size + 'a', team: 0, size: s.size, x: s.x, z: s.zb, rad: rad });
    PADS_DUEL.push({ id: 'd' + s.size + 'b', team: 1, size: s.size, x: s.x, z: s.zr, rad: rad });
  });
  var DUEL_ZONE = { x0: -24.4, x1: 24.4, z0: -26.9, z1: -11.1, zmid: -19.0 };

  /* glowing circular jump pads around the champion fountain plaza (bounce high!) */
  var PADS = [
    { x: -5.6, z: 10.4, r: 1.45, power: 16.8, color: '#5eefff' }, { x: 5.6, z: 10.4, r: 1.45, power: 16.8, color: '#ffd34d' },
    { x: -5.6, z: 21.6, r: 1.45, power: 16.8, color: '#ffd34d' }, { x: 5.6, z: 21.6, r: 1.45, power: 16.8, color: '#5eefff' }
  ];
  /* v12.0 — indoor 8-step mini parkour on the east concourse → 2F east balcony treasure chest (v20.0: kept 100%) */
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
  /* v20.0 — round stone planters with indoor trees (some wrapped in a curved ring bench) */
  var PLANTERS = [
    { x: -34.6, z: -13.6, s: 1.0, seed: 3, bench: true }, { x: -34.6, z: 15.8, s: 1.0, seed: 5, bench: true },
    { x: -34.4, z: 27.6, s: 0.95, seed: 7, bench: true }, { x: 36.4, z: 27.6, s: 0.95, seed: 9, bench: true },
    { x: -26.5, z: 36.6, s: 1.0, seed: 11 }, { x: 26.5, z: 36.6, s: 1.0, seed: 13 },
    { x: 37.3, z: -12.0, s: 0.95, seed: 15 }, { x: -36.8, z: -34.6, s: 1.0, seed: 17 }
  ];
  /* v20.0 — round lounge poufs (soft cylindrical ottomans instead of hard benches) */
  var POUFS = [
    { x: -8.4, z: -5.2, r: 0.86 }, { x: 8.4, z: -5.2, r: 0.86 },
    { x: -12.6, z: 12.6, r: 0.86 }, { x: 11.8, z: 12.6, r: 0.86 },
    { x: -12.6, z: 22.4, r: 0.86 }, { x: 12.6, z: 22.4, r: 0.86 },
    { x: -21.5, z: 21.8, r: 0.86 }, { x: 20.6, z: 24.4, r: 0.86 }
  ];
  /* v13.0 — e-sports lounge pods (mirrored pair beside the spawn, facing the hall centre) */
  var PODS = [{ x: -17.8, z: 3.4, m: -1, seed: 21, col: '#35b6ea' }, { x: 17.8, z: 3.4, m: 1, seed: 27, col: '#ff6a80' }];

  /* v20.0 — fixed wayfinding sign boards (DOM text anchored on the 3D rounded sign plates) */
  var ZSIGNS = [
    { id: 'armory', x: -29.5, y: 7.9, z: -39.28, hw: 5.4, nx: 0, nz: 1, html: '<b>🔫 WEAPONS</b><small>무기 쇼룸 · 왼쪽 벽</small>' },
    { id: 'range', x: 28.5, y: 7.9, z: -39.28, hw: 5.4, nx: 0, nz: 1, html: '<b>🎯 SHOOTING RANGE</b><small>사격 연습장</small>' },
    { id: 'duel', x: -6.4, y: 1.12, z: -10.40, hw: 1.42, nx: 0, nz: 1, html: '<b>⚔️ DUEL COURT</b><small>발판을 밟아 대결 시작</small>' },
    { id: 'rank', x: 6.4, y: 1.12, z: -10.40, hw: 1.42, nx: 0, nz: 1, html: '<b>🏆 RANKING</b><small>정면 벽면 전광판 · 시상대</small>' },
    { id: 'parkour', x: 23.5, y: 2.95, z: 20.04, hw: 1.15, nx: 0, nz: 0, html: '<b>🧗 PARKOUR</b><small>START · 8단 파쿠르</small>' }
  ];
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

  /* ============================================================
     v20.0 CURVED-MESH HELPERS — soft pills · rounded plates · arches · vertical wall discs
     (13-float vertex layout: pos3 n3 uv2 rgba4 tile)
     ============================================================ */
  /* vertical disc facing ±z (wall shooting targets) */
  function vDiscZ(A, cx, cy, cz, r, segs, c, tile, dir) {
    dir = dir || 1;
    for (var s = 0; s < segs; s++) {
      var a0 = s / segs * TP, a1 = (s + 1) / segs * TP;
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      if (dir > 0) { mv(A, cx, cy, cz, 0, 0, 1, 0.37, 0.37, c, tile); mv(A, x0, y0, cz, 0, 0, 1, 0.37, 0.37, c, tile); mv(A, x1, y1, cz, 0, 0, 1, 0.37, 0.37, c, tile); }
      else { mv(A, cx, cy, cz, 0, 0, -1, 0.37, 0.37, c, tile); mv(A, x1, y1, cz, 0, 0, -1, 0.37, 0.37, c, tile); mv(A, x0, y0, cz, 0, 0, -1, 0.37, 0.37, c, tile); }
    }
  }
  /* vertical ring facing ±z */
  function vRingZ(A, cx, cy, cz, r0, r1, segs, c, tile, dir) {
    dir = dir || 1;
    for (var s = 0; s < segs; s++) {
      var a0 = s / segs * TP, a1 = (s + 1) / segs * TP;
      var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var P0 = [cx + r0 * c0, cy + r0 * s0], P1 = [cx + r1 * c0, cy + r1 * s0], P2 = [cx + r1 * c1, cy + r1 * s1], P3 = [cx + r0 * c1, cy + r0 * s1];
      if (dir > 0) mQuad(A, [P0[0], P0[1], cz], [P1[0], P1[1], cz], [P2[0], P2[1], cz], [P3[0], P3[1], cz], c, tile, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
      else mQuad(A, [P0[0], P0[1], cz], [P3[0], P3[1], cz], [P2[0], P2[1], cz], [P1[0], P1[1], cz], c, tile, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
    }
  }
  /* rounded-rectangle perimeter (CCW seen from +z) */
  function rrPath(cx, cy, w, h, r) {
    var hw = w / 2, hh = h / 2, pts = [], i, n = 5, k;
    r = Math.min(r, hw, hh);
    var cs = [[hw - r, -hh + r, -90], [hw - r, hh - r, 0], [-hw + r, hh - r, 90], [-hw + r, -hh + r, 180]];
    for (k = 0; k < 4; k++) {
      var c = cs[k];
      for (i = 0; i <= n; i++) {
        var a = (c[2] + i / n * 90) * Math.PI / 180;
        pts.push([cx + c[0] + Math.cos(a) * r, cy + c[1] + Math.sin(a) * r]);
      }
    }
    return pts;
  }
  /* v21.0 — rounded-rect FACE built from clean axis-aligned quads + tiny corner fans (no big triangle fan →
     no hairline rasterisation cracks / vertical seam artifacts on the LED screen) */
  function rrectFace(A, cx, cy, z, w, h, r, c, tile, dir) {
    var hw = w / 2, hh = h / 2; r = Math.min(r, hw, hh);
    function q(x0, y0, x1, y1) {
      if (x1 - x0 < 1e-5 || y1 - y0 < 1e-5) return;
      x0 += cx; x1 += cx; y0 += cy; y1 += cy;
      if (dir > 0) mQuad(A, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, tile, null);
      else mQuad(A, [x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z], c, tile, null);
    }
    // centre band (full width), top & bottom bands between the rounded corners
    q(-hw, -hh + r, hw, hh - r);
    q(-hw + r, hh - r, hw - r, hh);
    q(-hw + r, -hh, hw - r, -hh + r);
    // 4 small corner quarter-discs (radius r ≤ 0.7 m → sub-pixel cracks impossible)
    var cs = [[hw - r, hh - r, 0], [-hw + r, hh - r, 90], [-hw + r, -hh + r, 180], [hw - r, -hh + r, 270]];
    var n = 6;
    cs.forEach(function (cn) {
      for (var i = 0; i < n; i++) {
        var a0 = (cn[2] + i / n * 90) * Math.PI / 180, a1 = (cn[2] + (i + 1) / n * 90) * Math.PI / 180;
        var x0 = cx + cn[0] + Math.cos(a0) * r, y0 = cy + cn[1] + Math.sin(a0) * r;
        var x1 = cx + cn[0] + Math.cos(a1) * r, y1 = cy + cn[1] + Math.sin(a1) * r;
        var ox = cx + cn[0], oy = cy + cn[1];
        if (dir > 0) mQuad(A, [ox, oy, z], [x0, y0, z], [x1, y1, z], [x1, y1, z], c, tile, null);
        else mQuad(A, [ox, oy, z], [x1, y1, z], [x0, y0, z], [x0, y0, z], c, tile, null);
      }
    });
  }
  /* rounded-rect plate with real thickness: front face at zf, extruded back to zb (dir=+1 faces +z, dir=-1 faces -z) */
  function rrectPlate(A, cx, cy, zf, zb, w, h, r, c, tile, dir, sideC) {
    dir = dir || 1;
    var P = rrPath(cx, cy, w, h, r), n = P.length, i, sc = sideC || c;
    rrectFace(A, cx, cy, zf, w, h, r, c, tile, dir);
    for (i = 0; i < n; i++) {
      var a = P[i], b = P[(i + 1) % n];
      mQuad(A, [a[0], a[1], zf], [a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zf], sc, tile, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
    }
  }
  /* flat pill / stadium floor inlay along Z (capsule oriented north-south) */
  function stadiumZ(A, cx, z0, z1, hw, y, c, tile, uvK) {
    fQuad(A, cx - hw, z0, cx + hw, z1, y, c, tile, uvK);
    mRing(A, cx, z0, y, 0, hw, 18, c, tile, uvK, Math.PI, TP);
    mRing(A, cx, z1, y, 0, hw, 18, c, tile, uvK, 0, Math.PI);
  }
  /* flat pill / stadium floor inlay along X */
  function stadiumX(A, x0, x1, zc, hd, y, c, tile, uvK) {
    fQuad(A, x0, zc - hd, x1, zc + hd, y, c, tile, uvK);
    mRing(A, x0, zc, y, 0, hd, 18, c, tile, uvK, Math.PI / 2, Math.PI * 1.5);
    mRing(A, x1, zc, y, 0, hd, 18, c, tile, uvK, -Math.PI / 2, Math.PI / 2);
  }
  /* 3D pill slab along X — counters · benches · low tables (rounded ends, soft top) */
  function stadiumSlabX(A, x0, x1, zc, hd, y0, y1, c, tile, uvK, topC) {
    var tc = topC || c;
    fQuad(A, x0, zc - hd, x1, zc + hd, y1, tc, tile, uvK);
    mRing(A, x0, zc, y1, 0, hd, 18, tc, tile, uvK, Math.PI / 2, Math.PI * 1.5);
    mRing(A, x1, zc, y1, 0, hd, 18, tc, tile, uvK, -Math.PI / 2, Math.PI / 2);
    mQuad(A, [x0, y0, zc + hd], [x1, y0, zc + hd], [x1, y1, zc + hd], [x0, y1, zc + hd], c, tile, null);
    mQuad(A, [x1, y0, zc - hd], [x0, y0, zc - hd], [x0, y1, zc - hd], [x1, y1, zc - hd], c, tile, null);
    mCyl(A, x1, zc, y0, y1, hd, hd, 14, c, tile, uvK, false, false, -Math.PI / 2, Math.PI / 2);
    mCyl(A, x0, zc, y0, y1, hd, hd, 14, c, tile, uvK, false, false, Math.PI / 2, Math.PI * 1.5);
  }
  /* 7-segment numeral on the front of the podium (1 · 2 · 3) */
  function digit7(A, ch, cx, cy, z, hgt, hex, em) {
    var map = { '1': [1, 2], '2': [0, 1, 6, 4, 3], '3': [0, 1, 6, 2, 3] };
    var segs = map[ch]; if (!segs) return;
    var w = hgt * 0.62, t = Math.max(0.07, hgt * 0.12), hh = hgt * 0.5;
    var x0 = cx - w / 2, x1 = cx + w / 2, yT = cy + hh, yB = cy - hh, yM = cy;
    segs.forEach(function (s) {
      if (s === 0) hb(A, cx, yT, z, w, t, 0.05, hex, em, FLAT, 0.4);
      else if (s === 6) hb(A, cx, yM, z, w, t, 0.05, hex, em, FLAT, 0.4);
      else if (s === 3) hb(A, cx, yB, z, w, t, 0.05, hex, em, FLAT, 0.4);
      else if (s === 1) hb(A, x1, (yM + yT) / 2, z, t, hh, 0.05, hex, em, FLAT, 0.4);
      else if (s === 2) hb(A, x1, (yM + yB) / 2, z, t, hh, 0.05, hex, em, FLAT, 0.4);
      else if (s === 4) hb(A, x0, (yM + yB) / 2, z, t, hh, 0.05, hex, em, FLAT, 0.4);
      else if (s === 5) hb(A, x0, (yM + yT) / 2, z, t, hh, 0.05, hex, em, FLAT, 0.4);
    });
  }
  /* smooth arch beam in the XY plane (gateway arches, canopy ribs) */
  function archBeam(A, cx, z, halfSpan, yBase, rise, hw, hh, c, tile, segs) {
    var pts = [], n = segs || 14, i;
    for (i = 0; i <= n; i++) {
      var xx = cx - halfSpan + 2 * halfSpan * i / n, u = (xx - cx) / halfSpan;
      pts.push([xx, yBase + rise * Math.sqrt(Math.max(0, 1 - u * u))]);
    }
    mBeamXY(A, pts, hw, hh, c, tile, z);
  }

  function buildTree(W, x, z, s, seed, planterR, bench) {
    var rnd = mkRnd(seed * 13 + 7);
    // round light-stone planter with a soft leaf-green rim light
    mCyl(W, x, z, 0, 0.72, planterR, planterR * 0.94, 24, cA('#e6ecf5'), 17, 0.35, true, false);
    mRing(W, x, z, 0.73, planterR - 0.16, planterR + 0.02, 24, cA('#f6f9fd'), 17, 0.4);
    mRing(W, x, z, 0.74, planterR - 0.42, planterR - 0.30, 24, cA('#63d89a', 1), FLAT, 0);
    mDisc(W, x, z, 0.60, planterR - 0.20, 20, cA('#5b9a63'), 18, 0.4);
    if (bench) {
      var b0 = planterR + 0.34, b1 = planterR + 1.02;
      mCyl(W, x, z, 0.02, 0.44, b1, b1, 28, cA('#d7e0ec'), 17, 0.35, false, false);            // curved bench drum
      mRing(W, x, z, 0.455, b0, b1 + 0.02, 28, cA('#f4f7fb'), 17, 0.4);                        // soft seat top
      mRing(W, x, z, 0.462, b0 + 0.07, b1 - 0.10, 28, cA('#e8eef6'), 17, 0.4);
      mCyl(W, x, z, 0.40, 0.445, b1 + 0.012, b1 + 0.012, 28, cA('#7fe0ab', 1), FLAT, 0.3, false, false);  // glowing hem
    }
    var trunkH = 2.0 * s + rnd() * 0.5 + 0.6;
    var bark = cA('#ad8f6b'), barkD = cA('#8c7154');
    mCyl(W, x, z, 0.6, 1.0 * s + 0.6, 0.34 * s, 0.24 * s, 10, barkD, FLAT, 0.6, false, false);
    mCyl(W, x, z, 1.0 * s + 0.6, trunkH * 0.72, 0.24 * s, 0.17 * s, 10, bark, FLAT, 0.6, false, false);
    mCyl(W, x, z, trunkH * 0.72, trunkH, 0.17 * s, 0.10 * s, 10, barkD, FLAT, 0.6, false, false);
    var greens = ['#52b678', '#419f65', '#6cc788', '#8cdb9f'];
    for (var i = 0; i < 4; i++) {
      var ang = i / 4 * TP + rnd() * 0.7;
      var rr = (i === 0 ? 0 : 0.66 + rnd() * 0.32) * s;
      var cx = x + Math.cos(ang) * rr, cz = z + Math.sin(ang) * rr;
      var cy = trunkH + (0.45 + rnd() * 0.45) * s + (i === 0 ? 0.5 * s : 0);
      var rad = (i === 0 ? 1.12 : 0.70 + rnd() * 0.26) * s;
      mSphere(W, cx, cy, cz, rad, 6, 10, cA(greens[i % greens.length]), FLAT, 0.84, 0.5);
    }
  }

  /* ============================================================
     HUB WORLD — v20.0 BRIGHT CURVED ARENA LOBBY (84×84m, vaulted skylight ceiling ~22.5m)
     · wall-flush rounded LED ranking wall (north) + curved 3-tier podium
     · capsule duel courts 1v1 · 2v2 · 3v3 in front of the spawn (kept VS pad logic)
     · ARMORY wing (west showroom) · RANGE wing (north-east targets) · PARKOUR wing (east-south, kept)
     · terrazzo / maple court / concrete / sport-tile floor tiles + curved colour-coded guide lanes
     · soft arch gateway at the spawn, round planters with ring benches, lounge pods, fountain plaza
     ============================================================ */
  function buildHubMap() {
    var W = [];   // static opaque vertices
    var Ga = [];  // translucent glass vertices (drawn with blending in a second pass)
    var B = [];   // collision boxes (invisible: hideBoxes)
    function colBox(x, z, w, d, h, y) { B.push({ x: x, z: z, w: w, d: d, h: h, y: y || 0, color: '#ffffff', tile: 15, uv: 0.5, em: 0 }); }
    var TERRAZZO = 20, WOOD = 21, CONCRETE = 22, SPORT = 23;   // v20.0 bright floor atlas tiles (gl.js)
    colBox(0, 0, 86, 86, 0.2, -0.2);   // ground support

    /* ---------- 0. bright daytime sky outside + soft pastel skyline silhouettes ---------- */
    mDisc(W, 0, 0, -0.12, 170, 44, cA('#b7d2f0'), FLAT, 0.02);
    (function () {
      var cols = ['#a7bfdf', '#96b2d6', '#b8cce8', '#a9c2e2'];
      var lits = ['#ffffff', '#fff3c9', '#e8f3ff', '#f6fbff'];
      for (var i = 0; i < 44; i++) {
        var a = i / 44 * TP + (i % 3) * 0.03;
        var rr = 62 + (i % 4) * 11;
        var h = 18 + ((i * 53) % 30);
        var w = 8 + (i % 3) * 4;
        var bx = Math.cos(a) * rr, bz = Math.sin(a) * rr;
        hb(W, bx, h / 2 - 2, bz, w, h, w * 0.9, cols[i % 4], 0, FLAT, 0.25);
        hb(W, bx, h - 2 + 0.25, bz, w * 0.72, 0.5, w * 0.62, lits[i % 4], 1, FLAT, 0.25);
        for (var k = 0; k < 3; k++) hb(W, bx, h * (0.28 + k * 0.2) - 2, bz, w * 0.96, 0.62, w * 0.86, '#e4eefb', 1, FLAT, 0.25);
      }
    })();

    /* ---------- 1. FLOOR — bright terrazzo hall, concrete concourse, curved colour-coded zone inlays ---------- */
    fQuad(W, -WALL, -WALL, WALL, WALL, 0, cA('#f3f5f9'), TERRAZZO, 1 / 4);           // 4 m clean glossy white tiles (RIVALS-style)
    (function () {
      var c = cA('#dce3ed'), t = 5.2, e = cA('#a3b3c9');
      fQuad(W, -40, -40, 40, -40 + t, 0.008, c, CONCRETE, 1 / 4);
      fQuad(W, -40, 40 - t, 40, 40, 0.008, c, CONCRETE, 1 / 4);
      fQuad(W, -40, -40 + t, -40 + t, 40 - t, 0.008, c, CONCRETE, 1 / 4);
      fQuad(W, 40 - t, -40 + t, 40, 40 - t, 0.008, c, CONCRETE, 1 / 4);
      fQuad(W, -39.8, -40 + t - 0.06, 39.8, -40 + t + 0.06, 0.012, e, FLAT, 0);
      fQuad(W, -39.8, 40 - t - 0.06, 39.8, 40 - t + 0.06, 0.012, e, FLAT, 0);
      fQuad(W, -40 + t - 0.06, -40 + t, -40 + t + 0.06, 40 - t, 0.012, e, FLAT, 0);
      fQuad(W, 40 - t - 0.06, -40 + t, 40 - t + 0.06, 40 - t, 0.012, e, FLAT, 0);
    })();

    // RANKING semicircle — clean light-blue leaderboard court in front of the north ranking wall (gold arc border)
    (function () {
      var cz = -39.75, R = 12.6;
      mRing(W, 0, cz, 0.006, 0, R, 60, cA('#e7eef9'), WOOD, 1 / 2.4, 0, Math.PI);
      mRing(W, 0, cz, 0.012, R - 0.32, R - 0.14, 60, cA('#e2a93a', 1), FLAT, 0, 0, Math.PI);
      mRing(W, 0, cz, 0.013, R - 0.64, R - 0.48, 60, cA('#ffffff', 0), FLAT, 0, 0, Math.PI);
      mRing(W, 0, cz, 0.014, 8.6, 8.72, 48, cA('#d9b877', 0), FLAT, 0, 0, Math.PI);
    })();

    // DUEL COURT capsule — cool light-blue court surface + cyan outline + accent lane boards
    (function () {
      var zc = -19.0, hd = 7.9, tot = 24.4, x0 = -(tot - hd), x1 = tot - hd;
      stadiumX(W, x0, x1, zc, hd, 0.010, cA('#d3e0f5'), SPORT, 1 / 2.5);
      var bc = cA('#2fb8ee', 1);
      fQuad(W, x0, zc - hd, x1, zc - hd + 0.16, 0.016, bc, FLAT, 0);
      fQuad(W, x0, zc + hd - 0.16, x1, zc + hd, 0.016, bc, FLAT, 0);
      mRing(W, x0, zc, 0.016, hd - 0.16, hd, 22, bc, FLAT, 0, Math.PI / 2, Math.PI * 1.5);
      mRing(W, x1, zc, 0.016, hd - 0.16, hd, 22, bc, FLAT, 0, -Math.PI / 2, Math.PI / 2);
      // three lane boards (1v1 · 2v2 · 3v3) — soft rounded inlays tinted in the set accent colour
      DUEL_SETS.forEach(function (s) {
        var rad = 1.72 + s.size * 0.42, hw = rad + 1.05;
        var zA = s.zb + 0.10, zB = s.zr - 0.10;          // cap centres (total court = zA-hw .. zB+hw)
        stadiumZ(W, s.x, zA, zB, hw, 0.021, cA('#e3edfc'), SPORT, 1 / 2.2);
        var ac = cA(s.accent, 1);
        mRing(W, s.x, zA, 0.025, hw - 0.16, hw, 20, ac, FLAT, 0, Math.PI, TP);
        mRing(W, s.x, zB, 0.025, hw - 0.16, hw, 20, ac, FLAT, 0, 0, Math.PI);
        fQuad(W, s.x - hw, zA, s.x - hw + 0.16, zB, 0.025, ac, FLAT, 0);
        fQuad(W, s.x + hw - 0.16, zA, s.x + hw, zB, 0.025, ac, FLAT, 0);
        fQuad(W, s.x - hw, s.mid - 0.07, s.x + hw, s.mid + 0.07, 0.027, cA('#ffffff', 0), FLAT, 0);
        mRing(W, s.x, s.mid, 0.028, 1.14, 1.22, 26, cA('#ffffff', 0), FLAT, 0);
      });
    })();

    // ARMORY wing (west) — warm sand sport-tile capsule along the showroom wall (orange outline)
    (function () {
      var cx = -33.2, hw = 6.6, z0 = -31.8, z1 = -5.4, ac = cA('#e8b93a', 1);
      stadiumZ(W, cx, z0, z1, hw, 0.007, cA('#e7eef8'), SPORT, 1 / 2.5);
      fQuad(W, cx + hw - 0.16, z0, cx + hw, z1, 0.013, ac, FLAT, 0);
      mRing(W, cx, z0, 0.013, hw - 0.16, hw, 20, ac, FLAT, 0, Math.PI, TP);
      mRing(W, cx, z1, 0.013, hw - 0.16, hw, 20, ac, FLAT, 0, 0, Math.PI);
    })();

    // RANGE wing (north-east) — soft rose court against the north wall (red arc outline)
    (function () {
      var cx = 27.5, hw = 7.4, z0 = -39.9, z1 = -35.2, ac = cA('#b64cf0', 1);
      fQuad(W, cx - hw, z0, cx + hw, z1, 0.007, cA('#f4dee2'), SPORT, 1 / 2.5);
      mRing(W, cx, z1, 0.007, 0, hw, 24, cA('#f4dee2'), SPORT, 1 / 2.5, 0, Math.PI);
      fQuad(W, cx - hw, z0, cx - hw + 0.16, z1, 0.013, ac, FLAT, 0);
      fQuad(W, cx + hw - 0.16, z0, cx + hw, z1, 0.013, ac, FLAT, 0);
      mRing(W, cx, z1, 0.013, hw - 0.16, hw, 24, ac, FLAT, 0, 0, Math.PI);
    })();

    // PARKOUR wing (east-south) — soft mint court under the 8-step course (green outline)
    (function () {
      var cx = 27.0, hw = 6.2, z0 = 5.0, z1 = 17.2, ac = cA('#27c9a4', 1);
      stadiumZ(W, cx, z0, z1, hw, 0.007, cA('#dcefe6'), SPORT, 1 / 2.5);
      fQuad(W, cx - hw, z0, cx - hw + 0.16, z1, 0.013, ac, FLAT, 0);
      mRing(W, cx, z0, 0.013, hw - 0.16, hw, 20, ac, FLAT, 0, Math.PI, TP);
      mRing(W, cx, z1, 0.013, hw - 0.16, hw, 20, ac, FLAT, 0, 0, Math.PI);
    })();

    // CHAMPION PLAZA (south fountain) — polished marble round with a thin gold/cyan court ring
    mDisc(W, FC.x, FC.z, 0.006, 8.5, 56, cA('#f6f9fd'), 16, 1 / 4);
    mRing(W, FC.x, FC.z, 0.011, 8.25, 8.5, 56, cA('#c7d6ea', 0), FLAT, 0);
    mRing(W, FC.x, FC.z, 0.013, 8.02, 8.12, 56, cA('#3fc3f2', 1), FLAT, 0);
    mRing(W, FC.x, FC.z, 0.014, 5.62, 5.70, 48, cA('#e2b040', 1), FLAT, 0);
    mRing(W, FC.x, FC.z, 0.015, 3.55, 3.63, 40, cA('#ffffff', 0), FLAT, 0);

    // spawn pad — bright round welcome pad + forward chevrons (pointing north toward the duel court)
    (function () {
      mDisc(W, SPAWN.x, SPAWN.z, 0.018, 2.55, 36, cA('#e6eefb'), SPORT, 1 / 2.4);
      mRing(W, SPAWN.x, SPAWN.z, 0.022, 2.55, 2.72, 36, cA('#ffffff', 0), FLAT, 0);
      mRing(W, SPAWN.x, SPAWN.z, 0.024, 2.15, 2.26, 30, cA('#2fb8ee', 1), FLAT, 0);
      mRing(W, SPAWN.x, SPAWN.z, 0.026, 1.30, 1.38, 26, cA('#e2b040', 1), FLAT, 0);
      [0, 1, 2].forEach(function (k) {
        var zz = SPAWN.z - 1.0 - k * 0.62, w = 0.62 + k * 0.08;
        hb(W, 0, 0.032, zz - 0.16, w, 0.02, 0.16, '#2fb8ee', 2, FLAT, 0.3);
        hb(W, -w / 2 + 0.10, 0.032, zz, 0.20, 0.02, 0.20, '#2fb8ee', 2, FLAT, 0.3);
        hb(W, w / 2 - 0.10, 0.032, zz, 0.20, 0.02, 0.20, '#2fb8ee', 2, FLAT, 0.3);
      });
    })();

    // MAIN AXIS — v20.0 RIVALS-style dark charcoal runner carpet: white chevrons, gold left / purple right edge lines, grating strips
    (function () {
      var x0 = -2.75, x1 = 2.75, z0 = -11.1, z1 = 1.4, zz, k;
      // metal grating trenches on both sides of the runner (bright lattice floor grates)
      [-1, 1].forEach(function (s2) {
        var gx0 = s2 < 0 ? -4.35 : 2.75, gx1 = s2 < 0 ? -2.75 : 4.35;
        fQuad(W, gx0, z0, gx1, z1, 0.012, cA('#c6d0dd'), CONCRETE, 1 / 1.2);
        for (var gz = z0; gz < z1; gz += 0.42) fQuad(W, gx0 + 0.05, gz, gx1 - 0.05, gz + 0.16, 0.014, cA('#9daebe'), FLAT, 0);
        for (var gx = gx0 + 0.45; gx < gx1 - 0.1; gx += 0.5) fQuad(W, gx, z0 + 0.04, gx + 0.07, z1 - 0.04, 0.016, cA('#aebdd0'), FLAT, 0);
      });
      // charcoal runner carpet
      fQuad(W, x0, z0, x1, z1, 0.02, cA('#232935'), SPORT, 1 / 2.4);
      // left edge = gold, right edge = purple (facing north) — like the real RIVALS hallway
      fQuad(W, x0 - 0.16, z0, x0, z1, 0.026, cA('#e8c33a', 1), FLAT, 0);
      fQuad(W, x1, z0, x1 + 0.16, z1, 0.026, cA('#b64cf0', 1), FLAT, 0);
      // big white chevrons (V) pointing north along the runner (same verified chevron as v14)
      function chev(cx, cz, w, t) {
        var c2 = cA('#f5f7fb'), xa = cx - w, xb = cx + w, za = cz - w, zb = cz, tz = cz - w + t * 1.9;
        mQuad(W, [xa, 0.03, zb], [cx - w, 0.03, tz], [cx, 0.03, tz], [cx, 0.03, za], c2, FLAT, null);
        mQuad(W, [cx, 0.03, za], [cx, 0.03, tz], [xb, 0.03, tz], [xb, 0.03, zb], c2, FLAT, null);
      }
      for (k = 0; k < 4; k++) chev(0, 0.4 - k * 2.75, 1.55, 0.44);
    })();

    /* ---------- 1b. v20.0 colour-coded guide lanes: straight runs + soft 90° arc bends (0.44 m wide) ---------- */
    (function () {
      var LW = 0.22, Y = 0.03;
      function hseg(zc, xa, xb, c) { fQuad(W, Math.min(xa, xb), zc - LW, Math.max(xa, xb), zc + LW, Y, c, FLAT, 0); }
      function vseg(xc, za, zb, c) { fQuad(W, xc - LW, Math.min(za, zb), xc + LW, Math.max(za, zb), Y, c, FLAT, 0); }
      function arc(cx, cz, R, a0, a1, c) { mRing(W, cx, cz, Y, R - LW, R + LW, 18, c, FLAT, 0, a0, a1); }
      function dot(x, z, c) { mDisc(W, x, z, Y + 0.002, 0.62, 18, c, FLAT, 0); mRing(W, x, z, Y + 0.004, 0.62, 0.76, 18, c, FLAT, 0); }

      // GOLD — WEAPONS (west showroom)
      var or = cA('#e8b93a', 1);
      hseg(-2.0, -3.6, -19.0, or); arc(-19.0, -7.0, 5.0, Math.PI / 2, Math.PI, or);
      vseg(-24.0, -7.0, -15.75, or); arc(-28.0, -15.75, 4.0, -Math.PI / 2, 0, or);
      hseg(-19.75, -28.0, -36.4, or); dot(-36.6, -19.75, or);

      // MAGENTA — SHOOTING RANGE (north-east targets)
      var rd = cA('#b64cf0', 1);
      hseg(-2.0, 3.6, 20.5, rd); arc(20.5, -6.5, 4.5, 0, Math.PI / 2, rd);
      vseg(25.0, -6.5, -28.5, rd); arc(29.5, -28.5, 4.5, Math.PI, Math.PI * 1.5, rd);
      vseg(29.5, -28.5, -32.4, rd); dot(29.5, -32.6, rd);

      // GREEN — PARKOUR (east-south 8-step course)
      var gr = cA('#27c9a4', 1);
      hseg(3.0, 2.55, 10.5, gr); arc(10.5, 6.5, 3.5, -Math.PI / 2, 0, gr);
      vseg(14.0, 6.5, 15.0, gr); arc(17.5, 15.0, 3.5, Math.PI / 2, Math.PI, gr);
      hseg(18.5, 17.5, 21.4, gr); dot(21.7, 18.5, gr);

      // GOLD — RANKING champions walk (duel court → curved podium)
      var gd = cA('#e2b040', 1);
      fQuad(W, -2.4, -33.9, 2.4, -26.95, 0.016, cA('#2a3242'), SPORT, 1 / 2.5);
      fQuad(W, -2.4, -33.9, -2.26, -26.95, 0.02, gd, FLAT, 0);
      fQuad(W, 2.26, -33.9, 2.4, -26.95, 0.02, gd, FLAT, 0);
      for (var k = 0; k < 3; k++) {
        var zz2 = -28.0 - k * 1.9;
        fQuad(W, -0.55, zz2, 0.55, zz2 + 0.16, 0.021, cA('#ffffff', 0), FLAT, 0);
        fQuad(W, -0.55, zz2 + 0.16, 0, zz2 + 0.5, 0.021, cA('#ffffff', 0), FLAT, 0);
        fQuad(W, 0, zz2 + 0.5, 0.55, zz2 + 0.16, 0.021, cA('#ffffff', 0), FLAT, 0);
      }
    })();

    /* ---------- 2. WALLS — bright concrete panels, aluminium curtain wall (sky glass), slim trims ---------- */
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
      // lower bright concrete panel band 0..4.6 (4 m panel joints come from the CONCRETE tile)
      wallQuad(W, side, -WALL, WALL, 0, 4.6, 0.02, cA('#d3dcea'), CONCRETE, 0.25);
      // brushed-steel baseboard + slim warm gold reveal at 4.6
      wallBox(W, side, 0, 0.24, 0.14, 2 * WALL, 0.48, 0.28, '#bcc8da', 0, 17, 0.35);
      wallBox(W, side, 0, 4.60, 0.14, 2 * WALL, 0.14, 0.22, '#cf9f3e', 1, FLAT, 0.3);
      // upper bright sky-glass curtain wall 4.68..13.3 (translucent glass pass)
      wallQuad(Ga, side, -WALL, WALL, 4.68, 13.3, 0.03, cGl('#a9d4ff', 0.26), FLAT, 0.2);
      // aluminium mullions every 4 m + transom at 9.0
      for (var u = -WALL; u <= WALL; u += 4) wallBox(W, side, u, 8.96, 0.16, 0.16, 8.7, 0.26, '#aebdd2', 0, FLAT, 0.4);
      wallBox(W, side, 0, 9.0, 0.16, 2 * WALL, 0.18, 0.28, '#aebdd2', 0, FLAT, 0.4);
      // cornice + warm light cove
      wallBox(W, side, 0, 13.66, 0.22, 2 * WALL, 0.72, 0.50, '#e4eaf3', 0, 17, 0.3);
      wallBox(W, side, 0, 13.24, 0.18, 2 * WALL, 0.10, 0.26, '#ffd76a', 1, FLAT, 0.3);
      // structural pilasters every 8 m — light stone + twin cool LED slots
      // v21.0 — skip the ones on the north wall behind the wall-flush LED ranking board (they sat 3–6 cm behind
      //         the screen glass and z-fought through it as vertical dashed seams on 16-bit depth buffers)
      for (var u2 = -WALL; u2 <= WALL; u2 += 8) {
        if (side === 'north' && Math.abs(u2) <= 16) continue;
        wallBox(W, side, u2, 6.7, 0.26, 0.95, 13.4, 0.52, '#e2e8f2', 0, 17, 0.3);
        wallBox(W, side, u2, 0.26, 0.32, 1.15, 0.52, 0.64, '#bcc8da', 0, FLAT, 0.4);
        wallBox(W, side, u2 - 0.40, 6.7, 0.47, 0.06, 12.2, 0.06, '#9bd6f6', 1, FLAT, 0.3);
        wallBox(W, side, u2 + 0.40, 6.7, 0.47, 0.06, 12.2, 0.06, '#9bd6f6', 1, FLAT, 0.3);
      }
      // gable infill above the cornice up to the curved vault (north/south walls only)
      if (side === 'north' || side === 'south') {
        for (var gx = -WALL; gx < WALL; gx += 4) {
          var y0 = 14.0, yA = vaultY(gx), yB = vaultY(gx + 4);
          var g0 = WP(side, gx, y0, 0.02), g1 = WP(side, gx + 4, y0, 0.02), g2 = WP(side, gx + 4, yB, 0.02), g3 = WP(side, gx, yA, 0.02);
          mQuad(W, g0, g1, g2, g3, cA('#e6ecf5'), CONCRETE, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        }
      }
    });
    // perimeter collision walls (2 m thick just outside the inner face)
    colBox(0, -41, 86, 2.2, 30, 0);
    colBox(0, 41, 86, 2.2, 30, 0);
    colBox(-41, 0, 2.2, 86, 30, 0);
    colBox(41, 0, 2.2, 86, 30, 0);

    /* ---------- 3. bright arched glass skylight vault + slim white-steel arch ribs + daylight strips ---------- */
    (function () {
      var NX = 16, NZ = 10, ix, iz;
      for (ix = 0; ix < NX; ix++) {
        var x0 = -WALL + (2 * WALL) * ix / NX, x1 = -WALL + (2 * WALL) * (ix + 1) / NX;
        var yy0 = vaultY(x0), yy1 = vaultY(x1);
        var col0 = (ix % 4 === 0) ? cGl('#bfe2ff', 0.42) : cGl('#e2f2ff', 0.34);
        for (iz = 0; iz < NZ; iz++) {
          var z0 = -WALL + (2 * WALL) * iz / NZ, z1 = -WALL + (2 * WALL) * (iz + 1) / NZ;
          mQuad(Ga, [x0, yy0, z0], [x0, yy0, z1], [x1, yy1, z1], [x1, yy1, z0], col0, FLAT, [[0.37, 0.37], [0.37, 0.47], [0.47, 0.47], [0.47, 0.37]]);
        }
      }
      var trussZ = [-35, -23.4, -11.7, 0, 11.7, 23.4, 35];
      var ptsMain = [], ptsInner = [];
      for (ix = 0; ix <= 20; ix++) {
        var xx = -WALL + 2 * WALL * ix / 20;
        ptsMain.push([xx, vaultY(xx) - 0.30]);
        ptsInner.push([xx, vaultY(xx) - 1.25]);
      }
      var cSteel = cA('#8ea2be'), cSteel2 = cA('#b9c9dd'), cLamp = cA('#fff4d6', 2);
      trussZ.forEach(function (tz) {
        mBeamXY(W, ptsMain, 0.26, 0.30, cSteel, 17, tz);
        mBeamXY(W, ptsInner, 0.09, 0.10, cSteel2, FLAT, tz);
        mBeamXY(W, ptsInner, 0.04, 0.04, cLamp, FLAT, tz - 0.12);
        for (var i = 0; i < 20; i += 2) {
          var a = ptsMain[i], b = ptsInner[i + 1];
          mBeamXY(W, [[a[0], a[1]], [b[0], b[1]]], 0.06, 0.06, cSteel2, FLAT, tz);
        }
      });
      for (var px = -30; px <= 30; px += 10) {
        var pyy = vaultY(px) - 0.24;
        hb(W, px, pyy, 0, px === 0 ? 0.44 : 0.22, px === 0 ? 0.40 : 0.26, 80.6, px === 0 ? '#7d92b0' : '#a9bbd2', 0, FLAT, 0.3);
      }
      hb(W, 0, vaultY(0) - 0.62, 0, 0.14, 0.10, 80.2, '#fff4d6', 2, FLAT, 0.3);
      [-29.2, -17.5, -5.85, 5.85, 17.5, 29.2].forEach(function (rz) {
        mBeamXY(W, ptsMain.map(function (p) { return [p[0], p[1] + 0.22]; }), 0.08, 0.09, cA('#dbe6f4'), FLAT, rz);
      });
      for (var mx = -35; mx <= 35; mx += 5) {
        if (mx % 10 === 0) continue;
        hb(W, mx, vaultY(mx) - 0.30, 0, 0.10, 0.10, 80.2, '#c3d2e4', 0, FLAT, 0.3);
      }
      [-30, -18, -6, 6, 18, 30].forEach(function (lx) {
        var ly = vaultY(lx) - 0.82;
        hb(W, lx, ly + 0.10, 0, 0.60, 0.14, 80.2, '#b9c9dd', 0, FLAT, 0.3);
        hb(W, lx, ly, 0, 0.40, 0.07, 79.6, '#fffbea', 2, FLAT, 0.3);
      });
      // huge bright skylight panes under the vault (6 bays — soft daylight glow)
      [-29.2, -17.55, -5.85, 5.85, 17.55, 29.2].forEach(function (pz) {
        hb(W, 0, 21.10, pz, 27.0, 0.22, 6.10, '#c3d3e6', 0, FLAT, 0.3);
        hb(W, 0, 20.96, pz, 25.4, 0.10, 4.70, '#ffffff', 2, FLAT, 0.3);
        hb(W, 0, 20.90, pz, 18.6, 0.05, 1.50, '#c9e8ff', 2, FLAT, 0.3);
        for (var mx2 = -12; mx2 <= 12; mx2 += 4) hb(W, mx2, 20.90, pz, 0.26, 0.07, 4.74, '#b3c5db', 0, FLAT, 0.3);
        hb(W, 0, 20.90, pz - 2.42, 25.6, 0.06, 0.16, '#8fd4f6', 1, FLAT, 0.3);
        hb(W, 0, 20.90, pz + 2.42, 25.6, 0.06, 0.16, '#8fd4f6', 1, FLAT, 0.3);
      });
    })();

    /* ---------- 4. 2F balconies (east viewing deck + south terrace) with bright glass railings ---------- */
    function buildBalcony(b, edges) {
      hb(W, (b.x0 + b.x1) / 2, b.y - 0.5, (b.z0 + b.z1) / 2, b.x1 - b.x0, 0.9, b.z1 - b.z0, '#dbe3ee', 0, 17, 0.3);
      hb(W, (b.x0 + b.x1) / 2, b.y - 0.09, (b.z0 + b.z1) / 2, (b.x1 - b.x0) + 0.1, 0.18, (b.z1 - b.z0) + 0.1, '#f0f4f9', 0, FLAT, 0.4);
      colBox((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0, 0.22, b.y - 0.22);
      var cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      hb(W, cx, b.y - 0.24, b.z0 - 0.03, b.x1 - b.x0, 0.08, 0.06, '#8fd4f6', 1, FLAT, 0.3);
      hb(W, cx, b.y - 0.24, b.z1 + 0.03, b.x1 - b.x0, 0.08, 0.06, '#8fd4f6', 1, FLAT, 0.3);
      hb(W, b.x0 - 0.03, b.y - 0.24, cz, 0.06, 0.08, b.z1 - b.z0, '#8fd4f6', 1, FLAT, 0.3);
      hb(W, b.x1 + 0.03, b.y - 0.24, cz, 0.06, 0.08, b.z1 - b.z0, '#8fd4f6', 1, FLAT, 0.3);
      edges.forEach(function (e) {
        var len = e.a1 - e.a0, n = Math.max(1, Math.round(len / 4)), i;
        for (i = 0; i <= n; i++) {
          var t = e.a0 + len * i / n;
          var px = e.axis === 'x' ? t : e.at, pz = e.axis === 'x' ? e.at : t;
          mCyl(W, px, pz, b.y, b.y + 0.12, 0.07, 0.07, 8, cA('#aebdd2'), FLAT, 0.4, false, false);
          hb(W, px, b.y + 0.68, pz, 0.10, 1.24, 0.10, '#aebdd2', 0, FLAT, 0.4);
        }
        var mx2 = e.axis === 'x' ? (e.a0 + e.a1) / 2 : e.at, mz2 = e.axis === 'x' ? e.at : (e.a0 + e.a1) / 2;
        if (e.axis === 'x') {
          hb(W, mx2, b.y + 1.24, mz2, len, 0.10, 0.14, '#c3cfdf', 0, FLAT, 0.4);
          hb(W, mx2, b.y + 1.34, mz2, len, 0.035, 0.05, '#9fe4ff', 2, FLAT, 0.3);
          mQuad(Ga, [e.a0, b.y + 0.16, e.at], [e.a1, b.y + 0.16, e.at], [e.a1, b.y + 1.20, e.at], [e.a0, b.y + 1.20, e.at], cGl('#d3ebff', 0.30), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
          mQuad(Ga, [e.a1, b.y + 0.16, e.at], [e.a0, b.y + 0.16, e.at], [e.a0, b.y + 1.20, e.at], [e.a1, b.y + 1.20, e.at], cGl('#d3ebff', 0.30), FLAT, null);
          colBox(mx2, mz2, len, 0.34, 1.34, b.y);
        } else {
          hb(W, mx2, b.y + 1.24, mz2, 0.14, 0.10, len, '#c3cfdf', 0, FLAT, 0.4);
          hb(W, mx2, b.y + 1.34, mz2, 0.05, 0.035, len, '#9fe4ff', 2, FLAT, 0.3);
          mQuad(Ga, [e.at, b.y + 0.16, e.a0], [e.at, b.y + 0.16, e.a1], [e.at, b.y + 1.20, e.a1], [e.at, b.y + 1.20, e.a0], cGl('#d3ebff', 0.30), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
          mQuad(Ga, [e.at, b.y + 0.16, e.a1], [e.at, b.y + 0.16, e.a0], [e.at, b.y + 1.20, e.a0], [e.at, b.y + 1.20, e.a1], cGl('#d3ebff', 0.30), FLAT, null);
          colBox(mx2, mz2, 0.34, len, 1.34, b.y);
        }
      });
    }
    buildBalcony(BAL_E, [
      { axis: 'z', at: BAL_E.x0, a0: BAL_E.z0, a1: BAL_E.z1 },
      { axis: 'x', at: BAL_E.z0, a0: BAL_E.x0, a1: BAL_E.x1 },
      { axis: 'x', at: BAL_E.z1, a0: BAL_E.x0, a1: BAL_E.x1 }
    ]);
    buildBalcony(BAL_S, [
      { axis: 'x', at: BAL_S.z0, a0: BAL_S.x0, a1: BAL_S.x1 },
      { axis: 'z', at: BAL_S.x0, a0: BAL_S.z0, a1: BAL_S.z1 },
      { axis: 'z', at: BAL_S.x1, a0: BAL_S.z0, a1: BAL_S.z1 }
    ]);
    // round balcony support columns (light stone, cyan collar)
    [[35.1, -18], [35.1, -8], [35.1, 2], [35.1, 12]].forEach(function (c) {
      mCyl(W, c[0], c[1], 0, 7.0, 0.30, 0.30, 16, cA('#e9eef6'), 17, 0.35, true, false);
      mCyl(W, c[0], c[1], 0, 0.55, 0.42, 0.40, 16, cA('#bcc8da'), 17, 0.35, true, false);
      mRing(W, c[0], c[1], 0.57, 0.30, 0.42, 16, cA('#7fd0f4', 1), FLAT, 0);
      colBox(c[0], c[1], 0.75, 0.75, 7.0, 0);
    });
    [[-30, 34.1], [-16, 34.1], [-2, 34.1], [12, 34.1], [26, 34.1]].forEach(function (c) {
      mCyl(W, c[0], c[1], 0, 7.0, 0.30, 0.30, 16, cA('#e9eef6'), 17, 0.35, true, false);
      mCyl(W, c[0], c[1], 0, 0.55, 0.42, 0.40, 16, cA('#bcc8da'), 17, 0.35, true, false);
      mRing(W, c[0], c[1], 0.57, 0.30, 0.42, 16, cA('#7fd0f4', 1), FLAT, 0);
      colBox(c[0], c[1], 0.75, 0.75, 7.0, 0);
    });
    // v20.0 curved viewing terrace bulging from the east balcony (soft architectural curve)
    (function () {
      var bx = BAL_E.x0, bz = -9.0, br = 2.9;
      mRing(W, bx, bz, BAL_E.y, 0, br, 22, cA('#e9eef6'), 17, 0.3, Math.PI / 2, Math.PI * 1.5);
      mCyl(W, bx, bz, BAL_E.y - 0.42, BAL_E.y, br, br, 22, cA('#dbe3ee'), 17, 0.3, false, false, Math.PI / 2, Math.PI * 1.5);
      mRing(W, bx, bz, BAL_E.y - 0.44, br - 0.10, br + 0.02, 22, cA('#8fd4f6', 1), FLAT, 0, Math.PI / 2, Math.PI * 1.5);
      mCyl(Ga, bx, bz, BAL_E.y + 0.14, BAL_E.y + 1.16, br - 0.05, br - 0.05, 22, cGl('#d3ebff', 0.30), FLAT, 0.2, false, false, Math.PI / 2, Math.PI * 1.5);
      mRing(W, bx, bz, BAL_E.y + 1.20, br - 0.12, br + 0.02, 22, cA('#c3cfdf'), FLAT, 0, Math.PI / 2, Math.PI * 1.5);
      mRing(W, bx, bz, BAL_E.y + 1.24, br - 0.08, br - 0.02, 22, cA('#9fe4ff', 2), FLAT, 0, Math.PI / 2, Math.PI * 1.5);
      colBox(bx - br * 0.5, bz, br, br * 1.5, 0.22, BAL_E.y - 0.22);
    })();

    /* ---------- 5. v20.0 NORTH WALL — wall-flush rounded LED RANKING wall (zero gap) + curved 3-tier podium ---------- */
    (function () {
      var cx = BOARD.x, w = BOARD.w, h = BOARD.h, cy = BOARD.y + h / 2, zf = BOARD.z;
      // brushed light-metal rounded frame, extruded straight back to the wall plane (no gap)
      // v21.0 — every stacked plate is ≥ 12 cm apart (16-bit depth buffers at ~11 m have ~3 cm z steps →
      //         the old 3.5–10 cm gaps z-fought between plates and drew contour-seam lines across the screen)
      rrectPlate(W, cx, cy, zf - 0.40, -40.0, w + 1.40, h + 1.40, 0.70, cA('#a9b8cc'), 17, 1, cA('#93a4bb'));   // soft shadow back-plate (flush to the wall)
      rrectPlate(W, cx, cy, zf - 0.26, zf - 0.40, w + 1.30, h + 1.30, 0.66, cA('#dfe6f0'), 17, 1, cA('#b9c6d8'));  // brushed light-metal rounded frame
      rrectPlate(W, cx, cy, zf - 0.14, zf - 0.26, w + 0.36, h + 0.36, 0.46, cA('#ffd35a', 2), FLAT, 1, cA('#e0a938')); // warm gold inner light rim
      rrectPlate(W, cx, cy, zf, zf - 0.14, w, h, 0.34, cA('#0a1730'), FLAT, 1, cA('#081226'));                 // dark-glass LED screen face (front)
      // LED header underline + subtle scanlines floating 14 cm in front of the glass (never z-fight with it)
      hb(W, cx, BOARD.y + h - 1.02, zf + 0.14, w - 0.9, 0.06, 0.024, '#ffd35a', 1, FLAT, 0.3);
      hb(W, cx, BOARD.y + h - 1.66, zf + 0.14, w - 1.6, 0.02, 0.024, '#1c3a66', 1, FLAT, 0.3);
      for (var r = 0; r < 8; r++) hb(W, cx, BOARD.y + 1.15 + r * 0.62, zf + 0.14, w - 1.2, 0.014, 0.024, '#14335c', 1, FLAT, 0.3);
      // round stone columns flanking the ranking wall with gold light rods
      [-1, 1].forEach(function (sg) {
        var fx = cx + sg * (w / 2 + 1.55);
        mCyl(W, fx, -39.6, 0, 13.2, 0.42, 0.42, 22, cA('#e9eef6'), 17, 0.3, true, false);
        mCyl(W, fx, -39.6, 0, 0.55, 0.54, 0.52, 22, cA('#bcc8da'), 17, 0.3, true, false);
        mCyl(W, fx, -39.14, 0.7, 12.6, 0.05, 0.05, 8, cA('#ffd35a', 2), FLAT, 0.3, false, false);
        hb(W, fx, 13.34, -39.6, 0.92, 0.22, 0.92, '#ffd35a', 1, FLAT, 0.3);
        colBox(fx, -39.6, 0.9, 0.9, 13.2, 0);
      });
    })();
    (function () {
      // low round dais
      mCyl(W, 0, -36.8, 0.02, 0.16, 3.25, 3.25, 46, cA('#e9eef6'), 17, 0.3, true, false);
      mRing(W, 0, -36.8, 0.162, 3.05, 3.22, 46, cA('#ffd35a', 1), FLAT, 0);
      colBox(0, -36.8, 6.5, 6.5, 0.16, 0);
      // 2nd (silver, left) · 1st (gold, centre) · 3rd (bronze, right) — round curved podiums
      var pods = [
        { x: -1.95, z: -37.4, r: 0.94, h: 0.78, body: '#e7edf5', trim: '#c3cfdf', n: '2', num: '#5b6c85' },
        { x: 0, z: -37.85, r: 1.12, h: 1.16, body: '#f4f7fb', trim: '#ffd35a', n: '1', num: '#b98a1e' },
        { x: 1.95, z: -37.4, r: 0.94, h: 0.52, body: '#e7edf5', trim: '#e0a273', n: '3', num: '#9a6240' }
      ];
      pods.forEach(function (p) {
        var y0 = 0.16, y1 = 0.16 + p.h;
        mCyl(W, p.x, p.z, y0, y1, p.r, p.r, 32, cA(p.body), 17, 0.3, true, false);
        mRing(W, p.x, p.z, y1 + 0.004, p.r - 0.16, p.r - 0.02, 32, cA(p.trim, 1), FLAT, 0);
        digit7(W, p.n, p.x, y0 + p.h * 0.5, p.z + p.r + 0.012, p.h * 0.52, p.num, 0);
        colBox(p.x, p.z, p.r * 2, p.r * 2, p.h, y0);
      });
      // golden champion trophy on the top step
      var tx = 0, tz = -37.85, ty = 1.32;
      mCyl(W, tx, tz, ty, ty + 0.10, 0.26, 0.22, 20, cA('#e2b040'), 17, 0.4, true, false);
      mCyl(W, tx, tz, ty + 0.10, ty + 0.30, 0.055, 0.055, 12, cA('#ffd35a', 1), FLAT, 0.5, false, false);
      mCyl(W, tx, tz, ty + 0.30, ty + 0.62, 0.10, 0.30, 22, cA('#ffd35a', 1), FLAT, 0.5, false, true);
      mRing(W, tx, tz, ty + 0.63, 0.25, 0.31, 22, cA('#fff2b8', 2), FLAT, 0);
      mSphere(W, tx, ty + 0.74, tz, 0.085, 4, 10, cA('#fff6cc', 2), FLAT, 1);
      // curved inflatable-look "RANKING" arch over the podium?? no — keep clean
    })();

    /* ---------- 5b. v20.0 north-wall wayfinding boards (rounded plates flush on the wall) ---------- */
    (function () {
      var defs = [
        { x: -29.5, w: 13.5, h: 3.8, yc: 7.9, trim: '#e8b93a', glass: '#f7f9fd' },
        { x: 28.5, w: 13.5, h: 3.8, yc: 7.9, trim: '#b64cf0', glass: '#f7f9fd' }
      ];
      defs.forEach(function (d) {
        rrectPlate(W, d.x, d.yc, -39.44, -40.0, d.w + 0.46, d.h + 0.46, 0.62, cA(d.trim, 1), FLAT, 1, cA(d.trim));
        rrectPlate(W, d.x, d.yc, -39.40, -39.44, d.w, d.h, 0.54, cA(d.glass), 17, 1, cA(d.glass));
      });
      // ARMORY side (left): rhythm of rounded stone fins + two round weapon-rack medallions
      for (var fx = -35.4; fx <= -23.6; fx += 1.47) {
        mCyl(W, fx, -39.72, 0.5, 4.35, 0.13, 0.13, 12, cA('#e9eef6'), 17, 0.4, true, false);
      }
      [-31.6, -27.4].forEach(function (rx) {
        vDiscZ(W, rx, 2.7, -39.50, 1.25, 26, cA('#e9eef6'), 17, 1);
        vRingZ(W, rx, 2.7, -39.49, 1.25, 1.33, 26, cA('#e8b93a', 1), FLAT, 1);
        // simple rifle silhouette (rounded receiver + barrel + stock + magazine) in brushed steel
        hb(W, rx - 0.10, 2.74, -39.42, 0.86, 0.18, 0.10, '#4f6584', 0, FLAT, 0.5);
        hb(W, rx + 0.62, 2.74, -39.42, 0.56, 0.07, 0.07, '#4f6584', 0, FLAT, 0.5);
        hb(W, rx + 0.94, 2.74, -39.42, 0.10, 0.12, 0.09, '#e8b93a', 1, FLAT, 0.5);
        hb(W, rx - 0.62, 2.68, -39.42, 0.36, 0.24, 0.10, '#4f6584', 0, FLAT, 0.5);
        hb(W, rx - 0.06, 2.52, -39.42, 0.14, 0.30, 0.08, '#4f6584', 0, FLAT, 0.5);
        hb(W, rx + 0.16, 2.90, -39.42, 0.44, 0.07, 0.07, '#7c93b2', 0, FLAT, 0.5);
      });
      // RANGE side (right): three round shooting targets on the wall + crosshair ticks
      [22.8, 27.8, 32.8].forEach(function (tx) {
        var tyy = 2.85, rz = -39.55;
        vDiscZ(W, tx, tyy, rz, 1.35, 28, cA('#3a5178'), FLAT, 1);
        vRingZ(W, tx, tyy, rz + 0.01, 0.94, 1.14, 28, cA('#ffffff'), FLAT, 1);
        vRingZ(W, tx, tyy, rz + 0.01, 0.54, 0.76, 24, cA('#ff5566', 1), FLAT, 1);
        vDiscZ(W, tx, tyy, rz + 0.01, 0.25, 16, cA('#ffd35a', 2), FLAT, 1);
        hb(W, tx, tyy, rz + 0.02, 2.42, 0.045, 0.02, '#ffffff', 1, FLAT, 0.3);
        hb(W, tx, tyy, rz + 0.02, 0.045, 2.42, 0.02, '#ffffff', 1, FLAT, 0.3);
      });
      // rounded shooting counter + two low glass lane dividers
      stadiumSlabX(W, 21.4, 33.6, -34.6, 0.42, 0.02, 1.04, cA('#e7edf5'), 17, 0.35, cA('#f6f9fd'));
      hb(W, 27.5, 1.07, -34.6, 12.0, 0.06, 0.56, '#b64cf0', 1, FLAT, 0.3);
      colBox(27.5, -34.6, 12.9, 0.95, 1.06, 0);
      [25.3, 30.3].forEach(function (dx) {
        mQuad(Ga, [dx, 0.06, -39.4], [dx, 0.06, -35.1], [dx, 1.75, -35.1], [dx, 1.75, -39.4], cGl('#d3ebff', 0.30), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        mQuad(Ga, [dx, 0.06, -35.1], [dx, 0.06, -39.4], [dx, 1.75, -39.4], [dx, 1.75, -35.1], cGl('#d3ebff', 0.30), FLAT, null);
        hb(W, dx, 1.79, -37.25, 0.08, 0.08, 4.3, '#b7c3d4', 0, FLAT, 0.4);
        colBox(dx, -37.25, 0.2, 4.3, 1.8, 0);
      });
    })();

    /* ---------- 6. west-wall glass weapon showroom (ARMORY wing — bright glass, pure display) ---------- */
    (function () {
      [[-33.6, -14.4], [-5.2, 14.6]].forEach(function (rg) {
        var zc = (rg[0] + rg[1]) / 2, len = rg[1] - rg[0];
        hb(W, -39.82, 2.9, zc, 0.12, 4.6, len, '#e3e9f3', 0, 17, 0.35);
        hb(W, -39.74, 4.86, zc, 0.14, 0.10, len, '#8fd4f6', 1, FLAT, 0.3);
        hb(W, -39.74, 5.06, zc, 0.14, 0.08, len, '#f0b23c', 1, FLAT, 0.3);
      });
      SHOW_Z.forEach(function (z, idx) {
        // pedestal
        hb(W, -39.25, 0.46, z, 1.55, 0.92, 2.72, '#dfe6f0', 0, FLAT, 0.4);
        hb(W, -39.25, 0.95, z, 1.66, 0.08, 2.84, '#eef2f8', 0, FLAT, 0.4);
        // frame posts (front + back)
        [-1.30, 1.30].forEach(function (dz) {
          hb(W, -38.60, 2.12, z + dz, 0.10, 2.36, 0.10, '#aebdd2', 0, FLAT, 0.4);
          hb(W, -39.72, 2.12, z + dz, 0.10, 2.36, 0.10, '#aebdd2', 0, FLAT, 0.4);
        });
        // canopy + top light
        hb(W, -39.16, 3.40, z, 1.54, 0.22, 2.90, '#dbe3ee', 0, FLAT, 0.4);
        hb(W, -39.16, 3.27, z, 1.10, 0.06, 2.42, '#ffffff', 2, FLAT, 0.3);
        // pale back panel
        hb(W, -39.70, 2.12, z, 0.08, 2.36, 2.50, '#dbe7f5', 0, FLAT, 0.3);
        // translucent glass front + sides
        mQuad(Ga, [-38.55, 0.99, z - 1.25], [-38.55, 0.99, z + 1.25], [-38.55, 3.30, z + 1.25], [-38.55, 3.30, z - 1.25], cGl('#d3ebff', 0.26), FLAT, [[0.37, 0.37], [0.47, 0.37], [0.47, 0.47], [0.37, 0.47]]);
        mQuad(Ga, [-39.68, 0.99, z - 1.25], [-38.55, 0.99, z - 1.25], [-38.55, 3.30, z - 1.25], [-39.68, 3.30, z - 1.25], cGl('#d3ebff', 0.20), FLAT, null);
        mQuad(Ga, [-38.55, 0.99, z + 1.25], [-39.68, 0.99, z + 1.25], [-39.68, 3.30, z + 1.25], [-38.55, 3.30, z + 1.25], cGl('#d3ebff', 0.20), FLAT, null);
        // accent rim on the case front
        hb(W, -38.55, 2.14, z - 1.26, 0.06, 2.30, 0.05, '#5cc3ee', 1, FLAT, 0.3);
        hb(W, -38.55, 2.14, z + 1.26, 0.06, 2.30, 0.05, '#5cc3ee', 1, FLAT, 0.3);
        hb(W, -38.55, 3.29, z, 0.06, 0.05, 2.56, '#5cc3ee', 1, FLAT, 0.3);
        hb(W, -39.16, 0.925, z, 0.06, 0.05, 2.50, '#5cc3ee', 1, FLAT, 0.3);
        // weapon silhouette — colour accent cycles per case
        var wc = ['#e0a938', '#f08a2e', '#2fb8ee', '#5b6c85'][idx % 4], dk = '#7c8fa8', md = '#a9bcd4';
        hb(W, -39.12, 1.98, z - 0.15, 0.12, 0.17, 1.06, md, 0, FLAT, 0.6);
        hb(W, -39.12, 1.98, z + 0.62, 0.06, 0.075, 0.56, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 1.98, z + 0.94, 0.10, 0.11, 0.15, wc, 2, FLAT, 0.4);
        hb(W, -39.12, 1.88, z + 0.20, 0.085, 0.30, 0.17, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 1.92, z - 0.84, 0.10, 0.17, 0.46, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 2.11, z - 0.05, 0.075, 0.095, 0.40, dk, 0, FLAT, 0.6);
        hb(W, -39.12, 2.185, z - 0.05, 0.055, 0.03, 0.26, wc, 2, FLAT, 0.4);
        hb(W, -39.12, 1.70, z - 0.20, 0.08, 0.22, 0.13, dk, 0, FLAT, 0.6);
        colBox(-39.15, z, 1.95, 2.95, 3.55, 0);
      });
      // light stone speaker columns + frosted light slats on the west & east curtain walls
      ['west', 'east'].forEach(function (side) {
        var sxg = side === 'west' ? -1 : 1;
        [-30, -14, 14, 30].forEach(function (u) {
          var px2 = sxg * (WALL - 0.42);
          hb(W, px2, 8.2, u, 0.36, 4.6, 1.15, '#e3e9f3', 0, FLAT, 0.4);
          for (var sp = 0; sp < 4; sp++) {
            hb(W, px2 - sxg * 0.20, 6.5 + sp * 1.12, u, 0.06, 0.62, 0.86, '#c3cfdf', 0, FLAT, 0.3);
            hb(W, px2 - sxg * 0.22, 6.5 + sp * 1.12 + 0.25, u, 0.04, 0.10, 0.7, '#8fd4f6', 1, FLAT, 0.3);
          }
        });
      });
    })();

    /* ---------- 7. DUEL COURT — capsule platforms with VS pads, rounded sign plates, team light posts ---------- */
    PADS_DUEL.forEach(function (p) {
      var blue = p.team === 0;
      var padC = blue ? '#2f8fe8' : '#ef4f6a';
      var padLt = blue ? '#8fd0ff' : '#ff9aaa';
      var R = p.rad;
      mDisc(W, p.x, p.z, 0.03, R + 0.16, 34, cA(blue ? '#cfe2fb' : '#fbd7dc'), SPORT, 1 / 2.2);
      mRing(W, p.x, p.z, 0.036, R - 0.14, R + 0.10, 34, cA(padC, 1), FLAT, 0);
      mRing(W, p.x, p.z, 0.040, R - 0.70, R - 0.56, 28, cA(padLt, 1), FLAT, 0);
      mDisc(W, p.x, p.z, 0.044, 0.42, 18, cA(padLt, 2), FLAT, 0);
      colBox(p.x, p.z, R * 1.9, R * 1.9, 0.06, 0);
      // team light post at the outer side of the pad (blue on left, red on right)
      var sx = p.x + (blue ? -(R + 0.85) : (R + 0.85));
      mCyl(W, sx, p.z, 0, 2.9, 0.085, 0.06, 10, cA('#c3cfdf'), FLAT, 0.5, false, false);
      mSphere(W, sx, 3.02, p.z, 0.16, 4, 8, cA(padLt, 2), FLAT, 1);
      hb(W, sx, 2.35, p.z, 0.08, 0.62, 0.52, padC, 2, FLAT, 0.4);
      colBox(sx, p.z, 0.30, 0.30, 2.4, 0);
    });
    DUEL_SETS.forEach(function (s) {
      var zm = s.mid;
      mCyl(W, s.x, zm, 0, 0.22, 0.86, 0.78, 20, cA('#dbe3ee'), 17, 0.4, true, false);
      mCyl(W, s.x, zm, 0.22, 2.92, 0.30, 0.24, 16, cA('#c3cfdf'), 17, 0.5, false, false);
      colBox(s.x, zm, 0.85, 0.85, 3.0, 0);
      // double-faced rounded sign plate (1v1 · 2v2 · 3v3) mounted on the column — DOM text sits on its front face
      var py = 2.25;
      rrectPlate(W, s.x, py, zm + 0.11, zm - 0.02, 3.05, 1.48, 0.34, cA(s.accent, 1), FLAT, 1, cA(s.accent));
      rrectPlate(W, s.x, py, zm + 0.095, zm - 0.04, 2.76, 1.20, 0.26, cA('#f6f9ff'), 17, 1, cA('#f6f9ff'));
      rrectPlate(W, s.x, py, zm - 0.09, zm + 0.02, 3.05, 1.48, 0.34, cA(s.accent, 1), FLAT, -1, cA(s.accent));
      rrectPlate(W, s.x, py, zm - 0.075, zm + 0.04, 2.76, 1.20, 0.26, cA('#f6f9ff'), 17, -1, cA('#f6f9ff'));
      hb(W, s.x, py + 0.80, zm, 1.5, 0.10, 0.30, s.accent, 2, FLAT, 0.3);
    });
    // low double-sided court-entrance plaques (duel court / ranking info) flanking the axis
    (function () {
      [{ x: -6.4, accent: '#2fb8ee' }, { x: 6.4, accent: '#ffd35a' }].forEach(function (pl) {
        var pz = -10.55, py = 1.12, pw = 3.1, ph = 1.15;
        rrectPlate(W, pl.x, py, pz + 0.06, pz - 0.02, pw + 0.18, ph + 0.18, 0.32, cA(pl.accent, 1), FLAT, 1, cA(pl.accent));
        rrectPlate(W, pl.x, py, pz + 0.08, pz - 0.02, pw, ph, 0.26, cA('#f6f9ff'), 17, 1, cA('#f6f9ff'));
        rrectPlate(W, pl.x, py, pz - 0.06, pz + 0.02, pw + 0.18, ph + 0.18, 0.32, cA(pl.accent, 1), FLAT, -1, cA(pl.accent));
        rrectPlate(W, pl.x, py, pz - 0.08, pz + 0.02, pw, ph, 0.26, cA('#f6f9ff'), 17, -1, cA('#f6f9ff'));
        [pl.x - 1.15, pl.x + 1.15].forEach(function (lx) {
          mCyl(W, lx, pz, 0, 0.56, 0.08, 0.07, 10, cA('#c3cfdf'), FLAT, 0.5, false, false);
        });
        colBox(pl.x, pz, pw + 0.2, 0.4, py + ph / 2, 0);
      });
    })();

    /* ---------- 7a2. v20.0 RIVALS truss ring light-rig (dark charcoal ring + spotlights) over the corridor ---------- */
    (function () {
      var cz = -4.4, ry = 10.6, R0 = 4.35, R1 = 5.05, hh = 0.46, cc = cA('#2a3039'), cc2 = cA('#3a424e');
      mCyl(W, 0, cz, ry, ry + hh, R1, R1, 40, cc, 17, 0.3, false, false);                 // outer wall
      mCyl(W, 0, cz, ry, ry + hh, R0, R0, 40, cc, 17, 0.3, false, false);                 // inner wall
      mRing(W, 0, cz, ry + hh, R0, R1, 40, cc2, 17, 0.3);                                  // top ring
      mRing(W, 0, cz, ry, R0, R1, 40, cc, 17, 0.3);                                        // bottom ring
      for (var i = 0; i < 10; i++) {
        var a = i / 10 * TP + 0.2, px = Math.cos(a) * (R0 + R1) / 2, pz = cz + Math.sin(a) * (R0 + R1) / 2;
        mCyl(W, px, pz, ry - 0.34, ry, 0.16, 0.20, 10, cc, 17, 0.4, true, false);          // spotlight can
        mCyl(W, px, pz, ry - 0.40, ry - 0.34, 0.15, 0.15, 10, cA('#f6f8fb', 2), FLAT, 0.4, true, false);  // lens
      }
      [[-3.4, 0], [3.4, 0], [0, -3.4], [0, 3.4]].forEach(function (c) {
        var ty = vaultY(c[0]) - 0.45;
        hb(W, c[0], (ry + hh + ty) / 2, cz + c[1], 0.05, Math.max(0.3, ty - (ry + hh)), 0.05, '#8c9bb0', 0, FLAT, 0.3);
      });
    })();

    /* ---------- 7b. v20.0 soft arch gateway at the spawn exit (frames the view toward the ranking wall) + RIVALS arrow banners ---------- */
    (function () {
      var gz = 0.3, span = 7.6, base = 3.3, rise = 2.6;
      [-span, span].forEach(function (lx) {
        mCyl(W, lx, gz, 0, base, 0.26, 0.22, 16, cA('#eef2f8'), 17, 0.35, false, false);
        mCyl(W, lx, gz, 0, 0.45, 0.36, 0.32, 16, cA('#bcc8da'), 17, 0.35, true, false);
        colBox(lx, gz, 0.62, 0.62, base, 0);
      });
      archBeam(W, 0, gz, span, base, rise, 0.22, 0.26, cA('#eef2f8'), 17, 16);
      archBeam(W, 0, gz - 0.26, span - 0.5, base, rise - 0.22, 0.05, 0.05, cA('#ffe9a8', 2), FLAT, 16);
      hb(W, 0, base + rise + 0.30, gz, 1.7, 0.12, 0.30, '#ffd35a', 1, FLAT, 0.3);
      // two hanging colour arrow pennants under the arch (left gold · right purple) — RIVALS corridor cue
      [-1, 1].forEach(function (sg) {
        var ax = sg * 4.3, ay = base + 0.95, ac = sg < 0 ? '#e8c33a' : '#b64cf0';
        // shaft
        hb(W, ax, ay + 0.34, gz, 1.5, 0.42, 0.06, ac, 1, FLAT, 0.4);
        // arrow head pointing outward (down-left / down-right)
        mQuad(W, [ax + sg * 0.75, ay + 0.62, gz + 0.04], [ax + sg * 0.75, ay + 0.06, gz + 0.04], [ax + sg * 1.52, ay + 0.34, gz + 0.04], [ax + sg * 1.52, ay + 0.34, gz + 0.04], cA(ac, 1), FLAT, null);
        hb(W, ax, ay + 0.62, gz, 1.1, 0.05, 0.04, '#9fb0c6', 0, FLAT, 0.3);
      });
    })();

    /* ---------- 8. planters (round trees + curved ring benches), lounge poufs, jump pads, pods ---------- */
    PADS.forEach(function (p) {
      mDisc(W, p.x, p.z, 0.03, p.r + 0.08, 24, cA('#e3eaf5'), SPORT, 1 / 2.2);
      mRing(W, p.x, p.z, 0.036, p.r - 0.26, p.r, 24, cA(p.color, 1), FLAT, 0);
      mDisc(W, p.x, p.z, 0.040, 0.42, 14, cA(p.color, 2), FLAT, 0);
    });
    PODS.forEach(function (pd) {
      var px = pd.x, pz = pd.z, mx = pd.m, ac = pd.col;
      var a0 = mx < 0 ? (Math.PI - 1.18) : (-1.18), a1 = mx < 0 ? (Math.PI + 1.18) : (1.18);
      mDisc(W, px, pz, 0.018, 2.7, 40, cA('#e9eef6'), 17, 0.25);
      mRing(W, px, pz, 0.022, 2.52, 2.72, 40, cA('#c7d3e3'), 17, 0.4);
      mRing(W, px, pz, 0.026, 2.46, 2.54, 40, cA(ac, 1), FLAT, 0);
      mCyl(W, px, pz, 0.02, 0.44, 2.30, 2.30, 22, cA('#d7e0ec'), 17, 0.4, false, false, a0, a1);
      mRing(W, px, pz, 0.46, 1.70, 2.34, 24, cA('#e4eaf3'), 17, 0.4, a0, a1);
      mRing(W, px, pz, 0.475, 1.76, 2.28, 24, cA('#f5f8fc'), 17, 0.4, a0, a1);
      mCyl(W, px, pz, 0.46, 1.04, 2.44, 2.36, 24, cA('#e8eef6'), 17, 0.4, false, false, a0, a1);
      mCyl(W, px, pz, 1.04, 1.09, 2.38, 2.30, 24, cA(ac, 2), FLAT, 0.3, false, false, a0, a1);
      mRing(W, px, pz, 0.05, 2.30, 2.44, 24, cA(ac, 1), FLAT, 0, a0, a1);
      mCyl(W, px, pz, 0.02, 0.44, 0.22, 0.14, 14, cA('#c3cfdf'), 17, 0.4, false, false);
      mDisc(Ga, px, pz, 0.50, 0.80, 26, cGl('#cfe9ff', 0.34), FLAT, 0.3);
      mCyl(Ga, px, pz, 0.46, 0.50, 0.80, 0.80, 26, cGl('#cfe9ff', 0.20), FLAT, 0.3, false, false);
      mRing(W, px, pz, 0.42, 0.30, 0.72, 22, cA(ac, 1), FLAT, 0);
      buildTree(W, px + mx * 1.02, pz, 0.66, pd.seed, 0.62);
      [-1, 1].forEach(function (sg) {
        var ang = sg > 0 ? a1 + 0.30 : a0 - 0.30;
        var bx2 = px + Math.cos(ang) * 2.55, bz2 = pz + Math.sin(ang) * 2.55;
        mCyl(W, bx2, bz2, 0.02, 0.72, 0.10, 0.08, 8, cA('#c3cfdf'), FLAT, 0.5, false, false);
        mCyl(W, bx2, bz2, 0.72, 0.80, 0.13, 0.13, 10, cA(ac, 2), FLAT, 0.3, true, false);
        mRing(W, bx2, bz2, 0.03, 0.22, 0.34, 12, cA(ac, 1), FLAT, 0);
        colBox(bx2, bz2, 0.34, 0.34, 0.8, 0);
      });
      colBox(px, pz, 1.30, 1.30, 0.50, 0);
      colBox(px - mx * 2.02, pz, 0.80, 2.90, 0.50, 0);
      colBox(px - mx * 1.42, pz - 1.62, 0.80, 1.55, 0.50, 0);
      colBox(px - mx * 1.42, pz + 1.62, 0.80, 1.55, 0.50, 0);
      colBox(px + mx * 1.02, pz, 1.25, 1.25, 1.1, 0);
    });

    /* ---------- 8b. champion fountain + golden trophy (kept from v11~v14, brightened, halo rings removed) ---------- */
    (function () {
      var s = FC.s, x = FC.x, z = FC.z;
      mCyl(W, x, z, 0.02, 0.18 * s, 1.95 * s, 1.95 * s, 34, cA('#e9eef6'), 17, 0.3, true, false);
      mCyl(W, x, z, 0.18 * s, 0.34 * s, 1.35 * s, 1.35 * s, 30, cA('#d7e0ec'), 17, 0.35, true, false);
      mCyl(W, x, z, 0.34 * s, 0.58 * s, 0.78 * s, 0.74 * s, 26, cA('#e2e9f3'), 17, 0.4, true, false);
      mRing(W, x, z, 0.59 * s, 0.50 * s, 0.66 * s, 26, cA('#ffd34d', 2), FLAT, 0);
      mCyl(W, x, z, 0.58 * s, 0.78 * s, 0.34 * s, 0.28 * s, 18, cA('#f2b62a'), 17, 0.5, true, false);
      mCyl(W, x, z, 0.78 * s, 1.18 * s, 0.08 * s, 0.08 * s, 12, cA('#ffd34d', 1), FLAT, 0.6, false, false);
      mCyl(W, x, z, 1.18 * s, 1.76 * s, 0.14 * s, 0.53 * s, 22, cA('#ffd34d', 2), FLAT, 0.6, false, true);
      mRing(W, x, z, 1.765 * s, 0.46 * s, 0.55 * s, 22, cA('#fff3b0', 2), FLAT, 0);
      mSphere(W, x, 1.92 * s, z, 0.15 * s, 4, 10, cA('#fff6c8', 2), FLAT, 1);
      mRing(W, x, z, 0.30, 2.42 * s, 2.66 * s, 36, cA('#d7e0ec'), 17, 0.3);
      mRing(W, x, z, 0.31, 2.62 * s, 2.70 * s, 36, cA('#4fd8ff', 1), FLAT, 0);
      mRing(W, x, z, 0.335, 2.06 * s, 2.24 * s, 36, cA('#7fe4ff', 1), FLAT, 0);
      mRing(W, x, z, 0.36, 2.78 * s, 2.84 * s, 40, cA('#3fa8e0', 1), FLAT, 0);
      colBox(FC.x, FC.z, 3.1 * s, 3.1 * s, 0.18 * s, 0);
      colBox(FC.x, FC.z, 2.4 * s, 2.4 * s, 0.34 * s, 0);
      colBox(FC.x, FC.z, 1.1 * s, 1.1 * s, 0.6 * s, 0.34 * s);
      colBox(FC.x, FC.z, 0.56 * s, 0.56 * s, 1.0 * s, 0.78 * s);
    })();

    /* ---------- 9. skin / weapon booths — glass display cases (west wing · east wing lined toward the range) ---------- */
    (function () {
      var pals = [
        { body: '#2f7fd6', pants: '#3f9b4a', sleeve: '#f5d43c', skin: '#f5d43c', trim: '#0b4f9e', glow: '#43c8f2' },
        { body: '#d6445a', pants: '#3c2630', sleeve: '#ff9aa8', skin: '#f2c69d', trim: '#ffd34d', glow: '#ff7a8c' },
        { body: '#7c5ce0', pants: '#3a3054', sleeve: '#c4adff', skin: '#f2c69d', trim: '#ffe066', glow: '#b89cff' },
        { body: '#18a0c4', pants: '#1f4a56', sleeve: '#6eeefa', skin: '#f2c69d', trim: '#e8f6ff', glow: '#5fe6f6' }
      ];
      function booth(x, z, pal) {
        mCyl(W, x, z, 0, 0.18, 1.42, 1.36, 28, cA('#d7e0ec'), 17, 0.35, true, false);
        mCyl(W, x, z, 0.18, 0.80, 1.26, 1.20, 28, cA('#e7edf5'), 17, 0.3, true, false);
        mRing(W, x, z, 0.805, 1.02, 1.22, 28, cA(pal.glow, 2), FLAT, 0);
        // glass cylinder case + thin light frame posts
        mCyl(Ga, x, z, 0.82, 2.74, 1.06, 1.06, 24, cGl('#d3ebff', 0.26), FLAT, 0.3, false, false);
        mCyl(W, x, z, 2.74, 2.92, 1.16, 1.14, 28, cA('#dbe3ee'), 17, 0.3, true, false);
        mRing(W, x, z, 2.93, 0.92, 1.10, 28, cA('#ffffff', 2), FLAT, 0);
        mRing(W, x, z, 2.95, 1.10, 1.20, 28, cA(pal.glow, 1), FLAT, 0);
        // 4 slim pillars around the glass
        [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
          mCyl(W, x + c[0] * 0.80, z + c[1] * 0.80, 0.80, 2.80, 0.05, 0.05, 8, cA('#eef2f8'), FLAT, 0.4, false, false);
        });
        // mannequin inside the case
        var my0 = 0.86;
        hb(W, x - 0.095, my0 + 0.16, z, 0.15, 0.32, 0.18, pal.pants, 0, FLAT, 0.6);
        hb(W, x + 0.095, my0 + 0.16, z, 0.15, 0.32, 0.18, pal.pants, 0, FLAT, 0.6);
        hb(W, x, my0 + 0.50, z, 0.40, 0.36, 0.22, pal.body, 0, FLAT, 0.6);
        hb(W, x - 0.27, my0 + 0.50, z, 0.13, 0.34, 0.18, pal.sleeve, 0, FLAT, 0.6);
        hb(W, x + 0.27, my0 + 0.50, z, 0.13, 0.34, 0.18, pal.sleeve, 0, FLAT, 0.6);
        hb(W, x, my0 + 0.50, z - 0.115, 0.10, 0.30, 0.02, pal.trim, 0, FLAT, 0.6);
        hb(W, x, my0 + 0.81, z, 0.28, 0.26, 0.26, pal.skin, 0, FLAT, 0.6);
        mRing(W, x, z, my0 + 1.02, 0.20, 0.265, 14, cA(pal.glow, 2), FLAT, 0);
        colBox(x, z, 2.35, 2.35, 2.95, 0);
      }
      [-11.8, -7.6, -3.4, 0.8].forEach(function (z, i) { booth(-29.6, z, pals[i]); });
      [-25.2, -21.4, -17.6, -13.8].forEach(function (z, i) { booth(29.8, z, pals[3 - i]); });
    })();

    /* ---------- 10. mini arcade cabinets (south) + score kiosks (mid-field) ---------- */
    (function () {
      function arcade(x, z, fx, fz, c1, c2) {
        function fb(off, y, w, h, th, hex, em) {
          if (fz) hb(W, x, y, z + fz * off, w, h, th, hex, em, FLAT, 0.35);
          else hb(W, x + fx * off, y, z, th, h, w, hex, em, FLAT, 0.35);
        }
        mCyl(W, x, z, 0, 1.62, 0.52, 0.50, 20, cA('#dfe7f2'), 17, 0.35, true, false);
        mCyl(W, x, z, 1.62, 1.76, 0.54, 0.50, 20, cA('#cfdaea'), 17, 0.3, true, false);
        fb(0.50, 1.34, 0.62, 0.52, 0.05, '#12203c', 0);
        fb(0.515, 1.34, 0.52, 0.42, 0.04, c1, 2);
        fb(0.525, 1.50, 0.34, 0.06, 0.03, '#ffffff', 2);
        fb(0.525, 1.22, 0.16, 0.14, 0.03, c2, 2);
        fb(0.50, 1.84, 0.76, 0.22, 0.05, c2, 2);
        fb(0.62, 1.02, 0.88, 0.10, 0.26, '#c3cfdf', 0);
        fb(0.74, 1.07, 0.07, 0.16, 0.07, c1, 2);
        fb(0.53, 0.32, 0.70, 0.34, 0.05, '#dbe3ee', 0);
        fb(0.54, 0.44, 0.20, 0.07, 0.04, '#ffd34d', 2);
        mRing(W, x, z, 0.022, 0.70, 0.82, 20, cA(c1, 1), FLAT, 0);
        colBox(x, z, 1.25, 1.25, 1.78, 0);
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
        mCyl(W, x, z, 0, 0.42, 0.62, 0.56, 18, cA('#dbe3ee'), 17, 0.35, true, false);
        mCyl(W, x, z, 0.42, 1.12, 0.34, 0.30, 16, cA('#cfdaea'), 17, 0.35, false, false);
        hb(W, x, 1.52, z, 0.84, 1.22, 0.78, '#dfe7f2', 0, FLAT, 0.4);
        fb(0.395, 1.52, 0.64, 1.02, 0.05, '#0f1c36', 0);
        fb(0.41, 1.72, 0.50, 0.18, 0.04, c1, 2);
        fb(0.41, 1.46, 0.40, 0.14, 0.04, c2, 2);
        fb(0.41, 1.22, 0.30, 0.14, 0.04, c1, 2);
        hb(W, x, 2.18, z, 0.94, 0.10, 0.88, c1, 2, FLAT, 0.3);
        colBox(x, z, 1.15, 1.15, 2.24, 0);
      }
      kiosk(-24.4, 6.4, 1, 0, '#43e2ff', '#ffd34d');
      kiosk(24.4, 6.4, -1, 0, '#ff5c7a', '#43e2ff');
      kiosk(-24.4, 22.6, 1, 0, '#ffd34d', '#ff5c7a');
      kiosk(24.4, 22.6, -1, 0, '#43e2ff', '#6bff9e');
    })();

    /* ---------- 10b. champion trophy showcase (south, facing the fountain) ---------- */
    (function () {
      var z0 = 31.9;
      stadiumSlabX(W, -3.1, 3.1, z0 + 1.5, 0.62, 0, 1.10, cA('#dfe7f2'), 17, 0.35, cA('#f0f4f9'));
      hb(W, 0, 1.13, z0 + 1.5, 5.6, 0.08, 0.9, '#ffd34d', 2, FLAT, 0.3);
      hb(W, 0, 2.5, z0 + 0.55, 6.6, 2.9, 0.22, '#e3e9f3', 0, 17, 0.35);
      hb(W, 0, 1.9, z0 + 0.40, 6.4, 0.06, 0.30, '#8fd4f6', 1, FLAT, 0.3);
      hb(W, 0, 3.96, z0 + 0.30, 6.9, 0.20, 0.7, '#dbe3ee', 0, FLAT, 0.4);
      hb(W, 0, 3.84, z0 + 0.15, 6.2, 0.07, 0.30, '#ffffff', 2, FLAT, 0.3);
      hb(W, 0, 4.16, z0 + 0.30, 6.9, 0.06, 0.5, '#ffd34d', 2, FLAT, 0.3);
      mQuad(Ga, [-3.25, 1.16, z0 - 0.25], [3.25, 1.16, z0 - 0.25], [3.25, 3.86, z0 - 0.25], [-3.25, 3.86, z0 - 0.25], cGl('#d3ebff', 0.22), FLAT, null);
      [-2.3, 0, 2.3].forEach(function (tx, i) {
        var tp = 1.30;
        mCyl(W, tx, z0 + 0.05, tp - 0.18, tp, 0.46, 0.42, 18, cA('#d7e0ec'), 17, 0.4, true, false);
        mCyl(W, tx, z0 + 0.05, tp, tp + 0.12, 0.32, 0.26, 16, cA('#ffe066', 2), FLAT, 0.4, true, false);
        mCyl(W, tx, z0 + 0.05, tp + 0.12, tp + 0.34, 0.07, 0.07, 10, cA('#ffd34d', 2), FLAT, 0.4, false, false);
        mCyl(W, tx, z0 + 0.05, tp + 0.34, tp + 0.70, 0.13, 0.30, 16, cA('#ffd34d', 2), FLAT, 0.4, false, false);
        mSphere(W, tx, tp + 0.78, z0 + 0.05, 0.13, 3, 8, cA('#fff3b0', 2), FLAT, 1);
        mRing(W, tx, z0 + 0.05, tp + 0.02, 0.44, 0.54, 16, cA(i === 1 ? '#fff3b0' : '#7fe4ff', 2), FLAT, 0);
        hb(W, tx, 3.60, z0 + 0.10, 0.5, 0.06, 0.24, '#ffffff', 2, FLAT, 0.3);
      });
      colBox(0, z0 + 0.9, 6.9, 2.2, 3.6, 0);
    })();

    /* ---------- 11. indoor 8-step mini parkour (v12.0 kept) + START arch gate + 2F treasure chest ---------- */
    PARKOUR.forEach(function (p, i) {
      var cc2 = i % 2 ? '#2fb8ee' : '#ffb93d';
      mCyl(W, p.x, p.z, p.y - 0.24, p.y, 1.12, 1.04, 24, cA('#e3e9f3'), 16, 0.4, true, true);
      mRing(W, p.x, p.z, p.y + 0.008, 0.74, 1.02, 24, cA(cc2, 2), FLAT, 0);
      mRing(W, p.x, p.z, 0.014 + p.y, 0.22, 0.38, 14, cA('#ffffff', 2), FLAT, 0);
      mCyl(W, p.x, p.z, p.y - 0.86, p.y - 0.24, 0.34, 1.06, 20, cA('#d7e0ec'), 16, 0.4, false, false);
      mRing(W, p.x, p.z, p.y - 0.87, 0.26, 0.40, 14, cA(cc2, 1), FLAT, 0);
      mCyl(W, p.x, p.z, 0, p.y - 0.86, 0.10, 0.14, 10, cA('#c3cfdf'), FLAT, 0.4, false, false);
      colBox(p.x, p.z, 2.05, 2.05, 0.22, p.y - 0.22);
    });
    // top platform on the east balcony + treasure chest
    mCyl(W, PK_TOP.x, PK_TOP.z, 7.40, 7.54, 1.78, 1.72, 26, cA('#e3e9f3'), 16, 0.4, true, false);
    mRing(W, PK_TOP.x, PK_TOP.z, 7.55, 1.30, 1.66, 26, cA('#ffd34d', 2), FLAT, 0);
    mRing(W, PK_TOP.x, PK_TOP.z, 7.556, 0.86, 0.98, 20, cA('#7df6ff', 1), FLAT, 0);
    colBox(PK_TOP.x, PK_TOP.z, 3.3, 3.3, 0.14, 7.40);
    (function () {
      var cx = PK_TOP.x, cz = PK_TOP.z - 0.15, cy = PK_TOP.y;
      hb(W, cx, cy + 0.22, cz, 0.94, 0.44, 0.62, '#a06c3a', 0, FLAT, 0.5);
      hb(W, cx, cy + 0.40, cz, 0.94, 0.30, 0.62, '#83562c', 0, FLAT, 0.5);
      hb(W, cx, cy + 0.55, cz, 0.82, 0.14, 0.52, '#e0ae52', 0, FLAT, 0.5);
      [-0.28, 0.28].forEach(function (ox) { hb(W, cx + ox, cy + 0.30, cz, 0.10, 0.62, 0.66, '#ffd34d', 1, FLAT, 0.5); });
      hb(W, cx, cy + 0.30, cz - 0.325, 0.16, 0.20, 0.03, '#fff3b0', 2, FLAT, 0.5);
      mSphere(W, cx, cy + 0.74, cz, 0.10, 4, 8, cA('#ffe066', 2), FLAT, 1);
      var ky = cy + 1.18;
      hb(W, cx, ky, cz, 0.09, 0.34, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, ky + 0.20, cz, 0.24, 0.12, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, ky - 0.14, cz - 0.09, 0.18, 0.07, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, cy + 0.02, cz, 1.12, 0.05, 0.78, '#2fb8ee', 2, FLAT, 0.3);
    })();
    // PARKOUR START arch gate beside the first step (facing the fountain plaza)
    (function () {
      var gz = 19.9, gx0 = 21.9, gx1 = 25.1;
      [gx0, gx1].forEach(function (gx) {
        mCyl(W, gx, gz, 0, 2.6, 0.15, 0.12, 12, cA('#eef2f8'), 17, 0.4, true, false);
        mCyl(W, gx, gz, 0, 0.3, 0.22, 0.2, 12, cA('#bcc8da'), 17, 0.35, true, false);
        colBox(gx, gz, 0.42, 0.42, 2.6, 0);
      });
      archBeam(W, (gx0 + gx1) / 2, gz, (gx1 - gx0) / 2, 2.6, 0.78, 0.16, 0.14, cA('#27c9a4', 1), FLAT, 10);
      rrectPlate(W, 23.5, 2.95, gz + 0.08, gz - 0.04, 2.7, 0.82, 0.24, cA('#27c9a4', 1), FLAT, 1, cA('#27c9a4'));
      rrectPlate(W, 23.5, 2.95, gz + 0.095, gz - 0.04, 2.46, 0.62, 0.18, cA('#f3fbf6'), 17, 1, cA('#f3fbf6'));
      rrectPlate(W, 23.5, 2.95, gz - 0.06, gz + 0.02, 2.7, 0.82, 0.24, cA('#27c9a4', 1), FLAT, -1, cA('#27c9a4'));
      rrectPlate(W, 23.5, 2.95, gz - 0.075, gz + 0.02, 2.46, 0.62, 0.18, cA('#f3fbf6'), 17, -1, cA('#f3fbf6'));
    })();

    return {
      id: 'hub', name: '3D 로비', sub: 'LIVE HUB', half: HALF, height: 24,
      boxes: B, hideBoxes: true, rawVerts: W, glassVerts: Ga, pads: [],
      spawns: { 0: [{ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw }], 1: [] },
      sky: { top: '#3f86e0', horizon: '#cfe6ff', stars: 0, clouds: 0.42, sun: [0.70, 0.80], sunCol: '#fff3d0', sunPow: 1.15 },
      fog: { color: '#d3e3f6', density: 0.00028 }, light: [0.35, 0.85, 0.40],
      mini: { floor: '#dfe6ef', wall: '#c9d4e2', pad: '#ffd34d', accent: '#2fb8ee' }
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
          HUB.lb = (d.leaderboard || []).slice(0, 10).map(function (p) {
            return { nickname: String(p.nickname || '플레이어'), rp: Math.max(0, parseInt(p.rp, 10) || 0), wins: Math.max(0, parseInt(p.wins, 10) || 0) };
          });
        } else HUB.lbErr = true;
        done();
      }).catch(function () { HUB.lbErr = true; done(); });
    } catch (e) { HUB.lbErr = true; done(); }
  }
  function paintLbPanel() {
    var el = $('hubLbPanel'); if (!el) return;
    var hd = '<div class="hlb-hd"><span class="hlb-ic">🏆</span><b>RANKING</b><em>TOP 10</em></div>';
    if (!HUB.lbLoaded) { el.innerHTML = hd + '<div class="hlb-sub">불러오는 중...</div>'; return; }
    var h = hd + '<div class="hlb-sub">' + (HUB.lbErr ? '오프라인 · 랭킹을 불러올 수 없어요' : (HUB.lb.length ? '실시간 글로벌 랭킹' : '아직 랭킹이 비어 있어요')) + '</div>';
    h += '<div class="hlb-cols"><span>#</span><span>플레이어</span><span>RP</span><span>승</span></div>';
    for (var i = 0; i < 10; i++) {
      var p = HUB.lb[i];
      var medal = ['🥇', '🥈', '🥉'][i] || String(i + 1);
      if (p) h += '<div class="hlb-row r' + i + '"><span class="hlb-rk">' + medal + '</span><b class="hlb-name">' + escHtml(p.nickname) + '</b><em>' + p.rp.toLocaleString('en-US') + ' RP</em><i>' + p.wins + '</i></div>';
      else h += '<div class="hlb-row r' + i + ' empty"><span class="hlb-rk">' + medal + '</span><b class="hlb-name">—</b><em>—</em><i>—</i></div>';
    }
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
    // v20.0 — fixed zone wayfinding signs (rounded wall plates: ARMORY · RANGE · DUEL COURT · RANKING · PARKOUR START)
    HUB.zSigns = [];
    ZSIGNS.forEach(function (zs) {
      var d = document.createElement('div');
      d.className = 'hub-zsign z-' + zs.id;
      d.innerHTML = zs.html;
      wrap.appendChild(d);
      HUB.zSigns.push({ id: zs.id, el: d, x: zs.x, y: zs.y, z: zs.z, hw: zs.hw, nx: zs.nx, nz: zs.nz });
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
    var camX = HUB._cam ? HUB._cam[0] : 0, camZ = HUB._cam ? HUB._cam[2] : 0;
    // v20.0 — fixed rounded sign plates above each VS pylon (perspective-matched text, no bobbing)
    DUEL_SETS.forEach(function (s) {
      var el = HUB.duelLabels[s.size]; if (!el) return;
      var py = 2.25, pz = s.mid + 0.13;
      if (!normProj(s.x, py, pz, tmpP) || !normProj(s.x + 1.38, py, pz, tmpQ)) { el.style.display = 'none'; return; }
      var pxW = Math.abs(tmpQ.x - tmpP.x) * 2;
      if (pxW < 10 || tmpP.x < -140 || tmpP.x > vw + 140 || tmpP.y < -60 || tmpP.y > vh + 60) { el.style.display = 'none'; return; }
      var sc = clamp(pxW / 150, 0.30, 3.6);
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
      el.style.opacity = String(clamp(1.4 - tmpP.w * 0.005, 0.55, 1));
    });
    // v20.0 — fixed zone sign boards (ARMORY · RANGE · DUEL COURT · RANKING · PARKOUR START)
    (HUB.zSigns || []).forEach(function (zs) {
      var el = zs.el; if (!el) return;
      if ((zs.nx || zs.nz) && ((zs.nx * (camX - zs.x) + zs.nz * (camZ - zs.z)) < 0.25)) { el.style.display = 'none'; return; }
      if (!normProj(zs.x, zs.y, zs.z, tmpP) || !normProj(zs.x + zs.hw, zs.y, zs.z, tmpQ)) { el.style.display = 'none'; return; }
      var pxW2 = Math.abs(tmpQ.x - tmpP.x) * 2;
      if (pxW2 < 16 || tmpP.x < -160 || tmpP.x > vw + 160 || tmpP.y < -70 || tmpP.y > vh + 70) { el.style.display = 'none'; return; }
      var sc2 = clamp(pxW2 / 160, 0.22, 3.2);
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-50%) scale(' + sc2.toFixed(3) + ')';
      el.style.opacity = String(clamp(1.3 - tmpP.w * 0.004, 0.6, 1));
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
    // v20.0 — wall-flush ranking LED panel text (fitted INSIDE the rounded 3D glass screen)
    var lbp = $('hubLbPanel');
    if (lbp) {
      var zc = BOARD.z + 0.06;
      var lOk = normProj(BOARD.x, BOARD.y + BOARD.h * 0.5, zc, tmpP) && normProj(BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h * 0.5, zc, tmpQ);
      var topP = { x: 0, y: 0, w: 0 }, botP = { x: 0, y: 0, w: 0 };
      var vOk = lOk && normProj(BOARD.x, BOARD.y + BOARD.h, zc, topP) && normProj(BOARD.x, BOARD.y, zc, botP);
      if (!vOk || tmpP.w < 2 || tmpP.x < -220 || tmpP.x > vw + 220 || tmpP.y < -120 || tmpP.y > vh + 120) lbp.style.display = 'none';
      else {
        lbp.style.display = '';
        var pxW = Math.abs((tmpQ.x - tmpP.x) * 2);   // full screen width in CSS px
        var pxH = Math.abs(botP.y - topP.y);         // full screen height in CSS px
        // DOM panel base box = 600 × 220 px → fitted pixel-perfectly inside the projected 3D glass (24 × 8.8 m)
        var scale = Math.min(pxW / 600, pxH / 220);
        lbp.style.left = Math.round(tmpP.x) + 'px';
        lbp.style.top = Math.round(tmpP.y) + 'px';
        lbp.style.transform = 'translate(-50%,-50%) scale(' + scale.toFixed(4) + ')';
        lbp.style.opacity = '1';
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
     v22.0 — LOBBY DOCK VISIBILITY
     The bottom 5-button dock (매치·무기고·아바타·랭킹·설정) belongs to the open lobby only:
     whenever a sheet or modal covers the hub (or a match / firing range is running) it is hidden.
     ============================================================ */
  var DOCK_MODALS = ['sheetHost', 'matchSheet', 'modal', 'adminConsole', 'authOverlay', 'mapPickModal', 'matchLoadoutModal', 'langModal', 'crateOverlay', 'chatDrawer'];
  function syncDockVisibility() {
    var busy = document.body.classList.contains('sheet-open') || !G || G.screen !== 'hub';
    if (!busy) {
      for (var i = 0; i < DOCK_MODALS.length; i++) {
        var el = document.getElementById(DOCK_MODALS[i]);
        if (el && !el.classList.contains('hidden')) { busy = true; break; }
      }
    }
    document.body.classList.toggle('hub-modal-open', !!busy);
  }
  Hub.syncDock = syncDockVisibility;

  /* ============================================================
     PER-FRAME UPDATE + RENDER (called from Core loop while G.screen === 'hub')
     ============================================================ */
  Hub.frame = function (ts) {
    if (!HUB.active || !r) return;
    if (!HUB.lastTs) { HUB.lastTs = ts; return; }
    var dt = Math.min(0.05, (ts - HUB.lastTs) / 1000);
    HUB.lastTs = ts;
    HUB.time += dt;
    syncDockVisibility(); // v22.0 — the 5-button lobby dock disappears while any sheet / modal is open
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
      var pl = 0.92 + 0.10 * Math.sin(time * 3.2 + si * 1.1);
      mRing(arr, s.x, s.mid, 0.235, 0.80 * pl, 0.90 * pl, 20, cA(s.accent, 2), FLAT, 0);   // soft pulse ring around the VS pylon base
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

  /* v20.0 — gentle LED sheen sweeping the ranking wall header (the only motion left on the board: crisp, not holographic) */
  function pushRankingFx(arr, time) {
    var w = BOARD.w, span = w - 3.2;
    var sx = BOARD.x - span / 2 + ((time * 2.6) % span);
    hb(arr, sx, BOARD.y + BOARD.h - 1.02, BOARD.z + 0.17, 0.30, 0.06, 0.02, '#fff0b8', 2, FLAT, 0.3);
    // two small status lamps on the frame top corners (slow breathing)
    var pl = 0.5 + 0.5 * Math.sin(time * 1.6);
    hb(arr, BOARD.x - w / 2 + 0.55, BOARD.y + BOARD.h + 0.42, BOARD.z + 0.3, 0.16, 0.16, 0.04, '#ffe9a8', 1 + (pl > 0.5 ? 1 : 0), FLAT, 0.3);
    hb(arr, BOARD.x + w / 2 - 0.55, BOARD.y + BOARD.h + 0.42, BOARD.z + 0.3, 0.16, 0.16, 0.04, '#ffe9a8', 1 + (pl > 0.5 ? 1 : 0), FLAT, 0.3);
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
    pushRankingFx(arr, time);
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
