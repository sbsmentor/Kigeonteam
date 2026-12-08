// 5팀 영업관리 ↔ 인트라넷(kegone) 중계 (확장 프로그램 뒤에서 실행)
// 인트라넷에 로그인할 때 저장해 둔 로그인 정보로 /api/ 요청만 대신 보냄. 다른 주소로는 아무것도 보내지 않음.
const KG = 'https://kegone.koreagroupware.com';
// 확장 프로그램이 보내는 인트라넷 요청을 인트라넷 화면에서 보낸 것과 같은 출처로 보이게 (탭에서 보낸 요청은 건드리지 않음)
const setRule = () => chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [1], addRules: [{ id: 1, priority: 1,
  action: { type: 'modifyHeaders', requestHeaders: [{ header: 'Origin', operation: 'set', value: KG }, { header: 'Referer', operation: 'set', value: KG + '/' }] },
  condition: { urlFilter: '||kegone.koreagroupware.com/api/', tabIds: [-1], resourceTypes: ['xmlhttprequest', 'other'] } }] }).catch(() => {});
chrome.runtime.onStartup.addListener(setRule); chrome.runtime.onInstalled.addListener(setRule); setRule();
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    const st = await chrome.storage.local.get(['token', 'user', 'store', 'at']);
    if (m.t === 'status') { reply({ ok: !!st.token, user: st.user || null, store: st.store || {}, at: st.at || 0 }); return; }
    if (m.t === 'req') {
      if (!st.token) { reply({ status: 401, body: JSON.stringify({ errorCode: { code: 'NO_LOGIN', message: '회사 PC에서 인트라넷에 먼저 로그인해 주세요.' } }) }); return; }
      if (!/^\/api\//.test(m.url || '')) { reply({ status: 0, err: '허용되지 않은 주소' }); return; }
      const o = m.opt || {}, h = Object.assign({}, o.headers || {}, { Authorization: 'Bearer ' + st.token });
      let body = o.body;
      if (o.fd) { body = new FormData(); o.fd.forEach(x => { if (x.blob) body.append(x.k, new Blob([x.text], { type: x.type || '' }), x.name || undefined); else body.append(x.k, x.v); }); }
      try { const r = await fetch(KG + m.url, { method: o.method || 'GET', headers: h, body }); reply({ status: r.status, body: await r.text() }); }
      catch (e) { reply({ status: 0, err: String(e) }); }
    }
  })();
  return true;   // 비동기 응답
});
