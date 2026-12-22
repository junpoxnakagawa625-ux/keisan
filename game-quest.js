/*
 * ぷにまるクエスト
 *   ダンジョンを たんけんして かぎを みつけ、ボスと たたかう ゲームです。
 *   あるくのは やじるし、または ちずを タッチ。モンスターは こちらが あるいた ときだけ うごきます。
 *   せいかい → ぷにまるの こうげき / まちがい → ハートが 1つ へる
 *   ボスに かつと ポイントが もらえて、つぎの ボスへ すすめます。
 *   ポイントで あたらしい ぶきを かうと、こうげきが つよく なります。
 */
(function () {
  'use strict';

  // ===== 設定 =====
  var HEARTS = 5;                 // ハートの数
  var COMBO_NEED = 3;             // 何回 れんぞくで せいかいすると 1.5ばいに なるか
  var LOOP_HP = 1.8;              // 10たい たおしたあと、2しゅうめの HP は 何ばいか
  var WRONG_PENALTY = 5;          // まちがえると へる ポイント
  var GAUGE_MAX = 4;              // 何回 せいかいすると ひっさつわざが つかえるか
  var SKILL_POWER = 2.5;          // ひっさつわざは ぶきの 何ばいか
  var MOVE_EVERY = 3;             // 何もんに 1かい ボスが とくいわざを だすか

  // ぶき（power = 1回の こうげきの つよさ）
  var WEAPONS = [
    { id: 'stick',  name: 'きのぼう',       power: 5,  price: 0,    color: '#a0703c' },
    { id: 'copper', name: 'どうの けん',     power: 10, price: 200,  color: '#d08a4a' },
    { id: 'iron',   name: 'てつの けん',     power: 16, price: 600,  color: '#9aa7b4' },
    { id: 'staff',  name: 'まほうの つえ',   power: 25, price: 1200, color: '#9b6bff' },
    { id: 'fire',   name: 'ほのおの けん',   power: 40, price: 2500, color: '#ff5a36' },
    { id: 'hero',   name: 'ひかりの けん',   power: 60, price: 5000, color: '#ffd23f' }
  ];

  // ボスの 絵（200×200 の 中に かきます）
  function eyes(y, color, angry) {
    var s = '<circle cx="78" cy="' + y + '" r="11" fill="#fff"/><circle cx="122" cy="' + y + '" r="11" fill="#fff"/>' +
      '<circle cx="80" cy="' + (y + 2) + '" r="6" fill="' + (color || '#222') + '"/><circle cx="120" cy="' + (y + 2) + '" r="6" fill="' + (color || '#222') + '"/>';
    if (angry) s += '<path d="M64 ' + (y - 16) + ' L92 ' + (y - 8) + ' M136 ' + (y - 16) + ' L108 ' + (y - 8) + '" stroke="#222" stroke-width="5" stroke-linecap="round"/>';
    return s;
  }
  var BOSSES = [
    { name: 'ころころいし', hp: 30, svg: '<ellipse cx="100" cy="120" rx="70" ry="60" fill="#9e9e9e" stroke="#616161" stroke-width="5"/><path d="M60 90 L75 100 M140 140 L120 150" stroke="#757575" stroke-width="4"/>' + eyes(112, '#222', true) + '<path d="M85 145 Q100 135 115 145" stroke="#222" stroke-width="5" fill="none"/>' },
    { name: 'いたずらコウモリ', hp: 50, svg: '<path d="M100 100 L20 60 L40 100 L10 120 L60 120 Z M100 100 L180 60 L160 100 L190 120 L140 120 Z" fill="#6a4c93"/><circle cx="100" cy="110" r="45" fill="#7e57c2"/><path d="M70 72 L78 50 L90 70 M130 72 L122 50 L110 70" fill="#7e57c2"/>' + eyes(105, '#d81b60', true) + '<path d="M88 132 L94 140 L100 132 L106 140 L112 132" stroke="#fff" stroke-width="3" fill="none"/>' },
    { name: 'もりのクマ', hp: 80, svg: '<circle cx="50" cy="55" r="24" fill="#8d6e63"/><circle cx="150" cy="55" r="24" fill="#8d6e63"/><circle cx="50" cy="55" r="12" fill="#d7a98c"/><circle cx="150" cy="55" r="12" fill="#d7a98c"/><circle cx="100" cy="115" r="72" fill="#8d6e63"/>' + eyes(100, '#222', true) + '<ellipse cx="100" cy="140" rx="30" ry="22" fill="#d7a98c"/><ellipse cx="100" cy="130" rx="10" ry="7" fill="#3e2723"/>' },
    { name: 'こおりのペンギン', hp: 120, svg: '<ellipse cx="100" cy="115" rx="62" ry="78" fill="#283593"/><ellipse cx="100" cy="130" rx="42" ry="58" fill="#e3f2fd"/>' + eyes(85, '#222', true) + '<path d="M90 102 L110 102 L100 116 Z" fill="#ffa000"/><path d="M60 40 L72 18 L84 38 L100 12 L116 38 L128 18 L140 40 Z" fill="#81d4fa" stroke="#29b6f6" stroke-width="3"/>' },
    { name: 'かみなりぐも', hp: 170, svg: '<circle cx="65" cy="95" r="40" fill="#546e7a"/><circle cx="110" cy="75" r="50" fill="#546e7a"/><circle cx="145" cy="105" r="38" fill="#546e7a"/><rect x="40" y="100" width="130" height="40" rx="20" fill="#546e7a"/>' + eyes(100, '#ffeb3b', true) + '<path d="M95 140 L80 175 L100 170 L88 198 L125 158 L104 162 L115 140 Z" fill="#ffeb3b" stroke="#f9a825" stroke-width="3"/>' },
    { name: 'さばくのサソリ', hp: 230, svg: '<path d="M140 120 Q190 100 175 50 Q170 30 150 40" stroke="#e65100" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M142 30 L160 42 L144 50 Z" fill="#bf360c"/><ellipse cx="100" cy="130" rx="60" ry="42" fill="#fb8c00"/><path d="M45 110 Q15 90 25 70 L40 85 L50 70 Q60 95 55 112" fill="#ef6c00"/><path d="M155 110 Q185 90 175 70 L160 85 L150 70 Q140 95 145 112" fill="#ef6c00"/>' + eyes(122, '#222', true) },
    { name: 'ほのおのトカゲ', hp: 300, svg: '<path d="M70 60 Q60 20 85 30 Q90 0 105 25 Q120 5 125 35 Q145 25 135 60 Z" fill="#ffca28"/><ellipse cx="100" cy="120" rx="66" ry="62" fill="#e53935"/><path d="M160 150 Q195 160 190 120" stroke="#e53935" stroke-width="14" fill="none" stroke-linecap="round"/>' + eyes(105, '#ffeb3b', true) + '<path d="M70 145 Q100 160 130 145" stroke="#7f0000" stroke-width="5" fill="none"/><path d="M80 146 L86 154 L92 148 M108 148 L114 154 L120 146" stroke="#fff" stroke-width="3" fill="none"/>' },
    { name: 'うみの タコだいおう', hp: 400, svg: '<path d="M50 140 Q30 190 55 185 Q60 160 75 150 M85 150 Q80 195 100 190 Q100 165 105 150 M115 150 Q120 195 140 188 Q130 160 130 148 M140 140 Q175 185 160 190 Q150 170 140 152" stroke="#ec407a" stroke-width="16" fill="none" stroke-linecap="round"/><ellipse cx="100" cy="100" rx="62" ry="58" fill="#f06292"/><circle cx="70" cy="70" r="7" fill="#f8bbd0"/><circle cx="130" cy="78" r="5" fill="#f8bbd0"/>' + eyes(100, '#222', true) + '<ellipse cx="100" cy="132" rx="10" ry="8" fill="#ad1457"/><path d="M68 45 L74 25 L88 40 L100 18 L112 40 L126 25 L132 45 Z" fill="#ffd23f" stroke="#c99a00" stroke-width="3"/>' },
    { name: 'よるの まおう', hp: 520, svg: '<path d="M30 190 L55 90 Q100 60 145 90 L170 190 Z" fill="#311b92"/><path d="M55 92 L100 190 L145 92" fill="#512da8"/><circle cx="100" cy="85" r="42" fill="#7e57c2"/><path d="M66 60 Q50 30 62 14 Q70 40 82 50 M134 60 Q150 30 138 14 Q130 40 118 50" fill="#ffd54f" stroke="#ffb300" stroke-width="3"/>' + eyes(82, '#ff1744', true) + '<path d="M84 108 L92 102 L100 108 L108 102 L116 108" stroke="#fff" stroke-width="4" fill="none"/>' },
    { name: 'でんせつの ドラゴン', hp: 700, svg: '<path d="M60 90 L5 40 L25 95 L0 110 L50 120 Z M140 90 L195 40 L175 95 L200 110 L150 120 Z" fill="#2e7d32"/><ellipse cx="100" cy="120" rx="62" ry="66" fill="#43a047"/><ellipse cx="100" cy="150" rx="34" ry="30" fill="#c5e1a5"/><path d="M66 70 L56 30 L82 58 M134 70 L144 30 L118 58" fill="#fff8e1" stroke="#bdb38a" stroke-width="3"/>' + eyes(100, '#ff6f00', true) + '<ellipse cx="88" cy="140" rx="4" ry="3" fill="#1b5e20"/><ellipse cx="112" cy="140" rx="4" ry="3" fill="#1b5e20"/><path d="M78 160 L86 168 L94 160 L100 168 L106 160 L114 168 L122 160" stroke="#fff" stroke-width="3" fill="none"/>' }
  ];

  function weaponSvg(w) {
    if (w.id === 'stick') return '<svg viewBox="0 0 100 100"><path d="M20 85 L80 20" stroke="' + w.color + '" stroke-width="12" stroke-linecap="round"/><circle cx="58" cy="44" r="5" fill="#6d4c2f"/></svg>';
    if (w.id === 'staff') return '<svg viewBox="0 0 100 100"><path d="M22 90 L70 30" stroke="#8d6e63" stroke-width="9" stroke-linecap="round"/><circle cx="74" cy="25" r="15" fill="' + w.color + '" stroke="#fff" stroke-width="4"/></svg>';
    return '<svg viewBox="0 0 100 100"><path d="M30 70 L82 18 L86 14 L84 22 L36 76 Z" fill="' + w.color + '" stroke="#555" stroke-width="3"/><path d="M20 62 L44 86" stroke="#6d4c2f" stroke-width="8" stroke-linecap="round"/><path d="M14 92 L32 74" stroke="#6d4c2f" stroke-width="9" stroke-linecap="round"/>' +
      (w.id === 'fire' ? '<path d="M70 18 Q80 0 90 12 Q98 4 96 24" fill="#ffca28"/>' : '') +
      (w.id === 'hero' ? '<path d="M70 8 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" fill="#fff59d"/>' : '') + '</svg>';
  }
  function findWeapon(id) { for (var i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].id === id) return WEAPONS[i]; return WEAPONS[0]; }

  var area = null, battle = null, timers = [];
  function $(id) { return document.getElementById(id); }
  function clearTimers() { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(function () { if (area) fn(); }, ms)); }

  // ===== データ =====
  function q() {
    var d = APP.data();
    if (!d.quest) d.quest = { boss: 0, weapon: 'stick', owned: ['stick'], wins: 0 };
    return d.quest;
  }
  // n ばんめの ボス（10たいで 1しゅう。2しゅうめからは つよく なる）
  function bossInfo(n) {
    var b = BOSSES[n % BOSSES.length], loop = Math.floor(n / BOSSES.length);
    var hp = Math.round(b.hp * Math.pow(LOOP_HP, loop));
    return { svg: b.svg, name: (loop ? 'つよい ' : '') + b.name + (loop > 1 ? ' ' + (loop + 1) : ''), hp: hp,
      reward: 20 + (n % BOSSES.length) * 10 + loop * 50, num: n + 1 };
  }
  function problemGrade() { var d = APP.data(); return d.tab || +APP.grade(); }

  // ===== メニュー（ボスえらび・ぶき屋） =====
  function showMenu() {
    clearTimers(); closeView(); MUSIC.stop();
    battle = null; run = null;
    var Q = q(), b = bossInfo(Q.boss), w = findWeapon(Q.weapon);
    var html = '<div class="q-menu">' +
      '<div class="q-boss-card">' +
        '<div class="q-stage">ステージ ' + b.num + '</div>' +
        '<div class="q-boss-pic">' + '<svg viewBox="0 0 200 200">' + b.svg + '</svg></div>' +
        '<div class="q-boss-name">' + b.name + '</div>' +
        '<div class="q-boss-info">HP ' + b.hp + '　かつと ★' + b.reward + '</div>' +
        '<button class="q-fight" id="q-dungeon">ダンジョンへ！</button>' +
        '<button class="q-direct" id="q-fight">すぐ ボスと たたかう</button>' +
        '<div class="q-note">' + problemGrade() + 'ねんせいの もんだいで たたかうよ</div>' +
      '</div>' +
      '<div class="q-shop"><div class="q-shop-title">ぶきや　<small>いまの ぶき：' + w.name + '（つよさ ' + w.power + '）</small></div><div class="q-weapons">';
    WEAPONS.forEach(function (x) {
      var owned = Q.owned.indexOf(x.id) >= 0, eq = Q.weapon === x.id;
      html += '<button class="q-weapon' + (eq ? ' eq' : '') + '" data-w="' + x.id + '"><span class="qw-icon">' + weaponSvg(x) + '</span>' +
        '<span class="qw-name">' + x.name + '<br><small>つよさ ' + x.power + '</small></span>' +
        '<span class="qw-state">' + (eq ? 'そうび中' : owned ? 'そうびする' : '★' + x.price) + '</span></button>';
    });
    html += '</div><div class="q-wins">たおした ボス：' + Q.wins + 'たい</div></div></div>';
    area.innerHTML = html;
    $('q-fight').addEventListener('click', function () { SOUND.tap(); startBoss(); }, false);
    $('q-dungeon').addEventListener('click', function () { SOUND.tap(); startDungeon(); }, false);
    area.querySelector('.q-weapons').addEventListener('click', onWeapon, false);
  }

  function onWeapon(e) {
    var b = e.target;
    while (b && b !== this && !b.getAttribute('data-w')) b = b.parentNode;
    if (!b || b === this) return;
    SOUND.tap();
    var Q = q(), w = findWeapon(b.getAttribute('data-w'));
    if (Q.owned.indexOf(w.id) >= 0) { Q.weapon = w.id; APP.save(); showMenu(); return; }
    var have = APP.data().points;
    if (have < w.price) {
      GAMES.modal('ポイントが たりないよ。<br>あと <b>★' + (w.price - have) + '</b><br><small>もんだいを といて ためよう！</small>', [{ label: 'わかった', main: true }]);
      return;
    }
    GAMES.modal('<b>★' + w.price + '</b> で<br>「' + w.name + '」を かう？', [{ label: 'やめる' }, { label: 'かう！', main: true, fn: function () {
      if (!APP.spend(w.price)) return;
      Q.owned.push(w.id); Q.weapon = w.id; APP.save();
      SOUND.levelup(); GAMES.refreshPoints(); showMenu();
    } }]);
  }

  // ===== えらぶ こたえを つくる =====
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function fmtM(m) { var s = String(m / 1000); return s; }
  function choiceText(a) {
    if (a.type === 'num') return fmtM(a.m);
    if (a.type === 'rem') return a.q + ' あまり ' + a.r;
    if (a.n % a.d === 0) return String(a.n / a.d);
    if (a.n > a.d) return Math.floor(a.n / a.d) + '[' + (a.n % a.d) + '/' + a.d + ']';
    return '[' + a.n + '/' + a.d + ']';
  }
  function makeChoices(ans, text) {
    var dv = /÷ (\d+)$/.exec(text || ''), divisor = dv ? +dv[1] : 99;
    var cands = [], i;
    if (ans.type === 'num') {
      var m = ans.m, step = m % 1000 === 0 ? 1000 : m % 100 === 0 ? 100 : m % 10 === 0 ? 10 : 1;
      var offs = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5, 11, -11];
      for (i = 0; i < offs.length; i++) cands.push({ type: 'num', m: m + offs[i] * step });
      if (step < 1000 || m >= 10000) { cands.push({ type: 'num', m: m * 10 }); if (m % 10 === 0) cands.push({ type: 'num', m: m / 10 }); }
      cands = cands.filter(function (c) { return c.m >= 0 && c.m !== m; });
    } else if (ans.type === 'rem') {
      var list = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [2, 0], [0, 2]];
      for (i = 0; i < list.length; i++) {
        var qq = ans.q + list[i][0], r = ans.r + list[i][1];
        if (qq >= 0 && r >= 1 && r < divisor) cands.push({ type: 'rem', q: qq, r: r });
      }
    } else {
      var fl = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [ans.d - ans.n, 0]];
      for (i = 0; i < fl.length; i++) {
        var n = ans.n + fl[i][0], d = ans.d + fl[i][1];
        if (n < 1 || d < 2) continue;
        var g = gcd(n, d);
        cands.push({ type: 'frac', n: n / g, d: d / g });
      }
      cands.push({ type: 'frac', n: ans.d, d: ans.n });
      cands = cands.filter(function (c) { return c.n * ans.d !== ans.n * c.d && c.d > 1; });
    }
    // かさならないように 3つ えらぶ
    var out = [], seen = {};
    seen[choiceText(ans)] = 1;
    while (cands.length && out.length < 3) {
      var c = cands.splice(Math.floor(Math.random() * Math.min(cands.length, 6)), 1)[0];
      var t = choiceText(c);
      if (!seen[t]) { seen[t] = 1; out.push(t); }
    }
    var k = 7;
    while (out.length < 3) {   // ねんのため
      var t2 = String(+fmtM(ans.m || 0) + k++);
      if (!seen[t2]) { seen[t2] = 1; out.push(t2); }
    }
    var right = choiceText(ans);
    out.push(right);
    for (i = out.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tt = out[i]; out[i] = out[j]; out[j] = tt; }
    return { list: out, right: right };
  }

  // ===== 音楽（おんがく） =====
  // 音のファイルは 使わず、その場で 音を 作ります。クエストの 中だけで なります。
  // 1文字ぶん = 8分音ぷ。「-」は のばす、「.」は おやすみ
  var SONGS = {
    dungeon: { bpm: 96, vol: 0.05, type: 'triangle',
      lead: 'A4 - C5 E5 - D5 C5 - B4 - G4 - - . . . A4 - C5 F5 - E5 D5 - E5 - - - - . . . ' +
            'F5 - E5 D5 - C5 D5 - E5 - C5 - A4 - . . D5 - C5 B4 - G4 B4 - A4 - - - - . . .',
      bass: 'A2 - - - E3 - - - G2 - - - D3 - - - F2 - - - C3 - - - E2 - - - B2 - - - ' +
            'D3 - - - A2 - - - A2 - - - E3 - - - G2 - - - D3 - - - A2 - - - E2 - - -' },
    battle: { bpm: 144, vol: 0.035, type: 'square',
      lead: 'D5 . D5 F5 - E5 D5 - C5 - A4 . C5 D5 - . D5 . D5 F5 - G5 A5 - G5 - F5 - E5 - . . ' +
            'F5 - A5 - G5 F5 E5 - D5 - F5 - E5 D5 C5 - A#4 - D5 - C5 - E5 - D5 - - - . D5 E5 F5',
      bass: 'D3 D3 A2 D3 D3 D3 A2 D3 C3 C3 G2 C3 A2 A2 E3 A2 D3 D3 A2 D3 A#2 A#2 F3 A#2 C3 C3 G2 C3 A2 A2 C#3 E3 ' +
            'F2 F2 C3 F2 C3 C3 G2 C3 D3 D3 A2 D3 A2 A2 E3 A2 A#2 A#2 F3 A#2 C3 C3 G2 C3 D3 D3 A2 D3 D3 A2 D3 D3' },
    pinch: { bpm: 172, vol: 0.035, type: 'square',
      lead: 'E5 E5 . E5 G5 - F#5 E5 D5 D5 . D5 F#5 - E5 D5 E5 E5 . E5 B5 - A5 G5 F#5 - G5 - A5 - B5 - ' +
            'C6 - B5 A5 G5 - A5 - B5 - A5 G5 F#5 - G5 - A5 - G5 F#5 E5 - D#5 - E5 - . E5 F#5 - D#5 -',
      bass: 'E3 E3 E3 E3 E3 E3 B2 B2 D3 D3 D3 D3 D3 D3 A2 A2 E3 E3 E3 E3 E3 E3 B2 B2 B2 B2 B2 B2 B2 B2 D#3 D#3 ' +
            'C3 C3 C3 C3 C3 C3 G2 G2 G2 G2 G2 G2 D3 D3 D3 D3 A2 A2 A2 A2 A2 A2 B2 B2 E3 E3 E3 E3 E3 E3 B2 B2' }
  };
  var MUSIC = (function () {
    var ctx = null, out = null, timer = null, song = null, name = '', step = 0, nextT = 0;
    var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    function freq(t) {
      var sharp = t.charAt(1) === '#' ? 1 : 0, oct = +t.charAt(1 + sharp);
      return 440 * Math.pow(2, (SEMI[t.charAt(0)] + sharp + (oct + 1) * 12 - 69) / 12);
    }
    function prepare(s) { if (!s.L) { s.L = s.lead.split(' '); s.B = s.bass.split(' '); } }
    function note(list, i, t, len, type, vol) {
      var k = list[i % list.length];
      if (k === '-' || k === '.') return;
      var n = 1;
      while (n < 8 && list[(i + n) % list.length] === '-') n++;
      var o = ctx.createOscillator(), g = ctx.createGain(), end = t + len * n * 0.92;
      o.type = type; o.frequency.setValueAtTime(freq(k), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(g); g.connect(out); o.start(t); o.stop(end + 0.03);
    }
    // すこし先の 音まで よやくしておく（画面が いそがしくても 音が みだれない）
    function tick() {
      if (!song || !ctx) return;
      try {
        var len = 30 / song.bpm;
        if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
        while (nextT < ctx.currentTime + 0.4) {
          note(song.L, step, nextT, len, song.type, song.vol);
          note(song.B, step, nextT, len, 'triangle', song.vol * 1.7);
          nextT += len; step++;
        }
      } catch (e) {}
    }
    function halt() {
      clearInterval(timer); timer = null;
      if (out) { try { out.disconnect(); } catch (e) {} out = null; }   // よやくした 音も すぐ けす
    }
    function begin() {
      halt();
      if (!song || !SOUND.isOn() || document.hidden) return;
      try {
        if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); }
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
        out = ctx.createGain(); out.connect(ctx.destination);
        nextT = ctx.currentTime + 0.1;
        timer = setInterval(tick, 150);
      } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) halt(); else begin(); }, false);
    return {
      play: function (n) { if (n === name) return; name = n; song = SONGS[n]; prepare(song); step = 0; begin(); },
      stop: function () {
        name = ''; song = null; halt();
        if (ctx && ctx.suspend) { try { ctx.suspend(); } catch (e) {} }
      }
    };
  })();

  // ===== ひっさつわざ（キャラごと） =====
  var DROP = '<path d="M50 8 Q84 52 84 66 A34 30 0 0 1 16 66 Q16 52 50 8 Z" fill="#4fc3f7" stroke="#0288d1" stroke-width="5"/>';
  var SKILLS = {
    puni:     { name: 'ぷにぷに スプラッシュ', bg: '#b3e5fc', svg: DROP },
    puniryu:  { name: 'アクア ウェーブ', bg: '#b3e5fc', svg: DROP },
    pokka:    { name: 'ほのおの うずまき', bg: '#ffccbc', svg: '<path d="M50 5 Q60 30 78 40 Q98 95 50 95 Q2 95 22 45 Q34 55 36 62 Q38 30 50 5 Z" fill="#ff7043" stroke="#d84315" stroke-width="4"/><path d="M50 50 Q70 88 50 90 Q30 88 50 50 Z" fill="#ffeb3b"/>' },
    moririn:  { name: 'はっぱの あらし', bg: '#dcedc8', svg: '<path d="M10 90 Q0 20 90 10 Q95 90 10 90 Z" fill="#8bc34a" stroke="#558b2f" stroke-width="5"/><path d="M12 88 L70 30" stroke="#558b2f" stroke-width="5"/>' },
    kirara:   { name: 'スター シュート', bg: '#fff9c4', svg: '<path d="M50 5 L63 36 L96 39 L71 61 L79 94 L50 76 L21 94 L29 61 L4 39 L37 36 Z" fill="#ffd54f" stroke="#ff8f00" stroke-width="5"/>' },
    fuwarin:  { name: 'おばけ パレード', bg: '#e1dcff', svg: '<path d="M15 90 V48 A35 38 0 0 1 85 48 V90 L68 78 L50 92 L32 78 Z" fill="#fff" stroke="#9575cd" stroke-width="5"/><circle cx="38" cy="48" r="6" fill="#4527a0"/><circle cx="62" cy="48" r="6" fill="#4527a0"/>' },
    takocchi: { name: 'うずしお アタック', bg: '#f8d3e2', svg: '<path d="M50 50 Q60 36 70 50 Q74 76 46 76 Q16 72 20 42 Q28 10 60 14 Q96 22 92 60" fill="none" stroke="#ec407a" stroke-width="13" stroke-linecap="round"/>' }
  };
  function skill() { return SKILLS[APP.data().current] || SKILLS.puniryu; }

  // ===== ボスの とくいわざ =====
  // charge: まちがえると ハート2つ / shield: つぎの こうげきを ふせぐ / steal: まちがえると ゲージが へる / heal: まちがえると かいふく
  var MOVES = [
    { charge: 'ころがる じゅんびを している！' },
    { steal: 'ゲージを ねらって いる！' },
    { charge: 'ちからを ためて いる！' },
    { shield: 'こおりの よろいを きた！' },
    { steal: 'ビリビリで ゲージを ねらう！', charge: 'かみなりを おとす つもりだ！' },
    { shield: 'すなの なかに もぐった！' },
    { charge: 'ほのおを すいこんで いる！' },
    { heal: 'おべんとうを だした！', steal: 'すみで ゲージを ねらう！' },
    { shield: 'やみの マントに かくれた！', charge: 'まほうを となえて いる！' },
    { charge: 'おおきく いきを すいこんだ！', shield: 'うろこを かたく した！', heal: 'めを とじて やすんで いる！' }
  ];
  var MOVE_TIP = { charge: 'せいかいで ふせごう！', shield: 'せいかいか ひっさつわざで やぶろう！', steal: 'せいかいで まもろう！', heal: 'せいかいで とめよう！' };

  // ===== ダンジョン =====
  var PLACES = [
    { name: 'ころころ どうくつ',     floor: '#e6d7bd', wall: '#a1887f', side: '#6d574e', bg: '#f3e9d8' },
    { name: 'こうもりの ほらあな',   floor: '#d8cfe8', wall: '#7e6a9c', side: '#54436f', bg: '#ece6f6' },
    { name: 'もりの めいろ',         floor: '#dcebb8', wall: '#66a34d', side: '#3f7030', bg: '#ecf5d8', tree: true },
    { name: 'こおりの どうくつ',     floor: '#e4f5fb', wall: '#90cbe6', side: '#5a9dbd', bg: '#e6f6fc' },
    { name: 'くもの うえの みち',    floor: '#fdf6d8', wall: '#8fa3ae', side: '#607580', bg: '#edf2f5' },
    { name: 'さばくの いせき',       floor: '#fbe5b0', wall: '#d9a556', side: '#a8752f', bg: '#fdf0d0' },
    { name: 'ほのおの やま',         floor: '#f3cdb8', wall: '#a4503c', side: '#6e2c1f', bg: '#fbe3d8' },
    { name: 'うみの そこ',           floor: '#cdeef0', wall: '#3f97a8', side: '#256776', bg: '#dcf5f6' },
    { name: 'よるの おしろ',         floor: '#d3d0e6', wall: '#5c5690', side: '#38335f', bg: '#e5e3f3' },
    { name: 'ドラゴンの しんでん',   floor: '#e3edd3', wall: '#c2a14a', side: '#85692a', bg: '#f2f5e4' }
  ];
  var MINIONS = [
    { name: 'きのこん',   svg: '<path d="M72 110 H128 L136 175 Q100 192 64 175 Z" fill="#fff3e0" stroke="#a1887f" stroke-width="4"/><path d="M20 112 Q30 35 100 32 Q170 35 180 112 Q100 134 20 112 Z" fill="#ef5350" stroke="#b71c1c" stroke-width="4"/><circle cx="65" cy="78" r="13" fill="#fff"/><circle cx="118" cy="62" r="11" fill="#fff"/><circle cx="145" cy="94" r="9" fill="#fff"/><circle cx="86" cy="142" r="7" fill="#222"/><circle cx="114" cy="142" r="7" fill="#222"/><path d="M90 160 Q100 154 110 160" stroke="#222" stroke-width="4" fill="none"/>' },
    { name: 'つぼまる',   svg: '<ellipse cx="100" cy="125" rx="66" ry="58" fill="#c98b5b" stroke="#7b4a26" stroke-width="5"/><rect x="66" y="48" width="68" height="28" rx="10" fill="#dba377" stroke="#7b4a26" stroke-width="5"/><path d="M42 100 L62 112 L82 100 L100 112 L118 100 L138 112 L158 100" stroke="#fff3e0" stroke-width="6" fill="none"/><circle cx="80" cy="132" r="10" fill="#fff59d"/><circle cx="120" cy="132" r="10" fill="#fff59d"/><circle cx="82" cy="133" r="5" fill="#222"/><circle cx="118" cy="133" r="5" fill="#222"/><path d="M88 156 H112" stroke="#222" stroke-width="5"/>' },
    { name: 'もふけむし', svg: '<circle cx="158" cy="140" r="26" fill="#ffb74d"/><circle cx="122" cy="132" r="32" fill="#ffa726"/><circle cx="74" cy="118" r="46" fill="#ffb74d" stroke="#e65100" stroke-width="4"/><path d="M54 76 L42 44 M92 76 L102 44" stroke="#6d4c41" stroke-width="6" stroke-linecap="round"/><circle cx="42" cy="42" r="8" fill="#6d4c41"/><circle cx="102" cy="42" r="8" fill="#6d4c41"/><circle cx="58" cy="114" r="8" fill="#222"/><circle cx="90" cy="114" r="8" fill="#222"/><path d="M62 138 Q74 130 86 138" stroke="#222" stroke-width="5" fill="none"/>' }
  ];
  var ICONS = {
    chest: '<rect x="24" y="84" width="152" height="86" rx="10" fill="#a8672d" stroke="#5d3511" stroke-width="7"/><path d="M24 90 Q24 36 72 36 H128 Q176 36 176 90 Z" fill="#c98643" stroke="#5d3511" stroke-width="7"/><rect x="84" y="78" width="32" height="38" rx="7" fill="#ffd54f" stroke="#5d3511" stroke-width="5"/>',
    open: '<path d="M30 78 Q30 26 72 26 H128 Q170 26 170 78 Z" fill="#8a5423" stroke="#5d3511" stroke-width="7"/><rect x="24" y="84" width="152" height="86" rx="10" fill="#a8672d" stroke="#5d3511" stroke-width="7"/><rect x="38" y="86" width="124" height="20" fill="#3e2208"/>',
    door: '<path d="M22 190 V80 Q22 14 100 14 Q178 14 178 80 V190 Z" fill="#7b3f98" stroke="#40204f" stroke-width="8"/><path d="M100 14 V190" stroke="#40204f" stroke-width="6"/><path d="M52 92 L66 70 L80 92 M120 92 L134 70 L148 92" stroke="#ffd54f" stroke-width="7" fill="none"/><circle cx="100" cy="124" r="18" fill="#ffd54f" stroke="#40204f" stroke-width="5"/><path d="M100 118 V134" stroke="#40204f" stroke-width="7"/>',
    key: '<circle cx="62" cy="62" r="34" fill="none" stroke="#ffb300" stroke-width="18"/><path d="M86 86 L162 162 M136 136 L158 114 M154 154 L174 134" stroke="#ffb300" stroke-width="18" stroke-linecap="round"/>'
  };
  function svgOf(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">' + inner + '</svg>'; }

  var TILE = 64;          // 1マスの こまかさ（小さいほど 軽い）
  var STEP_MS = 190;      // 1マス あるく 時間
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var run = null;         // いまの ぼうけん { hearts, gauge, dg }
  var view = null;        // ダンジョンの 画面（たたかい中は null）

  // 絵を 小さい キャンバスに かいておく（毎回 SVG を かくと おそいため）
  function sprite(svg) {
    var cv = document.createElement('canvas'), img = GAMES.kit.svgImage(svg);
    cv.width = cv.height = TILE;
    img.onload = function () {
      try { cv.getContext('2d').drawImage(img, 0, 0, TILE, TILE); } catch (e) {}
      if (view) draw();
    };
    return cv;
  }

  function near(dg, x, y, fn) {
    for (var k in DIRS) { var nx = x + DIRS[k][0], ny = y + DIRS[k][1]; if (dg.map[ny] && dg.map[ny][nx] === 0) fn(nx, ny); }
  }
  // (x, y) からの とおさ。from を たどると 道に なる
  function distances(dg, x, y, avoid) {
    var dist = {}, from = {}, qu = [[x, y]], i = 0;
    dist[x + ',' + y] = 0;
    while (i < qu.length) {
      (function (c) {
        near(dg, c[0], c[1], function (nx, ny) {
          var id = nx + ',' + ny;
          if (dist[id] !== undefined || (avoid && avoid(nx, ny))) return;
          dist[id] = dist[c[0] + ',' + c[1]] + 1; from[id] = c; qu.push([nx, ny]);
        });
      })(qu[i++]);
    }
    return { dist: dist, from: from, cells: qu };
  }

  // とびらを とおらずに ぜんぶの たからばこへ いける めいろだけを つかう
  function makeDungeon(n) {
    for (;;) {
      var dg = digDungeon(n);
      if (canClear(dg)) { dg.image = paintMap(dg); return dg; }
    }
  }
  function canClear(dg) {
    var door = dg.things.filter(function (t) { return t.kind === 'door'; })[0], seen = {};
    var free = distances(dg, dg.x, dg.y, function (x, y) { return x === door.x && y === door.y; }).dist;
    return distances(dg, dg.x, dg.y).dist[door.x + ',' + door.y] !== undefined && dg.things.every(function (t) {
      var id = t.x + ',' + t.y, dup = seen[id];
      seen[id] = 1;
      return !dup && (t === door || free[id] !== undefined);
    });
  }
  function digDungeon(n) {
    var rand = GAMES.kit.rand, k = n % BOSSES.length;
    var W = k < 3 ? 13 : k < 6 ? 17 : 21, H = k < 3 ? 9 : k < 6 ? 11 : 13;
    var map = [], x, y, i;
    for (y = 0; y < H; y++) { map.push([]); for (x = 0; x < W; x++) map[y].push(1); }
    // めいろを ほる
    var stack = [[1, H - 2]];
    map[H - 2][1] = 0;
    while (stack.length) {
      var c = stack[stack.length - 1], open = [];
      for (var d in DIRS) { var ax = c[0] + DIRS[d][0] * 2, ay = c[1] + DIRS[d][1] * 2; if (map[ay] && map[ay][ax] === 1) open.push(DIRS[d]); }
      if (!open.length) { stack.pop(); continue; }
      var o = open[rand(0, open.length - 1)];
      map[c[1] + o[1]][c[0] + o[0]] = 0; map[c[1] + o[1] * 2][c[0] + o[0] * 2] = 0;
      stack.push([c[0] + o[0] * 2, c[1] + o[1] * 2]);
    }
    var dg = { n: n, W: W, H: H, map: map, place: PLACES[k], x: 1, y: H - 2, things: [], foes: [], hasKey: false };
    // いきどまりに たからばこと とびらを おく（とおい じゅん）
    var far = distances(dg, dg.x, dg.y), ends = [];
    far.cells.forEach(function (p) {
      var m = 0; near(dg, p[0], p[1], function () { m++; });
      if (m === 1 && !(p[0] === dg.x && p[1] === dg.y)) ends.push(p);
    });
    // いきどまりが たりないときは ほかの マスも つかう
    far.cells.slice(4).reverse().forEach(function (p) {
      if (ends.length < 5 && p[0] % 2 && p[1] % 2 && ends.indexOf(p) < 0) ends.push(p);
    });
    ends.sort(function (a, b) { return far.dist[b[0] + ',' + b[1]] - far.dist[a[0] + ',' + a[1]]; });
    var kinds = ['door', 'key', 'star', 'fruit', 'crystal'], num = k < 3 ? 4 : 5;
    if (Math.random() < 0.5) { kinds[0] = 'key'; kinds[1] = 'door'; }
    for (i = 0; i < num; i++) dg.things.push({ kind: kinds[i], x: ends[i][0], y: ends[i][1], open: false });
    // ぬけ道を すこし つくる（たからや とびらの となりは ほらない）
    for (i = 0; i < W * H / 12; i++) {
      x = rand(1, W - 2); y = rand(1, H - 2);
      if (map[y][x] === 0 || (x % 2) === (y % 2)) continue;
      if (dg.things.some(function (t) { return Math.abs(t.x - x) + Math.abs(t.y - y) === 1; })) continue;
      map[y][x] = 0;
    }
    // モンスター
    var spots = far.cells.filter(function (p) { return far.dist[p[0] + ',' + p[1]] >= 5 && !thingAt(dg, p[0], p[1]); });
    for (i = 0; i < (k < 3 ? 2 : k < 6 ? 3 : 4) && spots.length; i++) {
      var s = spots.splice(rand(0, spots.length - 1), 1)[0];
      dg.foes.push({ type: rand(0, MINIONS.length - 1), x: s[0], y: s[1], px: s[0], py: s[1] });
    }
    return dg;
  }
  function thingAt(dg, x, y) { for (var i = 0; i < dg.things.length; i++) if (dg.things[i].x === x && dg.things[i].y === y) return dg.things[i]; return null; }
  function foeAt(dg, x, y) { for (var i = 0; i < dg.foes.length; i++) if (dg.foes[i].x === x && dg.foes[i].y === y) return dg.foes[i]; return null; }

  // ちずを 1まいの 絵に しておく（あるくたびに かきなおさない）
  function paintMap(dg) {
    var cv = document.createElement('canvas'), T = TILE, p = dg.place;
    cv.width = dg.W * T; cv.height = dg.H * T;
    var c = cv.getContext('2d');
    c.fillStyle = p.floor; c.fillRect(0, 0, cv.width, cv.height);
    for (var y = 0; y < dg.H; y++) for (var x = 0; x < dg.W; x++) {
      var X = x * T, Y = y * T;
      if (dg.map[y][x] === 0) {
        c.fillStyle = 'rgba(0,0,0,0.05)';
        c.fillRect(X + (x * 23 + y * 7) % 44 + 4, Y + (x * 11 + y * 31) % 44 + 6, 10, 6);
        c.strokeStyle = 'rgba(0,0,0,0.05)'; c.strokeRect(X + 0.5, Y + 0.5, T, T);
        continue;
      }
      if (p.tree) {
        c.fillStyle = '#7a5a3a'; c.fillRect(X + 26, Y + 40, 12, 22);
        c.fillStyle = p.side; c.beginPath(); c.arc(X + 32, Y + 30, 30, 0, 7); c.fill();
        c.fillStyle = p.wall; c.beginPath(); c.arc(X + 30, Y + 25, 24, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(X + 22, Y + 17, 7, 0, 7); c.fill();
        continue;
      }
      c.fillStyle = p.wall; c.fillRect(X, Y, T, T);
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(X + 6, Y + 6, 26, 7);
      if (dg.map[y + 1] && dg.map[y + 1][x] === 0) {     // 手前の かべ
        c.fillStyle = p.side; c.fillRect(X, Y + 36, T, T - 36);
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(X, Y + 50); c.lineTo(X + T, Y + 50); c.moveTo(X + 32, Y + 36); c.lineTo(X + 32, Y + 50); c.moveTo(X + 14, Y + 50); c.lineTo(X + 14, Y + T); c.moveTo(X + 48, Y + 50); c.lineTo(X + 48, Y + T); c.stroke();
        c.lineWidth = 1;
      }
    }
    return cv;
  }

  function startDungeon() {
    clearTimers();
    battle = null;
    run = { hearts: HEARTS, gauge: 0, dg: makeDungeon(q().boss) };
    showDungeon('かぎを みつけて、ボスの とびらを あけよう！');
  }

  function showDungeon(msg) {
    clearTimers();
    battle = null;
    var dg = run.dg;
    area.innerHTML =
      '<div class="q-dg">' +
        '<div class="q-dg-map" id="q-dg-map"><canvas id="q-dg-cv"></canvas><div class="q-dg-pop" id="q-dg-pop"></div></div>' +
        '<div class="q-dg-side">' +
          '<div class="q-dg-info"><div class="q-dg-name">' + dg.place.name + '</div><div class="q-hearts" id="q-hearts"></div>' +
            '<div class="q-gauge" id="q-gauge"></div><div class="q-dg-key" id="q-dg-key"></div></div>' +
          '<div class="q-dg-msg" id="q-dg-msg"></div>' +
          '<div class="q-pad" id="q-pad"><i class="up">▲</i><i class="left">◀</i><i class="right">▶</i><i class="down">▼</i></div>' +
        '</div>' +
      '</div>';
    var cv = $('q-dg-cv');
    view = { cv: cv, ctx: cv.getContext('2d'), held: null, path: [], moving: null, lock: false, raf: null, camX: 0, camY: 0,
      me: sprite(APP.charaSvg()), chest: sprite(svgOf(ICONS.chest)), open: sprite(svgOf(ICONS.open)), door: sprite(svgOf(ICONS.door)),
      foes: MINIONS.map(function (m) { return sprite(svgOf(m.svg)); }) };
    dgHud(); say(msg);
    fitView();
    bindPad($('q-pad'));
    cv.addEventListener('click', onMapTap, false);
    MUSIC.play('dungeon');
  }
  function say(t) { var el = $('q-dg-msg'); if (el) el.innerHTML = t; }
  function heartsHtml(n) {
    var h = '';
    for (var i = 0; i < HEARTS; i++) h += '<span class="q-heart' + (i < n ? '' : ' lost') + '">♥</span>';
    return h;
  }
  function gaugeHtml(n) {
    var h = '<small>わざ</small>';
    for (var i = 0; i < GAUGE_MAX; i++) h += '<b' + (i < n ? ' class="on"' : '') + '></b>';
    return h;
  }
  function dgHud() {
    $('q-hearts').innerHTML = heartsHtml(run.hearts);
    $('q-gauge').innerHTML = gaugeHtml(run.gauge);
    $('q-dg-key').innerHTML = '<span class="qk' + (run.dg.hasKey ? '' : ' no') + '">' + svgOf(ICONS.key) + '</span>' + (run.dg.hasKey ? 'かぎ あり' : 'かぎ なし');
  }

  // 画面の 大きさに あわせる
  function fitView() {
    if (!view) return;
    var box = $('q-dg-map'), w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    var tall = h > w, across = tall ? 7 : 7 * w / h;      // みじかい ほうに 7マス
    if (across > 13) across = 13;
    var s = across * TILE / w;
    view.cv.width = Math.round(w * s); view.cv.height = Math.round(h * s);
    view.cv.style.width = w + 'px'; view.cv.style.height = h + 'px';
    draw();
  }

  function draw() {
    if (!view || !run) return;
    var dg = run.dg, c = view.ctx, T = TILE, w = view.cv.width, h = view.cv.height;
    var mv = view.moving, t = mv ? mv.t : 1;
    var mx = mv ? mv.fx + (dg.x - mv.fx) * t : dg.x, my = mv ? mv.fy + (dg.y - mv.fy) * t : dg.y;
    function cam(p, size, all) {
      if (all <= size) return Math.round((all - size) / 2);
      return Math.round(Math.max(0, Math.min(all - size, p * T + T / 2 - size / 2)));
    }
    var cx = view.camX = cam(mx, w, dg.W * T), cy = view.camY = cam(my, h, dg.H * T);
    c.fillStyle = dg.place.side; c.fillRect(0, 0, w, h);
    c.drawImage(dg.image, -cx, -cy);
    var i, o;
    for (i = 0; i < dg.things.length; i++) { o = dg.things[i]; c.drawImage(o.kind === 'door' ? view.door : o.open ? view.open : view.chest, o.x * T - cx, o.y * T - cy); }
    for (i = 0; i < dg.foes.length; i++) {
      o = dg.foes[i];
      c.drawImage(view.foes[o.type], Math.round((o.px + (o.x - o.px) * t) * T - cx), Math.round((o.py + (o.y - o.py) * t) * T - cy - Math.sin(t * Math.PI) * 5));
    }
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(mx * T + T / 2 - cx, my * T + T - 14 - cy, 15, 0, 7); c.fill();
    c.drawImage(view.me, Math.round(mx * T - cx), Math.round(my * T - cy - 4 - Math.sin(t * Math.PI) * 9));
  }

  // うごいて いる間だけ 画面を かきかえる（止まっている ときは なにも しない）
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var caf = window.cancelAnimationFrame || clearTimeout;
  function frame(ts) {
    if (!view) return;
    view.raf = null;
    var mv = view.moving;
    if (!mv) return;
    if (!mv.start) mv.start = ts;
    mv.t = Math.min(1, (ts - mv.start) / STEP_MS);
    draw();
    if (mv.t < 1) { view.raf = raf(frame); return; }
    view.moving = null;
    run.dg.foes.forEach(function (f) { f.px = f.x; f.py = f.y; });
    arrive();
  }
  function closeView() { if (view && view.raf !== null) caf(view.raf); view = null; }

  function go() {
    if (!view || view.moving || view.lock) return;
    var dg = run.dg, d = null, nx, ny;
    if (view.held) { d = DIRS[view.held]; view.path = []; }
    else if (view.path.length) { var p = view.path.shift(); d = [p[0] - dg.x, p[1] - dg.y]; }
    if (!d) return;
    nx = dg.x + d[0]; ny = dg.y + d[1];
    if (!dg.map[ny] || dg.map[ny][nx] !== 0) { view.path = []; return; }
    var th = thingAt(dg, nx, ny);
    if (th && th.kind === 'door' && !dg.hasKey) {
      view.path = []; view.held = null;
      say('とびらに <b>かぎ</b>が かかって いる。<br>たからばこを さがそう！');
      SOUND.beep(200, 150, 0.15, 'square', 0.08);
      return;
    }
    view.moving = { fx: dg.x, fy: dg.y, t: 0, start: 0 };
    dg.x = nx; dg.y = ny;
    if (!foeAt(dg, nx, ny) && !th) moveFoes(dg);
    view.raf = raf(frame);
  }
  // こっちが 1マス あるくと、モンスターも うごく（じっとして いれば うごかない）
  function moveFoes(dg) {
    dg.foes.forEach(function (f) {
      if (Math.random() < 0.5) return;
      var o = [];
      near(dg, f.x, f.y, function (x, y) { if (!thingAt(dg, x, y) && !foeAt(dg, x, y)) o.push([x, y]); });
      if (!o.length) return;
      var p = o[GAMES.kit.rand(0, o.length - 1)];
      f.x = p[0]; f.y = p[1];
    });
  }

  function arrive() {
    var dg = run.dg, f = foeAt(dg, dg.x, dg.y), th = thingAt(dg, dg.x, dg.y);
    if (f) {
      view.lock = true;
      say('<b>' + MINIONS[f.type].name + '</b> に ぶつかった！');
      SOUND.beep(300, 700, 0.25, 'square', 0.1);
      later(function () { startBattle(minionInfo(f), false); }, 550);
      return;
    }
    if (th && th.kind === 'door') {
      view.lock = true;
      run.hearts = HEARTS; dgHud();
      say('とびらが ひらいた！ ハートも ぜんぶ かいふく！');
      SOUND.levelup();
      later(function () { startBattle(bossInfo(dg.n), true); }, 1300);
      return;
    }
    if (th && !th.open) { openChest(th); return; }
    go();
  }

  function openChest(th) {
    var dg = run.dg, Q = q(), msg, pop;
    th.open = true; view.lock = true; view.path = []; view.held = null;
    if (th.kind === 'key') { dg.hasKey = true; pop = svgOf(ICONS.key); msg = '<b>ボスの かぎ</b>を みつけた！<br>とびらを さがそう！'; }
    else if (th.kind === 'fruit') { run.hearts = Math.min(HEARTS, run.hearts + 2); pop = '<span class="q-heart">♥</span>'; msg = '<b>げんきの み</b>を たべた！<br>ハートが かいふく！'; }
    else if (th.kind === 'star' && Q.chest !== dg.n + 1) {
      var s = 10 + (dg.n % BOSSES.length) * 5;
      Q.chest = dg.n + 1;          // おなじ ステージで なんども もらえない ように
      APP.gain(s); GAMES.refreshPoints();
      pop = '<span class="q-star">★</span>'; msg = '<b>★' + s + ' ポイント</b>を みつけた！';
    } else { run.gauge = GAUGE_MAX; pop = '<div>' + '<svg viewBox="0 0 100 100">' + skill().svg + '</svg></div>'; msg = '<b>ちからの クリスタル</b>！<br>わざゲージが まんたん！'; }
    dgHud(); draw(); say(msg); SOUND.levelup();
    var el = $('q-dg-pop'); el.innerHTML = pop; restart(el, 'show');
    later(function () { if (view) { view.lock = false; go(); } }, 900);
  }

  // やじるし（おしたまま ゆびを すべらせても OK）
  function bindPad(pad) {
    function set(x, y) {
      var r = pad.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
      if (Math.abs(dx) < r.width * 0.08 && Math.abs(dy) < r.height * 0.08) return;
      var d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      if (!view) return;
      if (view.held !== d) { view.held = d; pad.className = 'q-pad on-' + d; }
      go();
    }
    function off() { if (view) view.held = null; pad.className = 'q-pad'; }
    var down = false;
    pad.addEventListener('touchstart', function (e) { e.preventDefault(); set(e.touches[0].clientX, e.touches[0].clientY); }, false);
    pad.addEventListener('touchmove', function (e) { e.preventDefault(); set(e.touches[0].clientX, e.touches[0].clientY); }, false);
    pad.addEventListener('touchend', off, false);
    pad.addEventListener('touchcancel', off, false);
    pad.addEventListener('mousedown', function (e) { down = true; set(e.clientX, e.clientY); }, false);
    pad.addEventListener('mousemove', function (e) { if (down) set(e.clientX, e.clientY); }, false);
    pad.addEventListener('mouseup', function () { down = false; off(); }, false);
    pad.addEventListener('mouseleave', function () { down = false; off(); }, false);
  }
  // ちずを タッチすると、そこまで あるく
  function onMapTap(e) {
    if (!view || view.lock) return;
    var r = view.cv.getBoundingClientRect(), dg = run.dg;
    var x = Math.floor(((e.clientX - r.left) / r.width * view.cv.width + view.camX) / TILE);
    var y = Math.floor(((e.clientY - r.top) / r.height * view.cv.height + view.camY) / TILE);
    if (!dg.map[y] || dg.map[y][x] !== 0) return;
    // とちゅうの とびらや モンスターは よけて 道を さがす。むりなら そのまま
    var res = distances(dg, dg.x, dg.y, function (a, b) {
      if (a === x && b === y) return false;
      var t = thingAt(dg, a, b); return !!foeAt(dg, a, b) || !!(t && t.kind === 'door');
    });
    if (res.dist[x + ',' + y] === undefined) res = distances(dg, dg.x, dg.y);
    var path = [], c = [x, y];
    while (c && !(c[0] === dg.x && c[1] === dg.y)) { path.unshift(c); c = res.from[c[0] + ',' + c[1]]; }
    view.path = path;
    go();
  }

  function minionInfo(f) {
    var b = bossInfo(run.dg.n), m = MINIONS[f.type];
    return { svg: m.svg, name: m.name, hp: Math.max(8, Math.round(b.hp * 0.2)), reward: 5, foe: f };
  }

  // ===== たたかい =====
  function startBoss() { run = { hearts: HEARTS, gauge: 0, dg: null }; startBattle(bossInfo(q().boss), true); }

  function startBattle(b, isBoss) {
    clearTimers();
    closeView();
    var k = q().boss % BOSSES.length, kinds = [];
    if (isBoss) for (var m in MOVES[k]) kinds.push(m);
    battle = { boss: b, isBoss: isBoss, hp: b.hp, combo: 0, busy: true, item: null, choices: null, turn: 0, kinds: kinds, texts: MOVES[k], move: null };
    area.innerHTML =
      '<div class="q-battle" id="q-battle">' +
        '<div class="q-field" style="background:' + PLACES[k].bg + '">' +
          '<div class="q-side q-me"><div class="bubble q-bubble" id="q-bubble"></div><div class="q-puni" id="q-puni">' + APP.charaSvg() + '</div>' +
            '<div class="q-hearts" id="q-hearts"></div><div class="q-gauge" id="q-gauge"></div></div>' +
          '<div class="q-mid"><div id="q-msg" class="q-msg"></div><button class="q-skill" id="q-skill">' + skill().name + '！</button></div>' +
          '<div class="q-side q-enemy"><div class="q-ename">' + b.name + '</div><div class="q-hpbar"><div class="q-hpfill" id="q-hpfill"></div></div>' +
            '<div class="q-boss" id="q-boss"><svg viewBox="0 0 200 200">' + b.svg + '</svg></div><div class="q-dmg" id="q-dmg"></div></div>' +
          '<div class="q-fx" id="q-fx"></div>' +
        '</div>' +
        '<div class="q-ask"><div class="q-question" id="q-question"></div><div class="q-choices" id="q-choices"></div></div>' +
      '</div>';
    $('q-choices').addEventListener('click', onChoice, false);
    $('q-skill').addEventListener('click', useSkill, false);
    renderHud();
    msg(b.name + ' が あらわれた！');
    SOUND.beep(220, 440, 0.3, 'square', 0.15);
    MUSIC.play('battle');
    later(nextProblem, 900);
  }
  function msg(html, warn) { var el = $('q-msg'); el.innerHTML = html; el.className = 'q-msg' + (warn ? ' warn' : ''); }

  function renderHud() {
    $('q-hearts').innerHTML = heartsHtml(run.hearts);
    $('q-gauge').innerHTML = gaugeHtml(run.gauge);
    $('q-hpfill').style.width = Math.max(0, battle.hp / battle.boss.hp * 100) + '%';
    showSkill();
  }
  function showSkill() { $('q-skill').className = 'q-skill' + (run.gauge >= GAUGE_MAX && !battle.busy ? ' ready' : ''); }

  function nextProblem() {
    var item = PROBLEMS.makeOne(problemGrade() + 'mix');
    battle.item = item;
    battle.choices = makeChoices(item.ans, item.text);
    battle.busy = false;
    battle.turn++;
    $('q-question').innerHTML = APP.mathHtml(item.text) + ' = ?';
    var html = '';
    battle.choices.list.forEach(function (t) { html += '<button class="q-choice" data-c="' + t + '">' + APP.mathHtml(t) + '</button>'; });
    $('q-choices').innerHTML = html;
    // ボスの とくいわざ（3もんに 1かい）
    battle.move = null;
    if (battle.kinds.length && battle.turn % MOVE_EVERY === 0) {
      battle.move = battle.kinds[(battle.turn / MOVE_EVERY - 1) % battle.kinds.length];
      msg(battle.texts[battle.move] + '<br><small>' + MOVE_TIP[battle.move] + '</small>', true);
      bossLook();
      SOUND.beep(180, 360, 0.35, 'triangle', 0.18);
    } else msg(battle.combo >= COMBO_NEED ? battle.combo + ' れんぞく！ こうげき アップ！' : 'こたえを えらんでね');
    showSkill();
  }
  function bossLook() { $('q-boss').className = 'q-boss' + (battle.move ? ' mv-' + battle.move : ''); }

  function onChoice(e) {
    if (!battle || battle.busy) return;
    var b = e.target;
    while (b && b !== this && !b.getAttribute('data-c')) b = b.parentNode;
    if (!b || b === this) return;
    battle.busy = true;
    showSkill();
    var pick = b.getAttribute('data-c'), ok = pick === battle.choices.right;
    var btns = this.querySelectorAll('.q-choice');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-c') === battle.choices.right) btns[i].className += ' right';
      else if (btns[i] === b) btns[i].className += ' wrong';
    }
    if (ok) attack(); else hurt();
  }

  function restart(el, cls) { el.className = el.className.replace(new RegExp(' ?' + cls, 'g'), ''); void el.offsetWidth; el.className += ' ' + cls; }

  function damage(dmg, text) {
    battle.hp -= dmg;
    bossLook();
    restart($('q-boss'), 'hit');
    var dm = $('q-dmg'); dm.textContent = dmg ? '-' + dmg : 'ガード'; restart(dm, 'show');
    SOUND.beep(900, 200, 0.18, 'square', 0.15);
    msg(text);
    renderHud();
    if (battle.isBoss && battle.hp > 0 && battle.hp <= battle.boss.hp * 0.3) MUSIC.play('pinch');
  }

  function attack() {
    var Q = q(), mv = battle.move;
    battle.combo++;
    run.gauge = Math.min(GAUGE_MAX, run.gauge + (mv ? 2 : 1));     // とくいわざを ふせぐと 2つ たまる
    var dmg = findWeapon(Q.weapon).power + APP.stage();
    var combo = battle.combo > COMBO_NEED;
    if (combo) dmg = Math.round(dmg * 1.5);
    var text = (combo ? 'れんぞく こうげき！ ' : '') + dmg + ' の ダメージ！';
    if (mv === 'shield') { dmg = 0; text = 'まもりを こわした！'; }
    else if (mv) text = 'わざを とめた！<br>' + dmg + ' の ダメージ！';
    battle.move = null;
    SOUND.correct();
    restart($('q-puni'), 'atk');
    later(function () {
      damage(dmg, text);
      if (battle.hp <= 0) later(win, 700);
      else later(nextProblem, mv ? 1200 : 900);
    }, 350);
  }

  // ひっさつわざ（もんだいは そのまま のこる）
  function useSkill() {
    if (!battle || battle.busy || run.gauge < GAUGE_MAX) return;
    var s = skill(), mv = battle.move, html = '<div class="q-flash" style="background:' + s.bg + '"></div>';
    battle.busy = true; run.gauge = 0; battle.move = null;
    renderHud();
    for (var i = 0; i < 8; i++) {
      var delay = 'animation-delay:' + (i * 0.07).toFixed(2) + 's;';
      html += '<i style="top:' + (8 + (i * 37) % 62) + '%;-webkit-' + delay + delay + '"><svg viewBox="0 0 100 100">' + s.svg + '</svg></i>';
    }
    $('q-fx').innerHTML = html;
    msg('<b class="q-big">' + s.name + '！</b>');
    restart($('q-puni'), 'atk');
    SOUND.beep(300, 1500, 0.6, 'triangle', 0.22);
    later(function () {
      $('q-fx').innerHTML = '';
      var dmg = Math.round(findWeapon(q().weapon).power * SKILL_POWER + APP.stage() * 2);
      damage(dmg, (mv ? 'わざも やぶった！<br>' : '') + dmg + ' の だいダメージ！');
      restart($('q-battle'), 'shake');
      if (battle.hp <= 0) later(win, 700);
      else later(function () { battle.busy = false; showSkill(); msg('もんだいの つづき！ こたえを えらんでね'); }, 1000);
    }, 1150);
  }

  function hurt() {
    var mv = battle.move, lost = mv === 'charge' ? 2 : 1, extra = '';
    battle.combo = 0;
    battle.move = null;
    SOUND.wrong();
    // まちがえたら ポイントが へる（あてずっぽうで えらばないように）
    var d = APP.data();
    d.points = Math.max(0, d.points - WRONG_PENALTY);
    APP.save(); GAMES.refreshPoints();
    msg('こたえは ' + APP.mathHtml(battle.choices.right) + ' だよ<br><span class="q-minus">★ −' + WRONG_PENALTY + '</span>');
    later(function () {
      bossLook();
      restart($('q-boss'), 'lunge');
      later(function () {
        run.hearts = Math.max(0, run.hearts - lost);
        if (mv === 'charge') extra = 'おおわざ！ ハートが 2つ へった';
        if (mv === 'steal') { run.gauge = Math.max(0, run.gauge - 2); extra = 'わざゲージを とられた！'; }
        if (mv === 'heal') { battle.hp = Math.min(battle.boss.hp, battle.hp + Math.round(battle.boss.hp * 0.15)); extra = 'ボスが すこし げんきに なった！'; }
        restart($('q-battle'), 'shake');
        SOUND.beep(160, 80, 0.25, 'sawtooth', 0.18);
        renderHud();
        if (extra) msg('こたえは ' + APP.mathHtml(battle.choices.right) + ' だよ<br>' + extra);
        if (run.hearts <= 0) later(lose, 700);
        else later(nextProblem, extra ? 1900 : 1300);
      }, 250);
    }, 900);
  }

  function win() {
    var Q = q(), b = battle.boss;
    $('q-boss').className += ' gone';
    if (!battle.isBoss) {            // ダンジョンの モンスター → ちずへ もどる
      run.dg.foes.splice(run.dg.foes.indexOf(b.foe), 1);
      APP.gain(b.reward); GAMES.refreshPoints();
      SOUND.levelup();
      msg(b.name + ' を たおした！<br>★ +' + b.reward);
      later(function () { showDungeon(run.dg.hasKey ? 'ボスの とびらを さがそう！' : 'かぎを さがそう！'); }, 1300);
      return;
    }
    Q.boss++; Q.wins++;
    APP.gain(b.reward);
    APP.save();
    GAMES.refreshPoints();
    MUSIC.stop();
    SOUND.fanfare();
    later(function () { APP.say('やったね！', 'q-bubble'); }, 500);
    var next = bossInfo(Q.boss), inDungeon = !!run.dg;
    showEnd('<div class="go-title">' + b.name + ' を たおした！</div><div class="go-score">★ +' + b.reward + ' ポイント</div>' +
      '<div class="go-sub">つぎの あいては…「' + next.name + '」</div>', 'つぎへ', inDungeon ? startDungeon : startBoss);
  }
  function lose() {
    var dg = run.dg, atBoss = battle.isBoss;
    MUSIC.stop();
    SOUND.beep(400, 120, 0.6, 'triangle', 0.2);
    later(function () { APP.say('ドンマイ！', 'q-bubble'); }, 300);
    showEnd('<div class="go-title">まけちゃった…</div><div class="go-sub">もんだいを といて ポイントを ため、<br>つよい ぶきを かってみよう！</div>', 'もういちど',
      !atBoss ? startDungeon : function () {
        run = { hearts: HEARTS, gauge: 0, dg: dg };      // ボスに まけたら、とびらの まえから やりなおし
        startBattle(bossInfo(q().boss), true);
      });
  }
  function showEnd(html, againLabel, again) {
    later(function () {
      var el = document.createElement('div');
      el.className = 'game-over';
      el.innerHTML = '<div class="go-box">' + html + '<div class="go-btns"><button class="go-btn" data-q="menu">メニュー</button>' +
        '<button class="go-btn main" data-q="again">' + againLabel + '</button></div></div>';
      area.appendChild(el);
      el.addEventListener('click', function (e) {
        var t = e.target.getAttribute('data-q');
        if (!t) return;
        SOUND.tap();
        if (t === 'again') again(); else showMenu();
      }, false);
    }, 1200);
  }

  GAMES.register({
    id: 'quest',
    name: 'ぷにまるクエスト',
    desc: 'ダンジョンを たんけんして ボスを たおそう！',
    cost: 0,
    costText: 'あそぶのは むりょう',
    confirmQuit: 'クエストを やめる？',
    icon: function () { return weaponSvg(WEAPONS[2]); },
    start: function (el) { area = el; showMenu(); },
    resize: function () { fitView(); },
    stop: function () { clearTimers(); closeView(); MUSIC.stop(); area = null; battle = null; run = null; }
  });
})();
