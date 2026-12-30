/* RIVALS ARENA — v9.0 Open-Air Arena Plaza Hub (js/hub.js)
   Bright Roblox-RIVALS-style open sky plaza — no boxy walls:
     · circular marble/slate esplanade with glowing concentric rings + central trophy podium
     · 4 curved torus-arch portals (배틀 게이트 · 무기고 부스 · 사격 연습장 · 랭킹보드) with swirling energy membranes
     · round-cluster trees (tapered trunks + sphere foliage), globe lamps, benches, swaying banners
     · glass & metal ring railing, drifting clouds, hot-air balloons, light rings, floating islands + skyline
     · real-time players on Supabase Realtime topic realtime:hub:main (Presence + 10 Hz position broadcast)
   Curved geometry is emitted as raw 13-float vertices (same layout as RA.Geo.pushBoxR); collision stays AABB boxes
   (map.hideBoxes + map.rawVerts). Global chat (💬) keeps working in the Hub (js/chat.js). */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Hub = RA.Hub = {};
  var $ = function (id) { return document.getElementById(id); };
  var G = null, r = null;

  var HALF = 22, RAIL_R = 21.2, PORTAL_R = 2.75, MEM_R = 2.3;
  var TP = Math.PI * 2;
  var FLAT = 15;

  /* n = facing vector (toward the plaza centre) · u = across vector (arch plane) */
  var PORTALS = [
    { id: 'battle', act: 'battle', x: 0, z: -15, r: 3.0, nx: 0, nz: 1, ux: 1, uz: 0, icon: '⚔️', name: '배틀 게이트', sub: '1v1 · 2v2 · 3v3', color: '#ff5468', glow: '#ffd34d', soft: '#ffe9ec' },
    { id: 'armory', act: 'armory', x: -15, z: 0, r: 3.0, nx: 1, nz: 0, ux: 0, uz: 1, icon: '🔫', name: '무기고 부스', sub: '무기 · 스킨 · 아바타', color: '#2f8bff', glow: '#5eefff', soft: '#e3f1ff' },
    { id: 'practice', act: 'practice', x: 15, z: 0, r: 3.0, nx: -1, nz: 0, ux: 0, uz: 1, icon: '🎯', name: '사격 연습장', sub: '즉시 사격 훈련', color: '#18c98b', glow: '#a6ffd0', soft: '#dffae9' },
    { id: 'rank', act: 'rank', x: 0, z: 12.2, r: 2.9, nx: 0, nz: -1, ux: 1, uz: 0, icon: '🏆', name: '랭킹보드', sub: '실시간 글로벌 랭킹', color: '#9b6bff', glow: '#ffd34d', soft: '#efe8ff' }
  ];
  var BOARD = { x: 0, z: 17.2, w: 8.2, h: 4.4, y: 1.15 };
  /* glowing circular jump pads (bounce high!) */
  var PADS = [
    { x: -7.6, z: -7.6, r: 1.45, power: 16.8, color: '#5eefff' }, { x: 7.6, z: -7.6, r: 1.45, power: 16.8, color: '#ffd34d' },
    { x: -7.6, z: 7.6, r: 1.45, power: 16.8, color: '#ffd34d' }, { x: 7.6, z: 7.6, r: 1.45, power: 16.8, color: '#5eefff' }
  ];
  var RACK = { x: 15, z: 4.9 };
  /* v11.0 — 미니 파쿠르 점프 코스: 8단 발광 디딤돌이 하늘로 이어지고 꼭대기에 보물 열쇠 상자 */
  var PARKOUR = [
    { x: 2.46, z: -6.77, y: 0.45 }, { x: 4.72, z: -7.55, y: 1.25 },
    { x: 7.21, z: -7.21, y: 2.05 }, { x: 9.33, z: -5.83, y: 2.85 },
    { x: 10.27, z: -3.34, y: 3.65 }, { x: 9.98, z: -0.70, y: 4.45 },
    { x: 8.57, z: 1.51, y: 5.25 }, { x: 6.60, z: 3.60, y: 6.05 }
  ];
  var PK_TOP = PARKOUR[PARKOUR.length - 1];
  var PK_KEY = 'ra_parkour_key_v1';
  /* lawn garden sectors (diagonals) + tree ring */
  var LAWNS = [45, 135, 225, 315];
  var TREES = [];
  LAWNS.forEach(function (deg, li) {
    var a = deg * Math.PI / 180;
    [[-0.30, 15.6, 1.00], [0.0, 17.9, 1.16], [0.30, 15.6, 0.92]].forEach(function (t, ti) {
      TREES.push({ x: Math.cos(a + t[0]) * t[1], z: Math.sin(a + t[0]) * t[1], s: t[2], seed: li * 7 + ti * 3 + 1 });
    });
  });
  /* banners flanking each radial path (poles static, cloth dynamic) */
  var FLAGS = [];
  PORTALS.forEach(function (p) {
    [-1, 1].forEach(function (sg) {
      var d = 9.7, s = sg * 2.4;
      FLAGS.push({ x: -p.nx * d + p.ux * s, z: -p.nz * d + p.uz * s, ux: p.ux, uz: p.uz, nx: p.nx, nz: p.nz, color: p.color, glow: p.glow, sg: sg });
    });
  });
  /* floating islands (far background silhouettes) */
  var ISLES = [
    { a: 0.5, r: 62, y: 24, s: 8.5 }, { a: 1.9, r: 74, y: 30, s: 10.5 }, { a: 3.3, r: 58, y: 21, s: 7.0 },
    { a: 4.4, r: 80, y: 34, s: 11.5 }, { a: 5.4, r: 66, y: 25, s: 8.0 }
  ];

  var HUB = {
    active: false, map: null, inited: false, bound: false,
    pos: { x: 0, y: 0, z: 6.8 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: -0.13,
    onGround: true, walk: 0, moving: 0, time: 0, lastTs: 0, jumpQueued: false,
    keys: {}, stick: { id: null, ox: 0, oy: 0, dx: 0, dy: 0, active: false },
    look: { id: null, x: 0, y: 0, active: false },
    near: null, nearId: '',
    ch: null, joined: false, players: {}, lastSend: 0, lastPresence: 0, myMetaSig: '',
    lb: [], lbLoaded: false, lbErr: false,
    labels: {}, portalLabels: {}, proj: { x: 0, y: 0, w: 0 },
    padCd: 0, pkCd: 0, pkFxT: 0, pkStep: 0, duel: { target: null, targetId: '', outgoing: null, invite: null, sentAt: 0, invTimer: 0 }
  };
  var tmpP = { x: 0, y: 0, w: 0 };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function r3(v) { return Math.round((Number(v) || 0) * 1000) / 1000; }
  function lerpAngle(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
  function mix(a, b, t) { return RA.Avatar3D && RA.Avatar3D.mixHex ? RA.Avatar3D.mixHex(a, b, t) : a; }

  /* ============================================================
     v9.0 CURVED-MESH EMITTERS (13-float vertex layout: pos3 n3 uv2 rgba4 tile)
     ============================================================ */
  function cA(hex, em) { return RA.Geo.colA(hex || '#ffffff', em || 0); }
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
  /* torus arc in the plane spanned by (u, up), tube around normal n: θ 0..π = arch, full circle for rings */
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
  /* axis-aligned box pushed into a raw vertex array */
  function hb(A, cx, cy, cz, sx, sy, sz, hex, em, tile, uv) {
    RA.Geo.pushBoxR(A, null, 0, 0, 0, cx, cy, cz, sx, sy, sz, cA(hex, em), tile || 15, uv || 0.5);
  }
  function mkRnd(seed) { var s = (seed * 9301 + 49297) % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function buildTree(W, x, z, s, seed) {
    var rnd = mkRnd(seed * 13 + 7);
    var trunkH = 2.0 * s + rnd() * 0.5;
    var bark = cA('#c79a6b'), barkD = cA('#a87c52');
    mCyl(W, x, z, 0, 0.30 * s, 0.38 * s, 0.24 * s, 9, barkD, 15, 0.6, false, false);
    mCyl(W, x, z, 0.30 * s, trunkH * 0.62, 0.24 * s, 0.17 * s, 9, bark, 15, 0.6, false, false);
    mCyl(W, x, z, trunkH * 0.62, trunkH, 0.17 * s, 0.10 * s, 9, barkD, 15, 0.6, false, false);
    var greens = ['#58cc70', '#43bd5e', '#74dc88', '#93e8a0'];
    for (var i = 0; i < 4; i++) {
      var ang = i / 4 * TP + rnd() * 0.7;
      var rr = (i === 0 ? 0 : 0.66 + rnd() * 0.32) * s;
      var cx = x + Math.cos(ang) * rr, cz = z + Math.sin(ang) * rr;
      var cy = trunkH + (0.45 + rnd() * 0.45) * s + (i === 0 ? 0.5 * s : 0);
      var rad = (i === 0 ? 1.12 : 0.70 + rnd() * 0.26) * s;
      mSphere(W, cx, cy, cz, rad, 5, 8, cA(greens[i % greens.length]), 15, 0.84, 0.5);
    }
  }

  /* ============================================================
     HUB WORLD — open-air circular plaza (static curved mesh + collision boxes)
     ============================================================ */
  function buildHubMap() {
    var W = [];   // static visual vertices
    var B = [];   // collision boxes (invisible: hideBoxes)
    function colBox(x, z, w, d, h, y) { B.push({ x: x, z: z, w: w, d: d, h: h, y: y || 0, color: '#ffffff', tile: 15, uv: 0.5, em: 0 }); }
    var M = 15;
    colBox(0, 0, 70, 70, 0.2, -0.2);   // ground plane support

    /* ---------- 1. circular marble / slate esplanade ---------- */
    mDisc(W, 0, 0, 0, 21.8, 64, cA('#a9c4e2'), 16, 0.22);
    mRing(W, 0, 0, 0.006, 12.3, 20.4, 56, cA('#93b2d4'), 17, 0.26);
    mRing(W, 0, 0, 0.009, 6.5, 12.3, 48, cA('#eef6ff'), 16, 0.24);
    mRing(W, 0, 0, 0.013, 5.9, 6.35, 44, cA('#2fb4ff', 2), M, 0);
    mDisc(W, 0, 0, 0.016, 5.9, 48, cA('#dceeff'), 16, 0.3);
    mStar(W, 0, 0, 0.02, 5.5, 3.9, 12, 0, cA('#a6d2ff'), 16);
    mRing(W, 0, 0, 0.024, 2.12, 2.36, 40, cA('#ffd34d', 2), M, 0);
    mRing(W, 0, 0, 0.026, 3.45, 3.58, 40, cA('#ffffff', 1), M, 0);

    /* central ranking podium: concentric steps + golden trophy */
    mCyl(W, 0, 0, 0.02, 0.16, 1.95, 1.95, 32, cA('#eaf4ff'), 16, 0.3, true, false);
    mCyl(W, 0, 0, 0.16, 0.30, 1.35, 1.35, 28, cA('#b9d2ec'), 17, 0.35, true, false);
    mCyl(W, 0, 0, 0.30, 0.52, 0.78, 0.74, 24, cA('#f7fbff'), 16, 0.4, true, false);
    mRing(W, 0, 0, 0.53, 0.50, 0.64, 24, cA('#ffd34d', 2), M, 0);
    mCyl(W, 0, 0, 0.52, 0.68, 0.32, 0.26, 16, cA('#e8ab1e'), 17, 0.5, true, false);
    mCyl(W, 0, 0, 0.68, 1.02, 0.075, 0.075, 12, cA('#ffd34d', 1), M, 0.6, false, false);
    mCyl(W, 0, 0, 1.02, 1.52, 0.12, 0.46, 20, cA('#ffd34d', 2), M, 0.6, false, true);
    mRing(W, 0, 0, 1.525, 0.40, 0.475, 20, cA('#fff3b0', 2), M, 0);
    mSphere(W, 0, 1.66, 0, 0.13, 4, 10, cA('#fff6c8', 2), M, 1);
    colBox(0, 0, 2.4, 2.4, 0.16, 0);
    colBox(0, 0, 1.6, 1.6, 0.30, 0);
    colBox(0, 0, 0.5, 0.5, 0.75, 0.30);

    /* ---------- 2. radial paths + four curved torus-arch portals ---------- */
    PORTALS.forEach(function (p, idx) {
      var ox2 = -p.nx, oz2 = -p.nz;      // outward direction (centre → portal)
      var d0 = 5.4, d1 = 12.0, hw = 1.65;
      function PP(d, s) { return [ox2 * d + p.ux * s, 0.018, oz2 * d + p.uz * s]; }
      var q0 = PP(d0, -hw), q1 = PP(d0, hw), q2 = PP(d1, hw), q3 = PP(d1, -hw);
      mQuad(W, q0, q1, q2, q3, cA(mix(p.color, '#ffffff', 0.74)), 17, [wuv(q0[0], q0[2], 0.3), wuv(q1[0], q1[2], 0.3), wuv(q2[0], q2[2], 0.3), wuv(q3[0], q3[2], 0.3)]);
      // glowing path edges
      [[-1], [1]].forEach(function (sd) {
        var e0 = PP(d0, sd[0] * (hw + 0.09)), e1 = PP(d0, sd[0] * (hw - 0.02)), e2 = PP(d1, sd[0] * (hw - 0.02)), e3 = PP(d1, sd[0] * (hw + 0.09));
        mQuad(W, e0, e1, e2, e3, cA(p.color, 1), M, null);
      });
      // circular pad
      mDisc(W, p.x, p.z, 0.03, 3.3, 40, cA(mix(p.color, '#ffffff', 0.66)), 17, 0.4);
      mRing(W, p.x, p.z, 0.036, 2.72, 3.22, 40, cA(p.color, 1), M, 0);
      mRing(W, p.x, p.z, 0.04, 1.52, 1.70, 36, cA(p.glow, 2), M, 0);
      // slick torus arch + inner glow tube + outer accent tube
      mTorus(W, p.x, 0, p.z, p.ux, p.uz, p.nx, p.nz, PORTAL_R, 0.32, 0, Math.PI, 26, 8, cA('#f7fbff'), 17, 0.35);
      mTorus(W, p.x, 0, p.z, p.ux, p.uz, p.nx, p.nz, PORTAL_R - 0.35, 0.075, 0.06, Math.PI - 0.06, 22, 5, cA(p.glow, 2), M, 0.4);
      mTorus(W, p.x, 0, p.z, p.ux, p.uz, p.nx, p.nz, PORTAL_R + 0.40, 0.05, 0.10, Math.PI - 0.10, 20, 4, cA(p.color, 2), M, 0.4);
      // arch feet
      [-1, 1].forEach(function (sg2) {
        var fx = p.x + p.ux * PORTAL_R * sg2, fz = p.z + p.uz * PORTAL_R * sg2;
        mCyl(W, fx, fz, 0, 0.58, 0.56, 0.44, 14, cA(mix(p.color, '#ffffff', 0.55)), 17, 0.5, true, false);
        mRing(W, fx, fz, 0.59, 0.22, 0.40, 14, cA(p.glow, 2), M, 0);
      });
      // swirling energy membrane (half-disc fan, emissive)
      var Rm = MEM_R;
      for (var s = 0; s < 18; s++) {
        var t0 = Math.PI * s / 18, t1 = Math.PI * (s + 1) / 18;
        var P0 = [p.x + p.ux * Rm * Math.cos(t0), 0.05 + Rm * Math.sin(t0), p.z + p.uz * Rm * Math.cos(t0)];
        var P1 = [p.x + p.ux * Rm * Math.cos(t1), 0.05 + Rm * Math.sin(t1), p.z + p.uz * Rm * Math.cos(t1)];
        var C0 = [p.x, 0.05, p.z];
        var seq = [C0, P0, P1, C0, P1, P1];
        for (var k = 0; k < 6; k++) {
          var pt = seq[k];
          var ux2 = (pt[0] - p.x) * p.ux + (pt[2] - p.z) * p.uz;
          mv(W, pt[0], pt[1], pt[2], p.nx, 0, p.nz, 0.37 + ux2 * 0.30, 0.37 + pt[1] * 0.34, cA(p.glow, 1), 19);
        }
      }
    });

    /* ---------- 3. lawn garden sectors + round-cluster trees ---------- */
    LAWNS.forEach(function (deg) {
      var a = deg * Math.PI / 180;
      mRing(W, 0, 0, 0.016, 12.7, 20.2, 16, cA('#ffffff'), 18, 0.42, a - 0.47, a + 0.47);
      mRing(W, 0, 0, 0.019, 12.52, 12.74, 16, cA('#f4f9ff'), 17, 0.5, a - 0.48, a + 0.48);
      mRing(W, 0, 0, 0.019, 20.16, 20.38, 16, cA('#f4f9ff'), 17, 0.5, a - 0.48, a + 0.48);
    });
    TREES.forEach(function (t) {
      buildTree(W, t.x, t.z, t.s, t.seed);
      colBox(t.x, t.z, 0.55, 0.55, 2.3, 0);
    });
    /* globe lamps ring */
    [18, 72, 108, 162, 198, 252, 288, 342].forEach(function (deg) {
      var a = deg * Math.PI / 180, lx = Math.cos(a) * 12.9, lz = Math.sin(a) * 12.9;
      mCyl(W, lx, lz, 0, 0.22, 0.26, 0.20, 10, cA('#cbd9e8'), 17, 0.5, true, false);
      mCyl(W, lx, lz, 0.22, 2.78, 0.085, 0.06, 8, cA('#b6c7da'), 17, 0.6, false, false);
      mCyl(W, lx, lz, 2.78, 2.94, 0.09, 0.26, 10, cA('#dde8f3'), 17, 0.5, true, false);
      mSphere(W, lx, 3.16, lz, 0.28, 5, 9, cA('#fff3c4', 2), M, 1);
      colBox(lx, lz, 0.36, 0.36, 2.2, 0);
    });
    /* round benches at the lawn entrances */
    LAWNS.forEach(function (deg) {
      var a = deg * Math.PI / 180, bx2 = Math.cos(a) * 13.5, bz2 = Math.sin(a) * 13.5;
      mCyl(W, bx2, bz2, 0.36, 0.50, 0.72, 0.72, 16, cA('#f3f8fe'), 17, 0.5, true, true);
      mCyl(W, bx2, bz2, 0, 0.36, 0.20, 0.26, 10, cA('#c7d6e6'), 17, 0.5, false, false);
      mCyl(W, bx2, bz2, 0.22, 0.34, 0.78, 0.78, 16, cA('#5ec8ff', 1), M, 0.5, false, false);
      colBox(bx2, bz2, 0.9, 0.9, 0.5, 0);
    });
    /* banners: static poles (cloth is animated in buildHubDyn) */
    FLAGS.forEach(function (f) {
      mCyl(W, f.x, f.z, 0, 3.3, 0.075, 0.05, 8, cA('#d5e1ee'), 17, 0.5, false, false);
      mSphere(W, f.x, 3.36, f.z, 0.10, 4, 7, cA(f.glow, 2), M, 1);
      colBox(f.x, f.z, 0.26, 0.26, 2.0, 0);
    });

    /* ---------- 4. glass & metal ring railing (low, curved) ---------- */
    mCyl(W, 0, 0, 0, 0.36, RAIL_R + 0.22, RAIL_R + 0.22, 64, cA('#eef4fb'), 16, 0.3, false, false);
    mRing(W, 0, 0, 0.37, RAIL_R - 0.06, RAIL_R + 0.22, 64, cA('#e2ecf6'), 17, 0.4);
    mCyl(W, 0, 0, 0.36, 1.08, RAIL_R, RAIL_R, 64, cA('#c6eeff', 1), M, 0.3, false, false);
    mRing(W, 0, 0, 1.09, RAIL_R - 0.05, RAIL_R + 0.05, 64, cA('#7df0ff', 2), M, 0);
    for (var pk = 0; pk < 24; pk++) {
      var pa = pk / 24 * TP;
      mCyl(W, Math.cos(pa) * RAIL_R, Math.sin(pa) * RAIL_R, 0.36, 1.24, 0.07, 0.055, 8, cA('#e9f2fb'), 17, 0.5, false, false);
      mSphere(W, Math.cos(pa) * RAIL_R, 1.28, Math.sin(pa) * RAIL_R, 0.095, 4, 7, cA('#bff4ff', 2), M, 1);
    }

    /* ---------- 5. jump pad bases ---------- */
    PADS.forEach(function (p) {
      mDisc(W, p.x, p.z, 0.02, 1.5, 24, cA('#eef6ff'), 17, 0.5);
      mRing(W, p.x, p.z, 0.03, 1.22, 1.48, 24, cA(p.color, 1), M, 0);
    });

    /* ---------- 5.4 v11.0 — 🏃 미니 파쿠르 점프 코스 (8단 발광 디딤돌 → 보물 열쇠 상자) ---------- */
    PARKOUR.forEach(function (p, i) {
      var cc2 = i % 2 ? '#7df6ff' : '#ffd34d';
      mCyl(W, p.x, p.z, p.y - 0.24, p.y, 0.98, 0.90, 20, cA('#e4f0fb'), 16, 0.4, true, true);
      mRing(W, p.x, p.z, p.y + 0.008, 0.62, 0.88, 20, cA(cc2, 1), M, 0);
      mRing(W, p.x, p.z, p.y + 0.014, 0.20, 0.34, 14, cA('#ffffff', 2), M, 0);
      mCyl(W, p.x, p.z, p.y - 0.80, p.y - 0.24, 0.30, 0.92, 16, cA(mixH('#cfe0f2', cc2, 0.35)), 16, 0.4, false, false);
      mRing(W, p.x, p.z, p.y - 0.81, 0.24, 0.36, 14, cA(cc2, 1), M, 0);
      colBox(p.x, p.z, 1.72, 1.72, 0.20, p.y - 0.20);
    });
    // top platform (8th step) + glowing treasure key chest
    mCyl(W, PK_TOP.x, PK_TOP.z, PK_TOP.y - 0.26, PK_TOP.y, 1.92, 1.82, 22, cA('#eef6ff'), 16, 0.4, true, true);
    mRing(W, PK_TOP.x, PK_TOP.z, PK_TOP.y + 0.008, 1.32, 1.76, 22, cA('#ffd34d', 2), M, 0);
    mCyl(W, PK_TOP.x, PK_TOP.z, PK_TOP.y - 1.1, PK_TOP.y - 0.26, 0.42, 1.7, 18, cA('#cfe0f2'), 16, 0.4, false, false);
    colBox(PK_TOP.x, PK_TOP.z, 3.3, 3.3, 0.24, PK_TOP.y - 0.24);
    (function () {
      var cx = PK_TOP.x, cz = PK_TOP.z - 0.15, cy = PK_TOP.y;
      // chest body + curved lid + golden straps + glowing keyhole
      hb(W, cx, cy + 0.22, cz, 0.92, 0.44, 0.60, '#a8703c', 0, 17, 0.5);
      RA.Geo.pushBoxR(W, null, 0, 0, 0, cx, cy + 0.40, cz, 0.92, 0.30, 0.60, cA('#8a5a30'), FLAT, 0.5);
      RA.Geo.pushBoxR(W, null, 0, 0, 0, cx, cy + 0.55, cz, 0.80, 0.14, 0.50, cA('#d4a24a'), FLAT, 0.5);
      [-0.28, 0.28].forEach(function (ox) { hb(W, cx + ox, cy + 0.30, cz, 0.10, 0.62, 0.64, '#ffd34d', 1, FLAT, 0.5); });
      hb(W, cx, cy + 0.30, cz - 0.315, 0.16, 0.20, 0.03, '#fff3b0', 2, FLAT, 0.5);
      mSphere(W, cx, cy + 0.74, cz, 0.10, 4, 8, cA('#ffe066', 2), M, 1);
      // floating golden key above the chest
      var ky = cy + 1.18 + Math.sin(0) * 0.06;
      hb(W, cx, ky, cz, 0.09, 0.34, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, ky + 0.20, cz, 0.24, 0.12, 0.05, '#ffd34d', 2, FLAT, 0.5);
      hb(W, cx, ky - 0.14, cz - 0.09, 0.18, 0.07, 0.05, '#ffd34d', 2, FLAT, 0.5);
    })();

    /* ---------- 5.5 v10.0 — ⚔️ VS 대결 발판 3세트 (1v1 · 2v2 · 3v3, battle-gate lane) ---------- */
    PADS_DUEL.forEach(function (p, di) {
      var blue = p.team === 0;
      var padC = blue ? '#3f9bff' : '#ff4655';
      var padLt = blue ? '#8fc4ff' : '#ff8fa0';
      // round team pad (stepped disc + glow ring)
      mDisc(W, p.x, p.z, 0.022, 1.72, 30, cA(blue ? '#dcebff' : '#ffe3e8'), 16, 0.4);
      mRing(W, p.x, p.z, 0.03, 1.38, 1.70, 28, cA(padC, 1), FLAT, 0);
      mRing(W, p.x, p.z, 0.036, 1.02, 1.20, 24, cA(padLt, 2), FLAT, 0);
      mRing(W, p.x, p.z, 0.036, 0.50, 0.62, 20, cA(padC, 1), FLAT, 0);
      mDisc(W, p.x, p.z, 0.04, 0.34, 16, cA('#ffffff', 1), FLAT, 0);
      // collision: low pad disc (walkable, negligible step)
      colBox(p.x, p.z, 2.9, 2.9, 0.06, 0);
      // team flag pole at the back of the pad
      var fx = p.x - (blue ? 1.35 : -1.35), fz = p.z - 0.9;
      mCyl(W, fx, fz, 0, 3.4, 0.07, 0.05, 8, cA('#d5e1ee'), 17, 0.5, false, false);
      mSphere(W, fx, 3.48, fz, 0.10, 4, 7, cA(padLt, 2), FLAT, 1);
      colBox(fx, fz, 0.24, 0.24, 2.2, 0);
    });
    // central VS pillars between each pad pair
    [[-5.0, -10.2, 5.0, -10.2], [-10.4, -7.6, 10.4, -7.6], [-15.4, -4.6, 15.4, -4.6]].forEach(function (set, si) {
      var mx = (set[0] + set[2]) / 2, mz = (set[1] + set[3]) / 2;
      var scl = si === 0 ? 1.0 : (si === 1 ? 0.92 : 0.84);
      var ph = 2.6 * scl;
      mCyl(W, mx, mz, 0, 0.16, 0.86 * scl, 0.80 * scl, 14, cA('#e6eef8'), 16, 0.4, true, false);
      mCyl(W, mx, mz, 0.16, ph - 0.42, 0.30 * scl, 0.24 * scl, 10, cA('#f7fbff'), 17, 0.5, false, false);
      mCyl(W, mx, mz, ph - 0.42, ph, 0.24 * scl, 0.44 * scl, 10, cA('#dce6f2'), 17, 0.5, true, false);
      // glowing VS core slab (emissive)
      hb(W, mx, ph + 0.42 * scl, mz, 1.02 * scl, 0.66 * scl, 0.20 * scl, '#ffffff', 0, 17, 0.4);
      hb(W, mx, ph + 0.44 * scl, mz - 0.11 * scl, 0.88 * scl, 0.54 * scl, 0.06 * scl, '#ffd34d', 2, FLAT, 0.4);
      colBox(mx, mz, 0.75 * scl, 0.75 * scl, ph + 0.3, 0);
      // halo ring above
      mRing(W, mx, mz, ph + 0.95 * scl, 0.55 * scl, 0.66 * scl, 18, cA('#7df0ff', 2), FLAT, 0);
      mCyl(W, mx, mz, ph, ph + 0.9 * scl, 0.05, 0.04, 6, cA('#c9d6e6'), 17, 0.5, false, false);
      mSphere(W, mx, ph + 1.02 * scl, mz, 0.09, 3, 6, cA('#ffffff', 2), FLAT, 1);
    });

    /* ---------- 6. in-world leaderboard stand (behind rank portal, facing plaza) ---------- */
    var bx0 = BOARD.x, bz0 = BOARD.z;
    [-1, 1].forEach(function (sg3) {
      var px = bx0 + sg3 * (BOARD.w / 2 + 0.6);
      mCyl(W, px, bz0 + 0.3, 0, BOARD.y + BOARD.h + 0.55, 0.24, 0.19, 12, cA('#e3edf7'), 17, 0.5, false, false);
      mRing(W, px, bz0 + 0.3, BOARD.y + BOARD.h + 0.56, 0.05, 0.20, 12, cA('#ffd34d', 2), M, 0);
      mSphere(W, px, BOARD.y + BOARD.h + 0.75, bz0 + 0.3, 0.2, 4, 9, cA('#ffe066', 2), M, 1);
    });
    hb(W, bx0, BOARD.y + BOARD.h / 2, bz0 + 0.28, BOARD.w + 0.8, BOARD.h + 0.5, 0.34, '#eaf2fb', 0, 17, 0.45);
    hb(W, bx0, BOARD.y + BOARD.h / 2, bz0 + 0.05, BOARD.w, BOARD.h, 0.08, '#10203c', 0, 15, 0.3);
    hb(W, bx0, BOARD.y + BOARD.h + 0.14, bz0 - 0.02, BOARD.w + 0.5, 0.14, 0.12, '#ffd34d', 2, M, 0);
    hb(W, bx0, BOARD.y - 0.14, bz0 - 0.02, BOARD.w + 0.5, 0.14, 0.12, '#ffd34d', 2, M, 0);
    hb(W, bx0 - BOARD.w / 2 - 0.12, BOARD.y + BOARD.h / 2, bz0 - 0.02, 0.14, BOARD.h + 0.4, 0.12, '#ffd34d', 2, M, 0);
    hb(W, bx0 + BOARD.w / 2 + 0.12, BOARD.y + BOARD.h / 2, bz0 - 0.02, 0.14, BOARD.h + 0.4, 0.12, '#ffd34d', 2, M, 0);
    mCyl(W, bx0, bz0 + 0.5, 0, 0.35, 1.5, 1.2, 18, cA('#dfeaf5'), 17, 0.5, true, false);
    hb(W, bx0, BOARD.y + BOARD.h + 0.78, bz0 + 0.3, 0.9, 0.16, 0.16, '#ffd34d', 2, M, 0);
    hb(W, bx0, BOARD.y + BOARD.h + 0.78, bz0 + 0.3, 0.16, 0.9, 0.16, '#ffd34d', 2, M, 0);
    mSphere(W, bx0, BOARD.y + BOARD.h + 0.78, bz0 + 0.3, 0.2, 4, 9, cA('#fff3b0', 2), M, 1);
    colBox(bx0, bz0 + 0.5, 3.4, 2.4, 1.1, 0);

    /* ---------- 7. far background: skyline silhouette + floating islands ---------- */
    for (var si = 0; si < 30; si++) {
      var sa = si / 30 * TP + (si % 2) * 0.06;
      var sr = 126 + (si % 3) * 10;
      var sh = 16 + ((si * 37) % 30);
      hb(W, Math.cos(sa) * sr, sh / 2 - 2, Math.sin(sa) * sr, 6 + (si % 4) * 2.2, sh, 6, '#a9ccf2', 0, 15, 0.3);
    }
    ISLES.forEach(function (o, ii) {
      var ix = Math.cos(o.a) * o.r, iz = Math.sin(o.a) * o.r;
      mCyl(W, ix, iz, o.y - o.s * 1.55, o.y, 0.5, o.s, 18, cA('#cfe3f8'), 17, 0.12, false, false);  // inverted cone underside
      mDisc(W, ix, iz, o.y + 0.01, o.s, 22, cA('#f3fbff'), 16, 0.1);                                  // plateau top
      mDisc(W, ix, iz, o.y + 0.04, o.s * 0.8, 20, cA('#ffffff'), 18, 0.1);                            // lawn
      mCyl(W, ix + o.s * 0.3, iz - o.s * 0.2, o.y, o.y + o.s * 0.9, o.s * 0.22, 0, 7, cA('#9bd8ff', 1), M, 0.1, false, false); // crystal spire
      mSphere(W, ix - o.s * 0.35, o.y + o.s * 0.32, iz + o.s * 0.15, o.s * 0.28, 4, 7, cA('#5fd27a'), M, 0.8, 0.2);
      mSphere(W, ix - o.s * 0.25, o.y + o.s * 0.55, iz + o.s * 0.05, o.s * 0.2, 4, 7, cA('#74dc88'), M, 0.8, 0.2);
    });

    return {
      id: 'hub', name: '3D 로비', sub: 'LIVE HUB', half: HALF, height: 12,
      boxes: B, hideBoxes: true, rawVerts: W, pads: [], spawns: { 0: [{ x: 0, z: 6.8, yaw: 0 }], 1: [] },
      sky: { top: '#1e8cff', horizon: '#bfe4ff', stars: 0, clouds: 0.55, sun: [0.74, 0.84], sunCol: '#fff6d8', sunPow: 1.7 },
      fog: { color: '#c9e6ff', density: 0.0017 }, light: [0.45, 0.85, 0.32],
      mini: { floor: '#dceffb', wall: '#7fb4e8', pad: '#7df6ff', accent: '#ffd34d' }
    };
  }

  /* v10.0 — ⚔️ 대결 발판 (VS duel pads): step on → light up → opponent on the mirror pad → 3·2·1 → instant PvP.
     3 sets (1v1 · 2v2 · 3v3), blue pad ↔ glowing VS pillar ↔ red pad, facing the spawn across the battle gate lane. */
  var PADS_DUEL = [
    { id: 'd1a', team: 0, size: 1, x: -5.0, z: -10.2 },
    { id: 'd1b', team: 1, size: 1, x: 5.0, z: -10.2 },
    { id: 'd2a', team: 0, size: 2, x: -10.4, z: -7.6 },
    { id: 'd2b', team: 1, size: 2, x: 10.4, z: -7.6 },
    { id: 'd3a', team: 0, size: 3, x: -15.4, z: -4.6 },
    { id: 'd3b', team: 1, size: 3, x: 15.4, z: -4.6 }
  ];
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
    if (DUEL.active) { py.padId = DUEL.padId; py.padTeam = DUEL.team; py.padSize = DUEL.size; } // v10.0 — VS pad occupancy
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
          walk: Math.random() * 6, moving: 0, lastT: Date.now(), emoteId: '', emoteUntil: 0, padId: m.padId || '', padTeam: (m.padTeam != null) ? m.padTeam : null
        };
      } else {
        cur.name = m.name || cur.name; cur.badge = m.badge || ''; if (m.av) cur.av = m.av; cur.rk = m.rk || cur.rk || 'bronze';
        cur.padId = m.padId || ''; cur.padTeam = (m.padTeam != null) ? m.padTeam : null; // v10.0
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
  /* v8.0 — emote broadcast sync: remote players' avatars play the same R6 emote animation */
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
     v8.0 — PROXIMITY ⚔️ 1v1 DUEL INVITE (walk close → 신청 → 수락 → both pulled into a 1v1 room)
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
     LEADERBOARD (in-world stand data)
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
     DOM LABELS (portal names + player nameplates, projected per frame)
     ============================================================ */
  function buildPortalLabels() {
    var wrap = $('hubLabels'); if (!wrap) return;
    PORTALS.forEach(function (p) {
      var d = document.createElement('div');
      d.className = 'hub-plabel';
      d.dataset.portal = p.id;
      d.style.setProperty('--pc', p.color);
      d.innerHTML = '<i>' + p.icon + '</i><b>' + p.name + '</b><small>' + p.sub + '</small>';
      wrap.appendChild(d);
      HUB.portalLabels[p.id] = d;
    });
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
    // portal labels float above each arch
    var vw = window.innerWidth, vh = window.innerHeight;
    PORTALS.forEach(function (p) {
      var el = HUB.portalLabels[p.id]; if (!el) return;
      if (!normProj(p.x, 5.35, p.z, tmpP)) { el.style.display = 'none'; return; }
      if (tmpP.y < 44 || tmpP.y > vh - 4) { el.style.display = 'none'; return; }
      var lx2 = clamp(tmpP.x, 66, vw - 66);
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(lx2) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-100%)';
      el.classList.toggle('near', HUB.nearId === p.id);
      el.style.opacity = String(clamp(1.35 - tmpP.w * 0.035, 0.35, 1) * (Math.abs(tmpP.x - lx2) > 1 ? 0.72 : 1));
    });
    // player nameplates
    Object.keys(HUB.players).forEach(function (id) {
      var el = HUB.labels[id], p = HUB.players[id]; if (!el || !p) return;
      if (!normProj(p.x, p.y + 2.42, p.z, tmpP)) { el.style.display = 'none'; return; }
      if (tmpP.x < 4 || tmpP.x > vw - 4 || tmpP.y < 4 || tmpP.y > vh - 4) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-100%)';
      var rkHtml = (RA.Core && RA.Core.rankBadge) ? RA.Core.rankBadge(p.rk || 'bronze', { name: false, size: 'sm' }) : '';
      var html = (p.badge === 'owner' ? '<i class="hpr-b owner">👑 OWNER</i>' : (p.badge === 'sub' ? '<i class="hpr-b sub">🛡️</i>' : '')) + rkHtml + '<b>' + escHtml(p.name) + '</b>';
      if (el._h !== html) { el._h = html; el.innerHTML = html; }
    });
    // in-world leaderboard text panel (projected on the stand)
    var lbp = $('hubLbPanel');
    if (lbp) {
      if (!normProj(BOARD.x, BOARD.y + BOARD.h * 0.86, BOARD.z - 0.3, tmpP)) { lbp.style.display = 'none'; }
      else if (tmpP.x < 30 || tmpP.x > vw - 30 || tmpP.y < 10 || tmpP.y > vh - 30) lbp.style.display = 'none';
      else {
        lbp.style.display = '';
        var scale = clamp(9 / Math.max(2.2, tmpP.w), 0.55, 1.25);
        lbp.style.left = Math.round(tmpP.x) + 'px';
        lbp.style.top = Math.round(tmpP.y) + 'px';
        lbp.style.transform = 'translate(-50%,-6%) scale(' + scale.toFixed(3) + ')';
        lbp.style.opacity = String(clamp(1.6 - tmpP.w * 0.02, 0.35, 1));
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
        // only PC orbit drags use this path (touch look zone stops propagation via its own capture)
        if (lookZone && e.target && lookZone.contains && lookZone.contains(e.target)) return;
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
      if (e.code === 'KeyE' || e.code === 'Enter') { if (HUB.nearId) { e.preventDefault(); activate(HUB.nearId); } }
    });
    window.addEventListener('keyup', function (e) { if (HUB.keys[e.code]) HUB.keys[e.code] = false; });
    var jumpBtn = $('hubJumpBtn');
    if (jumpBtn) jumpBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); if (HUB.active) HUB.jumpQueued = true; });
    var exitBtn = $('hubExit');
    if (exitBtn) exitBtn.addEventListener('click', function () { try { RA.Sfx.play('ui'); } catch (e) {} Hub.exit('play'); });
    var promptBtn = $('hubPrompt');
    if (promptBtn) promptBtn.addEventListener('click', function () { if (HUB.nearId) activate(HUB.nearId); });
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
    /* v9.0 — bottom dock (⚔️ 매치 · 🔫 무기고 · 🧍 아바타 · 🏆 랭킹 · ⚙️ 설정) */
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
    /* v9.0 — 😊 이모트 toggle → small popup above the toggle */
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
     PORTAL ACTIONS
     ============================================================ */
  function activate(id) {
    var p = null;
    PORTALS.forEach(function (q) { if (q.id === id) p = q; });
    if (!p) return;
    try { RA.Sfx.play('buy'); } catch (e) {}
    if (p.act === 'battle') {
      if (RA.Core && RA.Core.openMatchSheet) RA.Core.openMatchSheet();
    } else if (p.act === 'rank') {
      if (RA.Core && RA.Core.openSheet) RA.Core.openSheet('online', { onlineTab: 'ranking' });
    } else if (p.act === 'armory') {
      if (RA.Core && RA.Core.openSheet) RA.Core.openSheet('armory', { armoryTab: 'skins' });
    } else if (p.act === 'practice') {
      if (G) { G.sel.mode = 'train'; G.sel.map = 'arena'; }
      try { RA.Core.startMatch({ skipPicker: true }); } catch (e4) {}
    }
  }
  function CoreToOnline() {
    try { if (RA.Core && RA.Core.toLobby) RA.Core.toLobby('online'); } catch (e) {}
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
    HUB.pos.x = 0; HUB.pos.y = 0; HUB.pos.z = 6.8; HUB.vel.x = 0; HUB.vel.y = 0; HUB.vel.z = 0;
    HUB.yaw = 0; HUB.pitch = -0.13; HUB.onGround = true; HUB.moving = 0; HUB.near = null; HUB.nearId = '';
    HUB.lastTs = 0; HUB.lastSend = 0; HUB.lastPresence = 0; HUB.padCd = 0;
    HUB.duel.target = null; HUB.duel.targetId = ''; HUB.duel.invite = null; HUB.duel.outgoing = null; HUB.duel.sentAt = 0;
    DUEL.padId = ''; DUEL.team = -1; DUEL.size = 0; DUEL.active = false; DUEL.ready = false; DUEL.partnerId = '';
    showDuelPadUi(false);
    var hdb = $('hubDuelBtn'); if (hdb) hdb.classList.add('hidden');
    var hdt = $('hubDuelToast'); if (hdt) { hdt.classList.add('hidden'); hdt.innerHTML = ''; }
    HUB.myMetaSig = JSON.stringify([hubName(), myBadge(), myAv(), (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze']);
    bindInput();
    if (!HUB.labelsBuilt) { HUB.labelsBuilt = true; buildPortalLabels(); }
    HUB.lb = []; HUB.lbLoaded = false;
    paintLbPanel(); paintOnlineCount();
    loadLeaderboard();
    var ch = ensureChannel();
    if (ch) { try { ch.syncPresence(hubPayload()); } catch (e2) {} }
    var pr = $('hubPrompt'); if (pr) pr.classList.add('hidden');
    if (RA.Chat && RA.Chat.syncChrome) { try { RA.Chat.syncChrome(); } catch (e3) {} }
    try { if (RA.Core && RA.Core.toast) {} } catch (e4) {}
    var tip = $('hubTip');
    if (tip) { tip.classList.remove('fade'); tip.classList.remove('hidden'); clearTimeout(Hub._tipT); Hub._tipT = setTimeout(function () { if (tip) tip.classList.add('fade'); }, 5200); }
    return true;
  };
  Hub.hardStop = function () {
    if (HUB.active) { HUB.active = false; leaveChannel(); }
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
    if (!sheetOpen) updateMove(dt); else { HUB.moving = 0; HUB.stick.dx = 0; HUB.stick.dy = 0; }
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
    var spd = (k.ShiftLeft || k.ShiftRight) ? 7.4 : 5.3;
    var sy = Math.sin(HUB.yaw), cy = Math.cos(HUB.yaw);
    var mx = (sy * f + cy * s) * spd * dt;
    var mz = (-cy * f + sy * s) * spd * dt;
    if (mx || mz) {
      if (RA.Core && RA.Core.moveXZ) RA.Core.moveXZ(HUB.map, HUB.pos, mx, mz, 0.42, 1.8, HUB.pos.y, 0.55);
      else { HUB.pos.x += mx; HUB.pos.z += mz; }
    }
    // v8.0 — glowing jump pads bounce you high!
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
    // v8.0 — proximity ⚔️ 1v1 신청: nearest real player within 3.4m
    var nearPl = null, nearD = 3.4;
    Object.keys(HUB.players).forEach(function (pid) {
      var pp = HUB.players[pid]; if (!pp) return;
      var ddx = HUB.pos.x - pp.x, ddz = HUB.pos.z - pp.z, dd = Math.sqrt(ddx * ddx + ddz * ddz);
      if (dd < nearD) { nearD = dd; nearPl = pp; }
    });
    setDuelTarget(nearPl);
    // v10.0 — ⚔️ VS duel pads: standing on a pad lights it up (mirror-pad occupancy via presence)
    var onPad = null;
    if (!document.body.classList.contains('sheet-open')) {
      for (var dp = 0; dp < PADS_DUEL.length; dp++) {
        var dwp = PADS_DUEL[dp], ddx2 = HUB.pos.x - dwp.x, ddz2 = HUB.pos.z - dwp.z;
        if (ddx2 * ddx2 + ddz2 * ddz2 < 1.55 * 1.55 && HUB.pos.y < 1.2) { onPad = dwp; break; }
      }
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
      // stay glued when walking over small steps
      if (Math.abs(ground - HUB.pos.y) < 0.6) { HUB.pos.y = ground; HUB.vel.y = 0; }
      else if (ground < HUB.pos.y - 0.05) { HUB.onGround = false; HUB.pos.y = ny; }
    } else if (ny <= ground && HUB.vel.y <= 0) {
      HUB.pos.y = ground; HUB.vel.y = 0; HUB.onGround = true;
    } else {
      HUB.pos.y = ny;
    }
    if (HUB.pos.y < -3) { HUB.pos.x = 0; HUB.pos.z = 6.8; HUB.pos.y = 0; HUB.vel.y = 0; }
    // v11.0 — parkour course: reaching the top platform opens the daily treasure (once per day, localStorage)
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
      if (pdx * pdx + pdz * pdz < 1.5 * 1.5 && Math.abs(HUB.pos.y - pkk.y) < 0.45) pkNow = pki + 1;
    }
    if (pkNow !== HUB.pkStep) {
      HUB.pkStep = pkNow;
      var pkp = $('hubParkourProg');
      if (pkp) { if (pkNow > 0) { pkp.textContent = '🏃 파쿠르 ' + pkNow + ' / ' + PARKOUR.length; pkp.classList.remove('hidden'); } else pkp.classList.add('hidden'); }
    }
    // walk animation phase
    if (moving && HUB.onGround) HUB.walk += dt * 10.5;
    else if (!HUB.onGround) HUB.walk += dt * 2;
    // v9.0 — circular boundary: keep the player inside the glass ring railing
    var lim = HALF - 1.8;
    var pr2 = Math.sqrt(HUB.pos.x * HUB.pos.x + HUB.pos.z * HUB.pos.z);
    if (pr2 > lim) { HUB.pos.x *= lim / pr2; HUB.pos.z *= lim / pr2; }
    // nearest portal prompt
    var near = null, best = 1e9;
    PORTALS.forEach(function (p) {
      var dx = HUB.pos.x - p.x, dz = HUB.pos.z - p.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < p.r + 1.15 && d < best) { best = d; near = p; }
    });
    var nid = near ? near.id : '';
    if (nid !== HUB.nearId) {
      HUB.nearId = nid; HUB.near = near;
      var pr = $('hubPrompt');
      if (pr) {
        if (near) {
          pr.innerHTML = '<span class="hp-ic">' + near.icon + '</span><span class="hp-tx"><small>입장</small><b>' + near.name + '</b></span><kbd>E</kbd>';
          pr.classList.remove('hidden');
        } else pr.classList.add('hidden');
      }
    }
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
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k;
      p.yaw = lerpAngle(p.yaw, p.tyaw, Math.min(1, dt * 12));
      p.walk += dt * (2 + 8 * p.moving);
      if (now - p.lastT > 8000) { delete HUB.players[id]; }
    });
  }

  /* ---- v11.0 parkour treasure chest: daily +1 key (localStorage), celebration toast + FX ---- */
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

  /* ---- v11.0 central fountain: sparkling blue water droplets arcing around the trophy podium ---- */
  function pushFountain(arr, time) {
    var N = 9;
    for (var j = 0; j < N; j++) {
      var a = j / N * TP + time * 0.22;
      for (var k = 0; k < 5; k++) {
        var t = (time * 0.62 + j * 0.113 + k * 0.2) % 1;
        var y = 0.42 + 4.3 * t - 3.7 * t * t;
        if (y < 0.34) continue;
        var rad = 2.52 + t * 0.95;
        var wx2 = Math.cos(a) * rad, wz2 = Math.sin(a) * rad;
        var sz = 0.042 + 0.034 * (1 - t);
        mSphere(arr, wx2, y, wz2, sz, 3, 5, cA(k % 2 ? '#4fd8ff' : '#9ff6ff', k % 2), FLAT, 1.15, 0.5);
      }
      mSphere(arr, Math.cos(a) * 2.98, 0.52, Math.sin(a) * 2.98, 0.065 + 0.03 * Math.abs(Math.sin(time * 5 + j)), 2, 4, cA('#ffffff', 2), FLAT, 1.0, 0.5);
    }
    mRing(arr, 0, 0, 0.36, 2.42, 2.72, 28, cA('#7df6ff', 1), FLAT, 0);
    mRing(arr, 0, 0, 0.37, 2.9, 3.02, 28, cA('#bfe9ff', 1), FLAT, 0);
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
  /* tiny local colour mix (hex) for hub-only decorations */
  function mixH(a, b, t) {
    function p6(h) { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
    function h2(n) { n = Math.round(Math.max(0, Math.min(255, n))); return (n < 16 ? '0' : '') + n.toString(16); }
    var x = p6(a), y = p6(b); return '#' + h2(x[0] + (y[0] - x[0]) * t) + h2(x[1] + (y[1] - x[1]) * t) + h2(x[2] + (y[2] - x[2]) * t);
  }

  function pushPortalIcon(arr, p, ang, iy, time) {
    var R = RA.Geo.rotY3(ang);
    if (p.id === 'battle') {
      [-1, 1].forEach(function (sg) {
        var M = RA.Geo.mul3(R, RA.Geo.rotZ3(sg * 0.62));
        RA.Geo.pushBoxR(arr, M, p.x, iy, p.z, 0, 0.05, 0, 0.085, 0.98, 0.05, cA('#f4fbff', 1), FLAT, 0.6);
        var MG = RA.Geo.mul3(R, RA.Geo.rotZ3(sg * 0.62));
        RA.Geo.pushBoxR(arr, MG, p.x, iy, p.z, 0, -0.32, 0.01, 0.28, 0.08, 0.07, cA(p.glow, 2), FLAT, 0.6);
      });
    } else if (p.id === 'armory') {
      var M1 = RA.Geo.mul3(R, RA.Geo.rotZ3(Math.PI / 4));
      RA.Geo.pushBoxR(arr, M1, p.x, iy, p.z, 0, 0, 0, 0.52, 0.52, 0.10, cA(p.color, 2), FLAT, 0.6);
      RA.Geo.pushBoxR(arr, M1, p.x, iy, p.z, 0, 0.02, 0.045, 0.30, 0.30, 0.09, cA(p.glow, 2), FLAT, 0.6);
    } else if (p.id === 'practice') {
      mTorus(arr, p.x, iy, p.z, p.ux, p.uz, p.nx, p.nz, 0.42, 0.075, 0, TP, 16, 5, cA(p.glow, 2), FLAT, 0.4);
      mSphere(arr, p.x, iy, p.z, 0.16, 4, 8, cA('#ffd34d', 2), FLAT, 1);
    } else {
      // golden trophy (rotationally symmetric → no spin needed)
      mCyl(arr, p.x, p.z, iy - 0.52, iy - 0.36, 0.20, 0.25, 12, cA('#ffd34d', 2), FLAT, 0.5, true, false);
      mCyl(arr, p.x, p.z, iy - 0.36, iy - 0.20, 0.06, 0.06, 8, cA('#ffe066', 2), FLAT, 0.6, false, false);
      mCyl(arr, p.x, p.z, iy - 0.20, iy + 0.18, 0.08, 0.30, 12, cA('#ffd34d', 2), FLAT, 0.6, false, true);
      mRing(arr, p.x, p.z, iy + 0.185, 0.26, 0.31, 12, cA('#fff3b0', 2), FLAT, 0);
    }
  }

  function pushPortalFx(arr, time) {
    PORTALS.forEach(function (p, pi) {
      var base = time * 1.4 + pi * 1.7;
      // rotating energy arcs inside the membrane
      var Rm = MEM_R;
      mTorus(arr, p.x, 0.06, p.z, p.ux, p.uz, p.nx, p.nz, Rm * 0.66, 0.055, base, base + Math.PI * 0.72, 14, 4, cA(p.glow, 2), FLAT, 0.4);
      mTorus(arr, p.x, 0.06, p.z, p.ux, p.uz, p.nx, p.nz, Rm * 0.40, 0.045, -base * 1.3 + 0.8, -base * 1.3 + 0.8 + Math.PI * 0.62, 12, 4, cA(p.color, 2), FLAT, 0.4);
      // pulsing floor ring on the portal pad
      var pr = 2.30 + 0.10 * Math.sin(time * 2.2 + pi);
      mRing(arr, p.x, p.z, 0.052, pr, pr + 0.14, 24, cA(p.glow, 2), FLAT, 0);
      // floating rotating icon above the arch
      var iy = PORTAL_R + 1.05 + Math.sin(time * 1.6 + pi) * 0.12;
      pushPortalIcon(arr, p, time * 1.15 + pi * 0.8, iy, time);
      for (var k = 0; k < 3; k++) {
        var sa = time * 2.1 + k * 2.094 + pi;
        hb(arr, p.x + Math.cos(sa) * 0.74, iy + 0.24 * Math.sin(time * 2.6 + k * 1.4), p.z + Math.sin(sa) * 0.74, 0.085, 0.085, 0.085, p.glow, 2, FLAT, 0.6);
      }
    });
  }

  /* v10.0 — VS pad live effects: glow intensity by occupancy, rotating VS beam, "WAITING" sweep */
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
      var glow = blue ? '#5ec8ff' : '#ff6b80';
      var pulse = 0.5 + 0.5 * Math.sin(time * (on ? 5.2 : 1.8) + i * 1.3);
      // breathing ring (bright when occupied)
      var r1 = 1.30 + pulse * (on ? 0.22 : 0.08);
      mRing(arr, p.x, p.z, 0.05, r1, r1 + 0.10, 22, cA(glow, on ? 2 : 1), FLAT, 0);
      if (on) {
        mRing(arr, p.x, p.z, 0.055, 0.70 + pulse * 0.16, 0.84 + pulse * 0.16, 18, cA('#ffffff', 2), FLAT, 0);
        // rising sparks
        for (var k = 0; k < 3; k++) {
          var a = time * 2.4 + k * 2.094 + i;
          var yy = 0.3 + ((time * 1.1 + k * 0.33 + i * 0.2) % 1) * 1.9;
          hb(arr, p.x + Math.cos(a) * 1.05, yy, p.z + Math.sin(a) * 1.05, 0.07, 0.07, 0.07, glow, 2, FLAT, 0.5);
        }
        // light beam column — short (below the torso) so the avatar stays visible inside it
        mCyl(arr, p.x, p.z, 0.08, 0.95 + pulse * 0.12, 0.62 + pulse * 0.06, 0.50, 10, cA(glow, 1), FLAT, 0.3, false, false);
      }
    });
    // VS core pulse
    [[-5.0, -10.2, 1.0], [-10.4, -7.6, 0.92], [-15.4, -4.6, 0.84]].forEach(function (set, si) {
      var mx = 0, mz = set[1], scl = set[2];
      var ph = 2.6 * scl + 0.44 * scl;
      var pl = 0.9 + 0.14 * Math.sin(time * 3.4 + si * 1.1);
      mRing(arr, 0, mz, ph + 0.02, 0.52 * scl * pl, 0.62 * scl * pl, 16, cA('#ffd34d', 2), FLAT, 0);
    });
  }

  function pushPadFx(arr, time) {
    PADS.forEach(function (p, i) {
      var pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + i * 1.5);
      var r1 = 0.90 + pulse * 0.22;
      mRing(arr, p.x, p.z, 0.05, r1, r1 + 0.11, 20, cA(p.color, 2), FLAT, 0);
      mRing(arr, p.x, p.z, 0.055, 0.42 + pulse * 0.10, 0.50 + pulse * 0.10, 16, cA('#ffffff', 2), FLAT, 0);
      mDisc(arr, p.x, p.z, 0.045, 0.30, 14, cA(p.color, 2), FLAT, 0);
      for (var k = 0; k < 2; k++) {
        var a = time * 1.8 + k * 3.1416 + i;
        var yy = 0.4 + ((time * 0.9 + k * 0.5 + i * 0.3) % 1) * 1.6;
        hb(arr, p.x + Math.cos(a) * 0.65, yy, p.z + Math.sin(a) * 0.65, 0.08, 0.08, 0.08, p.color, 2, FLAT, 0.5);
      }
    });
  }

  function pushFlags(arr, time) {
    FLAGS.forEach(function (f, fi) {
      var segs = 4, L = 0.86 * f.sg, yT = 3.08, yB = 2.56;
      var cc = cA(f.color, 1), cg = cA(f.glow, 2);
      var prevT = null, prevB = null;
      for (var i = 0; i <= segs; i++) {
        var fp = i / segs;
        var wave = Math.sin(time * 4.2 - fp * 3.6 + fi * 1.3) * 0.17 * fp;
        var px = f.x + f.ux * L * fp + f.nx * wave, pz = f.z + f.uz * L * fp + f.nz * wave;
        var T1 = [px, yT - fp * 0.06, pz], B1 = [px, yB + fp * 0.10, pz];
        if (prevT) {
          mQuad(arr, prevT, prevB, B1, T1, cc, FLAT, [[0.37, 0.37], [0.37, 0.47], [0.47, 0.47], [0.47, 0.37]]);
          if (i === segs) mQuad(arr, prevT, prevB, B1, T1, cg, FLAT, [[0.37, 0.37], [0.37, 0.37], [0.37, 0.37], [0.37, 0.37]]);
        }
        prevT = T1; prevB = B1;
      }
    });
  }

  function pushBoardRows(arr, time) {
    // glowing leaderboard bars (top 5 Supabase players) on the in-world stand screen
    var rows = HUB.lb && HUB.lb.length ? HUB.lb : [];
    var maxRp = 1; rows.forEach(function (p) { if (p.rp > maxRp) maxRp = p.rp; });
    var colors = ['#ffd34d', '#c9d4e2', '#e8a05a', '#4fa8ff', '#4fa8ff'];
    for (var i = 0; i < 5; i++) {
      var y = BOARD.y + BOARD.h - 0.52 - i * 0.78;
      var p = rows[i];
      var frac = p ? Math.max(0.10, Math.min(1, p.rp / maxRp)) : 0.4;
      var colr = p ? colors[i] : '#22375a';
      var w = (BOARD.w - 1.0) * frac;
      hb(arr, BOARD.x - (BOARD.w - 1.0) / 2 + w / 2, y, BOARD.z - 0.06, w, 0.26, 0.04, colr, p ? 1 : 0, FLAT, 0.4);
      if (p) hb(arr, BOARD.x - (BOARD.w - 1.0) / 2 + 0.14, y, BOARD.z - 0.10, 0.22, 0.26, 0.04, '#ffffff', 1, FLAT, 0.4);
    }
  }

  /* v9.0 — Alive sky: drifting round clouds, hot-air balloons, light rings, drones */
  function pushSkyLife(arr, time) {
    for (var ci = 0; ci < 7; ci++) {
      var ca = time * 0.012 + ci * 0.8976;
      var cr = 22 + (ci % 3) * 5.5;
      var cx = Math.cos(ca) * cr, cz = Math.sin(ca) * cr, cy = 14.5 + (ci % 3) * 2.7 + Math.sin(time * 0.32 + ci) * 0.5;
      var cw2 = cA('#ffffff', 0);
      var offs = [[0, 0, 0, 2.6], [2.6, 0.5, 0.4, 2.0], [-2.5, 0.35, -0.5, 1.9], [0.9, 1.15, -0.2, 1.7], [-1.1, -0.55, 0.5, 1.5]];
      for (var k = 0; k < offs.length; k++) {
        mSphere(arr, cx + offs[k][0], cy + offs[k][1], cz + offs[k][2], offs[k][3], 4, 6, cw2, FLAT, 0.62, 0.2);
      }
    }
    var BAL = [['#ff8a6b', '#ffe066'], ['#49c6ff', '#ffffff'], ['#b98bff', '#ffd6f2']];
    for (var bi = 0; bi < 3; bi++) {
      var ba = -time * 0.045 + bi * 2.094 + 0.7;
      var br = 15.5 + bi * 2.6;
      var bx2 = Math.cos(ba) * br, bz2 = Math.sin(ba) * br, by2 = 11.6 + bi * 1.5 + Math.sin(time * 0.8 + bi) * 0.6;
      mSphere(arr, bx2, by2 + 1.7, bz2, 1.55, 6, 9, cA(BAL[bi][0]), FLAT, 1.12, 0.25);
      mSphere(arr, bx2, by2 + 1.25, bz2, 1.60, 2, 9, cA(BAL[bi][1], 1), FLAT, 0.16, 0.25);
      mCyl(arr, bx2, bz2, by2 + 0.12, by2 + 0.5, 0.95, 0.62, 9, cA(BAL[bi][1]), FLAT, 0.3, false, true);
      hb(arr, bx2, by2 - 0.78, bz2, 0.62, 0.5, 0.62, '#a9743f', 0, FLAT, 0.4);
      hb(arr, bx2, by2 - 0.34, bz2, 0.06, 0.5, 0.06, '#7a5330', 0, FLAT, 0.4);
    }
    var ringY = 19.6 + Math.sin(time * 0.6) * 0.4;
    mRing(arr, 0, 0, ringY, 8.8, 9.15, 40, cA('#d6f3ff', 1), FLAT, 0);
    mRing(arr, 0, 0, ringY + 0.9, 5.2, 5.42, 32, cA('#fff0b8', 1), FLAT, 0);
    for (var di = 0; di < 2; di++) {
      var da = time * 0.55 + di * 3.1416;
      var dx2 = Math.cos(da) * 9.4, dz2 = Math.sin(da) * 9.4, dy2 = 5.6 + Math.sin(time * 1.8 + di) * 0.5;
      mSphere(arr, dx2, dy2, dz2, 0.24, 4, 7, cA(di ? '#ffd34d' : '#7df6ff', 2), FLAT, 1);
    }
  }

  function renderHub() {
    var t = HUB.time;
    if (!r.resize()) return;
    var cp = Math.cos(HUB.pitch), sp = Math.sin(HUB.pitch);
    var fx = Math.sin(HUB.yaw) * cp, fy = sp, fz = -Math.cos(HUB.yaw) * cp;
    var tx = HUB.pos.x, ty = HUB.pos.y + 1.28, tz = HUB.pos.z;
    var dist = 4.0;
    var ex = tx - fx * dist, ey = ty - fy * dist + 0.25, ez = tz - fz * dist;
    // keep camera inside the circular plaza & above the floor
    var clim = HALF - 1.0;
    var cr2 = Math.sqrt(ex * ex + ez * ez);
    if (cr2 > clim) { ex *= clim / cr2; ez *= clim / cr2; }
    var minY = (RA.Core && RA.Core.supportAt ? RA.Core.supportAt(HUB.map, ex, ez, ty + 2.5) : 0) + 0.42;
    if (ey < minY) ey = minY;
    var fov = 70;
    try { r.beginFrame(ex, ey, ez, HUB.yaw, HUB.pitch, fov, t); } catch (e0) { return; }

    if (r.isGL && r.isGL()) {
      try {
        r.clear();
        r.drawSky(HUB.yaw, HUB.pitch, t);
        r.drawWorld();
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

  function buildHubDyn(time) {
    var arr = [];
    var Geo = RA.Geo, A3 = RA.Avatar3D;
    // own avatar (third person)
    var emOwn = (RA.Emotes && RA.Emotes.current) ? RA.Emotes.current() : '';
    if (A3 && A3.pushFigure) {
      A3.pushFigure(arr, {
        x: HUB.pos.x, y: HUB.pos.y, z: HUB.pos.z, yaw: HUB.yaw,
        walk: HUB.walk, moving: emOwn ? 0 : HUB.moving, air: !HUB.onGround, time: time,
        av: A3.myCompact(), owner: !!(RA.Core && RA.Core.isOwner && RA.Core.isOwner()),
        team: null, weapon: null,
        emote: emOwn, emoteT: emOwn && RA.Emotes.elapsed ? RA.Emotes.elapsed() : 0
      });
    }
    // remote players in the hub (live nickname + cosmetics + badge + rank + emotes)
    Object.keys(HUB.players).forEach(function (id) {
      var p = HUB.players[id];
      var emR = (p.emoteId && Date.now() < (p.emoteUntil || 0)) ? p.emoteId : '';
      if (A3 && A3.pushFigure) {
        A3.pushFigure(arr, {
          x: p.x, y: p.y, z: p.z, yaw: p.yaw, walk: p.walk, moving: emR ? 0 : p.moving, air: false, time: time,
          av: p.av, owner: p.badge === 'owner', team: null, weapon: null,
          emote: emR, emoteT: emR ? (Date.now() - p.emoteUntil + ((RA.Emotes && RA.Emotes.DUR) ? RA.Emotes.DUR * 1000 : 3000)) / 1000 : 0
        });
      }
    });
    pushPortalFx(arr, time);
    pushPadFx(arr, time);
    pushDuelPadFx(arr, time);
    pushFlags(arr, time);
    pushBoardRows(arr, time);
    pushSkyLife(arr, time);
    pushFountain(arr, time);
    pushParkourFx(arr, time);
    return new Float32Array(arr);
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
      pkStep: HUB.pkStep || 0, pkFx: HUB.pkFxT || 0
    };
  };
  Hub._players = function () {
    return Object.keys(HUB.players).map(function (id) {
      var p = HUB.players[id];
      return { id: id, name: p.name, rk: p.rk, x: +p.x.toFixed(2), z: +p.z.toFixed(2), emote: (p.emoteId && Date.now() < p.emoteUntil) ? p.emoteId : '' };
    });
  };
  Hub.pads = PADS;
  Hub.portals = PORTALS;
  Hub.duelPads = PADS_DUEL;
  Hub.duelState = function () { return { active: DUEL.active, padId: DUEL.padId, team: DUEL.team, size: DUEL.size, partner: DUEL.partnerId || '', ready: DUEL.ready }; };
  Hub.duelPadAction = onDuelPadAction;
  RA.Hub = Hub;
})(window.RA);
