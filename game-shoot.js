/*
 * ぷにまるシューティング
 *   ゆびで ぷにまるを うごかすと、じどうで たまを うちます。
 *   ハートが 0 に なると おわり。ときどき ボスが でてきます。
 */
(function () {
  'use strict';

  // ===== 設定 =====
  var COST = 30;               // 1回 あそぶのに つかう ポイント
  var HEARTS = 3;              // さいしょの ハート
  var MAX_HEARTS = 5;
  var BOSS_EVERY = 45;         // 何秒ごとに ボスが でるか
  var FIRE_RATE = 0.22;        // 何秒ごとに たまを うつか
  var W = 800, H = 450;

  var area, cv, loop, img, keyFn, touchFns = [];
  var S;   // ゲームの ようす

  function $(id) { return document.getElementById(id); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function reset() {
    S = {
      p: { x: 120, y: H / 2, tx: 120, ty: H / 2, r: 26, hearts: HEARTS, inv: 0 },
      shots: [], enemies: [], bullets: [], items: [], parts: [],
      fire: 0, spawn: 1, time: 0, bossTimer: BOSS_EVERY, boss: null, bossCount: 0,
      power: 0, score: 0, over: false, msg: null, keys: {}
    };
  }

  // ===== てき =====
  var TYPES = {
    cloud: { hp: 1, r: 24, speed: 120, score: 10 },
    ghost: { hp: 2, r: 24, speed: 150, score: 20 },
    rock:  { hp: 3, r: 30, speed: 210, score: 30 }
  };
  function addEnemy() {
    var lv = Math.min(S.time / 60, 3);
    var r = Math.random(), type = r < 0.5 - lv * 0.1 ? 'cloud' : r < 0.82 - lv * 0.05 ? 'ghost' : 'rock';
    var t = TYPES[type];
    S.enemies.push({ type: type, x: W + 40, y: rnd(40, H - 40), baseY: 0, hp: t.hp, r: t.r,
      vx: -t.speed * (1 + lv * 0.25) * rnd(0.85, 1.15), t: rnd(0, 6), hit: 0, shoot: rnd(1.5, 3) });
    var e = S.enemies[S.enemies.length - 1];
    e.baseY = e.y;
  }
  function addBoss() {
    S.bossCount++;
    var hp = 40 + S.bossCount * 25;
    S.boss = { x: W + 100, y: H / 2, r: 70, hp: hp, max: hp, t: 0, hit: 0, shoot: 1.5, enter: true };
    S.msg = { text: 'ボスが きた！', t: 2 };
    SOUND.beep(200, 400, 0.5, 'square', 0.15);
  }

  // ===== まいフレーム =====
  function update(dt) {
    if (!S.over) step(dt);
    else S.parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; });
    draw();
  }

  function step(dt) {
    var p = S.p;
    S.time += dt;
    // キーボード
    var k = S.keys, sp = 380 * dt;
    if (k.ArrowUp) p.ty -= sp; if (k.ArrowDown) p.ty += sp;
    if (k.ArrowLeft) p.tx -= sp; if (k.ArrowRight) p.tx += sp;
    p.tx = Math.max(30, Math.min(W * 0.55, p.tx));
    p.ty = Math.max(48, Math.min(H - 30, p.ty));
    p.x += (p.tx - p.x) * Math.min(1, dt * 14);
    p.y += (p.ty - p.y) * Math.min(1, dt * 14);
    if (p.inv > 0) p.inv -= dt;
    if (S.power > 0) S.power -= dt;

    // たまを うつ
    S.fire -= dt;
    if (S.fire <= 0) {
      S.fire = FIRE_RATE;
      S.shots.push({ x: p.x + 24, y: p.y, vx: 620, vy: 0 });
      if (S.power > 0) {
        S.shots.push({ x: p.x + 20, y: p.y - 8, vx: 600, vy: -150 });
        S.shots.push({ x: p.x + 20, y: p.y + 8, vx: 600, vy: 150 });
      }
      SOUND.beep(1200, 900, 0.03, 'square', 0.03);
    }

    // てきを だす
    if (!S.boss) {
      S.bossTimer -= dt;
      S.spawn -= dt;
      if (S.spawn <= 0) { addEnemy(); S.spawn = Math.max(0.35, 1.2 - S.time / 120); }
      if (S.bossTimer <= 0 && S.enemies.length < 3) addBoss();
    }

    // うごかす
    S.shots.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; });
    S.shots = S.shots.filter(function (s) { return s.x < W + 20 && s.y > -20 && s.y < H + 20 && !s.dead; });
    S.enemies.forEach(function (e) {
      e.t += dt; e.x += e.vx * dt;
      if (e.type === 'ghost') e.y = e.baseY + Math.sin(e.t * 3) * 50;
      if (e.hit > 0) e.hit -= dt;
      if (e.type === 'ghost' && e.x < W - 60) {
        e.shoot -= dt;
        if (e.shoot <= 0) { e.shoot = 99; aimBullet(e.x, e.y, 200); }
      }
    });
    S.enemies = S.enemies.filter(function (e) { return e.x > -60 && e.hp > 0; });
    if (S.boss) bossStep(dt);
    S.bullets.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; });
    S.bullets = S.bullets.filter(function (b) { return b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20 && !b.dead; });
    S.items.forEach(function (it) { it.x -= 120 * dt; it.t += dt; });
    S.items = S.items.filter(function (it) { return it.x > -30 && !it.dead; });
    S.parts.forEach(function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; });
    S.parts = S.parts.filter(function (q) { return q.t > 0; });
    if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }

    // あたりはんてい
    S.shots.forEach(function (s) {
      S.enemies.forEach(function (e) {
        if (!s.dead && e.hp > 0 && near(s, e, e.r + 6)) {
          s.dead = true; e.hp--; e.hit = 0.1;
          if (e.hp <= 0) kill(e);
        }
      });
      var b = S.boss;
      if (b && !s.dead && !b.enter && near(s, b, b.r)) {
        s.dead = true; b.hp--; b.hit = 0.08;
        if (b.hp <= 0) killBoss();
      }
    });
    if (p.inv <= 0) {
      var hurt = false;
      S.enemies.forEach(function (e) { if (e.hp > 0 && near(p, e, e.r + p.r - 8)) { hurt = true; e.hp = 0; boom(e.x, e.y, '#bbb'); } });
      S.bullets.forEach(function (b) { if (!b.dead && near(p, b, p.r - 6 + 7)) { hurt = true; b.dead = true; } });
      if (S.boss && near(p, S.boss, S.boss.r + p.r - 14)) hurt = true;
      if (hurt) damage();
    }
    S.items.forEach(function (it) {
      if (!it.dead && near(p, it, p.r + 16)) {
        it.dead = true;
        if (it.type === 'star') { S.power = 10; S.msg = { text: '3れんぱつ！', t: 1.2 }; }
        else { p.hearts = Math.min(MAX_HEARTS, p.hearts + 1); S.msg = { text: 'ハート +1', t: 1.2 }; }
        SOUND.levelup();
      }
    });
  }

  function bossStep(dt) {
    var b = S.boss;
    b.t += dt;
    if (b.hit > 0) b.hit -= dt;
    if (b.enter) { b.x -= 120 * dt; if (b.x <= W - 130) b.enter = false; return; }
    b.y = H / 2 + Math.sin(b.t * 0.9) * (H / 2 - 90);
    b.shoot -= dt;
    if (b.shoot <= 0) {
      b.shoot = Math.max(0.7, 1.6 - S.bossCount * 0.15);
      var n = Math.min(5, 2 + S.bossCount);
      for (var i = 0; i < n; i++) {
        var a = Math.PI + (i - (n - 1) / 2) * 0.28;
        S.bullets.push({ x: b.x - 50, y: b.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220 });
      }
    }
  }

  function aimBullet(x, y, speed) {
    var dx = S.p.x - x, dy = S.p.y - y, l = Math.sqrt(dx * dx + dy * dy) || 1;
    S.bullets.push({ x: x, y: y, vx: dx / l * speed, vy: dy / l * speed });
  }
  function near(a, b, r) { var dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy < r * r; }

  function kill(e) {
    S.score += TYPES[e.type].score;
    boom(e.x, e.y, e.type === 'rock' ? '#a1887f' : e.type === 'ghost' ? '#ce93d8' : '#90caf9');
    SOUND.beep(500, 150, 0.1, 'square', 0.08);
    var r = Math.random();
    if (r < 0.06) S.items.push({ type: 'star', x: e.x, y: e.y, t: 0 });
    else if (r < 0.09) S.items.push({ type: 'heart', x: e.x, y: e.y, t: 0 });
  }
  function killBoss() {
    var b = S.boss;
    S.score += 500 * S.bossCount;
    for (var i = 0; i < 4; i++) boom(b.x + rnd(-40, 40), b.y + rnd(-40, 40), '#ffd54f');
    S.items.push({ type: 'heart', x: b.x, y: b.y, t: 0 });
    S.boss = null;
    S.bossTimer = BOSS_EVERY;
    S.bullets = [];
    S.msg = { text: 'ボスを たおした！', t: 2 };
    SOUND.fanfare();
  }
  function boom(x, y, color) {
    for (var i = 0; i < 10; i++) {
      var a = rnd(0, 6.3), v = rnd(60, 200);
      S.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(0.3, 0.6), c: color });
    }
  }
  function damage() {
    var p = S.p;
    p.hearts--; p.inv = 2;
    SOUND.wrong();
    if (p.hearts <= 0) gameOver();
  }

  function gameOver() {
    S.over = true;
    boom(S.p.x, S.p.y, '#8fd3f4');
    var r = GAMES.kit.best('shoot', S.score);
    setTimeout(function () {
      if (!area) return;
      GAMES.kit.gameOver(area, '<div class="go-title">ゲームオーバー</div><div class="go-score">' + S.score + ' てん</div>' +
        '<div class="go-sub">' + (r.isNew ? 'さいこう きろく こうしん！' : 'さいこう きろく：' + r.best + ' てん') + '</div>', COST);
      if (r.isNew) SOUND.fanfare();
    }, 900);
  }

  // ===== かく =====
  function draw() {
    var c = cv.ctx, i;
    // そら
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#bfe4ff'); g.addColorStop(1, '#fff4e0');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // うしろの くも
    c.fillStyle = 'rgba(255,255,255,0.7)';
    for (i = 0; i < 5; i++) {
      var bx = ((i * 211 - S.time * (30 + i * 8)) % (W + 200) + W + 200) % (W + 200) - 100, by = 50 + i * 85;
      c.beginPath(); c.arc(bx, by, 26, 0, 7); c.arc(bx + 30, by - 10, 30, 0, 7); c.arc(bx + 62, by, 24, 0, 7); c.fill();
    }
    // アイテム
    S.items.forEach(function (it) {
      var y = it.y + Math.sin(it.t * 5) * 5;
      if (it.type === 'star') { c.fillStyle = '#ffd23f'; star(c, it.x, y, 16, 7); }
      else heart(c, it.x, y, 16, '#ff5c8a');
    });
    // てき
    S.enemies.forEach(function (e) { drawEnemy(c, e); });
    if (S.boss) drawBoss(c, S.boss);
    // たま
    c.fillStyle = '#ff9800';
    S.shots.forEach(function (s) { c.beginPath(); c.arc(s.x, s.y, 7, 0, 7); c.fill(); });
    c.fillStyle = '#7b1fa2';
    S.bullets.forEach(function (b) { c.beginPath(); c.arc(b.x, b.y, 7, 0, 7); c.fill(); });
    // ぷにまる
    var p = S.p;
    if (!S.over && (p.inv <= 0 || Math.floor(p.inv * 10) % 2 === 0)) {
      if (img && img.complete && img.naturalWidth !== 0) c.drawImage(img, p.x - 34, p.y - 40, 68, 68);
      else { c.fillStyle = '#8fd3f4'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
    }
    // はへん
    S.parts.forEach(function (q) { c.globalAlpha = Math.max(0, q.t * 2); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, 5, 0, 7); c.fill(); });
    c.globalAlpha = 1;
    // 上の じょうほう
    for (i = 0; i < MAX_HEARTS; i++) if (i < p.hearts) heart(c, 26 + i * 34, 26, 14, '#ff5c8a');
    c.fillStyle = '#5a4630'; c.font = 'bold 26px sans-serif'; c.textAlign = 'right';
    c.fillText(S.score + ' てん', W - 16, 36);
    if (S.power > 0) { c.fillStyle = '#ff9800'; c.font = 'bold 18px sans-serif'; c.textAlign = 'left'; c.fillText('3れんぱつ ' + Math.ceil(S.power), 14, 66); }
    if (S.boss) {
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(W / 2 - 150, 16, 300, 14);
      c.fillStyle = '#e53935'; c.fillRect(W / 2 - 150, 16, 300 * Math.max(0, S.boss.hp / S.boss.max), 14);
    }
    if (S.msg) {
      c.globalAlpha = Math.min(1, S.msg.t * 2);
      c.fillStyle = '#e65100'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center';
      c.fillText(S.msg.text, W / 2, H / 2 - 60);
      c.globalAlpha = 1;
    }
  }

  function heart(c, x, y, s, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
    c.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
    c.fill();
  }
  function star(c, x, y, r, r2) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  function face(c, x, y, s, angry) {
    c.fillStyle = '#333';
    c.beginPath(); c.arc(x - s * 0.35, y, s * 0.12, 0, 7); c.arc(x + s * 0.15, y, s * 0.12, 0, 7); c.fill();
    if (angry) {
      c.strokeStyle = '#333'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - s * 0.55, y - s * 0.35); c.lineTo(x - s * 0.2, y - s * 0.2);
      c.moveTo(x + s * 0.35, y - s * 0.35); c.lineTo(x, y - s * 0.2); c.stroke();
    }
  }
  function drawEnemy(c, e) {
    var x = e.x, y = e.y, r = e.r;
    if (e.type === 'cloud') {
      c.fillStyle = e.hit > 0 ? '#fff' : '#78909c';
      c.beginPath(); c.arc(x - 14, y + 4, r * 0.7, 0, 7); c.arc(x + 4, y - 6, r * 0.85, 0, 7); c.arc(x + 18, y + 6, r * 0.65, 0, 7); c.fill();
      face(c, x, y, r, true);
    } else if (e.type === 'ghost') {
      c.fillStyle = e.hit > 0 ? '#fff' : '#ba68c8';
      c.beginPath(); c.arc(x, y - 4, r, Math.PI, 0);
      c.lineTo(x + r, y + r * 0.8);
      for (var i = 0; i < 4; i++) c.lineTo(x + r - (i + 0.5) * r / 2, y + r * (i % 2 ? 0.8 : 0.4));
      c.lineTo(x - r, y + r * 0.8); c.closePath(); c.fill();
      face(c, x, y - 6, r, false);
    } else {
      c.fillStyle = e.hit > 0 ? '#fff' : '#8d6e63';
      c.beginPath();
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4 + e.t, rr = r * (k % 2 ? 0.85 : 1); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      c.closePath(); c.fill();
      face(c, x, y, r, true);
    }
  }
  function drawBoss(c, b) {
    var x = b.x, y = b.y, r = b.r;
    c.fillStyle = b.hit > 0 ? '#fff' : '#455a64';
    c.beginPath(); c.arc(x - 40, y + 10, r * 0.65, 0, 7); c.arc(x, y - 20, r * 0.8, 0, 7); c.arc(x + 40, y + 10, r * 0.65, 0, 7); c.arc(x, y + 25, r * 0.6, 0, 7); c.fill();
    c.fillStyle = '#ffeb3b';
    c.beginPath(); c.arc(x - 30, y - 5, 12, 0, 7); c.arc(x + 10, y - 5, 12, 0, 7); c.fill();
    c.fillStyle = '#d50000';
    c.beginPath(); c.arc(x - 33, y - 3, 6, 0, 7); c.arc(x + 7, y - 3, 6, 0, 7); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x - 48, y - 28); c.lineTo(x - 18, y - 18); c.moveTo(x + 28, y - 28); c.lineTo(x - 2, y - 18); c.stroke();
    c.fillStyle = '#ffd23f';
    c.beginPath(); c.moveTo(x - 10, y + 40); c.lineTo(x - 24, y + 70); c.lineTo(x - 8, y + 66); c.lineTo(x - 16, y + 92); c.lineTo(x + 10, y + 58); c.lineTo(x - 4, y + 62); c.closePath(); c.fill();
  }

  // ===== ゆびで うごかす =====
  function pos(ev) {
    var t = ev.touches ? ev.touches[0] : ev;
    var rect = cv.canvas.getBoundingClientRect();
    return { x: (t.clientX - rect.left) / rect.width * W, y: (t.clientY - rect.top) / rect.height * H };
  }
  function bindTouch() {
    var el = cv.canvas, dragging = false, start = null, pstart = null;
    function down(e) {
      if (S.over) return;
      e.preventDefault(); dragging = true;
      start = pos(e); pstart = { x: S.p.tx, y: S.p.ty };
    }
    function moveFn(e) {
      if (!dragging || S.over) return;
      e.preventDefault();
      var q = pos(e);
      // ゆびが うごいた ぶんだけ うごく（ゆびで ぷにまるが かくれないように）
      S.p.tx = pstart.x + (q.x - start.x) * 1.3;
      S.p.ty = pstart.y + (q.y - start.y) * 1.3;
    }
    function up() { dragging = false; }
    var list = [['touchstart', down], ['touchmove', moveFn], ['touchend', up], ['touchcancel', up], ['mousedown', down], ['mousemove', moveFn], ['mouseup', up], ['mouseleave', up]];
    list.forEach(function (l) { el.addEventListener(l[0], l[1], false); });
    touchFns = list;
  }

  GAMES.register({
    id: 'shoot',
    name: 'ぷにまるシューティング',
    desc: 'ゆびで うごかして てきを やっつけよう',
    cost: COST,
    confirmQuit: 'シューティングを やめる？（ポイントは もどらないよ）',
    icon: function () {
      return '<svg viewBox="0 0 100 100"><circle cx="30" cy="55" r="20" fill="#8fd3f4"/><circle cx="25" cy="52" r="3" fill="#333"/><circle cx="37" cy="52" r="3" fill="#333"/>' +
        '<circle cx="62" cy="55" r="6" fill="#ff9800"/><circle cx="80" cy="55" r="6" fill="#ff9800"/><path d="M78 22 l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 Z" fill="#ffd23f"/></svg>';
    },
    start: function (el) {
      area = el;
      reset();
      img = GAMES.kit.puniImage();
      var box = document.createElement('div');
      box.className = 'sh-box';
      el.appendChild(box);
      var tip = document.createElement('div');
      tip.className = 'sh-tip';
      tip.textContent = el.clientHeight > el.clientWidth ? 'よこむきに すると 大きく なるよ' : 'ゆびで がめんを なぞると うごくよ';
      el.appendChild(tip);
      cv = GAMES.kit.canvas(box, W, H);
      bindTouch();
      keyFn = function (e) {
        if (/^Arrow/.test(e.key)) { S.keys[e.key] = e.type === 'keydown'; e.preventDefault(); }
      };
      document.addEventListener('keydown', keyFn, false);
      document.addEventListener('keyup', keyFn, false);
      loop = GAMES.kit.loop(update);
    },
    resize: function () { if (cv) cv.fit(); },
    stop: function () {
      if (loop) loop.stop();
      document.removeEventListener('keydown', keyFn, false);
      document.removeEventListener('keyup', keyFn, false);
      area = null;
    }
  });
})();
