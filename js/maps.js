/* RIVALS ARENA v19.0 — static game data: 30 battle maps (+ 훈련장), 57 weapons (48 + 9 OP), 11 modes (5 special: sniper1 · melee · gungame · lowgrav · turbo), skins, 7 rank tiers, difficulties, expanded avatar cosmetics */
window.RA = window.RA || {};
(function (RA) {
  'use strict';

  // box helper: x,z center · w,d footprint · h height · color tint · tile index · y bottom · uv scale · emissive
  function b(x, z, w, d, h, color, tile, y, uv, emis) {
    return { x: x, z: z, w: w, d: d, h: h, y: y || 0, color: color, tile: tile || 0, uv: uv || 0.5, em: emis ? 1 : 0 };
  }

  /* ============================== SHARED STRUCTURE HELPERS ============================== */
  function bx(B, x, z, w, d, h, color, tile, y, uv, em) { B.push(b(x, z, w, d, h, color, tile, y, uv, em)); }

  // v10.0 — feature journal: boxy props whose visual mesh is rebuilt as curved geometry by js/mapdeco.js.
  // Collision/nav boxes still carry the gameplay footprint; mapdeco hides the box mesh (dv:1) and redraws it round.
  function feat(B, o) { if (B) { if (!B.__feat) B.__feat = []; B.__feat.push(o); } }

  // Boundary shell: floor + 4 walls + wall caps + optional neon trim line
  function shell(B, half, H, o) {
    o = o || {};
    var size = half * 2, t = o.th || 1.8;
    var wT = o.wallTile == null ? 0 : o.wallTile;
    var wUv = o.wallUv || 0.45;
    bx(B, 0, 0, size, size, 0.2, o.floor, o.floorTile == null ? 7 : o.floorTile, -0.2, o.floorUv || 0.3);
    bx(B, 0, -half, size + t, t, H, o.wall, wT, 0, wUv);
    bx(B, 0, half, size + t, t, H, o.wall, wT, 0, wUv);
    bx(B, -half, 0, t, size + t, H, o.wall, wT, 0, wUv);
    bx(B, half, 0, t, size + t, H, o.wall, wT, 0, wUv);
    var capC = o.cap || o.wall, capT = o.capTile == null ? 1 : o.capTile, ch = o.capH || 0.45;
    var ct = t + 0.18;
    bx(B, 0, -half, size + t + 0.12, ct, ch, capC, capT, H, 0.5);
    bx(B, 0, half, size + t + 0.12, ct, ch, capC, capT, H, 0.5);
    bx(B, -half, 0, ct, size + t + 0.12, ch, capC, capT, H, 0.5);
    bx(B, half, 0, ct, size + t + 0.12, ch, capC, capT, H, 0.5);
    if (o.trim) {
      var ty = H - 1.0, tw = 0.24, inn = half - t / 2 - 0.08;
      bx(B, 0, -inn, size - t - 0.4, tw, 0.3, o.trim, 6, ty, 0.5, 1);
      bx(B, 0, inn, size - t - 0.4, tw, 0.3, o.trim, 6, ty, 0.5, 1);
      bx(B, -inn, 0, tw, size - t - 0.4, 0.3, o.trim, 6, ty, 0.5, 1);
      bx(B, inn, 0, tw, size - t - 0.4, 0.3, o.trim, 6, ty, 0.5, 1);
    }
  }

  // Team spawns facing each other along X (blue at -x, red at +x)
  function spawnsX(half, d, inset) {
    d = d || 4.2; inset = inset || 4.2;
    var x = half - inset;
    return {
      0: [{ x: -x, z: 0, yaw: Math.PI / 2 }, { x: -x, z: -d, yaw: Math.PI / 2 }, { x: -x, z: d, yaw: Math.PI / 2 }],
      1: [{ x: x, z: 0, yaw: -Math.PI / 2 }, { x: x, z: -d, yaw: -Math.PI / 2 }, { x: x, z: d, yaw: -Math.PI / 2 }]
    };
  }
  // Team spawns facing each other along Z (blue at -z looking +z, red at +z looking -z)
  function spawnsZ(half, d, inset) {
    d = d || 4.2; inset = inset || 4.2;
    var z = half - inset;
    return {
      0: [{ x: 0, z: -z, yaw: Math.PI }, { x: -d, z: -z, yaw: Math.PI }, { x: d, z: -z, yaw: Math.PI }],
      1: [{ x: 0, z: z, yaw: 0 }, { x: -d, z: z, yaw: 0 }, { x: d, z: z, yaw: 0 }]
    };
  }
  function addPads(B, pads, baseCol) {
    pads.forEach(function (p) { feat(B, { t: 'pad', x: p.x, z: p.z, color: p.color }); });
    pads.forEach(function (p) {
      bx(B, p.x, p.z, 2.4, 2.4, 0.14, baseCol || '#46587a', 1, 0, 0.7);
      bx(B, p.x, p.z, 1.9, 1.9, 0.08, p.color || '#4fd8ff', 6, 0.14, 0.5, 1);
    });
  }
  function pillar(B, x, z, w, h, col, tile, capCol, capH) {
    bx(B, x, z, w, w, h, col, tile, 0, 0.6);
    if (capCol) bx(B, x, z, w + 0.35, w + 0.35, capH || 0.3, capCol, 6, h, 0.5, 1);
  }
  function tower(B, x, z, w, h, col, tile, capCol, capH) {
    bx(B, x, z, w, w, h, col, tile, 0, 0.5);
    if (capCol) bx(B, x, z, w + 0.5, w + 0.5, capH || 0.45, capCol, 6, h, 0.5, 1);
  }
  // Arch: two posts + lintel. along = 'x' (posts separated along x) or 'z'
  function arch(B, cx, cz, along, span, h, th, col, tile, capCol) {
    feat(B, { t: 'arch', cx: cx, cz: cz, along: along, span: span, h: h, th: th, col: col, tile: tile, capCol: capCol });
    var d = span / 2;
    if (along === 'z') {
      bx(B, cx, cz - d, th, th, h, col, tile, 0, 0.5);
      bx(B, cx, cz + d, th, th, h, col, tile, 0, 0.5);
      bx(B, cx, cz, th + 0.15, span + th, 0.6, col, tile, h, 0.5);
      if (capCol) bx(B, cx, cz, th + 0.5, span + th + 0.4, 0.28, capCol, 6, h + 0.6, 0.5, 1);
    } else {
      bx(B, cx - d, cz, th, th, h, col, tile, 0, 0.5);
      bx(B, cx + d, cz, th, th, h, col, tile, 0, 0.5);
      bx(B, cx, cz, span + th, th + 0.15, 0.6, col, tile, h, 0.5);
      if (capCol) bx(B, cx, cz, span + th + 0.4, th + 0.5, 0.28, capCol, 6, h + 0.6, 0.5, 1);
    }
  }
  function ringOf(B, cx, cz, r, n, w, h, col, tile, capCol, a0) {
    feat(B, { t: 'ring', cx: cx, cz: cz, r: r, n: n, w: w, h: h, col: col, tile: tile, capCol: capCol, a0: a0 || 0 });
    a0 = a0 || 0;
    for (var i = 0; i < n; i++) {
      var a = a0 + i / n * Math.PI * 2;
      var x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      bx(B, x, z, w, w, h, col, tile, 0, 0.6);
      if (capCol) bx(B, x, z, w + 0.3, w + 0.3, 0.26, capCol, 6, h, 0.5, 1);
    }
  }
  // Stairs ascending along axis ('x','-x','z','-z') starting at (x,z); w = width across
  function steps(B, x, z, w, n, stepH, stepD, axis, col, tile) {
    for (var i = 0; i < n; i++) {
      var h = (i + 1) * stepH;
      var off = i * stepD;
      var cx = x, cz = z, sw = w, sd = stepD;
      if (axis === 'x') { cx = x + off; sd = stepD; sw = w; }
      else if (axis === '-x') { cx = x - off; }
      else if (axis === 'z') { cz = z + off; sw = w; sd = stepD; cx = x; }
      else { cz = z - off; }
      bx(B, cx, cz, sw, sd, h, col, tile, 0, 0.55);
    }
  }
  function container(B, x, z, len, along, h, col) {
    var w = 2.9, d = len;
    if (along === 'x') { bx(B, x, z, len, w, h, col, 3, 0, 0.5); bx(B, x, z, len + 0.1, w + 0.16, 0.18, col, 3, h, 0.5); }
    else { bx(B, x, z, w, len, h, col, 3, 0, 0.5); bx(B, x, z, w + 0.16, len + 0.1, 0.18, col, 3, h, 0.5); }
  }
  function crate(B, x, z, s, y, col) {
    bx(B, x, z, s, s, s, col || '#dd9b54', 2, y || 0, 0.85);
  }
  function treePine(B, x, z, s, leafCol, snowCap) {
    s = s || 1; leafCol = leafCol || '#2f7d4f';
    feat(B, { t: 'pine', x: x, z: z, s: s, leaf: leafCol, snow: !!snowCap });
    bx(B, x, z, 0.55 * s, 0.55 * s, 2.2 * s, '#6b4a2a', 2, 0, 0.7);
    bx(B, x, z, 2.8 * s, 2.8 * s, 1.4 * s, leafCol, 11, 2.0 * s, 0.5);
    bx(B, x, z, 2.0 * s, 2.0 * s, 1.2 * s, leafCol, 11, 3.3 * s, 0.5);
    bx(B, x, z, 1.1 * s, 1.1 * s, 1.0 * s, snowCap ? '#f4fbff' : leafCol, 11, 4.4 * s, 0.5);
  }
  function palmTree(B, x, z, s) {
    s = s || 1;
    feat(B, { t: 'palm', x: x, z: z, s: s });
    bx(B, x, z, 0.55 * s, 0.55 * s, 4.2 * s, '#9c7444', 2, 0, 0.7);
    bx(B, x, z, 4.2 * s, 0.8 * s, 0.4 * s, '#2f9e55', 11, 4.1 * s, 0.5);
    bx(B, x, z, 0.8 * s, 4.2 * s, 0.4 * s, '#37b866', 11, 4.0 * s, 0.5);
    bx(B, x, z, 1.4 * s, 1.4 * s, 0.5 * s, '#2a8b4a', 11, 4.5 * s, 0.5);
  }
  function pyramid(B, cx, cz, base, levels, levelH, col, tile, capCol) {
    for (var i = 0; i < levels; i++) {
      var s = base - i * (base / (levels + 0.8));
      bx(B, cx, cz, s, s, levelH, i % 2 ? col : col, tile, i * levelH, 0.5);
    }
    if (capCol) bx(B, cx, cz, base / (levels + 0.8) * 1.25, base / (levels + 0.8) * 1.25, 0.9, capCol, 6, levels * levelH, 0.5, 1);
  }

  /* ============================== 1. ARENA (스타디움) ============================== */
  function buildArena() {
    var B = [], half = 36, H = 9;
    // v13.0 — floodlit night-stadium palette: slate court + dark steel stands + vivid team colour bands
    var BLUE = '#3d8bff', RED = '#ff4d5c', WHT = '#c9d7e6', MUTED = '#3e4b60';
    shell(B, half, H, { floor: '#2c3749', floorTile: 16, floorUv: 0.3, wall: '#242e40', wallTile: 0, cap: '#141b28', trim: BLUE, wallUv: 0.45 });
    // circular stadium seating tiers (blue side / red side)
    for (var i = 0; i < 2; i++) {
      var sx = i === 0 ? -1 : 1, tc = i === 0 ? BLUE : RED, soft = i === 0 ? '#2b3f5e' : '#4a2b36';
      [-27.5, -13, 0, 13, 27.5].forEach(function (z) {
        bx(B, sx * 31.2, z, 3.2, 11.6, 1.5, soft, 11, 0, 0.5);
        bx(B, sx * 30.6, z, 1.6, 11.2, 1.3, tc, 0, 1.5, 0.5);
        bx(B, sx * 32.4, z, 3.0, 12.0, 1.8, MUTED, 11, 0, 0.5);
      });
      // team gateway wing
      bx(B, sx * 33.6, 0, 1.2, 15, 4.4, i === 0 ? '#22344a' : '#3d2531', 0, 0, 0.55);
      bx(B, sx * 33.9, 0, 0.3, 12.5, 0.4, tc, 6, 3.9, 0.5, 1);
      bx(B, sx * 32.9, 0, 0.6, 12.0, 0.22, tc, 6, 0.1, 0.5, 1);
    }
    // center championship stage + tower
    bx(B, 0, 0, 13, 13, 1.1, '#3a475c', 12, 0, 0.45);
    bx(B, 0, 0, 13.4, 13.4, 0.25, '#59677f', 0, 0, 0.5);
    bx(B, 0, 0, 12.6, 12.6, 0.06, '#2f3b50', 7, 1.1, 0.32);
    [[-5.6, 0], [5.6, 0], [0, -5.6], [0, 5.6]].forEach(function (p) {
      bx(B, p[0], p[1], 2.2, 2.2, 0.6, '#4a5870', 12, 1.1, 0.5);
    });
    bx(B, 0, 0, 3.2, 3.2, 5.2, '#8fa3ba', 1, 1.1, 0.5);
    bx(B, 0, 0, 3.42, 3.42, 0.34, BLUE, 6, 4.2, 0.5, 1);
    bx(B, 0, 0, 3.42, 3.42, 0.34, RED, 6, 5.0, 0.5, 1);
    bx(B, 0, 0, 1.9, 1.9, 1.0, '#e9f9ff', 6, 6.3, 0.5, 1);
    bx(B, 0, 0, 0.8, 0.8, 1.1, '#ffd34d', 6, 7.3, 0.5, 1);
    // 4 corner floodlight towers
    [[-29, -29], [29, -29], [-29, 29], [29, 29]].forEach(function (c) {
      bx(B, c[0], c[1], 1.5, 1.5, 13, '#2c3749', 1, 0, 0.5);
      bx(B, c[0], c[1], 3.2, 1.0, 0.9, '#fdf6d8', 6, 13, 0.5, 1);
      bx(B, c[0], c[1], 1.0, 3.2, 0.9, '#fdf6d8', 6, 13, 0.5, 1);
    });
    // cover walls & crates (symmetric, large spacing)
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var col = sx < 0 ? BLUE : RED;
        bx(B, sx * 13.5, sz * 11.5, 8.5, 1.3, 1.7, WHT, 0, 0, 0.5);
        bx(B, sx * 13.5, sz * 11.5, 8.55, 1.4, 0.16, col, 6, 1.7, 0.5, 1);
        bx(B, sx * 21.5, sz * 5.5, 1.3, 9.0, 1.7, WHT, 0, 0, 0.5);
        bx(B, sx * 21.5, sz * 5.5, 1.4, 9.05, 0.16, col, 6, 1.7, 0.5, 1);
        bx(B, sx * 8.5, sz * 22.0, 7.0, 1.4, 1.8, '#b7c6d8', 0, 0, 0.65);
        bx(B, sx * 8.5, sz * 22.0, 7.05, 1.5, 0.14, col, 6, 1.8, 0.5, 1);
        bx(B, sx * 24.5, sz * 20.0, 5.5, 1.4, 3.6, '#cfdae7', 0, 0, 0.5);
        bx(B, sx * 24.5, sz * 20.0, 5.6, 1.5, 0.22, col, 6, 3.6, 0.5, 1);
        crate(B, sx * 6.2, sz * 7.8, 1.9, 0, '#9db1c7');
        crate(B, sx * 6.2, sz * 7.8, 1.6, 1.9, '#7e92a9');
        crate(B, sx * 18.2, sz * 16.4, 2.0, 0, '#9db1c7');
      });
    });
    bx(B, 0, -24.5, 10, 1.4, 1.4, '#b7c6d8', 0, 0, 0.6);
    bx(B, 0, 24.5, 10, 1.4, 1.4, '#b7c6d8', 0, 0, 0.6);
    var pads = [
      { x: 15, z: 15, r: 1.3, power: 16.5, color: '#4fd8ff' },
      { x: -15, z: -15, r: 1.3, power: 16.5, color: '#4fd8ff' },
      { x: 15, z: -15, r: 1.3, power: 16.5, color: '#ffc857' },
      { x: -15, z: 15, r: 1.3, power: 16.5, color: '#ffc857' }
    ];
    addPads(B, pads, '#5d6d82');
    return {
      id: 'arena', name: '아레나', sub: 'ARENA', tag: '대칭형 · 중앙 고지 · 확장 72m', biome: '스타디움',
      desc: '72m 스타디움. 양쪽 블루·레드 관중석 사이로 13m 챔피언십 무대와 중앙 타워, 네 모퉁이 조명탑이 자리한다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half, 4.2, 9.5),
      /* v22.0 — crisp daytime arena: deeper azure sky, stronger key sun, thin clear haze for punchy contrast */
      sky: { top: '#3f97f5', horizon: '#e6f3ff', stars: 0, clouds: 1.0, sun: [0.5, 0.86], sunCol: '#fff4d8', sunPow: 1.7 },
      fog: { color: '#dcebfc', density: 0.0007 }, light: [0.55, 0.85, 0.35],
      mini: { floor: '#7f96b8', wall: '#465d85', pad: '#4fd8ff', accent: '#ff4d5c' }
    };
  }

  /* ============================== 2. CROSSROADS (104×104 대형 교차로) ============================== */
  function buildCrossroads() {
    var B = [], half = 52, H = 11;
    var BLUE = '#2f8bff', RED = '#ff4655', YEL = '#ffd34d', WHT = '#ffffff';
    var ROAD = '#3f4858', ROAD2 = '#353d4c', LINE = '#f2f5f9', WALK = '#cfd9e4', PLZ = '#dfe9f3';
    var BLACK = '#1d2532', BLACK2 = '#2a3446', GOLD = '#ffd34d', GLASS = '#7fc4ff';
    shell(B, half, H, { floor: WALK, floorTile: 7, floorUv: 0.25, wall: '#48556a', wallTile: 12, cap: '#2b3648', wallUv: 0.35 });
    // city block windows on boundary walls
    for (var w = -44; w <= 44; w += 8) {
      [-1, 1].forEach(function (s) {
        bx(B, w, s * (half - 1.05), 5.2, 0.22, 2.2, s < 0 ? GLASS : '#ffd9a0', 6, 3.2, 0.5, 1);
        bx(B, w, s * (half - 1.05), 5.2, 0.22, 2.2, '#ffe9c2', 6, 6.6, 0.5, 1);
        bx(B, s * (half - 1.05), w, 0.22, 5.2, 2.2, '#bfe4ff', 6, 3.2, 0.5, 1);
      });
    }
    // cross roads: two 16-wide asphalt avenues + edge lines + dashed center lines
    bx(B, 0, 0, 104, 17, 0.05, ROAD, 11, 0, 0.3);
    bx(B, 0, 0, 17, 104, 0.05, ROAD, 11, 0.05, 0.3);
    bx(B, 0, 0, 13, 13, 0.06, ROAD2, 11, 0, 0.3);
    for (var d = -46; d <= 46; d += 8) {
      if (Math.abs(d) < 7) continue;
      bx(B, d, 0, 4.2, 0.35, 0.06, YEL, 6, 0.11, 0.5, 1);
      bx(B, 0, d, 0.35, 4.2, 0.06, YEL, 6, 0.11, 0.5, 1);
      bx(B, d, -8.9, 4.0, 0.35, 0.06, LINE, 4, 0.06, 0.5);
      bx(B, d, 8.9, 4.0, 0.35, 0.06, LINE, 4, 0.06, 0.5);
      bx(B, -8.9, d, 0.35, 4.0, 0.06, LINE, 4, 0.06, 0.5);
      bx(B, 8.9, d, 0.35, 4.0, 0.06, LINE, 4, 0.06, 0.5);
    }
    // crosswalks at each corner of intersection
    for (var cw = 0; cw < 5; cw++) {
      [-11.5, 11.5].forEach(function (o) {
        bx(B, o, -9.6 + cw * 0.01, 0.9, 5.2, 0.05, LINE, 4, 0.06 + cw * 0.001, 0.5);
        bx(B, -9.6 + cw * 0.01, o, 5.2, 0.9, 0.05, LINE, 4, 0.06, 0.5);
      });
    }
    // 4 corner plazas with grass + trees + benches
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var px = sx * 31, pz = sz * 31;
        bx(B, px, pz, 26, 26, 0.04, PLZ, 12, 0, 0.35);
        bx(B, px, pz, 12, 12, 0.08, '#4fae5c', 11, 0.02, 0.3);
        treePine(B, px - 5, pz - 5, 1.2, '#2f7d4f');
        treePine(B, px + 5, pz + 5, 1.15, '#37915a');
        treePine(B, px - 5, pz + 5, 1.0, '#2f7d4f');
        // bench
        bx(B, px + 5, pz - 5, 3.4, 0.8, 0.55, '#a9743e', 2, 0, 0.7);
        // billboard frame facing intersection
        bx(B, px - sx * 9.5, pz, 0.45, 7.4, 5.2, BLACK2, 1, 2.2, 0.5);
        bx(B, px - sx * 9.2, pz, 0.2, 6.4, 3.4, sz > 0 ? RED : BLUE, 6, 3.0, 0.5, 1);
        // corner high ground (platform y 2.2) with stairs from inner side
        bx(B, px + sx * 3.5, pz + sz * 3.5, 8, 8, 2.2, BLACK2, 12, 0, 0.5);
        bx(B, px + sx * 3.5, pz + sz * 3.5, 8.2, 8.2, 0.22, GOLD, 6, 2.2, 0.5, 1);
        steps(B, px + sx * 3.5 - sx * 5.4, pz + sz * 3.5, 3.2, 5, 0.42, 0.9, sx > 0 ? '-x' : 'x', '#8d9bb0', 1);
        // traffic light
        bx(B, sx * 10.4, sz * 10.4, 0.35, 0.35, 4.2, '#5b6b80', 1, 0, 0.6);
        bx(B, sx * 10.4, sz * 10.4, 0.9, 0.9, 0.9, '#26303f', 0, 4.2, 0.5);
        bx(B, sx * 10.4, sz * 10.4, 0.5, 0.5, 0.4, sz > 0 ? '#ff5a4d' : '#3ee07a', 6, 4.3, 0.5, 1);
      });
    });
    // parked cars (simple boxes) — v13.0: collision footprint follows the car orientation (z-cars were 90° off)
    [[-26, 5.5, BLUE], [-34, -5.5, YEL], [28, -5.5, RED], [38, 5.5, WHT], [5.5, 28, '#2fbf71'], [-5.5, -34, '#9c5bff']].forEach(function (c) {
      var alongX = Math.abs(c[0]) > Math.abs(c[1]);
      var cw = alongX ? 4.6 : 2.4, cd = alongX ? 2.4 : 4.6;
      bx(B, c[0], c[1], cw, cd, 1.3, c[2], 4, 0.3, 0.6);
      bx(B, c[0], c[1], alongX ? 2.4 : 2.2, alongX ? 2.2 : 2.4, 0.75, '#1e2836', 4, 1.6, 0.6);
      bx(B, c[0] - (alongX ? 0.9 : 0), c[1] - (alongX ? 0 : 0.9), alongX ? 0.5 : 2.4, alongX ? 2.4 : 0.5, 0.5, '#1e2836', 10, 0.35, 0.6);
      bx(B, c[0] + (alongX ? 0.9 : 0), c[1] + (alongX ? 0 : 0.9), alongX ? 0.5 : 2.4, alongX ? 2.4 : 0.5, 0.5, '#1e2836', 10, 0.35, 0.6);
    });
    // ===== CENTRAL BLACK CASTLE TOWER (signature) =====
    // 4 corner black pillars + gold capitals + arch beams
    [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(function (p) {
      bx(B, p[0], p[1], 2.6, 2.6, 9.6, BLACK, 0, 0, 0.5);
      bx(B, p[0], p[1], 3.1, 3.1, 0.4, GOLD, 6, 9.6, 0.5, 1);
      bx(B, p[0], p[1], 2.9, 2.9, 0.5, BLACK2, 12, 0.0, 0.5);
      bx(B, p[0], p[1], 1.1, 1.1, 3.8, BLACK2, 1, 0.5, 0.5);
    });
    // arch beams connecting pillars (top ring at y 9.7)
    bx(B, 0, -6, 12.0, 1.5, 0.7, BLACK, 0, 9.8, 0.5);
    bx(B, 0, 6, 12.0, 1.5, 0.7, BLACK, 0, 9.8, 0.5);
    bx(B, -6, 0, 1.5, 12.0, 0.7, BLACK, 0, 9.8, 0.5);
    bx(B, 6, 0, 1.5, 12.0, 0.7, BLACK, 0, 9.8, 0.5);
    bx(B, 0, -6, 12.6, 0.35, 0.28, GOLD, 6, 10.5, 0.5, 1);
    bx(B, 0, 6, 12.6, 0.35, 0.28, GOLD, 6, 10.5, 0.5, 1);
    bx(B, -6, 0, 0.35, 12.6, 0.28, GOLD, 6, 10.5, 0.5, 1);
    bx(B, 6, 0, 0.35, 12.6, 0.28, GOLD, 6, 10.5, 0.5, 1);
    // central keep tower (rises above)
    bx(B, 0, 0, 4.2, 4.2, 4.0, BLACK2, 0, 0, 0.5);
    bx(B, 0, 0, 3.6, 3.6, 3.6, BLACK, 0, 4.0, 0.5);
    bx(B, 0, 0, 3.8, 3.8, 0.34, BLUE, 6, 5.2, 0.5, 1);
    bx(B, 0, 0, 3.8, 3.8, 0.34, RED, 6, 6.6, 0.5, 1);
    bx(B, 0, 0, 2.8, 2.8, 3.6, BLACK2, 0, 7.6, 0.5);
    bx(B, 0, 0, 3.4, 3.4, 0.5, GOLD, 6, 11.2, 0.5, 1);
    // crown spikes
    [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2], [0, -1.5], [0, 1.5]].forEach(function (p) {
      bx(B, p[0], p[1], 0.5, 0.5, 1.1, GOLD, 6, 11.7, 0.5, 1);
    });
    bx(B, 0, 0, 1.0, 1.0, 1.6, '#fff3b0', 6, 11.7, 0.5, 1);
    // 4 low cover blocks around the plaza
    [[-12, 0], [12, 0], [0, -12], [0, 12]].forEach(function (p) {
      bx(B, p[0], p[1], 4.2, 1.4, 1.5, '#c8d4e2', 12, 0, 0.5);
      bx(B, p[0], p[1], 4.3, 1.5, 0.14, GOLD, 6, 1.5, 0.5, 1);
    });
    // jump pads at the 4 avenue entries
    var pads = [
      { x: 18, z: 0, r: 1.4, power: 18.5, color: '#4fd8ff' },
      { x: -18, z: 0, r: 1.4, power: 18.5, color: '#4fd8ff' },
      { x: 0, z: 18, r: 1.4, power: 18.5, color: '#ffc857' },
      { x: 0, z: -18, r: 1.4, power: 18.5, color: '#ffc857' }
    ];
    addPads(B, pads, '#2b3446');
    return {
      id: 'crossroads', name: '크로스로드', sub: 'CROSSROADS', tag: '대형 104m · 사통팔달 교차로', biome: '교차로',
      desc: '104m 메가 교차로. 중앙 검은 4기둥 성탑과 네 모퉁이 고지대·차량·광고판이 사선 거리를 만든다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3a93ff', horizon: '#eef7ff', stars: 0, clouds: 1.0, sun: [0.46, 0.88], sunCol: '#ffffff', sunPow: 1.3 },
      fog: { color: '#eaf4ff', density: 0.0008 }, light: [0.44, 0.9, 0.16],
      mini: { floor: '#dfe7f0', wall: '#2f8bff', pad: '#4fd8ff', accent: '#ff4655' }
    };
  }

  /* ============================== 3. STARSHIP (우주선) ============================== */
  function buildStarship() {
    var B = [], half = 38, H = 9;
    var HULL = '#e9f1fb', CY = '#39e6ff', MG = '#b26bff', DARK = '#1b2a44';
    shell(B, half, H, { floor: HULL, floorTile: 8, floorUv: 0.4, wall: '#e4edfa', wallTile: 8, cap: '#2a3b5c', trim: CY, wallUv: 0.5 });
    // corridor glow strips (cross)
    bx(B, 0, 0, 76, 3.0, 0.05, '#cfe8f7', 14, 0, 0.35);
    bx(B, 0, 0, 3.0, 76, 0.05, '#cfe8f7', 14, 0.01, 0.35);
    [-1, 1].forEach(function (s) {
      bx(B, 0, s * 1.5, 76, 0.22, 0.07, CY, 6, 0.06, 0.5, 1);
      bx(B, s * 1.5, 0, 0.22, 76, 0.07, CY, 6, 0.06, 0.5, 1);
    });
    // central reactor core
    bx(B, 0, 0, 12, 12, 0.5, '#cfdff2', 14, 0, 0.4);
    ringOf(B, 0, 0, 4.6, 8, 1.5, 3.6, '#b9cdea', 8, CY);
    bx(B, 0, 0, 3.6, 3.6, 6.2, '#dbe8f8', 8, 0.5, 0.5);
    bx(B, 0, 0, 4.1, 4.1, 0.5, CY, 6, 1.6, 0.5, 1);
    bx(B, 0, 0, 4.1, 4.1, 0.5, MG, 6, 3.4, 0.5, 1);
    bx(B, 0, 0, 4.1, 4.1, 0.5, CY, 6, 5.1, 0.5, 1);
    bx(B, 0, 0, 2.2, 2.2, 1.4, '#ffffff', 6, 6.7, 0.5, 1);
    // overhead bridge catwalk crossing along X at y=3.8 + support masts
    bx(B, 0, -15.5, 56, 3.0, 0.3, '#b7cfe8', 1, 3.8, 0.5);
    bx(B, 0, 15.5, 56, 3.0, 0.3, '#b7cfe8', 1, 3.8, 0.5);
    [-26, 0, 26].forEach(function (x) {
      [-15.5, 15.5].forEach(function (z) {
        bx(B, x, z, 1.2, 1.2, 3.8, '#8fa6c6', 8, 0, 0.5);
      });
    });
    [-15.5, 15.5].forEach(function (z) {
      bx(B, 0, z, 56, 0.2, 0.22, CY, 6, 4.3, 0.5, 1);
      steps(B, -29, z, 2.6, 7, 0.55, 0.9, 'x', '#9fb8d8', 8);
    });
    // engine pods (left / right) — glowing thrusters at corners
    [-1, 1].forEach(function (s) {
      bx(B, s * 30, -27, 6, 12, 4.6, '#c7d9ef', 8, 0, 0.5);
      bx(B, s * 30, 27, 6, 12, 4.6, '#c7d9ef', 8, 0, 0.5);
      bx(B, s * 30, -21.5, 4.4, 1.0, 0.9, '#ff9a3e', 6, 2.0, 0.5, 1);
      bx(B, s * 30, 21.5, 4.4, 1.0, 0.9, CY, 6, 2.0, 0.5, 1);
      // consoles
      bx(B, s * 16, s * 8, 2.4, 1.3, 1.5, '#9db6d6', 8, 0, 0.6);
      bx(B, s * 16, s * 8, 2.0, 0.2, 0.6, s > 0 ? MG : CY, 6, 1.2, 0.5, 1);
    });
    // cryo pods / alien crates
    [[-12, -26], [12, -26], [-12, 26], [12, 26]].forEach(function (p) {
      bx(B, p[0], p[1], 2.2, 3.4, 2.4, '#bfe0f2', 8, 0, 0.6);
      bx(B, p[0], p[1], 1.4, 2.6, 0.2, CY, 6, 2.4, 0.5, 1);
    });
    // viewport windows on walls
    for (var w = -30; w <= 30; w += 12) {
      [-1, 1].forEach(function (s) {
        bx(B, w, s * (half - 1.06), 7.0, 0.22, 2.8, s < 0 ? '#16305e' : '#1b3a6b', 4, 4.0, 0.5);
        bx(B, w, s * (half - 1.2), 7.0, 0.1, 0.16, CY, 6, 3.7, 0.5, 1);
        bx(B, s * (half - 1.06), w, 0.22, 7.0, 2.8, '#173263', 4, 4.0, 0.5);
      });
    }
    var pads = [
      { x: 14, z: 14, r: 1.3, power: 16.5, color: CY },
      { x: -14, z: -14, r: 1.3, power: 16.5, color: CY },
      { x: 14, z: -14, r: 1.3, power: 16.5, color: MG },
      { x: -14, z: 14, r: 1.3, power: 16.5, color: MG }
    ];
    addPads(B, pads, '#33486b');
    return {
      id: 'starship', name: '우주선', sub: 'STARSHIP', tag: '근접전 · 에너지 코어 · 76m', biome: '우주선',
      desc: '심우주를 떠도는 거대 우주선. 중앙 청록 반응로 코어와 상공 캣워크, 양현 엔진 포드가 빛난다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#040a24', horizon: '#2446c8', stars: 1.0, clouds: 0, sun: [0.68, 0.5], sunCol: '#8f9bff', sunPow: 2.3 },
      fog: { color: '#13245a', density: 0.0016 }, light: [-0.3, 0.9, 0.25],
      mini: { floor: '#c9d9ee', wall: '#39e6ff', pad: '#39e6ff', accent: '#b26bff' }
    };
  }

  /* ============================== 4. WAREHOUSE (창고) ============================== */
  function buildWarehouse() {
    var B = [], half = 36, H = 9;
    var RED = '#ff5a4d', BLU = '#3f8bff', OCH = '#ffc93c', TEA = '#2ec9b5', WOOD = '#dd9b54', STEEL = '#5c7391';
    shell(B, half, H, { floor: '#e3cda4', floorTile: 2, floorUv: 0.3, wall: '#d8c39a', wallTile: 3, cap: '#8f7a55', wallUv: 0.4 });
    // ceiling trusses
    [-20, -7, 7, 20].forEach(function (z) {
      bx(B, 0, z, 68, 0.9, 0.5, '#8f7a55', 1, 8.4, 0.5);
      bx(B, 0, z, 12, 0.3, 0.3, '#fff6d8', 6, 8.3, 0.5, 1);
    });
    [-22, 22].forEach(function (x) { bx(B, x, 0, 0.9, 66, 0.4, '#8f7a55', 1, 8.9, 0.5); });
    // tall steel racking shelves along both sides (3 levels, long) — v13.0 flush to the wall (no 1.2m dead-end gap behind the racks)
    [-1, 1].forEach(function (sx) {
      [-24, 24].forEach(function (rz) {
        for (var lvl = 0; lvl < 3; lvl++) {
          bx(B, sx * 32.0, rz, 6.2, 30, 0.32, '#ff9b3d', 1, 0.3 + lvl * 2.3, 0.6);
        }
        [-15, -5, 5, 15].forEach(function (oz) {
          bx(B, sx * 32.0, rz + oz, 6.4, 0.45, 6.9, STEEL, 1, 0, 0.6);
        });
        // boxes on shelves
        for (var k = 0; k < 3; k++) {
          for (var j = 0; j < 4; j++) {
            crate(B, sx * 31.3, rz - 11 + j * 7.4 + (k % 2) * 1.4, 1.9, 0.62 + k * 2.3, [WOOD, '#c9894a', '#e8b06a'][j % 3]);
          }
        }
      });
    });
    // colorful container stacks in the floor
    container(B, -11, -9, 9, 'z', 2.9, RED); container(B, -11, -9, 9, 'z', 0.4, OCH);
    container(B, -9.6, -3.5, 7, 'x', 2.7, BLU);
    container(B, 11, 9, 9, 'z', 2.9, TEA); bx(B, 11, 9, 3.0, 9.2, 2.7, OCH, 3, 2.9, 0.5);
    container(B, 9.6, 3.5, 7, 'x', 2.7, RED);
    container(B, -15, 12, 8, 'x', 2.8, TEA); container(B, 15, -12, 8, 'x', 2.8, BLU);
    container(B, -22, 4, 6, 'z', 2.8, OCH); container(B, 22, -4, 6, 'z', 2.8, RED);
    // hanging crane rail + trolley + hook (center back)
    bx(B, 0, -17.5, 46, 0.7, 0.7, STEEL, 1, 8.0, 0.5);
    bx(B, 4, -17.5, 3.0, 2.2, 1.4, OCH, 1, 7.3, 0.5);
    bx(B, 4, -17.5, 0.22, 0.22, 2.4, '#3a4658', 1, 5.0, 0.6);
    bx(B, 4, -17.5, 1.8, 1.8, 1.5, '#b7c6d8', 1, 3.5, 0.6);
    // forklift (boxes)
    bx(B, 17, 14, 2.0, 3.2, 1.6, OCH, 1, 0, 0.6); bx(B, 17, 14, 0.4, 3.8, 3.4, '#3a4658', 1, 0, 0.6);
    bx(B, 17, 15.5, 2.4, 0.9, 2.4, '#ffd34d', 4, 1.6, 0.5); bx(B, 17, 14, 1.6, 1.6, 0.9, '#2a3446', 4, 1.6, 0.6);
    // central low cover crates
    [[-3.5, 5.5], [3.5, -5.5], [-3.5, -5.5], [3.5, 5.5]].forEach(function (p, idx) {
      crate(B, p[0], p[1], 1.9, 0, [WOOD, '#c9894a', '#e8b06a', WOOD][idx]);
      if (idx < 2) crate(B, p[0], p[1], 1.5, 1.9, '#c9894a');
    });
    var pads = [
      { x: 16, z: 4, r: 1.3, power: 16.5, color: '#ffc857' },
      { x: -16, z: -4, r: 1.3, power: 16.5, color: '#ffc857' },
      { x: 0, z: 19, r: 1.3, power: 16.0, color: '#4fd8ff' },
      { x: 0, z: -19, r: 1.3, power: 16.0, color: '#4fd8ff' }
    ];
    addPads(B, pads, '#6b5a44');
    return {
      id: 'warehouse', name: '창고', sub: 'WAREHOUSE', tag: '장거리 · 엄폐물 · 72m', biome: '창고',
      desc: '72m 대형 창고. 양쪽 3단 철제 랙과 알록달록 컨테이너 더미, 천장 크레인 후크가 사선을 가른다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3f9bff', horizon: '#eaf4ff', stars: 0.0, clouds: 1.0, sun: [0.7, 0.58], sunCol: '#ffffff', sunPow: 1.25 },
      fog: { color: '#e8f0f8', density: 0.0012 }, light: [0.4, 0.85, 0.3],
      mini: { floor: '#dfe6ee', wall: '#ffc93c', pad: '#ffc857', accent: '#ff8a5c' }
    };
  }

  /* ============================== 5. ROOFTOP (도심 옥상) ============================== */
  function buildRooftop() {
    var B = [], half = 38, H = 8;
    var CY = '#3cf2ff', MG = '#ff5ac8', DECK = '#7e8cab', DECK2 = '#6c7a99', WALL = '#59688c', WALLC = '#3f4c6b';
    shell(B, half, H, { floor: DECK, floorTile: 9, floorUv: 0.35, wall: WALL, wallTile: 12, cap: WALLC, wallUv: 0.42 });
    // roof paths + neon lines
    [-1, 1].forEach(function (s) {
      bx(B, s * 16, 0, 6.5, 66, 0.04, DECK2, 9, 0, 0.4);
      bx(B, s * 13.6, 0, 0.22, 66, 0.07, CY, 6, 0.05, 0.5, 1);
      bx(B, s * 18.4, 0, 0.22, 66, 0.07, MG, 6, 0.05, 0.5, 1);
    });
    // skyline towers OUTSIDE the roof (unreachable, big silhouette)
    var sky = [[-46, -40, 16, 18, 26], [46, -42, 18, 18, 34], [-48, 42, 20, 20, 22], [47, 44, 16, 18, 40], [0, -58, 26, 16, 30], [0, 58, 28, 16, 24], [-58, 0, 16, 26, 36], [58, 0, 16, 26, 28]];
    sky.forEach(function (t, i) {
      bx(B, t[0], t[1], t[2], t[3], t[4], i % 2 ? '#2d3a5c' : '#35446c', 12, -2, 0.25);
      for (var wy = 4; wy < t[4] - 3; wy += 5) {
        bx(B, t[0], t[1] - t[3] / 2 - 0.2, t[2] * 0.6, 0.2, 0.8, i % 2 ? '#ffe9a0' : '#bfe4ff', 6, wy, 0.5, 1);
      }
    });
    // water tower (signature, corner)
    [[-28, -26], [-28, -26]].forEach(function () {});
    [[-30, -27], [30, -27], [-30, 27], [30, 27]].forEach(function (p, i) {
      if (i !== 0) return;
      bx(B, p[0], p[1], 0.7, 0.7, 5.2, '#4a3a30', 1, 0, 0.6); bx(B, p[0] + 3, p[1], 0.7, 0.7, 5.2, '#4a3a30', 1, 0, 0.6);
      bx(B, p[0], p[1] + 3, 0.7, 0.7, 5.2, '#4a3a30', 1, 0, 0.6); bx(B, p[0] + 3, p[1] + 3, 0.7, 0.7, 5.2, '#4a3a30', 1, 0, 0.6);
      bx(B, p[0] + 1.5, p[1] + 1.5, 5.0, 5.0, 3.8, '#9c6f4a', 2, 5.2, 0.5);
      bx(B, p[0] + 1.5, p[1] + 1.5, 5.3, 5.3, 0.4, '#6b4a2a', 2, 9.0, 0.5);
      bx(B, p[0] + 1.5, p[1] + 1.5, 3.6, 3.6, 1.2, '#7a5636', 2, 9.4, 0.5);
      bx(B, p[0] + 1.5, p[1] + 1.5, 1.2, 1.2, 0.9, '#5a3f26', 2, 10.6, 0.5);
    });
    // helipad center (H marking)
    bx(B, 0, 0, 17, 17, 0.06, '#3f4d6e', 9, 0, 0.4);
    bx(B, 0, 0, 16.4, 0.7, 0.07, '#ffd34d', 6, 0.07, 0.5, 1);
    bx(B, 0, 7.85, 16.4, 0.7, 0.07, '#ffd34d', 6, 0.07, 0.5, 1);
    bx(B, 0, -7.85, 16.4, 0.7, 0.07, '#ffd34d', 6, 0.07, 0.5, 1);
    bx(B, -7.85, 0, 0.7, 16.4, 0.07, '#ffd34d', 6, 0.07, 0.5, 1);
    bx(B, 7.85, 0, 0.7, 16.4, 0.07, '#ffd34d', 6, 0.07, 0.5, 1);
    // H
    bx(B, -2.4, 0, 1.2, 9.0, 0.08, '#ffffff', 6, 0.08, 0.5, 1);
    bx(B, 2.4, 0, 1.2, 9.0, 0.08, '#ffffff', 6, 0.08, 0.5, 1);
    bx(B, 0, 0, 6.0, 1.2, 0.08, '#ffffff', 6, 0.08, 0.5, 1);
    // giant neon billboards (two sides)
    bx(B, 0, -35.2, 26, 0.6, 6.6, '#1a1430', 1, 2.5, 0.5);
    bx(B, 0, -34.8, 24, 0.3, 4.8, MG, 6, 3.4, 0.5, 1);
    bx(B, -8, -34.6, 6, 0.2, 1.6, '#ffffff', 6, 5.4, 0.5, 1); bx(B, 4, -34.6, 9, 0.2, 1.0, CY, 6, 4.0, 0.5, 1);
    bx(B, 50.2 - 50 + 0, 0, 0, 0, 0, WALL, 0, 0, 0.5);
    bx(B, -34.8, 9, 0.3, 20, 4.0, CY, 6, 3.0, 0.5, 1); bx(B, -35.2, 9, 0.6, 22, 5.6, '#1a1430', 1, 2.5, 0.5);
    // AC units, vents, skylight boxes, crates
    [[-12, -18], [12, -18], [-12, 18], [12, 18]].forEach(function (p, i) {
      bx(B, p[0], p[1], 4.2, 3.2, 2.0, '#9aa8c4', 9, 0, 0.55);
      bx(B, p[0], p[1], 2.6, 2.2, 0.2, '#5d6f8e', 10, 2.0, 0.7);
      bx(B, p[0] + 2.1, p[1], 0.4, 2.4, 0.5, i % 2 ? CY : MG, 6, 2.2, 0.5, 1);
    });
    // tall sign tower (north-east)
    bx(B, 30, 27, 1.4, 1.4, 10, '#39476a', 1, 0, 0.5);
    bx(B, 30, 27, 5.2, 0.5, 2.4, MG, 6, 9.0, 0.5, 1);
    bx(B, 30, 27, 3.4, 0.35, 0.8, '#ffffff', 6, 10.2, 0.5, 1);
    // low parapet cover
    [[-20, 0], [20, 0], [0, -22], [0, 22]].forEach(function (p) {
      bx(B, p[0], p[1], 5.0, 1.4, 1.5, '#8b9cbd', 0, 0, 0.55);
      bx(B, p[0], p[1], 5.1, 1.5, 0.14, CY, 6, 1.5, 0.5, 1);
    });
    var pads = [
      { x: 14, z: 14, r: 1.3, power: 17.0, color: CY },
      { x: -14, z: -14, r: 1.3, power: 17.0, color: CY },
      { x: 14, z: -14, r: 1.3, power: 17.0, color: MG },
      { x: -14, z: 14, r: 1.3, power: 17.0, color: MG }
    ];
    addPads(B, pads, '#2c3854');
    return {
      id: 'rooftop', name: '도심 옥상', sub: 'ROOFTOP', tag: '황금빛 노을 · 스카이라인 · 76m', biome: '옥상',
      desc: '노을 지는 76m 고층 빌딩 옥상. 헬리패드 H 표식, 나무 물탱크, 거대 네온 광고판과 도심 스카이라인이 보인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#5b3bb5', horizon: '#ffb066', stars: 0.45, clouds: 0.5, sun: [0.3, 0.58], sunCol: '#ffd27a', sunPow: 1.7 },
      fog: { color: '#d29ac2', density: 0.0018 }, light: [0.42, 0.82, 0.3],
      mini: { floor: '#5d6b8c', wall: '#3cf2ff', pad: '#3cf2ff', accent: '#ff5ac8' }
    };
  }

  /* ============================== 6. DESERT (사막 유적) ============================== */
  function buildDesert() {
    var B = [], half = 38, H = 8;
    var SAND = '#e8cf95', SAND2 = '#d9bb78', STONE = '#d9b06a', STONE2 = '#c49a55', GOLD = '#ffd34d', WATER = '#35c6c9';
    shell(B, half, H, { floor: SAND, floorTile: 11, floorUv: 0.28, wall: STONE, wallTile: 12, cap: STONE2, wallUv: 0.4 });
    // sand dune patches & ripples
    [[-20, 12, 14], [18, -14, 16], [14, 20, 12], [-18, -20, 12]].forEach(function (d) {
      bx(B, d[0], d[1], d[2], d[2] * 0.7, 0.06, SAND2, 11, 0, 0.3);
      bx(B, d[0], d[1] + 1.2, d[2] * 0.8, 0.3, 0.07, '#c9a965', 11, 0.06, 0.4);
    });
    // stepped pyramid center (base 20, 5 tiers)
    for (var i = 0; i < 5; i++) {
      var s = 20 - i * 3.4;
      bx(B, 0, 0, s, s, 1.0, i % 2 ? STONE : STONE2, 12, i * 1.0, 0.45);
      bx(B, 0, 0, s + 0.12, s + 0.12, 0.12, i % 2 ? '#f0d492' : '#b98d4b', 4, i * 1.0 + 1.0, 0.5, 1);
    }
    bx(B, 0, 0, 4.2, 4.2, 1.6, STONE, 12, 5.0, 0.5);
    bx(B, 0, 0, 2.4, 2.4, 1.3, GOLD, 6, 6.6, 0.5, 1);
    // pyramid stairs on 4 faces
    [[-1, 0, 'x'], [1, 0, '-x'], [0, -1, 'z'], [0, 1, '-z']].forEach(function (d) {
      var ox = d[0] * 11.6, oz = d[1] * 11.6;
      for (var k = 0; k < 6; k++) {
        if (d[2] === 'x') bx(B, ox + k * 0.95, oz, 0.95, 3.0, 0.35 + k * 0.78, '#e0bc74', 12, 0, 0.5);
        if (d[2] === '-x') bx(B, ox - k * 0.95, oz, 0.95, 3.0, 0.35 + k * 0.78, '#e0bc74', 12, 0, 0.5);
        if (d[2] === 'z') bx(B, ox, oz + k * 0.95, 3.0, 0.95, 0.35 + k * 0.78, '#e0bc74', 12, 0, 0.5);
        if (d[2] === '-z') bx(B, ox, oz - k * 0.95, 3.0, 0.95, 0.35 + k * 0.78, '#e0bc74', 12, 0, 0.5);
      }
    });
    // oasis pond + palms (corner)
    bx(B, 22, 22, 12, 10, 0.08, WATER, 4, 0.01, 0.35);
    bx(B, 22, 22, 13, 11, 0.1, '#b99a5a', 11, 0, 0.3);
    bx(B, 22, 22, 12, 10, 0.08, WATER, 4, 0.09, 0.35);
    bx(B, 22, 22, 8, 6, 0.03, '#6fe6e1', 4, 0.17, 0.4, 1);
    palmTree(B, 18, 18, 1.3); palmTree(B, 26, 25, 1.2); palmTree(B, 17.5, 25.5, 1.05); palmTree(B, 26.5, 18.5, 1.1);
    // obelisk columns (4 around pyramid corners)
    [[-15, -15], [15, -15], [-15, 15], [15, 15]].forEach(function (p) {
      bx(B, p[0], p[1], 1.4, 1.4, 6.2, STONE, 12, 0, 0.5);
      bx(B, p[0], p[1], 0.9, 0.9, 1.4, GOLD, 6, 6.2, 0.5, 1);
    });
    // ruined sandstone arches + columns
    arch(B, -24, 0, 'z', 9, 5.4, 1.5, STONE2, 12, '#f0d492');
    arch(B, 24, -4, 'x', 9, 5.4, 1.5, STONE2, 12, '#f0d492');
    [[-24, 14], [-24, -14], [23, 14], [23, -16], [-8, 24], [8, 24]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.5, 1.5, 3.8 + (i % 2) * 1.4, i % 2 ? STONE : STONE2, 12, 0, 0.5);
      bx(B, p[0], p[1], 1.9, 1.9, 0.3, '#f0d492', 4, 3.8 + (i % 2) * 1.4, 0.5);
    });
    // fallen blocks cover
    [[-8, -16, 4.6, 1.4], [8, 16, 4.6, 1.4], [-16, 8, 1.4, 4.6], [16, -8, 1.4, 4.6], [-6, 6, 3.2, 1.2], [6, -6, 3.2, 1.2]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.5, STONE2, 12, 0, 0.5);
      bx(B, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.14, '#f0d492', 4, 1.5, 0.5);
    });
    var pads = [
      { x: 12, z: 12, r: 1.3, power: 16.0, color: '#ffc857' }, { x: -12, z: -12, r: 1.3, power: 16.0, color: '#ffc857' },
      { x: 12, z: -12, r: 1.3, power: 16.0, color: '#4fd8ff' }, { x: -12, z: 12, r: 1.3, power: 16.0, color: '#4fd8ff' }
    ];
    addPads(B, pads, '#8a6a3a');
    return {
      id: 'desert', name: '사막 유적', sub: 'DESERT RUINS', tag: '사막 · 계단 피라미드 · 76m', biome: '사막',
      desc: '76m 황금 사막. 5층 계단 피라미드와 오아시스 연못, 오벨리스크·잔해 아치가 사선을 만든다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3f8fe6', horizon: '#ffe2a8', stars: 0, clouds: 0.7, sun: [0.5, 0.74], sunCol: '#fff3cc', sunPow: 2.0 },
      fog: { color: '#f7e2b8', density: 0.0026 }, light: [0.42, 0.86, 0.28],
      mini: { floor: '#e3c88e', wall: '#d9b06a', pad: '#ffc857', accent: '#35c6c9' }
    };
  }

  /* ============================== 7. SNOW (설원 기지) ============================== */
  function buildSnow() {
    var B = [], half = 38, H = 8;
    var SNOW = '#f2f9ff', ICE = '#a9e4ff', ICE2 = '#7fd2f2', PINE = '#2b6b4f', STEEL = '#8fa3bd';
    shell(B, half, H, { floor: SNOW, floorTile: 11, floorUv: 0.26, wall: '#bfe3ff', wallTile: 12, cap: SNOW, trim: '#7fd2f2', wallUv: 0.4 });
    // frozen lake (center-left)
    bx(B, -14, 12, 20, 16, 0.07, ICE2, 4, 0, 0.3);
    bx(B, -14, 12, 18, 14, 0.05, '#c6efff', 4, 0.07, 0.4);
    bx(B, -14, 12, 10, 0.4, 0.04, '#ffffff', 4, 0.12, 0.5);
    bx(B, -17, 10, 0.4, 6, 0.04, '#ffffff', 4, 0.12, 0.5);
    // radar dish tower (signature, back corner)
    bx(B, 26, -26, 5.0, 5.0, 6.5, STEEL, 1, 0, 0.5);
    bx(B, 26, -26, 3.0, 3.0, 2.2, '#e8f3ff', 12, 6.5, 0.5);
    bx(B, 26, -26, 9.0, 9.0, 0.5, '#f7fcff', 0, 8.7, 0.5);
    bx(B, 26, -26, 6.4, 6.4, 0.5, ICE, 6, 9.2, 0.5, 1);
    bx(B, 26, -26, 2.4, 2.4, 2.4, '#ffffff', 6, 9.7, 0.5, 1);
    bx(B, 26, -26, 1.0, 1.0, 1.8, '#ff5a4d', 6, 12.1, 0.5, 1);
    // ice bunkers (low walls, 4)
    [[-12, -18, 8, 1.6], [12, -18, 8, 1.6], [-12, 24, 8, 1.6], [12, 24, 8, 1.6], [-24, 6, 1.6, 8], [24, 6, 1.6, 8]].forEach(function (w) {
      bx(B, w[0], w[1], w[2], w[3], 2.2, ICE, 12, 0, 0.55);
      bx(B, w[0], w[1], w[2] + 0.2, w[3] + 0.2, 0.22, SNOW, 11, 2.2, 0.5);
      bx(B, w[0], w[1], w[2] > w[3] ? w[2] * 0.8 : 0.3, w[2] > w[3] ? 0.3 : w[3] * 0.8, 0.16, '#d6f4ff', 6, 1.2, 0.5, 1);
    });
    // igloo dome (corner, ring + cap) — v13.0 outer ring closed (16 pillars overlap → no stuck gaps)
    ringOf(B, -26, 26, 4.2, 16, 1.95, 1.6, '#eaf6ff', 12, null, 0.2);
    ringOf(B, -26, 26, 2.3, 7, 1.5, 2.9, '#f7fcff', 12, null, 0.4);
    bx(B, -26, 26, 2.6, 2.6, 1.0, '#ffffff', 12, 3.0, 0.5);
    bx(B, -26, 26 + 3.9, 2.2, 0.4, 1.7, '#3a6a8a', 4, 0, 0.5);
    // pine trees with snow caps
    [[-20, -8], [-8, -26], [20, 10], [8, 28], [29, 14], [-30, -14], [16, -10]].forEach(function (p, i) {
      treePine(B, p[0], p[1], 1.15 + (i % 3) * 0.15, PINE, true);
    });
    // snowmen / ice crystal clusters
    [[5, 5], [-5, -5], [8, -22]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.5, 1.5, 1.2, '#ffffff', 11, 0, 0.6);
      bx(B, p[0], p[1], 1.1, 1.1, 1.0, '#f4fbff', 11, 1.2, 0.6);
      bx(B, p[0], p[1], 0.8, 0.8, 0.8, '#ffffff', 11, 2.2, 0.6);
      bx(B, p[0], p[1], 0.28, 0.28, 0.4, '#ff8a3d', 6, 2.4, 0.5, 1);
    });
    // snowy ramps & cover blocks
    [[-4, 12, 5, 1.4], [4, -12, 5, 1.4], [14, 4, 1.4, 5], [-14, -4, 1.4, 5]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.6, '#d9effc', 12, 0, 0.5);
      bx(B, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.2, '#ffffff', 11, 1.6, 0.5);
    });
    var pads = [
      { x: 12, z: 12, r: 1.3, power: 16.5, color: '#4fd8ff' }, { x: -12, z: -12, r: 1.3, power: 16.5, color: '#4fd8ff' },
      { x: 12, z: -12, r: 1.3, power: 16.5, color: '#ffffff' }, { x: -12, z: 12, r: 1.3, power: 16.5, color: '#ffffff' }
    ];
    addPads(B, pads, '#5a7a99');
    return {
      id: 'snow', name: '설원 기지', sub: 'SNOW BASE', tag: '설원 · 레이더 고지 · 76m', biome: '설원',
      desc: '76m 빙설 기지. 거대 레이더 접시탑, 얼음 벙커, 이글루와 꽁꽁 언 호수가 반짝인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3593f5', horizon: '#f2faff', stars: 0, clouds: 1.0, sun: [0.32, 0.82], sunCol: '#ffffff', sunPow: 1.6 },
      fog: { color: '#edf8ff', density: 0.0020 }, light: [0.34, 0.88, 0.28],
      mini: { floor: '#e6f4ff', wall: '#7fd2f2', pad: '#4fd8ff', accent: '#ffffff' }
    };
  }

  /* ============================== 8. LAVA (용암 캐니언) ============================== */
  function buildLava() {
    var B = [], half = 38, H = 10;
    var ROCK = '#2c2333', ROCK2 = '#3a2d43', LAVA = '#ff5a1f', LAVA2 = '#ffb02e', OBS = '#1b1522', GOLD = '#ffb02e';
    shell(B, half, H, { floor: ROCK, floorTile: 12, floorUv: 0.4, wall: '#3d2534', wallTile: 12, cap: '#1d1522', trim: LAVA, wallUv: 0.4 });
    // central lava lake (16×16) with dark crust islands
    bx(B, 0, 0, 18, 18, 0.06, LAVA, 6, 0, 0.4, 1);
    bx(B, 0, 0, 16, 16, 0.05, LAVA2, 6, 0.06, 0.4, 1);
    bx(B, 0, 0, 18, 18, 0.16, '#1d1522', 12, -0.16, 0.4);
    bx(B, 0, 0, 16.6, 16.6, 0.08, LAVA, 6, 0.0, 0.4, 1);
    [[-5, -5, 2.4], [5, -5, 2.0], [-5, 5, 2.2], [5, 5, 2.6], [0, 6.6, 1.8], [0, -6.6, 1.8]].forEach(function (i) {
      bx(B, i[0], i[1], i[2], i[2], 0.3, OBS, 12, 0.08, 0.5);
    });
    // lava channels running out along the 4 axes
    [-1, 1].forEach(function (s) {
      bx(B, 0, s * 24, 4.6, 16, 0.07, LAVA, 6, 0, 0.4, 1);
      bx(B, 0, s * 24, 2.4, 16, 0.05, LAVA2, 6, 0.07, 0.4, 1);
      bx(B, s * 24, 0, 16, 4.6, 0.07, LAVA, 6, 0, 0.4, 1);
      bx(B, s * 24, 0, 16, 2.4, 0.05, LAVA2, 6, 0.07, 0.4, 1);
    });
    // ===== signature: floating obsidian bridge across the lava lake (along X) =====
    bx(B, 0, 0, 26, 3.4, 0.5, OBS, 12, 1.6, 0.5);
    bx(B, 0, 0, 26.2, 3.6, 0.14, GOLD, 6, 2.1, 0.5, 1);
    [-9, -3, 3, 9].forEach(function (x) {
      bx(B, x, -1.8, 0.8, 0.8, 4.2, '#33263b', 1, 0, 0.5);
      bx(B, x, 1.8, 0.8, 0.8, 4.2, '#33263b', 1, 0, 0.5);
      bx(B, x, 0, 0.5, 4.4, 0.9, '#4a3554', 1, 4.2, 0.5);
    });
    // side broken platforms
    bx(B, 0, -10.5, 7.0, 3.4, 0.5, OBS, 12, 1.2, 0.5);
    bx(B, 0, 10.5, 7.0, 3.4, 0.5, OBS, 12, 1.2, 0.5);
    // volcano cone at corner (stacked dark blocks + glowing crater)
    bx(B, -27, -27, 16, 16, 2.0, '#3a2430', 12, 0, 0.4);
    bx(B, -27, -27, 12, 12, 2.0, '#472a38', 12, 2.0, 0.4);
    bx(B, -27, -27, 8, 8, 2.0, '#55303f', 12, 4.0, 0.4);
    bx(B, -27, -27, 4.4, 4.4, 1.4, '#65394a', 12, 6.0, 0.4);
    bx(B, -27, -27, 2.8, 2.8, 0.5, LAVA2, 6, 7.4, 0.5, 1);
    bx(B, -27, -27, 1.2, 1.2, 1.6, LAVA, 6, 7.9, 0.5, 1);
    // lava falls on the back wall
    [-8, 8].forEach(function (x) {
      bx(B, x, -36.1, 2.6, 0.35, 8.2, LAVA, 6, 0.6, 0.5, 1);
      bx(B, x, -36.1, 1.2, 0.3, 8.2, LAVA2, 6, 0.6, 0.5, 1);
    });
    // obsidian pillars + heated rock cover
    [[-16, -14], [16, -14], [-16, 14], [16, 14]].forEach(function (p) {
      bx(B, p[0], p[1], 2.2, 2.2, 5.4, OBS, 1, 0, 0.5);
      bx(B, p[0], p[1], 1.4, 1.4, 0.8, GOLD, 6, 5.4, 0.5, 1);
    });
    [[-14, 0], [14, 0], [0, -22], [0, 22], [-22, -8], [22, 8]].forEach(function (p) {
      bx(B, p[0], p[1], 4.4, 1.4, 1.5, ROCK2, 12, 0, 0.5);
      bx(B, p[0], p[1], 3.6, 0.5, 0.12, LAVA, 6, 1.5, 0.5, 1);
    });
    var pads = [
      { x: 12, z: 12, r: 1.3, power: 17.5, color: GOLD }, { x: -12, z: -12, r: 1.3, power: 17.5, color: GOLD },
      { x: 12, z: -12, r: 1.3, power: 17.5, color: LAVA }, { x: -12, z: 12, r: 1.3, power: 17.5, color: LAVA }
    ];
    addPads(B, pads, '#140f1a');
    return {
      id: 'lava', name: '용암 캐니언', sub: 'LAVA CANYON', tag: '용암 · 중앙 다리 · 76m', biome: '용암',
      desc: '76m 화산 캐니언. 중앙 16m 용암 호수를 가르는 흑요석 부유 다리와 폭포, 화산 분화구가 타오른다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3b0f24', horizon: '#ff7a3c', stars: 0.15, clouds: 0.35, sun: [0.5, 0.46], sunCol: '#ffb066', sunPow: 2.2 },
      fog: { color: '#ff9a6a', density: 0.0022 }, light: [0.42, 0.84, 0.25],
      mini: { floor: '#2c2333', wall: '#ff5a1f', pad: '#ffb02e', accent: '#ff5a1f' }
    };
  }

  /* ============================== 9. PLAYGROUND (놀이터) ============================== */
  function buildPlayground() {
    var B = [], half = 36, H = 7;
    var RED = '#ff5a5a', YEL = '#ffd34d', BLU = '#3f9bff', GRN = '#42c96a', PUR = '#a56bff', WHT = '#ffffff';
    shell(B, half, H, { floor: '#e8f3fb', floorTile: 11, floorUv: 0.3, wall: '#bfe6ff', wallTile: 0, cap: '#5bb8ff', wallUv: 0.45 });
    // 4 colour rubber mat quadrants + white hopscotch
    bx(B, -16, -16, 30, 30, 0.06, '#ff8f8f', 11, 0, 0.3);
    bx(B, 16, -16, 30, 30, 0.06, '#ffe27a', 11, 0.01, 0.3);
    bx(B, -16, 16, 30, 30, 0.06, '#8fc4ff', 11, 0.01, 0.3);
    bx(B, 16, 16, 30, 30, 0.06, '#8be0a4', 11, 0.01, 0.3);
    bx(B, 0, 0, 8, 8, 0.07, '#c9d6e4', 11, 0.02, 0.3);
    for (var hs = 0; hs < 5; hs++) bx(B, -2 + (hs % 2) * 1.4, 12.5 - hs * 2.2, 1.5, 1.5, 0.05, WHT, 4, 0.08, 0.5);
    // ===== signature: giant slide tower =====
    [[-10, -10], [-1, -10], [-10, -1], [-1, -1]].forEach(function (p) {
      bx(B, p[0], p[1], 0.9, 0.9, 5.2, '#e6604d', 1, 0, 0.6);
    });
    bx(B, -5.5, -5.5, 10, 10, 0.5, '#ffd34d', 2, 5.2, 0.5);
    bx(B, -5.5, -5.5, 10.2, 10.2, 0.25, RED, 6, 5.7, 0.5, 1);
    // roof awning
    bx(B, -5.5, -5.5, 11, 11, 0.4, PUR, 3, 7.2, 0.5);
    [[-10, -10], [-1, -10], [-10, -1], [-1, -1]].forEach(function (p) { bx(B, p[0], p[1], 0.7, 0.7, 1.9, '#e6604d', 1, 5.7, 0.6); });
    // slide ramps descending from platform (two slides: yellow + blue)
    for (var sl = 0; sl < 6; sl++) {
      bx(B, -0.8 + sl * 1.15, -9.0, 1.15, 2.4, 0.35, sl % 2 ? YEL : '#ff9d3c', 4, 5.4 - sl * 0.8, 0.5);
      bx(B, -4.0, -0.8 + sl * 1.15, 2.4, 1.15, 0.35, sl % 2 ? BLU : '#5fc3ff', 4, 5.4 - sl * 0.8, 0.5);
    }
    // stairs to platform
    for (var st = 0; st < 8; st++) bx(B, -11.5 - st * 0.8, -5.5, 0.8, 3.0, 0.65 + st * 0.58, '#f2f7fb', 12, 0, 0.5);
    // swing set
    bx(B, 17, -18, 0.7, 0.7, 4.4, '#5b6b80', 1, 0, 0.6); bx(B, 27, -18, 0.7, 0.7, 4.4, '#5b6b80', 1, 0, 0.6);
    bx(B, 22, -18, 11.4, 0.6, 0.5, RED, 1, 4.4, 0.5);
    [19.4, 24.6].forEach(function (x, i) {
      bx(B, x, -18, 0.14, 0.14, 2.6, '#5b6b80', 1, 1.7, 0.7);
      bx(B, x, -18, 1.4, 0.7, 0.25, i ? YEL : BLU, 4, 1.5, 0.5);
    });
    // roundabout (merry-go-round)
    ringOf(B, 20, 16, 3.6, 10, 1.1, 0.5, '#ff8a5c', 4, null, 0.2);
    bx(B, 20, 16, 7.6, 7.6, 0.3, '#ffb347', 4, 0, 0.4);
    bx(B, 20, 16, 1.4, 1.4, 2.4, PUR, 1, 0, 0.6);
    bx(B, 20, 16, 2.2, 2.2, 0.4, YEL, 6, 2.4, 0.5, 1);
    // sandbox (corner)
    [[-26, 24], [-14, 24], [-26, 14], [-14, 14]].forEach(function (p) { bx(B, p[0], p[1], 1.4, 1.4, 0.9, '#c99a62', 2, 0, 0.7); });
    bx(B, -20, 19, 11.4, 11.4, 0.08, '#f2dda4', 11, 0, 0.3);
    bx(B, -22, 21, 2.4, 2.4, 0.6, '#ffd34d', 2, 0.1, 0.7);
    bx(B, -19, 17, 1.6, 1.6, 0.6, '#ff8a5c', 2, 0.1, 0.7);
    // climbing frame + low cover blocks
    [[10, 6], [22, 4], [6, 24], [26, 28], [-22, -22], [4, -24]].forEach(function (p, i) {
      bx(B, p[0], p[1], 2.6, 1.2, 1.2, [RED, YEL, BLU, GRN, PUR, '#ff9d3c'][i], 4, 0, 0.5);
      bx(B, p[0], p[1], 2.7, 1.3, 0.18, WHT, 6, 1.2, 0.5, 1);
    });
    [[-28, 4], [28, -4], [4, -28], [-4, 28]].forEach(function (p) { bx(B, p[0], p[1], 1.2, 1.2, 3.8, '#5b6b80', 1, 0, 0.6); bx(B, p[0], p[1], 2.6, 2.6, 0.4, iColor(p[0]), 6, 3.8, 0.5, 1); });
    function iColor(v) { return v < 0 ? RED : BLU; }
    var pads = [
      { x: 12, z: 12, r: 1.3, power: 16.0, color: RED }, { x: -12, z: -12, r: 1.3, power: 16.0, color: YEL },
      { x: 12, z: -12, r: 1.3, power: 16.0, color: BLU }, { x: -12, z: 12, r: 1.3, power: 16.0, color: GRN }
    ];
    addPads(B, pads, '#9fb8cc');
    return {
      id: 'playground', name: '놀이터', sub: 'PLAYGROUND', tag: '미끄럼틀 · 개방형 · 72m', biome: '놀이터',
      desc: '72m 알록달록 야외 놀이터. 거대 미끄럼틀 타워와 그네·회전목마·모래놀이터가 사방으로 열려 있다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#35a2ff', horizon: '#dff6ff', stars: 0, clouds: 1.0, sun: [0.42, 0.82], sunCol: '#ffffff', sunPow: 1.4 },
      fog: { color: '#e3f6ff', density: 0.0012 }, light: [0.4, 0.88, 0.2],
      mini: { floor: '#bfe0ff', wall: '#ff8a5c', pad: '#ffd34d', accent: '#3f9bff' }
    };
  }

  /* ============================== 10. CASTLE (중세 성곽) ============================== */
  function buildCastle() {
    var B = [], half = 38, H = 10;
    var STONE = '#8b939c', STONE2 = '#767e88', STONE3 = '#9aa2ab', ROOF = '#c0392b', WOOD = '#a9743e', WATER = '#2f7bbf', BANNER = '#ff4655', BANNER2 = '#2f8bff';
    shell(B, half, H, { floor: '#9aa3ad', floorTile: 12, floorUv: 0.35, wall: '#8a929b', wallTile: 12, cap: '#5f6771', wallUv: 0.4 });
    // crenellations along all walls
    for (var c = -34; c <= 34; c += 4.4) {
      [-1, 1].forEach(function (s) {
        bx(B, c, s * (half - 0.9), 2.4, 1.2, 1.2, STONE3, 12, H + 0.45, 0.5);
        bx(B, s * (half - 0.9), c, 1.2, 2.4, 1.2, STONE3, 12, H + 0.45, 0.5);
      });
    }
    // 4 corner round towers with red cone roofs + flag
    [[-30, -30], [30, -30], [-30, 30], [30, 30]].forEach(function (p, i) {
      bx(B, p[0], p[1], 7.0, 7.0, 9.5, STONE2, 12, 0, 0.5);
      bx(B, p[0], p[1], 7.4, 7.4, 0.4, STONE3, 12, 9.5, 0.5);
      bx(B, p[0], p[1], 5.4, 5.4, 2.6, ROOF, 12, 9.9, 0.5);
      bx(B, p[0], p[1], 3.4, 3.4, 2.4, ROOF, 12, 12.5, 0.5);
      bx(B, p[0], p[1], 1.4, 1.4, 1.8, '#8e2a20', 12, 14.9, 0.5);
      bx(B, p[0], p[1], 0.2, 1.6, 1.2, i === 0 || i === 3 ? BANNER2 : BANNER, 6, 16.9, 0.5, 1);
      bx(B, p[0], p[1], 2.2, 2.2, 0.5, '#2b3440', 4, 6.0, 0.5);
    });
    // ===== central keep with gate arch + banners =====
    bx(B, 0, 0, 14, 14, 6.5, STONE2, 12, 0, 0.5);
    bx(B, 0, 0, 14.4, 14.4, 0.45, STONE3, 12, 6.5, 0.5);
    bx(B, 0, 0, 10, 10, 3.0, STONE, 12, 6.95, 0.5);
    bx(B, 0, 0, 7, 7, 2.6, ROOF, 12, 9.95, 0.5);
    bx(B, 0, 0, 2.4, 2.4, 1.4, '#ffd34d', 6, 12.55, 0.5, 1);
    // gate openings (4 sides) — arch posts
    [-1, 1].forEach(function (s) {
      bx(B, s * 2.6, -7.1, 2.0, 0.7, 4.2, STONE3, 12, 0, 0.5);
      bx(B, s * 2.6, 7.1, 2.0, 0.7, 4.2, STONE3, 12, 0, 0.5);
      bx(B, 0, s * 7.1, 3.4, 0.8, 1.2, STONE3, 12, 4.2, 0.5);
      bx(B, -7.1, s * 2.6, 0.7, 2.0, 4.2, STONE3, 12, 0, 0.5);
      bx(B, 7.1, s * 2.6, 0.7, 2.0, 4.2, STONE3, 12, 0, 0.5);
      bx(B, s * 7.1, 0, 0.8, 3.4, 1.2, STONE3, 12, 4.2, 0.5);
    });
    // banners on keep
    [-4.6, 4.6].forEach(function (x) {
      bx(B, x, -7.2, 1.2, 0.15, 3.2, x < 0 ? BANNER2 : BANNER, 6, 2.6, 0.5, 1);
      bx(B, x, 7.2, 1.2, 0.15, 3.2, x < 0 ? BANNER2 : BANNER, 6, 2.6, 0.5, 1);
    });
    // moat ring + drawbridge (wooden planks) along x
    bx(B, 0, -13.5, 22, 3.2, 0.06, WATER, 4, 0.02, 0.4);
    bx(B, 0, 13.5, 22, 3.2, 0.06, WATER, 4, 0.02, 0.4);
    bx(B, -13.5, 0, 3.2, 22, 0.06, WATER, 4, 0.02, 0.4);
    bx(B, 13.5, 0, 3.2, 22, 0.06, WATER, 4, 0.02, 0.4);
    bx(B, 0, -13.5, 9.0, 3.0, 0.45, WOOD, 2, 0.16, 0.6);
    bx(B, 0, 13.5, 9.0, 3.0, 0.45, WOOD, 2, 0.16, 0.6);
    bx(B, -13.5, 0, 3.0, 9.0, 0.45, WOOD, 2, 0.16, 0.6);
    bx(B, 13.5, 0, 3.0, 9.0, 0.45, WOOD, 2, 0.16, 0.6);
    // wall walkways (raised ledges along inner walls, y=4.2) + support columns
    [-1, 1].forEach(function (s) {
      bx(B, 0, s * 34.4, 58, 3.2, 0.4, STONE2, 12, 4.2, 0.5);
      bx(B, s * 34.4, 0, 3.2, 58, 0.4, STONE2, 12, 4.2, 0.5);
      bx(B, 0, s * 32.9, 58, 0.25, 0.4, '#d9dfe6', 12, 4.6, 0.5);
      bx(B, s * 32.9, 0, 0.25, 58, 0.4, '#d9dfe6', 12, 4.6, 0.5);
    });
    // stone columns / fences / crates cover
    [[-16, -18], [16, -18], [-16, 18], [16, 18], [-18, -4], [18, 4], [-4, -18], [4, 18]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.5, 1.5, 3.4 + (i % 2) * 1.2, STONE3, 12, 0, 0.5);
      bx(B, p[0], p[1], 2.0, 2.0, 0.4, i % 2 ? BANNER : BANNER2, 4, 3.4 + (i % 2) * 1.2, 0.5);
    });
    [[-22, 10, 5.2, 1.2], [22, -10, 5.2, 1.2], [-10, 22, 1.2, 5.2], [10, -22, 1.2, 5.2]].forEach(function (w) {
      bx(B, w[0], w[1], w[2], w[3], 1.6, STONE3, 12, 0, 0.55);
      bx(B, w[0], w[1], w[2] + 0.1, w[3] + 0.1, 0.18, '#d9dfe6', 12, 1.6, 0.5);
    });
    [[6, 8], [-6, -8], [8, -6], [-8, 6]].forEach(function (p) { crate(B, p[0], p[1], 1.7, 0, WOOD); });
    var pads = [
      { x: 16, z: 16, r: 1.3, power: 17.0, color: '#ffc857' }, { x: -16, z: -16, r: 1.3, power: 17.0, color: '#ffc857' },
      { x: 16, z: -16, r: 1.3, power: 17.0, color: '#4fd8ff' }, { x: -16, z: 16, r: 1.3, power: 17.0, color: '#4fd8ff' }
    ];
    addPads(B, pads, '#4a5058');
    return {
      id: 'castle', name: '중세 성곽', sub: 'MEDIEVAL CASTLE', tag: '성채 · 중앙 해자 다리 · 76m', biome: '성곽',
      desc: '76m 중세 성채. 해자를 가로지르는 나무 다리, 중앙 성채와 네 모퉁이 붉은 지붕 탑, 성벽 위 보도가 즐비하다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#2e4a6e', horizon: '#9fc4d8', stars: 0, clouds: 0.9, sun: [0.55, 0.72], sunCol: '#fff4e0', sunPow: 1.4 },
      fog: { color: '#c8dbe6', density: 0.0022 }, light: [0.42, 0.86, 0.24],
      mini: { floor: '#9aa3ad', wall: '#c0392b', pad: '#ffc857', accent: '#2f7bbf' }
    };
  }

  /* ============================== 11. STATION (지하철역) ============================== */
  function buildStation() {
    var B = [], half = 38, H = 8;
    var TILE = '#d9dee6', TILE2 = '#c3cbd6', WALL = '#cfd8e3', BLUE = '#1f5fd0', YEL = '#ffd400', TRAIN_R = '#e8563f', TRAIN_B = '#2f7ddc', DARK = '#39445a';
    shell(B, half, H, { floor: TILE, floorTile: 7, floorUv: 0.35, wall: WALL, wallTile: 12, cap: '#7d8ba0', trim: BLUE, wallUv: 0.45 });
    // yellow safety lines & platform (central raised platform 12 wide × 58 long)
    bx(B, 0, 0, 13, 58, 0.2, '#e7ecf2', 12, 0, 0.35);
    bx(B, 0, 0, 13.4, 58.4, 0.08, '#f5f8fb', 7, 0.2, 0.3);
    [-1, 1].forEach(function (s) {
      bx(B, s * 6.2, 0, 0.5, 58, 0.06, YEL, 6, 0.28, 0.5, 1);
      bx(B, s * 15.8, 0, 0.55, 58, 0.06, YEL, 6, 0.03, 0.5, 1);
    });
    // tracks (dark strips under trains) along z on both sides
    [-1, 1].forEach(function (s) {
      bx(B, s * 20.5, 0, 8.2, 70, 0.08, '#3a4150', 10, 0.0, 0.4);
      bx(B, s * 17.2, 0, 0.24, 70, 0.08, '#9aa6b8', 1, 0.08, 0.5);
      bx(B, s * 23.8, 0, 0.24, 70, 0.08, '#9aa6b8', 1, 0.08, 0.5);
    });
    // ===== two parked subway trains (long, with windows + doors) =====
    [-1, 1].forEach(function (s) {
      var col = s < 0 ? TRAIN_R : TRAIN_B;
      for (var car = -1; car <= 1; car++) {
        var cz = car * 22;
        bx(B, s * 20.5, cz, 4.2, 20.5, 3.5, '#f2f5f9', 1, 0.15, 0.55);
        bx(B, s * 20.5, cz, 4.3, 20.6, 0.45, col, 4, 0.35, 0.5);
        bx(B, s * 20.5, cz, 4.3, 20.6, 0.3, col, 4, 2.3, 0.5);
        // windows facing platform
        for (var wn = -2; wn <= 2; wn++) {
          bx(B, s * 18.35, cz + wn * 3.4, 0.14, 2.0, 1.1, '#8fd3ff', 6, 1.55, 0.5, 1);
        }
        // doors
        bx(B, s * 18.3, cz + 8.2, 0.2, 1.5, 2.4, '#cfd9e6', 0, 0.2, 0.6);
        // roof vents + headlight
        bx(B, s * 20.5, cz, 1.8, 6, 0.4, '#b9c5d4', 1, 3.65, 0.6);
        bx(B, s * 20.5, cz - 10.3, 1.2, 0.3, 0.7, '#fff3b0', 6, 1.2, 0.5, 1);
      }
    });
    // overhead beams + hanging signs + light bars
    [-24, -8, 8, 24].forEach(function (z) {
      bx(B, 0, z, 70, 0.8, 0.6, '#95a3b7', 1, 7.4, 0.5);
      bx(B, 0, z, 12, 0.4, 0.3, '#ffffff', 6, 7.0, 0.5, 1);
    });
    [[-8, -22], [8, 22]].forEach(function (p, i) {
      bx(B, p[0], p[1], 0.25, 0.25, 1.6, '#5b6b80', 1, 5.8, 0.6);
      bx(B, p[0], p[1], 7.2, 0.3, 1.3, BLUE, 6, 4.6, 0.5, 1);
      bx(B, p[0], p[1], 5.2, 0.2, 0.5, '#ffffff', 6, 5.0, 0.5, 1);
    });
    // platform pillars row
    [-24, -12, 12, 24].forEach(function (z) {
      [-4.6, 4.6].forEach(function (x) {
        bx(B, x, z, 1.3, 1.3, 6.8, '#e3e9f0', 12, 0, 0.5);
        bx(B, x, z, 1.5, 1.5, 0.35, BLUE, 6, 2.2, 0.5, 1);
        bx(B, x, z, 1.5, 1.5, 0.3, BLUE, 6, 5.6, 0.5, 1);
      });
    });
    // benches + ticket gates at both ends + stairs to mezzanine
    [[-2, 18], [2, -18], [-2, -30], [2, 30]].forEach(function (p) {
      bx(B, p[0], p[1], 3.4, 0.9, 0.55, '#8a6a48', 2, 0.25, 0.6);
    });
    [-1, 1].forEach(function (s) {
      bx(B, 0, s * 33.5, 14, 0.8, 3.2, '#b9c5d4', 1, 0, 0.5);
      [-3.6, -1.2, 1.2, 3.6].forEach(function (x) {
        bx(B, x, s * 33.2, 1.4, 0.6, 1.5, '#4b5a70', 1, 0, 0.6);
        bx(B, x, s * 33.2, 1.0, 0.2, 0.5, '#3ee07a', 6, 1.1, 0.5, 1);
      });
    });
    var pads = [
      { x: 0, z: 14, r: 1.3, power: 16.5, color: '#39e67a' }, { x: 0, z: -14, r: 1.3, power: 16.5, color: '#39e67a' },
      { x: 0, z: 4, r: 1.2, power: 15.5, color: YEL }, { x: 0, z: -4, r: 1.2, power: 15.5, color: YEL }
    ];
    addPads(B, pads, '#7d8ba0');
    return {
      id: 'station', name: '지하철역', sub: 'SUBWAY STATION', tag: '대합실 · 중앙 승강장 · 76m', biome: '지하철',
      desc: '76m 복층 지하철역. 중앙 승강장 양옆으로 빨간·파란 전철 3량씩이 서 있고, 노란 안전선과 천장 조명이 번쩍인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#7fc0ff', horizon: '#eaf6ff', stars: 0, clouds: 1.0, sun: [0.5, 0.8], sunCol: '#ffffff', sunPow: 1.2 },
      fog: { color: '#e8f3ff', density: 0.0011 }, light: [0.4, 0.9, 0.25],
      mini: { floor: '#c3cbd6', wall: '#1f5fd0', pad: '#39e67a', accent: '#ffd400' }
    };
  }

  /* ============================== 12. DOCK (항구 컨테이너) ============================== */
  function buildDock() {
    var B = [], half = 40, H = 8;
    var WATER = '#2aa7c4', WATER2 = '#57cfe0', PIER = '#c99a62', PIER2 = '#b0824c', RED = '#d94a3d', BLU = '#2f6fd6', YEL = '#f2c23a', GRN = '#2eab6b', TEAL = '#1fa8a0', ORG = '#ff8a3c';
    shell(B, half, H, { floor: WATER, floorTile: 7, floorUv: 0.3, wall: '#9fb2c4', wallTile: 1, cap: '#6b7c8f', wallUv: 0.45 });
    // water shimmer lines
    for (var wl = -30; wl <= 30; wl += 10) {
      bx(B, wl, 0, 4.0, 0.3, 0.04, WATER2, 4, 0.02, 0.5, 1);
      bx(B, 0, wl, 0.3, 4.0, 0.04, WATER2, 4, 0.02, 0.5, 1);
    }
    // main wooden pier deck (56×56) + 4 pier arms to edge
    bx(B, 0, 0, 58, 58, 0.3, PIER, 2, 0, 0.4);
    bx(B, 0, 0, 58, 1.2, 0.06, PIER2, 2, 0.3, 0.5);
    bx(B, 0, 0, 1.2, 58, 0.06, PIER2, 2, 0.3, 0.5);
    [-1, 1].forEach(function (s) { bx(B, s * 22, 0, 10, 58, 0.05, PIER2, 2, 0.3, 0.4); bx(B, 0, s * 22, 58, 10, 0.05, PIER2, 2, 0.3, 0.4); });
    bx(B, 0, -32, 14, 16, 0.3, PIER, 2, 0, 0.5); bx(B, 0, 32, 14, 16, 0.3, PIER, 2, 0, 0.5);
    // ===== signature: giant orange gantry crane =====
    [[-12, -2], [-12, 2], [12, -2], [12, 2]].forEach(function (p) { bx(B, p[0], p[1], 1.5, 1.5, 13, ORG, 1, 0, 0.55); });
    bx(B, 0, -2, 28, 1.0, 0.9, ORG, 1, 13, 0.55); bx(B, 0, 2, 28, 1.0, 0.9, ORG, 1, 13, 0.55);
    bx(B, 0, 0, 3.2, 4.6, 1.6, YEL, 1, 13.9, 0.5);
    bx(B, 4, 0, 0.3, 0.3, 5.2, '#3a4658', 1, 8.8, 0.6);
    bx(B, 4, 0, 2.4, 2.4, 1.9, TEAL, 3, 6.9, 0.5);
    // shipping container maze (16+ containers)
    container(B, -19, -16, 11, 'x', 2.9, RED); container(B, -19, -16, 11, 'x', 2.7, BLU);
    container(B, 19, 16, 11, 'x', 2.9, YEL); bx(B, 19, 16, 3.0, 11.2, 2.7, GRN, 3, 2.9, 0.5);
    container(B, -19, 10, 10, 'z', 2.9, TEAL); container(B, 19, -10, 10, 'z', 2.9, ORG);
    container(B, -8, -22, 9, 'x', 2.8, GRN); container(B, 8, 22, 9, 'x', 2.8, RED);
    container(B, -24, 24, 8, 'z', 2.8, BLU); container(B, 24, -24, 8, 'z', 2.8, YEL);
    container(B, -7, 0, 9, 'z', 2.8, ORG); container(B, 7, 0, 9, 'z', 2.8, TEAL);
    container(B, 0, -12, 8, 'x', 2.7, BLU); container(B, 0, 12, 8, 'x', 2.7, YEL);
    // cargo ship docked at south edge (outside pier deck, in water)
    bx(B, 0, -37, 26, 7, 3.4, '#f0f3f7', 1, 0, 0.5);
    bx(B, 0, -37, 26.4, 7.4, 0.5, RED, 4, 3.4, 0.5);
    bx(B, 8, -37, 6, 5, 3.6, '#e2e8ef', 1, 3.4, 0.5);
    bx(B, 8, -37, 3, 3.4, 2.6, '#bfd9f2', 6, 7.0, 0.5, 1);
    container(B, -6, -36.6, 8, 'x', 2.4, BLU); container(B, -6, -36.6, 2.5, 'x', 2.2, ORG);
    container(B, 1, -36.6, 5, 'x', 2.4, GRN);
    // bollards + rope posts + warehouse shed on north pier
    for (var bX = -24; bX <= 24; bX += 8) {
      [[-28.5, 0], [28.5, 0]].forEach(function () {});
      bx(B, bX, 28.6, 0.8, 0.8, 1.1, '#3a4658', 1, 0, 0.6);
      bx(B, bX, -28.6, 0.8, 0.8, 1.1, '#3a4658', 1, 0, 0.6);
    }
    bx(B, -26, 32, 12, 8, 3.6, '#d5dde6', 3, 0, 0.5);
    bx(B, -26, 32, 12.4, 8.4, 0.4, RED, 1, 3.6, 0.5);
    bx(B, 26, -32, 12, 8, 3.6, '#d5dde6', 3, 0, 0.5);
    bx(B, 26, -32, 12.4, 8.4, 0.4, BLU, 1, 3.6, 0.5);
    var pads = [
      { x: 14, z: 12.6, r: 1.3, power: 17.0, color: '#4fd8ff' }, { x: -14, z: -12.6, r: 1.3, power: 17.0, color: '#4fd8ff' },
      { x: 14, z: -14, r: 1.3, power: 17.0, color: '#ffc857' }, { x: -14, z: 14, r: 1.3, power: 17.0, color: '#ffc857' }
    ];
    addPads(B, pads, '#6b4f30');
    return {
      id: 'dock', name: '항구', sub: 'HARBOR', tag: '컨테이너 · 크레인 · 80m', biome: '항구',
      desc: '80m 컨테이너 항구. 13m 높이 주황 갠트리 크레인 아래 4색 컨테이너 미로와 정박한 화물선이 펼쳐진다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#2f9fe8', horizon: '#e8fbff', stars: 0, clouds: 1.0, sun: [0.65, 0.78], sunCol: '#ffffff', sunPow: 1.4 },
      fog: { color: '#dff4ff', density: 0.0012 }, light: [0.45, 0.86, 0.28],
      mini: { floor: '#2aa7c4', wall: '#ff8a3c', pad: '#4fd8ff', accent: '#d94a3d' }
    };
  }

  /* ============================== 13. STADIUM (스타디움) ============================== */
  function buildStadium() {
    var B = [], half = 40, H = 9;
    var GRASS = '#3fa84a', GRASS2 = '#49b455', LINE = '#ffffff', SEAT_B = '#2f6fd6', SEAT_R = '#e04a4a', SEAT_W = '#f2f5f9', DARK = '#2a3342', STEEL = '#8fa3bd';
    shell(B, half, H, { floor: GRASS, floorTile: 11, floorUv: 0.28, wall: '#c9d4e0', wallTile: 12, cap: '#4a5a70', wallUv: 0.4 });
    // mowing stripes
    for (var ms = -34; ms <= 34; ms += 8.5) bx(B, ms, 0, 4.2, 70, 0.03, GRASS2, 11, 0.01, 0.3);
    // pitch lines
    for (var lx = -30; lx <= 30; lx += 3.0) { }
    bx(B, 0, -27, 60, 0.35, 0.05, LINE, 4, 0.04, 0.5, 1); bx(B, 0, 27, 60, 0.35, 0.05, LINE, 4, 0.04, 0.5, 1);
    bx(B, -30, 0, 0.35, 54, 0.05, LINE, 4, 0.04, 0.5, 1); bx(B, 30, 0, 0.35, 54, 0.05, LINE, 4, 0.04, 0.5, 1);
    bx(B, 0, 0, 0.35, 54, 0.05, LINE, 4, 0.04, 0.5, 1);
    ringOf(B, 0, 0, 6.5, 20, 0.5, 0.04, LINE, 6, null, 0.1);
    // penalty boxes
    [-1, 1].forEach(function (s) {
      bx(B, s * 24, 12, 0.3, 24, 0.05, LINE, 4, 0.04, 0.5, 1);
      bx(B, s * 24, -12, 0.3, 24, 0.05, LINE, 4, 0.04, 0.5, 1);
      bx(B, s * 12, 0, 24, 0.3, 0.05, LINE, 4, 0.04, 0.5, 1);
    });
    // goals at ±x
    [-1, 1].forEach(function (s) {
      bx(B, s * 28, -3.6, 1.0, 1.0, 3.4, LINE, 4, 0, 0.6);
      bx(B, s * 28, 3.6, 1.0, 1.0, 3.4, LINE, 4, 0, 0.6);
      bx(B, s * 28, 0, 1.0, 8.2, 0.8, LINE, 4, 3.4, 0.6);
      for (var nn = -3; nn <= 3; nn++) bx(B, s * 30.2, nn * 1.1, 0.14, 0.14, 3.4, '#dfe8f2', 10, 0, 0.7);
      bx(B, s * 32, 0, 0.14, 8.0, 0.16, '#dfe8f2', 10, 3.2, 0.7);
    });
    // ===== bleachers along both long sides (stepped 4 tiers) =====
    [-1, 1].forEach(function (s) {
      for (var t = 0; t < 4; t++) {
        bx(B, 0, s * (31.2 + t * 1.7), 66, 1.7, 1.4 + t * 1.1, t % 2 ? SEAT_B : SEAT_W, 11, 0, 0.5);
        bx(B, 0, s * (31.2 + t * 1.7), 66.2, 0.5, 0.28, t === 3 ? SEAT_R : SEAT_B, 4, 1.4 + t * 1.1 + 0.6, 0.5);
      }
      bx(B, 0, s * 37.6, 67, 0.5, 1.2, STEEL, 1, 6.0, 0.5);
    });
    // floodlight masts (4 corners, tall)
    [[-36, -30], [36, -30], [-36, 30], [36, 30]].forEach(function (p) {
      bx(B, p[0], p[1], 1.4, 1.4, 15, STEEL, 1, 0, 0.5);
      bx(B, p[0], p[1], 4.0, 1.2, 1.2, '#fdf6d8', 6, 15, 0.5, 1);
      bx(B, p[0], p[1], 1.2, 4.0, 1.2, '#fdf6d8', 6, 15, 0.5, 1);
    });
    // scoreboard tower (east end)
    bx(B, 36.2, 0, 1.0, 14, 6.5, DARK, 1, 6.5, 0.5);
    bx(B, 35.4, 0, 0.6, 11, 5.2, '#101826', 1, 7.4, 0.5);
    bx(B, 35.1, -2.6, 0.2, 4.2, 1.6, '#ffd34d', 6, 9.4, 0.5, 1);
    bx(B, 35.1, 2.6, 0.2, 4.2, 1.6, '#39e6ff', 6, 9.4, 0.5, 1);
    // center circle flag + team dugouts + corner flags
    bx(B, 0, 0, 0.25, 0.25, 4.2, STEEL, 1, 0, 0.6);
    bx(B, 0, 0, 0.2, 2.4, 1.3, '#ffd34d', 6, 3.2, 0.5, 1);
    [[-42 + 42, 0]];
    // dugout benches + balls
    [[-14, 28], [14, -28]].forEach(function (p) {
      bx(B, p[0], p[1], 7, 1.4, 0.6, '#e8eef5', 4, 0, 0.6); bx(B, p[0], p[1], 7, 1.5, 0.2, SEAT_B, 4, 0.6, 0.5);
    });
    var pads = [
      { x: 14, z: 14, r: 1.3, power: 17.0, color: '#4fd8ff' }, { x: -14, z: -14, r: 1.3, power: 17.0, color: '#4fd8ff' },
      { x: 14, z: -14, r: 1.3, power: 17.0, color: '#ffffff' }, { x: -14, z: 14, r: 1.3, power: 17.0, color: '#ffffff' }
    ];
    addPads(B, pads, '#2f7a3a');
    return {
      id: 'stadium', name: '스타디움', sub: 'STADIUM', tag: '잔디 구장 · 골대 · 80m', biome: '구장',
      desc: '80m 천연잔디 축구장. 하얀 페인트 라인과 양쪽 골대, 4단 관중석·조명탑·전광판이 경기장을 둘러싼다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#1e8cff', horizon: '#e6f7ff', stars: 0, clouds: 0.8, sun: [0.5, 0.82], sunCol: '#fffae6', sunPow: 1.6 },
      fog: { color: '#e6f7ff', density: 0.0015 }, light: [0.44, 0.88, 0.24],
      mini: { floor: '#3fa84a', wall: '#f2f5f9', pad: '#4fd8ff', accent: '#ffd34d' }
    };
  }

  /* ============================== 14. LIBRARY (도서관) ============================== */
  function buildLibrary() {
    var B = [], half = 36, H = 9;
    var WOODF = '#8b5a2b', WOOD = '#6d4326', WOOD2 = '#4f2f1a', SHELF = '#7a4c2a', CARPET = '#a83232', CREAM = '#f4e8d0', GOLD = '#ffd34d';
    var BOOKS = ['#ff5a4d', '#3f8bff', '#ffc93c', '#2ec9b5', '#b26bff', '#ff8a5c', '#4fd8ff', '#7dd87d'];
    shell(B, half, H, { floor: WOODF, floorTile: 2, floorUv: 0.32, wall: '#e8d8bc', wallTile: 0, cap: WOOD2, wallUv: 0.45 });
    // red carpet runners (cross)
    bx(B, 0, 0, 6.0, 70, 0.05, CARPET, 11, 0, 0.3); bx(B, 0, 0, 70, 6.0, 0.05, CARPET, 11, 0.01, 0.3);
    bx(B, 0, 0, 0.5, 70, 0.04, GOLD, 4, 0.05, 0.5); bx(B, 0, 0, 70, 0.5, 0.04, GOLD, 4, 0.05, 0.5);
    // ===== tall bookshelf walls around the room (with book rows) =====
    [-1, 1].forEach(function (s) {
      for (var p = -28; p <= 28; p += 8) {
        bx(B, p, s * 34.2, 7.0, 1.4, 7.4, SHELF, 2, 0, 0.5);
        for (var row = 0; row < 4; row++) {
          bx(B, p, s * 33.45, 6.0, 0.2, 1.0, BOOKS[(p + row * 3 + 100) % BOOKS.length], 4, 0.9 + row * 1.65, 0.5);
          bx(B, p - 0.9, s * 33.42, 0.9, 0.16, 1.0, BOOKS[(p + row + 3 + 100) % BOOKS.length], 4, 0.9 + row * 1.65, 0.5);
          bx(B, p + 1.4, s * 33.42, 0.9, 0.16, 1.0, BOOKS[(p + row + 5 + 100) % BOOKS.length], 4, 0.9 + row * 1.65, 0.5);
        }
      }
      for (var q = -28; q <= 28; q += 8) {
        bx(B, s * 34.2, q, 1.4, 7.0, 7.4, SHELF, 2, 0, 0.5);
        for (var r2 = 0; r2 < 4; r2++) {
          bx(B, s * 33.45, q, 0.2, 6.0, 1.0, BOOKS[(q + r2 * 2 + 100) % BOOKS.length], 4, 0.9 + r2 * 1.65, 0.5);
          bx(B, s * 33.42, q - 1.2, 0.16, 1.0, 1.0, BOOKS[(q + r2 + 4 + 100) % BOOKS.length], 4, 0.9 + r2 * 1.65, 0.5);
        }
      }
    });
    // central atrium: 4 grand columns + dome skylight
    [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(function (p) {
      bx(B, p[0], p[1], 1.8, 1.8, 8.2, CREAM, 12, 0, 0.5);
      bx(B, p[0], p[1], 2.2, 2.2, 0.5, GOLD, 4, 8.2, 0.5, 1);
      bx(B, p[0], p[1], 2.2, 2.2, 0.4, WOOD, 12, 0, 0.5);
    });
    bx(B, 0, 0, 15, 15, 0.35, '#d8e9f7', 4, 8.9, 0.5);
    bx(B, 0, 0, 10, 10, 0.3, '#bfe4ff', 6, 9.25, 0.5, 1);
    // spiral staircase around center-right column up to balcony (y=3.2)
    for (var st = 0; st < 12; st++) {
      var ang = st * 0.42;
      bx(B, 7 + Math.cos(ang) * 3.4, 7 + Math.sin(ang) * 3.4, 1.8, 0.7, 0.25, WOOD, 2, 0.3 + st * 0.25, 0.6);
    }
    // balcony ring at y=3.2 (inner square walkway) with rail
    [[0, -11.5, 26, 3.0], [0, 11.5, 26, 3.0], [-11.5, 0, 3.0, 23], [11.5, 0, 3.0, 23]].forEach(function (pl) {
      bx(B, pl[0], pl[1], pl[2], pl[3], 0.35, WOOD2, 2, 3.2, 0.5);
      bx(B, pl[0], pl[1], pl[2], pl[3], 0.14, '#c99a62', 2, 3.55, 0.5);
    });
    bx(B, 0, -10.1, 22, 0.2, 1.0, '#ffd34d', 4, 3.55, 0.5); bx(B, 0, 10.1, 22, 0.2, 1.0, '#ffd34d', 4, 3.55, 0.5);
    bx(B, -10.1, 0, 0.2, 22, 1.0, '#ffd34d', 4, 3.55, 0.5); bx(B, 10.1, 0, 0.2, 22, 1.0, '#ffd34d', 4, 3.55, 0.5);
    // bookshelf islands (double-sided rows) between carpet arms
    [[-18, -18], [18, -18], [-18, 18], [18, 18]].forEach(function (p, i) {
      bx(B, p[0], p[1], 8.5, 1.4, 3.2, SHELF, 2, 0, 0.5);
      bx(B, p[0], p[1] - 0.8, 7.6, 0.2, 0.9, BOOKS[i % BOOKS.length], 4, 0.9, 0.5);
      bx(B, p[0], p[1] - 0.8, 7.6, 0.2, 0.9, BOOKS[(i + 3) % BOOKS.length], 4, 2.1, 0.5);
      bx(B, p[0], p[1] + 0.8, 7.6, 0.2, 0.9, BOOKS[(i + 5) % BOOKS.length], 4, 0.9, 0.5);
      bx(B, p[0], p[1] + 0.8, 7.6, 0.2, 0.9, BOOKS[(i + 1) % BOOKS.length], 4, 2.1, 0.5);
    });
    // reading tables + globe + rolling ladders
    [[-15, 0], [15, 0], [0, -19], [0, 19]].forEach(function (p) {
      bx(B, p[0], p[1], 4.6, 2.0, 0.85, '#a9743e', 2, 0, 0.6);
      bx(B, p[0], p[1], 4.8, 2.2, 0.14, '#c99a62', 2, 0.85, 0.5);
      bx(B, p[0] - 1.4, p[1], 0.8, 0.8, 0.7, '#e9f0f8', 4, 0.85, 0.5);
      bx(B, p[0] + 1.2, p[1], 0.8, 0.8, 0.7, ['#ff5a4d', '#3f8bff', '#ffc93c', '#2ec9b5'][0], 4, 0.85, 0.5);
    });
    bx(B, 0, 0, 1.6, 1.6, 1.2, WOOD2, 2, 0, 0.6);
    bx(B, 0, 0, 2.4, 2.4, 2.4, '#3f8bff', 4, 1.2, 0.5);
    bx(B, 0, 0, 2.5, 2.5, 0.3, GOLD, 6, 3.3, 0.5, 1);
    var pads = [
      { x: 14, z: 14, r: 1.3, power: 16.5, color: '#4fd8ff' }, { x: -14, z: -14, r: 1.3, power: 16.5, color: '#4fd8ff' },
      { x: 14, z: -14, r: 1.3, power: 16.5, color: '#ffc857' }, { x: -14, z: 14, r: 1.3, power: 16.5, color: '#ffc857' }
    ];
    addPads(B, pads, '#4f2f1a');
    return {
      id: 'library', name: '도서관', sub: 'LIBRARY', tag: '서가 · 중앙 아트리움 · 72m', biome: '도서관',
      desc: '72m 고대 도서관. 4면 벽을 채운 7m 서가와 중앙 돔 천장, 2층 발코니와 회전계단, 책섬 사이 붉은 카펫이 이어진다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#6b4a2f', horizon: '#f6d9a8', stars: 0, clouds: 0, sun: [0.5, 0.75], sunCol: '#ffe9b8', sunPow: 1.6 },
      fog: { color: '#f1dfc0', density: 0.0024 }, light: [0.42, 0.84, 0.3],
      mini: { floor: '#8b5a2b', wall: '#f4e8d0', pad: '#4fd8ff', accent: '#a83232' }
    };
  }

  /* ============================== 15. FACTORY (공장) ============================== */
  function buildFactory() {
    var B = [], half = 38, H = 9;
    var STEEL = '#6d7a8a', STEEL2 = '#4f5b6b', FLOOR = '#7f8894', HAZ = '#ffe14a', ORG = '#ff8a3c', CY = '#39e6ff', RED = '#e04a4a', SMOKE = '#c8ccd2';
    shell(B, half, H, { floor: FLOOR, floorTile: 1, floorUv: 0.38, wall: '#6d7a8a', wallTile: 3, cap: '#39424e', trim: ORG, wallUv: 0.4 });
    // hazard floor borders around machine bays
    bx(B, 0, -20, 64, 1.2, 0.06, HAZ, 5, 0.02, 0.5); bx(B, 0, 20, 64, 1.2, 0.06, HAZ, 5, 0.02, 0.5);
    bx(B, -20, 0, 1.2, 64, 0.06, HAZ, 5, 0.02, 0.5); bx(B, 20, 0, 1.2, 64, 0.06, HAZ, 5, 0.02, 0.5);
    bx(B, 0, 0, 1.4, 64, 0.06, HAZ, 5, 0.03, 0.5); bx(B, 0, 0, 64, 1.4, 0.06, HAZ, 5, 0.03, 0.5);
    // ===== conveyor belts (long raised lines) with rollers + crates =====
    [-9, 9].forEach(function (z) {
      bx(B, 0, z, 54, 1.8, 0.8, '#2f3742', 10, 0, 0.5);
      bx(B, 0, z, 54, 0.3, 0.12, ORG, 6, 0.8, 0.5, 1);
      for (var rx = -24; rx <= 24; rx += 6) bx(B, rx, z, 0.5, 2.0, 0.9, '#8ea0b5', 1, 0, 0.6);
      for (var cr = -18; cr <= 18; cr += 12) crate(B, cr, z, 1.4, 0.9, '#c9894a');
    });
    [-24, 24].forEach(function (x) {
      bx(B, x, 0, 1.8, 40, 0.8, '#2f3742', 10, 0, 0.5);
      bx(B, x, 0, 0.3, 40, 0.12, ORG, 6, 0.8, 0.5, 1);
    });
    // ===== big machine presses (4) with piston + glowing core =====
    [[-14, -27], [14, 27], [-27, 14], [27, -14]].forEach(function (p, i) {
      bx(B, p[0], p[1], 6.5, 6.5, 4.6, STEEL2, 1, 0, 0.5);
      bx(B, p[0], p[1], 5.6, 5.6, 0.5, STEEL, 1, 4.6, 0.5);
      bx(B, p[0], p[1], 2.6, 2.6, 1.2, '#2b3440', 1, 5.1, 0.5);
      bx(B, p[0], p[1], 1.4, 1.4, 0.35, i % 2 ? CY : ORG, 6, 6.3, 0.5, 1);
      bx(B, p[0], p[1] - 3.33, 3.2, 0.2, 2.2, i % 2 ? ORG : RED, 4, 1.2, 0.5);
      bx(B, p[0], p[1], 1.9, 1.9, 1.8, '#3a4553', 1, 0, 0.6);
    });
    // two tall smokestacks with red/white bands + smoke puffs
    [[-30, -30], [30, 30]].forEach(function (p) {
      bx(B, p[0], p[1], 4.0, 4.0, 4.0, '#c9d2dc', 12, 0, 0.5);
      bx(B, p[0], p[1], 3.4, 3.4, 3.0, RED, 12, 4.0, 0.5);
      bx(B, p[0], p[1], 3.0, 3.0, 3.0, '#f2f5f9', 12, 7.0, 0.5);
      bx(B, p[0], p[1], 2.6, 2.6, 3.0, RED, 12, 10.0, 0.5);
      bx(B, p[0], p[1], 3.2, 3.2, 0.5, '#2b3440', 1, 13.0, 0.5);
      bx(B, p[0] + 0.6, p[1] + 0.4, 2.4, 2.4, 1.6, SMOKE, 11, 13.5, 0.5);
      bx(B, p[0] + 1.6, p[1] + 1.0, 1.8, 1.8, 1.4, '#dfe3e8', 11, 15.1, 0.5);
    });
    // overhead catwalk along x at y=4.6 with yellow rail + stair
    bx(B, 0, 0, 60, 3.0, 0.35, '#8ea0b5', 10, 4.6, 0.5);
    bx(B, 0, -1.6, 60, 0.2, 1.0, HAZ, 5, 4.95, 0.5);
    bx(B, 0, 1.6, 60, 0.2, 1.0, HAZ, 5, 4.95, 0.5);
    [-28, -14, 14, 28].forEach(function (x) { bx(B, x, -1.4, 1.0, 1.0, 4.6, STEEL2, 1, 0, 0.5); bx(B, x, 1.4, 1.0, 1.0, 4.6, STEEL2, 1, 0, 0.5); });
    steps(B, -30, 0, 2.6, 9, 0.52, 0.9, 'x', STEEL2, 1);
    // pipes along walls
    [-1, 1].forEach(function (s) {
      bx(B, 0, s * 36.0, 70, 0.7, 0.7, ORG, 1, 5.2, 0.5);
      bx(B, 0, s * 36.0, 70, 0.5, 0.5, '#9fb0c4', 1, 6.0, 0.5);
      bx(B, s * 36.0, 0, 0.7, 70, 0.7, ORG, 1, 5.2, 0.5);
    });
    // central generator hub
    bx(B, 0, 0, 5.2, 5.2, 3.2, STEEL2, 1, 0, 0.5);
    bx(B, 0, 0, 4.2, 4.2, 1.4, CY, 6, 3.2, 0.5, 1);
    [[-4, 0], [4, 0], [0, -4], [0, 4]].forEach(function (p) { crate(B, p[0], p[1], 1.5, 0, '#8b99aa'); });
    var pads = [
      { x: 15, z: 15, r: 1.3, power: 17.0, color: ORG }, { x: -15, z: -15, r: 1.3, power: 17.0, color: ORG },
      { x: 15, z: -15, r: 1.3, power: 17.0, color: CY }, { x: -15, z: 15, r: 1.3, power: 17.0, color: CY }
    ];
    addPads(B, pads, '#2b3440');
    return {
      id: 'factory', name: '공장', sub: 'FACTORY', tag: '컨베이어 · 캣워크 · 76m', biome: '공장',
      desc: '76m 공업 공장. 주황 컨베이어 벨트와 거대 프레스, 붉은 굴뚝 연기, 4.6m 상공 캣워크가 기계 소리를 낸다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#4a3c2f', horizon: '#e8a34b', stars: 0, clouds: 0.2, sun: [0.6, 0.6], sunCol: '#ffcf8a', sunPow: 1.6 },
      fog: { color: '#c98f4a', density: 0.0026 }, light: [0.42, 0.84, 0.28],
      mini: { floor: '#7f8894', wall: '#ff8a3c', pad: '#ff8a3c', accent: '#ffe14a' }
    };
  }

  /* ============================== 16. TEMPLE (고대 신전) ============================== */
  function buildTemple() {
    var B = [], half = 38, H = 9;
    var MOSS = '#9aa87a', MOSS2 = '#7d8b63', STONE = '#8e9a78', STONE2 = '#788563', GOLD = '#ffd34d', WATER = '#35b8b0', TORCH = '#ff9a3e', VINE = '#3f8a4a';
    shell(B, half, H, { floor: MOSS, floorTile: 12, floorUv: 0.32, wall: '#7d8b63', wallTile: 12, cap: '#5d6849', trim: GOLD, wallUv: 0.4 });
    // moss patches + sacred path
    [[-16, -14, 12], [18, 16, 12], [14, -22, 10], [-22, 22, 10]].forEach(function (m) {
      bx(B, m[0], m[1], m[2], m[2] * 0.7, 0.05, '#b7c28f', 11, 0.01, 0.3);
    });
    bx(B, 0, 0, 4.4, 70, 0.05, '#c9c29a', 12, 0.02, 0.4); bx(B, 0, 0, 70, 4.4, 0.05, '#c9c29a', 12, 0.02, 0.4);
    // vine strips on walls
    for (var v = -30; v <= 30; v += 12) {
      [-1, 1].forEach(function (s) {
        bx(B, v, s * (half - 1.0), 0.8, 0.2, 6.0, VINE, 11, 1.2, 0.5);
        bx(B, s * (half - 1.0), v, 0.8, 0.2, 5.0, VINE, 11, 2.0, 0.5);
      });
    }
    // ===== stepped pyramid center (base 18, 6 tiers) + shrine + orb =====
    for (var i = 0; i < 6; i++) {
      var s = 18 - i * 2.6;
      bx(B, 0, 0, s, s, 0.95, i % 2 ? STONE : STONE2, 12, i * 0.95, 0.45);
      bx(B, 0, 0, s + 0.14, s + 0.14, 0.12, GOLD, 6, i * 0.95 + 0.95, 0.5, 1);
    }
    bx(B, 0, 0, 4.4, 4.4, 1.8, STONE, 12, 5.7, 0.5);
    bx(B, 0, 0, 2.6, 2.6, 2.0, '#fff3b0', 6, 7.5, 0.5, 1);
    bx(B, 0, 0, 1.2, 1.2, 1.0, GOLD, 6, 9.5, 0.5, 1);
    // stone stairs on 4 faces
    [[0, -1, 'z'], [0, 1, '-z'], [-1, 0, 'x'], [1, 0, '-x']].forEach(function (d) {
      for (var k = 0; k < 6; k++) {
        var off = 10.6 + k * 0.92;
        var hh = 0.3 + k * 0.9;
        if (d[2] === 'z') bx(B, 0, d[1] * off, 3.0, 0.92, hh, '#b0a878', 12, 0, 0.5);
        if (d[2] === '-z') bx(B, 0, d[1] * off, 3.0, 0.92, hh, '#b0a878', 12, 0, 0.5);
        if (d[2] === 'x') bx(B, d[0] * off, 0, 0.92, 3.0, hh, '#b0a878', 12, 0, 0.5);
        if (d[2] === '-x') bx(B, d[0] * off, 0, 0.92, 3.0, hh, '#b0a878', 12, 0, 0.5);
      }
    });
    // sacred pond (front-left) with lily pads
    bx(B, -22, 22, 14, 10, 0.12, '#8e9a78', 12, 0, 0.4);
    bx(B, -22, 22, 12, 8, 0.1, WATER, 4, 0.12, 0.4);
    bx(B, -22, 22, 5, 3, 0.03, '#6fe6e1', 4, 0.22, 0.4, 1);
    [[-25, 20], [-19, 24], [-24, 24]].forEach(function (p) { bx(B, p[0], p[1], 1.4, 1.4, 0.08, '#3fae5a', 11, 0.25, 0.5); });
    // ring of 8 tall columns around center r=13
    ringOf(B, 0, 0, 13.5, 8, 1.8, 8.0, STONE, 12, GOLD, Math.PI / 8);
    ringOf(B, 0, 0, 13.5, 8, 0.5, 0.45, '#fff3b0', 6, null, Math.PI / 8);
    // 4 stone arch gates at the ends
    arch(B, -31, 0, 'z', 9, 6.4, 1.8, MOSS2, 12, GOLD);
    arch(B, 31, 0, 'z', 9, 6.4, 1.8, MOSS2, 12, GOLD);
    arch(B, 0, -31, 'x', 9, 6.4, 1.8, MOSS2, 12, GOLD);
    arch(B, 0, 31, 'x', 9, 6.4, 1.8, MOSS2, 12, GOLD);
    // torches (emissive flames on pillars) + statue blocks
    [[-8, -20], [8, 20], [-20, -8], [20, 8], [-8, 8], [8, -8]].forEach(function (p) {
      bx(B, p[0], p[1], 0.9, 0.9, 2.4, '#6b6a52', 12, 0, 0.6);
      bx(B, p[0], p[1], 0.8, 0.8, 0.8, TORCH, 6, 2.4, 0.5, 1);
      bx(B, p[0], p[1], 0.4, 0.4, 0.5, '#fff3b0', 6, 3.2, 0.5, 1);
    });
    [[-16, 16, 2.4], [16, -16, 2.4], [-28, -20, 2.0], [28, 20, 2.0]].forEach(function (p, i) {
      bx(B, p[0], p[1], 2.4, 2.4, 3.4, STONE2, 12, 0, 0.5);
      bx(B, p[0], p[1], 1.8, 1.8, 1.2, STONE, 12, 3.4, 0.5);
      bx(B, p[0], p[1], 1.4, 1.4, 1.0, GOLD, 4, 4.6, 0.5);
    });
    var pads = [
      { x: 13, z: 13, r: 1.3, power: 16.5, color: '#ffc857' }, { x: -13, z: -13, r: 1.3, power: 16.5, color: '#ffc857' },
      { x: 13, z: -13, r: 1.3, power: 16.5, color: '#4fd8ff' }, { x: -13, z: 13, r: 1.3, power: 16.5, color: '#4fd8ff' }
    ];
    addPads(B, pads, '#5d6849');
    return {
      id: 'temple', name: '고대 신전', sub: 'ANCIENT TEMPLE', tag: '계단 피라미드 · 연못 · 76m', biome: '신전',
      desc: '76m 밀림 속 고대 신전. 6층 계단 피라미드 정상의 황금 성물과 8기둥 원형 열주, 신성한 연못이 빛난다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3fa0d8', horizon: '#ffe6a8', stars: 0, clouds: 0.5, sun: [0.55, 0.68], sunCol: '#fff0c8', sunPow: 1.8 },
      fog: { color: '#e9f0c8', density: 0.0022 }, light: [0.44, 0.84, 0.24],
      mini: { floor: '#8e9a78', wall: '#3f8a4a', pad: '#ffc857', accent: '#35b8b0' }
    };
  }

  /* ============================== 17. ARCADE (오락실) ============================== */
  function buildArcade() {
    var B = [], half = 36, H = 8;
    var CARPET = '#1a1233', CARPET2 = '#221845', CY = '#39e6ff', MG = '#ff5cf0', YEL = '#ffe14a', GRN = '#3ee67a', ORG = '#ff8a3c', CAB = '#2b1d4f', CAB2 = '#3a2868';
    shell(B, half, H, { floor: CARPET, floorTile: 7, floorUv: 0.3, wall: '#241640', wallTile: 12, cap: '#140c28', trim: MG, wallUv: 0.4 });
    // neon grid lines on the carpet
    for (var g = -30; g <= 30; g += 10) {
      bx(B, g, 0, 0.25, 70, 0.06, CY, 6, 0.02, 0.5, 1);
      bx(B, 0, g, 70, 0.25, 0.06, MG, 6, 0.02, 0.5, 1);
    }
    // neon portal arch at the back (signature entrance)
    arch(B, 0, -33, 'x', 16, 7.6, 1.8, CAB2, 1, CY);
    arch(B, 0, -33, 'x', 11, 7.6, 0.8, CAB2, 1, MG);
    bx(B, 0, -33.5, 12, 0.4, 4.6, '#3a1d78', 6, 2.2, 0.5, 1);
    bx(B, 0, -33.4, 8, 0.3, 1.2, CY, 6, 5.6, 0.5, 1);
    // ===== rows of glowing arcade cabinets (2 rows × 6) =====
    var scr = [CY, MG, YEL, GRN, ORG, '#7d7dff'];
    [-1, 1].forEach(function (row, ri) {
      for (var i = 0; i < 6; i++) {
        var cxp = -20 + i * 8, czp = row * 11.5;
        bx(B, cxp, czp, 2.6, 2.0, 3.0, CAB, 1, 0, 0.55);
        bx(B, cxp, czp - row * 1.05, 2.0, 0.2, 1.4, scr[i], 6, 1.4, 0.5, 1);
        bx(B, cxp, czp - row * 1.05, 2.2, 0.2, 0.5, YEL, 6, 2.7, 0.5, 1);
        bx(B, cxp, czp + row * 1.1, 2.4, 0.4, 0.35, '#120c26', 1, 1.1, 0.6);
        bx(B, cxp - 0.5, czp + row * 1.3, 0.3, 0.3, 0.5, '#ff4d6d', 4, 1.5, 0.5);
      }
    });
    // central prize stage + giant joystick sculpture + plush blocks
    bx(B, 0, 0, 14, 14, 0.7, '#2f1c63', 12, 0, 0.5);
    bx(B, 0, 0, 14.2, 14.2, 0.2, MG, 6, 0.7, 0.5, 1);
    bx(B, 0, 0, 2.2, 2.2, 1.2, '#4b2f9a', 1, 0.7, 0.5);
    bx(B, 0, 0, 0.9, 0.9, 4.4, '#5c3fb5', 1, 1.9, 0.5);
    bx(B, 0, 0, 2.4, 2.4, 2.4, '#ff4d6d', 6, 6.3, 0.5, 1);
    bx(B, 0, 0, 2.0, 2.0, 0.5, '#ffffff', 6, 8.0, 0.5, 1);
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.8, 1.8, 1.8, [YEL, CY, GRN, MG][i], 11, 0.7, 0.5);
      bx(B, p[0], p[1], 1.0, 1.0, 0.8, [CY, YEL, MG, GRN][i], 11, 2.5, 0.5);
    });
    // dance machine platform (neon arrow tiles)
    bx(B, 24, 24, 8, 8, 0.35, '#1c1240', 12, 0, 0.5);
    [[-1.8, 0, CY], [1.8, 0, MG], [0, -1.8, YEL], [0, 1.8, GRN]].forEach(function (p, i) {
      bx(B, 24 + p[0], 24 + p[1], 2.2, 2.2, 0.1, p[2], 6, 0.35, 0.5, 1);
    });
    bx(B, 24, 28.4, 7, 0.8, 3.0, CAB, 1, 0, 0.5);
    bx(B, 24, 28.0, 5.6, 0.2, 1.6, MG, 6, 1.4, 0.5, 1);
    // air hockey table + prize counter + neon wall signs
    bx(B, -24, 24, 6.0, 3.4, 1.0, '#3a2868', 1, 0, 0.55);
    bx(B, -24, 24, 5.4, 2.8, 0.15, '#7df6ff', 6, 1.0, 0.5, 1);
    bx(B, -24, 33.6, 10, 1.8, 2.8, CAB2, 1, 0.4, 0.5);
    bx(B, -24, 32.7, 9.0, 0.2, 1.0, YEL, 6, 1.8, 0.5, 1);
    [22, -22].forEach(function (x, i) {
      bx(B, x, -34.0, 0.3, 0.3, 0.3, i ? CY : MG, 6, 6.5, 0.5, 1);
    });
    [[-34.0, 18, CY], [-34.0, -18, MG], [34.0, 18, YEL], [34.0, -18, GRN]].forEach(function (p) {
      bx(B, p[0], p[1], 0.28, 7.0, 2.2, p[2], 6, 4.2, 0.5, 1);
    });
    // low neon barriers cover
    [[-14, 0, 1.2, 5], [14, 0, 1.2, 5], [0, -20, 5, 1.2], [0, 20, 5, 1.2]].forEach(function (w) {
      bx(B, w[0], w[1], w[2], w[3], 1.4, CAB2, 1, 0, 0.55);
      bx(B, w[0], w[1], w[2] > w[3] ? w[2] : 0.24, w[2] > w[3] ? 0.24 : w[3], 0.14, CY, 6, 1.4, 0.5, 1);
    });
    var pads = [
      { x: 17.5, z: 0, r: 1.3, power: 16.0, color: CY }, { x: -17.5, z: 0, r: 1.3, power: 16.0, color: MG },
      { x: 0, z: 16, r: 1.3, power: 16.0, color: MG }, { x: 0, z: -16, r: 1.3, power: 16.0, color: CY }
    ];
    addPads(B, pads, '#140c28');
    return {
      id: 'arcade', name: '오락실', sub: 'ARCADE', tag: '네온 홀 · 상품 무대 · 72m', biome: '오락실',
      desc: '72m 네온 오락실. 12대 발광 아케이드 캐비닛과 거대 조이스틱 조형물, 댄스 머신과 네온 포털이 번쩍인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#140a33', horizon: '#7a2bd6', stars: 0.4, clouds: 0, sun: [0.5, 0.55], sunCol: '#ff8af5', sunPow: 1.8 },
      fog: { color: '#2a1456', density: 0.0020 }, light: [0.42, 0.84, 0.3],
      mini: { floor: '#1a1233', wall: '#ff5cf0', pad: '#39e6ff', accent: '#ffe14a' }
    };
  }

  /* ============================== 18. CANYON (협곡) ============================== */
  function buildCanyon() {
    var B = [], half = 40, H = 11;
    var ROCK = '#b85c3a', ROCK2 = '#9a4730', ROCK3 = '#d47a4d', SAND = '#e0a36a', WOOD = '#a9743e', CACTUS = '#3f8a4a', SKY_R = '#c4472f';
    shell(B, half, H, { floor: SAND, floorTile: 11, floorUv: 0.26, wall: '#9a4730', wallTile: 12, cap: '#6e3020', wallUv: 0.35 });
    // layered canyon strata bands on walls
    for (var sb = 0; sb < 3; sb++) {
      [-1, 1].forEach(function (s) {
        bx(B, 0, s * (half - 1.0), 78, 0.25, 1.4, ['#c96a45', '#e08a5a', '#a8502f'][sb], 12, 1.4 + sb * 3.2, 0.4);
        bx(B, s * (half - 1.0), 0, 0.25, 78, 1.4, ['#c96a45', '#e08a5a', '#a8502f'][sb], 12, 1.4 + sb * 3.2, 0.4);
      });
    }
    // ===== 4 mesas (plateaus at different heights) =====
    [[-23, -22, 12, 2.6, ROCK], [23, 22, 12, 3.2, ROCK2], [23, -22, 10, 2.0, ROCK3], [-23, 22, 10, 2.2, ROCK]].forEach(function (m, mi) {
      bx(B, m[0], m[1], m[2], m[2], m[3], m[4], 12, 0, 0.45);
      bx(B, m[0], m[1], m[2] + 0.4, m[2] + 0.4, 0.3, '#d9965c', 12, m[3], 0.5);
      bx(B, m[0], m[1], m[2] * 0.8, m[2] * 0.8, 0.1, '#e8b478', 11, m[3] + 0.3, 0.4);
      // ramp steps on inner side
      var dirX = m[0] < 0 ? 1 : -1, dirZ = m[1] < 0 ? 1 : -1;
      steps(B, m[0] + dirX * (m[2] / 2 + 0.9), m[1] + dirZ * m[2] * 0.25, 3.0, Math.round(m[3] / 0.42), 0.42, 0.92, dirX > 0 ? '-x' : 'x', '#a04c30', 12);
    });
    // ===== natural rock arch bridge across center at y=3.4 =====
    bx(B, 0, 0, 18, 3.4, 0.7, ROCK2, 12, 3.4, 0.45);
    bx(B, 0, 0, 18, 3.6, 0.16, '#d9965c', 12, 4.1, 0.5);
    [[-8, -2.2], [-8, 2.2], [8, -2.2], [8, 2.2]].forEach(function (p) { bx(B, p[0], p[1], 2.2, 2.2, 3.4, ROCK, 12, 0, 0.45); });
    [[-5, 0], [5, 0]].forEach(function (p) { bx(B, p[0], p[1], 0.8, 3.4, 0.6, ROCK3, 12, 4.26, 0.5); });
    // wooden bridges connecting mesas to arch ends
    bx(B, -14.5, 0, 7.0, 2.6, 0.3, WOOD, 2, 3.4, 0.5); bx(B, 14.5, 0, 7.0, 2.6, 0.3, WOOD, 2, 3.4, 0.5);
    [[-17.6, -1.2], [-17.6, 1.2], [-11.4, -1.2], [-11.4, 1.2], [11.4, -1.2], [11.4, 1.2], [17.6, -1.2], [17.6, 1.2]].forEach(function (p) {
      bx(B, p[0], p[1], 0.35, 0.35, 1.2, '#6b4a2a', 2, 3.7, 0.6);
    });
    // central low canyon rocks + camp tent + campfire
    [[-9, -11, 4.4, 1.5], [9, 11, 4.4, 1.5], [-11, 9, 1.5, 4.4], [11, -9, 1.5, 4.4]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.6, ROCK3, 12, 0, 0.5);
      bx(B, c[0], c[1], c[2] + 0.1, c[3] + 0.1, 0.16, '#e8b478', 12, 1.6, 0.5);
    });
    bx(B, 0, 14, 4.6, 4.6, 0.35, '#d9c08a', 11, 0, 0.5);
    bx(B, 0, 14, 3.4, 3.4, 2.0, '#c9a86a', 11, 0.35, 0.5);
    bx(B, 0, 14, 1.2, 1.2, 1.2, '#8a6a3a', 11, 2.35, 0.5);
    bx(B, 0, 9.5, 1.2, 1.2, 0.5, '#ff7a2e', 6, 0.05, 0.5, 1);
    // cacti + boulders
    [[-31, 4], [31, -4], [6, -30], [-6, 30], [12, -4], [-12, 4]].forEach(function (p, i) {
      bx(B, p[0], p[1], 0.9, 0.9, 2.6 + (i % 2) * 0.8, CACTUS, 11, 0, 0.6);
      bx(B, p[0] + 0.7, p[1], 0.5, 0.5, 0.9, CACTUS, 11, 1.2, 0.6);
      bx(B, p[0] - 0.7, p[1], 0.5, 0.5, 0.9, CACTUS, 11, 1.4, 0.6);
    });
    [[4, -14, 2.2], [-4, 18, 2.6], [16, 5, 2.0], [-17, -5, 2.2]].forEach(function (p) {
      bx(B, p[0], p[1], p[2], p[2] * 0.8, p[2] * 0.7, ROCK3, 12, 0, 0.55);
    });
    var pads = [
      { x: 14.5, z: 14.5, r: 1.3, power: 18.0, color: '#ffb347' }, { x: -14.5, z: -14.5, r: 1.3, power: 18.0, color: '#ffb347' },
      { x: 16, z: -16, r: 1.3, power: 18.0, color: '#4fd8ff' }, { x: -16, z: 16, r: 1.3, power: 18.0, color: '#4fd8ff' }
    ];
    addPads(B, pads, '#7a3a24');
    return {
      id: 'canyon', name: '협곡', sub: 'CANYON', tag: '메사 고지 · 장거리 사선 · 80m', biome: '협곡',
      desc: '80m 붉은 협곡. 높이가 다른 네 메사 고지대를 천연 암석 아치교와 나무다리가 연결하고, 캠프 텐트와 선인장이 보인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3d9bff', horizon: '#f8e9cf', stars: 0, clouds: 0.7, sun: [0.55, 0.7], sunCol: '#fff6e2', sunPow: 1.35 },
      fog: { color: '#f4e6d0', density: 0.0012 }, light: [0.44, 0.86, 0.24],
      mini: { floor: '#e0a36a', wall: '#9a4730', pad: '#ffb347', accent: '#b85c3a' }
    };
  }

  /* ============================== 19. MALL (쇼핑몰) ============================== */
  function buildMall() {
    var B = [], half = 40, H = 9;
    var MARBLE = '#f3f0ea', MARBLE2 = '#e3ddd4', WALL = '#d9e8f5', PINK = '#ff6fb5', CY = '#39e6ff', GOLD = '#ffd34d', GRN = '#42c96a', PUR = '#a56bff', GLASS = '#bfe6ff';
    shell(B, half, H, { floor: MARBLE, floorTile: 0, floorUv: 0.4, wall: WALL, wallTile: 8, cap: '#9fb4c8', trim: PINK, wallUv: 0.45 });
    // marble pattern + central hexagonal plaza + pink veining
    bx(B, 0, 0, 20, 20, 0.05, '#ece7de', 14, 0, 0.35);
    bx(B, 0, 0, 20.4, 20.4, 0.06, PINK, 6, 0.0, 0.5, 1);
    bx(B, 0, 0, 19.2, 19.2, 0.05, '#f7f3ec', 14, 0.06, 0.35);
    [-1, 1].forEach(function (s) {
      bx(B, s * 22, 0, 0.5, 70, 0.05, '#d9d2c6', 0, 0.01, 0.5);
      bx(B, 0, s * 22, 70, 0.5, 0.05, '#d9d2c6', 0, 0.01, 0.5);
    });
    // ===== 2F balcony ring (U-shape on 3 sides) at y=4.2 =====
    [[0, -25, 64, 4.0], [-25, 0, 4.0, 54], [25, 0, 4.0, 54]].forEach(function (pl) {
      bx(B, pl[0], pl[1], pl[2], pl[3], 0.45, '#e8e2d8', 0, 4.2, 0.5);
      bx(B, pl[0], pl[1], pl[2], pl[3], 0.12, '#ffffff', 0, 4.65, 0.5);
    });
    bx(B, 0, -23.2, 60, 0.2, 1.1, GLASS, 6, 4.65, 0.5, 1);
    bx(B, -23.2, 0, 0.2, 50, 1.1, GLASS, 6, 4.65, 0.5, 1);
    bx(B, 23.2, 0, 0.2, 50, 1.1, GLASS, 6, 4.65, 0.5, 1);
    // glass roof skylight
    for (var gr = -20; gr <= 20; gr += 10) {
      bx(B, gr, 0, 0.8, 50, 0.3, '#b7c6d6', 1, 8.7, 0.5);
    }
    bx(B, 0, 0, 44, 34, 0.2, '#cfe9ff', 6, 8.95, 0.5, 1);
    // support columns around atrium
    [[-14, -14], [14, -14], [-14, 14], [14, 14]].forEach(function (p) {
      bx(B, p[0], p[1], 1.4, 1.4, 4.2, '#f5f1ea', 0, 0, 0.5);
      bx(B, p[0], p[1], 1.7, 1.7, 0.35, PINK, 6, 4.2, 0.5, 1);
    });
    // escalators (two diagonal stepped ramps up to 2F balcony)
    for (var e = 0; e < 10; e++) {
      bx(B, -16 + e * 1.5, -19.5, 1.5, 2.2, 0.45, '#c9d4e0', 1, 0.1 + e * 0.44, 0.5);
      bx(B, 16 - e * 1.5, -19.5, 1.5, 2.2, 0.45, '#c9d4e0', 1, 0.1 + e * 0.44, 0.5);
    }
    [[-8, -21], [-8, -18], [8, -21], [8, -18]].forEach(function (p) { bx(B, p[0], p[1], 0.25, 0.25, 1.0, '#8fa3bd', 1, 0, 0.6); });
    // central fountain: basin + water + statue
    ringOf(B, 0, 0, 4.2, 12, 1.1, 1.0, '#e3ddd4', 0, '#ffffff', 0.2);
    bx(B, 0, 0, 7.4, 7.4, 0.35, '#39b6d6', 6, 0.05, 0.5, 1);
    bx(B, 0, 0, 1.8, 1.8, 3.2, '#f5f1ea', 0, 0.05, 0.5);
    bx(B, 0, 0, 2.4, 2.4, 1.2, GOLD, 6, 3.25, 0.5, 1);
    bx(B, 0, 0, 1.0, 1.0, 1.0, '#fff3b0', 6, 4.45, 0.5, 1);
    // shop fronts along walls with signage
    [[-30, -38.6, PINK], [-10, -38.6, CY], [12, -38.6, GOLD], [32, -38.6, GRN], [-38.6, -16, PUR], [-38.6, 16, PINK], [38.6, -16, CY], [38.6, 16, GOLD]].forEach(function (sh, i) {
      if (Math.abs(sh[0]) > 35) bx(B, sh[0], sh[1], 1.6, 12, 3.4, '#ffffff', 8, 0, 0.5);
      else bx(B, sh[0], sh[1], 12, 1.6, 3.4, '#ffffff', 8, 0, 0.5);
      if (Math.abs(sh[0]) > 35) bx(B, sh[0] + (sh[0] < 0 ? 0.9 : -0.9), sh[1], 0.2, 8.0, 1.2, sh[2], 6, 3.5, 0.5, 1);
      else bx(B, sh[0], sh[1] + (sh[1] < 0 ? 0.9 : -0.9), 8.0, 0.2, 1.2, sh[2], 6, 3.5, 0.5, 1);
      bx(B, sh[0] + (Math.abs(sh[0]) > 35 ? (sh[0] < 0 ? 1.0 : -1.0) : 0), sh[1] + (Math.abs(sh[0]) > 35 ? 0 : (sh[1] < 0 ? 1.0 : -1.0)), Math.abs(sh[0]) > 35 ? 0.3 : 5.2, Math.abs(sh[0]) > 35 ? 5.2 : 0.3, 2.0, '#7fc4ff', 4, 1.4, 0.5);
    });
    // kiosks / planters / benches / low cover
    [[-20, 24], [20, -24], [24, 24], [-24, -24]].forEach(function (p, i) {
      bx(B, p[0], p[1], 4.4, 2.2, 1.6, '#f7f3ec', 0, 0, 0.5);
      bx(B, p[0], p[1], 4.6, 2.4, 0.2, [PINK, CY, GOLD, GRN][i], 6, 1.6, 0.5, 1);
      bx(B, p[0] + 1.8, p[1], 1.4, 1.4, 1.4, '#42c96a', 11, 0, 0.5);
    });
    [[-10, 28], [10, -28], [28, 10], [-28, -10]].forEach(function (p) {
      bx(B, p[0], p[1], 4.6, 1.6, 1.4, '#ffffff', 0, 0, 0.55);
      bx(B, p[0], p[1], 4.7, 1.7, 0.16, '#e3ddd4', 0, 1.4, 0.5);
    });
    var pads = [
      { x: 16, z: 0, r: 1.3, power: 17.0, color: PINK }, { x: -16, z: 0, r: 1.3, power: 17.0, color: PINK },
      { x: 0, z: 16, r: 1.3, power: 17.0, color: CY }, { x: 0, z: -16, r: 1.3, power: 17.0, color: CY }
    ];
    addPads(B, pads, '#b9a9a0');
    return {
      id: 'mall', name: '쇼핑몰', sub: 'MALL', tag: '2층 발코니 · 에스컬레이터 · 80m', biome: '쇼핑몰',
      desc: '80m 대형 쇼핑몰 아트리움. 2층 발코니와 두 대의 에스컬레이터, 중앙 분수대와 8개 상점·유리 천장이 반짝인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#7fc4ff', horizon: '#fff1f6', stars: 0, clouds: 0.4, sun: [0.5, 0.8], sunCol: '#fff6e8', sunPow: 1.6 },
      fog: { color: '#fbf0f4', density: 0.0017 }, light: [0.44, 0.86, 0.3],
      mini: { floor: '#f3f0ea', wall: '#ff6fb5', pad: '#ff6fb5', accent: '#39e6ff' }
    };
  }

  /* ============================== 20. DOJO (도장) ============================== */
  function buildDojo() {
    var B = [], half = 36, H = 8;
    var TATAMI = '#d9c589', TATAMI2 = '#c9b274', BORDER = '#3f7a5a', SHOJI = '#f5efe0', WOOD = '#6d4a2a', WOOD2 = '#8a5f37', RED = '#d43c32', BLACK = '#2a2320', LANTERN = '#ffe9b0', BELL = '#b58b3a';
    shell(B, half, H, { floor: TATAMI, floorTile: 11, floorUv: 0.3, wall: SHOJI, wallTile: 0, cap: WOOD, wallUv: 0.45 });
    // tatami grid lines + green border
    for (var t = -27; t <= 27; t += 9) {
      bx(B, t, 0, 0.25, 66, 0.04, TATAMI2, 11, 0.01, 0.4);
      bx(B, 0, t, 66, 0.25, 0.04, TATAMI2, 11, 0.01, 0.4);
    }
    bx(B, 0, -30, 64, 1.4, 0.05, BORDER, 11, 0.02, 0.4); bx(B, 0, 30, 64, 1.4, 0.05, BORDER, 11, 0.02, 0.4);
    bx(B, -30, 0, 1.4, 64, 0.05, BORDER, 11, 0.02, 0.4); bx(B, 30, 0, 1.4, 64, 0.05, BORDER, 11, 0.02, 0.4);
    // shoji lattice strips on all walls
    for (var s = -32; s <= 32; s += 8) {
      [-1, 1].forEach(function (si) {
        bx(B, s, si * (half - 1.0), 0.35, 0.2, 6.2, WOOD2, 2, 0, 0.6);
        bx(B, si * (half - 1.0), s, 0.2, 0.35, 6.2, WOOD2, 2, 0, 0.6);
      });
    }
    [-1, 1].forEach(function (si) {
      bx(B, 0, si * (half - 0.95), 66, 0.16, 0.35, WOOD2, 2, 2.8, 0.6);
      bx(B, 0, si * (half - 0.95), 66, 0.16, 0.35, WOOD2, 2, 5.4, 0.6);
      bx(B, si * (half - 0.95), 0, 0.16, 66, 0.35, WOOD2, 2, 2.8, 0.6);
    });
    // ===== giant torii gate at the front (north) =====
    [[-7, 0], [7, 0]].forEach(function (p) {
      bx(B, p[0], -27, 2.2, 2.2, 8.4, RED, 0, 0, 0.5);
      bx(B, p[0], -27, 1.0, 1.0, 1.8, BLACK, 1, 0, 0.5);
    });
    bx(B, 0, -27, 19, 1.8, 1.0, RED, 0, 7.0, 0.5);
    bx(B, 0, -27, 21, 2.0, 0.6, BLACK, 1, 8.0, 0.5);
    bx(B, 0, -27, 15, 1.2, 0.8, RED, 0, 5.8, 0.5);
    bx(B, 0, -27, 2.0, 1.0, 1.1, BLACK, 1, 6.6, 0.5);
    // ===== raised sumo dohyo ring at center =====
    bx(B, 0, 0, 14, 14, 0.55, '#c9a06a', 11, 0, 0.4);
    bx(B, 0, 0, 14.2, 14.2, 0.16, '#e3c48f', 11, 0.55, 0.4);
    ringOf(B, 0, 0, 5.2, 18, 0.5, 0.08, '#ffffff', 4, null, 0.1);
    [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]].forEach(function (p) { bx(B, p[0], p[1], 1.2, 1.2, 0.4, WOOD2, 2, 0.3, 0.6); });
    // wooden pillars
    [[-16, -16], [16, -16], [-16, 16], [16, 16]].forEach(function (p) {
      bx(B, p[0], p[1], 1.8, 1.8, 7.2, WOOD, 2, 0, 0.5);
      bx(B, p[0], p[1], 2.1, 2.1, 0.4, GOLD_(), 6, 7.2, 0.5, 1);
      bx(B, p[0], p[1], 2.1, 2.1, 0.3, WOOD2, 2, 0, 0.5);
    });
    function GOLD_() { return BELL; }
    // weapon racks + low wooden cover
    [[-24, 4, 1.2, 6], [24, -4, 1.2, 6], [4, -22, 6, 1.2], [-4, 22, 6, 1.2], [-10, -10, 4, 1.2], [10, 10, 4, 1.2]].forEach(function (w) {
      bx(B, w[0], w[1], w[2], w[3], 1.3, WOOD, 2, 0, 0.6);
      bx(B, w[0], w[1], w[2] + 0.1, w[3] + 0.1, 0.16, WOOD2, 2, 1.3, 0.5);
    });
    // paper lanterns (emissive) hanging around
    [[-12, -24], [12, -24], [-24, 12], [24, -12], [-24, -12], [24, 12], [0, 24]].forEach(function (p) {
      bx(B, p[0], p[1], 0.25, 0.25, 1.4, WOOD, 2, 6.4, 0.6);
      bx(B, p[0], p[1], 1.5, 1.5, 1.7, LANTERN, 6, 4.8, 0.5, 1);
      bx(B, p[0], p[1], 1.7, 1.7, 0.2, RED, 4, 6.5, 0.5);
    });
    // bonsai trees + temple bell + stone lanterns
    [[-28, 26], [28, -26]].forEach(function (p) {
      bx(B, p[0], p[1], 2.2, 2.2, 0.8, WOOD2, 2, 0, 0.6);
      bx(B, p[0], p[1], 0.8, 0.8, 2.0, WOOD, 2, 0.8, 0.6);
      bx(B, p[0], p[1], 3.4, 3.4, 1.0, '#3f8a4a', 11, 2.6, 0.5);
      bx(B, p[0], p[1], 2.2, 2.2, 0.8, '#4fa35a', 11, 3.6, 0.5);
    });
    bx(B, 26, 28, 2.6, 2.6, 0.5, WOOD2, 2, 0, 0.6);
    bx(B, 26, 28, 1.4, 1.4, 2.6, BELL, 4, 0.5, 0.5);
    bx(B, 26, 28, 1.8, 1.8, 0.3, BLACK, 1, 3.1, 0.5);
    var pads = [
      { x: 13, z: 13, r: 1.3, power: 16.0, color: '#ffc857' }, { x: -13, z: -13, r: 1.3, power: 16.0, color: '#ffc857' },
      { x: 13, z: -13, r: 1.3, power: 16.0, color: '#4fd8ff' }, { x: -13, z: 13, r: 1.3, power: 16.0, color: '#4fd8ff' }
    ];
    addPads(B, pads, '#5d4a2a');
    return {
      id: 'dojo', name: '도장', sub: 'DOJO', tag: '다다미 · 낮은 엄폐물 · 72m', biome: '도장',
      desc: '72m 일본 도장. 거대 붉은 도리이 문과 14m 스모 링, 쇼지 격자 벽·종이 등불·분재·범종이 고즈넉하다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#f2a2b8', horizon: '#ffe6d0', stars: 0, clouds: 0.4, sun: [0.5, 0.8], sunCol: '#fff6e8', sunPow: 1.6 },
      fog: { color: '#ffe9dd', density: 0.0020 }, light: [0.44, 0.86, 0.3],
      mini: { floor: '#d9c589', wall: '#d43c32', pad: '#ffc857', accent: '#3f7a5a' }
    };
  }

  /* ============================== 21. ORBITAL (궤도 정거장) ============================== */
  function buildOrbital() {
    var B = [], half = 40, H = 9;
    var WHITE = '#e8f1fb', WHITE2 = '#d3e2f4', CY = '#39e6ff', PUR = '#b26bff', DARK = '#16264a', GLASS = '#2a4f8f', GOLD = '#ffd34d';
    shell(B, half, H, { floor: WHITE, floorTile: 14, floorUv: 0.4, wall: '#dbe8f7', wallTile: 8, cap: '#5c7398', trim: CY, wallUv: 0.5 });
    // glowing grid corridors
    bx(B, 0, 0, 76, 3.0, 0.05, '#cfe6ff', 14, 0, 0.35);
    bx(B, 0, 0, 3.0, 76, 0.05, '#cfe6ff', 14, 0.01, 0.35);
    [-1, 1].forEach(function (s) {
      bx(B, 0, s * 1.5, 76, 0.22, 0.07, CY, 6, 0.06, 0.5, 1);
      bx(B, s * 1.5, 0, 0.22, 76, 0.07, CY, 6, 0.06, 0.5, 1);
    });
    // ===== central reactor column with glowing rings + 4 arms =====
    bx(B, 0, 0, 14, 14, 0.4, WHITE2, 14, 0, 0.4);
    bx(B, 0, 0, 4.6, 4.6, 8.6, '#c7d8ef', 8, 0.4, 0.5);
    bx(B, 0, 0, 5.2, 5.2, 0.5, CY, 6, 2.0, 0.5, 1);
    bx(B, 0, 0, 5.2, 5.2, 0.5, PUR, 6, 4.0, 0.5, 1);
    bx(B, 0, 0, 5.2, 5.2, 0.5, CY, 6, 6.0, 0.5, 1);
    bx(B, 0, 0, 3.2, 3.2, 1.6, '#ffffff', 6, 9.0, 0.5, 1);
    [[-4.5, 0], [4.5, 0], [0, -4.5], [0, 4.5]].forEach(function (p) {
      bx(B, p[0], p[1], 1.6, 1.6, 0.5, CY, 6, 1.6, 0.5, 1);
      bx(B, p[0], p[1], 1.0, 1.0, 3.6, '#b7cbe6', 8, 0.4, 0.5);
    });
    // ===== observation dome (north end) with telescope =====
    ringOf(B, 0, -32, 6.2, 12, 1.6, 4.2, WHITE2, 8, CY, 0.26);
    bx(B, 0, -32, 9.0, 9.0, 0.5, '#8fd2ff', 6, 4.6, 0.5, 1);
    bx(B, 0, -32, 1.4, 1.4, 2.6, WHITE2, 8, 0.4, 0.5);
    bx(B, 0, -32, 0.9, 6.2, 0.9, '#5c7398', 1, 2.6, 0.5);
    bx(B, 0, -35.0, 1.4, 1.4, 1.4, CY, 6, 3.0, 0.5, 1);
    // viewport windows on walls (dark space glass) + cyan frames
    for (var w = -30; w <= 30; w += 12) {
      [-1, 1].forEach(function (s) {
        bx(B, w, s * (half - 1.06), 7.6, 0.22, 3.0, GLASS, 4, 3.8, 0.5);
        bx(B, w, s * (half - 1.2), 7.6, 0.1, 0.16, CY, 6, 3.5, 0.5, 1);
        bx(B, s * (half - 1.06), w, 0.22, 7.6, 3.0, GLASS, 4, 3.8, 0.5);
      });
    }
    // 4 lab modules (white pods) + solar panel arrays
    [[-25, 14], [25, -14], [-25, -14], [25, 14]].forEach(function (p, i) {
      bx(B, p[0], p[1], 5.6, 5.6, 3.2, WHITE, 8, 0, 0.5);
      bx(B, p[0], p[1], 5.8, 5.8, 0.35, i % 2 ? CY : PUR, 6, 3.2, 0.5, 1);
      bx(B, p[0], p[1], 2.0, 2.0, 0.8, '#e8f1fb', 8, 3.55, 0.5);
    });
    [[-18, -25], [18, 25]].forEach(function (p, i) {
      bx(B, p[0], p[1], 0.8, 0.8, 4.4, '#8fa3bd', 1, 0, 0.6);
      bx(B, p[0], p[1], 9.0, 5.4, 0.25, '#2f6fd6', 8, 4.4, 0.5);
      for (var sl = -3; sl <= 3; sl += 3) bx(B, p[0] + sl, p[1], 0.25, 5.4, 0.2, CY, 6, 4.65, 0.5, 1);
    });
    // cargo pods + holo tables + low cover
    [[-10, 20], [10, -20], [-20, 0], [20, 0], [0, 20], [0, -20]].forEach(function (p, i) {
      bx(B, p[0], p[1], 3.4, 2.2, 1.6, '#e3ecf8', 8, 0, 0.55);
      bx(B, p[0], p[1], 2.2, 1.0, 0.2, i % 2 ? CY : PUR, 6, 1.6, 0.5, 1);
    });
    var pads = [
      { x: 15, z: 15, r: 1.3, power: 17.5, color: CY }, { x: -15, z: -15, r: 1.3, power: 17.5, color: CY },
      { x: 15, z: -15, r: 1.3, power: 17.5, color: PUR }, { x: -15, z: 15, r: 1.3, power: 17.5, color: PUR }
    ];
    addPads(B, pads, '#5c7398');
    return {
      id: 'orbital', name: '궤도 정거장', sub: 'ORBITAL STATION', tag: '반응로 · 관측 데크 · 80m', biome: '궤도',
      desc: '80m 궤도 정거장. 중앙 청록·보라 반응로 기둥과 북쪽 관측 돔·망원경, 태양광 패널과 실험 모듈이 떠 있다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#040a1e', horizon: '#122b5c', stars: 1.0, clouds: 0, sun: [0.5, 0.62], sunCol: '#bfe6ff', sunPow: 1.5 },
      fog: { color: '#0a1738', density: 0.0012 }, light: [0.42, 0.88, 0.3],
      mini: { floor: '#dce9f8', wall: '#39e6ff', pad: '#39e6ff', accent: '#b26bff' }
    };
  }


  /* ============================== 22. SKYCASTLE (구름 성채) ============================== */
  function buildSkycastle() {
    var B = [], half = 42, H = 10;
    var WHT = '#f8fbff', MARBLE = '#e8f0fb', STONE = '#c9d8ea', GOLD = '#ffd34d', GOLDC = '#fff0b0', CY = '#7df6ff', SKY = '#bfe6ff', PURP = '#c8a8ff';
    // ---- floating sky islands (walk surface top = y 0) ----
    function island(cx, cz, w, d) {
      bx(B, cx, cz, w, d, 1.2, WHT, 0, -1.2, 0.5);
      bx(B, cx, cz, w - 1.2, d - 1.2, 0.05, MARBLE, 12, 0, 0.35);
      bx(B, cx, cz, w + 0.5, d + 0.5, 0.28, GOLD, 6, -0.42, 0.5, 1);
      bx(B, cx, cz, w * 0.72, d * 0.72, 2.0, STONE, 0, -3.2, 0.5);
      bx(B, cx, cz, w * 0.42, d * 0.42, 1.8, STONE, 0, -5.0, 0.5);
      bx(B, cx, cz, w * 0.2, d * 0.2, 1.4, CY, 6, -6.0, 0.5, 1);
    }
    island(0, 0, 24, 24);          // central citadel island
    island(-31.5, 0, 21, 24);      // blue spawn island
    island(31.5, 0, 21, 24);       // red spawn island
    island(0, -29, 26, 18);        // north sanctuary island
    island(0, 29, 26, 18);         // south garden island
    // ---- gleaming gold/white stone bridges (top at y = 0) ----
    function bridge(cx, cz, w, d) {
      bx(B, cx, cz, w, d, 0.42, '#f0f6ff', 12, -0.42, 0.4);
      if (w > d) {
        bx(B, cx, cz - d / 2 + 0.16, w, 0.3, 0.16, GOLD, 6, 0, 0.5, 1);
        bx(B, cx, cz + d / 2 - 0.16, w, 0.3, 0.16, GOLD, 6, 0, 0.5, 1);
        bx(B, cx, cz, w * 0.5, 0.9, 0.9, '#d3e2f4', 0, -1.3, 0.5);
      } else {
        bx(B, cx - w / 2 + 0.16, cz, 0.3, d, 0.16, GOLD, 6, 0, 0.5, 1);
        bx(B, cx + w / 2 - 0.16, cz, 0.3, d, 0.16, GOLD, 6, 0, 0.5, 1);
        bx(B, cx, cz, 0.9, d * 0.5, 0.9, '#d3e2f4', 0, -1.3, 0.5);
      }
    }
    bridge(-16.5, 0, 9.6, 3.8); bridge(16.5, 0, 9.6, 3.8);
    bridge(0, -16.0, 3.8, 8.8); bridge(0, 16.0, 3.8, 8.8);
    // ---- central citadel: white marble keep + gold bands + glowing sky crystal ----
    bx(B, 0, 0, 8.4, 8.4, 8.6, WHT, 0, 0, 0.45);
    bx(B, 0, 0, 8.9, 8.9, 0.5, GOLD, 6, 2.8, 0.5, 1);
    bx(B, 0, 0, 8.9, 8.9, 0.5, GOLD, 6, 5.8, 0.5, 1);
    bx(B, 0, 0, 9.6, 9.6, 0.7, '#e3eefb', 0, 8.6, 0.5);
    bx(B, 0, 0, 4.2, 4.2, 1.4, GOLD, 6, 9.3, 0.5, 1);
    bx(B, 0, 0, 2.2, 2.2, 2.2, CY, 6, 10.7, 0.5, 1);
    bx(B, 0, 0, 1.0, 1.0, 1.4, '#ffffff', 6, 12.9, 0.5, 1);
    // front door + glowing windows on all faces
    bx(B, 0, -4.24, 2.2, 0.2, 3.2, '#9fb8d8', 8, 0, 0.5);
    bx(B, 0, -4.3, 1.5, 0.14, 2.4, CY, 6, 0.4, 0.5, 1);
    [-1, 1].forEach(function (s) {
      bx(B, s * 4.24, 0, 0.2, 2.0, 1.6, SKY, 6, 4.4, 0.5, 1);
      bx(B, s * 4.24, 0, 0.2, 2.0, 1.6, SKY, 6, 1.4, 0.5, 1);
      bx(B, 0, s * 4.24, 2.0, 0.2, 1.6, SKY, 6, 4.4, 0.5, 1);
      bx(B, 0, s * 4.24, 2.0, 0.2, 1.6, SKY, 6, 1.4, 0.5, 1);
    });
    // four corner towers on the central island with gold caps + glowing gems
    [[-8.6, -8.6], [8.6, -8.6], [-8.6, 8.6], [8.6, 8.6]].forEach(function (p, i) {
      bx(B, p[0], p[1], 3.0, 3.0, 6.6, WHT, 0, 0, 0.5);
      bx(B, p[0], p[1], 3.4, 3.4, 0.45, GOLD, 6, 6.6, 0.5, 1);
      bx(B, p[0], p[1], 2.2, 2.2, 1.0, MARBLE, 0, 7.05, 0.5);
      bx(B, p[0], p[1], 1.2, 1.2, 1.5, i % 2 ? CY : PURP, 6, 8.05, 0.5, 1);
      bx(B, p[0], p[1], 1.8, 1.8, 0.16, GOLD, 6, 4.0, 0.5, 1);
    });
    // central island cover — marble balustrades with gold caps
    [[-6.8, 4.6, 4.2, 1.2], [6.8, -4.6, 4.2, 1.2], [4.6, 6.8, 1.2, 4.2], [-4.6, -6.8, 1.2, 4.2]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.5, WHT, 0, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.2, GOLD, 6, 1.5, 0.5, 1);
    });
    // spawn islands: team beacons, cover walls, gold crates
    [-1, 1].forEach(function (sx) {
      var teamCol = sx < 0 ? '#39a8ff' : '#ff5a72';
      [[sx * 27.6, -8.2], [sx * 27.6, 8.2], [sx * 36.6, -9.2], [sx * 36.6, 9.2]].forEach(function (p) {
        bx(B, p[0], p[1], 1.0, 1.0, 4.4, WHT, 0, 0, 0.5);
        bx(B, p[0], p[1], 1.3, 1.3, 0.34, GOLD, 6, 4.4, 0.5, 1);
        bx(B, p[0], p[1], 0.55, 0.55, 0.9, teamCol, 6, 4.74, 0.5, 1);
      });
      bx(B, sx * 27.6, -4.2, 1.4, 5.2, 1.6, MARBLE, 0, 0, 0.6);
      bx(B, sx * 27.6, 4.2, 1.4, 5.2, 1.6, MARBLE, 0, 0, 0.6);
      bx(B, sx * 27.6, -4.2, 1.5, 5.3, 0.2, teamCol, 6, 1.6, 0.5, 1);
      bx(B, sx * 27.6, 4.2, 1.5, 5.3, 0.2, teamCol, 6, 1.6, 0.5, 1);
      crate(B, sx * 23.4, -9.2, 1.8, 0, GOLD);
      crate(B, sx * 23.4, -9.2, 1.4, 1.8, GOLDC);
      crate(B, sx * 23.4, 9.2, 1.8, 0, GOLD);
      crate(B, sx * 34.0, -2.6, 1.5, 0, MARBLE);
    });
    // north & south sanctuary islands: pillar ring, altar, low walls
    [-1, 1].forEach(function (sz) {
      var zc = sz * 29;
      ringOf(B, 0, zc, 5.4, 8, 1.0, 4.4, WHT, 0, GOLD, 0.39);
      bx(B, 0, zc, 3.4, 3.4, 1.0, MARBLE, 0, 0, 0.5);
      bx(B, 0, zc, 2.4, 2.4, 0.3, sz < 0 ? CY : PURP, 6, 1.0, 0.5, 1);
      bx(B, 0, zc, 1.0, 1.0, 2.2, GOLD, 6, 1.3, 0.5, 1);
      bx(B, -9.2, zc + sz * 2.0, 4.8, 1.3, 1.6, WHT, 0, 0, 0.55);
      bx(B, 9.2, zc + sz * 2.0, 4.8, 1.3, 1.6, WHT, 0, 0, 0.55);
      bx(B, -9.2, zc + sz * 2.0, 4.9, 1.4, 0.2, GOLD, 6, 1.6, 0.5, 1);
      bx(B, 9.2, zc + sz * 2.0, 4.9, 1.4, 0.2, GOLD, 6, 1.6, 0.5, 1);
      crate(B, -8.4, zc - sz * 4.4, 1.8, 0, GOLD);
      crate(B, 8.4, zc - sz * 4.4, 1.8, 0, GOLD);
    });
    // high floating decoration islands with sky crystals (out of the way)
    [[-24, -27, 5.5, 5.5, 6.2, CY], [24, 27, 5.5, 5.5, 6.2, GOLD], [24, -27, 4.5, 4.5, 7.4, PURP], [-24, 27, 4.5, 4.5, 7.4, GOLD]].forEach(function (d) {
      bx(B, d[0], d[1], d[2], d[3], 0.9, WHT, 0, d[4] - 0.9, 0.5);
      bx(B, d[0], d[1], d[2] + 0.4, d[3] + 0.4, 0.22, GOLD, 6, d[4] - 0.22, 0.5, 1);
      bx(B, d[0], d[1], d[2] * 0.5, d[3] * 0.5, 1.6, STONE, 0, d[4] - 2.5, 0.5);
      bx(B, d[0], d[1], 1.2, 1.2, 1.3, d[5], 6, d[4], 0.5, 1);
    });
    var pads = [
      { x: -4.6, z: 10.2, r: 1.3, power: 17.0, color: GOLD }, { x: 4.6, z: -10.2, r: 1.3, power: 17.0, color: GOLD },
      { x: -10.2, z: -4.6, r: 1.3, power: 17.0, color: CY }, { x: 10.2, z: 4.6, r: 1.3, power: 17.0, color: CY },
      { x: 0, z: -35.0, r: 1.3, power: 18.0, color: CY }, { x: 0, z: 35.0, r: 1.3, power: 18.0, color: GOLD }
    ];
    addPads(B, pads, '#8ea4c8');
    return {
      id: 'skycastle', name: '구름 성채', sub: 'SKY CASTLE', tag: '하늘 섬 · 황금 다리 · 중앙 성채', biome: '하늘 성채',
      desc: '84m 하늘에 떠 있는 다섯 섬의 성채. 황금 다리와 중앙 구름 성채, 발밑이 구름 낭떠러지라 떨어지면 즉사한다!',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      killY: -6, voidFall: true,
      navWalk: [
        { x: 0, z: 0, w: 24, d: 24 }, { x: -31.5, z: 0, w: 21, d: 24 }, { x: 31.5, z: 0, w: 21, d: 24 },
        { x: 0, z: -29, w: 26, d: 18 }, { x: 0, z: 29, w: 26, d: 18 },
        { x: -16.5, z: 0, w: 9.8, d: 3.8 }, { x: 16.5, z: 0, w: 9.8, d: 3.8 },
        { x: 0, z: -16.0, w: 3.8, d: 9.0 }, { x: 0, z: 16.0, w: 3.8, d: 9.0 }
      ],
      sky: { top: '#2e96ff', horizon: '#f6fdff', stars: 0, clouds: 1.0, sun: [0.68, 0.85], sunCol: '#fffbe8', sunPow: 2.05 },
      fog: { color: '#f2fbff', density: 0.0009 }, light: [0.52, 0.96, 0.24],
      mini: { floor: '#f2f8ff', wall: '#ffd34d', pad: '#ffd34d', accent: '#7df6ff' }
    };
  }

  /* ============================== 23. SAKURA (벚꽃 정원) ============================== */
  function buildSakura() {
    var B = [], half = 40, H = 9;
    var STONE = '#e9e2cf', PATH = '#d8cfb8', WOOD = '#a9744a', WOOD2 = '#7a4f30', RED = '#d9382f', REDD = '#8f231f', INK2 = '#2a2a33';
    var PINK = '#ff9ec4', PINK2 = '#ffb7d5', PINK3 = '#ffd1e3', MOSS = '#9cc47f', WATER = '#3fc9c4', LEAF = '#4f9e5e';
    shell(B, half, H, { floor: STONE, floorTile: 12, floorUv: 0.3, wall: '#b98a5e', wallTile: 2, cap: '#5a3a26', trim: '#ff86b0', wallUv: 0.45 });
    // soft moss garden beds + cross stone paths
    [[-24, -20, 16, 12], [24, 20, 16, 12], [-24, 20, 16, 12], [24, -20, 16, 12], [0, -26, 22, 10]].forEach(function (g) {
      bx(B, g[0], g[1], g[2], g[3], 0.04, MOSS, 11, 0, 0.4);
    });
    bx(B, 0, 0, 76, 4.2, 0.035, PATH, 12, 0.01, 0.4);
    bx(B, 0, 0, 4.2, 76, 0.035, PATH, 12, 0.01, 0.4);
    // stone courtyard ring + central medallion
    bx(B, 0, 0, 15, 15, 0.03, '#efe8d8', 12, 0.03, 0.35);
    ringOf(B, 0, 0, 6.4, 12, 0.5, 0.12, '#c9bfa6', 1, null, 0.2);
    // ===== koi pond (north of center) with stone rim + water ripples =====
    bx(B, 0, 15, 18, 12, 0.16, WATER, 13, 0, 0.5);
    bx(B, 0, 15, 18.8, 0.7, 0.55, '#b9b3a3', 0, 0, 0.5); // rim N
    bx(B, 0, 9, 18.8, 0.7, 0.55, '#b9b3a3', 0, 0, 0.5);   // rim S (bridge cuts through visually)
    bx(B, -9.0, 15, 0.7, 12.8, 0.55, '#b9b3a3', 0, 0, 0.5);
    bx(B, 9.0, 15, 0.7, 12.8, 0.55, '#b9b3a3', 0, 0, 0.5);
    // lily pads + glowing koi accents
    [[-5.4, 12.4], [5.2, 17.6], [-3.6, 18.2], [4.6, 11.8], [6.6, 15.6]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.3, 1.3, 0.06, i % 2 ? LEAF : '#6fbf74', 11, 0.16, 0.5);
    });
    [[-1.8, 14.0], [2.6, 16.8], [-5.6, 16.6], [5.8, 13.6]].forEach(function (p, i) {
      bx(B, p[0], p[1], 0.7, 0.28, 0.08, i % 2 ? '#ff7a3d' : '#ffd34d', 6, 0.18, 0.5, 1);
    });
    // ===== wooden arched bridge over the koi pond (walks N-S at x = 0) =====
    var deck = [[8.4, 0.42], [10.0, 0.78], [11.6, 1.06], [13.2, 1.2], [14.8, 1.2], [16.4, 1.06], [18.0, 0.78], [19.6, 0.42]];
    deck.forEach(function (d) {
      bx(B, 0, d[0], 2.8, 1.7, d[1], WOOD, 2, 0, 0.6);
      bx(B, 0, d[0], 2.9, 1.74, 0.1, WOOD2, 2, d[1], 0.5);
      [-1, 1].forEach(function (s) {
        bx(B, s * 1.36, d[0], 0.16, 0.16, 0.9, RED, 0, d[1] + 0.05, 0.5);
        bx(B, s * 1.36, d[0], 0.2, 1.74, 0.14, RED, 0, d[1] + 0.95, 0.5);
      });
    });
    // ===== crimson torii gates =====
    function torii(cx, cz, along, span, h, th) {
      arch(B, cx, cz, along, span, h, th, RED, 0, INK2);
      if (along === 'x') {
        bx(B, cx, cz, span + th + 1.0, th + 0.3, 0.42, REDD, 0, h + 0.85, 0.5);
        bx(B, cx, cz, span + th + 1.3, th + 0.42, 0.2, INK2, 1, h + 1.27, 0.5);
        bx(B, cx, cz, span * 0.5, th * 0.6, 0.5, REDD, 0, h + 0.3, 0.5);
      } else {
        bx(B, cx, cz, th + 0.3, span + th + 1.0, 0.42, REDD, 0, h + 0.85, 0.5);
        bx(B, cx, cz, th + 0.42, span + th + 1.3, 0.2, INK2, 1, h + 1.27, 0.5);
        bx(B, cx, cz, th * 0.6, span * 0.5, 0.5, REDD, 0, h + 0.3, 0.5);
      }
    }
    torii(0, 7.2, 'x', 8.4, 5.4, 0.68);     // grand gate before the bridge
    torii(0, 22.6, 'x', 7.2, 4.8, 0.6);     // shrine-side gate beyond the pond
    torii(0, -13.5, 'x', 6.4, 4.4, 0.55);   // south gate
    torii(-21, 0, 'z', 5.8, 4.6, 0.58);     // west lane gate
    torii(21, 0, 'z', 5.8, 4.6, 0.58);      // east lane gate
    // ===== shrine terrace (north end) =====
    bx(B, 0, 31.5, 24, 13, 0.5, '#cdbf9f', 12, 0, 0.4);
    bx(B, 0, 25.2, 24, 0.8, 0.7, '#b9b3a3', 0, 0, 0.5);
    bx(B, 0, 31.5, 12, 6.4, 4.6, '#c25b3f', 2, 0.5, 0.5);
    bx(B, 0, 31.5, 13.6, 8.0, 0.9, INK2, 1, 5.1, 0.5);
    bx(B, 0, 31.5, 10.0, 5.2, 0.6, '#3a2a2f', 1, 6.0, 0.5);
    bx(B, 0, 28.26, 2.4, 0.24, 3.0, '#7a2f28', 2, 0.5, 0.5);
    bx(B, 0, 28.24, 1.5, 0.14, 2.2, '#ffe9b8', 6, 0.6, 0.5, 1);
    bx(B, -4.0, 28.3, 1.4, 0.14, 1.4, '#ffe9b8', 6, 2.4, 0.5, 1);
    bx(B, 4.0, 28.3, 1.4, 0.14, 1.4, '#ffe9b8', 6, 2.4, 0.5, 1);
    bx(B, 0, 35.2, 9.0, 1.2, 1.0, '#c9a37a', 2, 0.5, 0.5);
    // ===== sakura canopy trees (pink layered crowns) =====
    function sakuraTree(x, z, s) {
      s = s || 1;
      bx(B, x, z, 0.75 * s, 0.75 * s, 2.9 * s, '#7a5330', 2, 0, 0.7);
      bx(B, x, z, 4.8 * s, 4.8 * s, 1.5 * s, PINK, 11, 2.6 * s, 0.5);
      bx(B, x, z, 3.6 * s, 3.6 * s, 1.3 * s, PINK2, 11, 4.0 * s, 0.5);
      bx(B, x, z, 2.2 * s, 2.2 * s, 1.1 * s, PINK3, 11, 5.2 * s, 0.5);
      bx(B, x + 1.6 * s, z - 1.2 * s, 2.2 * s, 2.2 * s, 1.0 * s, PINK2, 11, 3.2 * s, 0.5);
      bx(B, x - 1.5 * s, z + 1.3 * s, 2.0 * s, 2.0 * s, 1.0 * s, PINK, 11, 3.0 * s, 0.5);
    }
    [[-14, 30, 1.15], [14, 30, 1.15], [-27, 12, 1.05], [27, 12, 1.05], [-27, -12, 1.05], [27, -12, 1.05],
     [-15, -22, 1.1], [15, -22, 1.1], [-30, 27, 1.0], [30, 27, 1.0], [-30, -27, 1.0], [30, -27, 1.0], [0, -30, 1.1], [-16.5, 12, 0.85], [16.5, 12, 0.85]].forEach(function (t) { sakuraTree(t[0], t[1], t[2]); });
    // ===== stone lanterns (glowing warm light) =====
    function lantern(x, z) {
      bx(B, x, z, 0.75, 0.75, 0.45, '#a9a291', 0, 0, 0.5);
      bx(B, x, z, 0.42, 0.42, 1.5, '#bdb6a4', 0, 0.45, 0.5);
      bx(B, x, z, 0.8, 0.8, 0.5, '#ffe9b8', 6, 1.95, 0.5, 1);
      bx(B, x, z, 1.05, 1.05, 0.18, '#8f897a', 0, 2.45, 0.5);
      bx(B, x, z, 0.5, 0.5, 0.25, '#a9a291', 0, 2.63, 0.5);
    }
    [[-5.4, 5.2], [5.4, 5.2], [-5.4, -5.2], [5.4, -5.2], [-11, 21], [11, 21], [-30, 3], [30, 3], [-6, -20], [6, -20], [0, 27.6]].forEach(function (p) { lantern(p[0], p[1]); });
    // ===== low mossy stone walls & wooden crates (cover) =====
    [[-13, -8, 5.4, 1.3], [13, 8, 5.4, 1.3], [8, -13, 1.3, 5.4], [-8, 13, 1.3, 5.4],
     [-22, -4, 1.3, 4.6], [22, 4, 1.3, 4.6], [-18, 4, 4.6, 1.3], [18, -4, 4.6, 1.3],
     [-32, 20, 4.4, 1.3], [32, -20, 4.4, 1.3]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.45, '#9aa892', 12, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.22, MOSS, 11, 1.45, 0.5);
    });
    [[-19, -18], [19, 18], [19, -18], [-19, 18], [-24, 8], [24, -8]].forEach(function (p, i) {
      crate(B, p[0], p[1], 1.8, 0, i % 2 ? '#c9a37a' : '#b98a5e');
      if (i % 2 === 0) crate(B, p[0], p[1], 1.4, 1.8, '#d9b98f');
    });
    // drifting petal accents scattered over the courtyard (tiny glowing pink flakes)
    for (var pi = 0; pi < 46; pi++) {
      var px = ((pi * 7919) % 72) - 36, pz = ((pi * 104729) % 68) - 34;
      bx(B, px, pz, 0.42, 0.3, 0.035, pi % 3 === 0 ? PINK3 : PINK2, 6, 0.05 + (pi % 4) * 0.015, 0.5, 1);
    }
    var pads = [
      { x: -13, z: 13, r: 1.3, power: 16.5, color: PINK }, { x: 13, z: -13, r: 1.3, power: 16.5, color: PINK },
      { x: 13, z: 13, r: 1.3, power: 16.5, color: '#7df6ff' }, { x: -13, z: -13, r: 1.3, power: 16.5, color: '#7df6ff' }
    ];
    addPads(B, pads, '#8a7a5c');
    return {
      id: 'sakura', name: '벚꽃 정원', sub: 'SAKURA GARDEN', tag: '도리이 · 연못 아치교 · 벚꽃 나무', biome: '벚꽃 정원',
      desc: '80m 봄날의 벚꽃 정원. 진홍빛 도리이 문과 잉어 연못 위 아치교, 분홍 벚꽃 수관과 따뜻한 석등이 가득하다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#5cb4ff', horizon: '#ffe3ee', stars: 0, clouds: 0.65, sun: [0.52, 0.84], sunCol: '#fff7ea', sunPow: 1.95 },
      fog: { color: '#ffeaf1', density: 0.0014 }, light: [0.48, 0.94, 0.26],
      mini: { floor: '#dce7d2', wall: '#d9382f', pad: '#ff8fb5', accent: '#ff9ec4' }
    };
  }

  /* ============================== 24. NEONCITY (네온 시티) ============================== */
  function buildNeoncity() {
    var B = [], half = 40, H = 11;
    var NAVY = '#2d3a66', NAVY2 = '#3a4a80', DARK = '#1c2444', INKD = '#141a30';
    var CY = '#39e6ff', MAG = '#ff3bd4', YEL = '#ffe066', PUR = '#b26bff', GRN = '#3dffb0', WHT = '#f2f7ff';
    shell(B, half, H, { floor: '#2a3358', floorTile: 14, floorUv: 0.32, wall: '#1c2444', wallTile: 8, cap: '#0e1428', trim: MAG, wallUv: 0.5 });
    // neon street grid (cyan / magenta / yellow glowing lanes)
    [[0, 'z', YEL], [-10, 'z', CY], [10, 'z', MAG], [-20, 'z', CY], [20, 'z', MAG]].forEach(function (L) {
      bx(B, L[0], 0, 0.26, 76, 0.05, L[2], 6, 0.01, 0.5, 1);
    });
    [[0, 'x', YEL], [-10, 'x', CY], [10, 'x', MAG], [-20, 'x', CY], [20, 'x', MAG]].forEach(function (L) {
      bx(B, 0, L[0], 76, 0.26, 0.05, L[2], 6, 0.01, 0.5, 1);
    });
    // central hologram plaza
    bx(B, 0, 0, 12.4, 12.4, 0.04, NAVY2, 14, 0.02, 0.35);
    bx(B, 0, 0, 12.4, 0.3, 0.06, CY, 6, 0.04, 0.5, 1);
    bx(B, 0, 0, 0.3, 12.4, 0.06, CY, 6, 0.04, 0.5, 1);
    bx(B, 0, 0, 2.6, 2.6, 0.45, MAG, 6, 0.02, 0.5, 1);
    bx(B, 0, 0, 1.9, 1.9, 6.2, NAVY, 8, 0.45, 0.5);
    bx(B, 0, 0, 2.1, 2.1, 0.45, CY, 6, 1.7, 0.5, 1);
    bx(B, 0, 0, 2.1, 2.1, 0.45, MAG, 6, 3.4, 0.5, 1);
    bx(B, 0, 0, 2.1, 2.1, 0.45, CY, 6, 5.0, 0.5, 1);
    bx(B, 0, 0, 1.6, 1.6, 1.1, WHT, 6, 6.65, 0.5, 1);
    bx(B, 0, 0, 0.7, 0.7, 1.2, MAG, 6, 7.75, 0.5, 1);
    // ---- towers: rooftop decks at y = 5.6 (reached by pulsing jump pads + skybridges) ----
    function tower(x, z, w, face, sign) {
      bx(B, x, z, w, w, 5.6, NAVY, 8, 0, 0.5);
      for (var wy = 1.1; wy < 5.0; wy += 1.5) {
        bx(B, x, z - w / 2 - 0.06, w * 0.66, 0.12, 0.36, face, 6, wy, 0.5, 1);
        bx(B, x, z + w / 2 + 0.06, w * 0.66, 0.12, 0.36, face, 6, wy, 0.5, 1);
        bx(B, x - w / 2 - 0.06, z, 0.12, w * 0.66, 0.36, face, 6, wy, 0.5, 1);
        bx(B, x + w / 2 + 0.06, z, 0.12, w * 0.66, 0.36, face, 6, wy, 0.5, 1);
      }
      // glowing neon border around the walkable rooftop deck (flat strips, 0.08 high)
      bx(B, x, z - w / 2 + 0.15, w, 0.3, 0.08, face, 6, 5.6, 0.5, 1);
      bx(B, x, z + w / 2 - 0.15, w, 0.3, 0.08, face, 6, 5.6, 0.5, 1);
      bx(B, x - w / 2 + 0.15, z, 0.3, w, 0.08, face, 6, 5.6, 0.5, 1);
      bx(B, x + w / 2 - 0.15, z, 0.3, w, 0.08, face, 6, 5.6, 0.5, 1);
      // sign panel + antenna mast in corners (leaves the deck walkable)
      bx(B, x - w / 2 + 0.3, z - w / 2 + 0.3, 0.3, 0.3, 2.6, '#0e1428', 1, 5.6, 0.5);
      bx(B, x - w / 2 + 0.3, z - w / 2 + 0.3, 0.55, 0.55, 0.35, face, 6, 8.2, 0.5, 1);
      bx(B, x + w / 2 - 0.3, z + w / 2 - 0.3, 0.25, 0.25, 1.5, '#0e1428', 1, 5.6, 0.5);
      bx(B, x + w / 2 - 0.3, z + w / 2 - 0.3, 0.5, 0.5, 0.32, sign, 6, 7.1, 0.5, 1);
    }
    // 4 inner towers (±13, ±13)
    tower(-13, -13, 4.6, CY, YEL); tower(13, -13, 4.6, MAG, PUR); tower(-13, 13, 4.6, MAG, CY); tower(13, 13, 4.6, CY, MAG);
    // 8 outer roof-deck towers (±13, ±29) and (±29, ±13)
    tower(-13, -29, 8, CY, MAG); tower(13, -29, 8, MAG, CY); tower(-13, 29, 8, MAG, CY); tower(13, 29, 8, CY, MAG);
    tower(-29, -13, 8, CY, YEL); tower(-29, 13, 8, MAG, PUR); tower(29, -13, 8, MAG, CY); tower(29, 13, 8, CY, YEL);
    // skybridges (deck top y = 5.6) joining inner roofs to outer roof decks
    function skybridge(cx, cz, w, d, col) {
      bx(B, cx, cz, w, d, 0.4, NAVY2, 14, 5.2, 0.4);
      if (d > w) {
        bx(B, cx - w / 2 + 0.12, cz, 0.14, d, 0.7, col, 6, 5.6, 0.5, 1);
        bx(B, cx + w / 2 - 0.12, cz, 0.14, d, 0.7, col, 6, 5.6, 0.5, 1);
        // v13.0 — supports sit at the bridge ends (were at 26% → stood inside the jump pads at ±17.2)
        bx(B, cx, cz - (d * 0.5 - 0.45), 0.6, 0.6, 5.2, NAVY, 8, 0, 0.5);
        bx(B, cx, cz + (d * 0.5 - 0.45), 0.6, 0.6, 5.2, NAVY, 8, 0, 0.5);
      } else {
        bx(B, cx, cz - d / 2 + 0.12, w, 0.14, 0.7, col, 6, 5.6, 0.5, 1);
        bx(B, cx, cz + d / 2 - 0.12, w, 0.14, 0.7, col, 6, 5.6, 0.5, 1);
        bx(B, cx - (w * 0.5 - 0.45), cz, 0.6, 0.6, 5.2, NAVY, 8, 0, 0.5);
        bx(B, cx + (w * 0.5 - 0.45), cz, 0.6, 0.6, 5.2, NAVY, 8, 0, 0.5);
      }
    }
    skybridge(-13, -20.1, 2.6, 9.8, CY); skybridge(13, -20.1, 2.6, 9.8, MAG);
    skybridge(-13, 20.1, 2.6, 9.8, MAG); skybridge(13, 20.1, 2.6, 9.8, CY);
    skybridge(-20.6, -13, 10.8, 2.6, CY); skybridge(-20.6, 13, 10.8, 2.6, MAG);
    skybridge(20.6, -13, 10.8, 2.6, MAG); skybridge(20.6, 13, 10.8, 2.6, CY);
    // tall backdrop skyline towers (decor, outside play lanes)
    [[-13, -37, 4.2, CY], [13, -37, 4.2, MAG], [-13, 37, 4.2, MAG], [13, 37, 4.2, CY],
     [-37, -13, 4.2, MAG], [-37, 13, 4.2, CY], [37, -13, 4.2, CY], [37, 13, 4.2, MAG]].forEach(function (t) {
      bx(B, t[0], t[1], t[2], t[2], 10.6, DARK, 8, 0, 0.5);
      bx(B, t[0], t[1], t[2] + 0.4, t[2] + 0.4, 0.3, t[3], 6, 10.6, 0.5, 1);
      for (var by = 1.6; by < 9.6; by += 1.9) {
        bx(B, t[0], t[1] - t[2] / 2 - 0.06, t[2] * 0.62, 0.12, 0.4, t[3], 6, by, 0.5, 1);
        bx(B, t[0], t[1] + t[2] / 2 + 0.06, t[2] * 0.62, 0.12, 0.4, t[3], 6, by, 0.5, 1);
        bx(B, t[0] - t[2] / 2 - 0.06, t[1], 0.12, t[2] * 0.62, 0.4, t[3], 6, by, 0.5, 1);
        bx(B, t[0] + t[2] / 2 + 0.06, t[1], 0.12, t[2] * 0.62, 0.4, t[3], 6, by, 0.5, 1);
      }
      bx(B, t[0], t[1], 1.0, 1.0, 1.6, YEL, 6, 10.9, 0.5, 1);
    });
    // glowing billboards on the perimeter walls
    var BILL = [CY, MAG, YEL, PUR, GRN];
    for (var bi = 0; bi < 5; bi++) {
      var bxp = -28 + bi * 14;
      bx(B, bxp, -(half - 1.0), 9.2, 0.2, 3.0, BILL[bi % 5], 6, 5.6, 0.5, 1);
      bx(B, bxp, (half - 1.0), 9.2, 0.2, 3.0, BILL[(bi + 2) % 5], 6, 5.6, 0.5, 1);
      if (Math.abs(bxp) > 1) {
        bx(B, -(half - 1.0), bxp, 0.2, 9.2, 3.0, BILL[(bi + 1) % 5], 6, 5.6, 0.5, 1);
        bx(B, (half - 1.0), bxp, 0.2, 9.2, 3.0, BILL[(bi + 3) % 5], 6, 5.6, 0.5, 1);
      }
    }
    // ground cover — neon-lit barriers & crates
    [[-6.8, -8.0, 4.6, 1.2, CY], [6.8, 8.0, 4.6, 1.2, MAG], [8.0, -6.8, 1.2, 4.6, MAG], [-8.0, 6.8, 1.2, 4.6, CY],
     [-22, 4.6, 1.2, 5.2, PUR], [22, -4.6, 1.2, 5.2, PUR], [4.6, 22, 5.2, 1.2, GRN], [-4.6, -22, 5.2, 1.2, GRN],
     [-24.5, -7.5, 4.2, 1.2, YEL], [24.5, 7.5, 4.2, 1.2, YEL], [-6.0, 26, 4.6, 1.2, CY], [6.0, -26, 4.6, 1.2, MAG]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.5, NAVY, 8, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.18, c[4], 6, 1.5, 0.5, 1);
    });
    [[-18, 8], [18, -8], [8, 18], [-8, -18], [-30, 24], [30, -24], [-23, -22], [23, 22]].forEach(function (p, i) {
      crate(B, p[0], p[1], 1.8, 0, i % 2 ? '#3a4a80' : '#2d3a66');
      if (i % 3 === 0) crate(B, p[0], p[1], 1.4, 1.8, [CY, MAG, YEL][i % 3]);
    });
    var pads = [
      { x: -13, z: 17.2, r: 1.3, power: 16.5, color: MAG }, { x: 13, z: -17.2, r: 1.3, power: 16.5, color: CY },
      { x: 17.2, z: 13, r: 1.3, power: 16.5, color: CY }, { x: -17.2, z: -13, r: 1.3, power: 16.5, color: MAG },
      { x: 13, z: 17.2, r: 1.3, power: 16.5, color: CY }, { x: -13, z: -17.2, r: 1.3, power: 16.5, color: MAG },
      { x: -17.2, z: 13, r: 1.3, power: 16.5, color: CY }, { x: 17.2, z: -13, r: 1.3, power: 16.5, color: MAG }
    ];
    addPads(B, pads, '#3a4a80');
    return {
      id: 'neoncity', name: '네온 시티', sub: 'NEON CITY', tag: '네온 빌딩 · 스카이브리지 · 점프패드', biome: '네온 시티',
      desc: '80m 사이버펑크 황혼의 옥상 도시. 시안·마젠타 빌보드와 12개 타워, 하늘을 잇는 스카이브리지와 점프패드가 번쩍인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#1a0e55', horizon: '#ff6fb6', stars: 0.8, clouds: 0.2, sun: [0.5, 0.74], sunCol: '#ffd1ee', sunPow: 1.62 },
      fog: { color: '#2c124c', density: 0.0013 }, light: [0.46, 0.92, 0.32],
      mini: { floor: '#2a3358', wall: '#39e6ff', pad: '#ff3bd4', accent: '#ffe066' }
    };
  }

  /* ============================== TRAINING RANGE ============================== */
  function buildTraining() {
    var B = [];
    B.push(b(0, 0, 64, 30, 0.2, '#e9eef4', 7, -0.2, 0.25));
    B.push(b(0, -15, 66, 1.2, 5.2, '#dbe3ed', 0, 0, 0.45));
    B.push(b(0, 15, 66, 1.2, 5.2, '#dbe3ed', 0, 0, 0.45));
    B.push(b(-32, 0, 1.2, 31, 5.2, '#dbe3ed', 0, 0, 0.45));
    B.push(b(32, 0, 1.2, 31, 5.2, '#dbe3ed', 0, 0, 0.45));
    var dm = [-16, -10, -4, 4, 12, 20, 28];
    dm.forEach(function (x, i) {
      B.push(b(x, 0, 0.22, 28, 0.03, i % 2 ? '#FF8A3D' : '#00C2FF', 6, 0, 0.5, 1));
      [-1, 1].forEach(function (s) {
        B.push(b(x, s * 12.5, 0.5, 0.5, 2.6, '#5d6f88', 1, 0, 0.6));
        B.push(b(x, s * 12.5, 0.62, 0.62, 0.3, '#00E5FF', 6, 2.6, 0.5, 1));
      });
    });
    B.push(b(-14, -7.2, 4.6, 0.7, 1.0, '#c2cedd', 0, 0, 0.6));
    B.push(b(-14, 7.2, 4.6, 0.7, 1.0, '#c2cedd', 0, 0, 0.6));
    B.push(b(0, -8.6, 0.7, 3.2, 1.0, '#c2cedd', 0, 0, 0.6));
    B.push(b(0, 8.6, 0.7, 3.2, 1.0, '#c2cedd', 0, 0, 0.6));
    B.push(b(14, -9.5, 3.4, 0.7, 1.0, '#c2cedd', 0, 0, 0.6));
    B.push(b(14, 9.5, 3.4, 0.7, 1.0, '#c2cedd', 0, 0, 0.6));
    [[-22, -10, 1.6], [-22, 10, 1.6], [24, -11, 1.7], [24, 11, 1.7], [24, -11, 1.7, 1.7], [24, 11, 1.7, 1.7]].forEach(function (c) {
      B.push(b(c[0], c[1], c[2], c[2], c[2], '#dd9b54', 2, c[3] || 0, 0.85));
    });
    B.push(b(30.6, 0, 0.4, 22, 4.4, '#2a3b52', 1, 0, 0.4));
    B.push(b(30.3, 0, 0.3, 6, 6, '#f4f7fb', 13, 0, 0.16));
    var pads = [];
    var spawns = { 0: [{ x: -25, z: 0, yaw: Math.PI / 2 }], 1: [] };
    var targets = [
      { x: -14, z: -3.0, range: 11, type: 'static' },
      { x: -14, z: 3.0, range: 11, type: 'static' },
      { x: -6, z: 0, range: 19, type: 'strafe', amp: 4.6, speed: 2.4 },
      { x: -1, z: -4.4, range: 24, type: 'static' },
      { x: -1, z: 4.4, range: 24, type: 'static' },
      { x: 6, z: 0, range: 31, type: 'strafe', amp: 5.4, speed: 3.3 },
      { x: 13, z: -3.4, range: 38, type: 'static' },
      { x: 13, z: 3.4, range: 38, type: 'static' },
      { x: 20, z: 0, range: 45, type: 'strafe', amp: 4.2, speed: 4.0 },
      /* v11.0 training 2.0 — left-right sweeping targets */
      { x: -9, z: 0, range: 16, type: 'sweep', amp: 5.2, speed: 2.2 },
      { x: 10, z: 0, range: 35, type: 'sweep', amp: 5.8, speed: 2.8 },
      { x: 17, z: 2.6, range: 42, type: 'sweep', amp: 4.2, speed: 3.6 }
    ];
    return {
      id: 'training', name: '사격 훈련장', sub: 'TRAINING RANGE', tag: '60초 에임 챌린지',
      desc: '정지·이동 표적을 60초 동안 최대한 정확하고 빠르게 격파하라.',
      size: 64, half: 32, height: 5.2, boxes: B, pads: pads, spawns: spawns, targets: targets,
      markers: dm.map(function (x) { return { x: x, range: Math.round(x + 25) }; }),
      sky: { top: '#3a96f2', horizon: '#e6f6ff', stars: 0, clouds: 0.9, sun: [0.5, 0.9], sunCol: '#fffbe8', sunPow: 2.0 },
      fog: { color: '#e8f6ff', density: 0.0028 }, light: [0.4, 0.88, 0.28],
      mini: { floor: '#cfe3f5', wall: '#9fd8ff', pad: '#00E5FF', accent: '#ff8a3d' }
    };
  }


  /* ============================== 25. PIRATESHIP (해적선) ============================== */
  function buildPirateship() {
    var B = [], half = 40, H = 9;
    var DECK = '#b9834f', DECK2 = '#a87444', WOOD = '#7a4f30', WOODL = '#c9975d', GOLD = '#d4a24a', GOLD2 = '#ffd34d';
    var SAIL = '#f4f8fb', SAIL2 = '#dfe9f2', ROPE = '#e8d7b0';
    shell(B, half, H, { floor: DECK, floorTile: 2, floorUv: 0.42, wall: WOOD, wallTile: 2, cap: GOLD, trim: GOLD2, wallUv: 0.5 });
    // deck plank seams + gunwale trim
    for (var pz = -32; pz <= 32; pz += 8) bx(B, 0, pz, 76, 0.22, 0.03, DECK2, 2, 0.01, 0.5);
    bx(B, 0, 0, 64, 1.2, 0.05, WOODL, 2, 0.02, 0.45);
    // cabin at the stern (north, -z)
    bx(B, 0, -34.5, 22, 8.5, 4.4, WOODL, 2, 0, 0.5);
    bx(B, 0, -34.5, 23, 9.5, 0.5, WOOD, 2, 4.4, 0.5);
    bx(B, 0, -34.5, 12, 0.4, 1.0, GOLD, 6, 0.55, 0.5, 1);
    bx(B, 0, -30.2, 4.6, 0.3, 3.3, '#3a2a22', 1, 0, 0.5);
    bx(B, 0, -30.1, 3.4, 0.14, 2.5, '#ffe9b8', 6, 0.35, 0.5, 1);
    bx(B, -7.5, -30.15, 2.0, 0.14, 1.4, '#ffe9b8', 6, 2.0, 0.5, 1);
    bx(B, 7.5, -30.15, 2.0, 0.14, 1.4, '#ffe9b8', 6, 2.0, 0.5, 1);
    arch(B, 0, -29.2, 'x', 5.4, 4.2, 0.7, GOLD, 2, GOLD2);
    // ship's wheel on the cabin front
    bx(B, 0, -30.25, 1.9, 0.3, 1.9, GOLD, 6, 1.0, 0.5, 1);
    bx(B, 0, -30.45, 0.7, 0.3, 0.7, WOOD, 2, 1.6, 0.5);
    // three masts (feature: curved mast + billowing white sails)
    [[0, -12, 9.0, 1.0], [0, 10, 9.0, 1.06], [0, 27, 6.4, 0.86]].forEach(function (m) {
      feat(B, { t: 'mast', x: m[0], z: m[1], h: m[2], s: m[3] });
      bx(B, m[0], m[1], 1.25 * m[3], 1.25 * m[3], m[2], WOOD, 2, 0, 0.6);
      bx(B, m[0], m[1], 0.34, 7.4 * m[3], 5.2, SAIL, 13, m[2] * 0.42, 0.4);
      bx(B, m[0], m[1] - 1.4 * m[3], 0.30, 4.4 * m[3], 3.1, SAIL2, 13, m[2] * 0.62, 0.4);
    });
    // crow's nests
    [[0, -12], [0, 10]].forEach(function (m) {
      bx(B, m[0], m[1], 2.2, 2.2, 0.5, GOLD, 6, 6.3, 0.5, 1);
    });
    // barrels (curved in mapdeco) + crates for cover
    [[-9, -7], [9, -7], [-9, 6], [9, 6], [-14, 16], [14, 16], [-14, -18], [14, -18]].forEach(function (p) {
      feat(B, { t: 'barrel', x: p[0], z: p[1], w: 1.25, d: 1.25, h: 1.35 });
      bx(B, p[0], p[1], 1.25, 1.25, 1.35, WOODL, 2, 0, 0.75);
    });
    [[-20, -2], [20, 2], [-20, 6], [20, -6], [-6, 20], [6, -20]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.9, 1.9, 1.5, i % 2 ? WOODL : DECK2, 2, 0, 0.6);
      if (i % 3 === 0) bx(B, p[0], p[1], 1.4, 1.4, 1.2, WOODL, 2, 1.5, 0.6);
    });
    // deck cannons along both sides (cylinders rendered by transform) + railings
    [[-26, -20], [-26, -6], [-26, 8], [-26, 22], [26, -20], [26, -6], [26, 8], [26, 22]].forEach(function (c) {
      bx(B, c[0], c[1], 2.0, 1.2, 0.9, '#3a4450', 1, 0, 0.6);
      bx(B, c[0] + (c[0] < 0 ? -0.9 : 0.9), c[1], 1.5, 0.5, 0.5, '#2a323c', 1, 0.42, 0.5);
    });
    // low side barriers (waist-high gunwale cover)
    [[-30, -2, 1.0, 9.0], [30, 2, 1.0, 9.0], [-12, 32, 9.0, 1.0], [12, 32, 9.0, 1.0], [-8, -24, 7.0, 1.0], [8, -24, 7.0, 1.0]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.3, WOODL, 2, 0, 0.6);
      bx(B, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.18, GOLD, 6, 1.3, 0.5, 1);
    });
    // golden compass rose medallion at the center of the deck
    feat(B, { t: 'ring', cx: 0, cz: 0, r: 6.2, n: 1, w: 0.55, h: 0.05, col: GOLD2, tile: 6, capCol: null, a0: 0 });
    bx(B, 0, 0, 8.4, 0.34, 0.05, GOLD, 6, 0.03, 0.5, 1);
    bx(B, 0, 0, 0.34, 8.4, 0.05, GOLD, 6, 0.03, 0.5, 1);
    bx(B, 0, 0, 2.0, 2.0, 0.09, GOLD2, 6, 0.03, 0.5, 1);
    var pads = [
      { x: -17, z: 14, r: 1.3, power: 16.5, color: GOLD2 }, { x: 17, z: -14, r: 1.3, power: 16.5, color: GOLD2 },
      { x: 17, z: 14, r: 1.3, power: 16.5, color: '#5eefff' }, { x: -17, z: -14, r: 1.3, power: 16.5, color: '#5eefff' }
    ];
    addPads(B, pads, '#8a6a44');
    return {
      id: 'pirateship', name: '해적선', sub: 'PIRATE SHIP', tag: '돛대 · 나무 통 · 황금 나침반', biome: '해적선',
      desc: '바다 위 대형 범선의 갑판. 흰 돛을 단 세 돛대와 선장실 아치, 나무 통, 황금 나침반과 푸른 수평선이 펼쳐진다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#2e9af0', horizon: '#dff5ff', stars: 0, clouds: 0.72, sun: [0.68, 0.8], sunCol: '#fff3d0', sunPow: 1.92 },
      fog: { color: '#d8f0ff', density: 0.0013 }, light: [0.5, 0.94, 0.26],
      mini: { floor: '#c9975d', wall: '#7a4f30', pad: '#ffd34d', accent: '#ffd34d' }
    };
  }

  /* ============================== 26. SPACE (우주 정거장) ============================== */
  function buildSpace() {
    var B = [], half = 40, H = 10;
    var HULL = '#c4d4e8', HULL2 = '#9fb4d2', STEEL = '#6f83a4', DARK = '#1c2742', CY = '#39e6ff', PUR = '#b26bff', WHT = '#eef6ff';
    shell(B, half, H, { floor: '#2f3c60', floorTile: 14, floorUv: 0.34, wall: HULL, wallTile: 8, cap: '#22335c', trim: CY, wallUv: 0.5 });
    // glowing corridor lanes + energy rings on the floor
    [[0, 76, 0.3, 76, CY], [-20, 0.26, 0.05, CY], [20, 76, 0.26, 0.05, PUR]].forEach(function (l, i) { });
    bx(B, 0, 0, 76, 0.28, 0.05, CY, 6, 0.01, 0.5, 1);
    bx(B, 0, 0, 0.28, 76, 0.05, CY, 6, 0.01, 0.5, 1);
    feat(B, { t: 'ring', cx: 0, cz: 0, r: 11.0, n: 1, w: 0.6, h: 0.06, col: CY, tile: 6, capCol: null, a0: 0 });
    feat(B, { t: 'ring', cx: 0, cz: 0, r: 6.6, n: 1, w: 0.4, h: 0.06, col: PUR, tile: 6, capCol: null, a0: 0 });
    // central reactor core (curved in mapdeco)
    bx(B, 0, 0, 2.6, 2.6, 5.4, STEEL, 14, 0, 0.5);
    bx(B, 0, 0, 1.6, 1.6, 0.4, HULL, 14, 0.0, 0.5);
    bx(B, 0, 0, 2.9, 2.9, 0.22, CY, 6, 2.2, 0.5, 1);
    bx(B, 0, 0, 2.9, 2.9, 0.22, PUR, 6, 4.2, 0.5, 1);
    // curved corridor arches (4 gates)
    arch(B, 0, -22, 'x', 6.6, 4.8, 0.62, HULL, 14, CY);
    arch(B, 0, 22, 'x', 6.6, 4.8, 0.62, HULL, 14, CY);
    arch(B, -22, 0, 'z', 6.6, 4.8, 0.62, HULL, 14, PUR);
    arch(B, 22, 0, 'z', 6.6, 4.8, 0.62, HULL, 14, PUR);
    // observation dome tower (northwest) + glass dome
    bx(B, 0, -31, 6.0, 6.0, 4.2, HULL, 14, 0, 0.5);
    bx(B, 0, -31, 7.0, 7.0, 0.4, CY, 6, 4.2, 0.5, 1);
    // glass cover panels + energy crates
    [[-9, -9, 4.6, 1.2], [9, 9, 4.6, 1.2], [9, -9, 1.2, 4.6], [-9, 9, 1.2, 4.6],
     [-24, 9, 1.2, 5.6], [24, -9, 1.2, 5.6], [9, 24, 5.6, 1.2], [-9, -24, 5.6, 1.2]].forEach(function (c, i) {
      bx(B, c[0], c[1], c[2], c[3], 1.5, DARK, 14, 0, 0.5);
      bx(B, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.16, i % 2 ? CY : PUR, 6, 1.5, 0.5, 1);
      bx(B, c[0], c[1], c[2] * 0.7, c[3] * 0.7, 0.10, '#6fd8ff', 13, 0.7, 0.4, 1);
    });
    [[-16, 22], [16, -22], [22, 16], [-22, -16], [-30, -20], [30, 20]].forEach(function (p, i) {
      crate(B, p[0], p[1], 1.8, 0, i % 2 ? HULL2 : STEEL);
      if (i % 2 === 0) crate(B, p[0], p[1], 1.3, 1.8, CY);
    });
    // side consoles / pods
    [[-31, 0, 3.0], [31, 0, 3.0], [0, 31, 3.0], [0, -14, 3.0]].forEach(function (p) {
      bx(B, p[0], p[1], 3.0, 3.0, 1.6, HULL2, 14, 0, 0.5);
      bx(B, p[0], p[1], 3.2, 3.2, 0.15, CY, 6, 1.6, 0.5, 1);
    });
    var pads = [
      { x: -12, z: 12, r: 1.35, power: 19.0, color: CY }, { x: 12, z: -12, r: 1.35, power: 19.0, color: CY },
      { x: 12, z: 12, r: 1.35, power: 19.0, color: PUR }, { x: -12, z: -12, r: 1.35, power: 19.0, color: PUR }
    ];
    addPads(B, pads, '#3a4a72');
    return {
      id: 'space', name: '우주 정거장', sub: 'SPACE STATION', tag: '지구 곡선 · 에너지 링 · 무중력 점프패드', biome: '우주 정거장',
      desc: '지구 곡선이 보이는 우주 돔 정거장. 발광 에너지 링과 곡선 코리더 아치, 강력한 무중력 점프패드, 별빛이 가득한 스카이가 반짝인다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#040a20', horizon: '#16326a', stars: 1.0, clouds: 0, sun: [0.5, 0.78], sunCol: '#9fc8ff', sunPow: 1.25 },
      fog: { color: '#0b1a3a', density: 0.0012 }, light: [0.4, 0.86, 0.4],
      mini: { floor: '#2f3c60', wall: '#c4d4e8', pad: '#39e6ff', accent: '#b26bff' }
    };
  }

  /* ============================== 27. CANDY (캔디 월드) ============================== */
  function buildCandy() {
    var B = [], half = 38, H = 9;
    var PINK = '#ffd9ea', PINK2 = '#ffb2d2', MINT = '#bff2e0', MINT2 = '#8fe3c6', CRM = '#fff4d8', CHOC = '#8a5a3c';
    var RED = '#ff5c8a', YEL = '#ffe066', BLU = '#8fd6ff', LIL = '#d6b8ff';
    shell(B, half, H, { floor: PINK, floorTile: 16, floorUv: 0.36, wall: MINT, wallTile: 16, cap: PINK2, trim: YEL, wallUv: 0.45 });
    // pastel checker plaza + cream cross paths
    bx(B, 0, 0, 72, 5.0, 0.035, CRM, 16, 0.01, 0.4);
    bx(B, 0, 0, 5.0, 72, 0.035, CRM, 16, 0.01, 0.4);
    bx(B, 0, 0, 13, 13, 0.03, MINT, 16, 0.02, 0.35);
    feat(B, { t: 'ring', cx: 0, cz: 0, r: 5.2, n: 1, w: 0.7, h: 0.05, col: PINK2, tile: 6, capCol: null, a0: 0 });
    // giant lollipop orchard (curved in mapdeco)
    [[-14, -14, 1.0, RED], [14, -14, 1.05, YEL], [-14, 14, 1.05, BLU], [14, 14, 1.0, LIL],
     [-26, -6, 0.95, RED], [26, 6, 0.95, YEL], [-6, 24, 0.9, LIL], [6, -24, 0.9, BLU],
     [-27, 22, 0.9, YEL], [27, -22, 0.9, RED], [22, 26, 0.85, BLU], [-22, -26, 0.85, LIL]].forEach(function (l) {
      feat(B, { t: 'lolli', x: l[0], z: l[1], s: l[2], col: l[3] });
      bx(B, l[0], l[1], 0.7, 0.7, 2.4 * l[2], '#fff4f8', 16, 0, 0.6);
      bx(B, l[0], l[1], 2.3 * l[2], 0.5, 2.3 * l[2], l[3], 6, 2.5 * l[2], 0.5, 1);
    });
    // donut arch gates
    arch(B, 0, -13, 'x', 8.6, 5.2, 0.95, PINK2, 16, YEL);
    arch(B, 0, 13, 'x', 8.6, 5.2, 0.95, MINT2, 16, RED);
    arch(B, -20, 0, 'z', 7.6, 4.8, 0.85, LIL, 16, YEL);
    arch(B, 20, 0, 'z', 7.6, 4.8, 0.85, BLU, 16, RED);
    // cupcake turrets (curved in mapdeco)
    [[-27, -27], [27, 27], [-27, 27], [27, -27]].forEach(function (p, i) {
      feat(B, { t: 'cupcake', x: p[0], z: p[1], col: [PINK2, MINT2, YEL, LIL][i] });
      bx(B, p[0], p[1], 4.6, 4.6, 4.6, CHOC, 16, 0, 0.5);
      bx(B, p[0], p[1], 5.0, 5.0, 0.3, CRM, 16, 4.6, 0.5);
    });
    // candy-cane barriers / wafer cover
    [[-8, -7, 4.4, 1.2], [8, 7, 4.4, 1.2], [7, -8, 1.2, 4.4], [-7, 8, 1.2, 4.4],
     [-22, 8, 1.2, 5.0], [22, -8, 1.2, 5.0], [8, 22, 5.0, 1.2], [-8, -22, 5.0, 1.2]].forEach(function (c, i) {
      bx(B, c[0], c[1], c[2], c[3], 1.45, i % 2 ? PINK2 : MINT2, 16, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.08, c[3] + 0.08, 0.2, CRM, 16, 1.45, 0.5);
    });
    [[-18, 0], [18, 0], [0, 18], [0, -18], [-24, -16], [24, 16]].forEach(function (p, i) {
      crate(B, p[0], p[1], 1.8, 0, i % 2 ? PINK2 : YEL);
      if (i % 2 === 0) crate(B, p[0], p[1], 1.4, 1.8, MINT);
    });
    var pads = [
      { x: -11, z: 11, r: 1.3, power: 16.5, color: RED }, { x: 11, z: -11, r: 1.3, power: 16.5, color: RED },
      { x: 11, z: 11, r: 1.3, power: 16.5, color: BLU }, { x: -11, z: -11, r: 1.3, power: 16.5, color: BLU }
    ];
    addPads(B, pads, '#f2b8d2');
    return {
      id: 'candy', name: '캔디 월드', sub: 'CANDY WORLD', tag: '롤리팝 가로수 · 도넛 아치 · 컵케이크 포탑', biome: '캔디 월드',
      desc: '파스텔 핑크와 민트빛 광장. 거대한 둥근 막대사탕 가로수와 도넛 아치, 컵케이크 포탑, 달콤한 구름 하늘이 반긴다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#6ed0ff', horizon: '#fff2fa', stars: 0, clouds: 1.0, sun: [0.5, 0.86], sunCol: '#fff2c8', sunPow: 1.86 },
      fog: { color: '#fff0f9', density: 0.0014 }, light: [0.5, 0.94, 0.26],
      mini: { floor: '#ffd9ea', wall: '#bff2e0', pad: '#ff5c8a', accent: '#ffe066' }
    };
  }

  /* ============================== 28. ANCIENT (고대 신전) ============================== */
  function buildAncient() {
    var B = [], half = 42, H = 10;
    var STONE = '#8f9b78', STONE2 = '#a9b492', MOSS = '#6f9c5c', MOSS2 = '#8fbf78', GOLDD = '#d9b23c', GOLD2 = '#ffe066';
    var WATER = '#3fb6d8', LEAF = '#3f8f5a';
    shell(B, half, H, { floor: STONE, floorTile: 12, floorUv: 0.34, wall: '#6f7f5e', wallTile: 12, cap: '#4f5c40', trim: GOLD2, wallUv: 0.5 });
    // mossy paths + central altar platform
    bx(B, 0, 0, 80, 4.6, 0.04, STONE2, 12, 0.01, 0.4);
    bx(B, 0, 0, 4.6, 80, 0.04, STONE2, 12, 0.01, 0.4);
    bx(B, 0, 0, 16, 16, 0.12, '#b8ad7f', 12, 0.02, 0.4);
    bx(B, 0, 0, 12, 12, 0.18, '#c9bd8c', 12, 0.12, 0.4);
    // golden altar + orb (curved in mapdeco)
    bx(B, 0, 0, 3.4, 3.4, 1.5, GOLDD, 6, 0.3, 0.5, 1);
    bx(B, 0, 0, 1.6, 1.6, 2.4, '#8a7a3c', 12, 1.8, 0.5);
    bx(B, 0, 0, 1.9, 1.9, 0.3, GOLD2, 6, 4.2, 0.5, 1);
    // ring of mossy temple columns (curved columns via feat ring)
    ringOf(B, 0, 0, 12.0, 8, 1.5, 6.6, '#9aa78a', 12, GOLDD, 0.4);
    // ruined archways
    arch(B, 0, -20, 'x', 7.4, 5.6, 0.85, '#a9b492', 12, GOLDD);
    arch(B, 0, 20, 'x', 7.4, 5.6, 0.85, '#a9b492', 12, GOLDD);
    arch(B, -23, 0, 'z', 6.8, 5.2, 0.78, '#a9b492', 12, GOLDD);
    arch(B, 23, 0, 'z', 6.8, 5.2, 0.78, '#a9b492', 12, GOLDD);
    arch(B, -26, -24, 'x', 5.2, 3.6, 0.7, '#8f9b78', 12, null);
    arch(B, 26, 24, 'x', 5.2, 3.6, 0.7, '#8f9b78', 12, null);
    // round tropical (palm) trees + mossy stones
    [[-30, -12, 1.1], [30, 12, 1.1], [-12, 30, 1.05], [12, -30, 1.05], [-31, 31, 1.0], [31, -31, 1.0], [-16, -31, 1.0], [16, 31, 1.0]].forEach(function (t) { palmTree(B, t[0], t[1], t[2]); });
    [[-9, -9, 4.4, 1.3], [9, 9, 4.4, 1.3], [9, -9, 1.3, 4.4], [-9, 9, 1.3, 4.4],
     [-22, 10, 1.3, 5.0], [22, -10, 1.3, 5.0], [10, 22, 5.0, 1.3], [-10, -22, 5.0, 1.3],
     [-34, 0, 3.0, 1.4], [34, 0, 3.0, 1.4]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.45, '#9aa78a', 12, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.2, MOSS, 12, 1.45, 0.5);
    });
    [[-19, 19], [19, -19], [19, 19], [-19, -19], [-27, 8], [27, -8]].forEach(function (p, i) {
      crate(B, p[0], p[1], 1.9, 0, i % 2 ? '#a9b492' : '#8f9b78');
      if (i % 2 === 0) crate(B, p[0], p[1], 1.4, 1.9, '#9aa78a');
    });
    // small sacred pond (visual pool) at the east side
    bx(B, 29, -20, 9, 7, 0.14, WATER, 13, 0, 0.5);
    bx(B, 29, -20, 10, 0.6, 0.45, '#b8ad7f', 12, 0, 0.5);
    bx(B, 29, -16, 10, 0.6, 0.45, '#b8ad7f', 12, 0, 0.5);
    bx(B, 24.2, -20, 0.6, 7.6, 0.45, '#b8ad7f', 12, 0, 0.5);
    bx(B, 33.8, -20, 0.6, 7.6, 0.45, '#b8ad7f', 12, 0, 0.5);
    var pads = [
      { x: -13, z: 13, r: 1.3, power: 16.5, color: GOLD2 }, { x: 13, z: -13, r: 1.3, power: 16.5, color: GOLD2 },
      { x: 13, z: 13, r: 1.3, power: 16.5, color: '#7df6ff' }, { x: -13, z: -13, r: 1.3, power: 16.5, color: '#7df6ff' }
    ];
    addPads(B, pads, '#8a8a6a');
    return {
      id: 'ancient', name: '고대 신전', sub: 'ANCIENT TEMPLE', tag: '이끼 기둥 · 무너진 아치 · 금빛 제단', biome: '고대 신전',
      desc: '이끼 낀 원통 신전 기둥과 무너진 아치문이 둘러싼 금빛 제단. 둥근 열대수와 폭포, 안개 낀 산맥이 신비롭게 펼쳐진다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#3fa3d6', horizon: '#dcf5e6', stars: 0, clouds: 0.5, sun: [0.42, 0.82], sunCol: '#fff2c4', sunPow: 1.95 },
      fog: { color: '#d8f0e0', density: 0.0020 }, light: [0.48, 0.92, 0.26],
      mini: { floor: '#8f9b78', wall: '#6f7f5e', pad: '#ffe066', accent: '#ffe066' }
    };
  }

  /* ============================== 29. GLACIER (빙하 수정 동굴) ============================== */
  function buildGlacier() {
    var B = [], half = 40, H = 10;
    var ICE = '#c4ecfb', ICE2 = '#7fd9f5', DEEP = '#1b4c74', CRY = '#5fe0ff', CRY2 = '#b7f6ff', SNOW = '#f2fbff', AUR = '#5fffc4', AUR2 = '#9d7bff';
    shell(B, half, H, { floor: ICE, floorTile: 12, floorUv: 0.3, wall: '#1b4c74', wallTile: 12, cap: '#e8f8ff', trim: '#6fe8ff', wallUv: 0.45 });
    // polar aurora ribbons glowing near the top of the walls
    bx(B, 0, -half + 1.15, 58, 0.3, 0.9, AUR, 6, 7.2, 0.5, 1);
    bx(B, 7, -half + 1.2, 42, 0.3, 0.7, AUR2, 6, 8.2, 0.5, 1);
    bx(B, -10, half - 1.15, 46, 0.3, 0.8, AUR2, 6, 7.6, 0.5, 1);
    bx(B, -half + 1.15, 4, 0.3, 38, 0.7, AUR, 6, 7.8, 0.5, 1);
    bx(B, half - 1.15, -4, 0.3, 38, 0.7, AUR, 6, 7.8, 0.5, 1);
    // central frozen lake (concentric ice sheets + glowing ring + cracks)
    bx(B, 0, 0, 22, 22, 0.05, '#8fdcf2', 4, 0, 0.3);
    bx(B, 0, 0, 20.4, 20.4, 0.04, '#c8f4ff', 4, 0.05, 0.34);
    bx(B, 0, 0, 14, 14, 0.03, ICE2, 4, 0.09, 0.4);
    bx(B, 0, 0, 0.35, 18, 0.03, SNOW, 6, 0.12, 0.5, 1);
    bx(B, 0, 0, 18, 0.35, 0.03, SNOW, 6, 0.12, 0.5, 1);
    ringOf(B, 0, 0, 8.4, 24, 0.42, 0.08, CRY, 6, null, 0.1);
    // central aurora crystal spire
    bx(B, 0, 0, 4.6, 4.6, 0.5, '#a9e8fb', 12, 0, 0.4);
    bx(B, 0, 0, 2.8, 2.8, 2.4, CRY, 12, 0.5, 0.5);
    bx(B, 0, 0, 1.9, 1.9, 2.4, CRY2, 12, 2.9, 0.5);
    bx(B, 0, 0, 1.0, 1.0, 2.2, '#ffffff', 6, 5.3, 0.5, 1);
    bx(B, 0, 0, 0.5, 0.5, 1.4, '#d9fbff', 6, 7.5, 0.5, 1);
    // 4 giant ice arches (north · south · west · east)
    arch(B, 0, -20, 'x', 11, 6.6, 1.3, '#8fe6fb', 12, '#eafcff');
    arch(B, 0, 20, 'x', 11, 6.6, 1.3, '#8fe6fb', 12, '#eafcff');
    arch(B, -20, 0, 'z', 11, 6.6, 1.3, '#8fe6fb', 12, '#eafcff');
    arch(B, 20, 0, 'z', 11, 6.6, 1.3, '#8fe6fb', 12, '#eafcff');
    // 8 crystal pillars (flanks + corners)
    [[-14, -14], [14, -14], [-14, 14], [14, 14], [-31, -30], [31, -30], [-31, 30], [31, 30]].forEach(function (p) {
      bx(B, p[0], p[1], 1.9, 1.9, 6.0, CRY, 12, 0, 0.5);
      bx(B, p[0], p[1], 2.5, 2.5, 0.4, '#eafcff', 6, 6.0, 0.5, 1);
    });
    // ice crystal cover walls (snow-dusted)
    [[-9, -9, 6.4, 1.3], [9, 9, 6.4, 1.3], [9, -9, 1.3, 6.4], [-9, 9, 1.3, 6.4],
     [-26, 6, 1.3, 6.0], [26, -6, 1.3, 6.0], [6, 26, 6.0, 1.3], [-6, -26, 6.0, 1.3],
     [-30, 16, 4.6, 1.3], [30, -16, 4.6, 1.3]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.5, '#9fe2f7', 12, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.2, SNOW, 11, 1.5, 0.5);
    });
    // frozen ponds (south-west & north-east corners) + a small ice geyser
    bx(B, -28, -22, 10, 8, 0.12, ICE2, 4, 0, 0.4);
    bx(B, 29, 21, 8, 7, 0.12, '#8fe6fb', 4, 0, 0.4);
    bx(B, 29, 21, 1.2, 1.2, 0.5, '#d9fbff', 6, 0.12, 0.5, 1);
    // snow-capped pines
    [[-33, -7], [-35, 10], [33, 7], [35, -10], [-16, 33], [16, -33], [-8, 34], [8, -34]].forEach(function (p, i) {
      treePine(B, p[0], p[1], 1.05 + (i % 3) * 0.12, '#2b6b5a', true);
    });
    // small crystal shard clusters
    [[-20, -30], [20, 30], [-34, -14], [34, 14], [-14, 20], [14, -20]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.4, 1.4, 1.8 + (i % 3) * 0.5, i % 2 ? CRY : AUR2, 12, 0, 0.5);
      bx(B, p[0], p[1], 0.7, 0.7, 1.2, '#ffffff', 6, 1.8, 0.5, 1);
    });
    var pads = [
      { x: 17, z: 17, r: 1.3, power: 17.0, color: CRY }, { x: -17, z: -17, r: 1.3, power: 17.0, color: CRY },
      { x: 17, z: -17, r: 1.3, power: 17.0, color: AUR2 }, { x: -17, z: 17, r: 1.3, power: 17.0, color: AUR2 }
    ];
    addPads(B, pads, '#2a5a7e');
    return {
      id: 'glacier', name: '빙하 수정 동굴', sub: 'GLACIER CRYSTAL CAVE', tag: '빙하 동굴 · 얼음 아치 · 오로라', biome: '빙하 동굴',
      desc: '80m 빙하 수정 동굴. 투명한 시안빛 얼음 아치와 결정 기둥, 중앙 오로라 수정 첨탑과 얼어붙은 호수가 극광 아래 빛난다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#0a1f4d', horizon: '#3fe0c8', stars: 0.95, clouds: 0.12, sun: [0.5, 0.3], sunCol: '#c8fbff', sunPow: 1.45 },
      fog: { color: '#123a58', density: 0.0016 }, light: [0.42, 0.9, 0.34],
      mini: { floor: '#bfeaff', wall: '#2a6e9e', pad: '#5fe0ff', accent: '#5fffc4' }
    };
  }

  /* ============================== 30. CYBERDOJO (사이버 도장) ============================== */
  function buildCyberdojo() {
    var B = [], half = 40, H = 11;
    var DARK = '#1b1238', LACQ = '#2a1d5e', RED = '#e2263c', REDD = '#8f1a2c', CY = '#2de2ff', YEL = '#ffe066', PUR = '#a06bff', ROOF = '#2e2a66', GOLD = '#f5c542', LANTERN = '#ffd98a', INK = '#140e2c';
    shell(B, half, H, { floor: '#241a4a', floorTile: 17, floorUv: 0.34, wall: '#160f33', wallTile: 8, cap: '#0c0820', trim: RED, wallUv: 0.45 });
    // neon floor grid (8m) with cyan axes and violet lanes
    for (var g = -32; g <= 32; g += 8) {
      var gc = (g % 16 === 0) ? CY : PUR;
      bx(B, g, 0, 0.22, 76, 0.05, gc, 6, 0.01, 0.5, 1);
      bx(B, 0, g, 76, 0.22, 0.05, gc, 6, 0.01, 0.5, 1);
    }
    // vertical neon strips on the four walls
    for (var s = -30; s <= 30; s += 10) {
      var sc = (Math.abs(s) % 20 === 10) ? CY : RED;
      bx(B, s, -(half - 1.0), 0.26, 0.24, 6.4, sc, 6, 1.5, 0.5, 1);
      bx(B, s, half - 1.0, 0.26, 0.24, 6.4, sc, 6, 1.5, 0.5, 1);
      bx(B, -(half - 1.0), s, 0.24, 0.26, 6.4, sc, 6, 1.5, 0.5, 1);
      bx(B, half - 1.0, s, 0.24, 0.26, 6.4, sc, 6, 1.5, 0.5, 1);
    }
    // central cyber dohyo ring (raised training platform)
    bx(B, 0, 0, 13, 13, 0.45, '#2c2066', 12, 0, 0.4);
    bx(B, 0, 0, 13.3, 13.3, 0.12, CY, 6, 0.45, 0.5, 1);
    bx(B, 0, 0, 11.0, 11.0, 0.08, '#3a2a80', 12, 0.45, 0.4);
    ringOf(B, 0, 0, 5.0, 20, 0.45, 0.1, '#ff3b55', 6, null, 0.1);
    // central holo training pillar
    bx(B, 0, 0, 1.8, 1.8, 8.4, LACQ, 8, 0.53, 0.5);
    bx(B, 0, 0, 2.2, 2.2, 0.5, CY, 6, 2.4, 0.5, 1);
    bx(B, 0, 0, 2.2, 2.2, 0.5, RED, 6, 4.6, 0.5, 1);
    bx(B, 0, 0, 2.2, 2.2, 0.5, CY, 6, 6.8, 0.5, 1);
    bx(B, 0, 0, 1.4, 1.4, 1.0, '#eaf6ff', 6, 8.93, 0.5, 1);
    // 4 giant neon torii gates (N · S · W · E)
    function toriiGate(cx, cz, along, span, h, th) {
      arch(B, cx, cz, along, span, h, th, RED, 0, INK);
      if (along === 'x') {
        bx(B, cx, cz, span + th + 1.0, th + 0.3, 0.42, REDD, 0, h + 0.85, 0.5);
        bx(B, cx, cz, span + th + 1.3, th + 0.42, 0.2, INK, 1, h + 1.27, 0.5);
        bx(B, cx, cz, span * 0.5, th * 0.6, 0.5, REDD, 0, h + 0.3, 0.5);
      } else {
        bx(B, cx, cz, th + 0.3, span + th + 1.0, 0.42, REDD, 0, h + 0.85, 0.5);
        bx(B, cx, cz, th + 0.42, span + th + 1.3, 0.2, INK, 1, h + 1.27, 0.5);
        bx(B, cx, cz, th * 0.6, span * 0.5, 0.5, REDD, 0, h + 0.3, 0.5);
      }
    }
    toriiGate(0, -24, 'x', 9.5, 6.6, 1.0);
    toriiGate(0, 24, 'x', 9.5, 6.6, 1.0);
    toriiGate(-24, 0, 'z', 9.5, 6.6, 1.0);
    toriiGate(24, 0, 'z', 9.5, 6.6, 1.0);
    // 4 corner pavilions with tiered tiled roofs (curved in mapdeco)
    [[-31, -31], [31, -31], [-31, 31], [31, 31]].forEach(function (p) {
      var x = p[0], z = p[1];
      bx(B, x, z, 8.4, 8.4, 0.35, '#3a1f4c', 12, 0, 0.4);
      [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]].forEach(function (o) {
        bx(B, x + o[0], z + o[1], 1.0, 1.0, 3.4, RED, 0, 0.35, 0.5);
      });
      bx(B, x, z, 9.8, 9.8, 0.45, ROOF, 8, 3.75, 0.45);
      bx(B, x, z, 7.6, 7.6, 0.55, '#3a367a', 8, 4.2, 0.45);
      bx(B, x, z, 5.0, 5.0, 0.6, ROOF, 8, 4.75, 0.45);
      bx(B, x, z, 2.4, 2.4, 0.5, '#3a367a', 8, 5.35, 0.45);
      bx(B, x, z, 3.0, 0.55, 0.32, GOLD, 6, 5.85, 0.5, 1);
      bx(B, x, z, 0.55, 3.0, 0.32, GOLD, 6, 5.85, 0.5, 1);
    });
    // 4 neon drum pillars (round via deco)
    [[-14, -14], [14, -14], [-14, 14], [14, 14]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.8, 1.8, 3.0, '#2a1d5e', 12, 0, 0.5);
      bx(B, p[0], p[1], 2.2, 2.2, 0.36, i % 2 ? CY : RED, 6, 3.0, 0.5, 1);
    });
    // laser-lacquer low barriers (neon top strip)
    [[-8, -8, 5.0, 1.3, CY], [8, 8, 5.0, 1.3, RED], [8, -8, 1.3, 5.0, RED], [-8, 8, 1.3, 5.0, CY],
     [-27, 14, 1.3, 6.0, PUR], [27, -14, 1.3, 6.0, PUR], [14, 27, 6.0, 1.3, YEL], [-14, -27, 6.0, 1.3, YEL]].forEach(function (c) {
      bx(B, c[0], c[1], c[2], c[3], 1.5, '#2b1b52', 12, 0, 0.55);
      bx(B, c[0], c[1], c[2] + 0.06, c[3] + 0.06, 0.2, c[4], 6, 1.5, 0.5, 1);
    });
    // floating night-sky lanterns (emissive orbs via deco)
    [[-18, -18], [18, -18], [-18, 18], [18, 18], [0, -11], [0, 11], [-11, 0], [11, 0]].forEach(function (p, i) {
      bx(B, p[0], p[1], 1.2, 1.2, 1.4, i % 3 === 0 ? RED : LANTERN, 6, 6.4 + (i % 3) * 0.5, 0.5, 1);
    });
    var pads = [
      { x: 17, z: 17, r: 1.3, power: 17.5, color: CY }, { x: -17, z: -17, r: 1.3, power: 17.5, color: CY },
      { x: 17, z: -17, r: 1.3, power: 17.5, color: RED }, { x: -17, z: 17, r: 1.3, power: 17.5, color: RED }
    ];
    addPads(B, pads, '#3a2a70');
    return {
      id: 'cyberdojo', name: '사이버 도장', sub: 'CYBER DOJO', tag: '붉은 도리이 · 네온 격자 · 기와 지붕', biome: '사이버 도장',
      desc: '80m 밤하늘 아래 사이버 도장. 붉은 토리이와 네온 격자 바닥, 전통 기와 곡선 지붕의 사각 누각과 등불이 빛난다.',
      size: half * 2, half: half, height: H, boxes: B, pads: pads, spawns: spawnsX(half),
      sky: { top: '#090622', horizon: '#4a1a66', stars: 0.92, clouds: 0.15, sun: [0.5, 0.72], sunCol: '#ff9ab0', sunPow: 1.55 },
      fog: { color: '#1a1038', density: 0.0014 }, light: [0.42, 0.88, 0.3],
      mini: { floor: '#241a4a', wall: '#e2263c', pad: '#2de2ff', accent: '#ffe066' }
    };
  }

  RA.MAPS = {
    arena: buildArena(),
    starship: buildStarship(),
    warehouse: buildWarehouse(),
    rooftop: buildRooftop(),
    desert: buildDesert(),
    snow: buildSnow(),
    lava: buildLava(),
    playground: buildPlayground(),
    castle: buildCastle(),
    station: buildStation(),
    dock: buildDock(),
    stadium: buildStadium(),
    library: buildLibrary(),
    factory: buildFactory(),
    temple: buildTemple(),
    arcade: buildArcade(),
    canyon: buildCanyon(),
    mall: buildMall(),
    dojo: buildDojo(),
    orbital: buildOrbital(),
    crossroads: buildCrossroads(),
    skycastle: buildSkycastle(),
    sakura: buildSakura(),
    neoncity: buildNeoncity(),
    pirateship: buildPirateship(),
    space: buildSpace(),
    candy: buildCandy(),
    ancient: buildAncient(),
    glacier: buildGlacier(),
    cyberdojo: buildCyberdojo(),
    training: buildTraining()
  };
  RA.MAP_ORDER = ['arena', 'crossroads', 'starship', 'warehouse', 'rooftop', 'desert', 'snow', 'lava', 'playground', 'castle', 'station', 'dock', 'stadium', 'library', 'factory', 'temple', 'arcade', 'canyon', 'mall', 'dojo', 'orbital', 'skycastle', 'sakura', 'neoncity', 'pirateship', 'space', 'candy', 'ancient', 'glacier', 'cyberdojo'];

  /* v13.0 — atmosphere & palette pass applied once to every battle map (data-level, no gameplay change):
     · aerial haze 0.62× lighter (gl.js fog cap also 0.30) so landmarks read clearly in 1st person instead of milk
     · sky top / horizon pulled toward their own luminance (desaturated) so primary blues stop shouting
     · sun disc glow slightly calmed (sunPow × 0.88) for a cleaner horizon */
  (function () {
    function p6(h) { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
    function h2(n) { n = Math.round(Math.max(0, Math.min(255, n))); return (n < 16 ? '0' : '') + n.toString(16); }
    function desat(hex, t) {
      var c = p6(hex), l = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
      return '#' + h2(c[0] + (l - c[0]) * t) + h2(c[1] + (l - c[1]) * t) + h2(c[2] + (l - c[2]) * t);
    }
    Object.keys(RA.MAPS).forEach(function (id) {
      var m = RA.MAPS[id];
      if (!m) return;
      if (m.fog && m.fog.density) m.fog.density = Math.round(m.fog.density * 0.62 * 1000000) / 1000000;
      if (m.sky) {
        m.sky.top = desat(m.sky.top, 0.22);
        m.sky.horizon = desat(m.sky.horizon, 0.10);
        if (m.sky.sunPow) m.sky.sunPow = Math.round(m.sky.sunPow * 0.88 * 100) / 100;
      }
    });
  })();

  /* v6.0 — map party-size eligibility (1 = 1v1 · 2 = 2v2 · 3 = 3v3) */
  RA.MAP_SIZES = {
    arena: [1, 2, 3], crossroads: [2, 3], starship: [1, 2, 3], warehouse: [2, 3], rooftop: [1, 2],
    desert: [2, 3], snow: [1, 2, 3], lava: [1, 2], playground: [1, 2], castle: [2, 3],
    station: [1, 2], dock: [2, 3], stadium: [2, 3], library: [1, 2], factory: [2, 3],
    temple: [1, 2, 3], arcade: [1, 2], canyon: [2, 3], mall: [2, 3], dojo: [1, 2], orbital: [2, 3],
    skycastle: [1, 2, 3], sakura: [1, 2, 3], neoncity: [1, 2, 3],
    pirateship: [1, 2, 3], space: [1, 2, 3], candy: [1, 2, 3], ancient: [1, 2, 3],
    glacier: [1, 2, 3], cyberdojo: [1, 2, 3]
  };
  RA.mapSizes = function (id) { return (RA.MAP_SIZES && RA.MAP_SIZES[id]) ? RA.MAP_SIZES[id] : [1, 2, 3]; };
  RA.mapSizeLabel = function (id) {
    var s = RA.mapSizes(id);
    return s.map(function (n) { return n + 'v' + n; }).join(' · ');
  };
  RA.mapEligible = function (id, teamSize) {
    if (!RA.MAPS[id]) return false;
    var n = Math.max(1, Math.min(3, Math.round(Number(teamSize) || 1)));
    return RA.mapSizes(id).indexOf(n) >= 0;
  };
  RA.eligibleMaps = function (teamSize) {
    return (RA.MAP_ORDER || []).filter(function (id) { return RA.mapEligible(id, teamSize); });
  };
  RA.VERSION = '28.0';


  /* ============================== WEAPONS (48) ============================== */
  RA.WCATS = [
    { id: 'all', name: '전체' }, { id: 'assault', name: '돌격' }, { id: 'auto', name: '기관' },
    { id: 'shotgun', name: '샷건' }, { id: 'sniper', name: '저격' }, { id: 'melee', name: '근접' }, { id: 'special', name: '특수' },
    { id: 'op', name: '👑 전용', opOnly: true }
  ];

  function wp(id, name, code, cat, label, cost, o) {
    var base = {
      id: id, name: name, code: code, category: cat, label: label, keyCost: cost,
      auto: false, dmg: 20, headMul: 1.5, interval: 0.3, mag: 12, reload: 1.5,
      spread: 0.015, adsSpread: 0.005, pellets: 1, range: 70, recoil: 0.012, kick: 0.04,
      adsZoom: 1.15, ads: true, falloff: null, moveMul: 1.0, desc: '',
      sfx: id, icon: id
    };
    for (var k in o) base[k] = o[k];
    return base;
  }

  RA.WEAPON_ORDER = ['ar', 'sniper', 'shotgun', 'katana', 'knife', 'grenade', 'smg', 'revolver', 'minigun', 'bow', 'rpg', 'railgun',
    'pistol', 'burst', 'deagle', 'crossbow', 'flare', 'freeze', 'hammer', 'plasma',
    'dual', 'db', 'auto_shot', 'lmg', 'sniper_auto', 'axe', 'flamethrower', 'laser',
    'silenced', 'tac_ar', 'ak', 'p90', 'ump', 'pump', 'sawed', 'rail_pistol', 'ice_staff', 'plasma_rpg', 'shuriken', 'baseball',
    'carbine', 'scout', 'vector', 'striker', 'hunting', 'machete', 'tesla', 'gl'];

  RA.WEAPONS = {
    /* ---- starter / classic 12 ---- */
    ar: wp('ar', '돌격소총', 'VK-7 VANGUARD', 'assault', 'AR', 0, {
      auto: true, dmg: 22, headMul: 1.65, interval: 0.095, mag: 30, reload: 1.5,
      spread: 0.015, adsSpread: 0.0045, range: 90, recoil: 0.011, kick: 0.055, adsZoom: 1.22, falloff: [32, 74, 0.68], desc: '빠른 연사 · 균형 잡힌 반동'
    }),
    sniper: wp('sniper', '스나이퍼', 'M-96 LONGSHOT', 'sniper', 'SNIPER', 3, {
      dmg: 92, headMul: 2.0, interval: 1.05, mag: 5, reload: 2.6, boltT: 0.85,
      spread: 0.05, adsSpread: 0.0, range: 130, recoil: 0.06, kick: 0.14, adsZoom: 4.4, scope: true, moveMul: 0.93, desc: '원샷 헤드샷 · 4.4배 스코프'
    }),
    shotgun: wp('shotgun', '샷건', 'SG-12 BREACHER', 'shotgun', 'SHOTGUN', 0, {
      dmg: 12, headMul: 1.4, interval: 0.8, mag: 6, reload: 2.0, spread: 0.082, adsSpread: 0.062, pellets: 8, range: 22, recoil: 0.055, kick: 0.13, adsZoom: 1.1, falloff: [7, 22, 0.25], moveMul: 0.98, desc: '근접 8펠릿 · 압도적 한 방'
    }),
    katana: wp('katana', '카타나', 'KA-01 RONIN', 'melee', 'KATANA', 0, {
      auto: true, dmg: 62, headMul: 1.0, interval: 0.44, mag: Infinity, reload: 0, melee: true, range: 3.25, arc: 1.2, lunge: 7.0, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.12, desc: '근접 베기 · 돌진 베기 강화'
    }),
    knife: wp('knife', '나이프', 'KA-02 TACTICAL', 'melee', 'KNIFE', 0, {
      auto: true, dmg: 42, headMul: 1.0, interval: 0.35, mag: Infinity, reload: 0, melee: true, range: 2.45, arc: 1.05, lunge: 6.5, backstab: 150, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.16, desc: '초근접 연속 찌르기 · 뒤치기(칼찌) 즉사'
    }),
    grenade: wp('grenade', '수류탄', 'FRAG MK.II', 'special', 'FRAG', 0, {
      dmg: 118, headMul: 1.0, interval: 0.7, mag: 1, reload: 0, grenade: true, fuse: 1.55, radius: 6.8, recoil: 0, kick: 0, adsZoom: 1.0, desc: '파쇄 폭발 · 라운드마다 1개', sfx: 'throw'
    }),
    smg: wp('smg', '기관단총', 'VK-9 WASP', 'auto', 'SMG', 2, {
      auto: true, dmg: 14, headMul: 1.5, interval: 0.055, mag: 36, reload: 1.35, spread: 0.024, adsSpread: 0.010, range: 66, recoil: 0.0055, kick: 0.026, adsZoom: 1.12, falloff: [18, 44, 0.6], moveMul: 1.06, desc: '초고속 연사 · 가벼운 반동'
    }),
    revolver: wp('revolver', '리볼버', '.44 JUDGE', 'auto', 'REVOLVER', 2, {
      dmg: 58, headMul: 2.15, interval: 0.52, mag: 6, reload: 1.9, spread: 0.016, adsSpread: 0.004, range: 86, recoil: 0.05, kick: 0.12, adsZoom: 1.25, moveMul: 0.98, desc: '강력한 단발 · 헤드샷 2.1배'
    }),
    minigun: wp('minigun', '미니건', 'M-300 TYPHOON', 'auto', 'MINIGUN', 6, {
      auto: true, dmg: 12, headMul: 1.4, interval: 0.034, mag: 60, reload: 3.1, spread: 0.045, adsSpread: 0.02, range: 70, recoil: 0.004, kick: 0.018, adsZoom: 1.05, falloff: [14, 40, 0.55], moveMul: 0.8, desc: '60발 폭풍 연사 · 느린 기동'
    }),
    bow: wp('bow', '활', 'LONGBOW', 'special', 'BOW', 4, {
      dmg: 78, headMul: 1.8, interval: 0.55, mag: Infinity, reload: 0, spread: 0.02, adsSpread: 0.004, range: 80, recoil: 0.03, kick: 0.06, adsZoom: 1.9, projectile: 'arrow', projSpeed: 58, projLife: 2.2, projGrav: 2.5, moveMul: 1.04, desc: '무한 화살 · 고속 투사체 · ADS 확대'
    }),
    rpg: wp('rpg', '로켓 런처', 'RPG-7 BREACH', 'special', 'RPG', 7, {
      dmg: 130, headMul: 1.0, interval: 1.05, mag: 2, reload: 2.7, spread: 0.012, adsSpread: 0.003, range: 120, recoil: 0.07, kick: 0.16, adsZoom: 1.15, projectile: 'rocket', projSpeed: 34, projLife: 3.2, projGrav: 0, splash: 5.6, moveMul: 0.88, desc: '직선 로켓 · 착탄 폭발 범위 피해'
    }),
    railgun: wp('railgun', '레일건', 'ARC RAILGUN', 'special', 'RAILGUN', 8, {
      dmg: 120, headMul: 1.5, interval: 0.95, mag: 3, reload: 2.5, spread: 0.002, adsSpread: 0.0, range: 140, recoil: 0.05, kick: 0.13, adsZoom: 1.6, beam: true, pierce: 3, moveMul: 0.92, desc: '즉발 레이저 빔 · 초고데미지 관통'
    }),
    /* ---- new 28 ---- */
    pistol: wp('pistol', '권총', 'P-9 SIDEARM', 'auto', 'PISTOL', 0, {
      dmg: 26, headMul: 1.8, interval: 0.18, mag: 15, reload: 1.1, spread: 0.012, adsSpread: 0.004, range: 70, recoil: 0.014, kick: 0.03, adsZoom: 1.08, moveMul: 1.12, desc: '날렵한 반자동 권총 · 최고 기동력'
    }),
    burst: wp('burst', '3점사 소총', 'B-3 TRIPLET', 'assault', 'BURST', 3, {
      dmg: 20, headMul: 1.6, interval: 0.42, mag: 24, reload: 1.5, spread: 0.01, adsSpread: 0.003, range: 85, recoil: 0.008, kick: 0.035, adsZoom: 1.3, burst: 3, burstGap: 0.06, falloff: [30, 70, 0.72], desc: '한 번에 3연발 · 중거리 저격형 소총'
    }),
    deagle: wp('deagle', '데저트 이글', 'D-50 HANDBOOM', 'auto', 'DEAGLE', 4, {
      dmg: 62, headMul: 2.1, interval: 0.42, mag: 7, reload: 1.7, spread: 0.014, adsSpread: 0.004, range: 88, recoil: 0.06, kick: 0.14, adsZoom: 1.15, moveMul: 1.0, desc: '강력한 핸드 캐논 · 헤드샷 2.1배'
    }),
    crossbow: wp('crossbow', '석궁', 'XB-1 SILENTBOLT', 'sniper', 'XBOW', 3, {
      dmg: 78, headMul: 1.6, interval: 0.9, mag: 4, reload: 1.9, spread: 0.004, adsSpread: 0.0, range: 100, recoil: 0.03, kick: 0.09, adsZoom: 1.8, projectile: 'bolt', projSpeed: 88, projLife: 2.2, projGrav: 1.6, moveMul: 1.02, desc: '초고속 볼트 투사체 · 1.8배 조준 · 정숙'
    }),
    flare: wp('flare', '신호탄', 'FL-9 EMBER', 'special', 'FLARE', 3, {
      dmg: 22, headMul: 1.2, interval: 0.7, mag: 3, reload: 1.6, spread: 0.018, adsSpread: 0.008, range: 70, recoil: 0.025, kick: 0.05, adsZoom: 1.1, projectile: 'flare', projSpeed: 38, projLife: 2.6, projGrav: 1.4, burn: { tick: 7, ticks: 5, interval: 0.4 }, burnRadius: 2.0, moveMul: 1.02, fxColor: '#ff9a2e', fxGlow: '#ffd95a', desc: '불타는 신호탄 · 적을 2초간 화상(지속 피해)'
    }),
    freeze: wp('freeze', '빙결총', 'FR-0 GLACIER', 'special', 'FREEZE', 3, {
      dmg: 34, headMul: 1.3, interval: 0.55, mag: 6, reload: 1.7, spread: 0.014, adsSpread: 0.005, range: 80, recoil: 0.02, kick: 0.04, adsZoom: 1.25, projectile: 'freeze', projSpeed: 58, projLife: 2.1, projGrav: 0, slow: { mul: 0.6, time: 1.8 }, moveMul: 1.02, fxColor: '#8fe8ff', fxGlow: '#d6fbff', desc: '서리 탄환 · 적을 1.8초간 40% 둔화'
    }),
    hammer: wp('hammer', '해머', 'HM-9 TITAN', 'melee', 'HAMMER', 4, {
      dmg: 72, headMul: 1.0, interval: 0.85, mag: Infinity, reload: 0, melee: true, range: 3.4, arc: 1.5, lunge: 4.6, knockback: 12, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 0.94, desc: '강력한 내려찍기 · 넓은 범위 · 강한 넉백'
    }),
    plasma: wp('plasma', '플라즈마 라이플', 'PL-7 NOVA', 'special', 'PLASMA', 5, {
      auto: true, dmg: 24, headMul: 1.4, interval: 0.105, mag: 24, reload: 1.7, spread: 0.018, adsSpread: 0.006, range: 90, recoil: 0.007, kick: 0.022, adsZoom: 1.2, projectile: 'plasma', projSpeed: 74, projLife: 2.0, projGrav: 0, moveMul: 1.0, fxColor: '#6ef2ff', fxGlow: '#ff5cf0', desc: '빠른 발사 에너지 볼트 · 탄 낙하 없음 · 청록/마젠타 궤적'
    }),
    dual: wp('dual', '쌍권총', 'P-9 TWIN FANG', 'auto', 'DUAL', 3, {
      auto: true, dmg: 17, headMul: 1.6, interval: 0.115, mag: 24, reload: 1.45, spread: 0.02, adsSpread: 0.008, range: 65, recoil: 0.008, kick: 0.018, adsZoom: 1.05, moveMul: 1.10, dual: true, desc: '좌우 번갈아 빠르게 발사하는 쌍권총 · 가벼운 반동'
    }),
    db: wp('db', '더블배럴 샷건', 'DB-2 THUNDER', 'shotgun', 'DB SG', 4, {
      dmg: 16, headMul: 1.25, interval: 1.0, mag: 2, reload: 2.1, spread: 0.1, adsSpread: 0.085, pellets: 8, range: 22, recoil: 0.08, kick: 0.2, adsZoom: 1.05, falloff: [6, 22, 0.2], moveMul: 0.95, desc: '두 발의 거대한 근접 폭발 · 묵직한 한 방'
    }),
    auto_shot: wp('auto_shot', '자동 샷건', 'AS-10 DRUMFIRE', 'shotgun', 'AUTO SG', 4, {
      auto: true, dmg: 8, headMul: 1.25, interval: 0.27, mag: 10, reload: 2.0, spread: 0.095, adsSpread: 0.075, pellets: 6, range: 19, recoil: 0.035, kick: 0.08, adsZoom: 1.05, falloff: [6, 19, 0.25], moveMul: 0.98, desc: '드럼 탄창 자동 샷건 · 끊임없는 근접 화력'
    }),
    lmg: wp('lmg', '기관총', 'LMG-48 BARRAGE', 'auto', 'LMG', 5, {
      auto: true, dmg: 19, headMul: 1.6, interval: 0.085, mag: 48, reload: 2.9, spread: 0.022, adsSpread: 0.006, range: 95, recoil: 0.009, kick: 0.045, adsZoom: 1.18, falloff: [34, 78, 0.72], moveMul: 0.88, desc: '48발 지속 화력 · 중거리 정밀 사격 · 느린 기동'
    }),
    sniper_auto: wp('sniper_auto', '반자동 스나이퍼', 'DMR-10 VECTOR', 'sniper', 'DMR', 5, {
      dmg: 52, headMul: 2.0, interval: 0.55, mag: 10, reload: 2.2, spread: 0.03, adsSpread: 0.0, range: 120, recoil: 0.045, kick: 0.11, adsZoom: 2.6, scope: true, moveMul: 0.94, desc: '빠르게 연사하는 2.6배 스코프 DMR · 헤드샷 2배'
    }),
    axe: wp('axe', '도끼', 'AX-6 CLEAVER', 'melee', 'AXE', 4, {
      dmg: 82, headMul: 1.0, interval: 0.72, mag: Infinity, reload: 0, melee: true, range: 3.1, arc: 1.35, lunge: 5.4, knockback: 6, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.02, desc: '묵직한 광역 베기 · 높은 한 방 데미지'
    }),
    flamethrower: wp('flamethrower', '화염방사기', 'FT-40 INFERNO', 'special', 'FLAME', 8, {
      auto: true, dmg: 5, headMul: 1.0, interval: 0.055, mag: 40, reload: 1.6, spread: 0.085, adsSpread: 0.07, range: 11.5, recoil: 0.002, kick: 0.01, adsZoom: 1.05, burn: { tick: 7, ticks: 4, interval: 0.35 }, moveMul: 1.02, fxColor: '#ff8a2e', fxGlow: '#ffd95a', flame: true, desc: '근접 화염 줄기 · 연속 틱 피해 + 화상 지속 피해'
    }),
    laser: wp('laser', '레이저빔', 'LZ-28 PHOTON', 'special', 'LASER', 8, {
      auto: true, dmg: 9, headMul: 1.4, interval: 0.065, mag: 28, reload: 1.8, spread: 0.0, adsSpread: 0.0, range: 72, recoil: 0.005, kick: 0.016, adsZoom: 1.15, beam: true, pierce: 1, moveMul: 0.96, fxColor: '#ff9df5', fxGlow: '#ff5cf0', desc: '초고속 연속 레이저 빔 · 탄 낙하 없음 · 선명한 마젠타 빔'
    }),
    silenced: wp('silenced', '소음기 권총', 'P-9S WHISPER', 'auto', 'SILENCED', 2, {
      dmg: 27, headMul: 2.0, interval: 0.2, mag: 12, reload: 1.15, spread: 0.006, adsSpread: 0.002, range: 75, recoil: 0.018, kick: 0.03, adsZoom: 1.1, moveMul: 1.12, desc: '정숙한 소음기 권총 · 좁은 탄 퍼짐 · 헤드샷 2배'
    }),
    tac_ar: wp('tac_ar', '전술 소총', 'TAC-5 LANCER', 'assault', 'TAC AR', 4, {
      auto: true, dmg: 21, headMul: 1.6, interval: 0.105, mag: 28, reload: 1.45, spread: 0.012, adsSpread: 0.002, range: 100, recoil: 0.006, kick: 0.03, adsZoom: 1.45, moveMul: 0.98, desc: '초안정 저반동 전술 소총 · 1.45배 정밀 ADS'
    }),
    ak: wp('ak', 'AK 라이플', 'AK-30 HAMMERFALL', 'assault', 'AK', 4, {
      auto: true, dmg: 30, headMul: 1.7, interval: 0.115, mag: 30, reload: 1.8, spread: 0.024, adsSpread: 0.007, range: 95, recoil: 0.021, kick: 0.08, adsZoom: 1.2, falloff: [30, 75, 0.7], moveMul: 0.94, desc: '묵직한 30 데미지 · 강한 반동의 AK'
    }),
    p90: wp('p90', 'P90', 'P-90 SWARM', 'auto', 'P90', 4, {
      auto: true, dmg: 12, headMul: 1.4, interval: 0.045, mag: 50, reload: 1.7, spread: 0.026, adsSpread: 0.011, range: 60, recoil: 0.006, kick: 0.022, adsZoom: 1.12, falloff: [16, 42, 0.6], moveMul: 1.08, desc: '50발 대용량 탄창 · 번개 같은 연사 · 빠른 기동'
    }),
    ump: wp('ump', 'UMP', 'UMP-25 JUDGE', 'auto', 'UMP', 3, {
      auto: true, dmg: 19, headMul: 1.5, interval: 0.085, mag: 25, reload: 1.55, spread: 0.017, adsSpread: 0.006, range: 78, recoil: 0.011, kick: 0.04, adsZoom: 1.18, falloff: [24, 55, 0.75], moveMul: 1.0, desc: '한 발이 묵직한 중거리 정밀 기관단총'
    }),
    pump: wp('pump', '펌프 샷건', 'PUMP-6 CLASSIC', 'shotgun', 'PUMP', 3, {
      dmg: 14, headMul: 1.35, interval: 0.78, mag: 6, reload: 2.3, spread: 0.07, adsSpread: 0.052, pellets: 7, range: 24, recoil: 0.06, kick: 0.15, adsZoom: 1.1, boltT: 0.4, falloff: [8, 24, 0.28], moveMul: 0.96, desc: '탄탄한 7펠릿 펌프 샷건 · 타이트한 집탄'
    }),
    sawed: wp('sawed', '소드오프', 'SAW-2 POCKET', 'shotgun', 'SAWED', 4, {
      dmg: 15, headMul: 1.2, interval: 0.9, mag: 2, reload: 1.35, spread: 0.16, adsSpread: 0.13, pellets: 9, range: 15, recoil: 0.07, kick: 0.19, adsZoom: 1.0, falloff: [4, 15, 0.15], moveMul: 1.02, desc: '초광각 근접 폭발 · 2발 · 빠른 재장전'
    }),
    rail_pistol: wp('rail_pistol', '레일 피스톨', 'RP-5 SPARK', 'auto', 'RAIL-P', 5, {
      dmg: 68, headMul: 1.5, interval: 0.7, mag: 5, reload: 1.5, spread: 0.002, adsSpread: 0.0, range: 110, recoil: 0.05, kick: 0.13, adsZoom: 1.3, beam: true, pierce: 2, moveMul: 1.08, fxColor: '#7df6ff', fxGlow: '#4df0ff', desc: '소형 관통 레일 피스톨 · 빠른 스왑과 기동'
    }),
    ice_staff: wp('ice_staff', '아이스 스태프', 'IS-7 FROSTBITE', 'special', 'ICE STAFF', 7, {
      dmg: 32, headMul: 1.15, interval: 0.85, mag: 5, reload: 1.8, spread: 0.01, adsSpread: 0.004, range: 85, recoil: 0.02, kick: 0.05, adsZoom: 1.3, projectile: 'frost', projSpeed: 42, projLife: 2.4, projGrav: 0, slow: { mul: 0.55, time: 2.2 }, slowRadius: 3.4, moveMul: 1.0, fxColor: '#9ff0ff', fxGlow: '#d6fbff', desc: '광역 빙결 마법탄 · 착탄 지점 주변을 2.2초간 45% 둔화'
    }),
    plasma_rpg: wp('plasma_rpg', '플라즈마 캐논', 'PR-8 SINGULARITY', 'special', 'P-RPG', 8, {
      dmg: 110, headMul: 1.0, interval: 1.0, mag: 2, reload: 2.4, spread: 0.01, adsSpread: 0.003, range: 120, recoil: 0.06, kick: 0.15, adsZoom: 1.15, projectile: 'plasma_rpg', projSpeed: 46, projLife: 3.0, projGrav: 0, splash: 5.0, moveMul: 0.9, fxColor: '#6ef2ff', fxGlow: '#ff5cf0', desc: '빠르게 날아가는 청록/마젠타 플라즈마 구체 · 광역 폭발'
    }),
    shuriken: wp('shuriken', '수리검', 'SH-7 GALE', 'special', 'SHURIKEN', 3, {
      auto: true, dmg: 30, headMul: 1.4, interval: 0.28, mag: Infinity, reload: 0, spread: 0.012, adsSpread: 0.004, range: 75, recoil: 0.006, kick: 0.015, adsZoom: 1.05, projectile: 'star', projSpeed: 55, projLife: 1.7, projGrav: 0.5, moveMul: 1.12, fxColor: '#d8e2f0', fxGlow: '#ffffff', desc: '무한정 던지는 회전 수리검 · 빠른 연속 투척 · 정숙'
    }),
    baseball: wp('baseball', '야구 방망이', 'BAT-1 HOMERUN', 'melee', 'BAT', 3, {
      dmg: 58, headMul: 1.0, interval: 0.6, mag: Infinity, reload: 0, melee: true, range: 3.0, arc: 1.3, lunge: 5.0, knockback: 16, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.06, desc: '홈런급 강력한 넉백 · 경쾌한 스윙'
    }),
    /* ---- v5.0 new 8 ---- */
    carbine: wp('carbine', '카빈', 'CB-5 RANGER', 'assault', 'CARBINE', 3, {
      auto: true, dmg: 18, headMul: 1.6, interval: 0.075, mag: 24, reload: 1.35, spread: 0.016, adsSpread: 0.005, range: 80, recoil: 0.008, kick: 0.04, adsZoom: 1.25, falloff: [28, 66, 0.68], moveMul: 1.04, desc: '경쾌한 연사 카빈 · 빠른 기동과 안정된 집탄'
    }),
    scout: wp('scout', '스카우트 라이플', 'SC-4 EAGLE', 'assault', 'SCOUT', 4, {
      dmg: 40, headMul: 2.0, interval: 0.33, mag: 10, reload: 1.6, spread: 0.006, adsSpread: 0.001, range: 100, recoil: 0.03, kick: 0.09, adsZoom: 1.7, moveMul: 0.98, falloff: [40, 85, 0.75], desc: '반자동 정밀 소총 · 1.7배 ADS · 헤드샷 2배'
    }),
    vector: wp('vector', '벡터 SMG', 'VEC-9 WHISPER', 'auto', 'VECTOR', 4, {
      auto: true, dmg: 13, headMul: 1.5, interval: 0.048, mag: 40, reload: 1.4, spread: 0.022, adsSpread: 0.009, range: 62, recoil: 0.005, kick: 0.02, adsZoom: 1.1, falloff: [16, 40, 0.6], moveMul: 1.08, desc: '40발 초고속 연사 SMG · 반동이 매우 가볍다'
    }),
    striker: wp('striker', '스트라이커 샷건', 'STK-8 STRIKER', 'shotgun', 'STRIKER', 5, {
      auto: true, dmg: 9, headMul: 1.25, interval: 0.24, mag: 12, reload: 2.2, spread: 0.09, adsSpread: 0.07, pellets: 6, range: 21, recoil: 0.03, kick: 0.08, adsZoom: 1.05, falloff: [7, 21, 0.25], moveMul: 0.97, desc: '12발 드럼 자동 샷건 · 끊김 없는 근접 화력'
    }),
    hunting: wp('hunting', '헌팅 라이플', 'HR-7 TRAPPER', 'sniper', 'HUNTER', 4, {
      dmg: 85, headMul: 2.1, interval: 0.95, mag: 6, reload: 2.3, boltT: 0.7, spread: 0.04, adsSpread: 0.0, range: 125, recoil: 0.05, kick: 0.12, adsZoom: 3.4, scope: true, moveMul: 0.95, desc: '3.4배 스코프 사냥용 볼트 라이플 · 헤드샷 2.1배'
    }),
    machete: wp('machete', '마체테', 'MC-3 JUNGLE', 'melee', 'MACHETE', 3, {
      auto: true, dmg: 52, headMul: 1.0, interval: 0.4, mag: Infinity, reload: 0, melee: true, range: 2.9, arc: 1.25, lunge: 6.8, backstab: 150, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.14, desc: '빠른 근접 베기 · 뒤치기(칼찌) 즉사'
    }),
    tesla: wp('tesla', '테슬라 코일', 'TC-5 ARC', 'special', 'TESLA', 6, {
      auto: true, dmg: 16, headMul: 1.4, interval: 0.16, mag: 20, reload: 1.8, spread: 0.02, adsSpread: 0.008, range: 45, recoil: 0.006, kick: 0.02, adsZoom: 1.12, beam: true, pierce: 1, moveMul: 1.0, fxColor: '#8be9ff', fxGlow: '#fff3a0', desc: '청백색 전기 아크 빔 · 빠른 연사 · 감전광선'
    }),
    gl: wp('gl', '유탄 발사기', 'GL-40 THUMPER', 'special', 'GRENADE', 6, {
      dmg: 70, headMul: 1.0, interval: 0.85, mag: 4, reload: 2.4, spread: 0.012, adsSpread: 0.004, range: 90, recoil: 0.05, kick: 0.12, adsZoom: 1.15, projectile: 'rocket', projSpeed: 32, projLife: 2.4, projGrav: 3.5, splash: 4.2, moveMul: 0.95, fxColor: '#ffb347', fxGlow: '#ffe45c', desc: '곡사 유탄 · 착탄 지점에 소형 폭발 (4발)'
    })
  };

  /* ============================== OP ADMIN-ONLY WEAPONS (9) ============================== */
  // Exclusive to Auth.canCheat() / Core.canCheat() (root admin tab session OR subadmin account).
  // Never part of RA.WEAPON_ORDER (the 40 standard weapons) so normal players' 40-weapon
  // catalogs, skin lists and store scans stay unchanged; they are merged in only at runtime
  // for verified admin/subadmin sessions.
  RA.OP_WEAPON_ORDER = ['op_railgun', 'op_mega_launcher', 'op_gold_minigun', 'op_lightsaber', 'op_blackhole_grenade', 'op_plasma_pistol', 'op_annihilator', 'op_orbital_laser', 'op_star_blaster'];
  RA.VERSION = '28.0';
  RA.ALL_WEAPON_IDS = RA.WEAPON_ORDER.concat(RA.OP_WEAPON_ORDER);
  (function () {
    function op(id, name, code, slot, icon, o) {
      var base = {
        id: id, name: name, code: code, category: 'op', label: code, keyCost: 0, op: true, adminOnly: true,
        auto: false, dmg: 20, headMul: 1.5, interval: 0.3, mag: 12, reload: 1.5,
        spread: 0.015, adsSpread: 0.005, pellets: 1, range: 90, recoil: 0.012, kick: 0.04,
        adsZoom: 1.15, ads: true, falloff: null, moveMul: 1.0, desc: '', sfx: id, icon: icon || id, opSlot: slot
      };
      for (var k in o) base[k] = o[k];
      RA.WEAPONS[id] = base;
    }
    op('op_railgun', '번개 레일건', 'THUNDER RAIL · OP', 'primary', 'op_railgun', {
      auto: true, dmg: 180, headMul: 1.0, interval: 0.55, mag: Infinity, reload: 0, spread: 0.0, adsSpread: 0.0,
      range: 170, recoil: 0.015, kick: 0.09, adsZoom: 1.45, beam: true, pierce: 99, pierceFull: true, lightning: true,
      fxColor: '#6ee7ff', fxGlow: '#ffe45c', moveMul: 1.0,
      opSkin: { dark: '#0d2038', body: '#173c66', accent: '#4dc3ff', glow: '#ffe45c', proj: '#6ee7ff' },
      desc: '즉시 명중 번개 관통 빔 · 180 즉사 · 여러 적 동시 관통 · 무한 탄창'
    });
    op('op_mega_launcher', '메가 폭발 런처', 'MEGA BURST · OP', 'primary', 'op_mega_launcher', {
      auto: true, dmg: 200, headMul: 1.0, interval: 0.5, mag: Infinity, reload: 0, spread: 0.006, adsSpread: 0.002,
      range: 130, recoil: 0.05, kick: 0.15, adsZoom: 1.2, projectile: 'rocket', projSpeed: 46, projLife: 3.4, projGrav: 0,
      splash: 9.0, fullRadius: true, megaBlast: true, moveMul: 0.96,
      fxColor: '#ff9a3e', fxGlow: '#ffd34d',
      opSkin: { dark: '#2a1410', body: '#59281c', accent: '#ff7a2e', glow: '#ffd34d', proj: '#ff9a3e' },
      desc: '초대형 폭발 반경 9m · 200 광역 즉사 · 빠른 연사 · 무한 탄창'
    });
    op('op_gold_minigun', '골든 미니건', 'GOLDEN GALE · OP', 'primary', 'op_gold_minigun', {
      auto: true, dmg: 45, headMul: 1.4, interval: 0.028, mag: 200, reload: 2.2, spread: 0.03, adsSpread: 0.012,
      range: 95, recoil: 0, kick: 0.014, adsZoom: 1.08, moveMul: 1.0, sfx: 'minigun',
      fxColor: '#ffd95a', fxGlow: '#fff3b0',
      opSkin: { dark: '#5c3f04', body: '#c78f00', accent: '#ffd23f', glow: '#fff3b0', proj: '#ffd95a' },
      desc: '황금 총열 초고속 연사 · 반동 0 · 200발 · 발당 45 데미지'
    });
    op('op_lightsaber', '광선검', 'NEON EDGE · OP', 'melee', 'op_lightsaber', {
      auto: true, dmg: 150, headMul: 1.0, interval: 0.22, mag: Infinity, reload: 0, melee: true, range: 4.9, arc: 1.45, lunge: 5.2,
      backstab: 150, alwaysLethal: true, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.16, sfx: 'katana',
      fxColor: '#7df6ff', fxGlow: '#d6fbff',
      opSkin: { dark: '#141a22', body: '#2b3440', accent: '#bfe9ff', glow: '#5ef2ff', proj: '#9df6ff' },
      desc: '사거리 2배(4.9m) 네온 광선검 · 정면·측면·뒤 어디를 베든 150 즉사 · 빠른 휘두르기'
    });
    op('op_blackhole_grenade', '블랙홀 수류탄', 'VOID CORE · OP', 'utility', 'op_blackhole_grenade', {
      dmg: 200, headMul: 1.0, interval: 0.9, mag: 1, reload: 0, grenade: true, blackhole: true, fuse: 0.7, radius: 7.5,
      pullRadius: 9.0, pullDur: 0.85, fullRadius: true, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.05, grenadeCount: 5, sfx: 'throw',
      fxColor: '#b26bff', fxGlow: '#e2c6ff',
      opSkin: { dark: '#1a0f2e', body: '#3b1c73', accent: '#8b5cff', glow: '#d6b3ff', proj: '#b26bff' },
      desc: '착탄 후 0.85초 보라 소용돌이로 적 흡입 · 200 대폭발 · 라운드당 5발'
    });
    op('op_plasma_pistol', '플라즈마 권총', 'NOVA PISTOL · OP', 'secondary', 'op_plasma_pistol', {
      auto: true, dmg: 160, headMul: 1.0, interval: 0.16, mag: 40, reload: 1.1, spread: 0.008, adsSpread: 0.003,
      range: 90, recoil: 0.004, kick: 0.02, adsZoom: 1.12, projectile: 'plasma', projSpeed: 58, projLife: 2.2, projGrav: 0,
      homing: 10.5, homingRange: 38, homingCone: 0.86, moveMul: 1.12, sfx: 'plasma',
      fxColor: '#5ff6ff', fxGlow: '#c8ffff',
      opSkin: { dark: '#082a33', body: '#0f4a5c', accent: '#39e6ff', glow: '#c8ffff', proj: '#5ff6ff' },
      desc: '고화력 연발 · 160 즉사 · 조준선 근처 적을 약하게 따라가는 시안 플라즈마 탄환 · 40발'
    });
    op('op_annihilator', '초토화', 'ANNIHILATOR · OP', 'utility', 'op_annihilator', {
      dmg: 999, headMul: 1.0, interval: 2.2, mag: 1, reload: 0, grenade: true, annihilator: true, fuse: 0.45, charge: 0.45,
      radius: 999, recoil: 0, kick: 0, adsZoom: 1.0, moveMul: 1.05, grenadeCount: 3, sfx: 'throw',
      fxColor: '#c6ff3c', fxGlow: '#ffd23f',
      opSkin: { dark: '#23260d', body: '#41451a', accent: '#ffcc00', glow: '#c6ff3c', proj: '#c6ff3c' },
      desc: '0.45초 전조 후 맵 전체 충격파 · 생존한 모든 적 999 초토화 · 아군·나 무피해 · 라운드당 3발'
    });
    /* ---- v5.0 new OP 2 ---- */
    op('op_orbital_laser', '궤도 레이저', 'ORBITAL LANCE · OP', 'primary', 'op_orbital_laser', {
      auto: true, dmg: 320, headMul: 1.0, interval: 0.45, mag: Infinity, reload: 0, spread: 0.0, adsSpread: 0.0,
      range: 220, recoil: 0.01, kick: 0.08, adsZoom: 1.6, beam: true, pierce: 99, pierceFull: true,
      moveMul: 1.0, sfx: 'op_orbital_laser',
      fxColor: '#7df9ff', fxGlow: '#ffe45c',
      opSkin: { dark: '#071c2a', body: '#0f3a52', accent: '#39e6ff', glow: '#ffe45c', proj: '#7df9ff' },
      desc: '하늘에서 내리꽂는 궤도 레이저 · 320 즉사 · 무제한 관통 · 무한 탄창'
    });
    op('op_star_blaster', '별빛 블래스터', 'STAR BLASTER · OP', 'secondary', 'op_star_blaster', {
      auto: true, dmg: 150, headMul: 1.0, interval: 0.09, mag: 80, reload: 1.0, spread: 0.006, adsSpread: 0.002,
      range: 95, recoil: 0.004, kick: 0.02, adsZoom: 1.14, projectile: 'plasma', projSpeed: 95, projLife: 2.4, projGrav: 0,
      homing: 14, homingRange: 46, homingCone: 0.9, moveMul: 1.15, sfx: 'op_star_blaster',
      fxColor: '#ffe45c', fxGlow: '#ff9df5',
      opSkin: { dark: '#2e1b06', body: '#6b4510', accent: '#ffd34d', glow: '#ff9df5', proj: '#ffe45c' },
      desc: '150 즉사 황금 플라즈마탄 · 강한 유도 추적 · 80발 · 최고 기동력'
    });
  })();
  RA.isOpWeapon = function (wid) { return RA.OP_WEAPON_ORDER.indexOf(wid) >= 0; };
  RA.opWeaponsAllowed = function () { return !!(RA.Core && RA.Core.opAllowed && RA.Core.opAllowed()); };

  /* ============================== 4-SLOT LOADOUT (v3.6) ============================== */
  // Every one of the 40 weapons belongs to exactly one match slot (like Rivals):
  //   1 주무기(primary) · 2 보조무기(secondary) · 3 근접무기(melee) · 4 유틸리티(utility)
  RA.SLOTS = [
    { id: 'primary', key: '1', name: '주무기', en: 'PRIMARY', icon: 'i-ar', def: 'ar' },
    { id: 'secondary', key: '2', name: '보조무기', en: 'SECONDARY', icon: 'i-pistol', def: 'pistol' },
    { id: 'melee', key: '3', name: '근접무기', en: 'MELEE', icon: 'i-knife', def: 'knife' },
    { id: 'utility', key: '4', name: '유틸리티', en: 'UTILITY', icon: 'i-grenade', def: 'grenade' }
  ];
  RA.SLOT_ORDER = ['primary', 'secondary', 'melee', 'utility'];
  RA.SLOT_BY_ID = {};
  RA.SLOTS.forEach(function (s) { RA.SLOT_BY_ID[s.id] = s; });
  RA.DEFAULT_LOADOUT = { primary: 'ar', secondary: 'pistol', melee: 'knife', utility: 'grenade' };
  RA.WEAPON_SLOT = {};
  (function () {
    var MAP = {
      primary: ['ar', 'sniper', 'shotgun', 'smg', 'minigun', 'bow', 'rpg', 'railgun', 'burst', 'crossbow', 'plasma', 'db', 'auto_shot', 'lmg', 'sniper_auto', 'flamethrower', 'laser', 'tac_ar', 'ak', 'p90', 'ump', 'pump', 'sawed', 'plasma_rpg', 'carbine', 'scout', 'vector', 'striker', 'hunting', 'tesla', 'gl'],
      secondary: ['pistol', 'revolver', 'deagle', 'dual', 'silenced', 'rail_pistol'],
      melee: ['knife', 'katana', 'hammer', 'axe', 'baseball', 'machete'],
      utility: ['grenade', 'flare', 'freeze', 'ice_staff', 'shuriken']
    };
    // OP weapons live in a separate slot table so the regular 40-weapon table stays intact.
    var OP_MAP = {
      primary: ['op_railgun', 'op_mega_launcher', 'op_gold_minigun', 'op_orbital_laser'],
      secondary: ['op_plasma_pistol', 'op_star_blaster'],
      melee: ['op_lightsaber'],
      utility: ['op_blackhole_grenade', 'op_annihilator']
    };
    RA.SLOT_ORDER.forEach(function (slot) {
      MAP[slot].forEach(function (wid) {
        if (RA.WEAPONS[wid] && !RA.WEAPON_SLOT[wid]) RA.WEAPON_SLOT[wid] = slot;
      });
      OP_MAP[slot].forEach(function (wid) {
        if (RA.WEAPONS[wid] && !RA.WEAPON_SLOT[wid]) RA.WEAPON_SLOT[wid] = slot;
      });
    });
  })();
  RA.slotOf = function (wid) { return RA.WEAPON_SLOT[wid] || 'primary'; };
  RA.weaponsInSlot = function (slot) {
    // OP weapons are merged in for verified admin/subadmin sessions only.
    var list = RA.WEAPON_ORDER.slice();
    if (RA.opWeaponsAllowed && RA.opWeaponsAllowed()) list = list.concat(RA.OP_WEAPON_ORDER);
    return list.filter(function (wid) { return RA.WEAPON_SLOT[wid] === slot; });
  };
  RA.visibleWeaponIds = function () {
    return (RA.opWeaponsAllowed && RA.opWeaponsAllowed()) ? RA.WEAPON_ORDER.concat(RA.OP_WEAPON_ORDER) : RA.WEAPON_ORDER.slice();
  };

  /* ============================== RARITY TIERS ============================== */
  RA.RARITIES = {
    common: { id: 'common', name: '일반', en: 'COMMON', color: '#8a9bb2', soft: '#e3eaf3', glow: 'rgba(138,155,178,.35)' },
    rare: { id: 'rare', name: '희귀', en: 'RARE', color: '#2f8bff', soft: '#dcebff', glow: 'rgba(47,139,255,.45)' },
    epic: { id: 'epic', name: '영웅', en: 'EPIC', color: '#9d6bff', soft: '#eee4ff', glow: 'rgba(157,107,255,.5)' },
    legendary: { id: 'legendary', name: '전설', en: 'LEGENDARY', color: '#f2a900', soft: '#fff1c2', glow: 'rgba(255,201,60,.65)' }
  };

  /* ============================== SKINS (v22.2 — procedural PATTERN / MATERIAL skins) ==============================
     pat : GLSL pattern id rendered on the 3D first-person viewmodel (gl.js skinApply) and mirrored as an
           SVG <pattern> in the armory art (weaponart.js). 0 = plain classic paint.
     keyPrice : unlocked with 🔑 Keys (earned by play). 💠 Riva stays admin-granted only. */
  RA.SKINS = [
    { id: 'classic', name: '클래식', sub: 'CLASSIC', price: 0, pat: 0, rarity: 'common', desc: '제식 기본 도색', dark: '#2b3444', body: '#4a596e', accent: '#93abc6', glow: '#cfe6ff', proj: '#ffffff' , fx: { tr:'#ffffff', tr2:'#dfe9ff', muzzle:'#ffe9c4', spark:'#ffe2b8', feed:'#cfe6ff' } },
    { id: 'neon', name: '네온 시안', sub: 'NEON CYAN', keyPrice: 2, pat: 1, rarity: 'rare', desc: '일렉트릭 시안 발광 격자', dark: '#0a2730', body: '#12414f', accent: '#00E5FF', glow: '#7ff8ff', proj: '#3df2ff', bg: 'repeating-linear-gradient(115deg, rgba(0,229,255,.85) 0 2px, transparent 2px 14px)' , fx: { tr:'#2df3ff', tr2:'#b9fbff', muzzle:'#7ff8ff', spark:'#5ff6ff', feed:'#00e5ff' } },
    { id: 'crimson', name: '크림슨 퓨리', sub: 'CRIMSON FURY', keyPrice: 2, pat: 2, rarity: 'rare', desc: '핏빛 크림슨 에너지 핏줄', dark: '#360b14', body: '#5a1622', accent: '#FF3B5C', glow: '#ff8a9c', proj: '#ff4d68', bg: 'repeating-linear-gradient(120deg, rgba(255,59,92,.55) 0 3px, rgba(54,11,20,.1) 3px 12px)' , fx: { tr:'#ff4d68', tr2:'#ffb3c0', muzzle:'#ff8a9c', spark:'#ff6b82', feed:'#ff3b5c' } },
    { id: 'gold', name: '골드 다마스쿠스', sub: 'GOLD DAMASCUS', keyPrice: 3, pat: 3, rarity: 'epic', desc: '흐르는 황금 물결 무늬', dark: '#2a2210', body: '#4a3b17', accent: '#FFC93C', glow: '#ffe9a0', proj: '#ffd95a', bg: 'repeating-linear-gradient(100deg, rgba(255,201,60,.75) 0 4px, rgba(74,59,23,.5) 4px 10px)' , fx: { tr:'#ffd24a', tr2:'#fff2b8', muzzle:'#ffe9a0', spark:'#ffe066', feed:'#ffc93c' } },
    { id: 'cyber', name: '사이버 회로', sub: 'CYBER CIRCUIT', keyPrice: 4, pat: 4, rarity: 'epic', desc: '발광 PCB 회로 네온', dark: '#1e0f36', body: '#33205c', accent: '#B15CFF', glow: '#e3b8ff', proj: '#c77dff', bg: 'linear-gradient(rgba(177,92,255,.30) 1px, transparent 1px) 0 0/12px 12px, linear-gradient(90deg, rgba(177,92,255,.30) 1px, transparent 1px) 0 0/12px 12px' , fx: { tr:'#c77dff', tr2:'#ecd6ff', muzzle:'#e3b8ff', spark:'#d09cff', feed:'#b15cff' } },
    { id: 'ice', name: '아이스 크리스탈', sub: 'ICE CRYSTAL', keyPrice: 5, pat: 5, rarity: 'legendary', desc: '빙결 결정 패싯 코팅', dark: '#0d263f', body: '#17456b', accent: '#9BE7FF', glow: '#ecfcff', proj: '#c8f5ff', bg: 'conic-gradient(from 45deg at 30% 30%, rgba(155,231,255,.5), transparent 25%, rgba(155,231,255,.4) 50%, transparent 75%, rgba(155,231,255,.5))' , fx: { tr:'#9be7ff', tr2:'#ffffff', muzzle:'#d9f7ff', spark:'#c8f5ff', feed:'#7fd8ff' } },
    /* ---- v5.0 ---- */
    { id: 'sunset', name: '선셋 오렌지', sub: 'SUNSET ORANGE', keyPrice: 2, pat: 6, rarity: 'rare', desc: '노을빛 오렌지 그라데이션', dark: '#3a1a0c', body: '#6b2f14', accent: '#FF8A3D', glow: '#ffd0a0', proj: '#ff9a4d', bg: 'linear-gradient(180deg, rgba(255,208,160,.7), rgba(255,138,61,.5) 45%, rgba(140,40,90,.55))' , fx: { tr:'#ff9a4d', tr2:'#ffd9a8', muzzle:'#ffc07a', spark:'#ffb066', feed:'#ff8a3d' } },
    { id: 'emerald', name: '에메랄드 베놈', sub: 'EMERALD VENOM', keyPrice: 4, pat: 7, rarity: 'epic', desc: '보석 패싯 에메랄드 발광', dark: '#0a2a1a', body: '#145236', accent: '#2ee68a', glow: '#aaffd0', proj: '#4dff9e', bg: 'repeating-linear-gradient(60deg, rgba(46,230,138,.45) 0 6px, rgba(10,42,26,.4) 6px 14px)' , fx: { tr:'#4dff9e', tr2:'#c6ffe0', muzzle:'#aaffd0', spark:'#6bffab', feed:'#2ee68a' } },
    { id: 'midnight', name: '미드나잇 카본', sub: 'MIDNIGHT CARBON', keyPrice: 2, pat: 8, rarity: 'rare', desc: '심야 전술 카본 위브', dark: '#0b0f1a', body: '#1b2438', accent: '#5c7cff', glow: '#a0b8ff', proj: '#8aa4ff', bg: 'repeating-linear-gradient(45deg, rgba(92,124,255,.18) 0 3px, rgba(11,15,26,.6) 3px 6px)' , fx: { tr:'#8aa4ff', tr2:'#d0dcff', muzzle:'#a0b8ff', spark:'#9db4ff', feed:'#5c7cff' } },
    { id: 'prism', name: '크로마 프리즘', sub: 'CHROMA PRISM', keyPrice: 6, pat: 9, rarity: 'legendary', desc: '무지개빛 프리즘 순환 코팅', dark: '#1a0f2e', body: '#2e2466', accent: '#ff5cf0', glow: '#7df9ff', proj: '#ffe45c', bg: 'linear-gradient(115deg, #ff5cf0, #ffe45c, #7df9ff, #8f7bff, #ff5cf0)' , fx: { tr:'#ff5cf0', tr2:'#7df9ff', muzzle:'#ffe45c', spark:'#7df9ff', feed:'#ff5cf0', rainbow:true } },
    /* ---- v22.2 new patterned skins ---- */
    { id: 'carbon', name: '카본 파이버', sub: 'CARBON FIBER', keyPrice: 3, pat: 10, rarity: 'rare', desc: '대각선 우븐 카본 + 실버 스레드', dark: '#14171d', body: '#232830', accent: '#aeb9c6', glow: '#e6eef7', proj: '#dfe9f5', bg: 'repeating-linear-gradient(45deg, #14171d 0 5px, #2c333d 5px 10px), repeating-linear-gradient(-45deg, rgba(174,185,198,.25) 0 2px, transparent 2px 10px)' , fx: { tr:'#dfe9f5', tr2:'#ffffff', muzzle:'#e6eef7', spark:'#cfdbe8', feed:'#aeb9c6' } },
    { id: 'galaxy', name: '갤럭시 성운', sub: 'GALAXY NEBULA', keyPrice: 5, pat: 11, rarity: 'legendary', desc: '별빛과 성운이 흐르는 우주', dark: '#120a2e', body: '#2b1c5e', accent: '#b388ff', glow: '#8fe3ff', proj: '#c69dff', bg: 'radial-gradient(circle at 30% 30%, #b388ff 0 3%, transparent 25%), radial-gradient(circle at 70% 65%, #8fe3ff 0 3%, transparent 28%), linear-gradient(140deg, #120a2e, #2b1c5e 55%, #0a1030)' , fx: { tr:'#c69dff', tr2:'#8fe3ff', muzzle:'#b388ff', spark:'#9fd8ff', feed:'#b388ff' } },
    { id: 'magma', name: '용암 크랙', sub: 'MAGMA CRACK', keyPrice: 5, pat: 12, rarity: 'legendary', desc: '흑요석을 가르는 발광 균열', dark: '#1a0e0a', body: '#3a1a10', accent: '#ff6a1a', glow: '#ffd05a', proj: '#ff7a2e', bg: 'radial-gradient(circle at 30% 40%, rgba(255,106,26,.8), transparent 35%), radial-gradient(circle at 75% 70%, rgba(255,208,90,.55), transparent 30%), linear-gradient(160deg, #1a0e0a, #3a1a10)' , fx: { tr:'#ff7a2e', tr2:'#ffd05a', muzzle:'#ffb04a', spark:'#ff9a3c', feed:'#ff6a1a' } },
    { id: 'tiger', name: '타이거 스트라이프', sub: 'TIGER STRIPE', keyPrice: 3, pat: 13, rarity: 'epic', desc: '호랑이 줄무늬 오렌지', dark: '#241a08', body: '#c9761a', accent: '#ffb52e', glow: '#ffe08a', proj: '#ffc84d', bg: 'repeating-linear-gradient(100deg, #c9761a 0 10px, #1a1206 10px 18px)' , fx: { tr:'#ffc84d', tr2:'#ffe9a8', muzzle:'#ffe08a', spark:'#ffd166', feed:'#ffb52e' } },
    { id: 'pixel_camo', name: '디지털 카모', sub: 'DIGITAL CAMO', keyPrice: 3, pat: 14, rarity: 'epic', desc: '픽셀 블록 디지털 위장', dark: '#20261c', body: '#55603f', accent: '#97a86b', glow: '#d7e6a8', proj: '#b9d07a', bg: 'conic-gradient(#55603f 25%, #97a86b 0 50%, #20261c 0 75%, #97a86b 0) 0 0/16px 16px' , fx: { tr:'#b9d07a', tr2:'#e2f0b8', muzzle:'#d7e6a8', spark:'#c8dd8e', feed:'#97a86b' } },
    { id: 'holo', name: '홀로그램', sub: 'HOLOGRAM', keyPrice: 6, pat: 15, rarity: 'legendary', desc: '무지갯빛 스캔라인 홀로그램', dark: '#0b1c2a', body: '#1f4a5e', accent: '#62f0ff', glow: '#ff9df5', proj: '#8ff6ff', bg: 'linear-gradient(115deg, rgba(98,240,255,.7), rgba(255,157,245,.6), rgba(255,228,92,.6), rgba(98,240,255,.7))' , fx: { tr:'#8ff6ff', tr2:'#ff9df5', muzzle:'#62f0ff', spark:'#a6f8ff', feed:'#62f0ff' } },
    { id: 'sakura', name: '사쿠라 에디션', sub: 'SAKURA EDITION', keyPrice: 5, pat: 16, rarity: 'legendary', desc: '파스텔 벚꽃잎 + 골드 포인트', dark: '#3a1f2c', body: '#d76a8f', accent: '#ffc0d6', glow: '#fff1f6', proj: '#ffb3cf', bg: 'radial-gradient(circle at 25% 30%, rgba(255,192,214,.95) 0 8%, transparent 9%), radial-gradient(circle at 70% 70%, rgba(255,241,246,.9) 0 7%, transparent 8%), linear-gradient(150deg, #ffd9e6, #d76a8f)' , fx: { tr:'#ffb3cf', tr2:'#fff1f6', muzzle:'#ffc0d6', spark:'#ffd0e2', feed:'#ff8ab5' } },
    { id: 'void', name: '보이드 글로우', sub: 'VOID GLOW', keyPrice: 7, pat: 17, rarity: 'legendary', desc: '심연의 보랏빛 소용돌이', dark: '#08060f', body: '#1a1230', accent: '#8d4dff', glow: '#c9a6ff', proj: '#a76bff', bg: 'radial-gradient(circle at 50% 55%, rgba(141,77,255,.8), rgba(8,6,15,.9) 70%)' , fx: { tr:'#a76bff', tr2:'#d9bfff', muzzle:'#c9a6ff', spark:'#b98aff', feed:'#8d4dff' } },
    { id: 'crimson_dragon', name: '크림슨 드래곤', sub: 'CRIMSON DRAGON', keyPrice: 6, pat: 18, rarity: 'legendary', desc: '용비늘 크림슨 + 골드 엣지', dark: '#2a0609', body: '#6e1017', accent: '#ff3b30', glow: '#ffcf6b', proj: '#ff5a4a', bg: 'repeating-radial-gradient(circle at 0 0, #6e1017 0 8px, #ffcf6b 8px 9px, transparent 9px 12px)' , fx: { tr:'#ff5a4a', tr2:'#ffcf6b', muzzle:'#ff8a5a', spark:'#ffb04a', feed:'#ff3b30' } }
  ];
  /* v23.0 — every skin carries a firing-effect palette (fx): tracer ribbon, tracer core, muzzle flash,
     impact spark and killfeed accent. Prism cycles the hue over time (rainbow: true). */
  RA.SKINS.forEach(function (s) {
    if (!s.fx) s.fx = { tr: s.proj || '#ffffff', tr2: '#ffffff', muzzle: s.glow || '#ffffff', spark: s.proj || '#ffffff', feed: s.accent || '#ffffff' };
  });
  /* v24.0 — extend every skin palette with hitmarker tint (hm) · impact ring (ring) · bullet decal (decal).
     hm/ring use the skin's bright spark colour so the X and the expanding ring read instantly on impact;
     decal uses the tracer core (tr2) for an energy scorch that lingers on the surface. Prism cycles at runtime. */
  RA.SKINS.forEach(function (s) {
    var f = s.fx;
    if (!f.hm) f.hm = f.spark || f.tr || '#ffffff';
    if (!f.ring) f.ring = f.spark || f.tr || '#ffffff';
    if (!f.decal) f.decal = f.tr2 || f.spark || f.tr || '#ffffff';
  });
  RA.SKIN_BY_ID = {};
  RA.SKINS.forEach(function (s) { RA.SKIN_BY_ID[s.id] = s; });
  /* v25.0 — skin-family decal glyphs + hitmarker/kill sound nuance tint.
     decal shapes: galaxy=star/nebula · magma=crack · ice=snowflake · sakura=petal · cyber/holo=hex circuit ·
     crimson_dragon/tiger=claw scratch · everything else = classic scorch ring. */
  /* v26.0 — 4 new decal glyphs (11 total): gold=crest (crown) · prism=prism (chroma) · void=void (accretion spiral) · pixel_camo=pixel (digital camo blocks) */
  RA.SKIN_DECAL_SHAPE = { galaxy: 'star', magma: 'crack', ice: 'snow', sakura: 'petal', cyber: 'hex', holo: 'hex', crimson_dragon: 'claw', tiger: 'claw', gold: 'crest', prism: 'prism', void: 'void', pixel_camo: 'pixel' };
  RA.DECAL_SHAPES = ['ring', 'star', 'crack', 'snow', 'petal', 'hex', 'claw', 'crest', 'prism', 'void', 'pixel'];
  RA.skinDecalShape = function (skin) {
    var id = (skin && typeof skin === 'object') ? skin.id : skin;
    return RA.SKIN_DECAL_SHAPE[id] || 'ring';
  };
  RA.SKIN_TINT = { ice: 'ice', magma: 'magma', cyber: 'cyber', holo: 'cyber', sakura: 'sakura', crimson_dragon: 'dragon' };
  RA.skinTint = function (skin) {
    var id = (skin && typeof skin === 'object') ? skin.id : skin;
    return RA.SKIN_TINT[id] || '';
  };

  /* ============================== AVATAR CATALOG (v7.0 expanded cosmetics) ==============================
     price: 리바(💠 · 관리자 지급 전용) / keyPrice: 열쇠(🔑 · 플레이로 획득) / 둘 다 없으면 기본 무료.
     kinds: head · face · outfit · back · aura  */
  RA.AVATAR = {
    heads: [
      { id: 'none', name: '기본', sub: 'CLASSIC HAIR', price: 0, rarity: 'common', desc: '기본 헤어 스타일' },
      { id: 'cap', name: '캡 모자', sub: 'STREET CAP', price: 120, rarity: 'common', desc: '스트리트 캡 모자', color: '#e6283f' },
      { id: 'beanie', name: '비니', sub: 'KNIT BEANIE', price: 150, rarity: 'common', desc: '니트 비니', color: '#2f6df6' },
      { id: 'headset', name: '헤드셋', sub: 'GAMING HEADSET', price: 220, rarity: 'rare', desc: '게이밍 헤드셋', color: '#1e2530', glow: '#00e5ff' },
      { id: 'goggles', name: '고글', sub: 'SPORT GOGGLES', price: 280, rarity: 'rare', desc: '스포츠 고글', color: '#ffc93c', glass: '#ffd35a' },
      { id: 'crown', name: '골드 크라운', sub: 'GOLD CROWN', price: 500, rarity: 'legendary', desc: '챔피언 크라운', color: '#ffd34d', gem: '#ff3b5c' },
      /* ---- v7.0 new 6 (keys) ---- */
      { id: 'helmet', name: '전투 헬멧', sub: 'COMBAT HELMET', keyPrice: 2, rarity: 'common', desc: '터프한 전투 헬멧', color: '#3b4a63', glow: '#00e5ff' },
      { id: 'headband', name: '닌자 머리띠', sub: 'NINJA HEADBAND', keyPrice: 2, rarity: 'common', desc: '바람에 나부끼는 머리띠', color: '#e6283f', glow: '#ff6b80' },
      { id: 'bunny', name: '토끼 귀', sub: 'BUNNY EARS', keyPrice: 3, rarity: 'rare', desc: '쫑긋 토끼 귀', color: '#f4f7fb', inner: '#ff8fb1' },
      { id: 'cat', name: '고양이 귀', sub: 'CAT EARS', keyPrice: 3, rarity: 'rare', desc: '야옹 고양이 귀', color: '#2b3340', inner: '#ff7aa2' },
      { id: 'halo', name: '천사 링', sub: 'ANGEL HALO', keyPrice: 5, rarity: 'epic', desc: '머리 위 빛나는 링', color: '#ffe066', glow: '#fff3b0' },
      { id: 'horns', name: '데빌 혼', sub: 'DEVIL HORNS', keyPrice: 5, rarity: 'epic', desc: '뾰족한 악마 뿔', color: '#e6283f', glow: '#ff6b80' }
    ],
    outfits: [
      /* v7.0 — classic starter blocky colorway: bright yellow head & arms · bright blue torso · green legs */
      { id: 'classic', name: '클래식 블록키', sub: 'CLASSIC BLOCKY', price: 0, rarity: 'common', desc: '옐로 헤드 · 블루 토르소 · 그린 레그', skin: '#f5d43c', body: '#0f6fd6', dark: '#0b4a93', sleeve: '#f5d43c', trim: '#0b4f9e', pants: '#3f9b4a', shoe: '#2c6e37' },
      { id: 'charcoal', name: '클래식 차콜', sub: 'CLASSIC CHARCOAL', price: 0, rarity: 'common', desc: '기본 차콜 후디', body: '#3b4453', dark: '#242a35', sleeve: '#5b6678', trim: '#00e5ff', pants: '#262c38', shoe: '#00e5ff' },
      { id: 'cyan', name: '시안 테크', sub: 'CYAN TECH', price: 180, rarity: 'rare', desc: '시안 테크웨어', body: '#0f93b8', dark: '#0b3a4a', sleeve: '#163e4c', trim: '#5ef2ff', pants: '#163642', shoe: '#5ef2ff' },
      { id: 'crimson', name: '크림슨 스트리트', sub: 'CRIMSON STREET', price: 220, rarity: 'rare', desc: '크림슨 스트리트', body: '#c4203a', dark: '#4a0d18', sleeve: '#2a1c22', trim: '#ff6b80', pants: '#2a1c22', shoe: '#ff6b80' },
      { id: 'white', name: '화이트 클린', sub: 'WHITE CLEAN', price: 260, rarity: 'rare', desc: '클린 화이트', body: '#dfe8f2', dark: '#8ea2b8', sleeve: '#b8c8da', trim: '#00c8e8', pants: '#2a323f', shoe: '#00e5ff' },
      { id: 'gold', name: '골드 엘리트', sub: 'GOLD ELITE', price: 420, rarity: 'epic', desc: '골드 엘리트', body: '#d4a01f', dark: '#5a4210', sleeve: '#3a3224', trim: '#ffe9a0', pants: '#2b2922', shoe: '#ffe08a' },
      { id: 'purple', name: '미드나잇 퍼플', sub: 'MIDNIGHT PURPLE', price: 360, rarity: 'epic', desc: '미드나잇 퍼플', body: '#5a35a8', dark: '#1d1038', sleeve: '#2a1f42', trim: '#c48bff', pants: '#1f1a30', shoe: '#c48bff' },
      /* ---- v7.0 new 4 (keys) ---- */
      { id: 'sky', name: '스카이 블루', sub: 'SKY BLUE', keyPrice: 2, rarity: 'rare', desc: '맑은 하늘빛 후디', body: '#2f8bff', dark: '#143a6b', sleeve: '#1c5fbd', trim: '#9fe8ff', pants: '#17304f', shoe: '#9fe8ff' },
      { id: 'forest', name: '포레스트 캠퍼', sub: 'FOREST CAMPER', keyPrice: 2, rarity: 'rare', desc: '숲속 캠퍼 룩', body: '#2f8f52', dark: '#143d24', sleeve: '#1f5c36', trim: '#b6ff8a', pants: '#20301f', shoe: '#d9a441' },
      { id: 'pink', name: '네온 핑크', sub: 'NEON PINK', keyPrice: 3, rarity: 'epic', desc: '킥 받는 네온 핑크', body: '#ff3d8b', dark: '#5a0f33', sleeve: '#3d1430', trim: '#ffd1ea', pants: '#2a1524', shoe: '#ffd1ea' },
      { id: 'shadow', name: '섀도우 블랙', sub: 'SHADOW BLACK', keyPrice: 3, rarity: 'epic', desc: '올블랙 스텔스', body: '#1a1f2b', dark: '#0a0d14', sleeve: '#262d3d', trim: '#7c8cff', pants: '#0e1219', shoe: '#7c8cff' }
    ],
    faces: [
      { id: 'classic', name: '클래식', sub: 'CLASSIC', price: 0, rarity: 'common', desc: '기본 블록 얼굴', eyes: '#1b202b' },
      { id: 'smile', name: '미소', sub: 'SMILE', price: 100, rarity: 'common', desc: '싱글벙글 미소', eyes: '#1b202b' },
      { id: 'serious', name: '진지', sub: 'SERIOUS', price: 100, rarity: 'common', desc: '진지한 표정', eyes: '#1b202b' },
      { id: 'shades', name: '쿨 선글라스', sub: 'COOL SHADES', price: 140, rarity: 'rare', desc: '블록 선글라스', eyes: '#0c1018' },
      { id: 'visor', name: '사이버 바이저', sub: 'CYBER VISOR', price: 240, rarity: 'epic', desc: '시안 발광 바이저', eyes: '#00e5ff', glow: '#00e5ff' },
      { id: 'neon', name: '네온 글로우', sub: 'NEON GLOW', price: 320, rarity: 'legendary', desc: '네온 발광 눈', eyes: '#7df6ff', glow: '#7df6ff' },
      /* ---- v7.0 new 3 (keys) ---- */
      { id: 'cyber', name: '사이버 고글', sub: 'CYBER GOGGLES', keyPrice: 4, rarity: 'epic', desc: '듀얼 렌즈 사이버 고글', eyes: '#00e5ff', glow: '#00e5ff', frame: '#1e2530' },
      { id: 'mask', name: '배틀 마스크', sub: 'BATTLE MASK', keyPrice: 3, rarity: 'rare', desc: '필터 달린 배틀 마스크', eyes: '#1b202b', color: '#2b3444', glow: '#00e5ff' },
      { id: 'star', name: '별 글래스', sub: 'STAR GLASSES', keyPrice: 4, rarity: 'epic', desc: '별모양 반짝 글래스', eyes: '#ffd43b', glow: '#ffe066' }
    ],
    backs: [
      { id: 'none', name: '없음', sub: 'NONE', price: 0, rarity: 'common', desc: '등 장식 없음' },
      { id: 'backpack', name: '택티컬 백팩', sub: 'TACTICAL BACKPACK', keyPrice: 2, rarity: 'common', desc: '든든한 택티컬 백팩', color: '#3b4a63', trim: '#00e5ff' },
      { id: 'cape', name: '히어로 망토', sub: 'HERO CAPE', keyPrice: 3, rarity: 'rare', desc: '바람을 가르는 망토', color: '#e6283f', trim: '#ffd34d' },
      { id: 'katana', name: '카타나 꽂이', sub: 'KATANA SHEATH', keyPrice: 3, rarity: 'rare', desc: '등에 멘 카타나', color: '#1b202b', trim: '#e8f6ff', glow: '#7df6ff' },
      { id: 'shield', name: '배틀 실드', sub: 'BATTLE SHIELD', keyPrice: 4, rarity: 'epic', desc: '등에 멘 라운드 실드', color: '#2f8bff', trim: '#ffe066' },
      { id: 'wings', name: '네온 윙', sub: 'NEON WINGS', keyPrice: 5, rarity: 'epic', desc: '빛나는 네온 날개', color: '#7df6ff', glow: '#00e5ff' },
      { id: 'jetpack', name: '제트팩', sub: 'JETPACK', keyPrice: 5, rarity: 'epic', desc: '불꽃 뿜는 제트팩', color: '#ff8a3d', trim: '#39424f', glow: '#ffe066' }
    ],
    auras: [
      { id: 'none', name: '없음', sub: 'NONE', price: 0, rarity: 'common', desc: '오라 없음' },
      { id: 'ring', name: '글로우 링', sub: 'GLOW RING', keyPrice: 1, rarity: 'common', desc: '발밑 글로우 링', color: '#00e5ff', glow: '#9ff8ff' },
      { id: 'spark', name: '스파크', sub: 'SPARK TRAIL', keyPrice: 3, rarity: 'rare', desc: '톡톡 튀는 스파크', color: '#ffe066', glow: '#fff7c2' },
      { id: 'inferno', name: '이모탈 파이어', sub: 'INFERNO AURA', keyPrice: 5, rarity: 'epic', desc: '타오르는 불꽃 오라', color: '#ff6a2a', glow: '#ffe066' },
      { id: 'frost', name: '프로스트 오라', sub: 'FROST AURA', keyPrice: 5, rarity: 'epic', desc: '서리 결정 오라', color: '#8fe8ff', glow: '#e8fbff' },
      { id: 'rainbow', name: '레인보우 오라', sub: 'RAINBOW AURA', keyPrice: 8, rarity: 'legendary', desc: '무지갯빛 오라', color: '#ff5cf0', glow: '#7df9ff' }
    ]
  };
  ['heads', 'outfits', 'faces', 'backs', 'auras'].forEach(function (cat) { RA.AVATAR[cat + '_BY_ID'] = {}; RA.AVATAR[cat].forEach(function (it) { RA.AVATAR[cat + '_BY_ID'][it.id] = it; }); });
  RA.AVATAR_KINDS = ['head', 'outfit', 'face', 'back', 'aura'];
  RA.AVATAR_FREE = function (it) { return !!it && ((!it.price && !it.keyPrice) || it.price === 0); }; 

  /* ============================== v15.0 AVATAR STUDIO CATALOG ==============================
     Modular avatar studio: 11 part slots + free HEX colour pickers + body sliders.
     Legacy v7/v8 ids (head/face/outfit/back/aura) keep their exact ids, prices and unlock state.
     price: 리바(💠 · 관리자 지급 전용) · keyPrice: 열쇠(🔑 · 플레이로 획득) · neither → free starter. */
  (function () {
    var A = RA.AVATAR;

    /* ---- extended legacy slots ---- */
    A.heads.push(
      { id: 'tophat', name: '탑햇', sub: 'TOP HAT', keyPrice: 3, rarity: 'rare', desc: '신사적인 톱햇', color: '#1b202b', band: '#e6283f', ic: '🎩' },
      { id: 'wizard', name: '마법사 모자', sub: 'WIZARD HAT', keyPrice: 3, rarity: 'rare', desc: '별이 반짝이는 뾰족 모자', color: '#5b2fb8', glow: '#c9a2ff', ic: '🧙' },
      { id: 'cowboy', name: '카우보이 모자', sub: 'COWBOY HAT', keyPrice: 2, rarity: 'common', desc: '넓은 챙의 카우보이 햇', color: '#8a5a2b', ic: '🤠' },
      { id: 'samurai', name: '사무라이 투구', sub: 'SAMURAI KABUTO', keyPrice: 5, rarity: 'epic', desc: '초승달 장식이 빛나는 투구', color: '#2b3444', glow: '#ffd34d', ic: '⚔️' },
      { id: 'beret', name: '베레모', sub: 'BERET', price: 0, rarity: 'common', desc: '살짝 기울인 베레모', color: '#c4203a', ic: '🎨' },
      { id: 'pirate', name: '해적 두건', sub: 'PIRATE BANDANA', keyPrice: 2, rarity: 'common', desc: '바람에 날리는 해적 두건', color: '#1b202b', trim: '#e6283f', ic: '🏴‍☠️' },
      { id: 'viking', name: '바이킹 투구', sub: 'VIKING HELM', keyPrice: 4, rarity: 'epic', desc: '거대한 뿔이 달린 철투구', color: '#8e9bb0', glow: '#ffe066', ic: '🪖' },
      { id: 'flowers', name: '꽃 화환', sub: 'FLOWER CROWN', price: 0, rarity: 'common', desc: '머리에 쓴 봄꽃 화환', color: '#ff7aa2', glow: '#fff3b0', ic: '🌸' },
      { id: 'bucket', name: '벼킷햇', sub: 'BUCKET HAT', price: 0, rarity: 'common', desc: '캐주얼 벼킷햇', color: '#3d8f6a', ic: '👒' },
      { id: 'dragon', name: '드래곤 뿔', sub: 'DRAGON HORNS', keyPrice: 5, rarity: 'epic', desc: '뒤로 뻗은 용의 뿔', color: '#2e7d4f', glow: '#ffd34d', ic: '🐉' },
      { id: 'tiara', name: '티아라', sub: 'CRYSTAL TIARA', price: 300, rarity: 'legendary', desc: '보석이 빛나는 티아라', color: '#9be7ff', gem: '#ff5cf0', ic: '👑' },
      { id: 'cyborg', name: '사이보그 헬름', sub: 'CYBORG HELM', price: 260, rarity: 'epic', desc: '안테나와 발광 센서가 달린 하프 헬름', color: '#2a3140', glow: '#00e5ff', ic: '🤖' }
    );

    A.faces.push(
      { id: 'neon_goggles', name: '네온 고글', sub: 'NEON GOGGLES', keyPrice: 3, rarity: 'rare', desc: '네온으로 빛나는 왕고글', color: '#101820', glow: '#00e5ff', ic: '🥽' },
      { id: 'cyber_mask', name: '사이버 마스크', sub: 'CYBER MASK', keyPrice: 4, rarity: 'epic', desc: '마젠타 회로가 흐르는 마스크', color: '#141a22', glow: '#ff2bd6', ic: '😷' },
      { id: 'sunglasses', name: '선글라스', sub: 'SUNGLASSES', price: 0, rarity: 'common', desc: '시크한 블랙 선글라스', color: '#11151c', glow: '#7df6ff', ic: '🕶️' },
      { id: 'eyepatch', name: '안대', sub: 'EYE PATCH', price: 0, rarity: 'common', desc: '한쪽 눈을 가린 해적 안대', color: '#15181f', trim: '#e6283f', ic: '🏴' },
      { id: 'vr_visor', name: 'VR 바이저', sub: 'VR VISOR', keyPrice: 4, rarity: 'epic', desc: '스캔라인이 흐르는 VR 헤드셋', color: '#232a35', glow: '#7df6ff', ic: '🕹️' },
      { id: 'fox_mask', name: '여우 가면', sub: 'FOX MASK', keyPrice: 3, rarity: 'rare', desc: '붉은 문양의 여우 가면', color: '#f4f7fb', trim: '#e6283f', ic: '🦊' },
      { id: 'pixel', name: '픽셀 글래스', sub: 'PIXEL SHADES', keyPrice: 2, rarity: 'common', desc: '8비트 픽셀 안경', color: '#11151c', glow: '#ffe066', ic: '👾' },
      { id: 'monocle', name: '단안경', sub: 'GOLD MONOCLE', price: 0, rarity: 'common', desc: '우아한 황금 단안경', color: '#ffd34d', glow: '#9be7ff', ic: '🧐' },
      { id: 'skull_mask', name: '해골 마스크', sub: 'SKULL MASK', price: 240, rarity: 'epic', desc: '하반신을 덮는 해골 턱', color: '#e8eef5', glow: '#11151c', ic: '💀' }
    );

    A.outfits.push(
      { id: 'ninja', name: '섀도 닌자', sub: 'SHADOW NINJA', keyPrice: 3, rarity: 'rare', desc: '밤을 걷는 닌자 복장', body: '#1b2230', dark: '#0c1018', sleeve: '#232c3d', trim: '#e6283f', pants: '#12161f', shoe: '#e6283f', skin: '#e0b58c' },
      { id: 'knight', name: '스틸 나이트', sub: 'STEEL KNIGHT', keyPrice: 4, rarity: 'epic', desc: '금장이 들어간 강철 갑옷', body: '#9aa8bd', dark: '#5b687c', sleeve: '#8593a8', trim: '#ffd34d', pants: '#4a5568', shoe: '#ffd34d', skin: '#f2c69d' },
      { id: 'royal', name: '로열 가운', sub: 'ROYAL ROBE', price: 320, rarity: 'legendary', desc: '보랏빛 왕실 예복', body: '#6b2fb8', dark: '#2e1457', sleeve: '#4b1f85', trim: '#ffd34d', pants: '#2e1457', shoe: '#ffd34d', skin: '#f2c69d' },
      { id: 'hazard', name: '해저드 슈트', sub: 'HAZMAT SUIT', keyPrice: 2, rarity: 'common', desc: '노란 방호복', body: '#f2d024', dark: '#2b2f36', sleeve: '#e0c020', trim: '#2b2f36', pants: '#2b2f36', shoe: '#2b2f36', skin: '#f2c69d' },
      { id: 'punk', name: '펑크 재킷', sub: 'PUNK JACKET', keyPrice: 3, rarity: 'rare', desc: '네온 스터드 가죽 재킷', body: '#1e1e24', dark: '#0d0d10', sleeve: '#2b2b33', trim: '#ff2bd6', pants: '#2b2b33', shoe: '#ff2bd6', skin: '#e8b48f' },
      { id: 'astro', name: '어스트로 슈트', sub: 'ASTRO SUIT', price: 380, rarity: 'legendary', desc: '주황 트림의 우주복', body: '#e8eef5', dark: '#9aa8bd', sleeve: '#cfd9e6', trim: '#ff8a3d', pants: '#cfd9e6', shoe: '#ff8a3d', skin: '#f2c69d' }
    );

    A.backs.push(
      { id: 'angel', name: '천사 날개', sub: 'ANGEL WINGS', keyPrice: 6, rarity: 'epic', desc: '눈처럼 하얀 천사 날개', color: '#f4f7fb', trim: '#ffffff', glow: '#ffe9a0', ic: '👼' },
      { id: 'devil', name: '악마 날개', sub: 'DEMON WINGS', keyPrice: 6, rarity: 'epic', desc: '검붉은 박쥐 날개', color: '#7a1220', trim: '#2a0c12', glow: '#ff3b5c', ic: '😈' },
      { id: 'drone', name: '호버 드론', sub: 'HOVER DRONE', keyPrice: 4, rarity: 'rare', desc: '어깨 뒤를 따라다니는 드론', color: '#2b3444', trim: '#00e5ff', glow: '#7df6ff', ic: '🛸' },
      { id: 'guitar', name: '일렉 기타', sub: 'ELECTRIC GUITAR', keyPrice: 3, rarity: 'common', desc: '등에 멘 록 기타', color: '#e6283f', trim: '#ffd34d', glow: '#7df6ff', ic: '🎸' },
      { id: 'banner', name: '영웅 깃발', sub: 'HERO BANNER', keyPrice: 3, rarity: 'rare', desc: '바람에 펄럭이는 깃발', color: '#2f8bff', trim: '#ffd34d', glow: '#ffffff', ic: '🚩' },
      { id: 'lantern', name: '등불', sub: 'SPIRIT LANTERN', keyPrice: 2, rarity: 'common', desc: '따뜻하게 빛나는 등불', color: '#2b2416', trim: '#8a5a2b', glow: '#ffd35a', ic: '🏮' },
      { id: 'scythe', name: '사신의 낫', sub: 'REAPER SCYTHE', keyPrice: 5, rarity: 'epic', desc: '등에 멘 거대한 낫', color: '#2b2f3a', trim: '#c4f0ff', glow: '#7df6ff', ic: '⚰️' },
      { id: 'rocket', name: '로켓 부스터', sub: 'ROCKET THRUSTER', price: 320, rarity: 'legendary', desc: '불꽃을 뿜는 초대형 로켓', color: '#dfe8f2', trim: '#e6283f', glow: '#ffb347', ic: '🚀' }
    );

    A.auras.push(
      { id: 'volt', name: '볼트 오라', sub: 'VOLT AURA', keyPrice: 4, rarity: 'rare', desc: '지지직 번쩍이는 전격 오라', color: '#ffe066', glow: '#7df6ff', ic: '⚡' },
      { id: 'toxic', name: '톡식 오라', sub: 'TOXIC AURA', keyPrice: 4, rarity: 'rare', desc: '독성 초록 연기 오라', color: '#6bff5c', glow: '#d8ff7a', ic: '☠️' },
      { id: 'sakura', name: '사쿠라 오라', sub: 'SAKURA AURA', keyPrice: 4, rarity: 'rare', desc: '벚꽃잎이 흩날리는 오라', color: '#ff9ecb', glow: '#ffe3f1', ic: '🌺' },
      { id: 'galaxy', name: '갤럭시 오라', sub: 'GALAXY AURA', price: 420, rarity: 'legendary', desc: '별자리가 도는 은하 오라', color: '#7b5cff', glow: '#ff5cf0', ic: '🌌' },
      { id: 'golden', name: '골든 오라', sub: 'GOLDEN AURA', price: 380, rarity: 'legendary', desc: '황금빛 챔피언 오라', color: '#ffc93c', glow: '#fff3b0', ic: '🏆' },
      { id: 'void', name: '보이드 오라', sub: 'VOID AURA', keyPrice: 8, rarity: 'legendary', desc: '심연이 소용돌이치는 오라', color: '#6a2bff', glow: '#1b0a3a', ic: '🕳️' }
    );

    /* ---- v15.0 new slots ---- */
    A.skins = [
      { id: 'auto', name: '자동', sub: 'OUTFIT DEFAULT', price: 0, rarity: 'common', desc: '복장에 저장된 기본 피부톤', hex: '', ic: '🎯' },
      { id: 'snow', name: '스노우', sub: 'SNOW', price: 0, rarity: 'common', desc: '눈처럼 하얀 피부톤', hex: '#fff1e6' },
      { id: 'porcelain', name: '포슬린', sub: 'PORCELAIN', price: 0, rarity: 'common', desc: '도자기처럼 맑은 피부톤', hex: '#ffe4cf' },
      { id: 'ivory', name: '아이보리', sub: 'IVORY', price: 0, rarity: 'common', desc: '상아빛 피부톤', hex: '#f7dfc4' },
      { id: 'cream', name: '크림', sub: 'CREAM', price: 0, rarity: 'common', desc: '크림빛 피부톤', hex: '#f2d3ae' },
      { id: 'peach', name: '피치', sub: 'PEACH', price: 0, rarity: 'common', desc: '복숭아빛 피부톤', hex: '#f5c9a0' },
      { id: 'rose', name: '로즈', sub: 'ROSE', price: 0, rarity: 'common', desc: '장밋빛 피부톤', hex: '#f0b592' },
      { id: 'honey', name: '허니', sub: 'HONEY', price: 0, rarity: 'common', desc: '꿀빛 피부톤', hex: '#e8b47a' },
      { id: 'apricot', name: '애프리콧', sub: 'APRICOT', price: 0, rarity: 'common', desc: '살구빛 피부톤', hex: '#e6a56f' },
      { id: 'sand', name: '샌드', sub: 'SAND', price: 0, rarity: 'common', desc: '모래빛 피부톤', hex: '#d9a273' },
      { id: 'tan', name: '탠', sub: 'TAN', price: 0, rarity: 'common', desc: '햇볕에 그을린 피부톤', hex: '#c98f66' },
      { id: 'bronze', name: '브론즈', sub: 'BRONZE', price: 0, rarity: 'common', desc: '청동빛 피부톤', hex: '#b9784f' },
      { id: 'caramel', name: '캐러멜', sub: 'CARAMEL', price: 0, rarity: 'common', desc: '캐러멜빛 피부톤', hex: '#a8673f' },
      { id: 'amber', name: '앰버', sub: 'AMBER', price: 0, rarity: 'common', desc: '호박빛 피부톤', hex: '#96593a' },
      { id: 'cocoa', name: '코코아', sub: 'COCOA', price: 0, rarity: 'common', desc: '코코아빛 피부톤', hex: '#7d4a2f' },
      { id: 'chestnut', name: '체스트넛', sub: 'CHESTNUT', price: 0, rarity: 'common', desc: '밤꽃빛 피부톤', hex: '#6b3d26' },
      { id: 'espresso', name: '에스프레소', sub: 'ESPRESSO', price: 0, rarity: 'common', desc: '진한 커피빛 피부톤', hex: '#4e2c1c' },
      { id: 'ebony', name: '에보니', sub: 'EBONY', price: 0, rarity: 'common', desc: '흑단빛 피부톤', hex: '#3a2117' },
      { id: 'obsidian', name: '옵시디언', sub: 'OBSIDIAN', price: 0, rarity: 'common', desc: '흑요석빛 피부톤', hex: '#2a1811' }
    ];

    A.hairs = [
      { id: 'short', name: '짧은 스포츠', sub: 'SPORT CROP', price: 0, rarity: 'common', desc: '깔끔한 스포츠 짧은 머리', color: '#1d222d', ic: '💇' },
      { id: 'spike', name: '스파이크', sub: 'SPIKY', price: 0, rarity: 'common', desc: '삐죽삐죽 스파이크 헤어', color: '#2a2f3a', ic: '🦔' },
      { id: 'bob', name: '단발 보브', sub: 'BOB CUT', price: 0, rarity: 'common', desc: '말끔한 단발 보브', color: '#3b2a1e', ic: '💇‍♀️' },
      { id: 'long', name: '장발', sub: 'LONG FLOW', keyPrice: 1, rarity: 'common', desc: '어깨까지 흐르는 긴 머리', color: '#2b1c14', ic: '💁' },
      { id: 'pony', name: '포니테일', sub: 'PONYTAIL', price: 0, rarity: 'common', desc: '뒤로 묶은 포니테일', color: '#5a3a22', ic: '🐴' },
      { id: 'twin', name: '트윈테일', sub: 'TWIN TAILS', keyPrice: 1, rarity: 'common', desc: '양갈래 트윈테일', color: '#ff7aa2', ic: '👧' },
      { id: 'curly', name: '곱슬', sub: 'CURLY', keyPrice: 2, rarity: 'rare', desc: '탱글탱글 곱슬머리', color: '#6b4423', ic: '🌀' },
      { id: 'mohawk', name: '모히칸', sub: 'MOHAWK', keyPrice: 2, rarity: 'rare', desc: '가운데 세운 모히칸', color: '#ff3b5c', ic: '🦃' },
      { id: 'wolf', name: '울프컷', sub: 'WOLF CUT', keyPrice: 1, rarity: 'common', desc: '층진 울프컷', color: '#3a3f4c', ic: '🐺' },
      { id: 'sidepart', name: '사이드파트', sub: 'SIDE PART', price: 0, rarity: 'common', desc: '가르마 탄 사이드파트', color: '#241a12', ic: '🎩' },
      { id: 'buzz', name: '삭발', sub: 'BUZZ CUT', price: 0, rarity: 'common', desc: '아주 짧은 삭발', color: '#0f1116', ic: '🪖' },
      { id: 'afro', name: '아프로', sub: 'AFRO', keyPrice: 2, rarity: 'rare', desc: '동글동글 아프로', color: '#2b1c14', ic: '🌳' },
      { id: 'braids', name: '댕기머리', sub: 'TWIN BRAIDS', keyPrice: 2, rarity: 'rare', desc: '길게 땋은 두 갈래 머리', color: '#1b1b22', ic: '🪢' },
      { id: 'slick', name: '포마드', sub: 'SLICK BACK', keyPrice: 1, rarity: 'common', desc: '윤기 흐르는 포마드', color: '#14161c', ic: '💈' },
      { id: 'messy', name: '헝클', sub: 'MESSY', keyPrice: 1, rarity: 'common', desc: '방금 일어난 헝클머리', color: '#7a4a22', ic: '🛏️' },
      { id: 'topknot', name: '상투', sub: 'TOP KNOT', keyPrice: 2, rarity: 'rare', desc: '위로 묶은 상투', color: '#1b1b22', ic: '🥋' },
      { id: 'hime', name: '히메컷', sub: 'HIME CUT', keyPrice: 3, rarity: 'rare', desc: '일자 앞머리의 히메컷', color: '#14161c', ic: '🎎' },
      { id: 'neon', name: '네온 스파이크', sub: 'NEON SPIKES', price: 260, rarity: 'epic', desc: '빛나는 네온 스파이크', color: '#00e5ff', glow: '#7df6ff', ic: '⚡' }
    ];

    A.eyes = [
      { id: 'auto', name: '자동', sub: 'FACE DEFAULT', price: 0, rarity: 'common', desc: '아이웨어/얼굴 기본 눈', ic: '🎯' },
      { id: 'classic', name: '클래식', sub: 'CLASSIC', price: 0, rarity: 'common', desc: '동그란 기본 눈', ic: '👁️' },
      { id: 'happy', name: '웃는 눈', sub: 'HAPPY', price: 0, rarity: 'common', desc: '웃음이 번지는 웃는 눈', ic: '😊' },
      { id: 'cool', name: '쿨', sub: 'COOL', price: 0, rarity: 'common', desc: '반쯤 감은 쿨한 눈', ic: '😎' },
      { id: 'angry', name: '분노', sub: 'ANGRY', price: 0, rarity: 'common', desc: '눈썹이 치켜올라간 분노', ic: '😠' },
      { id: 'star', name: '별눈', sub: 'STAR EYES', keyPrice: 1, rarity: 'rare', desc: '반짝반짝 별눈', ic: '🤩' },
      { id: 'heart', name: '하트눈', sub: 'HEART EYES', keyPrice: 1, rarity: 'rare', desc: '두근두근 하트눈', ic: '😍' },
      { id: 'cat', name: '고양이눈', sub: 'CAT EYES', price: 0, rarity: 'common', desc: '세로 동공 고양이눈', ic: '🐱' },
      { id: 'wink', name: '윙크', sub: 'WINK', price: 0, rarity: 'common', desc: '한쪽만 찡긋 윙크', ic: '😉' },
      { id: 'sleepy', name: '졸림', sub: 'SLEEPY', price: 0, rarity: 'common', desc: '스르르 감기는 졸린 눈', ic: '😪' },
      { id: 'shock', name: '놀람', sub: 'SHOCKED', price: 0, rarity: 'common', desc: '동그랗게 커진 놀란 눈', ic: '😲' },
      { id: 'glow', name: '네온 글로우', sub: 'NEON GLOW EYES', keyPrice: 2, rarity: 'epic', desc: '네온으로 빛나는 눈', ic: '💠' },
      { id: 'swirl', name: '빙글빙글', sub: 'SWIRL', keyPrice: 1, rarity: 'rare', desc: '어지러운 소용돌이 눈', ic: '😵' },
      { id: 'sharp', name: '매서운 눈', sub: 'SHARP', keyPrice: 1, rarity: 'common', desc: '날카롭게 찢어진 눈', ic: '🦅' }
    ];

    A.mouths = [
      { id: 'auto', name: '자동', sub: 'FACE DEFAULT', price: 0, rarity: 'common', desc: '아이웨어/얼굴 기본 입', ic: '🎯' },
      { id: 'smile', name: '미소', sub: 'SMILE', price: 0, rarity: 'common', desc: '부드러운 미소', ic: '🙂' },
      { id: 'grin', name: '씨익', sub: 'GRIN', price: 0, rarity: 'common', desc: '장난스런 씨익 웃음', ic: '😏' },
      { id: 'open', name: '오', sub: 'OPEN', price: 0, rarity: 'common', desc: '놀랐을 때의 동그란 입', ic: '😮' },
      { id: 'cat', name: '고양이입', sub: 'CAT MOUTH', price: 0, rarity: 'common', desc: 'ω 모양 고양이 입', ic: '😺' },
      { id: 'flat', name: '무표정', sub: 'FLAT', price: 0, rarity: 'common', desc: '일자 무표정', ic: '😐' },
      { id: 'frown', name: '삐침', sub: 'FROWN', price: 0, rarity: 'common', desc: '토라진 삐침 입', ic: '🙁' },
      { id: 'tongue', name: '메롱', sub: 'TONGUE', keyPrice: 1, rarity: 'common', desc: '혀를 내민 메롱', ic: '😛' },
      { id: 'fang', name: '송곳니', sub: 'FANG', keyPrice: 1, rarity: 'common', desc: '뾰족 송곳니 미소', ic: '😈' },
      { id: 'kiss', name: '뽀뽀', sub: 'KISS', price: 0, rarity: 'common', desc: '작은 뽀뽀 입', ic: '😗' },
      { id: 'bigsmile', name: '활짝', sub: 'BIG SMILE', keyPrice: 1, rarity: 'common', desc: '활짝 웃는 큰 미소', ic: '😁' }
    ];

    A.patterns = [
      { id: 'none', name: '없음', sub: 'NONE', price: 0, rarity: 'common', desc: '패턴 없음', ic: '⬜' },
      { id: 'stripe', name: '스트라이프', sub: 'STRIPES', price: 0, rarity: 'common', desc: '가로 줄무늬', ic: '🦓' },
      { id: 'gradient', name: '그라디언트', sub: 'GRADIENT', price: 0, rarity: 'common', desc: '위에서 아래로 흐르는 그라데이션', ic: '🌅' },
      { id: 'camo', name: '카모', sub: 'CAMO', keyPrice: 1, rarity: 'common', desc: '전술 카모 패턴', ic: '🪖' },
      { id: 'check', name: '체크', sub: 'CHECK', price: 0, rarity: 'common', desc: '바둑판 체크', ic: '🏁' },
      { id: 'cyber', name: '사이버 라인', sub: 'CYBER LINES', keyPrice: 2, rarity: 'rare', desc: '발광하는 사이버 회로 라인', ic: '🔷' },
      { id: 'star', name: '별', sub: 'STARS', keyPrice: 1, rarity: 'common', desc: '반짝이는 별 데칼', ic: '⭐' },
      { id: 'bolt', name: '번개', sub: 'LIGHTNING', keyPrice: 2, rarity: 'rare', desc: '지그재그 번개 데칼', ic: '⚡' },
      { id: 'dots', name: '도트', sub: 'DOTS', price: 0, rarity: 'common', desc: '동글동글 도트', ic: '🔵' },
      { id: 'flame', name: '플레임', sub: 'FLAME', keyPrice: 2, rarity: 'rare', desc: '타오르는 불꽃 데칼', ic: '🔥' },
      { id: 'tiger', name: '타이거', sub: 'TIGER', keyPrice: 3, rarity: 'rare', desc: '호랑이 줄무늬', ic: '🐯' }
    ];

    A.shoes = [
      { id: 'auto', name: '자동', sub: 'OUTFIT DEFAULT', price: 0, rarity: 'common', desc: '복장 기본 신발', ic: '🎯' },
      { id: 'sneaker', name: '운동화', sub: 'SNEAKERS', price: 0, rarity: 'common', desc: '어디든 편한 운동화', color: '#f4f7fb', trim: '#e6283f', ic: '👟' },
      { id: 'boots', name: '전투화', sub: 'COMBAT BOOTS', keyPrice: 1, rarity: 'common', desc: '터프한 전투화', color: '#2b2f3a', trim: '#5c6678', ic: '🥾' },
      { id: 'hightop', name: '하이탑', sub: 'HIGH-TOPS', price: 0, rarity: 'common', desc: '발목까지 오는 하이탑', color: '#e6283f', trim: '#ffffff', ic: '👟' },
      { id: 'robot', name: '메카 부츠', sub: 'MECHA BOOTS', keyPrice: 3, rarity: 'epic', desc: '강철 장갑 메카 부츠', color: '#8e9bb0', trim: '#00e5ff', glow: '#00e5ff', ic: '🤖' },
      { id: 'slipper', name: '슬리퍼', sub: 'SLIPPERS', price: 0, rarity: 'common', desc: '편안한 슬리퍼', color: '#7df6ff', trim: '#ffffff', ic: '🩴' },
      { id: 'cleats', name: '축구화', sub: 'CLEATS', keyPrice: 1, rarity: 'common', desc: '스터드 박힌 축구화', color: '#2ee68a', trim: '#ffffff', ic: '⚽' },
      { id: 'cowboyb', name: '카우보이 부츠', sub: 'COWBOY BOOTS', keyPrice: 2, rarity: 'rare', desc: '승마용 카우보이 부츠', color: '#8a5a2b', trim: '#ffd34d', ic: '🤠' },
      { id: 'skates', name: '아이스 스케이트', sub: 'ICE SKATES', price: 240, rarity: 'epic', desc: '반짝이는 날의 스케이트', color: '#cfe8ff', trim: '#7df6ff', glow: '#9be7ff', ic: '⛸️' },
      { id: 'thunder', name: '번개 부츠', sub: 'THUNDER BOOTS', keyPrice: 4, rarity: 'epic', desc: '전류가 흐르는 번개 부츠', color: '#ffd34d', trim: '#7df6ff', glow: '#ffe066', ic: '⚡' },
      { id: 'magic', name: '마법 신발', sub: 'MAGIC SHOES', keyPrice: 3, rarity: 'rare', desc: '살짝 떠 있는 마법 신발', color: '#7b5cff', trim: '#c9a2ff', glow: '#ff5cf0', ic: '🪄' },
      { id: 'bunny', name: '토끼 슬리퍼', sub: 'BUNNY SLIPPERS', keyPrice: 1, rarity: 'common', desc: '귀 달린 토끼 슬리퍼', color: '#f4f7fb', trim: '#ff8fb1', ic: '🐰' },
      { id: 'gold', name: '황금 부츠', sub: 'GOLDEN BOOTS', price: 300, rarity: 'legendary', desc: '빛나는 순금 부츠', color: '#ffd34d', trim: '#fff3b0', glow: '#ffe066', ic: '🏆' }
    ];

    RA.AVATAR_KINDS = ['head', 'outfit', 'face', 'back', 'aura', 'skin', 'hair', 'eye', 'mouth', 'pattern', 'shoe'];
    RA.AVATAR_KINDS.forEach(function (k) {
      var list = A[k + 's'];
      A[k + 's_BY_ID'] = {};
      list.forEach(function (it) { A[k + 's_BY_ID'][it.id] = it; });
    });
  })();


  /* ============================== RANKS ============================== */
  RA.RANKS = [
    { id: 'bronze', name: '브론즈', sub: 'BRONZE', min: 0, color: '#cd8b52', glow: '#f0b27d', icon: '▲', tier: 1 },
    { id: 'silver', name: '실버', sub: 'SILVER', min: 200, color: '#b8c4d4', glow: '#eef4ff', icon: '◆', tier: 2 },
    { id: 'gold', name: '골드', sub: 'GOLD', min: 500, color: '#ffc93c', glow: '#fff0b0', icon: '★', tier: 3 },
    { id: 'platinum', name: '플래티넘', sub: 'PLATINUM', min: 900, color: '#5ee6d8', glow: '#c4fff8', icon: '✦', tier: 4 },
    { id: 'diamond', name: '다이아', sub: 'DIAMOND', min: 1400, color: '#6fb8ff', glow: '#cfe9ff', icon: '❖', tier: 5 },
    { id: 'master', name: '마스터', sub: 'MASTER', min: 2000, color: '#c77dff', glow: '#f0d6ff', icon: '♛', tier: 6 },
    { id: 'grandmaster', name: '그랜드마스터', sub: 'GRANDMASTER', min: 2800, color: '#ff5c74', glow: '#ffd0d7', icon: '♚', tier: 7 }
  ];
  RA.RANK_BY_ID = {};
  RA.RANKS.forEach(function (rk) { RA.RANK_BY_ID[rk.id] = rk; });
  RA.rankById = function (id) { return RA.RANK_BY_ID[id] || RA.RANKS[0]; };
  RA.rankFor = function (rp) {
    var r = RA.RANKS[0], next = null;
    for (var i = 0; i < RA.RANKS.length; i++) {
      if (rp >= RA.RANKS[i].min) { r = RA.RANKS[i]; next = RA.RANKS[i + 1] || null; }
    }
    return { rank: r, next: next, index: RA.RANKS.indexOf(r) };
  };

  /* ============================== DIFFICULTIES ============================== */
  RA.DIFFS = {
    easy: { id: 'easy', name: '쉬움', sub: 'ROOKIE', react: 0.8, aimErr: 0.115, fireMul: 1.55, speed: 0.78, strafe: 0.25, pad: 0.05, dash: 0.0, burst: 2, rpWin: 15, rpLoss: -6 },
    normal: { id: 'normal', name: '보통', sub: 'VETERAN', react: 0.5, aimErr: 0.068, fireMul: 1.18, speed: 0.9, strafe: 0.45, pad: 0.25, dash: 0.15, burst: 3, rpWin: 25, rpLoss: -12 },
    hard: { id: 'hard', name: '어려움', sub: 'ELITE', react: 0.31, aimErr: 0.036, fireMul: 0.96, speed: 1.0, strafe: 0.7, pad: 0.55, dash: 0.45, burst: 4, rpWin: 35, rpLoss: -12 },
    pro: { id: 'pro', name: '프로', sub: 'PRO', react: 0.17, aimErr: 0.018, fireMul: 0.82, speed: 1.08, strafe: 0.9, pad: 0.8, dash: 0.75, burst: 5, rpWin: 45, rpLoss: -10 }
  };
  RA.DIFF_ORDER = ['easy', 'normal', 'hard', 'pro'];

  /* ============================== BOT CALLSIGNS ============================== */
  RA.BOT_NAMES = ['NOVA', 'RAVEN', 'VEX', 'ZERO', 'SABLE', 'BLAZE', 'KILO', 'ONYX', 'FURY', 'TALON'];
  RA.ALLY_NAMES = ['VIPER', 'ECHO', 'ORBIT', 'LYNX'];
  RA.STARTER_WEAPONS = ['ar', 'pistol', 'shotgun', 'knife', 'grenade', 'katana'];

  RA.MODES = {
    duel: { id: 'duel', name: '1대1 듀얼', sub: 'SOLO DUEL', desc: 'AI 라이벌과 5선승 승부', icon: 'duel' },
    team: { id: 'team', name: '팀전', sub: 'SQUAD BATTLE', desc: '아군 vs 적군 팀전 (2대2 ~ 5대5)', icon: 'team' },
    ffa: { id: 'ffa', name: '개인전 FFA', sub: 'FREE FOR ALL', desc: '나 vs AI 5명 각자전 · 마지막 생존자 승리 · 5선승', icon: 'ffa' },
    boss: { id: 'boss', name: '메가 보스전', sub: 'BOSS RAID', desc: '거대 보스 1기와 1대1 · 연사·돌진 패턴 · 격파 시 열쇠', icon: 'boss' },
    one10: { id: 'one10', name: '👑 1대10 무쌍', sub: 'SOLO RAMPAGE · ADMIN', desc: '혼자서 적 10명을 상대하는 관리자 전용 모드', icon: 'one10' },
    top: { id: 'top', name: '탑뷰 아레나', sub: 'TOP-DOWN', desc: '조감 시점 아레나 슈터', icon: 'top' },
    train: { id: 'train', name: '훈련장', sub: 'TRAINING', desc: '60초 에임 트레이닝', icon: 'train' },
    sniper1: { id: 'sniper1', name: '스나이퍼 원샷', sub: 'SNIPER ONE-SHOT', desc: '저격총 고정 · 한 방 즉사 · 5선승', icon: 'sniper1' },
    melee: { id: 'melee', name: '근접 칼전', sub: 'MELEE ONLY', desc: '근접 무기 고정 · 이동속도 1.2배 · 5선승', icon: 'melee' },
    gungame: { id: 'gungame', name: '무기 랜덤전', sub: 'GUN GAME', desc: '킬할 때마다 무기 교체 · 선착 6킬 승리', icon: 'gungame' },
    /* v19.0 — two new special modes (total 5 special modes with sniper1 / melee / gungame) */
    lowgrav: { id: 'lowgrav', name: '🚀 저중력 배틀', sub: 'LOW GRAVITY', desc: '중력 0.45× · 점프 높이 ↑ · 공중전 · 5선승', icon: 'lowgrav' },
    turbo: { id: 'turbo', name: '⚡ 터보 대시', sub: 'TURBO SPEED', desc: '이동속도 1.35× · 빠른 템포 근접·돌격전 · 5선승', icon: 'turbo' }
  };
  RA.MODE_ORDER = ['duel', 'team', 'ffa', 'boss', 'top', 'train', 'sniper1', 'melee', 'gungame', 'lowgrav', 'turbo'];
  /* v19.0 — the 5 special modes (for the special-mode achievement & labels) */
  RA.SPECIAL_MODES = ['sniper1', 'melee', 'gungame', 'lowgrav', 'turbo'];

  /* ============================== MAP LOBBY META (v3) ============================== */
  // theme icon (SVG symbol id), suggested best mode badge, lobby player count hint
  RA.MAP_META = {
    arena: { icon: 'tm-arena', best: '1대1 · 3대3', theme: '스타디움' },
    starship: { icon: 'tm-starship', best: '1대1', theme: '우주선' },
    warehouse: { icon: 'tm-warehouse', best: '3대3', theme: '창고' },
    rooftop: { icon: 'tm-rooftop', best: '1대1', theme: '옥상' },
    desert: { icon: 'tm-desert', best: '3대3', theme: '사막' },
    snow: { icon: 'tm-snow', best: '저격', theme: '설원' },
    lava: { icon: 'tm-lava', best: '1대1', theme: '용암' },
    playground: { icon: 'tm-playground', best: '1대1', theme: '놀이터' },
    castle: { icon: 'tm-castle', best: '3대3', theme: '성곽' },
    station: { icon: 'tm-station', best: '1대1', theme: '지하철' },
    dock: { icon: 'tm-dock', best: '3대3', theme: '항구' },
    stadium: { icon: 'tm-stadium', best: '3대3', theme: '구장' },
    library: { icon: 'tm-library', best: '저격', theme: '도서관' },
    factory: { icon: 'tm-factory', best: '3대3', theme: '공장' },
    temple: { icon: 'tm-temple', best: '1대1', theme: '신전' },
    arcade: { icon: 'tm-arcade', best: '1대1', theme: '오락실' },
    canyon: { icon: 'tm-canyon', best: '저격', theme: '협곡' },
    mall: { icon: 'tm-mall', best: '3대3', theme: '쇼핑몰' },
    dojo: { icon: 'tm-dojo', best: '1대1', theme: '도장' },
    orbital: { icon: 'tm-orbital', best: '3대3', theme: '궤도' },
    crossroads: { icon: 'tm-crossroads', best: '1대1 · 2대2 · 3대3', theme: '교차로' },
    skycastle: { icon: 'tm-skycastle', best: '1대1 · 2대2 · 3대3', theme: '하늘 성채' },
    sakura: { icon: 'tm-sakura', best: '1대1 · 2대2 · 3대3', theme: '벚꽃 정원' },
    neoncity: { icon: 'tm-neoncity', best: '1대1 · 2대2 · 3대3', theme: '네온 시티' },
    pirateship: { icon: 'tm-pirateship', best: '1대1 · 2대2 · 3대3', theme: '해적선' },
    space: { icon: 'tm-space', best: '1대1 · 2대2 · 3대3', theme: '우주 정거장' },
    candy: { icon: 'tm-candy', best: '1대1 · 2대2 · 3대3', theme: '캔디 월드' },
    ancient: { icon: 'tm-ancient', best: '1대1 · 2대2 · 3대3', theme: '고대 신전' }
  };

  /* ============================== CRATES (v3 unboxing) ============================== */
  RA.CRATES = {
    skin: {
      id: 'skin', name: '스킨 상자', sub: 'SKIN CRATE', price: 150, currency: 'coins',
      tagline: '무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급 + 패턴 스킨 18종(클래식 제외)이 들어 있습니다.',
      odds: [
        { rarity: 'rare', label: '희귀 스킨', w: 62 },
        { rarity: 'epic', label: '영웅 스킨', w: 30 },
        { rarity: 'legendary', label: '전설 스킨', w: 8 }
      ],
      dupRefund: { rare: 1, epic: 1, legendary: 1 }
    },
    key: {
      id: 'key', name: '열쇠 상자', sub: 'KEY CRATE', price: 3, currency: 'keys',
      tagline: '무기 스킨(패턴 18종 포함) 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)',
      odds: [
        { kind: 'skin', rarity: 'rare', label: '희귀 스킨', w: 38 },
        { kind: 'skin', rarity: 'epic', label: '영웅 스킨', w: 14 },
        { kind: 'skin', rarity: 'legendary', label: '전설 스킨', w: 4 },
        { kind: 'keys', amount: 2, label: '열쇠 +2', w: 20 },
        { kind: 'keys', amount: 4, label: '열쇠 +4', w: 14 },
        { kind: 'keys', amount: 3, label: '열쇠 +3', w: 10 }
      ],
      dupRefund: { rare: 1, epic: 1, legendary: 1 }
    },
    /* v23.0 — pattern skin crate: 🔑 Keys only, always a procedural pattern skin (classic excluded) */
    pattern: {
      id: 'pattern', name: '패턴 스킨 상자', sub: 'PATTERN CRATE', price: 4, currency: 'keys', patternOnly: true,
      /* v25.0 — 10-pull bundle: 36 🔑 (10% off 4×10 = 40) */
      price10: 36,
      tagline: '패턴·재질 스킨 18종(클래식 제외) 중 1종 확정! 10연 뽑기(36🔑)는 10% 할인 · 중복 보유 시 +1 🔑로 환급됩니다.',
      odds: [
        { rarity: 'rare', label: '희귀 패턴', w: 50 },
        { rarity: 'epic', label: '영웅 패턴', w: 32 },
        { rarity: 'legendary', label: '전설 패턴', w: 18 }
      ],
      dupRefund: { rare: 1, epic: 1, legendary: 1 }
    }
  };
})(window.RA);
