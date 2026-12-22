// 5팀 영업관리 ↔ 인트라넷(kegone) 중계 (확장 프로그램 뒤에서 실행)
// 인트라넷에 로그인할 때 저장해 둔 로그인 정보로 /api/ 요청만 대신 보냄. 다른 주소로는 아무것도 보내지 않음.
const KG = 'https://kegone.koreagroupware.com';
// 확장 프로그램이 보내는 인트라넷 요청을 인트라넷 화면에서 보낸 것과 같은 출처로 보이게 (탭에서 보낸 요청은 건드리지 않음)
const KD = 'https://work.koreaedugroup.com';
const setRule = () => chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [1, 2], addRules: [{ id: 2, priority: 1,
  action: { type: 'modifyHeaders', requestHeaders: [{ header: 'Origin', operation: 'set', value: KD }, { header: 'Referer', operation: 'set', value: KD + '/assistant/mkt-activity' }] },
  condition: { urlFilter: '||work.koreaedugroup.com/assistant/api/', tabIds: [-1], resourceTypes: ['xmlhttprequest', 'other'] } }, { id: 1, priority: 1,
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
  if (m && (/^kd-/.test(m.t || '') || m.t === 'rec' || m.t === 'gwchat' || m.t === 'gwsend' || m.t === 'ws' || m.t === 'ws-go' || m.t === 'ext-reload')) return false;   // 업무도우미·녹취 요청은 따로 처리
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

// ══ 업무도우미(work.koreaedugroup.com) '마케팅 활동'에 바이럴 올리기 ══
// 업무도우미 로그인은 그룹웨어 아이디·비밀번호로만 되고, 로그인 정보는 12시간 뒤 만료됨.
// 비밀번호는 저장하지 않음 → 로그인이 풀려 있으면 올릴 글을 이 PC에 모아 두었다가, 업무도우미에 다시 로그인하는 순간 자동으로 올림.
const KD_CAT = [['블로그', ['blog.naver.com', 'tistory.com', 'brunch.co.kr', 'blogspot.com', 'blog.daum.net', 'velog.io']], ['지식인', ['kin.naver.com']], ['카페', ['cafe.naver.com', 'cafe.daum.net']],
  ['SNS', ['instagram.com', 'youtube.com', 'youtu.be', 'facebook.com', 'fb.com', 'tiktok.com', 'threads.net', 'threads.com', 'x.com', 'twitter.com', 'band.us']]];   // 업무도우미 화면의 자동 분류와 같은 표
function kdCat(u) { const m = /^https?:\/\/([^/?#\s]+)/i.exec(String(u || '').trim()); if (!m) return '기타'; let h = m[1].toLowerCase().replace(/:\d+$/, '');
  for (const p of ['www.', 'm.']) if (h.startsWith(p)) h = h.slice(p.length);
  for (const [c, hs] of KD_CAT) if (hs.some(x => h === x || h.endsWith('.' + x))) return c; return '기타'; }
const kdOk = st => !!(st.kdToken && (!st.kdExp || st.kdExp > Date.now() + 60000));
async function kdPost(st, day, items) {
  const r = await fetch(KD + '/assistant/api/user/mkt-activity/acts', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + st.kdToken }, body: JSON.stringify({ day, items }) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, j };
}
async function kdQueue(name, day, items) {
  const st = await chrome.storage.local.get(['kdPend']); const P = st.kdPend || {}; P[name] = P[name] || {};
  const had = new Set((P[name][day] || []).map(x => x.url.toLowerCase())); P[name][day] = (P[name][day] || []).concat(items.filter(x => !had.has(x.url.toLowerCase())));
  await chrome.storage.local.set({ kdPend: P }); return P[name][day].length;
}
// 로그인한 사람 이름으로 모아 둔 글만 올림 (다른 사람 것은 그 사람이 로그인할 때까지 그대로 둠)
let kdFlushing = null;
function kdFlush() {
  if (kdFlushing) return kdFlushing;
  kdFlushing = (async () => {
    const st = await chrome.storage.local.get(['kdToken', 'kdName', 'kdExp', 'kdPend']); const P = st.kdPend || {}, mine = P[st.kdName];
    let sent = 0, dup = 0; if (!kdOk(st) || !mine) return { sent, dup };
    for (const day of Object.keys(mine)) {
      try { const r = await kdPost(st, day, mine[day]);
        if (r.status === 401 || r.status === 403) { if (r.status === 401) await chrome.storage.local.set({ kdToken: '' }); break; }
        if (r.status >= 200 && r.status < 300) { sent += ((r.j && r.j.saved) || []).length; dup += ((r.j && r.j.dup) || []).length; delete mine[day]; } }
      catch (e) { break; }
    }
    if (!Object.keys(mine).length) delete P[st.kdName];
    await chrome.storage.local.set({ kdPend: P }); return { sent, dup };
  })().finally(() => { kdFlushing = null; });
  return kdFlushing;
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || !/^kd-/.test(m.t || '')) return false;
  (async () => {
    if (m.t === 'kd-tok') {   // 업무도우미 창에서 로그인 정보가 바뀜
      await chrome.storage.local.set({ kdToken: m.token || '', kdName: m.token ? (m.name || '') : '', kdExp: m.exp || 0 });
      reply(m.token ? await kdFlush() : {}); return;
    }
    if (m.t === 'kd-push') {   // 사이트: {name, day, items:[url,...]}
      const name = String(m.name || '').trim(), day = String(m.day || ''), urls = [...new Set((m.urls || []).filter(u => /^https?:\/\/[^\s/]+\.[^\s/]+/i.test(u) && !/\s/.test(u)))];
      if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !urls.length) { reply({ state: 'none' }); return; }
      const items = urls.map(url => ({ url, category: kdCat(url) }));
      let st = await chrome.storage.local.get(['kdToken', 'kdName', 'kdExp']);
      if (kdOk(st) && st.kdName && st.kdName !== name) { reply({ state: 'other', who: st.kdName }); return; }   // 이 PC 업무도우미엔 다른 사람이 로그인돼 있음
      if (!kdOk(st)) { const n = await kdQueue(name, day, items); reply({ state: 'queued', n }); return; }
      try { const r = await kdPost(st, day, items);
        if (r.status >= 200 && r.status < 300) { reply({ state: 'sent', sent: ((r.j && r.j.saved) || []).length, dup: ((r.j && r.j.dup) || []).length, bad: ((r.j && r.j.bad) || []).length }); return; }
        if (r.status === 401) { await chrome.storage.local.set({ kdToken: '' }); const n = await kdQueue(name, day, items); reply({ state: 'queued', n }); return; }
        if (r.status === 403) { reply({ state: 'denied' }); return; }
        const n = await kdQueue(name, day, items); reply({ state: 'queued', n, err: 'HTTP ' + r.status }); }
      catch (e) { const n = await kdQueue(name, day, items); reply({ state: 'queued', n, err: String(e) }); }
      return;
    }
    reply({});
  })();
  return true;
});

// ══ 녹취 사이트(통화이력) 읽기 — 2.5 · 통화이력 목록 화면만 읽음(조회만, 아무것도 바꾸지 않음) · 녹취 사이트에 로그인돼 있는 PC에서만 됨 ══
const REC = 'http://218.54.139.200:8080';
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || m.t !== 'rec') return false;
  (async () => {
    if (!/^[\w%=&.\-+:]*$/.test(m.q || '')) { reply({ status: 0, err: '허용되지 않은 조회' }); return; }
    try { const r = await fetch(REC + '/admin/record/record/record?' + m.q, { credentials: 'include' }); reply({ status: r.status, body: await r.text() }); }
    catch (e) { reply({ status: 0, err: String(e) }); }
  })();
  return true;
});

// ══ 다우메신저(그룹웨어 gw.koreaedugroup.com) '개인폰통화량' 방 글 읽기 — 2.6 · 대화 검색(조회)만 · 그룹웨어에 로그인돼 있는 PC에서만 됨 ══
const GW = 'https://gw.koreaedugroup.com';
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || m.t !== 'gwchat') return false;
  (async () => {
    if (!/^\d+$/.test(String(m.room || '')) || !/^[\w%=&.\-+:]*$/.test(m.q || '')) { reply({ status: 0, err: '허용되지 않은 조회' }); return; }
    try { const r = await fetch(GW + '/api/chat/' + m.room + '/search?' + m.q, { credentials: 'include', headers: { Accept: 'application/json' } }); reply({ status: r.status, body: await r.text() }); }
    catch (e) { reply({ status: 0, err: String(e) }); }
  })();
  return true;
});

// ══ 3.0 다우메신저 글 올리기: 정해진 방(요청메모·DB생성)에만, 그룹웨어에 로그인한 본인 이름으로 ══
const GW_ROOMS = { 1358: '요청메모', 1683: 'DB생성', 158138: '나만 있는 방(시험)' };
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || m.t !== 'gwsend') return false;
  (async () => {
    const room = +m.room, text = String(m.text || '').trim();
    if (!GW_ROOMS[room] || !text || text.length > 1000) { reply({ ok: 0, err: '허용되지 않은 방이거나 글이 비었습니다' }); return; }
    try {
      const ss = await fetch(GW + '/api/user/session', { credentials: 'include', headers: { Accept: 'application/json' } });
      if (ss.status !== 200) { reply({ ok: 0, err: '그룹웨어(다우) 로그인이 필요합니다', status: ss.status }); return; }
      const sj = await ss.json(), uid = sj && sj.data && (sj.data.id || sj.data.userSeq), name = sj && sj.data && sj.data.name;
      if (!uid) { reply({ ok: 0, err: '그룹웨어(다우) 로그인이 필요합니다' }); return; }
      if (m.who && name && String(m.who).trim() !== String(name).trim()) { reply({ ok: 0, err: `이 PC 그룹웨어엔 ${name}님이 로그인돼 있습니다`, who: name }); return; }
      const body = new URLSearchParams({ message: text, userSeq: String(uid), tempMessageId: String(Date.now()) });
      const r = await fetch(GW + '/api/chat/rooms/' + room + '?userSeq=' + uid, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Accept: 'application/json' }, body: body.toString() });
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
      reply(r.status === 200 && j && j.data && j.data.messageId ? { ok: 1, messageId: j.data.messageId, who: name } : { ok: 0, status: r.status, err: '보내기 실패 (' + r.status + ')', body: t.slice(0, 300) });
    } catch (e) { reply({ ok: 0, err: String(e && e.message || e) }); }
  })();
  return true;
});

// ══ 2.7 전자원서 자동 작성: 휴대폰에서 보낸 원서를 인트라넷 전자원서 창으로 채우고 제출·서명 ══
importScripts('wsbot.js');
// 원서 작성 창은 인트라넷이 팝업으로 엶 → 이 확장이 kegone 팝업만 허용으로 바꿔 둠 (다른 사이트는 그대로)
const wsPopup = () => { try { chrome.contentSettings.popups.set({ primaryPattern: 'https://kegone.koreagroupware.com/*', setting: 'allow' }); } catch (e) {} };
chrome.runtime.onInstalled.addListener(wsPopup); chrome.runtime.onStartup.addListener(wsPopup); wsPopup();
let wsBusy = false, wsTab = null;
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || m.t !== 'ws-go') return false;
  (async () => { if (!wsTab) { reply({ ok: 0, err: '작성 중인 원서가 없습니다' }); return; }
    try { await chrome.scripting.executeScript({ target: { tabId: wsTab }, world: 'MAIN', func: g => { window.__wsGo = g; }, args: [!!m.go] }); reply({ ok: 1 }); } catch (e) { reply({ ok: 0, err: String(e && e.message || e) }); } })();
  return true;
});
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || m.t !== 'ws') return false;
  const site = sender && sender.tab && sender.tab.id;
  (async () => {
    if (wsBusy) { reply({ ok: 0, err: '다른 원서를 작성하는 중입니다' }); return; }
    wsBusy = true; let tab = null, win = null, poll = null, last = '';
    try {
      // 뒤쪽(안 보이는) 탭에서는 인트라넷이 원서 창을 열지 못함 → 작은 별도 창으로 열어서 작업 (끝나면 닫음)
      win = await chrome.windows.create({ url: KG + '/st/a06/a060101', type: 'popup', width: 1100, height: 760, focused: true }); tab = win.tabs[0]; wsTab = tab.id;
      let ok = false;
      for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 500)); const tb = await chrome.tabs.get(tab.id); const u = tb.url || tb.pendingUrl || '';
        if (/\/login/.test(u)) break; if (tb.status === 'complete' && /\/st\/a06\/a060101/.test(u)) { ok = true; break; } }
      if (!ok) { reply({ ok: 0, err: '인트라넷이 열리지 않았습니다 (회사 PC에서 인트라넷 로그인 확인)' }); return; }
      // 인트라넷 계산 결과가 나오면 사이트로 바로 알림 (휴대폰에서 확정)
      poll = setInterval(async () => { try { const [x] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', func: () => JSON.stringify(window.__wsSum || null) });
        const v = x && x.result; if (v && v !== last) { last = v; if (site) chrome.tabs.sendMessage(site, { t: 'ws-sum', id: m.id, sum: JSON.parse(v) }).catch(() => {}); } } catch (e) {} }, 2000);
      const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', func: wsBot, args: [m.job] });
      reply((r && r.result) || { ok: 0, err: '결과 없음' });
    } catch (e) { reply({ ok: 0, err: String(e && e.message || e) }); }
    finally { wsBusy = false; wsTab = null; if (poll) clearInterval(poll); if (win) { setTimeout(() => chrome.windows.remove(win.id).catch(() => {}), 3000); } }
  })();
  return true;
});

// 2.7: 사이트에서 확장을 다시 불러오기 (폴더 파일을 바꾼 뒤 ↻ 대신)
chrome.runtime.onMessage.addListener((m, sender, reply) => { if (!m || m.t !== 'ext-reload') return false; reply({ ok: 1 }); setTimeout(() => chrome.runtime.reload(), 300); return false; });
