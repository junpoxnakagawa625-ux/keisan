/*
 * ぷにまるシューティング
 *   ゆびで キャラを うごかすと、じどうで たまを うちます。
 *   ぜんぶで 5ステージ。さいごに ボスが でてきます。
 *   ・アイテムで ぶきが かわる（れんしゃ・ワイド・レーザー・ホーミング、それぞれ 3だんかい）
 *   ・ゲージが たまると ひっさつわざ（キャラごとに ちがう）
 *   ・「きち」で ポイントを つかって ずっと つよく できる
 *   データは d.shoot、さいこう記録は まえと おなじ d.games.shoot に 入ります。
 */
(function () {
  'use strict';

  // ===== 設定（せってい） =====
  var COST = 30;                                  // 1回 あそぶのに つかう ポイント
  var STAGE_TIME = 52;                            // ボスが でるまでの 秒数
  var MAX_HEARTS = 9, MAX_BOMB = 5, MAX_LV = 3;
  var GAUGE = 28;                                 // ひっさつわざ 1回ぶんに ひつような てきの 数
  var LIMIT = { bullets: 70, shots: 70, parts: 70, enemies: 18 };   // 一度に でる 数（古い タブレットの ため）
  var MODES = {
    easy:   { name: 'やさしい', hearts: 5, hp: 0.65, speed: 0.72, shoot: 1.7, count: 0.7, drop: false },
    normal: { name: 'ふつう',   hearts: 3, hp: 1,    speed: 1,    shoot: 1,   count: 1,   drop: true }
  };
  var UPGRADES = [
    { id: 'heart',  name: 'ハート',       text: 'さいしょの ハートが ふえる',     price: [300, 800, 2000],              icon: '<path d="M50 88 C20 66 6 50 6 32 C6 18 18 8 30 8 C40 8 47 14 50 22 C53 14 60 8 70 8 C82 8 94 18 94 32 C94 50 80 66 50 88Z" fill="#ff5c8a"/>' },
    { id: 'atk',    name: 'こうげき力',   text: 'たまが つよく なる',             price: [200, 500, 1000, 2000, 3500],  icon: '<path d="M8 40 H46 V22 L94 50 L46 78 V60 H8 Z" fill="#ffa726" stroke="#e65100" stroke-width="5"/>' },
    { id: 'bomb',   name: 'ひっさつわざ', text: 'さいしょから もっている 数',     price: [300, 900, 2000],              icon: '<path d="M50 4 L62 36 L96 38 L69 59 L79 93 L50 73 L21 93 L31 59 L4 38 L38 36 Z" fill="#ba68c8" stroke="#6a1b9a" stroke-width="5"/>' },
    { id: 'friend', name: 'なかま',       text: 'いっしょに たたかう ミニほし',   price: [800, 2500],                   icon: '<circle cx="50" cy="50" r="36" fill="#4dd0e1" stroke="#00838f" stroke-width="6"/><circle cx="38" cy="46" r="6" fill="#123"/><circle cx="62" cy="46" r="6" fill="#123"/>' },
    { id: 'magnet', name: 'じしゃく',     text: 'アイテムが よってくる',          price: [400],                         icon: '<path d="M18 12 V50 A32 32 0 0 0 82 50 V12 H60 V50 A10 10 0 0 1 40 50 V12 Z" fill="#ef5350" stroke="#a02824" stroke-width="5"/><path d="M18 12 H40 V28 H18 Z M60 12 H82 V28 H60 Z" fill="#eceff1" stroke="#90a4ae" stroke-width="4"/>' }
  ];
  var WEAPONS = {
    rapid:  { name: 'れんしゃ',   color: '#ff9800' },
    wide:   { name: 'ワイド',     color: '#43a047' },
    laser:  { name: 'レーザー',   color: '#1e88e5' },
    homing: { name: 'ホーミング', color: '#d81b60' }
  };
  var WKEYS = ['rapid', 'wide', 'laser', 'homing'];

  // ===== 絵（え） =====
  function eyes(x1, x2, y, r) {
    return '<circle cx="' + x1 + '" cy="' + y + '" r="' + r + '" fill="#fff"/><circle cx="' + x2 + '" cy="' + y + '" r="' + r + '" fill="#fff"/>' +
      '<circle cx="' + (x1 - r * 0.3) + '" cy="' + y + '" r="' + r * 0.55 + '" fill="#222"/><circle cx="' + (x2 - r * 0.3) + '" cy="' + y + '" r="' + r * 0.55 + '" fill="#222"/>' +
      '<path d="M' + (x1 - r) + ' ' + (y - r * 1.5) + ' L' + (x1 + r) + ' ' + (y - r * 0.8) + ' M' + (x2 + r) + ' ' + (y - r * 1.5) + ' L' + (x2 - r) + ' ' + (y - r * 0.8) + '" stroke="#222" stroke-width="' + r * 0.45 + '" stroke-linecap="round"/>';
  }
  function g(fill, line, w) { return ' fill="' + fill + '" stroke="' + line + '" stroke-width="' + (w || 6) + '" stroke-linejoin="round"'; }

  // hp:かたさ r:あたりの 大きさ size:絵の 大きさ v:はやさ move:うごきかた shoot:うちかた
  var KINDS = {
    kumon:   { hp: 1,  r: 20, size: 56, v: 130, score: 10, move: 'straight', c: '#b0bec5', svg: '<path d="M40 140 a34 34 0 0 1 4 -66 a44 44 0 0 1 82 -14 a38 38 0 0 1 36 80 Z"' + g('#90a4ae', '#546e7a') + '/>' + eyes(80, 122, 100, 13) },
    bird:    { hp: 1,  r: 18, size: 56, v: 200, score: 15, move: 'swoop', c: '#ffcc80', svg: '<path d="M110 90 L186 40 L176 100 L196 118 L130 130 Z"' + g('#fb8c00', '#bf5600') + '/><ellipse cx="86" cy="108" rx="56" ry="40"' + g('#ffb74d', '#bf5600') + '/><path d="M36 104 L4 116 L38 126 Z"' + g('#ffee58', '#c79100') + '/>' + eyes(62, 92, 94, 11) },
    balloon: { hp: 5,  r: 26, size: 74, v: 110, score: 40, move: 'hover', shoot: 'aim', c: '#ef9a9a', svg: '<ellipse cx="100" cy="78" rx="62" ry="66"' + g('#ef5350', '#a02824') + '/><path d="M74 20 Q58 78 78 140 M126 20 Q142 78 122 140" stroke="#ffcdd2" stroke-width="10" fill="none"/><path d="M70 136 L80 164 M130 136 L120 164" stroke="#6d4c41" stroke-width="5"/><rect x="74" y="160" width="52" height="30" rx="5"' + g('#a1743f', '#5d3f1e') + '/>' + eyes(82, 118, 82, 12) },
    fish:    { hp: 1,  r: 18, size: 54, v: 170, score: 12, move: 'sine', c: '#80deea', svg: '<path d="M130 100 L190 54 L176 100 L190 146 Z"' + g('#ffa726', '#c25e00') + '/><path d="M10 104 Q50 48 104 58 Q142 70 150 100 Q142 130 104 144 Q50 154 10 104 Z"' + g('#ffca28', '#c25e00') + '/><path d="M100 60 Q84 100 100 142 M124 68 Q112 100 124 134" stroke="#ef6c00" stroke-width="9" fill="none"/>' + eyes(48, 72, 92, 11) },
    jelly:   { hp: 4,  r: 24, size: 70, v: 95,  score: 35, move: 'float', shoot: 'ring', c: '#e1bee7', svg: '<path d="M50 112 Q40 150 54 184 M84 116 Q94 152 80 192 M118 116 Q106 152 122 192 M150 112 Q162 150 146 184" stroke="#ce93d8" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M26 118 Q26 18 100 18 Q174 18 174 118 Q150 104 136 120 Q118 104 100 120 Q82 104 64 120 Q50 104 26 118 Z"' + g('#ba68c8', '#7b1fa2') + '/>' + eyes(76, 122, 78, 13) },
    puffer:  { hp: 7,  r: 28, size: 78, v: 80,  score: 50, move: 'straight', death: 'ring', c: '#fff59d', svg: '<path d="M100 6 L112 34 L148 20 L146 54 L184 56 L166 88 L196 108 L164 122 L178 160 L142 154 L128 190 L104 166 L76 192 L66 158 L28 164 L40 128 L4 114 L34 92 L14 58 L52 56 L54 20 L86 36 Z"' + g('#d4a017', '#8a6400') + '/><circle cx="100" cy="104" r="62" fill="#ffd54f"/><ellipse cx="96" cy="140" rx="36" ry="20" fill="#fff8e1"/>' + eyes(72, 118, 92, 14) + '<circle cx="86" cy="130" r="9" fill="#5d4037"/>' },
    bat:     { hp: 2,  r: 19, size: 62, v: 220, score: 20, move: 'swoop', c: '#ffab91', svg: '<path d="M100 96 L30 40 L36 84 L4 100 L44 124 L70 122 Z M100 96 L170 40 L164 84 L196 100 L156 124 L130 122 Z"' + g('#d84315', '#7f1d00') + '/><circle cx="100" cy="112" r="44"' + g('#ff7043', '#7f1d00') + '/><path d="M80 74 Q86 34 100 56 Q116 24 120 74 Z"' + g('#ffca28', '#e65100', 4) + '/>' + eyes(82, 114, 108, 12) },
    rock:    { hp: 4,  r: 26, size: 68, v: 210, score: 25, move: 'straight', spin: 2.5, c: '#bcaaa4', svg: '<path d="M60 14 L128 8 L178 50 L192 112 L150 176 L82 190 L24 152 L8 86 Z"' + g('#6d4c41', '#3e2723') + '/><path d="M70 40 L96 84 L64 122 L92 160 M96 84 L150 76 M124 176 L116 124" stroke="#ff7043" stroke-width="10" fill="none" stroke-linecap="round"/>' },
    turtle:  { hp: 6,  r: 26, size: 76, v: 60,  score: 45, move: 'ground', shoot: 'aim', c: '#ffcc80', svg: '<path d="M50 160 h30 v26 h-30 Z M126 160 h30 v26 h-30 Z"' + g('#8d6e63', '#4e342e') + '/><ellipse cx="30" cy="132" rx="28" ry="24"' + g('#a1887f', '#4e342e') + '/><path d="M34 160 Q34 66 104 66 Q180 66 182 160 Z"' + g('#5d4037', '#3e2723') + '/><path d="M84 72 L96 30 L112 52 L124 24 L134 76 Z"' + g('#ff7043', '#bf360c', 5) + '/><path d="M60 140 L84 96 L128 96 L154 140" stroke="#ff7043" stroke-width="9" fill="none"/>' + eyes(20, 42, 126, 8) },
    ufo:     { hp: 3,  r: 23, size: 68, v: 150, score: 25, move: 'sine', shoot: 'aim', c: '#b2ff59', svg: '<path d="M56 96 Q56 34 100 34 Q144 34 144 96 Z"' + g('#b3e5fc', '#4a6572') + '/><circle cx="100" cy="76" r="24" fill="#76ff03"/><circle cx="90" cy="74" r="6" fill="#123"/><circle cx="108" cy="74" r="6" fill="#123"/><ellipse cx="100" cy="116" rx="92" ry="34"' + g('#90a4ae', '#4a6572') + '/><circle cx="44" cy="118" r="9" fill="#ffeb3b"/><circle cx="100" cy="128" r="9" fill="#ffeb3b"/><circle cx="156" cy="118" r="9" fill="#ffeb3b"/>' },
    meteor:  { hp: 4,  r: 24, size: 84, v: 340, score: 30, move: 'dive', c: '#ffcc80', svg: '<path d="M70 58 L196 40 L150 82 L198 100 L150 120 L194 160 L70 142 Z" fill="#ff7043"/><path d="M80 76 L166 84 L130 100 L164 118 L80 126 Z" fill="#ffd54f"/><circle cx="64" cy="100" r="52"' + g('#8d6e63', '#4e342e') + '/><circle cx="46" cy="80" r="11" fill="#6d4c41"/><circle cx="82" cy="122" r="14" fill="#6d4c41"/><circle cx="44" cy="122" r="7" fill="#6d4c41"/>' },
    sat:     { hp: 9,  r: 28, size: 88, v: 120, score: 60, move: 'hover', shoot: 'fan', c: '#90caf9', svg: '<path d="M6 60 H58 V140 H6 Z M142 60 H194 V140 H142 Z"' + g('#1e88e5', '#0d3c75') + '/><path d="M32 60 V140 M6 100 H58 M168 60 V140 M142 100 H194" stroke="#90caf9" stroke-width="5"/><rect x="58" y="48" width="84" height="104" rx="16"' + g('#cfd8dc', '#546e7a') + '/><path d="M100 48 V18" stroke="#546e7a" stroke-width="7"/><circle cx="100" cy="16" r="10" fill="#ef5350"/><circle cx="96" cy="100" r="26" fill="#263238"/><circle cx="92" cy="100" r="13" fill="#ff1744"/>' },
    ghost:   { hp: 4,  r: 22, size: 66, v: 165, score: 30, move: 'sine', fade: true, c: '#d1c4e9', svg: '<path d="M30 178 V92 Q30 16 100 16 Q170 16 170 92 V178 L146 156 L122 184 L100 158 L78 184 L54 156 Z"' + g('#9575cd', '#4527a0') + '/>' + eyes(74, 118, 86, 15) + '<path d="M70 128 Q96 152 124 128 Z" fill="#311b92"/>' },
    knight:  { hp: 14, r: 32, size: 92, v: 65,  score: 80, move: 'straight', shoot: 'fan', c: '#b0bec5', svg: '<path d="M96 24 Q150 4 172 40 L128 54 Z"' + g('#e53935', '#8e1b1b', 5) + '/><path d="M44 178 L52 104 H150 L160 178 Z"' + g('#607d8b', '#263238') + '/><path d="M48 104 V72 Q50 26 100 26 Q150 26 152 72 V104 Z"' + g('#90a4ae', '#263238') + '/><path d="M42 72 H112 V90 H42 Z" fill="#111"/><circle cx="62" cy="81" r="7" fill="#ff1744"/><circle cx="90" cy="81" r="7" fill="#ff1744"/><path d="M6 60 L20 48 L34 60 V188 H6 Z"' + g('#cfd8dc', '#455a64') + '/>' },
    book:    { hp: 7,  r: 26, size: 76, v: 120, score: 55, move: 'hover', shoot: 'triple', c: '#ce93d8', svg: '<path d="M100 40 Q56 14 10 34 V160 Q56 140 100 168 Q144 140 190 160 V34 Q144 14 100 40 Z"' + g('#6a1b9a', '#2c0a45') + '/><path d="M100 52 Q60 30 24 46 V144 Q62 130 100 152 Q138 130 176 144 V46 Q140 30 100 52 Z" fill="#fff3e0"/><path d="M100 52 V152" stroke="#2c0a45" stroke-width="5"/>' + eyes(64, 136, 88, 15) },
    capsule: { hp: 3,  r: 24, size: 62, v: 105, score: 30, move: 'sine', item: true, c: '#fff59d', svg: '<path d="M150 70 L196 44 L186 96 Z M150 130 L196 156 L186 104 Z"' + g('#b0bec5', '#546e7a') + '/><rect x="14" y="54" width="150" height="92" rx="46"' + g('#ffee58', '#c79100') + '/><rect x="70" y="54" width="38" height="92" fill="#fff"/><path d="M89 72 L95 91 L113 91 L99 102 L104 121 L89 110 L74 121 L79 102 L65 91 L83 91 Z" fill="#ff9800"/>' }
  };

  var STAGES = [
    { name: 'あおぞら', kinds: ['kumon', 'bird', 'balloon'], song: 'fly', every: 3.3, icon: '#64b5f6',
      boss: { name: 'ストームイーグル', hp: 300, size: 230, r: 66, c: '#ffd54f', calm: ['fan', 'dash'], mad: ['fan', 'rain', 'dash'],
        svg: '<path d="M96 84 L150 4 L158 52 L198 34 L178 88 L198 104 L120 128 Z"' + g('#37474f', '#102027') + '/><path d="M130 118 L196 134 L176 150 L190 172 L120 146 Z"' + g('#546e7a', '#102027') + '/><ellipse cx="94" cy="112" rx="58" ry="42"' + g('#455a64', '#102027') + '/><path d="M20 82 Q30 36 74 44 Q104 54 98 94 Q70 116 34 108 Z"' + g('#eceff1', '#78909c') + '/><path d="M30 80 L0 96 Q8 112 34 106 Z"' + g('#ffb300', '#8d5b00') + '/><circle cx="54" cy="74" r="12" fill="#ffeb3b"/><circle cx="50" cy="74" r="6" fill="#111"/><path d="M34 56 L70 66" stroke="#102027" stroke-width="8" stroke-linecap="round"/><path d="M78 150 L66 180 M78 150 L82 184 M104 152 L98 184 M104 152 L116 180" stroke="#ffb300" stroke-width="8" stroke-linecap="round"/><path d="M116 60 L104 84 L118 82 L108 106" stroke="#ffeb3b" stroke-width="7" fill="none"/>' } },
    { name: 'ふかい うみ', kinds: ['fish', 'jelly', 'puffer'], song: 'fly', every: 3.1, icon: '#26a69a',
      boss: { name: 'ギガアンコウ', hp: 440, size: 240, r: 72, c: '#80deea', calm: ['ring', 'summon'], mad: ['ring', 'burst', 'wall'],
        svg: '<path d="M150 90 L198 46 L186 104 L198 160 L148 128 Z"' + g('#00695c', '#00251f') + '/><path d="M16 118 Q20 38 98 40 Q160 46 166 108 Q160 174 92 176 Q36 172 16 118 Z"' + g('#00897b', '#00251f') + '/><path d="M12 104 Q60 92 108 128 Q70 170 30 150 Q8 130 12 104 Z" fill="#1b0b12"/><path d="M16 104 L28 126 L38 102 L50 124 L62 106 L74 128 L86 114 L96 128" fill="#fff"/><path d="M28 150 L36 132 L46 154 L58 134 L68 156 L80 136 L88 150" fill="#fff"/><circle cx="84" cy="74" r="17" fill="#ffeb3b"/><circle cx="78" cy="74" r="8" fill="#111"/><path d="M62 50 L104 60" stroke="#00251f" stroke-width="9" stroke-linecap="round"/><path d="M100 42 Q80 -6 34 18" stroke="#00251f" stroke-width="7" fill="none"/><circle cx="30" cy="24" r="16" fill="#fff59d" stroke="#ffd600" stroke-width="6"/><path d="M120 134 L150 156 L122 160 Z"' + g('#4db6ac', '#00251f', 4) + '/>' } },
    { name: 'もえる かざん', kinds: ['bat', 'rock', 'turtle'], song: 'dark', every: 2.9, icon: '#ef5350',
      boss: { name: 'マグマゴーレム', hp: 580, size: 250, r: 74, c: '#ff8a65', calm: ['rain', 'burst'], mad: ['rain', 'laser', 'fan'],
        svg: '<path d="M52 70 L144 62 L166 120 L146 178 L58 178 L40 122 Z"' + g('#5d4037', '#1f0f0a') + '/><path d="M4 82 L40 66 L52 108 L38 156 L6 150 Z M160 62 L192 84 L196 146 L166 156 L150 104 Z"' + g('#6d4c41', '#1f0f0a') + '/><path d="M58 18 L122 12 L138 58 L108 80 L64 78 L48 50 Z"' + g('#6d4c41', '#1f0f0a') + '/><path d="M62 40 L88 48 L64 56 Z M122 36 L98 46 L122 54 Z" fill="#ffeb3b"/><path d="M70 66 L82 60 L94 68 L108 60" stroke="#ff7043" stroke-width="7" fill="none"/><path d="M96 90 L76 116 L104 126 L84 170 M104 126 L138 114 M20 90 L26 118 L14 138 M176 88 L172 116 L186 134" stroke="#ff7043" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="100" cy="112" r="15" fill="#ffca28"/>' } },
    { name: 'うちゅう', kinds: ['ufo', 'meteor', 'sat'], song: 'fly', every: 2.7, icon: '#5c6bc0',
      boss: { name: 'メカようさい ゼロ', hp: 720, size: 260, r: 78, c: '#90caf9', calm: ['laser', 'fan'], mad: ['laser', 'spiral', 'summon'],
        svg: '<path d="M72 44 L150 8 L186 40 L140 70 Z M72 156 L150 192 L186 160 L140 130 Z"' + g('#455a64', '#0f171b') + '/><path d="M20 100 L62 42 H152 L190 100 L152 158 H62 Z"' + g('#78909c', '#0f171b') + '/><path d="M62 42 L84 100 L62 158 M152 42 L132 100 L152 158" stroke="#37474f" stroke-width="6" fill="none"/><path d="M0 88 H46 V112 H0 Z"' + g('#37474f', '#0f171b') + '/><circle cx="106" cy="100" r="34"' + g('#263238', '#0f171b') + '/><circle cx="104" cy="100" r="21" fill="#ff1744"/><circle cx="97" cy="93" r="7" fill="#ffcdd2"/><circle cx="160" cy="80" r="7" fill="#76ff03"/><circle cx="166" cy="100" r="7" fill="#76ff03"/><circle cx="160" cy="120" r="7" fill="#76ff03"/><path d="M190 86 L200 100 L190 114 Z" fill="#4fc3f7"/>' } },
    { name: 'やみの おしろ', kinds: ['ghost', 'book', 'knight'], song: 'dark', every: 2.7, icon: '#7e57c2',
      boss: { name: 'シャドウキング', hp: 880, size: 270, r: 74, c: '#ce93d8', calm: ['spiral', 'wall'], mad: ['spiral', 'laser', 'ring', 'dash'],
        svg: '<path d="M54 92 L6 196 L52 178 L82 198 L112 178 L148 198 L166 174 L198 188 L146 88 Z"' + g('#311b92', '#0d0533') + '/><path d="M66 100 L100 184 L134 100 Z" fill="#4a148c"/><circle cx="100" cy="82" r="42"' + g('#1a0f3d', '#0d0533') + '/><path d="M70 72 L94 84 L72 92 Z M128 72 L106 84 L128 92 Z" fill="#ff1744"/><path d="M78 104 L86 98 L94 105 L102 98 L110 105 L120 98" stroke="#e1bee7" stroke-width="5" fill="none"/><path d="M58 52 L48 6 L74 28 L100 0 L126 28 L152 6 L142 52 Z"' + g('#ffd54f', '#a06800') + '/><circle cx="100" cy="36" r="9" fill="#e040fb"/><path d="M30 108 Q8 98 14 74 M172 108 Q192 98 186 74" stroke="#7e57c2" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="14" cy="66" r="13" fill="#e040fb"/><circle cx="186" cy="66" r="13" fill="#e040fb"/>' } }
  ];

  // ひっさつわざ
  var SKILLS = {
    puni:     { name: 'ぷにぷに ウェーブ', type: 'wave',  c: '#4fc3f7' },
    puniryu:  { name: 'アクア ウェーブ',   type: 'wave',  c: '#29b6f6' },
    pokka:    { name: 'メガ ファイヤー',   type: 'fire',  c: '#ff7043' },
    moririn:  { name: 'はっぱの あらし',   type: 'leaf',  c: '#8bc34a' },
    kirara:   { name: 'スター ビーム',     type: 'beam',  c: '#ffd54f' },
    fuwarin:  { name: 'おばけ パレード',   type: 'ghost', c: '#b39ddb' },
    takocchi: { name: 'うずしお クラッシュ', type: 'whirl', c: '#f06292' }
  };
  function skill() { return SKILLS[APP.data().current] || SKILLS.puniryu; }

  // ===== 音楽（クエストと おなじ しくみ。音の ファイルは つかわない） =====
  var SONGS = {
    fly: { bpm: 152, vol: 0.03, type: 'square',
      lead: 'G4 - C5 - E5 - D5 C5 D5 - G4 - - - A4 B4 C5 - E5 - G5 - F5 E5 D5 - - - - . G4 A4 ' +
            'C5 - F5 - A5 - G5 F5 E5 - C5 - - - D5 E5 F5 - E5 - D5 - C5 B4 C5 - - - - . D5 E5',
      bass: 'C3 C3 G2 C3 C3 C3 G2 C3 G2 G2 D3 G2 G2 G2 D3 G2 A2 A2 E3 A2 A2 A2 E3 A2 G2 G2 D3 G2 G2 G2 D3 G2 ' +
            'F2 F2 C3 F2 F2 F2 C3 F2 C3 C3 G2 C3 C3 C3 G2 C3 D3 D3 A2 D3 G2 G2 D3 G2 C3 C3 G2 C3 C3 C3 G2 C3' },
    dark: { bpm: 146, vol: 0.03, type: 'square',
      lead: 'A4 . A4 C5 - B4 A4 - E5 - - D5 C5 - B4 - A4 . A4 C5 - D5 E5 - F5 - E5 D5 E5 - - - ' +
            'F5 - E5 - D5 - C5 - D5 - C5 - B4 - G4 - A4 - C5 - B4 - G#4 - A4 - - - - . E4 G#4',
      bass: 'A2 A2 E3 A2 A2 A2 E3 A2 A2 A2 E3 A2 G2 G2 D3 G2 A2 A2 E3 A2 A2 A2 E3 A2 F2 F2 C3 F2 E2 E2 B2 E2 ' +
            'D3 D3 A2 D3 D3 D3 A2 D3 G2 G2 D3 G2 G2 G2 D3 G2 F2 F2 C3 F2 E2 E2 B2 E2 A2 A2 E3 A2 A2 A2 E2 E2' },
    boss: { bpm: 176, vol: 0.032, type: 'sawtooth',
      lead: 'D5 D5 . D5 F5 - D5 - G#5 - G5 F5 D5 - C5 - D5 D5 . D5 F5 - G5 - A5 - G#5 - G5 - F5 - ' +
            'A#5 - A5 - G5 - F5 - E5 - F5 - G5 - E5 - F5 - E5 D5 C#5 - E5 - D5 - . D5 F5 E5 D5 C5',
      bass: 'D3 D3 D3 D3 D3 D3 D3 D3 G#2 G#2 G2 G2 G2 G2 C3 C3 D3 D3 D3 D3 D3 D3 D3 D3 A2 A2 A2 A2 A2 A2 C3 C3 ' +
            'A#2 A#2 A#2 A#2 A#2 A#2 F2 F2 C3 C3 C3 C3 C3 C3 G2 G2 A2 A2 A2 A2 A2 A2 A2 A2 D3 D3 D3 D3 D3 D3 C3 C3' }
  };
  var MUSIC = (function () {
    var ctx = null, out = null, timer = null, song = null, name = '', step = 0, nextT = 0;
    var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    function freq(t) { var s = t.charAt(1) === '#' ? 1 : 0; return 440 * Math.pow(2, (SEMI[t.charAt(0)] + s + (+t.charAt(1 + s) + 1) * 12 - 69) / 12); }
    function tone(f, to, t, len, type, vol) {
      var o = ctx.createOscillator(), v = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
      v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(v); v.connect(out); o.start(t); o.stop(t + len + 0.02);
    }
    function note(list, i, t, len, type, vol) {
      var k = list[i % list.length], n = 1;
      if (k === '-' || k === '.') return;
      while (n < 8 && list[(i + n) % list.length] === '-') n++;
      tone(freq(k), 0, t, len * n * 0.92, type, vol);
    }
    function tick() {
      if (!song || !out) return;
      try {
        var len = 30 / song.bpm;
        if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
        while (nextT < ctx.currentTime + 0.4) {
          note(song.L, step, nextT, len, song.type, song.vol);
          note(song.B, step, nextT, len, 'triangle', song.vol * 2);
          if (step % 4 === 0) tone(130, 45, nextT, 0.11, 'sine', song.vol * 3.4);     // ドラム
          nextT += len; step++;
        }
      } catch (e) {}
    }
    function halt() { clearInterval(timer); timer = null; if (out) { try { out.disconnect(); } catch (e) {} out = null; } }
    function begin() {
      halt();
      if (!song || !SOUND.isOn() || document.hidden) return;
      try {
        if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); }
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
        out = ctx.createGain(); out.connect(ctx.destination);
        nextT = ctx.currentTime + 0.1;
        timer = setInterval(tick, 150);
      } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) halt(); else begin(); }, false);
    return {
      play: function (n) {
        if (n === name) return;
        name = n; song = SONGS[n]; step = 0;
        if (!song.L) { song.L = song.lead.split(' '); song.B = song.bass.split(' '); }
        begin();
      },
      stop: function () { name = ''; song = null; halt(); if (ctx && ctx.suspend) { try { ctx.suspend(); } catch (e) {} } }
    };
  })();

  // ===== じゅんび =====
  var W = 800, H = 450;
  var area = null, cv = null, loop = null, keyFn = null, S = null, game = null, timers = [];
  var pics = {}, layers = null, ready = null, slow = 0, quality = 1, lastSfx = 0;

  function $(id) { return document.getElementById(id); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  function near(a, b, r) { var dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy < r * r; }
  function later(fn, ms) { timers.push(setTimeout(function () { if (area) fn(); }, ms)); }
  function sfx(f, to, d, type, v) { var t = Date.now(); if (t - lastSfx < 50) return; lastSfx = t; SOUND.beep(f, to, d, type, v); }

  function save() {
    var d = APP.data();
    if (!d.shoot) d.shoot = { open: 0, mode: APP.grade() === '4' ? 'normal' : 'easy', up: {}, clear: 0 };
    return d.shoot;
  }
  function up(id) { return save().up[id] || 0; }

  // SVG を 小さい キャンバスに かいておく（2まいめは あたった ときの 白い絵）
  function sprite(svg, size, flip) {
    var px = Math.round(size * 1.4), a = document.createElement('canvas'), b = document.createElement('canvas');
    a.width = a.height = b.width = b.height = px;
    var img = GAMES.kit.svgImage(svg);
    img.onload = function () {
      try {
        var c = a.getContext('2d');
        if (flip) { c.translate(px, 0); c.scale(-1, 1); }
        c.drawImage(img, 0, 0, px, px);
        c = b.getContext('2d');
        c.drawImage(a, 0, 0);
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(0, 0, px, px);
      } catch (e) {}
    };
    return { a: a, b: b, size: size };
  }
  function box(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">' + inner + '</svg>'; }
  function dot(size, paint) { var a = document.createElement('canvas'); a.width = a.height = size * 2; var c = a.getContext('2d'); c.scale(2, 2); paint(c, size / 2); return { a: a, b: a, size: size }; }
  function ball(size, core, edge) {
    return dot(size, function (c, r) { c.fillStyle = edge; c.beginPath(); c.arc(r, r, r - 0.5, 0, 7); c.fill(); c.fillStyle = core; c.beginPath(); c.arc(r, r, r * 0.58, 0, 7); c.fill(); });
  }
  function loadPics(stage) {
    var st = STAGES[stage], id = APP.data().current;
    if (!pics.me) {
      pics.me = sprite(APP.charaSvg(), 74, id === 'moririn' && APP.stage() >= 3);
      pics.shot = ball(16, '#fffde7', '#ff9800'); pics.wide = ball(15, '#f1f8e9', '#43a047'); pics.homing = ball(16, '#fff', '#d81b60'); pics.mini = ball(11, '#fff', '#00acc1');
      pics.bullet = dot(18, function (c, r) { c.fillStyle = '#fff'; c.beginPath(); c.arc(r, r, r - 0.5, 0, 7); c.fill(); c.fillStyle = '#d500f9'; c.beginPath(); c.arc(r, r, r - 2.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(r, r, r * 0.36, 0, 7); c.fill(); });
      pics.friend = sprite(box('<path d="M100 10 L122 72 L188 74 L136 114 L154 178 L100 140 L46 178 L64 114 L12 74 L78 72 Z"' + g('#4dd0e1', '#00838f', 8) + '/><circle cx="82" cy="96" r="8" fill="#123"/><circle cx="118" cy="96" r="8" fill="#123"/>'), 30);
      WKEYS.forEach(function (k) {
        pics['i-' + k] = dot(38, function (c, r) {
          c.fillStyle = '#fff'; c.beginPath(); c.arc(r, r, r - 0.5, 0, 7); c.fill();
          c.fillStyle = WEAPONS[k].color; c.beginPath(); c.arc(r, r, r - 3.5, 0, 7); c.fill();
          c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath();
          if (k === 'rapid') { c.moveTo(11, 13); c.lineTo(27, 13); c.moveTo(11, 19); c.lineTo(27, 19); c.moveTo(11, 25); c.lineTo(27, 25); }
          else if (k === 'wide') { c.moveTo(11, 19); c.lineTo(27, 10); c.moveTo(11, 19); c.lineTo(28, 19); c.moveTo(11, 19); c.lineTo(27, 28); }
          else if (k === 'laser') { c.lineWidth = 7; c.moveTo(11, 19); c.lineTo(27, 19); }
          else { c.arc(19, 19, 8, 0, 6.3); c.moveTo(19, 19); c.lineTo(19, 19.1); }
          c.stroke();
        });
      });
      pics['i-heart'] = sprite(box('<circle cx="100" cy="100" r="96" fill="#fff"/><path d="M100 164 C52 128 34 104 34 76 C34 54 52 42 68 42 C84 42 95 50 100 62 C105 50 116 42 132 42 C148 42 166 54 166 76 C166 104 148 128 100 164Z" fill="#ff5c8a"/>'), 38);
      pics['i-barrier'] = sprite(box('<circle cx="100" cy="100" r="96" fill="#fff"/><path d="M100 28 L160 50 V100 Q156 146 100 174 Q44 146 40 100 V50 Z"' + g('#4fc3f7', '#0277bd', 8) + '/>'), 38);
      pics['i-friend'] = sprite(box('<circle cx="100" cy="100" r="96" fill="#fff"/><path d="M100 34 L118 84 L170 86 L128 118 L142 168 L100 138 L58 168 L72 118 L30 86 L82 84 Z"' + g('#4dd0e1', '#00838f', 7) + '/>'), 38);
      pics.leaf = sprite(box('<path d="M20 180 Q0 40 180 20 Q190 180 20 180 Z"' + g('#8bc34a', '#33691e', 8) + '/><path d="M24 176 L140 60" stroke="#33691e" stroke-width="8"/>'), 44);
      pics.spook = sprite(box('<path d="M30 180 V96 A70 76 0 0 1 170 96 V180 L136 156 L100 184 L64 156 Z"' + g('#fff', '#9575cd', 8) + '/><circle cx="82" cy="96" r="11" fill="#4527a0"/><circle cx="126" cy="96" r="11" fill="#4527a0"/><path d="M80 126 Q104 146 128 126 Z" fill="#ff8a9e"/>'), 62);
      pics.starry = sprite(box('<path d="M100 10 L126 72 L192 78 L142 122 L158 188 L100 152 L42 188 L58 122 L8 78 L74 72 Z"' + g('#ffeb3b', '#ff8f00', 8) + '/>'), 46);
      pics.capsule = sprite(box(KINDS.capsule.svg), KINDS.capsule.size);
    }
    st.kinds.forEach(function (k) { if (!pics[k]) pics[k] = sprite(box(KINDS[k].svg), KINDS[k].size); });
    pics['boss' + stage] = pics['boss' + stage] || sprite(box(st.boss.svg), st.boss.size);
  }

  // ----- 背景（はいけい）：3まいの 絵を ちがう はやさで ながす -----
  function paintLayers(stage) {
    var seed = 7 + stage * 31;
    function r(a, b) { seed = (seed * 16807) % 2147483647; return a + (seed % 1000) / 1000 * (b - a); }
    function make(paint) {
      var a = document.createElement('canvas'); a.width = W; a.height = H;
      var c = a.getContext('2d');
      paint(c); return a;
    }
    // はしが つながるように、左右にも おなじ ものを かく
    function wrap(c, x, fn) { for (var k = -1; k <= 1; k++) { c.save(); c.translate(x + k * W, 0); fn(); c.restore(); } }
    function sky(cols) { return make(function (c) { var l = c.createLinearGradient(0, 0, 0, H); cols.forEach(function (q, i) { l.addColorStop(i / (cols.length - 1), q); }); c.fillStyle = l; c.fillRect(0, 0, W, H); extra(c); }); }
    function circle(c, x, y, rad, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); }
    function stars(c, n) { for (var i = 0; i < n; i++) circle(c, r(0, W), r(0, H), r(0.7, 1.9), i % 4 ? '#fff' : '#ffe082'); }
    function clouds(n, s, alpha) { var col = '#fff'; return make(function (c) { for (var i = 0; i < n; i++) (function (x, y, q) { wrap(c, x, function () { circle(c, 0, y, 26 * q, col); circle(c, 30 * q, y - 12 * q, 32 * q, col); circle(c, 66 * q, y, 25 * q, col); c.fillStyle = col; c.fillRect(0, y, 66 * q, 25 * q); }); })(i * W / n + r(0, 60), r(40, H - 40), s * r(0.8, 1.3)); c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,' + alpha + ')'; c.fillRect(0, 0, W, H); }); }
    function peaks(n, h1, h2, col, tip) {
      return make(function (c) { for (var i = 0; i < n; i++) (function (x, h, w) { wrap(c, x, function () {
        c.fillStyle = col; c.beginPath(); c.moveTo(-w, H); c.lineTo(-w * 0.16, H - h); c.lineTo(w * 0.16, H - h); c.lineTo(w, H); c.fill();
        if (tip) { c.fillStyle = tip; c.beginPath(); c.moveTo(-w * 0.16, H - h); c.lineTo(w * 0.16, H - h); c.lineTo(w * 0.2, H - h * 0.72); c.lineTo(0.04 * w, H - h * 0.84); c.lineTo(-w * 0.12, H - h * 0.64); c.fill(); }
      }); })(i * W / n + r(0, 40), r(h1, h2), W / n * r(0.6, 0.95)); });
    }
    var extra = function () {};
    if (stage === 0) {
      extra = function (c) { circle(c, W * 0.8, 84, 60, 'rgba(255,255,255,0.35)'); circle(c, W * 0.8, 84, 38, '#fff59d'); };
      return [sky(['#4fa8ea', '#a9dbfb', '#fdf1d6']), clouds(4, 0.7, 0.5), clouds(3, 1.25, 0.85)];
    }
    if (stage === 1) {
      extra = function (c) { c.fillStyle = 'rgba(255,255,255,0.09)'; for (var i = 0; i < 4; i++) { var x = W * (0.12 + i * 0.25); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 50, 0); c.lineTo(x - 60, H); c.lineTo(x - 170, H); c.fill(); } };
      return [sky(['#2aa6c9', '#12678f', '#0a3357']), peaks(4, 50, 120, 'rgba(8,46,76,0.75)'),
        make(function (c) { for (var i = 0; i < 9; i++) (function (x, h, k) { wrap(c, x, function () {
          if (k) { c.strokeStyle = '#1f9d73'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, H + 6); c.quadraticCurveTo(-22, H - h * 0.5, 6, H - h); c.stroke(); }
          else { c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2; c.beginPath(); c.arc(0, H - h * 3, 7, 0, 7); c.stroke(); }
        }); })(i * W / 9, r(40, 105), i % 3); })];
    }
    if (stage === 2) return [sky(['#2b0f1a', '#7a2417', '#f07a2e']), peaks(3, 170, 250, '#4a1a16', '#ffb300'), peaks(7, 24, 62, '#1f0b0b')];
    if (stage === 3) {
      extra = function (c) { stars(c, 90); };
      return [sky(['#070a25', '#171a4e', '#33205e']),
        make(function (c) { wrap(c, W * 0.25, function () { circle(c, 0, H * 0.3, 46, '#e39a5b'); circle(c, -12, H * 0.27, 12, '#c97f42'); c.strokeStyle = '#f5d3a6'; c.lineWidth = 7; c.beginPath(); c.moveTo(-82, H * 0.3 + 16); c.quadraticCurveTo(0, H * 0.3 + 40, 82, H * 0.3 - 18); c.stroke(); }); wrap(c, W * 0.75, function () { circle(c, 0, H * 0.72, 30, '#4a90c2'); circle(c, 8, H * 0.7, 11, '#7bc47f'); }); }),
        make(function (c) { for (var i = 0; i < 22; i++) circle(c, r(4, W - 4), r(0, H), r(1.4, 2.8), '#cfd8ff'); })];
    }
    extra = function (c) { stars(c, 40); circle(c, W * 0.76, 96, 48, '#f3e5b5'); circle(c, W * 0.76 + 18, 84, 42, '#26134a'); };
    return [sky(['#120726', '#2f1658', '#5b2a78']),
      make(function (c) { for (var i = 0; i < 5; i++) (function (x, h) { wrap(c, x, function () {
        c.fillStyle = '#1e0e3d'; c.fillRect(-26, H - h, 52, h); c.beginPath(); c.moveTo(-34, H - h); c.lineTo(0, H - h - 56); c.lineTo(34, H - h); c.fill();
        c.fillStyle = '#ffca28'; c.fillRect(-7, H - h + 24, 14, 22);
      }); })(i * W / 5 + 40, r(90, 220)); }),
      make(function (c) { for (var x = 0; x < W; x += 80) { c.fillStyle = '#0d0520'; c.fillRect(x, H - 26, 80, 26); c.fillRect(x + 6, H - 42, 38, 18); } })];
  }

  // ===== メニュー（ステージえらび・きち） =====
  function showMenu() {
    stopPlay();
    MUSIC.stop();
    if (game) game.confirmQuit = null;
    var d = save(), best = (APP.data().games || {}).shoot || 0;
    if (d.pick === undefined || d.pick > d.open) d.pick = Math.min(d.open, STAGES.length - 1);
    var h = '<div class="st-menu"><div class="st-left"><div class="st-top"><div class="st-me">' + APP.charaSvg() + '</div><div class="st-info"><div class="st-skill">ひっさつわざ</div><div class="st-skname">' + skill().name + '</div>' +
      '<div class="st-best">さいこう ' + best + ' てん</div></div></div><div class="st-modes">';
    for (var m in MODES) h += '<button class="st-mode' + (d.mode === m ? ' on' : '') + '" data-mode="' + m + '">' + MODES[m].name + '</button>';
    h += '</div><div class="st-stages">';
    STAGES.forEach(function (s, i) {
      var ok = i <= d.open;
      h += '<button class="st-stage' + (d.pick === i ? ' on' : '') + (ok ? '' : ' lock') + '" data-st="' + i + '"><i style="background:' + (ok ? s.icon : '#b9ae9c') + '">' + (ok ? i + 1 : '？') + '</i><span>' + (ok ? s.name : 'まだ ひみつ') + '</span>' + (i < d.clear ? '<b>★</b>' : '') + '</button>';
    });
    h += '</div><button class="st-go" id="st-go">しゅつげき！ <small>★' + COST + '</small></button></div>' +
      '<div class="st-base"><div class="st-title">きち <small>ずっと つよく なるよ</small></div><div class="st-ups">';
    UPGRADES.forEach(function (u) {
      var lv = up(u.id), max = u.price.length, dots = '';
      for (var i = 0; i < max; i++) dots += '<b' + (i < lv ? ' class="on"' : '') + '></b>';
      h += '<button class="st-up' + (lv >= max ? ' max' : '') + '" data-up="' + u.id + '"><span class="st-ic"><svg viewBox="0 0 100 100">' + u.icon + '</svg></span><span class="st-tx"><strong>' + u.name + '</strong><small>' + u.text + '</small><span class="st-dots">' + dots + '</span></span><span class="st-pr">' + (lv >= max ? 'さいだい' : '★' + u.price[lv]) + '</span></button>';
    });
    area.innerHTML = h + '</div></div></div>';
    area.firstChild.addEventListener('click', onMenu, false);
    GAMES.refreshPoints();
  }
  function need(price) {
    GAMES.modal('ポイントが たりないよ。<br>あと <b>★' + (price - APP.data().points) + '</b><br><small>もんだいを といて ためよう！</small>', [{ label: 'わかった', main: true }]);
  }
  function onMenu(e) {
    var b = e.target, d = save(), v;
    while (b && b !== this && b.tagName !== 'BUTTON') b = b.parentNode;
    if (!b || b === this) return;
    SOUND.tap();
    if (b.id === 'st-go') { payAndPlay(d.pick); return; }
    if ((v = b.getAttribute('data-mode'))) { d.mode = v; APP.save(); showMenu(); return; }
    if ((v = b.getAttribute('data-st'))) {
      if (+v > d.open) { GAMES.modal('まえの ステージを クリアすると<br>あそべるよ！', [{ label: 'わかった', main: true }]); return; }
      d.pick = +v; APP.save(); showMenu(); return;
    }
    if ((v = b.getAttribute('data-up'))) {
      var u = UPGRADES.filter(function (x) { return x.id === v; })[0], lv = up(v), price = u.price[lv];
      if (!price) return;
      if (APP.data().points < price) { need(price); return; }
      GAMES.modal('<b>★' + price + '</b> で<br>「' + u.name + '」を つよく する？', [{ label: 'やめる' }, { label: 'つよくする！', main: true, fn: function () {
        if (!APP.spend(price)) return;
        d.up[v] = lv + 1; APP.save(); SOUND.levelup(); showMenu();
      } }]);
    }
  }
  function payAndPlay(stage) {
    if (!APP.spend(COST)) { need(COST); return; }
    GAMES.refreshPoints();
    startPlay(stage);
  }

  // ===== ゲーム かいし =====
  function startPlay(stage) {
    stopPlay();
    if (game) game.confirmQuit = 'シューティングを やめる？（ポイントは もどらないよ）';
    area.innerHTML = '<div class="sh-box" id="sh-box"></div><button class="sh-sp" id="sh-sp"><i></i><span>ひっさつ<br>わざ</span><b></b></button>';
    layers = null;
    var holder = $('sh-box'), tall = holder.clientHeight > holder.clientWidth;
    W = tall ? 480 : 800; H = tall ? Math.round(Math.min(700, Math.max(480, 480 * holder.clientHeight / holder.clientWidth))) : 450;
    var el = document.createElement('canvas');
    el.className = 'game-canvas'; holder.appendChild(el);
    cv = { canvas: el, ctx: el.getContext('2d') };
    fit();
    var d = save(), m = MODES[d.mode] || MODES.easy;
    var hearts = Math.min(MAX_HEARTS, m.hearts + up('heart'));
    S = {
      m: m, stage: stage, phase: 'intro', pt: 0, time: 0, over: false,
      p: { x: W * 0.16, y: H / 2, tx: W * 0.16, ty: H / 2, inv: 0, hearts: hearts, barrier: false },
      weapon: 'rapid', lv: stage >= 2 ? 2 : 1, fire: 0, ofire: 0, friends: [], bombs: 1 + up('bomb'), gauge: 0, sp: null,
      shots: [], enemies: [], bullets: [], items: [], parts: [], rings: [], queue: [], wave: 1, cap: 3, waves: 0,
      boss: null, score: 0, combo: 0, comboT: 0, best: 0, kills: 0, shake: 0, msg: null, keys: {}, first: true,
      atk: 1 + up('atk') * 0.15, hint: 4
    };
    for (var i = 0; i < up('friend'); i++) addFriend();
    pics.me = null; loadPics(stage); layers = paintLayers(stage); fitLayers();
    MUSIC.play(STAGES[stage].song);
    bindTouch(); bindSkill(); skillButton();
    slow = 0;
    loop = GAMES.kit.loop(update);
  }
  function stopPlay() {
    if (loop) loop.stop();
    loop = null; cv = null; S = null;
    timers.forEach(clearTimeout); timers = [];
  }
  // 画面の 大きさに あわせる（こまかさは ひかえめにして 軽くする）
  function fit() {
    if (!cv) return;
    var b = $('sh-box'), bw = b.clientWidth, bh = b.clientHeight;
    if (!bw || !bh) return;
    var s = Math.min(bw / W, bh / H), dense = Math.min(s * Math.min(window.devicePixelRatio || 1, 2), (W > 500 ? 1.2 : 1.5)) * quality;
    cv.canvas.style.width = Math.floor(W * s) + 'px'; cv.canvas.style.height = Math.floor(H * s) + 'px';
    cv.canvas.width = Math.round(W * dense); cv.canvas.height = Math.round(H * dense);
    cv.scale = dense;
    if (layers) fitLayers();
  }
  // 背景を 画面と おなじ こまかさに そろえて、絵の ある 高さだけ 切りぬく（毎回 のばすと おもいので）
  function fitLayers() {
    var w = cv.canvas.width, h = cv.canvas.height;
    ready = layers.map(function (l, i) {
      var top = i ? 1 : 0, bottom = H, k;
      if (i) {
        try {
          var a = l.getContext('2d').getImageData(0, 0, W, H).data;
          var empty = function (y) { for (k = 0; k < W; k += 3) if (a[(y * W + k) * 4 + 3]) return false; return true; };
          top = 0; while (top < H - 1 && empty(top)) top++;
          while (bottom > top + 1 && empty(bottom - 1)) bottom--;
        } catch (e) { top = 0; }
      }
      var y = Math.floor(top * cv.scale), hh = Math.min(h, Math.ceil(bottom * cv.scale)) - y, n = document.createElement('canvas');
      n.width = w; n.height = Math.max(1, hh);
      n.getContext('2d').drawImage(l, 0, -y, w, h);
      return { c: n, y: y };
    });
  }
  function addFriend() { if (S.friends.length < 2) S.friends.push({ x: S.p.x - 40, y: S.p.y }); }

  function skillButton() {
    var b = $('sh-sp');
    if (!b) return;
    b.className = 'sh-sp' + (S.bombs > 0 ? ' ready' : '');
    b.querySelector('b').textContent = '×' + S.bombs;
    b.querySelector('i').style.height = (S.bombs >= MAX_BOMB ? 100 : Math.round(S.gauge / GAUGE * 100)) + '%';
  }

  // ===== まいフレーム =====
  function update(dt) {
    if (!S || !cv) return;
    if ($('modal').className.indexOf('show') >= 0) return;          // かくにんの まどが でている間は とまる
    // おそい 端末では、じどうで 絵を あらくして 軽くする
    if (dt > 0.03) { slow++; if (slow > 45 && quality > 0.65) { quality -= 0.2; slow = 0; fit(); } } else if (slow > 0) slow -= 0.5;
    S.time += dt; S.pt += dt;
    if (!S.over) { movePlayer(dt); stagePlan(dt); }
    moveAll(dt);
    if (!S.over) hits();
    draw();
  }

  function movePlayer(dt) {
    var p = S.p, k = S.keys, sp = 380 * dt;
    if (k.ArrowUp) p.ty -= sp; if (k.ArrowDown) p.ty += sp;
    if (k.ArrowLeft) p.tx -= sp; if (k.ArrowRight) p.tx += sp;
    p.tx = Math.max(28, Math.min(W * 0.8, p.tx)); p.ty = Math.max(54, Math.min(H - 28, p.ty));
    p.x += (p.tx - p.x) * Math.min(1, dt * 16); p.y += (p.ty - p.y) * Math.min(1, dt * 16);
    if (p.inv > 0) p.inv -= dt;
    S.friends.forEach(function (f, i) {
      f.x += (p.x - 26 - f.x) * Math.min(1, dt * 7); f.y += (p.y + (i ? 44 : -44) - f.y) * Math.min(1, dt * 7);
    });
    if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
    if (S.sp) skillStep(dt);
    if (S.phase === 'clear') return;
    S.fire -= dt; S.ofire -= dt;
    if (S.fire <= 0) shoot();
    if (S.ofire <= 0 && S.friends.length) {
      S.ofire = 0.32;
      S.friends.forEach(function (f) { addShot({ x: f.x + 14, y: f.y, vx: 640, vy: 0, d: 0.6, pic: 'mini', r: 5 }); });
    }
  }
  function addShot(s) { if (S.shots.length < LIMIT.shots) { s.d *= S.atk; S.shots.push(s); } }
  function shoot() {
    var p = S.p, lv = S.lv, i, a, n;
    if (S.weapon === 'rapid') {
      S.fire = 0.14;
      for (i = 0; i < lv; i++) addShot({ x: p.x + 30, y: p.y + (i - (lv - 1) / 2) * 15, vx: 760, vy: 0, d: lv === 1 ? 1 : 0.8, pic: 'shot', r: 7 });
    } else if (S.weapon === 'wide') {
      S.fire = 0.25; n = 1 + lv * 2;
      for (i = 0; i < n; i++) { a = (i - (n - 1) / 2) * 0.15; addShot({ x: p.x + 26, y: p.y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, d: 0.8, pic: 'wide', r: 7 }); }
    } else if (S.weapon === 'laser') {
      S.fire = 0.3;
      addShot({ x: p.x + 60, y: p.y, vx: 1050, vy: 0, d: 1.3 + lv * 0.9, r: 5 + lv * 4, laser: true, hit: [] });
    } else {
      S.fire = 0.42;
      addShot({ x: p.x + 30, y: p.y, vx: 700, vy: 0, d: 1, pic: 'shot', r: 7 });
      for (i = 0; i <= lv; i++) { a = (i - lv / 2) * 0.7; addShot({ x: p.x + 14, y: p.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, d: 1.25, pic: 'homing', r: 8, homing: true, life: 2.2 }); }
    }
    SOUND.beep(S.weapon === 'laser' ? 1500 : 1100, 700, 0.04, 'square', 0.018);
  }

  // ----- ステージの ながれ：はじまり → てき → WARNING → ボス → クリア -----
  function stagePlan(dt) {
    var st = STAGES[S.stage], i;
    if (S.phase === 'intro') { if (S.pt > 2) setPhase('waves'); }
    else if (S.phase === 'waves') {
      S.wave -= dt; S.cap -= dt;
      if (S.cap <= 0) { S.cap = 9.5; spawn('capsule', { y: rnd(90, H - 90) }); }
      if (S.wave <= 0) { S.wave = st.every * (S.m === MODES.easy ? 1.15 : 0.78); wave(st); }
      if (S.pt > STAGE_TIME) { S.queue = []; if (!S.enemies.length || S.pt > STAGE_TIME + 7) setPhase('warn'); }
    } else if (S.phase === 'warn') {
      if (S.pt > 2.6) { addBoss(st); setPhase('boss'); }
    } else if (S.phase === 'clear' && S.pt > 4.2) {
      if (S.stage + 1 < STAGES.length) {
        S.stage++; loadPics(S.stage); layers = paintLayers(S.stage); fitLayers();
        S.enemies = []; S.items = []; S.cap = 3; S.wave = 1; S.waves = 0;
        MUSIC.play(STAGES[S.stage].song); setPhase('intro');
      } else ending();
    }
    for (i = S.queue.length - 1; i >= 0; i--) { S.queue[i].t -= dt; if (S.queue[i].t <= 0) { var q = S.queue.splice(i, 1)[0]; spawn(q.k, q.o); } }
  }
  function setPhase(n) {
    S.phase = n; S.pt = 0;
    if (n === 'warn') { MUSIC.play('boss'); SOUND.beep(440, 330, 0.5, 'sawtooth', 0.1); later(function () { if (S && S.phase === 'warn') SOUND.beep(440, 330, 0.5, 'sawtooth', 0.1); }, 900); }
  }
  // へんたいを くんで でてくる
  function wave(st) {
    var n = S.waves++, k = st.kinds[n < 2 ? 0 : n < 4 ? 1 : Math.floor(rnd(0, 3))], d = KINDS[k], i, y = rnd(90, H - 90), num, dir = Math.random() < 0.5 ? 1 : -1;
    function q(t, o) { S.queue.push({ t: t, k: k, o: o }); }
    if (d.move === 'swoop') { for (i = 0; i < 5; i++) q(i * 0.24, { y: dir > 0 ? 60 : H - 50, dir: dir }); }
    else if (d.move === 'sine') { num = d.hp > 2 ? 3 : 6; for (i = 0; i < num; i++) q(i * (d.hp > 2 ? 0.5 : 0.26), { y: Math.max(110, Math.min(H - 100, y)) }); }
    else if (d.move === 'hover') { num = S.stage > 2 ? 3 : 2; for (i = 0; i < num; i++) q(i * 0.35, { y: H * (i + 1) / (num + 1), stay: W * (0.86 - (i % 2) * 0.13) }); }
    else if (d.move === 'ground') { for (i = 0; i < 3; i++) q(i * 1.1, { y: H - 30 }); }
    else if (d.move === 'float') { for (i = 0; i < 3; i++) q(i * 0.5, { x: W * (0.62 + i * 0.16), y: dir > 0 ? H + 40 : -40, dir: dir }); }
    else if (d.move === 'dive') { for (i = 0; i < 4; i++) q(i * 0.55, {}); }
    else if (d.hp > 5) { for (i = 0; i < 2; i++) q(i * 1.2, { y: H * (i ? 0.7 : 0.32) }); }
    else if (n % 2) { for (i = 0; i < 5; i++) q(Math.abs(i - 2) * 0.22, { y: Math.max(130, Math.min(H - 130, y)) + (i - 2) * 42 }); }      // V字
    else { for (i = 0; i < 5; i++) q(i * 0.3, { y: rnd(70, H - 50) }); }
  }
  function spawn(k, o) {
    if (S.enemies.length >= LIMIT.enemies) return;
    var d = KINDS[k];
    var e = { k: k, d: d, x: o.x || W + 46, y: o.y || S.p.y, by: o.y, dir: o.dir || 1, stay: o.stay, t: 0, hp: d.hp * (d.item ? 1 : S.m.hp), hit: 0, gun: rnd(0.9, 2), warn: d.move === 'dive' ? 0.7 : 0 };
    S.enemies.push(e);
  }
  function addBoss(st) {
    var b = st.boss, hp = b.hp * S.m.hp;
    S.boss = { d: b, x: W + 150, y: H / 2, r: b.r, hp: hp, max: hp, t: 0, hit: 0, mad: false, enter: true, list: b.calm, pi: 0, pt: -0.6, next: 0, beam: 0, aim: 0, off: 0, vx: 0, home: W - (W > 500 ? 125 : 95) };
    S.bullets = [];
  }

  // ----- うごき -----
  function sweep(list, keep) { var n = 0; for (var i = 0; i < list.length; i++) if (keep(list[i])) list[n++] = list[i]; list.length = n; }
  function moveAll(dt) {
    var sp = S.m.speed;
    sweep(S.shots, function (s) {
      if (s.homing) {
        s.life -= dt; if (s.life <= 0) return false;
        var t = nearest(s);
        if (t) { var a = Math.atan2(t.y - s.y, t.x - s.x), q = Math.min(1, dt * 9); s.vx += (Math.cos(a) * 560 - s.vx) * q; s.vy += (Math.sin(a) * 560 - s.vy) * q; }
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      return !s.dead && s.x < W + 60 && s.x > -40 && s.y > -30 && s.y < H + 30;
    });
    sweep(S.enemies, function (e) {
      var d = e.d, v = d.v * (0.85 + 0.15 * sp);
      if (e.hp <= 0) return false;
      if (e.warn > 0) { e.warn -= dt; if (e.warn > 0.25) e.y += (S.p.y - e.y) * Math.min(1, dt * 8); return true; }
      e.t += dt; if (e.hit > 0) e.hit -= dt;
      if (d.move === 'hover') {
        if (e.x > e.stay && e.t < 7) e.x -= v * 1.6 * dt; else if (e.t > 7) e.x -= v * dt;
        e.y = e.by + Math.sin(e.t * 1.6) * 26;
      } else if (d.move === 'float') { e.x -= v * 0.45 * dt; e.y -= v * e.dir * dt; if (e.t > 1.5 && (e.y < -50 || e.y > H + 50)) return false; }
      else {
        e.x -= v * dt;
        if (d.move === 'sine') e.y = e.by + Math.sin(e.t * 2.6) * 52;
        else if (d.move === 'swoop') e.y = e.by + e.dir * (H - 130) * Math.sin(Math.min(1, (W + 46 - e.x) / (W + 46)) * Math.PI);
      }
      if (d.shoot && e.x < W - 20 && e.x > W * 0.3) { e.gun -= dt; if (e.gun <= 0) { e.gun = 2.4 * S.m.shoot; gun(e, d.shoot); } }
      return e.x > -60;
    });
    if (S.boss) bossStep(dt);
    sweep(S.bullets, function (b) { b.x += b.vx * sp * dt; b.y += b.vy * sp * dt; return !b.dead && b.x > -20 && b.x < W + 40 && b.y > -30 && b.y < H + 20; });
    sweep(S.items, function (it) {
      it.t += dt; it.x -= (it.t < 0.4 ? -60 : 85) * dt;
      var dx = S.p.x - it.x, dy = S.p.y - it.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
      if (l < (up('magnet') ? 260 : 80)) { it.x += dx / l * 330 * dt; it.y += dy / l * 330 * dt; }
      return !it.dead && it.x > -30;
    });
    sweep(S.parts, function (q) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; return q.t > 0; });
    sweep(S.rings, function (q) { q.t += dt; return q.t < q.d; });
    if (S.shake > 0) S.shake -= dt;
    if (S.hint > 0) S.hint -= dt;
    if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
  }
  function nearest(s) {
    var best = null, bd = 1e9;
    S.enemies.forEach(function (e) { if (e.hp > 0 && !(e.warn > 0) && e.x < W + 10) { var q = (e.x - s.x) * (e.x - s.x) + (e.y - s.y) * (e.y - s.y); if (q < bd) { bd = q; best = e; } } });
    return best || (S.boss && !S.boss.enter && !S.boss.dying ? S.boss : null);
  }
  function bullet(x, y, a, v) { if (S.bullets.length < LIMIT.bullets) S.bullets.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
  function toMe(o) { return Math.atan2(S.p.y - o.y, S.p.x - o.x); }
  function count(n) { return Math.max(1, Math.round(n * S.m.count)); }
  function fan(o, n, w, v, a) { n = count(n); a = a === undefined ? toMe(o) : a; for (var i = 0; i < n; i++) bullet(o.x, o.y, a + (i - (n - 1) / 2) * w, v); }
  function ring(o, n, v, off) { n = count(n); for (var i = 0; i < n; i++) bullet(o.x, o.y, (off || 0) + i / n * 6.283, v); }
  function gun(e, type) {
    if (type === 'aim') bullet(e.x, e.y, toMe(e), 200);
    else if (type === 'fan') fan(e, 3, 0.3, 190);
    else if (type === 'ring') ring(e, 6, 130, e.t);
    else [0, 170, 340].forEach(function (ms) { later(function () { if (S && e.hp > 0) bullet(e.x, e.y, toMe(e), 220); }, ms); });
  }

  // ----- ボス -----
  var PATTERNS = {
    fan:    { t: 4.4, every: 0.95, go: function (b) { fan(b, b.mad ? 7 : 5, 0.22, 230); } },
    ring:   { t: 4.4, every: 1.15, go: function (b) { b.off += 0.23; ring(b, b.mad ? 16 : 12, 165, b.off); } },
    burst:  { t: 4.2, every: 0.2,  go: function (b) { if (b.pt % 1.7 < 0.9) bullet(b.x - 60, b.y, toMe(b), 290); } },
    rain:   { t: 4.6, every: 0.17, go: function () { bullet(rnd(20, W * 0.95), -14, 1.5708 + rnd(0, 0.4), rnd(150, 210)); } },
    spiral: { t: 4.8, every: 0.15, go: function (b) { b.off += 0.33; bullet(b.x, b.y, b.off, 170); bullet(b.x, b.y, b.off + 3.1416, 170); if (b.mad) bullet(b.x, b.y, -b.off, 150); } },
    wall:   { t: 5.4, every: 1.9,  go: function (b) { var gap = rnd(90, H - 90); for (var y = 24; y < H; y += 38) if (Math.abs(y - gap) > (S.m === MODES.easy ? 86 : 64)) bullet(b.x - 50, y, 3.1416, 170); } },
    summon: { t: 3.2, every: 1.6,  go: function (b) { var k = STAGES[S.stage].kinds[0]; for (var i = 0; i < 3; i++) spawn(k, { x: b.x - 30, y: Math.max(80, Math.min(H - 70, b.y + (i - 1) * 90)) }); } },
    laser:  { t: 4.2 },
    dash:   { t: 3.4 }
  };
  function bossStep(dt) {
    var b = S.boss;
    b.hit -= dt;
    if (b.dying) {
      b.dying -= dt; b.y += 14 * dt; b.boomT = (b.boomT || 0) - dt;
      if (b.boomT <= 0) { b.boomT = 0.17; boom(b.x + rnd(-80, 80), b.y + rnd(-70, 70), pick(['#ffd54f', '#ff8a65', b.d.c]), 7, 60); sfx(rnd(120, 260), 50, 0.2, 'sawtooth', 0.1); }
      if (b.dying <= 0) bossGone();
      return;
    }
    if (b.enter) { b.x -= 150 * dt; if (b.x <= b.home) { b.x = b.home; b.enter = false; } return; }
    var name = b.list[b.pi % b.list.length], P = PATTERNS[name];
    b.t += dt; b.pt += dt;
    if (!(name === 'laser' && b.pt > 0) && !(name === 'dash' && b.pt > 0)) b.y += (H / 2 + 14 + Math.sin(b.t * (b.mad ? 1.25 : 0.9)) * (H / 2 - 110) - b.y) * Math.min(1, dt * 3);
    b.beam = 0; b.aim = 0;
    if (b.pt < 0) return;
    if (name === 'laser') {
      // 1.2びょう ねらってから うつ（2回）
      var c = b.pt % 2.1;
      if (c < 0.75) b.y += (S.p.y - b.y) * Math.min(1, dt * 3);
      if (c < 1.2) { b.aim = c / 1.2; b.shot = false; } else if (c < 1.9) { b.beam = 1; if (!b.shot) { b.shot = true; S.shake = 0.3; SOUND.beep(900, 120, 0.6, 'sawtooth', 0.09); } }
    } else if (name === 'dash') {
      if (b.pt < 0.9) { b.y += (S.p.y - b.y) * Math.min(1, dt * 4); b.x = b.home + Math.sin(b.pt * 40) * 4; b.aim = b.pt / 0.9; }
      else if (b.pt < 1.7) b.x -= (b.home - W * 0.2) / 0.8 * dt;
      else b.x += (b.home - b.x) * Math.min(1, dt * 3);
    } else {
      b.next -= dt;
      if (b.next <= 0) { b.next = P.every * (S.m.shoot > 1 ? 1.35 : 1); P.go(b); }
    }
    if (b.pt > P.t) { b.pi++; b.pt = b.mad ? -0.7 : -1.1; b.next = 0; if (name === 'dash') b.x = b.home; }
  }
  function hurtBoss(d) {
    var b = S.boss;
    if (!b || b.enter || b.dying) return;
    b.hp -= d; if (b.hit < -0.14) b.hit = 0.05;
    if (b.hp <= 0) { b.dying = 1.9; b.beam = b.aim = 0; S.bullets = []; S.enemies.forEach(function (e) { e.hp = 0; boom(e.x, e.y, e.d.c, 5); }); S.shake = 0.6; return; }
    if (!b.mad && b.hp < b.max * 0.45) {
      b.mad = true; b.list = b.d.mad; b.pi = 0; b.pt = -1.4; b.next = 0; S.bullets = [];
      say('ボスが ほんきに なった！', 1.6); S.shake = 0.4; SOUND.beep(120, 420, 0.7, 'sawtooth', 0.13);
    }
  }
  function bossGone() {
    var b = S.boss, d = save(), n = S.stage + 1;
    for (var i = 0; i < 4; i++) boom(b.x + rnd(-60, 60), b.y + rnd(-60, 60), '#ffd54f', 9, 110);
    S.boss = null; S.shake = 0.7;
    S.score += 1000 * n; S.bonus = S.p.hearts * 200; S.score += S.bonus;
    S.p.hearts = Math.min(MAX_HEARTS, S.p.hearts + 1);
    d.clear = Math.max(d.clear, n); d.open = Math.max(d.open, Math.min(n, STAGES.length - 1)); d.pick = Math.min(n, STAGES.length - 1);
    S.isNew = GAMES.kit.best('shoot', S.score).isNew || S.isNew; APP.save();
    MUSIC.stop(); SOUND.fanfare(); setPhase('clear');
  }

  // ----- あたりはんてい -----
  function hits() {
    var p = S.p, i, j, s, e, b = S.boss;
    for (i = 0; i < S.shots.length; i++) {
      s = S.shots[i];
      for (j = 0; j < S.enemies.length && !s.dead; j++) {
        e = S.enemies[j];
        if (e.hp <= 0 || e.warn > 0 || e.x > W + 16) continue;
        if (s.laser) { if (Math.abs(e.x - s.x) > e.d.r + 46 || Math.abs(e.y - s.y) > e.d.r + s.r || s.hit.indexOf(e) >= 0) continue; s.hit.push(e); }
        else { if (!near(s, e, e.d.r + s.r)) continue; s.dead = true; }
        damageEnemy(e, s.d);
      }
      if (b && !b.enter && !b.dying && !s.dead) {
        if (s.laser) { if (Math.abs(b.x - s.x) < b.r + 30 && Math.abs(b.y - s.y) < b.r + s.r && s.hit.indexOf(b) < 0) { s.hit.push(b); hurtBoss(s.d); } }
        else if (near(s, b, b.r + s.r * 0.5)) { s.dead = true; hurtBoss(s.d); if (Math.random() < 0.3) spark(s.x, s.y, '#fff59d'); }
      }
    }
    for (i = 0; i < S.items.length; i++) if (!S.items[i].dead && near(p, S.items[i], 42)) getItem(S.items[i]);
    if (p.inv > 0 || S.sp || S.phase === 'clear') return;
    var hurt = false;
    for (i = 0; i < S.bullets.length && !hurt; i++) if (near(p, S.bullets[i], 17)) { S.bullets[i].dead = true; hurt = true; }
    for (i = 0; i < S.enemies.length && !hurt; i++) { e = S.enemies[i]; if (e.hp > 0 && !(e.warn > 0) && near(p, e, e.d.r + 11)) { hurt = true; damageEnemy(e, 5); } }
    if (b && !b.dying && (near(p, b, b.r + 4) || (b.beam && p.x < b.x && Math.abs(p.y - b.y) < 32))) hurt = true;
    if (hurt) hurtMe();
  }
  function damageEnemy(e, d) {
    e.hp -= d; e.hit = 0.08;
    if (e.hp > 0) { spark(e.x - e.d.r * 0.6, e.y, '#fff59d'); return; }
    S.combo++; S.comboT = 2.4; S.best = Math.max(S.best, S.combo); S.kills++;
    S.score += e.d.score * (1 + Math.min(4, Math.floor(S.combo / 10)));
    if (S.combo % 10 === 0 && S.combo <= 40) say(S.combo + ' コンボ！ てんすう ' + (1 + S.combo / 10) + 'ばい', 1.1);
    boom(e.x, e.y, e.d.c, e.d.hp > 5 ? 9 : 5, e.d.hp > 5 ? 62 : 38);
    if (e.d.hp > 5) S.shake = Math.max(S.shake, 0.15);
    sfx(rnd(300, 460), 90, 0.13, 'square', 0.06);
    if (e.d.death === 'ring') ring(e, 6, 150, 0.4);
    if (!S.sp && S.bombs < MAX_BOMB && ++S.gauge >= GAUGE) { S.gauge = 0; S.bombs++; say('ひっさつわざ +1！', 1.1); SOUND.levelup(); }
    skillButton();
    if (e.d.item) dropItem(e, true); else if (Math.random() < 0.035) dropItem(e);
  }
  function dropItem(e, sure) {
    var r = Math.random(), k;
    if (S.first && sure) { S.first = false; k = pick(['wide', 'laser', 'homing', 'rapid']); }
    else if (S.p.hearts <= 2 && r < 0.4) k = 'heart';
    else if (r < 0.55) k = S.lv < MAX_LV && Math.random() < 0.4 ? S.weapon : pick(WKEYS);
    else if (r < 0.7) k = S.friends.length < 2 ? 'friend' : S.weapon;
    else if (r < 0.86) k = 'barrier'; else k = 'heart';
    S.items.push({ k: k, x: Math.min(e.x, W - 30), y: Math.max(60, Math.min(H - 36, e.y)), t: 0 });
  }
  function getItem(it) {
    it.dead = true; SOUND.levelup();
    S.rings.push({ x: S.p.x, y: S.p.y, r: 60, t: 0, d: 0.35, c: '#fff' });
    if (it.k === 'heart') { S.p.hearts = Math.min(MAX_HEARTS, S.p.hearts + 1); say('ハート +1', 1); }
    else if (it.k === 'barrier') { S.p.barrier = true; say('バリア！', 1); }
    else if (it.k === 'friend') { addFriend(); say('なかまが きた！', 1); }
    else {
      var was = S.lv;
      S.lv = Math.min(MAX_LV, S.lv + 1); S.weapon = it.k; S.fire = 0;
      if (was === S.lv) S.score += 200;
      say(WEAPONS[it.k].name + ' レベル' + S.lv + (S.lv === MAX_LV ? '（さいだい！）' : '！'), 1.2);
    }
  }
  function hurtMe() {
    var p = S.p;
    p.inv = 2.2; S.shake = 0.3;
    if (p.barrier) { p.barrier = false; S.rings.push({ x: p.x, y: p.y, r: 80, t: 0, d: 0.4, c: '#4fc3f7' }); say('バリアが まもった！', 1); SOUND.beep(800, 300, 0.25, 'triangle', 0.15); return; }
    p.hearts--; S.combo = 0;
    if (S.m.drop && S.lv > 1) S.lv--;
    boom(p.x, p.y, '#ff8a80', 7); SOUND.wrong();
    S.bullets.forEach(function (b) { if (near(b, p, 130)) b.dead = true; });
    if (p.hearts <= 0) gameOver();
  }
  function boom(x, y, color, n, size) {
    if (size) S.rings.push({ x: x, y: y, r: size, t: 0, d: 0.32, c: color });
    n = quality < 0.9 ? Math.ceil(n / 2) : n;
    for (var i = 0; i < n && S.parts.length < LIMIT.parts; i++) { var a = rnd(0, 6.3), v = rnd(60, 230); S.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(0.25, 0.55), c: color, s: rnd(3, 8) }); }
  }
  function spark(x, y, c) { if (S.parts.length < LIMIT.parts) S.parts.push({ x: x, y: y, vx: rnd(-90, 20), vy: rnd(-80, 80), t: 0.16, c: c, s: 4 }); }
  function say(t, s) { S.msg = { text: t, t: s }; }

  // ----- ひっさつわざ -----
  function useSkill() {
    if (!S || S.over || S.sp || S.bombs <= 0 || S.phase === 'clear' || S.phase === 'intro' || $('modal').className.indexOf('show') >= 0) return;
    S.bombs--; S.sp = { t: 0, tick: 0, k: skill() }; S.p.inv = 2.4;
    S.bullets = []; S.shake = 0.35;
    say(S.sp.k.name + '！', 1.5); skillButton();
    SOUND.beep(260, 1500, 0.7, 'sawtooth', 0.1);
  }
  function skillStep(dt) {
    var s = S.sp;
    s.t += dt; s.tick -= dt;
    S.bullets.length = 0;
    if (s.tick <= 0 && s.t > 0.25) {
      s.tick = 0.15;
      var d = (1 + APP.stage() * 0.2) * S.atk;           // しんかしているほど つよい
      S.enemies.forEach(function (e) { if (e.hp > 0 && e.x < W + 20 && !(e.warn > 0)) damageEnemy(e, 2.2 * d); });
      hurtBoss(4.6 * d);
      if (S.boss && !S.boss.dying && !S.boss.enter) spark(S.boss.x + rnd(-60, 30), S.boss.y + rnd(-50, 50), s.k.c);
      sfx(rnd(300, 800), 200, 0.12, 'square', 0.05);
    }
    if (s.t > 1.7) S.sp = null;
  }

  // ----- おわり -----
  function endBox(title, sub, againText, stage) {
    var r = GAMES.kit.best('shoot', S.score), isNew = r.isNew || S.isNew, score = S.score, combo = S.best;
    MUSIC.stop();
    later(function () {
      var el = document.createElement('div');
      el.className = 'game-over';
      el.innerHTML = '<div class="go-box"><div class="go-title">' + title + '</div><div class="go-score">' + score + ' てん</div><div class="go-sub">' + (isNew ? 'さいこう きろく こうしん！' : 'さいこう きろく：' + r.best + ' てん') + '<br>さいだい ' + combo + ' コンボ' + (sub ? '<br>' + sub : '') + '</div>' +
        '<div class="go-btns"><button class="go-btn" data-go="menu">メニュー</button><button class="go-btn main" data-go="again">' + againText + '</button></div></div>';
      area.appendChild(el);
      if (isNew) SOUND.fanfare();
      el.addEventListener('click', function (e) {
        var k = e.target.getAttribute('data-go');
        if (!k) return;
        SOUND.tap();
        if (k === 'again') payAndPlay(stage); else showMenu();
      }, false);
    }, 1100);
  }
  function gameOver() {
    S.over = true; boom(S.p.x, S.p.y, '#8fd3f4', 14, 90); S.sp = null;
    SOUND.beep(500, 80, 0.8, 'triangle', 0.2);
    var d = save(); d.pick = S.stage; APP.save();
    endBox('ステージ ' + (S.stage + 1) + ' で やられた…', 'きちで つよく なれるよ！', 'もういちど（★' + COST + '）', S.stage);
  }
  function ending() {
    S.over = true; S.won = true;
    endBox('ぜんぶ クリア！<br>おめでとう！', S.m === MODES.easy ? 'つぎは「ふつう」に ちょうせん！' : 'きみは ほんものの ヒーローだ！', 'さいしょから（★' + COST + '）', 0);
  }

  // ===== かく =====
  function put(c, s, x, y, k, hit) { var z = s.size * (k || 1); c.drawImage(hit ? s.b : s.a, x - z / 2, y - z / 2, z, z); }
  function text(c, t, x, y, size, color, align) {
    c.font = 'bold ' + size + 'px sans-serif'; c.textAlign = align || 'center'; c.lineJoin = 'round';
    c.lineWidth = Math.max(4, size / 5); c.strokeStyle = 'rgba(20,16,50,0.85)'; c.strokeText(t, x, y);
    c.fillStyle = color; c.fillText(t, x, y);
  }
  function fitText(c, t, x, y, size, color) { c.font = 'bold ' + size + 'px sans-serif'; var w = c.measureText(t).width; if (w > W - 40) size = Math.floor(size * (W - 40) / w); text(c, t, x, y, size, color); }

  function draw() {
    var c = cv.ctx, p = S.p, i, o, a;
    var sx = 0, sy = 0;
    if (S.shake > 0) { a = Math.min(7, S.shake * 18); sx = rnd(-a, a); sy = rnd(-a, a); }
    var w = cv.canvas.width;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(ready[0].c, 0, 0);
    for (i = 1; i < 3; i++) {
      o = Math.round((S.time * (i === 1 ? 26 : 85)) % W * cv.scale); a = ready[i].y + Math.round(sy * cv.scale);
      c.drawImage(ready[i].c, -o, a); c.drawImage(ready[i].c, w - o, a);
    }
    c.setTransform(cv.scale, 0, 0, cv.scale, sx * cv.scale, sy * cv.scale);
    if (S.sp) drawSkill(c, false);

    for (i = 0; i < S.items.length; i++) { o = S.items[i]; put(c, pics['i-' + o.k], o.x, o.y + Math.sin(o.t * 5) * 4, 1 + Math.sin(o.t * 6) * 0.06); }
    for (i = 0; i < S.enemies.length; i++) {
      o = S.enemies[i];
      if (o.warn > 0) { text(c, '！', W - 24, o.y + 12, 34, '#ffeb3b'); continue; }
      if (o.d.fade) c.globalAlpha = 0.55 + 0.45 * Math.sin(o.t * 3);
      if (o.d.fade && o.hit > 0) c.globalAlpha = 1;
      if (o.d.spin) { c.save(); c.translate(o.x, o.y); c.rotate(-o.t * o.d.spin); put(c, pics[o.k], 0, 0, 1, o.hit > 0); c.restore(); }
      else put(c, pics[o.k], o.x, o.y + (o.d.move === 'ground' ? -8 : 0), 1, o.hit > 0);
      c.globalAlpha = 1;
    }
    if (S.boss) drawBoss(c, S.boss);
    for (i = 0; i < S.shots.length; i++) {
      o = S.shots[i];
      if (o.laser) { c.fillStyle = '#29b6f6'; c.fillRect(o.x - 46, o.y - o.r, 92, o.r * 2); c.fillStyle = '#e1f5fe'; c.fillRect(o.x - 46, o.y - o.r * 0.45, 92, o.r * 0.9); }
      else put(c, pics[o.pic], o.x, o.y);
    }
    for (i = 0; i < S.friends.length; i++) put(c, pics.friend, S.friends[i].x, S.friends[i].y);
    if (!S.over || S.won) {
      if (p.inv > 0 && !S.sp) c.globalAlpha = 0.6 + 0.35 * Math.sin(p.inv * 14);
      put(c, pics.me, p.x, p.y - 4 + Math.sin(S.time * 5) * 2);
      c.globalAlpha = 1;
      if (p.barrier) { c.strokeStyle = '#4fc3f7'; c.lineWidth = 4; c.fillStyle = 'rgba(79,195,247,0.22)'; c.beginPath(); c.arc(p.x, p.y, 42, 0, 7); c.fill(); c.stroke(); }
    }
    for (i = 0; i < S.bullets.length; i++) put(c, pics.bullet, S.bullets[i].x, S.bullets[i].y);
    if (S.sp) drawSkill(c, true);
    for (i = 0; i < S.rings.length; i++) { o = S.rings[i]; a = o.t / o.d; c.globalAlpha = 1 - a; c.strokeStyle = o.c; c.lineWidth = 9 * (1 - a) + 1; c.beginPath(); c.arc(o.x, o.y, o.r * (0.25 + a * 0.75), 0, 7); c.stroke(); }
    for (i = 0; i < S.parts.length; i++) { o = S.parts[i]; c.globalAlpha = Math.min(1, o.t * 3.5); c.fillStyle = o.c; c.fillRect(o.x - o.s / 2, o.y - o.s / 2, o.s, o.s); }
    c.globalAlpha = 1;
    c.setTransform(cv.scale, 0, 0, cv.scale, 0, 0);
    drawHud(c);
  }

  function drawBoss(c, b) {
    if (b.aim) { c.globalAlpha = 0.25 + b.aim * 0.45; c.fillStyle = '#ff1744'; c.fillRect(0, b.y - 2 - b.aim * 5, b.x - 40, 4 + b.aim * 10); c.globalAlpha = 1; }
    if (b.beam) { c.fillStyle = 'rgba(255,64,129,0.55)'; c.fillRect(0, b.y - 32, b.x - 30, 64); c.fillStyle = '#ff4081'; c.fillRect(0, b.y - 21, b.x - 30, 42); c.fillStyle = '#fff'; c.fillRect(0, b.y - 9, b.x - 30, 18); }
    if (b.mad && !b.dying) { c.fillStyle = 'rgba(255,40,40,0.24)'; c.beginPath(); c.arc(b.x, b.y, b.r * 1.45 + Math.sin(b.t * 6) * 6, 0, 7); c.fill(); }
    if (b.dying) c.globalAlpha = Math.max(0.15, b.dying / 1.9);
    put(c, pics['boss' + S.stage], b.x, b.y + Math.sin(b.t * 2) * 3, 1, b.hit > 0);
    c.globalAlpha = 1;
  }

  function drawSkill(c, front) {
    var s = S.sp, t = s.t, k = s.k, p = S.p, i, x, y, a = Math.min(1, t * 4, (1.7 - t) * 4);
    if (a < 0) a = 0;
    if (!front) { c.globalAlpha = a * 0.45; c.fillStyle = '#0b1036'; c.fillRect(-10, -10, W + 20, H + 20); c.globalAlpha = 1; return; }
    c.globalAlpha = a;
    if (k.type === 'wave') {
      x = -160 + t / 1.5 * (W + 300);
      c.fillStyle = k.c; c.beginPath(); c.moveTo(x - 330, H); c.quadraticCurveTo(x - 70, H * 0.1, x + 40, H * 0.16); c.quadraticCurveTo(x + 120, H * 0.24, x + 60, H * 0.4); c.quadraticCurveTo(x + 6, H * 0.34, x - 2, H * 0.5); c.quadraticCurveTo(x, H * 0.8, x + 110, H); c.fill();
      c.strokeStyle = '#e1f5fe'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 220, H * 0.72); c.quadraticCurveTo(x - 60, H * 0.2, x + 40, H * 0.17); c.quadraticCurveTo(x + 116, H * 0.24, x + 60, H * 0.39); c.stroke();
    } else if (k.type === 'fire' || k.type === 'beam') {
      var h = (k.type === 'fire' ? 74 : 52) + Math.sin(t * 40) * 6, cols = k.type === 'fire' ? ['#e64a19', '#ff9800', '#fff176'] : ['#ffb300', '#ffee58', '#ffffff'];
      for (i = 0; i < 3; i++) {
        y = h * (1 - i * 0.3); c.fillStyle = cols[i]; c.beginPath(); c.moveTo(p.x + 22, p.y);
        if (k.type === 'fire') { c.lineTo(W, p.y - y * 2); c.lineTo(W, p.y + y * 2); } else { c.lineTo(p.x + 70, p.y - y); c.lineTo(W, p.y - y); c.lineTo(W, p.y + y); c.lineTo(p.x + 70, p.y + y); }
        c.fill();
      }
      for (i = 0; i < 6; i++) { x = p.x + 60 + ((t * 700 + i * 130) % (W - p.x)); y = p.y + Math.sin(i * 2.4 + t * 9) * 60; if (k.type === 'beam') put(c, pics.starry, x, y); else { c.fillStyle = '#ffeb3b'; c.beginPath(); c.arc(x, y, 9 + i % 3 * 4, 0, 7); c.fill(); } }
    } else if (k.type === 'whirl') {
      c.lineCap = 'round';
      for (i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? '#fff' : k.c; c.lineWidth = 20 - i * 3; c.beginPath(); c.arc(W * 0.62, H / 2, 40 + i * 48, t * 9 + i, t * 9 + i + 4.4); c.stroke(); }
    } else {
      for (i = 0; i < 14; i++) {
        x = ((i * 137 + t * (560 + i % 4 * 90)) % (W + 120)) - 60; y = (i * 83) % (H - 60) + 40 + Math.sin(t * 7 + i) * 26;
        if (k.type === 'leaf') { c.save(); c.translate(x, y); c.rotate(t * 8 + i); put(c, pics.leaf, 0, 0); c.restore(); } else put(c, pics.spook, x, y);
      }
    }
    c.globalAlpha = 1;
  }

  function drawHud(c) {
    var p = S.p, i, st = STAGES[S.stage];
    for (i = 0; i < p.hearts; i++) heart(c, 22 + i * 25, 22, 11);
    put(c, pics['i-' + S.weapon], 24, 56, 0.72);
    for (i = 0; i < MAX_LV; i++) { c.fillStyle = i < S.lv ? '#ffeb3b' : 'rgba(255,255,255,0.35)'; c.fillRect(44 + i * 13, 50, 10, 12); }
    text(c, S.score + ' てん', W - 12, 30, 22, '#fff', 'right');
    if (S.combo >= 3) text(c, S.combo + ' コンボ', W - 12, 56, 17, '#ffeb3b', 'right');
    if (S.boss && !S.boss.enter) {
      var w = W * 0.38, x = W * 0.32, y = W > 500 ? 20 : 78;
      text(c, S.boss.d.name, x + w / 2, y + 30, 14, '#fff');
      c.fillStyle = 'rgba(20,16,50,0.7)'; c.fillRect(x - 3, y - 7, w + 6, 18);
      c.fillStyle = S.boss.mad ? '#ff1744' : '#ff9100'; c.fillRect(x, y - 4, w * Math.max(0, S.boss.hp / S.boss.max), 12);
    }
    if (S.phase === 'intro') {
      c.globalAlpha = Math.max(0, Math.min(1, S.pt * 3, (2 - S.pt) * 3));
      fitText(c, 'ステージ ' + (S.stage + 1), W / 2, H / 2 - 30, 34, '#ffeb3b'); fitText(c, st.name, W / 2, H / 2 + 24, 50, '#fff');
    } else if (S.phase === 'warn') {
      // ゆっくり ひかる（はげしい てんめつは しない）
      c.globalAlpha = 0.5; c.fillStyle = '#7f0000'; c.fillRect(0, H / 2 - 62, W, 124);
      c.globalAlpha = 0.8 + 0.2 * Math.sin(S.pt * 5); fitText(c, 'WARNING', W / 2, H / 2 + 6, 62, '#ff5252');
      c.globalAlpha = 1; fitText(c, 'ボス「' + st.boss.name + '」が くる！', W / 2, H / 2 + 44, 23, '#fff');
    } else if (S.phase === 'clear') {
      c.globalAlpha = Math.min(1, S.pt * 2);
      fitText(c, 'ステージ ' + (S.stage + 1) + ' クリア！', W / 2, H / 2 - 24, 48, '#ffeb3b'); fitText(c, 'ハート ボーナス +' + S.bonus + ' てん', W / 2, H / 2 + 24, 25, '#fff');
    } else if (S.msg) { c.globalAlpha = Math.min(1, S.msg.t * 3); fitText(c, S.msg.text, W / 2, H * 0.3, 32, '#ffeb3b'); }
    else if (S.hint > 0) { c.globalAlpha = Math.min(1, S.hint); fitText(c, 'ゆびで がめんを なぞると うごくよ', W / 2, H - 28, 22, '#fff'); }
    c.globalAlpha = 1;
  }
  function heart(c, x, y, s) {
    c.fillStyle = '#ff4f81'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); c.fill(); c.stroke();
  }

  // ===== ゆびで うごかす =====
  function bindTouch() {
    var el = $('sh-box'), id = null, sx, sy, px, py, mouse = false;
    function down(x, y) { sx = x; sy = y; px = S.p.tx; py = S.p.ty; }
    // ゆびが うごいた ぶんだけ うごく（ゆびで キャラが かくれないように）
    function move(x, y) {
      var k = W / (cv.canvas.clientWidth || W) * 1.3;
      S.p.tx = Math.max(28, Math.min(W * 0.8, px + (x - sx) * k)); S.p.ty = Math.max(54, Math.min(H - 28, py + (y - sy) * k));
    }
    function mine(list) { for (var i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i]; return null; }
    el.addEventListener('touchstart', function (e) { e.preventDefault(); if (id !== null || !S) return; var t = e.changedTouches[0]; id = t.identifier; down(t.clientX, t.clientY); }, false);
    el.addEventListener('touchmove', function (e) { e.preventDefault(); var t = mine(e.changedTouches); if (t && S && !S.over) move(t.clientX, t.clientY); }, false);
    function end(e) { if (mine(e.changedTouches)) id = null; }
    el.addEventListener('touchend', end, false); el.addEventListener('touchcancel', end, false);
    el.addEventListener('mousedown', function (e) { if (S) { mouse = true; down(e.clientX, e.clientY); } }, false);
    el.addEventListener('mousemove', function (e) { if (mouse && S && !S.over) move(e.clientX, e.clientY); }, false);
    el.addEventListener('mouseup', function () { mouse = false; }, false);
    el.addEventListener('mouseleave', function () { mouse = false; }, false);
  }
  function bindSkill() {
    var b = $('sh-sp');
    b.addEventListener('touchstart', function (e) { e.preventDefault(); useSkill(); }, false);
    b.addEventListener('mousedown', useSkill, false);
  }

  GAMES.register({
    id: 'shoot',
    name: 'ぷにまるシューティング',
    desc: '5つの ステージと きょだいボスに ちょうせん！',
    cost: 0,                       // しゅつげきの ときに はらう
    costText: '1かい ★' + COST,
    confirmQuit: null,
    icon: function () {
      return '<svg viewBox="0 0 100 100"><circle cx="30" cy="55" r="20" fill="#8fd3f4"/><circle cx="25" cy="52" r="3" fill="#333"/><circle cx="37" cy="52" r="3" fill="#333"/>' +
        '<circle cx="62" cy="55" r="6" fill="#ff9800"/><circle cx="80" cy="55" r="6" fill="#ff9800"/><path d="M78 22 l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 Z" fill="#ffd23f"/></svg>';
    },
    start: function (el) {
      area = el; game = this; pics = {}; quality = 1;
      keyFn = function (e) {
        if (!S) return;
        if (/^Arrow/.test(e.key)) { S.keys[e.key] = e.type === 'keydown'; e.preventDefault(); }
        else if (e.key === ' ' && e.type === 'keydown') { useSkill(); e.preventDefault(); }
      };
      document.addEventListener('keydown', keyFn, false);
      document.addEventListener('keyup', keyFn, false);
      showMenu();
    },
    resize: fit,
    stop: function () {
      stopPlay(); MUSIC.stop();
      document.removeEventListener('keydown', keyFn, false);
      document.removeEventListener('keyup', keyFn, false);
      area = null; pics = {}; layers = ready = null;
    }
  });
})();
