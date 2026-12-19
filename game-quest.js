/*
 * ぷにまるクエスト
 *   もんだいに こたえて ボスと たたかう ゲームです。
 *   せいかい → ぷにまるの こうげき / まちがい → ハートが 1つ へる
 *   ボスに かつと ポイントが もらえて、つぎの ボスへ すすめます。
 *   ポイントで あたらしい ぶきを かうと、こうげきが つよく なります。
 */
(function () {
  'use strict';

  // ===== 設定 =====
  var HEARTS = 5;                 // ハートの数
  var COMBO_NEED = 3;             // 何回 れんぞくで せいかいすると 1.5ばいに なるか
  var LOOP_HP = 1.8;
  var WRONG_PENALTY = 5;          // まちがえると へる ポイント
  // ↑の LOOP_HP: 10たい たおしたあと、2しゅうめの HP は 何ばいか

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
    battle = null;
    var Q = q(), b = bossInfo(Q.boss), w = findWeapon(Q.weapon);
    var html = '<div class="q-menu">' +
      '<div class="q-boss-card">' +
        '<div class="q-stage">ステージ ' + b.num + '</div>' +
        '<div class="q-boss-pic">' + '<svg viewBox="0 0 200 200">' + b.svg + '</svg></div>' +
        '<div class="q-boss-name">' + b.name + '</div>' +
        '<div class="q-boss-info">HP ' + b.hp + '　かつと ★' + b.reward + '</div>' +
        '<button class="q-fight" id="q-fight">たたかう！</button>' +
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
    $('q-fight').addEventListener('click', function () { SOUND.tap(); startBattle(); }, false);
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

  // ===== たたかい =====
  function startBattle() {
    var Q = q(), b = bossInfo(Q.boss);
    battle = { boss: b, hp: b.hp, hearts: HEARTS, combo: 0, busy: false, item: null, choices: null };
    area.innerHTML =
      '<div class="q-battle" id="q-battle">' +
        '<div class="q-field">' +
          '<div class="q-side q-me"><div class="bubble q-bubble" id="q-bubble"></div><div class="q-puni" id="q-puni">' + APP.charaSvg() + '</div>' +
            '<div class="q-hearts" id="q-hearts"></div></div>' +
          '<div class="q-mid" id="q-msg"></div>' +
          '<div class="q-side q-enemy"><div class="q-ename">' + b.name + '</div><div class="q-hpbar"><div class="q-hpfill" id="q-hpfill"></div></div>' +
            '<div class="q-boss" id="q-boss"><svg viewBox="0 0 200 200">' + b.svg + '</svg></div><div class="q-dmg" id="q-dmg"></div></div>' +
        '</div>' +
        '<div class="q-ask"><div class="q-question" id="q-question"></div><div class="q-choices" id="q-choices"></div></div>' +
      '</div>';
    $('q-choices').addEventListener('click', onChoice, false);
    renderHud();
    $('q-msg').textContent = b.name + ' が あらわれた！';
    SOUND.beep(220, 440, 0.3, 'square', 0.15);
    later(nextProblem, 900);
  }

  function renderHud() {
    var h = '';
    for (var i = 0; i < HEARTS; i++) h += '<span class="q-heart' + (i < battle.hearts ? '' : ' lost') + '">♥</span>';
    $('q-hearts').innerHTML = h;
    $('q-hpfill').style.width = Math.max(0, battle.hp / battle.boss.hp * 100) + '%';
  }

  function nextProblem() {
    var item = PROBLEMS.makeOne(problemGrade() + 'mix');
    battle.item = item;
    battle.choices = makeChoices(item.ans, item.text);
    battle.busy = false;
    $('q-question').innerHTML = APP.mathHtml(item.text) + ' = ?';
    var html = '';
    battle.choices.list.forEach(function (t) { html += '<button class="q-choice" data-c="' + t + '">' + APP.mathHtml(t) + '</button>'; });
    $('q-choices').innerHTML = html;
    $('q-msg').textContent = battle.combo >= COMBO_NEED ? battle.combo + ' れんぞく！ こうげき 1.5ばい！' : 'こたえを えらんでね';
  }

  function onChoice(e) {
    if (!battle || battle.busy) return;
    var b = e.target;
    while (b && b !== this && !b.getAttribute('data-c')) b = b.parentNode;
    if (!b || b === this) return;
    battle.busy = true;
    var pick = b.getAttribute('data-c'), ok = pick === battle.choices.right;
    var btns = this.querySelectorAll('.q-choice');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-c') === battle.choices.right) btns[i].className += ' right';
      else if (btns[i] === b) btns[i].className += ' wrong';
    }
    if (ok) attack(); else hurt();
  }

  function restart(el, cls) { el.className = el.className.replace(new RegExp(' ?' + cls, 'g'), ''); void el.offsetWidth; el.className += ' ' + cls; }

  function attack() {
    var Q = q();
    battle.combo++;
    var dmg = findWeapon(Q.weapon).power + APP.stage();
    var combo = battle.combo > COMBO_NEED;
    if (combo) dmg = Math.round(dmg * 1.5);
    SOUND.correct();
    restart($('q-puni'), 'atk');
    later(function () {
      battle.hp -= dmg;
      restart($('q-boss'), 'hit');
      var dm = $('q-dmg'); dm.textContent = '-' + dmg; restart(dm, 'show');
      SOUND.beep(900, 200, 0.18, 'square', 0.15);
      $('q-msg').textContent = (combo ? 'れんぞく こうげき！ ' : '') + dmg + ' の ダメージ！';
      renderHud();
      if (battle.hp <= 0) later(win, 700);
      else later(nextProblem, 900);
    }, 350);
  }

  function hurt() {
    battle.combo = 0;
    SOUND.wrong();
    // まちがえたら ポイントが へる（あてずっぽうで えらばないように）
    var d = APP.data();
    d.points = Math.max(0, d.points - WRONG_PENALTY);
    APP.save(); GAMES.refreshPoints();
    $('q-msg').innerHTML = 'こたえは ' + APP.mathHtml(battle.choices.right) + ' だよ<br><span class="q-minus">★ −' + WRONG_PENALTY + '</span>';
    later(function () {
      restart($('q-boss'), 'lunge');
      later(function () {
        battle.hearts--;
        restart($('q-battle'), 'shake');
        SOUND.beep(160, 80, 0.25, 'sawtooth', 0.18);
        renderHud();
        if (battle.hearts <= 0) later(lose, 700);
        else later(nextProblem, 1300);
      }, 250);
    }, 900);
  }

  function win() {
    var Q = q(), b = battle.boss;
    Q.boss++; Q.wins++;
    APP.gain(b.reward);
    APP.save();
    GAMES.refreshPoints();
    SOUND.fanfare();
    $('q-boss').className += ' gone';
    later(function () { APP.say('やったね！', 'q-bubble'); }, 500);
    var next = bossInfo(Q.boss);
    showEnd('<div class="go-title">' + b.name + ' を たおした！</div><div class="go-score">★ +' + b.reward + ' ポイント</div>' +
      '<div class="go-sub">つぎの あいては…「' + next.name + '」</div>', 'つぎへ');
  }
  function lose() {
    SOUND.beep(400, 120, 0.6, 'triangle', 0.2);
    later(function () { APP.say('ドンマイ！', 'q-bubble'); }, 300);
    showEnd('<div class="go-title">まけちゃった…</div><div class="go-sub">もんだいを といて ポイントを ため、<br>つよい ぶきを かってみよう！</div>', 'もういちど');
  }
  function showEnd(html, againLabel) {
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
        if (t === 'again') startBattle(); else showMenu();
      }, false);
    }, 1200);
  }

  GAMES.register({
    id: 'quest',
    name: 'ぷにまるクエスト',
    desc: 'もんだいに こたえて ボスを たおそう！',
    cost: 0,
    costText: 'あそぶのは むりょう',
    confirmQuit: 'クエストを やめる？',
    icon: function () { return weaponSvg(WEAPONS[2]); },
    start: function (el) { area = el; showMenu(); },
    stop: function () { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; area = null; battle = null; }
  });
})();
