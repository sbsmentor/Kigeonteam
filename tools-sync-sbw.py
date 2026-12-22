#!/usr/bin/env python3
"""5팀 사이트(index·work·estimate·docs)에서 바뀐 부분만 손병운 사이트(sbw/)에 자동으로 옮김.
손병운 전용으로 바꾼 줄은 그대로 두고, 겹치는 곳은 손병운 것을 남기고 '겹침'으로 알려 줌 (그 줄만 직접 확인).
5팀 파일을 고친 뒤(커밋 전) `python3 tools-sync-sbw.py` 실행. 확인만: --dry / 지금을 기준점으로: --init"""
import subprocess, sys, os, json, tempfile
R = os.path.dirname(os.path.abspath(__file__)); B = f'{R}/tools-sbw-base.json'
F = ['index.html', 'work.html', 'estimate.html', 'docs.html']
git = lambda *a, **k: subprocess.run(['git', '-C', R, *a], capture_output=True, **k)
def blob(f): return git('hash-object', '-w', f, check=True).stdout.decode().strip()
if '--init' in sys.argv:
    src = {f: git('rev-parse', f'HEAD:{f}', check=True).stdout.decode().strip() for f in F}
    json.dump(src, open(B, 'w'), indent=1); print('기준점 저장'); sys.exit()
base = json.load(open(B)); dry = '--dry' in sys.argv; bad = 0; out = {}
for f in F:
    new = blob(f)
    if new == base[f]: print(f, '바뀐 것 없음'); continue
    with tempfile.TemporaryDirectory() as d:
        r = git('cat-file', 'blob', base[f])
        if r.returncode: sys.exit(f'{f}: 기준점 파일을 git에서 찾지 못함')
        open(d + '/base', 'wb').write(r.stdout)
        m = lambda *o: subprocess.run(['git', 'merge-file', '-p', *o, f'{R}/sbw/{f}', d + '/base', f'{R}/{f}'], capture_output=True)
        c = m('--diff3'); n = c.returncode
        if n > 127: sys.exit(f'{f}: 합치기 실패 {c.stderr.decode()}')
        res = m('--ours').stdout if n else c.stdout
        if not res.rstrip().endswith(b'</html>') and open(f'{R}/{f}', 'rb').read().rstrip().endswith(b'</html>'): sys.exit(f'{f}: 결과가 이상함')
        out[f] = res; print(f, f'반영 · 겹침 {n}곳' if n else '반영'); bad += n
        if n:   # 겹친 곳에서 5팀이 실제로 바꾼 줄만 보여 줌
            st, old, th = None, [], []
            for l in c.stdout.decode().split('\n'):
                if l.startswith('<<<<<<< '): st, old, th = 'o', [], []
                elif st and l.startswith('||||||| '): st = 'b'
                elif st and l == '=======': st = 't'
                elif st and l.startswith('>>>>>>> '):
                    st = None
                    for x in th:
                        if x not in old: print('   5팀에서 바뀐 줄:', x.strip()[:170])
                elif st == 'b': old.append(l)
                elif st == 't': th.append(l)
    base[f] = new
if not dry:
    for f, res in out.items(): open(f'{R}/sbw/{f}', 'wb').write(res)
    json.dump(base, open(B, 'w'), indent=1)
print(f'겹침 {bad}곳은 손병운 것을 그대로 둠' if bad else '겹침 없음')
