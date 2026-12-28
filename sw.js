/*
 * オフラインでも動くようにするしくみ。
 * アプリを直したときは、下の 'keisan-v1' の数字を 'keisan-v8' のように増やしてください。
 * （増やさないと、タブレットに古いままの画面が残ります）
 */
var CACHE = 'keisan-v17';
var FILES = ['./', './index.html', './style.css', './app.js', './characters.js', './problems.js', './sound.js', './voices.js',
  './games.js',
  './chara3d-models.js',
  './chara3d.js',
  './home3d.js',
  './three/three.min.js',
  './charas.js',
  './game-care.js',
  './game-quest.js',
  './game-puzzle.js',
  './game-shoot.js',
  './games.css',
             './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { 
    // タブレットが おぼえている 古いファイルを つかわず、かならず 新しいものを とりに行く
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }));
  self.skipWaiting();
});
// 消すのは、けいさんドリルの 古いデータだけ（おなじ場所にある ほかのアプリのデータは 消さない）
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('keisan-') === 0 && k !== CACHE; })
                           .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request); }));
});
