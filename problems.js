/*
 * 問題の設定ファイル（1年〜6年）
 *
 * UNITS[学年] に「単元」が並んでいます。1つの単元は
 *   id    : ほかと重ならない名前
 *   label : ボタンに出る名前
 *   keys  : 数字以外に使うボタン（'.' 小数点 / 'r' あまり / 'f' ぶんの / 't' と）
 *   reduce: true なら「約分して答える」単元
 *   gen   : 問題を1つ作る関数
 *
 * 問題文の中の分数は [2/5] 、帯分数は 1[2/5] と書くと、画面では縦の分数で表示されます。
 */
var PROBLEMS = (function () {
  'use strict';

  // ---------- 道具 ----------
  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function randNot10(a, b) { var x; do { x = rand(a, b); } while (x % 10 === 0); return x; }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  // 小数は「1000倍した整数」であつかいます（2.5 → 2500）。計算のずれを防ぐためです。
  function fmt(m) {
    var s = String(Math.floor(m / 1000)), f = m % 1000;
    if (f) s += '.' + ('00' + f).slice(-3).replace(/0+$/, '');
    return s;
  }
  function fr(n, d) { return '[' + n + '/' + d + ']'; }
  function mixed(w, n, d) { return w + fr(n, d); }
  // 答えの形
  function N(v) { return { type: 'num', m: v * 1000 }; }          // 整数
  function M(m) { return { type: 'num', m: m }; }                 // 小数（1000倍）
  function R(q, r) { return { type: 'rem', q: q, r: r }; }        // あまり
  function F(n, d) {                                              // 分数（約分する）
    var g = gcd(n, d); n /= g; d /= g;
    return d === 1 ? N(n) : { type: 'frac', n: n, d: d };
  }
  function Fraw(n, d) {                                           // 分数（約分しない：3・4年）
    return n % d === 0 ? N(n / d) : { type: 'frac', n: n, d: d };
  }
  function redFrac() {                                            // 約分ずみの真分数
    var d, n; do { d = rand(2, 9); n = rand(1, d - 1); } while (gcd(n, d) !== 1); return [n, d];
  }
  function Q(text, ans) { return { text: text, ans: ans }; }
  var PLUS = ' + ', MINUS = ' − ', TIMES = ' × ', DIV = ' ÷ ';

  // ---------- 単元 ----------
  var UNITS = {
    1: [
      { id: '1a', label: '10までの たしざん', gen: function () { var a = rand(1, 9), b = rand(1, 10 - a); return Q(a + PLUS + b, N(a + b)); } },
      { id: '1b', label: '10までの ひきざん', gen: function () { var a = rand(2, 10), b = rand(1, a); return Q(a + MINUS + b, N(a - b)); } },
      { id: '1c', label: 'くりあがりの ある たしざん', gen: function () { var a = rand(2, 9), b = rand(Math.max(2, 11 - a), 9); return Q(a + PLUS + b, N(a + b)); } },
      { id: '1d', label: 'くりさがりの ある ひきざん', gen: function () { var a = rand(11, 18), b = rand(a % 10 + 1, 9); return Q(a + MINUS + b, N(a - b)); } },
      { id: '1e', label: '3つの かずの けいさん', gen: function () {
        var t = rand(0, 2), a, b, c;
        if (t === 0) { do { a = rand(1, 9); b = rand(1, 9); c = rand(1, 9); } while (a + b + c > 20); return Q(a + PLUS + b + PLUS + c, N(a + b + c)); }
        if (t === 1) { do { a = rand(10, 18); b = rand(1, 9); c = rand(1, 9); } while (a - b - c < 0); return Q(a + MINUS + b + MINUS + c, N(a - b - c)); }
        a = rand(1, 9); b = rand(1, 9); c = rand(1, a + b); return Q(a + PLUS + b + MINUS + c, N(a + b - c));
      } }
    ],
    2: [
      { id: '2a', label: '2けたの たしざん', gen: function () {
        var a, b;
        if (rand(0, 1) === 0) { a = rand(1, 8) * 10 + rand(2, 9); b = rand(10 - a % 10, 9); }
        else { var ao = rand(1, 9); a = rand(1, 8) * 10 + ao; b = rand(1, 8) * 10 + rand(10 - ao, 9); }
        return Q(a + PLUS + b, N(a + b));
      } },
      { id: '2b', label: '2けたの ひきざん', gen: function () {
        var t = rand(0, 2), a, b, ao;
        if (t === 0) { a = 10 + rand(0, 8); b = rand(a % 10 + 1, 9); }
        else if (t === 1) { var at = rand(2, 9); ao = rand(0, 8); a = at * 10 + ao; b = rand(1, at - 1) * 10 + rand(ao + 1, 9); }
        else { ao = rand(0, 8); a = 100 + rand(0, 5) * 10 + ao; b = rand(1, 9) * 10 + rand(ao + 1, 9); }
        return Q(a + MINUS + b, N(a - b));
      } },
      { id: '2c', label: '3けたの たしざん・ひきざん', gen: function () {
        var a, b;
        if (rand(0, 1) === 0) { a = rand(100, 899); b = rand(10, 99); return Q(a + PLUS + b, N(a + b)); }
        a = rand(110, 999); b = rand(10, 99); return Q(a + MINUS + b, N(a - b));
      } },
      { id: '2d', label: 'かけざん（九九）', gen: function () { var a = rand(1, 9), b = rand(1, 9); return Q(a + TIMES + b, N(a * b)); } }
    ],
    3: [
      { id: '3a', label: '大きな数の たし算・ひき算', gen: function () {
        var t = rand(0, 2), a, b;
        if (t === 0) { a = rand(100, 999); b = rand(100, 999); return Q(a + PLUS + b, N(a + b)); }
        if (t === 1) { a = rand(1000, 8999); b = rand(100, 999); return Q(a + PLUS + b, N(a + b)); }
        a = rand(1000, 9999); b = rand(100, 999); return Q(a + MINUS + b, N(a - b));
      } },
      { id: '3b', label: 'かけ算（×1けた）', gen: function () { var a = rand(0, 1) ? rand(12, 99) : rand(102, 999), b = rand(2, 9); return Q(a + TIMES + b, N(a * b)); } },
      { id: '3c', label: 'かけ算（×2けた）', gen: function () { var a = rand(0, 2) ? rand(12, 99) : rand(102, 999), b = rand(11, 99); return Q(a + TIMES + b, N(a * b)); } },
      { id: '3d', label: 'わり算', gen: function () { var d = rand(2, 9), q = rand(1, 9); return Q((d * q) + DIV + d, N(q)); } },
      { id: '3e', label: 'あまりの ある わり算', keys: ['r'], gen: function () { var d = rand(2, 9), q = rand(1, 9), r = rand(1, d - 1); return Q((d * q + r) + DIV + d, R(q, r)); } },
      { id: '3f', label: '小数の たし算・ひき算', keys: ['.'], gen: function () {
        var a, b;
        if (rand(0, 1) === 0) { a = randNot10(11, 99); b = randNot10(11, 99); return Q(fmt(a * 100) + PLUS + fmt(b * 100), M((a + b) * 100)); }
        a = randNot10(21, 99); b = randNot10(11, a - 1); return Q(fmt(a * 100) + MINUS + fmt(b * 100), M((a - b) * 100));
      } },
      { id: '3g', label: '分数の たし算・ひき算', keys: ['f'], gen: function () {
        var d = rand(3, 9), t = rand(0, 2), n1, n2;
        if (t === 0) { n1 = rand(1, d - 1); n2 = rand(1, d - n1); return Q(fr(n1, d) + PLUS + fr(n2, d), Fraw(n1 + n2, d)); }
        if (t === 1) { n1 = rand(2, d - 1); n2 = rand(1, n1 - 1); return Q(fr(n1, d) + MINUS + fr(n2, d), Fraw(n1 - n2, d)); }
        n1 = rand(1, d - 1); return Q('1' + MINUS + fr(n1, d), Fraw(d - n1, d));
      } }
    ],
    4: [
      { id: '4a', label: 'わり算（÷1けた）', gen: function () { var d = rand(2, 9), q = rand(0, 1) ? rand(11, 99) : rand(101, 199); return Q((d * q) + DIV + d, N(q)); } },
      { id: '4b', label: 'わり算（÷2けた）', gen: function () {
        var d, q;
        if (rand(0, 1) === 0) { d = rand(11, 40); q = rand(2, 9); } else { d = rand(11, 30); q = rand(11, 40); }
        return Q((d * q) + DIV + d, N(q));
      } },
      { id: '4c', label: 'あまりの ある わり算', keys: ['r'], gen: function () {
        var d, q;
        if (rand(0, 1) === 0) { d = rand(2, 9); q = rand(11, 99); } else { d = rand(11, 30); q = rand(2, 9); }
        var r = rand(1, d - 1); return Q((d * q + r) + DIV + d, R(q, r));
      } },
      { id: '4d', label: '小数の たし算・ひき算', keys: ['.'], gen: function () {
        var a, b;  // 0.01 の位まで
        if (rand(0, 1) === 0) { a = randNot10(11, 999); b = randNot10(11, 999); return Q(fmt(a * 10) + PLUS + fmt(b * 10), M((a + b) * 10)); }
        a = randNot10(101, 999); b = randNot10(11, a - 1); return Q(fmt(a * 10) + MINUS + fmt(b * 10), M((a - b) * 10));
      } },
      { id: '4e', label: '小数の かけ算・わり算', keys: ['.'], gen: function () {
        var t = rand(0, 2), a, n;
        if (t === 0) { a = randNot10(11, 99); n = rand(2, 9); return Q(fmt(a * 100) + TIMES + n, M(a * n * 100)); }
        if (t === 1) { a = randNot10(11, 49); n = rand(11, 30); return Q(fmt(a * 100) + TIMES + n, M(a * n * 100)); }
        a = randNot10(11, 49); n = rand(2, 9); return Q(fmt(a * n * 100) + DIV + n, M(a * 100));
      } },
      { id: '4f', label: '分数の たし算・ひき算', keys: ['f', 't'], gen: function () {
        var d = rand(3, 9), t = rand(0, 2), n1 = rand(1, d - 1), n2 = rand(1, d - 1), w1, w2;
        if (t === 0) return Q(fr(n1, d) + PLUS + fr(n2, d), Fraw(n1 + n2, d));
        if (t === 1) { w1 = rand(1, 3); w2 = rand(1, 3); return Q(mixed(w1, n1, d) + PLUS + mixed(w2, n2, d), Fraw((w1 + w2) * d + n1 + n2, d)); }
        w1 = rand(2, 4); w2 = rand(1, w1 - 1); return Q(mixed(w1, n1, d) + MINUS + mixed(w2, n2, d), Fraw((w1 - w2) * d + n1 - n2, d));
      } },
      { id: '4g', label: '計算の きまり（ ）', gen: function () {
        var t = rand(0, 6), a, b, c, d, q;
        if (t === 0) { a = rand(2, 50); b = rand(2, 9); c = rand(2, 9); return Q(a + PLUS + b + TIMES + c, N(a + b * c)); }
        if (t === 1) { b = rand(2, 9); c = rand(2, 9); a = b * c + rand(1, 40); return Q(a + MINUS + b + TIMES + c, N(a - b * c)); }
        if (t === 2) { a = rand(2, 20); b = rand(2, 20); c = rand(2, 9); return Q('(' + a + PLUS + b + ')' + TIMES + c, N((a + b) * c)); }
        if (t === 3) { a = rand(10, 30); b = rand(1, a - 2); c = rand(2, 9); return Q('(' + a + MINUS + b + ')' + TIMES + c, N((a - b) * c)); }
        if (t === 4) { b = rand(1, 6); c = rand(1, 6); q = rand(2, 9); a = (b + c) * q; return Q(a + DIV + '(' + b + PLUS + c + ')', N(q)); }
        if (t === 5) { a = rand(2, 9); b = rand(2, 9); c = rand(2, 9); d = rand(2, 9); return Q(a + TIMES + b + PLUS + c + TIMES + d, N(a * b + c * d)); }
        b = rand(2, 9); q = rand(5, 12); a = b * q; c = rand(1, q - 1); return Q(a + DIV + b + MINUS + c, N(q - c));
      } }
    ],
    5: [
      { id: '5a', label: '小数の かけ算', keys: ['.'], gen: function () {
        var a = randNot10(11, 99), b;
        if (rand(0, 2)) { b = randNot10(11, 99); return Q(fmt(a * 100) + TIMES + fmt(b * 100), M(a * b * 10)); }
        b = rand(2, 30); return Q(b + TIMES + fmt(a * 100), M(a * b * 100));
      } },
      { id: '5b', label: '小数の わり算', keys: ['.'], gen: function () {
        var b = randNot10(11, 49), q;
        if (rand(0, 1) === 0) { q = randNot10(11, 99); return Q(fmt(b * q * 10) + DIV + fmt(b * 100), M(q * 100)); }
        q = rand(2, 30); return Q(fmt(b * q * 100) + DIV + fmt(b * 100), N(q));
      } },
      { id: '5c', label: '分数の たし算・ひき算（通分）', keys: ['f', 't'], reduce: true, gen: function () {
        var x, y;
        do { x = redFrac(); y = redFrac(); } while (x[1] === y[1] || x[0] * y[1] === y[0] * x[1]);
        if (rand(0, 1) === 0) return Q(fr(x[0], x[1]) + PLUS + fr(y[0], y[1]), F(x[0] * y[1] + y[0] * x[1], x[1] * y[1]));
        if (x[0] * y[1] < y[0] * x[1]) { var s = x; x = y; y = s; }
        return Q(fr(x[0], x[1]) + MINUS + fr(y[0], y[1]), F(x[0] * y[1] - y[0] * x[1], x[1] * y[1]));
      } },
      { id: '5d', label: '分数 × 整数・分数 ÷ 整数', keys: ['f', 't'], reduce: true, gen: function () {
        var x = redFrac(), k = rand(2, 9);
        if (rand(0, 1) === 0) return Q(fr(x[0], x[1]) + TIMES + k, F(x[0] * k, x[1]));
        return Q(fr(x[0], x[1]) + DIV + k, F(x[0], x[1] * k));
      } }
    ],
    6: [
      { id: '6a', label: '分数の かけ算', keys: ['f', 't'], reduce: true, gen: function () {
        var x = redFrac(), y = redFrac();
        if (rand(0, 3) === 0) { var k = rand(2, 9); return Q(k + TIMES + fr(y[0], y[1]), F(k * y[0], y[1])); }
        return Q(fr(x[0], x[1]) + TIMES + fr(y[0], y[1]), F(x[0] * y[0], x[1] * y[1]));
      } },
      { id: '6b', label: '分数の わり算', keys: ['f', 't'], reduce: true, gen: function () {
        var x = redFrac(), y = redFrac();
        if (rand(0, 3) === 0) { var k = rand(2, 9); return Q(k + DIV + fr(y[0], y[1]), F(k * y[1], y[0])); }
        return Q(fr(x[0], x[1]) + DIV + fr(y[0], y[1]), F(x[0] * y[1], x[1] * y[0]));
      } },
      { id: '6c', label: '分数・小数の まじった計算', keys: ['f', 't'], reduce: true, gen: function () {
        var t = rand(0, 2), x = redFrac(), y = redFrac(), z = redFrac(), a = randNot10(1, 19);
        if (t === 0) return Q(fmt(a * 100) + TIMES + fr(x[0], x[1]), F(a * x[0], 10 * x[1]));
        if (t === 1) return Q(fr(x[0], x[1]) + DIV + fmt(a * 100), F(x[0] * 10, x[1] * a));
        return Q(fr(x[0], x[1]) + TIMES + fr(y[0], y[1]) + DIV + fr(z[0], z[1]), F(x[0] * y[0] * z[1], x[1] * y[1] * z[0]));
      } }
    ]
  };

  // =====================================================================
  //  いろいろな もんだい（文章題・単位・時間・図形・割合など）
  //  W(...) は文章の問題、E(...) は「□ + 25 = 63」のような式の問題です。
  //  unit はこたえの後ろに出る単位、prefix はこたえの前に出る文字です。
  // =====================================================================
  function pick(a) { return a[rand(0, a.length - 1)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rand(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function W(text, ans, unit, keys) { return { text: text, ans: ans, word: true, unit: unit || '', keys: keys }; }
  function E(text, ans, prefix) { return { text: text, ans: ans, eq: false, prefix: prefix || '□ =' }; }
  var PI = 3140; // 円周率 3.14 を1000倍したもの

  var THINGS1 = [['りんご', 'こ'], ['みかん', 'こ'], ['えんぴつ', 'ほん'], ['ことり', 'わ'], ['ふうせん', 'こ'], ['あめ', 'こ'], ['くるま', 'だい']];

  var APPLY = {
    1: [
      { id: '1w', label: 'ぶんしょうだい', gen: function () {
        var t = rand(0, 3), x = pick(THINGS1), a, b;
        if (t === 0) { a = rand(2, 9); b = rand(1, 9); return W(x[0] + 'が ' + a + x[1] + ' あります。' + b + x[1] + ' もらうと、ぜんぶで なん' + x[1] + 'に なりますか。', N(a + b), x[1]); }
        if (t === 1) { a = rand(5, 18); b = rand(1, Math.min(9, a - 1)); return W(x[0] + 'が ' + a + x[1] + ' あります。' + b + x[1] + ' あげると、のこりは なん' + x[1] + 'ですか。', N(a - b), x[1]); }
        if (t === 2) { a = rand(6, 15); b = rand(1, a - 1); return W('あかい はなが ' + a + 'ほん、しろい はなが ' + b + 'ほん あります。どちらが なんぼん おおいですか。（ちがいを こたえよう）', N(a - b), 'ほん'); }
        a = rand(5, 12); b = rand(1, a - 1); return W('こどもが ' + a + 'にん 1れつに ならんで います。まえから ' + b + 'ばんめの ひとの うしろには、なんにん いますか。', N(a - b), 'にん');
      } },
      { id: '1n', label: '100までの かず', gen: function () {
        var t = rand(0, 3), a, b;
        if (t === 0) { a = rand(1, 9); b = rand(0, 9); return W('10が ' + a + 'こと、1が ' + b + 'こで いくつ？', N(a * 10 + b)); }
        if (t === 1) { a = rand(20, 90); b = rand(1, 9); return W(a + ' より ' + b + ' おおきい かずは？', N(a + b)); }
        if (t === 2) { a = rand(20, 99); b = rand(1, 9); return W(a + ' より ' + b + ' ちいさい かずは？', N(a - b)); }
        a = rand(2, 10); return W((a * 10) + ' は、10が なんこ？', N(a), 'こ');
      } }
    ],
    2: [
      { id: '2w', label: 'ぶんしょうだい', gen: function () {
        var t = rand(0, 3), a, b;
        if (t === 0) { a = rand(15, 68); b = rand(12, 31); return W('こうえんに 子どもが ' + a + '人 います。あとから ' + b + '人 来ました。みんなで 何人に なりましたか。', N(a + b), '人'); }
        if (t === 1) { a = rand(40, 98); b = rand(12, a - 10); return W('いろがみが ' + a + 'まい あります。' + b + 'まい つかうと、のこりは 何まいですか。', N(a - b), 'まい'); }
        if (t === 2) { a = rand(2, 9); b = rand(2, 9); return W('1はこに ケーキが ' + a + 'こずつ 入って います。' + b + 'はこでは、ケーキは ぜんぶで 何こですか。', N(a * b), 'こ'); }
        a = rand(50, 100); b = rand(10, a - 5); return W(a + '円 もって います。' + b + '円の おかしを かうと、のこりは 何円ですか。', N(a - b), '円');
      } },
      { id: '2u', label: '長さ・かさの たんい', gen: function () {
        var t = rand(0, 4), a, b;
        if (t === 0) { a = rand(1, 20); b = rand(1, 9); return W(a + 'cm ' + b + 'mm は 何mm ですか。', N(a * 10 + b), 'mm'); }
        if (t === 1) { a = rand(1, 5); b = rand(1, 99); return W(a + 'm ' + b + 'cm は 何cm ですか。', N(a * 100 + b), 'cm'); }
        if (t === 2) { a = rand(1, 5); b = rand(1, 9); return W(a + 'L ' + b + 'dL は 何dL ですか。', N(a * 10 + b), 'dL'); }
        if (t === 3) { a = rand(1, 9); return W(a + 'dL は 何mL ですか。', N(a * 100), 'mL'); }
        a = rand(2, 30); return W((a * 10) + 'mm は 何cm ですか。', N(a), 'cm');
      } },
      { id: '2t', label: '時こくと 時間', gen: function () {
        var t = rand(0, 3), h = rand(1, 10), m, n;
        if (t === 0) { m = rand(1, 11) * 5; return W('1時間' + m + '分は 何分ですか。', N(60 + m), '分'); }
        if (t === 1) { m = rand(6, 11) * 5; n = rand(Math.max(2, 12 - m / 5), 8) * 5; return W(h + '時' + m + '分の ' + n + '分あとは、' + (h + 1) + '時 何分ですか。', N(m + n - 60), '分'); }
        if (t === 2) { m = rand(0, 6) * 5; n = rand(m / 5 + 2, 11) * 5; return W(h + '時' + (m || '') + (m ? '分' : '') + 'から ' + h + '時' + n + '分までは 何分ですか。', N(n - m), '分'); }
        m = rand(13, 23) * 5; return W(m + '分は 1時間 何分ですか。', N(m - 60), '分');
      } },
      { id: '2n', label: '1000までの 数', gen: function () {
        var t = rand(0, 3), a, b, c;
        if (t === 0) { a = rand(1, 9); b = rand(0, 9); c = rand(0, 9); return W('100を ' + a + 'こ、10を ' + b + 'こ、1を ' + c + 'こ あわせた 数は？', N(a * 100 + b * 10 + c)); }
        if (t === 1) { a = rand(11, 99); return W('10を ' + a + 'こ あつめた 数は？', N(a * 10)); }
        if (t === 2) { a = rand(1, 9) * (rand(0, 1) ? 100 : 10); return W('1000より ' + a + ' 小さい 数は？', N(1000 - a)); }
        a = rand(10, 99); return W((a * 10) + ' は、10を 何こ あつめた 数ですか。', N(a), 'こ');
      } }
    ],
    3: [
      { id: '3w', label: '文章題', gen: function () {
        var t = rand(0, 3), a, b, q, r;
        if (t === 0) { a = rand(3, 15) * 10; b = rand(2, 9); return W('1こ ' + a + '円の パンを ' + b + 'こ 買うと、代金は 何円ですか。', N(a * b), '円'); }
        if (t === 1) { b = rand(2, 9); q = rand(2, 9); return W((b * q) + 'まいの カードを ' + b + '人で 同じ数ずつ 分けると、1人 何まいに なりますか。', N(q), 'まい'); }
        if (t === 2) { b = rand(3, 9); q = rand(2, 9); r = rand(1, b - 1); return W((b * q + r) + '本の えんぴつを ' + b + '本ずつ たばに すると、何たば できて 何本 あまりますか。', R(q, r), '', ['r']); }
        b = rand(3, 6); a = b * rand(3, 8) + rand(1, b - 1); return W(a + '人が 長いすに すわります。1きゃくに ' + b + '人ずつ すわると、長いすは 何きゃく いりますか。', N(Math.ceil(a / b)), 'きゃく');
      } },
      { id: '3u', label: '長さ・重さの 単位', gen: function () {
        var t = rand(0, 4), a, b;
        if (t === 0) { a = rand(1, 9); b = rand(1, 999); return W(a + 'km ' + b + 'm は 何m ですか。', N(a * 1000 + b), 'm'); }
        if (t === 1) { a = rand(1, 9); return W((a * 1000) + 'm は 何km ですか。', N(a), 'km'); }
        if (t === 2) { a = rand(1, 9); b = rand(1, 999); return W(a + 'kg ' + b + 'g は 何g ですか。', N(a * 1000 + b), 'g'); }
        if (t === 3) { a = rand(1, 9); return W(a + 't は 何kg ですか。', N(a * 1000), 'kg'); }
        a = rand(2, 9); return W((a * 1000) + 'g は 何kg ですか。', N(a), 'kg');
      } },
      { id: '3t', label: '時こくと 時間（秒）', gen: function () {
        var t = rand(0, 3), h = rand(2, 10), m, n;
        if (t === 0) { m = rand(1, 59); return W('1分' + m + '秒は 何秒ですか。', N(60 + m), '秒'); }
        if (t === 1) { m = rand(61, 119); return W(m + '秒は 1分 何秒ですか。', N(m - 60), '秒'); }
        if (t === 2) { m = rand(4, 10) * 5; n = rand(1, 8) * 5; return W(h + '時' + m + '分から ' + (h + 1) + '時' + n + '分までは 何分ですか。', N(60 - m + n), '分'); }
        m = rand(1, 5) * 5; n = rand(m / 5 + 1, 11) * 5; return W(h + '時' + m + '分の ' + n + '分前は、' + (h - 1) + '時 何分ですか。', N(60 + m - n), '分');
      } },
      { id: '3box', label: '□を 使った 式', gen: function () {
        var t = rand(0, 4), a, b, c;
        if (t === 0) { a = rand(10, 60); c = a + rand(5, 60); return E('□ + ' + a + ' = ' + c, N(c - a)); }
        if (t === 1) { a = rand(10, 60); b = rand(5, 60); return E('□ − ' + a + ' = ' + b, N(a + b)); }
        if (t === 2) { a = rand(2, 9); b = rand(2, 9); return E('□ × ' + a + ' = ' + (a * b), N(b)); }
        if (t === 3) { a = rand(2, 9); b = rand(2, 9); return E('□ ÷ ' + a + ' = ' + b, N(a * b)); }
        a = rand(2, 9); b = rand(2, 9); return E(a + ' × □ = ' + (a * b), N(b));
      } },
      { id: '3n', label: '大きな 数（万）', gen: function () {
        var t = rand(0, 3), a, b;
        if (t === 0) { a = rand(1, 99); b = rand(0, 9); return W('1万を ' + a + 'こ、1000を ' + b + 'こ あわせた 数は？', N(a * 10000 + b * 1000)); }
        if (t === 1) { a = rand(100, 9999); return W(a + ' を 10倍した 数は？', N(a * 10)); }
        if (t === 2) { a = rand(10, 9999) * 10; return W(a + ' を 10で わった 数は？', N(a / 10)); }
        a = rand(11, 99); return W('1000を ' + a + 'こ 集めた 数は？', N(a * 1000));
      } }
    ],
    4: [
      { id: '4w', label: '文章題', gen: function () {
        var t = rand(0, 3), a, b, c;
        if (t === 0) { b = rand(6, 15) * 10; a = b * rand(3, 9); return W(a + '円で、1本 ' + b + '円の ペンは 何本 買えますか。', N(a / b), '本'); }
        if (t === 1) { a = rand(8, 15) * 10; b = rand(2, 5); c = rand(10, 15) * 10; return W('1こ ' + a + '円の パンを ' + b + 'こと、' + c + '円の ジュースを 1本 買いました。代金は 何円ですか。', N(a * b + c), '円'); }
        if (t === 2) { a = rand(3, 9) * 10; b = rand(3, 9); return W('1まい ' + a + '円の 画用紙を ' + b + 'まい 買って、1000円 出しました。おつりは 何円ですか。', N(1000 - a * b), '円'); }
        a = randNot10(11, 29); b = rand(2, 9); return W('1本 ' + fmt(a * 100) + 'L の ジュースが ' + b + '本 あります。ぜんぶで 何L ですか。', M(a * b * 100), 'L', ['.']);
      } },
      { id: '4r', label: 'がい数', gen: function () {
        var t = rand(0, 3), a;
        if (t === 0) { a = rand(1000, 9999); return W(a + ' を 四捨五入して、百の位までの がい数に すると？', N(Math.round(a / 100) * 100)); }
        if (t === 1) { a = rand(10000, 99999); return W(a + ' を 四捨五入して、千の位までの がい数に すると？', N(Math.round(a / 1000) * 1000)); }
        if (t === 2) { a = rand(100, 9999); var p = Math.pow(10, String(a).length - 1); return W(a + ' を 四捨五入して、上から1けたの がい数に すると？', N(Math.round(a / p) * p)); }
        a = rand(3, 9) * 10; return W('四捨五入して 十の位までの がい数に すると ' + a + ' に なる 整数のうち、いちばん 小さい 数は？', N(a - 5));
      } },
      { id: '4n', label: '大きな 数（億・兆）', gen: function () {
        var t = rand(0, 3), a, b;
        if (t === 0) { a = rand(1, 9); b = rand(1, 9); return W('1億を ' + a + 'こと、1000万を ' + b + 'こ あわせた 数は 何万ですか。', N(a * 10000 + b * 1000), '万'); }
        if (t === 1) { a = rand(2, 99); return W(a + '億を 10倍した 数は 何億ですか。', N(a * 10), '億'); }
        if (t === 2) { a = rand(1, 9); b = rand(1, 999); return W(a + '兆' + b + '億は 何億ですか。', N(a * 10000 + b), '億'); }
        a = rand(1, 9); return W(a + '億を 10で わった 数は 何万ですか。', N(a * 1000), '万');
      } },
      { id: '4m', label: '面積', gen: function () {
        var t = rand(0, 4), a, b;
        if (t === 0) { a = rand(2, 15); b = rand(2, 15); return W('たて ' + a + 'cm、よこ ' + b + 'cm の 長方形の 面積は？', N(a * b), 'cm²'); }
        if (t === 1) { a = rand(2, 15); return W('1辺が ' + a + 'cm の 正方形の 面積は？', N(a * a), 'cm²'); }
        if (t === 2) { a = rand(2, 12); b = rand(2, 12); return W('面積が ' + (a * b) + 'cm² で、たてが ' + a + 'cm の 長方形が あります。よこは 何cm ですか。', N(b), 'cm'); }
        if (t === 3) { a = rand(1, 9); return W(a + 'm² は 何cm² ですか。', N(a * 10000), 'cm²'); }
        a = rand(1, 9); return W(a + 'ha は 何a ですか。', N(a * 100), 'a');
      } },
      { id: '4k', label: '角の 大きさ', gen: function () {
        var t = rand(0, 3), a, pair;
        if (t === 0) { a = rand(10, 170); return W('一直線の 角（180°）を 2つに 分けました。1つが ' + a + '° のとき、もう1つは 何度ですか。', N(180 - a), '°'); }
        if (t === 1) { a = rand(10, 350); return W('1回転の 角（360°）のうち、' + a + '° を のぞいた 角は 何度ですか。', N(360 - a), '°'); }
        if (t === 2) { pair = shuffle([30, 45, 60, 90]).slice(0, 2); return W('三角じょうぎの ' + pair[0] + '° と ' + pair[1] + '° の 角を あわせると 何度ですか。', N(pair[0] + pair[1]), '°'); }
        a = rand(5, 170); return W('180° より ' + a + '° 大きい 角は 何度ですか。', N(180 + a), '°');
      } }
    ],
    5: [
      { id: '5w', label: '文章題（小数）', keys: ['.'], gen: function () {
        var t = rand(0, 2), x, y, k;
        if (t === 0) { x = randNot10(11, 49); y = randNot10(11, 39); return W('1m の 重さが ' + fmt(x * 100) + 'kg の ぼうが あります。この ぼう ' + fmt(y * 100) + 'm の 重さは 何kg ですか。', M(x * y * 10), 'kg'); }
        if (t === 1) { x = randNot10(2, 19); k = rand(2, 9); return W(fmt(x * k * 100) + 'L の ジュースを ' + k + '人で 同じ量ずつ 分けると、1人 何L ですか。', M(x * 100), 'L'); }
        x = randNot10(2, 15); k = rand(3, 12); return W(fmt(x * k * 100) + 'm の リボンから、' + fmt(x * 100) + 'm の リボンは 何本 とれますか。', N(k), '本');
      } },
      { id: '5area', label: '面積（三角形など）', gen: function () {
        var t = rand(0, 3), a, b, h;
        if (t === 0) { do { a = rand(3, 16); h = rand(3, 16); } while (a * h % 2); return W('底辺 ' + a + 'cm、高さ ' + h + 'cm の 三角形の 面積は？', N(a * h / 2), 'cm²'); }
        if (t === 1) { a = rand(3, 16); h = rand(3, 16); return W('底辺 ' + a + 'cm、高さ ' + h + 'cm の 平行四辺形の 面積は？', N(a * h), 'cm²'); }
        if (t === 2) { do { a = rand(2, 10); b = rand(a + 1, 15); h = rand(3, 12); } while ((a + b) * h % 2); return W('上底 ' + a + 'cm、下底 ' + b + 'cm、高さ ' + h + 'cm の 台形の 面積は？', N((a + b) * h / 2), 'cm²'); }
        do { a = rand(3, 16); b = rand(3, 16); } while (a * b % 2); return W('対角線が ' + a + 'cm と ' + b + 'cm の ひし形の 面積は？', N(a * b / 2), 'cm²');
      } },
      { id: '5v', label: '体積', gen: function () {
        var t = rand(0, 4), a, b, c;
        if (t === 0) { a = rand(2, 12); b = rand(2, 12); c = rand(2, 12); return W('たて ' + a + 'cm、よこ ' + b + 'cm、高さ ' + c + 'cm の 直方体の 体積は？', N(a * b * c), 'cm³'); }
        if (t === 1) { a = rand(2, 12); return W('1辺が ' + a + 'cm の 立方体の 体積は？', N(a * a * a), 'cm³'); }
        if (t === 2) { a = rand(1, 9); return W(a + 'm³ は 何cm³ ですか。', N(a * 1000000), 'cm³'); }
        if (t === 3) { a = rand(1, 9); return W(a + 'L は 何cm³ ですか。', N(a * 1000), 'cm³'); }
        a = rand(2, 10); b = rand(2, 10); c = rand(2, 10); return W('体積が ' + (a * b * c) + 'cm³ で、たて ' + a + 'cm、よこ ' + b + 'cm の 直方体の 高さは？', N(c), 'cm');
      } },
      { id: '5k', label: '図形の 角', gen: function () {
        var t = rand(0, 4), a, b, c, n;
        if (t === 0) { a = rand(20, 100); b = rand(20, 150 - a); return W('三角形の 2つの 角が ' + a + '° と ' + b + '° です。のこりの 角は 何度ですか。', N(180 - a - b), '°'); }
        if (t === 1) { a = rand(60, 120); b = rand(60, 120); c = rand(60, 120); return W('四角形の 3つの 角が ' + a + '°、' + b + '°、' + c + '° です。のこりの 角は 何度ですか。', N(360 - a - b - c), '°'); }
        if (t === 2) { a = rand(10, 80) * 2; return W('二等辺三角形の 頂点の 角が ' + a + '° です。ほかの 1つの 角は 何度ですか。', N((180 - a) / 2), '°'); }
        if (t === 3) { n = pick([3, 4, 5, 6, 8, 9, 10, 12]); return W('正' + n + '角形の 1つの 角は 何度ですか。', N(180 * (n - 2) / n), '°'); }
        n = rand(4, 10); return W(n + '角形の 角の 大きさの 和は 何度ですか。', N(180 * (n - 2)), '°');
      } },
      { id: '5m', label: '倍数と 約数', gen: function () {
        var t = rand(0, 3), a, b, c, g, x, y;
        if (t === 0) { do { a = rand(2, 12); b = rand(2, 12); } while (a === b); return W(a + ' と ' + b + ' の 最小公倍数は？', N(a * b / gcd(a, b))); }
        if (t === 1) { g = rand(2, 12); do { x = rand(1, 6); y = rand(1, 6); } while (x === y || gcd(x, y) !== 1); return W((g * x) + ' と ' + (g * y) + ' の 最大公約数は？', N(g)); }
        if (t === 2) { a = pick([6, 8, 10, 12, 16, 18, 20, 24, 28, 30, 36, 40, 48]); c = 0; for (var i = 1; i <= a; i++) if (a % i === 0) c++; return W(a + ' の 約数は、ぜんぶで いくつ ありますか。', N(c), 'こ'); }
        a = rand(30, 100); b = rand(3, 9); return W('1から ' + a + ' までの 整数で、' + b + ' の 倍数は いくつ ありますか。', N(Math.floor(a / b)), 'こ');
      } },
      { id: '5h', label: '平均', gen: function () {
        var t = rand(0, 1), n, avg, list, s, last, i;
        if (t === 0) {
          n = rand(4, 5);
          do { avg = rand(5, 80); list = []; s = 0; for (i = 0; i < n - 1; i++) { list.push(avg + rand(-5, 5)); s += list[i]; } last = avg * n - s; } while (last < 1);
          list.push(last); shuffle(list);
          return W(list.join('、') + ' の 平均は？', N(avg));
        }
        avg = rand(60, 85); var want = avg + rand(1, 4); return W('テスト 3回の 平均点は ' + avg + '点です。4回目で 平均点を ' + want + '点に するには、何点 とれば よいですか。', N(want * 4 - avg * 3), '点');
      } },
      { id: '5s', label: '速さ・単位量あたり', gen: function () {
        var t = rand(0, 6), a, b, k;
        if (t === 0) { a = rand(3, 9) * 10; b = rand(2, 5); return W('時速 ' + a + 'km で ' + b + '時間 進むと、何km 進みますか。', N(a * b), 'km'); }
        if (t === 1) { a = rand(3, 9) * 10; b = rand(2, 5); return W((a * b) + 'km を ' + b + '時間で 進みました。時速 何km ですか。', N(a), 'km'); }
        if (t === 2) { a = rand(3, 9) * 10; b = rand(2, 5); return W((a * b) + 'km を 時速 ' + a + 'km で 進むと、何時間 かかりますか。', N(b), '時間'); }
        if (t === 3) { a = rand(5, 9) * 10; b = rand(5, 30); return W('分速 ' + a + 'm で ' + b + '分 歩くと、何m 進みますか。', N(a * b), 'm'); }
        if (t === 4) { a = rand(2, 9); b = rand(1, 12) * 5; return W(a + 'まいで ' + (a * b) + '円の 画用紙が あります。1まい 何円ですか。', N(b), '円'); }
        if (t === 5) { a = rand(2, 20); return W('秒速 ' + a + 'm は、分速 何m ですか。', N(a * 60), 'm'); }
        k = rand(1, 15); return W('時速 ' + (k * 6) + 'km は、分速 何m ですか。', N(k * 100), 'm');
      } },
      { id: '5p', label: '割合', gen: function () {
        var t = rand(0, 4), a, b, p;
        if (t === 0) { p = pick([10, 20, 25, 30, 40, 50, 60, 75, 80]); a = rand(1, 10) * 20; return W(a + '人の ' + p + '% は 何人ですか。', N(a * p / 100), '人'); }
        if (t === 1) { do { b = pick([20, 25, 40, 50, 80, 200, 400, 500]); p = pick([5, 10, 20, 25, 40, 50, 60, 75, 80]); } while (b * p % 100); return W((b * p / 100) + ' は ' + b + ' の 何% ですか。', N(p), '%'); }
        if (t === 2) { a = rand(5, 50) * 100; p = pick([10, 20, 25, 30, 40, 50]); return W('定価 ' + a + '円の 品物を ' + p + '% 引きで 買うと、何円ですか。', N(a * (100 - p) / 100), '円'); }
        if (t === 3) { a = rand(2, 20) * 20; p = pick([5, 10, 20, 25, 50]); return W('ある数の ' + p + '% が ' + (a * p / 100) + ' です。ある数は いくつですか。', N(a)); }
        b = pick([4, 5, 8, 10, 20, 25, 40, 50]); a = rand(1, b - 1); return W(a + ' は ' + b + ' の 何倍ですか。（小数で）', M(a * 1000 / b), '倍', ['.']);
      } },
      { id: '5circ', label: '円周', keys: ['.'], gen: function () {
        var t = rand(0, 2), d;
        if (t === 0) { d = rand(1, 20); return W('直径 ' + d + 'cm の 円の 円周は 何cm ですか。（円周率は 3.14）', M(d * PI), 'cm'); }
        if (t === 1) { d = rand(1, 10); return W('半径 ' + d + 'cm の 円の 円周は 何cm ですか。（円周率は 3.14）', M(2 * d * PI), 'cm'); }
        d = rand(1, 20); return W('円周が ' + fmt(d * PI) + 'cm の 円の 直径は 何cm ですか。（円周率は 3.14）', N(d), 'cm');
      } }
    ],
    6: [
      { id: '6x', label: '文字を 使った 式', gen: function () {
        var t = rand(0, 4), a, b, c;
        if (t === 0) { a = rand(5, 50); b = a + rand(5, 50); return E('x + ' + a + ' = ' + b, N(b - a), 'x ='); }
        if (t === 1) { a = rand(5, 50); b = rand(5, 50); return E('x − ' + a + ' = ' + b, N(a + b), 'x ='); }
        if (t === 2) { a = rand(2, 12); b = rand(2, 12); return E('x × ' + a + ' = ' + (a * b), N(b), 'x ='); }
        if (t === 3) { a = rand(2, 9); b = rand(2, 12); return E('x ÷ ' + a + ' = ' + b, N(a * b), 'x ='); }
        a = rand(2, 9); b = rand(1, 20); c = rand(2, 12); return E(a + ' × x + ' + b + ' = ' + (a * c + b), N(c), 'x =');
      } },
      { id: '6e', label: '円の 面積', keys: ['.'], gen: function () {
        var t = rand(0, 2), r;
        if (t === 0) { r = rand(1, 10); return W('半径 ' + r + 'cm の 円の 面積は 何cm² ですか。（円周率は 3.14）', M(r * r * PI), 'cm²'); }
        if (t === 1) { r = rand(1, 10); return W('直径 ' + (2 * r) + 'cm の 円の 面積は 何cm² ですか。（円周率は 3.14）', M(r * r * PI), 'cm²'); }
        r = rand(1, 10); return W('半径 ' + r + 'cm の 円を 半分に した 図形（半円）の 面積は 何cm² ですか。（円周率は 3.14）', M(r * r * PI / 2), 'cm²');
      } },
      { id: '6v', label: '角柱・円柱の 体積', keys: ['.'], gen: function () {
        var t = rand(0, 2), a, b, h;
        if (t === 0) { a = rand(2, 20) * 5; h = rand(2, 12); return W('底面積が ' + a + 'cm²、高さが ' + h + 'cm の 角柱の 体積は？', N(a * h), 'cm³'); }
        if (t === 1) { do { a = rand(2, 12); b = rand(2, 12); } while (a * b % 2); h = rand(2, 12); return W('底面が、直角を はさむ 2辺が ' + a + 'cm と ' + b + 'cm の 直角三角形で、高さが ' + h + 'cm の 三角柱の 体積は？', N(a * b / 2 * h), 'cm³'); }
        a = rand(1, 5); h = rand(2, 10); return W('底面の 半径が ' + a + 'cm、高さが ' + h + 'cm の 円柱の 体積は？（円周率は 3.14）', M(a * a * PI * h), 'cm³');
      } },
      { id: '6r', label: '比', gen: function () {
        var t = rand(0, 4), a, b, k, g;
        do { a = rand(1, 9); b = rand(2, 9); } while (a === b || gcd(a, b) !== 1);
        k = rand(2, 9);
        if (t === 0) return E(a + ' : ' + b + ' = ' + (a * k) + ' : □', N(b * k));
        if (t === 1) return E(a + ' : ' + b + ' = □ : ' + (b * k), N(a * k));
        if (t === 2) { var it = W(a + ' : ' + b + ' の 比の値は？', F(a, b), '', ['f', 't']); it.reduce = true; return it; }
        if (t === 3) { if (a > b) { g = a; a = b; b = g; } return W((a + b) * k + 'こを ' + a + ' : ' + b + ' に 分けます。少ない 方は 何こですか。', N(a * k), 'こ'); }
        return W((a * k) + ' : ' + (b * k) + ' を かんたんな 比に すると、' + a + ' : □ です。□は？', N(b));
      } },
      { id: '6p', label: '比例と 反比例', gen: function () {
        var t = rand(0, 2), a, c, k, K;
        if (t === 0) { k = rand(2, 9); a = rand(2, 9); do { c = rand(2, 12); } while (c === a); return W('y は x に 比例します。x が ' + a + ' のとき y は ' + (a * k) + ' です。x が ' + c + ' のとき、y は いくつですか。', N(c * k)); }
        if (t === 1) { K = pick([12, 18, 24, 30, 36, 48, 60, 72]); var ds = []; for (var i = 2; i < K; i++) if (K % i === 0 && i <= 12) ds.push(i); a = pick(ds); do { c = pick(ds); } while (c === a); return W('y は x に 反比例します。x が ' + a + ' のとき y は ' + (K / a) + ' です。x が ' + c + ' のとき、y は いくつですか。', N(K / c)); }
        k = rand(2, 9); c = rand(2, 12); return W('y = ' + k + ' × x の 式で、y が ' + (k * c) + ' のとき、x は いくつですか。', N(c));
      } },
      { id: '6case', label: '場合の数', gen: function () {
        var t = rand(0, 4), n;
        if (t === 0) { n = rand(3, 5); return W(n + '人が 1列に ならびます。ならび方は 全部で 何通りですか。', N(n === 3 ? 6 : n === 4 ? 24 : 120), '通り'); }
        if (t === 1) { n = rand(3, 8); return W(n + 'チームが、どの チームとも 1回ずつ 試合を します。試合は 全部で 何試合ですか。', N(n * (n - 1) / 2), '試合'); }
        if (t === 2) { n = rand(3, 8); return W(n + '人の 中から、委員長と 副委員長を 1人ずつ 選びます。選び方は 何通りですか。', N(n * (n - 1)), '通り'); }
        if (t === 3) { n = rand(2, 4); return W('コインを ' + n + '回 投げます。表と 裏の 出方は 全部で 何通りですか。', N(Math.pow(2, n)), '通り'); }
        n = rand(3, 6); return W('1から ' + n + ' までの 数字カードが 1まいずつ あります。2まいを ならべて 2けたの 整数を つくると、何通り できますか。', N(n * (n - 1)), '通り');
      } },
      { id: '6d', label: 'データ（代表値）', gen: function () {
        var t = rand(0, 2), list = [], i, v, s;
        if (t === 0) { var n = pick([5, 7]); for (i = 0; i < n; i++) list.push(rand(1, 30)); s = list.slice().sort(function (x, y) { return x - y; }); return W(list.join('、') + ' の 中央値は？', N(s[(n - 1) / 2])); }
        if (t === 1) { do { list = []; for (i = 0; i < 6; i++) list.push(rand(1, 30)); s = list.slice().sort(function (x, y) { return x - y; }); } while ((s[2] + s[3]) % 2); return W(list.join('、') + ' の 中央値は？', N((s[2] + s[3]) / 2)); }
        v = rand(1, 20); list = [v, v, v]; var others = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].filter(function (x) { return x !== v; })).slice(0, 4);
        list = shuffle(list.concat(others)); return W(list.join('、') + ' の 最頻値は？', N(v));
      } }
    ]
  };
  // =====================================================================
  //  絵を 見て こたえる 問題（時計・ものさし・ます・はかり・分度器・図形）
  //  pic に 絵（SVG）を 入れると、問題文の 上に 絵が 出ます。
  // =====================================================================
  function WP(pic, text, ans, unit, prefix, keys) {
    return { pic: pic, text: text, ans: ans, word: true, unit: unit || '', prefix: prefix || '', keys: keys };
  }
  function sv(w, h, inner) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>'; }
  function f1(x) { return Math.round(x * 10) / 10; }
  function tx(x, y, t, size, color, anchor) {
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + size + '" fill="' + (color || '#333') + '" text-anchor="' + (anchor || 'middle') + '" font-weight="bold" font-family="sans-serif">' + t + '</text>';
  }
  function ln(x1, y1, x2, y2, c, w) { return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + (c || '#333') + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"/>'; }

  // ----- 時計 -----
  function clockSvg(h, m, small) {
    var s = '<circle cx="100" cy="100" r="92" fill="#fff" stroke="#ff9800" stroke-width="7"/>', i, a;
    for (i = 0; i < 60; i++) {
      a = i * 6 * Math.PI / 180;
      var r1 = i % 5 ? 80 : 74;
      s += ln(100 + Math.sin(a) * r1, 100 - Math.cos(a) * r1, 100 + Math.sin(a) * 86, 100 - Math.cos(a) * 86, '#555', i % 5 ? 1.5 : 3);
    }
    for (i = 1; i <= 12; i++) { a = i * 30 * Math.PI / 180; s += tx(100 + Math.sin(a) * 60, 100 - Math.cos(a) * 60 + 7, i, 20, '#333'); }
    var ha = ((h % 12) + m / 60) * 30 * Math.PI / 180, ma = m * 6 * Math.PI / 180;
    s += ln(100, 100, 100 + Math.sin(ha) * 44, 100 - Math.cos(ha) * 44, '#e53935', 9);
    s += ln(100, 100, 100 + Math.sin(ma) * 72, 100 - Math.cos(ma) * 72, '#1e88e5', 5);
    s += '<circle cx="100" cy="100" r="6" fill="#333"/>';
    return small ? s : sv(200, 200, s);
  }
  function twoClocks(h1, m1, h2, m2) {
    return sv(470, 210, '<g transform="translate(0,5)">' + clockSvg(h1, m1, true) + '</g>' +
      '<path d="M210,105 L250,105 M240,95 L252,105 L240,115" stroke="#8a6a3a" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<g transform="translate(265,5)">' + clockSvg(h2, m2, true) + '</g>');
  }
  var KANJI_H = function (g) { return g === 1 ? 'じ' : '時'; };

  // ----- ものさし（mm まで）-----
  function rulerSvg(mm, startMm) {
    startMm = startMm || 0;
    var cm = Math.ceil((startMm + mm) / 10) + 1, px = 4, w = cm * 10 * px + 40, s = '', i;
    s += '<rect x="10" y="58" width="' + (w - 20) + '" height="56" rx="6" fill="#fff6d8" stroke="#c9a23a" stroke-width="3"/>';
    for (i = 0; i <= cm * 10; i++) {
      var x = 20 + i * px, len = i % 10 === 0 ? 24 : i % 5 === 0 ? 16 : 9;
      s += ln(x, 58, x, 58 + len, '#5a4630', i % 10 === 0 ? 2 : 1);
      if (i % 10 === 0) s += tx(x, 106, i / 10, 15, '#5a4630');
    }
    s += '<rect x="' + (20 + startMm * px) + '" y="24" width="' + (mm * px) + '" height="26" rx="3" fill="#ff8a80" stroke="#e53935" stroke-width="2"/>';
    s += ln(20 + startMm * px, 18, 20 + startMm * px, 58, '#e53935', 1.5) + ln(20 + (startMm + mm) * px, 18, 20 + (startMm + mm) * px, 58, '#e53935', 1.5);
    return sv(w, 120, s);
  }

  // ----- ます（L と dL）-----
  function masuSvg(L, dL) {
    var s = '', x = 10, i;
    for (i = 0; i < L; i++) {
      s += '<rect x="' + x + '" y="20" width="70" height="110" rx="4" fill="#b3e5fc" stroke="#0277bd" stroke-width="4"/>' +
        '<rect x="' + x + '" y="20" width="70" height="110" rx="4" fill="none" stroke="#0277bd" stroke-width="4"/>' + tx(x + 35, 150, '1L', 18, '#0277bd');
      x += 84;
    }
    for (i = 0; i < dL; i++) {
      s += '<rect x="' + x + '" y="80" width="34" height="50" rx="3" fill="#b3e5fc" stroke="#00897b" stroke-width="3"/>' + tx(x + 17, 150, '1dL', 13, '#00897b');
      x += 42;
    }
    return sv(Math.max(x + 6, 120), 160, s);
  }
  // 目もりの ついた 1L ます（dL の 目もり）
  function scaleMasuSvg(dl) {
    var s = '<rect x="40" y="10" width="90" height="200" rx="5" fill="#fff" stroke="#0277bd" stroke-width="4"/>', i;
    s += '<rect x="42" y="' + (210 - dl * 20) + '" width="86" height="' + (dl * 20 - 2) + '" fill="#81d4fa"/>';
    for (i = 1; i < 10; i++) s += ln(110, 210 - i * 20, 130, 210 - i * 20, '#0277bd', 2) + tx(150, 216 - i * 20, i, 13, '#0277bd');
    s += tx(85, 236, '1L ます', 16, '#0277bd');
    return sv(180, 245, s);
  }

  // ----- はかり -----
  function dialSvg(g, max) {
    var s = '<circle cx="110" cy="110" r="100" fill="#fff" stroke="#546e7a" stroke-width="8"/>', i, a, step = max === 1000 ? 10 : 20;
    for (i = 0; i < max; i += step) {
      a = i / max * 2 * Math.PI;
      var big = i % 100 === 0, mid = i % 50 === 0;
      s += ln(110 + Math.sin(a) * (big ? 74 : mid ? 80 : 84), 110 - Math.cos(a) * (big ? 74 : mid ? 80 : 84), 110 + Math.sin(a) * 90, 110 - Math.cos(a) * 90, '#37474f', big ? 3 : 1.5);
      if (i % (max === 1000 ? 100 : 200) === 0) s += tx(110 + Math.sin(a) * 58, 110 - Math.cos(a) * 58 + 6, i === 0 ? '0' : (i >= 1000 ? (i / 1000) + 'kg' : i), 15, '#37474f');
    }
    s += tx(110, 150, max === 1000 ? '1kg' : '2kg', 14, '#90a4ae');
    a = g / max * 2 * Math.PI;
    s += ln(110, 110, 110 + Math.sin(a) * 86, 110 - Math.cos(a) * 86, '#e53935', 4) + '<circle cx="110" cy="110" r="7" fill="#e53935"/>';
    return sv(220, 220, s);
  }

  // ----- 分度器 -----
  function protSvg(deg) {
    var cx = 160, cy = 170, s = '<path d="M20,170 A140,140 0 0 1 300,170 Z" fill="#e3f2fd" stroke="#1e88e5" stroke-width="3"/>', i, a;
    for (i = 0; i <= 180; i += 5) {
      a = i * Math.PI / 180;
      var r1 = i % 10 ? 128 : 120;
      s += ln(cx + Math.cos(a) * r1, cy - Math.sin(a) * r1, cx + Math.cos(a) * 140, cy - Math.sin(a) * 140, '#1565c0', i % 10 ? 1 : 2);
      if (i % 30 === 0) s += tx(cx + Math.cos(a) * 104, cy - Math.sin(a) * 104 + 5, i, 13, '#1565c0');
    }
    a = deg * Math.PI / 180;
    s += ln(cx, cy, cx + 150, cy, '#e53935', 4) + ln(cx, cy, cx + Math.cos(a) * 150, cy - Math.sin(a) * 150, '#e53935', 4);
    s += '<path d="M' + (cx + 30) + ',' + cy + ' A30,30 0 0 0 ' + f1(cx + Math.cos(a) * 30) + ',' + f1(cy - Math.sin(a) * 30) + '" stroke="#ff9800" stroke-width="4" fill="none"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#333"/>';
    return sv(320, 180, s);
  }

  // ----- いろいろな 形 -----
  var SHAPE_KINDS = [
    { id: 'tri', name: 'さんかく', draw: function (x, y, c) { return '<path d="M' + x + ',' + (y - 22) + ' L' + (x + 24) + ',' + (y + 18) + ' L' + (x - 24) + ',' + (y + 18) + ' Z" fill="' + c + '" stroke="#555" stroke-width="2"/>'; } },
    { id: 'sq', name: 'しかく', draw: function (x, y, c) { return '<rect x="' + (x - 20) + '" y="' + (y - 20) + '" width="40" height="40" fill="' + c + '" stroke="#555" stroke-width="2"/>'; } },
    { id: 'ci', name: 'まる', draw: function (x, y, c) { return '<circle cx="' + x + '" cy="' + y + '" r="21" fill="' + c + '" stroke="#555" stroke-width="2"/>'; } }
  ];
  function shapesPic(counts) {
    var items = [], i, k, s = '', cols = ['#ffcc80', '#a5d6a7', '#90caf9', '#f48fb1', '#fff59d', '#ce93d8'];
    for (k = 0; k < 3; k++) for (i = 0; i < counts[k]; i++) items.push(k);
    shuffle(items);
    var per = 6;
    for (i = 0; i < items.length; i++) {
      var x = 40 + (i % per) * 62 + (Math.floor(i / per) % 2) * 20, y = 36 + Math.floor(i / per) * 60;
      s += SHAPE_KINDS[items[i]].draw(x, y, cols[rand(0, cols.length - 1)]);
    }
    return sv(400, 40 + Math.ceil(items.length / per) * 60, s);
  }

  // ----- ますめと テープ -----
  function gridTapes(a, b) {
    var s = '', i, n = Math.max(a, b) + 1;
    for (i = 0; i < n; i++) { s += '<rect x="' + (10 + i * 30) + '" y="10" width="30" height="30" fill="none" stroke="#bbb"/><rect x="' + (10 + i * 30) + '" y="60" width="30" height="30" fill="none" stroke="#bbb"/>'; }
    s += '<rect x="10" y="14" width="' + (a * 30) + '" height="22" rx="4" fill="#ef5350"/>' + tx(10 + a * 30 + 14, 32, 'あ', 18, '#ef5350', 'start');
    s += '<rect x="10" y="64" width="' + (b * 30) + '" height="22" rx="4" fill="#42a5f5"/>' + tx(10 + b * 30 + 14, 82, 'い', 18, '#42a5f5', 'start');
    return sv(30 + n * 30 + 40, 100, s);
  }

  // ----- 長方形・正方形（長さ つき）-----
  function rectPic(w, h, label) {
    var sc = 150 / Math.max(w, h), W2 = w * sc, H2 = h * sc, x = 60, y = 20;
    return sv(W2 + 120, H2 + 70, '<rect x="' + x + '" y="' + y + '" width="' + W2 + '" height="' + H2 + '" fill="#fff3e0" stroke="#ef6c00" stroke-width="4"/>' +
      tx(x + W2 / 2, y + H2 + 30, w + label, 18, '#5a4630') + tx(x - 10, y + H2 / 2 + 6, h + label, 18, '#5a4630', 'end'));
  }
  function boxPic() {
    return sv(220, 170, '<path d="M30,60 L130,60 L130,150 L30,150 Z" fill="#ffe0b2" stroke="#e65100" stroke-width="3"/>' +
      '<path d="M30,60 L80,20 L180,20 L130,60 Z" fill="#ffcc80" stroke="#e65100" stroke-width="3"/>' +
      '<path d="M130,60 L180,20 L180,110 L130,150 Z" fill="#ffb74d" stroke="#e65100" stroke-width="3"/>');
  }
  function circlePic(r, which) {
    return sv(220, 200, '<circle cx="110" cy="100" r="80" fill="#e8f5e9" stroke="#43a047" stroke-width="4"/><circle cx="110" cy="100" r="4" fill="#333"/>' +
      (which === 'r' ? ln(110, 100, 190, 100, '#e53935', 4) + tx(150, 92, r + 'cm', 18, '#e53935') : ln(30, 100, 190, 100, '#e53935', 4) + tx(110, 92, (2 * r) + 'cm', 18, '#e53935')));
  }
  function ballsBox(n, d) {
    var s = '', i;
    s += '<rect x="10" y="20" width="' + (n * 60) + '" height="60" fill="none" stroke="#6d4c41" stroke-width="4"/>';
    for (i = 0; i < n; i++) s += '<circle cx="' + (40 + i * 60) + '" cy="50" r="28" fill="#ffcdd2" stroke="#e53935" stroke-width="3"/>';
    s += ln(10, 96, 10 + n * 60, 96, '#5a4630', 2) + tx(10 + n * 30, 116, (n * d) + 'cm', 16, '#5a4630');
    return sv(n * 60 + 20, 124, s);
  }
  function triPic(a, b) {
    return sv(300, 190, '<path d="M30,160 L270,160 L110,30 Z" fill="#fff8e1" stroke="#f57f17" stroke-width="4" stroke-linejoin="round"/>' +
      tx(62, 150, a + '°', 18, '#e65100') + tx(232, 150, b + '°', 18, '#e65100') + tx(110, 70, '？', 22, '#1565c0'));
  }
  function quadPic(a, b, c) {
    return sv(300, 200, '<path d="M30,170 L270,170 L230,40 L80,30 Z" fill="#f3e5f5" stroke="#8e24aa" stroke-width="4" stroke-linejoin="round"/>' +
      tx(56, 160, a + '°', 17, '#6a1b9a') + tx(240, 160, b + '°', 17, '#6a1b9a') + tx(218, 66, c + '°', 17, '#6a1b9a') + tx(92, 60, '？', 22, '#1565c0'));
  }
  function triScale(a, b, c, k) {
    var s1 = '<path d="M10,110 L' + (10 + a * 8) + ',110 L' + (10 + a * 3) + ',' + (110 - b * 6) + ' Z" fill="#e3f2fd" stroke="#1e88e5" stroke-width="3"/>';
    return sv(320, 130, s1 + tx(10 + a * 4, 126, a + 'cm', 13, '#1e88e5') + tx(200, 70, '→ ' + k + 'ばいに すると？', 16, '#5a4630'));
  }

  var PIC_UNITS = {
    1: [
      { id: '1clk', label: 'とけい（なんじ）', gen: function () {
        var h = rand(1, 12), t = rand(0, 2);
        if (t === 0) return WP(clockSvg(h, 0), 'とけいは なんじ ですか。', N(h), 'じ');
        if (t === 1) return WP(clockSvg(h, 30), 'とけいは なんじはん ですか。', N(h), 'じはん');
        var m = rand(1, 11) * 5;
        return WP(clockSvg(h, m), 'とけいは ' + h + 'じ なんぷん ですか。', N(m), 'ふん', h + 'じ');
      } },
      { id: '1len', label: 'ながさくらべ', gen: function () {
        var a = rand(2, 9), b; do { b = rand(2, 9); } while (b === a);
        var t = rand(0, 1);
        if (t === 0) return WP(gridTapes(a, b), 'あの テープは ますの いくつぶん ですか。', N(a), 'つぶん');
        return WP(gridTapes(a, b), 'あと いの テープの ながさの ちがいは、ますの いくつぶん ですか。', N(Math.abs(a - b)), 'つぶん');
      } },
      { id: '1shp', label: 'かたち', gen: function () {
        var c = [rand(1, 6), rand(1, 6), rand(1, 6)], k = rand(0, 2);
        return WP(shapesPic(c), SHAPE_KINDS[k].name + 'の かたちは いくつ ありますか。', N(c[k]), 'こ');
      } }
    ],
    2: [
      { id: '2clk', label: 'とけいと 時こく', gen: function () {
        var h = rand(1, 11), m = rand(0, 59), t = rand(0, 2);
        if (t === 0) return WP(clockSvg(h, m), '時計は ' + h + '時 何分 ですか。', N(m), '分', h + '時');
        var n = rand(1, 5) * 5; m = rand(0, Math.floor((59 - n) / 5)) * 5;
        if (t === 1) return WP(clockSvg(h, m), 'この 時こくの ' + n + '分あとは、' + h + '時 何分 ですか。', N(m + n), '分', h + '時');
        m = rand(Math.ceil(n / 5), 11) * 5;
        return WP(clockSvg(h, m), 'この 時こくの ' + n + '分まえは、' + h + '時 何分 ですか。', N(m - n), '分', h + '時');
      } },
      { id: '2rul', label: 'ものさし（長さ）', gen: function () {
        var t = rand(0, 2), mm;
        if (t === 0) { mm = rand(2, 12) * 10; return WP(rulerSvg(mm), 'テープの 長さは 何cm ですか。', N(mm / 10), 'cm'); }
        mm = rand(11, 129); if (mm % 10 === 0) mm++;
        if (t === 1) return WP(rulerSvg(mm), 'テープの 長さは 何mm ですか。', N(mm), 'mm');
        return WP(rulerSvg(mm), 'テープの 長さは ' + Math.floor(mm / 10) + 'cm 何mm ですか。', N(mm % 10), 'mm', Math.floor(mm / 10) + 'cm');
      } },
      { id: '2kasa', label: '水の かさ', gen: function () {
        var L = rand(1, 3), d = rand(1, 7), t = rand(0, 2);
        if (t === 0) return WP(masuSvg(L, d), '水の かさは 何dL ですか。', N(L * 10 + d), 'dL');
        if (t === 1) return WP(masuSvg(L, d), '水の かさは ' + L + 'L 何dL ですか。', N(d), 'dL', L + 'L');
        d = rand(1, 9);
        return WP(scaleMasuSvg(d), '1L ますに 入った 水の かさは 何dL ですか。', N(d), 'dL');
      } },
      { id: '2shp', label: '三角形と 四角形', gen: function () {
        var t = rand(0, 4), w, h;
        if (t === 0) { w = rand(3, 12); h = rand(2, 9); if (w === h) w++; return WP(rectPic(w, h, 'cm'), '長方形の まわりの 長さは 何cm ですか。', N(2 * (w + h)), 'cm'); }
        if (t === 1) { w = rand(2, 9); return WP(rectPic(w, w, 'cm'), '正方形の まわりの 長さは 何cm ですか。', N(4 * w), 'cm'); }
        if (t === 2) { var q = pick([['面', 6], ['へん', 12], ['ちょう点', 8]]); return WP(boxPic(), 'はこの 形の ' + q[0] + 'は いくつ ありますか。', N(q[1]), 'つ'); }
        if (t === 3) { var r = pick([['三角形', 'へん', 3], ['三角形', 'ちょう点', 3], ['四角形', 'へん', 4], ['四角形', 'ちょう点', 4]]); return W(r[0] + 'の ' + r[1] + 'は いくつ ありますか。', N(r[2]), 'つ'); }
        w = rand(2, 9); return W('正方形の まわりの 長さは ' + (4 * w) + 'cm です。1つの へんの 長さは 何cm ですか。', N(w), 'cm');
      } }
    ],
    3: [
      { id: '3clk', label: '時こくと 時間（時計）', gen: function () {
        var h = rand(1, 10), m1 = rand(0, 11) * 5, d = rand(2, 11) * 5 + pick([0, 60]), m2 = m1 + d, h2 = h + Math.floor(m2 / 60);
        m2 %= 60;
        var t = rand(0, 1);
        if (t === 0) return WP(twoClocks(h, m1, h2, m2), 'ひだりの 時こくから みぎの 時こくまで、何分 ですか。', N(d), '分');
        m1 = rand(1, 11) * 5; var n = rand(2, 8) * 5 + 30;
        return WP(clockSvg(h, m1), 'この 時こくの ' + n + '分あとは、' + (h + Math.floor((m1 + n) / 60)) + '時 何分 ですか。', N((m1 + n) % 60), '分', (h + Math.floor((m1 + n) / 60)) + '時');
      } },
      { id: '3scl', label: 'はかり・かさ', gen: function () {
        var t = rand(0, 3);
        if (t === 0) { var g = rand(1, 99) * 10; return WP(dialSvg(g, 1000), 'はかりの はりは 何g を さして いますか。', N(g), 'g'); }
        if (t === 1) { var g2 = rand(11, 99) * 20; return WP(dialSvg(g2, 2000), 'はかりの はりは 何g を さして いますか。', N(g2), 'g'); }
        if (t === 2) { var a = rand(1, 9); return W(a + 'L は 何mL ですか。', N(a * 1000), 'mL'); }
        var b = rand(1, 9), c = rand(1, 9); return W(b + 'L ' + c + 'dL は 何dL ですか。', N(b * 10 + c), 'dL');
      } },
      { id: '3cir', label: '円と 球', gen: function () {
        var t = rand(0, 3), r = rand(2, 12);
        if (t === 0) return WP(circlePic(r, 'r'), '半径が ' + r + 'cm の 円の 直径は 何cm ですか。', N(2 * r), 'cm');
        if (t === 1) return WP(circlePic(r, 'd'), '直径が ' + (2 * r) + 'cm の 円の 半径は 何cm ですか。', N(r), 'cm');
        var n = rand(2, 4), d = rand(2, 8) * 2;
        if (t === 2) return WP(ballsBox(n, d), '同じ 大きさの ボールが ' + n + 'こ ぴったり 入って います。ボール 1この 直径は 何cm ですか。', N(d), 'cm');
        return WP(ballsBox(n, d), '同じ 大きさの ボールが ' + n + 'こ ぴったり 入って います。ボール 1この 半径は 何cm ですか。', N(d / 2), 'cm');
      } }
    ],
    4: [
      { id: '4shp', label: '分度器・図形', gen: function () {
        var t = rand(0, 3);
        if (t === 0) { var a = rand(2, 34) * 5; return WP(protSvg(a), '分度器で はかった 角の 大きさは 何度 ですか。', N(a), '°'); }
        if (t === 1) { var w = rand(3, 12), h = rand(3, 12); return W('となりあう 辺の 長さが ' + w + 'cm と ' + h + 'cm の 平行四辺形の まわりの 長さは 何cm ですか。', N(2 * (w + h)), 'cm'); }
        if (t === 2) { var s = rand(3, 15); return W('1辺が ' + s + 'cm の ひし形の まわりの 長さは 何cm ですか。', N(4 * s), 'cm'); }
        var q = pick([['面', 6], ['辺', 12], ['頂点', 8]]); return WP(boxPic(), '直方体の ' + q[0] + 'の 数は いくつ ですか。', N(q[1]), 'つ');
      } }
    ],
    5: [
      { id: '5ang', label: '図形の 角（図）', gen: function () {
        var t = rand(0, 1);
        if (t === 0) { var a = rand(6, 16) * 5, b = rand(6, 16) * 5; if (a + b > 160) b = 160 - a; return WP(triPic(a, b), '三角形の ？の 角は 何度 ですか。', N(180 - a - b), '°'); }
        var x = rand(14, 20) * 5, y = rand(14, 20) * 5, z = rand(14, 22) * 5; return WP(quadPic(x, y, z), '四角形の ？の 角は 何度 ですか。', N(360 - x - y - z), '°');
      } }
    ],
    6: [
      { id: '6scl', label: '拡大図・縮図', gen: function () {
        var t = rand(0, 3);
        if (t === 0) { var a = rand(2, 8), k = rand(2, 4); return WP(triScale(a, rand(3, 5), 0, k), '三角形の 底辺は ' + a + 'cm です。' + k + '倍の 拡大図では、底辺は 何cm に なりますか。', N(a * k), 'cm'); }
        if (t === 1) { var c = rand(2, 9), sc = pick([1000, 2000, 5000, 10000]); return W(sc + '分の1 の 縮図で ' + c + 'cm の 長さは、実際には 何m ですか。', N(c * sc / 100), 'm'); }
        if (t === 2) { var m = rand(2, 9) * 10, s2 = pick([2, 4, 5]); return W('長さ ' + m + 'cm の 辺を、' + s2 + '分の1 の 縮図に かくと 何cm に なりますか。', M(m * 1000 / s2), 'cm', ['.']); }
        var km = rand(1, 9), sc2 = pick([25000, 50000]); return W('縮尺 ' + sc2 + '分の1 の 地図で、実際の きょり ' + km + 'km は 地図の上で 何cm ですか。', M(km * 100000 * 1000 / sc2), 'cm', ['.']);
      } },
      { id: '6u', label: '単位の まとめ', gen: function () {
        var list = [
          function () { var a = rand(11, 99); return W((a / 10) + 'L は 何dL ですか。', N(a), 'dL'); },
          function () { var a = rand(1, 99) * 10; return W(a + 'g は 何kg ですか。', M(a), 'kg', ['.']); },
          function () { var a = rand(1, 9) * 100 + rand(1, 9) * 10; return W(a + 'm は 何km ですか。', M(a), 'km', ['.']); },
          function () { var a = rand(1, 99); return W((a / 10) + 'cm は 何mm ですか。', N(a), 'mm'); },
          function () { var a = rand(1, 9) * 100; return W(a + 'mL は 何L ですか。', M(a), 'L', ['.']); },
          function () { var a = rand(2, 9); return W(a + 't は 何kg ですか。', N(a * 1000), 'kg'); },
          function () { var a = rand(2, 9); return W(a + 'm² は 何cm² ですか。', N(a * 10000), 'cm²'); },
          function () { var a = rand(2, 9); return W(a + 'L は 何cm³ ですか。', N(a * 1000), 'cm³'); }
        ];
        return pick(list)();
      } }
    ]
  };
  for (var gp = 1; gp <= 6; gp++) for (var ip = 0; ip < PIC_UNITS[gp].length; ip++) APPLY[gp].push(PIC_UNITS[gp][ip]);

  for (var ga = 1; ga <= 6; ga++) for (var ia = 0; ia < APPLY[ga].length; ia++) { APPLY[ga][ia].cat = 'apply'; UNITS[ga].push(APPLY[ga][ia]); }

  // =====================================================================
  //  問題のパターンを ふやす（あとから足した パターン）
  //  単元の id ごとに、問題をつくる関数を足しています。
  // =====================================================================
  var EXTRA = {
    '1a': [function () { var a = rand(1, 9); return rand(0, 1) ? Q(a + PLUS + '0', N(a)) : Q('0' + PLUS + a, N(a)); }],
    '1b': [function () { var a = rand(1, 9); return Q('10' + MINUS + a, N(10 - a)); },
           function () { var a = rand(1, 10); return Q(a + MINUS + '0', N(a)); }],
    '1w': [function () { var a = rand(2, 8), b = rand(2, 8); return W('まえから ' + a + 'ばんめに たって います。うしろから かぞえると ' + b + 'ばんめ です。ぜんぶで なんにん ならんで いますか。', N(a + b - 1), 'にん'); },
           function () { var a = rand(5, 15), b = rand(1, a - 1); return W('バスに ' + a + 'にん のって います。' + b + 'にん おりると、なんにんに なりますか。', N(a - b), 'にん'); }],
    '1n': [function () { var a = rand(20, 99), b; do { b = rand(20, 99); } while (a === b); return W(a + ' と ' + b + ' では、どちらが おおきい？ おおきい ほうの かずを こたえよう。', N(Math.max(a, b))); },
           function () { var a = rand(2, 10); return W('10が ' + a + 'こで いくつ？', N(a * 10)); }],
    '2a': [function () { var a = rand(11, 39), b = rand(11, 39), c = rand(2, 9); return Q(a + PLUS + b + PLUS + c, N(a + b + c)); }],
    '2b': [function () { var a = rand(11, 99); return Q('100' + MINUS + a, N(100 - a)); }],
    '2c': [function () { var a = rand(1, 8), b = rand(1, 9 - a); return Q((a * 100) + PLUS + (b * 100), N((a + b) * 100)); },
           function () { var a = rand(3, 9), b = rand(1, a - 1); return Q((a * 100) + MINUS + (b * 100), N((a - b) * 100)); },
           function () { var a = rand(3, 9), b = rand(11 - a, 9); return Q((a * 10) + PLUS + (b * 10), N((a + b) * 10)); }],
    '2d': [function () { var a = rand(2, 9), b = rand(2, 9); return E(a + ' × □ = ' + (a * b), N(b)); }],
    '2w': [function () { var a = rand(3, 9), b = rand(2, 5); return W(a + '人に あめを ' + b + 'こずつ くばります。あめは ぜんぶで 何こ いりますか。', N(a * b), 'こ'); },
           function () { var a = rand(8, 15) * 10, b = rand(3, 9) * 10; return W(a + '円の ノートと ' + b + '円の えんぴつを かいます。あわせて 何円ですか。', N(a + b), '円'); },
           function () { var a = rand(20, 40), b = rand(5, 15), c = rand(5, 20); return W('シールが ' + a + 'まい ありました。' + b + 'まい つかって、' + c + 'まい もらいました。シールは 何まいに なりましたか。', N(a - b + c), 'まい'); }],
    '2u': [function () { var a = rand(2, 30); return W(a + 'cm は 何mm ですか。', N(a * 10), 'mm'); },
           function () { var a = rand(2, 9); return W(a + 'm は 何cm ですか。', N(a * 100), 'cm'); },
           function () { var a = rand(2, 9); return W(a + 'L は 何dL ですか。', N(a * 10), 'dL'); },
           function () { var a = rand(2, 9); return W((a * 100) + 'mL は 何dL ですか。', N(a), 'dL'); }],
    '2t': [function () { var a = rand(2, 5); return W(a + '時間は 何分ですか。', N(a * 60), '分'); },
           function () { var a = rand(7, 11), b = rand(1, 6); return W('午前' + a + '時から 午後' + b + '時までは 何時間ですか。', N(12 - a + b), '時間'); }],
    '2n': [function () { var a = rand(100, 899); return W(a + ' より 100 大きい 数は？', N(a + 100)); },
           function () { var a = rand(1, 9) * 100 - 1; return W(a + ' の つぎの 数は？', N(a + 1)); }],
    '3b': [function () { var a = rand(2, 9), b = rand(2, 9); return Q((a * 10) + TIMES + b, N(a * b * 10)); },
           function () { var a = rand(2, 9), b = rand(2, 9); return Q((a * 100) + TIMES + b, N(a * b * 100)); }],
    '3d': [function () { var d = rand(2, 9), q = rand(1, 3); return Q((d * q * 10) + DIV + d, N(q * 10)); },
           function () { var a = rand(2, 9); return rand(0, 1) ? Q('0' + DIV + a, N(0)) : Q(a + DIV + '1', N(a)); }],
    '3f': [function () { var a = rand(2, 9), b = rand(1, 9); return Q(a + MINUS + fmt(b * 100), M(a * 1000 - b * 100)); }],
    '3w': [function () { var b = rand(2, 9), k = rand(3, 9); return W((b * k) + 'cm の テープを ' + b + 'cm ずつ 切ると、何本 できますか。', N(k), '本'); },
           function () { var a = rand(12, 25), b = rand(3, 8); return W('1ふくろ ' + a + 'こ入りの あめが ' + b + 'ふくろ あります。あめは 何こですか。', N(a * b), 'こ'); },
           function () { var b = rand(3, 8), q = rand(3, 9), r = rand(1, b - 1); return W('おり紙が ' + (b * q + r) + 'まい あります。1人に ' + b + 'まいずつ 配ると、何人に 配れて 何まい あまりますか。', R(q, r), '', ['r']); }],
    '3u': [function () { var a = rand(2, 9); return W(a + 'km は 何m ですか。', N(a * 1000), 'm'); },
           function () { var a = rand(2, 9); return W(a + 'kg は 何g ですか。', N(a * 1000), 'g'); }],
    '3t': [function () { var a = rand(2, 5); return W(a + '分は 何秒ですか。', N(a * 60), '秒'); }],
    '3n': [function () { var a = rand(10, 60), b = rand(10, 39); return W(a + '万 + ' + b + '万 は 何万ですか。', N(a + b), '万'); },
           function () { var a = rand(2, 9); return W((a * 1000) + '万は、1000万を 何こ 集めた 数ですか。', N(a), 'こ'); }],
    '3box': [function () { var a = rand(10, 50), c = a + rand(10, 50); return E(c + ' − □ = ' + a, N(c - a)); },
             function () { var d = rand(2, 9), q = rand(2, 9); return E((d * q) + ' ÷ □ = ' + q, N(d)); }],
    '4w': [function () { var b = rand(3, 9), q = rand(5, 15), r = rand(1, b - 1); return W('あめが ' + (b * q + r) + 'こ あります。' + b + '人で 同じ数ずつ 分けると、1人 何こに なって 何こ あまりますか。', R(q, r), '', ['r']); },
           function () { var a = randNot10(11, 39), b = randNot10(11, 39); return W(fmt(a * 100) + 'm の ひもと ' + fmt(b * 100) + 'm の ひもを つなぐと、何m に なりますか。（つなぎ目の 長さは 考えません）', M((a + b) * 100), 'm', ['.']); }],
    '4r': [function () { var a = rand(2, 9); return W('四捨五入して 千の位までの がい数に すると ' + (a * 1000) + ' に なる 整数のうち、いちばん 大きい 数は？', N(a * 1000 + 499)); },
           function () { var a = rand(1000, 4999), b = rand(1000, 4999); return W(a + ' と ' + b + ' を、それぞれ 四捨五入して 百の位までの がい数に してから たすと？', N(Math.round(a / 100) * 100 + Math.round(b / 100) * 100)); }],
    '4m': [function () { var a = rand(2, 9); return W(a + 'a は 何m² ですか。', N(a * 100), 'm²'); },
           function () { var a = rand(6, 12), b = rand(6, 12), c = rand(2, Math.min(a, b) - 2); return W('たて ' + a + 'cm、よこ ' + b + 'cm の 長方形から、1辺 ' + c + 'cm の 正方形を 切りとりました。のこりの 面積は？', N(a * b - c * c), 'cm²'); }],
    '4k': [function () { var m = rand(1, 11) * 5; return W('時計の 長い はりは、' + m + '分間で 何度 回りますか。', N(m * 6), '°'); }],
    '5w': [function () { var x = pick([5, 15, 25, 4, 8, 12]) , p; if (x % 5 === 0) { p = x * rand(2, 9) * 4; } else { p = x * rand(5, 20) * 5; } return W(fmt(x * 100) + 'm で ' + (p) + '円の リボンが あります。このリボン 1m の ねだんは 何円ですか。', N(p / x * 10), '円'); }],
    '5area': [function () { var a = rand(3, 12), h = rand(3, 12); if (a * h % 2) a++; return W('底辺が ' + a + 'cm で、面積が ' + (a * h / 2) + 'cm² の 三角形の 高さは 何cm ですか。', N(h), 'cm'); }],
    '5v': [function () { var a = rand(100, 900); return W(a + 'cm³ は 何mL ですか。', N(a), 'mL'); },
           function () { var a = rand(1, 9); return W(a + 'm³ は 何L ですか。', N(a * 1000), 'L'); },
           function () { var a = rand(1, 5) * 10, b = rand(1, 5) * 10, c = rand(1, 5) * 10; return W('内のりが たて ' + a + 'cm、よこ ' + b + 'cm、深さ ' + c + 'cm の 水そうに 入る 水は 何L ですか。', M(a * b * c), 'L', ['.']); }],
    '5m': [function () { var a, b; do { a = rand(2, 9); b = rand(2, 9); } while (a === b); return W(a + ' と ' + b + ' の 公倍数の うち、小さい ほうから 3番目の 数は？', N(a * b / gcd(a, b) * 3)); }],
    '5h': [function () { var n = rand(3, 8), avg = rand(50, 90); return W(n + '人の テストの 平均点は ' + avg + '点です。' + n + '人の 合計は 何点ですか。', N(n * avg), '点'); }],
    '5s': [function () { var k = rand(1, 10); return W('時速 ' + (k * 36) + 'km は、秒速 何m ですか。', N(k * 10), 'm'); }],
    '5p': [function () { var a = rand(5, 30) * 100, b = pick([10, 20, 25, 30, 50]); return W('原価 ' + a + '円の 品物に、' + b + '% の りえきを 見こんで 定価を つけます。定価は 何円ですか。', N(a * (100 + b) / 100), '円'); },
           function () { var a = rand(1, 9); return W('0.' + a + ' を 歩合で 表すと 何割ですか。', N(a), '割'); }],
    '5circ': [function () { var r = rand(1, 10); return W('半径 ' + r + 'cm の 円を 半分に した 図形の、曲線の 部分の 長さは 何cm ですか。（円周率は 3.14）', M(r * PI), 'cm'); }],
    '6x': [function () { var a = rand(2, 9), c = rand(2, 12), b = rand(1, a * c - 1); return E(a + ' × x − ' + b + ' = ' + (a * c - b), N(c), 'x ='); }],
    '6e': [function () { var r = rand(11, 15); return W('半径 ' + r + 'cm の 円の 面積は 何cm² ですか。（円周率は 3.14）', M(r * r * PI), 'cm²'); },
           function () { var r = rand(2, 12); return W('半径 ' + r + 'cm の 円を 4等分した おうぎ形の 面積は 何cm² ですか。（円周率は 3.14）', M(r * r * PI / 4), 'cm²'); }],
    '6v': [function () { var r = rand(1, 5), h = rand(2, 10); return W('底面の 直径が ' + (2 * r) + 'cm、高さが ' + h + 'cm の 円柱の 体積は？（円周率は 3.14）', M(r * r * PI * h), 'cm³'); }],
    '6r': [function () { var a, b; do { a = rand(1, 9); b = rand(2, 9); } while (a === b || gcd(a, b) !== 1); var k = rand(2, 9); return W((a * k) + ' : ' + (b * k) + ' を かんたんな 比に すると、□ : ' + b + ' です。□は？', N(a)); }],
    '6case': [function () { var n = rand(3, 7); return W(n + '種類の くだものから、2種類を 選んで ジュースを 作ります。組み合わせは 何通りですか。', N(n * (n - 1) / 2), '通り'); }],
    '6d': [function () { var n = 5, avg = rand(10, 30), list = [], s = 0, i, last; do { list = []; s = 0; for (i = 0; i < n - 1; i++) { list.push(avg + rand(-6, 6)); s += list[i]; } last = avg * n - s; } while (last < 1); list.push(last); shuffle(list); return W(list.join('、') + ' の 平均値は？', N(avg)); }]
  };
  (function () {
    for (var id in EXTRA) {
      var found = null;
      for (var g = 1; g <= 6 && !found; g++) for (var i = 0; i < UNITS[g].length; i++) if (UNITS[g][i].id === id) found = UNITS[g][i];
      if (!found) throw new Error('EXTRA の id が見つかりません: ' + id);
      found.gen = (function (orig, extras) {
        return function () {
          // 足したパターンは、だいたい 4割くらいの わりあいで出ます
          if (Math.random() < extras.length / (extras.length + 4)) return extras[rand(0, extras.length - 1)]();
          return orig();
        };
      })(found.gen, EXTRA[id]);
    }
  })();

  // 各学年に「まぜまぜ」をつける（けいさん用と、いろいろな もんだい用）
  for (var g = 1; g <= 6; g++) {
    (function (list, g) {
      for (var i = 0; i < list.length; i++) if (!list[i].cat) list[i].cat = 'calc';
      list.push({ id: g + 'mix', label: 'まぜまぜ', mix: true, cat: 'calc' });
      list.push({ id: g + 'mixA', label: 'まぜまぜ', mix: true, cat: 'apply' });
    })(UNITS[g], g);
  }

  // 同じ id が2つあると困るので、念のためチェック
  (function () {
    var seen = {};
    for (var g = 1; g <= 6; g++) for (var i = 0; i < UNITS[g].length; i++) {
      if (seen[UNITS[g][i].id]) throw new Error('id がかぶっています: ' + UNITS[g][i].id);
      seen[UNITS[g][i].id] = true;
    }
  })();

  function findUnit(id) {
    for (var g = 1; g <= 6; g++) for (var i = 0; i < UNITS[g].length; i++) if (UNITS[g][i].id === id) return { grade: g, unit: UNITS[g][i] };
    return null;
  }

  // 1問つくる（まぜまぜなら、その学年の単元からランダム）
  function makeOne(unitId) {
    var f = findUnit(unitId), u = f.unit;
    if (u.mix) {
      var list = UNITS[f.grade], cands = [];
      for (var i = 0; i < list.length; i++) if (!list[i].mix && list[i].cat === u.cat) cands.push(list[i]);
      u = cands[rand(0, cands.length - 1)];
    }
    var item = u.gen();
    item.keys = item.keys || u.keys || [];
    item.reduce = item.reduce || !!u.reduce;
    return item;
  }

  // ---------- 答え合わせ ----------
  // 入力の文字：数字 . r(あまり) t(と) f(ぶんの)
  // 返り値: 'ok' 正解 / 'reduce' 約分すれば正解 / 'ng' まちがい
  function check(input, item) {
    var ans = item.ans, m;
    if (ans.type === 'rem') {
      m = input.match(/^(\d+)r(\d+)$/);
      return (m && +m[1] === ans.q && +m[2] === ans.r) ? 'ok' : 'ng';
    }
    // 分数で入力された場合
    m = input.match(/^(?:(\d+)t)?(\d+)f(\d+)$/);
    if (m) {
      var w = m[1] ? +m[1] : 0, d = +m[2], n = +m[3];
      if (d === 0) return 'ng';
      var top = w * d + n;  // 値は top / d
      var an = ans.type === 'frac' ? ans.n : ans.m, ad = ans.type === 'frac' ? ans.d : 1000;
      if (top * ad !== an * d) return 'ng';
      if (!item.reduce) return 'ok';
      var simplest = n > 0 && gcd(n, d) === 1 && d > 1 && (w === 0 || n < d);
      return simplest ? 'ok' : 'reduce';
    }
    // 整数・小数で入力された場合
    if (!/^\d+(\.\d+)?$/.test(input)) return 'ng';
    var v = Math.round(parseFloat(input) * 1000);
    if (ans.type === 'num') return v === ans.m ? 'ok' : 'ng';
    if (ans.type === 'frac') return v * ans.d === ans.n * 1000 && input.indexOf('.') >= 0 ? 'ok' : 'ng';
    return 'ng';
  }

  // 正しい答えを、画面に出す形の文字にする
  function answerText(ans) {
    if (ans.type === 'num') return fmt(ans.m);
    if (ans.type === 'rem') return ans.q + ' あまり ' + ans.r;
    if (ans.n > ans.d) {
      var w = Math.floor(ans.n / ans.d), r = ans.n % ans.d;
      return mixed(w, r, ans.d) + '（' + fr(ans.n, ans.d) + '）';
    }
    return fr(ans.n, ans.d);
  }

  return { UNITS: UNITS, findUnit: findUnit, makeOne: makeOne, check: check, answerText: answerText };
})();
