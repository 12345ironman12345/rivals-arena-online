/* RIVALS ARENA — Auth, Account Sync & Admin Console (v5.0)
   Tokens             : sessionStorage ONLY (this device / this tab) — never localStorage,
                        so Pickle '같이 쓰기' participants never overwrite each other's session.
   Admin token        : memory + sessionStorage ONLY — wiped on pagehide /
                        beforeunload / visibilitychange(hidden) / every reload,
                        with an immediate sendBeacon POST api/logout.
   Auth modal v5      : 플레이어 로그인 | 새 계정 가입 | 관리자(코드 · 계정) + 내 계정 화면. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';

  var Auth = RA.Auth = {};
  var G = null;
  var API = 'api/';
  var STATIC_MODE = (typeof window !== 'undefined' && window.__ONLINE_MODE__ === 'static');
  var STATIC_MSG = '온라인 서버(Supabase) 연결 대기 중 · 연결되면 전 세계 랭킹 & 멀티 대결이 열려요!';
  var USER_TOKEN_KEY = 'ra_user_token';
  var USER_PROFILE_SS_KEY = 'ra_session_profile'; // v4.4 — per-device cache of the own server profile
  var ADMIN_SS_KEY = 'ra_admin_token';
  var ADMIN_IDLE_MS = 30 * 60 * 1000;
  var STAT_KEYS = ['wins', 'losses', 'kills', 'deaths', 'hs', 'best_streak', 'matches', 'train_best', 'streak'];
  var MAX_CUR = 1e15 - 1; // 999,999,999,999,999 — stays within Number.MAX_SAFE_INTEGER
  // v4.4 — on a view-only link (or an offline / static copy) every fetch("api/...") is blocked or
  // answers with a non-JSON page, so login & admin login can never work there. Say so plainly.
  var OFFLINE_MSG = STATIC_MODE ? STATIC_MSG : "이 링크에서는 로그인할 수 없어요. 게임 주소를 일반 브라우저에서 열어 주세요.";
  var S = {
    initialized: false,
    backend: false,
    offline: false,
    user: null,
    userToken: null,
    admin: null,
    adminToken: null,
    adminDeadline: 0,
    busy: false,
    modalTab: 'login',
    view: 'forms',
    adminMode: 'code',
    consoleOpen: false,
    accounts: [],
    kpis: null,
    filter: 'all',
    query: '',
    detail: null,
    pendingDelete: null,
    syncing: false,
    syncTimer: 0,
    lastSig: '',
    applying: false,
    searchTimer: 0,
    consoleTab: 'accounts',
    settings: null,
    logs: [],
    logsLoaded: false,
    logFilter: 'all',
    pendingBulk: null,
    pendingForce: null,
    bulk: { pickles: '', keys: '', scope: 'active' }
  };

  function $(id) { return document.getElementById(id); }
  // v4.5 — while logged in (or admin) account data lives on the server; NEVER write shared
  // localStorage in Pickle '같이 쓰기' (any localStorage write reloads other participants' pages
  // and kicks them from rooms/matches). Core.storageSet routes to this device's sessionStorage.
  function acctSet(key, val) { if (RA.Core && RA.Core.storageSet) RA.Core.storageSet(key, val); else { try { sessionStorage.setItem(key, String(val)); } catch (e) {} } }
  function acctRemove(key) { if (RA.Core && RA.Core.storageRemove) RA.Core.storageRemove(key); else { try { sessionStorage.removeItem(key); } catch (e) {} } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) {
    var v = parseInt(n, 10) || 0;
    try { return v.toLocaleString('ko-KR'); } catch (e) { return String(v); }
  }
  function toast(msg) { if (RA.Core && RA.Core.toast) RA.Core.toast(msg); }
  function sfx(name) { try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play(name); } catch (e) {} }

  /* ============================================================
     API HELPER (fetch with graceful offline handling)
     ============================================================ */
  function setOffline(flag) {
    S.offline = !!flag;
    var el = $('offlineBadge');
    if (el) {
      el.classList.toggle('hidden', !S.offline || STATIC_MODE);
      el.title = S.offline ? OFFLINE_MSG : '';
    }
    try { paintNetStatus(); } catch (eNet) {}
  }

  function offlineResult() {
    setOffline(true);
    return { status: 0, ok: false, offline: true, viewOnly: true, data: { ok: false, offline: true, error: OFFLINE_MSG } };
  }

  function api(method, path, body, token) {
    if (STATIC_MODE) return Promise.resolve(offlineResult());
    var opts = { method: method, headers: { 'Accept': 'application/json' } };
    if (token) opts.headers['X-Auth-Token'] = token;
    if (body !== undefined && method !== 'GET' && method !== 'DELETE') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(API + path, opts).then(function (res) {
      if (!res || res.status === 0 || res.type === 'opaque') return offlineResult();
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = null; }
        // v4.4 — a view-only link / static page answers api/... with HTML (not JSON) or nothing at
        // all. Treat that as offline (not a vague "서버 응답 오류") so the login forms can explain it.
        if (!data || typeof data !== 'object') return offlineResult();
        if (!res.ok && !data.error) data.error = '요청에 실패했습니다 (' + res.status + ')';
        if (res.status) setOffline(false);
        return { status: res.status, ok: res.ok && data.ok !== false, data: data };
      });
    }).catch(function () {
      return offlineResult();
    });
  }

  function beaconLogout(token) {
    if (!token || STATIC_MODE) return;
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([JSON.stringify({ token: token })], { type: 'application/json' });
        if (navigator.sendBeacon(API + 'logout', blob)) return;
      }
    } catch (e) {}
    try {
      fetch(API + 'logout', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', 'X-Auth-Token': token },
        body: JSON.stringify({ token: token })
      }).catch(function () {});
    } catch (e2) {}
  }

  /* ============================================================
     TOKEN STORAGE (regular: localStorage / admin: session only)
     ============================================================ */
  // v4.4 — CRITICAL for Pickle '같이 쓰기': localStorage is shared across every participant's
  // device, so a login token stored there leaked one person's session into everyone's phone
  // (the host got overwritten by the other player's account). The token now lives ONLY in this
  // device's sessionStorage; any legacy ra_user_token left in localStorage is never read and
  // is deleted on boot.
  function loadUserToken() { try { return sessionStorage.getItem(USER_TOKEN_KEY) || null; } catch (e) { return null; } }
  function saveUserToken(t) {
    try { if (t) sessionStorage.setItem(USER_TOKEN_KEY, t); else sessionStorage.removeItem(USER_TOKEN_KEY); } catch (e) {}
    if (!t) { try { sessionStorage.removeItem(USER_PROFILE_SS_KEY); } catch (e2) {} }
  }

  /* ============================================================
     PUBLIC STATE HELPERS
     ============================================================ */
  Auth.isAdmin = function () { return !!(S.admin && S.adminToken); };
  Auth.isRoot = function () { return !!(S.admin && (S.admin.is_root || S.admin.role === 'admin')); };
  Auth.isLoggedIn = function () { return !!(S.admin || S.user); };
  Auth.statusLabel = function () {
    if (window.RA.Supa && RA.Supa.on) {
      var nick = RA.Supa.getNickname() || '게스트';
      var role = RA.Supa.adminRole ? RA.Supa.adminRole() : null;
      if (role === 'owner') return '👑 ' + nick;
      if (role === 'sub') return '🛡️ ' + nick;
      return nick;
    }
    if (S.admin) return S.admin.role === 'subadmin' ? '⭐ 부관리자 ∞' : '👑 ADMIN ∞';
    if (S.user) return S.user.display_name || S.user.username || '로그인됨';
    return '게스트';
  };
  Auth.currentUser = function () { return S.user; };
  Auth.currentAdmin = function () { return S.admin; };
  Auth.userToken = function () { return S.userToken || null; };
  Auth.adminToken = function () { return S.adminToken || null; };

  // v4.1 — role helpers.
  //   * Auth.isAdmin()  : 관리자 탭 세션(루트/부관리자)만 true — 관리자 콘솔 · 서버 관리 권한의 기준.
  //   * Auth.isElevatedUser() : 일반 로그인/세션 복원 계정의 서버 역할이 subadmin/admin 인 경우.
  //     (관리자 콘솔 권한은 주지 않고, 인게임 👑 치트만 허용한다.)
  //   * Auth.canCheat() : 인게임 👑 버튼/치트 드로어 허용 여부. 일반 user 역할은 절대 불가.
  function isElevatedUser() {
    return !!(S.user && S.userToken && (S.user.role === 'subadmin' || S.user.role === 'admin'));
  }
  Auth.isElevatedUser = isElevatedUser;
  Auth.canCheat = function () {
    if (S.admin && S.adminToken) return true;
    return isElevatedUser();
  };

  function refreshButtons() {
    var label = Auth.statusLabel();
    var supaAdm = !!(window.RA.Supa && RA.Supa.on && RA.Supa.isAdminSession && RA.Supa.isAdminSession());
    ['btnAccount', 'btnAccount2', 'btnAccount3', 'btnAccount4'].forEach(function (id, i) {
      var btn = $(id);
      if (!btn) return;
      btn.classList.toggle('is-admin-acct', !!S.admin || supaAdm);
      btn.classList.toggle('is-user-acct', !S.admin && !supaAdm && !!S.user);
      btn.dataset.state = (S.admin || supaAdm) ? 'admin' : (S.user ? 'user' : 'guest');
      var lbl = $(['acctLabel', 'acctLabel2', 'acctLabel3', 'acctLabel4'][i]);
      if (lbl) lbl.textContent = label;
    });
    var showLogout = !!(S.admin || S.user);
    ['btnQuickLogout', 'btnQuickLogout2', 'btnQuickLogout3', 'btnQuickLogout4'].forEach(function (id) {
      var b = $(id);
      if (b) b.classList.toggle('hidden', !showLogout);
    });
    document.body.classList.toggle('is-admin', !!S.admin);
    document.body.classList.toggle('is-subadmin', !!(S.admin && S.admin.role === 'subadmin') || isElevatedUser());
    try { paintNetStatus(); } catch (eNet2) {}
  }
  Auth.refreshButtons = refreshButtons;

  // v4.1 — re-read the signed-in account profile so a server-side role change
  // (subadmin demoted) or a revoked session takes effect right away.
  var lastProfileCheck = 0;
  function handleProfileRefresh(r, tok) {
    if (!S.user || S.userToken !== tok || S.admin) return;
    if (r.ok && r.data && r.data.profile) {
      var prevRole = String(S.user.role || 'user');
      S.user = r.data.profile;
      if (String(S.user.role || 'user') !== prevRole) {
        // demoted (or promoted): drop every active cheat and repaint 👑 immediately
        resetCheats();
        authChangedUI();
      } else if (RA.Core && RA.Core.syncAdminCheatUI) {
        try { RA.Core.syncAdminCheatUI(); } catch (eSc) {}
      }
    } else if (r.status === 401 || r.status === 403) {
      // session revoked elsewhere: demoted / force-logged-out / banned
      S.user = null; S.userToken = null; S.lastSig = '';
      saveUserToken(null);
      resetCheats();
      refreshButtons();
      authChangedUI();
      if (r.status === 403 && r.data && r.data.error) toast(r.data.error);
    }
  }
  function refreshProfile() {
    if (!S.user || !S.userToken || S.admin) return;
    var tok = S.userToken;
    lastProfileCheck = Date.now();
    api('GET', 'me', undefined, tok).then(function (r) { handleProfileRefresh(r, tok); });
  }
  Auth.refreshProfile = refreshProfile;

  function authChangedUI() {
    refreshButtons();
    if (RA.Core && RA.Core.authChanged) {
      try { RA.Core.authChanged(); } catch (e) {}
    }
  }

  /* ============================================================
     PROFILE <-> LOCAL GAME SAVE
     ============================================================ */
  function applyProfile(p) {
    if (!G) G = RA.G;
    if (!G || !p) return;
    S.applying = true;
    try {
      var s = G.save;
      s.coins = Math.max(0, parseInt(p.pickles, 10) || 0);
      s.keys = Math.max(0, parseInt(p.keys, 10) || 0);
      s.rp = Math.max(0, parseInt(p.rp, 10) || 0);
      if (p.online_rewards_total != null) {
        // Server-authoritative count of online +1 key rewards already included in p.keys.
        s.online_rewards_seen = Math.max(0, parseInt(p.online_rewards_total, 10) || 0);
        try { acctSet('ra_online_rewards_seen', String(s.online_rewards_seen)); } catch (eRs) {}
      }
      s._starterPending = 0; s._keysPending = 0;
      s.starter_granted = 1; s.keys_granted = 1;
      try {
        acctSet('ra_coins', String(s.coins));
        acctSet('ra_keys', String(s.keys));
        acctSet('ra_rp', String(s.rp));
        acctSet('ra_starter_granted', '1');
        acctSet('ra_keys_starter_granted', '1');
      } catch (e1) {}

      var ul = Array.isArray(p.unlocked_weapons) ? p.unlocked_weapons : [];
      s.unlocked = {};
      ul.forEach(function (wid) { if (RA.WEAPONS && RA.WEAPONS[wid] && !(RA.isOpWeapon && RA.isOpWeapon(wid))) s.unlocked[wid] = 1; });
      (RA.STARTER_WEAPONS || []).forEach(function (wid) { s.unlocked[wid] = 1; });
      try { acctSet('ra_unlocked_weapons', JSON.stringify(Object.keys(s.unlocked))); } catch (e2) {}

      // v3.6: 4-slot match loadout (ra_loadout) synced with the account profile
      var loIn = (p.loadout && typeof p.loadout === 'object') ? p.loadout : null;
      var loWant = (RA.Core && RA.Core.sanitizeLoadout)
        ? RA.Core.sanitizeLoadout(loIn, function (wid) { return (RA.STARTER_WEAPONS || []).indexOf(wid) >= 0 || !!s.unlocked[wid]; })
        : { primary: 'ar', secondary: 'pistol', melee: 'knife', utility: 'grenade' };
      // v4.3 fix — OP (admin-only) weapons are session-only and never sent to / returned from
      // the server (snapshot() strips them), so a profile refresh would otherwise reset an
      // equipped OP weapon slot back to its default. While the session may cheat (admin tab
      // or subadmin/admin account), keep any valid OP weapon already equipped in memory.
      // When Auth.canCheat() is false (regular user / guest / logout / demoted) nothing is
      // preserved and every OP weapon is sanitized away as before.
      if (RA.Core && RA.Core.opAllowed && RA.Core.opAllowed() && s.loadout && typeof s.loadout === 'object') {
        ['primary', 'secondary', 'melee', 'utility'].forEach(function (slot) {
          var cur = s.loadout[slot];
          if (typeof cur === 'string' && RA.WEAPONS && RA.WEAPONS[cur] && RA.slotOf(cur) === slot && RA.isOpWeapon && RA.isOpWeapon(cur)) {
            loWant[slot] = cur;
          }
        });
      }
      s.loadout = loWant;
      try { acctSet('ra_loadout', JSON.stringify(s.loadout)); } catch (eLo) {}

      var ownSkins = Array.isArray(p.owned_skins) ? p.owned_skins : [];
      var skinMap = {}; ownSkins.forEach(function (id) { skinMap[id] = 1; });
      if (RA.SKINS) {
        RA.SKINS.forEach(function (sk) {
          var freeSk = sk.price === 0 || sk.id === 'classic';
          // v22.2 — key-bought pattern skins stay owned on this device even if the old profile lacks the list
          var own = freeSk || !!skinMap[sk.id] || (sk.keyPrice ? !!s['skin_own_' + sk.id] : false);
          s['skin_own_' + sk.id] = own ? 1 : 0;
          try {
            if (own) acctSet('ra_skin_own_' + sk.id, '1');
            else acctRemove('ra_skin_own_' + sk.id);
          } catch (e3) {}
        });
      }
      if (RA.WEAPON_ORDER) {
        RA.WEAPON_ORDER.forEach(function (wid) {
          var cur = s['skin_' + wid];
          if (!cur || !s['skin_own_' + cur]) {
            s['skin_' + wid] = 'classic';
            try { acctSet('ra_skin_' + wid, 'classic'); } catch (e4) {}
          }
        });
      }

      var ownedAv = (p.owned_avatar && typeof p.owned_avatar === 'object') ? p.owned_avatar : {};
      var eqAv = (p.equipped_avatar && typeof p.equipped_avatar === 'object') ? p.equipped_avatar : {};
      (RA.AVATAR_KINDS || ['head', 'outfit', 'face']).forEach(function (kind) {
        var list = RA.AVATAR[kind + 's'], byId = RA.AVATAR[kind + 's_BY_ID'];
        if (!list) return;
        var hasOwn = Array.isArray(ownedAv[kind]);
        var hasEq = typeof eqAv[kind] === 'string' && !!byId[eqAv[kind]];
        // v7.0 — old server profiles have no back/aura keys: keep this device's local cosmetics untouched
        if (kind !== 'head' && kind !== 'outfit' && kind !== 'face' && !hasOwn && !hasEq) return;
        var ownedList = hasOwn ? ownedAv[kind] : [];
        var ownMap = {}; ownedList.forEach(function (id) { ownMap[id] = 1; });
        list.forEach(function (it) {
          var free = (RA.AVATAR_FREE ? RA.AVATAR_FREE(it) : it.price === 0);
          var localOwn = !!s['av_own_' + kind + '_' + it.id];
          // key(🔑)-purchased cosmetics are device-earned: keep local ownership even if the server list lacks them
          var own = free || !!ownMap[it.id] || (it.keyPrice ? localOwn : false);
          s['av_own_' + kind + '_' + it.id] = own ? 1 : 0;
          try {
            if (own) acctSet('ra_av_own_' + kind + '_' + it.id, '1');
            else acctRemove('ra_av_own_' + kind + '_' + it.id);
          } catch (e5) {}
        });
        var wantEq = hasEq ? eqAv[kind] : s['av_' + kind];
        if (!wantEq || !byId[wantEq] || !s['av_own_' + kind + '_' + wantEq]) wantEq = list[0].id;
        s['av_' + kind] = wantEq;
        try { acctSet('ra_av_' + kind, wantEq); } catch (e6) {}
      });

      if (p.quests && typeof p.quests === 'object' && p.quests.daily) {
        G.quests = p.quests;
        if (!G.quests.miles) G.quests.miles = {};
        if (!Array.isArray(G.quests.maps)) G.quests.maps = [];
        if (!Array.isArray(G.quests.weapons)) G.quests.weapons = [];
        try { acctSet('ra_quests', JSON.stringify(G.quests)); } catch (e7) {}
      }

      if (p.stats && typeof p.stats === 'object') {
        STAT_KEYS.forEach(function (k) {
          if (p.stats[k] != null) {
            var val = Math.max(0, parseInt(p.stats[k], 10) || 0);
            s[k] = val;
            try { acctSet('ra_' + k, String(val)); } catch (e8) {}
          }
        });
      }
      S.lastSig = snapshotSig();
      // Per-device cache so a reload inside this device shows OUR profile immediately,
      // never another participant's values that sit in the shared localStorage.
      try { sessionStorage.setItem(USER_PROFILE_SS_KEY, JSON.stringify(p)); } catch (eCache) {}
    } finally {
      S.applying = false;
    }
    if (RA.Core && RA.Core.paintWallets) {
      try { RA.Core.paintWallets(); } catch (e9) {}
    }
    if (RA.FPS && RA.FPS.buildHotbar) {
      try { RA.FPS.buildHotbar(); } catch (e10) {}
    }
  }

  function snapshot() {
    if (!G) G = RA.G;
    if (!G) return null;
    var s = G.save;
    var weapons = Object.keys(s.unlocked || {}).filter(function (w) { return RA.WEAPONS && RA.WEAPONS[w] && s.unlocked[w] && !(RA.isOpWeapon && RA.isOpWeapon(w)); });
    (RA.STARTER_WEAPONS || []).forEach(function (w) { if (weapons.indexOf(w) < 0) weapons.push(w); });
    var ownedSkins = (RA.SKINS || []).filter(function (sk) { return !!s['skin_own_' + sk.id]; }).map(function (sk) { return sk.id; });
    var ownedAvatar = {};
    (RA.AVATAR_KINDS || ['head', 'outfit', 'face']).forEach(function (k) {
      ownedAvatar[k] = (RA.AVATAR[k + 's'] || []).filter(function (it) { return !!s['av_own_' + k + '_' + it.id]; }).map(function (it) { return it.id; });
    });
    var stats = {};
    STAT_KEYS.forEach(function (k) { stats[k] = Math.max(0, parseInt(s[k], 10) || 0); });
    var lo = s.loadout || (RA.Core && RA.Core.defaultLoadout ? RA.Core.defaultLoadout() : { primary: 'ar', secondary: 'pistol', melee: 'knife', utility: 'grenade' });
    var dLo = (RA.Core && RA.Core.defaultLoadout) ? RA.Core.defaultLoadout() : { primary: 'ar', secondary: 'pistol', melee: 'knife', utility: 'grenade' };
    // OP (admin-only) weapons are session-only: never persisted to the account/server.
    var loadout = {};
    ['primary', 'secondary', 'melee', 'utility'].forEach(function (slot) {
      var wid = lo[slot];
      loadout[slot] = (wid && RA.WEAPONS[wid] && !(RA.isOpWeapon && RA.isOpWeapon(wid))) ? wid : dLo[slot];
    });
    return {
      pickles: Math.max(0, parseInt(s.coins, 10) || 0),
      keys: Math.max(0, parseInt(s.keys, 10) || 0),
      online_rewards_seen: Math.max(0, parseInt(s.online_rewards_seen, 10) || 0),
      rp: Math.max(0, parseInt(s.rp, 10) || 0),
      unlocked_weapons: weapons,
      loadout: loadout,
      owned_skins: ownedSkins,
      owned_avatar: ownedAvatar,
      equipped_avatar: (function () { var e = {}; (RA.AVATAR_KINDS || ['head', 'outfit', 'face']).forEach(function (k) { e[k] = s['av_' + k]; }); return e; })(),
      quests: G.quests || {},
      stats: stats
    };
  }

  function snapshotSig() {
    try { return JSON.stringify(snapshot()); } catch (e) { return ''; }
  }

  /* ============================================================
     PROGRESS SYNC (regular user, debounced POST api/sync)
     ============================================================ */
  Auth.markDirty = function () {
    if (S.applying || S.admin || !S.user || !S.userToken) return;
    scheduleSync();
  };

  function scheduleSync() {
    if (S.syncTimer) clearTimeout(S.syncTimer);
    S.syncTimer = setTimeout(function () { S.syncTimer = 0; doSync(); }, 750);
  }

  function doSync() {
    if (S.applying || S.admin || !S.user || !S.userToken || S.syncing) return;
    var sig = snapshotSig();
    if (sig === S.lastSig) return;
    var payload = snapshot();
    S.syncing = true;
    api('POST', 'sync', payload, S.userToken).then(function (r) {
      S.syncing = false;
      if (r.ok && r.data.profile) {
        var prevRole = String((S.user && S.user.role) || 'user');
        S.user = r.data.profile;
        if (String(S.user.role || 'user') !== prevRole) { resetCheats(); authChangedUI(); }
        if (snapshotSig() === sig) S.lastSig = sig;
        else scheduleSync();
      } else if (r.status === 401 || r.status === 403) {
        S.user = null; S.userToken = null; saveUserToken(null); S.lastSig = '';
        resetCheats();
        if (r.data && r.data.error) toast(r.data.error);
        authChangedUI();
      } else if (r.status >= 400 && r.status < 500) {
        S.lastSig = sig; // stop retry loop for rejected payloads
      }
      // offline: leave lastSig untouched so the next poll retries after reconnect
    });
  }

  function checkDirty() {
    if (S.applying || S.admin || !S.user || !S.userToken || S.syncing) return;
    if (snapshotSig() !== S.lastSig) scheduleSync();
  }

  /* ============================================================
     LOGOUT / AUTO-LOGOUT
     ============================================================ */
  function closeConsoleUI() {
    S.consoleOpen = false;
    var ov = $('adminConsole'); if (ov) ov.classList.add('hidden');
    var sh = $('adminShell'); if (sh) sh.innerHTML = '';
    if (RA.Core && RA.Core.syncCursor) RA.Core.syncCursor();
  }

  function resetCheats() {
    if (RA.Core && RA.Core.resetAdminCheats) { try { RA.Core.resetAdminCheats(true); } catch (e) {} }
  }

  function wipeAdminLocal() {
    var had = !!(S.admin || S.adminToken);
    S.admin = null; S.adminToken = null; S.adminDeadline = 0;
    S.accounts = []; S.kpis = null; S.detail = null; S.pendingDelete = null;
    S.consoleTab = 'accounts'; S.settings = null; S.logs = []; S.logsLoaded = false; S.logFilter = 'all';
    S.pendingBulk = null; S.pendingForce = null;
    // Admin combat cheats MUST reset to all OFF the moment the admin session ends.
    resetCheats();
    try { sessionStorage.removeItem(ADMIN_SS_KEY); } catch (e) {}
    closeConsoleUI();
    document.body.classList.remove('is-admin');
    document.body.classList.remove('is-subadmin');
    if (had) {
      authChangedUI();
    } else {
      refreshButtons();
    }
  }

  function restoreUserAfterAdmin() {
    if (!S.user || !S.userToken) return;
    var tok = S.userToken;
    api('GET', 'me', undefined, tok).then(function (r) {
      if (r.ok && r.data.profile && S.userToken === tok && !S.admin) {
        S.user = r.data.profile;
        applyProfile(r.data.profile);
        authChangedUI();
      }
    });
  }

  function logoutAdmin(showToast) {
    var tok = S.adminToken;
    wipeAdminLocal();
    if (tok) api('POST', 'logout', { token: tok }, tok).then(function () {});
    closeAuthModal();
    if (!S.user) { S.view = 'forms'; S.modalTab = 'login'; }
    if (showToast !== false) { toast('관리자 로그아웃 완료'); sfx('ui'); }
    restoreUserAfterAdmin();
  }

  Auth.logout = function () {
    if (S.admin) { logoutAdmin(true); return; }
    if (!S.user && !S.userToken) {
      if (S.userToken) { var t0 = S.userToken; S.userToken = null; saveUserToken(null); api('POST', 'logout', { token: t0 }, t0); }
      refreshButtons();
      return;
    }
    var tok = S.userToken;
    S.user = null; S.userToken = null; S.lastSig = '';
    saveUserToken(null);
    resetCheats();
    if (S.syncTimer) { clearTimeout(S.syncTimer); S.syncTimer = 0; }
    if (tok) api('POST', 'logout', { token: tok }, tok).then(function () {});
    S.view = 'forms'; S.modalTab = 'login';
    closeAuthModal();
    authChangedUI();
    toast('로그아웃 되었습니다');
    sfx('ui');
  };

  // CRITICAL: leaving the page / hiding it logs admin out immediately.
  function adminKillOnLeave() {
    if (!S.admin && !S.adminToken) return;
    var tok = S.adminToken;
    wipeAdminLocal();
    beaconLogout(tok);
  }

  /* ============================================================
     AUTH MODAL v5 — 플레이어 로그인 | 새 계정 가입 | 관리자(코드·계정)
     ============================================================ */
  function authModalOpen() {
    var ov = $('authOverlay');
    return !!(ov && !ov.classList.contains('hidden'));
  }

  function closeAuthModal() {
    var ov = $('authOverlay');
    if (ov) ov.classList.add('hidden');
    S.busy = false;
    if (RA.Core && RA.Core.syncCursor) RA.Core.syncCursor();
  }

  // Top-of-modal connection status bar (online / view-only link).
  function netBarHtml() {
    if (STATIC_MODE) {
      return '<div class="auth-netbar off" id="authNetBar" data-state="static" role="status" aria-live="polite">' +
        '<span class="anb-dot"></span><b>🌐 온라인 서버(Supabase) 연결 대기 중</b><span>연결되면 전 세계 랭킹 &amp; 멀티 대결이 열려요!</span></div>';
    }
    if (S.offline) {
      return '<div class="auth-netbar off" id="authNetBar" data-state="off" role="status" aria-live="polite">' +
        '<b>📡 보기 전용 링크 — 로그인 불가 · 일반 브라우저에서 열기</b></div>';
    }
    return '<div class="auth-netbar ok" id="authNetBar" data-state="ok" role="status" aria-live="polite">' +
      '<b>🟢 서버 연결됨</b><span>로그인 · 계정 저장 가능</span></div>';
  }

  // Reflect connection state on the lobby account chips and the open modal's status bar.
  function paintNetStatus() {
    var off = !!S.offline;
    ['btnAccount', 'btnAccount2', 'btnAccount3', 'btnAccount4'].forEach(function (id) {
      var b = $(id); if (!b) return;
      b.classList.toggle('is-net-off', off);
      b.classList.toggle('is-net-on', !off);
      b.setAttribute('data-net', off ? 'offline' : 'online');
      b.title = STATIC_MODE ? STATIC_MSG : (off ? "📡 보기 전용 링크 — 로그인 불가 · 일반 브라우저에서 열기" : '🟢 서버 연결됨 · 계정');
    });
    var bar = $('authNetBar');
    if (bar) {
      var want = STATIC_MODE ? 'static' : (off ? 'off' : 'ok');
      if (bar.getAttribute('data-state') !== want) bar.outerHTML = netBarHtml();
    }
    var warn = $('authOfflineWarn');
    var panels = document.querySelector('#authCard .auth-panels');
    if (off && !STATIC_MODE && panels && !warn) {
      var w = document.createElement('div');
      w.className = 'auth-warn'; w.id = 'authOfflineWarn';
      w.innerHTML = '📡 보기 전용 링크에서는 로그인할 수 없어요.<br>게임 주소를 일반 브라우저에서 열어 주세요.';
      panels.parentNode.insertBefore(w, panels);
    } else if (!off && warn && warn.parentNode) {
      warn.parentNode.removeChild(warn);
    }
  }

  // Clean Korean error text for every outcome (view-only link, 400/401/403/409/5xx, network).
  function authErrorText(r, fallback) {
    if (!r) return fallback || '요청에 실패했어요. 잠시 후 다시 시도해 주세요.';
    if (r.offline || (r.data && r.data.offline)) return OFFLINE_MSG;
    var e = r.data && typeof r.data.error === 'string' ? r.data.error.trim() : '';
    if (e) return e;
    var st = r.status || 0;
    if (st === 400) return '입력한 내용을 다시 확인해 주세요.';
    if (st === 401) return '아이디 또는 비밀번호가 올바르지 않습니다.';
    if (st === 403) return '정지되었거나 권한이 없는 계정입니다.';
    if (st === 404) return '요청한 주소를 찾을 수 없어요. 잠시 후 다시 시도해 주세요.';
    if (st === 409) return '이미 사용 중인 아이디입니다.';
    if (st === 429) return '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.';
    if (st >= 500) return '서버에 문제가 생겼어요 (' + st + '). 잠시 후 다시 시도해 주세요.';
    return fallback || ('요청에 실패했어요 (' + (st || '네트워크') + ')');
  }

  function authMsg(text) {
    var el = $('authMsg');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('show', !!text);
    if (text) { try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }

  // Loading state for the submit button of the form currently being submitted.
  function setBusy(busy, btnId, label) {
    S.busy = !!busy;
    var btn = btnId ? $(btnId) : null;
    if (!btn) return;
    btn.disabled = !!busy;
    btn.classList.toggle('is-busy', !!busy);
    if (busy) {
      if (!btn.dataset.idleLabel) btn.dataset.idleLabel = btn.textContent;
      btn.textContent = label || '처리 중...';
    } else if (btn.dataset.idleLabel) {
      btn.textContent = btn.dataset.idleLabel;
    }
  }

  Auth.openModal = function (tab) {
    // Phase 2 — Supabase online: profile / persistent admin console are handled by Supa.
    if (window.RA.Supa && RA.Supa.on && RA.Supa.openModal) {
      sfx('ui');
      RA.Supa.openModal(tab === 'login' ? 'player' : 'auto');
      return;
    }
    S.busy = false;
    if (STATIC_MODE) { S.modalTab = 'login'; S.view = 'forms'; }
    else if (tab) { S.modalTab = tab; S.view = 'forms'; }
    else if (S.admin || S.user) { S.view = 'account'; }
    else { S.view = 'forms'; if (['login', 'register', 'admin'].indexOf(S.modalTab) < 0) S.modalTab = 'login'; }
    if (S.view === 'forms') S.adminMode = 'code';
    renderAuthModal();
    var ov = $('authOverlay');
    if (ov) ov.classList.remove('hidden');
    if (RA.Core && RA.Core.syncCursor) RA.Core.syncCursor();
  };

  function pwEyeBtn(inputId, label) {
    return '<button type="button" class="auth-pw-eye" data-pw-toggle="' + inputId + '" aria-label="' + (label || '비밀번호') + ' 보기" aria-pressed="false"><svg class="ic"><use href="#t-eye"></use></svg></button>';
  }

  function loginPanelHtml() {
    return '<form class="auth-form" id="authFormLogin" autocomplete="off" novalidate>' +
      '<label class="auth-field" for="loginUser"><span>아이디</span>' +
        '<input id="loginUser" name="username" type="text" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="아이디"></label>' +
      '<div class="auth-field"><label for="loginPass">비밀번호</label>' +
        '<div class="auth-pw-wrap"><input id="loginPass" name="password" type="password" maxlength="64" autocomplete="current-password" enterkeyhint="go" placeholder="비밀번호">' + pwEyeBtn('loginPass') + '</div></div>' +
      '<div class="auth-msg" id="authMsg" role="alert" aria-live="polite"></div>' +
      '<button class="auth-submit yellow" id="loginSubmit" type="submit">로그인</button>' +
      '<p class="auth-note">로그인하면 리바 · 열쇠 · 무기 · 퀘스트가 서버에 저장되어 다른 휴대폰이나 컴퓨터에서도 이어서 플레이할 수 있어요.</p>' +
      '</form>';
  }

  function registerPanelHtml() {
    return '<form class="auth-form" id="authFormRegister" autocomplete="off" novalidate>' +
      '<div class="auth-field"><label for="regUser">아이디 <em>한글·영문·숫자·밑줄 2~20자</em></label>' +
        '<input id="regUser" name="username" type="text" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="아이디"></div>' +
      '<div class="auth-field"><label for="regName">닉네임 <em>선택 · 비우면 아이디와 동일</em></label>' +
        '<input id="regName" name="nickname" type="text" maxlength="20" autocomplete="off" enterkeyhint="next" placeholder="닉네임 (선택)"></div>' +
      '<div class="auth-field"><label for="regPass">비밀번호 <em>4~64자</em></label>' +
        '<div class="auth-pw-wrap"><input id="regPass" name="password" type="password" maxlength="64" autocomplete="new-password" enterkeyhint="next" placeholder="비밀번호">' + pwEyeBtn('regPass') + '</div></div>' +
      '<div class="auth-field"><label for="regPass2">비밀번호 확인</label>' +
        '<input id="regPass2" type="password" maxlength="64" autocomplete="new-password" enterkeyhint="go" placeholder="비밀번호 확인"></div>' +
      '<div class="auth-grant" id="regGrant">🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)</div>' +
      '<div class="auth-msg" id="authMsg" role="alert" aria-live="polite"></div>' +
      '<button class="auth-submit green" id="regSubmit" type="submit">가입하고 바로 로그인</button>' +
      '</form>';
  }

  function adminPanelHtml() {
    var acct = S.adminMode === 'acct';
    return '<div class="auth-adm-switch" role="tablist" aria-label="관리자 로그인 방식">' +
        '<button type="button" role="tab" class="auth-adm-mode' + (!acct ? ' active' : '') + '" data-adm-mode="code" aria-selected="' + (!acct ? 'true' : 'false') + '" id="admModeCode">' +
          '<span class="aam-ic">🔑</span><span class="aam-tx"><b>관리자 코드로 로그인</b><em>최고 관리자 코드</em></span></button>' +
        '<button type="button" role="tab" class="auth-adm-mode' + (acct ? ' active' : '') + '" data-adm-mode="acct" aria-selected="' + (acct ? 'true' : 'false') + '" id="admToggleAcct">' +
          '<span class="aam-ic">👤</span><span class="aam-tx"><b>관리자·부관리자 계정 로그인</b><em>계정 아이디 · 비밀번호</em></span></button>' +
      '</div>' +
      '<div class="auth-form-slot' + (acct ? ' hidden' : '') + '" id="admCodeFields">' +
        '<form class="auth-form" id="authFormAdmin" autocomplete="off" novalidate>' +
          '<label class="auth-field" for="admCode"><span>관리자 코드 · 비밀번호</span>' +
            '<div class="auth-pw-wrap"><input id="admCode" name="code" type="password" maxlength="64" autocomplete="off" enterkeyhint="go" placeholder="관리자 코드">' + pwEyeBtn('admCode', '관리자 코드') + '</div></label>' +
          '<button class="auth-submit red" id="admSubmit" type="submit">👑 관리자 코드로 로그인</button>' +
        '</form>' +
      '</div>' +
      '<div class="auth-form-slot' + (!acct ? ' hidden' : '') + '" id="admAcctFields">' +
        '<form class="auth-form" id="authFormAdminAcct" autocomplete="off" novalidate>' +
          '<label class="auth-field" for="admUser"><span>관리자 아이디</span>' +
            '<input id="admUser" name="username" type="text" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="관리자 아이디"></label>' +
          '<div class="auth-field"><label for="admPass">관리자 비밀번호</label>' +
            '<div class="auth-pw-wrap"><input id="admPass" name="password" type="password" maxlength="64" autocomplete="current-password" enterkeyhint="go" placeholder="관리자 비밀번호">' + pwEyeBtn('admPass', '관리자 비밀번호') + '</div></div>' +
          '<button class="auth-submit red" id="admAcctSubmit" type="submit">👤 관리자 계정으로 로그인</button>' +
        '</form>' +
      '</div>' +
      '<div class="auth-msg" id="authMsg" role="alert" aria-live="polite"></div>' +
      '<div class="auth-warn">⚠️ 나가는 즉시 자동으로 로그아웃됩니다.<br>관리자 세션에서는 리바 ∞ · 열쇠 ∞로 모든 계정을 관리할 수 있어요.</div>' +
      '<p class="auth-note">보안을 위해 관리자 세션은 30분 미사용 시 만료되며, 화면을 나가거나 새로고침하면 즉시 로그아웃됩니다.</p>';
  }

  function formsViewHtml() {
    var t = S.modalTab;
    if (['login', 'register', 'admin'].indexOf(t) < 0) t = 'login';
    var h = '';
    if (STATIC_MODE) {
      h += '<div class="auth-warn" id="authStaticWarn" style="line-height:1.6">지금은 게스트 모드로 48종 무기 · 20개 아레나 · 6가지 모드를 바로 즐길 수 있어요.<br>진행 상황은 이 브라우저에 자동 저장됩니다.<br><br>계정 로그인 · 랭킹 · 도전장 · 방 대결 · 관리자 콘솔은 Phase 2(Supabase 연결)에서 열립니다.</div>';
      h += '<button type="button" class="auth-guest" id="authGuest">게스트로 계속</button>';
      return h;
    }
    h += '<div class="auth-tabs" role="tablist" aria-label="로그인 방식">' +
      '<button type="button" role="tab" class="auth-tab' + (t === 'login' ? ' active' : '') + '" data-auth-tab="login" aria-selected="' + (t === 'login' ? 'true' : 'false') + '">플레이어 로그인</button>' +
      '<button type="button" role="tab" class="auth-tab' + (t === 'register' ? ' active' : '') + '" data-auth-tab="register" aria-selected="' + (t === 'register' ? 'true' : 'false') + '">새 계정 가입</button>' +
      '<button type="button" role="tab" class="auth-tab' + (t === 'admin' ? ' active' : '') + '" data-auth-tab="admin" aria-selected="' + (t === 'admin' ? 'true' : 'false') + '">관리자</button>' +
      '</div>';
    if (S.offline) {
      h += '<div class="auth-warn" id="authOfflineWarn">📡 보기 전용 링크에서는 로그인할 수 없어요.<br>게임 주소를 일반 브라우저에서 열어 주세요.</div>';
    }
    h += '<div class="auth-panels">' + (t === 'login' ? loginPanelHtml() : (t === 'register' ? registerPanelHtml() : adminPanelHtml())) + '</div>';
    h += '<button type="button" class="auth-guest" id="authGuest">게스트로 계속</button>';
    return h;
  }

  function roleInfo() {
    if (S.admin) {
      var root = !!(S.admin.is_root || S.admin.role === 'admin');
      if (root) return { key: 'admin', label: '최고 관리자', icon: '👑' };
      if (S.admin.role === 'subadmin') return { key: 'subadmin', label: '부관리자', icon: '⭐' };
      return { key: 'user', label: '일반', icon: '👤' };
    }
    var r = S.user ? String(S.user.role || 'user') : 'user';
    if (r === 'admin') return { key: 'admin', label: '최고 관리자', icon: '👑' };
    if (r === 'subadmin') return { key: 'subadmin', label: '부관리자', icon: '⭐' };
    return { key: 'user', label: '일반', icon: '👤' };
  }

  function accountViewHtml() {
    var ri = roleInfo();
    var isAdminSess = !!S.admin;
    var acc = isAdminSess ? S.admin : S.user;
    var uname = (acc && acc.username) || '';
    var dname = (acc && (acc.display_name || acc.username)) || '';
    var rp = 0, wins = 0, keys = 0, coins = 0;
    if (G && G.save) { rp = G.save.rp || 0; wins = G.save.wins || 0; keys = G.save.keys || 0; coins = G.save.coins || 0; }
    if (!isAdminSess && S.user) {
      rp = Math.max(0, parseInt(S.user.rp, 10) || 0);
      wins = (S.user.stats && Math.max(0, parseInt(S.user.stats.wins, 10) || 0)) || 0;
    }
    var h = '<div class="auth-account" id="authAccountView">';
    h += '<div class="auth-status-card' + (ri.key === 'admin' ? ' admin' : (ri.key === 'subadmin' ? ' sub' : '')) + '">' +
      '<div class="asc-ic">' + ri.icon + '</div>' +
      '<div class="asc-info"><b id="acctViewName">' + esc(dname) + '</b><span id="acctViewUser">@' + esc(uname) + '</span></div>' +
      '<em class="auth-role-badge ' + ri.key + '" id="acctViewRole">' + ri.label + '</em></div>';
    h += '<div class="auth-mini-stats">' +
      '<span>RP <b id="acctViewRp">' + fmt(rp) + '</b></span>' +
      '<span>승리 <b id="acctViewWins">' + fmt(wins) + '</b></span>' +
      '<span>열쇠 <b id="acctViewKeys">' + fmt(keys) + '</b></span>' +
      '<span>리바 <b id="acctViewPickles">' + fmt(coins) + '</b></span>' +
      '</div>';
    if (isAdminSess) {
      h += '<div class="auth-warn">⚠️ 관리자 세션은 화면을 나가거나 새로고침하면 즉시 로그아웃되고, 30분 사용하지 않아도 자동 로그아웃됩니다.</div>';
    } else if (ri.key === 'subadmin' || ri.key === 'admin') {
      h += '<div class="auth-subnote">' + ri.icon + ' ' + ri.label + ' 계정 · 인게임 👑 치트 버튼 사용 가능</div>';
    }
    if (Auth.isAdmin() || Auth.canCheat()) {
      h += '<button type="button" class="auth-submit yellow" id="authOpenConsole">👑 관리자 콘솔 열기</button>';
    }
    h += '<button type="button" class="auth-submit red" id="authLogout">로그아웃</button>';
    h += '<button type="button" class="auth-submit blue" id="authSwitch">다른 계정으로 전환</button>';
    h += '<button type="button" class="auth-guest" id="authGuest">계속 플레이</button>';
    h += '</div>';
    return h;
  }

  function renderAuthModal() {
    var card = $('authCard');
    if (!card) return;
    // Phase 2 — Supabase online: nickname profile + admin console modal (view state lives in Supa).
    if (window.RA.Supa && RA.Supa.on) {
      RA.Supa.renderModal(card);
      return;
    }
    var hasSession = !!(S.admin || S.user);
    var account = (S.view === 'account' && hasSession);
    var html = '<div class="ra-modal-head"><div><div class="rm-kicker">RIVALS ARENA · ACCOUNT</div><h2>' + (account ? '내 계정' : '계정') + '</h2></div>' +
      '<button type="button" class="ra-x" id="authClose" aria-label="닫기">✕</button></div>';
    html += netBarHtml();
    html += account ? accountViewHtml() : formsViewHtml();
    card.innerHTML = html;
    bindAuthModal();
  }

  function switchAccount() {
    sfx('ui');
    var at = S.adminToken, ut = S.userToken;
    if (at) { wipeAdminLocal(); api('POST', 'logout', { token: at }, at).then(function () {}); }
    if (ut) {
      S.user = null; S.userToken = null; S.lastSig = '';
      saveUserToken(null);
      if (S.syncTimer) { clearTimeout(S.syncTimer); S.syncTimer = 0; }
      api('POST', 'logout', { token: ut }, ut).then(function () {});
    }
    resetCheats();
    authChangedUI();
    S.view = 'forms'; S.modalTab = 'login'; S.adminMode = 'code'; S.busy = false;
    renderAuthModal();
    toast('다른 계정으로 로그인할 수 있어요');
  }

  function bindAuthModal() {
    var closeBtn = $('authClose'); if (closeBtn) closeBtn.addEventListener('click', function () { sfx('ui'); closeAuthModal(); });
    var guest = $('authGuest'); if (guest) guest.addEventListener('click', function () { sfx('ui'); closeAuthModal(); });
    var lo = $('authLogout'); if (lo) lo.addEventListener('click', function () { Auth.logout(); });
    var sw = $('authSwitch'); if (sw) sw.addEventListener('click', function () { switchAccount(); });
    var oc = $('authOpenConsole');
    if (oc) oc.addEventListener('click', function () {
      sfx('ui');
      if (Auth.isAdmin()) { closeAuthModal(); Auth.openConsole(); return; }
      S.view = 'forms'; S.modalTab = 'admin'; S.adminMode = 'acct'; S.busy = false;
      renderAuthModal();
      authMsg('관리자 콘솔은 관리자·부관리자 계정으로 로그인하면 열려요.');
    });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-auth-tab]'), function (t) {
      t.addEventListener('click', function () {
        if (S.busy) return;
        S.modalTab = t.dataset.authTab; S.view = 'forms'; sfx('ui'); renderAuthModal();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-adm-mode]'), function (m) {
      m.addEventListener('click', function () {
        if (S.busy) return;
        S.adminMode = m.dataset.admMode === 'acct' ? 'acct' : 'code'; sfx('ui'); renderAuthModal();
        var f = $(S.adminMode === 'acct' ? 'admUser' : 'admCode'); if (f) { try { f.focus(); } catch (e) {} }
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-pw-toggle]'), function (b) {
      b.addEventListener('click', function () {
        var inp = $(b.dataset.pwToggle); if (!inp) return;
        sfx('ui');
        var show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        b.setAttribute('aria-pressed', show ? 'true' : 'false');
        b.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기');
      });
    });

    var fl = $('authFormLogin');
    if (fl) {
      fl.addEventListener('submit', function (e) {
        e.preventDefault();
        if (S.busy) return;
        var u = ($('loginUser').value || '').trim(), p = $('loginPass').value || '';
        if (!u || !p) { authMsg('아이디와 비밀번호를 입력해 주세요'); sfx('deny'); return; }
        setBusy(true, 'loginSubmit', '로그인 중...');
        authMsg('');
        api('POST', 'login', { username: u, password: p }).then(function (r) {
          setBusy(false, 'loginSubmit');
          if (r.ok && r.data.token && r.data.profile) onUserAuth(r.data.token, r.data.profile);
          else { authMsg(authErrorText(r, '로그인에 실패했습니다')); sfx('deny'); }
        });
      });
    }

    var fr = $('authFormRegister');
    if (fr) {
      fr.addEventListener('submit', function (e) {
        e.preventDefault();
        if (S.busy) return;
        var u = ($('regUser').value || '').trim(), dn = ($('regName').value || '').trim();
        var p = $('regPass').value || '', p2 = $('regPass2').value || '';
        if (!u || !p) { authMsg('아이디와 비밀번호를 입력해 주세요'); sfx('deny'); return; }
        if (p.length < 4 || p.length > 64) { authMsg('비밀번호는 4~64자로 입력해 주세요'); sfx('deny'); return; }
        if (p !== p2) { authMsg('비밀번호가 서로 일치하지 않습니다'); sfx('deny'); return; }
        setBusy(true, 'regSubmit', '가입 중...');
        authMsg('');
        api('POST', 'register', { username: u, password: p, display_name: dn || u }).then(function (r) {
          setBusy(false, 'regSubmit');
          if (r.ok && r.data.token && r.data.profile) onUserAuth(r.data.token, r.data.profile);
          else { authMsg(authErrorText(r, '회원가입에 실패했습니다')); sfx('deny'); }
        });
      });
    }

    function adminLoginDone(r, btnId) {
      setBusy(false, btnId);
      if (r.ok && r.data.token) onAdminAuth(r.data.token, r.data.admin, r.data.summary);
      else { authMsg(authErrorText(r, '관리자 로그인에 실패했습니다')); sfx('deny'); }
    }
    var fa = $('authFormAdmin');
    if (fa) {
      fa.addEventListener('submit', function (e) {
        e.preventDefault();
        if (S.busy) return;
        var el = $('admCode'); var code = el ? (el.value || '').trim() : '';
        if (!code) { authMsg('관리자 코드를 입력해 주세요'); sfx('deny'); return; }
        setBusy(true, 'admSubmit', '확인 중...');
        authMsg('');
        api('POST', 'admin/login', { code: code }).then(function (r) { adminLoginDone(r, 'admSubmit'); });
      });
    }
    var facct = $('authFormAdminAcct');
    if (facct) {
      facct.addEventListener('submit', function (e) {
        e.preventDefault();
        if (S.busy) return;
        var u = ($('admUser') ? ($('admUser').value || '').trim() : ''), p = ($('admPass') ? ($('admPass').value || '') : '');
        if (!u || !p) { authMsg('관리자 아이디와 비밀번호를 입력해 주세요'); sfx('deny'); return; }
        setBusy(true, 'admAcctSubmit', '확인 중...');
        authMsg('');
        api('POST', 'admin/login', { username: u, password: p }).then(function (r) { adminLoginDone(r, 'admAcctSubmit'); });
      });
    }
  }

  function onUserAuth(token, profile) {
    if (S.admin) logoutAdmin(false);
    S.user = profile; S.userToken = token;
    saveUserToken(token);
    resetCheats();
    lastProfileCheck = Date.now();
    applyProfile(profile);
    refreshButtons();
    closeAuthModal();
    authChangedUI();
    toast((profile.display_name || profile.username) + ' 님, 환영합니다!');
    sfx('buy');
    if (RA.Core && RA.Core.loadConfig) { try { RA.Core.loadConfig(); } catch (e) {} }
    if (RA.Core && RA.Core.syncAdminCheatUI) { try { RA.Core.syncAdminCheatUI(); } catch (e2) {} }
  }

  function onAdminAuth(token, admin, summary) {
    // Admin token lives ONLY in memory + sessionStorage (never localStorage).
    S.admin = admin || { username: 'admin', display_name: '관리자', role: 'admin', is_root: true };
    S.adminToken = token;
    S.adminDeadline = Date.now() + ADMIN_IDLE_MS;
    resetCheats();
    try { sessionStorage.setItem(ADMIN_SS_KEY, token); } catch (e) {}
    document.body.classList.add('is-admin');
    document.body.classList.toggle('is-subadmin', S.admin.role === 'subadmin');
    closeAuthModal();
    refreshButtons();
    authChangedUI();
    Auth.openConsole();
    toast((S.admin.role === 'subadmin' ? '⭐ 부관리자 로그인' : '👑 관리자 로그인') + ' · 나가는 즉시 자동 로그아웃');
    sfx('buy');
  }

  /* ============================================================
     ADMIN CONSOLE
     ============================================================ */
  function adminApi(method, path, body, cb) {
    if (!S.admin || !S.adminToken) {
      if (cb) cb({ ok: false, status: 401, data: { error: '관리자 로그인이 필요합니다' } });
      return;
    }
    api(method, path, body, S.adminToken).then(function (r) {
      if (r.status === 401 || (r.status === 403 && /관리자 (로그인|권한)|관리자 세션|정지된 계정/.test((r.data && r.data.error) || ''))) {
        var msg = (r.data && r.data.error) || '관리자 세션이 만료되었습니다';
        logoutAdmin(false);
        toast(msg);
        if (cb) cb(r);
        return;
      }
      if (r.ok) S.adminDeadline = Date.now() + ADMIN_IDLE_MS;
      if (cb) cb(r);
    });
  }

  function fmtSigned(n) {
    var v = parseInt(n, 10) || 0;
    return (v > 0 ? '+' : '') + fmt(v);
  }

  Auth.openConsole = function () {
    if (!Auth.isAdmin()) { Auth.openModal('admin'); return; }
    var ov = $('adminConsole');
    if (!ov) return;
    S.consoleOpen = true;
    S.consoleTab = 'accounts';
    S.detail = null; S.pendingDelete = null; S.pendingForce = null; S.pendingBulk = null;
    S.settings = null; S.logs = []; S.logsLoaded = false;
    ov.classList.remove('hidden');
    renderConsoleShell();
    loadAccounts();
    if (RA.Core && RA.Core.syncCursor) RA.Core.syncCursor();
  };

  function renderConsoleShell() {
    var sh = $('adminShell');
    if (!sh) return;
    var isRootA = Auth.isRoot();
    var html = '';
    html += '<div class="adm-head">' +
      '<div class="adm-title"><span class="adm-crown">' + (isRootA ? '👑' : '⭐') + '</span><div><div class="adm-kicker">RIVALS ARENA v5.0 · ADMIN CONSOLE</div><h2>관리자 콘솔</h2></div></div>' +
      '<div class="adm-head-actions">' +
      '<span class="adm-session-chip" id="admSessionChip">' + (isRootA ? '👑 ROOT ADMIN ∞' : '⭐ SUBADMIN ∞') + '</span>' +
      '<button class="adm-logout-btn" id="adminLogoutBtn">관리자 로그아웃</button>' +
      '<button class="adm-close-btn" id="adminCloseBtn" aria-label="닫기">✕</button>' +
      '</div></div>';
    html += '<div class="adm-kpis" id="admKpis"><div class="adm-loading">불러오는 중...</div></div>';
    html += '<div class="adm-tabs" id="admTabs" role="tablist">' +
      '<button type="button" class="adm-tab' + (S.consoleTab === 'accounts' ? ' active' : '') + '" data-adm-tab="accounts">👥 계정 관리</button>' +
      '<button type="button" class="adm-tab' + (S.consoleTab === 'notice' ? ' active' : '') + '" data-adm-tab="notice">📢 공지 · 상점</button>' +
      '<button type="button" class="adm-tab' + (S.consoleTab === 'bulk' ? ' active' : '') + '" data-adm-tab="bulk">🎁 전체 지급</button>' +
      '<button type="button" class="adm-tab' + (S.consoleTab === 'logs' ? ' active' : '') + '" data-adm-tab="logs">🕵️ 활동 로그</button>' +
      '</div>';
    html += '<div class="adm-tab-body" id="admTabBody"></div>';
    html += '<div class="adm-foot">' + (isRootA ? '루트 관리자 세션' : '부관리자 세션 · 역할 변경 등 일부 기능은 루트 관리자만 사용할 수 있습니다') + ' · 화면을 나가거나 새로고침하면 즉시 로그아웃 · 30분 미사용 시 자동 만료</div>';
    sh.innerHTML = html;
    renderConsoleTab();
  }

  function accountsTabHtml() {
    var html = '';
    html += '<div class="adm-toolbar">' +
      '<div class="adm-search-wrap"><input id="admSearch" class="adm-search" type="search" placeholder="계정 검색 (아이디 · 닉네임)" value="' + esc(S.query) + '"></div>' +
      '<div class="adm-filters">' +
      '<button class="adm-filter' + (S.filter === 'all' ? ' active' : '') + '" data-filter="all">전체</button>' +
      '<button class="adm-filter' + (S.filter === 'active' ? ' active' : '') + '" data-filter="active">활성</button>' +
      '<button class="adm-filter' + (S.filter === 'banned' ? ' active' : '') + '" data-filter="banned">정지</button>' +
      '</div>' +
      '<button class="adm-refresh" id="admRefresh">새로고침</button>' +
      '</div>';
    html += '<div class="adm-table-head"><span>계정</span><span>상태</span><span>리바</span><span>열쇠</span><span>RP</span><span>관리</span></div>';
    html += '<div class="adm-list" id="admList"><div class="adm-loading">불러오는 중...</div></div>';
    return html;
  }

  function multTag(m) {
    if (m === 1) return '1.0× (기본 가격)';
    if (m < 1) return Math.round((1 - m) * 100) + '% 할인';
    return (Math.round(m * 100) / 100) + '× 인상';
  }

  function updateMultPreview() {
    if (!S.settings) return;
    var m = S.settings.multiplier;
    var r = $('admMultRange'); if (r) r.value = String(m);
    var v = $('admMultVal'); if (v) v.textContent = Number(m).toFixed(1) + '×';
    var p = $('admMultPreview');
    if (p) {
      var base = 100, eff = m === 1 ? base : Math.max(1, Math.round(base * m));
      p.textContent = '배율 ' + multTag(m) + ' · 예: 100 리바 가격 → ' + eff + ' 리바';
    }
  }

  function noticeTabHtml() {
    if (!S.settings) return '<div class="adm-card"><div class="adm-loading">설정 불러오는 중...</div></div>';
    var st = S.settings, m = st.multiplier;
    var h = '<div class="adm-card" data-adm-panel="notice">';
    h += '<div class="adm-card-title">📢 전체 공지 배너</div>';
    h += '<div class="adm-card-sub">켜면 로비 · 무기고 · 퀘스트 상단에 모든 플레이어에게 공지가 표시됩니다. 기본값은 꺼짐(OFF).</div>';
    h += '<textarea id="admAnnText" class="adm-textarea" maxlength="160" placeholder="공지 내용을 입력하세요 (160자 이하)">' + esc(st.text) + '</textarea>';
    h += '<div class="adm-form-row">' +
      '<button type="button" class="adm-switch' + (st.enabled ? ' on' : '') + '" id="admAnnToggle" aria-pressed="' + (st.enabled ? 'true' : 'false') + '"><span>공지 배너 표시</span><i>' + (st.enabled ? 'ON' : 'OFF') + '</i></button>' +
      '<span class="adm-char-count" id="admAnnCount">' + st.text.length + ' / 160</span>' +
      '</div>';
    h += '</div>';
    h += '<div class="adm-card" data-adm-panel="shop">';
    h += '<div class="adm-card-title">🏷️ 상점 가격 배율</div>';
    h += '<div class="adm-card-sub">무기고(스킨 · 아바타 · 무기 열쇠)와 상자 가격에 바로 적용됩니다. 0.1× ~ 5.0× (1.0× = 원래 가격)</div>';
    h += '<div class="adm-form-row"><input type="range" class="adm-range" id="admMultRange" min="0.1" max="5" step="0.1" value="' + m + '"><b class="adm-range-val" id="admMultVal">' + Number(m).toFixed(1) + '×</b></div>';
    h += '<div class="adm-form-row"><div class="adm-presets">' +
      '<button type="button" class="adm-preset" data-mult="0.5">50% 할인</button>' +
      '<button type="button" class="adm-preset" data-mult="1">1.0× 기본</button>' +
      '<button type="button" class="adm-preset" data-mult="2">2.0×</button>' +
      '</div><span class="adm-preview" id="admMultPreview" style="margin-top:0;flex:1 1 140px"></span></div>';
    h += '</div>';
    h += '<div class="adm-form-row"><button type="button" class="adm-save-btn" id="admSettingsSave">공지 · 상점 설정 저장</button></div>';
    return h;
  }

  function bulkTabHtml() {
    var b = S.bulk || (S.bulk = { pickles: '', keys: '', scope: 'active' });
    var h = '<div class="adm-card" data-adm-panel="bulk">';
    h += '<div class="adm-card-title">🎁 전체 유저 일괄 지급</div>';
    h += '<div class="adm-card-sub">리바·열쇠를 한 번에 지급하거나 회수합니다. 잔액은 0 미만으로 내려가지 않고 루트 관리자 계정은 제외됩니다. (±999,999,999,999,999)</div>';
    h += '<div class="adm-bulk-grid">' +
      '<label class="adm-field"><span>리바 증감 (+ 지급 / - 회수)</span><input id="admBulkPickles" data-bulk="pickles" type="number" inputmode="numeric" min="' + (-MAX_CUR) + '" max="' + MAX_CUR + '" step="1" value="' + esc(b.pickles) + '" placeholder="예: 100"></label>' +
      '<label class="adm-field"><span>열쇠 증감 (+ 지급 / - 회수)</span><input id="admBulkKeys" data-bulk="keys" type="number" inputmode="numeric" min="' + (-MAX_CUR) + '" max="' + MAX_CUR + '" step="1" value="' + esc(b.keys) + '" placeholder="예: 2"></label>' +
      '</div>';
    h += '<div class="adm-form-row"><span class="adm-card-sub" style="margin:0">대상</span><div class="adm-scope" id="admBulkScope">' +
      '<button type="button" class="adm-filter' + (b.scope === 'active' ? ' active' : '') + '" data-bulk-scope="active">활성 계정만</button>' +
      '<button type="button" class="adm-filter' + (b.scope === 'all' ? ' active' : '') + '" data-bulk-scope="all">전체 계정</button>' +
      '</div></div>';
    if (S.pendingBulk) {
      h += '<div class="adm-bulk-confirm"><span>정말 ' + (S.pendingBulk.scope === 'all' ? '전체 계정' : '활성 계정') + '에게 리바 ' + fmtSigned(S.pendingBulk.pickles) + ' · 열쇠 ' + fmtSigned(S.pendingBulk.keys) + ' 을(를) 일괄 적용할까요?</span>' +
        '<button type="button" class="adm-act red" id="admBulkConfirm" data-bulk-act="confirm">지급 확인</button>' +
        '<button type="button" class="adm-act" id="admBulkCancel" data-bulk-act="cancel">취소</button></div>';
    } else {
      h += '<div class="adm-form-row"><button type="button" class="adm-save-btn" id="admBulkAsk" data-bulk-act="ask">전체 지급 실행</button></div>';
    }
    h += '</div>';
    return h;
  }

  var LOG_META = {
    signup: ['회원가입', 'good'], login: ['로그인', ''], login_fail: ['로그인 실패', 'warn'], admin_login: ['관리자 로그인', 'admin'],
    logout: ['로그아웃', 'muted'], force_logout: ['강제 로그아웃', 'warn'], account_update: ['계정 수정', ''], role_change: ['역할 변경', 'admin'],
    ban: ['계정 정지', 'warn'], unban: ['정지 해제', 'good'], account_delete: ['계정 삭제', 'warn'], bulk_grant: ['전체 지급', 'good'], settings_update: ['공지·상점 설정', 'admin']
  };
  var LOG_FILTERS = [['all', '전체'], ['login', '로그인'], ['admin', '관리자'], ['account', '계정'], ['force', '강제'], ['bulk', '지급'], ['settings', '설정']];

  function fmtLogTime(ts) {
    try {
      var d = new Date((ts || 0) * 1000);
      function p2(n) { return n < 10 ? '0' + n : '' + n; }
      return p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
    } catch (e) { return ''; }
  }

  function logsTabHtml() {
    var h = '<div class="adm-card" data-adm-panel="logs">';
    h += '<div class="adm-card-title">🕵️ 로그인 기록 · 활동 로그 <span class="adm-char-count" style="margin-left:auto">최근 ' + (S.logs.length || 0) + '건</span></div>';
    h += '<div class="adm-card-sub">로그인 성공/실패, 관리자 작업, 계정 수정, 지급, 설정 변경이 기록됩니다. 비밀번호·관리자 코드는 기록하지 않습니다.</div>';
    h += '<div class="adm-log-tools">';
    LOG_FILTERS.forEach(function (f) {
      h += '<button type="button" class="adm-filter' + (S.logFilter === f[0] ? ' active' : '') + '" data-log-filter="' + f[0] + '">' + f[1] + '</button>';
    });
    h += '<button type="button" class="adm-refresh" id="admLogsRefresh" data-log-refresh="1">새로고침</button></div>';
    h += '<div class="adm-log-list" id="admLogList">';
    if (!S.logsLoaded) h += '<div class="adm-loading">불러오는 중...</div>';
    else if (!S.logs.length) h += '<div class="adm-empty">표시할 활동 로그가 없습니다</div>';
    else {
      S.logs.forEach(function (lg) {
        var meta = LOG_META[lg.action] || [lg.action || '이벤트', 'muted'];
        var cls = meta[1];
        var who = esc(lg.actor || '-') + (lg.target && lg.target !== lg.actor ? ' → ' + esc(lg.target) : '');
        h += '<div class="adm-log-row' + (lg.action === 'login_fail' ? ' fail' : '') + '">' +
          '<div class="adm-log-top"><span class="adm-log-time">' + esc(fmtLogTime(lg.created_at)) + '</span>' +
          '<span class="adm-log-badge ' + cls + '">' + esc(meta[0]) + '</span>' +
          '<span class="adm-log-badge muted">' + esc(lg.action || '') + '</span></div>' +
          '<div class="adm-log-who">' + who + '</div>' +
          (lg.detail ? '<div class="adm-log-detail">' + esc(lg.detail) + '</div>' : '') +
          '</div>';
      });
    }
    h += '</div></div>';
    return h;
  }

  function renderConsoleTab() {
    var body = $('admTabBody');
    if (!body) return;
    Array.prototype.forEach.call(document.querySelectorAll('#adminShell [data-adm-tab]'), function (b) {
      b.classList.toggle('active', b.dataset.admTab === S.consoleTab);
    });
    if (S.consoleTab === 'accounts') { body.innerHTML = accountsTabHtml(); return; }
    if (S.consoleTab === 'notice') {
      body.innerHTML = noticeTabHtml();
      if (S.settings) updateMultPreview();
      else loadSettings();
      return;
    }
    if (S.consoleTab === 'bulk') { body.innerHTML = bulkTabHtml(); return; }
    if (S.consoleTab === 'logs') { body.innerHTML = logsTabHtml(); return; }
  }

  function switchConsoleTab(tab) {
    if (['accounts', 'notice', 'bulk', 'logs'].indexOf(tab) < 0) tab = 'accounts';
    S.consoleTab = tab;
    S.pendingBulk = null; S.pendingForce = null;
    renderConsoleTab();
    if (tab === 'accounts') loadAccounts();
    else if (tab === 'notice' && S.settings) renderConsoleTab();
    else if (tab === 'logs') { S.logsLoaded = false; renderConsoleTab(); loadLogs(); }
  }

  function loadSettings() {
    if (!S.admin || !S.adminToken) return;
    adminApi('GET', 'config', undefined, function (r) {
      if (r.ok && r.data) {
        var a = r.data.announcement || {};
        var m = Number(r.data.price_multiplier);
        if (!(m === m) || m < 0.1 || m > 5) m = 1;
        S.settings = { text: typeof a.text === 'string' ? a.text : '', enabled: !!a.enabled, multiplier: Math.round(m * 100) / 100 };
      } else if (!S.settings) {
        S.settings = { text: '', enabled: false, multiplier: 1 };
      }
      if (S.consoleTab === 'notice') renderConsoleTab();
    });
  }

  function saveSettings() {
    if (!S.settings) return;
    var m = Number(S.settings.multiplier);
    if (!(m === m) || m < 0.1 || m > 5) { toast('가격 배율은 0.1 ~ 5.0 사이여야 합니다'); sfx('deny'); return; }
    var text = String(S.settings.text || '');
    if (text.length > 160) { toast('공지 내용은 160자 이하로 입력해 주세요'); sfx('deny'); return; }
    var payload = { announcement_text: text, announcement_enabled: !!S.settings.enabled, price_multiplier: Math.round(m * 100) / 100 };
    adminApi('POST', 'admin/settings', payload, function (r) {
      if (r.ok && r.data) {
        var a = r.data.announcement || {};
        var pm = Number(r.data.price_multiplier); if (!(pm === pm)) pm = 1;
        S.settings = { text: typeof a.text === 'string' ? a.text : text, enabled: !!a.enabled, multiplier: Math.round(pm * 100) / 100 };
        if (RA.Core && RA.Core.applyConfig) { try { RA.Core.applyConfig(r.data); } catch (e) {} }
        if (RA.Core && RA.Core.syncAdminCheatUI) { try { RA.Core.syncAdminCheatUI(); } catch (e2) {} }
        toast('공지 · 상점 설정 저장 완료');
        sfx('buy');
        if (S.consoleTab === 'notice') renderConsoleTab();
      } else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
    });
  }

  function bulkFromInputs() {
    var b = S.bulk || {};
    var p = parseInt(b.pickles, 10); if (isNaN(p)) p = 0;
    var k = parseInt(b.keys, 10); if (isNaN(k)) k = 0;
    return { pickles: p, keys: k, scope: b.scope === 'all' ? 'all' : 'active' };
  }

  function askBulk() {
    var pl = bulkFromInputs();
    if (pl.pickles === 0 && pl.keys === 0) { toast('지급할 리바 또는 열쇠 값을 입력해 주세요'); sfx('deny'); return; }
    if (pl.pickles < -MAX_CUR || pl.pickles > MAX_CUR || pl.keys < -MAX_CUR || pl.keys > MAX_CUR) { toast('지급 수량은 -999,999,999,999,999 ~ 999,999,999,999,999 사이여야 합니다'); sfx('deny'); return; }
    S.pendingBulk = pl;
    renderConsoleTab();
  }

  function confirmBulk() {
    if (!S.pendingBulk) return;
    var pl = S.pendingBulk;
    adminApi('POST', 'admin/bulk-grant', pl, function (r) {
      if (r.ok && r.data) {
        var n = r.data.affected || 0;
        toast('일괄 지급 완료 · ' + n + '개 계정 대상');
        sfx('buy');
        S.pendingBulk = null;
        if (S.consoleTab === 'bulk') renderConsoleTab();
        loadAccounts();
      } else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
    });
  }

  function loadLogs() {
    if (!S.admin || !S.adminToken) return;
    var f = S.logFilter || 'all';
    adminApi('GET', 'admin/logs?limit=100&filter=' + encodeURIComponent(f === 'all' ? '' : f), undefined, function (r) {
      if (r.ok && r.data) S.logs = r.data.logs || [];
      else S.logs = [];
      S.logsLoaded = true;
      if (S.consoleTab === 'logs') renderConsoleTab();
    });
  }

  function renderKpis() {
    var el = $('admKpis');
    if (!el) return;
    var k = S.kpis;
    if (!k) { el.innerHTML = ''; return; }
    el.innerHTML =
      '<div class="adm-kpi blue"><span>전체 계정</span><b>' + fmt(k.total) + '</b></div>' +
      '<div class="adm-kpi green"><span>활성</span><b>' + fmt(k.active) + '</b></div>' +
      '<div class="adm-kpi red"><span>정지</span><b>' + fmt(k.banned) + '</b></div>' +
      '<div class="adm-kpi gold"><span>총 리바</span><b>' + fmt(k.total_pickles) + '</b></div>' +
      '<div class="adm-kpi yellow"><span>총 열쇠</span><b>' + fmt(k.total_keys) + '</b></div>';
  }

  function roleBadge(a) {
    if (a.is_root || a.role === 'admin') return '<em class="adm-role admin">👑 관리자</em>';
    if (a.role === 'subadmin') return '<em class="adm-role subadmin">⭐ 부관리자</em>';
    return '<em class="adm-role user">유저</em>';
  }

  function detailHtml(a) {
    var open = S.detail === a.username;
    if (!open) return '';
    var rootAct = Auth.isRoot();
    var isSelf = !!(S.admin && S.admin.username && a.username && S.admin.username.toLowerCase() === a.username.toLowerCase());
    var h = '<div class="adm-detail" data-detail-user="' + esc(a.username) + '">';
    h += '<div class="adm-detail-grid">' +
      '<label class="adm-field' + (a.is_root ? ' is-locked' : '') + '"><span>아이디</span><input data-field="username" maxlength="20" autocomplete="off" spellcheck="false" value="' + esc(a.username) + '"' + (a.is_root ? ' disabled' : '') + '>' +
        (a.is_root ? '<small class="adm-field-note">루트 관리자 아이디는 변경할 수 없어요</small>' : '') + '</label>' +
      '<label class="adm-field"><span>닉네임</span><input data-field="display_name" maxlength="20" autocomplete="off" value="' + esc(a.display_name) + '"></label>' +
      '<div class="adm-field"><span>새 비밀번호 (4~64자)</span><div class="adm-pw-wrap">' +
        '<input data-field="newpass" type="password" maxlength="64" autocomplete="new-password" placeholder="비워두면 변경 안 함">' +
        '<button type="button" class="adm-pw-eye" data-pw-toggle aria-label="비밀번호 보기" aria-pressed="false">보기</button>' +
      '</div></div>' +
      '<label class="adm-field"><span>리바 (정확히)</span><input data-field="pickles" type="number" min="0" max="' + MAX_CUR + '" value="' + a.pickles + '"></label>' +
      '<label class="adm-field"><span>열쇠 (정확히)</span><input data-field="keys" type="number" min="0" max="' + MAX_CUR + '" value="' + a.keys + '"></label>' +
      '<label class="adm-field"><span>RP (정확히)</span><input data-field="rp" type="number" min="0" max="' + MAX_CUR + '" value="' + a.rp + '"></label>' +
      '</div>';
    h += '<div class="adm-detail-hint">아이디 · 닉네임 · 새 비밀번호 · 리바/열쇠/RP를 <b>적용</b> 버튼으로 한 번에 저장합니다. 비밀번호를 바꾸면 그 계정의 기존 로그인은 해제됩니다.</div>';
    h += '<div class="adm-detail-actions">' +
      '<button class="adm-act green" data-acct-act="apply" data-user="' + esc(a.username) + '">적용</button>' +
      '<button class="adm-act blue" data-acct-act="unlockall" data-user="' + esc(a.username) + '">모든 무기 해금</button>' +
      '<button class="adm-act blue" data-acct-act="resetweapons" data-user="' + esc(a.username) + '">무기 초기화</button>';
    if (!a.is_root) {
      h += '<button class="adm-act ' + (a.banned ? 'green' : 'red') + '" data-acct-act="' + (a.banned ? 'unban' : 'ban') + '" data-user="' + esc(a.username) + '">' + (a.banned ? '정지 해제' : '계정 정지') + '</button>';
    }
    h += '</div>';
    // ---- 부관리자 임명/해제 (루트 관리자 전용) + 강제 로그아웃 ----
    if (!a.is_root) {
      h += '<div class="adm-detail-actions">';
      if (rootAct) {
        if (a.role === 'subadmin') {
          h += '<button class="adm-act role-btn" data-acct-act="demote" data-user="' + esc(a.username) + '">⭐ 부관리자 해제</button>';
        } else {
          h += '<button class="adm-act role-btn" data-acct-act="promote" data-user="' + esc(a.username) + '">⭐ 부관리자 임명</button>';
        }
      } else {
        h += '<button class="adm-act role-btn" data-acct-act="promote" data-user="' + esc(a.username) + '" disabled title="루트 관리자만 가능">⭐ 부관리자 임명</button>';
        h += '<span class="adm-detail-guard-note">부관리자 임명 · 해제는 루트 관리자만 가능합니다</span>';
      }
      if (!isSelf) {
        var canForce = rootAct || a.role === 'user';
        h += '<button class="adm-act force-btn" data-acct-act="askforce" data-user="' + esc(a.username) + '"' + (canForce ? '' : ' disabled title="루트 관리자만 가능"') + '>강제 로그아웃 (' + (a.sessions || 0) + ')</button>';
        if (!canForce) h += '<span class="adm-detail-guard-note">관리자·부관리자 강제 로그아웃은 루트 관리자만 가능합니다</span>';
      }
      h += '</div>';
      if (!isSelf && S.pendingForce === a.username) {
        h += '<div class="adm-detail-danger">' +
          '<span class="adm-danger-txt">강제 로그아웃할까요? 이 계정의 모든 세션(' + (a.sessions || 0) + ')이 즉시 삭제됩니다.</span>' +
          '<button class="adm-act red" data-acct-act="forceconfirm" data-user="' + esc(a.username) + '">강제 로그아웃 확인</button>' +
          '<button class="adm-act" data-acct-act="forcecancel" data-user="' + esc(a.username) + '">취소</button></div>';
      }
    }
    if (!a.is_root) {
      h += '<div class="adm-detail-danger">';
      if (S.pendingDelete === a.username) {
        h += '<span class="adm-danger-txt">정말 삭제할까요? 계정과 세션이 영구 삭제됩니다.</span>' +
          '<button class="adm-act red" data-acct-act="confirmdelete" data-user="' + esc(a.username) + '">삭제 확인</button>' +
          '<button class="adm-act" data-acct-act="canceldelete" data-user="' + esc(a.username) + '">취소</button>';
      } else {
        h += '<button class="adm-act red-outline" data-acct-act="askdelete" data-user="' + esc(a.username) + '">계정 삭제</button>';
      }
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  function renderList() {
    var list = $('admList');
    if (!list) return;
    Array.prototype.forEach.call(document.querySelectorAll('#adminShell [data-filter]'), function (b) {
      b.classList.toggle('active', b.dataset.filter === S.filter);
    });
    if (!S.accounts.length) {
      list.innerHTML = '<div class="adm-empty">조건에 맞는 계정이 없습니다</div>';
      return;
    }
    var h = '';
    S.accounts.forEach(function (a) {
      var user = esc(a.username);
      var initial = (a.display_name || a.username || '?').slice(0, 1).toUpperCase();
      h += '<div class="adm-acct' + (a.banned ? ' is-banned' : '') + (a.is_root ? ' is-root' : '') + '" data-acct="' + user + '">';
      h += '<div class="adm-row">' +
        '<div class="adm-col adm-col-user">' +
        '<div class="adm-avatar">' + (a.is_root ? '👑' : (a.role === 'subadmin' ? '⭐' : esc(initial))) + '</div>' +
        '<div class="adm-user-txt"><b>' + esc(a.display_name || a.username) + '</b><span>@' + user + '</span>' +
        '<div class="adm-badges">' + roleBadge(a) +
        (a.sessions ? '<em class="adm-role user">세션 ' + a.sessions + '</em>' : '') +
        (a.banned ? '<em class="adm-ban">정지</em>' : '') + '</div></div>' +
        '</div>' +
        '<div class="adm-col adm-col-status"><span class="adm-dot ' + (a.banned ? 'off' : 'on') + '"></span>' + (a.banned ? '정지' : '활성') + '</div>' +
        '<div class="adm-col adm-col-pickles"><span class="adm-lbl">리바</span><b>' + fmt(a.pickles) + '</b></div>' +
        '<div class="adm-col adm-col-keys"><span class="adm-lbl">열쇠</span><b>' + fmt(a.keys) + '</b></div>' +
        '<div class="adm-col adm-col-rp"><span class="adm-lbl">RP</span><b>' + fmt(a.rp) + '</b></div>' +
        '<div class="adm-col adm-col-actions">' +
        '<button class="adm-act gold" data-acct-act="add500" data-user="' + user + '">+500 리바</button>' +
        '<button class="adm-act yellow" data-acct-act="add10k" data-user="' + user + '">+10 🔑</button>' +
        '<button class="adm-act blue' + (S.detail === a.username ? ' open' : '') + '" data-acct-act="detail" data-user="' + user + '">상세 관리</button>' +
        '</div>' +
        '</div>';
      h += detailHtml(a);
      h += '</div>';
    });
    list.innerHTML = h;
  }

  function loadAccounts() {
    if (!S.admin || !S.adminToken) return;
    var q = S.query || '', f = S.filter || 'all';
    adminApi('GET', 'admin/accounts?q=' + encodeURIComponent(q) + '&filter=' + encodeURIComponent(f), undefined, function (r) {
      if (r.ok && r.data) {
        S.kpis = r.data.kpis || null;
        S.accounts = r.data.accounts || [];
        renderKpis();
        renderList();
      } else if (r.data && r.data.error) {
        var list = $('admList');
        if (list) list.innerHTML = '<div class="adm-empty">' + esc(r.data.error) + '</div>';
      }
    });
  }

  function updateAccount(username, payload, okMsg) {
    adminApi('POST', 'admin/accounts/' + encodeURIComponent(username) + '/update', payload, function (r) {
      if (r.ok) { toast(okMsg || ('@' + username + ' 업데이트 완료')); loadAccounts(); }
      else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
    });
  }

  function deleteAccount(username) {
    adminApi('DELETE', 'admin/accounts/' + encodeURIComponent(username), undefined, function (r) {
      if (r.ok) {
        toast('@' + username + ' 계정 삭제 완료');
        S.pendingDelete = null;
        if (S.detail === username) S.detail = null;
        loadAccounts();
      } else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
    });
  }

  function roleChange(username, role) {
    adminApi('POST', 'admin/accounts/' + encodeURIComponent(username) + '/role', { role: role }, function (r) {
      if (r.ok && r.data) {
        toast('@' + username + (role === 'subadmin' ? ' ⭐ 부관리자 임명 완료' : ' 부관리자 해제 완료'));
        sfx('buy');
        S.pendingForce = null;
        loadAccounts();
      } else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
    });
  }

  function forceLogout(username) {
    adminApi('POST', 'admin/accounts/' + encodeURIComponent(username) + '/force-logout', {}, function (r) {
      if (r.ok && r.data) {
        toast('@' + username + ' 강제 로그아웃 완료 (세션 ' + (r.data.revoked || 0) + '개 해제)');
        sfx('buy');
        S.pendingForce = null;
        loadAccounts();
      } else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
    });
  }

  function consoleClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t === $('adminConsole')) { closeConsoleUI(); return; }
    var closeBtn = t.closest('#adminCloseBtn');
    if (closeBtn) { sfx('ui'); closeConsoleUI(); return; }
    var logoutBtn = t.closest('#adminLogoutBtn');
    if (logoutBtn) { sfx('ui'); logoutAdmin(true); return; }
    var tabBtn = t.closest('[data-adm-tab]');
    if (tabBtn) { sfx('ui'); switchConsoleTab(tabBtn.dataset.admTab); return; }
    var refresh = t.closest('#admRefresh');
    if (refresh) { sfx('ui'); loadAccounts(); return; }
    var fb = t.closest('[data-filter]');
    if (fb) { S.filter = fb.dataset.filter || 'all'; sfx('ui'); loadAccounts(); return; }
    // ---- 공지 · 상점 tab ----
    var annToggle = t.closest('#admAnnToggle');
    if (annToggle) {
      if (!S.settings) return;
      S.settings.enabled = !S.settings.enabled;
      sfx(S.settings.enabled ? 'buy' : 'ui');
      renderConsoleTab();
      return;
    }
    var multPreset = t.closest('[data-mult]');
    if (multPreset) {
      if (!S.settings) return;
      var mv = parseFloat(multPreset.dataset.mult);
      if (mv === mv) { S.settings.multiplier = Math.round(clampNum(mv, 0.1, 5) * 100) / 100; sfx('ui'); updateMultPreview(); }
      return;
    }
    var saveBtn = t.closest('#admSettingsSave');
    if (saveBtn) { sfx('ui'); saveSettings(); return; }
    // ---- 전체 지급 tab ----
    var scBtn = t.closest('[data-bulk-scope]');
    if (scBtn) {
      if (!S.bulk) S.bulk = { pickles: '', keys: '', scope: 'active' };
      S.bulk.scope = scBtn.dataset.bulkScope === 'all' ? 'all' : 'active';
      S.pendingBulk = null; sfx('ui'); renderConsoleTab(); return;
    }
    var bAct = t.closest('[data-bulk-act]');
    if (bAct) {
      var ba = bAct.dataset.bulkAct;
      sfx('ui');
      if (ba === 'ask') askBulk();
      else if (ba === 'cancel') { S.pendingBulk = null; renderConsoleTab(); }
      else if (ba === 'confirm') confirmBulk();
      return;
    }
    // ---- 활동 로그 tab ----
    var lf = t.closest('[data-log-filter]');
    if (lf) { S.logFilter = lf.dataset.logFilter || 'all'; S.logsLoaded = false; sfx('ui'); renderConsoleTab(); loadLogs(); return; }
    var lr = t.closest('[data-log-refresh]');
    if (lr) { sfx('ui'); S.logsLoaded = false; renderConsoleTab(); loadLogs(); return; }
    var eyeBtn = t.closest('[data-pw-toggle]');
    if (eyeBtn) {
      sfx('ui');
      var pwWrap = eyeBtn.closest('.adm-pw-wrap');
      var pwInput = pwWrap ? pwWrap.querySelector('input') : null;
      if (pwInput) {
        var showPw = pwInput.type === 'password';
        pwInput.type = showPw ? 'text' : 'password';
        eyeBtn.textContent = showPw ? '숨김' : '보기';
        eyeBtn.setAttribute('aria-pressed', showPw ? 'true' : 'false');
        eyeBtn.setAttribute('aria-label', showPw ? '비밀번호 숨기기' : '비밀번호 보기');
      }
      return;
    }
    var actBtn = t.closest('[data-acct-act]');
    if (!actBtn) return;
    var act = actBtn.dataset.acctAct;
    var username = actBtn.dataset.user || '';
    if (!username) return;
    var acc = null;
    for (var i = 0; i < S.accounts.length; i++) if (S.accounts[i].username === username) { acc = S.accounts[i]; break; }
    var box = actBtn.closest('.adm-acct');
    sfx('ui');
    if (act === 'add500') { updateAccount(username, { pickles_delta: 500 }, '@' + username + ' +500 리바'); return; }
    if (act === 'add10k') { updateAccount(username, { keys_delta: 10 }, '@' + username + ' +10 열쇠'); return; }
    if (act === 'detail') {
      S.detail = (S.detail === username) ? null : username;
      S.pendingDelete = null; S.pendingForce = null;
      renderList();
      return;
    }
    if (act === 'promote') { roleChange(username, 'subadmin'); return; }
    if (act === 'demote') { roleChange(username, 'user'); return; }
    if (act === 'askforce') { S.pendingForce = username; renderList(); return; }
    if (act === 'forcecancel') { S.pendingForce = null; renderList(); return; }
    if (act === 'forceconfirm') { forceLogout(username); return; }
    if (act === 'apply') {
      if (!box) return;
      var payload = {};
      var isRoot = !!(acc && acc.is_root);
      var origUser = acc ? acc.username : username;
      var uEl = box.querySelector('[data-field="username"]');
      var dnEl = box.querySelector('[data-field="display_name"]');
      var nwEl = box.querySelector('[data-field="newpass"]');
      var pEl = box.querySelector('[data-field="pickles"]');
      var kEl = box.querySelector('[data-field="keys"]');
      var rEl = box.querySelector('[data-field="rp"]');
      var newUser = isRoot ? origUser : ((uEl && uEl.value) || '').trim();
      if (!isRoot && newUser !== origUser) {
        if (!/^[A-Za-z0-9_가-힣]{2,20}$/.test(newUser)) { toast('아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요'); sfx('deny'); return; }
        payload.new_username = newUser;
      }
      if (dnEl) {
        var dn = dnEl.value.trim();
        if (dn && (!acc || dn !== acc.display_name)) payload.display_name = dn;
      }
      var nw = nwEl ? nwEl.value : '';
      if (nw) {
        if (nw.length < 4 || nw.length > 64) { toast('새 비밀번호는 4~64자로 입력해 주세요'); sfx('deny'); return; }
        payload.new_password = nw;
      }
      if (pEl && pEl.value !== '') {
        var pv = Math.max(0, parseInt(pEl.value, 10) || 0);
        if (!acc || pv !== acc.pickles) payload.pickles_set = pv;
      }
      if (kEl && kEl.value !== '') {
        var kv = Math.max(0, parseInt(kEl.value, 10) || 0);
        if (!acc || kv !== acc.keys) payload.keys_set = kv;
      }
      if (rEl && rEl.value !== '') {
        var rv = Math.max(0, parseInt(rEl.value, 10) || 0);
        if (!acc || rv !== acc.rp) payload.rp_set = rv;
      }
      if (!Object.keys(payload).length) { toast('변경할 값을 입력해 주세요'); return; }
      var finalUser = payload.new_username || origUser;
      var pwChanged = !!payload.new_password;
      var selfEdit = !!(S.admin && S.admin.username === origUser);
      adminApi('POST', 'admin/accounts/' + encodeURIComponent(origUser) + '/update', payload, function (r) {
        if (r.ok && r.data) {
          toast('@' + finalUser + ' 계정 정보 저장 완료' + (pwChanged ? ' (비밀번호 변경됨)' : ''));
          if (selfEdit) {
            if (payload.new_username) S.admin.username = payload.new_username;
            if (payload.display_name) S.admin.display_name = payload.display_name;
            refreshButtons();
          }
          S.detail = finalUser;
          if (S.pendingDelete === origUser) S.pendingDelete = null;
          loadAccounts();
        } else if (r.data && r.data.error) { toast(r.data.error); sfx('deny'); }
      });
      return;
    }
    if (act === 'unlockall') { updateAccount(username, { unlock_all_weapons: true }, '@' + username + ' 모든 무기 해금'); return; }
    if (act === 'resetweapons') { updateAccount(username, { reset_weapons: true }, '@' + username + ' 무기 초기화'); return; }
    if (act === 'ban') { updateAccount(username, { banned: true }, '@' + username + ' 계정 정지'); return; }
    if (act === 'unban') { updateAccount(username, { banned: false }, '@' + username + ' 정지 해제'); return; }
    if (act === 'askdelete') { S.pendingDelete = username; renderList(); return; }
    if (act === 'canceldelete') { S.pendingDelete = null; renderList(); return; }
    if (act === 'confirmdelete') { deleteAccount(username); return; }
  }

  function clampNum(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ============================================================
     INIT & GLOBAL LISTENERS
     ============================================================ */
  function bindAccountButtons() {
    function ensureNetDot(b) {
      if (!b || b.querySelector('.acct-net')) return;
      var d = document.createElement('i');
      d.className = 'acct-net'; d.setAttribute('aria-hidden', 'true');
      b.appendChild(d);
    }
    function bindAcct(id) {
      var b = $(id); if (!b) return;
      ensureNetDot(b);
      b.addEventListener('click', function () {
        sfx('ui');
        // v5: 로그인 중이면 '내 계정' 화면(로그아웃 · 다른 계정 전환 · 관리자 콘솔), 게스트면 로그인 탭.
        Auth.openModal();
      });
    }
    ['btnAccount', 'btnAccount2', 'btnAccount3', 'btnAccount4'].forEach(bindAcct);
    ['btnQuickLogout', 'btnQuickLogout2', 'btnQuickLogout3', 'btnQuickLogout4'].forEach(function (id) {
      var b = $(id); if (!b) return;
      b.addEventListener('click', function () { sfx('ui'); Auth.logout(); });
    });
  }

  Auth.init = function (game) {
    G = game || RA.G;
    if (S.initialized) return;
    S.initialized = true;

    // Re-read the server profile (wallet, role, stats) on demand — used after online rewards.
    Auth.refreshProfile = function () {
      if (!S.userToken || S.admin) return Promise.resolve(S.user);
      var tok = S.userToken;
      lastProfileCheck = Date.now();
      return api('GET', 'me', undefined, tok).then(function (r) {
        if (r.ok && r.data && r.data.profile && S.userToken === tok) {
          S.user = r.data.profile;
          applyProfile(r.data.profile);
          authChangedUI();
          return S.user;
        }
        if (r.status === 401 || r.status === 403) {
          // demoted / force-logged-out / banned: same cleanup as handleProfileRefresh
          if (S.userToken === tok) {
            S.user = null; S.userToken = null; S.lastSig = '';
            saveUserToken(null);
            resetCheats();
            refreshButtons();
            authChangedUI();
            if (r.status === 403 && r.data && r.data.error) toast(r.data.error);
          }
        }
        return S.user;
      });
    };

    // Wipe legacy local admin flag and any admin token left over from a reload.
    // (Only touch localStorage if the legacy key actually exists — removeItem on a missing key
    //  would still count as a write and could reload other '같이 쓰기' participants.)
    try { if (localStorage.getItem('ra_admin') !== null) localStorage.removeItem('ra_admin'); } catch (e0) {}
    // v4.4 — never trust/keep a user token that other devices could have written into the
    // shared localStorage (old versions stored ra_user_token there).
    try { if (localStorage.getItem(USER_TOKEN_KEY) !== null) localStorage.removeItem(USER_TOKEN_KEY); } catch (eLT) {}
    try {
      var leftover = sessionStorage.getItem(ADMIN_SS_KEY);
      if (leftover) { sessionStorage.removeItem(ADMIN_SS_KEY); beaconLogout(leftover); }
    } catch (e1) {}
    document.body.classList.remove('is-admin');

    bindAccountButtons();

    // Auth modal backdrop close
    var authOv = $('authOverlay');
    if (authOv) authOv.addEventListener('click', function (e) { if (e.target === authOv) closeAuthModal(); });

    // Admin console delegated events
    var adminOv = $('adminConsole');
    if (adminOv) {
      adminOv.addEventListener('click', consoleClick);
      adminOv.addEventListener('input', function (e) {
        var tg = e.target;
        if (!tg) return;
        if (tg.id === 'admSearch') {
          S.query = tg.value || '';
          if (S.searchTimer) clearTimeout(S.searchTimer);
          S.searchTimer = setTimeout(function () { S.searchTimer = 0; loadAccounts(); }, 280);
        } else if (tg.id === 'admAnnText') {
          if (S.settings) {
            S.settings.text = tg.value || '';
            var cc = $('admAnnCount');
            if (cc) cc.textContent = S.settings.text.length + ' / 160';
          }
        } else if (tg.id === 'admMultRange') {
          if (S.settings) {
            var mv = parseFloat(tg.value);
            if (mv === mv) { S.settings.multiplier = Math.round(clampNum(mv, 0.1, 5) * 100) / 100; updateMultPreview(); }
          }
        } else if (tg.dataset && tg.dataset.bulk) {
          if (!S.bulk) S.bulk = { pickles: '', keys: '', scope: 'active' };
          S.bulk[tg.dataset.bulk] = tg.value;
        }
      });
    }

    // Escape closes our overlays first (capture phase so the game doesn't also react)
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'Escape' && e.key !== 'Escape') return;
      if (authModalOpen()) { closeAuthModal(); e.stopPropagation(); e.preventDefault(); return; }
      var ac = $('adminConsole');
      if (ac && !ac.classList.contains('hidden')) {
        if (S.detail) { S.detail = null; S.pendingDelete = null; S.pendingForce = null; if (S.consoleTab === 'accounts') renderList(); else closeConsoleUI(); }
        else closeConsoleUI();
        e.stopPropagation(); e.preventDefault();
      }
    }, true);

    // CRITICAL auto-logout hooks
    window.addEventListener('pagehide', adminKillOnLeave);
    window.addEventListener('beforeunload', adminKillOnLeave);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') adminKillOnLeave();
    });
    // Safari / iOS page cache
    window.addEventListener('pageshow', function (ev) {
      if (ev.persisted) { try { sessionStorage.removeItem(ADMIN_SS_KEY); } catch (e) {} S.admin = null; S.adminToken = null; resetCheats(); closeConsoleUI(); document.body.classList.remove('is-admin'); refreshButtons(); }
    });

    // Periodic safety nets: signature-based sync + admin idle deadline
    setInterval(checkDirty, 1200);
    setInterval(function () {
      if (S.admin && Date.now() > S.adminDeadline) {
        logoutAdmin(false);
        toast('관리자 세션 만료 · 자동 로그아웃');
      }
    }, 10000);
    // v4.1 — for a regular-login subadmin/admin account, re-check the role every ~8s so a
    // demotion (sessions revoked) hides 👑 and resets every cheat without a reload.
    setInterval(function () {
      if (S.admin || !isElevatedUser()) return;
      if (Date.now() - lastProfileCheck < 6000) return;
      refreshProfile();
    }, 1500);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && S.user && S.userToken && !S.admin) refreshProfile();
    });

    refreshButtons();
    paintNetStatus();

    // Phase 2 — Supabase online backend: boot the Supabase layer instead of the old Flask API.
    if (window.RA.Supa && RA.Supa.on) { try { RA.Supa.boot(); } catch (eSupa) {} return; }

    // Probe backend (shows the offline badge truthfully) and restore normal user session.
    api('GET', 'load').then(function (r) {
      if (r.ok && r.data && r.data.backend) { S.backend = true; setOffline(false); }
    });
    S.userToken = loadUserToken();
    if (S.userToken) {
      var tok = S.userToken;
      // v4.4 — apply this device's cached own profile first (server follows to confirm/refresh),
      // so the shared localStorage values of another participant never get shown/used here.
      try {
        var cachedProf = JSON.parse(sessionStorage.getItem(USER_PROFILE_SS_KEY) || 'null');
        if (cachedProf && typeof cachedProf === 'object' && cachedProf.username) {
          S.user = cachedProf;
          lastProfileCheck = Date.now();
          applyProfile(cachedProf);
          refreshButtons();
        }
      } catch (eCP) {}
      api('GET', 'me', undefined, tok).then(function (r) {
        if (r.ok && r.data.profile) {
          if (S.userToken !== tok || S.admin) return;
          S.user = r.data.profile;
          lastProfileCheck = Date.now();
          applyProfile(r.data.profile);
          authChangedUI();
        } else if (r.status === 401 || r.status === 403) {
          if (S.userToken === tok) { S.user = null; S.userToken = null; saveUserToken(null); resetCheats(); refreshButtons(); authChangedUI(); }
          if (r.status === 403 && r.data && r.data.error) toast(r.data.error);
        }
      });
    }
  };

  // Expose a few helpers for tests / debugging (no secrets).
  Auth._state = function () {
    return {
      admin: !!S.admin, root: Auth.isRoot(), role: S.admin ? S.admin.role : null,
      user: !!(S.user && S.userToken), offline: S.offline, backend: S.backend,
      consoleOpen: S.consoleOpen, consoleTab: S.consoleTab, modalOpen: authModalOpen(),
      settings: S.settings, logsLoaded: S.logsLoaded, logFilter: S.logFilter, pendingBulk: S.pendingBulk,
      view: S.view, modalTab: S.modalTab, adminMode: S.adminMode, busy: S.busy,
      canCheat: Auth.canCheat(), elevated: isElevatedUser()
    };
  };
})(window.RA);
