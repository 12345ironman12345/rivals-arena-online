/* RIVALS ARENA — v11.0 ARMORY WEAPON ART (js/weaponart.js)
   High-resolution stylised SVG side-profile illustrations for all 57 weapons, tinted live by the
   equipped skin palette (dark / body / accent / glow).  RA.WeaponArt.svg(wid, skin, opts) → markup. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var UID = 0;
  function mix(a, b, t) {
    function p(h) { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
    function h2(n) { n = Math.round(Math.max(0, Math.min(255, n))); return (n < 16 ? '0' : '') + n.toString(16); }
    var x = p(a), y = p(b); return '#' + h2(x[0] + (y[0] - x[0]) * t) + h2(x[1] + (y[1] - x[1]) * t) + h2(x[2] + (y[2] - x[2]) * t);
  }
  function R(x, y, w, h, rx, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function L(x1, y1, x2, y2, stroke, w, extra) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round"' + (extra ? ' ' + extra : '') + '/>'; }
  function C(cx, cy, r, fill, extra) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }

  var SPEC = {};

  function rifle(o) {
    return function (c) {
      var len = o.len || 95, base = 150, tip = base + len;
      var s = '';
      // stock
      if (o.stock !== false) s += P('M28 46 L64 41 L64 66 L30 69 Q24 58 28 46 Z', c.dark, 'opacity=".95"');
      if (o.stock !== false) s += R(26, 44, 6, 26, 2, c.accent);
      // grip
      s += P('M72 63 L88 63 L82 90 Q78 93 72 90 L68 78 Z', c.dark);
      s += R(72, 86, 12, 4, 2, c.accent);
      // receiver
      s += R(62, 40, 62, 22, 5, c.body);
      s += R(62, 40, 62, 6, 3, c.accent, 'opacity=".85"');
      s += R(116, 43, 10, 16, 2, c.dark);
      // handguard
      s += R(122, 43, 30, 15, 4, o.wood ? c.wood : c.dark);
      for (var i = 0; i < 3; i++) s += R(126 + i * 8, 47, 4, 6, 1, c.glow, 'opacity=".85"');
      // barrel + muzzle
      s += R(152, 48, len, 6, 2, c.steel);
      if (o.supp) { s += R(tip - 6, 46, 26, 10, 5, c.steel); s += R(tip + 4, 48, 3, 6, 1, c.dark); s += R(tip + 14, 48, 3, 6, 1, c.dark); }
      else { s += R(tip, 45, 12, 12, 3, c.accent); s += R(tip + 8, 48, 4, 6, 1, c.glow); }
      // magazine
      if (o.drum) { s += C(98, 70, 13, c.dark); s += C(98, 70, 5, c.accent); }
      else if (o.mag) s += R(94, 60, 13, 22, 2, c.dark);
      else s += P('M94 60 L108 60 Q110 78 120 88 L106 90 Q96 78 94 60 Z', o.ak ? c.accent : c.dark);
      // top rail + optic
      s += R(68, 34, 56, 5, 2, c.dark);
      for (var t = 0; t < 6; t++) s += R(71 + t * 9, 32, 5, 3, 1, c.steel);
      if (o.scope) {
        s += R(70, 21, 44, 10, 5, c.dark); s += R(112, 19, 8, 14, 3, c.steel);
        s += R(116, 22, 4, 8, 2, o.lens || '#39e6ff');
        s += R(80, 31, 5, 5, 1, c.dark); s += R(100, 31, 5, 5, 1, c.dark);
      } else if (o.holo !== false) {
        s += R(84, 24, 18, 10, 2, c.dark); s += R(86, 26, 14, 2, 1, c.steel);
        s += C(93, 29, 2.2, o.dot || '#ff4d5e');
      }
      if (o.ak) { s += R(158, 38, 4, 10, 1, c.dark); }
      return s;
    };
  }

  function smg(o) {
    return function (c) {
      var len = o.len || 46, tip = 132 + len;
      var s = '';
      s += P('M28 44 L58 46 L58 62 L30 64 Z', c.dark); s += R(26, 42, 6, 22, 2, c.accent);
      s += R(56, 36, 52, 24, 5, c.body); s += R(56, 36, 52, 6, 3, c.accent, 'opacity=".8"');
      s += R(104, 40, 28, 15, 4, c.dark);
      for (var i = 0; i < 2; i++) s += R(108 + i * 9, 43, 4, 8, 1, c.glow, 'opacity=".85"');
      s += R(130, 46, len, 6, 2, c.steel);
      s += R(tip, 43, 10, 11, 3, c.accent); s += R(tip + 6, 46, 4, 5, 1, c.glow);
      s += P('M72 60 L86 60 L82 88 L70 88 Z', c.dark);
      s += R(92, 60, 11, o.magLen || 26, 2, c.dark); s += R(91, 84, 13, 4, 1, c.accent);
      s += R(62, 30, 42, 5, 2, c.dark); s += R(76, 22, 16, 9, 2, c.dark); s += C(84, 26, 2, o.dot || '#ff4d5e');
      if (o.fore) s += P('M112 58 L122 58 L118 72 L110 70 Z', c.dark);
      return s;
    };
  }

  function shotgun(o) {
    return function (c) {
      var len = o.len || 100, tip = 132 + len;
      var s = '';
      s += P('M26 46 L60 40 L60 68 L30 70 Q22 58 26 46 Z', o.stock === false ? 'none' : (o.wood ? c.wood : c.dark));
      if (o.stock !== false) s += R(24, 43, 6, 26, 2, c.dark);
      s += P('M70 62 L86 62 L82 90 L68 88 Z', c.dark);
      s += R(58, 38, 56, 24, 5, c.body); s += R(58, 38, 56, 6, 3, c.accent, 'opacity=".8"');
      if (o.double) {
        s += R(112, 42, len, 8, 3, c.steel); s += R(112, 51, len, 8, 3, c.steel);
        s += R(tip, 40, 10, 21, 3, c.accent);
      } else {
        s += R(112, 43, len, 9, 3, c.steel);
        s += R(112, 55, len + 14, 7, 3, c.dark);
        s += R(118, 50, 34, 12, 4, o.wood ? c.wood : c.dark);
        for (var i = 0; i < 3; i++) s += R(122 + i * 9, 54, 5, 4, 1, c.steel);
        if (o.drum) { s += C(96, 72, 12, c.dark); s += C(96, 72, 4.5, c.accent); }
      }
      s += R(tip + (o.double ? 8 : 0), 45, 9, 12, 3, c.dark); s += C(tip + 11, 42, 2, c.glow);
      // shells on side
      for (var k = 0; k < 3; k++) s += R(64 + k * 8, 66, 5, 10, 2, k % 2 ? c.accent : c.body);
      s += R(70, 34, 46, 5, 2, c.dark);
      return s;
    };
  }

  function sniper(o) {
    return function (c) {
      var len = o.len || 118, tip = 140 + len;
      var s = '';
      s += P('M24 46 L62 42 L62 66 L28 70 Q20 58 24 46 Z', o.wood ? c.wood : c.dark);
      s += R(22, 44, 6, 24, 2, c.accent);
      s += P('M70 62 L84 62 L81 88 L69 88 Z', c.dark);
      s += R(58, 40, 74, 20, 5, c.body); s += R(58, 40, 74, 6, 3, c.accent, 'opacity=".8"');
      s += R(130, 44, 34, 14, 4, o.wood ? c.wood : c.dark);
      s += R(162, 48, len, 6, 2, c.steel);
      s += R(tip, 44, 14, 13, 3, c.accent); s += R(tip + 6, 48, 4, 5, 1, c.glow);
      // big scope
      s += R(66, 17, 58, 12, 6, c.dark); s += R(122, 14, 10, 18, 4, c.steel);
      s += R(128, 18, 4, 10, 2, o.lens || '#39e6ff');
      s += R(78, 29, 6, 11, 2, c.steel); s += R(104, 29, 6, 11, 2, c.steel);
      s += R(92, 11, 6, 6, 2, c.steel);
      // bolt
      s += R(92, 58, 6, 10, 2, c.steel); s += C(98, 68, 3, c.accent);
      // bipod
      s += L(196, 56, 186, 84, c.dark, 3); s += L(196, 56, 206, 84, c.dark, 3);
      // magazine
      if (o.boxMag) s += R(94, 60, 12, 18, 2, c.dark);
      else s += P('M94 60 L106 60 Q106 74 112 80 L102 82 Q96 74 94 60 Z', c.dark);
      return s;
    };
  }

  function pistol(o) {
    return function (c) {
      var len = o.len || 62, tip = 100 + len;
      var s = '';
      s += R(96, 40, 66, 20, 5, c.body);
      s += R(96, 40, 66, 5, 2, c.accent, 'opacity=".85"');
      for (var i = 0; i < 4; i++) s += R(100 + i * 5, 44, 2, 12, 1, c.dark);
      s += R(160, 46, len, 7, 2, c.steel);
      if (o.supp) { s += R(tip - 6, 44, 28, 11, 5, c.steel); s += R(tip + 6, 46, 2, 7, 1, c.dark); }
      else { s += R(tip, 44, 9, 11, 3, c.accent); s += R(tip + 5, 46, 3, 5, 1, c.glow); }
      if (o.revolver) {
        s += C(118, 50, 13, c.steel); s += C(118, 50, 5, c.dark);
        for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2; s += C(118 + Math.cos(a) * 9, 50 + Math.sin(a) * 9, 1.6, c.dark); }
        s += P('M106 36 L114 30 L118 38 Z', c.steel);
      }
      if (o.railPistol) { s += R(130, 32, 40, 4, 2, c.steel); s += R(140, 36, 6, 4, 1, c.glow); s += R(158, 36, 6, 4, 1, c.glow); }
      // grip
      s += P('M100 58 L120 58 L112 96 Q106 100 98 96 L94 78 Z', c.dark);
      s += R(98, 92, 14, 5, 2, c.accent);
      // trigger guard
      s += L(122, 60, 140, 60, c.dark, 2.5); s += L(140, 60, 136, 72, c.dark, 2.5); s += L(136, 72, 122, 70, c.dark, 2.5);
      s += R(152, 34, 5, 6, 1, c.steel);
      if (o.holo) { s += R(132, 24, 16, 9, 2, c.dark); s += C(140, 28, 2, o.dot || '#ff4d5e'); }
      return s;
    };
  }

  function dual() {
    var p = pistol({ len: 56 });
    return function (c) {
      return '<g transform="translate(-30,-10) scale(.82)" opacity=".92">' + p(c) + '</g><g transform="translate(34,16) scale(.86)">' + p(c) + '</g>';
    };
  }

  function melee(kind) {
    return function (c) {
      var s = '';
      if (kind === 'katana' || kind === 'machete' || kind === 'knife' || kind === 'saber') {
        var bl = kind === 'katana' ? 130 : (kind === 'machete' ? 92 : (kind === 'saber' ? 140 : 56));
        var w = kind === 'machete' ? 16 : (kind === 'knife' ? 9 : 8);
        var x0 = 96;
        if (kind === 'saber') {
          s += R(34, 49, 52, 10, 4, c.dark);
          [44, 54, 64, 74].forEach(function (x) { s += R(x, 47, 4, 14, 2, c.accent); });
          s += R(84, 44, 12, 20, 4, c.steel);
          s += R(94, 46, bl, 16, 8, c.glow, 'filter="url(#gl' + c.uid + ')"');
          s += R(96, 50, bl - 6, 8, 4, '#ffffff');
          return s;
        }
        s += R(22, 51, 60, 9, 4, c.dark);
        for (var i = 0; i < 5; i++) s += R(26 + i * 10, 49, 5, 13, 2, i % 2 ? c.accent : c.steel);
        s += R(82, 44, 7, 22, 3, c.accent); // guard
        s += P('M88 ' + (56 - w) + ' L' + (x0 + bl) + ' 50 L' + (x0 + bl + 10) + ' 56 L' + (x0 + bl) + ' ' + (56 + w) + ' L88 ' + (56 + w) + ' Z', c.steel);
        s += L(94, 55 + w - 2, x0 + bl, 56 + w - 3, c.glow, 3);
        s += P('M88 ' + (56 - w) + ' L' + (x0 + bl) + ' 50 L' + (x0 + bl) + ' 52 L88 ' + (56 - w + 2) + ' Z', c.dark, 'opacity=".55"');
        if (kind === 'knife') for (var t = 0; t < 3; t++) s += R(100 + t * 10, 46, 5, 4, 1, c.dark);
        return s;
      }
      if (kind === 'hammer') {
        s += R(20, 52, 128, 8, 4, c.dark);
        [40, 70, 100].forEach(function (x) { s += R(x, 50, 5, 12, 2, c.accent); });
        s += R(140, 30, 34, 52, 8, c.body); s += R(146, 38, 22, 36, 5, c.accent); s += R(158, 42, 8, 28, 3, c.glow);
        return s;
      }
      if (kind === 'axe') {
        s += R(24, 53, 150, 8, 4, c.dark);
        [44, 80, 116].forEach(function (x) { s += R(x, 51, 5, 12, 2, c.accent); });
        s += P('M150 26 Q186 34 194 57 Q186 80 150 88 L154 57 Z', c.body);
        s += P('M150 26 Q186 34 194 57 Q186 80 150 88 L154 57 Z', c.steel, 'opacity=".55"');
        s += P('M186 34 Q198 46 198 57 Q198 68 186 80 L192 57 Z', c.glow);
        s += P('M146 26 Q110 34 102 57 Q110 80 146 88 L142 57 Z', c.body, 'opacity=".8"');
        return s;
      }
      // baseball bat
      s += P('M18 50 L22 50 Q60 52 70 52 L200 36 Q214 44 214 57 Q214 70 200 78 L70 62 Q60 62 22 64 L18 64 Q14 57 18 50 Z', c.wood);
      s += R(18, 49, 10, 16, 4, c.dark);
      s += R(78, 48, 8, 18, 3, c.glow, 'opacity=".85"');
      return s;
    };
  }

  function launcher(kind) {
    return function (c) {
      var s = '';
      if (kind === 'flame') {
        s += R(28, 44, 46, 26, 6, c.dark); s += R(26, 42, 6, 30, 2, c.accent);
        s += R(74, 40, 60, 22, 5, c.body);
        s += R(134, 46, 56, 9, 4, c.steel);
        s += P('M190 42 L212 48 L212 64 L190 70 Z', c.accent); s += C(212, 56, 5, c.glow, 'filter="url(#gl' + c.uid + ')"');
        s += R(44, 70, 26, 18, 8, c.accent); s += R(86, 66, 26, 18, 8, c.dark);
        s += L(120, 62, 132, 86, c.dark, 4);
        return s;
      }
      if (kind === 'gl') {
        s += P('M24 46 L60 42 L60 66 L28 68 Z', c.dark);
        s += R(56, 40, 62, 22, 5, c.body);
        s += C(114, 56, 17, c.dark); s += C(114, 56, 7, c.steel);
        for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2; s += C(114 + Math.cos(a) * 12, 56 + Math.sin(a) * 12, 2.4, c.steel); }
        s += R(130, 48, 56, 12, 4, c.steel); s += R(186, 44, 14, 20, 4, c.accent); s += C(196, 54, 3.4, c.glow);
        s += P('M72 62 L84 62 L80 86 L70 86 Z', c.dark);
        s += R(78, 32, 36, 6, 2, c.dark); s += R(92, 24, 14, 8, 2, c.dark); s += C(99, 28, 2, '#ffe45c');
        return s;
      }
      // RPG / plasma cannon
      s += R(18, 44, 26, 22, 6, c.dark);
      s += R(44, 40, 120, 30, 10, c.body); s += R(44, 40, 120, 7, 4, c.accent, 'opacity=".8"');
      s += R(160, 36, 22, 38, 6, c.dark);
      if (kind === 'plasma') {
        s += C(190, 55, 14, '#6ef2ff', 'filter="url(#gl' + c.uid + ')"'); s += C(190, 55, 7, '#ffffff');
        [70, 92, 114, 136].forEach(function (x) { s += R(x, 38, 6, 34, 3, 'url(#ag' + c.uid + ')'); });
        s += R(60, 26, 44, 7, 3, c.glow);
      } else {
        s += P('M182 46 L206 40 Q214 55 206 70 L182 64 Z', c.steel); s += C(208, 55, 6, c.glow, 'filter="url(#gl' + c.uid + ')"');
      }
      s += P('M74 68 L86 68 L82 90 L72 90 Z', c.dark);
      s += R(118, 68, 8, 16, 3, c.dark);
      return s;
    };
  }

  function energy(kind) {
    return function (c) {
      var s = '';
      if (kind === 'shuriken') {
        for (var i = 0; i < 4; i++) s += P('M120 55 L200 48 L196 55 L200 62 Z', c.steel, 'transform="rotate(' + (i * 90) + ' 120 55)"');
        s += C(120, 55, 12, c.dark); s += C(120, 55, 6, c.glow, 'filter="url(#gl' + c.uid + ')"');
        return s;
      }
      if (kind === 'staff') {
        s += R(20, 52, 150, 8, 4, c.dark);
        [44, 80, 116].forEach(function (x) { s += R(x, 50, 5, 12, 2, c.accent); });
        s += P('M168 34 L214 40 L198 55 L214 70 L168 76 L178 55 Z', c.glow, 'filter="url(#gl' + c.uid + ')"');
        s += P('M174 44 L198 50 L190 55 L198 60 L174 66 Z', '#ffffff', 'opacity=".8"');
        return s;
      }
      if (kind === 'tesla') {
        s += R(30, 46, 46, 20, 5, c.body); s += P('M70 62 L82 62 L78 86 L68 86 Z', c.dark);
        s += R(76, 48, 78, 12, 5, c.steel);
        for (var k = 0; k < 5; k++) { s += R(88 + k * 13, 42, 8, 24, 3, c.accent); s += R(91 + k * 13, 46, 3, 16, 1, '#8be9ff'); }
        s += C(168, 54, 10, '#8be9ff', 'filter="url(#gl' + c.uid + ')"'); s += C(168, 54, 4, '#ffffff');
        return s;
      }
      // plasma rifle / laser / freeze / flare / star blaster / plasma pistol
      var isPistol = kind === 'ppistol';
      if (isPistol) {
        s += R(96, 40, 66, 22, 5, c.body); s += R(160, 46, 34, 8, 3, c.steel);
        [166, 176, 186].forEach(function (x) { s += R(x, 43, 5, 14, 2, c.accent); });
        s += C(196, 50, 5, '#5ff6ff', 'filter="url(#gl' + c.uid + ')"');
        s += P('M100 60 L120 60 L112 98 L98 96 L94 78 Z', c.dark); s += R(98, 92, 14, 5, 2, c.accent);
        s += R(132, 24, 16, 9, 2, c.dark); s += C(140, 28, 2, '#39e6ff');
        return s;
      }
      s += P('M24 46 L62 42 L62 66 L28 68 Z', c.dark);
      s += P('M72 62 L88 62 L82 88 L70 88 Z', c.dark);
      s += R(58, 40, 66, 22, 5, c.body); s += R(58, 40, 66, 6, 3, c.accent, 'opacity=".85"');
      var col = kind === 'freeze' ? '#8fe8ff' : (kind === 'laser' ? '#ff5cf0' : (kind === 'flare' ? '#ff9a2e' : (kind === 'star' ? '#ffe45c' : '#6ef2ff')));
      s += R(122, 46, 60, 10, 5, c.steel);
      for (var i = 0; i < 4; i++) s += R(128 + i * 13, 43, 6, 16, 3, col, 'opacity=".9"');
      if (kind === 'flare') s += P('M182 42 L206 48 L206 64 L182 70 Z', c.accent);
      else s += C(190, 51, 10, col, 'filter="url(#gl' + c.uid + ')"');
      s += R(192, 46, 12, 10, 3, c.dark);
      if (kind === 'star') { for (var p = 0; p < 5; p++) { var a2 = p / 5 * Math.PI * 2; s += L(200, 51, 200 + Math.cos(a2) * 14, 51 + Math.sin(a2) * 14, '#ffe45c', 2.6); } }
      s += P('M92 60 L106 60 Q108 78 118 88 L104 90 Q94 78 92 60 Z', c.dark);
      s += R(68, 34, 50, 5, 2, c.dark); s += R(84, 24, 16, 9, 2, c.dark); s += C(92, 28, 2, col);
      return s;
    };
  }

  function heavy() {
    return function (c) {
      var s = '';
      s += R(24, 46, 24, 22, 6, c.dark);
      s += R(46, 36, 62, 34, 8, c.body); s += R(46, 36, 62, 8, 4, c.accent, 'opacity=".8"');
      // 6 barrels
      for (var b = 0; b < 3; b++) s += R(108, 40 + b * 9, 86, 6, 3, c.steel);
      s += R(124, 34, 10, 42, 4, c.dark); s += R(168, 34, 10, 42, 4, c.dark);
      s += R(192, 36, 12, 38, 4, c.accent); s += C(204, 55, 5, c.glow, 'filter="url(#gl' + c.uid + ')"');
      // drum
      s += C(76, 78, 16, c.dark); s += C(76, 78, 6, c.accent);
      s += R(58, 24, 42, 8, 3, c.dark);
      s += P('M56 70 L68 70 L64 92 L54 92 Z', c.dark);
      return s;
    };
  }

  function rail(op) {
    return function (c) {
      var s = '';
      s += P('M22 46 L60 42 L60 66 L26 68 Z', c.dark);
      s += P('M70 62 L84 62 L80 88 L68 88 Z', c.dark);
      s += R(56, 40, 66, 22, 5, c.body); s += R(56, 40, 66, 6, 3, c.accent, 'opacity=".85"');
      var top = op ? '#ffe45c' : '#7df6ff';
      // quad rails
      s += R(120, 38, 86, 5, 2, c.dark); s += R(120, 58, 86, 5, 2, c.dark);
      s += R(122, 47, 90, 8, 4, c.steel);
      s += R(124, 49, 86, 4, 2, top, 'filter="url(#gl' + c.uid + ')"');
      [140, 164, 188].forEach(function (x) { s += R(x, 38, 6, 28, 3, c.accent); });
      s += R(206, 42, 14, 22, 4, c.dark); s += C(216, 53, 4, top);
      s += R(90, 60, 12, 20, 2, c.dark);
      if (op) { s += R(64, 20, 48, 12, 6, c.dark); s += R(112, 18, 10, 16, 4, c.steel); s += R(118, 21, 4, 10, 2, top); }
      else { s += R(80, 26, 16, 9, 2, c.dark); s += C(88, 30, 2, top); }
      s += R(66, 34, 50, 5, 2, c.dark);
      return s;
    };
  }

  function grenade(kind) {
    return function (c) {
      var s = '';
      var r = kind === 'frag' ? 30 : 34;
      s += C(112, 62, r, kind === 'frag' ? c.body : c.dark);
      s += C(112, 62, r - 6, 'none', 'stroke="' + c.accent + '" stroke-width="4"');
      s += R(102, 22, 20, 12, 4, c.dark); s += R(96, 18, 36, 8, 4, c.steel); s += R(130, 14, 8, 18, 3, c.steel);
      s += C(142, 14, 5, c.glow, 'filter="url(#gl' + c.uid + ')"');
      if (kind === 'frag') { s += C(112, 62, 10, c.glow, 'opacity=".9" filter="url(#gl' + c.uid + ')"'); }
      if (kind === 'blackhole') { s += C(112, 62, 15, '#b26bff', 'filter="url(#gl' + c.uid + ')"'); s += C(112, 62, 6, '#150826'); }
      if (kind === 'annihilator') {
        s += R(78, 58, 68, 8, 4, c.accent); s += R(108, 30, 8, 64, 4, c.accent);
        s += C(112, 62, 10, '#c6ff3c', 'filter="url(#gl' + c.uid + ')"');
      }
      return s;
    };
  }

  function bow(scope) {
    return function (c) {
      var s = '';
      if (scope) {
        // crossbow
        s += R(30, 48, 92, 14, 5, c.dark); s += R(60, 60, 12, 20, 3, c.dark);
        s += P('M120 44 Q150 30 186 34 Q156 44 132 56 Z', c.accent);
        s += P('M120 66 Q150 80 186 76 Q156 66 132 54 Z', c.accent);
        s += L(186, 34, 186, 76, c.glow, 2);
        s += R(122, 53, 70, 4, 2, c.steel); s += R(190, 50, 10, 10, 3, c.glow);
        s += R(78, 36, 30, 6, 2, c.dark); s += C(90, 32, 2.4, '#ffd34d');
        return s;
      }
      // bow
      s += P('M70 20 Q150 55 70 90', 'none', 'stroke="' + c.body + '" stroke-width="9" stroke-linecap="round"');
      s += P('M70 20 Q150 55 70 90', 'none', 'stroke="' + c.accent + '" stroke-width="3" stroke-linecap="round"');
      s += L(70, 22, 70, 88, c.glow, 2);
      s += L(40, 55, 186, 55, c.steel, 4);
      s += P('M186 55 L204 48 L198 55 L204 62 Z', c.glow, 'filter="url(#gl' + c.uid + ')"');
      s += R(52, 50, 14, 10, 3, c.dark);
      return s;
    };
  }

  SPEC = {
    ar: rifle({ len: 92, holo: true, dot: '#ff4d5e' }),
    burst: rifle({ len: 96, holo: true, dot: '#ffd34d' }),
    tac_ar: rifle({ len: 100, scope: true, lens: '#39e6ff' }),
    carbine: rifle({ len: 88, holo: true, dot: '#39e6ff' }),
    scout: rifle({ len: 104, scope: true, lens: '#ffd34d', wood: true }),
    ak: rifle({ len: 94, ak: true, wood: true, holo: false }),
    lmg: rifle({ len: 118, drum: true, holo: true, dot: '#ffd34d' }),
    smg: smg({ len: 44, fore: true }),
    p90: smg({ len: 54, magLen: 20 }),
    ump: smg({ len: 52, fore: true }),
    vector: smg({ len: 48, magLen: 32, dot: '#39e6ff' }),
    shotgun: shotgun({ len: 100, wood: true }),
    auto_shot: shotgun({ len: 98, drum: true }),
    db: shotgun({ len: 94, double: true, wood: true }),
    pump: shotgun({ len: 108, wood: true }),
    sawed: shotgun({ len: 56, stock: false, wood: true }),
    striker: shotgun({ len: 96, drum: true }),
    sniper: sniper({ len: 122, wood: true, lens: '#39e6ff' }),
    sniper_auto: sniper({ len: 114, boxMag: true, lens: '#ff5c6c' }),
    hunting: sniper({ len: 118, wood: true, lens: '#ffd34d' }),
    crossbow: bow(true),
    bow: bow(false),
    pistol: pistol({ len: 60 }),
    silenced: pistol({ len: 74, supp: true }),
    deagle: pistol({ len: 84 }),
    revolver: pistol({ len: 74, revolver: true }),
    dual: dual(),
    rail_pistol: pistol({ len: 88, railPistol: true }),
    katana: melee('katana'),
    knife: melee('knife'),
    machete: melee('machete'),
    hammer: melee('hammer'),
    axe: melee('axe'),
    baseball: melee('bat'),
    grenade: grenade('frag'),
    rpg: launcher('rpg'),
    plasma_rpg: launcher('plasma'),
    gl: launcher('gl'),
    flamethrower: launcher('flame'),
    plasma: energy('plasma'),
    laser: energy('laser'),
    freeze: energy('freeze'),
    flare: energy('flare'),
    ice_staff: energy('staff'),
    shuriken: energy('shuriken'),
    tesla: energy('tesla'),
    minigun: heavy(),
    railgun: rail(false),
    op_railgun: rail(true),
    op_orbital_laser: rail(true),
    op_mega_launcher: launcher('plasma'),
    op_gold_minigun: heavy(),
    op_lightsaber: melee('saber'),
    op_blackhole_grenade: grenade('blackhole'),
    op_annihilator: grenade('annihilator'),
    op_plasma_pistol: energy('ppistol'),
    op_star_blaster: energy('star')
  };

  RA.WeaponArt = {
    has: function (wid) { return !!SPEC[wid]; },
    svg: function (wid, skin, opts) {
      opts = opts || {};
      var fn = SPEC[wid];
      if (!fn) return '';
      var uid = 'wa' + (++UID);
      skin = skin || (RA.SKIN_BY_ID && RA.SKIN_BY_ID.classic) || { dark: '#2b3444', body: '#4a596e', accent: '#93abc6', glow: '#cfe6ff' };
      var c = {
        uid: uid, dark: skin.dark, body: skin.body, accent: skin.accent, glow: skin.glow,
        steel: mix(skin.accent, '#ffffff', 0.55), wood: mix(skin.dark, '#a06a38', 0.72)
      };
      var cls = opts.cls || 'wa-svg';
      var body = fn(c);
      return '<svg class="' + cls + '" viewBox="0 0 240 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<defs>' +
        '<linearGradient id="ag' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.dark + '"/><stop offset=".5" stop-color="' + c.accent + '"/><stop offset="1" stop-color="' + c.dark + '"/></linearGradient>' +
        '<linearGradient id="bg' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(c.body, '#ffffff', 0.18) + '"/><stop offset="1" stop-color="' + c.dark + '"/></linearGradient>' +
        '<filter id="gl' + uid + '" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
        '</defs>' +
        '<ellipse cx="120" cy="98" rx="82" ry="6" fill="' + c.glow + '" opacity=".14"/>' +
        body +
        '</svg>';
    }
  };
})(window.RA);
