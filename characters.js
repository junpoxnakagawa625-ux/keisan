/*
 * キャラクターの 設定
 *
 * 1キャラ = 1つの { } です。中身：
 *   id       : なまえの かわりの 記号（かえないでください。保存データと つながっています）
 *   name     : はじめの なまえ（あそぶ人が あとで かえられます）
 *   kind     : どんな子か（なかま画面に 出ます）
 *   price    : たまごの ねだん（0 は さいしょから いる子）
 *   stages   : 育つ段階。need は「その段階になるのに必要なポイント」
 *   draw     : 絵をかく関数（段階の番号と、おしゃれアイテムを 受け取って SVG を返す）
 *   voice / voiceRate : 声の高さ・はやさ（段階ごと）
 *   lines    : セリフ。場面ごとに、この中からランダムに1つ話します
 *              ※セリフを足したら、声のファイル（voices.js）も作り直す必要があります
 */

/* ぷにまる の絵 */
function drawPuni(stage, color, wear) {
  wear = wear || {};
  var s = '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">';
  // かげ
  s += '<ellipse cx="100" cy="188" rx="60" ry="8" fill="rgba(0,0,0,0.12)"/>';

  if (stage === 0) {
    // たまご
    s += '<ellipse cx="100" cy="112" rx="58" ry="74" fill="#fff8e6" stroke="#e6c98a" stroke-width="5"/>';
    s += '<circle cx="78" cy="88" r="12" fill="' + color + '"/>';
    s += '<circle cx="122" cy="120" r="16" fill="' + color + '"/>';
    s += '<circle cx="86" cy="148" r="9" fill="' + color + '"/>';
    s += '<circle cx="124" cy="74" r="7" fill="' + color + '"/>';
    s += '</svg>';
    return s;
  }

  var scale = [0, 0.62, 0.78, 0.92, 1][stage];
  s += '<g transform="translate(100,186) scale(' + scale + ')">';

  // あし（おとな以上）
  if (stage >= 3) {
    s += '<ellipse cx="-34" cy="-6" rx="20" ry="11" fill="' + color + '" stroke="#4a6a80" stroke-width="4"/>';
    s += '<ellipse cx="34" cy="-6" rx="20" ry="11" fill="' + color + '" stroke="#4a6a80" stroke-width="4"/>';
  }
  // うで（おとな以上）
  if (stage >= 3) {
    s += '<ellipse cx="-78" cy="-62" rx="14" ry="22" transform="rotate(-30 -78 -62)" fill="' + color + '" stroke="#4a6a80" stroke-width="4"/>';
    s += '<ellipse cx="78" cy="-62" rx="14" ry="22" transform="rotate(30 78 -62)" fill="' + color + '" stroke="#4a6a80" stroke-width="4"/>';
  }
  // め（あたまの芽・こども以上）
  if (stage >= 2 && stage < 4 && !wear.head) {
    s += '<path d="M0,-118 Q-2,-138 0,-150" stroke="#4c9a4c" stroke-width="5" fill="none"/>';
    s += '<ellipse cx="-14" cy="-152" rx="15" ry="8" transform="rotate(-25 -14 -152)" fill="#6cc26c"/>';
    s += '<ellipse cx="14" cy="-152" rx="15" ry="8" transform="rotate(25 14 -152)" fill="#6cc26c"/>';
    if (stage === 3) {
      s += '<circle cx="0" cy="-160" r="10" fill="#ff8fb3"/><circle cx="0" cy="-160" r="4" fill="#ffe066"/>';
    }
  }
  // からだ
  s += '<path d="M-72,-20 C-80,-80 -50,-122 0,-122 C50,-122 80,-80 72,-20 C66,0 -66,0 -72,-20 Z" fill="' + color + '" stroke="#4a6a80" stroke-width="5"/>';
  // おなか
  s += '<ellipse cx="0" cy="-34" rx="36" ry="24" fill="rgba(255,255,255,0.55)"/>';
  // め
  s += '<ellipse cx="-24" cy="-76" rx="9" ry="12" fill="#333"/>';
  s += '<ellipse cx="24" cy="-76" rx="9" ry="12" fill="#333"/>';
  s += '<circle cx="-21" cy="-80" r="3.5" fill="#fff"/>';
  s += '<circle cx="27" cy="-80" r="3.5" fill="#fff"/>';
  // ほっぺ（こども以上）
  if (stage >= 2) {
    s += '<ellipse cx="-46" cy="-58" rx="11" ry="7" fill="#ff9fb5" opacity="0.8"/>';
    s += '<ellipse cx="46" cy="-58" rx="11" ry="7" fill="#ff9fb5" opacity="0.8"/>';
  }
  // くち
  s += '<path d="M-12,-58 Q0,-46 12,-58" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/>';
  // おうかん（さいごの段階）
  if (stage === 4 && !wear.head) {
    s += '<path d="M-36,-116 L-40,-160 L-18,-138 L0,-170 L18,-138 L40,-160 L36,-116 Z" fill="#ffd23f" stroke="#c99a00" stroke-width="4"/>';
    s += '<circle cx="0" cy="-146" r="6" fill="#ff5f7e"/>';
  }
  // おしゃれアイテム
  s += drawWear(wear);
  s += '</g>';
  // きらきら（さいごの段階）
  if (stage === 4) {
    s += '<path d="M28,40 l5,12 l12,5 l-12,5 l-5,12 l-5,-12 l-12,-5 l12,-5 Z" fill="#ffd23f"/>';
    s += '<path d="M168,60 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#ffd23f"/>';
  }
  s += '</svg>';
  return s;
}

/*
 * おしゃれアイテム（ぷにまるのお世話で買えます）
 *   slot  : つける場所（head=あたま / face=かお / neck=くび）。場所ごとに1つずつ つけられます
 *   price : ねだん（ポイント）
 *   svg   : 絵（キャラの体の まん中下を (0,0) とした位置で かきます）
 */
var ACCESSORIES = [
  { id: 'hat', name: 'むぎわらぼうし', slot: 'head', price: 150,
    svg: '<path d="M-42,-110 Q-42,-162 0,-162 Q42,-162 42,-110 Z" fill="#f2d27a" stroke="#b8923a" stroke-width="4"/>' +
         '<rect x="-42" y="-124" width="84" height="12" fill="#e85d5d"/>' +
         '<ellipse cx="0" cy="-110" rx="74" ry="14" fill="#f2d27a" stroke="#b8923a" stroke-width="4"/>' },
  { id: 'cap', name: 'あおい キャップ', slot: 'head', price: 150,
    svg: '<path d="M-50,-112 Q-48,-160 0,-160 Q48,-160 50,-112 Z" fill="#4f8fe6" stroke="#2c5fa8" stroke-width="4"/>' +
         '<path d="M10,-116 Q60,-122 82,-108 Q60,-104 10,-108 Z" fill="#2c5fa8"/><circle cx="0" cy="-160" r="6" fill="#2c5fa8"/>' },
  { id: 'ribbon', name: 'ピンクの リボン', slot: 'head', price: 120,
    svg: '<path d="M30,-118 L4,-140 L6,-100 Z M30,-118 L56,-140 L54,-100 Z" fill="#ff7fae" stroke="#d9487f" stroke-width="3"/>' +
         '<circle cx="30" cy="-119" r="9" fill="#ff5c9a"/>' },
  { id: 'flower', name: 'はなかんむり', slot: 'head', price: 200,
    svg: (function () { var o = '', xs = [-48, -24, 0, 24, 48], cs = ['#ff8fb3', '#ffd23f', '#8fd3ff', '#ffd23f', '#ff8fb3'];
      for (var i = 0; i < 5; i++) { var y = -112 - (i === 2 ? 10 : i % 2 ? 6 : 0);
        o += '<circle cx="' + xs[i] + '" cy="' + y + '" r="11" fill="' + cs[i] + '"/><circle cx="' + xs[i] + '" cy="' + y + '" r="4" fill="#fff"/>'; }
      return o; })() },
  { id: 'glasses', name: 'まるめがね', slot: 'face', price: 120,
    svg: '<circle cx="-24" cy="-76" r="17" fill="rgba(255,255,255,0.25)" stroke="#333" stroke-width="4"/>' +
         '<circle cx="24" cy="-76" r="17" fill="rgba(255,255,255,0.25)" stroke="#333" stroke-width="4"/>' +
         '<path d="M-7,-78 Q0,-84 7,-78" stroke="#333" stroke-width="4" fill="none"/>' },
  { id: 'sunglasses', name: 'サングラス', slot: 'face', price: 250,
    svg: '<rect x="-46" y="-88" width="38" height="22" rx="8" fill="#222"/><rect x="8" y="-88" width="38" height="22" rx="8" fill="#222"/>' +
         '<rect x="-8" y="-82" width="16" height="5" fill="#222"/><rect x="-40" y="-84" width="10" height="4" rx="2" fill="#666"/>' },
  { id: 'scarf', name: 'あかい マフラー', slot: 'neck', price: 180,
    svg: '<path d="M-66,-44 Q0,-26 66,-44 L64,-30 Q0,-12 -64,-30 Z" fill="#e85d5d" stroke="#b03b3b" stroke-width="3"/>' +
         '<path d="M30,-32 L44,4 L30,6 L22,-28 Z" fill="#e85d5d" stroke="#b03b3b" stroke-width="3"/>' },
  { id: 'bowtie', name: 'ちょうネクタイ', slot: 'neck', price: 150,
    svg: '<path d="M0,-30 L-24,-42 L-24,-18 Z M0,-30 L24,-42 L24,-18 Z" fill="#7a5cff" stroke="#4a33b0" stroke-width="3"/>' +
         '<circle cx="0" cy="-30" r="6" fill="#4a33b0"/>' }
];
function findAccessory(id) {
  for (var i = 0; i < ACCESSORIES.length; i++) if (ACCESSORIES[i].id === id) return ACCESSORIES[i];
  return null;
}
function drawWear(wear) {
  var o = '', order = ['neck', 'face', 'head'];
  for (var i = 0; i < order.length; i++) {
    var a = wear && wear[order[i]] && findAccessory(wear[order[i]]);
    if (a) o += a.svg;
  }
  return o;
}


/* ===== 新しい キャラの 絵 ===== */
var ART = (function () {
  function svg(inner) { return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>'; }
  function fit(inner, sc, dy) { return '<g transform="translate(100,100) scale(' + sc + ') translate(-100,' + (-100 + dy) + ')">' + inner + '</g>'; }
  function shadow(rx) { return '<ellipse cx="100" cy="188" rx="' + (rx || 60) + '" ry="8" fill="rgba(0,0,0,0.12)"/>'; }
  function egg(c1, c2) {
    return svg(shadow(54) + '<ellipse cx="100" cy="112" rx="58" ry="74" fill="#fff8e6" stroke="#e6c98a" stroke-width="5"/>' +
      '<circle cx="78" cy="88" r="12" fill="' + c1 + '"/><circle cx="122" cy="120" r="16" fill="' + c1 + '"/>' +
      '<circle cx="86" cy="148" r="9" fill="' + (c2 || c1) + '"/><circle cx="124" cy="74" r="7" fill="' + (c2 || c1) + '"/>');
  }
  // かお（グループ座標。目は (±24, y)）
  function face(y, opt) {
    opt = opt || {};
    var s = '<ellipse cx="-24" cy="' + y + '" rx="9" ry="12" fill="#333"/><ellipse cx="24" cy="' + y + '" rx="9" ry="12" fill="#333"/>' +
      '<circle cx="-21" cy="' + (y - 4) + '" r="3.5" fill="#fff"/><circle cx="27" cy="' + (y - 4) + '" r="3.5" fill="#fff"/>';
    if (opt.cheek !== false) s += '<ellipse cx="-46" cy="' + (y + 18) + '" rx="11" ry="7" fill="#ff9fb5" opacity="0.8"/><ellipse cx="46" cy="' + (y + 18) + '" rx="11" ry="7" fill="#ff9fb5" opacity="0.8"/>';
    s += '<path d="M-12,' + (y + 18) + ' Q0,' + (y + 30) + ' 12,' + (y + 18) + '" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/>';
    return s;
  }
  var BODY = 'M-72,-20 C-80,-80 -50,-122 0,-122 C50,-122 80,-80 72,-20 C66,0 -66,0 -72,-20 Z';
  function blob(c, st, extraBelow, extraAbove, scale, y) {
    return '<g transform="translate(100,186) scale(' + scale + ')">' + (extraBelow || '') +
      '<path d="' + BODY + '" fill="' + c + '" stroke="' + st + '" stroke-width="5"/>' +
      '<ellipse cx="0" cy="-34" rx="36" ry="24" fill="rgba(255,255,255,0.5)"/>' + face(y || -76) + (extraAbove || '') + '</g>';
  }
  function feet(c, st) {
    return '<ellipse cx="-34" cy="-6" rx="20" ry="11" fill="' + c + '" stroke="' + st + '" stroke-width="4"/><ellipse cx="34" cy="-6" rx="20" ry="11" fill="' + c + '" stroke="' + st + '" stroke-width="4"/>';
  }
  function arms(c, st) {
    return '<ellipse cx="-78" cy="-62" rx="14" ry="22" transform="rotate(-30 -78 -62)" fill="' + c + '" stroke="' + st + '" stroke-width="4"/><ellipse cx="78" cy="-62" rx="14" ry="22" transform="rotate(30 78 -62)" fill="' + c + '" stroke="' + st + '" stroke-width="4"/>';
  }
  function sparkle(x, y, r, c) {
    return '<path d="M' + x + ',' + (y - r) + ' L' + (x + r * 0.3) + ',' + (y - r * 0.3) + ' L' + (x + r) + ',' + y + ' L' + (x + r * 0.3) + ',' + (y + r * 0.3) + ' L' + x + ',' + (y + r) + ' L' + (x - r * 0.3) + ',' + (y + r * 0.3) + ' L' + (x - r) + ',' + y + ' L' + (x - r * 0.3) + ',' + (y - r * 0.3) + ' Z" fill="' + (c || '#ffd23f') + '"/>';
  }
  // ふとい 線で かく からだ（ふち → なか）
  function tube(d, w, c, st) {
    return '<path d="' + d + '" stroke="' + st + '" stroke-width="' + (w + 9) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function flame(x, y, s, rot) {
    return '<g transform="translate(' + x + ',' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
      '<path d="M0,0 Q-14,-6 -12,-22 Q-6,-14 -2,-16 Q-4,-32 8,-42 Q8,-26 16,-20 Q20,-8 12,0 Z" fill="#ffb300" stroke="#e65100" stroke-width="3"/>' +
      '<path d="M2,-2 Q-4,-8 0,-16 Q4,-10 8,-12 Q10,-4 6,-2 Z" fill="#ffe082"/></g>';
  }

  var A = {};

  // ===================== ぷにまる（水の竜へ） =====================
  A.puni = function (st) {
    var c = '#8fd3f4', k = '#4a6a80';
    if (st === 0) return egg(c);
    var fin = function (x, y, r, sc) { return '<path d="M0,0 Q10,-26 30,-30 Q22,-10 26,6 Z" transform="translate(' + x + ',' + y + ') rotate(' + r + ') scale(' + sc + ')" fill="#5fb6e6" stroke="' + k + '" stroke-width="4"/>'; };
    if (st === 1) return svg(shadow() + blob(c, k, '', '', 0.62));
    if (st === 2) return svg(shadow() + blob(c, k, feet(c, k) + fin(-70, -70, 200, 0.9) + fin(70, -70, -20, 0.9) + '<path d="M-14,-118 Q0,-150 14,-118 Z" fill="#5fb6e6" stroke="' + k + '" stroke-width="4"/>', '', 0.78));
    if (st === 3) {
      return svg(shadow(66) + tube('M150,176 C188,170 190,130 168,118 C156,112 150,124 158,132', 22, c, k) +
        '<path d="M164,124 Q186,104 194,118 Q182,124 176,134 Z" fill="#5fb6e6" stroke="' + k + '" stroke-width="4"/>' +
        blob(c, k, feet(c, k) + fin(-74, -70, 200, 1) + fin(74, -70, -20, 1) +
          '<path d="M-22,-116 Q-30,-150 -10,-160 Q-12,-140 0,-128 Z M22,-116 Q30,-150 10,-160 Q12,-140 0,-128 Z" fill="#fff3c4" stroke="#b89a5a" stroke-width="4"/>' +
          '<path d="M-6,-120 Q0,-140 6,-120 Z" fill="#5fb6e6"/>', '', 0.86));
    }
    // さいご：水龍
    var body = 'M112,104 C150,110 168,138 140,154 C110,170 54,160 40,178 C30,190 70,196 110,186 C150,176 186,176 190,150';
    return svg(shadow(80) + fit(
      '<circle cx="30" cy="40" r="6" fill="#bfe8ff"/><circle cx="174" cy="40" r="4" fill="#bfe8ff"/><circle cx="20" cy="120" r="4" fill="#bfe8ff"/>' +
      tube(body, 30, c, k) + '<path d="' + body + '" stroke="#d9f2ff" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="10 8"/>' +
      '<path d="M182,150 Q196,124 200,136 Q198,156 186,164 Z M186,156 Q204,166 196,176 Q186,170 180,162 Z" fill="#5fb6e6" stroke="' + k + '" stroke-width="4"/>' +
      // せびれ
      '<path d="M118,120 l10,-14 l4,16 Z M142,132 l14,-10 l-2,16 Z M90,166 l2,-18 l12,12 Z M60,168 l-2,-16 l14,8 Z" fill="#5fb6e6" stroke="' + k + '" stroke-width="3"/>' +
      // くび
      tube('M112,104 C100,96 96,84 100,72', 34, c, k) +
      // たてがみ
      '<path d="M66,46 Q40,40 36,60 Q52,54 58,64 Q34,72 42,90 Q56,76 70,80 Z M134,46 Q160,40 164,60 Q148,54 142,64 Q166,72 158,90 Q144,76 130,80 Z" fill="#5fb6e6" stroke="' + k + '" stroke-width="4"/>' +
      // つの
      '<path d="M80,30 Q66,8 74,-2 Q80,14 92,24 Z M120,30 Q134,8 126,-2 Q120,14 108,24 Z" fill="#fff3c4" stroke="#b89a5a" stroke-width="4"/>' +
      // あたま
      '<ellipse cx="100" cy="54" rx="40" ry="32" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<ellipse cx="100" cy="74" rx="28" ry="16" fill="#d9f2ff" stroke="' + k + '" stroke-width="4"/>' +
      '<circle cx="92" cy="72" r="3" fill="' + k + '"/><circle cx="108" cy="72" r="3" fill="' + k + '"/>' +
      // ひげ
      '<path d="M74,76 Q50,78 40,96 M126,76 Q150,78 160,96" stroke="#5fb6e6" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      // め（きりっと）
      '<ellipse cx="84" cy="50" rx="8" ry="10" fill="#1a3a5a"/><ellipse cx="116" cy="50" rx="8" ry="10" fill="#1a3a5a"/>' +
      '<circle cx="86" cy="46" r="3" fill="#fff"/><circle cx="118" cy="46" r="3" fill="#fff"/>' +
      '<path d="M72,38 L94,42 M128,38 L106,42" stroke="' + k + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M100,28 l3,-8 l3,8 Z" fill="#ffd23f"/>' +
      sparkle(160, 20, 9, '#bfe8ff') + sparkle(40, 130, 7, '#bfe8ff'), 0.9, 12));
  };

  // ===================== ぽっか（ほのおの恐竜へ） =====================
  A.pokka = function (st) {
    var c = '#ff8a65', k = '#b5482a', belly = '#ffcc80';
    if (st === 0) return egg(c, '#ffb300');
    var head = function (sc) { return '<g transform="translate(0,-116) scale(' + sc + ')">' + flame(-6, 6, 1.2, -6) + '</g>'; };
    if (st === 1) return svg(shadow() + blob(c, k, head(0.9), '', 0.62));
    var tail = function (big) { return '<path d="M50,-30 Q100,-30 ' + (big ? 120 : 104) + ',-64 Q96,-20 56,-8 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>'; };
    if (st === 2) return svg(shadow(64) + blob(c, k, tail() + head(1.1) + feet(c, k), '<path d="M-60,-40 Q-74,-44 -70,-30 M60,-40 Q74,-44 70,-30" stroke="' + k + '" stroke-width="5" fill="none" stroke-linecap="round"/>', 0.8));
    if (st === 3) {
      return svg(shadow(70) + blob(c, k, tail(true) + flame(98, -70, 0.9, 20) + feet(c, k) +
        flame(-40, -100, 1, -40) + flame(-14, -118, 1.2, -10) + flame(16, -118, 1.2, 10) + flame(42, -100, 1, 40), 
        '<path d="M-16,-46 l5,8 l5,-8 M6,-46 l5,8 l5,-8" stroke="#fff" stroke-width="3" fill="#fff"/>' + arms(c, k).replace(/ry="22"/g, 'ry="16"'), 0.92));
    }
    // さいご：ほのおの きょうりゅう
    return svg(shadow(78) + fit(
      // しっぽ
      '<path d="M78,128 Q30,130 10,176 Q46,152 80,156 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' + flame(14, 170, 1.3, -60) +
      // うしろあし
      '<ellipse cx="74" cy="160" rx="16" ry="24" fill="#e0603e" stroke="' + k + '" stroke-width="5"/>' +
      // からだ
      '<ellipse cx="98" cy="126" rx="48" ry="42" transform="rotate(-20 98 126)" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<ellipse cx="114" cy="134" rx="26" ry="30" transform="rotate(-20 114 134)" fill="' + belly + '"/>' +
      // せなかの ほのお
      flame(62, 104, 1.3, -50) + flame(76, 84, 1.4, -30) + flame(96, 70, 1.4, -10) +
      // まえあし
      '<path d="M138,118 Q152,118 152,130 Q144,130 140,126" stroke="' + k + '" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M138,118 Q152,118 152,130" stroke="' + c + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      // あし
      '<ellipse cx="104" cy="162" rx="18" ry="24" fill="' + c + '" stroke="' + k + '" stroke-width="5"/><ellipse cx="114" cy="184" rx="20" ry="8" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      // あたま
      flame(110, 32, 1.5, -20) + flame(132, 28, 1.3, 10) +
      '<path d="M96,58 C96,30 120,22 150,26 C176,30 190,44 186,62 C184,72 170,76 150,76 L112,82 C100,84 96,72 96,58 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<path d="M108,82 L160,78 C176,78 180,90 168,94 C150,98 120,98 110,94 Z" fill="' + belly + '" stroke="' + k + '" stroke-width="4"/>' +
      '<path d="M130,79 l4,8 l4,-8 M146,78 l4,8 l4,-8 M162,77 l3,7 l4,-7" fill="#fff" stroke="#fff" stroke-width="2"/>' +
      '<circle cx="176" cy="46" r="3" fill="' + k + '"/>' +
      '<ellipse cx="140" cy="48" rx="9" ry="10" fill="#fff"/><ellipse cx="143" cy="49" rx="5" ry="7" fill="#7a1d00"/><circle cx="145" cy="46" r="2" fill="#fff"/>' +
      '<path d="M126,34 L154,40" stroke="' + k + '" stroke-width="5" stroke-linecap="round"/>' +
      sparkle(30, 40, 8, '#ffb300'), 0.86, 18));
  };

  // ===================== もりりん（はっぱの恐竜へ） =====================
  A.moririn = function (st) {
    var c = '#9ccc65', k = '#4e7a2a';
    if (st === 0) return egg(c, '#ffd54f');
    var leafHead = function () {
      return '<path d="M0,-118 Q-4,-140 8,-154" stroke="#6d4c41" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<path d="M8,-154 Q44,-200 86,-160 Q46,-128 8,-154 Z" fill="#66bb6a" stroke="#2e7d32" stroke-width="4"/>';
    };
    var plate = function (x, y, r, s) {
      return '<g transform="translate(' + x + ',' + y + ') rotate(' + r + ') scale(' + s + ')"><path d="M0,0 Q-18,-24 0,-48 Q18,-24 0,0 Z" fill="#66bb6a" stroke="#2e7d32" stroke-width="4"/><path d="M0,-4 L0,-40" stroke="#2e7d32" stroke-width="2.5"/></g>';
    };
    var flower = '<g transform="translate(-48,-104)"><circle cx="0" cy="-9" r="7" fill="#fff"/><circle cx="9" cy="0" r="7" fill="#fff"/><circle cx="0" cy="9" r="7" fill="#fff"/><circle cx="-9" cy="0" r="7" fill="#fff"/><circle cx="0" cy="0" r="6" fill="#ffd54f"/></g>';
    if (st === 1) return svg(shadow() + blob(c, k, leafHead(), '', 0.62));
    if (st === 2) return svg(shadow(64) + blob(c, k, plate(-40, -100, -40, 0.7) + plate(0, -116, 0, 0.8) + plate(40, -100, 40, 0.7) +
      '<path d="M60,-24 Q96,-20 104,-44 Q92,-10 62,-8 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' + feet(c, k), flower, 0.8));
    if (st === 3) return svg(shadow(70) + blob(c, k, plate(-56, -84, -60, 0.9) + plate(-30, -110, -30, 1) + plate(0, -120, 0, 1.1) + plate(30, -110, 30, 1) + plate(56, -84, 60, 0.9) +
      '<path d="M60,-24 Q110,-22 120,-56 Q104,-6 62,-6 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/><path d="M112,-48 l12,-8 l-4,12 Z M118,-34 l14,-2 l-8,10 Z" fill="#fff8e1" stroke="#8d6e63" stroke-width="3"/>' + feet(c, k), flower, 0.92));
    // さいご：はっぱの ステゴ
    var big = function (x, y, r, s) { return plate(x, y, r, s); };
    return svg(shadow(84) +
      // しっぽ
      '<path d="M150,128 Q186,132 196,104 Q192,148 150,150 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<path d="M186,106 l8,-16 l4,16 Z M192,118 l14,-10 l-4,16 Z" fill="#fff8e1" stroke="#8d6e63" stroke-width="3"/>' +
      // はっぱの いた
      big(60, 104, -50, 1.1) + big(80, 88, -25, 1.35) + big(104, 82, 0, 1.5) + big(128, 88, 25, 1.35) + big(148, 104, 50, 1.1) +
      // おくの あし
      '<rect x="62" y="140" width="22" height="40" rx="10" fill="#7cb342" stroke="' + k + '" stroke-width="5"/><rect x="132" y="140" width="22" height="40" rx="10" fill="#7cb342" stroke="' + k + '" stroke-width="5"/>' +
      // からだ
      '<path d="M40,142 C40,96 80,84 106,84 C140,84 168,106 166,138 C164,158 44,160 40,142 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<ellipse cx="104" cy="146" rx="46" ry="10" fill="rgba(255,255,255,0.45)"/>' +
      // てまえの あし
      '<rect x="78" y="146" width="24" height="38" rx="10" fill="' + c + '" stroke="' + k + '" stroke-width="5"/><rect x="118" y="146" width="24" height="38" rx="10" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      // くび・あたま
      '<path d="M52,122 Q34,124 28,140" stroke="' + k + '" stroke-width="30" fill="none" stroke-linecap="round"/><path d="M52,122 Q34,124 28,140" stroke="' + c + '" stroke-width="21" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="22" cy="146" rx="22" ry="18" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<ellipse cx="16" cy="140" rx="5" ry="6" fill="#333"/><circle cx="17" cy="138" r="2" fill="#fff"/>' +
      '<ellipse cx="28" cy="148" rx="6" ry="4" fill="#ff9fb5" opacity="0.8"/><path d="M4,154 Q10,158 16,154" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<g transform="translate(30,128) scale(0.8)"><circle cx="0" cy="-9" r="7" fill="#fff"/><circle cx="9" cy="0" r="7" fill="#fff"/><circle cx="0" cy="9" r="7" fill="#fff"/><circle cx="-9" cy="0" r="7" fill="#fff"/><circle cx="0" cy="0" r="6" fill="#ffd54f"/></g>' +
      '<circle cx="40" cy="40" r="5" fill="#c5e1a5"/><circle cx="170" cy="50" r="4" fill="#c5e1a5"/>');
  };

  // ===================== きらら（ロボットへ） =====================
  function starPath(r1, r2, cy) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1;
      pts.push((Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r * 0.92).toFixed(1));
    }
    return 'M' + pts.join(' L') + ' Z';
  }
  A.kirara = function (st) {
    var c = '#ffd54f', k = '#c99a00';
    if (st === 0) return egg(c, '#fff176');
    var star = function (sc, extraBelow, extraAbove) {
      var p = starPath(96, 50, -72);
      return '<g transform="translate(100,186) scale(' + sc + ')">' + (extraBelow || '') +
        '<path d="' + p + '" fill="' + k + '" stroke="' + k + '" stroke-width="26" stroke-linejoin="round"/>' +
        '<path d="' + p + '" fill="' + c + '" stroke="' + c + '" stroke-width="16" stroke-linejoin="round"/>' +
        '<ellipse cx="0" cy="-40" rx="30" ry="16" fill="rgba(255,255,255,0.5)"/>' + face(-76) + (extraAbove || '') + '</g>';
    };
    if (st === 1) return svg(shadow(40) + star(0.62));
    if (st === 2) return svg(shadow(48) + star(0.8, feet(c, k).replace(/cx="-34"/, 'cx="-30"').replace(/cx="34"/, 'cx="30"')) + sparkle(30, 60, 8, '#fff59d') + sparkle(170, 100, 6, '#fff59d'));
    if (st === 3) return svg(shadow(54) + star(0.92, feet(c, k) + '<path d="M0,-150 L0,-172" stroke="#888" stroke-width="5"/><circle cx="0" cy="-176" r="8" fill="#ff5252" stroke="#b71c1c" stroke-width="3"/>', '') +
      sparkle(24, 50, 10, '#fff59d') + sparkle(176, 90, 8, '#fff59d') + sparkle(160, 30, 6, '#fff59d'));
    // さいご：ロボット
    var m = '#3d4a66', mk = '#1e2638', g = '#ffd54f', gk = '#c99a00';
    return svg(shadow(66) +
      // ジェット
      '<path d="M70,178 Q76,198 82,178 Z M118,178 Q124,198 130,178 Z" fill="#4fc3f7"/>' +
      // あし
      '<rect x="66" y="132" width="26" height="48" rx="6" fill="' + m + '" stroke="' + mk + '" stroke-width="4"/><rect x="108" y="132" width="26" height="48" rx="6" fill="' + m + '" stroke="' + mk + '" stroke-width="4"/>' +
      '<rect x="60" y="168" width="36" height="14" rx="5" fill="' + g + '" stroke="' + gk + '" stroke-width="4"/><rect x="104" y="168" width="36" height="14" rx="5" fill="' + g + '" stroke="' + gk + '" stroke-width="4"/>' +
      // うで
      '<rect x="26" y="84" width="24" height="54" rx="10" transform="rotate(12 38 110)" fill="' + m + '" stroke="' + mk + '" stroke-width="4"/>' +
      '<rect x="150" y="84" width="24" height="54" rx="10" transform="rotate(-12 162 110)" fill="' + m + '" stroke="' + mk + '" stroke-width="4"/>' +
      '<circle cx="34" cy="142" r="12" fill="' + g + '" stroke="' + gk + '" stroke-width="4"/><circle cx="166" cy="142" r="12" fill="' + g + '" stroke="' + gk + '" stroke-width="4"/>' +
      // むね
      '<path d="M50,84 L150,84 L140,140 L60,140 Z" fill="' + m + '" stroke="' + mk + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<g transform="translate(100,186) scale(0.34) translate(0,-282)"><path d="' + starPath(96, 50, -72) + '" fill="' + g + '" stroke="' + gk + '" stroke-width="14" stroke-linejoin="round"/></g>' +
      // かた
      '<path d="M30,96 Q30,74 56,76 L60,98 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="4"/><path d="M170,96 Q170,74 144,76 L140,98 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="4"/>' +
      // あたま
      '<rect x="62" y="22" width="76" height="58" rx="16" fill="' + g + '" stroke="' + gk + '" stroke-width="5"/>' +
      '<path d="M100,22 L92,2 L100,8 L108,2 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="70" y="38" width="60" height="22" rx="10" fill="#1e2638"/>' +
      '<path d="M78,50 L92,46 M122,50 L108,46" stroke="#4fe3ff" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="84" y="66" width="32" height="6" rx="3" fill="' + gk + '"/>' +
      '<rect x="54" y="40" width="10" height="20" rx="4" fill="' + m + '"/><rect x="136" y="40" width="10" height="20" rx="4" fill="' + m + '"/>' +
      sparkle(26, 30, 10, '#fff59d') + sparkle(176, 40, 8, '#4fe3ff'));
  };

  // ===================== ふわりん（ねこの おばけへ） =====================
  A.fuwarin = function (st) {
    var c = '#f7f5ff', k = '#8e88c7';
    if (st === 0) return egg('#c9c4f2', '#b39ddb');
    var ghostBody = 'M-66,-12 C-76,-84 -46,-126 0,-126 C46,-126 76,-84 66,-12 Q56,6 42,-6 Q30,8 14,-6 Q0,8 -14,-6 Q-30,8 -42,-6 Q-56,6 -66,-12 Z';
    var hands = '<ellipse cx="-74" cy="-64" rx="13" ry="18" transform="rotate(-40 -74 -64)" fill="' + c + '" stroke="' + k + '" stroke-width="4"/><ellipse cx="74" cy="-64" rx="13" ry="18" transform="rotate(40 74 -64)" fill="' + c + '" stroke="' + k + '" stroke-width="4"/>';
    var ears = function (h) { return '<path d="M-56,-96 L-50,' + (-126 - h) + ' L-22,-116 Z M56,-96 L50,' + (-126 - h) + ' L22,-116 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/><path d="M-48,-104 L-46,' + (-118 - h * 0.7) + ' L-32,-112 Z M48,-104 L46,' + (-118 - h * 0.7) + ' L32,-112 Z" fill="#ffc1d6"/>'; };
    var ghost = function (sc, below, above, dy) {
      return '<g transform="translate(100,' + (186 - (dy || 14)) + ') scale(' + sc + ')">' + (below || '') +
        '<path d="' + ghostBody + '" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' + face(-76) + '<path d="M-6,-54 Q0,-42 6,-54" fill="#ff8a9e"/>' + (above || '') + '</g>';
    };
    if (st === 1) return svg(shadow(36) + ghost(0.62));
    if (st === 2) return svg(shadow(42) + ghost(0.8, hands));
    if (st === 3) return svg(shadow(48) + ghost(0.92, hands + ears(10)));
    // さいご：ねこの おばけ
    return svg(shadow(50) +
      // ひとだま
      '<path d="M170,60 Q160,40 172,24 Q170,40 180,44 Q186,58 170,60 Z" fill="#b3e5fc" stroke="#4fc3f7" stroke-width="3"/>' +
      '<path d="M30,96 Q22,80 32,68 Q30,82 38,86 Q42,96 30,96 Z" fill="#e1bee7" stroke="#ba68c8" stroke-width="3"/>' +
      // しっぽ（おばけの すそ）
      '<path d="M60,120 C52,150 70,172 100,176 C120,178 140,186 150,170 C138,172 130,164 136,150 C140,136 140,124 136,116 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<path d="M140,160 Q164,150 160,126 Q176,148 152,172 Z" fill="' + c + '" stroke="' + k + '" stroke-width="4"/>' +
      // て
      '<ellipse cx="58" cy="128" rx="12" ry="9" fill="' + c + '" stroke="' + k + '" stroke-width="4"/><ellipse cx="140" cy="128" rx="12" ry="9" fill="' + c + '" stroke="' + k + '" stroke-width="4"/>' +
      // みみ
      '<path d="M50,62 L46,10 L90,40 Z M150,62 L154,10 L110,40 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M56,52 L54,24 L80,42 Z M144,52 L146,24 L120,42 Z" fill="#ffc1d6"/>' +
      // かお
      '<ellipse cx="100" cy="78" rx="58" ry="48" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<path d="M84,30 Q90,40 94,30 M106,30 Q110,40 116,30" stroke="#d1c4e9" stroke-width="4" fill="none"/>' +
      '<ellipse cx="78" cy="74" rx="10" ry="13" fill="#333"/><ellipse cx="122" cy="74" rx="10" ry="13" fill="#333"/>' +
      '<circle cx="82" cy="69" r="4" fill="#fff"/><circle cx="126" cy="69" r="4" fill="#fff"/><circle cx="76" cy="80" r="2" fill="#fff"/><circle cx="120" cy="80" r="2" fill="#fff"/>' +
      '<ellipse cx="62" cy="94" rx="11" ry="7" fill="#ffb3c8"/><ellipse cx="138" cy="94" rx="11" ry="7" fill="#ffb3c8"/>' +
      '<path d="M96,88 L104,88 L100,93 Z" fill="#ff8a9e"/>' +
      '<path d="M90,96 Q95,102 100,96 Q105,102 110,96" stroke="#333" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M48,86 L26,82 M48,94 L26,98 M152,86 L174,82 M152,94 L174,98" stroke="' + k + '" stroke-width="3" stroke-linecap="round"/>' +
      // すず
      '<path d="M70,122 Q100,132 130,122" stroke="#e57373" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<circle cx="100" cy="134" r="10" fill="#ffd54f" stroke="#c99a00" stroke-width="3"/><path d="M100,136 L100,143" stroke="#c99a00" stroke-width="3"/>');
  };

  // ===================== たこっち（男の子へ） =====================
  A.takocchi = function (st) {
    var c = '#f48fb1', k = '#b0476b';
    if (st === 0) return egg(c, '#ce93d8');
    var octo = function (sc, hat, extra) {
      var legs = '', inner = '';
      [-50, -17, 17, 50].forEach(function (x) {
        var d = x < 0 ? -1 : 1;
        var p = 'M' + x + ',-46 Q' + (x + d * 2) + ',-14 ' + (x + d * 20) + ',-10 Q' + (x + d * 34) + ',-9 ' + (x + d * 32) + ',-22';
        legs += '<path d="' + p + '" stroke="' + k + '" stroke-width="25" fill="none" stroke-linecap="round"/>';
        inner += '<path d="' + p + '" stroke="' + c + '" stroke-width="16" fill="none" stroke-linecap="round"/>';
      });
      return '<g transform="translate(100,186) scale(' + sc + ')">' + legs + inner +
        '<path d="M-70,-44 C-82,-104 -46,-138 0,-138 C46,-138 82,-104 70,-44 C60,-28 -60,-28 -70,-44 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<circle cx="-34" cy="-114" r="8" fill="#f8bbd0"/><circle cx="40" cy="-106" r="6" fill="#f8bbd0"/>' +
        '<g transform="translate(0,4)">' + face(-76) + '</g>' + (hat || '') + (extra || '') + '</g>';
    };
    var sailor = '<g transform="translate(0,-134)"><path d="M-40,0 Q0,-14 40,0 L34,10 Q0,0 -34,10 Z" fill="#1e5aa8"/><ellipse cx="0" cy="-6" rx="34" ry="16" fill="#fff" stroke="#9fb4cc" stroke-width="3"/></g>';
    if (st === 1) return svg(shadow() + octo(0.62));
    if (st === 2) return svg(shadow() + octo(0.8, sailor));
    if (st === 3) {
      // 人っぽい かたち：たこの あたま＋ふく＋2本あし
      return svg(shadow(54) +
        '<rect x="74" y="150" width="20" height="30" rx="9" fill="' + c + '" stroke="' + k + '" stroke-width="4"/><rect x="106" y="150" width="20" height="30" rx="9" fill="' + c + '" stroke="' + k + '" stroke-width="4"/>' +
        '<ellipse cx="82" cy="182" rx="14" ry="7" fill="#1e5aa8"/><ellipse cx="118" cy="182" rx="14" ry="7" fill="#1e5aa8"/>' +
        tube('M64,120 Q44,124 42,146', 14, c, k) + tube('M136,120 Q156,124 158,146', 14, c, k) +
        '<path d="M66,112 L134,112 L128,160 L72,160 Z" fill="#fff" stroke="#9fb4cc" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M72,128 L128,128 M71,142 L129,142" stroke="#64b5f6" stroke-width="6"/>' +
        '<path d="M80,112 L100,130 L120,112 Z" fill="#1e5aa8"/><path d="M96,126 L100,138 L104,126 Z" fill="#e53935"/>' +
        '<g transform="translate(100,124) scale(0.78)">' +
        '<path d="M-70,-44 C-82,-104 -46,-138 0,-138 C46,-138 82,-104 70,-44 C60,-28 -60,-28 -70,-44 Z" fill="' + c + '" stroke="' + k + '" stroke-width="6"/>' +
        '<circle cx="-34" cy="-114" r="8" fill="#f8bbd0"/><circle cx="40" cy="-106" r="6" fill="#f8bbd0"/><g transform="translate(0,4)">' + face(-76) + '</g>' + sailor + '</g>');
    }
    // さいご：たこの ぼうしの 男の子
    var skin = '#ffe0c7', sk = '#c98f6b';
    return svg(shadow(56) +
      // あし・くつ
      '<rect x="78" y="150" width="18" height="28" rx="6" fill="' + skin + '" stroke="' + sk + '" stroke-width="3"/><rect x="104" y="150" width="18" height="28" rx="6" fill="' + skin + '" stroke="' + sk + '" stroke-width="3"/>' +
      '<path d="M72,176 Q72,168 88,168 Q98,168 98,178 Z M102,178 Q102,168 112,168 Q128,168 128,176 Z" fill="#1e5aa8" stroke="#123a70" stroke-width="3"/>' +
      // はんズボン
      '<path d="M72,138 L128,138 L130,158 L104,158 L100,150 L96,158 L70,158 Z" fill="#1e5aa8" stroke="#123a70" stroke-width="3" stroke-linejoin="round"/>' +
      // うで
      tube('M70,108 Q54,118 54,138', 12, skin, sk) + tube('M130,108 Q148,112 156,96', 12, skin, sk) +
      '<path d="M62,104 L76,100 L74,118 L60,118 Z M138,104 L124,100 L126,118 L140,116 Z" fill="#fff" stroke="#9fb4cc" stroke-width="3"/>' +
      // ふく（セーラー）
      '<path d="M68,100 L132,100 L130,142 L70,142 Z" fill="#fff" stroke="#9fb4cc" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M70,120 L130,120 M70,132 L130,132" stroke="#64b5f6" stroke-width="5"/>' +
      '<path d="M78,100 L100,120 L122,100 Z" fill="#1e5aa8"/><path d="M95,116 L100,130 L105,116 Z" fill="#e53935"/>' +
      // かお
      '<ellipse cx="100" cy="70" rx="40" ry="36" fill="' + skin + '" stroke="' + sk + '" stroke-width="4"/>' +
      '<ellipse cx="86" cy="74" rx="6" ry="8" fill="#333"/><ellipse cx="114" cy="74" rx="6" ry="8" fill="#333"/><circle cx="88" cy="71" r="2.5" fill="#fff"/><circle cx="116" cy="71" r="2.5" fill="#fff"/>' +
      '<ellipse cx="74" cy="86" rx="7" ry="4.5" fill="#ffab91" opacity="0.8"/><ellipse cx="126" cy="86" rx="7" ry="4.5" fill="#ffab91" opacity="0.8"/>' +
      '<path d="M92,88 Q100,96 108,88" stroke="#333" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      // かみ
      '<path d="M62,64 Q66,40 86,44 Q80,54 94,50 Q90,58 104,52 Q104,60 118,54 Q130,52 138,64 Q130,58 126,60" fill="#6d4c41" stroke="#4e342e" stroke-width="3"/>' +
      // たこの ぼうし
      '<path d="M54,56 C52,18 80,4 100,4 C120,4 148,18 146,56 Q100,44 54,56 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<circle cx="82" cy="20" r="5" fill="#f8bbd0"/><circle cx="122" cy="26" r="4" fill="#f8bbd0"/>' +
      '<ellipse cx="88" cy="36" rx="6" ry="7" fill="#fff"/><ellipse cx="112" cy="36" rx="6" ry="7" fill="#fff"/><circle cx="89" cy="37" r="3.5" fill="#333"/><circle cx="113" cy="37" r="3.5" fill="#333"/>' +
      tube('M56,54 Q46,62 50,72 Q54,78 46,82', 8, c, k) + tube('M144,54 Q154,62 150,72 Q146,78 154,82', 8, c, k) +
      sparkle(30, 40, 8, '#81d4fa') + sparkle(172, 140, 6, '#81d4fa'));
  };

  // シルエット（さいごの すがたを かくす）
  function silhouette(s) {
    return s.replace(/fill="[^"]*"/g, function (m) { return m === 'fill="none"' ? m : 'fill="#6f6a80"'; })
            .replace(/stroke="(?!none)[^"]*"/g, 'stroke="#6f6a80"')
            .replace('<ellipse cx="100" cy="188"', '<ellipse opacity="0.4" cx="100" cy="188"');
  }
  return { draw: A, silhouette: silhouette, H: { svg: svg, shadow: shadow, tube: tube, flame: flame, sparkle: sparkle, fit: fit } };
})();

// かっこいい 版で うわがき（ぷにまる・ぽっか・もりりん の おとな/さいご、きらら の さいご）
(function (ART, H) {
  var svg = H.svg, shadow = H.shadow, tube = H.tube, flame = H.flame, sparkle = H.sparkle, fit = H.fit;
  function eye(x, y, r, iris, angle) {
    // きりっとした 目（かわいさを のこす ハイライトつき）
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r * 1.1 + '" ry="' + r + '" fill="#fff"/>' +
      '<ellipse cx="' + (x + r * 0.25) + '" cy="' + y + '" rx="' + r * 0.6 + '" ry="' + r * 0.85 + '" fill="' + iris + '"/>' +
      '<ellipse cx="' + (x + r * 0.3) + '" cy="' + y + '" rx="' + r * 0.28 + '" ry="' + r * 0.6 + '" fill="#111"/>' +
      '<circle cx="' + (x + r * 0.45) + '" cy="' + (y - r * 0.4) + '" r="' + r * 0.25 + '" fill="#fff"/>';
  }

  // ---------- ぷにまる ----------
  var oldPuni = ART.draw.puni;
  ART.draw.puni = function (st) {
    var c = '#6cc3ef', k = '#1f4f73', belly = '#e3f6ff', fin = '#3c9fd6';
    if (st < 3) return oldPuni(st);
    if (st === 3) {
      // こどもの すいりゅう（あたまが 大きい ちびりゅう）
      return svg(shadow(66) + fit(
        tube('M96,124 C70,150 92,176 128,170 C160,164 178,150 186,126', 24, c, k) +
        '<path d="M96,124 C70,150 92,176 128,170 C160,164 178,150 186,126" stroke="' + belly + '" stroke-width="8" fill="none" stroke-dasharray="7 4" stroke-linecap="round"/>' +
        '<path d="M182,128 Q196,104 200,116 Q198,134 188,140 Z" fill="' + fin + '" stroke="' + k + '" stroke-width="4"/>' +
        '<path d="M132,166 l6,-16 l8,14 Z M158,156 l8,-14 l6,14 Z" fill="' + fin + '" stroke="' + k + '" stroke-width="3"/>' +
        tube('M104,140 L92,156', 10, c, k) + tube('M124,142 L132,158', 10, c, k) +
        '<path d="M70,62 Q48,52 40,70 Q56,70 62,82 Z M146,52 Q170,40 178,58 Q162,60 156,72 Z" fill="' + fin + '" stroke="' + k + '" stroke-width="4"/>' +
        '<path d="M84,44 Q72,20 80,8 Q86,26 98,38 Z M124,40 Q138,18 132,6 Q124,22 112,34 Z" fill="#fff3c4" stroke="#a88a4a" stroke-width="4"/>' +
        '<path d="M66,88 C62,56 84,38 110,38 C140,38 160,58 162,80 C170,86 176,96 170,106 C160,118 130,124 104,122 C82,120 68,108 66,88 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<path d="M120,104 C138,104 160,102 170,100 C168,110 150,116 128,116 Z" fill="' + belly + '"/>' +
        eye(96, 78, 11, '#1e88e5') + eye(132, 76, 11, '#1e88e5') +
        '<path d="M82,62 L104,66 M146,60 L124,66" stroke="' + k + '" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="160" cy="92" r="2.5" fill="' + k + '"/><path d="M120,104 Q136,112 152,104" stroke="' + k + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="84" cy="98" rx="8" ry="5" fill="#ff9fb5" opacity="0.6"/>', 0.9, 14));
    }
    // さいご：すいりゅう（よこむき）
    var body = 'M118,64 C96,92 110,116 136,124 C170,134 172,166 132,170 C96,174 60,160 40,170 C24,178 20,190 34,192';
    return svg(shadow(84) + fit(
      '<path d="M20,60 Q30,40 50,48 Q36,52 34,66 Z" fill="#bfe8ff" opacity="0.8"/><circle cx="24" cy="120" r="5" fill="#bfe8ff"/><circle cx="186" cy="130" r="4" fill="#bfe8ff"/>' +
      // せびれ（からだの うしろ）
      '<path d="M104,96 l-18,-6 l12,-10 Z M112,118 l-16,4 l8,-14 Z M150,128 l10,-16 l6,14 Z M170,154 l16,-6 l-6,14 Z M110,172 l4,16 l-14,-6 Z M70,166 l-6,16 l-8,-12 Z" fill="' + fin + '" stroke="' + k + '" stroke-width="3"/>' +
      tube(body, 26, c, k) +
      '<path d="' + body + '" stroke="' + belly + '" stroke-width="9" fill="none" stroke-dasharray="8 3"/>' +
      '<path d="M30,188 Q10,176 4,190 Q14,196 28,198 Z" fill="' + fin + '" stroke="' + k + '" stroke-width="3"/>' +
      // まえあし
      tube('M112,104 L92,116 L84,112', 8, c, k) + '<path d="M82,108 l-6,-2 M82,112 l-7,2 M84,116 l-4,5" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/>' +
      // たてがみ
      '<path d="M124,40 Q96,24 82,40 Q98,40 102,48 Q80,50 74,70 Q94,60 106,66 Q92,76 96,96 Q108,78 122,74 Z" fill="' + fin + '" stroke="' + k + '" stroke-width="4" stroke-linejoin="round"/>' +
      // つの
      '<path d="M132,30 Q112,8 92,6 Q110,18 122,36 Z M146,28 Q136,6 120,-2 Q132,14 136,32 Z" fill="#fff3c4" stroke="#a88a4a" stroke-width="3.5" stroke-linejoin="round"/>' +
      // あたま
      '<path d="M118,46 C122,28 148,22 170,30 C184,36 194,44 196,54 C186,62 162,64 144,64 C126,64 114,58 118,46 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M140,64 C158,68 182,66 194,58 C192,70 174,78 154,78 C144,78 136,72 140,64 Z" fill="' + belly + '" stroke="' + k + '" stroke-width="4"/>' +
      '<path d="M160,64 l3,6 l3,-6 M172,63 l3,6 l3,-6 M184,61 l2,5 l3,-5" fill="#fff" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="188" cy="44" r="2.5" fill="' + k + '"/>' +
      '<path d="M190,50 Q200,70 186,84 Q178,92 188,100" stroke="#3c9fd6" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M128,52 Q120,60 128,64" stroke="' + fin + '" stroke-width="5" fill="none"/>' +
      eye(152, 42, 9, '#1565c0') +
      '<path d="M138,32 Q152,26 166,34" stroke="' + k + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      sparkle(176, 12, 8, '#bfe8ff') + sparkle(56, 120, 7, '#bfe8ff'), 0.92, 10));
  };

  // ---------- ぽっか ----------
  var oldPokka = ART.draw.pokka;
  ART.draw.pokka = function (st) {
    var c = '#ff7043', k = '#7f1d00', belly = '#ffd8a8', dark = '#d84315';
    if (st < 3) return oldPokka(st);
    if (st === 3) {
      // ちびティラノ（あたまが 大きい）
      return svg(shadow(70) + fit(
        '<path d="M64,150 C44,150 24,140 12,122 C26,152 48,168 72,168 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' + flame(14, 124, 1, -70) +
        '<ellipse cx="74" cy="176" rx="14" ry="12" fill="' + dark + '" stroke="' + k + '" stroke-width="4"/>' +
        '<ellipse cx="88" cy="146" rx="38" ry="32" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<ellipse cx="100" cy="154" rx="20" ry="20" fill="' + belly + '"/>' +
        '<ellipse cx="102" cy="178" rx="16" ry="11" fill="' + c + '" stroke="' + k + '" stroke-width="4"/><path d="M110,184 l6,2 M104,186 l4,3" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
        tube('M114,138 Q124,140 126,148', 7, c, k) +
        flame(80, 72, 1.1, -40) + flame(96, 56, 1.3, -20) + flame(118, 50, 1.3, 0) + flame(70, 104, 1, -60) +
        '<path d="M74,96 C70,64 98,48 126,50 C154,52 176,68 180,88 C184,104 172,118 146,120 C118,122 80,118 74,96 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<path d="M118,108 C140,110 166,108 178,98 C178,110 164,120 144,121 C130,122 120,118 118,108 Z" fill="' + belly + '"/>' +
        '<path d="M98,74 l6,-4 l4,4 M108,66 l6,-3 l3,4" stroke="' + dark + '" stroke-width="3" fill="none"/>' +
        eye(110, 86, 11, '#e65100') + eye(144, 84, 10, '#e65100') +
        '<path d="M96,70 L120,76 M156,70 L136,76" stroke="' + k + '" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="172" cy="88" r="2.5" fill="' + k + '"/><path d="M124,106 Q146,114 168,104" stroke="' + k + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
        '<path d="M156,107 l3,6 l3,-6 Z" fill="#fff"/>', 0.88, 16));
    }
    // さいご：ほのおの ティラノ
    return svg(shadow(84) + fit(
      // おくの あし
      '<path d="M70,128 C60,140 60,160 70,170 L66,184 L88,184 L84,168 C90,156 88,140 84,132 Z" fill="' + dark + '" stroke="' + k + '" stroke-width="4" stroke-linejoin="round"/>' +
      // しっぽ
      '<path d="M84,104 C60,100 34,108 6,88 C26,122 54,136 86,138 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M40,108 l6,-6 M56,110 l6,-7 M24,100 l5,-5" stroke="' + dark + '" stroke-width="4" stroke-linecap="round"/>' +
      flame(8, 92, 1.3, -80) + flame(30, 100, 1, -70) +
      // からだ
      '<path d="M78,100 C94,82 128,78 146,90 C162,100 160,128 140,140 C120,150 90,148 76,134 C66,124 66,108 78,100 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<path d="M98,142 C120,148 140,138 150,118 C154,106 150,98 148,96 C144,112 128,132 100,138 Z" fill="' + belly + '"/>' +
      '<path d="M96,92 l4,-8 M110,88 l3,-9 M124,86 l2,-9 M86,100 l2,-8" stroke="' + dark + '" stroke-width="4" stroke-linecap="round"/>' +
      flame(84, 92, 1.3, -40) + flame(102, 82, 1.4, -20) + flame(122, 78, 1.4, -5) +
      // てまえの あし
      '<path d="M84,120 C110,116 118,136 110,152 L118,176 L124,184 L92,186 L96,176 L92,156 C78,150 74,130 84,120 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M120,184 l6,-4 M110,186 l5,-5 M100,186 l4,-6" stroke="#fff8e1" stroke-width="3" stroke-linecap="round"/>' +
      // うで
      tube('M146,112 Q156,116 158,126', 7, c, k) + '<path d="M158,128 l4,4 M155,129 l1,5" stroke="#fff8e1" stroke-width="2.5" stroke-linecap="round"/>' +
      // くび
      '<path d="M132,92 C136,72 146,60 160,56 L172,74 C160,80 156,94 152,106 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M152,104 C156,92 162,80 170,72 L176,74 C168,84 162,96 158,108 Z" fill="' + belly + '"/>' +
      flame(140, 64, 1.3, -10) + flame(150, 46, 1.3, 0) +
      // あたま
      '<path d="M140,46 C144,28 170,22 190,32 C198,36 200,48 196,56 L162,64 C150,66 138,60 140,46 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M148,62 L194,56 C198,62 192,72 180,74 L156,76 C148,76 146,68 148,62 Z" fill="' + belly + '" stroke="' + k + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M160,62 l3,6 l3,-6 M170,61 l3,6 l3,-6 M180,60 l3,6 l3,-6 M188,59 l2,5 l2,-5" fill="#fff" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="192" cy="40" r="2.5" fill="' + k + '"/>' +
      '<path d="M166,32 l5,-4 M176,30 l5,-4" stroke="' + dark + '" stroke-width="3" stroke-linecap="round"/>' +
      eye(162, 44, 8.5, '#ff6f00') +
      '<path d="M148,34 Q162,30 176,38" stroke="' + k + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      sparkle(40, 50, 8, '#ffb300') + sparkle(180, 120, 6, '#ffb300'), 0.9, 12));
  };

  // ---------- もりりん ----------
  var oldMori = ART.draw.moririn;
  function plate(x, y, r, s, back) {
    return '<g transform="translate(' + x + ',' + y + ') rotate(' + r + ') scale(' + s + ')"><path d="M-10,0 Q-20,-26 0,-46 Q20,-26 10,0 Z" fill="' + (back ? '#2e7d32' : '#43a047') + '" stroke="#1b5e20" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M0,-4 L0,-40 M0,-14 L-8,-22 M0,-24 L8,-32 M0,-20 L8,-26" stroke="#a5d6a7" stroke-width="2" fill="none"/></g>';
  }
  ART.draw.moririn = function (st) {
    var c = '#8bc34a', k = '#33691e', belly = '#dcedc8', dark = '#689f38';
    if (st < 3) return oldMori(st);
    var flower = function (x, y, s) { return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><circle cx="0" cy="-9" r="7" fill="#fff"/><circle cx="9" cy="0" r="7" fill="#fff"/><circle cx="0" cy="9" r="7" fill="#fff"/><circle cx="-9" cy="0" r="7" fill="#fff"/><circle cx="0" cy="0" r="6" fill="#ffd54f"/></g>'; };
    if (st === 3) {
      // ちびステゴ（ひだりむき）
      return svg(shadow(74) +
        '<path d="M150,140 Q178,138 190,112 Q188,150 152,158 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<path d="M184,116 l4,-14 l6,12 Z M188,128 l12,-8 l-2,14 Z" fill="#fff8e1" stroke="#8d6e63" stroke-width="3"/>' +
        plate(84, 112, -35, 0.7, 1) + plate(112, 104, 0, 0.85, 1) + plate(140, 112, 35, 0.7, 1) +
        plate(98, 108, -15, 0.8) + plate(126, 106, 15, 0.8) +
        '<rect x="88" y="150" width="18" height="30" rx="8" fill="' + dark + '" stroke="' + k + '" stroke-width="4"/><rect x="134" y="150" width="18" height="30" rx="8" fill="' + dark + '" stroke="' + k + '" stroke-width="4"/>' +
        '<ellipse cx="114" cy="142" rx="52" ry="34" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<ellipse cx="112" cy="160" rx="36" ry="10" fill="' + belly + '"/>' +
        '<circle cx="126" cy="130" r="4" fill="' + dark + '"/><circle cx="140" cy="140" r="3" fill="' + dark + '"/><circle cx="110" cy="126" r="3" fill="' + dark + '"/>' +
        '<rect x="76" y="156" width="20" height="28" rx="8" fill="' + c + '" stroke="' + k + '" stroke-width="4"/><rect x="122" y="156" width="20" height="28" rx="8" fill="' + c + '" stroke="' + k + '" stroke-width="4"/>' +
        '<path d="M20,112 C18,86 40,74 60,76 C84,78 96,96 90,116 C86,130 70,138 50,138 C30,138 22,128 20,112 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
        '<path d="M20,116 C30,124 46,126 58,124 C52,134 30,136 22,128 Z" fill="' + belly + '"/>' +
        eye(46, 100, 10, '#558b2f') + eye(74, 100, 10, '#558b2f') +
        '<circle cx="26" cy="108" r="2" fill="' + k + '"/><path d="M36,118 Q48,124 60,118" stroke="' + k + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="84" cy="114" rx="6" ry="4" fill="#ff9fb5" opacity="0.7"/>' + flower(70, 78, 0.7));
    }
    // さいご：もりの ステゴ（ひだりむき）
    return svg(shadow(90) + fit(
      // しっぽ
      '<path d="M164,124 C182,122 194,108 198,90 C198,120 188,140 166,146 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M192,96 l2,-20 l8,16 Z M196,110 l14,-12 l-4,18 Z M186,92 l-6,-18 l12,8 Z" fill="#fff8e1" stroke="#8d6e63" stroke-width="3" stroke-linejoin="round"/>' +
      // おくの いた
      plate(66, 104, -45, 1, 1) + plate(92, 86, -20, 1.25, 1) + plate(120, 82, 5, 1.3, 1) + plate(146, 92, 30, 1.1, 1) + plate(166, 110, 55, 0.85, 1) +
      // おくの あし
      '<path d="M58,136 L56,180 L76,180 L78,140 Z M138,132 L136,180 L156,180 L160,136 Z" fill="' + dark + '" stroke="' + k + '" stroke-width="4" stroke-linejoin="round"/>' +
      // からだ
      '<path d="M36,136 C44,100 84,82 116,82 C150,82 174,104 172,130 C170,148 150,152 130,152 L60,152 C44,152 34,146 36,136 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5"/>' +
      '<path d="M50,146 C80,156 140,156 166,140 C160,150 140,154 120,154 L64,154 Z" fill="' + belly + '"/>' +
      '<circle cx="110" cy="104" r="4" fill="' + dark + '"/><circle cx="128" cy="112" r="3.5" fill="' + dark + '"/><circle cx="92" cy="112" r="3.5" fill="' + dark + '"/><circle cx="146" cy="120" r="3" fill="' + dark + '"/><circle cx="76" cy="122" r="3" fill="' + dark + '"/>' +
      // てまえの いた
      plate(78, 96, -32, 1.15) + plate(106, 84, -6, 1.4) + plate(134, 86, 18, 1.25) + plate(158, 100, 44, 0.95) +
      // てまえの あし
      '<path d="M72,140 C66,150 68,170 70,180 L94,180 C94,168 96,152 92,142 Z M148,136 C142,150 144,170 146,180 L170,180 C170,166 170,150 166,136 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M72,180 l0,6 M80,180 l0,6 M88,180 l0,6 M148,180 l0,6 M156,180 l0,6 M164,180 l0,6" stroke="#fff8e1" stroke-width="4" stroke-linecap="round"/>' +
      // くび・あたま
      tube('M50,128 Q32,128 24,140', 22, c, k) +
      '<path d="M2,148 C2,132 16,126 30,130 C42,134 44,148 36,156 C28,162 12,162 4,158 Z" fill="' + c + '" stroke="' + k + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M2,150 C8,156 20,158 30,156 C24,162 10,162 4,158 Z" fill="' + belly + '"/>' +
      eye(20, 142, 6.5, '#558b2f') + '<path d="M12,134 Q20,130 28,134" stroke="' + k + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="5" cy="146" r="1.8" fill="' + k + '"/>' +
      flower(36, 126, 0.65) +
      '<circle cx="40" cy="40" r="5" fill="#c5e1a5"/><circle cx="176" cy="40" r="4" fill="#c5e1a5"/>' + sparkle(186, 60, 7, '#c5e1a5'), 0.95, 2));
  };

  // ---------- きらら（スラッとした ヒーローロボ） ----------
  var oldKirara = ART.draw.kirara;
  ART.draw.kirara = function (st) {
    if (st < 4) return oldKirara(st);
    var g = '#ffca28', gk = '#b27d00', w = '#fff8e1', m = '#2b2f45', mk = '#10121e', cy = '#4fe3ff';
    function blade(ang, len, wid) {
      return '<g transform="translate(100,78) rotate(' + ang + ')">' +
        '<path d="M0,-' + wid + ' L' + len + ',-' + (wid * 0.6) + ' L' + (len + 14) + ',0 L' + len + ',' + (wid * 0.6) + ' L0,' + wid + ' Z" fill="' + g + '" stroke="' + gk + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M8,0 L' + (len + 6) + ',0" stroke="' + cy + '" stroke-width="2.5"/></g>';
    }
    return svg(shadow(56) +
      // つばさ（ほしの ひかりの ような 6まい）
      blade(-150, 70, 8) + blade(-170, 76, 8) + blade(-128, 58, 7) +
      blade(-30, 70, 8) + blade(-10, 76, 8) + blade(-52, 58, 7) +
      '<circle cx="100" cy="78" r="16" fill="' + m + '" stroke="' + mk + '" stroke-width="3"/>' +
      // あし
      '<path d="M86,124 L78,150 L82,156 L92,154 L96,126 Z M114,124 L122,150 L118,156 L108,154 L104,126 Z" fill="' + m + '" stroke="' + mk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M76,148 L94,146 L92,180 L80,182 L72,162 Z M124,148 L106,146 L108,180 L120,182 L128,162 Z" fill="' + w + '" stroke="' + gk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M78,150 L88,152 L84,160 Z M122,150 L112,152 L116,160 Z" fill="' + g + '"/>' +
      '<path d="M70,182 L96,180 L98,188 L66,190 Z M130,182 L104,180 L102,188 L134,190 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="3" stroke-linejoin="round"/>' +
      // こし
      '<path d="M84,112 L116,112 L120,126 L100,132 L80,126 Z" fill="' + m + '" stroke="' + mk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M78,118 L88,118 L86,140 L74,132 Z M122,118 L112,118 L114,140 L126,132 Z" fill="' + w + '" stroke="' + gk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M96,120 L104,120 L102,134 L98,134 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="2"/>' +
      // おなか
      '<path d="M88,98 L112,98 L110,114 L90,114 Z" fill="' + m + '" stroke="' + mk + '" stroke-width="3"/><path d="M92,104 L108,104 M92,109 L108,109" stroke="#4a5070" stroke-width="2"/>' +
      // うで
      '<path d="M62,74 L54,100 L60,104 L70,80 Z M138,74 L146,100 L140,104 L130,80 Z" fill="' + m + '" stroke="' + mk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M52,98 L64,100 L62,124 L50,122 Z M148,98 L136,100 L138,124 L150,122 Z" fill="' + w + '" stroke="' + gk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M52,104 L44,118 L50,120 Z M148,104 L156,118 L150,120 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="50" y="122" width="13" height="11" rx="3" fill="' + m + '" stroke="' + mk + '" stroke-width="2.5"/><rect x="137" y="122" width="13" height="11" rx="3" fill="' + m + '" stroke="' + mk + '" stroke-width="2.5"/>' +
      // むね
      '<path d="M76,70 L124,70 L120,92 L112,100 L88,100 L80,92 Z" fill="' + w + '" stroke="' + gk + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M100,74 L103,82 L111,82 L105,87 L107,95 L100,90 L93,95 L95,87 L89,82 L97,82 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M80,74 L92,74 L88,88 L82,88 Z M120,74 L108,74 L112,88 L118,88 Z" fill="' + cy + '" opacity="0.85"/>' +
      // かた
      '<path d="M78,66 L58,64 L50,78 L56,88 L72,84 Z M122,66 L142,64 L150,78 L144,88 L128,84 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M56,70 L70,70 M144,70 L130,70" stroke="' + w + '" stroke-width="2.5"/>' +
      // あたま
      '<path d="M90,40 L110,40 L114,56 L108,66 L92,66 L86,56 Z" fill="' + w + '" stroke="' + gk + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M90,50 L110,50 L108,56 L92,56 Z" fill="' + mk + '"/>' +
      '<path d="M92,52 L98,54 M108,52 L102,54" stroke="' + cy + '" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M96,60 L104,60 L102,64 L98,64 Z" fill="' + m + '"/>' +
      '<path d="M100,24 L103,32 L111,32 L105,37 L107,45 L100,40 L93,45 L95,37 L89,32 L97,32 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M88,44 L78,30 L90,40 Z M112,44 L122,30 L110,40 Z" fill="' + g + '" stroke="' + gk + '" stroke-width="2" stroke-linejoin="round"/>' +
      sparkle(26, 150, 8, cy) + sparkle(176, 150, 7, '#fff59d') + sparkle(100, 10, 6, '#fff59d'));
  };
})(ART, ART.H);

// =====================================================================
//  おしゃれアイテムを、キャラの 形に あわせて つける
//  anchors: { head:[x, y, 大きさ, かたむき], face:[...], neck:[...] }（つけない場所は なし）
// =====================================================================
var WEAR_REF = { head: -118, face: -76, neck: -32 };
function wearOn(svgText, wear, anchors) {
  if (!wear || !anchors) return svgText;
  var o = '', order = ['neck', 'face', 'head'];
  for (var i = 0; i < order.length; i++) {
    var slot = order[i], a = anchors[slot], item = wear[slot] && findAccessory(wear[slot]);
    if (!a || !item) continue;
    o += '<g transform="translate(' + a[0] + ',' + a[1] + ') rotate(' + (a[3] || 0) + ') scale(' + a[2] + ') translate(0,' + (-WEAR_REF[slot]) + ')">' + item.svg + '</g>';
  }
  var k = svgText.lastIndexOf('</svg>');
  return svgText.slice(0, k) + o + svgText.slice(k);
}
// まるい からだの ときの 場所（sc = 大きさ、dy = 上に ずらす りょう）
function blobAnchors(sc, dy, top, face) {
  var base = 186 - (dy || 0);
  return { head: [100, base + (top || -118) * sc, sc], face: [100, base + (face || -76) * sc, sc], neck: [100, base - 32 * sc, sc] };
}
function fitPt(x, y, sc, dy) { return [100 + sc * (x - 100), 100 + sc * (y - 100 + dy)]; }
function A3(p, s, r) { return [p[0], p[1], s, r || 0]; }

// さいごの すがたを かくす（シルエット）
function charaSilhouette(svgText) {
  return svgText.replace(/fill="[^"]*"/g, function (m) { return m === 'fill="none"' ? m : 'fill="#6f6a80"'; })
    .replace(/stroke="(?!none)[^"]*"/g, 'stroke="#6f6a80"');
}

// みんなに 共通の セリフ
var BASE_LINES = {
  correct: ['やったね！', 'すごい！', 'せいかい！', 'その ちょうし！', 'ぷにっ♪', 'かっこいい！'],
  wrong:   ['ドンマイ！', 'おしい！', 'つぎは できるよ！', 'いっしょに がんばろ！'],
  tap:     ['ぷにぷに♪', 'きょうも がんばろう！', 'けいさん だいすき！', 'なでてくれて ありがと！', 'いっしょに あそぼ！'],
  great:   ['きみは てんさい！', 'うれしいな〜！', 'さすが だね！'],
  ok:      ['がんばったね！', 'また いっしょに やろう！', 'すこしずつ できてるよ！'],
  evolve:  ['しんか したよ！ ありがとう！', 'おおきく なったよ！'],
  levelup: ['レベル アップ！', 'また つよく なったよ！'],
  egg:     ['……コトコト', '（なにか うまれそう！）', '（たまごが ゆれた！）']
};
function linesWith(own) {
  var o = {};
  for (var k in BASE_LINES) o[k] = BASE_LINES[k].slice();
  for (var j in own) o[j] = o[j].concat(own[j]);
  return o;
}
var NEEDS = [0, 100, 1500, 5000, 12000];
function stagesOf(titles) {
  var s = [];
  for (var i = 0; i < titles.length; i++) s.push({ need: NEEDS[i], title: titles[i] });
  return s;
}
function makeDraw(id, anchors) {
  return function (stage, wear) { return wearOn(ART.draw[id](stage), stage ? wear : null, anchors(stage)); };
}

var CHARACTERS = [
  {
    // まえの 版から いる ぷにまる（いまは かえない。もっている子だけ 出ます）
    id: 'puni', name: 'ぷにまる', kind: 'はじめての ぷにまる', color: '#8fd3f4', price: -1,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'おとな', 'キング']),
    draw: function (stage, wear) { return drawPuni(stage, this.color, wear); },
    voice: [0, 950, 820, 680, 560], voiceRate: [1, 1.22, 1.12, 1.03, 0.94],
    lines: linesWith({})
  },
  {
    id: 'puniryu', name: 'ぷにまる', kind: 'みずの こ', color: '#8fd3f4', price: 0,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'ちびりゅう', 'すいりゅう']),
    draw: makeDraw('puni', function (st) {
      if (st <= 2) return blobAnchors([0, 0.62, 0.78][st]);
      if (st === 3) return { head: A3(fitPt(110, 44, 0.9, 14), 0.6), face: A3(fitPt(114, 78, 0.9, 14), 0.68), neck: A3(fitPt(112, 122, 0.9, 14), 0.55) };
      return { head: A3(fitPt(150, 30, 0.92, 10), 0.45, 10), neck: A3(fitPt(118, 84, 0.92, 10), 0.4, 30) };
    }),
    voice: [0, 950, 820, 680, 560], voiceRate: [1, 1.22, 1.12, 1.03, 0.94],
    lines: linesWith({ tap: ['およぐの きもちいい！', 'みずの なかは すずしいよ'] })
  },
  {
    id: 'pokka', name: 'ぽっか', kind: 'ほのおの こ', color: '#ff8a65', price: 500,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'ちびティラノ', 'ほのおの おうじゃ']),
    draw: makeDraw('pokka', function (st) {
      if (st <= 2) return blobAnchors([0, 0.62, 0.8][st]);
      if (st === 3) return { head: A3(fitPt(124, 56, 0.88, 16), 0.55, 6), face: A3(fitPt(127, 86, 0.88, 16), 0.62), neck: A3(fitPt(118, 124, 0.88, 16), 0.55) };
      return { head: A3(fitPt(168, 32, 0.9, 12), 0.42, 8), neck: A3(fitPt(152, 88, 0.9, 12), 0.38, -30) };
    }),
    voice: [0, 900, 760, 620, 480], voiceRate: [1, 1.15, 1.05, 0.97, 0.86],
    lines: linesWith({ tap: ['もえてきた〜！', 'ガオー！', 'あつい きもちだよ！'] })
  },
  {
    id: 'moririn', name: 'もりりん', kind: 'はっぱの こ', color: '#9ccc65', price: 500,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'ちびステゴ', 'もりの まもりがみ']),
    draw: makeDraw('moririn', function (st) {
      if (st <= 2) return blobAnchors([0, 0.62, 0.8][st]);
      if (st === 3) return { head: [56, 82, 0.5, -10], face: [60, 100, 0.58], neck: [66, 134, 0.45] };
      return { head: A3(fitPt(22, 132, 0.95, 2), 0.3, -15), neck: A3(fitPt(42, 132, 0.95, 2), 0.3, 40) };
    }),
    voice: [0, 880, 760, 640, 540], voiceRate: [1, 1.12, 1.04, 0.98, 0.92],
    lines: linesWith({ tap: ['のんびり いこう〜', 'おひさま きもちいい', 'はっぱ ふわふわ'] })
  },
  {
    id: 'kirara', name: 'きらら', kind: 'おほしさまの こ', color: '#ffd54f', price: 500,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'おとな', 'スター ナイト']),
    draw: makeDraw('kirara', function (st) {
      if (st <= 3) return blobAnchors([0, 0.62, 0.8, 0.92][st], 0, -150);
      return { head: [100, 42, 0.36], face: [100, 53, 0.36], neck: [100, 70, 0.5] };
    }),
    voice: [0, 1050, 950, 860, 600], voiceRate: [1, 1.3, 1.22, 1.15, 0.9],
    lines: linesWith({ tap: ['キラーン！', 'ほしに ねがいを！', 'ピカピカ ひかるよ'] })
  },
  {
    id: 'fuwarin', name: 'ふわりん', kind: 'おばけの こ', color: '#c9c4f2', price: 500,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'ねこみみ おばけ', 'ねこの おばけ']),
    draw: makeDraw('fuwarin', function (st) {
      if (st <= 3) return blobAnchors([0, 0.62, 0.8, 0.92][st], 14, -124);
      return { head: [100, 34, 0.62], face: [100, 74, 0.92], neck: [100, 124, 0.7] };
    }),
    voice: [0, 1100, 1020, 960, 920], voiceRate: [1, 1.3, 1.25, 1.2, 1.18],
    lines: linesWith({ tap: ['ふわ〜', 'おどろいた？', 'いっしょに いてね'] })
  },
  {
    id: 'takocchi', name: 'たこっち', kind: 'うみの こ', color: '#f48fb1', price: 500,
    stages: stagesOf(['たまご', 'あかちゃん', 'こども', 'うみの こども', 'たこぼうしの おとこのこ']),
    draw: makeDraw('takocchi', function (st) {
      if (st <= 2) return blobAnchors([0, 0.62, 0.8][st], 0, -132, -72);
      if (st === 3) return { head: [100, 34, 0.75], face: [100, 68, 0.78], neck: [100, 112, 0.6] };
      return { head: [100, 18, 0.6], face: [100, 74, 0.58], neck: [100, 104, 0.55] };
    }),
    voice: [0, 1000, 900, 820, 760], voiceRate: [1, 1.2, 1.12, 1.06, 1.0],
    lines: linesWith({ tap: ['うみって ひろいね！', 'くねくね〜', 'およぐの だいすき！'] })
  }
  // ↓ 新しいキャラは ここに「 , { id: ... } 」の形で 書き足せます（ART.draw にも 絵を 足します）
];
