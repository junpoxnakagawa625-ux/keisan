/*
 * ホーム画面の キャラを 3Dにする（ほかの画面は 2Dのまま）
 * 3Dの形が まだない子・おしゃれをつけている子・3Dが出せない端末では、いままでの 2Dの絵が そのまま出ます。
 * 保存データは 読むだけで、書きかえません。
 */
var HOME3D = (function () {
  'use strict';
  // 3Dがある キャラと 段階（増やすときは ここに足す）
  var FORMS = { puniryu: ['egg', 'baby', 'child'] };
  var box = null, pet = null, now = '', ready = false, broken = false, host = null;

  function mark(on) { host.className = host.className.replace(/ ?in3d/g, '') + (on ? ' in3d' : ''); }
  function clear() { if (pet) pet.destroy(); pet = null; now = ''; ready = false; if (box && box.parentNode) box.parentNode.removeChild(box); }
  function dressed(wear) { for (var k in wear) if (wear[k]) return true; return false; }

  // el の中には、もう 2Dの絵が 入っている
  function show(el, id, stage, wear, joy) {
    host = el;
    var form = FORMS[id] && FORMS[id][stage];
    if (broken || !form || stage > 0 && dressed(wear)) { clear(); mark(false); return; }
    if (now !== form) {
      clear(); mark(false); now = form;
      box = document.createElement('div'); box.className = 'home3d';
      pet = CHARA3D.mount(box, {
        form: form,
        onReady: function () { ready = true; mark(true); },
        onFail: function () { broken = true; pet = null; clear(); mark(false); }
      });
    }
    el.appendChild(box);
    if (ready) mark(true);
    if (joy) { if (ready) pet.joy(); else later(pet, 0); }
  }
  // まだ 読みこみ中なら、出てから よろこぶ
  function later(p, n) { setTimeout(function () { if (p !== pet || n > 50) return; if (ready) p.joy(); else later(p, n + 1); }, 200); }

  return { show: show, FORMS: FORMS, info: function () { return pet && pet.info(); } };
})();
