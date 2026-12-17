/*
 * 音を出すしくみ
 * 音のファイルは使わず、その場で音を作って鳴らします（外部との通信なし）。
 * 音が出せない古い端末では、何もせずに静かに動きます。
 */
var SOUND = (function () {
  'use strict';
  var KEY = 'keisan-sound';
  var ctx = null;
  var enabled = true;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  // 最初に画面をさわったときに、音を出す準備をする（スマホのきまり）
  function getCtx() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    } catch (e) { return null; }
    return ctx;
  }

  // 1つの音を鳴らす
  // freq: 高さ / to: 最後の高さ（音がすべる） / start: 何秒後 / dur: 長さ / type: 音色 / vol: 大きさ
  function tone(freq, to, start, dur, type, vol) {
    var c = getCtx(); if (!c) return;
    try {
      var t = c.currentTime + start;
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (to && to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) {}
  }

  // ---------- 効果音 ----------
  function correct() {          // ピンポン♪
    tone(1318, 0, 0, 0.16, 'sine', 0.3);
    tone(1046, 0, 0.14, 0.45, 'sine', 0.3);
  }
  function wrong() {            // ブブー
    tone(196, 0, 0, 0.18, 'square', 0.08);
    tone(185, 0, 0.22, 0.35, 'square', 0.08);
  }
  function tap() {              // ボタンを押したとき（ポッ）
    tone(660, 880, 0, 0.06, 'sine', 0.12);
  }
  function fanfare() {          // 全問正解（パパパパーン♪）
    var notes = [523, 659, 784, 1046];
    for (var i = 0; i < notes.length; i++) tone(notes[i], 0, i * 0.12, i === 3 ? 0.6 : 0.14, 'triangle', 0.3);
  }
  function evolve() {           // 進化（キラキラ〜）
    tone(400, 1600, 0, 0.7, 'sine', 0.18);
    var notes = [784, 988, 1175, 1568];
    for (var i = 0; i < notes.length; i++) tone(notes[i], 0, 0.7 + i * 0.1, i === 3 ? 0.7 : 0.15, 'triangle', 0.25);
  }

  // ---------- キャラの声 ----------
  // pitch: 声の高さ（大きいほど高い）/ text: セリフ（文字数で声の長さを決める）
  function voice(pitch, text) {
    var c = getCtx(); if (!c) return;
    var n = Math.max(2, Math.min(6, Math.round((text || '').length / 2)));
    var t = 0;
    for (var i = 0; i < n; i++) {
      var f = pitch * (0.85 + Math.random() * 0.45);
      var up = Math.random() < 0.5 ? 1.25 : 0.85;
      if (i === n - 1) up = 1.4;                      // さいごは語尾を上げる
      var d = 0.08 + Math.random() * 0.05;
      tone(f, f * up, t, d, 'triangle', 0.22);
      tone(f * 2, f * 2 * up, t, d, 'sine', 0.05);   // 少しかわいい響きを足す
      t += d + 0.03;
    }
  }
  // ---------- 録音した声（voices.js）を鳴らす ----------
  // text: セリフ / rate: 速さと高さ / pitch: 声がないときの、ぷにぷに声の高さ
  var voiceCache = {}, lastVoice = null;
  function b64ToBuffer(b64) {
    var bin = atob(b64), len = bin.length, buf = new Uint8Array(len);
    for (var i = 0; i < len; i++) buf[i] = bin.charCodeAt(i);
    return buf.buffer;
  }
  function say(text, rate, pitch) {
    var c = getCtx(); if (!c) return;
    var b64 = window.VOICES && window.VOICES[text];
    if (!b64 || !c.decodeAudioData || !window.atob) { voice(pitch, text); return; }
    function play(buffer) {
      try {
        if (lastVoice) { try { lastVoice.stop(0); } catch (e) {} }
        var src = c.createBufferSource(), g = c.createGain();
        src.buffer = buffer;
        src.playbackRate.value = rate || 1;
        g.gain.value = 0.9;
        src.connect(g); g.connect(c.destination);
        src.start(0);
        lastVoice = src;
      } catch (e) {}
    }
    if (voiceCache[text]) { play(voiceCache[text]); return; }
    try {
      var p = c.decodeAudioData(b64ToBuffer(b64),
        function (buf) { voiceCache[text] = buf; play(buf); },
        function () { voice(pitch, text); });
      if (p && p['catch']) p['catch'](function () {});
    } catch (e) { voice(pitch, text); }
  }
  function levelup() {          // レベルアップ（ピロリン♪）
    tone(880, 0, 0, 0.1, 'triangle', 0.25);
    tone(1175, 0, 0.1, 0.1, 'triangle', 0.25);
    tone(1760, 0, 0.2, 0.35, 'triangle', 0.25);
  }

  function eggKnock() {         // たまごのとき（コトコト）
    tone(320, 220, 0, 0.07, 'triangle', 0.25);
    tone(300, 200, 0.16, 0.07, 'triangle', 0.25);
  }

  function isOn() { return enabled; }
  function setOn(on) {
    enabled = !!on;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) {}
    if (enabled) tap();
  }

  return { correct: correct, wrong: wrong, tap: tap, fanfare: fanfare, evolve: evolve, levelup: levelup,
           voice: voice, say: say, eggKnock: eggKnock, isOn: isOn, setOn: setOn,
           beep: function (f, to, dur, type, vol) { if (enabled) tone(f, to, 0, dur, type, vol); } };
})();
