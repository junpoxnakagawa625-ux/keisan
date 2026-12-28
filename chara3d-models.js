/*
 * 3Dキャラの 形（全キャラ・全段階と、おしゃれアイテム）
 * 画像は使わず、丸めた粘土のような部品を 組み合わせています。chara3d.js から よばれます。
 *
 * 新しいキャラを足すとき：いちばん下の MAKE に「キャラのid: function (段階 1〜4) { … }」を足し、たまごの水玉の色を EGG に足します。
 * MAKE に ない キャラは、いままでの 2Dの絵が 出ます。
 */
var CHARA3D_MODELS = (function () {
  'use strict';
  var EGG = {
    puni: ['#7fcdf5', '#7fcdf5'], puniryu: ['#7fcdf5', '#7fcdf5'], pokka: ['#ff8a65', '#ffb300'], moririn: ['#9ccc65', '#ffd54f'],
    kirara: ['#ffd54f', '#fff176'], fuwarin: ['#c9c4f2', '#b39ddb'], takocchi: ['#f48fb1', '#ce93d8']
  };
  var INK = '#2b2f3a', PINK = '#ff9fb8', WHITE = '#ffffff', GOLD = '#ffc93c';

  function make(K, mat, id, stage, wear) {
    var T = window.THREE, ball = K.ball, at = K.at, PI = Math.PI;
    wear = wear || {};
    function G(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }
    var root = G(), body = G(root);
    // P: うごかすための 手がかり
    var P = { root: root, body: body, tail: G(body), fins: [G(), G()], feet: [G(), G()], eyes: [G(), G()], smiles: [G(), G()], mouth: G(), open: G(), bob: [], size: 1, footY: 0, lift: 1, float: 0, yaw: 0 };
    var look = null, head = null, neck = null;       // おしゃれを つける場所

    /* ----- 部品 ----- */
    function add(parent, parts, shadow) { var m = new T.Mesh(K.merge(parts), mat); m.castShadow = m.receiveShadow = shadow !== false; parent.add(m); return m; }
    // 先がとがった形（葉・ほのお・つの・ひれ）。根もとが (0,0,0) で、上にのびる
    function spike(w, h, d, bend, side) {
      return K.shape(18, 14, function (v) {
        var u = (v.y + 1) / 2, r = Math.sin(PI * Math.pow(u, 0.6)), q = Math.sqrt(v.x * v.x + v.z * v.z) || 1;
        v.set(v.x / q * r * w + (side || 0) * u * u, u * h, v.z / q * r * d + (bend || 0) * u * u);
      });
    }
    // 角の丸い箱
    function box(rx, ry, rz) {
      return K.shape(28, 20, function (v) { var k = 1 / Math.pow(Math.pow(v.x, 6) + Math.pow(v.y, 6) + Math.pow(v.z, 6), 1 / 6); v.set(v.x * k * rx, v.y * k * ry, v.z * k * rz); });
    }
    // 太さの変わる ひも（しっぽ・首・足）。r は太さの一覧
    function tube(pts, r, color, n) {
      n = n || 26; var c = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), g = new T.TubeBufferGeometry(c, n, 1, 14, false), p = g.attributes.position, v = new T.Vector3(), i, j;
      function rad(u) { var f = u * (r.length - 1), a = Math.min(r.length - 2, Math.floor(f)); return r[a] + (r[a + 1] - r[a]) * (f - a); }
      for (i = 0; i <= n; i++) { var o = c.getPointAt(i / n), k = rad(i / n); for (j = 0; j <= 14; j++) { v.fromBufferAttribute(p, i * 15 + j).sub(o).multiplyScalar(k).add(o); p.setXYZ(i * 15 + j, v.x, v.y, v.z); } }
      var a = pts[0], b = pts[pts.length - 1], s = r[0], e = r[r.length - 1];
      return [[g, color], [at(ball(s, s, s, 0, 14), a[0], a[1], a[2]), color], [at(ball(e, e, e, 0, 14), b[0], b[1], b[2]), color]];
    }
    // 面 F(x,y)=z に ぺたっと はりつける
    function patch(F, cx, cy, rx, ry, thick, half) {
      return K.shape(26, 14, function (v) { var y = half && v.y > 0 ? v.y * 0.12 : v.y, X = cx + rx * v.x, Y = cy + ry * y; v.set(X, Y, F(X, Y) + v.z * thick); });
    }
    // 面の むきに あわせた 台
    function stick(parent, F, x, y, up) {
      var e = 0.02, g = G(parent, x, y, F(x, y) + (up || 0)), n = new T.Vector3((F(x - e, y) - F(x + e, y)) / (2 * e), (F(x, y - e) - F(x, y + e)) / (2 * e), 1).normalize();
      n.y *= 0.75; g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n.normalize()); return g;
    }
    function arc(r, t, len, color) {
      return [[new T.TorusBufferGeometry(r, t, 9, 20, len), color || INK], [at(ball(t, t, t, 0, 10), r, 0, 0), color || INK], [at(ball(t, t, t, 0, 10), Math.cos(len) * r, Math.sin(len) * r, 0), color || INK]];
    }
    function star(R, th, seg) {                       // ぷっくりした 星
      return K.shape(seg || 60, seg ? 12 : 26, function (v) {
        var x = v.x, y = -v.z, q = Math.sqrt(x * x + y * y), w = Math.atan2(x, y), r = starR(w) * R; if (q < 1e-6) { v.set(0, 0, v.y * th); return; }
        var b = K.bump(x, y, v.y, 0.01); v.set(x / q * r * q * b, y / q * r * q * b, v.y * th);
      });
    }
    function starR(w) { return 0.6 + 0.42 * Math.pow((Math.cos(5 * w) + 1) / 2, 1.35); }
    function flower(g, x, y, z, s, c, rx, ry) {
      var o = []; for (var k = 0; k < 5; k++) { var a = k * PI * 0.4; o.push([ball(0.075 * s, 0.075 * s, 0.035 * s, 0, 10), c, Math.cos(a) * 0.09 * s, Math.sin(a) * 0.09 * s, 0]); }
      o.push([ball(0.06 * s, 0.06 * s, 0.05 * s, 0, 10), '#ffd23f', 0, 0, 0.02 * s]);
      var f = G(g, x, y, z); f.rotation.set(rx || 0, ry || 0, 0); add(f, o.map(function (q) { return [at(q[0], q[2], q[3], q[4]), q[1]]; })); return f;
    }

    /* ----- 顔 ----- */
    // o: ex,ey 目の場所 / es 目の大きさ / iris 色つきの目 / brow きりっとした まゆ / my,mw 口 / cx,cy ほっぺ / tongue
    function face(g, F, o) {
      var es = o.es || 1, s, i, ms = (o.mw || 0.12) / 0.12;
      for (i = 0; i < 2; i++) {
        s = i ? 1 : -1; var e = stick(g, F, s * o.ex, o.ey);
        if (o.iris) add(e, [[ball(0.125 * es, 0.15 * es, 0.055 * es, 0), WHITE], [at(ball(0.08 * es, 0.105 * es, 0.04 * es, 0, 16), -s * 0.018 * es, -0.005, 0.03 * es), o.iris], [at(ball(0.045 * es, 0.07 * es, 0.03 * es, 0, 14), -s * 0.018 * es, -0.005, 0.05 * es), INK], [at(ball(0.028 * es, 0.03 * es, 0.015 * es, 0, 10), 0.015 * es, 0.045 * es, 0.072 * es), WHITE]], false);
        else add(e, [[ball(0.105 * es, 0.145 * es, 0.06 * es, 0), o.eye || INK], [at(ball(0.04 * es, 0.045 * es, 0.02 * es, 0, 12), 0.03 * es, 0.055 * es, 0.053 * es), WHITE], [at(ball(0.018 * es, 0.02 * es, 0.012 * es, 0, 10), -0.035 * es, -0.05 * es, 0.053 * es), WHITE]], false);
        P.eyes[i] = e; var h = stick(g, F, s * o.ex, o.ey - 0.04 * es, 0.015); add(h, arc(0.105 * es, 0.026 * es, PI, o.line), false); h.visible = false; P.smiles[i] = h;
        if (o.brow) { var b = stick(g, F, s * o.ex, o.ey + 0.2 * es, 0.01); add(b, [[at(ball(0.13 * es, 0.03 * es, 0.03 * es, 0, 12), 0, 0, 0, 0, 0, s * 0.32), o.brow]], false); }
      }
      if (o.cx) add(g, [[patch(F, -o.cx, o.cy, 0.14 * (o.cs || 1), 0.09 * (o.cs || 1), 0.045), o.blush || PINK], [patch(F, o.cx, o.cy, 0.14 * (o.cs || 1), 0.09 * (o.cs || 1), 0.045), o.blush || PINK]]);
      P.mouth = stick(g, F, 0, o.my, 0.005);
      if (o.cat) add(P.mouth, arc(0.055, 0.018, PI).concat(arc(0.055, 0.018, PI)).map(function (q, i) { return [at(q[0], i < 3 ? -0.055 : 0.055, 0, 0, 0, 0, PI), q[1]]; }), false);
      else { var m = G(P.mouth, 0, 0.05 * ms, 0); m.rotation.z = PI + 0.35; add(m, arc(0.12 * ms, 0.022 * Math.sqrt(ms), PI - 0.7, o.line), false); }
      if (o.tongue) add(P.mouth, [[at(ball(0.045 * ms, 0.045 * ms, 0.025, 0, 12), 0, -0.085 * ms, 0.01), '#ff8fa3']], false);
      P.open = add(g, [[patch(F, 0, o.my + 0.1 * ms, 0.17 * ms, 0.18 * ms, 0.03, true), '#8c2f45'], [patch(F, 0, o.my - 0.005 * ms, 0.095 * ms, 0.05 * ms, 0.045), '#ff8fa3']], false); P.open.visible = false;
      look = { g: g, F: F, ex: o.ex, ey: o.ey, es: es };
    }
    // 左右の うで・ひれ（肩を中心に うごく）と 足
    function arms(x, y, z, fn) { for (var i = 0; i < 2; i++) { var s = i ? 1 : -1, g = G(body, s * x, y, z); add(g, fn(s)); P.fins[i] = g; } }
    function feet(x, y, z, color, rx, ry, rz, more) { P.footY = y; for (var i = 0; i < 2; i++) { var s = i ? 1 : -1, g = G(root, s * x, y, z); add(g, [[ball(rx, ry, rz), color]].concat(more ? more(s) : [])); P.feet[i] = g; } }

    /* ----- まんまる体型 ----- */
    // o: rx,rz よこ・奥行き / y0 いちばん太い高さ / top,bot 上下の長さ / pw 上の角ばり / hem すそのフリル
    function dome(g, o, c) {
      var rx = o.rx || 0.98, rz = o.rz || 0.88, y0 = o.y0 || 0.56, top = o.top || 1, bot = o.bot || 0.48, pw = o.pw || 2, D = {};
      function rad(t) { return t >= 0 ? Math.pow(Math.max(0, 1 - Math.pow(t, pw)), 1 / pw) : Math.pow(Math.max(0, 1 - Math.pow(-t, 2.6)), 1 / 2.6); }
      D.F = function (x, y) { var t = (y - y0) / (y >= y0 ? top : bot), r = rad(Math.max(-1, Math.min(1, t))); return rz * Math.sqrt(Math.max(0, r * r - x * x / (rx * rx))); };
      D.r = function (y) { return rad(Math.max(-1, Math.min(1, (y - y0) / (y >= y0 ? top : bot)))); };
      D.skin = [[K.shape(64, 44, function (v) {
        var t = v.y, h = Math.sqrt(v.x * v.x + v.z * v.z) || 1, r = rad(t) * K.bump(v.x, v.y, v.z, 0.02) * (1 + 0.004 * Math.sin(v.x * 17 + v.y * 9) * Math.sin(v.y * 19 - v.z * 13)), y = y0 + t * (t >= 0 ? top : bot);
        if (o.hem && t < 0) { var w = Math.atan2(v.z, v.x), k = Math.pow(-t, 1.6); y += o.hem * k * Math.cos(w * 9); r *= 1 + 0.06 * k * Math.cos(w * 9 + PI); }
        v.set(v.x / h * r * rx, y, v.z / h * r * rz);
      }), c]];
      head = { g: g, y: y0 + top, r: rx, z: 0, k: 1 }; neck = { g: g, y: y0 - bot * 0.2, x: rx * 1.0, z: rz * 1.0, k: 1 };
      return D;
    }
    var STD = { ex: 0.33, ey: 1.0, my: 0.78, cx: 0.59, cy: 0.76 };
    function std(o) { var r = {}, k; for (k in STD) r[k] = STD[k]; for (k in o) r[k] = o[k]; return r; }
    function baby() { body.position.y -= 0.06; root.scale.setScalar(0.74); P.size = 0.74; }
    function flame(x, y, z, s, rx, ry, rz) { return [[at(spike(0.13 * s, 0.42 * s, 0.1 * s, -0.05 * s, 0.07 * s), x, y, z, rx, ry, rz), '#ff9100'], [at(spike(0.075 * s, 0.26 * s, 0.115 * s, -0.03 * s, 0.03 * s), x, y, z, rx, ry, rz), '#ffd84d']]; }
    function leaf(x, y, z, s, rx, ry, rz) { return [[at(spike(0.15 * s, 0.45 * s, 0.05 * s), x, y, z, rx, ry, rz), '#43a047'], [at(spike(0.025 * s, 0.34 * s, 0.06 * s), x, y, z, rx, ry, rz), '#a5d6a7']]; }
    function join() { return Array.prototype.concat.apply([], arguments); }
    function headShape(o, c) {                         // 鼻先が 前に出た 頭
      var sh = {}; sh.F = function (x, y) { var s = Math.sqrt(Math.max(0, 1 - x * x / (o.rx * o.rx) - y * y / (o.ry * o.ry))); return o.rz * s + o.m * bumpM(x, y) * Math.sqrt(s); };
      function bumpM(x, y) { return Math.exp(-Math.pow(x / o.mw, 2) - Math.pow((y - o.mv) / o.mh, 2)); }
      sh.part = [K.shape(48, 34, function (v) { var b = K.bump(v.x, v.y, v.z, 0.012), x = v.x * o.rx, y = v.y * o.ry; v.set(x * b, y * b, v.z * o.rz * b + (v.z > 0 ? o.m * bumpM(x, y) * Math.sqrt(v.z) : 0)); }), c]; return sh;
    }
    function sailor(g, x, y, z, s) { var h = G(g, x, y, z); h.scale.setScalar(s); add(h, [[at(ball(0.42, 0.09, 0.4, 0, 24), 0, 0.02, 0), '#1e5aa8'], [at(ball(0.44, 0.16, 0.42, 0.02, 24), 0, 0.15, 0), WHITE]]); return h; }

    /* ---------- キャラごと ---------- */
    var MAKE = {
      puni: function (st) {
        var D = dome(body, {}, '#7fcdf5'); D.skin.push([patch(D.F, 0, 0.39, 0.46, 0.25, 0.055), '#d8f1ff']); add(body, D.skin);
        face(body, D.F, std(st === 1 ? { cx: 0 } : {}));
        if (!wear.head && st >= 2 && st < 4) {
          var g = G(body, 0, 1.52, 0), p = tube([[0, 0, 0], [-0.02, 0.15, 0], [0, 0.32, 0]], [0.035, 0.03], '#4c9a4c', 8);
          p.push([at(spike(0.1, 0.34, 0.05), 0, 0.3, 0, 0, 0, 1.15), '#6cc26c'], [at(spike(0.1, 0.34, 0.05), 0, 0.3, 0, 0, 0, -1.15), '#6cc26c']); add(g, p); P.bob.push([g, 'sway']);
          if (st === 3) flower(g, 0, 0.38, 0.03, 1.1, '#ff8fb3', -0.2);
        }
        if (st >= 3) {
          feet(0.37, 0.12, 0.2, '#7fcdf5', 0.26, 0.13, 0.33); arms(0.92, 0.8, 0, function (s) { return [[at(ball(0.16, 0.27, 0.15), s * 0.12, 0.1, 0, 0, 0, s * -0.55), '#7fcdf5']]; });
        }
        if (st === 4) { if (!wear.head) crown(body, 1.44); sparkles('#ffd23f'); }
        if (st === 1) baby(); else if (st === 2) { root.scale.setScalar(0.92); P.size = 0.92; }
        head.r = 0.9;
      },
      puniryu: function (st) {
        if (st >= 3) return dragon(st === 4);
        var D = dome(body, {}, '#7fcdf5'), DEEP = '#4fa9e0', small = st === 1;
        D.skin.push([patch(D.F, 0, 0.39, 0.46, 0.25, 0.055), '#d8f1ff'], [at(ball(0.12, 0.12, 0.04, 0.02, 14), -0.42, 0.98, -0.68, 0.35, 0.5), '#d8f1ff'], [at(ball(0.09, 0.09, 0.04, 0.02, 14), 0.45, 0.85, -0.74, 0.25, -0.5), '#d8f1ff'], [at(ball(0.07, 0.07, 0.04, 0.02, 14), 0.3, 1.16, -0.62, 0.6, -0.3), '#d8f1ff']);
        if (!small) D.skin.push([at(ball(0.11, 0.21, 0.18), 0, 1.6, -0.03, -0.35), DEEP], [at(ball(0.075, 0.15, 0.13), 0, 1.44, -0.4, -0.95), DEEP], [at(ball(0.065, 0.12, 0.11), 0, 1.12, -0.72, -1.3), DEEP]);
        add(body, D.skin); face(body, D.F, std({})); if (small) return baby();
        P.tail.position.set(0, 0.36, -0.78);
        add(P.tail, [[at(ball(0.24, 0.2, 0.26), 0, 0, -0.06), '#7fcdf5'], [at(ball(0.15, 0.13, 0.2), 0, 0.06, -0.3), '#7fcdf5'], [at(ball(0.21, 0.07, 0.12), -0.15, 0.13, -0.5, 0, 0.6, 0.15), DEEP], [at(ball(0.21, 0.07, 0.12), 0.15, 0.13, -0.5, 0, -0.6, -0.15), DEEP]]);
        arms(0.9, 0.74, 0.05, function (s) { return [[at(ball(0.15, 0.13, 0.12), s * 0.05, 0, 0), '#7fcdf5'], [at(ball(0.25, 0.085, 0.09), s * 0.23, 0.15, 0, 0, 0, s * 0.75), DEEP], [at(ball(0.26, 0.085, 0.09), s * 0.29, 0.02, 0, 0, 0, s * 0.1), DEEP], [at(ball(0.2, 0.08, 0.085), s * 0.22, -0.1, 0, 0, 0, s * -0.5), DEEP]]; });
        feet(0.37, 0.12, 0.2, DEEP, 0.26, 0.13, 0.33);
      },
      pokka: function (st) {
        if (st >= 3) return trex(st === 4);
        var D = dome(body, {}, '#ff8a65'); D.skin.push([patch(D.F, 0, 0.39, 0.46, 0.25, 0.055), '#ffd0c0']); add(body, D.skin); face(body, D.F, std({ blush: '#ff9fb0' }));
        if (!wear.head) { var f = G(body, 0, 1.46, -0.02); add(f, join(flame(0, 0, 0, st === 1 ? 1 : 1.35), flame(-0.12, 0, 0, st === 1 ? 0.6 : 0.8, 0, 0, 0.35), flame(0.12, 0, 0, st === 1 ? 0.55 : 0.75, 0, 0, -0.3)), false); P.bob.push([f, 'flame']); }
        if (st === 1) return baby();
        P.tail.position.set(0, 0.3, -0.7); add(P.tail, join(tube([[0, 0, 0], [0.15, 0, -0.3], [0.55, 0.12, -0.45], [0.8, 0.42, -0.4]], [0.24, 0.17, 0.1, 0.05], '#ff7a52')));
        arms(0.88, 0.62, 0.2, function (s) { return [[at(ball(0.18, 0.11, 0.12), s * 0.08, 0, 0.05, 0, 0, s * -0.3), '#f4744d']]; }); feet(0.37, 0.12, 0.2, '#f4744d', 0.26, 0.13, 0.33);
      },
      moririn: function (st) {
        if (st >= 3) return stego(st === 4);
        var D = dome(body, {}, '#9ccc65'); D.skin.push([patch(D.F, 0, 0.39, 0.46, 0.25, 0.055), '#dcedc8']); add(body, D.skin); face(body, D.F, std({ blush: '#f3a9a0' }));
        if (st === 1) {
          if (!wear.head) { var g = G(body, 0, 1.52, 0), p = tube([[0, 0, 0], [0, 0.18, 0], [0.1, 0.32, 0]], [0.035, 0.03], '#795548', 8); add(g, join(p, leaf(0.08, 0.3, 0, 1.4, 0, 0, -1.2))); P.bob.push([g, 'sway']); }
          return baby();
        }
        add(body, join(wear.head ? [] : leaf(0, 1.48, 0, 1, 0), leaf(0.55, 1.28, -0.05, 0.8, 0, 0, -0.65), leaf(0, 1.36, -0.45, 0.9, -0.6), leaf(0, 1.02, -0.76, 0.8, -1.1)));
        if (!wear.head) flower(body, -0.5, 1.36, 0.3, 1.35, WHITE, -0.5, -0.5);
        P.tail.position.set(0, 0.3, -0.7); add(P.tail, tube([[0, 0, 0], [0.15, 0, -0.3], [0.55, 0.08, -0.45], [0.8, 0.32, -0.4]], [0.24, 0.17, 0.1, 0.05], '#8bc34a'));
        feet(0.37, 0.12, 0.2, '#7cb342', 0.26, 0.13, 0.33);
      },
      kirara: function (st) {
        if (st === 4) return knight();
        var th = 0.44, cy = 0.95, F = function (x, y) { y -= cy; var q = Math.sqrt(x * x + y * y) / starR(Math.atan2(x, y)) / 1.08; return th * Math.sqrt(Math.max(0, 1 - q * q)); };
        add(body, [[at(star(1.08, th), 0, cy, 0), '#ffd54f'], [patch(F, 0, 0.52, 0.27, 0.14, 0.04), '#fff0b3']]);
        face(body, F, { ex: 0.24, ey: 1.0, es: 0.9, my: 0.76, mw: 0.1, cx: 0.42, cy: 0.78, cs: 0.8, blush: '#ffa8a0' });
        head = { g: body, y: 1.86, r: 0.42, z: 0, k: 0.62 }; neck = { g: body, y: 0.6, x: 0.62, z: 0.44, k: 0.8 };
        if (st >= 2) feet(0.3, 0.09, 0.1, '#f0b429', 0.2, 0.1, 0.26);
        if (st === 3 && !wear.head) add(body, [[at(ball(0.13, 0.13, 0.13, 0.02), 0, 2.08, 0), '#ff5252']]);
        if (st >= 2) sparkles('#fff176'); if (st === 1) baby(); else if (st === 3) { root.scale.setScalar(1.08); P.size = 1.08; }
      },
      fuwarin: function (st) {
        P.float = 0.2; if (st === 4) return catghost();
        var C = '#f3f0ff', D = dome(body, { rx: 0.86, rz: 0.76, y0: 0.85, top: 1.0, bot: 0.7, pw: 2.25, hem: 0.09 }, C); add(body, D.skin);
        face(body, D.F, { ex: 0.31, ey: 1.24, my: 0.98, cx: 0.55, cy: 1.0, tongue: true }); neck.y = 0.72;
        if (st >= 2) arms(0.8, 0.98, 0.05, function (s) { return [[at(ball(0.24, 0.17, 0.15), s * 0.12, 0.06, 0, 0, 0, s * 0.5), C]]; });
        if (st === 3) ears(body, 0.5, 1.5, 0, C, 1);
        if (st === 1) baby(); else if (st === 3) { root.scale.setScalar(1.06); P.size = 1.06; }
      },
      takocchi: function (st) {
        var C = '#f48fb1', LT = '#fbc4d6';
        if (st === 4) return boy();
        if (st === 3) return octokid();
        var D = dome(body, { y0: 0.72, top: 0.9, bot: 0.36, rx: 0.92, rz: 0.84 }, C); D.skin.push([patch(D.F, -0.42, 1.38, 0.1, 0.09, 0.03), LT], [patch(D.F, 0.5, 1.3, 0.06, 0.055, 0.03), LT]); add(body, D.skin);
        face(body, D.F, std({ ey: 1.02, my: 0.8, cy: 0.8, blush: '#ff7f9f' }));
        var legs = []; for (var i = 0; i < 6; i++) { var w = (i + 0.5) * PI / 3, x = Math.sin(w), z = Math.cos(w); legs = legs.concat(tube([[x * 0.45, 0.45, z * 0.4], [x * 0.68, 0.18, z * 0.62], [x * 1.0, 0.12, z * 0.9], [x * 1.12, 0.27, z * 1.0], [x * 1.0, 0.36, z * 0.9]], [0.19, 0.17, 0.13, 0.09, 0.06], '#f27fa5', 18)); }
        add(root, legs); if (st === 2 && !wear.head) sailor(body, 0, 1.55, 0, 1); if (st === 1) baby();
      }
    };

    function sparkles(c) {
      [[-1.15, 1.75, -0.2, 0.17], [1.2, 1.55, -0.1, 0.13], [1.0, 0.9, -0.6, 0.1]].forEach(function (q) { var g = G(root, q[0], q[1], q[2]); add(g, [[star(q[3], q[3] * 0.4, 20), c]], false); P.bob.push([g, 'spin']); });
    }
    function crown(g, y) {
      var c = G(g, 0, y, 0), p = [[at(ball(0.5, 0.2, 0.48, 0, 32), 0, 0.12, 0), GOLD]], i;
      for (i = 0; i < 7; i++) { var w = i * PI * 2 / 7, x = Math.sin(w) * 0.4, z = Math.cos(w) * 0.38; p.push([at(spike(0.2, 0.46, 0.1), x, 0.1, z, 0, w, 0), GOLD], [at(ball(0.05, 0.05, 0.05, 0, 10), x, 0.55, z), '#fff0b3']); }
      p.push([at(ball(0.075, 0.09, 0.06, 0, 14), 0, 0.16, 0.45), '#ff5f7e']); add(c, p);
    }
    function ears(g, x, y, z, c, k) { var p = []; [-1, 1].forEach(function (s) { p.push([at(spike(0.24 * k, 0.56 * k, 0.13 * k), s * x, y, z, 0, 0, s * -0.3), c], [at(spike(0.14 * k, 0.4 * k, 0.1 * k), s * x, y + 0.04 * k, z + 0.06 * k, 0, 0, s * -0.3), '#ffc4d6']); }); add(g, p); }

    function dragon(big) {
      var C = '#64bdf0', D = '#2f86cf', L = '#e2f5ff', H = G(body, 0, big ? 1.82 : 1.3, big ? 0.28 : 0.08), i, p; P.head = H;
      var h = headShape(big ? { rx: 0.45, ry: 0.36, rz: 0.4, m: 0.34, mw: 0.27, mh: 0.17, mv: -0.12 } : { rx: 0.62, ry: 0.52, rz: 0.54, m: 0.16, mw: 0.33, mh: 0.2, mv: -0.17 }, C), k = big ? 0.8 : 1;
      p = [h.part, [patch(h.F, 0, big ? -0.22 : -0.31, big ? 0.24 : 0.32, big ? 0.09 : 0.12, 0.03), L]];
      [-1, 1].forEach(function (s) {
        p.push([at(spike(0.09 * k, 0.52 * k * (big ? 1.25 : 1), 0.09 * k, -0.16, s * 0.1), s * 0.24 * k, 0.4 * k, -0.05, -0.2, 0, s * -0.2), '#fff0c2']);
        p.push([at(spike(0.13 * k, 0.5 * k, 0.05), s * 0.52 * k, 0.12 * k, -0.08, -0.25, 0, s * -0.95), D], [at(spike(0.11 * k, 0.42 * k, 0.05), s * 0.55 * k, -0.02, -0.08, -0.25, 0, s * -1.5), D]);
        p.push([at(ball(0.025, 0.02, 0.02, 0, 8), s * 0.09, big ? -0.04 : -0.1, h.F(0.09, big ? -0.04 : -0.1)), '#1c5a94']);
        if (big) p = p.concat(tube([[s * 0.16, -0.14, 0.62], [s * 0.42, -0.2, 0.62], [s * 0.6, -0.05, 0.5], [s * 0.78, -0.12, 0.4]], [0.022, 0.012], D, 14), [[at(ball(0.022, 0.035, 0.02, 0, 8), s * 0.13, -0.21, h.F(0.13, -0.21) + 0.02), WHITE]]);
      });
      for (i = 0; i < (big ? 4 : 2); i++) p.push([at(spike(0.1 * k, 0.4 * k, 0.12), 0, 0.42 * k - i * 0.16, -0.12 - i * 0.12, -0.9 - i * 0.3), D]);
      add(H, p); face(H, h.F, { ex: big ? 0.2 : 0.27, ey: big ? 0.09 : 0.06, es: big ? 0.75 : 1, iris: '#1e88e5', brow: '#1f5f9c', my: big ? -0.15 : -0.24, mw: big ? 0.11 : 0.13, cx: big ? 0 : 0.45, cy: -0.16, cs: 0.8 });
      var pts = big ? [[0, 1.75, 0.12], [0, 1.45, -0.12], [0, 1.1, -0.2], [0, 0.72, -0.05], [-0.25, 0.36, 0.2], [-0.75, 0.25, 0.1], [-0.72, 0.25, -0.45], [0, 0.25, -0.75], [0.8, 0.25, -0.5], [1.05, 0.3, 0.05], [1.3, 0.62, 0.15], [1.28, 1.0, 0.05]] : [[0, 1.1, 0], [0, 0.78, -0.1], [-0.12, 0.46, -0.02], [-0.45, 0.26, 0.15], [-0.2, 0.23, 0.48], [0.32, 0.23, 0.5], [0.8, 0.27, 0.32], [1.04, 0.52, 0.12], [1.02, 0.86, 0.05]];
      var B = tube(pts, big ? [0.24, 0.27, 0.3, 0.31, 0.3, 0.27, 0.23, 0.18, 0.1] : [0.25, 0.29, 0.31, 0.27, 0.2, 0.1], C, 60), e = pts[pts.length - 1];
      B = B.concat(big ? tube([[0, 1.62, 0.12], [0, 1.4, 0], [0, 1.1, -0.06], [0, 0.78, 0.08], [-0.18, 0.5, 0.3]], [0.17, 0.2, 0.21, 0.2, 0.14], L, 24) : tube([[0, 0.98, 0.11], [0, 0.76, 0.05], [-0.08, 0.5, 0.16]], [0.17, 0.2, 0.15], L, 14));
      [[-0.55, 0], [0.55, 0], [0, 0]].forEach(function (q) { B.push([at(spike(0.11, 0.42, 0.06), e[0], e[1] - 0.02, e[2], 0, 0, q[0]), D]); });
      if (big) [[0, 1.5, -0.38, -0.9], [0, 1.18, -0.5, -1.4], [0, 0.85, -0.4, -1.7]].forEach(function (q) { B.push([at(spike(0.07, 0.3, 0.13), q[0], q[1], q[2] + 0.06, q[3]), D]); });
      add(body, B); if (big) sparkles('#a8e4ff');
      arms(big ? 0.26 : 0.24, big ? 1.08 : 0.74, big ? 0 : 0.05, function (s) { var a = tube([[0, 0, 0], [s * 0.2, -0.08, 0.14], [s * 0.24, -0.02, 0.34]], [0.1, 0.09, 0.08], C, 10); [-1, 0, 1].forEach(function (j) { a.push([at(ball(0.025, 0.025, 0.05, 0, 8), s * 0.24 + j * 0.05, -0.02, 0.43), '#fff0c2']); }); return a; });
      head = { g: H, y: big ? 0.33 : 0.48, r: big ? 0.42 : 0.6, z: -0.02, k: big ? 0.55 : 0.68 }; neck = { g: body, y: big ? 1.42 : 0.82, x: 0.33, z: 0.33, dz: big ? -0.1 : -0.06, k: 0.6 };
      if (big) { P.size = 1.12; P.yaw = 0.15; } else P.size = 0.95;
    }
    function trex(big) {
      var C = '#ff7043', D = '#d84315', L = '#ffe0b2', H = G(body, 0, big ? 1.88 : 1.34, big ? 0.3 : 0.12), p, i; P.head = H;
      var h = headShape(big ? { rx: 0.48, ry: 0.4, rz: 0.42, m: 0.34, mw: 0.33, mh: 0.2, mv: -0.12 } : { rx: 0.64, ry: 0.52, rz: 0.54, m: 0.2, mw: 0.38, mh: 0.2, mv: -0.16 }, C);
      p = [h.part, [patch(h.F, 0, big ? -0.25 : -0.31, big ? 0.28 : 0.34, big ? 0.1 : 0.12, 0.03), L]];
      [-1, 1].forEach(function (s) { p.push([at(ball(0.03, 0.022, 0.02, 0, 8), s * 0.1, big ? -0.02 : -0.08, h.F(0.1, big ? -0.02 : -0.08)), D]); [0.1, 0.2].slice(0, big ? 2 : 1).forEach(function (x) { x = big ? x : 0.17; p.push([at(ball(0.028, 0.045, 0.022, 0, 8), s * x, big ? -0.2 : -0.26, h.F(x, big ? -0.2 : -0.26) + 0.03), WHITE]); }); });
      add(H, p); face(H, h.F, { ex: big ? 0.22 : 0.28, ey: big ? 0.1 : 0.07, es: big ? 0.78 : 1, iris: '#fb8c00', brow: '#8e2a0b', my: big ? -0.15 : -0.23, mw: big ? 0.13 : 0.14, cx: big ? 0 : 0.47, cy: -0.14, cs: 0.75, blush: '#ff9e8f' });
      var fl = G(H, 0, 0, 0), f = [], tops = wear.head ? 1 : 0;
      for (i = tops; i < 4; i++) { var a = i * 0.42, k = big ? 1.05 : 1.2; f = f.concat(flame(0, Math.cos(a) * (big ? 0.34 : 0.45), -Math.sin(a) * (big ? 0.38 : 0.48), k, -a - 0.1)); if (i < 3) f = f.concat(flame(-0.2, Math.cos(a) * (big ? 0.3 : 0.4), -Math.sin(a) * 0.4 - 0.02, k * 0.75, -a, 0, 0.35), flame(0.2, Math.cos(a) * (big ? 0.3 : 0.4), -Math.sin(a) * 0.4 - 0.02, k * 0.75, -a, 0, -0.35)); }
      add(fl, f, false); P.bob.push([fl, 'flame']);
      var by = big ? 0.98 : 0.66, rx = big ? 0.56 : 0.48, ry = big ? 0.66 : 0.52, rz = big ? 0.56 : 0.44, BF = function (x, y) { return rz * Math.sqrt(Math.max(0, 1 - x * x / rx / rx - (y - by) * (y - by) / ry / ry)); };
      var B = [[at(ball(rx, ry, rz, 0.02, 36), 0, by, 0), C], [patch(BF, 0, by - 0.05, rx * 0.66, ry * 0.68, 0.04), L]];
      if (big) { B = B.concat(tube([[0, 1.35, 0], [0, 1.62, 0.1], [0, 1.85, 0.2]], [0.38, 0.32, 0.3], C, 12)); [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (j) { B.push([at(ball(0.05, 0.17, 0.05, 0, 10), s * 0.5, 1.25 - j * 0.2, -0.2 - (j === 1 ? 0.04 : 0), 0, 0, s * (0.5 - j * 0.35)), D]); }); }); }
      var bf = G(body), b2 = []; (big ? [[1.62, -0.24, 0.9], [1.35, -0.46, 1.15], [1.05, -0.56, 1.05], [0.75, -0.55, 0.85]] : [[0.98, -0.34, 0.8], [0.72, -0.44, 0.75]]).forEach(function (q) { b2 = b2.concat(flame(0, q[0], q[1], q[2], -0.95)); }); add(bf, b2, false); P.bob.push([bf, 'flame']);
      [-1, 1].forEach(function (s) { B.push([at(ball(big ? 0.25 : 0.2, big ? 0.36 : 0.25, big ? 0.3 : 0.24), s * (big ? 0.42 : 0.34), big ? 0.52 : 0.36, 0.02), C]); }); add(body, B);
      P.tail.position.set(0, big ? 0.72 : 0.5, -0.32); var tp = big ? [[0, 0, 0], [0.25, -0.18, -0.45], [0.75, -0.15, -0.7], [1.2, 0.12, -0.55], [1.38, 0.4, -0.35]] : [[0, 0, 0], [0.2, -0.12, -0.38], [0.65, -0.05, -0.5], [1.0, 0.25, -0.35]], e = tp[tp.length - 1];
      add(P.tail, join(tube(tp, big ? [0.36, 0.26, 0.17, 0.1, 0.06] : [0.28, 0.2, 0.12, 0.06], C), flame(e[0], e[1] - 0.05, e[2], 1.1), flame(e[0] - 0.08, e[1] - 0.05, e[2], 0.8, 0, 0, 0.5), flame(e[0] + 0.08, e[1] - 0.05, e[2], 0.8, 0, 0, -0.5)));
      arms(big ? 0.44 : 0.4, big ? 1.22 : 0.84, big ? 0.28 : 0.22, function (s) { var a = tube([[0, 0, 0], [s * 0.12, -0.08, 0.12], [s * 0.08, -0.04, 0.26]], [0.1, 0.08, 0.07], C, 10); [-1, 1].forEach(function (j) { a.push([at(ball(0.022, 0.022, 0.045, 0, 8), s * 0.08 + j * 0.04, -0.05, 0.33), WHITE]); }); return a; });
      feet(big ? 0.42 : 0.34, 0.13, 0.16, C, big ? 0.25 : 0.22, 0.14, big ? 0.36 : 0.3, function () { return [-1, 0, 1].map(function (j) { return [at(ball(0.04, 0.035, 0.06, 0, 8), j * 0.12, -0.05, big ? 0.34 : 0.28), WHITE]; }); });
      head = { g: H, y: big ? 0.36 : 0.48, r: big ? 0.46 : 0.62, z: 0, k: big ? 0.58 : 0.7 }; neck = { g: body, y: big ? 1.52 : 0.95, x: big ? 0.38 : 0.42, z: big ? 0.38 : 0.4, dz: big ? 0.04 : 0, k: 0.65 }; P.size = big ? 1.12 : 0.95; P.yaw = big ? 0.2 : 0;
    }
    // せなかの 大きな葉っぱ（横から見て ひろい）
    function plate(x, y, z, s, a) { return [[at(spike(0.055 * s, 0.5 * s, 0.24 * s), x, y, z, a), '#43a047'], [at(spike(0.07 * s, 0.38 * s, 0.1 * s), x, y, z, a), '#81c784']]; }
    function stego(big) {
      var C = '#8bc34a', D = '#558b2f', L = '#e6f4d0', rx = big ? 0.6 : 0.48, ry = big ? 0.6 : 0.46, rz = big ? 0.95 : 0.72, by = big ? 0.88 : 0.64, cz = -0.2, i, s, H = G(body, 0, big ? 0.98 : 1.02, big ? 1.02 : 0.62), p; P.head = H; P.yaw = big ? -0.85 : -0.8;
      H.rotation.y = big ? 0.6 : 0.52; P.headYaw = H.rotation.y;
      var h = headShape(big ? { rx: 0.4, ry: 0.34, rz: 0.4, m: 0.16, mw: 0.25, mh: 0.15, mv: -0.1 } : { rx: 0.58, ry: 0.48, rz: 0.5, m: 0.12, mw: 0.35, mh: 0.2, mv: -0.15 }, C), ex = big ? 0.19 : 0.26;
      p = [h.part, [patch(h.F, 0, big ? -0.2 : -0.28, big ? 0.24 : 0.32, big ? 0.08 : 0.12, 0.03), L]]; [-1, 1].forEach(function (s) { p.push([at(ball(0.022, 0.018, 0.018, 0, 8), s * 0.08, big ? -0.04 : -0.08, h.F(0.08, big ? -0.04 : -0.08)), D]); }); add(H, p);
      face(H, h.F, { ex: ex, ey: big ? 0.08 : 0.06, es: big ? 0.75 : 1, iris: '#66a035', my: big ? -0.13 : -0.22, mw: big ? 0.09 : 0.13, cx: big ? 0.32 : 0.43, cy: big ? -0.08 : -0.13, cs: big ? 0.55 : 0.75, blush: '#f3a9a0' });
      if (!wear.head) flower(H, big ? 0.22 : 0.3, big ? 0.28 : 0.4, big ? 0.14 : 0.18, big ? 1.1 : 1.35, WHITE, -0.5, 0.4);
      p = [[at(ball(rx, ry, rz, 0.02, 40), 0, by, cz), C], [at(ball(rx * 0.86, ry * 0.8, rz * 0.86, 0, 24), 0, by - ry * 0.26, cz + 0.02), L]].concat(tube([[0, by + 0.05, cz + rz * 0.6], [0, big ? 0.98 : 0.95, big ? 0.88 : 0.55]], [big ? 0.34 : 0.32, big ? 0.28 : 0.3], C, 6));
      var n = big ? 6 : 4; for (i = 0; i < n; i++) { var u = (i + 0.5) / n * 2 - 1, k = (big ? 1.7 : 1.45) * (1 - 0.42 * u * u), z = cz - u * rz * 0.82, y = by + ry * Math.sqrt(1 - u * u * 0.67) - 0.1; s = i % 2 ? 1 : -1; p = p.concat(plate(s * 0.1, y, z, k, u * -0.6)); if (big) p = p.concat(plate(-s * 0.16, y - 0.05, z - 0.1, k * 0.75, u * -0.6)); }
      [-1, 1].forEach(function (s) { [[0.35, 0.2, 0.07], [0.1, 0.12, 0.05], [-0.2, 0.22, 0.07], [-0.45, 0.08, 0.05]].forEach(function (q) { var a = q[0] / rz * rz, t = Math.sqrt(Math.max(0, 1 - Math.pow(q[0] / rz, 2) - Math.pow(q[1] / ry, 2))); p.push([at(ball(0.03, q[2], q[2], 0, 10), s * rx * t, by + q[1], cz + a), '#6fa336']); });
        p.push([at(box(big ? 0.16 : 0.14, big ? 0.3 : 0.2, big ? 0.17 : 0.15), s * rx * 0.62, big ? 0.3 : 0.2, cz - rz * 0.55), '#7cb342']); });
      add(body, p); P.tail.position.set(0, by, cz - rz * 0.85); var tz = big ? -0.95 : -0.65; add(P.tail, tube([[0, 0, 0], [0, 0, tz * 0.45], [0, 0.22, tz]], [big ? 0.3 : 0.24, 0.16, 0.06], C, 14).concat([[-1, 0.1], [1, 0.1], [-1, 0.24], [1, 0.24]].map(function (q) { return [at(spike(0.05, 0.28, 0.05), 0, q[1], tz * (0.72 + q[1]), 0, 0, q[0] * -0.9), '#d7ccc8']; })));
      P.footY = big ? 0.3 : 0.2; for (i = 0; i < 2; i++) { s = i ? 1 : -1; var g = G(root, s * rx * 0.62, P.footY, cz + rz * 0.5); add(g, [[box(big ? 0.17 : 0.15, big ? 0.32 : 0.21, big ? 0.18 : 0.16), '#7cb342']].concat([-1, 0, 1].map(function (j) { return [at(ball(0.04, 0.04, 0.04, 0, 8), j * 0.09, big ? -0.25 : -0.15, big ? 0.17 : 0.15), WHITE]; }))); P.feet[i] = g; }
      head = { g: H, y: big ? 0.3 : 0.44, r: big ? 0.38 : 0.56, z: 0, k: big ? 0.5 : 0.65 }; neck = { g: body, y: big ? 0.92 : 0.78, x: big ? 0.36 : 0.4, z: big ? 0.36 : 0.36, dz: big ? 0.66 : 0.38, k: 0.6, lay: big ? -1.15 : -0.7 }; P.size = big ? 1.2 : 1.15; if (!big) root.scale.setScalar(1.15);
    }
    function knight() {
      var W = '#fdfaf0', O = '#ffc42e', N = '#2f3550', B = '#5fe3ff', p = [], s, H = G(body, 0, 1.9, 0.02); P.head = H;
      p.push([at(box(0.44, 0.3, 0.28), 0, 1.4, 0), W], [at(box(0.3, 0.1, 0.24), 0, 1.66, 0), O], [at(star(0.2, 0.08, 20), 0, 1.4, 0.29), O], [at(box(0.08, 0.13, 0.04), -0.29, 1.45, 0.27), B], [at(box(0.08, 0.13, 0.04), 0.29, 1.45, 0.27), B], [at(box(0.24, 0.16, 0.18), 0, 1.04, 0), N], [at(box(0.32, 0.1, 0.22), 0, 0.88, 0), O], [at(box(0.09, 0.14, 0.06), 0, 0.82, 0.2), O]);
      [-1, 1].forEach(function (s) {
        p = p.concat(tube([[s * 0.2, 0.85, 0], [s * 0.26, 0.6, 0]], [0.14, 0.13], N, 6)); p.push([at(box(0.16, 0.14, 0.18), s * 0.24, 0.72, 0.03), W]);
        [[0.35, 0.95, 0.45], [0.95, 0.9, 0.3], [1.5, 0.75, 0.12]].forEach(function (q) { p.push([at(spike(0.12, q[1], 0.05), s * 0.24, 1.42 + q[2] * 0.4, -0.32, -0.1, 0, s * -q[0]), O], [at(spike(0.05, q[1] * 0.85, 0.065), s * 0.24, 1.42 + q[2] * 0.4, -0.32, -0.1, 0, s * -q[0]), B]); });
      }); add(body, p);
      add(H, [[box(0.25, 0.24, 0.23), W], [at(box(0.21, 0.09, 0.05), 0, 0.01, 0.21), N], [at(box(0.27, 0.07, 0.25), 0, 0.2, 0), O], [at(ball(0.05, 0.08, 0.05, 0, 10), 0, -0.2, 0.2), O]].concat(wear.head ? [] : [[at(star(0.17, 0.06, 20), 0, 0.31, 0.2), O], [at(spike(0.05, 0.38, 0.05), -0.18, 0.2, 0.1, 0, 0, 0.5), O], [at(spike(0.05, 0.38, 0.05), 0.18, 0.2, 0.1, 0, 0, -0.5), O]]));
      for (var i = 0; i < 2; i++) { s = i ? 1 : -1; P.eyes[i] = G(H, s * 0.1, 0.01, 0.26); add(P.eyes[i], [[at(ball(0.06, 0.035, 0.02, 0, 12), 0, 0, 0, 0, 0, s * 0.2), B]], false); P.smiles[i] = G(H, s * 0.1, -0.015, 0.265); add(P.smiles[i], arc(0.045, 0.014, PI, B), false); P.smiles[i].visible = false; }
      arms(0.56, 1.52, 0, function (s) { return [[ball(0.22, 0.2, 0.22), O], [at(ball(0.1, 0.18, 0.1), s * 0.08, -0.25, 0), N], [at(box(0.13, 0.22, 0.14), s * 0.12, -0.52, 0.03), W], [at(box(0.14, 0.05, 0.15), s * 0.12, -0.34, 0.03), O], [at(ball(0.11, 0.11, 0.11), s * 0.12, -0.78, 0.04), N]]; });
      feet(0.27, 0.1, 0.08, O, 0.19, 0.11, 0.31, function () { return [[at(box(0.16, 0.24, 0.17), 0, 0.28, -0.05), W], [at(ball(0.1, 0.09, 0.08), 0, 0.5, 0.09), O]]; }); sparkles('#fff176');
      look = { g: H, F: function () { return 0.27; }, ex: 0.1, ey: 0.01, es: 0.55 }; head = { g: H, y: 0.24, r: 0.27, z: 0, k: 0.45 }; neck = { g: body, y: 1.68, x: 0.33, z: 0.27, k: 0.55 }; P.size = 1.05; P.lift = 1.6;
    }
    function catghost() {
      var C = '#f6f3ff', H = G(body, 0, 1.42, 0.04), h = headShape({ rx: 0.78, ry: 0.62, rz: 0.6, m: 0.03, mw: 0.2, mh: 0.12, mv: -0.14 }, C); P.head = H;
      var p = [h.part, [patch(h.F, -0.16, 0.5, 0.05, 0.1, 0.03), '#c9c4f2'], [patch(h.F, 0, 0.52, 0.05, 0.1, 0.03), '#c9c4f2'], [patch(h.F, 0.16, 0.5, 0.05, 0.1, 0.03), '#c9c4f2'], [patch(h.F, 0, -0.1, 0.045, 0.032, 0.05), '#ff8fa8']];
      [-1, 1].forEach(function (s) { [0.06, -0.08].forEach(function (d) { p = p.concat(tube([[s * 0.66, -0.16 + d * 0.5, 0.32], [s * 1.02, -0.14 + d * 1.6, 0.34]], [0.014, 0.008], '#8f88c9', 4)); }); });
      add(H, p); ears(H, 0.46, 0.4, -0.02, C, 1.05); face(H, h.F, { ex: 0.29, ey: 0.08, es: 1.12, my: -0.2, cat: true, cx: 0.52, cy: -0.14 });
      add(body, [[at(ball(0.48, 0.52, 0.4, 0.02, 32), 0, 0.72, 0), C]].concat(tube([[0, 0.5, 0], [0.12, 0.25, -0.05], [0.5, 0.12, -0.1], [0.85, 0.35, -0.12], [0.88, 0.72, -0.12]], [0.38, 0.28, 0.17, 0.1, 0.04], C)));
      if (!wear.neck) add(body, [[at(new T.TorusBufferGeometry(0.42, 0.065, 10, 36), 0, 0.93, 0.02, PI / 2), '#e57373'], [at(ball(0.12, 0.12, 0.1), 0, 0.84, 0.46), GOLD], [at(ball(0.03, 0.045, 0.03, 0, 8), 0, 0.8, 0.555), '#8d6e00']]);
      arms(0.42, 0.86, 0.18, function (s) { return [[at(ball(0.2, 0.15, 0.16), s * 0.12, 0, 0.08), C]]; });
      [[-1.15, 1.1, '#c77dea', '#f0d0ff'], [1.2, 1.55, '#4fc3f7', '#d4f3ff']].forEach(function (q) { var g = G(root, q[0], q[1], -0.1); add(g, [[spike(0.12, 0.42, 0.1, 0, 0.08), q[2]], [spike(0.07, 0.27, 0.11, 0, 0.04), q[3]]], false); P.bob.push([g, 'float']); });
      head = { g: H, y: 0.58, r: 0.74, z: 0, k: 0.8 }; neck = { g: body, y: 0.94, x: 0.42, z: 0.38, dz: 0.02, k: 0.7 }; P.float = 0.16;
    }
    function shirt(y0, y1, r) {                         // しましまの セーラー服
      var p = tube([[0, y0, 0], [0, (y0 + y1) / 2, 0], [0, y1, 0]], [r * 1.08, r, r * 0.86], WHITE, 10), h = y1 - y0; p[1] = [at(ball(r * 1.09, 0.05, r * 1.09, 0, 26), 0, y0, 0), WHITE];
      [0.18, 0.5].forEach(function (u) { p.push([at(new T.TorusBufferGeometry(r * (1.05 - u * 0.12), 0.035, 8, 36), 0, y0 + h * u, 0, PI / 2), '#64b5f6']); });
      p.push([at(ball(r * 0.98, 0.09, r * 0.96, 0, 26), 0, y1 - 0.02, 0), '#1e5aa8']); if (!wear.neck) p.push([at(spike(0.08, 0.26, 0.05), 0, y1 - 0.02, r * 0.98, PI - 0.1), '#e53935']); return p;
    }
    function octokid() {
      var C = '#f48fb1', H = G(body, 0, 0.78, 0); P.head = H; H.scale.setScalar(0.76); var D = dome(H, { y0: 0.5, top: 1.02, bot: 0.4, rx: 0.95, rz: 0.86 }, C); D.skin.push([patch(D.F, -0.44, 1.2, 0.1, 0.09, 0.03), '#fbc4d6'], [patch(D.F, 0.5, 1.12, 0.06, 0.055, 0.03), '#fbc4d6']); add(H, D.skin);
      face(H, D.F, std({ ey: 0.82, my: 0.57, cy: 0.58, blush: '#ff7f9f' })); if (!wear.head) sailor(H, 0, 1.44, 0, 1);
      var p = shirt(0.5, 0.86, 0.37); [-1, 1].forEach(function (s) { p = p.concat(tube([[s * 0.18, 0.45, 0], [s * 0.2, 0.15, 0.02]], [0.13, 0.12], C, 5)); }); add(body, p);
      arms(0.34, 0.8, 0, function (s) { return tube([[0, 0, 0], [s * 0.26, -0.05, 0.04], [s * 0.42, -0.26, 0.08], [s * 0.44, -0.44, 0.12]], [0.13, 0.125, 0.12, 0.12], C, 14); }); feet(0.21, 0.1, 0.1, '#1e5aa8', 0.18, 0.11, 0.26);
      neck = { g: body, y: 0.84, x: 0.37, z: 0.36, k: 0.65 }; P.lift = 1.5; P.size = 0.95;
    }
    function boy() {
      var S = '#ffdcc2', C = '#f48fb1', DK = '#ec6f99', H = G(body, 0, 1.44, 0), h = headShape({ rx: 0.52, ry: 0.48, rz: 0.47, m: 0, mw: 1, mh: 1, mv: 0 }, S), i; P.head = H;
      var p = [h.part, [at(ball(0.545, 0.44, 0.49, 0.03, 28), 0, 0.12, -0.07), '#6d4c41'], [at(ball(0.08, 0.09, 0.07), -0.52, -0.06, 0), S], [at(ball(0.08, 0.09, 0.07), 0.52, -0.06, 0), S]]; [-0.3, -0.12, 0.08, 0.27].forEach(function (x) { p.push([at(ball(0.13, 0.09, 0.06), x, 0.26, h.F(x, 0.26) - 0.01, 0, 0, x), '#6d4c41']); });
      add(H, p); face(H, h.F, { ex: 0.2, ey: 0.02, es: 0.88, my: -0.2, mw: 0.11, cx: 0.33, cy: -0.14, cs: 0.75, blush: '#ffb199' });
      if (!wear.head) {                                 // たこの ぼうし
        var O = G(H, 0, 0.3, -0.03), q = [[at(K.shape(36, 24, function (v) { v.set(v.x * 0.64, v.y > 0 ? v.y * 0.6 : v.y * 0.08, v.z * 0.6); }), 0, 0, 0), C], [at(new T.TorusBufferGeometry(0.61, 0.065, 10, 40), 0, 0, 0, PI / 2), DK]];
        [-1, 1].forEach(function (s) { q.push([at(ball(0.09, 0.1, 0.05), s * 0.14, 0.22, 0.54, -0.3), WHITE], [at(ball(0.045, 0.055, 0.04), s * 0.14, 0.215, 0.585, -0.3), INK]); q = q.concat(tube([[s * 0.56, 0, 0.05], [s * 0.72, -0.18, 0.1], [s * 0.68, -0.4, 0.14], [s * 0.82, -0.5, 0.18]], [0.12, 0.11, 0.09, 0.06], C, 14)); }); q.push([at(ball(0.08, 0.07, 0.04), -0.3, 0.42, 0.33, -0.7, -0.6), '#fbc4d6']); add(O, q);
      }
      p = shirt(0.66, 0.98, 0.3); p.push([at(box(0.33, 0.14, 0.26), 0, 0.55, 0), '#1e5aa8']); [-1, 1].forEach(function (s) { p.push([at(box(0.15, 0.1, 0.17), s * 0.16, 0.43, 0), '#1e5aa8']); p = p.concat(tube([[s * 0.16, 0.4, 0], [s * 0.17, 0.15, 0]], [0.09, 0.085], S, 4)); }); add(body, p);
      arms(0.28, 0.92, 0, function (s) { return [[at(ball(0.14, 0.12, 0.13), s * 0.04, 0, 0), WHITE]].concat(s < 0 ? tube([[-0.06, 0, 0], [-0.22, -0.16, 0.03], [-0.26, -0.38, 0.08]], [0.085, 0.08, 0.09], S, 10) : tube([[0.06, 0, 0], [0.32, -0.04, 0.06], [0.5, 0.2, 0.1]], [0.085, 0.08, 0.09], S, 10)); });
      feet(0.18, 0.09, 0.08, '#1e5aa8', 0.15, 0.1, 0.23); sparkles('#81d4fa'); head = { g: H, y: 0.44, r: 0.52, z: -0.02, k: 0.68 }; neck = { g: body, y: 0.97, x: 0.27, z: 0.27, k: 0.6 }; P.size = 0.95;
    }

    /* ---------- おしゃれアイテム ---------- */
    function dress() {
      var g, p = [], i, w, s;
      if (wear.head && head) {
        g = G(head.g, 0, head.y - 0.1 * head.k, head.z); g.scale.setScalar(head.k); var id = wear.head;
        if (id === 'hat') p = [[ball(0.92, 0.07, 0.86, 0.03, 32), '#f2d27a'], [at(ball(0.54, 0.46, 0.5, 0.02, 28), 0, 0.06, 0), '#f2d27a'], [at(new T.TorusBufferGeometry(0.52, 0.06, 8, 40), 0, 0.12, 0, PI / 2), '#e85d5d']];
        else if (id === 'cap') p = [[at(ball(0.62, 0.46, 0.6, 0.015, 30), 0, -0.02, 0), '#4f8fe6'], [at(ball(0.42, 0.05, 0.4, 0, 24), 0, 0.0, 0.62, 0.18), '#2c5fa8'], [at(ball(0.07, 0.05, 0.07, 0, 12), 0, 0.45, 0), '#2c5fa8']];
        else if (id === 'ribbon') { g.position.x = head.r * 0.32; g.rotation.z = -0.3; p = [[at(ball(0.27, 0.2, 0.1), -0.26, 0.16, 0.12, 0, 0, -0.35), '#ff7fae'], [at(ball(0.27, 0.2, 0.1), 0.26, 0.16, 0.12, 0, 0, 0.35), '#ff7fae'], [at(ball(0.11, 0.11, 0.11), 0, 0.14, 0.15), '#ff5c9a']]; }
        else if (id === 'flower') { var c = ['#ff8fb3', '#ffd23f', '#8fd3ff', '#ffffff']; for (i = 0; i < 8; i++) { w = i * PI / 4; var x = Math.sin(w) * 0.56, z = Math.cos(w) * 0.52; p.push([at(ball(0.16, 0.14, 0.16, 0.05, 14), x, -0.02, z), c[i % 4]], [at(ball(0.065, 0.065, 0.065, 0, 10), x * 1.24, 0.02, z * 1.24), i % 4 === 3 ? '#ffd23f' : WHITE]); } p.push([at(new T.TorusBufferGeometry(0.52, 0.05, 8, 36), 0, -0.05, 0, PI / 2), '#6cc26c']); }
        if (p.length) add(g, p);
      }
      if (wear.face && look) {
        var F = look.F, k = look.es, sun = wear.face === 'sunglasses'; p = [];
        for (i = 0; i < 2; i++) { s = i ? 1 : -1; g = stick(look.g, F, s * look.ex, look.ey, 0.075 * k); add(g, sun ? [[box(0.17 * k, 0.12 * k, 0.03 * k), '#22252e'], [at(ball(0.045 * k, 0.02 * k, 0.015, 0, 8), -0.06 * k, 0.05 * k, 0.03 * k), '#8a8f9c']] : [[new T.TorusBufferGeometry(0.17 * k, 0.022 * k, 8, 30), '#333333']]); if (sun) g.rotation.z = 0; }
        var z0 = Math.max(F(0, look.ey), F(look.ex * 0.4, look.ey)) + 0.07 * k; add(look.g, [[at(ball(Math.max(0.03, look.ex - 0.13 * k), 0.02 * k, 0.02 * k, 0, 10), 0, look.ey + 0.02 * k, z0), sun ? '#22252e' : '#333333']]);
      }
      if (wear.neck && neck) {
        g = G(neck.g, 0, neck.y, neck.dz || 0); var t = 0.1 * neck.k;
        if (wear.neck === 'scarf') { var ring = new T.TorusBufferGeometry(1, 0.1, 10, 44); ring.applyMatrix4(new T.Matrix4().makeScale(neck.x * 1.0, neck.z * 1.0, 1.3 * neck.k)); var tz = neck.lay ? 0.12 : 0; add(g, [[at(ring, 0, 0, 0, PI / 2 + (neck.lay || 0)), '#e85d5d'], [at(box(0.1 * neck.k, 0.26 * neck.k, 0.04), 0.3 * neck.x, -0.24 * neck.k - tz * 2, neck.z * 0.98 + 0.05 - tz, -0.05, 0.15, 0.15), '#e85d5d'], [at(box(0.105 * neck.k, 0.03, 0.045), 0.3 * neck.x + 0.05 * neck.k, -0.4 * neck.k - tz * 2, neck.z * 0.98 + 0.06 - tz, -0.05, 0.15, 0.15), '#ffd6d6']]); }
        else { g.position.z += neck.z + 0.05; g.scale.setScalar(neck.k); add(g, [[at(ball(0.2, 0.15, 0.08), -0.18, 0, 0, 0, 0, 0.25), '#7a5cff'], [at(ball(0.2, 0.15, 0.08), 0.18, 0, 0, 0, 0, -0.25), '#7a5cff'], [at(ball(0.075, 0.08, 0.09), 0, 0, 0.02), '#4a33b0']]); }
      }
    }

    function egg() {
      var parts = [], c = EGG[id];
      function f(v, k) { var b = K.bump(v.x, v.y, v.z, 0.012) * k; v.set(v.x * 0.72 * b, 0.8 + v.y * (v.y > 0 ? 1.02 : 0.78) * b, v.z * 0.72 * b); }
      parts.push([K.shape(56, 40, function (v) { f(v, 1); }), '#fff3d6']);
      // まわりに ぐるっと 水玉
      [[-0.35, 0.35, 0.9, 0.19], [0.42, -0.12, 0.9, 0.25], [-0.25, -0.5, 0.85, 0.15, 1], [0.35, 0.62, 0.7, 0.12, 1], [1, 0.3, -0.1, 0.2], [-1, -0.1, 0, 0.23], [0.3, 0.3, -1, 0.24], [-0.5, -0.35, -0.8, 0.17, 1], [-0.45, 0.6, -0.6, 0.14], [0.75, -0.5, -0.6, 0.16, 1]].forEach(function (q) {
        var n = new T.Vector3(q[0], q[1], q[2]).normalize(), a = new T.Vector3(0, 1, 0).cross(n).normalize(), b = new T.Vector3().crossVectors(n, a);
        parts.push([K.shape(20, 12, function (v) { var x = v.x * q[3], y = v.y * q[3], z = v.z; v.copy(n).addScaledVector(a, x).addScaledVector(b, y).normalize(); f(v, 1 + z * 0.028); }), c[q[4] || 0]]);
      });
      add(body, parts); P.size = 0.75;
    }

    if (!stage) egg(); else { MAKE[id](stage); dress(); }
    for (var i = 0; i < P.bob.length; i++) P.bob[i][2] = P.bob[i][0].position.y;
    P.h = new T.Box3().setFromObject(root).max.y;      // 背の高さ（カメラと ジャンプの高さを 合わせる）
    return P;
  }
  return { make: make, has: function (id, stage) { return !!EGG[id] && stage >= 0 && stage <= 4; } };
})();
