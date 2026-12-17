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
 *   voice  : 段階ごとの声の高さ（大きいほど高い声。たまごは 0）
 *   lines  : セリフ。場面ごとに、この中からランダムに1つ話します
 *            correct=正解 / wrong=まちがい / tap=さわったとき /
 *            great=結果がよかった / ok=結果がふつう / evolve=進化した / egg=たまごのとき
 */

/* ぷにまる の絵 */
function drawPuni(stage, color) {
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
  if (stage >= 2 && stage < 4) {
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
  if (stage === 4) {
    s += '<path d="M-36,-116 L-40,-160 L-18,-138 L0,-170 L18,-138 L40,-160 L36,-116 Z" fill="#ffd23f" stroke="#c99a00" stroke-width="4"/>';
    s += '<circle cx="0" cy="-146" r="6" fill="#ff5f7e"/>';
  }
  s += '</g>';
  // きらきら（さいごの段階）
  if (stage === 4) {
    s += '<path d="M28,40 l5,12 l12,5 l-12,5 l-5,12 l-5,-12 l-12,-5 l12,-5 Z" fill="#ffd23f"/>';
    s += '<path d="M168,60 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#ffd23f"/>';
  }
  s += '</svg>';
  return s;
}

var CHARACTERS = [
  {
    id: 'puni',
    name: 'ぷにまる',
    color: '#8fd3f4',
    stages: [
      { need: 0,   title: 'たまご' },
      { need: 30,  title: 'あかちゃん' },
      { need: 150, title: 'こども' },
      { need: 400, title: 'おとな' },
      { need: 800, title: 'キング' }
    ],
    draw: function (stage) { return drawPuni(stage, this.color); },
    voice: [0, 950, 820, 680, 560],
    lines: {
      correct: ['やったね！', 'すごい！', 'せいかい！', 'その ちょうし！', 'ぷにっ♪', 'かっこいい！'],
      wrong:   ['ドンマイ！', 'おしい！', 'つぎは できるよ！', 'いっしょに がんばろ！'],
      tap:     ['ぷにぷに♪', 'きょうも がんばろう！', 'けいさん だいすき！', 'なでてくれて ありがと！', 'いっしょに あそぼ！'],
      great:   ['きみは てんさい！', 'うれしいな〜！', 'さすが だね！'],
      ok:      ['がんばったね！', 'また いっしょに やろう！', 'すこしずつ できてるよ！'],
      evolve:  ['しんか したよ！ ありがとう！', 'おおきく なったよ！'],
      egg:     ['……コトコト', '（なにか うまれそう！）', '（たまごが ゆれた！）']
    }
  }
  // ↓ 新しいキャラはここに「 , { id: ... } 」の形で書き足せます
];
