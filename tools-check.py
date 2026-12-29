#!/usr/bin/env python3
"""배포 전 검사: 모든 화면 파일을 진짜 크롬으로 열어 문법 오류가 없는지, DB 화면(work.html)은 탭이 실제로 바뀌는지 확인. 하나라도 실패하면 종료코드 1."""
import http.server, threading, functools, os, sys
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start();P=srv.server_port
bad=0
SYN=('Unexpected','Invalid or unexpected','has already been declared','missing )','is not a valid')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for d in ['','t3/','t4/','t6/','sbw/']:
        for f in ['index.html','work.html','estimate.html','docs.html']:
            if not os.path.exists(f'{R}/{d}{f}'): continue
            g=b.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.goto(f'http://127.0.0.1:{P}/{d}{f}',wait_until='domcontentloaded');g.wait_for_timeout(500)
            er=[e for e in E if any(k in e for k in SYN)];msg=''
            if f=='work.html':
                r=g.evaluate("""()=>['pgCt','pgPdb','pgGen','pgMv','pgCall','pgTt','pgAs','pgOpen','pgPay','pgSl'].filter(k=>{const t=document.querySelector('.tb[data-tab='+k+']');if(!t)return false;try{t.click()}catch(e){}const o=[...document.querySelectorAll('.page')].filter(x=>!x.hidden).map(x=>x.id);return !(o.length===1&&o[0]===k)})""")
                if r: er.append('탭이 안 바뀜: '+','.join(r))
            # 같은 이름의 함수가 두 번 있으면 뒤엣것이 앞엣것을 조용히 덮어씀 (2026-12-29 asgLoad 사고)
            import re,collections
            du=[k for k,v in collections.Counter(re.findall(r'^(?:async )?function\s+([\w$]+)\s*\(',open(f'{R}/{d}{f}',encoding='utf-8').read(),re.M)).items() if v>1 and k!='makeBlob']
            if du: er.append('함수 이름 겹침: '+','.join(du))
            if er: bad=1;print('실패',d+f,er[:3])
            else: print('ok',d+f)
            g.close()
sys.exit(bad)
