// 인트라넷(kegone) 창에서 자동으로 실행: 5팀 영업관리 사이트의 업무 메뉴 요청을 인트라넷으로 대신 보내 줌
// (예전 [업무 연결] 북마크와 같은 일을 함 · 인트라넷 주소(/api/)로 가는 요청만 처리)
(() => {
  const O = 'https://sbsmentor.github.io';
  if (window.__kgwOn) return; window.__kgwOn = 1;
  const st = () => { const s = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^kn_/.test(k)) s[k] = localStorage.getItem(k); } return s; };
  const hi = () => ({ t: 'kgw-ready', user: localStorage.getItem('user'), store: st() });
  window.name = 'kgw';
  // 로그인 정보를 확장 프로그램에 저장 → 사이트가 인트라넷 창 없이도 자료를 가져올 수 있게 (이 PC 안에만 저장)
  const save = () => { const tk = localStorage.getItem('accessToken'); if (!tk) return; try { chrome.storage.local.set({ token: tk, user: localStorage.getItem('user'), store: st(), at: Date.now() }); } catch (x) {} };
  save(); setTimeout(save, 1000); setTimeout(save, 2000); setTimeout(save, 4000); setTimeout(save, 7000); setInterval(save, 30000);   // 2.3: 새 로그인 정보가 늦게 생겨도 바로 저장
  addEventListener('message', async e => {
    if (e.origin !== O) return;
    const d = e.data || {};
    if (d.t === 'kgw-hello') { if (localStorage.getItem('accessToken')) e.source.postMessage(hi(), O); return; }
    if (d.t !== 'kgw-req' || !/^\/api\//.test(d.url)) return;
    const o = d.opt || {}, h = Object.assign({}, o.headers || {}, { Authorization: 'Bearer ' + (localStorage.getItem('accessToken') || '') });
    let b = o.body;
    if (o.fd) { b = new FormData(); o.fd.forEach(x => x[2] ? b.append(x[0], x[1], x[2]) : b.append(x[0], x[1])); }
    try { const r = await fetch(d.url, { method: o.method || 'GET', headers: h, body: b, credentials: 'include' }); e.source.postMessage({ t: 'kgw-res', id: d.id, status: r.status, body: await r.text() }, O); }
    catch (x) { e.source.postMessage({ t: 'kgw-res', id: d.id, status: 0, err: String(x) }, O); }
  });
  // 사이트가 연 인트라넷 창이면: 로그인이 끝나는 대로 사이트에 "연결됨"을 알림
  const op = window.opener;
  if (!op) return;
  let sent = false;
  const tryReady = () => {
    if (sent || !localStorage.getItem('accessToken') || !localStorage.getItem('user')) return;
    try { op.postMessage(hi(), O); sent = true; } catch (x) { return; }
    const m = document.createElement('div');
    m.textContent = '✓ 5팀 영업관리 업무와 자동으로 연결됐습니다. 이 인트라넷 창은 닫지 말고 두세요.';
    m.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#191f28;color:#ffd84d;padding:12px 20px;border-radius:999px;z-index:2147483647;font:700 14px sans-serif';
    document.body.appendChild(m); setTimeout(() => m.remove(), 4000);
  };
  tryReady();
  // 사이트를 새로고침해도 다시 연결되도록 몇 초마다 '연결됨' 신호를 다시 보냄 (사이트는 이미 연결돼 있으면 무시)
  setInterval(() => {
    if (!op || op.closed) return;
    if (!sent) { tryReady(); return; }
    if (localStorage.getItem('accessToken')) { try { op.postMessage(hi(), O); } catch (x) {} }
  }, 3000);
})();
