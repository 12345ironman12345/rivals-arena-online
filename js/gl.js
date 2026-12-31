/* RIVALS ARENA — WebGL 3D engine: math, procedural texture atlas, world/dynamic/viewmodel rendering */
window.RA = window.RA || {};
(function (RA) {
  'use strict';

  /* ------------------------------ Math ------------------------------ */
  var M4 = {
    perspective: function (out, fovy, aspect, near, far) {
      var f = 1 / Math.tan(fovy / 2);
      out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
      out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
      out[8] = 0; out[9] = 0; out[10] = (far + near) / (near - far); out[11] = -1;
      out[12] = 0; out[13] = 0; out[14] = (2 * far * near) / (near - far); out[15] = 0;
      return out;
    },
    lookAt: function (out, ex, ey, ez, cx, cy, cz, ux, uy, uz) {
      var zx = ex - cx, zy = ey - cy, zz = ez - cz;
      var l = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1; zx /= l; zy /= l; zz /= l;
      var xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx;
      l = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1; xx /= l; xy /= l; xz /= l;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * ex + xy * ey + xz * ez);
      out[13] = -(yx * ex + yy * ey + yz * ez);
      out[14] = -(zx * ex + zy * ey + zz * ez);
      out[15] = 1;
      return out;
    },
    mul: function (out, a, b) {
      for (var c = 0; c < 4; c++) {
        var b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
        out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
        out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
        out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return out;
    },
    project: function (vp, w, h, x, y, z, out) {
      var cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      var cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      var cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      if (cw <= 0.05) return false;
      out.x = ((cx / cw) * 0.5 + 0.5) * w;
      out.y = (1 - ((cy / cw) * 0.5 + 0.5)) * h;
      out.w = cw;
      return true;
    }
  };
  RA.M4 = M4;

  /* ------------------------------ Geometry helpers ------------------------------ */
  var hexCache = {};
  function hexRGB(hex) {
    var c = hexCache[hex];
    if (c) return c;
    var s = hex.replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var n = parseInt(s, 16);
    c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    hexCache[hex] = c;
    return c;
  }
  function colA(hex, em) { var c = hexRGB(hex); return [c[0], c[1], c[2], em ? (em > 1 ? 2 : 1) : 0]; }
  function mulRGB(a, k) { return [Math.min(1, a[0] * k), Math.min(1, a[1] * k), Math.min(1, a[2] * k)]; }
  var IDENT3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function rotEuler(rx, ry, rz) {
    var cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    // R = Ry * Rx * Rz  (row-major 3x3)
    var a00 = cy * cz + sy * sx * sz, a01 = -cy * sz + sy * sx * cz, a02 = sy * cx;
    var a10 = cx * sz, a11 = cx * cz, a12 = -sx;
    var a20 = -sy * cz + cy * sx * sz, a21 = sy * sz + cy * sx * cz, a22 = cy * cx;
    return [a00, a01, a02, a10, a11, a12, a20, a21, a22];
  }
  function mul3(a, b) {
    var o = new Array(9);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
      o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    }
    return o;
  }
  function rotY3(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function rotX3(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
  function rotZ3(a) { var c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }

  // face descriptors: corners sign triples + uv multipliers
  var FACES = [
    { n: [1, 0, 0], c: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], u: 'z', v: 'y' },
    { n: [-1, 0, 0], c: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], u: 'z', v: 'y' },
    { n: [0, 1, 0], c: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], u: 'x', v: 'z' },
    { n: [0, -1, 0], c: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], u: 'x', v: 'z' },
    { n: [0, 0, 1], c: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], u: 'x', v: 'y' },
    { n: [0, 0, -1], c: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], u: 'x', v: 'y' }
  ];
  var TRI = [0, 1, 2, 0, 2, 3];

  // Push a box. R = 3x3 rotation (row major, null = identity), t = translation.
  // col = [r,g,b,aEncoded]
  function pushBoxR(arr, R, tx, ty, tz, cx, cy, cz, sx, sy, sz, col, tile, uv, topCol) {
    var hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    var r0, r1, r2, r3, r4, r5, r6, r7, r8;
    if (R) { r0 = R[0]; r1 = R[1]; r2 = R[2]; r3 = R[3]; r4 = R[4]; r5 = R[5]; r6 = R[6]; r7 = R[7]; r8 = R[8]; }
    else { r0 = 1; r1 = 0; r2 = 0; r3 = 0; r4 = 1; r5 = 0; r6 = 0; r7 = 0; r8 = 1; }
    var c = col || [1, 1, 1, 0];
    var uvs = uv || 0.5;
    for (var f = 0; f < 6; f++) {
      var F = FACES[f];
      var cc = (f === 2 && topCol) ? topCol : c;
      var nlx = F.n[0], nly = F.n[1], nlz = F.n[2];
      var nx = r0 * nlx + r1 * nly + r2 * nlz, ny = r3 * nlx + r4 * nly + r5 * nlz, nz = r6 * nlx + r7 * nly + r8 * nlz;
      var du = (F.u === 'x' ? sx : (F.u === 'y' ? sy : sz)) * uvs;
      var dv = (F.v === 'x' ? sx : (F.v === 'y' ? sy : sz)) * uvs;
      var uvq = [[0, 0], [du, 0], [du, dv], [0, dv]];
      for (var t = 0; t < 6; t++) {
        var k = TRI[t];
        var q = F.c[k];
        var lx = cx + q[0] * hx, ly = cy + q[1] * hy, lz = cz + q[2] * hz;
        arr.push(r0 * lx + r1 * ly + r2 * lz + tx, r3 * lx + r4 * ly + r5 * lz + ty, r6 * lx + r7 * ly + r8 * lz + tz);
        arr.push(nx, ny, nz);
        arr.push(uvq[k][0], uvq[k][1]);
        arr.push(cc[0], cc[1], cc[2], cc[3]);
        arr.push(tile);
      }
    }
  }

  RA.Geo = { hexRGB: hexRGB, colA: colA, mulRGB: mulRGB, rotEuler: rotEuler, mul3: mul3, rotY3: rotY3, rotX3: rotX3, rotZ3: rotZ3, pushBoxR: pushBoxR, IDENT3: IDENT3 };

  /* ------------------------------ Procedural Texture Atlas (4x4 tiles, 128px each) ------------------------------ */
  // Bright arcade-style smooth-plastic tiles with subtle studs / bevels — vertex colours carry the hue.
  function makeAtlas() {
    var TS = 128;
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 1024; // v20.0 — 4 cols × 8 rows (POT): tiles 0..19 unchanged + v20.0 bright lobby floor tiles 20..23 (rows 5..7 spare)
    var g = cv.getContext('2d');
    var seed = 1337;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    function tile(i, fn) {
      g.save();
      g.translate((i % 4) * TS, Math.floor(i / 4) * TS);
      g.beginPath(); g.rect(0, 0, TS, TS); g.clip();
      fn();
      g.restore();
    }
    function noise(n, lo, hi, a) {
      for (var i = 0; i < n; i++) {
        var v = Math.floor(lo + rnd() * (hi - lo));
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')';
        var s = 1 + rnd() * 2.0;
        g.fillRect(rnd() * TS, rnd() * TS, s, s);
      }
    }
    function glossTop() {
      var gr = g.createLinearGradient(0, 0, 0, TS);
      gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.07)');
      g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
    }
    function stud(x, y, r) {
      g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.arc(x + 1, y + 2, r, 0, 6.3); g.fill();
      var sg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0.5, x, y, r);
      sg.addColorStop(0, 'rgba(255,255,255,.95)'); sg.addColorStop(0.55, 'rgba(255,255,255,.25)'); sg.addColorStop(1, 'rgba(0,0,0,.10)');
      g.fillStyle = sg; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.stroke();
    }

    // 0 smooth plastic panel with bevel & corner bolts
    tile(0, function () {
      g.fillStyle = '#f5f5f5'; g.fillRect(0, 0, TS, TS);
      glossTop();
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 4; g.strokeRect(3, 3, TS - 6, TS - 6);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.strokeRect(6.5, 6.5, TS - 13, TS - 13);
      g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 64); g.lineTo(TS, 64); g.moveTo(64, 0); g.lineTo(64, TS); g.stroke();
      [[14, 14], [114, 14], [14, 114], [114, 114]].forEach(function (p) { stud(p[0], p[1], 4.2); });
    });
    // 1 clean metal panel + rivets
    tile(1, function () {
      g.fillStyle = '#ededed'; g.fillRect(0, 0, TS, TS);
      glossTop();
      g.strokeStyle = 'rgba(30,40,55,.32)'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, TS - 5, TS - 5);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(6.5, 6.5, TS - 13, TS - 13);
      g.strokeStyle = 'rgba(30,40,55,.16)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 64); g.lineTo(TS, 64); g.stroke();
      [[14, 14], [114, 14], [14, 114], [114, 114]].forEach(function (p) { stud(p[0], p[1], 3.6); });
      g.fillStyle = 'rgba(30,40,55,.14)'; g.fillRect(46, 78, 36, 16); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(48, 80, 14, 3);
    });
    // 2 wooden crate planks + brace
    tile(2, function () {
      g.fillStyle = '#f0e6d4'; g.fillRect(0, 0, TS, TS);
      for (var p = 0; p < 4; p++) {
        g.fillStyle = p % 2 ? 'rgba(90,70,45,.10)' : 'rgba(255,255,255,.10)';
        g.fillRect(0, p * 32, TS, 32);
        g.fillStyle = 'rgba(60,40,20,.5)'; g.fillRect(0, p * 32, TS, 2);
        for (var k = 0; k < 5; k++) {
          g.strokeStyle = 'rgba(90,70,45,.28)'; g.lineWidth = 1;
          g.beginPath(); var yy = p * 32 + 6 + rnd() * 22; g.moveTo(rnd() * 60, yy); g.lineTo(60 + rnd() * 68, yy + (rnd() - 0.5) * 3); g.stroke();
        }
      }
      // frame
      g.fillStyle = 'rgba(120,95,65,.35)'; g.fillRect(0, 0, TS, 7); g.fillRect(0, TS - 7, TS, 7); g.fillRect(0, 0, 7, TS); g.fillRect(TS - 7, 0, 7, TS);
      // diagonal brace
      g.save(); g.translate(64, 64); g.rotate(-Math.PI / 4);
      g.fillStyle = 'rgba(125,98,66,.42)'; g.fillRect(-95, -9, 190, 18);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-95, -9, 190, 3);
      g.fillStyle = 'rgba(60,40,20,.4)'; g.fillRect(-95, 7, 190, 2);
      g.restore();
      // nails
      g.fillStyle = 'rgba(50,50,50,.6)';
      [[16, 16], [112, 16], [16, 112], [112, 112], [64, 64]].forEach(function (n) { g.beginPath(); g.arc(n[0], n[1], 2.6, 0, 6.3); g.fill(); });
    });
    // 3 corrugated container (clean, bright)
    tile(3, function () {
      g.fillStyle = '#ececec'; g.fillRect(0, 0, TS, TS);
      for (var x = 0; x < TS; x += 16) {
        var gr = g.createLinearGradient(x, 0, x + 16, 0);
        gr.addColorStop(0, 'rgba(0,0,0,.20)'); gr.addColorStop(0.3, 'rgba(255,255,255,.42)');
        gr.addColorStop(0.55, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
        g.fillStyle = gr; g.fillRect(x, 0, 16, TS);
      }
      g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(0, 0, TS, 8); g.fillRect(0, TS - 8, TS, 8); g.fillRect(0, 60, TS, 5);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, 8, TS, 2.5);
    });
    // 4 plain dynamic (smooth plastic)
    tile(4, function () {
      g.fillStyle = '#fafafa'; g.fillRect(0, 0, TS, TS);
      glossTop();
    });
    // 5 crisp hazard stripes
    tile(5, function () {
      g.fillStyle = '#ffe14a'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#2b3446';
      for (var i = -TS; i < TS * 2; i += 32) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 + TS, TS); g.lineTo(i + TS, TS); g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 0, TS, 5);
    });
    // 6 neon glow (bright emissive core)
    tile(6, function () {
      var gr = g.createLinearGradient(0, 0, 0, TS);
      gr.addColorStop(0, '#e2e2e2'); gr.addColorStop(0.3, '#ffffff'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.7, '#ffffff'); gr.addColorStop(1, '#e2e2e2');
      g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
      g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, 50, TS, 28);
    });
    // 7 arcade studded plastic floor tile
    tile(7, function () {
      g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, TS, TS);
      glossTop();
      for (var i = 0; i <= TS; i += 64) {
        g.strokeStyle = 'rgba(20,30,50,.17)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, TS); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(TS, i); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(i + 2.5, 0); g.lineTo(i + 2.5, TS); g.stroke();
        g.beginPath(); g.moveTo(0, i + 2.5); g.lineTo(TS, i + 2.5); g.stroke();
      }
      [[16, 16], [48, 16], [16, 48], [48, 48], [80, 16], [112, 16], [80, 48], [112, 48], [16, 80], [48, 80], [80, 80], [112, 80], [16, 112], [48, 112], [80, 112], [112, 112]].forEach(function (p) { stud(p[0], p[1], 5.2); });
    });
    // 8 starship hull plate (clean white sci-fi panels)
    tile(8, function () {
      g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, TS, TS);
      glossTop();
      g.strokeStyle = 'rgba(30,40,70,.22)'; g.lineWidth = 3; g.strokeRect(3, 3, TS - 6, TS - 6);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.strokeRect(7, 7, TS - 14, TS - 14);
      g.strokeStyle = 'rgba(30,40,70,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 64); g.lineTo(64, 64); g.lineTo(64, TS); g.stroke();
      g.fillStyle = 'rgba(63,217,255,.4)'; g.fillRect(14, 14, 24, 5); g.fillRect(90, 92, 24, 5);
      g.fillStyle = 'rgba(30,40,70,.2)'; g.fillRect(80, 20, 30, 18); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(84, 24, 8, 4); g.fillRect(96, 24, 8, 4);
      [[12, 116], [116, 12], [12, 12], [116, 116]].forEach(function (p) { stud(p[0], p[1], 3); });
    });
    // 9 tech panel with vents (bright)
    tile(9, function () {
      g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, TS, TS);
      glossTop();
      g.strokeStyle = 'rgba(30,40,60,.26)'; g.lineWidth = 3; g.strokeRect(4, 4, TS - 8, TS - 8);
      g.fillStyle = 'rgba(40,55,80,.55)';
      for (var r = 0; r < 6; r++) { g.fillRect(24, 20 + r * 16, 80, 7); }
      g.fillStyle = 'rgba(255,255,255,.55)'; for (var r2 = 0; r2 < 6; r2++) { g.fillRect(24, 27 + r2 * 16, 80, 2); }
      [[14, 14], [114, 14], [14, 114], [114, 114]].forEach(function (p) { stud(p[0], p[1], 3.4); });
    });
    // 10 grate (clean)
    tile(10, function () {
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, TS, TS);
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
        var x = 8 + c * 30, y = 8 + r * 30;
        g.fillStyle = '#68768a'; g.fillRect(x, y, 22, 22);
        g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x, y + 22, 22, 2.5); g.fillRect(x + 22, y, 2.5, 22);
      }
      g.strokeStyle = 'rgba(30,40,60,.35)'; g.lineWidth = 4; g.strokeRect(2, 2, TS - 4, TS - 4);
    });
    // 11 soft matte (turf / snow)
    tile(11, function () {
      g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, TS, TS);
      glossTop();
      noise(220, 215, 255, 0.22);
    });
    // 12 smooth blocks (running bond, bright plaster)
    tile(12, function () {
      g.fillStyle = '#f3f3f3'; g.fillRect(0, 0, TS, TS);
      glossTop();
      for (var r = 0; r < 3; r++) {
        var y = r * 42.66;
        g.strokeStyle = 'rgba(30,40,60,.16)'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(0, y); g.lineTo(TS, y); g.stroke();
        g.beginPath(); g.moveTo(0, y + 42.66); g.lineTo(TS, y + 42.66); g.stroke();
        var off = r % 2 ? 32 : 0;
        g.beginPath(); g.moveTo(off, y); g.lineTo(off, y + 42.66); g.stroke();
        g.beginPath(); g.moveTo(off + 64, y); g.lineTo(off + 64, y + 42.66); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(0, y + 3); g.lineTo(TS, y + 3); g.stroke();
      }
    });
    // 13 bullseye target rings
    tile(13, function () {
      g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, TS, TS);
      var rings = [[60, '#2c3446'], [46, '#f6f6f6'], [33, '#ff4655'], [21, '#f6f6f6'], [11, '#2c3446'], [5, '#f6f6f6']];
      rings.forEach(function (r) { g.fillStyle = r[1]; g.beginPath(); g.arc(64, 64, r[0], 0, 6.3); g.fill(); });
    });
    // 14 hex tech (bright)
    tile(14, function () {
      g.fillStyle = '#eeeeee'; g.fillRect(0, 0, TS, TS);
      glossTop();
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.5;
      var R = 19;
      for (var row = -1; row < 5; row++) for (var col = -1; col < 4; col++) {
        var cx = col * R * 1.75 + (row % 2 ? R * 0.87 : 0), cy = row * R * 1.5;
        g.beginPath();
        for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; var px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; if (k === 0) g.moveTo(px, py); else g.lineTo(px, py); }
        g.closePath(); g.stroke();
        g.fillStyle = 'rgba(30,40,60,.07)'; g.fill();
      }
    });
    // 15 smooth flat — bot & viewmodel surfaces (zero grain/noise, clean plastic shading)
    tile(15, function () {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, TS, TS);
      glossTop();
    });
    /* ---- v9.0 PLAZA env tiles (16..19): polished marble floor · light slate metal · soft turf · energy swirl ---- */
    // 16 polished white marble panel (soft grey veining + fine panel seams)
    tile(16, function () {
      g.fillStyle = '#f7f9fc'; g.fillRect(0, 0, TS, TS);
      for (var v = 0; v < 7; v++) {
        g.strokeStyle = 'rgba(150,170,195,' + (0.10 + (v % 3) * 0.05) + ')'; g.lineWidth = 1 + (v % 2);
        g.beginPath();
        var yy = 8 + v * 19 + rnd() * 6;
        g.moveTo(-4, yy);
        g.bezierCurveTo(30, yy + (rnd() - 0.5) * 26, 78, yy + (rnd() - 0.5) * 26, TS + 4, yy + (rnd() - 0.5) * 14);
        g.stroke();
      }
      g.strokeStyle = 'rgba(40,65,100,.16)'; g.lineWidth = 2.5; g.strokeRect(1.5, 1.5, TS - 3, TS - 3);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; g.strokeRect(4.5, 4.5, TS - 9, TS - 9);
      var gr = g.createLinearGradient(0, 0, TS, TS);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(170,200,235,.18)');
      g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
    });
    // 17 light slate / brushed metal panel
    tile(17, function () {
      g.fillStyle = '#dfe7f0'; g.fillRect(0, 0, TS, TS);
      for (var b = 0; b < TS; b += 2) {
        g.fillStyle = 'rgba(255,255,255,' + (0.05 + rnd() * 0.12) + ')'; g.fillRect(0, b, TS, 1);
        g.fillStyle = 'rgba(60,85,120,' + (rnd() * 0.06) + ')'; g.fillRect(0, b + 1, TS, 1);
      }
      g.strokeStyle = 'rgba(35,55,90,.28)'; g.lineWidth = 3; g.strokeRect(2, 2, TS - 4, TS - 4);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.4; g.strokeRect(5.5, 5.5, TS - 11, TS - 11);
      glossTop();
    });
    // 18 soft turf / lawn
    tile(18, function () {
      g.fillStyle = '#8fe06a'; g.fillRect(0, 0, TS, TS);
      for (var i = 0; i < 420; i++) {
        var gx = rnd() * TS, gy = rnd() * TS, hh = 3 + rnd() * 5;
        g.strokeStyle = rnd() > 0.5 ? 'rgba(70,170,70,.45)' : 'rgba(210,255,170,.45)'; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + (rnd() - 0.5) * 3, gy - hh); g.stroke();
      }
      var gr2 = g.createLinearGradient(0, 0, 0, TS);
      gr2.addColorStop(0, 'rgba(255,255,255,.18)'); gr2.addColorStop(1, 'rgba(20,80,30,.14)');
      g.fillStyle = gr2; g.fillRect(0, 0, TS, TS);
    });
    // 19 swirling energy field (portal membrane / glow rings)
    tile(19, function () {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, TS, TS);
      for (var r = 0; r < 6; r++) {
        g.strokeStyle = 'rgba(150,220,255,' + (0.5 - r * 0.06) + ')'; g.lineWidth = 7 - r * 0.6;
        g.beginPath(); g.ellipse(64, 64, 14 + r * 10, 9 + r * 9, 0.5 + r * 0.25, 0, 6.3); g.stroke();
      }
      var sg = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      sg.addColorStop(0, 'rgba(255,255,255,.95)'); sg.addColorStop(0.5, 'rgba(255,255,255,.15)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sg; g.fillRect(0, 0, TS, TS);
    });
    /* ---- v20.0 BRIGHT LOBBY FLOOR TILES (20..23): terrazzo · maple court · matte concrete · sport tile ---- */
    // 20 RIVALS-style clean glossy white floor tile (soft sheen + crisp seam, no speckle)
    tile(20, function () {
      g.fillStyle = '#f2f4f8'; g.fillRect(0, 0, TS, TS);
      var gr = g.createLinearGradient(0, 0, TS, TS);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(160,185,220,.16)');
      g.fillStyle = gr; g.fillRect(0, 0, TS, TS);
      // faint diagonal sheen streak (polished tile reflection)
      g.save(); g.translate(TS * 0.5, TS * 0.5); g.rotate(-0.6); g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(-TS, -22, TS * 2, 16); g.restore();
      g.strokeStyle = 'rgba(120,140,170,.42)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, TS - 3, TS - 3);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; g.strokeRect(4.5, 4.5, TS - 9, TS - 9);
      glossTop();
    });
    // 21 RIVALS-style light blue-grey polished court tile (fine grid sheen)
    tile(21, function () {
      g.fillStyle = '#e4ecf7'; g.fillRect(0, 0, TS, TS);
      var gr2 = g.createLinearGradient(0, 0, TS, TS);
      gr2.addColorStop(0, 'rgba(255,255,255,.50)'); gr2.addColorStop(0.5, 'rgba(255,255,255,.06)'); gr2.addColorStop(1, 'rgba(120,155,205,.18)');
      g.fillStyle = gr2; g.fillRect(0, 0, TS, TS);
      // soft quarter-circle corner motif so court panels read like a sleek e-sports floor
      g.strokeStyle = 'rgba(120,155,205,.20)'; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, TS * 0.9, 0, Math.PI / 2); g.stroke();
      g.strokeStyle = 'rgba(120,140,170,.40)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, TS - 3, TS - 3);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; g.strokeRect(4.5, 4.5, TS - 9, TS - 9);
      glossTop();
    });
    // 22 soft matte light concrete panel (airy mottling + expansion joints + corner bolts)
    tile(22, function () {
      g.fillStyle = '#e7ecf3'; g.fillRect(0, 0, TS, TS);
      for (var i = 0; i < 18; i++) {
        var rr = 10 + rnd() * 26, x = rnd() * TS, y = rnd() * TS;
        var rg = g.createRadialGradient(x, y, 1, x, y, rr);
        rg.addColorStop(0, rnd() > 0.5 ? 'rgba(255,255,255,.30)' : 'rgba(160,178,200,.16)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      noise(280, 150, 235, 0.10);
      g.strokeStyle = 'rgba(110,130,160,.38)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, TS - 3, TS - 3);
      g.fillStyle = 'rgba(110,130,160,.45)';
      [[10, 10], [TS - 10, 10], [10, TS - 10], [TS - 10, TS - 10]].forEach(function (p2) { g.beginPath(); g.arc(p2[0], p2[1], 2.4, 0, 6.3); g.fill(); });
      glossTop();
    });
    // 23 sport rubber / soft carpet tile (fine grain + flecks + seam)
    tile(23, function () {
      g.fillStyle = '#edf1f7'; g.fillRect(0, 0, TS, TS);
      for (var i = 0; i < 900; i++) {
        var x = rnd() * TS, y = rnd() * TS;
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(130,150,180,.22)';
        g.fillRect(x, y, 1.5, 1.5);
      }
      g.strokeStyle = 'rgba(130,150,180,.26)'; g.lineWidth = 2; g.strokeRect(1, 1, TS - 2, TS - 2);
      glossTop();
    });
    return cv;
  }
  RA.makeAtlas = makeAtlas;

  /* ------------------------------ Shaders ------------------------------ */
  // Strict GLSL ES 1.00 / iOS-safe: highp when the GPU supports it (else mediump),
  // no pow() on zero/negative bases, no reversed smoothstep edges, hash stays within half-float range.
  var FS_PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif';
  var VS_WORLD = [
    'precision highp float;',
    'attribute vec3 aPos; attribute vec3 aNormal; attribute vec2 aUV; attribute vec4 aColor; attribute float aTile;',
    'uniform mat4 uVP; uniform vec3 uCam; uniform float uFogDensity;',
    'varying vec3 vN; varying vec2 vUV; varying vec4 vCol; varying float vTile; varying float vFog; varying vec3 vWP;',
    'void main(){',
    '  gl_Position = uVP * vec4(aPos, 1.0);',
    '  vN = aNormal; vUV = aUV; vCol = aColor; vTile = aTile;',
    '  float d = length(aPos - uCam);',
    '  vFog = 1.0 - exp(-d * uFogDensity);',
    '  vWP = aPos;',
    '}'
  ].join('\n');
  var FS_WORLD = [
    FS_PREC,
    'varying vec3 vN; varying vec2 vUV; varying vec4 vCol; varying float vTile; varying float vFog; varying vec3 vWP;',
    'uniform sampler2D uTex; uniform vec3 uFog; uniform vec3 uLight; uniform float uTime; uniform float uAlpha; uniform vec3 uCam; uniform float uFlash; uniform float uSkin;',
    /* ---- v22.2 WEAPON SKIN PATTERNS (procedural, viewmodel-only: uSkin = skin.pat) ---- */
    'float skHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float skNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  float a = skHash(i), b = skHash(i + vec2(1.0, 0.0)), c = skHash(i + vec2(0.0, 1.0)), d = skHash(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }',
    'vec3 skRainbow(float t){ return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }',
    'void skinApply(inout vec3 base, inout vec3 emis, vec2 u, float m, float tm){',
    '  if (m < 1.5) {',                                     /* 1 neon — glowing lattice */
    '    vec2 g = u * 72.0;',
    '    float l1 = smoothstep(0.40, 0.50, abs(fract(g.x + sin(g.y * 0.55) * 0.35) - 0.5));',
    '    float l2 = smoothstep(0.40, 0.50, abs(fract(g.y) - 0.5));',
    '    float ln = max(l1, l2);',
    '    float pulse = 0.6 + 0.4 * sin(tm * 4.0 + u.x * 40.0 + u.y * 25.0);',
    '    base *= 0.55 + 0.30 * ln;',
    '    emis += vec3(0.05, 0.85, 1.0) * ln * pulse * 0.55;',
    '  } else if (m < 2.5) {',                              /* 2 crimson — energy veins */
    '    float n = skNoise(u * 68.0) + 0.5 * skNoise(u * 138.0);',
    '    float v = clamp(1.0 - abs(n - 0.72) * 6.0, 0.0, 1.0);',
    '    float pulse = 0.65 + 0.35 * sin(tm * 3.0 + u.x * 18.0);',
    '    base *= 0.62 + 0.45 * v;',
    '    base += vec3(0.25, 0.02, 0.05) * v;',
    '    emis += vec3(1.0, 0.12, 0.22) * v * v * pulse * 0.55;',
    '  } else if (m < 3.5) {',                              /* 3 gold — damascus waves */
    '    float w = sin(u.x * 95.0 + sin(u.y * 80.0) * 2.4 + sin(u.x * 38.0 + u.y * 55.0) * 1.6);',
    '    float w2 = sin(u.x * 210.0 + u.y * 130.0 + w * 1.2);',
    '    float band = 0.5 + 0.5 * w, fine = 0.5 + 0.5 * w2;',
    '    base = mix(base * 0.58, base * 1.30 + vec3(0.22, 0.16, 0.02), band * 0.72 + fine * 0.28);',
    '    emis += vec3(0.25, 0.18, 0.03) * band * 0.22;',
    '  } else if (m < 4.5) {',                              /* 4 cyber — PCB circuit */
    '    vec2 g = u * 56.0; vec2 id = floor(g); vec2 f = fract(g); float h = skHash(id);',
    '    float line = 0.0;',
    '    if (h < 0.30) line = step(f.y, 0.16); else if (h < 0.55) line = step(f.x, 0.16);',
    '    float pad = step(length(f - vec2(0.5)), 0.16) * step(h, 0.72);',
    '    float tr = max(line, pad);',
    '    float pulse = 0.7 + 0.3 * sin(tm * 5.0 + id.x * 1.7 + id.y * 2.3);',
    '    base *= 0.42 + 0.25 * tr;',
    '    emis += vec3(0.35, 0.55, 1.0) * tr * pulse * 0.62;',
    '  } else if (m < 5.5) {',                              /* 5 ice — crystal facets */
    '    vec2 g = u * 42.0;',
    '    float f1 = abs(fract(g.x + g.y * 0.6) - 0.5) * 2.0;',
    '    float f2 = abs(fract(g.x * 0.8 - g.y * 0.7 + 0.3) - 0.5) * 2.0;',
    '    float facet = floor(fract(g.x * 0.5 + g.y * 0.5) * 3.0) / 3.0;',
    '    float edge = smoothstep(0.86, 1.0, f1) + smoothstep(0.9, 1.0, f2);',
    '    base = mix(base * 0.68, min(vec3(1.0), base * 1.35 + vec3(0.12, 0.18, 0.2)), facet);',
    '    base += vec3(0.55, 0.85, 1.0) * edge * 0.35;',
    '    emis += vec3(0.12, 0.35, 0.5) * edge * 0.25;',
    '  } else if (m < 6.5) {',                              /* 6 sunset — warm gradient bands */
    '    float t = fract(u.y * 26.0 + sin(u.x * 22.0) * 0.25 + tm * 0.05);',
    '    vec3 c1 = vec3(1.0, 0.86, 0.35), c2 = vec3(1.0, 0.42, 0.12), c3 = vec3(0.85, 0.16, 0.42);',
    '    vec3 grad = t < 0.5 ? mix(c1, c2, t * 2.0) : mix(c2, c3, (t - 0.5) * 2.0);',
    '    base = mix(base, base * grad * 1.8, 0.62);',
    '    emis += grad * 0.07;',
    '  } else if (m < 7.5) {',                              /* 7 emerald — gem facets */
    '    vec2 g = u * 52.0;',
    '    float d1 = abs(fract(g.x + g.y * 0.5) - 0.5), d2 = abs(fract(g.x - g.y * 0.5) - 0.5);',
    '    float edge = smoothstep(0.42, 0.5, d1) + smoothstep(0.42, 0.5, d2);',
    '    float facet = skHash(floor(g * 0.5));',
    '    base = mix(base * 0.6, base * 1.32, facet);',
    '    base += vec3(0.22, 0.95, 0.55) * edge * 0.24;',
    '    emis += vec3(0.05, 0.45, 0.22) * edge * 0.3 + vec3(0.02, 0.12, 0.06) * facet;',
    '  } else if (m < 8.5) {',                              /* 8 midnight — dark carbon weave */
    '    vec2 g = u * 85.0;',
    '    float a1 = step(0.5, fract((g.x + g.y) * 0.5)); float a2 = step(0.5, fract((g.x - g.y) * 0.5));',
    '    float weave = mix(a1, a2, step(0.5, fract((g.x + g.y) * 0.25)));',
    '    base *= 0.52 + 0.32 * weave;',
    '    emis += vec3(0.25, 0.35, 0.9) * smoothstep(0.9, 1.0, weave) * 0.07;',
    '  } else if (m < 9.5) {',                              /* 9 prism / chroma — cycling rainbow */
    '    vec3 rb = skRainbow(u.x * 1.6 + u.y * 1.1 + tm * 0.12);',
    '    base = base * (0.55 + 0.80 * rb);',
    '    emis += rb * 0.11;',
    '  } else if (m < 10.5) {',                             /* 10 carbon — twill weave + silver thread */
    '    vec2 g = u * 80.0;',
    '    float chk = floor(mod(floor(g.x) + floor(g.y), 2.0));',
    '    float tw = chk > 0.5 ? fract(g.x) : fract(g.y);',
    '    float ridge = 0.5 + 0.5 * sin(tw * 18.85);',
    '    float hi = smoothstep(0.72, 1.0, ridge) * (0.4 + 0.6 * chk);',
    '    base *= 0.60 + 0.30 * ridge + 0.12 * chk;',
    '    base += vec3(0.55, 0.6, 0.68) * hi * 0.28;',
    '  } else if (m < 11.5) {',                             /* 11 galaxy — nebula + stars */
    '    float n1 = skNoise(u * 22.0 + vec2(tm * 0.03, 0.0));',
    '    float n2 = skNoise(u * 48.0 - vec2(0.0, tm * 0.02));',
    '    vec3 neb = mix(vec3(0.20, 0.08, 0.55), vec3(0.55, 0.20, 0.85), n1);',
    '    neb = mix(neb, vec3(0.10, 0.45, 0.85), n2 * 0.5);',
    '    base = mix(base * 0.55, base * 1.2 + neb * 0.9, 0.72);',
    '    vec2 sg = floor(u * 240.0);',
    '    float sh = skHash(sg);',
    '    float star = step(0.982, sh) * (0.55 + 0.45 * sin(tm * 6.0 + sh * 90.0));',
    '    emis += vec3(0.85, 0.9, 1.0) * star * 1.4 + neb * 0.12;',
    '  } else if (m < 12.5) {',                             /* 12 magma — glowing lava cracks */
    '    float n = skNoise(u * 46.0 + vec2(0.0, tm * 0.05)) + 0.55 * skNoise(u * 95.0);',
    '    float crack = clamp(1.0 - abs(n - 0.95) * 7.0, 0.0, 1.0);',
    '    float pulse = 0.7 + 0.3 * sin(tm * 3.5 + u.x * 25.0 + u.y * 15.0);',
    '    base *= 0.38; base += vec3(0.9, 0.25, 0.02) * crack;',
    '    emis += vec3(1.0, 0.35, 0.05) * crack * crack * pulse * 1.1;',
    '  } else if (m < 13.5) {',                             /* 13 tiger stripes */
    '    float s1 = sin(u.x * 70.0 + sin(u.y * 35.0) * 2.6 + sin(u.x * 22.0) * 1.3);',
    '    float stripe = smoothstep(0.10, 0.34, s1);',
    '    base = mix(vec3(0.06, 0.05, 0.04), base * 1.35 + vec3(0.25, 0.16, 0.02), stripe);',
    '  } else if (m < 14.5) {',                             /* 14 digital pixel camo */
    '    vec2 g = u * 58.0; vec2 b2 = floor(g * 0.5);',
    '    float h1 = skHash(g), h2 = skHash(b2 + 17.0);',
    '    float cell = mix(h1, h2, step(0.5, fract((g.x + g.y) * 0.5)));',
    '    float k = cell > 0.66 ? 1.45 : (cell > 0.36 ? 0.5 : 0.95);',
    '    base = mix(base, base * k + vec3(0.04 * step(0.66, cell)), 0.85);',
    '  } else if (m < 15.5) {',                             /* 15 hologram — rainbow scanlines */
    '    float scan = 0.5 + 0.5 * sin(u.y * 170.0 - tm * 6.0);',
    '    vec3 rb = skRainbow(u.x * 1.2 + u.y * 0.8 + tm * 0.25);',
    '    base = base * (0.5 + 0.6 * scan) + rb * 0.35 * scan;',
    '    emis += rb * (0.10 + 0.22 * scan);',
    '  } else if (m < 16.5) {',                             /* 16 sakura — petals + gold flakes */
    '    vec2 g = u * 34.0; vec2 id = floor(g); vec2 f = fract(g) - 0.5;',
    '    float h = skHash(id); float ang = h * 6.2831; float cs = cos(ang), sn = sin(ang);',
    '    vec2 r = vec2(f.x * cs - f.y * sn, f.x * sn + f.y * cs);',
    '    float petal = smoothstep(0.42, 0.16, length(r * vec2(1.0, 1.9)));',
    '    vec3 pink = mix(vec3(1.0, 0.55, 0.72), vec3(1.0, 0.88, 0.94), h);',
    '    base = mix(base * 1.35 + vec3(0.30, 0.12, 0.18), pink * 1.25, 0.35 + petal * 0.6);',
    '    emis += pink * (0.16 + petal * 0.22);',
    '    float gold = step(0.94, skHash(floor(u * 140.0)));',
    '    emis += vec3(1.0, 0.82, 0.35) * gold * 0.8;',
    '  } else if (m < 17.5) {',                             /* 17 void — abyss swirl */
    '    float sw = sin(u.x * 30.0 + sin(u.y * 26.0 + tm * 0.4) * 2.5 + tm * 0.2);',
    '    float n = skNoise(u * 40.0 + vec2(sw * 0.5, 0.0));',
    '    float core = smoothstep(0.55, 0.95, n);',
    '    base *= 0.28 + 0.22 * n;',
    '    emis += vec3(0.55, 0.18, 1.0) * core * 0.55 + vec3(0.15, 0.05, 0.4) * sw * 0.12;',
    '  } else {',                                           /* 18 crimson dragon — scales */
    '    vec2 g = u * 46.0; g.x += 0.5 * mod(floor(g.y), 2.0);',
    '    vec2 f = fract(g) - vec2(0.5, 0.62);',
    '    float r = length(f * vec2(1.0, 0.85));',
    '    float edge = smoothstep(0.46, 0.40, r) * (1.0 - smoothstep(0.36, 0.30, r));',
    '    float bodyS = smoothstep(0.5, 0.3, r);',
    '    base = mix(base * 0.45, base * 1.22 + vec3(0.25, 0.02, 0.02), bodyS);',
    '    base += vec3(0.95, 0.65, 0.2) * edge * 0.35;',
    '    emis += vec3(0.9, 0.1, 0.08) * bodyS * 0.12 + vec3(1.0, 0.7, 0.2) * edge * 0.25;',
    '  }',
    '}',
    'void main(){',
    '  vec2 cell = vec2(mod(vTile, 4.0), floor(vTile / 4.0));',
    '  vec2 f = fract(vUV) * 0.96 + 0.02;',
    '  vec3 t = texture2D(uTex, (cell + f) * vec2(0.25, 0.125)).rgb;',
    '  t = clamp((t - 0.5) * 1.26 + 0.50, 0.0, 1.0);',
    '  vec3 n = normalize(vN);',
    '  if (n.y < -0.35) n = -n;',            // v13.0 — deco floor quads/discs/rings are emitted with -y normals; light them as top surfaces
    '  vec3 L = normalize(uLight);',
    '  vec3 V = normalize(uCam - vWP);',
    '  float gm = step(uAlpha, 0.99);',            // v12.0 — translucent glass pass (vCol.a = glass opacity)
    /* v22.0 — dimensional lighting: hemisphere sky/ground ambient · wrapped key sun · blinn specular · cool rim · ground-contact AO */
    '  float ndl = dot(n, L);',
    '  float diff = max(ndl, 0.0);',
    '  float hemi = n.y * 0.5 + 0.5;',
    '  vec3 ambSky = vec3(0.66, 0.72, 0.84);',
    '  vec3 ambGnd = vec3(0.40, 0.39, 0.42);',
    '  vec3 amb = mix(ambGnd, ambSky, hemi);',
    '  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);',
    '  float key = mix(diff, wrap * wrap, 0.30);',
    '  vec3 sunCol = vec3(1.07, 1.00, 0.89);',
    '  vec3 H = normalize(L + V);',
    '  float spec = pow(max(dot(n, H), 0.0), 28.0);',
    '  float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);',
    '  float side = clamp(1.0 - abs(n.y), 0.0, 1.0);',
    '  float ao = smoothstep(0.0, 2.3, vWP.y);',
    '  float aoF = mix(1.0, mix(0.78, 1.0, ao), side * 0.86);',
    '  aoF *= mix(1.0, mix(0.88, 1.0, smoothstep(5.0, 10.5, vWP.y)), side * 0.55);',
    '  vec3 lit = (amb * 0.70 + sunCol * key * 0.56) * aoF;',
    '  lit += vec3(1.0, 0.96, 0.88) * spec * 0.30 * (1.0 - side * 0.45);',
    '  lit += ambSky * rim * 0.12;',
    '  float em = (1.0 - gm) * step(0.5, vCol.a);',
    '  float pulse = 1.0;',
    '  if (vCol.a > 1.5 && gm < 0.5) pulse = 0.92 + 0.11 * sin(uTime * 5.0 + vWP.y * 2.0 + vWP.x * 0.7);',
    '  vec3 base = clamp(t * vCol.rgb, 0.0, 1.0);',
    '  base = clamp((base - 0.5) * 1.10 + 0.5, 0.0, 1.0);',
    '  float luma = dot(base, vec3(0.299, 0.587, 0.114));',
    '  base = clamp(mix(vec3(luma), base, 1.08), 0.0, 1.0);',
    '  vec3 emis = vec3(0.0);',
    '  if (uSkin > 0.5 && em < 0.5) skinApply(base, emis, vUV, uSkin, uTime);',
    '  vec3 litC = base * lit;',
    '  litC = litC / (1.0 + 0.22 * litC);',            // v22.0 — filmic highlight rolloff: bright whites keep texture + seams instead of clipping
    '  vec3 col = mix(min(vec3(1.06), litC), min(vec3(1.30), base * vec3(1.24, 1.21, 1.16) * pulse), em);',
    '  col = min(vec3(1.0), col + emis);',
    '  if (gm > 0.5) col = min(vec3(1.0), base * (0.55 + 0.45 * diff + 0.22 * rim) + vec3(0.07, 0.09, 0.12));',
    /* muzzle flash light: warm pulse that briefly lights geometry around the camera */
    '  float fd = length(vWP - uCam);',
    '  col += vec3(1.0, 0.80, 0.50) * uFlash * (1.0 - em) * 0.24 * (1.0 - clamp(fd / 13.0, 0.0, 1.0));',
    '  float fogA = clamp(vFog, 0.0, 0.30) * (1.0 - em * 0.85) * (1.0 - 0.45 * gm);',
    '  gl_FragColor = vec4(clamp(mix(col, uFog, fogA), 0.0, 1.0), mix(1.0, vCol.a, gm));',
    '}'
  ].join('\n');
  var VS_SKY = [
    'precision highp float;',
    'attribute vec2 aP; varying vec2 vUv;',
    'void main(){ vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.999, 1.0); }'
  ].join('\n');
  var FS_SKY = [
    FS_PREC,
    'varying vec2 vUv;',
    'uniform vec3 uTop; uniform vec3 uHorizon; uniform vec2 uSun; uniform vec3 uSunCol; uniform float uSunPow; uniform float uStars; uniform float uTime; uniform vec2 uSkyOff; uniform float uAspect; uniform float uClouds;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'void main(){',
    '  float y = clamp(vUv.y + uSkyOff.y, 0.0, 1.0);',
    '  vec3 c = mix(uHorizon, uTop, sqrt(y));',
    '  vec2 suv = vec2(vUv.x + uSkyOff.x, vUv.y + uSkyOff.y * 0.5);',
    '  float d = distance(suv * vec2(uAspect, 1.0), uSun * vec2(uAspect, 1.0));',
    '  c += uSunCol * uSunPow * exp(-d * 8.0) * 0.30;',
    '  c += uSunCol * uSunPow * exp(-d * 2.0) * 0.10;',
    '  float disc = smoothstep(0.085, 0.045, d);',
    '  c = mix(c, min(vec3(1.0), uSunCol * 1.2 + 0.22), disc * 0.7);',
    '  if (uClouds > 0.01) {',
    '    vec2 cp = vec2(suv.x * 5.0 + uTime * 0.008, y * 4.2 + 0.35);',
    '    float c1 = sin(cp.x * 1.7 + cp.y * 1.2) * 0.5 + 0.5;',
    '    float c2 = sin(cp.x * 3.6 - cp.y * 1.9 + 1.7) * 0.5 + 0.5;',
    '    float c3 = sin(cp.x * 7.1 + cp.y * 0.8 + 3.1) * 0.5 + 0.5;',
    '    float mask = smoothstep(0.42, 0.72, c1 * 0.55 + c2 * 0.3 + c3 * 0.15);',
    '    float band = smoothstep(0.02, 0.14, y) * (1.0 - smoothstep(0.42, 0.78, y));',
    '    vec3 cloudCol = mix(vec3(1.0), uHorizon, 0.22);',
    '    c = mix(c, cloudCol, mask * band * 0.82 * uClouds);',
    '  }',
    '  if (uStars > 0.01) {',
    '    vec2 g = suv * vec2(90.0, 60.0);',
    '    vec2 id = floor(g);',
    '    float h = hash(id);',
    '    if (h > 0.978) {',
    '      vec2 fp = fract(g) - 0.5;',
    '      float star = 1.0 - smoothstep(0.0, 0.42, length(fp));',
    '      float tw = 0.6 + 0.4 * sin(uTime * 2.2 + h * 30.0);',
    '      c += vec3(0.82, 0.9, 1.0) * star * tw * uStars * (0.45 + h);',
    '    }',
    '    float neb = sin(suv.x * 9.0 + suv.y * 4.0) * 0.5 + 0.5;',
    '    float neb3 = neb * neb * neb;',
    '    float ineb = 1.0 - neb;',
    '    c += vec3(0.10, 0.06, 0.25) * neb3 * 0.55 * uStars;',
    '    c += vec3(0.04, 0.12, 0.22) * (ineb * ineb * ineb) * 0.5 * uStars;',
    '  }',
    '  gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);',
    '}'
  ].join('\n');

  /* ------------------------------ Renderer ------------------------------ */
  function Renderer(canvas) {
    this.canvas = canvas;
    this.canvas2d = document.getElementById('gl2d');
    this.ctx2d = null;
    this.ok = false;
    this.mode = '2d';
    this.gl = null;
    this.worldData = null; this.worldCount = 0;
    this.glassData = null; this.glassCount = 0;
    this.fbWorld = null;
    this.time = 0;
    this.w = 0; this.h = 0;
    this.proj = new Float32Array(16);
    this.view = new Float32Array(16);
    this.vp = new Float32Array(16);
    this.vpVM = new Float32Array(16);
    this.cam = [0, 0, 0];
    this.map = null;
    this.dynArr = [];
    this.vmArr = [];
    this._bad = 0; this._f = 0;
    this._flash = 0; // v22.0 — muzzle-flash light intensity (0..1) for the world shader
    this._init();
    if (!this.ok) this._init2D();
    if (!this.ok && !this.ctx2d) this.showGfxNotice();
    this.showCanvas();
  }

  // v4.1 — last-resort notice: neither WebGL nor the 2D fallback canvas could be created.
  // Never leave the player on a silent blank screen.
  Renderer.prototype.showGfxNotice = function () {
    try {
      if (document.getElementById('gfxNotice')) return;
      var d = document.createElement('div');
      d.id = 'gfxNotice';
      d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;max-width:86vw;padding:18px 20px;border-radius:16px;background:#fff8e1;color:#1b2b45;border:3px solid #1b2b45;font-weight:800;text-align:center;line-height:1.5;box-shadow:0 8px 0 rgba(0,0,0,.25)';
      d.textContent = '이 기기에서는 그래픽 화면을 만들 수 없습니다. 페이지를 새로고침하거나 다른 브라우저에서 열어 주세요.';
      (document.body || document.documentElement).appendChild(d);
    } catch (e) {}
  };

  Renderer.prototype._compile = function (vs, fs) {
    var gl = this.gl, ok = true;
    function sh(type, src, label) {
      var s = gl.createShader(type);
      if (!s) { ok = false; return null; }
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        ok = false;
        console.warn('shader ' + label + ': ' + gl.getShaderInfoLog(s));
      }
      return s;
    }
    var v = sh(gl.VERTEX_SHADER, vs, 'vs');
    var f = sh(gl.FRAGMENT_SHADER, fs, 'fs');
    if (!ok || !v || !f) return null;
    var p = gl.createProgram();
    gl.attachShader(p, v); gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('program link: ' + gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  };

  Renderer.prototype._init = function () {
    try {
      var gl = null;
      // Try progressively simpler context attributes — some strict iOS WebViews reject the fancy request.
      var tries = [
        { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false },
        { antialias: false, alpha: false, depth: true },
        { antialias: false, alpha: true },
        {}
      ];
      for (var i = 0; i < tries.length && !gl; i++) {
        try {
          gl = this.canvas.getContext('webgl', tries[i]) || this.canvas.getContext('experimental-webgl', tries[i]);
        } catch (e) { gl = null; }
      }
      if (!gl) return;
      this.gl = gl;
      this.pWorld = this._compile(VS_WORLD, FS_WORLD);
      if (!this.pWorld) return;
      this.lWorld = {
        aPos: gl.getAttribLocation(this.pWorld, 'aPos'), aNormal: gl.getAttribLocation(this.pWorld, 'aNormal'),
        aUV: gl.getAttribLocation(this.pWorld, 'aUV'), aColor: gl.getAttribLocation(this.pWorld, 'aColor'),
        aTile: gl.getAttribLocation(this.pWorld, 'aTile'),
        uVP: gl.getUniformLocation(this.pWorld, 'uVP'), uCam: gl.getUniformLocation(this.pWorld, 'uCam'),
        uFogDensity: gl.getUniformLocation(this.pWorld, 'uFogDensity'), uTex: gl.getUniformLocation(this.pWorld, 'uTex'),
        uFog: gl.getUniformLocation(this.pWorld, 'uFog'), uLight: gl.getUniformLocation(this.pWorld, 'uLight'),
        uTime: gl.getUniformLocation(this.pWorld, 'uTime'), uAlpha: gl.getUniformLocation(this.pWorld, 'uAlpha'),
        uFlash: gl.getUniformLocation(this.pWorld, 'uFlash'),
        uSkin: gl.getUniformLocation(this.pWorld, 'uSkin')
      };
      this.pSky = this._compile(VS_SKY, FS_SKY);
      if (!this.pSky) return;
      this.lSky = {
        aP: gl.getAttribLocation(this.pSky, 'aP'),
        uTop: gl.getUniformLocation(this.pSky, 'uTop'), uHorizon: gl.getUniformLocation(this.pSky, 'uHorizon'),
        uSun: gl.getUniformLocation(this.pSky, 'uSun'), uSunCol: gl.getUniformLocation(this.pSky, 'uSunCol'),
        uSunPow: gl.getUniformLocation(this.pSky, 'uSunPow'), uStars: gl.getUniformLocation(this.pSky, 'uStars'),
        uTime: gl.getUniformLocation(this.pSky, 'uTime'), uSkyOff: gl.getUniformLocation(this.pSky, 'uSkyOff'),
        uAspect: gl.getUniformLocation(this.pSky, 'uAspect'), uClouds: gl.getUniformLocation(this.pSky, 'uClouds')
      };
      // texture atlas
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeAtlas());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      this.vboWorld = gl.createBuffer();
      this.vboGlass = gl.createBuffer();
      this.vboDyn = gl.createBuffer();
      this.vboSky = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSky);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      var err = gl.getError();
      if (err !== gl.NO_ERROR) { console.warn('WebGL setup error', err); return; }
      this.ok = true; this.mode = 'webgl';
      var self = this;
      this.canvas.addEventListener('webglcontextlost', function (ev) {
        ev.preventDefault();
        self.failWebGL(true);
      }, false);
    } catch (e) {
      console.warn('WebGL init failed', e);
      this.ok = false;
    }
  };

  Renderer.prototype._init2D = function () {
    if (!this.canvas2d) this.canvas2d = document.getElementById('gl2d');
    if (!this.canvas2d) { this.ctx2d = null; return false; }
    try { this.ctx2d = this.canvas2d.getContext('2d'); } catch (e) { this.ctx2d = null; }
    if (this.ctx2d) {
      this.ok = false; this.mode = '2d';
      this.fbWorld = null;
      return true;
    }
    return false;
  };

  Renderer.prototype.isGL = function () { return this.ok && this.mode === 'webgl'; };

  // v22.0 — muzzle flash light: the world shader brightens nearby surfaces for a few frames after each shot
  Renderer.prototype.setMuzzleLight = function (v) { this._flash = v > 0 ? (v > 1 ? 1 : v) : 0; };

  Renderer.prototype.failWebGL = function (quiet) {
    if (this.mode !== 'webgl') return;
    if (!quiet) console.warn('WebGL check failed — switching to 2D canvas fallback');
    this.ok = false; this.mode = '2d';
    var has2d = this._init2D();
    if (!has2d) this.showGfxNotice();
    if (this.map) this.fbWorld = buildFallbackWorld(this.map);
    this.showCanvas();
  };

  Renderer.prototype.showCanvas = function () {
    var useGL = this.isGL();
    if (this.canvas) { if (useGL) this.canvas.classList.remove('hidden'); else this.canvas.classList.add('hidden'); }
    if (this.canvas2d) { if (useGL) this.canvas2d.classList.add('hidden'); else this.canvas2d.classList.remove('hidden'); }
  };
  Renderer.prototype.hideCanvas = function () {
    if (this.canvas) this.canvas.classList.add('hidden');
    if (this.canvas2d) this.canvas2d.classList.add('hidden');
  };

  Renderer.prototype.setMap = function (map) {
    this.map = map;
    // v10.0 — decorate battle maps with the curved deco layer (rawVerts + hideBoxes)
    if (RA.MapDeco && RA.MapDeco.decorate && !map.rawVerts && map.boxes && map.id !== 'hub') RA.MapDeco.decorate(map);
    var appendBoxes = !map.hideBoxes && map.boxes;
    if (map.rawVerts && map.rawVerts.length && !appendBoxes) {
      // v17.0 — static fast path: single typed-array copy (was a per-float push loop → much faster map loads)
      this.worldData = new Float32Array(map.rawVerts);
      this.worldCount = this.worldData.length / 13;
    } else {
      var arr = [];
      if (map.rawVerts && map.rawVerts.length) { // v9.0 — prebuilt curved-mesh vertices (hub plaza / v10 map deco)
        var rv = map.rawVerts, rn = rv.length, rarr = new Array(rn);
        for (var rk = 0; rk < rn; rk++) rarr[rk] = rv[rk];
        arr = rarr;
      }
      if (appendBoxes) {
        var boxes = map.boxes;
        for (var i = 0; i < boxes.length; i++) {
          var b = boxes[i];
          if (b.dv) continue; // v10.0 — deco-hidden box (redrawn as curved mesh in rawVerts)
          var hc = hexRGB(b.color);
          var col = [hc[0], hc[1], hc[2], b.em ? 1 : 0];
          pushBoxR(arr, null, 0, 0, 0, b.x, b.y + b.h * 0.5, b.z, b.w, b.h, b.d, col, b.tile, b.uv);
        }
      }
      this.worldData = new Float32Array(arr);
      this.worldCount = arr.length / 13;
    }
    // v17.0 — cache parsed sky/fog/light colours once per map (no per-frame hexRGB lookups)
    var sk = map.sky || {}, fg = map.fog || {};
    this._cTop = hexRGB(sk.top || '#3a7bd5'); this._cHor = hexRGB(sk.horizon || '#ffffff'); this._cSun = hexRGB(sk.sunCol || '#ffffff');
    this._cFog = hexRGB(fg.color || '#ffffff'); this._light = map.light || [0.45, 0.9, 0.3];
    // v12.0 — optional translucent glass layer (map.glassVerts, drawn in a blended pass after the opaque world)
    var ga = (map.glassVerts && map.glassVerts.length) ? map.glassVerts : null;
    this.glassData = ga ? new Float32Array(ga) : null;
    this.glassCount = ga ? ga.length / 13 : 0;
    this.fbWorld = null;
    if (this.ok) {
      var gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboWorld);
      gl.bufferData(gl.ARRAY_BUFFER, this.worldData, gl.STATIC_DRAW);
      if (ga) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vboGlass);
        gl.bufferData(gl.ARRAY_BUFFER, this.glassData, gl.STATIC_DRAW);
      }
    } else if (!map.hideBoxes) {
      this.fbWorld = buildFallbackWorld(map);
    }
  };

  // v4.1 — safe backing-store size: clamps DPR to [1,2] and caps total pixels (8 MP-class GPUs / huge
  // desktop monitors can otherwise allocate a canvas the browser refuses to make current).
  function fitCanvasSize(cw, ch) {
    var dpr = Number(window.devicePixelRatio);
    if (!(dpr > 0) || !isFinite(dpr)) dpr = 1;
    dpr = Math.min(Math.max(dpr, 1), 2);
    var w = Math.floor(cw * dpr), h = Math.floor(ch * dpr);
    if (w < 2 || h < 2) return { w: 0, h: 0 };
    var MAX_PIXELS = 4194304;
    if (w * h > MAX_PIXELS) {
      var k = Math.sqrt(MAX_PIXELS / (w * h));
      w = Math.max(2, Math.floor(w * k)); h = Math.max(2, Math.floor(h * k));
    }
    return { w: w, h: h };
  }

  Renderer.prototype.resize = function () {
    var useGL = this.isGL();
    var c = useGL ? this.canvas : (this.canvas2d || this.canvas);
    if (!c) return false;
    var cw = c.clientWidth, ch = c.clientHeight;
    if (!cw) cw = window.innerWidth || 0;
    if (!ch) ch = window.innerHeight || 0;
    var qs = this._resScale || 1;
    var fit = fitCanvasSize(qs < 1 ? Math.max(2, Math.round(cw * qs)) : cw, qs < 1 ? Math.max(2, Math.round(ch * qs)) : ch);
    var w = fit.w, h = fit.h;
    if (w < 2 || h < 2) return false;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.w = w; this.h = h;
    if (useGL) { try { this.gl.viewport(0, 0, w, h); } catch (eRs) {} }
    return true;
  };

  Renderer.prototype.beginFrame = function (ex, ey, ez, yaw, pitch, fovDeg, time, roll) {
    this.time = time || 0;
    /* v17.0 — adaptive resolution guard: on touch GPUs that drop frames, trim the internal pixel scale
       (max 0.68×) and restore it when frames are fast again → keeps the lobby near 60fps without changing geometry. */
    var tt = this.time;
    if (this._lastT != null && tt > this._lastT) {
      var dtt = Math.min(0.25, tt - this._lastT);
      this._accT = (this._accT || 0) + dtt; this._accN = (this._accN || 0) + 1;
      if (this._accT >= 1.4) {
        var avg = this._accT / this._accN; this._accT = 0; this._accN = 0;
        if (this._touch == null) this._touch = (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
        if (this._touch || Renderer.forceAutoScale) {
          var q0 = this._resScale || 1, q1 = q0;
          if (avg > 0.028 && q0 > 0.68) q1 = Math.max(0.68, q0 - 0.16);
          else if (avg < 0.0172 && q0 < 1) q1 = Math.min(1, q0 + 0.08);
          if (q1 !== q0) { this._resScale = q1; this._qDrops = (this._qDrops || 0) + (q1 < q0 ? 1 : 0); if (this.resize) this.resize(); }
        }
      }
    }
    this._lastT = tt;
    var aspect = this.w / this.h;
    var fov = fovDeg * Math.PI / 180;
    M4.perspective(this.proj, fov, aspect, 0.06, 440); // v6.0 — 1.5~2× bigger maps (Crossroads 104m): far plane 440 avoids clipping
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var fx = Math.sin(yaw) * cp, fy = sp, fz = -Math.cos(yaw) * cp;
    M4.lookAt(this.view, ex, ey, ez, ex + fx, ey + fy, ez + fz, 0, 1, 0);
    this._roll = 0;
    if (roll) {
      // v22.0 — camera roll (slide lean / strafe tilt): rotate the view around the forward axis
      var cr = Math.cos(roll), sr = Math.sin(roll);
      var rzm = new Float32Array([cr, sr, 0, 0, -sr, cr, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      M4.mul(this.view, this.view, rzm);
      this._roll = roll;
    }
    M4.mul(this.vp, this.proj, this.view);
    this.cam[0] = ex; this.cam[1] = ey; this.cam[2] = ez;
    this.aspect = aspect;
    this._fwd = [fx, fy, fz];
  };

  Renderer.prototype.clear = function () {
    if (!this.ok || !this.gl) return;
    var gl = this.gl;
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  };

  Renderer.prototype.drawSky = function (yaw, pitch, time) {
    if (!this.ok || !this.map) return;
    var gl = this.gl, s = this.map.sky, l = this.lSky;
    var top = this._cTop || hexRGB(s.top), hor = this._cHor || hexRGB(s.horizon), sun = this._cSun || hexRGB(s.sunCol);
    gl.useProgram(this.pSky);
    gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSky);
    gl.enableVertexAttribArray(l.aP);
    gl.vertexAttribPointer(l.aP, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3f(l.uTop, top[0], top[1], top[2]);
    gl.uniform3f(l.uHorizon, hor[0], hor[1], hor[2]);
    gl.uniform2f(l.uSun, s.sun[0], s.sun[1]);
    gl.uniform3f(l.uSunCol, sun[0], sun[1], sun[2]);
    gl.uniform1f(l.uSunPow, s.sunPow || 3);
    gl.uniform1f(l.uStars, s.stars || 0);
    gl.uniform1f(l.uTime, time);
    gl.uniform2f(l.uSkyOff, yaw * 0.16, (pitch - 0.05) * 0.42);
    gl.uniform1f(l.uAspect, this.aspect || 1);
    gl.uniform1f(l.uClouds, s.clouds || 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST);
  };

  Renderer.prototype._bindWorldAttribs = function () {
    var gl = this.gl, l = this.lWorld, stride = 13 * 4;
    gl.enableVertexAttribArray(l.aPos); gl.vertexAttribPointer(l.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(l.aNormal); gl.vertexAttribPointer(l.aNormal, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(l.aUV); gl.vertexAttribPointer(l.aUV, 2, gl.FLOAT, false, stride, 24);
    gl.enableVertexAttribArray(l.aColor); gl.vertexAttribPointer(l.aColor, 4, gl.FLOAT, false, stride, 32);
    gl.enableVertexAttribArray(l.aTile); gl.vertexAttribPointer(l.aTile, 1, gl.FLOAT, false, stride, 48);
  };

  Renderer.prototype.drawWorld = function () {
    if (!this.ok || !this.worldCount) return;
    var gl = this.gl, l = this.lWorld, m = this.map;
    gl.useProgram(this.pWorld);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(l.uTex, 0);
    gl.uniformMatrix4fv(l.uVP, false, this.vp);
    gl.uniform3f(l.uCam, this.cam[0], this.cam[1], this.cam[2]);
    gl.uniform1f(l.uFogDensity, m.fog.density);
    var fc = this._cFog || hexRGB(m.fog.color), lt = this._light || m.light;
    gl.uniform3f(l.uFog, fc[0], fc[1], fc[2]);
    gl.uniform3f(l.uLight, lt[0], lt[1], lt[2]);
    gl.uniform1f(l.uTime, this.time);
    gl.uniform1f(l.uAlpha, 1.0);
    gl.uniform1f(l.uFlash, this._flash || 0);
    gl.uniform1f(l.uSkin, 0.0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboWorld);
    this._bindWorldAttribs();
    gl.drawArrays(gl.TRIANGLES, 0, this.worldCount);
  };

  // v12.0 — translucent glass / skylight / railing pass (alpha blending, depth write off)
  Renderer.prototype.drawGlass = function () {
    if (!this.ok || !this.glassCount) return;
    var gl = this.gl, l = this.lWorld, m = this.map;
    gl.useProgram(this.pWorld);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(l.uTex, 0);
    gl.uniformMatrix4fv(l.uVP, false, this.vp);
    gl.uniform3f(l.uCam, this.cam[0], this.cam[1], this.cam[2]);
    gl.uniform1f(l.uFogDensity, m.fog.density);
    var fc = this._cFog || hexRGB(m.fog.color), lt = this._light || m.light;
    gl.uniform3f(l.uFog, fc[0], fc[1], fc[2]);
    gl.uniform3f(l.uLight, lt[0], lt[1], lt[2]);
    gl.uniform1f(l.uTime, this.time);
    gl.uniform1f(l.uAlpha, 0.5);
    gl.uniform1f(l.uFlash, this._flash || 0);
    gl.uniform1f(l.uSkin, 0.0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboGlass);
    this._bindWorldAttribs();
    gl.drawArrays(gl.TRIANGLES, 0, this.glassCount);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.uniform1f(l.uAlpha, 1.0);
  };

  Renderer.prototype._drawArr = function (arr, count, vp, isVM, skinPat) {
    if (!this.ok || !count) return;
    var gl = this.gl, l = this.lWorld, m = this.map;
    gl.useProgram(this.pWorld);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(l.uTex, 0);
    gl.uniformMatrix4fv(l.uVP, false, vp);
    if (isVM) {
      gl.uniform3f(l.uCam, 0, 0, 0);
      gl.uniform1f(l.uFogDensity, 0.0);
      gl.uniform3f(l.uFog, 0, 0, 0);
      gl.uniform3f(l.uLight, 0.25, 0.65, 1.0);
      gl.uniform1f(l.uFlash, 0.0);
      gl.uniform1f(l.uSkin, skinPat || 0.0);
    } else {
      gl.uniform1f(l.uFlash, this._flash || 0);
      gl.uniform3f(l.uCam, this.cam[0], this.cam[1], this.cam[2]);
      gl.uniform1f(l.uFogDensity, m.fog.density);
      var fc = this._cFog || hexRGB(m.fog.color), lt = this._light || m.light;
      gl.uniform3f(l.uFog, fc[0], fc[1], fc[2]);
      gl.uniform3f(l.uLight, lt[0], lt[1], lt[2]);
    }
    gl.uniform1f(l.uTime, this.time);
    gl.uniform1f(l.uAlpha, 1.0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboDyn);
    if (!(arr instanceof Float32Array)) arr = new Float32Array(arr);
    // v17.0 — persistent dynamic GPU buffer: allocate once (grow-only) and upload only the used bytes.
    // Before: bufferData() re-specified the whole buffer every frame (hub: ~1 MB × 60 fps of reallocation).
    var bytes = arr.byteLength, cap = this._dynCap || 0;
    if (bytes > cap) {
      cap = Math.max(bytes, Math.ceil(cap * 1.5), 65536);
      gl.bufferData(gl.ARRAY_BUFFER, cap, gl.DYNAMIC_DRAW);
      this._dynCap = cap;
      this._dynAllocs = (this._dynAllocs || 0) + 1;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr);
    this._dynUploads = (this._dynUploads || 0) + 1;
    this._bindWorldAttribs();
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };

  Renderer.prototype.drawDynamic = function (arr) {
    if (!arr || !arr.length) return;
    this._drawArr(arr, arr.length / 13, this.vp, false);
  };

  Renderer.prototype.drawViewmodel = function (arr, skinPat) {
    if (!arr || !arr.length) return;
    var gl = this.gl;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this._drawArr(arr, arr.length / 13, this.proj, true, skinPat);
  };

  // Silent-failure guard: context lost / GL errors always switch to the 2D fallback.
  // On iPhone/iPad WebViews only, one single pixel probe also catches a context that renders pure black.
  Renderer.prototype.sampleGL = function () {
    if (!this.isGL()) return;
    var gl = this.gl;
    try {
      if (gl.isContextLost && gl.isContextLost()) { this.failWebGL(true); return; }
      this._f++;
      if (this._f % 120 === 0) {
        var e = gl.getError();
        if (e !== gl.NO_ERROR) { this.failWebGL(false); return; }
      }
      if (this._probed || this._f < 40) return;
      var ua = navigator.userAgent || '';
      if (!/iP(hone|ad|od)/.test(ua)) return;
      this._probed = true;
      var px = new Uint8Array(4), w = this.w, h = this.h;
      gl.readPixels(w >> 1, h >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      var a = px[0] + px[1] + px[2];
      gl.readPixels(Math.min(w - 1, (w * 0.8) | 0), Math.min(h - 1, (h * 0.15) | 0), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      var b = px[0] + px[1] + px[2];
      if (a <= 6 && b <= 6) this.failWebGL(false);
    } catch (e2) { this.failWebGL(true); }
  };

  Renderer.prototype.project = function (x, y, z, out) {
    return M4.project(this.vp, this.w, this.h, x, y, z, out);
  };

  /* ================================================================
     2D CANVAS FALLBACK RENDERER (same camera matrices, painter's algorithm)
     Guarantees the play screen is always visible even without WebGL.
     ================================================================ */
  var NEAR_W = 0.08;
  var _clipBuf = new Float32Array(16);

  function buildFallbackWorld(map) {
    var quads = [];
    var boxes = map.boxes;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.dv) continue; // v10.0 — deco-hidden boxes stay hidden in the 2D fallback too (rawVerts carry the visuals)
      var c = hexRGB(b.color);
      var em = b.em ? 1 : 0;
      var hx = b.w * 0.5, hy = b.h * 0.5, hz = b.d * 0.5;
      var cx = b.x, cy = b.y + hy, cz = b.z;
      for (var f = 0; f < 6; f++) {
        var F = FACES[f];
        var P = [];
        for (var k = 0; k < 4; k++) P.push([cx + F.c[k][0] * hx, cy + F.c[k][1] * hy, cz + F.c[k][2] * hz]);
        var ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2];
        var vx = P[3][0] - P[0][0], vy = P[3][1] - P[0][1], vz = P[3][2] - P[0][2];
        var lu = Math.sqrt(ux * ux + uy * uy + uz * uz), lv = Math.sqrt(vx * vx + vy * vy + vz * vz);
        var nu = Math.max(1, Math.ceil(lu / 7)), nv = Math.max(1, Math.ceil(lv / 7));
        if (nu * nv > 36) {
          var s = Math.sqrt(36 / (nu * nv));
          nu = Math.max(1, Math.floor(nu * s)); nv = Math.max(1, Math.floor(nv * s));
        }
        for (var iu = 0; iu < nu; iu++) for (var iv = 0; iv < nv; iv++) {
          var u0 = iu / nu, u1 = (iu + 1) / nu, v0 = iv / nv, v1 = (iv + 1) / nv;
          var q = new Float32Array(19);
          var idx = 0;
          var us = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
          for (var kk = 0; kk < 4; kk++) {
            var uu = us[kk][0], vv = us[kk][1];
            q[idx++] = P[0][0] + ux * uu + vx * vv;
            q[idx++] = P[0][1] + uy * uu + vy * vv;
            q[idx++] = P[0][2] + uz * uu + vz * vv;
          }
          q[12] = F.n[0]; q[13] = F.n[1]; q[14] = F.n[2];
          q[15] = c[0]; q[16] = c[1]; q[17] = c[2]; q[18] = em ? 1 : 0;
          quads.push(q);
        }
      }
    }
    return quads;
  }

  Renderer.prototype.begin2D = function () {
    if (!this.ctx2d) return;
    var ctx = this.ctx2d;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  Renderer.prototype.drawSky2D = function (yaw, pitch, time) {
    var ctx = this.ctx2d, map = this.map;
    if (!ctx || !map) return;
    var w = this.w, h = this.h, sky = map.sky;
    var top = hexRGB(sky.top), hor = hexRGB(sky.horizon), sunC = hexRGB(sky.sunCol || '#ffffff');
    var fogC = hexRGB(map.fog.color);
    var hz = 0.5;
    var p = { x: 0, y: 0, w: 0 };
    var fx = Math.sin(yaw), fz = -Math.cos(yaw);
    if (M4.project(this.vp, w, h, this.cam[0] + fx * 400, this.cam[1], this.cam[2] + fz * 400, p)) hz = p.y / h;
    hz = Math.max(-0.5, Math.min(1.5, hz));
    var hy = hz * h;
    // ground / haze below the horizon
    ctx.fillStyle = 'rgb(' + Math.round(fogC[0] * 255) + ',' + Math.round(fogC[1] * 255) + ',' + Math.round(fogC[2] * 255) + ')';
    ctx.fillRect(0, 0, w, h);
    var y0 = hy - h * 1.05, y1 = hy;
    if (y1 > 0) {
      var g = ctx.createLinearGradient(0, Math.max(y0, -h), 0, Math.max(y1, 1));
      g.addColorStop(0, 'rgb(' + Math.round(top[0] * 255) + ',' + Math.round(top[1] * 255) + ',' + Math.round(top[2] * 255) + ')');
      g.addColorStop(1, 'rgb(' + Math.round(hor[0] * 255) + ',' + Math.round(hor[1] * 255) + ',' + Math.round(hor[2] * 255) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, Math.max(0, Math.min(h, y1)));
    }
    // sun glow
    if (sky.sun) {
      var aspect = this.aspect || (w / h);
      var suvx = sky.sun[0] - yaw * 0.16, suvy = sky.sun[1] - (pitch - 0.05) * 0.42;
      var sx = (suvx / aspect) * w, sy = (1 - suvy) * h;
      var rad = Math.max(w, h) * 0.42;
      if (sx > -rad && sx < w + rad && sy > -rad && sy < h + rad) {
        var pow = sky.sunPow || 1;
        var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
        sg.addColorStop(0, 'rgba(' + Math.round(sunC[0] * 255) + ',' + Math.round(sunC[1] * 255) + ',' + Math.round(sunC[2] * 255) + ',' + Math.min(0.8, 0.35 * pow) + ')');
        sg.addColorStop(0.4, 'rgba(' + Math.round(sunC[0] * 255) + ',' + Math.round(sunC[1] * 255) + ',' + Math.round(sunC[2] * 255) + ',0.12)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(Math.max(0, sx - rad), Math.max(0, sy - rad), rad * 2, rad * 2);
      }
    }
    // stylized puffy clouds
    if ((sky.clouds || 0) > 0.01 && hy > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, w, Math.min(h, Math.max(0, hy))); ctx.clip();
      var nC = Math.round(5 * sky.clouds);
      for (var ci = 0; ci < nC; ci++) {
        var chx = ((ci * 0.37 + yaw * 0.05) % 1 + 1) % 1 * (w + 180) - 90;
        var cyy = (0.22 + (ci % 3) * 0.16) * Math.max(40, hy);
        var cr = Math.max(18, Math.min(w, h) * 0.085);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.82 * sky.clouds) + ')';
        ctx.beginPath(); ctx.arc(chx, cyy, cr, 0, 6.3); ctx.arc(chx + cr * 0.9, cyy - cr * 0.3, cr * 0.8, 0, 6.3); ctx.arc(chx - cr * 0.9, cyy - cr * 0.15, cr * 0.7, 0, 6.3); ctx.arc(chx + cr * 0.2, cyy + cr * 0.25, cr * 0.85, 0, 6.3); ctx.fill();
      }
      ctx.restore();
    }
    // stars
    if ((sky.stars || 0) > 0.01 && hy > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, w, Math.min(h, Math.max(0, hy))); ctx.clip();
      for (var i = 0; i < 70; i++) {
        var hx0 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; hx0 = hx0 - Math.floor(hx0);
        var hy0 = Math.sin(i * 78.233 + 1.77) * 24634.6345; hy0 = hy0 - Math.floor(hy0);
        var px = ((hx0 + yaw * 0.16 * 1.2) % 1 + 1) % 1 * w;
        var py = hy0 * Math.max(0, hy) * 0.95;
        var tw = 0.55 + 0.45 * Math.sin(time * 2.2 + i * 1.3);
        ctx.fillStyle = 'rgba(210,225,255,' + (tw * sky.stars * 0.9) + ')';
        ctx.fillRect(px, py, 1.6, 1.6);
      }
      ctx.restore();
    }
  };

  Renderer.prototype._collectQuad = function (out, p, nx, ny, nz, cr, cg, cb, a, isVM, time, fogR, fogG, fogB, density, lx, ly, lz) {
    var cx = (p[0] + p[3] + p[6] + p[9]) * 0.25;
    var cy = (p[1] + p[4] + p[7] + p[10]) * 0.25;
    var cz = (p[2] + p[5] + p[8] + p[11]) * 0.25;
    var vx, vy, vz;
    if (isVM) { vx = -cx; vy = -cy; vz = -cz; }
    else { vx = this.cam[0] - cx; vy = this.cam[1] - cy; vz = this.cam[2] - cz; }
    if (nx * vx + ny * vy + nz * vz <= 0.0001) return;
    var vp = isVM ? this.proj : this.vp;
    var clip = _clipBuf;
    var behind = 0;
    for (var i = 0; i < 4; i++) {
      var x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      var cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      clip[i * 4] = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      clip[i * 4 + 1] = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      clip[i * 4 + 2] = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
      clip[i * 4 + 3] = cw;
      if (cw < NEAR_W) behind++;
    }
    if (behind === 4) return;
    var pts;
    if (behind === 0) pts = clip;
    else {
      var outC = [];
      for (var j = 0; j < 4; j++) {
        var a0 = j * 4, b0 = ((j + 1) % 4) * 4;
        var aw = clip[a0 + 3], bw = clip[b0 + 3];
        var ain = aw >= NEAR_W, bin = bw >= NEAR_W;
        if (ain) outC.push(clip[a0], clip[a0 + 1], clip[a0 + 2], clip[a0 + 3]);
        if (ain !== bin) {
          var t = (NEAR_W - aw) / (bw - aw);
          outC.push(clip[a0] + (clip[b0] - clip[a0]) * t,
                    clip[a0 + 1] + (clip[b0 + 1] - clip[a0 + 1]) * t,
                    clip[a0 + 2] + (clip[b0 + 2] - clip[a0 + 2]) * t, NEAR_W);
        }
      }
      if (outC.length < 12) return;
      pts = outC;
    }
    var n = pts.length / 4;
    var w = this.w, h = this.h;
    var sp = [];
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (var m = 0; m < n; m++) {
      var iw = 1 / pts[m * 4 + 3];
      var sx = (pts[m * 4] * iw * 0.5 + 0.5) * w;
      var sy = (1 - (pts[m * 4 + 1] * iw * 0.5 + 0.5)) * h;
      sp.push(sx, sy);
      if (sx < minX) minX = sx; if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy; if (sy > maxY) maxY = sy;
    }
    if (maxX < 0 || minX > w || maxY < 0 || minY > h) return;
    var em = a >= 0.5 ? 1 : 0;
    var rr, gg, bb;
    if (em) {
      var pk = a > 1.5 ? 0.93 + 0.09 * Math.sin((time || 0) * 5 + cy * 2 + cx * 0.7) : 1.0;
      var k = 1.16 * pk;
      rr = cr * k; gg = cg * k; bb = cb * k;
    } else {
      var ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
      var dl = (nx * lx + ny * ly + nz * lz) / ll;
      if (dl < 0) dl = 0;
      // v22.0 — hemisphere ambient + directional sun + ground-contact AO (matches the WebGL shader)
      var hemi2 = ny * 0.5 + 0.5, ao2 = cy < 2.3 ? (0.62 + 0.38 * Math.max(0, cy / 2.3)) : 1;
      var side2 = 1 - Math.abs(ny);
      var lit = (0.24 + 0.40 * hemi2 + 0.62 * dl) * (1 - side2 * (1 - ao2) * 0.86);
      var rr0 = cr * lit * 1.0, gg0 = cg * lit * 1.02, bb0 = cb * lit * 1.06;
      rr = rr0; gg = gg0; bb = bb0;
    }
    var depth;
    if (isVM) depth = -cz;
    else {
      var dx = cx - this.cam[0], dy = cy - this.cam[1], dz = cz - this.cam[2];
      depth = dx * dx + dy * dy + dz * dz;
      var dist = Math.sqrt(depth);
      var fogA = 1 - Math.exp(-dist * density);
      if (fogA > 0.42) fogA = 0.42;
      fogA *= (1 - em * 0.85);
      rr += (fogR - rr) * fogA; gg += (fogG - gg) * fogA; bb += (fogB - bb) * fogA;
    }
    rr = rr < 0 ? 0 : (rr > 1 ? 1 : rr); gg = gg < 0 ? 0 : (gg > 1 ? 1 : gg); bb = bb < 0 ? 0 : (bb > 1 ? 1 : bb);
    out.push({ d: depth, n: n, p: sp, f: 'rgb(' + (rr * 255 | 0) + ',' + (gg * 255 | 0) + ',' + (bb * 255 | 0) + ')' });
  };

  Renderer.prototype._flush2D = function (list) {
    var ctx = this.ctx2d;
    if (!ctx || !list.length) return;
    list.sort(function (a, b) { return b.d - a.d; });
    for (var i = 0; i < list.length; i++) {
      var q = list[i], p = q.p, n = q.n;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      for (var k = 1; k < n; k++) ctx.lineTo(p[k * 2], p[k * 2 + 1]);
      ctx.closePath();
      ctx.fillStyle = q.f; ctx.fill();
      ctx.strokeStyle = q.f; ctx.lineWidth = 1; ctx.stroke();
    }
  };

  Renderer.prototype._collectArr2D = function (list, arr, isVM, fogR, fogG, fogB, density, lx, ly, lz) {
    if (!arr || !arr.length) return;
    var stride = 6 * 13;
    for (var i = 0; i + stride <= arr.length; i += stride) {
      var b0 = i, b1 = i + 13, b2 = i + 26, b3 = i + 65;
      var p = [
        arr[b0], arr[b0 + 1], arr[b0 + 2],
        arr[b1], arr[b1 + 1], arr[b1 + 2],
        arr[b2], arr[b2 + 1], arr[b2 + 2],
        arr[b3], arr[b3 + 1], arr[b3 + 2]
      ];
      this._collectQuad(list, p, arr[b0 + 3], arr[b0 + 4], arr[b0 + 5],
        arr[b0 + 8], arr[b0 + 9], arr[b0 + 10], arr[b0 + 11], isVM, this.time,
        fogR, fogG, fogB, density, lx, ly, lz);
    }
  };

  Renderer.prototype.drawWorld2D = function (dynArr) {
    var ctx = this.ctx2d, map = this.map;
    if (!ctx || !map) return;
    if (!this.fbWorld) this.fbWorld = buildFallbackWorld(map);
    var list = [];
    var fog = map.fog, fc = hexRGB(fog.color), lt = map.light;
    var i, q, wq = this.fbWorld;
    for (i = 0; i < wq.length; i++) {
      q = wq[i];
      this._collectQuad(list, q, q[12], q[13], q[14], q[15], q[16], q[17], q[18], false, this.time,
        fc[0], fc[1], fc[2], fog.density, lt[0], lt[1], lt[2]);
    }
    this._collectArr2D(list, dynArr, false, fc[0], fc[1], fc[2], fog.density, lt[0], lt[1], lt[2]);
    this._flush2D(list);
  };

  Renderer.prototype.drawViewmodel2D = function (vmArr) {
    if (!this.ctx2d || !vmArr || !vmArr.length) return;
    var list = [];
    this._collectArr2D(list, vmArr, true, 0, 0, 0, 0, 0.25, 0.65, 1.0);
    this._flush2D(list);
  };

  RA.Renderer = Renderer;
  RA.buildFallbackWorld = buildFallbackWorld;
})(window.RA);
