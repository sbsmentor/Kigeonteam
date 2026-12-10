// 2.7 전자원서 자동 작성: 인트라넷 '등록대기원서현황' 화면에서 [원서 작성]을 눌러 인트라넷 전자원서 창을 그대로 채우고 제출·서명까지 함
// (bg.js가 인트라넷 탭 안에서 실행. 인트라넷 원래 화면을 쓰므로 금액 계산·원서 이미지는 인트라넷이 직접 만듦)
// job: { db:{n,ph4,dt}, kind:'add', course:{no,name}, subs:[{no,name}], extras:[{no,name,free}], cdisc, memo, expect, sig:[[[x,y],...],...], gsig }
async function wsBot(job) {
  const W = window, sl = ms => new Promise(r => setTimeout(r, ms)), log = [];
  const until = async (f, ms = 15000, step = 250) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = f(); if (v) return v; } catch (e) {} await sl(step); } return null; };
  const fail = (err, w) => { const r = { ok: 0, err, log }; try { r.page = w && !w.closed ? w.location.pathname + ' · ' + w.document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) : ''; } catch (e) {} return r; };
  const num = s => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
  try { if (W.__wsPw && !W.__wsPw.closed) W.__wsPw.close(); } catch (e) {}
  W.__wsPw = null; W.__wsLog = [];
  if (!W.__wsOw) W.__wsOw = W.open.bind(W);
  W.open = function (u, n, f) { const p = W.__wsOw(u, n, f); W.__wsPw = p; return p; };
  const alerts = []; const oa = W.alert; W.alert = m => { alerts.push(String(m)); };
  const btn = await until(() => [...document.querySelectorAll('button')].find(b => b.innerText.trim() === '원서 작성'), 20000);
  if (!btn) { W.alert = oa; return fail('등록대기원서현황 화면에서 [원서 작성] 버튼을 찾지 못했습니다 (인트라넷 로그인 확인)'); }
  btn.click();
  // 창이 열리는 대로 화면 그리기(requestAnimationFrame)를 타이머로 바꿈 → 회사 PC 화면이 잠겨 있어도 멈추지 않음 + 인트라넷 요청 기록
  const hook = w => { try { if (!w.__wsRaf) { w.requestAnimationFrame = cb => w.setTimeout(() => cb(w.performance.now()), 16); w.cancelAnimationFrame = id => w.clearTimeout(id); w.__wsRaf = 1; }
    if (!w.__wsX && w.XMLHttpRequest) { const X = w.XMLHttpRequest.prototype, oo = X.open, os = X.send;
      X.open = function (m, u) { this.__u = String(u); return oo.apply(this, arguments); };
      X.send = function (b) { const me = this, rec = { u: String(me.__u).replace(location.origin, ''), at: Date.now() }; W.__wsLog.push(rec); me.addEventListener('load', () => { rec.s = me.status; if (/insert|update|save|sign/i.test(rec.u)) rec.r = String(me.responseText || '').slice(0, 2000); }); return os.apply(this, arguments); };
      w.__wsX = 1; }
    w.alert = m => alerts.push(String(m)); w.confirm = m => { alerts.push('확인창: ' + m); return true; }; } catch (e) {} };
  const w = await until(() => { const p = W.__wsPw; if (p && !p.closed) { hook(p); if (p.location.pathname === '/tablet/E050401' && [...p.document.querySelectorAll('button')].some(b => b.innerText.includes('등록정보 가져오기'))) return p; } return null; }, 30000, 100);
  W.alert = oa;
  if (!w) return fail(alerts.some(a => /팝업/.test(a)) ? '팝업이 막혀 있습니다. 회사 PC 크롬에서 kegone.koreagroupware.com 팝업을 [항상 허용]으로 바꿔 주세요.' : '전자원서 창이 열리지 않았습니다', W.__wsPw);
  const d = () => w.document;
  const vis = e => e && e.getClientRects().length > 0;
  const B = t => [...d().querySelectorAll('button')].find(b => b.innerText.trim() === t && vis(b) && !b.disabled);
  const setv = (el, v) => { const P = el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype; el.focus && el.focus(); Object.getOwnPropertyDescriptor(P, 'value').set.call(el, v); el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const blur = el => { try { el.blur(); el.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true })); } catch (e) {} };
  const path = () => w.location.pathname;
  const rows = () => [...d().querySelectorAll('.ant-table-tbody tr.ant-table-row')].filter(vis);
  const cells = r => [...r.children].map(c => c.innerText.trim());
  const sec = name => { const s = [...d().querySelectorAll('*')].find(e => e.childElementCount < 3 && e.innerText && e.innerText.trim() === name && vis(e)); let el = s, b = null; for (let k = 0; k < 6 && el && !b; k++) { el = el.parentElement; b = el && [...el.querySelectorAll('button')].find(x => x.innerText.trim() === '추가'); } return b; };
  const back = async p => { if (await until(() => path() === p, 12000)) { await sl(600); return true; } return false; };
  try {
    // ① 문의DB 고르기
    d().querySelectorAll('button').forEach(b => { if (b.innerText.includes('등록정보 가져오기') && vis(b)) b.click(); });
    const nm = await until(() => [...d().querySelectorAll('input')].find(i => i.placeholder === '성명 입력' && vis(i)));
    if (!nm) return fail('문의DB 검색창이 열리지 않았습니다', w);
    setv(nm, job.db.n); await sl(300); B('조회').click();
    const pick = await until(() => rows().find(r => { const cs = cells(r), c = cs.join(' '); return cs.includes(job.db.n) && c.includes(job.db.ph4) && c.includes(job.db.dt); }), 15000);
    if (!pick) return fail(`문의DB를 찾지 못했습니다 (${job.db.n} · ${job.db.ph4} · ${job.db.dt})`, w);
    pick.click(); const ri = pick.querySelector('input'); if (ri && !ri.checked) ri.click(); await sl(400);
    B('선택').click();
    const nx = await until(() => B('추가원서 작성') || (path() === '/tablet/E050401' && [...d().querySelectorAll('input')].some(i => i.placeholder === '수강생 이름 입력' && i.value)) ? 1 : 0, 15000);
    if (job.kind === 'add') {
      if (!B('추가원서 작성')) return fail('기존 수강생이 아니라서 추가원서를 쓸 수 없습니다 (신규원서 대상)', w);
      B('추가원서 작성').click();
      if (!(await back('/tablet/E051101'))) return fail('추가원서 화면이 열리지 않았습니다', w);
    } else return fail('신규원서는 아직 자동 작성이 열리지 않았습니다', w);
    if (!nx) return fail('문의DB 선택 뒤 화면이 바뀌지 않았습니다', w);
    const form = path();
    // ② 과정 + 과정 안 과목
    const addSubs = async list => {
      for (const s of list) {
        const q = await until(() => [...d().querySelectorAll('input')].find(i => i.placeholder === '과목 입력' && vis(i)));
        if (!q) throw new Error('과목 검색창을 찾지 못했습니다');
        setv(q, s.name); await sl(300); B('조회').click();
        const r = await until(() => rows().find(r => cells(r).includes(String(s.no))), 12000);
        if (!r) throw new Error(`과목을 찾지 못했습니다: ${s.name} (${s.no})`);
        const cb = r.querySelector('input[type=checkbox]'); if (!cb.checked) cb.click(); await sl(250);
        B('추가').click();
        if (!(await until(() => [...d().querySelectorAll('.ant-modal')].some(m => vis(m) && /담았습니다/.test(m.innerText)), 8000))) throw new Error('과목 담기 확인이 안 됩니다: ' + s.name);
        log.push('담음 ' + s.name);
        const more = await until(() => B('더 추가'), 3000); if (more) more.click(); await sl(500);
      }
      const done = await until(() => [...d().querySelectorAll('button')].find(b => /^완료/.test(b.innerText.trim()) && vis(b)));
      const n = num((done.innerText.match(/\((\d+)\)/) || [])[1]);
      if (n !== list.length) throw new Error(`담긴 과목 수가 다릅니다 (${n}/${list.length})`);
      done.click(); if (!(await back(form))) throw new Error('원서 화면으로 돌아오지 못했습니다');
    };
    if (job.course) {
      const cb = sec('과정수강료'); if (!cb) return fail('과정수강료 [추가] 버튼을 찾지 못했습니다', w);
      cb.click();
      const cr = await until(() => rows().find(r => cells(r).includes(String(job.course.no))), 12000);
      if (!cr) return fail('과정을 찾지 못했습니다: ' + job.course.name, w);
      cr.querySelector('input').click(); await sl(300); B('추가').click();
      if (!(await back(form))) return fail('과정 추가 뒤 원서 화면으로 돌아오지 못했습니다', w);
      const crow = () => [...d().querySelectorAll('tr')].find(r => r.children[1] && r.children[1].innerText.trim() === job.course.name && [...r.querySelectorAll('button')].some(b => b.innerText.trim() === '삭제') && [...r.querySelectorAll('button')].some(b => b.innerText.trim() === '추가'));
      const row = await until(crow); if (!row) return fail('추가한 과정 줄을 찾지 못했습니다', w);
      if (job.subs.length) { [...row.querySelectorAll('button')].find(b => b.innerText.trim() === '추가').click(); await until(() => path() !== form); await addSubs(job.subs); }
      if (job.cdisc > 0) { const r2 = crow(), inp = r2 && r2.children[4] && r2.children[4].querySelector('input'); if (!inp) return fail('과정 할인금액 칸을 찾지 못했습니다', w); setv(inp, String(job.cdisc)); blur(inp); await sl(800); }
    }
    // ③ 과목수강료 (무료 포함)
    if (job.extras.length) {
      const eb = sec('과목수강료'); if (!eb) return fail('과목수강료 [추가] 버튼을 찾지 못했습니다', w);
      eb.click(); await until(() => path() !== form); await addSubs(job.extras);
      for (const s of job.extras.filter(x => x.free)) {
        const r = [...d().querySelectorAll('tr')].find(r => r.querySelectorAll('input[type=checkbox]').length === 2 && [...r.children].some(c => c.innerText.trim() === s.name));
        if (!r) return fail('무료 체크할 과목 줄을 찾지 못했습니다: ' + s.name, w);
        const fc = r.querySelectorAll('input[type=checkbox]')[1]; if (!fc.checked) fc.click(); await sl(300);
      }
    }
    // ④ 메모
    if (job.memo) { const m = [...d().querySelectorAll('textarea,input')].find(i => /메모를 입력/.test(i.placeholder || '') && vis(i)); if (m) { setv(m, job.memo); blur(m); } }
    await sl(800);
    // ⑤ 인트라넷이 계산한 금액이 휴대폰에서 본 금액과 같을 때만 제출
    const t = d().body.innerText.replace(/\n\s*\n/g, '\n'), tot = num((t.match(/총 견적금액\n([^\n]+)/) || [])[1]);
    if (tot !== job.expect) return fail(`금액이 다릅니다 — 인트라넷 ${tot.toLocaleString()}원 / 휴대폰 ${job.expect.toLocaleString()}원. 제출하지 않았습니다.`, w);
    const mark = W.__wsLog.length;
    B('전자원서 작성').click();
    const ins = await until(() => W.__wsLog.slice(mark).find(x => /\/insert(Additional)?Application/.test(x.u) && x.s), 60000);
    if (!ins) return fail('전자원서 저장 응답이 없습니다' + (alerts.length ? ' · ' + alerts.join(' / ') : ''), w);
    let rj = null; try { rj = JSON.parse(ins.r); } catch (e) {}
    if (!rj || !rj.errorCode || rj.errorCode.code !== 'OK') return fail('인트라넷이 저장을 거절했습니다: ' + ((rj && rj.errorCode && rj.errorCode.message) || ins.s), w);
    const res = { ok: 1, appNo: rj.data && rj.data.applicationno, issueNo: rj.data && rj.data.applicationissueno, round: rj.data && rj.data.enrollmentno, total: tot, log, alerts };
    // ⑥ 서명: 휴대폰에서 쓴 획을 서명칸에 그대로 다시 그림
    if (!(await back('/tablet/E050404'))) { res.sign = '서명 화면이 열리지 않음'; return res; }
    const draw = async strokes => {
      const c = await until(() => [...d().querySelectorAll('canvas')].find(vis)); if (!c) throw new Error('서명칸이 열리지 않았습니다');
      const R = c.getBoundingClientRect(), ev = (t, p) => c.dispatchEvent(new w.MouseEvent(t, { bubbles: true, cancelable: true, view: w, button: 0, buttons: t === 'mouseup' ? 0 : 1, clientX: R.left + p[0] * R.width, clientY: R.top + p[1] * R.height }));
      for (const s of strokes) { if (!s.length) continue; ev('mousedown', s[0]); for (const p of s.slice(1)) { ev('mousemove', p); await sl(4); } ev('mouseup', s[s.length - 1]); await sl(30); }
      const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i]) n++;
      if (n < 30) throw new Error('서명이 그려지지 않았습니다');
      B('저장').click(); await until(() => !vis(c), 8000); await sl(500);
    };
    try {
      if (job.sig && job.sig.length) { B('서명').click(); await draw(job.sig); log.push('수강생 서명'); }
      if (job.gsig && job.gsig.length) { B('법정대리인 서명').click(); await draw(job.gsig); log.push('법정대리인 서명'); }
      if (job.sig && job.sig.length) {
        const m2 = W.__wsLog.length; B('서명완료').click(); await sl(6000);
        res.signReq = W.__wsLog.slice(m2).map(x => x.u + ' ' + (x.s || '') + (x.r ? ' ' + x.r.slice(0, 200) : ''));
        res.after = path() + ' · ' + d().body.innerText.replace(/\s+/g, ' ').slice(0, 200);
        res.sign = 'done';
      } else res.sign = '서명 없음 (회사 PC 창에서 서명 필요)';
    } catch (e) { res.sign = String(e.message || e); }
    res.alerts = alerts;
    if (res.sign === 'done') { try { w.close(); } catch (e) {} }
    return res;
  } catch (e) { return fail(String(e.message || e), w); }
}
