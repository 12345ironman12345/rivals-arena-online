/* RIVALS ARENA — 3D Online · Supabase online layer (Phase 2)
   - Anonymous player identity (uuid + device token) kept in this browser only.
   - Global leaderboard via SECURITY DEFINER RPCs (no direct table writes from anon).
   - Global notice + shop price multiplier read from public.app_settings.
   - Admin settings panel verified against a bcrypt hash stored in private.admin_auth.
   Only the public project URL and the public publishable key live here. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';

  var Supa = RA.Supa = {};
  var BASE = 'https://vldrkgimusphjtegamzt.supabase.co';
  var KEY = 'sb_publishable_8ONhWd_DseCzG-69HC11nA_q4pBaIaX';
  var ID_KEY = 'ra_supa_player_v1';

  Supa.on = true;
  Supa.url = BASE;
  Supa.me = null;        // last synced own row {id, nickname, rp, wins, losses, kills, keys, rank, updated_at}
  Supa.settings = null;  // last loaded app_settings row
  Supa.adminPw = null;   // memory only — never stored
  Supa.ui = { view: 'player', msg: '', msgCls: '', busy: false, players: null, settingsDraft: null };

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

  function loadIdentity() {
    try {
      var raw = storeGet(ID_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o.id === 'string' && /^[0-9a-f-]{36}$/i.test(o.id) && typeof o.token === 'string' && o.token.length >= 16) {
          return { id: o.id, token: o.token, nickname: typeof o.nickname === 'string' ? o.nickname : '' };
        }
      }
    } catch (e) {}
    var fresh = { id: uuid4(), token: randToken(), nickname: '' };
    storeSet(ID_KEY, JSON.stringify(fresh));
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
    storeSet(ID_KEY, JSON.stringify(IDN));
    return n;
  };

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
    return fetch(BASE + '/rest/v1/app_settings?id=eq.1&select=notice_text,notice_enabled,shop_discount,updated_at', { headers: headers() })
      .then(function (res) { return res.json(); })
      .then(function (rows) {
        var row = (rows && rows[0]) || null;
        if (!row) return null;
        Supa.settings = row;
        var m = Number(row.shop_discount);
        if (!(m === m) || m < 0.1 || m > 5) m = 1;
        var ts = Date.parse(row.updated_at);
        return {
          ok: true,
          announcement: {
            enabled: !!row.notice_enabled,
            text: typeof row.notice_text === 'string' ? row.notice_text : '',
            updated_at: isNaN(ts) ? 0 : Math.floor(ts / 1000)
          },
          price_multiplier: Math.round(m * 100) / 100
        };
      })
      .catch(function () { return null; });
  };

  /* ----------------------------------------------------------- player sync */
  var syncing = false, syncQueued = false;

  Supa.syncFromSave = function (save) {
    if (!IDN.nickname) return Promise.resolve(null);
    var s = save || (RA.G && RA.G.save);
    if (!s) return Promise.resolve(null);
    if (syncing) { syncQueued = true; return Promise.resolve(Supa.me); }
    syncing = true;
    var args = {
      p_id: IDN.id, p_token: IDN.token, p_nickname: IDN.nickname,
      p_kills: parseInt(s.kills, 10) || 0, p_wins: parseInt(s.wins, 10) || 0,
      p_losses: parseInt(s.losses, 10) || 0, p_rp: parseInt(s.rp, 10) || 0,
      p_keys: parseInt(s.keys, 10) || 0
    };
    return rpc('player_sync', args).then(function (d) {
      syncing = false;
      if (d && d.ok && d.me) Supa.me = d.me;
      else if (d && d.error === 'BANNED') toast('이 플레이어는 차단되어 랭킹 동기화가 중지되었습니다');
      else if (d && d.error === 'TOKEN_MISMATCH') toast('플레이어 ID가 일치하지 않아 기록을 올리지 못했습니다');
      if (syncQueued) { syncQueued = false; try { Supa.syncFromSave(s); } catch (e) {} }
      return Supa.me;
    });
  };

  Supa.leaderboard = function (sort) {
    var map = { rp: 'rp', wins: 'wins', kills: 'kills', keys: 'keys', duel: 'wins' };
    return rpc('leaderboard_list', { p_sort: map[sort] || 'rp', p_limit: 50, p_me: IDN.id });
  };

  /* --------------------------------------------------------- admin helpers */
  Supa.adminVerify = function (pw) { return rpc('admin_verify', { p_password: pw }); };
  Supa.adminListPlayers = function (pw) { return rpc('admin_list_players', { p_password: pw, p_limit: 100 }); };
  Supa.adminBan = function (pw, id, banned) { return rpc('admin_ban_player', { p_password: pw, p_id: id, p_banned: !!banned }); };
  Supa.adminSetSettings = function (pw, o) {
    return rpc('admin_set_settings', {
      p_password: pw, p_notice_text: o.notice_text, p_notice_enabled: !!o.notice_enabled,
      p_shop_discount: Number(o.shop_discount)
    });
  };

  /* --------------------------------------------------------------- modal */
  Supa.closeModal = function () {
    var ov = $('authOverlay'); if (ov) ov.classList.add('hidden');
    Supa.adminPw = null;
    Supa.ui.players = null;
    Supa.ui.busy = false;
    if (RA.Core && RA.Core.syncCursor) { try { RA.Core.syncCursor(); } catch (e) {} }
  };

  Supa.openModal = function (view) {
    Supa.ui.view = view === 'admin' ? 'admin' : 'player';
    Supa.ui.msg = ''; Supa.ui.msgCls = '';
    var card = $('authCard');
    var ov = $('authOverlay');
    if (card) Supa.renderModal(card);
    if (ov) ov.classList.remove('hidden');
    if (RA.Core && RA.Core.syncCursor) { try { RA.Core.syncCursor(); } catch (e) {} }
  };

  Supa.setMsg = function (text, cls) {
    Supa.ui.msg = text || ''; Supa.ui.msgCls = cls || 'err';
    var el = $('supaMsg');
    if (el) { el.textContent = Supa.ui.msg; el.classList.toggle('show', !!Supa.ui.msg); el.style.color = Supa.ui.msgCls === 'ok' ? '#7dffb0' : ''; }
  };

  function msgHtml() {
    var style = Supa.ui.msgCls === 'ok' ? ' style="color:#0a8f4d;font-weight:700"' : '';
    return '<div class="auth-msg' + (Supa.ui.msg ? ' show' : '') + '" id="supaMsg" role="alert" aria-live="polite"' + style + '>' + esc(Supa.ui.msg) + '</div>';
  }

  function statCardHtml() {
    var me = Supa.me;
    var nick = IDN.nickname || '닉네임 미설정';
    var rank = me && me.rank ? '#' + me.rank + '위' : '순위 집계 전';
    var h = '<div class="auth-status-card' + (IDN.nickname ? '' : ' guest') + '">' +
      '<div class="asc-ic">' + (IDN.nickname ? '🏆' : '🙂') + '</div>' +
      '<div class="asc-info"><b>' + esc(nick) + '</b><span>' + esc(rank) +
        (me ? ' · RP ' + fmt(me.rp) : '') + '</span></div>' +
      '<em class="auth-role-badge user">' + (IDN.nickname ? '온라인' : '게스트') + '</em></div>';
    h += '<div class="auth-mini-stats">' +
      '<span>RP <b>' + fmt(me ? me.rp : 0) + '</b></span>' +
      '<span>승리 <b>' + fmt(me ? me.wins : 0) + '</b></span>' +
      '<span>킬 <b>' + fmt(me ? me.kills : 0) + '</b></span>' +
      '<span>열쇠 <b>' + fmt(me ? me.keys : 0) + '</b></span>' +
      '</div>';
    return h;
  }

  function playerViewHtml() {
    var h = '<div class="auth-account">';
    h += statCardHtml();
    h += '<form class="auth-form" id="supaNickForm" autocomplete="off" novalidate>' +
      '<label class="auth-field" for="supaNick"><span>닉네임 <em>1~16자 · 전 세계 랭킹에 표시</em></span>' +
      '<input id="supaNick" name="nickname" type="text" maxlength="16" autocomplete="nickname" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="닉네임을 입력하세요" value="' + esc(IDN.nickname) + '"></label>' +
      msgHtml() +
      '<button class="auth-submit yellow" id="supaNickSave" type="submit">닉네임 저장 · 랭킹 참여</button>' +
      '</form>';
    h += '<p class="auth-note">가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬 · 열쇠)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.</p>';
    h += '<button type="button" class="auth-submit blue" id="supaAdminOpen">👑 관리자 설정</button>';
    h += '<button type="button" class="auth-guest" id="supaClose2">계속 플레이</button>';
    h += '</div>';
    return h;
  }

  function adminLoginHtml() {
    return '<div class="auth-account"><form class="auth-form" id="supaAdminForm" autocomplete="off" novalidate>' +
      '<label class="auth-field" for="supaAdminPw"><span>관리자 비밀번호</span>' +
      '<input id="supaAdminPw" name="password" type="password" maxlength="64" autocomplete="current-password" enterkeyhint="go" placeholder="관리자 비밀번호"></label>' +
      msgHtml() +
      '<button class="auth-submit red" id="supaAdminSubmit" type="submit">👑 확인</button>' +
      '</form><p class="auth-note">관리자 설정에서 전체 공지 · 상점 가격 배율 · 플레이어 차단을 변경할 수 있습니다. 비밀번호는 이 화면 세션에만 머무릅니다.</p>' +
      '<button type="button" class="auth-guest" id="supaBackPlayer">← 돌아가기</button></div>';
  }

  function adminPanelHtml() {
    var st = Supa.ui.settingsDraft || {
      notice_text: (Supa.settings && Supa.settings.notice_text) || '',
      notice_enabled: !!(Supa.settings && Supa.settings.notice_enabled),
      shop_discount: Supa.settings ? Number(Supa.settings.shop_discount) || 1 : 1
    };
    var h = '<div class="auth-account" style="text-align:left">';
    h += '<div class="auth-status-card admin"><div class="asc-ic">👑</div><div class="asc-info"><b>관리자 설정</b><span>공지 · 상점 배율 · 플레이어 관리</span></div><em class="auth-role-badge admin">ADMIN</em></div>';
    h += '<form class="auth-form" id="supaSetForm" autocomplete="off" novalidate style="text-align:left">';
    h += '<label class="auth-field" for="supaNoticeText"><span>전체 공지 문구 <em id="supaNoticeCount">' + esc(st.notice_text.length) + ' / 160</em></span>' +
      '<textarea id="supaNoticeText" maxlength="160" rows="2" style="width:100%;resize:vertical;font:inherit;padding:8px 10px;border-radius:10px;border:2px solid var(--ink);background:#fff;color:var(--ink)">' + esc(st.notice_text) + '</textarea></label>';
    h += '<label class="auth-field" for="supaNoticeOn" style="display:flex;align-items:center;gap:8px;flex-direction:row"><input id="supaNoticeOn" type="checkbox"' + (st.notice_enabled ? ' checked' : '') + ' style="width:18px;height:18px"><span>로비 상단에 공지 배너 표시</span></label>';
    h += '<label class="auth-field" for="supaDiscount"><span>상점 가격 배율 <em>1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)</em></span>' +
      '<input id="supaDiscount" type="number" min="0.1" max="5" step="0.05" value="' + esc(st.shop_discount) + '" style="width:100%;font:inherit;padding:8px 10px;border-radius:10px;border:2px solid var(--ink);background:#fff;color:var(--ink)"></label>';
    h += msgHtml();
    h += '<button class="auth-submit yellow" id="supaSetSave" type="submit">💾 설정 저장</button>';
    h += '</form>';

    h += '<div class="on-foot-note" style="margin:14px 0 6px;font-weight:700">플레이어 (' + (Supa.ui.players ? Supa.ui.players.length : 0) + '명)</div>';
    var pl = Supa.ui.players;
    if (!pl) h += '<div class="auth-note">불러오는 중...</div>';
    else if (!pl.length) h += '<div class="auth-note">아직 등록된 플레이어가 없습니다.</div>';
    else {
      h += '<div style="max-height:220px;overflow:auto;border:2px solid var(--ink);border-radius:12px;background:#fff">';
      pl.forEach(function (p) {
        h += '<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid rgba(0,0,0,.08);color:#111;font-size:12.5px">' +
          '<b style="min-width:18px">' + (p.rank || '-') + '</b>' +
          '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.nickname) +
            (p.is_banned ? ' <em style="color:#c00;font-style:normal">차단됨</em>' : '') + '</span>' +
          '<span style="opacity:.75">RP ' + fmt(p.rp) + ' · 승 ' + fmt(p.wins) + ' · 킬 ' + fmt(p.kills) + '</span>' +
          '<button type="button" data-supa-ban="' + esc(p.id) + '" data-supa-banned="' + (p.is_banned ? '1' : '0') + '" class="on-btn" style="padding:2px 8px;font-size:11px">' + (p.is_banned ? '해제' : '차단') + '</button>' +
          '</div>';
      });
      h += '</div>';
    }
    h += '<button type="button" class="auth-submit blue" id="supaRefreshPlayers" style="margin-top:10px">🔄 플레이어 새로고침</button>';
    h += '<button type="button" class="auth-guest" id="supaAdminOut">관리자 로그아웃 · 닫기</button>';
    h += '</div>';
    return h;
  }

  Supa.renderModal = function (card) {
    if (!card) return;
    var head = '<div class="ra-modal-head"><div><div class="rm-kicker">RIVALS ARENA · ONLINE</div><h2>' +
      (Supa.ui.view === 'player' ? '온라인 프로필' : '관리자 설정') + '</h2></div>' +
      '<button type="button" class="ra-x" id="supaClose" aria-label="닫기">✕</button></div>';
    var bar = '<div class="auth-netbar ok" id="authNetBar" data-state="ok" role="status" aria-live="polite">' +
      '<b>🟢 Supabase 온라인 서버 연결됨</b><span>전 세계 랭킹 · 자동 동기화</span></div>';
    var body;
    if (Supa.ui.view === 'player') body = playerViewHtml();
    else body = Supa.adminPw ? adminPanelHtml() : adminLoginHtml();
    card.innerHTML = head + bar + body;
    bindModal();
  };

  function bindModal() {
    var c = $('supaClose'); if (c) c.addEventListener('click', function () { sfx('ui'); Supa.closeModal(); });
    var c2 = $('supaClose2'); if (c2) c2.addEventListener('click', function () { sfx('ui'); Supa.closeModal(); });
    var ao = $('supaAdminOpen');
    if (ao) ao.addEventListener('click', function () {
      sfx('ui'); Supa.ui.view = 'admin'; Supa.ui.msg = ''; Supa.ui.msgCls = '';
      Supa.renderModal($('authCard'));
    });
    var bp = $('supaBackPlayer');
    if (bp) bp.addEventListener('click', function () {
      sfx('ui'); Supa.ui.view = 'player'; Supa.ui.msg = ''; Supa.renderModal($('authCard'));
    });
    var out = $('supaAdminOut');
    if (out) out.addEventListener('click', function () { sfx('ui'); Supa.closeModal(); });

    var nf = $('supaNickForm');
    if (nf) nf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (Supa.ui.busy) return;
      var raw = ($('supaNick') ? $('supaNick').value : '') || '';
      var n = Supa.setNickname(raw);
      if (!n) { Supa.setMsg('닉네임을 1~16자로 입력해 주세요'); sfx('deny'); return; }
      Supa.ui.busy = true;
      $('supaNick').value = n;
      Supa.syncFromSave(RA.G && RA.G.save).then(function (me) {
        Supa.ui.busy = false;
        Supa.setMsg(me ? '저장됨 · 현재 ' + me.rank + '위 (RP ' + fmt(me.rp) + ')' : '닉네임이 저장되었습니다', 'ok');
        try { if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons(); } catch (e1) {}
        try { if (RA.Online && RA.Online.refresh) RA.Online.refresh(); } catch (e2) {}
        sfx('buy');
        Supa.renderModal($('authCard'));
      });
    });

    var af = $('supaAdminForm');
    if (af) af.addEventListener('submit', function (e) {
      e.preventDefault();
      if (Supa.ui.busy) return;
      var pw = ($('supaAdminPw') ? $('supaAdminPw').value : '') || '';
      if (!pw) { Supa.setMsg('관리자 비밀번호를 입력해 주세요'); sfx('deny'); return; }
      Supa.ui.busy = true;
      Supa.adminVerify(pw).then(function (r) {
        Supa.ui.busy = false;
        if (r && r.ok) {
          Supa.adminPw = pw;
          Supa.ui.msg = ''; Supa.ui.msgCls = '';
          Supa.ui.players = null; Supa.ui.settingsDraft = null;
          Supa.renderModal($('authCard'));
          Supa.adminListPlayers(pw).then(function (r2) {
            if (r2 && r2.ok) { Supa.ui.players = r2.players || []; Supa.renderModal($('authCard')); }
            else { Supa.setMsg((r2 && r2.error) || '플레이어 목록을 불러오지 못했습니다'); }
          });
          try { Supa.loadConfig(); } catch (e3) {}
          sfx('buy');
        } else { Supa.setMsg((r && r.error) || '관리자 비밀번호가 올바르지 않습니다'); sfx('deny'); }
      });
    });

    var sf = $('supaSetForm');
    if (sf) sf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (Supa.ui.busy || !Supa.adminPw) return;
      var txt = ($('supaNoticeText') ? $('supaNoticeText').value : '') || '';
      var on = !!($('supaNoticeOn') && $('supaNoticeOn').checked);
      var disc = parseFloat($('supaDiscount') ? $('supaDiscount').value : '1');
      if (!(disc === disc)) disc = 1;
      Supa.ui.busy = true;
      Supa.adminSetSettings(Supa.adminPw, { notice_text: txt, notice_enabled: on, shop_discount: disc }).then(function (r) {
        Supa.ui.busy = false;
        if (r && r.ok && r.settings) {
          Supa.settings = r.settings;
          Supa.ui.settingsDraft = null;
          Supa.setMsg('설정이 저장되었습니다', 'ok');
          try {
            if (RA.Core && RA.Core.applyConfig) {
              RA.Core.applyConfig({
                ok: true,
                announcement: { enabled: !!r.settings.notice_enabled, text: r.settings.notice_text || '', updated_at: Math.floor(Date.parse(r.settings.updated_at) / 1000) || 0 },
                price_multiplier: Number(r.settings.shop_discount) || 1
              });
            }
          } catch (e4) {}
          sfx('buy');
          Supa.renderModal($('authCard'));
          Supa.setMsg('설정이 저장되었습니다', 'ok');
        } else { Supa.setMsg((r && r.error) || '설정 저장에 실패했습니다'); sfx('deny'); }
      });
    });

    var nt = $('supaNoticeText');
    if (nt) nt.addEventListener('input', function () {
      Supa.ui.settingsDraft = Supa.readDraft();
      var cc = $('supaNoticeCount');
      if (cc) cc.textContent = (nt.value || '').length + ' / 160';
    });
    var no = $('supaNoticeOn');
    if (no) no.addEventListener('change', function () { Supa.ui.settingsDraft = Supa.readDraft(); });
    var dc = $('supaDiscount');
    if (dc) dc.addEventListener('input', function () { Supa.ui.settingsDraft = Supa.readDraft(); });

    var rp = $('supaRefreshPlayers');
    if (rp) rp.addEventListener('click', function () {
      if (!Supa.adminPw) return;
      sfx('ui');
      Supa.adminListPlayers(Supa.adminPw).then(function (r) {
        if (r && r.ok) Supa.ui.players = r.players || [];
        Supa.renderModal($('authCard'));
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#authCard [data-supa-ban]'), function (b) {
      b.addEventListener('click', function () {
        if (!Supa.adminPw) return;
        var id = b.getAttribute('data-supa-ban');
        var was = b.getAttribute('data-supa-banned') === '1';
        b.disabled = true;
        Supa.adminBan(Supa.adminPw, id, !was).then(function (r) {
          if (r && r.ok) {
            if (Supa.ui.players) {
              for (var i = 0; i < Supa.ui.players.length; i++) if (Supa.ui.players[i].id === id) Supa.ui.players[i].is_banned = !was;
            }
            toast(!was ? '플레이어를 차단했습니다' : '차단을 해제했습니다');
            sfx(was ? 'buy' : 'deny');
          } else toast((r && r.error) || '처리에 실패했습니다');
          Supa.renderModal($('authCard'));
        });
      });
    });
  }

  Supa.readDraft = function () {
    return {
      notice_text: ($('supaNoticeText') ? $('supaNoticeText').value : '') || '',
      notice_enabled: !!($('supaNoticeOn') && $('supaNoticeOn').checked),
      shop_discount: parseFloat($('supaDiscount') ? $('supaDiscount').value : '1') || 1
    };
  };

  /* ----------------------------------------------------------------- boot */
  var booted = false;
  Supa.boot = function () {
    if (booted) return; booted = true;
    // wipe the in-memory admin password when the page is hidden / closed
    try {
      window.addEventListener('pagehide', function () { Supa.adminPw = null; });
      document.addEventListener('visibilitychange', function () { if (document.hidden) Supa.adminPw = null; });
      window.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' && e.code !== 'Escape') return;
        var ov = $('authOverlay');
        if (ov && !ov.classList.contains('hidden')) { Supa.closeModal(); }
      });
    } catch (e) {}
    // guests who already picked a nickname resume their cloud row right away
    if (IDN.nickname && RA.G && RA.G.save) {
      Supa.syncFromSave(RA.G.save).then(function () {
        try { if (RA.Auth && RA.Auth.refreshButtons) RA.Auth.refreshButtons(); } catch (e2) {}
      });
    }
  };
})(window.RA);
