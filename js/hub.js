/* RIVALS ARENA — v8.0 Playable Walkable 3D Lobby Hub 2.0 (js/hub.js)
   Bright Roblox-RIVALS-style plaza rendered with the existing WebGL box renderer (zero external assets).
   · Third-person orbit camera, joystick / WASD movement + jump, full collision via Core.moveXZ / supportAt
   · 4 glowing walkable portals: 배틀 게이트(1v1·2v2·3v3) · 무기고 부스 · 사격 연습장 · 랭킹보드
   · Real-time other players on Supabase Realtime topic realtime:hub:main:
       Presence = identity + avatar config + badge (👑 OWNER / 🛡️)   ·   Broadcast hub_pos @ 10 Hz
   · Global Chat (💬) keeps working in the Hub (handled by js/chat.js). */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Hub = RA.Hub = {};
  var $ = function (id) { return document.getElementById(id); };
  var G = null, r = null;

  var HALF = 20, WALL_H = 7.6;

  var PORTALS = [
    { id: 'battle', act: 'battle', x: 0, z: -15, r: 3.0, icon: '⚔️', name: '배틀 게이트', sub: '1v1 · 2v2 · 3v3', color: '#2f8bff', glow: '#7df6ff' },
    { id: 'armory', act: 'armory', x: -15, z: 0, r: 3.0, icon: '🔫', name: '무기고 부스', sub: '무기 · 스킨 · 아바타', color: '#ff9a2e', glow: '#ffe066' },
    { id: 'practice', act: 'practice', x: 15, z: 0, r: 3.0, icon: '🎯', name: '사격 연습장', sub: '즉시 사격 훈련', color: '#2ec27e', glow: '#a6ffd0' },
    { id: 'rank', act: 'rank', x: 0, z: 12.2, r: 2.9, icon: '🏆', name: '랭킹보드', sub: '실시간 글로벌 랭킹', color: '#ffd34d', glow: '#fff3b0' }
  ];
  var BOARD = { x: 0, z: 17.2, w: 8.2, h: 4.4, y: 1.15 };
  /* v8.0 — glowing hub jump pads (bounce high!) · target rack by the practice portal */
  var PADS = [
    { x: -7.6, z: -7.6, r: 1.45, power: 16.8, color: '#7df6ff' }, { x: 7.6, z: -7.6, r: 1.45, power: 16.8, color: '#ffd34d' },
    { x: -7.6, z: 7.6, r: 1.45, power: 16.8, color: '#ffd34d' }, { x: 7.6, z: 7.6, r: 1.45, power: 16.8, color: '#7df6ff' }
  ];
  var RACK = { x: 15, z: 4.9 };

  var HUB = {
    active: false, map: null, inited: false, bound: false,
    pos: { x: 0, y: 0, z: 6.8 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: -0.17,
    onGround: true, walk: 0, moving: 0, time: 0, lastTs: 0, jumpQueued: false,
    keys: {}, stick: { id: null, ox: 0, oy: 0, dx: 0, dy: 0, active: false },
    look: { id: null, x: 0, y: 0, active: false },
    near: null, nearId: '',
    ch: null, joined: false, players: {}, lastSend: 0, lastPresence: 0, myMetaSig: '',
    lb: [], lbLoaded: false, lbErr: false,
    labels: {}, portalLabels: {}, proj: { x: 0, y: 0, w: 0 },
    padCd: 0, duel: { target: null, targetId: '', outgoing: null, invite: null, sentAt: 0, invTimer: 0 }
  };
  var tmpP = { x: 0, y: 0, w: 0 };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function r3(v) { return Math.round((Number(v) || 0) * 1000) / 1000; }
  function lerpAngle(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

  /* ============================================================
     HUB WORLD (boxes for the existing gl Renderer)
     ============================================================ */
  function bx(B, x, z, w, d, h, color, tile, y, uv, em) {
    B.push({ x: x, z: z, w: w, d: d, h: h, y: y || 0, color: color, tile: tile == null ? 15 : tile, uv: uv == null ? 0.5 : uv, em: em ? 1 : 0 });
  }
  function buildHubMap() {
    var B = [];
    // bright pastel plaza floor
    bx(B, 0, 0, HALF * 2 + 2, HALF * 2 + 2, 0.2, '#9fd3f4', 12, -0.2, 0.10);
    // central plaza disc (stepped) + glow + star mosaic
    bx(B, 0, 0, 12.5, 12.5, 0.03, '#e9f7ff', 12, 0, 0.4);
    bx(B, 0, 0, 5.6, 5.6, 0.30, '#d4ecff', 12, 0, 0.5);
    bx(B, 0, 0, 4.4, 4.4, 0.10, '#bfe2ff', 6, 0.30, 0.4, 1);
    bx(B, 0, 0, 2.9, 0.72, 0.05, '#ffd34d', 6, 0.40, 0.5, 1);
    bx(B, 0, 0, 0.72, 2.9, 0.05, '#ffd34d', 6, 0.40, 0.5, 1);
    bx(B, 0, 0, 1.15, 1.15, 0.09, '#fff6c8', 6, 0.42, 0.5, 1);
    // cross paths toward each portal
    bx(B, 0, -8.2, 3.6, 12.4, 0.035, '#6fb8ff', 11, 0, 0.4);
    bx(B, -8.2, 0, 12.4, 3.6, 0.035, '#ffc16b', 11, 0, 0.4);
    bx(B, 8.2, 0, 12.4, 3.6, 0.035, '#7fe3a8', 11, 0, 0.4);
    bx(B, 0, 7.6, 3.6, 8.8, 0.035, '#ffd95a', 11, 0, 0.4);
    // boundary shell (walls + caps + neon trim)
    var WT = 1.8, WCOL = '#5aa4ee', CAP = '#2f5ea6';
    bx(B, 0, -HALF, HALF * 2 + WT, WT, WALL_H, WCOL, 12, 0, 0.35);
    bx(B, 0, HALF, HALF * 2 + WT, WT, WALL_H, WCOL, 12, 0, 0.35);
    bx(B, -HALF, 0, WT, HALF * 2 + WT, WALL_H, WCOL, 12, 0, 0.35);
    bx(B, HALF, 0, WT, HALF * 2 + WT, WALL_H, WCOL, 12, 0, 0.35);
    bx(B, 0, -HALF, HALF * 2 + 0.5, WT + 0.18, 0.5, CAP, 1, WALL_H, 0.5);
    bx(B, 0, HALF, HALF * 2 + 0.5, WT + 0.18, 0.5, CAP, 1, WALL_H, 0.5);
    bx(B, -HALF, 0, WT + 0.18, HALF * 2 + 0.5, 0.5, CAP, 1, WALL_H, 0.5);
    bx(B, HALF, 0, WT + 0.18, HALF * 2 + 0.5, 0.5, CAP, 1, WALL_H, 0.5);
    // colorful glowing sky-line windows on the walls
    var WINCOL = ['#7df6ff', '#ffe066', '#ff8fb1', '#a6ffd0', '#ffb347', '#c8a8ff'];
    for (var w = -16; w <= 16; w += 8) {
      [-1, 1].forEach(function (s) {
        bx(B, w, s * (HALF - 0.85), 4.6, 0.22, 2.4, WINCOL[(w + 20) / 8 % WINCOL.length | 0], 6, 3.0, 0.5, 1);
        bx(B, s * (HALF - 0.85), w, 0.22, 4.6, 2.4, WINCOL[((w + 20) / 8 + 2) % WINCOL.length | 0], 6, 3.0, 0.5, 1);
      });
    }
    // corner towers with glowing caps
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
      var tx = c[0] * 16.6, tz = c[1] * 16.6;
      bx(B, tx, tz, 3.2, 3.2, 9.4, '#3f7fd0', 12, 0, 0.5);
      bx(B, tx, tz, 3.6, 3.6, 0.45, '#ffd34d', 6, 9.4, 0.5, 1);
      bx(B, tx, tz, 1.6, 1.6, 1.0, '#d7ecfa', 15, 9.85, 0.5);
    });
    // trees + benches in the 4 corners of the plaza
    [[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]].forEach(function (p, i) {
      bx(B, p[0], p[1], 0.6, 0.6, 2.2, '#7a5330', 2, 0, 0.7);
      bx(B, p[0], p[1], 3.0, 3.0, 1.3, i % 2 ? '#3cae62' : '#2f9250', 11, 2.0, 0.5);
      bx(B, p[0], p[1], 2.1, 2.1, 1.1, '#49bd70', 11, 3.2, 0.5);
      bx(B, p[0], p[1], 1.1, 1.1, 0.9, '#5fd286', 11, 4.3, 0.5);
    });
    // 4 glowing portals (pad + twin pillars + arch + roof light)
    PORTALS.forEach(function (p) {
      bx(B, p.x, p.z, 6.2, 6.2, 0.06, '#2b3b57', 15, 0, 0.4);
      bx(B, p.x, p.z, 5.0, 5.0, 0.09, p.color, 6, 0.04, 0.4, 1);
      bx(B, p.x, p.z, 3.4, 3.4, 0.10, p.glow, 6, 0.08, 0.5, 1);
      var alongX = (p.z === 0); // armory / practice flank on Z; battle / rank flank on X
      [-1, 1].forEach(function (s) {
        if (alongX) {
          bx(B, p.x, p.z + s * 3.1, 0.7, 0.7, 4.3, '#2b3b57', 1, 0, 0.5);
          bx(B, p.x, p.z + s * 3.1, 0.9, 0.9, 0.35, p.glow, 6, 4.3, 0.5, 1);
          bx(B, p.x, p.z + s * 3.1, 0.32, 0.32, 3.6, p.color, 6, 0.45, 0.5, 1);
        } else {
          bx(B, p.x + s * 3.1, p.z, 0.7, 0.7, 4.3, '#2b3b57', 1, 0, 0.5);
          bx(B, p.x + s * 3.1, p.z, 0.9, 0.9, 0.35, p.glow, 6, 4.3, 0.5, 1);
          bx(B, p.x + s * 3.1, p.z, 0.32, 0.32, 3.6, p.color, 6, 0.45, 0.5, 1);
        }
      });
      if (alongX) {
        bx(B, p.x, p.z, 0.9, 7.0, 0.55, '#2b3b57', 1, 4.3, 0.5);
        bx(B, p.x, p.z, 0.45, 6.4, 0.25, p.glow, 6, 4.85, 0.5, 1);
      } else {
        bx(B, p.x, p.z, 7.0, 0.9, 0.55, '#2b3b57', 1, 4.3, 0.5);
        bx(B, p.x, p.z, 6.4, 0.45, 0.25, p.glow, 6, 4.85, 0.5, 1);
      }
    });
    // giant in-world leaderboard stand (behind the rank portal, facing the plaza)
    bx(B, BOARD.x, BOARD.z + 0.35, BOARD.w + 0.7, 0.55, BOARD.h + 0.6, '#1b2b45', 1, BOARD.y - 0.3, 0.5);
    bx(B, BOARD.x, BOARD.z, BOARD.w, 0.22, BOARD.h, '#10223f', 15, BOARD.y, 0.5);
    bx(B, BOARD.x, BOARD.z - 0.16, BOARD.w, 0.08, 0.24, '#ffd34d', 6, BOARD.y + BOARD.h - 0.1, 0.5, 1);
    bx(B, BOARD.x, BOARD.z - 0.16, BOARD.w, 0.08, 0.18, '#ffd34d', 6, BOARD.y + 0.05, 0.5, 1);
    bx(B, BOARD.x - BOARD.w / 2 + 0.1, BOARD.z - 0.16, 0.2, 0.08, BOARD.h, '#ffd34d', 6, BOARD.y, 0.5, 1);
    bx(B, BOARD.x + BOARD.w / 2 - 0.1, BOARD.z - 0.16, 0.2, 0.08, BOARD.h, '#ffd34d', 6, BOARD.y, 0.5, 1);
    bx(B, BOARD.x, BOARD.z + 0.6, 1.6, 1.4, BOARD.y, '#3f6aa8', 12, 0, 0.5);
    bx(B, BOARD.x, BOARD.z + 0.6, 2.4, 2.0, 0.3, '#2b3b57', 1, 0, 0.5);
    // rooftop star + flags on the board
    bx(B, BOARD.x, BOARD.z, 0.9, 0.5, 0.7, '#ffd34d', 6, BOARD.y + BOARD.h + 0.5, 0.5, 1);
    bx(B, BOARD.x - 2.4, BOARD.z + 0.2, 0.42, 0.42, 2.4, '#2b3b57', 1, BOARD.y + BOARD.h + 0.6, 0.5);
    bx(B, BOARD.x - 2.4, BOARD.z - 0.35, 1.3, 0.06, 0.8, '#ff5c74', 6, BOARD.y + BOARD.h + 2.0, 0.5, 1);
    bx(B, BOARD.x + 2.4, BOARD.z + 0.2, 0.42, 0.42, 2.4, '#2b3b57', 1, BOARD.y + BOARD.h + 0.6, 0.5);
    bx(B, BOARD.x + 2.4, BOARD.z - 0.35, 1.3, 0.06, 0.8, '#2f8bff', 6, BOARD.y + BOARD.h + 2.0, 0.5, 1);
    // v8.0 — glowing jump pads (bounce high!)
    PADS.forEach(function (p) {
      bx(B, p.x, p.z, 2.9, 2.9, 0.14, '#2b3b57', 1, 0, 0.6);
      bx(B, p.x, p.z, 2.3, 2.3, 0.1, p.color, 6, 0.14, 0.5, 1);
      bx(B, p.x, p.z, 1.3, 1.3, 0.08, '#ffffff', 6, 0.24, 0.5, 1);
      bx(B, p.x, p.z, 0.5, 0.5, 0.06, p.color, 6, 0.32, 0.5, 1);
    });
    // v8.0 — compact moving target rack near the practice portal (targets animate in buildHubDyn)
    bx(B, RACK.x, RACK.z, 6.2, 0.46, 0.34, '#2b3b57', 1, 0, 0.5);
    bx(B, RACK.x - 2.9, RACK.z, 0.44, 0.44, 2.55, '#2b3b57', 1, 0, 0.5);
    bx(B, RACK.x + 2.9, RACK.z, 0.44, 0.44, 2.55, '#2b3b57', 1, 0, 0.5);
    bx(B, RACK.x, RACK.z, 6.4, 0.44, 0.3, '#2b3b57', 1, 2.55, 0.5);
    bx(B, RACK.x, RACK.z, 5.6, 0.2, 0.14, '#00e5ff', 6, 2.85, 0.5, 1);
    bx(B, RACK.x, RACK.z - 0.25, 5.0, 0.1, 0.1, '#ffd34d', 6, 2.6, 0.5, 1);
    // decorative low bollards around the plaza edge with glow tops
    [[-6, -14], [6, -14], [-6, 12], [6, 12], [-14, -6], [-14, 6], [14, -6], [14, 6]].forEach(function (p) {
      bx(B, p[0], p[1], 0.7, 0.7, 1.1, '#2b3b57', 1, 0, 0.5);
      bx(B, p[0], p[1], 0.85, 0.85, 0.2, '#ffd34d', 6, 1.1, 0.5, 1);
    });
    return {
      id: 'hub', name: '3D 로비', sub: 'LIVE HUB', half: HALF, height: WALL_H, boxes: B, pads: [], spawns: { 0: [{ x: 0, z: 6.8, yaw: 0 }], 1: [] },
      sky: { top: '#2aa2ff', horizon: '#eaf9ff', stars: 0, clouds: 0.95, sun: [0.72, 0.8], sunCol: '#fffbe6', sunPow: 1.55 },
      fog: { color: '#eaf9ff', density: 0.0012 }, light: [0.5, 0.95, 0.25],
      mini: { floor: '#dceffb', wall: '#7fb4e8', pad: '#7df6ff', accent: '#ffd34d' }
    };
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
    return { kind: 'hub', id: myCid(), pid: (RA.Supa && RA.Supa.playerId) ? RA.Supa.playerId() : '', name: hubName(), badge: myBadge(), av: myAv(), rk: (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze', x: r2(HUB.pos.x), z: r2(HUB.pos.z) };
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
          walk: Math.random() * 6, moving: 0, lastT: Date.now(), emoteId: '', emoteUntil: 0
        };
      } else {
        cur.name = m.name || cur.name; cur.badge = m.badge || ''; if (m.av) cur.av = m.av; cur.rk = m.rk || cur.rk || 'bronze';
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
      if (!normProj(p.x, 5.9, p.z, tmpP)) { el.style.display = 'none'; return; }
      if (tmpP.x < 4 || tmpP.x > vw - 4 || tmpP.y < 30 || tmpP.y > vh - 4) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.transform = 'translate(' + Math.round(tmpP.x) + 'px,' + Math.round(tmpP.y) + 'px) translate(-50%,-100%)';
      el.classList.toggle('near', HUB.nearId === p.id);
      el.style.opacity = String(clamp(1.35 - tmpP.w * 0.035, 0.35, 1));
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
        if (!HUB.active) return;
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
        if (!HUB.active) return;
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
      HUB.keys[e.code] = true;
      if (e.code === 'Space') { HUB.jumpQueued = true; e.preventDefault(); }
      if (e.code === 'KeyE' || e.code === 'Enter') { if (HUB.nearId) { e.preventDefault(); activate(HUB.nearId); } }
      if (e.code === 'Escape') { Hub.exit('play'); }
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
    var duelToast = $('hubDuelToast');
    if (duelToast) duelToast.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-duel-act]') : null;
      if (!b) return;
      e.preventDefault();
      if (b.getAttribute('data-duel-act') === 'accept') acceptDuel(); else declineDuel();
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
      Hub.exit('play');
      try { if (RA.Online && RA.Online.setTab) RA.Online.setTab('quick'); } catch (e1) {}
      CoreToOnline();
    } else if (p.act === 'rank') {
      Hub.exit('play');
      try { if (RA.Online && RA.Online.setTab) RA.Online.setTab('ranking'); } catch (e2) {}
      CoreToOnline();
    } else if (p.act === 'armory') {
      Hub.exit('play');
      try { var t = document.querySelector('#tabbar .tab[data-tab="armory"]'); if (t) t.click(); } catch (e3) {}
    } else if (p.act === 'practice') {
      Hub.exit('play');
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
    HUB.yaw = 0; HUB.pitch = -0.17; HUB.onGround = true; HUB.moving = 0; HUB.near = null; HUB.nearId = '';
    HUB.lastTs = 0; HUB.lastSend = 0; HUB.lastPresence = 0; HUB.padCd = 0;
    HUB.duel.target = null; HUB.duel.targetId = ''; HUB.duel.invite = null; HUB.duel.outgoing = null; HUB.duel.sentAt = 0;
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
    updateMove(dt);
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
    // walk animation phase
    if (moving && HUB.onGround) HUB.walk += dt * 10.5;
    else if (!HUB.onGround) HUB.walk += dt * 2;
    // clamp inside the plaza walls
    var lim = HALF - 1.8;
    HUB.pos.x = clamp(HUB.pos.x, -lim, lim); HUB.pos.z = clamp(HUB.pos.z, -lim, lim);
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

  function pushPortalFx(arr, time) {
    // rotating glow ring + floating icon-ish light column above each portal
    PORTALS.forEach(function (p, pi) {
      var base = time * 1.5 + pi * 0.8;
      for (var i = 0; i < 6; i++) {
        var a = base + i * Math.PI / 3;
        var rr = p.r + 0.55 + 0.12 * Math.sin(time * 3 + i);
        var c = RA.Geo.colA(i % 2 ? p.glow : p.color, 2);
        RA.Geo.pushBoxR(arr, RA.Geo.rotY3(-a), p.x + Math.cos(a) * rr, 0.55 + 0.18 * Math.sin(time * 2.4 + i * 1.1), p.z + Math.sin(a) * rr, 0, 0, 0, 0.42, 0.14, 0.2, c, 15, 0.8);
      }
      // floating beacon diamond in the arch
      var bY = 5.35 + Math.sin(time * 2 + pi) * 0.16;
      var m = RA.Geo.mul3(RA.Geo.rotY3(time * 1.1 + pi), RA.Geo.rotZ3(0.6));
      RA.Geo.pushBoxR(arr, m, p.x, bY, p.z, 0, 0, 0, 0.55, 0.55, 0.55, RA.Geo.colA(p.glow, 2), 15, 0.9);
      RA.Geo.pushBoxR(arr, RA.Geo.rotY3(-time * 1.1), p.x, bY, p.z, 0, 0, 0, 0.86, 0.16, 0.16, RA.Geo.colA(p.color, 2), 15, 0.9);
    });
  }

  function pushBoardRows(arr, time) {
    // glowing leaderboard bars (top 5 Supabase players) drawn on the in-world stand screen
    var rows = HUB.lb && HUB.lb.length ? HUB.lb : [];
    var maxRp = 1; rows.forEach(function (p) { if (p.rp > maxRp) maxRp = p.rp; });
    var colors = ['#ffd34d', '#c9d4e2', '#e8a05a', '#4fa8ff', '#4fa8ff'];
    for (var i = 0; i < 5; i++) {
      var y = BOARD.y + BOARD.h - 0.42 - i * 0.78;
      var p = rows[i];
      var frac = p ? Math.max(0.08, Math.min(1, p.rp / maxRp)) : 0.35;
      var colr = p ? colors[i] : '#22375a';
      var w = (BOARD.w - 0.9) * frac;
      RA.Geo.pushBoxR(arr, null, BOARD.x - (BOARD.w - 0.9) / 2 + w / 2, y, BOARD.z - 0.2, 0, 0, 0, w, 0.30, 0.06, RA.Geo.colA(colr, p ? 1 : 0), 15, 0.9);
      if (p) RA.Geo.pushBoxR(arr, null, BOARD.x - (BOARD.w - 0.9) / 2 + 0.12, y, BOARD.z - 0.26, 0, 0, 0, 0.22, 0.30, 0.05, RA.Geo.colA('#ffffff', 1), 15, 0.9);
    }
  }

  /* v8.0 — Alive Hub World: drifting clouds, hot-air balloons overhead & a moving target rack */
  function pushSkyLife(arr, time) {
    var Geo = RA.Geo, cc = Geo.colA('#ffffff', 0);
    for (var ci = 0; ci < 6; ci++) {
      var ca = time * 0.016 + ci * 1.047;
      var cr = 27 + (ci % 3) * 5;
      var cx = Math.cos(ca) * cr, cz = Math.sin(ca) * cr, cy = 16.4 + (ci % 3) * 2.6 + Math.sin(time * 0.35 + ci) * 0.45;
      Geo.pushBoxR(arr, null, cx, cy, cz, 0, 0, 0, 7.6, 1.5, 3.6, cc, 15, 0.6);
      Geo.pushBoxR(arr, null, cx + 2.2, cy + 0.9, cz, 0, 0, 0, 4.2, 1.3, 2.8, cc, 15, 0.6);
      Geo.pushBoxR(arr, null, cx - 2.4, cy + 0.55, cz + 0.4, 0, 0, 0, 3.6, 1.1, 2.4, cc, 15, 0.6);
    }
    var BAL = [['#ff5c8a', '#ffe066'], ['#39c6ff', '#ffffff'], ['#ffb347', '#ff6fb5']];
    for (var bi = 0; bi < 3; bi++) {
      var ba = -time * 0.05 + bi * 2.094 + 0.6;
      var br = 12.5 + bi * 3.2;
      var bxp = Math.cos(ba) * br, bzp = Math.sin(ba) * br, byp = 11.4 + bi * 1.6 + Math.sin(time * 0.8 + bi) * 0.7;
      var c1 = BAL[bi][0], c2 = BAL[bi][1];
      Geo.pushBoxR(arr, null, bxp, byp + 1.7, bzp, 0, 0, 0, 2.7, 1.5, 2.7, Geo.colA(c1, 0), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp + 2.9, bzp, 0, 0, 0, 2.0, 1.0, 2.0, Geo.colA(c1, 0), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp + 3.7, bzp, 0, 0, 0, 1.2, 0.6, 1.2, Geo.colA(c2, 0), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp + 1.05, bzp, 0, 0, 0, 1.3, 0.5, 1.3, Geo.colA(c2, 1), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp - 0.5, bzp, 0, 0, 0, 0.12, 2.2, 0.12, Geo.colA('#2b3b57', 0), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp - 1.85, bzp, 0, 0, 0, 0.95, 0.7, 0.95, Geo.colA('#8a5a2b', 0), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp - 1.45, bzp, 0, 0, 0, 1.05, 0.14, 1.05, Geo.colA(c2, 1), 15, 0.85);
      Geo.pushBoxR(arr, null, bxp, byp - 0.95, bzp, 0, 0, 0, 0.28, 0.28, 0.28, Geo.colA(c2, 1), 15, 0.85);
    }
    // 3 sliding bullseye boards on the practice rack
    for (var ti = 0; ti < 3; ti++) {
      var tx2 = RACK.x + Math.sin(time * 1.5 + ti * 2.1) * 2.05;
      var ty2 = 1.12 + ti * 0.46 + Math.sin(time * 2 + ti) * 0.08;
      Geo.pushBoxR(arr, null, tx2, ty2, RACK.z - 0.05, 0, 0, 0, 0.86, 0.86, 0.1, Geo.colA('#ffffff', 0), 15, 0.85);
      Geo.pushBoxR(arr, null, tx2, ty2, RACK.z - 0.11, 0, 0, 0, 0.68, 0.68, 0.08, Geo.colA('#ff4655', 1), 15, 0.85);
      Geo.pushBoxR(arr, null, tx2, ty2, RACK.z - 0.17, 0, 0, 0, 0.40, 0.40, 0.08, Geo.colA('#ffffff', 1), 15, 0.85);
      Geo.pushBoxR(arr, null, tx2, ty2, RACK.z - 0.23, 0, 0, 0, 0.16, 0.16, 0.08, Geo.colA('#ffd34d', 2), 15, 0.85);
    }
  }

  function renderHub() {
    var t = HUB.time;
    if (!r.resize()) return;
    var cp = Math.cos(HUB.pitch), sp = Math.sin(HUB.pitch);
    var fx = Math.sin(HUB.yaw) * cp, fy = sp, fz = -Math.cos(HUB.yaw) * cp;
    var tx = HUB.pos.x, ty = HUB.pos.y + 1.28, tz = HUB.pos.z;
    var dist = 3.9;
    var ex = tx - fx * dist, ey = ty - fy * dist + 0.25, ez = tz - fz * dist;
    // keep camera inside the plaza & above the floor
    var lim = HALF - 1.1;
    ex = clamp(ex, -lim, lim); ez = clamp(ez, -lim, lim);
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
    pushBoardRows(arr, time);
    pushSkyLife(arr, time);
    return new Float32Array(arr);
  }

  Hub.teleport = function (x, z, yaw) {
    HUB.pos.x = +x || 0; HUB.pos.z = +z || 0; HUB.pos.y = 0; HUB.vel.x = 0; HUB.vel.y = 0; HUB.vel.z = 0;
    if (yaw != null) HUB.yaw = +yaw;
  };
  Hub._state = function () {
    return {
      active: HUB.active, players: Object.keys(HUB.players).length, joined: HUB.joined,
      pos: { x: HUB.pos.x, y: HUB.pos.y, z: HUB.pos.z }, near: HUB.nearId,
      lb: HUB.lb.length, yaw: HUB.yaw, pitch: HUB.pitch, onlineN: HUB.onlineN || 1,
      duelTarget: HUB.duel.targetId || '', duelOutgoing: !!(HUB.duel.outgoing), duelInvite: !!(HUB.duel.invite),
      emote: (RA.Emotes && RA.Emotes.current) ? RA.Emotes.current() : ''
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
  RA.Hub = Hub;
})(window.RA);
