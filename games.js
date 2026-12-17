/*
 * ミニゲームの 共通部分
 *   ・ゲームを えらぶ画面
 *   ・ポイントを つかう かくにん
 *   ・ゲームで よく使う 道具（キャンバス、ボタン長おし、ぷにまるの絵 など）
 * それぞれの ゲームは game-○○.js に あります。
 * 新しいゲームは GAMES.register({ ... }) で 足せます。
 */
var GAMES = (function () {
  'use strict';
  var list = [];
  var current = null;

  function $(id) { return document.getElementById(id); }

  function register(g) { list.push(g); }

  function refreshPoints() {
    var p = APP.data().points;
    $('games-points').textContent = p;
    $('game-points').textContent = p;
  }

  // ----- かくにんの まど -----
  // buttons: [{ label: 'はい', fn: function(){}, main: true }, ...]
  function modal(html, buttons) {
    $('modal-text').innerHTML = html;
    var box = $('modal-btns');
    box.innerHTML = '';
    buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.className = 'modal-btn' + (b.main ? ' main' : '');
      el.textContent = b.label;
      el.addEventListener('click', function () {
        closeModal();
        SOUND.tap();
        if (b.fn) b.fn();
      }, false);
      box.appendChild(el);
    });
    $('modal').className = 'modal show';
  }
  function closeModal() { $('modal').className = 'modal'; }

  // ----- ゲームを えらぶ画面 -----
  function openHub() {
    stopCurrent();
    var html = '';
    list.forEach(function (g) {
      html += '<button class="game-card" data-game="' + g.id + '">' +
        '<div class="gc-icon">' + g.icon() + '</div>' +
        '<div class="gc-text"><div class="gc-name">' + g.name + '</div>' +
        '<div class="gc-desc">' + g.desc + '</div>' +
        '<div class="gc-cost">' + (g.costText || (g.cost ? '1かい ★' + g.cost : 'むりょう')) + '</div></div>' +
        '</button>';
    });
    $('games-grid').innerHTML = html;
    refreshPoints();
    APP.show('games');
  }

  function find(id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // ポイントを はらって あそぶ（cost が 0 なら そのまま）
  function askAndPlay(g, onYes) {
    if (!g.cost) { onYes(); return; }
    var have = APP.data().points;
    if (have < g.cost) {
      modal('ポイントが たりないよ。<br>あと <b>★' + (g.cost - have) + '</b> で あそべるよ！<br><small>もんだいを といて ためよう！</small>',
        [{ label: 'わかった', main: true }]);
      return;
    }
    modal('<b>★' + g.cost + '</b> つかって<br>「' + g.name + '」で あそぶ？<br><small>（いま ★' + have + '）</small>',
      [{ label: 'やめる' }, { label: 'あそぶ！', main: true, fn: function () {
        if (APP.spend(g.cost)) { refreshPoints(); onYes(); }
      } }]);
  }

  function start(id) {
    var g = find(id);
    if (!g) return;
    askAndPlay(g, function () { launch(g); });
  }
  function launch(g) {
    stopCurrent();
    current = g;
    $('game-title').textContent = g.name;
    $('game-area').innerHTML = '';
    $('game-area').className = 'game-area game-' + g.id;
    refreshPoints();
    APP.show('game');
    g.start($('game-area'));
  }
  // もういちど（ポイントを また はらう）
  function again() {
    var g = current;
    if (!g) return;
    askAndPlay(g, function () { launch(g); });
  }
  function stopCurrent() {
    if (current && current.stop) { try { current.stop(); } catch (e) {} }
    current = null;
    $('game-area').innerHTML = '';
  }

  // =====================================================================
  //  ゲームで使う 道具
  // =====================================================================
  var kit = {};

  // キャンバスを 入れものの 大きさに あわせる（古い端末のため、こまかさは 2倍まで）
  // 返すもの: { canvas, ctx, w, h, scale }  w と h は ゲームの中の 大きさ
  kit.canvas = function (parent, gameW, gameH) {
    var cv = document.createElement('canvas');
    cv.className = 'game-canvas';
    parent.appendChild(cv);
    var o = { canvas: cv, ctx: cv.getContext('2d'), w: gameW, h: gameH, scale: 1 };
    o.fit = function () {
      var bw = parent.clientWidth, bh = parent.clientHeight;
      if (!bw || !bh) return;
      var s = Math.min(bw / gameW, bh / gameH);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.style.width = Math.floor(gameW * s) + 'px';
      cv.style.height = Math.floor(gameH * s) + 'px';
      cv.width = Math.floor(gameW * s * dpr);
      cv.height = Math.floor(gameH * s * dpr);
      o.scale = s * dpr;
      o.ctx.setTransform(o.scale, 0, 0, o.scale, 0, 0);
    };
    o.fit();
    return o;
  };

  // まいフレーム 呼ぶ（dt は 秒）。stop() で とまる
  kit.loop = function (fn) {
    var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
    var caf = window.cancelAnimationFrame || clearTimeout;
    var id = null, last = 0, alive = true;
    function step(t) {
      if (!alive) return;
      t = t || Date.now();
      var dt = last ? (t - last) / 1000 : 0;
      last = t;
      if (dt > 0.05) dt = 0.05;   // とまったあとに 一気に すすまないように
      fn(dt);
      if (alive) id = raf(step);
    }
    id = raf(step);
    return { stop: function () { alive = false; if (id !== null) caf(id); } };
  };

  // SVG の文字を 絵（Image）にする
  kit.svgImage = function (svg) {
    var img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img;
  };
  kit.puniImage = function () { return kit.svgImage(APP.charaSvg()); };

  // おしているあいだ くりかえす ボタン
  kit.hold = function (el, fn, firstDelay, repeat) {
    var t1 = null, t2 = null;
    function down(e) {
      if (e) e.preventDefault();
      up();
      el.className += ' down';
      fn();
      if (repeat) {
        t1 = setTimeout(function () { t2 = setInterval(fn, repeat); }, firstDelay || 220);
      }
    }
    function up() {
      clearTimeout(t1); clearInterval(t2); t1 = t2 = null;
      el.className = el.className.replace(/ ?down/g, '');
    }
    el.addEventListener('touchstart', down, false);
    el.addEventListener('touchend', up, false);
    el.addEventListener('touchcancel', up, false);
    el.addEventListener('mousedown', down, false);
    el.addEventListener('mouseup', up, false);
    el.addEventListener('mouseleave', up, false);
    return up;
  };

  // 角の丸い四角
  kit.roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  kit.rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };

  // ゲームの さいこう記録（学年ごとの データに 保存）
  kit.best = function (id, score) {
    var d = APP.data();
    if (!d.games) d.games = {};
    var old = d.games[id] || 0;
    if (score > old) { d.games[id] = score; APP.save(); return { best: score, isNew: true }; }
    return { best: old, isNew: false };
  };

  // ゲームオーバーの まど（もういちど / おわる）
  kit.gameOver = function (area, html, cost) {
    var el = document.createElement('div');
    el.className = 'game-over';
    el.innerHTML = '<div class="go-box">' + html +
      '<div class="go-btns"><button class="go-btn" data-go="end">おわる</button>' +
      '<button class="go-btn main" data-go="again">もういちど' + (cost ? '（★' + cost + '）' : '') + '</button></div></div>';
    area.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target;
      while (b && b !== el && !b.getAttribute('data-go')) b = b.parentNode;
      if (!b || b === el) return;
      SOUND.tap();
      if (b.getAttribute('data-go') === 'again') again(); else openHub();
    }, false);
    return el;
  };

  // ----- ボタンの しかけ -----
  function init() {
    $('games-back').addEventListener('click', function () { SOUND.tap(); APP.home(); }, false);
    $('game-back').addEventListener('click', function () {
      SOUND.tap();
      var g = current;
      if (g && g.confirmQuit) {
        modal(g.confirmQuit, [{ label: 'つづける', main: true }, { label: 'やめる', fn: openHub }]);
      } else openHub();
    }, false);
    $('games-grid').addEventListener('click', function (e) {
      var b = e.target;
      while (b && b !== this && !b.getAttribute('data-game')) b = b.parentNode;
      if (!b || b === this) return;
      SOUND.tap();
      start(b.getAttribute('data-game'));
    }, false);
    // 画面の 大きさが かわったら
    window.addEventListener('resize', function () {
      if (current && current.resize) current.resize();
    }, false);
  }
  init();

  return { register: register, openHub: openHub, modal: modal, refreshPoints: refreshPoints, kit: kit, again: again };
})();
