/* RIVALS ARENA — 3D Online · real-time 1v1 / 2v2 / 3v3 PvP over Supabase Realtime.
   - Zero external dependencies: a tiny Phoenix-channels WebSocket wrapper for
     wss://<project>.supabase.co/realtime/v1/websocket?apikey=<publishable_key>&vsn=1.0.0
   - Broadcast: pos (15 Hz) · bots (host-simulated AI mirrors) · fire · hit · death · round_end · match_start · match_end
   - Presence: room roster + teams (BLUE / RED), team switching, host election, quick-match queue
   - Victim-authoritative HP: a hit is forwarded to the owning client, which applies it with Core.damageEnt
     and reports its own alive/hp in the 15 Hz pos packets. The host is authoritative for team-wipe round ends.
   - Rewards: the engine's normal match finish path applies career stats (RP · wins · kills) + +1 key on win and
     pushes them through Supa.syncFromSave (player_sync). Riva (리바) is NEVER granted here. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var PvP = RA.PVP = {};
  var $ = function (id) { return document.getElementById(id); };
  var G = null;

  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var POS_MS = 66;          // 15 Hz
  var BOTS_MS = 80;         // 12.5 Hz
  var FIRE_THROTTLE_MS = 32;
  var MISS_LIMIT_MS = 5000; // opponent left > 5s → abort
  var QUICK_PRACTICE_AFTER_MS = 15000;

  /* ---------------------------------------------------------------- utils */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function r3(v) { return Math.round((Number(v) || 0) * 1000) / 1000; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function sfx(name) { try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play(name); } catch (e) {} }
  function toast(msg) { try { if (RA.Core && RA.Core.toast) RA.Core.toast(msg); } catch (e) {} }
  function supaKey() { return (RA.Supa && RA.Supa.key) || ''; }
  function realtimeWsUrl() {
    var base = (RA.Supa && RA.Supa.realtimeWs) || 'wss://vldrkgimusphjtegamzt.supabase.co/realtime/v1/websocket';
    return base + '?apikey=' + encodeURIComponent(supaKey()) + '&vsn=1.0.0';
  }
  function myPid() { return (RA.Supa && RA.Supa.playerId) ? RA.Supa.playerId() : 'anon'; }
  function myName() {
    var n = (RA.Supa && RA.Supa.getNickname) ? RA.Supa.getNickname() : '';
    return n || '플레이어';
  }
  function isLoggedIn() { return !!(RA.Supa && RA.Supa.getNickname && RA.Supa.getNickname()); }
  function openNickname() {
    try { if (RA.Auth && RA.Auth.openModal) { RA.Auth.openModal('login'); return; } } catch (e) {}
    toast('닉네임을 먼저 설정해 주세요');
  }
  function mapName(id) { var m = RA.MAPS && RA.MAPS[id]; return m ? m.name : id; }
  function teamLabel(ts) { return (ts || 1) + '대' + (ts || 1); }

  var cid = null;
  function myCid() {
    if (!cid) cid = myPid() + '~' + Math.random().toString(36).slice(2, 6);
    return cid;
  }
  function randCode() {
    var s = '';
    for (var i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    return s;
  }
  function pairCode(a, b) {
    var str = [String(a), String(b)].sort().join('|');
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    var out = '';
    for (var j = 0; j < 6; j++) { out += CODE_CHARS[h % CODE_CHARS.length]; h = Math.floor(h / CODE_CHARS.length) + (j + 1) * 7919; }
    return out;
  }
  function copyText(code) {
    code = String(code || '').toUpperCase();
    if (!code) return;
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = code; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-999px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, code.length);
      try { ok = document.execCommand('copy'); } catch (e1) { ok = false; }
      document.body.removeChild(ta);
    } catch (e2) { ok = false; }
    if (ok) { toast('코드 복사됨! · ' + code); sfx('ui'); }
    else { toast('길게 눌러 코드를 복사하세요 · ' + code); sfx('deny'); }
  }

  /* ============================================================
     MINIMAL PHOENIX-CHANNELS REALTIME CLIENT (Broadcast + Presence)
     ============================================================ */
  var RT = {
    ws: null, seq: 0, connected: false, hb: 0, retryT: 0, closedByUser: false, channels: {},
    raw: function (obj) {
      try { if (RT.ws && RT.ws.readyState === 1) RT.ws.send(JSON.stringify(obj)); } catch (e) {}
    },
    heartbeat: function () {
      RT.raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++RT.seq) });
    },
    connect: function () {
      if (RT.ws && (RT.ws.readyState === 0 || RT.ws.readyState === 1)) return;
      if (!supaKey()) return;
      RT.closedByUser = false;
      var ws;
      try { ws = new WebSocket(realtimeWsUrl()); } catch (e) { scheduleReconnect(); return; }
      RT.ws = ws;
      ws.onopen = function () {
        if (RT.ws !== ws) return;
        RT.connected = true;
        for (var t in RT.channels) { if (RT.channels[t] && RT.channels[t].wanted) RT.channels[t]._sendJoin(); }
        if (RT.hb) clearInterval(RT.hb);
        RT.hb = setInterval(RT.heartbeat, 25000);
      };
      ws.onmessage = function (ev) {
        var msg = null;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (!msg) return;
        if (msg.event === 'phx_reply' && msg.topic === 'phoenix') return;
        var ch = RT.channels[msg.topic];
        if (ch) ch._onMsg(msg);
      };
      ws.onclose = function () {
        if (RT.ws !== ws) return;
        RT.connected = false;
        if (RT.hb) { clearInterval(RT.hb); RT.hb = 0; }
        for (var t in RT.channels) { if (RT.channels[t]) RT.channels[t].joined = false; }
        if (!RT.closedByUser) scheduleReconnect();
      };
      ws.onerror = function () { try { if (RT.ws === ws) ws.close(); } catch (e) {} };
    }
  };
  function scheduleReconnect() {
    if (RT.retryT) return;
    RT.retryT = setTimeout(function () {
      RT.retryT = 0;
      var any = false;
      for (var t in RT.channels) { if (RT.channels[t] && RT.channels[t].wanted) any = true; }
      if (any) RT.connect();
    }, 1500);
  }

  function Channel(name, opts) {
    opts = opts || {};
    this.name = name;
    this.topic = 'realtime:' + name;
    this.opts = opts;
    this.handlers = {};
    this.presence = {};
    this.joined = false;
    this.wanted = false;
    this.joinRef = null;
    this.trackPayload = null;
    this._lastTrackStr = '';
    this._pendingPush = [];
  }
  Channel.prototype.on = function (ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); };
  Channel.prototype._emit = function (ev, data) {
    var hs = this.handlers[ev];
    if (!hs) return;
    for (var i = 0; i < hs.length; i++) { try { hs[i](data); } catch (e) {} }
  };
  Channel.prototype.subscribe = function () {
    this.wanted = true;
    RT.channels[this.topic] = this;
    RT.connect();
    if (RT.connected) this._sendJoin();
  };
  Channel.prototype._sendJoin = function () {
    var ref = String(++RT.seq);
    this.joinRef = ref; this.joined = false; this.presence = {};
    RT.raw({
      topic: this.topic, event: 'phx_join',
      payload: { config: { broadcast: { ack: false, self: false }, presence: { key: this.opts.presenceKey || myCid() }, private: false }, access_token: null },
      ref: ref, join_ref: ref
    });
  };
  Channel.prototype._onMsg = function (msg) {
    try {
      S._evlog = S._evlog || [];
      S._evlog.push({ t: Date.now() % 100000, topic: this.topic.replace('realtime:', ''), ev: msg.event, ref: msg.ref || '', jr: this.joinRef || '', keys: (msg.payload && (msg.payload.joins || msg.payload.leaves)) ? Object.keys(msg.payload.joins || {}).concat('/' + Object.keys(msg.payload.leaves || {})) : ((msg.event === 'presence_state') ? Object.keys(msg.payload || {}) : undefined) });
      if (S._evlog.length > 80) S._evlog.shift();
    } catch (eEv) {}
    if (msg.event === 'phx_reply' && msg.ref === this.joinRef) {
      var st = msg.payload && msg.payload.status;
      if (st === 'ok') {
        this.joined = true;
        var pend = this._pendingPush; this._pendingPush = [];
        for (var i = 0; i < pend.length; i++) this._pushRaw(pend[i][0], pend[i][1]);
        if (this.trackPayload) { this._trackNow(this.trackPayload); }
        this._emit('joined');
      } else {
        this._emit('error', msg.payload);
      }
      return;
    }
    if (msg.event === 'presence_state') { this._applyState(msg.payload || {}); return; }
    if (msg.event === 'presence_diff') { this._applyDiff(msg.payload || {}); return; }
    if (msg.event === 'broadcast') {
      var p = msg.payload || {};
      this._emit('b:' + (p.event || ''), p.payload || {});
      return;
    }
    if (msg.event === 'phx_error' || msg.event === 'phx_close') { this.joined = false; this._emit('closed'); }
  };
  Channel.prototype._applyState = function (state) {
    this.presence = {};
    for (var k in state) {
      if (!Object.prototype.hasOwnProperty.call(state, k)) continue;
      var metas = (state[k] && state[k].metas) || [];
      this.presence[k] = metas.slice();
    }
    this._emit('presence');
  };
  Channel.prototype._applyDiff = function (diff) {
    var k, i, metas, cur, cur2;
    if (diff.joins) for (k in diff.joins) {
      metas = (diff.joins[k] && diff.joins[k].metas) || [];
      cur = this.presence[k] || [];
      for (i = 0; i < metas.length; i++) {
        var exists = false;
        for (var j = 0; j < cur.length; j++) if (cur[j].phx_ref === metas[i].phx_ref) exists = true;
        if (!exists) cur.push(metas[i]);
      }
      this.presence[k] = cur;
    }
    if (diff.leaves) for (k in diff.leaves) {
      metas = (diff.leaves[k] && diff.leaves[k].metas) || [];
      cur2 = this.presence[k] || [];
      for (i = 0; i < metas.length; i++) {
        var ref = metas[i].phx_ref;
        cur2 = cur2.filter(function (m) { return m.phx_ref !== ref; });
      }
      if (cur2.length) this.presence[k] = cur2; else delete this.presence[k];
    }
    this._emit('presence');
  };
  Channel.prototype.list = function () {
    var out = [];
    for (var k in this.presence) {
      var metas = this.presence[k];
      if (!metas || !metas.length) continue;
      // Presence updates re-track with an increasing _seq (same key keeps old metas briefly) → pick the newest.
      var m = metas[0];
      for (var i = 1; i < metas.length; i++) {
        if ((metas[i]._seq || 0) >= (m._seq || 0)) m = metas[i];
      }
      if (m) out.push(m);
    }
    return out;
  };
  Channel.prototype._pushRaw = function (event, payload) {
    var ref = String(++RT.seq);
    RT.raw({ topic: this.topic, event: event, payload: payload, ref: ref, join_ref: this.joinRef || ref });
  };
  Channel.prototype.broadcast = function (event, payload) {
    var p = { type: 'broadcast', event: event, payload: payload || {} };
    if (this.joined) this._pushRaw('broadcast', p);
    else this._pendingPush.push(['broadcast', p]);
  };
  Channel.prototype._trackNow = function (payload) {
    var ref = String(++RT.seq);
    RT.raw({ topic: this.topic, event: 'presence', payload: { type: 'presence', event: 'track', payload: payload }, ref: ref, join_ref: this.joinRef });
  };
  Channel.prototype.untrack = function () {
    if (!this.joined) return;
    var ref = String(++RT.seq);
    RT.raw({ topic: this.topic, event: 'presence', payload: { type: 'presence', event: 'untrack', payload: {} }, ref: ref, join_ref: this.joinRef });
  };
  Channel.prototype.syncPresence = function (payload) {
    var str = JSON.stringify(payload);
    if (this._lastTrackStr === str) return;
    this._lastTrackStr = str;
    // Re-track directly (NO untrack): an untrack+track pair can race on the Realtime server.
    // A fresh _seq lets list() pick the newest meta for this presence key.
    S._trackSeq = (S._trackSeq || 0) + 1;
    var copy = JSON.parse(JSON.stringify(payload));
    copy._seq = S._trackSeq;
    this.trackPayload = copy;
    if (!this.joined) return;
    this._trackNow(copy);
  };
  Channel.prototype.leave = function () {
    this.wanted = false;
    delete RT.channels[this.topic];
    if (this.joined) {
      var ref = String(++RT.seq);
      RT.raw({ topic: this.topic, event: 'phx_leave', payload: {}, ref: ref, join_ref: this.joinRef });
    }
    this.joined = false;
    this.presence = {};
    this._lastTrackStr = '';
    this.trackPayload = null;
  };

  /* ============================================================
     STATE
     ============================================================ */
  var S = {
    ready: false,
    createMap: 'arena',
    createTeamSize: 1,
    joinCode: '',
    busy: false,
    notice: '',
    _trackSeq: 0,
    room: null,
    quick: { active: false, channel: null, startedAt: 0, timer: 0, practiceShown: false },
    queueList: [],
    matchCtx: null,
    posRecvCount: 0, lastPosRecvAt: 0,
    hitsSent: 0, hitsReceived: 0, lastHitSent: null, lastHitRecv: null,
    killsLog: [],
    votes: {}, mapPicked: null
  };

  /* v6.0 — role badges (👑 OWNER / 🛡️ sub) & map voting helpers */
  function myRole() {
    try {
      if (RA.Core && RA.Core.isOwner && RA.Core.isOwner()) return 'owner';
      if (RA.Supa && RA.Supa.isAdminSession && RA.Supa.isAdminSession()) return 'sub';
    } catch (e) {}
    return '';
  }
  /* v7.0 — compact avatar config broadcast via Presence metadata (hub + PvP rooms alike) */
  function myAvatar() {
    try { return (RA.Avatar3D && RA.Avatar3D.myCompact) ? RA.Avatar3D.myCompact() : null; } catch (e) { return null; }
  }
  function eligibleFor(teamSize) {
    if (RA.eligibleMaps) return RA.eligibleMaps(teamSize);
    return (RA.MAP_ORDER || []).slice();
  }
  function voteTally(cfg) {
    var elig = eligibleFor(cfg.teamSize);
    var counts = {}, total = 0;
    Object.keys(S.votes || {}).forEach(function (cid) {
      var mid = S.votes[cid];
      if (elig.indexOf(mid) < 0) return;
      counts[mid] = (counts[mid] || 0) + 1; total++;
    });
    var pct = {};
    elig.forEach(function (id) { pct[id] = total ? Math.round((counts[id] || 0) / total * 100) : 0; });
    return { elig: elig, counts: counts, pct: pct, total: total };
  }
  // weighted random pick matching the exact vote % shares; 0 votes → uniform among eligible maps
  function resolveMapVote(cfg) {
    var t = voteTally(cfg);
    var elig = t.elig;
    if (!elig.length) return { mapId: 'arena', odds: {} };
    var pickId = null;
    if (t.total > 0) {
      var r = Math.random(), acc = 0;
      for (var i = 0; i < elig.length; i++) {
        var id = elig[i], w = (t.counts[id] || 0) / t.total;
        if (w <= 0) continue;
        acc += w;
        if (r <= acc) { pickId = id; break; }
      }
      if (!pickId) pickId = elig.filter(function (id) { return (t.counts[id] || 0) > 0; }).pop();
    } else {
      pickId = elig[Math.floor(Math.random() * elig.length)];
    }
    return { mapId: pickId, odds: t.pct, counts: t.counts, total: t.total };
  }
  function onMapVoteMsg(m) {
    var r = S.room; if (!r || !m || !m.cid || !m.mapId) return;
    var cfg = roomCfg();
    if (eligibleFor(cfg.teamSize).indexOf(m.mapId) < 0) return;
    S.votes[m.cid] = m.mapId;
    renderIfVisible();
  }
  function onMapPickedMsg(m) {
    var r = S.room; if (!r || !m || !m.mapId) return;
    var cfg = roomCfg();
    if (eligibleFor(cfg.teamSize).indexOf(m.mapId) < 0) return;
    S.mapPicked = { mapId: m.mapId, odds: m.odds || {}, pct: m.pct || 0 };
    if (r.cfg) r.cfg.mapId = m.mapId;
    renderIfVisible();
  }

  function byJoin(a, b) { return (a.joinedAt || 0) - (b.joinedAt || 0) || (String(a.id) < String(b.id) ? -1 : 1); }

  /* ============================================================
     ROOM ROSTER (Presence)
     ============================================================ */
  function roomRoster() {
    if (!S.room || !S.room.channel) return [];
    var raw = S.room.channel.list().filter(function (m) { return m && m.kind === 'r' && m.id; });
    var seen = {}, out = [];
    raw.forEach(function (m) { if (seen[m.id]) return; seen[m.id] = 1; out.push(m); });
    out.sort(byJoin);
    return out;
  }
  function findHost(roster) {
    var c = roster.filter(function (m) { return m.creator; });
    if (c.length) return c[0].id;
    var s = roster.slice().sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : 1; });
    return s.length ? s[0].id : myCid();
  }
  function normalizeCfg(cfg) {
    cfg = cfg || {};
    return {
      mapId: (cfg.mapId && RA.MAPS && RA.MAPS[cfg.mapId]) ? cfg.mapId : 'arena',
      teamSize: clamp(parseInt(cfg.teamSize, 10) || 1, 1, 3),
      quick: !!cfg.quick,
      duel: !!cfg.duel
    };
  }
  function roomCfg() {
    if (!S.room) return normalizeCfg({});
    var roster = roomRoster();
    var host = findHost(roster);
    var hm = null;
    roster.forEach(function (m) { if (m.id === host) hm = m; });
    var cfg = (hm && hm.cfg) || S.room.cfg || { mapId: 'arena', teamSize: 1, quick: false };
    return normalizeCfg(cfg);
  }
  function roomPayload() {
    var r = S.room;
    var hostCid = findHost(roomRoster());
    return {
      kind: 'r', id: myCid(), pid: myPid(), name: myName(),
      team: r.myTeam, creator: !!r.isCreator, cfg: hostCid === myCid() ? r.cfg : null,
      joinedAt: r.joinedAt, badge: myRole(), av: myAvatar(),
      rk: (RA.Core && RA.Core.myRankId) ? RA.Core.myRankId() : 'bronze'
    };
  }
  function teamHumans(roster) {
    var t = [[], []];
    roster.forEach(function (m) { if (m.team === 0 || m.team === 1) t[m.team].push(m); });
    t[0].sort(byJoin); t[1].sort(byJoin);
    return t;
  }

  function renderIfVisible() {
    try {
      G = G || RA.G;
      if (!G || G.tab !== 'online' || G.screen !== 'lobby') return;
      if (RA.Online && RA.Online.rerenderBody) RA.Online.rerenderBody();
    } catch (e) {}
  }

  /* ============================================================
     ROOM LIFECYCLE
     ============================================================ */
  function openRoomChannel(code, isCreator, cfg, initialTeam) {
    code = String(code || '').toUpperCase();
    var ch = new Channel('pvp:room:' + code, { presenceKey: myCid() });
    var r = S.room = {
      code: code, channel: ch, isCreator: !!isCreator, cfg: normalizeCfg(cfg),
      myTeam: (initialTeam === 1) ? 1 : 0, joinedAt: Date.now(), hostCid: myCid(),
      matchStarted: false, autoTimer: 0, joinTimer: 0, teamAuto: !!isCreator,
      roster: [], cfgFromHost: null
    };
    ch.on('joined', function () { ch.syncPresence(roomPayload()); });
    ch.on('presence', onRoomPresence);
    ch.on('b:match_start', function (m) { onMatchStartMsg(m); });
    ch.on('b:pos', onPosMsg);
    ch.on('b:bots', onBotsMsg);
    ch.on('b:fire', onFireMsg);
    ch.on('b:hit', onHitMsg);
    ch.on('b:death', onDeathMsg);
    ch.on('b:round_end', onRoundEndMsg);
    ch.on('b:match_end', onMatchEndMsg);
    ch.on('b:pvp_leave', onPvpLeaveMsg);
    ch.on('b:map_vote', onMapVoteMsg);
    ch.on('b:map_picked', onMapPickedMsg);
    ch.on('b:emote', onEmoteMsg);
    ch.on('b:room_cfg', function (m) {
      if (!S.room || S.room.isCreator) return;
      if (m && m.cfg) { S.room.cfg = normalizeCfg(m.cfg); renderIfVisible(); }
    });
    S.votes = {}; S.mapPicked = null;
    try { if (RA.Chat && RA.Chat.roomChanged) RA.Chat.roomChanged(code); } catch (eCh) {}
    ch.subscribe();
    if (!isCreator) {
      r.joinTimer = setTimeout(function () {
        if (!S.room || S.room !== r) return;
        if (roomRoster().length <= 1) {
          toast('방을 찾을 수 없습니다 · 코드를 확인해 주세요');
          sfx('deny');
          leaveRoom(true);
          S.notice = '방을 찾을 수 없습니다 · 코드를 확인해 주세요';
          renderIfVisible();
        }
      }, 4500);
    }
    return r;
  }

  function onRoomPresence() {
    var r = S.room;
    if (!r) return;
    var roster = roomRoster();
    var cfg = roomCfg();
    var hostCid = findHost(roster);
    r.roster = roster;
    r.hostCid = hostCid;
    if (!r.isCreator && roster.length > 1) r.cfg = cfg;
    if (r.isCreator) r.cfg = cfg;
    var me = null;
    roster.forEach(function (m) { if (m.id === myCid()) me = m; });
    if (roster.length > 1 && r.joinTimer) { clearTimeout(r.joinTimer); r.joinTimer = 0; }

    // overflow (room already full) → leave politely
    if (!r.isCreator && roster.length > cfg.teamSize * 2) {
      toast('방이 꽉 찼습니다');
      sfx('deny');
      leaveRoom(true);
      S.notice = '방이 꽉 찼습니다';
      renderIfVisible();
      return;
    }
    // first-time balanced team assignment for guests — wait until someone else is in the room
    // (avoids a transient flip before the host's presence arrives).
    if (!r.teamAuto) {
      var othersNow = roster.filter(function (m) { return m.id !== myCid(); });
      if (othersNow.length > 0) {
        var t = teamHumans(roster);
        var c0 = t[0].filter(function (m) { return m.id !== myCid(); }).length;
        var c1 = t[1].filter(function (m) { return m.id !== myCid(); }).length;
        var open0 = cfg.teamSize - c0, open1 = cfg.teamSize - c1;
        var pick = (open0 >= open1) ? 0 : 1;
        if (open0 <= 0 && open1 <= 0) pick = r.myTeam;
        r.myTeam = pick;
        r.teamAuto = true;
      }
    }
    // balance: later joiners relocate when (a) their team is over capacity or
    // (b) the other team is still empty and they are not the earliest on their team.
    var tf = teamHumans(roster);
    var myPos = -1;
    (tf[r.myTeam] || []).forEach(function (m, i) { if (m.id === myCid()) myPos = i; });
    if (!r.isCreator) {
      var other = 1 - r.myTeam;
      var otherCount = roster.filter(function (m) { return m.id !== myCid() && m.team === other; }).length;
      var mineCount = roster.filter(function (m) { return m.id !== myCid() && m.team === r.myTeam; }).length;
      if (myPos >= cfg.teamSize && otherCount < cfg.teamSize) r.myTeam = other;
      else if (!r.manualTeam && otherCount === 0 && mineCount >= 1 && otherCount < cfg.teamSize && myPos >= 0 && !(me && me.creator)) r.myTeam = other;
    }
    // push my presence when my team / cfg is out of sync with what the server holds for me
    var want = roomPayload();
    var metaOk = me && me.team === want.team && (!!me.creator === !!want.creator) &&
      ((JSON.stringify(me.cfg || null)) === (JSON.stringify(want.cfg || null))) &&
      ((JSON.stringify(me.av || null)) === (JSON.stringify(want.av || null))) && (me.rk || '') === (want.rk || '');
    if (!metaOk) r.channel.syncPresence(want);

    // quick match: host auto-starts when both teams have at least one human
    if (cfg.quick && hostCid === myCid() && !r.matchStarted) {
      var th = teamHumans(roster);
      if (th[0].length >= 1 && th[1].length >= 1 && th[0].length <= 1 && th[1].length <= 1) {
        if (!r.autoTimer) {
          r.autoTimer = setTimeout(function () {
            r.autoTimer = 0;
            if (!S.room || S.room !== r || r.matchStarted) return;
            if (r.hostCid !== myCid()) return;
            hostStart(false);
          }, 900);
        }
      }
    }
    renderIfVisible();
  }

  function createRoom() {
    if (!isLoggedIn()) { openNickname(); return; }
    if (S.room || S.busy) return;
    S.notice = '';
    var code = randCode();
    var ts0 = S.createTeamSize || 1;
    var elig0 = eligibleFor(ts0);
    if (elig0.indexOf(S.createMap) < 0) S.createMap = elig0[0] || 'arena';
    var cfg = { mapId: S.createMap || 'arena', teamSize: ts0, quick: false };
    openRoomChannel(code, true, cfg, 0);
    sfx('buy');
    toast('방이 만들어졌습니다! 코드 ' + code);
    renderIfVisible();
  }

  function joinRoomByCodeFromInput() {
    if (!isLoggedIn()) { openNickname(); return; }
    if (S.room) return;
    var input = $('pvpJoinCode');
    var code = String((input && input.value) || S.joinCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) { toast('방 코드는 6자리입니다'); sfx('deny'); return; }
    S.notice = '';
    openRoomChannel(code, false, { mapId: 'arena', teamSize: 1, quick: false }, 1);
    S.room.teamAuto = false;
    sfx('buy');
    renderIfVisible();
  }

  function switchTeam() {
    var r = S.room;
    if (!r || r.matchStarted) return;
    var cfg = roomCfg();
    if (cfg.quick) return;
    var newTeam = r.myTeam === 0 ? 1 : 0;
    var roster = roomRoster();
    var used = roster.filter(function (m) { return m.team === newTeam && m.id !== myCid(); }).length;
    if (used >= cfg.teamSize) { toast('그 팀 자리가 꽉 찼습니다'); sfx('deny'); return; }
    r.myTeam = newTeam;
    r.manualTeam = true; // keep the player's explicit choice (auto-balance stops overriding it)
    r.channel.syncPresence(roomPayload());
    sfx('ui');
    toast(newTeam === 0 ? '🔵 BLUE 팀으로 이동!' : '🔴 RED 팀으로 이동!');
    renderIfVisible();
  }

  function userLeaveRoom() {
    var r = S.room;
    if (!r) return;
    if (S.matchCtx) { toast('경기 중에는 일시정지 → 기권으로 나갈 수 있습니다'); return; }
    leaveRoom(false);
  }

  function leaveRoom(silent) {
    var r = S.room;
    if (r) {
      if (r.autoTimer) { clearTimeout(r.autoTimer); r.autoTimer = 0; }
      if (r.joinTimer) { clearTimeout(r.joinTimer); r.joinTimer = 0; }
      try { if (r.channel) { r.channel.broadcast('pvp_leave', { id: myCid(), waiting: true }); r.channel.leave(); } } catch (e) {}
    }
    S.room = null;
    S.matchCtx = null;
    S.votes = {}; S.mapPicked = null;
    try { if (RA.Chat && RA.Chat.roomChanged) RA.Chat.roomChanged(null); } catch (eCh2) {}
    G = G || RA.G;
    if (G) { G.pvp = null; G.online = null; }
    cleanupMatchUi();
    if (!silent) { sfx('ui'); toast('방에서 나왔습니다'); S.notice = ''; }
    renderIfVisible();
  }

  function cleanupMatchUi() {
    try { document.body.classList.remove('online-match'); } catch (e) {}
    var chip = $('onlineHudChip');
    if (chip) { chip.classList.add('hidden'); chip._k = ''; }
  }

  /* ============================================================
     QUICK MATCH (queue presence channel)
     ============================================================ */
  function queuePayload() { return { kind: 'q', id: myCid(), pid: myPid(), name: myName(), joinedAt: S.quick.startedAt }; }
  function prunePeers() {
    var now = Date.now(), p = S.quick.peers || {};
    for (var k in p) { if (now - (p[k].ts || 0) > 4500) delete p[k]; }
  }
  function queueRoster() {
    var ch = S.quick.channel;
    if (!ch) return [];
    prunePeers();
    var seen = {}, out = [];
    // 1) Presence entries (room-state style)
    ch.list().forEach(function (m) {
      if (!m || m.kind !== 'q' || !m.id || seen[m.id]) return;
      seen[m.id] = 1; out.push({ id: m.id, name: m.name || '플레이어' });
    });
    // 2) Lightweight 1s q_hello broadcasts (robust even when a presence snapshot misses someone)
    var p = S.quick.peers || {};
    for (var k in p) {
      if (seen[k]) continue;
      seen[k] = 1; out.push({ id: k, name: p[k].name || '플레이어' });
    }
    out.sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : (String(a.id) > String(b.id) ? 1 : 0); });
    return out;
  }
  function broadcastHello() {
    var ch = S.quick.channel;
    if (!ch) return;
    try { ch.broadcast('q_hello', { t: 'q_hello', id: myCid(), pid: myPid(), name: myName(), at: Date.now() }); } catch (e) {}
  }
  function onQueueHello(m) {
    if (!m || !m.id || m.id === myCid()) return;
    if (!S.quick.active || S.room || S.matchCtx) return;
    S.quick.peers = S.quick.peers || {};
    S.quick.peers[m.id] = { id: m.id, name: m.name || '플레이어', ts: Date.now() };
    onQueuePresence();
  }
  function startQueue() {
    if (!isLoggedIn()) { openNickname(); return; }
    if (S.quick.active || S.room) return;
    S.notice = '';
    S.quick.active = true;
    S.quick.startedAt = Date.now();
    S.quick.practiceShown = false;
    S.quick.peers = {};
    S.quick.pairAt = 0;
    var ch = new Channel('pvp:queue', { presenceKey: myCid() });
    S.quick.channel = ch;
    S.queueList = [];
    ch.on('joined', function () { ch.syncPresence(queuePayload()); broadcastHello(); });
    ch.on('presence', onQueuePresence);
    ch.on('b:match_found', onMatchFoundMsg);
    ch.on('b:q_hello', onQueueHello);
    ch.subscribe();
    S.quick.timer = setInterval(function () {
      if (!S.quick.active) return;
      var el = $('pvpQueueTimer');
      var elapsed = Math.max(0, Math.floor((Date.now() - S.quick.startedAt) / 1000));
      if (el) el.textContent = elapsed + '초';
      if (elapsed >= 15 && !S.quick.practiceShown) { S.quick.practiceShown = true; renderIfVisible(); }
      broadcastHello();
      onQueuePresence();
    }, 1000);
    sfx('ui');
    renderIfVisible();
  }
  function leaveQueue(silent) {
    if (S.quick.timer) { clearInterval(S.quick.timer); S.quick.timer = 0; }
    var ch = S.quick.channel;
    if (ch) { try { ch.untrack(); ch.leave(); } catch (e) {} }
    S.quick.channel = null;
    S.quick.active = false;
    S.queueList = [];
    if (!silent) renderIfVisible();
  }
  function enterQuickPair(code, isCreator) {
    if (S.room || S.matchCtx || S.busy) return;
    S.busy = true;
    if (S.quick.timer) { clearInterval(S.quick.timer); S.quick.timer = 0; }
    var qch = S.quick.channel;
    S.quick.channel = null;
    S.quick.active = false;
    S.queueList = [];
    if (qch) { try { qch.untrack(); qch.leave(); } catch (e) {} }
    sfx('go');
    setTimeout(function () {
      S.busy = false;
      if (S.room || S.matchCtx) return;
      if (isCreator) {
        var pool = ['arena', 'crossroads'];
        var mapId = pool[Math.floor(Math.random() * pool.length)];
        openRoomChannel(code, true, { mapId: mapId, teamSize: 1, quick: true }, 0);
      } else {
        openRoomChannel(code, false, { mapId: 'arena', teamSize: 1, quick: true }, 1);
      }
      renderIfVisible();
    }, 100);
  }
  function onQueuePresence() {
    if (!S.quick.active || S.room || S.matchCtx || S.busy) return;
    var roster = queueRoster();
    S.queueList = roster;
    var myId = myCid();
    var idx = -1;
    for (var i = 0; i < roster.length; i++) if (roster[i].id === myId) idx = i;
    if (idx < 0) { renderIfVisible(); return; }
    if (roster.length >= 2) {
      var a = roster[0], b = roster[1];
      if (myId === a.id || myId === b.id) {
        var code = pairCode(a.id, b.id);
        var isCreator = myId === a.id;
        if (isCreator) {
          // lowest player_id creates the room and broadcasts match_found to both
          if (S.quick.channel) { try { S.quick.channel.broadcast('match_found', { t: 'match_found', code: code, a: a.id, b: b.id, mapId: 'arena', teamSize: 1 }); } catch (e) {} }
          enterQuickPair(code, true);
          return;
        }
        // guest waits for the creator's match_found; if it never arrives (lost packet / creator dropped),
        // fall back to joining the deterministically-derived room code after 1.6s.
        if (!S.quick.pairAt) S.quick.pairAt = Date.now();
        if (Date.now() - S.quick.pairAt > 1600) { enterQuickPair(code, false); return; }
      }
    } else {
      S.quick.pairAt = 0;
    }
    renderIfVisible();
  }
  function onMatchFoundMsg(m) {
    if (!m || !m.code) return;
    if (!S.quick.active || S.room || S.matchCtx || S.busy) return;
    var myId = myCid();
    if (m.b !== myId && m.a !== myId) return;
    enterQuickPair(String(m.code).toUpperCase(), myId === m.a);
  }
  function startPractice() {
    leaveQueue(true);
    G = G || RA.G;
    if (!G) return;
    G.sel.mode = 'duel';
    G.sel.map = 'arena';
    G.sel.teamSize = 1;
    G.sel.diff = 'normal';
    if (RA.Core && RA.Core.startMatch) RA.Core.startMatch(); // opens the normal 4-slot loadout picker for an offline AI 1v1
  }

  /* ============================================================
     MATCH START (host authoritative roster)
     ============================================================ */
  function hostStart(fillAI) {
    var r = S.room;
    if (!r || r.hostCid !== myCid() || r.matchStarted || S.matchCtx) return;
    var cfg = r.cfg = roomCfg();
    if (!cfg.quick) {
      // v6.0 — weighted % map roulette: pick the next map from the live votes before the match starts
      var res = resolveMapVote(cfg);
      cfg.mapId = res.mapId;
      S.mapPicked = { mapId: res.mapId, odds: res.odds, pct: res.odds[res.mapId] || 0, counts: res.counts, total: res.total };
      try { r.channel.broadcast('map_picked', { t: 'map_picked', mapId: res.mapId, odds: res.odds, pct: res.odds[res.mapId] || 0 }); } catch (eMP) {}
      try { r.channel.syncPresence(roomPayload()); } catch (eMP2) {}
    }
    var cap = cfg.teamSize;
    var roster = roomRoster();
    var th = teamHumans(roster);
    if (th[0].length > cap || th[1].length > cap) { toast('팀 인원이 정원을 초과했습니다'); sfx('deny'); return; }
    if (!th[0].length || !th[1].length) { toast('양 팀에 각각 최소 1명의 플레이어가 필요합니다'); sfx('deny'); return; }
    var slots = [];
    var names = (RA.BOT_NAMES || ['NOVA', 'RAVEN', 'VEX', 'ZERO', 'SABLE', 'BLAZE']).slice();
    var weapons = ['ar', 'smg', 'shotgun', 'tac_ar', 'pump', 'sniper'];
    var bi = 0;
    for (var t = 0; t < 2; t++) {
      for (var i = 0; i < cap; i++) {
        var m = th[t][i];
        if (m) {
          slots.push({ key: 'h:' + m.id, cid: m.id, pid: m.pid || '', name: m.name || '플레이어', team: t, isAI: false, idx: i, badge: m.badge || '', av: m.av || null });
        } else if (fillAI) {
          var aiAv = (RA.Avatar3D && RA.Avatar3D.botAvatar) ? RA.Avatar3D.botAvatar(t * 17 + i * 7 + bi * 13 + 3) : null;
          slots.push({ key: 'ai:' + t + ':' + i, cid: null, pid: '', name: 'AI ' + names[bi % names.length], team: t, isAI: true, idx: i, botWeapon: weapons[bi % weapons.length], av: aiAv });
          bi++;
        }
      }
    }
    if (slots.length !== cap * 2) { toast('빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요'); sfx('deny'); return; }
    startMatchBroadcast(slots, cfg);
  }

  function startMatchBroadcast(slots, cfg) {
    var r = S.room;
    if (!r || r.matchStarted) return;
    r.matchStarted = true;
    if (r.autoTimer) { clearTimeout(r.autoTimer); r.autoTimer = 0; }
    var msg = {
      t: 'match_start', hostCid: myCid(), code: r.code, mapId: cfg.mapId, teamSize: cfg.teamSize,
      slots: slots, firstTo: 5, seed: Math.floor(Math.random() * 1e9), at: Date.now(), quick: !!cfg.quick
    };
    r.channel.broadcast('match_start', msg);
    beginPvpMatch(msg);
  }

  function onMatchStartMsg(msg) {
    var r = S.room;
    if (!r || !msg || r.matchStarted || msg.code !== r.code) return;
    if (msg.hostCid && msg.hostCid !== r.hostCid) return;
    r.matchStarted = true;
    if (r.autoTimer) { clearTimeout(r.autoTimer); r.autoTimer = 0; }
    beginPvpMatch(msg);
  }

  function beginPvpMatch(msg) {
    var r = S.room;
    if (!r) return;
    S.votes = {}; // next intermission starts with fresh votes
    var myKey = 'h:' + myCid();
    var mySlot = null;
    (msg.slots || []).forEach(function (s) { if (s.key === myKey) mySlot = s; });
    if (!mySlot) { toast('이 경기의 참가자가 아닙니다'); r.matchStarted = false; return; }
    var ctx = S.matchCtx = {
      id: r.code + ':' + (msg.seed || 0),
      code: r.code, mapId: msg.mapId || 'arena', teamSize: clamp(parseInt(msg.teamSize, 10) || 1, 1, 3),
      slots: msg.slots, seed: msg.seed || 0, firstTo: parseInt(msg.firstTo, 10) || 5, quick: !!msg.quick,
      mySlot: mySlot, myCid: myCid(), myTeam: mySlot.team,
      isHost: (r.hostCid === myCid()),
      startedAt: Date.now(), round: 1,
      roundEndSent: 0, lastB: 0, lastR: 0, over: false,
      myKills: 0, myDeaths: 0,
      lastPosSendAt: 0, lastBotsSendAt: 0, lastFireAt: 0,
      missSince: 0, aborting: false, ended: false,
      bySlot: {}, remoteCids: []
    };
    G = RA.G || G;
    if (!G) return;
    G.sel.map = ctx.mapId;
    G.sel.mode = ctx.teamSize > 1 ? 'team' : 'duel';
    G.sel.teamSize = ctx.teamSize;
    G.sel.topSize = 1;
    G.sel.diff = 'normal';
    if (RA.Online && RA.Online.setPendingMatch) RA.Online.setPendingMatch({ kind: 'pvp', code: ctx.code, targetKills: 0, timeLimitS: 0 });
    if (RA.Core && RA.Core.startMatch) RA.Core.startMatch({ skipPicker: true });
  }

  // Called from Core.startMatch right after buildEntities() for a pending 'pvp' match.
  PvP.onMatchBuilt = function (oc) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !G.ents || !G.ents[0]) return;
    G.match.firstTo = ctx.firstTo || 5;
    var map = G.map;
    var p = G.ents[0];
    p.isPlayer = true; p.team = 0; p.name = myName(); p.pvpTeam = ctx.myTeam; p.pvpSlotKey = ctx.mySlot.key;
    p.badge = myRole(); p.owner = (p.badge === 'owner');
    var sp0 = RA.Core.spawnPoint(map, ctx.myTeam, ctx.mySlot.idx);
    p.spawn = { x: sp0.x, z: sp0.z, yaw: sp0.yaw };
    p.pos.x = sp0.x; p.pos.z = sp0.z; p.pos.y = 0; p.yaw = sp0.yaw; p.pitch = 0;
    p.maxHp = 150; p.hp = 150; p.alive = true; p.onGround = true;
    var out = [p];
    ctx.bySlot = {};
    ctx.bySlot[ctx.mySlot.key] = p;
    ctx.remoteCids = [];
    ctx.slots.forEach(function (slot) {
      if (slot.key === ctx.mySlot.key) return;
      var localTeam = slot.team === ctx.myTeam ? 0 : 1;
      var sp = RA.Core.spawnPoint(map, slot.team, slot.idx);
      var e = {
        id: 0, isPlayer: false, team: localTeam, pvpTeam: slot.team, pvpSlotKey: slot.key,
        name: slot.name || (slot.isAI ? 'AI' : 'PLAYER'), botWeapon: slot.botWeapon || 'ar',
        badge: slot.badge || '', owner: (slot.badge === 'owner'), av: slot.av || null,
        pos: { x: sp.x, y: 0, z: sp.z }, vel: { x: 0, y: 0, z: 0 }, spawn: { x: sp.x, z: sp.z, yaw: sp.yaw },
        spawnYaw: sp.yaw, yaw: sp.yaw, pitch: 0, hp: 150, maxHp: 150, alive: true,
        kills: 0, deaths: 0, headshots: 0, damage: 0, onGround: true, ai: null, hitFlash: 0, revealT: 0, padCd: 0
      };
      if (slot.isAI) {
        e.isPvpBot = true;
        if (ctx.isHost) {
          e.pvpOwned = true; // host simulates every AI bot and broadcasts its state
        } else {
          e.isRemote = true; e.pvpMirror = true;
          e.pvpTarget = { x: sp.x, y: 0, z: sp.z, yaw: sp.yaw, pitch: 0 };
          e.ai = { walkPhase: 0, moving: 0, aimYaw: sp.yaw, aimPitch: 0 };
        }
      } else {
        e.isRemote = true; e.pvpCid = slot.cid;
        e.pvpTarget = { x: sp.x, y: 0, z: sp.z, yaw: sp.yaw, pitch: 0 };
        e.ai = { walkPhase: 0, moving: 0, aimYaw: sp.yaw, aimPitch: 0 };
        ctx.remoteCids.push(slot.cid);
      }
      ctx.bySlot[slot.key] = e;
      out.push(e);
    });
    G.ents = out;
    G.pvp = { authority: !!ctx.isHost, ctxId: ctx.id };
    ctx.round = G.match.round || 1;
    ctx.roundEndSent = 0;
    ctx.lastB = 0; ctx.lastR = 0;
  };

  PvP.onMatchStart = function (oc) {
    var ctx = S.matchCtx;
    if (!ctx) return;
    S.posRecvCount = 0; S.lastPosRecvAt = 0;
    S.hitsSent = 0; S.hitsReceived = 0; S.lastHitSent = null; S.lastHitRecv = null;
    S.killsLog = [];
    ctx.lastPosSendAt = 0; ctx.lastBotsSendAt = 0; ctx.lastFireAt = 0;
  };

  /* ============================================================
     REALTIME GAME MESSAGES
     ============================================================ */
  function findEntByCid(c) {
    if (!G || !G.ents) return null;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (e && e.isRemote && !e.isPvpBot && e.pvpCid === c) return e;
    }
    return null;
  }
  /* v8.0 — live emote sync inside PvP matches (avatar3d plays the R6 emote animation) */
  function onEmoteMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !m || !m.cid || m.cid === ctx.myCid) return;
    var e = findEntByCid(m.cid);
    if (!e) return;
    e.emoteId = String(m.id || '');
    e.emoteUntil = Date.now() + ((RA.Emotes && RA.Emotes.DUR) ? RA.Emotes.DUR * 1000 : 3000);
  }

  function onPosMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !m || !m.id || m.id === ctx.myCid) return;
    var e = findEntByCid(m.id);
    if (!e) return;
    S.posRecvCount++;
    S.lastPosRecvAt = Date.now();
    if (!e.pvpTarget) e.pvpTarget = { x: m.x, y: m.y || 0, z: m.z, yaw: m.yaw || 0, pitch: m.pitch || 0 };
    e.pvpTarget.x = Number(m.x) || 0; e.pvpTarget.y = Number(m.y) || 0; e.pvpTarget.z = Number(m.z) || 0;
    e.pvpTarget.yaw = Number(m.yaw) || 0; e.pvpTarget.pitch = Number(m.pitch) || 0;
    e.pvpMoving = m.mv ? 1 : 0;
    if (typeof m.w === 'string' && RA.WEAPONS && RA.WEAPONS[m.w]) e.weapon = m.w; // v6.0 — remote sees the new gun right away
    var hp = clamp(Number(m.hp == null ? 150 : m.hp) || 0, 0, 150);
    e.hp = hp;
    if (m.a === 0 && e.alive) { e.alive = false; e.hp = 0; }
    else if (m.a === 1 && !e.alive) { e.alive = true; e.hp = hp || 150; e.pos.x = e.pvpTarget.x; e.pos.y = e.pvpTarget.y; e.pos.z = e.pvpTarget.z; e.yaw = e.pvpTarget.yaw; }
  }
  function onBotsMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !m || !m.bots || ctx.isHost) return;
    for (var i = 0; i < m.bots.length; i++) {
      var b = m.bots[i];
      var e = ctx.bySlot && ctx.bySlot[b.k];
      if (!e || !e.isRemote) continue;
      if (!e.pvpTarget) e.pvpTarget = { x: b.x, y: b.y || 0, z: b.z, yaw: b.yaw || 0, pitch: 0 };
      e.pvpTarget.x = Number(b.x) || 0; e.pvpTarget.y = Number(b.y) || 0; e.pvpTarget.z = Number(b.z) || 0;
      e.pvpTarget.yaw = Number(b.yaw) || 0; e.pvpMoving = b.mv ? 1 : 0;
      var hp = clamp(Number(b.hp == null ? 150 : b.hp) || 0, 0, 150);
      e.hp = hp;
      if (b.a === 0 && e.alive) { e.alive = false; e.hp = 0; }
      else if (b.a === 1 && !e.alive) { e.alive = true; e.hp = hp || 150; e.pos.x = e.pvpTarget.x; e.pos.y = e.pvpTarget.y; e.pos.z = e.pvpTarget.z; }
    }
  }
  function onFireMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !G.map || !m || m.id === ctx.myCid) return;
    var w = (RA.WEAPONS && RA.WEAPONS[m.w]) || (RA.WEAPONS && RA.WEAPONS.ar);
    var ox = Number(m.x) || 0, oy = Number(m.y) || 1.3, oz = Number(m.z) || 0;
    var dx = Number(m.dx) || 0, dy = Number(m.dy) || 0, dz = Number(m.dz) || -1;
    var dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    dx /= dl; dy /= dl; dz /= dl;
    var range = Math.min(90, (w && w.range) || 60);
    var wh = RA.Core.raycastWorld(G.map, ox, oy, oz, dx, dy, dz, range);
    var t = wh ? wh.t : range;
    if (G.ents) {
      for (var i = 0; i < G.ents.length; i++) {
        var e = G.ents[i];
        if (!e.alive || e.isPlayer) continue;
        var rh = RA.Core.rayEnt(e, ox, oy, oz, dx, dy, dz);
        if (rh && rh.t < t) t = rh.t;
      }
    }
    var ex = ox + dx * t, ey = oy + dy * t, ez = oz + dz * t;
    var col = (w && w.fxColor) || '#ffe08a';
    try { if (RA.FPS && RA.FPS.addTracer) RA.FPS.addTracer(ox, oy, oz, ex, ey, ez, col, 0.09, (m.m === 'melee' ? 1.2 : 1.8)); } catch (e1) {}
    try { if (RA.FPS && RA.FPS.addFlash) RA.FPS.addFlash(ox, oy, oz, 0.34, col, 0.06); } catch (e2) {}
    try { if (RA.Sfx && RA.Sfx.play && w && w.sfx) RA.Sfx.play(w.sfx, 0.32); } catch (e3) {}
  }
  function onHitMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !m || !m.target) return;
    var tgt = ctx.bySlot && ctx.bySlot[m.target];
    if (!tgt) return;
    var isMe = (m.target === ctx.mySlot.key);
    if (!isMe && !tgt.pvpOwned) return; // only the owning client applies damage to a bot
    if (!tgt.alive) return;
    var dmg = clamp(Math.round(Number(m.dmg) || 0), 0, 500);
    if (dmg <= 0) return;
    S.hitsReceived++;
    S.lastHitRecv = { at: Date.now(), dmg: dmg, from: m.from || '', fromName: m.fromName || '', w: m.w || 'ar', target: m.target, head: !!m.head, hpBefore: Math.round(tgt.hp || 0) };
    var fromStr = String(m.from || '');
    var fromCid = fromStr.indexOf('bot:') === 0 ? null : (fromStr || null);
    var fromKey = fromStr.indexOf('bot:') === 0 ? fromStr.slice(4) : null;
    var attacker = {
      isPlayer: false, team: isMe ? 1 : (1 - tgt.team), name: m.fromName || 'PLAYER',
      pos: { x: Number(m.hx) || 0, y: 0, z: Number(m.hz) || 0 },
      kills: 0, deaths: 0, damage: 0, hp: 150, alive: true,
      pvpCid: fromCid, pvpSlotKey: fromKey, pvpBy: fromCid || ('bot:' + (fromKey || ''))
    };
    try {
      RA.Core.damageEnt(tgt, dmg, attacker, !!m.head, m.w || 'ar', m.hx, m.hy, m.hz);
    } catch (eH) {}
    S.lastHitRecv.hpAfter = Math.round(tgt.hp || 0);
  }
  function onDeathMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !m || !m.victim) return;
    if (m.victim !== ctx.mySlot.key) {
      var e = ctx.bySlot && ctx.bySlot[m.victim];
      if (e && !e.isPlayer) {
        if (e.alive) { e.alive = false; e.hp = 0; e.deaths = (e.deaths || 0) + 1; }
      }
    }
    if (m.by === ctx.myCid && m.victim !== ctx.mySlot.key) {
      ctx.myKills++;
      if (G.pstats) { G.pstats.kills = (G.pstats.kills || 0) + 1; if (m.head) G.pstats.headshots = (G.pstats.headshots || 0) + 1; }
      try { RA.Sfx.play('killChime', 0.9, (RA.FPS && RA.FPS.fxOf) ? RA.FPS.fxOf(m.w || 'ar').tint : ''); } catch (e1) {}
      try { if (RA.Core && RA.Core.killVignette) RA.Core.killVignette(m.w || 'ar', !!m.head); } catch (eKv) {}
      /* v27.0 — skin-coloured 3D kill burst at the victim's synced position */
      try {
        var vE = ctx.bySlot && ctx.bySlot[m.victim];
        if (vE && vE.pos && RA.FPS && RA.FPS.killBurst) RA.FPS.killBurst(vE.pos.x, (vE.pos.y || 0) + 1.1, vE.pos.z, m.w || 'ar', !!m.head);
      } catch (eKb2) {}
      try { if (RA.Core && RA.Core.showCallout) RA.Core.showCallout('처치!', (m.name || 'ENEMY') + ' 격파', 1.5, 's2'); } catch (e2) {}
    }
    S.killsLog.push({ at: Date.now(), victim: m.victim, by: m.by, name: m.name || '', w: m.w || 'ar', head: !!m.head });
    if (S.killsLog.length > 40) S.killsLog.shift();
    // v8.0 — synced killfeed: every other client shows "killer [weapon] 🎯 victim"
    if (m.victim !== ctx.mySlot.key && RA.Core && RA.Core.showKillfeed) {
      try {
        var kName = (m.by === ctx.myCid) ? myName() : String(m.name || 'PLAYER');
        var vName = 'PLAYER', kIsAI = (String(m.by || '').indexOf('bot:') === 0);
        (ctx.slots || []).forEach(function (sl) {
          if (sl.key === m.victim) vName = sl.name || 'PLAYER';
          if (kIsAI && ('bot:' + sl.key) === m.by) kName = sl.name || 'AI';
          else if (!kIsAI && sl.cid === m.by && m.by !== ctx.myCid) kName = sl.name || 'PLAYER';
        });
        var isMeK = (m.by === ctx.myCid);
        RA.Core.showKillfeed(kName, isMeK ? 0 : 1, vName, (m.victim === ctx.mySlot.key) ? 0 : 1, m.w || 'ar', !!m.head, isMeK, false);
      } catch (eKf) {}
    }
  }
  function onRoundEndMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !G.match || !m || ctx.isHost || ctx.aborting) return;
    var r = Math.max(1, parseInt(m.r, 10) || 1);
    if (r < (G.match.round || 1)) return;
    var sB = parseInt(m.sB, 10) || 0, sR = parseInt(m.sR, 10) || 0;
    var myTeam = ctx.myTeam;
    var myScore = myTeam === 0 ? sB : sR;
    var theirScore = myTeam === 0 ? sR : sB;
    ctx.round = r; ctx.lastB = sB; ctx.lastR = sR; ctx.over = !!m.over;
    if (G.state === 'matchend' || G.state === 'roundend') return;
    G.match.round = r;
    G.match.score = [myScore, theirScore];
    G.match.over = !!m.over;
    G.state = 'roundend';
    G.stateTimer = 5.2; // v6.0 — 5.2s intermission (weapon swap between rounds)
    var iWon = (m.wTeam === myTeam);
    try {
      RA.Core.showBanner(iWon ? 'ROUND WIN' : 'ROUND LOST',
        (iWon ? '라운드 승리' : '라운드 패배') + ' · 🔵 ' + sB + ' : ' + sR + ' 🔴', iWon ? 'win' : 'lose', 2.3);
      RA.Sfx.play(iWon ? 'roundFanfare' : 'roundLose');
    } catch (e1) {}
    updateChip();
  }
  function onMatchEndMsg(m) {
    // round_end already carries the `over` flag; this is a redundant safety net for guests.
    var ctx = S.matchCtx;
    if (!ctx || !G || ctx.isHost || !G.match) return;
    if (G.state === 'playing' && G.match.over) {
      G.state = 'roundend'; G.stateTimer = 0.05;
    }
  }
  function onPvpLeaveMsg(m) {
    var ctx = S.matchCtx;
    if (!ctx || !m || m.id === ctx.myCid) return;
    var inMatch = false;
    ctx.slots.forEach(function (s) { if (!s.isAI && s.cid === m.id) inMatch = true; });
    if (inMatch) abortMatch('상대방이 나갔습니다');
  }

  /* ============================================================
     DAMAGE BRIDGE (called from Core.damageEnt via RA.PVP.interceptDamage)
     ============================================================ */
  PvP.interceptDamage = function (target, amount, attacker, isHead, weaponId, hx, hy, hz) {
    if (!G || !G.pvp || !target || !target.isRemote) return false;
    var ctx = S.matchCtx;
    if (!ctx || !S.room || !S.room.channel) return true;
    var dmg = clamp(Math.round(Number(amount) || 0), 0, 500);
    if (dmg <= 0) return true;
    if (attacker && attacker.isPlayer) {
      try {
        if (RA.Core && RA.Core.showHitmarker) RA.Core.showHitmarker(!!isHead, false, false, weaponId);
        if (RA.Sfx && RA.Sfx.play) RA.Sfx.play(isHead ? 'hsDing' : 'hitTick', 0.85, (RA.FPS && RA.FPS.fxOf) ? RA.FPS.fxOf(weaponId).tint : '');
        if (RA.FPS && RA.FPS.addNumber) RA.FPS.addNumber(hx, (Number(hy) || 0) + 0.25, hz, '-' + dmg, isHead ? '#FFD34D' : '#ffffff', isHead);
        if (G.pstats) G.pstats.damage = (G.pstats.damage || 0) + dmg;
      } catch (e1) {}
    }
    var isBotAtt = !(attacker && attacker.isPlayer);
    var from = isBotAtt ? ('bot:' + ((attacker && attacker.pvpSlotKey) || '?')) : ctx.myCid;
    var fromName = (attacker && attacker.name) || (attacker && attacker.isPlayer ? myName() : 'AI');
    S.hitsSent++;
    S.lastHitSent = { at: Date.now(), target: target.pvpSlotKey, dmg: dmg, w: weaponId || 'ar', head: !!isHead };
    try {
      S.room.channel.broadcast('hit', {
        t: 'hit', target: target.pvpSlotKey, dmg: dmg, from: from, fromName: fromName,
        w: weaponId || 'ar', head: !!isHead, hx: hx, hy: hy, hz: hz
      });
    } catch (e2) {}
    return true;
  };

  PvP.onEntKilled = function (target, credit, weaponId, isHead) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !S.room || !S.room.channel) return;
    var ch = S.room.channel;
    if (target && target.isPlayer) {
      if (G.pstats) ctx.myDeaths = G.pstats.deaths || 0;
      var by = (credit && credit.pvpBy) ? credit.pvpBy : (credit && credit.pvpCid ? credit.pvpCid : (credit && credit.isPlayer ? ctx.myCid : 'world'));
      try {
        ch.broadcast('death', { t: 'death', victim: ctx.mySlot.key, by: by, name: (credit && credit.name) || 'WORLD', w: weaponId || 'ar', head: !!isHead });
      } catch (e1) {}
    } else if (target && target.isPvpBot && target.pvpOwned) {
      var by2 = (credit && credit.pvpBy) ? credit.pvpBy : (credit && credit.pvpCid ? credit.pvpCid : null);
      if (by2) {
        try {
          ch.broadcast('death', { t: 'death', victim: target.pvpSlotKey, by: by2, name: (credit && credit.name) || 'AI', w: weaponId || 'ar', head: !!isHead });
        } catch (e2) {}
      }
    }
  };

  // Called from fps.js when the local player shoots (gun / beam / melee) for remote tracers + sfx.
  PvP.onLocalShot = function (p, w, mode, muzzle, dir) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !p || !p.isPlayer || !S.room || !S.room.channel) return;
    var now = Date.now();
    if (now - (ctx.lastFireAt || 0) < FIRE_THROTTLE_MS) return;
    ctx.lastFireAt = now;
    var mx = Array.isArray(muzzle) ? muzzle[0] : Number(p.pos.x);
    var my = Array.isArray(muzzle) ? muzzle[1] : ((p.pos.y || 0) + 1.3);
    var mz = Array.isArray(muzzle) ? muzzle[2] : Number(p.pos.z);
    try {
      S.room.channel.broadcast('fire', {
        t: 'fire', id: ctx.myCid, m: ctx.mySlot.key,
        x: r2(mx), y: r2(my), z: r2(mz),
        dx: r3(dir ? dir[0] : Math.sin(p.yaw)), dy: r3(dir ? dir[1] : 0), dz: r3(dir ? dir[2] : -Math.cos(p.yaw)),
        w: (w && w.id) || 'ar'
      });
    } catch (e) {}
  };

  /* ============================================================
     TICK (called from Core main loop while G.pvp is set)
     ============================================================ */
  function updateChip() {
    var chip = $('onlineHudChip');
    var ctx = S.matchCtx;
    if (!chip || !ctx || !G || !G.match) return;
    var s0 = G.match.score ? G.match.score[0] : 0, s1 = G.match.score ? G.match.score[1] : 0;
    var myTeam = ctx.myTeam;
    var sB = myTeam === 0 ? s0 : s1, sR = myTeam === 0 ? s1 : s0;
    var aliveB = 0, aliveR = 0;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (!e.alive) continue;
      if (e.pvpTeam === 0) aliveB++; else if (e.pvpTeam === 1) aliveR++;
    }
    var p = G.ents[0];
    var key = sB + '|' + sR + '|' + (G.match.round || 1) + '|' + aliveB + '|' + aliveR + '|' + ctx.myKills + '|' + (p && p.alive ? 1 : 0) + '|' + Math.round(p ? p.hp : 0);
    if (chip._k === key) return;
    chip._k = key;
    var mode = ctx.teamSize === 1 ? '1v1' : (ctx.teamSize + 'v' + ctx.teamSize);
    var anyOwner = false;
    (ctx.slots || []).forEach(function (sl) { if (sl.badge === 'owner') anyOwner = true; });
    if (anyOwner) key += '|ow';
    var ownTag = anyOwner ? '<span class="ohc-owner">👑 OWNER</span>' : '';
    chip.innerHTML = '<span class="ohc-tag">⚔️ PVP ' + mode + ' · R' + (G.match.round || 1) + '</span>' + ownTag +
      '<b class="ohc-main"><span class="pvp-hud-b">🔵 ' + sB + '</span> : <span class="pvp-hud-r">🔴 ' + sR + '</span></b>' +
      '<span class="ohc-me">🔵' + aliveB + ' · 🔴' + aliveR + ' · ' + ctx.myKills + '킬</span>';
  }

  PvP.tick = function (dt) {
    var ctx = S.matchCtx;
    if (!ctx || !G || G.screen !== 'game' || !G.ents) return;
    var r = S.room;
    var ch = r && r.channel;
    var now = Date.now();

    // 1) smooth interpolation of remote players / mirrored bots
    for (var i = 1; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (!e.isRemote) continue;
      var t = e.pvpTarget;
      if (t) {
        var dx = t.x - e.pos.x, dz = t.z - e.pos.z, dy = (t.y || 0) - e.pos.y;
        var k = 1 - Math.exp(-dt * 14);
        if (dx * dx + dz * dz > 64) { e.pos.x = t.x; e.pos.y = t.y || 0; e.pos.z = t.z; }
        else { e.pos.x += dx * k; e.pos.z += dz * k; e.pos.y += dy * k; }
        var dyaw = t.yaw - e.yaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        e.yaw += dyaw * Math.min(1, dt * 14);
        e.pitch += ((t.pitch || 0) - e.pitch) * Math.min(1, dt * 10);
        if (e.ai) {
          e.ai.moving = (e.pvpMoving ? 4.2 : 0);
          e.ai.walkPhase += dt * (2 + (e.pvpMoving ? 4.4 : 0));
        }
      }
      e.hitFlash = Math.max(0, (e.hitFlash || 0) - dt * 2.5);
      e.revealT = Math.max(0, (e.revealT || 0) - dt);
    }
    if (!ch) return;
    var p = G.ents[0];

    // 2) own position @15Hz
    if (p && now - (ctx.lastPosSendAt || 0) >= POS_MS) {
      ctx.lastPosSendAt = now;
      var mv = (Math.abs(p.vel.x) + Math.abs(p.vel.z)) > 0.6 ? 1 : 0;
      ch.broadcast('pos', {
        t: 'pos', id: ctx.myCid, x: r2(p.pos.x), y: r2(p.pos.y || 0), z: r2(p.pos.z), yaw: r3(p.yaw), pitch: r3(p.pitch),
        hp: Math.max(0, Math.round(p.hp)), a: p.alive ? 1 : 0, mv: mv, w: p.weapon || 'ar'
      });
    }

    // 3) host: AI bot mirrors @12.5Hz
    if (ctx.isHost && now - (ctx.lastBotsSendAt || 0) >= BOTS_MS) {
      ctx.lastBotsSendAt = now;
      var bs = [];
      for (var j = 1; j < G.ents.length; j++) {
        var b = G.ents[j];
        if (!b.isPvpBot || !b.pvpOwned) continue;
        bs.push({
          k: b.pvpSlotKey, x: r2(b.pos.x), y: r2(b.pos.y || 0), z: r2(b.pos.z), yaw: r3(b.yaw),
          hp: Math.max(0, Math.round(b.hp)), a: b.alive ? 1 : 0, mv: (b.ai && b.ai.moving > 1) ? 1 : 0
        });
      }
      if (bs.length) ch.broadcast('bots', { t: 'bots', bots: bs });
    }

    // 4) host authority: detect round end / match end transitions
    if (ctx.isHost && G.match) {
      if (G.state === 'roundend' && ctx.roundEndSent !== G.match.round) {
        ctx.roundEndSent = G.match.round;
        var hostTeam = ctx.myTeam;
        var s0 = G.match.score[0] || 0, s1 = G.match.score[1] || 0;
        var sB = hostTeam === 0 ? s0 : s1, sR = hostTeam === 0 ? s1 : s0;
        var wTeam = sB > ctx.lastB ? 0 : 1;
        ctx.lastB = sB; ctx.lastR = sR;
        ctx.over = !!G.match.over;
        ch.broadcast('round_end', { t: 'round_end', r: G.match.round, wTeam: wTeam, sB: sB, sR: sR, over: ctx.over });
        updateChip();
      }
      if ((G.state === 'playing' || G.state === 'countdown') && G.match.round !== ctx.round) {
        ctx.round = G.match.round; ctx.roundEndSent = 0;
      }
      if (G.state === 'matchend' && !ctx.ended) {
        ctx.ended = true;
        ch.broadcast('match_end', { t: 'match_end', sB: ctx.lastB, sR: ctx.lastR });
      }
    }

    // 5) disconnect watchdog: any human slot missing from presence for >5s → abort safely
    var roster = roomRoster();
    var present = {};
    roster.forEach(function (m) { present[m.id] = 1; });
    var missing = false;
    for (var q = 0; q < ctx.slots.length; q++) {
      var sl = ctx.slots[q];
      if (!sl.isAI && sl.cid !== ctx.myCid && !present[sl.cid]) { missing = true; break; }
    }
    if (missing) {
      if (!ctx.missSince) ctx.missSince = now;
      if (now - ctx.missSince > MISS_LIMIT_MS && !ctx.aborting) abortMatch('상대방이 나갔습니다');
    } else ctx.missSince = 0;

    updateChip();
  };

  function abortMatch(msg) {
    var ctx = S.matchCtx;
    if (ctx) {
      ctx.aborting = true;
      if (S.room && S.room.channel) { try { S.room.channel.broadcast('pvp_leave', { id: ctx.myCid, reason: 'abort' }); } catch (e) {} }
    }
    toast(msg || '상대방이 나갔습니다');
    S.notice = msg || '상대방이 나갔습니다';
    var g = RA.G || G;
    if (g) { g.pvp = null; g.online = null; }
    S.matchCtx = null;
    var wasQuick = !!(ctx && ctx.quick);
    if (wasQuick && S.room) leaveRoom(true);
    else if (S.room) { S.room.matchStarted = false; }
    cleanupMatchUi();
    try { if (RA.FPS && RA.FPS.clearInput) RA.FPS.clearInput(); } catch (e) {}
    try { if (RA.Core && RA.Core.toLobby) RA.Core.toLobby('online'); } catch (e) {}
    renderIfVisible();
  }

  PvP.forfeitMatch = function () {
    var ctx = S.matchCtx;
    if (ctx && S.room && S.room.channel) {
      try { S.room.channel.broadcast('pvp_leave', { id: ctx.myCid, reason: 'forfeit' }); } catch (e) {}
    }
    var g = RA.G || G;
    if (g) { g.pvp = null; g.online = null; }
    S.matchCtx = null;
    var wasQuick = !!(ctx && ctx.quick);
    if (S.room) { leaveRoom(true); }
    cleanupMatchUi();
    try { if (RA.FPS && RA.FPS.clearInput) RA.FPS.clearInput(); } catch (e1) {}
    if (RA.Online && RA.Online.setTab) RA.Online.setTab(wasQuick ? 'quick' : 'rooms');
    try { if (RA.Core && RA.Core.toLobby) RA.Core.toLobby('online'); } catch (e2) {}
    renderIfVisible();
  };

  /* Called from Core.finishMatch when a PvP match reaches first-to-5. */
  PvP.onMatchFinished = function () {
    var ctx = S.matchCtx;
    if (!ctx) { if (G) G.pvp = null; return; }
    if (ctx.isHost && S.room && S.room.channel) {
      try { S.room.channel.broadcast('match_end', { t: 'match_end', sB: ctx.lastB, sR: ctx.lastR }); } catch (e) {}
    }
    if (G) { G.pvp = null; G.online = null; }
    S.matchCtx = null;
    cleanupMatchUi();
    var r = S.room;
    if (r) {
      if (ctx.quick) {
        leaveRoom(true);
        if (RA.Online && RA.Online.setTab) RA.Online.setTab('quick');
      } else {
        r.matchStarted = false;
        r.channel.syncPresence(roomPayload());
      }
    }
  };

  /* ============================================================
     UI RENDERING
     ============================================================ */
  function guestHtml(tab) {
    var title = tab === 'quick' ? '⚡ 빠른 매칭' : '🎮 방 코드 대결';
    return '<div class="panel on-panel on-login-panel"><div class="sec-head"><span>' + esc(title) + '</span><em>LOGIN REQUIRED</em></div>' +
      '<p class="on-note">' + esc('실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!') + '</p>' +
      '<button type="button" class="on-btn primary" data-on-act="login">닉네임 설정</button></div>';
  }

  function mapOptions(sel) {
    var out = '';
    (RA.MAP_ORDER || []).forEach(function (id) {
      out += '<option value="' + id + '"' + (id === sel ? ' selected' : '') + '>' + esc(mapName(id)) + '</option>';
    });
    return out;
  }

  function roomsHomeHtml() {
    if (S.room) return roomWaitingHtml();
    var h = '';
    if (S.notice) {
      h += '<div class="pvp-notice" role="alert">⚠️ <span>' + esc(S.notice) + '</span></div>';
    }
    h += '<div class="panel on-panel pvp-home">';
    h += '<div class="sec-head"><span>🎮 방 코드 대결</span><em>REALTIME PVP · 1v1 · 2v2 · 3v3</em></div>';
    h += '<p class="on-note">' + esc('친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑') + '</p>';
    var tsSel = S.createTeamSize || 1;
    if (eligibleFor(tsSel).indexOf(S.createMap) < 0) S.createMap = eligibleFor(tsSel)[0] || 'arena';
    var mNow = RA.MAPS[S.createMap] || RA.MAPS.arena;
    h += '<div class="on-form-grid">';
    h += '<button type="button" class="pvp-map-pick" data-pvp-act="pickmap">' +
      '<span class="pmp-ic">🗺️</span><span class="pmp-tx"><small>맵 · ' + teamLabel(tsSel) + ' 전용 ' + eligibleFor(tsSel).length + '곳 중 선택</small>' +
      '<b>' + esc(mNow.name) + '</b><em>' + esc((mNow.biome || '') + ' · ' + RA.mapSizeLabel(S.createMap)) + '</em></span><i>변경 ▸</i></button>';
    h += '</div>';
    h += '<div class="pvp-tsize" role="group" aria-label="팀 인원">';
    [[1, '1v1', '2명'], [2, '2v2', '4명'], [3, '3v3', '6명']].forEach(function (it) {
      var on = S.createTeamSize === it[0];
      h += '<button type="button" class="pvp-tsize-btn' + (on ? ' on' : '') + '" data-pvp-act="tsize" data-size="' + it[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '"><b>' + it[1] + '</b><small>' + it[2] + '</small></button>';
    });
    h += '</div>';
    h += '<p class="on-note">' + esc('방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.') + '</p>';
    h += '<button type="button" class="on-btn primary" data-pvp-act="create">🎮 방 만들기</button>';
    h += '</div>';
    h += '<div class="panel on-panel pvp-home">';
    h += '<div class="sec-head"><span>🔑 코드로 입장</span><em>JOIN BY CODE</em></div>';
    h += '<div class="on-join-row">';
    h += '<input id="pvpJoinCode" class="on-input" type="text" maxlength="6" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="6자리 방 코드" value="' + esc(S.joinCode) + '">';
    h += '<button type="button" class="on-btn" data-pvp-act="join">입장</button>';
    h += '</div>';
    h += '<p class="on-note">' + esc('방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.') + '</p>';
    h += '</div>';
    return h;
  }

  function roomWaitingHtml() {
    var r = S.room;
    var cfg = r.cfg || roomCfg();
    var roster = roomRoster();
    var hostCid = findHost(roster);
    var cap = cfg.teamSize;
    var th = teamHumans(roster);
    var allFull = th[0].length === cap && th[1].length === cap;
    var isHost = hostCid === myCid();
    var h = '';
    h += '<div class="panel on-panel on-room pvp-room" id="pvpRoom">';
    h += '<div class="on-room-top"><div><span class="on-room-lbl">ROOM CODE</span><b class="on-room-code" id="onRoomCodeTxt" data-code="' + esc(r.code) + '">' + esc(r.code) + '</b></div>' +
      '<button type="button" class="on-copy" data-pvp-act="copycode">📋 코드 복사</button></div>';
    h += '<div class="on-room-meta"><span>' + esc(mapName(cfg.mapId)) + '</span> · <b>' + esc(teamLabel(cfg.teamSize) + ' 실시간 PvP') + '</b> · <span>' + esc('5선승') + '</span> · ' + roster.length + '/' + (cap * 2) + ' <span>' + esc('명') + '</span></div>';
    h += '<div class="pvp-teams">';
    [0, 1].forEach(function (t) {
      h += '<div class="pvp-team ' + (t === 0 ? 'blue' : 'red') + '">';
      h += '<div class="pvp-team-head"><span class="pvp-dot"></span><b>' + (t === 0 ? '🔵 BLUE' : '🔴 RED') + '</b><em>' + th[t].length + '/' + cap + '</em></div>';
      for (var i = 0; i < cap; i++) {
        var m = th[t][i];
        if (m) {
          var mine = m.id === myCid();
          h += '<div class="pvp-slot filled' + (mine ? ' is-me' : '') + (m.id === hostCid ? ' is-host' : '') + '"' +
            (mine ? ' data-pvp-act="switch" role="button" tabindex="0" title="팀 바꾸기"' : '') + '>' +
            '<span class="pvp-slot-av">' + esc(String(m.name || '?').slice(0, 1)) + '</span>' +
            '<b>' + esc(m.name || '플레이어') + '</b>' +
            ((RA.Core && RA.Core.rankBadge) ? RA.Core.rankBadge(m.rk || 'bronze', { name: false, size: 'sm' }) : '') +
            (m.id === hostCid ? '<i class="pvp-tag host">👑</i>' : '') +
            (m.badge === 'owner' ? '<i class="pvp-tag owner">👑 OWNER</i>' : (m.badge === 'sub' ? '<i class="pvp-tag sub">🛡️</i>' : '')) +
            (mine ? '<i class="pvp-tag me">나</i>' : '') +
            '</div>';
        } else {
          h += '<div class="pvp-slot empty"><span class="pvp-slot-av">＋</span><b>빈 자리</b></div>';
        }
      }
      h += '</div>';
    });
    h += '</div>';
    if (cfg.quick) {
      h += '<div class="pvp-quick-note"><span class="live-dot"></span>' + esc(cfg.duel ? '⚔️ 1v1 대결 성사! 곧 경기가 자동으로 시작됩니다...' : '빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...') + '</div>';
    } else {
      // v6.0 — 🗳️ MAP VOTE: every map eligible for this room's party size + live vote % bars
      var vt = voteTally(cfg);
      var myVote = S.votes[myCid()] || null;
      h += '<div class="pvp-vote" id="pvpVote">';
      h += '<div class="pv-head"><b>🗳️ 맵 투표</b><span>' + esc('다음 판 맵을 고르세요') + ' · ' + esc(teamLabel(cap)) + ' · ' + vt.elig.length + '개 맵</span></div>';
      h += '<div class="pv-grid">';
      vt.elig.forEach(function (id) {
        var mp = RA.MAPS[id] || {}; var n = vt.counts[id] || 0; var pc = vt.pct[id] || 0;
        var mine = myVote === id, cur = cfg.mapId === id;
        h += '<button type="button" class="pv-map' + (mine ? ' mine' : '') + (cur ? ' current' : '') + '" data-pvp-act="vote" data-map="' + id + '" aria-pressed="' + (mine ? 'true' : 'false') + '">' +
          '<span class="pv-fill" style="width:' + pc + '%"></span>' +
          '<span class="pv-body"><b>' + esc(mp.name || id) + '</b><em>' + esc((mp.biome || '') + ' · ' + RA.mapSizeLabel(id)) + '</em></span>' +
          '<span class="pv-count"><b>' + pc + '%</b><small>' + n + '표</small></span></button>';
      });
      h += '</div>';
      if (S.mapPicked && S.mapPicked.mapId) {
        var pm = RA.MAPS[S.mapPicked.mapId] || {};
        h += '<div class="pv-note picked">🎲 ' + esc('당첨') + ': <b>' + esc(pm.name || S.mapPicked.mapId) + '</b> · ' + (S.mapPicked.pct || 0) + '% ' + esc('확률로 뽑힘!') + '</div>';
      } else if (myVote) {
        h += '<div class="pv-note done">✅ ' + esc('투표 완료') + ': <b>' + esc((RA.MAPS[myVote] || {}).name || myVote) + '</b> · ' + esc('다른 맵을 누르면 변경') + '</div>';
      } else {
        h += '<div class="pv-note">' + esc('맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!') + '</div>';
      }
      h += '</div>';
    }
    h += '<div class="on-room-actions">';
    if (isHost && !cfg.quick) {
      h += '<button type="button" class="on-btn primary" data-pvp-act="start"' + (allFull ? '' : ' disabled') + '>▶ 경기 시작</button>';
      if (!allFull) h += '<button type="button" class="on-btn" data-pvp-act="fillstart">🤖 빈 자리 AI 채워서 시작</button>';
    } else if (!isHost) {
      h += '<div class="on-wait-note">' + esc('호스트가 경기를 시작하면 자동으로 입장됩니다') + ' <span>' + esc('같은 팀은 협동, 상대 팀은 적!') + '</span></div>';
    }
    h += '</div>';
    h += '<div class="on-room-actions sub">';
    if (!cfg.quick) h += '<button type="button" class="on-btn ghost" data-pvp-act="switch">🔄 팀 바꾸기</button>';
    h += '<button type="button" class="on-btn ghost small" data-pvp-act="leave">' + (cfg.quick && !cfg.duel ? '매칭 취소' : '나가기') + '</button>';
    h += '</div>';
    if (!cfg.quick) {
      h += '<p class="on-note">' + esc('내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.') + '</p>';
    }
    h += '</div>';
    return h;
  }

  function quickHtml() {
    if (S.room) return roomWaitingHtml();
    var q = S.quick;
    var h = '';
    if (S.notice) h += '<div class="pvp-notice" role="alert">⚠️ <span>' + esc(S.notice) + '</span></div>';
    if (!q.active) {
      h += '<div class="panel on-panel pvp-quick">';
      h += '<div class="sec-head"><span>⚡ 빠른 매칭</span><em>QUICK MATCH · 1v1</em></div>';
      h += '<p class="on-note">' + esc('지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.') + '</p>';
      h += '<button type="button" class="on-btn primary pvp-big" data-pvp-act="q-start">⚡ 빠른 매칭 시작</button>';
      h += '<div class="on-foot-note">' + esc('대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.') + '</div>';
      h += '</div>';
      return h;
    }
    var elapsed = Math.max(0, Math.floor((Date.now() - q.startedAt) / 1000));
    h += '<div class="panel on-panel pvp-quick">';
    h += '<div class="sec-head"><span>⚡ 빠른 매칭</span><em>SEARCHING...</em></div>';
    h += '<div class="pvp-search"><span class="live-dot"></span><b>상대를 찾는 중...</b><i class="pvp-search-t" id="pvpQueueTimer">' + elapsed + '초</i></div>';
    if (S.queueList.length > 1) {
      h += '<div class="pvp-queue-list">';
      S.queueList.forEach(function (m) {
        h += '<div class="pvp-q-chip' + (m.id === myCid() ? ' is-me' : '') + '">👤 ' + esc(m.name || '플레이어') + (m.id === myCid() ? ' <em>나</em>' : '') + '</div>';
      });
      h += '</div>';
    } else {
      h += '<p class="on-note">' + esc('아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.') + '</p>';
    }
    h += '<button type="button" class="on-btn" data-pvp-act="q-cancel">✕ 매칭 취소</button>';
    if (elapsed >= 15) {
      h += '<div class="pvp-practice"><p class="on-note">' + esc('기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?') + '</p><button type="button" class="on-btn ghost" data-pvp-act="q-practice">🤖 AI와 먼저 연습하기</button></div>';
    }
    h += '</div>';
    return h;
  }

  PvP.renderHtml = function (tab) {
    G = G || RA.G;
    if (!isLoggedIn()) return guestHtml(tab);
    if (tab === 'quick') return quickHtml();
    return roomsHomeHtml();
  };

  /* ============================================================
     EVENTS / INIT
     ============================================================ */
  PvP.onClick = function (el, ev) {
    var act = el.getAttribute('data-pvp-act');
    if (act === 'copycode') { copyText(S.room && S.room.code); return; }
    if (act === 'pickmap') {
      var tsP = S.createTeamSize || 1;
      if (RA.Core && RA.Core.openMapPicker) {
        RA.Core.openMapPicker({ teamSize: tsP, current: S.createMap, title: teamLabel(tsP) + ' 방 맵 선택', onPick: function (id) { S.createMap = id; sfx('ui'); renderIfVisible(); } });
      }
      return;
    }
    if (act === 'vote') {
      var r = S.room; if (!r || !r.channel || r.matchStarted) return;
      var cfgV = roomCfg(); var mid = el.getAttribute('data-map');
      if (!mid || eligibleFor(cfgV.teamSize).indexOf(mid) < 0) { toast('이 인원에게는 열리지 않은 맵입니다'); return; }
      S.votes[myCid()] = mid;
      if (S.mapPicked) S.mapPicked = null;
      r.channel.broadcast('map_vote', { t: 'map_vote', cid: myCid(), mapId: mid });
      sfx('ui'); toast('🗳️ ' + ((RA.MAPS[mid] || {}).name || mid) + ' 투표!');
      renderIfVisible();
      return;
    }
    if (act === 'tsize') { S.createTeamSize = clamp(parseInt(el.getAttribute('data-size'), 10) || 1, 1, 3); sfx('ui'); renderIfVisible(); return; }
    if (act === 'create') { createRoom(); return; }
    if (act === 'join') { joinRoomByCodeFromInput(); return; }
    if (act === 'switch') { switchTeam(); return; }
    if (act === 'start') { hostStart(false); return; }
    if (act === 'fillstart') { hostStart(true); return; }
    if (act === 'leave') { if (S.matchCtx) { toast('경기 중에는 일시정지 → 기권으로 나갈 수 있습니다'); return; } if (S.room && S.room.cfg && S.room.cfg.quick) { leaveRoom(false); if (RA.Online && RA.Online.setTab) RA.Online.setTab('quick'); renderIfVisible(); } else userLeaveRoom(); return; }
    if (act === 'q-start') { startQueue(); return; }
    if (act === 'q-cancel') { leaveQueue(); sfx('ui'); S.notice = ''; renderIfVisible(); return; }
    if (act === 'q-practice') { startPractice(); return; }
  };

  PvP.onShow = function () {
    G = G || RA.G;
    if (!G) return;
    if (G.screen === 'lobby' && S.matchCtx && (G.state === 'matchend' || G.state === 'lobby')) {
      // safety cleanup if the player somehow returned to the lobby without Core.finishMatch
      var ctx = S.matchCtx;
      S.matchCtx = null;
      G.pvp = null; G.online = null;
      cleanupMatchUi();
      if (S.room && ctx.quick) { leaveRoom(true); if (RA.Online && RA.Online.setTab) RA.Online.setTab('quick'); }
      else if (S.room) { S.room.matchStarted = false; S.room.channel.syncPresence(roomPayload()); }
      return;
    }
    if (S.room && S.room.channel && S.room.channel.joined) {
      S.room.channel.syncPresence(roomPayload());
    }
  };

  window.addEventListener('ra:emote', function (ev) {
    try {
      if (!S.matchCtx || !S.room || !S.room.channel) return;
      var id = ev && ev.detail && ev.detail.id; if (!id) return;
      S.room.channel.broadcast('emote', { t: 'emote', cid: myCid(), id: id, at: Date.now() });
    } catch (e) {}
  });
  PvP.init = function (game) {
    G = game || RA.G;
    S.ready = true;
    window.addEventListener('beforeunload', function () {
      try { if (S.room && S.room.channel) { S.room.channel.untrack(); S.room.channel.leave(); } } catch (e) {}
      try { if (S.quick.channel) { S.quick.channel.untrack(); S.quick.channel.leave(); } } catch (e2) {}
    });
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'pvpMap') S.createMap = e.target.value;
    });
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'pvpJoinCode') {
        var v = String(e.target.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        if (e.target.value !== v) e.target.value = v;
        S.joinCode = v;
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'pvpJoinCode') { e.preventDefault(); joinRoomByCodeFromInput(); }
    });
  };

  /* ============================================================
     DEBUG / TEST HOOKS (no secrets)
     ============================================================ */
  PvP._debugAim = function (slotKey) {
    var ctx = S.matchCtx;
    if (!ctx || !G || !G.ents || !G.ents[0]) return false;
    var p = G.ents[0];
    var tgt = ctx.bySlot && ctx.bySlot[slotKey];
    if (!tgt) {
      // fall back: first enemy entity
      for (var i = 1; i < G.ents.length; i++) if (G.ents[i].team !== p.team && G.ents[i].alive) { tgt = G.ents[i]; break; }
    }
    if (!tgt) return false;
    var ex = tgt.pos.x, ey = (tgt.pos.y || 0) + 1.25, ez = tgt.pos.z;
    var dx = ex - p.pos.x, dz = ez - p.pos.z, dy = ey - ((p.pos.y || 0) + 1.62);
    p.yaw = Math.atan2(dx, -dz);
    p.pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz) || 1);
    return { dx: dx, dz: dz, dist: Math.sqrt(dx * dx + dz * dz) };
  };
  PvP._debugForceHit = function (slotKey, dmg) {
    // test helper: send a direct hit message to the given slot (same wire format as a real shot)
    var ctx = S.matchCtx;
    if (!ctx || !S.room || !S.room.channel) return false;
    S.lastHitSent = { at: Date.now(), target: slotKey, dmg: dmg || 25, w: 'ar', head: false };
    S.hitsSent++;
    S.room.channel.broadcast('hit', { t: 'hit', target: slotKey, dmg: dmg || 25, from: ctx.myCid, fromName: myName(), w: 'ar', head: false, hx: 0, hy: 1.2, hz: 0 });
    return true;
  };
  PvP._debugOpenRoom = function (code, isCreator, cfg, team) {
    if (S.room) leaveRoom(true);
    openRoomChannel(code, !!isCreator, normalizeCfg(cfg || { mapId: 'crossroads', teamSize: 1, quick: false }), team || 0);
    S.room.teamAuto = !!isCreator;
    return S.room.code;
  };
  PvP.roomCode = function () { return S.room ? S.room.code : null; };
  // v6.0 — re-publish this player's room presence (e.g. right after a 👑 owner login so the 👑 OWNER badge shows)
  PvP.refreshPresence = function () { try { if (S.room && S.room.channel && S.room.channel.joined) S.room.channel.syncPresence(roomPayload()); } catch (e) {} };
  /* v8.0 — 3D Hub proximity ⚔️ 1v1 신청: both players are pulled straight into a 1v1 room.
     Uses the quick-match room flow (auto-start + deterministic pair code), tagged duel for the UI. */
  PvP.enterDuelRoom = function (code, isCreator, mapId) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) return false;
    if (S.matchCtx) return false;
    if (S.room) leaveRoom(true);
    leaveQueue(true);
    S.busy = true;
    sfx('go');
    setTimeout(function () {
      S.busy = false;
      if (S.room || S.matchCtx) return;
      var elig = eligibleFor(1);
      var mid = (mapId && elig.indexOf(mapId) >= 0) ? mapId : (elig.indexOf('sakura') >= 0 ? 'sakura' : (elig[0] || 'arena'));
      if (isCreator) openRoomChannel(code, true, { mapId: mid, teamSize: 1, quick: true, duel: true }, 0);
      else openRoomChannel(code, false, { mapId: mid, teamSize: 1, quick: true, duel: true }, 1);
      S.notice = '';
      sfx('buy');
      toast(isCreator ? '⚔️ 1v1 대결 성사! 곧 경기가 시작됩니다' : '⚔️ 1v1 대결 수락! 곧 경기가 시작됩니다');
      G = RA.G;
      if (G) { try { if (RA.Online && RA.Online.setTab) RA.Online.setTab('quick'); } catch (e1) {} }
      renderIfVisible();
    }, 90);
    return true;
  };
  // v7.0 — shared Phoenix channel client + identity helpers for the 3D Lobby Hub (js/hub.js)
  PvP.Channel = Channel;
  PvP.pairCode = pairCode;
  PvP.myCid = myCid;
  PvP.myName = myName;
  PvP.myRole = myRole;
  PvP.debugState = function () {
    G = G || RA.G;
    var ctx = S.matchCtx;
    var ents = [];
    if (ctx && G && G.ents) {
      for (var i = 0; i < G.ents.length; i++) {
        var e = G.ents[i];
        ents.push({
          key: e.pvpSlotKey || (e.isPlayer ? 'me' : ''), name: e.name, team: e.team, pvpTeam: e.pvpTeam,
          isRemote: !!e.isRemote, isPvpBot: !!e.isPvpBot, pvpOwned: !!e.pvpOwned,
          alive: !!e.alive, hp: Math.round(e.hp || 0),
          x: e.pos ? +Number(e.pos.x).toFixed(2) : 0, z: e.pos ? +Number(e.pos.z).toFixed(2) : 0
        });
      }
    }
    return {
      connected: RT.connected,
      cid: myCid(), name: myName(), playerId: myPid(),
      queue: { active: S.quick.active, list: (S.queueList || []).map(function (m) { return { id: m.id, name: m.name }; }) },
      queueRaw: S.quick.channel ? (function () {
        var o = {};
        for (var k in S.quick.channel.presence) o[k] = (S.quick.channel.presence[k] || []).map(function (m) { return { ref: m.phx_ref, id: m.id, name: m.name, seq: m._seq || 0 }; });
        return o;
      })() : null,
      queueConnected: !!(S.quick.channel && S.quick.channel.joined),
      room: S.room ? {
        code: S.room.code, isCreator: S.room.isCreator, hostCid: S.room.hostCid, myTeam: S.room.myTeam, cfg: S.room.cfg,
        roster: roomRoster().map(function (m) { return { id: m.id, name: m.name, team: m.team, creator: !!m.creator }; }),
        matchStarted: !!S.room.matchStarted
      } : null,
      match: ctx ? {
        id: ctx.id, code: ctx.code, mapId: ctx.mapId, teamSize: ctx.teamSize, isHost: ctx.isHost, myTeam: ctx.myTeam,
        mySlotKey: ctx.mySlot.key, round: G && G.match ? G.match.round : 0,
        score: G && G.match && G.match.score ? G.match.score.slice() : [0, 0],
        state: G ? G.state : '',
        pstats: G && G.pstats ? { kills: G.pstats.kills, deaths: G.pstats.deaths, headshots: G.pstats.headshots, damage: Math.round(G.pstats.damage || 0) } : null,
        myHp: G && G.ents && G.ents[0] ? Math.round(G.ents[0].hp) : 0,
        myAlive: !!(G && G.ents && G.ents[0] && G.ents[0].alive),
        myKills: ctx.myKills, myDeaths: ctx.myDeaths,
        ents: ents,
        posRecv: S.posRecvCount || 0, lastPosRecvAt: S.lastPosRecvAt || 0,
        hitsSent: S.hitsSent, hitsReceived: S.hitsReceived,
        lastHitSent: S.lastHitSent || null, lastHitRecv: S.lastHitRecv || null,
        missSince: ctx.missSince || 0
      } : null,
      map: G && G.map ? { id: G.mapId, half: G.map.half, boxes: G.map.boxes.length } : null,
      evlog: (S._evlog || []).slice(-30),
      presenceRaw: (S.room && S.room.channel) ? (function () {
        var o = {};
        for (var k in S.room.channel.presence) o[k] = (S.room.channel.presence[k] || []).map(function (m) { return { ref: m.phx_ref, id: m.id, name: m.name, team: m.team, creator: !!m.creator, seq: m._seq || 0, cfg: m.cfg || null }; });
        return o;
      })() : null,
      notice: S.notice || ''
    };
  };
})(window.RA);
