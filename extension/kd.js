// 업무도우미(work.koreaedugroup.com/assistant) 창에서 자동으로 실행
// 로그인하면 생기는 로그인 정보(hermes_user)를 확장 프로그램에 넘겨 둠 → 5팀 영업관리 사이트의 바이럴 보고를 업무도우미 '마케팅 활동'에 올릴 때 씀
// 비밀번호는 읽지도 저장하지도 않음. 로그인 정보는 이 PC의 확장 프로그램 안에만 저장되고, 업무도우미 주소로만 쓰임
(() => {
  if (window.__kdOn) return; window.__kdOn = 1;
  const expOf = tk => { try { const n = Number(atob(String(tk).replace(/-/g, '+').replace(/_/g, '/')).split('|')[2]); return Number.isFinite(n) ? n * 1000 : 0; } catch (e) { return 0; } };
  let last = '';
  const save = () => {
    let u = null; try { u = JSON.parse(localStorage.getItem('hermes_user') || 'null'); } catch (e) {}
    const tk = (u && u.token) || '';
    if (tk === last) return; last = tk;
    try { chrome.runtime.sendMessage({ t: 'kd-tok', token: tk, name: (u && u.name) || '', exp: tk ? expOf(tk) : 0 }, r => { void chrome.runtime.lastError; if (r && r.sent) note(r); }); } catch (e) {}
  };
  // 로그인하자마자 대기 중이던 바이럴이 올라갔으면 화면 아래에 잠깐 알려 줌
  const note = r => {
    const m = document.createElement('div');
    m.textContent = `✓ 5팀 영업관리 바이럴 ${r.sent}건을 마케팅 활동에 올렸습니다${r.dup ? ` (이미 있던 ${r.dup}건 제외)` : ''}. 새로고침하면 보입니다.`;
    m.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#191f28;color:#ffd84d;padding:12px 20px;border-radius:999px;z-index:2147483647;font:700 14px sans-serif';
    document.body.appendChild(m); setTimeout(() => m.remove(), 6000);
  };
  save(); setTimeout(save, 1500); setInterval(save, 5000);
  addEventListener('storage', e => { if (e.key === 'hermes_user') save(); });
})();
