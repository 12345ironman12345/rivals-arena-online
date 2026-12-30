/* RIVALS ARENA v12.0 — 4 Playable Emotes (👋 손 흔들기 · 💃 댄스 · ✌️ 브이 · 🔥 도발)
   v12.0: R6 pivot/elbow-rigged animations live in js/avatar3d.js (2-axis shoulder/hip + elbow bends + eased hops).
   This module keeps the shared timer, callout, hotkeys, sound and hub/PvP broadcast sync.
   Usable in the 3D Lobby Hub AND in-match. Local play dispatches a window 'ra:emote'
   event so the Hub (hub_emote broadcast) and PvP room (emote broadcast) sync it live. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var Em = RA.Emotes = {};
  var LIST = Em.LIST = [
    { id: 'wave', icon: '👋', name: '손 흔들기', en: 'WAVE', key: 'Z', code: 'KeyZ' },
    { id: 'dance', icon: '💃', name: '댄스', en: 'DANCE', key: 'X', code: 'KeyX' },
    { id: 'v', icon: '✌️', name: '브이', en: 'VICTORY', key: 'V', code: 'KeyV' },
    { id: 'taunt', icon: '🔥', name: '도발', en: 'TAUNT', key: 'B', code: 'KeyB' }
  ];
  Em.DUR = 3.0;
  var S = Em._s = { active: '', until: 0, started: 0, presses: 0, lastAt: 0 };
  var calloutT = 0;

  Em.byId = function (id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return null; };
  Em.current = function () { return (S.active && Date.now() < S.until) ? S.active : ''; };
  Em.elapsed = function () { return S.active ? Math.max(0, (Date.now() - S.started) / 1000) : 0; };

  function inMatch() {
    var G = RA.G;
    return !!(G && G.screen === 'game' && G.state === 'playing' && G.ents && G.ents[0] && G.ents[0].alive);
  }
  function inHub() { return !!(RA.Hub && RA.Hub.isActive && RA.Hub.isActive()); }
  Em.canPlay = function () { return inMatch() || inHub(); };

  function showCallout(item) {
    var el = document.getElementById('emoteCallout');
    if (!el) return;
    el.innerHTML = '<b>' + item.icon + ' ' + item.name + '</b><span>' + item.en + '</span>';
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(calloutT);
    calloutT = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  Em.play = function (id) {
    var it = Em.byId(id);
    if (!it) return false;
    if (!Em.canPlay()) return false;
    S.active = id; S.started = Date.now(); S.until = S.started + Em.DUR * 1000; S.presses++; S.lastAt = Date.now();
    showCallout(it);
    try { RA.Sfx.play(id === 'taunt' ? 'streak2' : (id === 'dance' ? 'dance' : 'ui'), 0.8); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('ra:emote', { detail: { id: id } })); } catch (e2) {}
    syncButtons();
    return true;
  };
  Em.stop = function () { S.active = ''; S.until = 0; syncButtons(); };
  Em.toggle = function (id) { if (Em.current() === id) { Em.stop(); return false; } return Em.play(id); };

  function syncButtons() {
    var cur = Em.current();
    var els = document.querySelectorAll('.em-btn');
    for (var i = 0; i < els.length; i++) els[i].classList.toggle('on', els[i].getAttribute('data-emote') === cur);
  }
  Em.buildBars = function () {
    ['emoteBar', 'hubEmoteBar'].forEach(function (cid) {
      var el = document.getElementById(cid);
      if (!el || el.getAttribute('data-built') === '1') return;
      el.setAttribute('data-built', '1');
      var h = '';
      LIST.forEach(function (it) {
        h += '<button type="button" class="em-btn" data-emote="' + it.id + '" aria-label="' + it.name + ' (' + it.key + ')" title="' + it.name + ' (' + it.key + ')">' +
          '<span class="em-ic">' + it.icon + '</span><span class="em-n">' + it.name + '</span><kbd class="em-k">' + it.key + '</kbd></button>';
      });
      el.innerHTML = h;
    });
  };

  Em.init = function () {
    Em.buildBars();
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.em-btn') : null;
      if (!b) return;
      ev.preventDefault();
      Em.play(b.getAttribute('data-emote'));
    });
    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
      var code = e.code;
      for (var i = 0; i < LIST.length; i++) {
        if (LIST[i].code === code) {
          if (inMatch() || inHub()) { e.preventDefault(); Em.play(LIST[i].id); }
          return;
        }
      }
    });
    setInterval(function () { syncButtons(); }, 250);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Em.init);
  else Em.init();
})(window.RA);
