// 수나공방 사업 진행표 (캘린더 · 미술키트 · 플래너) — 오프라인 저장과 새 버전 받기
const PREFIX = 'suna-planner-v';
const CACHE_NAME = PREFIX + '35';
const ASSETS = ['./', './index.html', './planner.html', './artkit.html', './manifest.json', './icon-192.png', './icon-512.png'];
const PAGES = ['', 'index.html', 'planner.html', 'artkit.html'].map(function (p) { return new URL('./' + p, self.location).pathname; });

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    // 같은 주소를 쓰는 다른 앱(미술키트 등)의 저장본은 건드리지 않아요.
    const old = (await caches.keys()).filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE_NAME; });
    await Promise.all(old.map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
    // 달력이 따로 있던 예전 플래너(v34까지)를 보고 있으면 새 화면으로 한 번 바꿔 줘요.
    if (!old.some(function (k) { return Number(k.slice(PREFIX.length)) <= 34; })) return;
    const wins = await self.clients.matchAll({ type: 'window' });
    // 여기서 기다리면 새 화면 요청이 이 준비가 끝나기를 서로 기다리게 되니, 시키기만 하고 끝내요.
    wins.forEach(function (c) {
      if (c.frameType === 'top-level' && PAGES.indexOf(new URL(c.url).pathname) >= 0) c.navigate(c.url).catch(function () {});
    });
  })());
});

self.addEventListener('fetch', function (event) {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (PAGES.indexOf(url.pathname) < 0) {
    event.respondWith(caches.match(event.request).then(function (cached) { return cached || fetch(event.request); }));
    return;
  }
  // 앱 화면은 새 버전을 먼저 받고, 3초 안에 안 오거나 인터넷이 없으면 저장해 둔 것을 보여줘요.
  event.respondWith((async function () {
    const cache = await caches.open(CACHE_NAME), key = url.origin + url.pathname;
    const net = fetch(key, { cache: 'no-cache' }).then(function (res) {
      if (res.ok) cache.put(key, res.clone());
      return res;
    });
    event.waitUntil(net.catch(function () {}));
    const saved = await cache.match(key);
    if (!saved) return net;
    const late = new Promise(function (ok) { setTimeout(function () { ok(saved); }, 3000); });
    return Promise.race([net.then(function (r) { return r.ok ? r : saved; }, function () { return saved; }), late]);
  })());
});
