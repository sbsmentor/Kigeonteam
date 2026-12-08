// 5팀 영업관리 앱(홈 화면에 설치) — 화면은 항상 최신 버전을 먼저 받고, 인터넷이 끊겼을 때만 마지막 화면을 보여 줌
const C = 'kg5-shell-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;   // 인트라넷·파이어베이스 등은 건드리지 않음
  if (r.mode !== 'navigate' && !/\.(html|png|jpg|webmanifest)$/.test(new URL(r.url).pathname)) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./', { ignoreSearch: true }))));
});
