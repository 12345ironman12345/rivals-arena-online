/* RIVALS ARENA — Core: state, progression, UI, round flow, physics & AI helpers */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var G = null, r = null, lastTs = 0;
  var $ = function (id) { return document.getElementById(id); };
  var Core = RA.Core = {};
  var SAVE_NUMS = ['wins', 'losses', 'kills', 'deaths', 'hs', 'streak', 'best_streak', 'rp', 'coins', 'train_best', 'matches', 'sens', 'sound', 'autofire', 'top_size', 'team_size', 'online_rewards_seen'];
  var SAVE_STRS = ['diff', 'map', 'mode', 'last_weapon', 'fav_weapon'];
  // v4.4 — Pickle '같이 쓰기' shares localStorage between every participant's phone. Device-level UI
  // state (sensitivity, sound, lobby selections, last weapon ...) must stay on THIS device only,
  // so it lives in sessionStorage instead. Account data (wallet/loadout/skins...) stays in
  // localStorage exactly as before, but the server profile is the authority while logged in.
  // v4.5 — CRITICAL: in Pickle '같이 쓰기' ANY localStorage write makes the app reload every other
  // participant's open page (they get kicked out of the room / match). While an account session
  // is active (logged-in user or admin) the account data already lives on the server (api/sync /
  // admin API), so every ra_* write goes to THIS device's sessionStorage instead and localStorage
  // is never written at all (0 writes). Guests only (not logged in) keep localStorage.
  var DEVICE_KEYS = ['sens', 'sound', 'autofire', 'top_size', 'team_size', 'diff', 'map', 'mode', 'last_weapon'];
  var accountSessionLatch = false; // sticky for this page session once an account/admin session was active
  function isAccountSession() {
    var A = RA.Auth;
    if (A) {
      try {
        if ((A.isAdmin && A.isAdmin()) || (A.isLoggedIn && A.isLoggedIn())) { accountSessionLatch = true; return true; }
      } catch (e) {}
    }
    return accountSessionLatch;
  }
  Core.isAccountSession = isAccountSession;
  function isDeviceKeyFull(key) {
    var k = String(key == null ? '' : key);
    if (k.indexOf('ra_') === 0) k = k.slice(3);
    return DEVICE_KEYS.indexOf(k) >= 0;
  }
  function storeForKey(key) {
    var isDevice = DEVICE_KEYS.indexOf(key) >= 0;
    try { return (isDevice || isAccountSession()) ? window.sessionStorage : window.localStorage; } catch (e) { return null; }
  }
  Core.isDeviceKey = function (key) { return DEVICE_KEYS.indexOf(key) >= 0; };
  // Direct storage helpers used everywhere instead of localStorage.setItem/removeItem/getItem.
  // While logged in / admin: sessionStorage ONLY (never shared localStorage → 0 localStorage writes).
  Core.storageSet = function (key, val) {
    try {
      var st = (isDeviceKeyFull(key) || isAccountSession()) ? window.sessionStorage : window.localStorage;
      st.setItem(key, String(val));
    } catch (e) {}
  };
  Core.storageRemove = function (key) {
    try {
      var st = (isDeviceKeyFull(key) || isAccountSession()) ? window.sessionStorage : window.localStorage;
      st.removeItem(key);
    } catch (e) {}
  };
  Core.storageGet = function (key) {
    try {
      if (isDeviceKeyFull(key) || isAccountSession()) return window.sessionStorage.getItem(key);
      return window.localStorage.getItem(key);
    } catch (e) { return null; }
  };
  var STARTER_PICKLES = 0, STARTER_KEYS = 5;
  var SKIN_W = RA.WEAPON_ORDER.slice();

  /* ---- v3.6 4-slot match loadout (1 주무기 · 2 보조무기 · 3 근접무기 · 4 유틸리티) ---- */
  var SLOT_IDS = ['primary', 'secondary', 'melee', 'utility'];
  function defaultLoadout() {
    var d = RA.DEFAULT_LOADOUT || { primary: 'ar', secondary: 'pistol', melee: 'knife', utility: 'grenade' };
    return { primary: d.primary, secondary: d.secondary, melee: d.melee, utility: d.utility };
  }
  function sanitizeLoadout(raw, unlockedFn) {
    var out = defaultLoadout();
    if (raw && typeof raw === 'object') {
      SLOT_IDS.forEach(function (slot) {
        var wid = raw[slot];
        if (typeof wid !== 'string' || !RA.WEAPONS[wid] || RA.slotOf(wid) !== slot) return;
        if (unlockedFn && !unlockedFn(wid)) return;
        out[slot] = wid;
      });
    }
    return out;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function hexCol(hex) { return RA.Geo.colA(hex, 0); }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ============================================================
     SAVE / STORAGE (individual keys, written only on user action)
     ============================================================ */
  function loadSave() {
    var s = {};
    var defs = { wins: 0, losses: 0, kills: 0, deaths: 0, hs: 0, streak: 0, best_streak: 0, rp: 0, coins: 0, train_best: 0, matches: 0, sens: 1, sound: 1, autofire: 1, top_size: 1, team_size: 3, online_rewards_seen: 0, diff: 'normal', map: 'arena', mode: 'duel', last_weapon: 'ar', fav_weapon: 'ar' };
    function get(k) { var st = storeForKey(k); try { return st ? st.getItem('ra_' + k) : null; } catch (e) { return null; } }
    SAVE_NUMS.forEach(function (k) { var v = get(k); s[k] = v === null || v === '' || isNaN(parseFloat(v)) ? defs[k] : parseFloat(v); });
    // one-time starter Pickles balance (200) — enough for ONE starter item. Granted once (ra_starter_granted);
    // kept in memory until the first spend/earn persists ra_coins, so page load alone never writes storage.
    s.starter_granted = get('starter_granted') === '1' ? 1 : 0;
    if (!s.starter_granted) {
      s.coins = (s.coins || 0) + STARTER_PICKLES;
      s._starterPending = 1;
    }
    // keys balance + one-time 10 starter keys (ra_keys_starter_granted) — nothing written to storage on fresh load
    var kv = get('keys');
    s.keys = kv === null || kv === '' || isNaN(parseFloat(kv)) ? 0 : Math.max(0, parseInt(kv, 10) || 0);
    s.keys_granted = get('keys_starter_granted') === '1' ? 1 : 0;
    if (!s.keys_granted) { s.keys += STARTER_KEYS; s._keysPending = 1; }
    // unlocked weapons (non-starter ids persisted as a JSON array under ra_unlocked_weapons)
    s.unlocked = {};
    try {
      var ul = JSON.parse(get('unlocked_weapons') || '[]');
      if (Array.isArray(ul)) ul.forEach(function (w) { if (RA.WEAPONS[w] && !(RA.isOpWeapon && RA.isOpWeapon(w))) s.unlocked[w] = 1; });
    } catch (e2) {}
    // 4-slot loadout (ra_loadout JSON: { primary, secondary, melee, utility })
    // OP (admin-only) weapons are NEVER restored from localStorage: sanitized back to defaults on load.
    var loRaw = null;
    try { loRaw = JSON.parse(get('loadout') || 'null'); } catch (eLo) { loRaw = null; }
    // v6.0 — keep the raw (possibly OP-containing) loadout in memory for this page life so the
    // asynchronously-restored 👑 owner session can put OP weapons straight back (see restoreOwnerLoadout)
    if (loRaw && typeof loRaw === 'object') Core._bootRawLoadout = loRaw;
    s.loadout = sanitizeLoadout(loRaw, function (wid) { return !(RA.isOpWeapon && RA.isOpWeapon(wid)) && (RA.STARTER_WEAPONS.indexOf(wid) >= 0 || !!s.unlocked[wid]); });
    SAVE_STRS.forEach(function (k) { var v = get(k); s[k] = v === null || v === '' ? defs[k] : v; });
    if (!RA.DIFFS[s.diff]) s.diff = 'normal';
    if (!RA.MAPS[s.map] || s.map === 'training') s.map = 'arena';
    if (!RA.MODES[s.mode]) s.mode = 'duel';
    if (s.mode === 'one10') s.mode = 'duel'; // admin-only mode: never restored from storage
    if (!RA.WEAPONS[s.last_weapon] || (RA.isOpWeapon && RA.isOpWeapon(s.last_weapon))) s.last_weapon = 'ar';
    s.top_size = clamp(Math.round(s.top_size) || 1, 1, 5);
    s.team_size = clamp(Math.round(s.team_size) || 3, 2, 5);
    s.sens = clamp(s.sens || 1, 0.4, 2.4);
    RA.SKINS.forEach(function (sk) {
      var v = get('skin_own_' + sk.id);
      s['skin_own_' + sk.id] = sk.id === 'classic' || v === '1' ? 1 : 0;
    });
    SKIN_W.forEach(function (wid) {
      var v = get('skin_' + wid);
      s['skin_' + wid] = (v && RA.SKIN_BY_ID[v] && s['skin_own_' + v]) ? v : 'classic';
    });
    // (v3.5) admin mode now lives ONLY in an in-memory server session (see js/auth.js)
    // and is never restored from localStorage. Legacy ra_admin keys are wiped on boot.
    // avatar customization: individual keys ra_av_{kind} / ra_av_own_{kind}_{id} for every catalog kind
    // (v7.0: head · outfit · face · back · aura — free starter items need no key)
    (RA.AVATAR_KINDS || ['head', 'outfit', 'face', 'back', 'aura']).forEach(function (k) {
      var list = RA.AVATAR[k + 's'], byId = RA.AVATAR[k + 's_BY_ID'];
      list.forEach(function (it) {
        var v = get('av_own_' + k + '_' + it.id);
        s['av_own_' + k + '_' + it.id] = (RA.AVATAR_FREE ? RA.AVATAR_FREE(it) : it.price === 0) || v === '1' ? 1 : 0;
      });
      var cur = get('av_' + k);
      s['av_' + k] = (cur && byId[cur] && s['av_own_' + k + '_' + cur]) ? cur : list[0].id;
    });
    /* v15.0 — modular avatar studio: free HEX colour overrides (ra_avc_*), body sliders (ra_avb_*), 3 presets (ra_avpre_*) */
    ['skin', 'hair', 'eye', 'head', 'glass', 'shirt', 'sleeve', 'pants', 'shoe', 'back', 'aura'].forEach(function (k) {
      var cv = get('avc_' + k);
      s['avc_' + k] = (cv && /^#[0-9a-fA-F]{6}$/.test(cv)) ? cv.toLowerCase() : '';
    });
    ['head', 'sh', 'ht'].forEach(function (k) {
      var bv = parseFloat(get('avb_' + k));
      s['avb_' + k] = isFinite(bv) ? clamp(bv, 0, 1) : 0.5;
    });
    [1, 2, 3].forEach(function (pi) {
      var pv = get('avpre_' + pi);
      s['avpre_' + pi] = (pv && pv.length < 2000) ? pv : '';
    });
    /* v24.0 — 5 per-weapon skin presets (ra_skin_preset_1..5 JSON { wid: skinId }) + custom preset names (max 12 chars) */
    [1, 2, 3, 4, 5].forEach(function (pi) {
      var spv = get('skin_preset_' + pi);
      s['skin_preset_' + pi] = (spv && spv.length < 6000) ? spv : '';
      var spn = get('skin_preset_name_' + pi);
      s['skin_preset_name_' + pi] = (spn && typeof spn === 'string') ? String(spn).slice(0, 12) : '';
    });
    var spc = parseInt(get('skin_preset_cur'), 10);
    s.skin_preset_cur = (spc >= 1 && spc <= 5) ? spc : 1;
    /* v26.0 — bullet decal option · v28.0 — lifetime seconds (off / 3 / 6 / 12); legacy basic / long kept & auto-mapped */
    var dcm = get('decal_mode');
    s.decal_mode = (dcm === 'off' || dcm === 'long' || dcm === 'basic' || dcm === '3' || dcm === '6' || dcm === '12') ? dcm : '3';
    /* v27.0 — kill vignette intensity (ra_killvig_mode) · decal size (ra_decal_size) */
    var kvm = get('killvig_mode');
    s.killvig_mode = (kvm === 'off' || kvm === 'weak' || kvm === 'strong' || kvm === 'basic') ? kvm : 'basic';
    var dsz = get('decal_size');
    s.decal_size = (dsz === 'small' || dsz === 'large' || dsz === 'basic') ? dsz : 'basic';
    /* v28.0 — kill burst intensity (ra_killburst_mode): off / basic / strong */
    var kbm = get('killburst_mode');
    s.killburst_mode = (kbm === 'off' || kbm === 'strong' || kbm === 'basic') ? kbm : 'basic';
    /* v29.0 — decal fade curve (ra_decal_fade): smooth / crisp */
    var dfd = get('decal_fade');
    s.decal_fade = (dfd === 'crisp' || dfd === 'smooth') ? dfd : 'smooth';
    /* v30.0 — kill shockwave ring count (ra_killring_count): 1 / 3 / 4 (default 3) */
    var krc = parseInt(get('killring_count'), 10);
    s.killring_count = (krc === 1 || krc === 4) ? krc : 3;
    /* v31.0 — shockwave ring thickness (ra_killring_width): thin / basic / thick (default basic) */
    var krw = get('killring_width');
    s.killring_width = (krw === 'thin' || krw === 'thick') ? krw : 'basic';
    /* v32.0 — shockwave ring colour (ra_killring_color): skin / gold / cyan / white (default skin) */
    var kcolr = get('killring_color');
    s.killring_color = (kcolr === 'gold' || kcolr === 'cyan' || kcolr === 'white') ? kcolr : 'skin';
    /* v33.0 — shockwave ring style (ra_killring_style): solid / dashed / double (default solid) */
    var krs = get('killring_style');
    s.killring_style = (krs === 'dashed' || krs === 'double') ? krs : 'solid';
    /* v34.0 — shockwave ring spin speed for the dashed ring (ra_killring_spin): slow / basic / fast (default basic) */
    var krsp = get('killring_spin');
    s.killring_spin = (krsp === 'slow' || krsp === 'fast') ? krsp : 'basic';
    /* v35.0 — shockwave ring dash spacing for the dashed ring (ra_killring_dash): tight / basic / wide (default basic) */
    var krdsh = get('killring_dash');
    s.killring_dash = (krdsh === 'tight' || krdsh === 'wide') ? krdsh : 'basic';
    /* v32.0 — effect-quality custom presets 1~3 (ra_fx_custom_1..3): JSON snapshot of the 7 fx keys */
    /* v33.0 — custom preset names (ra_fx_custom_name_1..3, max 8 chars) */
    [1, 2, 3].forEach(function (fi) {
      var fcv = get('fx_custom_' + fi);
      s['fx_custom_' + fi] = (typeof fcv === 'string' && fcv.length < 1200) ? fcv : '';
      var fcn = get('fx_custom_name_' + fi);
      s['fx_custom_name_' + fi] = (typeof fcn === 'string') ? fcn.replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8) : '';
    });
    return s;
  }
  Core.saveSet = function (key, val) {
    G.save[key] = val;
    var st = storeForKey(key);
    try {
      if (st) st.setItem('ra_' + key, String(val));
      if (key === 'coins' && G.save._starterPending) {
        Core.storageSet('ra_starter_granted', '1');
        G.save.starter_granted = 1; delete G.save._starterPending;
      }
    } catch (e) {}
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
  };
  /* ============================================================
     v29.0 — SETTINGS BACKUP / RESTORE CODE: RA-SET:{base64url(JSON)}
     Whitelisted local settings only (sens · sound · autofire · kill burst · kill ring count · kill vignette ·
     decal time/size/fade · language) · length ≤ 4096 · strict type checks · __proto__ blocked.
     v30.0 — optional `presets` pack: skin presets 1~5 (name + compact skin map) in the same code.
     ============================================================ */
  var SET_BK_PREFIX = 'RA-SET:';
  var SET_BK_MAX = 4096;
  var SET_BK_KEYS = ['sens', 'sound', 'autofire', 'killburst_mode', 'killvig_mode', 'decal_mode', 'decal_size', 'decal_fade', 'killring_count', 'killring_width', 'killring_color', 'killring_style', 'killring_spin', 'killring_dash', 'lang'];
  Core.SET_BK_KEYS = SET_BK_KEYS.slice();
  function setBkB64UrlEnc(str) {
    var b = btoa(unescape(encodeURIComponent(str)));
    return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function setBkB64UrlDec(str) {
    var b = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    return decodeURIComponent(escape(atob(b)));
  }
  function setBkDecalMode(m) {
    if (m === 'off' || m === '3' || m === '6' || m === '12') return m;
    if (m === 'long') return '6';
    if (m === 'basic') return '3';
    return '3';
  }
  /* v30.0 — SKIN PRESET PACK inside RA-SET: dictionary of distinct skins (k) + per-slot [name, chunks].
     chunk = 2-char base36 weapon index (RA.ALL_WEAPON_IDS) + 1-char base36 skin index into k (only non-classic).
     Empty slots are null · max 36 skins / 5 slots · whitelist validated on decode (never raw keys). */
  function setBkPackPresets() {
    var W = RA.ALL_WEAPON_IDS || [], dict = [], didx = {}, slots = [];
    for (var pi = 1; pi <= 5; pi++) {
      var map = null;
      try { var raw = G.save['skin_preset_' + pi]; if (raw) map = JSON.parse(raw); } catch (e) { map = null; }
      if (!map || typeof map !== 'object') { slots.push(null); continue; }
      var s = '';
      for (var wi = 0; wi < W.length && wi < 1296; wi++) {
        var sid = map[W[wi]];
        if (typeof sid !== 'string' || sid === 'classic' || !Object.prototype.hasOwnProperty.call(RA.SKIN_BY_ID, sid)) continue;
        var si = didx[sid];
        if (si == null) { si = dict.length; if (si >= 36) continue; didx[sid] = si; dict.push(sid); }
        var wp = wi.toString(36); if (wp.length < 2) wp = '0' + wp;
        s += wp + si.toString(36);
      }
      var nm = String(G.save['skin_preset_name_' + pi] || '').replace(/\s+/g, ' ').trim().slice(0, 12);
      slots.push([nm, s]);
    }
    return { k: dict, p: slots };
  }
  function setBkUnpackPresets(pk) {
    if (!pk || typeof pk !== 'object' || Array.isArray(pk)) return { ok: false };
    var k = pk.k, p = pk.p;
    if (!Array.isArray(k) || k.length > 36) return { ok: false };
    var dict = [];
    for (var i = 0; i < k.length; i++) {
      var sid = k[i];
      if (typeof sid !== 'string' || sid === 'classic' || !Object.prototype.hasOwnProperty.call(RA.SKIN_BY_ID, sid)) return { ok: false };
      dict.push(sid);
    }
    if (!Array.isArray(p) || p.length > 5) return { ok: false };
    var W = RA.ALL_WEAPON_IDS || [], out = [], count = 0;
    for (var pi = 0; pi < p.length; pi++) {
      var it = p[pi];
      if (it == null) { out.push(null); continue; }
      if (!Array.isArray(it) || it.length !== 2 || typeof it[0] !== 'string' || typeof it[1] !== 'string') return { ok: false };
      var nm = it[0].replace(/\s+/g, ' ').trim().slice(0, 12);
      var s = it[1];
      if (s.length > 400 || (s.length % 3) !== 0 || !/^[0-9a-z]*$/.test(s)) return { ok: false };
      var map = {}, n = 0;
      for (var ci = 0; ci < s.length; ci += 3) {
        var wi = parseInt(s.slice(ci, ci + 2), 36), si = parseInt(s.charAt(ci + 2), 36);
        if (!(wi >= 0 && wi < W.length)) return { ok: false };
        if (!(si >= 0 && si < dict.length)) return { ok: false };
        if (Object.prototype.hasOwnProperty.call(map, W[wi])) return { ok: false };
        map[W[wi]] = dict[si]; n++;
      }
      out.push({ name: nm, map: map, count: n });
      count += n;
    }
    return { ok: true, slots: out, count: count };
  }
  function setBkApplyPresets(slots) {
    if (!Array.isArray(slots)) return 0;
    var W = RA.ALL_WEAPON_IDS || [], n = 0;
    for (var pi = 0; pi < 5; pi++) {
      var it = slots[pi];
      if (!it || typeof it !== 'object' || !it.map || typeof it.map !== 'object') continue;
      var full = {};
      for (var wi = 0; wi < W.length; wi++) {
        var sid = it.map[W[wi]];
        full[W[wi]] = (typeof sid === 'string' && Object.prototype.hasOwnProperty.call(RA.SKIN_BY_ID, sid)) ? sid : 'classic';
      }
      Core.saveSet('skin_preset_' + (pi + 1), JSON.stringify(full));
      Core.saveSet('skin_preset_name_' + (pi + 1), String(it.name || '').replace(/\s+/g, ' ').trim().slice(0, 12));
      n++;
    }
    return n;
  }
  Core.settingsBackupObj = function (includePresets) {
    var s = G.save || {};
    var lang = (RA.I18n && RA.I18n.getLang) ? RA.I18n.getLang() : 'ko';
    var o = {
      v: 1,
      sens: Math.round(clamp(Number(s.sens) || 1, 0.4, 2.4) * 10) / 10,
      sound: s.sound ? 1 : 0,
      autofire: s.autofire ? 1 : 0,
      killburst_mode: (s.killburst_mode === 'off' || s.killburst_mode === 'strong') ? s.killburst_mode : 'basic',
      killvig_mode: (s.killvig_mode === 'off' || s.killvig_mode === 'weak' || s.killvig_mode === 'strong') ? s.killvig_mode : 'basic',
      decal_mode: setBkDecalMode(s.decal_mode),
      decal_size: (s.decal_size === 'small' || s.decal_size === 'large') ? s.decal_size : 'basic',
      decal_fade: (s.decal_fade === 'crisp') ? 'crisp' : 'smooth',
      killring_count: (s.killring_count === 1 || s.killring_count === 4) ? s.killring_count : 3,
      killring_width: (s.killring_width === 'thin' || s.killring_width === 'thick') ? s.killring_width : 'basic',
      killring_color: (s.killring_color === 'gold' || s.killring_color === 'cyan' || s.killring_color === 'white') ? s.killring_color : 'skin',
      killring_style: (s.killring_style === 'dashed' || s.killring_style === 'double') ? s.killring_style : 'solid',
      killring_spin: (s.killring_spin === 'slow' || s.killring_spin === 'fast') ? s.killring_spin : 'basic',
      killring_dash: (s.killring_dash === 'tight' || s.killring_dash === 'wide') ? s.killring_dash : 'basic',
      lang: (lang === 'en' || lang === 'ja' || lang === 'zh') ? lang : 'ko'
    };
    if (includePresets) o.presets = setBkPackPresets();
    return o;
  };
  Core.settingsBackupCode = function (includePresets) {
    return SET_BK_PREFIX + setBkB64UrlEnc(JSON.stringify(Core.settingsBackupObj(!!includePresets)));
  };
  Core.settingsBackupDecode = function (raw) {
    try {
      if (typeof raw !== 'string') return { ok: false, reason: 'type' };
      var str = raw.trim();
      if (!str) return { ok: false, reason: 'empty' };
      /* v31.0 — also accept a full ?set=RA-SET:… backup link pasted into the code box */
      if (str.indexOf(SET_BK_PREFIX) !== 0 && str.indexOf('?set=') >= 0) {
        var lm = /[?&]set=([^&#\s]+)/.exec(str);
        if (lm) { try { str = decodeURIComponent(lm[1]).trim(); } catch (eLu) {} }
      }
      if (str.length > SET_BK_PREFIX.length + SET_BK_MAX) return { ok: false, reason: 'length' };
      if (str.indexOf(SET_BK_PREFIX) !== 0) return { ok: false, reason: 'prefix' };
      var body = str.slice(SET_BK_PREFIX.length);
      if (!/^[A-Za-z0-9_-]{8,5461}$/.test(body)) return { ok: false, reason: 'charset' };
      var json = setBkB64UrlDec(body);
      if (json.length > 4096) return { ok: false, reason: 'length' };
      /* prototype-pollution guard: never accept __proto__ / constructor / prototype keys in the raw JSON */
      if (/(^|[^A-Za-z0-9_])(__proto__|constructor|prototype)([^A-Za-z0-9_]|$)/.test(json)) return { ok: false, reason: 'proto' };
      var o = JSON.parse(json);
      if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, reason: 'object' };
      if (Object.keys(o).length > 24) return { ok: false, reason: 'keys' };
      var out = {}, applied = [], skipped = [];
      Object.keys(o).forEach(function (k) {
        if (k === 'presets') {
          var upk = setBkUnpackPresets(o[k]);
          if (!upk.ok) { skipped.push('presets'); return; }
          out.presets = upk.slots; applied.push('presets');
          return;
        }
        if (SET_BK_KEYS.indexOf(k) < 0) { skipped.push(k); return; }
        var v = o[k], vv;
        if (k === 'sens') {
          if (typeof v !== 'number' || !isFinite(v) || v < 0.4 || v > 2.4) { skipped.push(k); return; }
          vv = Math.round(v * 10) / 10;
        } else if (k === 'sound' || k === 'autofire') {
          if (v === 1 || v === true) vv = 1; else if (v === 0 || v === false) vv = 0; else { skipped.push(k); return; }
        } else if (k === 'killburst_mode') {
          if (v === 'off' || v === 'basic' || v === 'strong') vv = v; else { skipped.push(k); return; }
        } else if (k === 'killvig_mode') {
          if (v === 'off' || v === 'weak' || v === 'basic' || v === 'strong') vv = v; else { skipped.push(k); return; }
        } else if (k === 'decal_mode') {
          if (v === 'off' || v === '3' || v === '6' || v === '12') vv = v; else if (v === 'basic') vv = '3'; else if (v === 'long') vv = '6'; else { skipped.push(k); return; }
        } else if (k === 'decal_size') {
          if (v === 'small' || v === 'basic' || v === 'large') vv = v; else { skipped.push(k); return; }
        } else if (k === 'decal_fade') {
          if (v === 'smooth' || v === 'crisp') vv = v; else { skipped.push(k); return; }
        } else if (k === 'killring_count') {
          if (v === 1 || v === 3 || v === 4) vv = v; else { skipped.push(k); return; }
        } else if (k === 'killring_width') {
          if (v === 'thin' || v === 'basic' || v === 'thick') vv = v; else { skipped.push(k); return; }
        } else if (k === 'killring_color') {
          if (v === 'skin' || v === 'gold' || v === 'cyan' || v === 'white') vv = v; else { skipped.push(k); return; }
        } else if (k === 'killring_style') {
          if (v === 'solid' || v === 'dashed' || v === 'double') vv = v; else { skipped.push(k); return; }
        } else if (k === 'killring_spin') {
          if (v === 'slow' || v === 'basic' || v === 'fast') vv = v; else { skipped.push(k); return; }
        } else if (k === 'killring_dash') {
          if (v === 'tight' || v === 'basic' || v === 'wide') vv = v; else { skipped.push(k); return; }
        } else if (k === 'lang') {
          if (v === 'ko' || v === 'en' || v === 'ja' || v === 'zh') vv = v; else { skipped.push(k); return; }
        }
        if (vv !== undefined) { out[k] = vv; applied.push(k); }
        else skipped.push(k);
      });
      return { ok: true, applied: applied, skipped: skipped, values: out };
    } catch (e) { return { ok: false, reason: 'parse' }; }
  };
  Core.settingsBackupApply = function (o) {
    var applied = [], skipped = [];
    if (!o || typeof o !== 'object') return { ok: false, reason: 'object', applied: [], skipped: [] };
    Object.keys(o).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') { skipped.push(k); return; }
      if (k === 'presets') {
        var pn = 0;
        try { pn = setBkApplyPresets(o[k]); } catch (eP) { pn = 0; }
        if (pn > 0) applied.push('presets'); else skipped.push('presets');
        return;
      }
      if (SET_BK_KEYS.indexOf(k) < 0) { skipped.push(k); return; }
      var v = o[k];
      if (k === 'lang') {
        try { if (RA.I18n && RA.I18n.setLang) RA.I18n.setLang(v); } catch (eL) {}
      } else {
        try { Core.saveSet(k, v); } catch (eS) { G.save[k] = v; }
        if (k === 'sound' && RA.Sfx && RA.Sfx.setEnabled) { try { RA.Sfx.setEnabled(!!v); } catch (eS2) {} }
      }
      applied.push(k);
    });
    return { ok: true, applied: applied, skipped: skipped };
  };
  Core.settingsRestoreCode = function (raw) {
    var dec = Core.settingsBackupDecode(raw);
    if (!dec.ok) return dec;
    var res = Core.settingsBackupApply(dec.values);
    return { ok: true, applied: res.applied, skipped: res.skipped, reason: '' };
  };

  /* ============================================================
     v31.0 — ⚡ EFFECT QUALITY PRESETS (저 / 중 / 고): one tap applies kill burst · kill vignette ·
     decal lifetime/size/fade · shockwave ring count/thickness together. Individual rows stay editable;
     the active preset is detected from the current values (none highlighted when customised).
     low  = 저사양/배터리 절약 (kill burst off · weak vignette · 3s small decals · 1 thin ring)
     mid  = 게임 기본값 (basic · basic · 3s basic smooth decals · 3 basic rings)
     high = 풀 이펙트 (strong · strong · 12s large crisp decals · 4 thick rings)
     ============================================================ */
  var FX_QUALITY = {
    low: { killburst_mode: 'off', killvig_mode: 'weak', decal_mode: '3', decal_size: 'small', decal_fade: 'smooth', killring_count: 1, killring_width: 'thin' },
    mid: { killburst_mode: 'basic', killvig_mode: 'basic', decal_mode: '3', decal_size: 'basic', decal_fade: 'smooth', killring_count: 3, killring_width: 'basic' },
    high: { killburst_mode: 'strong', killvig_mode: 'strong', decal_mode: '12', decal_size: 'large', decal_fade: 'crisp', killring_count: 4, killring_width: 'thick' }
  };
  Core.FX_QUALITY = FX_QUALITY;
  Core.FX_QUALITY_ORDER = ['low', 'mid', 'high'];
  function fxNormState() {
    var s = G.save || {};
    var dm = s.decal_mode;
    var dcm = dm === 'off' ? 'off' : (dm === '12' ? '12' : ((dm === '6' || dm === 'long') ? '6' : '3'));
    return {
      killburst_mode: (s.killburst_mode === 'off' || s.killburst_mode === 'strong') ? s.killburst_mode : 'basic',
      killvig_mode: (s.killvig_mode === 'off' || s.killvig_mode === 'weak' || s.killvig_mode === 'strong') ? s.killvig_mode : 'basic',
      decal_mode: dcm,
      decal_size: (s.decal_size === 'small' || s.decal_size === 'large') ? s.decal_size : 'basic',
      decal_fade: s.decal_fade === 'crisp' ? 'crisp' : 'smooth',
      killring_count: (s.killring_count === 1 || s.killring_count === 4) ? s.killring_count : 3,
      killring_width: (s.killring_width === 'thin' || s.killring_width === 'thick') ? s.killring_width : 'basic',
      killring_color: (s.killring_color === 'gold' || s.killring_color === 'cyan' || s.killring_color === 'white') ? s.killring_color : 'skin',
      killring_style: (s.killring_style === 'dashed' || s.killring_style === 'double') ? s.killring_style : 'solid',
      killring_spin: (s.killring_spin === 'slow' || s.killring_spin === 'fast') ? s.killring_spin : 'basic'
    };
  }
  Core.fxQualityState = fxNormState;
  Core.fxQualityDetect = function () {
    var st = fxNormState();
    for (var i = 0; i < Core.FX_QUALITY_ORDER.length; i++) {
      var name = Core.FX_QUALITY_ORDER[i], p = FX_QUALITY[name], ok = true;
      for (var k in p) { if (p[k] !== st[k]) { ok = false; break; } }
      if (ok) return name;
    }
    return 'custom';
  };
  Core.fxQualityApply = function (name) {
    var p = FX_QUALITY[name];
    if (!p) return null;
    for (var k in p) { G.save[k] = p[k]; try { Core.saveSet(k, p[k]); } catch (e) {} }
    try { Core.storageSet('ra_fx_quality', name); } catch (e2) {}
    G.fxQualityLast = { name: name, at: Date.now(), values: { killburst_mode: p.killburst_mode, killvig_mode: p.killvig_mode, decal_mode: p.decal_mode, decal_size: p.decal_size, decal_fade: p.decal_fade, killring_count: p.killring_count, killring_width: p.killring_width } };
    return G.fxQualityLast;
  };
  /* ============================================================
     v32.0 — 🎛 CUSTOM EFFECT PRESETS C1~C3 (ra_fx_custom_1..3): snapshot of the 7 effect keys
     (killburst_mode · killvig_mode · decal_mode · decal_size · decal_fade · killring_count · killring_width)
     v34.0 — 9 keys: + killring_color (skin/gold/cyan/white) · killring_style (solid/dashed/double)
     v35.0 — 10 keys: + killring_spin (slow/basic/fast) · legacy 7/9-key snapshots load with defaults.
     saved from the current settings and restored with one tap. Invalid / corrupted snapshots are ignored.
     ============================================================ */
  var FX_CUSTOM_MAX = 3;
  Core.FX_CUSTOM_MAX = FX_CUSTOM_MAX;
  function fxCustomNorm(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    return {
      killburst_mode: (o.killburst_mode === 'off' || o.killburst_mode === 'strong') ? o.killburst_mode : 'basic',
      killvig_mode: (o.killvig_mode === 'off' || o.killvig_mode === 'weak' || o.killvig_mode === 'strong') ? o.killvig_mode : 'basic',
      decal_mode: (o.decal_mode === 'off' || o.decal_mode === '12' || o.decal_mode === '6') ? o.decal_mode : '3',
      decal_size: (o.decal_size === 'small' || o.decal_size === 'large') ? o.decal_size : 'basic',
      decal_fade: o.decal_fade === 'crisp' ? 'crisp' : 'smooth',
      killring_count: (o.killring_count === 1 || o.killring_count === 4) ? o.killring_count : 3,
      killring_width: (o.killring_width === 'thin' || o.killring_width === 'thick') ? o.killring_width : 'basic',
      killring_color: (o.killring_color === 'gold' || o.killring_color === 'cyan' || o.killring_color === 'white') ? o.killring_color : 'skin',
      killring_style: (o.killring_style === 'dashed' || o.killring_style === 'double') ? o.killring_style : 'solid',
      killring_spin: (o.killring_spin === 'slow' || o.killring_spin === 'fast') ? o.killring_spin : 'basic'
    };
  }
  Core.FX_CUSTOM_KEYS = ['killburst_mode', 'killvig_mode', 'decal_mode', 'decal_size', 'decal_fade', 'killring_count', 'killring_width', 'killring_color', 'killring_style', 'killring_spin'];
  Core.fxCustomLoad = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    var raw = '';
    try { raw = (G.save && G.save['fx_custom_' + slot]) || Core.storageGet('ra_fx_custom_' + slot) || ''; } catch (e) { raw = ''; }
    if (!raw || typeof raw !== 'string') return null;
    try { return fxCustomNorm(JSON.parse(raw)); } catch (e2) { return null; }
  };
  Core.fxCustomSave = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    var snap = fxNormState();
    var js = JSON.stringify(snap);
    G.save['fx_custom_' + slot] = js;
    try { Core.saveSet('fx_custom_' + slot, js); } catch (e) {}
    G.fxCustomLast = { action: 'save', slot: slot, at: Date.now(), snap: snap };
    return snap;
  };
  Core.fxCustomApply = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    var snap = Core.fxCustomLoad(slot);
    if (!snap) return null;
    for (var k in snap) { G.save[k] = snap[k]; try { Core.saveSet(k, snap[k]); } catch (e) {} }
    try { Core.storageSet('ra_fx_quality', 'custom_' + slot); } catch (e2) {}
    G.fxCustomLast = { action: 'apply', slot: slot, at: Date.now(), snap: snap };
    return snap;
  };
  /* ============================================================
     v33.0 — custom effect-preset names (ra_fx_custom_name_1..3, max 8 chars, default C1/C2/C3)
     + delete a saved slot (× button). Names are stored alongside each slot snapshot.
     ============================================================ */
  var FX_CUSTOM_NAME_MAX = 8;
  Core.FX_CUSTOM_NAME_MAX = FX_CUSTOM_NAME_MAX;
  function fxCustomNameNorm(v) {
    return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, FX_CUSTOM_NAME_MAX);
  }
  Core.fxCustomNameRaw = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    var raw = '';
    try { raw = (G.save && G.save['fx_custom_name_' + slot]) || Core.storageGet('ra_fx_custom_name_' + slot) || ''; } catch (e) { raw = ''; }
    return fxCustomNameNorm(raw);
  };
  Core.fxCustomLabel = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    return Core.fxCustomNameRaw(slot) || ('C' + slot);
  };
  Core.fxCustomName = Core.fxCustomLabel;
  Core.fxCustomSetName = function (slot, name) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    var v = fxCustomNameNorm(name);
    G.save['fx_custom_name_' + slot] = v;
    try { Core.saveSet('fx_custom_name_' + slot, v); } catch (e) {}
    G.fxCustomLast = { action: 'name', slot: slot, name: v, at: Date.now() };
    return v;
  };
  Core.fxCustomDelete = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, FX_CUSTOM_MAX);
    G.save['fx_custom_' + slot] = '';
    G.save['fx_custom_name_' + slot] = '';
    try { Core.saveSet('fx_custom_' + slot, ''); Core.saveSet('fx_custom_name_' + slot, ''); } catch (e) {}
    G.fxCustomLast = { action: 'delete', slot: slot, at: Date.now() };
    return true;
  };

  Core.isAdmin = function () { return !!(RA.Auth && RA.Auth.isAdmin && RA.Auth.isAdmin()); };
  // v4.1 — in-game 👑 cheat access: manager-tab session OR a regular-login account
  // whose server role is subadmin/admin. A plain 'user' account never qualifies.
  // v6.0 — owner-only OP weapons & PvP cheats. Supa owner session (👑 최고관리자) qualifies;
  // legacy root admin too. Sub-admins / regular players never get OP weapons.
  Core.isOwner = function () {
    if (window.RA.Supa && RA.Supa.on && RA.Supa.isOwner && RA.Supa.isOwner()) return true;
    return !!(RA.Auth && RA.Auth.isRoot && RA.Auth.isRoot());
  };
  Core.opAllowed = function () { return Core.isOwner(); };
  Core.canCheat = function () {
    if (Core.isOwner()) return true;
    return !!(RA.Auth && RA.Auth.canCheat && RA.Auth.canCheat());
  };

  /* ============================================================
     GLOBAL CONFIG — announcement banner + live shop pricing
     ============================================================ */
  function cloneConfig(cfg) {
    var a = (cfg && cfg.announcement) || {};
    var m = Number(cfg && cfg.price_multiplier);
    if (!(m === m) || m < 0.1 || m > 5.0) m = 1;
    return {
      announcement: {
        enabled: !!a.enabled,
        text: typeof a.text === 'string' ? a.text : '',
        style: ['info', 'event', 'warn', 'urgent'].indexOf(a.style) >= 0 ? a.style : 'info',
        popup: !!a.popup,
        updated_at: Math.max(0, parseInt(a.updated_at, 10) || 0)
      },
      price_multiplier: Math.round(m * 100) / 100
    };
  }
  Core.config = cloneConfig({});
  Core.priceMultiplier = function () { return cloneConfig(Core.config).price_multiplier; };
  Core.priceOf = function (base) {
    base = Math.max(0, Number(base) || 0);
    if (base <= 0) return 0;
    var m = Core.priceMultiplier();
    if (m === 1) return Math.round(base);
    return Math.max(1, Math.round(base * m));
  };
  Core.priceTag = function (base) {
    var m = Core.priceMultiplier();
    if (m === 1) return '';
    if (m < 1) return Math.round((1 - m) * 100) + '% 할인';
    return String(Math.round(m * 100) / 100) + '×';
  };
  Core.priceLabelHtml = function (base, adm) {
    var m = Core.priceMultiplier();
    var eff = Core.priceOf(base);
    var tagCls = m < 1 ? 'sale' : 'up';
    var out = '';
    if (adm) {
      if (m !== 1) out += '<span class="price-old">' + Math.max(0, Number(base) || 0) + '</span>';
      out += '<span class="price-num">' + eff + '</span><em class="adm-free">∞</em>';
      if (m !== 1) out += '<em class="price-tag ' + tagCls + '">' + Core.priceTag(base) + '</em>';
      return out;
    }
    if (m !== 1) {
      out += '<span class="price-old">' + Math.max(0, Number(base) || 0) + '</span><span class="price-num">' + eff + '</span><em class="price-tag ' + tagCls + '">' + Core.priceTag(base) + '</em>';
      return out;
    }
    return '<span class="price-num">' + eff + '</span>';
  };
  function noticeTagText(style) {
    if (style === 'event') return '🎉 이벤트';
    if (style === 'warn') return '⚠️ 주의';
    if (style === 'urgent') return '🚨 긴급';
    return '📢 전체 공지';
  }
  function noticeSig(txt) {
    var h = 5381, s = String(txt || '');
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function ensureNoticePopup() {
    var el = document.getElementById('noticePopup');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'noticePopup';
    el.className = 'notice-popup hidden';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '공지');
    el.innerHTML = '<div class="np-card np-info" id="noticePopupCard">' +
      '<div class="np-kicker" id="noticePopupKicker">📢 전체 공지</div>' +
      '<div class="np-text" id="noticePopupText"></div>' +
      '<button type="button" class="np-btn" id="noticePopupClose">확인</button></div>';
    (document.getElementById('app') || document.body).appendChild(el);
    el.addEventListener('click', function (ev) {
      if (ev.target === el || (ev.target && ev.target.id === 'noticePopupClose')) closeNoticePopup();
    });
    return el;
  }
  var popupShowingSig = null;
  function closeNoticePopup() {
    var el = document.getElementById('noticePopup');
    if (el) el.classList.add('hidden');
    if (popupShowingSig) {
      try { localStorage.setItem('ra_notice_popup_seen', popupShowingSig); } catch (e) {}
      popupShowingSig = null;
    }
  }
  function paintNoticePopup(a, txt, show) {
    var el = ensureNoticePopup();
    if (!show || !a || !a.popup || !txt) { closeNoticePopup(); return; }
    var sig = noticeSig(txt);
    var seen = '';
    try { seen = localStorage.getItem('ra_notice_popup_seen') || ''; } catch (e) {}
    if (seen === sig && popupShowingSig !== sig) { closeNoticePopup(); return; }
    var style = ['info', 'event', 'warn', 'urgent'].indexOf(a.style) >= 0 ? a.style : 'info';
    el.className = 'notice-popup pop-' + style;
    var k = document.getElementById('noticePopupKicker');
    var t = document.getElementById('noticePopupText');
    var card = document.getElementById('noticePopupCard');
    if (k) k.textContent = noticeTagText(style);
    if (t) t.textContent = txt;
    if (card) card.className = 'np-card np-' + style;
    popupShowingSig = sig;
  }
  function paintAnnouncement() {
    var a = Core.config.announcement || {};
    var txt = typeof a.text === 'string' ? a.text.trim() : '';
    var show = !!(a.enabled && txt);
    var style = ['info', 'event', 'warn', 'urgent'].indexOf(a.style) >= 0 ? a.style : 'info';
    var nodes = document.querySelectorAll('[data-ann]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!show) { el.className = 'ann-banner hidden'; el.innerHTML = ''; continue; }
      var key = 'ra_ann_dismiss_' + (a.updated_at || 0);
      var dismissed = false;
      try { dismissed = sessionStorage.getItem(key) === '1'; } catch (e) {}
      if (dismissed) { el.classList.add('hidden'); continue; }
      el.className = 'ann-banner ann-' + style;
      el.innerHTML = '<span class="ann-tag">' + noticeTagText(style) + '</span><span class="ann-text"></span><button type="button" class="ann-x" aria-label="공지 닫기">✕</button>';
      var tx = el.querySelector('.ann-text');
      if (tx) tx.textContent = txt;
      var xb = el.querySelector('.ann-x');
      if (xb) xb.addEventListener('click', (function (k) {
        return function () {
          try { sessionStorage.setItem(k, '1'); } catch (e) {}
          paintAnnouncement();
        };
      })(key));
    }
    paintNoticePopup(a, txt, show);
  }
  Core.paintAnnouncement = paintAnnouncement;
  Core.applyConfig = function (cfg) {
    Core.config = cloneConfig(cfg);
    paintAnnouncement();
    if (!G) return;
    if (G.screen === 'lobby') {
      if (G.tab === 'armory') renderArmory();
      else if (G.tab === 'play') renderLobby();
    }
  };
  Core.loadConfig = function () {
    // Phase 2 — Supabase: global notice + shop price multiplier come from public.app_settings.
    if (window.RA.Supa && RA.Supa.on) {
      return RA.Supa.loadConfig().then(function (cfg) {
        if (cfg) Core.applyConfig(cfg);
        return Core.config;
      }).catch(function () { return Core.config; });
    }
    if (typeof fetch !== 'function' || (typeof window !== 'undefined' && window.__ONLINE_MODE__ === 'static')) return Promise.resolve(Core.config);
    return fetch('api/config', { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) Core.applyConfig(d);
      return Core.config;
    }).catch(function () { return Core.config; });
  };

  /* ============================================================
     ADMIN COMBAT CHEATS — strictly OFF by default, admin session only,
     explicitly toggled by the admin, always reset on logout / match start.
     ============================================================ */
  function freshCheats() { return { active: false, godMode: false, oneShot: false, infiniteAmmo: false, noCooldown: false, speed: 1, jump: 1 }; }
  /* One shared cheat state: the Supabase owner console toggles RA.AdminCheats directly and the
     legacy in-game drawer toggles this same object. Every flag starts OFF on each page load. */
  if (!RA.AdminCheats) RA.AdminCheats = freshCheats();
  Core.adminCheats = RA.AdminCheats;
  function cheatAllowed() {
    var A = RA.AdminCheats;
    if (A && A.active === true) return true; // verified owner admin session (Supabase console)
    return Core.canCheat();                   // legacy admin/subadmin session
  }
  Core.cheatAllowed = cheatAllowed;
  /* force=true wipes everything incl. the session gate (logout / refresh). During a verified
     owner session the match start / lobby return KEEP the admin's toggles until they turn them
     off, log out, or reload (“내가 원할 때만”). */
  Core.resetAdminCheats = function (force) {
    var A = RA.AdminCheats;
    if (A && A.active === true && !force) {
      syncAdminCheatUI();
      if (Core.syncCursor) Core.syncCursor();
      return;
    }
    var fresh = freshCheats();
    if (A) { for (var k in fresh) { if (Object.prototype.hasOwnProperty.call(fresh, k)) A[k] = fresh[k]; } }
    else { RA.AdminCheats = fresh; Core.adminCheats = fresh; }
    var dr = $('adminCheatDrawer');
    if (dr) dr.classList.add('hidden');
    syncAdminCheatUI();
    if (Core.syncCursor) Core.syncCursor();
  };
  // v5.1 — admin combat cheats are AI-only: real-time online PvP matches always stay fair.
  // v6.0 — owner (👑 최고관리자) may use toggled cheats in live PvP too (👑 OWNER badge is shown to everyone).
  function pvpCheatBlocked() { return !!(G && G.pvp && G.screen === 'game') && !Core.isOwner(); }
  Core.pvpCheatBlocked = pvpCheatBlocked;
  Core.cheatActive = function (key) {
    if (pvpCheatBlocked()) return false;
    if (!cheatAllowed()) return false;
    return !!RA.AdminCheats[key];
  };
  Core.cheatSpeed = function () {
    if (pvpCheatBlocked()) return 1;
    if (!cheatAllowed()) return 1;
    var v = Number(RA.AdminCheats.speed);
    if (!(v === v) || v < 1) return 1;
    return v > 2.5 ? 2.5 : v;
  };
  Core.cheatJump = function () {
    if (pvpCheatBlocked()) return 1;
    if (!cheatAllowed()) return 1;
    var v = Number(RA.AdminCheats.jump);
    if (!(v === v) || v < 1) return 1;
    return v > 2.5 ? 2.5 : v;
  };
  function syncAdminCheatUI() {
    var btn = $('adminCheatBtn'), dr = $('adminCheatDrawer');
    var allowed = Core.canCheat() && G && G.screen === 'game' && !pvpCheatBlocked();
    if (!allowed) {
      if (dr) dr.classList.add('hidden');
      if (btn) { btn.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); }
      return;
    }
    var sv = Core.cheatSpeed(), jv = Core.cheatJump();
    if (btn) {
      btn.classList.remove('hidden');
      var anyOn = !!(Core.adminCheats.godMode || Core.adminCheats.oneShot || Core.adminCheats.infiniteAmmo || sv > 1 || jv > 1);
      btn.classList.toggle('has-on', anyOn);
      btn.setAttribute('aria-expanded', dr && !dr.classList.contains('hidden') ? 'true' : 'false');
    }
    if (!dr) return;
    var toggles = dr.querySelectorAll('[data-cheat-toggle]');
    for (var i = 0; i < toggles.length; i++) {
      var t = toggles[i], key = t.getAttribute('data-cheat-toggle');
      var on = !!Core.adminCheats[key];
      t.classList.toggle('on', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
      var lab = t.querySelector('i');
      if (lab) lab.textContent = on ? 'ON' : 'OFF';
    }
    var sp = $('cheatSpeed'), spv = $('cheatSpeedVal'), jp = $('cheatJump'), jpv = $('cheatJumpVal');
    if (sp && document.activeElement !== sp) sp.value = String(sv);
    if (spv) spv.textContent = sv.toFixed(1) + '×';
    if (jp && document.activeElement !== jp) jp.value = String(jv);
    if (jpv) jpv.textContent = jv.toFixed(1) + '×';
    var st = $('acdStatus');
    if (st) {
      var cnt = (Core.adminCheats.godMode ? 1 : 0) + (Core.adminCheats.oneShot ? 1 : 0) + (Core.adminCheats.infiniteAmmo ? 1 : 0) + (sv > 1 ? 1 : 0) + (jv > 1 ? 1 : 0);
      st.textContent = cnt ? ('ON ' + cnt) : '모두 OFF';
      st.classList.toggle('on', cnt > 0);
    }
  }
  Core.syncAdminCheatUI = syncAdminCheatUI;
  Core.openAdminCheatDrawer = function (open) {
    var dr = $('adminCheatDrawer'), btn = $('adminCheatBtn');
    if (!dr) return;
    if (open && Core.canCheat() && RA.Auth && RA.Auth.refreshProfile) { try { RA.Auth.refreshProfile(); } catch (eRp) {} }
    if (!open || !Core.canCheat() || !G || G.screen !== 'game') {
      dr.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (Core.syncCursor) Core.syncCursor();
      return;
    }
    dr.classList.remove('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    syncAdminCheatUI();
    if (Core.syncCursor) Core.syncCursor();
  };
  Core.healPlayer = function () {
    if (!Core.canCheat() || !G || !G.match || G.screen !== 'game') return false;
    var p = G.ents && G.ents[0];
    if (!p || !p.alive) return false;
    p.hp = p.maxHp || 150;
    toast('HP ' + p.hp + ' 회복');
    return true;
  };
  Core.killAllEnemies = function () {
    if (!Core.canCheat() || !G || !G.match || G.screen !== 'game' || G.state !== 'playing' || G.match.training) return 0;
    var p = G.ents && G.ents[0];
    if (!p) return 0;
    var list = G.ents.slice(), killed = 0;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || e.isPlayer || e.team !== 1 || !e.alive) continue;
      Core.damageEnt(e, Math.max(9999, (e.hp || e.maxHp || 150) + 1), p, false, p.weapon || 'ar', e.pos.x, (e.pos.y || 0) + 1.2, e.pos.z, false, false);
      if (!e.alive) killed++;
    }
    if (killed) toast('적 ' + killed + '명 즉시 처치');
    return killed;
  };
  // ---- PC (keyboard + mouse) fair-play input mode ----
  // On PC, auto-aim / aim-assist / auto-fire are STRICTLY OFF. Touch devices keep
  // the optional autofire toggle. Last input type wins (mouse/keyboard => PC mode).
  Core.isPcInput = function () {
    var b = document.body.classList;
    return b.contains('pc-input') || !b.contains('touch');
  };
  Core.pcManualOnly = function () { return Core.isPcInput(); };
  Core.isAutoFireAllowed = function () {
    return !!(G && G.save && G.save.autofire) && !Core.isPcInput();
  };
  Core.authChanged = function () {
    Core.sanitizeOpAccess();
    paintWallets();
    syncAdminCheatUI();
    if (G.tab === 'armory') renderArmory();
    else if (G.tab === 'quests') renderQuests();
    else if (G.tab === 'online') { if (RA.Online && RA.Online.refresh) { try { RA.Online.refresh(); } catch (e) {} } }
    else if (G.screen === 'lobby') renderLobby();
    if (picker.open) renderPicker();
    if (!$('modal').classList.contains('hidden') && $('modalCard').dataset.fromPause !== undefined) {
      openSettings($('modalCard').dataset.fromPause === '1');
    }
    if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons();
  };
  Core.avatar = function (kind) {
    var list = RA.AVATAR[kind + 's'], byId = RA.AVATAR[kind + 's_BY_ID'];
    if (!list) return { id: 'none', name: '기본', sub: 'NONE' };
    return (byId && byId[G.save['av_' + kind]]) || list[0];
  };
  function walletText() { return Core.canCheat() ? '∞' : String(G.save.coins); }
  function paintWallets() {
    var t = walletText();
    ['coinCount', 'coinCount2', 'coinCount3', 'coinCount4', 'coinCount5'].forEach(function (id) { var el = $(id); if (el) el.textContent = t; });
    var kt = Core.canCheat() ? '∞' : String(G.save.keys);
    ['keyCount', 'keyCount2', 'keyCount3', 'keyCount4', 'keyCount5'].forEach(function (id) { var el = $(id); if (el) el.textContent = kt; });
    document.body.classList.toggle('is-admin', Core.isAdmin());
    // v4.2 — ∞ wallet / free shop benefits also apply to logged-in subadmins (canCheat)
    document.body.classList.toggle('is-cheat', Core.canCheat());
    updateQuestBadge();
  }
  Core.paintWallets = paintWallets;

  /* ============================================================
     KEYS & UNLOCKABLE WEAPONS
     ============================================================ */
  Core.isWeaponUnlocked = function (wid) {
    // OP weapons are NEVER unlocked by keys/server saves: usable only while Core.canCheat() is true.
    if (RA.isOpWeapon && RA.isOpWeapon(wid)) return Core.opAllowed();
    if (RA.STARTER_WEAPONS.indexOf(wid) >= 0) return true;
    return !!(G && G.save && G.save.unlocked && G.save.unlocked[wid]);
  };
  // v4.2 — drop every OP weapon from equipped loadout / unlocks / live match the moment the
  // admin or subadmin role is gone (logout, account switch, demotion). Also drops the
  // admin-only 1대10 mode back to 1대1 duel.
  Core.sanitizeOpAccess = function () {
    if (!G || !G.save) return false;
    var allowed = Core.opAllowed(), changed = false, dft = defaultLoadout();
    SLOT_IDS.forEach(function (slot) {
      var wid = G.save.loadout && G.save.loadout[slot];
      if (wid && RA.isOpWeapon && RA.isOpWeapon(wid) && !allowed) { G.save.loadout[slot] = dft[slot]; changed = true; }
    });
    if (G.save.unlocked) {
      Object.keys(G.save.unlocked).forEach(function (wid) {
        if (RA.isOpWeapon && RA.isOpWeapon(wid)) { delete G.save.unlocked[wid]; changed = true; }
      });
    }
    if (RA.isOpWeapon && RA.isOpWeapon(G.save.last_weapon) && !allowed) { G.save.last_weapon = 'ar'; changed = true; }
    if (changed) {
      try { Core.storageSet('ra_loadout', JSON.stringify(G.save.loadout)); } catch (e) {}
      try { Core.storageSet('ra_unlocked_weapons', JSON.stringify(Object.keys(G.save.unlocked || {}))); } catch (e2) {}
      try { storeForKey('last_weapon').setItem('ra_last_weapon', G.save.last_weapon); } catch (e3) {}
      if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
      if (RA.FPS && RA.FPS.buildHotbar) { try { RA.FPS.buildHotbar(); } catch (e4) {} }
    }
    // live match: if the player is holding an OP weapon without permission, swap to the primary slot
    if (!allowed && G.ents && G.ents[0] && RA.isOpWeapon && RA.isOpWeapon(G.ents[0].weapon)) {
      var repl = (G.save.loadout && G.save.loadout.primary) || 'ar';
      if (RA.isOpWeapon(repl)) repl = 'ar';
      G.ents[0].weapon = repl;
      if (RA.FPS && RA.FPS.updateHotbar) { try { RA.FPS.updateHotbar(); } catch (e5) {} }
    }
    // admin-only mode 1대10: hidden & reset to 1대1 duel when no admin session remains
    if (!Core.isAdmin()) {
      if (G.sel && G.sel.mode === 'one10') { G.sel.mode = 'duel'; try { storeForKey('mode').setItem('ra_mode', 'duel'); } catch (e6) {} changed = true; }
      if (G.match && G.match.raid && G.screen === 'game') {
        try { toLobby('play'); } catch (e7) {}
      }
    }
    return changed;
  };
  /* ---- v3.6 4-slot loadout API ---- */
  Core.SLOT_IDS = SLOT_IDS;
  Core.defaultLoadout = defaultLoadout;
  Core.sanitizeLoadout = sanitizeLoadout;
  Core.slotMeta = function (slot) { return (RA.SLOT_BY_ID && RA.SLOT_BY_ID[slot]) || { id: slot, key: '', name: slot, en: '', icon: 'i-ar', def: 'ar' }; };
  Core.loadout = function () { return (G && G.save && G.save.loadout) ? G.save.loadout : defaultLoadout(); };
  Core.loadoutWeapons = function () {
    var lo = Core.loadout();
    return SLOT_IDS.map(function (slot) { return lo[slot]; });
  };
  Core.persistLoadout = function () {
    try { Core.storageSet('ra_loadout', JSON.stringify(G.save.loadout)); } catch (e) {}
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
  };
  Core.setLoadout = function (raw, opts) {
    if (!G || !G.save) return;
    G.save.loadout = sanitizeLoadout(raw, Core.isWeaponUnlocked);
    if (opts && opts.persist === false) return;
    Core.persistLoadout();
    if (RA.FPS && RA.FPS.buildHotbar) RA.FPS.buildHotbar();
    if (G.tab === 'armory') renderArmory(); else if (G.screen === 'lobby') renderLobby();
  };
  Core.equipToSlot = function (wid, silent) {
    if (!G || !G.save || !RA.WEAPONS[wid]) return false;
    if (!Core.isWeaponUnlocked(wid)) { RA.Sfx.play('deny'); toast('열쇠로 먼저 해금해야 장착할 수 있습니다'); return false; }
    var slot = RA.slotOf(wid);
    var changed = G.save.loadout[slot] !== wid;
    if (changed) { G.save.loadout[slot] = wid; Core.persistLoadout(); }
    if (RA.FPS && RA.FPS.buildHotbar) RA.FPS.buildHotbar();
    if (G.tab === 'armory') renderArmory(); else if (G.screen === 'lobby') renderLobby();
    if (!silent) {
      if (changed) { RA.Sfx.play('equip'); toast(Core.slotMeta(slot).name + ' 장착 · ' + RA.WEAPONS[wid].name); }
      else RA.Sfx.play('ui');
    }
    return true;
  };
  Core.persistKeys = function () {
    try {
      Core.storageSet('ra_keys', String(G.save.keys));
      if (G.save._keysPending) { Core.storageSet('ra_keys_starter_granted', '1'); G.save.keys_granted = 1; delete G.save._keysPending; }
    } catch (e) {}
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
  };
  Core.addKeys = function (n) {
    G.save.keys = Math.max(0, (G.save.keys || 0) + n);
    Core.persistKeys();
    paintWallets();
  };

  /* ============================================================
     v8.0 — RANK TIER BADGES · 7-DAY LOGIN STREAK · PLAYER STATS CARD
     ============================================================ */
  Core.rankBadge = function (rk, opt) {
    var r = (typeof rk === 'string') ? RA.rankById(rk) : ((rk && rk.id) ? rk : RA.RANKS[0]);
    opt = opt || {};
    return '<span class="rk-badge rk-' + r.id + (opt.size ? ' ' + opt.size : '') + (opt.name === false ? ' icononly' : '') + '" style="--rc:' + r.color + ';--rg:' + r.glow + '">' +
      '<i class="rk-ic">' + r.icon + '</i>' + (opt.name === false ? '' : '<b>' + r.name + '</b>') + '</span>';
  };
  Core.myRankId = function () {
    try {
      if (Core.isAdmin() || Core.isOwner()) return RA.RANKS[RA.RANKS.length - 1].id;
      return RA.rankFor((G && G.save ? G.save.rp : 0)).rank.id;
    } catch (e) { return RA.RANKS[0].id; }
  };
  var STREAK_REWARDS = [1, 1, 2, 2, 3, 3, 5];
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function kstToday() { var d = new Date(Date.now() + 9 * 3600 * 1000); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function kstPrev(dayStr) { var p = String(dayStr).split('-'); var d = new Date(Date.UTC(+p[0], (+p[1]) - 1, +p[2])); d.setUTCDate(d.getUTCDate() - 1); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  Core.streakState = function () {
    var today = kstToday();
    var last = Core.storageGet('ra_streak_last') || '';
    var day = parseInt(Core.storageGet('ra_streak_day') || '0', 10) || 0;
    var claimed = (last === today);
    var nextDay;
    if (claimed) nextDay = day || 1;
    else if (last && last === kstPrev(today)) nextDay = (day >= 7 ? 1 : day + 1);
    else nextDay = 1;
    return { today: today, last: last, day: day, claimed: claimed, nextDay: nextDay, reward: STREAK_REWARDS[nextDay - 1] || 1 };
  };
  Core.claimStreak = function () {
    var st = Core.streakState();
    if (st.claimed) { toast('오늘 출석 보상은 이미 받았어요!'); return false; }
    Core.storageSet('ra_streak_last', st.today);
    Core.storageSet('ra_streak_day', String(st.nextDay));
    Core.addKeys(st.reward);
    try { RA.Sfx.play('reward'); } catch (e) {}
    toast('🔥 ' + st.nextDay + '일째 출석! +' + st.reward + ' 🔑');
    renderStreak();
    if (G && G.tab === 'quests' && RA.Core && Core.questEvent) {}
    return true;
  };
  function streakHtml() {
    var st = Core.streakState();
    var doneDay = st.claimed ? st.day : st.nextDay - 1;
    var h = '<div class="stk-head"><b>🔥 7일 출석</b><em><b>' + (st.claimed ? st.day : st.nextDay) + '</b>일째</em></div><div class="stk-days">';
    for (var i = 1; i <= 7; i++) {
      var cls = i <= doneDay ? 'done' : (i === st.nextDay ? 'today' : '');
      h += '<div class="stk-day ' + cls + '"><i>' + (i <= doneDay ? '✓' : i) + '</i><span>+' + STREAK_REWARDS[i - 1] + '🔑</span></div>';
    }
    h += '</div>';
    if (st.claimed) h += '<div class="stk-claim done">오늘 출석 완료 ✓</div>';
    else h += '<button type="button" class="stk-claim" data-streak-claim="1"><span>오늘 출석 받기</span><em>+' + st.reward + ' 🔑</em></button>';
    return h;
  }
  function renderStreak() {
    ['lobbyStreak', 'questStreak'].forEach(function (id) {
      var el = $(id); if (!el) return;
      el.innerHTML = streakHtml();
      el.classList.toggle('claimed', Core.streakState().claimed);
    });
  }
  Core.renderStreak = renderStreak;
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-streak-claim]') : null;
    if (!t) return;
    ev.preventDefault();
    Core.claimStreak();
  });
  Core.trackWeaponKill = function (wid) {
    if (!wid || !RA.WEAPONS[wid] || (RA.isOpWeapon && RA.isOpWeapon(wid))) return;
    var m = {}; try { m = JSON.parse(Core.storageGet('ra_weapon_kills') || '{}') || {}; } catch (e) { m = {}; }
    m[wid] = (m[wid] || 0) + 1;
    Core.storageSet('ra_weapon_kills', JSON.stringify(m));
    var best = null, bv = 0;
    Object.keys(m).forEach(function (k) { if (m[k] > bv) { bv = m[k]; best = k; } });
    if (best && G && G.save) { G.save.fav_weapon = best; Core.saveSet('fav_weapon', best); }
  };
  Core.playerStats = function () {
    var s = (G && G.save) || {};
    var matches = s.matches || 0, wins = s.wins || 0, kills = s.kills || 0, deaths = s.deaths || 0, hs = s.hs || 0;
    var winRate = matches ? Math.round(wins / matches * 100) : 0;
    var kd = deaths > 0 ? (kills / deaths) : kills;
    var hsRate = kills ? Math.round(hs / kills * 100) : 0;
    var fav = RA.WEAPONS[s.fav_weapon] || RA.WEAPONS.ar;
    return { matches: matches, wins: wins, winRate: winRate, kd: kd, hsRate: hsRate, kills: kills, deaths: deaths, hs: hs, bestStreak: s.best_streak || 0, fav: fav };
  };
  Core.playerStatsCardHtml = function () {
    var p = Core.playerStats(), rk = displayRankInfo();
    return '<div class="pcard" id="playerStatsCard">' +
      '<div class="pc-head"><span class="pc-k">PLAYER CARD</span>' + Core.rankBadge(rk.rank) + '</div>' +
      '<div class="pc-grid">' +
        '<div class="pc-cell"><b>' + p.winRate + '%</b><span>승률</span></div>' +
        '<div class="pc-cell"><b>' + p.kd.toFixed(2) + '</b><span>K/D</span></div>' +
        '<div class="pc-cell"><b>' + p.hsRate + '%</b><span>헤드샷률</span></div>' +
        '<div class="pc-cell"><b>' + p.kills + '</b><span>총 킬</span></div>' +
        '<div class="pc-cell"><b>' + p.bestStreak + '</b><span>최고 연승</span></div>' +
        '<div class="pc-cell wide"><b>' + p.fav.name + '</b><span>최근 주력 무기</span></div>' +
      '</div></div>';
  };
  Core.unlockWeapon = function (wid) {
    var w = RA.WEAPONS[wid]; if (!w) return false;
    if (RA.isOpWeapon && RA.isOpWeapon(wid)) return false; // OP weapons cannot be bought/unlocked
    if (Core.isWeaponUnlocked(wid)) return true;
    var cost = Core.priceOf(w.keyCost || 0);
    if (!Core.canCheat()) {
      if ((G.save.keys || 0) < cost) { RA.Sfx.play('deny'); toast('열쇠가 부족합니다 · ' + (cost - (G.save.keys || 0)) + '개 더 필요'); return false; }
      G.save.keys -= cost;
    }
    G.save.unlocked[wid] = 1;
    Core.persistKeys();
    try { Core.storageSet('ra_unlocked_weapons', JSON.stringify(Object.keys(G.save.unlocked))); } catch (e) {}
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
    if (RA.FPS && RA.FPS.buildHotbar) RA.FPS.buildHotbar();
    paintWallets();
    RA.Sfx.play('unlock');
    toast('🔑 ' + w.name + ' 해금 완료!' + (Core.canCheat() ? ' (관리자 ∞ 해금)' : ''));
    return true;
  };
  /* Admin console → 🔓 내 전체 무기 즉시 해금: unlocks all 48 standard weapons on this device. */
  Core.unlockAllWeapons = function () {
    if (!G || !G.save) return 0;
    if (!(Core.canCheat() || (RA.AdminCheats && RA.AdminCheats.active === true))) return 0;
    var list = Object.keys(RA.WEAPONS || {}), n = 0;
    for (var i = 0; i < list.length; i++) {
      var wid = list[i];
      if (RA.isOpWeapon && RA.isOpWeapon(wid)) continue;
      if (!G.save.unlocked[wid]) { G.save.unlocked[wid] = 1; n++; }
    }
    try { Core.storageSet('ra_unlocked_weapons', JSON.stringify(Object.keys(G.save.unlocked || {}))); } catch (e) {}
    if (RA.Auth && RA.Auth.markDirty) { try { RA.Auth.markDirty(); } catch (e2) {} }
    if (RA.FPS && RA.FPS.buildHotbar) { try { RA.FPS.buildHotbar(); } catch (e3) {} }
    paintWallets();
    if (G.tab === 'armory') { try { renderArmory(); } catch (e4) {} }
    return n;
  };

  /* ============================================================
     v4.0 — MATCH-START 4-SLOT LOADOUT PICKER ("판마다 고르기")
     Opens before every match (1v1 · 3v3 · top-down · online · training).
     Pre-filled with ra_loadout so jumping straight in takes one tap.
     ============================================================ */
  var picker = { open: false, slot: 'primary', draft: null, ctx: null, opOnly: false };
  function pickerUnlocked(wid) { return Core.isWeaponUnlocked(wid) || (Core.canCheat() && !(RA.isOpWeapon && RA.isOpWeapon(wid))); }
  function rateText(w) {
    if (!w.interval || !isFinite(w.interval) || w.interval <= 0) return '∞';
    var v = 1 / w.interval;
    return v >= 10 ? Math.round(v) + '/s' : v.toFixed(1) + '/s';
  }
  function pickerStatChips(w) {
    var dmg = String(w.dmg) + ((w.pellets || 1) > 1 ? '×' + w.pellets : '');
    var thirdLbl, thirdVal;
    if (w.melee) { thirdLbl = '사거리'; thirdVal = Number(w.range || 0).toFixed(1) + 'm'; }
    else if (w.grenade) { thirdLbl = '범위'; thirdVal = w.annihilator ? '전체' : Number(w.radius || 0).toFixed(1) + 'm'; }
    else { thirdLbl = '탄창'; thirdVal = w.mag === Infinity ? '∞' : String(w.mag); }
    return '<span class="mlp-w-stats">' +
      '<span><i>데미지</i><b>' + dmg + '</b></span>' +
      '<span><i>연사</i><b>' + rateText(w) + '</b></span>' +
      '<span><i>' + thirdLbl + '</i><b>' + thirdVal + '</b></span>' +
    '</span>';
  }
  function pickerMetaText() {
    var sel = G.sel;
    var oc = (RA.Online && RA.Online.pendingMatch) ? RA.Online.pendingMatch : null;
    var mapId = sel.mode === 'train' ? 'training' : sel.map;
    var mapName = (RA.MAPS[mapId] && RA.MAPS[mapId].name) || '아레나';
    if (sel.mode === 'train') return '사격 훈련장 · 60초 에임 트레이닝';
    if (oc) {
      var om = oc.mode === '3v3' ? '3대3' : '1대1';
      if (oc.kind === 'room') return '온라인 방 ' + (oc.code || '') + ' · ' + om + ' · ' + mapName;
      return '온라인 1대1 도전장 · ' + (oc.targetKills ? oc.targetKills + '킬 목표 · ' : '') + mapName;
    }
    var modeName = '전투';
    if (sel.mode === 'duel') modeName = '1대1 듀얼';
    else if (sel.mode === 'team') modeName = Core.teamLabel(sel.teamSize || 3) + ' 팀전';
    else if (sel.mode === 'ffa') modeName = '개인전 FFA · 나 vs AI 5명';
    else if (sel.mode === 'boss') modeName = '메가 보스전 · 1대1 레이드';
    else if (sel.mode === 'one10') modeName = '👑 1대10 무쌍';
    else if (sel.mode === 'top') modeName = '탑뷰 아레나 · ' + Core.teamLabel(sel.topSize || 1);
    return modeName + ' · ' + mapName + ' · ' + ((RA.DIFFS[sel.diff] && RA.DIFFS[sel.diff].name) || '보통');
  }
  Core.teamLabel = function (n) { n = clamp(Math.round(n) || 1, 1, 10); return n + '대' + n; };
  function renderPicker() {
    if (!picker.open || !picker.draft) return;
    var slotsEl = $('mlpSlots'), poolEl = $('mlpPool');
    if (!slotsEl || !poolEl) return;
    var draft = picker.draft;
    var meta0 = $('mlpMeta');
    if (meta0) meta0.textContent = pickerMetaText();
    var sh = '';
    SLOT_IDS.forEach(function (slot) {
      var sm = Core.slotMeta(slot), wid = draft[slot], w = RA.WEAPONS[wid];
      sh += '<button type="button" class="mlp-slot' + (picker.slot === slot ? ' active' : '') + '" role="tab" aria-selected="' + (picker.slot === slot) + '" data-slot="' + slot + '">' +
        '<span class="mlp-slot-k">' + (sm.key || '') + '</span>' +
        '<span class="mlp-slot-name">' + (sm.name || slot) + '</span>' +
        '<span class="mlp-slot-weap"><svg class="ic"><use href="#i-' + ((w && w.icon) || sm.icon || 'ar') + '"></use></svg><b>' + ((w && w.name) || '-') + '</b></span>' +
      '</button>';
    });
    slotsEl.innerHTML = sh;
    var cur = picker.slot;
    var smCur = Core.slotMeta(cur);
    var pt = $('mlpPoolTitle');
    var canOp = Core.opAllowed();
    var weapons = RA.weaponsInSlot ? RA.weaponsInSlot(cur) : RA.WEAPON_ORDER.filter(function (wid) { return RA.slotOf(wid) === cur; });
    if (!canOp) weapons = weapons.filter(function (wid) { return !(RA.isOpWeapon && RA.isOpWeapon(wid)); });
    var opFilterBtn = $('mlpOpFilter');
    if (opFilterBtn) {
      opFilterBtn.classList.toggle('hidden', !canOp);
      opFilterBtn.classList.toggle('active', !!(canOp && picker.opOnly));
      opFilterBtn.setAttribute('aria-pressed', (canOp && picker.opOnly) ? 'true' : 'false');
    }
    var totalWeapons = weapons.length;
    if (canOp && picker.opOnly) weapons = weapons.filter(function (wid) { return RA.isOpWeapon(wid); });
    var unlockedN = 0, lockedN = 0;
    var ph = '';
    weapons.forEach(function (wid) {
      var w = RA.WEAPONS[wid]; if (!w) return;
      var unlocked = pickerUnlocked(wid);
      var sel = draft[cur] === wid;
      var isOp = !!(RA.isOpWeapon && RA.isOpWeapon(wid));
      if (unlocked) unlockedN++; else lockedN++;
      var cost = Core.priceOf(w.keyCost || 0);
      var lockHtml = unlocked ? '' : ('<span class="mlp-w-lock" aria-label="잠김 · 열쇠 ' + cost + '개"><svg class="ic"><use href="#i-lock"></use></svg><svg class="ic key"><use href="#i-key"></use></svg><b>' + cost + '</b></span>');
      var admHtml = isOp ? '<span class="mlp-w-op">👑 전용</span>' : ((Core.canCheat() && !Core.isWeaponUnlocked(wid)) ? '<span class="mlp-w-adm">ADMIN ∞</span>' : '');
      ph += '<button type="button" class="mlp-w' + (sel ? ' selected' : '') + (unlocked ? '' : ' locked') + (isOp ? ' op-weapon' : '') + '" data-w="' + wid + '" aria-pressed="' + sel + '"' + (unlocked ? '' : ' aria-disabled="true"') + '>' +
        lockHtml + admHtml +
        '<span class="mlp-w-ic"><svg class="ic"><use href="#i-' + w.icon + '"></use></svg></span>' +
        '<span class="mlp-w-name">' + w.name + '</span>' +
        pickerStatChips(w) +
      '</button>';
    });
    poolEl.innerHTML = ph;
    if (pt) pt.textContent = (smCur.key ? smCur.key + ' ' : '') + (smCur.name || cur) + ' · ' + totalWeapons + '종';
    var note = $('mlpPoolNote');
    if (note) {
      if (canOp) note.textContent = '관리자 모드 · 일반 ' + (RA.WEAPON_ORDER ? RA.WEAPON_ORDER.length : 48) + '종 + 👑 전용 ' + (RA.OP_WEAPON_ORDER ? RA.OP_WEAPON_ORDER.length : 9) + '종 선택 가능 (∞)';
      else if (lockedN > 0) note.textContent = '해금 ' + unlockedN + '종 · 잠긴 무기 ' + lockedN + '종은 열쇠로 해금';
      else note.textContent = '보유 무기 ' + unlockedN + '종 모두 선택 가능';
    }
  }
  Core.openMatchLoadout = function (opts) {
    opts = opts || {};
    if (!G || !G.save) return;
    Core.sanitizeOpAccess();
    var base = defaultLoadout();
    SLOT_IDS.forEach(function (slot) {
      var wid = G.save.loadout && G.save.loadout[slot];
      if (wid && RA.WEAPONS[wid] && RA.slotOf(wid) === slot && pickerUnlocked(wid)) base[slot] = wid;
    });
    picker.open = true; picker.slot = 'primary'; picker.draft = base; picker.ctx = { opts: opts }; picker.opOnly = false;
    renderPicker();
    var m = $('matchLoadoutModal'); if (m) m.classList.remove('hidden');
    document.body.classList.add('mlp-open');
    if (Core.syncCursor) Core.syncCursor();
    RA.Sfx.play('equip');
  };
  function closePickerUI() {
    picker.open = false; picker.ctx = null;
    var m = $('matchLoadoutModal'); if (m) m.classList.add('hidden');
    document.body.classList.remove('mlp-open');
    if (Core.syncCursor) Core.syncCursor();
  }
  Core.cancelMatchLoadout = function () {
    if (!picker.open) return;
    var ctx = picker.ctx;
    closePickerUI();
    RA.Sfx.play('ui');
    if (ctx && ctx.opts && typeof ctx.opts.onCancel === 'function') { ctx.opts.onCancel(); return; }
    if (RA.Online && RA.Online.pendingMatch && RA.Online.cancelPendingMatch) { RA.Online.cancelPendingMatch(); return; }
    if (G.screen !== 'lobby') { toLobby(G.tab === 'online' ? 'online' : 'play'); }
    else { renderLobby(); }
  };
  Core.confirmMatchLoadout = function () {
    if (!picker.open || !picker.draft) return;
    var draft = picker.draft;
    // Admin mode unlocks every standard weapon (∞): persist the unlock silently before equipping.
    // OP weapons are NEVER written to G.save.unlocked — they unlock live from Core.canCheat() only.
    if (Core.canCheat()) {
      var changedUnlock = false;
      SLOT_IDS.forEach(function (slot) {
        var wid = draft[slot];
        if (wid && RA.WEAPONS[wid] && !(RA.isOpWeapon && RA.isOpWeapon(wid)) && !Core.isWeaponUnlocked(wid)) { G.save.unlocked[wid] = 1; changedUnlock = true; }
      });
      if (changedUnlock) {
        try { Core.storageSet('ra_unlocked_weapons', JSON.stringify(Object.keys(G.save.unlocked))); } catch (e) {}
        if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
      }
    }
    // Persist the chosen 4-slot loadout (ra_loadout + account sync) — next match defaults to it,
    // but the picker still pops up every single match ("판마다 고르기").
    Core.setLoadout(draft, { persist: true });
    var ctx = picker.ctx;
    closePickerUI();
    RA.Sfx.play('go');
    if (ctx && ctx.opts && typeof ctx.opts.onConfirm === 'function') { ctx.opts.onConfirm(); return; }
    Core.startMatch({ fromPicker: true });
  };
  Core.pickerState = function () {
    return { open: picker.open, slot: picker.slot, draft: picker.draft ? JSON.parse(JSON.stringify(picker.draft)) : null };
  };
  Core.isPickerOpen = function () { return !!picker.open; };

  // v6.0 — reload/restore never strips the owner's OP weapons: loadSave() sanitizes OP at boot
  // (before the Supa owner session is restored asynchronously), so the moment an owner session
  // becomes active we re-apply any OP weapons stored in the raw ra_loadout.
  Core.restoreOwnerLoadout = function () {
    if (!G || !G.save) return false;
    if (!Core.opAllowed()) return false;
    var raw = Core._bootRawLoadout || null;
    if (!raw) { try { raw = JSON.parse(Core.storageGet('ra_loadout') || 'null'); } catch (e) { raw = null; } }
    var changed = false;
    if (raw && typeof raw === 'object') {
      SLOT_IDS.forEach(function (slot) {
        var wid = raw[slot];
        if (typeof wid === 'string' && RA.WEAPONS[wid] && RA.slotOf(wid) === slot && RA.isOpWeapon && RA.isOpWeapon(wid) && G.save.loadout[slot] !== wid) {
          G.save.loadout[slot] = wid; changed = true;
        }
      });
    }
    if (changed) {
      try { Core.storageSet('ra_loadout', JSON.stringify(G.save.loadout)); } catch (e2) {}
      if (RA.FPS && RA.FPS.buildHotbar) { try { RA.FPS.buildHotbar(); } catch (e3) {} }
    }
    return changed;
  };
  // v6.0 — between rounds (roundend / countdown / pause) the player may swap all 4 loadout slots.
  // Opens the same compact 4-slot picker; confirming applies to the live match immediately and is
  // broadcast to PvP peers through the existing pos packet (w: p.weapon).
  Core.openIntermissionLoadout = function () {
    if (!G || !G.match || G.screen !== 'game') return;
    if (picker.open) return;
    if (!G.topdown && RA.FPS && RA.FPS.clearInput) { try { RA.FPS.clearInput(); } catch (e0) {} }
    Core.openMatchLoadout({
      intermission: true,
      onConfirm: function () {
        Core.applyLoadoutToMatch();
        try { toast('🔫 무기 교체 완료 · 다음 라운드 적용!'); } catch (e1) {}
      },
      onCancel: function () { /* stay in the match */ }
    });
    var t = $('mlpTitle'); if (t) t.textContent = '🔫 무기 바꾸기 · 다음 라운드';
    var b = $('mlpConfirm'); if (b && b.querySelector('span')) b.querySelector('span').textContent = '무기 적용!';
  };
  Core.applyLoadoutToMatch = function () {
    if (!G || !G.save || !G.ents || !G.ents[0]) return;
    if (RA.FPS && RA.FPS.buildHotbar) { try { RA.FPS.buildHotbar(); } catch (e0) {} }
    if (G.topdown) return;
    var p = G.ents[0], list = Core.loadoutWeapons();
    if (p.ammo) {
      list.forEach(function (wid) { var w = RA.WEAPONS[wid]; if (w && !w.melee && !w.grenade && p.ammo[wid] == null) p.ammo[wid] = w.mag; });
    }
    var uw0 = RA.WEAPONS[list[3]];
    if (uw0 && uw0.grenadeCount) p.grenades = Math.max(p.grenades || 0, uw0.grenadeCount);
    if (list.indexOf(p.weapon) < 0) {
      if (RA.FPS && RA.FPS.setWeapon) RA.FPS.setWeapon(list[0], true);
      else p.weapon = list[0];
    }
    if (RA.FPS && RA.FPS.updateHotbar) { try { RA.FPS.updateHotbar(); } catch (e2) {} }
  };

  /* ============================================================
     QUESTS (daily + milestones, persisted under ra_quests)
     ============================================================ */
  var QUESTS_DAILY = [
    { id: 'd_kill5', icon: 'i-target', color: 'red', title: '적 5명 처치', goal: 5, pickles: 0, keys: 1, event: 'kill' },
    { id: 'd_hs3', icon: 'i-bolt', color: 'blue', title: '헤드샷 3회', goal: 3, pickles: 0, keys: 1, event: 'headshot' },
    { id: 'd_backstab', icon: 'i-knife', color: 'purple', title: '칼찌(뒤치기) 1회', goal: 1, pickles: 0, keys: 1, event: 'backstab' },
    { id: 'd_win', icon: 'i-crown', color: '', title: '1대1 또는 3대3 1승', goal: 1, pickles: 0, keys: 1, event: 'win' },
    { id: 'd_pad5', icon: 'i-bolt', color: 'green', title: '점프패드 5회 사용', goal: 5, pickles: 0, keys: 1, event: 'pad' },
    { id: 'd_weap3', icon: 'i-store', color: 'blue', title: '무기 3종 이상 사용하기', goal: 3, pickles: 0, keys: 1, event: 'weapon' },
    /* v17.0 — 3 new daily quests (play 3 matches · 10 kills · lobby emote / parkour) */
    { id: 'd_play3', icon: 'i-play', color: 'blue', title: '3판 플레이', goal: 3, pickles: 0, keys: 1, event: 'play' },
    { id: 'd_kill10', icon: 'i-target', color: 'red', title: '10킬 달성', goal: 10, pickles: 0, keys: 1, event: 'kill' },
    { id: 'd_lobby', icon: 'i-bolt', color: 'green', title: '로비 이모트 · 파쿠르 체험', goal: 1, pickles: 0, keys: 1, event: 'lobby' }
  ];
  var QUESTS_MILES = [
    { id: 'm_train15', icon: 'm-train', color: 'green', title: '사격 훈련장 15점 달성', goal: 15, pickles: 0, keys: 2, event: 'train' },
    { id: 'm_maps4', icon: 'i-home', color: 'blue', title: '서로 다른 맵 4곳 플레이', goal: 4, pickles: 0, keys: 2, event: 'map' },
    { id: 'm_kill25', icon: 'i-target', color: 'red', title: '적 25명 처치', goal: 25, pickles: 0, keys: 2, event: 'kill' },
    { id: 'm_buy1', icon: 'i-store', color: '', title: '스킨 또는 아바타 1개 구매', goal: 1, pickles: 0, keys: 2, event: 'purchase' }
  ];
  /* v18.0 — weekly quests (3 goals, reset every Monday 00:00 local) · Keys only — no Riva */
  var QUESTS_WEEKLY = [
    { id: 'w_play20', icon: 'i-play', color: 'blue', title: '이번 주 20판 플레이', goal: 20, pickles: 0, keys: 2, event: 'play' },
    { id: 'w_kill100', icon: 'i-target', color: 'red', title: '이번 주 100킬 달성', goal: 100, pickles: 0, keys: 3, event: 'kill' },
    { id: 'w_win10', icon: 'i-crown', color: '', title: '이번 주 10승 달성', goal: 10, pickles: 0, keys: 3, event: 'win' }
  ];
  /* ============================================================
     v17.0/v19.0 — ACHIEVEMENTS (16 cumulative badges since v19.0, localStorage ra_achv_v1)
     Every unlock pays Keys (🔑) only — never Riva (💠 stays admin-granted).
     ============================================================ */
  var ACHIEVEMENTS = [
    { id: 'a_firstwin', ic: '🏆', title: '첫 승리', desc: '1대1 · 팀전에서 첫 승리를 거두기', goal: 1, keys: 2, ev: 'win' },
    { id: 'a_kill10', ic: '🎯', title: '킬 10', desc: '누적 10명 처치', goal: 10, keys: 2, ev: 'kill' },
    { id: 'a_kill50', ic: '💀', title: '킬 50', desc: '누적 50명 처치', goal: 50, keys: 3, ev: 'kill' },
    { id: 'a_streak5', ic: '🔥', title: '5연승', desc: '5판 연속 승리', goal: 5, keys: 3, ev: 'streak' },
    { id: 'a_parkour', ic: '🏃', title: '파쿠르 정복', desc: '3D 로비 파쿠르 8단 정상에 오르기', goal: 1, keys: 2, ev: 'parkour' },
    { id: 'a_avatar', ic: '🎨', title: '아바타 꾸미기', desc: '아바타 스튜디오에서 코디를 완성하기', goal: 1, keys: 1, ev: 'avatar' },
    { id: 'a_train15', ic: '⏱️', title: '사격 훈련 15점', desc: '60초 훈련장에서 15점 이상 획득', goal: 15, keys: 2, ev: 'train' },
    { id: 'a_combo5', ic: '⚡', title: '5킬 콤보', desc: '한 판에서 5연속 처치 달성', goal: 5, keys: 2, ev: 'combo' },
    { id: 'a_maptour', ic: '🗺️', title: '맵 투어', desc: '서로 다른 맵 10곳 플레이', goal: 10, keys: 3, ev: 'map' },
    { id: 'a_play10', ic: '🎮', title: '10판 플레이', desc: '매치 10판 완료', goal: 10, keys: 2, ev: 'play' },
    { id: 'a_emote', ic: '🕺', title: '이모트 마스터', desc: '로비 이모트 4종 모두 사용', goal: 4, keys: 2, ev: 'emote' },
    { id: 'a_hs10', ic: '🎯', title: '헤드샷 10', desc: '누적 헤드샷 10회', goal: 10, keys: 2, ev: 'headshot' },
    /* v19.0 — 4 new badges → 16 total (Keys only, never Riva) */
    { id: 'a_pioneer', ic: '🧊', title: '빙하·도장 개척자', desc: '신규 맵 빙하 수정 동굴 · 사이버 도장 모두 플레이', goal: 2, keys: 2, ev: 'newmap' },
    { id: 'a_smode', ic: '🎮', title: '특수 모드 매니아', desc: '특수 모드 5종 중 3종 이상 플레이', goal: 3, keys: 3, ev: 'smode' },
    { id: 'a_weekly', ic: '📅', title: '주간 퀘스트 완료', desc: '주간 퀘스트 보상을 1회 수령', goal: 1, keys: 2, ev: 'weekly' },
    { id: 'a_kill100', ic: '☠️', title: '킬 100', desc: '누적 100명 처치', goal: 100, keys: 3, ev: 'kill' }
  ];
  function blankAchv() { return { p: {}, u: {}, maps: [], emotes: [], newmaps: [], smodes: [] }; }
  function loadAchv() {
    var a = null; try { a = JSON.parse(Core.storageGet('ra_achv_v1') || 'null'); } catch (e) { a = null; }
    if (!a || typeof a !== 'object') a = blankAchv();
    if (!a.p || typeof a.p !== 'object') a.p = {};
    if (!a.u || typeof a.u !== 'object') a.u = {};
    if (!Array.isArray(a.maps)) a.maps = [];
    if (!Array.isArray(a.emotes)) a.emotes = [];
    if (!Array.isArray(a.newmaps)) a.newmaps = [];
    if (!Array.isArray(a.smodes)) a.smodes = [];
    return a;
  }
  function saveAchv() { try { Core.storageSet('ra_achv_v1', JSON.stringify(G.achv)); } catch (e) {} }
  function achvDef(id) { for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i]; return null; }
  Core.achvList = function () { return ACHIEVEMENTS; };
  Core.achvState = function () {
    if (!G.achv) G.achv = loadAchv();
    var a = G.achv, out = { unlocked: [], progress: {}, count: 0, total: ACHIEVEMENTS.length, maps: a.maps.slice(), emotes: a.emotes.slice(), newmaps: a.newmaps.slice(), smodes: a.smodes.slice() };
    ACHIEVEMENTS.forEach(function (d) {
      if (a.u[d.id]) { out.unlocked.push(d.id); out.count++; out.progress[d.id] = d.goal; }
      else out.progress[d.id] = Math.min(d.goal, a.p[d.id] || 0);
    });
    return out;
  };
  function refreshAchvUI() {
    if (G && G.tab === 'quests') { try { renderAchv(); } catch (e0) {} }
    try { renderAchvStrip(); } catch (e1) {}
  }
  function achvUnlock(d) {
    var a = G.achv; if (!a || a.u[d.id]) return;
    a.u[d.id] = Date.now();
    saveAchv();
    if (d.keys) { try { Core.addKeys(d.keys); } catch (e0) {} }
    try { RA.Sfx.play('reward'); } catch (e1) {}
    try { toast('🏅 업적 해금! ' + d.ic + ' ' + d.title + (d.keys ? ' · +' + d.keys + ' 🔑' : '')); } catch (e2) {}
    refreshAchvUI();
  }
  function achvBump(id, val, mode) {
    var a = G.achv; if (!a) return;
    var d = achvDef(id); if (!d || a.u[id]) return;
    var p0 = a.p[id] || 0, p1;
    if (mode === 'max') p1 = Math.max(p0, Math.min(d.goal, val == null ? 0 : val));
    else p1 = Math.min(d.goal, p0 + (val == null ? 1 : val));
    if (p1 === p0) return;
    a.p[id] = p1; saveAchv();
    if (p0 < d.goal && p1 >= d.goal) achvUnlock(d);
  }
  function achvEvent(type, val) {
    if (!G) return;
    if (!G.achv) G.achv = loadAchv();
    var a = G.achv;
    if (type === 'kill') { achvBump('a_kill10', val || 1); achvBump('a_kill50', val || 1); achvBump('a_kill100', val || 1); }
    else if (type === 'headshot') achvBump('a_hs10', val || 1);
    else if (type === 'win') achvBump('a_firstwin', 1, 'max');
    else if (type === 'streak') achvBump('a_streak5', val || 0, 'max');
    else if (type === 'parkour') achvBump('a_parkour', 1, 'max');
    else if (type === 'avatar') achvBump('a_avatar', 1, 'max');
    else if (type === 'train') achvBump('a_train15', val || 0, 'max');
    else if (type === 'combo') achvBump('a_combo5', val || 0, 'max');
    else if (type === 'play') achvBump('a_play10', val || 1);
    else if (type === 'map' && val) {
      if (a.maps.indexOf(val) < 0) { a.maps.push(val); saveAchv(); achvBump('a_maptour', a.maps.length, 'max'); }
      /* v19.0 — pioneer badge: both new v18.0 maps (glacier · cyberdojo) played */
      if (val === 'glacier' || val === 'cyberdojo') {
        if (a.newmaps.indexOf(val) < 0) { a.newmaps.push(val); saveAchv(); achvBump('a_pioneer', a.newmaps.length, 'max'); }
      }
    } else if (type === 'smode' && val) {
      /* v19.0 — special-mode maniac: play 3 different special modes out of 5 */
      if (a.smodes.indexOf(val) < 0) { a.smodes.push(val); saveAchv(); achvBump('a_smode', a.smodes.length, 'max'); }
    } else if (type === 'weekly') {
      /* v19.0 — weekly quest reward claimed */
      achvBump('a_weekly', 1, 'max');
    } else if (type === 'emote' && val) {
      if (a.emotes.indexOf(val) < 0) { a.emotes.push(val); saveAchv(); achvBump('a_emote', a.emotes.length, 'max'); }
    }
  }
  Core.achvEvent = achvEvent;
  function renderAchv() {
    var el = $('achvGrid'); if (!el) return;
    if (!G.achv) G.achv = loadAchv();
    var a = G.achv, h = '', unlocked = 0;
    ACHIEVEMENTS.forEach(function (d) {
      var on = !!a.u[d.id], p = on ? d.goal : Math.min(d.goal, a.p[d.id] || 0);
      if (on) unlocked++;
      var pct = Math.round(Math.min(1, p / d.goal) * 100);
      h += '<div class="achv-card' + (on ? ' unlocked' : '') + '" data-achv="' + d.id + '">' +
        '<div class="achv-ic">' + d.ic + '</div>' +
        '<div class="achv-main"><b>' + d.title + '</b><em>' + d.desc + '</em>' +
        '<div class="achv-bar"><i style="width:' + pct + '%"></i></div>' +
        '<span class="achv-prog">' + (on ? '🏅 해금 완료' : (p + ' / ' + d.goal)) + ' · 🔑 +' + d.keys + '</span></div></div>';
    });
    el.innerHTML = h;
    var ce = $('achvCount'); if (ce) ce.textContent = unlocked + ' / ' + ACHIEVEMENTS.length + ' · ACHIEVEMENTS';
  }
  function renderAchvStrip() {
    var el = $('onlineAchv'); if (!el) return;
    if (!G.achv) G.achv = loadAchv();
    var a = G.achv, n = 0, h = '<div class="oachv-head"><b>🏅 내 업적 배지</b><span id="oachvN"></span></div><div class="oachv-row">';
    ACHIEVEMENTS.forEach(function (d) {
      var on = !!a.u[d.id]; if (on) n++;
      h += '<span class="oachv' + (on ? ' on' : '') + '" data-oachv="' + d.id + '" title="' + d.title + ' · 🔑 +' + d.keys + '">' + d.ic + '</span>';
    });
    h += '</div>';
    el.innerHTML = h;
    var c = $('oachvN'); if (c) c.textContent = n + ' / ' + ACHIEVEMENTS.length;
  }
  Core.renderAchv = renderAchv;

  function todayStr() { var d = new Date(); function p2(n) { return n < 10 ? '0' + n : '' + n; } return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  /* v18.0 — weekly reset key: the Monday (local) of the current week, e.g. '2026-12-28' */
  function weekKeyStr() {
    var d = new Date(); var dow = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - dow);
    function p2(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  Core.weekKey = weekKeyStr;
  function blankQuests() {
    var q = { date: todayStr(), week: weekKeyStr(), daily: {}, weekly: {}, miles: {}, maps: [], weapons: [], rangeKeyDate: '' };
    QUESTS_DAILY.forEach(function (d) { q.daily[d.id] = { p: 0, claimed: 0 }; });
    QUESTS_WEEKLY.forEach(function (d) { q.weekly[d.id] = { p: 0, claimed: 0 }; });
    QUESTS_MILES.forEach(function (d) { q.miles[d.id] = { p: 0, claimed: 0 }; });
    return q;
  }
  function loadQuests() {
    var q = null;
    try { q = JSON.parse(Core.storageGet('ra_quests') || 'null'); } catch (e) { q = null; }
    if (!q || typeof q !== 'object') q = blankQuests();
    if (!q.daily) q.daily = {}; if (!q.miles) q.miles = {}; if (!q.weekly) q.weekly = {};
    if (!Array.isArray(q.maps)) q.maps = []; if (!Array.isArray(q.weapons)) q.weapons = [];
    QUESTS_DAILY.forEach(function (d) { if (!q.daily[d.id]) q.daily[d.id] = { p: 0, claimed: 0 }; });
    QUESTS_WEEKLY.forEach(function (d) { if (!q.weekly[d.id]) q.weekly[d.id] = { p: 0, claimed: 0 }; });
    QUESTS_MILES.forEach(function (d) { if (!q.miles[d.id]) q.miles[d.id] = { p: 0, claimed: 0 }; });
    if (q.date !== todayStr()) { // daily reset on local calendar day change (saved only on next progress/claim)
      q.date = todayStr();
      QUESTS_DAILY.forEach(function (d) { q.daily[d.id] = { p: 0, claimed: 0 }; });
      q.weapons = [];
    }
    var wk = weekKeyStr();
    if (q.week !== wk) { // weekly reset every Monday 00:00 local
      q.week = wk;
      QUESTS_WEEKLY.forEach(function (d) { q.weekly[d.id] = { p: 0, claimed: 0 }; });
    }
    return q;
  }
  function saveQuests() {
    try { Core.storageSet('ra_quests', JSON.stringify(G.quests)); } catch (e) {}
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
  }
  function questDef(id) {
    for (var i = 0; i < QUESTS_DAILY.length; i++) if (QUESTS_DAILY[i].id === id) return { def: QUESTS_DAILY[i], st: G.quests.daily[id], kind: 'daily' };
    for (var w = 0; w < QUESTS_WEEKLY.length; w++) if (QUESTS_WEEKLY[w].id === id) return { def: QUESTS_WEEKLY[w], st: G.quests.weekly[id], kind: 'weekly' };
    for (var j = 0; j < QUESTS_MILES.length; j++) if (QUESTS_MILES[j].id === id) return { def: QUESTS_MILES[j], st: G.quests.miles[id], kind: 'miles' };
    return null;
  }
  function bumpQuest(id, val, mode) {
    var qd = questDef(id); if (!qd || !qd.st) return false;
    var goal = qd.def.goal, p0 = qd.st.p || 0, p1;
    if (mode === 'max') p1 = Math.max(p0, Math.min(goal, val));
    else p1 = Math.min(goal, p0 + val);
    if (p1 === p0) return false;
    qd.st.p = p1;
    if (p0 < goal && p1 >= goal) RA.Sfx.play('quest', 0.8);
    return true;
  }
  Core.questEvent = function (type, val) {
    try { achvEvent(type, val); } catch (eA) {}
    if (!G || !G.quests) return;
    var q = G.quests, changed = false;
    if (type === 'kill') { changed = bumpQuest('d_kill5', val || 1) || changed; changed = bumpQuest('d_kill10', val || 1) || changed; changed = bumpQuest('m_kill25', val || 1) || changed; changed = bumpQuest('w_kill100', val || 1) || changed; }
    else if (type === 'play') { changed = bumpQuest('d_play3', val || 1) || changed; changed = bumpQuest('w_play20', val || 1) || changed; }
    else if (type === 'lobby') changed = bumpQuest('d_lobby', 1, 'max') || changed;
    else if (type === 'headshot') changed = bumpQuest('d_hs3', val || 1) || changed;
    else if (type === 'backstab') changed = bumpQuest('d_backstab', 1, 'max') || changed;
    else if (type === 'win') { changed = bumpQuest('d_win', 1, 'max') || changed; changed = bumpQuest('w_win10', val || 1) || changed; }
    else if (type === 'pad') changed = bumpQuest('d_pad5', val || 1) || changed;
    else if (type === 'weapon' && val) {
      if (q.weapons.indexOf(val) < 0) { q.weapons.push(val); changed = true; bumpQuest('d_weap3', q.weapons.length, 'max'); }
    }
    else if (type === 'map' && val) {
      if (q.maps.indexOf(val) < 0) { q.maps.push(val); changed = true; bumpQuest('m_maps4', q.maps.length, 'max'); }
    }
    else if (type === 'train') changed = bumpQuest('m_train15', val || 0, 'max') || changed;
    else if (type === 'purchase') changed = bumpQuest('m_buy1', 1, 'max') || changed;
    if (changed) { saveQuests(); refreshQuestUI(); }
  };
  try {
    window.addEventListener('ra:emote', function (ev) {
      var id = ev && ev.detail ? ev.detail.id : '';
      if (!id) return;
      Core.questEvent('lobby', 'emote');
      Core.questEvent('emote', id);
    });
  } catch (eEm) {}
  Core.questReadyCount = function () {
    if (!G || !G.quests) return 0;
    var n = 0;
    QUESTS_DAILY.forEach(function (d) { var st = G.quests.daily[d.id]; if (st && !st.claimed && st.p >= d.goal) n++; });
    QUESTS_WEEKLY.forEach(function (d) { var st = G.quests.weekly[d.id]; if (st && !st.claimed && st.p >= d.goal) n++; });
    QUESTS_MILES.forEach(function (d) { var st = G.quests.miles[d.id]; if (st && !st.claimed && st.p >= d.goal) n++; });
    return n;
  };
  Core.claimQuest = function (id) {
    var qd = questDef(id); if (!qd || !qd.st) return false;
    var d = qd.def, st = qd.st;
    if (st.claimed) return false;
    if ((st.p || 0) < d.goal) { RA.Sfx.play('deny'); return false; }
    st.claimed = 1;
    // v3.5 economy: quests reward Keys ONLY — never free Pickles.
    Core.addKeys(d.keys || 0);
    saveQuests();
    RA.Sfx.play('reward');
    toast('퀘스트 보상 수령! +' + (d.keys || 0) + ' 🔑');
    if (qd.kind === 'weekly') { try { achvEvent('weekly', 1); } catch (eAw) {} }
    refreshQuestUI();
    return true;
  };
  function updateQuestBadge() {
    if (!G || !G.quests) return;
    var el = $('questBadge'); if (!el) return;
    var n = Core.questReadyCount();
    el.textContent = n > 99 ? '99+' : String(n);
    el.classList.toggle('hidden', n <= 0);
  }
  function refreshQuestUI() {
    updateQuestBadge();
    if (G && G.tab === 'quests') renderQuests();
  }
  function renderQuests() {
    if (!G || !G.quests) return;
    paintWallets();
    var dailyEl = $('questDaily'), milesEl = $('questMiles'), weeklyEl = $('questWeekly');
    if (!dailyEl || !milesEl) return;
    function cardHtml(d, st) {
      var done = (st.p || 0) >= d.goal, claimed = !!st.claimed;
      var pct = clamp((st.p || 0) / d.goal * 100, 0, 100).toFixed(0);
      var cls = 'quest-card' + (claimed ? ' claimed' : (done ? ' ready' : ''));
      var iconCls = 'qc-icon' + (d.color ? ' ' + d.color : '');
      var btn = claimed ? '<div class="qc-claim"><b>완료!</b></div>'
        : (done ? '<div class="qc-claim" data-claim="' + d.id + '"><b>보상 받기</b></div>'
          : '<div class="qc-claim"><b>' + Math.min(st.p || 0, d.goal) + ' / ' + d.goal + '</b></div>');
      return '<div class="' + cls + '" data-qid="' + d.id + '">' +
        '<div class="' + iconCls + '"><svg class="ic"><use href="#' + d.icon + '"></use></svg></div>' +
        '<div class="qc-main"><div class="qc-title"><b>' + d.title + '</b><span class="qc-prog-txt">' + Math.min(st.p || 0, d.goal) + ' / ' + d.goal + '</span></div>' +
        '<div class="qc-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="qc-rewards"><span class="qc-rw key"><svg class="ic"><use href="#i-key"></use></svg>+' + (d.keys || 0) + ' 🔑</span></div></div>' + btn + '</div>';
    }
    var h = '', dailyDone = 0;
    QUESTS_DAILY.forEach(function (d) { var st = G.quests.daily[d.id]; if (st.claimed) dailyDone++; h += cardHtml(d, st); });
    dailyEl.innerHTML = h;
    h = '';
    QUESTS_MILES.forEach(function (d) { h += cardHtml(d, G.quests.miles[d.id]); });
    milesEl.innerHTML = h;
    var weeklyDone = 0;
    if (weeklyEl) {
      h = '';
      QUESTS_WEEKLY.forEach(function (d) { var st = G.quests.weekly[d.id] || { p: 0, claimed: 0 }; if (st.claimed) weeklyDone++; h += cardHtml(d, st); });
      weeklyEl.innerHTML = h;
    }
    var dde = $('questDailyDone'); if (dde) dde.textContent = dailyDone + ' / ' + QUESTS_DAILY.length;
    var wde = $('questWeeklyDone'); if (wde) wde.textContent = weeklyDone + ' / ' + QUESTS_WEEKLY.length;
    var qwr = $('questWeeklyReset'); if (qwr) qwr.textContent = 'WEEKLY · ' + G.quests.week + ' · MON 00:00 RESET';
    var qrc = $('questReadyCount'); if (qrc) qrc.textContent = String(Core.questReadyCount());
    var qdr = $('questDailyReset'); if (qdr) qdr.textContent = 'DAILY · ' + G.quests.date + ' · 00:00 RESET';
    renderStreak();
    renderAchv(); // v17.0 — achievement badges (16 since v19.0) under the daily/milestone panels
  }
  Core.renderQuests = renderQuests;

  /* ============================================================
     PHYSICS / RAYCAST / NAV HELPERS
     ============================================================ */
  function circleRect(cx, cz, radius, b) {
    var nx = clamp(cx, b.x - b.w / 2, b.x + b.w / 2), nz = clamp(cz, b.z - b.d / 2, b.z + b.d / 2);
    var dx = cx - nx, dz = cz - nz;
    return dx * dx + dz * dz < radius * radius;
  }
  Core.moveXZ = function (map, pos, dx, dz, radius, height, feetY, stepH) {
    var boxes = map.boxes, i, b;
    if (dx) {
      pos.x += dx;
      for (i = 0; i < boxes.length; i++) {
        b = boxes[i];
        if (b.y + b.h > feetY + stepH && b.y < feetY + height && circleRect(pos.x, pos.z, radius, b)) { pos.x -= dx; break; }
      }
    }
    if (dz) {
      pos.z += dz;
      for (i = 0; i < boxes.length; i++) {
        b = boxes[i];
        if (b.y + b.h > feetY + stepH && b.y < feetY + height && circleRect(pos.x, pos.z, radius, b)) { pos.z -= dz; break; }
      }
    }
  };
  Core.supportAt = function (map, x, z, maxY) {
    var boxes = map.boxes, best = (map && map.voidFall) ? -999 : 0, i, b, top;
    for (i = 0; i < boxes.length; i++) {
      b = boxes[i]; top = b.y + b.h;
      if (top <= best || top > maxY) continue;
      if (Math.abs(x - b.x) <= b.w / 2 + 0.26 && Math.abs(z - b.z) <= b.d / 2 + 0.26) best = top;
    }
    return best;
  };
  function rayAABB(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
    var tmin = 0.0001, tmax = 1e9, t1, t2, tt;
    if (Math.abs(dx) < 1e-8) { if (ox < x0 || ox > x1) return -1; }
    else { t1 = (x0 - ox) / dx; t2 = (x1 - ox) / dx; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return -1; }
    if (Math.abs(dy) < 1e-8) { if (oy < y0 || oy > y1) return -1; }
    else { t1 = (y0 - oy) / dy; t2 = (y1 - oy) / dy; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return -1; }
    if (Math.abs(dz) < 1e-8) { if (oz < z0 || oz > z1) return -1; }
    else { t1 = (z0 - oz) / dz; t2 = (z1 - oz) / dz; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return -1; }
    return tmin > 0.0001 ? tmin : -1;
  }
  Core.raycastWorld = function (map, ox, oy, oz, dx, dy, dz, maxT) {
    var boxes = map.boxes, best = maxT, hit = null, i, b, t;
    for (i = 0; i < boxes.length; i++) {
      b = boxes[i];
      t = rayAABB(ox, oy, oz, dx, dy, dz, b.x - b.w / 2, b.y, b.z - b.d / 2, b.x + b.w / 2, b.y + b.h, b.z + b.d / 2);
      if (t > 0 && t < best) { best = t; hit = { t: t, box: b }; }
    }
    return hit;
  };
  Core.hasLOS = function (map, ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az;
    var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 0.05) return true;
    return !Core.raycastWorld(map, ax, ay, az, dx / d, dy / d, dz / d, d - 0.15);
  };
  Core.rayEnt = function (e, ox, oy, oz, dx, dy, dz) {
    var px = e.pos.x, py = e.pos.y, pz = e.pos.z;
    var S = e.boss ? 2.4 : 1; // v5.0 — MEGA BOSS hitbox scaled to its 2.4x model
    var tb = rayAABB(ox, oy, oz, dx, dy, dz, px - 0.42 * S, py, pz - 0.42 * S, px + 0.42 * S, py + 1.46 * S, pz + 0.42 * S);
    var th = rayAABB(ox, oy, oz, dx, dy, dz, px - 0.25 * S, py + 1.46 * S, pz - 0.25 * S, px + 0.25 * S, py + 1.92 * S, pz + 0.25 * S);
    var best = -1, head = false;
    if (th > 0) { best = th; head = true; }
    if (tb > 0 && (best < 0 || tb < best)) { best = tb; head = false; }
    return best > 0 ? { t: best, head: head } : null;
  };
  Core.rayTarget = function (tg, ox, oy, oz, dx, dy, dz) {
    var tb = rayAABB(ox, oy, oz, dx, dy, dz, tg.x - 0.42, 0, tg.z - 0.42, tg.x + 0.42, 1.46, tg.z + 0.42);
    var th = rayAABB(ox, oy, oz, dx, dy, dz, tg.x - 0.25, 1.46, tg.z - 0.25, tg.x + 0.25, 1.92, tg.z + 0.25);
    var best = -1, head = false;
    if (th > 0) { best = th; head = true; }
    if (tb > 0 && (best < 0 || tb < best)) { best = tb; head = false; }
    return best > 0 ? { t: best, head: head } : null;
  };
  Core.pointSolid = function (map, x, y, z, r) {
    var boxes = map.boxes, i, b;
    for (i = 0; i < boxes.length; i++) {
      b = boxes[i];
      if (b.h <= 0.25) continue;
      if (x > b.x - b.w / 2 - r && x < b.x + b.w / 2 + r && z > b.z - b.d / 2 - r && z < b.z + b.d / 2 + r && y - r < b.y + b.h && y + r > b.y) return true;
    }
    return false;
  };

  // ---- navigation grid & A* ----
  function buildNav(map) {
    if (map._nav) return map._nav;
    var half = Math.min(map.half, 56); // v6.0 — 1.5~2× bigger maps (Crossroads 104×104, half 52) keep full bot pathfinding
    var N = Math.floor(half * 2);
    var grid = new Uint8Array(N * N);
    var boxes = map.boxes;
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var x = -half + i + 0.5, z = -half + j + 0.5;
      var blocked = Math.abs(x) > half - 1.5 || Math.abs(z) > half - 1.5;
      if (!blocked && map.navWalk) {
        // v8.0 — floating-island maps (e.g. skycastle): only explicit walk rects are walkable ground
        blocked = true;
        for (var nw = 0; nw < map.navWalk.length; nw++) {
          var rw = map.navWalk[nw];
          if (Math.abs(x - rw.x) <= rw.w / 2 - 0.4 && Math.abs(z - rw.z) <= rw.d / 2 - 0.4) { blocked = false; break; }
        }
      }
      if (!blocked) {
        for (var k = 0; k < boxes.length; k++) {
          var b = boxes[k];
          if (b.h <= 0.25) continue;
          if (b.y + b.h > 0.56 && b.y < 1.3 && Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.d / 2 + 0.5) { blocked = true; break; }
        }
      }
      grid[j * N + i] = blocked ? 1 : 0;
    }
    map._nav = { N: N, half: half, grid: grid };
    return map._nav;
  }
  function cellOf(nav, x, z) { return [clamp(Math.floor(x + nav.half), 0, nav.N - 1), clamp(Math.floor(z + nav.half), 0, nav.N - 1)]; }
  function nearestFree(nav, ix, iz) {
    if (!nav.grid[iz * nav.N + ix]) return ix + iz * nav.N;
    for (var r = 1; r < 12; r++) {
      var best = -1, bd = 1e9;
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        var x = ix + dx, z = iz + dz;
        if (x < 0 || z < 0 || x >= nav.N || z >= nav.N) continue;
        if (!nav.grid[z * nav.N + x]) { var d = dx * dx + dz * dz; if (d < bd) { bd = d; best = z * nav.N + x; } }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  function gridWalk(nav, fromIdx, to) {
    var N = nav.N, grid = nav.grid;
    var x0 = fromIdx % N, z0 = Math.floor(fromIdx / N);
    var x1 = clamp(Math.floor(to.x + nav.half), 0, N - 1), z1 = clamp(Math.floor(to.z + nav.half), 0, N - 1);
    var steps = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2 + 1;
    if (!steps) return true;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var fx = x0 + 0.5 + (x1 - x0) * t, fz = z0 + 0.5 + (z1 - z0) * t;
      var cx = Math.floor(fx), cz = Math.floor(fz);
      if (cx < 0 || cz < 0 || cx >= N || cz >= N || grid[cz * N + cx]) return false;
    }
    return true;
  }
  Core.findPath = function (map, sx, sz, tx, tz) {
    var nav = buildNav(map), N = nav.N, grid = nav.grid;
    var si = cellOf(nav, sx, sz), ti = cellOf(nav, tx, tz);
    var s = nearestFree(nav, si[0], si[1]), g = nearestFree(nav, ti[0], ti[1]);
    if (s < 0 || g < 0) return null;
    if (s === g) return [{ x: tx, z: tz }];
    var open = [s], came = {}, gScore = {}, fScore = {};
    gScore[s] = 0; fScore[s] = 0;
    var gx = g % N, gz = Math.floor(g / N);
    var closed = new Uint8Array(N * N);
    var found = false, guard = 0;
    while (open.length && guard++ < 9000) { // v6.0 — raised for 104×104 Crossroads nav grid
      var bi = 0, bf = 1e9;
      for (var oi = 0; oi < open.length; oi++) { var fo = fScore[open[oi]]; if (fo < bf) { bf = fo; bi = oi; } }
      var cur = open.splice(bi, 1)[0];
      if (cur === g) { found = true; break; }
      closed[cur] = 1;
      var cxp = cur % N, czp = Math.floor(cur / N);
      for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        var nx = cxp + dx, nz = czp + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        var ni = nz * N + nx;
        if (grid[ni] || closed[ni]) continue;
        if (dx && dz && (grid[czp * N + nx] || grid[nz * N + cxp])) continue;
        var step = (dx && dz) ? 1.414 : 1;
        var tg = gScore[cur] + step;
        if (gScore[ni] === undefined || tg < gScore[ni]) {
          gScore[ni] = tg; came[ni] = cur;
          fScore[ni] = tg + Math.abs(nx - gx) + Math.abs(nz - gz);
          open.push(ni);
        }
      }
    }
    if (!found) return null;
    var cells = [], c = g;
    while (c !== s) { cells.push(c); c = came[c]; if (c === undefined) return null; }
    cells.reverse();
    var pts = cells.map(function (ci) { return { x: -nav.half + (ci % N) + 0.5, z: -nav.half + Math.floor(ci / N) + 0.5 }; });
    var out = [], anchor = s, idx = 0;
    while (idx < pts.length) {
      var far = idx;
      for (var j = pts.length - 1; j > idx; j--) { if (gridWalk(nav, anchor, pts[j])) { far = j; break; } }
      out.push(pts[far]);
      anchor = cells[far];
      idx = far + 1;
    }
    out.push({ x: tx, z: tz });
    return out;
  };
  Core.navDebug = function () { return buildNav(G.map); };

  /* ============================================================
     STATUS EFFECTS (burn DoT / freeze slow / knockback)
     ============================================================ */
  Core.applyBurn = function (target, attacker, weaponId, burn) {
    if (!target || !target.alive || !burn) return;
    var dur = burn.ticks * burn.interval;
    var cur = target.burn;
    if (cur && cur.t > dur * 0.5 && cur.dmg >= burn.tick) { cur.owner = attacker || cur.owner; return; }
    target.burn = { t: dur, tickT: burn.interval, interval: burn.interval, dmg: burn.tick, owner: attacker || null, weaponId: weaponId || 'flare' };
  };
  Core.applySlow = function (target, mul, time) {
    if (!target || !target.alive) return;
    target.slowT = Math.max(target.slowT || 0, time || 1.8);
    target.slowMul = Math.min(target.slowMul || 1, mul || 0.6);
  };
  Core.knockback = function (target, fromX, fromZ, power) {
    if (!target || !target.alive || !power) return;
    var dx = target.pos.x - fromX, dz = target.pos.z - fromZ, d = Math.sqrt(dx * dx + dz * dz) || 1;
    var ux = dx / d, uz = dz / d;
    if (target.ai) {
      target.ai.knockT = 0.26; target.ai.knockX = ux * power; target.ai.knockZ = uz * power;
      target.ai.dashT = 0; target.ai.velX = ux * power; target.ai.velZ = uz * power;
      if (target.onGround && power > 8) { target.vel.y = Math.max(target.vel.y || 0, 3.6); target.onGround = false; }
    } else if (target.vel) { target.vel.x += ux * power; target.vel.z += uz * power; }
  };
  Core.updateStatuses = function (dt) {
    if (!G || !G.match) return;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) { e.slowT = 0; e.slowMul = 1; } }
      if (e.burn && e.burn.t > 0) {
        e.burn.t -= dt; e.burn.tickT -= dt;
        while (e.burn.tickT <= 0 && e.alive) {
          e.burn.tickT += e.burn.interval;
          if (G.state !== 'playing') break;
          Core.damageEnt(e, e.burn.dmg, e.burn.owner, false, e.burn.weaponId, e.pos.x, e.pos.y + 1.4, e.pos.z);
        }
        if (e.burn.t <= 0) e.burn = null;
      }
    }
  };

  /* ============================================================
     v6.0 — KILLZONE: out-of-bounds & void fall = instant death (bypasses god-mode)
     ============================================================ */
  Core.checkKillZone = function () {
    if (!G || !G.match || G.screen !== 'game' || G.state !== 'playing') return 0;
    var map = G.map; if (!map || map.training) return 0;
    var half = map.half || 23, killY = (map.killY != null) ? map.killY : -6;
    var killed = 0;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (!e || !e.alive) continue;
      var oob = (e.pos.x > half + 2.5) || (e.pos.x < -(half + 2.5)) || (e.pos.z > half + 2.5) || (e.pos.z < -(half + 2.5)) || ((e.pos.y || 0) < killY);
      if (!oob) continue;
      // PvP: remote humans report their own death (pos a:0 / death broadcast) — never kill them locally.
      if (G.pvp && e.isRemote && !e.pvpOwned) continue;
      Core.killByZone(e);
      killed++;
    }
    return killed;
  };
  Core.killByZone = function (e) {
    if (!e || !e.alive) return false;
    // direct lethal — bypasses godMode / armor completely (void & OOB are not survivable)
    e.hp = 0; e.hitFlash = 1;
    try { addKillfeed('☠ ZONE', 1, e.name || 'PLAYER', e.team, 'void', 'i-bolt', 'OOB', false, !!e.isPlayer, false); } catch (e1) {}
    killEnt(e, null, false, 'void', false);
    if (e.isPlayer) {
      try { toast('맵 밖으로 나가서 사망!'); } catch (e2) {}
      try { if (RA.Core && RA.Core.showCallout) RA.Core.showCallout('OUT OF BOUNDS', '맵 밖으로 나가서 사망!', 1.6, 'lose'); } catch (e3) {}
    }
    return true;
  };

  /* ============================================================
     COMBAT
     ============================================================ */
  function fxNumber(x, y, z, text, color, big) {
    if (G.topdown) { if (RA.TD.addNumber) RA.TD.addNumber(x, z, text, color, big); }
    else RA.FPS.addNumber(x, y, z, text, color, big);
  }
  function fxArc(ax, az) { if (G.topdown) RA.TD.addArc(ax, az); else RA.FPS.addArc(ax, az); }

  Core.damageEnt = function (target, amount, attacker, isHead, weaponId, hx, hy, hz, isExplosion, isBackstab) {
    if (!target || !target.alive || !G.match) return;
    if (G.state !== 'playing') return;
    if (attacker && attacker !== target && attacker.team === target.team) return;
    // v5.1 — real-time online PvP: hits on remote players / mirrored bots are forwarded over
    // Supabase Realtime to their owning client (victim-authoritative HP) instead of applied locally.
    if (G.pvp && RA.PVP && RA.PVP.interceptDamage) {
      try { if (RA.PVP.interceptDamage(target, amount, attacker, isHead, weaponId, hx, hy, hz)) return; } catch (ePv1) {}
    }
    // Admin cheat (gated by verified admin session): God Mode blocks all damage to the player.
    if (target.isPlayer && Core.cheatActive('godMode')) { target.hitFlash = Math.max(target.hitFlash || 0, 0.5); return; }
    // Admin cheat: One-Shot — the player's weapons deal instant lethal damage to enemy bots.
    if (attacker && attacker.isPlayer && !target.isPlayer && Core.cheatActive('oneShot')) {
      amount = Math.max(amount, (target.hp || 0) + 1, target.maxHp || 150, 9999);
    }
    // v11.0 — 스나이퍼 원샷: every sniper hit is instant lethal (both sides)
    if (G.match && G.match.sniperOne && attacker && attacker !== target) {
      amount = Math.max(amount, 9999);
    }
    amount = Math.max(0, amount);
    if (amount <= 0) return;
    target.hp -= amount; target.hitFlash = 1;
    if (target.ai) { target.ai.alertT = 2.5; } // taking damage wakes a bot out of its rear blind spot
    if (hx === undefined) { hx = target.pos.x; hy = target.pos.y + 1.2; hz = target.pos.z; }
    if (attacker) { attacker.damage = (attacker.damage || 0) + amount; if (attacker.isPlayer) G.pstats.damage += amount; }
    if (attacker && attacker.team === 0 && !target.isPlayer) target.revealT = Math.max(target.revealT || 0, 1.6);
    if (attacker && attacker.isPlayer) {
      Core.showHitmarker(isHead, target.hp <= 0, !!isBackstab, weaponId);
      RA.Sfx.play(isHead ? 'hsDing' : 'hitTick', 0.85, (RA.FPS && RA.FPS.fxOf) ? RA.FPS.fxOf(weaponId).tint : '');
      var burnHit = (weaponId === 'flare' || weaponId === 'flamethrower');
      /* v22.0 — crit popup: headshots read "-52!" (gold, enlarged), lethal hits flare red */
      var willDie = target.hp <= 0;
      fxNumber(hx, hy + 0.25, hz, '-' + Math.round(amount) + (isHead ? '!' : ''), isHead ? '#FFD43B' : (willDie ? '#FF5C6C' : (burnHit ? '#FF9A3E' : '#ffffff')), isHead || willDie);
    } else if (target.isPlayer) {
      var p = G.ents[0];
      p.hurtFlash = Math.min(0.85, Math.max(p.hurtFlash || 0, 0.42) + 0.14);
      RA.Sfx.play('hurt', 0.8);
      if (attacker && attacker !== target) fxArc(attacker.pos.x, attacker.pos.z);
      fxNumber(hx, hy + 0.25, hz, '-' + Math.round(amount), '#ff6b81', false);
    }
    if (target.hp <= 0) { target.hp = 0; killEnt(target, attacker, isHead, weaponId, isBackstab); }
  };

  function killEnt(target, attacker, isHead, weaponId, isBackstab) {
    if (!target.alive) return;
    target.alive = false; target.deaths = (target.deaths || 0) + 1;
    if (target.isPlayer) G.pstats.deaths++;
    var credit = (attacker && attacker !== target) ? attacker : null;
    if (credit) { credit.kills = (credit.kills || 0) + 1; if (isHead) credit.headshots = (credit.headshots || 0) + 1; }
    if (G.pvp && RA.PVP && RA.PVP.onEntKilled) { try { RA.PVP.onEntKilled(target, credit, weaponId, isHead); } catch (ePv2) {} }
    var wspec = RA.WEAPONS[weaponId];
    var wname = ({ grenade: 'FRAG', katana: 'KATANA', knife: 'KNIFE', sniper: 'SNIPER', shotgun: 'SHOTGUN', ar: 'AR', smg: 'SMG', revolver: 'REVOLVER', minigun: 'MINIGUN', bow: 'BOW', rpg: 'RPG', railgun: 'RAILGUN' })[weaponId] || (wspec && wspec.label) || 'AR';
    var wicon = wspec ? wspec.icon : 'grenade';
    var killerName = credit ? credit.name : 'FRAG', killerTeam = credit ? credit.team : 1;
    if (credit !== null || (wspec && wspec.grenade) || weaponId === 'grenade' || weaponId === 'rpg' || weaponId === 'plasma_rpg') {
      addKillfeed(killerName, killerTeam, target.name, target.team, weaponId || 'ar', wicon, wname, isHead, !!(credit && credit.isPlayer), !!isBackstab);
    }
    if (G.topdown) RA.TD.fxBotDeath(target, target.team === 0 ? '#3aa0ff' : '#ff4655');
    else RA.FPS.fxBotDeath(target, target.team === 0 ? '#3aa0ff' : '#ff4655');
    if (target.isPlayer) {
      RA.Sfx.play('death');
      if (!G.topdown) RA.FPS.clearInput();
      if (RA.FPS && RA.FPS.stopDance) RA.FPS.stopDance(); // v4.3: no dancing while down
      syncSpectate();
    } else if (G.spectate && G.spectate.active && G.spectate.target === target) {
      syncSpectate(); // followed ally fell → auto-switch to the next alive ally (or fall back)
      refreshSpectateUI(true);
    }
    if (credit && credit.isPlayer) {
      G.pstats.kills++; if (isHead) G.pstats.headshots++;
      if (G.match && G.match.ffa) updateScoreboard(); // v5.0 — keep the FFA kill counter live
      if (G.match && G.match.gunGame && RA.FPS && RA.FPS.gunGameAdvance) { try { RA.FPS.gunGameAdvance(credit); } catch (eGg) {} }
      RA.Sfx.play('killChime', 0.9, (RA.FPS && RA.FPS.fxOf) ? RA.FPS.fxOf(weaponId).tint : '');
      /* v26.0 — skin-coloured kill vignette pulse (gold mix on headshot) */
      try { Core.killVignette(weaponId, !!isHead); } catch (eKv) {}
      /* v27.0 — skin-coloured 3D kill burst particles at the victim (pooled ring buffer, zero GC) */
      if (RA.FPS && RA.FPS.killBurst) { try { RA.FPS.killBurst(target.pos.x, target.pos.y + 1.1, target.pos.z, weaponId, !!isHead); } catch (eKb) {} }
      /* v22.0 — hard-hitting kill feedback: single-kill confirm toast + hit-stop punch */
      if (!target.isPlayer) {
        Core.showElim(target.name, !!isHead, wname || '', false, weaponId);
        if (RA.FPS && RA.FPS.killImpact) { try { RA.FPS.killImpact(!!isHead); } catch (eKi) {} }
      }
      try { Core.trackWeaponKill(weaponId); } catch (eTw) {}
      G.comboN++; G.comboT = 3.1;
      Core.questEvent('kill', 1);
      if (G.comboN >= 2) Core.questEvent('combo', G.comboN);
      if (isHead) Core.questEvent('headshot', 1);
      var left = 0; for (var i = 0; i < G.ents.length; i++) if (G.ents[i].team === 1 && G.ents[i].alive) left++;
      var wipe = left === 0 && (G.match.teamSize >= 2 || G.match.raid);
      if (G.comboN === 2) { Core.showCallout('DOUBLE KILL', '더블 킬', 1.7, 's2'); Core.showKillstreak('더블 킬!', 'DOUBLE KILL', 'ks2', 1.5); RA.Sfx.play('streak2', 0.85); }
      else if (G.comboN === 3) { Core.showCallout(wipe ? 'TRIPLE KILL' : 'TRIPLE KILL', wipe ? '트리플 킬 · 에이스!' : '트리플 킬', 1.9, 's3'); Core.showKillstreak('트리플 킬!', wipe ? 'TRIPLE KILL · ACE' : 'TRIPLE KILL', 'ks3', 1.7); RA.Sfx.play('streak3', 0.9); }
      else if (G.comboN === 4) { Core.showCallout('QUADRA KILL', softQuadSub(), 2.1, 's4'); Core.showKillstreak('쿼드라 킬!', 'QUADRA KILL', 'ks4', 1.9); RA.Sfx.play('streak4', 0.95); }
      else if (G.comboN >= 5) { Core.showCallout('RAMPAGE!', '연속 처치 폭주 · ' + G.comboN + ' KILL', 2.3, 's5'); Core.showKillstreak('언스토퍼블!', 'UNSTOPPABLE · ' + G.comboN + ' KILL', 'ks5', 2.1); RA.Sfx.play('streak5', 1); }
    }
  }
  function softQuadSub() { return '쿼드라 킬 · 4연속 처치'; }

  /* ============================================================
     DOM FEEDBACK
     ============================================================ */
  var bannerEl, calloutEl, hitmarkerEl, killfeedEl, hmTimer = null;
  var cdEl, cdNumEl, cdSubEl, cdHideTimer = null, cdToken = 0;
  var ksEl, ksTxtEl, ksSubEl, wsTimer = null, wsHideTimer = null;
  function addKillfeed(kName, kTeam, vName, vTeam, wid, wicon, wname, isHead, isMe, isBackstab) {
    if (!killfeedEl) return;
    var d = document.createElement('div');
    d.className = 'kf-item' + (isMe ? ' me' : '') + (isHead ? ' kf-head' : '') + (isBackstab ? ' kf-back' : '');
    var badge = isBackstab ? '<span class="kf-back-b"><svg class="ic"><use href="#i-dagger"></use></svg>BACKSTAB</span>'
      : (isHead ? '<span class="kf-star"><svg class="ic"><use href="#i-star"></use></svg>HS</span>' : '');
    d.innerHTML = '<span class="kf-name ' + (kTeam === 0 ? 't0' : 't1') + '">' + kName + '</span>' +
      '<span class="kf-weap"><svg class="ic"><use href="#i-' + (wicon || 'ar') + '"></use></svg></span>' + badge +
      '<span class="kf-name ' + (vTeam === 0 ? 't0' : 't1') + '">' + vName + '</span>';
    if (isMe) {
      /* v23.0 — killfeed accent takes the killer's skin firing colour */
      try {
        var ksk = RA.SKIN_BY_ID[G.save['skin_' + wid] || 'classic'] || RA.SKINS[0];
        var kfx = (RA.FPS && RA.FPS.skinFx) ? RA.FPS.skinFx(ksk) : ksk.fx;
        if (kfx && kfx.feed) { d.style.setProperty('--kf', kfx.feed); d.style.setProperty('--kfglow', kfx.feed + '70'); }
      } catch (eKf) {}
    }
    killfeedEl.appendChild(d);
    while (killfeedEl.children.length > 3) killfeedEl.removeChild(killfeedEl.firstChild);
    setTimeout(function () { d.classList.add('out'); }, 4000);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 4380);
  }
  /* v8.0 — shared killfeed entry point (used by PvP death broadcasts so every client sees the same feed) */
  Core.showKillfeed = function (kName, kTeam, vName, vTeam, wid, isHead, isMe, isBackstab) {
    var wspec = RA.WEAPONS[wid];
    var wicon = wspec ? wspec.icon : (wid || 'ar');
    addKillfeed(kName || 'PLAYER', kTeam || 0, vName || 'PLAYER', vTeam || 1, wid || 'ar', wicon, wspec ? wspec.label : 'AR', !!isHead, !!isMe, !!isBackstab);
  };
  /* v26.0 — kill vignette pulse: a very short skin-coloured edge flash on an elimination
     (0.28s · headshot 0.34s with a gold mix). Subtle and sleek — does not cover the play area. */
  function kvHexA(hex, a) {
    try {
      var h = String(hex || '#ffffff').replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16); if (isNaN(n)) return 'rgba(255,255,255,' + a + ')';
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    } catch (e) { return 'rgba(255,255,255,' + a + ')'; }
  }
  Core.killVignette = function (weaponId, isHead) {
    var el = $('killVig'); if (!el) return null;
    /* v27.0 — intensity option (G.save.killvig_mode): off / weak / basic / strong */
    var km = (G.save && G.save.killvig_mode) || 'basic';
    if (km === 'off') { el.classList.remove('on'); el.style.background = ''; G.killVig = { weapon: weaponId || '', head: !!isHead, mode: 'off', color: '', gold: false, dur: 0, at: Date.now() }; return null; }
    var kMul = km === 'weak' ? 0.55 : (km === 'strong' ? 1.3 : 1);
    var kDur = km === 'weak' ? 0.85 : (km === 'strong' ? 1.24 : 1);
    var col = '#ffffff', gold = '#ffd23f';
    try {
      var sk = RA.SKIN_BY_ID[(G.save && G.save['skin_' + weaponId]) || 'classic'] || RA.SKINS[0];
      var fx = (RA.FPS && RA.FPS.skinFx) ? RA.FPS.skinFx(sk) : (sk && sk.fx);
      col = (fx && (fx.feed || fx.hm || fx.tr)) || '#ffffff';
    } catch (e1) {}
    el.style.setProperty('--kv', col);
    var dur = (isHead ? 0.34 : 0.28) * kDur;
    el.style.background = isHead
      ? ('radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, ' + kvHexA(col, Math.min(0.95, 0.46 * kMul)) + ' 72%, ' + kvHexA(gold, Math.min(0.98, 0.78 * kMul)) + ' 100%)')
      : ('radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, ' + kvHexA(col, Math.min(0.95, 0.6 * kMul)) + ' 100%)');
    el.style.animationDuration = dur.toFixed(3) + 's';
    el.classList.toggle('hs', !!isHead);
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    G.killVig = { weapon: weaponId || '', head: !!isHead, mode: km, mul: kMul, color: col, gold: !!isHead, dur: dur, at: Date.now() };
    return G.killVig;
  };
  Core.showHitmarker = function (head, kill, backstab, weaponId) {
    if (!hitmarkerEl) return;
    hitmarkerEl.className = '';
    void hitmarkerEl.offsetWidth;
    hitmarkerEl.className = 'show' + (head ? ' hs' : '') + (kill ? ' kill' : '') + (backstab ? ' bs' : '');
    /* v24.0 — normal hits take the weapon skin's hitmarker colour (prism cycles its hue);
       headshots / kills keep gold / red emphasis for readability. */
    try {
      var hfx = (RA.FPS && RA.FPS.fxOf && weaponId) ? RA.FPS.fxOf(weaponId) : null;
      var hcol = hfx && (hfx.hm || hfx.spark);
      if (hcol) {
        hitmarkerEl.style.setProperty('--hmc', hcol);
        hitmarkerEl.classList.toggle('sk', !head && !kill && !backstab);
      } else hitmarkerEl.classList.remove('sk');
    } catch (eHm) { hitmarkerEl.classList.remove('sk'); }
    var kf = document.getElementById('killFlash');
    if (kf && (head || kill || backstab)) {
      kf.className = 'layer ' + (backstab ? 'bs' : (kill && !head ? 'kill' : 'hs')) + ' on';
      setTimeout(function () { if (kf) kf.classList.remove('on'); }, 70);
    }
    // v4.0 subtle radial hit flash on every hit (gold for headshot, crimson for kill/backstab)
    var hf = document.getElementById('hitFlash');
    if (hf) {
      hf.className = 'layer on' + (kill || backstab ? ' kill' : (head ? ' hs' : ''));
      clearTimeout(Core._hfT);
      Core._hfT = setTimeout(function () { if (hf) hf.className = 'layer'; }, 70);
    }
    clearTimeout(hmTimer);
    hmTimer = setTimeout(function () { if (hitmarkerEl) hitmarkerEl.className = ''; }, 140);
  };
  /* ---- v22.0 sleek ELIMINATED confirm toast (single kills) ---- */
  Core.showElim = function (victim, isHead, wname, isMe, weaponId) {
    var el = $('elimBanner'); if (!el) return;
    try {
      if (weaponId) {
        var eksk = RA.SKIN_BY_ID[G.save['skin_' + weaponId] || 'classic'] || RA.SKINS[0];
        var ekfx = (RA.FPS && RA.FPS.skinFx) ? RA.FPS.skinFx(eksk) : eksk.fx;
        if (ekfx && ekfx.feed) el.style.setProperty('--kf', ekfx.feed);
      }
    } catch (eEk) {}
    var nm = $('elimName'), sb = $('elimSub');
    if (nm) nm.textContent = victim || 'ENEMY';
    if (sb) sb.textContent = (isHead ? 'HEADSHOT' : 'ELIMINATED') + (wname ? ' · ' + wname : '');
    el.className = '';
    void el.offsetWidth;
    el.className = 'show' + (isHead ? ' hs' : '') + (isMe ? ' me' : '');
    clearTimeout(Core._elimT);
    Core._elimT = setTimeout(function () { el.className = ''; }, 1150);
  };
  /* ---- v4.0 compact killstreak banner (더블 킬! · 트리플 킬! · 언스토퍼블!) ---- */
  Core.showKillstreak = function (main, sub, cls, dur) {
    if (!ksEl) return;
    ksTxtEl.textContent = main;
    ksSubEl.textContent = sub || '';
    ksEl.className = '';
    void ksEl.offsetWidth;
    ksEl.className = 'show ' + (cls || '');
    G.killstreakT = dur || 1.5;
  };
  /* ---- v4.0 3 · 2 · 1 · 시작! countdown overlay ---- */
  Core.showCountdown = function (num, sub, go) {
    if (!cdEl) return;
    clearTimeout(cdHideTimer);
    cdToken++;
    cdNumEl.textContent = String(num);
    if (cdSubEl) cdSubEl.textContent = sub || '';
    cdEl.classList.remove('hidden', 'go', 'pop');
    void cdEl.offsetWidth;
    cdEl.classList.add('pop');
    if (go) {
      cdEl.classList.add('go');
      var tk = cdToken;
      cdHideTimer = setTimeout(function () { if (tk === cdToken) Core.hideCountdown(); }, 720);
    }
  };
  Core.hideCountdown = function () {
    if (!cdEl) return;
    clearTimeout(cdHideTimer);
    cdEl.classList.add('hidden');
    cdEl.classList.remove('pop', 'go');
  };
  /* ---- v4.0 quick weapon switch toast + hotbar pulse ---- */
  Core.showWeaponSwitch = function (wid) {
    var w = RA.WEAPONS[wid]; if (!w) return;
    var el = $('weaponToast'); if (!el) return;
    var slot = RA.slotOf(wid), sm = Core.slotMeta(slot);
    var kEl = $('weaponToastKey'), nEl = $('weaponToastName');
    if (kEl) kEl.textContent = sm.key || '';
    if (nEl) nEl.textContent = w.name;
    clearTimeout(wsTimer); clearTimeout(wsHideTimer);
    el.classList.remove('hidden', 'show');
    void el.offsetWidth;
    el.classList.add('show');
    wsTimer = setTimeout(function () { el.classList.remove('show'); wsHideTimer = setTimeout(function () { el.classList.add('hidden'); }, 220); }, 950);
  };
  /* ============================================================
     v4.2 — GENERALIZED MODE LABELS (1대1 / 2대2 ~ 5대5 / 1대10)
     ============================================================ */
  Core.modeLabel = function (m) {
    if (!m) return '전투';
    if (m.training) return '훈련장';
    if (m.raid) return '1대10 무쌍';
    if (m.boss) return '메가 보스전';
    if (m.ffa) return '개인전 FFA';
    if (m.sniperOne) return '스나이퍼 원샷';
    if (m.meleeOnly) return '근접 칼전';
    if (m.gunGame) return '무기 랜덤전';
    if (m.lowGrav) return '저중력 배틀';
    if (m.turbo) return '터보 대시';
    if (m.mode === 'duel') return '1대1 듀얼';
    if (m.mode === 'top') return '탑뷰 아레나 ' + Core.teamLabel(m.teamSize || 1);
    if (m.mode === 'team') return Core.teamLabel(m.teamSize || 3) + ' 팀전';
    return '전투';
  };
  Core.showBanner = function (main, sub, cls, dur) {
    if (!bannerEl) return;
    $('bannerMain').textContent = main;
    $('bannerSub').textContent = sub || '';
    bannerEl.className = '';
    void bannerEl.offsetWidth;
    bannerEl.className = 'show pop ' + (cls || '');
    G.bannerT = dur || 1.5;
  };
  /* ============================================================
     v4.2 — ☢️ 초토화 (OP_ANNIHILATOR) — 0.45s warning then map-wide 999 dmg
     to every living enemy bot (allies & player untouched; training dummies cleared)
     ============================================================ */
  Core.tickAnnihilator = function (dt) {
    if (!G || !G.annihilator) return;
    var a = G.annihilator;
    a.t -= dt;
    if (a.t > 0) return;
    G.annihilator = null;
    var p = G.ents && G.ents[0];
    if (!p) return;
    var owner = a.owner || p;
    var killed = 0;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (!e || !e.alive || e.team === 0) continue; // enemies only: player + allies are safe
      Core.damageEnt(e, 999, owner, false, 'op_annihilator', e.pos.x, (e.pos.y || 0) + 1.2, e.pos.z, true);
      if (!e.alive) killed++;
    }
    if (G.match && G.match.training && G.targets) {
      for (var t = 0; t < G.targets.length; t++) {
        var tg = G.targets[t];
        if (!tg.alive) continue;
        if (!G.topdown && RA.FPS && RA.FPS.hitTarget) RA.FPS.hitTarget(tg, 9999, false, tg.x, 1.3, tg.z);
        else { tg.alive = false; tg.hp = 0; tg.respawnT = 1.05; }
      }
    }
    p.shake = Math.min(2.2, (p.shake || 0) + 1.7);
    if (G.topdown && RA.TD && RA.TD.fxAnnihilator) { try { RA.TD.fxAnnihilator(); } catch (e1) {} }
    else if (RA.FPS && RA.FPS.fxAnnihilator) { try { RA.FPS.fxAnnihilator(); } catch (e2) {} }
    Core.showCallout('☢️ 초토화', '생존한 적 ' + killed + '명 소멸', 2.2, 's4');
    toast('☢️ 초토화 발동! 적 ' + killed + '명 초토화');
    return killed;
  };
  Core.showCallout = function (main, sub, dur, cls) {
    if (!calloutEl) return;
    $('calloutMain').textContent = main;
    $('calloutSub').textContent = sub || '';
    calloutEl.className = '';
    void calloutEl.offsetWidth;
    calloutEl.className = 'show' + (cls ? ' ' + cls : '');
    G.calloutT = dur || 1.6;
  };
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  Core.toast = toast;

  /* ============================================================
     ENTITIES & MATCH FLOW
     ============================================================ */
  function makePlayer() {
    return {
      id: 0, isPlayer: true, team: 0, name: 'YOU', botWeapon: 'ar',
      pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, spawn: { x: 0, z: 0, yaw: 0 }, yaw: 0, pitch: 0,
      hp: 150, maxHp: 150, alive: true, kills: 0, deaths: 0, headshots: 0, damage: 0,
      weapon: 'ar', ammo: { ar: 30, sniper: 5, shotgun: 6 }, grenades: 1, fireCd: 0, reloading: false, reloadTotal: 1, reloadT: 0,      ads: 0, adsEased: 0, eyeY: 1.62, onGround: true, bobAmt: 0, bobPhase: 0, dashCd: 0, dashT: 0, slideCd: 0, slideT: 0, padCd: 0,
      vmRecoil: 0, vmEquip: 0, vmThrow: 0, vmSlash: 0, camKick: 0, fovKick: 0, shake: 0, hurtFlash: 0, hitFlash: 0, revealT: 0, recoilYaw: 0
    };
  }
  function makeBot(team, name, botWeapon, sx, sz, yaw) {
    return {
      id: 0, isPlayer: false, team: team, name: name, botWeapon: botWeapon,
      pos: { x: sx, y: 0, z: sz }, vel: { x: 0, y: 0, z: 0 }, spawn: { x: sx, z: sz, yaw: yaw }, spawnYaw: yaw, yaw: yaw, pitch: 0,
      hp: 150, maxHp: 150, alive: true, kills: 0, deaths: 0, headshots: 0, damage: 0,
      onGround: true, ai: null, hitFlash: 0, revealT: 0, padCd: 0
    };
  }

  function buildEntities() {
    var m = G.match, map = G.map, ents = [];
    var p = makePlayer();
    var ps = Core.spawnPoint(map, 0, 0);
    p.spawn = { x: ps.x, z: ps.z, yaw: ps.yaw };
    p.pos.x = ps.x; p.pos.z = ps.z; p.pos.y = 0; p.yaw = ps.yaw; p.pitch = 0;
    ents.push(p);
    if (m.training) { G.ents = ents; return; }
    var names = shuffle(RA.BOT_NAMES), ni = 0;
    var eW = ['ar', 'sniper', 'shotgun', 'ar', 'katana', 'knife', 'smg', 'revolver', 'minigun', 'bow', 'rpg', 'railgun',
      'pistol', 'burst', 'deagle', 'crossbow', 'flare', 'freeze', 'hammer', 'plasma', 'dual', 'db', 'auto_shot', 'lmg',
      'sniper_auto', 'axe', 'flamethrower', 'laser', 'silenced', 'tac_ar', 'ak', 'p90', 'ump', 'pump', 'sawed', 'rail_pistol',
      'ice_staff', 'plasma_rpg', 'shuriken', 'baseball'];
    // v5.0 — 개인전 FFA: player vs 5 bots, every bot on its own team (free-for-all: bots fight each other too)
    if (m.ffa) {
      for (var f = 0; f < 5; f++) {
        var fp2 = Core.spawnPoint(map, 1, f);
        var fw2 = f === 0 ? pick(['ar', 'smg', 'shotgun', 'carbine', 'pistol', 'tac_ar']) : (f === 1 ? pick(['sniper', 'scout', 'hunting', 'lmg', 'rail_pistol']) : pick(['ar', 'shotgun', 'vector', 'knife', 'katana', 'machete', 'striker', 'pistol', 'ump', 'p90']));
        var fb = makeBot(1 + f, names[ni++ % names.length], fw2, fp2.x, fp2.z, fp2.yaw);
        ents.push(fb);
      }
      G.ents = ents; return;
    }
    // v5.0 — 메가 보스전: one giant boss AI vs the player
    if (m.boss) {
      var bp2 = Core.spawnPoint(map, 1, 0);
      var boss = makeBot(1, 'MEGA TITAN', 'boss_cannon', bp2.x, bp2.z, bp2.yaw);
      boss.boss = true;
      var hpK = ({ easy: 0.7, normal: 1, hard: 1.35, pro: 1.7 })[m.diff] || 1;
      boss.maxHp = Math.round(1200 * hpK); boss.hp = boss.maxHp;
      ents.push(boss);
      G.ents = ents; return;
    }
    // generalized team sizes: teamSize N (1..5) => player + (N-1) ally bots vs N enemy bots;
    // admin-only 1대10 (raid) => player only (0 allies) vs 10 enemy bots.
    var allyBots = m.raid ? 0 : Math.max(0, (m.teamSize || 1) - 1);
    var enemyBots = m.raid ? 10 : (m.teamSize || 1);
    // allies (team 0)
    for (var i = 0; i < allyBots; i++) {
      var sp = Core.spawnPoint(map, 0, i + 1);
      var aw = i === 0 ? 'ar' : pick(['sniper', 'shotgun', 'smg', 'ar', 'tac_ar', 'p90', 'ump', 'pump', 'lmg', 'plasma', 'laser']);
      ents.push(makeBot(0, RA.ALLY_NAMES[i % RA.ALLY_NAMES.length], aw, sp.x, sp.z, sp.yaw));
    }
    // enemies (team 1)
    for (var k = 0; k < enemyBots; k++) {
      var ep = Core.spawnPoint(map, 1, k);
      var ew = k === 0 ? pick(['ar', 'ar', 'shotgun', 'sniper', 'smg', 'revolver', 'bow', 'pistol', 'burst', 'deagle', 'crossbow', 'flare', 'freeze', 'plasma', 'dual', 'pump', 'silenced', 'tac_ar', 'ak', 'p90', 'ump', 'shuriken']) : (k === 1 ? pick(['sniper', 'ar', 'shotgun', 'minigun', 'railgun', 'lmg', 'sniper_auto', 'db', 'auto_shot', 'sawed', 'laser', 'rail_pistol', 'ice_staff']) : pick(['ar', 'katana', 'knife', 'shotgun', 'rpg', 'hammer', 'axe', 'baseball', 'flamethrower', 'plasma_rpg', 'plasma', 'dual']));
      if (enemyBots === 1) ew = pick(eW);
      ents.push(makeBot(1, names[ni++ % names.length], ew, ep.x, ep.z, ep.yaw));
    }
    G.ents = ents;
  }

  // v4.2 — safe spawn points for up to 10 bots per team on every map.
  // The first 3 use the map's authored spawn list; extras fan out on a clear grid
  // stepping inward from the spawn line (never overlapping, never inside a solid box).
  Core.spawnPoint = function (map, team, idx) {
    var list = (map && map.spawns && map.spawns[team]) || [];
    if (idx < list.length && list[idx]) return { x: list[idx].x, z: list[idx].z, yaw: list[idx].yaw };
    var base = list[0] || (team === 0 ? { x: -19.2, z: 0, yaw: Math.PI / 2 } : { x: 19.2, z: 0, yaw: -Math.PI / 2 });
    var inward = base.x < 0 ? 1 : -1;
    var half = (map && map.half) || 23;
    var cols = [0, 2.5, 5.0, 7.5];
    var rows = [0, -2.9, 2.9, -5.8, 5.8, -8.7, 8.7];
    var cands = [];
    for (var ci = 0; ci < cols.length; ci++) {
      for (var ri = 0; ri < rows.length; ri++) {
        var z = base.z + rows[ri];
        if (Math.abs(z) > half - 1.6) continue;
        var x = base.x + inward * cols[ci];
        if (Math.abs(x) > half - 1.1) continue;
        cands.push({ x: x, z: z, yaw: base.yaw, ai: Math.round(Math.abs(rows[ri]) * 10), ci: ci, ri: ri });
      }
    }
    cands.sort(function (a, b) { return (a.ai - b.ai) || (a.ci - b.ci) || (a.ri - b.ri); });
    var pool = [];
    var allAuth = [];
    if (map && map.spawns) { allAuth = (map.spawns[0] || []).concat(map.spawns[1] || []); }
    cands.forEach(function (c) {
      for (var u = 0; u < allAuth.length; u++) {
        var dx = c.x - allAuth[u].x, dz = c.z - allAuth[u].z;
        if (dx * dx + dz * dz < 4.0) return; // keep >= 2m from every authored spawn (both teams)
      }
      if (Core.pointSolid(map, c.x, 1.0, c.z, 0.6)) return;
      pool.push(c);
    });
    var pickIdx = Math.max(0, idx - list.length);
    var p = pool[Math.min(pool.length - 1, pickIdx)] || { x: base.x + inward * 2.5, z: base.z, yaw: base.yaw };
    return { x: p.x, z: p.z, yaw: p.yaw };
  };

  function respawnAll() {
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      e.pos.x = e.spawn.x; e.pos.z = e.spawn.z; e.pos.y = 0;
      e.vel.x = 0; e.vel.y = 0; e.vel.z = 0;
      e.yaw = e.isPlayer ? e.spawn.yaw : e.spawn.yaw; e.spawnYaw = e.spawn.yaw; e.pitch = 0;
      e.hp = e.maxHp; e.alive = true; e.onGround = true; e.revealT = 0; e.hitFlash = 0;
    }
  }

  Core.startMatch = function (opts) {
    opts = opts || {};
    /* v16.0 — banned players (admin ban via realtime / server row) cannot start a match */
    try { if (RA.Supa && RA.Supa.isBanned && RA.Supa.isBanned() && !opts.skipPicker) { toast('🚫 차단된 계정입니다 · 관리자에게 문의하세요'); return; } } catch (eBan0) {}
    try { Core.closeMatchSheet(); } catch (eMs0) {}
    try { Core.closeSheet(true); } catch (eSh0) {}
    if (RA.Hub && RA.Hub.hardStop) { try { RA.Hub.hardStop(); } catch (eH0) {} }
    // v4.2 — never let an injected / stale OP weapon or admin-only mode slip into a match.
    Core.sanitizeOpAccess();
    if (G.sel.mode === 'one10' && !Core.isAdmin()) G.sel.mode = 'duel';
    // v4.0 — every new match pops the 4-slot loadout picker first ("판마다 고르기").
    // `fromPicker` is set by Core.confirmMatchLoadout; `skipPicker` is only for test hooks.
    var specialFixed = (G.sel.mode === 'sniper1' || G.sel.mode === 'melee' || G.sel.mode === 'gungame');
    if (!opts.fromPicker && !opts.skipPicker && !specialFixed) { Core.openMatchLoadout(opts); return; }
    closePickerUI();
    var sel = G.sel;
    if (sel.teamSize == null) sel.teamSize = G.save.team_size || 3;
    sel.teamSize = clamp(Math.round(sel.teamSize) || 3, 2, 5);
    sel.topSize = clamp(Math.round(sel.topSize) || 1, 1, 5);
    var oc = (RA.Online && RA.Online.pendingMatch) ? RA.Online.pendingMatch : null;
    var mode = sel.mode, top = mode === 'top', training = mode === 'train', raid = mode === 'one10';
    if (raid && !Core.isAdmin()) { raid = false; mode = sel.mode = 'duel'; }
    var ffa = mode === 'ffa', boss = mode === 'boss';
    var sn1 = mode === 'sniper1', ml1 = mode === 'melee', gg = mode === 'gungame', lg1 = mode === 'lowgrav', tb1 = mode === 'turbo'; // v19.0 — 2 new special modes
    // v11.0 special modes: melee-only uses the equipped melee loadout weapon (fallback katana)
    var meleeW = 'katana';
    try {
      var mlw = (G.save && G.save.loadout) ? G.save.loadout.melee : '';
      if (mlw && RA.WEAPONS[mlw] && RA.WEAPONS[mlw].melee && Core.isWeaponUnlocked(mlw)) meleeW = mlw;
    } catch (eMl) {}
    var teamSize = training ? 1 : (top ? sel.topSize : (mode === 'team' ? sel.teamSize : 1));
    var mapId = training ? 'training' : sel.map;
    G.map = RA.MAPS[mapId]; G.mapId = mapId; G.topdown = top;
    Core.questEvent('map', mapId);
    G.online = oc ? { kind: oc.kind, code: oc.code, targetKills: oc.targetKills || 0, timeLimitS: oc.timeLimitS || 60 } : null;
    G.match = { mode: mode, top: top, training: training, raid: raid, ffa: ffa, boss: boss, teamSize: teamSize, enemyCount: raid ? 10 : (ffa ? 5 : (boss ? 1 : teamSize)), diff: sel.diff, mapId: mapId, firstTo: oc ? 99 : (boss ? 1 : (gg ? 6 : 5)), killGoal: ffa ? 5 : (gg ? 6 : 0), score: [0, 0], round: 1, over: false, forcedLoss: false,
      sniperOne: sn1, meleeOnly: ml1, gunGame: gg, lowGrav: lg1, turbo: tb1, meleeWeapon: meleeW, ggWeapon: gg ? 'ar' : '' };
    G.annihilator = null;
    G.spectate = null; if (document.body) document.body.classList.remove('spectating'); var spb0 = $('spectateBar'); if (spb0) spb0.classList.add('hidden'); spUiKey = '';
    G.pstats = { kills: 0, deaths: 0, headshots: 0, damage: 0 };
    G.comboN = 0; G.comboT = 0; G.paused = false; G.state = training ? 'playing' : 'countdown'; G.countdown = 3.0;
    G.projectiles = []; G.bannerT = 0; G.calloutT = 0; G.killstreakT = 0;
    Core.hideCountdown();
    var ksEl1 = $('killstreak'); if (ksEl1) ksEl1.className = '';
    var wtEl1 = $('weaponToast'); if (wtEl1) { wtEl1.classList.add('hidden'); wtEl1.classList.remove('show'); }
    var rrEl1 = $('reloadRing'); if (rrEl1) rrEl1.classList.add('hidden');
    var hfEl1 = $('hitFlash'); if (hfEl1) hfEl1.className = 'layer';
    var mfEl1 = $('muzzleFlash'); if (mfEl1) mfEl1.className = 'layer';
    G.targets = [];
    if (training) {
      G.targets = (G.map.targets || []).map(function (t) {
        return { x: t.x, baseZ: t.z, z: t.z, range: t.range, type: t.type, amp: t.amp || 0, speed: t.speed || 0, dir: 1, hp: 80, maxHp: 80, alive: true, respawnT: 0, yaw: -Math.PI / 2, hitFlash: 0 };
      });
    }
    buildEntities();
    // v11.0 — special modes: force bot weapons too (sniper-only / melee-only)
    if (sn1 || ml1) {
      var forceW = sn1 ? 'sniper' : meleeW;
      for (var fe = 1; fe < G.ents.length; fe++) { G.ents[fe].weapon = forceW; G.ents[fe].botWeapon = forceW; }
    }
    if (sn1 || ml1 || gg || lg1 || tb1) { try { Core.questEvent('smode', mode); } catch (eSm1) {} }   /* v19.0 — special-mode maniac badge */
    if (oc && oc.kind === 'pvp' && RA.PVP && RA.PVP.onMatchBuilt) { try { RA.PVP.onMatchBuilt(oc); } catch (ePvB) {} }
    Core.resetAdminCheats();
    G.screen = 'game';
    try { if (RA.Mod && RA.Mod.push) RA.Mod.push(); } catch (eModP) {}   /* v16.0 — online where=match */
    document.body.classList.add('in-game');
    $('lobby').classList.add('hidden'); $('armory').classList.add('hidden');
    var qs0 = $('quests'); if (qs0) qs0.classList.add('hidden');
    var onl0 = $('online'); if (onl0) onl0.classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('killfeed').innerHTML = ''; $('banner').className = ''; $('callout').className = ''; $('reloadBar').classList.add('hidden');
    $('deathNote').classList.remove('show');
    var touch = $('touch'); touch.classList.toggle('td', top); touch.classList.toggle('training', training);
    if (top) {
      if (r && r.hideCanvas) r.hideCanvas();
      $('fx').classList.add('hidden'); $('td').classList.remove('hidden');
      RA.TD.loadMap(G.map);
    } else {
      $('td').classList.add('hidden');
      if (r && r.showCanvas) r.showCanvas();
      $('fx').classList.remove('hidden');
      RA.FPS.loadMap(G.map);
    }
    $('trainHud').classList.toggle('hidden', !training);
    $('btnInfinite').classList.toggle('hidden', !training);
    $('hud').classList.toggle('training', training);
    $('hud').classList.toggle('td', top);
    $('btnInfinite').classList.add('on');
    Core.syncAdminCheatUI();
    if (Core.syncCursor) Core.syncCursor();
    if (oc && RA.Online && RA.Online.onMatchStart) { try { RA.Online.onMatchStart(oc); } catch (eOn) {} }
    if (oc && oc.kind === 'pvp' && RA.PVP && RA.PVP.onMatchStart) { try { RA.PVP.onMatchStart(oc); } catch (ePvS) {} }
    startRound();
    lastTs = 0;
  };

  function startRound() {
    respawnAll();
    Core.resetSpectate();
    G.projectiles = [];
    G.annihilator = null;
    G.comboN = 0; G.comboT = 0;
    hideScoreboard();
    $('killfeed').innerHTML = '';
    $('banner').className = '';
    Core.hideCountdown();
    var ksR = $('killstreak'); if (ksR) ksR.className = '';
    G.killstreakT = 0;
    if (G.topdown) RA.TD.startRound(); else RA.FPS.startRound();
    G.state = G.match.training ? 'playing' : 'countdown';
    G.countdown = 3.0; G.roundResultShown = false; G._lastCount = null;
    updateScoreboard();
    if (G.match.training) {
      Core.showBanner('훈련 시작', '60초 · 표적을 격파하라', 'go', 1.4);
      RA.Sfx.play('go');
      showHint('표적의 머리(금색)를 노리면 헤드샷 보너스! 1~4 키 · Q/E · 휠로 4칸 로드아웃 무기 교체');
    } else if (G.match.round === 1) {
      showHint(Core.isPcInput() ? 'WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드(부스트) · R 재장전 · 1~4 무기' : '왼쪽 스틱 이동 · 오른쪽 드래그 조준 · 슬라이드 부스트 → 슬라이드 점프로 가속 유지');
    }
  }
  function updateScoreboard() {
    if (!G.match) return;
    var a = G.match.score[0], b = G.match.score[1];
    $('scoreA').textContent = a;
    $('scoreB').textContent = b;
    var pa = $('pipsA'), pb = $('pipsB'), i;
    if (pa) for (i = 0; i < pa.children.length; i++) pa.children[i].classList.toggle('on', i < Math.min(5, a));
    if (pb) for (i = 0; i < pb.children.length; i++) pb.children[i].classList.toggle('on', i < Math.min(5, b));
    var ta = $('tagA'), tb = $('tagB');
    var multi = G.match.teamSize > 1 || G.match.raid;
    if (ta) ta.textContent = G.match.boss ? 'YOU' : (multi ? 'ALPHA' : 'YOU');
    if (tb) tb.textContent = G.match.boss ? 'BOSS' : (multi ? 'OMEGA' : 'ENEMY');
    if (G.match.training) { $('hudRound').textContent = 'TRAINING'; $('hudMode').textContent = '60 SEC'; }
    else if (G.match.boss) { $('hudRound').textContent = 'BOSS RAID'; $('hudMode').textContent = 'MEGA TITAN'; }
    else if (G.match.ffa) { $('hudRound').textContent = 'ROUND ' + G.match.round; $('hudMode').textContent = 'FFA ' + Math.min(G.match.killGoal || 5, G.pstats ? G.pstats.kills : 0) + '/' + (G.match.killGoal || 5) + ' KILL'; }
    else {
      $('hudRound').textContent = 'ROUND ' + G.match.round;
      var ts2 = G.match.teamSize;
      $('hudMode').textContent = G.match.raid ? '1V10 RAMPAGE' : (G.match.top ? 'TOP ' + ts2 + 'V' + ts2 : (ts2 > 1 ? ts2 + 'V' + ts2 + ' TEAM' : 'SOLO DUEL'));
    }
  }

  function roundWin(team) {
    if (G.state !== 'playing') return;
    G.match.score[team]++;
    G.state = 'roundend'; G.stateTimer = 5.2; // v6.0 — 5.2s intermission so players can swap weapons
    G.match.over = G.match.score[team] >= G.match.firstTo;
    if (G.match.boss) {
      Core.showBanner(team === 0 ? 'BOSS DOWN' : 'DEFEATED', team === 0 ? '메가 보스 격파! · 열쇠 보상 획득' : '메가 보스에게 패배...', team === 0 ? 'win' : 'lose', 2.3);
    } else if (G.match.ffa) {
      Core.showBanner(team === 0 ? 'ROUND WIN' : 'ROUND LOST', (team === 0 ? '라운드 승리' : '라운드 패배') + ' · YOU ' + G.match.score[0] + ' : ' + G.match.score[1] + ' BOT', team === 0 ? 'win' : 'lose', 2.3);
    } else {
      Core.showBanner(team === 0 ? 'ROUND WIN' : 'ROUND LOST', (team === 0 ? '라운드 승리' : '라운드 패배') + ' · ALPHA ' + G.match.score[0] + ' : ' + G.match.score[1] + ' OMEGA', team === 0 ? 'win' : 'lose', 2.3);
    }
    RA.Sfx.play(team === 0 ? 'roundFanfare' : 'roundLose');
    updateScoreboard();
  }

  function finishMatch(forcedLoss) {
    var m = G.match, p = G.pstats, s = G.save;
    var win = forcedLoss ? false : m.score[0] >= m.firstTo;
    var diff = RA.DIFFS[m.diff];
    // career stats
    s.wins += win ? 1 : 0; s.losses += win ? 0 : 1; s.matches += 1;
    s.kills += p.kills; s.deaths += p.deaths; s.hs += p.headshots;
    if (win) { s.streak += 1; if (s.streak > s.best_streak) s.best_streak = s.streak; } else s.streak = 0;
    var oldRp = s.rp, newRp = Math.max(0, oldRp + (win ? diff.rpWin : diff.rpLoss));
    var rpDelta = newRp - oldRp;
    var admNow = Core.isAdmin();
    var oldRank = RA.rankFor(oldRp), newRank = RA.rankFor(newRp);
    // MVP
    var mvp = null, best = -1e9;
    G.ents.forEach(function (e) { var sc = e.kills * 100 + e.damage * 0.5 + e.headshots * 40 - e.deaths * 15; if (sc > best) { best = sc; mvp = e; } });
    var mvpIsPlayer = !!(mvp && mvp.isPlayer);
    var keysEarned = (win && !m.training) ? 1 : 0;
    s.rp = newRp;
    Core.saveSet('wins', s.wins); Core.saveSet('losses', s.losses); Core.saveSet('matches', s.matches);
    Core.saveSet('kills', s.kills); Core.saveSet('deaths', s.deaths); Core.saveSet('hs', s.hs);
    Core.saveSet('streak', s.streak); Core.saveSet('best_streak', s.best_streak);
    Core.saveSet('rp', s.rp);
    if (keysEarned) { Core.addKeys(keysEarned); Core.questEvent('win', 1); }
    Core.questEvent('play', 1);
    Core.questEvent('streak', s.streak);
    G.state = 'matchend'; G.paused = false; m.over = true;
    if (RA.FPS && RA.FPS.stopDance) RA.FPS.stopDance(); // v4.3: dance ends with the match
    Core.resetSpectate();
    exitPointerLock();
    var tierUp = !admNow && newRank.index > oldRank.index, tierDown = !admNow && newRank.index < oldRank.index;
    var modeName = Core.modeLabel(m);
    var firstTxt = m.boss ? (win ? 'BOSS RAID · 메가 보스 격파' : 'BOSS RAID') : (m.ffa ? ('5선승 · 선착 ' + (m.killGoal || 5) + '킬') : ('FIRST TO ' + m.firstTo));
    var html = '';
    html += '<div class="modal-title ' + (win ? 'win' : 'lose') + '"><div class="mt-kicker">MATCH ' + (forcedLoss ? 'FORFEIT' : 'COMPLETE') + ' · ' + modeName.toUpperCase() + '</div><h2>' + (win ? 'VICTORY' : 'DEFEAT') + '</h2><p>' + (win ? '승리! · ' : '패배 · ') + G.map.name + ' · ' + firstTxt + (forcedLoss ? ' · 기권' : '') + '</p></div>';
    html += '<div class="score-big"><span class="s0">' + m.score[0] + '</span><i>:</i><span class="s1">' + m.score[1] + '</span></div>';
    if (mvp) html += '<div class="mvb-row"><span class="mvp-badge">★ MVP</span><span class="mvp-name">' + mvp.name + (mvpIsPlayer ? '' : ' · BOT') + ' · ' + mvp.kills + '킬 ' + mvp.headshots + 'HS</span></div>';
    html += '<div class="prog-row">';
    html += '<div class="prog-box"><div class="pb-ic gold"><svg class="ic"><use href="#i-key"></use></svg></div><div><span>획득 열쇠</span><b class="gold">+' + keysEarned + ' 🔑</b></div></div>';
    html += '<div class="prog-box"><div class="pb-ic"><b style="font-family:\'Barlow Condensed\';font-size:14px">RP</b></div><div><span>' + (admNow ? maxRank().name + ' 랭크 · 만렙 MAX' : newRank.rank.name + ' 랭크') + '</span><b class="' + (rpDelta >= 0 ? 'up' : 'down') + '">' + (rpDelta >= 0 ? '+' : '') + rpDelta + ' RP</b></div></div>';
    html += '</div>';
    if (tierUp) html += '<div class="tier-up">▲ 티어 승급 — ' + newRank.rank.name + ' 달성!</div>';
    else if (tierDown) html += '<div class="tier-up" style="background:rgba(255,59,92,.1);border-color:rgba(255,59,92,.4);color:#ffa6b4">▼ 티어 하락 — ' + newRank.rank.name + '</div>';
    html += '<div class="sum-stats">';
    html += '<div class="sum-stat k"><b>' + p.kills + '</b><span>처치</span></div>';
    html += '<div class="sum-stat d"><b>' + p.deaths + '</b><span>사망</span></div>';
    html += '<div class="sum-stat h"><b>' + p.headshots + '</b><span>헤드샷</span></div>';
    html += '<div class="sum-stat"><b>' + Math.round(p.damage) + '</b><span>피해량</span></div>';
    html += '</div>';
    html += '<div class="modal-actions"><button class="mbtn" data-act="lobby">로비로</button><button class="mbtn primary" data-act="rematch">재대결</button></div>';
    openModal(html);
    RA.Sfx.play(win ? 'matchWin' : 'matchLose');
    // v5.1 — real-time PvP: clear the PvP runtime state right when the result modal opens
    // (cheat guard lifts, chip hides, quick-match rooms disband).
    if (G.pvp && RA.PVP && RA.PVP.onMatchFinished) { try { RA.PVP.onMatchFinished(); } catch (ePvF) {} }
    // Phase 2 — Supabase: push career stats to the global leaderboard (auto, no login).
    if (window.RA.Supa && RA.Supa.on) {
      try {
        if (RA.Supa.hasNickname()) RA.Supa.syncFromSave(s);
        else if (!window.__raNickNudge) { window.__raNickNudge = 1; toast('닉네임을 정하면 전 세계 랭킹에 기록이 올라가요 · 온라인 탭'); }
      } catch (eSync) {}
    }
  }
  Core.finishMatch = finishMatch;

  Core.finishTraining = function () {
    if (!G.match || !G.match.training || G.state === 'matchend') return;
    var tr = G.train, s = G.save;
    var score = Math.round(tr.score);
    var acc = tr.shots ? Math.round(tr.hits / tr.shots * 100) : 0;
    var newBest = score > s.train_best;
    if (newBest) { s.train_best = score; Core.saveSet('train_best', score); }
    Core.questEvent('train', score);
    var rangeKeys = 0;
    var keyBonus = '';
    if (score >= 15 && G.quests && G.quests.rangeKeyDate !== todayStr()) {
      G.quests.rangeKeyDate = todayStr();
      saveQuests();
      Core.addKeys(1);
      rangeKeys = 1;
      keyBonus = '<div class="tier-up">🔑 훈련장 15점 돌파 보너스 +1 열쇠!</div>';
    }
    G.state = 'matchend';
    if (RA.FPS && RA.FPS.stopDance) RA.FPS.stopDance(); // v4.3: dance ends with the match
    exitPointerLock();
    var html = '';
    html += '<div class="modal-title win"><div class="mt-kicker">TRAINING COMPLETE · 60 SEC</div><h2>훈련 종료</h2><p>' + (newBest ? 'NEW RECORD!' : '훈련 결과') + '</p></div>';
    html += '<div class="score-big"><span class="s0">' + score + '</span><i>PTS</i></div>';
    html += '<div class="prog-row">';
    html += '<div class="prog-box"><div class="pb-ic gold"><svg class="ic"><use href="#i-key"></use></svg></div><div><span>획득 열쇠</span><b class="gold">+' + rangeKeys + ' 🔑</b></div></div>';
    html += '<div class="prog-box"><div class="pb-ic"><svg class="ic"><use href="#i-target"></use></svg></div><div><span>최고 기록</span><b class="up">' + s.train_best + ' PTS</b></div></div>';
    html += '</div>';
    html += '<div class="sum-stats">';
    html += '<div class="sum-stat k"><b>' + acc + '%</b><span>명중률</span></div>';
    html += '<div class="sum-stat h"><b>' + tr.hits + '</b><span>명중</span></div>';
    html += '<div class="sum-stat"><b>' + tr.shots + '</b><span>발사</span></div>';
    html += '<div class="sum-stat"><b>' + score + '</b><span>점수</span></div>';
    html += '<div class="sum-stat h"><b>×' + (tr.hsComboBest || 0) + '</b><span>헤드샷 콤보</span></div>';
    html += '</div>';
    html += keyBonus;
    html += '<div class="modal-actions"><button class="mbtn" data-act="lobby">로비로</button><button class="mbtn primary" data-act="retryTrain">다시 도전</button></div>';
    openModal(html);
    RA.Sfx.play('matchWin');
  };

  function exitPointerLock() {
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {}
  }

  function toLobby(tab) {
    closeModal();
    try { Core.closeMatchSheet(); } catch (eMs) {}
    try { Core.closeSheet(true); } catch (eSh) {}
    if (RA.Hub && RA.Hub.hardStop) { try { RA.Hub.hardStop(); } catch (eHub) {} }
    if (picker.open) closePickerUI();
    var toOnline = tab === 'online';
    G.screen = 'lobby'; G.state = 'lobby'; G.paused = false;
    document.body.classList.remove('in-game');
    Core.resetAdminCheats();
    hideScoreboard();
    Core.hideCountdown();
    G.killstreakT = 0;
    $('hud').classList.add('hidden'); $('touch').classList.remove('td');
    var onlEl = $('online');
    ['lobby', 'armory', 'quests', 'online'].forEach(function (sid) { var el = $(sid); if (el && el.parentNode !== $('sheetBody')) el.classList.add('hidden'); });
    if (onlEl && onlEl.parentNode !== $('sheetBody')) onlEl.classList.add('hidden');
    $('banner').className = ''; $('callout').className = ''; $('killfeed').innerHTML = '';
    var ksL = $('killstreak'); if (ksL) ksL.className = '';
    var wtL = $('weaponToast'); if (wtL) { wtL.classList.add('hidden'); wtL.classList.remove('show'); }
    var rrL = $('reloadRing'); if (rrL) rrL.classList.add('hidden');
    var hfL = $('hitFlash'); if (hfL) hfL.className = 'layer';
    var mfL = $('muzzleFlash'); if (mfL) mfL.className = 'layer';
    $('deathNote').classList.remove('show'); $('scope').classList.add('hidden');
    $('vignette').style.opacity = 0;
    var haL0 = $('hurtArc'); if (haL0) haL0.style.opacity = 0;
    exitPointerLock();
    RA.FPS.clearInput(); RA.FPS.resetFX();
    if (RA.TD) RA.TD.resetFX();
    try { if (RA.Mod && RA.Mod.push) RA.Mod.push(); } catch (eModP2) {}   /* v16.0 — online where update */
    renderLobby();
    // v9.0 — ALWAYS return to the walkable 3D lobby hub (no 2D menu screen in front)
    G.tab = 'play';
    if (RA.Hub && RA.Hub.enter) { try { if (RA.Hub.enter()) { if (toOnline) Core.openSheet('online'); } else { G.screen = 'lobby'; $('lobby').classList.remove('hidden'); } } catch (eHb) { G.screen = 'lobby'; $('lobby').classList.remove('hidden'); } }
    else { G.screen = 'lobby'; $('lobby').classList.remove('hidden'); }
    Core.loadConfig();
    Core.syncCursor();
  }
  Core.toLobby = toLobby;

  /* ---- v4.5 PC 3D 전투 중 마우스 커서 숨김 ---- */
  // body.paused / body.topdown / body.fps-cursor-hide are recomputed from the live state
  // whenever the match, pause, modal, drawer or scoreboard changes. CSS hides the cursor
  // only while body has `pc-input in-game fps-cursor-hide` and is not paused / top-down.
  function anyOverlayOpen() {
    var ids = ['modal', 'matchLoadoutModal', 'adminConsole', 'authOverlay', 'crateOverlay', 'adminCheatDrawer'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el && !el.classList.contains('hidden')) return true;
    }
    return false;
  }
  Core.syncCursor = function () {
    var body = document.body; if (!body) return;
    var b = body.classList;
    var inGame = !!(G && G.screen === 'game' && b.contains('in-game'));
    var paused = !!(inGame && G.paused);
    var top = !!(inGame && G.topdown);
    b.toggle('paused', paused);
    b.toggle('topdown', top);
    var hide = !!(inGame && b.contains('pc-input') && !paused && !top &&
      G.state !== 'matchend' && !anyOverlayOpen());
    b.toggle('fps-cursor-hide', hide);
  };

  function forfeit() {
    closeModal();
    G.paused = false;
    if (G.online && RA.Online && RA.Online.forfeitMatch) { RA.Online.forfeitMatch(); return; }
    if (G.match && G.match.training) { toLobby(); return; }
    if (G.match) { finishMatch(true); }
  }

  /* ============================================================
     MODALS
     ============================================================ */
  function openModal(html) {
    var card = $('modalCard');
    card.classList.remove('qr-modal-card');
    card.dataset.fromPause = '';   // clear stale settings-origin flag for every new modal
    card.innerHTML = '<button type="button" class="ra-x modal-x" id="modalX" data-act="modalClose" aria-label="닫기">✕</button>' + html;
    $('modal').classList.remove('hidden');
    if (Core.syncCursor) Core.syncCursor();
  }
  function closeModal() {
    $('modal').classList.add('hidden');
    $('modalCard').innerHTML = '';
    if (Core.syncCursor) Core.syncCursor();
  }
  function togglePause() {
    if (G.screen !== 'game') return;
    if (G.state === 'matchend') return;
    if (G.paused) { G.paused = false; closeModal(); lastTs = 0; return; }
    G.paused = true;
    exitPointerLock();
    if (!G.topdown) RA.FPS.clearInput();
    if (RA.FPS && RA.FPS.stopDance) RA.FPS.stopDance(); // v4.3: pause ends the dance (FPS & top-down)
    var isOn = !!G.online;
    var modeName = isOn ? (G.online.kind === 'pvp' ? '실시간 온라인 PvP' : (G.online.kind === 'room' ? '온라인 방 대결' : '온라인 도전장')) : Core.modeLabel(G.match);
    var html = '<div class="modal-title"><div class="mt-kicker">PAUSED</div><h2>일시정지</h2><p>' + modeName + ' · ' + G.map.name + '</p></div>';
    html += '<div class="modal-actions"><button class="mbtn" data-act="forfeit">' + (G.match.training ? '훈련 종료' : (isOn ? '기권 · 포기' : '기권 · 로비로')) + '</button><button class="mbtn primary" data-act="resume">계속하기</button></div>';
    if (!G.match.training) html += '<button class="mbtn" style="width:100%;margin-top:8px" data-act="swapWeapons">🔫 무기 바꾸기 (다음 라운드)</button>';
    html += '<button class="mbtn" style="width:100%;margin-top:8px" data-act="openSettings">설정</button>';
    openModal(html);
  }
  function openSettings(fromPause) {
    var s = G.save;
    var html = '<div class="modal-title"><div class="mt-kicker">SETTINGS</div><h2>설정</h2><p>' + (fromPause ? '일시정지됨' : 'GAME OPTIONS') + '</p></div>';
    html += Core.playerStatsCardHtml();
    html += '<div class="set-row"><div class="sl"><b>조준 감도</b><span>마우스 · 터치 드래그 민감도</span></div><div style="display:flex;align-items:center;gap:8px"><input type="range" class="slider" id="setSens" min="0.4" max="2.4" step="0.1" value="' + s.sens + '"><span class="sens-val" id="setSensVal">' + Number(s.sens).toFixed(1) + 'x</span></div></div>';
    html += '<div class="set-row"><div class="sl"><b>사운드</b><span>효과음 켜기 / 끄기</span></div><button class="switch' + (s.sound ? ' on' : '') + '" id="swSound" aria-label="사운드"></button></div>';
    /* v31.0 — ⚡ effect quality one-tap presets: 저 / 중 / 고 (kill burst · vignette · decal · ring in one go) */
    var FXQ = [['low', '저'], ['mid', '중'], ['high', '고']];
    var fxqCur = Core.fxQualityDetect();
    html += '<div class="set-row set-fxq-row"><div class="sl"><b>⚡ 이펙트 품질</b><span>킬 버스트·킬 비네트·데칼·링을 한 번에 · 저 = 저사양/배터리 절약 · 중 = 기본 · 고 = 풀 이펙트</span></div><div class="set-langs set-fxq" id="setFxQuality">' +
      FXQ.map(function (d) { return '<button type="button" class="set-lang-btn set-fxq-btn' + (fxqCur === d[0] ? ' on' : '') + '" data-fx="' + d[0] + '" aria-pressed="' + (fxqCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v32.0 — 🎛 effect-quality custom presets C1~C3 (ra_fx_custom_1..3): save the current 7 fx keys / one-tap restore
       v33.0 — editable preset names (max 8 chars, ra_fx_custom_name_1..3) + × delete button for saved slots */
    if (!G.fxCustomSlot || G.fxCustomSlot < 1 || G.fxCustomSlot > 3) G.fxCustomSlot = 1;
    var fxcCur = G.fxCustomSlot;
    html += '<div class="set-row set-fxc-row"><div class="sl"><b>🎛 커스텀 프리셋</b><span>현재 이펙트 10가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기</span></div><div class="set-fxc-wrap"><div class="set-langs set-fxc" id="setFxCustom" role="group" aria-label="커스텀 이펙트 프리셋">';
    for (var fci = 1; fci <= 3; fci++) {
      var fcs = Core.fxCustomLoad(fci);
      var fcl = Core.fxCustomLabel(fci);
      html += '<span class="set-fxc-cell">' +
        '<button type="button" class="set-lang-btn set-fxc-btn' + (fxcCur === fci ? ' on' : '') + (fcs ? ' has' : '') + '" data-fxc="' + fci + '" aria-pressed="' + (fxcCur === fci) + '" title="' + sktEsc(fcs ? fcl + ' · 저장된 이펙트 복원' : fcl + ' · 비어 있음') + '">' + sktEsc(fcl) + (fcs ? '<i class="set-fxc-dot"></i>' : '') + '</button>' +
        (fcs ? '<button type="button" class="set-fxc-del" data-fxc-del="' + fci + '" title="' + sktEsc(fcl + ' 프리셋 지우기') + '" aria-label="' + sktEsc(fcl + ' 프리셋 지우기') + '">×</button>' : '') +
        '</span>';
    }
    html += '<button type="button" class="skt-btn acc set-fxc-save" id="setFxCustomSave" title="현재 이펙트 10가지를 선택한 슬롯에 저장">💾 저장</button></div>' +
      '<div class="set-fxc-name-row"><input type="text" id="setFxcNameIn" class="skt-name-in set-fxc-name-in" maxlength="8" autocomplete="off" spellcheck="false" placeholder="이름 (최대 8자)" aria-label="커스텀 프리셋 이름 (최대 8자)" value="' + sktEsc(Core.fxCustomNameRaw(fxcCur)) + '"><button type="button" class="skt-btn set-fxc-name-save" id="setFxcNameSave">✏️ 이름 저장</button></div></div></div>';
    /* v26.0 — bullet decal option · v28.0 — lifetime seconds: 끄기 / 3초 / 6초 / 12초 (legacy basic→3초, long→6초 auto-mapped) */
    var DCAL = [['off', '끄기'], ['3', '3초'], ['6', '6초'], ['12', '12초']];
    var dcmRaw = s.decal_mode;
    var dcmCur = (dcmRaw === 'off') ? 'off' : (dcmRaw === '12' ? '12' : ((dcmRaw === '6' || dcmRaw === 'long') ? '6' : '3'));
    html += '<div class="set-row"><div class="sl"><b>탄착 데칼 <span class="set-slot-badge" id="decalSlotBadge" role="status" aria-label="탄착 데칼 슬롯 사용률" title="탄착 데칼 슬롯 사용률">0 / 128</span></b><span>벽·바닥에 남는 총알 자국 · 끄기 / 3초 / 6초 / 12초</span></div><div class="set-langs set-dcal-row" id="setDecal">' +
      DCAL.map(function (d) { return '<button type="button" class="set-lang-btn set-decal-btn' + (dcmCur === d[0] ? ' on' : '') + '" data-decal="' + d[0] + '" aria-pressed="' + (dcmCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v27.0 — kill vignette intensity: 끄기 / 약하게 / 기본 / 강하게 */
    var KVM = [['off', '끄기'], ['weak', '약하게'], ['basic', '기본'], ['strong', '강하게']];
    var kvCur = (s.killvig_mode === 'off' || s.killvig_mode === 'weak' || s.killvig_mode === 'strong') ? s.killvig_mode : 'basic';
    html += '<div class="set-row"><div class="sl"><b>킬 비네트</b><span>처치 순간 화면 가장자리 색 번쩍임 · 끄기 / 약하게 / 기본 / 강하게</span></div><div class="set-langs set-kv-row" id="setKillVig">' +
      KVM.map(function (d) { return '<button type="button" class="set-lang-btn set-kv-btn' + (kvCur === d[0] ? ' on' : '') + '" data-kv="' + d[0] + '" aria-pressed="' + (kvCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v27.0 — decal size option: 작게 / 기본 / 크게 */
    var DSC = [['small', '작게'], ['basic', '기본'], ['large', '크게']];
    var dsCur = (s.decal_size === 'small' || s.decal_size === 'large') ? s.decal_size : 'basic';
    html += '<div class="set-row"><div class="sl"><b>탄착 데칼 크기</b><span>벽·바닥 총알 자국 크기 · 작게 / 기본 / 크게</span></div><div class="set-langs set-dsz-row" id="setDecalSize">' +
      DSC.map(function (d) { return '<button type="button" class="set-lang-btn set-dsz-btn' + (dsCur === d[0] ? ' on' : '') + '" data-ds="' + d[0] + '" aria-pressed="' + (dsCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v28.0 — kill burst intensity: 끄기 / 기본 / 강하게 */
    var KBM = [['off', '끄기'], ['basic', '기본'], ['strong', '강하게']];
    var kbCur = (s.killburst_mode === 'off' || s.killburst_mode === 'strong') ? s.killburst_mode : 'basic';
    html += '<div class="set-row"><div class="sl"><b>킬 버스트</b><span>처치 순간 스킨 파티클 폭발 · 끄기 / 기본 / 강하게</span></div><div class="set-langs set-kb-row" id="setKillBurst">' +
      KBM.map(function (d) { return '<button type="button" class="set-lang-btn set-kb-btn' + (kbCur === d[0] ? ' on' : '') + '" data-kb="' + d[0] + '" aria-pressed="' + (kbCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v30.0 — kill shockwave ring count: 1 / 3 / 4 (ra_killring_count) */
    var KRING = [['1', '1개'], ['3', '3개'], ['4', '4개']];
    var krcCur = (s.killring_count === 1 || s.killring_count === 4) ? String(s.killring_count) : '3';
    html += '<div class="set-row"><div class="sl"><b>쇼크웨이브 링</b><span>처치 순간 퍼지는 충격파 링 개수 · 1개 / 3개 / 4개</span></div><div class="set-langs set-kr-row" id="setKillRing">' +
      KRING.map(function (d) { return '<button type="button" class="set-lang-btn set-kr-btn' + (krcCur === d[0] ? ' on' : '') + '" data-kr="' + d[0] + '" aria-pressed="' + (krcCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v31.0 — shockwave ring thickness: 얇게 / 기본 / 두껍게 (ra_killring_width) */
    var KRWG = [['thin', '얇게'], ['basic', '기본'], ['thick', '두껍게']];
    var krwCur = (s.killring_width === 'thin' || s.killring_width === 'thick') ? s.killring_width : 'basic';
    html += '<div class="set-row"><div class="sl"><b>쇼크웨이브 링 두께</b><span>처치 순간 퍼지는 충격파 링 굵기 · 얇게 / 기본 / 두껍게</span></div><div class="set-langs set-krw-row" id="setKillRingW">' +
      KRWG.map(function (d) { return '<button type="button" class="set-lang-btn set-krw-btn' + (krwCur === d[0] ? ' on' : '') + '" data-krw="' + d[0] + '" aria-pressed="' + (krwCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v32.0 — shockwave ring colour: 스킨색 / 골드 / 시안 / 화이트 (ra_killring_color, default skin) */
    var KRCOL = [['skin', '스킨색'], ['gold', '골드'], ['cyan', '시안'], ['white', '화이트']];
    var krcolCur = (s.killring_color === 'gold' || s.killring_color === 'cyan' || s.killring_color === 'white') ? s.killring_color : 'skin';
    html += '<div class="set-row"><div class="sl"><b>쇼크웨이브 링 색</b><span>처치 순간 퍼지는 충격파 링 색 · 스킨색 / 골드 / 시안 / 화이트</span></div><div class="set-langs set-krcol-row" id="setKillRingC">' +
      KRCOL.map(function (d) { return '<button type="button" class="set-lang-btn set-krcol-btn' + (krcolCur === d[0] ? ' on' : '') + '" data-krcol="' + d[0] + '" aria-pressed="' + (krcolCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v33.0 — shockwave ring style: 실선 / 점선 / 이중 (ra_killring_style, default solid) */
    var KRS = [['solid', '실선'], ['dashed', '점선'], ['double', '이중']];
    var krsCur = (s.killring_style === 'dashed' || s.killring_style === 'double') ? s.killring_style : 'solid';
    html += '<div class="set-row"><div class="sl"><b>쇼크웨이브 링 스타일</b><span>처치 순간 퍼지는 충격파 링 모양 · 실선 / 점선 / 이중</span></div><div class="set-langs set-krs-row" id="setKillRingS">' +
      KRS.map(function (d) { return '<button type="button" class="set-lang-btn set-krs-btn' + (krsCur === d[0] ? ' on' : '') + '" data-krs="' + d[0] + '" aria-pressed="' + (krsCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v34.0 — shockwave ring spin speed for the dashed ring: 느리게 / 기본 / 빠르게 (ra_killring_spin, default basic) */
    var KRSP = [['slow', '느리게'], ['basic', '기본'], ['fast', '빠르게']];
    var krspCur = (s.killring_spin === 'slow' || s.killring_spin === 'fast') ? s.killring_spin : 'basic';
    html += '<div class="set-row"><div class="sl"><b>쇼크웨이브 링 회전 속도</b><span>점선 링이 도는 속도 · 느리게 / 기본 / 빠르게</span></div><div class="set-langs set-krsp-row" id="setKillRingSpin">' +
      KRSP.map(function (d) { return '<button type="button" class="set-lang-btn set-krsp-btn' + (krspCur === d[0] ? ' on' : '') + '" data-krsp="' + d[0] + '" aria-pressed="' + (krspCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v35.0 — shockwave ring dash spacing for the dashed ring: 촘촘하게 / 기본 / 넓게 (ra_killring_dash, default basic) */
    var KRD = [['tight', '촘촘하게'], ['basic', '기본'], ['wide', '넓게']];
    var krdCur = (s.killring_dash === 'tight' || s.killring_dash === 'wide') ? s.killring_dash : 'basic';
    html += '<div class="set-row"><div class="sl"><b>쇼크웨이브 링 대시 간격</b><span>점선 링의 대시 길이와 간격 · 촘촘하게 / 기본 / 넓게</span></div><div class="set-langs set-krd-row" id="setKillRingDash">' +
      KRD.map(function (d) { return '<button type="button" class="set-lang-btn set-krd-btn' + (krdCur === d[0] ? ' on' : '') + '" data-krd="' + d[0] + '" aria-pressed="' + (krdCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v29.0 — decal fade curve: 부드럽게 / 선명하게 */
    var DFD = [['smooth', '부드럽게'], ['crisp', '선명하게']];
    var dfCur = (s.decal_fade === 'crisp') ? 'crisp' : 'smooth';
    html += '<div class="set-row"><div class="sl"><b>탄착 데칼 페이드</b><span>벽·바닥 총알 자국이 사라지는 방식 · 부드럽게 / 선명하게</span></div><div class="set-langs set-dfd-row" id="setDecalFade">' +
      DFD.map(function (d) { return '<button type="button" class="set-lang-btn set-dfd-btn' + (dfCur === d[0] ? ' on' : '') + '" data-df="' + d[0] + '" aria-pressed="' + (dfCur === d[0]) + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    /* v29.0 — settings backup / restore code card (RA-SET:…) · v30.0 — 프리셋 포함 toggle + 📱 백업 QR */
    var bkIncOn = false;
    try { bkIncOn = Core.storageGet('ra_setbk_presets') === '1'; } catch (eBkI) {}
    html += '<div class="set-admin set-backup" id="setBackup"><div class="sl"><b>📦 설정 백업 · 복원</b><span>감도·킬 버스트·킬 비네트·데칼·언어 설정을 코드로 복사/복원</span></div>' +
      '<div class="set-bk-tools">' +
      '<label class="set-bk-inc" for="setBkPresets"><input type="checkbox" id="setBkPresets"' + (bkIncOn ? ' checked' : '') + '><span>프리셋 포함</span><em>스킨 프리셋 1~5 이름·스킨도 코드에 함께 저장</em></label>' +
      '<input type="text" id="setBkIn" class="skt-name-in set-bk-in" maxlength="4200" autocomplete="off" spellcheck="false" placeholder="RA-SET:… 설정 코드 붙여넣기" aria-label="RA-SET:… 설정 코드 붙여넣기">' +
      '<div class="set-bk-btns"><button type="button" class="skt-btn acc" id="setBkCopy">📤 설정 코드 복사</button>' +
      '<button type="button" class="skt-btn" id="setBkLink">🔗 링크 복사</button>' +
      '<button type="button" class="skt-btn" id="setBkLoad">📥 설정 불러오기</button>' +
      '<button type="button" class="skt-btn" id="setBkQr">📱 백업 QR</button></div></div></div>';
    // v9.0 — language picker (ko · en · ja · zh)
    var curLang = (RA.I18n && RA.I18n.getLang) ? RA.I18n.getLang() : 'ko';
    var LANGS4 = [['ko', '🇰🇷', '한국어'], ['en', '🇺🇸', 'English'], ['ja', '🇯🇵', '日本語'], ['zh', '🇨🇳', '中文']];
    html += '<div class="set-row"><div class="sl"><b>언어</b><span>앱 표시 언어 설정</span></div><div class="set-langs" id="setLangs">' +
      LANGS4.map(function (l) { return '<button type="button" class="set-lang-btn' + (curLang === l[0] ? ' on' : '') + '" data-lang="' + l[0] + '">' + l[1] + ' ' + l[2] + '</button>'; }).join('') + '</div></div>';
    if (Core.isPcInput()) {
      html += '<div class="set-row"><div class="sl"><b>PC 수동 조준</b><span>키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다</span></div><span class="pc-badge" id="pcManualBadge">PC 수동 조준 · 오토 OFF</span></div>';
    } else {
      html += '<div class="set-row"><div class="sl"><b>자동 사격</b><span>조준선에 적이 들어오면 자동으로 사격</span></div><button class="switch' + (s.autofire ? ' on' : '') + '" id="swAuto" aria-label="자동 사격"></button></div>';
    }
    // v3.5 account status / login / admin console entry (admin is server-session only)
    var authLbl = (RA.Auth && RA.Auth.statusLabel) ? RA.Auth.statusLabel() : '게스트';
    var loggedIn = !!(RA.Auth && RA.Auth.isLoggedIn && RA.Auth.isLoggedIn());
    var isAdmNow = Core.isAdmin();
    html += '<div class="set-admin' + (isAdmNow ? ' on' : '') + '" id="setAccountBox"><div class="adm-state"><div class="sl"><b><svg class="ic"><use href="#i-users"></use></svg>내 계정</b><span>현재 상태 · <span id="setAcctStatus">' + authLbl + '</span></span></div>';
    if (isAdmNow) html += '<button class="adm-btn" id="setAdminConsoleBtn">관리자 콘솔</button>';
    html += '</div><div class="set-acct-row"><button class="adm-btn" id="setAuthBtn">' + (isAdmNow ? '계정 · 관리자' : '로그인 · 회원가입') + '</button>';
    if (loggedIn) html += '<button class="adm-btn off" id="setLogoutBtn">로그아웃</button>';
    html += '</div></div>';
    html += '<div class="set-row"><div class="sl"><b>클래식 메뉴 보기</b><span>2D 로비 · 무기고 · 퀘스트 · 랭킹을 한 화면에서</span></div><button class="adm-btn" id="setClassicMenuBtn">열기</button></div>';
    html += '<div class="set-keys"><b>WASD</b> 이동 · <b>마우스</b> 조준(오토 OFF) · <b>좌클릭</b> 사격 · <b>우클릭</b> ADS<br><b>Space</b> 점프 · <b>Shift</b> 대시 · <b>C</b> 슬라이드 · <b>R</b> 재장전 · <b>Q/E · 휠</b> 4칸 순환 · <b>1~4</b> 로드아웃 무기</div>';
    html += '<div class="modal-actions"><button class="mbtn primary" data-act="closeSettings" data-from="' + (fromPause ? '1' : '0') + '">완료</button></div>';
    openModal(html);
    var sl = $('setSens');
    function paint() { var v = parseFloat(sl.value); sl.style.setProperty('--p', ((v - 0.4) / 2.0 * 100) + '%'); $('setSensVal').textContent = v.toFixed(1) + 'x'; }
    paint();
    sl.addEventListener('input', function () { paint(); G.save.sens = parseFloat(sl.value); Core.saveSet('sens', G.save.sens); });
    $('swSound').addEventListener('click', function () { var v = G.save.sound ? 0 : 1; G.save.sound = v; Core.saveSet('sound', v); RA.Sfx.setEnabled(!!v); this.classList.toggle('on', !!v); if (v) RA.Sfx.play('ui'); });
    /* v31.0 — decal slot usage badge (N / 128) refreshed while the settings modal is open */
    var slotB = $('decalSlotBadge');
    function paintDecalSlots() {
      if (!slotB) return;
      var u = (RA.FPS && RA.FPS.decalSlotUsage) ? RA.FPS.decalSlotUsage() : { active: 0, max: 128, pct: 0 };
      slotB.textContent = u.active + ' / ' + u.max;
      slotB.dataset.active = String(u.active); slotB.dataset.max = String(u.max);
      slotB.classList.toggle('hot', u.pct >= 90);
      slotB.classList.toggle('warm', u.pct >= 50 && u.pct < 90);
    }
    paintDecalSlots();
    if (slotB) {
      if (G.decalSlotTimer) { try { clearInterval(G.decalSlotTimer); } catch (eDsT) {} }
      G.decalSlotTimer = setInterval(function () {
        if (!slotB || !document.body.contains(slotB)) { try { clearInterval(G.decalSlotTimer); } catch (eDsT2) {} G.decalSlotTimer = 0; return; }
        paintDecalSlots();
      }, 450);
    }
    /* v31.0 — effect quality row helpers: syncFxQuality refreshes only the ⚡ row after a single row change,
       syncFxRows re-marks every effect row after a one-tap preset apply */
    function syncFxQuality() {
      var w = $('setFxQuality'); if (!w) return;
      var cur = Core.fxQualityDetect();
      Array.prototype.forEach.call(w.querySelectorAll('[data-fx]'), function (x) { var on = x.getAttribute('data-fx') === cur; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }
    function syncFxRows() {
      var st = Core.fxQualityState();
      function mark(sel, attr, val) { var w = $(sel); if (!w) return; Array.prototype.forEach.call(w.querySelectorAll('[' + attr + ']'), function (x) { var on = x.getAttribute(attr) === String(val); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
      mark('setDecal', 'data-decal', st.decal_mode);
      mark('setKillVig', 'data-kv', st.killvig_mode);
      mark('setDecalSize', 'data-ds', st.decal_size);
      mark('setKillBurst', 'data-kb', st.killburst_mode);
      mark('setKillRing', 'data-kr', st.killring_count);
      mark('setKillRingW', 'data-krw', st.killring_width);
      mark('setKillRingC', 'data-krcol', st.killring_color);
      mark('setKillRingS', 'data-krs', st.killring_style);
      mark('setKillRingSpin', 'data-krsp', st.killring_spin);
      mark('setDecalFade', 'data-df', st.decal_fade);
      syncFxQuality();
    }
    /* v31.0 — ⚡ effect quality one-tap presets: 저 / 중 / 고 */
    var setFXQ = $('setFxQuality');
    if (setFXQ) setFXQ.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-fx]') : null;
      if (!b) return;
      var fx = b.getAttribute('data-fx');
      if (!Core.fxQualityApply(fx)) return;
      syncFxRows();
      RA.Sfx.play('equip');
      var lbl = fx === 'low' ? '저사양' : (fx === 'high' ? '풀 이펙트' : '기본');
      toast('이펙트 품질 · ' + lbl + ' 적용');
    });
    /* v32.0 — 🎛 custom effect presets C1~C3: chip = select (apply when saved) · 💾 저장 = snapshot current 7 fx keys
       v33.0 — editable names (ra_fx_custom_name_1..3, max 8 chars) + × delete button for saved slots */
    var setFXC = $('setFxCustom');
    function fxcMark() {
      if (!setFXC) return;
      Array.prototype.forEach.call(setFXC.querySelectorAll('[data-fxc]'), function (x) {
        var slc = parseInt(x.getAttribute('data-fxc'), 10) || 1;
        var on = slc === G.fxCustomSlot;
        x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
        var saved = !!Core.fxCustomLoad(slc);
        var lbl = Core.fxCustomLabel(slc);
        x.classList.toggle('has', saved);
        if (x.firstChild && x.firstChild.nodeType === 3) x.firstChild.nodeValue = lbl;
        else x.insertBefore(document.createTextNode(lbl), x.firstChild);
        var dot = x.querySelector('.set-fxc-dot');
        if (saved && !dot) { dot = document.createElement('i'); dot.className = 'set-fxc-dot'; x.appendChild(dot); }
        if (!saved && dot) dot.remove();
        x.title = saved ? (lbl + ' · 저장된 이펙트 복원') : (lbl + ' · 비어 있음');
        var cell = x.parentNode;
        var del = cell ? cell.querySelector('.set-fxc-del') : null;
        if (cell && saved && !del) {
          del = document.createElement('button'); del.type = 'button'; del.className = 'set-fxc-del'; del.setAttribute('data-fxc-del', String(slc)); del.textContent = '×';
          cell.appendChild(del);
        }
        if (!saved && del) del.remove();
        if (saved && del) { del.title = lbl + ' 프리셋 지우기'; del.setAttribute('aria-label', lbl + ' 프리셋 지우기'); }
      });
      var nin = $('setFxcNameIn');
      if (nin && document.activeElement !== nin) nin.value = Core.fxCustomNameRaw(G.fxCustomSlot);
    }
    if (setFXC) setFXC.addEventListener('click', function (e) {
      var del = e.target && e.target.closest ? e.target.closest('[data-fxc-del]') : null;
      if (del) {
        var dslot = clamp(parseInt(del.getAttribute('data-fxc-del'), 10) || 1, 1, 3);
        Core.fxCustomDelete(dslot);
        fxcMark();
        RA.Sfx.play('ui');
        toast('C' + dslot + ' 프리셋 삭제 완료');
        return;
      }
      var b = e.target && e.target.closest ? e.target.closest('[data-fxc]') : null;
      if (!b) return;
      var slot = clamp(parseInt(b.getAttribute('data-fxc'), 10) || 1, 1, 3);
      G.fxCustomSlot = slot;
      var snap = Core.fxCustomLoad(slot);
      if (!snap) { fxcMark(); RA.Sfx.play('ui'); toast('C' + slot + ' 비어 있음 · 💾 저장으로 현재 이펙트 저장'); return; }
      var ap = Core.fxCustomApply(slot);
      if (!ap) return;
      syncFxRows(); fxcMark();
      RA.Sfx.play('equip');
      toast('커스텀 프리셋 C' + slot + ' 적용 · 10개 이펙트 설정');
    });
    var fxcNameIn = $('setFxcNameIn'), fxcNameSave = $('setFxcNameSave');
    function fxcNameSaveNow() {
      var slot = clamp(parseInt(G.fxCustomSlot, 10) || 1, 1, 3);
      var v = Core.fxCustomSetName(slot, fxcNameIn ? fxcNameIn.value : '');
      if (fxcNameIn) fxcNameIn.value = v;
      fxcMark();
      RA.Sfx.play('ui');
      toast(v ? ('프리셋 ' + slot + ' 이름 저장 · ' + v) : ('프리셋 ' + slot + ' 이름 지움'));
    }
    if (fxcNameSave) fxcNameSave.addEventListener('click', fxcNameSaveNow);
    if (fxcNameIn) fxcNameIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fxcNameSaveNow(); } });
    var fxcSaveBtn = $('setFxCustomSave');
    if (fxcSaveBtn) fxcSaveBtn.addEventListener('click', function () {
      var slot = clamp(parseInt(G.fxCustomSlot, 10) || 1, 1, 3);
      if (fxcNameIn && fxcNameIn.value.trim() && fxcNameIn.value !== Core.fxCustomNameRaw(slot)) Core.fxCustomSetName(slot, fxcNameIn.value);
      Core.fxCustomSave(slot);
      syncFxRows(); fxcMark();
      RA.Sfx.play('buy');
      toast('커스텀 프리셋 C' + slot + ' 저장 완료 · 10개 이펙트 설정');
    });
    /* v26.0 — decal mode buttons (off / basic / long) */
    var setDecal = $('setDecal');
    if (setDecal) setDecal.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-decal]') : null;
      if (!b) return;
      var dm = b.getAttribute('data-decal');
      if (dm !== 'off' && dm !== '3' && dm !== '6' && dm !== '12') dm = '3';
      G.save.decal_mode = dm;
      Core.saveSet('decal_mode', dm);
      Array.prototype.forEach.call(setDecal.querySelectorAll('.set-decal-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v27.0 — kill vignette intensity buttons (off / weak / basic / strong) */
    var setKV = $('setKillVig');
    if (setKV) setKV.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-kv]') : null;
      if (!b) return;
      var km = b.getAttribute('data-kv');
      if (km !== 'off' && km !== 'weak' && km !== 'strong') km = 'basic';
      G.save.killvig_mode = km;
      Core.saveSet('killvig_mode', km);
      Array.prototype.forEach.call(setKV.querySelectorAll('.set-kv-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v27.0 — decal size buttons (small / basic / large) */
    var setDS = $('setDecalSize');
    if (setDS) setDS.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-ds]') : null;
      if (!b) return;
      var ds = b.getAttribute('data-ds');
      if (ds !== 'small' && ds !== 'large') ds = 'basic';
      G.save.decal_size = ds;
      Core.saveSet('decal_size', ds);
      Array.prototype.forEach.call(setDS.querySelectorAll('.set-dsz-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v28.0 — kill burst intensity buttons (off / basic / strong) */
    var setKB = $('setKillBurst');
    if (setKB) setKB.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-kb]') : null;
      if (!b) return;
      var km = b.getAttribute('data-kb');
      if (km !== 'off' && km !== 'strong') km = 'basic';
      G.save.killburst_mode = km;
      Core.saveSet('killburst_mode', km);
      Array.prototype.forEach.call(setKB.querySelectorAll('.set-kb-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v29.0 — decal fade buttons (smooth / crisp) */
    var setDF = $('setDecalFade');
    if (setDF) setDF.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-df]') : null;
      if (!b) return;
      var df = b.getAttribute('data-df') === 'crisp' ? 'crisp' : 'smooth';
      G.save.decal_fade = df;
      Core.saveSet('decal_fade', df);
      Array.prototype.forEach.call(setDF.querySelectorAll('.set-dfd-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v30.0 — kill shockwave ring count buttons (1 / 3 / 4) */
    var setKR = $('setKillRing');
    if (setKR) setKR.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-kr]') : null;
      if (!b) return;
      var kn = parseInt(b.getAttribute('data-kr'), 10);
      if (kn !== 1 && kn !== 4) kn = 3;
      G.save.killring_count = kn;
      Core.saveSet('killring_count', kn);
      Array.prototype.forEach.call(setKR.querySelectorAll('.set-kr-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v31.0 — shockwave ring thickness buttons (thin / basic / thick) */
    var setKRW = $('setKillRingW');
    if (setKRW) setKRW.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-krw]') : null;
      if (!b) return;
      var kw = b.getAttribute('data-krw');
      if (kw !== 'thin' && kw !== 'thick') kw = 'basic';
      G.save.killring_width = kw;
      Core.saveSet('killring_width', kw);
      Array.prototype.forEach.call(setKRW.querySelectorAll('.set-krw-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      syncFxQuality();
      RA.Sfx.play('ui');
    });
    /* v32.0 — shockwave ring colour buttons (skin / gold / cyan / white) */
    var setKRC = $('setKillRingC');
    if (setKRC) setKRC.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-krcol]') : null;
      if (!b) return;
      var kc = b.getAttribute('data-krcol');
      if (kc !== 'gold' && kc !== 'cyan' && kc !== 'white') kc = 'skin';
      G.save.killring_color = kc;
      Core.saveSet('killring_color', kc);
      Array.prototype.forEach.call(setKRC.querySelectorAll('.set-krcol-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      RA.Sfx.play('ui');
    });
    /* v33.0 — shockwave ring style buttons (solid / dashed / double) */
    var setKRS = $('setKillRingS');
    if (setKRS) setKRS.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-krs]') : null;
      if (!b) return;
      var ks = b.getAttribute('data-krs');
      if (ks !== 'dashed' && ks !== 'double') ks = 'solid';
      G.save.killring_style = ks;
      Core.saveSet('killring_style', ks);
      Array.prototype.forEach.call(setKRS.querySelectorAll('.set-krs-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      RA.Sfx.play('ui');
    });
    /* v34.0 — shockwave ring spin speed buttons (slow / basic / fast) */
    var setKRSP = $('setKillRingSpin');
    if (setKRSP) setKRSP.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-krsp]') : null;
      if (!b) return;
      var ks = b.getAttribute('data-krsp');
      if (ks !== 'slow' && ks !== 'fast') ks = 'basic';
      G.save.killring_spin = ks;
      Core.saveSet('killring_spin', ks);
      Array.prototype.forEach.call(setKRSP.querySelectorAll('.set-krsp-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      RA.Sfx.play('ui');
    });
    /* v35.0 — shockwave ring dash spacing buttons (tight / basic / wide) */
    var setKRD = $('setKillRingDash');
    if (setKRD) setKRD.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-krd]') : null;
      if (!b) return;
      var kd = b.getAttribute('data-krd');
      if (kd !== 'tight' && kd !== 'wide') kd = 'basic';
      G.save.killring_dash = kd;
      Core.saveSet('killring_dash', kd);
      Array.prototype.forEach.call(setKRD.querySelectorAll('.set-krd-btn'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      RA.Sfx.play('ui');
    });
    /* v29.0 — 📤 설정 코드 복사 / 📥 설정 불러오기 (RA-SET:{base64url(JSON)}) · v30.0 — 프리셋 포함 toggle + 📱 백업 QR */
    var bkCopy = $('setBkCopy'), bkLoad = $('setBkLoad'), bkIn = $('setBkIn'), bkInc = $('setBkPresets'), bkQr = $('setBkQr'), bkLink = $('setBkLink');
    /* v31.0 — 🔗 링크 복사: copies the ?set=RA-SET:… backup link (never applies anything on its own) */
    if (bkLink) bkLink.addEventListener('click', function () {
      var inc = !!(bkInc && bkInc.checked);
      var link = Core.settingsBackupLink(inc);
      if (bkIn) bkIn.value = link;
      G.setBkLink = { link: link, len: link.length, presets: inc, at: Date.now() };
      var done = function () { RA.Sfx.play('ui'); toast('설정 백업 링크 복사 완료!'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done).catch(function () { sktLegacyCopy(link); done(); });
        else { sktLegacyCopy(link); done(); }
      } catch (eBkL) { sktLegacyCopy(link); done(); }
    });
    if (bkInc) bkInc.addEventListener('change', function () {
      try { Core.storageSet('ra_setbk_presets', bkInc.checked ? '1' : '0'); } catch (eBkc) {}
      RA.Sfx.play('ui');
    });
    if (bkCopy) bkCopy.addEventListener('click', function () {
      var inc = !!(bkInc && bkInc.checked);
      var code = Core.settingsBackupCode(inc);
      if (bkIn) bkIn.value = code;
      G.setBkLast = { code: code, len: code.length, presets: inc, at: Date.now() };
      var done = function () { RA.Sfx.play('ui'); toast('설정 코드 복사 완료!'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done).catch(function () { sktLegacyCopy(code); done(); });
        else { sktLegacyCopy(code); done(); }
      } catch (eBkC) { sktLegacyCopy(code); done(); }
    });
    if (bkLoad) bkLoad.addEventListener('click', function () {
      var raw = bkIn ? String(bkIn.value || '') : '';
      if (!raw.trim()) { RA.Sfx.play('deny'); toast('설정 코드를 읽을 수 없습니다 · RA-SET:… 형식 확인'); return; }
      var res = Core.settingsRestoreCode(raw);
      if (!res.ok) { RA.Sfx.play('deny'); toast('설정 코드를 읽을 수 없습니다 · RA-SET:… 형식 확인'); return; }
      RA.Sfx.play('equip');
      toast('설정 불러오기 완료 · ' + res.applied.length + '개 항목 적용');
      openSettings(fromPause); /* re-render so the restored values show on every control */
    });
    if (bkQr) bkQr.addEventListener('click', function () {
      RA.Sfx.play('ui');
      Core.openBackupQr(!!(bkInc && bkInc.checked));
    });
    var swAuto = $('swAuto');
    if (swAuto) swAuto.addEventListener('click', function () { var v = G.save.autofire ? 0 : 1; G.save.autofire = v; Core.saveSet('autofire', v); this.classList.toggle('on', !!v); RA.Sfx.play('ui'); });
    var setAuthBtn = $('setAuthBtn');
    if (setAuthBtn) setAuthBtn.addEventListener('click', function () { RA.Sfx.play('ui'); if (RA.Auth) RA.Auth.openModal(); });
    var setConsoleBtn = $('setAdminConsoleBtn');
    if (setConsoleBtn) setConsoleBtn.addEventListener('click', function () { RA.Sfx.play('ui'); if (RA.Auth) RA.Auth.openConsole(); });
    var setLogoutBtn = $('setLogoutBtn');
    if (setLogoutBtn) setLogoutBtn.addEventListener('click', function () { RA.Sfx.play('ui'); if (RA.Auth) RA.Auth.logout(); });
    // v9.0 — language buttons + classic menu button
    var setLangs = $('setLangs');
    if (setLangs) setLangs.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-lang]') : null;
      if (!b) return;
      var code = b.getAttribute('data-lang');
      try { if (RA.I18n && RA.I18n.setLang) RA.I18n.setLang(code); } catch (e2) {}
      Array.prototype.forEach.call(setLangs.querySelectorAll('.set-lang-btn'), function (x) { x.classList.toggle('on', x === b); });
    });
    var setClassicBtn = $('setClassicMenuBtn');
    if (setClassicBtn) setClassicBtn.addEventListener('click', function () {
      RA.Sfx.play('ui'); closeSettingsResume();
      if (Core.openSheet) Core.openSheet('lobby');
    });
    $('modalCard').dataset.fromPause = fromPause ? '1' : '0';
  }
  Core.openSettings = openSettings;
  function closeSettingsResume() {
    var from = $('modalCard').dataset.fromPause === '1';
    closeModal();
    if (from && G.screen === 'game' && G.paused) togglePause(); // show pause menu again
    else if (from) { G.paused = false; lastTs = 0; }
  }

  /* ============================================================
     LOBBY / ARMORY UI
     ============================================================ */
  function rankEmblem(rank) {
    return '<div class="rank-emblem"><svg viewBox="0 0 60 60"><path d="M30 3l23 12v26L30 57 7 41V15z" fill="' + rank.color + '" fill-opacity=".2" stroke="' + rank.color + '" stroke-width="2.4"/><path d="M30 10l17 9v19l-17 9-17-9V19z" fill="none" stroke="' + rank.glow + '" stroke-width="1.4" opacity=".7"/><path d="M30 19l3.2 6.6 7.3 1-5.3 5.1 1.3 7.3L30 35.5 23.5 39l1.3-7.3-5.3-5.1 7.3-1z" fill="' + rank.color + '"/></svg></div>';
  }
  function maxRank() { return RA.RANKS[RA.RANKS.length - 1]; }
  // Admin mode is ALWAYS displayed as the highest tier (만렙) without touching the stored RP.
  function displayRankInfo() {
    if (Core.isAdmin()) return { rank: maxRank(), next: null, index: RA.RANKS.length - 1, adminMax: true };
    return RA.rankFor(G.save.rp);
  }
  Core.displayRankInfo = displayRankInfo;
  function renderRankCard() {
    var rk = displayRankInfo(), rank = rk.rank, next = rk.next, admMax = !!rk.adminMax;
    var pct = 100;
    if (next) pct = clamp((G.save.rp - rank.min) / (next.min - rank.min) * 100, 0, 100);
    var rpBadge = admMax
      ? '<span class="rank-rp is-max"><svg class="ic"><use href="#i-crown"></use></svg>만렙 MAX</span>'
      : '<span class="rank-rp">' + G.save.rp + ' RP</span>';
    var nextLine = admMax
      ? '관리자 모드 · 최고 티어 달성 · ∞'
      : (next ? '다음 티어 ' + next.name + ' · ' + (next.min - G.save.rp) + ' RP 남음' : '최고 티어 달성 · GRANDMASTER');
    var html = rankEmblem(rank) + '<div class="rank-info"><div class="rank-line"><b style="color:' + (admMax ? '#c9293b' : rank.glow) + '">' + rank.name + '</b><em>' + rank.sub + '</em>' + Core.rankBadge(rank, { name: false }) + rpBadge + '</div><div class="rank-bar"><i style="width:' + pct + '%;background:linear-gradient(90deg,' + rank.color + ',' + rank.glow + ')"></i></div><div class="rank-next">' + nextLine + '</div></div>';
    $('rankCard').innerHTML = html;
    $('rankCard').style.borderColor = rank.color + '55';
    $('rankCard').classList.toggle('is-admin-max', admMax);
  }

  function drawMapPreview(cv, map) {
    var W = 320, H = 200;
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var mini = map.mini || {}, sky = map.sky || {};
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sky.top || '#4aa8f0'); g.addColorStop(0.55, sky.horizon || '#dff4ff'); g.addColorStop(1, mini.floor || '#dbe9f5');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var sx = W * (sky.sun ? sky.sun[0] : 0.8), sy = H * 0.22;
    var sg = c.createRadialGradient(sx, sy, 2, sx, sy, 42);
    sg.addColorStop(0, 'rgba(255,250,210,.95)'); sg.addColorStop(0.4, 'rgba(255,246,190,.55)'); sg.addColorStop(1, 'rgba(255,246,190,0)');
    c.fillStyle = sg; c.fillRect(sx - 44, sy - 44, 88, 88);
    if ((sky.clouds || 0) > 0.1) {
      c.fillStyle = 'rgba(255,255,255,.85)';
      [[50, 34, 22], [72, 28, 16], [250, 44, 18], [268, 40, 13]].forEach(function (cl) { c.beginPath(); c.arc(cl[0], cl[1], cl[2], 0, 6.3); c.fill(); });
    }
    var half = map.id === 'training' ? 32 : map.half;
    var sc = Math.min((W - 40) / (half * 2), (H * 0.66) / (half * 2));
    var oy = H * 0.3;
    function X(wx) { return W / 2 + wx * sc; }
    function Y(wz) { return oy + H * 0.34 + wz * sc; }
    c.fillStyle = 'rgba(20,40,70,.18)';
    c.fillRect(X(-half) + 4, Y(-half) + 5, half * 2 * sc, half * 2 * sc);
    c.fillStyle = mini.floor || '#d8e4f0';
    c.fillRect(X(-half), Y(-half), half * 2 * sc, half * 2 * sc);
    c.strokeStyle = 'rgba(27,43,69,.08)'; c.lineWidth = 1;
    for (var gi = -half; gi <= half; gi += 6) {
      c.beginPath(); c.moveTo(X(gi), Y(-half)); c.lineTo(X(gi), Y(half)); c.stroke();
      c.beginPath(); c.moveTo(X(-half), Y(gi)); c.lineTo(X(half), Y(gi)); c.stroke();
    }
    for (var di = 0; di < map.boxes.length; di++) {
      var db = map.boxes[di];
      if (!(db.em && db.h > 0.01 && db.h <= 0.25)) continue;
      c.save(); c.globalAlpha = 0.9; c.fillStyle = db.color;
      c.fillRect(X(db.x - db.w / 2), Y(db.z - db.d / 2), Math.max(1.5, db.w * sc), Math.max(1.5, db.d * sc));
      c.restore();
    }
    var boxes = map.boxes;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.h <= 0.25) continue;
      var x = X(b.x - b.w / 2), y = Y(b.z - b.d / 2), w = Math.max(1.5, b.w * sc), d = Math.max(1.5, b.d * sc);
      c.fillStyle = b.em ? b.color : shadeHex(b.color, b.y > 0.1 ? 1.0 : 0.86);
      c.fillRect(x, y, w, d);
      if (w > 4 && d > 4) { c.strokeStyle = 'rgba(27,43,69,.32)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, d - 1); }
    }
    (map.pads || []).forEach(function (p) {
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(p.x), Y(p.z), 4.4, 0, 6.3); c.fill();
      c.fillStyle = p.color; c.beginPath(); c.arc(X(p.x), Y(p.z), 3.1, 0, 6.3); c.fill();
      c.strokeStyle = 'rgba(27,43,69,.75)'; c.lineWidth = 1; c.beginPath(); c.arc(X(p.x), Y(p.z), 3.1, 0, 6.3); c.stroke();
    });
    if (map.spawns && map.spawns[0][0]) {
      var s0 = map.spawns[0][0], s1 = map.spawns[1][0];
      c.fillStyle = '#2f8bff'; c.strokeStyle = '#1b2b45'; c.lineWidth = 1.2; c.beginPath(); c.arc(X(s0.x), Y(s0.z), 3.4, 0, 6.3); c.fill(); c.stroke();
      if (s1) { c.fillStyle = '#ff4655'; c.beginPath(); c.arc(X(s1.x), Y(s1.z), 3.4, 0, 6.3); c.fill(); c.stroke(); }
    }
    var vg = c.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(255,255,255,.22)'); vg.addColorStop(0.4, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(20,40,70,.12)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }
  function shadeHex(hex, k) {
    var c = RA.Geo.hexRGB(hex);
    return 'rgb(' + Math.round(clamp(c[0] * k, 0, 1) * 255) + ',' + Math.round(clamp(c[1] * k, 0, 1) * 255) + ',' + Math.round(clamp(c[2] * k, 0, 1) * 255) + ')';
  }

  // which party size bucket (1/2/3) the lobby selection uses to filter eligible maps
  function lobbyTeamSize() {
    var sel = G && G.sel ? G.sel : {};
    if (sel.mode === 'team') return clamp(Math.round(sel.teamSize) || 3, 1, 3);
    if (sel.mode === 'top') return clamp(Math.round(sel.topSize) || 1, 1, 3);
    return 1;
  }
  Core.lobbyTeamSize = lobbyTeamSize;
  // v6.0 — compact size-filtered map picker modal (used by the lobby's 🗺️ 맵 선택 button)
  Core.openMapPicker = function (opts) {
    opts = opts || {};
    var teamSize = Math.max(1, Math.min(3, Math.round(opts.teamSize || 1)));
    var curId = opts.current || (G && G.sel && G.sel.map) || 'arena';
    var grid = $('mpcGrid'); if (!grid) return;
    var title = $('mpcTitle'), sub = $('mpcSub');
    if (title) title.textContent = opts.title || (Core.teamLabel(teamSize) + ' 맵 선택');
    if (sub) sub.textContent = opts.sub || ('이 인원(' + teamSize + 'v' + teamSize + ')에게 열린 맵 ' + RA.eligibleMaps(teamSize).length + '곳 · 맵 카드를 눌러 선택');
    var list = RA.eligibleMaps(teamSize);
    grid.innerHTML = '';
    list.forEach(function (id) {
      var map = RA.MAPS[id]; if (!map) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'mp-card' + (id === curId ? ' active' : ''); b.dataset.map = id;
      var cv = document.createElement('canvas'); b.appendChild(cv);
      var body = document.createElement('div'); body.className = 'mp-body';
      body.innerHTML = '<b>' + map.name + '</b><span>' + map.sub + '</span>' +
        '<div class="mp-tags"><i class="mp-tag biome">' + (map.biome || '') + '</i><i class="mp-tag size">' + RA.mapSizeLabel(id) + '</i></div>';
      b.appendChild(body);
      b.addEventListener('click', function () { RA.Sfx.play('ui'); if (opts.onPick) opts.onPick(id); Core.closeMapPicker(); });
      grid.appendChild(b);
      try { drawMapPreview(cv, map); } catch (e) {}
    });
    var m = $('mapPickModal'); if (m) m.classList.remove('hidden');
  };
  Core.closeMapPicker = function () { var m = $('mapPickModal'); if (m) m.classList.add('hidden'); };

  function renderLobby() {
    var s = G.save, sel = G.sel;
    paintAnnouncement();
    paintWallets();
    renderRankCard();
    // admin-only 1대10 mode: sanitize immediately when there is no admin tab session
    if (sel.mode === 'one10' && !Core.isAdmin()) { sel.mode = 'duel'; try { storeForKey('mode').setItem('ra_mode', 'duel'); } catch (eM10) {} }
    if (sel.teamSize == null) sel.teamSize = s.team_size || 3;
    sel.teamSize = clamp(Math.round(sel.teamSize) || 3, 2, 5);
    sel.topSize = clamp(Math.round(sel.topSize) || 1, 1, 5);
    // mode cards (1대10 card is appended only for a verified admin tab session)
    var modeOrder = RA.MODE_ORDER.slice();
    if (Core.isAdmin()) {
      var ti = modeOrder.indexOf('team');
      modeOrder.splice(ti >= 0 ? ti + 1 : modeOrder.length, 0, 'one10');
    }
    var mg = $('modeGrid'); mg.innerHTML = '';
    modeOrder.forEach(function (id) {
      var m = RA.MODES[id];
      var b = document.createElement('button');
      b.className = 'mode-card' + (sel.mode === id ? ' active' : '') + (id === 'one10' ? ' mode-one10' : '') + (id === 'boss' ? ' mode-boss' : '') + (id === 'ffa' ? ' mode-ffa' : ''); b.dataset.mode = id;
      var mName = m.name;
      if (id === 'team') mName = Core.teamLabel(sel.teamSize) + ' 팀전';
      var mDesc = id === 'team' ? ('아군 ' + (sel.teamSize - 1) + '봇 + 나 vs 적 ' + sel.teamSize + '봇') : m.desc;
      b.innerHTML = '<svg class="m-ic"><use href="#m-' + m.icon + '"></use></svg><b>' + mName + '</b><span>' + m.sub + '</span><em>' + mDesc + '</em>';
      b.addEventListener('click', function () { sel.mode = id; Core.saveSet('mode', id); RA.Sfx.play('ui'); renderLobby(); });
      mg.appendChild(b);
    });
    // team size chips (team mode: 2대2 ~ 5대5) + top-down size chips (1대1 ~ 5대5)
    var teamRow = $('teamSizeRow');
    if (teamRow) {
      teamRow.classList.toggle('hidden', sel.mode !== 'team');
      var tseg = $('teamSizeSeg');
      if (tseg) Array.prototype.forEach.call(tseg.children, function (b) { b.classList.toggle('active', parseInt(b.dataset.size, 10) === sel.teamSize); });
    }
    $('topSizeRow').classList.toggle('hidden', sel.mode !== 'top');
    var seg = $('topSizeSeg');
    Array.prototype.forEach.call(seg.children, function (b) { b.classList.toggle('active', parseInt(b.dataset.size, 10) === sel.topSize); });
    // v6.0 — the big lobby map-card grid is GONE (clean lobby). Maps are chosen through the compact
    // 🗺️ 맵 선택 button in the deploy panel (size-filtered picker modal) and through PvP room voting.
    var tsElig = lobbyTeamSize();
    if (sel.mode !== 'train' && RA.mapEligible && !RA.mapEligible(sel.map, tsElig)) {
      var elig0 = RA.eligibleMaps(tsElig);
      sel.map = elig0[0] || 'arena';
      Core.saveSet('map', sel.map);
    }
    var mqName = $('mapQuickName'), mqRule = $('mapQuickRule'), mqBtn = $('btnMapQuick');
    var mapNow = RA.MAPS[sel.map] || RA.MAPS.arena;
    if (mqName) mqName.textContent = sel.mode === 'train' ? '사격 훈련장' : mapNow.name;
    if (mqRule) mqRule.textContent = sel.mode === 'train' ? '60초 에임 챌린지' : ((mapNow.biome || '') + ' · ' + RA.mapSizeLabel(sel.map));
    if (mqBtn) mqBtn.disabled = (sel.mode === 'train');
    // difficulty
    var dr = $('diffRow'); dr.innerHTML = '';
    RA.DIFF_ORDER.forEach(function (id) {
      var d = RA.DIFFS[id];
      var b = document.createElement('button');
      b.className = sel.diff === id ? 'active' : ''; b.dataset.diff = id;
      b.innerHTML = d.name + ' <small>' + d.sub + '</small>';
      b.addEventListener('click', function () { sel.diff = id; Core.saveSet('diff', id); RA.Sfx.play('ui'); renderLobby(); });
      dr.appendChild(b);
    });
    // deploy summary
    var mdef = RA.MODES[sel.mode], mapDef = sel.mode === 'train' ? RA.MAPS.training : RA.MAPS[sel.map], diff = RA.DIFFS[sel.diff];
    var sub = sel.mode === 'train' ? '60초 · 무한 탄약 · 정지/이동 표적' : (sel.mode === 'ffa' ? '개인전 FFA · 나 vs AI 5명 · 선착 5킬/5선승' : (sel.mode === 'boss' ? '메가 보스전 · 1대1 레이드 · 격파 시 열쇠' : (sel.mode === 'one10' ? '👑 1대10 무쌍 · 5선승 · 적 10명' : (sel.mode === 'top' ? ('탑뷰 ' + Core.teamLabel(sel.topSize) + ' · 5선승') : (sel.mode === 'team' ? (Core.teamLabel(sel.teamSize) + ' 팀전 · 5선승') : (sel.mode === 'sniper1' ? '저격총 고정 · 한 방 즉사 · 5선승' : (sel.mode === 'melee' ? '근접 무기 고정 · 스피드 1.2× · 5선승' : (sel.mode === 'gungame' ? '킬마다 무기 교체 · 선착 6킬 승리' : (sel.mode === 'lowgrav' ? '중력 0.45× · 점프 높이 ↑ · 공중전 · 5선승' : (sel.mode === 'turbo' ? '이동속도 1.35× · 빠른 템포 · 5선승' : (mdef.name + ' · 5선승')))))))))));
    $('deploySummary').innerHTML = '<b>' + mdef.name + '</b><span class="ds-chip">' + mapDef.name + '</span><span class="ds-chip red">AI ' + diff.name + '</span><span style="font-size:11.5px;color:var(--muted)">' + sub + '</span>';
    $('btnDeploy').querySelector('span').textContent = sel.mode === 'train' ? '훈련 시작' : '전투 시작';
    var df = $('deployFixed'); if (df) df.querySelector('span').textContent = sel.mode === 'train' ? '훈련 시작' : '전투 시작';
    // v3.6 loadout strip — the 4 equipped loadout weapons only (tap → armory slot filter)
    var ls = $('loadoutStrip'); ls.innerHTML = '';
    RA.SLOT_ORDER.forEach(function (slot, i) {
      var meta = Core.slotMeta(slot);
      var wid = s.loadout[slot];
      var w = RA.WEAPONS[wid] || RA.WEAPONS[meta.def], sk = RA.SKIN_BY_ID[s['skin_' + wid]] || RA.SKINS[0];
      var d = document.createElement('button'); d.type = 'button';
      d.className = 'lo-item'; d.style.setProperty('--accent', sk.accent);
      d.dataset.w = wid; d.dataset.slot = slot;
      d.setAttribute('aria-label', meta.key + ' ' + meta.name + ' · ' + w.name);
      d.innerHTML = '<b>' + meta.key + '</b><i class="lo-slot">' + meta.name + '</i><svg class="ic"><use href="#i-' + w.icon + '"></use></svg><span>' + w.name + '</span>';
      d.addEventListener('click', function () { G.armorySlot = slot; G.armoryCat = 'all'; G.armoryTab = 'skins'; if (Core.openSheet) Core.openSheet('armory', { armoryTab: 'skins' }); else switchTab('armory'); });
      ls.appendChild(d);
    });
    // stats — v8.0 expanded player stats (승률 · K/D · 헤드샷률 · 총 킬 · 최고 연승 · 최근 주력 무기)
    var pst = Core.playerStats();
    $('statsGrid').innerHTML =
      '<div class="stat c"><b>' + pst.winRate + '%</b><span>승률</span></div>' +
      '<div class="stat"><b>' + pst.kd.toFixed(2) + '</b><span>K/D</span></div>' +
      '<div class="stat g"><b>' + pst.hsRate + '%</b><span>헤드샷률</span></div>' +
      '<div class="stat"><b>' + pst.kills + '</b><span>총 킬</span></div>' +
      '<div class="stat r"><b>' + pst.bestStreak + '</b><span>최고 연승</span></div>' +
      '<div class="stat w"><b>' + pst.fav.name + '</b><span>최근 주력 무기</span></div>';
    renderStreak();
    drawShowcase();
  }

  function weaponIconSave(wid) {
    var w = RA.WEAPONS[wid], sk = RA.SKIN_BY_ID[G.save['skin_' + wid]] || RA.SKINS[0];
    return sk;
  }
  function renderLoadoutBar() {
    if (!G || !G.save) return;
    var bar = $('loadoutBar'); if (!bar) return;
    var s = G.save, lo = s.loadout || defaultLoadout();
    bar.innerHTML = '';
    RA.SLOT_ORDER.forEach(function (slot, i) {
      var meta = Core.slotMeta(slot);
      var wid = lo[slot], w = RA.WEAPONS[wid] || RA.WEAPONS[meta.def];
      var sk = RA.SKIN_BY_ID[s['skin_' + wid]] || RA.SKINS[0];
      var active = G.armorySlot === slot;
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'ld-slot' + (active ? ' active' : '');
      b.dataset.slot = slot; b.dataset.weapon = wid;
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.setAttribute('aria-label', meta.key + ' ' + meta.name + ' · ' + w.name + (active ? ' · 필터 중' : ' · 필터'));
      b.innerHTML = '<span class="ld-top"><i class="ld-key">' + meta.key + '</i><b>' + meta.name + '</b></span>' +
        '<svg class="ic ld-ic" style="color:' + sk.accent + '"><use href="#i-' + w.icon + '"></use></svg>' +
        '<span class="ld-weap">' + w.name + '</span>';
      b.addEventListener('click', function () {
        G.armorySlot = (G.armorySlot === slot) ? null : slot;
        G.armoryCat = 'all';
        RA.Sfx.play('ui');
        renderArmory();
      });
      bar.appendChild(b);
    });
    var note = $('ldFilterNote');
    if (note) note.textContent = G.armorySlot ? ('필터 · ' + Core.slotMeta(G.armorySlot).name + ' · 다시 탭하면 해제') : '4-SLOT LOADOUT · 슬롯을 탭하면 필터';
  }

  /* ============================================================
     v23.0 — ARMORY SKIN TOOLS: filter chips (전체/보유/미보유) + per-weapon skin presets + apply-to-all
     v24.0 — presets expanded to P1~P5 + custom preset names (max 12 chars, e.g. 랭크용 · 갤럭시)
     Presets are stored as JSON maps { weaponId: skinId } in ra_skin_preset_1..5 (same save → cloud sync).
     ============================================================ */
  function skinOwnedBy(s, sk) { return !!sk && (sk.id === 'classic' || !!s['skin_own_' + sk.id]); }
  function sktEsc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  Core.skinPresetPeek = function (code) {
    /* v26.0 — parse a share code WITHOUT applying it (used by the ?preset= link confirm modal) */
    code = String(code == null ? '' : code).trim();
    if (code.length < 10 || code.length > 4096) return { ok: false, error: 'BAD_CODE' };
    var mm = /^RA-P([1-5]):([A-Za-z0-9_-]+)$/.exec(code);
    if (!mm) return { ok: false, error: 'BAD_FORMAT' };
    var payload;
    try { payload = JSON.parse(sktB64Dec(mm[2])); } catch (e) { return { ok: false, error: 'BAD_DATA' }; }
    if (!payload || typeof payload !== 'object' || !payload.s || typeof payload.s !== 'object' || Array.isArray(payload.s)) return { ok: false, error: 'BAD_DATA' };
    var srcSlot = parseInt(mm[1], 10), list = [];
    RA.ALL_WEAPON_IDS.forEach(function (wid) {
      var sid = payload.s[wid];
      if (typeof sid === 'string' && sid !== 'classic' && Object.prototype.hasOwnProperty.call(RA.SKIN_BY_ID, sid)) list.push({ wid: wid, sid: sid });
    });
    var nm = (typeof payload.n === 'string' ? payload.n : '').replace(/\s+/g, ' ').trim().slice(0, 12);
    return { ok: true, slot: srcSlot, name: nm, count: list.length, items: list };
  };
  function skinPresetMap(slot) {
    try {
      var raw = G.save['skin_preset_' + slot];
      if (!raw) return null;
      var m = JSON.parse(raw);
      if (!m || typeof m !== 'object') return null;
      return m;
    } catch (e) { return null; }
  }
  Core.skinPresetName = function (slot, name) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var nm = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, 12);
    Core.saveSet('skin_preset_name_' + slot, nm);
    return nm;
  };
  Core.skinPresetSave = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var s = G.save, map = {};
    RA.ALL_WEAPON_IDS.forEach(function (wid) { map[wid] = s['skin_' + wid] || 'classic'; });
    Core.saveSet('skin_preset_' + slot, JSON.stringify(map));
    Core.saveSet('skin_preset_cur', slot);
    G.armorySkinPreset = slot;
    return Object.keys(map).length;
  };
  Core.skinPresetApply = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var s = G.save, m = skinPresetMap(slot);
    if (!m) return -1;
    var n = 0;
    RA.ALL_WEAPON_IDS.forEach(function (wid) {
      var sid = m[wid];
      if (!sid) return;
      var sk = RA.SKIN_BY_ID[sid];
      if (!sk || !skinOwnedBy(s, sk)) return;
      if ((s['skin_' + wid] || 'classic') !== sid) n++;
      s['skin_' + wid] = sid;
      try { localStorage.setItem('ra_skin_' + wid, sid); } catch (e1) {}
    });
    Core.saveSet('skin_preset_cur', slot);
    G.armorySkinPreset = slot;
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
    return n;
  };
  Core.skinApplyAll = function (skinId) {
    var s = G.save, sk = RA.SKIN_BY_ID[skinId];
    if (!sk) return -1;
    if (!skinOwnedBy(s, sk)) return -2;
    var n = 0;
    RA.ALL_WEAPON_IDS.forEach(function (wid) {
      if ((s['skin_' + wid] || 'classic') !== skinId) n++;
      s['skin_' + wid] = skinId;
      try { localStorage.setItem('ra_skin_' + wid, skinId); } catch (e1) {}
    });
    if (RA.Auth && RA.Auth.markDirty) RA.Auth.markDirty();
    return n;
  };
  /* ============================================================
     v25.0 — PRESET SHARE CODES: short RA-P{slot}:{base64url} strings (JSON payload v/n/s)
     ============================================================ */
  function sktB64Enc(str) {
    try { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; }
  }
  function sktB64Dec(str) {
    str = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return decodeURIComponent(escape(atob(str)));
  }
  function sktLegacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    } catch (e2) {}
  }
  Core.skinPresetExport = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var m = skinPresetMap(slot); if (!m) return '';
    var compact = {};
    RA.ALL_WEAPON_IDS.forEach(function (wid) {
      var sid = m[wid];
      if (sid && sid !== 'classic' && RA.SKIN_BY_ID[sid]) compact[wid] = sid;
    });
    var nm = String(G.save['skin_preset_name_' + slot] || '').slice(0, 12);
    var code = sktB64Enc(JSON.stringify({ v: 1, n: nm, s: compact }));
    return code ? ('RA-P' + slot + ':' + code) : '';
  };
  Core.skinPresetImport = function (code, slot) {
    code = String(code == null ? '' : code).trim();
    if (code.length < 10 || code.length > 4096) return { ok: false, error: 'BAD_CODE' };
    var mm = /^RA-P([1-5]):([A-Za-z0-9_-]+)$/.exec(code);
    if (!mm) return { ok: false, error: 'BAD_FORMAT' };
    var srcSlot = parseInt(mm[1], 10);
    var payload;
    try { payload = JSON.parse(sktB64Dec(mm[2])); } catch (e) { return { ok: false, error: 'BAD_DATA' }; }
    if (!payload || typeof payload !== 'object' || !payload.s || typeof payload.s !== 'object' || Array.isArray(payload.s)) return { ok: false, error: 'BAD_DATA' };
    var target = (slot == null) ? srcSlot : clamp(parseInt(slot, 10) || srcSlot, 1, 5);
    var map = {}, n = 0;
    RA.ALL_WEAPON_IDS.forEach(function (wid) {
      map[wid] = 'classic';
      var sid = payload.s[wid];
      if (typeof sid === 'string' && sid !== 'classic' && Object.prototype.hasOwnProperty.call(RA.SKIN_BY_ID, sid)) { map[wid] = sid; n++; }
    });
    Core.saveSet('skin_preset_' + target, JSON.stringify(map));
    var nm = (typeof payload.n === 'string' ? payload.n : '').replace(/\s+/g, ' ').trim().slice(0, 12);
    Core.saveSet('skin_preset_name_' + target, nm);
    Core.saveSet('skin_preset_cur', target);
    G.armorySkinPreset = target;
    var applied = Core.skinPresetApply(target);
    return { ok: true, slot: target, count: n, applied: applied < 0 ? 0 : applied, name: nm };
  };
  function skinToolsHtml(s, wid) {
    var total = RA.SKINS.length;
    var ownedN = 0;
    RA.SKINS.forEach(function (sk) { if (skinOwnedBy(s, sk)) ownedN++; });
    var f = G.armorySkinFilter || 'all';
    var cur = G.armorySkinPreset || 1;
    var h = '<div class="skt-row skt-filters" role="tablist" aria-label="스킨 필터">' +
      '<span class="skt-lbl">스킨 필터</span>' +
      '<button type="button" class="skt-chip' + (f === 'all' ? ' on' : '') + '" data-skf="all" role="tab" aria-selected="' + (f === 'all') + '">전체<span class="skt-n">' + total + '</span></button>' +
      '<button type="button" class="skt-chip' + (f === 'owned' ? ' on' : '') + '" data-skf="owned" role="tab" aria-selected="' + (f === 'owned') + '">보유<span class="skt-n">' + ownedN + '</span></button>' +
      '<button type="button" class="skt-chip' + (f === 'unowned' ? ' on' : '') + '" data-skf="unowned" role="tab" aria-selected="' + (f === 'unowned') + '">미보유<span class="skt-n">' + (total - ownedN) + '</span></button>' +
      '</div>';
    h += '<div class="skt-row skt-presets" role="group" aria-label="스킨 프리셋">' +
      '<span class="skt-lbl">프리셋</span>';
    for (var i = 1; i <= 5; i++) {
      var has = !!skinPresetMap(i);
      var pnm = s['skin_preset_name_' + i] || '';
      h += '<button type="button" class="skt-chip skt-p' + (cur === i ? ' on' : '') + (has ? ' has' : '') + '" data-skp="' + i + '" aria-pressed="' + (cur === i) + '">P' + i + (pnm ? ' <span class="skt-pn">' + sktEsc(pnm) + '</span>' : '') + (has ? ' <i class="skt-dot"></i>' : '') + '</button>';
    }
    h += '<button type="button" class="skt-btn" id="skinPresetSave" title="현재 스킨 구성을 프리셋에 저장">💾 저장</button>' +
      '<button type="button" class="skt-btn" id="skinPresetApply" title="프리셋을 모든 무기에 적용">✓ 적용</button>' +
      '<button type="button" class="skt-btn acc" id="skinApplyAll" data-wid="' + wid + '" title="현재 무기 스킨을 모든 무기에 일괄 적용">⚡ 전체 무기 일괄 적용</button>' +
      '</div>';
    var curName = s['skin_preset_name_' + cur] || '';
    h += '<div class="skt-row skt-name-row">' +
      '<span class="skt-lbl">이름</span>' +
      '<input type="text" id="skinPresetName" class="skt-name-in" maxlength="12" placeholder="P' + cur + ' 이름 (최대 12자)" value="' + sktEsc(curName) + '" aria-label="프리셋 이름 (최대 12자)" autocomplete="off">' +
      '<button type="button" class="skt-btn" id="skinPresetRename" title="프리셋 이름 저장">✎ 이름 저장</button>' +
      '</div>';
    h += '<div class="skt-row skt-share-row">' +
      '<span class="skt-lbl">공유</span>' +
      '<button type="button" class="skt-btn" id="skinPresetExport" title="현재 프리셋을 공유 코드로 복사">📤 코드 복사</button>' +
      '<button type="button" class="skt-btn" id="skinPresetLink" title="현재 프리셋을 ?preset= 공유 링크로 복사">🔗 링크 복사</button>' +
      '<button type="button" class="skt-btn" id="skinPresetQr" title="현재 프리셋 공유 링크를 QR 코드로 보기">📱 QR 보기</button>' +
      '<input type="text" id="skinPresetCodeIn" class="skt-name-in skt-code-in" maxlength="2048" placeholder="공유 코드 붙여넣기 (RA-P1:...)" aria-label="프리셋 공유 코드" autocomplete="off">' +
      '<button type="button" class="skt-btn" id="skinPresetImport" title="공유 코드를 불러와 프리셋에 저장">📥 코드 불러오기</button>' +
      '</div>';
    return h;
  }
  function bindSkinTools(el, wid) {
    Array.prototype.forEach.call(el.querySelectorAll('[data-skf]'), function (b) {
      b.addEventListener('click', function () {
        G.armorySkinFilter = b.getAttribute('data-skf') || 'all';
        RA.Sfx.play('ui');
        renderArmory();
      });
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-skp]'), function (b) {
      b.addEventListener('click', function () {
        var slot = clamp(parseInt(b.getAttribute('data-skp'), 10) || 1, 1, 5);
        G.armorySkinPreset = slot;
        Core.saveSet('skin_preset_cur', slot);
        var n = Core.skinPresetApply(slot);
        if (n < 0) { RA.Sfx.play('ui'); toast('프리셋 ' + slot + '이 비어 있습니다 · 💾 저장으로 현재 구성을 저장하세요'); renderArmory(); return; }
        RA.Sfx.play('equip');
        toast('프리셋 ' + slot + ' 적용 · ' + n + '개 무기 스킨 변경');
        renderArmory(); drawShowcase();
      });
    });
    var nameIn = el.querySelector('#skinPresetName');
    var nameBtn = el.querySelector('#skinPresetRename');
    function doRename() {
      var slot = G.armorySkinPreset || 1;
      var nm = Core.skinPresetName(slot, nameIn ? nameIn.value : '');
      RA.Sfx.play('equip');
      toast(nm ? ('프리셋 ' + slot + ' 이름 저장 · ' + nm) : ('프리셋 ' + slot + ' 이름 지움'));
      renderArmory();
    }
    if (nameBtn) nameBtn.addEventListener('click', doRename);
    if (nameIn) nameIn.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); doRename(); } });
    var bsv = el.querySelector('#skinPresetSave');
    if (bsv) bsv.addEventListener('click', function () {
      var slot = G.armorySkinPreset || 1;
      var n = Core.skinPresetSave(slot);
      RA.Sfx.play('buy');
      toast('프리셋 ' + slot + ' 저장 완료 · ' + n + '개 무기 스킨');
      renderArmory();
    });
    var bap = el.querySelector('#skinPresetApply');
    if (bap) bap.addEventListener('click', function () {
      var slot = G.armorySkinPreset || 1;
      var n = Core.skinPresetApply(slot);
      if (n < 0) { RA.Sfx.play('deny'); toast('프리셋 ' + slot + '이 비어 있습니다 · 💾 저장으로 현재 구성을 저장하세요'); return; }
      RA.Sfx.play('equip');
      toast('프리셋 ' + slot + ' 적용 · ' + n + '개 무기 스킨 변경');
      renderArmory(); drawShowcase();
    });
    var bal = el.querySelector('#skinApplyAll');
    if (bal) bal.addEventListener('click', function () {
      var s = G.save, sk = RA.SKIN_BY_ID[s['skin_' + wid]] || RA.SKINS[0];
      var n = Core.skinApplyAll(sk.id);
      if (n === -2) { RA.Sfx.play('deny'); toast('이 스킨은 아직 보유하지 않았습니다 · 🔑 로 해금하세요'); return; }
      if (n < 0) return;
      RA.Sfx.play('equip');
      toast('전체 무기 ' + n + '개에 ' + sk.name + ' 스킨 일괄 적용!');
      renderArmory(); drawShowcase();
    });
    /* v25.0 — preset share code: export (clipboard + input) / import (validated RA-Pn: base64url) */
    var bex = el.querySelector('#skinPresetExport');
    if (bex) bex.addEventListener('click', function () {
      var slot = G.armorySkinPreset || 1;
      var code = Core.skinPresetExport(slot);
      if (!code) { RA.Sfx.play('deny'); toast('프리셋 ' + slot + '이 비어 있습니다 · 먼저 💾 저장하세요'); return; }
      var inp = el.querySelector('#skinPresetCodeIn'); if (inp) inp.value = code;
      var done = function () { RA.Sfx.play('ui'); toast('프리셋 ' + slot + ' 공유 코드 복사 완료!'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(done).catch(function () { sktLegacyCopy(code); done(); });
        } else { sktLegacyCopy(code); done(); }
      } catch (eCopy) { sktLegacyCopy(code); done(); }
    });
    var bim = el.querySelector('#skinPresetImport');
    if (bim) bim.addEventListener('click', function () {
      var inp = el.querySelector('#skinPresetCodeIn');
      var res = Core.skinPresetImport(inp ? inp.value : '');
      if (!res.ok) { RA.Sfx.play('deny'); toast('공유 코드를 읽을 수 없습니다 · RA-P1:… 형식 확인'); return; }
      RA.Sfx.play('equip');
      toast('프리셋 ' + res.slot + ' 불러오기 완료 · ' + res.count + '개 무기 스킨');
      renderArmory(); drawShowcase();
    });
    /* v26.0 — share link: ?preset=RA-P... URL (opens a confirm modal on visit, never auto-applies) */
    var blk = el.querySelector('#skinPresetLink');
    if (blk) blk.addEventListener('click', function () {
      var slot = G.armorySkinPreset || 1;
      var code = Core.skinPresetExport(slot);
      if (!code) { RA.Sfx.play('deny'); toast('프리셋 ' + slot + '이 비어 있습니다 · 먼저 💾 저장하세요'); return; }
      var link = Core.skinPresetLink(slot);
      var inp = el.querySelector('#skinPresetCodeIn'); if (inp) inp.value = code;
      var done = function () { RA.Sfx.play('ui'); toast('프리셋 ' + slot + ' 공유 링크 복사 완료!'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(done).catch(function () { sktLegacyCopy(link); done(); });
        } else { sktLegacyCopy(link); done(); }
      } catch (eCopy2) { sktLegacyCopy(link); done(); }
    });
    /* v27.0 — 📱 QR 보기: self-generated QR code for the current preset share link */
    var bqr = el.querySelector('#skinPresetQr');
    if (bqr) bqr.addEventListener('click', function () {
      var slot = G.armorySkinPreset || 1;
      Core.openPresetQr(slot);
    });
  }


  /* ============================================================
     v27.0 — SELF-CONTAINED QR CODE ENCODER (byte mode · EC level M/L · versions 1–40)
     No external library or CDN — pure JS matrix encoder + SVG renderer used by 📱 QR 보기.
     ISO/IEC 18004: Reed–Solomon ECC over GF(256), block interleave, 8-mask penalty pick.
     ============================================================ */
  var QR_RS_M = '1,26,16|1,44,28|1,70,44|2,50,32|2,67,43|4,43,27|4,49,31|2,60,38,2,61,39|3,58,36,2,59,37|4,69,43,1,70,44|1,80,50,4,81,51|6,58,36,2,59,37|8,59,37,1,60,38|4,64,40,5,65,41|5,65,41,5,66,42|7,73,45,3,74,46|10,74,46,1,75,47|9,69,43,4,70,44|3,70,44,11,71,45|3,67,41,13,68,42|17,68,42|17,74,46|4,75,47,14,76,48|6,73,45,14,74,46|8,75,47,13,76,48|19,74,46,4,75,47|22,73,45,3,74,46|3,73,45,23,74,46|21,73,45,7,74,46|19,75,47,10,76,48|2,74,46,29,75,47|10,74,46,23,75,47|14,74,46,21,75,47|14,74,46,23,75,47|12,75,47,26,76,48|6,75,47,34,76,48|29,74,46,14,75,47|13,74,46,32,75,47|40,75,47,7,76,48|18,75,47,31,76,48';
  var QR_RS_L = '1,26,19|1,44,34|1,70,55|1,100,80|1,134,108|2,86,68|2,98,78|2,121,97|2,146,116|2,86,68,2,87,69|4,101,81|2,116,92,2,117,93|4,133,107|3,145,115,1,146,116|5,109,87,1,110,88|5,122,98,1,123,99|1,135,107,5,136,108|5,150,120,1,151,121|3,141,113,4,142,114|3,135,107,5,136,108|4,144,116,4,145,117|2,139,111,7,140,112|4,151,121,5,152,122|6,147,117,4,148,118|8,132,106,4,133,107|10,142,114,2,143,115|8,152,122,4,153,123|3,147,117,10,148,118|7,146,116,7,147,117|5,145,115,10,146,116|13,145,115,3,146,116|17,145,115|17,145,115,1,146,116|13,145,115,6,146,116|12,151,121,7,152,122|6,151,121,14,152,122|17,152,122,4,153,123|4,152,122,18,153,123|20,147,117,4,148,118|19,148,118,6,149,119';
  var QR_ALIGN = '|6,18|6,22|6,26|6,30|6,34|6,22,38|6,24,42|6,26,46|6,28,50|6,30,54|6,32,58|6,34,62|6,26,46,66|6,26,48,70|6,26,50,74|6,30,54,78|6,30,56,82|6,30,58,86|6,34,62,90|6,28,50,72,94|6,26,50,74,98|6,30,54,78,102|6,28,54,80,106|6,32,58,84,110|6,30,58,86,114|6,34,62,90,118|6,26,50,74,98,122|6,30,54,78,102,126|6,26,52,78,104,130|6,30,56,82,108,134|6,34,60,86,112,138|6,30,58,86,114,142|6,34,62,90,118,146|6,30,54,78,102,126,150|6,24,50,76,102,128,154|6,28,54,80,106,132,158|6,32,58,84,110,136,162|6,26,54,82,110,138,166|6,30,58,86,114,142,170';
  var QR_GF_EXP = null, QR_GF_LOG = null, QR_RS_CACHE = {}, QR_ALIGN_CACHE = null;
  function qrInitGF() {
    if (QR_GF_EXP) return;
    QR_GF_EXP = new Array(512); QR_GF_LOG = new Array(256);
    var x = 1;
    for (var i = 0; i < 255; i++) {
      QR_GF_EXP[i] = x; QR_GF_LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) QR_GF_EXP[j] = QR_GF_EXP[j - 255];
  }
  function qrMul(a, b) { if (a === 0 || b === 0) return 0; return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]]; }
  function qrRsGen(deg) {
    var poly = [1];
    for (var i = 0; i < deg; i++) {
      var next = [];
      for (var z = 0; z < poly.length + 1; z++) next.push(0);
      var root = QR_GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= qrMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }
  function qrEcc(data, deg) {
    var gen = qrRsGen(deg);
    var buf = data.slice();
    for (var z = 0; z < deg; z++) buf.push(0);
    for (var i = 0; i < data.length; i++) {
      var f = buf[i]; if (!f) continue;
      var lg = QR_GF_LOG[f];
      for (var j = 0; j < gen.length; j++) if (gen[j]) buf[i + j] ^= QR_GF_EXP[lg + QR_GF_LOG[gen[j]]];
    }
    return buf.slice(data.length);
  }
  function qrRsBlocks(version, ecl) {
    var key = ecl + version;
    if (QR_RS_CACHE[key]) return QR_RS_CACHE[key];
    var nums = (ecl === 'L' ? QR_RS_L : QR_RS_M).split('|')[version - 1].split(',').map(Number);
    var blocks = [];
    for (var i = 0; i < nums.length; i += 3) {
      for (var k = 0; k < nums[i]; k++) blocks.push({ total: nums[i + 1], data: nums[i + 2] });
    }
    QR_RS_CACHE[key] = blocks;
    return blocks;
  }
  function qrAlignPos(version) {
    if (!QR_ALIGN_CACHE) {
      QR_ALIGN_CACHE = QR_ALIGN.split('|').map(function (s) { return s ? s.split(',').map(Number) : []; });
    }
    return QR_ALIGN_CACHE[version - 1] || [];
  }
  function qrUtf8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xC0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i), cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function qrBitLen(v) { var n = 0; while (v) { n++; v >>>= 1; } return n; }
  function qrBchFormat(data) {
    var d = data << 10;
    while (qrBitLen(d) - 11 >= 0) d ^= (0x537 << (qrBitLen(d) - 11));
    return ((data << 10) | d) ^ 0x5412;
  }
  function qrBchVersion(ver) {
    var d = ver << 12;
    while (qrBitLen(d) - 13 >= 0) d ^= (0x1F25 << (qrBitLen(d) - 13));
    return (ver << 12) | d;
  }
  function qrMaskBit(mask, i, j) {
    switch (mask) {
      case 0: return (i + j) % 2 === 0;
      case 1: return i % 2 === 0;
      case 2: return j % 3 === 0;
      case 3: return (i + j) % 3 === 0;
      case 4: return ((i >> 1) + Math.floor(j / 3)) % 2 === 0;
      case 5: return ((i * j) % 2) + ((i * j) % 3) === 0;
      case 6: return (((i * j) % 2) + ((i * j) % 3)) % 2 === 0;
      default: return (((i * j) % 3) + ((i + j) % 2)) % 2 === 0;
    }
  }
  function qrPenalty(m, size) {
    var score = 0, x, y, run, v;
    for (y = 0; y < size; y++) {
      run = 1;
      for (x = 1; x < size; x++) {
        if (m[y][x] === m[y][x - 1]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (x = 0; x < size; x++) {
      run = 1;
      for (y = 1; y < size; y++) {
        if (m[y][x] === m[y - 1][x]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      v = m[y][x];
      if (v === m[y][x + 1] && v === m[y + 1][x] && v === m[y + 1][x + 1]) score += 3;
    }
    for (y = 0; y < size; y++) for (x = 0; x < size - 6; x++) {
      if (m[y][x] && !m[y][x + 1] && m[y][x + 2] && m[y][x + 3] && m[y][x + 4] && !m[y][x + 5] && m[y][x + 6]) score += 40;
    }
    for (x = 0; x < size; x++) for (y = 0; y < size - 6; y++) {
      if (m[y][x] && !m[y + 1][x] && m[y + 2][x] && m[y + 3][x] && m[y + 4][x] && !m[y + 5][x] && m[y + 6][x]) score += 40;
    }
    var dark = 0;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) dark += m[y][x];
    score += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
    return score;
  }
  /* Core.qrMatrix(text, 'M'|'L') → { size, version, ecl, modules } or null when too long */
  Core.qrMatrix = function (text, prefEcl) {
    try {
      qrInitGF();
      var bytes = qrUtf8(String(text == null ? '' : text));
      var levels = prefEcl === 'L' ? ['L', 'M'] : ['M', 'L'];
      var ver = 0, ecl = 'M', blocks = null, dataCap = 0, li, v, q;
      for (li = 0; li < levels.length && !ver; li++) {
        ecl = levels[li];
        for (v = 1; v <= 40; v++) {
          var rb = qrRsBlocks(v, ecl), cap = 0;
          for (q = 0; q < rb.length; q++) cap += rb[q].data;
          if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) { ver = v; blocks = rb; dataCap = cap; break; }
        }
      }
      if (!ver) return null;
      var bits = [], i, j;
      function put(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); }
      put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
      for (i = 0; i < bytes.length; i++) put(bytes[i], 8);
      var maxBits = dataCap * 8;
      for (i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);
      var codewords = [];
      for (i = 0; i < bits.length; i += 8) {
        var by = 0; for (j = 0; j < 8; j++) by = (by << 1) | bits[i + j];
        codewords.push(by);
      }
      var pads = [0xEC, 0x11], pi = 0;
      while (codewords.length < dataCap) codewords.push(pads[pi++ % 2]);
      var dc = [], ec = [], off = 0, maxD = 0, maxE = 0, bi;
      for (bi = 0; bi < blocks.length; bi++) {
        var blk = blocks[bi], d = codewords.slice(off, off + blk.data); off += blk.data;
        var ecc = qrEcc(d, blk.total - blk.data);
        dc.push(d); ec.push(ecc);
        if (d.length > maxD) maxD = d.length;
        if (ecc.length > maxE) maxE = ecc.length;
      }
      var stream = [];
      for (i = 0; i < maxD; i++) for (bi = 0; bi < dc.length; bi++) if (i < dc[bi].length) stream.push(dc[bi][i]);
      for (i = 0; i < maxE; i++) for (bi = 0; bi < ec.length; bi++) if (i < ec[bi].length) stream.push(ec[bi][i]);
      var size = ver * 4 + 17;
      var base = [], fn = [];
      for (i = 0; i < size; i++) { base.push(new Uint8Array(size)); fn.push(new Uint8Array(size)); }
      function setFn(x, y, dark) { if (x < 0 || y < 0 || x >= size || y >= size) return; base[y][x] = dark ? 1 : 0; fn[y][x] = 1; }
      var fpos = [[0, 0], [size - 7, 0], [0, size - 7]];
      for (var fi = 0; fi < 3; fi++) {
        var fx = fpos[fi][0], fy = fpos[fi][1];
        for (var yy = -1; yy <= 7; yy++) for (var xx = -1; xx <= 7; xx++) {
          var px = fx + xx, py = fy + yy;
          if (px < 0 || py < 0 || px >= size || py >= size) continue;
          var dark = (xx >= 0 && xx <= 6 && (yy === 0 || yy === 6)) || (yy >= 0 && yy <= 6 && (xx === 0 || xx === 6)) || (xx >= 2 && xx <= 4 && yy >= 2 && yy <= 4);
          setFn(px, py, dark);
        }
      }
      /* alignment patterns first (standard order), then timing skips any cells already set */
      var apos = qrAlignPos(ver);
      for (i = 0; i < apos.length; i++) for (j = 0; j < apos.length; j++) {
        var ar = apos[i], ac = apos[j];
        if (fn[ar][ac]) continue;
        for (var dr = -2; dr <= 2; dr++) for (var dcc = -2; dcc <= 2; dcc++) {
          setFn(ac + dcc, ar + dr, Math.abs(dr) === 2 || Math.abs(dcc) === 2 || (dr === 0 && dcc === 0));
        }
      }
      for (i = 8; i < size - 8; i++) {
        if (!fn[6][i]) setFn(i, 6, i % 2 === 0);
        if (!fn[i][6]) setFn(6, i, i % 2 === 0);
      }
      /* reserve format info area (real bits written per mask) */
      function writeFormat(m, mask) {
        var data = ((ecl === 'L' ? 1 : 0) << 3) | mask;
        var fb = qrBchFormat(data);
        for (var k = 0; k < 15; k++) {
          var bit = (fb >> k) & 1;
          if (k < 6) m[k][8] = bit;
          else if (k < 8) m[k + 1][8] = bit;
          else m[size - 15 + k][8] = bit;
        }
        for (k = 0; k < 15; k++) {
          bit = (fb >> k) & 1;
          if (k < 8) m[8][size - k - 1] = bit;
          else if (k === 8) m[8][7] = bit;
          else m[8][15 - k - 1] = bit;
        }
        m[size - 8][8] = 1;
      }
      for (i = 0; i < 15; i++) {
        if (i < 6) fn[i][8] = 1; else if (i < 8) fn[i + 1][8] = 1; else fn[size - 15 + i][8] = 1;
        if (i < 8) fn[8][size - i - 1] = 1; else if (i === 8) fn[8][7] = 1; else fn[8][15 - i - 1] = 1;
      }
      fn[size - 8][8] = 1;
      writeFormat(base, 0);
      if (ver >= 7) {
        var vb = qrBchVersion(ver);
        for (i = 0; i < 18; i++) {
          var vbit = (vb >> i) & 1;
          setFn(i % 3 + size - 11, Math.floor(i / 3), vbit);
          setFn(Math.floor(i / 3), i % 3 + size - 11, vbit);
        }
      }
      var streamBits = stream.length * 8;
      function place(mask) {
        var m2 = []; for (var yy2 = 0; yy2 < size; yy2++) m2.push(base[yy2].slice());
        var inc = -1, row = size - 1, bitIdx = 0;
        for (var col = size - 1; col > 0; col -= 2) {
          if (col === 6) col--;
          for (;;) {
            for (var c = 0; c < 2; c++) {
              var cx = col - c;
              if (!fn[row][cx]) {
                var dk = 0;
                if (bitIdx < streamBits) dk = (stream[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
                bitIdx++;
                if (qrMaskBit(mask, row, cx)) dk ^= 1;
                m2[row][cx] = dk;
              }
            }
            row += inc;
            if (row < 0 || row >= size) { row -= inc; inc = -inc; break; }
          }
        }
        writeFormat(m2, mask);
        return m2;
      }
      var best = null, bestScore = 0, bestMask = 0;
      for (i = 0; i < 8; i++) {
        var cand = place(i);
        var sc = qrPenalty(cand, size);
        if (!best || sc < bestScore) { best = cand; bestScore = sc; bestMask = i; }
      }
      return { size: size, version: ver, ecl: ecl, mask: bestMask, modules: best };
    } catch (eQr) { return null; }
  };
  /* Core.qrSvg(text, opts) → standalone inline SVG string (white quiet zone 4 + crisp dark path) */
  Core.qrSvg = function (text, opts) {
    var m = Core.qrMatrix(text, (opts && opts.ecl) || 'M');
    if (!m) return '';
    var q = 4, size = m.size, dim = size + q * 2, d = '';
    for (var y = 0; y < size; y++) {
      var x = 0;
      while (x < size) {
        if (m.modules[y][x]) {
          var x0 = x; while (x < size && m.modules[y][x]) x++;
          d += 'M' + (x0 + q) + ' ' + (y + q) + 'h' + (x - x0) + 'v1h-' + (x - x0) + 'z';
        } else x++;
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" class="qr-svg" viewBox="0 0 ' + dim + ' ' + dim + '" shape-rendering="crispEdges" data-version="' + m.version + '" data-ecl="' + m.ecl + '" data-size="' + size + '" role="img" aria-label="QR code">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="#ffffff"/><path d="' + d + '" fill="#0b1220"/></svg>';
  };

  /* ============================================================
     v26.0 — PRESET SHARE LINK: ?preset=RA-P... → confirm modal (적용 · 닫기)
     ============================================================ */
  Core.skinPresetLink = function (slot) {
    var code = Core.skinPresetExport(slot);
    if (!code) return '';
    return location.origin + location.pathname + '?preset=' + encodeURIComponent(code);
  };
  function presetLinkCode() {
    try {
      var m = /[?&]preset=([^&#]*)/.exec(String(location.search || ''));
      if (!m) return '';
      return decodeURIComponent(m[1].replace(/\+/g, ' ')).trim();
    } catch (e) { return ''; }
  }
  function stripPresetParam() {
    try {
      if (!/[?&]preset=/.test(location.search || '')) return;
      if (window.history && history.replaceState) {
        var u = new URL(location.href);
        u.searchParams.delete('preset');
        var qs = u.searchParams.toString();
        history.replaceState(null, '', u.pathname + (qs ? '?' + qs : '') + u.hash);
      }
    } catch (e) {}
  }
  Core.openPresetLink = function (code) {
    var pk = Core.skinPresetPeek(code);
    if (!pk.ok) return false;
    var nm = pk.name ? sktEsc(pk.name) : ('프리셋 ' + pk.slot);
    var chips = pk.items.slice(0, 8).map(function (it) {
      var w = RA.WEAPONS[it.wid], sk = RA.SKIN_BY_ID[it.sid];
      return '<span class="pl-chip" style="--sc:' + sk.accent + '"><i></i>' + sktEsc((w && w.name) || it.wid) + ' · ' + sktEsc(sk.name) + '</span>';
    }).join('');
    if (pk.items.length > 8) chips += '<span class="pl-chip more">+' + (pk.items.length - 8) + '</span>';
    var html = '<div class="modal-title"><div class="mt-kicker">SHARED SKIN PRESET</div><h2>🔗 스킨 프리셋 공유 링크</h2><p>프리셋 ' + pk.slot + ' · ' + nm + '</p></div>' +
      '<div class="pl-body"><div class="pl-sum"><b>' + pk.count + '</b><span>개 무기 스킨이 적용됩니다 · 보유 중인 스킨만 반영</span></div>' +
      (chips ? '<div class="pl-list">' + chips + '</div>' : '<div class="pl-empty">적용할 스킨이 없는 프리셋입니다</div>') +
      '<p class="pl-note">링크로 접속해도 자동으로 적용되지 않습니다 · <b>적용</b>을 누르면 프리셋 ' + pk.slot + '에 저장되고 현재 스킨에 반영됩니다. (보유하지 않은 스킨은 제외)</p></div>' +
      '<div class="modal-actions"><button class="mbtn" id="plClose">닫기</button><button class="mbtn primary" id="plApply">적용</button></div>';
    openModal(html);
    G.presetLink = { code: code, slot: pk.slot, name: pk.name, count: pk.count };
    var bc = $('plClose'), ba = $('plApply'), mx = $('modalX');
    if (mx) mx.addEventListener('click', function () { stripPresetParam(); });
    if (bc) bc.addEventListener('click', function () { RA.Sfx.play('ui'); closeModal(); stripPresetParam(); });
    if (ba) ba.addEventListener('click', function () {
      var res = Core.skinPresetImport(code);
      closeModal(); stripPresetParam();
      if (!res.ok) { RA.Sfx.play('deny'); toast('공유 코드를 읽을 수 없습니다 · RA-P1:… 형식 확인'); return; }
      RA.Sfx.play('equip'); toast('프리셋 ' + res.slot + ' 불러오기 완료 · ' + res.count + '개 무기 스킨');
      if (Core.openSheet && G.screen === 'hub') { try { Core.openSheet('armory', { armoryTab: 'skins' }); } catch (eOs) {} }
    });
    return true;
  };
  Core.presetLinkBoot = function () {
    var code = presetLinkCode();
    if (!code) return false;
    var pk = Core.skinPresetPeek(code);
    if (!pk.ok) { stripPresetParam(); return false; }
    var openedAt = 0, attempts = 0;
    function show() {
      attempts++;
      try { Core.openPresetLink(code); openedAt = Date.now(); } catch (e) {}
      setTimeout(verify, 800);
    }
    function verify() {
      /* boot flows (hub fallback → toLobby) can close the modal right after opening — reopen briefly */
      if (attempts >= 5) return;
      if (!presetLinkCode()) return;            // applied / closed / dismissed → param stripped
      var el = $('modal');
      if (el && !el.classList.contains('hidden')) return;
      if (Date.now() - openedAt > 2600) return;
      show();
    }
    setTimeout(show, 1100);
    return true;
  };

  /* ============================================================
     v31.0 — SETTINGS BACKUP LINK: ?set=RA-SET:… → confirm modal (적용 · 닫기). Never auto-applies:
     the existing decode/apply validation runs only when 적용 is tapped, then the URL param is stripped.
     ============================================================ */
  Core.settingsBackupLink = function (includePresets) {
    var code = Core.settingsBackupCode(!!includePresets);
    return location.origin + location.pathname + '?set=' + encodeURIComponent(code);
  };
  function settingsLinkCode() {
    try {
      var m = /[?&]set=([^&#]*)/.exec(String(location.search || ''));
      if (!m) return '';
      return decodeURIComponent(m[1].replace(/\+/g, ' ')).trim();
    } catch (e) { return ''; }
  }
  function stripSetParam() {
    try {
      if (!/[?&]set=/.test(location.search || '')) return;
      if (window.history && history.replaceState) {
        var u = new URL(location.href);
        u.searchParams.delete('set');
        var qs = u.searchParams.toString();
        history.replaceState(null, '', u.pathname + (qs ? '?' + qs : '') + u.hash);
      }
    } catch (e) {}
  }
  var SET_BK_LABELS = {
    sens: '조준 감도', sound: '사운드', autofire: '자동 사격', killburst_mode: '킬 버스트', killvig_mode: '킬 비네트',
    decal_mode: '탄착 데칼', decal_size: '탄착 데칼 크기', decal_fade: '탄착 데칼 페이드',
    killring_count: '쇼크웨이브 링', killring_width: '쇼크웨이브 링 두께', killring_color: '쇼크웨이브 링 색', killring_style: '쇼크웨이브 링 스타일', killring_spin: '쇼크웨이브 링 회전 속도', killring_dash: '쇼크웨이브 링 대시 간격', lang: '언어'
  };
  function setBkValLabel(k, v) {
    if (k === 'sens') return Number(v).toFixed(1) + 'x';
    if (k === 'sound' || k === 'autofire') return v ? '켜짐' : '꺼짐';
    if (k === 'killburst_mode') return v === 'off' ? '끄기' : (v === 'strong' ? '강하게' : '기본');
    if (k === 'killvig_mode') return v === 'off' ? '끄기' : (v === 'weak' ? '약하게' : (v === 'strong' ? '강하게' : '기본'));
    if (k === 'decal_mode') return v === 'off' ? '끄기' : (v + '초');
    if (k === 'decal_size') return v === 'small' ? '작게' : (v === 'large' ? '크게' : '기본');
    if (k === 'decal_fade') return v === 'crisp' ? '선명하게' : '부드럽게';
    if (k === 'killring_count') return v + '개';
    if (k === 'killring_width') return v === 'thin' ? '얇게' : (v === 'thick' ? '두껍게' : '기본');
    if (k === 'killring_color') return ({ skin: '스킨색', gold: '골드', cyan: '시안', white: '화이트' })[v] || '스킨색';
    if (k === 'killring_style') return ({ solid: '실선', dashed: '점선', double: '이중' })[v] || '실선';
    if (k === 'killring_spin') return ({ slow: '느리게', basic: '기본', fast: '빠르게' })[v] || '기본';
    if (k === 'killring_dash') return ({ tight: '촘촘하게', basic: '기본', wide: '넓게' })[v] || '기본';
    if (k === 'lang') return ({ ko: '한국어', en: 'English', ja: '日本語', zh: '中文' })[v] || '한국어';
    return String(v);
  }
  function setBkSummaryChips(values) {
    var out = [], v = values || {};
    SET_BK_KEYS.forEach(function (k) {
      if (v[k] === undefined) return;
      out.push(SET_BK_LABELS[k] + ' · ' + setBkValLabel(k, v[k]));
    });
    if (v.presets) {
      var slots = 0, items = 0;
      (v.presets || []).forEach(function (it) { if (it && it.map) { slots++; items += (it.count || 0); } });
      out.push('스킨 프리셋 · ' + slots + '개 슬롯 · ' + items + '개 무기 스킨');
    }
    return out;
  }
  Core.setBkSummaryChips = setBkSummaryChips;
  Core.openSettingsLink = function (code) {
    var dec = Core.settingsBackupDecode(code);
    if (!dec.ok) return false;
    var vals = dec.values || {};
    var hasPresets = !!vals.presets;
    var n = dec.applied.length;
    var chips = setBkSummaryChips(vals);
    var html = '<div class="modal-title"><div class="mt-kicker">SHARED SETTINGS</div><h2>🔗 설정 백업 링크</h2><p>설정 ' + n + '개 항목 · ' + (hasPresets ? '프리셋 포함됨' : '프리셋 없음') + '</p></div>' +
      '<div class="pl-body"><div class="pl-sum"><b>' + n + '</b><span>개 항목이 적용됩니다 · 이 기기의 설정이 아래 값으로 바뀝니다</span></div>' +
      (chips.length ? '<div class="pl-list set-sl-list">' + chips.map(function (c) { return '<span class="pl-chip set-sl-chip">' + sktEsc(c) + '</span>'; }).join('') + '</div>' : '<div class="pl-empty">불러올 설정이 없습니다</div>') +
      '<p class="pl-note">링크로 접속해도 자동으로 적용되지 않습니다 · <b>적용</b>을 누르면 이 기기 설정이 위 값으로 바뀌고 주소의 링크가 제거됩니다.</p></div>' +
      '<div class="modal-actions"><button class="mbtn" id="slClose">닫기</button><button class="mbtn primary" id="slApply">적용</button></div>';
    openModal(html);
    G.settingsLink = { code: code, applied: dec.applied.slice(), skipped: dec.skipped.slice(), presets: hasPresets, count: n };
    var bc = $('slClose'), ba = $('slApply'), mx = $('modalX');
    if (mx) mx.addEventListener('click', function () { stripSetParam(); });
    if (bc) bc.addEventListener('click', function () { RA.Sfx.play('ui'); closeModal(); stripSetParam(); });
    if (ba) ba.addEventListener('click', function () {
      var res = Core.settingsRestoreCode(code);
      closeModal(); stripSetParam();
      if (!res.ok) { RA.Sfx.play('deny'); toast('설정 링크를 읽을 수 없습니다 · RA-SET:… 형식 확인'); return; }
      RA.Sfx.play('equip');
      toast('설정 불러오기 완료 · ' + res.applied.length + '개 항목 적용');
    });
    return true;
  };
  Core.settingsLinkBoot = function () {
    var code = settingsLinkCode();
    if (!code) return false;
    var dec = Core.settingsBackupDecode(code);
    if (!dec.ok) {
      stripSetParam();
      try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('deny'); toast('설정 링크를 읽을 수 없습니다 · RA-SET:… 형식 확인'); } catch (eSt) {}
      return false;
    }
    var openedAt = 0, attempts = 0;
    function show() {
      attempts++;
      try { Core.openSettingsLink(code); openedAt = Date.now(); } catch (e) {}
      setTimeout(verify, 800);
    }
    function verify() {
      if (attempts >= 5) return;
      if (!settingsLinkCode()) return;            // applied / closed / dismissed → param stripped
      var el = $('modal');
      if (el && !el.classList.contains('hidden')) return;
      if (Date.now() - openedAt > 2600) return;
      show();
    }
    setTimeout(show, 1100);
    return true;
  };

  /* v28.0 — 🖼 PNG card builder for a preset QR (self <canvas>, zero external libs):
     QR matrix + preset name + weapon count + URL label + skin chips → rivals-preset-pN.png
     v29.0 — theme selection: dark · light · skin (skin-colour frame from the preset's first equipped skin) */
  function qrrPath(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function qrFitText(c, s, maxW) {
    s = String(s == null ? '' : s);
    if (c.measureText(s).width <= maxW) return s;
    var lo = 0, hi = s.length;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (c.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid; else hi = mid - 1; }
    return s.slice(0, lo) + '…';
  }
  function presetsLineColor(P, n) { return n > 0 ? P.sub : P.dim; }
  var QR_THEMES = ['dark', 'light', 'skin', 'custom'];
  Core.QR_THEMES = QR_THEMES;
  function qrThemeNorm(t) { return (t === 'dark' || t === 'skin' || t === 'light' || t === 'custom') ? t : 'light'; }
  Core.qrThemeNorm = qrThemeNorm;
  Core.qrTheme = function () { var t = ''; try { t = Core.storageGet('ra_qr_theme') || ''; } catch (e) {} return qrThemeNorm(t || 'light'); };
  /* v30.0 — QR card resolution option (ra_qr_res: 720 표준 / 1080 고화질) + custom accent colour (ra_qr_accent) */
  Core.qrRes = function () { var v = 0; try { v = parseInt(Core.storageGet('ra_qr_res') || '0', 10); } catch (e) {} return v === 1080 ? 1080 : 720; };
  Core.qrSetRes = function (v) { var r = (parseInt(v, 10) === 1080) ? 1080 : 720; try { Core.storageSet('ra_qr_res', String(r)); } catch (e) {} return r; };
  Core.qrAccent = function () { var c = ''; try { c = Core.storageGet('ra_qr_accent') || ''; } catch (e) {} return /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : '#b388ff'; };
  Core.qrSetAccent = function (c) { if (!/^#[0-9a-fA-F]{6}$/.test(String(c || ''))) return Core.qrAccent(); var v = String(c).toLowerCase(); try { Core.storageSet('ra_qr_accent', v); } catch (e) {} return v; };
  /* skin-accent source for the 스킨색 프레임 theme: first equipped skin inside the preset → current AR skin → brand blue */
  function qrThemeSkin(slot) {
    var acc = '#2f6bd8', acc2 = '#00b4ff', nm = 'RIVALS';
    try {
      var code = Core.skinPresetExport(slot);
      var pk = code ? Core.skinPresetPeek(code) : null;
      var it = (pk && pk.ok && pk.items && pk.items[0]) ? pk.items[0] : null;
      var sk = it ? RA.SKIN_BY_ID[it.sid] : null;
      if (!sk) sk = RA.SKIN_BY_ID[(G.save && G.save.skin_ar) || ''] || null;
      if (sk) { acc = sk.accent || acc; acc2 = (sk.fx && (sk.fx.feed || sk.fx.tr2)) || acc; nm = sk.name || nm; }
    } catch (e) {}
    return { accent: acc, accent2: acc2, name: nm };
  }
  function qrThemePalette(theme, slot) {
    var th = qrThemeNorm(theme);
    if (th === 'dark') return {
      theme: 'dark', label: 'DARK',
      bg: ['#0b1220', '#101c30', '#0a1424'], strip: ['#3fe3ff', '#8d4dff', '#ffd23f'],
      border: 'rgba(63,227,255,0.62)', title: '#f2f8ff', sub: '#3fe3ff', strong: '#f2f8ff', muted: '#9fb1c9', dim: '#7f90a8',
      chip: '#15223a', chipStroke: 'rgba(150,195,255,0.3)', chipText: '#eaf4ff',
      url: '#3fe3ff', urlText: '#9fd8ff', panelStroke: 'rgba(63,227,255,0.55)', qrBg: '#ffffff', qrFg: '#0b1220'
    };
    if (th === 'custom') {
      var cacc = Core.qrAccent();
      return {
        theme: 'custom', label: 'CUSTOM', accent: cacc, accent2: cacc, skinName: 'CUSTOM',
        bg: ['#ffffff', '#f5f9ff', '#e4eeff'], strip: [cacc, cacc, cacc],
        border: cacc, title: '#1b2b45', sub: cacc, strong: '#1b2b45', muted: '#5a6b82', dim: '#7b8aa0',
        chip: '#ffffff', chipStroke: cacc, chipText: '#1b2b45',
        url: cacc, urlText: '#33455e', panelStroke: cacc, qrBg: '#ffffff', qrFg: '#0b1220'
      };
    }
    if (th === 'skin') {
      var sk = qrThemeSkin(slot);
      return {
        theme: 'skin', label: 'SKIN FRAME', accent: sk.accent, accent2: sk.accent2, skinName: sk.name,
        bg: ['#ffffff', '#f5f9ff', '#e4eeff'], strip: [sk.accent, sk.accent2, sk.accent],
        border: sk.accent, title: '#1b2b45', sub: sk.accent, strong: '#1b2b45', muted: '#5a6b82', dim: '#7b8aa0',
        chip: '#ffffff', chipStroke: sk.accent, chipText: '#1b2b45',
        url: sk.accent, urlText: '#33455e', panelStroke: sk.accent, qrBg: '#ffffff', qrFg: '#0b1220'
      };
    }
    return {
      theme: 'light', label: 'LIGHT',
      bg: ['#fbfdff', '#eef6ff', '#dcebfb'], strip: ['#2f6bd8', '#00b4ff', '#8d4dff'],
      border: '#1b2b45', title: '#1b2b45', sub: '#2f6bd8', strong: '#1b2b45', muted: '#5a6b82', dim: '#7b8aa0',
      chip: '#ffffff', chipStroke: 'rgba(27,43,69,0.16)', chipText: '#1b2b45',
      url: '#2f6bd8', urlText: '#33455e', panelStroke: 'rgba(27,43,69,0.18)', qrBg: '#ffffff', qrFg: '#0b1220'
    };
  }
  Core.qrThemePalette = qrThemePalette;
  Core.presetQrCanvas = function (slot, theme, res) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var th = qrThemeNorm(theme || Core.qrTheme());
    res = (parseInt(res, 10) === 1080) ? 1080 : 720;
    var code = Core.skinPresetExport(slot);
    if (!code) return null;
    var link = Core.skinPresetLink(slot);
    var m = Core.qrMatrix(link, 'M') || Core.qrMatrix(link, 'L');
    if (!m) return null;
    var pk = Core.skinPresetPeek(code);
    var nm = (pk.ok && pk.name) ? pk.name : ('프리셋 ' + slot);
    var items = (pk.ok && pk.items) ? pk.items : [];
    var nCount = pk.ok ? pk.count : 0;
    var P = qrThemePalette(th, slot);
    var W = 720, H = 1040;
    var sc = res / 720;
    var cv = document.createElement('canvas');
    cv.width = Math.round(W * sc); cv.height = Math.round(H * sc);
    var c = cv.getContext('2d');
    if (sc !== 1) c.scale(sc, sc); /* v30.0 — high-res 1080 renders the same 720×1040 layout at 1.5× pixel density */
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, P.bg[0]); bg.addColorStop(0.55, P.bg[1]); bg.addColorStop(1, P.bg[2]);
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var strip = c.createLinearGradient(0, 0, W, 0);
    strip.addColorStop(0, P.strip[0]); strip.addColorStop(0.5, P.strip[1]); strip.addColorStop(1, P.strip[2]);
    c.fillStyle = strip; c.fillRect(0, 0, W, 14);
    c.strokeStyle = P.border; c.lineWidth = (th === 'skin') ? 9 : 6; qrrPath(c, 18, 30, W - 36, H - 48, 28); c.stroke();
    if (th === 'dark') { c.strokeStyle = 'rgba(63,227,255,0.26)'; c.lineWidth = 2; qrrPath(c, 33, 45, W - 66, H - 78, 20); c.stroke(); }
    if (th === 'skin') { c.strokeStyle = P.accent2; c.lineWidth = 3; qrrPath(c, 34, 46, W - 68, H - 80, 20); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = P.title; c.font = '900 40px "Arial Black", Arial, sans-serif'; c.fillText('RIVALS ARENA', W / 2, 92);
    c.fillStyle = P.sub; c.font = '800 21px Arial, sans-serif'; c.fillText('SKIN PRESET · SHARE QR · ' + P.label, W / 2, 124);
    c.fillStyle = P.strong; c.font = '900 38px Arial, sans-serif';
    c.fillText(qrFitText(c, nm, W - 120), W / 2, 178);
    c.fillStyle = P.muted; c.font = '800 22px Arial, sans-serif'; c.fillText(nCount + ' WEAPON SKINS', W / 2, 210);
    var qrTop = 236, qrBox = 520, qx = (W - qrBox) / 2;
    c.fillStyle = P.qrBg; c.strokeStyle = P.panelStroke; c.lineWidth = (th === 'skin') ? 5 : 3;
    qrrPath(c, qx, qrTop, qrBox, qrBox, 26); c.fill(); c.stroke();
    var q = 4, dim = m.size + q * 2, cell = Math.floor((qrBox - 36) / dim);
    if (cell < 1) cell = 1;
    var draw = cell * dim, ox = Math.round((W - draw) / 2), oy = Math.round(qrTop + (qrBox - draw) / 2);
    c.fillStyle = P.qrFg;
    for (var yy = 0; yy < m.size; yy++) {
      var xx = 0;
      while (xx < m.size) {
        if (m.modules[yy][xx]) {
          var x0 = xx; while (xx < m.size && m.modules[yy][xx]) xx++;
          c.fillRect(ox + (x0 + q) * cell, oy + (yy + q) * cell, (xx - x0) * cell, cell);
        } else xx++;
      }
    }
    var yUrl = qrTop + qrBox + 40;
    c.fillStyle = P.url; c.font = '900 20px Arial, sans-serif'; c.fillText('SCAN OR OPEN THIS LINK', W / 2, yUrl);
    c.fillStyle = P.urlText; c.font = '700 18px "Courier New", monospace';
    var disp = link.replace(/^https?:\/\//, '');
    c.fillText(qrFitText(c, disp, W - 96), W / 2, yUrl + 28);
    var y = yUrl + 62;
    if (items.length) {
      var vis = Math.min(items.length, 8);
      var rows = Math.ceil(vis / 2);
      var cw = (W - 96 - 16) / 2;
      for (var ci = 0; ci < vis; ci++) {
        var it = items[ci], w = RA.WEAPONS[it.wid], sk2 = RA.SKIN_BY_ID[it.sid];
        if (!w || !sk2) continue;
        var col = ci % 2, row = (ci / 2) | 0;
        var bx = 48 + col * (cw + 16), by = y + row * 46;
        c.fillStyle = P.chip; c.strokeStyle = P.chipStroke; c.lineWidth = 2;
        qrrPath(c, bx, by, cw, 38, 12); c.fill(); c.stroke();
        c.fillStyle = sk2.accent || '#8a9bb2';
        c.beginPath(); c.arc(bx + 20, by + 19, 9, 0, 6.3); c.fill();
        c.textAlign = 'left'; c.fillStyle = P.chipText; c.font = '800 16px Arial, sans-serif';
        c.fillText(qrFitText(c, w.name, cw * 0.42), bx + 36, by + 24);
        c.fillStyle = P.muted; c.font = '700 14px Arial, sans-serif';
        c.fillText(qrFitText(c, sk2.name, cw * 0.5), bx + 36 + cw * 0.44, by + 24);
      }
      if (items.length > 8) {
        c.textAlign = 'center'; c.fillStyle = P.muted; c.font = '800 16px Arial, sans-serif';
        c.fillText('+' + (items.length - 8), W / 2, y + rows * 46 + 12);
      }
    }
    c.textAlign = 'center'; c.fillStyle = P.dim; c.font = '700 15px Arial, sans-serif';
    c.fillText('RIVALS ARENA — 3D ONLINE · ' + (th === 'skin' ? (P.skinName || 'SKIN') : P.label + ' THEME'), W / 2, H - 46);
    return cv;
  };
  Core.presetQrPng = function (slot, theme, res) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var th = qrThemeNorm(theme || Core.qrTheme());
    res = (parseInt(res, 10) === 1080) ? 1080 : 720;
    var cv = Core.presetQrCanvas(slot, th, res);
    if (!cv) return null;
    var fn = 'rivals-preset-p' + slot + '-' + th + (res === 1080 ? '-1080' : '') + '.png';
    var fin = function (blob) {
      if (!blob) return;
      G.presetPng = { slot: slot, theme: th, res: res, filename: fn, w: cv.width, h: cv.height, bytes: blob.size, type: blob.type, at: Date.now() };
      try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a'); a.href = url; a.download = fn; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e1) {} }, 1200);
      } catch (e2) {}
      toast('프리셋 ' + slot + ' 이미지 저장 완료!');
    };
    try {
      if (cv.toBlob) cv.toBlob(fin, 'image/png');
      else { var du = cv.toDataURL('image/png'); fin({ size: Math.round(du.length * 0.75), type: 'image/png' }); }
    } catch (e3) { return null; }
    return { ok: true, slot: slot, theme: th, res: res, filename: fn, w: cv.width, h: cv.height };
  };

  /* v27.0 — 📱 QR 보기 modal: encodes the ?preset= share link with the built-in QR encoder */
  Core.openPresetQr = function (slot) {
    slot = clamp(parseInt(slot, 10) || 1, 1, 5);
    var code = Core.skinPresetExport(slot);
    if (!code) { RA.Sfx.play('deny'); toast('프리셋 ' + slot + '이 비어 있습니다 · 먼저 💾 저장하세요'); return null; }
    var link = Core.skinPresetLink(slot);
    var m = Core.qrMatrix(link, 'M') || Core.qrMatrix(link, 'L');
    if (!m) { RA.Sfx.play('deny'); toast('공유 링크가 너무 깁니다 · 🔗 링크 복사로 공유해 주세요'); return null; }
    var svg = Core.qrSvg(link, { ecl: m.ecl });
    var pk = Core.skinPresetPeek(code);
    var nm = (pk.ok && pk.name) ? sktEsc(pk.name) : ('프리셋 ' + slot);
    /* v28.0 — preset skin chips preview inside #qrBox (weapon + skin name, rarity / accent colour) */
    var qrItems = (pk.ok && pk.items) ? pk.items : [];
    var chipHtml = '', chipCap = 8;
    qrItems.slice(0, chipCap).forEach(function (it) {
      var w = RA.WEAPONS[it.wid], sk2 = RA.SKIN_BY_ID[it.sid];
      if (!w || !sk2) return;
      var rr = RA.RARITIES[sk2.rarity] || RA.RARITIES.common;
      chipHtml += '<span class="qr-chip" data-wid="' + it.wid + '" data-sid="' + it.sid + '" style="--sc:' + sk2.accent + ';--rc:' + rr.color + '" title="' + sktEsc(w.name + ' · ' + sk2.name + ' · ' + rr.name) + '"><i class="qr-chip-dot"></i><b>' + sktEsc(w.name) + '</b><em>' + sktEsc(sk2.name) + '</em></span>';
    });
    if (qrItems.length > chipCap) chipHtml += '<span class="qr-chip qr-chip-more">+' + (qrItems.length - chipCap) + '</span>';
    if (!chipHtml) chipHtml = '<span class="qr-chip-empty">스킨이 없는 프리셋입니다</span>';
    var html = '<div class="modal-title"><div class="mt-kicker">SKIN PRESET QR</div><h2>📱 스킨 프리셋 QR 코드</h2><p>프리셋 ' + slot + ' · ' + nm + ' · ' + (pk.ok ? pk.count : 0) + '개 무기 스킨</p></div>' +
      '<div class="qr-wrap"><div class="qr-box" id="qrBox">' +
      '<div class="qr-themes" id="qrThemes" role="group" aria-label="QR 카드 테마">' +
      '<button type="button" class="qr-theme-btn" data-qrt="dark"><i class="qrt-ic">🌙</i>다크</button>' +
      '<button type="button" class="qr-theme-btn" data-qrt="light"><i class="qrt-ic">☀️</i>라이트</button>' +
      '<button type="button" class="qr-theme-btn" data-qrt="skin"><i class="qrt-ic">🎨</i>스킨색 프레임</button>' +
      '<label class="qr-accent-wrap" id="qrAccentWrap" title="커스텀 액센트 색"><input type="color" id="qrAccent" class="qr-accent" value="' + Core.qrAccent() + '" aria-label="커스텀 액센트 색"></label></div>' +
      '<div class="qr-res" id="qrRes" role="group" aria-label="QR 카드 해상도">' +
      '<button type="button" class="qr-res-btn" data-qres="720">표준 720</button>' +
      '<button type="button" class="qr-res-btn" data-qres="1080">고화질 1080</button></div>' +
      svg + '<div class="qr-chips" id="qrChips" aria-label="프리셋 스킨 미리보기">' + chipHtml + '</div></div>' +
      '<div class="qr-info"><div class="qr-meta"><b>QR v' + m.version + '</b><span>' + m.size + '×' + m.size + ' · EC ' + m.ecl + '</span></div>' +
      '<p class="qr-desc">휴대폰 카메라로 스캔하면 이 프리셋의 공유 링크가 열립니다 · 링크로 접속해도 자동 적용되지 않고 확인 모달이 뜹니다.</p>' +
      '<div class="qr-link-row"><input type="text" id="qrLinkIn" class="skt-name-in qr-link-in" readonly value="' + sktEsc(link) + '" aria-label="프리셋 공유 링크"><button type="button" class="skt-btn acc" id="qrCopy">📋 링크 복사</button></div>' +
      '<div class="qr-png-row"><button type="button" class="skt-btn acc" id="qrPng">📥 이미지 저장</button><span class="qr-png-note">QR · 프리셋 이름 · 무기 수 · 링크를 카드 PNG로 저장</span></div></div></div>' +
      '<div class="modal-actions"><button class="mbtn primary" id="qrClose">닫기</button></div>';
    openModal(html);
    $('modalCard').classList.add('qr-modal-card');
    G.presetQr = { slot: slot, name: pk.ok ? pk.name : '', count: pk.ok ? pk.count : 0, link: link, version: m.version, ecl: m.ecl, size: m.size, svg: svg, chips: qrItems.length, theme: 'light', res: Core.qrRes() };
    /* v29.0 — QR card theme chips (다크 / 라이트 / 스킨색 프레임) · v30.0 — custom accent colour picker + resolution chips (표준 720 / 고화질 1080) */
    var qrThemesEl = $('qrThemes'), qrAccentEl = $('qrAccent'), qrAccentWrap = $('qrAccentWrap'), qrResEl = $('qrRes');
    function applyQrTheme(th) {
      th = qrThemeNorm(th);
      var box = $('qrBox'); var pal = qrThemePalette(th, slot);
      if (box) {
        box.classList.remove('qrt-dark', 'qrt-light', 'qrt-skin', 'qrt-custom'); box.classList.add('qrt-' + th);
        if (th === 'skin' || th === 'custom') box.style.setProperty('--qrt-accent', pal.accent); else box.style.removeProperty('--qrt-accent');
      }
      if (qrThemesEl) Array.prototype.forEach.call(qrThemesEl.querySelectorAll('[data-qrt]'), function (b) { var on = b.getAttribute('data-qrt') === th; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (qrAccentWrap) qrAccentWrap.classList.toggle('on', th === 'custom');
      if (G.presetQr) { G.presetQr.theme = th; G.presetQr.themeLabel = pal.label || th; G.presetQr.accent = pal.accent || ''; }
      try { Core.storageSet('ra_qr_theme', th); } catch (eQt) {}
    }
    Core.qrApplyTheme = applyQrTheme;
    if (qrThemesEl) qrThemesEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-qrt]') : null;
      if (!b) return;
      RA.Sfx.play('ui'); applyQrTheme(b.getAttribute('data-qrt'));
    });
    /* v30.0 — custom accent colour: picking a colour switches to the custom frame theme and applies instantly */
    if (qrAccentEl) qrAccentEl.addEventListener('input', function () {
      var v = String(qrAccentEl.value || '');
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) return;
      Core.qrSetAccent(v);
      applyQrTheme('custom');
    });
    if (qrAccentEl) qrAccentEl.addEventListener('change', function () {
      var v = String(qrAccentEl.value || '');
      if (/^#[0-9a-fA-F]{6}$/.test(v)) { Core.qrSetAccent(v); applyQrTheme('custom'); RA.Sfx.play('ui'); }
    });
    function applyQrRes(rv) {
      var r = Core.qrSetRes(rv);
      if (G.presetQr) G.presetQr.res = r;
      if (qrResEl) Array.prototype.forEach.call(qrResEl.querySelectorAll('[data-qres]'), function (b) { var on = b.getAttribute('data-qres') === String(r); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }
    Core.qrApplyRes = applyQrRes;
    if (qrResEl) qrResEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-qres]') : null;
      if (!b) return;
      RA.Sfx.play('ui'); applyQrRes(b.getAttribute('data-qres'));
    });
    applyQrTheme(Core.qrTheme());
    applyQrRes(Core.qrRes());
    var bc = $('qrClose'), bcp = $('qrCopy'), mx = $('modalX');
    if (mx) mx.addEventListener('click', function () { closeModal(); });
    if (bc) bc.addEventListener('click', function () { RA.Sfx.play('ui'); closeModal(); });
    if (bcp) bcp.addEventListener('click', function () {
      var done = function () { RA.Sfx.play('ui'); toast('프리셋 ' + slot + ' 공유 링크 복사 완료!'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done).catch(function () { sktLegacyCopy(link); done(); });
        else { sktLegacyCopy(link); done(); }
      } catch (eQrC) { sktLegacyCopy(link); done(); }
    });
    /* v28.0 — 📥 이미지 저장: draw the QR card on a self <canvas> and download rivals-preset-pN.png (v30.0 res option) */
    var bpg = $('qrPng');
    if (bpg) bpg.addEventListener('click', function () {
      RA.Sfx.play('ui');
      var r = Core.presetQrPng(slot, G.presetQr ? G.presetQr.theme : Core.qrTheme(), G.presetQr ? G.presetQr.res : Core.qrRes());
      if (!r) { RA.Sfx.play('deny'); toast('이미지 저장에 실패했습니다 · 다시 시도해 주세요'); }
    });
    RA.Sfx.play('ui');
    return G.presetQr;
  };
  /* v32.0 — backup QR card theme (dark / light / custom colour / neon glow) + resolution (720 / 1080): own storage keys (ra_bkqr_*) */
  var BKQR_THEMES = ['dark', 'light', 'custom', 'glow'];
  Core.BKQR_THEMES = BKQR_THEMES;
  function bkQrThemeNorm(t) { return (t === 'dark' || t === 'light' || t === 'custom' || t === 'glow') ? t : 'dark'; }
  Core.bkQrThemeNorm = bkQrThemeNorm;
  Core.bkQrTheme = function () { var t = ''; try { t = Core.storageGet('ra_bkqr_theme') || ''; } catch (e) {} return bkQrThemeNorm(t || 'dark'); };
  Core.bkQrSetTheme = function (t) { var v = bkQrThemeNorm(t); try { Core.storageSet('ra_bkqr_theme', v); } catch (e) {} return v; };
  Core.bkQrRes = function () { var v = 0; try { v = parseInt(Core.storageGet('ra_bkqr_res') || '0', 10); } catch (e) {} return v === 1080 ? 1080 : 720; };
  Core.bkQrSetRes = function (v) { var r = (parseInt(v, 10) === 1080) ? 1080 : 720; try { Core.storageSet('ra_bkqr_res', String(r)); } catch (e) {} return r; };
  Core.bkQrAccent = function () { var c = ''; try { c = Core.storageGet('ra_bkqr_accent') || ''; } catch (e) {} return /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : '#3fe3ff'; };
  Core.bkQrSetAccent = function (c) { if (!/^#[0-9a-fA-F]{6}$/.test(String(c || ''))) return Core.bkQrAccent(); var v = String(c).toLowerCase(); try { Core.storageSet('ra_bkqr_accent', v); } catch (e) {} return v; };
  /* v34.0 — backup QR card layout (std 720×1040 / story 9:16 720×1280, ra_bkqr_layout) + custom one-line note (max 20 chars, ra_bkqr_note) */
  var BKQR_LAYOUTS = ['std', 'story'];
  Core.BKQR_LAYOUTS = BKQR_LAYOUTS;
  function bkQrLayoutNorm(l) { return l === 'story' ? 'story' : 'std'; }
  Core.bkQrLayoutNorm = bkQrLayoutNorm;
  Core.bkQrLayout = function () { var l = ''; try { l = Core.storageGet('ra_bkqr_layout') || ''; } catch (e) { l = ''; } return bkQrLayoutNorm(l); };
  Core.bkQrSetLayout = function (l) { var v = bkQrLayoutNorm(l); try { Core.storageSet('ra_bkqr_layout', v); } catch (e) {} return v; };
  var BKQR_NOTE_MAX = 20;
  Core.BKQR_NOTE_MAX = BKQR_NOTE_MAX;
  function bkQrNoteNorm(v) {
    return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, BKQR_NOTE_MAX);
  }
  Core.bkQrNoteNorm = bkQrNoteNorm;
  Core.bkQrNote = function () { var n = ''; try { n = Core.storageGet('ra_bkqr_note') || ''; } catch (e) { n = ''; } return bkQrNoteNorm(n); };
  Core.bkQrSetNote = function (v) { var n = bkQrNoteNorm(v); try { Core.storageSet('ra_bkqr_note', n); } catch (e) {} return n; };
  Core.bkQrDims = function (layout, res) {
    var lay = bkQrLayoutNorm(layout), r = (parseInt(res, 10) === 1080) ? 1080 : 720, sc = r / 720;
    return { w: Math.round(720 * sc), h: Math.round((lay === 'story' ? 1280 : 1040) * sc), layout: lay, res: r };
  };
  function bkQrPalette(theme) {
    var th = bkQrThemeNorm(theme);
    if (th === 'glow') {
      /* v35.0 — ✨ neon glow: deep purple / dark navy background + neon cyan & violet outer glow */
      return { theme: 'glow', label: 'NEON GLOW', accent: '#c56bff', glowA: '#39f6ff', glowB: '#b26bff', dark: true,
        bg: ['#0a0524', '#170a3c', '#090f2e'], strip: ['#39f6ff', '#b26bff', '#4f7bff'], border: '#7af6ff', border2: 'rgba(197,107,255,0.5)',
        title: '#ffffff', sub: '#7af6ff', strong: '#f3efff', muted: '#bca9ec', dim: '#917cd6',
        chip: '#1a1048', chipStroke: 'rgba(122,246,255,0.45)', chipText: '#eaf7ff', url: '#7af6ff', urlText: '#c7b6f2', panelStroke: '#b26bff', qrBg: '#ffffff', qrFg: '#0a0620' };
    }
    if (th === 'custom') {
      var ca = Core.bkQrAccent();
      return { theme: 'custom', label: 'CUSTOM', accent: ca,
        bg: ['#ffffff', '#f5f9ff', '#e4eeff'], strip: [ca, ca, ca], border: ca, border2: 'rgba(27,43,69,0.16)',
        title: '#1b2b45', sub: ca, strong: '#1b2b45', muted: '#5a6b82', dim: '#7b8aa0',
        chip: '#ffffff', chipStroke: ca, chipText: '#1b2b45', url: ca, urlText: '#33455e', panelStroke: ca, qrBg: '#ffffff', qrFg: '#0b1220' };
    }
    if (th === 'light') {
      return { theme: 'light', label: 'LIGHT', accent: '#2f6bd8',
        bg: ['#fbfdff', '#eef6ff', '#dcebfb'], strip: ['#2f6bd8', '#00b4ff', '#8d4dff'], border: '#1b2b45', border2: 'rgba(27,43,69,0.18)',
        title: '#1b2b45', sub: '#2f6bd8', strong: '#1b2b45', muted: '#5a6b82', dim: '#7b8aa0',
        chip: '#ffffff', chipStroke: 'rgba(27,43,69,0.16)', chipText: '#1b2b45', url: '#2f6bd8', urlText: '#33455e', panelStroke: 'rgba(27,43,69,0.18)', qrBg: '#ffffff', qrFg: '#0b1220' };
    }
    return { theme: 'dark', label: 'DARK', accent: '#3fe3ff',
      bg: ['#0b1220', '#101c30', '#0a1424'], strip: ['#3fe3ff', '#8d4dff', '#ffd23f'], border: 'rgba(63,227,255,0.62)', border2: 'rgba(63,227,255,0.26)',
      title: '#f2f8ff', sub: '#3fe3ff', strong: '#f2f8ff', muted: '#9fb1c9', dim: '#7f90a8',
      chip: '#15223a', chipStroke: 'rgba(150,195,255,0.3)', chipText: '#eaf4ff', url: '#3fe3ff', urlText: '#9fd8ff', panelStroke: 'rgba(63,227,255,0.55)', qrBg: '#ffffff', qrFg: '#0b1220' };
  }
  Core.bkQrPalette = bkQrPalette;
  /* v33.0 — backup QR card one-card summary meta: short code preview (RA-SET:… head/tail ellipsis),
     included preset count/name summary, watermark text. The QR payload itself is untouched. */
  Core.backupQrMeta = function (includePresets) {
    var code = Core.settingsBackupCode(!!includePresets);
    var dec = Core.settingsBackupDecode(code);
    var vals = (dec && dec.ok && dec.values) ? dec.values : {};
    var presets = [];
    if (vals.presets && vals.presets.length) {
      vals.presets.forEach(function (it, idx) {
        if (it && it.map && (it.count || 0) > 0) presets.push({ slot: idx + 1, name: String(it.name || ('P' + (idx + 1))).slice(0, 12), count: it.count || 0 });
      });
    }
    var cp = code.length > 32 ? (code.slice(0, 14) + '…' + code.slice(-7)) : code;
    var summary = presets.length
      ? ('SKIN PRESETS ' + presets.length + ' · ' + presets.map(function (pp) { return 'P' + pp.slot + ' ' + pp.name; }).join(' / '))
      : 'NO SKIN PRESETS';
    var ver = (RA.VERSION || '33.0');
    return { code: code, len: code.length, codePreview: cp, presets: presets, presetSummary: summary, watermark: 'RIVALS ARENA · v' + ver, version: ver };
  };
  /* v31.0 — 🖼 settings backup QR card PNG (self <canvas>, zero external libs): QR + code length + settings chips → rivals-settings-backup.png
     v32.0 — signature backupQrCanvas(includePresets, theme, res) or backupQrCanvas(theme, res) · themes dark/light/custom · res 720/1080 (1.5× layout scale)
     v34.0 — optional layout 4th arg ('std' | 'story'): story = 720×1280 (9:16) vertical story card · custom 20-char note ribbon (Core.bkQrNote) */
  Core.backupQrCanvas = function (a, b2, c3, c4) {
    var inc, thRaw, res, layRaw;
    if (typeof a === 'boolean' || a == null) { inc = !!a; thRaw = b2; res = c3; layRaw = c4; }
    else { thRaw = a; res = b2; layRaw = c3; inc = !!(G.setBkQr && G.setBkQr.presets); }
    var th = bkQrThemeNorm(thRaw || Core.bkQrTheme());
    res = (parseInt(res, 10) === 1080) ? 1080 : 720;
    var lay = bkQrLayoutNorm(layRaw || Core.bkQrLayout());
    var isStory = lay === 'story';
    var note = Core.bkQrNote();
    var P = bkQrPalette(th);
    var code = Core.settingsBackupCode(inc);
    var m = Core.qrMatrix(code, 'M') || Core.qrMatrix(code, 'L');
    if (!m) return null;
    var dec = Core.settingsBackupDecode(code);
    var vals = (dec && dec.ok && dec.values) ? dec.values : {};
    var chips = setBkSummaryChips(vals);
    var nSet = dec && dec.ok ? dec.applied.length : 0;
    var hasP = !!vals.presets;
    var link = Core.settingsBackupLink(inc);
    var bm = Core.backupQrMeta(inc);
    var W = 720, H = isStory ? 1280 : 1040, sc = res / 720;
    var cv = document.createElement('canvas');
    cv.width = Math.round(W * sc); cv.height = Math.round(H * sc);
    var c = cv.getContext('2d', { willReadFrequently: true });
    if (sc !== 1) c.scale(sc, sc); /* v32.0 — high-res 1080 renders the same 720×1040 layout at 1.5× pixel density */
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, P.bg[0]); bg.addColorStop(0.55, P.bg[1]); bg.addColorStop(1, P.bg[2]);
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var strip = c.createLinearGradient(0, 0, W, 0);
    strip.addColorStop(0, P.strip[0]); strip.addColorStop(0.5, P.strip[1]); strip.addColorStop(1, P.strip[2]);
    if (th === 'glow') {
      /* v35.0 — neon glow: violet/cyan auras + glowing top strip, then glowing frame passes (QR panel is painted opaque white on top afterwards) */
      c.save(); c.shadowColor = P.glowA; c.shadowBlur = 26; c.fillStyle = strip; c.fillRect(0, 0, W, 16); c.restore();
      var gA = c.createRadialGradient(W * 0.5, 110, 8, W * 0.5, 110, 430);
      gA.addColorStop(0, 'rgba(57,246,255,0.24)'); gA.addColorStop(1, 'rgba(57,246,255,0)');
      c.fillStyle = gA; c.fillRect(0, 0, W, H);
      var gB = c.createRadialGradient(W * 0.5, H - 130, 8, W * 0.5, H - 130, 470);
      gB.addColorStop(0, 'rgba(178,107,255,0.28)'); gB.addColorStop(1, 'rgba(178,107,255,0)');
      c.fillStyle = gB; c.fillRect(0, 0, W, H);
      c.save(); c.shadowColor = P.glowA; c.shadowBlur = 36; c.strokeStyle = P.glowA; c.lineWidth = 6; qrrPath(c, 18, 30, W - 36, H - 48, 28); c.stroke();
      c.shadowColor = P.glowB; c.shadowBlur = 30; c.strokeStyle = 'rgba(197,107,255,0.9)'; c.lineWidth = 3; qrrPath(c, 33, 45, W - 66, H - 78, 20); c.stroke(); c.restore();
    } else {
      c.fillStyle = strip; c.fillRect(0, 0, W, 14);
      c.strokeStyle = P.border; c.lineWidth = 6; qrrPath(c, 18, 30, W - 36, H - 48, 28); c.stroke();
      c.strokeStyle = P.border2; c.lineWidth = 2; qrrPath(c, 33, 45, W - 66, H - 78, 20); c.stroke();
    }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = P.title; c.font = '900 ' + (isStory ? 44 : 40) + 'px "Arial Black", Arial, sans-serif'; c.fillText('RIVALS ARENA', W / 2, 84);
    if (note) {
      /* v34.0 — custom one-line note ribbon (max 20 chars), replaces the subtitle line */
      var nw = isStory ? (W - 120) : 420, nh = isStory ? 46 : 34, nx = (W - nw) / 2, ny = isStory ? 104 : 94;
      var nf = isStory ? 24 : 19;
      c.fillStyle = P.chip; c.strokeStyle = P.accent || P.sub; c.lineWidth = 2;
      qrrPath(c, nx, ny, nw, nh, nh / 2); c.fill(); c.stroke();
      c.fillStyle = P.strong; c.font = '900 ' + nf + 'px Arial, sans-serif';
      c.fillText(qrFitText(c, note, nw - 36), W / 2, ny + nh / 2 + nf * 0.36);
    } else {
      c.fillStyle = P.sub; c.font = '800 ' + (isStory ? 22 : 21) + 'px Arial, sans-serif';
      c.fillText('SETTINGS BACKUP · SHARE QR · ' + P.label + (isStory ? ' · STORY 9:16' : ''), W / 2, isStory ? 116 : 114);
    }
    var qrTop, qrBox;
    if (isStory) {
      /* v34.0 — vertical story 9:16 (720×1280) layout: large QR + stacked summary */
      c.fillStyle = P.strong; c.font = '900 38px Arial, sans-serif'; c.fillText('SETTINGS BACKUP', W / 2, 190);
      c.fillStyle = P.muted; c.font = '800 22px Arial, sans-serif';
      c.fillText(nSet + ' SETTINGS' + (hasP ? ' + SKIN PRESETS' : '') + ' · ' + code.length + ' CHARS', W / 2, 220);
      qrTop = 232; qrBox = 640;
    } else {
      c.fillStyle = P.strong; c.font = '900 38px Arial, sans-serif'; c.fillText('SETTINGS BACKUP', W / 2, 164);
      c.fillStyle = P.muted; c.font = '800 22px Arial, sans-serif';
      c.fillText(nSet + ' SETTINGS' + (hasP ? ' + SKIN PRESETS' : '') + ' · ' + code.length + ' CHARS', W / 2, 194);
      qrTop = 206; qrBox = 496;
    }
    var qx = (W - qrBox) / 2;
    if (th === 'glow') c.save();
    if (th === 'glow') { c.shadowColor = P.glowB; c.shadowBlur = 30; }
    c.fillStyle = P.qrBg; c.strokeStyle = P.panelStroke; c.lineWidth = 3;
    qrrPath(c, qx, qrTop, qrBox, qrBox, 26); c.fill(); c.stroke();
    if (th === 'glow') {
      /* v35.0 — neon glow: cyan inner edge + violet halo around the white QR panel (outside the quiet zone, modules untouched) */
      c.shadowColor = P.glowA; c.shadowBlur = 24; c.strokeStyle = P.glowA; c.lineWidth = 2.5;
      qrrPath(c, qx + 7, qrTop + 7, qrBox - 14, qrBox - 14, 21); c.stroke();
      c.restore();
    }
    var q = 4, dim = m.size + q * 2, cell = Math.floor((qrBox - 36) / dim);
    if (cell < 1) cell = 1;
    var draw = cell * dim, ox = Math.round((W - draw) / 2), oy = Math.round(qrTop + (qrBox - draw) / 2);
    c.fillStyle = P.qrFg;
    for (var yy = 0; yy < m.size; yy++) {
      var xx = 0;
      while (xx < m.size) {
        if (m.modules[yy][xx]) {
          var x0 = xx; while (xx < m.size && m.modules[yy][xx]) xx++;
          c.fillRect(ox + (x0 + q) * cell, oy + (yy + q) * cell, (xx - x0) * cell, cell);
        } else xx++;
      }
    }
    var yUrl = qrTop + qrBox + (isStory ? 34 : 30);
    c.fillStyle = P.url; c.font = '900 20px Arial, sans-serif'; c.fillText('SCAN OR OPEN THIS BACKUP LINK', W / 2, yUrl);
    c.fillStyle = P.urlText; c.font = '700 18px "Courier New", monospace';
    c.fillText(qrFitText(c, link.replace(/^https?:\/\//, ''), W - 96), W / 2, yUrl + 26);
    /* v33.0 — short code preview strip (RA-SET:… with head/tail ellipsis) */
    var yCode = yUrl + 34;
    c.fillStyle = P.chip; c.strokeStyle = P.chipStroke; c.lineWidth = 2;
    qrrPath(c, 48, yCode, W - 96, 34, 10); c.fill(); c.stroke();
    c.textAlign = 'left'; c.fillStyle = P.sub; c.font = '900 13px Arial, sans-serif';
    c.fillText('CODE', 60, yCode + 22);
    c.fillStyle = P.strong; c.font = '700 15px "Courier New", monospace';
    c.fillText(qrFitText(c, bm.codePreview, W - 96 - 78), 112, yCode + 22);
    /* v33.0 — included skin-presets summary (count + slot names) */
    c.textAlign = 'center'; c.fillStyle = presetsLineColor(P, bm.presets.length); c.font = '800 15px Arial, sans-serif';
    c.fillText(qrFitText(c, bm.presetSummary, W - 96), W / 2, yCode + 56);
    /* v33.0 — subtle diagonal watermark behind the bottom section */
    c.save();
    c.translate(W / 2, isStory ? 1118 : 886); c.rotate(-0.16);
    c.globalAlpha = 0.075; c.fillStyle = P.title;
    c.font = '900 ' + (isStory ? 62 : 58) + 'px "Arial Black", Arial, sans-serif';
    c.fillText(bm.watermark, 0, 0);
    c.restore();
    var y = yCode + 68;
    if (chips.length) {
      var chipMax = isStory ? 8 : 6;
      var vis = Math.min(chips.length, chipMax);
      var rows = Math.ceil(vis / 2);
      var cw = (W - 96 - 16) / 2;
      var rowH = isStory ? 44 : 40, boxH = isStory ? 38 : 34;
      for (var ci = 0; ci < vis; ci++) {
        var txt = RA.I18n && RA.I18n.t ? RA.I18n.t(chips[ci]) : chips[ci];
        var col = ci % 2, row = (ci / 2) | 0;
        var bx = 48 + col * (cw + 16), by = y + row * rowH;
        c.textAlign = 'left';
        c.fillStyle = P.chip; c.strokeStyle = P.chipStroke; c.lineWidth = 2;
        qrrPath(c, bx, by, cw, boxH, 11); c.fill(); c.stroke();
        c.fillStyle = P.chipText; c.font = '800 ' + (isStory ? 16 : 15) + 'px Arial, sans-serif';
        c.fillText(qrFitText(c, txt, cw - 24), bx + 12, by + Math.round(boxH * 0.65));
      }
      if (chips.length > chipMax) {
        c.textAlign = 'center'; c.fillStyle = P.muted; c.font = '800 15px Arial, sans-serif';
        c.fillText('+' + (chips.length - chipMax), W / 2, y + rows * rowH + 12);
      }
    }
    c.textAlign = 'center'; c.fillStyle = P.dim; c.font = '700 15px Arial, sans-serif';
    var bkFootTxt = 'RIVALS ARENA · v' + bm.version + ' — 3D ONLINE · SETTINGS BACKUP · ' + P.label + (isStory ? ' · STORY 9:16' : '');
    if (th === 'glow') {
      /* v35.0 — neon glow: footer sits in a dark neon badge so the glowing frame lines stay behind it */
      c.save();
      var bkFootW = Math.min(W - 60, c.measureText(bkFootTxt).width + 34);
      c.fillStyle = '#0c0730'; c.strokeStyle = 'rgba(122,246,255,0.6)'; c.lineWidth = 1.5;
      qrrPath(c, W / 2 - bkFootW / 2, H - 43, bkFootW, 26, 13); c.fill(); c.stroke();
      c.fillStyle = P.strong; c.font = '800 13.5px Arial, sans-serif';
      c.fillText(bkFootTxt, W / 2, H - 25);
      c.restore();
    } else c.fillText(bkFootTxt, W / 2, H - 24);
    Core.backupQrLast = { w: cv.width, h: cv.height, theme: th, res: res, layout: lay, story: isStory, note: note, label: P.label, codePreview: bm.codePreview, presetSummary: bm.presetSummary, presets: bm.presets, watermark: bm.watermark, chips: chips.length, len: bm.len, at: Date.now() };
    return cv;
  };
  Core.backupQrPng = function (a, b2, c3, c4) {
    var inc, thRaw, res, layRaw;
    if (typeof a === 'boolean' || a == null) { inc = !!a; thRaw = b2; res = c3; layRaw = c4; }
    else { thRaw = a; res = b2; layRaw = c3; inc = !!(G.setBkQr && G.setBkQr.presets); }
    var th = bkQrThemeNorm(thRaw || (G.setBkQr && G.setBkQr.theme) || Core.bkQrTheme());
    res = (parseInt(res, 10) === 1080) ? 1080 : 720;
    var lay = bkQrLayoutNorm(layRaw || (G.setBkQr && G.setBkQr.layout) || Core.bkQrLayout());
    var cv = Core.backupQrCanvas(inc, th, res, lay);
    if (!cv) return null;
    var fn = 'rivals-settings-backup' + (inc ? '-presets' : '') + (th === 'dark' ? '' : '-' + th) + (lay === 'story' ? '-story' : '') + (res === 1080 ? '-1080' : '') + '.png';
    var fin = function (blob) {
      if (!blob) return;
      G.setBkPng = { filename: fn, presets: inc, theme: th, res: res, layout: lay, note: Core.bkQrNote(), w: cv.width, h: cv.height, bytes: blob.size, type: blob.type, at: Date.now() };
      try {
        var url = URL.createObjectURL(blob);
        var a2 = document.createElement('a'); a2.href = url; a2.download = fn; a2.style.display = 'none';
        document.body.appendChild(a2); a2.click();
        setTimeout(function () { try { document.body.removeChild(a2); URL.revokeObjectURL(url); } catch (e1) {} }, 1200);
      } catch (e2) {}
      toast('설정 백업 이미지 저장 완료!');
    };
    try {
      if (cv.toBlob) cv.toBlob(fin, 'image/png');
      else { var du = cv.toDataURL('image/png'); fin({ size: Math.round(du.length * 0.75), type: 'image/png' }); }
    } catch (e3) { return null; }
    return { ok: true, filename: fn, w: cv.width, h: cv.height, presets: inc, theme: th, res: res, layout: lay };
  };
  /* v30.0 — 📱 백업 QR modal: shows the RA-SET: settings backup code as a QR (built-in encoder, zero CDN) */
  Core.openBackupQr = function (includePresets) {
    var code = Core.settingsBackupCode(!!includePresets);
    var m = Core.qrMatrix(code, 'M') || Core.qrMatrix(code, 'L');
    if (!m) { RA.Sfx.play('deny'); toast('백업 코드가 너무 깁니다 · 프리셋 포함을 끄고 다시 시도해 주세요'); return null; }
    var svg = Core.qrSvg(code, { ecl: m.ecl });
    var thInit = Core.bkQrTheme(), resInit = Core.bkQrRes(), layInit = Core.bkQrLayout(), noteInit = Core.bkQrNote();
    var dimsInit = Core.bkQrDims(layInit, resInit);
    var html = '<div class="modal-title"><div class="mt-kicker">SETTINGS BACKUP QR</div><h2>📱 설정 백업 QR 코드</h2><p>' + (includePresets ? '프리셋 포함 · ' : '') + code.length + '자 · QR v' + m.version + ' · ' + m.size + '×' + m.size + '</p></div>' +
      '<div class="qr-wrap"><div class="qr-box qrt-' + thInit + '" id="bkQrBox">' +
      '<div class="qr-themes" id="bkQrThemes" role="group" aria-label="백업 QR 카드 테마">' +
      '<button type="button" class="qr-theme-btn" data-bkqrt="dark"><i class="qrt-ic">🌙</i>다크</button>' +
      '<button type="button" class="qr-theme-btn" data-bkqrt="light"><i class="qrt-ic">☀️</i>라이트</button>' +
      '<button type="button" class="qr-theme-btn" data-bkqrt="custom"><i class="qrt-ic">🎨</i>커스텀 색</button>' +
      '<button type="button" class="qr-theme-btn qrt-glow-btn" data-bkqrt="glow"><i class="qrt-ic">✨</i>글로우</button>' +
      '<label class="qr-accent-wrap" id="bkQrAccentWrap" title="커스텀 색"><input type="color" id="bkQrAccent" class="qr-accent" value="' + Core.bkQrAccent() + '" aria-label="커스텀 색"></label></div>' +
      '<div class="qr-res" id="bkQrRes" role="group" aria-label="백업 카드 해상도">' +
      '<button type="button" class="qr-res-btn" data-bkqres="720">표준 720</button>' +
      '<button type="button" class="qr-res-btn" data-bkqres="1080">고화질 1080</button></div>' +
      /* v34.0 — card layout toggle (표준 / 스토리 9:16) + custom one-line note (20 chars) */
      '<div class="qr-layout" id="bkQrLayout" role="group" aria-label="백업 카드 레이아웃">' +
      '<button type="button" class="qr-layout-btn" data-bkqlay="std">표준</button>' +
      '<button type="button" class="qr-layout-btn" data-bkqlay="story">스토리 9:16</button></div>' +
      '<div class="qr-note-row"><input type="text" id="bkQrNoteIn" class="skt-name-in qr-note-in" maxlength="20" autocomplete="off" spellcheck="false" placeholder="커스텀 문구 (최대 20자)" aria-label="백업 카드 커스텀 문구" value="' + sktEsc(noteInit) + '"><span class="qr-note-count" id="bkQrNoteCount">' + noteInit.length + '/20</span></div>' +
      svg +
      '<div class="qr-chips" id="bkQrChips" aria-label="백업 설정 미리보기">' + (setBkSummaryChips((Core.settingsBackupDecode(code) || {}).values || {}).slice(0, 6).map(function (c) { return '<span class="qr-chip qr-chip-bk" title="' + sktEsc(c) + '"><b>' + sktEsc(c) + '</b></span>'; }).join('')) + '</div>' +
      '<div class="qr-meta"><b>QR v' + m.version + '</b><span>' + m.size + '×' + m.size + ' · EC ' + m.ecl + '</span></div></div>' +
      '<div class="qr-info"><p class="qr-desc">휴대폰 카메라로 스캔하면 설정 백업 코드(RA-SET:…)가 열립니다 · 다른 기기의 설정 → 📦 설정 백업 · 복원 입력칸에 붙여넣으면 그대로 복원됩니다.</p>' +
      '<div class="qr-link-row"><input type="text" id="bkQrCodeIn" class="skt-name-in qr-link-in" readonly value="' + sktEsc(code) + '" aria-label="설정 백업 코드"><button type="button" class="skt-btn acc" id="bkQrCopy">📋 코드 복사</button></div>' +
      '<div class="qr-png-row"><button type="button" class="skt-btn acc" id="bkQrPng">📥 이미지 저장</button><span class="qr-png-note">QR · 백업 코드 · 설정 요약을 카드 PNG로 저장</span></div>' +
      '<div class="bk-qr-prev-row" id="bkQrPrevRow"><canvas id="bkQrPrev" class="bk-qr-prev" aria-label="백업 카드 미리보기"></canvas><div class="bk-qr-prev-cap"><b>카드 미리보기</b><span id="bkQrPrevInfo">' + dimsInit.w + '×' + dimsInit.h + ' · ' + bkQrPalette(thInit).label + '</span><em>테마·해상도·레이아웃·문구를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다</em></div></div></div></div>' +
      '<div class="modal-actions"><button class="mbtn primary" id="bkQrClose">닫기</button></div>';
    openModal(html);
    $('modalCard').classList.add('qr-modal-card');
    G.setBkQr = { code: code, len: code.length, version: m.version, ecl: m.ecl, size: m.size, presets: !!includePresets, svg: svg, theme: thInit, res: resInit, layout: layInit, note: noteInit };
    var bkThemesEl = $('bkQrThemes'), bkAccentEl = $('bkQrAccent'), bkAccentWrap = $('bkQrAccentWrap'), bkResEl = $('bkQrRes');
    var bkLayEl = $('bkQrLayout'), bkNoteEl = $('bkQrNoteIn'), bkNoteCnt = $('bkQrNoteCount');
    function bkQrPrevTxt() {
      var dm = Core.bkQrDims(layInit, resInit);
      return dm.w + '×' + dm.h + ' · ' + bkQrPalette(thInit).label + (layInit === 'story' ? ' · STORY' : '');
    }
    function paintBkQrPreview() {
      var cv = Core.backupQrCanvas(!!includePresets, thInit, resInit, layInit);
      var pv = $('bkQrPrev');
      if (cv && pv) {
        pv.width = cv.width; pv.height = cv.height;
        var pc = pv.getContext('2d'); pc.clearRect(0, 0, cv.width, cv.height); pc.drawImage(cv, 0, 0);
      }
      var info = $('bkQrPrevInfo');
      if (info) info.textContent = bkQrPrevTxt();
      if (G.setBkQr) G.setBkQr.preview = { w: cv ? cv.width : 0, h: cv ? cv.height : 0, theme: thInit, res: resInit, layout: layInit, note: Core.bkQrNote(), at: Date.now() };
    }
    function paintBkQrLayout() {
      if (bkLayEl) Array.prototype.forEach.call(bkLayEl.querySelectorAll('[data-bkqlay]'), function (b) { var on = b.getAttribute('data-bkqlay') === layInit; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (G.setBkQr) G.setBkQr.layout = layInit;
    }
    function paintBkQrTheme() {
      var box = $('bkQrBox'), P = bkQrPalette(thInit);
      if (box) { box.classList.remove('qrt-dark', 'qrt-light', 'qrt-custom', 'qrt-glow'); box.classList.add('qrt-' + thInit); if (thInit === 'custom') box.style.setProperty('--qrt-accent', P.accent); else box.style.removeProperty('--qrt-accent'); }
      if (bkThemesEl) Array.prototype.forEach.call(bkThemesEl.querySelectorAll('[data-bkqrt]'), function (b) { var on = b.getAttribute('data-bkqrt') === thInit; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (bkAccentWrap) bkAccentWrap.classList.toggle('on', thInit === 'custom');
      if (G.setBkQr) { G.setBkQr.theme = thInit; G.setBkQr.themeLabel = P.label; G.setBkQr.accent = P.accent || ''; }
      Core.bkQrSetTheme(thInit);
    }
    function paintBkQrRes() {
      if (bkResEl) Array.prototype.forEach.call(bkResEl.querySelectorAll('[data-bkqres]'), function (b) { var on = b.getAttribute('data-bkqres') === String(resInit); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (G.setBkQr) G.setBkQr.res = resInit;
    }
    if (bkThemesEl) bkThemesEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-bkqrt]') : null;
      if (!b) return;
      thInit = Core.bkQrSetTheme(b.getAttribute('data-bkqrt'));
      RA.Sfx.play('ui'); paintBkQrTheme(); paintBkQrPreview();
    });
    if (bkAccentEl) bkAccentEl.addEventListener('input', function () {
      var v = String(bkAccentEl.value || '');
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) return;
      Core.bkQrSetAccent(v); thInit = 'custom'; paintBkQrTheme(); paintBkQrPreview();
    });
    if (bkAccentEl) bkAccentEl.addEventListener('change', function () {
      var v = String(bkAccentEl.value || '');
      if (/^#[0-9a-fA-F]{6}$/.test(v)) { Core.bkQrSetAccent(v); thInit = 'custom'; paintBkQrTheme(); paintBkQrPreview(); RA.Sfx.play('ui'); }
    });
    if (bkResEl) bkResEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-bkqres]') : null;
      if (!b) return;
      resInit = Core.bkQrSetRes(b.getAttribute('data-bkqres'));
      RA.Sfx.play('ui'); paintBkQrRes(); paintBkQrPreview();
    });
    if (bkLayEl) bkLayEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-bkqlay]') : null;
      if (!b) return;
      layInit = Core.bkQrSetLayout(b.getAttribute('data-bkqlay'));
      RA.Sfx.play('ui'); paintBkQrLayout(); paintBkQrPreview();
    });
    function bkQrNoteApply(silent) {
      if (!bkNoteEl) return;
      var raw = String(bkNoteEl.value || '');
      var norm = Core.bkQrSetNote(raw);
      if (bkNoteCnt) bkNoteCnt.textContent = norm.length + '/20';
      if (G.setBkQr) G.setBkQr.note = norm;
      if (!silent) paintBkQrPreview();
    }
    if (bkNoteEl) bkNoteEl.addEventListener('input', function () { bkQrNoteApply(false); });
    if (bkNoteEl) bkNoteEl.addEventListener('change', function () { bkNoteEl.value = Core.bkQrNote(); bkQrNoteApply(false); RA.Sfx.play('ui'); });
    paintBkQrTheme(); paintBkQrRes(); paintBkQrLayout(); paintBkQrPreview();
    var bc = $('bkQrClose'), bcp = $('bkQrCopy'), mx = $('modalX'), bpg = $('bkQrPng');
    if (bpg) bpg.addEventListener('click', function () {
      RA.Sfx.play('ui');
      var r = Core.backupQrPng(!!includePresets, thInit, resInit, layInit);
      if (!r) { RA.Sfx.play('deny'); toast('이미지 저장에 실패했습니다 · 다시 시도해 주세요'); }
    });
    if (mx) mx.addEventListener('click', function () { closeModal(); });
    if (bc) bc.addEventListener('click', function () { RA.Sfx.play('ui'); closeModal(); });
    if (bcp) bcp.addEventListener('click', function () {
      var done = function () { RA.Sfx.play('ui'); toast('설정 코드 복사 완료!'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done).catch(function () { sktLegacyCopy(code); done(); });
        else { sktLegacyCopy(code); done(); }
      } catch (eBqC) { sktLegacyCopy(code); done(); }
    });
    RA.Sfx.play('ui');
    return G.setBkQr;
  };
  function renderArmory() {
    var s = G.save;
    paintAnnouncement();
    paintWallets();
    var hkEl = $('armoryHeroCount');
    if (hkEl) hkEl.textContent = 'WEAPON ARMORY · ' + (RA.visibleWeaponIds ? RA.visibleWeaponIds().length : 48) + ' WEAPONS' + (Core.canCheat() ? ' (👑 ' + RA.OP_WEAPON_ORDER.length + ')' : '');
    var at = $('armoryTabs');
    if (at) Array.prototype.forEach.call(at.children, function (b) { b.classList.toggle('active', b.dataset.armorytab === G.armoryTab); });
    var crEl = $('armoryCrate');
    $('armorySkins').classList.toggle('hidden', G.armoryTab !== 'skins');
    $('armoryAvatar').classList.toggle('hidden', G.armoryTab !== 'avatar');
    if (crEl) crEl.classList.toggle('hidden', G.armoryTab !== 'crate');
    if (G.armoryTab === 'avatar') { renderAvatarShop(); return; }
    if (G.armoryTab === 'crate') { renderCrateShop(); return; }
    renderLoadoutBar();
    if (!G.armoryCat) G.armoryCat = 'all';
    var slotFilter = G.armorySlot || null;
    var canOp = Core.opAllowed();
    var visOrder = canOp ? RA.WEAPON_ORDER.concat(RA.OP_WEAPON_ORDER) : RA.WEAPON_ORDER.slice();
    function inFilter(wid) {
      var w = RA.WEAPONS[wid];
      if (!w) return false;
      if (G.armoryCat !== 'all' && w.category !== G.armoryCat) return false;
      if (slotFilter && RA.slotOf(wid) !== slotFilter) return false;
      return true;
    }
    var list = visOrder.filter(inFilter);
    if (G.armoryCat === 'op' && !canOp) { G.armoryCat = 'all'; list = visOrder.filter(inFilter); }
    if (!list.length) { G.armoryCat = 'all'; slotFilter = G.armorySlot || null; list = visOrder.filter(inFilter); }
    // category filter pills (👑 전용 expanded only for admin/subadmin sessions)
    var cats = $('armoryCats');
    if (cats) {
      cats.innerHTML = '';
      RA.WCATS.forEach(function (c) {
        if (c.opOnly && !canOp) return;
        var cnt = c.id === 'all' ? visOrder.length : visOrder.filter(function (wid) { return RA.WEAPONS[wid].category === c.id; }).length;
        var cb = document.createElement('button');
        cb.className = 'cat-pill' + (G.armoryCat === c.id ? ' active' : '') + (c.opOnly ? ' cat-op' : '');
        cb.dataset.cat = c.id;
        cb.innerHTML = c.name + '<span class="cp-n">' + cnt + '</span>';
        cb.addEventListener('click', function () { G.armoryCat = c.id; RA.Sfx.play('ui'); renderArmory(); });
        cats.appendChild(cb);
      });
    }
    if (list.indexOf(G.armoryWeapon) < 0) G.armoryWeapon = list[0] || 'ar';
    var wt = $('weaponTabs'); wt.innerHTML = '';
    list.forEach(function (wid) {
      var w = RA.WEAPONS[wid];
      var unlocked = Core.isWeaponUnlocked(wid);
      var isOp = !!(RA.isOpWeapon && RA.isOpWeapon(wid));
      var eqSlot = RA.slotOf(wid), eq = s.loadout[eqSlot] === wid;
      var b = document.createElement('button'); b.type = 'button';
      b.className = (G.armoryWeapon === wid ? 'active ' : '') + (unlocked ? '' : 'locked-w ') + (eq ? 'eq-w ' : '') + (isOp ? 'op-w' : ''); b.dataset.w = wid; b.dataset.slot = eqSlot;
      var wSk = RA.SKIN_BY_ID[s['skin_' + wid]] || RA.SKINS[0];
      var wArt = (RA.WeaponArt && RA.WeaponArt.svg) ? RA.WeaponArt.svg(wid, wSk, { cls: 'wa-svg wa-thumb-svg' }) : '<svg class="ic"><use href="#i-' + w.icon + '"></use></svg>';
      b.innerHTML = (isOp ? '<i class="w-op">👑 전용</i>' : (unlocked ? '' : '<i class="w-lock"><svg class="ic"><use href="#i-key"></use></svg>' + Core.priceOf(w.keyCost) + '</i>')) + '<span class="wa-thumb">' + wArt + '</span><span class="w-nm">' + w.name + '</span>' +
        (eq ? '<i class="w-eq">장착됨 · ' + (RA.SLOT_ORDER.indexOf(eqSlot) + 1) + '</i>' : '');
      b.addEventListener('click', function () {
        G.armoryWeapon = wid;
        RA.Sfx.play('ui');
        if (unlocked && s.loadout[eqSlot] !== wid) Core.equipToSlot(wid);
        else renderArmory();
      });
      wt.appendChild(b);
    });
    var wid = G.armoryWeapon, w = RA.WEAPONS[wid], equippedId = s['skin_' + wid] || 'classic';
    var stEl = $('skinTools');
    if (stEl) { stEl.innerHTML = skinToolsHtml(s, wid); bindSkinTools(stEl, wid); }
    var lockEl = $('weaponLock'), grid = $('skinGrid');
    if (!Core.isWeaponUnlocked(wid)) {
      grid.classList.add('hidden'); grid.innerHTML = '';
      lockEl.classList.remove('hidden');
      var adm = Core.canCheat();
      var costTxt = '<svg class="ic"><use href="#i-key"></use></svg>' + Core.priceLabelHtml(w.keyCost, adm) + '<span>해금</span>';
      var lkSk = RA.SKIN_BY_ID[s['skin_' + wid]] || RA.SKINS[0];
      var lkArt = (RA.WeaponArt && RA.WeaponArt.svg) ? RA.WeaponArt.svg(wid, lkSk, { cls: 'wa-svg wa-lock-svg' }) : '<svg viewBox="0 0 64 24" style="fill:currentColor"><use href="#i-' + w.icon + '"></use></svg>';
      lockEl.innerHTML = '<div class="wlock-ic">' + lkArt + '</div>' +
        '<h3>' + w.name + '</h3><div class="wl-code">' + w.code + ' · ' + w.label + '</div>' +
        '<div class="wl-desc">' + w.desc + '</div>' +
        '<div class="wl-stats"><div class="wl-stat"><b>' + w.dmg + '</b><span>공격력</span></div><div class="wl-stat"><b>' + (w.mag === Infinity ? '∞' : w.mag) + '</b><span>탄창</span></div><div class="wl-stat"><b>' + (w.interval <= 0.1 ? '초고속' : (w.interval <= 0.25 ? '빠름' : (w.interval <= 0.6 ? '보통' : '강한 한 방'))) + '</b><span>연사</span></div><div class="wl-stat"><b>' + w.adsZoom.toFixed(1) + 'x</b><span>줌</span></div></div>' +
        '<button class="wl-unlock" id="btnUnlockWeapon">' + costTxt + '</button>' +
        '<div class="wl-code" style="margin-top:6px;color:var(--muted)">보유 열쇠 ' + (adm ? '∞' : s.keys) + '개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요</div>';
      var ub = $('btnUnlockWeapon');
      if (ub) ub.addEventListener('click', function () { Core.unlockWeapon(wid); renderArmory(); });
      return;
    }
    lockEl.classList.add('hidden'); lockEl.innerHTML = '';
    grid.classList.remove('hidden'); grid.innerHTML = '';
    var skFilter = G.armorySkinFilter || 'all', skinCards = 0;
    RA.SKINS.forEach(function (sk) {
      var owned = skinOwnedBy(s, sk);
      if (skFilter === 'owned' && !owned) return;
      if (skFilter === 'unowned' && owned) return;
      var equipped = equippedId === sk.id;
      var rar = RA.RARITIES[sk.rarity] || RA.RARITIES.common;
      var card = document.createElement('div');
      card.className = 'skin-card rar-' + rar.id + (equipped ? ' equipped' : '');
      card.style.setProperty('--acc', sk.accent);
      card.style.setProperty('--rc', rar.color);
      card.style.setProperty('--rglow', rar.glow);
      card.dataset.skin = sk.id;
      card.dataset.rarity = rar.id;
      var btnCls = equipped ? 'equipped' : (owned ? 'owned' : 'locked');
      var adm2 = Core.canCheat();
      /* v22.2 — pattern skins unlock with 🔑 Keys (play-earned); legacy Riva price kept as fallback */
      var skKp = sk.keyPrice || 0;
      var skPrice = Core.priceOf(sk.price || 0);
      var btnTxt = equipped ? '<svg class="ic"><use href="#i-check"></use></svg> 장착 중' : (owned ? '장착' :
        (skKp > 0 ? '<svg class="ic"><use href="#i-key"></use></svg>' + (adm2 ? '∞' : skKp) : '<svg class="ic"><use href="#i-pickles"></use></svg>' + Core.priceLabelHtml(sk.price, adm2)));
      var skArt = (RA.WeaponArt && RA.WeaponArt.svg) ? RA.WeaponArt.svg(wid, sk, { cls: 'wa-svg wa-card-svg' }) : '<svg viewBox="0 0 64 24" style="color:' + sk.accent + '"><use href="#i-' + w.icon + '"></use></svg>';
      var html = '<div class="skin-preview">' +
        '<span class="rar-badge">' + rar.name + '</span>' +
        (sk.pat ? '<span class="pat-badge">✦ PATTERN</span>' : '') +
        skArt +
        '</div><div class="skin-body"><div class="skin-name"><b>' + sk.name + '</b><em>' + sk.sub + ' · ' + rar.en + '</em></div><div class="skin-desc">' + sk.desc + ' · ' + w.name + '</div>';
      html += '<button class="skin-btn ' + btnCls + '" data-act-skin="' + sk.id + '">' + btnTxt + '</button></div>';
      card.innerHTML = html;
      card.querySelector('.skin-preview').style.background = (sk.bg ? sk.bg + ', ' : '') + 'radial-gradient(ellipse at 50% 62%, rgba(255,255,255,.72) 0%, rgba(238,245,253,.5) 52%, ' + sk.accent + '66 100%), linear-gradient(160deg, #f7fbff, ' + sk.dark + '22)';
      card.querySelector('.skin-btn').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (equipped) return;
        if (owned) {
          Core.saveSet('skin_' + wid, sk.id); RA.Sfx.play('equip'); toast(sk.name + ' 스킨 장착 완료'); renderArmory(); drawShowcase();
          return;
        }
        if (Core.canCheat()) {
          Core.saveSet('skin_own_' + sk.id, 1); Core.saveSet('skin_' + wid, sk.id);
          Core.questEvent('purchase', 1);
          RA.Sfx.play('buy'); toast(sk.name + ' 스킨 해금 · 장착 완료! (관리자 ∞ 해금)'); renderArmory(); drawShowcase();
          return;
        }
        if (skKp > 0) {
          if (s.keys >= skKp) {
            Core.addKeys(-skKp);
            Core.saveSet('skin_own_' + sk.id, 1); Core.saveSet('skin_' + wid, sk.id);
            Core.questEvent('purchase', 1);
            RA.Sfx.play('buy'); toast(sk.name + ' 스킨 해금 · 장착 완료! · 🔑 ' + skKp + ' 사용'); renderArmory(); drawShowcase();
          } else {
            RA.Sfx.play('deny'); toast('열쇠가 부족합니다 · 🔑 ' + (skKp - (s.keys || 0)) + '개 더 필요');
          }
          return;
        }
        if (s.coins >= skPrice) {
          s.coins -= skPrice; Core.saveSet('coins', s.coins);
          Core.saveSet('skin_own_' + sk.id, 1); Core.saveSet('skin_' + wid, sk.id);
          Core.questEvent('purchase', 1);
          RA.Sfx.play('buy'); toast(sk.name + ' 스킨 해금 · 장착 완료!'); renderArmory(); drawShowcase();
        } else {
          RA.Sfx.play('deny'); toast('리바가 부족합니다 · ' + (skPrice - s.coins) + ' 리바 더 필요');
        }
      });
      grid.appendChild(card);
      skinCards++;
    });
    if (!skinCards) grid.innerHTML = '<div class="skt-empty">' + (skFilter === 'unowned' ? '미보유 스킨이 없습니다 · 모든 스킨을 보유 중!' : '표시할 스킨이 없습니다') + '</div>';
  }

  /* ============================================================
     AVATAR CUSTOMIZATION (chunky blocky R6/R15 preview + shop)
     ============================================================ */
  function avatarCfg() {
    var cfg = {
      head: Core.avatar('head'), face: Core.avatar('face'), outfit: Core.avatar('outfit'), back: Core.avatar('back'), aura: Core.avatar('aura'),
      hair: Core.avatar('hair'), eye: Core.avatar('eye'), mouth: Core.avatar('mouth'), pattern: Core.avatar('pattern'), shoe: Core.avatar('shoe'), skin: Core.avatar('skin')
    };
    var cols = {}, body = {};
    AV_COLOR_KEYS.forEach(function (k) { cols[k] = (G && G.save && G.save['avc_' + k]) || ''; });
    AV_BODY_KEYS.forEach(function (k) { body[k] = (G && G.save && G.save['avb_' + k] != null) ? G.save['avb_' + k] : 0.5; });
    cfg.cols = cols; cfg.body = body;
    return cfg;
  }
  Core.avatarCfg = avatarCfg;
  /* notify live listeners (3D Lobby presence + PvP room presence) after an avatar change */
  function avatarChanged() {
    avPrev.cfg = null; // v17.0 — invalidate cached avatar config used by the 3D studio turntable
    try { Core.questEvent('avatar', 1); } catch (eAv) {}
    try { if (RA.Hub && RA.Hub.refreshPresence) RA.Hub.refreshPresence(); } catch (e1) {}
    try { if (RA.PVP && RA.PVP.refreshPresence) RA.PVP.refreshPresence(); } catch (e2) {}
    drawShowcase();
  }
  Core.avatarChanged = avatarChanged;

  /* ============================================================
     v9.0 — 3D AVATAR PREVIEW (armory · avatar tab): live WebGL turntable (auto-rotate + drag)
     ============================================================ */
  var avPrev = { r: null, canvas: null, raf: 0, yaw: 0, auto: true, drag: false, lx: 0, lastDrag: 0, enabled: false, failed: false, cfg: null };
  var _avPrevScratch = [], _avPrevBuf = new Float32Array(0);
  function avPrevFlat(cv) {
    var c = avatarCfg();
    try { drawAvatarPreview(cv, c.head.id, c.outfit.id, c.face.id, 1, { av: c }); } catch (e) {}
  }
  function avPrevLoop(ts) {
    avPrev.raf = 0;
    if (!avPrev.enabled) return;
    var cv = avPrev.canvas;
    if (!cv || !cv.isConnected) { avPrev.enabled = false; return; }
    var sec = $('armory');
    if (!sec || sec.classList.contains('hidden') || !cv.clientWidth) { avPrev.enabled = false; return; } // resume next renderAvatarShop
    avPrev.raf = requestAnimationFrame(avPrevLoop);
    var rr = avPrev.r; if (!rr || !rr.isGL()) return;
    var t = (ts || 0) / 1000;
    if (avPrev.auto && !avPrev.drag && (Date.now() - avPrev.lastDrag > 1400)) avPrev.yaw += 0.0065;
    if (!rr.resize()) return;
    var Y = Math.PI + avPrev.yaw, pitch = -0.08, dist = 3.2, ty = 1.06;
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var ex = -Math.sin(Y) * cp * dist, ey = ty - sp * dist, ez = Math.cos(Y) * cp * dist;
    try {
      rr.beginFrame(ex, ey, ez, Y, pitch, 40, t);
      rr.clear();
      rr.drawSky(Y, pitch, t);
      rr.drawWorld();
      /* v17.0 — reuse the cached avatar config + one grow-only vertex buffer (was: new config + new Float32Array every frame) */
      if (!avPrev.cfg) avPrev.cfg = Core.avatarCfg();
      var arr = _avPrevScratch; arr.length = 0;
      RA.Avatar3D.pushFigure(arr, { x: 0, y: 0, z: 0, yaw: 0, walk: 0, moving: 0, air: false, time: t, av: avPrev.cfg, team: null, weapon: null });
      if (_avPrevBuf.length < arr.length) _avPrevBuf = new Float32Array(Math.ceil(arr.length * 1.2));
      _avPrevBuf.set(arr);
      rr.drawDynamic(_avPrevBuf.subarray(0, arr.length));
    } catch (e) { avPrev.enabled = false; avPrev.failed = true; avPrevFlat(cv); }
  }
  function stopAvatar3DPreview() {
    avPrev.enabled = false;
    if (avPrev.raf) { cancelAnimationFrame(avPrev.raf); avPrev.raf = 0; }
  }
  function startAvatar3DPreview() {
    var old = $('avCanvas');
    if (!old) return;
    if (avPrev.canvas === old) {
      if (avPrev.r && avPrev.r.ok) {
        avPrev.enabled = true;
        if (!avPrev.raf) avPrev.raf = requestAnimationFrame(avPrevLoop);
      } else avPrevFlat(old); // WebGL unavailable → flat 2D thumb
      return;
    }
    // a canvas that has already handed out a 2d context can never become WebGL → swap in a fresh one
    var cv = document.createElement('canvas');
    cv.id = 'avCanvas'; cv.width = 560; cv.height = 620;
    cv.className = old.className;
    cv.setAttribute('aria-label', '3D 아바타 미리보기');
    old.parentNode.replaceChild(cv, old);
    avPrev.canvas = cv; avPrev.yaw = 0; avPrev.auto = true; avPrev.drag = false; avPrev.lastDrag = 0; avPrev.failed = false;
    try {
      var rr = Object.create(RA.Renderer.prototype);
      rr.canvas = cv; rr.canvas2d = null; rr.ctx2d = null; rr.ok = false; rr.mode = '2d'; rr.gl = null;
      rr.worldData = null; rr.worldCount = 0; rr.fbWorld = null; rr.time = 0; rr.w = 0; rr.h = 0;
      rr.proj = new Float32Array(16); rr.view = new Float32Array(16); rr.vp = new Float32Array(16); rr.vpVM = new Float32Array(16);
      rr.cam = [0, 0, 0]; rr.map = null; rr.dynArr = []; rr.vmArr = []; rr._bad = 0; rr._f = 0;
      rr.failWebGL = function () { this.ok = false; this.mode = '2d'; };
      rr.sampleGL = function () {};
      rr._init();
      if (!rr.isGL()) { avPrev.r = null; avPrevFlat(cv); return; }
      var verts = [];
      RA.Geo.pushBoxR(verts, RA.Geo.rotY3(Math.PI / 8), 0, 0, 0, 0, -0.10, 0, 2.6, 0.20, 2.6, RA.Geo.colA('#e8f3ff', 0), 16, 0.5);
      RA.Geo.pushBoxR(verts, RA.Geo.rotY3(Math.PI / 8), 0, 0, 0, 0, 0.035, 0, 2.28, 0.07, 2.28, RA.Geo.colA('#7df6ff', 1), 15, 0.5);
      RA.Geo.pushBoxR(verts, null, 0, 0, 0, 0, -0.30, 0, 4.6, 0.20, 4.6, RA.Geo.colA('#9fd0f5', 0), 17, 0.4);
      var mp = {
        id: 'avstudio', name: 'AVATAR STUDIO', boxes: [], hideBoxes: true, rawVerts: verts,
        sky: { top: '#2b8fff', horizon: '#d8f1ff', stars: 0, clouds: 0.35, sun: [0.72, 0.80], sunCol: '#fffbe8', sunPow: 1.6 },
        fog: { color: '#d8f1ff', density: 0.02 }, light: [0.42, 0.88, 0.36]
      };
      rr.setMap(mp);
      avPrev.r = rr;
      // drag to spin the turntable
      cv.addEventListener('pointerdown', function (e) { avPrev.drag = true; avPrev.lx = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (e1) {} if (e.preventDefault) e.preventDefault(); });
      cv.addEventListener('pointermove', function (e) { if (!avPrev.drag) return; avPrev.yaw += (e.clientX - avPrev.lx) * 0.011; avPrev.lx = e.clientX; avPrev.lastDrag = Date.now(); });
      function pe() { avPrev.drag = false; avPrev.lastDrag = Date.now(); }
      cv.addEventListener('pointerup', pe); cv.addEventListener('pointercancel', pe);
    } catch (e) { avPrev.r = null; avPrevFlat(cv); return; }
    avPrev.enabled = true;
    if (!avPrev.raf) avPrev.raf = requestAnimationFrame(avPrevLoop);
  }
  Core.startAvatarPreview3D = startAvatar3DPreview;
  Core.stopAvatarPreview3D = stopAvatar3DPreview;
  /* test / helper: aim the turntable (yaw 0 = front, π = back) and optionally pause auto-rotation */
  Core.setAvatarPreviewYaw = function (yaw, pauseAuto) {
    avPrev.yaw = +yaw || 0;
    if (pauseAuto) avPrev.auto = false; else avPrev.auto = true;
    avPrev.lastDrag = Date.now();
  };

  /* ============================================================
     v15.0 — MODULAR AVATAR STUDIO (armory · avatar tab)
     11 part slots + 11 free HEX colour pickers + 3 body sliders + 🎲 random + 3 preset slots.
     Existing v7/v8 saves & 🔑/💠 unlock economy stay 100% compatible (same av_{kind} / av_own_{kind}_{id} keys).
     ============================================================ */
  var AV_COLOR_KEYS = ['skin', 'hair', 'eye', 'head', 'glass', 'shirt', 'sleeve', 'pants', 'shoe', 'back', 'aura'];
  var AV_BODY_KEYS = ['head', 'sh', 'ht'];
  var AV_COLOR_LABELS = { skin: '피부', hair: '헤어', eye: '눈동자', head: '헤드기어', glass: '아이웨어', shirt: '상의', sleeve: '소매', pants: '바지', shoe: '신발', back: '백기어', aura: '오라' };
  var AV_COLOR_FALLBACK = { skin: '#f5c9a0', hair: '#1d222d', eye: '#1b202b', head: '#e6283f', glass: '#11151c', shirt: '#3b4453', sleeve: '#5b6678', pants: '#262c38', shoe: '#00e5ff', back: '#3b4a63', aura: '#00e5ff' };
  var AV_STUDIO_CATS = [
    { kind: 'skin', label: '피부톤', en: 'SKIN TONE', cols: ['skin'], note: '18 프리셋 + 자유 HEX' },
    { kind: 'hair', label: '헤어스타일', en: 'HAIR STYLE', cols: ['hair'], note: '18 스타일 + 자유 HEX' },
    { kind: 'eye', label: '눈 / 눈썹 표정', en: 'EYES · BROWS', cols: ['eye'], note: '13 표정 + 눈동자 HEX' },
    { kind: 'mouth', label: '입 표정', en: 'MOUTH EXPRESSION', cols: [] },
    { kind: 'head', label: '헤드기어 / 모자', en: 'HEADGEAR', cols: ['head'] },
    { kind: 'face', label: '아이웨어 / 마스크', en: 'EYEWEAR · MASK', cols: ['glass'] },
    { kind: 'outfit', label: '상의 / 재킷', en: 'OUTFIT', cols: ['shirt', 'sleeve'] },
    { kind: 'pattern', label: '패턴 / 데칼', en: 'PATTERN · DECAL', cols: [] },
    { kind: 'shoe', label: '하의 / 신발', en: 'PANTS · SHOES', cols: ['pants', 'shoe'] },
    { kind: 'back', label: '백기어 / 윙', en: 'BACK GEAR', cols: ['back'] },
    { kind: 'aura', label: '오라 / 잔상', en: 'AURA · TRAIL', cols: ['aura'] },
    { kind: 'body', label: '체형 미세 조절', en: 'BODY RATIO', cols: [], note: '머리 · 어깨 · 키 ±10% (시각 전용)' }
  ];
  var AV_LEGACY_THUMB = { head: 1, face: 1, outfit: 1, back: 1, aura: 1 };
  var AV_RAND_COLORS = {
    skin: ['#fff1e6', '#ffe4cf', '#f7dfc4', '#f2d3ae', '#f5c9a0', '#f0b592', '#e8b47a', '#e6a56f', '#d9a273', '#c98f66', '#b9784f', '#a8673f', '#96593a', '#7d4a2f', '#6b3d26', '#4e2c1c', '#3a2117', '#2a1811'],
    hair: ['#1d222d', '#2b1c14', '#5a3a22', '#7a4a22', '#ff7aa2', '#3a3f4c', '#6b4423', '#ff3b5c', '#00e5ff', '#c9a2ff', '#ffe066', '#6bff5e', '#f4f7fb', '#ff8a3d'],
    eye: ['#1b202b', '#0bb3a8', '#2f8bff', '#2ee68a', '#ffd34d', '#c77dff', '#ff3b5c', '#00e5ff'],
    cloth: ['#e6283f', '#2f8bff', '#ffd34d', '#2ee68a', '#ff7aa2', '#7b5cff', '#ff8a3d', '#00e5ff', '#f4f7fb', '#1b202b', '#6bff5c', '#ff2bd6', '#8a5a2b', '#3b4453'],
    accent: ['#ffd34d', '#00e5ff', '#ff3b5c', '#7df6ff', '#ff7aa2', '#6bff5c', '#ff8a3d', '#c9a2ff', '#ffffff', '#ff2bd6']
  };
  function avRandOf(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function avComboBadgeHtml() {
    try {
      var c = RA.Avatar3D && RA.Avatar3D.combo ? RA.Avatar3D.combo() : null;
      if (!c) return '';
      var lg = (RA.I18n && RA.I18n.getLang) ? RA.I18n.getLang() : 'ko';
      var partsT = lg === 'ko' ? c.partsText : c.parts.toExponential(2).replace('e+', '×10^');
      if (lg === 'en') {
        return '<div class="av-combo" id="avComboBadge"><b>🎨 Possible avatars: ' + c.totalText + '!</b>' +
          '<span>parts ' + partsT + ' × free HEX colours ×' + c.colorSlots + ' (16,777,216 each) × body ' + c.bodySteps + '³</span>' +
          '<em>Earth only has 8 billion people — no two avatars need ever look alike</em></div>';
      }
      if (lg === 'ja') {
        return '<div class="av-combo" id="avComboBadge"><b>🎨 組み合わせ可能: ' + c.totalText + ' 通り!</b>' +
          '<span>パーツ ' + partsT + ' × 自由HEXカラー' + c.colorSlots + '種(各16,777,216色) × 体型 ' + c.bodySteps + '段階³</span>' +
          '<em>地球の人口80億の数兆倍 — 同じ姿は二つとありません</em></div>';
      }
      if (lg === 'zh') {
        return '<div class="av-combo" id="avComboBadge"><b>🎨 可组合数: ' + c.totalText + ' 种!</b>' +
          '<span>部件 ' + partsT + ' × 自由HEX颜色' + c.colorSlots + '处(各16,777,216色) × 体型 ' + c.bodySteps + '级³</span>' +
          '<em>远超地球80亿人口万亿倍 — 不会有相同的模样</em></div>';
      }
      return '<div class="av-combo" id="avComboBadge"><b>🎨 조합 가능: ' + c.totalText + ' 가지!</b>' +
        '<span>파츠 ' + c.partsText + ' × 자유 HEX 컬러 ' + c.colorSlots + '곳(각 ' + c.hexPerSlot.toLocaleString('en-US') + '색) × 체형 ' + c.bodySteps + '단계³</span>' +
        '<em>지구 인구 80억의 수조 배 — 같은 모습은 단 하나도 없어요</em></div>';
    } catch (e) { return '<div class="av-combo" id="avComboBadge">🎨 조합 가능: 계산 중…</div>'; }
  }

  /* ---- 🎲 random combination: every owned/free part rolls at once + random HEX colours + body ---- */
  function avRandomize() {
    var A = RA.AVATAR, s = G.save, i;
    var adm = Core.canCheat();
    var kinds = ['head', 'face', 'outfit', 'back', 'aura', 'skin', 'hair', 'eye', 'mouth', 'pattern', 'shoe'];
    kinds.forEach(function (k) {
      var list = A[k + 's'] || [];
      var pool = list.filter(function (it) { return adm || s['av_own_' + k + '_' + it.id] || RA.AVATAR_FREE(it); });
      if (!pool.length) pool = [list[0]];
      Core.saveSet('av_' + k, pool[Math.floor(Math.random() * pool.length)].id);
    });
    var picks = {
      skin: Math.random() < 0.4 ? '' : avRandOf(AV_RAND_COLORS.skin),
      hair: avRandOf(AV_RAND_COLORS.hair), eye: avRandOf(AV_RAND_COLORS.eye),
      head: Math.random() < 0.35 ? '' : avRandOf(AV_RAND_COLORS.accent), glass: Math.random() < 0.35 ? '' : avRandOf(AV_RAND_COLORS.accent),
      shirt: avRandOf(AV_RAND_COLORS.cloth), sleeve: avRandOf(AV_RAND_COLORS.cloth), pants: avRandOf(AV_RAND_COLORS.cloth),
      shoe: Math.random() < 0.3 ? '' : avRandOf(AV_RAND_COLORS.cloth), back: Math.random() < 0.4 ? '' : avRandOf(AV_RAND_COLORS.accent),
      aura: Math.random() < 0.4 ? '' : avRandOf(AV_RAND_COLORS.cloth)
    };
    AV_COLOR_KEYS.forEach(function (k) { Core.saveSet('avc_' + k, picks[k] || ''); });
    AV_BODY_KEYS.forEach(function (k) { Core.saveSet('avb_' + k, Math.round(Math.random() * 10) / 10); });
    try { avPrev.yaw = Math.random() * 6.28; avPrev.lastDrag = Date.now(); avPrev.auto = true; } catch (e) {}
  }
  Core.avatarRandomize = function () {
    avRandomize(); avatarChanged();
    try { RA.Sfx && RA.Sfx.play && RA.Sfx.play('equip'); } catch (e) {}
    try { toast('🎲 랜덤 조합! 완전 새로운 아바타 탄생'); } catch (e2) {}
    if (G.tab === 'armory' && G.armoryTab === 'avatar') renderAvatarShop();
  };

  /* ---- preset slots (3) saved in localStorage via ra_avpre_{1..3} ---- */
  function avSlotSnapshot() {
    var s = G.save, ids = {}, cols = {}, body = {};
    ['head', 'face', 'outfit', 'back', 'aura', 'skin', 'hair', 'eye', 'mouth', 'pattern', 'shoe'].forEach(function (k) { ids[k] = s['av_' + k]; });
    AV_COLOR_KEYS.forEach(function (k) { cols[k] = s['avc_' + k] || ''; });
    AV_BODY_KEYS.forEach(function (k) { body[k] = s['avb_' + k]; });
    return JSON.stringify({ v: 15, ids: ids, cols: cols, body: body });
  }
  function avSavePreset(i) {
    var snap = avSlotSnapshot();
    Core.saveSet('avpre_' + i, snap);
    try { RA.Sfx && RA.Sfx.play && RA.Sfx.play('buy'); } catch (e) {}
    try { toast('💾 코디 ' + i + ' 저장 완료!'); } catch (e2) {}
    if (G.tab === 'armory' && G.armoryTab === 'avatar') renderAvatarShop();
  }
  function avLoadPreset(i) {
    var raw = G.save['avpre_' + i];
    if (!raw) { try { toast('코디 ' + i + '은 아직 비어 있어요'); } catch (e0) {} return; }
    var p = null;
    try { p = JSON.parse(raw); } catch (e) {}
    if (!p || !p.ids) { try { toast('코디 ' + i + '을 읽을 수 없어요'); } catch (e1) {} return; }
    var A = RA.AVATAR;
    ['head', 'face', 'outfit', 'back', 'aura', 'skin', 'hair', 'eye', 'mouth', 'pattern', 'shoe'].forEach(function (k) {
      var id = p.ids[k];
      if (id && A[k + 's_BY_ID'] && A[k + 's_BY_ID'][id]) Core.saveSet('av_' + k, id);
    });
    AV_COLOR_KEYS.forEach(function (k) { Core.saveSet('avc_' + k, (p.cols && /^#[0-9a-fA-F]{6}$/.test(p.cols[k] || '')) ? p.cols[k] : ''); });
    AV_BODY_KEYS.forEach(function (k) { Core.saveSet('avb_' + k, (p.body && p.body[k] != null) ? Math.max(0, Math.min(1, +p.body[k])) : 0.5); });
    try { avPrev.yaw += 1.9; avPrev.lastDrag = Date.now(); } catch (e2) {}
    avatarChanged();
    try { RA.Sfx && RA.Sfx.play && RA.Sfx.play('equip'); } catch (e3) {}
    try { toast('📂 코디 ' + i + ' 불러오기 완료!'); } catch (e4) {}
    if (G.tab === 'armory' && G.armoryTab === 'avatar') renderAvatarShop();
  }

  function avResetAll() {
    var s = G.save, A = RA.AVATAR;
    var first = { head: 'none', face: 'classic', outfit: 'classic', back: 'none', aura: 'none', hair: 'short', eye: 'auto', mouth: 'auto', pattern: 'none', shoe: 'auto', skin: 'auto' };
    Object.keys(first).forEach(function (k) { Core.saveSet('av_' + k, first[k]); });
    AV_COLOR_KEYS.forEach(function (k) { Core.saveSet('avc_' + k, ''); });
    AV_BODY_KEYS.forEach(function (k) { Core.saveSet('avb_' + k, 0.5); });
    avatarChanged();
    try { toast('↺ 아바타를 기본값으로 되돌렸어요'); } catch (e) {}
    if (G.tab === 'armory' && G.armoryTab === 'avatar') renderAvatarShop();
  }

  /* ---- equip / unlock one studio part (same 🔑/💠 economy as v7) ---- */
  function avPickItem(kind, it) {
    var s = G.save;
    var prev = s['av_' + kind];
    if (prev === it.id) return;
    var owned = !!s['av_own_' + kind + '_' + it.id] || RA.AVATAR_FREE(it);
    function equip() {
      Core.saveSet('av_' + kind, it.id); try { RA.Sfx.play('equip'); } catch (e0) {} toast(it.name + ' 장착 완료'); avatarChanged(); renderAvatarShop();
    }
    if (owned) { equip(); return; }
    var kp = it.keyPrice || 0;
    if (Core.canCheat()) {
      Core.saveSet('av_own_' + kind + '_' + it.id, 1); Core.saveSet('av_' + kind, it.id);
      Core.questEvent('purchase', 1); avatarChanged();
      try { RA.Sfx.play('buy'); } catch (e1) {}
      toast(it.name + ' 해금 · 장착 완료! (관리자 ∞ 해금)'); renderAvatarShop(); return;
    }
    if (kp > 0) {
      if (s.keys >= kp) {
        Core.addKeys(-kp);
        Core.saveSet('av_own_' + kind + '_' + it.id, 1); Core.saveSet('av_' + kind, it.id);
        Core.questEvent('purchase', 1); avatarChanged();
        try { RA.Sfx.play('buy'); } catch (e2) {}
        toast(it.name + ' 해금 · 장착 완료! · 🔑 ' + kp + ' 사용'); renderAvatarShop();
      } else {
        try { RA.Sfx.play('deny'); } catch (e3) {}
        toast('열쇠가 부족합니다 · 🔑 ' + (kp - s.keys) + '개 더 필요');
      }
      return;
    }
    var itPrice = Core.priceOf(it.price);
    if (s.coins >= itPrice) {
      s.coins -= itPrice; Core.saveSet('coins', s.coins);
      Core.saveSet('av_own_' + kind + '_' + it.id, 1); Core.saveSet('av_' + kind, it.id);
      Core.questEvent('purchase', 1); avatarChanged();
      try { RA.Sfx.play('buy'); } catch (e4) {}
      toast(it.name + ' 해금 · 장착 완료!'); renderAvatarShop();
    } else {
      try { RA.Sfx.play('deny'); } catch (e5) {}
      toast('리바가 부족합니다 · ' + (itPrice - s.coins) + ' 리바 더 필요');
    }
  }

  /* ============================================================
     v17.0 — LAZY AVATAR THUMBNAILS (86 offscreen 2D renders → visible-only + cache)
     The legacy slot cards (head/face/outfit/back/aura) each used to repaint a 232×208 canvas synchronously on
     every studio open, equip and colour change. Now: each card is painted only when it scrolls into view
     (IntersectionObserver) and each distinct (slot, item, colours, body) result is cached as an offscreen
     canvas, so re-opening / re-equipping is a plain blit. Visual output is identical.
     ============================================================ */
  var _avThumbCache = Object.create(null), _avThumbObs = null;
  var _avThumbStats = { built: 0, cached: 0, painted: 0, pending: 0, resets: 0 };
  Core._avThumbStats = function () { return { built: _avThumbStats.built, cached: _avThumbStats.cached, painted: _avThumbStats.painted, pending: _avThumbStats.pending, cache: Object.keys(_avThumbCache).length }; };
  function avThumbSig(kind, id) {
    var s = G.save, sig = kind + ':' + id + ':';
    for (var i = 0; i < AV_COLOR_KEYS.length; i++) sig += (s['avc_' + AV_COLOR_KEYS[i]] || '') + ',';
    for (var j = 0; j < AV_BODY_KEYS.length; j++) sig += (s['avb_' + AV_BODY_KEYS[j]] != null ? s['avb_' + AV_BODY_KEYS[j]] : 0.5) + ',';
    return sig;
  }
  function avThumbPaint(canvas, job) {
    if (!canvas || !canvas.isConnected) return;
    var sig = avThumbSig(job.kind, job.item.id);
    var cached = _avThumbCache[sig];
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    if (cached) {
      try { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(cached, 0, 0, canvas.width, canvas.height); } catch (e0) {}
      _avThumbStats.cached++; _avThumbStats.painted++;
      return;
    }
    var thAv = job.base; thAv[job.kind] = job.item;
    try { drawAvatarPreview(canvas, thAv.head.id, thAv.outfit.id, thAv.face.id, 0, { av: thAv }); } catch (eT) {}
    _avThumbStats.built++; _avThumbStats.painted++;
    try {
      var oc = document.createElement('canvas'); oc.width = canvas.width; oc.height = canvas.height;
      var octx = oc.getContext('2d'); if (octx) { octx.drawImage(canvas, 0, 0); _avThumbCache[sig] = oc; }
    } catch (e2) {}
  }
  function setupAvThumbs(jobs) {
    if (_avThumbObs) { try { _avThumbObs.disconnect(); } catch (e) {} _avThumbObs = null; }
    _avThumbStats.pending = jobs.length;
    if (!jobs.length) return;
    if (typeof IntersectionObserver === 'undefined') {
      jobs.forEach(function (j) { avThumbPaint(j.canvas, j); _avThumbStats.pending--; });
      return;
    }
    var map = new Map();
    _avThumbObs = new IntersectionObserver(function (ents) {
      var n = 0;
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var j = map.get(en.target); if (!j) return;
        map.delete(en.target); try { _avThumbObs.unobserve(en.target); } catch (e1) {}
        avThumbPaint(en.target, j); n++;
      });
      if (n) _avThumbStats.pending = Math.max(0, _avThumbStats.pending - n);
    }, { root: null, rootMargin: '140px 140px 140px 140px' });
    jobs.forEach(function (j) { map.set(j.canvas, j); _avThumbObs.observe(j.canvas); });
  }

  function renderAvatarShop() {
    var s = G.save;
    var thumbJobs = [];
    paintWallets();
    var curAv = avatarCfg();
    startAvatar3DPreview();
    var tag = $('avStageTag');
    if (tag) tag.textContent = 'MY AVATAR · ' + curAv.outfit.sub + (curAv.hair ? ' · ' + curAv.hair.sub : '');
    var wrap = $('avCats');
    var prevScroll = {};
    Array.prototype.forEach.call(wrap.children, function (sec) { var rr = sec.querySelector('.av-row'); if (rr && sec.dataset && sec.dataset.cat) prevScroll[sec.dataset.cat] = rr.scrollLeft; });
    wrap.innerHTML = '';

    /* ---- top bar: combination counter + 🎲 random + presets + reset ---- */
    var bar = document.createElement('div');
    bar.className = 'av-studio-bar';
    bar.innerHTML = avComboBadgeHtml() +
      '<div class="av-tools">' +
      '<button type="button" class="av-tool-btn rand" id="avRandom">🎲 랜덤 조합</button>' +
      '<button type="button" class="av-tool-btn" id="avReset">↺ 기본값</button>' +
      '</div>' +
      '<div class="av-presets">' +
      [1, 2, 3].map(function (i) {
        var has = !!(s['avpre_' + i]);
        return '<span class="av-pre' + (has ? ' on' : '') + '" data-pre="' + i + '"><b>코디 ' + i + '</b>' +
          '<button type="button" data-pre-save="' + i + '">저장</button>' +
          '<button type="button" data-pre-load="' + i + '"' + (has ? '' : ' disabled') + '>불러오기</button></span>';
      }).join('') +
      '</div>';
    wrap.appendChild(bar);
    bar.querySelector('#avRandom').addEventListener('click', function () { Core.avatarRandomize(); });
    bar.querySelector('#avReset').addEventListener('click', function () { avResetAll(); });
    Array.prototype.forEach.call(bar.querySelectorAll('[data-pre-save]'), function (b) { b.addEventListener('click', function () { avSavePreset(+b.getAttribute('data-pre-save')); }); });
    Array.prototype.forEach.call(bar.querySelectorAll('[data-pre-load]'), function (b) { b.addEventListener('click', function () { avLoadPreset(+b.getAttribute('data-pre-load')); }); });

    /* ---- 12 studio sections ---- */
    AV_STUDIO_CATS.forEach(function (c) {
      var sec = document.createElement('section'); sec.className = 'av-cat'; sec.dataset.cat = c.kind;
      var head = document.createElement('div'); head.className = 'av-cat-head';
      head.innerHTML = '<b>' + c.label + '</b><em>' + c.en + (c.note ? ' · ' + c.note : '') + '</em>';
      sec.appendChild(head);

      if (c.kind === 'body') {
        var bwrap = document.createElement('div'); bwrap.className = 'av-body';
        var bl = [['head', '머리 크기', 0.92, 1.08], ['sh', '어깨 너비', 0.93, 1.07], ['ht', '키', 0.94, 1.06]];
        bl.forEach(function (b) {
          var v = s['avb_' + b[0]] != null ? s['avb_' + b[0]] : 0.5;
          var row = document.createElement('label'); row.className = 'av-body-row';
          row.innerHTML = '<span>' + b[1] + '</span><input type="range" min="0" max="10" step="1" value="' + Math.round(v * 10) + '" data-avb="' + b[0] + '"><output data-avb-out="' + b[0] + '">' + Math.round((b[2] + (b[3] - b[2]) * v) * 100) + '%</output>';
          bwrap.appendChild(row);
        });
        sec.appendChild(bwrap);
        Array.prototype.forEach.call(sec.querySelectorAll('input[data-avb]'), function (inp) {
          inp.addEventListener('input', function () {
            var k = inp.getAttribute('data-avb'), val = (+inp.value) / 10;
            Core.saveSet('avb_' + k, val);
            var bb = bl.filter(function (x) { return x[0] === k; })[0];
            var out = sec.querySelector('[data-avb-out="' + k + '"]');
            if (out && bb) out.textContent = Math.round((bb[2] + (bb[3] - bb[2]) * val) * 100) + '%';
          });
          inp.addEventListener('change', function () { avatarChanged(); });
        });
        wrap.appendChild(sec); return;
      }

      /* colour pickers for this slot (free HEX) */
      if (c.cols && c.cols.length) {
        var cw = document.createElement('div'); cw.className = 'av-colors';
        c.cols.forEach(function (ck) {
          var curItem = curAv[ck === 'shirt' || ck === 'sleeve' || ck === 'pants' ? 'outfit' : (ck === 'glass' ? 'face' : (ck === 'eye' ? 'face' : ck))];
          var defHex = AV_COLOR_FALLBACK[ck] || '#ffffff';
          if (ck === 'shirt' && curAv.outfit) defHex = curAv.outfit.body || defHex;
          if (ck === 'sleeve' && curAv.outfit) defHex = curAv.outfit.sleeve || defHex;
          if (ck === 'pants' && curAv.outfit) defHex = curAv.outfit.pants || defHex;
          if (ck === 'hair' && curAv.hair) defHex = curAv.hair.color || defHex;
          if (ck === 'eye' && curAv.face) defHex = curAv.face.eyes || defHex;
          if (ck === 'head' && curAv.head && curAv.head.color) defHex = curAv.head.color;
          if (ck === 'glass' && curAv.face && curAv.face.color) defHex = curAv.face.color;
          if (ck === 'back' && curAv.back && curAv.back.color) defHex = curAv.back.color;
          if (ck === 'aura' && curAv.aura && curAv.aura.color) defHex = curAv.aura.color;
          if (ck === 'skin' && curAv.outfit && curAv.outfit.skin) defHex = curAv.outfit.skin;
          var ov = s['avc_' + ck] || '';
          var lab = document.createElement('label'); lab.className = 'av-color' + (ov ? ' on' : '');
          lab.innerHTML = '<span>' + AV_COLOR_LABELS[ck] + '</span><input type="color" value="' + (ov || defHex) + '" data-avc="' + ck + '">' +
            '<button type="button" class="av-cauto" data-avc-auto="' + ck + '"' + (ov ? '' : ' disabled') + '>자유 HEX</button>';
          cw.appendChild(lab);
          lab.querySelector('input').addEventListener('input', function () {
            Core.saveSet('avc_' + ck, this.value); lab.classList.add('on');
            var ab = lab.querySelector('.av-cauto'); if (ab) ab.disabled = false;
          });
          lab.querySelector('input').addEventListener('change', function () { avatarChanged(); });
          lab.querySelector('.av-cauto').addEventListener('click', function () {
            Core.saveSet('avc_' + ck, ''); avatarChanged(); renderAvatarShop();
          });
        });
        sec.appendChild(cw);
      }

      var list = RA.AVATAR[c.kind + 's'] || [], cur = s['av_' + c.kind];
      var thBase = AV_LEGACY_THUMB[c.kind] ? avatarCfg() : null;
      var row = document.createElement('div'); row.className = 'av-row';
      list.forEach(function (it) {
        var owned = !!s['av_own_' + c.kind + '_' + it.id] || RA.AVATAR_FREE(it);
        var equipped = cur === it.id;
        var card = document.createElement('div');
        var rar = RA.RARITIES[it.rarity] || RA.RARITIES.common;
        card.className = 'av-card rar-' + rar.id + (equipped ? ' equipped' : '');
        card.dataset.av = c.kind + ':' + it.id;
        card.dataset.rarity = rar.id;
        card.style.setProperty('--rc', rar.color);
        card.style.setProperty('--rglow', rar.glow);
        var btnCls = equipped ? 'equipped' : (owned ? 'owned' : 'locked');
        var admA = Core.canCheat();
        var kp = it.keyPrice || 0;
        var btnTxt = equipped ? '<svg class="ic"><use href="#i-check"></use></svg> 장착 중' : (owned ? '장착' : (kp > 0 ? '<svg class="ic"><use href="#i-key"></use></svg>' + (admA ? '∞' : kp) : '<svg class="ic"><use href="#i-pickles"></use></svg>' + Core.priceLabelHtml(it.price, admA)));
        var thumb;
        if (AV_LEGACY_THUMB[c.kind]) {
          thumb = '<div class="av-thumb"><canvas width="232" height="208"></canvas><span class="rar-badge">' + rar.name + '</span></div>';
        } else {
          var glyph = it.hex ? '<i class="av-swatch" style="background:' + it.hex + '"></i>' : '<i class="av-glyph">' + (it.ic || '✦') + '</i>';
          thumb = '<div class="av-thumb glyph"><span class="av-glyph-wrap">' + glyph + '</span><span class="rar-badge">' + rar.name + '</span></div>';
        }
        card.innerHTML = thumb + '<b>' + it.name + '</b><em>' + it.sub + ' · ' + rar.en + '</em><button class="skin-btn ' + btnCls + '">' + btnTxt + '</button>';
        if (AV_LEGACY_THUMB[c.kind]) {
          // v17.0 — deferred: painted by IntersectionObserver only when the card is on screen (and cached after)
          thumbJobs.push({ canvas: card.querySelector('canvas'), kind: c.kind, item: it, base: thBase });
        }
        card.querySelector('.skin-btn').addEventListener('click', function (ev) { ev.stopPropagation(); avPickItem(c.kind, it); });
        row.appendChild(card);
      });
      sec.appendChild(row);
      wrap.appendChild(sec);
      if (prevScroll[c.kind]) row.scrollLeft = prevScroll[c.kind];
    });
    setupAvThumbs(thumbJobs);
    drawShowcase();
  }

  function drawAvatarPreview(canvas, headId, outfitId, faceId, big, opts) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    opts = opts || {};
    var W = canvas.width, H = canvas.height;
    if (!opts.noClear) ctx.clearRect(0, 0, W, H);
    var fallbackAv = opts.av || avatarCfg();
    var headIt = (headId && RA.AVATAR.heads_BY_ID[headId]) || fallbackAv.head || RA.AVATAR.heads[0];
    var outIt = (outfitId && RA.AVATAR.outfits_BY_ID[outfitId]) || fallbackAv.outfit || RA.AVATAR.outfits[0];
    var faceIt = (faceId && RA.AVATAR.faces_BY_ID[faceId]) || fallbackAv.face || RA.AVATAR.faces[0];
    var backIt = fallbackAv.back || RA.AVATAR.backs[0];
    var auraIt = fallbackAv.aura || RA.AVATAR.auras[0];
    var s = opts.scale != null ? opts.scale : (big ? 236 : 96);
    var cx = opts.cx != null ? opts.cx : W / 2, feet = opts.feet != null ? opts.feet : (big ? H - 16 : H - 5);
    var skin = outIt.skin || '#f2c69d', hair = '#1d222d';
    function X(m) { return cx + m * s; }
    function Y(m) { return feet - m * s; }
    // ===== AURA GROUND RING =====
    if (auraIt && auraIt.id !== 'none') {
      var ac = auraIt.color || '#00e5ff', ag = auraIt.glow || ac;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var gr = ctx.createRadialGradient(cx, feet - 0.04 * s, 0.05 * s, cx, feet - 0.04 * s, 0.72 * s);
      gr.addColorStop(0, hexA(ac, 0.34)); gr.addColorStop(0.62, hexA(ac, 0.22)); gr.addColorStop(1, hexA(ac, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, feet - 0.04 * s, 0.72 * s, 0.20 * s, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = ac; ctx.lineWidth = Math.max(2, s * 0.018); ctx.shadowColor = ag; ctx.shadowBlur = big ? 18 : 8;
      ctx.beginPath(); ctx.ellipse(cx, feet - 0.04 * s, 0.58 * s, 0.15 * s, 0, 0, 6.3); ctx.stroke();
      ctx.restore();
    }
    // soft ground shadow ellipse
    var shR = 0.58 * s;
    var sg = ctx.createRadialGradient(cx, feet + 3, 0, cx, feet + 3, shR);
    sg.addColorStop(0, 'rgba(0,0,0,.46)'); sg.addColorStop(0.55, 'rgba(0,0,0,.24)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(cx, feet + 3); ctx.scale(1, 0.24); ctx.translate(-cx, -(feet + 3));
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, feet + 3, shR, 0, 6.3); ctx.fill();
    ctx.restore();
    function rrPath(px, py, pw, ph, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, r); else ctx.rect(px, py, pw, ph);
    }
    function block(x0, y0, w, h, color, opt) {
      opt = opt || {};
      var px = X(x0), py = Y(y0 + h), pw = w * s, ph = h * s;
      var r = Math.min(pw, ph) * (opt.r == null ? 0.14 : opt.r);
      if (opt.glow) { ctx.save(); ctx.shadowColor = opt.glow; ctx.shadowBlur = big ? 18 : 8; }
      ctx.fillStyle = color; rrPath(px, py, pw, ph, r); ctx.fill();
      if (opt.glow) ctx.restore();
      if (opt.plain) return;
      ctx.save(); rrPath(px, py, pw, ph, r); ctx.clip();
      var lg = ctx.createLinearGradient(0, py, 0, py + ph);
      lg.addColorStop(0, 'rgba(255,255,255,.18)'); lg.addColorStop(0.4, 'rgba(255,255,255,.02)'); lg.addColorStop(1, 'rgba(0,0,0,.20)');
      ctx.fillStyle = lg; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(px, py, pw, Math.max(1, ph * 0.07));
      ctx.restore();
    }
    function hexA(hex, a) {
      try {
        var h = String(hex || '#00e5ff').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        return 'rgba(' + (parseInt(h.slice(0, 2), 16) || 0) + ',' + (parseInt(h.slice(2, 4), 16) || 0) + ',' + (parseInt(h.slice(4, 6), 16) || 0) + ',' + a + ')';
      } catch (e) { return 'rgba(0,229,255,' + a + ')'; }
    }

    // ===== BACK GEAR (behind the body) =====
    if (backIt && backIt.id !== 'none') {
      var bc = backIt.color || '#3b4a63', bt = backIt.trim || '#00e5ff', bg = backIt.glow || bc;
      if (backIt.id === 'backpack') {
        block(-0.40, 0.86, 0.14, 0.54, shadeHex(bc, 0.82), { r: 0.26 });
        block(0.26, 0.86, 0.14, 0.54, shadeHex(bc, 0.82), { r: 0.26 });
        block(-0.10, 1.37, 0.20, 0.10, shadeHex(bc, 0.7), { r: 0.35 });
        block(-0.40, 1.16, 0.14, 0.05, bt, { plain: true, r: 0.4 });
        block(0.26, 1.16, 0.14, 0.05, bt, { plain: true, r: 0.4 });
      } else if (backIt.id === 'cape') {
        ctx.save();
        ctx.fillStyle = bc; ctx.beginPath();
        ctx.moveTo(X(-0.33), Y(1.40)); ctx.lineTo(X(0.33), Y(1.40)); ctx.lineTo(X(0.47), Y(0.26)); ctx.lineTo(X(-0.47), Y(0.26)); ctx.closePath(); ctx.fill();
        ctx.fillStyle = bt; ctx.fillRect(X(-0.47), Y(0.32), 0.94 * s, 0.07 * s);
        ctx.restore();
      } else if (backIt.id === 'wings') {
        ctx.save();
        ctx.shadowColor = bg; ctx.shadowBlur = big ? 18 : 8;
        [-1, 1].forEach(function (sg2) {
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(X(sg2 * 0.26), Y(1.38)); ctx.lineTo(X(sg2 * 0.86), Y(1.62)); ctx.lineTo(X(sg2 * 0.98), Y(1.30)); ctx.lineTo(X(sg2 * 0.72), Y(1.02)); ctx.lineTo(X(sg2 * 0.34), Y(0.96)); ctx.closePath(); ctx.fill();
          ctx.fillStyle = bc;
          ctx.beginPath();
          ctx.moveTo(X(sg2 * 0.30), Y(1.32)); ctx.lineTo(X(sg2 * 0.74), Y(1.46)); ctx.lineTo(X(sg2 * 0.80), Y(1.22)); ctx.lineTo(X(sg2 * 0.52), Y(1.06)); ctx.closePath(); ctx.fill();
        });
        ctx.restore();
      } else if (backIt.id === 'jetpack') {
        [-1, 1].forEach(function (sg3) {
          block(sg3 > 0 ? 0.30 : -0.46, 0.84, 0.16, 0.54, bc, { r: 0.3 });
          block(sg3 > 0 ? 0.30 : -0.46, 1.30, 0.16, 0.07, bt, { r: 0.3 });
          ctx.save(); ctx.shadowColor = bg; ctx.shadowBlur = big ? 14 : 6; ctx.fillStyle = bg;
          ctx.beginPath(); ctx.moveTo(X(sg3 > 0 ? 0.31 : -0.45), Y(0.84)); ctx.lineTo(X(sg3 > 0 ? 0.45 : -0.31), Y(0.84)); ctx.lineTo(X(sg3 > 0 ? 0.38 : -0.38), Y(0.62)); ctx.closePath(); ctx.fill();
          ctx.restore();
        });
      } else if (backIt.id === 'katana') {
        ctx.save();
        ctx.translate(X(0), Y(1.12)); ctx.rotate(-0.5);
        ctx.fillStyle = bc; rrPath(-0.035 * s, -0.52 * s, 0.07 * s, 1.04 * s, 0.03 * s); ctx.fill();
        ctx.fillStyle = bt; rrPath(-0.055 * s, -0.62 * s, 0.11 * s, 0.12 * s, 0.02 * s); ctx.fill();
        ctx.fillStyle = bg; rrPath(-0.03 * s, -0.76 * s, 0.06 * s, 0.16 * s, 0.02 * s); ctx.fill();
        ctx.restore();
      } else if (backIt.id === 'shield') {
        ctx.save();
        ctx.fillStyle = bc; ctx.beginPath(); ctx.arc(X(0), Y(1.08), 0.42 * s, 0, 6.3); ctx.fill();
        ctx.fillStyle = bt; ctx.beginPath(); ctx.arc(X(0), Y(1.08), 0.27 * s, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(X(0), Y(1.08), 0.10 * s, 0, 6.3); ctx.fill();
        ctx.restore();
      }
    }

    // ===== LEGS (thick blocky rectangular legs) =====
    block(-0.29, 0.04, 0.26, 0.68, outIt.pants);
    block(0.03, 0.04, 0.26, 0.68, outIt.pants);
    block(-0.29, 0.585, 0.26, 0.035, shadeHex(outIt.pants, 1.14), { plain: true, r: 0.05 });
    block(0.03, 0.585, 0.26, 0.035, shadeHex(outIt.pants, 1.14), { plain: true, r: 0.05 });
    block(-0.30, 0.0, 0.28, 0.16, outIt.shoe);
    block(0.02, 0.0, 0.28, 0.16, outIt.shoe);
    block(-0.30, 0.13, 0.28, 0.035, shadeHex(outIt.shoe, 1.25), { plain: true, r: 0.3 });
    block(0.02, 0.13, 0.28, 0.035, shadeHex(outIt.shoe, 1.25), { plain: true, r: 0.3 });

    // ===== TORSO (chunky flat 2:2:1 block: 0.56 w × 0.68 h) =====
    block(-0.28, 0.72, 0.56, 0.68, outIt.body);
    block(-0.29, 1.36, 0.58, 0.075, outIt.trim);
    block(-0.024, 0.78, 0.048, 0.56, outIt.trim);
    block(-0.10, 1.17, 0.20, 0.115, outIt.trim);
    block(-0.06, 1.195, 0.12, 0.065, '#ffd34d', { plain: true, r: 0.25 });
    block(-0.285, 0.725, 0.57, 0.055, outIt.dark);
    block(-0.285, 1.06, 0.012, 0.55, shadeHex(outIt.body, 0.84), { plain: true, r: 0.1 });
    block(0.273, 1.06, 0.012, 0.55, shadeHex(outIt.body, 0.84), { plain: true, r: 0.1 });

    // ===== ARMS (thick blocky rectangular arms, shoulder caps + cuffs) =====
    block(-0.50, 0.73, 0.21, 0.67, outIt.sleeve);
    block(-0.505, 0.74, 0.22, 0.075, outIt.trim);
    block(-0.495, 0.58, 0.20, 0.17, skin);
    block(0.29, 0.73, 0.21, 0.67, outIt.sleeve);
    block(0.285, 0.74, 0.22, 0.075, outIt.trim);
    block(0.295, 0.58, 0.20, 0.17, skin);
    block(-0.505, 1.36, 0.22, 0.07, outIt.trim);
    block(0.285, 1.36, 0.22, 0.07, outIt.trim);

    // ===== HEAD (smooth beveled-drum / cylinder with classic friendly face) =====
    var hy0 = 1.42, hh = 0.50;
    block(-0.26, hy0, 0.52, hh, shadeHex(skin, 0.86), { r: 0.5 });           // back rim (bevel shade)
    block(-0.255, hy0 + 0.015, 0.51, hh - 0.03, skin, { r: 0.46 });          // drum face
    block(-0.20, hy0 + hh - 0.035, 0.40, 0.035, shadeHex(skin, 1.16), { plain: true, r: 0.5 });  // top bevel light
    block(-0.20, hy0 + 0.005, 0.40, 0.03, shadeHex(skin, 0.8), { plain: true, r: 0.5 });         // bottom bevel shade
    if (headIt.id === 'none') {
      // subtle side hair blocks (keeps the iconic bald drum head readable)
      block(-0.255, 1.82, 0.05, 0.13, hair, { r: 0.4 });
      block(0.205, 1.82, 0.05, 0.13, hair, { r: 0.4 });
      block(-0.17, 1.875, 0.34, 0.055, hair, { r: 0.5 });
    }
    // ===== FACE =====
    var fid = faceIt.id || 'classic';
    var coverEyes = (fid === 'shades' || fid === 'visor' || fid === 'cyber' || fid === 'star' || headIt.id === 'goggles');
    function eye(ex, ey, rx, ry, c, glow) {
      ctx.save();
      if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = big ? 14 : 7; }
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(X(ex), Y(ey), rx * s, ry * s, 0, 0, 6.3); ctx.fill();
      ctx.restore();
    }
    function glint(ex, ey) {
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.ellipse(X(ex - 0.018), Y(ey + 0.024), 0.014 * s, 0.017 * s, 0, 0, 6.3); ctx.fill();
    }
    function smile(bw, curve) {
      ctx.save(); ctx.strokeStyle = faceIt.eyes || '#1b202b'; ctx.lineWidth = Math.max(2, s * 0.024); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(X(0), Y(1.63), bw * s, curve ? 0.12 * Math.PI : 0.18 * Math.PI, curve ? 0.88 * Math.PI : 0.82 * Math.PI); ctx.stroke();
      ctx.restore();
    }
    if (!coverEyes) {
      if (fid === 'neon') { eye(-0.115, 1.74, 0.042, 0.058, faceIt.eyes, faceIt.glow); eye(0.115, 1.74, 0.042, 0.058, faceIt.eyes, faceIt.glow); glint(-0.115, 1.74); glint(0.115, 1.74); smile(0.085, false); }
      else if (fid === 'mask') { eye(-0.115, 1.74, 0.040, 0.052, faceIt.eyes, null); eye(0.115, 1.74, 0.040, 0.052, faceIt.eyes, null); }
      else if (fid === 'smile') { eye(-0.115, 1.74, 0.042, 0.056, faceIt.eyes, null); eye(0.115, 1.74, 0.042, 0.056, faceIt.eyes, null); glint(-0.115, 1.74); glint(0.115, 1.74); smile(0.115, true); }
      else if (fid === 'serious') {
        eye(-0.115, 1.735, 0.040, 0.040, faceIt.eyes, null); eye(0.115, 1.735, 0.040, 0.040, faceIt.eyes, null);
        ctx.save(); ctx.strokeStyle = faceIt.eyes; ctx.lineWidth = Math.max(2, s * 0.022); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(X(-0.17), Y(1.815)); ctx.lineTo(X(-0.065), Y(1.78)); ctx.moveTo(X(0.17), Y(1.815)); ctx.lineTo(X(0.065), Y(1.78)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(-0.07), Y(1.60)); ctx.lineTo(X(0.07), Y(1.60)); ctx.stroke(); ctx.restore();
      } else {
        // classic: bright crisp round black eyes + friendly smile
        eye(-0.115, 1.74, 0.043, 0.057, faceIt.eyes, null); eye(0.115, 1.74, 0.043, 0.057, faceIt.eyes, null);
        glint(-0.115, 1.74); glint(0.115, 1.74); smile(0.10, false);
      }
    }
    if (fid === 'shades') {
      block(-0.205, 1.685, 0.41, 0.115, faceIt.eyes, { r: 0.32 });
      block(-0.185, 1.75, 0.13, 0.022, 'rgba(255,255,255,.34)', { plain: true, r: 0.4 });
      block(-0.245, 1.72, 0.03, 0.03, '#2a3140', { plain: true, r: 0.3 });
      block(0.215, 1.72, 0.03, 0.03, '#2a3140', { plain: true, r: 0.3 });
    } else if (fid === 'visor') {
      block(-0.215, 1.67, 0.43, 0.13, '#0b1d25', { r: 0.32 });
      block(-0.185, 1.705, 0.37, 0.06, faceIt.eyes, { glow: faceIt.glow, plain: true, r: 0.45 });
      block(-0.15, 1.73, 0.30, 0.012, 'rgba(255,255,255,.65)', { plain: true, r: 0.5 });
      block(-0.255, 1.70, 0.03, 0.035, '#0b1d25', { plain: true, r: 0.3 });
      block(0.225, 1.70, 0.03, 0.035, '#0b1d25', { plain: true, r: 0.3 });
    } else if (fid === 'cyber') {
      block(-0.23, 1.66, 0.46, 0.16, faceIt.frame || '#1e2530', { r: 0.28 });
      [-0.105, 0.105].forEach(function (gx) {
        block(gx - 0.075, 1.685, 0.15, 0.10, '#0b1d25', { r: 0.34 });
        block(gx - 0.055, 1.71, 0.11, 0.055, faceIt.eyes, { glow: faceIt.glow, plain: true, r: 0.45 });
        block(gx - 0.04, 1.735, 0.035, 0.016, '#ffffff', { plain: true, r: 0.5 });
      });
      block(-0.02, 1.71, 0.04, 0.04, faceIt.frame || '#1e2530', { plain: true, r: 0.3 });
      block(0.20, 1.70, 0.035, 0.13, faceIt.eyes, { glow: faceIt.glow, plain: true, r: 0.4 });
    } else if (fid === 'star') {
      [-0.115, 0.115].forEach(function (gx) {
        ctx.save(); ctx.shadowColor = faceIt.glow; ctx.shadowBlur = big ? 12 : 6; ctx.fillStyle = faceIt.eyes;
        ctx.beginPath();
        for (var i = 0; i < 10; i++) {
          var ang = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 ? 0.032 : 0.072) * s;
          var px2 = X(gx) + Math.cos(ang) * rad, py2 = Y(1.74) + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      });
      block(-0.04, 1.728, 0.08, 0.024, faceIt.eyes, { plain: true, r: 0.4 });
    } else if (fid === 'mask') {
      block(-0.21, 1.44, 0.42, 0.22, faceIt.color || '#2b3444', { r: 0.2 });
      block(-0.15, 1.525, 0.30, 0.035, faceIt.glow || '#00e5ff', { glow: faceIt.glow, plain: true, r: 0.5 });
      block(-0.16, 1.47, 0.10, 0.065, faceIt.glow || '#00e5ff', { glow: faceIt.glow, plain: true, r: 0.4 });
      block(0.06, 1.47, 0.10, 0.065, faceIt.glow || '#00e5ff', { glow: faceIt.glow, plain: true, r: 0.4 });
      block(-0.245, 1.50, 0.035, 0.05, faceIt.color || '#2b3444', { plain: true, r: 0.3 });
      block(0.21, 1.50, 0.035, 0.05, faceIt.color || '#2b3444', { plain: true, r: 0.3 });
    }
    // ===== HEAD GEAR =====
    var hid = headIt.id;
    if (hid === 'cap') {
      block(-0.265, 1.83, 0.53, 0.16, headIt.color, { r: 0.46 });
      block(-0.30, 1.80, 0.56, 0.055, shadeHex(headIt.color, 0.72), { r: 0.4 });
      block(-0.02, 1.965, 0.06, 0.04, shadeHex(headIt.color, 1.2), { plain: true, r: 0.5 });
    } else if (hid === 'beanie') {
      block(-0.265, 1.79, 0.53, 0.23, headIt.color, { r: 0.4 });
      block(-0.27, 1.785, 0.54, 0.08, shadeHex(headIt.color, 0.74), { r: 0.35 });
      ctx.fillStyle = shadeHex(headIt.color, 1.22); ctx.beginPath(); ctx.arc(X(0), Y(2.045), 0.052 * s, 0, 6.3); ctx.fill();
    } else if (hid === 'headset') {
      ctx.save();
      ctx.strokeStyle = headIt.color; ctx.lineWidth = Math.max(3, s * 0.04); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(X(0), Y(1.70), 0.265 * s, Math.PI, 2 * Math.PI); ctx.stroke();
      ctx.restore();
      block(-0.32, 1.615, 0.085, 0.17, headIt.color, { r: 0.32 });
      block(0.235, 1.615, 0.085, 0.17, headIt.color, { r: 0.32 });
      block(-0.31, 1.67, 0.04, 0.06, headIt.glow, { glow: headIt.glow, plain: true, r: 0.4 });
      block(0.27, 1.67, 0.04, 0.06, headIt.glow, { glow: headIt.glow, plain: true, r: 0.4 });
    } else if (hid === 'goggles') {
      block(-0.265, 1.865, 0.53, 0.055, '#222833', { r: 0.4 });
      [-0.105, 0.105].forEach(function (gx) {
        ctx.save(); ctx.shadowColor = headIt.glass; ctx.shadowBlur = big ? 10 : 4;
        ctx.fillStyle = 'rgba(255, 211, 90, .5)'; ctx.beginPath(); ctx.arc(X(gx), Y(1.76), 0.088 * s, 0, 6.3); ctx.fill(); ctx.restore();
        ctx.strokeStyle = headIt.color; ctx.lineWidth = Math.max(2, s * 0.024); ctx.beginPath(); ctx.arc(X(gx), Y(1.76), 0.088 * s, 0, 6.3); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(X(gx - 0.028), Y(1.79), 0.022 * s, 0, 6.3); ctx.fill();
      });
      block(-0.018, 1.752, 0.036, 0.018, headIt.color, { plain: true, r: 0.4 });
    } else if (hid === 'crown') {
      ctx.fillStyle = headIt.color;
      ctx.beginPath();
      ctx.moveTo(X(-0.21), Y(1.90)); ctx.lineTo(X(-0.22), Y(2.05)); ctx.lineTo(X(-0.13), Y(1.98)); ctx.lineTo(X(-0.06), Y(2.09));
      ctx.lineTo(X(0), Y(1.99)); ctx.lineTo(X(0.06), Y(2.09)); ctx.lineTo(X(0.13), Y(1.98)); ctx.lineTo(X(0.22), Y(2.05)); ctx.lineTo(X(0.21), Y(1.90));
      ctx.closePath(); ctx.fill();
      block(-0.215, 1.885, 0.43, 0.06, shadeHex(headIt.color, 0.8), { r: 0.35 });
      [-0.11, 0, 0.11].forEach(function (gx) { ctx.fillStyle = gx === 0 ? headIt.gem : '#fff6c8'; ctx.beginPath(); ctx.arc(X(gx), Y(1.915), 0.022 * s, 0, 6.3); ctx.fill(); });
    } else if (hid === 'helmet') {
      block(-0.29, 1.85, 0.58, 0.16, headIt.color, { r: 0.44 });
      block(-0.30, 1.80, 0.60, 0.07, shadeHex(headIt.color, 0.74), { r: 0.35 });
      block(-0.28, 1.72, 0.07, 0.16, headIt.color, { r: 0.3 });
      block(0.21, 1.72, 0.07, 0.16, headIt.color, { r: 0.3 });
      block(-0.15, 1.835, 0.30, 0.035, headIt.glow, { glow: headIt.glow, plain: true, r: 0.5 });
      block(-0.05, 2.01, 0.10, 0.055, headIt.glow, { glow: headIt.glow, plain: true, r: 0.4 });
    } else if (hid === 'headband') {
      block(-0.265, 1.80, 0.53, 0.085, headIt.color, { r: 0.25 });
      block(-0.14, 1.818, 0.28, 0.05, shadeHex(headIt.color, 1.35), { plain: true, r: 0.4 });
      ctx.save(); ctx.fillStyle = headIt.color;
      ctx.beginPath(); ctx.moveTo(X(0.22), Y(1.83)); ctx.lineTo(X(0.42), Y(1.78)); ctx.lineTo(X(0.36), Y(1.70)); ctx.lineTo(X(0.24), Y(1.78)); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(X(0.20), Y(1.83)); ctx.lineTo(X(0.44), Y(1.71)); ctx.lineTo(X(0.43), Y(1.61)); ctx.lineTo(X(0.20), Y(1.78)); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (hid === 'bunny') {
      [-1, 1].forEach(function (sg4) {
        block(sg4 > 0 ? 0.055 : -0.20, 1.90, 0.145, 0.42, headIt.color, { r: 0.5 });
        block(sg4 > 0 ? 0.095 : -0.16, 1.94, 0.065, 0.32, headIt.inner, { r: 0.5 });
      });
    } else if (hid === 'cat') {
      [-1, 1].forEach(function (sg5) {
        ctx.fillStyle = headIt.color; ctx.beginPath();
        ctx.moveTo(X(sg5 * 0.10), Y(1.90)); ctx.lineTo(X(sg5 * 0.30), Y(1.93)); ctx.lineTo(X(sg5 * 0.24), Y(2.13)); ctx.closePath(); ctx.fill();
        ctx.fillStyle = headIt.inner; ctx.beginPath();
        ctx.moveTo(X(sg5 * 0.15), Y(1.94)); ctx.lineTo(X(sg5 * 0.26), Y(1.955)); ctx.lineTo(X(sg5 * 0.22), Y(2.07)); ctx.closePath(); ctx.fill();
      });
    } else if (hid === 'halo') {
      ctx.save(); ctx.strokeStyle = headIt.color; ctx.lineWidth = Math.max(3, s * 0.035); ctx.shadowColor = headIt.glow; ctx.shadowBlur = big ? 16 : 8;
      ctx.beginPath(); ctx.ellipse(X(0), Y(2.12), 0.24 * s, 0.075 * s, 0, 0, 6.3); ctx.stroke(); ctx.restore();
    } else if (hid === 'horns') {
      [-1, 1].forEach(function (sg6) {
        ctx.fillStyle = headIt.color; ctx.beginPath();
        ctx.moveTo(X(sg6 * 0.13), Y(1.91)); ctx.lineTo(X(sg6 * 0.35), Y(1.99)); ctx.lineTo(X(sg6 * 0.27), Y(2.17)); ctx.closePath(); ctx.fill();
        ctx.fillStyle = headIt.glow; ctx.beginPath(); ctx.arc(X(sg6 * 0.27), Y(2.15), 0.035 * s, 0, 6.3); ctx.fill();
      });
    }
    if (opts.weapon) drawHeldWeapon(ctx, X, Y, s, opts.weapon, opts.skinId);
    // ===== v13.1 AURA TORSO HOOPS (2D thumbnails) — the aura rings the body, not just the floor =====
    if (auraIt && auraIt.id !== 'none') {
      var trc = auraIt.color || '#00e5ff', trg = auraIt.glow || trc;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = trg;
      ctx.shadowBlur = big ? 16 : 8;
      ctx.strokeStyle = trc; ctx.lineWidth = Math.max(2, s * 0.028);
      ctx.beginPath(); ctx.ellipse(X(0), Y(1.04), 0.66 * s, 0.15 * s, 0, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = trg; ctx.lineWidth = Math.max(1.5, s * 0.016);
      ctx.beginPath(); ctx.ellipse(X(0), Y(1.30), 0.58 * s, 0.12 * s, 0, 0, 6.3); ctx.stroke();
      ctx.restore();
    }
  }

  /* ---- v3: blocky held weapon + bright sunlit stadium showcase backdrop ---- */
  function drawHeldWeapon(ctx, X, Y, s, wid, skinId) {
    var w = RA.WEAPONS[wid] || RA.WEAPONS.ar;
    var sk = RA.SKIN_BY_ID[skinId || (G && G.save['skin_' + wid])] || RA.SKIN_BY_ID.classic || RA.SKINS[0];
    var isMelee = !!w.melee;
    var isHeavy = (wid === 'rpg' || wid === 'plasma_rpg' || wid === 'minigun' || wid === 'lmg' || wid === 'flamethrower');
    var isPistol = (wid === 'pistol' || wid === 'deagle' || wid === 'revolver' || wid === 'silenced' || wid === 'rail_pistol' || wid === 'dual' || w.grenade);
    var isSniper = (w.scope || wid === 'crossbow' || wid === 'bow');
    var L = isMelee ? 1.18 : (isSniper ? 1.16 : (isHeavy ? 1.02 : (isPistol ? 0.62 : 0.94)));
    var hH = isHeavy ? 0.135 : (isPistol ? 0.10 : 0.105);
    ctx.save();
    ctx.translate(X(0.40), Y(0.72));
    ctx.rotate(-0.36);
    function rr(x, y, ww, hh, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, ww, hh, r); else ctx.rect(x, y, ww, hh);
    }
    function part(px, py, pw, ph, col, r, glow) {
      if (glow) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = s * 0.06; }
      ctx.fillStyle = col; rr(px * s, py * s, pw * s, ph * s, (r == null ? 0.14 : r) * Math.min(pw * s, ph * s)); ctx.fill();
      if (glow) ctx.restore();
    }
    // slight dark outline for chunky arcade read
    ctx.lineJoin = 'round';
    if (isMelee) {
      part(-0.06, -0.05, 0.26, 0.075, sk.dark, 0.3);      // grip
      part(0.02, -0.115, 0.10, 0.20, sk.accent, 0.25);     // guard
      part(0.11, -0.115, L, 0.085, sk.glow, 0.3, sk.glow); // blade
      part(0.13, -0.08, L * 0.94, 0.026, '#ffffff', 0.4);  // edge shine
      part(0.10, -0.04, 0.12, 0.035, sk.accent, 0.4);
    } else {
      part(-0.12, -hH, 0.30, hH * 1.9, sk.body, 0.22);      // stock/receiver
      part(0.16, -hH * 0.82, L * 0.52, hH * 1.22, sk.body, 0.18);
      part(0.16 + L * 0.52, -hH * 0.55, L * 0.30, hH * 0.66, sk.dark, 0.2); // barrel
      part(0.16 + L * 0.80, -hH * 0.72, L * 0.10, hH * 1.06, sk.accent, 0.3); // muzzle
      part(0.20, -hH * 1.18, L * 0.30, hH * 0.42, sk.dark, 0.3); // top rail
      part(0.20, -hH * 1.02, L * 0.26, hH * 0.18, sk.glow, 0.4, sk.glow); // glow core
      part(0.30, hH * 0.55, hH * 0.8, hH * 1.3, sk.dark, 0.2); // magazine
      part(-0.14, hH * 0.2, 0.20, hH * 1.4, sk.dark, 0.25); // grip
      if (isSniper) part(0.28, -hH * 2.1, L * 0.36, hH * 0.75, sk.dark, 0.4); // scope
      if (isHeavy) part(0.30, -hH * 1.55, L * 0.34, hH * 0.6, sk.accent, 0.3);
      part(0.34, hH * 0.7, 0.17, hH * 1.25, '#f2c69d', 0.35); // gripping hand
    }
    ctx.restore();
  }

  function drawShowcaseBackdrop(ctx, W, H) {
    // bright sunlit stadium
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2f8ff5'); sky.addColorStop(0.5, '#8fd8ff'); sky.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // sun + halo
    var sx = W * 0.8, sy = H * 0.24;
    var sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, H * 0.52);
    sg.addColorStop(0, 'rgba(255,250,214,.98)'); sg.addColorStop(0.28, 'rgba(255,243,175,.75)'); sg.addColorStop(1, 'rgba(255,246,190,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, H * 0.52, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(sx, sy, H * 0.14, 0, 6.3); ctx.fill();
    // drift clouds
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    [[0.1, 0.18, 0.075], [0.17, 0.13, 0.055], [0.31, 0.24, 0.06], [0.36, 0.21, 0.045], [0.55, 0.16, 0.065], [0.62, 0.2, 0.045], [0.9, 0.34, 0.055]].forEach(function (c) {
      ctx.beginPath(); ctx.ellipse(W * c[0], H * c[1], H * c[2] * 1.7, H * c[2], 0, 0, 6.3); ctx.fill();
    });
    // stadium stands left & right with team colors
    function stand(x0, x1, dir) {
      var baseY = H * 0.55;
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x0, baseY, x1 - x0, H * 0.2);
      ctx.fillStyle = '#ff4655'; ctx.fillRect(x0, baseY + H * 0.03, x1 - x0, H * 0.03);
      ctx.fillStyle = '#2f8bff'; ctx.fillRect(x0, baseY + H * 0.1, x1 - x0, H * 0.03);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, baseY + H * 0.16, x1 - x0, H * 0.04);
      // crowd dots
      for (var i = 0; i < 14; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#1b2b45' : (i % 3 === 1 ? '#ffffff' : '#ff9f43');
        var px = x0 + (x1 - x0) * (i + 0.5) / 14, py = baseY + H * (0.005 + (i % 2) * 0.012);
        ctx.beginPath(); ctx.arc(px, py, H * 0.012, 0, 6.3); ctx.fill();
      }
    }
    stand(0, W * 0.17, 1); stand(W * 0.83, W, -1);
    // pitch / stud floor
    var fl = ctx.createLinearGradient(0, H * 0.52, 0, H);
    fl.addColorStop(0, '#f6fbff'); fl.addColorStop(1, '#cfe4f6');
    ctx.fillStyle = fl;
    ctx.beginPath(); ctx.moveTo(W * 0.12, H * 0.52); ctx.lineTo(W * 0.88, H * 0.52); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // perspective field lines + center emblem
    ctx.strokeStyle = 'rgba(47,139,255,.28)'; ctx.lineWidth = Math.max(2, H * 0.012);
    ctx.beginPath(); ctx.moveTo(W * 0.32, H * 0.52); ctx.lineTo(W * 0.08, H); ctx.moveTo(W * 0.68, H * 0.52); ctx.lineTo(W * 0.92, H); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(W * 0.34, H * 0.86, W * 0.22, H * 0.11, 0, 0, 6.3); ctx.stroke();
    // bright studs
    ctx.fillStyle = 'rgba(47,139,255,.18)';
    for (var gy = 0; gy < 3; gy++) for (var gx = 0; gx < 14; gx++) {
      var tx = W * (0.06 + gx * 0.068) + (gy % 2) * W * 0.034, ty = H * (0.62 + gy * 0.13);
      ctx.beginPath(); ctx.arc(tx, ty, H * 0.016, 0, 6.3); ctx.fill();
    }
    // big soft center emblem behind the operator
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#1b2b45'; ctx.lineWidth = H * 0.03;
    ctx.beginPath(); ctx.arc(W * 0.34, H * 0.55, H * 0.28, 0, 6.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.34, H * 0.55, H * 0.17, 0, 6.3); ctx.stroke();
    ctx.restore();
    // highlight spotlight under the avatar
    var sp = ctx.createRadialGradient(W * 0.34, H * 0.9, 4, W * 0.34, H * 0.9, W * 0.22);
    sp.addColorStop(0, 'rgba(255,255,255,.55)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sp; ctx.beginPath(); ctx.ellipse(W * 0.34, H * 0.9, W * 0.22, H * 0.12, 0, 0, 6.3); ctx.fill();
  }

  function drawShowcase() {
    var cv = $('showcaseCanvas'); if (!cv || !G || !G.save) return;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var W = cv.width, H = cv.height;
    drawShowcaseBackdrop(ctx, W, H);
    var head = Core.avatar('head'), outfit = Core.avatar('outfit'), face = Core.avatar('face');
    var avCfg = avatarCfg();
    var wid = (G.save.loadout && G.save.loadout.primary && RA.WEAPONS[G.save.loadout.primary]) ? G.save.loadout.primary : (G.save.last_weapon && RA.WEAPONS[G.save.last_weapon] ? G.save.last_weapon : 'ar');
    if (!Core.isWeaponUnlocked(wid)) wid = 'ar';
    var w = RA.WEAPONS[wid];
    var sk = RA.SKIN_BY_ID[G.save['skin_' + wid]] || RA.SKINS[0];
    drawAvatarPreview(cv, head.id, outfit.id, face.id, true, { noClear: true, cx: W * 0.34, feet: H - 22, scale: 110, weapon: wid, skinId: sk.id, av: avCfg });
    var chip = $('showcaseChip'), info = $('showcaseInfo');
    if (chip) chip.textContent = 'MY OPERATOR · ' + outfit.name;
    if (info) {
      var admRk = Core.isAdmin();
      var rk = admRk ? maxRank() : RA.rankFor(G.save.rp).rank;
      var rar = RA.RARITIES[sk.rarity] || RA.RARITIES.common;
      info.innerHTML = '<div class="si-row"><span class="si-k">장착 무기</span><b>' + w.name + '</b></div>' +
        '<div class="si-row"><span class="si-k">스킨</span><b style="color:' + sk.accent + '">' + sk.name + ' <em style="color:' + rar.color + '">' + rar.name + '</em></b></div>' +
        '<div class="si-row"><span class="si-k">아바타</span><b>' + head.name + ' · ' + face.name + '</b></div>' +
        '<div class="si-row"><span class="si-k">랭크</span><b style="color:' + (admRk ? '#c9293b' : rk.color) + '">' + rk.name + ' · ' + (admRk ? '만렙' : G.save.rp + ' RP') + '</b></div>';
    }
  }

  /* ============================================================
     v3: SCOREBOARD OVERLAY (hold Tab / tap board button)
     ============================================================ */
  function boardTier(ent) {
    if (ent.isPlayer) {
      if (Core.isAdmin()) { var top = maxRank(); return { name: top.name, color: top.color, en: top.sub, maxed: true }; }
      var rk = RA.rankFor(G.save.rp); return { name: rk.rank.name, color: rk.rank.color, en: rk.rank.sub };
    }
    var sc = (ent.kills || 0) * 100 + (ent.damage || 0) * 0.5 + (ent.headshots || 0) * 40;
    var tiers = [
      { min: 500, name: '그랜드마스터', color: '#ff5c74' }, { min: 350, name: '마스터', color: '#c77dff' },
      { min: 240, name: '다이아', color: '#6fb8ff' }, { min: 160, name: '골드', color: '#ffc93c' }, { min: 80, name: '실버', color: '#b8c4d4' }
    ];
    for (var i = 0; i < tiers.length; i++) if (sc >= tiers[i].min) return tiers[i];
    return { name: '브론즈', color: '#cd8b52' };
  }
  function renderScoreboard() {
    var el = $('scoreboard'); if (!el || !G || !G.match || !G.ents) return;
    var h = '<div class="sb-head"><b>SCOREBOARD</b><span>' + (G.match.training ? 'TRAINING' : 'ROUND ' + G.match.round + ' · ALPHA ' + G.match.score[0] + ' : ' + G.match.score[1] + ' OMEGA') + '</span></div>';
    h += '<div class="sb-cols"><span>선수</span><span>랭크</span><span>K</span><span>D</span><span>DMG</span></div><div class="sb-body">';
    var list = G.ents.slice().sort(function (a, b) { return (a.team - b.team) || ((b.kills || 0) - (a.kills || 0)) || ((b.damage || 0) - (a.damage || 0)); });
    list.forEach(function (e) {
      var t = boardTier(e);
      h += '<div class="sb-row ' + (e.isPlayer ? 'me ' : '') + (e.team === 0 ? 't0' : 't1') + '">' +
        '<span class="sb-name">' + e.name + '</span>' +
        '<span class="sb-rank" style="--tier:' + t.color + '"><b>' + t.name + '</b>' + (t.maxed ? '<i class="sb-max">MAX</i>' : '') + '</span>' +
        '<span>' + (e.kills || 0) + '</span><span>' + (e.deaths || 0) + '</span><span>' + Math.round(e.damage || 0) + '</span></div>';
    });
    h += '</div>';
    if (G.match.training) h += '<div class="sb-foot">훈련장 · 점수 ' + Math.round(G.train ? G.train.score : 0) + ' PTS</div>';
    else h += '<div class="sb-foot">Tab 길게 누르거나 버튼으로 열고 닫습니다</div>';
    el.innerHTML = h;
  }
  Core.renderScoreboard = renderScoreboard;
  Core.toggleScoreboard = function (force) {
    if (!G || G.screen !== 'game' || !G.match) return;
    var el = $('scoreboard'); if (!el) return;
    var open = force != null ? !!force : !G.boardOpen;
    G.boardOpen = open; G.boardPinned = open;
    el.classList.toggle('hidden', !open);
    var btn = $('btnBoard'); if (btn) btn.classList.toggle('active', open);
    if (open) renderScoreboard();
  };
  Core.scoreboardHold = function (down) {
    if (!G || G.screen !== 'game' || !G.match) return;
    var el = $('scoreboard'); if (!el) return;
    if (down) {
      G.boardHeld = true; G.boardOpen = true;
      el.classList.remove('hidden'); var btn = $('btnBoard'); if (btn) btn.classList.add('active');
      renderScoreboard();
    } else if (G.boardHeld) {
      G.boardHeld = false;
      if (!G.boardPinned) { G.boardOpen = false; el.classList.add('hidden'); var b2 = $('btnBoard'); if (b2) b2.classList.remove('active'); }
    }
  };
  function hideScoreboard() {
    G.boardOpen = false; G.boardPinned = false; G.boardHeld = false;
    var el = $('scoreboard'); if (el) el.classList.add('hidden');
    var btn = $('btnBoard'); if (btn) btn.classList.remove('active');
  }

  /* ============================================================
     v3: SKIN & KEY CRATE UNBOXING
     ============================================================ */
  function crateSkinPool(rarity, patternOnly) {
    return RA.SKINS.filter(function (s) { return s.rarity === rarity && s.id !== 'classic' && (!patternOnly || (s.pat | 0) > 0); });
  }
  /* ============================================================
     v26.0 — 📊 내 상자 기록: personal crate history stored in ra_crate_history
     { total, rare, epic, legendary, dupKeys, recent[20] = { t, kind, rar, name, skinId, dup, refund } }
     v27.0 — + pity (legendary drought counter, display-only) · skins { skinId: 획득 횟수 }
     v28.0 — + days { 'YYYY-MM-DD': draws } (7-day mini bar chart) · legGaps [draws between legendaries]
     ============================================================ */
  var CRATE_HIST_MAX = 20;
  var crateTrendRange = 7; /* v29.0 — 7일 / 30일 토글 (ra_crate_trend_range) */
  /* v34.0 — 📊 crate heatmap colour theme (blue / gold / heat, ra_heat_theme, default blue) + tapped-cell detail
     v35.0 — + custom colour theme (ra_heat_theme 'custom' + accent colour ra_heat_accent) chosen with <input type=color> */
  var HEAT_THEMES = ['blue', 'gold', 'heat', 'custom'];
  Core.HEAT_THEMES = HEAT_THEMES;
  function heatThemeNorm(t) { return (t === 'gold' || t === 'heat' || t === 'custom') ? t : 'blue'; }
  Core.heatThemeNorm = heatThemeNorm;
  Core.heatTheme = function () { var t = ''; try { t = Core.storageGet('ra_heat_theme') || ''; } catch (e) { t = ''; } return heatThemeNorm(t); };
  Core.heatSetTheme = function (t) { var v = heatThemeNorm(t); try { Core.storageSet('ra_heat_theme', v); } catch (e) {} return v; };
  Core.heatAccent = function () { var c = ''; try { c = Core.storageGet('ra_heat_accent') || ''; } catch (e) { c = ''; } return /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : '#2f6bd8'; };
  Core.heatSetAccent = function (c) { if (!/^#[0-9a-fA-F]{6}$/.test(String(c || ''))) return Core.heatAccent(); var v = String(c).toLowerCase(); try { Core.storageSet('ra_heat_accent', v); } catch (e) {} return v; };
  function heatHexRgb(hex) {
    var h = String(hex || '').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) h = '2f6bd8';
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function heatCustomRgb(ratio) {
    /* custom accent: low intensity = pale tint of the accent → high = the accent itself */
    var ac = heatHexRgb(Core.heatAccent()), mixW = 0.6 * (1 - ratio), out = [0, 0, 0];
    for (var i = 0; i < 3; i++) out[i] = Math.round(ac[i] + (255 - ac[i]) * mixW);
    return out;
  }
  function heatCellBg(theme, ratio) {
    var a = 0.16 + 0.84 * ratio;
    if (theme === 'gold') {
      /* low = pale amber → high = deep gold (#f2a900) */
      return 'rgba(' + Math.round(255 - 13 * ratio) + ',' + Math.round(205 - 36 * ratio) + ',' + Math.round(70 * (1 - ratio)) + ',' + a.toFixed(2) + ')';
    }
    if (theme === 'heat') {
      /* low = yellow-orange → high = hot red */
      return 'rgba(255,' + Math.round(206 - 162 * ratio) + ',' + Math.round(64 - 40 * ratio) + ',' + a.toFixed(2) + ')';
    }
    if (theme === 'custom') {
      var cr = heatCustomRgb(ratio);
      return 'rgba(' + cr[0] + ',' + cr[1] + ',' + cr[2] + ',' + a.toFixed(2) + ')';
    }
    return 'rgba(47,107,216,' + a.toFixed(2) + ')';
  }
  Core.heatCellBg = heatCellBg;
  function heatBestGradient() {
    var ac = heatHexRgb(Core.heatAccent()), pale = [0, 0, 0];
    for (var i = 0; i < 3; i++) pale[i] = Math.round(ac[i] + (255 - ac[i]) * 0.62);
    return 'linear-gradient(135deg, rgb(' + pale.join(',') + '), rgb(' + ac.join(',') + '))';
  }
  Core.heatBestGradient = heatBestGradient;
  function heatBestVars() {
    /* v35.0 — CSS custom properties for the custom-theme best cell (pale tint → accent) + accent itself */
    var ac = heatHexRgb(Core.heatAccent()), pale = [0, 0, 0], hx = function (c) { return '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1); };
    for (var i = 0; i < 3; i++) pale[i] = Math.round(ac[i] + (255 - ac[i]) * 0.62);
    return { a: hx(pale), b: hx(ac), accent: hx(ac) };
  }
  Core.heatBestVars = heatBestVars;
  Core.heatDetail = function (hd, hb) {
    hd = parseInt(hd, 10); hb = parseInt(hb, 10);
    if (!(hd >= 0 && hd < 7 && hb >= 0 && hb < 6)) return null;
    var h = crateHistoryLoad();
    var arr = h.dowHour || [], sum = 0, i;
    for (i = 0; i < 42; i++) sum += arr[i] || 0;
    var n = arr[hd * 6 + hb] || 0;
    var DOWF = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
    var HB = ['0~3시', '4~7시', '8~11시', '12~15시', '16~19시', '20~23시'];
    var head = DOWF[hd] + ' ' + HB[hb] + ' · ' + n + '회';
    if (!n) return { d: hd, h: hb, n: 0, sum: sum, avg: sum / 42, ratio: 0, pct: -100, mode: 'none', text: head + ' · 기록 없음' };
    var avg = sum / 42, ratio = avg > 0 ? (n / avg) : 0;
    if (ratio >= 1.5) {
      var rr = (Math.round(ratio * 10) / 10).toFixed(1);
      return { d: hd, h: hb, n: n, sum: sum, avg: avg, ratio: Math.round(ratio * 100) / 100, pct: Math.round((ratio - 1) * 100), mode: 'mult', text: head + ' · 전체 시간대 평균 대비 ×' + rr + '배' };
    }
    var pct = avg > 0 ? Math.round((ratio - 1) * 100) : 0;
    return { d: hd, h: hb, n: n, sum: sum, avg: avg, ratio: Math.round(ratio * 100) / 100, pct: pct, mode: 'pct', text: head + ' · 전체 시간대 평균 대비 ' + (pct >= 0 ? '+' : '') + pct + '%' };
  };
  function crateDayKey(t) {
    try {
      var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    } catch (e) { return ''; }
  }
  function crateHistoryLoad() {
    var h = null;
    try { h = JSON.parse(Core.storageGet('ra_crate_history') || 'null'); } catch (e) { h = null; }
    if (!h || typeof h !== 'object') h = {};
    h.total = Math.max(0, parseInt(h.total, 10) || 0);
    ['rare', 'epic', 'legendary'].forEach(function (r) { h[r] = Math.max(0, parseInt(h[r], 10) || 0); });
    h.dupKeys = Math.max(0, parseInt(h.dupKeys, 10) || 0);
    h.recent = Array.isArray(h.recent) ? h.recent.slice(0, CRATE_HIST_MAX) : [];
    /* v27.0 — legendary drought counter (display only — drop rates never change) + per-skin acquisition counts */
    h.pity = Math.max(0, parseInt(h.pity, 10) || 0);
    var skm = {};
    if (h.skins && typeof h.skins === 'object' && !Array.isArray(h.skins)) {
      Object.keys(h.skins).forEach(function (sid) {
        var cnt = parseInt(h.skins[sid], 10);
        if (cnt > 0 && RA.SKIN_BY_ID && Object.prototype.hasOwnProperty.call(RA.SKIN_BY_ID, sid)) skm[sid] = Math.min(9999, cnt);
      });
    }
    h.skins = skm;
    /* v28.0 — daily draw counts (YYYY-MM-DD, last 40 days) + legendary acquisition gaps (last 50) */
    var dd = {};
    if (h.days && typeof h.days === 'object' && !Array.isArray(h.days)) {
      Object.keys(h.days).forEach(function (dk) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) return;
        var dn = parseInt(h.days[dk], 10);
        if (dn > 0) dd[dk] = Math.min(99999, dn);
      });
    }
    var dkeys0 = Object.keys(dd).sort();
    if (dkeys0.length > 40) dkeys0.slice(0, dkeys0.length - 40).forEach(function (k) { delete dd[k]; });
    h.days = dd;
    var lg = [];
    if (Array.isArray(h.legGaps)) h.legGaps.forEach(function (g) { var n = parseInt(g, 10); if (n > 0) lg.push(Math.min(99999, n)); });
    h.legGaps = lg.slice(-50);
    /* v31.0 — monthly totals { 'YYYY-MM': draws } (last 24 months) for the 12-month trend tab */
    var mm = {};
    if (h.months && typeof h.months === 'object' && !Array.isArray(h.months)) {
      Object.keys(h.months).forEach(function (mk) {
        if (!/^\d{4}-\d{2}$/.test(mk)) return;
        var mn = parseInt(h.months[mk], 10);
        if (mn > 0) mm[mk] = Math.min(999999, mn);
      });
    }
    var mkeys0 = Object.keys(mm).sort();
    if (mkeys0.length > 24) mkeys0.slice(0, mkeys0.length - 24).forEach(function (k) { delete mm[k]; });
    h.months = mm;
    /* v32.0 — per-month rarity stack { 'YYYY-MM': { r, e, l } } (last 24 months); legacy months-only data stays valid (plain bars) */
    var mr = {};
    if (h.monthsRar && typeof h.monthsRar === 'object' && !Array.isArray(h.monthsRar)) {
      Object.keys(h.monthsRar).forEach(function (mk) {
        if (!/^\d{4}-\d{2}$/.test(mk)) return;
        var vr = h.monthsRar[mk]; if (!vr || typeof vr !== 'object' || Array.isArray(vr)) return;
        var rr = Math.max(0, parseInt(vr.r, 10) || 0), ee = Math.max(0, parseInt(vr.e, 10) || 0), ll = Math.max(0, parseInt(vr.l, 10) || 0);
        if (rr + ee + ll > 0) mr[mk] = { r: Math.min(999999, rr), e: Math.min(999999, ee), l: Math.min(999999, ll) };
      });
    }
    var mrk0 = Object.keys(mr).sort();
    if (mrk0.length > 24) mrk0.slice(0, mrk0.length - 24).forEach(function (k) { delete mr[k]; });
    h.monthsRar = mr;
    /* v33.0 — weekday × time-of-day heat buckets: 7×6 = 42 counts (Mon~Sun × 0~3 / 4~7 / 8~11 / 12~15 / 16~19 / 20~23h).
       Legacy history without dowHour → zeros (empty guide shown; new draws start accumulating automatically) */
    var dh = [];
    for (var dhi = 0; dhi < 42; dhi++) {
      var hv = (Array.isArray(h.dowHour) && h.dowHour[dhi] != null) ? parseInt(h.dowHour[dhi], 10) : 0;
      dh.push(hv > 0 ? Math.min(999999, hv) : 0);
    }
    h.dowHour = dh;
    return h;
  }
  Core.crateHistory = crateHistoryLoad;
  Core.crateDayKey = crateDayKey;
  function crateHistoryReset() {
    try { Core.storageRemove('ra_crate_history'); } catch (e) {}
    G.crateHist = null;
    return crateHistoryLoad();
  }
  Core.crateHistoryReset = crateHistoryReset;
  function crateHistoryRecord(kind, reward) {
    try {
      var h = crateHistoryLoad();
      var rar = (reward && reward.rarity) || 'common';
      var nowT = Date.now();
      h.total++;
      if (rar === 'rare' || rar === 'epic' || rar === 'legendary') h[rar]++;
      if (reward.dup) h.dupKeys += (reward.refund || 1);
      /* v27.0 — legendary pity counter (display only) + per-skin acquisition ranking */
      /* v28.0 — legendary gap = draws since the previous legendary including this one (capped at 50) */
      if (rar === 'legendary') {
        h.legGaps.push(Math.min(99999, (h.pity || 0) + 1));
        if (h.legGaps.length > 50) h.legGaps.shift();
        h.pity = 0;
      } else h.pity = (h.pity || 0) + 1;
      /* v28.0 — daily draw count for the 7-day trend chart */
      var dk2 = crateDayKey(nowT);
      if (dk2) {
        h.days[dk2] = Math.min(99999, (h.days[dk2] || 0) + 1);
        var mk2 = dk2.slice(0, 7);
        h.months[mk2] = Math.min(999999, (h.months[mk2] || 0) + 1);
        /* v32.0 — per-month rarity stack counts (rare / epic / legendary) */
        if (!h.monthsRar[mk2] || typeof h.monthsRar[mk2] !== 'object') h.monthsRar[mk2] = { r: 0, e: 0, l: 0 };
        var mrk = h.monthsRar[mk2];
        if (rar === 'rare') mrk.r = Math.min(999999, (mrk.r || 0) + 1);
        else if (rar === 'epic') mrk.e = Math.min(999999, (mrk.e || 0) + 1);
        else if (rar === 'legendary') mrk.l = Math.min(999999, (mrk.l || 0) + 1);
        /* v33.0 — weekday × time-of-day heat bucket (Mon~Sun × 6 bands of 4 hours) */
        var hdH = new Date(nowT);
        var hdDow = (hdH.getDay() + 6) % 7;
        var hdBand = Math.floor(hdH.getHours() / 4); if (hdBand < 0) hdBand = 0; if (hdBand > 5) hdBand = 5;
        var hdIdx = hdDow * 6 + hdBand;
        h.dowHour[hdIdx] = Math.min(999999, (h.dowHour[hdIdx] || 0) + 1);
      }
      if (reward.skin && reward.skin.id) h.skins[reward.skin.id] = Math.min(9999, (h.skins[reward.skin.id] || 0) + 1);
      h.recent.unshift({
        t: nowT, kind: kind || 'skin', rar: rar,
        name: reward.skin ? reward.skin.name : String(reward.name || '').replace(' 스킨', ''),
        skinId: reward.skin ? reward.skin.id : '', dup: !!reward.dup, refund: reward.dup ? (reward.refund || 1) : 0
      });
      if (h.recent.length > CRATE_HIST_MAX) h.recent.length = CRATE_HIST_MAX;
      Core.storageSet('ra_crate_history', JSON.stringify(h));
      G.crateHist = h;
      return h;
    } catch (e) { return null; }
  }
  function crateTimeStr(t) {
    try {
      var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }
  function renderCrateHistory() {
    var el = $('crateHistory'); if (!el) return;
    var h = crateHistoryLoad();
    var o = '<div class="ch-head"><div class="ch-title"><b>📊 내 상자 기록</b><em>총 ' + h.total + '회 뽑기 · 최근 ' + CRATE_HIST_MAX + '건</em></div>' +
      '<button type="button" class="skt-btn ch-reset" id="crateHistReset" title="내 상자 기록 지우기">🧹 기록 지우기</button></div>';
    o += '<div class="ch-stats">' +
      '<div class="ch-stat"><span>총 뽑기</span><b id="chTotal">' + h.total + '</b></div>' +
      '<div class="ch-stat rare" style="--rc:' + RA.RARITIES.rare.color + '"><span>희귀</span><b id="chRare">' + h.rare + '</b></div>' +
      '<div class="ch-stat epic" style="--rc:' + RA.RARITIES.epic.color + '"><span>영웅</span><b id="chEpic">' + h.epic + '</b></div>' +
      '<div class="ch-stat legendary" style="--rc:' + RA.RARITIES.legendary.color + '"><span>전설</span><b id="chLegend">' + h.legendary + '</b></div>' +
      '<div class="ch-stat keys"><span>중복 환급 🔑</span><b id="chDupKeys">' + h.dupKeys + '</b></div>' +
      '</div>';
    /* v27.0 — legendary drought counter (display only, rates untouched) */
    o += '<div class="ch-pity' + (h.pity >= 30 ? ' hot' : '') + '" id="chPityRow"><div class="ch-pity-l"><span>🔮 전설 미획득 연속 뽑기</span><em>전설이 나오면 0으로 초기화 · 확률은 변하지 않아요</em></div><b id="chPity">' + h.pity + '</b></div>';
    /* v28.0 — 최근 7일 일별 뽑기 미니 바 차트 (pure CSS, no library) · v29.0 — 7일 / 30일 추이 토글 · v31.0 — 12개월 월별 탭 추가 */
    var rngStored = parseInt(Core.storageGet('ra_crate_trend_range') || '0', 10);
    if (rngStored === 7 || rngStored === 30 || rngStored === 12) crateTrendRange = rngStored;
    var rng = (crateTrendRange === 30) ? 30 : (crateTrendRange === 12 ? 12 : 7);
    var today0 = new Date(); today0.setHours(0, 0, 0, 0);
    var DOW7 = ['일', '월', '화', '수', '목', '금', '토'];
    var dayList = [], dmax = 0, rangeSum = 0, di, legTotal12 = 0, rarMonths12 = 0;
    var trendTitle = rng === 12 ? '📅 최근 12개월 월별 뽑기' : (rng === 30 ? '📅 최근 30일 일별 뽑기' : '📅 최근 7일 일별 뽑기');
    var trendSum = '';
    if (rng === 12) {
      /* v31.0 — 12-month trend: existing h.days date keys aggregated per YYYY-MM, merged with stored h.months by max (no double count) */
      var dayAgg = {};
      Object.keys(h.days || {}).forEach(function (dk) {
        var mt = /^(\d{4}-\d{2})-\d{2}$/.exec(dk); if (!mt) return;
        dayAgg[mt[1]] = (dayAgg[mt[1]] || 0) + (h.days[dk] || 0);
      });
      for (di = 11; di >= 0; di--) {
        var dtM = new Date(today0.getFullYear(), today0.getMonth() - di, 1);
        var mkM = dtM.getFullYear() + '-' + ((dtM.getMonth() + 1) < 10 ? '0' : '') + (dtM.getMonth() + 1);
        var mnVal = Math.max(h.months[mkM] || 0, dayAgg[mkM] || 0);
        /* v32.0 — per-month rarity stack when monthsRar exists for this month (legacy months-only months keep the plain bar) */
        var mrK = h.monthsRar[mkM];
        var hasRar = !!(mrK && ((mrK.r || 0) + (mrK.e || 0) + (mrK.l || 0)) > 0);
        if (hasRar) { legTotal12 += (mrK.l || 0); rarMonths12++; }
        dayList.push({ key: mkM, n: mnVal, md: (dtM.getMonth() + 1) + '월', today: di === 0, lbl: true, rar: hasRar ? mrK : null });
        if (mnVal > dmax) dmax = mnVal;
        rangeSum += mnVal;
      }
      trendSum = '12개월 합계 ' + rangeSum + '회 · 이번 달 ' + dayList[dayList.length - 1].n + '회';
    } else {
      for (di = rng - 1; di >= 0; di--) {
        var dt7 = new Date(today0.getTime() - di * 86400000);
        var dk7 = crateDayKey(dt7.getTime());
        var dn7 = h.days[dk7] || 0;
        dayList.push({ key: dk7, n: dn7, dow: DOW7[dt7.getDay()], md: (dt7.getMonth() + 1) + '/' + dt7.getDate(), today: di === 0, lbl: (rng === 7 || di % 5 === 0 || di === 0) });
        if (dn7 > dmax) dmax = dn7;
        rangeSum += dn7;
      }
      trendSum = rng + '일 합계 ' + rangeSum + '회 · 오늘 ' + dayList[dayList.length - 1].n + '회';
    }
    var todayN = dayList[dayList.length - 1].n;
    o += '<div class="ch-trend' + (rng === 30 ? ' rng30' : (rng === 12 ? ' rng12' : '')) + '" id="chTrend" data-range="' + rng + '"><div class="ch-trend-head"><b id="chTrendTitle">' + trendTitle + '</b>' +
      '<span class="ch-range" id="chRange" role="group" aria-label="추이 기간">' +
      '<button type="button" class="ch-range-btn' + (rng === 7 ? ' on' : '') + '" data-range="7" aria-pressed="' + (rng === 7) + '">7일</button>' +
      '<button type="button" class="ch-range-btn' + (rng === 30 ? ' on' : '') + '" data-range="30" aria-pressed="' + (rng === 30) + '">30일</button>' +
      '<button type="button" class="ch-range-btn' + (rng === 12 ? ' on' : '') + '" data-range="12" aria-pressed="' + (rng === 12) + '">12개월</button></span>' +
      '<em id="chWeekSum">' + trendSum + '</em></div><div class="ch-bars" id="chBars">';
    dayList.forEach(function (d7) {
      var hp7 = dmax > 0 ? (d7.n > 0 ? Math.max(12, Math.round(d7.n / dmax * 100)) : 0) : 0;
      var rarAttrs = '';
      var stackHtml = '<i class="ch-bar-fill" style="height:' + hp7 + '%"></i>';
      var legBadge = '';
      if (rng === 12 && d7.rar) {
        var rr7 = d7.rar.r || 0, ee7 = d7.rar.e || 0, ll7 = d7.rar.l || 0;
        var tot7 = d7.n || (rr7 + ee7 + ll7);
        var rrP = tot7 > 0 ? rr7 / tot7 * 100 : 0, eeP = tot7 > 0 ? ee7 / tot7 * 100 : 0, llP = tot7 > 0 ? ll7 / tot7 * 100 : 0;
        var otherP = Math.max(0, 100 - rrP - eeP - llP);
        stackHtml = '<span class="ch-bar-stack" style="height:' + hp7 + '%">' +
          (otherP > 0.01 ? '<i class="ch-seg ch-seg-other" style="height:' + otherP.toFixed(2) + '%"></i>' : '') +
          (rr7 > 0 ? '<i class="ch-seg ch-seg-r" style="height:' + rrP.toFixed(2) + '%;min-height:2px"></i>' : '') +
          (ee7 > 0 ? '<i class="ch-seg ch-seg-e" style="height:' + eeP.toFixed(2) + '%;min-height:2px"></i>' : '') +
          (ll7 > 0 ? '<i class="ch-seg ch-seg-l" style="height:' + llP.toFixed(2) + '%;min-height:3px"></i>' : '') +
          '</span>';
        rarAttrs = ' data-rar-r="' + rr7 + '" data-rar-e="' + ee7 + '" data-rar-l="' + ll7 + '"';
        if (ll7 > 0) legBadge = '<i class="ch-bar-leg" data-leg="' + ll7 + '" title="전설 ' + ll7 + '회">✦' + ll7 + '</i>';
      }
      o += '<div class="ch-bar-col' + (d7.today ? ' today' : '') + (d7.n ? '' : ' zero') + '" data-day="' + d7.key + '"' + (rng === 12 ? ' data-month="' + d7.key + '"' : '') + ' data-n="' + d7.n + '"' + rarAttrs + '>' +
        '<span class="ch-bar-n">' + d7.n + legBadge + '</span>' +
        '<span class="ch-bar-track">' + stackHtml + '</span>' +
        ((rng === 30 || rng === 12) ? '' : '<span class="ch-bar-dow">' + d7.dow + '</span>') +
        (d7.lbl ? '<span class="ch-bar-md">' + d7.md + '</span>' : '<span class="ch-bar-md"></span>') + '</div>';
    });
    o += '</div>';
    if (rng === 12 && rarMonths12 > 0) {
      o += '<div class="ch-stack-legend" id="chStackLegend" data-leg-total="' + legTotal12 + '"><span class="ch-slg ch-slg-r"><i></i>희귀</span><span class="ch-slg ch-slg-e"><i></i>영웅</span><span class="ch-slg ch-slg-l"><i></i>전설</span><em>12개월 전설 ' + legTotal12 + '회</em></div>';
    }
    o += '</div>';
    /* v30.0 — 요일별 뽑기 분포(월~일 7칸): existing h.days date keys → dow[0..6] (100% backward compatible) */
    var DOW_KO = ['월', '화', '수', '목', '금', '토', '일'];
    var DOW_FULL = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
    var dowN = [0, 0, 0, 0, 0, 0, 0], dowSum = 0, dowBest = -1, dowBestN = 0;
    Object.keys(h.days || {}).forEach(function (dk) {
      var mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dk); if (!mt) return;
      var dd = new Date(parseInt(mt[1], 10), parseInt(mt[2], 10) - 1, parseInt(mt[3], 10));
      if (isNaN(dd.getTime())) return;
      var dw = (dd.getDay() + 6) % 7; /* 0=월 … 6=일 */
      var dv = h.days[dk] || 0;
      dowN[dw] += dv; dowSum += dv;
    });
    for (var dwi = 0; dwi < 7; dwi++) { if (dowN[dwi] > dowBestN) { dowBestN = dowN[dwi]; dowBest = dwi; } }
    var dowMax = Math.max(1, dowBestN);
    var dowEm = dowSum > 0 ? ('총 ' + dowSum + '회 · 최다 ' + DOW_FULL[dowBest] + ' ' + dowBestN + '회') : '아직 요일별 기록이 없습니다';
    o += '<div class="ch-dow" id="chDow" data-sum="' + dowSum + '" data-best="' + (dowBest < 0 ? '' : dowBest) + '"><div class="ch-dow-head"><b>📅 요일별 뽑기 분포 (월~일)</b><em id="chDowSum">' + dowEm + '</em></div><div class="ch-dow-bars">';
    for (var dwj = 0; dwj < 7; dwj++) {
      var dhp = dowN[dwj] > 0 ? Math.max(12, Math.round(dowN[dwj] / dowMax * 100)) : 0;
      o += '<div class="ch-dow-col' + (dowN[dwj] ? '' : ' zero') + (dwj === dowBest ? ' best' : '') + '" data-dow="' + dwj + '" data-n="' + dowN[dwj] + '">' +
        '<span class="ch-dow-n">' + dowN[dwj] + '</span>' +
        '<span class="ch-dow-track"><i style="height:' + dhp + '%"></i></span>' +
        '<span class="ch-dow-lbl">' + DOW_KO[dwj] + '</span></div>';
    }
    o += '</div></div>';
    /* v33.0 — 요일×시간대 뽑기 히트맵 (월~일 × 6개 4시간 구간) — pure CSS 7×6 grid + busiest-slot badge
       v34.0 — colour theme chips (블루/골드/히트, ra_heat_theme) + tap-a-cell detail badge (weekday·band·count·vs all-slot average) */
    var HB_LAB = ['0~3시', '4~7시', '8~11시', '12~15시', '16~19시', '20~23시'];
    var heatTh = Core.heatTheme();
    var hhArr = h.dowHour || [], hSum = 0, hBest = -1, hBestN = 0, hMax = 0, hi;
    for (hi = 0; hi < 42; hi++) {
      var hvn = hhArr[hi] || 0; hSum += hvn;
      if (hvn > hMax) hMax = hvn;
      if (hvn > hBestN) { hBestN = hvn; hBest = hi; }
    }
    var hBestDow = hBest >= 0 ? Math.floor(hBest / 6) : -1, hBestHb = hBest >= 0 ? (hBest % 6) : -1;
    var hEm = hSum > 0 ? ('가장 활발한 시간대 · ' + DOW_FULL[hBestDow] + ' ' + HB_LAB[hBestHb] + ' · ' + hBestN + '회') : '아직 시간대별 기록이 없습니다 · 새 뽑기부터 자동 기록됩니다';
    var HEAT_CHIPS = [['blue', '블루'], ['gold', '골드'], ['heat', '히트']];
    var heatAccHex = Core.heatAccent();
    var heatVars = heatBestVars();
    o += '<div class="ch-heat theme-' + heatTh + '" id="chHeat" data-theme="' + heatTh + '" data-heat-accent="' + heatAccHex + '" data-sum="' + hSum + '" data-best-dow="' + hBestDow + '" data-best-hb="' + hBestHb + '" data-best-n="' + hBestN + '"' + (heatTh === 'custom' ? ' style="--heat-accent:' + heatAccHex + ';--heat-best-a:' + heatVars.a + ';--heat-best-b:' + heatVars.b + '"' : '') + '><div class="ch-heat-head"><b>🗓 요일×시간대 뽑기 히트맵</b><em id="chHeatSum">' + hEm + '</em></div>' +
      '<div class="ch-heat-themes" id="chHeatThemes" role="group" aria-label="히트맵 색 테마">' +
      HEAT_CHIPS.map(function (d) { return '<button type="button" class="ch-heat-theme' + (heatTh === d[0] ? ' on' : '') + '" data-heat-theme="' + d[0] + '" aria-pressed="' + (heatTh === d[0]) + '">' + d[1] + '</button>'; }).join('') +
      /* v35.0 — custom heatmap colour picker: choosing a colour switches to the custom theme immediately (ra_heat_accent) */
      '<label class="ch-heat-accent-wrap' + (heatTh === 'custom' ? ' on' : '') + '" id="chHeatAccentWrap" title="커스텀 색" aria-label="커스텀 색"><input type="color" id="chHeatAccent" class="ch-heat-accent" value="' + heatAccHex + '" aria-label="커스텀 색"></label></div>';
    if (hSum === 0) {
      o += '<div class="ch-empty" id="chHeatEmpty">아직 시간대별 기록이 없습니다 · 새 뽑기부터 자동 기록됩니다</div>';
    } else {
      o += '<div class="ch-heat-grid" id="chHeatGrid" role="group" aria-label="요일×시간대 뽑기 히트맵"><span class="ch-heat-corner"></span>';
      for (var hb = 0; hb < 6; hb++) o += '<span class="ch-heat-h">' + HB_LAB[hb] + '</span>';
      for (var hd = 0; hd < 7; hd++) {
        o += '<span class="ch-heat-d' + (hd === hBestDow && hSum > 0 ? ' best' : '') + '">' + DOW_KO[hd] + '</span>';
        for (var hb2 = 0; hb2 < 6; hb2++) {
          var hIdx2 = hd * 6 + hb2, cntH = hhArr[hIdx2] || 0;
          var isBestH = hIdx2 === hBest && cntH > 0;
          var hSty = cntH > 0 ? (' style="background:' + heatCellBg(heatTh, cntH / Math.max(1, hMax)) + '"') : '';
          if (isBestH && heatTh === 'custom') hSty = ' style="background:' + heatBestGradient() + ';box-shadow:0 0 6px rgba(0,0,0,.32),inset 0 0 0 1px rgba(0,0,0,.22)"';
          o += '<button type="button" class="ch-heat-cell' + (cntH > 0 ? '' : ' zero') + (isBestH ? ' best' : '') + '" data-d="' + hd + '" data-h="' + hb2 + '" data-n="' + cntH + '"' + hSty + ' title="' + DOW_FULL[hd] + ' ' + HB_LAB[hb2] + ' · ' + cntH + '회" aria-label="' + DOW_FULL[hd] + ' ' + HB_LAB[hb2] + ' · ' + cntH + '회"></button>';
        }
      }
      o += '</div>';
    }
    o += '<div class="ch-heat-detail" id="chHeatDetail" role="status" data-d="" data-h="" data-n="" data-mode="">셀을 누르면 그 시간대 상세가 표시됩니다</div>';
    o += '</div>';
    /* v28.0 — 전설 획득 간격 통계 (legGaps: 평균/최소/최대, 없으면 안내) */
    var lg7 = h.legGaps || [];
    o += '<div class="ch-gap" id="chLegGap"><div class="ch-gap-head"><b>⏳ 전설 획득 간격</b><em>간격 = 전설이 나올 때까지 뽑은 횟수(그 전설 포함)</em></div>';
    if (!lg7.length) {
      o += '<div class="ch-empty" id="chGapEmpty">아직 전설 획득 기록이 없습니다</div>';
    } else {
      var gmin = lg7[0], gmax = lg7[0], gsum = 0;
      lg7.forEach(function (g7) { if (g7 < gmin) gmin = g7; if (g7 > gmax) gmax = g7; gsum += g7; });
      var gavg = Math.round(gsum / lg7.length * 10) / 10;
      o += '<div class="ch-gap-stats">' +
        '<div class="ch-gap-stat"><span>평균</span><b id="chGapAvg">' + gavg + '회</b></div>' +
        '<div class="ch-gap-stat"><span>최소</span><b id="chGapMin">' + gmin + '회</b></div>' +
        '<div class="ch-gap-stat"><span>최대</span><b id="chGapMax">' + gmax + '회</b></div>' +
        '<div class="ch-gap-stat"><span>기록</span><b id="chGapCount">' + lg7.length + '</b></div>' +
        '</div><div class="ch-gap-last" id="chGapLast"><span>마지막 간격</span> <b>' + lg7[lg7.length - 1] + '회</b></div>';
      /* v29.0 — 전설 간격 분포 미니 히스토그램: 1~10 / 11~20 / 21~30 / 31+ · v30.0 — 평균 간격 기준선(평균 N회) 마커 */
      var GH_BINS = [['1~10', 1, 10], ['11~20', 11, 20], ['21~30', 21, 30], ['31+', 31, 1e9]];
      var ghc = [0, 0, 0, 0];
      lg7.forEach(function (gv) { for (var gi = 0; gi < GH_BINS.length; gi++) { if (gv >= GH_BINS[gi][1] && gv <= GH_BINS[gi][2]) { ghc[gi]++; break; } } });
      var ghMax = Math.max(1, ghc[0], ghc[1], ghc[2], ghc[3]);
      var gAvgPct = Math.round(clamp(gavg / 35 * 100, 4, 96) * 10) / 10;
      o += '<div class="ch-hist" id="chLegHist"><div class="ch-hist-head"><b>📊 전설 간격 분포</b><em id="chHistSub">구간별 횟수 · 최근 ' + lg7.length + '회 기준</em></div><div class="ch-hist-wrap"><div class="ch-hist-bars">';
      GH_BINS.forEach(function (gb, bi) {
        var hh = ghc[bi] > 0 ? Math.max(14, Math.round(ghc[bi] / ghMax * 100)) : 0;
        o += '<div class="ch-hist-col' + (ghc[bi] ? '' : ' zero') + '" data-bin="' + gb[0] + '" data-n="' + ghc[bi] + '">' +
          '<span class="ch-hist-n">' + ghc[bi] + '</span><span class="ch-hist-track"><i style="height:' + hh + '%"></i></span><span class="ch-hist-lbl">' + gb[0] + '</span></div>';
      });
      o += '</div><div class="ch-hist-avg" id="chHistAvg" data-avg="' + gavg + '" style="left:' + gAvgPct + '%" role="img" aria-label="평균 ' + gavg + '회"><span class="ch-hist-avg-badge"><i>평균</i> <b>' + gavg + '회</b></span></div></div></div>';
    }
    o += '</div>';
    /* v27.0 — top acquired skins ranking bars (max 6) */
    var rankList = [];
    Object.keys(h.skins || {}).forEach(function (sid) {
      var sk = RA.SKIN_BY_ID[sid]; if (sk) rankList.push({ sid: sid, sk: sk, n: h.skins[sid] });
    });
    rankList.sort(function (a, b) { return b.n - a.n || (a.sk.name < b.sk.name ? -1 : 1); });
    var top = rankList.slice(0, 6);
    o += '<div class="ch-rank" id="chRank"><div class="ch-rk-head"><b>🏆 획득 스킨 TOP 6</b><em>많이 획득한 순 · 최대 6종</em></div>';
    if (!top.length) {
      o += '<div class="ch-empty">아직 획득 기록이 없습니다</div>';
    } else {
      var mx = top[0].n;
      top.forEach(function (it, idx) {
        var rr = RA.RARITIES[it.sk.rarity] || RA.RARITIES.common;
        var pct = Math.max(8, Math.round(it.n / mx * 100));
        o += '<div class="ch-rk-row" data-sid="' + it.sid + '" style="--rc:' + rr.color + ';--sc:' + it.sk.accent + '">' +
          '<i class="ch-rk-no">' + (idx + 1) + '</i><b class="ch-rk-name">' + sktEsc(it.sk.name) + '</b>' +
          '<span class="ch-rk-bar"><i style="width:' + pct + '%"></i></span><em class="ch-rk-n">×' + it.n + '</em></div>';
      });
    }
    o += '</div>';
    if (!h.recent.length) {
      o += '<div class="ch-empty">아직 상자를 열지 않았습니다 · 상자를 열면 여기에 기록됩니다</div>';
    } else {
      o += '<div class="ch-recent">';
      h.recent.forEach(function (r) {
        var rar = RA.RARITIES[r.rar] || RA.RARITIES.common;
        o += '<div class="ch-row rar-' + (r.rar || 'common') + '" style="--rc:' + rar.color + ';--rglow:' + rar.glow + '">' +
          '<span class="ch-rar">' + rar.name + '</span><b>' + sktEsc(r.name || '-') + '</b>' +
          '<span class="ch-tag ' + (r.dup ? 'dup' : 'new') + '">' + (r.dup ? '+' + (r.refund || 1) + ' 🔑' : 'NEW') + '</span>' +
          '<em>' + crateTimeStr(r.t) + '</em></div>';
      });
      o += '</div>';
    }
    el.innerHTML = o;
    var br = $('crateHistReset');
    if (br) br.addEventListener('click', function () {
      crateHistoryReset(); RA.Sfx.play('ui'); toast('내 상자 기록을 지웠습니다'); renderCrateHistory();
    });
    /* v29.0 — 7일 / 30일 추이 토글 */
    var rngEl = $('chRange');
    if (rngEl) rngEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-range]') : null;
      if (!b) return;
      var rgV = parseInt(b.getAttribute('data-range'), 10);
      var rg = (rgV === 30 || rgV === 12) ? rgV : 7;
      if (rg === (crateTrendRange === 30 ? 30 : (crateTrendRange === 12 ? 12 : 7))) return;
      crateTrendRange = rg;
      try { Core.storageSet('ra_crate_trend_range', String(rg)); } catch (eRg) {}
      RA.Sfx.play('ui'); renderCrateHistory();
    });
    /* v34.0 — heatmap colour theme chips + tapped-cell detail badge */
    var heatBox = $('chHeat');
    if (heatBox) heatBox.addEventListener('click', function (e) {
      var tb = e.target && e.target.closest ? e.target.closest('[data-heat-theme]') : null;
      if (tb) {
        var thv = tb.getAttribute('data-heat-theme');
        if (heatThemeNorm(thv) === Core.heatTheme()) return;
        Core.heatSetTheme(thv);
        RA.Sfx.play('ui'); renderCrateHistory();
        return;
      }
      var cell = e.target && e.target.closest ? e.target.closest('.ch-heat-cell') : null;
      if (!cell) return;
      var dt = Core.heatDetail(cell.getAttribute('data-d'), cell.getAttribute('data-h'));
      if (!dt) return;
      var dB = $('chHeatDetail');
      if (dB) {
        dB.textContent = dt.text;
        dB.setAttribute('data-d', String(dt.d)); dB.setAttribute('data-h', String(dt.h)); dB.setAttribute('data-n', String(dt.n));
        dB.setAttribute('data-mode', dt.mode); dB.setAttribute('data-pct', String(dt.pct)); dB.setAttribute('data-ratio', String(dt.ratio));
      }
      Array.prototype.forEach.call(heatBox.querySelectorAll('.ch-heat-cell.sel'), function (c) { c.classList.remove('sel'); c.setAttribute('aria-pressed', 'false'); });
      cell.classList.add('sel'); cell.setAttribute('aria-pressed', 'true');
      RA.Sfx.play('ui');
    });
    /* v35.0 — heatmap custom colour picker: input repaints the 7×6 grid in place as `custom` theme, change re-renders + keeps ra_heat_accent */
    var heatAccIn = $('chHeatAccent');
    function heatApplyCustomInPlace() {
      var box = $('chHeat'); if (!box) return;
      var ac = Core.heatAccent(), hv = heatBestVars();
      box.classList.remove('theme-blue', 'theme-gold', 'theme-heat'); box.classList.add('theme-custom');
      box.dataset.theme = 'custom'; box.dataset.heatAccent = ac; box.style.setProperty('--heat-accent', ac); box.style.setProperty('--heat-best-a', hv.a); box.style.setProperty('--heat-best-b', hv.b);
      var cells = box.querySelectorAll('.ch-heat-cell'), i, mx = 0;
      for (i = 0; i < cells.length; i++) { var n = parseInt(cells[i].getAttribute('data-n'), 10) || 0; if (n > mx) mx = n; }
      for (i = 0; i < cells.length; i++) {
        var n2 = parseInt(cells[i].getAttribute('data-n'), 10) || 0;
        if (n2 > 0) cells[i].style.background = cells[i].classList.contains('best') ? heatBestGradient() : heatCellBg('custom', n2 / Math.max(1, mx));
      }
      var wrap = $('chHeatAccentWrap'); if (wrap) wrap.classList.add('on');
      Array.prototype.forEach.call(box.querySelectorAll('.ch-heat-theme'), function (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
    }
    if (heatAccIn) heatAccIn.addEventListener('input', function () {
      var v = String(heatAccIn.value || '');
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) return;
      Core.heatSetAccent(v); Core.heatSetTheme('custom');
      heatApplyCustomInPlace();
    });
    if (heatAccIn) heatAccIn.addEventListener('change', function () {
      var v = String(heatAccIn.value || '');
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) return;
      Core.heatSetAccent(v); Core.heatSetTheme('custom');
      RA.Sfx.play('ui'); renderCrateHistory();
    });
  }
  Core.crateHistoryRender = renderCrateHistory;
  Core.crateTrendRange = function (v) { if (v === 7 || v === 30 || v === 12) { crateTrendRange = v; try { Core.storageSet('ra_crate_trend_range', String(v)); } catch (e) {} } return crateTrendRange; };
  function rollWeighted(list) {
    var tot = 0, i; for (i = 0; i < list.length; i++) tot += list[i].w;
    var rr = Math.random() * tot;
    for (i = 0; i < list.length; i++) { rr -= list[i].w; if (rr <= 0) return list[i]; }
    return list[list.length - 1];
  }
  function renderCrateShop() {
    var grid = $('crateGrid'); if (!grid) return;
    var adm = Core.canCheat();
    var h = '';
    ['skin', 'key', 'pattern'].forEach(function (kind) {
      var c = RA.CRATES[kind];
      if (!c) return;
      var isKey = c.currency === 'keys';
      var curIcon = isKey ? 'i-key' : 'i-pickles';
      var pc = { rare: 0, epic: 0, legendary: 0 };
      RA.SKINS.forEach(function (sk) { if (sk.id !== 'classic' && (!c.patternOnly || (sk.pat | 0) > 0) && pc[sk.rarity] != null) pc[sk.rarity]++; });
      var poolTxt = (c.patternOnly ? '패턴 스킨' : '무기 스킨') + ' ' + (pc.rare + pc.epic + pc.legendary) + '종 · 희귀 ' + pc.rare + ' · 영웅 ' + pc.epic + ' · 전설 ' + pc.legendary;
      var oddsHtml = c.odds.map(function (o) {
        var rar = o.rarity ? RA.RARITIES[o.rarity] : null;
        var col = rar ? rar.color : (o.kind === 'coins' ? '#2ed573' : '#f2a900');
        return '<span class="odds-chip" style="--oc:' + col + '">' + o.label + ' <b>' + o.w + '%</b></span>';
      }).join('');
      var priceHtml = '<svg class="ic"><use href="#' + curIcon + '"></use></svg>' + Core.priceLabelHtml(c.price, adm) + '<span>열기</span>';
      var actionHtml;
      if (c.price10 != null) {
        /* v25.0 — single draw + 10-pull bundle (36 🔑 = 10% off) + transparent odds popover */
        actionHtml = '<div class="cc-actions">' +
          '<button class="crate-buy" data-buy="' + kind + '">' + priceHtml + '</button>' +
          '<button class="crate-buy c10" data-buy10="' + kind + '"><svg class="ic"><use href="#i-key"></use></svg>' + Core.priceLabelHtml(c.price10, adm) + '<span>10연 뽑기</span><i class="c10-off">10% 할인</i></button>' +
          '<button type="button" class="crate-oddsbtn" data-odds="' + kind + '">📊 확률 보기</button>' +
          '</div>';
      } else {
        actionHtml = '<button class="crate-buy" data-buy="' + kind + '">' + priceHtml + '</button>';
      }
      h += '<section class="crate-card ' + kind + '" data-crate="' + kind + '">' +
        '<div class="cc-art"><div class="cc-box"><svg class="ic"><use href="#i-crate"></use></svg></div><span class="cc-glow"></span></div>' +
        '<div class="cc-body"><div class="cc-head"><b>' + c.name + '</b><em>' + c.sub + '</em></div>' +
        '<p class="cc-desc">' + c.tagline + '</p>' +
        '<div class="cc-pool">' + poolTxt + '</div>' +
        '<div class="cc-odds"><span class="cc-odds-t">확률</span>' + oddsHtml + '</div>' +
        '<div class="cc-actions-wrap">' + actionHtml + '</div></div></section>';
    });
    grid.innerHTML = h;
    renderCrateHistory();
    Array.prototype.forEach.call(grid.querySelectorAll('[data-buy]'), function (b) {
      b.addEventListener('click', function () { openCrate(b.dataset.buy); });
    });
    Array.prototype.forEach.call(grid.querySelectorAll('[data-buy10]'), function (b) {
      b.addEventListener('click', function () { openCrate10(b.dataset.buy10); });
    });
    Array.prototype.forEach.call(grid.querySelectorAll('[data-odds]'), function (b) {
      b.addEventListener('click', function () { openOddsPop(b.dataset.odds); });
    });
    if (!renderCrateShop._oddsBind) {
      renderCrateShop._oddsBind = true;
      var op = $('oddsPop');
      if (op) op.addEventListener('click', function (ev) {
        if (ev.target === op || (ev.target && ev.target.closest && ev.target.closest('#oddsClose'))) closeOddsPop();
      });
    }
  }
  /* v25.0 — transparent pattern-crate odds popover: rarity split + every individual skin and its per-draw chance */
  function openOddsPop(kind) {
    var c = RA.CRATES[kind]; if (!c) return;
    var body = $('oddsBody'), pop = $('oddsPop'); if (!body || !pop) return;
    var sumW = 0; c.odds.forEach(function (o) { sumW += o.w; });
    var h = '<div class="op-note">' + (c.patternOnly ? '패턴·재질 스킨 18종(클래식 제외) · 1회 뽑기 기준 확률 · 10연 뽑기는 각 뽑기가 독립적으로 같은 확률로 추첨됩니다.' : '1회 뽑기 기준 확률') + '</div>';
    h += '<div class="op-rarity">';
    c.odds.forEach(function (o) {
      var rar = o.rarity ? RA.RARITIES[o.rarity] : null;
      var col = rar ? rar.color : '#f2a900';
      h += '<span class="odds-chip" style="--oc:' + col + '">' + o.label + ' <b>' + o.w + '%</b></span>';
    });
    h += '</div>';
    ['legendary', 'epic', 'rare'].forEach(function (rarId) {
      var pool = crateSkinPool(rarId, !!c.patternOnly);
      if (!pool.length) return;
      var ro = null; c.odds.forEach(function (o) { if (o.rarity === rarId) ro = o; });
      if (!ro) return;
      var rar = RA.RARITIES[rarId];
      var each = Math.round((ro.w / sumW) * 100 / pool.length * 100) / 100;
      h += '<div class="op-group rar-' + rarId + '" style="--rc:' + rar.color + '"><div class="op-ghead"><b>' + rar.name + ' ' + rar.en + '</b><em>' + pool.length + '종 · 합계 ' + ro.w + '% · 종당 ' + each + '%</em></div><div class="op-list">';
      pool.forEach(function (sk) {
        h += '<div class="op-row"><span class="op-dot" style="background:' + sk.accent + '"></span><b>' + sk.name + '</b><em>' + sk.sub + '</em><i>' + each + '%</i></div>';
      });
      h += '</div></div>';
    });
    h += '<div class="op-foot">중복 보유 스킨은 <b>+1 🔑</b> 열쇠로 환급 · 💠 리바는 등장하지 않습니다</div>';
    body.innerHTML = h;
    pop.classList.remove('hidden');
    RA.Sfx.play('ui');
  }
  function closeOddsPop() { var pop = $('oddsPop'); if (pop) pop.classList.add('hidden'); }
  Core.openOddsPop = openOddsPop; Core.closeOddsPop = closeOddsPop;
  function openCrate(kind) {
    if (!G || G.crateBusy) return;
    var c = RA.CRATES[kind]; if (!c) return;
    var s = G.save, adm = Core.canCheat();
    if (!adm) {
      var cPrice = Core.priceOf(c.price);
      if (c.currency === 'coins') {
        if (s.coins < cPrice) { RA.Sfx.play('deny'); toast('리바가 부족합니다 · ' + (cPrice - s.coins) + ' 리바 더 필요'); return; }
        s.coins -= cPrice; Core.saveSet('coins', s.coins);
      } else {
        if ((s.keys || 0) < cPrice) { RA.Sfx.play('deny'); toast('열쇠가 부족합니다 · ' + (cPrice - (s.keys || 0)) + '개 더 필요'); return; }
        s.keys -= cPrice; Core.persistKeys();
      }
    }
    var roll = rollWeighted(c.odds);
    var reward = {};
    if (roll.kind === 'keys') {
      Core.addKeys(roll.amount);
      reward = { kind: 'keys', amount: roll.amount, rarity: 'epic', name: roll.label, sub: 'BONUS KEY', note: '+' + roll.amount + ' 열쇠 지급! 상자 한 번 더 가능!', icon: 'i-key' };
    } else {
      var pool = crateSkinPool(roll.rarity, !!c.patternOnly);
      var sk = pool[Math.floor(Math.random() * pool.length)] || RA.SKINS[1];
      var owned = !!s['skin_own_' + sk.id];
      var wid = G.armoryWeapon || 'ar';
      var wdef = RA.WEAPONS[wid] || RA.WEAPONS.ar;
      reward = { kind: 'skin', skin: sk, rarity: sk.rarity, name: sk.name + ' 스킨', sub: sk.sub, icon: 'i-' + wdef.icon, wid: wid };
      if (owned) {
        // v3.5 economy: duplicate skins always refund +1 Key (all rarities), never Pickles.
        var refund = 1;
        Core.addKeys(refund);
        reward.dup = true; reward.refund = refund;
        reward.note = '이미 보유 중인 스킨! 중복 보상 +' + refund + ' 🔑!';
      } else {
        Core.saveSet('skin_own_' + sk.id, 1);
        Core.saveSet('skin_' + wid, sk.id);
        Core.questEvent('purchase', 1);
        reward.dup = false;
        reward.note = 'NEW! ' + wdef.name + '에 자동 장착됐습니다.';
      }
    }
    reward.name = String(reward.name).replace('리바', '리바');
    G.crateLast = { kind: kind, reward: reward };
    crateHistoryRecord(kind, reward);
    G.crateBusy = true;
    paintWallets();
    startCrateRoulette(kind, reward);
  }
  Core.openCrate = openCrate;
  /* ============================================================
     v25.0 — PATTERN CRATE 10-PULL: 36 🔑 (10% off 4×10) · 10 sequential card reveals · summed duplicate refunds
     ============================================================ */
  function patternRollOne(c, s, wid) {
    var roll = rollWeighted(c.odds);
    var pool = crateSkinPool(roll.rarity, true);
    var sk = pool[Math.floor(Math.random() * pool.length)] || RA.SKINS[1];
    var owned = !!s['skin_own_' + sk.id];
    var wdef = RA.WEAPONS[wid] || RA.WEAPONS.ar;
    var reward = { kind: 'skin', skin: sk, rarity: sk.rarity, name: sk.name + ' 스킨', sub: sk.sub, icon: 'i-' + wdef.icon, wid: wid };
    if (owned) {
      var refund = 1;
      Core.addKeys(refund);
      reward.dup = true; reward.refund = refund;
      reward.note = '이미 보유 중인 스킨! 중복 보상 +' + refund + ' 🔑!';
    } else {
      Core.saveSet('skin_own_' + sk.id, 1);
      Core.saveSet('skin_' + wid, sk.id);
      Core.questEvent('purchase', 1);
      reward.dup = false;
      reward.note = 'NEW! ' + wdef.name + '에 자동 장착됐습니다.';
    }
    crateHistoryRecord('pattern', reward);
    return reward;
  }
  function summariseCrate10(list, kind) {
    var newN = 0, dupN = 0, refund = 0, legN = 0, epicN = 0;
    list.forEach(function (r) { if (r.dup) { dupN++; refund += (r.refund || 1); } else newN++; if (r.rarity === 'legendary') legN++; else if (r.rarity === 'epic') epicN++; });
    return { kind: kind, count: list.length, newN: newN, dupN: dupN, refund: refund, legN: legN, epicN: epicN,
      items: list.map(function (r) { return { rarity: r.rarity, name: r.name, skinId: r.skin ? r.skin.id : null, dup: !!r.dup, refund: r.refund || 0 }; }) };
  }
  function openCrate10(kind) {
    if (!G || G.crateBusy) return;
    var c = RA.CRATES[kind]; if (!c || c.price10 == null) return;
    var s = G.save, adm = Core.canCheat();
    var p10 = Core.priceOf(c.price10);
    if (!adm) {
      if ((s.keys || 0) < p10) { RA.Sfx.play('deny'); toast('열쇠가 부족합니다 · ' + (p10 - (s.keys || 0)) + '개 더 필요'); return; }
      s.keys -= p10; Core.persistKeys();
    }
    var wid = G.armoryWeapon || 'ar';
    var list = [], i;
    for (i = 0; i < 10; i++) list.push(patternRollOne(c, s, wid));
    var sum = summariseCrate10(list, kind);
    G.crateLast10 = sum;
    G.crateBusy = true;
    paintWallets();
    RA.Sfx.play('patternOpen', 0.95);
    showCrate10(kind, list, sum);
  }
  Core.openCrate10 = openCrate10;
  var c10Timers = [];
  function clearC10Timers() { c10Timers.forEach(function (t) { clearTimeout(t); }); c10Timers = []; }
  function showCrate10(kind, list, sum) {
    var ov = $('crate10'), grid = $('c10Grid'); if (!ov || !grid) { G.crateBusy = false; return; }
    clearC10Timers();
    var c = RA.CRATES[kind] || { name: '패턴 스킨 상자', sub: 'PATTERN CRATE' };
    var title = $('c10Title'); if (title) title.textContent = c.name + ' · 10연 뽑기';
    var subEl = $('c10Sub'); if (subEl) subEl.textContent = c.sub + ' ×10';
    ov.classList.remove('hidden', 'goldwave');
    ov.classList.toggle('patterncrate', kind === 'pattern');
    var h = '';
    list.forEach(function (r, idx) {
      var rarId = r.rarity || 'common';
      var rar = RA.RARITIES[rarId] || RA.RARITIES.common;
      var icon = r.icon || (r.skin ? 'i-' + (RA.WEAPONS[r.wid] || RA.WEAPONS.ar).icon : 'i-key');
      h += '<div class="c10-item rar-' + rarId + ' pending" data-i="' + idx + '" data-rar="' + rarId + '" style="--rc:' + rar.color + ';--rglow:' + rar.glow + '">' +
        '<div class="c10-back">?</div>' +
        '<div class="c10-face"><span class="c10-rar">' + rar.name + '</span>' +
        '<span class="c10-ic"><svg class="ic"><use href="#' + icon + '"></use></svg></span>' +
        '<b class="c10-nm">' + (r.skin ? r.skin.name : String(r.name).replace(' 스킨', '')) + '</b>' +
        '<em class="c10-sub">' + (r.sub || '') + '</em>' +
        '<span class="c10-tag ' + (r.dup ? 'dup' : 'new') + '">' + (r.dup ? '+' + (r.refund || 1) + ' 🔑' : 'NEW') + '</span>' +
        '</div></div>';
    });
    grid.innerHTML = h;
    var sm = $('c10Summary');
    if (sm) sm.innerHTML = '<span class="cs-new">NEW <b id="c10New">0</b></span><span class="cs-dup">중복 <b id="c10Dup">0</b></span><span class="cs-ref">중복 환급 합산 <b id="c10Refund">+0 🔑</b></span><span class="cs-leg">전설 <b id="c10Leg">0</b></span>';
    var btn = $('c10Close'); if (btn) { btn.disabled = true; btn.classList.add('wait'); }
    var items = grid.querySelectorAll('.c10-item');
    var accN = 0, accD = 0, accR = 0, accL = 0;
    var total = list.length;
    list.forEach(function (r, idx) {
      var t = setTimeout(function () {
        var el = items[idx]; if (el) el.classList.remove('pending');
        RA.Sfx.play('tick', Math.min(0.9, 0.45 + idx * 0.04));
        if (r.rarity === 'legendary') { try { RA.Sfx.play('patternLegend', 0.95); } catch (eL) {} var ov2 = $('crate10'); if (ov2) ov2.classList.add('goldwave'); }
        else if (r.dup) { try { RA.Sfx.play('dupRefund', 0.8); } catch (eD) {} }
        if (r.dup) { accD++; accR += (r.refund || 1); } else accN++;
        if (r.rarity === 'legendary') accL++;
        var eN = $('c10New'); if (eN) eN.textContent = String(accN);
        var eD = $('c10Dup'); if (eD) eD.textContent = String(accD);
        var eR = $('c10Refund'); if (eR) eR.textContent = '+' + accR + ' 🔑';
        var eL = $('c10Leg'); if (eL) eL.textContent = String(accL);
      }, 140 + idx * 210);
      c10Timers.push(t);
      if (idx === total - 1) {
        var tEnd = setTimeout(function () {
          var b2 = $('c10Close'); if (b2) { b2.disabled = false; b2.classList.remove('wait'); }
          if (sum.legN > 0) { try { RA.Sfx.play('patternLegend', 1); } catch (eP) {} confettiBurst('legendary', true, 1.25, 'confetti10'); }
          else if (sum.epicN > 0) { try { RA.Sfx.play('patternEpic', 1); } catch (eP2) {} confettiBurst('epic', true, 1, 'confetti10'); }
          else { try { RA.Sfx.play('patternRare', 0.95); } catch (eP3) {} confettiBurst('rare', true, 0.9, 'confetti10'); }
        }, 140 + idx * 210 + 180);
        c10Timers.push(tEnd);
      }
    });
  }
  function closeCrate10() {
    var ov = $('crate10'); if (!ov || ov.classList.contains('hidden')) return;
    clearC10Timers();
    ov.classList.add('hidden'); ov.classList.remove('goldwave');
    G.crateBusy = false;
    RA.Sfx.play('ui');
    paintWallets();
    drawShowcase();
    renderArmory();
  }
  Core.closeCrate10 = closeCrate10;
  function tileHtml(rar, icon, label) {
    return '<div class="cr-tile" data-rarity="' + rar + '"><span class="crt-bar"></span><svg class="ic"><use href="#' + icon + '"></use></svg><span class="crt-n">' + label + '</span></div>';
  }
  function startCrateRoulette(kind, reward) {
    var ov = $('crateOverlay'), strip = $('crStrip'), win = ov ? ov.querySelector('.cr-window') : null;
    if (!ov || !strip || !win) { G.crateBusy = false; return; }
    var c = RA.CRATES[kind];
    var isPattern = (kind === 'pattern');
    $('crTitle').textContent = c.name + ' · ' + c.sub;
    $('crOdds').textContent = c.odds.map(function (o) { return o.label + ' ' + o.w + '%'; }).join(' · ');
    var N = isPattern ? 36 : 26, WIN = isPattern ? 29 : 21;
    var tiles = [];
    var wlist = ['ar', 'sniper', 'shotgun', 'smg', 'revolver', 'minigun', 'rpg', 'katana', 'ak', 'p90'];
    for (var i = 0; i < N; i++) {
      if (i === WIN) {
        var rar = reward.rarity || (reward.kind === 'skin' ? reward.skin.rarity : 'common');
        var icon = reward.icon || (reward.skin ? 'i-' + (RA.WEAPONS[reward.wid] || RA.WEAPONS.ar).icon : 'i-key');
        var label = reward.kind === 'skin' ? reward.skin.name : String(reward.name).replace('열쇠 ', '');
        tiles.push(tileHtml(rar, icon, label));
      } else if (kind === 'key' && i % 7 === 3) {
        tiles.push(tileHtml('common', 'i-key', i % 2 ? '+2 🔑' : '+4 🔑'));
      } else {
        var all = RA.SKINS.filter(function (x) { return x.id !== 'classic' && (!c.patternOnly || (x.pat | 0) > 0); });
        var sk = all[Math.floor(Math.random() * all.length)];
        var wd = RA.WEAPONS[wlist[Math.floor(Math.random() * wlist.length)]];
        tiles.push(tileHtml(sk.rarity, 'i-' + wd.icon, sk.name));
      }
    }
    strip.innerHTML = tiles.join('');
    strip.style.transition = 'none';
    strip.style.transform = 'translateX(0px)';
    var rv = $('crateReveal'); if (rv) rv.classList.add('hidden');
    ov.classList.remove('hidden');
    ov.classList.toggle('keycrate', kind === 'key');
    ov.classList.toggle('patterncrate', isPattern);
    win.classList.remove('landing');
    strip.scrollLeft = 0;
    /* v24.0 — PATTERN CRATE dedicated draw show: warp-speed slide → long deceleration → landing glow + stinger */
    if (isPattern) RA.Sfx.play('patternOpen', 0.95);
    // layout measure
    var winRect = win.getBoundingClientRect();
    var t0 = strip.children[0], tWin = strip.children[WIN];
    if (!t0 || !tWin) { G.crateBusy = false; return; }
    var step = t0.getBoundingClientRect().width + 8;
    var targetX = tWin.offsetLeft + tWin.offsetWidth / 2 - winRect.width / 2 + (Math.random() - 0.5) * step * 0.34;
    targetX = Math.max(step, targetX);
    var dur = isPattern ? (3250 + Math.random() * 220) : (2850 + Math.random() * 300);
    var start = performance.now(), lastIdx = -1;
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var e;
      if (isPattern) {
        /* spin-up (0→12%) → fast cruise → long cubic-out deceleration to the winning tile */
        if (p < 0.12) e = 0.1 * (p / 0.12) * (p / 0.12);
        else if (p < 0.42) e = 0.1 + 0.42 * ((p - 0.12) / 0.3);
        else { var q = (p - 0.42) / 0.58; e = 0.52 + 0.48 * (1 - Math.pow(1 - q, 3.6)); }
      } else {
        e = 1 - Math.pow(1 - p, 4);
      }
      var x = targetX * e;
      strip.style.transform = 'translateX(' + (-x).toFixed(1) + 'px)';
      var idx = Math.floor((x + winRect.width / 2) / step);
      if (idx !== lastIdx) {
        lastIdx = idx;
        if (isPattern) RA.Sfx.play('tick', clamp(0.32 + p * 0.55, 0.3, 0.86));
        else RA.Sfx.play('tick', clamp(0.35 + p * 0.45, 0.3, 0.8));
      }
      if (isPattern && p > 0.82 && !win.classList.contains('landing')) win.classList.add('landing');
      if (p < 1) { requestAnimationFrame(tick); }
      else { win.classList.remove('landing'); revealCrate(kind, reward, isPattern); }
    }
    requestAnimationFrame(tick);
  }
  function revealCrate(kind, reward, isPattern) {
    var rv = $('crateReveal'); if (!rv) return;
    var rarId = reward.rarity || 'common';
    var rar = RA.RARITIES[rarId] || RA.RARITIES.common;
    var pat = !!isPattern;
    rv.className = 'crate-reveal rar-' + rarId + (pat ? ' pattern' : '') + (reward.dup ? ' dup' : '');
    rv.style.setProperty('--rc', rar.color);
    rv.style.setProperty('--rglow', rar.glow);
    /* v24.0 — pattern crate rarity flash colours: rare cyan · epic purple · legendary gold */
    var pfCol = rarId === 'legendary' ? '#ffd23f' : (rarId === 'epic' ? '#a06bff' : (rarId === 'rare' ? '#3fe3ff' : '#cfe6ff'));
    rv.style.setProperty('--pf', pfCol);
    $('crvBadge').textContent = rar.name + ' · ' + rar.en;
    var use = $('crvIconUse'); if (use) use.setAttribute('href', '#' + (reward.icon || (reward.skin ? 'i-ar' : 'i-crate')));
    $('crvName').textContent = reward.name;
    $('crvSub').textContent = reward.sub || (reward.skin ? reward.skin.sub : '');
    $('crvNote').textContent = reward.note || '';
    /* v24.0 — duplicate refund (+1 🔑) callout chip, shown clearly on reveal */
    var dupEl = $('crvDup');
    if (dupEl) {
      dupEl.classList.toggle('hidden', !reward.dup);
      var dupAmt = $('crvDupAmt'); if (dupAmt) dupAmt.textContent = '+' + (reward.refund || 1) + ' 🔑';
    }
    var btn = $('crvClose'); if (btn) btn.classList.remove('hidden');
    rv.classList.remove('hidden');
    void rv.offsetWidth; // restart reveal / flash / aura animations
    if (pat) {
      if (rarId === 'legendary') RA.Sfx.play('patternLegend', 1);
      else if (rarId === 'epic') RA.Sfx.play('patternEpic', 0.95);
      else if (rarId === 'rare') RA.Sfx.play('patternRare', 0.9);
      else RA.Sfx.play('crateReveal', 0.9);
    } else {
      RA.Sfx.play('crateReveal', 0.9);
      if (rarId === 'legendary') RA.Sfx.play('crateLegend', 1);
      else if (rarId === 'epic') RA.Sfx.play('crateEpic', 0.9);
    }
    if (reward.dup) setTimeout(function () { try { RA.Sfx.play('dupRefund', 0.95); } catch (eD) {} }, 260);
    confettiBurst(rarId, pat);
  }
  function closeCrateReveal() {
    var ov = $('crateOverlay'); if (!ov) return;
    ov.classList.add('hidden');
    ov.classList.remove('patterncrate');
    var rv = $('crateReveal'); if (rv) rv.classList.add('hidden');
    var wl = ov.querySelector('.cr-window'); if (wl) wl.classList.remove('landing');
    G.crateBusy = false;
    RA.Sfx.play('ui');
    paintWallets();
    drawShowcase();
    renderArmory();
  }
  Core.closeCrateReveal = closeCrateReveal;
  var confRaf = 0;
  function confettiBurst(rarId, isPattern, density, canvasId) {
    var cv = $(canvasId || 'confetti'); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var W = cv.width = window.innerWidth || 390, H = cv.height = window.innerHeight || 844;
    var cols;
    if (isPattern) {
      cols = rarId === 'legendary' ? ['#ffd23f', '#ffe98a', '#ffffff', '#ffb300'] : (rarId === 'epic' ? ['#a06bff', '#d7bcff', '#ffffff', '#ff8af0'] : (rarId === 'rare' ? ['#3fe3ff', '#9df3ff', '#ffffff', '#2f8bff'] : ['#cfe6ff', '#ffffff', '#9df3ff', '#8a9bb2']));
    } else {
      cols = rarId === 'legendary' ? ['#ffd23f', '#ffe98a', '#ffffff', '#ffb300'] : (rarId === 'epic' ? ['#9d6bff', '#d7bcff', '#ffffff', '#5ee6ff'] : (rarId === 'rare' ? ['#2f8bff', '#8fd0ff', '#ffffff', '#ffd23f'] : ['#ffd23f', '#ffffff', '#a7b8cd', '#ff4655']));
    }
    var count = Math.round((isPattern ? 210 : 140) * (density || 1));
    var ps = [];
    for (var i = 0; i < count; i++) {
      /* v24.0 — pattern crate bursts in two waves: every third particle is delayed 0.3s */
      var dl = (isPattern && i % 3 === 0) ? 0.3 : 0;
      ps.push({ x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.42 + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 13 * (density || 1), vy: -Math.random() * 12 * (density || 1) - 3, g: 22 + Math.random() * 12, w: 5 + Math.random() * 5, h: 8 + Math.random() * 7, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 12, col: cols[i % cols.length], dl: dl, life: 1.3 + Math.random() * 0.6 });
    }
    cancelAnimationFrame(confRaf);
    var st = performance.now(), last = st;
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var el = (now - st) / 1000;
      ctx.clearRect(0, 0, W, H);
      var alive = 0;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        if (el < p.dl) { alive++; continue; }
        var pe = el - p.dl;
        if (pe > p.life) continue; alive++;
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, 1 - pe / p.life);
        ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
      if (alive > 0 && el < 2.8) confRaf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, W, H);
    }
    confRaf = requestAnimationFrame(frame);
  }

  function switchTab(tab, silent) {
    G.tab = tab;
    var tabs = document.querySelectorAll('#tabbar .tab');
    Array.prototype.forEach.call(tabs, function (t) { t.classList.toggle('active', t.dataset.tab === tab); });
    var lob = $('lobby'), arm = $('armory'), qs = $('quests'), onl = $('online');
    if (tab === 'online') {
      lob.classList.add('hidden'); arm.classList.add('hidden'); qs.classList.add('hidden');
      if (onl) onl.classList.remove('hidden');
      if (RA.Online) { try { RA.Online.show(); } catch (e) {} }
      try { renderAchvStrip(); } catch (eAs) {}
      if (onl) onl.scrollTop = 0;
    } else if (tab === 'armory') {
      lob.classList.add('hidden'); qs.classList.add('hidden'); arm.classList.remove('hidden');
      if (onl) onl.classList.add('hidden');
      if (RA.Online && RA.Online.onTabAway) { try { RA.Online.onTabAway(); } catch (e1) {} }
      renderArmory();
      arm.scrollTop = 0;
    } else if (tab === 'quests') {
      lob.classList.add('hidden'); arm.classList.add('hidden'); qs.classList.remove('hidden');
      if (onl) onl.classList.add('hidden');
      if (RA.Online && RA.Online.onTabAway) { try { RA.Online.onTabAway(); } catch (e2) {} }
      renderQuests();
      qs.scrollTop = 0;
    } else {
      arm.classList.add('hidden'); qs.classList.add('hidden'); lob.classList.remove('hidden');
      if (onl) onl.classList.add('hidden');
      if (RA.Online && RA.Online.onTabAway) { try { RA.Online.onTabAway(); } catch (e3) {} }
      renderLobby();
    }
    if (!silent) RA.Sfx.play('ui');
  }

  /* ============================================================
     v9.0 — 3D HUB SHEETS: every 2D screen (lobby/armory/quests/online) opens as a modal above the 3D hub
     ============================================================ */
  var SHEET_META = {
    lobby: { tab: 'play', title: '클래식 로비' },
    armory: { tab: 'armory', title: '무기고' },
    quests: { tab: 'quests', title: '퀘스트' },
    online: { tab: 'online', title: '랭킹' }
  };
  var sheet = { name: '', bound: false };
  Core.isSheetOpen = function () { return !!sheet.name; };
  Core.currentSheet = function () { return sheet.name; };
  function sheetEls() {
    return { host: $('sheetHost'), body: $('sheetBody'), bd: $('sheetBackdrop'), title: $('sheetTitle'), qbtn: $('sheetQuestBtn'), rbtn: $('sheetRankBtn') };
  }
  Core.openSheet = function (name, opts) {
    opts = opts || {};
    if (!SHEET_META[name] || !G) return false;
    if (G.screen === 'game') return false;
    if (RA.Hub && !(RA.Hub.isActive && RA.Hub.isActive())) { try { RA.Hub.enter(); } catch (e0) {} }
    var E = sheetEls(); if (!E.host || !E.body) return false;
    sheetBind();
    if (name === 'armory' && opts.armoryTab) G.armoryTab = opts.armoryTab;
    if (name === 'online' && opts.onlineTab && RA.Online && RA.Online.setTab) { try { RA.Online.setTab(opts.onlineTab); } catch (e1) {} }
    // the four 2D screens live inside the sheet body from now on (moved once)
    ['lobby', 'armory', 'quests', 'online'].forEach(function (id) { var el = $(id); if (el && el.parentNode !== E.body) E.body.appendChild(el); });
    sheet.name = name;
    E.host.classList.remove('hidden');
    if (E.bd) E.bd.classList.remove('hidden');
    document.body.classList.add('sheet-open');
    if (RA.Hub && RA.Hub.syncDock) { try { RA.Hub.syncDock(); } catch (eSd) {} }
    try { switchTab(SHEET_META[name].tab, true); } catch (e3) {}
    var sub = (name === 'online' || name === 'quests');
    if (E.title) E.title.textContent = SHEET_META[name].title;
    var backBtn = $('sheetBack'); if (backBtn) backBtn.classList.remove('hidden');
    if (E.qbtn) E.qbtn.classList.toggle('hidden', !(name === 'online'));
    if (E.rbtn) E.rbtn.classList.toggle('hidden', !(name === 'quests'));
    if (RA.I18n && RA.I18n.translateTree) { try { RA.I18n.translateTree(E.host); } catch (e2) {} }
    try { RA.Sfx.play('ui'); } catch (e4) {}
    if (Core.syncCursor) Core.syncCursor();
    return true;
  };
  Core.closeSheet = function (silent) {
    var E = sheetEls();
    var wasOpen = !!sheet.name;
    sheet.name = '';
    document.body.classList.remove('sheet-open');
    if (RA.Hub && RA.Hub.syncDock) { try { RA.Hub.syncDock(); } catch (eSd2) {} }
    if (E.host) E.host.classList.add('hidden');
    if (E.bd) E.bd.classList.add('hidden');
    ['lobby', 'armory', 'quests', 'online'].forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); });
    try { stopAvatar3DPreview(); } catch (e0) {}
    if (wasOpen && !silent) { try { RA.Sfx.play('ui'); } catch (e1) {} }
    // v12.0 — re-entry guard: 2.2s cooldown + safe nudge when a sheet closes back to the 3D hub
    if (wasOpen && !silent) { try { if (RA.Hub && RA.Hub.onSheetClosed) RA.Hub.onSheetClosed(); } catch (eHc) {} }
    if (wasOpen && Core.syncCursor) Core.syncCursor();
  };
  /* quick travelers: open a different 2D screen inside the sheet */
  function sheetTravel(kind, opts) {
    if (RA.Sfx) { try { RA.Sfx.play('ui'); } catch (e) {} }
    Core.openSheet(kind, opts);
  }
  function sheetBind() {
    if (sheet.bound) return; sheet.bound = true;
    var E = sheetEls();
    if (E.bd) E.bd.addEventListener('click', function () { Core.closeSheet(); });
    var x = $('sheetClose'); if (x) x.addEventListener('click', function () { Core.closeSheet(); });
    var bk = $('sheetBack'); if (bk) bk.addEventListener('click', function () { Core.closeSheet(); });
    if (E.qbtn) E.qbtn.addEventListener('click', function () { sheetTravel('quests'); });
    if (E.rbtn) E.rbtn.addEventListener('click', function () { sheetTravel('online', { onlineTab: 'ranking' }); });
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'Escape' && e.key !== 'Escape') return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
      if (!sheet.name) return;
      var mdl = $('modal'); if (mdl && !mdl.classList.contains('hidden')) return;
      var mlp = $('matchLoadoutModal'); if (mlp && !mlp.classList.contains('hidden')) return;
      Core.closeSheet();
      e.preventDefault();
    }, true);
  }
  Core.openMatchSheet = function () {
    var m = $('matchSheet'); if (!m) return;
    m.classList.remove('hidden');
    try { RA.Sfx.play('ui'); } catch (e0) {}
    if (RA.I18n && RA.I18n.translateTree) { try { RA.I18n.translateTree(m); } catch (e1) {} }
  };
  Core.closeMatchSheet = function () { var m = $('matchSheet'); if (m) m.classList.add('hidden'); };

  /* ============================================================
     HUD UPDATE
     ============================================================ */
  function showHint(text) {
    var el = $('hint'); if (!el) return;
    el.textContent = text; el.classList.remove('fade');
    clearTimeout(showHint._t);
    showHint._t = setTimeout(function () { el.classList.add('fade'); }, 5200);
  }

  /* ============================================================
     TEAMMATE SPECTATE (v3.7) — when the player falls in a team mode (3v3),
     the camera follows an alive ally; tap / Q cycles to the next alive ally.
     ============================================================ */
  function spState() {
    if (!G.spectate) G.spectate = { active: false, target: null, slot: 0 };
    return G.spectate;
  }
  Core.aliveAllies = function () {
    var out = [];
    if (!G.match || G.match.teamSize < 2) return out;
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (e && !e.isPlayer && e.team === 0 && e.alive) out.push(e);
    }
    return out;
  };
  function syncSpectate() {
    var sp = spState();
    var p = G.ents && G.ents[0];
    var allowed = !!(p && p.alive === false && G.match && !G.match.training && G.match.teamSize > 1 && (G.state === 'playing' || G.state === 'roundend'));
    var allies = allowed ? Core.aliveAllies() : [];
    if (!allies.length) {
      if (sp.active || sp.target) { sp.active = false; sp.target = null; sp.slot = 0; }
      return;
    }
    var curIdx = sp.target ? allies.indexOf(sp.target) : -1;
    if (!sp.active || curIdx < 0) {
      // just died → first alive ally; followed ally fell → next alive ally at its old slot
      var idx = sp.active ? Math.min(sp.slot || 0, allies.length - 1) : 0;
      sp.slot = idx;
      sp.target = allies[idx];
      sp.active = true;
    } else {
      sp.slot = curIdx;
      sp.active = true;
    }
  }
  Core.spectateTarget = function () {
    var sp = spState();
    if (!sp.active || !sp.target || !sp.target.alive) return null;
    var p = G.ents && G.ents[0];
    if (!p || p.alive) return null;
    if (!G.match || G.match.teamSize < 2 || G.match.training) return null;
    if (G.state !== 'playing' && G.state !== 'roundend') return null;
    return sp.target;
  };
  Core.spectating = function () { return !!Core.spectateTarget(); };
  Core.spectateNext = function (dir) {
    var sp = spState();
    var cur = Core.spectateTarget();
    if (!cur) return false;
    var allies = Core.aliveAllies();
    if (allies.length < 2) return false;
    var idx = allies.indexOf(cur); if (idx < 0) idx = 0;
    idx = (idx + (dir < 0 ? -1 : 1) + allies.length) % allies.length;
    sp.target = allies[idx]; sp.slot = idx;
    refreshSpectateUI(true);
    return true;
  };
  Core.spectateInfo = function () {
    var t = Core.spectateTarget();
    var allies = t ? Core.aliveAllies() : [];
    var idx = t ? allies.indexOf(t) + 1 : 0;
    return { active: !!t, name: t ? t.name : '', index: idx, count: allies.length };
  };
  var spUiKey = '';
  function refreshSpectateUI(force) {
    var info = Core.spectateInfo();
    var key = info.active ? (info.name + '|' + info.index + '|' + info.count) : 'off';
    if (!force && key === spUiKey) return;
    spUiKey = key;
    if (document.body) document.body.classList.toggle('spectating', info.active);
    var bar = $('spectateBar');
    if (!bar) return;
    bar.classList.toggle('hidden', !info.active);
    if (!info.active) return;
    var nm = $('spectateName'); if (nm) nm.textContent = info.name;
    var ix = $('spectateIdx'); if (ix) ix.textContent = String(info.index);
    var ct = $('spectateTotal'); if (ct) ct.textContent = info.count > 1 ? ' / ' + info.count : '';
    var nb = $('btnSpectateNext'); if (nb) nb.classList.toggle('solo', info.count < 2);
  }
  Core.resetSpectate = function () {
    var sp = spState(); sp.active = false; sp.target = null; sp.slot = 0;
    refreshSpectateUI(true);
  };

  function updateHud(dt) { 
    syncSpectate();
    refreshSpectateUI(false);
    var p = G.ents[0]; if (!p || !G.match) return;
    var w = RA.WEAPONS[p.weapon];
    // ammo
    var ammoReadout = $('ammoReadout');
    $('ammoWeapon').textContent = w.name;
    if (w.melee) { $('ammoNow').textContent = '∞'; $('ammoMax').textContent = ''; }
    else if (w.grenade) { $('ammoNow').textContent = p.grenades; $('ammoMax').textContent = String(w.grenadeCount || 1); }
    else if (w.mag === Infinity) { $('ammoNow').textContent = '∞'; $('ammoMax').textContent = ''; }
    else { $('ammoNow').textContent = p.reloading ? '--' : p.ammo[w.id]; $('ammoMax').textContent = w.mag; }
    ammoReadout.classList.toggle('low', !w.melee && !w.grenade && w.mag !== Infinity && !p.reloading && p.ammo[w.id] <= Math.max(1, Math.floor(w.mag * 0.2)));
    ammoReadout.classList.toggle('reloading', !!p.reloading);
    // player HP bar (live on every hit / heal / round reset — FPS & Top-Down)
    var hpWrap = $('hpWrap'), hpFill = $('hpFill'), hpNum = $('hpNum'), hpMaxNum = $('hpMaxNum');
    if (hpWrap && hpFill && hpNum) {
      var hpMaxV = p.maxHp || 150;
      var hpPct = clamp((p.hp || 0) / hpMaxV, 0, 1);
      hpNum.textContent = Math.max(0, Math.round(p.hp || 0));
      if (hpMaxNum) hpMaxNum.textContent = '/ ' + hpMaxV;
      hpFill.style.width = (hpPct * 100).toFixed(1) + '%';
      hpWrap.classList.toggle('ok', hpPct >= 0.6);
      hpWrap.classList.toggle('mid', hpPct < 0.6 && hpPct >= 0.3);
      hpWrap.classList.toggle('low', hpPct < 0.3);
      hpWrap.classList.toggle('dead', !p.alive);
      var godOn = Core.cheatActive('godMode');
      hpWrap.classList.toggle('god', godOn);
      var shieldEl = $('hpShield');
      if (shieldEl) shieldEl.classList.toggle('hidden', !godOn);
    }
    // v5.0 — 메가 보스전 HP bar
    var bbEl = $('bossBar');
    if (bbEl) {
      var bossE = null;
      if (G.match && G.match.boss && G.ents) { for (var bbi = 1; bbi < G.ents.length; bbi++) { if (G.ents[bbi].boss) { bossE = G.ents[bbi]; break; } } }
      bbEl.classList.toggle('hidden', !bossE || !bossE.alive || G.topdown);
      if (bossE) {
        var bpct = clamp((bossE.hp || 0) / (bossE.maxHp || 1), 0, 1);
        var bfill = $('bossFill'), bhp = $('bossHp'), bnm = $('bossName');
        if (bfill) bfill.style.width = (bpct * 100).toFixed(1) + '%';
        if (bhp) bhp.textContent = Math.max(0, Math.ceil(bossE.hp || 0)) + ' / ' + (bossE.maxHp || 0);
        if (bnm) bnm.textContent = bossE.name || 'MEGA TITAN';
        bbEl.classList.toggle('low', bpct < 0.3);
      }
    }
    // crosshair gap
    var cross = $('crosshair');
    var gap = 5 + (w.spread || 0) * 240 * lerp(1.6, 0.45, p.adsEased || 0) + (p.onGround ? 0 : 6) * (G.topdown ? 0 : 1);
    if (!G.topdown && p.slideT > 0) gap += 6;
    cross.style.setProperty('--gap', gap.toFixed(1) + 'px');
    // ability cooldown bars
    var dashMax = G.topdown ? 1.5 : 1.6, slideMax = G.topdown ? 1.2 : 1.35;
    var dk = clamp(1 - (p.dashCd || 0) / dashMax, 0, 1), sk2 = clamp(1 - (p.slideCd || 0) / slideMax, 0, 1);
    var abD = $('abDash'), abS = $('abSlide');
    abD.classList.toggle('cool', p.dashCd > 0.02); abD.querySelector('i').style.width = (dk * 100).toFixed(0) + '%';
    abS.classList.toggle('cool', p.slideCd > 0.02); abS.querySelector('i').style.width = (sk2 * 100).toFixed(0) + '%';
    var abSUse = abS.querySelector('use'); if (abSUse) abSUse.setAttribute('href', G.topdown ? '#t-evade' : '#t-slide');
    // icon-button cooldown sweep rings
    var bDash = $('btnDash'), bSlide = $('btnSlide');
    if (bDash) { bDash.classList.toggle('cool', p.dashCd > 0.02); bDash.style.setProperty('--cd', dk.toFixed(3)); }
    if (bSlide) { bSlide.classList.toggle('cool', p.slideCd > 0.02); bSlide.style.setProperty('--cd', sk2.toFixed(3)); }
    // reload bar + v4.0 circular crosshair reload ring
    var rb = $('reloadBar');
    var rprog = clamp(p.reloadT / (p.reloadTotal || 1), 0, 1);
    if (p.reloading) { rb.classList.remove('hidden'); $('reloadFill').style.width = (rprog * 100).toFixed(0) + '%'; }
    else rb.classList.add('hidden');
    var rrEl = $('reloadRing'), rrArc = $('reloadRingArc');
    if (rrEl && rrArc) {
      if (p.reloading && !G.topdown && p.alive) {
        rrEl.classList.remove('hidden');
        var rrC = 113.1;
        rrArc.style.strokeDasharray = rrC.toFixed(1);
        rrArc.style.strokeDashoffset = (rrC * (1 - rprog)).toFixed(2);
      } else {
        rrEl.classList.add('hidden');
      }
    }
    // v4.0 subtle radial muzzle flash
    var mfEl = $('muzzleFlash');
    if (mfEl) mfEl.classList.toggle('on', (p.muzzleT || 0) > 0 && p.alive);
    // vignette
    var vig = p.hurtFlash || 0;
    if (p.alive && p.hp < (p.maxHp || 150) * 0.35) vig = Math.max(vig, 0.22 + 0.1 * Math.sin(G.time * 7));
    if (!p.alive) vig = Math.max(vig, 0.25);
    $('vignette').style.opacity = clamp(vig, 0, 0.85).toFixed(2);
    // v5.0 — hit vignette polish: directional crimson hurt arc follows the same hurtFlash pulse
    var haEl = $('hurtArc');
    if (haEl) haEl.style.opacity = p.alive ? clamp((p.hurtFlash || 0) * 1.05, 0, 0.8).toFixed(2) : '0';
    // scope range
    if (!G.topdown && RA.FPS.view.scoped && p.alive) {
      var fwdX = Math.sin(p.yaw) * Math.cos(p.pitch), fwdY = Math.sin(p.pitch), fwdZ = -Math.cos(p.yaw) * Math.cos(p.pitch);
      var hit = Core.raycastWorld(G.map, p.pos.x, p.pos.y + p.eyeY, p.pos.z, fwdX, fwdY, fwdZ, 130);
      $('scopeRange').textContent = hit ? Math.round(hit.t) : '--';
    }
    // death note
    var showDeath = !p.alive && G.state === 'playing' && !G.match.training && (G.match.teamSize > 1 || G.match.raid) && !Core.spectating();
    $('deathNote').classList.toggle('show', showDeath);
    // training hud
    if (G.match.training) {
      var tr = G.train;
      $('trainTime').textContent = Math.max(0, tr.time).toFixed(1);
      $('trainScore').textContent = Math.round(tr.score);
      $('trainAcc').textContent = (tr.shots ? Math.round(tr.hits / tr.shots * 100) : 100) + '%';
      var tbEl = $('trainBest');
      if (tbEl) {
        var prevBest = Math.max(0, G.save.train_best || 0);
        tbEl.textContent = Math.max(prevBest, Math.round(tr.score));
        var bw = $('trainBestWrap'); if (bw) bw.classList.toggle('newrec', Math.round(tr.score) > prevBest);
      }
      var tcEl = $('trainCombo');
      if (tcEl) {
        var hc = tr.hsCombo || 0;
        if (hc >= 2) {
          tcEl.classList.remove('hidden');
          tcEl.classList.toggle('hot', hc >= 4);
          var cn = $('trainComboN'); if (cn) cn.textContent = String(hc);
          var cs = $('trainComboSub'); if (cs) cs.textContent = '연속 헤드샷! 보너스 +' + Math.min(80, (hc - 1) * 10) + '점';
        } else tcEl.classList.add('hidden');
      }
    }
    // v6.0 — 🔫 between-round weapon swap button (roundend / countdown only, hidden in training)
    var swBtn = $('btnSwapWeapons');
    if (swBtn) {
      var showSw = !G.match.training && (G.state === 'roundend' || G.state === 'countdown');
      swBtn.classList.toggle('hidden', !showSw);
    }
    // throttle hotbar
    G.hudT = (G.hudT || 0) + dt;
    G.hudF = (G.hudF || 0) + 1;
    if (G.hudF % 6 === 0) RA.FPS.updateHotbar();
    if (G.boardOpen) { G.boardT = (G.boardT || 0) + dt; if (G.boardT > 0.3) { G.boardT = 0; renderScoreboard(); } }
  }

  /* ============================================================
     MAIN LOOP & FLOW
     ============================================================ */
  function updateFlow(dt) {
    if (Core.isPickerOpen()) return; // v6.0 — hold round/countdown timers while the loadout picker is open
    // timers for banners / callouts / killstreak
    if (G.bannerT > 0) { G.bannerT -= dt; if (G.bannerT <= 0 && !(G.state === 'countdown')) $('banner').classList.remove('show'); }
    if (G.calloutT > 0) { G.calloutT -= dt; if (G.calloutT <= 0) $('callout').classList.remove('show'); }
    if (G.killstreakT > 0) { G.killstreakT -= dt; if (G.killstreakT <= 0 && ksEl) ksEl.classList.remove('show'); }
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.comboN = 0; }
    if (G.annihilator && G.state === 'playing') Core.tickAnnihilator(dt);

    if (G.state === 'countdown') {
      G.countdown -= dt;
      var n = Math.ceil(G.countdown);
      if (G.countdown <= 0) {
        G.state = 'playing';
        // v4.0 — 3 · 2 · 1 · 시작! overlay right after the 4-slot picker closes
        Core.showCountdown('시작!', G.map.name + ' · ROUND ' + G.match.round, true);
        RA.Sfx.play('go');
      } else {
        if (G._lastCount !== n) {
          G._lastCount = n;
          Core.showCountdown(String(n), G.match.boss ? 'BOSS RAID · MEGA TITAN' : (G.match.ffa ? 'FREE FOR ALL · ROUND ' + G.match.round : 'ROUND ' + G.match.round + ' · ' + (G.match.raid ? '1대10 무쌍' : Core.teamLabel(G.match.teamSize || 1))), false);
          RA.Sfx.play('countdown');
        }
      }
    } else if (G.state === 'playing' && !G.match.training) {
      // v5.1 — real-time PvP: only the host's simulation is authoritative for team wipes;
      // guests receive `round_end` over Realtime and sync their score/round state.
      if (G.pvp && !G.pvp.authority) { /* guest: wait for host round_end */ }
      else {
      var a0 = 0, a1 = 0;
      for (var i = 0; i < G.ents.length; i++) { if (G.ents[i].alive) { if (G.ents[i].team === 0) a0++; else a1++; } }
      // v5.0 — 개인전 FFA: 먼저 킬 목표(5킬)를 달성하면 즉시 매치 승리, 아니면 최후 생존자 승리
      if (G.match.ffa && G.pstats.kills >= (G.match.killGoal || 5)) {
        G.match.score[0] = Math.max(G.match.score[0], G.match.firstTo - 1);
        roundWin(0);
      }
      else if (a1 === 0) roundWin(0);
      else if (a0 === 0) roundWin(1);
      }
    } else if (G.state === 'roundend') {
      G.stateTimer -= dt;
      if (G.stateTimer <= 0) {
        $('banner').className = '';
        if (G.match.over) finishMatch();
        else { G.match.round++; startRound(); }
      }
    }
  }

  var loopErrCount = 0, loopErrWarned = false;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (G.screen === 'hub') { if (RA.Hub && RA.Hub.frame) { try { RA.Hub.frame(ts); } catch (eH) {} } return; }
    if (G.screen !== 'game') return;
    if (!lastTs) { lastTs = ts; return; }
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    /* v22.0 — kill hit-stop: briefly slow the simulation for a punchy elimination impact */
    if (!G.topdown && RA.FPS && RA.FPS.timeScale) { var tsMul = RA.FPS.timeScale(ts); if (tsMul < 1) dt *= tsMul; }
    if (G.paused || G.state === 'matchend') return;
    try {
      G.time += dt;
      updateFlow(dt);
      if (G.state === 'matchend') return;
      if (Core.isPickerOpen()) { if (G.topdown) RA.TD.render(G.time); else RA.FPS.render(G.time); return; }
      if (G.state === 'playing') Core.checkKillZone();
      if (G.state === 'matchend' || G.screen !== 'game') return;
      if (G.online && RA.Online && RA.Online.tick) { RA.Online.tick(dt); if (G.state === 'matchend' || G.screen !== 'game') return; }
      if (G.pvp && RA.PVP && RA.PVP.tick) { RA.PVP.tick(dt); if (G.state === 'matchend' || G.screen !== 'game') return; }
      if (G.topdown) RA.TD.update(dt); else RA.FPS.update(dt);
      Core.updateStatuses(dt);
      if (G.state === 'matchend') return;
      // round end check also right after actions within same frame
      if (G.state === 'playing' && !G.match.training) {
        // handled in updateFlow next frame; also check now for snappier feel
      }
      if (G.topdown) RA.TD.render(G.time); else RA.FPS.render(G.time);
      updateHud(dt);
      loopErrCount = 0;
    } catch (err) {
      // v4.1 — one bad frame must never permanently freeze the arena: if WebGL was driving
      // the frame, drop to the 2D canvas fallback; after repeated failures return to the lobby.
      loopErrCount++;
      if (r && r.isGL && r.isGL()) { try { r.failWebGL(true); } catch (e2) {} }
      if (!loopErrWarned) { loopErrWarned = true; try { console.warn('frame error — recovering', err); } catch (e3) {} }
      lastTs = 0;
      if (loopErrCount === 60 && G.state === 'playing') {
        try { toast('일시적인 오류로 로비로 돌아왔습니다'); toLobby(); } catch (e5) {}
      }
    }
  }

  /* ============================================================
     BINDINGS & BOOT
     ============================================================ */
  /* ============================================================
     v7.0 — LANDSCAPE-ONLY EXPERIENCE (rotate overlay + safe orientation lock)
     ============================================================ */
  var orientationLockTried = false;
  function isTouchDevice() { return (navigator.maxTouchPoints > 0) || ('ontouchstart' in window); }
  Core.updateRotateLock = function () {
    var touch = isTouchDevice();
    var portrait = window.innerHeight > window.innerWidth;
    var on = !!(portrait && touch && window.innerWidth < 900);
    if (document.body) document.body.classList.toggle('rotate-lock', on);
    var ov = document.getElementById('rotateOverlay');
    if (ov) ov.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on && G && G.screen === 'game' && !G.paused && G.state !== 'matchend') { try { togglePause(); } catch (e) {} }
    return on;
  };
  Core.tryLockLandscape = function () {
    try {
      if (typeof screen !== 'undefined' && screen.orientation && screen.orientation.lock) {
        var pr = screen.orientation.lock('landscape');
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
  };
  function bindRotateOverlay() {
    window.addEventListener('resize', function () { Core.updateRotateLock(); });
    window.addEventListener('orientationchange', function () { setTimeout(Core.updateRotateLock, 120); setTimeout(Core.updateRotateLock, 420); });
    document.addEventListener('fullscreenchange', function () { Core.updateRotateLock(); if (document.fullscreenElement) Core.tryLockLandscape(); });
    function onFirstGesture() { if (!orientationLockTried) { orientationLockTried = true; if (window.innerHeight > window.innerWidth) Core.tryLockLandscape(); } }
    window.addEventListener('pointerdown', onFirstGesture, true);
    window.addEventListener('keydown', onFirstGesture, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) Core.updateRotateLock(); });
    Core.updateRotateLock();
  }

  function bindUI() {
    $('btnDeploy').addEventListener('click', function () { RA.Sfx.init(); RA.Sfx.play('ui'); Core.startMatch(); });
    $('deployFixed').addEventListener('click', function () { RA.Sfx.init(); RA.Sfx.play('ui'); Core.startMatch(); });
    var btnHub = $('btnHub');
    if (btnHub) btnHub.addEventListener('click', function () {
      RA.Sfx.init(); RA.Sfx.play('ui');
      if (RA.Hub && RA.Hub.isActive && RA.Hub.isActive()) { Core.closeSheet(); return; } // already in the 3D hub (or classic lobby sheet) → back to plaza
      if (RA.Hub && RA.Hub.enter) RA.Hub.enter();
    });
    // v9.0 — match sheet (⚔️ 매치 dock button)
    (function bindMatchSheet() {
      var ms = $('matchSheet'); if (!ms) return;
      ms.addEventListener('click', function (e) {
        if (e.target === ms) { Core.closeMatchSheet(); return; }
        var b = e.target && e.target.closest ? e.target.closest('[data-match-act]') : null;
        if (!b) return;
        e.preventDefault();
        var act = b.getAttribute('data-match-act');
        Core.closeMatchSheet();
        try { RA.Sfx.play('ui'); } catch (e0) {}
        if (act === 'quick') { Core.openSheet('online', { onlineTab: 'quick' }); return; }
        if (act === 'rooms') { Core.openSheet('online', { onlineTab: 'rooms' }); return; }
        if (act === 'classic') { Core.openSheet('lobby'); return; }
        if (act === 'duel') { G.sel.mode = 'duel'; Core.saveSet('mode', 'duel'); Core.startMatch(); return; }
        if (act === 'team2') { G.sel.mode = 'team'; G.sel.teamSize = 2; Core.saveSet('mode', 'team'); Core.saveSet('team_size', 2); Core.startMatch(); return; }
        if (act === 'team3') { G.sel.mode = 'team'; G.sel.teamSize = 3; Core.saveSet('mode', 'team'); Core.saveSet('team_size', 3); Core.startMatch(); return; }
        if (act === 'ffa') { G.sel.mode = 'ffa'; Core.saveSet('mode', 'ffa'); Core.startMatch(); return; }
        if (act === 'train') { G.sel.mode = 'train'; Core.saveSet('mode', 'train'); Core.startMatch(); return; }
        if (act === 'sniper1') { G.sel.mode = 'sniper1'; Core.saveSet('mode', 'sniper1'); Core.startMatch(); return; }
        if (act === 'melee') { G.sel.mode = 'melee'; Core.saveSet('mode', 'melee'); Core.startMatch(); return; }
        if (act === 'gungame') { G.sel.mode = 'gungame'; Core.saveSet('mode', 'gungame'); Core.startMatch(); return; }
        if (act === 'lowgrav') { G.sel.mode = 'lowgrav'; Core.saveSet('mode', 'lowgrav'); Core.startMatch(); return; }
        if (act === 'turbo') { G.sel.mode = 'turbo'; Core.saveSet('mode', 'turbo'); Core.startMatch(); return; }
      });
      var msx = $('matchSheetClose'); if (msx) msx.addEventListener('click', function () { Core.closeMatchSheet(); });
      // v12.0 — ESC also closes the match sheet (when no higher modal is on top)
      window.addEventListener('keydown', function (e) {
        if (e.code !== 'Escape' && e.key !== 'Escape') return;
        var mse = $('matchSheet'); if (!mse || mse.classList.contains('hidden')) return;
        var mdl2 = $('modal'); if (mdl2 && !mdl2.classList.contains('hidden')) return;
        var mlp2 = $('matchLoadoutModal'); if (mlp2 && !mlp2.classList.contains('hidden')) return;
        var mp2 = $('mapPickModal'); if (mp2 && !mp2.classList.contains('hidden')) return;
        e.preventDefault(); e.stopPropagation();
        Core.closeMatchSheet();
      }, true);
    })();
    bindRotateOverlay();
    // v4.0 — match-start 4-slot loadout picker bindings
    var mlpSlots = $('mlpSlots'), mlpPool = $('mlpPool');
    if (mlpSlots) mlpSlots.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-slot]') : null;
      if (!t || !picker.open) return;
      picker.slot = t.dataset.slot; RA.Sfx.play('ui'); renderPicker();
    });
    if (mlpPool) mlpPool.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-w]') : null;
      if (!t || !picker.open || !picker.draft) return;
      var wid = t.dataset.w;
      if (!pickerUnlocked(wid)) { RA.Sfx.play('deny'); return; }
      if (picker.draft[picker.slot] === wid) { RA.Sfx.play('ui'); return; }
      picker.draft[picker.slot] = wid; RA.Sfx.play('equip'); renderPicker();
    });
    var mlpOk = $('mlpConfirm');
    if (mlpOk) mlpOk.addEventListener('click', function () { Core.confirmMatchLoadout(); });
    var mlpNo = $('mlpCancel');
    if (mlpNo) mlpNo.addEventListener('click', function () { Core.cancelMatchLoadout(); });
    var mlpOpF = $('mlpOpFilter');
    if (mlpOpF) mlpOpF.addEventListener('click', function () {
      if (!picker.open || !Core.canCheat()) return;
      picker.opOnly = !picker.opOnly; RA.Sfx.play('ui'); renderPicker();
    });
    window.addEventListener('keydown', function (e) {
      if (!picker.open) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopPropagation(); Core.confirmMatchLoadout(); return; }
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); Core.cancelMatchLoadout(); return; }
      if (/^Digit[1-4]$/.test(e.code || '')) {
        var slot = SLOT_IDS[parseInt(e.code.slice(5), 10) - 1];
        if (slot) { picker.slot = slot; RA.Sfx.play('ui'); renderPicker(); e.preventDefault(); }
      }
    }, true);
    $('btnSettings').addEventListener('click', function () { RA.Sfx.play('ui'); openSettings(false); });
    $('btnSettings2').addEventListener('click', function () { RA.Sfx.play('ui'); openSettings(false); });
    var bs3 = $('btnSettings3'); if (bs3) bs3.addEventListener('click', function () { RA.Sfx.play('ui'); openSettings(false); });
    var bs4 = $('btnSettings4'); if (bs4) bs4.addEventListener('click', function () { RA.Sfx.play('ui'); openSettings(false); });
    ['questDaily', 'questWeekly', 'questMiles'].forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-claim]');
        if (t) Core.claimQuest(t.dataset.claim);
      });
    });
    $('btnPause').addEventListener('click', function () { RA.Sfx.play('click'); togglePause(); });
    var mqBtnEl = $('btnMapQuick');
    if (mqBtnEl) mqBtnEl.addEventListener('click', function () {
      if (!G || G.sel.mode === 'train') return;
      RA.Sfx.play('ui');
      Core.openMapPicker({ teamSize: lobbyTeamSize(), current: G.sel.map, onPick: function (id) { G.sel.map = id; Core.saveSet('map', id); renderLobby(); } });
    });
    var mpcX = $('mpcClose'); if (mpcX) mpcX.addEventListener('click', function () { RA.Sfx.play('ui'); Core.closeMapPicker(); });
    var mpcM = $('mapPickModal'); if (mpcM) mpcM.addEventListener('click', function (e) { if (e.target === mpcM) Core.closeMapPicker(); });
    var swBtnEl = $('btnSwapWeapons');
    if (swBtnEl) swBtnEl.addEventListener('click', function (e) { e.preventDefault(); RA.Sfx.play('ui'); Core.openIntermissionLoadout(); });
    var btnBoard = $('btnBoard');
    if (btnBoard) btnBoard.addEventListener('click', function () { RA.Sfx.play('click'); Core.toggleScoreboard(); });
    var btnSpNext = $('btnSpectateNext');
    if (btnSpNext) btnSpNext.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (Core.spectateNext(1)) RA.Sfx.play('ui');
    });
    var crvClose = $('crvClose');
    if (crvClose) crvClose.addEventListener('click', function () { closeCrateReveal(); });
    var crOv = $('crateOverlay');
    if (crOv) crOv.addEventListener('click', function (e) { if (e.target === crOv) closeCrateReveal(); });
    /* v25.0 — 10-pull result overlay close */
    var c10Close = $('c10Close');
    if (c10Close) c10Close.addEventListener('click', function () { closeCrate10(); });
    var c10Ov = $('crate10');
    if (c10Ov) c10Ov.addEventListener('click', function (e) { if (e.target === c10Ov) closeCrate10(); });
    Array.prototype.forEach.call(document.querySelectorAll('#tabbar .tab'), function (t) {
      t.addEventListener('click', function () { if (Core.openSheet) { var m = { play: 'lobby', armory: 'armory', quests: 'quests', online: 'online' }[t.dataset.tab]; if (m) { Core.openSheet(m); return; } } switchTab(t.dataset.tab); });
    });
    Array.prototype.forEach.call($('armoryTabs').children, function (b) {
      b.addEventListener('click', function () { G.armoryTab = b.dataset.armorytab; RA.Sfx.play('ui'); renderArmory(); });
    });
    Array.prototype.forEach.call($('topSizeSeg').children, function (b) {
      b.addEventListener('click', function () { G.sel.topSize = parseInt(b.dataset.size, 10); Core.saveSet('top_size', G.sel.topSize); RA.Sfx.play('ui'); renderLobby(); });
    });
    var tSizeSeg = $('teamSizeSeg');
    if (tSizeSeg) Array.prototype.forEach.call(tSizeSeg.children, function (b) {
      b.addEventListener('click', function () { G.sel.teamSize = parseInt(b.dataset.size, 10); Core.saveSet('team_size', G.sel.teamSize); RA.Sfx.play('ui'); renderLobby(); });
    });
    $('btnInfinite').addEventListener('click', function () {
      if (!G.match || !G.match.training || !G.train) return;
      G.train.infiniteAmmo = !G.train.infiniteAmmo;
      this.classList.toggle('on', G.train.infiniteAmmo);
      this.innerHTML = '∞ 무한 탄약 <b>' + (G.train.infiniteAmmo ? 'ON' : 'OFF') + '</b>';
      RA.Sfx.play('ui');
    });
    // ---- Admin in-game cheat drawer (visible only for verified admin session) ----
    var acBtn = $('adminCheatBtn');
    if (acBtn) acBtn.addEventListener('click', function () {
      RA.Sfx.play('ui');
      var dr = $('adminCheatDrawer');
      Core.openAdminCheatDrawer(!dr || dr.classList.contains('hidden'));
    });
    var acClose = $('adminCheatClose');
    if (acClose) acClose.addEventListener('click', function () { RA.Sfx.play('ui'); Core.openAdminCheatDrawer(false); });
    var acDrawer = $('adminCheatDrawer');
    if (acDrawer) {
      acDrawer.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-cheat-toggle]') : null;
        if (t) {
          if (!Core.canCheat()) return;
          var key = t.getAttribute('data-cheat-toggle');
          if (key === 'godMode' || key === 'oneShot' || key === 'infiniteAmmo') {
            Core.adminCheats[key] = !Core.adminCheats[key];
            RA.Sfx.play(Core.adminCheats[key] ? 'buy' : 'ui');
            syncAdminCheatUI();
          }
          return;
        }
        var ka = e.target && e.target.closest ? e.target.closest('#cheatKillAll') : null;
        if (ka) { RA.Sfx.play('ui'); Core.killAllEnemies(); return; }
        var hl = e.target && e.target.closest ? e.target.closest('#cheatHeal') : null;
        if (hl) { RA.Sfx.play('buy'); Core.healPlayer(); return; }
      });
    }
    var spd = $('cheatSpeed');
    if (spd) spd.addEventListener('input', function () {
      if (!Core.canCheat()) return;
      var v = parseFloat(spd.value);
      if (!(v === v)) return;
      Core.adminCheats.speed = clamp(v, 1, 2.5);
      syncAdminCheatUI();
    });
    var jmp = $('cheatJump');
    if (jmp) jmp.addEventListener('input', function () {
      if (!Core.canCheat()) return;
      var v = parseFloat(jmp.value);
      if (!(v === v)) return;
      Core.adminCheats.jump = clamp(v, 1, 2.2);
      syncAdminCheatUI();
    });
    // modal actions
    $('modalCard').addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]');
      if (!t) return;
      var act = t.dataset.act;
      if (act === 'resume') { RA.Sfx.play('click'); togglePause(); }
      else if (act === 'forfeit') { RA.Sfx.play('click'); forfeit(); }
      else if (act === 'lobby') { RA.Sfx.play('click'); toLobby(); }
      else if (act === 'rematch') { RA.Sfx.play('click'); closeModal(); Core.startMatch(); }
      else if (act === 'retryTrain') { RA.Sfx.play('click'); closeModal(); G.sel.mode = 'train'; Core.startMatch(); }
      else if (act === 'openSettings') { RA.Sfx.play('ui'); openSettings(true); }
      else if (act === 'swapWeapons') { RA.Sfx.play('ui'); closeModal(); G.paused = false; lastTs = 0; Core.openIntermissionLoadout(); }
      else if (act === 'closeSettings') { RA.Sfx.play('click'); closeSettingsResume(); }
      else if (act === 'modalClose') {
        RA.Sfx.play('click');
        var fp = $('modalCard').dataset.fromPause;
        if (fp === '1' || fp === '0') closeSettingsResume();
        else if (G.paused) togglePause();
        else if (G.state === 'matchend') toLobby();
        else closeModal();
      }
    });
    $('modal').addEventListener('click', function (e) {
      if (e.target !== $('modal')) return;
      if ($('modalCard').dataset.fromPause === '1' || $('modalCard').dataset.fromPause === '0') closeSettingsResume();
    });
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'Escape') return;
      var crOv = $('crateOverlay');
      if (crOv && !crOv.classList.contains('hidden')) { closeCrateReveal(); return; }
      if (!$('modal').classList.contains('hidden')) {
        if ($('modalCard').dataset.fromPause !== undefined) closeSettingsResume();
        else if (G.paused) togglePause();
      } else if (G.screen === 'game' && !G.paused) togglePause();
    });
    // touch / PC input detection (last input wins; PC = manual aim & NO auto-fire)
    // v4.4 — hybrid laptops (touchscreen + mouse/trackpad) must NOT be locked into touch mode by
    // navigator.maxTouchPoints: the two modes are exclusive and follow the pointer actually used.
    // (body.touch + body.pc-input together used to keep the touch overlay #lookZone on top of the
    //  game canvas, swallowing every mouse click so PC players on touchscreen laptops couldn't fire.)
    function setInputMode(mode) {
      var b = document.body.classList;
      if (mode === 'touch') { b.add('touch'); b.remove('pc-input'); }
      else { b.add('pc-input'); b.remove('touch'); }
    }
    (function () {
      var touchHw = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
      var fine = false;
      try { fine = !!(window.matchMedia && matchMedia('(any-pointer: fine)').matches); } catch (e0) {}
      // A device that has BOTH a fine pointer (mouse/trackpad) and touch is a PC first.
      if (touchHw && !fine) setInputMode('touch');
      else setInputMode('pc-input');
    })();
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') setInputMode('touch');
      else if (e.pointerType === 'mouse' || e.pointerType === 'pen') setInputMode('pc-input');
    }, true);
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && !document.body.classList.contains('pc-input')) setInputMode('pc-input');
    }, true);
    window.addEventListener('keydown', function (e) {
      if (/^(Key[WASD]|Space|ShiftLeft|ShiftRight|Key[CRQE]|Tab|Digit[0-9]|Arrow)/.test(e.code || '')) setInputMode('pc-input');
    }, true);
    window.addEventListener('resize', function () { lastTs = 0; if (r && r.resize) r.resize(); });
    window.addEventListener('orientationchange', function () { lastTs = 0; setTimeout(function () { if (r && r.resize) r.resize(); }, 150); });
    if (window.ResizeObserver) {
      try {
        var ro = new ResizeObserver(function () { lastTs = 0; if (r && r.resize) r.resize(); });
        ro.observe(document.getElementById('app'));
      } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden && G.screen === 'game' && !G.paused && G.state !== 'matchend') togglePause(); if (!document.hidden) Core.loadConfig(); });
  }

  Core.init = function () {
    G = RA.G = {
      screen: 'lobby', tab: 'play', paused: false, time: 0, state: 'lobby',
      sel: { mode: 'duel', topSize: 1, teamSize: 3, map: 'arena', diff: 'normal' },
      save: loadSave(), match: null, ents: [], targets: [], projectiles: [], topdown: false, map: null, train: null,
      mapId: 'arena', diff: 'normal', pstats: { kills: 0, deaths: 0, headshots: 0, damage: 0 },
      comboT: 0, comboN: 0, stateTimer: 0, countdown: 0, bannerT: 0, calloutT: 0, armoryWeapon: 'ar', armoryTab: 'skins', armoryCat: 'all', armorySlot: null, quests: null,
      crateBusy: false, crateLast: null, boardOpen: false, boardPinned: false, boardHeld: false,
      armorySkinFilter: 'all', armorySkinPreset: 1,
      spectate: null
    };
    G.armorySkinPreset = G.save.skin_preset_cur || 1;
    G.quests = loadQuests();
    G.achv = loadAchv();
    G.sel.mode = G.save.mode; G.sel.map = G.save.map; G.sel.diff = G.save.diff; G.sel.topSize = G.save.top_size; G.sel.teamSize = G.save.team_size;
    RA.Sfx.setEnabled(!!G.save.sound);
    bannerEl = $('banner'); calloutEl = $('callout'); hitmarkerEl = $('hitmarker'); killfeedEl = $('killfeed');
    cdEl = $('matchCountdown'); cdNumEl = $('matchCountdownNum'); cdSubEl = $('matchCountdownSub');
    ksEl = $('killstreak'); ksTxtEl = $('killstreakTxt'); ksSubEl = $('killstreakSub');
    r = new RA.Renderer($('gl'));
    Core.getRenderer = function () { return r; };
    RA.FPS.init(G, r, $('fx'));
    RA.TD.init(G, $('td'));
    bindUI();
    if (Core.updateRotateLock) Core.updateRotateLock();
    renderLobby();
    if (RA.Auth && RA.Auth.init) { try { RA.Auth.init(G); } catch (e) {} }
    if (RA.Online && RA.Online.init) { try { RA.Online.init(G); } catch (e2) {} }
    Core.loadConfig();
    // v9.0 — entry goes STRAIGHT into the walkable 3D lobby hub (no 2D menu screen first)
    if (RA.Hub && RA.Hub.enter) { try { RA.Hub.enter(); } catch (eHub0) {} }
    /* v26.0 — ?preset=RA-P... share link → confirm modal (never auto-applies) */
    try { Core.presetLinkBoot(); } catch (ePl0) {}
    /* v31.0 — ?set=RA-SET:... settings backup link → confirm modal (never auto-applies) */
    try { Core.settingsLinkBoot(); } catch (eSl0) {}
    RA.test = {
      G: G,
      start: function (opts) {
        if (opts) {
          if (opts.mode) G.sel.mode = opts.mode;
          if (opts.map) G.sel.map = opts.map;
          if (opts.diff) G.sel.diff = opts.diff;
          if (opts.topSize) G.sel.topSize = opts.topSize;
          if (opts.teamSize) G.sel.teamSize = opts.teamSize;
        }
        Core.startMatch({ skipPicker: true });
      },
      openPicker: function (opts) {
        if (opts) {
          if (opts.mode) G.sel.mode = opts.mode;
          if (opts.map) G.sel.map = opts.map;
          if (opts.diff) G.sel.diff = opts.diff;
          if (opts.topSize) G.sel.topSize = opts.topSize;
          if (opts.teamSize) G.sel.teamSize = opts.teamSize;
        }
        Core.startMatch(opts || {});
      },
      entityCounts: function () {
        var c = { ally: 0, enemy: 0 };
        G.ents.forEach(function (e) { if (!e.isPlayer) { if (e.team === 0) c.ally++; else c.enemy++; } });
        return c;
      },
      crateState: function () {
        var c = G.crateLast; if (!c) return null;
        return { kind: c.kind, reward: { kind: c.reward.kind, name: c.reward.name, rarity: c.reward.rarity, dup: !!c.reward.dup, refund: c.reward.refund || 0, skinId: c.reward.skin ? c.reward.skin.id : null, amount: c.reward.amount || 0 } };
      },
      /* v24.0 — test hook: open the reveal card directly for a given crate kind / rarity / duplicate flag */
      revealPreview: function (kind, rarity, dup) {
        var sk = RA.SKINS.filter(function (x) { return x.rarity === rarity && x.id !== 'classic' && (kind !== 'pattern' || (x.pat | 0) > 0); })[0] || RA.SKINS[1];
        var reward = { kind: 'skin', skin: sk, rarity: rarity, name: sk.name + ' 스킨', sub: sk.sub, icon: 'i-ar', wid: 'ar', dup: !!dup, refund: 1, note: dup ? '이미 보유 중인 스킨! 중복 보상 +1 🔑!' : 'NEW! AR에 자동 장착됐습니다.' };
        G.crateLast = { kind: kind, reward: reward };
        var ov = $('crateOverlay'); if (ov) { ov.classList.remove('hidden'); ov.classList.toggle('patterncrate', kind === 'pattern'); }
        revealCrate(kind, reward, kind === 'pattern');
        return RA.test.crateState();
      },
      /* v27.0 — test hook: record a crate result through the same history path (pity · skin counts) */
      crateHistRecord: function (kind, rar, skinId, dup) {
        var sk = RA.SKIN_BY_ID[skinId] || RA.SKINS[1];
        return crateHistoryRecord(kind || 'pattern', { rarity: rar || 'rare', skin: sk, name: sk.name + ' 스킨', dup: !!dup, refund: dup ? 1 : 0 });
      },
      /* v25.0 — 10-pull test hooks: last real 10-pull summary + deterministic preview reveal */
      crate10State: function () { return G.crateLast10 || null; },
      crate10Preview: function (rarIds, dupIdx) {
        var list = (rarIds && rarIds.length ? rarIds : ['rare', 'epic', 'legendary', 'rare', 'epic', 'rare', 'legendary', 'epic', 'rare', 'rare']).map(function (rar, i) {
          var pool = crateSkinPool(rar, true);
          var sk = pool[i % pool.length] || RA.SKINS[1];
          var dup = Array.isArray(dupIdx) ? dupIdx.indexOf(i) >= 0 : (i % 3 === 0);
          var wdef = RA.WEAPONS[G.armoryWeapon || 'ar'] || RA.WEAPONS.ar;
          return { kind: 'skin', skin: sk, rarity: sk.rarity, name: sk.name + ' 스킨', sub: sk.sub, icon: 'i-' + wdef.icon, wid: G.armoryWeapon || 'ar', dup: dup, refund: dup ? 1 : 0 };
        });
        var sum = summariseCrate10(list, 'pattern');
        G.crateBusy = true;
        var ov = $('crateOverlay'); if (ov) ov.classList.add('hidden');
        showCrate10('pattern', list, sum);
        return sum;
      }
    };
    requestAnimationFrame(loop);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Core.init);
  else Core.init();
})(window.RA);
