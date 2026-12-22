#!/usr/bin/env python3
"""5팀 사이트(index·work·estimate·docs)에서 바뀐 부분만 손병운 사이트(sbw/)에 자동으로 옮김.
손병운 전용으로 바꾼 줄은 그대로 두고, 겹치는 곳은 손병운 것을 남기고 '겹침'으로 알려 줌 (그 줄만 직접 확인).
5팀 파일을 고친 뒤(커밋 전) `python3 tools-sync-sbw.py` 실행. 확인만: --dry / 이번 변경은 안 옮기기: --skip / 지금을 기준점으로: --init"""
import subprocess, sys, os, json, tempfile, difflib, re
R = os.path.dirname(os.path.abspath(__file__)); B = f'{R}/tools-sbw-base.json'
F = ['index.html', 'work.html', 'estimate.html', 'docs.html']
git = lambda *a, **k: subprocess.run(['git', '-C', R, *a], capture_output=True, **k)
def blob(f): return git('hash-object', '-w', f, check=True).stdout.decode().strip()
if '--init' in sys.argv:
    src = {f: git('rev-parse', f'HEAD:{f}', check=True).stdout.decode().strip() for f in F}
    json.dump(src, open(B, 'w'), indent=1); print('기준점 저장'); sys.exit()
def resolve(t):
    # 겹친 덩어리도 줄 수가 같으면 줄마다 따로 합침 (바로 옆줄만 손병운용으로 바뀐 경우). 같은 줄을 양쪽이 바꾼 곳만 손병운 것을 남김
    R_, miss, st, P = [], [], None, None
    for l in t.split('\n'):
        if st is None and l.startswith('<<<<<<< '): st, P = 'o', {'o': [], 'b': [], 't': []}
        elif st == 'o' and l.startswith('||||||| '): st = 'b'
        elif st == 'b' and l == '=======': st = 't'
        elif st == 't' and l.startswith('>>>>>>> '):
            st = None; o, b, h = P['o'], P['b'], P['t']; bad = []
            if len(o) == len(b) == len(h):
                for x, y, z in zip(o, b, h):
                    if x == y or x == z: R_.append(z)
                    else:
                        R_.append(x)
                        if z != y: bad.append(z)
            else:   # 줄 수가 다르면: 5팀이 바꾼 묶음의 원래 줄이 손병운 쪽에 그대로 한 번 있을 때만 그 자리에서 바꿈
                o = list(o)
                for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, b, h, autojunk=False).get_opcodes():
                    if tag == 'equal': continue
                    old, k = b[i1:i2], i2 - i1
                    at = [n for n in range(len(o) - k + 1) if o[n:n + k] == old] if k else []
                    if len(at) == 1: o[at[0]:at[0] + k] = h[j1:j2]
                    else: bad += h[j1:j2] or ['(5팀에서 줄이 빠짐)']
                R_ += o
            if bad: miss.append(bad)
        elif st: P[st].append(l)
        else: R_.append(l)
    return '\n'.join(R_), miss
if '--skip' in sys.argv:   # 이번 변경은 손병운 사이트에 넣지 않고 기준점만 옮김
    json.dump({f: blob(f) for f in F}, open(B, 'w'), indent=1); print('이번 변경은 건너뜀'); sys.exit()
base = json.load(open(B)); dry = '--dry' in sys.argv; bad = 0; out = {}
for f in F:
    new = blob(f)
    if new == base[f]: print(f, '바뀐 것 없음'); continue
    with tempfile.TemporaryDirectory() as d:
        r = git('cat-file', 'blob', base[f])
        if r.returncode: sys.exit(f'{f}: 기준점 파일을 git에서 찾지 못함')
        open(d + '/base', 'wb').write(r.stdout)
        c = subprocess.run(['git', 'merge-file', '-p', '--diff3', f'{R}/sbw/{f}', d + '/base', f'{R}/{f}'], capture_output=True)
        if c.returncode > 127: sys.exit(f'{f}: 합치기 실패 {c.stderr.decode()}')
        res, miss = resolve(c.stdout.decode())
        # 안 옮겨진 줄에서 새로 만든 이름을, 옮겨진 다른 줄이 쓰고 있으면 화면이 깨짐 → 저장하지 않고 멈춤
        dec = lambda n, t: re.search(r'(?:const|let|var|function|,)\s*' + re.escape(n) + r'\s*[=(]', t)
        names = {n for L in miss for x in L for n in re.findall(r'(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)', x)}
        broke = [n for n in names if len(n) > 2 and re.search(r'(?<![\w$.])' + re.escape(n) + r'(?![\w$])', res) and not dec(n, res)]
        if broke: sys.exit(f'{f}: 멈춤 — 손병운 쪽에 없는 이름을 쓰게 됨: {broke} → sbw/{f}에 먼저 넣고 다시 실행')
        out[f] = res; print(f, f'반영 · 겹침 {len(miss)}곳' if miss else '반영'); bad += len(miss)
        for L in miss:
            for x in L: print('   5팀에서 바뀐 줄:', x.strip()[:170])
    base[f] = new
if not dry:
    for f, res in out.items(): open(f'{R}/sbw/{f}', 'w', encoding='utf-8', newline='').write(res)
    json.dump(base, open(B, 'w'), indent=1)
print(f'겹침 {bad}곳은 손병운 것을 그대로 둠' if bad else '겹침 없음')
