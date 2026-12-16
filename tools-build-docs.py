#!/usr/bin/env python3
# 서류 발급 화면(docs.html) 만들기: tools-docs.src.html 에 견적서의 글꼴·로고, 한글 양식의 작은 로고를 넣어서 docs.html 로 저장
# 사용: python3 tools-build-docs.py   (만든 뒤 t3/t4/sbw 에도 같은 파일을 복사)
import re, base64, os, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
est = open('estimate.html', encoding='utf-8').read()
fonts = '\n'.join(l for l in est.split('\n') if l.startswith("@font-face{font-family:'P';font-weight:") and re.search(r"font-weight:(500|700|800);", l))
logo = re.search(r'class="lg" alt="SBS아카데미게임학원" src="(data:image/png;base64,[^"]+)"', est).group(1)
flogo = 'data:image/jpeg;base64,' + base64.b64encode(open('edufiles/doc-flogo.jpg', 'rb').read()).decode()
src = open('tools-docs.src.html', encoding='utf-8').read()
out = src.replace('%%FONTS%%', fonts).replace('%%LOGO%%', logo).replace('%%FLOGO%%', flogo)
assert '%%' not in out
open('docs.html', 'w', encoding='utf-8').write(out)
for d in ['t3', 't4', 'sbw']:
    if os.path.isdir(d):
        shutil.copy('docs.html', os.path.join(d, 'docs.html'))
print('ok docs.html', len(out))
