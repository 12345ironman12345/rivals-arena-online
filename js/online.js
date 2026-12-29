/* RIVALS ARENA — Online (v3.7): leaderboard, async 1v1 challenges & room-code score races.
   Talks to the Flask backend under api/online/* with the player's account token.
   Polling is scoped: room polling runs only while the online room screen is visible
   and stops immediately when the room ends, the player leaves, or the tab changes. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Online = RA.Online = {};
  var $ = function (id) { return document.getElementById(id); };
  var G = null;
  var ROOM_SESSION_KEY = 'ra_on_room';
  var POLL_MS = 2500;
  var STATIC_MODE = (typeof window !== 'undefined' && window.__ONLINE_MODE__ === 'static');
  var STATIC_MSG = '온라인 서버(Supabase) 연결 대기 중 · 연결되면 전 세계 랭킹 & 멀티 대결이 열려요!';
  // Phase 2 — live Supabase online backend (global leaderboard + anonymous player sync).
  var SUPA = !!(RA.Supa && RA.Supa.on);

  var S = {
    tab: 'ranking',
    sort: 'rp',
    lb: null, lbLoading: false, lbError: '',
    ch: null, chLoading: false, chError: '',
    chMap: 'arena', chMode: 'duel', chTarget: 5, chTime: 90,
    lastCreated: '',
    chResult: null,
    chSubmitting: false,
    room: null,
    roomPoll: 0, pollBusy: false,
    roomMap: 'arena', roomMode: 'duel', roomDur: 60, roomMax: 4,
    roomCodeInput: '',
    roomStartedAt: 0, roomFinal: null, roomRewarded: false,
    match: null, pendingMatch: null, prevSel: null,
    busy: false,
    lastHs: 0
  };
  // core.js reads RA.Online.pendingMatch right before starting a match
  Object.defineProperty(Online, 'pendingMatch', { get: function () { return S.pendingMatch; } });
  // v5.1 — real-time PvP (js/pvp.js) uses the same pendingMatch slot for its 3D matches.
  Online.setPendingMatch = function (pm) { S.pendingMatch = pm; };
  Online.setTab = function (name) { if (name === 'ranking' || name === 'challenges' || name === 'rooms' || name === 'quick') S.tab = name; };
  Online.rerenderBody = function () {
    if (!G || G.tab !== 'online' || G.screen !== 'lobby') return;
    renderSummary();
    renderBody();
  };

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
  function isLoggedIn() {
    if (SUPA) return !!(RA.Supa.getNickname && RA.Supa.getNickname());
    return !!(RA.Auth && RA.Auth.isLoggedIn && RA.Auth.isLoggedIn());
  }
  function myUsername() {
    if (SUPA) return String((RA.Supa.getNickname && RA.Supa.getNickname()) || '').toLowerCase();
    if (!isLoggedIn()) return '';
    var u = RA.Auth.currentUser ? RA.Auth.currentUser() : null;
    if (u && u.username) return String(u.username).toLowerCase();
    var a = RA.Auth.currentAdmin ? RA.Auth.currentAdmin() : null;
    if (a && a.username) return String(a.username).toLowerCase();
    return '';
  }
  function myDisplay() {
    if (SUPA) return (RA.Supa.getNickname && RA.Supa.getNickname()) || '';
    var u = RA.Auth && RA.Auth.currentUser ? RA.Auth.currentUser() : null;
    if (u && (u.display_name || u.username)) return u.display_name || u.username;
    var a = RA.Auth && RA.Auth.currentAdmin ? RA.Auth.currentAdmin() : null;
    if (a) return a.display_name || a.username;
    return '';
  }

  // Supabase leaderboard row → shape used by the leaderboard UI.
  function tierOf(rp) {
    var r = (RA.rankFor && RA.rankFor(rp || 0).rank) || { id: 'bronze', name: '브론즈', color: '#cd8b52', glow: '#f0b27d', icon: '▲' };
    return { id: r.id, name: r.name, color: r.color, glow: r.glow, icon: r.icon };
  }
  function tierBadgeHtml(tier) {
    var tid = (tier && tier.id) || 'bronze';
    return (RA.Core && RA.Core.rankBadge) ? RA.Core.rankBadge(tid) : esc((tier && tier.name) || '브론즈');
  }
  function mapSupaRow(p) {
    var rp = Math.max(0, parseInt(p.rp, 10) || 0);
    var k = Math.max(0, parseInt(p.kills, 10) || 0);
    var l = Math.max(0, parseInt(p.losses, 10) || 0);
    var w = Math.max(0, parseInt(p.wins, 10) || 0);
    var ks = Math.max(0, parseInt(p.keys, 10) || 0);
    var nick = String(p.nickname || '플레이어');
    return {
      id: p.id, username: nick, display_name: nick,
      rp: rp, wins: w, losses: l, kills: k, keys: ks,
      kd: l > 0 ? k / l : k, online_wins: w,
      rank: parseInt(p.rank, 10) || 0, is_me: !!p.is_me,
      tier: tierOf(rp), role: null, updated_at: p.updated_at
    };
  }
  function supaSoonHtml(title, desc) {
    return '<div class="panel on-panel"><div class="sec-head"><span>' + esc(title) + '</span><em>COMING SOON</em></div>' +
      '<div class="on-empty" style="line-height:1.8;text-align:left;padding:4px 10px">' + desc + '</div>' +
      '<div class="on-foot-note">지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.</div></div>';
  }

  /* ============================================================
     API
     ============================================================ */
  function api(method, path, body) {
    if (STATIC_MODE) return Promise.resolve({ status: 0, ok: false, offline: true, data: { ok: false, offline: true, error: STATIC_MSG } });
    var headers = { 'Accept': 'application/json' };
    var tok = null;
    if (RA.Auth) {
      if (RA.Auth.userToken) tok = RA.Auth.userToken();
      if (!tok && RA.Auth.adminToken) tok = RA.Auth.adminToken();
    }
    if (tok) headers['X-Auth-Token'] = tok;
    var init = { method: method, headers: headers };
    if (body !== undefined && method !== 'GET' && method !== 'DELETE') {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    return fetch('api/' + path, init).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = { ok: false, error: '서버 응답 오류' }; }
        if (!data || typeof data !== 'object') data = { ok: false, error: '서버 응답 오류' };
        if (!res.ok && !data.error) data.error = '요청에 실패했습니다 (' + res.status + ')';
        return { status: res.status, ok: res.ok && data.ok !== false, data: data };
      });
    }).catch(function () {
      return { status: 0, ok: false, offline: true, data: { ok: false, error: '서버에 연결할 수 없습니다' } };
    });
  }

  function copyCode(code) {
    code = String(code || '').toUpperCase();
    if (!code) return;
    function selectCodeText() {
      try {
        var el = document.querySelector('[data-code="' + code + '"]');
        if (!el) return false;
        var range = document.createRange();
        range.selectNodeContents(el);
        var sel = window.getSelection();
        sel.removeAllRanges(); sel.addRange(range);
        return true;
      } catch (e0) { return false; }
    }
    function done(ok) {
      if (ok) { toast('코드 복사됨! · ' + code); sfx('ui'); }
      else { selectCodeText(); toast('길게 눌러 코드를 복사하세요 · ' + code); sfx('deny'); }
    }
    function legacy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = code; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-999px'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, code.length);
        var ok = false; try { ok = document.execCommand('copy'); } catch (e1) { ok = false; }
        document.body.removeChild(ta); return ok;
      } catch (e2) { return false; }
    }
    // The Pickle screen blocks the async clipboard API, so use the in-document copy
    // command (works in desktop browsers) and fall back to selecting the code text.
    done(legacy());
  }

  /* ============================================================
     HELPERS
     ============================================================ */
  function modeLabel(m) { return m === '3v3' ? '3대3 팀전' : '1대1 듀얼'; }
  function mapName(id) { var m = RA.MAPS && RA.MAPS[id]; return m ? m.name : id; }
  function rankMedal(rank) { return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank || '-'); }
  function roleTag(role) {
    if (role === 'admin') return '<i class="on-role admin">👑</i>';
    if (role === 'subadmin') return '<i class="on-role subadmin">⭐</i>';
    return '';
  }
  function kdText(kd) {
    var v = Number(kd) || 0;
    return (Math.round(v * 100) / 100).toFixed(2);
  }
  function secText(ms) {
    var s = Math.max(0, (parseInt(ms, 10) || 0) / 1000);
    return (Math.round(s * 10) / 10).toFixed(1) + '초';
  }
  function recordText(p) {
    if (!p) return '';
    return (p.kills | 0) + '킬 · ' + fmt(p.score) + '점 · ' + secText(p.time_ms);
  }
  function findPlayer(room, username) {
    if (!room || !room.players) return null;
    var lk = String(username || '').toLowerCase();
    for (var i = 0; i < room.players.length; i++) {
      if (String(room.players[i].username || '').toLowerCase() === lk) return room.players[i];
    }
    return null;
  }
  function mapOptions(sel) {
    var out = '';
    (RA.MAP_ORDER || []).forEach(function (id) {
      out += '<option value="' + id + '"' + (id === sel ? ' selected' : '') + '>' + esc(mapName(id)) + '</option>';
    });
    return out;
  }
  function optList(list, sel, labelFn) {
    var out = '';
    list.forEach(function (v) {
      out += '<option value="' + v + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(labelFn(v)) + '</option>';
    });
    return out;
  }
  function calcScore(p) {
    p = p || {};
    var kills = p.kills | 0, deaths = p.deaths | 0, hs = p.headshots | 0, dmg = Math.floor((p.damage || 0) / 10);
    var score = kills * 100 + hs * 25 + dmg - deaths * 10;
    if (score < 0) score = 0;
    if (score > 999999) score = 999999;
    return score;
  }

  /* ============================================================
     LEADERBOARD
     ============================================================ */
  function loadLeaderboard() {
    if (S.lbLoading) return;
    S.lbLoading = true; S.lbError = '';
    if (SUPA) {
      RA.Supa.leaderboard(S.sort).then(function (d) {
        S.lbLoading = false;
        if (d && d.ok) {
          S.lb = {
            ok: true, total: d.total || 0,
            leaderboard: (d.leaderboard || []).map(mapSupaRow),
            me: d.me ? mapSupaRow(d.me) : null
          };
        } else {
          S.lbError = (d && d.error) || '랭킹을 불러오지 못했습니다';
        }
        renderBody();
      });
      return;
    }
    api('GET', 'online/leaderboard?sort=' + encodeURIComponent(S.sort)).then(function (r) {
      S.lbLoading = false;
      if (r.ok && r.data && r.data.ok) S.lb = r.data;
      else S.lbError = (r.data && r.data.error) || '랭킹을 불러오지 못했습니다';
      renderBody();
    });
  }

  function primaryStat(p, sort) {
    if (sort === 'wins') return { v: p.wins, l: '승리' };
    if (sort === 'kills') return { v: p.kills, l: '킬' };
    if (sort === 'duel') return { v: p.online_wins, l: '도전 승리' };
    return { v: p.rp, l: 'RP' };
  }

  function lbRowHtml(p) {
    var ps = primaryStat(p, S.sort);
    var tier = p.tier || { id: 'bronze', name: '브론즈' };
    var rk = p.rank || 0;
    return '<div class="on-lb-row' + (p.is_me ? ' is-me' : '') + '" data-user="' + esc(p.username) + '">' +
      '<div class="on-rank r' + (rk <= 3 ? rk : 0) + '">' + rankMedal(rk) + '</div>' +
      '<div class="on-who"><b>' + esc(p.display_name) + roleTag(p.role) + (p.is_me ? '<em class="on-me-tag">나</em>' : '') + '</b>' +
        '<span>@' + esc(p.username) + ' · RP ' + fmt(p.rp) + ' · 승리 ' + fmt(p.wins) + ' · ' + fmt(p.kills) + '킬 · K/D ' + kdText(p.kd) + '</span></div>' +
      '<div class="on-tier tier-' + esc(tier.id) + '">' + tierBadgeHtml(tier) + '</div>' +
      '<div class="on-num"><b>' + fmt(ps.v) + '</b><span>' + ps.l + '</span></div>' +
    '</div>';
  }

  function meCardHtml(me) {
    var tier = me.tier || { id: 'bronze', name: '브론즈' };
    return '<div class="on-me-card">' +
      '<div class="on-me-rank">' + rankMedal(me.rank) + '</div>' +
      '<div class="on-me-info"><b>' + esc(me.display_name) + roleTag(me.role) + '<em class="on-me-tag">나</em></b>' +
        '<span>@' + esc(me.username) + ' · ' + tierBadgeHtml(tier) + ' · <b>#' + fmt(me.rank) + '위</b></span></div>' +
      '<div class="on-me-stats">' +
        '<span>RP <b>' + fmt(me.rp) + '</b></span><span>승리 <b>' + fmt(me.wins) + '</b></span>' +
        '<span>킬 <b>' + fmt(me.kills) + '</b></span><span>K/D <b>' + kdText(me.kd) + '</b></span>' +
        '<span>온라인 승 <b>' + fmt(me.online_wins) + '</b></span>' +
      '</div></div>';
  }

  function rankingHtml() {
    var lb = S.lb;
    var h = '<div class="panel on-panel">';
    h += '<div class="sec-head"><span>온라인 랭킹판</span><em>GLOBAL LEADERBOARD</em></div>';
    h += '<div class="seg on-sort" role="tablist">';
    [['rp', 'RP 랭킹'], ['wins', '승리'], ['kills', '킬'], ['duel', '도전 승리']].forEach(function (it) {
      h += '<button type="button" data-on-sort="' + it[0] + '" class="' + (S.sort === it[0] ? 'active' : '') + '">' + it[1] + '</button>';
    });
    h += '</div>';
    if (S.lbError) h += '<div class="on-empty">' + esc(S.lbError) + '</div>';
    if (!lb) {
      h += '<div class="on-empty">불러오는 중...</div></div>';
      return h;
    }
    if (lb.me) h += meCardHtml(lb.me);
    else if (!isLoggedIn()) {
      h += '<div class="on-me-card guest"><div class="on-me-rank">?</div><div class="on-me-info"><b>게스트</b><span>로그인하면 내 순위가 여기에 표시됩니다</span></div></div>';
    } else {
      h += '<div class="on-me-card guest"><div class="on-me-rank">-</div><div class="on-me-info"><b>아직 랭킹에 없어요</b><span>한 판만 플레이하면 기록이 올라갑니다</span></div></div>';
    }
    var list = lb.leaderboard || [];
    if (!list.length) {
      h += '<div class="on-empty">아직 참가한 플레이어가 없습니다.<br>첫 번째 주인공이 되어 보세요!</div>';
    } else {
      h += '<div class="on-lb-list">';
      list.forEach(function (p) { h += lbRowHtml(p); });
      h += '</div>';
    }
    h += '<div class="on-foot-note">총 ' + fmt(lb.total || 0) + '명 참가 · ' + (SUPA ? '온라인 랭킹 · ' : '루트 최고관리자 계정 제외 · ') +
      '<button type="button" class="on-linkbtn" data-on-act="lb-refresh">🔄 새로고침</button></div>';
    h += '</div>';
    return h;
  }

  /* ============================================================
     CHALLENGES
     ============================================================ */
  function loadChallenges() {
    if (SUPA) { S.ch = { ok: true, open: [], mine: [], joined: [], done: [] }; S.chError = ''; return; }
    if (S.chLoading) return;
    S.chLoading = true; S.chError = '';
    api('GET', 'online/challenges').then(function (r) {
      S.chLoading = false;
      if (r.ok && r.data && r.data.ok) S.ch = r.data;
      else S.chError = (r.data && r.data.error) || '도전장 목록을 불러오지 못했습니다';
      renderBody();
    });
  }

  function chStatusChip(ch) {
    if (ch.status === 'waiting') return '<em class="on-status wait">내 기록 대기</em>';
    if (ch.status === 'open') return ch.challenger ? '<em class="on-status play">도전 진행 중</em>' : '<em class="on-status open">도전자 모집 중</em>';
    return '<em class="on-status done">완료</em>';
  }

  function chHeadHtml(ch, extra) {
    var c = ch.creator || {};
    return '<div class="on-card-top"><div class="on-card-who"><b>' + esc(c.display_name) + roleTag(c.role) + '</b>' +
      '<span>@' + esc(c.username) + '</span></div>' +
      '<span class="on-code-chip" data-code="' + esc(ch.code) + '">' + esc(ch.code) + '</span></div>' +
      '<div class="on-card-meta">' + esc(mapName(ch.map_id)) + ' · ' + modeLabel(ch.mode) + ' · 목표 ' + ch.target_kills + '킬 · ' + ch.time_limit_s + '초' + (extra || '') + '</div>';
  }

  function chVsHtml(ch) {
    if (!ch.challenger) return '';
    var cr = ch.creator || {}, cl = ch.challenger;
    return '<div class="on-vs">' +
      '<div class="on-vs-side' + (ch.winner_side === 'creator' ? ' win' : '') + '"><span>도전장 주인</span><b>' + esc(cr.display_name) + '</b><em>' + recordText(cr) + '</em></div>' +
      '<div class="on-vs-mid">VS</div>' +
      '<div class="on-vs-side' + (ch.winner_side === 'challenger' ? ' win' : '') + '"><span>도전자</span><b>' + esc(cl.display_name) + '</b><em>' + recordText(cl) + '</em></div>' +
    '</div>';
  }

  function openCardHtml(ch) {
    var c = ch.creator || {};
    var h = '<div class="on-card" data-ch-card="' + esc(ch.code) + '">';
    h += chHeadHtml(ch);
    h += '<div class="on-card-score">주인 기록: <b>' + recordText(c) + '</b></div>';
    if (ch.challenger) {
      h += '<div class="on-card-score">도전자: <b>' + esc(ch.challenger.display_name) + '</b> · ' + recordText(ch.challenger) + '</div>';
    }
    h += '<button type="button" class="on-btn primary" data-on-act="ch-join" data-code="' + esc(ch.code) + '">⚔️ 도전하기</button>';
    h += '</div>';
    return h;
  }

  function mineCardHtml(ch) {
    var h = '<div class="on-card" data-ch-card="' + esc(ch.code) + '">';
    h += chHeadHtml(ch, ' · ' + chStatusChip(ch));
    h += '<div class="on-card-score">내 기록: <b>' + recordText(ch.creator) + '</b></div>';
    if (ch.challenger) h += chVsHtml(ch);
    if (ch.status === 'done' && ch.winner_side) {
      h += '<div class="on-card-result ' + (ch.winner_side === 'creator' ? 'win' : 'lose') + '">' + (ch.winner_side === 'creator' ? '🏆 내가 이겼습니다!' : '패배 · 도전자 승리') + '</div>';
    }
    h += '<div class="on-card-actions">';
    h += '<button type="button" class="on-btn copy" data-on-act="copy" data-code="' + esc(ch.code) + '">📋 코드 복사</button>';
    if (ch.status === 'open' && !ch.challenger) {
      h += '<button type="button" class="on-btn" data-on-act="ch-replay" data-code="' + esc(ch.code) + '">🔁 기록 다시 내기</button>';
    }
    h += '</div></div>';
    return h;
  }

  function joinedCardHtml(ch) {
    var h = '<div class="on-card" data-ch-card="' + esc(ch.code) + '">';
    h += chHeadHtml(ch, ' · ' + chStatusChip(ch));
    h += chVsHtml(ch);
    if (ch.status === 'done') {
      h += '<div class="on-card-result ' + (ch.winner_side === 'challenger' ? 'win' : 'lose') + '">' + (ch.winner_side === 'challenger' ? '🏆 도전 승리! +1 🔑' : '패배 · 도전장 주인이 승리') + '</div>';
    } else if (ch.status === 'open') {
      h += '<button type="button" class="on-btn primary" data-on-act="ch-play" data-code="' + esc(ch.code) + '">⚔️ 경기 진행 · 기록 제출</button>';
    }
    h += '</div>';
    return h;
  }

  function doneRowHtml(ch) {
    var c = ch.creator || {}, cl = ch.challenger || {};
    var w = ch.winner_side === 'creator' ? c : cl;
    var l = ch.winner_side === 'creator' ? cl : c;
    return '<div class="on-done-row">' +
      '<div class="on-done-code">' + esc(ch.code) + '</div>' +
      '<div class="on-done-txt"><b>' + esc(w.display_name || '-') + ' 🏆</b> <span>승 · ' + recordText(w) + '</span>' +
        '<em>' + esc(mapName(ch.map_id)) + ' · ' + modeLabel(ch.mode) + ' · ' + ch.target_kills + '킬</em>' +
        '<small>vs ' + esc(l.display_name || '-') + ' · ' + recordText(l) + '</small></div>' +
    '</div>';
  }

  function resultCardHtml(res) {
    var ch = res.challenge;
    if (!ch) return '';
    var cls = res.benchmarkOnly ? 'benchmark' : (res.iWon ? 'win' : 'lose');
    var title = res.benchmarkOnly ? '📣 도전장이 열렸습니다!' : (res.iWon ? '🏆 승리! +1 🔑' : '😤 패배');
    var h = '<div class="on-result ' + cls + '" id="onChResult">';
    h += '<div class="on-res-kicker">CHALLENGE RESULT · ' + esc(ch.code) + '</div>';
    h += '<h3>' + title + '</h3>';
    if (res.benchmarkOnly) {
      h += '<p>내 기록 <b>' + recordText(ch.creator) + '</b>을(를) 제출했습니다. 이제 친구가 도전장 코드로 도전할 수 있습니다!</p>';
      h += '<div class="on-result-code"><span>도전장 코드</span><b data-code="' + esc(ch.code) + '">' + esc(ch.code) + '</b>' +
        '<button type="button" class="on-btn copy" data-on-act="copy" data-code="' + esc(ch.code) + '">📋 코드 복사</button></div>';
    } else {
      h += '<p>내 기록 <b>' + recordText(res.mySide === 'creator' ? ch.creator : ch.challenger) + '</b> vs 상대 <b>' +
        recordText(res.mySide === 'creator' ? ch.challenger : ch.creator) + '</b></p>';
      h += '<p class="on-res-win">우승: <b>' + esc((ch.winner_side === 'creator' ? ch.creator.display_name : (ch.challenger ? ch.challenger.display_name : '-')) ) + '</b>' +
        (res.gotKey ? ' · +1 🔑 획득!' : ' · +1 🔑 지급') + '</p>';
    }
    h += '<button type="button" class="on-btn ghost small" data-on-act="dismiss-result">확인</button>';
    h += '</div>';
    return h;
  }

  function challengesHtml() {
    if (SUPA) {
      return supaSoonHtml('1대1 도전장', '⚔️ <b>1대1 도전장</b> — 같은 맵·규칙으로 기록 대결<br>비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.');
    }
    if (!isLoggedIn()) {
      return guestPanelHtml('1대1 도전장', '도전장을 만들려면 로그인이 필요합니다. 같은 맵 · 같은 규칙으로 기록을 겨루고, 이기면 +1 🔑을 받습니다. 주소만 공유하면 친구도 같은 서버에 들어옵니다.');
    }
    var h = '';
    if (S.chResult) h += resultCardHtml(S.chResult);
    h += '<div class="panel on-panel">';
    h += '<div class="sec-head"><span>새 도전장 만들기</span><em>CREATE CHALLENGE</em></div>';
    h += '<div class="on-form-grid">';
    h += '<label class="on-field"><span>맵</span><select id="onChMap" class="on-select">' + mapOptions(S.chMap) + '</select></label>';
    h += '<label class="on-field"><span>모드</span><select id="onChMode" class="on-select">' + optList(['duel', '3v3'], S.chMode, modeLabel) + '</select></label>';
    h += '<label class="on-field"><span>목표 킬</span><select id="onChTarget" class="on-select">' + optList([3, 5, 7], S.chTarget, function (v) { return v + '킬'; }) + '</select></label>';
    h += '<label class="on-field"><span>제한 시간</span><select id="onChTime" class="on-select">' + optList([60, 90, 120, 180], S.chTime, function (v) { return v + '초'; }) + '</select></label>';
    h += '</div>';
    h += '<p class="on-note">도전장을 만들면 바로 그 맵에서 경기가 시작됩니다. 내 기록을 제출하면 친구가 도전할 수 있도록 열립니다.</p>';
    h += '<button type="button" class="on-btn primary" data-on-act="ch-create">⚔️ 도전장 만들기 · 바로 도전</button>';
    h += '</div>';

    if (S.chError) h += '<div class="panel on-panel"><div class="on-empty">' + esc(S.chError) + '</div></div>';
    if (!S.ch) {
      h += '<div class="panel on-panel"><div class="on-empty">도전장을 불러오는 중...</div></div>';
      return h;
    }
    h += sectionHtml('오픈 도전장', 'OPEN CHALLENGES', S.ch.open || [], function (ch) { return openCardHtml(ch); }, '지금 도전할 수 있는 도전장이 없습니다. 첫 도전장을 만들어 보세요!');
    h += sectionHtml('내 도전장', 'MY CHALLENGES', S.ch.mine || [], function (ch) { return mineCardHtml(ch); }, '아직 만든 도전장이 없습니다.');
    h += sectionHtml('내가 도전 중', 'MY RUNS', S.ch.joined || [], function (ch) { return joinedCardHtml(ch); }, '도전 중인 도전장이 없습니다.');
    var done = S.ch.done || [];
    h += '<div class="panel on-panel"><div class="sec-head"><span>완료된 대결</span><em>RECENT RESULTS</em></div><div class="on-done-list">';
    if (!done.length) h += '<div class="on-empty">아직 완료된 대결이 없습니다.</div>';
    done.forEach(function (ch) { h += doneRowHtml(ch); });
    h += '</div><div class="on-foot-note"><button type="button" class="on-linkbtn" data-on-act="ch-refresh">🔄 새로고침</button></div></div>';
    return h;
  }

  function sectionHtml(title, en, items, fn, emptyText) {
    var h = '<div class="panel on-panel"><div class="sec-head"><span>' + esc(title) + '</span><em>' + esc(en) + '</em></div>';
    if (!items.length) h += '<div class="on-empty">' + esc(emptyText) + '</div>';
    else { h += '<div class="on-card-list">'; items.forEach(function (it) { h += fn(it); }); h += '</div>'; }
    h += '</div>';
    return h;
  }

  function guestPanelHtml(title, text) {
    return '<div class="panel on-panel on-login-panel"><div class="sec-head"><span>' + esc(title) + '</span><em>LOGIN REQUIRED</em></div>' +
      '<p class="on-note">' + esc(text) + '</p>' +
      '<button type="button" class="on-btn primary" data-on-act="login">🔐 로그인 / 가입</button></div>';
  }

  /* ============================================================
     ROOMS
     ============================================================ */
  function roomCookieGet() { try { return sessionStorage.getItem(ROOM_SESSION_KEY) || ''; } catch (e) { return ''; } }
  function roomCookieSet(code) { try { if (code) sessionStorage.setItem(ROOM_SESSION_KEY, code); else sessionStorage.removeItem(ROOM_SESSION_KEY); } catch (e) {} }

  function roomHomeHtml() {
    var h = '';
    if (!isLoggedIn()) {
      return guestPanelHtml('방 코드 대결', '방을 만들거나 6자리 코드로 입장하려면 로그인이 필요합니다. 2~8명이 같은 맵에서 동시에 쏘고 실시간 점수가 공유됩니다. 우승자에게 +1 🔑.');
    }
    h += '<div class="panel on-panel">';
    h += '<div class="sec-head"><span>방 만들기</span><em>CREATE ROOM</em></div>';
    h += '<div class="on-form-grid">';
    h += '<label class="on-field"><span>맵</span><select id="onRoomMap" class="on-select">' + mapOptions(S.roomMap) + '</select></label>';
    h += '<label class="on-field"><span>모드</span><select id="onRoomMode" class="on-select">' + optList(['duel', '3v3'], S.roomMode, modeLabel) + '</select></label>';
    h += '<label class="on-field"><span>경기 시간</span><select id="onRoomDur" class="on-select">' + optList([60, 90, 120], S.roomDur, function (v) { return v + '초'; }) + '</select></label>';
    h += '<label class="on-field"><span>최대 인원</span><select id="onRoomMax" class="on-select">' + optList([2, 3, 4, 5, 6, 7, 8], S.roomMax, function (v) { return v + '명'; }) + '</select></label>';
    h += '</div>';
    h += '<p class="on-note">방을 만들면 6자리 방 코드가 생깁니다. 친구에게 코드를 알려 주면 같은 방에 입장합니다.</p>';
    h += '<button type="button" class="on-btn primary" data-on-act="room-create">🎮 방 만들기</button>';
    h += '</div>';
    h += '<div class="panel on-panel">';
    h += '<div class="sec-head"><span>코드로 입장</span><em>JOIN BY CODE</em></div>';
    h += '<div class="on-join-row">';
    h += '<input id="onRoomCode" class="on-input" type="text" maxlength="6" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="6자리 방 코드" value="' + esc(S.roomCodeInput) + '">';
    h += '<button type="button" class="on-btn" data-on-act="room-join">입장</button>';
    h += '</div>';
    h += '<p class="on-note">호스트가 <b>경기 시작</b>을 누르면 방에 있는 모두의 화면에서 같은 맵 · 같은 시간으로 경기가 시작됩니다. 점수는 서버로 실시간 전송됩니다.</p>';
    if (RA.Core && RA.Core.isAdmin && RA.Core.isAdmin()) {
      h += '<button type="button" class="on-btn ghost small" data-on-act="room-admin-close">🛠 관리자: 입력한 코드의 방 닫기</button>';
    }
    h += '</div>';
    return h;
  }

  function playerChipHtml(p, room) {
    var me = myUsername();
    var mine = String(p.username || '').toLowerCase() === me;
    var cls = 'on-pl' + (p.is_host ? ' is-host' : '') + (mine ? ' is-me' : '');
    return '<div class="' + cls + '">' +
      '<span class="on-pl-av">' + esc(String(p.display_name || '?').slice(0, 1)) + '</span>' +
      '<div class="on-pl-txt"><b>' + esc(p.display_name) + roleTag(p.role) + (p.is_host ? '<em class="on-host-tag">👑 호스트</em>' : '') + (mine ? '<em class="on-me-tag">나</em>' : '') + '</b>' +
        '<span>' + (p.finished ? '완료' : (p.online ? '접속 중' : '대기')) + '</span></div>' +
    '</div>';
  }

  function scoreRowHtml(p) {
    var me = myUsername();
    var mine = String(p.username || '').toLowerCase() === me;
    return '<div class="on-score-row' + (mine ? ' is-me' : '') + '">' +
      '<div class="on-rank r' + (p.rank <= 3 ? p.rank : 0) + '">' + rankMedal(p.rank) + '</div>' +
      '<div class="on-who"><b>' + esc(p.display_name) + roleTag(p.role) + (p.is_host ? '<em class="on-host-tag">👑</em>' : '') + (mine ? '<em class="on-me-tag">나</em>' : '') + '</b>' +
        '<span>@' + esc(p.username) + ' · ' + (p.finished ? '완료' : '경기 중') + '</span></div>' +
      '<div class="on-num"><b>' + fmt(p.kills) + '킬</b><span>' + fmt(p.deaths) + '사망 · ' + fmt(p.score) + '점</span></div>' +
    '</div>';
  }

  function roomViewHtml(room) {
    var h = '';
    var host = room.is_host;
    var admin = !!(RA.Core && RA.Core.isAdmin && RA.Core.isAdmin());
    if (room.status === 'lobby') {
      h += '<div class="panel on-panel on-room">';
      h += '<div class="on-room-top"><div><span class="on-room-lbl">ROOM CODE</span><b class="on-room-code" id="onRoomCodeTxt" data-code="' + esc(room.code) + '">' + esc(room.code) + '</b></div>' +
        '<button type="button" class="on-copy" data-on-act="copy" data-code="' + esc(room.code) + '">📋 코드 복사</button></div>';
      h += '<div class="on-room-meta">' + esc(mapName(room.map_id)) + ' · ' + modeLabel(room.mode) + ' · ' + room.duration_s + '초 · ' +
        room.player_count + '/' + room.max_players + '명 · <b>대기 중</b></div>';
      h += '<div class="on-room-players">';
      (room.players || []).forEach(function (p) { h += playerChipHtml(p); });
      h += '</div>';
      h += '<div class="on-room-actions">';
      if (host) h += '<button type="button" class="on-btn primary" data-on-act="room-start">▶ 경기 시작</button>';
      else h += '<div class="on-wait-note">곧 호스트가 경기를 시작합니다... <span>자동으로 입장됩니다</span></div>';
      h += '</div>';
      h += '<div class="on-room-actions sub">';
      h += '<button type="button" class="on-btn ghost" data-on-act="room-leave">나가기</button>';
      if (host || admin) h += '<button type="button" class="on-btn ghost small" data-on-act="room-close">방 닫기</button>';
      h += '</div>';
      h += '<p class="on-note">2명 이상 참가해 경기를 마치면 1위에게 +1 🔑 · 같은 맵에서 각자 AI 또는 상대와 겨뤄 최종 킬·점수로 순위를 정합니다.</p>';
      h += '</div>';
      return h;
    }
    if (room.status === 'playing') {
      h += '<div class="panel on-panel on-room">';
      h += '<div class="on-room-top"><div><span class="on-room-lbl">ROOM ' + esc(room.code) + ' · 진행 중</span><b class="on-room-code small">' + Math.ceil(room.remaining_s || 0) + '초</b></div>' +
        '<button type="button" class="on-copy" data-on-act="copy" data-code="' + esc(room.code) + '">📋 코드 복사</button></div>';
      h += '<div class="on-room-meta">' + esc(mapName(room.map_id)) + ' · ' + modeLabel(room.mode) + ' · ' + room.duration_s + '초 · 남은 <b>' + Math.ceil(room.remaining_s || 0) + '초</b></div>';
      var mine = findPlayer(room, myUsername());
      if (mine && mine.finished) h += '<div class="on-wait-note">내 경기 완료! 다른 플레이어가 끝나면 순위가 확정됩니다 <span>실시간 점수 갱신 중</span></div>';
      h += '<div class="on-score-list">';
      (room.players || []).forEach(function (p) { h += scoreRowHtml(p); });
      h += '</div>';
      h += '<div class="on-room-actions sub"><button type="button" class="on-btn ghost" data-on-act="room-refresh">🔄 새로고침</button>';
      if (host || admin) h += '<button type="button" class="on-btn ghost small" data-on-act="room-close">방 닫기</button>';
      h += '</div></div>';
      return h;
    }
    // finished — podium
    var ps = room.players || [];
    var byRank = {};
    ps.forEach(function (p) { byRank[p.rank] = p; });
    var iWon = room.winner_username && myUsername() && String(room.winner_username).toLowerCase() === myUsername();
    h += '<div class="on-podium">';
    h += '<div class="on-pod-kicker">ROOM ' + esc(room.code) + ' · FINAL RESULT</div>';
    h += '<h3 class="on-pod-title">🏆 우승 <span>' + esc(room.winner_display || room.winner_username || '-') + '</span></h3>';
    if (room.winner_rewarded) h += '<div class="on-pod-reward">' + (iWon ? '축하합니다! ' : '') + '+1 🔑 ' + (iWon ? '획득!' : '지급') + '</div>';
    else h += '<div class="on-pod-reward muted">2명 이상 참가해야 열쇠가 지급됩니다</div>';
    h += '<div class="on-pod-stage">';
    [byRank[2], byRank[1], byRank[3]].forEach(function (p) {
      if (!p) return;
      h += '<div class="on-pod-block p' + p.rank + '">' +
        '<div class="on-pod-medal">' + rankMedal(p.rank) + '</div>' +
        '<div class="on-pod-name">' + esc(p.display_name) + roleTag(p.role) + '</div>' +
        '<div class="on-pod-kills"><b>' + fmt(p.kills) + '</b>킬</div>' +
        '<div class="on-pod-base">#' + p.rank + '</div>' +
      '</div>';
    });
    h += '</div>';
    h += '<div class="on-score-list">';
    ps.forEach(function (p) { h += scoreRowHtml(p); });
    h += '</div>';
    h += '<div class="on-room-actions"><button type="button" class="on-btn primary" data-on-act="room-leave">방 나가기</button></div>';
    h += '</div>';
    return h;
  }

  function roomsHtml() {
    if (SUPA) {
      return supaSoonHtml('방 코드 대결', '🎮 <b>방 코드 대결</b> — 친구와 실시간 점수 경쟁<br>방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.');
    }
    if (!isLoggedIn()) {
      return guestPanelHtml('방 코드 대결', '방을 만들거나 6자리 코드로 입장하려면 로그인이 필요합니다. 2~8명이 같은 맵에서 동시에 쏘고 실시간 점수가 공유됩니다. 우승자에게 +1 🔑.');
    }
    if (S.room) return roomViewHtml(S.room);
    return roomHomeHtml();
  }

  function startRoomPoll() {
    if (!S.room) return;
    if (S.room.status === 'finished') return;
    if (S.roomPoll) return;
    S.roomPoll = setInterval(function () {
      if (document.hidden) return;
      pollRoom();
    }, POLL_MS);
    pollRoom();
  }
  function stopRoomPoll() {
    if (S.roomPoll) { clearInterval(S.roomPoll); S.roomPoll = 0; }
  }

  function pollRoom() {
    if (!S.room || S.pollBusy) return;
    if (!isLoggedIn()) { stopRoomPoll(); S.room = null; renderBody(); return; }
    S.pollBusy = true;
    var code = S.room.code;
    api('GET', 'online/rooms/' + code).then(function (r) {
      S.pollBusy = false;
      if (!S.room || S.room.code !== code) return;
      if (r.ok && r.data && r.data.room) {
        S.room = r.data.room;
        consumeRoomResult(S.room);
        if (S.room.status === 'finished') {
          stopRoomPoll();
          if (G && G.tab === 'online' && G.screen === 'lobby' && S.tab === 'rooms') renderBody();
          return;
        }
        if (S.room.status === 'playing' && G && G.screen !== 'game') {
          if (G.tab === 'online' && S.tab === 'rooms') renderBody();
          beginRoomMatch();
          return;
        }
        if (G && G.tab === 'online' && S.tab === 'rooms') renderBody();
      } else if (r.status === 404 || r.status === 403) {
        stopRoomPoll();
        S.room = null; S.roomFinal = null; roomCookieSet('');
        toast((r.data && r.data.error) || '방이 닫혔습니다');
        if (G && G.tab === 'online' && S.tab === 'rooms') renderBody();
      }
    });
  }

  function beginRoomMatch() {
    var room = S.room;
    if (!room || room.status !== 'playing' || S.match) return;
    if (S.roomStartedAt === room.started_at && room.started_at) return;
    var mine = findPlayer(room, myUsername());
    if (!mine) return;
    if (mine.finished || !mine.online) { S.roomStartedAt = room.started_at; return; }
    S.roomStartedAt = room.started_at;
    stopRoomPoll();
    if (!RA.MAPS[room.map_id]) { toast('알 수 없는 맵입니다'); return; }
    S.prevSel = { mode: G.sel.mode, map: G.sel.map, topSize: G.sel.topSize, teamSize: G.sel.teamSize };
    G.sel.map = room.map_id;
    G.sel.mode = room.mode === '3v3' ? 'team' : 'duel';
    G.sel.topSize = 1;
    G.sel.teamSize = 3;
    S.tab = 'rooms';
    S.pendingMatch = {
      kind: 'room', code: room.code, mapId: room.map_id, mode: room.mode,
      targetKills: 0, timeLimitS: Math.max(8, Math.round(room.remaining_s || room.duration_s))
    };
    RA.Core.startMatch();
  }

  function consumeRoomResult(room) {
    if (!room || room.status !== 'finished') return;
    var me = myUsername();
    var f = S.roomFinal;
    if (f && f.code === room.code && !f.applied) {
      f.applied = true;
      var iWon = !!(room.winner_username && me && String(room.winner_username).toLowerCase() === me);
      applyCareer(iWon, f.kills, f.deaths, f.hs);
      if (iWon && room.winner_rewarded && !S.roomRewarded) {
        S.roomRewarded = true;
        markRewardSeen();
        RA.Core.addKeys(1);
        toast('🏆 방 대결 우승! +1 🔑');
      }
    }
  }

  function markRewardSeen() {
    // One online +1 key reward is now mirrored in the local balance (tells /api/sync so a
    // sync carrying the pre-reward balance never overwrites the server's grant).
    if (!G || !G.save || !RA.Core) return;
    RA.Core.saveSet('online_rewards_seen', (parseInt(G.save.online_rewards_seen, 10) || 0) + 1);
  }

  function applyCareer(isWin, kills, deaths, hs) {
    if (!G || !G.save || !RA.Core) return;
    var s = G.save;
    RA.Core.saveSet('matches', (s.matches || 0) + 1);
    RA.Core.saveSet('kills', (s.kills || 0) + (kills | 0));
    RA.Core.saveSet('deaths', (s.deaths || 0) + (deaths | 0));
    RA.Core.saveSet('hs', (s.hs || 0) + (hs | 0));
    if (isWin) {
      RA.Core.saveSet('wins', (s.wins || 0) + 1);
      var st = (s.streak || 0) + 1;
      RA.Core.saveSet('streak', st);
      if (st > (s.best_streak || 0)) RA.Core.saveSet('best_streak', st);
    } else {
      RA.Core.saveSet('losses', (s.losses || 0) + 1);
      RA.Core.saveSet('streak', 0);
    }
  }

  /* ============================================================
     ACTIONS
     ============================================================ */
  function createChallenge() {
    if (!isLoggedIn()) { RA.Auth.openModal('login'); return; }
    var map = $('onChMap') ? $('onChMap').value : S.chMap;
    var mode = $('onChMode') ? $('onChMode').value : S.chMode;
    var target = parseInt($('onChTarget') ? $('onChTarget').value : S.chTarget, 10) || 5;
    var tlimit = parseInt($('onChTime') ? $('onChTime').value : S.chTime, 10) || 90;
    S.chMap = map; S.chMode = mode; S.chTarget = target; S.chTime = tlimit;
    if (S.busy) return;
    S.busy = true;
    api('POST', 'online/challenges', { map_id: map, mode: mode, target_kills: target, time_limit_s: tlimit }).then(function (r) {
      S.busy = false;
      if (!r.ok || !r.data.challenge) { toast((r.data && r.data.error) || '도전장을 만들지 못했습니다'); sfx('deny'); return; }
      var ch = r.data.challenge;
      S.lastCreated = ch.code;
      S.chResult = null;
      sfx('buy');
      startChallengeMatch(ch, 'creator');
    });
  }

  function startChallengeMatch(ch, role) {
    if (!RA.MAPS || !RA.MAPS[ch.map_id]) { toast('알 수 없는 맵입니다'); return; }
    stopRoomPoll();
    S.prevSel = { mode: G.sel.mode, map: G.sel.map, topSize: G.sel.topSize, teamSize: G.sel.teamSize };
    G.sel.map = ch.map_id;
    G.sel.mode = ch.mode === '3v3' ? 'team' : 'duel';
    G.sel.topSize = 1;
    G.sel.teamSize = 3;
    S.tab = 'challenges';
    S.pendingMatch = {
      kind: 'challenge', code: ch.code, role: role, mapId: ch.map_id, mode: ch.mode,
      targetKills: ch.target_kills, timeLimitS: ch.time_limit_s
    };
    RA.Core.startMatch();
  }

  function joinChallenge(code) {
    if (!isLoggedIn()) { RA.Auth.openModal('login'); return; }
    if (S.busy) return;
    S.busy = true;
    api('POST', 'online/challenges/' + encodeURIComponent(code) + '/join', {}).then(function (r) {
      S.busy = false;
      if (!r.ok || !r.data.challenge) {
        toast((r.data && r.data.error) || '도전할 수 없습니다'); sfx('deny');
        loadChallenges();
        return;
      }
      S.chResult = null;
      startChallengeMatch(r.data.challenge, 'challenger');
    });
  }

  function replayChallenge(code) {
    if (!S.ch || !S.ch.mine) return;
    var found = null;
    S.ch.mine.forEach(function (ch) { if (ch.code === code) found = ch; });
    if (!found) { toast('도전장을 찾을 수 없습니다'); return; }
    startChallengeMatch(found, 'creator');
  }

  function playJoined(code) {
    if (!S.ch || !S.ch.joined) return;
    var found = null;
    S.ch.joined.forEach(function (ch) { if (ch.code === code) found = ch; });
    if (!found) { toast('도전장을 찾을 수 없습니다'); return; }
    startChallengeMatch(found, 'challenger');
  }

  function submitChallenge(code, payload, role, hs) {
    S.chSubmitting = true;
    api('POST', 'online/challenges/' + encodeURIComponent(code) + '/submit', payload).then(function (r) {
      S.chSubmitting = false;
      if (!r.ok || !r.data.challenge) {
        toast((r.data && r.data.error) || '기록 제출에 실패했습니다'); sfx('deny');
        S.tab = 'challenges';
        loadChallenges();
        return;
      }
      var ch = r.data.challenge;
      var iWon = ch.winner_side === role;
      var me = myUsername();
      var gotKey = !!(r.data.reward_key_to && me && String(r.data.reward_key_to).toLowerCase() === me);
      var benchmarkOnly = (role === 'creator' && ch.status === 'open');
      if (!benchmarkOnly) applyCareer(iWon, payload.kills, payload.deaths, hs || 0);
      if (gotKey) { markRewardSeen(); RA.Core.addKeys(1); }
      S.chResult = { code: code, challenge: ch, mySide: role, iWon: iWon, gotKey: gotKey, benchmarkOnly: benchmarkOnly };
      if (role === 'creator') S.lastCreated = code;
      S.tab = 'challenges';
      loadChallenges();
      renderTabs();
      sfx(iWon ? 'matchWin' : 'matchLose');
      toast(benchmarkOnly ? '📣 도전장 공개 완료! 코드 ' + code : (iWon ? '🏆 도전 승리! +1 🔑' : '도전 패배… 다음엔 이겨 보자!'));
    });
  }

  function createRoom() {
    if (!isLoggedIn()) { RA.Auth.openModal('login'); return; }
    var map = $('onRoomMap') ? $('onRoomMap').value : S.roomMap;
    var mode = $('onRoomMode') ? $('onRoomMode').value : S.roomMode;
    var dur = parseInt($('onRoomDur') ? $('onRoomDur').value : S.roomDur, 10) || 60;
    var maxp = parseInt($('onRoomMax') ? $('onRoomMax').value : S.roomMax, 10) || 4;
    S.roomMap = map; S.roomMode = mode; S.roomDur = dur; S.roomMax = maxp;
    if (S.busy) return;
    S.busy = true;
    api('POST', 'online/rooms', { map_id: map, mode: mode, duration_s: dur, max_players: maxp }).then(function (r) {
      S.busy = false;
      if (!r.ok || !r.data.room) { toast((r.data && r.data.error) || '방을 만들지 못했습니다'); sfx('deny'); return; }
      S.room = r.data.room; S.roomStartedAt = 0; S.roomFinal = null; S.roomRewarded = false;
      roomCookieSet(S.room.code);
      startRoomPoll();
      renderBody();
      sfx('buy');
      toast('방이 만들어졌습니다! 코드 ' + S.room.code);
    });
  }

  function joinRoom() {
    if (!isLoggedIn()) { RA.Auth.openModal('login'); return; }
    var input = $('onRoomCode');
    var code = input ? input.value : S.roomCodeInput;
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    S.roomCodeInput = code;
    if (code.length !== 6) { toast('방 코드는 6자리입니다'); sfx('deny'); return; }
    if (S.busy) return;
    S.busy = true;
    api('POST', 'online/rooms/' + code + '/join', {}).then(function (r) {
      S.busy = false;
      if (!r.ok || !r.data.room) { toast((r.data && r.data.error) || '입장하지 못했습니다'); sfx('deny'); return; }
      S.room = r.data.room; S.roomStartedAt = 0; S.roomFinal = null; S.roomRewarded = false;
      roomCookieSet(code);
      startRoomPoll();
      renderBody();
      sfx('buy');
      toast('방 ' + code + '에 입장했습니다!');
    });
  }

  function resumeRoom(code) {
    if (S.room || S.busy || !isLoggedIn()) return;
    S.busy = true;
    api('POST', 'online/rooms/' + code + '/join', {}).then(function (r) {
      S.busy = false;
      if (r.ok && r.data.room) {
        S.room = r.data.room; S.roomStartedAt = 0; S.roomFinal = null; S.roomRewarded = false;
        startRoomPoll();
        renderBody();
      } else {
        roomCookieSet('');
      }
    });
  }

  function startRoom() {
    if (!S.room) return;
    if (S.busy) return;
    S.busy = true;
    api('POST', 'online/rooms/' + S.room.code + '/start', {}).then(function (r) {
      S.busy = false;
      if (!r.ok || !r.data.room) { toast((r.data && r.data.error) || '시작할 수 없습니다'); sfx('deny'); return; }
      S.room = r.data.room;
      sfx('go');
      beginRoomMatch();
    });
  }

  function leaveRoom() {
    var room = S.room;
    if (!room) return;
    if (S.match) { toast('경기 중에는 일시정지 → 기권 으로 나갈 수 있습니다'); return; }
    var code = room.code;
    stopRoomPoll();
    S.room = null; S.roomFinal = null; S.roomStartedAt = 0; S.roomRewarded = false;
    roomCookieSet('');
    renderBody();
    sfx('ui');
    toast('방에서 나왔습니다');
    api('POST', 'online/rooms/' + code + '/leave', {}).then(function () {});
  }

  function closeRoom() {
    var room = S.room;
    if (!room) return;
    api('POST', 'online/rooms/' + room.code + '/close', {}).then(function (r) {
      if (!r.ok) { toast((r.data && r.data.error) || '방을 닫지 못했습니다'); return; }
      stopRoomPoll();
      S.room = null; S.roomFinal = null; S.roomStartedAt = 0; S.roomRewarded = false;
      roomCookieSet('');
      renderBody();
      toast('방을 닫았습니다');
    });
  }

  function adminCloseRoomByCode() {
    var input = $('onRoomCode');
    var code = String((input ? input.value : S.roomCodeInput) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) { toast('방 코드는 6자리입니다'); sfx('deny'); return; }
    api('POST', 'online/rooms/' + code + '/close', {}).then(function (r) {
      if (!r.ok) { toast((r.data && r.data.error) || '방을 닫지 못했습니다'); sfx('deny'); return; }
      if (S.room && S.room.code === code) { stopRoomPoll(); S.room = null; S.roomFinal = null; roomCookieSet(''); renderBody(); }
      toast('방 ' + code + '을(를) 닫았습니다');
      sfx('buy');
    });
  }

  function finishRoomMatch(code, payload, hs) {
    S.roomFinal = { code: code, kills: payload.kills, deaths: payload.deaths, hs: hs || 0, applied: false };
    api('POST', 'online/rooms/' + code + '/finish', payload).then(function (r) {
      if (r.ok && r.data && r.data.room) {
        S.room = r.data.room;
        consumeRoomResult(S.room);
      } else if (r.status === 404 || r.status === 403) {
        toast('방이 닫혔습니다');
        S.room = null; roomCookieSet('');
      }
      if (G && G.tab === 'online' && G.screen === 'lobby' && S.tab === 'rooms') renderBody();
      if (S.room && S.room.status === 'playing') startRoomPoll();
      else stopRoomPoll();
    });
  }

  /* ============================================================
     MATCH LIFECYCLE (called from core.js hooks)
     ============================================================ */
  // v4.0: the 4-slot loadout picker opens before an online match starts; cancel returns to online.
  Online.cancelPendingMatch = function () {
    var pm = S.pendingMatch;
    S.pendingMatch = null;
    if (pm && pm.kind === 'room' && S.room) {
      leaveRoom(); // leave the live room cleanly; host transfers automatically
    }
    if (S.prevSel && G) {
      G.sel.mode = S.prevSel.mode; G.sel.map = S.prevSel.map; G.sel.topSize = S.prevSel.topSize; if (S.prevSel.teamSize) G.sel.teamSize = S.prevSel.teamSize;
      S.prevSel = null;
    }
    if (RA.Core && RA.Core.toLobby) RA.Core.toLobby('online');
    else if (G) { G.screen = 'lobby'; G.state = 'lobby'; }
    renderTabs();
    renderBody();
    if (S.tab === 'challenges' && !S.ch) loadChallenges();
  };

  Online.onMatchStart = function (oc) {
    S.pendingMatch = null;
    if (oc && oc.kind === 'pvp') {
      // v5.1 — real-time PvP match: RA.PVP owns its own tick/round/reward lifecycle.
      S.match = { kind: 'pvp', code: oc.code, role: null, targetKills: 0, timeLimitS: 0, elapsed: 0, started: true, startedMs: Date.now(), done: true, deadlineMs: 0, lastSendMs: 0, sentKills: 0, sentDeaths: 0, sentScore: 0, pvp: true };
      document.body.classList.add('online-match');
      var chipP = $('onlineHudChip');
      if (chipP) { chipP.classList.remove('hidden'); chipP._k = ''; }
      return;
    }
    S.match = {
      kind: oc.kind, code: oc.code, role: oc.role || null,
      targetKills: oc.targetKills || 0, timeLimitS: oc.timeLimitS || 60,
      elapsed: 0, started: false, startedMs: 0, done: false,
      deadlineMs: oc.kind === 'room' ? (Date.now() + (oc.timeLimitS || 60) * 1000) : 0,
      lastSendMs: 0, sentKills: 0, sentDeaths: 0, sentScore: 0
    };
    document.body.classList.add('online-match');
    var chip = $('onlineHudChip');
    if (chip) { chip.classList.remove('hidden'); chip._k = ''; }
    updateChip();
  };

  Online.tick = function (dt) {
    var m = S.match;
    if (!m || m.done) return;
    if (!G || !G.online || G.screen !== 'game') return;
    if (G.state === 'lobby') return;
    var nowMs = Date.now();
    if (m.kind === 'challenge') {
      if (!m.started) {
        if (G.state === 'countdown') return; // wait for the GO banner
        m.started = true; m.startedMs = nowMs; m.lastSendMs = 0; m.sentKills = 0; m.sentDeaths = 0;
      }
      m.elapsed = Math.max(0, (nowMs - m.startedMs) / 1000);
    } else {
      if (!m.started) { m.started = true; m.startedMs = nowMs; m.lastSendMs = 0; m.sentKills = 0; m.sentDeaths = 0; }
      var left = Math.max(0, (m.deadlineMs - nowMs) / 1000);
      m.elapsed = Math.max(0, m.timeLimitS - left);
    }
    var p = G.pstats || { kills: 0, deaths: 0 };
    var kills = p.kills | 0, deaths = p.deaths | 0;
    var remaining = (m.kind === 'room' && m.deadlineMs)
      ? Math.max(0, (m.deadlineMs - nowMs) / 1000)
      : Math.max(0, m.timeLimitS - m.elapsed);
    if (m.kind === 'room') {
      var changed = kills !== m.sentKills || deaths !== m.sentDeaths;
      if (changed && nowMs - (m.lastSendMs || 0) >= 350) sendProgress();
      else if (nowMs - (m.lastSendMs || 0) >= 3000) sendProgress();
    }
    updateChip(remaining, kills, deaths);
    var reached = m.targetKills > 0 && kills >= m.targetKills;
    if (reached || remaining <= 0) Online.finishLocal(false);
  };

  function sendProgress() {
    var m = S.match;
    if (!m || m.done || m.kind !== 'room') return;
    var p = (G && G.pstats) || { kills: 0, deaths: 0 };
    var kills = p.kills | 0, deaths = p.deaths | 0;
    m.sentKills = kills; m.sentDeaths = deaths;
    m.sentScore = calcScore(p);
    m.lastSendMs = Date.now();
    var code = m.code;
    api('POST', 'online/rooms/' + code + '/progress', { kills: kills, deaths: deaths, score: m.sentScore }).then(function (r) {
      if (!S.match || S.match.code !== code) return;
      if (r.ok && r.data && r.data.room) {
        S.room = r.data.room;
        if (S.room.status === 'finished' && S.match && !S.match.done) Online.finishLocal(true);
      }
    });
  }

  Online.finishLocal = function (forfeited) {
    var m = S.match;
    if (!m || m.done) return;
    m.done = true;
    var p = (G && G.pstats) || { kills: 0, deaths: 0, headshots: 0, damage: 0 };
    var payload = {
      kills: Math.max(0, Math.min(999, p.kills | 0)),
      deaths: Math.max(0, Math.min(999, p.deaths | 0)),
      score: calcScore(p),
      time_ms: Math.max(0, Math.min(3600000, Math.round(m.elapsed * 1000)))
    };
    var hs = p.headshots | 0;
    var kind = m.kind, code = m.code, role = m.role;
    S.match = null;
    if (G) G.online = null;
    document.body.classList.remove('online-match');
    var chip = $('onlineHudChip'); if (chip) { chip.classList.add('hidden'); chip._k = ''; }
    if (S.prevSel) {
      G.sel.mode = S.prevSel.mode; G.sel.map = S.prevSel.map; G.sel.topSize = S.prevSel.topSize; if (S.prevSel.teamSize) G.sel.teamSize = S.prevSel.teamSize;
      S.prevSel = null;
    }
    RA.FPS.clearInput(); RA.FPS.resetFX(); if (RA.TD) RA.TD.resetFX();
    RA.Core.toLobby('online');
    if (kind === 'challenge') {
      S.tab = 'challenges';
      renderTabs();
      submitChallenge(code, payload, role, hs);
    } else if (kind === 'room') {
      S.tab = 'rooms';
      renderTabs();
      S.lastHs = hs;
      finishRoomMatch(code, payload, hs);
    }
  };

  Online.forfeitMatch = function () {
    if (S.match && S.match.kind === 'pvp') { if (RA.PVP && RA.PVP.forfeitMatch) RA.PVP.forfeitMatch(); else RA.Core.toLobby('online'); return; }
    if (!S.match) { RA.Core.toLobby('online'); return; }
    Online.finishLocal(true);
  };

  /* ============================================================
     HUD CHIP (visible during online matches)
     ============================================================ */
  function updateChip(remaining, kills, deaths) {
    var chip = $('onlineHudChip');
    if (!chip) return;
    var m = S.match;
    if (!m || m.done) { if (!chip.classList.contains('hidden')) chip.classList.add('hidden'); return; }
    var rem = remaining != null ? remaining : Math.max(0, m.timeLimitS - m.elapsed);
    var k = kills != null ? kills : ((G && G.pstats) ? (G.pstats.kills | 0) : 0);
    var sec = Math.ceil(rem);
    if (m.kind === 'challenge') {
      var key = 'c|' + sec + '|' + Math.min(k, m.targetKills || 0);
      if (chip._k === key) return;
      chip._k = key;
      chip.innerHTML = '<span class="ohc-tag">⚔️ 도전장</span>' +
        '<b class="ohc-main">' + (m.targetKills ? '목표 ' + m.targetKills + '킬 · ' + Math.min(k, m.targetKills) + '/' + m.targetKills + ' · ' : '') + '남은 ' + sec + '초</b>';
      return;
    }
    var room = S.room;
    var top = room && room.players && room.players.length ? room.players[0] : null;
    var mine = room ? findPlayer(room, myUsername()) : null;
    var topName = top ? top.display_name : '';
    var topKills = top ? top.kills : 0;
    var myRank = mine ? mine.rank : '-';
    var key2 = 'r|' + sec + '|' + k + '|' + topName + '|' + topKills + '|' + myRank + '|' + (m.code || '');
    if (chip._k === key2) return;
    chip._k = key2;
    var main = top ? ('#1 ' + esc(topName) + ' ' + topKills + '킬') : ('방 ' + esc(m.code || ''));
    chip.innerHTML = '<span class="ohc-tag">🎮 방 ' + esc(m.code || '') + '</span>' +
      '<b class="ohc-main">' + main + ' · 남은 ' + sec + '초</b>' +
      '<span class="ohc-me">나 #' + myRank + ' · ' + k + '킬</span>';
  }

  /* ============================================================
     SCREEN RENDERING
     ============================================================ */
  function renderTabs() {
    var tabs = document.querySelectorAll('#onlineTabs [data-on-tab]');
    Array.prototype.forEach.call(tabs, function (t) {
      t.classList.toggle('active', t.getAttribute('data-on-tab') === S.tab);
    });
  }

  function renderGuest() {
    var el = $('onlineGuest');
    if (!el) return;
    if (STATIC_MODE) {
      el.classList.remove('hidden');
      el.innerHTML = '<div class="on-guest-in"><div class="on-guest-txt"><b>🌐 온라인 서버(Supabase) 연결 대기 중</b>' +
        '<span>연결되면 전 세계 랭킹 &amp; 멀티 대결이 열려요! 지금은 플레이 탭에서 3D 아레나 · 48종 무기 · 20개 맵을 바로 즐길 수 있어요.</span></div></div>';
      return;
    }
    if (SUPA) {
      if (isLoggedIn()) { el.classList.add('hidden'); el.innerHTML = ''; return; }
      el.classList.remove('hidden');
      el.innerHTML = '<div class="on-guest-in"><div class="on-guest-txt"><b>🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요</b>' +
        '<span>가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.</span></div>' +
        '<button type="button" class="on-btn primary" data-on-act="login">닉네임 설정</button></div>';
      return;
    }
    if (isLoggedIn()) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.classList.remove('hidden');
    el.innerHTML = '<div class="on-guest-in"><div class="on-guest-txt"><b>🔐 로그인이 필요합니다</b>' +
      '<span>온라인 랭킹·도전장·방 대결은 계정에 기록이 저장됩니다. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다.</span></div>' +
      '<button type="button" class="on-btn primary" data-on-act="login">로그인 / 가입</button></div>';
  }

  function renderSummary() {
    var r = $('onMyRank'), w = $('onMyWins');
    if (!r || !w) return;
    if (S.lb && S.lb.me) {
      r.textContent = '#' + S.lb.me.rank;
      w.textContent = fmt(S.lb.me.online_wins);
    } else if (S.lb && isLoggedIn()) {
      r.textContent = '-';
      w.textContent = '-';
    } else {
      r.textContent = '-';
      w.textContent = '0';
    }
  }

  function renderBody() {
    var el = $('onlineBody');
    if (!el) return;
    renderSummary();
    if (STATIC_MODE) {
      el.innerHTML = '<div class="panel on-panel"><div class="sec-head"><span>Phase 2에서 열리는 기능</span><em>COMING SOON</em></div>' +
        '<div class="on-empty" style="line-height:1.8;text-align:left;padding:4px 10px">🏆 <b>전 세계 랭킹</b> — RP · 승리 · 킬 순위표<br>⚔️ <b>1대1 도전장</b> — 같은 맵·규칙으로 기록 대결<br>🎮 <b>방 코드 대결</b> — 친구와 실시간 점수 경쟁<br>👑 <b>관리자 콘솔</b> — 공지 · 상점 · 계정 관리</div>' +
        '<div class="on-foot-note">지금은 오프라인(게스트)으로 3D 아레나 · 48종 무기 · 20개 맵 · 6가지 모드를 모두 즐길 수 있어요.</div></div>';
      return;
    }
    if (S.tab === 'ranking') el.innerHTML = rankingHtml();
    else if (S.tab === 'challenges') el.innerHTML = challengesHtml();
    else if (S.tab === 'quick') el.innerHTML = (RA.PVP && SUPA) ? RA.PVP.renderHtml('quick') : supaSoonHtml('빠른 매칭', '⚡ <b>빠른 매칭</b> — 실시간 1대1 자동 매칭');
    else el.innerHTML = (RA.PVP && SUPA) ? RA.PVP.renderHtml('rooms') : roomsHtml();
  }

  Online.show = function () {
    if (!G) return;
    if (STATIC_MODE) {
      var tabsS = $('onlineTabs'); if (tabsS) tabsS.classList.add('hidden');
      renderTabs(); renderGuest(); renderBody();
      return;
    }
    renderTabs();
    renderGuest();
    renderBody();
    if (!isLoggedIn()) {
      if (S.room) { stopRoomPoll(); S.room = null; }
      roomCookieSet('');
    } else if (!S.room && !S.match) {
      var saved = roomCookieGet();
      if (saved && /^[A-Z0-9]{6}$/.test(saved)) resumeRoom(saved);
    }
    if (S.tab === 'ranking' && !S.lb && !S.lbLoading) loadLeaderboard();
    if (S.tab === 'challenges' && !S.ch && !S.chLoading) loadChallenges();
    if (S.room) startRoomPoll();
    if (RA.PVP && RA.PVP.onShow) { try { RA.PVP.onShow(); } catch (ePvOn) {} }
  };

  Online.onTabAway = function () {
    stopRoomPoll();
  };

  Online.refresh = function () {
    S.lb = null; S.ch = null; S.chResult = null; S.lbError = ''; S.chError = '';
    if (STATIC_MODE) {
      var tabsR = $('onlineTabs'); if (tabsR) tabsR.classList.add('hidden');
      renderTabs(); renderGuest(); renderBody();
      return;
    }
    if (!isLoggedIn() && S.room) { stopRoomPoll(); S.room = null; roomCookieSet(''); }
    renderTabs();
    renderGuest();
    renderBody();
    if (S.tab === 'ranking') loadLeaderboard();
    else if (S.tab === 'challenges') loadChallenges();
    if (S.room && S.tab === 'rooms') startRoomPoll();
  };

  /* ============================================================
     EVENTS
     ============================================================ */
  function switchTab(name) {
    if (name !== 'ranking' && name !== 'challenges' && name !== 'rooms' && name !== 'quick') return;
    S.tab = name;
    sfx('ui');
    renderTabs();
    renderBody();
    if (name === 'ranking') loadLeaderboard();
    else if (name === 'challenges') loadChallenges();
  }

  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-on-tab],[data-on-sort],[data-on-act],[data-pvp-act]') : null;
    if (!t) return;
    if (t.hasAttribute('data-pvp-act')) { if (RA.PVP && RA.PVP.onClick) RA.PVP.onClick(t, e); return; }
    if (t.hasAttribute('data-on-tab')) { switchTab(t.getAttribute('data-on-tab')); return; }
    if (t.hasAttribute('data-on-sort')) { S.sort = t.getAttribute('data-on-sort') || 'rp'; sfx('ui'); loadLeaderboard(); return; }
    var act = t.getAttribute('data-on-act');
    var code = t.getAttribute('data-code') || '';
    if (act === 'login') { sfx('ui'); if (RA.Auth && RA.Auth.openModal) RA.Auth.openModal('login'); }
    else if (act === 'lb-refresh') { sfx('ui'); loadLeaderboard(); }
    else if (act === 'ch-refresh') { sfx('ui'); loadChallenges(); }
    else if (act === 'ch-create') createChallenge();
    else if (act === 'ch-join') joinChallenge(code);
    else if (act === 'ch-replay') replayChallenge(code);
    else if (act === 'ch-play') playJoined(code);
    else if (act === 'copy') copyCode(code);
    else if (act === 'dismiss-result') { S.chResult = null; sfx('ui'); renderBody(); }
    else if (act === 'room-create') createRoom();
    else if (act === 'room-join') joinRoom();
    else if (act === 'room-start') startRoom();
    else if (act === 'room-leave') leaveRoom();
    else if (act === 'room-close') closeRoom();
    else if (act === 'room-admin-close') adminCloseRoomByCode();
    else if (act === 'room-refresh') { sfx('ui'); pollRoom(); }
  }

  Online.init = function (game) {
    G = game || RA.G;
    var root = $('online');
    if (!root) return;
    root.addEventListener('click', onClick);
    if (RA.PVP && RA.PVP.init) { try { RA.PVP.init(G); } catch (ePvi) {} }
    var codeInput = $('onRoomCode');
    if (codeInput) {
      codeInput.addEventListener('input', function () {
        S.roomCodeInput = String(codeInput.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        if (codeInput.value !== S.roomCodeInput) codeInput.value = S.roomCodeInput;
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (STATIC_MODE) return;
      if (!G || G.tab !== 'online' || G.screen !== 'lobby') return;
      if (S.tab === 'ranking' && !S.lb) loadLeaderboard();
      if (S.tab === 'challenges' && !S.ch) loadChallenges();
      if (S.room) pollRoom();
    });
  };

  // Exposed for tests / debugging (no secrets).
  Online._debugSetElapsed = function (remainSec) {
    var m = S.match; if (!m) return;
    var r = Math.max(0, Number(remainSec) || 0);
    if (m.kind === 'room' && m.deadlineMs) m.deadlineMs = Date.now() + r * 1000;
    if (m.kind === 'challenge' && m.startedMs) m.startedMs = Date.now() - Math.max(0, (m.timeLimitS - r) * 1000);
  };
  Online._state = function () {
    return {
      tab: S.tab, sort: S.sort, lbLoaded: !!S.lb, chLoaded: !!S.ch,
      room: S.room ? { code: S.room.code, status: S.room.status, players: S.room.player_count } : null,
      polling: !!S.roomPoll, match: S.match ? { kind: S.match.kind, code: S.match.code, elapsed: S.match.elapsed } : null,
      pvp: (RA.PVP && RA.PVP.debugState) ? (function () { try { return RA.PVP.debugState(); } catch (ePvd) { return null; } })() : null,
      chResult: S.chResult ? { code: S.chResult.code, iWon: S.chResult.iWon, gotKey: S.chResult.gotKey, benchmarkOnly: !!S.chResult.benchmarkOnly } : null,
      busy: S.busy
    };
  };
})(window.RA);
