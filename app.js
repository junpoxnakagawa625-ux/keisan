/*
 * けいさんドリル 本体（画面の動き）
 * 問題の中身は problems.js、キャラは characters.js にあります。
 * 古いタブレットでも動くように、むずかしい書き方は使っていません。
 */
(function () {
  'use strict';

  // ===== 設定（ここの数字を変えると調整できます） =====
  var QUESTION_COUNTS = [5, 10, 20]; // えらべる 1回の問題数
  var DEFAULT_COUNT = 10;           // さいしょの 1回の問題数
  var POINT_PER_CORRECT = 10;    // 1問正解でもらえるポイント
  var WRONG_PENALTY = 5;         // 1問まちがえると へる ポイント（その場で へります）
  var BONUS_PER_QUESTION = 2;    // 全問正解のボーナス（問題数 × この数。10問なら 20）
  var MAX_INPUT = 8;             // 入力できる文字数
  var STORE_PREFIX = 'keisan-v1-grade';
  var KEY_LABEL = { '.': '.', 'r': 'あまり', 'f': 'ぶんの', 't': 'と' };
  // 子どもの名前（学年ごと）。名前を変えたいときは、ここを書きかえます
  var PLAYER_NAMES = { '2': 'あやと', '4': 'りんたろう' };
  var LEVEL_STEP = 100;          // 何ポイントごとにレベルが1つ上がるか
  // 前の版の進化の目安（前の版で進化した姿を、そのまま残すために使います）
  var OLD_STAGE_NEEDS = [0, 30, 150, 400, 800];
  var STARTER = 'puniryu';       // さいしょから いる キャラ

  // ===== 保存（タブレットの中だけに保存） =====
  function defaultData() {
    return { points: 0, current: STARTER, exp: {}, plays: 0, totalCorrect: 0, best: {} };
  }
  function loadData(grade) {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(STORE_PREFIX + grade)); } catch (e) { d = null; }
    var fresh = false;
    if (!d || typeof d !== 'object') { d = defaultData(); fresh = true; }
    // なかま（もっている キャラ）。まえの 版の ぷにまるは そのまま のこし、新しい ぷにまるを たまごから
    if (!d.charas) {
      d.charas = fresh ? [STARTER] : ['puni', STARTER];
      d.current = STARTER;
      d.newFriends = !fresh;
    }
    if (!d.names) d.names = {};
    if (!d.exp) d.exp = {};
    if (!d.best) d.best = {};
    if (!d.tab) d.tab = +grade;
    if (!d.sec) d.sec = 'calc';
    if (QUESTION_COUNTS.indexOf(d.qcount) < 0) d.qcount = DEFAULT_COUNT;
    // さいこう記録を「10問中いくつ」から「何点（100点まんてん）」に変える
    if (d.bestV !== 2) {
      for (var b in d.best) d.best[b] = Math.round(d.best[b] * 10);
      d.bestV = 2;
    }
    if (!d.wear) d.wear = {};
    if (!findChara(d.current) || d.charas.indexOf(d.current) < 0) d.current = d.charas[0];
    if (!d.exp[d.current]) d.exp[d.current] = 0;
    // reached: これまでに進化した いちばん大きい段階（あとから目安を変えても、もどらないように）
    if (!d.reached) {
      d.reached = {};
      for (var id in d.exp) {
        var st = 0;
        for (var i = 0; i < OLD_STAGE_NEEDS.length; i++) if (d.exp[id] >= OLD_STAGE_NEEDS[i]) st = i;
        d.reached[id] = st;
      }
      saveData(grade, d);
    }
    return d;
  }
  function saveData(grade, d) {
    try { localStorage.setItem(STORE_PREFIX + grade, JSON.stringify(d)); } catch (e) { /* 保存できない環境 */ }
  }

  // ===== キャラクター =====
  function findChara(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return null;
  }
  function stageOf(chara, exp) {
    var st = 0;
    for (var i = 0; i < chara.stages.length; i++) if (exp >= chara.stages[i].need) st = i;
    return st;
  }
  // いまの段階（ポイントの段階と、これまでに進化した段階の大きいほう）
  function curStage(d, c) {
    var st = stageOf(c, d.exp[c.id] || 0), r = (d.reached && d.reached[c.id]) || 0;
    return Math.max(st, Math.min(r, c.stages.length - 1));
  }
  function levelOf(d, c) { return Math.floor((d.exp[c.id] || 0) / LEVEL_STEP) + 1; }
  function renderChara(el, d) {
    var c = findChara(d.current);
    var st = curStage(d, c);
    el.innerHTML = c.draw(st, d.wear);
    return { chara: c, stage: st };
  }
  function charaName(c, d) { return (d.names && d.names[c.id]) || c.name; }
  function charaLabel(c, st, d) {
    return charaName(c, d) + '（' + c.stages[st].title + '）<span class="lv">Lv.' + levelOf(d, c) + '</span>';
  }

  // ===== 式の表示（[2/5] を縦の分数にする） =====
  function fracHtml(n, d) {
    return '<span class="frac"><span class="fn">' + n + '</span><span class="fd">' + d + '</span></span>';
  }
  function mathHtml(text) {
    return text.replace(/\[(\d+)\/(\d+)\]/g, function (all, n, d) { return fracHtml(n, d); });
  }
  // 入力中の文字を表示用にする（例: 1t5f2 → 1と 5ぶんの2 を縦の分数で）
  function inputHtml(s) {
    if (s === '') return '?';
    var fi = s.indexOf('f');
    if (fi >= 0) {
      var ti = s.indexOf('t');
      var whole = ti >= 0 ? s.slice(0, ti) : '';
      var den = s.slice(ti >= 0 ? ti + 1 : 0, fi);
      var num = s.slice(fi + 1);
      return whole + fracHtml(num === '' ? '<span class="ph">?</span>' : num, den);
    }
    return s.replace('r', '<span class="amari">あまり</span>').replace('t', '<span class="amari">と</span>');
  }
  function plainLength(text) { return text.replace(/\[(\d+)\/(\d+)\]/g, '$1').length; }

  // ===== キャラがしゃべる（声＋ふきだし） =====
  var bubbleTimers = {};
  function pickLine(list) { return list[Math.floor(Math.random() * list.length)]; }
  // kind: correct / wrong / tap / great / ok / evolve
  // keep が true なら、ふきだしを消さずに残す
  function speak(kind, bubbleId, keep) {
    var c = findChara(state.data.current);
    var st = curStage(state.data, c);
    var lines = c.lines || {}, text;
    if (st === 0) {
      text = pickLine(lines.egg || ['……']);
      SOUND.eggKnock();
    } else {
      text = pickLine(lines[kind] || ['♪']);
      SOUND.say(text, (c.voiceRate && c.voiceRate[st]) || 1, (c.voice && c.voice[st]) || 800);
    }
    var el = $(bubbleId);
    if (!el) return;
    el.textContent = text;
    el.className = el.className.replace(/ ?show/g, '') + ' show';
    clearTimeout(bubbleTimers[bubbleId]);
    if (!keep) bubbleTimers[bubbleId] = setTimeout(function () { hideBubble(bubbleId); }, 2600);
  }
  // 少しあとでしゃべる（そのあいだに画面が変わっていたら、しゃべらない）
  function speakLater(ms, kind, bubbleId, keep) {
    var idx = state.index, screen = currentScreen();
    setTimeout(function () {
      if (currentScreen() !== screen || state.index !== idx) return;
      if (screen === 'drill' && !/show/.test($('feedback').className)) return;
      speak(kind, bubbleId, keep);
    }, ms);
  }
  function currentScreen() {
    var a = document.querySelector('.screen.active');
    return a ? a.id.replace('screen-', '') : '';
  }
  function hideBubble(id) { var el = $(id); if (el) el.className = el.className.replace(/ ?show/g, ''); }
  function jump(el) {
    el.className = el.className.replace(/ ?jump/g, '');
    void el.offsetWidth;  // アニメーションをもう一度動かすため
    el.className += ' jump';
  }

  // 音のON/OFFボタンの表示を合わせる
  function updateSoundButtons() {
    var list = document.querySelectorAll('[data-sound]');
    for (var i = 0; i < list.length; i++) {
      list[i].textContent = SOUND.isOn() ? 'おと：あり' : 'おと：なし';
      list[i].className = list[i].className.replace(/ ?off/g, '') + (SOUND.isOn() ? '' : ' off');
    }
  }

  // ===== 画面の切りかえ =====
  function $(id) { return document.getElementById(id); }
  function show(name) {
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].className = 'screen';
    $('screen-' + name).className = 'screen active';
  }
  function onTap(el, fn) { el.addEventListener('click', fn, false); }

  // ===== 状態 =====
  var state = { grade: null, data: null, unit: null, questions: [], index: 0, input: '', correct: 0, busy: false, stageBefore: 0 };

  // ----- 学年えらび -----
  function showSelect() {
    ['2', '4'].forEach(function (g) {
      var d = loadData(g);
      renderChara($('sel-chara-' + g), d);
      $('sel-pt-' + g).textContent = '★ ' + d.points;
      $('sel-name-' + g).textContent = PLAYER_NAMES[g];
    });
    show('select');
  }

  // ----- ホーム -----
  function showHome() {
    var d = state.data;
    $('home-grade').innerHTML = PLAYER_NAMES[state.grade] + '<span class="tb-grade">（' + state.grade + '年）</span>';
    $('home-points').textContent = d.points;
    var r = renderChara($('home-chara'), d);
    // 3Dで出せるときは、2Dの絵と入れかわる（ドリルで せいかいして もどったら よろこぶ）
    if (window.HOME3D) HOME3D.show($('home-chara'), r.chara.id, r.stage, d.wear, state.joy);
    state.joy = false;
    $('home-chara-name').innerHTML = charaLabel(r.chara, r.stage, d).replace('<span class="lv">', '<span class="pen">✎</span><span class="lv">');
    if (d.newFriends && window.GAMES) {
      d.newFriends = false; saveData(state.grade, d);
      setTimeout(function () {
        GAMES.modal('あたらしい <b>ぷにまるの たまご</b>が とどいたよ！<br><small>キングの ぷにまるは「なかま」に いるよ。<br>たまごも、ほかの なかまも みてみよう！</small>',
          [{ label: 'あとで' }, { label: 'なかまを みる', main: true, fn: function () { CHARAS.open(); } }]);
      }, 300);
    }
    var exp = d.exp[r.chara.id] || 0;
    var next = r.chara.stages[r.stage + 1];
    if (next) {
      var base = r.chara.stages[r.stage].need;
      var pct = Math.floor((exp - base) / (next.need - base) * 100);
      pct = Math.max(0, Math.min(100, pct));
      $('home-exp-fill').style.width = pct + '%';
      $('home-exp-text').textContent = 'つぎの しんかまで あと ' + (next.need - exp);
    } else {
      $('home-exp-fill').style.width = '100%';
      $('home-exp-text').textContent = 'さいごまで そだったよ！';
    }
    renderTabs();
    renderCount();
    show('home');
  }

  function renderCount() {
    var list = document.querySelectorAll('[data-qn]');
    for (var i = 0; i < list.length; i++) {
      list[i].className = 'qn-btn' + (+list[i].getAttribute('data-qn') === state.data.qcount ? ' on' : '');
    }
  }

  function renderTabs() {
    var d = state.data, own = +state.grade, tab = d.tab, html = '';
    for (var g = 1; g <= 6; g++) {
      html += '<button class="tab' + (g === tab ? ' on' : '') + (g === own ? ' own' : '') + '" data-tab="' + g + '">' + g + '年</button>';
    }
    $('grade-tabs').innerHTML = html;
    var note = $('tab-note');
    if (tab < own) { note.textContent = 'ふくしゅう（まえの 学年）'; note.className = 'tab-note review'; }
    else if (tab > own) { note.textContent = 'よしゅう（つぎの 学年）'; note.className = 'tab-note preview'; }
    else { note.textContent = 'いまの 学年'; note.className = 'tab-note'; }

    $('sec-calc').className = 'sec-btn' + (d.sec === 'calc' ? ' on' : '');
    $('sec-apply').className = 'sec-btn' + (d.sec === 'apply' ? ' on' : '');

    var all = PROBLEMS.UNITS[tab], units = [];
    for (var j = 0; j < all.length; j++) if (all[j].cat === d.sec) units.push(all[j]);
    html = '';
    for (var i = 0; i < units.length; i++) {
      var u = units[i], best = d.best[u.id], b = '';
      if (best === 100) b = '<span class="u-best perfect">★ まんてん</span>';
      else if (best !== undefined) b = '<span class="u-best">さいこう ' + best + 'てん</span>';
      html += '<button class="unit-btn c' + (i % 4) + (u.mix ? ' mix' : '') + '" data-unit="' + u.id + '"><span class="u-label">' + u.label + '</span>' + b + '</button>';
    }
    $('unit-grid').innerHTML = html;
    $('unit-grid').className = 'unit-grid' + (units.length > 8 ? ' three' : '');
  }

  // ----- ドリル -----
  function startDrill(unitId) {
    state.unit = unitId;
    state.questions = [];
    var used = {}, tries = 0;
    var total = state.data.qcount || DEFAULT_COUNT;
    while (state.questions.length < total && tries < 1000) {
      tries++;
      var item = PROBLEMS.makeOne(unitId);
      if (used[item.text]) continue;
      used[item.text] = true;
      state.questions.push(item);
    }
    state.index = 0;
    state.correct = 0;
    state.penalty = 0;
    var c = findChara(state.data.current);
    state.stageBefore = curStage(state.data, c);
    state.levelBefore = levelOf(state.data, c);
    renderChara($('fb-chara'), state.data);
    show('drill');
    showQuestion();
  }

  // その問題で使う特別なボタン（小数点・あまり・ぶんの・と）を出す
  function setupSpecialKeys(keys) {
    var col = $('sp-col'), html = '';
    if (keys.length === 1) html += '<div class="sp-space"></div>';
    for (var i = 0; i < keys.length; i++) {
      html += '<button class="key key-sp" data-key="' + keys[i] + '">' + KEY_LABEL[keys[i]] + '</button>';
    }
    col.innerHTML = html;
    col.style.display = keys.length ? '' : 'none';
  }

  function showQuestion() {
    var item = state.questions[state.index];
    state.input = '';
    state.busy = false;
    $('drill-count').textContent = state.index + 1;
    $('drill-total').textContent = state.questions.length;
    $('drill-correct').textContent = state.correct;
    var qEl = $('drill-question'), len = plainLength(item.text);
    if (item.pic) {
      qEl.innerHTML = '<div class="q-pic">' + item.pic + '</div><div class="q-txt">' + mathHtml(item.text) + '</div>';
      qEl.className = 'question word has-pic' + (len > 30 ? ' w-long' : '');
    } else if (item.word) {
      qEl.innerHTML = mathHtml(item.text);
      qEl.className = 'question word' + (len > 40 ? ' w-long' : len > 18 ? ' w-mid' : '');
    } else {
      qEl.innerHTML = mathHtml(item.text) + (item.eq === false ? '' : ' =');
      qEl.className = 'question' + (len > 13 ? ' xlong' : len > 9 ? ' long' : '');
    }
    $('drill-prefix').textContent = item.prefix || '';
    $('drill-unit').textContent = item.unit || '';
    $('drill-hint').textContent = '';
    var guide = '';
    if (item.keys.indexOf('f') >= 0) guide = '分数は「下の数」→「ぶんの」→「上の数」の じゅんに おしてね';
    else if (item.keys.indexOf('r') >= 0) guide = 'こたえ →「あまり」→ あまりの数 の じゅんに おしてね';
    $('drill-guide').textContent = guide;
    setupSpecialKeys(item.keys);
    updateAnswer();
    var p = '';
    for (var i = 0; i < state.questions.length; i++) {
      var cls = 'dot';
      if (i < state.index) cls += state.questions[i].ok ? ' ok' : ' ng';
      else if (i === state.index) cls += ' now';
      p += '<span class="' + cls + '"></span>';
    }
    $('drill-progress').innerHTML = p;
    $('drill-progress').className = 'progress' + (state.questions.length > 10 ? ' many' : '');
    $('feedback').className = 'feedback';
    hideBubble('fb-bubble');
  }

  function updateAnswer() {
    var box = $('drill-answer');
    box.innerHTML = inputHtml(state.input);
    box.className = state.input === '' ? 'answer-box empty' : 'answer-box';
  }

  function pressKey(k) {
    if (state.busy) return;
    var s = state.input, item = state.questions[state.index];
    if (k === 'del') { state.input = s.slice(0, -1); updateAnswer(); return; }
    if (k === 'ok') { submit(); return; }
    if (s.length >= MAX_INPUT) return;
    var last = s.charAt(s.length - 1), isDigit = /[0-9]/.test(k);
    var hasSep = /[rtf.]/.test(s);
    if (!isDigit) {
      if (item.keys.indexOf(k) < 0) return;
      if (k === '.') {
        if (hasSep) return;
        if (s === '') s = '0';
      } else if (k === 'r' || k === 't') {
        if (s === '' || hasSep) return;
      } else if (k === 'f') {
        if (s.indexOf('f') >= 0 || s.indexOf('.') >= 0 || s.indexOf('r') >= 0 || s === '' || last === 't') return;
      }
    } else {
      // 先頭の 0 をつづけて入れない（0.5 などはOK）
      var seg = s.split(/[rtf]/).pop();
      if (seg === '0') s = s.slice(0, -1);
    }
    state.input = s + k;
    $('drill-hint').textContent = '';
    updateAnswer();
  }

  function submit() {
    var s = state.input;
    if (s === '') { $('drill-hint').textContent = 'すうじを いれてね'; return; }
    if (/[rtf.]$/.test(s)) { $('drill-hint').textContent = 'さいごまで いれてね'; return; }
    var item = state.questions[state.index];
    var result = PROBLEMS.check(s, item);
    if (result === 'reduce') { $('drill-hint').textContent = 'あってるよ！ でも 約分（または 帯分数）に してね'; return; }
    state.busy = true;
    item.ok = result === 'ok';
    var fb = $('feedback');
    if (item.ok) {
      state.correct++;
      $('feedback-mark').textContent = '○';
      $('feedback-mark').className = 'feedback-mark good';
      $('feedback-text').textContent = 'せいかい！ +' + POINT_PER_CORRECT;
      $('feedback-next').style.display = 'none';
      fb.className = 'feedback show';
      SOUND.correct();
      speakLater(450, 'correct', 'fb-bubble', true);
      setTimeout(nextQuestion, 1600);
    } else {
      $('feedback-mark').textContent = '×';
      $('feedback-mark').className = 'feedback-mark bad';
      var ansHtml = '<b>' + mathHtml(PROBLEMS.answerText(item.ans)) + '</b>' + (item.unit ? ' ' + item.unit : '');
      if (item.word) $('feedback-text').innerHTML = 'こたえは ' + (item.prefix ? item.prefix + ' ' : '') + ansHtml;
      else if (item.eq === false) $('feedback-text').innerHTML = mathHtml(item.text) + '<br>' + item.prefix + ' ' + ansHtml;
      else $('feedback-text').innerHTML = mathHtml(item.text) + ' = ' + ansHtml;
      // まちがえたら、その場で ポイントが へる
      var d = state.data, minus = Math.min(WRONG_PENALTY, d.points);
      d.points -= minus;
      state.penalty += WRONG_PENALTY;
      saveData(state.grade, d);
      $('feedback-text').innerHTML += '<div class="fb-minus">★ −' + WRONG_PENALTY + ' ポイント</div>';
      $('feedback-next').style.display = '';
      fb.className = 'feedback show';
      SOUND.wrong();
      speakLater(650, 'wrong', 'fb-bubble', true);
    }
  }

  function nextQuestion() {
    state.index++;
    if (state.index >= state.questions.length) finishDrill();
    else showQuestion();
  }

  // ----- けっか -----
  function finishDrill() {
    var d = state.data;
    var gained = state.correct * POINT_PER_CORRECT;
    state.joy = state.correct > 0;
    var n = state.questions.length, bonus = n * BONUS_PER_QUESTION;
    var pct = Math.round(state.correct / n * 100);
    if (state.correct === n) gained += bonus;
    d.points += gained;
    // そだつ ポイントは、まちがえた ぶんを ひいた のこり
    var net = gained - state.penalty;
    d.exp[d.current] = (d.exp[d.current] || 0) + Math.max(0, net);
    d.reached[d.current] = curStage(d, findChara(d.current));
    d.plays++;
    d.totalCorrect += state.correct;
    if (d.best[state.unit] === undefined || pct > d.best[state.unit]) d.best[state.unit] = pct;
    saveData(state.grade, d);

    $('result-score').innerHTML = '<b>' + state.correct + '</b> / ' + n + ' もん せいかい';
    var msg;
    if (state.correct === n) msg = 'ぜんもん せいかい！ てんさい！';
    else if (pct >= 80) msg = 'すごい！ あと すこし！';
    else if (pct >= 50) msg = 'よく がんばったね！';
    else msg = 'つぎは もっと できるよ！';
    $('result-msg').textContent = msg;
    $('result-pt').innerHTML = '★ ' + (net >= 0 ? '+' : '−') + Math.abs(net) + ' ポイント' +
      (state.correct === n ? '（ボーナス +' + bonus + '）' : state.penalty ? '<span class="pt-minus">（まちがい −' + state.penalty + '）</span>' : '');

    var r = renderChara($('result-chara'), d);
    $('result-chara-name').innerHTML = charaLabel(r.chara, r.stage, d);
    var lvNow = levelOf(d, r.chara), kind;
    var ev = $('result-evolve');
    if (r.stage > state.stageBefore) {
      ev.textContent = 'しんか した！';
      ev.className = 'evolve-msg show';
      $('result-chara').className = 'chara-big tappable evolve';
      SOUND.evolve();
      kind = 'evolve';
    } else if (lvNow > state.levelBefore) {
      ev.textContent = 'レベル アップ！ Lv.' + lvNow;
      ev.className = 'evolve-msg show levelup';
      $('result-chara').className = 'chara-big tappable';
      if (state.correct === n) SOUND.fanfare(); else SOUND.levelup();
      kind = 'levelup';
    } else {
      ev.textContent = '';
      ev.className = 'evolve-msg';
      $('result-chara').className = 'chara-big tappable';
      if (state.correct === n) SOUND.fanfare();
      kind = pct >= 80 ? 'great' : 'ok';
    }
    hideBubble('result-bubble');
    show('result');
    speakLater(kind === 'evolve' ? 1400 : state.correct === n ? 1000 : 500, kind, 'result-bubble');
  }

  // ===== ボタンのつなぎこみ =====
  function findAttr(e, root, name) {
    var t = e.target;
    while (t && t !== root && !(t.getAttribute && t.getAttribute(name))) t = t.parentNode;
    return t && t.getAttribute ? t.getAttribute(name) : null;
  }

  function init() {
    var gb = document.querySelectorAll('.grade-btn');
    for (var i = 0; i < gb.length; i++) {
      onTap(gb[i], function () {
        SOUND.tap();
        state.grade = this.getAttribute('data-grade');
        state.data = loadData(state.grade);
        showHome();
      });
    }
    onTap($('home-back'), showSelect);
    onTap($('home-chara'), function () { jump(this); speak('tap', 'home-bubble'); });
    onTap($('result-chara'), function () { jump(this); speak('tap', 'result-bubble'); });
    var sb = document.querySelectorAll('[data-sound]');
    for (var si = 0; si < sb.length; si++) {
      onTap(sb[si], function () { SOUND.setOn(!SOUND.isOn()); updateSoundButtons(); });
    }
    updateSoundButtons();
    onTap($('grade-tabs'), function (e) {
      var g = findAttr(e, this, 'data-tab');
      if (g) { state.data.tab = +g; saveData(state.grade, state.data); renderTabs(); }
    });
    onTap($('qcount-row'), function (e) {
      var q = findAttr(e, this, 'data-qn');
      if (q) { SOUND.tap(); state.data.qcount = +q; saveData(state.grade, state.data); renderCount(); }
    });
    onTap($('sec-calc'), function () { state.data.sec = 'calc'; saveData(state.grade, state.data); renderTabs(); });
    onTap($('sec-apply'), function () { state.data.sec = 'apply'; saveData(state.grade, state.data); renderTabs(); });
    onTap($('unit-grid'), function (e) {
      var u = findAttr(e, this, 'data-unit');
      if (u) startDrill(u);
    });
    onTap($('keypad'), function (e) {
      var k = findAttr(e, this, 'data-key');
      if (k) { if (k !== 'ok' && !state.busy) SOUND.tap(); pressKey(k); }
    });
    onTap($('feedback-next'), function () { if (state.busy) nextQuestion(); });
    onTap($('drill-quit'), function () {
      if (window.confirm('とちゅうで やめる？（ポイントは もらえないよ）')) showHome();
    });
    onTap($('result-again'), function () { startDrill(state.unit); });
    onTap($('result-home'), showHome);
    onTap($('home-games'), function () { SOUND.tap(); if (window.GAMES) GAMES.openHub(); });
    onTap($('home-friends'), function () { SOUND.tap(); if (window.CHARAS) CHARAS.open(); });
    onTap($('home-chara-name'), function () { SOUND.tap(); if (window.CHARAS) CHARAS.rename(state.data.current, showHome); });

    // パソコンで試すとき用（キーボード入力）
    document.addEventListener('keydown', function (e) {
      if (!$('screen-drill').className.match(/active/)) return;
      var k = e.key;
      if (/^[0-9.]$/.test(k)) pressKey(k);
      else if (k === 'r' || k === 't') pressKey(k);
      else if (k === '/' || k === 'f') pressKey('f');
      else if (k === 'Backspace') pressKey('del');
      else if (k === 'Enter') {
        if ($('feedback').className.match(/show/)) { if ($('feedback-next').style.display !== 'none') nextQuestion(); }
        else pressKey('ok');
      }
    });

    showSelect();

    // データが消えにくいようにお願いする（対応している端末だけ）
    if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }
    // オフラインでも動くようにする（PWA）
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      try { navigator.serviceWorker.register('sw.js'); } catch (e) {}
    }
  }

  // ===== ミニゲームから使う 道具（games.js などが使います） =====
  window.APP = {
    data: function () { return state.data; },
    grade: function () { return state.grade; },
    name: function () { return PLAYER_NAMES[state.grade]; },
    save: function () { saveData(state.grade, state.data); },
    // ポイントを つかう（たりなければ false）
    spend: function (n) {
      if (state.data.points < n) return false;
      state.data.points -= n; saveData(state.grade, state.data); return true;
    },
    // ポイントを もらう（ゲームのごほうび。そだつ ポイントには ふくめない）
    gain: function (n) { state.data.points += n; saveData(state.grade, state.data); },
    charaSvg: function () { var c = findChara(state.data.current); return c.draw(curStage(state.data, c), state.data.wear); },
    stage: function () { var c = findChara(state.data.current); return curStage(state.data, c); },
    level: function () { return levelOf(state.data, findChara(state.data.current)); },
    charaName: function () { var c = findChara(state.data.current); return c.stages[curStage(state.data, c)].title; },
    // なかま画面で 使う
    findChara: findChara,
    nameOf: function (id) { return charaName(findChara(id), state.data); },
    stageOfId: function (id) { return curStage(state.data, findChara(id)); },
    levelOfId: function (id) { return levelOf(state.data, findChara(id)); },
    choose: function (id) { state.data.current = id; if (!state.data.exp[id]) state.data.exp[id] = 0; saveData(state.grade, state.data); },
    speak: speak,
    // 決まった セリフ以外を しゃべる（録音した声が なければ、ぷにぷに声）
    say: function (text, bubbleId) {
      var c = findChara(state.data.current), st = curStage(state.data, c);
      if (st === 0) SOUND.eggKnock();
      else SOUND.say(text, (c.voiceRate && c.voiceRate[st]) || 1, (c.voice && c.voice[st]) || 800);
      var el = bubbleId && $(bubbleId);
      if (!el) return;
      el.textContent = st === 0 ? '……' : text;
      el.className = el.className.replace(/ ?show/g, '') + ' show';
      clearTimeout(bubbleTimers[bubbleId]);
      bubbleTimers[bubbleId] = setTimeout(function () { hideBubble(bubbleId); }, 2600);
    },
    jump: jump,
    show: show,
    home: function () { showHome(); },
    mathHtml: mathHtml,
    onTap: onTap
  };

  init();
})();
