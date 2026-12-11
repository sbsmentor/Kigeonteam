#!/usr/bin/env python3
"""5팀 사이트(index.html·work.html)를 3팀 사이트(t3/)로 복사하면서 3팀용으로 바꿈.
5팀 사이트를 고친 뒤 이 스크립트를 다시 돌리면 3팀 사이트도 같은 최신 상태가 됨."""
import re, shutil, sys, os
R = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/kigeonteam'
os.makedirs(f'{R}/t3', exist_ok=True)

def sub(s, old, new, count=1, need=True):
    n = s.count(old)
    if need and n == 0:
        raise SystemExit(f'못 찾음: {old[:80]}')
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)

# ── index.html ──
s = open(f'{R}/index.html', encoding='utf-8').read()
s = sub(s, '<title>5팀 영업관리 | SBS아카데미게임학원 강남점</title>', '<title>3팀 영업관리 | SBS아카데미게임학원 강남점</title>')
s = sub(s, '<meta property="og:site_name" content="5팀 영업관리">', '<meta property="og:site_name" content="3팀 영업관리">')
s = sub(s, '<meta property="og:url" content="https://sbsmentor.github.io/Kigeonteam/">', '<meta property="og:url" content="https://sbsmentor.github.io/Kigeonteam/t3/">')
s = sub(s, '<meta property="og:title" content="5팀 영업관리 | SBS아카데미게임학원 강남점">', '<meta property="og:title" content="3팀 영업관리 | SBS아카데미게임학원 강남점">')
s = sub(s, 'content="https://sbsmentor.github.io/Kigeonteam/og.jpg?v=1"', 'content="https://sbsmentor.github.io/Kigeonteam/t3/og.jpg?v=1"')
s = sub(s, '<meta name="apple-mobile-web-app-title" content="5팀 영업관리">', '<meta name="apple-mobile-web-app-title" content="3팀 영업관리">')
s = sub(s, '<h1>5팀 영업관리</h1>', '<h1>3팀 영업관리</h1>')
s = sub(s, '<b>5팀 영업관리</b>', '<b>3팀 영업관리</b>')
s = sub(s, '사업부 5팀</span>', '사업부 3팀</span>')
s = sub(s, 'placeholder="이름 (예: 이기건)"', 'placeholder="이름 (예: 안소현)"')
s = sub(s, "const ROOT='team5';", "const ROOT='t3';")
# 같은 주소(sbsmentor.github.io)에서 5팀 로그인과 섞이지 않게 파이어베이스 앱을 따로
s = sub(s, 'try{firebase.initializeApp(firebaseConfig);db=firebase.database();auth=firebase.auth();}catch(e){console.error(e)}',
        "let FBAPP=null;try{FBAPP=firebase.initializeApp(firebaseConfig,'t3');db=FBAPP.database();auth=FBAPP.auth();}catch(e){console.error(e)}")
for k in ['team5_lastName', 'team5_hol', 'team5_evalm_', 'team5_evnoti_', 'team5_preoff_']:
    s = sub(s, "'" + k, "'t3" + k[5:], count=0)
# 5팀 전용 기능 조건 → 3팀도 똑같이
s = s.replace("ROOT==='team5'?cqCard", "(ROOT==='team5'||ROOT==='t3')?cqCard")
s = s.replace("ROOT!=='team5'", "(ROOT!=='team5'&&ROOT!=='t3')")
s = s.replace("${!am&&ROOT==='team5'?recCard", "${!am&&(ROOT==='team5'||ROOT==='t3')?recCard")
s = s.replace("if(ROOT==='team5'&&$('repSend')", "if((ROOT==='team5'||ROOT==='t3')&&$('repSend')")
# 원서 작성·신입교육: 안소현 팀장 기준
s = sub(s, "const wsMine=()=>(S.members[me]||{}).name==='이기건';", "const wsMine=()=>(S.members[me]||{}).name==='안소현';")
s = sub(s, "원서 작성은 이기건 팀장 전용입니다.", "원서 작성은 안소현 팀장 전용입니다.")
s = sub(s, "const EXT_LATEST=(S.members[me]||{}).name==='이기건'?", "const EXT_LATEST=(S.members[me]||{}).name==='안소현'?")
s = sub(s, "const eduNoteOn=()=>(S.members[me]||{}).name==='이기건';", "const eduNoteOn=()=>(S.members[me]||{}).name==='안소현';")
s = sub(s, "느낀점은 이기건 팀장님만 볼 수 있습니다.", "느낀점은 안소현 팀장님만 볼 수 있습니다.")
s = sub(s, "team5notes", "t3notes", count=0)
# 신입교육 '마음가짐'에서 5팀(이기건 팀장) 이야기 부분은 빼기
s, n = re.subn(r"\n## 🏃 5팀은 함께 달려 나가는 팀입니다.*?그게 5팀입니다\.`\},", "`},", s, count=1, flags=re.S)
if n != 1: raise SystemExit('팀 이야기 못 뺌')
# 저장소 공용 파일(교육자료·가이드 그림)은 한 단계 위
s = s.replace("](edufiles/", "](../edufiles/")
s = sub(s, "async function eduDec(path,kid){", "async function eduDec(path,kid){path=String(path).replace(/^edufiles\\//,'../edufiles/');")
s = sub(s, "const GUIDE_IMG='guide/';", "const GUIDE_IMG='../guide/';")
# 사람·번호
s = sub(s, "const GW_ROOM=1699,GW_USER=2736;", "const GW_ROOM=1699,GW_USER=959;")   # 다우메신저 조회는 안소현 팀장 PC에서 (안소현 사용자 번호 959)
s = sub(s, "const REC_USER={'이기건':'0358','김기은':'6646','김동혁':'7888'};", "const REC_USER={'안소현':'7875','이연재':'7869'};")
s, n = re.subn(r"const FWD_PH=new Set\(\[[^\]]*\]\);", "const FWD_PH=new Set(['01022179309','01064198498']);   /* 착신전환: 안소현 010-2217-9309 · 이연재 010-6419-8498 (인트라넷 담당멘토 연락처) */", s, count=1)
if n != 1: raise SystemExit('FWD_PH 못 바꿈')
s = sub(s, "const c={'이기건':'lee-gigeon','김기은':'kim-gieun','김동혁':'kim-donghyeok'}[(S.members[me]||{}).name];", "const c=null;")
s = sub(s, "(workTab==='pgSub'&&(S.members[me]||{}).name!=='이기건')", "(workTab==='pgSub'&&(S.members[me]||{}).name!=='안소현')")
s = sub(s, '— 이기건 팀장', '— 안소현 팀장')
s = sub(s, "(((S.members||{})[me]||{}).name==='이기건'?[['close','사업부 마감보고']]:[])", "(((S.members||{})[me]||{}).name==='안소현'?[['close','사업부 마감보고']]:[])")
s = sub(s, "const PHONES={'이기건':'02-6205-1338','김기은':'02-525-5269','김동혁':'02-539-3174'};", "const PHONES={};")
s, n = re.subn(r"const MI_DEF=\{'이기건':\{[^\n]*\n\s*'김기은':\{[^\n]*\n\s*'김동혁':\{[^\n]*\}\};\n", "const MI_DEF={};\n", s, count=1)
if n != 1: raise SystemExit('MI_DEF 못 바꿈')
s = sub(s, 'placeholder="이기건"', 'placeholder="안소현"', count=0)
s = sub(s, '예: <code>14:00 이기건 상담</code>', '예: <code>14:00 안소현 상담</code>')
s = sub(s, '"이기건 - 웹툰 / 28분 후 19:00"', '"안소현 - 웹툰 / 28분 후 19:00"')
s = sub(s, '5팀 영업관리 사이트 사용법', '3팀 영업관리 사이트 사용법', need=False)
s = s.replace('5팀', '3팀')   # 화면 글자·보고 머리말·알림 제목 (신입교육은 메뉴에서 뺌)
open(f'{R}/t3/index.html', 'w', encoding='utf-8').write(s)

# ── work.html ──
w = open(f'{R}/work.html', encoding='utf-8').read()
w = sub(w, '<input id="mentor" class="w1" value="이기건">', '<input id="mentor" class="w1" value="안소현">')
w = sub(w, '<input id="mentor" value="이기건"></div><div><label>연락처</label><input id="phone" value="02-6205-1338">', '<input id="mentor" value="안소현"></div><div><label>연락처</label><input id="phone" value="">')
w = sub(w, '<input id="sbWho" style="width:120px" value="김동혁">', '<input id="sbWho" style="width:120px" value="이연재">')
w = sub(w, "return ['김동혁','김기은']; })();", "return ['이연재']; })();")
w, n = re.subn(r"const TMWHO=\{[^;]*\};", "const TMWHO={};", w, count=1)
if n != 1: raise SystemExit('TMWHO 못 바꿈')
w = sub(w, "const TMCOL={'이기건':'#191f28','김기은':'#16a974','김동혁':'#e2621f'};", "const TMCOL={'안소현':'#191f28','이연재':'#16a974'};")
w = sub(w, "const MV_LEAD={'이기건':['이기건','김기은','김동혁']};", "const MV_LEAD={'안소현':['안소현','이연재']};")
w, n = re.subn(r"const PAY_HIST=\{'이기건':[^\n]*?\]\]\]\}\};", "const PAY_HIST={};", w, count=1)
if n != 1: raise SystemExit('PAY_HIST 못 바꿈')
w = sub(w, "if(me.name&&me.name!=='이기건') return sbSt('서브멘토 넣기는 이기건 팀장만 쓸 수 있습니다.',1);", "if(me.name&&me.name!=='안소현') return sbSt('서브멘토 넣기는 안소현 팀장만 쓸 수 있습니다.',1);")
w = sub(w, "const PHONES={'이기건':'02-6205-1338','김기은':'02-525-5269','김동혁':'02-539-3174'};", "const PHONES={};")
# 이 브라우저에 저장하는 값이 5팀 것과 섞이지 않게
w = w.replace("localStorage.getItem('kn_", "localStorage.getItem('t3_kn_").replace("localStorage.setItem('kn_", "localStorage.setItem('t3_kn_")
w = sub(w, "TMDEF='https://docs.google.com/spreadsheets/d/1Ix15H8XYCb1iOlhah5Gdb9y3x3SRryP1Cm6ILZ6N8C4/edit?gid=786422227#gid=786422227'", "TMDEF=''")   # 5팀 구글시트는 안 씀
w = w.replace("TMKEY='kn_team_sheet_v1'", "TMKEY='t3_kn_team_sheet_v1'")
w = w.replace('5팀', '3팀')
open(f'{R}/t3/work.html', 'w', encoding='utf-8').write(w)

# ── 나머지 파일 ──
for f in ['estimate.html', 'logo.png', 'a.png', 'b.png', 'kgw-extension.zip']:
    shutil.copy(f'{R}/{f}', f'{R}/t3/{f}')
sw = open(f'{R}/sw.js', encoding='utf-8').read()
sw = sw.replace('5팀 영업관리', '3팀 영업관리').replace("'kg5-shell-", "'t3-shell-")
open(f'{R}/t3/sw.js', 'w', encoding='utf-8').write(sw)
m = open(f'{R}/manifest.webmanifest', encoding='utf-8').read().replace('5팀', '3팀')
open(f'{R}/t3/manifest.webmanifest', 'w', encoding='utf-8').write(m)
print('ok')
