// 5팀 영업관리 ↔ 인트라넷(kegone) 중계 (확장 프로그램 뒤에서 실행)
// 인트라넷에 로그인할 때 저장해 둔 로그인 정보로 /api/ 요청만 대신 보냄. 다른 주소로는 아무것도 보내지 않음.
const KG = 'https://kegone.koreagroupware.com';
// 확장 프로그램이 보내는 인트라넷 요청을 인트라넷 화면에서 보낸 것과 같은 출처로 보이게 (탭에서 보낸 요청은 건드리지 않음)
const setRule = () => chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [1], addRules: [{ id: 1, priority: 1,
  action: { type: 'modifyHeaders', requestHeaders: [{ header: 'Origin', operation: 'set', value: KG }, { header: 'Referer', operation: 'set', value: KG + '/' }] },
  condition: { urlFilter: '||kegone.koreagroupware.com/api/', tabIds: [-1], resourceTypes: ['xmlhttprequest', 'other'] } }] }).catch(() => {});
chrome.runtime.onStartup.addListener(setRule); chrome.runtime.onInstalled.addListener(setRule); setRule();
// 로그인 정보가 없거나 만료됐으면: 인트라넷을 뒤쪽 탭으로 잠깐 열어 로그인 정보를 새로 받고 닫음 (화면에 창이 뜨지 않음)
let refreshing = null, lastMiss = 0;
// 2.3: 예전엔 인트라넷 탭이 '열리기만 하면' 끝난 걸로 봐서, 새 로그인 정보가 생기기 전에 탭을 닫는 경우가 있었음
//      → 이제는 로그인 정보가 실제로 바뀔 때까지(최대 20초) 기다림. 로그인 화면으로 갔을 때만 '로그아웃 상태'로 보고 3분 쉼
function refreshToken() {
  if (refreshing) return refreshing;
  if (Date.now() - lastMiss < 3 * 60000) return Promise.resolve();
  refreshing = (async () => {
    const before = (await chrome.storage.local.get(['token'])).token || '';
    let tab = null, loggedOut = false;
    try { tab = await chrome.tabs.create({ url: KG + '/', active: false }); } catch (e) { return; }
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 500));
      const t = (await chrome.storage.local.get(['token'])).token || '';
      if (t && t !== before) break;
      try { const tb = await chrome.tabs.get(tab.id); if (tb && /\/login/.test(tb.url || tb.pendingUrl || '')) { loggedOut = true; if (i > 6) break; } } catch (e) { break; }
    }
    try { await chrome.tabs.remove(tab.id); } catch (e) {}
    const after = (await chrome.storage.local.get(['token'])).token || '';
    if (after === before && loggedOut) lastMiss = Date.now();
  })().finally(() => { refreshing = null; });
  return refreshing;
}
async function call(m, st) {
  const o = m.opt || {}, h = Object.assign({}, o.headers || {}, { Authorization: 'Bearer ' + st.token });
  let body = o.body;
  if (o.fd) { body = new FormData(); o.fd.forEach(x => { if (x.blob) body.append(x.k, new Blob([x.text], { type: x.type || '' }), x.name || undefined); else body.append(x.k, x.v); }); }
  const r = await fetch(KG + m.url, { method: o.method || 'GET', headers: h, body });
  return { status: r.status, body: await r.text() };
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    let st = await chrome.storage.local.get(['token', 'user', 'store', 'at']);
    if (!st.token) { await refreshToken(); st = await chrome.storage.local.get(['token', 'user', 'store', 'at']); }
    if (m.t === 'status') { reply({ ok: !!st.token, user: st.user || null, store: st.store || {}, at: st.at || 0 }); return; }
    if (m.t === 'req') {
      if (!st.token) { reply({ status: 401, body: JSON.stringify({ errorCode: { code: 'NO_LOGIN', message: '회사 PC에서 인트라넷에 먼저 로그인해 주세요.' } }) }); return; }
      if (!/^\/api\//.test(m.url || '')) { reply({ status: 0, err: '허용되지 않은 주소' }); return; }
      try { let r = await call(m, st);
        if (r.status === 401) { await refreshToken(); const st2 = await chrome.storage.local.get(['token']); if (st2.token && st2.token !== st.token) { st.token = st2.token; r = await call(m, st); } }   // 만료 → 새로 받아서 한 번 더
        reply(r); }
      catch (e) { reply({ status: 0, err: String(e) }); }
    }
  })();
  return true;   // 비동기 응답
});
