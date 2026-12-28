/* 3Dためし版の検査： python3 -m http.server 8770 を動かしてから  NODE_PATH=$(npm root -g) node tests/3d.js [画像の出力先] */
const { chromium } = require('playwright'), assert = require('assert'), U = process.env.URL || 'http://localhost:8770/', out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  async function page(name, q, size, before) {
    const c = await b.newContext({ viewport: size || { width: 480, height: 640 }, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(); p.hosts = new Set();
    p.on('pageerror', e => bad.push(name + ' ' + e.message)); p.on('request', r => { if (/^http/.test(r.url())) p.hosts.add(new URL(r.url()).host); });
    if (before) await before(p, c); await p.goto(U + '3d-test.html?q=' + q); return p;
  }
  const three = p => p.waitForSelector('.c3d-canvas', { timeout: 25000 }), text = p => p.textContent('#now');
  const flat = async (p, n) => { await p.waitForFunction(() => /2D/.test(document.getElementById('now').textContent), null, { timeout: 45000 }); assert(await p.isVisible('#two svg'), n + '：2Dの絵が出る'); assert.equal(await p.locator('.c3d-canvas').count(), 0, n); await p.click('#ok'); };
  const T = {
    async 動き() {
      const p = await page('動き', '0', null, p => p.addInitScript(() => { localStorage.setItem('keisan-v1-grade4', '{"points":123}'); }));
      await three(p); assert(!await p.isVisible('#two'), '3Dが出たら2Dはかくれる'); await p.waitForTimeout(500); if (out) await p.screenshot({ path: out + '/n0.png' });
      await p.mouse.move(150, 200); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(150 + i * 40, 200); await p.waitForTimeout(40); }
      const y = await p.evaluate(() => PET.info().yaw); assert(y > 1.5, 'なぞると回る ' + y); if (out) await p.screenshot({ path: out + '/n1.png' }); await p.mouse.up();
      await p.click('#ok'); let top = 0; for (let i = 0; i < 14; i++) { await p.waitForTimeout(100); const h = await p.evaluate(() => PET.info().y); if (h > top) { top = h; if (out) await p.screenshot({ path: out + '/n2.png' }); } } assert(top > 0.4, 'ジャンプする ' + top);
      await p.waitForFunction(() => Math.abs(Math.sin(PET.info().yaw / 2)) < .05, null, { timeout: 15000 });   // 正面にもどる
      assert.equal(await p.evaluate(() => JSON.stringify(localStorage)), '{"keisan-v1-grade4":"{\\"points\\":123}"}', '保存データはそのまま');
      assert.equal(p.hosts.size, 1, '外と通信しない');
    },
    async 軽い画質() { const p = await page('軽い', '3', { width: 900, height: 420 }); await three(p); await p.waitForTimeout(500); if (out) await p.screenshot({ path: out + '/n3.png' }); assert.match(await text(p), /とてもかるい/); },
    async 自動で下がる() { // 1コマに時間がかかる端末のまね
      const p = await page('自動', 'auto', null, p => p.addInitScript(() => { const r = window.requestAnimationFrame; window.requestAnimationFrame = f => setTimeout(() => r(f), 45); }));
      await three(p); await p.waitForFunction(() => PET && PET.info() && PET.info().level === 3, null, { timeout: 40000 }); assert.equal(await p.locator('.c3d-canvas').count(), 1); if (out) await p.screenshot({ path: out + '/n4.png' }); },
    async 重すぎる() { const p = await page('重すぎ', 'auto', null, p => p.addInitScript(() => { const r = window.requestAnimationFrame; window.requestAnimationFrame = f => setTimeout(() => r(f), 180); })); await flat(p, '重すぎる'); assert.match(await text(p), /重い/); },
    async WebGLなし() { const p = await page('WebGLなし', 'auto', null, p => p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : g.apply(this, arguments); }; })); await flat(p, 'WebGLなし'); },
    async 部品なし() { const p = await page('部品なし', 'auto', null, p => p.route('**/three.min.js', r => r.abort())); await flat(p, '部品なし'); },
    async 途中で止まる() { const p = await page('停止', '2'); await three(p); await p.evaluate(() => document.querySelector('.c3d-canvas').getContext('webgl2') || 0); await p.evaluate(() => document.querySelector('.c3d-canvas').dispatchEvent(new Event('webglcontextlost', { cancelable: true }))); await flat(p, '停止'); }
  };
  const run = async ks => { for (const k of ks) try { await T[k](); console.log('ok', k); } catch (e) { bad.push(k + '：' + e.message.split('\n')[0]); } };
  await run(['動き']); await Promise.all([run(['軽い画質', '途中で止まる']), run(['WebGLなし', '部品なし', '重すぎる'])]); await run(['自動で下がる']);
  await b.close(); if (bad.length) { console.log(bad.join('\n')); process.exit(1); } console.log('OK：3Dためし版');
})();
