/*
 * ぷにまるの お世話
 *   おなか・ごきげん・きれい の 3つを お世話します。
 *   時間が たつと すこしずつ へります（ぷにまるが いなくなることは ありません）。
 *   ごはんは ゆびで 口まで はこぶ、おふろは こすって あらう、あそぶは ボールなげ。
 *   キャラを さわると よろこびます。へやの もようがえ、おしゃれも できます。
 *   おなか などの 数字は キャラごとに べつべつです（d.cares）。へやは みんなで 1つ（d.room）。
 */
(function () {
  'use strict';

  // ===== 設定 =====
  var DECAY = { hunger: 5, mood: 3, clean: 2 };   // 1時間に へる りょう
  var LOWEST = 20;               // るすの あいだに これより 下には ならない
  var NIGHT = [20, 6];           // よる 8時から あさ 6時までは ねむる
  var NAP_AFTER = 45;            // なにも しないと 何秒で ひるね するか
  var FOAMS = 12;                // おふろの あわの 数
  var RALLY = 3;                 // ボールなげの 回数
  var ACTIONS = [
    { id: 'food',  label: 'ごはん', cost: 10, add: { hunger: 30 },           line: ['おいしい！', 'もぐもぐ♪', 'おなか いっぱい！'], item: 'onigiri' },
    { id: 'snack', label: 'おやつ', cost: 20, add: { hunger: 15, mood: 20 }, line: ['あまくて しあわせ〜', 'クッキー だいすき！'], item: 'cookie' },
    { id: 'bath',  label: 'おふろ', cost: 0,  add: { clean: 100 },           line: ['さっぱり！', 'ぴかぴか だよ！'], item: 'bubble' },
    { id: 'play',  label: 'あそぶ', cost: 0,  add: { mood: 15, hunger: -5 }, line: ['たのしい！', 'もっと あそぼ！', 'わーい！'], item: 'ball' }
  ];
  var STATS = [
    { id: 'hunger', label: 'おなか', color: '#ff9f43' },
    { id: 'mood',   label: 'ごきげん', color: '#ff6b9a' },
    { id: 'clean',  label: 'きれい', color: '#4fb3f6' }
  ];
  var ITEM_SVG = {
    onigiri: '<svg viewBox="0 0 100 100"><path d="M50 8 C70 8 94 62 90 80 C88 92 12 92 10 80 C6 62 30 8 50 8Z" fill="#fff" stroke="#ccc" stroke-width="3"/><rect x="30" y="62" width="40" height="30" rx="4" fill="#2e4b2e"/></svg>',
    cookie: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#e0a85a" stroke="#b07a30" stroke-width="4"/><circle cx="35" cy="38" r="6" fill="#6b3d1a"/><circle cx="60" cy="32" r="5" fill="#6b3d1a"/><circle cx="62" cy="60" r="7" fill="#6b3d1a"/><circle cx="38" cy="65" r="5" fill="#6b3d1a"/></svg>',
    bubble: '<svg viewBox="0 0 100 100"><circle cx="35" cy="60" r="22" fill="rgba(160,220,255,0.6)" stroke="#7cc8f5" stroke-width="3"/><circle cx="68" cy="38" r="16" fill="rgba(160,220,255,0.6)" stroke="#7cc8f5" stroke-width="3"/><circle cx="70" cy="75" r="10" fill="rgba(160,220,255,0.6)" stroke="#7cc8f5" stroke-width="3"/></svg>',
    ball: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#ff6b6b"/><path d="M10 50 Q50 20 90 50" stroke="#fff" stroke-width="8" fill="none"/><path d="M10 50 Q50 80 90 50" stroke="#ffd23f" stroke-width="8" fill="none"/></svg>',
    sponge: '<svg viewBox="0 0 100 100"><rect x="10" y="30" width="80" height="46" rx="16" fill="#ffd54f" stroke="#e0a100" stroke-width="4"/><circle cx="32" cy="48" r="6" fill="#e0a100"/><circle cx="56" cy="60" r="5" fill="#e0a100"/><circle cx="70" cy="45" r="6" fill="#e0a100"/><circle cx="28" cy="24" r="12" fill="#fff" stroke="#9bd3f2" stroke-width="3"/><circle cx="50" cy="18" r="9" fill="#fff" stroke="#9bd3f2" stroke-width="3"/></svg>',
    shower: '<svg viewBox="0 0 100 100"><path d="M92 8 L62 34" stroke="#90a4ae" stroke-width="12" stroke-linecap="round"/><path d="M38 24 L74 58 L64 66 L30 34 Z" fill="#b0bec5" stroke="#607d8b" stroke-width="4"/><path d="M28 44 L18 62 M40 54 L28 76 M52 64 L42 88" stroke="#4fc3f7" stroke-width="6" stroke-linecap="round"/></svg>',
    hand: '<svg viewBox="0 0 100 100"><path d="M34 52 V20 Q34 12 41 12 Q48 12 48 20 V44 Q50 38 57 40 Q63 41 63 47 Q66 42 72 44 Q77 46 77 52 Q82 49 86 54 Q88 57 87 64 Q86 92 58 92 Q40 92 32 78 L18 60 Q16 52 24 51 Q30 51 34 60 Z" fill="#ffe0b2" stroke="#8d6e63" stroke-width="4" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 100 100"><path d="M50 88 C20 66 6 50 6 32 C6 18 18 8 30 8 C40 8 47 14 50 22 C53 14 60 8 70 8 C82 8 94 18 94 32 C94 50 80 66 50 88Z" fill="#ff6b9a"/></svg>'
  };

  // ===== へやの もの =====
  function pat(w, h, inner) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' + inner + '</svg>') + '")'; }
  var WALLS = [
    { id: 'cream',  name: 'クリームいろ', price: 0,   color: '#fdeed2', pat: pat(60, 60, '<circle cx="30" cy="30" r="5" fill="#f8dcae"/>') },
    { id: 'sky',    name: 'あおぞら',     price: 200, color: '#bfe6fb', pat: pat(180, 120, '<path d="M30 60 a16 16 0 0 1 30 -10 a14 14 0 0 1 24 10 Z M110 104 a12 12 0 0 1 22 -8 a11 11 0 0 1 20 8 Z" fill="#fff"/>') },
    { id: 'forest', name: 'もり',         price: 300, color: '#d9eec2', pat: pat(120, 120, '<path d="M30 80 L52 34 L74 80 Z M84 116 L100 82 L116 116 Z" fill="#a9d086"/><rect x="48" y="80" width="8" height="12" fill="#b08d62"/>') },
    { id: 'space',  name: 'うちゅう',     price: 500, color: '#2b2f6b', pat: pat(150, 150, '<circle cx="24" cy="30" r="2.5" fill="#fff"/><circle cx="96" cy="18" r="1.8" fill="#ffe082"/><circle cx="130" cy="84" r="2.5" fill="#fff"/><circle cx="44" cy="112" r="2" fill="#ffe082"/><circle cx="84" cy="76" r="13" fill="#ffb74d"/><ellipse cx="84" cy="76" rx="23" ry="5" fill="none" stroke="#ffe0b2" stroke-width="3"/>') },
    { id: 'castle', name: 'おしろ',       price: 800, color: '#ead6f2', pat: pat(100, 60, '<path d="M0 1 H100 M0 31 H100 M25 1 V31 M75 1 V31 M0 31 V60 M50 31 V60" stroke="#cfaede" stroke-width="3"/>') }
  ];
  var FLOORS = [
    { id: 'wood',  name: 'きの ゆか',   price: 0,   color: '#d9a86c', pat: pat(160, 40, '<path d="M0 1 H160 M0 21 H160 M50 1 V21 M120 21 V40" stroke="#bd8a4e" stroke-width="2"/>') },
    { id: 'grass', name: 'しばふ',      price: 150, color: '#9ccc65', pat: pat(80, 50, '<path d="M14 26 l5 -12 l5 12 M54 44 l5 -12 l5 12" stroke="#7cb342" stroke-width="4" fill="none"/>') },
    { id: 'tile',  name: 'タイル',      price: 200, color: '#e3f2fd', pat: pat(80, 80, '<path d="M0 0 H40 V40 H0 Z M40 40 H80 V80 H40 Z" fill="#a9d4f5"/>') },
    { id: 'cloud', name: 'くもの うえ', price: 400, color: '#f3f8ff', pat: pat(120, 60, '<path d="M10 40 a18 18 0 0 1 34 -10 a16 16 0 0 1 28 10" fill="none" stroke="#c5daf3" stroke-width="5"/>') }
  ];
  // use = タッチしたときの あそびかた / size = へやの 高さに たいする 大きさ / flat = ゆかに しくもの
  var FURNITURE = [
    { id: 'cushion', name: 'クッション', price: 100, use: 'play', size: 0.2, svg: '<ellipse cx="50" cy="74" rx="44" ry="20" fill="#f06292" stroke="#ad1457" stroke-width="4"/><ellipse cx="50" cy="69" rx="30" ry="10" fill="#f8bbd0"/>' },
    { id: 'plant', name: 'うえき', price: 120, use: 'play', size: 0.3, svg: '<path d="M50 60 Q20 50 22 20 Q48 26 50 60 Q50 20 78 12 Q84 46 50 60" fill="#66bb6a" stroke="#2e7d32" stroke-width="4"/><path d="M28 60 H72 L66 95 H34 Z" fill="#d98a5b" stroke="#8d4f28" stroke-width="4"/>' },
    { id: 'blocks', name: 'つみき', price: 150, use: 'play', size: 0.24, svg: '<rect x="8" y="58" width="38" height="36" fill="#ef5350" stroke="#a02824" stroke-width="4"/><rect x="50" y="58" width="38" height="36" fill="#42a5f5" stroke="#1565c0" stroke-width="4"/><path d="M26 56 L48 20 L70 56 Z" fill="#ffca28" stroke="#c79100" stroke-width="4"/>' },
    { id: 'rug', name: 'まるい ラグ', price: 180, use: 'play', size: 0.5, flat: true, svg: '<ellipse cx="50" cy="76" rx="48" ry="18" fill="#80cbc4" stroke="#00897b" stroke-width="3"/><ellipse cx="50" cy="76" rx="34" ry="12" fill="#e0f2f1"/><ellipse cx="50" cy="76" rx="18" ry="6" fill="#80cbc4"/>' },
    { id: 'lamp', name: 'ランプ', price: 200, use: 'light', size: 0.42, svg: '<path d="M50 40 V90" stroke="#8d6e63" stroke-width="6"/><ellipse cx="50" cy="92" rx="20" ry="5" fill="#8d6e63"/><path d="M34 8 H66 L80 42 H20 Z" fill="#ffd54f" stroke="#c79100" stroke-width="4"/>' },
    { id: 'bear', name: 'ぬいぐるみ', price: 250, use: 'play', size: 0.26, svg: '<circle cx="28" cy="18" r="11" fill="#bc8f6f"/><circle cx="72" cy="18" r="11" fill="#bc8f6f"/><ellipse cx="50" cy="76" rx="27" ry="20" fill="#bc8f6f" stroke="#795548" stroke-width="3"/><circle cx="50" cy="38" r="29" fill="#cfa583" stroke="#795548" stroke-width="3"/><circle cx="40" cy="35" r="4" fill="#333"/><circle cx="60" cy="35" r="4" fill="#333"/><ellipse cx="50" cy="48" rx="10" ry="7" fill="#f3dfcd"/><circle cx="50" cy="45" r="3" fill="#333"/>' },
    { id: 'shelf', name: 'ほんだな', price: 300, use: 'play', size: 0.46, svg: '<rect x="14" y="5" width="72" height="90" rx="4" fill="#b98352" stroke="#6d4524" stroke-width="4"/><path d="M20 12 H80 V34 H20 Z M20 40 H80 V62 H20 Z M20 68 H80 V90 H20 Z" fill="#7b5330"/><path d="M24 14 h8 v20 h-8 Z M46 14 h7 v20 h-7 Z M30 42 h9 v20 h-9 Z M62 42 h8 v20 h-8 Z M50 70 h9 v20 h-9 Z" fill="#ef5350"/><path d="M34 16 h9 v18 h-9 Z M56 14 h9 v20 h-9 Z M42 44 h8 v18 h-8 Z M24 70 h8 v20 h-8 Z" fill="#4fc3f7"/><path d="M68 16 h8 v18 h-8 Z M52 42 h7 v20 h-7 Z M36 72 h9 v18 h-9 Z M64 70 h9 v20 h-9 Z" fill="#ffd54f"/>' },
    { id: 'bed', name: 'ふかふか ベッド', price: 400, use: 'sleep', size: 0.5, svg: '<path d="M6 34 V94 M94 52 V94" stroke="#8d5a2f" stroke-width="8" stroke-linecap="round"/><rect x="6" y="62" width="88" height="22" fill="#c98d56" stroke="#8d5a2f" stroke-width="3"/><rect x="10" y="50" width="80" height="18" rx="8" fill="#fff" stroke="#ccc" stroke-width="2"/><rect x="12" y="42" width="24" height="14" rx="7" fill="#fff59d" stroke="#d4b93a" stroke-width="2"/><path d="M38 48 H84 Q92 48 92 58 V72 H38 Z" fill="#64b5f6" stroke="#1e88e5" stroke-width="3"/>' },
    { id: 'tent', name: 'テント', price: 600, use: 'play', size: 0.56, svg: '<path d="M50 8 L96 92 H4 Z" fill="#ffb74d" stroke="#e65100" stroke-width="4" stroke-linejoin="round"/><path d="M50 26 L70 92 H30 Z" fill="#6d4c41"/><path d="M50 8 L30 92 M50 8 L70 92" stroke="#fff3e0" stroke-width="5"/><path d="M50 8 V0 L66 4 L50 9" fill="#ef5350"/>' },
    { id: 'slide', name: 'すべりだい', price: 800, use: 'play', size: 0.58, svg: '<path d="M22 24 V94 M42 24 V94 M22 44 H42 M22 60 H42 M22 76 H42" stroke="#1e88e5" stroke-width="6" stroke-linecap="round"/><path d="M40 28 Q60 34 68 62 Q74 84 96 86" stroke="#c62828" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M40 28 Q60 34 68 62 Q74 84 96 86" stroke="#ff8a80" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M20 24 V8 H44 V24" stroke="#ffca28" stroke-width="6" fill="none"/>' },
    { id: 'piano', name: 'ピアノ', price: 1000, use: 'music', size: 0.44, svg: '<rect x="8" y="14" width="84" height="46" rx="5" fill="#5d4037" stroke="#3e2723" stroke-width="4"/><path d="M14 60 V94 M86 60 V94" stroke="#3e2723" stroke-width="8"/><rect x="4" y="54" width="92" height="16" fill="#fff" stroke="#3e2723" stroke-width="3"/><path d="M16 54 V63 M27 54 V63 M46 54 V63 M57 54 V63 M68 54 V63 M84 54 V63" stroke="#222" stroke-width="6"/><rect x="36" y="22" width="28" height="22" fill="#fff8e1"/><path d="M42 30 H58 M42 37 H58" stroke="#90a4ae" stroke-width="2.5"/>' },
    { id: 'rocket', name: 'ロケット', price: 1500, use: 'rocket', size: 0.6, svg: '<path d="M30 62 L12 88 L32 82 Z M70 62 L88 88 L68 82 Z" fill="#ef5350" stroke="#a02824" stroke-width="4" stroke-linejoin="round"/><path d="M50 2 Q76 28 68 84 H32 Q24 28 50 2 Z" fill="#eceff1" stroke="#607d8b" stroke-width="4"/><path d="M50 2 Q62 14 66 28 H34 Q38 14 50 2 Z" fill="#ef5350"/><circle cx="50" cy="46" r="11" fill="#81d4fa" stroke="#607d8b" stroke-width="4"/><path d="M40 86 L50 99 L60 86 Z" fill="#ffb300"/>' }
  ];
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function furSvg(f) { return '<svg viewBox="0 0 100 100">' + f.svg + '</svg>'; }

  var ICON_BOX = { head: '-85 -175 170 80', face: '-55 -100 110 50', neck: '-75 -50 150 60' };
  // おねだり
  var WISHES = {
    food:  { icon: 'onigiri', text: 'おなか すいた！ ごはん たべたいな' },
    snack: { icon: 'cookie',  text: 'おやつが たべたいな〜' },
    bath:  { icon: 'sponge',  text: 'おふろで あわあわ したいな' },
    play:  { icon: 'ball',    text: 'ボールで あそびたい！' },
    pet:   { icon: 'hand',    text: 'なでなで してほしいな' }
  };

  var area = null, tab = 'care', timer = null, timers = [];
  var me = null, tool = null, W = 0, H = 0, S = 0, facing = '';

  function $(id) { return document.getElementById(id); }
  function clamp(v) { return Math.max(0, Math.min(100, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  function later(fn, ms) { timers.push(setTimeout(function () { if (area) fn(); }, ms)); }
  function now() { return Date.now() / 1000; }

  // ===== データ =====
  function care() {
    var d = APP.data(), id = d.current, t = Date.now();
    if (!d.owned) d.owned = [];
    if (!d.cares) {                 // まえの 版の 数字を いまの キャラに ひきつぐ
      d.cares = {};
      if (d.care) d.cares[id] = { hunger: d.care.hunger, mood: d.care.mood, clean: d.care.clean, t: d.care.t };
    }
    if (!d.cares[id]) d.cares[id] = { hunger: 70, mood: 70, clean: 70, t: t };
    var c = d.cares[id], hours = (t - (c.t || t)) / 3600000;
    if (hours > 0) for (var k in DECAY) if (c[k] > LOWEST) c[k] = Math.max(LOWEST, c[k] - DECAY[k] * hours);
    c.t = t;
    return c;
  }
  function add(k, n) { var c = care(); c[k] = clamp(c[k] + n); }
  function room() {
    var d = APP.data();
    if (!d.room) d.room = { wall: 'cream', floor: 'wood', owned: ['cream', 'wood'], put: {} };
    return d.room;
  }

  // ===== 顔（かお）を かえる =====
  // もとの 絵の 目と 口だけを さしかえる（characters.js は かえない）
  function arc(x, y, r, up) {
    var k = up ? -1 : 1, w = Math.max(3.5, r * 0.4);
    return '<path d="M' + (x - r) + ',' + (y - k * r * 0.35) + ' Q' + x + ',' + (y + k * r * 1.25) + ' ' + (x + r) + ',' + (y - k * r * 0.35) + '" stroke="#333" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>';
  }
  function withFace(svg, kind) {
    if (!kind) return svg;
    var closed = kind !== 'sad', up = kind === 'happy';
    if (closed) {
      // きりっとした 目（白目・ひとみ・黒目・ひかり）
      svg = svg.replace(/<ellipse cx="([\d.\-]+)" cy="([\d.\-]+)" rx="([\d.]+)" ry="[\d.]+" fill="#fff"\/><ellipse [^>]*\/><ellipse [^>]*fill="#111"\/><circle [^>]*\/>/g,
        function (m, x, y, r) { return arc(+x, +y, +r, up); });
      // まるい 黒い 目
      svg = svg.replace(/<ellipse cx="([\d.\-]+)" cy="([\d.\-]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#333"\/>/g,
        function (m, x, y, r, ry) { if (+ry < 8) return m; return '@@' + arc(+x, +y, +r * 1.15, up); });
      // 黒い 目の ひかりは けす
      if (svg.indexOf('@@') >= 0) {
        var cut = svg.lastIndexOf('@@');
        svg = svg.slice(0, cut) + svg.slice(cut).replace(/^((?:@@)?<path [^>]*\/>)((?:<circle [^>]*fill="#fff"\/>)+)/, '$1');
        svg = svg.replace(/@@/g, '');
      }
      // ロボットの 目
      svg = svg.replace('M92,52 L98,54 M108,52 L102,54', up ? 'M91,55 L95,51 L99,55 M101,55 L105,51 L109,55' : 'M92,53 L98,53 M102,53 L108,53');
    }
    // 口
    svg = svg.replace(/<path d="M([\d.\-]+),([\d.\-]+) Q([\d.\-]+),([\d.\-]+) ([\d.\-]+),([\d.\-]+)" stroke="#333" stroke-width="[\d.]+" fill="none" stroke-linecap="round"\/>/g,
      function (m, x1, y1, x, y, x2, y2) {
        if (y1 !== y2 || +y <= +y1 || m.indexOf('stroke-width="4"') < 0 && m.indexOf('stroke-width="3.5"') < 0) return m;
        var h = +y - +y1;
        if (kind === 'happy') return '<path d="M' + x1 + ',' + y1 + ' Q' + x + ',' + (+y1 + h * 2.3) + ' ' + x2 + ',' + y2 + ' Z" fill="#d8435f" stroke="#333" stroke-width="3.5" stroke-linejoin="round"/>';
        if (kind === 'sad') return '<path d="M' + x1 + ',' + (+y1 + h * 0.7) + ' Q' + x + ',' + (+y1 - h * 0.5) + ' ' + x2 + ',' + (+y1 + h * 0.7) + '" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/>';
        return m;
      });
    return svg;
  }

  // ===== 画面 =====
  function build() {
    area.innerHTML =
      '<div class="cr-room" id="cr-room">' +
        '<div class="cr-wall" id="cr-wall"><div class="cr-window" id="cr-window"></div></div><div class="cr-floor" id="cr-floor"></div>' +
        '<div class="cr-things" id="cr-things"></div>' +
        '<div class="cr-me" id="cr-me"><div class="cr-flip" id="cr-flip"><div class="cr-chara" id="cr-chara"></div></div><div class="cr-foams" id="cr-foams"></div>' +
          '<div class="cr-wish" id="cr-wish"></div><div class="cr-zzz" id="cr-zzz">Z<b>z</b><i>z</i></div></div>' +
        '<div class="cr-night" id="cr-night"></div><div class="cr-fx" id="cr-fx"></div><div class="cr-tool" id="cr-tool"></div>' +
        '<div class="bubble care-bubble" id="care-bubble"></div>' +
        '<div class="cr-msg" id="cr-msg"></div>' +
      '</div>' +
      '<div class="cr-side">' +
        '<div class="care-stats" id="care-stats"></div>' +
        '<div class="care-tabs"><button class="care-tab" data-ctab="care">おせわ</button><button class="care-tab" data-ctab="room">おへや</button><button class="care-tab" data-ctab="shop">おしゃれ</button></div>' +
        '<div class="care-panel" id="care-panel"></div>' +
      '</div>';
    area.querySelector('.care-tabs').addEventListener('click', function (e) {
      var t = e.target.getAttribute('data-ctab');
      if (!t || t === tab) return;
      SOUND.tap(); tab = t; endTool();
      $('care-panel').scrollTop = 0;
      renderPanel(); renderRoom(); touched();
    }, false);
    $('care-panel').addEventListener('click', onPanel, false);
    bindRoom($('cr-room'));
  }

  function measure() {
    var el = $('cr-room');
    W = el.clientWidth; H = el.clientHeight; S = Math.min(H * 0.5, W * 0.4);
    var m = $('cr-me'); m.style.width = m.style.height = S + 'px';
    place(0);
  }
  // キャラを (x, y)％ の 場所に おく。y は 足もと
  function place(ms) {
    var el = $('cr-me'), tr = 'translate(' + Math.round(me.x / 100 * W - S / 2) + 'px,' + Math.round(me.y / 100 * H - S * 0.94) + 'px)';
    el.style.webkitTransition = '-webkit-transform ' + ms + 'ms linear'; el.style.transition = 'transform ' + ms + 'ms linear';
    el.style.webkitTransform = tr; el.style.transform = tr;
    el.style.zIndex = Math.round(me.y);
    $('care-bubble').style.left = Math.max(32, Math.min(68, me.x)) + '%';
  }

  function renderChara(force) {
    var c = care(), kind = me.face || (me.sleep ? 'sleep' : (c.hunger < 30 || c.mood < 30 || c.clean < 30) ? 'sad' : '');
    if (APP.stage() === 0) kind = '';
    if (!force && kind === facing) return;
    facing = kind;
    $('cr-chara').innerHTML = withFace(APP.charaSvg(), kind);
  }
  function face(kind, ms) {
    clearTimeout(me.faceTimer);
    me.face = kind; renderChara();
    me.faceTimer = setTimeout(function () { if (area) { me.face = ''; renderChara(); } }, ms || 1800);
  }
  function act(cls) { var el = $('cr-chara'); el.className = 'cr-chara'; void el.offsetWidth; el.className = 'cr-chara ' + cls; }

  function renderStats() {
    var c = care(), html = '';
    STATS.forEach(function (s) {
      var v = Math.round(c[s.id]);
      html += '<div class="cs-row"><span class="cs-label">' + s.label + '</span>' +
        '<span class="cs-bar"><span class="cs-fill" style="width:' + v + '%;background:' + s.color + '"></span></span>' +
        '<span class="cs-num">' + v + '</span></div>';
    });
    $('care-stats').innerHTML = html;
    GAMES.refreshPoints();
  }
  // 画面の 下の せつめい
  function renderMsg() {
    var c = care(), m = '';
    if (tool) m = tool.hint;
    else if (tab === 'room') m = 'かぐを ゆびで うごかせるよ';
    else if (me.sleep) m = 'すやすや… タッチすると おきるよ';
    else if (me.wish) m = WISHES[me.wish].text;
    else if (c.hunger < 30) m = 'おなかが ぺこぺこ みたい…';
    else if (c.clean < 30) m = 'おふろに はいりたい みたい';
    else if (c.mood < 30) m = 'さみしそう… あそんであげよう';
    else if (c.hunger >= 80 && c.mood >= 80 && c.clean >= 80) m = 'ごきげん まんてん！';
    else m = 'なでたり、ゆかを タッチしたり してみてね';
    $('cr-msg').textContent = m;
  }

  // ----- へや -----
  function hourNow() { return new Date().getHours(); }
  function isNight() { var h = hourNow(); return h >= NIGHT[0] || h < NIGHT[1]; }
  function renderRoom() {
    var R = room(), w = find(WALLS, R.wall) || WALLS[0], f = find(FLOORS, R.floor) || FLOORS[0], html = '';
    $('cr-wall').style.background = w.color + ' ' + w.pat;
    $('cr-floor').style.background = f.color + ' ' + f.pat;
    FURNITURE.forEach(function (x) {
      var p = R.put[x.id];
      if (!p) return;
      var s = Math.min(H * x.size, W * x.size * 0.8);
      html += '<div class="cr-thing' + (x.id === 'lamp' && R.light ? ' lit' : '') + '" data-f="' + x.id + '" style="width:' + s + 'px;height:' + s + 'px;left:' + (p[0] / 100 * W - s / 2) + 'px;top:' + (p[1] / 100 * H - s * 0.95) + 'px;z-index:' + (x.flat ? 0 : Math.round(p[1])) + '">' + furSvg(x) + '</div>';
    });
    // かぐと キャラの 前後を ただしく するため、キャラと 同じ 入れものに 入れる
    var old = $('cr-room').querySelectorAll('.cr-thing');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var box = $('cr-things'); box.innerHTML = html;
    while (box.firstChild) $('cr-room').insertBefore(box.firstChild, $('cr-me'));
    $('cr-room').className = 'cr-room' + (tab === 'room' ? ' edit' : '');
    renderSky();
  }
  function renderSky() {
    var h = hourNow(), night = isNight(), sky = night ? '#26315f' : h < 9 ? '#ffe3b8' : h < 16 ? '#9bdcff' : '#ffb27a';
    $('cr-window').innerHTML = '<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="8" fill="' + sky + '" stroke="#a9744a" stroke-width="8"/>' +
      (night ? '<path d="M66 24 A22 22 0 1 0 76 60 A18 18 0 0 1 66 24 Z" fill="#fff3b0"/><circle cx="24" cy="28" r="2.5" fill="#fff"/><circle cx="30" cy="72" r="2" fill="#fff"/>'
             : '<circle cx="' + (h < 12 ? 30 : 68) + '" cy="32" r="12" fill="#ffd54f"/><path d="M26 74 a10 10 0 0 1 19 -6 a9 9 0 0 1 16 6 Z" fill="#fff"/>') +
      '<path d="M50 6 V94 M6 50 H94" stroke="#a9744a" stroke-width="5"/></svg>';
    $('cr-night').style.opacity = night ? (room().put.lamp && room().light ? 0.08 : me.sleep ? 0.38 : 0.18) : 0;
  }

  // ----- みぎの ボタン -----
  function shopItem(x, kind, owned, on, icon) {
    return '<button class="shop-item' + (on ? ' worn' : '') + '" data-' + kind + '="' + x.id + '"><span class="si-icon">' + icon + '</span><span class="si-name">' + x.name + '</span>' +
      '<span class="si-state">' + (on ? (kind === 'fur' ? 'かたづける' : 'つかってる') : owned ? (kind === 'fur' ? 'おく' : 'つかう') : '★' + x.price) + '</span></button>';
  }
  function renderPanel() {
    var tabs = area.querySelectorAll('.care-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].className = 'care-tab' + (tabs[i].getAttribute('data-ctab') === tab ? ' on' : '');
    var d = APP.data(), R = room(), html = '';
    if (tab === 'care') {
      html += '<div class="care-actions">';
      ACTIONS.forEach(function (a) {
        html += '<button class="care-btn' + (tool && tool.act === a ? ' on' : '') + '" data-act="' + a.id + '"><span class="cb-icon">' + ITEM_SVG[a.item] + '</span>' +
          '<span class="cb-label">' + a.label + '</span><span class="cb-cost">' + (a.cost ? '★' + a.cost : 'むりょう') + '</span></button>';
      });
      html += '</div>';
    } else if (tab === 'room') {
      html += '<div class="cr-head">かぐ・おもちゃ</div><div class="shop-list">';
      FURNITURE.forEach(function (x) { html += shopItem(x, 'fur', R.owned.indexOf(x.id) >= 0, !!R.put[x.id], furSvg(x)); });
      html += '</div><div class="cr-head">かべがみ</div><div class="shop-list">';
      WALLS.forEach(function (x) { html += shopItem(x, 'wall', R.owned.indexOf(x.id) >= 0, R.wall === x.id, '<span class="cr-sw" style=\'background:' + x.color + ' ' + x.pat + '\'></span>'); });
      html += '</div><div class="cr-head">ゆか</div><div class="shop-list">';
      FLOORS.forEach(function (x) { html += shopItem(x, 'floor', R.owned.indexOf(x.id) >= 0, R.floor === x.id, '<span class="cr-sw" style=\'background:' + x.color + ' ' + x.pat + '\'></span>'); });
      html += '</div>';
    } else {
      html += '<div class="shop-list">';
      ACCESSORIES.forEach(function (a) {
        var owned = d.owned.indexOf(a.id) >= 0, worn = d.wear[a.slot] === a.id;
        var icon = '<svg viewBox="' + ICON_BOX[a.slot] + '">' + a.svg + '</svg>';
        html += '<button class="shop-item' + (worn ? ' worn' : '') + '" data-acc="' + a.id + '">' +
          '<span class="si-icon">' + icon + '</span><span class="si-name">' + a.name + '</span>' +
          '<span class="si-state">' + (worn ? 'つけてる' : owned ? 'つける' : '★' + a.price) + '</span></button>';
      });
      html += '</div>';
      if (APP.stage() === 0) html += '<p class="care-tip">たまごの あいだは、おしゃれが みえないよ</p>';
    }
    $('care-panel').innerHTML = html;
  }

  // ===== キャラの うごき =====
  function say(line, ms) { later(function () { APP.say(line, 'care-bubble'); }, ms || 0); }
  // さわった：しばらく おきている
  function touched() {
    me.last = now();
    if (me.sleep) { me.sleep = false; act(''); $('cr-zzz').className = 'cr-zzz'; renderChara(); renderSky(); }
    renderMsg();
  }
  // むきの ある キャラは、あるく ほうを むく
  function turn(right) {
    var id = APP.data().current, st = APP.stage(), base = st < 3 ? 0 : id === 'moririn' ? -1 : (id === 'pokka' || id === 'puniryu') ? 1 : 0;
    var flip = base && (base > 0) !== right, el = $('cr-flip');
    el.style.webkitTransform = el.style.transform = flip ? 'scaleX(-1)' : '';
  }
  function walk(x, y, then) {
    x = Math.max(20, Math.min(80, x)); y = Math.max(66, Math.min(94, y));
    var dist = Math.sqrt(Math.pow((x - me.x) * W, 2) + Math.pow((y - me.y) * H, 2)) / 100;
    var ms = Math.max(200, dist / S * 1500);
    if (dist > 8) turn(x > me.x);
    me.x = x; me.y = y; me.busyUntil = now() + ms / 1000;
    act('walk'); place(ms);
    clearTimeout(me.walkTimer);
    me.walkTimer = setTimeout(function () { if (area) { act(''); if (then) then(); } }, ms);
  }

  function hearts(n, x, y, name) {
    var fx = $('cr-fx');
    for (var i = 0; i < n && fx.childNodes.length < 14; i++) (function () {
      var el = document.createElement('div');
      el.className = 'cr-heart';
      el.style.left = (x + rand(-0.22, 0.22) * S) + 'px'; el.style.top = (y + rand(-0.12, 0.12) * S) + 'px';
      el.style.webkitAnimationDelay = el.style.animationDelay = (i * 0.08) + 's';
      el.innerHTML = ITEM_SVG[name || 'heart'];
      fx.appendChild(el);
      later(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1100 + i * 80);
    })();
  }
  function center() { return { x: me.x / 100 * W, y: me.y / 100 * H - S * 0.45 }; }

  // さわられたとき：あたま → なでなで / おなか → くすぐったい / なんども → 大よろこび
  function poke(py) {
    var c = center(), woke = me.sleep, t = now();
    touched();
    me.taps = me.taps.filter(function (x) { return t - x < 3; }); me.taps.push(t);
    add('mood', 2);
    if (APP.stage() === 0) { act('wobble'); hearts(1, c.x, c.y - S * 0.4); APP.speak('tap', 'care-bubble'); }
    else if (me.taps.length >= 5) { me.taps = []; face('happy', 2400); act('spin'); hearts(7, c.x, c.y - S * 0.3); say('わーい！'); SOUND.beep(600, 1400, 0.3, 'triangle', 0.15); }
    else if (woke) { face('happy'); act('hop'); say('いっしょに あそぼ！'); }
    else if (py > c.y + S * 0.08) { face('happy', 1600); act('wiggle'); hearts(1, c.x, c.y - S * 0.3); say(pick(['ぷにぷに♪', 'たのしい！', 'わーい！'])); }
    else { face('happy'); act('hop'); hearts(2, c.x, c.y - S * 0.4); if (Math.random() < 0.5) say('なでてくれて ありがと！'); else APP.speak('tap', 'care-bubble'); }
    grant('pet'); done();
  }
  // なでなで（ゆびで こする）
  function stroke(x, y) {
    touched();
    add('mood', 1);
    face(APP.stage() === 0 ? '' : 'happy', 1500); hearts(1, x, y - S * 0.12);
    if (!me.stroked) act('nuzzle');
    me.stroked = true;
    SOUND.beep(700 + Math.random() * 300, 1000, 0.08, 'sine', 0.08);
  }
  function done() { APP.save(); renderStats(); renderMsg(); renderChara(); }

  // ----- おねだり -----
  function setWish(id) {
    me.wish = id; var el = $('cr-wish');
    el.innerHTML = id ? ITEM_SVG[WISHES[id].icon] : '';
    el.className = 'cr-wish' + (id ? ' show' : '');
    renderMsg();
  }
  function grant(id) {
    if (me.wish !== id) return;
    setWish(null); me.nextWish = now() + rand(25, 45);
    add('mood', 10);
    var c = center(); hearts(8, c.x, c.y - S * 0.3);
    say('うれしいな〜！', 900);
  }
  function newWish() {
    var c = care();
    if (c.hunger < 60) setWish('food');
    else if (c.clean < 50) setWish('bath');
    else setWish(pick(['play', 'pet', 'play', 'pet', 'bath']));
  }

  // 1びょうに 1かい：あるく・ねる・おねだり
  function tick() {
    if (document.hidden) return;
    var t = now();
    if (++me.count % 30 === 0) { care(); renderStats(); renderSky(); }
    if (tool || tab === 'room' || t < me.busyUntil) return;
    if (me.sleep) return;
    var idle = t - me.last;
    if (idle > (isNight() ? 15 : NAP_AFTER)) { goSleep(); return; }
    if (APP.stage() === 0) { if (t > me.nextWalk) { act('wobble'); me.nextWalk = t + rand(4, 8); } return; }
    if (!me.wish && t > me.nextWish) { newWish(); return; }
    if (t > me.nextWalk) {
      me.nextWalk = t + rand(5, 10);
      var c = care();
      if (c.hunger < 30) act('sad'); else walk(rand(20, 80), rand(68, 94));
    }
  }
  function goSleep() {
    setWish(null);
    var bed = APP.stage() > 0 && room().put.bed, go = function () { if (me.last > me.sleepAsk) return; me.sleep = true; if (bed) { me.y = bed[1] - 7; place(300); $('cr-me').style.zIndex = Math.round(bed[1]) + 1; } act('sleep'); renderSky(); $('cr-zzz').className = 'cr-zzz show'; renderChara(); renderMsg(); };
    me.sleepAsk = now();
    if (bed) walk(bed[0], bed[1] + 1, go); else go();
  }

  // ===== お世話の 道具 =====
  function startTool(a) {
    if (tool && tool.act === a) { endTool(); touched(); return; }
    endTool(); touched();
    var c = care();
    if (a.cost) {
      if (c.hunger >= 99.5 && (!a.add.mood || c.mood >= 99.5)) {       // まんたんの ときは ポイントを つかわない
        face('happy'); act('wiggle'); say('おなか いっぱい！'); return;
      }
      if (APP.data().points < a.cost) {
        GAMES.modal('ポイントが たりないよ。<br><small>もんだいを といて ためよう！</small>', [{ label: 'わかった', main: true }]);
        return;
      }
    }
    var egg = APP.stage() === 0;
    tool = { act: a, x: W * 0.2, y: H * 0.8, bites: 0, foams: [], count: 0, busy: false };
    if (a.id === 'bath') { tool.icon = 'sponge'; tool.hint = 'スポンジで ごしごし こすろう！'; }
    else if (a.id === 'play') { tool.icon = 'ball'; tool.hint = 'ボールを なげて あげよう！（タッチでも OK）'; }
    else { tool.icon = a.item; tool.hint = egg ? 'たまごに ' + a.label + 'を あげよう！' : a.label + 'を ゆびで お口まで はこぼう！'; }
    walk(a.id === 'play' ? 68 : 58, 86);
    drawTool(); renderPanel(); renderMsg();
  }
  function drawTool() {
    var el = $('cr-tool');
    el.innerHTML = ITEM_SVG[tool.icon]; el.className = 'cr-tool show hint';
    moveTool(tool.x, tool.y, 0);
  }
  function moveTool(x, y, ms, size) {
    tool.x = x; tool.y = y;
    var el = $('cr-tool'), tr = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) scale(' + (size || 1) + ')';
    el.style.webkitTransition = ms ? '-webkit-transform ' + ms + 'ms ease-out' : 'none'; el.style.transition = ms ? 'transform ' + ms + 'ms ease-out' : 'none';
    el.style.webkitTransform = tr; el.style.transform = tr;
  }
  function endTool() {
    if (!tool) return;
    tool = null;
    $('cr-tool').className = 'cr-tool'; $('cr-foams').innerHTML = '';
    if (tab === 'care') renderPanel();
    renderMsg();
  }
  function useTool(x, y) {           // ゆびが うごいた
    touched();
    if (tool.busy) return;
    $('cr-tool').className = 'cr-tool show';
    moveTool(x, y, 0, tool.bites ? 1 - tool.bites * 0.25 : 1);
    var c = center(), over = Math.abs(x - c.x) < S * 0.36 && Math.abs(y - c.y) < S * 0.46;
    if (!over) return;
    if (tool.act.id === 'bath') wash(x, y, c);
    else if (tool.act.id !== 'play') bite();
  }

  // ごはん：3くちで たべる
  function bite() {
    var T = tool, a = T.act, t = now();
    if (T.lastBite && t - T.lastBite < 0.42) return;
    if (!T.bites) {
      if (a.cost && !APP.spend(a.cost)) { endTool(); return; }
      for (var k in a.add) add(k, a.add[k]);
      APP.save();
    }
    T.lastBite = t; T.bites++;
    face('happy', 1500); act('munch');
    SOUND.beep(320, 180, 0.09, 'square', 0.08);
    moveTool(T.x, T.y, 0, 1 - T.bites * 0.25);
    if (T.bites < 3) {
      // ゆびを とめて いても つづけて たべる
      later(function () { if (tool === T) { var c = center(); if (Math.abs(T.x - c.x) < S * 0.36 && Math.abs(T.y - c.y) < S * 0.46) bite(); } }, 450);
      return;
    }
    var c = center();
    endTool();
    hearts(4, c.x, c.y - S * 0.35); act('hop'); say(pick(a.line), 200);
    grant(a.id); if (a.id === 'snack') grant('food');
    done();
  }

  // おふろ：スポンジで あわあわ → シャワーで ながす
  function wash(x, y, c) {
    var T = tool, box = $('cr-foams'), i, f;
    var fx = (x - (c.x - S / 2)) / S * 100, fy = (y - (me.y / 100 * H - S * 0.94)) / S * 100;
    if (T.icon === 'sponge') {
      if (T.lx !== undefined && Math.pow(x - T.lx, 2) + Math.pow(y - T.ly, 2) < Math.pow(S * 0.1, 2)) return;
      T.lx = x; T.ly = y;
      f = document.createElement('span');
      f.className = 'cr-foam';
      f.style.left = fx + '%'; f.style.top = fy + '%';
      box.appendChild(f); T.foams.push({ el: f, x: fx, y: fy });
      face('happy', 1500); if (T.foams.length % 4 === 1) act('wiggle');
      SOUND.beep(500 + Math.random() * 500, 900, 0.07, 'sine', 0.09);
      if (T.foams.length >= FOAMS) {
        T.icon = 'shower'; T.hint = 'あわあわ！ シャワーで ながそう！';
        $('cr-tool').innerHTML = ITEM_SVG.shower; renderMsg(); say('さっぱり！');
      }
      return;
    }
    var before = T.foams.length;
    T.foams = T.foams.filter(function (o) {
      if (Math.abs(o.x - fx) > 24 || Math.abs(o.y - fy) > 28) return true;
      box.removeChild(o.el); return false;
    });
    if (T.foams.length < before) SOUND.beep(900, 500, 0.12, 'sine', 0.08);
    if (T.foams.length) return;
    endTool(); add('clean', 100);
    hearts(6, c.x, c.y - S * 0.2, 'bubble'); face('happy', 2200); act('hop'); say('ぴかぴか だよ！');
    SOUND.levelup(); grant('bath'); done();
  }

  // ボールなげ：はなすと とんでいく → うけとって なげかえす
  function throwBall() {
    var T = tool, c = center();
    if (T.busy) return;
    T.busy = true;
    $('cr-tool').className = 'cr-tool show';
    moveTool(c.x + (APP.stage() ? 0 : S * 0.1), c.y - S * 0.2, 420);
    SOUND.beep(300, 800, 0.25, 'sine', 0.12);
    later(function () {
      if (tool !== T) return;
      T.count++;
      face('happy', 1600); act(APP.stage() ? 'hop' : 'wobble'); hearts(2, c.x, c.y - S * 0.35);
      SOUND.beep(700, 1100, 0.12, 'triangle', 0.16);
      add('mood', 5); if (T.count === RALLY) add('hunger', -5);
      APP.save(); renderStats();
      if (T.count >= RALLY) { later(function () { if (tool === T) endTool(); say(pick(['たのしい！', 'もっと あそぼ！', 'わーい！'])); act('spin'); hearts(4, c.x, c.y - S * 0.3); grant('play'); done(); }, 450); return; }
      later(function () {
        if (tool !== T) return;
        moveTool(W * rand(0.12, 0.34), H * rand(0.6, 0.86), 480);
        later(function () { if (tool === T) { T.busy = false; T.hint = 'ナイス！ あと ' + (RALLY - T.count) + 'かい！'; $('cr-tool').className = 'cr-tool show hint'; renderMsg(); } }, 480);
      }, 380);
    }, 420);
  }

  // かぐを タッチ：そこへ いって あそぶ
  function useFurniture(id) {
    var f = find(FURNITURE, id), p = room().put[id];
    touched();
    if (f.use === 'light') { room().light = !room().light; APP.save(); SOUND.tap(); renderRoom(); return; }
    if (APP.stage() === 0) { act('wobble'); return; }
    walk(p[0], p[1] + 2, function () {
      if (f.use === 'sleep') { me.last = now() - 999; goSleep(); return; }
      face('happy', 2200); act(f.use === 'rocket' ? 'fly' : f.use === 'music' ? 'wiggle' : 'hop');
      var c = center(); hearts(3, c.x, c.y - S * 0.35);
      if (f.use === 'music') [523, 587, 659, 784, 659, 784, 1046].forEach(function (n, i) { later(function () { SOUND.beep(n, n, 0.2, 'triangle', 0.2); }, i * 170); });
      else if (f.use === 'rocket') SOUND.beep(150, 1200, 0.9, 'sawtooth', 0.08);
      else SOUND.beep(500, 900, 0.15, 'triangle', 0.15);
      if (f.use !== 'music') say(pick(['たのしい！', 'わーい！']), 300);
    });
  }

  // ===== へやを さわる =====
  function bindRoom(el) {
    var g = null;
    function up(n, attr) { while (n && n !== el) { if (n.getAttribute && n.getAttribute(attr)) return n; n = n.parentNode; } return null; }
    function pos(p) { var r = el.getBoundingClientRect(); return { x: p.clientX - r.left, y: p.clientY - r.top }; }
    function start(p, target) {
      p = pos(p); g = { x: p.x, y: p.y, lx: p.x, ly: p.y, path: 0, moved: false };
      if (tool) { g.kind = 'tool'; if (!tool.busy) useTool(p.x, p.y); return; }
      var f = up(target, 'data-f'), n = target;
      while (n && n !== el && n.id !== 'cr-me') n = n.parentNode;
      if (f) {
        g.kind = 'fur'; g.id = f.getAttribute('data-f'); g.el = f;
        var q = room().put[g.id]; g.dx = q[0] / 100 * W - p.x; g.dy = q[1] / 100 * H - p.y;
      } else g.kind = n && n !== el ? 'me' : 'floor';
      me.stroked = false;
    }
    function move(p) {
      if (!g) return;
      p = pos(p);
      var d = Math.sqrt(Math.pow(p.x - g.lx, 2) + Math.pow(p.y - g.ly, 2));
      g.lx = p.x; g.ly = p.y; g.path += d;
      if (g.path > 12) g.moved = true;
      if (g.kind === 'tool') { if (tool && !tool.busy) useTool(p.x, p.y); return; }
      if (g.kind === 'fur' && tab === 'room' && g.moved) {
        g.px = Math.max(6, Math.min(94, (p.x + g.dx) / W * 100)); g.py = Math.max(58, Math.min(99, (p.y + g.dy) / H * 100));
        var q = room().put[g.id], tr = 'translate(' + (g.px - q[0]) / 100 * W + 'px,' + (g.py - q[1]) / 100 * H + 'px)';
        g.el.style.webkitTransform = tr; g.el.style.transform = tr;
        return;
      }
      if (g.kind === 'me' && tab !== 'room') {
        var c = center();
        g.rub = (g.rub || 0) + d;
        if (g.rub > S * 0.35 && Math.abs(p.x - c.x) < S * 0.5 && Math.abs(p.y - c.y) < S * 0.6) { g.rub = 0; stroke(p.x, p.y); }
      }
    }
    function end() {
      var o = g; g = null;
      if (!o) return;
      if (o.kind === 'tool') { if (tool && tool.act.id === 'play') throwBall(); return; }
      if (o.kind === 'fur') {
        if (tab === 'room') { if (o.px !== undefined) { room().put[o.id] = [Math.round(o.px * 10) / 10, Math.round(o.py * 10) / 10]; APP.save(); SOUND.tap(); renderRoom(); } }
        else if (!o.moved) useFurniture(o.id);
      } else if (tab === 'room') return;
      else if (o.kind === 'me') {
        if (!o.moved) poke(o.y);
        else if (me.stroked) { say(APP.stage() ? pick(['なでてくれて ありがと！', 'うれしいな〜！']) : '……'); grant('pet'); done(); }
      } else if (!o.moved && APP.stage() > 0) { touched(); me.nextWalk = now() + 8; walk(o.x / W * 100, Math.max(o.y / H * 100, 68)); }
    }
    function off() { if (g && g.kind === 'fur') renderRoom(); g = null; }
    el.addEventListener('touchstart', function (e) { e.preventDefault(); if (e.touches.length === 1) start(e.touches[0], e.target); }, false);
    el.addEventListener('touchmove', function (e) { e.preventDefault(); move(e.touches[0]); }, false);
    el.addEventListener('touchend', function (e) { e.preventDefault(); if (!e.touches.length) end(); }, false);
    el.addEventListener('touchcancel', off, false);
    el.addEventListener('mousedown', function (e) { start(e, e.target); }, false);
    el.addEventListener('mousemove', function (e) { move(e); }, false);
    el.addEventListener('mouseup', end, false);
    el.addEventListener('mouseleave', end, false);
  }

  // ===== もようがえ =====
  function onRoomItem(kind, id) {
    var R = room(), x = find(kind === 'wall' ? WALLS : kind === 'floor' ? FLOORS : FURNITURE, id);
    function use(first) {
      if (kind !== 'fur') R[kind] = id;
      else if (R.put[id] && !first) delete R.put[id];
      else R.put[id] = [Math.round(rand(22, 78)), x.flat ? 90 : Math.round(rand(68, 84))];
      APP.save(); renderRoom(); renderPanel(); GAMES.refreshPoints();
    }
    if (R.owned.indexOf(id) >= 0) { SOUND.beep(880, 1320, 0.12, 'triangle', 0.2); use(); return; }
    SOUND.tap();
    var have = APP.data().points;
    if (have < x.price) {
      GAMES.modal('ポイントが たりないよ。<br>あと <b>★' + (x.price - have) + '</b>', [{ label: 'わかった', main: true }]);
      return;
    }
    GAMES.modal('<b>★' + x.price + '</b> で<br>「' + x.name + '」を かう？', [{ label: 'やめる' }, { label: 'かう！', main: true, fn: function () {
      if (!APP.spend(x.price)) return;
      R.owned.push(id); SOUND.levelup(); use(true);
      face('happy', 2400); act('hop'); say('わーい！', 300);
    } }]);
  }

  function onAccessory(a) {
    var d = APP.data();
    var owned = d.owned.indexOf(a.id) >= 0;
    if (owned) {
      if (d.wear[a.slot] === a.id) delete d.wear[a.slot];
      else d.wear[a.slot] = a.id;
      APP.save();
      SOUND.beep(880, 1320, 0.12, 'triangle', 0.2);
      renderChara(true); renderPanel();
      if (d.wear[a.slot] === a.id) { face('happy'); act('hop'); say('にあう？', 250); }
      return;
    }
    if (d.points < a.price) {
      GAMES.modal('ポイントが たりないよ。<br>あと <b>★' + (a.price - d.points) + '</b>', [{ label: 'わかった', main: true }]);
      return;
    }
    GAMES.modal('<b>★' + a.price + '</b> で<br>「' + a.name + '」を かう？', [
      { label: 'やめる' },
      { label: 'かう！', main: true, fn: function () {
        if (!APP.spend(a.price)) return;
        d.owned.push(a.id);
        d.wear[a.slot] = a.id;
        APP.save();
        SOUND.levelup();
        renderChara(true); renderPanel(); renderStats();
        face('happy', 2400); act('hop'); say('ありがとう！ にあう？', 400);
      } }
    ]);
  }

  function onPanel(e) {
    var b = e.target, keys = ['act', 'acc', 'fur', 'wall', 'floor'], k, i;
    while (b && b !== this) {
      for (i = 0; i < keys.length; i++) {
        k = b.getAttribute('data-' + keys[i]);
        if (!k) continue;
        if (keys[i] === 'act') { SOUND.tap(); startTool(find(ACTIONS, k)); }
        else if (keys[i] === 'acc') { var acc = findAccessory(k); if (acc) { SOUND.tap(); touched(); onAccessory(acc); } }
        else onRoomItem(keys[i], k);
        return;
      }
      b = b.parentNode;
    }
  }

  GAMES.register({
    id: 'care',
    name: 'ぷにまるの おせわ',
    desc: 'なでたり、ごはんや おふろ、もようがえも できるよ',
    cost: 0,
    costText: 'はいるのは むりょう',
    icon: function () { return ITEM_SVG.heart; },
    start: function (el) {
      var t = now();
      area = el; tab = 'care'; tool = null; facing = '';
      me = { x: 50, y: 86, face: '', sleep: false, last: t, taps: [], wish: null, nextWish: t + 6, nextWalk: t + 4, busyUntil: 0, count: 0, sleepAsk: 0 };
      build();
      care(); room(); APP.save();
      measure(); renderRoom(); renderChara(true); renderStats(); renderPanel(); renderMsg();
      timer = setInterval(function () { if (area) tick(); }, 1000);
      if (isNight()) goSleep();
      else later(function () { APP.speak('tap', 'care-bubble'); face('happy'); act('hop'); }, 400);
    },
    resize: function () { if (area) { endTool(); measure(); renderRoom(); } },
    stop: function () {
      clearInterval(timer);
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      if (me) { clearTimeout(me.faceTimer); clearTimeout(me.walkTimer); }
      timers = []; area = null; tool = null;
    }
  });
})();
