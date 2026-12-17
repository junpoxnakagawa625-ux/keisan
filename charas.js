/*
 * なかま画面
 *   ・もっている キャラを えらぶ（いっしょに そだてる子を かえる）
 *   ・ポイントで あたらしい たまごを かう
 *   ・キャラの なまえを かえる
 *   さいごの すがたは、そこまで そだつまで シルエットで かくします。
 */
var CHARAS = (function () {
  'use strict';
  var NAME_MAX = 8;   // なまえの 文字数の 上限

  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function open() {
    render();
    APP.show('charas');
  }

  function render() {
    var d = APP.data(), html = '';
    $('charas-points').textContent = d.points;
    CHARACTERS.forEach(function (c) {
      var owned = d.charas.indexOf(c.id) >= 0;
      if (!owned && c.price < 0) return;          // まえの 版の ぷにまるは、もっている子だけ
      var finalSvg = c.draw(4, null);
      html += '<div class="cc' + (d.current === c.id ? ' now' : '') + (owned ? '' : ' locked') + '">';
      if (owned) {
        var st = APP.stageOfId(c.id), last = c.stages.length - 1;
        html += '<div class="cc-pic">' + c.draw(st, d.wear) + '</div>' +
          '<div class="cc-name">' + esc(APP.nameOf(c.id)) + '</div>' +
          '<div class="cc-kind">' + c.kind + '・' + c.stages[st].title + '・Lv.' + APP.levelOfId(c.id) + '</div>' +
          '<div class="cc-final">' + (st >= last ? '<span class="cc-done">さいごまで そだったよ！</span>' :
            '<span class="cc-sil">' + charaSilhouette(finalSvg) + '</span><span>さいごの すがた：？？？</span>') + '</div>' +
          '<div class="cc-btns">' +
            (d.current === c.id ? '<button class="cc-btn on" disabled>いっしょに いる</button>' : '<button class="cc-btn main" data-pick="' + c.id + '">いっしょに そだてる</button>') +
            '<button class="cc-btn" data-name="' + c.id + '">なまえ ✎</button>' +
          '</div>';
      } else {
        html += '<div class="cc-pic">' + c.draw(0, null) + '</div>' +
          '<div class="cc-name">' + c.kind + '</div>' +
          '<div class="cc-kind">たまご・なにが うまれるかな？</div>' +
          '<div class="cc-final"><span class="cc-sil">' + charaSilhouette(finalSvg) + '</span><span>さいごの すがた：？？？</span></div>' +
          '<div class="cc-btns"><button class="cc-btn buy" data-buy="' + c.id + '">★' + c.price + ' で かう</button></div>';
      }
      html += '</div>';
    });
    $('charas-grid').innerHTML = html;
  }

  function pick(id) {
    APP.choose(id);
    SOUND.levelup();
    render();
    setTimeout(function () { APP.speak('tap'); }, 300);
  }

  function buy(c) {
    var d = APP.data();
    if (d.points < c.price) {
      GAMES.modal('ポイントが たりないよ。<br>あと <b>★' + (c.price - d.points) + '</b><br><small>もんだいを といて ためよう！</small>', [{ label: 'わかった', main: true }]);
      return;
    }
    GAMES.modal('<b>★' + c.price + '</b> で<br>「' + c.kind + '」の たまごを かう？<br><small>（いま ★' + d.points + '）</small>', [
      { label: 'やめる' },
      { label: 'かう！', main: true, fn: function () {
        if (!APP.spend(c.price)) return;
        d.charas.push(c.id);
        APP.choose(c.id);
        SOUND.evolve();
        render();
        setTimeout(function () {
          GAMES.modal('たまごを てに いれた！<br><small>もんだいを とくと、たまごが かえるよ。<br>「' + c.name + '」と いっしょに がんばろう！</small>',
            [{ label: 'なかまを みる' }, { label: 'ホームへ', main: true, fn: function () { APP.home(); } }]);
        }, 500);
      } }
    ]);
  }

  // なまえを かえる（done は おわったあとに よぶ）
  function rename(id, done) {
    var c = APP.findChara(id), d = APP.data();
    GAMES.modal('なまえを つけてね<br><input id="name-input" class="name-input" maxlength="' + NAME_MAX + '" value="' + esc(APP.nameOf(id)) + '">' +
      '<br><small>' + NAME_MAX + 'もじ まで。からっぽに すると「' + c.name + '」に もどるよ</small>', [
      { label: 'やめる' },
      { label: 'きめる！', main: true, fn: function () {
        var v = ($('name-input').value || '').replace(/[\s　]+/g, ' ').replace(/^ | $/g, '').slice(0, NAME_MAX);
        if (v && v !== c.name) d.names[id] = v; else delete d.names[id];
        APP.save();
        if (done) done(); else render();
      } }
    ]);
    setTimeout(function () { var el = $('name-input'); if (el) { el.focus(); try { el.select(); } catch (e) {} } }, 100);
  }

  function init() {
    $('charas-back').addEventListener('click', function () { SOUND.tap(); APP.home(); }, false);
    $('charas-grid').addEventListener('click', function (e) {
      var b = e.target;
      while (b && b !== this && !(b.getAttribute && (b.getAttribute('data-pick') || b.getAttribute('data-name') || b.getAttribute('data-buy')))) b = b.parentNode;
      if (!b || b === this) return;
      SOUND.tap();
      if (b.getAttribute('data-pick')) pick(b.getAttribute('data-pick'));
      else if (b.getAttribute('data-name')) rename(b.getAttribute('data-name'));
      else buy(APP.findChara(b.getAttribute('data-buy')));
    }, false);
  }
  init();

  return { open: open, rename: rename };
})();
