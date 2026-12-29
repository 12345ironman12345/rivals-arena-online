/* RIVALS ARENA — 3D Online · Supabase online layer (v5)
   - Anonymous player identity (uuid + device token) kept in this browser's localStorage.
   - Global leaderboard via SECURITY DEFINER RPCs (no direct table writes from anon).
   - Global notice (style + popup) + shop price multiplier read from public.app_settings.
   - Admin Console (tabbed, 390px-friendly) with all 6 admin powers + 리바(💠) grant/deduct.
   - Persistent admin session: token (never the password) saved in localStorage, restored on
     reload through admin_session_check. Combat cheats ALWAYS start OFF on every page load.
   - Sub-admin (🛡️): promoted players enter with their player device token; safe moderation only.
   Only the public project URL and the public publishable key live here. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';

  var Supa = RA.Supa = {};
  var BASE = 'https://vldrkgimusphjtegamzt.supabase.co';
  var KEY = 'sb_publishable_8ONhWd_DseCzG-69HC11nA_q4pBaIaX';
  var ID_KEY = 'ra_supa_player_v1';
  var ADMIN_KEY = 'ra_supa_admin_session_v1';
  var SYNC_KEY = 'ra_supa_sync_v1';
  var STYLES = ['info', 'event', 'warn', 'urgent'];

  Supa.on = true;
  Supa.url = BASE;
  Supa.key = KEY; // public publishable key (safe for the browser; never a service_role secret)
  Supa.realtimeWs = BASE.replace(/^http/, 'ws') + '/realtime/v1/websocket';
  Supa.me = null;          // last synced own row
  Supa.settings = null;    // last loaded app_settings row
  Supa.adminPw = null;     // legacy placeholder (never stored)
  Supa.adminSession = null; // { token, role: 'owner'|'sub', label } — memory mirror of localStorage
  Supa.syncMeta = { rev: 0, statRev: 0, keysTotal: 0, picklesTotal: 0 };
  Supa.ui = {
    view: 'player', adminTab: 'stats',
    msg: '', msgCls: '', busy: false,
    players: null, stats: null, settingsDraft: null,
    playerQuery: '', editId: null, confirm: null, searchTimer: 0
  };

  /* Combat cheat state (OWNER console only; every flag defaults OFF on each page load). */
  RA.AdminCheats = RA.AdminCheats || {
    active: false, godMode: false, oneShot: false, infiniteAmmo: false, noCooldown: false, speed: 1, jump: 1
  };
  Supa.AdminCheats = RA.AdminCheats;

  /* ---------------------------------------------------------------- utils */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) {
    var v = parseInt(n, 10) || 0;
    try { return v.toLocaleString('ko-KR'); } catch (e) { return String(v); }
  }
  function sfx(name) { try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play(name); } catch (e) {} }
  function toast(msg) { if (RA.Core && RA.Core.toast) RA.Core.toast(msg); }

  function uuid4() {
    try { if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID(); } catch (e) {}
    var b = new Uint8Array(16);
    try { window.crypto.getRandomValues(b); } catch (e2) { for (var i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    var h = []; for (var j = 0; j < 16; j++) h.push(('0' + b[j].toString(16)).slice(-2));
    return h.slice(0, 4).join('') + '-' + h.slice(4, 6).join('') + '-' + h.slice(6, 8).join('') + '-' + h.slice(8, 10).join('') + '-' + h.slice(10, 16).join('');
  }
  function randToken() {
    var b = new Uint8Array(24);
    try { window.crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 24; i++) b[i] = Math.floor(Math.random() * 256); }
    var s = ''; for (var j = 0; j < 24; j++) s += ('0' + b[j].toString(16)).slice(-2);
    return s;
  }

  /* ------------------------------------------------------------- identity */
  var memStore = {};
  function storeGet(k) {
    try { var v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {}
    try { var v2 = sessionStorage.getItem(k); if (v2 !== null) return v2; } catch (e2) {}
    return memStore[k] || null;
  }
  function storeSet(k, v) {
    memStore[k] = v;
    try { localStorage.setItem(k, v); return; } catch (e) {}
    try { sessionStorage.setItem(k, v); } catch (e2) {}
  }
  function storeRemove(k) {
    delete memStore[k];
    try { localStorage.removeItem(k); } catch (e) {}
    try { sessionStorage.removeItem(k); } catch (e2) {}
  }
  function isSavedOnDevice() {
    try { return !!localStorage.getItem(ID_KEY); } catch (e) { return false; }
  }

  function loadIdentity() {
    try {
      var raw = storeGet(ID_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o.id === 'string' && /^[0-9a-f-]{36}$/i.test(o.id) && typeof o.token === 'string' && o.token.length >= 16) {
          return { id: o.id, token: o.token, nickname: typeof o.nickname === 'string' ? o.nickname : '', saved: true };
        }
      }
    } catch (e) {}
    var fresh = { id: uuid4(), token: randToken(), nickname: '', saved: false };
    storeSet(ID_KEY, JSON.stringify({ id: fresh.id, token: fresh.token, nickname: '' }));
    fresh.saved = isSavedOnDevice();
    return fresh;
  }
  var IDN = loadIdentity();

  Supa.playerId = function () { return IDN.id; };
  Supa.getNickname = function () { return IDN.nickname || ''; };
  Supa.hasNickname = function () { return !!IDN.nickname; };
  Supa.setNickname = function (name) {
    var n = String(name == null ? '' : name).replace(/[<>"'`$\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!n) return '';
    IDN.nickname = n;
    storeSet(ID_KEY, JSON.stringify({ id: IDN.id, token: IDN.token, nickname: IDN.nickname }));
    return n;
  };

  /* ---------------------------------------------------------- sync counters */
  function loadSyncMeta() {
    try {
      var o = JSON.parse(storeGet(SYNC_KEY) || 'null');
      if (o && typeof o === 'object') {
        return {
          rev: parseInt(o.rev, 10) || 0,
          statRev: parseInt(o.statRev, 10) || 0,
          keysTotal: Number(o.keysTotal) || 0,
          picklesTotal: parseInt(o.picklesTotal, 10) || 0
        };
      }
    } catch (e) {}
    return { rev: 0, statRev: 0, keysTotal: 0, picklesTotal: 0 };
  }
  function saveSyncMeta(m) {
    try { storeSet(SYNC_KEY, JSON.stringify({ rev: m.rev | 0, statRev: m.statRev | 0, keysTotal: Number(m.keysTotal) || 0, picklesTotal: parseInt(m.picklesTotal, 10) || 0 })); } catch (e) {}
  }
  Supa.syncMeta = loadSyncMeta();

  /* ------------------------------------------------------------- REST/RPC */
  function headers(extra) {
    var h = { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Accept': 'application/json' };
    if (extra) { for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k]; }
    return h;
  }

  function rpc(name, args) {
    return fetch(BASE + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(args || {})
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!res.ok || !data || typeof data !== 'object') {
          return { ok: false, status: res.status, error: (data && (data.message || data.error)) || ('온라인 서버 요청 실패 (' + res.status + ')') };
        }
        return data;
      });
    }).catch(function () {
      return { ok: false, offline: true, error: '온라인 서버에 연결할 수 없습니다' };
    });
  }
  Supa.rpc = rpc;

  /* ---------------------------------------------------- settings / config */
  Supa.loadConfig = function () {
    return fetch(BASE + '/rest/v1/app_settings?id=eq.1&select=notice_text,notice_enabled,shop_discount,notice_style,notice_popup,updated_at', { headers: headers() })
      .then(function (res) { return res.json(); })
      .then(function (rows) {
        var row = (rows && rows[0]) || null;
        if (!row) return null;
        Supa.settings = row;
        var m = Number(row.shop_discount);
        if (!(m === m) || m < 0.1 || m > 5) m = 1;
        var ts = Date.parse(row.updated_at);
        var style = STYLES.indexOf(row.notice_style) >= 0 ? row.notice_style : 'info';
        // Pull admin-granted 리바/열쇠/RP down on boot & whenever the tab returns.
        if (IDN.nickname && !syncing) { try { Supa.syncFromSave(RA.G && RA.G.save, { silent: true }); } catch (e0) {} }
        try { if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'stats' && !Supa.ui.settingsDraft && Supa.isAdminSession()) Supa.rerender(); } catch (e1) {}
        return {
          ok: true,
          announcement: {
            enabled: !!row.notice_enabled,
            text: typeof row.notice_text === 'string' ? row.notice_text : '',
            style: style,
            popup: !!row.notice_popup,
            updated_at: isNaN(ts) ? 0 : Math.floor(ts / 1000)
          },
          price_multiplier: Math.round(m * 100) / 100
        };
      })
      .catch(function () { return null; });
  };

  /* ----------------------------------------------------------- player sync */
  var syncing = false, syncQueued = false, bannedToastAt = 0;

  function applySyncResult(me, s) {
    var m = Supa.syncMeta;
    var changed = false, followUp = false;
    var rev = parseInt(me.admin_rev, 10) || 0;
    var srev = parseInt(me.stat_rev, 10) || 0;
    var kt = Number(me.admin_keys_total) || 0;
    var pt = parseInt(me.pickles, 10) || 0;

    // Server row was recreated / counters behind local: adopt counters quietly, never double-apply.
    if (rev < (m.rev | 0) || srev < (m.statRev | 0)) {
      m.rev = rev; m.statRev = srev; m.keysTotal = kt; m.picklesTotal = pt;
      saveSyncMeta(m);
      return false;
    }

    // 1) authoritative stat / nickname override (admin edit or reset)
    if (srev > (m.statRev | 0)) {
      if (me.nickname && me.nickname !== IDN.nickname) {
        IDN.nickname = me.nickname;
        storeSet(ID_KEY, JSON.stringify({ id: IDN.id, token: IDN.token, nickname: IDN.nickname }));
        changed = true;
      }
      if (s) {
        var ks = ['rp', 'wins', 'losses', 'kills'];
        for (var i = 0; i < ks.length; i++) {
          var v = parseInt(me[ks[i]], 10) || 0;
          if ((parseInt(s[ks[i]], 10) || 0) !== v) {
            try { RA.Core.saveSet(ks[i], v); } catch (e1) { s[ks[i]] = v; }
            changed = true;
          }
        }
      }
      m.statRev = srev;
      changed = true;
    }

    // 2) cumulative admin key grants → applied as a delta (never clobbers locally earned keys)
    var kd = kt - (Number(m.keysTotal) || 0);
    if (kd !== 0) {
      if (s) {
        s.keys = Math.max(0, (parseInt(s.keys, 10) || 0) + kd);
        try { if (RA.Core && RA.Core.persistKeys) RA.Core.persistKeys(); else RA.Core.saveSet('keys', s.keys); } catch (e2) { try { RA.Core.saveSet('keys', s.keys); } catch (e3) {} }
      }
      m.keysTotal = kt;
      changed = true;
    }

    // 3) cumulative admin 리바 (pickles) delta
    var pd = pt - (Number(m.picklesTotal) || 0);
    if (pd !== 0) {
      if (s) {
        s.coins = Math.max(0, (parseInt(s.coins, 10) || 0) + pd);
        try { RA.Core.saveSet('coins', s.coins); } catch (e4) { s.coins = Math.max(0, (parseInt(s.coins, 10) || 0) + pd); }
      }
      m.picklesTotal = pt;
      changed = true;
    }

    // 4) acknowledge the admin revision and re-upload local values on the next sync
    if (rev > (m.rev | 0)) { m.rev = rev; followUp = true; }
    saveSyncMeta(m);

    if (changed) {
      try { if (RA.Core && RA.Core.authChanged) RA.Core.authChanged(); } catch (e5) {}
      try { if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons(); } catch (e6) {}
    }
    return followUp;
  }

  Supa.syncFromSave = function (save, opts) {
    opts = opts || {};
    if (!IDN.nickname) return Promise.resolve(null);
    var s = save || (RA.G && RA.G.save);
    if (!s) return Promise.resolve(null);
    if (syncing) { syncQueued = true; return Promise.resolve(Supa.me); }
    syncing = true;
    var args = {
      p_id: IDN.id, p_token: IDN.token, p_nickname: IDN.nickname,
      p_kills: parseInt(s.kills, 10) || 0, p_wins: parseInt(s.wins, 10) || 0,
      p_losses: parseInt(s.losses, 10) || 0, p_rp: parseInt(s.rp, 10) || 0,
      p_keys: parseInt(s.keys, 10) || 0,
      p_rev: parseInt(Supa.syncMeta.rev, 10) || 0
    };
    return rpc('player_sync', args).then(function (d) {
      syncing = false;
      var followUp = false;
      if (d && d.ok && d.me) {
        Supa.me = d.me;
        try { followUp = applySyncResult(d.me, s); } catch (eA) { followUp = false; }
      } else if (d && d.error === 'BANNED') {
        if (!opts.silent && Date.now() - bannedToastAt > 15000) { bannedToastAt = Date.now(); toast('이 플레이어는 차단되어 랭킹 동기화가 중지되었습니다'); }
      } else if (d && d.error === 'TOKEN_MISMATCH') {
        if (!opts.silent) toast('플레이어 ID가 일치하지 않아 기록을 올리지 못했습니다');
      }
      if (followUp) { try { setTimeout(function () { Supa.syncFromSave(s, { silent: true }); }, 60); } catch (e) {} }
      if (syncQueued) { syncQueued = false; try { Supa.syncFromSave(s, opts); } catch (e2) {} }
      return Supa.me;
    });
  };

  Supa.leaderboard = function (sort) {
    var map = { rp: 'rp', wins: 'wins', kills: 'kills', keys: 'keys', duel: 'wins' };
    return rpc('leaderboard_list', { p_sort: map[sort] || 'rp', p_limit: 50, p_me: IDN.id });
  };

  /* ============================================================ AXÍNU admin api */
  function authArg() { return Supa.adminSession ? Supa.adminSession.token : ''; }
  Supa.isAdminSession = function () { return !!(Supa.adminSession && Supa.adminSession.token); };
  Supa.adminRole = function () { return Supa.adminSession ? Supa.adminSession.role : null; };
  Supa.isOwner = function () { return Supa.adminRole() === 'owner'; };

  function loadAdminSession() {
    try {
      var raw = storeGet(ADMIN_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (o && typeof o.token === 'string' && /^[0-9a-f]{64}$/.test(o.token) && (o.role === 'owner' || o.role === 'sub')) {
        return { token: o.token, role: o.role, label: typeof o.label === 'string' ? o.label : '' };
      }
    } catch (e) {}
    return null;
  }
  function saveAdminSession(s) {
    if (s && s.token) storeSet(ADMIN_KEY, JSON.stringify({ token: s.token, role: s.role, label: s.label || '' }));
    else storeRemove(ADMIN_KEY);
  }

  function resetCheatFlags() {
    var A = RA.AdminCheats; if (!A) return;
    A.godMode = false; A.oneShot = false; A.infiniteAmmo = false; A.noCooldown = false; A.speed = 1; A.jump = 1;
  }
  function syncCheatGate() {
    var A = RA.AdminCheats; if (!A) return;
    var owner = !!(Supa.adminSession && Supa.adminSession.role === 'owner');
    A.active = owner;
    if (!owner) resetCheatFlags();
  }

  function refreshAdminChrome() {
    try {
      document.body.classList.toggle('supa-admin', Supa.isAdminSession());
      if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons();
    } catch (e) {}
  }

  function setAdminSession(sess) {
    Supa.adminSession = sess ? { token: sess.token, role: sess.role, label: sess.label || '' } : null;
    saveAdminSession(Supa.adminSession);
    syncCheatGate();
    refreshAdminChrome();
    // v6.0 — owner (👑 최고관리자): re-apply stored OP weapons right away (reload/sync never strips them
    // while owner); sub-admin/logout drops every OP weapon from the loadout.
    adminSessionSideEffects();
  }
  // v6.0 — after any admin session change (login / 30-day restore / logout): put the owner's OP weapons
  // back into the loadout, refresh cheat/weapon UI, re-publish room presence (👑 OWNER) and chat badges.
  function adminSessionSideEffects() {
    try { if (RA.Core && RA.Core.restoreOwnerLoadout) RA.Core.restoreOwnerLoadout(); } catch (e0) {}
    try { if (RA.Core && RA.Core.authChanged) RA.Core.authChanged(); } catch (e1) {}
    try { if (RA.Core && !CoreIsOwner() && RA.Core.sanitizeOpAccess) RA.Core.sanitizeOpAccess(); } catch (e1a) {}
    try { if (RA.PVP && RA.PVP.refreshPresence) RA.PVP.refreshPresence(); } catch (e1b) {}
    try { if (RA.Chat && RA.Chat.render) RA.Chat.render(); } catch (e1c) {}
  }
  function CoreIsOwner() { try { return !!(RA.Core && RA.Core.isOwner && RA.Core.isOwner()); } catch (e) { return false; } }

  function clearAdminSession() {
    setAdminSession(null);
    try { if (RA.Core && RA.Core.resetAdminCheats) RA.Core.resetAdminCheats(true); } catch (e) { resetCheatFlags(); }
    try { if (RA.Core && RA.Core.sanitizeOpAccess) RA.Core.sanitizeOpAccess(); } catch (e2) {}
  }

  /* ------------------------------------------------------- admin RPC calls */
  Supa.adminLogin = function (pw) { return rpc('admin_login', { p_password: pw }); };
  Supa.adminSessionCheck = function (token) { return rpc('admin_session_check', { p_token: token }); };
  Supa.adminLogout = function () { return rpc('admin_logout', { p_token: authArg() }); };
  Supa.subadminEnter = function () { return rpc('subadmin_enter', { p_player_id: IDN.id, p_player_token: IDN.token }); };
  Supa.adminStats = function () { return rpc('admin_stats', { p_auth: authArg() }); };
  Supa.adminListPlayers = function (search) {
    return rpc('admin_list_players', { p_auth: authArg(), p_limit: 200, p_search: (search && String(search).trim()) ? String(search).trim() : null });
  };
  Supa.adminAdjust = function (id, dk, dp) {
    return rpc('admin_adjust_player', { p_auth: authArg(), p_id: id, p_keys_delta: dk | 0, p_pickles_delta: dp | 0 });
  };
  Supa.adminUpdatePlayer = function (id, o) {
    var args = { p_auth: authArg(), p_id: id, p_nickname: (o && o.nickname != null) ? o.nickname : null };
    if (Supa.isOwner() && o) {
      if (o.rp != null) args.p_rp = o.rp | 0;
      if (o.wins != null) args.p_wins = o.wins | 0;
      if (o.losses != null) args.p_losses = o.losses | 0;
      if (o.kills != null) args.p_kills = o.kills | 0;
    }
    return rpc('admin_update_player', args);
  };
  Supa.adminResetPlayer = function (id) { return rpc('admin_reset_player', { p_auth: authArg(), p_id: id }); };
  Supa.adminDeletePlayer = function (id) { return rpc('admin_delete_player', { p_auth: authArg(), p_id: id }); };
  Supa.adminBan = function (id, banned) { return rpc('admin_ban_player', { p_auth: authArg(), p_id: id, p_banned: !!banned }); };
  Supa.adminSetSubadmin = function (id, sub) { return rpc('admin_set_subadmin', { p_auth: authArg(), p_id: id, p_sub: !!sub }); };
  Supa.adminSetSettings = function (o) {
    var owner = Supa.isOwner();
    return rpc('admin_set_settings', {
      p_auth: authArg(),
      p_notice_text: o.notice_text,
      p_notice_enabled: !!o.notice_enabled,
      p_shop_discount: owner ? Number(o.shop_discount) : null,
      p_notice_style: owner ? o.notice_style : null,
      p_notice_popup: owner ? !!o.notice_popup : null
    });
  };

  /* --------------------------------------------------------------- modal */
  Supa.closeModal = function () {
    var ov = $('authOverlay'); if (ov) ov.classList.add('hidden');
    Supa.ui.busy = false;
    Supa.ui.editId = null;
    Supa.ui.confirm = null;
    if (RA.Core && RA.Core.syncCursor) { try { RA.Core.syncCursor(); } catch (e) {} }
  };

  Supa.openModal = function (view) {
    if (view === 'auto') view = Supa.isAdminSession() ? 'admin' : 'player';
    Supa.ui.view = view === 'admin' ? 'admin' : 'player';
    Supa.ui.msg = ''; Supa.ui.msgCls = '';
    Supa.ui.editId = null; Supa.ui.confirm = null;
    if (Supa.ui.view === 'admin' && Supa.isAdminSession()) {
      try { Supa.loadConfig(); } catch (e0) {}
      loadAdminData();
    } else if (Supa.ui.view === 'player' && IDN.nickname && !syncing) {
      try { Supa.syncFromSave(RA.G && RA.G.save, { silent: true }); } catch (e1) {}
    }
    var card = $('authCard');
    var ov = $('authOverlay');
    if (card) Supa.renderModal(card);
    if (ov) ov.classList.remove('hidden');
    if (RA.Core && RA.Core.syncCursor) { try { RA.Core.syncCursor(); } catch (e) {} }
  };

  Supa.rerender = function () {
    var card = $('authCard'); if (!card) return;
    var sc = card.scrollTop;
    Supa.renderModal(card);
    card.scrollTop = sc;
  };

  Supa.setMsg = function (text, cls) {
    Supa.ui.msg = text || ''; Supa.ui.msgCls = cls || 'err';
    var el = $('supaMsg');
    if (el) {
      el.textContent = Supa.ui.msg;
      el.classList.toggle('show', !!Supa.ui.msg);
      el.style.color = Supa.ui.msgCls === 'ok' ? '#0a8f4d' : '';
    }
  };

  function msgHtml() {
    var style = Supa.ui.msgCls === 'ok' ? ' style="color:#0a8f4d;font-weight:700"' : '';
    return '<div class="auth-msg' + (Supa.ui.msg ? ' show' : '') + '" id="supaMsg" role="alert" aria-live="polite"' + style + '>' + esc(Supa.ui.msg) + '</div>';
  }

  /* --------------------------------------------------------- player view */
  function playerViewHtml() {
    var me = Supa.me;
    var save = RA.G && RA.G.save;
    var nick = IDN.nickname || '닉네임 미설정';
    var rank = me && me.rank ? '#' + me.rank + '위' : '순위 집계 전';
    var isSub = !!(me && me.is_subadmin);
    var admRole = Supa.adminRole();
    var saved = isSavedOnDevice();
    var rp = me ? me.rp : (save ? save.rp : 0);
    var wins = me ? me.wins : (save ? save.wins : 0);
    var kills = me ? me.kills : (save ? save.kills : 0);
    var keys = save ? save.keys : (me ? me.keys : 0);
    var riva = save ? save.coins : (me ? me.pickles : 0);
    var badgeCls = admRole === 'owner' ? 'admin' : ((isSub || admRole === 'sub') ? 'subadmin' : 'user');
    var badgeTxt = admRole === 'owner' ? '👑 최고관리자' : ((isSub || admRole === 'sub') ? '🛡️ 부관리자' : (IDN.nickname ? '온라인' : '게스트'));
    var ic = admRole === 'owner' ? '👑' : ((isSub || admRole === 'sub') ? '🛡️' : (IDN.nickname ? '🏆' : '🙂'));

    var h = '<div class="auth-account">';
    h += '<div class="auth-status-card' + (IDN.nickname ? '' : ' guest') + (admRole === 'owner' ? ' admin' : ((isSub || admRole === 'sub') ? ' sub' : '')) + '">' +
      '<div class="asc-ic">' + ic + '</div>' +
      '<div class="asc-info"><b>' + esc(nick) + '</b><span>' + esc(rank) + ' · RP ' + fmt(rp) + '</span></div>' +
      '<em class="auth-role-badge ' + badgeCls + '">' + badgeTxt + '</em></div>';
    h += '<div class="auth-mini-stats">' +
      '<span>RP <b>' + fmt(rp) + '</b></span>' +
      '<span>승리 <b>' + fmt(wins) + '</b></span>' +
      '<span>킬 <b>' + fmt(kills) + '</b></span>' +
      '<span>열쇠 <b>' + fmt(keys) + '</b></span>' +
      '<span>💠 리바 <b>' + fmt(riva) + '</b></span>' +
      '</div>';
    h += '<div class="supa-saved' + (saved ? ' ok' : ' warn') + '" id="supaSavedNote">' +
      (saved ? '💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다' : '⚠️ 이 브라우저에 저장하지 못했습니다 (시크릿 모드?)') + '</div>';
    h += '<form class="auth-form" id="supaNickForm" autocomplete="off" novalidate>' +
      '<label class="auth-field" for="supaNick"><span>닉네임 <em>1~16자 · 전 세계 랭킹에 표시</em></span>' +
      '<input id="supaNick" name="nickname" type="text" maxlength="16" autocomplete="nickname" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="닉네임을 입력하세요" value="' + esc(IDN.nickname) + '"></label>' +
      msgHtml() +
      '<button class="auth-submit yellow" id="supaNickSave" type="submit">닉네임 저장 · 랭킹 참여</button>' +
      '</form>';
    h += '<p class="auth-note">가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.</p>';

    if (admRole === 'owner') {
      h += '<button type="button" class="auth-submit red" id="supaAdminOpen2">👑 최고관리자 콘솔 열기</button>';
    } else if (admRole === 'sub') {
      h += '<button type="button" class="auth-submit red" id="supaAdminOpen2">🛡️ 부관리자 콘솔 열기</button>';
    } else if (isSub) {
      h += '<button type="button" class="auth-submit yellow" id="supaSubEnter">🛡️ 부관리자 콘솔</button>';
    }
    if (!Supa.isAdminSession()) {
      h += '<button type="button" class="auth-submit blue" id="supaAdminOpen">👑 관리자 설정</button>';
    } else if (admRole === 'owner' || admRole === 'sub') {
      h += '<button type="button" class="auth-guest" id="supaAdminLogout2">🚪 관리자 로그아웃</button>';
    }
    h += '<button type="button" class="auth-guest" id="supaClose2">계속 플레이</button>';
    h += '</div>';
    return h;
  }

  /* ---------------------------------------------------------- admin login */
  function adminLoginHtml() {
    return '<div class="auth-account">' +
      '<form class="auth-form" id="supaAdminForm" autocomplete="off" novalidate>' +
      '<label class="auth-field" for="supaAdminPw"><span>최고관리자 비밀번호</span>' +
      '<input id="supaAdminPw" name="password" type="password" maxlength="64" autocomplete="current-password" enterkeyhint="go" placeholder="관리자 비밀번호"></label>' +
      msgHtml() +
      '<button class="auth-submit red" id="supaAdminSubmit" type="submit">👑 로그인 · 이 기기에 자동 저장</button>' +
      '</form>' +
      '<p class="auth-note">로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도 <b>로그아웃 버튼을 누르기 전까지 자동 로그인</b>됩니다.<br>전투 치트 · 배율은 항상 <b>기본 OFF</b>로 시작합니다.</p>' +
      '<button type="button" class="auth-guest" id="supaBackPlayer">← 돌아가기</button></div>';
  }

  /* ============================================================ ADMIN CONSOLE */
  function draftFromSettings() {
    var s = Supa.settings || {};
    var style = STYLES.indexOf(s.notice_style) >= 0 ? s.notice_style : 'info';
    var disc = Number(s.shop_discount);
    if (!(disc === disc) || disc < 0.1 || disc > 5) disc = 1;
    return {
      notice_text: typeof s.notice_text === 'string' ? s.notice_text : '',
      notice_enabled: !!s.notice_enabled,
      notice_style: style,
      notice_popup: !!s.notice_popup,
      shop_discount: disc
    };
  }
  function noticeTag(style) {
    if (style === 'event') return '🎉 이벤트';
    if (style === 'warn') return '⚠️ 주의';
    if (style === 'urgent') return '🚨 긴급';
    return '📢 전체 공지';
  }

  function adminConsoleHtml() {
    var role = Supa.adminRole() || 'owner';
    var owner = role === 'owner';
    var st = Supa.ui.settingsDraft || draftFromSettings();
    var tab = Supa.ui.adminTab || 'stats';
    if (!owner && tab === 'cheats') tab = 'stats';
    Supa.ui.adminTab = tab;

    var lab = (Supa.adminSession && Supa.adminSession.label) ? String(Supa.adminSession.label) : '';
    var title = owner ? '최고관리자' : '부관리자';
    if (lab && lab !== '최고관리자' && lab !== '부관리자') title += ' · ' + esc(lab);

    var h = '<div class="auth-account sac-wrap" style="text-align:left">';
    h += '<div class="auth-status-card admin"><div class="asc-ic">' + (owner ? '👑' : '🛡️') + '</div>' +
      '<div class="asc-info"><b>' + title + '</b>' +
      '<span>🔒 이 기기에 자동 저장됨</span></div>' +
      '<em class="auth-role-badge ' + (owner ? 'admin' : 'subadmin') + '">' + (owner ? 'OWNER' : 'SUB') + '</em></div>';

    h += '<div class="sac-tabs' + (owner ? '' : ' two') + '" role="tablist">';
    h += tabBtn('stats', '📊 통계·공지', tab);
    h += tabBtn('players', '👥 유저 관리', tab);
    if (owner) h += tabBtn('cheats', '🛡️ 치트·무기', tab);
    h += '</div>';
    h += msgHtml();

    if (tab === 'stats') h += sacStatsHtml(owner, st);
    else if (tab === 'players') h += sacPlayersHtml(owner);
    else h += sacCheatsHtml();

    h += '<div class="sac-footbtns">' +
      '<button type="button" class="sac-mini" id="supaGotoProfile">🙂 내 프로필</button>' +
      '<button type="button" class="sac-mini danger" id="supaAdminLogout">🚪 관리자 로그아웃</button>' +
      '</div>';
    h += '</div>';
    return h;
  }

  function tabBtn(id, label, cur) {
    return '<button type="button" class="sac-tab' + (cur === id ? ' active' : '') + '" role="tab" aria-selected="' + (cur === id ? 'true' : 'false') + '" data-sac-tab="' + id + '">' + label + '</button>';
  }
  function kpi(cls, label, val) {
    return '<div class="sac-kpi ' + cls + '"><span>' + label + '</span><b>' + val + '</b></div>';
  }

  function sacStatsHtml(owner, st) {
    var stt = Supa.ui.stats;
    var h = '<div class="sac-panel" data-sac-panel="stats">';
    if (!stt) h += '<div class="auth-note">통계 불러오는 중...</div>';
    else {
      var top = stt.top_player ? (esc(stt.top_player.nickname) + ' · ' + fmt(stt.top_player.rp) + ' RP') : '-';
      h += '<div class="sac-kpis">' +
        kpi('blue', '총 유저', fmt(stt.total_players)) +
        kpi('green', '24시간 활성', fmt(stt.active_24h)) +
        kpi('red', '차단', fmt(stt.banned)) +
        kpi('gold', '최고 RP', stt.top_player ? fmt(stt.top_player.rp) : '0') +
        kpi('', '총 판수', fmt(stt.total_matches)) +
        kpi('', '총 킬', fmt(stt.total_kills)) +
        kpi('', '평균 RP', fmt(stt.avg_rp)) +
        kpi('', '🛡️ 부관리자', fmt(stt.subadmins)) +
        '</div>';
      h += '<div class="sac-topline">👑 최고 RP 플레이어 · <b>' + top + '</b></div>';
      h += '<div class="sac-topline dim">💠 총 리바 ' + fmt(stt.total_pickles) + ' · 🔑 총 열쇠 ' + fmt(stt.total_keys) + ' · 총 승리 ' + fmt(stt.total_wins) + '</div>';
    }

    h += '<form class="auth-form" id="supaSetForm" autocomplete="off" novalidate style="text-align:left">';
    h += '<label class="auth-field" for="supaNoticeText"><span>전체 공지 문구 <em id="supaNoticeCount">' + esc(st.notice_text.length) + ' / 160</em></span>' +
      '<textarea id="supaNoticeText" maxlength="160" rows="2" class="sac-ta">' + esc(st.notice_text) + '</textarea></label>';
    h += '<label class="sac-check" for="supaNoticeOn"><input id="supaNoticeOn" type="checkbox"' + (st.notice_enabled ? ' checked' : '') + '><span>로비 상단에 공지 배너 표시</span></label>';

    if (owner) {
      h += '<div class="sac-flabel">공지 스타일</div>';
      h += '<div class="sac-styles" id="supaNoticeStyle" role="radiogroup" aria-label="공지 스타일">';
      [['info', '일반 파랑'], ['event', '이벤트 노랑'], ['warn', '주의 주황'], ['urgent', '긴급 빨강']].forEach(function (s) {
        var on = st.notice_style === s[0];
        h += '<button type="button" class="sac-style-btn st-' + s[0] + (on ? ' active' : '') + '" data-style="' + s[0] + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '"><i></i>' + s[1] + '</button>';
      });
      h += '</div>';
      h += '<label class="sac-check" for="supaNoticePopup"><input id="supaNoticePopup" type="checkbox"' + (st.notice_popup ? ' checked' : '') + '><span>🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)</span></label>';
    }

    h += '<div class="ann-banner ann-' + esc(st.notice_style || 'info') + ' sac-preview" id="supaNoticePreview" aria-label="공지 미리보기">' +
      '<span class="ann-tag" id="supaNoticePreviewTag">' + noticeTag(st.notice_style) + '</span>' +
      '<span class="ann-text" id="supaNoticePreviewText">' + esc(st.notice_text || '공지 미리보기') + '</span></div>';

    if (owner) {
      h += '<label class="auth-field" for="supaDiscount"><span>상점 가격 배율 <em>1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)</em></span>' +
        '<input id="supaDiscount" type="number" min="0.1" max="5" step="0.05" inputmode="decimal" value="' + esc(st.shop_discount) + '"></label>';
    } else {
      h += '<div class="sac-note">🛡️ 부관리자는 <b>공지 문구 · 배너 표시</b>만 변경할 수 있습니다.<br>상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.</div>';
    }
    h += '<button class="auth-submit yellow" id="supaSetSave" type="submit">💾 설정 저장</button>';
    h += '</form>';
    h += '<button type="button" class="sac-mini wide" id="supaStatsRefresh">🔄 통계 · 유저 새로고침</button>';
    h += '</div>';
    return h;
  }

  function sacPlayersHtml(owner) {
    var pl = Supa.ui.players;
    var q = Supa.ui.playerQuery || '';
    var h = '<div class="sac-panel" data-sac-panel="players">';
    h += '<div class="sac-searchwrap"><span aria-hidden="true">🔍</span><input id="supaPlayerSearch" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="닉네임 검색" value="' + esc(q) + '"></div>';
    if (!pl) h += '<div class="auth-note">불러오는 중...</div>';
    else if (!pl.length) h += '<div class="auth-note">' + (q ? '검색 결과가 없습니다.' : '아직 등록된 플레이어가 없습니다.') + '</div>';
    else {
      h += '<div class="sac-count">' + pl.length + '명' + (q ? ' · "' + esc(q) + '" 검색 결과' : '') + '</div>';
      h += '<div class="sac-plist">';
      for (var i = 0; i < pl.length; i++) h += playerCardHtml(pl[i], owner);
      h += '</div>';
    }
    h += '<div class="sac-note dim">🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.</div>';
    h += '<button type="button" class="sac-mini wide" id="supaRefreshPlayers">🔄 플레이어 새로고침</button>';
    h += '</div>';
    return h;
  }

  function playerCardHtml(p, owner) {
    var pid = esc(p.id);
    var editing = Supa.ui.editId === p.id;
    var confirmKind = (Supa.ui.confirm && Supa.ui.confirm.id === p.id) ? Supa.ui.confirm.kind : null;
    var isMe = p.id === Supa.playerId();
    var h = '<div class="sac-pcard' + (p.is_banned ? ' banned' : '') + (editing ? ' editing' : '') + '" data-pid="' + pid + '">';
    h += '<div class="sac-phead"><span class="sac-rank">#' + (p.rank || '-') + '</span><b class="sac-pname">' + esc(p.nickname) + '</b>' +
      (isMe ? '<em class="sac-badge me">나</em>' : '') +
      (p.is_subadmin ? '<em class="sac-badge sub">🛡️ 부관리자</em>' : '') +
      (p.is_banned ? '<em class="sac-badge ban">🚫 차단됨</em>' : '') + '</div>';
    h += '<div class="sac-pstats"><span>RP <b>' + fmt(p.rp) + '</b></span><span>승 <b>' + fmt(p.wins) + '</b></span><span>패 <b>' + fmt(p.losses) + '</b></span><span>킬 <b>' + fmt(p.kills) + '</b></span></div>';
    h += '<div class="sac-pcur"><span class="key">🔑 <b>' + fmt(p.keys) + '</b></span><span class="riva">💠 <b>' + fmt(p.pickles) + '</b></span></div>';

    if (editing) {
      h += '<div class="sac-edit">';
      h += '<label class="sac-ef"><span>닉네임</span><input data-efield="nickname" maxlength="16" autocapitalize="off" spellcheck="false" value="' + esc(p.nickname) + '"></label>';
      if (owner) {
        h += '<div class="sac-ef-grid">' +
          '<label class="sac-ef"><span>RP</span><input data-efield="rp" type="number" min="0" inputmode="numeric" value="' + (parseInt(p.rp, 10) || 0) + '"></label>' +
          '<label class="sac-ef"><span>승리</span><input data-efield="wins" type="number" min="0" inputmode="numeric" value="' + (parseInt(p.wins, 10) || 0) + '"></label>' +
          '<label class="sac-ef"><span>패배</span><input data-efield="losses" type="number" min="0" inputmode="numeric" value="' + (parseInt(p.losses, 10) || 0) + '"></label>' +
          '<label class="sac-ef"><span>킬</span><input data-efield="kills" type="number" min="0" inputmode="numeric" value="' + (parseInt(p.kills, 10) || 0) + '"></label>' +
          '</div>';
      }
      h += '<div class="sac-pbtns"><button type="button" class="sac-pbtn gold" data-pact="save-edit" data-id="' + pid + '">💾 저장</button>' +
        '<button type="button" class="sac-pbtn" data-pact="cancel-edit" data-id="' + pid + '">취소</button></div></div>';
    } else {
      if (owner) {
        h += '<div class="sac-pbtns sac-pbtns-6">' +
          '<button type="button" class="sac-pbtn keybtn" data-pact="adj" data-kind="keys" data-d="10" data-id="' + pid + '">🔑 +10</button>' +
          '<button type="button" class="sac-pbtn keybtn" data-pact="adj" data-kind="keys" data-d="50" data-id="' + pid + '">🔑 +50</button>' +
          '<button type="button" class="sac-pbtn keybtn" data-pact="adj" data-kind="keys" data-d="-10" data-id="' + pid + '">🔑 -10</button>' +
          '<button type="button" class="sac-pbtn rivabtn" data-pact="adj" data-kind="riva" data-d="100" data-id="' + pid + '">💠 +100</button>' +
          '<button type="button" class="sac-pbtn rivabtn" data-pact="adj" data-kind="riva" data-d="500" data-id="' + pid + '">💠 +500</button>' +
          '<button type="button" class="sac-pbtn rivabtn" data-pact="adj" data-kind="riva" data-d="-100" data-id="' + pid + '">💠 -100</button>' +
          '</div>';
        h += '<div class="sac-pbtns2">' +
          '<button type="button" class="sac-pbtn2" data-pact="edit" data-id="' + pid + '">✏️ 수정</button>' +
          '<button type="button" class="sac-pbtn2" data-pact="reset" data-id="' + pid + '">↺ 초기화</button>' +
          '<button type="button" class="sac-pbtn2' + (p.is_banned ? ' green' : '') + '" data-pact="ban" data-id="' + pid + '" data-banned="' + (p.is_banned ? '1' : '0') + '">' + (p.is_banned ? '✅ 차단해제' : '🚫 차단') + '</button>' +
          '<button type="button" class="sac-pbtn2 danger" data-pact="delete" data-id="' + pid + '">🗑️ 삭제</button>' +
          '<button type="button" class="sac-pbtn2 subbtn' + (p.is_subadmin ? ' on' : '') + '" data-pact="sub" data-id="' + pid + '" data-sub="' + (p.is_subadmin ? '1' : '0') + '">' + (p.is_subadmin ? '🛡️ 부관리자 해제' : '🛡️ 부관리자 임명') + '</button>' +
          '<button type="button" class="sac-pbtn2 unlockall" data-pact="unlockall" data-id="' + pid + '">🔓 전체 무기 해금</button>' +
          '</div>';
      } else {
        h += '<div class="sac-pbtns2">' +
          '<button type="button" class="sac-pbtn2" data-pact="edit" data-id="' + pid + '">✏️ 닉네임 수정</button>' +
          '<button type="button" class="sac-pbtn2' + (p.is_banned ? ' green' : '') + '" data-pact="ban" data-id="' + pid + '" data-banned="' + (p.is_banned ? '1' : '0') + '">' + (p.is_banned ? '✅ 차단해제' : '🚫 차단') + '</button>' +
          '</div>';
      }
      if (confirmKind === 'delete') {
        h += '<div class="sac-confirm"><span>정말 <b>' + esc(p.nickname) + '</b> 플레이어를 삭제할까요? 기록이 영구 삭제되며 되돌릴 수 없습니다.</span>' +
          '<div class="sac-pbtns"><button type="button" class="sac-pbtn danger" data-pact="confirm-delete" data-id="' + pid + '">🗑️ 정말 삭제</button>' +
          '<button type="button" class="sac-pbtn" data-pact="cancel-confirm" data-id="' + pid + '">취소</button></div></div>';
      } else if (confirmKind === 'reset') {
        h += '<div class="sac-confirm"><span><b>' + esc(p.nickname) + '</b>의 RP · 승리 · 패배 · 킬을 모두 0으로 초기화할까요?</span>' +
          '<div class="sac-pbtns"><button type="button" class="sac-pbtn danger" data-pact="confirm-reset" data-id="' + pid + '">↺ 정말 초기화</button>' +
          '<button type="button" class="sac-pbtn" data-pact="cancel-confirm" data-id="' + pid + '">취소</button></div></div>';
      }
    }
    h += '</div>';
    return h;
  }

  function cheatSwitch(key, ic, title, sub) {
    var on = !!(RA.AdminCheats && RA.AdminCheats[key]);
    return '<button type="button" class="sac-sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-cheat="' + key + '">' +
      '<span class="sac-sw-ic">' + ic + '</span>' +
      '<span class="sac-sw-tx"><b>' + title + '</b><em>' + sub + '</em></span>' +
      '<i class="sac-sw-state">' + (on ? 'ON' : 'OFF') + '</i></button>';
  }

  function sacCheatsHtml() {
    var A = RA.AdminCheats || {};
    var sp = Number(A.speed) || 1, jp = Number(A.jump) || 1;
    if (sp < 1) sp = 1; if (sp > 2.5) sp = 2.5;
    if (jp < 1) jp = 1; if (jp > 2.5) jp = 2.5;
    var h = '<div class="sac-panel" data-sac-panel="cheats">';
    h += '<div class="sac-note">⚡ 전투 치트는 <b>기본 전부 OFF</b> · 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)</div>';
    h += '<div class="sac-swlist">' +
      cheatSwitch('godMode', '🛡️', '무적 (God Mode)', '적의 공격에 피해 0') +
      cheatSwitch('oneShot', '💥', '한방킬 (One-Shot)', '내가 쏜 공격은 한 방에 처치') +
      cheatSwitch('infiniteAmmo', '∞', '무한탄창 (Infinite Ammo)', '재장전 없이 무한 탄약') +
      cheatSwitch('noCooldown', '⚡', '노쿨 (No Cooldown)', '사격 · 재장전 · 대시 쿨다운 0') +
      '</div>';
    h += '<div class="sac-slider"><div class="sac-sl-top"><span>🏃 이동속도 배율</span><b id="sacSpeedVal">' + sp.toFixed(1) + '×</b></div>' +
      '<input type="range" id="sacSpeed" min="1" max="2.5" step="0.1" value="' + sp + '" aria-label="이동속도 배율"></div>';
    h += '<div class="sac-slider"><div class="sac-sl-top"><span>🦘 점프력 배율</span><b id="sacJumpVal">' + jp.toFixed(1) + '×</b></div>' +
      '<input type="range" id="sacJump" min="1" max="2.5" step="0.1" value="' + jp + '" aria-label="점프력 배율"></div>';
    h += '<button type="button" class="auth-submit green" id="supaUnlockAll">🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)</button>';
    h += '<div class="sac-note dim">👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.</div>';
    h += '<div class="sac-self">' +
      '<button type="button" class="sac-pbtn keybtn" id="supaSelfKeys">🔑 나에게 열쇠 +100</button>' +
      '<button type="button" class="sac-pbtn rivabtn" id="supaSelfRiva">💠 나에게 리바 +1000</button>' +
      '</div>';
    h += '<div class="sac-note dim">내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.</div>';
    h += '</div>';
    return h;
  }

  /* ---------------------------------------------------------- modal render */
  function viewTitle() {
    if (Supa.ui.view !== 'admin') return '온라인 프로필';
    if (!Supa.isAdminSession()) return '관리자 로그인';
    return Supa.adminRole() === 'owner' ? '최고관리자 콘솔' : '부관리자 콘솔';
  }

  Supa.renderModal = function (card) {
    if (!card) return;
    var isAdminView = Supa.ui.view === 'admin';
    var head = '<div class="ra-modal-head"><div><div class="rm-kicker">RIVALS ARENA · ONLINE' + (isAdminView ? ' · ADMIN' : '') + '</div><h2>' + viewTitle() + '</h2></div>' +
      '<button type="button" class="ra-x" id="supaClose" aria-label="닫기">✕</button></div>';
    var bar = '<div class="auth-netbar ok" id="authNetBar" data-state="ok" role="status" aria-live="polite">' +
      '<b>🟢 Supabase 온라인 서버 연결됨</b><span>전 세계 랭킹 · 자동 동기화</span></div>';
    var body;
    if (!isAdminView) body = playerViewHtml();
    else body = Supa.isAdminSession() ? adminConsoleHtml() : adminLoginHtml();
    card.innerHTML = head + bar + body;
    bindModal();
  };

  /* ------------------------------------------------------------ admin data */
  function sessionLost(r) {
    var e = (r && r.error) || '';
    if (e === 'SESSION_EXPIRED' || e === 'SESSION_REVOKED' || e === '관리자 인증이 올바르지 않습니다') {
      clearAdminSession();
      Supa.ui.view = 'player'; Supa.ui.players = null; Supa.ui.stats = null; Supa.ui.editId = null; Supa.ui.confirm = null;
      toast(e === 'SESSION_EXPIRED' ? '관리자 세션이 만료되었습니다 · 다시 로그인해 주세요' : '관리자 권한이 해제되었습니다');
      Supa.rerender();
      return true;
    }
    if (r && r.offline) { /* offline: keep session, show nothing */ }
    return false;
  }

  function loadAdminData() {
    if (!Supa.isAdminSession()) return;
    var q = Supa.ui.playerQuery || '';
    Supa.adminStats().then(function (r) {
      if (r && r.ok) {
        Supa.ui.stats = r.stats;
        if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'stats') Supa.rerender();
      } else sessionLost(r);
    });
    Supa.adminListPlayers(q).then(function (r) {
      if (r && r.ok) {
        if ((Supa.ui.playerQuery || '') === q) {
          Supa.ui.players = r.players || [];
          if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'players') Supa.rerender();
        }
      } else sessionLost(r);
    });
  }
  Supa.loadAdminData = loadAdminData;

  function reloadPlayers() {
    if (!Supa.isAdminSession()) return;
    var q = Supa.ui.playerQuery || '';
    Supa.adminListPlayers(q).then(function (r) {
      if (r && r.ok) {
        if ((Supa.ui.playerQuery || '') === q) {
          Supa.ui.players = r.players || [];
          var active = document.activeElement ? document.activeElement.id : '';
          var psEl = $('supaPlayerSearch');
          var s0 = null, s1 = null;
          if (psEl) { try { s0 = psEl.selectionStart; s1 = psEl.selectionEnd; } catch (e0) {} }
          Supa.rerender();
          if (active === 'supaPlayerSearch') {
            var p2 = $('supaPlayerSearch');
            if (p2) { try { p2.focus(); p2.setSelectionRange(s0, s1); } catch (e1) {} }
          }
        }
      } else if (!sessionLost(r)) toast((r && r.error) || '플레이어 목록을 불러오지 못했습니다');
    });
  }

  function patchPlayerRow(id, r) {
    var pl = Supa.ui.players; if (!pl) return;
    for (var i = 0; i < pl.length; i++) {
      if (pl[i].id !== id) continue;
      var f = ['nickname', 'rp', 'wins', 'losses', 'kills', 'keys', 'pickles', 'is_banned', 'is_subadmin'];
      for (var j = 0; j < f.length; j++) if (r[f[j]] !== undefined) pl[i][f[j]] = r[f[j]];
      return;
    }
  }

  /* --------------------------------------------------------- admin actions */
  function doAdminLogin(pw) {
    if (Supa.ui.busy) return;
    if (!pw) { Supa.setMsg('관리자 비밀번호를 입력해 주세요'); sfx('deny'); return; }
    Supa.ui.busy = true;
    Supa.adminLogin(pw).then(function (r) {
      Supa.ui.busy = false;
      if (r && r.ok && r.token) {
        setAdminSession({ token: r.token, role: r.role || 'owner', label: r.label || '최고관리자' });
        Supa.ui.adminTab = 'stats'; Supa.ui.players = null; Supa.ui.stats = null;
        Supa.ui.settingsDraft = null; Supa.ui.msg = ''; Supa.ui.msgCls = '';
        Supa.ui.view = 'admin';
        Supa.rerender();
        sfx('buy');
        try { Supa.loadConfig(); } catch (e0) {}
        loadAdminData();
      } else {
        Supa.setMsg((r && r.error) || '관리자 비밀번호가 올바르지 않습니다'); sfx('deny');
      }
    });
  }

  function doSubadminEnter() {
    if (Supa.ui.busy) return;
    Supa.ui.busy = true;
    Supa.subadminEnter().then(function (r) {
      Supa.ui.busy = false;
      if (r && r.ok && r.token) {
        setAdminSession({ token: r.token, role: 'sub', label: r.label || IDN.nickname });
        Supa.ui.adminTab = 'stats'; Supa.ui.players = null; Supa.ui.stats = null;
        Supa.ui.settingsDraft = null; Supa.ui.msg = ''; Supa.ui.msgCls = '';
        Supa.ui.view = 'admin';
        Supa.rerender();
        sfx('buy');
        try { Supa.loadConfig(); } catch (e0) {}
        loadAdminData();
      } else {
        var e = (r && r.error) || '';
        var m = e === 'NOT_SUBADMIN' ? '부관리자로 임명된 플레이어만 들어갈 수 있습니다'
          : (e === 'BANNED' ? '차단된 플레이어입니다' : (e || '부관리자 콘솔에 들어가지 못했습니다'));
        Supa.setMsg(m); sfx('deny');
      }
    });
  }

  function doAdminLogout() {
    var had = Supa.isAdminSession();
    Supa.adminLogout().then(function () {
      clearAdminSession();
      Supa.ui.view = 'player'; Supa.ui.adminTab = 'stats';
      Supa.ui.players = null; Supa.ui.stats = null; Supa.ui.editId = null; Supa.ui.confirm = null;
      Supa.ui.msg = ''; Supa.ui.msgCls = '';
      Supa.rerender();
      sfx('ui');
      if (had) toast('관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다');
    });
  }

  function onPlayerAction(btn) {
    var act = btn.getAttribute('data-pact');
    var id = btn.getAttribute('data-id');
    if (!Supa.isAdminSession() || !id) return;
    function fail(r, fallback) { toast((r && r.error) || fallback); sfx('deny'); Supa.rerender(); }
    function selfSync() { if (id === Supa.playerId()) { try { Supa.syncFromSave(RA.G && RA.G.save, { silent: true }); } catch (e) {} } }

    if (act === 'adj') {
      var kind = btn.getAttribute('data-kind');
      var d = parseInt(btn.getAttribute('data-d'), 10) || 0;
      var dk = kind === 'keys' ? d : 0, dp = kind === 'riva' ? d : 0;
      btn.disabled = true;
      Supa.adminAdjust(id, dk, dp).then(function (r) {
        if (r && r.ok) {
          patchPlayerRow(id, r);
          toast((dk ? '🔑 ' + (dk > 0 ? '+' : '') + dk + ' · ' : '💠 ' + (dp > 0 ? '+' : '') + dp + ' · ') + (r.nickname || '') +
            ' (🔑 ' + fmt(r.keys) + ' · 💠 ' + fmt(r.pickles) + ')');
          sfx('buy');
          selfSync();
          Supa.rerender();
        } else fail(r, '지급/차감에 실패했습니다');
      });
      return;
    }
    if (act === 'unlockall') {
      if (!Supa.isOwner()) { toast('최고관리자만 전체 무기를 해금해 줄 수 있습니다'); sfx('deny'); return; }
      if (id === Supa.playerId()) {
        var nu = 0;
        try { nu = (RA.Core && RA.Core.unlockAllWeapons) ? RA.Core.unlockAllWeapons() : 0; } catch (eU) { nu = 0; }
        try { if (RA.Core && RA.Core.restoreOwnerLoadout) RA.Core.restoreOwnerLoadout(); } catch (eU2) {}
        sfx('unlock');
        toast(nu > 0 ? '🔓 내 전체 무기 ' + nu + '종 해금 완료! (일반 48 + 👑 OP 9 = 57종)' : '🔓 모든 무기가 이미 해금되어 있습니다 (일반 48 + 👑 OP 9 = 57종)');
        Supa.rerender();
        return;
      }
      // other players: weapon unlocks are device-local, so grant the full catalog key value via the existing RPC
      var totalKeys = 0;
      (RA.WEAPON_ORDER || []).forEach(function (wid) {
        var w = RA.WEAPONS[wid]; if (!w) return;
        if ((RA.STARTER_WEAPONS || []).indexOf(wid) >= 0) return;
        if ((w.keyCost || 0) > 0) totalKeys += (RA.Core && RA.Core.priceOf) ? RA.Core.priceOf(w.keyCost) : w.keyCost;
      });
      if (totalKeys <= 0) { toast('지급할 열쇠가 없습니다'); return; }
      btn.disabled = true;
      Supa.adminAdjust(id, totalKeys, 0).then(function (r) {
        if (r && r.ok) {
          patchPlayerRow(id, r);
          toast('🔓 전체 무기 해금용 🔑 ' + totalKeys + '개를 ' + (r.nickname || '') + '에게 지급했습니다 (무기 해금은 기기 저장)');
          sfx('unlock');
          Supa.rerender();
        } else fail(r, '지급에 실패했습니다');
      });
      return;
    }
    if (act === 'edit') { Supa.ui.editId = id; Supa.ui.confirm = null; sfx('ui'); Supa.rerender(); return; }
    if (act === 'cancel-edit') { Supa.ui.editId = null; Supa.rerender(); return; }
    if (act === 'save-edit') { saveEdit(id); return; }
    if (act === 'reset') { Supa.ui.confirm = { id: id, kind: 'reset' }; Supa.ui.editId = null; sfx('ui'); Supa.rerender(); return; }
    if (act === 'delete') { Supa.ui.confirm = { id: id, kind: 'delete' }; Supa.ui.editId = null; sfx('ui'); Supa.rerender(); return; }
    if (act === 'cancel-confirm') { Supa.ui.confirm = null; Supa.rerender(); return; }
    if (act === 'confirm-reset') {
      Supa.ui.confirm = null;
      Supa.adminResetPlayer(id).then(function (r) {
        if (r && r.ok) { patchPlayerRow(id, r); toast('↺ 기록을 초기화했습니다 · ' + (r.nickname || '')); sfx('buy'); selfSync(); Supa.rerender(); }
        else fail(r, '초기화에 실패했습니다');
      });
      return;
    }
    if (act === 'confirm-delete') {
      Supa.ui.confirm = null;
      Supa.adminDeletePlayer(id).then(function (r) {
        if (r && r.ok) {
          if (Supa.ui.players) Supa.ui.players = Supa.ui.players.filter(function (p) { return p.id !== id; });
          toast('🗑️ 플레이어를 삭제했습니다 · ' + (r.nickname || '')); sfx('buy'); Supa.rerender();
        } else fail(r, '삭제에 실패했습니다');
      });
      return;
    }
    if (act === 'ban') {
      var was = btn.getAttribute('data-banned') === '1';
      Supa.adminBan(id, !was).then(function (r) {
        if (r && r.ok) { patchPlayerRow(id, r); toast(!was ? '🚫 차단했습니다 · ' + (r.nickname || '') : '✅ 차단을 해제했습니다 · ' + (r.nickname || '')); sfx(!was ? 'deny' : 'buy'); Supa.rerender(); }
        else fail(r, '처리에 실패했습니다');
      });
      return;
    }
    if (act === 'sub') {
      var isSub = btn.getAttribute('data-sub') === '1';
      Supa.adminSetSubadmin(id, !isSub).then(function (r) {
        if (r && r.ok) { patchPlayerRow(id, r); toast(!isSub ? '🛡️ 부관리자로 임명했습니다 · ' + (r.nickname || '') : '🛡️ 부관리자에서 해제했습니다 · ' + (r.nickname || '')); sfx('buy'); Supa.rerender(); }
        else fail(r, '처리에 실패했습니다');
      });
      return;
    }
  }

  function saveEdit(id) {
    var box = document.querySelector('#authCard .sac-pcard[data-pid="' + id + '"]');
    if (!box) return;
    function val(f) { var el = box.querySelector('[data-efield="' + f + '"]'); return el ? el.value : ''; }
    var nick = String(val('nickname') || '').trim();
    if (!nick) { toast('닉네임을 1~16자로 입력해 주세요'); sfx('deny'); return; }
    var payload = { nickname: nick };
    if (Supa.isOwner()) {
      ['rp', 'wins', 'losses', 'kills'].forEach(function (f) {
        var n = parseInt(val(f), 10); if (!(n === n) || n < 0) n = 0;
        payload[f] = n;
      });
    }
    if (Supa.ui.busy) return;
    Supa.ui.busy = true;
    Supa.adminUpdatePlayer(id, payload).then(function (r) {
      Supa.ui.busy = false;
      if (r && r.ok) {
        patchPlayerRow(id, r);
        Supa.ui.editId = null;
        toast('✏️ 저장 완료 · ' + r.nickname + ' (RP ' + fmt(r.rp) + ' · 승 ' + fmt(r.wins) + ' · 킬 ' + fmt(r.kills) + ')');
        sfx('buy');
        if (id === Supa.playerId()) { try { Supa.syncFromSave(RA.G && RA.G.save, { silent: true }); } catch (e) {} }
      } else { toast((r && r.error) || '저장에 실패했습니다'); sfx('deny'); }
      Supa.rerender();
    });
  }

  function saveSettings(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (Supa.ui.busy || !Supa.isAdminSession()) return;
    var d = Supa.readDraft();
    if (Supa.ui.settingsDraft) { /* keep */ }
    Supa.ui.busy = true;
    Supa.adminSetSettings(d).then(function (r) {
      Supa.ui.busy = false;
      if (r && r.ok && r.settings) {
        Supa.settings = r.settings;
        Supa.ui.settingsDraft = null;
        Supa.setMsg('설정이 저장되었습니다', 'ok');
        try {
          if (RA.Core && RA.Core.applyConfig) {
            RA.Core.applyConfig({
              ok: true,
              announcement: {
                enabled: !!r.settings.notice_enabled, text: r.settings.notice_text || '',
                style: STYLES.indexOf(r.settings.notice_style) >= 0 ? r.settings.notice_style : 'info',
                popup: !!r.settings.notice_popup,
                updated_at: Math.floor(Date.parse(r.settings.updated_at) / 1000) || 0
              },
              price_multiplier: Number(r.settings.shop_discount) || 1
            });
          }
        } catch (e4) {}
        sfx('buy');
        Supa.rerender();
        Supa.setMsg('설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다', 'ok');
      } else { Supa.setMsg((r && r.error) || '설정 저장에 실패했습니다'); sfx('deny'); }
    });
  }

  function selfGrant(dk, dp) {
    var s = RA.G && RA.G.save;
    if (!s) return;
    if (!Supa.isOwner()) { toast('최고관리자만 지급할 수 있습니다'); sfx('deny'); return; }
    Supa.adminAdjust(Supa.playerId(), dk, dp).then(function (r) {
      if (r && r.ok) {
        toast((dk ? '🔑 나에게 +' + dk : '💠 나에게 +' + dp) + ' 지급 완료');
        sfx('buy');
        try { Supa.syncFromSave(s, { silent: true }); } catch (e) {}
        patchPlayerRow(Supa.playerId(), r);
        Supa.rerender();
      } else if (r && /찾을 수 없습니다/.test(r.error || '')) {
        // no server row yet (nickname not registered) → apply to this device only
        if (dk) { s.keys = Math.max(0, (parseInt(s.keys, 10) || 0) + dk); try { RA.Core.persistKeys(); } catch (e1) {} }
        if (dp) { s.coins = Math.max(0, (parseInt(s.coins, 10) || 0) + dp); try { RA.Core.saveSet('coins', s.coins); } catch (e2) {} }
        try { if (RA.Core && RA.Core.authChanged) RA.Core.authChanged(); } catch (e3) {}
        sfx('buy');
        toast((dk ? '🔑 +' + dk : '💠 +' + dp) + ' · 닉네임을 등록하면 서버와 동기화됩니다 (이 기기에만 적용)');
      } else { toast((r && r.error) || '지급에 실패했습니다'); sfx('deny'); }
    });
  }

  function updateNoticePreview() {
    var d = Supa.readDraft();
    var pv = $('supaNoticePreview'), tg = $('supaNoticePreviewTag'), tx = $('supaNoticePreviewText'), cc = $('supaNoticeCount');
    if (cc) cc.textContent = (d.notice_text || '').length + ' / 160';
    if (pv) pv.className = 'ann-banner ann-' + d.notice_style + ' sac-preview';
    if (tg) tg.textContent = noticeTag(d.notice_style);
    if (tx) tx.textContent = d.notice_text || '공지 미리보기';
  }

  /* --------------------------------------------------------------- bindings */
  function bindModal() {
    var c = $('supaClose'); if (c) c.addEventListener('click', function () { sfx('ui'); Supa.closeModal(); });
    var c2 = $('supaClose2'); if (c2) c2.addEventListener('click', function () { sfx('ui'); Supa.closeModal(); });
    var bp = $('supaBackPlayer'); if (bp) bp.addEventListener('click', function () { sfx('ui'); Supa.ui.view = 'player'; Supa.ui.msg = ''; Supa.rerender(); });
    var go = $('supaGotoProfile'); if (go) go.addEventListener('click', function () { sfx('ui'); Supa.ui.view = 'player'; Supa.ui.msg = ''; Supa.ui.editId = null; Supa.ui.confirm = null; Supa.rerender(); });

    var ao = $('supaAdminOpen');
    if (ao) ao.addEventListener('click', function () { sfx('ui'); Supa.ui.view = 'admin'; Supa.ui.msg = ''; Supa.ui.msgCls = ''; Supa.rerender(); });
    var ao2 = $('supaAdminOpen2');
    if (ao2) ao2.addEventListener('click', function () { sfx('ui'); Supa.ui.view = 'admin'; Supa.ui.msg = ''; Supa.rerender(); if (Supa.isAdminSession()) { try { Supa.loadConfig(); } catch (e0) {} loadAdminData(); } });

    var al = $('supaAdminLogout'); if (al) al.addEventListener('click', function () { sfx('ui'); doAdminLogout(); });
    var al2 = $('supaAdminLogout2'); if (al2) al2.addEventListener('click', function () { sfx('ui'); doAdminLogout(); });
    var se = $('supaSubEnter'); if (se) se.addEventListener('click', function () { sfx('ui'); doSubadminEnter(); });

    var nf = $('supaNickForm');
    if (nf) nf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (Supa.ui.busy) return;
      var raw = ($('supaNick') ? $('supaNick').value : '') || '';
      var n = Supa.setNickname(raw);
      if (!n) { Supa.setMsg('닉네임을 1~16자로 입력해 주세요'); sfx('deny'); return; }
      Supa.ui.busy = true;
      $('supaNick').value = n;
      Supa.syncFromSave(RA.G && RA.G.save, { silent: true }).then(function (me) {
        Supa.ui.busy = false;
        Supa.setMsg(me ? '저장됨 · 현재 ' + me.rank + '위 (RP ' + fmt(me.rp) + ')' : '닉네임이 저장되었습니다', 'ok');
        try { if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons(); } catch (e1) {}
        try { if (RA.Online && RA.Online.refresh) RA.Online.refresh(); } catch (e2) {}
        sfx('buy');
        Supa.rerender();
        Supa.setMsg(me ? '저장됨 · 현재 ' + me.rank + '위 (RP ' + fmt(me.rp) + ')' : '닉네임이 저장되었습니다', 'ok');
      });
    });

    var af = $('supaAdminForm');
    if (af) af.addEventListener('submit', function (e) {
      e.preventDefault();
      var pw = ($('supaAdminPw') ? $('supaAdminPw').value : '') || '';
      doAdminLogin(pw);
    });

    var sf = $('supaSetForm');
    if (sf) sf.addEventListener('submit', saveSettings);

    var nt = $('supaNoticeText');
    if (nt) nt.addEventListener('input', function () { Supa.ui.settingsDraft = Supa.readDraft(); updateNoticePreview(); });
    var no = $('supaNoticeOn');
    if (no) no.addEventListener('change', function () { Supa.ui.settingsDraft = Supa.readDraft(); });
    var np = $('supaNoticePopup');
    if (np) np.addEventListener('change', function () { Supa.ui.settingsDraft = Supa.readDraft(); });
    var dc = $('supaDiscount');
    if (dc) dc.addEventListener('input', function () { Supa.ui.settingsDraft = Supa.readDraft(); });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard .sac-style-btn'), function (b) {
      b.addEventListener('click', function () {
        sfx('ui');
        var st = Supa.ui.settingsDraft || Supa.readDraft();
        st.notice_style = b.getAttribute('data-style') || 'info';
        Supa.ui.settingsDraft = st;
        Array.prototype.forEach.call(document.querySelectorAll('#authCard .sac-style-btn'), function (x) {
          var on = x.getAttribute('data-style') === st.notice_style;
          x.classList.toggle('active', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        updateNoticePreview();
      });
    });

    var sr = $('supaStatsRefresh');
    if (sr) sr.addEventListener('click', function () {
      sfx('ui');
      Supa.adminStats().then(function (r) { if (r && r.ok) { Supa.ui.stats = r.stats; Supa.rerender(); } else sessionLost(r); });
      reloadPlayers();
    });

    var rp = $('supaRefreshPlayers');
    if (rp) rp.addEventListener('click', function () { sfx('ui'); reloadPlayers(); });

    var ps = $('supaPlayerSearch');
    if (ps) ps.addEventListener('input', function () {
      Supa.ui.playerQuery = ps.value || '';
      if (Supa.ui.searchTimer) clearTimeout(Supa.ui.searchTimer);
      Supa.ui.searchTimer = setTimeout(function () { Supa.ui.searchTimer = 0; reloadPlayers(); }, 300);
    });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-sac-tab]'), function (t) {
      t.addEventListener('click', function () {
        sfx('ui');
        Supa.ui.adminTab = t.getAttribute('data-sac-tab') || 'stats';
        Supa.ui.msg = ''; Supa.ui.msgCls = '';
        Supa.rerender();
        if (Supa.ui.adminTab === 'players' && Supa.ui.players === null) reloadPlayers();
        if (Supa.ui.adminTab === 'stats' && Supa.ui.stats === null) loadAdminData();
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-pact]'), function (b) {
      b.addEventListener('click', function () { onPlayerAction(b); });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard .sac-sw[data-cheat]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-cheat');
        if (!Supa.isOwner()) return;
        RA.AdminCheats[k] = !RA.AdminCheats[k];
        var on = !!RA.AdminCheats[k];
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        var st = b.querySelector('.sac-sw-state');
        if (st) st.textContent = on ? 'ON' : 'OFF';
        RA.Sfx.play(on ? 'buy' : 'ui');
      });
    });

    var spd = $('sacSpeed');
    if (spd) spd.addEventListener('input', function () {
      if (!Supa.isOwner()) return;
      var v = parseFloat(spd.value); if (!(v === v)) return;
      v = Math.max(1, Math.min(2.5, Math.round(v * 10) / 10));
      RA.AdminCheats.speed = v;
      var el = $('sacSpeedVal'); if (el) el.textContent = v.toFixed(1) + '×';
    });
    var jmp = $('sacJump');
    if (jmp) jmp.addEventListener('input', function () {
      if (!Supa.isOwner()) return;
      var v = parseFloat(jmp.value); if (!(v === v)) return;
      v = Math.max(1, Math.min(2.5, Math.round(v * 10) / 10));
      RA.AdminCheats.jump = v;
      var el = $('sacJumpVal'); if (el) el.textContent = v.toFixed(1) + '×';
    });

    var ua = $('supaUnlockAll');
    if (ua) ua.addEventListener('click', function () {
      if (!Supa.isOwner()) return;
      var n = 0;
      try { n = (RA.Core && RA.Core.unlockAllWeapons) ? RA.Core.unlockAllWeapons() : 0; } catch (e) { n = 0; }
      RA.Sfx.play('unlock');
      try { if (RA.Core && RA.Core.restoreOwnerLoadout) RA.Core.restoreOwnerLoadout(); } catch (eU3) {}
      toast(n > 0 ? '🔓 전체 무기 ' + n + '종 즉시 해금 완료! (기본 48 + 👑 OP 9 = 57종 · 무기고에서 바로 장착)' : '🔓 모든 무기가 이미 해금되어 있습니다 (기본 48 + 👑 OP 9 = 57종)');
    });

    var sk = $('supaSelfKeys'); if (sk) sk.addEventListener('click', function () { sfx('ui'); selfGrant(100, 0); });
    var sv = $('supaSelfRiva'); if (sv) sv.addEventListener('click', function () { sfx('ui'); selfGrant(0, 1000); });
  }

  Supa.readDraft = function () {
    var cur = Supa.ui.settingsDraft || draftFromSettings();
    var disc = parseFloat($('supaDiscount') ? $('supaDiscount').value : String(cur.shop_discount));
    if (!(disc === disc)) disc = cur.shop_discount;
    disc = Math.max(0.1, Math.min(5, Math.round(disc * 100) / 100));
    return {
      notice_text: ($('supaNoticeText') ? $('supaNoticeText').value : cur.notice_text) || '',
      notice_enabled: $('supaNoticeOn') ? !!$('supaNoticeOn').checked : !!cur.notice_enabled,
      notice_style: cur.notice_style || 'info',
      notice_popup: $('supaNoticePopup') ? !!$('supaNoticePopup').checked : !!cur.notice_popup,
      shop_discount: disc
    };
  };

  /* ------------------------------------------------------- session restore */
  function restoreAdminSession() {
    var saved = loadAdminSession();
    if (!saved) return Promise.resolve(null);
    return Supa.adminSessionCheck(saved.token).then(function (r) {
      if (r && r.ok) {
        Supa.adminSession = { token: saved.token, role: r.role || saved.role, label: r.label || saved.label || '' };
        syncCheatGate();
        refreshAdminChrome();
        adminSessionSideEffects(); // v6.0 — 30-day session restore re-applies owner OP loadout & badges
        return Supa.adminSession;
      }
      if (r && r.offline) return null; // offline: keep the saved token for the next load
      clearAdminSession();
      if (r && (r.error === 'SESSION_EXPIRED' || r.error === 'SESSION_REVOKED')) {
        toast('관리자 세션이 만료되었습니다 · 다시 로그인해 주세요');
      }
      return null;
    }).catch(function () { return null; });
  }
  Supa.restoreAdminSession = restoreAdminSession;

  /* ----------------------------------------------------------------- boot */
  var booted = false;
  Supa.boot = function () {
    if (booted) return; booted = true;
    try {
      // cheats never survive a reload / bfcache restore — session (login) does
      window.addEventListener('pagehide', function () { resetCheatFlags(); });
      window.addEventListener('pageshow', function (ev) { if (ev.persisted) { resetCheatFlags(); refreshAdminChrome(); } });
      document.addEventListener('visibilitychange', function () { if (document.hidden) resetCheatFlags(); });
      window.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' && e.code !== 'Escape') return;
        var ov = $('authOverlay');
        if (ov && !ov.classList.contains('hidden')) { Supa.closeModal(); }
      });
    } catch (e) {}
    restoreAdminSession();
    // guests who already picked a nickname resume their cloud row right away
    if (IDN.nickname && RA.G && RA.G.save) {
      Supa.syncFromSave(RA.G.save, { silent: true }).then(function () {
        try { if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons(); } catch (e2) {}
      });
    }
    refreshAdminChrome();
  };
})(window.RA);
