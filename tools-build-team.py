#!/usr/bin/env python3
"""5팀 사이트(index.html·work.html)를 다른 팀 사이트(t3/, t4/ …)로 복사하면서 그 팀용으로 바꿈.
5팀 사이트를 고친 뒤 `python3 tools-build-team.py t3` / `t4` 를 다시 돌리면 그 팀 사이트도 같은 최신 상태가 됨."""
import re, shutil, sys, os, json
R = os.path.dirname(os.path.abspath(__file__)) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'index.html')) else '/home/claude/kigeonteam'
T = {
 't3': dict(num='3', lead='안소현', mates=['이연재'],
            rec={'안소현': '7875', '이연재': '7869'},
            rival={'안소현': '최인규', '이연재': '김기은'}, rmon={},
            fwd={'안소현': '01022179309', '이연재': '01064198498'},
            phones={'안소현': '02-539-3158', '이연재': '02-539-3151'}),
 't4': dict(num='4', lead='최인규', mates=['윤초롱', '김나영'],
            rec={'최인규': '2630', '윤초롱': '7879', '김나영': '7887'},
            rival={'최인규': '안소현', '윤초롱': '조영승', '김나영': '김동혁'}, rmon={'김나영': 3},
            fwd={'최인규': '01064516879', '최인규 ': '01074113444', '윤초롱': '01030953329', '김나영': '01072739486'},
            phones={'최인규': '02-522-0156', '윤초롱': '02-539-3163', '김나영': '02-539-3173'}),
 't6': dict(num='6', lead='이종혁', mates=['강민석'],
            rec={}, rival={}, rmon={}, fwd={},   # 녹취 내선·착신전환 번호는 아직 모름 → 알게 되면 넣기
            phones={'이종혁': '02-539-3142', '강민석': '02-539-3146'}),
}
SL = sys.argv[1]; C = T[SL]; N = C['num']; LEAD = C['lead']; MATES = C['mates']
os.makedirs(f'{R}/{SL}', exist_ok=True)
COLS = ['#16a974', '#e2621f', '#7048e8', '#3182f6']

def sub(s, old, new, count=1, need=True):
    if need and s.count(old) == 0:
        raise SystemExit(f'못 찾음: {old[:80]}')
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)
def resub(s, pat, new, what):
    s2, n = re.subn(pat, new, s, count=1, flags=re.S)
    if n != 1: raise SystemExit(f'못 바꿈: {what}')
    return s2
js = lambda v: json.dumps(v, ensure_ascii=False).replace('"', "'")

# ── index.html ──
s = open(f'{R}/index.html', encoding='utf-8').read()
s = sub(s, 'content="https://sbsmentor.github.io/Kigeonteam/">', f'content="https://sbsmentor.github.io/Kigeonteam/{SL}/">')
s = sub(s, 'content="https://sbsmentor.github.io/Kigeonteam/og.jpg?v=3"', f'content="https://sbsmentor.github.io/Kigeonteam/{SL}/og.jpg?v=3"')
s = sub(s, 'placeholder="이름 (예: 이기건)"', f'placeholder="이름 (예: {LEAD})"')
s = sub(s, "const ROOT='team5';", f"const ROOT='{SL}';")
# 같은 주소(sbsmentor.github.io)에서 5팀 로그인과 섞이지 않게 파이어베이스 앱을 따로
s = sub(s, 'try{firebase.initializeApp(firebaseConfig);db=firebase.database();auth=firebase.auth();}catch(e){console.error(e)}',
        f"let FBAPP=null;try{{FBAPP=firebase.initializeApp(firebaseConfig,'{SL}');db=FBAPP.database();auth=FBAPP.auth();}}catch(e){{console.error(e)}}")
# 휴대폰 알림 등록: 이 사이트는 파이어베이스 앱 이름이 따로라 그 앱으로 불러야 등록됨 (지금은 4팀만 켬)
if SL == 't4':
    s = sub(s, "msg=firebase.messaging()", "msg=FBAPP.messaging()")
for k in ['team5_lastName', 'team5_hol', 'team5_evalm_', 'team5_evnoti_', 'team5_preoff_']:
    s = sub(s, "'" + k, "'" + SL + k[5:], count=0)
# 5팀 전용 기능 조건 → 이 팀도 똑같이
s = s.replace("ROOT==='team5'?cqCard", f"(ROOT==='team5'||ROOT==='{SL}')?cqCard")
s = s.replace("ROOT!=='team5'", f"(ROOT!=='team5'&&ROOT!=='{SL}')")
s = s.replace("${!am&&ROOT==='team5'?recCard", f"${{!am&&(ROOT==='team5'||ROOT==='{SL}')?recCard")
s = s.replace("if(ROOT==='team5'&&$('repSend')", f"if((ROOT==='team5'||ROOT==='{SL}')&&$('repSend')")
# 팀장 전용(원서 작성·신입교육 느낀점·서브멘토·사업부 마감보고)
s = sub(s, "const wsMine=()=>(S.members[me]||{}).name==='이기건';", f"const wsMine=()=>(S.members[me]||{{}}).name==='{LEAD}';")
s = sub(s, "원서 작성은 이기건 팀장 전용입니다.", f"원서 작성은 {LEAD} 팀장 전용입니다.")
s = sub(s, "const eduNoteOn=()=>(S.members[me]||{}).name==='이기건';", f"const eduNoteOn=()=>(S.members[me]||{{}}).name==='{LEAD}';")
s = sub(s, "느낀점은 이기건 팀장님만 볼 수 있습니다.", f"느낀점은 {LEAD} 팀장님만 볼 수 있습니다.")
s = sub(s, "team5notes", f"{SL}notes", count=0)
s = sub(s, "(workTab==='pgSub'&&(S.members[me]||{}).name!=='이기건')", f"(workTab==='pgSub'&&(S.members[me]||{{}}).name!=='{LEAD}')")
s = sub(s, "(((S.members||{})[me]||{}).name==='이기건'?[['close','사업부 마감보고']]:[])", f"(((S.members||{{}})[me]||{{}}).name==='{LEAD}'?[['close','사업부 마감보고']]:[])")
s = sub(s, '— 이기건 팀장', f'— {LEAD} 팀장')
# 신입교육 '마음가짐'에서 5팀(이기건 팀장) 이야기 부분은 빼기
s = resub(s, r"\n## 🏃 5팀은 함께 달려 나가는 팀입니다.*?그게 5팀입니다\.`\},", "`},", '팀 이야기')
# 저장소 공용 파일(교육자료·가이드 그림)은 한 단계 위
s = s.replace("](edufiles/", "](../edufiles/")
s = sub(s, "async function eduDec(path,kid){", "async function eduDec(path,kid){path=String(path).replace(/^edufiles\\//,'../edufiles/');")
s = sub(s, "const GUIDE_IMG='guide/';", "const GUIDE_IMG='../guide/';")
# 사람·번호
s = sub(s, "const REC_USER={'이기건':'0358','김기은':'6646','김동혁':'7888'};", f"const REC_USER={js(C['rec'])};")
fw = ' · '.join(f"{k} {v[:3]}-{v[3:7]}-{v[7:]}" for k, v in C['fwd'].items())
s = resub(s, r"const FWD_PH=new Set\(\[[^\]]*\]\);", f"const FWD_PH=new Set({js(list(C['fwd'].values()))});   /* 착신전환: {fw} (인트라넷 담당멘토 연락처) */", 'FWD_PH')
s = sub(s, "const c={'이기건':'lee-gigeon','김기은':'kim-gieun','김동혁':'kim-donghyeok','이소영':'lee-soyoung','김규섭':'kim-gyuseop'}[(S.members[me]||{}).name];", "const c=null;")
s = sub(s, "const PHONES={'이기건':'02-6205-1338','김기은':'02-525-5269','김동혁':'02-539-3174'};", f"const PHONES={js(C.get('phones', {}))};")
s = resub(s, r"const MI_DEF=\{'이기건':\{[^\n]*\n\s*'김기은':\{[^\n]*\n\s*'김동혁':\{[^\n]*\}\};\n", "const MI_DEF={};\n", 'MI_DEF')
s = sub(s, 'placeholder="이기건"', f'placeholder="{LEAD}"', count=0)
s = sub(s, '예: <code>14:00 이기건 상담</code>', f'예: <code>14:00 {LEAD} 상담</code>')
s = sub(s, '"이기건 - 웹툰 / 28분 후 19:00"', f'"{LEAD} - 웹툰 / 28분 후 19:00"')
s = s.replace('5팀', f'{N}팀')   # 화면 글자·보고 머리말·알림 제목·신입교육 글
# 멘토 라이벌: 그 팀 사람별로 지정 (2026-12-16 기준 마감 6개 영업월 평균 총매출이 가장 가까운 다른 팀 멘토)
s = sub(s, "const RIVAL_PICK={'김동혁':'김나영'};", f"const RIVAL_PICK={js(C.get('rival', {}))};")
s = sub(s, "${pk?'직접 지목 · ':''}", "${pk?'지정 · ':''}")
s = sub(s, "const RIVAL_MON={'김동혁':3};", f"const RIVAL_MON={js(C.get('rmon', {}))};")
open(f'{R}/{SL}/index.html', 'w', encoding='utf-8').write(s)

# ── work.html ──
w = open(f'{R}/work.html', encoding='utf-8').read()
w = sub(w, '<input id="mentor" class="w1" value="이기건">', f'<input id="mentor" class="w1" value="{LEAD}">')
w = sub(w, '<input id="mentor" value="이기건"></div><div><label>연락처</label><input id="phone" value="02-6205-1338">', f'<input id="mentor" value="{LEAD}"></div><div><label>연락처</label><input id="phone" value="{C.get("phones", {}).get(LEAD, "")}">')
w = sub(w, '<input id="sbWho" style="width:120px" value="김동혁">', f'<input id="sbWho" style="width:120px" value="{MATES[0]}">')
w = sub(w, "return ['김동혁','김기은']; })();", f"return {js(MATES)}; }})();")
w = resub(w, r"const TMWHO=\{[^;]*\};", "const TMWHO={};", 'TMWHO')
w = sub(w, "const TMCOL={'이기건':'#191f28','김기은':'#16a974','김동혁':'#e2621f'};", f"const TMCOL={js({LEAD: '#191f28', **{m: COLS[i] for i, m in enumerate(MATES)}})};")
w = sub(w, "const MV_LEAD={'이기건':['이기건','김기은','김동혁']};", f"const MV_LEAD={js({LEAD: [LEAD] + MATES})};")
w = resub(w, r"const PAY_HIST=\{'이기건':[^\n]*?\]\]\]\}\};", "const PAY_HIST={};", 'PAY_HIST')
w = sub(w, "if(me.name&&me.name!=='이기건') return sbSt('서브멘토 넣기는 이기건 팀장만 쓸 수 있습니다.',1);", f"if(me.name&&me.name!=='{LEAD}') return sbSt('서브멘토 넣기는 {LEAD} 팀장만 쓸 수 있습니다.',1);")
w = sub(w, "const PHONES={'이기건':'02-6205-1338','김기은':'02-525-5269','김동혁':'02-539-3174'};", f"const PHONES={js(C.get('phones', {}))};")
# 이 브라우저에 저장하는 값이 5팀 것과 섞이지 않게
w = w.replace("localStorage.getItem('kn_", f"localStorage.getItem('{SL}_kn_").replace("localStorage.setItem('kn_", f"localStorage.setItem('{SL}_kn_")
w = sub(w, "TMDEF='https://docs.google.com/spreadsheets/d/1Ix15H8XYCb1iOlhah5Gdb9y3x3SRryP1Cm6ILZ6N8C4/edit?gid=786422227#gid=786422227'", "TMDEF=''")   # 5팀 구글시트는 안 씀
w = w.replace("TMKEY='kn_team_sheet_v1'", f"TMKEY='{SL}_kn_team_sheet_v1'")
w = w.replace('5팀', f'{N}팀')
open(f'{R}/{SL}/work.html', 'w', encoding='utf-8').write(w)

# ── 나머지 파일 ──
e = open(f'{R}/estimate.html', encoding='utf-8').read()
e = sub(e, '<input id="mentor" value="이기건"></div><div><label>연락처</label><input id="phone" value="02-6205-1338">', f'<input id="mentor" value="{LEAD}"></div><div><label>연락처</label><input id="phone" value="{C.get("phones", {}).get(LEAD, "")}">')
open(f'{R}/{SL}/estimate.html', 'w', encoding='utf-8').write(e)
for f in ['docs.html', 'logo.png', 'a.png', 'b.png', 'kgw-extension.zip']:
    shutil.copy(f'{R}/{f}', f'{R}/{SL}/{f}')
sw = open(f'{R}/sw.js', encoding='utf-8').read()
open(f'{R}/{SL}/sw.js', 'w', encoding='utf-8').write(sw.replace('5팀 영업관리', f'{N}팀 영업관리').replace("'kg5-shell-", f"'{SL}-shell-"))
m = open(f'{R}/manifest.webmanifest', encoding='utf-8').read().replace('5팀', f'{N}팀')
open(f'{R}/{SL}/manifest.webmanifest', 'w', encoding='utf-8').write(m)
print('ok', SL)
