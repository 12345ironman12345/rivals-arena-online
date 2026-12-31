/* RIVALS ARENA — v21.0 3D WEAPON VIEWMODEL KIT (js/vm3d.js)
   RIVALS-style first-person models for all 57 weapons: clean two-tone receivers (bright 'lite' upper +
   dark chassis), chamfered prisms, fluted barrels, layered muzzle brakes, picatinny rails, glowing
   holo/red-dot & scope optics, curved magazines, tactical stocks with cheek rests — held by gloved
   hands with cuffs and sleeves in a steady bottom-right FPS grip.
   Geometry is emitted in camera space with the same 13-float vertex layout as gl.js
   (pos3 · normal3 · uv2 · rgba4 · tile). R (3x3 row-major) and (ox,oy,oz) are the animation transform.
   Color tags: dark · body · lite (bright metal) · accent · steel · wood · glow · glove · sleeve · tape. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var PI = Math.PI, TP = PI * 2, FLAT = 15, GLOWT = 6;

  function makeCtx(arr, R, ox, oy, oz, VS, colorFor) {
    var r0 = R[0], r1 = R[1], r2 = R[2], r3 = R[3], r4 = R[4], r5 = R[5], r6 = R[6], r7 = R[7], r8 = R[8];
    var ccache = {};
    function colOf(tag, em) {
      var hex = (tag && String(tag).charAt(0) === '#') ? tag : colorFor(tag || 'body');
      var e = em ? (em > 1 ? 2 : 1) : 0;
      var key = hex + '|' + e;
      var v = ccache[key];
      if (!v) { v = ccache[key] = RA.Geo.colA(hex, e); }
      return v;
    }
    function put(x, y, z, nx, ny, nz, u, v, col, tile) {
      arr.push(
        (r0 * x + r1 * y + r2 * z) * VS + ox, (r3 * x + r4 * y + r5 * z) * VS + oy, (r6 * x + r7 * y + r8 * z) * VS + oz,
        r0 * nx + r1 * ny + r2 * nz, r3 * nx + r4 * ny + r5 * nz, r6 * nx + r7 * ny + r8 * nz,
        u, v, col[0], col[1], col[2], col[3], tile);
    }
    // box aligned to local axes (optional local rotation matrix `rot` multiplied before R)
    function box(cx, cy, cz, sx, sy, sz, tag, em, rot) {
      var col = colOf(tag, em || 0);
      var M = rot ? RA.Geo.mul3(R, rot) : R;
      RA.Geo.pushBoxR(arr, M, ox, oy, oz, cx * VS, cy * VS, cz * VS, sx * VS, sy * VS, sz * VS, col, em ? GLOWT : FLAT, 0.95);
    }
    // ellipsoid
    function ball(cx, cy, cz, rx, ry, rz, segs, rings, tag, em) {
      var col = colOf(tag, em || 0), tile = em ? GLOWT : FLAT;
      segs = segs || 8; rings = rings || 5;
      for (var i = 0; i < rings; i++) {
        var f0 = -PI / 2 + PI * i / rings, f1 = -PI / 2 + PI * (i + 1) / rings;
        var cf0 = Math.cos(f0), sf0 = Math.sin(f0), cf1 = Math.cos(f1), sf1 = Math.sin(f1);
        for (var s = 0; s < segs; s++) {
          var t0 = TP * s / segs, t1 = TP * (s + 1) / segs;
          var c0 = Math.cos(t0), sn0 = Math.sin(t0), c1 = Math.cos(t1), sn1 = Math.sin(t1);
          var P = [
            [cf0 * c0, sf0, cf0 * sn0], [cf0 * c1, sf0, cf0 * sn1], [cf1 * c1, sf1, cf1 * sn1],
            [cf0 * c0, sf0, cf0 * sn0], [cf1 * c1, sf1, cf1 * sn1], [cf1 * c0, sf1, cf1 * sn0]
          ];
          var Q = [t0, t1, t1, t0, t1, t0];
          var F = [f0, f0, f1, f0, f1, f1];
          for (var k = 0; k < 6; k++) {
            var p = P[k];
            var nx = p[0] / rx, ny = p[1] / ry, nz = p[2] / rz;
            var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            put(cx + p[0] * rx, cy + p[1] * ry, cz + p[2] * rz, nx / nl, ny / nl, nz / nl,
              Q[k] * 0.31 + 0.37, F[k] * 0.31 + 0.37, col, tile);
          }
        }
      }
    }
    // tapered elliptical prism between two points (the workhorse for barrels, tubes, chamfered receivers)
    function tube(p0, p1, ru0, rv0, ru1, rv1, segs, tag, em, o) {
      o = o || {};
      var col = colOf(tag, em || 0);
      var tile = em ? GLOWT : (o.tile == null ? FLAT : o.tile);
      var ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
      var L = Math.sqrt(ax * ax + ay * ay + az * az); if (!L) return; ax /= L; ay /= L; az /= L;
      var ux, uy, uz;
      if (o.u) { ux = o.u[0]; uy = o.u[1]; uz = o.u[2]; }
      else if (Math.abs(ax) < 0.9) { ux = 1; uy = 0; uz = 0; }
      else { ux = 0; uy = 0; uz = 1; }
      var d = ux * ax + uy * ay + uz * az; ux -= ax * d; uy -= ay * d; uz -= az * d;
      var ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      var vx = uy * az - uz * ay, vy = uz * ax - ux * az, vz = ux * ay - uy * ax; // V = U x a
      segs = segs || 10;
      var a0 = o.rot || 0, a1 = o.arc1 == null ? a0 + TP : o.arc1 + (o.rot || 0);
      var uvK = o.uv == null ? 0.5 : o.uv;
      var du = ru1 - ru0, dv = rv1 - rv0;
      function nrm(ct, st, ru, rv) {
        var nx = ct / (ru || 0.0001) * ux + st / (rv || 0.0001) * vx;
        var ny = ct / (ru || 0.0001) * uy + st / (rv || 0.0001) * vy;
        var nz = ct / (ru || 0.0001) * uz + st / (rv || 0.0001) * vz;
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        return [nx / nl, ny / nl, nz / nl];
      }
      for (var s = 0; s < segs; s++) {
        var t0 = a0 + (a1 - a0) * s / segs, t1 = a0 + (a1 - a0) * (s + 1) / segs;
        var c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        var pa0 = [p0[0] + (ux * c0 * ru0 + vx * s0 * rv0), p0[1] + (uy * c0 * ru0 + vy * s0 * rv0), p0[2] + (uz * c0 * ru0 + vz * s0 * rv0)];
        var pa1 = [p0[0] + (ux * c1 * ru0 + vx * s1 * rv0), p0[1] + (uy * c1 * ru0 + vy * s1 * rv0), p0[2] + (uz * c1 * ru0 + vz * s1 * rv0)];
        var pb0 = [p1[0] + (ux * c0 * ru1 + vx * s0 * rv1), p1[1] + (uy * c0 * ru1 + vy * s0 * rv1), p1[2] + (uz * c0 * ru1 + vz * s0 * rv1)];
        var pb1 = [p1[0] + (ux * c1 * ru1 + vx * s1 * rv1), p1[1] + (uy * c1 * ru1 + vy * s1 * rv1), p1[2] + (uz * c1 * ru1 + vz * s1 * rv1)];
        var n0 = nrm(c0, s0, ru0 + du * 0.5, rv0 + dv * 0.5), n1 = nrm(c1, s1, ru0 + du * 0.5, rv0 + dv * 0.5);
        var u0 = s / segs, u1 = (s + 1) / segs;
        put(pa0[0], pa0[1], pa0[2], n0[0], n0[1], n0[2], u0 * uvK + 0.37, 0.37, col, tile);
        put(pa1[0], pa1[1], pa1[2], n1[0], n1[1], n1[2], u1 * uvK + 0.37, 0.37, col, tile);
        put(pb1[0], pb1[1], pb1[2], n1[0], n1[1], n1[2], u1 * uvK + 0.37, 0.47, col, tile);
        put(pa0[0], pa0[1], pa0[2], n0[0], n0[1], n0[2], u0 * uvK + 0.37, 0.37, col, tile);
        put(pb1[0], pb1[1], pb1[2], n1[0], n1[1], n1[2], u1 * uvK + 0.37, 0.47, col, tile);
        put(pb0[0], pb0[1], pb0[2], n0[0], n0[1], n0[2], u0 * uvK + 0.37, 0.47, col, tile);
      }
      function cap(p, sgn, ru, rv) {
        var cc = [p[0] - ax * L * sgn, p[1] - ay * L * sgn, p[2] - az * L * sgn];
        var nx = ax * sgn, ny = ay * sgn, nz = az * sgn;
        for (var s = 0; s < segs; s++) {
          var t0 = a0 + (a1 - a0) * s / segs, t1 = a0 + (a1 - a0) * (s + 1) / segs;
          var c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
          put(p[0], p[1], p[2], nx, ny, nz, 0.37, 0.37, col, tile);
          put(p[0] + (ux * c0 * ru + vx * s0 * rv), p[1] + (uy * c0 * ru + vy * s0 * rv), p[2] + (uz * c0 * ru + vz * s0 * rv), nx, ny, nz, 0.47, 0.37, col, tile);
          put(p[0] + (ux * c1 * ru + vx * s1 * rv), p[1] + (uy * c1 * ru + vy * s1 * rv), p[2] + (uz * c1 * ru + vz * s1 * rv), nx, ny, nz, 0.47, 0.47, col, tile);
        }
      }
      if (o.cap0) cap(p0, -1, ru0, rv0);
      if (o.cap1) cap(p1, 1, ru1, rv1);
    }
    function cylZ(x, y, z0, z1, r0, r1, segs, tag, em, o) {
      tube([x, y, z0], [x, y, z1], r0, r0, r1, r1, segs, tag, em, o);
    }
    function cylY(x, z, y0, y1, r0, r1, segs, tag, em, o) {
      tube([x, y0, z], [x, y1, z], r0, r0, r1, r1, segs, tag, em, o);
    }
    function cylX(x0, x1, y, z, r0, r1, segs, tag, em, o) {
      tube([x0, y, z], [x1, y, z], r0, r0, r1, r1, segs, tag, em, o);
    }
    function sub(dx, dy, dz) {
      return makeCtx(arr, R,
        ox + (r0 * dx + r1 * dy + r2 * dz) * VS, oy + (r3 * dx + r4 * dy + r5 * dz) * VS, oz + (r6 * dx + r7 * dy + r8 * dz) * VS,
        VS, colorFor);
    }
    return { c: colOf, box: box, ball: ball, tube: tube, cylZ: cylZ, cylY: cylY, cylX: cylX, sub: sub };
  }

  /* ============================================================
     SHARED GUN PART HELPERS
     ============================================================ */
  var ROTX = function (a) { return RA.Geo.rotX3(a); };
  var ROTZ = function (a) { return RA.Geo.rotZ3(a); };

  // picatinny rail: slab + teeth
  function rail(k, y, z0, z1, w, teeth) {
    var len = z0 - z1, n = teeth || Math.max(4, Math.round(len / 0.05));
    k.box(0, y, (z0 + z1) / 2, w || 0.036, 0.014, len, 'dark', 0);
    for (var i = 0; i < n; i++) {
      var z = z0 - (i + 0.5) * (len - 0.012) / n;
      k.box(0, y + 0.012, z, (w || 0.036) * 0.80, 0.010, (len - 0.012) / n * 0.55, 'lite', 0);
    }
  }
  // glowing holo / red-dot sight (armoured hood + glass + glowing reticle dot)
  function holo(k, x, y, z, w, h, dotHex) {
    w = w || 0.05; h = h || 0.048;
    k.box(x, y, z, w + 0.012, 0.014, 0.115, 'dark', 0);                        // base plate
    k.box(x, y + 0.011, z - 0.03, w * 0.55, 0.012, 0.04, 'lite', 0);            // mount clamp
    k.box(x - w / 2, y + h / 2 + 0.006, z - 0.012, 0.009, h + 0.012, 0.036, 'lite', 0);   // left hood
    k.box(x + w / 2, y + h / 2 + 0.006, z - 0.012, 0.009, h + 0.012, 0.036, 'lite', 0);   // right hood
    k.box(x, y + h + 0.012, z - 0.012, w + 0.014, 0.009, 0.036, 'dark', 0);     // top bridge
    k.box(x, y + h * 0.58, z - 0.014, w * 0.70, h * 0.72, 0.003, '#66e8ff', 1); // lens glass
    k.ball(x, y + h * 0.60, z - 0.026, 0.0075, 0.0075, 0.004, 6, 4, dotHex || '#ff4d5e', 2); // reticle
    k.box(x, y + h + 0.024, z + 0.018, w * 0.46, 0.012, 0.045, 'dark', 0);      // battery hood
  }
  // iron sights: rear notch block + front post with protective wings
  function ironSights(k, y, zRear, zFront, h) {
    h = h || 0.034;
    k.box(0, y + h * 0.35, zRear, 0.036, h * 0.7, 0.03, 'dark', 0);
    k.box(-0.011, y + h * 0.85, zRear, 0.012, h * 0.4, 0.02, 'lite', 0);
    k.box(0.011, y + h * 0.85, zRear, 0.012, h * 0.4, 0.02, 'lite', 0);
    k.box(0, y + h * 0.9, zFront, 0.008, h * 1.1, 0.02, 'lite', 0);
    k.box(-0.014, y + h * 0.85, zFront, 0.006, h * 0.9, 0.02, 'dark', 0);
    k.box(0.014, y + h * 0.85, zFront, 0.006, h * 0.9, 0.02, 'dark', 0);
  }
  // sniper scope: lens tint hex, turrets, sunshade, mount rings
  function scope(k, y, z0, len, r, lensHex, ringTag) {
    var z1 = z0 - len;
    k.tube([0, y, z0], [0, y, z0 - len * 0.12], r * 0.86, r * 0.86, r, r, 14, 'dark', 0, { cap0: true });
    k.tube([0, y, z0 - len * 0.12], [0, y, z1 + len * 0.30], r, r, r, r, 14, 'dark', 0);
    k.tube([0, y, z1 + len * 0.30], [0, y, z1 + len * 0.06], r, r, r * 1.26, r * 1.26, 14, 'lite', 0);
    k.tube([0, y, z1 + len * 0.06], [0, y, z1], r * 1.26, r * 1.26, r * 1.36, r * 1.36, 14, 'dark', 0, { cap1: true }); // sunshade
    // lens discs (tinted glow)
    k.cylZ(0, y, z1 - 0.004, z1 + 0.004, r * 1.06, r * 1.06, 14, lensHex || '#39e6ff', 2, { cap0: true, cap1: true });
    k.cylZ(0, y, z0 + 0.004, z0 - 0.004, r * 0.72, r * 0.72, 12, lensHex || '#39e6ff', 1, { cap0: true, cap1: true });
    // mount rings + bases
    [z0 - len * 0.22, z1 + len * 0.34].forEach(function (mz) {
      k.cylZ(0, y, mz + 0.024, mz - 0.024, r * 1.16, r * 1.16, 12, ringTag || 'lite', 0, { cap0: true, cap1: true });
      k.box(0, y - r - 0.022, mz, 0.032, 0.05, 0.05, 'dark', 0);
    });
    // elevation + windage turrets
    k.cylY(0, z0 - len * 0.46, y + r - 0.004, y + r + 0.034, 0.021, 0.021, 8, 'lite', 0, { cap1: true });
    k.cylX(0.004, 0.036, y, z0 - len * 0.46, 0.019, 0.019, 8, 'lite', 0, { cap1: true });
    k.box(0, y - r - 0.006, z0 - len * 0.46, 0.05, 0.014, 0.06, 'lite', 0);
  }
  // angled pistol grip + trigger guard
  function gripStd(k, z, yTop) {
    var yt = (yTop == null ? -0.065 : yTop);
    k.box(0, yt - 0.055, z + 0.036, 0.050, 0.135, 0.066, 'dark', 0, ROTX(0.36));
    k.box(0, yt - 0.052, z + 0.062, 0.046, 0.112, 0.016, 'tape', 0, ROTX(0.36));   // grip tape panel
    k.box(0, yt - 0.124, z + 0.060, 0.054, 0.024, 0.072, 'accent', 0, ROTX(0.36)); // magwell base plate
    k.box(0, yt - 0.002, z - 0.004, 0.062, 0.030, 0.10, 'lite', 0, ROTX(0.36));     // beavertail
    k.box(0, -0.048, z - 0.055, 0.012, 0.012, 0.10, 'dark', 0);      // guard bottom
    k.box(0, -0.028, z - 0.105, 0.012, 0.045, 0.012, 'dark', 0);     // guard front
    k.box(0, -0.03, z - 0.05, 0.014, 0.03, 0.026, 'steel', 0);       // trigger
  }
  // curved magazine (segmented, ribbed)
  function magCurved(k, x, z, yTop, len, depth, tag, sweep) {
    sweep = sweep == null ? 0.055 : sweep;
    var n = 3, py = yTop, pz = z, tg = tag || 'dark';
    for (var i = 0; i < n; i++) {
      var ny = py - len / n, nz = pz - sweep / n;
      k.tube([x, py, pz], [x, ny, nz], 0.028, depth, 0.030, depth, 6, tg, 0, { rot: PI / 6 });
      k.box(x, py - len / n * 0.5, pz - sweep / n * 0.5, 0.058, 0.012, depth * 1.02, 'lite', 0);
      py = ny; pz = nz;
    }
    k.box(x, py - 0.014, pz, 0.064, 0.026, depth * 1.94, 'accent', 0);
  }
  // straight vertical magazine (ribs + baseplate)
  function magStraight(k, x, z, yTop, len, w, d, tag) {
    k.box(x, yTop - len * 0.5, z + 0.006, w * 1.9, len, d * 1.9, tag || 'dark', 0);
    [0.3, 0.65].forEach(function (f) { k.box(x, yTop - len * f, z + 0.006, w * 2.0, 0.012, d * 1.98, 'lite', 0); });
    k.box(x, yTop - len - 0.014, z + 0.008, w * 2.2, 0.026, d * 2.1, 'accent', 0);
    k.box(x, yTop - 0.006, z, w * 1.6, 0.014, d * 1.6, 'dark', 0);
  }
  // drum magazine
  function drumMag(k, x, y, z0, z1, r) {
    k.cylZ(x, y, z0, z1, r, r, 16, 'dark', 0, { cap0: true, cap1: true });
    k.cylZ(x, y, z0 - 0.012, z0 - 0.03, r * 0.96, r * 0.96, 16, 'lite', 0);
    k.cylZ(x, y, z0 - 0.03, z0 - 0.044, r * 0.42, r * 0.42, 12, 'accent', 0, { cap0: true });
    k.ball(x, y, z1 - 0.006, r * 0.28, r * 0.28, 0.014, 8, 4, 'glow', 1);
  }
  // muzzle brake: stacked rings with glowing ports
  function brake(k, y, z0, z1, r, glowHex) {
    k.cylZ(0, y, z0, z0 - 0.034, r * 1.42, r * 1.42, 12, 'dark', 0, { cap0: true });
    k.cylZ(0, y, z0 - 0.034, z1 + 0.022, r * 1.66, r * 1.50, 12, 'lite', 0);
    k.cylZ(0, y, z0 - 0.046, z0 - 0.062, r * 1.72, r * 1.72, 12, 'dark', 0);
    k.cylZ(0, y, z1 + 0.022, z1, r * 1.18, r * 1.18, 12, glowHex || 'glow', 2, { cap1: true });
    k.cylZ(0, y, z1 - 0.002, z1 - 0.02, r * 0.62, r * 0.62, 10, '#0a0e14', 0, { cap1: true });
    k.box(r * 1.52, y, (z0 + z1) / 2 - 0.006, 0.012, r * 0.86, 0.024, 'dark', 0);
    k.box(-r * 1.52, y, (z0 + z1) / 2 - 0.006, 0.012, r * 0.86, 0.024, 'dark', 0);
  }
  // suppressor
  function supp(k, y, z0, z1, r) {
    k.cylZ(0, y, z0, z0 - 0.03, r * 1.08, r * 1.2, 12, 'dark', 0, { cap0: true });
    k.cylZ(0, y, z0 - 0.03, z1 + 0.03, r * 1.2, r * 1.1, 12, 'lite', 0);
    k.cylZ(0, y, z1 + 0.03, z1, r * 0.98, r * 0.9, 12, 'accent', 0, { cap1: true });
    k.cylZ(0, y, z1 + 0.004, z1 - 0.004, r * 0.56, r * 0.56, 10, '#0a0e14', 0, { cap1: true });
    [0.35, 0.65].forEach(function (f) {
      k.cylZ(0, y, z0 - (z0 - z1) * f + 0.009, z0 - (z0 - z1) * f - 0.009, r * 1.24, r * 1.24, 12, 'dark', 0);
    });
  }
  // glowing energy coil rings around barrel
  function coils(k, y, z0, z1, n, r, tag, glowHex) {
    for (var i = 0; i < n; i++) {
      var z = z0 + (z1 - z0) * (i / Math.max(1, n - 1));
      k.cylZ(0, y, z + 0.02, z - 0.02, r * 1.24, r * 1.24, 12, tag || 'lite', 0, { cap0: true, cap1: true });
      k.cylZ(0, y, z + 0.012, z - 0.012, r * 1.04, r * 1.04, 12, glowHex || 'glow', 2);
    }
  }
  // gloved hand gripping a surface (palm, thumb, knuckles, cuff + sleeve)
  function hand(k, x, y, z, side, o) {
    o = o || {};
    var s = side || 1, up = o.up || 0;
    // palm + back of hand
    k.box(x, y, z, 0.094, 0.094, 0.115, 'glove', 0, ROTX(up));
    // knuckle guard plate
    k.box(x - s * 0.006, y + 0.046, z - 0.035, 0.088, 0.022, 0.058, 'lite', 0, ROTX(up));
    // thumb wrapping over the top
    k.box(x - s * 0.052, y + 0.028, z - 0.02, 0.028, 0.05, 0.075, 'glove', 0, ROTZ(s * 0.35));
    // fingers curling underneath
    for (var i = 0; i < 3; i++) {
      k.box(x - s * (0.012 + i * 0.004), y - 0.052, z - 0.04 + i * 0.032, 0.084, 0.026, 0.026, 'glove', 0);
    }
    // wrist cuff (accent band) + sleeve going back/down
    k.box(x + s * 0.008, y - 0.052, z + 0.072, 0.094, 0.090, 0.040, 'accent', 0, ROTX(0.12));
    k.box(x + s * 0.020, y - 0.105, z + 0.150, 0.086, 0.084, 0.14, 'sleeve', 0, ROTX(0.24));
    k.box(x + s * 0.026, y - 0.160, z + 0.250, 0.088, 0.086, 0.13, 'sleeve', 0, ROTX(0.24));
  }
  // both hands on a long gun: right on the grip, left under the handguard
  function hands(k, o) {
    o = o || {};
    var z1 = o.z1 == null ? 0.08 : o.z1, z2 = o.z2 == null ? -0.32 : o.z2;
    var y1 = o.y1 == null ? -0.105 : o.y1, y2 = o.y2 == null ? -0.115 : o.y2;
    hand(k, o.x1 == null ? 0.055 : o.x1, y1, z1, 1, { up: 0.34 });
    if (o.one) return;
    hand(k, o.x2 == null ? -0.022 : o.x2, y2, z2, -1, { up: -0.25 });
  }

  /* ============================================================
     WEAPON CLASS MODELS
     ============================================================ */
  function mkRifle(k, o) {
    o = o || {};
    var len = o.len || 0.74, wood = !!o.wood, stock = o.stock !== false;
    var bodyTop = 0.052, rB = o.barrelR || 0.017;
    // lower chassis (body) + bright chamfered upper receiver (lite)
    k.tube([0, 0.004, 0.115], [0, 0.004, -0.34], 0.043, 0.056, 0.040, 0.053, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.048, 0.112], [0, 0.048, -0.335], 0.030, 0.030, 0.028, 0.028, 8, 'lite', 0, { rot: PI / 8 });
    k.box(0, 0.076, -0.10, 0.036, 0.012, 0.30, 'lite', 0);                        // flat top deck
    // ejection port + brass deflector + forward assist + charging handle
    k.box(0.036, 0.050, -0.135, 0.012, 0.030, 0.085, 'dark', 0);
    k.box(0.040, 0.050, -0.088, 0.014, 0.032, 0.022, 'lite', 0);
    k.box(0.036, 0.072, -0.03, 0.020, 0.018, 0.05, 'lite', 0);
    k.box(0.022, 0.062, 0.085, 0.07, 0.014, 0.026, 'dark', 0);
    k.box(0.052, 0.062, 0.07, 0.016, 0.02, 0.03, 'accent', 0);
    // magwell + magazine release
    k.box(0, -0.025, -0.145, 0.066, 0.075, 0.10, 'body', 0, ROTX(-0.12));
    k.box(0.036, -0.02, -0.10, 0.014, 0.026, 0.024, 'accent', 0);
    // handguard with vents + glow line + side rails
    var hgEnd = o.hg ? -0.50 : -0.60;
    k.tube([0, 0.020, -0.34], [0, 0.020, hgEnd], 0.036, 0.045, 0.032, 0.040, 8, wood ? 'wood' : 'dark', 0, { rot: PI / 8 });
    for (var i = 0; i < 4; i++) {
      var vz = -0.37 - i * 0.062;
      k.box(0.043, 0.020, vz, 0.012, 0.022, 0.036, 'lite', 0);
      k.box(-0.043, 0.020, vz, 0.012, 0.022, 0.036, 'lite', 0);
    }
    k.box(0.041, 0.046, (hgEnd - 0.34) / 2, 0.008, 0.010, 0.20, 'glow', 1);
    k.box(-0.041, 0.046, (hgEnd - 0.34) / 2, 0.008, 0.010, 0.20, 'glow', 1);
    k.box(0.047, 0.016, -0.45, 0.014, 0.018, 0.16, 'dark', 0);
    k.box(-0.047, 0.016, -0.45, 0.014, 0.018, 0.16, 'dark', 0);
    // full-length top rail
    rail(k, bodyTop + 0.036, 0.02, hgEnd + 0.02, 0.036, 10);
    // gas block + barrel + muzzle
    var zB = hgEnd + 0.02;
    k.cylZ(0, 0.025, zB + 0.03, zB - 0.045, rB * 1.9, rB * 1.5, 10, 'dark', 0, { cap0: true });
    k.box(0, 0.062, zB - 0.01, 0.018, 0.03, 0.03, 'lite', 0);
    k.cylZ(0, 0.025, zB - 0.045, -(len - 0.055), rB * 1.12, rB * 0.96, 12, 'steel', 0);
    if (o.supp) supp(k, 0.025, -(len - 0.055), -len, rB * 1.9);
    else brake(k, 0.025, -(len - 0.055), -len, rB * 1.25, o.glowHex);
    // optic
    if (o.scope) scope(k, 0.135, -0.03, 0.38, 0.036, o.lensHex, 'lite');
    else if (o.holo !== false) holo(k, 0, bodyTop + 0.062, -0.16, 0.052, 0.046, o.dotHex);
    else ironSights(k, bodyTop + 0.048, 0.04, zB + 0.01, 0.030);
    // angled foregrip (carbines) — small stub under the handguard
    if (o.afg) k.box(0, -0.032, -0.44, 0.036, 0.07, 0.05, 'dark', 0, ROTX(-0.35));
    // grip + trigger guard
    gripStd(k, -0.02, -0.065);
    // magazine
    if (o.drum) drumMag(k, 0, -0.155, -0.09, -0.215, 0.082);
    else if (o.mag) magStraight(k, 0, -0.15, -0.055, o.mag, 0.024, 0.040, 'dark');
    else magCurved(k, 0, -0.135, -0.055, 0.205, 0.040, o.ak ? 'accent' : 'dark', o.ak ? 0.085 : 0.058);
    // stock: buffer tube + adjustable stock + cheek rest + buttpad
    if (stock) {
      if (o.lightStock) {
        k.cylZ(0, 0.036, 0.11, 0.28, 0.014, 0.014, 8, 'lite', 0);
        k.tube([0, 0.032, 0.24], [0, 0.018, 0.34], 0.036, 0.052, 0.038, 0.058, 8, 'dark', 0, { rot: PI / 8 });
        k.box(0, 0.02, 0.365, 0.058, 0.128, 0.026, 'lite', 0);
        k.box(0, 0.074, 0.29, 0.03, 0.022, 0.10, 'accent', 0);
      } else {
        k.cylZ(0, 0.034, 0.11, 0.20, 0.020, 0.020, 8, 'lite', 0);
        k.tube([0, 0.032, 0.17], [0, 0.010, 0.34], 0.032, 0.046, 0.038, 0.062, 8, wood ? 'wood' : 'dark', 0, { rot: PI / 8 });
        k.box(0, 0.080, 0.235, 0.036, 0.030, 0.15, wood ? 'wood' : 'lite', 0);   // cheek rest
        k.box(0, 0.010, 0.356, 0.064, 0.132, 0.030, 'dark', 0);                   // buttpad
        k.box(0, 0.010, 0.372, 0.058, 0.120, 0.012, 'accent', 0);
        k.box(0, -0.026, 0.30, 0.028, 0.030, 0.10, 'dark', 0);                    // underside strut
      }
    }
    if (o.ak) {
      k.cylZ(0, 0.025, hgEnd - 0.01, -(len - 0.05), 0.02, 0.017, 10, 'steel', 0);
      k.cylY(0, -(len - 0.10), 0.03, 0.085, 0.014, 0.014, 8, 'dark', 0, { cap1: true }); // front sight post
    }
    hands(k, { z1: 0.085, z2: o.hg ? -0.40 : -0.34, y1: -0.10, y2: -0.118 });
  }

  function mkSMG(k, o) {
    o = o || {};
    var len = o.len || 0.56;
    // compact two-tone receiver
    k.tube([0, 0.004, 0.09], [0, 0.004, -0.24], 0.040, 0.052, 0.038, 0.048, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.044, 0.088], [0, 0.044, -0.235], 0.028, 0.028, 0.026, 0.026, 8, 'lite', 0, { rot: PI / 8 });
    k.box(0, 0.070, -0.08, 0.034, 0.010, 0.26, 'lite', 0);
    k.box(0.034, 0.046, -0.10, 0.012, 0.028, 0.07, 'dark', 0);                 // ejection port
    k.box(0.030, 0.066, 0.03, 0.06, 0.012, 0.022, 'dark', 0);                  // charging handle
    // stubby shroud + barrel
    k.tube([0, 0.022, -0.24], [0, 0.022, -0.46], 0.032, 0.040, 0.030, 0.036, 8, 'lite', 0, { rot: PI / 8 });
    for (var i = 0; i < 3; i++) {
      k.box(0.036, 0.022, -0.28 - i * 0.05, 0.010, 0.020, 0.03, 'dark', 0);
      k.box(-0.036, 0.022, -0.28 - i * 0.05, 0.010, 0.020, 0.03, 'dark', 0);
    }
    k.cylZ(0, 0.025, -0.44, -(len - 0.045), 0.015, 0.014, 10, 'steel', 0);
    if (o.supp) supp(k, 0.025, -(len - 0.045), -len, 0.026);
    else brake(k, 0.025, -(len - 0.045), -len, 0.017, o.glowHex);
    // top rail + holo
    rail(k, 0.080, 0.02, -0.30, 0.034, 7);
    holo(k, 0, 0.106, -0.12, 0.048, 0.042, o.dotHex);
    // side glow strip
    k.box(0.041, 0.036, -0.30, 0.007, 0.009, 0.15, 'glow', 1);
    k.box(-0.041, 0.036, -0.30, 0.007, 0.009, 0.15, 'glow', 1);
    // grip + long straight magazine
    gripStd(k, -0.02, -0.06);
    if (o.mag === 'box') magStraight(k, 0, -0.13, -0.055, 0.20, 0.024, 0.038, 'dark');
    else magStraight(k, 0, -0.11, -0.045, o.magLen || 0.22, 0.024, 0.038, o.magTag || 'dark');
    // folding wire stock + buttplate
    k.cylZ(0, 0.032, 0.10, 0.25, 0.012, 0.012, 8, 'lite', 0);
    k.box(0, 0.032, 0.268, 0.048, 0.11, 0.030, 'dark', 0);
    k.box(0, 0.032, 0.288, 0.054, 0.122, 0.018, 'accent', 0);
    k.box(0, 0.082, 0.19, 0.026, 0.024, 0.16, 'lite', 0);                     // cheek bar
    // angled foregrip
    if (o.fore) k.box(0, -0.034, -0.34, 0.036, 0.075, 0.05, 'dark', 0, ROTX(-0.3));
    hands(k, { z1: 0.085, z2: o.fore ? -0.35 : -0.28, y1: -0.09, y2: -0.112 });
  }

  function mkShotgun(k, o) {
    o = o || {};
    var len = o.len || 0.84, wood = !!o.wood, rB = o.barrelR || 0.024;
    // receiver (two-tone)
    k.tube([0, 0.004, 0.14], [0, 0.004, -0.24], 0.046, 0.060, 0.042, 0.054, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.048, 0.136], [0, 0.048, -0.236], 0.030, 0.030, 0.028, 0.028, 8, 'lite', 0, { rot: PI / 8 });
    k.box(0.036, 0.046, -0.10, 0.012, 0.03, 0.08, 'dark', 0);                   // ejection port
    // barrel(s)
    k.cylZ(0, 0.052, -0.22, -(len - 0.05), rB, rB * 0.94, 12, 'steel', 0);
    if (o.double) {
      k.cylZ(0, 0.052 + rB * 1.7, -0.22, -(len - 0.05), rB, rB * 0.94, 12, 'steel', 0);
      k.box(0, 0.052 + rB * 0.85, -(len - 0.05), 0.02, rB * 3.5, 0.03, 'lite', 0);
      k.box(0, 0.052 + rB * 0.85, -0.30, 0.026, rB * 3.6, 0.05, 'accent', 0);
    } else {
      // magazine tube + pump forend with grooves
      k.cylZ(0, 0.006, -0.22, -(len - 0.2), 0.019, 0.019, 10, 'dark', 0, { cap1: true });
      k.tube([0, 0.006, -0.32], [0, 0.006, -0.50], 0.050, 0.044, 0.046, 0.040, 8, wood ? 'wood' : 'dark', 0, { rot: PI / 8 });
      for (var i = 0; i < 5; i++) k.box(0, -0.038, -0.335 - i * 0.04, 0.07, 0.008, 0.018, 'lite', 0);
      k.box(0, 0.052 + rB + 0.010, -(len + 0.22) / 2, 0.016, 0.012, len - 0.3, 'dark', 0); // heat shield rib
      if (o.drum) drumMag(k, 0, -0.105, -0.10, -0.20, 0.072);
    }
    brake(k, 0.052, -(len - 0.05), -len, rB * 0.9, o.glowHex);
    // bead sight + rib
    k.box(0, 0.052 + rB + 0.012, -(len - 0.16), 0.014, 0.010, 0.30, 'dark', 0);
    k.ball(0, 0.052 + rB + 0.028, -(len - 0.12), 0.011, 0.011, 0.011, 6, 4, 'glow', 2);
    // side shell holder
    for (var s = 0; s < 3; s++) {
      k.cylZ(0.056, 0.010, 0.05 - s * 0.05, 0.02 - s * 0.05, 0.014, 0.014, 8, s % 2 ? 'accent' : 'dark', 0, { cap0: true, cap1: true });
    }
    k.box(0.054, 0.010, 0.035, 0.02, 0.05, 0.17, 'dark', 0);
    gripStd(k, -0.03, -0.065);
    // stock
    if (o.stock !== false) {
      k.tube([0, 0.014, 0.14], [0, 0.0, o.sawed ? 0.24 : 0.36], 0.032, 0.048, 0.038, 0.062, 8, wood ? 'wood' : 'dark', 0, { rot: PI / 8 });
      k.box(0, 0.0, o.sawed ? 0.255 : 0.375, 0.06, 0.13, 0.03, 'dark', 0);
      k.box(0, 0.0, (o.sawed ? 0.268 : 0.388), 0.056, 0.12, 0.012, 'accent', 0);
      if (!o.sawed) k.box(0, 0.082, 0.235, 0.032, 0.032, 0.15, wood ? 'wood' : 'lite', 0);
    }
    hands(k, { z1: 0.09, z2: -0.41, y1: -0.095, y2: -0.105 });
  }

  function mkSniper(k, o) {
    o = o || {};
    var len = o.len || 1.13, wood = !!o.wood;
    // receiver
    k.tube([0, 0.004, 0.13], [0, 0.004, -0.42], 0.042, 0.056, 0.038, 0.050, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.046, 0.128], [0, 0.046, -0.415], 0.028, 0.028, 0.026, 0.026, 8, 'lite', 0, { rot: PI / 8 });
    k.box(0.034, 0.046, -0.16, 0.012, 0.028, 0.09, 'dark', 0);                 // ejection port
    k.tube([0, 0.020, -0.42], [0, 0.020, -0.68], 0.030, 0.036, 0.026, 0.030, 8, wood ? 'wood' : 'lite', 0, { rot: PI / 8 });
    // fluted match barrel + muzzle brake
    k.cylZ(0, 0.026, -0.66, -(len - 0.07), 0.019, 0.015, 12, 'steel', 0);
    k.cylZ(0.012, 0.026, -0.70, -0.96, 0.007, 0.006, 6, 'dark', 0);
    k.cylZ(-0.012, 0.026, -0.70, -0.96, 0.007, 0.006, 6, 'dark', 0);
    brake(k, 0.026, -(len - 0.07), -len, 0.022, o.glowHex || '#39e6ff');
    // big scope with tinted lens + sunshade
    scope(k, 0.140, -0.02, o.scopeLen || 0.46, 0.040, o.lensHex || '#39e6ff', 'lite');
    rail(k, 0.072, 0.02, -0.40, 0.032, 8);
    // bolt handle + bolt body
    k.cylX(0.03, 0.10, 0.05, -0.06, 0.012, 0.012, 8, 'lite', 0, { cap1: true });
    k.ball(0.108, 0.05, -0.06, 0.019, 0.019, 0.019, 8, 5, 'accent', 0);
    k.cylZ(0.0, 0.05, 0.02, -0.13, 0.016, 0.016, 10, 'lite', 0);
    // stock with cheek rest + butt hook + monopod
    k.tube([0, 0.014, 0.13], [0, 0.0, 0.44], 0.030, 0.044, 0.036, 0.062, 8, wood ? 'wood' : 'dark', 0, { rot: PI / 8 });
    k.box(0, 0.072, 0.28, 0.036, 0.038, 0.21, wood ? 'wood' : 'lite', 0);
    k.box(0, 0.0, 0.455, 0.058, 0.14, 0.032, 'dark', 0);
    k.box(0, 0.0, 0.472, 0.054, 0.13, 0.012, 'accent', 0);
    k.box(0, -0.06, 0.20, 0.03, 0.03, 0.12, 'dark', 0);
    k.box(0, -0.07, 0.44, 0.03, 0.07, 0.04, 'dark', 0);
    // bipod
    k.tube([0.045, -0.02, -0.80], [0.11, -0.24, -0.86], 0.012, 0.012, 0.010, 0.010, 7, 'dark', 0);
    k.tube([-0.045, -0.02, -0.80], [-0.11, -0.24, -0.86], 0.012, 0.012, 0.010, 0.010, 7, 'dark', 0);
    k.box(0, -0.03, -0.80, 0.08, 0.03, 0.04, 'lite', 0);
    // magazine
    if (o.boxMag) magStraight(k, 0, -0.16, -0.055, 0.17, 0.024, 0.042, 'dark');
    else magCurved(k, 0, -0.14, -0.055, 0.16, 0.040, 'dark', 0.03);
    gripStd(k, 0.0, -0.065);
    hands(k, { z1: 0.09, z2: -0.36, y1: -0.09, y2: -0.115 });
  }

  function mkPistol(k, o) {
    o = o || {};
    var len = o.len || 0.52, slideTag = o.slideTag || 'lite', r = o.r || 0.028;
    // slide (bright chamfered prism) + frame
    k.tube([0, 0.030, 0.03], [0, 0.030, -0.30], r, r * 1.25, r * 0.94, r * 1.18, 8, slideTag, 0, { rot: PI / 8, cap0: true, cap1: true });
    k.box(0, -0.008, -0.13, r * 1.72, 0.034, 0.28, 'dark', 0);
    k.box(0, -0.026, -0.10, r * 1.6, 0.012, 0.16, 'lite', 0);                   // accessory rail
    k.box(0.033, 0.048, -0.10, 0.012, 0.022, 0.085, 'dark', 0);                 // ejection port
    k.box(0, 0.062, -0.06, 0.012, 0.010, 0.12, 'lite', 0);                      // slide rib
    // barrel tip
    k.cylZ(0, 0.03, -0.29, -(len - 0.03), 0.014, 0.013, 10, 'steel', 0);
    if (o.supp) supp(k, 0.03, -(len - 0.03), -len, 0.028);
    else brake(k, 0.03, -(len - 0.03), -len, 0.016, o.glowHex);
    // slide serrations (rear + front)
    for (var i = 0; i < 5; i++) {
      k.box(r * 0.98, 0.032, 0.014 - i * 0.017, 0.008, 0.034, 0.008, 'dark', 0);
      k.box(-r * 0.98, 0.032, 0.014 - i * 0.017, 0.008, 0.034, 0.008, 'dark', 0);
    }
    // sights
    k.box(0, r * 1.25 + 0.038, -0.27, 0.012, 0.018, 0.018, 'dark', 0);
    k.box(-0.014, r * 1.25 + 0.038, 0.02, 0.012, 0.018, 0.014, 'dark', 0);
    k.box(0.014, r * 1.25 + 0.038, 0.02, 0.012, 0.018, 0.014, 'dark', 0);
    k.box(0, r * 1.25 + 0.047, 0.02, 0.009, 0.010, 0.014, 'accent', 1);
    if (o.holo) holo(k, 0, r * 1.25 + 0.042, -0.12, 0.044, 0.038, o.dotHex);
    // grip + trigger guard
    k.box(0, -0.085, 0.065, 0.052, 0.17, 0.072, 'dark', 0, ROTX(0.30));
    k.box(0, -0.085, 0.098, 0.046, 0.14, 0.018, 'tape', 0, ROTX(0.30));
    k.box(0, -0.164, 0.092, 0.058, 0.026, 0.080, 'accent', 0, ROTX(0.30));
    k.box(0, -0.055, -0.10, 0.014, 0.014, 0.11, 'dark', 0);
    k.box(0, -0.03, -0.155, 0.014, 0.05, 0.014, 'dark', 0);
    k.box(0, -0.035, -0.09, 0.016, 0.03, 0.026, 'steel', 0);
    if (o.revolver) {
      // fluted cylinder + vent rib + hammer
      k.cylZ(0, 0.03, 0.02, -0.10, 0.048, 0.048, 12, 'lite', 0, { cap0: true, cap1: true });
      for (var c = 0; c < 6; c++) {
        var a = c / 6 * TP;
        k.cylZ(Math.cos(a) * 0.040, 0.03 + Math.sin(a) * 0.040, 0.016, -0.096, 0.010, 0.010, 6, 'dark', 0);
      }
      k.box(0, 0.098, 0.03, 0.02, 0.04, 0.03, 'steel', 0, ROTX(-0.4));
      k.tube([0, 0.028, -0.02], [0, 0.028, -len + 0.03], 0.03, 0.036, 0.022, 0.026, 8, 'lite', 0, { rot: PI / 8 });
      k.box(0, 0.068, -(len - 0.04) / 2 - 0.04, 0.018, 0.016, len - 0.14, 'dark', 0);  // rib
      k.box(0, -0.006, -0.07, 0.03, 0.02, 0.06, 'dark', 0);
    }
    if (o.railPistol) {
      k.cylZ(0.03, 0.075, -0.20, -(len - 0.06), 0.012, 0.010, 8, 'steel', 0);
      k.cylZ(-0.03, 0.075, -0.20, -(len - 0.06), 0.012, 0.010, 8, 'steel', 0);
      coils(k, 0.04, -0.20, -(len - 0.09), 3, 0.03, 'lite', o.glowHex || '#7df6ff');
    }
    if (o.duo) hand(k, o.offX + 0.05, -0.115, 0.10, 1, { up: 0.30 });
    else hand(k, 0.055, -0.115, 0.10, 1, { up: 0.30 });
  }

  function mkDual(k) {
    mkPistol(k.sub(-0.19, 0, 0), { len: 0.54, offX: 0, duo: true, slideTag: 'lite' });
    mkPistol(k.sub(0.19, 0, 0), { len: 0.54, offX: 0, duo: true, slideTag: 'lite' });
  }

  function mkCrossbow(k) {
    var len = 1.0;
    k.tube([0, 0.01, 0.14], [0, 0.01, -0.22], 0.040, 0.05, 0.034, 0.042, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.044, 0.136], [0, 0.044, -0.216], 0.026, 0.026, 0.024, 0.024, 8, 'lite', 0, { rot: PI / 8 });
    k.box(0, 0.012, -0.5, 0.04, 0.045, 0.62, 'dark', 0);            // stock beam
    k.box(0, 0.043, -0.5, 0.034, 0.012, 0.5, 'lite', 0);
    // recurved bow limbs (segmented tubes) + limb tips
    for (var s = -1; s <= 1; s += 2) {
      k.tube([0, 0.02, -0.42], [s * 0.20, 0.02, -0.46], 0.018, 0.02, 0.014, 0.016, 8, 'accent', 0);
      k.tube([s * 0.20, 0.02, -0.46], [s * 0.36, 0.02, -0.54], 0.014, 0.016, 0.008, 0.010, 8, 'lite', 0);
      k.tube([s * 0.36, 0.02, -0.54], [s * 0.30, 0.02, -0.66], 0.008, 0.010, 0.006, 0.008, 8, 'accent', 0);
      k.ball(s * 0.30, 0.02, -0.665, 0.012, 0.012, 0.012, 6, 4, 'glow', 2);
    }
    k.box(0, 0.02, -0.60, 0.60, 0.006, 0.006, 'glow', 2);          // string
    k.box(0, 0.02, -0.98, 0.03, 0.03, 0.10, 'steel', 0);           // bolt rail tip
    k.box(0, 0.02, -1.0, 0.012, 0.012, 0.09, 'glow', 2);
    holo(k, 0, 0.112, -0.10, 0.044, 0.04, '#ffd34d');
    rail(k, 0.066, 0.02, -0.34, 0.03, 5);
    gripStd(k, -0.02, -0.055);
    k.tube([0, 0.01, 0.14], [0, 0.0, 0.34], 0.030, 0.044, 0.034, 0.058, 8, 'dark', 0, { rot: PI / 8 });
    k.box(0, 0.0, 0.355, 0.056, 0.12, 0.03, 'dark', 0);
    k.box(0, 0.0, 0.372, 0.052, 0.112, 0.012, 'accent', 0);
    hands(k, { z1: 0.10, z2: -0.30 });
  }

  function mkBow(k) {
    // riser + grip + limbs (curved multi-segment) + string + nocked arrow
    k.tube([0.02, 0.20, -0.03], [0.02, 0.0, -0.06], 0.02, 0.026, 0.022, 0.030, 8, 'dark', 0);
    k.tube([0.02, -0.20, -0.03], [0.02, 0.0, -0.06], 0.02, 0.026, 0.022, 0.030, 8, 'dark', 0);
    k.box(0.02, 0.0, -0.055, 0.05, 0.30, 0.062, 'body', 0);
    k.box(0.048, 0.0, -0.055, 0.012, 0.20, 0.034, 'lite', 0);
    for (var s = -1; s <= 1; s += 2) {
      k.tube([0.02, s * 0.16, -0.03], [0.02, s * 0.30, 0.005], 0.020, 0.026, 0.016, 0.020, 8, 'lite', 0);
      k.tube([0.02, s * 0.30, 0.005], [0.02, s * 0.42, 0.055], 0.016, 0.020, 0.008, 0.012, 8, 'accent', 0);
      k.ball(0.02, s * 0.425, 0.058, 0.014, 0.014, 0.014, 6, 4, 'glow', 2);
    }
    k.box(0.02, 0.0, 0.085, 0.008, 0.85, 0.008, 'glow', 1);        // string
    k.box(0.02, 0.0, 0.058, 0.028, 0.028, 0.014, 'accent', 0);     // nock
    k.cylZ(0.02, 0.0, -0.10, -0.98, 0.012, 0.012, 8, 'lite', 0);   // arrow shaft
    k.tube([0.02, 0, -0.94], [0.02, 0, -1.02], 0.026, 0.026, 0.004, 0.004, 6, 'glow', 2);
    k.box(0.02, 0.0, -0.16, 0.006, 0.09, 0.12, 'accent', 0);       // fletching
    k.box(0.02, 0.0, -0.16, 0.09, 0.006, 0.12, 'accent', 0);
    k.box(0.02, 0.0, -0.08, 0.04, 0.05, 0.03, 'body', 0);
    // sight pin
    k.cylX(0.02, 0.10, 0.11, -0.05, 0.010, 0.010, 6, 'lite', 0);
    k.ball(0.10, 0.11, -0.05, 0.013, 0.013, 0.013, 6, 4, 'glow', 2);
    hand(k, 0.05, -0.10, 0.08, 1, { up: 0.35 });
    hand(k, 0.02, -0.02, -0.06, -1, { up: -0.2 });
  }

  function mkMelee(k, kind) {
    if (kind === 'katana' || kind === 'machete' || kind === 'knife' || kind === 'lightsaber') {
      var bladeLen = kind === 'katana' ? 0.98 : (kind === 'machete' ? 0.70 : (kind === 'lightsaber' ? 1.06 : 0.36));
      var wide = kind === 'katana' ? 0.040 : (kind === 'machete' ? 0.056 : (kind === 'knife' ? 0.030 : 0.028));
      if (kind !== 'lightsaber') {
        // wrapped handle (tsuka / grip tape) + pommel
        k.cylZ(0, 0, 0.36, 0.05, 0.023, 0.022, 12, 'dark', 0, { cap0: true });
        for (var w = 0; w < 6; w++) {
          k.cylZ(0, 0, 0.335 - w * 0.048, 0.305 - w * 0.048, 0.0255, 0.0255, 8, w % 2 ? 'accent' : 'tape', 0);
        }
        k.ball(0, 0, 0.375, 0.027, 0.027, 0.022, 8, 5, 'lite', 0);
        // guard (tsuba / crossguard) + habaki collar
        k.cylZ(0, 0, 0.055, 0.03, 0.058, 0.056, 16, 'lite', 0, { cap0: true, cap1: true });
        k.cylZ(0, 0, 0.032, 0.008, 0.021, 0.019, 8, 'accent', 0);
        k.box(0, 0, 0.010, 0.036, 0.012, 0.03, 'lite', 0);          // habaki
        // blade: two-segment slightly swept blade + glowing edge + spine
        var bend = kind === 'katana' ? 0.055 : (kind === 'machete' ? 0.0 : 0.0);
        k.tube([0, 0, 0.0], [bend * 0.4, 0, -bladeLen * 0.55], 0.010, wide, 0.009, wide * 0.94, 8, 'lite', 0);
        k.tube([bend * 0.4, 0, -bladeLen * 0.55], [bend, 0, -bladeLen + 0.09], 0.009, wide * 0.94, 0.008, wide * 0.80, 8, 'lite', 0);
        k.tube([bend, 0, -bladeLen + 0.09], [bend * 1.3, 0, -bladeLen], 0.008, wide * 0.80, 0.003, 0.008, 8, 'glow', 2);
        k.box(0, -wide * 0.80, -bladeLen / 2 + 0.01, 0.016, 0.007, bladeLen - 0.12, 'glow', 2);   // edge light
        k.box(bend * 0.5, wide * 0.78, -bladeLen / 2 + 0.01, 0.014, 0.005, bladeLen - 0.14, 'dark', 0); // spine
        if (kind === 'knife') {
          for (var t = 0; t < 4; t++) k.box(0, wide * 0.94, -0.09 - t * 0.05, 0.014, 0.014, 0.02, 'dark', 0); // serrations
        }
        if (kind === 'machete') k.box(0.0, wide * 0.9, -0.5, 0.02, 0.014, 0.10, 'dark', 0);
      } else {
        // OP lightsaber: hilt with glowing rings + blazing double-bright blade
        [0.32, 0.24, 0.16, 0.10].forEach(function (z) { k.cylZ(0, 0, z + 0.012, z - 0.012, 0.030, 0.030, 10, 'accent', 0); });
        k.cylZ(0, 0, 0.09, 0.05, 0.034, 0.05, 12, 'lite', 0);
        k.cylZ(0, 0, 0.05, 0.02, 0.05, 0.03, 12, 'glow', 2);
        k.cylZ(0, 0, 0.02, -1.06, 0.042, 0.036, 12, 'glow', 2);
        k.cylZ(0, 0, 0.02, -1.04, 0.022, 0.018, 10, '#ffffff', 2);
        k.ball(0, 0, -1.08, 0.03, 0.03, 0.04, 8, 5, 'glow', 2);
      }
      hand(k, 0.02, -0.03, 0.20, 1, { up: 0.3 });
      if (kind === 'katana') hand(k, -0.02, -0.035, 0.44, -1, { up: -0.2 });
      return;
    }
    if (kind === 'hammer') {
      k.cylZ(0, 0, 0.30, -0.66, 0.024, 0.022, 10, 'dark', 0, { cap0: true });
      [0.22, 0.10, -0.02].forEach(function (z) { k.cylZ(0, 0, z + 0.02, z - 0.02, 0.028, 0.028, 8, 'accent', 0); });
      k.cylX(-0.17, 0.17, 0, -0.78, 0.10, 0.10, 12, 'body', 0, { cap0: true, cap1: true });
      k.cylX(-0.185, 0.185, 0, -0.78, 0.045, 0.045, 10, 'glow', 1);
      k.cylX(-0.19, 0.19, 0, -0.78, 0.028, 0.028, 8, 'lite', 0);
      k.ball(0, 0.02, -0.78, 0.05, 0.05, 0.05, 8, 5, 'glow', 2);
      k.cylZ(0, 0, -0.62, -0.70, 0.06, 0.04, 10, 'lite', 0);
      hand(k, 0.02, -0.03, 0.22, 1, { up: 0.3 });
      hand(k, -0.02, -0.035, -0.10, -1, { up: -0.2 });
      return;
    }
    if (kind === 'axe') {
      k.cylZ(0, 0, 0.30, -0.86, 0.026, 0.022, 10, 'dark', 0, { cap0: true });
      [0.24, 0.10, -0.05].forEach(function (z) { k.cylZ(0, 0, z + 0.02, z - 0.02, 0.030, 0.030, 8, 'accent', 0); });
      // double blades
      k.tube([-0.03, 0, -0.78], [-0.30, 0, -0.78], 0.05, 0.20, 0.012, 0.26, 8, 'lite', 0);
      k.tube([0.03, 0, -0.78], [0.30, 0, -0.78], 0.05, 0.20, 0.012, 0.26, 8, 'lite', 0);
      k.box(-0.30, 0, -0.78, 0.02, 0.52, 0.02, 'glow', 2);
      k.box(0.30, 0, -0.78, 0.02, 0.52, 0.02, 'glow', 2);
      k.tube([0, 0, -0.70], [0, 0, -0.92], 0.035, 0.04, 0.008, 0.012, 8, 'steel', 0);
      hand(k, 0.02, -0.03, 0.22, 1, { up: 0.3 });
      hand(k, -0.02, -0.035, -0.10, -1, { up: -0.2 });
      return;
    }
    if (kind === 'baseball') {
      k.tube([0, 0.02, 0.34], [0, 0.02, -0.10], 0.024, 0.024, 0.030, 0.030, 12, 'dark', 0, { cap0: true });
      k.ball(0, 0.02, 0.36, 0.032, 0.032, 0.03, 8, 5, 'accent', 0);
      k.tube([0, 0.02, -0.10], [0, 0.02, -0.86], 0.030, 0.030, 0.052, 0.052, 12, 'wood', 0);
      k.ball(0, 0.02, -0.87, 0.054, 0.054, 0.05, 10, 6, 'wood', 0);
      k.cylZ(0, 0.02, -0.30, -0.33, 0.034, 0.034, 10, 'glow', 1);
      hand(k, 0.02, -0.03, 0.24, 1, { up: 0.3 });
      hand(k, -0.02, -0.035, 0.0, -1, { up: -0.2 });
    }
  }

  function mkGrenade(k, kind) {
    var r = kind === 'blackhole' ? 0.10 : (kind === 'annihilator' ? 0.11 : 0.09);
    k.ball(0, 0.02, -0.02, r, r * 1.14, r, 14, 9, kind === 'blackhole' ? 'dark' : 'body', 0);
    k.cylZ(0, 0.02, 0.02, -0.02, r * 1.05, r * 1.05, 14, 'lite', 0);
    // fragmentation belt rings
    k.cylZ(0, 0.02, 0.045, 0.035, r * 1.02, r * 1.02, 14, 'accent', 0);
    k.cylZ(0, 0.02, -0.08, -0.09, r * 1.02, r * 1.02, 14, 'accent', 0);
    // fuse assembly + safety pin ring + spoon
    k.cylY(0, -0.02, 0.02 + r * 1.12, 0.02 + r * 1.12 + 0.05, 0.04, 0.036, 10, 'lite', 0, { cap1: true });
    k.box(0.07, 0.02 + r * 1.12 + 0.03, -0.02, 0.07, 0.018, 0.02, 'lite', 0);
    k.box(0.10, 0.02 + r * 1.12 + 0.01, -0.02, 0.022, 0.05, 0.022, 'lite', 0);
    k.ball(0.098, 0.02 + r * 1.12 + 0.048, -0.02, 0.02, 0.02, 0.012, 8, 4, 'glow', 2);
    k.box(-0.085, 0.02 + r * 1.1, -0.02, 0.02, 0.055, 0.02, 'accent', 0, ROTZ(-0.3)); // safety lever
    k.ball(0, 0.02, -0.02 - r * 0.86, 0.035, 0.035, 0.012, 8, 4, 'glow', 2);
    if (kind === 'blackhole') {
      k.ball(0, 0.02, -0.02, r * 0.55, r * 0.55, r * 0.55, 10, 6, '#b26bff', 2);
      k.cylZ(0, 0.02, -0.02 + r * 1.02, -0.02 - r * 1.02, r * 1.15, r * 1.15, 16, 'glow', 1);
    }
    if (kind === 'annihilator') {
      k.cylX(-r * 1.15, r * 1.15, 0.02, -0.02, 0.022, 0.022, 10, 'glow', 2);
      k.cylY(0, -0.02, 0.02 - r * 1.2, 0.02 + r * 1.2, 0.022, 0.022, 10, 'glow', 2);
      k.cylZ(0, 0.02, -0.02 + r * 0.55, -0.02 - r * 0.55, 0.022, 0.022, 10, 'glow', 2);
    }
    hand(k, 0.055, -0.115, 0.075, 1, { up: 0.30 });
  }

  function mkLauncher(k, kind) {
    if (kind === 'flamethrower') {
      k.tube([0, 0.02, 0.12], [0, 0.02, -0.42], 0.05, 0.06, 0.044, 0.05, 8, 'body', 0, { rot: PI / 8, cap0: true });
      k.tube([0, 0.062, 0.116], [0, 0.062, -0.416], 0.03, 0.03, 0.028, 0.028, 8, 'lite', 0, { rot: PI / 8 });
      k.cylZ(0, 0.03, -0.42, -0.70, 0.026, 0.03, 10, 'steel', 0);
      k.tube([0, 0.03, -0.70], [0, 0.03, -0.78], 0.03, 0.03, 0.055, 0.055, 12, 'accent', 0, { cap1: true });
      k.ball(0, 0.03, -0.79, 0.03, 0.03, 0.02, 8, 4, 'glow', 2);
      // twin fuel tanks with bands
      k.cylZ(-0.10, -0.02, 0.14, -0.30, 0.062, 0.062, 12, 'accent', 0, { cap0: true, cap1: true });
      k.cylZ(0.10, -0.02, 0.14, -0.30, 0.055, 0.055, 12, 'dark', 0, { cap0: true, cap1: true });
      k.cylZ(-0.10, -0.02, 0.03, -0.03, 0.066, 0.066, 12, 'lite', 0);
      k.cylZ(0.10, -0.02, 0.03, -0.03, 0.059, 0.059, 12, 'lite', 0);
      k.box(0, 0.075, -0.14, 0.045, 0.06, 0.24, 'dark', 0);
      holo(k, 0, 0.112, -0.14, 0.044, 0.04, '#ff9a2e');
      gripStd(k, -0.02, -0.06);
      hands(k, { z1: 0.10, z2: -0.34 });
      return;
    }
    if (kind === 'gl') {
      k.tube([0, 0.02, 0.12], [0, 0.02, -0.26], 0.05, 0.062, 0.046, 0.056, 8, 'body', 0, { rot: PI / 8, cap0: true });
      k.tube([0, 0.064, 0.116], [0, 0.064, -0.256], 0.03, 0.03, 0.028, 0.028, 8, 'lite', 0, { rot: PI / 8 });
      k.cylZ(0, 0.02, -0.10, -0.24, 0.062, 0.062, 12, 'dark', 0, { cap0: true, cap1: true });
      for (var c = 0; c < 6; c++) { var a = c / 6 * TP; k.cylZ(Math.cos(a) * 0.044, 0.02 + Math.sin(a) * 0.044, -0.095, -0.245, 0.016, 0.016, 6, 'lite', 0); }
      k.cylZ(0, 0.03, -0.24, -0.68, 0.032, 0.030, 12, 'steel', 0);
      k.tube([0, 0.03, -0.68], [0, 0.03, -0.72], 0.032, 0.032, 0.046, 0.046, 12, 'accent', 0, { cap1: true });
      k.cylZ(0, 0.03, -0.71, -0.72, 0.03, 0.03, 10, 'glow', 2);
      rail(k, 0.090, 0.06, -0.30, 0.032, 5);
      holo(k, 0, 0.116, -0.10, 0.044, 0.04, '#ffe45c');
      gripStd(k, -0.02, -0.06);
      magCurved(k, 0, -0.14, -0.045, 0.14, 0.038, 'dark', 0.02);
      k.tube([0, 0.02, 0.12], [0, 0.0, 0.34], 0.030, 0.044, 0.034, 0.056, 8, 'dark', 0, { rot: PI / 8 });
      k.box(0, 0.0, 0.355, 0.056, 0.12, 0.03, 'dark', 0);
      hands(k, { z1: 0.10, z2: -0.34 });
      return;
    }
    // RPG / plasma cannon
    var wide = kind === 'plasma' ? 0.082 : 0.070;
    k.tube([0, 0.03, 0.34], [0, 0.03, -0.62], wide, wide, wide * 1.05, wide * 1.05, 14, 'body', 0, { cap0: true });
    k.tube([0, 0.03, -0.62], [0, 0.03, -0.74], wide * 1.05, wide * 1.05, wide * 1.42, wide * 1.42, 14, 'dark', 0, { cap1: true });
    k.tube([0, 0.03, 0.34], [0, 0.03, 0.44], wide, wide, wide * 0.86, wide * 0.86, 14, 'lite', 0, { cap1: true });
    k.cylZ(0, 0.03, 0.44, 0.46, wide * 0.55, wide * 0.4, 12, 'glow', 2);
    // upper heat shield panel (lite)
    k.tube([0, 0.03 + wide * 0.98, 0.10], [0, 0.03 + wide * 0.98, -0.40], 0.02, wide * 0.55, 0.02, wide * 0.55, 8, 'lite', 0);
    // warhead / energy orb
    k.tube([0, 0.03, -0.74], [0, 0.03, -0.86], wide * 0.8, wide * 0.8, 0.012, 0.012, 12, kind === 'plasma' ? 'accent' : 'glow', 1);
    k.ball(0, 0.03, -0.84, 0.035, 0.035, 0.05, 10, 6, kind === 'plasma' ? '#6ef2ff' : 'glow', 2);
    if (kind === 'plasma') {
      coils(k, 0.03, -0.30, -0.62, 4, wide * 1.05, 'lite', '#ff5cf0');
      k.box(0, 0.13, -0.30, 0.06, 0.04, 0.26, 'glow', 1);
      k.cylZ(0, 0.03, 0.10, 0.0, wide * 1.08, wide * 1.08, 14, 'glow', 1);
    } else {
      k.cylZ(0, 0.03, -0.25, -0.29, wide * 1.1, wide * 1.1, 14, 'lite', 0);
      k.cylZ(0, 0.03, -0.45, -0.49, wide * 1.1, wide * 1.1, 14, 'lite', 0);
    }
    // sight + grips
    k.box(0, 0.03 + wide + 0.03, -0.20, 0.045, 0.06, 0.16, 'dark', 0);
    holo(k, 0, 0.03 + wide + 0.065, -0.24, 0.044, 0.04, kind === 'plasma' ? '#ff5cf0' : '#ffd34d');
    k.box(0, -0.09, -0.06, 0.05, 0.12, 0.06, 'dark', 0, ROTX(0.2));
    k.box(0, -0.12, -0.06, 0.055, 0.03, 0.065, 'accent', 0, ROTX(0.2));
    k.box(0, -0.02, -0.36, 0.045, 0.09, 0.06, 'dark', 0);
    hands(k, { z1: 0.10, z2: -0.32 });
  }

  function mkEnergy(k, kind) {
    if (kind === 'shuriken') {
      for (var i = 0; i < 4; i++) {
        var a = i * PI / 2 + PI / 4;
        k.box(0, 0, -0.30, 0.30, 0.022, 0.075, 'lite', 0, ROTZ(a));
        k.box(0, 0.014, -0.30 - 0.11, 0.075, 0.012, 0.02, 'glow', 2, ROTZ(a));
      }
      k.ball(0, 0, -0.30, 0.055, 0.04, 0.055, 10, 5, 'glow', 2);
      hand(k, 0.03, -0.10, 0.06, 1, { up: 0.35 });
      return;
    }
    if (kind === 'ice_staff') {
      k.cylZ(0, 0, 0.42, -0.70, 0.024, 0.022, 10, 'dark', 0, { cap0: true });
      [0.30, 0.14, -0.02].forEach(function (z) { k.cylZ(0, 0, z + 0.02, z - 0.02, 0.03, 0.03, 10, 'lite', 0); });
      k.cylZ(0, 0, -0.70, -0.78, 0.03, 0.06, 12, 'steel', 0);
      // frost crystal head: double-ended prism + shards
      k.tube([0, 0, -0.78], [0, 0, -0.92], 0.075, 0.075, 0.045, 0.045, 6, 'glow', 2);
      k.tube([0, 0, -0.92], [0, 0, -1.04], 0.045, 0.045, 0.006, 0.006, 6, 'glow', 2);
      [[0.10, 0, 0], [-0.10, 0, 0], [0, 0.10, 0], [0, -0.10, 0]].forEach(function (o) {
        k.tube([o[0] * 0.6, o[1] * 0.6, -0.82], [o[0] * 1.5, o[1] * 1.5, -0.86], 0.03, 0.03, 0.004, 0.004, 6, '#d6fbff', 2);
      });
      hand(k, 0.02, -0.03, 0.22, 1, { up: 0.3 });
      return;
    }
    if (kind === 'tesla') {
      k.tube([0, 0.02, 0.12], [0, 0.02, -0.44], 0.045, 0.055, 0.040, 0.046, 8, 'body', 0, { rot: PI / 8, cap0: true });
      k.tube([0, 0.066, 0.116], [0, 0.066, -0.436], 0.028, 0.028, 0.026, 0.026, 8, 'lite', 0, { rot: PI / 8 });
      for (var c = 0; c < 5; c++) {
        var cz = -0.48 - c * 0.07;
        k.cylZ(0, 0.03, cz + 0.02, cz - 0.02, 0.062 - c * 0.006, 0.062 - c * 0.006, 14, c % 2 ? 'accent' : 'lite', 0, { cap0: true, cap1: true });
        k.cylZ(0, 0.03, cz + 0.012, cz - 0.012, 0.036, 0.036, 12, '#8be9ff', 2);
      }
      k.cylZ(0, 0.03, -0.82, -0.88, 0.045, 0.03, 12, 'steel', 0, { cap1: true });
      k.ball(0, 0.03, -0.93, 0.062, 0.062, 0.062, 12, 7, '#8be9ff', 2);
      k.ball(0, 0.03, -0.93, 0.03, 0.03, 0.03, 8, 5, '#ffffff', 2);
      rail(k, 0.088, 0.03, -0.30, 0.032, 5);
      holo(k, 0, 0.116, -0.1, 0.044, 0.04, '#8be9ff');
      gripStd(k, -0.02, -0.06);
      magCurved(k, 0, -0.13, -0.045, 0.16, 0.040, 'dark', 0.03);
      k.tube([0, 0.02, 0.12], [0, 0.0, 0.32], 0.030, 0.044, 0.034, 0.056, 8, 'dark', 0, { rot: PI / 8 });
      hands(k, { z1: 0.09, z2: -0.30 });
      return;
    }
    // plasma / laser / freeze / flare / star_blaster / plasma_pistol
    var len = kind === 'flare' ? 0.76 : (kind === 'freeze' ? 0.68 : (kind === 'star' ? 0.80 : (kind === 'ppistol' ? 0.50 : 0.88)));
    if (kind === 'ppistol') {
      k.tube([0, 0.03, 0.04], [0, 0.03, -0.30], 0.034, 0.044, 0.032, 0.040, 8, 'body', 0, { rot: PI / 8, cap0: true, cap1: true });
      k.box(0, -0.005, -0.13, 0.055, 0.03, 0.28, 'dark', 0);
      k.box(0, 0.058, -0.13, 0.05, 0.016, 0.26, 'lite', 0);
      k.cylZ(0, 0.035, -0.30, -(len - 0.04), 0.022, 0.02, 10, 'dark', 0);
      coils(k, 0.035, -0.33, -(len - 0.09), 3, 0.028, 'lite', '#5ff6ff');
      k.tube([0, 0.035, -(len - 0.04)], [0, 0.035, -len], 0.024, 0.024, 0.032, 0.032, 12, 'accent', 0, { cap1: true });
      k.ball(0, 0.035, -len - 0.005, 0.022, 0.022, 0.02, 8, 5, '#5ff6ff', 2);
      k.box(0, -0.085, 0.065, 0.052, 0.17, 0.072, 'dark', 0, ROTX(0.30));
      k.box(0, -0.164, 0.092, 0.058, 0.026, 0.080, 'accent', 0, ROTX(0.30));
      k.box(0, -0.055, -0.10, 0.014, 0.014, 0.11, 'dark', 0);
      k.box(0, -0.03, -0.155, 0.014, 0.05, 0.014, 'dark', 0);
      holo(k, 0, 0.108, -0.12, 0.044, 0.038, '#39e6ff');
      hand(k, 0.055, -0.115, 0.10, 1, { up: 0.30 });
      return;
    }
    // rifle-like energy weapons
    k.tube([0, 0.02, 0.11], [0, 0.02, -0.34], 0.044, 0.058, 0.040, 0.052, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.064, 0.106], [0, 0.064, -0.336], 0.028, 0.028, 0.026, 0.026, 8, 'lite', 0, { rot: PI / 8 });
    k.tube([0, 0.02, -0.34], [0, 0.02, -0.56], 0.034, 0.042, 0.030, 0.036, 8, 'dark', 0, { rot: PI / 8 });
    if (kind === 'flare') {
      k.cylZ(0, 0.03, -0.56, -(len - 0.05), 0.042, 0.042, 12, 'dark', 0);
      k.tube([0, 0.03, -(len - 0.05)], [0, 0.03, -len], 0.042, 0.042, 0.058, 0.058, 12, 'accent', 0, { cap1: true });
      k.cylZ(0, 0.03, -len + 0.006, -len - 0.006, 0.04, 0.04, 12, 'glow', 2, { cap1: true });
      coils(k, 0.03, -0.60, -0.68, 2, 0.044, 'lite', '#ff9a2e');
    } else if (kind === 'freeze') {
      k.cylZ(0, 0.03, -0.56, -(len - 0.055), 0.03, 0.024, 12, 'steel', 0);
      k.tube([0, 0.03, -(len - 0.055)], [0, 0.03, -len], 0.03, 0.03, 0.044, 0.044, 12, 'accent', 0, { cap1: true });
      k.cylZ(0, 0.03, -len + 0.006, -len - 0.006, 0.03, 0.03, 12, '#d6fbff', 2, { cap1: true });
      coils(k, 0.03, -0.58, -0.64, 2, 0.034, 'lite', '#8fe8ff');
      k.cylZ(0.062, -0.02, -0.06, -0.36, 0.034, 0.034, 10, 'accent', 0, { cap0: true, cap1: true });
      k.cylZ(0.062, -0.02, -0.18, -0.22, 0.038, 0.038, 10, 'lite', 0);
    } else if (kind === 'laser') {
      k.cylZ(0, 0.025, -0.56, -(len - 0.05), 0.02, 0.016, 12, 'steel', 0);
      k.cylZ(0.036, 0.06, -0.20, -(len - 0.08), 0.014, 0.012, 8, 'steel', 0);
      k.cylZ(-0.036, 0.06, -0.20, -(len - 0.08), 0.014, 0.012, 8, 'steel', 0);
      coils(k, 0.025, -0.30, -0.70, 4, 0.04, 'dark', '#ff5cf0');
      k.tube([0, 0.025, -(len - 0.05)], [0, 0.025, -len], 0.03, 0.03, 0.02, 0.02, 12, 'accent', 0, { cap1: true });
      k.ball(0, 0.025, -len - 0.01, 0.018, 0.018, 0.02, 8, 5, '#ff9df5', 2);
    } else if (kind === 'star') {
      k.cylZ(0, 0.03, -0.56, -(len - 0.06), 0.03, 0.026, 12, 'steel', 0);
      coils(k, 0.03, -0.36, -0.66, 4, 0.044, 'lite', '#ffe45c');
      for (var p = 0; p < 5; p++) {
        var pa = p / 5 * TP;
        var px = Math.cos(pa) * 0.055, py = 0.03 + Math.sin(pa) * 0.055;
        k.tube([px * 0.6, py, -(len - 0.05)], [px * 1.55, py, -len - 0.02], 0.016, 0.016, 0.003, 0.003, 6, '#ffe45c', 2);
      }
      k.ball(0, 0.03, -len - 0.01, 0.04, 0.04, 0.03, 10, 5, '#ffe45c', 2);
      k.cylZ(0, 0.03, -0.20, -0.26, 0.048, 0.048, 12, 'glow', 1);
      k.cylZ(0, 0.03, -0.42, -0.48, 0.048, 0.048, 12, 'glow', 1);
    } else { // plasma
      k.cylZ(0, 0.025, -0.56, -(len - 0.05), 0.024, 0.02, 12, 'dark', 0);
      coils(k, 0.025, -0.30, -0.70, 5, 0.044, 'lite', '#6ef2ff');
      k.tube([0, 0.025, -(len - 0.05)], [0, 0.025, -len], 0.034, 0.034, 0.03, 0.03, 12, 'accent', 0, { cap1: true });
      k.ball(0, 0.025, -len - 0.008, 0.026, 0.026, 0.02, 8, 5, '#6ef2ff', 2);
      k.box(0.05, 0.05, -0.40, 0.02, 0.02, 0.08, 'glow', 2);
      k.box(-0.05, 0.05, -0.40, 0.02, 0.02, 0.08, 'glow', 2);
      k.cylZ(0, -0.02, -0.02, -0.16, 0.034, 0.034, 10, 'accent', 0, { cap0: true, cap1: true });
    }
    rail(k, 0.080, 0.02, -0.34, 0.032, 6);
    holo(k, 0, 0.108, -0.14, 0.046, 0.04, kind === 'plasma' ? '#6ef2ff' : (kind === 'laser' ? '#ff5cf0' : (kind === 'freeze' ? '#8fe8ff' : '#ff9a2e')));
    k.box(0.043, 0.03, -0.42, 0.008, 0.010, 0.20, 'glow', 1);
    k.box(-0.043, 0.03, -0.42, 0.008, 0.010, 0.20, 'glow', 1);
    gripStd(k, -0.02, -0.065);
    magCurved(k, 0, -0.13, -0.045, 0.16, 0.040, 'dark', 0.03);
    k.tube([0, 0.02, 0.11], [0, 0.0, 0.32], 0.030, 0.044, 0.034, 0.056, 8, 'dark', 0, { rot: PI / 8 });
    k.box(0, 0.0, 0.335, 0.056, 0.12, 0.03, 'dark', 0);
    k.box(0, 0.0, 0.352, 0.052, 0.112, 0.012, 'accent', 0);
    hands(k, { z1: 0.09, z2: -0.30 });
  }

  function mkHeavy(k, o) {
    o = o || {};
    var len = o.len || 0.72;
    k.tube([0, 0.02, 0.14], [0, 0.02, -0.26], 0.085, 0.095, 0.078, 0.088, 10, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.02, -0.26], [0, 0.02, -0.36], 0.07, 0.08, 0.06, 0.068, 10, 'lite', 0, { rot: PI / 8 });
    k.tube([0, 0.095, 0.136], [0, 0.095, -0.256], 0.03, 0.06, 0.03, 0.055, 8, 'lite', 0, { rot: PI / 8 });
    // 6 rotating barrels in a ring
    for (var b = 0; b < 6; b++) {
      var a = b / 6 * TP;
      var bx = Math.cos(a) * 0.042, by = 0.02 + Math.sin(a) * 0.042;
      k.cylZ(bx, by, -0.34, -(len - 0.05), 0.015, 0.014, 8, 'steel', 0);
    }
    // barrel clamps
    [-0.42, -0.60].forEach(function (z) {
      k.cylZ(0, 0.02, z + 0.03, z - 0.03, 0.082, 0.078, 12, 'dark', 0, { cap0: true, cap1: true });
      k.cylZ(0, 0.02, z + 0.012, z - 0.012, 0.086, 0.086, 12, 'accent', 0);
    });
    k.cylZ(0, 0.02, -(len - 0.05), -len, 0.07, 0.062, 12, 'accent', 0, { cap1: true });
    k.ball(0, 0.02, -len - 0.005, 0.03, 0.03, 0.02, 8, 4, 'glow', 2);
    // ammo drum + feed chute
    k.cylZ(0.10, -0.14, -0.02, -0.20, 0.085, 0.085, 16, 'dark', 0, { cap0: true, cap1: true });
    k.cylZ(0.10, -0.14, 0.0, -0.02, 0.08, 0.08, 16, 'lite', 0);
    k.ball(0.10, -0.14, -0.205, 0.03, 0.03, 0.012, 8, 4, 'glow', 1);
    k.box(0.06, -0.05, -0.10, 0.06, 0.03, 0.12, 'lite', 0, ROTZ(0.3));
    rail(k, 0.126, 0.04, -0.30, 0.036, 6);
    k.box(0, 0.155, -0.12, 0.05, 0.05, 0.20, 'dark', 0);
    holo(k, 0, 0.168, -0.10, 0.05, 0.044, '#ffd34d');
    gripStd(k, -0.02, -0.10);
    k.tube([0, 0.02, 0.14], [0, 0.0, 0.30], 0.04, 0.06, 0.045, 0.08, 8, 'dark', 0, { rot: PI / 8 });
    k.box(0, 0.0, 0.315, 0.07, 0.15, 0.03, 'dark', 0);
    k.box(0, 0.0, 0.332, 0.066, 0.14, 0.012, 'accent', 0);
    hands(k, { x1: 0.06, z1: 0.10, x2: -0.03, z2: -0.32, y1: -0.12, y2: -0.14 });
  }

  function mkRail(k, o) {
    o = o || {};
    var len = o.len || 1.0, op = !!o.op;
    k.tube([0, 0.02, 0.12], [0, 0.02, -0.36], 0.05, 0.062, 0.046, 0.056, 8, 'body', 0, { rot: PI / 8, cap0: true });
    k.tube([0, 0.068, 0.116], [0, 0.068, -0.356], 0.03, 0.03, 0.028, 0.028, 8, 'lite', 0, { rot: PI / 8 });
    k.tube([0, 0.02, -0.36], [0, 0.02, -0.50], 0.04, 0.05, 0.036, 0.046, 8, 'lite', 0, { rot: PI / 8 });
    // quad rails
    [[0.055, 0.075], [-0.055, 0.075], [0.055, -0.035], [-0.055, -0.035]].forEach(function (p) {
      k.cylZ(p[0], p[1], -0.44, -(len - 0.08), 0.015, 0.013, 8, 'dark', 0);
    });
    // glowing core
    k.cylZ(0, 0.03, -0.44, -(len - 0.10), 0.024, 0.018, 12, 'glow', 2);
    // accelerator rings
    [0.30, 0.52, 0.76].forEach(function (f) {
      var z = -0.36 - (len - 0.45) * f;
      k.cylZ(0, 0.02, z + 0.03, z - 0.03, 0.085, 0.085, 14, 'lite', 0, { cap0: true, cap1: true });
      k.cylZ(0, 0.02, z + 0.012, z - 0.012, 0.062, 0.062, 14, 'glow', 2);
    });
    k.tube([0, 0.02, -(len - 0.08)], [0, 0.02, -len], 0.05, 0.05, 0.065, 0.065, 12, 'accent', 0, { cap1: true });
    k.cylZ(0, 0.02, -len + 0.005, -len - 0.006, 0.04, 0.04, 12, 'glow', 2, { cap1: true });
    // energy cell
    k.cylZ(0, -0.01, 0.14, 0.0, 0.06, 0.06, 12, 'accent', 0, { cap0: true, cap1: true });
    k.cylZ(0, -0.01, 0.08, 0.06, 0.064, 0.064, 12, 'glow', 1);
    rail(k, 0.090, 0.04, -0.30, 0.032, 5);
    if (op) {
      k.box(0, 0.15, -0.20, 0.05, 0.06, 0.30, 'accent', 0);
      coils(k, 0.03, -0.55, -0.85, 3, 0.07, 'lite', '#ffe45c');
      for (var f = 0; f < 3; f++) k.box(0.09, 0.10, -0.16 - f * 0.06, 0.012, 0.08, 0.03, 'glow', 2);
      scope(k, 0.15, -0.06, 0.34, 0.036, '#ffe45c', 'lite');
    } else {
      holo(k, 0, 0.118, -0.14, 0.046, 0.042, '#7df6ff');
    }
    gripStd(k, -0.02, -0.065);
    magCurved(k, 0, -0.14, -0.045, 0.18, 0.044, 'dark', 0.03);
    k.tube([0, 0.02, 0.12], [0, 0.0, 0.34], 0.030, 0.044, 0.036, 0.06, 8, 'dark', 0, { rot: PI / 8 });
    k.box(0, 0.0, 0.355, 0.06, 0.125, 0.03, 'dark', 0);
    k.box(0, 0.0, 0.372, 0.056, 0.115, 0.012, 'accent', 0);
    hands(k, { z1: 0.09, z2: -0.30 });
  }

  /* ============================================================
     DISPATCH — all 57 weapons
     ============================================================ */
  var BUILD = {
    ar: function (k) { mkRifle(k, { len: 0.73, holo: true, dotHex: '#ff4d5e', afg: true }); },
    burst: function (k) { mkRifle(k, { len: 0.74, holo: true, dotHex: '#ffd34d', barrelR: 0.015 }); },
    tac_ar: function (k) { mkRifle(k, { len: 0.75, scope: true, lensHex: '#39e6ff', lightStock: true, afg: true }); },
    carbine: function (k) { mkRifle(k, { len: 0.72, holo: true, lightStock: true, dotHex: '#39e6ff' }); },
    scout: function (k) { mkRifle(k, { len: 0.78, scope: true, lensHex: '#ffd34d', wood: true, mag: 0.13 }); },
    ak: function (k) { mkRifle(k, { len: 0.74, ak: true, wood: true, holo: false, barrelR: 0.019, hg: true }); },
    lmg: function (k) { mkRifle(k, { len: 0.96, drum: true, holo: true, barrelR: 0.021, dotHex: '#ffd34d', hg: true }); },
    smg: function (k) { mkSMG(k, { len: 0.56, fore: true }); },
    p90: function (k) { mkSMG(k, { len: 0.62, mag: 'box', magLen: 0.20 }); },
    ump: function (k) { mkSMG(k, { len: 0.64, fore: true, magLen: 0.20 }); },
    vector: function (k) { mkSMG(k, { len: 0.58, magLen: 0.24, dotHex: '#39e6ff' }); },
    shotgun: function (k) { mkShotgun(k, { len: 0.84, wood: true }); },
    auto_shot: function (k) { mkShotgun(k, { len: 0.86, drum: true }); },
    db: function (k) { mkShotgun(k, { len: 0.78, double: true, wood: true }); },
    pump: function (k) { mkShotgun(k, { len: 0.90, wood: true }); },
    sawed: function (k) { mkShotgun(k, { len: 0.62, sawed: true, stock: false, wood: true }); },
    striker: function (k) { mkShotgun(k, { len: 0.82, drum: true, glowHex: '#ffe45c' }); },
    sniper: function (k) { mkSniper(k, { len: 1.13, wood: true, lensHex: '#39e6ff' }); },
    sniper_auto: function (k) { mkSniper(k, { len: 1.06, boxMag: true, lensHex: '#ff5c6c', glowHex: '#ff5c6c' }); },
    hunting: function (k) { mkSniper(k, { len: 1.10, wood: true, lensHex: '#ffd34d', scopeLen: 0.42 }); },
    crossbow: function (k) { mkCrossbow(k); },
    bow: function (k) { mkBow(k); },
    pistol: function (k) { mkPistol(k, { len: 0.52 }); },
    silenced: function (k) { mkPistol(k, { len: 0.76, supp: true }); },
    deagle: function (k) { mkPistol(k, { len: 0.70, r: 0.033 }); },
    revolver: function (k) { mkPistol(k, { len: 0.60, revolver: true, r: 0.03 }); },
    dual: function (k) { mkDual(k); },
    rail_pistol: function (k) { mkPistol(k, { len: 0.84, railPistol: true, glowHex: '#7df6ff' }); },
    katana: function (k) { mkMelee(k, 'katana'); },
    knife: function (k) { mkMelee(k, 'knife'); },
    machete: function (k) { mkMelee(k, 'machete'); },
    hammer: function (k) { mkMelee(k, 'hammer'); },
    axe: function (k) { mkMelee(k, 'axe'); },
    baseball: function (k) { mkMelee(k, 'baseball'); },
    grenade: function (k) { mkGrenade(k, 'frag'); },
    rpg: function (k) { mkLauncher(k, 'rpg'); },
    plasma_rpg: function (k) { mkLauncher(k, 'plasma'); },
    gl: function (k) { mkLauncher(k, 'gl'); },
    flamethrower: function (k) { mkLauncher(k, 'flamethrower'); },
    plasma: function (k) { mkEnergy(k, 'plasma'); },
    laser: function (k) { mkEnergy(k, 'laser'); },
    freeze: function (k) { mkEnergy(k, 'freeze'); },
    flare: function (k) { mkEnergy(k, 'flare'); },
    ice_staff: function (k) { mkEnergy(k, 'ice_staff'); },
    shuriken: function (k) { mkEnergy(k, 'shuriken'); },
    tesla: function (k) { mkEnergy(k, 'tesla'); },
    minigun: function (k) { mkHeavy(k, { len: 0.72 }); },
    railgun: function (k) { mkRail(k, { len: 1.02 }); },
    op_railgun: function (k) { mkRail(k, { len: 1.08, op: true }); },
    op_orbital_laser: function (k) { mkRail(k, { len: 1.04, op: true }); },
    op_mega_launcher: function (k) { mkLauncher(k, 'plasma'); },
    op_gold_minigun: function (k) { mkHeavy(k, { len: 0.86 }); },
    op_lightsaber: function (k) { mkMelee(k, 'lightsaber'); },
    op_blackhole_grenade: function (k) { mkGrenade(k, 'blackhole'); },
    op_annihilator: function (k) { mkGrenade(k, 'annihilator'); },
    op_plasma_pistol: function (k) { mkEnergy(k, 'ppistol'); },
    op_star_blaster: function (k) { mkEnergy(k, 'star'); }
  };

  RA.WeaponVM = {
    has: function (wid) { return !!BUILD[wid]; },
    build: function (arr, wid, R, ox, oy, oz, VS, colorFor) {
      var fn = BUILD[wid];
      if (!fn) return false;
      var k = makeCtx(arr, R, ox, oy, oz, VS, colorFor);
      fn(k);
      return true;
    }
  };
})(window.RA);
