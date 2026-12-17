/*
 * ぷにまるの お世話
 *   おなか・ごきげん・きれい の 3つを お世話します。
 *   時間が たつと すこしずつ へります（ぷにまるが いなくなることは ありません）。
 *   おしゃれアイテムを 買って つけることも できます。
 */
(function () {
  'use strict';

  // ===== 設定 =====
  var DECAY = { hunger: 5, mood: 3, clean: 2 };   // 1時間に へる りょう
  var ACTIONS = [
    { id: 'food',  label: 'ごはん', cost: 10, add: { hunger: 30 },           line: ['おいしい！', 'もぐもぐ♪', 'おなか いっぱい！'], item: 'onigiri' },
    { id: 'snack', label: 'おやつ', cost: 20, add: { hunger: 15, mood: 20 }, line: ['あまくて しあわせ〜', 'クッキー だいすき！'], item: 'cookie' },
    { id: 'bath',  label: 'おふろ', cost: 0,  add: { clean: 100 },           line: ['さっぱり！', 'ぴかぴか だよ！'], item: 'bubble' },
    { id: 'play',  label: 'あそぶ', cost: 0,  add: { mood: 15, hunger: -5 }, line: ['たのしい！', 'もっと あそぼ！', 'わーい！'], item: 'ball' }
  ];
  var STATS = [
    { id: 'hunger', label: 'おなか', color: '#ff9f43' },
    { id: 'mood',   label: 'ごきげん', color: '#ff6b9a' },
    { id: 'clean',  label: 'きれい', color: '#4fb3f6' }
  ];
  var ITEM_SVG = {
    onigiri: '<svg viewBox="0 0 100 100"><path d="M50 8 C70 8 94 62 90 80 C88 92 12 92 10 80 C6 62 30 8 50 8Z" fill="#fff" stroke="#ccc" stroke-width="3"/><rect x="30" y="62" width="40" height="30" rx="4" fill="#2e4b2e"/></svg>',
    cookie: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#e0a85a" stroke="#b07a30" stroke-width="4"/><circle cx="35" cy="38" r="6" fill="#6b3d1a"/><circle cx="60" cy="32" r="5" fill="#6b3d1a"/><circle cx="62" cy="60" r="7" fill="#6b3d1a"/><circle cx="38" cy="65" r="5" fill="#6b3d1a"/></svg>',
    bubble: '<svg viewBox="0 0 100 100"><circle cx="35" cy="60" r="22" fill="rgba(160,220,255,0.6)" stroke="#7cc8f5" stroke-width="3"/><circle cx="68" cy="38" r="16" fill="rgba(160,220,255,0.6)" stroke="#7cc8f5" stroke-width="3"/><circle cx="70" cy="75" r="10" fill="rgba(160,220,255,0.6)" stroke="#7cc8f5" stroke-width="3"/></svg>',
    ball: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#ff6b6b"/><path d="M10 50 Q50 20 90 50" stroke="#fff" stroke-width="8" fill="none"/><path d="M10 50 Q50 80 90 50" stroke="#ffd23f" stroke-width="8" fill="none"/></svg>',
    heart: '<svg viewBox="0 0 100 100"><path d="M50 88 C20 66 6 50 6 32 C6 18 18 8 30 8 C40 8 47 14 50 22 C53 14 60 8 70 8 C82 8 94 18 94 32 C94 50 80 66 50 88Z" fill="#ff6b9a"/></svg>'
  };

  var ICON_BOX = { head: '-85 -175 170 80', face: '-55 -100 110 50', neck: '-75 -50 150 60' };

  var area = null, tab = 'care', timer = null;

  function $(id) { return document.getElementById(id); }
  function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }

  // ===== データ =====
  function care() {
    var d = APP.data();
    if (!d.care) d.care = { hunger: 70, mood: 70, clean: 70, t: Date.now() };
    if (!d.owned) d.owned = [];
    // へった ぶんを 計算する
    var now = Date.now(), hours = (now - (d.care.t || now)) / 3600000;
    if (hours > 0) {
      for (var k in DECAY) d.care[k] = clamp(d.care[k] - DECAY[k] * hours);
    }
    d.care.t = now;
    return d.care;
  }

  // ===== 画面 =====
  function build() {
    area.innerHTML =
      '<div class="care-left">' +
        '<div class="bubble care-bubble" id="care-bubble"></div>' +
        '<div class="care-chara tappable" id="care-chara"></div>' +
        '<div class="care-item" id="care-item"></div>' +
        '<div class="care-msg" id="care-msg"></div>' +
      '</div>' +
      '<div class="care-right">' +
        '<div class="care-stats" id="care-stats"></div>' +
        '<div class="care-tabs"><button class="care-tab" data-ctab="care">おせわ</button><button class="care-tab" data-ctab="shop">おしゃれ</button></div>' +
        '<div class="care-panel" id="care-panel"></div>' +
      '</div>';
    $('care-chara').addEventListener('click', pet, false);
    area.querySelector('.care-tabs').addEventListener('click', function (e) {
      var t = e.target.getAttribute('data-ctab');
      if (t) { SOUND.tap(); tab = t; renderPanel(); }
    }, false);
    $('care-panel').addEventListener('click', onPanel, false);
  }

  function renderChara() { $('care-chara').innerHTML = APP.charaSvg(); }

  function renderStats() {
    var c = care(), html = '';
    STATS.forEach(function (s) {
      html += '<div class="cs-row"><span class="cs-label">' + s.label + '</span>' +
        '<span class="cs-bar"><span class="cs-fill" style="width:' + c[s.id] + '%;background:' + s.color + '"></span></span>' +
        '<span class="cs-num">' + c[s.id] + '</span></div>';
    });
    $('care-stats').innerHTML = html;
    var msg = '';
    if (c.hunger < 30) msg = 'おなかが ぺこぺこ みたい…';
    else if (c.clean < 30) msg = 'おふろに はいりたい みたい';
    else if (c.mood < 30) msg = 'さみしそう… あそんであげよう';
    else if (c.hunger >= 80 && c.mood >= 80 && c.clean >= 80) msg = 'ごきげん まんてん！';
    $('care-msg').textContent = msg;
    GAMES.refreshPoints();
  }

  function renderPanel() {
    var tabs = area.querySelectorAll('.care-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].className = 'care-tab' + (tabs[i].getAttribute('data-ctab') === tab ? ' on' : '');
    var d = APP.data(), html = '';
    if (tab === 'care') {
      html += '<div class="care-actions">';
      ACTIONS.forEach(function (a) {
        html += '<button class="care-btn" data-act="' + a.id + '"><span class="cb-icon">' + ITEM_SVG[a.item] + '</span>' +
          '<span class="cb-label">' + a.label + '</span><span class="cb-cost">' + (a.cost ? '★' + a.cost : 'むりょう') + '</span></button>';
      });
      html += '</div><p class="care-tip">ぷにまるを タッチすると なでなで できるよ</p>';
    } else {
      html += '<div class="shop-list">';
      ACCESSORIES.forEach(function (a) {
        var owned = d.owned.indexOf(a.id) >= 0, worn = d.wear[a.slot] === a.id;
        var icon = '<svg viewBox="' + ICON_BOX[a.slot] + '">' + a.svg + '</svg>';
        html += '<button class="shop-item' + (worn ? ' worn' : '') + '" data-acc="' + a.id + '">' +
          '<span class="si-icon">' + icon + '</span><span class="si-name">' + a.name + '</span>' +
          '<span class="si-state">' + (worn ? 'つけてる' : owned ? 'つける' : '★' + a.price) + '</span></button>';
      });
      html += '</div>';
      if (APP.stage() === 0) html += '<p class="care-tip">たまごの あいだは、おしゃれが みえないよ</p>';
    }
    $('care-panel').innerHTML = html;
  }

  // ===== うごき =====
  function showItem(name) {
    var el = $('care-item');
    el.innerHTML = ITEM_SVG[name] || '';
    el.className = 'care-item';
    void el.offsetWidth;
    el.className = 'care-item pop' + (name === 'bubble' ? ' float' : '');
  }

  function pet() {
    var c = care();
    c.mood = clamp(c.mood + 2);
    APP.save();
    APP.jump($('care-chara'));
    showItem('heart');
    APP.speak('tap', 'care-bubble');
    renderStats();
  }

  function doAction(a) {
    var c = care();
    if (a.cost && !APP.spend(a.cost)) {
      GAMES.modal('ポイントが たりないよ。<br><small>もんだいを といて ためよう！</small>', [{ label: 'わかった', main: true }]);
      return;
    }
    for (var k in a.add) c[k] = clamp(c[k] + a.add[k]);
    APP.save();
    showItem(a.item);
    APP.jump($('care-chara'));
    SOUND.beep(660, 990, 0.15, 'sine', 0.2);
    var line = a.line[Math.floor(Math.random() * a.line.length)];
    setTimeout(function () { if (area) APP.say(line, 'care-bubble'); }, 350);
    renderStats();
  }

  function onAccessory(a) {
    var d = APP.data();
    var owned = d.owned.indexOf(a.id) >= 0;
    if (owned) {
      if (d.wear[a.slot] === a.id) delete d.wear[a.slot];
      else d.wear[a.slot] = a.id;
      APP.save();
      SOUND.beep(880, 1320, 0.12, 'triangle', 0.2);
      renderChara(); renderPanel();
      if (d.wear[a.slot] === a.id) setTimeout(function () { if (area) APP.say('にあう？', 'care-bubble'); }, 250);
      return;
    }
    if (d.points < a.price) {
      GAMES.modal('ポイントが たりないよ。<br>あと <b>★' + (a.price - d.points) + '</b>', [{ label: 'わかった', main: true }]);
      return;
    }
    GAMES.modal('<b>★' + a.price + '</b> で<br>「' + a.name + '」を かう？', [
      { label: 'やめる' },
      { label: 'かう！', main: true, fn: function () {
        if (!APP.spend(a.price)) return;
        d.owned.push(a.id);
        d.wear[a.slot] = a.id;
        APP.save();
        SOUND.levelup();
        renderChara(); renderPanel(); renderStats();
        setTimeout(function () { if (area) APP.say('ありがとう！ にあう？', 'care-bubble'); }, 400);
      } }
    ]);
  }

  function onPanel(e) {
    var b = e.target;
    while (b && b !== this && !b.getAttribute('data-act') && !b.getAttribute('data-acc')) b = b.parentNode;
    if (!b || b === this) return;
    var id = b.getAttribute('data-act');
    if (id) {
      for (var i = 0; i < ACTIONS.length; i++) if (ACTIONS[i].id === id) doAction(ACTIONS[i]);
      return;
    }
    var acc = findAccessory(b.getAttribute('data-acc'));
    if (acc) { SOUND.tap(); onAccessory(acc); }
  }

  GAMES.register({
    id: 'care',
    name: 'ぷにまるの おせわ',
    desc: 'ごはんや おふろ、おしゃれも できるよ',
    cost: 0,
    costText: 'はいるのは むりょう',
    icon: function () { return ITEM_SVG.heart; },
    start: function (el) {
      area = el;
      tab = 'care';
      build();
      care(); APP.save();
      renderChara(); renderStats(); renderPanel();
      timer = setInterval(function () { if (area) renderStats(); }, 30000);
      setTimeout(function () { if (area) APP.speak('tap', 'care-bubble'); }, 400);
    },
    stop: function () { clearInterval(timer); area = null; }
  });
})();
