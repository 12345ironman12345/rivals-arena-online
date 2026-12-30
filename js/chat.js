/* RIVALS ARENA — 3D Online · v6.0 Real-Time Chat (Global + Room) with xxxxx profanity filter
   - Supabase Realtime Broadcast (Phoenix-channels WebSocket, zero extra cost): topic `realtime:chat:global`
     and room topic `realtime:pvp:room:<CODE>` (same room channel as PvP — chat events are `chat_msg` / `chat_del`).
   - Profanity filter runs on SEND and RECEIVE: Korean words, chosung slang (ㅅㅂ·ㅂㅅ·ㅈㄴ…), English profanity,
     spacing/punctuation/leet evasion (f.u.c.k / 시 발 / fuuuck). Every matched span → exact string `xxxxx`.
   - Safety/UX: max 120 chars · 1.2s anti-spam cooldown · last 60 messages per channel in memory ·
     XSS-safe DOM (textContent only, never innerHTML for user content) · 👑 owner / 🛡️ sub badges ·
     owner/sub tap a message to delete it for everyone (`chat_del`). */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Chat = RA.Chat = {};
  var $ = function (id) { return document.getElementById(id); };
  var MAX_LEN = 120, MAX_MSGS = 60, COOLDOWN_MS = 1200;
  var MASK = 'xxxxx';

  /* ============================================================
     PROFANITY FILTER  (send + receive; evasion-tolerant; → xxxxx)
     ============================================================ */
  var KO_WORDS = [
    '시발', '씨발', '시팔', '씨팔', '씨빨', '시빨', '시바', '씨바', '씨부랄', '시부랄', '씨부럴',
    '좆', '좃', '좆같', '좆까', '좆나', '좆도', '제기랄',
    '병신', '븅신', '빙신', '병시', '양아치', '쌍놈', '쌍년', '창녀', '매춘', '걸레', '호로자식', '호로새끼',
    '새끼', '개새끼', '개색기', '개쉐', '개새', '미친놈', '미친년', '미친새끼', '미쳐돌',
    '엿먹', '엿같', '꺼져', '개같', '개년', '개놈', '개돼지', '똥개', '등신',
    '지랄', '쥐랄', '뒈져', '뒤져', '뒈지', '뒤지', '디져', '디지', '닥쳐', '처맞', '쳐맞', '패죽', '죽여버'
  ];
  var CHO_WORDS = [
    'ㅅㅂ', 'ㅆㅂ', 'ㅂㅅ', 'ㅈㄴ', 'ㄲㅈ', 'ㅁㅊ', 'ㅈㄹ', 'ㄱㅅㄲ', 'ㅅㄲ', 'ㅆㅅㅂ', 'ㅄ', 'ㅈ같', 'ㅈ까',
    'ㅅㅂㄴ', 'ㅆㅂㄹ', 'ㅁㅊㄴ', 'ㄲㅈㅈ', 'ㅅㅋ', 'ㅂㅈ', 'ㅊㅈ', 'ㄷㅈ', 'ㅇㅂ', 'ㅈ도'
  ];
  var EN_WORDS = [
    'fuck', 'fuk', 'fck', 'phuck', 'motherfuck', 'fuckface', 'fuckass', 'shit', 'shyt', 'bullshit', 'horseshit',
    'dipshit', 'shithead', 'bitch', 'bitchass', 'asshole', 'asshat', 'bastard', 'dick', 'dickhead', 'cunt',
    'pussy', 'whore', 'slut', 'cock', 'nigger', 'nigga', 'faggot', 'retard', 'dumbass', 'jackass', 'twat',
    'wanker', 'prick', 'bollocks', 'douche', 'douchebag', 'goddamn', 'wtf', 'stfu', 'kys'
  ];
  var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '6': 'g', '9': 'g', '2': 'z' };
  // symbols that double as leet letters ONLY beside Latin letters (so 씨@발 is read as 씨발, @sshole as asshole)
  var LEET_SYM = { '@': 'a', '$': 's', '!': 'i' };
  var TERMS = [];
  KO_WORDS.concat(CHO_WORDS, EN_WORDS).forEach(function (w) {
    var k = w.toLowerCase();
    if (TERMS.indexOf(k) < 0) TERMS.push(k);
  });
  // longest first so "개새끼" wins over "새끼" when spans overlap
  TERMS.sort(function (a, b) { return b.length - a.length; });

  function isSep(ch) {
    return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\u00a0' || ch === '\u200b' ||
      '._-*~\'"`|/\\,;:!?()[]{}<>+='.indexOf(ch) >= 0;
  }
  // Build a normalized string + char-index map:
  //  - lowercase, leet → letters, separators removed (spacing/punctuation evasion)
  //  - runs of the same letter collapsed (fuuuck → fuck, 시이발 → 시발)
  function latinNeighbor(str, i, dir) {
    for (var j = i + dir; j >= 0 && j < str.length; j += dir) {
      var c = str.charAt(j);
      if (isSep(c) || LEET_SYM[c]) continue;
      return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
    }
    return false;
  }
  function buildNorm(str) {
    var norm = '', idx = [], i, ch, mapped, prev = '';
    for (i = 0; i < str.length; i++) {
      ch = str.charAt(i);
      if (LEET_SYM[ch]) {
        if (!(latinNeighbor(str, i, -1) || latinNeighbor(str, i, 1))) continue; // Korean context → separator (씨@발 → 씨발)
        mapped = LEET_SYM[ch];
      } else if (isSep(ch)) continue;
      else mapped = LEET[ch] || ch.toLowerCase();
      if (mapped === prev && mapped >= 'a' && mapped <= 'z') continue; // collapse repeated LATIN letters only (fuuuck → fuck) — never collapse Korean jamo across words (ㅅㅂ ㅂㅅ)
      prev = mapped;
      norm += mapped; idx.push(i);
    }
    return { norm: norm, idx: idx };
  }
  Chat.filterText = function (input) {
    var s = String(input == null ? '' : input);
    if (!s) return '';
    s = s.replace(/[\u0000-\u001f\u007f]/g, ' '); // strip control chars
    if (s.length > MAX_LEN) s = s.slice(0, MAX_LEN);
    var b = buildNorm(s), norm = b.norm, idx = b.idx;
    if (!norm) return s;
    var spans = [];
    for (var t = 0; t < TERMS.length; t++) {
      var term = TERMS[t];
      var from = 0, pos;
      while ((pos = norm.indexOf(term, from)) >= 0) {
        spans.push([pos, pos + term.length]);
        from = pos + 1;
      }
    }
    if (!spans.length) return s;
    // merge overlapping normalized spans
    spans.sort(function (a, b2) { return a[0] - b2[0] || b2[1] - a[1]; });
    var merged = [];
    spans.forEach(function (sp) {
      var last = merged[merged.length - 1];
      if (last && sp[0] < last[1]) { if (sp[1] > last[1]) last[1] = sp[1]; } // strict overlap only: adjacent bad words stay separate xxxxx
      else merged.push([sp[0], sp[1]]);
    });
    // map normalized spans back to original character spans
    var orig = merged.map(function (sp) {
      return [idx[sp[0]], idx[sp[1] - 1] + 1];
    }).sort(function (a, b3) { return a[0] - b3[0]; });
    var out = '', cur = 0;
    orig.forEach(function (rg) {
      var a = Math.max(cur, rg[0]), z = Math.max(a, rg[1]);
      if (a > cur) out += s.slice(cur, a);
      out += MASK;
      cur = z;
    });
    if (cur < s.length) out += s.slice(cur);
    return out;
  };
  Chat.hasProfanity = function (s) { return Chat.filterText(s) !== String(s == null ? '' : s); };

  /* ============================================================
     MINIMAL PHOENIX-CHANNELS REALTIME CLIENT (Broadcast only)
     ============================================================ */
  var RT = { ws: null, seq: 0, connected: false, hb: 0, retryT: 0, channels: {} };
  function wsUrl() {
    var base = (RA.Supa && RA.Supa.realtimeWs) || 'wss://vldrkgimusphjtegamzt.supabase.co/realtime/v1/websocket';
    var key = (RA.Supa && RA.Supa.key) || '';
    return base + '?apikey=' + encodeURIComponent(key) + '&vsn=1.0.0';
  }
  function raw(obj) { try { if (RT.ws && RT.ws.readyState === 1) RT.ws.send(JSON.stringify(obj)); } catch (e) {} }
  function connect() {
    if (RT.ws && (RT.ws.readyState === 0 || RT.ws.readyState === 1)) return;
    if (!(RA.Supa && RA.Supa.key)) return;
    var ws;
    try { ws = new WebSocket(wsUrl()); } catch (e) { scheduleReconnect(); return; }
    RT.ws = ws;
    ws.onopen = function () {
      if (RT.ws !== ws) return;
      RT.connected = true;
      for (var t in RT.channels) if (RT.channels[t] && RT.channels[t].wanted) RT.channels[t].join();
      if (RT.hb) clearInterval(RT.hb);
      RT.hb = setInterval(function () { raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++RT.seq) }); }, 25000);
      paintConn();
    };
    ws.onmessage = function (ev) {
      var msg = null;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (!msg || msg.topic === 'phoenix') return;
      var ch = RT.channels[msg.topic];
      if (ch) ch.onMsg(msg);
    };
    ws.onclose = function () {
      if (RT.ws !== ws) return;
      RT.connected = false;
      if (RT.hb) { clearInterval(RT.hb); RT.hb = 0; }
      for (var t in RT.channels) if (RT.channels[t]) RT.channels[t].joined = false;
      paintConn();
      scheduleReconnect();
    };
    ws.onerror = function () { try { if (RT.ws === ws) ws.close(); } catch (e2) {} };
  }
  function scheduleReconnect() {
    if (RT.retryT) return;
    RT.retryT = setTimeout(function () {
      RT.retryT = 0;
      var any = false;
      for (var t in RT.channels) if (RT.channels[t] && RT.channels[t].wanted) any = true;
      if (any) connect();
    }, 1800);
  }

  function Channel(topic, evName, onMsg) {
    this.topic = topic;
    this.topicName = topic.replace(/^realtime:/, '');
    this.evName = evName; // 'chat_msg' | 'chat_del'
    this.onEvent = onMsg; // NB: must NOT shadow Channel.prototype.onMsg (Phoenix frame handler)
    this.joined = false; this.wanted = false; this.joinRef = null; this.pending = [];
  }
  Channel.prototype.join = function () {
    var ref = String(++RT.seq);
    this.joinRef = ref; this.joined = false;
    raw({
      topic: this.topic, event: 'phx_join',
      payload: { config: { broadcast: { ack: false, self: false }, presence: { key: 'chat-' + Math.random().toString(36).slice(2, 8) }, private: false }, access_token: null },
      ref: ref, join_ref: ref
    });
  };
  Channel.prototype.subscribe = function () {
    this.wanted = true;
    RT.channels[this.topic] = this;
    connect();
    if (RT.connected) this.join();
  };
  Channel.prototype.leave = function () {
    this.wanted = false;
    delete RT.channels[this.topic];
    if (this.joined) raw({ topic: this.topic, event: 'phx_leave', payload: {}, ref: String(++RT.seq), join_ref: this.joinRef });
    this.joined = false; this.pending = [];
  };
  Channel.prototype.onMsg = function (msg) {
    if (msg.event === 'phx_reply' && msg.ref === this.joinRef) {
      if (msg.payload && msg.payload.status === 'ok') {
        this.joined = true;
        var pend = this.pending; this.pending = [];
        for (var i = 0; i < pend.length; i++) this._push(pend[i][0], pend[i][1]);
        paintConn();
      }
      return;
    }
    if (msg.event === 'broadcast') {
      var p = msg.payload || {};
      if (p.event === this.evName || p.event === 'chat_msg' || p.event === 'chat_del') {
        try { this.onEvent(p.event, p.payload || {}); } catch (e) {}
      }
    }
    if (msg.event === 'phx_error' || msg.event === 'phx_close') { this.joined = false; paintConn(); }
  };
  Channel.prototype._push = function (event, payload) {
    raw({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: event, payload: payload }, ref: String(++RT.seq), join_ref: this.joinRef || String(RT.seq) });
  };
  Channel.prototype.send = function (event, payload) {
    if (this.joined) this._push(event, payload);
    else { this.pending.push([event, payload]); if (this.pending.length > 20) this.pending.shift(); }
  };

  /* ============================================================
     STATE
     ============================================================ */
  var S = {
    global: [], room: [], roomCode: null,
    tab: 'global', open: false, hudOpen: false,
    seen: {}, lastSend: 0, unreadG: 0, unreadR: 0,
    globalCh: null, roomCh: null, initialized: false
  };
  function myPid() { return (RA.Supa && RA.Supa.playerId) ? RA.Supa.playerId() : 'anon'; }
  function myName() {
    var n = (RA.Supa && RA.Supa.getNickname) ? RA.Supa.getNickname() : '';
    return n || '플레이어';
  }
  function myRole() {
    try {
      if (RA.Core && RA.Core.isOwner && RA.Core.isOwner()) return 'owner';
      if (RA.Supa && RA.Supa.isAdminSession && RA.Supa.isAdminSession()) return 'sub';
    } catch (e) {}
    return '';
  }
  Chat.myRole = myRole;
  function myRank() { try { return (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze'; } catch (e) { return 'bronze'; } }
  Chat.myRank = myRank;
  Chat.canModerate = function () { return !!(RA.Supa && RA.Supa.isAdminSession && RA.Supa.isAdminSession()); };
  function makeId() { return myPid() + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function tsText(at) {
    try { var d = new Date(at || Date.now()); function p2(n) { return n < 10 ? '0' + n : '' + n; } return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
    catch (e) { return ''; }
  }

  /* ============================================================
     MESSAGE HANDLING
     ============================================================ */
  function acceptMsg(scope, m) {
    if (!m || typeof m !== 'object') return null;
    var text = Chat.filterText(typeof m.text === 'string' ? m.text : '');
    if (!text) return null;
    var id = (typeof m.id === 'string' && m.id.length <= 80) ? m.id : makeId();
    if (S.seen[id]) return null;
    S.seen[id] = 1;
    var out = {
      id: id,
      pid: typeof m.pid === 'string' ? m.pid.slice(0, 40) : '',
      name: typeof m.name === 'string' ? m.name.slice(0, 16) : '플레이어',
      text: text,
      role: (m.role === 'owner' || m.role === 'sub') ? m.role : '',
      rk: (typeof m.rk === 'string' && RA.RANK_BY_ID && RA.RANK_BY_ID[m.rk]) ? m.rk : '',
      at: Number(m.at) || Date.now()
    };
    var list = S[scope];
    list.push(out);
    while (list.length > MAX_MSGS) list.shift();
    return out;
  }
  function handleIncoming(scope, ev, p) {
    if (ev === 'chat_msg') {
      var out = acceptMsg(scope, p);
      if (!out) return;
      if (scope === 'global') { if (!S.open || S.tab !== 'global') S.unreadG++; }
      else { if (!S.open || S.tab !== 'room') { if (!S.hudOpen) S.unreadR++; } }
      render();
    } else if (ev === 'chat_del') {
      if (!p || (p.role !== 'owner' && p.role !== 'sub')) return;
      var id = String(p.id || '');
      var arr = S[scope];
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === id) { arr.splice(i, 1); render(); break; }
      }
    }
  }

  /* ============================================================
     CHANNELS
     ============================================================ */
  function ensureGlobal() {
    if (S.globalCh) return S.globalCh;
    S.globalCh = new Channel('realtime:chat:global', 'chat_msg', function (ev, p) { handleIncoming('global', ev, p); });
    S.globalCh.subscribe();
    return S.globalCh;
  }
  function activeChannel() {
    if (S.tab === 'room' && S.roomCh) return S.roomCh;
    return ensureGlobal();
  }
  Chat.roomChanged = function (code) {
    code = code ? String(code).toUpperCase().replace(/[^A-Z0-9]/g, '') : null;
    if (code === S.roomCode) { syncChrome(); return; }
    if (S.roomCh) { try { S.roomCh.leave(); } catch (e) {} S.roomCh = null; }
    S.roomCode = code;
    S.room = [];
    S.unreadR = 0;
    if (code) {
      S.roomCh = new Channel('realtime:pvp:room:' + code, 'chat_msg', function (ev, p) { handleIncoming('room', ev, p); });
      S.roomCh.subscribe();
    } else if (S.tab === 'room') {
      S.tab = 'global';
    }
    render(); syncChrome();
  };
  /* v16.0 — admin chat mute (set by RA.Mod over realtime + persisted server-side muted_until) */
  Chat.muteState = function () {
    try { if (RA.Mod && RA.Mod.muteState) return RA.Mod.muteState(); } catch (e) {}
    return { muted: false, left: 0, until: 0, reason: '' };
  };
  function send(text, forceScope) {
    var now = Date.now();
    var mst = Chat.muteState();
    if (mst && mst.muted) {
      if (RA.Core && RA.Core.toast) RA.Core.toast('🔇 채팅 뮤트 중 · ' + ((RA.Mod && RA.Mod.leftText) ? RA.Mod.leftText(mst.left) : '') + (mst.reason ? ' · ' + mst.reason : ''));
      return false;
    }
    if (now - S.lastSend < COOLDOWN_MS) {
      if (RA.Core && RA.Core.toast) RA.Core.toast('너무 빨리 보내고 있어요 · 잠시 후 다시');
      return false;
    }
    var scope = (forceScope === 'room' && S.roomCode) ? 'room' : ((S.tab === 'room' && S.roomCode) ? 'room' : 'global');
    var rawIn = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, MAX_LEN);
    if (!rawIn) return false;
    var clean = Chat.filterText(rawIn); // filter on SEND too
    var msg = { t: 'chat_msg', id: makeId(), pid: myPid(), name: myName(), text: clean, role: myRole(), rk: myRank(), at: now };
    S.lastSend = now;
    var ch = scope === 'room' ? S.roomCh : ensureGlobal();
    if (ch) ch.send('chat_msg', msg);
    acceptMsg(scope, msg); // self echo (own broadcast is not reflected by Supabase self:false)
    render();
    return true;
  }
  Chat.send = send;
  Chat._incoming = handleIncoming; // test hook

  /* ============================================================
     RENDERING (textContent only — XSS-safe)
     ============================================================ */
  function buildMsgEl(m, scope) {
    var row = document.createElement('div');
    row.className = 'cd-msg' + (m.role === 'owner' ? ' is-owner' : (m.role === 'sub' ? ' is-sub' : '')) + (m.pid && m.pid === myPid() ? ' is-me' : '');
    row.dataset.id = m.id;
    var top = document.createElement('div'); top.className = 'cd-msg-top';
    if (m.role === 'owner') { var b1 = document.createElement('span'); b1.className = 'cd-badge owner'; b1.textContent = '👑 OWNER'; top.appendChild(b1); }
    else if (m.role === 'sub') { var b2 = document.createElement('span'); b2.className = 'cd-badge sub'; b2.textContent = '🛡️'; top.appendChild(b2); }
    if (m.rk && RA.Core && RA.Core.rankBadge) {
      var rb = document.createElement('span'); rb.className = 'cd-rk';
      rb.innerHTML = RA.Core.rankBadge(m.rk, { name: false, size: 'sm' });
      top.appendChild(rb);
    }
    var nm = document.createElement('b'); nm.className = 'cd-name'; nm.textContent = m.name; top.appendChild(nm);
    var tm = document.createElement('span'); tm.className = 'cd-time'; tm.textContent = tsText(m.at); top.appendChild(tm);
    function delThis() {
      var ch = scope === 'room' ? S.roomCh : S.globalCh;
      try { if (ch) ch.send('chat_del', { t: 'chat_del', id: m.id, role: myRole() }); } catch (e) {}
      var arr = S[scope];
      for (var i = 0; i < arr.length; i++) if (arr[i].id === m.id) { arr.splice(i, 1); break; }
      if (RA.Core && RA.Core.toast) RA.Core.toast('🗑️ 메시지 삭제됨');
      render();
    }
    if (Chat.canModerate()) {
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'cd-del'; del.title = '메시지 삭제'; del.setAttribute('aria-label', '메시지 삭제'); del.textContent = '🗑️';
      del.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); delThis(); });
      top.appendChild(del);
    }
    row.appendChild(top);
    var tx = document.createElement('div'); tx.className = 'cd-text'; tx.textContent = m.text; row.appendChild(tx);
    if (Chat.canModerate()) {
      row.classList.add('can-del');
      row.title = '탭하여 이 메시지 삭제';
      row.addEventListener('click', function () { delThis(); });
    }
    return row;
  }
  function paintList(el, scope) {
    if (!el) return;
    var arr = S[scope];
    el.textContent = '';
    // empty state (translated via i18n observer: keep plain Korean text node)
    if (!arr.length) {
      var es = document.createElement('div'); es.className = 'cd-empty';
      es.textContent = scope === 'room' ? '아직 방 채팅이 없습니다 · 인사해 보세요!' : '아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!';
      el.appendChild(es);
      return;
    }
    for (var i = 0; i < arr.length; i++) el.appendChild(buildMsgEl(arr[i], scope));
    el.scrollTop = el.scrollHeight;
  }
  function render() {
    var drawer = $('chatDrawer');
    var list = $('chatList');
    if (drawer && !drawer.classList.contains('hidden') && list) {
      var scope = (S.tab === 'room' && S.roomCode) ? 'room' : 'global';
      paintList(list, scope);
      var inp = $('chatInput');
      if (inp) inp.placeholder = scope === 'room' ? '방 채팅 메시지 입력 (욕설은 xxxxx 처리)' : '전체 채팅 메시지 입력 (욕설은 xxxxx 처리)';
    }
    var hlist = $('chatHudList');
    if (hlist && S.hudOpen) paintList(hlist, S.roomCode ? 'room' : 'global');
    // unread dots
    var dg = $('chatFabDot'); if (dg) dg.classList.toggle('hidden', !(S.unreadG > 0));
    var dh = $('chatHudDot'); if (dh) dh.classList.toggle('hidden', !(S.unreadR > 0));
    // room tab availability
    var rt = $('chatRoomTab');
    if (rt) { rt.classList.toggle('hidden', !S.roomCode); rt.classList.toggle('active', S.tab === 'room' && !!S.roomCode); }
    var gt = document.querySelector('.cd-tab[data-chat-tab="global"]');
    if (gt) gt.classList.toggle('active', !(S.tab === 'room' && S.roomCode));
    var note = $('chatNote');
    if (note) {
      var baseNote = S.roomCode ? ('방 코드 ' + S.roomCode + ' · 방 채팅은 같은 방 친구에게만 보입니다 · 욕설은 xxxxx 처리') : '최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다';
      var ms = Chat.muteState();
      if (ms && ms.muted) {
        note.textContent = '🔇 채팅 뮤트 중 · ' + ((RA.Mod && RA.Mod.leftText) ? RA.Mod.leftText(ms.left) : '') + (ms.reason ? ' (' + ms.reason + ')' : '') + ' · ' + baseNote;
        note.classList.add('muted');
      } else {
        note.textContent = baseNote;
        note.classList.remove('muted');
      }
    }
    var fab = $('chatFab');
    if (fab) fab.classList.toggle('has-unread', S.unreadG > 0);
    var hb = $('chatHudBtn');
    if (hb) hb.classList.toggle('has-unread', S.unreadR > 0);
  }
  Chat.render = render;
  function paintConn() {
    var el = $('chatConn');
    if (!el) return;
    el.textContent = RT.connected ? '🟢 연결됨' : '🟡 연결 중...';
    el.classList.toggle('ok', RT.connected);
  }

  /* ============================================================
     UI OPEN / CLOSE + CHROME VISIBILITY
     ============================================================ */
  function openDrawer(tab) {
    S.open = true;
    if (tab === 'room' && S.roomCode) S.tab = 'room';
    else if (tab) S.tab = tab;
    if (S.tab === 'room' && !S.roomCode) S.tab = 'global';
    if (S.tab === 'global') S.unreadG = 0; else S.unreadR = 0;
    var d = $('chatDrawer'); if (d) d.classList.remove('hidden');
    var f = $('chatFab'); if (f) f.setAttribute('aria-expanded', 'true');
    ensureGlobal();
    render(); paintConn();
    try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('ui'); } catch (e) {}
  }
  function closeDrawer() {
    S.open = false;
    var d = $('chatDrawer'); if (d) d.classList.add('hidden');
    var f = $('chatFab'); if (f) f.setAttribute('aria-expanded', 'false');
    try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('ui'); } catch (e) {}
  }
  function openHud() {
    S.hudOpen = true; S.unreadR = 0;
    if (!S.roomCode && !ensureGlobal) return;
    var p = $('chatHudPanel'); if (p) p.classList.remove('hidden');
    render();
  }
  function closeHud() {
    S.hudOpen = false;
    var p = $('chatHudPanel'); if (p) p.classList.add('hidden');
    try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('ui'); } catch (e) {}
  }
  // show the floating 💬 button in menus, the mini 💬 button inside PvP matches
  function syncChrome() {
    var G = RA.G || {};
    var inGame = G.screen === 'game';
    var fab = $('chatFab');
    if (fab) fab.classList.toggle('hidden', inGame);
    var hb = $('chatHudBtn');
    if (hb) hb.classList.toggle('hidden', !(inGame && !!S.roomCode));
    if (inGame && !S.roomCode) closeHud();
    var addBot = $('chatAddBtn');
    if (addBot) addBot.classList.toggle('hidden', !(G.screen === 'lobby' && S.roomCode));
    var rt = $('chatRoomTab'); if (rt) rt.classList.toggle('hidden', !S.roomCode);
  }
  Chat.syncChrome = syncChrome;
  Chat.open = openDrawer;
  Chat.close = closeDrawer;
  Chat.isOpen = function () { return S.open; };
  Chat.state = function () {
    var g = S.global, r = S.room;
    return {
      connected: RT.connected, roomCode: S.roomCode, tab: S.tab, open: S.open,
      global: g.map(function (m) { return { id: m.id, name: m.name, text: m.text, role: m.role, at: m.at }; }),
      room: r.map(function (m) { return { id: m.id, name: m.name, text: m.text, role: m.role, at: m.at }; }),
      globalTopic: S.globalCh ? S.globalCh.topicName : null,
      roomTopic: S.roomCh ? S.roomCh.topicName : null,
      globalJoined: !!(S.globalCh && S.globalCh.joined), roomJoined: !!(S.roomCh && S.roomCh.joined),
      muted: Chat.muteState()
    };
  };

  /* ============================================================
     INIT
     ============================================================ */
  Chat.init = function () {
    if (S.initialized) return;
    S.initialized = true;
    ensureGlobal();
    var fab = $('chatFab'); if (fab) fab.addEventListener('click', function () { if (S.open) closeDrawer(); else openDrawer(); });
    var addBot = $('chatAddBtn'); if (addBot) addBot.addEventListener('click', function () { openDrawer('room'); });
    var cx = $('chatClose'); if (cx) cx.addEventListener('click', closeDrawer);
    Array.prototype.forEach.call(document.querySelectorAll('.cd-tab[data-chat-tab]'), function (t) {
      t.addEventListener('click', function () {
        var tab = t.getAttribute('data-chat-tab');
        if (tab === 'room' && !S.roomCode) { if (RA.Core && RA.Core.toast) RA.Core.toast('지금은 참가 중인 방이 없습니다'); return; }
        S.tab = tab === 'room' ? 'room' : 'global';
        if (S.tab === 'global') S.unreadG = 0; else S.unreadR = 0;
        try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('ui'); } catch (e) {}
        render();
      });
    });
    function bindForm(formId, inputId) {
      var form = $(formId); if (!form) return;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = $(inputId); if (!inp) return;
        if (send(inp.value, formId === 'chatHudForm' ? 'room' : null)) { inp.value = ''; inp.blur(); }
      });
    }
    bindForm('chatForm', 'chatInput');
    bindForm('chatHudForm', 'chatHudInput');
    var hb = $('chatHudBtn'); if (hb) hb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (S.hudOpen) closeHud(); else openHud(); });
    var hc = $('chatHudClose'); if (hc) hc.addEventListener('click', closeHud);
    // keep the mini chat compact & never stealing aim drags (stop pointer events bubbling into look zone)
    var hp = $('chatHudPanel');
    if (hp) ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove'].forEach(function (evt) {
      hp.addEventListener(evt, function (e) { e.stopPropagation(); }, { passive: true });
    });
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Escape' && S.open) { closeDrawer(); }
    });
    // sync room topic if the PvP room changed before Chat was initialized
    try { if (RA.PVP && RA.PVP.roomCode) { var rc = RA.PVP.roomCode(); if (rc) Chat.roomChanged(rc); } } catch (e1) {}
    setInterval(function () {
      try { if (RA.PVP && RA.PVP.roomCode) { var rc = RA.PVP.roomCode(); if (rc !== S.roomCode) Chat.roomChanged(rc); } } catch (e2) {}
      syncChrome();
    }, 700);
    syncChrome();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Chat.init);
  else Chat.init();
})(window.RA);
