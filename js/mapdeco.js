/* RIVALS ARENA — v19.0 MapDeco (js/mapdeco.js)
   "탈-밤티" curved-mesh decoration layer for all 30 battle maps + training range.
   · tiled themed floor overlays, wall pilasters / cornices / corner rotundas, distant themed skylines
   · torus arches, round-cluster trees (oak / sakura / pine / palm), globe lamps, domes, spires, crystals, banners
   · collision / nav / hit boxes stay in map.boxes untouched. Boxes tagged dv:1 are hidden from the GL mesh only
     and redrawn here as curved geometry (the 2D canvas fallback still draws every box).
   Vertex layout is the same 13-float layout as gl.js: pos3 n3 uv2 rgba4 tile. Static mesh, 1 VBO per map. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var TP = Math.PI * 2, PI = Math.PI, FLAT = 15;

  function cA(hex, em) { return RA.Geo.colA(hex || '#ffffff', em || 0); }
  function mv(A, x, y, z, nx, ny, nz, u, v, c, tile) { A.push(x, y, z, nx, ny, nz, u, v, c[0], c[1], c[2], c[3], tile); }
  function wuv(x, z, k) { return [x * k + 0.37, z * k + 0.37]; }
  function mixHex(a, b, t) {
    function p6(h) { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
    function h2(n) { n = Math.round(Math.max(0, Math.min(255, n))); return (n < 16 ? '0' : '') + n.toString(16); }
    var a2 = p6(a), b2 = p6(b);
    return '#' + h2(a2[0] + (b2[0] - a2[0]) * t) + h2(a2[1] + (b2[1] - a2[1]) * t) + h2(a2[2] + (b2[2] - a2[2]) * t);
  }
  function mkRnd(seed) { var s = ((seed | 0) * 9301 + 49297) % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function clampN(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ============================================================
     EMITTERS
     ============================================================ */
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
  /* vertical tapered cylinder / cone (optional caps, optional arc, optional rotation) */
  function mCyl(A, cx, cz, y0, y1, r0, r1, segs, c, tile, uvK, capTop, capBot, arc0, arc1, rot) {
    arc0 = arc0 == null ? 0 : arc0; arc1 = arc1 == null ? TP : arc1;
    rot = rot || 0;
    var dy = y1 - y0, dr = r1 - r0, nr = dy, ny = -dr;
    var full = Math.abs((arc1 - arc0) - TP) < 1e-4;
    var nl = Math.sqrt(nr * nr + ny * ny) || 1; var nX = nr / nl, nY = ny / nl;
    for (var s = 0; s < segs; s++) {
      var t0 = rot + arc0 + (arc1 - arc0) * s / segs, t1 = rot + arc0 + (arc1 - arc0) * (s + 1) / segs;
      var c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      var B0 = [cx + r0 * c0, y0, cz + r0 * s0], T0 = [cx + r1 * c0, y1, cz + r1 * s0], T1 = [cx + r1 * c1, y1, cz + r1 * s1], B1 = [cx + r0 * c1, y0, cz + r0 * s1];
      var nA = [nX * c0, nY, nX * s0], nB = [nX * c1, nY, nX * s1];
      var rm = (r0 + r1) * 0.5, u0 = (t0 - rot) * rm * uvK, u1 = (t1 - rot) * rm * uvK, v0 = y0 * uvK, v1 = y1 * uvK;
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
  /* cylinder between two arbitrary points (pipes / rails / cables / barrels) */
  function mCylBetween(A, x0, y0, z0, x1, y1, z1, r0, r1, segs, c, tile, uvK) {
    var ax = x1 - x0, ay = y1 - y0, az = z1 - z0;
    var len = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= len; ay /= len; az /= len;
    var ux, uy, uz;
    if (Math.abs(ay) < 0.92) { ux = -az; uy = 0; uz = ax; } else { ux = 1; uy = 0; uz = 0; }
    var ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    var vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
    uvK = uvK || 0.5;
    for (var s = 0; s < segs; s++) {
      var t0 = s / segs * TP, t1 = (s + 1) / segs * TP;
      var ca0 = Math.cos(t0), sa0 = Math.sin(t0), ca1 = Math.cos(t1), sa1 = Math.sin(t1);
      var n0 = [ux * ca0 + vx * sa0, uy * ca0 + vy * sa0, uz * ca0 + vz * sa0];
      var n1 = [ux * ca1 + vx * sa1, uy * ca1 + vy * sa1, uz * ca1 + vz * sa1];
      var A0 = [x0 + n0[0] * r0, y0 + n0[1] * r0, z0 + n0[2] * r0], B0 = [x1 + n0[0] * r1, y1 + n0[1] * r1, z1 + n0[2] * r1];
      var A1 = [x0 + n1[0] * r0, y0 + n1[1] * r0, z0 + n1[2] * r0], B1 = [x1 + n1[0] * r1, y1 + n1[1] * r1, z1 + n1[2] * r1];
      var u0 = t0 * r0 * uvK, u1 = t1 * r0 * uvK;
      mv(A, A0[0], A0[1], A0[2], n0[0], n0[1], n0[2], u0, 0, c, tile);
      mv(A, B0[0], B0[1], B0[2], n0[0], n0[1], n0[2], u0, len * uvK, c, tile);
      mv(A, B1[0], B1[1], B1[2], n1[0], n1[1], n1[2], u1, len * uvK, c, tile);
      mv(A, A0[0], A0[1], A0[2], n0[0], n0[1], n0[2], u0, 0, c, tile);
      mv(A, B1[0], B1[1], B1[2], n1[0], n1[1], n1[2], u1, len * uvK, c, tile);
      mv(A, A1[0], A1[1], A1[2], n1[0], n1[1], n1[2], u1, 0, c, tile);
    }
  }
  /* uv-sphere (optionally squashed on Y) */
  function mSphere(A, cx, cy, cz, r, rings, segs, c, tile, squash, uvK) {
    uvK = uvK == null ? 0.4 : uvK;
    if (!squash) squash = 1;
    for (var i = 0; i < rings; i++) {
      var f0 = -PI / 2 + PI * i / rings, f1 = -PI / 2 + PI * (i + 1) / rings;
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
  /* dome (upper hemisphere with optional height scale) */
  function mDome(A, cx, cz, y0, r, h, rings, segs, c, tile, uvK) {
    uvK = uvK == null ? 0.4 : uvK;
    for (var i = 0; i < rings; i++) {
      var f0 = (PI / 2) * i / rings, f1 = (PI / 2) * (i + 1) / rings;
      var cf0 = Math.cos(f0), sf0 = Math.sin(f0), cf1 = Math.cos(f1), sf1 = Math.sin(f1);
      for (var s = 0; s < segs; s++) {
        var t0 = TP * s / segs, t1 = TP * (s + 1) / segs;
        var co0 = Math.cos(t0), si0 = Math.sin(t0), co1 = Math.cos(t1), si1 = Math.sin(t1);
        var P00 = [cx + r * cf0 * co0, y0 + h * sf0, cz + r * cf0 * si0, cf0 * co0, sf0, cf0 * si0];
        var P01 = [cx + r * cf0 * co1, y0 + h * sf0, cz + r * cf0 * si1, cf0 * co1, sf0, cf0 * si1];
        var P11 = [cx + r * cf1 * co1, y0 + h * sf1, cz + r * cf1 * si1, cf1 * co1, sf1, cf1 * si1];
        var P10 = [cx + r * cf1 * co0, y0 + h * sf1, cz + r * cf1 * si0, cf1 * co0, sf1, cf1 * si0];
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
  /* elliptical torus arc (low arch): horizontal radius Ru, vertical radius Rv */
  function mTorusE(A, ox, oy, oz, ux, uz, nx, nz, Ru, Rv, tube, th0, th1, segU, segV, c, tile, uvK) {
    uvK = uvK == null ? 0.3 : uvK;
    function base(th) { var ct = Math.cos(th), st = Math.sin(th); return [ox + ux * ct * Ru, oy + st * Rv, oz + uz * ct * Ru]; }
    function tang(th) { var ct = Math.cos(th), st = Math.sin(th); var tx = ux * (-st) * Ru, ty = ct * Rv, tz = uz * (-st) * Ru; var l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; return [tx / l, ty / l, tz / l]; }
    function pt(th, ph) {
      var b = base(th), t = tang(th);
      // normal in plane (perp to tangent, pointing outward/up), plus out-of-plane n
      var px = -uz, pz = ux; // in-plane normal perpendicular to u direction (horizontal); cross with t
      var n2x = (t[1] * pz - t[2] * 0) , n2y = (t[2] * 0 - t[0] * pz), n2z = (t[0] * 0 - t[1] * px);
      var nl = Math.sqrt(n2x * n2x + n2y * n2y + n2z * n2z) || 1; n2x /= nl; n2y /= nl; n2z /= nl;
      // choose outward direction (radially away from arc centre)
      var rx = b[0] - ox, ry = b[1] - oy, rz = b[2] - oz;
      if (n2x * rx + n2y * ry + n2z * rz < 0) { n2x = -n2x; n2y = -n2y; n2z = -n2z; }
      var cp = Math.cos(ph), sp = Math.sin(ph);
      var dx = n2x * cp + nx * sp, dy = n2y * cp + 0 * sp, dz = n2z * cp + nz * sp;
      return [b[0] + dx * tube, b[1] + dy * tube, b[2] + dz * tube, dx, dy, dz];
    }
    for (var i = 0; i < segU; i++) {
      var t0 = th0 + (th1 - th0) * i / segU, t1 = th0 + (th1 - th0) * (i + 1) / segU;
      for (var j = 0; j < segV; j++) {
        var p0 = j / segV * TP, p1 = (j + 1) / segV * TP;
        var A0 = pt(t0, p0), B0 = pt(t0, p1), C0 = pt(t1, p1), D0 = pt(t1, p0);
        var q = [A0, B0, C0, A0, C0, D0];
        for (var k = 0; k < 6; k++) {
          var p = q[k];
          mv(A, p[0], p[1], p[2], p[3], p[4], p[5], 0.37, 0.37, c, tile);
        }
      }
    }
  }
  /* axis-aligned box pushed into a raw vertex array */
  function hb(A, cx, cy, cz, sx, sy, sz, hex, em, tile, uv) {
    RA.Geo.pushBoxR(A, null, 0, 0, 0, cx, cy, cz, sx, sy, sz, cA(hex, em), tile || FLAT, uv || 0.5);
  }
  /* tiled floor rectangle (normal +y) */
  function floorRect(A, x0, z0, x1, z1, y, tile, hex, uvK) {
    var c = cA(hex);
    var P = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
    var U = P.map(function (p) { return wuv(p[0], p[2], uvK); });
    mQuad(A, P[0], P[1], P[2], P[3], c, tile, U);
  }

  /* ============================================================
     BUILDER HELPERS
     ============================================================ */
  function lamp(A, x, z, h, poleHex, globeHex, em, baseHex) {
    h = h || 3.2;
    mCyl(A, x, z, 0, 0.26, 0.28, 0.20, 10, cA(baseHex || '#cbd9e8'), 17, 0.5, true, false);
    mCyl(A, x, z, 0.26, h - 0.42, 0.09, 0.06, 8, cA(poleHex || '#b6c7da'), 17, 0.6, false, false);
    mCyl(A, x, z, h - 0.42, h - 0.26, 0.09, 0.30, 10, cA(baseHex || '#dde8f3'), 17, 0.5, true, false);
    mSphere(A, x, h, z, 0.30, 5, 9, cA(globeHex || '#fff3c4', em == null ? 2 : em), FLAT, 1);
    mRing(A, x, z, h - 0.27, 0.20, 0.31, 10, cA(globeHex || '#fff3c4', 1), FLAT, 0);
  }
  function column(A, x, z, r, h, hex, tile, capHex, em, y0) {
    y0 = y0 || 0;
    mCyl(A, x, z, y0, y0 + r * 0.5, r * 1.28, r * 1.12, 12, cA(mixHex(hex, '#000000', 0.12)), tile == null ? 17 : tile, 0.5, false, false);
    mCyl(A, x, z, y0 + r * 0.5, y0 + h - r * 0.7, r, r * 0.88, 12, cA(hex), tile == null ? 17 : tile, 0.5, false, false);
    mCyl(A, x, z, y0 + h - r * 0.7, y0 + h - r * 0.35, r * 0.88, r * 1.22, 12, cA(mixHex(hex, '#ffffff', 0.18)), tile == null ? 17 : tile, 0.5, true, false);
    if (capHex) {
      mCyl(A, x, z, y0 + h - r * 0.35, y0 + h - r * 0.1, r * 1.30, r * 1.30, 12, cA(capHex, em == null ? 1 : em), FLAT, 0.4, true, false);
    }
  }
  function buildRoundTree(A, x, z, s, seed, greens) {
    var rnd = mkRnd(seed * 13 + 7);
    var trunkH = 2.0 * s + rnd() * 0.5;
    var bark = cA('#c79a6b'), barkD = cA('#a87c52');
    mCyl(A, x, z, 0, 0.30 * s, 0.38 * s, 0.24 * s, 9, barkD, FLAT, 0.6, false, false);
    mCyl(A, x, z, 0.30 * s, trunkH * 0.62, 0.24 * s, 0.17 * s, 9, bark, FLAT, 0.6, false, false);
    mCyl(A, x, z, trunkH * 0.62, trunkH, 0.17 * s, 0.10 * s, 9, barkD, FLAT, 0.6, false, false);
    var gr = greens || ['#58cc70', '#43bd5e', '#74dc88', '#93e8a0'];
    for (var i = 0; i < 4; i++) {
      var ang = i / 4 * TP + rnd() * 0.7;
      var rr = (i === 0 ? 0 : 0.66 + rnd() * 0.32) * s;
      var cx = x + Math.cos(ang) * rr, cz = z + Math.sin(ang) * rr;
      var cy = trunkH + (0.45 + rnd() * 0.45) * s + (i === 0 ? 0.5 * s : 0);
      var rad = (i === 0 ? 1.12 : 0.70 + rnd() * 0.26) * s;
      mSphere(A, cx, cy, cz, rad, 4, 7, cA(gr[i % gr.length]), FLAT, 0.84, 0.5);
    }
  }
  /* v17.0 — layered blossom tree: root flare, rising branch arms with blossom nodes, puffed layered dome (no boxy crown) */
  function buildSakuraTree(A, x, z, s, seed) {
    var rnd = mkRnd((seed || 1) * 11 + 5);
    var trunkH = 2.3 * s + rnd() * 0.4;
    var bark = cA('#7a5330'), barkD = cA('#5f3f24');
    mCyl(A, x, z, 0, 0.32 * s, 0.52 * s, 0.30 * s, 10, barkD, FLAT, 0.6, false, false);
    mCyl(A, x, z, 0.32 * s, trunkH * 0.55, 0.30 * s, 0.20 * s, 10, bark, FLAT, 0.6, false, false);
    mCyl(A, x, z, trunkH * 0.55, trunkH, 0.20 * s, 0.11 * s, 10, barkD, FLAT, 0.6, false, false);
    mRing(A, x, z, 0.03 * s, 0.56 * s, 0.74 * s, 12, cA('#c9bfa6'), FLAT, 0);
    for (var b = 0; b < 4; b++) {
      var ba = b / 4 * TP + 0.55 + rnd() * 0.5;
      var bx1 = x + Math.cos(ba) * 0.94 * s, bz1 = z + Math.sin(ba) * 0.94 * s, by1 = trunkH + 0.62 * s + rnd() * 0.3 * s;
      mCylBetween(A, x + Math.cos(ba) * 0.16 * s, trunkH * 0.72, z + Math.sin(ba) * 0.16 * s, bx1, by1, bz1, 0.12 * s, 0.07 * s, 5, bark, FLAT, 0.6);
      mSphere(A, bx1, by1 + 0.12 * s, bz1, (0.50 + rnd() * 0.16) * s, 2, 5, cA(['#ffb7d5', '#ffd1e3', '#ffc2dc'][b % 3]), FLAT, 0.82, 0.5);
    }
    var cy0 = trunkH + 0.9 * s;
    var pinks = ['#ff8fb8', '#ff9ec4', '#ffb7d5', '#ffd1e3'];
    for (var i = 0; i < 5; i++) {
      var ang = i / 5 * TP + rnd() * 0.6, rr = (0.70 + rnd() * 0.26) * s;
      mSphere(A, x + Math.cos(ang) * rr, cy0 - 0.05 * s + rnd() * 0.3 * s, z + Math.sin(ang) * rr, (0.74 + rnd() * 0.16) * s, 2, 6, cA(pinks[i % 2]), FLAT, 0.86, 0.5);
    }
    for (var j = 0; j < 4; j++) {
      var a2 = j / 4 * TP + 0.35 + rnd() * 0.5, r2 = (0.34 + rnd() * 0.2) * s;
      mSphere(A, x + Math.cos(a2) * r2, cy0 + 0.52 * s + rnd() * 0.22 * s, z + Math.sin(a2) * r2, (0.68 + rnd() * 0.14) * s, 2, 6, cA(pinks[2 + (j % 2)]), FLAT, 0.88, 0.5);
    }
    mSphere(A, x, cy0 + 1.05 * s, z, 0.66 * s, 3, 7, cA('#ffe0ee'), FLAT, 0.9, 0.5);
    mSphere(A, x - 0.2 * s, cy0 + 1.28 * s, z + 0.15 * s, 0.22 * s, 2, 5, cA('#fff2f8', 1), FLAT, 1.0);
    for (var d = 0; d < 2; d++) {
      var da = d * 2.1 + rnd() * 0.8, dr = (1.02 + rnd() * 0.18) * s;
      mSphere(A, x + Math.cos(da) * dr, cy0 - 0.52 * s - rnd() * 0.18 * s, z + Math.sin(da) * dr, 0.30 * s, 2, 5, cA('#ffc2dc'), FLAT, 0.82, 0.6);
    }
  }
  function buildPineTree(A, x, z, s, leafHex, snow) {
    leafHex = leafHex || '#2f7d4f';
    var lc = cA(leafHex), lcD = cA(mixHex(leafHex, '#000000', 0.18)), lcL = cA(mixHex(leafHex, '#ffffff', 0.16));
    var snC = cA('#f6fcff');
    mCyl(A, x, z, 0, 1.5 * s, 0.32 * s, 0.22 * s, 8, cA('#6b4a2a'), FLAT, 0.7, false, false);
    var tiers = 4;
    for (var i = 0; i < tiers; i++) {
      var y0 = (1.1 + i * 1.05) * s, y1 = y0 + (2.0 - i * 0.18) * s;
      var rad = (1.55 - i * 0.31) * s;
      mCyl(A, x, z, y0, y1, rad, rad * 0.24, 10, i % 2 ? lcD : lc, FLAT, 0.55, false, false);
      if (snow) mCyl(A, x, z, y1 - 0.28 * s, y1 + 0.12 * s, rad * 0.34, 0.04, 9, snC, FLAT, 0.5, false, false);
      else if (i === tiers - 1) mCyl(A, x, z, y1, y1 + 0.5 * s, rad * 0.24, 0.02, 8, lcL, FLAT, 0.5, false, false);
    }
  }
  function buildPalmTree(A, x, z, s) {
    s = s || 1;
    var bark = cA('#c99a62'), barkD = cA('#a87c44');
    // gently curved trunk (3 leaning segments)
    var px = x, pz = z, py = 0, lean = 0.35 * s;
    for (var i = 0; i < 4; i++) {
      var nx = x + lean * (i + 1) * (i + 1) * 0.11, ny = py + 1.15 * s, r0 = (0.30 - i * 0.045) * s, r1 = (0.30 - (i + 1) * 0.045) * s;
      mCylBetween(A, px, py, pz, nx, ny, pz, r0, r1, 8, i % 2 ? barkD : bark, FLAT, 0.6);
      px = nx; py = ny;
    }
    var top = py, fr = cA('#2f9e55'), fr2 = cA('#49c172');
    for (var f = 0; f < 7; f++) {
      var a = f / 7 * TP + 0.3;
      var dx = Math.cos(a), dz = Math.sin(a);
      // drooping frond ribbon
      var segN = 5, prevL = null, prevR = null;
      for (var k = 0; k <= segN; k++) {
        var t = k / segN;
        var rr = t * 2.9 * s;
        var yy = top + Math.sin(t * PI) * 0.55 * s - t * t * 1.1 * s;
        var wd = (0.42 - Math.abs(t - 0.4) * 0.4) * s;
        var cx2 = px + dx * rr, cz2 = pz + dz * rr;
        var lx = cx2 - dz * wd, lz = cz2 + dx * wd, rx2 = cx2 + dz * wd, rz2 = cz2 - dx * wd;
        var L2 = [lx, yy, lz], R2 = [rx2, yy, rz2];
        if (prevL) mQuad(A, prevL, prevR, R2, L2, k % 2 ? fr : fr2, FLAT, null);
        prevL = L2; prevR = R2;
      }
    }
    mSphere(A, px, top - 0.05, pz, 0.34 * s, 4, 7, cA('#2a8b4a'), FLAT, 0.9, 0.6);
  }
  /* ---- v17.0 rounded cover-wall capsule: spherocylinder body + rounded knobs + optional luminous bands (collision box untouched) ---- */
  function capsuleWall(A, x, z, w, d, h, colHex, capColHex, tile, o) {
    o = o || {};
    var alongX = w >= d, len = alongX ? w : d, thick = alongX ? d : w;
    var r = Math.min(thick, h) * 0.5;
    var y0 = (o.y0 || 0) + h * 0.5;
    var half = Math.max(0, len * 0.5 - r);
    var x0 = alongX ? x - half : x, z0 = alongX ? z : z - half;
    var x1 = alongX ? x + half : x, z1 = alongX ? z : z + half;
    var bodyC = cA(colHex), segs = o.segs || 10;
    mCylBetween(A, x0, y0, z0, x1, y0, z1, r, r, segs, bodyC, tile == null ? FLAT : tile, 0.45);
    mSphere(A, x0, y0, z0, r, 3, segs, bodyC, tile == null ? FLAT : tile, 1.0, 0.45);
    mSphere(A, x1, y0, z1, r, 3, segs, bodyC, tile == null ? FLAT : tile, 1.0, 0.45);
    // luminous / decorative bands wrapped around the capsule
    if (o.bands && o.bands.length) {
      var nb = o.bands.length;
      for (var i = 0; i < nb; i++) {
        var f = (i + 0.5) / nb - 0.5, span = Math.max(0, len - r * 1.1);
        var bx2 = x + (alongX ? f * span : 0), bz2 = z + (alongX ? 0 : f * span);
        var bc = o.bands[i];
        if (!bc) continue;
        var bw = Math.min(0.26, span / nb * 0.34);
        mCylBetween(A, alongX ? bx2 - bw : bx2, y0, alongX ? bz2 : bz2 - bw, alongX ? bx2 + bw : bx2, y0, alongX ? bz2 : bz2 + bw, r * 1.035, r * 1.035, segs, cA(bc, 2), FLAT, 0.45);
      }
    }
    if (capColHex) {
      var cr = Math.max(0.085, r * 0.26), cy = y0 + r - cr * 0.25;
      var hx = alongX ? len * 0.5 - r * 0.75 : 0, hz = alongX ? 0 : len * 0.5 - r * 0.75;
      mCylBetween(A, x - hx, cy, z - hz, x + hx, cy, z + hz, cr, cr, 7, cA(capColHex, 1), FLAT, 0.45);
      mSphere(A, x - hx, cy, z - hz, cr * 1.5, 3, 6, cA(capColHex, 2), FLAT, 1.0);
      mSphere(A, x + hx, cy, z + hz, cr * 1.5, 3, 6, cA(capColHex, 2), FLAT, 1.0);
    }
  }
  /* v17.0 — gently up-swept round beam (kasagi / curved lintels) drawn from short cylinder links */
  function sweepBeam(A, cx, cz, ux, uz, y, halfLen, rise, tube, colHex, em, segs) {
    segs = segs || 6;
    var prev = null;
    for (var i = 0; i <= segs; i++) {
      var t = -1 + 2 * i / segs;
      var px = cx + ux * halfLen * t, pz = cz + uz * halfLen * t;
      var py = y + rise * Math.pow(Math.abs(t), 2.15);
      if (prev) mCylBetween(A, prev[0], prev[1], prev[2], px, py, pz, tube, tube, 7, cA(colHex, em), FLAT, 0.5);
      else mSphere(A, px, py, pz, tube * 1.12, 3, 6, cA(colHex, em), FLAT, 1);
      prev = [px, py, pz];
    }
    mSphere(A, prev[0], prev[1], prev[2], tube * 1.12, 3, 6, cA(colHex, em), FLAT, 1);
  }
  /* v17.0 — curved torii gate: tapered round pillars, round tie beam, sweeping red kasagi + ink cap */
  function toriiDeco(A, cx, cz, along, span, h, th, red, redD, ink) {
    var ux = along === 'x' ? 1 : 0, uz = along === 'x' ? 0 : 1, Ru = span * 0.5;
    [-1, 1].forEach(function (s) {
      var px = cx + ux * Ru * s, pz = cz + uz * Ru * s;
      mCyl(A, px, pz, 0, 0.52, th * 0.80, th * 0.68, 9, cA('#3a2a26'), FLAT, 0.5, true, false);
      mCyl(A, px, pz, 0.52, h - 0.22, th * 0.56, th * 0.45, 9, cA(red), 0, 0.5, false, false);
      mCyl(A, px, pz, h - 0.22, h + 0.06, th * 0.45, th * 0.62, 9, cA(redD), 0, 0.5, true, false);
      mRing(A, px, pz, 0.54, th * 0.55, th * 0.78, 9, cA(ink, 1), FLAT, 0);
    });
    // nuki (lower tie beam) with ink end knobs
    var yTie = h * 0.76, hl = span * 0.44;
    mCylBetween(A, cx - ux * hl, yTie, cz - uz * hl, cx + ux * hl, yTie, cz + uz * hl, th * 0.19, th * 0.19, 7, cA(red), 0, 0.5);
    mSphere(A, cx - ux * hl, yTie, cz - uz * hl, th * 0.25, 3, 6, cA(ink), FLAT, 1);
    mSphere(A, cx + ux * hl, yTie, cz + uz * hl, th * 0.25, 3, 6, cA(ink), FLAT, 1);
    // sweeping kasagi (red) + ink cap beam above it
    sweepBeam(A, cx, cz, ux, uz, h + 0.92, span * 0.5 + th * 0.95, 0.30, th * 0.32, redD, 0, 6);
    sweepBeam(A, cx, cz, ux, uz, h + 1.30, span * 0.5 + th * 1.16, 0.38, th * 0.17, ink, 1, 6);
    // small gold centre crest under the beams
    mSphere(A, cx, h + 0.70, cz, th * 0.22, 3, 7, cA('#ffd34d', 2), FLAT, 1);
  }
  /* v17.0 — curved stone lantern (toro): stacked round base, shaft, glowing fire-box, flared roof and finial */
  function stoneLantern(A, x, z) {
    mCyl(A, x, z, 0, 0.22, 0.56, 0.46, 8, cA('#a9a291'), FLAT, 0.5, true, false);
    mCyl(A, x, z, 0.22, 0.48, 0.30, 0.24, 8, cA('#8f897a'), FLAT, 0.5, false, false);
    mCyl(A, x, z, 0.48, 1.90, 0.20, 0.17, 8, cA('#bdb6a4'), FLAT, 0.5, false, false);
    mCyl(A, x, z, 1.72, 1.90, 0.24, 0.44, 8, cA('#bdb6a4'), FLAT, 0.5, true, false);
    mCyl(A, x, z, 1.94, 2.44, 0.34, 0.34, 8, cA('#ffe9b8', 2), FLAT, 0.5, false, false);
    mRing(A, x, z, 1.95, 0.30, 0.44, 8, cA('#bdb6a4'), FLAT, 0);
    mCyl(A, x, z, 2.44, 2.60, 0.62, 0.40, 8, cA('#8f897a'), FLAT, 0.5, false, false);
    mCyl(A, x, z, 2.60, 2.78, 0.40, 0.12, 8, cA('#8f897a'), FLAT, 0.5, true, false);
    mSphere(A, x, 2.84, z, 0.11, 2, 5, cA('#a9a291'), FLAT, 1);
    mRing(A, x, z, 2.46, 0.40, 0.50, 8, cA('#ffe9b8', 1), FLAT, 0);
  }
  /* decorative arch over a gate (elliptical torus + glowing tube) */
  function archDeco(A, cx, cz, along, span, h, th, colHex, tile, capHex) {
    var hw = th * 0.5, Ru = span * 0.5;
    var ux = along === 'x' ? 1 : 0, uz = along === 'x' ? 0 : 1;
    var nx = along === 'x' ? 0 : 1, nz = along === 'x' ? 1 : 0;
    var c = cA(colHex, 0), c2 = cA(mixHex(colHex, '#ffffff', 0.16), 0);
    // pillars (rounded)
    [-1, 1].forEach(function (s) {
      var px = cx + ux * Ru * s, pz = cz + uz * Ru * s;
      mCyl(A, px, pz, 0, 0.5, hw * 1.25, hw * 1.1, 10, cA(mixHex(colHex, '#000000', 0.12)), tile, 0.5, false, false);
      mCyl(A, px, pz, 0.5, h - 0.55, hw * 1.02, hw * 0.9, 10, c, tile, 0.5, false, false);
      mCyl(A, px, pz, h - 0.55, h, hw * 0.9, hw * 1.3, 10, c2, tile, 0.5, true, false);
    });
    // low elliptical arch (rises 0.6 above h, matching the collision lintel box)
    mTorusE(A, cx, h - 0.05, cz, ux, uz, nx, nz, Ru, 0.65, th * 0.42, 0, PI, 12, 6, c, tile, 0.35);
    if (capHex) mTorusE(A, cx, h + 0.02, cz, ux, uz, nx, nz, Ru, 0.74, th * 0.16, 0, PI, 12, 5, cA(capHex, 2), FLAT, 0.4);
  }

  /* ============================================================
     BACKDROPS (distant silhouettes outside the arena walls)
     ============================================================ */
  function cityRing(A, half, o) {
    var rnd = mkRnd(o.seed || 3);
    var n = o.n || 26, r0 = half + (o.d0 || 14), r1 = half + (o.d1 || 34);
    for (var i = 0; i < n; i++) {
      var a = i / n * TP + (rnd() - 0.5) * 0.06;
      var r = r0 + rnd() * (r1 - r0);
      var w = 5 + rnd() * (o.wMax || 7), h = (o.hMin || 14) + rnd() * ((o.hMax || 34) - (o.hMin || 14));
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      var col = o.cols[(i + (o.seed || 0)) % o.cols.length];
      var dark = cA(col, 0);
      // main tower: slightly tapered 4-sided prism (rotated 45°) + box body so silhouette reads as a building
      hb(A, x, h / 2 - 1.5, z, w, h, w, col, 0, FLAT, 0.25);
      if (o.roofs) {
        var rh = 1.8 + rnd() * 2.6;
        mCyl(A, x, z, h - 1.5, h - 1.5 + rh, w * 0.72, w * 0.08, 4, cA(mixHex(col, '#000000', 0.18)), FLAT, 0.2, false, false, 0, TP, PI / 4);
      }
      if (o.win) {
        var nw = 2 + Math.floor(rnd() * 3);
        for (var k = 0; k < nw; k++) {
          var wy = 1.5 + rnd() * (h - 4);
          var side = Math.floor(rnd() * 4), ox = 0, oz = 0;
          if (side === 0) { ox = 0; oz = -w / 2 - 0.08; } else if (side === 1) { ox = 0; oz = w / 2 + 0.08; }
          else if (side === 2) { ox = -w / 2 - 0.08; oz = 0; } else { ox = w / 2 + 0.08; oz = 0; }
          var sx = side < 2 ? w * 0.42 : 0.14, sz = side < 2 ? 0.14 : w * 0.42;
          // simple glowing window slab
          if (side < 2) hb(A, x + ox, wy, z + oz, sx, 0.55, 0.1, o.win, o.winEm == null ? 1 : o.winEm, FLAT, 0.3);
          else hb(A, x + ox, wy, z + oz, 0.1, 0.55, sz, o.win, o.winEm == null ? 1 : o.winEm, FLAT, 0.3);
        }
      }
      if (o.spire) {
        mCyl(A, x, z, h - 1.5, h - 1.5 + 4 + rnd() * 3, 0.22, 0.03, 6, dark, FLAT, 0.4, false, false);
        mSphere(A, x, h - 1.5 + 4.2, z, 0.28, 3, 6, cA(o.spire, 2), FLAT, 1);
      }
    }
  }
  function mountainRing(A, half, o) {
    var rnd = mkRnd(o.seed || 11);
    var n = o.n || 20, r0 = half + (o.d0 || 26), r1 = half + (o.d1 || 64);
    for (var i = 0; i < n; i++) {
      var a = i / n * TP + (rnd() - 0.5) * 0.12;
      var r = r0 + rnd() * (r1 - r0);
      var rad = (o.rMin || 14) + rnd() * ((o.rMax || 26) - (o.rMin || 14));
      var h = (o.hMin || 18) + rnd() * ((o.hMax || 42) - (o.hMin || 18));
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      var col = o.cols[(i + (o.seed || 0)) % o.cols.length];
      mCyl(A, x, z, -2, h, rad, rad * 0.04, 9, cA(col), FLAT, 0.12, false, false);
      if (o.snow) {
        mCyl(A, x, z, h * 0.66, h * 0.84, rad * 0.30, rad * 0.18, 9, cA(o.snow), FLAT, 0.14, false, false);
      }
    }
  }
  function cloudRing(A, half, o) {
    var rnd = mkRnd(o.seed || 5);
    var n = o.n || 14, r0 = half + (o.d0 || 10), r1 = half + (o.d1 || 40);
    for (var i = 0; i < n; i++) {
      var a = i / n * TP + rnd() * 0.2;
      var r = r0 + rnd() * (r1 - r0);
      var cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = (o.yMin || 8) + rnd() * ((o.yMax || 20) - (o.yMin || 8));
      var base = (o.r || 5) * (0.7 + rnd() * 0.7);
      var cc = cA(o.col || '#ffffff', 0);
      for (var k = 0; k < 5; k++) {
        var ox = (rnd() - 0.5) * base * 2.2, oz = (rnd() - 0.5) * base * 1.2, oy = (rnd() - 0.5) * base * 0.5;
        mSphere(A, cx + ox, cy + oy, cz + oz, base * (0.55 + rnd() * 0.5), 4, 6, cc, FLAT, 0.6, 0.2);
      }
    }
  }
  function hillRing(A, half, o) {
    var rnd = mkRnd(o.seed || 7);
    var n = o.n || 16, r0 = half + (o.d0 || 18), r1 = half + (o.d1 || 44);
    for (var i = 0; i < n; i++) {
      var a = i / n * TP + rnd() * 0.15;
      var r = r0 + rnd() * (r1 - r0);
      var cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      var rr = (o.rMin || 12) + rnd() * ((o.rMax || 22) - (o.rMin || 12));
      var hh = (o.hMin || 4) + rnd() * ((o.hMax || 10) - (o.hMin || 4));
      var col = o.cols ? o.cols[i % o.cols.length] : (o.col || '#7fd07a');
      mSphere(A, cx, (o.y || -hh * 0.35), cz, rr, 5, 10, cA(col), FLAT, hh / rr, 0.16);
    }
  }
  function forestRing(A, half, o) {
    var rnd = mkRnd(o.seed || 9);
    var n = o.n || 30, r0 = half + (o.d0 || 8), r1 = half + (o.d1 || 30);
    for (var i = 0; i < n; i++) {
      var a = i / n * TP + rnd() * 0.12;
      var r = r0 + rnd() * (r1 - r0);
      var cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      var s = (o.s || 2.4) * (0.7 + rnd() * 0.8);
      var col = o.cols[(i + 1) % o.cols.length];
      var cy = (o.y || 0) + s * 1.9;
      mSphere(A, cx, cy, cz, s * 1.15, 4, 7, cA(col), FLAT, 0.9, 0.25);
      mSphere(A, cx + s * 0.7, cy - s * 0.5, cz + s * 0.3, s * 0.7, 4, 6, cA(mixHex(col, '#ffffff', 0.1)), FLAT, 0.9, 0.25);
    }
  }

  /* ============================================================
     GENERIC STRUCTURE DECORATION
     ============================================================ */
  function wallDeco(A, map, cfg) {
    var half = map.half, H = map.height || 8;
    var wc = cfg.wallCol || '#cfd8e4', cc = cfg.capCol || wc;
    var step = cfg.step || 9;
    var inner = half - 0.9;
    var r = cfg.pilR || 0.42;
    var pilC = cA(cfg.pilCol || mixHex(wc, '#ffffff', 0.22));
    var capC = cA(cc);
    // pilasters on each wall + round capital ring near the top
    var pos = [];
    for (var d = -half + step * 0.5; d <= half - step * 0.5 + 0.01; d += step) pos.push(d);
    pos.forEach(function (d) {
      [[inner, d, 0], [-inner, d, 0], [d, inner, 1], [d, -inner, 1]].forEach(function (p) {
        mCyl(A, p[0], p[1], 0, H - 0.5, r, r * 0.86, 8, pilC, FLAT, 0.45, false, false);
        mCyl(A, p[0], p[1], H - 0.5, H - 0.18, r * 0.86, r * 1.35, 8, capC, FLAT, 0.45, true, false);
      });
    });
    // cornice pipes along the top inner edge (rounded trim line)
    var cy = H - 0.32;
    mCylBetween(A, -inner, cy, -inner, inner, cy, -inner, 0.17, 0.17, 7, capC, FLAT, 0.5);
    mCylBetween(A, -inner, cy, inner, inner, cy, inner, 0.17, 0.17, 7, capC, FLAT, 0.5);
    mCylBetween(A, -inner, cy, -inner, -inner, cy, inner, 0.17, 0.17, 7, capC, FLAT, 0.5);
    mCylBetween(A, inner, cy, -inner, inner, cy, inner, 0.17, 0.17, 7, capC, FLAT, 0.5);
    // base skirting
    var by = 0.28;
    mCylBetween(A, -inner, by, -inner, inner, by, -inner, 0.22, 0.22, 7, capC, FLAT, 0.5);
    mCylBetween(A, -inner, by, inner, inner, by, inner, 0.22, 0.22, 7, capC, FLAT, 0.5);
    mCylBetween(A, -inner, by, -inner, -inner, by, inner, 0.22, 0.22, 7, capC, FLAT, 0.5);
    mCylBetween(A, inner, by, -inner, inner, by, inner, 0.22, 0.22, 7, capC, FLAT, 0.5);
    // optional corner rotundas
    if (cfg.rotunda) {
      var ro = cfg.rotunda, cr = ro.r || 2.2, ch = ro.h || (H + 1.8), off = half - (ro.inset || 1.9);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
        var x = s[0] * off, z = s[1] * off;
        mCyl(A, x, z, 0, 0.5, cr * 1.14, cr * 1.05, 14, cA(mixHex(ro.col || wc, '#000000', 0.12)), FLAT, 0.3, false, false);
        mCyl(A, x, z, 0.5, ch, cr, cr * 0.94, 14, cA(ro.col || wc), FLAT, 0.3, false, false);
        mCyl(A, x, z, ch, ch + 0.42, cr * 1.1, cr * 1.1, 14, cA(ro.trim || cc), FLAT, 0.4, true, false);
        if (ro.roof) {
          mCyl(A, x, z, ch + 0.42, ch + 0.42 + (ro.roofH || 4.2), cr * 1.02, 0.05, 12, cA(ro.roof), FLAT, 0.35, false, false);
          mSphere(A, x, ch + 0.42 + (ro.roofH || 4.2) + 0.25, z, 0.36, 3, 7, cA(ro.glow || '#ffd34d', 2), FLAT, 1);
        } else {
          mDome(A, x, z, ch + 0.42, cr * 1.02, cr * 0.72, 3, 12, cA(ro.trim || cc), FLAT, 0.4);
          mSphere(A, x, ch + 0.42 + cr * 0.72 + 0.2, z, 0.3, 3, 7, cA(ro.glow || '#ffd34d', 2), FLAT, 1);
        }
      });
    }
  }


  /* ---- v11.0 extra curved feature builders (barrel · lollipop · cupcake · ship mast) ---- */
  function buildBarrel(A, x, z, r, h) {
    var wood = cA('#a8703c'), woodD = cA('#8a5a30'), band = cA('#d4a24a');
    mCyl(A, x, z, 0, h * 0.16, r * 0.84, r * 0.98, 12, woodD, FLAT, 0.6, false, true);
    mCyl(A, x, z, h * 0.16, h * 0.5, r * 0.98, r * 1.08, 12, wood, FLAT, 0.6, false, false);
    mCyl(A, x, z, h * 0.5, h * 0.84, r * 1.08, r * 0.98, 12, wood, FLAT, 0.6, false, false);
    mCyl(A, x, z, h * 0.84, h, r * 0.98, r * 0.82, 12, woodD, FLAT, 0.6, true, false);
    [0.16, 0.5, 0.84].forEach(function (f) {
      mCyl(A, x, z, h * f - 0.05, h * f + 0.05, r * 1.13, r * 1.13, 12, band, FLAT, 0.5, false, false);
    });
    mCyl(A, x, z, h, h + 0.06, r * 0.66, r * 0.62, 12, woodD, FLAT, 0.6, true, false);
  }
  function buildLolli(A, x, z, sc, colHex) {
    var r = 1.25 * sc, cy = 2.5 * sc + 1.15 * sc;
    // candy stick
    mCyl(A, x, z, 0, cy, 0.11 * sc, 0.10 * sc, 8, cA('#fff6fb'), FLAT, 0.6, false, false);
    // round candy head + swirl rings + glossy highlight
    mSphere(A, x, cy, z, r, 5, 12, cA(colHex), FLAT, 1.0, 0.4);
    mTorus(A, x, cy, z, 1, 0, 0, 1, r * 0.70, 0.10 * sc, 0, TP, 16, 5, cA('#ffffff', 1), FLAT, 0.4);
    mTorus(A, x, cy, z, 1, 0, 0, 1, r * 0.40, 0.09 * sc, 0, TP, 14, 5, cA('#ffffff', 1), FLAT, 0.4);
    mTorus(A, x, cy, z + 0.01, 1, 0, 0, 1, r * 0.94, 0.07 * sc, 0, TP, 18, 4, cA(mixHex(colHex, '#ffffff', 0.5), 1), FLAT, 0.4);
    mSphere(A, x - r * 0.35, cy + r * 0.45, z + r * 0.55, r * 0.22, 3, 6, cA('#ffffff', 2), FLAT, 1.0);
    // base candy ring
    mRing(A, x, z, 0.035, 0.35 * sc, 0.55 * sc, 12, cA(colHex, 1), FLAT, 0);
  }
  function buildCupcake(A, x, z, colHex) {
    var wrap = cA('#a8703c'), wrapD = cA('#8a5a30');
    mCyl(A, x, z, 0, 0.35, 2.05, 2.15, 16, wrapD, FLAT, 0.5, false, true);
    mCyl(A, x, z, 0.35, 2.7, 2.15, 2.65, 16, wrap, FLAT, 0.5, false, false);
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * TP;
      mCylBetween(A, x + Math.cos(a) * 2.2, 0.35, z + Math.sin(a) * 2.2, x + Math.cos(a) * 2.66, 2.7, z + Math.sin(a) * 2.66, 0.05, 0.05, 5, cA('#6b4428'), FLAT, 0.5);
    }
    // frosting swirl (stacked domes) + cherry
    mDome(A, x, z, 2.7, 2.75, 1.5, 4, 16, cA(colHex), FLAT, 0.42);
    mDome(A, x, z, 3.55, 1.85, 1.15, 4, 14, cA(mixHex(colHex, '#ffffff', 0.3)), FLAT, 0.42);
    mDome(A, x, z, 4.4, 1.0, 0.75, 3, 12, cA(mixHex(colHex, '#ffffff', 0.55)), FLAT, 0.42);
    mSphere(A, x, 5.45, z, 0.46, 4, 9, cA('#ff3b5c', 1), FLAT, 1.0);
    mCylBetween(A, x, 5.8, z, x + 0.15, 6.25, z, 0.05, 0.03, 5, cA('#2f7d3f'), FLAT, 0.5);
    // sprinkles
    for (var k = 0; k < 10; k++) {
      var sa = k * 1.7 + 0.4, sr = 1.1 + (k % 3) * 0.45, sy = 3.15 + (k % 3) * 0.5;
      mSphere(A, x + Math.cos(sa) * sr, sy, z + Math.sin(sa) * sr, 0.11, 2, 5, cA(['#ffe066', '#ff5c8a', '#8fd6ff', '#b6ff8a'][k % 4], 1), FLAT, 1);
    }
  }
  function buildSail(A, cx, cz, halfW, y0, h, colHex) {
    var nx2 = 6, ny2 = 5, col = cA(colHex || '#f4f8fb');
    var grid = [];
    for (var iy = 0; iy <= ny2; iy++) {
      grid.push([]);
      var v = iy / ny2;
      for (var iz = 0; iz <= nx2; iz++) {
        var u = iz / nx2;
        var bulge = Math.sin(u * PI) * 0.95 + 0.25 * Math.sin(v * PI);
        grid[iy].push([cx + bulge, y0 + v * h, cz - halfW + u * halfW * 2]);
      }
    }
    for (var y2 = 0; y2 < ny2; y2++) for (var z2 = 0; z2 < nx2; z2++) {
      mQuad(A, grid[y2][z2], grid[y2][z2 + 1], grid[y2 + 1][z2 + 1], grid[y2 + 1][z2], (y2 + z2) % 2 ? col : cA(mixHex(colHex || '#f4f8fb', '#dfe9f2', 0.5)), FLAT, null);
    }
  }
  function buildMast(A, f) {
    var h = f.h, sc = f.s || 1, mz = f.z;
    var wood = cA('#8a5a30'), woodD = cA('#6b4424'), gold = cA('#d4a24a');
    mCyl(A, f.x, mz, 0, h * 0.5, 0.62 * sc, 0.5 * sc, 12, woodD, FLAT, 0.5, false, true);
    mCyl(A, f.x, mz, h * 0.5, h, 0.5 * sc, 0.32 * sc, 12, wood, FLAT, 0.5, false, false);
    [0.25, 0.5, 0.75].forEach(function (fr) { mCyl(A, f.x, mz, h * fr - 0.09, h * fr + 0.09, 0.64 * sc * (1 - fr * 0.3), 0.64 * sc * (1 - fr * 0.3), 12, gold, FLAT, 0.5, false, false); });
    // yard arms
    [0.42, 0.62].forEach(function (fr) { mCylBetween(A, f.x, h * fr + 0.2, mz - 3.9 * sc, f.x, h * fr + 0.2, mz + 3.9 * sc, 0.14, 0.12, 8, woodD, FLAT, 0.5); });
    // billowing white sails (main + top)
    buildSail(A, f.x, mz, 3.7 * sc, h * 0.42 - 0.15, 5.15, '#f4f8fb');
    buildSail(A, f.x - 0.15, mz, 2.2 * sc, h * 0.62 - 0.1, 3.0, '#e6eff8');
    // crow's nest
    mCyl(A, f.x, mz, h * 0.74, h * 0.76, 1.15 * sc, 1.15 * sc, 14, wood, FLAT, 0.5, true, false);
    mRing(A, f.x, mz, h * 0.76 + 0.5, 1.0 * sc, 1.12 * sc, 14, gold, FLAT, 0);
    for (var i = 0; i < 8; i++) { var a = i / 8 * TP; mCyl(A, f.x + Math.cos(a) * 1.05 * sc, mz + Math.sin(a) * 1.05 * sc, h * 0.76, h * 0.76 + 0.55, 0.07, 0.05, 6, woodD, FLAT, 0.5, false, false); }
    // pennant
    mSphere(A, f.x, h + 0.22, mz, 0.30, 4, 8, cA('#ffd34d', 2), FLAT, 1.0);
  }

  /* ---- map.boxes feature replay (helpers in maps.js registered these) ---- */
  function featDeco(A, map, cfg, skipFn) {
    var F = map.boxes && map.boxes.__feat;
    if (!F) return;
    var treeSeed = 1;
    for (var i = 0; i < F.length; i++) {
      var f = F[i];
      if (skipFn && skipFn(f)) continue;
      if (f.t === 'pine') {
        buildPineTree(A, f.x, f.z, f.s, f.leaf || (cfg.treeLeaf || '#2f7d4f'), f.snow);
      } else if (f.t === 'palm') {
        buildPalmTree(A, f.x, f.z, f.s);
      } else if (f.t === 'sakura') {
        buildSakuraTree(A, f.x, f.z, f.s, i + 3);
      } else if (f.t === 'slantern') {
        var sx = f.x, sz = f.z, sl = cA('#bdb6a4'), sd = cA('#9a9382');
        mCyl(A, sx, sz, 0, 0.36, 0.62, 0.54, 10, sd, FLAT, 0.5, true, false);
        mCyl(A, sx, sz, 0.36, 1.95, 0.22, 0.18, 8, sl, FLAT, 0.5, false, false);
        mCyl(A, sx, sz, 1.95, 2.05, 0.22, 0.52, 10, sl, FLAT, 0.5, true, false);
        mSphere(A, sx, 2.28, sz, 0.34, 4, 8, cA('#ffe9b8', 2), FLAT, 1.0);
        mCyl(A, sx, sz, 2.52, 2.66, 0.62, 0.30, 10, sd, FLAT, 0.5, true, false);
        mSphere(A, sx, 2.72, sz, 0.14, 3, 6, sd, FLAT, 1.0);
      } else if (f.t === 'arch') {
        archDeco(A, f.cx, f.cz, f.along, f.span, f.h, f.th, f.col, f.tile, f.capCol);
      } else if (f.t === 'ring') {
        if (f.h <= 0.2) {
          // flat ground ring
          mRing(A, f.cx, f.cz, f.h + 0.015, f.r - f.w * 0.5, f.r + f.w * 0.5, Math.max(24, f.n * 2), cA(f.col), f.tile || FLAT, 0.3);
        } else {
          for (var k = 0; k < f.n; k++) {
            var a = (f.a0 || 0) + k / f.n * TP;
            var px = f.cx + Math.cos(a) * f.r, pz = f.cz + Math.sin(a) * f.r;
            column(A, px, pz, f.w * 0.44, f.h, f.col, f.tile, f.capCol, 1);
          }
        }
      } else if (f.t === 'barrel') {
        hideBox(map, f.x, f.z, f.w, f.d, f.h, 0);
        buildBarrel(A, f.x, f.z, f.w * 0.5, f.h);
      } else if (f.t === 'lolli') {
        hideBox(map, f.x, f.z, 0.7, 0.7, 2.4 * f.s, 0);
        hideBox(map, f.x, f.z, 2.3 * f.s, 0.5, 2.3 * f.s, 2.5 * f.s);
        buildLolli(A, f.x, f.z, f.s, f.col || '#ff5c8a');
      } else if (f.t === 'cupcake') {
        hideBox(map, f.x, f.z, 4.6, 4.6, 4.6, 0);
        hideBox(map, f.x, f.z, 5.0, 5.0, 0.3, 4.6);
        buildCupcake(A, f.x, f.z, f.col || '#ffb2d2');
      } else if (f.t === 'mast') {
        hideBox(map, f.x, f.z, 1.25 * f.s, 1.25 * f.s, f.h, 0);
        hideBox(map, f.x, f.z, 0.34, 7.4 * f.s, 5.2, f.h * 0.42);
        hideBox(map, f.x, f.z, 0.30, 4.4 * f.s, 3.1, f.h * 0.62);
        buildMast(A, f);
      } else if (f.t === 'pad') {
        var pc = f.color || '#4fd8ff';
        mCyl(A, f.x, f.z, 0, 0.14, 1.34, 1.30, 16, cA('#3a4763'), 17, 0.5, true, false);
        mRing(A, f.x, f.z, 0.155, 0.92, 1.20, 16, cA(pc, 1), FLAT, 0);
        mRing(A, f.x, f.z, 0.16, 1.22, 1.34, 16, cA('#e8f2ff'), FLAT, 0);
        mDisc(A, f.x, f.z, 0.165, 0.42, 12, cA(mixHex(pc, '#ffffff', 0.35), 1), FLAT, 0);
      }
    }
  }

  /* ---- helpers to convert boxy collision boxes into rounded visuals ---- */
  function hideBox(map, x, z, w, d, h, y) {
    var bs = map.boxes, tol = 0.08, out = [];
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (b.dv) continue;
      if (Math.abs(b.x - x) > tol || Math.abs(b.z - z) > tol) continue;
      if (w != null && Math.abs(b.w - w) > 0.25) continue;
      if (d != null && Math.abs(b.d - d) > 0.25) continue;
      if (h != null && Math.abs(b.h - h) > 0.25) continue;
      if (y != null && Math.abs((b.y || 0) - y) > 0.25) continue;
      b.dv = 1; out.push(b);
    }
    return out;
  }
  function cylFromBox(A, b, o) {
    o = o || {};
    if (!b) return;
    b.dv = 1;
    var r = o.r != null ? o.r : Math.min(b.w, b.d) * 0.5;
    var r1 = o.r1 != null ? o.r1 : r;
    mCyl(A, b.x + (o.dx || 0), b.z + (o.dz || 0), (b.y || 0) + (o.y0 || 0), (b.y || 0) + b.h + (o.dy || 0), r, r1, o.segs || 12,
      cA(o.hex || b.color), o.tile != null ? o.tile : (b.tile || FLAT), o.uv || 0.45, o.capTop !== false, !!o.capBot, 0, TP, o.rot || 0);
  }

  /* ============================================================
     MAP CONFIG (floor overlay + generic wall/backdrop params)
     ============================================================ */
  var CONF = {
    arena: { floor: ['#33405a', 16, 0.30], wallCol: '#2b3546', capCol: '#141b28', step: 9,
      rotunda: { r: 2.4, h: 11.5, col: '#3c4a62', trim: '#7fb4ff', roof: '#3f7bd6', roofH: 4.5, glow: '#ffd34d', inset: 2.2 } },
    crossroads: { floor: ['#a9b8cb', 12, 0.30], wallCol: '#6a7890', capCol: '#3a475e', step: 10, pilCol: '#8a9ab4' },
    starship: { floor: ['#dbe7f8', 8, 0.42], wallCol: '#c9daee', capCol: '#39e6ff', step: 9.4, pilCol: '#e8f2fd' },
    warehouse: { floor: ['#d9c7a2', 1, 0.45], wallCol: '#c9b48c', capCol: '#8f7a55', step: 9, pilCol: '#a8946c' },
    rooftop: { floor: ['#8a98b8', 9, 0.42], wallCol: '#59688c', capCol: '#3f4c6b', step: 9.5, pilCol: '#7385ac' },
    desert: { floor: ['#e8cf95', 11, 0.30], wallCol: '#d2a862', capCol: '#a87f42', step: 9.4, pilCol: '#edc988',
      rotunda: { r: 2.5, h: 11, col: '#d9b06a', trim: '#ffd34d', roof: '#c49a55', roofH: 4.4, glow: '#ffe066', inset: 2.3 } },
    snow: { floor: ['#f2faff', 11, 0.30], wallCol: '#bfe3ff', capCol: '#e8f6ff', step: 9.4, pilCol: '#d9f0ff',
      rotunda: { r: 2.3, h: 10.5, col: '#d6ecff', trim: '#7fd2f2', roof: '#8fd2f2', roofH: 4.2, glow: '#ffffff', inset: 2.1 } },
    lava: { floor: ['#34283d', 12, 0.42], wallCol: '#472c3c', capCol: '#1d1522', step: 9.4, pilCol: '#5c374b' },
    playground: { floor: ['#e8f3fb', 11, 0.32], wallCol: '#bfe6ff', capCol: '#5bb8ff', step: 9, pilCol: '#e3f3ff',
      rotunda: { r: 1.9, h: 9, col: '#ffd34d', trim: '#ff8a5c', roof: '#ff5a5a', roofH: 3.2, glow: '#fff3b0', inset: 1.9 } },
    castle: { floor: ['#9aa3ad', 12, 0.36], wallCol: '#8a929b', capCol: '#5f6771', step: 9.4, pilCol: '#a3abb5' },
    station: { floor: ['#cfd8e2', 16, 0.32], wallCol: '#cfd8e3', capCol: '#1f5fd0', step: 9.4, pilCol: '#e8eef5' },
    dock: { floor: ['#2fa9c6', 11, 0.28], wallCol: '#9fb2c4', capCol: '#6b7c8f', step: 10, pilCol: '#c2d2e0' },
    stadium: { floor: ['#c4e6b0', 18, 0.34], wallCol: '#c9d4e0', capCol: '#4a5a70', step: 10, pilCol: '#e3ebf4' },
    library: { floor: ['#a06a38', 2, 0.42], wallCol: '#e8d8bc', capCol: '#4f2f1a', step: 8.8, pilCol: '#f2e4c8' },
    factory: { floor: ['#8a95a3', 1, 0.5], wallCol: '#6d7a8a', capCol: '#39424e', step: 9.4, pilCol: '#8794a4' },
    temple: { floor: ['#93a07a', 12, 0.42], wallCol: '#7d8b63', capCol: '#5d6849', step: 9.4, pilCol: '#94a27a' },
    arcade: { floor: ['#3a2a70', 7, 0.34], wallCol: '#3a2868', capCol: '#39e6ff', step: 9, pilCol: '#4c3689' },
    canyon: { floor: ['#e0a36a', 11, 0.28], wallCol: '#9a4730', capCol: '#6e3020', step: 10, pilCol: '#b85c3a' },
    mall: { floor: ['#f6f2ea', 16, 0.34], wallCol: '#d9e8f5', capCol: '#ff6fb5', step: 10, pilCol: '#eef3f9' },
    dojo: { floor: ['#d9c589', 11, 0.32], wallCol: '#f5efe0', capCol: '#6d4a2a', step: 9, pilCol: '#8a5f37' },
    orbital: { floor: ['#dbe8f8', 14, 0.42], wallCol: '#dbe8f7', capCol: '#39e6ff', step: 10, pilCol: '#eef5fd' },
    skycastle: { wallCol: '#e8f0fb', capCol: '#ffd34d', step: 0 },
    sakura: { floor: ['#e9e2cf', 12, 0.34], wallCol: '#b98a5e', capCol: '#5a3a26', step: 9.4, pilCol: '#d9b48a' },
    neoncity: { floor: ['#5568b0', 17, 0.36], wallCol: '#1c2444', capCol: '#ff3bd4', step: 8.9, pilCol: '#2f3d72' },
    pirateship: { floor: ['#c08a54', 2, 0.42], wallCol: '#7a4f30', capCol: '#d4a24a', step: 9.4, pilCol: '#9a6a40' },
    space: { floor: ['#3d4d78', 14, 0.38], wallCol: '#c4d4e8', capCol: '#39e6ff', step: 9.4, pilCol: '#dbe8f8',
      rotunda: { r: 2.2, h: 11.5, col: '#dfe9f8', trim: '#39e6ff', roof: '#39e6ff', roofH: 3.8, glow: '#9ff6ff', inset: 2.2 } },
    candy: { floor: ['#ffe2ef', 16, 0.34], wallCol: '#bff2e0', capCol: '#ff9ec4', step: 9, pilCol: '#d9f7ec',
      rotunda: { r: 2.0, h: 9.5, col: '#ffd9ea', trim: '#ffe066', roof: '#ff9ec4', roofH: 3.4, glow: '#ffffff', inset: 2.0 } },
    ancient: { floor: ['#98a482', 12, 0.36], wallCol: '#6f7f5e', capCol: '#4f5c40', step: 9.8, pilCol: '#8a9a78' },
    glacier: { floor: ['#c4ecfb', 12, 0.3], wallCol: '#1b4c74', capCol: '#e8f8ff', step: 9.4, pilCol: '#2a6e9e' },
    cyberdojo: { floor: ['#241a4a', 17, 0.34], wallCol: '#160f33', capCol: '#e2263c', step: 8.9, pilCol: '#2a1d5e' },
    training: { floor: ['#e9eef4', 7, 0.42], wallCol: '#dbe3ed', capCol: '#9fb4cc', step: 8, pilCol: '#eef3f9' }
  };
  RA.MapDeco = { CONF: CONF };

/* ============================================================
   PER-MAP TRANSFORMS — turn boxy silhouettes into curved landmarks.
   ============================================================ */
function trArena(A, map, o) {
  // central championship tower → white shaft + glowing ring bands + glass orb
  var bt = hideBox(map, 0, 0, 3.2, 3.2, 5.2, 1.1)[0];
  if (bt) {
    bt.dv = 1;
    mCyl(A, 0, 0, 1.1, 3.6, 1.7, 1.58, 14, cA('#4d5b74'), 0, 0.45, false, false);
    mCyl(A, 0, 0, 3.6, 4.25, 1.58, 1.52, 14, cA('#414e65'), 1, 0.45, false, false);
    mCyl(A, 0, 0, 4.25, 4.62, 1.52, 1.86, 14, cA('#57657e'), 1, 0.45, true, false);
    mRing(A, 0, 0, 4.66, 1.30, 1.56, 16, cA('#3d8bff', 2), FLAT, 0);
    mRing(A, 0, 0, 5.04, 1.30, 1.56, 16, cA('#ff4d5c', 2), FLAT, 0);
    mCyl(A, 0, 0, 6.3, 6.9, 0.9, 0.78, 14, cA('#e9f9ff', 1), FLAT, 0.5, true, false);
    mSphere(A, 0, 7.35, 0, 0.55, 4, 10, cA('#ffffff', 1), FLAT, 1.0);
    mCyl(A, 0, 0, 7.85, 8.55, 0.4, 0.12, 8, cA('#ffd34d', 2), FLAT, 0.6, false, false);
    mSphere(A, 0, 8.7, 0, 0.3, 4, 8, cA('#fff6c8', 2), FLAT, 1);
  }
  // 4 floodlight masts → tapered pylons + glowing lamp bar + curved halo ring
  [[-29, -29], [29, -29], [-29, 29], [29, 29]].forEach(function (c0) {
    var b = hideBox(map, c0[0], c0[1], 1.5, 1.5, 13, 0)[0];
    if (!b) return;
    b.dv = 1;
    mCyl(A, c0[0], c0[1], 0, 0.6, 1.15, 0.9, 10, cA('#34404f'), 1, 0.5, true, false);
    mCyl(A, c0[0], c0[1], 0.6, 11.6, 0.9, 0.55, 10, cA('#42506a'), 1, 0.5, false, false);
    mCyl(A, c0[0], c0[1], 11.6, 12.7, 0.55, 1.05, 10, cA('#57678a'), 1, 0.5, true, false);
    mCylBetween(A, c0[0] - 1.7, 13.0, c0[1], c0[0] + 1.7, 13.0, c0[1], 0.36, 0.30, 8, cA('#fdf6d8', 1), FLAT, 0.5);
    mCylBetween(A, c0[0], 13.0, c0[1] - 1.7, c0[0], 13.0, c0[1] + 1.7, 0.36, 0.30, 8, cA('#fdf6d8', 1), FLAT, 0.5);
    mRing(A, c0[0], c0[1], 14.05, 1.5, 2.15, 18, cA('#7fb4ff', 1), FLAT, 0);
    mCyl(A, c0[0], c0[1], 12.7, 13.75, 0.18, 0.14, 8, cA('#34404f'), 1, 0.5, false, false);
  });
  // corner stadium grandstand blocks → curved bowl sectors
  for (var side = 0; side < 2; side++) {
    var sx = side === 0 ? -1 : 1;
    var base = side === 0 ? '#35486b' : '#6b3a45', seat = side === 0 ? '#2b62b0' : '#a23442'; // v22.0 — matte deep team seating (no glowing slab next to spawn)
    [-27.5, -13, 0, 13, 27.5].forEach(function (z) {
      var b0 = hideBox(map, sx * 31.2, z, 3.2, 11.6, 1.5, 0)[0];
      if (!b0) return;
      b0.dv = 1;
      var z1 = z - 5.8, z2 = z + 5.8;
      mQuad(A, [sx * 29.7, 0, z1], [sx * 29.7, 0, z2], [sx * 30.7, 1.5, z2], [sx * 30.7, 1.5, z1], cA(base), 11, null);
      mQuad(A, [sx * 30.7, 1.5, z1], [sx * 30.7, 1.5, z2], [sx * 31.4, 2.8, z2], [sx * 31.4, 2.8, z1], cA(seat, 0), FLAT, null); // v22.0 — matte team seating (no glowing slab next to spawn)
      mQuad(A, [sx * 31.4, 2.8, z1], [sx * 31.4, 2.8, z2], [sx * 33.0, 2.8, z2], [sx * 33.0, 2.8, z1], cA('#3a475c'), 11, null);
      mCyl(A, sx * 32.2, z, 0, 2.2, 1.1, 0.8, 10, cA('#39465c'), 11, 0.45, false, false);
    });
  }
  // corner cover walls → rounded-top marble monoliths
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
    var b = hideBox(map, s[0] * 24.5, s[1] * 20.0, 5.5, 1.4, 3.6, 0)[0];
    if (!b) return;
    b.dv = 1;
    var x = s[0] * 24.5, z = s[1] * 20.0, w = 5.5;
    mQuad(A, [x - w / 2, 0, z - 0.7], [x - w / 2, 0, z + 0.7], [x - w / 2, 2.9, z + 0.7], [x - w / 2, 2.9, z - 0.7], cA('#cfdae7'), 0, null);
    mQuad(A, [x + w / 2, 0, z + 0.7], [x + w / 2, 0, z - 0.7], [x + w / 2, 2.9, z - 0.7], [x + w / 2, 2.9, z + 0.7], cA('#bccadb'), 0, null);
    mQuad(A, [x - w / 2, 2.9, z - 0.7], [x + w / 2, 2.9, z - 0.7], [x + w / 2, 2.9, z + 0.7], [x - w / 2, 2.9, z + 0.7], cA('#a9b9cc'), 0, null);
    var lc = cA(s[0] < 0 ? '#2f8bff' : '#ff4655', 1);
    mTorusE(A, x, 2.95, z, 1, 0, 0, 1, w / 2, 0.45, 0.09, 0, PI, 10, 4, lc, FLAT, 0.4);
  });
  // central stage plinth rim → glowing gold ring
  var sb = hideBox(map, 0, 0, 13.4, 13.4, 0.25, 0);
  sb.forEach(function (b) { b.dv = 1; });
  if (sb.length) {
    mRing(A, 0, 0, 1.14, 6.45, 6.8, 28, cA('#3d8bff', 1), FLAT, 0);
    mRing(A, 0, 0, 1.15, 0, 6.45, 26, cA('#59677f'), 0, 0.28);
  }
  return true;
}

function trCrossroads(A, map, o) {
  // central keep (3 stacked blocks) → black-glass cylinder + gold crown ring + glowing spire
  var b0 = hideBox(map, 0, 0, 4.2, 4.2, 4.0, 0)[0];
  var b1 = hideBox(map, 0, 0, 3.6, 3.6, 3.6, 4.0)[0];
  var b2 = hideBox(map, 0, 0, 2.8, 2.8, 3.6, 7.6)[0];
  if (b0) b0.dv = 1; if (b1) b1.dv = 1; if (b2) b2.dv = 1;
  if (b0) {
    mCyl(A, 0, 0, 0, 4.2, 2.5, 2.42, 14, cA('#2a3446'), 0, 0.4, false, false);
    mCyl(A, 0, 0, 4.0, 7.7, 2.05, 1.95, 13, cA('#1d2532'), 0, 0.4, false, false);
    mCyl(A, 0, 0, 7.7, 8.4, 1.95, 1.62, 12, cA('#2a3446'), 0, 0.4, true, false);
    mRing(A, 0, 0, 5.24, 1.55, 1.80, 18, cA('#ffd34d', 1), FLAT, 0);
    mRing(A, 0, 0, 6.62, 1.55, 1.80, 18, cA('#ffd34d', 1), FLAT, 0);
    mCyl(A, 0, 0, 8.4, 9.0, 1.15, 0.8, 12, cA('#2a3446'), 0, 0.4, true, false);
    mCyl(A, 0, 0, 9.0, 10.6, 0.8, 0.06, 10, cA('#1d2532'), 0, 0.4, false, false);
    mRing(A, 0, 0, 10.62, 0.02, 0.5, 14, cA('#ffd34d', 2), FLAT, 0);
    mSphere(A, 0, 10.95, 0, 0.42, 4, 9, cA('#fff3b0', 2), FLAT, 1);
    for (var sm = 0; sm < 6; sm++) {
      var sa = sm / 6 * TP;
      mCyl(A, Math.cos(sa) * 2.2, Math.sin(sa) * 2.2, 0.4, 4.0, 0.06, 0.06, 6, cA('#c9972c'), FLAT, 0.5, false, false);
    }
  }
  // 4 corner pillars → tapered towers with gold capitals + crystal lamp tops
  [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(function (p) {
    var b = hideBox(map, p[0], p[1], 2.6, 2.6, 9.6, 0)[0];
    if (!b) return;
    b.dv = 1;
    mCyl(A, p[0], p[1], 0, 1.0, 2.05, 1.6, 12, cA('#2a3446'), 0, 0.4, true, false);
    mCyl(A, p[0], p[1], 1.0, 8.6, 1.6, 1.35, 12, cA('#1d2532'), 0, 0.4, false, false);
    mCyl(A, p[0], p[1], 8.6, 9.6, 1.35, 1.75, 12, cA('#2a3446'), 0, 0.4, true, false);
    mRing(A, p[0], p[1], 9.64, 1.45, 1.72, 14, cA('#ffd34d', 2), FLAT, 0);
    mCyl(A, p[0], p[1], 0.5, 4.3, 0.55, 0.5, 10, cA('#2a3446'), 1, 0.5, true, false);
    mSphere(A, p[0], 9.98, p[1], 0.3, 4, 8, cA('#ffd34d', 2), FLAT, 1);
  });
  // 4 parked cars → rounded cabin + glass dome + glowing wheels
  var CARS = [[-26, 5.5, '#2f8bff'], [-34, -5.5, '#ffd34d'], [28, -5.5, '#ff4655'], [38, 5.5, '#ffffff'], [5.5, 28, '#2fbf71'], [-5.5, -34, '#9c5bff']];
  CARS.forEach(function (c) {
    var bb = hideBox(map, c[0], c[1], null, null, 1.3, 0.3)[0];
    if (!bb) return;
    bb.dv = 1;
    hideBox(map, c[0], c[1], null, null, 0.75, 1.6).forEach(function (b2) { b2.dv = 1; });
    hideBox(map, c[0], c[1], null, null, 0.5, 0.35).forEach(function (b2) { b2.dv = 1; });
    var R = RA.Geo.rotY3(alongX ? 0 : PI / 2);
    // v13.0 — pushBoxR argument order fixed (was shifted by 3 zeros → NaN verts → invisible collision-only cars).
    // pushBoxR rotates (center + local corner) around the origin and then adds t, so the car center goes in t.
    function carBox(cy, sx, sy, sz, col, tile, uv) { RA.Geo.pushBoxR(A, R, c[0], cy, c[1], 0, 0, 0, sx, sy, sz, col, tile, uv); }
    // body 4.6 × 1.3 × 2.4 from y 0.3 to 1.6 — identical to the collider
    carBox(0.95, 4.6, 1.3, 2.4, cA(c[2]), 4, 0.6);
    // glass cabin 2.4 × 0.75 × 2.2 from y 1.6 to 2.35 — identical to the roof collider
    carBox(1.975, 2.4, 0.75, 2.2, cA(mixHex(c[2], '#ffffff', 0.16)), 4, 0.6);
    carBox(1.74, 2.44, 0.36, 2.24, cA('#9fd0ff', 1), 6, 0.6);
    // dark sill band + headlight / tail-light strips so the car reads clearly in 1st person
    carBox(1.14, 4.64, 0.26, 2.44, cA('#141b28'), 0, 0.5);
    // headlights / tail-lights: translated copies of the same rotation (offset along the car's long axis)
    var hlx = alongX ? 2.32 : 0, hlz = alongX ? 0 : 2.32;
    RA.Geo.pushBoxR(A, R, c[0] + hlx, 0.62, c[1] + hlz, 0, 0, 0, 0.1, 0.16, 1.9, cA('#fff3c2', 2), FLAT, 0.4);
    RA.Geo.pushBoxR(A, R, c[0] - hlx, 0.62, c[1] - hlz, 0, 0, 0, 0.1, 0.16, 1.9, cA('#ff5a4d', 2), FLAT, 0.4);
    // wheels follow the car orientation (long axis x for R=0, z for R=PI/2)
    var alongX = Math.abs(c[0]) > Math.abs(c[1]);
    [[-1.42, -1.02], [1.42, -1.02], [-1.42, 1.02], [1.42, 1.02]].forEach(function (wl) {
      var wx2 = c[0] + (alongX ? wl[0] : wl[1]), wz2 = c[1] + (alongX ? wl[1] : wl[0]);
      mCyl(A, wx2, wz2, 0.02, 0.86, 0.44, 0.44, 12, cA('#161d2a'), 10, 0.5, true, true);
      mCyl(A, wx2, wz2, 0.04, 0.84, 0.20, 0.20, 8, cA('#8fa3bd'), FLAT, 0.5, true, true);
    });
  });
  // traffic lights → rounded poles with globe signal heads
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
    var x = s[0] * 10.4, z = s[1] * 10.4;
    var b = hideBox(map, x, z, 0.35, 0.35, 4.2, 0)[0];
    if (!b) return;
    b.dv = 1;
    mCyl(A, x, z, 0, 3.7, 0.24, 0.2, 8, cA('#5b6b80'), 1, 0.5, false, false);
    mCyl(A, x, z, 3.7, 4.35, 0.2, 0.5, 10, cA('#26303f'), 0, 0.5, true, false);
    mSphere(A, x, 4.55, z, 0.34, 4, 8, cA(s[1] > 0 ? '#ff5a4d' : '#3ee07a', 2), FLAT, 1);
  });
  return true;
}

function trStarship(A, map, o) {
  var b = hideBox(map, 0, 0, 3.6, 3.6, 6.2, 0.5)[0];
  if (!b) return false;
  b.dv = 1;
  mCyl(A, 0, 0, 0.5, 3.2, 2.15, 2.05, 16, cA('#dbe8f8'), 8, 0.45, false, false);
  mCyl(A, 0, 0, 3.2, 5.4, 2.05, 1.9, 16, cA('#c4d6ee'), 8, 0.45, false, false);
  mCyl(A, 0, 0, 5.4, 6.7, 1.9, 1.55, 14, cA('#e5eff9'), 8, 0.45, true, false);
  mCyl(A, 0, 0, 1.2, 1.7, 2.28, 2.28, 16, cA('#39e6ff', 2), FLAT, 0.5, false, false);
  mCyl(A, 0, 0, 3.0, 3.5, 2.28, 2.28, 16, cA('#b26bff', 2), FLAT, 0.5, false, false);
  mCyl(A, 0, 0, 4.8, 5.3, 2.24, 2.24, 16, cA('#39e6ff', 2), FLAT, 0.5, false, false);
  mSphere(A, 0, 7.35, 0, 1.05, 4, 10, cA('#ffffff', 2), FLAT, 1);
  mRing(A, 0, 0, 7.3, 1.35, 1.55, 14, cA('#39e6ff', 1), FLAT, 0);
  [-1, 1].forEach(function (s) {
    [[s * 30, -27], [s * 30, 27]].forEach(function (p) {
      var pb2 = hideBox(map, p[0], p[1], 6, 12, 4.6, 0)[0];
      if (!pb2) return;
      pb2.dv = 1;
      var along = p[1] < 0 ? 1 : -1;
      mCyl(A, p[0], p[1], 0, 4.2, 3.1, 2.6, 12, cA('#c7d9ef'), 8, 0.45, false, false);
      mDome(A, p[0], p[1], 4.2, 2.6, 1.4, 3, 12, cA('#dfeaf8'), 8, 0.4);
      mCyl(A, p[0], p[1] + along * 5.2, 1.0, 1.9, 2.35, 1.7, 12, cA(p[1] < 0 ? '#ff9a3e' : '#39e6ff', 1), FLAT, 0.5, true, false);
      mCyl(A, p[0], p[1] - along * 5.6, 1.6, 2.0, 2.5, 2.2, 12, cA('#dce8f5'), 8, 0.45, true, false);
    });
  });
  return true;
}

function trWarehouse(A, map, o) {
  var bb = hideBox(map, 17, 14, 2.0, 3.2, 1.6, 0)[0];
  if (!bb) return false;
  bb.dv = 1;
  hideBox(map, 17, 14, 0.4, 3.8, 3.4, 0).forEach(function (b) { b.dv = 1; });
  mCyl(A, 17, 13.2, 0, 0.5, 1.15, 1.0, 12, cA('#ffc93c'), 1, 0.5, true, false);
  mCylBetween(A, 17, 0.5, 13.2, 17, 3.2, 14.6, 1.05, 1.0, 12, cA('#ffc93c'), 1, 0.5);
  mCyl(A, 17, 14.6, 3.2, 3.75, 1.0, 0.5, 12, cA('#e8b32a'), 1, 0.5, true, false);
  mCyl(A, 17, 12.6, 0.9, 1.25, 0.55, 0.55, 10, cA('#3a4658'), 1, 0.5, true, false);
  mCylBetween(A, 16.35, 0.12, 14.9, 17.65, 0.12, 14.9, 0.12, 0.08, 8, cA('#3a4658'), 1, 0.5);
  mCylBetween(A, 16.35, 0.9, 14.9, 16.35, 0.12, 14.9, 0.07, 0.07, 6, cA('#2c3644'), 1, 0.5);
  mCylBetween(A, 17.65, 0.9, 14.9, 17.65, 0.12, 14.9, 0.07, 0.07, 6, cA('#2c3644'), 1, 0.5);
  [[-30, -30], [30, 30]].forEach(function (p) {
    hideBox(map, p[0] + 0.6, p[1] + 0.4, 2.4, 2.4, 1.6, 13.5).forEach(function (b2) { b2.dv = 1; });
    hideBox(map, p[0] + 1.6, p[1] + 1.0, 1.8, 1.8, 1.4, 15.1).forEach(function (b3) { b3.dv = 1; });
    var sc = cA('#c8ccd2', 0), sc2 = cA('#dfe3e8', 0);
    mSphere(A, p[0] + 0.6, 14.6, p[1] + 0.4, 1.25, 4, 8, sc, FLAT, 0.9, 0.2);
    mSphere(A, p[0] + 1.3, 15.9, p[1] + 1.1, 1.0, 4, 7, sc2, FLAT, 0.9, 0.2);
    mSphere(A, p[0] + 2.2, 16.9, p[1] + 2.0, 0.72, 4, 7, sc, FLAT, 0.85, 0.2);
  });
  return true;
}

function trRooftop(A, map, o) {
  var bx2 = -28.5, bz2 = -25.5;
  var b = hideBox(map, bx2, bz2, 5.0, 5.0, 3.8, 5.2)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, bx2, bz2, 5.3, 5.3, 0.4, 9.0).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, bx2, bz2, 3.6, 3.6, 1.2, 9.4).forEach(function (b3) { b3.dv = 1; });
  hideBox(map, bx2, bz2, 1.2, 1.2, 0.9, 10.6).forEach(function (b4) { b4.dv = 1; });
  mCyl(A, bx2, bz2, 5.2, 8.7, 2.65, 2.5, 14, cA('#9c6f4a'), 2, 0.5, false, false);
  mCyl(A, bx2, bz2, 8.7, 8.95, 2.5, 2.6, 14, cA('#8a5f3e'), 2, 0.5, true, false);
  mCyl(A, bx2, bz2, 8.95, 10.6, 2.6, 0.2, 12, cA('#7a5636'), 2, 0.5, false, false);
  mCyl(A, bx2, bz2, 10.6, 10.78, 0.2, 0.34, 8, cA('#5a3f26'), 2, 0.5, false, false);
  mSphere(A, bx2, 11.1, bz2, 0.3, 4, 8, cA('#ff8a3d', 2), FLAT, 1);
  mCylBetween(A, bx2 - 1.9, 8.35, bz2, bx2 + 1.9, 8.35, bz2, 0.09, 0.09, 6, cA('#c9a37a'), FLAT, 0.5);
  mCylBetween(A, bx2, 8.35, bz2 - 1.9, bx2, 8.35, bz2 + 1.9, 0.09, 0.09, 6, cA('#c9a37a'), FLAT, 0.5);
  [[-46, -40, 16, 18, 26], [46, -42, 18, 18, 34], [-48, 42, 20, 20, 22], [47, 44, 16, 18, 40]].forEach(function (t) {
    var bb = hideBox(map, t[0], t[1], t[2], t[3], t[4], -2)[0];
    if (!bb) return;
    bb.dv = 1;
    var rr = Math.min(t[2], t[3]) * 0.52;
    mCyl(A, t[0], t[1], -2, t[4] - 2.2, rr, rr * 0.88, 12, cA('#2d3a5c'), 12, 0.25, false, false);
    mCyl(A, t[0], t[1], t[4] - 2.2, t[4] - 2.0, rr * 0.88, rr * 1.06, 12, cA('#35446c'), 12, 0.25, true, false);
    mDome(A, t[0], t[1], t[4] - 2.0, rr * 1.06, rr * 0.62, 3, 12, cA('#42527a'), FLAT, 0.3);
    mCyl(A, t[0], t[1], t[4] - 2 + rr * 0.62, t[4] + 3.5, 0.16, 0.06, 6, cA('#67769c'), FLAT, 0.5, false, false);
    mSphere(A, t[0], t[4] + 3.7, t[1], 0.3, 4, 8, cA('#ff5ac8', 2), FLAT, 1);
    mRing(A, t[0], t[1], 2.4, rr * 0.98, rr * 1.05, 12, cA('#3cf2ff', 1), FLAT, 0);
    mRing(A, t[0], t[1], 6.4, rr * 0.98, rr * 1.05, 12, cA('#3cf2ff', 1), FLAT, 0);
  });
  return true;
}

function trDesert(A, map, o) {
  var b = hideBox(map, 0, 0, 4.2, 4.2, 1.6, 5.0)[0];
  if (!b) return false;
  b.dv = 1;
  mCyl(A, 0, 0, 5.0, 6.5, 2.05, 0.08, 4, cA('#e6bc5a', 1), FLAT, 0.5, false, false, 0, TP, PI / 4);
  mSphere(A, 0, 6.62, 0, 0.3, 4, 8, cA('#ffe066', 2), FLAT, 1);
  [[-15, -15], [15, -15], [-15, 15], [15, 15]].forEach(function (p) {
    var bb = hideBox(map, p[0], p[1], 1.4, 1.4, 6.2, 0)[0];
    if (!bb) return;
    bb.dv = 1;
    hideBox(map, p[0], p[1], 0.9, 0.9, 1.4, 6.2).forEach(function (b2) { b2.dv = 1; });
    mCyl(A, p[0], p[1], 0, 0.4, 1.15, 1.05, 4, cA('#c49a55'), 12, 0.4, false, false, 0, TP, PI / 4);
    mCyl(A, p[0], p[1], 0.4, 6.1, 1.05, 0.78, 4, cA('#d9b06a'), 12, 0.4, false, false, 0, TP, PI / 4);
    mCyl(A, p[0], p[1], 6.1, 7.55, 0.85, 0.03, 4, cA('#ffd34d', 1), FLAT, 0.5, false, false, 0, TP, PI / 4);
  });
  var pr = hideBox(map, 22, 22, 13, 11, 0.1, 0)[0];
  if (pr) {
    pr.dv = 1;
    mCyl(A, 22, 22, 0, 0.12, 6.2, 6.1, 18, cA('#b99a5a'), 11, 0.3, true, true);
    mDisc(A, 22, 22, 0.135, 5.5, 18, cA('#35c6c9'), 4, 0.3);
    mRing(A, 22, 22, 0.145, 2.4, 2.9, 14, cA('#6fe6e1', 1), FLAT, 0);
  }
  /* ===== v18.0 — desert ruins detail pass: round palms, curved gateway lintels, capsule low walls, round columns ===== */
  // 4 oasis palms → hide boxy trunks/fronds (feat 'palm' draws the curved tree)
  [[18, 18, 1.12], [26, 25, 1.04], [17.5, 25.5, 0.96], [26.5, 18.5, 1.0]].forEach(function (t) {
    var x = t[0], z = t[1], s = t[2];
    hideBox(map, x, z, 0.7 * s, 0.7 * s, 5.5 * s, 0);
    hideBox(map, x, z, 5.5 * s, 1.0 * s, 0.5 * s, 5.3 * s);
    hideBox(map, x, z, 1.0 * s, 5.5 * s, 0.5 * s, 5.2 * s);
    hideBox(map, x, z, 1.8 * s, 1.8 * s, 0.7 * s, 5.9 * s);
  });
  // 10 tall stone columns → round columns with glowing capitals
  [[-24, -4.5, 5.4], [-24, 4.5, 5.4], [19.5, -4, 5.4], [28.5, -4, 5.4], [-24, 14, 3.8], [-24, -14, 5.2], [23, 14, 3.8], [23, -16, 5.2], [-8, 24, 3.8], [8, 24, 5.2]].forEach(function (c) {
    hideBox(map, c[0], c[1], 1.5, 1.5, c[2], 0);
    hideBox(map, c[0], c[1], 1.9, 1.9, 0.3, c[2]);
    column(A, c[0], c[1], 0.78, c[2], '#c49a55', 12, '#f0d492', 1, 0);
  });
  // 2 gateway lintels → gently up-swept sandstone beams
  hideBox(map, -24, 0, 1.6, 10.5, 0.6, 5.4);
  hideBox(map, -24, 0, 2.0, 10.9, 0.3, 6.0);
  sweepBeam(A, -24, 0, 0, 1, 5.72, 5.25, 0.28, 0.52, '#c49a55', 0, 6);
  sweepBeam(A, -24, 0, 0, 1, 6.14, 5.45, 0.32, 0.3, '#f0d492', 2, 6);
  hideBox(map, 24, -4, 10.5, 1.6, 0.6, 5.4);
  hideBox(map, 24, -4, 10.9, 2.0, 0.3, 6.0);
  sweepBeam(A, 24, -4, 1, 0, 5.72, 5.25, 0.28, 0.52, '#c49a55', 0, 6);
  sweepBeam(A, 24, -4, 1, 0, 6.14, 5.45, 0.32, 0.3, '#f0d492', 2, 6);
  // 6 low walls → rounded sandstone capsules with glowing top tubes
  [[-8, -16, 4.6, 1.4], [8, 16, 4.6, 1.4], [-16, 8, 1.4, 4.6], [16, -8, 1.4, 4.6], [-6, 6, 3.2, 1.2], [6, -6, 3.2, 1.2]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.5, 0);
    hideBox(map, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.1, 1.5);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.5, '#c49a55', null, 12, { segs: 10, bands: [null, '#f0d492'] });
    var alongX = c[2] >= c[3], len = alongX ? c[2] : c[3], hl = Math.max(0, len * 0.5 - 0.45);
    mCylBetween(A, c[0] - (alongX ? hl : 0), 1.56, c[1] - (alongX ? 0 : hl), c[0] + (alongX ? hl : 0), 1.56, c[1] + (alongX ? 0 : hl), 0.14, 0.14, 7, cA('#f0d492', 2), FLAT, 0.5);
  });
  return true;
}

function trSnow(A, map, o) {
  var b = hideBox(map, 26, -26, 5.0, 5.0, 6.5, 0)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 26, -26, 3.0, 3.0, 2.2, 6.5).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 26, -26, 9.0, 9.0, 0.5, 8.7).forEach(function (b3) { b3.dv = 1; });
  hideBox(map, 26, -26, 6.4, 6.4, 0.5, 9.2).forEach(function (b4) { b4.dv = 1; });
  hideBox(map, 26, -26, 2.4, 2.4, 2.4, 9.7).forEach(function (b5) { b5.dv = 1; });
  hideBox(map, 26, -26, 1.0, 1.0, 1.8, 12.1).forEach(function (b6) { b6.dv = 1; });
  mCyl(A, 26, -26, 0, 0.8, 1.7, 1.2, 10, cA('#8fa3bd'), 1, 0.5, true, false);
  mCylBetween(A, 26, 0.8, -26, 26, 8.9, -26, 0.65, 0.32, 10, cA('#9fb2c9'), 1, 0.5);
  mSphere(A, 26, 9.6, -26, 3.9, 5, 14, cA('#e8f6ff'), 0, 0.42, 0.5);
  mSphere(A, 26, 9.68, -26, 3.6, 5, 14, cA('#f7fcff'), 0, 0.42, 0.5);
  mCylBetween(A, 26, 9.6, -26, 26.7, 12.2, -26, 0.16, 0.08, 7, cA('#7c8ea6'), 1, 0.5);
  mSphere(A, 26.9, 12.55, -26, 0.4, 4, 8, cA('#ff5a4d', 2), FLAT, 1);
  mRing(A, 26, -26, 9.3, 4.1, 4.35, 16, cA('#a9e4ff', 1), FLAT, 0);
  mDome(A, -26, 26, 0, 4.6, 3.2, 4, 14, cA('#eef7ff'), 12, 0.35);
  mCyl(A, -26, 29.6, 0, 1.5, 1.35, 1.2, 10, cA('#e2f0fb'), 12, 0.4, false, false);
  mRing(A, -26, 26, 3.2, 2.6, 3.0, 16, cA('#c6e8ff', 1), FLAT, 0);
  return true;
}

function trLava(A, map, o) {
  mCyl(A, -27, -27, 2.0, 4.2, 8.2, 6.4, 12, cA('#472a38'), 12, 0.35, false, false);
  mCyl(A, -27, -27, 4.2, 6.4, 6.4, 4.6, 12, cA('#55303f'), 12, 0.35, false, false);
  mCyl(A, -27, -27, 6.4, 7.6, 4.6, 3.4, 12, cA('#65394a'), 12, 0.35, false, false);
  mCyl(A, -27, -27, 7.4, 8.6, 2.2, 1.5, 12, cA('#ffb02e', 2), 6, 0.4, true, false);
  mDome(A, -27, -27, 8.6, 1.5, 1.0, 3, 10, cA('#ff7a2e', 2), FLAT, 0.5);
  mSphere(A, -27, 9.9, -27, 0.5, 4, 8, cA('#ffd34d', 2), FLAT, 1);
  return true;
}

function trPlayground(A, map, o) {
  var b = hideBox(map, -5.5, -5.5, 10.2, 10.2, 0.25, 5.7)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, -5.5, -5.5, 11, 11, 0.4, 7.2).forEach(function (b2) { b2.dv = 1; });
  mCyl(A, -5.5, -5.5, 5.7, 6.0, 5.35, 5.3, 20, cA('#f4d98a'), 2, 0.5, true, false);
  mCyl(A, -5.5, -5.5, 7.0, 7.35, 0.14, 0.14, 8, cA('#e6604d'), 1, 0.5, false, false);
  mCyl(A, -5.5, -5.5, 7.35, 8.35, 6.4, 1.2, 14, cA('#a56bff'), 3, 0.4, false, false);
  mCyl(A, -5.5, -5.5, 8.35, 8.45, 0.14, 0.14, 8, cA('#e6604d'), 1, 0.5, true, false);
  mSphere(A, -5.5, 8.75, -5.5, 0.34, 4, 8, cA('#ffd34d', 2), FLAT, 1);
  hideBox(map, 20, 16, 1.4, 1.4, 2.4, 0).forEach(function (b3) { b3.dv = 1; });
  mCyl(A, 20, 16, 0, 2.4, 0.3, 0.2, 10, cA('#a56bff'), 1, 0.5, false, false);
  mDome(A, 20, 16, 2.4, 1.6, 0.9, 3, 12, cA('#ff8a5c'), 4, 0.4);
  mSphere(A, 20, 3.45, 16, 0.26, 4, 8, cA('#ffd34d', 2), FLAT, 1);
  /* ===== v18.0 — playground detail pass: round sandpit, tube slide, capsule benches, swing frame, round lamp posts ===== */
  // sandbox → round sand pit with ring rim and a little sand castle
  hideBox(map, 20, 16, 7.6, 7.6, 0.3, 0);
  mCyl(A, 20, 16, 0, 0.3, 4.3, 4.25, 22, cA('#ffb347'), 4, 0.4, true, false);
  mDisc(A, 20, 16, 0.31, 3.5, 22, cA('#ffe2a0'), 11, 0.4);
  mRing(A, 20, 16, 0.32, 3.5, 3.8, 22, cA('#ffd34d', 1), FLAT, 0);
  mCyl(A, 20, 16, 0.32, 0.92, 0.5, 0.3, 10, cA('#ff8a5c'), FLAT, 0.5, true, false);
  // slide staircase side (8 stacked boxes) → curved tube slide from the tower top
  for (var si = 0; si < 8; si++) {
    hideBox(map, -11.5 - si * 0.8, -5.5, 0.8, 3.0, 0.7 + si * 0.57, 0);
  }
  var slidePts = [[-17.6, 4.75], [-17.0, 4.9], [-16.2, 4.6], [-15.3, 3.9], [-14.4, 3.0], [-13.5, 2.1], [-12.6, 1.3], [-11.6, 0.7], [-10.6, 0.45]];
  for (var sli = 0; sli < slidePts.length - 1; sli++) {
    mCylBetween(A, slidePts[sli][0], slidePts[sli][1], -5.5, slidePts[sli + 1][0], slidePts[sli + 1][1], -5.5, 0.62, 0.62, 12, cA(sli % 2 ? '#ffd34d' : '#ff8a5c'), 4, 0.45);
  }
  mSphere(A, -17.6, 4.75, -5.5, 0.66, 4, 12, cA('#ff8a5c'), 4, 1);
  mSphere(A, -10.6, 0.45, -5.5, 0.66, 4, 12, cA('#ffd34d'), 4, 1);
  // 4 tall tower posts → round candy-stripe columns
  [[-10, -10], [-1, -10], [-10, -1], [-1, -1]].forEach(function (p) {
    hideBox(map, p[0], p[1], 0.9, 0.9, 5.2, 0);
    column(A, p[0], p[1], 0.42, 5.2, '#e6604d', 0, '#ffd34d', 1, 0);
  });
  // swing set → round steel posts + round beam + hanging capsule seats
  [[17, -18], [27, -18]].forEach(function (p) {
    hideBox(map, p[0], p[1], 0.7, 0.7, 4.4, 0);
    mCyl(A, p[0], p[1], 0, 4.4, 0.34, 0.26, 10, cA('#5b6b80'), 1, 0.5, false, false);
    mSphere(A, p[0], 4.55, p[1], 0.32, 3, 7, cA('#ff5a5a', 1), FLAT, 1);
  });
  hideBox(map, 22, -18, 11.4, 0.6, 0.5, 4.4);
  mCylBetween(A, 17, 4.45, -18, 27, 4.45, -18, 0.24, 0.24, 10, cA('#ff5a5a'), 1, 0.5);
  [[19.4, 1.5, '#3f9bff'], [24.6, 1.5, '#ffd34d']].forEach(function (sw) {
    hideBox(map, sw[0], -18, 0.1, 0.1, 2.6, 1.7);
    hideBox(map, sw[0], -18, 1.4, 0.7, 0.3, sw[1]);
    mCylBetween(A, sw[0] - 0.45, 4.45, -18, sw[0] - 0.45, sw[1] + 0.2, -18, 0.05, 0.05, 6, cA('#8fa3bd'), FLAT, 0.5);
    mCylBetween(A, sw[0] + 0.45, 4.45, -18, sw[0] + 0.45, sw[1] + 0.2, -18, 0.05, 0.05, 6, cA('#8fa3bd'), FLAT, 0.5);
    capsuleWall(A, sw[0], -18, 1.5, 0.7, 0.3, sw[2], null, 4, { segs: 8, y0: sw[1] });
  });
  // 6 picnic benches → rounded capsules with white glow tops
  [[10, 6, '#ff5a5a'], [22, 4, '#ffd34d'], [6, 24, '#3f9bff'], [26, 28, '#42c96a'], [-22, -22, '#a56bff'], [4, -24, '#ff9d3c']].forEach(function (p) {
    hideBox(map, p[0], p[1], 2.6, 1.2, 1.2, 0);
    hideBox(map, p[0], p[1], 2.7, 1.3, 0.2, 1.2);
    capsuleWall(A, p[0], p[1], 2.7, 1.3, 1.2, p[2], null, 4, { segs: 10, bands: ['#ffffff'] });
    mCylBetween(A, p[0] - 1.1, 1.34, p[1], p[0] + 1.1, 1.34, p[1], 0.16, 0.16, 8, cA('#ffffff', 1), FLAT, 0.5);
  });
  // 4 park lamp posts → round lamps with glowing globes
  [[-28, 4, '#ff5a5a'], [28, -4, '#3f9bff'], [4, -28, '#3f9bff'], [-4, 28, '#ff5a5a']].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.2, 1.2, 3.8, 0);
    hideBox(map, p[0], p[1], 2.6, 2.6, 0.4, 3.8);
    lamp(A, p[0], p[1], 4.2, '#8fa3bd', p[2], 2, '#5b6b80');
  });
  return true;
}

function trCastle(A, map, o) {
  var TP4 = [[-30, -30], [30, -30], [-30, 30], [30, 30]];
  for (var i = 0; i < 4; i++) {
    var p = TP4[i];
    var b = hideBox(map, p[0], p[1], 7.0, 7.0, 9.5, 0)[0];
    if (!b) continue;
    b.dv = 1;
    hideBox(map, p[0], p[1], 7.4, 7.4, 0.4, 9.5).forEach(function (b2) { b2.dv = 1; });
    hideBox(map, p[0], p[1], 5.4, 5.4, 2.6, 9.9).forEach(function (b3) { b3.dv = 1; });
    hideBox(map, p[0], p[1], 3.4, 3.4, 2.4, 12.5).forEach(function (b4) { b4.dv = 1; });
    hideBox(map, p[0], p[1], 1.4, 1.4, 1.8, 14.9).forEach(function (b5) { b5.dv = 1; });
    hideBox(map, p[0], p[1], 2.2, 2.2, 0.5, 6.0).forEach(function (b6) { b6.dv = 1; });
    mCyl(A, p[0], p[1], 0, 9.5, 3.9, 3.65, 14, cA('#8b939c'), 12, 0.4, false, false);
    mRing(A, p[0], p[1], 9.52, 3.5, 3.95, 16, cA('#9aa2ab'), 12, 0.4);
    mCyl(A, p[0], p[1], 9.9, 12.6, 3.8, 0.35, 12, cA('#c0392b'), 12, 0.4, false, false);
    mCyl(A, p[0], p[1], 12.6, 13.0, 0.35, 0.5, 8, cA('#8e2a20'), 12, 0.5, true, false);
    mCylBetween(A, p[0], 13.0, p[1], p[0], 16.4, p[1], 0.08, 0.05, 6, cA('#5a4632'), FLAT, 0.5);
    var flc = cA((i === 0 || i === 3) ? '#2f8bff' : '#ff4655', 1);
    mQuad(A, [p[0], 15.4, p[1]], [p[0] + 1.5, 15.15, p[1]], [p[0] + 1.5, 15.75, p[1]], [p[0], 16.15, p[1]], flc, FLAT, null);
    mSphere(A, p[0], 16.55, p[1], 0.14, 3, 6, cA('#ffd34d', 2), FLAT, 1);
    for (var wsl = 0; wsl < 3; wsl++) {
      var wa = wsl / 3 * TP + 0.5;
      mCyl(A, p[0] + Math.cos(wa) * 3.85, p[1] + Math.sin(wa) * 3.85, 5.6, 7.0, 0.24, 0.24, 6, cA('#3a414b'), 4, 0.4, false, false);
    }
  }
  var kb = hideBox(map, 0, 0, 14, 14, 6.5, 0)[0];
  if (kb) {
    kb.dv = 1;
    hideBox(map, 0, 0, 14.4, 14.4, 0.45, 6.5).forEach(function (b2) { b2.dv = 1; });
    hideBox(map, 0, 0, 10, 10, 3.0, 6.95).forEach(function (b3) { b3.dv = 1; });
    hideBox(map, 0, 0, 7, 7, 2.6, 9.95).forEach(function (b4) { b4.dv = 1; });
    hideBox(map, 0, 0, 2.4, 2.4, 1.4, 12.55).forEach(function (b5) { b5.dv = 1; });
    mCyl(A, 0, 0, 0, 6.5, 7.2, 6.95, 16, cA('#8b939c'), 12, 0.4, false, false);
    mRing(A, 0, 0, 6.52, 6.7, 7.35, 18, cA('#9aa2ab'), 12, 0.4);
    mCyl(A, 0, 0, 6.95, 10.0, 6.7, 6.45, 16, cA('#767e88'), 12, 0.4, false, false);
    mCyl(A, 0, 0, 10.0, 13.1, 6.1, 0.5, 12, cA('#c0392b'), 12, 0.4, false, false);
    mCyl(A, 0, 0, 13.1, 13.45, 0.5, 0.72, 8, cA('#8e2a20'), 12, 0.5, true, false);
    mSphere(A, 0, 13.85, 0, 0.5, 4, 8, cA('#ffd34d', 2), FLAT, 1);
    for (var bn = 0; bn < 6; bn++) {
      var ba = bn / 6 * TP + 0.26;
      var bxp = Math.cos(ba) * 6.9, bzp = Math.sin(ba) * 6.9;
      mQuad(A, [bxp - 0.55, 5.9, bzp], [bxp + 0.55, 5.9, bzp], [bxp + 0.5, 3.0, bzp], [bxp - 0.5, 3.0, bzp], cA(bn % 2 ? '#ff4655' : '#2f8bff', 1), FLAT, null);
    }
  }
  return true;
}

function trStation(A, map, o) {
  [-1, 1].forEach(function (s) {
    var col = s < 0 ? '#e8563f' : '#2f7ddc';
    for (var car = -1; car <= 1; car++) {
      var cz = car * 22;
      var b = hideBox(map, s * 20.5, cz, 4.2, 20.5, 3.5, 0.15);
      if (!b.length) continue;
      b.forEach(function (bb) { bb.dv = 1; });
      mCyl(A, s * 20.5, cz, 0.35, 3.15, 2.15, 2.15, 14, cA('#f2f5f9'), 1, 0.5, true, true);
      mCyl(A, s * 20.5, cz - 9.4, 0.6, 3.1, 2.3, 2.3, 14, cA(col), 4, 0.5, false, false, PI, TP);
      mCyl(A, s * 20.5, cz + 9.4, 0.6, 3.1, 2.3, 2.3, 14, cA(col), 4, 0.5, false, false, PI, TP);
      for (var wn = -2; wn <= 2; wn++) {
        mQuad(A, [s * 20.5 - s * 2.16, 1.55, cz + wn * 3.4 - 0.9], [s * 20.5 - s * 2.16, 1.55, cz + wn * 3.4 + 0.9],
          [s * 20.5 - s * 2.16, 2.5, cz + wn * 3.4 + 0.9], [s * 20.5 - s * 2.16, 2.5, cz + wn * 3.4 - 0.9], cA('#8fd3ff', 1), FLAT, null);
      }
      mSphere(A, s * 20.5 - s * 2.1, 1.2, cz - 10.2, 0.26, 4, 8, cA('#fff3b0', 2), FLAT, 1);
    }
  });
  [[-8, -22], [8, 22]].forEach(function (p) {
    hideBox(map, p[0], p[1], 7.2, 0.3, 1.3, 4.6).forEach(function (b) { b.dv = 1; });
    mCylBetween(A, p[0] - 3.4, 5.2, p[1], p[0] + 3.4, 5.2, p[1], 0.68, 0.68, 14, cA('#1f5fd0', 1), FLAT, 0.4);
    mCylBetween(A, p[0], 5.6, p[1], p[0], 6.6, p[1], 0.14, 0.14, 8, cA('#5b6b80'), 1, 0.5);
  });
  return true;
}

function trDock(A, map, o) {
  [[-12, -2], [-12, 2], [12, -2], [12, 2]].forEach(function (p) {
    var b = hideBox(map, p[0], p[1], 1.5, 1.5, 13, 0)[0];
    if (!b) return;
    b.dv = 1;
    mCyl(A, p[0], p[1], 0, 12.6, 0.95, 0.78, 10, cA('#ff8a3c'), 1, 0.5, false, false);
    mCyl(A, p[0], p[1], 12.6, 13.3, 0.78, 0.95, 10, cA('#f2a35c'), 1, 0.5, true, false);
  });
  hideBox(map, 0, -2, 28, 1.0, 0.9, 13).forEach(function (b) { b.dv = 1; });
  hideBox(map, 0, 2, 28, 1.0, 0.9, 13).forEach(function (b) { b.dv = 1; });
  mCylBetween(A, -12, 13.7, -2, 12, 13.7, -2, 0.55, 0.55, 10, cA('#ff8a3c'), 1, 0.5);
  mCylBetween(A, -12, 13.7, 2, 12, 13.7, 2, 0.55, 0.55, 10, cA('#ff8a3c'), 1, 0.5);
  mCylBetween(A, -12, 13.7, -2, -12, 13.7, 2, 0.5, 0.5, 10, cA('#ff9d55'), 1, 0.5);
  mCylBetween(A, 12, 13.7, -2, 12, 13.7, 2, 0.5, 0.5, 10, cA('#ff9d55'), 1, 0.5);
  hideBox(map, 0, 0, 3.2, 4.6, 1.6, 13.9).forEach(function (b) { b.dv = 1; });
  mCyl(A, 0, 0, 13.7, 15.4, 1.5, 1.2, 10, cA('#f2c23a'), 1, 0.5, true, false);
  mCylBetween(A, 4, 13.7, 0, 4, 9.0, 0, 0.14, 0.14, 7, cA('#3a4658'), 1, 0.5);
  mCyl(A, 4, 0, 6.7, 8.8, 1.3, 1.3, 12, cA('#1fa8a0'), 3, 0.5, false, false);
  mCylBetween(A, 4, 8.8, 0, 4, 9.4, 0, 0.5, 0.4, 8, cA('#8fa3bd'), 1, 0.5);
  hideBox(map, 0, -37, 26, 7, 3.4, 0).forEach(function (b) { b.dv = 1; });
  mCyl(A, 0, -37, 0, 2.6, 13.4, 13.4, 20, cA('#f0f3f7'), 1, 0.4, true, true);
  mRing(A, 0, -37, 2.62, 13.4, 13.6, 20, cA('#d94a3d', 1), FLAT, 0);
  mCyl(A, 8, -37, 2.6, 6.2, 2.9, 2.7, 10, cA('#e2e8ef'), 1, 0.45, true, false);
  mDome(A, 8, -37, 6.2, 2.7, 1.1, 3, 10, cA('#bfd9f2', 1), 6, 0.4);
  mCylBetween(A, 4, 7.2, -37, 12, 7.2, -37, 0.12, 0.12, 6, cA('#8fa3bd'), 1, 0.5);
  /* ===== v18.0 — harbor detail pass: round bollards, capsule container stacks, arched warehouse roofs ===== */
  // 14 mooring bollards → round posts with glowing caps
  for (var bxi = -24; bxi <= 24; bxi += 8) {
    [-28.6, 28.6].forEach(function (bz) {
      if (!hideBox(map, bxi, bz, 0.8, 0.8, 1.1, 0)[0]) return;
      mCyl(A, bxi, bz, 0, 0.9, 0.42, 0.36, 10, cA('#3a4658'), 1, 0.5, false, false);
      mCyl(A, bxi, bz, 0.9, 1.1, 0.36, 0.5, 10, cA('#4a5870'), 1, 0.5, true, false);
      mSphere(A, bxi, 1.16, bz, 0.22, 3, 6, cA('#ffd34d', 1), FLAT, 1);
    });
  }
  // container stacks → rounded capsule containers with rib bands (cap slabs hidden)
  [[-19, -16, 11.0, 2.9, 2.9, 0, '#d94a3d'], [-19, -16, 11.1, 3.1, 0.2, 2.9, null],
   [-19, -16, 11.0, 2.9, 2.7, 0, '#2f6fd6'], [-19, -16, 11.1, 3.1, 0.2, 2.7, null],
   [19, 16, 11.0, 2.9, 2.9, 0, '#f2c23a'], [19, 16, 11.1, 3.1, 0.2, 2.9, null],
   [19, 16, 3.0, 11.2, 2.7, 2.9, '#2eab6b'],
   [-19, 10, 2.9, 10.0, 2.9, 0, '#1fa8a0'], [-19, 10, 3.1, 10.1, 0.2, 2.9, null],
   [19, -10, 2.9, 10.0, 2.9, 0, '#ff8a3c'], [19, -10, 3.1, 10.1, 0.2, 2.9, null],
   [-8, -22, 9.0, 2.9, 2.8, 0, '#2eab6b'], [-8, -22, 9.1, 3.1, 0.2, 2.8, null],
   [8, 22, 9.0, 2.9, 2.8, 0, '#d94a3d'], [8, 22, 9.1, 3.1, 0.2, 2.8, null],
   [-24, 24, 2.9, 8.0, 2.8, 0, '#2f6fd6'], [-24, 24, 3.1, 8.1, 0.2, 2.8, null],
   [24, -24, 2.9, 8.0, 2.8, 0, '#f2c23a'], [24, -24, 3.1, 8.1, 0.2, 2.8, null],
   [-7, 0, 2.9, 9.0, 2.8, 0, '#ff8a3c'], [-7, 0, 3.1, 9.1, 0.2, 2.8, null],
   [7, 0, 2.9, 9.0, 2.8, 0, '#1fa8a0'], [7, 0, 3.1, 9.1, 0.2, 2.8, null],
   [0, -12, 8.0, 2.9, 2.7, 0, '#2f6fd6'], [0, -12, 8.1, 3.1, 0.2, 2.7, null],
   [0, 12, 8.0, 2.9, 2.7, 0, '#f2c23a'], [0, 12, 8.1, 3.1, 0.2, 2.7, null],
   [-6, -36.6, 8.0, 2.9, 2.4, 0, '#2f6fd6'], [-6, -36.6, 8.1, 3.1, 0.2, 2.4, null],
   [-6, -36.6, 2.5, 2.9, 2.2, 0, '#ff8a3c'], [-6, -36.6, 2.6, 3.1, 0.2, 2.2, null],
   [1, -36.6, 5.0, 2.9, 2.4, 0, '#2eab6b'], [1, -36.6, 5.1, 3.1, 0.2, 2.4, null]
  ].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], c[5]);
    if (c[6] == null) return;
    var alongX = c[2] >= c[3], len = alongX ? c[2] : c[3];
    var nSt = Math.max(2, Math.round(len / 2.2));
    var bands = []; for (var bi = 0; bi < nSt; bi++) bands.push(bi % 2 ? null : '#243244');
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], c[6], null, 3, { segs: 10, y0: c[5], bands: bands });
  });
  // 2 pier warehouses → barrel-vault tile roof (curved shell quads + ribs + ridge)
  [[-26, 32], [26, -32]].forEach(function (w) {
    hideBox(map, w[0], w[1], 12.4, 8.4, 0.4, 3.6);
    var seg = 8, xa = w[0] - 4.6, xb = w[0] + 4.6, yC = 3.4, R = 4.3, RH = 2.1;
    for (var k2 = 0; k2 < seg; k2++) {
      var a0 = Math.PI * k2 / seg, a1 = Math.PI * (k2 + 1) / seg;
      var z0 = w[1] + Math.cos(a0) * R, y0 = yC + Math.sin(a0) * RH, z1 = w[1] + Math.cos(a1) * R, y1 = yC + Math.sin(a1) * RH;
      mQuad(A, [xa, y0, z0], [xb, y0, z0], [xb, y1, z1], [xa, y1, z1], cA(k2 % 2 ? '#d94a3d' : '#c9473b'), 1, null);
    }
    [-4.6, -1.5, 1.5, 4.6].forEach(function (rx) {
      for (var kk = 0; kk < seg; kk++) {
        var b0 = Math.PI * kk / seg, b1 = Math.PI * (kk + 1) / seg;
        mCylBetween(A, w[0] + rx, yC + Math.sin(b0) * RH + 0.12, w[1] + Math.cos(b0) * R, w[0] + rx, yC + Math.sin(b1) * RH + 0.12, w[1] + Math.cos(b1) * R, 0.12, 0.12, 6, cA('#8fa3bd'), 1, 0.5);
      }
    });
    mCylBetween(A, xa, yC + RH + 0.16, w[1], xb, yC + RH + 0.16, w[1], 0.2, 0.2, 8, cA('#f2e6cc'), 1, 0.5);
  });
  return true;
}

function trStadium(A, map, o) {
  [[-36, -30], [36, -30], [-36, 30], [36, 30]].forEach(function (c0) {
    var b = hideBox(map, c0[0], c0[1], 1.4, 1.4, 15, 0)[0];
    if (!b) return;
    b.dv = 1;
    mCyl(A, c0[0], c0[1], 0, 13.4, 1.05, 0.6, 10, cA('#8fa3bd'), 1, 0.5, false, false);
    mCyl(A, c0[0], c0[1], 13.4, 14.2, 0.6, 1.1, 10, cA('#a9bccf'), 1, 0.5, true, false);
    mCylBetween(A, c0[0] - 2.0, 14.6, c0[1], c0[0] + 2.0, 14.6, c0[1], 0.4, 0.34, 8, cA('#fdf6d8', 1), FLAT, 0.5);
    mCylBetween(A, c0[0], 14.6, c0[1] - 2.0, c0[0], 14.6, c0[1] + 2.0, 0.4, 0.34, 8, cA('#fdf6d8', 1), FLAT, 0.5);
    mRing(A, c0[0], c0[1], 15.6, 1.7, 2.4, 18, cA('#7fb4ff', 1), FLAT, 0);
  });
  var fp = hideBox(map, 0, 0, 0.25, 0.25, 4.2, 0)[0];
  if (fp) {
    fp.dv = 1;
    hideBox(map, 0, 0, 0.2, 2.4, 1.3, 3.2).forEach(function (b2) { b2.dv = 1; });
    mCyl(A, 0, 0, 0, 4.2, 0.12, 0.09, 8, cA('#8fa3bd'), 1, 0.5, false, false);
    mQuad(A, [0.06, 3.9, 0], [0.06, 3.9, 1.6], [0.06, 2.9, 1.9], [0.06, 2.9, 0], cA('#ffd34d', 1), FLAT, null);
    mSphere(A, 0, 4.35, 0, 0.18, 4, 8, cA('#ffe066', 2), FLAT, 1);
  }
  return true;
}

function trLibrary(A, map, o) {
  var b = hideBox(map, 0, 0, 2.4, 2.4, 2.4, 1.2)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 0, 0, 1.6, 1.6, 1.2, 0).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 0, 0, 2.5, 2.5, 0.3, 3.3).forEach(function (b3) { b3.dv = 1; });
  mCyl(A, 0, 0, 0, 1.1, 0.55, 0.7, 10, cA('#6d4326'), 2, 0.5, true, false);
  mSphere(A, 0, 2.35, 0, 1.15, 5, 12, cA('#3f8bff', 0), 4, 1, 0.5);
  for (var gl = 0; gl < 5; gl++) {
    var ga = gl / 5 * TP + 0.4;
    mCylBetween(A, Math.cos(ga) * 1.14, 2.35, Math.sin(ga) * 1.14, Math.cos(ga) * 1.14, 1.25 + Math.sin(ga) * 0.85, Math.sin(ga) * 1.14, 0.035, 0.035, 6, cA('#ffd34d', 1), FLAT, 0.5);
  }
  mRing(A, 0, 0, 2.35, 1.2, 1.3, 16, cA('#ffd34d', 1), FLAT, 0);
  /* ===== v18.0 — library detail pass: round marble columns, round reading tables, stools, shelf crowns ===== */
  [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.8, 1.8, 8.2, 0);
    hideBox(map, p[0], p[1], 2.2, 2.2, 0.5, 8.2);
    hideBox(map, p[0], p[1], 2.2, 2.2, 0.4, 0);
    column(A, p[0], p[1], 0.95, 8.2, '#f4e8d0', 12, '#ffd34d', 1, 0);
    mRing(A, p[0], p[1], 0.42, 0.95, 1.25, 14, cA('#6d4326'), 12, 0.4);
  });
  // 4 reading tables → round pedestal tables with table lamps
  [[-15, 0], [15, 0], [0, -19], [0, 19]].forEach(function (p) {
    hideBox(map, p[0], p[1], 4.6, 2.0, 0.8, 0);
    hideBox(map, p[0], p[1], 4.8, 2.2, 0.1, 0.8);
    mCyl(A, p[0], p[1], 0, 0.12, 1.5, 1.4, 14, cA('#6d4326'), 2, 0.45, true, false);
    mCyl(A, p[0], p[1], 0.12, 0.72, 0.45, 0.55, 10, cA('#8a5a30'), 2, 0.5, false, false);
    mCyl(A, p[0], p[1], 0.72, 0.86, 2.05, 2.15, 20, cA('#a9743e'), 2, 0.5, true, true);
    mRing(A, p[0], p[1], 0.87, 1.86, 2.06, 20, cA('#ffd34d', 1), FLAT, 0);
    mCylBetween(A, p[0], 0.86, p[1], p[0], 1.28, p[1], 0.05, 0.05, 6, cA('#8a5a30'), FLAT, 0.5);
    mSphere(A, p[0], 1.4, p[1], 0.22, 4, 8, cA('#ffe9b8', 2), FLAT, 1);
    mRing(A, p[0], p[1], 1.28, 0.12, 0.34, 10, cA('#ffd34d', 1), FLAT, 0);
  });
  // 8 chairs → round wooden stools
  [[-16.4, 0], [-13.8, 0], [13.6, 0], [16.2, 0], [-1.4, -19], [1.2, -19], [-1.4, 19], [1.2, 19]].forEach(function (p, i) {
    hideBox(map, p[0], p[1], 0.8, 0.8, 0.7, 0.8);
    mCyl(A, p[0], p[1], 0.86, 1.5, 0.34, 0.38, 10, cA(i % 2 ? '#ff5a4d' : '#e9f0f8'), 12, 0.5, true, false);
    mCyl(A, p[0], p[1], 1.5, 1.58, 0.4, 0.36, 10, cA(i % 2 ? '#c9433a' : '#c9d6e4'), 12, 0.5, true, false);
  });
  // 32 bookcases → rounded crown tubes with gold finials
  for (var bki = 0; bki < map.boxes.length; bki++) {
    var bk = map.boxes[bki];
    if (bk.dv || Math.abs(bk.h - 7.4) > 0.05 || bk.tile !== 2) continue;
    if (bk.w === 7 && bk.d === 1.4) {
      mCylBetween(A, bk.x - 3.5, 7.44, bk.z, bk.x + 3.5, 7.44, bk.z, 0.2, 0.2, 7, cA('#a9743e'), FLAT, 0.5);
      mSphere(A, bk.x - 3.5, 7.44, bk.z, 0.24, 3, 6, cA('#ffd34d', 1), FLAT, 1);
      mSphere(A, bk.x + 3.5, 7.44, bk.z, 0.24, 3, 6, cA('#ffd34d', 1), FLAT, 1);
    } else if (bk.w === 1.4 && bk.d === 7) {
      mCylBetween(A, bk.x, 7.44, bk.z - 3.5, bk.x, 7.44, bk.z + 3.5, 0.2, 0.2, 7, cA('#a9743e'), FLAT, 0.5);
      mSphere(A, bk.x, 7.44, bk.z - 3.5, 0.24, 3, 6, cA('#ffd34d', 1), FLAT, 1);
      mSphere(A, bk.x, 7.44, bk.z + 3.5, 0.24, 3, 6, cA('#ffd34d', 1), FLAT, 1);
    }
  }
  return true;
}

function trFactory(A, map, o) {
  [[-30, -30], [30, 30]].forEach(function (p) {
    var bs = hideBox(map, p[0], p[1], 4.0, 4.0, 4.0, 0)[0];
    if (!bs) return;
    bs.dv = 1;
    hideBox(map, p[0], p[1], 3.4, 3.4, 3.0, 4.0).forEach(function (b2) { b2.dv = 1; });
    hideBox(map, p[0], p[1], 3.0, 3.0, 3.0, 7.0).forEach(function (b3) { b3.dv = 1; });
    hideBox(map, p[0], p[1], 2.6, 2.6, 3.0, 10.0).forEach(function (b4) { b4.dv = 1; });
    hideBox(map, p[0], p[1], 3.2, 3.2, 0.5, 13.0).forEach(function (b5) { b5.dv = 1; });
    mCyl(A, p[0], p[1], 0, 4.0, 2.35, 2.1, 12, cA('#c9d2dc'), 12, 0.4, false, false);
    mCyl(A, p[0], p[1], 4.0, 13.0, 2.1, 1.55, 12, cA('#f2f5f9'), 12, 0.4, false, false);
    mCyl(A, p[0], p[1], 4.6, 5.6, 2.05, 2.02, 12, cA('#e04a4a'), 12, 0.4, false, false);
    mCyl(A, p[0], p[1], 7.6, 8.6, 1.93, 1.90, 12, cA('#e04a4a'), 12, 0.4, false, false);
    mCyl(A, p[0], p[1], 10.6, 11.6, 1.83, 1.80, 12, cA('#e04a4a'), 12, 0.4, false, false);
    mCyl(A, p[0], p[1], 13.0, 13.3, 1.6, 1.5, 12, cA('#2b3440'), 1, 0.5, true, false);
    mRing(A, p[0], p[1], 13.32, 1.2, 1.42, 12, cA('#ff8a3c', 1), FLAT, 0);
  });
  return true;
}

function trTemple(A, map, o) {
  var b = hideBox(map, 0, 0, 4.4, 4.4, 1.8, 5.7)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 0, 0, 2.6, 2.6, 2.0, 7.5).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 0, 0, 1.2, 1.2, 1.0, 9.5).forEach(function (b3) { b3.dv = 1; });
  mCyl(A, 0, 0, 5.7, 7.4, 2.15, 0.1, 4, cA('#e6c96a', 1), FLAT, 0.5, false, false, 0, TP, PI / 4);
  mSphere(A, 0, 7.75, 0, 0.45, 4, 9, cA('#fff3b0', 2), FLAT, 1);
  mRing(A, 0, 0, 7.4, 0.02, 0.3, 12, cA('#ffd34d', 2), FLAT, 0);
  /* ===== v18.0 — temple detail pass: round stone columns, curved gate arches, round pedestal shrines, toro lanterns ===== */
  // 8 temple columns → round fluted stone columns
  [[12.5, 5.2], [5.2, 12.5], [-5.2, 12.5], [-12.5, 5.2], [-12.5, -5.2], [-5.2, -12.5], [5.2, -12.5], [12.5, -5.2]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.8, 1.8, 8.0, 0);
    hideBox(map, p[0], p[1], 2.1, 2.1, 0.3, 8.0);
    hideBox(map, p[0], p[1], 0.5, 0.5, 0.5, 0);
    column(A, p[0], p[1], 0.9, 8.0, '#8e9a78', 12, '#ffd34d', 1, 0);
    mRing(A, p[0], p[1], 0.52, 0.5, 0.9, 12, cA('#6f7f5e'), 12, 0.4);
  });
  // 4 gateway arches (W/E/N/S) → curved stone arches with golden crest
  [[-31, 0, 'z', 9.0, 6.4, 1.8], [31, 0, 'z', 9.0, 6.4, 1.8], [0, -31, 'x', 9.0, 6.4, 1.8], [0, 31, 'x', 9.0, 6.4, 1.8]].forEach(function (g) {
    hideArchBoxes(map, g[0], g[1], g[2], g[3], g[4], g[5]);
    archDeco(A, g[0], g[1], g[2], g[3], g[4], g[5], '#7d8b63', 12, '#ffd34d');
  });
  // 4 pedestal shrines → round sky-stone pedestals with glowing crystals
  [[-16, 16], [16, -16], [-28, -20], [28, 20]].forEach(function (p) {
    hideBox(map, p[0], p[1], 2.4, 2.4, 3.4, 0);
    hideBox(map, p[0], p[1], 1.8, 1.8, 1.2, 3.4);
    hideBox(map, p[0], p[1], 1.4, 1.4, 1.0, 4.6);
    mCyl(A, p[0], p[1], 0, 0.45, 1.42, 1.3, 12, cA('#6f7f5e'), 12, 0.42, true, false);
    mCyl(A, p[0], p[1], 0.45, 3.4, 0.95, 0.82, 10, cA('#788563'), 12, 0.42, false, false);
    mCyl(A, p[0], p[1], 3.4, 4.15, 0.82, 1.1, 12, cA('#8e9a78'), 12, 0.42, true, false);
    mCyl(A, p[0], p[1], 4.15, 5.3, 1.0, 0.35, 6, cA('#ffd34d', 2), 12, 0.45, false, false);
    mSphere(A, p[0], 5.6, p[1], 0.42, 4, 9, cA('#fff3b0', 2), FLAT, 1);
    mRing(A, p[0], p[1], 4.2, 0.9, 1.2, 14, cA('#ffd34d', 2), FLAT, 0);
  });
  // 6 mossy toro stone lanterns → curved glowing lanterns
  [[-8, -20], [8, 20], [-20, -8], [20, 8], [-8, 8], [8, -8]].forEach(function (p) {
    hideBox(map, p[0], p[1], 0.9, 0.9, 2.4, 0);
    hideBox(map, p[0], p[1], 0.8, 0.8, 0.8, 2.4);
    hideBox(map, p[0], p[1], 0.4, 0.4, 0.5, 3.2);
    stoneLantern(A, p[0], p[1]);
  });
  return true;
}

function trArcade(A, map, o) {
  var b = hideBox(map, 0, 0, 0.9, 0.9, 4.4, 1.9)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 0, 0, 2.2, 2.2, 1.2, 0.7).forEach(function (b2) { b2.dv = 1; });
  mCyl(A, 0, 0, 0.7, 1.85, 1.35, 1.2, 12, cA('#4b2f9a'), 1, 0.5, true, false);
  mCyl(A, 0, 0, 1.85, 5.6, 0.42, 0.34, 10, cA('#5c3fb5'), 1, 0.5, false, false);
  mSphere(A, 0, 6.15, 0, 0.85, 5, 12, cA('#ff4d6d', 1), FLAT, 1);
  mSphere(A, -0.3, 6.5, -0.25, 0.16, 3, 6, cA('#ffffff', 2), FLAT, 1);
  return true;
}

function trCanyon(A, map, o) {
  [[-23, -22, 12, 2.6], [23, 22, 12, 3.2], [23, -22, 10, 2.0], [-23, 22, 10, 2.2]].forEach(function (m) {
    var x = m[0], z = m[1], w = m[2], h = m[3];
    mCyl(A, x, z, h - 0.9, h + 0.35, w * 0.62, w * 0.52, 14, cA('#d47a4d'), 12, 0.4, false, false);
    mCyl(A, x, z, h + 0.35, h + 0.85, w * 0.5, w * 0.16, 12, cA('#c96a45'), 12, 0.4, false, false);
    mCyl(A, x, z, h, h + 0.5, w * 0.63, w * 0.56, 14, cA('#e08a5a'), 12, 0.4, false, false);
    for (var k = 0; k < 5; k++) {
      var a = k / 5 * TP + x;
      mSphere(A, x + Math.cos(a) * w * 0.3, h + 0.85, z + Math.sin(a) * w * 0.3, 0.5, 3, 6, cA('#6fae4f'), FLAT, 0.8, 0.3);
    }
  });
  mTorusE(A, 0, 3.0, 0, 0, 1, 1, 0, 10.5, 2.6, 1.1, 0, PI, 16, 6, cA('#a8502f'), 12, 0.35);
  mTorusE(A, 0, 3.0, 0, 0, 1, 1, 0, 11.6, 2.6, 0.28, 0, PI, 16, 4, cA('#c96a45', 1), FLAT, 0.4);
  return true;
}

function trMall(A, map, o) {
  var b = hideBox(map, 0, 0, 1.8, 1.8, 3.2, 0.05)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 0, 0, 2.4, 2.4, 1.2, 3.25).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 0, 0, 1.0, 1.0, 1.0, 4.45).forEach(function (b3) { b3.dv = 1; });
  mCyl(A, 0, 0, 0.05, 3.4, 0.8, 0.6, 12, cA('#f5f1ea'), 0, 0.4, false, false);
  mCyl(A, 0, 0, 3.4, 3.65, 0.6, 1.1, 12, cA('#ffffff'), 0, 0.4, true, false);
  mSphere(A, 0, 4.05, 0, 0.95, 5, 12, cA('#39b6d6', 1), 6, 0.92, 0.4);
  mSphere(A, 0, 4.55, 0, 0.42, 4, 8, cA('#fff3b0', 2), FLAT, 1);
  mRing(A, 0, 0, 0.42, 4.9, 5.2, 20, cA('#39b6d6', 1), FLAT, 0);
  /* ===== v18.0 — mall detail pass: round marble columns, pedestals, capsule stalls & benches, potted bushes ===== */
  [[-14, -14], [14, -14], [-14, 14], [14, 14]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.4, 1.4, 4.2, 0);
    hideBox(map, p[0], p[1], 1.7, 1.7, 0.3, 4.2);
    column(A, p[0], p[1], 0.78, 4.2, '#f5f1ea', 0, '#ff6fb5', 1, 0);
  });
  // 12 circular display pedestals → round pedestals with glowing rims
  var pedN = 0;
  for (var pdi = 0; pdi < map.boxes.length; pdi++) {
    var pb = map.boxes[pdi];
    if (pb.dv || pb.h !== 1.0 || pb.w !== 1.1 || pb.d !== 1.1) continue;
    pedN++;
    hideBox(map, pb.x, pb.z, 1.1, 1.1, 1.0, 0);
    hideBox(map, pb.x, pb.z, 1.4, 1.4, 0.3, 1.0);
    mCyl(A, pb.x, pb.z, 0, 1.0, 0.62, 0.56, 12, cA('#e3ddd4'), 0, 0.5, false, false);
    mCyl(A, pb.x, pb.z, 1.0, 1.24, 0.56, 0.72, 12, cA('#ffffff'), FLAT, 0.4, true, false);
    mRing(A, pb.x, pb.z, 1.25, 0.5, 0.7, 12, cA(pedN % 2 ? '#ff6fb5' : '#39e6ff', 2), FLAT, 0);
    mSphere(A, pb.x, 1.5, pb.z, 0.26, 3, 7, cA(pedN % 2 ? '#ffd34d' : '#9ff6ff', 2), FLAT, 1);
  }
  // 4 display stalls → capsule benches + round planter pots with bushes
  [[-20, 24], [20, -24], [24, 24], [-24, -24]].forEach(function (p, i) {
    var col = ['#ff6fb5', '#39e6ff', '#ffd34d', '#42c96a'][i % 4];
    hideBox(map, p[0], p[1], 4.4, 2.2, 1.6, 0);
    hideBox(map, p[0], p[1], 4.6, 2.4, 0.2, 1.6);
    capsuleWall(A, p[0], p[1], 4.6, 2.4, 1.6, '#f7f3ec', null, 0, { segs: 12, bands: [null, col, null] });
    var px = p[0] + 1.8;
    hideBox(map, px, p[1], 1.4, 1.4, 1.4, 0);
    mCyl(A, px, p[1], 0, 1.1, 0.72, 0.62, 12, cA('#f7f3ec'), 0, 0.5, false, false);
    mRing(A, px, p[1], 1.1, 0.56, 0.74, 12, cA(col, 2), FLAT, 0);
    mSphere(A, px, 1.55, p[1], 0.72, 4, 10, cA('#42c96a'), FLAT, 0.86, 0.5);
    mSphere(A, px + 0.2, 1.95, p[1] - 0.15, 0.42, 3, 8, cA('#6fe08a'), FLAT, 0.9, 0.5);
  });
  // 4 side benches → rounded capsules with gold tops
  [[-10, 28], [10, -28], [28, 10], [-28, -10]].forEach(function (p) {
    hideBox(map, p[0], p[1], 4.6, 1.6, 1.4, 0);
    hideBox(map, p[0], p[1], 4.7, 1.7, 0.2, 1.4);
    capsuleWall(A, p[0], p[1], 4.7, 1.7, 1.4, '#f7f3ec', null, 0, { segs: 12, bands: ['#ffd34d'] });
  });
  return true;
}

function trDojo(A, map, o) {
  var b = hideBox(map, 26, 28, 1.4, 1.4, 2.6, 0.5)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 26, 28, 2.6, 2.6, 0.5, 0).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 26, 28, 1.8, 1.8, 0.3, 3.1).forEach(function (b3) { b3.dv = 1; });
  mCylBetween(A, 26, 3.4, 28, 26, 1.0, 28, 0.09, 0.09, 7, cA('#6d4a2a'), 2, 0.5);
  mSphere(A, 26, 1.9, 28, 0.95, 5, 12, cA('#b58b3a'), 4, 0.85, 0.5);
  mCyl(A, 26, 28, 1.9, 2.3, 0.2, 0.28, 8, cA('#c9a35c'), 4, 0.5, true, false);
  mSphere(A, 26, 1.05, 28, 0.16, 4, 8, cA('#8f6a28'), FLAT, 1);
  return true;
}

function trOrbital(A, map, o) {
  var b = hideBox(map, 0, 0, 4.6, 4.6, 8.6, 0.4)[0];
  if (!b) return false;
  b.dv = 1;
  mCyl(A, 0, 0, 0.4, 5.2, 2.6, 2.45, 14, cA('#c7d8ef'), 8, 0.45, false, false);
  mCyl(A, 0, 0, 5.2, 8.2, 2.45, 2.2, 14, cA('#dbe8f8'), 8, 0.45, false, false);
  mCyl(A, 0, 0, 8.2, 9.0, 2.2, 1.7, 12, cA('#eef5fd'), 8, 0.45, true, false);
  mCyl(A, 0, 0, 1.9, 6.9, 1.55, 1.55, 14, cA('#39e6ff', 1), 6, 0.5, false, false);
  mCyl(A, 0, 0, 1.8, 2.3, 2.62, 2.62, 14, cA('#39e6ff', 2), FLAT, 0.5, false, false);
  mCyl(A, 0, 0, 3.8, 4.3, 2.62, 2.62, 14, cA('#b26bff', 2), FLAT, 0.5, false, false);
  mCyl(A, 0, 0, 5.8, 6.3, 2.62, 2.62, 14, cA('#39e6ff', 2), FLAT, 0.5, false, false);
  mSphere(A, 0, 9.5, 0, 1.1, 4, 10, cA('#ffffff', 2), FLAT, 1);
  mRing(A, 0, 0, 9.4, 1.4, 1.62, 14, cA('#39e6ff', 1), FLAT, 0);
  var db = hideBox(map, 0, -32, 9.0, 9.0, 0.5, 4.6)[0];
  if (db) {
    db.dv = 1;
    mDome(A, 0, -32, 4.6, 4.7, 3.2, 4, 14, cA('#8fd2ff', 1), 6, 0.4);
    mRing(A, 0, -32, 4.62, 4.5, 4.85, 16, cA('#39e6ff', 1), FLAT, 0);
  }
  return true;
}

function trSkycastle(A, map, o) {
  var b = hideBox(map, 0, 0, 8.4, 8.4, 8.6, 0)[0];
  if (!b) return false;
  b.dv = 1;
  hideBox(map, 0, 0, 9.6, 9.6, 0.7, 8.6).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 0, 0, 4.2, 4.2, 1.4, 9.3).forEach(function (b3) { b3.dv = 1; });
  hideBox(map, 0, 0, 2.2, 2.2, 2.2, 10.7).forEach(function (b4) { b4.dv = 1; });
  hideBox(map, 0, 0, 1.0, 1.0, 1.4, 12.9).forEach(function (b5) { b5.dv = 1; });
  mCyl(A, 0, 0, 0, 8.6, 5.6, 5.3, 18, cA('#f8fbff'), 0, 0.4, false, false);
  mCyl(A, 0, 0, 8.6, 9.3, 5.45, 5.75, 18, cA('#e3eefb'), 0, 0.4, true, false);
  mRing(A, 0, 0, 2.82, 5.55, 5.92, 18, cA('#ffd34d', 2), FLAT, 0);
  mRing(A, 0, 0, 5.82, 5.55, 5.92, 18, cA('#ffd34d', 2), FLAT, 0);
  mCyl(A, 0, 0, 9.3, 10.7, 1.95, 1.0, 12, cA('#7df6ff', 2), 6, 0.5, true, false);
  mCyl(A, 0, 0, 10.7, 11.4, 1.0, 0.55, 10, cA('#ffffff', 2), 6, 0.5, true, false);
  mSphere(A, 0, 11.7, 0, 0.6, 4, 10, cA('#eaffff', 2), FLAT, 1);
  [[-8.6, -8.6], [8.6, -8.6], [-8.6, 8.6], [8.6, 8.6]].forEach(function (p, i) {
    var bt = hideBox(map, p[0], p[1], 3.0, 3.0, 6.6, 0)[0];
    if (!bt) return;
    bt.dv = 1;
    hideBox(map, p[0], p[1], 3.4, 3.4, 0.45, 6.6).forEach(function (b2) { b2.dv = 1; });
    hideBox(map, p[0], p[1], 2.2, 2.2, 1.0, 7.05).forEach(function (b3) { b3.dv = 1; });
    hideBox(map, p[0], p[1], 1.2, 1.2, 1.5, 8.05).forEach(function (b4) { b4.dv = 1; });
    mCyl(A, p[0], p[1], 0, 6.6, 2.15, 2.0, 12, cA('#f8fbff'), 0, 0.4, false, false);
    mCyl(A, p[0], p[1], 6.6, 7.1, 2.0, 2.3, 12, cA('#e3eefb'), 0, 0.4, true, false);
    mCyl(A, p[0], p[1], 7.1, 9.3, 2.3, 0.25, 12, cA(i % 2 ? '#b26bff' : '#7df6ff'), 0, 0.4, false, false);
    mSphere(A, p[0], 9.55, p[1], 0.35, 4, 8, cA('#ffffff', 2), FLAT, 1);
    // v17.0 — golden balcony rings wrap each round corner tower
    mRing(A, p[0], p[1], 3.3, 2.07, 2.34, 16, cA('#ffd34d', 1), FLAT, 0);
    mRing(A, p[0], p[1], 5.4, 2.04, 2.28, 16, cA('#ffd34d', 1), FLAT, 0);
    mRing(A, p[0], p[1], 6.64, 2.0, 2.26, 16, cA('#ffe27a', 2), FLAT, 0);
  });
  /* ===== v17.0 — sky castle detail pass: rounded marble balustrades, spawn walls, floating crystal islands ===== */
  // central island cover — 4 marble balustrades + gold rail → rounded capsules
  [[-6.8, 4.6, 4.2, 1.2], [6.8, -4.6, 4.2, 1.2], [4.6, 6.8, 1.2, 4.2], [-4.6, -6.8, 1.2, 4.2]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.5, 0);
    hideBox(map, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.2, 1.5);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.5, '#f1f6fd', '#ffd34d', 0, { segs: 10 });
  });
  // spawn island cover walls (team-coloured rail caps)
  [-1, 1].forEach(function (sx) {
    var teamCol = sx < 0 ? '#39a8ff' : '#ff5a72';
    [-4.2, 4.2].forEach(function (zz) {
      hideBox(map, sx * 27.6, zz, 1.4, 5.2, 1.6, 0);
      hideBox(map, sx * 27.6, zz, 1.5, 5.3, 0.2, 1.6);
      capsuleWall(A, sx * 27.6, zz, 1.4, 5.2, 1.6, '#e8f0fb', teamCol, 0, { segs: 10 });
    });
  });
  // north / south sanctuary low walls
  [-1, 1].forEach(function (sz) {
    var zc = sz * 29;
    [-9.2, 9.2].forEach(function (xx) {
      hideBox(map, xx, zc + sz * 2.0, 4.8, 1.3, 1.6, 0);
      hideBox(map, xx, zc + sz * 2.0, 4.9, 1.4, 0.2, 1.6);
      capsuleWall(A, xx, zc + sz * 2.0, 4.8, 1.3, 1.6, '#f1f6fd', '#ffd34d', 0, { segs: 10 });
    });
  });
  // high floating decoration islands → round discs, golden rims, crystal domes
  [[-24, -27, 5.5, 5.5, 6.2, '#7df6ff'], [24, 27, 5.5, 5.5, 6.2, '#ffd34d'], [24, -27, 4.5, 4.5, 7.4, '#c8a8ff'], [-24, 27, 4.5, 4.5, 7.4, '#ffd34d']].forEach(function (d) {
    var x = d[0], z = d[1], R = d[2] * 0.56, top = d[4];
    hideBox(map, x, z, d[2], d[3], 0.9, top - 0.9);
    hideBox(map, x, z, d[2] + 0.4, d[3] + 0.4, 0.22, top - 0.22);
    hideBox(map, x, z, d[2] * 0.5, d[3] * 0.5, 1.6, top - 2.5);
    hideBox(map, x, z, 1.2, 1.2, 1.3, top);
    mCyl(A, x, z, top - 0.9, top - 0.32, R, R, 16, cA('#f8fbff'), 0, 0.4, false, false);
    mCyl(A, x, z, top - 0.32, top, R * 1.05, R * 1.02, 16, cA('#ffe27a', 1), FLAT, 0.4, true, false);
    mCyl(A, x, z, top - 2.6, top - 0.9, R * 0.32, R, 14, cA('#c9d8ea'), 0, 0.4, false, true);
    mSphere(A, x, top + 0.65, z, 0.64, 3, 8, cA(d[5], 2), FLAT, 1.3);
    mRing(A, x, z, top + 0.12, R * 0.56, R * 0.64, 12, cA(d[5], 1), FLAT, 0);
    mTorus(A, x, top + 0.65, z, 1, 0, 0, 1, 0.92, 0.05, 0, TP, 12, 3, cA(d[5], 2), FLAT, 0.4);
  });
  return true;
}

function trSakura(A, map, o) {
  var k = hideBox(map, 0, 31.5, 12, 6.4, 4.6, 0.5)[0];
  if (!k) return false;
  k.dv = 1;
  hideBox(map, 0, 31.5, 13.6, 8.0, 0.9, 5.1).forEach(function (b2) { b2.dv = 1; });
  hideBox(map, 0, 31.5, 10.0, 5.2, 0.6, 6.0).forEach(function (b3) { b3.dv = 1; });
  mCyl(A, 0, 31.5, 0.5, 4.6, 6.2, 5.9, 14, cA('#c25b3f'), 2, 0.4, false, false);
  mRing(A, 0, 31.5, 4.62, 6.1, 6.5, 16, cA('#8f231f'), 2, 0.4);
  mCyl(A, 0, 31.5, 5.1, 6.0, 6.9, 6.5, 16, cA('#3a2a2f'), 1, 0.4, false, false);
  mCyl(A, 0, 31.5, 6.0, 8.0, 6.5, 3.4, 14, cA('#8f231f'), 12, 0.4, false, false);
  mCyl(A, 0, 31.5, 8.0, 8.5, 3.4, 3.8, 12, cA('#2a2a33'), 1, 0.4, true, false);
  mCyl(A, 0, 31.5, 8.5, 9.5, 0.35, 0.1, 8, cA('#ffd34d', 2), FLAT, 0.5, false, false);
  mSphere(A, 0, 9.7, 31.5, 0.3, 4, 8, cA('#ffe066', 2), FLAT, 1);
  var pb2 = hideBox(map, 0, 15, 18, 12, 0.16, 0)[0];
  if (pb2) {
    pb2.dv = 1;
    mCyl(A, 0, 15, 0, 0.14, 8.6, 8.5, 22, cA('#b9b3a3'), 0, 0.3, true, true);
    mDisc(A, 0, 15, 0.15, 8.1, 22, cA('#3fc9c4'), 13, 0.3);
    mRing(A, 0, 15, 0.16, 3.2, 3.7, 16, cA('#8fe8e2', 1), FLAT, 0);
    mRing(A, 0, 15, 0.165, 1.2, 1.6, 14, cA('#ffd34d', 1), FLAT, 0);
  }
  /* ===== v17.0 — sakura garden detail pass: layered blossom trees, sweeping round torii gates, curved stone lanterns ===== */
  // 15 boxy canopy trees → hide every crown box (collision untouched) and draw the layered round sakura tree
  [[-14, 30, 1.15], [14, 30, 1.15], [-27, 12, 1.05], [27, 12, 1.05], [-27, -12, 1.05], [27, -12, 1.05],
   [-15, -22, 1.1], [15, -22, 1.1], [-30, 27, 1.0], [30, 27, 1.0], [-30, -27, 1.0], [30, -27, 1.0],
   [0, -30, 1.1], [-16.5, 12, 0.85], [16.5, 12, 0.85]].forEach(function (t, ti) {
    var x = t[0], z = t[1], s = t[2];
    hideBox(map, x, z, 0.75 * s, 0.75 * s, 2.9 * s, 0);
    hideBox(map, x, z, 4.8 * s, 4.8 * s, 1.5 * s, 2.6 * s);
    hideBox(map, x, z, 3.6 * s, 3.6 * s, 1.3 * s, 4.0 * s);
    hideBox(map, x, z, 2.2 * s, 2.2 * s, 1.1 * s, 5.2 * s);
    hideBox(map, x + 1.6 * s, z - 1.2 * s, 2.2 * s, 2.2 * s, 1.0 * s, 3.2 * s);
    hideBox(map, x - 1.5 * s, z + 1.3 * s, 2.0 * s, 2.0 * s, 1.0 * s, 3.0 * s);
    buildSakuraTree(A, x, z, s * 1.04, ti + 3);
  });
  // 5 crimson torii gates → hide boxy lintels/beams and rebuild as round curved gates
  [[0, 7.2, 'x', 8.4, 5.4, 0.68], [0, 22.6, 'x', 7.2, 4.8, 0.6], [0, -13.5, 'x', 6.4, 4.4, 0.55],
   [-21, 0, 'z', 5.8, 4.6, 0.58], [21, 0, 'z', 5.8, 4.6, 0.58]].forEach(function (g) {
    var cx = g[0], cz = g[1], along = g[2], span = g[3], h = g[4], th = g[5];
    hideArchBoxes(map, cx, cz, along, span, h, th);
    if (along === 'x') {
      hideBox(map, cx, cz, span + th + 1.0, th + 0.3, 0.42, h + 0.85);
      hideBox(map, cx, cz, span + th + 1.3, th + 0.42, 0.2, h + 1.27);
      hideBox(map, cx, cz, span * 0.5, th * 0.6, 0.5, h + 0.3);
    } else {
      hideBox(map, cx, cz, th + 0.3, span + th + 1.0, 0.42, h + 0.85);
      hideBox(map, cx, cz, th + 0.42, span + th + 1.3, 0.2, h + 1.27);
      hideBox(map, cx, cz, th * 0.6, span * 0.5, 0.5, h + 0.3);
    }
    toriiDeco(A, cx, cz, along, span, h, th, '#d9382f', '#8f231f', '#2a2a33');
  });
  // 11 boxy stone lanterns → curved glowing toro lanterns
  [[-5.4, 5.2], [5.4, 5.2], [-5.4, -5.2], [5.4, -5.2], [-11, 21], [11, 21], [-30, 3], [30, 3], [-6, -20], [6, -20], [0, 27.6]].forEach(function (p) {
    hideBox(map, p[0], p[1], 0.75, 0.75, 0.45, 0);
    hideBox(map, p[0], p[1], 0.42, 0.42, 1.5, 0.45);
    hideBox(map, p[0], p[1], 0.8, 0.8, 0.5, 1.95);
    hideBox(map, p[0], p[1], 1.05, 1.05, 0.18, 2.45);
    hideBox(map, p[0], p[1], 0.5, 0.5, 0.25, 2.63);
    stoneLantern(A, p[0], p[1]);
  });
  return true;
}

function trNeoncity(A, map, o) {
  var b = hideBox(map, 0, 0, 1.9, 1.9, 6.2, 0.45)[0];
  if (!b) return false;
  b.dv = 1;
  mCyl(A, 0, 0, 0.45, 5.6, 1.05, 0.9, 12, cA('#1c2444'), 8, 0.45, false, false);
  mCyl(A, 0, 0, 5.6, 6.65, 0.9, 0.5, 12, cA('#2d3a66'), 8, 0.45, true, false);
  mRing(A, 0, 0, 1.72, 1.0, 1.35, 14, cA('#39e6ff', 2), FLAT, 0);
  mRing(A, 0, 0, 3.42, 1.0, 1.35, 14, cA('#ff3bd4', 2), FLAT, 0);
  mRing(A, 0, 0, 5.02, 1.0, 1.35, 14, cA('#39e6ff', 2), FLAT, 0);
  mSphere(A, 0, 6.0, 0, 0.85, 4, 10, cA('#ffffff', 2), FLAT, 1);
  mSphere(A, 0, 6.0, 0, 1.05, 3, 8, cA('#ff3bd4', 1), FLAT, 1);
  [[-13, -37, 4.2, '#39e6ff'], [13, -37, 4.2, '#ff3bd4'], [-13, 37, 4.2, '#ff3bd4'], [13, 37, 4.2, '#39e6ff'],
   [-37, -13, 4.2, '#ff3bd4'], [-37, 13, 4.2, '#39e6ff'], [37, -13, 4.2, '#39e6ff'], [37, 13, 4.2, '#ff3bd4']].forEach(function (t) {
    var bb = hideBox(map, t[0], t[1], t[2], t[2], 10.6, 0)[0];
    if (!bb) return;
    bb.dv = 1;
    mCyl(A, t[0], t[1], 0, 10.2, t[2] * 0.58, t[2] * 0.5, 10, cA('#1c2444'), 8, 0.3, false, false);
    mCyl(A, t[0], t[1], 10.2, 10.6, t[2] * 0.5, t[2] * 0.62, 10, cA('#2d3a66'), 8, 0.3, true, false);
    mDome(A, t[0], t[1], 10.6, t[2] * 0.62, t[2] * 0.3, 3, 10, cA('#253058'), FLAT, 0.3);
    mCyl(A, t[0], t[1], 10.6 + t[2] * 0.3, 10.6 + t[2] * 0.3 + 2.6, 0.18, 0.05, 6, cA('#39435f'), FLAT, 0.4, false, false);
    mSphere(A, t[0], 10.6 + t[2] * 0.3 + 2.8, t[1], 0.32, 4, 8, cA('#ffe066', 2), FLAT, 1);
    mRing(A, t[0], t[1], 3.2, t[2] * 0.52, t[2] * 0.56, 12, cA(t[3], 1), FLAT, 0);
    mRing(A, t[0], t[1], 6.6, t[2] * 0.52, t[2] * 0.56, 12, cA(t[3], 1), FLAT, 0);
  });
  /* ===== v17.0 — neon city detail pass: rounded neon barrier capsules, holo corner tubes, round skybridge supports ===== */
  [[-6.8, -8.0, 4.6, 1.2, '#39e6ff'], [6.8, 8.0, 4.6, 1.2, '#ff3bd4'], [8.0, -6.8, 1.2, 4.6, '#ff3bd4'], [-8.0, 6.8, 1.2, 4.6, '#39e6ff'],
   [-22, 4.6, 1.2, 5.2, '#b26bff'], [22, -4.6, 1.2, 5.2, '#b26bff'], [4.6, 22, 5.2, 1.2, '#3dffb0'], [-4.6, -22, 5.2, 1.2, '#3dffb0'],
   [-24.5, -7.5, 4.2, 1.2, '#ffe066'], [24.5, 7.5, 4.2, 1.2, '#ffe066'], [-6.0, 26, 4.6, 1.2, '#39e6ff'], [6.0, -26, 4.6, 1.2, '#ff3bd4']].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.5, 0);
    hideBox(map, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.18, 1.5);
    var alongX = c[2] >= c[3], len = alongX ? c[2] : c[3], nSt = Math.max(2, Math.round(len / 1.05));
    var bands = []; for (var bi = 0; bi < nSt; bi++) bands.push(bi % 2 ? null : c[4]);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.5, '#242e58', null, 8, { segs: 10, bands: bands });
  });
  // 12 playable towers: glowing corner tubes + rooftop edge light tubes
  [[-13, -13, 4.6, '#39e6ff'], [13, -13, 4.6, '#ff3bd4'], [-13, 13, 4.6, '#ff3bd4'], [13, 13, 4.6, '#39e6ff'],
   [-13, -29, 8, '#39e6ff'], [13, -29, 8, '#ff3bd4'], [-13, 29, 8, '#ff3bd4'], [13, 29, 8, '#39e6ff'],
   [-29, -13, 8, '#39e6ff'], [-29, 13, 8, '#ff3bd4'], [29, -13, 8, '#ff3bd4'], [29, 13, 8, '#39e6ff']].forEach(function (t) {
    var x = t[0], z = t[1], w = t[2], col = t[3], hw = w * 0.5 - 0.09;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      mCylBetween(A, x + s[0] * hw, 0.12, z + s[1] * hw, x + s[0] * hw, 5.54, z + s[1] * hw, 0.06, 0.06, 6, cA(col, 2), FLAT, 0.5);
      mSphere(A, x + s[0] * hw, 5.58, z + s[1] * hw, 0.11, 2, 4, cA(col, 2), FLAT, 1);
    });
    var e = w * 0.5 - 0.16;
    mCylBetween(A, x - e, 5.66, z - e, x + e, 5.66, z - e, 0.045, 0.045, 6, cA(col, 1), FLAT, 0.5);
    mCylBetween(A, x - e, 5.66, z + e, x + e, 5.66, z + e, 0.045, 0.045, 6, cA(col, 1), FLAT, 0.5);
    mCylBetween(A, x - e, 5.66, z - e, x - e, 5.66, z + e, 0.045, 0.045, 6, cA(col, 1), FLAT, 0.5);
    mCylBetween(A, x + e, 5.66, z - e, x + e, 5.66, z + e, 0.045, 0.045, 6, cA(col, 1), FLAT, 0.5);
  });
  // skybridge support boxes → round neon pillars
  [-13, 13].forEach(function (cx) {
    [-20.1, 20.1].forEach(function (cz) {
      [-4.45, 4.45].forEach(function (dz) {
        if (hideBox(map, cx, cz + dz, 0.6, 0.6, 5.2, 0)[0]) {
          mCyl(A, cx, cz + dz, 0, 5.2, 0.44, 0.36, 10, cA('#2d3a66'), 8, 0.5, false, false);
          mRing(A, cx, cz + dz, 2.6, 0.36, 0.42, 8, cA('#39e6ff', 1), FLAT, 0);
          mRing(A, cx, cz + dz, 4.6, 0.36, 0.42, 8, cA('#ff3bd4', 1), FLAT, 0);
        }
      });
    });
  });
  [-20.6, 20.6].forEach(function (cx) {
    [-13, 13].forEach(function (cz) {
      [-4.95, 4.95].forEach(function (dx) {
        if (hideBox(map, cx + dx, cz, 0.6, 0.6, 5.2, 0)[0]) {
          mCyl(A, cx + dx, cz, 0, 5.2, 0.44, 0.36, 10, cA('#2d3a66'), 8, 0.5, false, false);
          mRing(A, cx + dx, cz, 2.6, 0.36, 0.42, 8, cA('#ff3bd4', 1), FLAT, 0);
          mRing(A, cx + dx, cz, 4.6, 0.36, 0.42, 8, cA('#39e6ff', 1), FLAT, 0);
        }
      });
    });
  });
  return true;
}


/* ---- v11.0 transforms for the 4 new themed maps ---- */
function hideArchBoxes(map, cx, cz, along, span, h, th) {
  var d = span / 2;
  if (along === 'z') {
    hideBox(map, cx, cz - d, th, th, h, 0);
    hideBox(map, cx, cz + d, th, th, h, 0);
    hideBox(map, cx, cz, th + 0.15, span + th, 0.6, h);
    hideBox(map, cx, cz, th + 0.5, span + th + 0.4, 0.28, h + 0.6);
  } else {
    hideBox(map, cx - d, cz, th, th, h, 0);
    hideBox(map, cx + d, cz, th, th, h, 0);
    hideBox(map, cx, cz, span + th, th + 0.15, 0.6, h);
    hideBox(map, cx, cz, span + th + 0.4, th + 0.5, 0.28, h + 0.6);
  }
}

function trPirateship(A, map, o) {
  // stern cabin flat roof → curved wooden barrel-vault roof + gold ridge
  hideBox(map, 0, -34.5, 23, 9.5, 0.5, 4.4);
  mCylBetween(A, -11.7, 4.4, -34.5, 11.7, 4.4, -34.5, 4.6, 4.6, 16, cA('#7a4f30'), 2, 0.3);
  mCylBetween(A, -11.7, 4.4, -34.5, 11.7, 4.4, -34.5, 1.6, 1.6, 12, cA('#9a6a40'), 2, 0.3);
  mCylBetween(A, -11.9, 9.02, -34.5, 11.9, 9.02, -34.5, 0.16, 0.16, 8, cA('#ffd34d', 2), FLAT, 0.5);
  // ship's wheel (golden ring + spokes)
  var wh = hideBox(map, 0, -30.25, 1.9, 0.3, 1.9, 1.0)[0];
  if (wh) {
    wh.dv = 1;
    mTorus(A, 0, 1.95, -30.1, 1, 0, 0, 1, 0.78, 0.10, 0, TP, 16, 5, cA('#ffd34d', 1), FLAT, 0.4);
    mTorus(A, 0, 1.95, -30.1, 1, 0, 0, 1, 0.25, 0.09, 0, TP, 12, 5, cA('#d4a24a'), FLAT, 0.4);
    for (var i = 0; i < 8; i++) { var a = i / 8 * TP; mCylBetween(A, 0, 1.95, -30.08, Math.cos(a) * 0.95, 1.95 + Math.sin(a) * 0.95, -30.08, 0.055, 0.05, 6, cA('#ffd34d'), FLAT, 0.5); }
    mSphere(A, 0, 1.95, -30.12, 0.2, 4, 8, cA('#d4a24a'), FLAT, 1.0);
  }
  // deck cannons → round barrels on wooden carriages
  [[-26, -20], [-26, -6], [-26, 8], [-26, 22], [26, -20], [26, -6], [26, 8], [26, 22]].forEach(function (c) {
    var dir = c[0] < 0 ? -1 : 1;
    hideBox(map, c[0], c[1], 2.0, 1.2, 0.9, 0);
    hideBox(map, c[0] + dir * 0.9, c[1], 1.5, 0.5, 0.5, 0.42);
    mCyl(A, c[0], c[1], 0, 0.55, 0.62, 0.52, 12, cA('#7a4f30'), 2, 0.5, true, false);
    mCylBetween(A, c[0] + dir * 0.1, 0.58, c[1], c[0] + dir * 2.05, 0.66, c[1], 0.27, 0.22, 10, cA('#2a323c'), 1, 0.5);
    mCylBetween(A, c[0] + dir * 1.95, 0.655, c[1], c[0] + dir * 2.15, 0.665, c[1], 0.30, 0.30, 10, cA('#d4a24a'), FLAT, 0.5);
    mCylBetween(A, c[0] - dir * 0.15, 0.58, c[1], c[0] + dir * 0.25, 0.58, c[1], 0.30, 0.30, 10, cA('#1a2028'), 1, 0.5);
  });
  // golden compass rose medallion
  hideBox(map, 0, 0, 8.4, 0.34, 0.05, 0.03);
  hideBox(map, 0, 0, 0.34, 8.4, 0.05, 0.03);
  hideBox(map, 0, 0, 2.0, 2.0, 0.09, 0.03);
  mCyl(A, 0, 0, 0, 0.09, 1.35, 1.35, 20, cA('#d4a24a'), FLAT, 0.4, true, false);
  mRing(A, 0, 0, 0.10, 1.05, 1.32, 20, cA('#fff3b0', 2), FLAT, 0);
  for (var p = 0; p < 4; p++) {
    var pa = p * PI / 2;
    var Rb = RA.Geo.rotY3(pa);
    RA.Geo.pushBoxR(A, Rb, 0, 0.05, 0, 0, 0, -3.0, 0.34, 0.07, 2.4, cA(p % 2 ? '#ffd34d' : '#fff3b0', 2), FLAT, 0.5);
    RA.Geo.pushBoxR(A, RA.Geo.rotY3(pa + PI / 4), 0, 0.05, 0, 0, 0, -2.1, 0.24, 0.07, 1.6, cA('#d4a24a', 1), FLAT, 0.5);
  }
  /* ===== v17.0 — pirate ship detail pass: rounded gunwale rails, curved crow's nests, round cargo drums ===== */
  [[-30, -2, 1.0, 9.0], [30, 2, 1.0, 9.0], [-12, 32, 9.0, 1.0], [12, 32, 9.0, 1.0], [-8, -24, 7.0, 1.0], [8, -24, 7.0, 1.0]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.3, 0);
    hideBox(map, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.18, 1.3);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.3, '#bd8c58', '#ffd34d', 2, { segs: 10 });
  });
  [[0, -12], [0, 10]].forEach(function (m) {
    hideBox(map, m[0], m[1], 2.2, 2.2, 0.5, 6.3);
    mCyl(A, m[0], m[1], 6.02, 6.62, 0.92, 1.18, 14, cA('#9a6a3c'), FLAT, 0.5, false, false);
    mCyl(A, m[0], m[1], 6.62, 6.82, 1.18, 1.30, 14, cA('#ffd34d', 1), FLAT, 0.5, true, false);
    mDisc(A, m[0], m[1], 6.83, 1.02, 14, cA('#6b4424'), FLAT, 0.5);
    mRing(A, m[0], m[1], 6.63, 1.02, 1.18, 14, cA('#fff3b0', 1), FLAT, 0);
  });
  [[-20, -2], [20, 2], [-20, 6], [20, -6], [-6, 20], [6, -20]].forEach(function (p, i) {
    var col = i % 2 ? '#c9975d' : '#a87444';
    hideBox(map, p[0], p[1], 1.9, 1.9, 1.5, 0);
    mCyl(A, p[0], p[1], 0, 1.5, 1.04, 0.94, 14, cA(col), 2, 0.5, false, false);
    mCyl(A, p[0], p[1], 1.5, 1.66, 0.94, 0.80, 14, cA(mixHex(col, '#ffffff', 0.16)), 2, 0.5, true, false);
    mCyl(A, p[0], p[1], 0.34, 0.46, 1.07, 1.07, 14, cA('#6b4424'), FLAT, 0.5, false, false);
    mCyl(A, p[0], p[1], 1.02, 1.14, 1.07, 1.07, 14, cA('#6b4424'), FLAT, 0.5, false, false);
    if (i % 3 === 0) {
      hideBox(map, p[0], p[1], 1.4, 1.4, 1.2, 1.5);
      mCyl(A, p[0], p[1], 1.66, 2.86, 0.76, 0.68, 12, cA('#c9975d'), 2, 0.5, false, false);
      mCyl(A, p[0], p[1], 2.86, 2.98, 0.68, 0.58, 12, cA('#e0b37c'), 2, 0.5, true, false);
      mCyl(A, p[0], p[1], 2.20, 2.30, 0.74, 0.74, 12, cA('#6b4424'), FLAT, 0.5, false, false);
    }
  });
  return true;
}

function trSpace(A, map, o) {
  // central reactor box → glass-cored cylindrical reactor with glowing hoops
  var bt = hideBox(map, 0, 0, 2.6, 2.6, 5.4, 0)[0];
  if (bt) {
    bt.dv = 1;
    mCyl(A, 0, 0, 0, 0.5, 1.9, 1.72, 18, cA('#9fb4d2'), 14, 0.45, true, false);
    mCyl(A, 0, 0, 0.5, 1.35, 1.5, 1.15, 18, cA('#c4d4e8'), 14, 0.45, false, false);
    mCyl(A, 0, 0, 1.35, 4.5, 0.95, 0.90, 16, cA('#39e6ff', 1), FLAT, 0.4, false, false);
    mCyl(A, 0, 0, 1.35, 4.5, 0.55, 0.50, 14, cA('#d6fbff', 2), FLAT, 0.4, false, false);
    mCyl(A, 0, 0, 4.5, 5.3, 1.15, 0.72, 16, cA('#c4d4e8'), 14, 0.45, true, false);
    mSphere(A, 0, 5.75, 0, 0.42, 4, 10, cA('#b26bff', 2), FLAT, 1.0);
    [1.9, 2.9, 3.9].forEach(function (y, i) {
      mCyl(A, 0, 0, y - 0.10, y + 0.10, 1.42 - i * 0.05, 1.42 - i * 0.05, 18, cA(i % 2 ? '#b26bff' : '#39e6ff', 2), FLAT, 0.4, false, false);
      mTorus(A, 0, y, 0, 1, 0, 0, 1, 1.62, 0.07, 0, TP, 18, 5, cA('#e8f6ff', 1), FLAT, 0.4);
    });
    mCyl(A, 0, 0, 0.5, 1.35, 1.56, 1.56, 18, cA('#39e6ff', 2), FLAT, 0.4, false, false);
  }
  // observation tower → round drum + glass dome
  var tt = hideBox(map, 0, -31, 6.0, 6.0, 4.2, 0)[0];
  if (tt) {
    tt.dv = 1;
    hideBox(map, 0, -31, 7.0, 7.0, 0.4, 4.2);
    mCyl(A, 0, -31, 0, 0.6, 3.30, 3.10, 16, cA('#9fb4d2'), 14, 0.4, false, false);
    mCyl(A, 0, -31, 0.6, 3.2, 2.75, 2.45, 16, cA('#c4d4e8'), 14, 0.4, false, false);
    mCyl(A, 0, -31, 3.2, 3.62, 2.55, 3.05, 16, cA('#eef6ff'), 14, 0.4, true, false);
    mCyl(A, 0, -31, 3.40, 3.56, 3.07, 3.07, 18, cA('#39e6ff', 2), FLAT, 0.4, false, false);
    mDome(A, 0, -31, 3.62, 2.95, 2.7, 4, 16, cA('#bfe9ff', 1), FLAT, 0.4);
    mCyl(A, 0, -31, 6.3, 7.1, 0.14, 0.05, 6, cA('#9fb4d2'), FLAT, 0.5, false, false);
    mSphere(A, 0, 7.2, -31, 0.22, 4, 8, cA('#ffd34d', 2), FLAT, 1.0);
  }
  // side consoles → round pods with glowing hoops
  [[-31, 0], [31, 0], [0, 31], [0, -14]].forEach(function (p) {
    if (!hideBox(map, p[0], p[1], 3.0, 3.0, 1.6, 0)[0]) return;
    mCyl(A, p[0], p[1], 0, 0.3, 1.68, 1.58, 14, cA('#9fb4d2'), 14, 0.45, true, false);
    mCyl(A, p[0], p[1], 0.3, 1.6, 1.5, 1.4, 14, cA('#c4d4e8'), 14, 0.45, false, false);
    mCyl(A, p[0], p[1], 1.2, 1.38, 1.46, 1.46, 14, cA('#39e6ff', 2), FLAT, 0.4, false, false);
    mCyl(A, p[0], p[1], 1.6, 1.86, 1.4, 0.9, 14, cA('#eef6ff'), 14, 0.45, true, false);
  });
  return true;
}

function trCandy(A, map, o) {
  [['x', 0, -13, 8.6, 5.2, 0.95, '#ffb2d2'], ['x', 0, 13, 8.6, 5.2, 0.95, '#8fe3c6'],
   ['z', -20, 0, 7.6, 4.8, 0.85, '#d6b8ff'], ['z', 20, 0, 7.6, 4.8, 0.85, '#8fd6ff']].forEach(function (ar, ai) {
    var along = ar[0], cx = ar[1], cz = ar[2], span = ar[3], h = ar[4], th = ar[5], col = ar[6];
    hideArchBoxes(map, cx, cz, along, span, h, th);
    // sprinkle pearls along the donut arch
    var ux = along === 'x' ? 1 : 0, uz = along === 'x' ? 0 : 1, Ru = span * 0.5;
    for (var i = 0; i < 11; i++) {
      var t = PI * (0.08 + 0.84 * i / 10);
      var px = cx + ux * Math.cos(t) * Ru, py = h - 0.05 + Math.sin(t) * 0.65, pz = cz + uz * Math.cos(t) * Ru;
      mSphere(A, px, py + 0.28, pz, 0.16, 3, 6, cA(['#ffe066', '#ff5c8a', '#8fd6ff', '#ffffff', '#b6ff8a'][(i + ai) % 5], 1), FLAT, 1.0);
    }
  });
  // candy-cane cover walls: v17.0 — rounded striped candy-roll capsules + frosting bead trim (boxes hidden, collision untouched)
  [[-8, -7, 4.4, 1.2], [8, 7, 4.4, 1.2], [7, -8, 1.2, 4.4], [-7, 8, 1.2, 4.4],
   [-22, 8, 1.2, 5.0], [22, -8, 1.2, 5.0], [8, 22, 5.0, 1.2], [-8, -22, 5.0, 1.2]].forEach(function (c, ci) {
    var slab = hideBox(map, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.2, 1.45)[0];
    if (!slab) return;
    var wallCol = ci % 2 ? '#ffb2d2' : '#8fe3c6';
    hideBox(map, c[0], c[1], c[2], c[3], 1.45, 0);
    var alongX = c[2] > c[3];
    var n = Math.round((alongX ? c[2] : c[3]) / 0.9);
    var bands = [];
    for (var bi = 0; bi < n; bi++) bands.push(bi % 2 ? '#ffffff' : null);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.45, wallCol, null, 16, { segs: 10, bands: bands });
    // frosting bead swirl along the top of the candy roll
    for (var i = 0; i < n; i++) {
      var f = (i + 0.5) / n - 0.5;
      var bx2 = c[0] + (alongX ? f * c[2] : 0), bz2 = c[1] + (alongX ? 0 : f * c[3]);
      mSphere(A, bx2, 1.26, bz2, 0.44, 3, 7, cA(i % 2 ? '#fff4d8' : '#ffe9f3'), FLAT, 0.8, 0.62);
    }
  });
  return true;
}

function trAncient(A, map, o) {
  // golden altar + pedestal + orb
  var b0 = hideBox(map, 0, 0, 3.4, 3.4, 1.5, 0.3)[0];
  if (b0) {
    b0.dv = 1;
    hideBox(map, 0, 0, 1.6, 1.6, 2.4, 1.8);
    hideBox(map, 0, 0, 1.9, 1.9, 0.3, 4.2);
    mCyl(A, 0, 0, 0.3, 0.62, 2.25, 2.15, 18, cA('#b8ad7f'), 12, 0.45, true, false);
    mCyl(A, 0, 0, 0.62, 1.45, 1.95, 1.80, 18, cA('#d9b23c'), 6, 0.45, false, false);
    mCyl(A, 0, 0, 1.45, 1.85, 1.80, 1.55, 18, cA('#c9a233'), 6, 0.45, true, false);
    mCyl(A, 0, 0, 1.85, 2.6, 1.15, 0.95, 14, cA('#a9b492'), 12, 0.45, false, false);
    mCyl(A, 0, 0, 2.6, 4.2, 0.92, 0.72, 14, cA('#8f9b78'), 12, 0.45, false, false);
    mCyl(A, 0, 0, 3.0, 3.16, 0.98, 0.98, 14, cA('#ffe066', 2), FLAT, 0.4, false, false);
    mCyl(A, 0, 0, 4.0, 4.35, 0.72, 1.20, 14, cA('#d9b23c'), 6, 0.45, true, false);
    mRing(A, 0, 0, 4.38, 0.82, 1.12, 16, cA('#ffe066', 2), FLAT, 0);
    // golden orb + halo rings
    mSphere(A, 0, 5.15, 0, 0.88, 6, 14, cA('#ffd23f', 2), FLAT, 1.0);
    mSphere(A, 0, 5.15, 0, 0.50, 4, 10, cA('#fff6c8', 2), FLAT, 1.0);
    mTorus(A, 0, 5.15, 0, 1, 0, 0, 1, 1.35, 0.07, 0, TP, 20, 5, cA('#fff3b0', 2), FLAT, 0.4);
    mTorus(A, 0, 5.15, 0, 0, 1, 1, 0, 1.25, 0.06, 0, TP, 20, 5, cA('#ffe066', 1), FLAT, 0.4);
  }
  // ring of 8 mossy columns (hide pillar boxes → curved columns are drawn by feat 'ring')
  for (var i = 0; i < 8; i++) {
    var a = 0.4 + i / 8 * TP;
    var x = Math.cos(a) * 12.0, z = Math.sin(a) * 12.0;
    hideBox(map, x, z, 1.5, 1.5, 6.6, 0);
    hideBox(map, x, z, 1.8, 1.8, 0.26, 6.6);
  }
  // archway boxes hidden (curved torus arches from feat 'arch' take over)
  hideArchBoxes(map, 0, -20, 'x', 7.4, 5.6, 0.85);
  hideArchBoxes(map, 0, 20, 'x', 7.4, 5.6, 0.85);
  hideArchBoxes(map, -23, 0, 'z', 6.8, 5.2, 0.78);
  hideArchBoxes(map, 23, 0, 'z', 6.8, 5.2, 0.78);
  hideArchBoxes(map, -26, -24, 'x', 5.2, 3.6, 0.7);
  hideArchBoxes(map, 26, 24, 'x', 5.2, 3.6, 0.7);
  // pond rims → rounded stone edging bands
  [[29, -20, 10, 0.6], [29, -16, 10, 0.6], [24.2, -20, 0.6, 7.6], [33.8, -20, 0.6, 7.6]].forEach(function (r) {
    hideBox(map, r[0], r[1], r[2], r[3], 0.45, 0);
  });
  mRing(A, 29, -20, 0.46, 4.6, 5.0, 16, cA('#b8ad7f'), 12, 0.4);
  mRing(A, 29, -20, 0.15, 4.0, 4.3, 16, cA('#8fe8e2', 1), FLAT, 0);
  mDisc(A, 29, -20, 0.13, 4.1, 18, cA('#3fb6d8'), 13, 0.4);
  /* ===== v17.0 — ancient temple detail pass: round palms, mossy capsule walls, stone drums ===== */
  // 8 round tropical palms → hide the boxy trunks/leaf slabs (feat 'palm' already draws the curved tree)
  [[-30, -12, 1.1], [30, 12, 1.1], [-12, 30, 1.05], [12, -30, 1.05], [-31, 31, 1.0], [31, -31, 1.0], [-16, -31, 1.0], [16, 31, 1.0]].forEach(function (t) {
    var x = t[0], z = t[1], s = t[2];
    hideBox(map, x, z, 0.55 * s, 0.55 * s, 4.2 * s, 0);
    hideBox(map, x, z, 4.2 * s, 0.8 * s, 0.4 * s, 4.1 * s);
    hideBox(map, x, z, 0.8 * s, 4.2 * s, 0.4 * s, 4.0 * s);
    hideBox(map, x, z, 1.4 * s, 1.4 * s, 0.5 * s, 4.5 * s);
  });
  // mossy cover walls → rounded stone capsules with a moss tube on top
  [[-9, -9, 4.4, 1.3], [9, 9, 4.4, 1.3], [9, -9, 1.3, 4.4], [-9, 9, 1.3, 4.4],
   [-22, 10, 1.3, 5.0], [22, -10, 1.3, 5.0], [10, 22, 5.0, 1.3], [-10, -22, 5.0, 1.3],
   [-34, 0, 3.0, 1.4], [34, 0, 3.0, 1.4]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.45, 0);
    hideBox(map, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.2, 1.45);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.45, '#a2ae90', null, 12, { segs: 10 });
    var alongX = c[2] >= c[3], len = alongX ? c[2] : c[3], hl = Math.max(0, len * 0.5 - 0.45);
    mCylBetween(A, c[0] - (alongX ? hl : 0), 1.42, c[1] - (alongX ? 0 : hl), c[0] + (alongX ? hl : 0), 1.42, c[1] + (alongX ? 0 : hl), 0.18, 0.18, 8, cA('#6f9c5c'), 12, 0.5);
    mSphere(A, c[0] - (alongX ? hl : 0), 1.42, c[1] - (alongX ? 0 : hl), 0.24, 3, 6, cA('#8fbf78'), FLAT, 1);
    mSphere(A, c[0] + (alongX ? hl : 0), 1.42, c[1] + (alongX ? 0 : hl), 0.24, 3, 6, cA('#8fbf78'), FLAT, 1);
  });
  // stacked stone crates → round carved stone drums with moss pads
  [[-19, 19], [19, -19], [19, 19], [-19, -19], [-27, 8], [27, -8]].forEach(function (p, i) {
    var col = i % 2 ? '#a9b492' : '#8f9b78';
    hideBox(map, p[0], p[1], 1.9, 1.9, 1.9, 0);
    mCyl(A, p[0], p[1], 0, 1.9, 1.02, 0.94, 12, cA(col), 12, 0.5, false, false);
    mCyl(A, p[0], p[1], 1.9, 2.06, 0.94, 0.82, 12, cA(mixHex(col, '#ffffff', 0.14)), 12, 0.5, true, false);
    mSphere(A, p[0] + 0.3, 2.08, p[1] - 0.25, 0.34, 3, 6, cA('#6f9c5c'), FLAT, 1);
    if (i % 2 === 0) {
      hideBox(map, p[0], p[1], 1.4, 1.4, 1.2, 1.9);
      mCyl(A, p[0], p[1], 2.06, 3.22, 0.74, 0.66, 12, cA('#9aa78a'), 12, 0.5, false, false);
      mSphere(A, p[0] - 0.2, 3.24, p[1] + 0.18, 0.30, 3, 6, cA('#8fbf78'), FLAT, 1);
    }
  });
  return true;
}

/* ============================== v18.0 — GLACIER CRYSTAL CAVE ============================== */
function trGlacier(A, map, o) {
  // central aurora crystal spire
  var b0 = hideBox(map, 0, 0, 2.8, 2.8, 2.4, 0.5)[0];
  if (!b0) return false;
  hideBox(map, 0, 0, 4.6, 4.6, 0.5, 0);
  hideBox(map, 0, 0, 1.9, 1.9, 2.4, 2.9).forEach(function (b) { b.dv = 1; });
  hideBox(map, 0, 0, 1.0, 1.0, 2.2, 5.3).forEach(function (b) { b.dv = 1; });
  hideBox(map, 0, 0, 0.5, 0.5, 1.4, 7.5).forEach(function (b) { b.dv = 1; });
  mCyl(A, 0, 0, 0, 0.5, 2.7, 2.4, 10, cA('#a9e8fb'), 12, 0.4, true, false);
  mCyl(A, 0, 0, 0.5, 2.4, 1.85, 1.5, 6, cA('#5fe0ff', 1), 12, 0.45, false, false);
  mCyl(A, 0, 0, 2.4, 5.0, 1.5, 0.95, 6, cA('#8ff0ff', 1), 12, 0.45, false, false);
  mCyl(A, 0, 0, 5.0, 7.4, 0.95, 0.30, 6, cA('#d9fbff', 2), 12, 0.45, false, false);
  mCyl(A, 0, 0, 7.4, 8.9, 0.30, 0.02, 6, cA('#ffffff', 2), FLAT, 0.5, false, false);
  mRing(A, 0, 0, 0.55, 2.5, 2.9, 16, cA('#5fffc4', 2), FLAT, 0);
  mRing(A, 0, 0, 2.6, 1.4, 1.75, 14, cA('#9d7bff', 1), FLAT, 0);
  mRing(A, 0, 0, 5.2, 0.9, 1.2, 12, cA('#5fffc4', 2), FLAT, 0);
  [[2.6, 1.2, 1.2, 2.3], [-2.4, -1.6, 1.0, 1.9], [-1.0, 2.7, 0.8, 1.6], [1.4, -2.7, 0.9, 2.0]].forEach(function (c) {
    mCyl(A, c[0], c[1], 0, c[3], c[2], c[2] * 0.25, 5, cA('#9d7bff', 1), 12, 0.5, true, false);
  });
  // 4 giant ice arches → curved glowing-ice arches
  [[0, -20, 'x', 11, 6.6, 1.3], [0, 20, 'x', 11, 6.6, 1.3], [-20, 0, 'z', 11, 6.6, 1.3], [20, 0, 'z', 11, 6.6, 1.3]].forEach(function (g) {
    hideArchBoxes(map, g[0], g[1], g[2], g[3], g[4], g[5]);
    archDeco(A, g[0], g[1], g[2], g[3], g[4], g[5], '#8fe6fb', 12, '#5fe0ff');
  });
  // 8 crystal pillars → faceted crystal clusters
  [[-14, -14], [14, -14], [-14, 14], [14, 14], [-31, -30], [31, -30], [-31, 30], [31, 30]].forEach(function (p, i) {
    hideBox(map, p[0], p[1], 1.9, 1.9, 6.0, 0);
    hideBox(map, p[0], p[1], 2.5, 2.5, 0.4, 6.0);
    var x = p[0], z = p[1], hh = 5.6 + (i % 3) * 0.7;
    mCyl(A, x, z, 0, 0.45, 1.45, 1.3, 8, cA('#bfeaff'), 12, 0.45, true, false);
    mCyl(A, x, z, 0.45, hh * 0.62, 1.12, 0.86, 6, cA('#5fe0ff', 1), 12, 0.45, false, false);
    mCyl(A, x, z, hh * 0.62, hh, 0.86, 0.06, 6, cA('#c7f8ff', 2), 12, 0.45, false, false);
    mCyl(A, x + 1.0, z - 0.7, 0, hh * 0.55, 0.62, 0.30, 5, cA('#9d7bff', 1), 12, 0.5, false, false);
    mCyl(A, x - 0.9, z + 0.8, 0, hh * 0.42, 0.5, 0.22, 5, cA('#a8c8ff', 1), 12, 0.5, false, false);
    mSphere(A, x, hh + 0.15, z, 0.3, 3, 6, cA('#ffffff', 2), FLAT, 1);
    mRing(A, x, z, 0.5, 1.5, 2.0, 14, cA('#5fffc4', 1), FLAT, 0);
  });
  // glowing ring boxes around the frozen lake → smooth emissive ring
  var ringHidden = 0;
  for (var ri = 0; ri < map.boxes.length; ri++) {
    var bb = map.boxes[ri];
    if (!bb.dv && bb.h <= 0.1 && bb.tile === 6 && Math.abs(bb.w - 0.42) < 0.05 && Math.abs(bb.d - 0.42) < 0.05 && Math.abs(bb.y) < 0.05) { bb.dv = 1; ringHidden++; }
  }
  if (ringHidden) mRing(A, 0, 0, 0.085, 8.2, 8.6, 48, cA('#5fe0ff', 2), FLAT, 0);
  // ice cover walls → rounded ice capsules with a snow tube on top
  [[-9, -9, 6.4, 1.3], [9, 9, 6.4, 1.3], [9, -9, 1.3, 6.4], [-9, 9, 1.3, 6.4],
   [-26, 6, 1.3, 6.0], [26, -6, 1.3, 6.0], [6, 26, 6.0, 1.3], [-6, -26, 6.0, 1.3],
   [-30, 16, 4.6, 1.3], [30, -16, 4.6, 1.3]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.5, 0);
    hideBox(map, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.2, 1.5);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.5, '#9fe2f7', null, 12, { segs: 10, bands: [null, '#5fe0ff'] });
    var alongX = c[2] >= c[3], len = alongX ? c[2] : c[3], hl = Math.max(0, len * 0.5 - 0.5);
    mCylBetween(A, c[0] - (alongX ? hl : 0), 1.62, c[1] - (alongX ? 0 : hl), c[0] + (alongX ? hl : 0), 1.62, c[1] + (alongX ? 0 : hl), 0.2, 0.2, 8, cA('#f2fbff'), 11, 0.5);
  });
  // 8 snow pines → hide boxy trunks/crowns, draw round snow pines only
  [[-33, -7, 1.05], [-35, 10, 1.17], [33, 7, 1.29], [35, -10, 1.05], [-16, 33, 1.17], [16, -33, 1.29], [-8, 34, 1.05], [8, -34, 1.17]].forEach(function (t) {
    var x = t[0], z = t[1], s = t[2];
    hideBox(map, x, z, 0.55 * s, 0.55 * s, 2.2 * s, 0);
    hideBox(map, x, z, 2.8 * s, 2.8 * s, 1.4 * s, 2.0 * s);
    hideBox(map, x, z, 2.0 * s, 2.0 * s, 1.2 * s, 3.3 * s);
    hideBox(map, x, z, 1.1 * s, 1.1 * s, 1.0 * s, 4.4 * s);
  });
  // 6 crystal shard clusters → faceted spires
  [[-20, -30], [20, 30], [-34, -14], [34, 14], [-14, 20], [14, -20]].forEach(function (p, i) {
    var h = 1.8 + (i % 3) * 0.5;
    hideBox(map, p[0], p[1], 1.4, 1.4, h, 0);
    hideBox(map, p[0], p[1], 0.7, 0.7, 1.2, 1.8);
    mCyl(A, p[0], p[1], 0, h, 0.8, 0.34, 5, cA(i % 2 ? '#5fe0ff' : '#9d7bff', 1), 12, 0.5, false, false);
    mCyl(A, p[0], p[1], h, h + 1.1, 0.34, 0.02, 5, cA('#e6fbff', 2), FLAT, 0.5, false, false);
    mCyl(A, p[0] + 0.85, p[1] + 0.5, 0, h * 0.62, 0.45, 0.18, 5, cA('#9fe2f7', 1), 12, 0.5, false, false);
  });
  return true;
}

/* ============================== v18.0 — CYBER DOJO ============================== */
function trCyberdojo(A, map, o) {
  // central holo pillar
  var b0 = hideBox(map, 0, 0, 1.8, 1.8, 8.4, 0.48)[0];
  if (!b0) return false;
  // round cyber dohyo platform
  hideBox(map, 0, 0, 13, 13, 0.4, 0);
  hideBox(map, 0, 0, 13.3, 13.3, 0.12, 0.4);
  hideBox(map, 0, 0, 11.0, 11.0, 0.08, 0.4);
  mCyl(A, 0, 0, 0, 0.4, 6.2, 6.1, 28, cA('#2c2066'), 12, 0.4, true, false);
  mRing(A, 0, 0, 0.41, 5.72, 6.15, 32, cA('#2de2ff', 2), FLAT, 0);
  mCyl(A, 0, 0, 0.4, 0.5, 5.3, 5.25, 24, cA('#3a2a80'), 12, 0.4, true, false);
  mRing(A, 0, 0, 0.52, 3.6, 4.0, 24, cA('#ff3b55', 2), FLAT, 0);
  mRing(A, 0, 0, 0.525, 1.8, 2.05, 20, cA('#ffe066', 1), FLAT, 0);
  hideBox(map, 0, 0, 2.2, 2.2, 0.5, 2.4).forEach(function (b) { b.dv = 1; });
  hideBox(map, 0, 0, 2.2, 2.2, 0.5, 4.6).forEach(function (b) { b.dv = 1; });
  hideBox(map, 0, 0, 2.2, 2.2, 0.5, 6.8).forEach(function (b) { b.dv = 1; });
  hideBox(map, 0, 0, 1.4, 1.4, 1.0, 8.93).forEach(function (b) { b.dv = 1; });
  mCyl(A, 0, 0, 0.48, 8.9, 1.15, 0.8, 12, cA('#2a1d5e'), 8, 0.45, false, false);
  mRing(A, 0, 0, 2.68, 1.05, 1.45, 16, cA('#2de2ff', 2), FLAT, 0);
  mRing(A, 0, 0, 4.88, 1.05, 1.45, 16, cA('#ff3355', 2), FLAT, 0);
  mRing(A, 0, 0, 7.08, 1.0, 1.35, 16, cA('#2de2ff', 2), FLAT, 0);
  mCyl(A, 0, 0, 8.9, 9.6, 0.85, 0.55, 12, cA('#eaf6ff', 1), FLAT, 0.4, true, false);
  mSphere(A, 0, 9.95, 0, 0.55, 4, 10, cA('#ff3355', 2), FLAT, 1);
  // 4 giant neon torii gates → curved torii + glow rings on each post
  [[0, -24, 'x', 9.5, 6.6, 1.0], [0, 24, 'x', 9.5, 6.6, 1.0], [-24, 0, 'z', 9.5, 6.6, 1.0], [24, 0, 'z', 9.5, 6.6, 1.0]].forEach(function (g) {
    var cx = g[0], cz = g[1], along = g[2], span = g[3], h = g[4], th = g[5];
    hideArchBoxes(map, cx, cz, along, span, h, th);
    if (along === 'x') {
      hideBox(map, cx, cz, span + th + 1.0, th + 0.3, 0.42, h + 0.85);
      hideBox(map, cx, cz, span + th + 1.3, th + 0.42, 0.2, h + 1.27);
      hideBox(map, cx, cz, span * 0.5, th * 0.6, 0.5, h + 0.3);
    } else {
      hideBox(map, cx, cz, th + 0.3, span + th + 1.0, 0.42, h + 0.85);
      hideBox(map, cx, cz, th + 0.42, span + th + 1.3, 0.2, h + 1.27);
      hideBox(map, cx, cz, th * 0.6, span * 0.5, 0.5, h + 0.3);
    }
    toriiDeco(A, cx, cz, along, span, h, th, '#e2263c', '#8f1a2c', '#140e2c');
    var ux = along === 'x' ? 1 : 0, uz = along === 'x' ? 0 : 1, Ru = span * 0.5;
    [-1, 1].forEach(function (s) {
      var px = cx + ux * Ru * s, pz = cz + uz * Ru * s;
      mRing(A, px, pz, 1.1, 0.5, 0.72, 12, cA('#2de2ff', 2), FLAT, 0);
      mRing(A, px, pz, 3.9, 0.46, 0.68, 12, cA('#ff3355', 2), FLAT, 0);
      mRing(A, px, pz, 6.4, 0.42, 0.62, 12, cA('#2de2ff', 2), FLAT, 0);
    });
  });
  // 4 corner pavilions → round posts + curved tiled roofs (rotated 4-sided tiers)
  [[-31, -31], [31, -31], [-31, 31], [31, 31]].forEach(function (p) {
    var x = p[0], z = p[1];
    hideBox(map, x, z, 9.8, 9.8, 0.45, 3.75);
    hideBox(map, x, z, 7.6, 7.6, 0.55, 4.2);
    hideBox(map, x, z, 5.0, 5.0, 0.6, 4.75);
    hideBox(map, x, z, 2.4, 2.4, 0.5, 5.35);
    hideBox(map, x, z, 3.0, 0.55, 0.32, 5.85);
    hideBox(map, x, z, 0.55, 3.0, 0.32, 5.85);
    [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]].forEach(function (o) {
      hideBox(map, x + o[0], z + o[1], 1.0, 1.0, 3.4, 0.35);
      mCyl(A, x + o[0], z + o[1], 0.35, 3.75, 0.44, 0.4, 10, cA('#e2263c'), 0, 0.5, false, false);
      mRing(A, x + o[0], z + o[1], 0.42, 0.44, 0.6, 10, cA('#140e2c'), FLAT, 0);
    });
    mCyl(A, x, z, 3.75, 4.22, 9.8 / 1.41421, 7.6 / 1.41421, 4, cA('#2e2a66'), 8, 0.45, false, false, 0, TP, PI / 4);
    mCyl(A, x, z, 4.22, 4.78, 7.6 / 1.41421, 5.0 / 1.41421, 4, cA('#3a367a'), 8, 0.45, false, false, 0, TP, PI / 4);
    mCyl(A, x, z, 4.78, 5.34, 5.0 / 1.41421, 2.4 / 1.41421, 4, cA('#2e2a66'), 8, 0.45, false, false, 0, TP, PI / 4);
    mCyl(A, x, z, 5.34, 5.9, 2.4 / 1.41421, 0.05, 4, cA('#3a367a'), 8, 0.45, true, false, 0, TP, PI / 4);
    [-1, 1].forEach(function (s) {
      mCylBetween(A, x - 4.75, 3.82, z + s * 4.75, x + 4.75, 3.82, z + s * 4.75, 0.2, 0.2, 7, cA('#f5c542', 1), FLAT, 0.5);
      mCylBetween(A, x + s * 4.75, 3.82, z - 4.75, x + s * 4.75, 3.82, z + 4.75, 0.2, 0.2, 7, cA('#f5c542', 1), FLAT, 0.5);
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s3) {
      mSphere(A, x + s3[0] * 4.75, 4.05, z + s3[1] * 4.75, 0.26, 3, 6, cA('#ffe066', 2), FLAT, 1);
    });
    mCylBetween(A, x - 1.0, 5.95, z, x + 1.0, 5.95, z, 0.22, 0.22, 7, cA('#f5c542', 1), FLAT, 0.5);
    mSphere(A, x, 6.3, z, 0.3, 3, 7, cA('#ff3355', 2), FLAT, 1);
  });
  // 4 neon drum pillars
  [[-14, -14], [14, -14], [-14, 14], [14, 14]].forEach(function (p, i) {
    hideBox(map, p[0], p[1], 1.8, 1.8, 3.0, 0);
    hideBox(map, p[0], p[1], 2.2, 2.2, 0.36, 3.0);
    var col = i % 2 ? '#2de2ff' : '#e2263c';
    mCyl(A, p[0], p[1], 0, 0.4, 1.25, 1.1, 12, cA('#1b1238'), 12, 0.45, true, false);
    mCyl(A, p[0], p[1], 0.4, 2.9, 1.0, 0.95, 12, cA('#2a1d5e'), 12, 0.45, false, false);
    mCyl(A, p[0], p[1], 2.9, 3.36, 0.95, 1.25, 12, cA(col, 2), FLAT, 0.4, true, false);
    mRing(A, p[0], p[1], 1.2, 0.99, 1.06, 14, cA(col, 2), FLAT, 0);
    mRing(A, p[0], p[1], 2.2, 0.97, 1.03, 14, cA('#ffe066', 1), FLAT, 0);
    mSphere(A, p[0], 3.6, p[1], 0.24, 3, 6, cA('#ffe066', 2), FLAT, 1);
  });
  // 8 laser-lacquer barriers → rounded capsules with alternating neon bands
  [[-8, -8, 5.0, 1.3, '#2de2ff'], [8, 8, 5.0, 1.3, '#e2263c'], [8, -8, 1.3, 5.0, '#e2263c'], [-8, 8, 1.3, 5.0, '#2de2ff'],
   [-27, 14, 1.3, 6.0, '#a06bff'], [27, -14, 1.3, 6.0, '#a06bff'], [14, 27, 6.0, 1.3, '#ffe066'], [-14, -27, 6.0, 1.3, '#ffe066']].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], 1.5, 0);
    hideBox(map, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.2, 1.5);
    var alongX = c[2] >= c[3], len = alongX ? c[2] : c[3], nSt = Math.max(2, Math.round(len / 1.1));
    var bands = []; for (var bi = 0; bi < nSt; bi++) bands.push(bi % 2 ? null : c[4]);
    capsuleWall(A, c[0], c[1], c[2], c[3], 1.5, '#2b1b52', null, 12, { segs: 10, bands: bands });
  });
  // 8 floating night lanterns → glowing orbs
  [[-18, -18], [18, -18], [-18, 18], [18, 18], [0, -11], [0, 11], [-11, 0], [11, 0]].forEach(function (p, i) {
    var y = 6.4 + (i % 3) * 0.5;
    hideBox(map, p[0], p[1], 1.2, 1.2, 1.4, y);
    var col = i % 3 === 0 ? '#ff4d5c' : '#ffd98a';
    mSphere(A, p[0], y + 0.7, p[1], 0.72, 4, 10, cA(col, 2), FLAT, 1, 0.92);
    mRing(A, p[0], p[1], y + 0.02, 0.3, 0.5, 10, cA('#ffe066', 1), FLAT, 0);
    mCyl(A, p[0], p[1], y - 0.5, y, 0.06, 0.3, 6, cA('#2a1d5e'), FLAT, 0.5, false, false);
    mSphere(A, p[0], y - 0.55, p[1], 0.13, 2, 5, cA('#ffe066', 2), FLAT, 1);
  });
  return true;
}

var TRANSFORMS = {
  arena: trArena, crossroads: trCrossroads, starship: trStarship, warehouse: trWarehouse,
  rooftop: trRooftop, desert: trDesert, snow: trSnow, lava: trLava, playground: trPlayground,
  castle: trCastle, station: trStation, dock: trDock, stadium: trStadium, library: trLibrary,
  factory: trFactory, temple: trTemple, arcade: trArcade, canyon: trCanyon, mall: trMall,
  dojo: trDojo, orbital: trOrbital, skycastle: trSkycastle, sakura: trSakura, neoncity: trNeoncity,
  pirateship: trPirateship, space: trSpace, candy: trCandy, ancient: trAncient,
  glacier: trGlacier, cyberdojo: trCyberdojo
};

/* ============================================================
   BACKDROPS PER MAP (world identity from afar)
   ============================================================ */
var BACKS = {
  arena: function (A, m) { cityRing(A, m.half, { seed: 11, n: 22, cols: ['#4f6a8f', '#5b789d', '#46608a', '#647fa5'], win: '#fff1c4', winEm: 1, hMin: 12, hMax: 26 }); },
  crossroads: function (A, m) { cityRing(A, m.half, { seed: 22, n: 30, cols: ['#4a586e', '#3a475e', '#55647c', '#2f3b4e'], win: '#ffd9a0', hMin: 18, hMax: 44, wMax: 8, spire: '#ffd34d' }); },
  starship: function (A, m) {
    cloudRing(A, m.half, { seed: 3, n: 10, col: '#5f7fd8', yMin: 16, yMax: 30, r: 6 });
    for (var i = 0; i < 10; i++) { var a = i / 10 * TP, r = m.half + 40 + (i % 3) * 14; mSphere(A, Math.cos(a) * r, 10 + (i % 3) * 8, Math.sin(a) * r, 3 + (i % 3), 3, 6, cA('#8fa8e8', 0), FLAT, 1); }
  },
  warehouse: function (A, m) { cityRing(A, m.half, { seed: 5, n: 16, d0: 12, d1: 30, cols: ['#c8b48c', '#d9c7a2', '#b7a37c'], hMin: 8, hMax: 16, wMax: 9 }); },
  rooftop: function (A, m) { cityRing(A, m.half, { seed: 8, n: 26, d0: 12, d1: 36, cols: ['#2d3a5c', '#35446c', '#42527a'], win: '#ffe9a0', winEm: 1, hMin: 20, hMax: 46, spire: '#ff5ac8' }); },
  desert: function (A, m) { mountainRing(A, m.half, { seed: 13, n: 14, cols: ['#d9b06a', '#c49a55', '#e2c084'], hMin: 12, hMax: 30, rMin: 16, rMax: 30 }); },
  snow: function (A, m) { mountainRing(A, m.half, { seed: 6, n: 14, cols: ['#d6ecff', '#c2e2f7'], snow: '#ffffff', hMin: 16, hMax: 40, rMin: 16, rMax: 30 }); cloudRing(A, m.half, { seed: 9, n: 10, col: '#ffffff', yMin: 18, yMax: 30 }); },
  lava: function (A, m) { mountainRing(A, m.half, { seed: 4, n: 12, cols: ['#3a2430', '#472a38', '#2c1f28'], hMin: 14, hMax: 36, rMin: 16, rMax: 28 }); for (var i = 0; i < 9; i++) { var a = i / 9 * TP + 0.3, r = m.half + 30 + (i % 3) * 12; mCyl(A, Math.cos(a) * r, Math.sin(a) * r, 0, 6 + (i % 3) * 5, 2.4, 0.8, 8, cA('#55303f'), FLAT, 0.3, false, false); mCyl(A, Math.cos(a) * r, Math.sin(a) * r, 6 + (i % 3) * 5, 7 + (i % 3) * 5, 1.0, 0.7, 8, cA('#ff7a2e', 2), FLAT, 0.4, true, false); } },
  playground: function (A, m) { hillRing(A, m.half, { seed: 15, n: 12, cols: ['#8fd98f', '#a6e2a6', '#7fcf7f'], hMin: 4, hMax: 9, rMin: 12, rMax: 20 }); forestRing(A, m.half, { seed: 16, n: 22, cols: ['#58cc70', '#43bd5e', '#74dc88'], d0: 10, d1: 24, s: 2.6 }); },
  castle: function (A, m) { forestRing(A, m.half, { seed: 21, n: 26, cols: ['#3f7d4f', '#2f6b42', '#4f8f5f'], d0: 10, d1: 30, s: 3.0 }); mountainRing(A, m.half, { seed: 23, n: 10, cols: ['#8fa3ad', '#7b8f99'], hMin: 12, hMax: 24, rMin: 14, rMax: 24, d0: 40, d1: 70 }); },
  station: function (A, m) {},
  dock: function (A, m) {
    cityRing(A, m.half, { seed: 30, n: 14, d0: 40, d1: 70, cols: ['#8fb2c9', '#a9c2d6'], hMin: 10, hMax: 26 });
    for (var i = 0; i < 4; i++) { var a = 0.9 + i * 0.55, r = m.half + 30 + (i % 2) * 16, x = Math.cos(a) * r, z = Math.sin(a) * r; mCylBetween(A, x - 8, 2.2, z, x + 8, 1.6, z, 2.6, 2.2, 10, cA(i % 2 ? '#c25b3f' : '#2f6fd6'), 1, 0.3); }
  },
  stadium: function (A, m) { cityRing(A, m.half, { seed: 33, n: 18, d0: 16, d1: 38, cols: ['#a9ccf2', '#bcd6f4'], win: '#ffffff', winEm: 1, hMin: 10, hMax: 24 }); },
  library: function (A, m) {},
  factory: function (A, m) { cityRing(A, m.half, { seed: 41, n: 14, cols: ['#8a94a8', '#9aa4b8', '#6f7989'], hMin: 10, hMax: 22 }); for (var i = 0; i < 5; i++) { var a = i / 5 * TP + 0.7, r = m.half + 26 + (i % 2) * 10; mCyl(A, Math.cos(a) * r, Math.sin(a) * r, 0, 14 + (i % 3) * 6, 1.8, 1.2, 9, cA('#c9d2dc'), FLAT, 0.3, false, false); } },
  temple: function (A, m) { forestRing(A, m.half, { seed: 51, n: 26, cols: ['#3f8a4a', '#2f7d3f', '#4f9e5e'], d0: 10, d1: 34, s: 3.4 }); hillRing(A, m.half, { seed: 52, n: 8, cols: ['#7d8b63'], hMin: 5, hMax: 10, d0: 40, d1: 60 }); },
  arcade: function (A, m) {},
  canyon: function (A, m) { mountainRing(A, m.half, { seed: 61, n: 14, cols: ['#b85c3a', '#9a4730', '#d47a4d'], hMin: 18, hMax: 44, rMin: 16, rMax: 30 }); },
  mall: function (A, m) {},
  dojo: function (A, m) { mountainRing(A, m.half, { seed: 71, n: 9, cols: ['#7f9ab0', '#93aec4'], snow: '#ffffff', hMin: 20, hMax: 40, rMin: 18, rMax: 34, d0: 40, d1: 78 }); forestRing(A, m.half, { seed: 72, n: 14, cols: ['#3f7d4f', '#4f8f5f'], d0: 12, d1: 30, s: 3.0 }); },
  orbital: function (A, m) {
    for (var i = 0; i < 14; i++) { var a = i / 14 * TP, r = m.half + 30 + (i % 3) * 18; mSphere(A, Math.cos(a) * r, 8 + (i % 3) * 7, Math.sin(a) * r, 2.4 + (i % 3) * 1.2, 3, 7, cA(i % 2 ? '#39e6ff' : '#b26bff', 1), FLAT, 1); }
    mRing(A, 0, 0, 20, 60, 61, 40, cA('#39e6ff', 1), FLAT, 0);
  },
  skycastle: function (A, m) {
    cloudRing(A, m.half, { seed: 81, n: 16, col: '#ffffff', yMin: -8, yMax: 6, r: 7 });
    cloudRing(A, m.half, { seed: 82, n: 12, col: '#f2faff', yMin: 14, yMax: 26, r: 6 });
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * TP + 0.4, r = m.half + 34 + (i % 2) * 18, y = 8 + (i % 3) * 9;
      var x = Math.cos(a) * r, z = Math.sin(a) * r, s = 7 + (i % 3) * 3;
      mCyl(A, x, z, y - s * 1.3, y, 0.5, s, 14, cA('#cfe3f8'), 17, 0.15, false, false);
      mDisc(A, x, z, y + 0.05, s, 16, cA('#f3fbff'), 16, 0.12);
      mDisc(A, x, z, y + 0.08, s * 0.8, 14, cA('#ffffff'), 18, 0.12);
      mCyl(A, x + s * 0.3, z - s * 0.2, y, y + s * 0.8, s * 0.2, 0, 6, cA('#9bd8ff', 1), FLAT, 0.12, false, false);
    }
  },
  sakura: function (A, m) {
    mountainRing(A, m.half, { seed: 91, n: 10, cols: ['#9fb8d0', '#b7ccdd'], snow: '#ffffff', hMin: 24, hMax: 46, rMin: 18, rMax: 34, d0: 42, d1: 80 });
    forestRing(A, m.half, { seed: 92, n: 20, cols: ['#ff9ec4', '#ffb7d5', '#ffd1e3'], d0: 9, d1: 26, s: 2.8 });
    cloudRing(A, m.half, { seed: 93, n: 8, col: '#ffffff', yMin: 16, yMax: 26, r: 6 });
  },
  neoncity: function (A, m) { cityRing(A, m.half, { seed: 95, n: 30, d0: 10, d1: 40, cols: ['#1c2444', '#253058', '#2d3a66'], win: '#ff5fa8', winEm: 1, hMin: 22, hMax: 52, wMax: 8, spire: '#39e6ff' }); },
  training: function (A, m) { hillRing(A, m.half, { seed: 97, n: 10, cols: ['#8fd98f', '#a6e2a6'], hMin: 4, hMax: 8, rMin: 12, rMax: 18 }); forestRing(A, m.half, { seed: 98, n: 14, cols: ['#58cc70', '#43bd5e'], d0: 10, d1: 22, s: 2.6 }); },
  pirateship: function (A, m) {
    // rolling ocean swells + distant islands + drifting clouds
    hillRing(A, m.half, { seed: 111, n: 26, cols: ['#2f86c4', '#3a96d4', '#2478b4'], hMin: 1.2, hMax: 3.2, rMin: 14, rMax: 26, d0: 8, d1: 60, y: -2.2 });
    cloudRing(A, m.half, { seed: 112, n: 10, col: '#ffffff', yMin: 16, yMax: 28, r: 6 });
    for (var i = 0; i < 4; i++) {
      var a = 0.8 + i * 1.45, r = m.half + 46 + (i % 2) * 24, isx = Math.cos(a) * r, isz = Math.sin(a) * r, s = 6 + (i % 3) * 2.5;
      mCyl(A, isx, isz, -2, 1.2, s * 1.5, s * 0.9, 12, cA('#e0cf9a'), 11, 0.2, true, false);
      mSphere(A, isx, 2.4, isz, s * 0.5, 4, 8, cA('#4f9e5e'), FLAT, 0.8, 0.4);
      mSphere(A, isx + s * 0.3, 4.2, isz, s * 0.25, 3, 6, cA('#6fc07e'), FLAT, 0.9, 0.3);
    }
  },
  space: function (A, m) {
    // giant Earth curve + glowing atmosphere rim + moon
    mSphere(A, 0, 46, -330, 150, 8, 20, cA('#2f6fd8'), FLAT, 1.0, 0.5);
    mSphere(A, 0, 46, -330, 151.5, 3, 20, cA('#7fd0ff', 1), FLAT, 1.0, 0.5);
    for (var i = 0; i < 8; i++) {
      var a = i * 0.8 + 0.4, rr2 = 70 + (i % 3) * 24;
      mSphere(A, Math.cos(a) * rr2, 60 + (i % 4) * 22, -300 + Math.sin(a) * rr2 * 0.5, 22 + (i % 3) * 10, 3, 10, cA('#eaf6ff', 1), FLAT, 0.3, 0.5);
    }
    mSphere(A, 210, 120, -260, 16, 4, 12, cA('#cfd8e8'), FLAT, 1.0);
    for (var k = 0; k < 12; k++) { var ka = k / 12 * TP, kr = m.half + 34 + (k % 3) * 16; mSphere(A, Math.cos(ka) * kr, 10 + (k % 4) * 9, Math.sin(ka) * kr, 1.4 + (k % 3) * 0.8, 3, 6, cA(k % 2 ? '#39e6ff' : '#b26bff', 1), FLAT, 1); }
  },
  candy: function (A, m) {
    cloudRing(A, m.half, { seed: 121, n: 16, col: '#ffffff', yMin: 14, yMax: 30, r: 7 });
    cloudRing(A, m.half, { seed: 122, n: 12, col: '#ffe6f2', yMin: -4, yMax: 6, r: 6 });
    hillRing(A, m.half, { seed: 123, n: 14, cols: ['#ffd1e4', '#d6f5e8', '#fff0d0', '#e6d8ff'], hMin: 6, hMax: 14, rMin: 12, rMax: 22, d0: 20, d1: 54 });
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * TP + 0.3, r = m.half + 30 + (i % 2) * 14, lx = Math.cos(a) * r, lz = Math.sin(a) * r;
      mCyl(A, lx, lz, 0, 14 + (i % 3) * 4, 0.34, 0.28, 8, cA('#fff6fb'), FLAT, 0.3, false, false);
      mSphere(A, lx, 16 + (i % 3) * 4, lz, 2.6 + (i % 2) * 0.8, 4, 10, cA(['#ff5c8a', '#ffe066', '#8fd6ff', '#d6b8ff'][i % 4], 1), FLAT, 1.0, 0.3);
    }
  },
  ancient: function (A, m) {
    mountainRing(A, m.half, { seed: 131, n: 14, cols: ['#5f7a58', '#6f8c64', '#4f6a4c'], hMin: 24, hMax: 54, rMin: 18, rMax: 34, d0: 34, d1: 74, snow: '#e8f6e8' });
    cloudRing(A, m.half, { seed: 132, n: 14, col: '#e6f6ec', yMin: 6, yMax: 16, r: 6 });
    forestRing(A, m.half, { seed: 133, n: 20, cols: ['#3f8a4a', '#2f7d3f', '#4f9e5e'], d0: 10, d1: 30, s: 3.2 });
    // waterfall ribbon on the far mountain (north) + mist at its base
    var wx = 0, wz = -m.half - 44;
    mCyl(A, wx, wz, 8, 40, 2.2, 2.8, 10, cA('#bfe9ff', 1), FLAT, 0.3, false, false);
    mCyl(A, wx, wz, 8, 40, 1.0, 1.4, 8, cA('#f2fbff', 2), FLAT, 0.3, false, false);
    for (var i = 0; i < 6; i++) mSphere(A, wx + (i - 2.5) * 2.4, 6 + (i % 2) * 1.6, wz + 3, 3.0 - Math.abs(i - 2.5) * 0.3, 4, 8, cA('#f2fbff', 1), FLAT, 0.6, 0.3);
    hillRing(A, m.half, { seed: 134, n: 10, cols: ['#6f8c64', '#5f7a58'], hMin: 6, hMax: 12, rMin: 14, rMax: 22, d0: 30, d1: 56, y: 2 });
    // floating golden motes (sacred fireflies)
    for (var k = 0; k < 14; k++) { var ka = k * 0.75, kr = m.half + 18 + (k % 3) * 10; mSphere(A, Math.cos(ka) * kr, 8 + (k % 5) * 4, Math.sin(ka) * kr, 0.5, 3, 6, cA('#ffe066', 2), FLAT, 1); }
  },
  glacier: function (A, m) {
    mountainRing(A, m.half, { seed: 141, n: 14, cols: ['#2f6f96', '#3a84ad', '#27597f'], snow: '#eafcff', hMin: 26, hMax: 56, rMin: 18, rMax: 34, d0: 36, d1: 78 });
    // aurora curtains drifting over the ice ridge
    for (var i = 0; i < 5; i++) {
      var y0 = 42 + i * 3.2, z0 = -m.half - 60 - i * 8, w = 70 - i * 6;
      sweepBeam(A, 0, z0, 1, 0, y0, w, 6 + i, 1.1, i % 2 ? '#5fffc4' : '#9d7bff', 2, 10);
    }
    cloudRing(A, m.half, { seed: 142, n: 10, col: '#cfefff', yMin: 6, yMax: 16, r: 6 });
    // distant ice spires
    for (var k = 0; k < 10; k++) { var a = k / 10 * TP + 0.3, r = m.half + 28 + (k % 3) * 12; mCyl(A, Math.cos(a) * r, Math.sin(a) * r, -2, 14 + (k % 4) * 5, 2.6, 0.3, 6, cA(k % 2 ? '#7fd9f5' : '#b7f6ff', 1), 12, 0.3, false, false); }
  },
  cyberdojo: function (A, m) {
    cityRing(A, m.half, { seed: 151, n: 26, d0: 12, d1: 42, cols: ['#150e33', '#1d1445', '#241a5a'], win: '#ff6f8f', winEm: 1, hMin: 18, hMax: 46, wMax: 8, spire: '#2de2ff' });
    // floating sky lanterns drifting above the rooftops
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * TP + 0.2, r = m.half + 16 + (i % 3) * 12, y = 16 + (i % 4) * 6;
      mSphere(A, Math.cos(a) * r, y, Math.sin(a) * r, 1.0 + (i % 2) * 0.5, 4, 8, cA(i % 3 === 0 ? '#ff6f8f' : '#ffd98a', 2), FLAT, 1);
    }
    mountainRing(A, m.half, { seed: 152, n: 10, cols: ['#2a1d5e', '#33246b'], hMin: 26, hMax: 52, rMin: 20, rMax: 34, d0: 54, d1: 96 });
  }
};

/* ============================================================
   v19.0 — THIRD CURVED-DETAIL PASS (arena · crossroads · warehouse · snow · canyon · station · arcade · space)
   Every block only hides boxy cover boxes (dv:1) and redraws round geometry — collision boxes untouched.
   ============================================================ */
function r3Drum(A, x, z, y0, h, r, hex, tile, ringHex) {
  var y1 = y0 + h, capH = Math.min(r * 0.5, 0.42), topR = r * 0.96, tl = tile == null ? FLAT : tile;
  mCyl(A, x, z, y0, y1 - capH, r, topR, 12, cA(hex), tl, 0.45, false, false);
  if (ringHex) mCyl(A, x, z, y1 - capH - 0.24, y1 - capH - 0.08, r * 1.04, r * 1.04, 12, cA(ringHex, 1), FLAT, 0.45, false, false);
  mDome(A, x, z, y1 - capH, topR, capH, 3, 12, cA(mixHex(hex, '#ffffff', 0.14)), tl, 0.45);
}

function r3Arena(A, map) {
  // 12 corner cover walls → rounded marble capsules with team-colour light bands
  [[-13.5, -11.5, 8.5, 1.3, 1.7, '#3d8bff'], [-21.5, -5.5, 1.3, 9.0, 1.7, '#3d8bff'], [-8.5, -22.0, 7.0, 1.4, 1.8, '#3d8bff'],
   [-13.5, 11.5, 8.5, 1.3, 1.7, '#3d8bff'], [-21.5, 5.5, 1.3, 9.0, 1.7, '#3d8bff'], [-8.5, 22.0, 7.0, 1.4, 1.8, '#3d8bff'],
   [13.5, -11.5, 8.5, 1.3, 1.7, '#ff4d5c'], [21.5, -5.5, 1.3, 9.0, 1.7, '#ff4d5c'], [8.5, -22.0, 7.0, 1.4, 1.8, '#ff4d5c'],
   [13.5, 11.5, 8.5, 1.3, 1.7, '#ff4d5c'], [21.5, 5.5, 1.3, 9.0, 1.7, '#ff4d5c'], [8.5, 22.0, 7.0, 1.4, 1.8, '#ff4d5c']].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    hideBox(map, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.2, c[4]);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], '#c9d7e6', '#8fa3bd', 0, { bands: [c[5]] });
  });
  // 4 corner halo light bars above the walls → glowing ring fixtures
  [[-24.5, -20.0, '#3d8bff'], [24.5, -20.0, '#ff4d5c'], [-24.5, 20.0, '#3d8bff'], [24.5, 20.0, '#ff4d5c']].forEach(function (c) {
    hideBox(map, c[0], c[1], 5.6, 1.5, 0.2, 3.6);
    mTorus(A, c[0], 3.66, c[1], 1, 0, 0, 1, 2.15, 0.17, 0, TP, 22, 5, cA(c[2], 2), FLAT, 0.4);
    mTorus(A, c[0], 3.66, c[1], 0, 1, 1, 0, 2.15, 0.10, 0, TP, 22, 4, cA('#e8f2ff', 1), FLAT, 0.4);
    mCyl(A, c[0], c[1], 3.58, 3.74, 0.44, 0.36, 10, cA('#57657e'), FLAT, 0.45, true, true);
  });
  // 4 central-stage podiums → round drums with neon base rings
  [[-5.6, 0, '#3d8bff'], [5.6, 0, '#ff4d5c'], [0, -5.6, '#3d8bff'], [0, 5.6, '#ff4d5c']].forEach(function (c) {
    hideBox(map, c[0], c[1], 2.2, 2.2, 0.6, 1.1);
    mCyl(A, c[0], c[1], 1.1, 1.72, 1.04, 0.98, 14, cA('#4a5870'), 12, 0.45, true, false);
    mRing(A, c[0], c[1], 1.76, 0.78, 1.02, 16, cA(c[2], 1), FLAT, 0);
    mRing(A, c[0], c[1], 1.115, 0.94, 1.08, 14, cA(c[2], 1), FLAT, 0);
  });
  // 4 stacked crate towers around the stage → round ammo drums
  [[-6.2, -7.8], [6.2, -7.8], [-6.2, 7.8], [6.2, 7.8]].forEach(function (c) {
    hideBox(map, c[0], c[1], 1.9, 1.9, 1.9, 0);
    hideBox(map, c[0], c[1], 1.6, 1.6, 1.6, 1.9);
    r3Drum(A, c[0], c[1], 0, 1.9, 0.95, '#9db1c7', 2, null);
    r3Drum(A, c[0], c[1], 1.9, 1.6, 0.78, '#7e92a9', 2, '#7fb4ff');
  });
  // 4 corner cover cubes → round drums
  [[-18.2, -16.4], [18.2, -16.4], [-18.2, 16.4], [18.2, 16.4]].forEach(function (c) {
    hideBox(map, c[0], c[1], 2.0, 2.0, 2.0, 0);
    r3Drum(A, c[0], c[1], 0, 2.0, 1.0, '#9db1c7', 2, null);
  });
  // 2 long north/south barriers → capsules with team bands
  [['#3d8bff', -24.5], ['#ff4d5c', 24.5]].forEach(function (c) {
    hideBox(map, 0, c[1], 10.0, 1.4, 1.4, 0);
    capsuleWall(A, 0, c[1], 10.0, 1.4, 1.4, '#b7c6d8', '#3a475c', 0, { bands: [c[0]] });
  });
}

function r3Crossroads(A, map) {
  // 12 boxy park trees → layered round trees
  var TREES = [
    [-36, -36, 0.7, 2.6, 3.4, 1.7, 2.4, 2.4, 1.4, 4.0, 1.3, 1.2, 5.3, 1.26, '#2f7d4f'],
    [-26, -26, 0.6, 2.5, 3.2, 1.6, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1, 1.18, '#37915a'],
    [-36, -26, 0.6, 2.2, 2.8, 1.4, 2.0, 2.0, 1.2, 3.3, 1.1, 1.0, 4.4, 1.04, '#2f7d4f'],
    [-36, 26, 0.7, 2.6, 3.4, 1.7, 2.4, 2.4, 1.4, 4.0, 1.3, 1.2, 5.3, 1.26, '#2f7d4f'],
    [-26, 36, 0.6, 2.5, 3.2, 1.6, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1, 1.18, '#37915a'],
    [-36, 36, 0.6, 2.2, 2.8, 1.4, 2.0, 2.0, 1.2, 3.3, 1.1, 1.0, 4.4, 1.04, '#2f7d4f'],
    [26, -36, 0.7, 2.6, 3.4, 1.7, 2.4, 2.4, 1.4, 4.0, 1.3, 1.2, 5.3, 1.26, '#2f7d4f'],
    [36, -26, 0.6, 2.5, 3.2, 1.6, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1, 1.18, '#37915a'],
    [36, -36, 0.6, 2.2, 2.8, 1.4, 2.0, 2.0, 1.2, 3.3, 1.1, 1.0, 4.4, 1.04, '#2f7d4f'],
    [26, 26, 0.7, 2.6, 3.4, 1.7, 2.4, 2.4, 1.4, 4.0, 1.3, 1.2, 5.3, 1.26, '#2f7d4f'],
    [36, 36, 0.6, 2.5, 3.2, 1.6, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1, 1.18, '#37915a'],
    [26, 36, 0.6, 2.2, 2.8, 1.4, 2.0, 2.0, 1.2, 3.3, 1.1, 1.0, 4.4, 1.04, '#2f7d4f']
  ];
  TREES.forEach(function (t, ti) {
    hideBox(map, t[0], t[1], t[2], t[2], t[3], 0);
    hideBox(map, t[0], t[1], t[4], t[4], t[5], t[6]);
    hideBox(map, t[0], t[1], t[7], t[7], t[8], t[9]);
    hideBox(map, t[0], t[1], t[10], t[10], t[11], t[12]);
    var g = t[14];
    buildRoundTree(A, t[0], t[1], t[13], ti + 4, [g, mixHex(g, '#ffffff', 0.18), mixHex(g, '#000000', 0.1), mixHex(g, '#ffffff', 0.3)]);
  });
  // 4 overhead billboards → curved floating holo-arches with glowing team ring
  [[-21.5, -31, '#2f8bff'], [-21.5, 31, '#ff4655'], [21.5, -31, '#2f8bff'], [21.5, 31, '#ff4655']].forEach(function (g) {
    hideBox(map, g[0], g[1], 0.5, 7.4, 5.2, 2.2);
    hideBox(map, g[0], g[1], 0.2, 6.4, 3.4, 3.0);
    sweepBeam(A, g[0], g[1], 0, 1, 7.15, 3.7, 0.42, 0.28, '#2a3446', 0, 6);
    sweepBeam(A, g[0], g[1], 0, 1, 2.45, 3.7, 0.36, 0.24, '#2a3446', 0, 6);
    mTorus(A, g[0], 4.8, g[1], 0, 1, 1, 0, 2.2, 0.17, 0, TP, 20, 5, cA(g[2], 1), FLAT, 0.4);
    mSphere(A, g[0], 4.8, g[1], 0.55, 4, 10, cA(mixHex(g[2], '#ffffff', 0.35), 2), FLAT, 1);
  });
  // 4 statue plinths → round stone drums with golden crowns and capsule steps
  [[-34.5, -34.5], [-34.5, 34.5], [34.5, -34.5], [34.5, 34.5]].forEach(function (p) {
    hideBox(map, p[0], p[1], 8.0, 8.0, 2.2, 0);
    hideBox(map, p[0], p[1], 8.2, 8.2, 0.2, 2.2);
    mCyl(A, p[0], p[1], 0, 2.24, 3.95, 3.78, 18, cA('#2a3446'), 12, 0.35, false, false);
    mRing(A, p[0], p[1], 2.28, 3.3, 3.82, 20, cA('#ffd34d', 1), FLAT, 0);
    mDisc(A, p[0], p[1], 2.24, 3.3, 18, cA('#3a475c'), 12, 0.3);
    mCyl(A, p[0], p[1], 2.24, 2.9, 1.15, 0.9, 14, cA('#3a475c'), 12, 0.4, true, false);
    mSphere(A, p[0], 3.15, p[1], 0.5, 4, 10, cA('#ffd34d', 2), FLAT, 1);
  });
  for (var ci = 0; ci < map.boxes.length; ci++) {
    var sb = map.boxes[ci];
    if (!sb.dv && sb.color === '#8d9bb0' && sb.tile === 1 && Math.abs(sb.w - 3.2) < 0.08 && Math.abs(sb.d - 0.9) < 0.08) {
      hideBox(map, sb.x, sb.z, sb.w, sb.d, sb.h, 0);
      capsuleWall(A, sb.x, sb.z, sb.w, sb.d, sb.h, '#8d9bb0', null, 1, {});
    }
  }
  // 4 floating corner beacons → glowing orbs on capsule housings
  [[-10.4, -10.4, '#3ee07a'], [-10.4, 10.4, '#ff5a4d'], [10.4, -10.4, '#3ee07a'], [10.4, 10.4, '#ff5a4d']].forEach(function (c) {
    hideBox(map, c[0], c[1], 0.9, 0.9, 0.9, 4.2);
    hideBox(map, c[0], c[1], 0.5, 0.5, 0.4, 4.3);
    mSphere(A, c[0], 4.62, c[1], 0.46, 4, 10, cA(c[2], 2), FLAT, 1);
    mRing(A, c[0], c[1], 4.34, 0.42, 0.62, 12, cA(c[2], 1), FLAT, 0);
  });
  // 4 park benches → capsule benches
  [[-26, -36], [-26, 26], [36, -36], [36, 26]].forEach(function (p) {
    hideBox(map, p[0], p[1], 3.4, 0.8, 0.6, 0);
    capsuleWall(A, p[0], p[1], 3.4, 0.8, 0.6, '#a9743e', '#6b4a2a', 2, {});
  });
  // 4 central plaza beacon towers → round columns with floating gold halos
  [[-6, -6, '#3ee07a'], [6, -6, '#3ee07a'], [-6, 6, '#ff5a4d'], [6, 6, '#ff5a4d']].forEach(function (p) {
    hideBox(map, p[0], p[1], 2.9, 2.9, 0.5, 0);
    hideBox(map, p[0], p[1], 1.1, 1.1, 3.8, 0.5);
    hideBox(map, p[0], p[1], 3.1, 3.1, 0.4, 9.6);
    mCyl(A, p[0], p[1], 0, 0.55, 1.45, 1.35, 14, cA('#2a3446'), 12, 0.4, true, false);
    column(A, p[0], p[1], 0.62, 4.4, '#2a3446', 12, '#ffd34d', 2);
    mSphere(A, p[0], 4.85, p[1], 0.36, 4, 10, cA(p[2], 2), FLAT, 1);
    mTorus(A, p[0], 9.75, p[1], 1, 0, 0, 1, 1.55, 0.18, 0, TP, 20, 5, cA('#ffd34d', 2), FLAT, 0.4);
  });
}

function r3Warehouse(A, map) {
  // 4 storage racks: shelf decks → long rounded orange pipes with end spheres
  [[-32, -24], [-32, 24], [32, -24], [32, 24]].forEach(function (p) {
    [0.3, 2.6, 4.9].forEach(function (y) {
      hideBox(map, p[0], p[1], 6.2, 30.0, 0.3, y);
      mCylBetween(A, p[0], y + 0.16, p[1] - 14.7, p[0], y + 0.16, p[1] + 14.7, 0.18, 0.18, 8, cA('#ff9b3d'), 1, 0.5);
      mSphere(A, p[0], y + 0.16, p[1] - 14.7, 0.24, 3, 7, cA('#ffb35c'), 1, 1.0);
      mSphere(A, p[0], y + 0.16, p[1] + 14.7, 0.24, 3, 7, cA('#ffb35c'), 1, 1.0);
    });
  });
  // 12 rack dividers → rounded pipe frames
  [[-32, -29], [-32, -19], [-32, -9], [-32, 9], [-32, 19], [-32, 29], [32, -29], [32, -19], [32, -9], [32, 9], [32, 19], [32, 29]].forEach(function (p) {
    hideBox(map, p[0], p[1], 6.4, 0.5, 6.9, 0);
    mCyl(A, p[0] - 3.05, p[1], 0, 6.75, 0.26, 0.22, 8, cA('#5c7391'), 1, 0.5, false, false);
    mCyl(A, p[0] + 3.05, p[1], 0, 6.75, 0.26, 0.22, 8, cA('#5c7391'), 1, 0.5, false, false);
    mCylBetween(A, p[0] - 3.1, 6.68, p[1], p[0] + 3.1, 6.68, p[1], 0.28, 0.28, 8, cA('#5c7391'), 1, 0.5);
    mCylBetween(A, p[0] - 3.08, 3.45, p[1], p[0] + 3.08, 3.45, p[1], 0.16, 0.16, 7, cA('#43566e'), 1, 0.5);
    mSphere(A, p[0] - 3.05, 6.75, p[1], 0.3, 3, 7, cA('#8aa1bd'), 1, 1.0);
    mSphere(A, p[0] + 3.05, 6.75, p[1], 0.3, 3, 7, cA('#8aa1bd'), 1, 1.0);
  });
  // rack crates + center crate stacks → round barrels (1.4~2.0 m cubes)
  for (var i = 0; i < map.boxes.length; i++) {
    var b = map.boxes[i];
    if (b.dv) continue;
    if (b.tile === 2 && b.h >= 1.4 && b.h <= 2.0 && Math.abs(b.w - b.d) < 0.15 && b.w >= 1.4 && b.w <= 2.05 && b.color !== '#6b4a44') {
      hideBox(map, b.x, b.z, b.w, b.d, b.h, b.y || 0);
      r3Drum(A, b.x, b.z, b.y || 0, b.h, b.w * 0.47, b.color, 2, null);
    }
  }
  // 8 coloured container walls → rounded capsules (one stacked teal+gold pair)
  [[-11, -9, 2.9, 9.0, 2.9, '#ff5a4d', '#ffc93c'], [-9.6, -3.5, 7.0, 2.9, 2.7, '#3f8bff', '#ffc93c'],
   [11, 9, 2.9, 9.0, 2.9, '#2ec9b5', '#ffc93c'], [9.6, 3.5, 7.0, 2.9, 2.7, '#ff5a4d', '#ffc93c'],
   [-15, 12, 8.0, 2.9, 2.8, '#2ec9b5', '#ffc93c'], [15, -12, 8.0, 2.9, 2.8, '#3f8bff', '#ffc93c'],
   [-22, 4, 2.9, 6.0, 2.8, '#ffc93c', '#ff5a4d'], [22, -4, 2.9, 6.0, 2.8, '#ff5a4d', '#ffc93c']].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    hideBox(map, c[0], c[1], c[2] + 0.2, c[3] + 0.2, 0.2, c[4]);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], c[5], '#e8eef5', 3, { bands: [c[6]] });
  });
  // stacked gold container on the teal one
  hideBox(map, 11, 9, 3.0, 9.2, 2.7, 2.9);
  capsuleWall(A, 11, 9, 3.0, 9.2, 2.7, '#ffc93c', '#e8eef5', 3, { bands: ['#ff5a4d'], y0: 2.9 });
  // base trims on the red wall
  hideBox(map, -11, -9, 2.9, 9.0, 0.4, 0);
  hideBox(map, -11, -9, 3.1, 9.1, 0.2, 0.4);
  // crane trolley + hook block → rounded trolley capsule and glowing hook sphere
  hideBox(map, 4.0, -17.5, 3.0, 2.2, 1.4, 7.3);
  hideBox(map, 4.0, -17.5, 1.8, 1.8, 1.5, 3.5);
  mCylBetween(A, 2.7, 7.9, -17.5, 5.3, 7.9, -17.5, 0.62, 0.62, 10, cA('#ffc93c'), 1, 0.5);
  mSphere(A, 2.7, 7.9, -17.5, 0.7, 3, 8, cA('#e8b32a'), 1, 1.0);
  mSphere(A, 5.3, 7.9, -17.5, 0.7, 3, 8, cA('#e8b32a'), 1, 1.0);
  mTorus(A, 4.0, 4.35, -17.5, 1, 0, 0, 1, 0.72, 0.2, 0, TP, 16, 5, cA('#5c7391'), FLAT, 0.4);
  mSphere(A, 4.0, 4.35, -17.5, 0.42, 4, 9, cA('#e8f2ff', 2), FLAT, 1);
  mCylBetween(A, 4.0, 5.9, -17.5, 4.0, 5.05, -17.5, 0.07, 0.07, 6, cA('#3a4658'), 1, 0.5);
}

function r3Snow(A, map) {
  // 6 tall ice barricades → icy capsule walls with glowing seam bands
  [[-12, -18, 8.0, 1.6, 2.2], [12, -18, 8.0, 1.6, 2.2], [-12, 24, 8.0, 1.6, 2.2], [12, 24, 8.0, 1.6, 2.2],
   [-24, 6, 1.6, 8.0, 2.2], [24, 6, 1.6, 8.0, 2.2]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    hideBox(map, c[0], c[1], c[2] + 0.2, c[3] + 0.2, 0.2, c[4]);
    hideBox(map, c[0], c[1], c[2] - 1.6, c[3] - 1.3, 0.2, 1.2);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], '#a9e4ff', '#eaf6ff', 12, { bands: ['#5fd0ff'] });
  });
  // 4 low ice cover walls → lighter capsules
  [[-4, 12, 5.0, 1.4, 1.6], [4, -12, 5.0, 1.4, 1.6], [14, 4, 1.4, 5.0, 1.6], [-14, -4, 1.4, 5.0, 1.6]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    hideBox(map, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.2, c[4]);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], '#d9effc', '#ffffff', 12, { bands: ['#7fd2f2'] });
  });
  // igloo block ring (16 blocks + 7 inner + cap + door) → smooth snow dome + arched entrance
  [[-21.9, 26.8], [-22.5, 28.3], [-23.7, 29.5], [-25.2, 30.1], [-26.8, 30.1], [-28.3, 29.5], [-29.5, 28.3], [-30.1, 26.8],
   [-30.1, 25.2], [-29.5, 23.7], [-28.3, 22.5], [-26.8, 21.9], [-25.2, 21.9], [-23.7, 22.5], [-22.5, 23.7], [-21.9, 25.2]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.9, 1.9, 1.6, 0);
  });
  [[-23.9, 26.9], [-25.4, 28.2], [-27.3, 27.9], [-28.3, 26.1], [-27.5, 24.3], [-25.6, 23.7], [-24.0, 24.9]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.5, 1.5, 2.9, 0);
  });
  hideBox(map, -26, 26, 2.6, 2.6, 1.0, 3.0);
  hideBox(map, -26, 29.9, 2.2, 0.4, 1.7, 0);
  mDome(A, -26, 26, 0, 4.75, 4.55, 5, 18, cA('#eef7ff'), 12, 0.34);
  mDome(A, -26, 26, 0, 4.3, 4.1, 4, 16, cA('#f7fcff'), 12, 0.3);
  mTorus(A, -26, 1.45, 26, 1, 0, 0, 1, 4.42, 0.14, 0, TP, 26, 5, cA('#c6e8ff'), 12, 0.4);
  mTorus(A, -26, 2.75, 26, 1, 0, 0, 1, 3.72, 0.14, 0, TP, 24, 5, cA('#c6e8ff'), 12, 0.4);
  mTorusE(A, -26, 0, 29.95, 1, 0, 0, 1, 1.42, 2.05, 0.24, 0, PI, 14, 5, cA('#f4fbff'), FLAT, 0.4);
  mTorusE(A, -26, 0, 28.3, 1, 0, 0, 1, 1.25, 1.75, 0.2, 0, PI, 14, 5, cA('#cfeaff'), FLAT, 0.4);
  mSphere(A, -26, 3.6, 28.0, 0.28, 3, 7, cA('#ffd34d', 2), FLAT, 1);
  // 7 boxy snow pines → layered round pines with snow tips
  [[-20, -8, 0.6, 2.5, 3.2, 1.7, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1],
   [-8, -26, 0.7, 2.9, 3.6, 1.8, 2.6, 2.6, 1.6, 4.3, 1.4, 1.3, 5.7],
   [20, 10, 0.8, 3.2, 4.1, 2.0, 2.9, 2.9, 1.7, 4.8, 1.6, 1.4, 6.4],
   [8, 28, 0.6, 2.5, 3.2, 1.6, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1],
   [29, 14, 0.7, 2.9, 3.6, 1.8, 2.6, 2.6, 1.6, 4.3, 1.4, 1.3, 5.7],
   [-30, -14, 0.8, 3.2, 4.1, 2.0, 2.9, 2.9, 1.7, 4.8, 1.6, 1.4, 6.4],
   [16, -10, 0.6, 2.5, 3.2, 1.6, 2.3, 2.3, 1.4, 3.8, 1.3, 1.1, 5.1]].forEach(function (t, ti) {
    hideBox(map, t[0], t[1], t[2], t[2], t[3], 0);
    hideBox(map, t[0], t[1], t[4], t[4], t[5], t[6]);
    hideBox(map, t[0], t[1], t[7], t[7], t[8], t[9]);
    hideBox(map, t[0], t[1], t[10], t[10], t[11], t[12]);
    buildPineTree(A, t[0], t[1], t[4] / 3.0, '#2f7d4f', true);
  });
  // 3 crate-stack ice beacons → tapered ice crystals with orange ember tops
  [[5, 5], [-5, -5], [8, -22]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.5, 1.5, 1.2, 0);
    hideBox(map, p[0], p[1], 1.1, 1.1, 1.0, 1.2);
    hideBox(map, p[0], p[1], 0.8, 0.8, 0.8, 2.2);
    hideBox(map, p[0], p[1], 0.3, 0.3, 0.4, 2.4);
    mCyl(A, p[0], p[1], 0, 1.5, 0.86, 0.54, 6, cA('#bff0ff', 1), FLAT, 0.4, false, false);
    mCyl(A, p[0], p[1], 1.5, 2.55, 0.54, 0.08, 6, cA('#e8fbff', 2), FLAT, 0.4, false, false);
    mSphere(A, p[0], 2.68, p[1], 0.26, 4, 8, cA('#ff8a3d', 2), FLAT, 1);
  });
}

function r3Canyon(A, map) {
  // 4 boxy rock mesas → rounded rock drums with rim caps and top discs
  [[-23, -22, 12.0, 2.6, '#b85c3a'], [23, 22, 12.0, 3.2, '#9a4730'], [23, -22, 10.0, 2.0, '#d47a4d'], [-23, 22, 10.0, 2.2, '#b85c3a']].forEach(function (m) {
    hideBox(map, m[0], m[1], m[2], m[2], m[3], 0);
    hideBox(map, m[0], m[1], m[2] + 0.4, m[2] + 0.4, 0.3, m[3]);
    hideBox(map, m[0], m[1], m[2] - 2.4, m[2] - 2.4, 0.1, m[3] + 0.3);
    mCyl(A, m[0], m[1], 0, m[3], m[2] * 0.49, m[2] * 0.47, 18, cA(m[4]), 12, 0.35, false, false);
    mCyl(A, m[0], m[1], m[3], m[3] + 0.32, m[2] * 0.49, m[2] * 0.45, 18, cA('#d9965c'), 12, 0.4, true, false);
    mDisc(A, m[0], m[1], m[3] + 0.33, (m[2] - 2.4) * 0.5, 16, cA('#e8b478'), 11, 0.3);
  });
  // staircase step boxes → capsule steps
  for (var i = 0; i < map.boxes.length; i++) {
    var sb = map.boxes[i];
    if (!sb.dv && sb.color === '#a04c30' && sb.tile === 12) {
      hideBox(map, sb.x, sb.z, sb.w, sb.d, sb.h, 0);
      capsuleWall(A, sb.x, sb.z, sb.w, sb.d, sb.h, '#a04c30', null, 12, {});
    }
  }
  // rock bridge deck, rails and pillars → capsules + round columns
  hideBox(map, 0, 0, 18.0, 3.4, 0.7, 3.4);
  hideBox(map, 0, 0, 18.0, 3.6, 0.2, 4.1);
  hideBox(map, -5, 0, 0.8, 3.4, 0.6, 4.3);
  hideBox(map, 5, 0, 0.8, 3.4, 0.6, 4.3);
  [[-8, -2.2], [-8, 2.2], [8, -2.2], [8, 2.2]].forEach(function (p) {
    hideBox(map, p[0], p[1], 2.2, 2.2, 3.4, 0);
    column(A, p[0], p[1], 0.95, 3.4, '#b85c3a', 12, '#d9965c', 0);
  });
  capsuleWall(A, 0, 0, 18.0, 3.4, 0.7, '#9a4730', '#d9965c', 12, { y0: 3.4, bands: ['#c96a45'] });
  capsuleWall(A, 0, 0, 18.0, 3.6, 0.2, '#d9965c', null, 12, { y0: 4.1 });
  capsuleWall(A, -5.2, 0, 0.8, 3.4, 0.6, '#d47a4d', null, 12, { y0: 4.3 });
  capsuleWall(A, 5.2, 0, 0.8, 3.4, 0.6, '#d47a4d', null, 12, { y0: 4.3 });
  // 4 sandstone cover chunks → capsule walls with glowing top bands
  [[-9, -11, 4.4, 1.5, 1.6], [9, 11, 4.4, 1.5, 1.6], [-11, 9, 1.5, 4.4, 1.6], [11, -9, 1.5, 4.4, 1.6]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    hideBox(map, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.2, c[4]);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], '#d47a4d', '#e8b478', 12, { bands: ['#ffb347'] });
  });
  // desert altar + torch → stepped round altar with gold top and ember
  hideBox(map, 0, 14, 4.6, 4.6, 0.3, 0);
  hideBox(map, 0, 14, 3.4, 3.4, 2.0, 0.3);
  hideBox(map, 0, 14, 1.2, 1.2, 1.2, 2.4);
  hideBox(map, 0, 9.5, 1.2, 1.2, 0.5, 0.1);
  mCyl(A, 0, 14, 0, 0.34, 2.1, 2.0, 18, cA('#d9c08a'), 11, 0.35, true, false);
  mCyl(A, 0, 14, 0.34, 2.36, 1.5, 1.38, 16, cA('#c9a86a'), 11, 0.35, true, false);
  mRing(A, 0, 14, 2.4, 1.05, 1.4, 18, cA('#ffb347', 1), FLAT, 0);
  mCyl(A, 0, 14, 2.36, 2.9, 0.62, 0.42, 12, cA('#8a6a3a'), 11, 0.4, true, false);
  mSphere(A, 0, 3.2, 14, 0.42, 4, 9, cA('#ffd34d', 2), FLAT, 1);
  mSphere(A, 0, 0.52, 9.5, 0.46, 4, 9, cA('#ff7a2e', 2), FLAT, 1);
  mRing(A, 0, 9.5, 0.12, 0.5, 0.72, 12, cA('#ff7a2e', 1), FLAT, 0);
  // 6 boxy cacti → round cacti with arms
  [[-31, 4, 2.6], [31, -4, 3.4], [6, -30, 2.6], [-6, 30, 3.4], [12, -4, 2.6], [-12, 4, 3.4]].forEach(function (c) {
    hideBox(map, c[0], c[1], 0.9, 0.9, c[2], 0);
    hideBox(map, c[0] - 0.7, c[1], 0.5, 0.5, 0.9, 1.2);
    hideBox(map, c[0] + 0.7, c[1], 0.5, 0.5, 0.9, 1.4);
    mCyl(A, c[0], c[1], 0, c[2], 0.4, 0.32, 8, cA('#3f8a4a'), 11, 0.5, true, false);
    mSphere(A, c[0], c[2], c[1], 0.34, 3, 8, cA('#58b068'), FLAT, 0.9);
    mCylBetween(A, c[0] - 0.72, 1.45, c[1], c[0] - 0.15, 1.45, c[1], 0.24, 0.24, 7, cA('#3f8a4a'), 11, 0.5);
    mSphere(A, c[0] - 0.72, 1.75, c[1], 0.26, 3, 7, cA('#4a9a55'), FLAT, 0.9);
    mCylBetween(A, c[0] + 0.15, 1.65, c[1], c[0] + 0.72, 1.65, c[1], 0.24, 0.24, 7, cA('#3f8a4a'), 11, 0.5);
    mSphere(A, c[0] + 0.72, 1.95, c[1], 0.26, 3, 7, cA('#4a9a55'), FLAT, 0.9);
  });
  // 4 small rock boulders → squashed spheres
  [[4, -14, 2.2, 1.8, 1.5], [-4, 18, 2.6, 2.1, 1.8], [16, 5, 2.0, 1.6, 1.4], [-17, -5, 2.2, 1.8, 1.5]].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    var rr = Math.max(c[2], c[3]) * 0.48;
    mSphere(A, c[0], c[4] * 0.5, c[1], rr, 4, 10, cA('#d47a4d'), 12, c[4] / (rr * 2) * 1.02, 0.4);
  });
}

function r3Station(A, map) {
  // leftover train sub-boxes (slabs · windows · door pillars) inside the round carriages → hide
  for (var i = 0; i < map.boxes.length; i++) {
    var b = map.boxes[i];
    if (b.dv) continue;
    if (Math.abs(Math.abs(b.x) - 20.5) < 2.35 && b.w < 5.5 && b.d < 25 && b.y >= 0.1 && b.h <= 5.2) b.dv = 1;
  }
  // 8 platform columns → round pillars with blue glow rings
  [[-4.6, -24], [4.6, -24], [-4.6, -12], [4.6, -12], [-4.6, 12], [4.6, 12], [-4.6, 24], [4.6, 24]].forEach(function (p) {
    hideBox(map, p[0], p[1], 1.3, 1.3, 6.8, 0);
    hideBox(map, p[0], p[1], 1.5, 1.5, 0.3, 2.2);
    hideBox(map, p[0], p[1], 1.5, 1.5, 0.3, 5.6);
    column(A, p[0], p[1], 0.6, 6.8, '#e3e9f0', 12, '#1f5fd0', 2);
    mRing(A, p[0], p[1], 2.37, 0.7, 0.86, 12, cA('#1f5fd0', 2), FLAT, 0);
    mRing(A, p[0], p[1], 5.77, 0.7, 0.86, 12, cA('#1f5fd0', 2), FLAT, 0);
  });
  // 4 platform benches → capsules
  [[-2, 18], [2, -18], [-2, -30], [2, 30]].forEach(function (p) {
    hideBox(map, p[0], p[1], 3.4, 0.9, 0.6, 0.3);
    capsuleWall(A, p[0], p[1], 3.4, 0.9, 0.6, '#8a6a48', '#5b3f26', 2, { y0: 0.3 });
  });
  // 2 entrance sign walls → curved station gateways with glowing destination rings
  [-1, 1].forEach(function (s) {
    hideBox(map, 0, s * 33.5, 14.0, 0.8, 3.2, 0);
    [s * 33.2, s * 33.5].forEach(function (z) {});
    capsuleWall(A, -6.65, s * 33.5, 0.9, 0.9, 3.2, '#b9c5d4', '#4b5a70', 1, {});
    capsuleWall(A, 6.65, s * 33.5, 0.9, 0.9, 3.2, '#b9c5d4', '#4b5a70', 1, {});
    sweepBeam(A, 0, s * 33.5, 1, 0, 3.15, 7.1, 0.42, 0.3, '#b9c5d4', 0, 8);
    mTorus(A, 0, 1.9, s * 33.48, 1, 0, 0, 1, 1.35, 0.16, 0, TP, 20, 5, cA('#ffd400', 1), FLAT, 0.4);
    mSphere(A, 0, 1.9, s * 33.48, 0.34, 4, 9, cA('#39e67a', 2), FLAT, 1);
  });
  // 8 ticket machines → capsule kiosks with glowing screens
  for (var k = 0; k < map.boxes.length; k++) {
    var mb = map.boxes[k];
    if (mb.dv) continue;
    if (mb.color === '#4b5a70' && Math.abs(mb.w - 1.4) < 0.08 && Math.abs(mb.d - 0.6) < 0.08 && Math.abs(mb.h - 1.5) < 0.08) {
      hideBox(map, mb.x, mb.z, 1.4, 0.6, 1.5, 0);
      hideBox(map, mb.x, mb.z, 1.0, 0.2, 0.5, 1.1);
      capsuleWall(A, mb.x, mb.z, 1.4, 0.6, 1.5, '#4b5a70', '#9fb4cc', 1, { bands: ['#3ee07a'] });
      mTorus(A, mb.x, 1.35, mb.z, 1, 0, 0, 1, 0.32, 0.07, 0, TP, 12, 4, cA('#3ee07a', 2), FLAT, 0.4);
    }
  }
  // 2 hanging platform signs → round halo signs
  [[-8, -22], [8, 22]].forEach(function (p) {
    hideBox(map, p[0], p[1], 0.3, 0.3, 1.6, 5.8);
    hideBox(map, p[0], p[1], 5.2, 0.2, 0.5, 5.0);
    mTorus(A, p[0], 5.35, p[1], 1, 0, 0, 1, 2.35, 0.17, 0, TP, 22, 5, cA('#e8f2ff', 1), FLAT, 0.4);
    mSphere(A, p[0], 5.35, p[1], 0.34, 4, 8, cA('#ffd400', 2), FLAT, 1);
    mCylBetween(A, p[0] - 1.1, 6.45, p[1], p[0] - 1.1, 5.75, p[1], 0.05, 0.05, 5, cA('#5b6b80'), 1, 0.5);
    mCylBetween(A, p[0] + 1.1, 6.45, p[1], p[0] + 1.1, 5.75, p[1], 0.05, 0.05, 5, cA('#5b6b80'), 1, 0.5);
  });
}

function r3Arcade(A, map) {
  // 12 arcade cabinets → rounded neon cabinets with glowing screen rings
  var CAB_COL = ['#39e6ff', '#ff5cf0', '#ffe14a', '#3ee67a', '#ff8a3c', '#7d7dff'];
  [-20, -12, -4, 4, 12, 20].forEach(function (x, xi) {
    [-11.5, 11.5].forEach(function (z) {
      var sg = z < 0 ? -1 : 1, acc = CAB_COL[xi];
      hideBox(map, x, z, 2.6, 2.0, 3.0, 0);
      hideBox(map, x, z - sg * 1.1, 2.0, 0.2, 1.4, 1.4);
      hideBox(map, x, z - sg * 1.1, 2.2, 0.2, 0.5, 2.7);
      hideBox(map, x, z + sg * 1.1, 2.4, 0.4, 0.3, 1.1);
      hideBox(map, x - 0.5, z + sg * 1.3, 0.3, 0.3, 0.5, 1.5);
      capsuleWall(A, x, z, 2.6, 2.0, 3.0, '#2b1d4f', '#120c26', 1, { bands: [acc] });
      mTorus(A, x, 1.85, z - sg * 1.12, 1, 0, 0, 1, 0.72, 0.12, 0, TP, 18, 5, cA(acc, 2), FLAT, 0.4);
      mSphere(A, x - 0.25, 1.86, z + sg * 1.32, 0.15, 3, 6, cA('#ff4d6d', 2), FLAT, 1);
    });
  });
  // central dance stage → round neon podium with concentric rings
  hideBox(map, 0, 0, 14.0, 14.0, 0.7, 0);
  hideBox(map, 0, 0, 14.2, 14.2, 0.2, 0.7);
  mCyl(A, 0, 0, 0, 0.9, 7.05, 6.95, 30, cA('#2f1c63'), 12, 0.3, false, false);
  mRing(A, 0, 0, 0.91, 6.4, 6.98, 32, cA('#ff5cf0', 2), FLAT, 0);
  mRing(A, 0, 0, 0.915, 3.4, 3.75, 26, cA('#39e6ff', 2), FLAT, 0);
  mDisc(A, 0, 0, 0.905, 6.4, 26, cA('#3a2578'), 12, 0.3);
  // 4 speaker cube stacks on the stage → round speaker drums
  [[-5, -5, '#ffe14a', '#39e6ff'], [5, -5, '#39e6ff', '#ffe14a'], [-5, 5, '#3ee67a', '#ff5cf0'], [5, 5, '#ff5cf0', '#3ee67a']].forEach(function (c) {
    hideBox(map, c[0], c[1], 1.8, 1.8, 1.8, 0.7);
    hideBox(map, c[0], c[1], 1.0, 1.0, 0.8, 2.5);
    r3Drum(A, c[0], c[1], 0.9, 1.6, 0.9, c[2], 11, c[3]);
    mSphere(A, c[0], 2.9, c[1], 0.46, 4, 9, cA(c[3], 2), FLAT, 1);
  });
  // hanging cube + cap behind the disco ball → neon halo ring + crown
  hideBox(map, 0, 0, 2.4, 2.4, 2.4, 6.3);
  hideBox(map, 0, 0,2.0, 2.0, 0.5, 8.0);
  mTorus(A, 0, 6.2, 0, 1, 0, 0, 1, 1.5, 0.12, 0, TP, 22, 5, cA('#39e6ff', 1), FLAT, 0.4);
  mSphere(A, 0, 8.3, 0, 0.34, 4, 8, cA('#ffffff', 2), FLAT, 1);
  // corner LED stage (24,24) → round stage with 4 glowing medallions
  hideBox(map, 24, 24, 8.0, 8.0, 0.3, 0);
  mCyl(A, 24, 24, 0, 0.32, 3.7, 3.62, 20, cA('#1c1240'), 12, 0.35, true, false);
  mRing(A, 24, 24, 0.34, 3.3, 3.65, 22, cA('#39e6ff', 1), FLAT, 0);
  [[22.2, 24, '#39e6ff'], [25.8, 24, '#ff5cf0'], [24, 22.2, '#ffe14a'], [24, 25.8, '#3ee67a']].forEach(function (t) {
    hideBox(map, t[0], t[1], 2.2, 2.2, 0.1, 0.3);
    mDisc(A, t[0], t[1], 0.36, 1.02, 14, cA(t[2], 1), FLAT, 0);
  });
  // corner screen stand (24,28.4) → curved arch board with glowing ring
  hideBox(map, 24, 28.4, 7.0, 0.8, 3.0, 0);
  hideBox(map, 24, 28.0, 5.6, 0.2, 1.6, 1.4);
  capsuleWall(A, 24, 28.4, 7.0, 0.8, 0.7, '#2b1d4f', '#120c26', 1, {});
  capsuleWall(A, 21.2, 28.4, 0.5, 0.5, 3.1, '#2b1d4f', '#ff5cf0', 1, {});
  capsuleWall(A, 26.8, 28.4, 0.5, 0.5, 3.1, '#2b1d4f', '#ff5cf0', 1, {});
  sweepBeam(A, 24, 28.4, 1, 0, 3.1, 2.9, 0.34, 0.22, '#ff5cf0', 1, 6);
  mTorus(A, 24, 1.8, 28.02, 1, 0, 0, 1, 1.15, 0.13, 0, TP, 18, 5, cA('#ff5cf0', 2), FLAT, 0.4);
  // photo booth (-24,24) → capsule booth
  hideBox(map, -24, 24, 6.0, 3.4, 1.0, 0);
  hideBox(map, -24, 24, 5.4, 2.8, 0.1, 1.0);
  capsuleWall(A, -24, 24, 6.0, 3.4, 1.0, '#3a2868', '#7df6ff', 1, { bands: ['#7df6ff'] });
  // DJ booth (-24,33.6) → capsule wall with yellow strip
  hideBox(map, -24, 33.6, 10.0, 1.8, 2.8, 0.4);
  hideBox(map, -24, 32.7, 9.0, 0.2, 1.0, 1.8);
  capsuleWall(A, -24, 33.6, 10.0, 1.8, 2.8, '#3a2868', '#120c26', 1, { y0: 0.4, bands: ['#ffe14a'] });
  // 4 low neon barriers → capsule walls with neon bands
  [[-14, 0, 1.2, 5.0, 1.4, '#39e6ff'], [14, 0, 1.2, 5.0, 1.4, '#39e6ff'], [0, -20, 5.0, 1.2, 1.4, '#39e6ff'], [0, 20, 5.0, 1.2, 1.4, '#39e6ff']].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    if (c[2] >= c[3]) hideBox(map, c[0], c[1], c[2], 0.2, 0.1, 1.4);
    else hideBox(map, c[0], c[1], 0.2, c[3], 0.1, 1.4);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], '#3a2868', '#2b1d4f', 1, { bands: [c[5]] });
  });
  // entrance facade (z=-33) → curved neon gate: round pillars, sweeping beams and a ring marquee
  [-8, 8].forEach(function (x) {
    hideBox(map, x, -33, 1.8, 1.8, 7.6, 0);
    column(A, x, -33, 0.9, 7.6, '#3a2868', 1, '#39e6ff', 2);
  });
  [-5.5, 5.5].forEach(function (x) {
    hideBox(map, x, -33, 0.8, 0.8, 7.6, 0);
    column(A, x, -33, 0.42, 7.6, '#4c3689', 1, '#ff5cf0', 2);
  });
  hideBox(map, 0, -33, 17.8, 1.9, 0.6, 7.6);
  hideBox(map, 0, -33, 18.2, 2.3, 0.3, 8.2);
  hideBox(map, 0, -33, 11.8, 1.0, 0.6, 7.6);
  hideBox(map, 0, -33, 12.2, 1.3, 0.3, 8.2);
  sweepBeam(A, 0, -33, 1, 0, 7.45, 8.6, 0.75, 0.42, '#3a2868', 0, 8);
  sweepBeam(A, 0, -33, 1, 0, 8.35, 9.2, 0.72, 0.2, '#39e6ff', 2, 8);
  mTorus(A, 0, 5.15, -33.45, 1, 0, 0, 1, 2.5, 0.22, 0, TP, 24, 5, cA('#ff5cf0', 2), FLAT, 0.4);
  mTorus(A, 0, 5.15, -33.45, 0, 1, 1, 0, 2.5, 0.1, 0, TP, 24, 4, cA('#ffe14a', 1), FLAT, 0.4);
  mSphere(A, 0, 5.15, -33.45, 0.55, 4, 10, cA('#ffffff', 2), FLAT, 1);
}

function r3Space(A, map) {
  // 4 boxy airlock gates → curved archways with glowing caps
  [[0, -22, 'x', '#39e6ff'], [0, 22, 'x', '#39e6ff'], [-22, 0, 'z', '#b26bff'], [22, 0, 'z', '#b26bff']].forEach(function (g) {
    if (g[2] === 'x') {
      hideBox(map, g[0] - 3.3, g[1], 0.6, 0.6, 4.8, 0);
      hideBox(map, g[0] + 3.3, g[1], 0.6, 0.6, 4.8, 0);
      hideBox(map, g[0], g[1], 7.2, 0.8, 0.6, 4.8);
      hideBox(map, g[0], g[1], 7.6, 1.1, 0.3, 5.4);
    } else {
      hideBox(map, g[0], g[1] - 3.3, 0.6, 0.6, 4.8, 0);
      hideBox(map, g[0], g[1] + 3.3, 0.6, 0.6, 4.8, 0);
      hideBox(map, g[0], g[1], 0.8, 7.2, 0.6, 4.8);
      hideBox(map, g[0], g[1], 1.1, 7.6, 0.3, 5.4);
    }
    archDeco(A, g[0], g[1], g[2], 7.2, 4.8, 0.6, '#c4d4e8', 14, g[3]);
  });
  // 8 low space cover walls → capsules with glass glow strips and glowing top caps
  [[-9, -9, 4.6, 1.2, 1.5, '#b26bff'], [9, 9, 4.6, 1.2, 1.5, '#39e6ff'], [9, -9, 1.2, 4.6, 1.5, '#b26bff'], [-9, 9, 1.2, 4.6, 1.5, '#39e6ff'],
   [-24, 9, 1.2, 5.6, 1.5, '#b26bff'], [24, -9, 1.2, 5.6, 1.5, '#39e6ff'], [9, 24, 5.6, 1.2, 1.5, '#b26bff'], [-9, -24, 5.6, 1.2, 1.5, '#39e6ff']].forEach(function (c) {
    hideBox(map, c[0], c[1], c[2], c[3], c[4], 0);
    hideBox(map, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.2, c[4]);
    if (c[2] > c[3]) hideBox(map, c[0], c[1], 3.2, 0.8, 0.1, 0.7);
    else hideBox(map, c[0], c[1], 0.8, 3.2, 0.1, 0.7);
    capsuleWall(A, c[0], c[1], c[2], c[3], c[4], '#1c2742', c[5], 14, { bands: ['#6fd8ff'] });
  });
  // 6 cargo crate pods → round cargo drums with glowing domes
  [[-16, 22, '#6f83a4', 1], [16, -22, '#9fb4d2', 0], [22, 16, '#6f83a4', 1], [-22, -16, '#9fb4d2', 0], [-30, -20, '#6f83a4', 1], [30, 20, '#9fb4d2', 0]].forEach(function (c) {
    hideBox(map, c[0], c[1], 1.8, 1.8, 1.8, 0);
    if (c[3]) hideBox(map, c[0], c[1], 1.3, 1.3, 1.3, 1.8);
    mCyl(A, c[0], c[1], 0, 1.82, 0.88, 0.84, 12, cA(c[2]), 2, 0.45, false, false);
    mDome(A, c[0], c[1], 1.82, 0.84, 0.55, 3, 12, cA('#e8f2ff'), 14, 0.4);
    mRing(A, c[0], c[1], 0.42, 0.86, 0.94, 12, cA('#39e6ff', 1), FLAT, 0);
    mSphere(A, c[0], 2.3, c[1], 0.24, 3, 7, cA('#39e6ff', 2), FLAT, 1);
  });
  // 4 console glow plates → round neon rings on the console tops
  [[-31, 0], [31, 0], [0, 31], [0, -14]].forEach(function (p) {
    hideBox(map, p[0], p[1], 3.2, 3.2, 0.1, 1.6);
    mRing(A, p[0], p[1], 1.64, 0.95, 1.42, 18, cA('#39e6ff', 2), FLAT, 0);
    mDisc(A, p[0], p[1], 1.63, 0.9, 14, cA('#9ff6ff', 1), FLAT, 0);
  });
  // central reactor leftover squares → extra glowing hoops
  hideBox(map, 0, 0, 1.6, 1.6, 0.4, 0);
  hideBox(map, 0, 0, 2.9, 2.9, 0.2, 2.2);
  hideBox(map, 0, 0, 2.9, 2.9, 0.2, 4.2);
  mTorus(A, 0, 2.2, 0, 1, 0, 0, 1, 1.58, 0.1, 0, TP, 22, 4, cA('#b26bff', 2), FLAT, 0.4);
  mTorus(A, 0, 4.2, 0, 1, 0, 0, 1, 1.24, 0.1, 0, TP, 20, 4, cA('#39e6ff', 2), FLAT, 0.4);
}

var RETOUCH3 = {
  arena: r3Arena, crossroads: r3Crossroads, warehouse: r3Warehouse, snow: r3Snow,
  canyon: r3Canyon, station: r3Station, arcade: r3Arcade, space: r3Space
};

/* ============================================================
   v21.0 — RIVALS-STYLE BRIGHT COMPETITIVE RESTYLE (8 flagship maps)
   · recolours every decorated vertex + collision box of the map with a bright, clean, high-contrast
     palette (white/light-grey architecture, saturated team blue/red + yellow accents, clean daylight sky)
   · adds crisp painted court markings (centre circle, halfway line, team end-zones, corner arcs, grid)
     — decoration only: map.boxes footprints, padding, spawns & balance stay 100% untouched.
   ============================================================ */
var RIVALS21_PAL = {
  /* v22.0 — ARENA full-contrast re-grade: steel-blue court floor, deep steel-blue walls, vivid blue/red
     grandstand zones, dark graphite cover capsules so enemies pop and every edge reads at a glance. */
  arena: {
    '#2c3749': '#8a99ae', '#33405a': '#8a99ae', '#242e40': '#3e4c62', '#2b3546': '#3e4c62', '#141b28': '#22304a',
    '#3e4b60': '#2c3a4f', '#2b3f5e': '#35486b', '#4a2b36': '#6b3a45', '#3a475c': '#3f4c61', '#59677f': '#5f6f8a',
    '#2f3b50': '#2a3648', '#4a5870': '#4b5d78', '#5d6d82': '#3a4a63', '#8fa3ba': '#dbe4f0', '#8fa3bd': '#5a6980', '#4d5b74': '#4d5d78',
    '#414e65': '#3f4f6b', '#57657e': '#5e6f8a', '#3c4a62': '#3a4a63', '#34404f': '#2b3a50', '#354156': '#3c4e6a',
    '#39465c': '#40536f', '#5a616f': '#4c5a70', '#abbccf': '#5a6b84', '#90a1b5': '#526278', '#57678a': '#42597c',
    '#647fa5': '#8fb0d8', '#4f6a8f': '#7fa4cd', '#5b789d': '#9ab8dc', '#46608a': '#7d9ec8', '#42506a': '#54698c',
    '#c9d7e6': '#5a6a82', '#9db1c7': '#62718a', '#7e92a9': '#46546a', '#cfdae7': '#687890', '#bccadb': '#56657c',
    '#a9b9cc': '#5b6a80', '#22344a': '#26466f', '#3d2531': '#6e2a35', '#7fb4ff': '#8fbdff', '#3f7bd6': '#2f7be6',
    '#b7c6d8': '#5a6a82', '#3a4763': '#3f4f6b', '#2b3f5e ': '#35486b', '#3d8bff': '#2f7be6', '#ff4d5c': '#e83e4f',
    '#ffffff': '#c7d7ea', '#e9f9ff': '#a9cdec', '#fff6c8': '#ffe0a0'
  },
  crossroads: {
    '#3f4858': '#8a95a7', '#353d4c': '#7f8a9c', '#3a4763': '#6f7f99', '#3a475c': '#74849c', '#3a475e': '#7d8ea8',
    '#1d2532': '#3f4c61', '#2a3446': '#5a6880', '#161d2a': '#4b586e', '#141b28': '#465368', '#2b3648': '#5f6e86',
    '#2b3446': '#57657c', '#48556a': '#c3cedc', '#6a7890': '#cbd5e2', '#8a9ab4': '#e6edf5', '#8d9bb0': '#d5dde8',
    '#8fa3bd': '#c9d5e3', '#26303f': '#4d5a70', '#1e2836': '#2c3648', '#2f3b4e': '#5a6880', '#4a586e': '#8494ac',
    '#505967': '#8b99ad', '#55647c': '#8f9eb3', '#252e3e': '#4f5c72', '#2a7147': '#2f7d4f', '#3a475e ': '#7d8ea8'
  },
  station: {
    '#4b5a70': '#a9bdd4', '#3a4763': '#a3b8d0', '#5b3f26': '#8a6a48', '#3a4150': '#5a6678', '#1f5fd0': '#2f6fd6',
    '#7d8ba0': '#a9bdd4', '#b9c5d4': '#dbe4ee', '#9aa6b8': '#b9c8da', '#95a3b7': '#b9c8da', '#cfd8e3': '#e3eaf2',
    '#5b6b80': '#8fa2b8'
  },
  warehouse: {
    '#e3cda4': '#dfe6ee', '#d9c7a2': '#e2e9f1', '#d8c39a': '#dbe3ec', '#c9b48c': '#cfdae6', '#8f7a55': '#93a5ba',
    '#a8946c': '#b6c6d8', '#5c7391': '#8ea3ba', '#8aa1bd': '#b9c9da', '#3a4763': '#7f90a8', '#43566e': '#8094ad',
    '#b7a37c': '#cfc4a8', '#3a4658': '#6b7b90', '#2c3644': '#5a6a80', '#6b5a44': '#6b7b90'
  },
  dock: {
    '#6b7c8f': '#9eb2c6', '#9fb2c4': '#b9c9da', '#c2d2e0': '#dbe6f0', '#3a4658': '#5d6d82', '#3a4763': '#7d8fa6',
    '#4a5870': '#7d90a8', '#243244': '#39b4ff', '#2fa9c6': '#38b6d6', '#1fa8a0': '#28bdb4'
  },
  snow: {
    '#2b6b4f': '#2f8f5c', '#235841': '#2a8052', '#2f7d4f': '#3aa066', '#276741': '#2e8a58', '#3a4763': '#7ab4e0',
    '#ced8e0': '#dbe7f2', '#5a7a99': '#7fa6c9', '#bfe3ff': '#cfeaff', '#bcd0e0': '#d5e4f2'
  },
  playground: {
    '#5b6b80': '#8fa2b8', '#3a4763': '#8b9db5', '#9fb8cc': '#bcd0e2', '#c9d6e4': '#e2eaf3', '#5bb8ff': '#63bfff'
  },
  canyon: {
    '#a04c30': '#d98b5f', '#d47a4d': '#e59a6a', '#6e3020': '#b0603f', '#b85c3a': '#cc7b55', '#9a4730': '#c2714e',
    '#a8502f': '#d2835a', '#c96a45': '#e0906a', '#e08a5a': '#f0a97e', '#d9965c': '#eab080', '#e8b478': '#f5c79a',
    '#c5795d': '#e09a7e', '#a25133': '#cf7f58', '#8a6a3a': '#b08a55', '#d9c08a': '#e8d3a6', '#c9a86a': '#dcc08c',
    '#3a4763': '#9a7a66', '#e0a36a': '#f2c79b'
  }
};

function r21Hex(n) { n = Math.max(0, Math.min(255, Math.round(n))); return (n < 16 ? '0' : '') + n.toString(16); }
function r21RgbToHex(r, g, b) { return '#' + r21Hex(r * 255) + r21Hex(g * 255) + r21Hex(b * 255); }

/* painted court markings — flat quads & rings on top of the decorated floor (y ≈ 0.05) */
function r21Rect(A, x0, z0, x1, z1, y, hex, uv) {
  var c = cA(hex);
  mQuad(A, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c, FLAT, null);
}
function r21Border(A, x0, z0, x1, z1, t, y, hex) {
  r21Rect(A, x0, z0, x1, z0 + t, y, hex); r21Rect(A, x0, z1 - t, x1, z1, y, hex);
  r21Rect(A, x0, z0 + t, x0 + t, z1 - t, y, hex); r21Rect(A, x1 - t, z0 + t, x1, z1 - t, y, hex);
}
function r21Dress(A, map, o) {
  o = o || {};
  var h = map.half, y = 0.052, ext = o.ext || (h - 4.5);
  var WHT = '#ffffff', YEL = '#ffd23f', BLU = '#2f8bff', RED = '#ff4757', DEEP = '#1b2a44';
  // clean RIVALS arena floor grid (subtle 6 m tiles)
  if (o.grid) {
    var gs = o.grid, gcol = o.gridCol || '#ffffff';
    for (var gx = -Math.floor((ext - 2) / gs) * gs; gx <= ext - 2; gx += gs) {
      if (Math.abs(gx) < 0.6) continue;
      r21Rect(A, gx - 0.075, -ext, gx + 0.075, ext, y - 0.004, gcol);
    }
    for (var gz = -Math.floor((ext - 2) / gs) * gs; gz <= ext - 2; gz += gs) {
      if (Math.abs(gz) < 0.6) continue;
      r21Rect(A, -ext, gz - 0.075, ext, gz + 0.075, y - 0.004, gcol);
    }
  }
  // v22.0 — team home zones painted straight onto the court (blue west / red east)
  if (o.zones) {
    var zw = o.zones;
    r21Rect(A, -ext, -ext, -ext + zw, ext, y - 0.014, o.zoneA || '#3567b0');
    r21Rect(A, ext - zw, -ext, ext, ext, y - 0.014, o.zoneB || '#b83a4a');
    // crisp lane accents inside each zone (2 thin stripes)
    r21Rect(A, -ext + zw - 0.16, -ext, -ext + zw, ext, y - 0.011, WHT);
    r21Rect(A, ext - zw, -ext, ext - zw + 0.16, ext, y - 0.011, WHT);
  }
  // halfway line (along Z at x = 0) + centre circle (white ring + yellow inner ring + team split dots)
  r21Rect(A, -0.22, -ext, 0.22, ext, y, WHT);
  mRing(A, 0, 0, y + 0.002, 5.4, 5.95, 56, cA(WHT), FLAT, 0);
  mRing(A, 0, 0, y + 0.004, 2.4, 2.78, 40, cA(YEL), FLAT, 0);
  mDisc(A, 0, 0, y + 0.006, 0.34, 16, cA(WHT), FLAT, 0);
  // team end-zones: blue goal box on −x (blue spawn) · red goal box on +x (red spawn)
  var zz = o.zoneW || 8.5, xo = ext, xi = ext - 7.0;
  r21Border(A, -xo, -zz, -xi, zz, 0.34, y, BLU);
  r21Border(A, xi, -zz, xo, zz, 0.34, y, RED);
  r21Rect(A, -xo + 0.34, -0.16, -xi - 0.34 + 0.34, 0.16, y, BLU);
  r21Rect(A, xi, -0.16, xo - 0.34, 0.16, y, RED);
  // team-colour arc in front of each end-zone (half ring facing centre)
  mRing(A, -xi, 0, y + 0.002, 3.4, 3.72, 28, cA(BLU), FLAT, 0, -PI / 2, PI / 2);
  mRing(A, xi, 0, y + 0.002, 3.4, 3.72, 28, cA(RED), FLAT, 0, PI / 2, PI * 1.5);
  // 4 corner quarter arcs (white)
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
    var cx = s[0] * (ext - 3.2), cz = s[1] * (ext - 3.2);
    var a0 = s[0] > 0 ? (s[1] > 0 ? PI : -PI / 2) : (s[1] > 0 ? PI / 2 : 0);
    mRing(A, cx, cz, y + 0.002, 2.4, 2.68, 16, cA(YEL), FLAT, 0, a0, a0 + PI / 2);
  });
  // centre-lane arrow diamonds pointing toward the middle (yellow) — 2 per side
  [-1, 1].forEach(function (s) {
    [-3.6, 3.6].forEach(function (dz) {
      var bx0 = s * 12.5, dir = -s;
      mQuad(A, [bx0, y, dz - 1.0], [bx0 + dir * 1.6, y, dz], [bx0, y, dz + 1.0], [bx0 - dir * 0.45, y, dz], cA(YEL), FLAT, null);
    });
  });
}

function rivals21(A, map) {
  var pal = RIVALS21_PAL[map.id];
  if (!pal && !RIVALS21_DRESS[map.id]) return;
  // 1) collision boxes (still drawn as box meshes when not dv-hidden, and by the 2D fallback)
  for (var i = 0; i < map.boxes.length; i++) {
    var bx = map.boxes[i];
    if (!bx || !bx.color) continue;
    var nc = pal[String(bx.color).toLowerCase()];
    if (nc) bx.color = nc;
  }
  // 2) every decorated vertex already emitted for this map (boxes-driven + deco-driven alike)
  for (var k = 0; k < A.length; k += 13) {
    var hex = r21RgbToHex(A[k + 8], A[k + 9], A[k + 10]);
    var nh = pal[hex];
    if (!nh) continue;
    var col = cA(nh, A[k + 11] ? (A[k + 11] > 1 ? 2 : 1) : 0);
    A[k + 8] = col[0]; A[k + 9] = col[1]; A[k + 10] = col[2];
  }
  // 3) crisp painted court markings per map shape
  var d = RIVALS21_DRESS[map.id];
  if (d) r21Dress(A, map, d);
}

var RIVALS21_DRESS = {
  arena: { grid: 6.0, gridCol: '#ffffff', ext: 30.5, zones: 8.0, zoneA: '#3a5578', zoneB: '#7a3f4b' },
  crossroads: { ext: 46.5, zoneW: 9.5 },
  station: { ext: 17.0, zoneW: 6.0 },
  warehouse: { ext: 30.5 },
  dock: { ext: 26.5, zoneW: 7.5 },
  snow: { ext: 32.5 },
  playground: { ext: 30.5 },
  canyon: { ext: 34.5 }
};

/* ============================================================
   ENTRY — decorate(map) → sets map.rawVerts / map.hideBoxes
   ============================================================ */
RA.MapDeco.decorate = function (map) {
  if (!map || !map.boxes || map.id === 'hub') return map;
  if (map.decoDone) return map;
  try {
    var A = [];
    var cfg = CONF[map.id] || {};
    var fl = cfg.floor;
    if (fl) floorRect(A, -map.half + 0.2, -map.half + 0.2, map.half - 0.2, map.half - 0.2, 0.028, fl[1], fl[0], fl[2]);
    if (cfg.wallCol) wallDeco(A, map, cfg);
    featDeco(A, map, cfg);
    var tr = TRANSFORMS[map.id];
    if (tr) tr(A, map, cfg);
    var r3 = RETOUCH3[map.id];
    if (r3) r3(A, map);
    var bk = BACKS[map.id];
    if (bk) bk(A, map);
    if (RIVALS21_PAL[map.id]) rivals21(A, map);
    map.rawVerts = A;
    map.hideBoxes = true;
    map.decoDone = true;
    map.decoVerts = A.length / 13;
  } catch (e) {
    try { console.warn('mapdeco failed for ' + map.id, e); } catch (e2) {}
    map.rawVerts = null; map.hideBoxes = false; map.decoDone = true;
  }
  return map;
};
RA.MapDeco.hideBox = hideBox;
RA.MapDeco.cylFromBox = cylFromBox;
})(window.RA);
