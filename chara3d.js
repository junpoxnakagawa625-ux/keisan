/*
 * 3Dの ぷにまる（たまご・あかちゃん・こども）
 * 画像は使わず、丸い形を組み合わせて作っています。Three.js は three/ フォルダの中のもの（ネット不要）。
 * 古いタブレットでも動くように、むずかしい書き方は使っていません。保存データには さわりません。
 *
 *   var p = CHARA3D.mount(いれもの, { onReady: 3Dが出た, onFail: 出せなかった（2Dのまま）, onLevel: 画質が変わった, quality: 0〜3（省くと自動）, form: 'egg' / 'baby' / 'child' });
 *   p.joy();      よろこぶ（ジャンプ＋紙ふぶき）
 *   p.destroy();  かたづける
 */
var CHARA3D = (function () {
  'use strict';
  var LIB = 'three/three.min.js';
  // 画質。上から順に、重いときは自動で下がる。いちばん下でも重ければ 2D にもどす
  var LEVELS = [
    { name: 'きれい', ratio: 2, shadow: 1024, confetti: 90, fps: 60 },
    { name: 'ふつう', ratio: 1.25, shadow: 512, confetti: 60, fps: 60 },
    { name: 'かるい', ratio: 1, shadow: 0, confetti: 40, fps: 60 },
    { name: 'とてもかるい', ratio: 0.7, shadow: 0, confetti: 24, fps: 30 }
  ];
  var SLOW_MS = 34;       // 1コマが これより長いと「重い」（およそ 30コマ/秒）
  var GIVE_UP_MS = 90;    // いちばん軽くしても これより長いなら 2D にする

  var lastLevel = 0;      // 下げた画質は、アプリを閉じるまで おぼえておく（保存はしない）
  var waiting = null;
  function loadThree(ok, ng) {
    if (window.THREE) { ok(); return; }
    if (waiting) { waiting.push([ok, ng]); return; }
    waiting = [[ok, ng]];
    var s = document.createElement('script'), done = false;
    function end(good) {
      if (done) return; done = true; clearTimeout(timer);
      var list = waiting; waiting = null;
      for (var i = 0; i < list.length; i++) list[i][good && window.THREE ? 0 : 1]();
    }
    var timer = setTimeout(function () { end(false); }, 20000);
    s.onload = function () { end(true); }; s.onerror = function () { end(false); };
    s.src = LIB; document.head.appendChild(s);
  }

  /* ---------- 粘土の形を作る道具 ---------- */
  function tools() {
    var T = window.THREE;
    // 手でこねたような、ほんの少しの でこぼこ
    function bump(x, y, z, k) { return 1 + k * (Math.sin(x * 5.1 + y * 3.3) + Math.sin(y * 6.7 - z * 4.1) + Math.sin(z * 5.9 + x * 2.7)) / 3; }
    // 球の形を f で変えて、なめらかな面にする
    function shape(w, h, f) {
      var g = new T.SphereBufferGeometry(1, w, h), p = g.attributes.position, v = new T.Vector3(), i;
      for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
      g.computeVertexNormals();
      var n = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3(), row = w + 1;
      for (i = 0; i <= h; i++) {                       // 球の つなぎ目を消す
        a.fromBufferAttribute(n, i * row); b.fromBufferAttribute(n, i * row + w); a.add(b).normalize();
        n.setXYZ(i * row, a.x, a.y, a.z); n.setXYZ(i * row + w, a.x, a.y, a.z);
      }
      return g;
    }
    function ball(rx, ry, rz, k, seg) {
      seg = seg || 20; k = k === undefined ? 0.02 : k;
      return shape(seg, Math.round(seg * 0.7), function (v) { var b = bump(v.x, v.y, v.z, k); v.set(v.x * rx * b, v.y * ry * b, v.z * rz * b); });
    }
    function at(g, x, y, z, rx, ry, rz) {
      var m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0));
      m.setPosition(x, y, z); g.applyMatrix4(m); return g;
    }
    // 色のちがう形を 1つにまとめる（描く回数が減って、古い端末でも軽い）
    function merge(parts) {
      var pos = [], nor = [], col = [], idx = [], base = 0;
      parts.forEach(function (q) {
        var g = q[0], c = new T.Color(q[1]).convertSRGBToLinear(), p = g.attributes.position, n = g.attributes.normal, i;
        for (i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
        for (i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
        base += p.count; g.dispose();
      });
      var o = new T.BufferGeometry();
      o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); o.setIndex(idx); return o;
    }
    return { shape: shape, ball: ball, at: at, merge: merge, bump: bump };
  }

  /* ---------- たまご ---------- */
  function makeEgg(mat) {
    var T = window.THREE, K = tools(), root = new T.Group(), body = new T.Group(), parts = []; root.add(body);
    function egg(v, k) { var b = K.bump(v.x, v.y, v.z, 0.012) * k; v.set(v.x * 0.72 * b, 0.8 + v.y * (v.y > 0 ? 1.02 : 0.78) * b, v.z * 0.72 * b); }
    parts.push([K.shape(56, 40, function (v) { egg(v, 1); }), '#fff3d6']);
    // まわりに ぐるっと 水玉
    [[-0.35, 0.35, 0.9, 0.19], [0.42, -0.12, 0.9, 0.25], [-0.25, -0.5, 0.85, 0.15], [0.35, 0.62, 0.7, 0.12], [1, 0.3, -0.1, 0.2], [-1, -0.1, 0, 0.23], [0.3, 0.3, -1, 0.24], [-0.5, -0.35, -0.8, 0.17], [-0.45, 0.6, -0.6, 0.14], [0.75, -0.5, -0.6, 0.16]].forEach(function (q) {
      var c = new T.Vector3(q[0], q[1], q[2]).normalize(), a = new T.Vector3(0, 1, 0).cross(c).normalize(), b = new T.Vector3().crossVectors(c, a);
      parts.push([K.shape(20, 12, function (v) { var x = v.x * q[3], y = v.y * q[3], z = v.z; v.copy(c).addScaledVector(a, x).addScaledVector(b, y).normalize(); egg(v, 1 + z * 0.028); }), '#7fcdf5']);
    });
    var m = new T.Mesh(K.merge(parts), mat); m.castShadow = m.receiveShadow = true; body.add(m);
    function none() { return new T.Group(); }
    return { root: root, body: body, tail: none(), fins: [none(), none()], feet: [none(), none()], eyes: [none(), none()], smiles: [none(), none()], mouth: none(), open: none(), size: 0.75 };
  }

  /* ---------- ぷにまる（あかちゃん・こども） ---------- */
  function makePuni(mat, baby) {
    var T = window.THREE, K = tools(), ball = K.ball, at = K.at;
    var BLUE = '#7fcdf5', DEEP = '#4fa9e0', PALE = '#d8f1ff', PINK = '#ff9fb8', INK = '#2b2f3a';
    var Y0 = 0.56, RX = 0.98, RZ = 0.88;
    function radius(t) { return t >= 0 ? Math.sqrt(Math.max(0, 1 - t * t)) : Math.pow(Math.max(0, 1 - Math.pow(-t, 2.6)), 1 / 2.6); }
    function height(t) { return t >= 0 ? Y0 + t * 1.0 : Y0 + t * 0.48; }
    function front(x, y) {                               // からだの表面の z
      var t = y >= Y0 ? (y - Y0) / 1.0 : (y - Y0) / 0.48, r = radius(Math.max(-1, Math.min(1, t)));
      return RZ * Math.sqrt(Math.max(0, r * r - x * x / (RX * RX)));
    }
    // 表面に ぺたっと はりつけた粘土
    function patch(cx, cy, rx, ry, thick, half) {
      return K.shape(28, 16, function (v) {
        var y = half && v.y > 0 ? v.y * 0.12 : v.y, X = cx + rx * v.x, Y = cy + ry * y;
        v.set(X, Y, front(X, Y) + v.z * thick);
      });
    }
    function add(parent, parts, shadow) { var m = new T.Mesh(K.merge(parts), mat); m.castShadow = shadow !== false; m.receiveShadow = shadow !== false; parent.add(m); return m; }

    var root = new T.Group(), body = new T.Group(); root.add(body);
    var torso = K.shape(64, 44, function (v) {
      // 大きなゆがみ ＋ 指でおしたような小さなくぼみ
      var t = v.y, h = Math.sqrt(v.x * v.x + v.z * v.z) || 1, r = radius(t) * K.bump(v.x, v.y, v.z, 0.02) * (1 + 0.004 * Math.sin(v.x * 17 + v.y * 9) * Math.sin(v.y * 19 - v.z * 13));
      v.set(v.x / h * r * RX, height(t), v.z / h * r * RZ);
    });
    var skin = [
      [torso, BLUE],
      [patch(0, 0.39, 0.46, 0.25, 0.055), PALE],
      [patch(-0.59, 0.76, 0.14, 0.09, 0.045), PINK], [patch(0.59, 0.76, 0.14, 0.09, 0.045), PINK],
      // せなかの もよう
      [at(ball(0.12, 0.12, 0.04, 0.02, 14), -0.42, 0.98, -0.68, 0.35, 0.5), PALE], [at(ball(0.09, 0.09, 0.04, 0.02, 14), 0.45, 0.85, -0.74, 0.25, -0.5), PALE], [at(ball(0.07, 0.07, 0.04, 0.02, 14), 0.3, 1.16, -0.62, 0.6, -0.3), PALE]
    ];
    // あたまの ひれ と、せなかの ひれ（まわすと見える）
    if (!baby) skin.push([at(ball(0.11, 0.21, 0.18), 0, 1.6, -0.03, -0.35), DEEP], [at(ball(0.075, 0.15, 0.13), 0, 1.44, -0.4, -0.95), DEEP], [at(ball(0.065, 0.12, 0.11), 0, 1.12, -0.72, -1.3), DEEP]);
    add(body, skin);
    // しっぽ
    var tail = new T.Group(); tail.position.set(0, 0.36, -0.78); body.add(tail);
    if (!baby) add(tail, [[at(ball(0.24, 0.2, 0.26), 0, 0, -0.06), BLUE], [at(ball(0.15, 0.13, 0.2), 0, 0.06, -0.3), BLUE],
      [at(ball(0.21, 0.07, 0.12), -0.15, 0.13, -0.5, 0, 0.6, 0.15), DEEP], [at(ball(0.21, 0.07, 0.12), 0.15, 0.13, -0.5, 0, -0.6, -0.15), DEEP]]);
    // 手の ひれ
    function fin(s) {
      var g = new T.Group(); g.position.set(s * 0.9, 0.74, 0.05); body.add(g);
      if (!baby) add(g, [[at(ball(0.15, 0.13, 0.12), s * 0.05, 0, 0), BLUE], [at(ball(0.25, 0.085, 0.09), s * 0.23, 0.15, 0, 0, 0, s * 0.75), DEEP],
        [at(ball(0.26, 0.085, 0.09), s * 0.29, 0.02, 0, 0, 0, s * 0.1), DEEP], [at(ball(0.2, 0.08, 0.085), s * 0.22, -0.1, 0, 0, 0, s * -0.5), DEEP]]);
      return g;
    }
    function foot(s) { var g = new T.Group(); g.position.set(s * 0.37, 0.12, 0.2); root.add(g); if (!baby) add(g, [[ball(0.26, 0.13, 0.33), DEEP]]); return g; }
    function eye(s) {
      var g = new T.Group(), x = s * 0.33, y = 1.0; g.position.set(x, y, front(x, y)); g.rotation.set(-0.38, s * 0.3, 0); body.add(g);
      add(g, [[ball(0.105, 0.145, 0.06, 0), INK], [at(ball(0.04, 0.045, 0.02, 0, 12), 0.03, 0.055, 0.053), '#ffffff'], [at(ball(0.018, 0.02, 0.012, 0, 10), -0.035, -0.05, 0.053), '#ffffff']], false);
      return g;
    }
    function arc(r, tube, len) {
      // 両はしが丸い、粘土のひも
      var g = new T.TorusBufferGeometry(r, tube, 10, 22, len), e = len;
      return [[g, INK], [at(ball(tube, tube, tube, 0, 10), r, 0, 0), INK], [at(ball(tube, tube, tube, 0, 10), Math.cos(e) * r, Math.sin(e) * r, 0), INK]];
    }
    function smileEye(s) { var g = new T.Group(), x = s * 0.33, y = 0.96; g.position.set(x, y, front(x, y) + 0.015); g.rotation.set(-0.38, s * 0.3, 0); body.add(g); add(g, arc(0.105, 0.026, Math.PI), false); g.visible = false; return g; }
    var mouth = new T.Group(); mouth.position.set(0, 0.83, front(0, 0.78) + 0.005); mouth.rotation.set(-0.2, 0, Math.PI + 0.35); body.add(mouth);
    add(mouth, arc(0.12, 0.022, Math.PI - 0.7), false);
    var open = add(body, [[patch(0, 0.88, 0.17, 0.18, 0.03, true), '#8c2f45'], [patch(0, 0.775, 0.095, 0.05, 0.045), '#ff8fa3']], false); open.visible = false;
    if (baby) { body.position.y = -0.06; root.scale.setScalar(0.74); }

    return { root: root, body: body, tail: tail, fins: [fin(-1), fin(1)], feet: [foot(-1), foot(1)], eyes: [eye(-1), eye(1)], smiles: [smileEye(-1), smileEye(1)], mouth: mouth, open: open, size: baby ? 0.74 : 1 };
  }

  /* ---------- 野原 ---------- */
  function makeField(scene, mat) {
    var T = window.THREE, K = tools(), ball = K.ball, at = K.at, parts = [], i;
    parts.push([at(ball(11, 1.6, 9, 0.004, 48), 0, -1.6, 0), '#8fd46b']);
    parts.push([at(ball(13, 2.6, 5, 0.02, 36), -9.5, -1.7, -9), '#79c65e'], [at(ball(15, 3.2, 5, 0.02, 36), 10, -2, -11), '#69b957'], [at(ball(7, 2.2, 4, 0.02, 30), 0.5, -1.3, -13), '#a4dc80']);
    function tree(x, y, z, s) {
      parts.push([at(ball(0.13 * s, 0.5 * s, 0.13 * s, 0.03, 12), x, y + 0.4 * s, z), '#b98252'], [at(ball(0.55 * s, 0.5 * s, 0.5 * s, 0.04, 16), x, y + 1.15 * s, z), '#4fae62'],
        [at(ball(0.38 * s, 0.35 * s, 0.36 * s, 0.04, 14), x - 0.38 * s, y + 0.92 * s, z + 0.1), '#5bbb6b'], [at(ball(0.36 * s, 0.34 * s, 0.35 * s, 0.04, 14), x + 0.36 * s, y + 0.98 * s, z + 0.1), '#66c574']);
    }
    tree(-3.1, -0.35, -3.4, 1.15); tree(3.4, -0.45, -4.2, 1.35); tree(-5, 0.3, -7, 1.3); tree(1.6, 0.5, -10.5, 1.2);
    function groundY(x, z) { return -1.6 + 1.6 * Math.sqrt(Math.max(0, 1 - x * x / 121 - z * z / 81)); }
    function flower(x, z, c, s) {
      var y = groundY(x, z) + 0.16 * s, a;
      parts.push([at(ball(0.02, 0.1 * s, 0.02, 0, 8), x, y - 0.08 * s, z), '#4fae62']);
      for (var k = 0; k < 5; k++) { a = k * Math.PI * 2 / 5; parts.push([at(ball(0.055 * s, 0.055 * s, 0.03 * s, 0, 8), x + Math.cos(a) * 0.075 * s, y + 0.05 + Math.sin(a) * 0.075 * s, z), c]); }
      parts.push([at(ball(0.045 * s, 0.045 * s, 0.04 * s, 0, 8), x, y + 0.05, z + 0.02), '#ffd24d']);
    }
    var F = [[-1.75, 0.9, '#ffffff', 1.2], [-1.35, 1.5, '#ff9fc0', 1], [1.7, 1.1, '#ffffff', 1.25], [1.3, 1.65, '#ffb35c', 1], [-2.3, -0.6, '#ffb35c', 1.1], [2.4, -0.5, '#ff9fc0', 1.2], [-1.5, -2, '#ffffff', 1], [1.6, -2.2, '#c9a6ff', 1.1], [0.2, -2.8, '#ff9fc0', 1], [2.2, 0.4, '#c9a6ff', 0.9]];
    for (i = 0; i < F.length; i++) flower(F[i][0], F[i][1], F[i][2], F[i][3]);
    parts.push([at(ball(0.3, 0.17, 0.24, 0.06, 14), -2.5, -0.02, 0.5), '#d6d2c8'], [at(ball(0.19, 0.12, 0.17, 0.06, 12), -2.1, -0.02, 0.75), '#e6e2d8']);
    var land = new T.Mesh(K.merge(parts), mat); land.receiveShadow = true; scene.add(land);
    // 雲（ゆっくり流れる）と おひさま。空は いれものの背景色
    var clouds = [], sky = new T.MeshBasicMaterial({ vertexColors: true });
    [[-2.6, 4.2, -9, 1], [3, 4.9, -10, 1.2], [0.4, 5.9, -12, 0.8]].forEach(function (q) {
      var s = q[3], m = new T.Mesh(K.merge([[at(ball(0.75 * s, 0.42 * s, 0.4, 0.03, 16), 0, 0, 0), '#ffffff'], [at(ball(0.5 * s, 0.34 * s, 0.35, 0.03, 14), -0.65 * s, -0.08, 0.05), '#f6fbff'], [at(ball(0.55 * s, 0.36 * s, 0.35, 0.03, 14), 0.65 * s, -0.06, 0.05), '#f6fbff']]), sky);
      m.position.set(q[0], q[1], q[2]); scene.add(m); clouds.push(m);
    });
    return clouds;
  }

  /* ---------- 紙ふぶき（1回の描画で全部かく） ---------- */
  function makeConfetti(scene) {
    var T = window.THREE, MAX = 180, COL = ['#ff6b81', '#ffc93c', '#4fc3f7', '#81c784', '#ba8cff', '#ff9f5a'];
    var pos = new Float32Array(MAX * 12), col = new Float32Array(MAX * 12), idx = [], P = [], i, k;
    for (i = 0; i < MAX; i++) { k = i * 4; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); P.push({ on: false }); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx);
    var m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; scene.add(m);
    var a = new T.Vector3(), b = new T.Vector3(), e = new T.Euler();
    return {
      burst: function (n) {
        for (var i = 0; i < MAX && n > 0; i++) {
          var p = P[i]; if (p.on) continue; n--;
          var w = Math.random() * 6.283, s = 0.6 + Math.random() * 1.7, c = new T.Color(COL[i % COL.length]).convertSRGBToLinear();
          p.on = true; p.x = Math.cos(w) * 0.3; p.y = 1.5; p.z = 0.4 + Math.sin(w) * 0.3; p.vx = Math.cos(w) * s; p.vz = Math.sin(w) * s * 0.6; p.vy = 3 + Math.random() * 2.6;
          p.r = [Math.random() * 6, Math.random() * 6, Math.random() * 6]; p.s = 0.045 + Math.random() * 0.035; p.k = 3 + Math.random() * 5; p.t = Math.random() * 6;
          for (var j = 0; j < 4; j++) { col[i * 12 + j * 3] = c.r; col[i * 12 + j * 3 + 1] = c.g; col[i * 12 + j * 3 + 2] = c.b; }
        }
        g.attributes.color.needsUpdate = true; m.visible = true;
      },
      step: function (dt) {
        if (!m.visible) return; var any = false;
        for (var i = 0; i < MAX; i++) {
          var p = P[i], o = i * 12, j;
          if (p.on) {
            p.t += dt; p.vy = Math.max(-1.15, p.vy - 6.5 * dt); p.vx *= 1 - 0.9 * dt; p.vz *= 1 - 0.9 * dt;
            p.x += (p.vx + Math.sin(p.t * 4) * 0.35) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r[0] += p.k * dt; p.r[2] += p.k * 0.6 * dt;
            if (p.y < -0.1) p.on = false;
          }
          if (!p.on) { for (j = 0; j < 12; j++) pos[o + j] = 0; continue; }
          any = true; e.set(p.r[0], p.r[1], p.r[2]); a.set(p.s, 0, 0).applyEuler(e); b.set(0, p.s * 1.5, 0).applyEuler(e);
          for (j = 0; j < 4; j++) { var u = j & 1 ? 1 : -1, v = j & 2 ? 1 : -1; pos[o + j * 3] = p.x + a.x * u + b.x * v; pos[o + j * 3 + 1] = p.y + a.y * u + b.y * v; pos[o + j * 3 + 2] = p.z + a.z * u + b.z * v; }
        }
        g.attributes.position.needsUpdate = true; m.visible = any;
      }
    };
  }

  /* ---------- 画面に出す ---------- */
  function mount(el, opt) {
    opt = opt || {};
    var dead = false, api = { joy: function () {}, destroy: function () { dead = true; }, info: function () { return null; } };
    function fail(why) { if (dead) return; api.destroy(); dead = true; if (opt.onFail) opt.onFail(why); }
    loadThree(function () { if (dead) return; try { build(el, opt, api, fail); } catch (e) { fail('error: ' + (e && e.message)); } }, function () { fail('Three.js を読みこめない'); });
    return api;
  }

  function build(el, opt, api, fail) {
    var T = window.THREE, auto = opt.quality === undefined, lv = auto ? lastLevel : opt.quality, i;
    // メモリの少ない端末は、はじめから 1つ軽く
    if (auto && (navigator.deviceMemory && navigator.deviceMemory <= 2 || navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) lv = Math.max(lv, 1);
    var canvas = document.createElement('canvas'); canvas.className = 'c3d-canvas';
    var R;
    try { R = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: lv < 2, powerPreference: 'low-power' }); } catch (e) { fail('3Dに対応していない'); return; }
    var gone = false, raf = 0, last = 0, clock = 0, started = false;
    api.destroy = function () {
      if (gone) return; gone = true; cancelAnimationFrame(raf); listen(false); if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); sun.shadow.map && sun.shadow.map.dispose(); R.dispose(); try { R.forceContextLoss(); } catch (e) {}
    };
    R.outputEncoding = T.sRGBEncoding; R.setClearColor(0, 0); R.shadowMap.type = T.PCFShadowMap;

    var scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 60);
    scene.add(new T.HemisphereLight(0xffffff, 0xb9dca0, 0.62));
    var sun = new T.DirectionalLight(0xfff0d8, 0.62); sun.position.set(-2.6, 5.5, 4.2); scene.add(sun);
    var sc = sun.shadow.camera; sc.left = -2.6; sc.right = 2.6; sc.top = 3; sc.bottom = -2.2; sc.near = 1; sc.far = 14; sun.shadow.radius = 7; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    var clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
    var lite = new T.MeshLambertMaterial({ vertexColors: true });
    var clouds = makeField(scene, lite), P = opt.form === 'egg' ? makeEgg(clay) : makePuni(clay, opt.form === 'baby'), paper = makeConfetti(scene);
    var spin = new T.Group(); spin.add(P.root); scene.add(spin);
    // 足もとの やわらかい かげ（影の計算を切ったときも、これで地面に立って見える）
    var spots = [], spot = new T.Group(); spot.position.y = 0.012; scene.add(spot);
    for (i = 0; i < 5; i++) { var d = new T.Mesh(new T.CircleBufferGeometry(1.12 - i * 0.13, 32), new T.MeshBasicMaterial({ color: 0x2f5a2a, transparent: true, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.y = i * 0.002; d.renderOrder = 1; spot.add(d); spots.push(d); }

    function setLevel(n) {
      lv = n; if (auto) lastLevel = n; var L = LEVELS[n], on = L.shadow > 0;
      R.shadowMap.enabled = on; sun.castShadow = on;
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      if (on) sun.shadow.mapSize.set(L.shadow, L.shadow);
      clay.needsUpdate = lite.needsUpdate = true;
      if (n >= 2) P.root.traverse(function (o) { if (o.isMesh) o.material = lite; });
      for (var i = 0; i < spots.length; i++) spots[i].material.opacity = on ? 0.035 : 0.085;
      size(true); if (opt.onLevel) opt.onLevel(n, L.name);
    }
    var W = 0, H = 0, low = 1;                               // low: 横に長い場所では、頭が切れないように 低くとぶ
    function size(force) {
      var w = el.clientWidth, h = el.clientHeight; if (!w || !h || !force && w === W && h === H) return; W = w; H = h;
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, LEVELS[lv].ratio)); R.setSize(w, h, false);
      var a = w / h, z = a < 1.05 ? 7.3 / Math.max(0.55, Math.min(1, a)) * 0.97 : 7.3; cam.aspect = a; 
      // 小さい子（たまご・あかちゃん）や 横に長い場所では、近よって大きく見せる
      var near = (P.size < 1 ? 0.84 : 1) * (a > 1.7 ? 0.72 : 1); low = a > 1.7 ? 0.5 : 1; cam.position.set(0, 1.75 * near + 0.1, z * near); cam.lookAt(0, 1.32 * near * (a > 1.7 ? 0.86 : 1), 0); cam.updateProjectionMatrix();
    }

    /* 指でまわす（はなすと すべって止まり、しばらくすると 正面にもどる） */
    var yaw = 0, vel = 0, drag = null, rest = 0, moved = 0;
    function xy(e) { var t = e.touches && e.touches[0] || e; return { x: t.clientX, y: t.clientY }; }
    function down(e) { if (e.button) return; var p = xy(e); drag = { x: p.x, t: Date.now() }; vel = 0; moved = 0; }
    function move(e) {
      if (!drag) return; var p = xy(e), dx = p.x - drag.x, now = Date.now(), k = 5.2 / Math.max(200, W);
      drag.x = p.x; moved += Math.abs(dx); yaw += dx * k; vel = vel * 0.6 + dx * k / Math.max(8, now - drag.t) * 1000 * 0.4; drag.t = now; rest = 0;
      if (e.cancelable && e.type === 'touchmove') e.preventDefault();
    }
    function up() { if (!drag) return; if (Date.now() - drag.t > 90) vel = 0; vel = Math.max(-9, Math.min(9, vel)); drag = null; rest = 0; }
    // まわしたあとの指はなしを「タップ」にしない
    function click(e) { if (moved > 10) { e.stopPropagation(); e.preventDefault(); } else if (opt.tapHop !== false) hop = 0; }
    var EV = window.PointerEvent ? [[canvas, 'pointerdown', down], [window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up]]
      : [[canvas, 'touchstart', down], [window, 'touchmove', move], [window, 'touchend', up], [window, 'touchcancel', up], [canvas, 'mousedown', down], [window, 'mousemove', move], [window, 'mouseup', up]];
    EV.push([canvas, 'click', click], [canvas, 'webglcontextlost', function (e) { e.preventDefault(); fail('3Dが止まった'); }]);
    function listen(on) { EV.forEach(function (q) { var o = /^touch/.test(q[1]) ? { passive: false } : false; if (on) q[0].addEventListener(q[1], q[2], o); else q[0].removeEventListener(q[1], q[2], o); }); }

    /* うごき */
    var joyT = -1, hop = -1, popped = 0, blink = 0, nextBlink = 1.6;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function arcY(t, a, b, h) { if (t <= a || t >= b) return 0; var u = (t - a) / (b - a); return 4 * h * u * (1 - u); }
    function press(t, c, w) { var u = (t - c) / w; return Math.abs(u) < 1 ? Math.cos(u * Math.PI / 2) : 0; }
    function smooth(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
    api.joy = function () { joyT = 0; popped = 0; hop = -1; rest = 0; };
    function pose(dt) {
      var t = clock, y = 0, sq = 0, turn = 0, up = 0, happy = false;
      if (joyT >= 0) {
        joyT += dt; var j = joyT; happy = j < 2.5;
        y = arcY(j, 0.2, 0.75, 0.75) + arcY(j, 0.95, 1.6, calm ? 0.5 : 0.95) + arcY(j, 1.8, 2.1, 0.18);
        sq = 0.2 * press(j, 0.12, 0.12) + 0.2 * press(j, 0.85, 0.13) + 0.16 * press(j, 1.69, 0.12) + 0.06 * press(j, 2.16, 0.1) - 0.1 * press(j, 0.35, 0.2) - 0.1 * press(j, 1.12, 0.22);
        turn = calm ? 0 : smooth((j - 0.98) / 0.62) * Math.PI * 2; up = smooth(j / 0.25) * (1 - smooth((j - 2.1) / 0.4));
        if (!popped && j > 0.3) { popped = 1; paper.burst(LEVELS[lv].confetti); }
        if (popped === 1 && j > 1.15) { popped = 2; paper.burst(Math.round(LEVELS[lv].confetti * 0.6)); }
        if (j > 2.6) { joyT = -1; turn = 0; }
      } else if (hop >= 0) {
        hop += dt; y = arcY(hop, 0.1, 0.5, 0.32); sq = 0.1 * press(hop, 0.07, 0.08) + 0.12 * press(hop, 0.56, 0.1); happy = hop < 0.6; up = 0.5 * press(hop, 0.3, 0.3); if (hop > 0.75) hop = -1;
      }
      var k = calm ? 0.4 : 1, br = Math.sin(t * 2.2) * 0.018 * k;
      y *= low; P.root.position.y = y; P.body.scale.set(1 + sq * 0.6 - br * 0.5, 1 - sq + br, 1 + sq * 0.6 - br * 0.5);
      P.body.rotation.z = Math.sin(t * 1.25) * 0.05 * k; P.body.rotation.x = Math.sin(t * 0.9 + 1) * 0.02 * k; P.body.position.x = Math.sin(t * 1.25) * -0.02 * k;
      P.tail.rotation.y = Math.sin(t * (happy ? 13 : 2.6)) * (happy ? 0.45 : 0.28); 
      for (var i = 0; i < 2; i++) {
        var s = i ? 1 : -1;
        P.fins[i].rotation.z = s * (Math.sin(t * 2.2 + i * 0.5) * 0.12 * k + up * (0.65 + Math.sin(t * 22) * 0.18));
        P.feet[i].position.y = 0.12 - (y > 0.02 ? 0.03 : 0); P.feet[i].rotation.x = y > 0.02 ? 0.45 : 0;
        P.eyes[i].visible = !happy; P.smiles[i].visible = happy;
      }
      P.open.visible = happy; P.mouth.visible = !happy;
      nextBlink -= dt; if (nextBlink < 0) { blink = 0.16; nextBlink = Math.random() < 0.2 ? 0.3 : 2 + Math.random() * 3; }
      if (blink > 0) blink -= dt; var lid = blink > 0 ? Math.max(0.08, Math.abs(blink - 0.08) / 0.08) : 1; P.eyes[0].scale.y = P.eyes[1].scale.y = lid;

      if (!drag) {
        yaw += vel * dt; vel *= Math.exp(-2.6 * dt); rest += dt;
        if (rest > 2.6 || joyT >= 0) { var goal = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; yaw += (goal - yaw) * (1 - Math.exp(-(joyT >= 0 ? 9 : 3) * dt)); if (joyT >= 0) vel = 0; }
      }
      spin.rotation.y = yaw + turn;
      var g = 1 / (1 + y * 0.6); spot.scale.set(g * P.size, 1, g * P.size);
      for (i = 0; i < clouds.length; i++) { clouds[i].position.x += dt * 0.06; if (clouds[i].position.x > 6) clouds[i].position.x = -6; }
      paper.step(dt);
    }

    /* 重さをはかって、画質を自動で下げる */
    var times = [], skip = 8;
    function watch(ms) {
      if (ms > 1000) { times = []; skip = 4; return; }          // 画面を切りかえた直後などは数えない
      if (skip > 0) { skip--; return; }
      times.push(ms); if (times.length < 30 && !(times.length >= 8 && sum(times) > 2500)) return;
      var mid = times.slice().sort(function (a, b) { return a - b; })[times.length >> 1]; api.ms = mid; times = [];
      if (!auto) return;
      if (lv < LEVELS.length - 1) { if (mid > SLOW_MS) { setLevel(mid > 80 ? LEVELS.length - 1 : lv + 1); skip = 8; } }
      else if (mid > GIVE_UP_MS) fail('この端末には重い');
    }
    function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
    api.info = function () { return { level: lv, name: LEVELS[lv].name, ms: api.ms, calls: R.info.render.calls, triangles: R.info.render.triangles, yaw: yaw, y: P.root.position.y }; };

    function frame(now) {
      if (gone) return; raf = requestAnimationFrame(frame);
      if (document.hidden || !el.offsetWidth) { last = 0; times = []; skip = 4; return; }   // 見えていないときは 休む
      if (!last) { last = now; return; }
      var ms = now - last; if (LEVELS[lv].fps === 30 && ms < 30) return;
      last = now; var dt = Math.min(0.1, ms / 1000); clock += dt;
      try { size(); pose(dt); R.render(scene, cam); } catch (e) { fail('error: ' + e.message); return; }
      if (!started) { started = true; el.appendChild(canvas); if (opt.onReady) opt.onReady(); }
      watch(ms);
    }
    setLevel(lv); listen(true); raf = requestAnimationFrame(frame);
  }

  return { mount: mount, LEVELS: LEVELS };
})();
