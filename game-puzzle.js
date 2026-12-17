/*
 * ぷにまるパズル（おちもの パズル）
 *   上から おちてくる ぷにブロックを ならべて、よこ 1れつ そろえると きえます。
 *   ボタン：← → でうごかす / まわす / ↓ ではやく / ⤓ でいっきに おとす
 */
(function () {
  'use strict';

  // ===== 設定 =====
  var COST = 30;                 // 1回 あそぶのに つかう ポイント
  var COLS = 10, ROWS = 18;
  var START_SPEED = 0.8;         // さいしょ：何秒で 1マス おちるか
  var LINES_PER_LEVEL = 8;       // 何れつ けすと レベルが 上がるか
  var SCORE = [0, 100, 300, 500, 800];

  // ブロックの かたち（4マス）と いろ
  var SHAPES = [
    { c: '#4fc3f7', m: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    { c: '#ffd54f', m: [[1, 0], [2, 0], [1, 1], [2, 1]] },
    { c: '#ba68c8', m: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    { c: '#81c784', m: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { c: '#e57373', m: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    { c: '#7986cb', m: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { c: '#ffb74d', m: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  ];

  var area, cv, loop, board, cur, nextP, score, lines, level, timer, over, bag, flash, upFns = [], puni, keyFn;
  var W = 300, H = 540, CELL = 30;  // ゲームの中の 大きさ

  function $(id) { return document.getElementById(id); }

  function newBag() {
    var b = [0, 1, 2, 3, 4, 5, 6];
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function take() { if (!bag.length) bag = newBag(); return bag.pop(); }
  function piece(k) {
    var cells = SHAPES[k].m.map(function (p) { return [p[0], p[1]]; });
    return { k: k, cells: cells, x: 3, y: -1 };
  }
  function cellsAt(p, dx, dy, cells) {
    return (cells || p.cells).map(function (c) { return [c[0] + p.x + (dx || 0), c[1] + p.y + (dy || 0)]; });
  }
  function fits(p, dx, dy, cells) {
    var list = cellsAt(p, dx, dy, cells);
    for (var i = 0; i < list.length; i++) {
      var x = list[i][0], y = list[i][1];
      if (x < 0 || x >= COLS || y >= ROWS) return false;
      if (y >= 0 && board[y][x] !== null) return false;
    }
    return true;
  }
  function rotated(p) {
    if (p.k === 1) return p.cells;   // しかくは まわさない
    var size = p.k === 0 ? 4 : 3;
    return p.cells.map(function (c) { return [size - 1 - c[1], c[0]]; });
  }

  // ===== そうさ =====
  function move(dx) { if (!over && fits(cur, dx, 0)) { cur.x += dx; SOUND.beep(500, 500, 0.03, 'square', 0.06); } }
  function rotate() {
    if (over) return;
    var r = rotated(cur), kicks = [0, -1, 1, -2, 2];
    for (var i = 0; i < kicks.length; i++) {
      if (fits(cur, kicks[i], 0, r)) { cur.cells = r; cur.x += kicks[i]; SOUND.beep(700, 900, 0.05, 'triangle', 0.08); return; }
    }
  }
  function soft() { if (!over) { if (fits(cur, 0, 1)) { cur.y++; score += 1; timer = 0; } else lock(); } }
  function hard() {
    if (over) return;
    var n = 0;
    while (fits(cur, 0, 1)) { cur.y++; n++; }
    score += n * 2;
    lock();
  }

  function lock() {
    var list = cellsAt(cur), top = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i][1] < 0) top = true;
      else board[list[i][1]][list[i][0]] = cur.k;
    }
    if (top) { gameOver(); return; }
    SOUND.beep(300, 200, 0.06, 'square', 0.1);
    // そろった れつを けす
    var full = [];
    for (var y = 0; y < ROWS; y++) {
      var ok = true;
      for (var x = 0; x < COLS; x++) if (board[y][x] === null) { ok = false; break; }
      if (ok) full.push(y);
    }
    if (full.length) {
      full.forEach(function (y) { board.splice(y, 1); board.unshift(emptyRow()); });
      lines += full.length;
      score += SCORE[full.length] * level;
      flash = { n: full.length, t: 0.9 };
      var newLevel = Math.floor(lines / LINES_PER_LEVEL) + 1;
      if (newLevel > level) { level = newLevel; SOUND.levelup(); }
      else if (full.length >= 3) SOUND.fanfare(); else SOUND.correct();
    }
    spawn();
  }
  function spawn() {
    cur = piece(nextP);
    nextP = take();
    timer = 0;
    if (!fits(cur, 0, 0)) gameOver();
  }
  function emptyRow() { var r = []; for (var x = 0; x < COLS; x++) r.push(null); return r; }

  function speed() { return Math.max(0.09, START_SPEED * Math.pow(0.85, level - 1)); }

  function update(dt) {
    if (!over) {
      timer += dt;
      if (timer >= speed()) {
        timer = 0;
        if (fits(cur, 0, 1)) cur.y++; else lock();
      }
    }
    if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
    draw();
  }

  // ===== かく =====
  function drawCell(ctx, x, y, color, size, alpha) {
    var px = x * size, py = y * size, s = size;
    ctx.globalAlpha = alpha || 1;
    ctx.fillStyle = color;
    GAMES.kit.roundRect(ctx, px + 1.5, py + 1.5, s - 3, s - 3, s * 0.32);
    ctx.fill();
    if (alpha && alpha < 1) { ctx.globalAlpha = 1; return; }
    // ぷにの かお
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(px + s * 0.3, py + s * 0.28, s * 0.1, 0, 7); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(px + s * 0.36, py + s * 0.52, s * 0.07, 0, 7); ctx.arc(px + s * 0.64, py + s * 0.52, s * 0.07, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw() {
    var ctx = cv.ctx;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, W, H);
    // マスめ
    ctx.strokeStyle = '#f1e4cc';
    ctx.lineWidth = 1;
    for (var x = 1; x < COLS; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke(); }
    for (var y = 1; y < ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); ctx.stroke(); }
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) if (board[y][x] !== null) drawCell(ctx, x, y, SHAPES[board[y][x]].c, CELL);
    if (!over && cur) {
      // おちる 場所の 目じるし
      var g = 0;
      while (fits(cur, 0, g + 1)) g++;
      cellsAt(cur, 0, g).forEach(function (c) { if (c[1] >= 0) drawCell(ctx, c[0], c[1], SHAPES[cur.k].c, CELL, 0.25); });
      cellsAt(cur).forEach(function (c) { if (c[1] >= 0) drawCell(ctx, c[0], c[1], SHAPES[cur.k].c, CELL); });
    }
    if (flash) {
      ctx.globalAlpha = Math.min(1, flash.t * 2);
      ctx.fillStyle = '#ff7043';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(['', 'ナイス！', 'すごい！', 'すばらしい！', 'さいこう！！'][flash.n], W / 2, H / 2);
      ctx.globalAlpha = 1;
    }
    $('pz-score').textContent = score;
    $('pz-lines').textContent = lines;
    $('pz-level').textContent = level;
    // つぎの ブロック
    var nc = $('pz-next').getContext('2d');
    nc.setTransform(1, 0, 0, 1, 0, 0);
    nc.clearRect(0, 0, 100, 70);
    SHAPES[nextP].m.forEach(function (c) { drawCell(nc, c[0] + (nextP === 0 ? 0.5 : nextP === 1 ? 0.5 : 1), c[1] + 0.6, SHAPES[nextP].c, 20); });
  }

  function gameOver() {
    over = true;
    SOUND.beep(500, 100, 0.8, 'triangle', 0.2);
    var r = GAMES.kit.best('puzzle', score);
    setTimeout(function () {
      if (!area) return;
      GAMES.kit.gameOver(area, '<div class="go-title">ゲームオーバー</div><div class="go-score">' + score + ' てん</div>' +
        '<div class="go-sub">' + (r.isNew ? 'さいこう きろく こうしん！' : 'さいこう きろく：' + r.best + ' てん') + '　けした れつ：' + lines + '</div>', COST);
      if (r.isNew) SOUND.fanfare();
    }, 700);
  }

  // ===== はじめる =====
  function build() {
    area.innerHTML =
      '<div class="pz-wrap">' +
        '<div class="pz-side pz-left">' +
          '<div class="pz-box"><div class="pz-lbl">つぎ</div><canvas id="pz-next" width="100" height="70"></canvas></div>' +
          '<div class="pz-box"><div class="pz-lbl">てんすう</div><div class="pz-val" id="pz-score">0</div></div>' +
          '<div class="pz-box"><div class="pz-lbl">れつ</div><div class="pz-val" id="pz-lines">0</div></div>' +
          '<div class="pz-box"><div class="pz-lbl">レベル</div><div class="pz-val" id="pz-level">1</div></div>' +
          '<div class="pz-puni" id="pz-puni"></div>' +
        '</div>' +
        '<div class="pz-board" id="pz-board"></div>' +
        '<div class="pz-side pz-pad">' +
          '<button class="pz-btn rot" data-b="rot">まわす</button>' +
          '<div class="pz-row"><button class="pz-btn" data-b="left">←</button><button class="pz-btn" data-b="right">→</button></div>' +
          '<div class="pz-row"><button class="pz-btn" data-b="down">↓</button><button class="pz-btn drop" data-b="drop">⤓</button></div>' +
        '</div>' +
      '</div>';
    $('pz-puni').innerHTML = APP.charaSvg();
    cv = GAMES.kit.canvas($('pz-board'), W, H);
    var acts = { rot: [rotate, 0], left: [function () { move(-1); }, 110], right: [function () { move(1); }, 110], down: [soft, 60], drop: [hard, 0] };
    var btns = area.querySelectorAll('.pz-btn');
    for (var i = 0; i < btns.length; i++) {
      var a = acts[btns[i].getAttribute('data-b')];
      upFns.push(GAMES.kit.hold(btns[i], a[0], 200, a[1]));
    }
  }

  GAMES.register({
    id: 'puzzle',
    name: 'ぷにまるパズル',
    desc: 'ぷにブロックを ならべて よこ 1れつ そろえよう',
    cost: COST,
    confirmQuit: 'パズルを やめる？（ポイントは もどらないよ）',
    icon: function () {
      return '<svg viewBox="0 0 100 100"><rect x="8" y="52" width="28" height="28" rx="9" fill="#4fc3f7"/><rect x="36" y="52" width="28" height="28" rx="9" fill="#4fc3f7"/><rect x="64" y="52" width="28" height="28" rx="9" fill="#ba68c8"/><rect x="36" y="24" width="28" height="28" rx="9" fill="#ffd54f"/><rect x="64" y="24" width="28" height="28" rx="9" fill="#ba68c8"/>' +
        '<circle cx="46" cy="40" r="2.5" fill="#333"/><circle cx="54" cy="40" r="2.5" fill="#333"/><circle cx="18" cy="68" r="2.5" fill="#333"/><circle cx="26" cy="68" r="2.5" fill="#333"/></svg>';
    },
    start: function (el) {
      area = el; upFns = [];
      board = []; for (var y = 0; y < ROWS; y++) board.push(emptyRow());
      bag = newBag(); score = 0; lines = 0; level = 1; over = false; flash = null;
      build();
      nextP = take(); spawn();
      loop = GAMES.kit.loop(update);
      keyFn = function (e) {
        var k = e.key;
        if (k === 'ArrowLeft') move(-1); else if (k === 'ArrowRight') move(1);
        else if (k === 'ArrowUp' || k === 'x') rotate(); else if (k === 'ArrowDown') soft();
        else if (k === ' ') hard(); else return;
        e.preventDefault();
      };
      document.addEventListener('keydown', keyFn, false);
    },
    resize: function () { if (cv) cv.fit(); },
    stop: function () {
      if (loop) loop.stop();
      upFns.forEach(function (f) { f(); });
      document.removeEventListener('keydown', keyFn, false);
      area = null; over = true;
    }
  });
})();
