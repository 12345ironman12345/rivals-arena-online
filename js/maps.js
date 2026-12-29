/* RIVALS ARENA v5.0 — static game data: 20 maps, 48 weapons (+9 OP), skins, ranks, difficulties */
window.RA = window.RA || {};
(function (RA) {
  'use strict';

  // box helper: x,z center · w,d footprint · h height · color tint · tile index · y bottom · uv scale · emissive
  function b(x, z, w, d, h, color, tile, y, uv, emis) {
    return { x: x, z: z, w: w, d: d, h: h, y: y || 0, color: color, tile: tile || 0, uv: uv || 0.5, em: emis ? 1 : 0 };
  }

  /* ============================== ARENA ============================== */
  function buildArena() {
    var B = [];
    var size = 46, half = 23;
    var RED = '#ff4655', BLUE = '#2f8bff';
    B.push(b(0, 0, size, size, 0.2, '#eef3f8', 7, -0.2, 0.32));
    B.push(b(0, -half, size + 2, 1.2, 5.5, '#f8fafc', 0, 0, 0.5));
    B.push(b(0, half, size + 2, 1.2, 5.5, '#f8fafc', 0, 0, 0.5));
    B.push(b(-half, 0, 1.2, size + 2, 5.5, '#f8fafc', 0, 0, 0.5));
    B.push(b(half, 0, 1.2, size + 2, 5.5, '#f8fafc', 0, 0, 0.5));
    B.push(b(0, -half, size + 2, 1.3, 0.35, '#dbe4ee', 0, 5.5, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.35, '#dbe4ee', 0, 5.5, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.35, '#dbe4ee', 0, 5.5, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.35, '#dbe4ee', 0, 5.5, 0.5));
    B.push(b(-22.28, 0, 0.22, 40, 0.42, BLUE, 6, 4.2, 0.5, 1));
    B.push(b(22.28, 0, 0.22, 40, 0.42, RED, 6, 4.2, 0.5, 1));
    B.push(b(0, -22.28, 40, 0.22, 0.34, '#9fdcff', 6, 4.3, 0.5, 1));
    B.push(b(0, 22.28, 40, 0.22, 0.34, '#ffb8c4', 6, 4.3, 0.5, 1));
    B.push(b(-22.28, 0, 0.2, 40, 0.18, BLUE, 6, 0.55, 0.5, 1));
    B.push(b(22.28, 0, 0.2, 40, 0.18, RED, 6, 0.55, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 18.4, 0, 7.2, 13.0, 0.10, pc, 0, 0, 0.5));
      B.push(b(sx * 18.4, 5.6, 7.2, 0.34, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.4, -5.6, 7.2, 0.34, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.7, 5.6, 0.34, 13.0, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.7, -5.6, 0.34, 13.0, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.35, 0, 0.55, 11.2, 2.9, sx < 0 ? '#b5dcf2' : '#f6b8c2', 0, 0, 0.55));
      B.push(b(sx * 21.6, 0, 0.16, 9.6, 0.28, tc, 6, 2.3, 0.5, 1));
      B.push(b(sx * 21.63, 0, 0.14, 7.0, 0.16, '#ffffff', 6, 1.55, 0.5, 1));
      B.push(b(sx * 20.9, 0, 0.5, 0.5, 1.05, tc, 4, 0, 0.8));
    });
    B.push(b(0, 0, 11, 11, 0.8, '#d8e0e9', 12, 0, 0.45));
    B.push(b(0, 0, 11.4, 11.4, 0.2, '#f6f9fc', 0, 0, 0.5));
    B.push(b(0, 0, 11.0, 11.0, 0.04, '#f0f5fa', 7, 0.8, 0.32));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 6.05, 4.2, 1.1, 0.53, '#e1e8f0', 12, 0, 0.5));
      B.push(b(0, s * 6.85, 4.2, 0.5, 0.27, '#eef3f8', 12, 0, 0.5));
      B.push(b(s * 6.05, 0, 1.1, 4.2, 0.53, '#e1e8f0', 12, 0, 0.5));
      B.push(b(s * 6.85, 0, 0.5, 4.2, 0.27, '#eef3f8', 12, 0, 0.5));
    });
    B.push(b(-5.2, 0, 0.22, 4.6, 0.24, BLUE, 6, 0.8, 0.5, 1));
    B.push(b(5.2, 0, 0.22, 4.6, 0.24, RED, 6, 0.8, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 3.9, sz * 3.9, 1.5, 1.5, 1.25, '#aebccb', 0, 0.8, 0.6));
        B.push(b(sx * 3.9, sz * 3.9, 1.58, 1.58, 0.12, '#ffffff', 6, 2.05, 0.5, 1));
      });
    });
    B.push(b(0, 0, 2.4, 2.4, 3.4, '#93a3b6', 1, 0.8, 0.5));
    B.push(b(0, 0, 2.58, 2.58, 0.3, BLUE, 6, 2.3, 0.5, 1));
    B.push(b(0, 0, 2.58, 2.58, 0.3, RED, 6, 3.1, 0.5, 1));
    B.push(b(0, 0, 1.5, 1.5, 0.45, '#e9f9ff', 6, 4.2, 0.5, 1));
    B.push(b(0, 0, 0.6, 0.6, 0.8, '#ffffff', 6, 4.65, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var col = sx < 0 ? BLUE : RED;
        B.push(b(sx * 9.6, sz * 7.2, 6, 1, 1.35, '#e6ecf2', 0, 0, 0.5));
        B.push(b(sx * 9.6, sz * 7.2, 6.05, 1.05, 0.14, '#f8fbfd', 0, 1.35, 0.5));
        B.push(b(sx * 12.1, sz * 4.4, 1, 5.6, 1.35, '#e6ecf2', 0, 0, 0.5));
        B.push(b(sx * 12.1, sz * 4.4, 1.05, 5.65, 0.14, '#f8fbfd', 0, 1.35, 0.5));
        B.push(b(sx * 9.6, sz * 7.2 + sz * -0.52, 4.4, 0.08, 0.16, col, 6, 0.9, 0.5, 1));
        B.push(b(sx * 12.1 + sx * 0.52, sz * 4.4, 0.08, 4.0, 0.16, col, 6, 0.9, 0.5, 1));
        B.push(b(sx * 7.2, sz * 12.6, 4.4, 0.9, 1.15, '#e9eef4', 0, 0, 0.65));
        B.push(b(sx * 7.2, sz * 12.6, 4.4, 0.95, 0.12, col, 6, 1.15, 0.5, 1));
        B.push(b(sx * 7.4, sz * 16.6, 3.4, 0.9, 1.15, '#e9eef4', 0, 0, 0.65));
        B.push(b(sx * 7.4, sz * 16.6, 3.4, 0.95, 0.12, col, 6, 1.15, 0.5, 1));
        B.push(b(sx * 16.4, sz * 16.9, 5.2, 1.0, 3.2, '#f4f8fb', 0, 0, 0.5));
        B.push(b(sx * 16.4, sz * 16.9, 5.25, 1.05, 0.2, col, 6, 3.2, 0.5, 1));
        B.push(b(sx * 16.4, sz * 16.9 + sz * -0.52, 3.6, 0.08, 0.18, col, 6, 1.55, 0.5, 1));
        B.push(b(sx * 17.2, sz * 9.2, 2.2, 2.2, 4.0, '#eef3f8', 0, 0, 0.45));
        B.push(b(sx * 17.2, sz * 9.2, 2.32, 2.32, 0.34, col, 6, 2.6, 0.5, 1));
        B.push(b(sx * 17.2, sz * 9.2, 2.6, 2.6, 0.35, '#c2cedb', 0, 4.0, 0.5));
        B.push(b(sx * 19.6, sz * 5.4, 0.9, 3.2, 1.1, '#e9eef4', 0, 0, 0.65));
        B.push(b(sx * 13.9, sz * 11.2, 1.0, 3.4, 1.15, '#e6ecf2', 0, 0, 0.6));
        B.push(b(sx * 13.9, sz * 11.2, 1.05, 3.45, 0.12, col, 6, 1.15, 0.5, 1));
      });
    });
    B.push(b(-8.6, 0, 0.28, 17.2, 0.02, '#ffffff', 6, 0.005, 0.5, 1));
    B.push(b(8.6, 0, 0.28, 17.2, 0.02, '#ffffff', 6, 0.005, 0.5, 1));
    B.push(b(0, -8.6, 17.2, 0.28, 0.02, '#ffffff', 6, 0.005, 0.5, 1));
    B.push(b(0, 8.6, 17.2, 0.28, 0.02, '#ffffff', 6, 0.005, 0.5, 1));
    B.push(b(-14.2, 1.9, 7.6, 0.24, 0.02, BLUE, 6, 0.006, 0.5, 1));
    B.push(b(-14.2, -1.9, 7.6, 0.24, 0.02, BLUE, 6, 0.006, 0.5, 1));
    B.push(b(14.2, 1.9, 7.6, 0.24, 0.02, RED, 6, 0.006, 0.5, 1));
    B.push(b(14.2, -1.9, 7.6, 0.24, 0.02, RED, 6, 0.006, 0.5, 1));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 7.02, 4.2, 0.14, 0.02, '#ffd34d', 5, 0.275, 0.9));
      B.push(b(s * 7.02, 0, 0.14, 4.2, 0.02, '#ffd34d', 5, 0.275, 0.9));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 21.3, sz * 21.3, 0.7, 0.7, 6.6, '#c9d5e1', 1, 0, 0.6));
        B.push(b(sx * 21.3, sz * 21.3, 1.5, 1.5, 0.5, '#fff6d8', 6, 6.6, 0.5, 1));
      });
    });
    var pads = [
      { x: -11.6, z: 11.6, r: 1.25, power: 15.5, color: BLUE },
      { x: 11.6, z: 11.6, r: 1.25, power: 15.5, color: RED },
      { x: -11.6, z: -11.6, r: 1.25, power: 15.5, color: BLUE },
      { x: 11.6, z: -11.6, r: 1.25, power: 15.5, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#46587a', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -17.6, z: 0, yaw: Math.PI / 2 }, { x: -17.6, z: -3.2, yaw: Math.PI / 2 }, { x: -17.6, z: 3.2, yaw: Math.PI / 2 }],
      1: [{ x: 17.6, z: 0, yaw: -Math.PI / 2 }, { x: 17.6, z: -3.2, yaw: -Math.PI / 2 }, { x: 17.6, z: 3.2, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'arena', name: '아레나', sub: 'ARENA', tag: '대칭형 · 중앙 고지',
      desc: '중앙 고지 플랫폼과 사방 엄폐물이 맞물린 대칭형 스타디움.',
      size: size, half: half, height: 5.5, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#2f8ff5', horizon: '#e2f4ff', stars: 0, clouds: 1.0, sun: [0.5, 0.86], sunCol: '#fff8e2', sunPow: 1.35 },
      fog: { color: '#e2f4ff', density: 0.0022 }, light: [0.4, 0.9, 0.18],
      mini: { floor: '#cfe3f5', wall: '#2f8bff', pad: '#2f8bff', accent: '#ff4655' }
    };
  }

  /* ============================== STARSHIP ============================== */
  function buildStarship() {
    var B = [];
    var size = 46, half = 23;
    B.push(b(0, 0, size, size, 0.2, '#e3e7ff', 8, -0.2, 0.25));
    B.push(b(0, -half, size + 2, 1.2, 5.4, '#c6cdf5', 1, 0, 0.42));
    B.push(b(0, half, size + 2, 1.2, 5.4, '#c6cdf5', 1, 0, 0.42));
    B.push(b(-half, 0, 1.2, size + 2, 5.4, '#c6cdf5', 1, 0, 0.42));
    B.push(b(half, 0, 1.2, size + 2, 5.4, '#c6cdf5', 1, 0, 0.42));
    for (var i = -3; i <= 3; i++) {
      var rx = i * 6.2;
      [-1, 1].forEach(function (sz) {
        B.push(b(rx, sz * 21.9, 0.8, 0.8, 5.4, '#b3bdf0', 1, 0, 0.5));
        B.push(b(rx, sz * 21.55, 0.95, 0.1, 0.22, i % 2 === 0 ? '#3fd9ff' : '#b07cff', 6, 3.7, 0.5, 1));
      });
      var rz = i * 6.2;
      [-1, 1].forEach(function (sx) {
        B.push(b(sx * 21.9, rz, 0.8, 0.8, 5.4, '#b3bdf0', 1, 0, 0.5));
        B.push(b(sx * 21.55, rz, 0.1, 0.95, 0.22, i % 2 === 0 ? '#3fd9ff' : '#b07cff', 6, 3.7, 0.5, 1));
      });
    }
    B.push(b(0, -22.1, 42, 0.14, 0.2, '#39d2ff', 6, 1.5, 0.5, 1));
    B.push(b(0, 22.1, 42, 0.14, 0.2, '#9d6bff', 6, 1.5, 0.5, 1));
    B.push(b(-22.1, 0, 0.14, 42, 0.2, '#39d2ff', 6, 1.5, 0.5, 1));
    B.push(b(22.1, 0, 0.14, 42, 0.2, '#9d6bff', 6, 1.5, 0.5, 1));
    B.push(b(0, -22.1, 42, 0.2, 0.3, '#8d97d6', 1, 0.3, 0.5));
    B.push(b(0, 22.1, 42, 0.2, 0.3, '#8d97d6', 1, 0.3, 0.5));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 19.2, sz * 19.2, 2.2, 2.2, 5.0, '#a9b4ea', 1, 0, 0.45));
        B.push(b(sx * 19.2, sz * 19.2, 2.3, 2.3, 0.25, '#b07cff', 6, 3.9, 0.5, 1));
        B.push(b(sx * 19.2, sz * 19.2, 1.4, 1.4, 0.5, '#5ecfff', 6, 5.0, 0.5, 1));
      });
    });
    B.push(b(0, 0, 8.4, 8.4, 0.5, '#c3c9f7', 14, 0, 0.5));
    B.push(b(0, 0, 7.0, 7.0, 0.08, '#a8b0ea', 8, 0.5, 0.5));
    B.push(b(0, 0, 2.6, 2.6, 4.4, '#7a84c9', 1, 0.5, 0.5));
    B.push(b(0, 0, 2.82, 2.82, 0.34, '#39d2ff', 6, 1.3, 0.5, 1));
    B.push(b(0, 0, 2.82, 2.82, 0.34, '#b07cff', 6, 2.5, 0.5, 1));
    B.push(b(0, 0, 2.82, 2.82, 0.34, '#39d2ff', 6, 3.7, 0.5, 1));
    B.push(b(0, 0, 1.8, 1.8, 0.55, '#c59aff', 6, 4.9, 0.5, 1));
    B.push(b(0, 0, 0.8, 0.8, 0.7, '#e9f7ff', 6, 5.45, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 3.5, sz * 3.5, 1.0, 1.0, 3.0, '#9aa5e0', 9, 0.5, 0.5));
        B.push(b(sx * 3.5, sz * 3.5, 1.08, 1.08, 0.3, (sx * sz > 0) ? '#39d2ff' : '#b07cff', 6, 3.5, 0.5, 1));
      });
    });
    B.push(b(0, -5.6, 0.36, 2.6, 0.07, '#39d2ff', 6, 0, 0.5, 1));
    B.push(b(0, 5.6, 0.36, 2.6, 0.07, '#39d2ff', 6, 0, 0.5, 1));
    B.push(b(-5.6, 0, 2.6, 0.36, 0.07, '#b07cff', 6, 0, 0.5, 1));
    B.push(b(5.6, 0, 2.6, 0.36, 0.07, '#b07cff', 6, 0, 0.5, 1));
    [-1, 1].forEach(function (s) {
      B.push(b(s * 10, -2.9, 1.3, 1.3, 4.0, '#aab4ea', 9, 0, 0.5));
      B.push(b(s * 10, 2.9, 1.3, 1.3, 4.0, '#aab4ea', 9, 0, 0.5));
      B.push(b(s * 10, 0, 1.4, 7.1, 1.0, '#aab4ea', 9, 4.0, 0.5));
      B.push(b(s * 10, 0, 1.46, 4.6, 0.14, '#3fd9ff', 6, 3.96, 0.5, 1));
      B.push(b(-2.9, s * 10, 1.3, 1.3, 4.0, '#aab4ea', 9, 0, 0.5));
      B.push(b(2.9, s * 10, 1.3, 1.3, 4.0, '#aab4ea', 9, 0, 0.5));
      B.push(b(0, s * 10, 7.1, 1.4, 1.0, '#aab4ea', 9, 4.0, 0.5));
      B.push(b(0, s * 10, 4.6, 1.46, 0.14, '#b07cff', 6, 3.96, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 14.2, sz * 14.2, 2.1, 2.1, 2.5, '#a7b1e6', 9, 0, 0.5));
        B.push(b(sx * 14.2, sz * 14.2, 2.2, 2.2, 0.16, '#39d2ff', 6, 2.1, 0.5, 1));
        B.push(b(sx * 14.2, sz * 14.2, 2.3, 2.3, 0.2, '#95a0dc', 1, 2.5, 0.5));
        B.push(b(sx * 16.6, sz * 5.6, 1.5, 3.0, 2.0, '#a3aede', 1, 0, 0.5));
        B.push(b(sx * 16.6, sz * 5.6, 1.56, 3.06, 0.12, sz > 0 ? '#b07cff' : '#39d2ff', 6, 1.86, 0.5, 1));
        B.push(b(sx * 14.6, 0, 0.6, 3.4, 1.15, '#aeb8ea', 9, 0, 0.6));
        B.push(b(sx * 14.6, 0, 0.66, 2.4, 0.12, '#39d2ff', 6, 1.15, 0.5, 1));
        B.push(b(0, sz * 14.6, 3.4, 0.6, 1.15, '#aeb8ea', 9, 0, 0.6));
        B.push(b(0, sz * 14.6, 2.4, 0.66, 0.12, '#b07cff', 6, 1.15, 0.5, 1));
      });
    });
    B.push(b(0, -15, size, 1.2, 0.5, '#a8b3e8', 9, 5.5, 0.5));
    B.push(b(0, 15, size, 1.2, 0.5, '#a8b3e8', 9, 5.5, 0.5));
    B.push(b(-15, 0, 1.2, size, 0.5, '#a8b3e8', 9, 5.9, 0.5));
    B.push(b(15, 0, 1.2, size, 0.5, '#a8b3e8', 9, 5.9, 0.5));
    B.push(b(0, -15, 10, 0.3, 0.12, '#7fe6ff', 6, 5.44, 0.5, 1));
    B.push(b(0, 15, 10, 0.3, 0.12, '#c79cff', 6, 5.44, 0.5, 1));
    var pads = [
      { x: -14.6, z: 9.0, r: 1.3, power: 16.5, color: '#b07cff' },
      { x: 14.6, z: 9.0, r: 1.3, power: 16.5, color: '#39d2ff' },
      { x: -14.6, z: -9.0, r: 1.3, power: 16.5, color: '#39d2ff' },
      { x: 14.6, z: -9.0, r: 1.3, power: 16.5, color: '#b07cff' }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.6, 2.6, 0.14, '#7d88cc', 1, 0, 0.7));
      B.push(b(p.x, p.z, 2.05, 2.05, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.6, z: 0, yaw: Math.PI / 2 }, { x: -19.6, z: -2.8, yaw: Math.PI / 2 }, { x: -19.6, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.6, z: 0, yaw: -Math.PI / 2 }, { x: 19.6, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.6, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'starship', name: '우주선', sub: 'STARSHIP', tag: '근접전 · 에너지 코어',
      desc: '성운이 내려다보이는 밝은 격납고. 워프 에너지 코어와 격벽 아치가 사각을 가른다.',
      size: size, half: half, height: 5.4, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#1c2478', horizon: '#6a5fd0', stars: 0.9, clouds: 0, sun: [0.68, 0.52], sunCol: '#8f9bff', sunPow: 2.6 },
      fog: { color: '#5b62c8', density: 0.004 }, light: [-0.3, 0.9, 0.25],
      mini: { floor: '#c6cdf5', wall: '#7f8cff', pad: '#b07cff', accent: '#39d2ff' }
    };
  }

  /* ============================== WAREHOUSE ============================== */
  function buildWarehouse() {
    var B = [];
    var size = 46, half = 23;
    B.push(b(0, 0, size, size, 0.2, '#e7d4ae', 7, -0.2, 0.3));
    B.push(b(0, -half, size + 2, 1.2, 6.2, '#dcc69e', 3, 0, 0.4));
    B.push(b(0, half, size + 2, 1.2, 6.2, '#dcc69e', 3, 0, 0.4));
    B.push(b(-half, 0, 1.2, size + 2, 6.2, '#dcc69e', 3, 0, 0.4));
    B.push(b(half, 0, 1.2, size + 2, 6.2, '#dcc69e', 3, 0, 0.4));
    B.push(b(0, -half, size + 2, 1.3, 0.4, '#b89d72', 1, 6.2, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, '#b89d72', 1, 6.2, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, '#b89d72', 1, 6.2, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, '#b89d72', 1, 6.2, 0.5));
    [-14, 0, 14].forEach(function (z) {
      B.push(b(0, z, size, 0.9, 0.55, '#a98d62', 1, 6.2, 0.5));
      B.push(b(0, z, 7, 0.3, 0.14, '#fff6d8', 6, 6.14, 0.5, 1));
    });
    [-14, 14].forEach(function (x) {
      B.push(b(x, 0, 0.9, size, 0.5, '#b89d72', 1, 6.65, 0.5));
    });
    var red = '#ff5a4d', blue = '#3f8bff', ochre = '#ffc93c', teal = '#2ec9b5';
    B.push(b(-10.5, -8.5, 6.4, 2.7, 2.8, red, 3, 0, 0.55));
    B.push(b(-11.0, -8.5, 4.8, 2.7, 2.8, ochre, 3, 2.8, 0.55));
    B.push(b(-10.5, 8.5, 6.4, 2.7, 2.8, blue, 3, 0, 0.55));
    B.push(b(-10.0, 8.5, 4.8, 2.7, 2.8, teal, 3, 2.8, 0.55));
    B.push(b(10.5, -8.5, 6.4, 2.7, 2.8, blue, 3, 0, 0.55));
    B.push(b(11.0, -8.5, 4.8, 2.7, 2.8, red, 3, 2.8, 0.55));
    B.push(b(10.5, 8.5, 6.4, 2.7, 2.8, ochre, 3, 0, 0.55));
    B.push(b(10.5, 8.5, 6.5, 2.8, 0.12, '#fff6cf', 5, 2.8, 0.6));
    B.push(b(-16.8, 16.0, 2.7, 5.6, 2.8, teal, 3, 0, 0.55));
    B.push(b(16.8, -16.0, 2.7, 5.6, 2.8, ochre, 3, 0, 0.55));
    B.push(b(-16.8, -16.2, 4.8, 2.7, 2.8, blue, 3, 0, 0.55));
    B.push(b(16.8, 16.2, 4.8, 2.7, 2.8, red, 3, 0, 0.55));
    var wood = '#dd9b54';
    function crate(x, z, s, y, c) { B.push(b(x, z, s, s, s, c || wood, 2, y || 0, 0.85)); }
    crate(-4.6, 2.7, 1.5); crate(-4.6, 2.7, 1.5, 1.5);
    crate(-4.6, -2.7, 1.5);
    crate(4.6, -2.7, 1.5); crate(4.6, -2.7, 1.5, 1.5);
    crate(4.6, 2.7, 1.5);
    crate(-7.0, -13.6, 1.6); crate(-5.4, -13.6, 1.4); crate(-6.2, -13.6, 1.4, 1.6);
    crate(7.0, 13.6, 1.6); crate(5.4, 13.6, 1.4);
    crate(16.2, 2.2, 1.5); crate(16.2, 2.2, 1.5, 1.5);
    crate(-16.2, -2.2, 1.5);
    crate(-19.0, 7.6, 1.5); crate(19.0, -7.6, 1.5);
    crate(3.2, 17.5, 1.5); crate(-3.2, -17.5, 1.5);
    crate(-15.6, 2.6, 1.5); crate(15.6, -2.6, 1.5);
    B.push(b(0, 6.4, 3.2, 0.6, 1.05, '#cfc6b8', 0, 0, 0.7));
    B.push(b(0, -6.4, 3.2, 0.6, 1.05, '#cfc6b8', 0, 0, 0.7));
    B.push(b(18.6, 6.4, 0.7, 3.4, 1.05, '#cfc6b8', 0, 0, 0.7));
    B.push(b(-18.6, -6.4, 0.7, 3.4, 1.05, '#cfc6b8', 0, 0, 0.7));
    var pads = [
      { x: 10.5, z: 4.9, r: 1.2, power: 15.0, color: '#ffc857' },
      { x: -10.5, z: -4.9, r: 1.2, power: 16.8, color: '#ffc857' },
      { x: 0, z: 15.2, r: 1.2, power: 15.5, color: '#4fd8ff' },
      { x: 0, z: -15.2, r: 1.2, power: 15.5, color: '#4fd8ff' }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.3, 2.3, 0.14, '#6b5a44', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.8, 1.8, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -20.0, z: 0, yaw: Math.PI / 2 }, { x: -20.0, z: -3.6, yaw: Math.PI / 2 }, { x: -20.0, z: 3.6, yaw: Math.PI / 2 }],
      1: [{ x: 20.0, z: 0, yaw: -Math.PI / 2 }, { x: 20.0, z: -3.6, yaw: -Math.PI / 2 }, { x: 20.0, z: 3.6, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'warehouse', name: '창고', sub: 'WAREHOUSE', tag: '장거리 · 엄폐물',
      desc: '알록달록 컨테이너 더미 사이 긴 저격 라인과 좁은 샷건 골목, 위층 거점까지.',
      size: size, half: half, height: 6.2, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#4a9cf0', horizon: '#ffe9c2', stars: 0, clouds: 0.85, sun: [0.7, 0.58], sunCol: '#fff3d6', sunPow: 1.15 },
      fog: { color: '#f5e6c8', density: 0.003 }, light: [0.4, 0.85, 0.3],
      mini: { floor: '#d6bd93', wall: '#ffc93c', pad: '#ffc857', accent: '#ff8a5c' }
    };
  }

  /* ============================== ROOFTOP (도심 옥상) ============================== */
  function buildRooftop() {
    var B = [];
    var size = 46, half = 23;
    var CY = '#3cf2ff', MG = '#ff5ac8';
    var DECK = '#9aaac8', DECK2 = '#8b9cbd', WALL = '#7284ad', WALLTOP = '#5a6b94';
    B.push(b(0, 0, size, size, 0.2, DECK, 0, -0.2, 0.3));
    B.push(b(-11.4, 0, 6.4, 41.6, 0.03, DECK2, 12, 0, 0.42));
    B.push(b(11.4, 0, 6.4, 41.6, 0.03, DECK2, 12, 0, 0.42));
    B.push(b(0, -half, size + 2, 1.2, 5.7, WALL, 0, 0, 0.42));
    B.push(b(0, half, size + 2, 1.2, 5.7, WALL, 0, 0, 0.42));
    B.push(b(-half, 0, 1.2, size + 2, 5.7, WALL, 0, 0, 0.42));
    B.push(b(half, 0, 1.2, size + 2, 5.7, WALL, 0, 0, 0.42));
    B.push(b(0, -half, size + 2, 1.3, 0.35, WALLTOP, 0, 5.7, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.35, WALLTOP, 0, 5.7, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.35, WALLTOP, 0, 5.7, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.35, WALLTOP, 0, 5.7, 0.5));
    B.push(b(0, -22.32, 28, 0.1, 0.22, CY, 6, 4.7, 0.5, 1));
    B.push(b(-18.6, -22.32, 6.4, 0.1, 0.22, MG, 6, 4.7, 0.5, 1));
    B.push(b(18.6, -22.32, 6.4, 0.1, 0.22, MG, 6, 4.7, 0.5, 1));
    B.push(b(0, 22.32, 28, 0.1, 0.22, MG, 6, 4.7, 0.5, 1));
    B.push(b(-18.6, 22.32, 6.4, 0.1, 0.22, CY, 6, 4.7, 0.5, 1));
    B.push(b(18.6, 22.32, 6.4, 0.1, 0.22, CY, 6, 4.7, 0.5, 1));
    B.push(b(-22.32, 0, 0.1, 38, 0.22, CY, 6, 4.7, 0.5, 1));
    B.push(b(22.32, 0, 0.1, 38, 0.22, MG, 6, 4.7, 0.5, 1));
    B.push(b(-21.5, 0, 0.12, 40, 0.1, CY, 6, 0.5, 0.5, 1));
    B.push(b(21.5, 0, 0.12, 40, 0.1, MG, 6, 0.5, 0.5, 1));
    B.push(b(0, -21.5, 40, 0.12, 0.1, CY, 6, 0.5, 0.5, 1));
    B.push(b(0, 21.5, 40, 0.12, 0.1, MG, 6, 0.5, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? CY : MG;
      var pc = sx < 0 ? '#5f9fd8' : '#e08ac0';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 0, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#5d6d98', 0, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 21.6, 0, 0.12, 6.2, 0.14, '#ffffff', 6, 1.5, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
      B.push(b(sx * 21.7, 0, 0.2, 8.0, 2.4, '#2c3a5c', 1, 2.8, 0.4));
      B.push(b(sx * 21.56, 0, 0.08, 6.8, 1.7, tc, 6, 3.15, 0.5, 1));
      B.push(b(sx * 21.54, 0, 0.06, 4.2, 0.3, '#ffffff', 6, 3.85, 0.5, 1));
    });
    B.push(b(0, 0, 7.4, 5.8, 1.15, '#4fa6d8', 6, 0, 0.5));
    B.push(b(0, 0, 0.2, 5.8, 1.17, '#3a5578', 1, 0, 0.6));
    B.push(b(0, 0, 7.4, 0.2, 1.17, '#3a5578', 1, 0, 0.6));
    B.push(b(0, -2.95, 7.8, 0.24, 0.14, CY, 6, 1.15, 0.5, 1));
    B.push(b(0, 2.95, 7.8, 0.24, 0.14, CY, 6, 1.15, 0.5, 1));
    B.push(b(-3.75, 0, 0.24, 5.9, 0.14, MG, 6, 1.15, 0.5, 1));
    B.push(b(3.75, 0, 0.24, 5.9, 0.14, MG, 6, 1.15, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? CY : MG;
      [-1, 1].forEach(function (sz) {
        var ax = sx * 9.8, az = sz * 6.4;
        B.push(b(ax, az, 2.4, 2.2, 1.45, '#c2cde0', 9, 0, 0.55));
        B.push(b(ax, az, 2.5, 2.3, 0.12, '#d8e1ee', 1, 1.45, 0.5));
        B.push(b(ax - 0.35, az, 1.1, 1.1, 0.1, '#5c6880', 10, 1.57, 0.8));
        B.push(b(ax, az - sz * 1.12, 1.8, 0.08, 0.16, sx < 0 ? CY : MG, 6, 0.95, 0.5, 1));
      });
      B.push(b(sx * 6.0, 0, 1.2, 3.2, 1.18, '#8ea0c2', 0, 0, 0.6));
      B.push(b(sx * 6.0, 0, 1.26, 3.26, 0.12, tc, 6, 1.18, 0.5, 1));
      B.push(b(sx * 13.4, 6.8, 1.0, 3.0, 1.1, '#92a4c6', 0, 0, 0.6));
      B.push(b(sx * 13.4, -6.8, 1.0, 3.0, 1.1, '#92a4c6', 0, 0, 0.6));
      B.push(b(sx * 13.4, 6.8, 1.04, 3.04, 0.1, tc, 6, 1.1, 0.5, 1));
      B.push(b(sx * 13.4, -6.8, 1.04, 3.04, 0.1, tc, 6, 1.1, 0.5, 1));
      B.push(b(sx * 18.8, 17.2, 1.5, 1.5, 1.6, '#b6c4d8', 9, 0, 0.5));
      B.push(b(sx * 18.8, 17.2, 1.6, 1.6, 0.12, '#d8e1ee', 1, 1.6, 0.5));
    });
    [-1, 1].forEach(function (sz) {
      var tc = sz < 0 ? CY : MG;
      var lz = sz * 15.1;
      B.push(b(0, lz, 14.0, 4.4, 1.2, '#7e90b6', 0, 0, 0.5));
      B.push(b(0, sz * 12.94, 14.0, 0.14, 0.1, tc, 6, 1.17, 0.5, 1));
      [-1, 1].forEach(function (sx) {
        B.push(b(sx * 7.75, lz, 1.3, 3.2, 0.42, '#8a9cbe', 0, 0, 0.6));
        B.push(b(sx * 9.05, lz, 1.3, 3.2, 0.82, '#8a9cbe', 0, 0, 0.6));
        B.push(b(sx * 7.75, lz, 1.34, 0.14, 0.06, tc, 6, 0.42, 0.5, 1));
        B.push(b(sx * 4.3, lz - sz * 0.9, 1.5, 1.5, 0.95, '#9aaac8', 0, 1.2, 0.6));
        B.push(b(sx * 4.3, lz - sz * 0.9, 1.56, 1.56, 0.1, tc, 6, 2.15, 0.5, 1));
      });
      B.push(b(0, sz * 16.9, 5.6, 0.5, 2.0, '#2c3a5c', 1, 1.2, 0.45));
      B.push(b(0, sz * 16.62, 4.8, 0.08, 1.1, tc, 6, 1.65, 0.5, 1));
      B.push(b(0, sz * 16.6, 3.2, 0.06, 0.14, '#ffffff', 6, 1.42, 0.5, 1));
    });
    var pads = [
      { x: -11.8, z: -10.6, r: 1.25, power: 15.8, color: CY },
      { x: -11.8, z: 10.6, r: 1.25, power: 15.8, color: CY },
      { x: 11.8, z: -10.6, r: 1.25, power: 15.8, color: MG },
      { x: 11.8, z: 10.6, r: 1.25, power: 15.8, color: MG }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#566488', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'rooftop', name: '도심 옥상', sub: 'ROOFTOP', tag: '황금빛 노을 · 스카이라인',
      desc: '보랏빛 노을이 번지는 옥상. 채광창과 에어컨 덕트, 양쪽 저격 발코니 사이를 점프 패드로 넘나든다.',
      size: size, half: half, height: 5.7, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#5b3bb5', horizon: '#ffb066', stars: 0.45, clouds: 0.6, sun: [0.35, 0.6], sunCol: '#ffd27a', sunPow: 1.6 },
      fog: { color: '#d29ac2', density: 0.0032 }, light: [0.42, 0.82, 0.3],
      mini: { floor: '#8b9cbd', wall: '#ff5ac8', pad: '#3cf2ff', accent: '#ffb066' }
    };
  }

  /* ============================== DESERT (사막 유적) ============================== */
  function buildDesert() {
    var B = [];
    var size = 46, half = 23;
    var TEAL = '#20c9b5', GOLD = '#ffd067', RED = '#ff8a3d';
    var STONE = '#e0b877', STONE_L = '#ecc98a', STONE_D = '#c99b5c';
    B.push(b(0, 0, size, size, 0.2, '#e3bd7c', 12, -0.2, 0.28));
    B.push(b(-11, 9.6, 8, 4, 0.03, '#f3d79a', 11, 0, 0.4));
    B.push(b(11, -9.6, 8, 4, 0.03, '#f3d79a', 11, 0, 0.4));
    B.push(b(-16.8, -13.8, 5, 4, 0.03, '#f3d79a', 11, 0, 0.4));
    B.push(b(16.8, 13.8, 5, 4, 0.03, '#f3d79a', 11, 0, 0.4));
    B.push(b(0, 0.6, 6.4, 1.4, 0.03, '#f3d79a', 11, 0, 0.4));
    B.push(b(0, -half, size + 2, 1.2, 5.4, STONE, 12, 0, 0.4));
    B.push(b(0, half, size + 2, 1.2, 5.4, STONE, 12, 0, 0.4));
    B.push(b(-half, 0, 1.2, size + 2, 5.4, STONE, 12, 0, 0.4));
    B.push(b(half, 0, 1.2, size + 2, 5.4, STONE, 12, 0, 0.4));
    for (var mi = -5; mi <= 5; mi++) {
      var mp = mi * 3.8;
      B.push(b(mp, -half, 1.9, 1.3, 0.55, STONE_D, 12, 5.4, 0.55));
      B.push(b(mp + 1.9, half, 1.9, 1.3, 0.55, STONE_D, 12, 5.4, 0.55));
      if (mi % 2 === 0) B.push(b(-half, mp, 1.3, 1.9, 0.55, STONE_D, 12, 5.4, 0.55));
      if (mi % 2 !== 0) B.push(b(half, mp, 1.3, 1.9, 0.55, STONE_D, 12, 5.4, 0.55));
    }
    B.push(b(0, -22.32, 40, 0.08, 0.18, GOLD, 6, 4.1, 0.5, 1));
    B.push(b(0, 22.32, 40, 0.08, 0.18, GOLD, 6, 4.1, 0.5, 1));
    B.push(b(-22.32, 0, 0.08, 40, 0.18, TEAL, 6, 4.1, 0.5, 1));
    B.push(b(22.32, 0, 0.08, 40, 0.18, TEAL, 6, 4.1, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? TEAL : RED;
      var pc = sx < 0 ? '#9fe6da' : '#f6c8a0';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 12, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, STONE_D, 12, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    [-1, 1].forEach(function (sz) {
      B.push(b(0, sz * 4.4, 2.6, 2.6, 4.2, STONE_L, 12, 0, 0.5));
      B.push(b(0, sz * 4.4, 2.9, 2.9, 0.3, STONE_D, 12, 0, 0.5));
      B.push(b(0, sz * 4.4, 2.7, 2.7, 0.24, GOLD, 6, 2.5, 0.5, 1));
      B.push(b(0, sz * 4.4, 2.7, 2.7, 0.18, TEAL, 6, 3.6, 0.5, 1));
    });
    B.push(b(0, 0, 2.8, 11.4, 1.05, STONE, 12, 4.2, 0.5));
    B.push(b(0, 0, 2.94, 11.5, 0.16, GOLD, 6, 5.25, 0.5, 1));
    B.push(b(0, 0, 2.86, 8.2, 0.14, TEAL, 6, 4.25, 0.5, 1));
    function ruin(x, z, w, d, h, top) {
      B.push(b(x, z, w, d, h, STONE_L, 12, 0, 0.6));
      if (top) B.push(b(x, z, w + 0.06, d + 0.06, 0.1, GOLD, 6, h, 0.5, 1));
    }
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        ruin(sx * 9.0, sz * 8.4, 2.8, 0.9, 1.35, true);
        ruin(sx * 7.2, sz * 8.4, 1.4, 0.9, 1.25, false);
        ruin(sx * 11.4, sz * 8.4, 2.0, 0.9, 1.15, true);
        B.push(b(sx * 7.8, sz * 10.6, 1.3, 1.3, 2.6, STONE, 12, 0, 0.5));
        B.push(b(sx * 7.7, sz * 10.8, 1.0, 1.0, 0.55, STONE_D, 12, 2.6, 0.6));
        B.push(b(sx * 7.8, sz * 10.6, 1.36, 1.36, 0.14, TEAL, 6, 1.7, 0.5, 1));
        B.push(b(sx * 5.6, sz * 12.2, 1.1, 1.1, 1.5, STONE, 12, 0, 0.5));
        B.push(b(sx * 5.6, sz * 12.2, 1.16, 1.16, 0.12, GOLD, 6, 1.5, 0.5, 1));
        ruin(sx * 2.6, sz * 8.6, 4.4, 0.9, 1.25, true);
        B.push(b(sx * 13.6, sz * 6.4, 1.0, 3.8, 2.7, STONE, 12, 0, 0.5));
        B.push(b(sx * 13.6, sz * 5.2, 1.0, 1.3, 0.5, STONE_D, 12, 2.7, 0.6));
        B.push(b(sx * 13.6, sz * 6.4, 1.06, 0.16, 0.16, GOLD, 6, 2.0, 0.5, 1));
      });
    });
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 13.9, 0, 3.4, 7.4, 0.24, STONE_L, 12, 0, 0.6));
      B.push(b(sx * 13.9, 0, 2.7, 6.7, 0.05, '#35d3e6', 6, 0.22, 0.5, 1));
      B.push(b(sx * 13.9, 0, 0.2, 6.7, 0.05, '#c9f7ff', 6, 0.24, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 15.8, sz * 15.4, 5.2, 4.6, 1.15, STONE_L, 12, 0, 0.5));
        B.push(b(sx * 15.8, sz * 13.14, 5.2, 0.12, 0.1, TEAL, 6, 1.15, 0.5, 1));
        B.push(b(sx * 15.8, sz * 12.55, 3.4, 1.3, 0.84, STONE, 12, 0, 0.6));
        B.push(b(sx * 15.8, sz * 11.25, 3.4, 1.3, 0.42, STONE, 12, 0, 0.6));
        B.push(b(sx * 17.0, sz * 16.5, 1.4, 1.4, 0.95, STONE, 12, 1.15, 0.6));
        B.push(b(sx * 17.0, sz * 16.5, 1.46, 1.46, 0.1, GOLD, 6, 2.1, 0.5, 1));
      });
    });
    var pads = [
      { x: -10.2, z: -13.0, r: 1.25, power: 15.8, color: TEAL },
      { x: -10.2, z: 13.0, r: 1.25, power: 15.8, color: TEAL },
      { x: 10.2, z: -13.0, r: 1.25, power: 15.8, color: GOLD },
      { x: 10.2, z: 13.0, r: 1.25, power: 15.8, color: GOLD }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#6b5a3c', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'desert', name: '사막 유적', sub: 'DESERT', tag: '사막 · 중앙 아치',
      desc: '황금빛 사막 한가운데 무너진 유적. 중앙 아치와 네 모퉁이 고지, 오아시스 물길이 시야를 가른다.',
      size: size, half: half, height: 5.4, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#3f86e0', horizon: '#ffe0a0', stars: 0, clouds: 0.7, sun: [0.5, 0.74], sunCol: '#fff3cc', sunPow: 2.0 },
      fog: { color: '#f7e2b8', density: 0.004 }, light: [0.42, 0.86, 0.28],
      mini: { floor: '#d6a968', wall: '#ffd27a', pad: '#20c9b5', accent: '#ffc85c' }
    };
  }

  /* ============================== SNOW (설원 기지) ============================== */
  function buildSnow() {
    var B = [];
    var size = 46, half = 23;
    var BLUE = '#3a9bff', ORANGE = '#ff9a3d', ICE = '#a5e6ff';
    var SNOW = '#f6fbff', PACKED = '#dbeaf7', METAL = '#c4d7e8', METAL_D = '#94b0cd';
    B.push(b(0, 0, size, size, 0.2, SNOW, 11, -0.2, 0.28));
    B.push(b(-11.4, 0, 6.4, 41.6, 0.03, PACKED, 7, 0, 0.42));
    B.push(b(11.4, 0, 6.4, 41.6, 0.03, PACKED, 7, 0, 0.42));
    B.push(b(0, 11.9, 30, 3.0, 0.03, PACKED, 7, 0, 0.42));
    B.push(b(0, -11.9, 30, 3.0, 0.03, PACKED, 7, 0, 0.42));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 10.4, sz * 10.4, 4.6, 3.0, 0.03, '#8fe0fb', 6, 0, 0.4, 1));
        B.push(b(sx * 17.6, sz * 14.6, 4.2, 3.2, 0.14, '#ffffff', 11, 0, 0.4));
      });
    });
    B.push(b(0, -half, size + 2, 1.2, 5.7, '#c2daee', 1, 0, 0.42));
    B.push(b(0, half, size + 2, 1.2, 5.7, '#c2daee', 1, 0, 0.42));
    B.push(b(-half, 0, 1.2, size + 2, 5.7, '#c2daee', 1, 0, 0.42));
    B.push(b(half, 0, 1.2, size + 2, 5.7, '#c2daee', 1, 0, 0.42));
    B.push(b(0, -half, size + 2, 1.3, 0.36, '#9dbbd8', 1, 5.7, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.36, '#9dbbd8', 1, 5.7, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.36, '#9dbbd8', 1, 5.7, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.36, '#9dbbd8', 1, 5.7, 0.5));
    B.push(b(0, -22.32, 34, 0.1, 0.22, BLUE, 6, 4.0, 0.5, 1));
    B.push(b(0, 22.32, 34, 0.1, 0.22, BLUE, 6, 4.0, 0.5, 1));
    B.push(b(-22.32, 0, 0.1, 34, 0.22, BLUE, 6, 4.0, 0.5, 1));
    B.push(b(22.32, 0, 0.1, 34, 0.22, BLUE, 6, 4.0, 0.5, 1));
    [-15, -5, 5, 15].forEach(function (px) {
      B.push(b(px, -22.32, 6, 0.1, 0.22, ORANGE, 6, 2.3, 0.5, 1));
      B.push(b(px, 22.32, 6, 0.1, 0.22, ORANGE, 6, 2.3, 0.5, 1));
      B.push(b(-22.32, px, 0.1, 6, 0.22, ORANGE, 6, 2.3, 0.5, 1));
      B.push(b(22.32, px, 0.1, 6, 0.22, ORANGE, 6, 2.3, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : ORANGE;
      var pc = sx < 0 ? '#c9e3fa' : '#ffe2c4';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 7, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#b0cde4', 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    B.push(b(0, 0, 9.4, 9.4, 1.12, '#c2d9ea', 1, 0, 0.5));
    B.push(b(0, 0, 8.8, 8.8, 0.04, '#dbeaf7', 7, 1.12, 0.4));
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 5.95, 0, 1.15, 4.4, 0.38, '#b6d3e8', 1, 0, 0.6));
      B.push(b(sx * 4.95, 0, 1.15, 4.4, 0.75, '#b6d3e8', 1, 0, 0.6));
      B.push(b(sx * 5.95, 0, 1.2, 0.14, 0.06, BLUE, 6, 0.38, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 3.4, sz * 3.4, 1.3, 1.3, 0.9, '#a9cde8', 1, 1.12, 0.6));
        B.push(b(sx * 3.4, sz * 3.4, 1.36, 1.36, 0.1, BLUE, 6, 2.02, 0.5, 1));
      });
    });
    B.push(b(0, 0, 1.3, 1.3, 3.4, METAL_D, 1, 1.12, 0.5));
    B.push(b(0, 0, 1.42, 1.42, 0.2, BLUE, 6, 2.3, 0.5, 1));
    B.push(b(0, 0, 1.42, 1.42, 0.2, BLUE, 6, 3.5, 0.5, 1));
    B.push(b(0, 0, 3.2, 0.5, 0.22, '#e6f3fc', 1, 4.52, 0.5));
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 1.45, 0, 0.26, 0.26, 0.28, ORANGE, 6, 4.72, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var bx = sx * 9.9, bz = sz * 6.5;
        B.push(b(bx, bz, 2.8, 2.2, 1.5, METAL, 1, 0, 0.55));
        B.push(b(bx, bz, 2.9, 2.3, 0.14, '#e6f0fa', 5, 1.5, 0.9));
        B.push(b(bx, bz - sz * 1.13, 2.2, 0.06, 0.18, BLUE, 6, 0.95, 0.5, 1));
        B.push(b(bx, bz + sz * 1.13, 1.2, 0.06, 0.18, ORANGE, 6, 0.95, 0.5, 1));
        B.push(b(sx * 14.2, sz * 10.8, 1.0, 3.0, 1.15, '#c6dff2', 1, 0, 0.6));
        B.push(b(sx * 14.2, sz * 10.8, 1.06, 3.06, 0.12, ORANGE, 6, 1.15, 0.5, 1));
      });
      B.push(b(sx * 12.9, 0, 1.0, 3.4, 1.2, ICE, 6, 0, 0.5, 1));
      B.push(b(sx * 12.9, 0, 1.06, 3.46, 0.1, '#ffffff', 6, 1.2, 0.5, 1));
      B.push(b(0, sx * 12.2, 4.4, 0.8, 1.25, ICE, 6, 0, 0.5, 1));
      B.push(b(0, sx * 12.2, 4.46, 0.86, 0.1, '#ffffff', 6, 1.25, 0.5, 1));
    });
    [-1, 1].forEach(function (sz) {
      var tc = sz < 0 ? BLUE : ORANGE;
      var rz = sz * 15.4;
      B.push(b(0, rz, 15.0, 4.4, 1.15, '#e6f2fb', 11, 0, 0.4));
      B.push(b(0, sz * 13.24, 15.0, 0.14, 0.1, ICE, 6, 1.12, 0.5, 1));
      [-1, 1].forEach(function (sx) {
        B.push(b(sx * 7.85, rz, 1.3, 3.2, 0.4, PACKED, 7, 0, 0.6));
        B.push(b(sx * 9.15, rz, 1.3, 3.2, 0.78, PACKED, 7, 0, 0.6));
        B.push(b(sx * 4.2, rz - sz * 0.2, 1.6, 1.5, 0.95, ICE, 6, 1.15, 0.5, 1));
        B.push(b(sx * 4.2, rz - sz * 0.2, 1.66, 1.56, 0.08, '#ffffff', 6, 2.1, 0.5, 1));
      });
      B.push(b(0, sz * 16.9, 3.0, 0.9, 1.1, METAL, 1, 1.15, 0.55));
      B.push(b(0, sz * 16.9, 3.06, 0.96, 0.1, tc, 6, 2.25, 0.5, 1));
    });
    var pads = [
      { x: -10.6, z: 10.6, r: 1.25, power: 16.0, color: BLUE },
      { x: 10.6, z: -10.6, r: 1.25, power: 16.0, color: BLUE },
      { x: -10.6, z: -10.6, r: 1.25, power: 16.0, color: ORANGE },
      { x: 10.6, z: 10.6, r: 1.25, power: 16.0, color: ORANGE }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#4a6078', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'snow', name: '설원 기지', sub: 'SNOW BASE', tag: '설원 · 레이더 고지',
      desc: '햇살이 눈부신 극지 연구 기지. 중앙 레이더 플랫폼과 얼음 엄폐물, 양쪽 능선 사이를 점프 패드로 오간다.',
      size: size, half: half, height: 5.7, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#2f86e8', horizon: '#f2faff', stars: 0, clouds: 0.85, sun: [0.32, 0.82], sunCol: '#ffffff', sunPow: 1.8 },
      fog: { color: '#edf8ff', density: 0.005 }, light: [0.34, 0.88, 0.28],
      mini: { floor: '#dbeaf7', wall: '#7fd4ff', pad: '#ff9a3d', accent: '#3aa0ff' }
    };
  }

  /* ============================== LAVA (용암 캐니언) ============================== */
  function buildLava() {
    var B = [];
    var size = 46, half = 23;
    var LAVA = '#ff7a1a', LAVA_HOT = '#ffc23a', AMBER = '#ffb02e', CRIM = '#ff4d6a';
    var ROCK = '#a67d6e', ROCK_L = '#bf937c', ROCK_D = '#8c675c';
    B.push(b(0, -15.5, size, 15, 0.25, ROCK, 12, -0.25, 0.3));
    B.push(b(0, 15.5, size, 15, 0.25, ROCK, 12, -0.25, 0.3));
    B.push(b(-15.5, 0, 15, 16, 0.25, ROCK, 12, -0.25, 0.3));
    B.push(b(15.5, 0, 15, 16, 0.25, ROCK, 12, -0.25, 0.3));
    B.push(b(0, 0, 16, 16, 0.07, LAVA, 6, -0.25, 0.5, 1));
    B.push(b(0, 0, 11.6, 11.6, 0.03, LAVA_HOT, 6, -0.18, 0.5, 1));
    B.push(b(0, -11.6, 0.9, 6.4, 0.04, LAVA, 6, 0.01, 0.5, 1));
    B.push(b(0, 11.6, 0.9, 6.4, 0.04, LAVA, 6, 0.01, 0.5, 1));
    B.push(b(-12.6, 0, 0.8, 5.2, 0.04, LAVA, 6, 0.01, 0.5, 1));
    B.push(b(12.6, 0, 0.8, 5.2, 0.04, LAVA, 6, 0.01, 0.5, 1));
    B.push(b(-15.8, -12.2, 5.6, 0.6, 0.04, LAVA, 6, 0.01, 0.5, 1));
    B.push(b(15.8, 12.2, 5.6, 0.6, 0.04, LAVA, 6, 0.01, 0.5, 1));
    B.push(b(-15.8, 12.2, 5.6, 0.6, 0.04, LAVA_HOT, 6, 0.01, 0.5, 1));
    B.push(b(15.8, -12.2, 5.6, 0.6, 0.04, LAVA_HOT, 6, 0.01, 0.5, 1));
    B.push(b(0, -half, size + 2, 1.2, 6.2, '#b47a68', 0, 0, 0.42));
    B.push(b(0, half, size + 2, 1.2, 6.2, '#b47a68', 0, 0, 0.42));
    B.push(b(-half, 0, 1.2, size + 2, 6.2, '#b47a68', 0, 0, 0.42));
    B.push(b(half, 0, 1.2, size + 2, 6.2, '#b47a68', 0, 0, 0.42));
    B.push(b(0, -half, size + 2, 1.3, 0.4, '#8f5a50', 0, 6.2, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, '#8f5a50', 0, 6.2, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, '#8f5a50', 0, 6.2, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, '#8f5a50', 0, 6.2, 0.5));
    B.push(b(0, -22.32, 40, 0.08, 0.2, LAVA, 6, 3.2, 0.5, 1));
    B.push(b(0, 22.32, 40, 0.08, 0.2, LAVA, 6, 3.2, 0.5, 1));
    B.push(b(-22.32, 0, 0.08, 40, 0.2, LAVA, 6, 3.2, 0.5, 1));
    B.push(b(22.32, 0, 0.08, 40, 0.2, LAVA, 6, 3.2, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? AMBER : CRIM;
      var pc = sx < 0 ? '#c69b88' : '#bf8a94';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 12, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#8a6158', 0, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    B.push(b(0, 0, 3.4, 16.2, 0.25, ROCK_D, 12, -0.25, 0.5));
    B.push(b(0, 0, 4.2, 16.4, 0.42, ROCK_L, 12, 0, 0.5));
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 2.02, 0, 0.3, 16.4, 0.52, '#8a6a60', 12, 0.42, 0.6));
      B.push(b(sx * 2.02, 0, 0.34, 16.5, 0.08, LAVA_HOT, 6, 0.94, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 5.5, 0, 1.7, 16.2, 0.25, ROCK_D, 12, -0.25, 0.5));
      B.push(b(sx * 5.5, 0, 2.1, 16.4, 0.16, '#a37c6c', 12, 0, 0.55));
      B.push(b(sx * 4.5, 0, 0.12, 16.4, 0.14, LAVA, 6, 0.16, 0.5, 1));
      B.push(b(sx * 6.5, 0, 0.12, 16.4, 0.14, LAVA, 6, 0.16, 0.5, 1));
    });
    function spire(x, z, s) {
      B.push(b(x, z, 2.2 * s, 2.2 * s, 1.0, '#b2836f', 0, 0, 0.6));
      B.push(b(x + 0.1 * s, z - 0.1 * s, 1.6 * s, 1.6 * s, 1.25, '#a17462', 0, 1.0, 0.6));
      B.push(b(x, z, 0.95 * s, 0.95 * s, 0.85, '#8f6454', 0, 2.25, 0.7));
      B.push(b(x, z, 1.0 * s, 1.0 * s, 0.12, LAVA, 6, 1.6, 0.5, 1));
      B.push(b(x, z, 0.42 * s, 0.42 * s, 0.14, LAVA_HOT, 6, 3.1, 0.5, 1));
    }
    spire(-11.6, -12.8, 1); spire(11.6, 12.8, 1);
    spire(11.6, -12.8, 1); spire(-11.6, 12.8, 1);
    spire(-17.6, 15.6, 0.8); spire(17.6, -15.6, 0.8);
    spire(17.6, 15.6, 0.8); spire(-17.6, -15.6, 0.8);
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 9.4, sz * 10.2, 3.2, 0.9, 1.2, '#b2836f', 12, 0, 0.6));
        B.push(b(sx * 9.4, sz * 10.2, 3.26, 0.96, 0.12, AMBER, 6, 1.2, 0.5, 1));
      });
    });
    B.push(b(0, -13.9, 3.8, 0.9, 1.25, '#b2836f', 12, 0, 0.6));
    B.push(b(0, -13.9, 3.86, 0.96, 0.12, AMBER, 6, 1.25, 0.5, 1));
    B.push(b(0, 13.9, 3.8, 0.9, 1.25, '#b2836f', 12, 0, 0.6));
    B.push(b(0, 13.9, 3.86, 0.96, 0.12, CRIM, 6, 1.25, 0.5, 1));
    [-1, 1].forEach(function (sz) {
      var tc = sz < 0 ? AMBER : CRIM;
      B.push(b(0, sz * 17.2, 13.0, 4.0, 1.2, ROCK_L, 12, 0, 0.5));
      B.push(b(0, sz * 15.24, 13.0, 0.14, 0.1, tc, 6, 1.17, 0.5, 1));
      [-1, 1].forEach(function (sx) {
        B.push(b(sx * 7.15, sz * 17.2, 1.3, 3.4, 0.42, ROCK_L, 12, 0, 0.6));
        B.push(b(sx * 8.45, sz * 17.2, 1.3, 3.4, 0.84, ROCK_L, 12, 0, 0.6));
        B.push(b(sx * 4.2, sz * 16.8, 1.5, 1.5, 0.95, '#b2836f', 12, 1.2, 0.6));
        B.push(b(sx * 4.2, sz * 16.8, 1.56, 1.56, 0.1, tc, 6, 2.15, 0.5, 1));
      });
    });
    var pads = [
      { x: -10.2, z: -4.2, r: 1.25, power: 16.0, color: AMBER },
      { x: -10.2, z: 4.2, r: 1.25, power: 16.0, color: AMBER },
      { x: 10.2, z: -4.2, r: 1.25, power: 16.0, color: CRIM },
      { x: 10.2, z: 4.2, r: 1.25, power: 16.0, color: CRIM }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#5a463e', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'lava', name: '용암 캐니언', sub: 'LAVA CANYON', tag: '용암 · 중앙 다리',
      desc: '불타는 노을 아래 들끓는 용암 협곡. 중앙 돌다리와 양옆 다리, 화산 암석 첨탑 사이를 점프 패드로 건넌다.',
      size: size, half: half, height: 6.2, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#7b2d86', horizon: '#ff9a4a', stars: 0.2, clouds: 0.45, sun: [0.5, 0.5], sunCol: '#ffe28a', sunPow: 2.0 },
      fog: { color: '#ffb07a', density: 0.004 }, light: [0.42, 0.84, 0.25],
      mini: { floor: '#bf937c', wall: '#ff8a3d', pad: '#ffb02e', accent: '#ff5a1e' }
    };
  }

  /* ============================== PLAYGROUND (놀이터) ============================== */
  function buildPlayground() {
    var B = [];
    var size = 46, half = 23;
    var YEL = '#ffd43b', RED = '#ff5a5f', BLU = '#3f9bff', PUR = '#b06bff', CREAM = '#fff2d8', ORN = '#ff9f43';
    B.push(b(0, 0, size, size, 0.2, '#79d957', 11, -0.2, 0.3));
    B.push(b(-9, -8, 9.6, 9.6, 0.03, '#ffe066', 7, 0, 0.4));
    B.push(b(9, 8, 9.6, 9.6, 0.03, '#ff9a9e', 7, 0, 0.4));
    B.push(b(-9, 8, 9.6, 9.6, 0.03, '#8ecbff', 7, 0, 0.4));
    B.push(b(9, -8, 9.6, 9.6, 0.03, '#d9b8ff', 7, 0, 0.4));
    B.push(b(-15.6, 0, 8.4, 4.4, 0.03, '#fff0a8', 7, 0, 0.4));
    B.push(b(15.6, 0, 8.4, 4.4, 0.03, '#ffc2c4', 7, 0, 0.4));
    B.push(b(0, -half, size + 2, 1.2, 5.2, CREAM, 1, 0, 0.5));
    B.push(b(0, half, size + 2, 1.2, 5.2, CREAM, 1, 0, 0.5));
    B.push(b(-half, 0, 1.2, size + 2, 5.2, CREAM, 1, 0, 0.5));
    B.push(b(half, 0, 1.2, size + 2, 5.2, CREAM, 1, 0, 0.5));
    B.push(b(0, -half, size + 2, 1.3, 0.4, YEL, 0, 5.2, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, RED, 0, 5.2, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, BLU, 0, 5.2, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, PUR, 0, 5.2, 0.5));
    B.push(b(0, -22.32, 38, 0.08, 0.5, RED, 6, 3.4, 0.5, 1));
    B.push(b(0, 22.32, 38, 0.08, 0.5, BLU, 6, 3.4, 0.5, 1));
    B.push(b(-22.32, 0, 0.08, 38, 0.5, YEL, 6, 3.4, 0.5, 1));
    B.push(b(22.32, 0, 0.08, 38, 0.5, PUR, 6, 3.4, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLU : RED;
      var pc = sx < 0 ? '#bfe0ff' : '#ffd0d2';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 0, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, CREAM, 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    B.push(b(0, 0, 7.2, 7.2, 0.7, YEL, 12, 0, 0.45));
    B.push(b(0, 0, 7.2, 7.2, 0.08, '#ffe98a', 7, 0.7, 0.32));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 4.15, 3.2, 1.0, 0.42, ORN, 12, 0, 0.5));
      B.push(b(0, s * 4.85, 3.2, 0.5, 0.21, ORN, 12, 0, 0.5));
      B.push(b(s * 4.15, 0, 1.0, 3.2, 0.42, ORN, 12, 0, 0.5));
      B.push(b(s * 4.85, 0, 0.5, 3.2, 0.21, ORN, 12, 0, 0.5));
    });
    B.push(b(0, 0, 1.5, 1.5, 1.0, RED, 4, 0.7, 0.6));
    B.push(b(0, 0, 1.6, 1.6, 0.12, '#ffffff', 6, 1.7, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 2.9, sz * 2.9, 0.42, 0.42, 2.4, '#ffffff', 0, 0.7, 0.6));
      });
    });
    B.push(b(0, 0, 7.6, 7.6, 0.24, RED, 4, 3.1, 0.5));
    B.push(b(0, 0, 7.7, 7.7, 0.1, YEL, 6, 3.34, 0.5, 1));
    B.push(b(0, 0, 0.6, 0.6, 0.5, YEL, 4, 3.44, 0.6));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var c1 = (sx < 0) ? ((sz < 0) ? BLU : YEL) : ((sz < 0) ? PUR : RED);
        var c2 = (sx < 0) ? ((sz < 0) ? YEL : BLU) : ((sz < 0) ? RED : PUR);
        var tx = sx * 13.4, tz = sz * 12.0;
        B.push(b(tx, tz, 4.2, 4.2, 1.7, c1, 12, 0, 0.45));
        B.push(b(tx, tz, 4.26, 4.26, 0.1, '#ffffff', 6, 1.7, 0.5, 1));
        B.push(b(tx - sx * 2.9, tz, 1.4, 2.4, 0.84, c2, 12, 0, 0.55));
        B.push(b(tx - sx * 3.6, tz, 0.9, 2.4, 0.42, c2, 12, 0, 0.55));
        B.push(b(tx + sx * 2.9, tz, 1.5, 1.5, 1.1, c2, 12, 0, 0.5));
        B.push(b(tx + sx * 3.9, tz, 1.3, 1.5, 0.55, c2, 12, 0, 0.5));
        [-1, 1].forEach(function (ax) { [-1, 1].forEach(function (az) {
          B.push(b(tx + ax * 1.75, tz + az * 1.75, 0.34, 0.34, 1.5, '#ffffff', 0, 1.7, 0.6));
        }); });
        B.push(b(tx, tz, 4.4, 4.4, 0.2, c2, 4, 3.2, 0.5));
        B.push(b(tx, tz, 0.5, 0.5, 0.4, YEL, 6, 3.4, 0.5, 1));
      });
    });
    function arch(cx, cz, rot) {
      var w = rot ? 0.5 : 4.8, d = rot ? 4.8 : 0.5;
      var pw = rot ? 0.5 : 0.6, pd = rot ? 0.6 : 0.5;
      var oz = rot ? 0 : 2.1;
      var ox = rot ? 2.1 : 0;
      B.push(b(cx - ox, cz - oz, pw, pd, 2.3, RED, 4, 0, 0.6));
      B.push(b(cx + ox, cz + oz, pw, pd, 2.3, RED, 4, 0, 0.6));
      B.push(b(cx, cz, w, d, 0.5, YEL, 6, 2.3, 0.5, 1));
    }
    arch(-8.8, 0, 1);
    arch(8.8, 0, 1);
    arch(0, -8.8, 0);
    arch(0, 8.8, 0);
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 5.0, sz * 12.6, 3.0, 0.9, 1.05, (sx < 0 ? YEL : RED), 4, 0, 0.6));
        B.push(b(sx * 5.0, sz * 12.6, 3.06, 0.96, 0.12, '#ffffff', 6, 1.05, 0.5, 1));
        B.push(b(sx * 16.4, sz * 6.2, 1.5, 1.5, 1.15, (sz < 0 ? BLU : PUR), 4, 0, 0.6));
        B.push(b(sx * 16.4, sz * 6.2, 1.56, 1.56, 0.12, YEL, 6, 1.15, 0.5, 1));
      });
    });
    var pads = [
      { x: -10.2, z: -4.6, r: 1.25, power: 15.8, color: RED },
      { x: -10.2, z: 4.6, r: 1.25, power: 15.8, color: BLU },
      { x: 10.2, z: -4.6, r: 1.25, power: 15.8, color: PUR },
      { x: 10.2, z: 4.6, r: 1.25, power: 15.8, color: YEL }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#46587a', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'playground', name: '놀이터', sub: 'PLAYGROUND', tag: '미끄럼틀 · 개방형',
      desc: '햇살 가득한 알록달록 놀이터. 미끄럼틀 타워와 무지개 터널 아치, 중앙 모험 데크를 점프 패드로 누빈다.',
      size: size, half: half, height: 5.2, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#3d9bff', horizon: '#d8f3ff', stars: 0, clouds: 1.0, sun: [0.42, 0.82], sunCol: '#fff6d8', sunPow: 1.5 },
      fog: { color: '#e3f6ff', density: 0.0026 }, light: [0.4, 0.88, 0.2],
      mini: { floor: '#79d957', wall: '#ffd43b', pad: '#ff5a5f', accent: '#3f9bff' }
    };
  }

  /* ============================== CASTLE (중세 성곽) ============================== */
  function buildCastle() {
    var B = [];
    var size = 46, half = 23;
    var STONE = '#e2d5b8', STONE_L = '#efe5cd', STONE_D = '#cbb994', BLUE = '#2f8bff', RED = '#ff4655', GOLD = '#ffc93c', WATER = '#4cc3ff';
    B.push(b(0, 0, size, size, 0.2, '#d9ccab', 12, -0.2, 0.3));
    B.push(b(0, 0, 15, 15, 0.03, '#e6dabd', 12, 0, 0.4));
    B.push(b(0, -half, size + 2, 1.2, 5.8, STONE, 12, 0, 0.42));
    B.push(b(0, half, size + 2, 1.2, 5.8, STONE, 12, 0, 0.42));
    B.push(b(-half, 0, 1.2, size + 2, 5.8, STONE, 12, 0, 0.42));
    B.push(b(half, 0, 1.2, size + 2, 5.8, STONE, 12, 0, 0.42));
    for (var mi = -5; mi <= 5; mi++) {
      var mp = mi * 3.8;
      B.push(b(mp, -half, 1.9, 1.3, 0.55, STONE_D, 12, 5.8, 0.55));
      B.push(b(mp + 1.9, half, 1.9, 1.3, 0.55, STONE_D, 12, 5.8, 0.55));
      if (mi % 2 === 0) B.push(b(-half, mp, 1.3, 1.9, 0.55, STONE_D, 12, 5.8, 0.55));
      if (mi % 2 !== 0) B.push(b(half, mp, 1.3, 1.9, 0.55, STONE_D, 12, 5.8, 0.55));
    }
    B.push(b(0, -22.32, 38, 0.08, 0.24, BLUE, 6, 4.3, 0.5, 1));
    B.push(b(0, 22.32, 38, 0.08, 0.24, RED, 6, 4.3, 0.5, 1));
    B.push(b(-22.32, 0, 0.08, 38, 0.24, GOLD, 6, 4.3, 0.5, 1));
    B.push(b(22.32, 0, 0.08, 38, 0.24, GOLD, 6, 4.3, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c9e1f7' : '#f6cdd2';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 12, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, STONE_D, 12, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var tx = sx * 19.0, tz = sz * 19.0;
        B.push(b(tx, tz, 2.8, 2.8, 5.6, STONE, 12, 0, 0.45));
        B.push(b(tx, tz, 3.2, 3.2, 0.5, STONE_L, 12, 0, 0.5));
        B.push(b(tx, tz, 3.0, 3.0, 0.35, STONE_D, 12, 5.6, 0.5));
        [-1, 1].forEach(function (ax) { [-1, 1].forEach(function (az) {
          B.push(b(tx + ax * 1.15, tz + az * 1.15, 0.6, 0.6, 0.5, STONE_D, 12, 5.95, 0.6));
        }); });
        B.push(b(tx, tz, 0.18, 0.18, 1.6, (sx < 0 ? BLUE : RED), 4, 6.45, 0.8));
        B.push(b(tx - sx * 0.5, tz, 0.9, 0.08, 0.5, (sx < 0 ? BLUE : RED), 6, 7.1, 0.5, 1));
      });
    });
    B.push(b(0, -6.6, 15.2, 2.2, 0.08, WATER, 6, 0, 0.5, 1));
    B.push(b(0, 6.6, 15.2, 2.2, 0.08, WATER, 6, 0, 0.5, 1));
    B.push(b(-6.6, 0, 2.2, 10.8, 0.08, WATER, 6, 0, 0.5, 1));
    B.push(b(6.6, 0, 2.2, 10.8, 0.08, WATER, 6, 0, 0.5, 1));
    B.push(b(0, -7.75, 15.6, 0.24, 0.1, STONE_D, 12, 0.04, 0.5));
    B.push(b(0, 7.75, 15.6, 0.24, 0.1, STONE_D, 12, 0.04, 0.5));
    B.push(b(-7.75, 0, 0.24, 15.6, 0.1, STONE_D, 12, 0.04, 0.5));
    B.push(b(7.75, 0, 0.24, 15.6, 0.1, STONE_D, 12, 0.04, 0.5));
    B.push(b(0, -6.6, 3.2, 2.6, 0.36, STONE_L, 12, 0, 0.5));
    B.push(b(0, 6.6, 3.2, 2.6, 0.36, STONE_L, 12, 0, 0.5));
    B.push(b(-6.6, 0, 2.6, 3.2, 0.36, STONE_L, 12, 0, 0.5));
    B.push(b(6.6, 0, 2.6, 3.2, 0.36, STONE_L, 12, 0, 0.5));
    B.push(b(0, 0, 10.6, 10.6, 1.0, STONE_L, 12, 0, 0.45));
    B.push(b(0, 0, 10.6, 10.6, 0.06, '#f6efdc', 7, 1.0, 0.32));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 5.85, 3.4, 1.1, 0.65, STONE, 12, 0, 0.5));
      B.push(b(0, s * 6.5, 3.4, 0.4, 0.32, STONE, 12, 0, 0.5));
      B.push(b(s * 5.85, 0, 1.1, 3.4, 0.65, STONE, 12, 0, 0.5));
      B.push(b(s * 6.5, 0, 0.4, 3.4, 0.32, STONE, 12, 0, 0.5));
    });
    [-1, 1].forEach(function (s) {
      [-1, 1].forEach(function (t) {
        B.push(b(t * 3.3, s * 5.0, 3.0, 0.5, 0.75, STONE, 12, 1.0, 0.6));
        B.push(b(s * 5.0, t * 3.3, 0.5, 3.0, 0.75, STONE, 12, 1.0, 0.6));
      });
    });
    B.push(b(0, 0, 2.6, 2.6, 2.8, STONE_D, 12, 1.0, 0.5));
    B.push(b(0, 0, 2.8, 2.8, 0.3, BLUE, 6, 2.4, 0.5, 1));
    B.push(b(0, 0, 2.8, 2.8, 0.3, RED, 6, 3.2, 0.5, 1));
    B.push(b(0, 0, 3.0, 3.0, 0.35, STONE_L, 12, 3.55, 0.5));
    B.push(b(0, 0, 0.9, 0.9, 0.8, GOLD, 4, 3.9, 0.7));
    B.push(b(0, 0, 0.4, 0.4, 0.8, RED, 6, 4.7, 0.5, 1));
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      B.push(b(sx * 3.9, sz * 3.9, 1.3, 1.3, 1.5, STONE, 12, 1.0, 0.6));
      B.push(b(sx * 3.9, sz * 3.9, 1.4, 1.4, 0.16, (sx < 0 ? BLUE : RED), 6, 2.5, 0.5, 1));
    }); });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var tc = sx < 0 ? BLUE : RED;
        B.push(b(sx * 9.6, sz * 9.0, 3.8, 0.9, 1.25, STONE_L, 12, 0, 0.6));
        B.push(b(sx * 9.6, sz * 9.0, 3.86, 0.96, 0.12, GOLD, 6, 1.25, 0.5, 1));
        B.push(b(sx * 13.9, sz * 6.0, 1.0, 3.4, 1.15, STONE, 12, 0, 0.6));
        B.push(b(sx * 13.9, sz * 6.0, 1.06, 3.46, 0.1, tc, 6, 1.15, 0.5, 1));
        B.push(b(sx * 15.6, sz * 12.4, 1.6, 1.6, 1.3, STONE_D, 12, 0, 0.6));
        B.push(b(sx * 15.6, sz * 12.4, 1.66, 1.66, 0.12, GOLD, 6, 1.3, 0.5, 1));
        B.push(b(sx * 6.4, sz * 12.6, 0.9, 0.9, 3.4, STONE, 12, 0, 0.5));
        B.push(b(sx * 6.4, sz * 12.6 + sz * 0.5, 0.6, 0.08, 1.4, tc, 6, 1.8, 0.5, 1));
      });
    });
    var pads = [
      { x: -10.4, z: -4.2, r: 1.25, power: 15.8, color: BLUE },
      { x: -10.4, z: 4.2, r: 1.25, power: 15.8, color: BLUE },
      { x: 10.4, z: -4.2, r: 1.25, power: 15.8, color: RED },
      { x: 10.4, z: 4.2, r: 1.25, power: 15.8, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#6b6250', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'castle', name: '중세 성곽', sub: 'CASTLE', tag: '성채 · 중앙 다리',
      desc: '햇살 아래 우뚝 선 성채. 해자 위 네 다리와 중앙 성루 플랫폼, 모퉁이 망루 사이를 점프 패드로 넘나든다.',
      size: size, half: half, height: 5.8, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#3e8ef0', horizon: '#e3f4ff', stars: 0, clouds: 0.9, sun: [0.55, 0.8], sunCol: '#fff8e6', sunPow: 1.4 },
      fog: { color: '#dcefff', density: 0.0028 }, light: [0.42, 0.88, 0.2],
      mini: { floor: '#d9ccab', wall: '#cbb994', pad: '#2f8bff', accent: '#ffc93c' }
    };
  }

  /* ============================== STATION (지하철역) ============================== */
  function buildStation() {
    var B = [];
    var size = 46, half = 23;
    var TILE = '#f2f5f9', YEL = '#ffd23f', BLUE = '#2f8bff', RED = '#ff4655', STEEL = '#c3ceda';
    B.push(b(0, 0, size, size, 0.2, TILE, 7, -0.2, 0.3));
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 4.9, 0, 3.2, 42, 0.05, '#93a1b5', 10, 0, 0.4));
      B.push(b(sx * 4.2, 0, 0.18, 42, 0.08, '#dbe3ec', 1, 0.05, 0.5));
      B.push(b(sx * 5.6, 0, 0.18, 42, 0.08, '#dbe3ec', 1, 0.05, 0.5));
      B.push(b(sx * 3.0, 0, 0.3, 42, 0.04, YEL, 6, 0.005, 0.5, 1));
      B.push(b(sx * 6.8, 0, 0.3, 42, 0.04, YEL, 6, 0.005, 0.5, 1));
    });
    B.push(b(0, 0, 4.6, 21, 0.4, TILE, 7, 0, 0.4));
    B.push(b(0, 10.45, 4.6, 0.3, 0.1, YEL, 6, 0.4, 0.5, 1));
    B.push(b(0, -10.45, 4.6, 0.3, 0.1, YEL, 6, 0.4, 0.5, 1));
    B.push(b(0, 0, 1.7, 3.4, 1.25, BLUE, 1, 0.4, 0.55));
    B.push(b(0, 0, 1.8, 3.5, 0.14, '#ffffff', 6, 1.65, 0.5, 1));
    B.push(b(0, 6.4, 1.5, 2.4, 0.9, STEEL, 1, 0.4, 0.6));
    B.push(b(0, -6.4, 1.5, 2.4, 0.9, STEEL, 1, 0.4, 0.6));
    B.push(b(0, -half, size + 2, 1.2, 5.6, '#e9eff7', 0, 0, 0.5));
    B.push(b(0, half, size + 2, 1.2, 5.6, '#e9eff7', 0, 0, 0.5));
    B.push(b(-half, 0, 1.2, size + 2, 5.6, '#e9eff7', 0, 0, 0.5));
    B.push(b(half, 0, 1.2, size + 2, 5.6, '#e9eff7', 0, 0, 0.5));
    B.push(b(0, -half, size + 2, 1.3, 0.4, '#cbd6e2', 0, 5.6, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, '#cbd6e2', 0, 5.6, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, '#cbd6e2', 0, 5.6, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, '#cbd6e2', 0, 5.6, 0.5));
    B.push(b(0, -22.32, 38, 0.1, 0.7, BLUE, 6, 3.6, 0.5, 1));
    B.push(b(0, 22.32, 38, 0.1, 0.7, BLUE, 6, 3.6, 0.5, 1));
    B.push(b(-22.32, 0, 0.1, 38, 0.7, BLUE, 6, 3.6, 0.5, 1));
    B.push(b(22.32, 0, 0.1, 38, 0.7, BLUE, 6, 3.6, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 7, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#d5deea', 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        [-6.6, -14.4].forEach(function (z) {
          var pz = sz * Math.abs(z);
          B.push(b(sx * 8.8, pz, 0.95, 0.95, 4.8, '#eef2f7', 0, 0, 0.55));
          B.push(b(sx * 8.8, pz, 1.05, 1.05, 0.24, BLUE, 6, 2.7, 0.5, 1));
          B.push(b(sx * 8.8, pz, 1.1, 1.1, 0.3, YEL, 4, 0, 0.6));
        });
        B.push(b(sx * 10.2, sz * 11.6, 2.2, 2.2, 1.5, '#f8fafc', 1, 0, 0.55));
        B.push(b(sx * 10.2, sz * 11.6, 2.3, 2.3, 0.22, (sz < 0 ? BLUE : RED), 6, 1.5, 0.5, 1));
        B.push(b(sx * 15.4, sz * 4.4, 3.2, 0.9, 1.05, '#9fb0c4', 1, 0, 0.6));
        B.push(b(sx * 15.4, sz * 4.4, 3.26, 0.96, 0.1, YEL, 6, 1.05, 0.5, 1));
        B.push(b(sx * 16.6, sz * 13.4, 1.4, 1.4, 1.25, '#b9c6d6', 1, 0, 0.6));
      });
    });
    [-14, 0, 14].forEach(function (z) {
      B.push(b(0, z, 46, 0.9, 0.35, '#cdd8e4', 1, 5.35, 0.5));
      B.push(b(0, z, 14, 0.4, 0.12, '#fffbe0', 6, 5.29, 0.5, 1));
    });
    B.push(b(-10.5, 0, 0.8, 46, 0.35, '#cdd8e4', 1, 5.6, 0.5));
    B.push(b(10.5, 0, 0.8, 46, 0.35, '#cdd8e4', 1, 5.6, 0.5));
    var pads = [
      { x: -12.6, z: -8.4, r: 1.3, power: 15.8, color: BLUE },
      { x: -12.6, z: 8.4, r: 1.3, power: 15.8, color: BLUE },
      { x: 12.6, z: -8.4, r: 1.3, power: 15.8, color: RED },
      { x: 12.6, z: 8.4, r: 1.3, power: 15.8, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.5, 2.5, 0.14, '#5b6b80', 1, 0, 0.7));
      B.push(b(p.x, p.z, 2.0, 2.0, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'station', name: '지하철역', sub: 'STATION', tag: '대합실 · 중앙 승강장',
      desc: '반짝이는 타일 대합실과 중앙 승강장. 노란 안전선과 기둥, 매표소 엄폐물 사이로 전투가 흐른다.',
      size: size, half: half, height: 5.6, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#59a9f5', horizon: '#e8f4ff', stars: 0, clouds: 0.7, sun: [0.5, 0.8], sunCol: '#ffffff', sunPow: 1.4 },
      fog: { color: '#e6f1fb', density: 0.0026 }, light: [0.4, 0.9, 0.25],
      mini: { floor: '#eef2f7', wall: '#2f8bff', pad: '#ffd23f', accent: '#ff4655' }
    };
  }

  /* ============================== DOCK (항구 컨테이너) ============================== */
  function buildDock() {
    var B = [];
    var size = 46, half = 23;
    var CONC = '#e3e8ee', SEA = '#8fb6d6', STEEL = '#a9b8c8', RED = '#ff5a4d', BLUE = '#3f8bff', YEL = '#ffc93c', TEAL = '#2ec9b5';
    B.push(b(0, 0, size, size, 0.2, CONC, 7, -0.2, 0.3));
    B.push(b(0, 0, 40, 0.5, 0.03, YEL, 6, 0.005, 0.5, 1));
    B.push(b(-11.3, 0, 0.3, 40, 0.03, '#ffffff', 6, 0.005, 0.5, 1));
    B.push(b(11.3, 0, 0.3, 40, 0.03, '#ffffff', 6, 0.005, 0.5, 1));
    B.push(b(0, -half, size + 2, 1.2, 1.8, SEA, 0, 0, 0.45));
    B.push(b(0, half, size + 2, 1.2, 1.8, SEA, 0, 0, 0.45));
    B.push(b(-half, 0, 1.2, size + 2, 1.8, SEA, 0, 0, 0.45));
    B.push(b(half, 0, 1.2, size + 2, 1.8, SEA, 0, 0, 0.45));
    B.push(b(0, -half, size + 2, 1.3, 0.28, '#6f9cc4', 0, 1.8, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.28, '#6f9cc4', 0, 1.8, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.28, '#6f9cc4', 0, 1.8, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.28, '#6f9cc4', 0, 1.8, 0.5));
    for (var bi = -4; bi <= 4; bi++) {
      var bp = bi * 5.2;
      [-1, 1].forEach(function (s) {
        B.push(b(bp, s * 21.9, 0.5, 0.5, 0.9, YEL, 4, 1.8, 0.6));
        B.push(b(s * 21.9, bp, 0.5, 0.5, 0.9, YEL, 4, 1.8, 0.6));
      });
    }
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var cx = sx * 19.6, cz = sz * 19.6;
        B.push(b(cx, cz, 1.0, 1.0, 5.8, STEEL, 1, 0, 0.5));
        B.push(b(cx, cz, 1.6, 1.6, 0.4, YEL, 4, 5.8, 0.6));
        B.push(b(cx, cz, 2.2, 1.8, 1.1, YEL, 4, 4.4, 0.55));
        B.push(b(cx - sx * 2.6, cz, 6.0, 0.6, 0.45, YEL, 4, 5.2, 0.5));
        B.push(b(cx - sx * 2.6, cz, 5.0, 0.2, 0.12, RED, 6, 5.6, 0.5, 1));
        B.push(b(cx - sx * 4.8, cz, 0.16, 0.16, 2.2, '#5a6672', 1, 3.0, 0.8));
        B.push(b(cx - sx * 4.8, cz, 1.4, 1.4, 0.9, (sx < 0 ? RED : BLUE), 3, 2.1, 0.55));
      });
    });
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c9e3f8' : '#ffd3cf';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 7, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#b9c7d6', 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    function stack(x, z, base, top, off) {
      B.push(b(x, z, 6.2, 2.7, 2.8, base, 3, 0, 0.55));
      B.push(b(x + off, z, 4.8, 2.7, 2.8, top, 3, 2.8, 0.55));
      B.push(b(x + off, z, 4.86, 2.76, 0.14, '#ffffff', 6, 5.6, 0.5, 1));
    }
    stack(-10.6, -8.8, RED, YEL, -0.5);
    stack(10.6, 8.8, BLUE, TEAL, 0.5);
    stack(10.6, -8.8, YEL, RED, 0.5);
    stack(-10.6, 8.8, TEAL, BLUE, -0.5);
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var bx = sx * 10.6, bz = sz * 8.8;
        B.push(b(bx + sx * 3.9, bz, 1.6, 2.4, 0.84, STEEL, 1, 0, 0.6));
        B.push(b(bx + sx * 4.6, bz, 1.1, 2.4, 0.42, STEEL, 1, 0, 0.6));
        B.push(b(bx + sx * 3.9, bz, 1.66, 0.14, 0.08, (sx < 0 ? RED : BLUE), 6, 0.84, 0.5, 1));
      });
    });
    B.push(b(0, -12.6, 5.4, 2.4, 2.6, BLUE, 3, 0, 0.55));
    B.push(b(0, -12.6, 5.46, 2.46, 0.14, YEL, 6, 2.6, 0.5, 1));
    B.push(b(0, 12.6, 5.4, 2.4, 2.6, RED, 3, 0, 0.55));
    B.push(b(0, 12.6, 5.46, 2.46, 0.14, YEL, 6, 2.6, 0.5, 1));
    var C = '#dd9b54';
    [[-4.8, -4.8], [-4.8, 4.8], [4.8, -4.8], [4.8, 4.8]].forEach(function (c) {
      B.push(b(c[0], c[1], 1.5, 1.5, 1.5, C, 2, 0, 0.85));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 15.4, sz * 4.6, 1.0, 3.2, 1.15, STEEL, 1, 0, 0.6));
        B.push(b(sx * 15.4, sz * 4.6, 1.06, 3.26, 0.12, (sx < 0 ? BLUE : RED), 6, 1.15, 0.5, 1));
        B.push(b(sx * 16.8, sz * 13.2, 1.5, 1.5, 1.2, C, 2, 0, 0.85));
      });
    });
    var pads = [
      { x: -10.4, z: -4.0, r: 1.25, power: 15.8, color: BLUE },
      { x: -10.4, z: 4.0, r: 1.25, power: 15.8, color: TEAL },
      { x: 10.4, z: -4.0, r: 1.25, power: 15.8, color: YEL },
      { x: 10.4, z: 4.0, r: 1.25, power: 15.8, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#5b6b80', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'dock', name: '항구', sub: 'DOCK', tag: '컨테이너 · 크레인',
      desc: '파란 바다가 보이는 햇살 가득한 부두. 알록달록 쌓인 컨테이너 고지와 거대한 크레인 사이를 누빈다.',
      size: size, half: half, height: 6.0, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#3f9bf0', horizon: '#cdefff', stars: 0, clouds: 1.0, sun: [0.65, 0.78], sunCol: '#fff8e0', sunPow: 1.5 },
      fog: { color: '#d8efff', density: 0.0024 }, light: [0.45, 0.86, 0.28],
      mini: { floor: '#cfd8e2', wall: '#ff5a4d', pad: '#ffc93c', accent: '#3f8bff' }
    };
  }

  /* ============================== STADIUM (스타디움) ============================== */
  function buildStadium() {
    var B = [];
    var size = 46, half = 23;
    var GRN = '#3ecf6e', GRN_L = '#48db7b', LINE = '#ffffff', TIER = '#eef3f9', TIER_D = '#cfdae8', BLUE = '#2f8bff', RED = '#ff4d5e', YEL = '#ffd23f';
    B.push(b(0, 0, size, size, 0.2, GRN, 11, -0.2, 0.3));
    [-17.25, -5.75, 5.75, 17.25].forEach(function (x) { B.push(b(x, 0, 11.5, 46, 0.02, GRN_L, 11, 0, 0.3)); });
    B.push(b(0, 0, 0.3, 41, 0.02, LINE, 6, 0.005, 0.5, 1));
    B.push(b(0, 0, 41, 0.3, 0.02, LINE, 6, 0.005, 0.5, 1));
    B.push(b(-20.5, 0, 0.3, 41, 0.02, LINE, 6, 0.005, 0.5, 1));
    B.push(b(20.5, 0, 0.3, 41, 0.02, LINE, 6, 0.005, 0.5, 1));
    B.push(b(0, -20.5, 41, 0.3, 0.02, LINE, 6, 0.005, 0.5, 1));
    B.push(b(0, 20.5, 41, 0.3, 0.02, LINE, 6, 0.005, 0.5, 1));
    [-1, 1].forEach(function (s) {
      B.push(b(s * 13.6, 0, 0.22, 11, 0.02, LINE, 6, 0.005, 0.5, 1));
      B.push(b(s * 17.05, 5.5, 6.9, 0.22, 0.02, LINE, 6, 0.005, 0.5, 1));
      B.push(b(s * 17.05, -5.5, 6.9, 0.22, 0.02, LINE, 6, 0.005, 0.5, 1));
      B.push(b(s * 23, 0, 1.2, size + 2, 4.8, '#f1f5fa', 0, 0, 0.5));
    });
    B.push(b(0, -23, size + 2, 1.2, 4.8, '#f1f5fa', 0, 0, 0.5));
    B.push(b(0, 23, size + 2, 1.2, 4.8, '#f1f5fa', 0, 0, 0.5));
    B.push(b(-23, 0, 1.3, size + 2, 0.35, '#dbe4ee', 0, 4.8, 0.5));
    B.push(b(23, 0, 1.3, size + 2, 0.35, '#dbe4ee', 0, 4.8, 0.5));
    B.push(b(0, -23, size + 2, 1.3, 0.35, '#dbe4ee', 0, 4.8, 0.5));
    B.push(b(0, 23, size + 2, 1.3, 0.35, '#dbe4ee', 0, 4.8, 0.5));
    B.push(b(-22.32, 0, 0.1, 40, 0.6, BLUE, 6, 3.4, 0.5, 1));
    B.push(b(22.32, 0, 0.1, 40, 0.6, RED, 6, 3.4, 0.5, 1));
    B.push(b(0, -22.32, 40, 0.1, 0.6, BLUE, 6, 3.4, 0.5, 1));
    B.push(b(0, 22.32, 40, 0.1, 0.6, RED, 6, 3.4, 0.5, 1));
    [-1, 1].forEach(function (sz) {
      B.push(b(0, sz * 20.6, 40, 2.2, 0.9, TIER, 12, 0, 0.5));
      B.push(b(0, sz * 22.4, 40, 1.4, 1.9, TIER_D, 12, 0, 0.5));
      B.push(b(0, sz * 19.62, 36, 0.1, 0.22, YEL, 6, 0.5, 0.5, 1));
      B.push(b(0, sz * 21.35, 36, 0.1, 0.22, BLUE, 6, 1.1, 0.5, 1));
      B.push(b(-11, sz * 21.4, 12, 0.12, 0.26, RED, 6, 1.5, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 7, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#dbe4ee', 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
      B.push(b(sx * 17.4, -4.0, 0.42, 0.42, 3.8, '#ffffff', 0, 0, 0.5));
      B.push(b(sx * 17.4, 4.0, 0.42, 0.42, 3.8, '#ffffff', 0, 0, 0.5));
      B.push(b(sx * 17.4, 0, 0.46, 8.4, 0.42, tc, 6, 3.8, 0.5, 1));
      B.push(b(sx * 17.4, 0, 0.3, 8.0, 0.06, '#ffffff', 6, 0.02, 0.5, 1));
    });
    B.push(b(0, 0, 9.0, 9.0, 0.8, '#eef3f9', 12, 0, 0.45));
    B.push(b(0, 0, 9.0, 9.0, 0.06, '#ffffff', 7, 0.8, 0.32));
    B.push(b(0, 0, 7.2, 7.2, 0.02, '#2e9b57', 11, 0.82, 0.3));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 5.05, 3.2, 1.0, 0.53, '#e2e9f2', 12, 0, 0.5));
      B.push(b(0, s * 5.75, 3.2, 0.5, 0.27, '#eef3f9', 12, 0, 0.5));
      B.push(b(s * 5.05, 0, 1.0, 3.2, 0.53, '#e2e9f2', 12, 0, 0.5));
      B.push(b(s * 5.75, 0, 0.5, 3.2, 0.27, '#eef3f9', 12, 0, 0.5));
    });
    B.push(b(-4.32, 0, 0.22, 4.0, 0.22, BLUE, 6, 0.8, 0.5, 1));
    B.push(b(4.32, 0, 0.22, 4.0, 0.22, RED, 6, 0.8, 0.5, 1));
    B.push(b(0, 0, 2.0, 2.0, 2.6, '#dbe4ee', 1, 0.8, 0.5));
    B.push(b(0, 0, 2.14, 2.14, 0.3, BLUE, 6, 2.2, 0.5, 1));
    B.push(b(0, 0, 2.14, 2.14, 0.3, RED, 6, 3.0, 0.5, 1));
    B.push(b(0, 0, 1.2, 1.2, 0.5, '#fff3b0', 6, 3.7, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 3.1, sz * 3.1, 1.4, 1.4, 1.2, '#c9d4e2', 0, 0.8, 0.6));
        B.push(b(sx * 3.1, sz * 3.1, 1.48, 1.48, 0.12, (sx < 0 ? BLUE : RED), 6, 2.0, 0.5, 1));
      });
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var tc = sx < 0 ? BLUE : RED;
        B.push(b(sx * 10.6, sz * 7.6, 4.6, 0.9, 1.2, '#eef3f9', 0, 0, 0.6));
        B.push(b(sx * 10.6, sz * 7.6, 4.66, 0.96, 0.12, tc, 6, 1.2, 0.5, 1));
        B.push(b(sx * 7.2, sz * 13.0, 3.4, 0.9, 1.15, '#eef3f9', 0, 0, 0.6));
        B.push(b(sx * 7.2, sz * 13.0, 3.46, 0.96, 0.12, YEL, 6, 1.15, 0.5, 1));
        B.push(b(sx * 14.6, sz * 12.4, 1.0, 3.0, 1.15, '#e6edf5', 0, 0, 0.6));
        B.push(b(sx * 14.6, sz * 12.4, 1.06, 3.06, 0.12, tc, 6, 1.15, 0.5, 1));
      });
    });
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      B.push(b(sx * 21.0, sz * 18.4, 0.6, 0.6, 6.0, '#c9d5e1', 1, 0, 0.6));
      B.push(b(sx * 21.0, sz * 18.4, 1.4, 1.4, 0.5, '#fff6d8', 6, 6.0, 0.5, 1));
    }); });
    var pads = [
      { x: -11.4, z: -11.0, r: 1.25, power: 15.8, color: BLUE },
      { x: -11.4, z: 11.0, r: 1.25, power: 15.8, color: YEL },
      { x: 11.4, z: -11.0, r: 1.25, power: 15.8, color: BLUE },
      { x: 11.4, z: 11.0, r: 1.25, power: 15.8, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#5b6b80', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'stadium', name: '스타디움', sub: 'STADIUM', tag: '잔디 구장 · 골대',
      desc: '초록 잔디와 하얀 크로스 라인이 반짝이는 주경기장. 중앙 포디움과 양쪽 골대 아치, 햇살 가득한 계단식 관중석.',
      size: size, half: half, height: 4.8, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#2f8ff5', horizon: '#e0f4ff', stars: 0, clouds: 1.0, sun: [0.5, 0.85], sunCol: '#fff8e2', sunPow: 1.4 },
      fog: { color: '#e0f4ff', density: 0.0024 }, light: [0.42, 0.9, 0.2],
      mini: { floor: '#3ecf6e', wall: '#ffffff', pad: '#ffd23f', accent: '#2f8bff' }
    };
  }

  /* ============================== LIBRARY (도서관) ============================== */
  function buildLibrary() {
    var B = [];
    var size = 46, half = 23;
    var WOOD = '#d6a469', OAK = '#c98b4d', OAK_D = '#9d6a38', CREAM = '#f6ead2', BLUE = '#2f8bff', RED = '#ff4655', CYAN = '#35d6e8', GOLD = '#ffc93c';
    var B1 = '#ff5a5f', B2 = '#3f9bff', B3 = '#ffd23f', B4 = '#3ecf6e';
    B.push(b(0, 0, size, size, 0.2, WOOD, 2, -0.2, 0.3));
    B.push(b(0, 0, 15, 15, 0.03, '#3e8f7a', 12, 0, 0.4));
    B.push(b(0, 0, 15.4, 0.3, 0.04, GOLD, 6, 0.01, 0.5, 1));
    B.push(b(0, 0, 0.3, 15.4, 0.04, GOLD, 6, 0.01, 0.5, 1));
    B.push(b(0, -half, size + 2, 1.2, 6.0, OAK, 2, 0, 0.45));
    B.push(b(0, half, size + 2, 1.2, 6.0, OAK, 2, 0, 0.45));
    B.push(b(-half, 0, 1.2, size + 2, 6.0, OAK, 2, 0, 0.45));
    B.push(b(half, 0, 1.2, size + 2, 6.0, OAK, 2, 0, 0.45));
    B.push(b(0, -half, size + 2, 1.3, 0.4, OAK_D, 2, 6.0, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, OAK_D, 2, 6.0, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, OAK_D, 2, 6.0, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, OAK_D, 2, 6.0, 0.5));
    B.push(b(0, -22.32, 38, 0.08, 0.6, CREAM, 1, 0.8, 0.5));
    B.push(b(0, 22.32, 38, 0.08, 0.6, CREAM, 1, 0.8, 0.5));
    B.push(b(-22.32, 0, 0.08, 38, 0.6, CREAM, 1, 0.8, 0.5));
    B.push(b(22.32, 0, 0.08, 38, 0.6, CREAM, 1, 0.8, 0.5));
    B.push(b(0, -22.32, 38, 0.1, 0.24, CYAN, 6, 4.3, 0.5, 1));
    B.push(b(0, 22.32, 38, 0.1, 0.24, CYAN, 6, 4.3, 0.5, 1));
    B.push(b(-22.32, 0, 0.1, 38, 0.24, GOLD, 6, 4.3, 0.5, 1));
    B.push(b(22.32, 0, 0.1, 38, 0.24, GOLD, 6, 4.3, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 2, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, OAK_D, 2, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    [-12, 0, 12].forEach(function (z) {
      B.push(b(0, z, 46, 0.8, 0.35, OAK_D, 2, 5.6, 0.5));
      B.push(b(0, z, 16, 0.5, 0.12, '#fff8dc', 6, 5.52, 0.5, 1));
    });
    B.push(b(-10, 0, 0.8, 46, 0.35, OAK_D, 2, 5.8, 0.5));
    B.push(b(10, 0, 0.8, 46, 0.35, OAK_D, 2, 5.8, 0.5));
    B.push(b(0, 0, 10, 10, 0.85, '#c89760', 2, 0, 0.45));
    B.push(b(0, 0, 10, 10, 0.06, '#e2b77f', 7, 0.85, 0.32));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 5.55, 3.4, 1.1, 0.53, '#d9a870', 2, 0, 0.5));
      B.push(b(0, s * 6.25, 3.4, 0.5, 0.27, '#e2b77f', 2, 0, 0.5));
      B.push(b(s * 5.55, 0, 1.1, 3.4, 0.53, '#d9a870', 2, 0, 0.5));
      B.push(b(s * 6.25, 0, 0.5, 3.4, 0.27, '#e2b77f', 2, 0, 0.5));
    });
    B.push(b(-4.7, 0, 0.2, 4.2, 0.24, BLUE, 6, 0.85, 0.5, 1));
    B.push(b(4.7, 0, 0.2, 4.2, 0.24, RED, 6, 0.85, 0.5, 1));
    B.push(b(0, 0, 2.4, 2.4, 2.6, OAK_D, 2, 0.85, 0.5));
    B.push(b(0, 0, 2.56, 2.56, 0.28, CYAN, 6, 2.3, 0.5, 1));
    B.push(b(0, 0, 2.56, 2.56, 0.28, GOLD, 6, 3.15, 0.5, 1));
    B.push(b(0, 0, 1.5, 1.5, 0.5, '#fff8dc', 6, 3.45, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 3.5, sz * 3.5, 1.3, 1.3, 0.85, '#a87442', 2, 0.85, 0.6));
        B.push(b(sx * 3.5, sz * 3.5, 1.36, 1.36, 0.12, GOLD, 6, 1.7, 0.5, 1));
        B.push(b(sx * 3.5, sz * 3.5, 0.6, 0.6, 0.5, '#fff3b0', 6, 1.82, 0.5, 1));
      });
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var tc = sx < 0 ? BLUE : RED;
        // tall oak bookshelves with colourful book spines
        B.push(b(sx * 9.2, sz * 8.0, 5.2, 1.0, 2.8, OAK, 2, 0, 0.5));
        B.push(b(sx * 9.2, sz * 8.0, 5.26, 1.06, 0.16, OAK_D, 2, 2.8, 0.5));
        [B1, B2, B3].forEach(function (bc, i) {
          B.push(b(sx * 9.2 + (i - 1) * 1.5, sz * 8.0 - sz * 0.52, 1.2, 0.08, 0.9, bc, 4, 0.7, 0.7));
          B.push(b(sx * 9.2 + (i - 1) * 1.5, sz * 8.0 + sz * 0.52, 1.2, 0.08, 0.9, bc, 4, 1.8, 0.7));
        });
        B.push(b(sx * 12.8, sz * 4.4, 1.0, 4.8, 2.8, OAK, 2, 0, 0.5));
        B.push(b(sx * 12.8, sz * 4.4, 1.06, 4.86, 0.16, OAK_D, 2, 2.8, 0.5));
        [B4, B1, B2].forEach(function (bc, i) {
          B.push(b(sx * 12.8 - sx * 0.52, sz * 4.4 + (i - 1) * 1.5, 0.08, 1.2, 0.9, bc, 4, 0.7, 0.7));
          B.push(b(sx * 12.8 + sx * 0.52, sz * 4.4 + (i - 1) * 1.5, 0.08, 1.2, 0.9, bc, 4, 1.8, 0.7));
        });
        B.push(b(sx * 7.0, sz * 12.8, 3.0, 0.9, 1.15, OAK_D, 2, 0, 0.6));
        B.push(b(sx * 7.0, sz * 12.8, 3.06, 0.96, 0.12, GOLD, 6, 1.15, 0.5, 1));
        B.push(b(sx * 16.6, sz * 14.6, 2.8, 2.2, 2.6, OAK, 2, 0, 0.5));
        B.push(b(sx * 16.6, sz * 14.6, 2.86, 2.26, 0.14, tc, 6, 2.6, 0.5, 1));
        B.push(b(sx * 16.2, sz * 7.4, 1.4, 3.2, 2.6, OAK, 2, 0, 0.5));
        B.push(b(sx * 16.2, sz * 7.4, 1.46, 3.26, 0.12, tc, 6, 2.6, 0.5, 1));
        B.push(b(sx * 14.2, sz * 10.6, 2.6, 1.6, 0.95, '#a87442', 2, 0, 0.6));
        B.push(b(sx * 14.2, sz * 10.6, 2.66, 1.66, 0.1, '#e2b77f', 6, 0.95, 0.5, 1));
      });
    });
    var pads = [
      { x: -10.6, z: -11.6, r: 1.25, power: 15.8, color: CYAN },
      { x: -10.6, z: 11.6, r: 1.25, power: 15.8, color: CYAN },
      { x: 10.6, z: -11.6, r: 1.25, power: 15.8, color: GOLD },
      { x: 10.6, z: 11.6, r: 1.25, power: 15.8, color: GOLD }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#6b4e2e', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'library', name: '도서관', sub: 'LIBRARY', tag: '서가 · 중앙 아트리움',
      desc: '햇살이 천창으로 쏟아지는 나무 도서관. 높은 책장 미로와 중앙 독서 아트리움, 알록달록 책등 사이를 누빈다.',
      size: size, half: half, height: 6.0, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#4a9bf0', horizon: '#ffe9c4', stars: 0, clouds: 0.8, sun: [0.35, 0.8], sunCol: '#fff6dc', sunPow: 1.5 },
      fog: { color: '#f6e7c8', density: 0.0028 }, light: [0.42, 0.86, 0.26],
      mini: { floor: '#b97f47', wall: '#ffc93c', pad: '#35d6e8', accent: '#3ecf6e' }
    };
  }

  /* ============================== FACTORY (공장) ============================== */
  function buildFactory() {
    var B = [];
    var size = 46, half = 23;
    var YEL = '#ffc93c', STEEL = '#aeb9c6', STEEL_D = '#8793a3', BELT = '#4b5563', RED = '#ff5a4d', BLUE = '#3f8bff', CRATE = '#dd9b54', TILE = '#e6ebf0';
    B.push(b(0, 0, size, size, 0.2, '#e2e7ed', 7, -0.2, 0.3));
    B.push(b(0, 0, 42, 0.6, 0.03, YEL, 5, 0, 0.9));
    B.push(b(-11.4, 0, 0.6, 42, 0.03, YEL, 5, 0, 0.9));
    B.push(b(11.4, 0, 0.6, 42, 0.03, YEL, 5, 0, 0.9));
    B.push(b(-16, 0, 4.2, 12, 0.02, '#bcd4ea', 7, 0, 0.4));
    B.push(b(16, 0, 4.2, 12, 0.02, '#bcd4ea', 7, 0, 0.4));
    B.push(b(0, -half, size + 2, 1.2, 6.2, '#bcc7d3', 1, 0, 0.45));
    B.push(b(0, half, size + 2, 1.2, 6.2, '#bcc7d3', 1, 0, 0.45));
    B.push(b(-half, 0, 1.2, size + 2, 6.2, '#bcc7d3', 1, 0, 0.45));
    B.push(b(half, 0, 1.2, size + 2, 6.2, '#bcc7d3', 1, 0, 0.45));
    B.push(b(0, -half, size + 2, 1.3, 0.4, '#8793a3', 1, 6.2, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, '#8793a3', 1, 6.2, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, '#8793a3', 1, 6.2, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, '#8793a3', 1, 6.2, 0.5));
    B.push(b(0, -22.32, 38, 0.1, 0.3, YEL, 6, 4.2, 0.5, 1));
    B.push(b(0, 22.32, 38, 0.1, 0.3, YEL, 6, 4.2, 0.5, 1));
    B.push(b(-22.32, 0, 0.1, 38, 0.3, YEL, 6, 4.2, 0.5, 1));
    B.push(b(22.32, 0, 0.1, 38, 0.3, YEL, 6, 4.2, 0.5, 1));
    for (var pi = -2; pi <= 2; pi++) {
      B.push(b(pi * 8.4, -22.2, 0.5, 0.4, 6.0, pi % 2 ? RED : BLUE, 1, 0, 0.6));
      B.push(b(pi * 8.4, 22.2, 0.5, 0.4, 6.0, pi % 2 ? BLUE : RED, 1, 0, 0.6));
    }
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 7, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#9aa6b5', 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, YEL, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var px = sx * 14.6, pz = sz * 15.2;
        B.push(b(px, pz, 6.4, 4.4, 2.2, '#98a5b5', 1, 0, 0.5));
        B.push(b(px, pz, 6.4, 4.4, 0.08, '#d3dce6', 7, 2.2, 0.4));
        B.push(b(px, pz - sz * 2.2, 5.6, 0.1, 0.12, YEL, 6, 2.2, 0.5, 1));
        // yellow safety rail on the outer side
        B.push(b(px + sx * 3.0, pz, 0.3, 4.2, 0.9, YEL, 4, 2.2, 0.6));
        // stairs descending toward the centre
        B.push(b(px, sz * 11.8, 3.0, 1.2, 0.55, '#b6c1ce', 1, 0, 0.6));
        B.push(b(px, sz * 12.7, 3.0, 1.0, 1.1, '#b6c1ce', 1, 0, 0.6));
        B.push(b(px, sz * 13.4, 3.0, 0.8, 1.65, '#b6c1ce', 1, 0, 0.6));
        // cover on catwalk
        B.push(b(px - sx * 1.8, pz, 1.8, 0.8, 0.95, STEEL_D, 1, 2.2, 0.6));
        B.push(b(px - sx * 1.8, pz, 1.86, 0.86, 0.1, YEL, 6, 3.15, 0.5, 1));
      });
    });
    B.push(b(0, -12.4, 14, 1.8, 0.52, BELT, 10, 0, 0.6));
    B.push(b(0, 12.4, 14, 1.8, 0.52, BELT, 10, 0, 0.6));
    B.push(b(0, -11.44, 14, 0.14, 0.1, YEL, 6, 0.52, 0.5, 1));
    B.push(b(0, -13.36, 14, 0.14, 0.1, YEL, 6, 0.52, 0.5, 1));
    B.push(b(0, 11.44, 14, 0.14, 0.1, YEL, 6, 0.52, 0.5, 1));
    B.push(b(0, 13.36, 14, 0.14, 0.1, YEL, 6, 0.52, 0.5, 1));
    [3.5, -3.5].forEach(function (cx) {
      B.push(b(cx, -12.4, 1.0, 1.5, 0.9, CRATE, 2, 0.52, 0.8));
      B.push(b(cx, 12.4, 1.0, 1.5, 0.9, CRATE, 2, 0.52, 0.8));
    });
    B.push(b(0, 0, 8.2, 8.2, 0.6, '#c9d3de', 12, 0, 0.45));
    B.push(b(0, 0, 8.2, 8.2, 0.06, '#eef2f6', 7, 0.6, 0.32));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 4.7, 3.0, 1.1, 0.3, '#b6c1ce', 12, 0, 0.5));
      B.push(b(s * 4.7, 0, 1.1, 3.0, 0.3, '#b6c1ce', 12, 0, 0.5));
    });
    B.push(b(0, 0, 3.0, 3.0, 2.6, '#a7b3c1', 1, 0.6, 0.5));
    B.push(b(0, 0, 3.14, 3.14, 0.3, YEL, 6, 2.0, 0.5, 1));
    B.push(b(0, 0, 1.6, 1.6, 0.6, '#ffe9a8', 6, 3.2, 0.5, 1));
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      B.push(b(sx * 3.2, sz * 3.2, 1.2, 1.2, 1.1, STEEL_D, 1, 0.6, 0.6));
      B.push(b(sx * 3.2, sz * 3.2, 1.26, 1.26, 0.1, (sx < 0 ? BLUE : RED), 6, 1.7, 0.5, 1));
    }); });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 17.2, sz * 6.4, 1.5, 1.5, 1.5, CRATE, 2, 0, 0.8));
        B.push(b(sx * 17.2, sz * 6.4, 1.5, 1.5, 1.4, CRATE, 2, 1.5, 0.8));
        B.push(b(sx * 9.6, sz * 7.6, 3.2, 0.9, 1.15, STEEL, 1, 0, 0.6));
        B.push(b(sx * 9.6, sz * 7.6, 3.26, 0.96, 0.1, YEL, 6, 1.15, 0.5, 1));
      });
    });
    [8.6, -8.6].forEach(function (z) {
      B.push(b(0, z, 44, 0.5, 0.5, BLUE, 1, 4.8, 0.5));
      B.push(b(0, z, 40, 0.2, 0.12, '#bfe0ff', 6, 5.3, 0.5, 1));
    });
    B.push(b(-7.4, 0, 0.5, 44, 0.5, RED, 1, 5.1, 0.5));
    B.push(b(7.4, 0, 0.5, 44, 0.5, RED, 1, 5.1, 0.5));
    var pads = [
      { x: -10.2, z: -4.4, r: 1.25, power: 15.8, color: BLUE },
      { x: -10.2, z: 4.4, r: 1.25, power: 15.8, color: BLUE },
      { x: 10.2, z: -4.4, r: 1.25, power: 15.8, color: RED },
      { x: 10.2, z: 4.4, r: 1.25, power: 15.8, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#5b6b80', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'factory', name: '공장', sub: 'FACTORY', tag: '컨베이어 · 캣워크',
      desc: '노란 위험 줄무늬가 번쩍이는 밝은 공장. 컨베이어 벨트와 높은 캣워크, 거대한 프레스 기계 사이를 오간다.',
      size: size, half: half, height: 6.2, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#4a9cf0', horizon: '#ffe8bd', stars: 0, clouds: 0.7, sun: [0.6, 0.78], sunCol: '#fff6dc', sunPow: 1.4 },
      fog: { color: '#e6ecf2', density: 0.0028 }, light: [0.42, 0.88, 0.22],
      mini: { floor: '#cfd8e2', wall: '#ffc93c', pad: '#3f8bff', accent: '#ff5a4d' }
    };
  }

  /* ============================== TEMPLE (고대 신전) ============================== */
  function buildTemple() {
    var B = [];
    var size = 46, half = 23;
    var STONE = '#ded8c4', STONE_L = '#efe9d8', STONE_D = '#c2b99e', JADE = '#4ec9a0', MOSS = '#79d466', WATER = '#2fe0c8', GOLD = '#ffc93c', BLUE = '#2f8bff', RED = '#ff4655';
    B.push(b(0, 0, size, size, 0.2, STONE, 12, -0.2, 0.3));
    B.push(b(-11.4, 0, 4.6, 41, 0.03, '#9be0c9', 7, 0, 0.4));
    B.push(b(11.4, 0, 4.6, 41, 0.03, '#9be0c9', 7, 0, 0.4));
    B.push(b(0, -11.4, 41, 4.6, 0.03, '#9be0c9', 7, 0, 0.4));
    B.push(b(0, 11.4, 41, 4.6, 0.03, '#9be0c9', 7, 0, 0.4));
    B.push(b(0, -half, size + 2, 1.2, 5.6, STONE, 12, 0, 0.42));
    B.push(b(0, half, size + 2, 1.2, 5.6, STONE, 12, 0, 0.42));
    B.push(b(-half, 0, 1.2, size + 2, 5.6, STONE, 12, 0, 0.42));
    B.push(b(half, 0, 1.2, size + 2, 5.6, STONE, 12, 0, 0.42));
    for (var mi = -5; mi <= 5; mi++) {
      var mp = mi * 3.8;
      B.push(b(mp, -half, 1.9, 1.3, 0.55, STONE_D, 12, 5.6, 0.55));
      B.push(b(mp + 1.9, half, 1.9, 1.3, 0.55, STONE_D, 12, 5.6, 0.55));
      if (mi % 2 === 0) B.push(b(-half, mp, 1.3, 1.9, 0.55, STONE_D, 12, 5.6, 0.55));
      if (mi % 2 !== 0) B.push(b(half, mp, 1.3, 1.9, 0.55, STONE_D, 12, 5.6, 0.55));
    }
    B.push(b(0, -22.32, 40, 0.08, 0.22, JADE, 6, 4.1, 0.5, 1));
    B.push(b(0, 22.32, 40, 0.08, 0.22, JADE, 6, 4.1, 0.5, 1));
    B.push(b(-22.32, 0, 0.08, 40, 0.22, GOLD, 6, 4.1, 0.5, 1));
    B.push(b(22.32, 0, 0.08, 40, 0.22, GOLD, 6, 4.1, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0d8' : '#f6d6d0';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 12, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, STONE_D, 12, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    B.push(b(0, 0, 13, 13, 0.72, STONE_L, 12, 0, 0.45));
    B.push(b(0, 0, 13, 13, 0.05, '#f6f0e0', 7, 0.72, 0.35));
    B.push(b(0, 0, 8.6, 8.6, 0.72, STONE, 12, 0.72, 0.45));
    B.push(b(0, 0, 8.6, 8.6, 0.05, '#e9e2cc', 7, 1.44, 0.35));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 7.35, 3.4, 0.9, 0.36, STONE, 12, 0, 0.5));
      B.push(b(0, s * 6.75, 3.4, 0.8, 0.72, STONE, 12, 0, 0.5));
      B.push(b(s * 7.35, 0, 0.9, 3.4, 0.36, STONE, 12, 0, 0.5));
      B.push(b(s * 6.75, 0, 0.8, 3.4, 0.72, STONE, 12, 0, 0.5));
      B.push(b(0, s * 4.95, 3.0, 1.1, 0.36, STONE, 12, 0.72, 0.5));
      B.push(b(s * 4.95, 0, 1.1, 3.0, 0.36, STONE, 12, 0.72, 0.5));
    });
    B.push(b(0, 0, 4.2, 4.2, 0.7, STONE_L, 12, 1.44, 0.5));
    B.push(b(0, 0, 4.34, 4.34, 0.16, JADE, 6, 2.14, 0.5, 1));
    B.push(b(0, 0, 1.6, 1.6, 1.5, GOLD, 4, 2.14, 0.6));
    B.push(b(0, 0, 0.7, 0.7, 0.6, '#fff3b0', 6, 3.64, 0.5, 1));
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      B.push(b(sx * 3.4, sz * 3.4, 0.8, 0.8, 1.6, STONE, 12, 1.44, 0.55));
      B.push(b(sx * 3.4, sz * 3.4, 0.9, 0.9, 0.2, GOLD, 6, 3.04, 0.5, 1));
    }); });
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 8.6, sz * 8.6, 1.2, 1.2, 4.4, STONE, 12, 0, 0.5));
        B.push(b(sx * 8.6, sz * 8.6, 1.3, 1.3, 0.3, JADE, 6, 2.4, 0.5, 1));
        B.push(b(sx * 8.6, sz * 8.6, 1.3, 1.3, 0.25, JADE, 6, 3.8, 0.5, 1));
        B.push(b(sx * 8.6, sz * 8.6, 1.4, 1.4, 0.3, MOSS, 11, 4.4, 0.6));
        B.push(b(sx * 14.4, sz * 6.4, 1.1, 1.1, 4.0, STONE, 12, 0, 0.5));
        B.push(b(sx * 14.4, sz * 6.4, 1.2, 1.2, 0.24, GOLD, 6, 2.6, 0.5, 1));
        B.push(b(sx * 14.4, sz * 6.4, 1.3, 1.3, 0.26, MOSS, 11, 4.0, 0.6));
        B.push(b(sx * 9.4, sz * 12.6, 3.6, 0.9, 1.2, STONE_L, 12, 0, 0.6));
        B.push(b(sx * 9.4, sz * 12.6, 3.66, 0.96, 0.12, JADE, 6, 1.2, 0.5, 1));
        B.push(b(sx * 13.2, sz * 9.0, 0.9, 3.2, 1.2, STONE_L, 12, 0, 0.6));
        B.push(b(sx * 13.2, sz * 9.0, 0.96, 3.26, 0.12, GOLD, 6, 1.2, 0.5, 1));
        B.push(b(sx * 15.8, sz * 15.4, 5.2, 4.6, 1.15, STONE_L, 12, 0, 0.5));
        B.push(b(sx * 15.8, sz * 13.14, 5.2, 0.12, 0.1, JADE, 6, 1.15, 0.5, 1));
        B.push(b(sx * 15.8, sz * 12.55, 3.4, 1.3, 0.84, STONE, 12, 0, 0.6));
        B.push(b(sx * 15.8, sz * 11.25, 3.4, 1.3, 0.42, STONE, 12, 0, 0.6));
        B.push(b(sx * 17.0, sz * 16.5, 1.4, 1.4, 0.95, STONE, 12, 1.15, 0.6));
        B.push(b(sx * 17.0, sz * 16.5, 1.46, 1.46, 0.1, MOSS, 11, 2.1, 0.6));
      });
    });
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 15.0, 0, 3.6, 7.2, 0.18, STONE_L, 12, 0, 0.5));
      B.push(b(sx * 15.0, 0, 2.8, 6.4, 0.06, WATER, 6, 0.18, 0.5, 1));
      B.push(b(sx * 15.0, 0, 0.24, 6.4, 0.05, '#c9fff5', 6, 0.24, 0.5, 1));
    });
    var pads = [
      { x: -10.4, z: -10.4, r: 1.25, power: 15.8, color: JADE },
      { x: -10.4, z: 10.4, r: 1.25, power: 15.8, color: GOLD },
      { x: 10.4, z: -10.4, r: 1.25, power: 15.8, color: GOLD },
      { x: 10.4, z: 10.4, r: 1.25, power: 15.8, color: JADE }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#6b6650', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'temple', name: '고대 신전', sub: 'TEMPLE', tag: '계단 피라미드 · 연못',
      desc: '비취빛 정원 한가운데 우뚝 선 계단식 신전 피라미드. 이끼 낀 기둥과 반짝이는 청록 연못, 모퉁이 유적 고지가 시야를 가른다.',
      size: size, half: half, height: 5.6, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#3aa0f2', horizon: '#d9f6e9', stars: 0, clouds: 0.9, sun: [0.5, 0.84], sunCol: '#fff8e0', sunPow: 1.5 },
      fog: { color: '#dcf4ea', density: 0.0026 }, light: [0.42, 0.88, 0.22],
      mini: { floor: '#bfe3d2', wall: '#ffc93c', pad: '#2fe0c8', accent: '#4ec9a0' }
    };
  }

  /* ============================== ARCADE (오락실) ============================== */
  function buildArcade() {
    var B = [];
    var size = 46, half = 23;
    var PINK = '#ff4fd8', CYAN = '#35e6ff', YEL = '#ffe042', PURP = '#9d6bff', ORANGE = '#ff8a3d', BLUE = '#2f8bff', RED = '#ff4655';
    B.push(b(0, 0, size, size, 0.2, '#e8dcff', 7, -0.2, 0.3));
    B.push(b(5.75, 5.75, 11.5, 11.5, 0.03, '#c9f1ff', 7, 0, 0.4));
    B.push(b(-5.75, -5.75, 11.5, 11.5, 0.03, '#c9f1ff', 7, 0, 0.4));
    B.push(b(5.75, -5.75, 11.5, 11.5, 0.03, '#ffe9a8', 7, 0, 0.4));
    B.push(b(-5.75, 5.75, 11.5, 11.5, 0.03, '#ffe9a8', 7, 0, 0.4));
    B.push(b(-11.4, 0, 0.4, 41, 0.04, PINK, 6, 0.01, 0.5, 1));
    B.push(b(11.4, 0, 0.4, 41, 0.04, CYAN, 6, 0.01, 0.5, 1));
    B.push(b(0, -11.4, 41, 0.4, 0.04, CYAN, 6, 0.01, 0.5, 1));
    B.push(b(0, 11.4, 41, 0.4, 0.04, PINK, 6, 0.01, 0.5, 1));
    B.push(b(0, -half, size + 2, 1.2, 5.8, '#f6e9ff', 1, 0, 0.5));
    B.push(b(0, half, size + 2, 1.2, 5.8, '#e3f4ff', 1, 0, 0.5));
    B.push(b(-half, 0, 1.2, size + 2, 5.8, '#ffe4f4', 1, 0, 0.5));
    B.push(b(half, 0, 1.2, size + 2, 5.8, '#fff3cf', 1, 0, 0.5));
    B.push(b(0, -half, size + 2, 1.3, 0.4, '#d9b8ff', 1, 5.8, 0.5));
    B.push(b(0, half, size + 2, 1.3, 0.4, '#a8e6ff', 1, 5.8, 0.5));
    B.push(b(-half, 0, 1.3, size + 2, 0.4, '#ffb8e6', 1, 5.8, 0.5));
    B.push(b(half, 0, 1.3, size + 2, 0.4, '#ffe08a', 1, 5.8, 0.5));
    var NEON = [PINK, CYAN, YEL, PURP, ORANGE];
    for (var ni = -4; ni <= 4; ni++) {
      var np = ni * 4.4;
      if (Math.abs(np) < 7) continue;
      var ncol = NEON[(ni + 9) % NEON.length];
      B.push(b(np, -22.32, 3.0, 0.1, 0.4, ncol, 6, 4.2, 0.5, 1));
      B.push(b(np, 22.32, 3.0, 0.1, 0.4, NEON[(ni + 11) % NEON.length], 6, 4.2, 0.5, 1));
      B.push(b(-22.32, np, 0.1, 3.0, 0.4, NEON[(ni + 10) % NEON.length], 6, 4.2, 0.5, 1));
      B.push(b(22.32, np, 0.1, 3.0, 0.4, NEON[(ni + 12) % NEON.length], 6, 4.2, 0.5, 1));
      B.push(b(np, -22.32, 2.0, 0.1, 0.22, NEON[(ni + 13) % NEON.length], 6, 2.2, 0.5, 1));
      B.push(b(np, 22.32, 2.0, 0.1, 0.22, NEON[(ni + 14) % NEON.length], 6, 2.2, 0.5, 1));
      B.push(b(-22.32, np, 0.1, 2.0, 0.22, NEON[(ni + 15) % NEON.length], 6, 2.2, 0.5, 1));
      B.push(b(22.32, np, 0.1, 2.0, 0.22, NEON[(ni + 16) % NEON.length], 6, 2.2, 0.5, 1));
    }
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 18.8, 0, 6.0, 11.6, 0.10, pc, 7, 0, 0.5));
      B.push(b(sx * 18.8, 5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 18.8, -5.62, 6.0, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.62, 0, 0.3, 11.6, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 21.3, 0, 0.55, 10.2, 2.8, '#e9d6ff', 1, 0, 0.55));
      B.push(b(sx * 21.56, 0, 0.14, 8.6, 0.26, tc, 6, 2.2, 0.5, 1));
      B.push(b(sx * 20.85, 0, 0.45, 0.45, 1.1, tc, 4, 0, 0.8));
    });
    B.push(b(0, 0, 9.0, 9.0, 0.6, '#ffd9f4', 7, 0, 0.45));
    B.push(b(0, 0, 9.0, 9.0, 0.06, '#fff0fb', 7, 0.6, 0.32));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 4.8, 3.4, 1.0, 0.3, '#ffd9f4', 7, 0, 0.5));
      B.push(b(s * 4.8, 0, 1.0, 3.4, 0.3, '#ffd9f4', 7, 0, 0.5));
    });
    B.push(b(-4.34, 0, 0.2, 4.2, 0.22, PINK, 6, 0.6, 0.5, 1));
    B.push(b(4.34, 0, 0.2, 4.2, 0.22, CYAN, 6, 0.6, 0.5, 1));
    B.push(b(0, 0, 2.2, 2.2, 2.6, PURP, 4, 0.6, 0.5));
    B.push(b(0, 0, 2.34, 2.34, 0.3, CYAN, 6, 2.2, 0.5, 1));
    B.push(b(0, 0, 2.34, 2.34, 0.3, PINK, 6, 3.0, 0.5, 1));
    B.push(b(0, 0, 1.4, 1.4, 0.5, YEL, 6, 3.3, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 3.0, sz * 3.0, 1.2, 1.2, 1.1, (sx < 0 ? (sz < 0 ? YEL : CYAN) : (sz < 0 ? PINK : ORANGE)), 4, 0.6, 0.6));
        B.push(b(sx * 3.0, sz * 3.0, 1.26, 1.26, 0.1, '#ffffff', 6, 1.7, 0.5, 1));
      });
    });
    function cabinet(cx, cz, col, sz) {
      B.push(b(cx, cz, 1.8, 1.4, 2.2, col, 4, 0, 0.55));
      B.push(b(cx, cz, 1.9, 1.5, 0.18, '#ffffff', 6, 2.2, 0.5));
      B.push(b(cx, cz - sz * 0.72, 1.1, 0.08, 0.7, '#ffffff', 6, 1.3, 0.5, 1));
      B.push(b(cx, cz - sz * 0.72, 1.2, 0.08, 0.2, PINK, 6, 2.0, 0.5, 1));
    }
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var cols = [PINK, CYAN, YEL, PURP, ORANGE];
        var ci = (sx < 0 ? 0 : 2) + (sz < 0 ? 1 : 0);
        cabinet(sx * 9.0, sz * 6.2, cols[ci % 5], sz);
        cabinet(sx * 13.4, sz * 6.2, cols[(ci + 2) % 5], sz);
        cabinet(sx * 9.0, sz * 12.8, cols[(ci + 3) % 5], sz);
        cabinet(sx * 13.4, sz * 12.8, cols[(ci + 1) % 5], sz);
        B.push(b(sx * 16.6, sz * 16.6, 3.0, 2.2, 1.4, ORANGE, 4, 0, 0.55));
        B.push(b(sx * 16.6, sz * 16.6, 3.1, 2.3, 0.16, YEL, 6, 1.4, 0.5, 1));
        B.push(b(sx * 16.0, sz * 3.6, 1.6, 2.8, 1.2, PURP, 4, 0, 0.55));
        B.push(b(sx * 16.0, sz * 3.6, 1.66, 2.86, 0.12, CYAN, 6, 1.2, 0.5, 1));
      });
    });
    [-1, 1].forEach(function (s) {
      B.push(b(s * 2.4, -7.4, 0.45, 0.45, 2.6, PINK, 4, 0, 0.6));
      B.push(b(s * 2.4, 7.4, 0.45, 0.45, 2.6, CYAN, 4, 0, 0.6));
      B.push(b(0, s * 7.4, 5.2, 0.45, 0.45, YEL, 6, 2.6, 0.5, 1));
    });
    [-10, 10].forEach(function (z) {
      B.push(b(0, z, 46, 0.8, 0.3, '#d9c2ff', 1, 5.5, 0.5));
      B.push(b(0, z, 12, 0.4, 0.12, '#fff0ff', 6, 5.44, 0.5, 1));
    });
    var pads = [
      { x: -11.2, z: -9.2, r: 1.25, power: 15.8, color: PINK },
      { x: -11.2, z: 9.2, r: 1.25, power: 15.8, color: CYAN },
      { x: 11.2, z: -9.2, r: 1.25, power: 15.8, color: YEL },
      { x: 11.2, z: 9.2, r: 1.25, power: 15.8, color: PURP }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#6b5b8a', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.2, z: 0, yaw: Math.PI / 2 }, { x: -19.2, z: -2.8, yaw: Math.PI / 2 }, { x: -19.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.2, z: 0, yaw: -Math.PI / 2 }, { x: 19.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'arcade', name: '오락실', sub: 'ARCADE', tag: '네온 홀 · 상품 무대',
      desc: '파스텔 네온으로 반짝이는 오락실 홀. 알록달록한 게임기 미로와 중앙 상품 무대, 경품 타워 사이를 누빈다.',
      size: size, half: half, height: 5.8, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#8a6bff', horizon: '#ffd1f4', stars: 0, clouds: 0.5, sun: [0.5, 0.6], sunCol: '#ffe6ff', sunPow: 1.5 },
      fog: { color: '#efe0ff', density: 0.0025 }, light: [0.42, 0.88, 0.26],
      mini: { floor: '#e8dcff', wall: '#ff4fd8', pad: '#35e6ff', accent: '#ffe042' }
    };
  }

  /* ============================== CANYON (v5.0) ============================== */
  function buildCanyon() {
    var B = [];
    var size = 46, half = 23;
    var ROCK = '#c98a4e', ROCK_L = '#e2b477', ROCK_D = '#9c6536', SAND = '#efd09a', SAND_L = '#f8e4bd';
    var BLUE = '#2f8bff', RED = '#ff4655';
    B.push(b(0, 0, size, size, 0.2, SAND, 2, -0.2, 0.3));
    B.push(b(0, -half, size + 2, 1.2, 6.2, ROCK, 2, 0, 0.45));
    B.push(b(0, half, size + 2, 1.2, 6.2, ROCK, 2, 0, 0.45));
    B.push(b(-half, 0, 1.2, size + 2, 6.2, ROCK, 2, 0, 0.45));
    B.push(b(half, 0, 1.2, size + 2, 6.2, ROCK, 2, 0, 0.45));
    // sandstone strata bands on the four cliffs
    [1.1, 2.4, 3.7, 4.9].forEach(function (sy, si) {
      var col = si % 2 ? ROCK_L : ROCK_D;
      B.push(b(0, -22.34, size, 0.1, 0.26, col, 2, sy, 0.5));
      B.push(b(0, 22.34, size, 0.1, 0.26, col, 2, sy, 0.5));
      B.push(b(-22.34, 0, 0.1, size, 0.26, col, 2, sy, 0.5));
      B.push(b(22.34, 0, 0.1, size, 0.26, col, 2, sy, 0.5));
    });
    // glowing team lines along the cliffs
    B.push(b(-22.3, 0, 0.2, 34, 0.3, BLUE, 6, 4.5, 0.5, 1));
    B.push(b(22.3, 0, 0.2, 34, 0.3, RED, 6, 4.5, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      var pc = sx < 0 ? '#c6e0f8' : '#ffd3d8';
      B.push(b(sx * 19.0, 0, 5.4, 11.6, 0.10, pc, 2, 0, 0.5));
      B.push(b(sx * 19.0, 5.62, 5.4, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
      B.push(b(sx * 19.0, -5.62, 5.4, 0.3, 0.14, tc, 6, 0.06, 0.5, 1));
    });
    // central mesa (1.2m high ground) with four stepped ramps
    B.push(b(0, 0, 10.0, 10.0, 1.2, ROCK, 2, 0, 0.45));
    B.push(b(0, 0, 10.1, 10.1, 0.06, SAND_L, 7, 1.2, 0.4));
    B.push(b(0, 0, 2.0, 2.0, 1.1, ROCK_D, 2, 1.2, 0.6));
    B.push(b(0, 0, 2.2, 2.2, 0.16, '#ffe27a', 6, 2.3, 0.5, 1));
    B.push(b(0, 0, 2.2, 2.2, 0.16, '#7fe6ff', 6, 2.75, 0.5, 1));
    [-1, 1].forEach(function (sx) {
      // ramps on the x sides (three 0.3m steps up to the 1.2m mesa)
      for (var k = 0; k < 3; k++) {
        B.push(b(sx * (5.0 + 0.55 + k * 1.1), 0, 1.1, 4.2, 0.9 - 0.3 * k, k % 2 ? ROCK_L : ROCK, 2, 0, 0.5));
      }
      // ramps on the z sides
      for (var k2 = 0; k2 < 3; k2++) {
        B.push(b(0, sx * (5.0 + 0.55 + k2 * 1.1), 4.2, 1.1, 0.9 - 0.3 * k2, k2 % 2 ? ROCK_L : ROCK, 2, 0, 0.5));
      }
    });
    // side rock mesas (1.4m) with a single stepping stone
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var mx = sx * 13.6, mz = sz * 11.8;
        B.push(b(mx, mz, 5.2, 4.6, 1.4, ROCK, 2, 0, 0.45));
        B.push(b(mx, mz, 5.3, 4.7, 0.06, SAND_L, 7, 1.4, 0.4));
        B.push(b(mx - sx * 1.4, mz, 1.6, 1.6, 2.4, ROCK_D, 2, 1.4, 0.6));
        B.push(b(mx - sx * 1.4, mz, 1.7, 1.7, 0.14, sz < 0 ? '#7fe6ff' : '#ffe27a', 6, 3.8, 0.5, 1));
        // stepping stone toward the center
        B.push(b(mx - sx * 3.35, mz - sz * 0.6, 1.5, 2.2, 0.7, ROCK_L, 2, 0, 0.5));
      });
    });
    // natural rock spires & boulders for sightline cover
    [[-11.5, 4.6, 1.5, 4.2], [11.5, -4.6, 1.5, 4.2], [-16.8, -8.6, 1.3, 3.6], [16.8, 8.6, 1.3, 3.6], [-16.8, 8.6, 1.3, 3.6], [16.8, -8.6, 1.3, 3.6]].forEach(function (s) {
      B.push(b(s[0], s[1], s[2], s[2], s[3], ROCK_D, 2, 0, 0.55));
      B.push(b(s[0], s[1], s[2] * 0.7, s[2] * 0.7, 0.3, ROCK_L, 2, s[3], 0.6));
    });
    B.push(b(-6.4, -6.4, 2.2, 2.2, 1.1, ROCK_L, 2, 0, 0.55));
    B.push(b(6.4, 6.4, 2.2, 2.2, 1.1, ROCK_L, 2, 0, 0.55));
    B.push(b(-6.4, 6.4, 2.2, 2.2, 1.1, ROCK_L, 2, 0, 0.55));
    B.push(b(6.4, -6.4, 2.2, 2.2, 1.1, ROCK_L, 2, 0, 0.55));
    // low sandstone cover walls along the z axis
    [-9.0, 9.0].forEach(function (z) {
      B.push(b(-2.6, z, 4.2, 0.8, 1.05, ROCK, 2, 0, 0.5));
      B.push(b(2.6, z, 4.2, 0.8, 1.05, ROCK, 2, 0, 0.5));
      B.push(b(0, z, 4.2, 0.8, 0.08, SAND_L, 7, 1.05, 0.4));
    });
    var pads = [
      { x: -7.8, z: -13.0, r: 1.25, power: 15.8, color: '#35e6ff' },
      { x: -7.8, z: 13.0, r: 1.25, power: 15.8, color: '#ffb347' },
      { x: 7.8, z: -13.0, r: 1.25, power: 15.8, color: '#ffb347' },
      { x: 7.8, z: 13.0, r: 1.25, power: 15.8, color: '#35e6ff' }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#7a4a22', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.6, z: 0, yaw: Math.PI / 2 }, { x: -19.6, z: -2.8, yaw: Math.PI / 2 }, { x: -19.6, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.6, z: 0, yaw: -Math.PI / 2 }, { x: 19.6, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.6, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'canyon', name: '협곡', sub: 'CANYON', tag: '메사 고지 · 장거리 사선',
      desc: '붉은 사암 절벽 사이로 중앙 메사와 계단식 협곡 고지가 솟은 사막 협곡. 고저차를 이용한 장거리 사선 싸움에 강하다.',
      size: size, half: half, height: 6.2, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#3f9cf2', horizon: '#ffe6bf', stars: 0, clouds: 0.35, sun: [0.55, 0.72], sunCol: '#fff0cf', sunPow: 1.8 },
      fog: { color: '#f6dfbc', density: 0.0026 }, light: [0.44, 0.88, 0.24],
      mini: { floor: '#efd09a', wall: '#c98a4e', pad: '#35e6ff', accent: '#ff8a3d' }
    };
  }

  /* ============================== MALL (v5.0) ============================== */
  function buildMall() {
    var B = [];
    var size = 46, half = 23;
    var CREAM = '#f6e9dc', PINK = '#ffb3c8', TEAL = '#59d8e6', BLUE = '#2f8bff', RED = '#ff4655';
    var GLASS = '#bfe6ff', STEEL = '#c7d3e0';
    B.push(b(0, 0, size, size, 0.2, '#f2efe9', 7, -0.2, 0.3));
    // glossy atrium tiles
    B.push(b(0, 0, 16, 30, 0.03, '#ffe1ec', 7, 0, 0.4));
    B.push(b(-12, 0, 8, 30, 0.03, '#d7f2ff', 7, 0, 0.4));
    B.push(b(12, 0, 8, 30, 0.03, '#fff0c9', 7, 0, 0.4));
    // walls: cream concrete + glass storefront strips
    B.push(b(0, -half, size + 2, 1.2, 6.4, CREAM, 1, 0, 0.5));
    B.push(b(0, half, size + 2, 1.2, 6.4, CREAM, 1, 0, 0.5));
    B.push(b(-half, 0, 1.2, size + 2, 6.4, CREAM, 1, 0, 0.5));
    B.push(b(half, 0, 1.2, size + 2, 6.4, CREAM, 1, 0, 0.5));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 22.32, 36, 0.1, 2.2, GLASS, 6, 1.2, 0.5, 1));
      B.push(b(s * 22.32, 0, 0.1, 36, 2.2, GLASS, 6, 1.2, 0.5, 1));
      B.push(b(0, s * 22.3, 40, 0.16, 0.4, s < 0 ? TEAL : PINK, 6, 4.4, 0.5, 1));
      B.push(b(s * 22.3, 0, 0.16, 40, 0.4, s < 0 ? PINK : TEAL, 6, 4.4, 0.5, 1));
    });
    // ---- second-floor balcony ring (top at y = 2.6) ----
    var BAL_Y = 2.3, BAL_H = 0.3, BAL_TOP = BAL_Y + BAL_H;
    [-1, 1].forEach(function (sz) {
      B.push(b(0, sz * 16.6, 40.4, 5.0, BAL_H, PINK, 7, BAL_Y, 0.45));
      B.push(b(0, sz * 16.6, 40.4, 5.02, 0.04, '#fff3f8', 7, BAL_TOP, 0.4));
    });
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 17.6, 0, 5.0, 28.2, BAL_H, TEAL, 7, BAL_Y, 0.45));
      B.push(b(sx * 17.6, 0, 5.02, 28.2, 0.04, '#f0fcff', 7, BAL_TOP, 0.4));
    });
    // support columns under the balcony
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 15.3, sz * 15.2, 1.1, 1.1, BAL_Y, STEEL, 1, 0, 0.5));
        B.push(b(sx * 19.8, sz * 15.2, 1.1, 1.1, BAL_Y, STEEL, 1, 0, 0.5));
        B.push(b(sx * 15.3, sz * 8.4, 1.1, 1.1, BAL_Y, STEEL, 1, 0, 0.5));
        B.push(b(sx * 15.3, sz * 1.6, 1.1, 1.1, BAL_Y, STEEL, 1, 0, 0.5));
      });
    });
    // balcony railings (inner edge) with a gap where each escalator lands
    [-1, 1].forEach(function (sz) {
      var zr = sz * 14.14;
      B.push(b(-15.4, zr, 8.6, 0.2, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
      B.push(b(15.4, zr, 8.6, 0.2, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
      B.push(b(0, zr, 10.4, 0.2, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
      B.push(b(-15.4, zr, 8.7, 0.22, 0.12, sz < 0 ? TEAL : PINK, 6, BAL_TOP + 0.95, 0.5, 1));
      B.push(b(15.4, zr, 8.7, 0.22, 0.12, sz < 0 ? PINK : TEAL, 6, BAL_TOP + 0.95, 0.5, 1));
    });
    [-1, 1].forEach(function (sx) {
      var xr = sx * 15.14;
      B.push(b(xr, -11.2, 0.2, 5.6, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
      B.push(b(xr, 11.2, 0.2, 5.6, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
      B.push(b(xr, -5.6, 0.2, 5.6, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
      B.push(b(xr, 5.6, 0.2, 5.6, 0.95, '#ffffff', 1, BAL_TOP, 0.5));
    });
    // escalators: stepped ramps up to the north/south balconies at x = ±9.5
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        for (var i = 0; i < 9; i++) {
          var sh = 0.29 * (i + 1);
          var ez = sz * (9.6 + i * 0.62);
          B.push(b(sx * 9.5, ez, 2.1, 0.64, sh, i % 2 ? '#d7dee8' : '#e9eef4', 1, 0, 0.5));
          B.push(b(sx * 9.5, ez, 2.12, 0.2, 0.05, TEAL, 6, sh - 0.05, 0.5, 1));
        }
        B.push(b(sx * 9.5, sz * 14.55, 2.1, 0.7, BAL_TOP, '#e9eef4', 1, 0, 0.5));
      });
    });
    // ---- central atrium: fountain, benches, planters ----
    B.push(b(0, 0, 5.0, 5.0, 0.75, '#b9d8ee', 12, 0, 0.5));
    B.push(b(0, 0, 4.2, 4.2, 0.06, '#6fd6ff', 6, 0.75, 0.5, 1));
    B.push(b(0, 0, 1.3, 1.3, 2.1, '#dfeaf5', 1, 0, 0.5));
    B.push(b(0, 0, 1.5, 1.5, 0.24, TEAL, 6, 2.1, 0.5, 1));
    B.push(b(0, 0, 0.8, 0.8, 0.4, '#ffffff', 6, 2.34, 0.5, 1));
    [-1, 1].forEach(function (s) {
      B.push(b(s * 5.4, 0, 1.0, 3.4, 0.62, PINK, 1, 0, 0.6));
      B.push(b(0, s * 5.4, 3.4, 1.0, 0.62, PINK, 1, 0, 0.6));
      B.push(b(s * 6.4, s * 6.4, 1.9, 1.9, 1.0, '#7fd3a0', 4, 0, 0.6));
      B.push(b(s * 6.4, s * 6.4, 1.5, 1.5, 0.5, '#3fae6c', 4, 1.0, 0.6));
      B.push(b(s * 6.4, -s * 6.4, 1.9, 1.9, 1.0, '#7fd3a0', 4, 0, 0.6));
      B.push(b(s * 6.4, -s * 6.4, 1.5, 1.5, 0.5, '#3fae6c', 4, 1.0, 0.6));
      B.push(b(s * 8.0, 0, 2.6, 0.7, 1.15, '#fff4e0', 1, 0, 0.55));
      B.push(b(s * 8.0, 0, 2.7, 0.8, 0.12, s < 0 ? BLUE : RED, 6, 1.15, 0.5, 1));
    });
    // shop kiosks in the four corners of the ground floor
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 10.4, sz * 17.8, 3.2, 2.0, 2.4, '#ffe3ee', 1, 0, 0.5));
        B.push(b(sx * 10.4, sz * 17.8, 3.3, 2.1, 0.2, sz < 0 ? TEAL : PINK, 6, 2.4, 0.5, 1));
        B.push(b(sx * 10.4, sz * 17.8 - sz * 0.72, 2.4, 0.06, 0.9, '#9fe8ff', 6, 1.25, 0.5, 1));
      });
    });
    var pads = [
      { x: -6.2, z: 10.6, r: 1.25, power: 15.8, color: PINK },
      { x: 6.2, z: 10.6, r: 1.25, power: 15.8, color: TEAL },
      { x: -6.2, z: -10.6, r: 1.25, power: 15.8, color: TEAL },
      { x: 6.2, z: -10.6, r: 1.25, power: 15.8, color: PINK }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#6a7c94', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.4, z: 0, yaw: Math.PI / 2 }, { x: -19.4, z: -2.8, yaw: Math.PI / 2 }, { x: -19.4, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.4, z: 0, yaw: -Math.PI / 2 }, { x: 19.4, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.4, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'mall', name: '쇼핑몰', sub: 'MALL', tag: '2층 발코니 · 에스컬레이터',
      desc: '중앙 분수 광장과 2층 발코니가 둘러선 쇼핑몰 아트리움. 에스컬레이터로 발코니에 올라 내려다보며 싸운다.',
      size: size, half: half, height: 6.4, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#66b8ff', horizon: '#fff1f6', stars: 0, clouds: 0.4, sun: [0.5, 0.8], sunCol: '#fff6e8', sunPow: 1.6 },
      fog: { color: '#fbf0f4', density: 0.0022 }, light: [0.44, 0.86, 0.3],
      mini: { floor: '#f2efe9', wall: '#ffb3c8', pad: '#59d8e6', accent: '#ffb347' }
    };
  }

  /* ============================== DOJO (v5.0) ============================== */
  function buildDojo() {
    var B = [];
    var size = 46, half = 23;
    var WOOD = '#7a4a2a', WOOD_L = '#a56a3c', WOOD_D = '#5a341c', PLASTER = '#f3ead6', TATAMI = '#e6d3a3', TATAMI_L = '#f0e2bb';
    var RED = '#d83a3a', GOLD = '#ffc93c', BLUE = '#2f8bff';
    B.push(b(0, 0, size, size, 0.2, TATAMI, 7, -0.2, 0.36));
    // woven tatami mat pattern on the floor
    for (var mi = -2; mi <= 2; mi++) {
      B.push(b(mi * 8.4, 0, 0.18, 42, 0.02, WOOD_D, 7, 0.0, 0.5));
      B.push(b(0, mi * 8.4, 42, 0.18, 0.02, WOOD_D, 7, 0.0, 0.5));
    }
    // walls: plaster panels framed by dark timber, shoji windows glowing
    B.push(b(0, -half, size + 2, 1.2, 5.4, PLASTER, 1, 0, 0.5));
    B.push(b(0, half, size + 2, 1.2, 5.4, PLASTER, 1, 0, 0.5));
    B.push(b(-half, 0, 1.2, size + 2, 5.4, PLASTER, 1, 0, 0.5));
    B.push(b(half, 0, 1.2, size + 2, 5.4, PLASTER, 1, 0, 0.5));
    [-22.3, 22.3].forEach(function (c) {
      B.push(b(0, c, 44, 0.16, 0.4, WOOD_D, 4, 0.0, 0.5));
      B.push(b(0, c, 44, 0.16, 0.4, WOOD_D, 4, 5.0, 0.5));
      B.push(b(c, 0, 0.16, 44, 0.4, WOOD_D, 4, 0.0, 0.5));
      B.push(b(c, 0, 0.16, 44, 0.4, WOOD_D, 4, 5.0, 0.5));
    });
    [-1, 1].forEach(function (s) {
      [-1, 1].forEach(function (s2) {
        B.push(b(s * 17.6, s2 * 22.32, 6.4, 0.1, 2.0, '#ffe9b0', 6, 1.6, 0.5, 1));
        B.push(b(s * 22.32, s2 * 17.6, 0.1, 6.4, 2.0, '#ffe9b0', 6, 1.6, 0.5, 1));
        B.push(b(s * 22.3, s2 * 17.6, 0.16, 7.2, 0.16, WOOD_D, 4, 2.3, 0.5));
        B.push(b(s * 17.6, s2 * 22.3, 7.2, 0.16, 0.16, WOOD_D, 4, 2.3, 0.5));
      });
    });
    // tall timber pillars (sightline blockers)
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 8.4, sz * 8.4, 1.0, 1.0, 5.4, WOOD, 4, 0, 0.5));
        B.push(b(sx * 8.4, sz * 8.4, 1.2, 1.2, 0.26, GOLD, 4, 1.14, 0.5));
        B.push(b(sx * 15.4, sz * 15.4, 1.0, 1.0, 5.4, WOOD, 4, 0, 0.5));
        B.push(b(sx * 15.4, sz * 15.4, 1.2, 1.2, 0.26, GOLD, 4, 1.14, 0.5));
      });
    });
    // central raised combat ring (0.5m, step-up friendly)
    B.push(b(0, 0, 9.6, 9.6, 0.5, WOOD_L, 4, 0, 0.4));
    B.push(b(0, 0, 9.0, 9.0, 0.04, TATAMI_L, 7, 0.5, 0.35));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 4.45, 9.6, 0.12, 0.1, RED, 6, 0.5, 0.5, 1));
      B.push(b(s * 4.45, 0, 0.12, 9.6, 0.1, RED, 6, 0.5, 0.5, 1));
    });
    // shoji low screens (1.3m cover, lattice pattern)
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 5.6, sz * 12.4, 4.6, 0.3, 1.3, '#fff8e6', 1, 0, 0.5));
        B.push(b(sx * 5.6, sz * 12.4, 4.8, 0.42, 0.14, WOOD_D, 4, 1.3, 0.5));
        B.push(b(sx * 5.6, sz * 12.4, 0.14, 0.42, 1.3, WOOD_D, 4, 0, 0.5));
        B.push(b(sx * 12.4, sz * 5.6, 0.3, 4.6, 1.3, '#fff8e6', 1, 0, 0.5));
        B.push(b(sx * 12.4, sz * 5.6, 0.42, 4.8, 0.14, WOOD_D, 4, 1.3, 0.5));
        B.push(b(sx * 12.4, sz * 5.6, 0.42, 0.14, 1.3, WOOD_D, 4, 0, 0.5));
      });
    });
    // weapon racks near the walls + drum stands
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 18.6, sz * 9.0, 1.0, 3.4, 1.7, WOOD_D, 4, 0, 0.55));
        B.push(b(sx * 18.6, sz * 9.0, 1.06, 3.5, 0.16, GOLD, 4, 1.7, 0.5));
        B.push(b(sx * 13.6, sz * 13.6, 1.4, 1.4, 0.9, '#b23a3a', 4, 0, 0.6));
        B.push(b(sx * 13.6, sz * 13.6, 1.5, 1.5, 0.14, '#ffe2a0', 4, 0.9, 0.5));
      });
    });
    // ceiling beams and hanging lanterns (decor)
    [-14, -7, 0, 7, 14].forEach(function (bx) {
      B.push(b(bx, 0, 0.5, 44, 0.4, WOOD_D, 4, 5.0, 0.5));
    });
    [-1, 1].forEach(function (s) {
      [-1, 1].forEach(function (s2) {
        B.push(b(s * 11, s2 * 11, 0.7, 0.7, 0.7, RED, 6, 4.2, 0.5, 1));
        B.push(b(s * 11, s2 * 11, 0.3, 0.3, 0.3, '#ffe27a', 6, 3.95, 0.5, 1));
      });
    });
    var pads = [
      { x: -11.0, z: -11.0, r: 1.25, power: 15.8, color: RED },
      { x: -11.0, z: 11.0, r: 1.25, power: 15.8, color: GOLD },
      { x: 11.0, z: -11.0, r: 1.25, power: 15.8, color: GOLD },
      { x: 11.0, z: 11.0, r: 1.25, power: 15.8, color: RED }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#5a3a2a', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -19.4, z: 0, yaw: Math.PI / 2 }, { x: -19.4, z: -2.8, yaw: Math.PI / 2 }, { x: -19.4, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 19.4, z: 0, yaw: -Math.PI / 2 }, { x: 19.4, z: -2.8, yaw: -Math.PI / 2 }, { x: 19.4, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'dojo', name: '도장', sub: 'DOJO', tag: '다다미 · 낮은 엄폐물',
      desc: '쇼지 병풍과 목재 기둥이 늘어선 다다미 도장. 가운데 높이 0.5m의 결투 무대를 중심으로 낮은 엄폐물 사이를 누빈다.',
      size: size, half: half, height: 5.4, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#6fb2ff', horizon: '#ffe3b0', stars: 0, clouds: 0.45, sun: [0.5, 0.85], sunCol: '#fff2d6', sunPow: 1.7 },
      fog: { color: '#f6ecd6', density: 0.0024 }, light: [0.44, 0.88, 0.26],
      mini: { floor: '#e6d3a3', wall: '#7a4a2a', pad: '#ffc93c', accent: '#d83a3a' }
    };
  }

  /* ============================== ORBITAL STATION (v5.0) ============================== */
  function buildOrbital() {
    var B = [];
    var size = 46, half = 23;
    var WHITE = '#dfe8f2', STEEL = '#aebfd0', DARK = '#3d4f66', CYAN = '#5df2ff', BLUE = '#2f8bff', RED = '#ff4655', GOLD = '#ffd34d';
    B.push(b(0, 0, size, size, 0.2, WHITE, 8, -0.2, 0.28));
    // deck lanes
    B.push(b(0, 0, 3.2, 40, 0.03, '#cfe9ff', 7, 0, 0.4));
    B.push(b(0, 0, 40, 3.2, 0.03, '#cfe9ff', 7, 0, 0.4));
    B.push(b(0, 0, 0.5, 40, 0.04, CYAN, 6, 0.01, 0.5, 1));
    B.push(b(0, 0, 40, 0.5, 0.04, CYAN, 6, 0.01, 0.5, 1));
    // hull walls with emissive viewport strips
    B.push(b(0, -half, size + 2, 1.2, 5.8, STEEL, 8, 0, 0.45));
    B.push(b(0, half, size + 2, 1.2, 5.8, STEEL, 8, 0, 0.45));
    B.push(b(-half, 0, 1.2, size + 2, 5.8, STEEL, 8, 0, 0.45));
    B.push(b(half, 0, 1.2, size + 2, 5.8, STEEL, 8, 0, 0.45));
    [-1, 1].forEach(function (s) {
      B.push(b(0, s * 22.32, 36, 0.1, 1.1, '#9be6ff', 6, 2.6, 0.5, 1));
      B.push(b(s * 22.32, 0, 0.1, 36, 1.1, '#9be6ff', 6, 2.6, 0.5, 1));
      B.push(b(0, s * 22.3, 42, 0.14, 0.3, s < 0 ? BLUE : RED, 6, 4.5, 0.5, 1));
      B.push(b(s * 22.3, 0, 0.14, 42, 0.3, s < 0 ? BLUE : RED, 6, 4.5, 0.5, 1));
      B.push(b(0, s * 22.3, 42, 0.14, 0.22, '#ffffff', 6, 0.5, 0.5, 1));
      B.push(b(s * 22.3, 0, 0.14, 42, 0.22, '#ffffff', 6, 0.5, 0.5, 1));
    });
    // central reactor core
    B.push(b(0, 0, 3.4, 3.4, 3.6, DARK, 8, 0, 0.5));
    B.push(b(0, 0, 3.7, 3.7, 0.22, CYAN, 6, 1.15, 0.5, 1));
    B.push(b(0, 0, 3.7, 3.7, 0.22, CYAN, 6, 2.15, 0.5, 1));
    B.push(b(0, 0, 3.7, 3.7, 0.22, GOLD, 6, 2.95, 0.5, 1));
    B.push(b(0, 0, 2.0, 2.0, 0.7, '#e9fbff', 6, 3.6, 0.5, 2));
    B.push(b(0, 0, 0.9, 0.9, 0.6, '#ffffff', 6, 4.3, 0.5, 2));
    // four low reactor barrier panels around the core
    [-1, 1].forEach(function (s) {
      B.push(b(s * 6.8, 0, 0.5, 4.8, 1.25, WHITE, 1, 0, 0.5));
      B.push(b(s * 6.8, 0, 0.56, 4.9, 0.14, CYAN, 6, 1.25, 0.5, 1));
      B.push(b(0, s * 6.8, 4.8, 0.5, 1.25, WHITE, 1, 0, 0.5));
      B.push(b(0, s * 6.8, 4.9, 0.56, 0.14, CYAN, 6, 1.25, 0.5, 1));
    });
    // side raised observation decks (1.1m high) with a step ledge
    [-1, 1].forEach(function (sx) {
      var tc = sx < 0 ? BLUE : RED;
      B.push(b(sx * 14.6, 0, 5.2, 6.4, 1.1, '#cfdcea', 1, 0, 0.45));
      B.push(b(sx * 14.6, 0, 5.3, 6.5, 0.05, '#eef6ff', 7, 1.1, 0.35));
      B.push(b(sx * 11.5, 0, 1.1, 4.2, 0.55, '#b9c9db', 1, 0, 0.5));
      B.push(b(sx * 14.6, 3.1, 5.2, 0.22, 0.9, WHITE, 1, 1.1, 0.5));
      B.push(b(sx * 14.6, -3.1, 5.2, 0.22, 0.9, WHITE, 1, 1.1, 0.5));
      B.push(b(sx * 14.6, 3.1, 5.3, 0.24, 0.12, tc, 6, 2.0, 0.5, 1));
      B.push(b(sx * 14.6, -3.1, 5.3, 0.24, 0.12, tc, 6, 2.0, 0.5, 1));
      B.push(b(sx * 17.5, 4.6, 1.6, 1.6, 2.2, DARK, 8, 0, 0.5));
      B.push(b(sx * 17.5, 4.6, 1.7, 1.7, 0.16, CYAN, 6, 2.2, 0.5, 1));
      B.push(b(sx * 17.5, -4.6, 1.6, 1.6, 2.2, DARK, 8, 0, 0.5));
      B.push(b(sx * 17.5, -4.6, 1.7, 1.7, 0.16, tc, 6, 2.2, 0.5, 1));
    });
    // corner consoles + low north/south barriers
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 12.2, sz * 12.2, 2.6, 2.6, 1.45, '#eef3f9', 1, 0, 0.5));
        B.push(b(sx * 12.2, sz * 12.2, 2.7, 2.7, 0.16, CYAN, 6, 1.45, 0.5, 1));
        B.push(b(sx * 12.2 - sx * 0.9, sz * 12.2 - sz * 0.9, 0.7, 0.08, 0.7, '#7fe6ff', 6, 0.6, 0.5, 1));
        B.push(b(sx * 18.4, sz * 18.4, 1.8, 1.8, 2.8, DARK, 8, 0, 0.5));
        B.push(b(sx * 18.4, sz * 18.4, 1.9, 1.9, 0.2, sz < 0 ? BLUE : RED, 6, 2.8, 0.5, 1));
      });
    });
    [-1, 1].forEach(function (sz) {
      B.push(b(-3.2, sz * 16.4, 4.4, 1.0, 1.15, WHITE, 1, 0, 0.5));
      B.push(b(3.2, sz * 16.4, 4.4, 1.0, 1.15, WHITE, 1, 0, 0.5));
      B.push(b(0, sz * 16.4, 4.6, 1.06, 0.14, CYAN, 6, 1.15, 0.5, 1));
    });
    // ceiling light ribs (decor)
    [-10, 10].forEach(function (z) {
      B.push(b(0, z, 46, 0.5, 0.24, DARK, 8, 5.5, 0.5));
      B.push(b(0, z, 20, 0.3, 0.1, CYAN, 6, 5.42, 0.5, 1));
    });
    var pads = [
      { x: -8.4, z: -8.4, r: 1.25, power: 15.8, color: CYAN },
      { x: -8.4, z: 8.4, r: 1.25, power: 15.8, color: GOLD },
      { x: 8.4, z: -8.4, r: 1.25, power: 15.8, color: GOLD },
      { x: 8.4, z: 8.4, r: 1.25, power: 15.8, color: CYAN }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#2c3d52', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -20.2, z: 0, yaw: Math.PI / 2 }, { x: -20.2, z: -2.8, yaw: Math.PI / 2 }, { x: -20.2, z: 2.8, yaw: Math.PI / 2 }],
      1: [{ x: 20.2, z: 0, yaw: -Math.PI / 2 }, { x: 20.2, z: -2.8, yaw: -Math.PI / 2 }, { x: 20.2, z: 2.8, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'orbital', name: '궤도 정거장', sub: 'ORBITAL', tag: '반응로 · 관측 데크',
      desc: '별이 빛나는 궤도 위 정거장 갑판. 중앙 반응로와 1.1m 관측 데크, 낮은 격벽 사이로 사선이 교차한다.',
      size: size, half: half, height: 5.8, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#050b1c', horizon: '#16305e', stars: 1, clouds: 0, sun: [0.5, 0.72], sunCol: '#bfe6ff', sunPow: 1.2 },
      fog: { color: '#0b1a36', density: 0.0022 }, light: [0.42, 0.88, 0.3],
      mini: { floor: '#dfe8f2', wall: '#5df2ff', pad: '#ffd34d', accent: '#ff4655' }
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
      { x: 20, z: 0, range: 45, type: 'strafe', amp: 4.2, speed: 4.0 }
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

  /* ============================== CROSSROADS (v5.1 — 80×80 LARGE) ============================== */
  function buildCrossroads() {
    var B = [];
    var size = 80, half = 40;
    var BLUE = '#2f8bff', RED = '#ff4655', YEL = '#ffd34d';
    var ROAD = '#465364', ROAD_EDGE = '#e8f0f8', PLAZA = '#d7e4f1', PLAZA_LT = '#eaf3fb';
    var STONE = '#cbd8e7', STONE_LT = '#f1f6fb', WALL = '#f8fafc', WALLTOP = '#dbe4ee';
    // ground + boundary walls
    B.push(b(0, 0, size, size, 0.2, '#eef3f8', 7, -0.2, 0.30));
    B.push(b(0, -half, size + 2, 1.4, 6.5, WALL, 0, 0, 0.5));
    B.push(b(0, half, size + 2, 1.4, 6.5, WALL, 0, 0, 0.5));
    B.push(b(-half, 0, 1.4, size + 2, 6.5, WALL, 0, 0, 0.5));
    B.push(b(half, 0, 1.4, size + 2, 6.5, WALL, 0, 0, 0.5));
    B.push(b(0, -half, size + 2, 1.5, 0.36, WALLTOP, 0, 6.5, 0.5));
    B.push(b(0, half, size + 2, 1.5, 0.36, WALLTOP, 0, 6.5, 0.5));
    B.push(b(-half, 0, 1.5, size + 2, 0.36, WALLTOP, 0, 6.5, 0.5));
    B.push(b(half, 0, 1.5, size + 2, 0.36, WALLTOP, 0, 6.5, 0.5));
    // team glow strips along the walls
    B.push(b(-39.24, 0, 0.2, 62, 0.34, BLUE, 6, 4.6, 0.5, 1));
    B.push(b(39.24, 0, 0.2, 62, 0.34, RED, 6, 4.6, 0.5, 1));
    B.push(b(0, -39.24, 62, 0.2, 0.3, '#9fdcff', 6, 4.7, 0.5, 1));
    B.push(b(0, 39.24, 62, 0.2, 0.3, '#ffb8c4', 6, 4.7, 0.5, 1));

    // ---- 4 intersecting wide roads (E-W + N-S) meeting at the central plaza ----
    [-1, 1].forEach(function (sx) {
      B.push(b(sx * 27.15, 0, 24.3, 14, 0.04, ROAD, 12, 0.001, 0.4));
      B.push(b(sx * 27.15, 6.65, 24.3, 0.28, 0.05, ROAD_EDGE, 6, 0.04, 0.5));
      B.push(b(sx * 27.15, -6.65, 24.3, 0.28, 0.05, ROAD_EDGE, 6, 0.04, 0.5));
      for (var i = 0; i < 6; i++) {
        B.push(b(sx * (16.6 + i * 4.1), 0, 2.2, 0.34, 0.06, YEL, 6, 0.04, 0.5, 1));
      }
      for (var cw = -2; cw <= 2; cw++) {
        B.push(b(sx * 15.9, cw * 2.4, 1.7, 0.9, 0.05, ROAD_EDGE, 0, 0.045, 0.5));
      }
    });
    [-1, 1].forEach(function (sz) {
      B.push(b(0, sz * 27.15, 14, 24.3, 0.04, ROAD, 12, 0.001, 0.4));
      B.push(b(6.65, sz * 27.15, 0.28, 24.3, 0.05, ROAD_EDGE, 6, 0.04, 0.5));
      B.push(b(-6.65, sz * 27.15, 0.28, 24.3, 0.05, ROAD_EDGE, 6, 0.04, 0.5));
      for (var j = 0; j < 6; j++) {
        B.push(b(0, sz * (16.6 + j * 4.1), 0.34, 2.2, 0.06, YEL, 6, 0.04, 0.5, 1));
      }
      for (var cw2 = -2; cw2 <= 2; cw2++) {
        B.push(b(cw2 * 2.4, sz * 15.9, 0.9, 1.7, 0.05, ROAD_EDGE, 0, 0.045, 0.5));
      }
    });
    // ---- central plaza (30 × 30 open square) ----
    B.push(b(0, 0, 30, 30, 0.05, PLAZA, 7, 0, 0.36));
    B.push(b(0, 0, 24, 24, 0.03, PLAZA_LT, 12, 0.05, 0.36));
    B.push(b(-12.05, 0, 0.3, 24, 0.06, BLUE, 6, 0.08, 0.5, 1));
    B.push(b(12.05, 0, 0.3, 24, 0.06, RED, 6, 0.08, 0.5, 1));
    B.push(b(0, -12.05, 24, 0.3, 0.06, '#9fdcff', 6, 0.08, 0.5, 1));
    B.push(b(0, 12.05, 24, 0.3, 0.06, '#ffb8c4', 6, 0.08, 0.5, 1));
    // plaza corner L-shaped cover walls
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var col = sx < 0 ? BLUE : RED;
        B.push(b(sx * 9.4, sz * 10.0, 4.4, 1.0, 1.3, STONE_LT, 0, 0, 0.55));
        B.push(b(sx * 9.4, sz * 10.0, 4.45, 1.05, 0.14, col, 6, 1.3, 0.5, 1));
        B.push(b(sx * 10.3, sz * 8.2, 1.0, 3.4, 1.3, STONE_LT, 0, 0, 0.55));
        B.push(b(sx * 10.3, sz * 8.2, 1.05, 3.45, 0.14, col, 6, 1.3, 0.5, 1));
      });
    });

    // ---- central monument: 4-pillar archway tower with sightline cutouts ----
    B.push(b(0, 0, 10, 10, 0.42, STONE, 12, 0, 0.45));
    B.push(b(0, 0, 10.2, 10.2, 0.12, STONE_LT, 0, 0.42, 0.5));
    B.push(b(0, 0, 10.1, 10.1, 0.04, '#dce7f3', 7, 0.54, 0.32));
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var col = sx < 0 ? BLUE : RED;
        B.push(b(sx * 3.3, sz * 3.3, 1.35, 1.35, 5.16, '#b7c6d8', 1, 0.54, 0.5));
        B.push(b(sx * 3.3, sz * 3.3, 1.45, 1.45, 0.24, col, 6, 2.7, 0.5, 1));
        B.push(b(sx * 3.3, sz * 3.3, 1.45, 1.45, 0.2, '#ffffff', 6, 5.3, 0.5, 1));
      });
    });
    B.push(b(0, -3.3, 7.95, 1.25, 0.55, '#9fb1c6', 1, 5.7, 0.5));
    B.push(b(0, 3.3, 7.95, 1.25, 0.55, '#9fb1c6', 1, 5.7, 0.5));
    B.push(b(-3.3, 0, 1.25, 7.95, 0.55, '#9fb1c6', 1, 5.7, 0.5));
    B.push(b(3.3, 0, 1.25, 7.95, 0.55, '#9fb1c6', 1, 5.7, 0.5));
    B.push(b(0, 0, 8.6, 8.6, 0.5, '#879bb2', 1, 6.25, 0.5));
    B.push(b(0, 0, 8.75, 8.75, 0.14, '#f4f8fc', 0, 6.25, 0.5));
    B.push(b(0, 0, 1.3, 1.3, 1.1, '#9fb1c6', 1, 6.75, 0.5));
    B.push(b(0, 0, 1.45, 1.45, 0.3, YEL, 6, 7.5, 0.5, 1));
    B.push(b(0, 0, 0.6, 0.6, 0.6, '#ffffff', 6, 7.85, 0.5, 1));
    // central low cover on the base
    B.push(b(0, 0, 2.4, 2.4, 1.35, '#8fa3ba', 1, 0.54, 0.5));
    B.push(b(0, 0, 2.5, 2.5, 0.16, BLUE, 6, 1.45, 0.5, 1));
    B.push(b(0, 0, 2.5, 1.25, 0.16, RED, 6, 1.45, 0.5, 1));
    // 4 archway entrance markers around the plaza
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        B.push(b(sx * 13.6, sz * 8.2, 1.2, 1.2, 3.4, '#c3d1e1', 0, 0, 0.5));
        B.push(b(sx * 13.6, sz * 8.2, 1.3, 1.3, 0.22, sx < 0 ? BLUE : RED, 6, 3.4, 0.5, 1));
        B.push(b(sx * 8.2, sz * 13.6, 1.2, 1.2, 3.4, '#c3d1e1', 0, 0, 0.5));
        B.push(b(sx * 8.2, sz * 13.6, 1.3, 1.3, 0.22, sz < 0 ? '#63c5ff' : '#ff7f8f', 6, 3.4, 0.5, 1));
      });
    });

    // ---- 4 corner high-ground platforms with stairs (ramp access from the inner sides) ----
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var cx = sx * 27, cz = sz * 27;
        var col = sx < 0 ? BLUE : RED;
        B.push(b(cx, cz, 13, 13, 2.4, STONE, 12, 0, 0.45));
        B.push(b(cx, cz, 13.2, 13.2, 0.14, STONE_LT, 0, 2.4, 0.5));
        B.push(b(cx - sx * 6.35, cz, 0.26, 12.4, 0.1, col, 6, 2.54, 0.5, 1));
        B.push(b(cx, cz - sz * 6.35, 12.4, 0.26, 0.1, col, 6, 2.54, 0.5, 1));
        B.push(b(cx, cz, 3.0, 1.0, 1.05, STONE_LT, 0, 2.54, 0.55));
        B.push(b(cx, cz, 3.05, 1.05, 0.12, col, 6, 3.59, 0.5, 1));
        B.push(b(cx + sx * 3.6, cz + sz * 3.6, 1.8, 1.8, 1.2, '#dfe9f4', 0, 2.54, 0.55));
        B.push(b(cx + sx * 3.6, cz + sz * 3.6, 1.9, 1.9, 0.12, col, 6, 3.74, 0.5, 1));
        for (var k = 0; k < 5; k++) {
          var hx = 19.9 - k * 1.2;
          var hh = 2.0 - k * 0.4;
          B.push(b(sx * hx, cz, 1.22, 4.6, hh, STONE, 0, 0, 0.55));
          if (k === 4) B.push(b(sx * hx, cz, 1.26, 4.66, 0.1, col, 6, hh, 0.5, 1));
        }
        for (var k2 = 0; k2 < 5; k2++) {
          var hz = 19.9 - k2 * 1.2;
          var hh2 = 2.0 - k2 * 0.4;
          B.push(b(cx, sz * hz, 4.6, 1.22, hh2, STONE, 0, 0, 0.55));
          if (k2 === 4) B.push(b(cx, sz * hz, 4.66, 1.26, 0.1, col, 6, hh2, 0.5, 1));
        }
      });
    });

    // ---- lane cover: barriers, crate stacks and pillars along the roads ----
    function crate(x, z, s, y, col) { B.push(b(x, z, s, s, s, col || '#d9b27a', 2, y || 0, 0.85)); }
    [-1, 1].forEach(function (sx) {
      var col = sx < 0 ? BLUE : RED;
      B.push(b(sx * 22, 4.9, 3.6, 1.1, 1.2, '#d5e1ee', 0, 0, 0.6));
      B.push(b(sx * 22, 4.9, 3.65, 1.15, 0.14, col, 6, 1.2, 0.5, 1));
      B.push(b(sx * 22, -4.9, 3.6, 1.1, 1.2, '#d5e1ee', 0, 0, 0.6));
      B.push(b(sx * 22, -4.9, 3.65, 1.15, 0.14, col, 6, 1.2, 0.5, 1));
      crate(sx * 28.5, 3.0, 1.6, 0, '#d9b27a');
      crate(sx * 28.5, 3.0, 1.6, 1.6, '#e3bd86');
      crate(sx * 30.6, -3.2, 1.5, 0, '#d9b27a');
      crate(sx * 26.4, -3.4, 1.5, 0, '#d0aa76');
      B.push(b(sx * 31.5, 0, 0.7, 3.2, 1.15, '#cfdbe8', 0, 0, 0.6));
      B.push(b(sx * 31.5, 0, 0.75, 3.25, 0.1, col, 6, 1.15, 0.5, 1));
    });
    [-1, 1].forEach(function (sz) {
      var col = sz < 0 ? '#63c5ff' : '#ff7f8f';
      B.push(b(4.9, sz * 22, 1.1, 3.6, 1.2, '#d5e1ee', 0, 0, 0.6));
      B.push(b(4.9, sz * 22, 1.15, 3.65, 0.14, col, 6, 1.2, 0.5, 1));
      B.push(b(-4.9, sz * 22, 1.1, 3.6, 1.2, '#d5e1ee', 0, 0, 0.6));
      B.push(b(-4.9, sz * 22, 1.15, 3.65, 0.14, col, 6, 1.2, 0.5, 1));
      crate(3.0, sz * 28.5, 1.6, 0, '#d9b27a');
      crate(3.0, sz * 28.5, 1.6, 1.6, '#e3bd86');
      crate(-3.2, sz * 30.6, 1.5, 0, '#d9b27a');
      crate(-3.4, sz * 26.4, 1.5, 0, '#d0aa76');
      B.push(b(0, sz * 31.5, 3.2, 0.7, 1.15, '#cfdbe8', 0, 0, 0.6));
      B.push(b(0, sz * 31.5, 3.25, 0.75, 0.1, col, 6, 1.15, 0.5, 1));
    });

    // ---- wide, safe spawn zones (3 per team for 1v1 / 2v2 / 3v3) ----
    [-1, 1].forEach(function (sx) {
      var col = sx < 0 ? BLUE : RED;
      [0, -3.6, 3.6].forEach(function (zz) {
        B.push(b(sx * 36, zz, 3.0, 2.6, 0.05, sx < 0 ? '#cfe4fb' : '#ffd6db', 0, 0.04, 0.5));
        B.push(b(sx * 37.3, zz, 0.22, 2.6, 0.09, col, 6, 0.09, 0.5, 1));
      });
    });

    var pads = [
      { x: -24, z: 0, r: 1.25, power: 16.5, color: BLUE },
      { x: 24, z: 0, r: 1.25, power: 16.5, color: RED },
      { x: 0, z: -24, r: 1.25, power: 16.5, color: '#4fc8ff' },
      { x: 0, z: 24, r: 1.25, power: 16.5, color: '#ff8a8a' }
    ];
    pads.forEach(function (p) {
      B.push(b(p.x, p.z, 2.4, 2.4, 0.14, '#46587a', 1, 0, 0.7));
      B.push(b(p.x, p.z, 1.9, 1.9, 0.08, p.color, 6, 0.14, 0.5, 1));
    });
    var spawns = {
      0: [{ x: -36, z: 0, yaw: Math.PI / 2 }, { x: -36, z: -3.6, yaw: Math.PI / 2 }, { x: -36, z: 3.6, yaw: Math.PI / 2 }],
      1: [{ x: 36, z: 0, yaw: -Math.PI / 2 }, { x: 36, z: -3.6, yaw: -Math.PI / 2 }, { x: 36, z: 3.6, yaw: -Math.PI / 2 }]
    };
    return {
      id: 'crossroads', name: '크로스로드', sub: 'CROSSROADS', tag: '대형 · 사통팔달 교차로',
      desc: '아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.',
      size: size, half: half, height: 6.5, boxes: B, pads: pads, spawns: spawns,
      sky: { top: '#2f8ff5', horizon: '#e2f4ff', stars: 0, clouds: 1.0, sun: [0.46, 0.88], sunCol: '#fff8e2', sunPow: 1.35 },
      fog: { color: '#e2f4ff', density: 0.0014 }, light: [0.42, 0.9, 0.2],
      mini: { floor: '#cfe3f5', wall: '#2f8bff', pad: '#2f8bff', accent: '#ff4655' }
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
    training: buildTraining()
  };
  RA.MAP_ORDER = ['arena', 'crossroads', 'starship', 'warehouse', 'rooftop', 'desert', 'snow', 'lava', 'playground', 'castle', 'station', 'dock', 'stadium', 'library', 'factory', 'temple', 'arcade', 'canyon', 'mall', 'dojo', 'orbital'];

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
  RA.VERSION = '5.0';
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
  RA.opWeaponsAllowed = function () { return !!(RA.Core && RA.Core.canCheat && RA.Core.canCheat()); };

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

  /* ============================== SKINS ============================== */
  RA.SKINS = [
    { id: 'classic', name: '클래식', sub: 'CLASSIC', price: 0, rarity: 'common', desc: '제식 기본 도색', dark: '#2b3444', body: '#4a596e', accent: '#93abc6', glow: '#cfe6ff', proj: '#ffffff' },
    { id: 'neon', name: '네온 시안', sub: 'NEON CYAN', price: 250, rarity: 'rare', desc: '일렉트릭 시안 발광', dark: '#0a2730', body: '#12414f', accent: '#00E5FF', glow: '#7ff8ff', proj: '#3df2ff' },
    { id: 'crimson', name: '크림슨 퓨리', sub: 'CRIMSON FURY', price: 350, rarity: 'rare', desc: '핏빛 크림슨 에디션', dark: '#360b14', body: '#5a1622', accent: '#FF3B5C', glow: '#ff8a9c', proj: '#ff4d68' },
    { id: 'gold', name: '골드 크라운', sub: 'GOLD CROWN', price: 500, rarity: 'epic', desc: '챔피언 전용 골드', dark: '#2a2210', body: '#4a3b17', accent: '#FFC93C', glow: '#ffe9a0', proj: '#ffd95a' },
    { id: 'cyber', name: '사이버 퍼플', sub: 'CYBER PURPLE', price: 700, rarity: 'epic', desc: '네온 퍼플 홀로그램', dark: '#1e0f36', body: '#33205c', accent: '#B15CFF', glow: '#e3b8ff', proj: '#c77dff' },
    { id: 'ice', name: '아이스 크리스탈', sub: 'ICE CRYSTAL', price: 900, rarity: 'legendary', desc: '빙결 결정 코팅', dark: '#0d263f', body: '#17456b', accent: '#9BE7FF', glow: '#ecfcff', proj: '#c8f5ff' },
    /* ---- v5.0 new 4 ---- */
    { id: 'sunset', name: '선셋 오렌지', sub: 'SUNSET ORANGE', price: 400, rarity: 'rare', desc: '노을빛 오렌지 그라데이션', dark: '#3a1a0c', body: '#6b2f14', accent: '#FF8A3D', glow: '#ffd0a0', proj: '#ff9a4d' },
    { id: 'emerald', name: '에메랄드 베놈', sub: 'EMERALD VENOM', price: 650, rarity: 'epic', desc: '독성 에메랄드 발광', dark: '#0a2a1a', body: '#145236', accent: '#2ee68a', glow: '#aaffd0', proj: '#4dff9e' },
    { id: 'midnight', name: '미드나잇 스텔스', sub: 'MIDNIGHT STEALTH', price: 320, rarity: 'rare', desc: '심야 전술 블랙아웃', dark: '#0b0f1a', body: '#1b2438', accent: '#5c7cff', glow: '#a0b8ff', proj: '#8aa4ff' },
    { id: 'prism', name: '레인보우 프리즘', sub: 'RAINBOW PRISM', price: 1100, rarity: 'legendary', desc: '무지갯빛 프리즘 코팅', dark: '#1a0f2e', body: '#2e2466', accent: '#ff5cf0', glow: '#7df9ff', proj: '#ffe45c' }
  ];
  RA.SKIN_BY_ID = {};
  RA.SKINS.forEach(function (s) { RA.SKIN_BY_ID[s.id] = s; });

  /* ============================== AVATAR CATALOG ============================== */
  RA.AVATAR = {
    heads: [
      { id: 'none', name: '기본', sub: 'CLASSIC HAIR', price: 0, rarity: 'common', desc: '기본 헤어 스타일' },
      { id: 'cap', name: '캡 모자', sub: 'STREET CAP', price: 120, rarity: 'common', desc: '스트리트 캡 모자', color: '#e6283f' },
      { id: 'beanie', name: '비니', sub: 'KNIT BEANIE', price: 150, rarity: 'common', desc: '니트 비니', color: '#2f6df6' },
      { id: 'headset', name: '헤드셋', sub: 'GAMING HEADSET', price: 220, rarity: 'rare', desc: '게이밍 헤드셋', color: '#1e2530', glow: '#00e5ff' },
      { id: 'goggles', name: '고글', sub: 'SPORT GOGGLES', price: 280, rarity: 'rare', desc: '스포츠 고글', color: '#ffc93c', glass: '#ffd35a' },
      { id: 'crown', name: '골드 크라운', sub: 'GOLD CROWN', price: 500, rarity: 'legendary', desc: '챔피언 크라운', color: '#ffd34d', gem: '#ff3b5c' }
    ],
    outfits: [
      { id: 'charcoal', name: '클래식 차콜', sub: 'CLASSIC CHARCOAL', price: 0, rarity: 'common', desc: '기본 차콜 후디', body: '#3b4453', dark: '#242a35', sleeve: '#5b6678', trim: '#00e5ff', pants: '#262c38', shoe: '#00e5ff' },
      { id: 'cyan', name: '시안 테크', sub: 'CYAN TECH', price: 180, rarity: 'rare', desc: '시안 테크웨어', body: '#0f93b8', dark: '#0b3a4a', sleeve: '#163e4c', trim: '#5ef2ff', pants: '#163642', shoe: '#5ef2ff' },
      { id: 'crimson', name: '크림슨 스트리트', sub: 'CRIMSON STREET', price: 220, rarity: 'rare', desc: '크림슨 스트리트', body: '#c4203a', dark: '#4a0d18', sleeve: '#2a1c22', trim: '#ff6b80', pants: '#2a1c22', shoe: '#ff6b80' },
      { id: 'white', name: '화이트 클린', sub: 'WHITE CLEAN', price: 260, rarity: 'rare', desc: '클린 화이트', body: '#dfe8f2', dark: '#8ea2b8', sleeve: '#b8c8da', trim: '#00c8e8', pants: '#2a323f', shoe: '#00e5ff' },
      { id: 'gold', name: '골드 엘리트', sub: 'GOLD ELITE', price: 420, rarity: 'epic', desc: '골드 엘리트', body: '#d4a01f', dark: '#5a4210', sleeve: '#3a3224', trim: '#ffe9a0', pants: '#2b2922', shoe: '#ffe08a' },
      { id: 'purple', name: '미드나잇 퍼플', sub: 'MIDNIGHT PURPLE', price: 360, rarity: 'epic', desc: '미드나잇 퍼플', body: '#5a35a8', dark: '#1d1038', sleeve: '#2a1f42', trim: '#c48bff', pants: '#1f1a30', shoe: '#c48bff' }
    ],
    faces: [
      { id: 'classic', name: '클래식', sub: 'CLASSIC', price: 0, rarity: 'common', desc: '기본 블록 얼굴', eyes: '#1b202b' },
      { id: 'smile', name: '미소', sub: 'SMILE', price: 100, rarity: 'common', desc: '싱글벙글 미소', eyes: '#1b202b' },
      { id: 'serious', name: '진지', sub: 'SERIOUS', price: 100, rarity: 'common', desc: '진지한 표정', eyes: '#1b202b' },
      { id: 'shades', name: '쿨 선글라스', sub: 'COOL SHADES', price: 140, rarity: 'rare', desc: '블록 선글라스', eyes: '#0c1018' },
      { id: 'visor', name: '사이버 바이저', sub: 'CYBER VISOR', price: 240, rarity: 'epic', desc: '시안 발광 바이저', eyes: '#00e5ff', glow: '#00e5ff' },
      { id: 'neon', name: '네온 글로우', sub: 'NEON GLOW', price: 320, rarity: 'legendary', desc: '네온 발광 눈', eyes: '#7df6ff', glow: '#7df6ff' }
    ]
  };
  ['heads', 'outfits', 'faces'].forEach(function (cat) { RA.AVATAR[cat + '_BY_ID'] = {}; RA.AVATAR[cat].forEach(function (it) { RA.AVATAR[cat + '_BY_ID'][it.id] = it; }); });

  /* ============================== RANKS ============================== */
  RA.RANKS = [
    { id: 'bronze', name: '브론즈', sub: 'BRONZE', min: 0, color: '#cd8b52', glow: '#f0b27d' },
    { id: 'silver', name: '실버', sub: 'SILVER', min: 200, color: '#b8c4d4', glow: '#eef4ff' },
    { id: 'gold', name: '골드', sub: 'GOLD', min: 500, color: '#ffc93c', glow: '#fff0b0' },
    { id: 'platinum', name: '플래티넘', sub: 'PLATINUM', min: 900, color: '#5ee6d8', glow: '#c4fff8' },
    { id: 'diamond', name: '다이아', sub: 'DIAMOND', min: 1400, color: '#6fb8ff', glow: '#cfe9ff' },
    { id: 'master', name: '마스터', sub: 'MASTER', min: 2000, color: '#c77dff', glow: '#f0d6ff' },
    { id: 'champion', name: '챔피언', sub: 'CHAMPION', min: 2800, color: '#ff5c74', glow: '#ffd0d7' }
  ];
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
    train: { id: 'train', name: '훈련장', sub: 'TRAINING', desc: '60초 에임 트레이닝', icon: 'train' }
  };
  RA.MODE_ORDER = ['duel', 'team', 'ffa', 'boss', 'top', 'train'];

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
    crossroads: { icon: 'tm-crossroads', best: '1대1 · 2대2 · 3대3', theme: '교차로' }
  };

  /* ============================== CRATES (v3 unboxing) ============================== */
  RA.CRATES = {
    skin: {
      id: 'skin', name: '스킨 상자', sub: 'SKIN CRATE', price: 150, currency: 'coins',
      tagline: '무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.',
      odds: [
        { rarity: 'rare', label: '희귀 스킨', w: 62 },
        { rarity: 'epic', label: '영웅 스킨', w: 30 },
        { rarity: 'legendary', label: '전설 스킨', w: 8 }
      ],
      dupRefund: { rare: 1, epic: 1, legendary: 1 }
    },
    key: {
      id: 'key', name: '열쇠 상자', sub: 'KEY CRATE', price: 3, currency: 'keys',
      tagline: '무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)',
      odds: [
        { kind: 'skin', rarity: 'rare', label: '희귀 스킨', w: 38 },
        { kind: 'skin', rarity: 'epic', label: '영웅 스킨', w: 14 },
        { kind: 'skin', rarity: 'legendary', label: '전설 스킨', w: 4 },
        { kind: 'keys', amount: 2, label: '열쇠 +2', w: 20 },
        { kind: 'keys', amount: 4, label: '열쇠 +4', w: 14 },
        { kind: 'keys', amount: 3, label: '열쇠 +3', w: 10 }
      ],
      dupRefund: { rare: 1, epic: 1, legendary: 1 }
    }
  };
})(window.RA);
