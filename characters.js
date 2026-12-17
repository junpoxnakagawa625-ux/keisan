/*
 * キャラクターの設定ファイル
 *
 * キャラを増やすときは、下の CHARACTERS の中に
 * 同じ形でもう1つ { ... } を書き足します。
 *   id     : 英数字の名前（ほかと重ならないもの）
 *   name   : 画面に出る名前
 *   color  : からだの色
 *   stages : 育つ段階。need は「その段階になるのに必要なポイント」
 *   draw   : 絵をかく関数（段階の番号を受け取って SVG を返す）
 *   voice  : 段階ごとの声の高さ（録音した声がないときに使う、ぷにぷに声。たまごは 0）
 *   voiceRate : 段階ごとの、録音した声の速さと高さ（1 がふつう。大きいほど高く速い）
 *   lines  : セリフ。場面ごとに、この中からランダムに1つ話します
 *            correct=正解 / wrong=まちがい / tap=さわったとき /
 *            great=結果がよかった / ok=結果がふつう / evolve=進化した /
 *            levelup=レベルが上がった / egg=たまごのとき
 *            ※セリフを変えたり足したりしたら、声のファイル（voices.js）も作り直す必要があります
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

var CHARACTERS = [
  {
    id: 'puni',
    name: 'ぷにまる',
    color: '#8fd3f4',
    stages: [
      { need: 0,     title: 'たまご' },
      { need: 100,   title: 'あかちゃん' },
      { need: 1500,  title: 'こども' },
      { need: 5000,  title: 'おとな' },
      { need: 12000, title: 'キング' }
    ],
    draw: function (stage, wear) { return drawPuni(stage, this.color, wear); },
    voice: [0, 950, 820, 680, 560],
    voiceRate: [1, 1.22, 1.12, 1.03, 0.94],
    lines: {
      correct: ['やったね！', 'すごい！', 'せいかい！', 'その ちょうし！', 'ぷにっ♪', 'かっこいい！'],
      wrong:   ['ドンマイ！', 'おしい！', 'つぎは できるよ！', 'いっしょに がんばろ！'],
      tap:     ['ぷにぷに♪', 'きょうも がんばろう！', 'けいさん だいすき！', 'なでてくれて ありがと！', 'いっしょに あそぼ！'],
      great:   ['きみは てんさい！', 'うれしいな〜！', 'さすが だね！'],
      ok:      ['がんばったね！', 'また いっしょに やろう！', 'すこしずつ できてるよ！'],
      evolve:  ['しんか したよ！ ありがとう！', 'おおきく なったよ！'],
      levelup: ['レベル アップ！', 'また つよく なったよ！'],
      egg:     ['……コトコト', '（なにか うまれそう！）', '（たまごが ゆれた！）']
    }
  }
  // ↓ 新しいキャラはここに「 , { id: ... } 」の形で書き足せます
];
