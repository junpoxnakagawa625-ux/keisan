/* ホームの3Dの検査：ドリルを解いてもどると喜ぶ・2Dに戻る条件・保存データ・オフライン */
const { chromium } = require('playwright'), assert = require('assert'), U = process.env.URL || 'http://localhost:8770/', out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  const save = (o) => JSON.stringify(Object.assign({ points: 700, current: 'puniryu', exp: { puniryu: 0 }, plays: 3, totalCorrect: 20, best: {}, charas: ['puniryu'], newFriends: false, names: {}, tab: 4, sec: 'calc', qcount: 5, bestV: 2, wear: {}, reached: { puniryu: 0 } }, o));
  const kid = { exp: { puniryu: 450 }, reached: { puniryu: 2 } };
  async function open(name, data, size, init, sw) {
    const c = await b.newContext({ viewport: size || { width: 1024, height: 768 }, serviceWorkers: sw ? 'allow' : 'block' }), p = await c.newPage(); p.on('pageerror', e => bad.push(name + ' ' + e.message));
    await p.addInitScript(d => { if (!localStorage.getItem('keisan-v1-grade4')) localStorage.setItem('keisan-v1-grade4', d); }, save(data)); if (init) await p.addInitScript(init);
    await p.goto(U); await p.click('.g4'); return p;
  }
  const on = p => p.waitForSelector('#home-chara.in3d .c3d-canvas', { timeout: 25000 }), shot = async (p, n) => { if (out) { await p.waitForTimeout(400); await p.screenshot({ path: out + '/h_' + n + '.png' }); } };
  const two = async p => { await p.waitForTimeout(1500); assert.equal(await p.locator('#home-chara.in3d').count(), 0); assert(await p.isVisible('#home-chara svg')); };
  const T = {
    async ドリル() {
      const p = await open('ドリル', kid); await on(p); const before = await p.evaluate(() => localStorage.getItem('keisan-v1-grade4')); assert.deepEqual(JSON.parse(before), JSON.parse(save(kid)), 'ホームを開いただけでは保存データが変わらない'); await shot(p, 'child');
      await p.click('#home-chara'); await p.waitForFunction(() => document.getElementById('home-bubble').className.includes('show'));
      // 正解を入れるため、問題を決まったものにする
      await p.evaluate(() => { let n = 1; PROBLEMS.makeOne = () => ({ text: (n++) + ' + 0', keys: [], ans: 1 }); PROBLEMS.check = () => 'ok'; });
      await p.click('.unit-btn'); for (let i = 0; i < 5; i++) { await p.waitForFunction(i => document.getElementById('drill-count').textContent == i + 1 && !/show/.test(document.getElementById('feedback').className), i); await p.click('[data-key="1"]'); await p.click('[data-key=ok]'); if (!i) { assert.equal(await p.locator('#fb-chara svg').count(), 1); assert.equal(await p.locator('#fb-chara canvas').count(), 0, '問題の画面は2Dのまま'); } }
      await p.waitForSelector('#screen-result.active'); assert.equal(await p.locator('#result-chara canvas').count(), 0, '結果も2Dのまま'); await p.click('#result-home');
      let top = 0; for (let i = 0; i < 25; i++) { await p.waitForTimeout(80); const h = await p.evaluate(() => HOME3D.info().y); if (h > top) { top = h; if (out && h > .3) await p.screenshot({ path: out + '/h_joy.png' }); } } assert(top > .4, 'もどると喜ぶ ' + top);
      const d = JSON.parse(await p.evaluate(() => localStorage.getItem('keisan-v1-grade4'))); assert.equal(d.points, 760); assert.equal(d.exp.puniryu, 510); assert.deepEqual(Object.keys(d).sort(), Object.keys(JSON.parse(save(kid))).sort(), '保存の項目は同じ');
      await p.click('#home-games'); await p.click('#games-back'); await on(p); await p.waitForTimeout(400); assert.equal(await p.locator('canvas.c3d-canvas').count(), 1); assert((await p.evaluate(() => HOME3D.info().y)) < .05, '2回目は跳ねない');
    },
    async たまご() { const p = await open('たまご', {}); await on(p); await shot(p, 'egg'); },
    async あかちゃん() { const p = await open('あかちゃん', { exp: { puniryu: 150 }, reached: { puniryu: 1 } }, { width: 768, height: 1024 }); await on(p); await shot(p, 'baby'); },
    async 小さい横() { const p = await open('小さい横', kid, { width: 740, height: 360 }); await on(p); await shot(p, 'small'); },
    async 進化後() { const p = await open('進化後', { exp: { puniryu: 5000 }, reached: { puniryu: 4 } }); await on(p); await shot(p, 'dragon'); },
    async 進化後の縦() { const p = await open('縦', { current: 'pokka', charas: ['puniryu', 'pokka'], exp: { puniryu: 0, pokka: 5000 }, reached: { puniryu: 0, pokka: 4 } }, { width: 390, height: 844 }); await on(p); await shot(p, 'trexphone'); },
    async きせかえ() { // おしゃれ・なかまを かえたら 3Dも かわる
      const p = await open('きせかえ', Object.assign({}, kid, { charas: ['puniryu', 'fuwarin'], exp: { puniryu: 450, fuwarin: 450 }, reached: { puniryu: 2, fuwarin: 2 } })); await on(p); const a = await p.evaluate(() => HOME3D.info().triangles);
      await p.evaluate(() => { APP.data().wear = { head: 'hat', neck: 'scarf' }; APP.home(); }); await p.waitForFunction(a => HOME3D.info() && HOME3D.info().triangles > a, a); assert.equal(await p.locator('canvas.c3d-canvas').count(), 1); await shot(p, 'wear');
      await p.click('#home-friends'); await p.click('[data-pick=fuwarin]'); await p.evaluate(() => APP.home()); await on(p); await shot(p, 'ghost');
    },
    async 全員の形() { // 全キャラ・全段階・全おしゃれの 形が こわれていないか
      const p = await open('全員', kid); await on(p);
      const r = await p.evaluate(() => { const out = [], K = CHARA3D.tools(), mat = new THREE.MeshBasicMaterial(); let n = 0; const combos = [{}, ...ACCESSORIES.map(a => ({ [a.slot]: a.id }))];
        CHARACTERS.forEach(c => { if (!CHARA3D_MODELS.has(c.id, 0)) out.push(c.id + ' の3Dがない'); c.stages.forEach((_, st) => { let base = 0; combos.forEach((w, i) => { if (!st && i) return; const P = CHARA3D_MODELS.make(K, mat, c.id, st, w); let v = 0; P.root.traverse(o => { if (o.geometry) { const a = o.geometry.attributes; for (const k of ['position', 'normal']) for (const x of a[k].array) if (!isFinite(x)) { out.push(c.id + st + JSON.stringify(w) + ' ' + k); break; } v += a.position.count; o.geometry.dispose(); } }); if (!i) base = v; if (P.h > 2.9 || P.h < .9) out.push(c.id + st + ' 高さ ' + P.h); n++; }); }); }); return { out, n }; });
      assert.deepEqual(r.out, []); assert.equal(r.n, 7 * (1 + 4 * 9)); },
    async 三Dなし() { const p = await open('3Dなし', kid, null, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : g.apply(this, arguments); }; }); await two(p); await p.click('#home-chara', { force: true }); },
    async オフライン() { const p = await open('オフライン', kid, null, null, true); await on(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => (await (await caches.open('keisan-v17')).keys()).length >= 20); await p.context().setOffline(true); await p.reload(); await p.click('.g4'); await on(p); }
  };
  const run = async ks => { for (const k of ks) try { await T[k](); console.log('ok', k); } catch (e) { bad.push(k + '：' + e.message.split('\n').slice(0, 3).join(' ')); } };
  T.スマホ縦 = async () => { const p = await open('スマホ縦', kid, { width: 390, height: 844 }); await on(p); await shot(p, 'phone'); };
  await run(['ドリル']); await Promise.all([run(['たまご', '進化後', '三Dなし', 'きせかえ']), run(['あかちゃん', '進化後の縦', '小さい横', 'スマホ縦'])]); await run(['オフライン', '全員の形']);
  await b.close(); if (bad.length) { console.log(bad.join('\n')); process.exit(1); } console.log('OK：ホームの3D');
})();
