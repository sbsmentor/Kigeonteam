// 2.7 전자원서 자동 작성: 인트라넷 '등록대기원서현황'에서 [원서 작성]을 눌러 인트라넷 전자원서 창을 그대로 채움
// 1) 채우기 → 인트라넷이 계산한 금액·할인을 window.__wsSum 에 둠 → 2) 휴대폰에서 [확정]하면(window.__wsGo=true) 제출 → 서명
// job: { kind:'add'|'new' (new: nw:{by,bm,bd,gender,email,addr,course,guard,guardPh}, consent:[5], csig), db:{n,ph4,dt}, subs:[{no,name,free,nodisc}], discs:[{no,name}], damt(직권할인 금액, 0이면 무료 과목 값 그대로), cut(천원 끝자리 절사), memo, sig:[[[x,y]..]..], gsig }
async function wsBot(job) {
  // 대기 타이머는 원서 창(앞에 떠 있는 창) 것을 씀: 뒤에 가려진 이 창의 타이머는 크롬이 늦추고,
  // 특히 이 창에서 계산을 많이 하면 '백그라운드 계산 한도'가 바닥나 다음 타이머가 1~2분씩 밀림 (2026-12-11 이규빈 서명 2분 정지)
  const W = window, log = [];
  const tw = () => { try { if (w && !w.closed && w.document.visibilityState === 'visible') return w; } catch (e) {} return W; };
  // 원서 창이 대기 중에 닫히면 그 창 타이머는 사라지므로, 이 창 타이머도 같이 걸어 두고 먼저 오는 쪽으로 끝냄
  const sl = ms => new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; const t = tw(); if (t !== W) { try { t.setTimeout(f, ms); } catch (e) {} } setTimeout(f, t !== W ? ms + 1000 : ms); });
  let went = false, stopped = '';   // 확정 뒤 휴대폰에서 [중단]을 누르거나 원서 창이 닫히면 기다리던 단계를 바로 끝냄
  const until = async (f, ms = 15000, step = 250) => { const t = Date.now(); while (Date.now() - t < ms) { if (went) { if (W.__wsGo === false) { stopped = '중단했습니다'; throw new Error(stopped); } if (w && w.closed) { stopped = '원서 창이 닫혔습니다'; throw new Error(stopped); } } try { const v = f(); if (v) return v; } catch (e) {} await sl(step); } return null; };
  const num = s => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
  let w = null, keep = false;
  const fail = err => { const r = { ok: 0, err, log }; try { r.page = w && !w.closed ? w.location.pathname + ' · ' + w.document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) : ''; } catch (e) {} try { if (w && !w.closed && !keep) w.close(); } catch (e) {} if (keep) r.err += ' — 원서 창을 열어 뒀습니다. 회사 PC에서 이어서 마무리해 주세요.'; W.__wsSum = { st: 'err', err: r.err }; return r; };
  try { if (W.__wsPw && !W.__wsPw.closed) W.__wsPw.close(); } catch (e) {}
  W.__wsPw = null; W.__wsLog = []; W.__wsSum = { st: 'fill' }; W.__wsGo = null;
  if (!W.__wsOw) W.__wsOw = W.open.bind(W);
  let openN = 0; W.open = function (u, n, f) { openN++; const p = W.__wsOw(u, n, f); W.__wsPw = p; return p; };
  const alerts = []; const oa = W.alert; W.alert = m => { alerts.push(String(m)); };
  const btn = await until(() => [...document.querySelectorAll('button')].find(b => b.innerText.trim() === '원서 작성'), 20000);
  if (!btn) { W.alert = oa; return fail('등록대기원서현황 화면에서 [원서 작성] 버튼을 찾지 못했습니다 (인트라넷 로그인 확인)'); }
  // 인트라넷 화면이 다 뜬 뒤에 누르고, 창이 안 열리면 다시 누름 (최대 4번)
  try { W.requestAnimationFrame = cb => W.setTimeout(() => cb(W.performance.now()), 16); } catch (e) {}
  await until(() => /총\s*[\d,]+\s*건/.test(document.body.innerText), 10000); await sl(1500);
  // 팀장확인만 하는 작업 (휴대폰 '보낸 원서'의 [팀장확인]): 등록대기목록에서 그 원서의 [팀장확인] → [확인]
  if (job.kind === 'tc') {
    const waitP = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = f(); if (v) return v; } catch (_) {} await sl(300); } return null; };
    const vis0 = e => e && e.getClientRects().length > 0, nm = String(job.db.n), no = String(job.appNo);
    const find = () => [...document.querySelectorAll('tbody tr')].find(r => r.innerText.includes('(' + no + ')') && r.innerText.includes(nm));
    const done = r => { W.alert = oa; W.__wsSum = { st: 'done' }; return r; };
    const row = await waitP(find, 12000);
    if (!row) { W.alert = oa; return fail('등록대기목록에서 원서 ' + no + ' (' + nm + ')를 찾지 못했습니다'); }
    if (/✓\s*팀장확인/.test(row.innerText)) return done({ ok: 1, tc: 'done', log: ['이미 팀장확인된 원서'] });
    const tb = [...row.querySelectorAll('button')].find(x => x.innerText.trim() === '[팀장확인]');
    if (!tb) { W.alert = oa; return fail('[팀장확인] 버튼을 찾지 못했습니다'); }
    tb.click();
    const got = await waitP(() => { const m = [...document.querySelectorAll('.ant-modal-wrap')].find(e => vis0(e) && /팀장 확인/.test(e.innerText) && e.innerText.includes(nm)); if (m) return { m }; const n = [...document.querySelectorAll('.ant-notification,.ant-message')].filter(vis0).map(e => e.innerText.replace(/\s+/g, ' ')).find(t => /확인을 진행할 수 없습니다|서명이 완료되지 않은/.test(t)); return n ? { n } : null; }, 8000);
    if (!got) { W.alert = oa; return fail('팀장확인 창이 열리지 않았습니다'); }
    if (got.n) { W.alert = oa; return fail('인트라넷: ' + got.n.slice(0, 80)); }
    [...got.m.querySelectorAll('button')].find(x => x.innerText.replace(/\s/g, '') === '확인').click();
    const fin = await waitP(() => { const r2 = find(); return (r2 && /✓\s*팀장확인/.test(r2.innerText)) || [...document.querySelectorAll('.ant-notification,.ant-message')].filter(vis0).some(e => /팀장 확인이 완료/.test(e.innerText)); }, 10000);
    if (!fin) { W.alert = oa; return fail('팀장확인 완료를 확인하지 못했습니다 — 인트라넷에서 확인해 주세요'); }
    return done({ ok: 1, tc: 'done', log: ['팀장확인 완료'] });
  }
  for (let k = 0; k < 4 && !W.__wsPw; k++) { const b2 = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === '원서 작성') || btn; b2.click(); await until(() => W.__wsPw || alerts.length, 5000, 200); if (alerts.length) break; }
  // 회사 PC 화면이 잠겨 있어도 멈추지 않게 화면 그리기를 타이머로 바꾸고, 인트라넷 요청을 기록
  const hook = p => { try { if (!p.__wsRaf) { p.requestAnimationFrame = cb => p.setTimeout(() => cb(p.performance.now()), 16); p.cancelAnimationFrame = id => p.clearTimeout(id); p.__wsRaf = 1; }
    if (!p.__wsX && p.XMLHttpRequest) { const X = p.XMLHttpRequest.prototype, oo = X.open, os = X.send;
      X.open = function (m, u) { this.__u = String(u); return oo.apply(this, arguments); };
      X.send = function (b) { const me = this, rec = { u: String(me.__u).replace(location.origin, ''), at: Date.now() }; W.__wsLog.push(rec); me.addEventListener('load', () => { rec.s = me.status; if (/insert|update|save|sign/i.test(rec.u)) rec.r = String(me.responseText || '').slice(0, 2000); }); return os.apply(this, arguments); };
      p.__wsX = 1; }
    p.alert = m => alerts.push(String(m)); p.confirm = m => { alerts.push('확인창: ' + m); return true; }; } catch (e) {} };
  w = await until(() => { const p = W.__wsPw; if (p && !p.closed) { hook(p); if (p.location.pathname === '/tablet/E050401' && [...p.document.querySelectorAll('button')].some(b => b.innerText.includes('등록정보 가져오기'))) return p; } return null; }, 30000, 100);
  W.alert = oa;
  if (!w) { w = W.__wsPw; return fail(alerts.some(a => /팝업/.test(a)) ? '팝업이 막혀 있습니다 (확장 2.7이 kegone 팝업을 허용하지 못함)' : `전자원서 창이 열리지 않았습니다 (창 열기 ${openN}회 · ${W.__wsPw ? '창은 열렸지만 원서 화면까지 못 감' : '창이 안 열림'} · 화면 ${document.visibilityState})`); }
  const d = () => w.document, vis = e => e && e.getClientRects().length > 0;
  const B = t => [...d().querySelectorAll('button')].find(b => b.innerText.trim() === t && vis(b) && !b.disabled);
  const setv = (el, v) => { const P = el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype; el.focus && el.focus(); Object.getOwnPropertyDescriptor(P, 'value').set.call(el, v); el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const blur = el => { try { el.blur(); el.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true })); } catch (e) {} };
  const path = () => w.location.pathname;
  const rows = () => [...d().querySelectorAll('.ant-table-tbody tr.ant-table-row')].filter(vis);
  const cells = r => [...r.children].map(c => c.innerText.trim());
  const secEl = name => [...d().querySelectorAll('*')].find(e => e.childElementCount < 3 && e.innerText && e.innerText.trim() === name && vis(e));
  const sec = name => { let el = secEl(name), b = null; for (let k = 0; k < 6 && el && !b; k++) { el = el.parentElement; b = el && [...el.querySelectorAll('button')].find(x => x.innerText.trim() === '추가'); } return b; };
  const back = async p => { if (await until(() => path() === p, 12000)) { await sl(600); return true; } return false; };
  const subRows = name => [...d().querySelectorAll('tr')].filter(r => r.querySelectorAll('input[type=checkbox]').length === 2 && [...r.children].some(c => c.innerText.trim() === name));
  const subRow = (name, k) => subRows(name)[k || 0];   // 같은 과목을 두 번 담으면(웹툰1 다시) k번째 줄
  try {
    // ① 문의DB
    d().querySelectorAll('button').forEach(b => { if (b.innerText.includes('등록정보 가져오기') && vis(b)) b.click(); });
    const nm = await until(() => [...d().querySelectorAll('input')].find(i => i.placeholder === '성명 입력' && vis(i)));
    if (!nm) return fail('문의DB 검색창이 열리지 않았습니다');
    if (job.mt && job.mt.n) { const mi = d().getElementById('mentor'); if (mi && mi.value !== job.mt.n) { setv(mi, job.mt.n); await sl(200); } }   // 팀원 담당 DB: 상담자(멘토) 칸을 그 팀원으로
    setv(nm, job.db.n); await sl(300); B('조회').click();
    const pick = await until(() => rows().find(r => { const cs = cells(r), c = cs.join(' '); return cs.includes(job.db.n) && c.includes(job.db.ph4) && c.includes(job.db.dt); }), 15000);
    if (!pick) return fail(`문의DB를 찾지 못했습니다 (${job.db.n} · ${job.db.ph4} · ${job.db.dt})`);
    pick.click(); const ri = pick.querySelector('input'); if (ri && !ri.checked) ri.click(); await sl(400);
    B('선택').click();
    await until(() => B('추가원서 작성') || (path() === '/tablet/E050401' && [...d().querySelectorAll('input')].some(i => i.placeholder === '수강생 이름 입력' && i.value)), 15000);
    const birthIn = () => { let p = [...d().querySelectorAll('label')].find(l => vis(l) && l.innerText.trim() === '수강생 생년월일'); for (let k = 0; k < 6 && p && p.querySelectorAll('input[type=search]').length < 3; k++) p = p.parentElement; return p ? [...p.querySelectorAll('input[type=search]')].slice(0, 3) : []; };   // 칸 id가 화면을 다시 그릴 때마다 바뀌어서 이름표로 찾음
    const selTxt = inp => inp ? ((inp.closest('.ant-select').querySelector('.ant-select-selection-item') || {}).innerText || '').trim() : '';
    const pickSel = async (idOrEl, txt) => { const inp = typeof idOrEl === 'string' ? d().getElementById(idOrEl) : idOrEl; if (!inp) return false; const id = inp.id, box = inp.closest('.ant-select');
      if (!box.classList.contains('ant-select-open')) { box.querySelector('.ant-select-selector').dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true, view: w })); await sl(600); }
      const lb = d().getElementById(id + '_list'), D = lb && lb.closest('.ant-select-dropdown'); if (!D) return false;
      const h = D.querySelector('.rc-virtual-list-holder'); if (h) h.scrollTop = 0; await sl(150); let o = null;
      for (let k = 0; k < 90 && !o; k++) { o = [...D.querySelectorAll('.ant-select-item-option')].find(x => x.innerText.trim() === txt); if (!o) { if (!h) break; const b0 = h.scrollTop; h.scrollTop += 200; await sl(90); if (h.scrollTop === b0) break; } }
      if (o) o.click(); await sl(450);
      if (box.classList.contains('ant-select-open')) { inp.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })); await sl(200); }
      return !!o && ((box.querySelector('.ant-select-selection-item') || {}).innerText || '').trim() === txt; };
    if (job.kind === 'add') {
      if (!B('추가원서 작성')) return fail('기존 수강생이 아니라서 추가원서를 쓸 수 없습니다 (신규원서 대상)');
      B('추가원서 작성').click();
      if (!(await back('/tablet/E051101'))) return fail('추가원서 화면이 열리지 않았습니다');
    } else {
      // 신규원서: 수강생 정보 채우기 (이메일·주소는 비워도 됨)
      if (B('추가원서 작성')) return fail('이미 등록된 수강생입니다. 추가원서로 보내 주세요.');
      if (!(await back('/tablet/E050401'))) return fail('신규원서 화면이 열리지 않았습니다');
      const n = job.nw || {}, byId = id => d().getElementById(id);
      if (n.by) { const bi = birthIn(); if (bi.length < 3) return fail('생년월일 칸을 찾지 못했습니다'); if (!(await pickSel(bi[0], n.by + '년')) || !(await pickSel(birthIn()[1], n.bm + '월')) || !(await pickSel(birthIn()[2], n.bd + '일'))) return fail('생년월일이 들어가지 않았습니다'); }
      if (n.gender) { const g = [...d().querySelectorAll('input[type=radio]')].find(r => r.value === (n.gender === '여' ? '2' : '1') && vis(r)); if (!g) return fail('성별 칸을 찾지 못했습니다'); g.click(); await sl(250); }
      if (n.email && byId('email')) { setv(byId('email'), n.email); blur(byId('email')); }
      if (n.addr) { const lb = [...d().querySelectorAll('label')].find(l => vis(l) && l.innerText.trim() === '간편입력'); if (lb) { lb.click(); await sl(600); } const a = byId('addressSimpleText'); if (!a) return fail('주소 간편입력 칸을 찾지 못했습니다'); setv(a, n.addr); blur(a); }
      if (n.course) { if (!(await pickSel('studentCourseNo', n.course))) return fail('과정을 고르지 못했습니다: ' + n.course); }
      if (n.guard && byId('legalGuardian')) { setv(byId('legalGuardian'), n.guard); blur(byId('legalGuardian')); }
      if (n.guardPh && byId('legalGuardianPhone')) { setv(byId('legalGuardianPhone'), n.guardPh); blur(byId('legalGuardianPhone')); }
      log.push('수강생 정보');
    }
    const form = path();
    // 담당멘토: 팀원 원서면 [선택] → 사원 검색에서 그 팀원을 골라 담당멘토 칸을 바꿈
    if (job.mt && job.mt.n) {
      const mi = d().getElementById('mentor'); if (!mi) return fail('담당멘토 칸을 찾지 못했습니다');
      if (mi.value !== job.mt.n) {
        let p = mi; for (let i = 0; i < 4 && p; i++) p = p.parentElement;
        const sb = p && [...p.querySelectorAll('button')].find(b => b.innerText.trim() === '선택'); if (!sb) return fail('담당멘토 [선택] 버튼을 찾지 못했습니다');
        sb.click(); if (!(await back('/tablet/E050405'))) return fail('멘토 선택 화면이 열리지 않았습니다');
        const ss = await until(() => d().getElementById('searchString')); if (!ss) return fail('멘토 검색창을 찾지 못했습니다');
        setv(ss, job.mt.n); await sl(300); B('조회').click();
        const mr = await until(() => { const L = [...d().querySelectorAll('tbody tr')].filter(r => vis(r) && r.querySelectorAll('td').length > 2 && [...r.querySelectorAll('td')].some(c => c.innerText.trim() === job.mt.n)); const hit = job.mt.no ? L.filter(r => [...r.querySelectorAll('td')].some(c => c.innerText.trim() === String(job.mt.no))) : L; return hit.length === 1 ? hit[0] : null; }, 12000);
        if (!mr) return fail('멘토 ' + job.mt.n + '을(를) 사원 목록에서 하나로 찾지 못했습니다');
        mr.click(); const ri = mr.querySelector('input'); if (ri && !ri.checked) ri.click(); await sl(400); B('선택').click();
        if (!(await back(form))) return fail('멘토 선택 뒤 원서 화면으로 돌아오지 못했습니다');
        const m2 = d().getElementById('mentor'); if (!m2 || m2.value !== job.mt.n) return fail('담당멘토가 ' + job.mt.n + '(으)로 바뀌지 않았습니다 (' + (m2 ? m2.value : '') + ')');
        log.push('담당멘토 ' + job.mt.n);
      }
    }
    // ② 과목수강료에 과목 담기
    const eb = sec('과목수강료'); if (!eb) return fail('과목수강료 [추가] 버튼을 찾지 못했습니다');
    eb.click(); await until(() => path() !== form);
    // 같은 과목(게임원화(3H/격)1~8)은 이름으로 한 번 검색해서 쪽마다 한꺼번에 체크 → 빠름. 못 담은 과목만 하나씩 다시
    const need = {}, got = {}; job.subs.forEach(s => need[s.no] = (need[s.no] || 0) + 1); let bag = 0;   // 같은 과목을 두 번 넣을 수 있음 (웹툰 13개째부터 웹툰1 다시)
    const left = no => (need[no] || 0) - (got[no] || 0), added = { has: no => left(no) <= 0 };
    const search = async txt => { const q = await until(() => [...d().querySelectorAll('input')].find(i => i.placeholder === '과목 입력' && vis(i))); if (!q) throw new Error('과목 검색창을 찾지 못했습니다'); setv(q, txt); await sl(250); B('조회').click(); await sl(900); };
    const putPage = async want => { const hit = rows().filter(r => want.some(s => left(s.no) > 0 && cells(r).includes(String(s.no)))); if (!hit.length) return 0;
      const nos = []; for (const r of hit) { const cb = r.querySelector('input[type=checkbox]'); if (!cb.checked) cb.click(); nos.push(want.find(s => cells(r).includes(String(s.no))).no); await sl(60); }
      await sl(200); B('추가').click();
      const md = await until(() => [...d().querySelectorAll('.ant-modal')].find(m => vis(m) && /담았습니다/.test(m.innerText)), 8000); if (!md) throw new Error('과목 담기 확인이 안 됩니다');
      const tot = num((md.innerText.match(/담은 과목 (\d+)개/) || [])[1]);
      if (tot === bag + nos.length) { nos.forEach(n => got[n] = (got[n] || 0) + 1); } bag = tot;
      const more = await until(() => B('더 추가'), 3000); if (more) more.click(); await sl(450); return nos.length; };
    const groups = {}; job.subs.forEach(s => { const k = s.name.replace(/\d+$/, ''); (groups[k] = groups[k] || []).push(s); });
    for (const [base, list] of Object.entries(groups)) {
      if (W.__wsGo === false) return fail('취소했습니다 (제출하지 않음)');
      if (list.length < 2) continue;
      await search(base); await until(() => rows().length, 8000);
      for (let pg = 1; pg <= 6 && list.some(s => !added.has(s.no)); pg++) {
        if (pg > 1) { const pb = [...d().querySelectorAll('.ant-pagination-item')].find(x => vis(x) && x.innerText.trim() === String(pg)); if (!pb) break; pb.click(); await sl(1100); }
        for (let rep = 0; rep < 4 && list.some(s => left(s.no) > 0); rep++) { if (!(await putPage(list))) break; }   // 두 번 넣는 과목은 같은 줄을 한 번 더
      }
      log.push(`담음 ${base} ${list.filter(s => added.has(s.no)).length}/${list.length}`);
    }
    for (const s of job.subs.filter((x, i, A) => left(x.no) > 0 && A.findIndex(y => y.no === x.no) === i)) {
      if (W.__wsGo === false) return fail('취소했습니다 (제출하지 않음)');
      await search(s.name);
      if (!(await until(() => rows().find(r => cells(r).includes(String(s.no))), 12000))) return fail(`과목을 찾지 못했습니다: ${s.name} (${s.no})`);
      for (let rep = 0; rep < 4 && left(s.no) > 0; rep++) await putPage([s]);
      if (left(s.no) > 0) return fail((need[s.no] > 1 ? '같은 과목을 두 번 담지 못했습니다: ' : '과목 담기 수가 맞지 않습니다: ') + s.name);
      log.push('담음 ' + s.name);
    }
    const done = await until(() => [...d().querySelectorAll('button')].find(b => /^완료/.test(b.innerText.trim()) && vis(b)));
    if (num((done.innerText.match(/\((\d+)\)/) || [])[1]) !== job.subs.length) return fail('담긴 과목 수가 다릅니다');
    done.click(); if (!(await back(form))) return fail('원서 화면으로 돌아오지 못했습니다');
    if (W.__wsGo === false) return fail('취소했습니다 (제출하지 않음)');
    // ③ 과목별 할인 제외(첫 칸) · 무료(둘째 칸)
    const occ = {}, kOf = job.subs.map(s => (occ[s.name] = (occ[s.name] || 0) + 1) - 1);
    for (const [i, s] of job.subs.entries()) {
      const r = await until(() => subRow(s.name, kOf[i])); if (!r) return fail('과목 줄을 찾지 못했습니다: ' + s.name);
      const [dc, fc] = r.querySelectorAll('input[type=checkbox]');
      if (s.nodisc && dc.checked) { dc.click(); await sl(300); }
      if (s.free && !fc.checked) { fc.click(); await sl(500); }
    }
    if (W.__wsGo === false) return fail('취소했습니다 (제출하지 않음)');
    // ④ 할인 목록에서 할인 더하기
    for (const x of job.discs || []) {
      const db2 = sec('과목 할인 내역'); if (!db2) return fail('과목 할인 [추가] 버튼을 찾지 못했습니다');
      db2.click(); await until(() => path() !== form);
      let r = null;
      for (let pg = 0; pg < 4 && !r; pg++) {
        r = await until(() => rows().find(r => cells(r).includes(x.name)), 4000);
        if (!r) { const nx = [...d().querySelectorAll('.ant-pagination-next')].find(vis); if (!nx || nx.classList.contains('ant-pagination-disabled')) break; nx.click(); await sl(1200); }
      }
      if (!r) return fail('할인 항목을 찾지 못했습니다: ' + x.name);
      r.querySelector('input').click(); await sl(300); B('추가').click();
      if (!(await back(form))) return fail('할인 추가 뒤 원서 화면으로 돌아오지 못했습니다');
      log.push('할인 ' + x.name);
    }
    // ⑤ 직권할인(무료)은 할인금액 방식으로
    for (const r of [...d().querySelectorAll('tr')].filter(r => [...r.querySelectorAll('input')].some(i => i.value === '직권할인'))) {
      const a = [...r.querySelectorAll('input[type=radio]')].find(i => i.value === 'AMOUNT'); if (a && !a.checked) { a.click(); await sl(400); }
    }
    // ⑤-2 직권할인 금액을 따로 정했으면(무료 과목 값 + 추가 지원) 그 금액으로 바꿈
    if (job.damt > 0) { const r = [...d().querySelectorAll('tr')].find(r => [...r.querySelectorAll('input')].some(i => i.value === '직권할인')); if (!r) return fail('직권할인 줄이 없습니다 (무료 과목이 있어야 금액을 넣을 수 있음)');
      const ti = [...r.querySelectorAll('input[type=text]')], amt = ti[ti.length - 1]; setv(amt, String(job.damt)); blur(amt); await sl(1200);
      if (num(amt.value) !== job.damt) return fail('직권할인 금액이 들어가지 않았습니다'); log.push('직권할인 ' + job.damt); }
    if (W.__wsGo === false) return fail('취소했습니다 (제출하지 않음)');
    // ⑥ 천원 끝자리 절사 (단위 '천원' 그대로 두고 [끝자리 절사] 버튼을 누르면 총액 끝자리가 잘림)
    if (job.cut) { await sl(600); const cb = B('끝자리 절사'); if (!cb) return fail('[끝자리 절사] 버튼을 찾지 못했습니다'); cb.click(); await sl(1200); log.push('끝자리 절사'); }
    // ⑦ 메모
    if (job.memo) { const m = [...d().querySelectorAll('textarea,input')].find(i => /메모를 입력/.test(i.placeholder || '') && vis(i)); if (m) { setv(m, job.memo); blur(m); } }
    // ⑦-2 원서요청내역(요청 메모): 구분 + 내용
    if (job.req && job.req.text) {
      const rta = () => [...d().querySelectorAll('textarea')].find(x => x.placeholder === '원서요청메모를 입력해주세요' && vis(x));
      if (!rta()) { const rb = B('요청메모 작성'); if (!rb) return fail('[요청메모 작성] 버튼을 찾지 못했습니다'); rb.click(); }
      const ta = await until(rta, 6000); if (!ta) return fail('요청 메모 칸이 열리지 않았습니다');
      let box = ta; for (let k = 0; k < 8 && box && !box.querySelector('.ant-select'); k++) box = box.parentElement;
      const sel = box && box.querySelector('.ant-select-selector'); if (!sel) return fail('요청 메모 구분 칸을 찾지 못했습니다');
      sel.dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true, view: w }));
      const op = await until(() => [...d().querySelectorAll('.ant-select-item-option')].find(o => vis(o) && o.innerText.trim() === job.req.cat), 5000);
      if (!op) return fail('요청 메모 구분을 찾지 못했습니다: ' + job.req.cat);
      op.click(); await sl(500); setv(ta, job.req.text); blur(ta); await sl(400);
      const got = (box.querySelector('.ant-select-selection-item') || {}).innerText || '';
      if (got.trim() !== job.req.cat || ta.value !== job.req.text) return fail('요청 메모가 들어가지 않았습니다');
      log.push('요청메모 ' + job.req.cat);
    }
    await sl(1000);
    // ⑧ 인트라넷이 계산한 내용을 휴대폰으로 → 확정 기다림
    const t = d().body.innerText.replace(/\n\s*\n/g, '\n');
    const sum = { st: 'check', total: num((t.match(/총 견적금액\n([^\n]+)/) || [])[1]), subTotal: num((t.match(/과목 총 수강료: ([\d,]+)/) || [])[1]),
      disc: (t.match(/총 할인금액\/할인율: ([^\n]+)/) || [])[1] || '',
      subs: job.subs.map((s, i) => { const r = subRow(s.name, kOf[i]), c = r ? r.querySelectorAll('input[type=checkbox]') : []; return { name: s.name, disc: !!(c[0] && c[0].checked), free: !!(c[1] && c[1].checked) }; }),
      discs: [], req: job.req && job.req.text ? job.req.cat : '', kind: job.kind, mentor: (d().getElementById('mentor') || {}).value || '',
      stu: job.kind === 'new' ? { name: (d().getElementById('name') || {}).value || '', birth: birthIn().map(selTxt).join(' '), gender: ([...d().querySelectorAll('input[type=radio]')].find(r => (r.value === '1' || r.value === '2') && r.checked) || {}).value === '2' ? '여' : '남', course: selTxt(d().getElementById('studentCourseNo')), guard: ((d().getElementById('legalGuardian') || {}).value || '') + ((d().getElementById('legalGuardianPhone') || {}).value ? ' ' + d().getElementById('legalGuardianPhone').value : '') } : null };
    if (job.mt && job.mt.n && sum.mentor !== job.mt.n) return fail('담당멘토가 ' + job.mt.n + '이(가) 아닙니다 (' + sum.mentor + ')');
    if (job.kind === 'new' && job.nw && job.nw.by && sum.stu.birth !== `${job.nw.by}년 ${job.nw.bm}월 ${job.nw.bd}일`) return fail('생년월일이 원서에 맞게 들어가지 않았습니다 (' + sum.stu.birth + ')');
    { const hdr = secEl('과목 할인 내역'); let tb = hdr; for (let k = 0; k < 8 && tb && !tb.querySelector('tbody'); k++) tb = tb.parentElement;
      (tb ? [...tb.querySelectorAll('tbody tr')] : []).forEach(r => { const c = cells(r); if (!/^\d+$/.test(c[0] || '')) return; const ti = [...r.querySelectorAll('input[type=text]')]; const nm2 = (ti[0] && ti[0].value) || (c[1] || '').replace(/할인율\s*할인금액/, '').trim();
        if (!nm2) return; const amt = ti.slice(1).map(i => i.value).find(v => /\d/.test(v)); sum.discs.push({ name: nm2, rate: (c[3] || '').replace(/\s/g, ''), amt: num(amt || c[4]) }); }); }
    if (job.subs.some((s, i) => !!s.free !== sum.subs[i].free || (!!s.nodisc) === sum.subs[i].disc)) return fail('무료·할인 체크가 원서에 맞게 들어가지 않았습니다');
    W.__wsSum = sum; log.push('확정 대기');
    const go = await until(() => W.__wsGo !== null ? { v: W.__wsGo } : null, 12 * 60000, 1000);
    if (!go) return fail('12분 안에 확정하지 않아서 제출하지 않았습니다');
    if (!go.v) { try { w.close(); } catch (e) {} W.__wsSum = { st: 'no' }; return { ok: 0, err: '확정 안 함 (제출하지 않음)', log, sum }; }
    went = true; keep = true;   // 여기부터는 실패해도 원서 창을 닫지 않음 (회사 PC에서 이어서 마무리)
    const draw = async strokes => {
      const c = await until(() => [...d().querySelectorAll('canvas')].find(vis)); if (!c) throw new Error('서명칸이 열리지 않았습니다');
      const R = c.getBoundingClientRect(), ev = (t, p) => c.dispatchEvent(new w.MouseEvent(t, { bubbles: true, cancelable: true, view: w, button: 0, buttons: t === 'mouseup' ? 0 : 1, clientX: R.left + p[0] * R.width, clientY: R.top + p[1] * R.height }));
      // 서명칸은 16ms보다 촘촘한 움직임을 버림(점만 찍힘) → 점 사이 18ms씩 띄움
      // 원서 창이 보이면 그 창 타이머로 기다림(계산 안 함). 가려져 있을 때만 제자리 대기(spin) — spin은 이 창 계산 한도를 써서 뒤 단계가 밀림
      const spin = ms => { const t = performance.now(); while (performance.now() - t < ms) {} };
      const gap = ms => { let v = false; try { v = w.document.visibilityState === 'visible'; } catch (e) {} return v ? new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; try { w.setTimeout(f, ms); } catch (e) {} setTimeout(f, ms + 1000); }) : (spin(ms), null); };
      for (const s of strokes) { if (!s.length) continue; ev('mousedown', s[0]); for (const p of s.slice(1)) { await gap(18); ev('mousemove', p); } await gap(18); ev('mouseup', s[s.length - 1]); await gap(18); } await sl(50);
      const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i]) n++;
      if (n < 30) throw new Error('서명이 그려지지 않았습니다');
      B('저장').click(); await until(() => !vis(c), 8000); await sl(500);
    };
    // ⑧-2 신규원서: 개인정보 수집·이용 동의 (수강생이 휴대폰에서 고른 그대로) + 서명 → 동의서 저장
    let consentRes = null;
    if (job.kind === 'new') {
      const cb = B('개인정보 수집·이용 동의 작성'); if (!cb) return fail('[개인정보 수집·이용 동의 작성] 버튼을 찾지 못했습니다');
      const m0 = W.__wsLog.length; cb.click();
      if (!(await back('/tablet/E050901'))) return fail('개인정보 동의 화면이 열리지 않았습니다');
      await until(() => d().querySelector('input[type=radio][name=dynamicConsentField1]'), 8000);
      const txt = d().body.innerText, minor = !/만 19세 이상\(성인\) 본인 서명/.test(txt), u14 = /만 14세 미만 아동/.test(txt);
      if (minor) log.push(u14 ? '동의서: 만 14세 미만' : '동의서: 만 19세 미만');
      for (let i = 1; i <= 5; i++) { const v = (job.consent || [])[i - 1] ? 'Y' : 'N'; const r = d().querySelector(`input[type=radio][name=dynamicConsentField${i}][value=${v}]`); if (!r) return fail('동의 항목 ' + i + '번을 찾지 못했습니다'); if (!r.checked) { r.click(); await sl(200); } if (!r.checked) return fail('동의 항목 ' + i + '번이 선택되지 않았습니다'); }
      if (!minor) { B('서명').click(); await draw(job.csig && job.csig.length ? job.csig : job.sig); }
      else {
        // 미성년자 동의서: 학생 서명(필수) + 법정대리인 서명(만 14세 미만 필수) · 연락처·관계·학교명은 넣은 것만
        const n2 = job.nw || {}, by2 = id => d().getElementById(id);
        if (n2.guardPh && by2('guardianPhone')) { setv(by2('guardianPhone'), n2.guardPh); blur(by2('guardianPhone')); }
        if (n2.rel && by2('guardianRelationship')) { setv(by2('guardianRelationship'), n2.rel); blur(by2('guardianRelationship')); }
        if (n2.school && by2('studentSchool')) { setv(by2('studentSchool'), n2.school); blur(by2('studentSchool')); }
        const sb = B('학생 서명'); if (!sb) return fail('동의서 [학생 서명] 버튼을 찾지 못했습니다');
        sb.click(); await draw(job.csig && job.csig.length ? job.csig : job.sig); log.push('동의서 학생 서명');
        if (job.gsig && job.gsig.length) { const gb = B('법정대리인 서명'); if (!gb) return fail('동의서 [법정대리인 서명] 버튼을 찾지 못했습니다'); gb.click(); await draw(job.gsig); log.push('동의서 법정대리인 서명'); }
        else if (u14) return fail('만 14세 미만은 동의서에 법정대리인 서명이 필요합니다');
      }
      const sv = B('동의서 저장'); if (!sv) return fail('[동의서 저장] 버튼을 찾지 못했습니다'); sv.click();
      // 동의서 저장은 인트라넷 서버로 따로 보내지 않고 창 안에 담아 두었다가 원서와 함께 제출됨 → 화면이 원서로 돌아왔는지로 확인
      const msgs = () => [...new Set([...d().querySelectorAll('.ant-message-notice,.ant-modal-body,.ant-modal-confirm-content,.ant-form-item-explain-error')].filter(vis).map(e => e.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).concat(alerts))];
      let seen = [];
      const okc = await until(() => { const m = msgs(); if (m.length) seen = [...new Set(seen.concat(m))]; const ok = [...d().querySelectorAll('.ant-modal button')].filter(vis).find(x => /^(확인|닫기)$/.test(x.innerText.replace(/\s/g, ''))); if (ok && seen.some(t => /저장되었습니다/.test(t))) ok.click(); return path() === form; }, 20000, 200);
      consentRes = seen.slice(0, 5);
      if (!okc) return fail('동의서가 저장되지 않았습니다' + (seen.length ? ' · ' + seen.join(' / ').slice(0, 200) : '') + ' (' + path() + ')');
      await sl(600);
      log.push('개인정보 동의 저장'); await sl(800);
      const t2 = d().body.innerText.replace(/\n\s*\n/g, '\n'), tot2 = num((t2.match(/총 견적금액\n([^\n]+)/) || [])[1]);
      if (tot2 !== sum.total) return fail(`동의서 저장 뒤 원서 금액이 달라졌습니다 (${tot2.toLocaleString()}원)`);
    }
    // ⑨ 제출
    const mark = W.__wsLog.length;
    B('전자원서 작성').click();
    const ins = await until(() => W.__wsLog.slice(mark).find(x => /\/insert(Additional)?Application/.test(x.u) && x.s), 60000);
    if (!ins) return fail('전자원서 저장 응답이 없습니다' + (alerts.length ? ' · ' + alerts.join(' / ') : '') + ' ' + [...d().querySelectorAll('.ant-form-item-explain-error,.ant-message-notice')].map(e => e.innerText.trim()).filter(Boolean).slice(0, 5).join(' / '));
    let rj = null; try { rj = JSON.parse(ins.r); } catch (e) {}
    if (!rj || !rj.errorCode || rj.errorCode.code !== 'OK') return fail('인트라넷이 저장을 거절했습니다: ' + ((rj && rj.errorCode && rj.errorCode.message) || ins.s));
    const res = { ok: 1, appNo: rj.data && rj.data.applicationno, issueNo: rj.data && rj.data.applicationissueno, round: rj.data && rj.data.enrollmentno, total: sum.total, sum, log, alerts, consentRes };
    W.__wsSum = { st: 'sign' };
    // ⑩ 서명: 휴대폰에서 쓴 획을 서명칸에 그대로 다시 그림
    if (!(await back('/tablet/E050404'))) { res.sign = '서명 화면이 열리지 않음'; return res; }
    try {
      if (job.sig && job.sig.length) { B('서명').click(); await draw(job.sig); log.push('수강생 서명'); }
      if (job.gsig && job.gsig.length) { B('법정대리인 서명').click(); await draw(job.gsig); log.push('법정대리인 서명'); }
      if (job.sig && job.sig.length) {
        // 학칙·환불규정 동의 (수강생이 휴대폰에서 체크한 경우에만) → 없으면 [서명완료]가 저장되지 않음
        const ra = [...d().querySelectorAll('input[type=checkbox]')].find(c => { let e = c; for (let i = 0; i < 4 && e; i++) { if (/읽어보았으며 동의합니다/.test(e.innerText || '')) return true; e = e.parentElement; } return false; });
        if (job.rule) { if (!ra) log.push('학칙 동의 체크칸을 찾지 못함'); else { if (!ra.checked) { ra.click(); await sl(300); } log.push(ra.checked ? '학칙 동의' : '학칙 동의 체크 안 됨'); } }
        const m2 = W.__wsLog.length; B('서명완료').click();
        // 서명이 저장되면 인트라넷이 원서 창을 스스로 닫음 → 여기서는 창이 닫혀도 중단으로 보지 않음
        const t9 = Date.now(); let wc = false;
        while (Date.now() - t9 < 25000) { if (W.__wsGo === false) { stopped = '중단했습니다'; throw new Error(stopped); } try { wc = !w || w.closed; } catch (_) { wc = true; } if (wc) break; await sl(300); }
        const rq = W.__wsLog.slice(m2).filter(x => !/\/search\//.test(x.u));
        res.signReq = rq.map(x => x.u + ' ' + (x.s || '') + (x.r ? ' ' + x.r.slice(0, 200) : ''));
        let sm = alerts.slice(); if (!wc) { try { sm = [...new Set([...d().querySelectorAll('.ant-message-notice,.ant-modal-body,.ant-modal-confirm-content')].filter(vis).map(e => e.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).concat(alerts))]; } catch (_) {} }
        res.after = (wc ? '원서 창 닫힘' : path()) + ' · ' + sm.join(' / ').slice(0, 200);
        res.sign = wc ? 'closed' : '저장 안 됨 — 원서 창을 열어 뒀습니다. 회사 PC에서 서명완료를 마무리해 주세요' + (sm.length ? ' (' + sm.join(' / ').slice(0, 120) + ')' : '');
      } else res.sign = '서명 없음 (회사 PC 창에서 서명 필요)';
    } catch (e) { res.sign = String(e.message || e); if (stopped) { res.sign = stopped + ' — 원서는 제출됐고 서명은 저장되지 않았습니다'; try { if (W.__wsGo === false && w && !w.closed) w.close(); } catch (_) {} } }
    // ⑪ 등록대기목록에서 확인: [팀장확인]은 서명이 저장된 원서에서만 확인창이 뜸 → 서명 저장 여부를 이것으로 판정. 신규원서는 팀장확인까지 진행
    if (res.sign === 'closed' && res.appNo) {
      try {
        const waitP = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = f(); if (v) return v; } catch (_) {} await sl(300); } return null; };
        const vis0 = e => e && e.getClientRects().length > 0, nm = String(job.db.n);
        const find = () => [...document.querySelectorAll('tbody tr')].find(r => r.innerText.includes('(' + res.appNo + ')') && r.innerText.includes(nm));
        const qb = [...document.querySelectorAll('button')].find(x => x.innerText.replace(/\s/g, '') === '조회'); if (qb) qb.click(); await sl(2500);
        const row = await waitP(find, 12000);
        if (!row) res.sign = '원서 창은 닫혔지만 등록대기목록에서 원서를 찾지 못해 서명 저장을 확인하지 못했습니다';
        else if (/✓\s*팀장확인/.test(row.innerText)) { res.sign = 'done'; res.tc = 'done'; }
        else {
          const tb = [...row.querySelectorAll('button')].find(x => x.innerText.trim() === '[팀장확인]');
          if (!tb) res.sign = 'done-unchecked';
          else {
            tb.click();
            const got = await waitP(() => { const m = [...document.querySelectorAll('.ant-modal-wrap')].find(e => vis0(e) && /팀장 확인/.test(e.innerText) && e.innerText.includes(nm)); if (m) return { m }; const n = [...document.querySelectorAll('.ant-notification,.ant-message')].filter(vis0).map(e => e.innerText.replace(/\s+/g, ' ')).find(t => /서명이 완료되지 않은/.test(t)); return n ? { n } : null; }, 8000);
            if (!got) res.sign = 'done-unchecked';
            else if (got.n) res.sign = '서명이 저장되지 않았습니다 (인트라넷: ' + got.n.slice(0, 60) + ')';
            else { res.sign = 'done'; const cx = [...got.m.querySelectorAll('button')].find(x => x.innerText.replace(/\s/g, '') === '취소'); if (cx) cx.click(); await sl(600); log.push('서명 저장 확인'); }
          }
        }
        // 작성된 전자원서 그림을 줄여서 함께 보냄 (휴대폰 [원서 보기]용)
        try { const r3 = find(); const pb = r3 && [...r3.querySelectorAll('button')].find(x => x.innerText.trim() === '[전자원서미리보기]');
          if (pb) { pb.click();
            const im = await waitP(() => { const i = [...document.querySelectorAll('.ant-modal-wrap img')].find(x => vis0(x) && x.naturalWidth > 500); return i || null; }, 12000);
            if (im) { const cw = 1000, c = document.createElement('canvas'); c.width = cw; c.height = Math.round(im.naturalHeight * cw / im.naturalWidth); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); res.img = c.toDataURL('image/jpeg', 0.6); log.push('원서 그림 ' + Math.round(res.img.length / 1024) + 'KB'); }
            const mw = [...document.querySelectorAll('.ant-modal-wrap')].find(e => vis0(e) && e.querySelector('img')); const xb = mw && mw.querySelector('.ant-modal-close'); if (xb) xb.click(); await sl(400); } } catch (_) {}
      } catch (e) { res.sign = 'done-unchecked'; res.tc = '확인 중 오류: ' + String(e.message || e); }
    }
    res.alerts = alerts;
    if (res.sign === 'done') { try { w.close(); } catch (e) {} }
    W.__wsSum = { st: 'done' };
    return res;
  } catch (e) { if (stopped && W.__wsGo === false) keep = false; return fail(String(e.message || e) + (stopped ? ' — 제출 전후가 불확실하니 인트라넷 등록대기목록을 확인해 주세요' : '')); }
}
