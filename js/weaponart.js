/* RIVALS ARENA — v21.0 ARMORY WEAPON ART (js/weaponart.js)
   RIVALS-style crisp side-profile SVG illustrations for all 57 weapons: two-tone receivers (bright top highlight
   + dark chassis), rails, muzzle brakes, optics with tinted lenses, magazines, stocks, blades with edge glow —
   tinted live by the equipped skin palette (dark / body / accent / glow). RA.WeaponArt.svg(wid, skin, opts) → markup. */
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

  /* shared detail bits */
  function railTop(x0, x1, y, c, n) {
    var s = R(x0, y, x1 - x0, 5, 2, c.dark), len = x1 - x0, k = n || 7;
    for (var i = 0; i < k; i++) s += R(x0 + 3 + i * (len - 4) / k, y - 2, (len - 6) / k * 0.55, 3, 1, c.hi);
    return s;
  }
  function brakeAt(x, y, c, glow) {
    return R(x, y - 1, 12, 12, 3, c.dark) + R(x + 2, y + 1, 3, 8, 1, c.hi) + R(x + 7, y + 1, 3, 8, 1, c.hi) + R(x + 11, y + 2, 4, 6, 2, glow || c.glow);
  }
  function magDetail(x, y, w, h, c, curved) {
    if (curved) return P('M' + x + ' ' + y + ' L' + (x + w) + ' ' + y + ' Q' + (x + w + 2) + ' ' + (y + h * 0.6) + ' ' + (x + w + 10) + ' ' + (y + h) + ' L' + (x + w - 6) + ' ' + (y + h + 2) + ' Q' + (x + 1) + ' ' + (y + h * 0.62) + ' ' + x + ' ' + y + ' Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(x + w - 7, y + h, 14, 4, 2, c.accent);
    return R(x, y, w, h, 2, c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(x + 1, y + h - 4, w - 2, 4, 2, c.accent) + R(x + w * 0.3, y + 4, 2, h - 10, 1, c.body, 'opacity=".7"');
  }

  function rifle(o) {
    return function (c) {
      var len = o.len || 95, base = 150, tip = base + len;
      var s = '';
      // stock: adjustable tube + cheek rest + buttpad
      if (o.stock !== false) {
        s += P('M28 46 L64 41 L64 66 L30 69 Q24 58 28 46 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
        s += R(26, 44, 6, 26, 2, c.accent);
        s += R(44, 36, 22, 5, 2, c.body);           // cheek rail
        s += R(30, 60, 28, 5, 2, o.wood ? c.wood : c.hi, 'opacity=".8"');
      }
      // grip + trigger guard
      s += P('M72 63 L88 63 L82 90 Q78 93 72 90 L68 78 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(72, 86, 12, 4, 2, c.accent);
      s += L(88, 70, 102, 70, c.dark, 2.5) + L(102, 70, 100, 80, c.dark, 2.5) + L(100, 80, 88, 78, c.dark, 2.5);
      // two-tone receiver: dark chassis + bright upper shell + top deck
      s += R(62, 42, 64, 21, 5, c.dark);
      s += R(62, 40, 64, 12, 4, c.body);
      s += R(63, 41, 62, 4, 2, c.hi, 'opacity=".9"');
      s += R(116, 44, 10, 17, 2, c.hi, 'opacity=".85"');   // ejection port block
      s += R(84, 53, 7, 4, 1, c.accent);                    // bolt catch
      s += R(72, 56, 6, 6, 1, c.hi, 'opacity=".8"');        // selector
      s += P('M64 60 L92 60 L94 68 L64 68 Z', c.dark);       // magwell
      // handguard (wood or bright shroud with vent slots)
      s += R(122, 43, 30, 15, 4, o.wood ? c.wood : c.body, 'stroke="' + c.hi + '" stroke-width="1"');
      for (var i = 0; i < 3; i++) s += R(126 + i * 8, 47, 4, 6, 1, o.wood ? c.accent : c.glow, 'opacity=".9"');
      s += R(122, 42, 30, 2, 1, c.hi, 'opacity=".7"');
      // barrel + gas block + muzzle
      s += R(152, 47, len, 7, 2, c.steel);
      s += R(152, 47, len, 2, 1, c.hi, 'opacity=".8"');
      s += R(160, 43, 8, 10, 2, c.dark);                    // gas block
      if (o.supp) { s += R(tip - 6, 45, 27, 12, 5, c.body, 'stroke="' + c.hi + '" stroke-width="1"'); s += R(tip + 4, 47, 3, 8, 1, c.dark); s += R(tip + 14, 47, 3, 8, 1, c.dark); }
      else s += brakeAt(tip, 45, c, o.glow);
      // magazine (curved / straight / drum)
      if (o.drum) { s += C(98, 70, 14, c.dark, 'stroke="' + c.hi + '" stroke-width="1"'); s += C(98, 70, 6, c.accent); s += C(98, 70, 2, c.glow); }
      else if (o.mag) s += magDetail(94, 60, 13, 22, c, false);
      else s += magDetail(93, 60, 14, 26, c, true) + (o.ak ? '' : '');
      // top rail teeth + optic
      s += railTop(68, 120, 35, c, 6);
      if (o.scope) {
        s += R(68, 20, 44, 11, 5, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
        s += R(66, 17, 9, 17, 3, c.body); s += R(112, 18, 10, 15, 3, c.body); s += R(120, 15, 8, 21, 3, c.dark);
        s += R(124, 20, 4, 11, 2, o.lens || '#39e6ff');
        s += R(84, 29, 5, 6, 1, c.hi); s += R(102, 29, 5, 6, 1, c.hi);
        s += R(88, 11, 6, 6, 2, c.hi);
      } else if (o.holo !== false) {
        s += R(82, 25, 20, 9, 2, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
        s += R(84, 21, 4, 14, 1, c.body); s += R(96, 21, 4, 14, 1, c.body);
        s += R(87, 26, 10, 3, 1, c.glow, 'opacity=".85"');
        s += C(93, 29, 2.4, o.dot || '#ff4d5e');
      } else {
        s += R(70, 30, 8, 6, 2, c.dark) + R(116, 29, 6, 7, 2, c.dark) + R(118, 27, 2, 5, 1, c.accent);
      }
      if (o.ak) s += R(158, 37, 4, 11, 1, c.dark);
      // under-barrel angled grip
      if (o.afg) s += P('M134 57 L146 57 L140 72 L131 70 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      return s;
    };
  }

  function smg(o) {
    return function (c) {
      var len = o.len || 46, tip = 132 + len;
      var s = '';
      s += P('M28 44 L58 46 L58 62 L30 64 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"'); s += R(26, 42, 6, 22, 2, c.accent);
      s += R(56, 40, 52, 20, 5, c.dark) + R(56, 36, 52, 12, 4, c.body) + R(57, 37, 50, 3, 1, c.hi, 'opacity=".9"');
      s += R(100, 41, 9, 14, 2, c.hi, 'opacity=".85"');
      s += R(104, 40, 28, 15, 4, c.body, 'stroke="' + c.hi + '" stroke-width="1"');
      for (var i = 0; i < 3; i++) s += R(108 + i * 8, 43, 4, 8, 1, c.glow, 'opacity=".9"');
      s += R(130, 46, len, 6, 2, c.steel) + R(130, 46, len, 2, 1, c.hi, 'opacity=".8"');
      s += brakeAt(tip, 43, c, o.glow);
      s += P('M72 60 L86 60 L82 88 L70 88 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += magDetail(92, 60, 12, o.magLen || 26, c, false);
      s += railTop(62, 104, 31, c, 5);
      s += R(76, 22, 16, 9, 2, c.dark) + R(78, 19, 3, 12, 1, c.body) + R(87, 19, 3, 12, 1, c.body) + C(84, 26, 2.2, o.dot || '#ff4d5e');
      if (o.fore) s += P('M112 58 L122 58 L118 72 L110 70 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(160, 38, 8, 20, 2, c.dark) + R(166, 41, 3, 14, 1, c.accent);
      return s;
    };
  }

  function shotgun(o) {
    return function (c) {
      var len = o.len || 100, tip = 132 + len;
      var s = '';
      s += P('M26 46 L60 40 L60 68 L30 70 Q22 58 26 46 Z', o.stock === false ? 'none' : (o.wood ? c.wood : c.dark), 'stroke="' + c.hi + '" stroke-width="1"');
      if (o.stock !== false) s += R(24, 43, 6, 26, 2, c.dark) + R(40, 36, 20, 5, 2, c.hi, 'opacity=".7"');
      s += P('M70 62 L86 62 L82 90 L68 88 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(58, 40, 56, 22, 5, c.dark) + R(58, 37, 56, 12, 4, c.body) + R(59, 38, 54, 3, 1, c.hi, 'opacity=".9"');
      s += R(104, 42, 8, 14, 2, c.hi, 'opacity=".85"');
      if (o.double) {
        s += R(112, 42, len, 8, 3, c.steel) + R(112, 51, len, 8, 3, c.steel);
        s += R(112, 42, len, 2, 1, c.hi, 'opacity=".8"') + R(112, 51, len, 2, 1, c.hi, 'opacity=".6"');
        s += R(tip, 40, 11, 21, 3, c.dark) + R(tip + 9, 42, 3, 17, 1, o.glow || c.glow);
      } else {
        s += R(112, 43, len, 9, 3, c.steel) + R(112, 43, len, 2, 1, c.hi, 'opacity=".8"');
        s += R(112, 55, len + 14, 7, 3, c.dark);
        s += R(118, 49, 36, 14, 4, o.wood ? c.wood : c.body, 'stroke="' + c.hi + '" stroke-width="1"');
        for (var i = 0; i < 4; i++) s += R(122 + i * 8, 53, 4, 5, 1, o.wood ? c.accent : c.glow);
        s += R(112, 43, len + 4, 2, 1, c.dark, 'opacity=".55"');   // heat shield rib
        if (o.drum) { s += C(96, 72, 13, c.dark, 'stroke="' + c.hi + '" stroke-width="1"'); s += C(96, 72, 5, c.accent); s += C(96, 72, 2, c.glow); }
      }
      s += R(tip + (o.double ? 9 : 0), 45, 9, 12, 3, c.dark) + C(tip + 11 + (o.double ? 8 : 0), 42, 2, c.glow);
      // shell holder on receiver
      for (var k = 0; k < 3; k++) s += R(64 + k * 8, 65, 5, 11, 2, k % 2 ? c.accent : c.body, 'stroke="' + c.hi + '" stroke-width=".8"');
      s += railTop(68, 112, 33, c, 5);
      return s;
    };
  }

  function sniper(o) {
    return function (c) {
      var len = o.len || 118, tip = 140 + len;
      var s = '';
      s += P('M24 46 L62 42 L62 66 L28 70 Q20 58 24 46 Z', o.wood ? c.wood : c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(22, 44, 6, 24, 2, c.accent);
      s += R(36, 47, 24, 7, 3, o.wood ? c.body : c.hi, 'opacity=".7"');   // cheek rest
      s += P('M70 62 L84 62 L81 88 L69 88 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(58, 42, 74, 19, 5, c.dark) + R(58, 39, 74, 11, 4, c.body) + R(59, 40, 72, 3, 1, c.hi, 'opacity=".9"');
      s += R(120, 44, 9, 13, 2, c.hi, 'opacity=".85"');
      s += R(130, 44, 34, 14, 4, o.wood ? c.wood : c.body, 'stroke="' + c.hi + '" stroke-width="1"');
      for (var f = 0; f < 3; f++) s += R(136 + f * 9, 48, 4, 5, 1, o.wood ? c.accent : c.glow, 'opacity=".85"');
      s += R(162, 48, len, 6, 2, c.steel) + R(162, 48, len, 2, 1, c.hi, 'opacity=".75"');
      s += brakeAt(tip, 45, c, o.glow);
      // big scope with sun shade + turrets + tinted lens
      s += R(64, 16, 60, 13, 6, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(62, 18, 7, 9, 3, c.body) + R(122, 13, 12, 19, 4, c.body) + R(132, 11, 8, 23, 3, c.dark);
      s += R(138, 15, 4, 15, 2, o.lens || '#39e6ff');
      s += R(76, 29, 7, 12, 2, c.hi) + R(104, 29, 7, 12, 2, c.hi);
      s += R(92, 9, 7, 7, 2, c.hi) + R(92, 30, 6, 5, 1, c.accent);
      // bolt handle
      s += R(92, 57, 7, 10, 2, c.hi) + C(99, 68, 3.2, c.accent);
      // bipod
      s += L(196, 56, 186, 84, c.dark, 3) + L(196, 56, 206, 84, c.dark, 3) + R(190, 52, 13, 5, 2, c.hi);
      // magazine
      if (o.boxMag) s += magDetail(92, 61, 13, 19, c, false);
      else s += magDetail(92, 61, 14, 22, c, true);
      return s;
    };
  }

  function pistol(o) {
    return function (c) {
      var len = o.len || 62, tip = 100 + len;
      var s = '';
      // bright slide + dark frame + accessory rail
      s += R(96, 43, 66, 17, 4, c.dark);
      s += R(96, 39, 66, 12, 4, c.body);
      s += R(97, 40, 64, 3, 1, c.hi, 'opacity=".95"');
      for (var i = 0; i < 5; i++) s += R(99 + i * 5, 43, 2, 9, 1, c.dark, 'opacity=".8"');
      s += R(150, 40, 8, 9, 2, c.hi, 'opacity=".9"');   // ejection port
      s += R(98, 58, 46, 5, 2, c.hi, 'opacity=".75"');  // rail
      s += R(160, 46, len, 7, 2, c.steel) + R(160, 46, len, 2, 1, c.hi, 'opacity=".75"');
      if (o.supp) { s += R(tip - 6, 43, 29, 13, 5, c.body, 'stroke="' + c.hi + '" stroke-width="1"'); s += R(tip + 4, 45, 2, 9, 1, c.dark); s += R(tip + 14, 45, 2, 9, 1, c.dark); }
      else s += brakeAt(tip, 43, c, o.glow);
      if (o.revolver) {
        s += C(118, 50, 14, c.body, 'stroke="' + c.hi + '" stroke-width="1.5"') + C(118, 50, 5, c.dark);
        for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2; s += C(118 + Math.cos(a) * 9.5, 50 + Math.sin(a) * 9.5, 1.8, c.dark); }
        s += P('M106 36 L114 29 L119 38 Z', c.hi);
        s += R(150, 42, len - 24, 4, 2, c.dark);   // vent rib
      }
      if (o.railPistol) {
        s += R(130, 31, 42, 5, 2, c.dark) + R(140, 28, 7, 6, 2, c.glow) + R(158, 28, 7, 6, 2, c.glow);
        s += R(144, 50, 30, 3, 1, c.hi, 'opacity=".7"');
      }
      // grip: tape panel + base plate
      s += P('M100 58 L120 58 L112 96 Q106 100 98 96 L94 78 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += P('M101 64 L117 64 L111 90 L101 90 Z', c.body, 'opacity=".55"');
      s += R(97, 92, 15, 5, 2, c.accent);
      // trigger guard
      s += L(122, 60, 140, 60, c.dark, 2.5) + L(140, 60, 136, 72, c.dark, 2.5) + L(136, 72, 122, 70, c.dark, 2.5) + L(128, 62, 130, 69, c.accent, 2);
      s += R(152, 33, 5, 6, 1, c.hi) + R(100, 33, 5, 6, 1, c.hi);
      if (o.holo) { s += R(130, 23, 18, 10, 2, c.dark) + R(132, 20, 3, 13, 1, c.body) + R(143, 20, 3, 13, 1, c.body) + C(139, 28, 2.2, o.dot || '#ff4d5e'); }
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
        var w = kind === 'machete' ? 16 : (kind === 'knife' ? 9 : 9);
        var x0 = 96;
        if (kind === 'saber') {
          s += R(34, 49, 52, 10, 4, c.dark) + R(34, 49, 52, 3, 2, c.hi, 'opacity=".7"');
          [44, 54, 64, 74].forEach(function (x) { s += R(x, 47, 4, 14, 2, c.accent); });
          s += R(84, 44, 12, 20, 4, c.hi);
          s += R(94, 46, bl, 16, 8, c.glow, 'filter="url(#gl' + c.uid + ')"');
          s += R(96, 50, bl - 6, 8, 4, '#ffffff');
          return s;
        }
        // wrapped handle + tsuba + habaki
        s += R(22, 51, 60, 9, 4, c.dark);
        for (var i = 0; i < 5; i++) s += R(26 + i * 10, 49, 5, 13, 2, i % 2 ? c.accent : c.tape, 'stroke="' + c.hi + '" stroke-width=".6"');
        s += C(22, 55.5, 3, c.hi);
        s += R(82, 42, 6, 26, 3, c.hi) + R(88, 50, 8, 11, 2, c.accent);
        // blade with bright spine + glowing edge
        var d = 'M96 ' + (56 - w) + ' L' + (x0 + bl) + ' 50 L' + (x0 + bl + 10) + ' 56 L' + (x0 + bl) + ' ' + (56 + w) + ' L96 ' + (56 + w) + ' Z';
        s += P(d, c.steel);
        s += P('M96 ' + (56 - w) + ' L' + (x0 + bl) + ' 50 L' + (x0 + bl + 10) + ' 56 L96 ' + (56 - w + 3) + ' Z', '#ffffff', 'opacity=".45"');
        s += L(98, 55 + w - 2, x0 + bl, 56 + w - 3, c.glow, 3);
        if (kind === 'knife') {
          for (var t = 0; t < 4; t++) s += R(100 + t * 9, 45, 5, 4, 1, c.dark);
          s += P('M' + (x0 + bl - 8) + ' 46 L' + (x0 + bl + 10) + ' 56 L' + (x0 + bl - 6) + ' 65 Z', c.dark, 'opacity=".5"');
        }
        if (kind === 'machete') s += P('M' + (x0 + bl - 34) + ' 40 L' + (x0 + bl + 10) + ' 56 L' + (x0 + bl - 34) + ' 56 Z', c.dark, 'opacity=".4"');
        return s;
      }
      if (kind === 'hammer') {
        s += R(20, 52, 128, 8, 4, c.dark) + R(20, 52, 128, 2, 1, c.hi, 'opacity=".7"');
        [40, 70, 100].forEach(function (x) { s += R(x, 50, 5, 12, 2, c.accent); });
        s += R(140, 30, 34, 52, 8, c.body, 'stroke="' + c.hi + '" stroke-width="1.2"') + R(146, 38, 22, 36, 5, c.accent) + R(158, 42, 8, 28, 3, c.glow);
        s += R(140, 30, 34, 6, 3, c.hi, 'opacity=".6"');
        return s;
      }
      if (kind === 'axe') {
        s += R(24, 53, 150, 8, 4, c.dark) + R(24, 53, 150, 2, 1, c.hi, 'opacity=".7"');
        [44, 80, 116].forEach(function (x) { s += R(x, 51, 5, 12, 2, c.accent); });
        s += P('M150 26 Q186 34 194 57 Q186 80 150 88 L154 57 Z', c.body);
        s += P('M150 26 Q186 34 194 57 Q186 80 150 88 L154 57 Z', c.steel, 'opacity=".55"');
        s += P('M186 34 Q198 46 198 57 Q198 68 186 80 L192 57 Z', c.glow);
        s += P('M146 26 Q110 34 102 57 Q110 80 146 88 L142 57 Z', c.body, 'opacity=".8"');
        s += P('M150 30 Q180 37 186 56 Q160 44 152 56 Z', '#ffffff', 'opacity=".3"');
        return s;
      }
      // baseball bat
      s += P('M18 50 L22 50 Q60 52 70 52 L200 36 Q214 44 214 57 Q214 70 200 78 L70 62 Q60 62 22 64 L18 64 Q14 57 18 50 Z', c.wood);
      s += P('M76 52 L198 40 Q206 46 206 55 L78 56 Z', '#ffffff', 'opacity=".22"');
      s += R(18, 49, 10, 16, 4, c.dark) + R(78, 48, 8, 18, 3, c.glow, 'opacity=".85"');
      return s;
    };
  }

  function launcher(kind) {
    return function (c) {
      var s = '';
      if (kind === 'flame') {
        s += R(28, 44, 46, 26, 6, c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(26, 42, 6, 30, 2, c.accent);
        s += R(74, 44, 60, 18, 5, c.dark) + R(74, 40, 60, 9, 4, c.body) + R(75, 41, 58, 3, 1, c.hi, 'opacity=".9"');
        s += R(134, 46, 56, 9, 4, c.steel) + R(134, 46, 56, 2, 1, c.hi, 'opacity=".7"');
        s += P('M190 42 L212 48 L212 64 L190 70 Z', c.accent) + C(212, 56, 5, c.glow, 'filter="url(#gl' + c.uid + ')"');
        s += R(44, 70, 26, 18, 8, c.accent, 'stroke="' + c.hi + '" stroke-width="1"') + R(86, 66, 26, 18, 8, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
        s += L(120, 62, 132, 86, c.dark, 4) + R(64, 34, 26, 6, 2, c.dark) + C(77, 30, 2.4, '#ff9a2e');
        return s;
      }
      if (kind === 'gl') {
        s += P('M24 46 L60 42 L60 66 L28 68 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
        s += R(56, 42, 62, 19, 5, c.dark) + R(56, 38, 62, 11, 4, c.body) + R(57, 39, 60, 3, 1, c.hi, 'opacity=".9"');
        s += C(114, 56, 17, c.dark, 'stroke="' + c.hi + '" stroke-width="1.4"') + C(114, 56, 7, c.accent);
        for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2; s += C(114 + Math.cos(a) * 12, 56 + Math.sin(a) * 12, 2.6, c.hi); }
        s += R(130, 48, 56, 12, 4, c.steel) + R(186, 44, 14, 20, 4, c.accent) + C(196, 54, 3.6, c.glow);
        s += P('M72 62 L84 62 L80 86 L70 86 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
        s += railTop(78, 112, 32, c, 4) + R(92, 23, 14, 9, 2, c.dark) + C(99, 27, 2.2, '#ffe45c');
        return s;
      }
      // RPG / plasma cannon
      s += R(18, 44, 26, 22, 6, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(44, 44, 120, 22, 10, c.dark) + R(44, 40, 120, 12, 5, c.body) + R(45, 41, 118, 3, 1, c.hi, 'opacity=".9"');
      s += R(160, 36, 22, 38, 6, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      if (kind === 'plasma') {
        s += C(190, 55, 14, '#6ef2ff', 'filter="url(#gl' + c.uid + ')"') + C(190, 55, 7, '#ffffff');
        [70, 92, 114, 136].forEach(function (x) { s += R(x, 38, 6, 34, 3, 'url(#ag' + c.uid + ')'); });
        s += R(60, 24, 44, 8, 3, c.glow) + R(60, 24, 44, 2, 1, '#ffffff', 'opacity=".6"');
      } else {
        s += P('M182 46 L206 40 Q214 55 206 70 L182 64 Z', c.steel) + C(208, 55, 6, c.glow, 'filter="url(#gl' + c.uid + ')"');
        s += R(70, 40, 4, 30, 2, c.accent) + R(118, 40, 4, 30, 2, c.accent);
      }
      s += P('M74 68 L86 68 L82 90 L72 90 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(118, 68, 8, 16, 3, c.dark);
      s += R(96, 26, 30, 6, 2, c.dark) + C(111, 23, 2.4, '#ffd34d');
      return s;
    };
  }

  function energy(kind) {
    return function (c) {
      var s = '';
      if (kind === 'shuriken') {
        for (var i = 0; i < 4; i++) s += P('M120 55 L200 47 L196 55 L200 63 Z', c.steel, 'transform="rotate(' + (i * 90) + ' 120 55)" stroke="' + c.hi + '" stroke-width=".8"');
        s += C(120, 55, 12, c.dark) + C(120, 55, 6, c.glow, 'filter="url(#gl' + c.uid + ')"') + C(120, 55, 2.4, '#ffffff');
        return s;
      }
      if (kind === 'staff') {
        s += R(20, 52, 150, 8, 4, c.dark) + R(20, 52, 150, 2, 1, c.hi, 'opacity=".7"');
        [44, 80, 116].forEach(function (x) { s += R(x, 50, 5, 12, 2, c.accent); });
        s += P('M168 34 L214 40 L198 55 L214 70 L168 76 L178 55 Z', c.glow, 'filter="url(#gl' + c.uid + ')"');
        s += P('M174 44 L198 50 L190 55 L198 60 L174 66 Z', '#ffffff', 'opacity=".8"');
        return s;
      }
      if (kind === 'tesla') {
        s += R(30, 46, 46, 20, 5, c.body, 'stroke="' + c.hi + '" stroke-width="1"') + P('M70 62 L82 62 L78 86 L68 86 Z', c.dark);
        s += R(76, 48, 78, 12, 5, c.steel);
        for (var k = 0; k < 5; k++) { s += R(88 + k * 13, 42, 8, 24, 3, c.accent) + R(91 + k * 13, 46, 3, 16, 1, '#8be9ff'); }
        s += C(168, 54, 10, '#8be9ff', 'filter="url(#gl' + c.uid + ')"') + C(168, 54, 4, '#ffffff');
        s += R(52, 34, 28, 6, 2, c.dark) + C(66, 30, 2.4, '#8be9ff');
        return s;
      }
      // plasma rifle / laser / freeze / flare / star blaster / plasma pistol
      var isPistol = kind === 'ppistol';
      if (isPistol) {
        s += R(96, 42, 66, 18, 5, c.dark) + R(96, 38, 66, 12, 4, c.body) + R(97, 39, 64, 3, 1, c.hi, 'opacity=".9"');
        s += R(160, 45, 34, 9, 3, c.steel);
        [166, 176, 186].forEach(function (x) { s += R(x, 42, 5, 15, 2, c.accent); });
        s += C(196, 50, 5, '#5ff6ff', 'filter="url(#gl' + c.uid + ')"');
        s += P('M100 60 L120 60 L112 98 L98 96 L94 78 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(98, 92, 14, 5, 2, c.accent);
        s += R(132, 24, 16, 9, 2, c.dark) + C(140, 28, 2.2, '#39e6ff');
        return s;
      }
      s += P('M24 46 L62 42 L62 66 L28 68 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += P('M72 62 L88 62 L82 88 L70 88 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(58, 42, 66, 19, 5, c.dark) + R(58, 38, 66, 12, 4, c.body) + R(59, 39, 64, 3, 1, c.hi, 'opacity=".9"');
      var col = kind === 'freeze' ? '#8fe8ff' : (kind === 'laser' ? '#ff5cf0' : (kind === 'flare' ? '#ff9a2e' : (kind === 'star' ? '#ffe45c' : '#6ef2ff')));
      s += R(122, 46, 60, 10, 5, c.steel);
      for (var i = 0; i < 4; i++) s += R(128 + i * 13, 42, 6, 18, 3, col, 'opacity=".95" filter="url(#gl' + c.uid + ')"');
      if (kind === 'flare') s += P('M182 42 L206 48 L206 64 L182 70 Z', c.accent) + C(206, 56, 4, col, 'filter="url(#gl' + c.uid + ')"');
      else s += C(190, 51, 10, col, 'filter="url(#gl' + c.uid + ')"') + C(190, 51, 4, '#ffffff');
      s += R(192, 46, 12, 10, 3, c.dark);
      if (kind === 'star') { for (var p = 0; p < 5; p++) { var a2 = p / 5 * Math.PI * 2; s += L(200, 51, 200 + Math.cos(a2) * 15, 51 + Math.sin(a2) * 15, '#ffe45c', 2.6); } }
      s += magDetail(92, 60, 13, 24, c, true);
      s += railTop(68, 118, 33, c, 5);
      s += R(82, 25, 20, 9, 2, c.dark) + R(84, 21, 3, 13, 1, c.body) + R(97, 21, 3, 13, 1, c.body) + C(92, 28, 2.2, col);
      return s;
    };
  }

  function heavy() {
    return function (c) {
      var s = '';
      s += R(24, 46, 24, 22, 6, c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(46, 40, 62, 28, 8, c.dark) + R(46, 36, 62, 14, 6, c.body) + R(47, 37, 60, 3, 1, c.hi, 'opacity=".9"');
      // 3 visible barrels of the 6-barrel cluster + clamps
      for (var b = 0; b < 3; b++) { s += R(108, 40 + b * 9, 86, 6, 3, c.steel) + R(108, 40 + b * 9, 86, 2, 1, c.hi, 'opacity=".7"'); }
      s += R(124, 34, 10, 42, 4, c.accent) + R(168, 34, 10, 42, 4, c.accent);
      s += R(192, 36, 12, 38, 4, c.dark) + C(204, 55, 5, c.glow, 'filter="url(#gl' + c.uid + ')"');
      // ammo drum + feed chute
      s += C(76, 78, 16, c.dark, 'stroke="' + c.hi + '" stroke-width="1.2"') + C(76, 78, 6, c.accent) + C(76, 78, 2.4, c.glow);
      s += R(92, 70, 18, 6, 2, c.hi, 'opacity=".8"');
      s += railTop(58, 104, 29, c, 5) + R(70, 20, 16, 9, 2, c.dark) + C(78, 24, 2.2, '#ffd34d');
      s += P('M56 70 L68 70 L64 92 L54 92 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      return s;
    };
  }

  function rail(op) {
    return function (c) {
      var s = '';
      s += P('M22 46 L60 42 L60 66 L26 68 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += P('M70 62 L84 62 L80 88 L68 88 Z', c.dark, 'stroke="' + c.hi + '" stroke-width="1"');
      s += R(56, 42, 66, 19, 5, c.dark) + R(56, 38, 66, 12, 4, c.body) + R(57, 39, 64, 3, 1, c.hi, 'opacity=".9"');
      var top = op ? '#ffe45c' : '#7df6ff';
      s += R(120, 38, 86, 5, 2, c.dark) + R(120, 58, 86, 5, 2, c.dark);
      s += R(122, 46, 90, 10, 4, c.steel) + R(124, 49, 86, 4, 2, top, 'filter="url(#gl' + c.uid + ')"');
      [140, 164, 188].forEach(function (x) { s += R(x, 37, 6, 30, 3, c.accent) + R(x, 37, 6, 4, 2, c.hi, 'opacity=".7"'); });
      s += R(206, 42, 14, 22, 4, c.dark) + C(216, 53, 4.4, top, 'filter="url(#gl' + c.uid + ')"');
      s += magDetail(88, 60, 13, 22, c, true);
      if (op) { s += R(64, 20, 48, 12, 6, c.dark) + R(112, 18, 10, 16, 4, c.body) + R(118, 21, 4, 10, 2, top); s += R(62, 16, 8, 16, 3, c.body); }
      else { s += R(80, 25, 20, 9, 2, c.dark) + R(82, 21, 3, 13, 1, c.body) + R(95, 21, 3, 13, 1, c.body) + C(88, 29, 2.2, top); }
      s += railTop(66, 116, 33, c, 5);
      return s;
    };
  }

  function grenade(kind) {
    return function (c) {
      var s = '';
      var r = kind === 'frag' ? 30 : 34;
      s += C(112, 62, r, kind === 'frag' ? c.body : c.dark, 'stroke="' + c.hi + '" stroke-width="1.5"');
      s += C(112, 62, r - 6, 'none', 'stroke="' + c.accent + '" stroke-width="4"');
      s += P('M92 44 A30 30 0 0 1 126 34', 'none', 'stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".35"');
      s += R(102, 22, 20, 13, 4, c.dark) + R(96, 17, 36, 8, 4, c.hi) + R(130, 13, 8, 19, 3, c.hi);
      s += C(142, 13, 5, c.glow, 'filter="url(#gl' + c.uid + ')"');
      s += R(84, 22, 5, 14, 2, c.accent, 'transform="rotate(-18 86 30)"');
      if (kind === 'frag') { s += C(112, 62, 10, c.glow, 'opacity=".9" filter="url(#gl' + c.uid + ')"'); }
      if (kind === 'blackhole') { s += C(112, 62, 15, '#b26bff', 'filter="url(#gl' + c.uid + ')"'); s += C(112, 62, 6, '#150826'); }
      if (kind === 'annihilator') {
        s += R(78, 58, 68, 8, 4, c.accent) + R(108, 30, 8, 64, 4, c.accent);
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
        s += R(30, 48, 92, 14, 5, c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(32, 44, 88, 7, 3, c.body) + R(60, 60, 12, 20, 3, c.dark);
        s += P('M120 44 Q150 28 188 32 Q156 44 132 56 Z', c.accent, 'stroke="' + c.hi + '" stroke-width="1"');
        s += P('M120 66 Q150 82 188 78 Q156 66 132 54 Z', c.accent, 'stroke="' + c.hi + '" stroke-width="1"');
        s += L(188, 32, 188, 78, c.glow, 2);
        s += R(122, 53, 72, 4, 2, c.steel) + R(190, 49, 12, 12, 3, c.hi) + C(204, 55, 4, c.glow, 'filter="url(#gl' + c.uid + ')"');
        s += R(78, 34, 30, 6, 2, c.dark) + R(80, 30, 3, 12, 1, c.body) + R(95, 30, 3, 12, 1, c.body) + C(90, 34, 2.4, '#ffd34d');
        return s;
      }
      // recurve bow (limbs + riser + string + nocked arrow)
      s += P('M70 20 Q150 55 70 90', 'none', 'stroke="' + c.body + '" stroke-width="10" stroke-linecap="round"');
      s += P('M70 20 Q150 55 70 90', 'none', 'stroke="' + c.accent + '" stroke-width="3.5" stroke-linecap="round"');
      s += P('M70 20 Q150 55 70 90', 'none', 'stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity=".45"');
      s += C(70, 20, 3.4, c.hi) + C(70, 90, 3.4, c.hi) + C(111, 55, 6, c.dark);
      s += L(70, 24, 70, 86, c.glow, 2);
      s += L(42, 55, 188, 55, c.steel, 4.5) + P('M188 55 L206 48 L199 55 L206 62 Z', c.glow, 'filter="url(#gl' + c.uid + ')"');
      s += P('M40 50 L52 50 L48 55 L52 60 L40 60 Z', c.accent);
      s += R(52, 49, 14, 12, 3, c.dark, 'stroke="' + c.hi + '" stroke-width="1"') + R(108, 36, 6, 32, 2, c.dark);
      return s;
    };
  }

  SPEC = {
    ar: rifle({ len: 92, holo: true, dot: '#ff4d5e', afg: true }),
    burst: rifle({ len: 96, holo: true, dot: '#ffd34d' }),
    tac_ar: rifle({ len: 100, scope: true, lens: '#39e6ff', afg: true }),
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

  /* ============================================================
     v22.2 — SKIN PATTERN TILES · SVG <pattern> defs so the armory art shows real
     weave / circuit / scales / nebula / lava textures instead of flat colours.
     One tile per paint role (body B · dark D · accent A); `c` is that role's hex,
     `sk` carries the skin palette for highlight colours.
     ============================================================ */
  function patTile(id, pat, c, sk, role) {
    var lo = mix(c, '#000000', 0.45), hi = mix(c, '#ffffff', 0.55);
    var gl = sk.glow || '#ffffff', ac = sk.accent || c;
    var body = '';
    var W = 14, H = 14, extra = '';
    if (pat === 1) { W = 14; H = 14;
      body = '<path d="M0 14 L14 0" stroke="' + mix(gl, '#ffffff', 0.35) + '" stroke-width="2.4" opacity=".9"/><circle cx="3.5" cy="3.5" r="1.3" fill="#ffffff" opacity=".9"/>';
    } else if (pat === 2) { W = 18; H = 12;
      body = '<path d="M0 6 Q4.5 1 9 6 T18 6" fill="none" stroke="' + mix(ac, '#ff9db0', 0.4) + '" stroke-width="2.4" opacity=".9"/><path d="M0 11 Q4.5 7 9 11 T18 11" fill="none" stroke="' + lo + '" stroke-width="1.6" opacity=".8"/>';
    } else if (pat === 3) { W = 16; H = 10;
      body = '<path d="M0 3 Q4 0 8 3 T16 3" fill="none" stroke="' + mix(ac, '#fff3b0', 0.55) + '" stroke-width="2.2"/><path d="M0 8 Q4 5 8 8 T16 8" fill="none" stroke="' + lo + '" stroke-width="2.2"/><path d="M0 5.5 H16" stroke="#fff6c8" stroke-width=".6" opacity=".7"/>';
    } else if (pat === 4) { W = 16; H = 16;
      body = '<path d="M2 2 H8 V8 H14" fill="none" stroke="#7df9ff" stroke-width="1.6"/><path d="M2 14 H8 V12" fill="none" stroke="#c77dff" stroke-width="1.4" opacity=".9"/><circle cx="2" cy="2" r="1.9" fill="#d8fdff"/><circle cx="14" cy="8" r="1.6" fill="#d8fdff"/><circle cx="8" cy="12" r="1.4" fill="#e3c8ff"/>';
    } else if (pat === 5) { W = 16; H = 16;
      body = '<path d="M0 16 L8 0 L16 16 Z" fill="#dff8ff" opacity=".42"/><path d="M0 0 L4 6 L0 12 Z" fill="#ffffff" opacity=".62"/><path d="M16 0 L12 4 L16 10 Z" fill="' + mix(ac, '#ffffff', 0.3) + '" opacity=".6"/><path d="M8 0 L11 6" stroke="#ffffff" stroke-width=".8" opacity=".8"/>';
    } else if (pat === 6) { W = 18; H = 12;
      body = '<rect x="0" y="0" width="18" height="4" fill="#ffd99e" opacity=".82"/><rect x="0" y="4" width="18" height="4" fill="#ff8a3d" opacity=".82"/><rect x="0" y="8" width="18" height="4" fill="#a1264f" opacity=".82"/>';
    } else if (pat === 7) { W = 14; H = 14;
      body = '<path d="M7 0 L14 7 L7 14 L0 7 Z" fill="' + mix(ac, '#ffffff', 0.4) + '" opacity=".5"/><path d="M7 3 L11 7 L7 11 L3 7 Z" fill="' + lo + '" opacity=".62"/><path d="M7 0 L7 3 M14 7 L11 7 M7 14 L7 11 M0 7 L3 7" stroke="#c8ffe2" stroke-width=".7" opacity=".8"/>';
    } else if (pat === 8) { W = 8; H = 8;
      body = '<path d="M0 8 L8 0" stroke="' + mix(ac, '#ffffff', 0.15) + '" stroke-width="1.4" opacity=".62"/><path d="M0 0 L8 8" stroke="#05070c" stroke-width="1.4" opacity=".8"/>';
    } else if (pat === 9) { W = 24; H = 16;
      body = '<rect x="0" y="0" width="4" height="16" fill="#ff5cf0" opacity=".88"/><rect x="4" y="0" width="4" height="16" fill="#ffe45c" opacity=".88"/><rect x="8" y="0" width="4" height="16" fill="#7df9ff" opacity=".88"/><rect x="12" y="0" width="4" height="16" fill="#8f7bff" opacity=".88"/><rect x="16" y="0" width="4" height="16" fill="#ff5c8a" opacity=".88"/><rect x="20" y="0" width="4" height="16" fill="#5cffc8" opacity=".88"/>';
      extra = '<animateTransform attributeName="patternTransform" type="translate" from="0 0" to="24 0" dur="4s" repeatCount="indefinite"/>';
    } else if (pat === 10) { W = 10; H = 10;
      body = '<path d="M0 10 L10 0" stroke="' + mix(c, '#ffffff', 0.28) + '" stroke-width="2.2"/><path d="M0 0 L10 10" stroke="' + mix(c, '#000000', 0.62) + '" stroke-width="1.6"/><path d="M1 4 H4 M6 9 H9" stroke="#c7d2df" stroke-width=".8" opacity=".85"/>';
    } else if (pat === 11) { W = 20; H = 20;
      body = '<circle cx="6" cy="6" r="5.2" fill="#7a4dff" opacity=".55"/><circle cx="15" cy="14" r="4.6" fill="#2e8fd6" opacity=".5"/><circle cx="4" cy="15" r=".9" fill="#fff"/><circle cx="12" cy="4" r=".8" fill="#fff"/><circle cx="17" cy="9" r=".7" fill="#d6c8ff"/><circle cx="9" cy="12" r=".6" fill="#fff"/><circle cx="18" cy="18" r=".5" fill="#fff"/>';
      extra = '<animateTransform attributeName="patternTransform" type="translate" from="0 0" to="20 20" dur="9s" repeatCount="indefinite"/>';
    } else if (pat === 12) { W = 16; H = 16;
      body = '<path d="M0 4 L5 7 L3 11 L9 14 L16 11" fill="none" stroke="#ff7a1a" stroke-width="2.2"/><path d="M2 15 L7 9 L12 6 L16 2" fill="none" stroke="#ffcf4a" stroke-width="1.3" opacity=".9"/><circle cx="9" cy="14" r="1.4" fill="#ffe08a"/>';
      extra = '<animate attributeName="opacity" values="1;.62;1" dur="1.8s" repeatCount="indefinite"/>';
    } else if (pat === 13) { W = 12; H = 16;
      body = '<path d="M2 0 Q6 4 2 8 Q-1 12 3 16" fill="none" stroke="' + mix(c, '#000000', 0.68) + '" stroke-width="4"/><path d="M9 0 Q13 4 9 8 Q6 12 10 16" fill="none" stroke="' + mix(c, '#000000', 0.68) + '" stroke-width="3"/>';
    } else if (pat === 14) { W = 12; H = 12;
      body = '<rect x="0" y="0" width="6" height="6" fill="#97a86b" opacity=".88"/><rect x="6" y="6" width="6" height="6" fill="#20261c" opacity=".88"/><rect x="6" y="0" width="6" height="3" fill="#3f4a2e" opacity=".8"/><rect x="0" y="8" width="3" height="4" fill="#c6d6a0" opacity=".7"/>';
    } else if (pat === 15) { W = 16; H = 10;
      body = '<rect x="0" y="0" width="16" height="2" fill="#62f0ff" opacity=".85"/><rect x="0" y="2" width="16" height="2" fill="#c77dff" opacity=".72"/><rect x="0" y="4" width="16" height="2" fill="#ff9df5" opacity=".72"/><rect x="0" y="6" width="16" height="2" fill="#ffe45c" opacity=".72"/><rect x="0" y="8" width="16" height="2" fill="#62f0ff" opacity=".7"/>';
      extra = '<animateTransform attributeName="patternTransform" type="translate" from="0 0" to="0 10" dur="1.4s" repeatCount="indefinite"/>';
    } else if (pat === 16) { W = 16; H = 16;
      body = '<circle cx="5" cy="5" r="3.3" fill="#ffe3ee" opacity=".95"/><circle cx="5" cy="5" r="1.2" fill="#ff8fb1"/><circle cx="12" cy="11" r="2.7" fill="#fff6fa" opacity=".92"/><circle cx="12" cy="11" r=".9" fill="#ffc0d6"/><circle cx="13" cy="3" r=".9" fill="#ffd34d"/><circle cx="2" cy="13" r=".7" fill="#ffd34d"/>';
    } else if (pat === 17) { W = 18; H = 18;
      body = '<circle cx="9" cy="9" r="7" fill="none" stroke="#a76bff" stroke-width="2.2" opacity=".78"/><circle cx="9" cy="9" r="3.2" fill="#4b1f9e" opacity=".85"/><circle cx="9" cy="9" r="1.2" fill="#e3d1ff"/><circle cx="1" cy="1" r=".7" fill="#c9a6ff"/>';
    } else if (pat === 18) { W = 12; H = 10;
      body = '<path d="M0 10 A6 6 0 0 1 12 10" fill="' + mix(ac, '#000000', 0.35) + '" stroke="#ffcf6b" stroke-width="1.3"/><path d="M-6 5 A6 6 0 0 1 6 5" fill="none" stroke="#ffcf6b" stroke-width="1.1" opacity=".85"/><path d="M6 5 A6 6 0 0 1 18 5" fill="none" stroke="#ffcf6b" stroke-width="1.1" opacity=".85"/>';
    }
    if (!body) return '';
    return '<pattern id="' + id + '" width="' + W + '" height="' + H + '" patternUnits="userSpaceOnUse">' +
      '<rect width="' + W + '" height="' + H + '" fill="' + c + '"/>' + body + (extra || '') + '</pattern>';
  }
  function patDefs(uid, sk) {
    var pat = sk.pat | 0;
    if (!pat) return '';
    return patTile('pB' + uid, pat, sk.body, sk, 'b') + patTile('pD' + uid, pat, sk.dark, sk, 'd') + patTile('pA' + uid, pat, sk.accent, sk, 'a');
  }

  RA.WeaponArt = {
    has: function (wid) { return !!SPEC[wid]; },
    svg: function (wid, skin, opts) {
      opts = opts || {};
      var fn = SPEC[wid];
      if (!fn) return '';
      var uid = 'wa' + (++UID);
      skin = skin || (RA.SKIN_BY_ID && RA.SKIN_BY_ID.classic) || { dark: '#2b3444', body: '#4a596e', accent: '#93abc6', glow: '#cfe6ff' };
      var patOn = (skin.pat | 0) > 0;
      var c = {
        uid: uid, dark: skin.dark, body: skin.body, accent: skin.accent, glow: skin.glow,
        steel: mix(skin.accent, '#ffffff', 0.55), wood: mix(skin.dark, '#a06a38', 0.72),
        hi: mix(skin.body, '#ffffff', 0.66), tape: mix(skin.dark, '#000000', 0.4)
      };
      // v22.2 — patterned skins paint body / dark / accent with SVG <pattern> tiles
      if (patOn) { c.dark = 'url(#pD' + uid + ')'; c.body = 'url(#pB' + uid + ')'; c.accent = 'url(#pA' + uid + ')'; }
      var cls = opts.cls || 'wa-svg';
      var body = fn(c);
      return '<svg class="' + cls + '" viewBox="0 0 240 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<defs>' +
        patDefs(uid, skin) +
        '<linearGradient id="ag' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + skin.dark + '"/><stop offset=".5" stop-color="' + skin.accent + '"/><stop offset="1" stop-color="' + skin.dark + '"/></linearGradient>' +
        '<linearGradient id="bg' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(skin.body, '#ffffff', 0.18) + '"/><stop offset="1" stop-color="' + skin.dark + '"/></linearGradient>' +
        '<filter id="gl' + uid + '" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
        '</defs>' +
        '<ellipse cx="120" cy="98" rx="82" ry="6" fill="' + c.glow + '" opacity=".14"/>' +
        body +
        '</svg>';
    }
  };
})(window.RA);
