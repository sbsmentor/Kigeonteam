// 5팀 영업관리 사이트 ↔ 확장 프로그램 중계: 사이트가 보낸 인트라넷 요청을 확장 프로그램(bg.js)으로 넘기고 답을 돌려줌
document.documentElement.dataset.kgwExt = '2';
document.documentElement.dataset.kgwExtB = 'b20';   // 빌드 표시 (원격으로 다시 불러왔는지 확인용)
try { document.documentElement.dataset.kgwExtVer = chrome.runtime.getManifest().version; } catch (e) {}   // 사이트가 버전을 보고 새 버전 안내
const send = (m) => new Promise(r => { try { chrome.runtime.sendMessage(m, x => r(x || { status: 0, err: chrome.runtime.lastError ? chrome.runtime.lastError.message : '응답 없음' })); } catch (e) { r({ status: 0, err: String(e) }); } });
window.addEventListener('message', async e => {
  if (e.source !== window || e.origin !== location.origin) return;
  const d = e.data || {};
  if (d.t === 'kgwx-hello') { const s = await send({ t: 'status' }); window.postMessage({ t: 'kgwx-status', ok: s.ok, user: s.user, store: s.store, at: s.at }, location.origin); return; }
  if (d.t === 'kgwx-kd') { const r = await send({ t: 'kd-push', name: d.name, day: d.day, urls: d.urls }); window.postMessage(Object.assign({ t: 'kgwx-kd-res', id: d.id }, r), location.origin); return; }   // 바이럴 → 업무도우미
  if (d.t === 'kgwx-rec') { const r = await send({ t: 'rec', q: d.q }); window.postMessage({ t: 'kgwx-rec-res', id: d.id, status: r.status, body: r.body, err: r.err }, location.origin); return; }   // 2.5 녹취 통화이력
  if (d.t === 'kgwx-gw') { const r = await send({ t: 'gwchat', room: d.room, q: d.q }); window.postMessage({ t: 'kgwx-gw-res', id: d.id, status: r.status, body: r.body, err: r.err }, location.origin); return; }   // 2.6 다우메신저 개인폰통화량
  if (d.t === 'kgwx-gwsend') { const r = await send({ t: 'gwsend', room: d.room, text: d.text, who: d.who }); window.postMessage(Object.assign({ t: 'kgwx-gwsend-res', id: d.id }, r), location.origin); return; }   // 3.0 다우메신저 글 올리기
  if (d.t === 'kgwx-ws') { const r = await send({ t: 'ws', job: d.job, id: d.id }); window.postMessage(Object.assign({ t: 'kgwx-ws-res', id: d.id }, r), location.origin); return; }   // 2.7 전자원서 자동 작성
  if (d.t === 'kgwx-ws-go') { const r = await send({ t: 'ws-go', go: d.go }); window.postMessage(Object.assign({ t: 'kgwx-ws-go-res', id: d.id }, r), location.origin); return; }
  if (d.t === 'kgwx-ext-reload') { await send({ t: 'ext-reload' }); return; }
  if (d.t === 'kgwx-req') { const r = await send({ t: 'req', url: d.url, opt: d.opt }); window.postMessage({ t: 'kgwx-res', id: d.id, status: r.status, body: r.body, err: r.err }, location.origin); }
});

// 2.7 원서: 인트라넷이 계산한 금액이 나오면 사이트로 전달 (휴대폰에서 확정)
try { chrome.runtime.onMessage.addListener(m => { if (m && m.t === 'ws-sum') window.postMessage({ t: 'kgwx-ws-sum', id: m.id, sum: m.sum }, location.origin); }); } catch (e) {}
