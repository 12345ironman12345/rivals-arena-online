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
    playerQuery: '', editId: null, confirm: null, searchTimer: 0,
    audit: null, auditFilter: 'all', auditQuery: '', auditErr: false,
    visits: null, visitDays: 7, visitsCache: {}, visitMeta: null,
    /* v25.0 — hourly activity heatmap (today / last 7 days, 0~23h KST) */
    visitHours: null, visitHourMode: 'today',
    dash: { q: '', filter: 'all', sort: 'rp', sel: null, draft: null, confirm: null }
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
        try { if (RA.Mod && RA.Mod.applyServerState) RA.Mod.applyServerState(d.me); } catch (eM) {}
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

  /* ============================================================ v22.2 ANONYMOUS VISITOR COUNTER
     Anonymous visit tracking (no nickname needed): each browser records one visit per KST day per
     session through the SECURITY DEFINER RPC record_visit(<browser uuid>) — failures are ignored so
     the game always boots offline. The admin dashboard reads totals + a 7-day series from
     admin_visit_stats(auth) and live concurrent players from the Realtime presence bus (Mod.online). */
  Supa.visits = null;
  /* v24.0 — optional lightweight visitor metadata: device (mobile|desktop) · lang (ko|en|ja|zh).
     Only these two categorical values are stored; nothing identifying. */
  Supa.visitDevice = function () {
    try {
      var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
      if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return 'mobile';
      if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer:coarse)').matches && Math.min(screen.width || 9999, screen.height || 9999) < 900) return 'mobile';
    } catch (e0) {}
    return 'desktop';
  };
  Supa.visitLang = function () {
    try {
      var l = (RA.I18n && RA.I18n.getLang) ? RA.I18n.getLang() : null;
      if (!l) { try { l = window.localStorage.getItem('ra_lang_v1'); } catch (e1) {} }
      l = String(l || 'ko').toLowerCase();
      return (l === 'en' || l === 'ja' || l === 'zh' || l === 'ko') ? l : 'ko';
    } catch (e2) { return 'ko'; }
  };
  Supa.recordVisit = function (force) {
    try {
      var kst = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
      var sent = null; try { sent = sessionStorage.getItem('ra_visit_sent_v1'); } catch (e0) {}
      if (!force && sent === kst) return Promise.resolve(Supa.visits || { ok: true, skipped: true });
      var dev = Supa.visitDevice(), lng = Supa.visitLang();
      return rpc('record_visit_meta', { p_anon_id: IDN.id, p_device: dev, p_lang: lng }).then(function (r) {
        if (r && r.ok) { Supa.visits = r; try { sessionStorage.setItem('ra_visit_sent_v1', kst); } catch (e1) {} Supa.recordVisitHour(); return r; }
        /* v24.0 RPC not deployed yet (or rejected) → quietly fall back to the v22.2 record_visit(p_anon_id) */
        return rpc('record_visit', { p_anon_id: IDN.id }).then(function (r2) {
          if (r2 && r2.ok) { Supa.visits = r2; try { sessionStorage.setItem('ra_visit_sent_v1', kst); } catch (e2) {} Supa.recordVisitHour(); }
          return r2;
        }).catch(function () { return r; });
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  };
  /* v25.0 — hourly activity bucket (SQL: work/supabase_rivals_v25_visits_hour.sql). Additive RPC that only
     touches private.visit_hourly; existing record_visit / record_visit_meta are untouched. Failures are ignored. */
  Supa.recordVisitHour = function () {
    try { return rpc('record_visit_hour', { p_anon_id: IDN.id }).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
  };
  Supa.adminVisitStats = function () { return rpc('admin_visit_stats', { p_auth: authArg() }); };
  /* v24.0 — device/lang distribution + 4-week + 6-month visitor trends (SQL: work/supabase_rivals_v24_visits_meta.sql) */
  Supa.adminVisitMeta = function () { return rpc('admin_visit_meta', { p_auth: authArg() }); };
  Supa.loadVisitMeta = function (force) {
    if (!Supa.isOwner()) return Promise.resolve(null);
    if (Supa.ui.visitMeta && !force) return Promise.resolve(Supa.ui.visitMeta);
    return Supa.adminVisitMeta().then(function (m) {
      Supa.ui.visitMeta = (m && typeof m === 'object') ? m : { ok: false };
      return Supa.ui.visitMeta;
    }).catch(function () { Supa.ui.visitMeta = { ok: false }; return Supa.ui.visitMeta; });
  };
  /* v25.0 — 24-hour activity buckets: today + last 7 days by KST hour (admin_visit_hours) */
  Supa.adminVisitHours = function () { return rpc('admin_visit_hours', { p_auth: authArg() }); };
  Supa.loadVisitHours = function (force) {
    if (!Supa.isOwner()) return Promise.resolve(null);
    if (Supa.ui.visitHours && !force) return Promise.resolve(Supa.ui.visitHours);
    return Supa.adminVisitHours().then(function (r) {
      Supa.ui.visitHours = (r && typeof r === 'object') ? r : { ok: false };
      return Supa.ui.visitHours;
    }).catch(function () { Supa.ui.visitHours = { ok: false }; return Supa.ui.visitHours; });
  };
  /* v23.0 — range stats: p_days 7 / 30 (SQL: work/supabase_rivals_v23_visits30.sql). Falls back to the
     v22.2 7-day RPC when the new function has not been deployed yet. */
  Supa.adminVisitStatsDays = function (days) { return rpc('admin_visit_stats_days', { p_auth: authArg(), p_days: days || 7 }); };
  Supa.loadVisitStats = function (days) {
    if (!Supa.isOwner()) { Supa.ui.visits = { ok: false, error: '방문 통계는 최고관리자 전용입니다' }; return Promise.resolve(Supa.ui.visits); }
    var d = (Number(days) === 30) ? 30 : 7;
    Supa.ui.visitDays = d;
    var cache = Supa.ui.visitsCache || (Supa.ui.visitsCache = {});
    function withMeta(res) { return Supa.loadVisitMeta().then(function () { return Supa.loadVisitHours(); }).then(function () { return res; }); }
    if (cache[d]) { Supa.ui.visits = cache[d]; return withMeta(cache[d]); }
    return Supa.adminVisitStatsDays(d).then(function (r) {
      if (r && r.ok) {
        r.range = d;
        r.period = r.period || visitPeriod(r);
        cache[d] = r;
        if (Supa.ui.visitDays === d) Supa.ui.visits = r;
        return withMeta(r);
      }
      if (d === 7 && r && !r.offline) {
        return Supa.adminVisitStats().then(function (r2) {
          if (r2 && r2.ok) { r2.range = 7; r2.period = visitPeriod(r2); cache[7] = r2; if (Supa.ui.visitDays === 7) Supa.ui.visits = r2; return withMeta(r2); }
          if (Supa.ui.visitDays === 7) Supa.ui.visits = (r2 && typeof r2 === 'object') ? r2 : { ok: false };
          return withMeta(Supa.ui.visits);
        });
      }
      if (Supa.ui.visitDays === d) Supa.ui.visits = (r && typeof r === 'object') ? r : { ok: false };
      return withMeta(Supa.ui.visits);
    });
  };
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
  Supa.adminBan = function (id, banned, reason, days) {
    return rpc('admin_ban_player', { p_auth: authArg(), p_id: id, p_banned: !!banned,
      p_reason: (reason && String(reason).trim()) ? String(reason).trim() : null,
      p_days: (days && (days | 0) > 0) ? (days | 0) : null });
  };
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

  /* ============================================================ v16.0 EXTRA ADMIN RPCs */
  Supa.adminWarn = function (id, msg) { return rpc('admin_warn_player', { p_auth: authArg(), p_id: id, p_message: msg || '' }); };
  Supa.adminMute = function (id, minutes, reason) {
    return rpc('admin_mute_player', { p_auth: authArg(), p_id: id, p_minutes: minutes | 0, p_reason: (reason && String(reason).trim()) ? String(reason).trim() : null });
  };
  Supa.adminKick = function (id, reason) {
    return rpc('admin_kick_player', { p_auth: authArg(), p_id: id, p_reason: (reason && String(reason).trim()) ? String(reason).trim() : null });
  };
  Supa.adminLog = function (id, action, detail) {
    return rpc('admin_log_action', { p_auth: authArg(), p_target: id || null, p_action: action, p_detail: detail || '' });
  };
  Supa.adminAuditList = function (action, search) {
    return rpc('admin_audit_list', { p_auth: authArg(), p_limit: 200, p_action: action || null, p_search: (search && String(search).trim()) ? String(search).trim() : null });
  };
  Supa.isBanned = function () { return !!(Supa.me && Supa.me.is_banned) || !!(RA.Mod && RA.Mod.banned); };

  /* ============================================================ v16.0 MOD BUS (presence + ops)
     Supabase Realtime channel `mod:online` (via RA.PVP.Channel — same socket as hub/PvP).
     · presence : every open client announces { pid, name, where } → the admin dashboard shows
                  who is online right now (3D 로비 / 대전방 / 메뉴) and the "현재 온라인" KPI.
     · broadcast: `mod_evt` → warn · mute · unmute · kick · ban · announce · sync.
     Every client listens; personal ops only act when `to === my player id`. */
  var Mod = RA.Mod = {};
  Mod.ready = false; Mod.ch = null; Mod.online = {}; Mod.listeners = [];
  Mod.mutedUntil = 0; Mod.muteReason = ''; Mod.banned = false; Mod.lastKick = 0; Mod.key = ''; Mod.toastT = 0; Mod.timer = 0;

  function modKey() { if (!Mod.key) Mod.key = 'mod-' + Math.random().toString(36).slice(2, 9); return Mod.key; }
  function myWhere() {
    try { if (RA.PVP && RA.PVP.roomCode && RA.PVP.roomCode()) return 'room'; } catch (e0) {}
    try { if (RA.G && RA.G.screen === 'game') return 'match'; } catch (e1) {}
    try { if (RA.Hub && RA.Hub._state && RA.Hub._state().active) return 'lobby'; } catch (e2) {}
    return 'menu';
  }
  Mod.push = function () {
    if (!Mod.ch) return;
    try { Mod.ch.syncPresence({ kind: 'mod', pid: IDN.id, name: IDN.nickname || '플레이어', where: myWhere(), v: '16' }); } catch (e) {}
  };
  function rebuildOnlineNow() {
    var map = {};
    if (Mod.ch) {
      var list = [];
      try { list = Mod.ch.list() || []; } catch (e0) { list = []; }
      for (var i = 0; i < list.length; i++) {
        var m = list[i]; if (!m || m.kind !== 'mod' || !m.pid) continue;
        var prev = map[m.pid];
        if (!prev || (m._seq || 0) >= (prev._seq || 0)) map[m.pid] = { pid: m.pid, name: m.name || '', where: m.where || 'menu', _seq: m._seq || 0 };
      }
    }
    Mod.online = map;
    for (var j = 0; j < Mod.listeners.length; j++) { try { Mod.listeners[j](); } catch (e) {} }
  }
  Mod.onChange = function (fn) { if (typeof fn === 'function' && Mod.listeners.indexOf(fn) < 0) Mod.listeners.push(fn); };
  Mod.isOnline = function (pid) { return !!(pid && Mod.online[pid]); };
  Mod.onlineCount = function () { return Object.keys(Mod.online).length; };
  Mod.whereOf = function (pid) { var o = pid && Mod.online[pid]; return o ? o.where : ''; };
  Mod.onlineList = function () { var o = Mod.online, out = []; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) out.push(o[k]); return out; };

  Mod.toast = function (text, cls, ms) {
    var el = $('modToast');
    if (!el) { el = document.createElement('div'); el.id = 'modToast'; el.setAttribute('role', 'alert'); (document.getElementById('app') || document.body).appendChild(el); }
    el.textContent = text;
    el.className = 'show ' + (cls || 'info');
    clearTimeout(Mod.toastT);
    Mod.toastT = setTimeout(function () { el.className = cls || 'info'; }, ms || 3800);
  };
  Mod.setMute = function (untilMs, reason) {
    Mod.mutedUntil = Math.max(0, Number(untilMs) || 0);
    Mod.muteReason = String(reason || '');
    if (Mod.mutedUntil > Date.now()) { try { storeSet('ra_mod_mute_v1', JSON.stringify({ until: Mod.mutedUntil, reason: Mod.muteReason })); } catch (e) {} }
    else Mod.clearMute();
  };
  Mod.clearMute = function () { Mod.mutedUntil = 0; Mod.muteReason = ''; try { storeRemove('ra_mod_mute_v1'); } catch (e) {} };
  Mod.muteState = function () {
    var left = Mod.mutedUntil - Date.now();
    if (!(left > 0)) { if (Mod.mutedUntil) Mod.clearMute(); return { muted: false, left: 0, until: 0, reason: '' }; }
    return { muted: true, left: left, until: Mod.mutedUntil, reason: Mod.muteReason };
  };
  Mod.isMuted = function () { return Mod.muteState().muted; };
  Mod.leftText = function (ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    if (s >= 3600) { var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h + '시간' + (m ? ' ' + m + '분' : ''); }
    if (s >= 60) { var mm = Math.floor(s / 60), ss = s % 60; return mm + '분' + (ss ? ' ' + ss + '초' : ''); }
    return s + '초';
  };
  Mod.applyServerState = function (me) {
    if (!me) return;
    var mu = me.muted_until ? Date.parse(me.muted_until) : 0;
    if (mu > Date.now() && mu > Mod.mutedUntil) Mod.setMute(mu, '');
    var ks = parseInt(me.kick_seq, 10) || 0;
    if (ks > (Mod.lastKick || 0)) {
      try { storeSet('ra_mod_kick_v1', String(ks)); } catch (e) {}
      Mod.lastKick = ks;
      var w = myWhere();
      if (w === 'room' || w === 'match') Mod.kickNow('');
    }
    Mod.banned = !!me.is_banned;
  };
  Mod.kickNow = function (reason) {
    Mod.toast('👢 관리자에 의해 강제 퇴장되었습니다' + (reason ? '\n사유: ' + reason : ''), 'danger', 5200);
    try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('deny'); } catch (e0) {}
    try { if (RA.PVP && RA.PVP.roomCode && RA.PVP.roomCode()) { RA.PVP.forfeitMatch(); return; } } catch (e1) {}
    try { if (RA.G && RA.G.screen === 'game' && RA.Core && RA.Core.toLobby) RA.Core.toLobby('play'); } catch (e2) {}
  };
  Mod.bannedNow = function (reason, until) {
    Mod.banned = true;
    if (Supa.me) Supa.me.is_banned = true;
    var when = until ? fmtWhen(until) : '영구';
    Mod.toast('🚫 관리자에 의해 차단되었습니다\n' + (reason ? '사유: ' + reason + ' · ' : '') + '해제: ' + when, 'danger', 6500);
    try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('deny'); } catch (e0) {}
    try { if (RA.PVP && RA.PVP.roomCode && RA.PVP.roomCode()) { RA.PVP.forfeitMatch(); return; } } catch (e1) {}
    try { if (RA.G && RA.G.screen === 'game' && RA.Core && RA.Core.toLobby) RA.Core.toLobby('play'); } catch (e2) {}
  };
  function modEvt(e) {
    if (!e || typeof e !== 'object' || !e.op) return;
    var mine = !!e.to && e.to === IDN.id;
    if (e.op === 'announce') {
      try {
        if (RA.Core && RA.Core.applyConfig) {
          RA.Core.applyConfig({ ok: true, announcement: { enabled: true, text: String(e.text || ''), style: e.style || 'info', popup: false, updated_at: Math.floor((e.at || Date.now()) / 1000) }, price_multiplier: (RA.Core.priceMultiplier ? RA.Core.priceMultiplier() : 1) });
        }
      } catch (e0) {}
      Mod.toast('📢 ' + (e.text || ''), 'info', 4200);
      return;
    }
    if (!mine) return;
    if (e.op === 'warn') {
      Mod.toast('⚠️ 관리자 경고\n' + (e.msg || ''), 'warn', 6500);
      try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('deny'); } catch (e1) {}
    } else if (e.op === 'mute') {
      var u = Date.parse(e.until) || (Date.now() + (Number(e.minutes) || 10) * 60000);
      Mod.setMute(u, e.reason || '');
      Mod.toast('🔇 채팅 뮤트 (' + Mod.leftText(u - Date.now()) + ')' + (e.reason ? '\n사유: ' + e.reason : ''), 'warn', 4800);
      try { if (RA.Chat && RA.Chat.render) RA.Chat.render(); } catch (e2) {}
    } else if (e.op === 'unmute') {
      Mod.clearMute();
      Mod.toast('🔊 채팅 뮤트가 해제되었습니다', 'ok', 3200);
      try { if (RA.Chat && RA.Chat.render) RA.Chat.render(); } catch (e3) {}
    } else if (e.op === 'kick') {
      Mod.kickNow(e.reason || '');
    } else if (e.op === 'ban') {
      Mod.bannedNow(e.reason || '', e.until || null);
    } else if (e.op === 'sync') {
      try { Supa.loadConfig(); } catch (e4) {}
      try { Supa.syncFromSave(RA.G && RA.G.save, { silent: true }); } catch (e5) {}
    }
  }
  Mod.emit = function (evt) {
    if (!evt || typeof evt !== 'object' || !Mod.ch) return false;
    try { if (!evt.at) evt.at = Date.now(); Mod.ch.broadcast('mod_evt', evt); return true; } catch (e) { return false; }
  };
  Mod.init = function () {
    if (Mod.ready || !RA.PVP || !RA.PVP.Channel) return;
    Mod.ready = true;
    try {
      var o = JSON.parse(storeGet('ra_mod_mute_v1') || 'null');
      if (o && typeof o.until === 'number' && o.until > Date.now()) { Mod.mutedUntil = o.until; Mod.muteReason = String(o.reason || ''); }
    } catch (e0) {}
    try { Mod.lastKick = parseInt(storeGet('ra_mod_kick_v1'), 10) || 0; } catch (e0b) {}
    try {
      var ch = Mod.ch = new RA.PVP.Channel('mod:online', { presenceKey: modKey() });
      ch.on('joined', function () { Mod.push(); rebuildOnlineNow(); });
      ch.on('presence', rebuildOnlineNow);
      ch.on('b:mod_evt', modEvt);
      ch.on('closed', function () { Mod.online = {}; rebuildOnlineNow(); });
      ch.subscribe();
    } catch (e1) { Mod.ready = false; Mod.ch = null; return; }
    Mod.timer = setInterval(function () { try { Mod.push(); } catch (e2) {} }, 3000);
    setTimeout(function () { try { Supa.recordVisit(); } catch (e4) {} }, 1200); // v22.2 anonymous visitor count
    window.addEventListener('ra:modpush', function () { try { Mod.push(); } catch (e3) {} });
  };
  if (document.readyState === 'complete') setTimeout(Mod.init, 0);
  else window.addEventListener('load', function () { setTimeout(Mod.init, 0); });

  /* --------------------------------------------------------------- modal */
  Supa.closeModal = function () {
    var ov = $('authOverlay'); if (ov) ov.classList.add('hidden');
    Supa.ui.busy = false;
    Supa.ui.editId = null;
    Supa.ui.confirm = null;
    try { stopDashTicker(); } catch (e0) {}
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

    h += '<div class="sac-tabs' + (owner ? ' four' : ' three') + '" role="tablist">';
    h += tabBtn('stats', '📊 통계·공지', tab);
    h += tabBtn('players', '👥 유저 관리', tab);
    h += tabBtn('audit', '📜 관리 기록', tab);
    if (owner) h += tabBtn('cheats', '🛡️ 치트·무기', tab);
    h += '</div>';
    h += msgHtml();

    if (tab === 'stats') h += sacStatsHtml(owner, st);
    else if (tab === 'players') h += sacPlayersHtml(owner);
    else if (tab === 'audit') h += sacAuditHtml();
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

  /* ============================================================ v18.0 — ADMIN ACTIVITY · TIER VISUALIZATION (pure CSS, no libs) */
  var NOTICE_PRESETS = [
    ['maint', '🛠️ 점검 안내', '🛠️ 서버 점검 안내 · 오늘 밤 23:00~24:00(한국 시간) 잠시 접속이 불안정할 수 있습니다. 양해 부탁드립니다!'],
    ['event', '🎉 이벤트 안내', '🎉 주간 이벤트 진행 중! 이번 주 20판 플레이 · 100킬 · 10승 주간 퀘스트를 달성하고 🔑 열쇠 보상을 받아 가세요!'],
    ['rules', '📜 규칙 안내', '📜 함께 즐기는 아레나! 욕설 · 팀킬 · 핵 사용은 즉시 차단됩니다. 매너 플레이로 모두가 즐거운 경기 만들어 주세요!']
  ];
  function sacActivityHtml() {
    var pl = Supa.ui.players || [];
    var now = Date.now(), DAY = 86400000, HOUR = 3600000;
    var ranks = (RA.RANKS || []).slice();
    var tierCnt = ranks.map(function () { return 0; });
    var h24 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var d7 = [0, 0, 0, 0, 0, 0, 0];
    var d7new = [0, 0, 0, 0, 0, 0, 0];
    var act = 0, online = 0;
    for (var i = 0; i < pl.length; i++) {
      var p = pl[i];
      var rp = Number(p.rp) || 0, ti = 0;
      for (var k = 0; k < ranks.length; k++) if (rp >= ranks[k].min) ti = k;
      if (tierCnt.length) tierCnt[ti]++;
      var tu = Date.parse(p.updated_at);
      if (tu === tu) {
        var dh = Math.floor((now - tu) / HOUR);
        if (dh >= 0 && dh < 24) h24[23 - dh]++;
        var dd = Math.floor((now - tu) / DAY);
        if (dd >= 0 && dd < 7) d7[6 - dd]++;
        if (now - tu < 7 * DAY) act++;
      }
      var tc = Date.parse(p.created_at);
      if (tc === tc) {
        var dn = Math.floor((now - tc) / DAY);
        if (dn >= 0 && dn < 7) d7new[6 - dn]++;
      }
      if (Mod.isOnline(p.id)) online++;
    }
    var maxT = 1; tierCnt.forEach(function (n) { if (n > maxT) maxT = n; });
    var dmax = 1; d7.forEach(function (n) { if (n > dmax) dmax = n; }); d7new.forEach(function (n) { if (n > dmax) dmax = n; });
    var hmax = 1; h24.forEach(function (n) { if (n > hmax) hmax = n; });
    var dowNames = ['일', '월', '화', '수', '목', '금', '토'];
    var h = '<div class="adm-stats" id="admStats">';
    h += '<div class="adm-stats-head"><b>📊 활동 · 티어 요약</b><em>' + pl.length + '명 기준 · 온라인 ' + online + ' · 7일 활동 ' + act + '명</em></div>';
    h += '<div class="adm-charts">';
    // tier distribution bars
    h += '<section class="adm-chart adm-tier"><h5>🏅 티어 분포</h5><div class="adm-bars">';
    for (var t = 0; t < ranks.length; t++) {
      var rk = ranks[t], w = Math.round(tierCnt[t] / maxT * 100);
      h += '<div class="adm-bar"><span class="ab-l" style="color:' + rk.color + '">' + rk.icon + ' ' + rk.name + '</span>' +
        '<span class="ab-track"><i style="width:' + (tierCnt[t] ? Math.max(w, 9) : 0) + '%;background:' + rk.color + '"></i></span>' +
        '<b class="ab-v">' + tierCnt[t] + '</b></div>';
    }
    h += '</div></section>';
    // last 7 days activity columns (activity + new players)
    h += '<section class="adm-chart adm-week"><h5>📅 최근 7일 활동</h5><div class="adm-cols">';
    for (var d = 0; d < 7; d++) {
      var dt = new Date(now - (6 - d) * DAY);
      var hp = d7[d] ? Math.max(12, Math.round(d7[d] / dmax * 100)) : 4;
      var np = d7new[d] ? Math.max(10, Math.round(d7new[d] / dmax * 100)) : 0;
      h += '<div class="ac-col" title="' + (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + dowNames[dt.getDay()] + ' · 활동 ' + d7[d] + '명 · 신규 ' + d7new[d] + '명">' +
        '<div class="ac-stack"><i class="ac-act" style="height:' + hp + '%"></i>' + (np ? '<i class="ac-new" style="height:' + np + '%"></i>' : '') + '</div>' +
        '<span class="ac-v">' + d7[d] + '</span><em>' + dowNames[dt.getDay()] + '</em></div>';
    }
    h += '</div><div class="adm-legend"><span><i class="lg act"></i>활동</span><span><i class="lg new"></i>신규</span></div></section>';
    // last 24 hours activity bars
    h += '<section class="adm-chart adm-day"><h5>🕒 최근 24시간 활동</h5><div class="adm-hours">';
    for (var q = 0; q < 24; q++) {
      var hq = h24[q], hhp = hq ? Math.max(12, Math.round(hq / hmax * 100)) : 4;
      var hd = new Date(now - (23 - q) * HOUR);
      h += '<span class="ah-col" title="' + hd.getHours() + '시 · ' + hq + '명"><i style="height:' + hhp + '%"></i></span>';
    }
    h += '</div><div class="adm-axis"><span>24시간 전</span><span>지금</span></div></section>';
    h += '</div></div>';
    return h;
  }

  /* ============================================================ v22.2 — VISITOR PANEL (total · today · live presence · 7-day chart)
     v23.0 — 7일 / 30일 range toggle · period totals · best day · daily average */
  function visitPeriod(v) {
    var days = (v && v.days) || [];
    var sum = 0, hits = 0, best = { day: '', n: 0, h: 0 };
    days.forEach(function (d) { var n = d.n | 0, h = d.h | 0; sum += n; hits += h; if (n > best.n || (n === best.n && h > (best.h | 0))) best = { day: d.day, n: n, h: h }; });
    var len = days.length || 1;
    return { days: len, visitors: sum, unique: null, hits: hits, avg: Math.round(sum / len * 10) / 10, best: best };
  }
  function visitDaysHtml(v) {
    var days = (v && v.days) || [];
    var maxN = 1; days.forEach(function (d) { if ((d.n | 0) > maxN) maxN = d.n | 0; });
    var dow = ['일', '월', '화', '수', '목', '금', '토'];
    var many = days.length > 10;
    var h = '<div class="adm-cols visit-cols' + (many ? ' v30' : '') + '">';
    for (var i = 0; i < days.length; i++) {
      var d = days[i] || {}, n = d.n | 0, hits = d.h | 0;
      var dt = new Date(String(d.day || '') + 'T00:00:00+09:00');
      var lbl = isNaN(dt.getTime()) ? '-' : (many ? String(dt.getDate()) : dow[dt.getDay()]);
      var pct = n ? Math.max(14, Math.round(n / maxN * 100)) : 4;
      var noLbl = many && (i % 5 !== 4) && i !== days.length - 1;
      h += '<div class="ac-col vc-col' + (i === days.length - 1 ? ' today' : '') + (noLbl ? ' vc-nolbl' : '') + '" title="' + esc(d.day || '') + ' · 👥 ' + n + ' · 👣 ' + hits + '">' +
        '<div class="ac-stack"><i class="ac-vis" style="height:' + pct + '%"></i></div>' +
        '<span class="ac-v">' + n + '</span><em>' + lbl + '</em></div>';
    }
    h += '</div>';
    return h;
  }
  function visitSummaryHtml(v) {
    var pd = (v && v.period) || visitPeriod(v);
    var best = pd.best || { day: '', n: 0, h: 0 };
    var avg = (pd.avg == null) ? 0 : pd.avg;
    return '<div class="visit-sum" id="visitSummary">' +
      '<div class="vs-item"><span>기간 합계</span><b id="visitSumVal">' + fmt(pd.visitors) + '명</b><small id="visitSumSub">고유 ' + (pd.unique == null ? '-' : fmt(pd.unique)) + '명 · 방문 ' + fmt(pd.hits) + '회</small></div>' +
      '<div class="vs-item hot"><span>최고 일 방문</span><b id="visitBestVal">' + fmt(best.n || 0) + '명</b><small id="visitBestSub">' + esc(String(best.day || '-')) + ' · ' + fmt(best.h || 0) + '회</small></div>' +
      '<div class="vs-item"><span>일평균</span><b id="visitAvgVal">' + avg + '명</b><small>하루 평균 방문자</small></div>' +
      '</div>';
  }
  function visitOnlineTxt() {
    var ol = Mod.onlineList(), lobbyN = 0, roomN = 0;
    for (var i = 0; i < ol.length; i++) { if (ol[i].where === 'lobby') lobbyN++; else if (ol[i].where === 'room' || ol[i].where === 'match') roomN++; }
    return { n: ol.length, sub: '로비 ' + lobbyN + ' · 대전 ' + roomN };
  }
  /* ============================================================ v24.0 — VISITOR META PANEL
     device split bar (mobile vs PC) · language split bar (ko/en/ja/zh) · 4-week trend · 6-month trend */
  function visitMetaHtml() {
    var mt = Supa.ui.visitMeta;
    if (!mt) return '<div class="auth-note">기기·언어 분포 불러오는 중...</div>';
    if (!mt.ok) return '<div class="auth-note">기기·언어 통계를 불러오지 못했어요</div>';
    var dev = mt.device || {};
    var mob = dev.mobile | 0, dsk = dev.desktop | 0, dtot = mob + dsk;
    var mp = dtot ? Math.round(mob / dtot * 100) : 0, dp = dtot ? 100 - mp : 0;
    var lg = mt.lang || {};
    var langs = [['ko', '한국어', '#3fe3ff'], ['en', 'English', '#5c9dff'], ['ja', '日本語', '#ff8ad0'], ['zh', '中文', '#ffc93c']];
    var ltot = 0; for (var li = 0; li < langs.length; li++) ltot += (lg[langs[li][0]] | 0);
    var h = '<section class="adm-chart adm-vmeta" id="admVisitMeta">';
    h += '<h5>📱 기기 · 🌐 언어 분포</h5>';
    h += '<div class="vm-block"><div class="vm-head"><span>📱 기기</span><em>' + fmt(dtot) + '명 집계</em></div>';
    h += '<div class="vm-bar vm-dev" role="img" aria-label="모바일 ' + mp + '% · PC ' + dp + '%">' +
      '<i class="vm-seg mobile" style="width:' + (dtot ? mp : 50) + '%"></i><i class="vm-seg desktop" style="width:' + (dtot ? dp : 50) + '%"></i></div>';
    h += '<div class="vm-legend">' +
      '<span class="vm-lg"><i class="vm-dot mobile"></i>모바일 <b>' + fmt(mob) + '</b><em>' + mp + '%</em></span>' +
      '<span class="vm-lg"><i class="vm-dot desktop"></i>PC <b>' + fmt(dsk) + '</b><em>' + dp + '%</em></span></div>';
    if (!dtot) h += '<div class="vm-empty">아직 기기 기록이 없습니다 · v24.0 이후 방문부터 자동 집계</div>';
    h += '</div>';
    h += '<div class="vm-block"><div class="vm-head"><span>🌐 언어</span><em>' + fmt(ltot) + '명 집계</em></div>';
    h += '<div class="vm-bar vm-lang" role="img" aria-label="언어 분포">';
    for (var lj = 0; lj < langs.length; lj++) {
      var lc = lg[langs[lj][0]] | 0, lp = ltot ? Math.round(lc / ltot * 100) : 0;
      h += '<i class="vm-seg" data-lang="' + langs[lj][0] + '" style="width:' + (ltot ? Math.max(lc ? 2 : 0, lp) : 25) + '%;background:' + langs[lj][2] + '" title="' + langs[lj][1] + ' ' + lc + '명 ' + lp + '%"></i>';
    }
    h += '</div><div class="vm-legend vm-langs">';
    for (var lk = 0; lk < langs.length; lk++) {
      var lc2 = lg[langs[lk][0]] | 0, lp2 = ltot ? Math.round(lc2 / ltot * 100) : 0;
      h += '<span class="vm-lg"><i class="vm-dot" style="background:' + langs[lk][2] + '"></i>' + langs[lk][1] + ' <b>' + fmt(lc2) + '</b><em>' + lp2 + '%</em></span>';
    }
    h += '</div></div>';
    /* weekly trend — last 4 weeks (7-day buckets, newest last) */
    var wks = mt.weeks || [];
    var wmax = 1; for (var wi = 0; wi < wks.length; wi++) if ((wks[wi].n | 0) > wmax) wmax = wks[wi].n | 0;
    h += '<div class="vm-block"><div class="vm-head"><span>🗓️ 주간 추이 (4주)</span><em>주별 방문자</em></div><div class="vm-trend vm-weeks">';
    for (var wj = 0; wj < wks.length; wj++) {
      var wk = wks[wj] || {}; var wn = wk.n | 0; var whp = wn ? Math.max(12, Math.round(wn / wmax * 100)) : 3;
      h += '<div class="vm-col' + (wj === wks.length - 1 ? ' now' : '') + '" title="' + esc(wk.from || '') + ' ~ ' + esc(wk.to || '') + ' · 👥 ' + wn + ' · 👣 ' + (wk.h | 0) + '">' +
        '<div class="vm-stack"><i style="height:' + whp + '%"></i></div><b>' + wn + '</b><span>' + esc(wk.label || '') + '</span></div>';
    }
    h += '</div></div>';
    /* monthly trend — last 6 months */
    var mons = mt.months || [];
    var mmax = 1; for (var mi = 0; mi < mons.length; mi++) if ((mons[mi].n | 0) > mmax) mmax = mons[mi].n | 0;
    h += '<div class="vm-block"><div class="vm-head"><span>📅 월간 추이 (6개월)</span><em>월별 방문자</em></div><div class="vm-trend vm-months">';
    for (var mj = 0; mj < mons.length; mj++) {
      var mo = mons[mj] || {}; var mn = mo.n | 0; var mhp = mn ? Math.max(12, Math.round(mn / mmax * 100)) : 3;
      var mlb = String(mo.ym || '').replace(/^\d{4}-/, '').replace(/^0/, '') + '월';
      h += '<div class="vm-col' + (mj === mons.length - 1 ? ' now' : '') + '" title="' + esc(mo.ym || '') + ' · 👥 ' + mn + ' · 👣 ' + (mo.h | 0) + '">' +
        '<div class="vm-stack"><i style="height:' + mhp + '%"></i></div><b>' + mn + '</b><span>' + esc(mlb) + '</span></div>';
    }
    h += '</div></div></section>';
    return h;
  }
  /* ============================================================ v25.0 — 24-HOUR ACTIVITY HEATMAP (0~23h KST)
     Today / last 7 days hourly visitor buckets from admin_visit_hours(auth) (private.visit_hourly). */
  function visitHoursHtml() {
    var hs = Supa.ui.visitHours;
    var head = '<div class="vh-head"><h5>🕒 시간대별 활동 (0~23시)</h5>';
    if (!hs) return '<section class="adm-chart adm-vhours" id="admVisitHours">' + head + '</div><div class="auth-note">시간대 통계 불러오는 중...</div></section>';
    if (!hs.ok) return '<section class="adm-chart adm-vhours" id="admVisitHours">' + head + '</div><div class="auth-note">시간대 통계를 불러오지 못했어요' + (hs.error ? ' · ' + esc(String(hs.error)) : '') + '</div></section>';
    var mode = (Supa.ui.visitHourMode === 'week') ? 'week' : 'today';
    var arr = (mode === 'week' ? hs.week : hs.today) || [];
    var maxN = 0, tot = 0, totHits = 0, bestH = 0, bestN = 0;
    for (var i = 0; i < arr.length; i++) {
      var n = arr[i].n | 0, hh = arr[i].hits | 0;
      if (n > maxN) maxN = n;
      tot += n; totHits += hh;
      if (n > bestN) { bestN = n; bestH = i; }
    }
    var h = '<section class="adm-chart adm-vhours" id="admVisitHours">';
    h += head + '<span class="vh-toggle" role="tablist" aria-label="시간대 범위">' +
      '<button type="button" class="vt-btn' + (mode === 'today' ? ' on' : '') + '" data-vhour="today" role="tab" aria-selected="' + (mode === 'today') + '">오늘</button>' +
      '<button type="button" class="vt-btn' + (mode === 'week' ? ' on' : '') + '" data-vhour="week" role="tab" aria-selected="' + (mode === 'week') + '">최근 7일</button>' +
      '</span></div>';
    if (!tot && !totHits) {
      h += '<div class="vm-empty">' + (mode === 'today' ? '오늘은 아직 시간대 기록이 없습니다' : '최근 7일 시간대 기록이 없습니다') + ' · v25.0 이후 방문부터 자동 집계</div>';
    }
    h += '<div class="vh-grid" data-mode="' + mode + '">';
    for (var j = 0; j < 24; j++) {
      var d = arr[j] || { h: j, n: 0, hits: 0 };
      var dn = d.n | 0, dh = d.hits | 0;
      var pct = maxN ? Math.max(dn ? 12 : 3, Math.round(dn / maxN * 100)) : 3;
      var cls = 'vh-cell' + (dn ? '' : ' zero') + (dn && dn === maxN ? ' hot' : '') + (dn && j === bestH ? ' best' : '');
      h += '<div class="' + cls + '" data-h="' + j + '" title="' + j + '시 · 👥 ' + dn + '명 · 👣 ' + dh + '회">' +
        '<div class="vh-stack"><i style="height:' + pct + '%"></i></div><span>' + ((j % 3 === 0 || j === 23) ? j : '') + '</span></div>';
    }
    h += '</div>';
    h += '<div class="vh-sum" id="visitHourSum">' +
      (mode === 'today' ? ('오늘 시간대 방문 합계 <b>' + tot + '</b>명 · <b>' + totHits + '</b>회') : ('최근 7일 시간대 방문 합계 <b>' + tot + '</b>명 · <b>' + totHits + '</b>회')) +
      (bestN ? (' · 가장 활발한 시간대 <b>' + bestH + '시</b> (' + bestN + '명)') : '') + '</div>';
    h += '</section>';
    return h;
  }
  function sacVisitHtml() {
    var v = Supa.ui.visits, on = visitOnlineTxt();
    var dN = (Supa.ui.visitDays === 30) ? 30 : 7;
    var loaded = !!(v && v.ok && ((v.range | 0) === dN || (dN === 7 && !v.range)));
    var h = '<div class="adm-stats adm-visits" id="admVisits">';
    h += '<div class="adm-stats-head"><b>👣 방문자 현황</b><em>' + (v && v.ok ? ('오늘 ' + esc(String(v.day || '')) + ' · KST 기준') : '불러오는 중...') + '</em>' +
      '<span class="visit-toggle" role="tablist" aria-label="방문자 기간">' +
      '<button type="button" class="vt-btn' + (dN === 7 ? ' on' : '') + '" data-vdays="7" role="tab" aria-selected="' + (dN === 7) + '">7일</button>' +
      '<button type="button" class="vt-btn' + (dN === 30 ? ' on' : '') + '" data-vdays="30" role="tab" aria-selected="' + (dN === 30) + '">30일</button>' +
      '</span></div>';
    h += '<div class="sac-kpis visit-kpis">' +
      '<div class="sac-kpi blue visit-kpi"><span>👥 총 방문</span><b id="visitTotalVal">' + (v && v.ok ? fmt(v.total) : '-') + '</b><small>누적 방문 ' + (v && v.ok ? fmt(v.total_hits) : '-') + '회</small></div>' +
      '<div class="sac-kpi green visit-kpi"><span>📅 오늘 방문</span><b id="visitTodayVal">' + (v && v.ok ? fmt(v.today) : '-') + '</b><small>오늘 ' + (v && v.ok ? fmt(v.today_hits) : '-') + '회</small></div>' +
      '<div class="sac-kpi gold visit-kpi"><span>🟢 실시간 동접</span><b id="visitOnlineVal">' + fmt(on.n) + '</b><small id="visitOnlineSub">' + on.sub + '</small></div>' +
      '</div>';
    if (loaded) {
      h += '<section class="adm-chart adm-week visit-week"><h5>' + (dN === 30 ? '📈 최근 30일 방문자 추이' : '📈 최근 7일 방문자 추이') + '</h5>' + visitDaysHtml(v) +
        '<div class="adm-legend"><span><i class="lg vis"></i>일별 방문자</span><span>막대 위 숫자 = 그날 방문자 수</span></div></section>' +
        visitSummaryHtml(v);
    } else if (v && !v.ok) {
      h += '<div class="auth-note">방문 통계를 불러오지 못했어요' + (v.error ? ' · ' + esc(String(v.error)) : '') + '</div>';
    } else {
      h += '<div class="auth-note">방문 통계 불러오는 중...</div>';
    }
    h += visitMetaHtml();
    h += visitHoursHtml();
    h += '</div>';
    return h;
  }
  function visitTicker() {
    if (!(Supa.ui.view === 'admin' && Supa.ui.adminTab === 'stats' && Supa.isAdminSession())) return;
    var on = visitOnlineTxt();
    var el = $('visitOnlineVal'); if (el) el.textContent = fmt(on.n);
    var sub = $('visitOnlineSub'); if (sub) sub.textContent = on.sub;
  }

  function sacStatsHtml(owner, st) {
    var stt = Supa.ui.stats;
    var h = '<div class="sac-panel" data-sac-panel="stats">';
    h += sacVisitHtml();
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

    h += sacActivityHtml();

    h += '<form class="auth-form" id="supaSetForm" autocomplete="off" novalidate style="text-align:left">';
    h += '<div class="sac-presets"><span class="sac-plabel">⚡ 빠른 공지 프리셋</span>';
    for (var pi = 0; pi < NOTICE_PRESETS.length; pi++) {
      h += '<button type="button" class="sac-preset" data-preset="' + NOTICE_PRESETS[pi][0] + '">' + NOTICE_PRESETS[pi][1] + '</button>';
    }
    h += '</div>';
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

  /* ============================================================ v16.0 USER DASHBOARD */
  function dashState() { return Supa.ui.dash; }
  function p2s(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtWhen(iso) {
    if (!iso) return '';
    var t = Date.parse(iso); if (!(t === t)) return '';
    var d = new Date(t);
    return p2s(d.getMonth() + 1) + '-' + p2s(d.getDate()) + ' ' + p2s(d.getHours()) + ':' + p2s(d.getMinutes());
  }
  function mutedNow(p) { return !!(p && p.muted_until && Date.parse(p.muted_until) > Date.now()); }
  /* v18.0 — a timed ban whose ban_until has already passed (still flagged is_banned → unban recommended) */
  function banExpired(p) { return !!(p && p.is_banned && p.ban_until && Date.parse(p.ban_until) <= Date.now()); }
  function playerById(id) {
    var pl = Supa.ui.players || [];
    for (var i = 0; i < pl.length; i++) if (pl[i].id === id) return pl[i];
    return null;
  }
  function dashCounts() {
    var pl = Supa.ui.players || [];
    var c = { all: pl.length, online: 0, banned: 0, sub: 0, muted: 0, expired: 0 };
    for (var i = 0; i < pl.length; i++) {
      var p = pl[i];
      if (Mod.isOnline(p.id)) c.online++;
      if (p.is_banned) c.banned++;
      if (banExpired(p)) c.expired++;
      if (p.is_subadmin) c.sub++;
      if (mutedNow(p)) c.muted++;
    }
    return c;
  }
  function dashFiltered() {
    var D = dashState(), pl = (Supa.ui.players || []).slice();
    var q = String(D.q || '').trim().toLowerCase();
    if (q) pl = pl.filter(function (p) { return String(p.nickname || '').toLowerCase().indexOf(q) >= 0 || String(p.id || '').toLowerCase().indexOf(q) >= 0; });
    if (D.filter === 'online') pl = pl.filter(function (p) { return Mod.isOnline(p.id); });
    else if (D.filter === 'banned') pl = pl.filter(function (p) { return !!p.is_banned; });
    else if (D.filter === 'expired') pl = pl.filter(banExpired);
    else if (D.filter === 'sub') pl = pl.filter(function (p) { return !!p.is_subadmin; });
    else if (D.filter === 'muted') pl = pl.filter(mutedNow);
    var sort = D.sort || 'rp';
    function ts(p) { var t = Date.parse(p.updated_at); return t === t ? t : 0; }
    pl.sort(function (a, b) {
      if (sort === 'name') return String(a.nickname).localeCompare(String(b.nickname), 'ko');
      if (sort === 'recent') return ts(b) - ts(a) || (b.rp | 0) - (a.rp | 0);
      if (sort === 'kills') return (b.kills | 0) - (a.kills | 0) || (b.rp | 0) - (a.rp | 0);
      if (sort === 'keys') return (b.keys | 0) - (a.keys | 0) || (b.rp | 0) - (a.rp | 0);
      return (b.rp | 0) - (a.rp | 0) || ts(a) - ts(b);
    });
    return pl;
  }
  function roleBadgeHtml(p) {
    if (p.is_subadmin) return '<em class="sac-badge sub">🛡️ 부관</em>';
    if (Supa.isOwner() && p.id === Supa.playerId()) return '<em class="sac-badge owner">👑 최고</em>';
    return '<em class="sac-badge role">유저</em>';
  }
  function statusBadgesHtml(p) {
    var h = '';
    if (p.is_banned) {
      if (banExpired(p)) h += '<em class="sac-badge banexp">⏰ 만료됨(해제 권장)</em>';
      else h += '<em class="sac-badge ban">🚫 ' + (p.ban_until ? '기간' : '영구') + '</em>';
    }
    if (mutedNow(p)) h += '<em class="sac-badge mute">🔇 뮤트</em>';
    if ((p.warn_count | 0) > 0) h += '<em class="sac-badge warn">⚠️ ' + (p.warn_count | 0) + '</em>';
    return h;
  }
  function dashKpi(cls, ic, label, val, sub) {
    return '<div class="dash-kpi ' + cls + '"><span class="dk-top"><i>' + ic + '</i>' + label + '</span><b>' + val + '</b><small>' + sub + '</small></div>';
  }
  function dashRowHtml(p) {
    var on = Mod.isOnline(p.id);
    var expb = banExpired(p);
    var h = '<button type="button" class="dash-row' + (p.is_banned ? ' banned' : '') + (expb ? ' expired' : '') + (Supa.ui.dash.sel === p.id ? ' sel' : '') + '" data-pact="open" data-id="' + esc(p.id) + '">';
    h += '<span class="dash-dot' + (on ? ' on' : '') + '" data-dot="' + esc(p.id) + '" title="' + (on ? '온라인' : '오프라인') + '"></span>';
    h += '<span class="dash-rank">#' + (p.rank || '-') + '</span>';
    h += '<span class="dash-rmain"><span class="dash-rtop"><b class="dash-rname">' + esc(p.nickname) + '</b>' + roleBadgeHtml(p) +
      (p.id === Supa.playerId() ? '<em class="sac-badge me">나</em>' : '') + statusBadgesHtml(p) + '</span>';
    h += '<span class="dash-rstats"><i>RP</i> <b>' + fmt(p.rp) + '</b> · <i>승</i> ' + fmt(p.wins) + ' <i>패</i> ' + fmt(p.losses) + ' · <i>킬</i> ' + fmt(p.kills) + ' · 🔑 ' + fmt(p.keys) + ' · 💠 ' + fmt(p.pickles) + '</span></span>';
    h += '<span class="dash-chev" aria-hidden="true">›</span></button>';
    return h;
  }
  function dashListHtml() {
    var D = dashState();
    if (Supa.ui.players === null) return '<div class="auth-note">불러오는 중...</div>';
    var arr = dashFiltered();
    var h = '<div class="dash-countline"><b>' + arr.length + '</b>명 표시' + (arr.length !== (Supa.ui.players || []).length ? ' <em>/ 전체 ' + (Supa.ui.players || []).length + '명</em>' : '') + (D.q ? ' · “' + esc(D.q) + '” 검색' : '') + '</div>';
    if (!arr.length) return h + '<div class="auth-note">조건에 맞는 유저가 없습니다.</div>';
    h += '<div class="dash-list">';
    for (var i = 0; i < arr.length; i++) h += dashRowHtml(arr[i]);
    h += '</div>';
    return h;
  }
  function sacPlayersHtml(owner) {
    var D = dashState();
    var stt = Supa.ui.stats || {};
    var c = dashCounts();
    var ol = Mod.onlineList(), lobbyN = 0, roomN = 0;
    for (var i = 0; i < ol.length; i++) { if (ol[i].where === 'lobby') lobbyN++; else if (ol[i].where === 'room' || ol[i].where === 'match') roomN++; }
    var h = '<div class="sac-panel dash-panel" data-sac-panel="players">';
    h += '<div class="dash-kpis">';
    h += dashKpi('blue', '👥', '총 유저', fmt(stt.total_players != null ? stt.total_players : c.all), '최근 7일 +' + fmt(stt.new_7d || 0) + ' · 24시간 활성 ' + fmt(stt.active_24h || 0));
    h += dashKpi('green', '🟢', '현재 온라인', '<span id="dashOnlineVal">' + fmt(ol.length) + '</span>', '<span id="dashOnlineSub">로비 ' + lobbyN + ' · 대전 ' + roomN + '</span>');
    h += dashKpi('red', '🚫', '차단 중', '<span id="dashBanVal">' + fmt(c.banned) + '</span>', '영구 ' + fmt(stt.banned_perm || 0) + ' · ⏰ 만료 ' + fmt(c.expired));
    h += dashKpi('gold', '🛡️', '부관리자', '<span id="dashSubVal">' + fmt(c.sub) + '</span>', '임명은 최고관리자만');
    h += dashKpi('mute', '🔇', '뮤트 중', '<span id="dashMuteVal">' + fmt(c.muted) + '</span>', '경고 누적 ' + fmt(stt.warned || 0) + '명');
    h += '</div>';

    h += '<div class="dash-tools">';
    h += '<div class="sac-searchwrap dash-search"><span aria-hidden="true">🔍</span><input id="supaPlayerSearch" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="닉네임 / ID 검색" value="' + esc(D.q || '') + '"></div>';
    var sorts = [['rp', 'RP 높은순'], ['recent', '최근 활동순'], ['kills', '킬 많은순'], ['keys', '열쇠 많은순'], ['name', '닉네임순']];
    h += '<select id="dashSort" class="dash-sort" aria-label="정렬">';
    for (var s = 0; s < sorts.length; s++) h += '<option value="' + sorts[s][0] + '"' + ((D.sort || 'rp') === sorts[s][0] ? ' selected' : '') + '>' + sorts[s][1] + '</option>';
    h += '</select></div>';

    var chips = [['all', '전체', c.all], ['online', '온라인', c.online], ['banned', '차단됨', c.banned], ['expired', '⏰ 만료됨', c.expired], ['sub', '부관리자', c.sub], ['muted', '뮤트됨', c.muted]];
    h += '<div class="dash-chips" role="tablist">';
    for (var k = 0; k < chips.length; k++) {
      var on = (D.filter || 'all') === chips[k][0];
      h += '<button type="button" class="dash-chip' + (on ? ' on' : '') + ' f-' + chips[k][0] + '" data-dfilter="' + chips[k][0] + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' + chips[k][1] + ' <em' + (chips[k][0] === 'online' ? ' id="dashChipCount-online"' : '') + '>' + chips[k][2] + '</em></button>';
    }
    h += '</div>';

    if (D.sel) {
      var selP = playerById(D.sel);
      if (selP) h += dashDetailHtml(selP, owner);
      else { D.sel = null; h += '<div id="dashListWrap">' + dashListHtml() + '</div>'; }
    } else {
      h += '<div id="dashListWrap">' + dashListHtml() + '</div>';
    }
    h += '<button type="button" class="sac-mini wide" id="supaRefreshPlayers">🔄 플레이어 새로고침</button>';
    h += '</div>';
    return h;
  }

  function statField(key, label, cur, d) {
    var v = (d && d[key] != null && d[key] !== '') ? d[key] : (parseInt(cur, 10) || 0);
    return '<label class="dash-sf"><span>' + label + '</span><input type="number" min="0" inputmode="numeric" data-dfield="' + key + '" value="' + esc(v) + '"></label>';
  }
  function dashInputVal(d, key) { return (d && d[key] != null) ? d[key] : ''; }

  function dashDetailHtml(p, owner) {
    var D = dashState(); var pid = esc(p.id);
    var isMe = p.id === Supa.playerId();
    var d = (D.draft && D.draft.id === p.id) ? D.draft : null;
    var on = Mod.isOnline(p.id);
    var expb = banExpired(p);
    var h = '<div class="dash-detail' + (p.is_banned ? ' banned' : '') + (expb ? ' expired' : '') + '" data-pid="' + pid + '">';
    h += '<div class="dash-dh"><button type="button" class="dash-back" data-pact="back">← 목록</button>' +
      '<span class="dash-dot' + (on ? ' on' : '') + '" data-dot="' + pid + '"></span>' +
      '<b class="dash-dh-name">' + esc(p.nickname) + '</b>' + roleBadgeHtml(p) + (isMe ? '<em class="sac-badge me">나</em>' : '') + statusBadgesHtml(p) +
      '<span class="dash-dh-id">ID ' + pid + '</span></div>';
    if (p.is_banned) {
      if (expb) h += '<div class="dash-bannote exp">⏰ 기간 차단이 ' + fmtWhen(p.ban_until) + ' 에 만료되었습니다 — 아직 차단 플래그가 남아 있으니 지금 해제를 권장합니다' + (p.ban_reason ? ' · 사유: ' + esc(p.ban_reason) : '') + '</div>';
      else h += '<div class="dash-bannote">🚫 차단됨' + (p.ban_reason ? ' · 사유: ' + esc(p.ban_reason) : '') + ' · ' + (p.ban_until ? ('해제 ' + fmtWhen(p.ban_until)) : '영구 차단') + '</div>';
    }
    if (p.last_warn) h += '<div class="dash-warnnote">⚠️ 마지막 경고' + (p.last_warn_at ? ' (' + fmtWhen(p.last_warn_at) + ')' : '') + ': ' + esc(p.last_warn) + '</div>';

    h += '<div class="dash-grid">';

    /* 1) 닉네임 변경 — 최고/부관 모두 */
    h += '<section class="dash-card"><h4>🪪 닉네임 변경</h4>' +
      '<div class="dash-inrow"><input class="dash-in" data-dfield="nickname" maxlength="16" autocapitalize="off" spellcheck="false" aria-label="새 닉네임" value="' + esc(d && d.nickname != null ? d.nickname : p.nickname) + '">' +
      '<button type="button" class="dash-btn gold" data-pact="save-nick">💾 저장</button></div>' +
      '<div class="dash-meta">ID ' + pid + ' · 가입 ' + (p.created_at ? fmtWhen(p.created_at) : '미상') + ' · 최근활동 ' + (p.updated_at ? fmtWhen(p.updated_at) : '-') + '</div></section>';

    /* 2) 능력치 — 최고관리자 전용 */
    if (owner) {
      h += '<section class="dash-card"><h4>📊 능력치 조정 <em>최고관리자</em></h4>' +
        '<div class="dash-statgrid">' + statField('rp', 'RP', p.rp, d) + statField('wins', '승', p.wins, d) + statField('losses', '패', p.losses, d) + statField('kills', '킬', p.kills, d) + '</div>' +
        '<button type="button" class="dash-btn gold wide" data-pact="save-stats">💾 전적 저장 (RP · 승 · 패 · 킬)</button>' +
        '<div class="dash-currow"><span class="dash-cur key">🔑 <b>' + fmt(p.keys) + '</b></span><span class="dash-cur riva">💠 <b>' + fmt(p.pickles) + '</b></span></div>' +
        '<div class="dash-btnrow dash-btnrow3">' +
        '<button type="button" class="dash-btn keybtn" data-pact="adj" data-kind="keys" data-d="10" data-id="' + pid + '">🔑 +10</button>' +
        '<button type="button" class="dash-btn keybtn" data-pact="adj" data-kind="keys" data-d="50" data-id="' + pid + '">🔑 +50</button>' +
        '<button type="button" class="dash-btn keybtn" data-pact="adj" data-kind="keys" data-d="-10" data-id="' + pid + '">🔑 -10</button>' +
        '<button type="button" class="dash-btn rivabtn" data-pact="adj" data-kind="riva" data-d="100" data-id="' + pid + '">💠 +100</button>' +
        '<button type="button" class="dash-btn rivabtn" data-pact="adj" data-kind="riva" data-d="500" data-id="' + pid + '">💠 +500</button>' +
        '<button type="button" class="dash-btn rivabtn" data-pact="adj" data-kind="riva" data-d="-100" data-id="' + pid + '">💠 -100</button></div>' +
        '<div class="dash-inrow"><label class="dash-lbl">🔑 직접 설정</label><input class="dash-in sm" type="number" min="0" inputmode="numeric" data-dfield="setkeys" placeholder="열쇠 수" value="' + esc(dashInputVal(d, 'setkeys')) + '"><button type="button" class="dash-btn" data-pact="set-keys">적용</button></div>' +
        '<div class="dash-inrow"><label class="dash-lbl">💠 직접 설정</label><input class="dash-in sm" type="number" min="0" inputmode="numeric" data-dfield="setriva" placeholder="리바 수" value="' + esc(dashInputVal(d, 'setriva')) + '"><button type="button" class="dash-btn" data-pact="set-riva">적용</button></div>' +
        '</section>';
    }

    /* 3) 제재 · 운영 — 최고/부관 모두 */
    h += '<section class="dash-card"><h4>⚔️ 제재 · 운영</h4>';
    h += '<div class="dash-sub">⚠️ 경고 발송 <em>누적 ' + (p.warn_count | 0) + '회</em></div>' +
      '<div class="dash-inrow"><input class="dash-in" data-dfield="warn" maxlength="120" placeholder="경고 문구 (예: 욕설 금지)" value="' + esc(dashInputVal(d, 'warn')) + '">' +
      '<button type="button" class="dash-btn warnbtn" data-pact="warn">⚠️ 발송</button></div>';
    var mtxt = mutedNow(p) ? ('뮤트 중 · ' + Mod.leftText(Date.parse(p.muted_until) - Date.now()) + ' 남음') : '뮤트 아님';
    h += '<div class="dash-sub">🔇 채팅 뮤트 <em>' + mtxt + '</em></div>' +
      '<div class="dash-inrow"><input class="dash-in" data-dfield="muteReason" maxlength="100" placeholder="뮤트 사유 (선택)" value="' + esc(dashInputVal(d, 'muteReason')) + '"></div>' +
      '<div class="dash-btnrow dash-btnrow4">' +
      '<button type="button" class="dash-btn" data-pact="mute" data-min="10">10분</button>' +
      '<button type="button" class="dash-btn" data-pact="mute" data-min="60">1시간</button>' +
      '<button type="button" class="dash-btn" data-pact="mute" data-min="1440">24시간</button>' +
      '<button type="button" class="dash-btn green" data-pact="mute" data-min="0">🔊 해제</button></div>';
    h += '<div class="dash-sub">👢 강제 킥 <em>대전방 · 매치 즉시 퇴장</em></div>' +
      '<div class="dash-inrow"><input class="dash-in" data-dfield="kickReason" maxlength="100" placeholder="킥 사유 (선택)" value="' + esc(dashInputVal(d, 'kickReason')) + '">' +
      '<button type="button" class="dash-btn danger" data-pact="kick">👢 강제 퇴장</button></div>';
    if (p.is_banned) {
      if (expb) {
        h += '<div class="dash-sub">⏰ 차단 만료됨 <em>원클릭 해제</em></div>' +
          '<button type="button" class="dash-btn green wide dash-unbannow" data-pact="unbannow">⏰ 만료됨 → ✅ 지금 해제</button>' +
          '<div class="dash-btnrow"><button type="button" class="dash-btn" data-pact="ban" data-banned="0">✅ 차단 해제 (확인 팝업)</button></div>';
      } else {
        h += '<div class="dash-sub">🚫 차단 <em>현재 차단 중</em></div><button type="button" class="dash-btn green wide" data-pact="ban" data-banned="0">✅ 차단 해제</button>';
      }
    } else {
      h += '<div class="dash-sub">🚫 차단 <em>기간 또는 영구 · 사유 기록</em></div>' +
        '<div class="dash-inrow"><input class="dash-in" data-dfield="banReason" maxlength="160" placeholder="차단 사유 (선택)" value="' + esc(dashInputVal(d, 'banReason')) + '"></div>' +
        '<div class="dash-btnrow dash-btnrow4">' +
        '<button type="button" class="dash-btn danger" data-pact="ban" data-banned="1" data-days="1">1일</button>' +
        '<button type="button" class="dash-btn danger" data-pact="ban" data-banned="1" data-days="7">7일</button>' +
        '<button type="button" class="dash-btn danger" data-pact="ban" data-banned="1" data-days="30">30일</button>' +
        '<button type="button" class="dash-btn danger hard" data-pact="ban" data-banned="1" data-days="0">영구</button></div>';
    }
    h += '</section>';

    /* 4) 관리자 도구 — 최고관리자 전용 */
    if (owner) {
      h += '<section class="dash-card"><h4>👑 관리자 도구 <em>최고관리자 전용</em></h4>' +
        '<div class="dash-btnrow">' +
        '<button type="button" class="dash-btn subbtn' + (p.is_subadmin ? ' on' : '') + '" data-pact="sub">' + (p.is_subadmin ? '🛡️ 부관 해제' : '🛡️ 부관 임명') + '</button>' +
        '<button type="button" class="dash-btn unlockall" data-pact="unlockall">🔓 전체 무기 해금</button></div>' +
        '<div class="dash-sub">🎁 친구 선물 <em>확인 후 즉시 지급</em></div>' +
        '<div class="dash-btnrow">' +
        '<button type="button" class="dash-btn gift" data-pact="gift" data-kind="keys" data-d="50">🔑 +50 선물</button>' +
        '<button type="button" class="dash-btn gift" data-pact="gift" data-kind="riva" data-d="500">💠 +500 선물</button></div>' +
        '<div class="dash-sub">⚠️ 되돌릴 수 없는 작업 <em>확인 팝업 필수</em></div>' +
        '<div class="dash-btnrow">' +
        '<button type="button" class="dash-btn" data-pact="reset">↺ 기록 초기화</button>' +
        '<button type="button" class="dash-btn" data-pact="sync">🔄 즉시 동기화</button>' +
        '<button type="button" class="dash-btn danger" data-pact="delete">🗑️ 유저 삭제</button></div>' +
        '</section>';
    } else {
      h += '<section class="dash-card dash-locked"><h4>👑 관리자 도구 <em>최고관리자 전용</em></h4>' +
        '<div class="dash-meta">RP · 승 · 패 · 킬 · 🔑 · 💠 조정, 전체 무기 해금, 선물, 기록 초기화, 유저 삭제, 부관리자 임명은 최고관리자만 할 수 있습니다.</div></section>';
    }
    h += '</div>';

    var cf = (D.confirm && D.confirm.id === p.id) ? D.confirm : null;
    if (cf) h += dashConfirmHtml(p, cf);
    h += '</div>';
    return h;
  }

  function dashConfirmHtml(p, cf) {
    var txt = '', yes = '확인', cls = 'danger';
    if (cf.kind === 'reset') { txt = '<b>' + esc(p.nickname) + '</b>의 RP · 승 · 패 · 킬을 모두 0으로 초기화할까요? 되돌릴 수 없습니다.'; yes = '↺ 초기화'; }
    else if (cf.kind === 'delete') { txt = '<b>' + esc(p.nickname) + '</b>를 영구 삭제할까요? 기록이 완전히 사라지며 되돌릴 수 없습니다.'; yes = '🗑️ 삭제'; }
    else if (cf.kind === 'ban') { txt = '<b>' + esc(p.nickname) + '</b>을(를) ' + (cf.days > 0 ? cf.days + '일' : '영구') + ' 차단할까요?' + (cf.reason ? ' · 사유: ' + esc(cf.reason) : ''); yes = '🚫 차단'; }
    else if (cf.kind === 'unban') { txt = '<b>' + esc(p.nickname) + '</b>의 차단을 해제할까요?'; yes = '✅ 해제'; cls = 'green'; }
    else if (cf.kind === 'kick') { txt = '<b>' + esc(p.nickname) + '</b>을(를) 지금 강제 퇴장시킬까요?' + (cf.reason ? ' · 사유: ' + esc(cf.reason) : ''); yes = '👢 퇴장'; }
    else if (cf.kind === 'gift') { txt = '<b>' + esc(p.nickname) + '</b>에게 ' + (cf.kind2 === 'keys' ? '🔑 열쇠 +' + cf.d : '💠 리바 +' + cf.d) + '을(를) 선물할까요?'; yes = '🎁 선물'; cls = 'gold'; }
    else if (cf.kind === 'sub') { var onS = !!p.is_subadmin; txt = onS ? '<b>' + esc(p.nickname) + '</b>의 부관리자 권한을 해제할까요?' : '<b>' + esc(p.nickname) + '</b>을(를) 🛡️ 부관리자로 임명할까요?'; yes = onS ? '🛡️ 해제' : '🛡️ 임명'; }
    else if (cf.kind === 'unlockall') { txt = '<b>' + esc(p.nickname) + '</b>에게 전체 무기 해금용 🔑 열쇠 <b>' + fmt(cf.keys || 0) + '</b>개를 지급할까요?'; yes = '🔓 지급'; }
    else { txt = '진행할까요?'; }
    return '<div class="dash-confirm" role="alertdialog" aria-live="assertive"><div class="dash-cf-tx">' + txt + '</div>' +
      '<div class="dash-btnrow"><button type="button" class="dash-btn ' + cls + '" data-pact="cf-yes">' + yes + '</button>' +
      '<button type="button" class="dash-btn" data-pact="cf-no">취소</button></div></div>';
  }

  /* live online dots / KPI ticker (no full re-render — safe while typing) */
  function dashTicker() {
    if (!(Supa.ui.view === 'admin' && Supa.ui.adminTab === 'players' && Supa.isAdminSession())) return;
    var c = dashCounts();
    var ol = Mod.onlineList(), lb = 0, rm = 0;
    for (var i = 0; i < ol.length; i++) { if (ol[i].where === 'lobby') lb++; else if (ol[i].where === 'room' || ol[i].where === 'match') rm++; }
    var el = $('dashOnlineVal'); if (el) el.textContent = fmt(ol.length);
    var sub = $('dashOnlineSub'); if (sub) sub.textContent = '로비 ' + lb + ' · 대전 ' + rm;
    var chip = $('dashChipCount-online'); if (chip) chip.textContent = c.online;
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-dot]'), function (dt) {
      var on = Mod.isOnline(dt.getAttribute('data-dot'));
      dt.classList.toggle('on', on);
      if (dt.classList.contains('dash-dot')) dt.setAttribute('title', on ? '온라인' : '오프라인');
    });
  }
  function dashPaintList() {
    var el = $('dashListWrap'); if (!el) return;
    el.innerHTML = dashListHtml();
    bindPacts(el);
    dashTicker();
  }
  function bindPacts(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('#authCard [data-pact]'), function (b) {
      if (b._pb) return; b._pb = 1;
      b.addEventListener('click', function () { onPlayerAction(b); });
    });
  }

  /* ============================================================ v16.0 ADMIN AUDIT LOG */
  var AUDIT_META = {
    ban: ['🚫', '차단', 'mod'], unban: ['✅', '차단 해제', 'mod'], mute: ['🔇', '뮤트', 'mod'], unmute: ['🔊', '뮤트 해제', 'mod'],
    warn: ['⚠️', '경고', 'mod'], kick: ['👢', '강제 퇴장', 'mod'],
    adjust: ['🔑', '열쇠·리바 지급', 'grant'], gift: ['🎁', '선물', 'grant'], unlockall: ['🔓', '전체 무기 해금', 'grant'],
    sub: ['🛡️', '부관 임명', 'role'], unsub: ['🛡️', '부관 해제', 'role'],
    update: ['📊', '능력치 수정', 'edit'], nick: ['🪪', '닉네임 변경', 'edit'], reset: ['↺', '기록 초기화', 'edit'],
    delete: ['🗑️', '유저 삭제', 'danger'], notice: ['📢', '공지 변경', 'notice'], settings: ['⚙️', '설정 변경', 'notice']
  };
  var AUDIT_GROUPS = [['all', '전체'], ['mod', '제재'], ['grant', '지급'], ['role', '역할'], ['edit', '수정'], ['danger', '삭제'], ['notice', '공지']];
  function auditMeta(a) { return AUDIT_META[a] || ['•', a || '기록', 'edit']; }
  function readLocalAudit() {
    try { var arr = JSON.parse(storeGet('ra_admin_audit_v1') || '[]'); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
  }
  function localAudit(id, action, detail, p) {
    try {
      var arr = readLocalAudit();
      arr.unshift({ id: 'L' + Date.now(), at: new Date().toISOString(), actor_role: Supa.adminRole() || '', actor_label: (Supa.adminSession && Supa.adminSession.label) || '', target_id: id || null, target_nick: (p && p.nickname) || '', action: action, detail: detail || '' });
      storeSet('ra_admin_audit_v1', JSON.stringify(arr.slice(0, 150)));
    } catch (e) {}
  }
  function loadAudit() {
    if (!Supa.isAdminSession()) return;
    Supa.adminAuditList(null, null).then(function (r) {
      if (r && r.ok) { Supa.ui.audit = r.entries || []; Supa.ui.auditErr = false; }
      else if (!sessionLost(r)) { Supa.ui.audit = readLocalAudit(); Supa.ui.auditErr = true; }
      if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'audit') Supa.rerender();
    });
  }
  function auditFiltered() {
    var list = Supa.ui.audit || [];
    var g = Supa.ui.auditFilter || 'all';
    var q = String(Supa.ui.auditQuery || '').trim().toLowerCase();
    return list.filter(function (e) {
      var m = auditMeta(e.action);
      if (g !== 'all' && m[2] !== g) return false;
      if (q) {
        var hay = (String(e.target_nick || '') + ' ' + String(e.actor_label || '') + ' ' + String(e.detail || '') + ' ' + String(e.action || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }
  function auditListHtml() {
    var list = Supa.ui.audit;
    if (list === null) return '<div class="auth-note">불러오는 중...</div>';
    var h = Supa.ui.auditErr ? '<div class="sac-note">⚠️ 서버 감사 로그를 불러오지 못해 이 기기에 임시 저장된 기록을 보여줍니다.</div>' : '';
    var arr = auditFiltered();
    h += '<div class="dash-countline"><b>' + arr.length + '</b>건' + (arr.length !== (list || []).length ? ' <em>/ 전체 ' + (list || []).length + '건</em>' : '') + '</div>';
    if (!arr.length) return h + '<div class="auth-note">' + ((list || []).length ? '조건에 맞는 기록이 없습니다.' : '아직 기록이 없습니다.') + '</div>';
    h += '<div class="dash-loglist">';
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i], m = auditMeta(e.action);
      var owner = e.actor_role === 'owner';
      h += '<div class="dash-log l-' + m[2] + '">' +
        '<span class="dl-time">' + fmtWhen(e.at) + '</span>' +
        '<em class="sac-badge ' + (owner ? 'owner' : 'sub') + '">' + (owner ? '👑 최고' : '🛡️ 부관') + '</em>' +
        '<span class="dl-who">' + esc(e.actor_label || (owner ? '최고관리자' : '부관리자')) + '</span>' +
        '<span class="dl-what"><b>' + m[0] + ' ' + m[1] + '</b>' + (e.target_nick ? ' → <b>' + esc(e.target_nick) + '</b>' : '') + (e.detail ? ' · ' + esc(e.detail) : '') + '</span>' +
        '</div>';
    }
    h += '</div>';
    return h;
  }
  function auditPaint() { var el = $('auditListWrap'); if (el) el.innerHTML = auditListHtml(); }
  function sacAuditHtml() {
    var h = '<div class="sac-panel" data-sac-panel="audit">';
    h += '<div class="dash-tools"><div class="sac-searchwrap dash-search"><span aria-hidden="true">🔍</span><input id="dashAuditSearch" type="search" autocomplete="off" placeholder="관리자 · 대상 · 내용 검색" value="' + esc(Supa.ui.auditQuery || '') + '"></div>' +
      '<button type="button" class="dash-btn" id="dashAuditRefresh">🔄</button></div>';
    h += '<div class="dash-chips dash-chips-sm" role="tablist">';
    for (var g = 0; g < AUDIT_GROUPS.length; g++) {
      var on = (Supa.ui.auditFilter || 'all') === AUDIT_GROUPS[g][0];
      h += '<button type="button" class="dash-chip' + (on ? ' on' : '') + '" data-afilter="' + AUDIT_GROUPS[g][0] + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' + AUDIT_GROUPS[g][1] + '</button>';
    }
    h += '</div>';
    h += '<div id="auditListWrap">' + auditListHtml() + '</div>';
    h += '</div>';
    return h;
  }

  /* live online changes → refresh dashboard dots / online filter list */
  try {
    Mod.onChange(function () {
      if (!Supa.isAdminSession()) return;
      if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'stats') { visitTicker(); return; }
      if (!(Supa.ui.view === 'admin' && Supa.ui.adminTab === 'players')) return;
      if ((Supa.ui.dash.filter || 'all') === 'online') dashPaintList(); else dashTicker();
    });
  } catch (eModOn) {}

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

  var dashTickerT = 0;
  function startDashTicker() {
    stopDashTicker();
    if (!(Supa.ui.view === 'admin' && Supa.isAdminSession())) return;
    dashTickerT = setInterval(function () { try { dashTicker(); } catch (e) {} }, 2000);
  }
  function stopDashTicker() { if (dashTickerT) { clearInterval(dashTickerT); dashTickerT = 0; } }

  Supa.renderModal = function (card) {
    if (!card) return;
    var isAdminView = Supa.ui.view === 'admin';
    try { card.classList.toggle('admin-wide', !!(isAdminView && Supa.isAdminSession())); } catch (eCw) {}
    var head = '<div class="ra-modal-head"><div><div class="rm-kicker">RIVALS ARENA · ONLINE' + (isAdminView ? ' · ADMIN' : '') + '</div><h2>' + viewTitle() + '</h2></div>' +
      '<button type="button" class="ra-x" id="supaClose" aria-label="닫기">✕</button></div>';
    var bar = '<div class="auth-netbar ok" id="authNetBar" data-state="ok" role="status" aria-live="polite">' +
      '<b>🟢 Supabase 온라인 서버 연결됨</b><span>전 세계 랭킹 · 자동 동기화</span></div>';
    var body;
    if (!isAdminView) body = playerViewHtml();
    else body = Supa.isAdminSession() ? adminConsoleHtml() : adminLoginHtml();
    card.innerHTML = head + bar + body;
    bindModal();
    startDashTicker();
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
    Supa.adminStats().then(function (r) {
      if (r && r.ok) {
        Supa.ui.stats = r.stats;
        if (Supa.ui.view === 'admin' && (Supa.ui.adminTab === 'stats' || Supa.ui.adminTab === 'players')) Supa.rerender();
      } else sessionLost(r);
    });
    Supa.adminListPlayers('').then(function (r) {
      if (r && r.ok) {
        Supa.ui.players = r.players || [];
        if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'players') Supa.rerender();
      } else sessionLost(r);
    });
    if (Supa.isOwner()) {
      Supa.loadVisitStats(Supa.ui.visitDays || 7).then(function () {
        if (Supa.ui.view === 'admin' && (Supa.ui.adminTab === 'stats' || Supa.ui.adminTab === 'players')) Supa.rerender();
      });
    } else {
      Supa.ui.visits = { ok: false, error: '방문 통계는 최고관리자 전용입니다' };
    }
    if (Supa.ui.adminTab === 'audit' || Supa.ui.audit === null) loadAudit();
  }
  Supa.loadAdminData = loadAdminData;

  function reloadPlayers() {
    if (!Supa.isAdminSession()) return;
    Supa.adminListPlayers('').then(function (r) {
      if (r && r.ok) {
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
      } else if (!sessionLost(r)) toast((r && r.error) || '플레이어 목록을 불러오지 못했습니다');
    });
  }

  function patchPlayerRow(id, r) {
    var pl = Supa.ui.players; if (!pl) return;
    for (var i = 0; i < pl.length; i++) {
      if (pl[i].id !== id) continue;
      var f = ['nickname', 'rp', 'wins', 'losses', 'kills', 'keys', 'pickles', 'is_banned', 'is_subadmin',
        'warn_count', 'last_warn', 'last_warn_at', 'muted_until', 'ban_reason', 'ban_until', 'kick_seq', 'created_at', 'last_seen', 'updated_at'];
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
        Supa.ui.adminTab = 'stats'; Supa.ui.players = null; Supa.ui.stats = null; Supa.ui.visits = null; Supa.ui.visitDays = 7; Supa.ui.visitsCache = {}; Supa.ui.visitMeta = null; Supa.ui.visitHours = null; Supa.ui.visitHourMode = 'today';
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
        Supa.ui.adminTab = 'stats'; Supa.ui.players = null; Supa.ui.stats = null; Supa.ui.visits = null; Supa.ui.visitDays = 7; Supa.ui.visitsCache = {}; Supa.ui.visitMeta = null; Supa.ui.visitHours = null; Supa.ui.visitHourMode = 'today';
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
      Supa.ui.audit = null; Supa.ui.auditFilter = 'all'; Supa.ui.auditQuery = '';
      Supa.ui.visits = null; Supa.ui.visitsCache = {}; Supa.ui.visitMeta = null; Supa.ui.visitHours = null; Supa.ui.visitHourMode = 'today'; Supa.ui.visitDays = 7;
      Supa.ui.dash.sel = null; Supa.ui.dash.confirm = null; Supa.ui.dash.draft = null; Supa.ui.dash.q = ''; Supa.ui.dash.filter = 'all';
      Supa.ui.msg = ''; Supa.ui.msgCls = '';
      Supa.rerender();
      sfx('ui');
      if (had) toast('관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다');
    });
  }

  /* --------------------------------------------------------- v16.0 admin actions */
  function draftVal(key) {
    var el = document.querySelector('#authCard [data-dfield="' + key + '"]');
    if (el) return String(el.value == null ? '' : el.value);
    var D = dashState();
    return (D.draft && D.draft[key] != null) ? String(D.draft[key]) : '';
  }

  function onPlayerAction(btn) {
    var act = btn.getAttribute('data-pact');
    var D = dashState();
    if (!Supa.isAdminSession()) return;

    if (act === 'open') {
      var oid = btn.getAttribute('data-id');
      if (!oid) return;
      sfx('ui'); D.sel = oid; D.confirm = null; D.draft = null;
      Supa.rerender();
      return;
    }
    if (act === 'back') { sfx('ui'); D.sel = null; D.confirm = null; D.draft = null; Supa.rerender(); return; }
    if (act === 'cf-no') { sfx('ui'); D.confirm = null; Supa.rerender(); return; }

    var id = D.sel || btn.getAttribute('data-id');
    if (!id) return;
    var p = playerById(id);
    if (!p) { D.sel = null; Supa.rerender(); return; }

    function fail(r, fallback) { toast((r && r.error) || fallback); sfx('deny'); Supa.rerender(); }
    function selfSync() { if (id === Supa.playerId()) { try { Supa.syncFromSave(RA.G && RA.G.save, { silent: true }); } catch (e) {} } }
    function emit(o) { try { if (RA.Mod && RA.Mod.emit) RA.Mod.emit(o); } catch (e) {} }
    function audit(id2, action, detail) {
      var pp = playerById(id2);
      try {
        Supa.adminLog(id2, action, detail).then(function (r) {
          if (r && r.ok) { if (Supa.ui.adminTab === 'audit') loadAudit(); }
          else localAudit(id2, action, detail, pp);
        });
      } catch (e) { localAudit(id2, action, detail, pp); }
    }
    function okPatch(r, extra) {
      patchPlayerRow(id, r || {});
      if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) { p[k] = extra[k]; if (Supa.ui.players) for (var i = 0; i < Supa.ui.players.length; i++) if (Supa.ui.players[i].id === id) Supa.ui.players[i][k] = extra[k]; }
    }
    function busyOn() { Supa.ui.busy = true; btn.disabled = true; }
    function busyOff() { Supa.ui.busy = false; }

    /* ---------- 닉네임 변경 (최고/부관) ---------- */
    if (act === 'save-nick') {
      var nick = draftVal('nickname').trim();
      if (!nick) { toast('닉네임을 1~16자로 입력해 주세요'); sfx('deny'); return; }
      if (nick === p.nickname) { toast('닉네임이 그대로입니다'); return; }
      if (Supa.ui.busy) return;
      busyOn();
      Supa.adminUpdatePlayer(id, { nickname: nick }).then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r);
          D.draft = null;
          toast('🪪 닉네임 변경 · ' + p.nickname + ' (ID ' + String(id).slice(0, 8) + '…)');
          sfx('buy'); audit(id, 'nick', '닉네임 → ' + r.nickname); selfSync(); emit({ op: 'sync', to: id });
        } else fail(r, '닉네임 변경에 실패했습니다');
      });
      return;
    }

    /* ---------- 능력치 저장 (최고관리자) ---------- */
    if (act === 'save-stats') {
      if (!Supa.isOwner()) { toast('최고관리자만 능력치를 수정할 수 있습니다'); sfx('deny'); return; }
      if (Supa.ui.busy) return;
      function num(k, cur) { var n = parseInt(draftVal(k), 10); if (!(n === n) || n < 0) n = parseInt(cur, 10) || 0; return Math.min(n, 9999999); }
      var payload = { rp: num('rp', p.rp), wins: num('wins', p.wins), losses: num('losses', p.losses), kills: num('kills', p.kills) };
      var diffs = [];
      if (payload.rp !== (p.rp | 0)) diffs.push('RP ' + fmt(p.rp) + '→' + fmt(payload.rp));
      if (payload.wins !== (p.wins | 0)) diffs.push('승 ' + fmt(p.wins) + '→' + fmt(payload.wins));
      if (payload.losses !== (p.losses | 0)) diffs.push('패 ' + fmt(p.losses) + '→' + fmt(payload.losses));
      if (payload.kills !== (p.kills | 0)) diffs.push('킬 ' + fmt(p.kills) + '→' + fmt(payload.kills));
      if (!diffs.length) { toast('변경된 수치가 없습니다'); return; }
      busyOn();
      Supa.adminUpdatePlayer(id, payload).then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r); D.draft = null;
          toast('📊 저장 완료 · ' + r.nickname + ' (' + diffs.join(' · ') + ')');
          sfx('buy'); audit(id, 'update', diffs.join(' · ')); selfSync(); emit({ op: 'sync', to: id });
        } else fail(r, '저장에 실패했습니다');
      });
      return;
    }

    /* ---------- 열쇠/리바 증감 (최고관리자) ---------- */
    if (act === 'adj') {
      if (!Supa.isOwner()) { toast('최고관리자만 지급/차감할 수 있습니다'); sfx('deny'); return; }
      var kind = btn.getAttribute('data-kind');
      var dd = parseInt(btn.getAttribute('data-d'), 10) || 0;
      var dk = kind === 'keys' ? dd : 0, dp = kind === 'riva' ? dd : 0;
      busyOn();
      Supa.adminAdjust(id, dk, dp).then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r);
          var txt = (dk ? '🔑 ' + (dk > 0 ? '+' : '') + dk : '💠 ' + (dp > 0 ? '+' : '') + dp) + ' · ' + (r.nickname || '');
          toast(txt + ' (🔑 ' + fmt(r.keys) + ' · 💠 ' + fmt(r.pickles) + ')');
          sfx('buy'); audit(id, 'adjust', (dk ? '🔑 ' + (dk > 0 ? '+' : '') + dk : '💠 ' + (dp > 0 ? '+' : '') + dp) + ' → 🔑 ' + fmt(r.keys) + ' · 💠 ' + fmt(r.pickles));
          selfSync(); emit({ op: 'sync', to: id }); Supa.rerender();
        } else fail(r, '지급/차감에 실패했습니다');
      });
      return;
    }
    if (act === 'set-keys' || act === 'set-riva') {
      if (!Supa.isOwner()) { toast('최고관리자만 설정할 수 있습니다'); sfx('deny'); return; }
      var isKeys = act === 'set-keys';
      var raw = draftVal(isKeys ? 'setkeys' : 'setriva').trim();
      var want = parseInt(raw, 10);
      if (raw === '' || !(want === want) || want < 0) { toast(isKeys ? '🔑 열쇠 수를 0 이상으로 입력해 주세요' : '💠 리바 수를 0 이상으로 입력해 주세요'); sfx('deny'); return; }
      want = Math.min(want, 9999999);
      var cur = isKeys ? (p.keys | 0) : (p.pickles | 0);
      var delta = want - cur;
      if (!delta) { toast('이미 ' + fmt(want) + ' 입니다'); return; }
      busyOn();
      Supa.adminAdjust(id, isKeys ? delta : 0, isKeys ? 0 : delta).then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r);
          if (D.draft) { delete D.draft[isKeys ? 'setkeys' : 'setriva']; if (!Object.keys(D.draft).length) D.draft = null; }
          toast((isKeys ? '🔑 ' : '💠 ') + fmt(cur) + ' → ' + fmt(want) + ' · ' + (r.nickname || ''));
          sfx('buy'); audit(id, 'adjust', (isKeys ? '🔑 직접 설정 ' : '💠 직접 설정 ') + fmt(cur) + ' → ' + fmt(want));
          selfSync(); emit({ op: 'sync', to: id }); Supa.rerender();
        } else fail(r, '설정에 실패했습니다');
      });
      return;
    }

    /* ---------- 경고 (최고/부관) ---------- */
    if (act === 'warn') {
      var wmsg = draftVal('warn').trim();
      if (!wmsg) { toast('경고 문구를 입력해 주세요'); sfx('deny'); return; }
      busyOn();
      Supa.adminWarn(id, wmsg).then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r);
          if (D.draft) { delete D.draft.warn; if (!Object.keys(D.draft).length) D.draft = null; }
          toast('⚠️ 경고 발송 · ' + (r.nickname || '') + ' (' + (r.warn_count | 0) + '회 누적)');
          sfx('deny'); emit({ op: 'warn', to: id, msg: wmsg });
          if (Supa.ui.adminTab === 'audit') loadAudit();
          Supa.rerender();
        } else fail(r, '경고 발송에 실패했습니다');
      });
      return;
    }

    /* ---------- 채팅 뮤트 (최고/부관) ---------- */
    if (act === 'mute') {
      var mins = parseInt(btn.getAttribute('data-min'), 10) || 0;
      var mreason = draftVal('muteReason').trim();
      busyOn();
      Supa.adminMute(id, mins, mins > 0 ? mreason : '').then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r, { muted_until: r.muted_until });
          if (D.draft) { delete D.draft.muteReason; if (!Object.keys(D.draft).length) D.draft = null; }
          if (mins > 0) {
            toast('🔇 채팅 뮤트 ' + (mins >= 1440 ? (mins / 1440) + '시간' : (mins >= 60 ? (mins / 60) + '시간' : mins + '분')) + ' · ' + (r.nickname || ''));
            emit({ op: 'mute', to: id, minutes: mins, until: r.muted_until, reason: mreason });
          } else {
            toast('🔊 채팅 뮤트 해제 · ' + (r.nickname || ''));
            emit({ op: 'unmute', to: id });
          }
          sfx('ui');
          if (Supa.ui.adminTab === 'audit') loadAudit();
          Supa.rerender();
        } else fail(r, '뮤트 처리에 실패했습니다');
      });
      return;
    }

    /* ---------- 강제 킥 (최고/부관) ---------- */
    if (act === 'kick') { D.confirm = { id: id, kind: 'kick', reason: draftVal('kickReason').trim() }; sfx('ui'); Supa.rerender(); return; }

    /* ---------- v18.0 차단 만료 원클릭 해제 (최고/부관) ---------- */
    if (act === 'unbannow') {
      if (Supa.ui.busy) return;
      busyOn();
      Supa.adminBan(id, false).then(function (r) {
        busyOff();
        if (r && r.ok) {
          okPatch(r, { is_banned: false, ban_reason: null, ban_until: null });
          toast('✅ 차단 해제 (만료됨) · ' + (r.nickname || ''));
          sfx('buy'); emit({ op: 'sync', to: id });
          if (Supa.ui.adminTab === 'audit') loadAudit();
        } else toast((r && r.error) || '차단 해제에 실패했습니다');
        Supa.rerender();
      });
      return;
    }

    /* ---------- 차단 / 해제 (최고/부관) ---------- */
    if (act === 'ban') {
      var wantBan = btn.getAttribute('data-banned') !== '0';
      if (wantBan) {
        D.confirm = { id: id, kind: 'ban', days: parseInt(btn.getAttribute('data-days'), 10) || 0, reason: draftVal('banReason').trim() };
      } else {
        D.confirm = { id: id, kind: 'unban' };
      }
      sfx('ui'); Supa.rerender(); return;
    }

    /* ---------- 최고관리자 전용 도구 ---------- */
    if (act === 'sub') {
      if (!Supa.isOwner()) { toast('최고관리자만 부관리자를 임명/해제할 수 있습니다'); sfx('deny'); return; }
      D.confirm = { id: id, kind: 'sub' }; sfx('ui'); Supa.rerender(); return;
    }
    if (act === 'unlockall') {
      if (!Supa.isOwner()) { toast('최고관리자만 전체 무기를 해금해 줄 수 있습니다'); sfx('deny'); return; }
      if (id === Supa.playerId()) {
        var nu = 0;
        try { nu = (RA.Core && RA.Core.unlockAllWeapons) ? RA.Core.unlockAllWeapons() : 0; } catch (eU) { nu = 0; }
        try { if (RA.Core && RA.Core.restoreOwnerLoadout) RA.Core.restoreOwnerLoadout(); } catch (eU2) {}
        sfx('unlock');
        toast(nu > 0 ? '🔓 내 전체 무기 ' + nu + '종 해금 완료! (일반 48 + 👑 OP 9 = 57종)' : '🔓 모든 무기가 이미 해금되어 있습니다 (일반 48 + 👑 OP 9 = 57종)');
        audit(id, 'unlockall', '내 전체 무기 해금');
        Supa.rerender();
        return;
      }
      var totalKeys = 0;
      (RA.WEAPON_ORDER || []).forEach(function (wid) {
        var w = RA.WEAPONS[wid]; if (!w) return;
        if ((RA.STARTER_WEAPONS || []).indexOf(wid) >= 0) return;
        if ((w.keyCost || 0) > 0) totalKeys += (RA.Core && RA.Core.priceOf) ? RA.Core.priceOf(w.keyCost) : w.keyCost;
      });
      if (totalKeys <= 0) { toast('지급할 열쇠가 없습니다'); return; }
      D.confirm = { id: id, kind: 'unlockall', keys: totalKeys }; sfx('ui'); Supa.rerender(); return;
    }
    if (act === 'gift') {
      if (!Supa.isOwner()) { toast('최고관리자만 선물할 수 있습니다'); sfx('deny'); return; }
      D.confirm = { id: id, kind: 'gift', kind2: btn.getAttribute('data-kind'), d: parseInt(btn.getAttribute('data-d'), 10) || 0 }; sfx('ui'); Supa.rerender(); return;
    }
    if (act === 'reset') {
      if (!Supa.isOwner()) { toast('최고관리자만 기록을 초기화할 수 있습니다'); sfx('deny'); return; }
      D.confirm = { id: id, kind: 'reset' }; sfx('ui'); Supa.rerender(); return;
    }
    if (act === 'delete') {
      if (!Supa.isOwner()) { toast('최고관리자만 유저를 삭제할 수 있습니다'); sfx('deny'); return; }
      D.confirm = { id: id, kind: 'delete' }; sfx('ui'); Supa.rerender(); return;
    }
    if (act === 'sync') {
      emit({ op: 'sync', to: id });
      if (id === Supa.playerId()) selfSync();
      toast('🔄 ' + (p.nickname || '') + '에게 즉시 동기화 요청을 보냈습니다');
      sfx('ui');
      return;
    }

    /* ---------- 확인 팝업 승인 ---------- */
    if (act === 'cf-yes') {
      var cf = D.confirm;
      if (!cf || cf.id !== id) { D.confirm = null; Supa.rerender(); return; }
      D.confirm = null;
      if (cf.kind === 'kick') {
        busyOn();
        Supa.adminKick(id, cf.reason || '').then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r);
            toast('👢 강제 퇴장 · ' + (r.nickname || '') + (cf.reason ? ' · ' + cf.reason : ''));
            sfx('deny'); emit({ op: 'kick', to: id, reason: cf.reason || '' });
            if (Supa.ui.adminTab === 'audit') loadAudit();
          } else toast((r && r.error) || '강제 퇴장에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'ban') {
        busyOn();
        Supa.adminBan(id, true, cf.reason || '', cf.days || 0).then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r, { is_banned: r.is_banned, ban_reason: r.ban_reason, ban_until: r.ban_until });
            toast('🚫 ' + (cf.days > 0 ? cf.days + '일' : '영구') + ' 차단 · ' + (r.nickname || ''));
            sfx('deny'); emit({ op: 'ban', to: id, reason: cf.reason || '', until: r.ban_until || null });
            if (Supa.ui.adminTab === 'audit') loadAudit();
          } else toast((r && r.error) || '차단에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'unban') {
        busyOn();
        Supa.adminBan(id, false).then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r, { is_banned: false, ban_reason: null, ban_until: null });
            toast('✅ 차단 해제 · ' + (r.nickname || ''));
            sfx('buy'); emit({ op: 'sync', to: id });
            if (Supa.ui.adminTab === 'audit') loadAudit();
          } else toast((r && r.error) || '차단 해제에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'sub') {
        busyOn();
        var wasSub = !!p.is_subadmin;
        Supa.adminSetSubadmin(id, !wasSub).then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r);
            toast(!wasSub ? '🛡️ 부관리자로 임명했습니다 · ' + (r.nickname || '') : '🛡️ 부관리자에서 해제했습니다 · ' + (r.nickname || ''));
            sfx('buy'); audit(id, !wasSub ? 'sub' : 'unsub', !wasSub ? '부관리자 임명' : '부관리자 해제'); emit({ op: 'sync', to: id });
          } else toast((r && r.error) || '처리에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'unlockall') {
        busyOn();
        Supa.adminAdjust(id, cf.keys | 0, 0).then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r);
            toast('🔓 전체 무기 해금용 🔑 ' + fmt(cf.keys) + '개를 ' + (r.nickname || '') + '에게 지급했습니다 (무기 해금은 기기 저장)');
            sfx('unlock'); audit(id, 'unlockall', '🔓 전체 무기 해금 · 🔑 +' + fmt(cf.keys)); emit({ op: 'sync', to: id });
          } else toast((r && r.error) || '지급에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'gift') {
        var dk2 = cf.kind2 === 'keys' ? (cf.d | 0) : 0, dp2 = cf.kind2 === 'riva' ? (cf.d | 0) : 0;
        busyOn();
        Supa.adminAdjust(id, dk2, dp2).then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r);
            toast('🎁 선물 완료 · ' + (r.nickname || '') + ' (' + (dk2 ? '🔑 +' + dk2 : '💠 +' + dp2) + ')');
            sfx('buy'); audit(id, 'gift', (dk2 ? '🔑 +' + dk2 : '💠 +' + dp2) + ' · 🔑 ' + fmt(r.keys) + ' · 💠 ' + fmt(r.pickles)); emit({ op: 'sync', to: id });
          } else toast((r && r.error) || '선물에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'reset') {
        busyOn();
        Supa.adminResetPlayer(id).then(function (r) {
          busyOff();
          if (r && r.ok) {
            okPatch(r);
            toast('↺ 기록을 초기화했습니다 · ' + (r.nickname || ''));
            sfx('buy'); audit(id, 'reset', '기록 초기화 (RP·승·패·킬 → 0)'); selfSync(); emit({ op: 'sync', to: id });
          } else toast((r && r.error) || '초기화에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      if (cf.kind === 'delete') {
        busyOn();
        var delName = p.nickname;
        Supa.adminDeletePlayer(id).then(function (r) {
          busyOff();
          if (r && r.ok) {
            if (Supa.ui.players) Supa.ui.players = Supa.ui.players.filter(function (x) { return x.id !== id; });
            D.sel = null; D.draft = null;
            toast('🗑️ 플레이어를 삭제했습니다 · ' + (r.nickname || delName));
            sfx('buy'); audit(null, 'delete', delName + ' 삭제');
          } else toast((r && r.error) || '삭제에 실패했습니다');
          Supa.rerender();
        });
        return;
      }
      Supa.rerender();
    }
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
        try { if (RA.Mod && RA.Mod.emit && r.settings.notice_enabled && r.settings.notice_text) RA.Mod.emit({ op: 'announce', text: r.settings.notice_text, style: r.settings.notice_style || 'info' }); } catch (eAnn) {}
        try { Supa.adminLog(null, 'notice', (r.settings.notice_enabled ? '공지 ON · ' : '공지 OFF · ') + String(r.settings.notice_text || '').slice(0, 80)).then(function () { if (Supa.ui.adminTab === 'audit') loadAudit(); }); } catch (eLg) {}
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

    /* v18.0 — quick notice presets (one-click fill) */
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-preset]'), function (b) {
      b.addEventListener('click', function () {
        sfx('ui');
        var key = b.getAttribute('data-preset'), hit = null;
        for (var i = 0; i < NOTICE_PRESETS.length; i++) if (NOTICE_PRESETS[i][0] === key) hit = NOTICE_PRESETS[i];
        if (!hit) return;
        var ta = $('supaNoticeText');
        if (ta) ta.value = hit[2].slice(0, 160);
        Supa.ui.settingsDraft = Supa.readDraft();
        updateNoticePreview();
        toast('📢 공지 프리셋 입력됨 · 「' + hit[1].replace(/^[^\s]+\s/, '') + '」 · 설정 저장을 누르면 반영됩니다');
      });
    });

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

    /* --- v16.0 dashboard bindings (client-side search / filter / sort) --- */
    var ps = $('supaPlayerSearch');
    if (ps) ps.addEventListener('input', function () {
      Supa.ui.dash.q = ps.value || '';
      dashPaintList();
    });
    var ds = $('dashSort');
    if (ds) ds.addEventListener('change', function () {
      Supa.ui.dash.sort = ds.value || 'rp';
      dashPaintList();
    });
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-dfilter]'), function (c) {
      c.addEventListener('click', function () {
        sfx('ui');
        Supa.ui.dash.filter = c.getAttribute('data-dfilter') || 'all';
        Supa.rerender();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-dfield]'), function (inp) {
      inp.addEventListener('input', function () {
        var D = Supa.ui.dash; var sel = D.sel; if (!sel) return;
        if (!D.draft || D.draft.id !== sel) D.draft = { id: sel };
        D.draft[inp.getAttribute('data-dfield')] = inp.value;
      });
    });
    var as = $('dashAuditSearch');
    if (as) as.addEventListener('input', function () { Supa.ui.auditQuery = as.value || ''; auditPaint(); });
    var ar = $('dashAuditRefresh');
    if (ar) ar.addEventListener('click', function () { sfx('ui'); Supa.ui.audit = null; auditPaint(); loadAudit(); });
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-afilter]'), function (c) {
      c.addEventListener('click', function () {
        sfx('ui');
        Supa.ui.auditFilter = c.getAttribute('data-afilter') || 'all';
        Supa.rerender();
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-sac-tab]'), function (t) {
      t.addEventListener('click', function () {
        sfx('ui');
        Supa.ui.adminTab = t.getAttribute('data-sac-tab') || 'stats';
        Supa.ui.msg = ''; Supa.ui.msgCls = '';
        Supa.ui.dash.confirm = null;
        Supa.rerender();
        if (Supa.ui.adminTab === 'players' && Supa.ui.players === null) reloadPlayers();
        if (Supa.ui.adminTab === 'stats' && Supa.ui.stats === null) loadAdminData();
        if (Supa.ui.adminTab === 'audit') loadAudit();
      });
    });

    /* v23.0 — visitor stats range toggle (7일 / 30일) */
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-vdays]'), function (b) {
      b.addEventListener('click', function () {
        sfx('ui');
        var d = Number(b.getAttribute('data-vdays')) === 30 ? 30 : 7;
        if (Supa.ui.visitDays === d && Supa.ui.visits && ((Supa.ui.visits.range | 0) === d)) return;
        Supa.ui.visitDays = d;
        Supa.ui.visits = null;
        Supa.rerender();
        Supa.loadVisitStats(d).then(function () {
          if (Supa.ui.view === 'admin' && Supa.ui.adminTab === 'stats') Supa.rerender();
        });      });
    });
    /* v25.0 — hourly activity heatmap toggle (오늘 / 최근 7일) */
    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-vhour]'), function (b) {
      b.addEventListener('click', function () {
        sfx('ui');
        var hmode = b.getAttribute('data-vhour') === 'week' ? 'week' : 'today';
        if ((Supa.ui.visitHourMode || 'today') === hmode) return;
        Supa.ui.visitHourMode = hmode;
        Supa.rerender();
      });
    });

    bindPacts(document);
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
