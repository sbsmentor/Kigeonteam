// 5팀 영업관리 앱(홈 화면에 설치) — 화면은 항상 최신 버전을 먼저 받고, 인터넷이 끊겼을 때만 마지막 화면을 보여 줌
const C = 'kg5-shell-v2';   // v2: 알림 누르면 그 일정 열기
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;   // 인트라넷·파이어베이스 등은 건드리지 않음
  if (r.mode !== 'navigate' && !/\.(html|png|jpg|webmanifest)$/.test(new URL(r.url).pathname)) return;
  e.respondWith(fetch(r.mode === 'navigate' || /\.html$/.test(new URL(r.url).pathname) ? new Request(r, { cache: 'no-cache' }) : r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./', { ignoreSearch: true }))));
});
// 알림을 누르면: 이미 열린 우리 사이트 창을 맨 앞으로, 없으면 새로 열기
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './#calendar', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (e.action === 'done' && c) { c.postMessage({ t: 'alDone', k: (e.notification.data || {}).al }); return; }   // 알림의 [완료]: 창을 앞으로 가져오지 않고 완료만
    if (c) { try { c.postMessage({ t: 'openEv', url }); } catch (x) {} return c.focus().catch(() => self.clients.openWindow(url)); }   // 열린 창이면 그 일정을 열라고 알림
    return self.clients.openWindow(url);
  }));
});
// (3단계용) 서버에서 보내는 푸시 알림 받기
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: e.data && e.data.text() }; }
  const n = d.notification || d; const title = n.title || '5팀 영업관리';
  e.waitUntil(self.registration.showNotification(title, { body: n.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: n.tag || (d.data && d.data.tag) || undefined, renotify: true, vibrate: [300, 120, 300, 120, 300], data: { url: (d.data && d.data.url) || './#calendar' } }));
});
