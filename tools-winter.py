# 겨울 버전 아이콘·썸네일: 원본(*.orig.png/jpg)에 눈 + 산타모자를 얹음
# 사용: python3 tools-winter.py  (루트, sbw, t3, t4 모두)
import math, os, random, shutil
from PIL import Image, ImageDraw, ImageFilter

import sys
DIRS = sys.argv[1:] or ['.', 'sbw', 't3', 't4', 't6']
FILES = ['icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png', 'og.jpg']


def bez(p0, p1, p2, n=40):
    return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]


def hat(w):
    """산타모자 (가로 w, 똑바로 선 상태). 반환: RGBA, 밴드 중심 좌표"""
    S = 4; W = w*S; H = int(w*1.0)*S
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    u = W/400
    P = lambda x, y: (x*u, y*u)
    left = bez(P(55, 300), P(110, 40), P(330, 120))
    right = bez(P(330, 120), P(300, 190), P(345, 300))
    d.polygon(left+right, fill=(214, 38, 48, 255))
    # 오른쪽 그늘
    sh = bez(P(330, 120), P(250, 170), P(250, 300)) + bez(P(345, 300), P(300, 190), P(330, 120))[::-1]
    d.polygon(sh, fill=(170, 22, 34, 255))
    # 하이라이트
    hl = bez(P(95, 290), P(125, 120), P(230, 95), 30) + bez(P(230, 95), P(150, 150), P(135, 290), 30)
    d.polygon(hl, fill=(236, 70, 76, 255))
    # 털 밴드
    d.rounded_rectangle([P(30, 275), P(370, 345)], radius=35*u, fill=(250, 250, 252, 255))
    for i in range(9):
        x = 55+i*37
        d.ellipse([P(x-20, 270), P(x+20, 300)], fill=(255, 255, 255, 255))
    d.rounded_rectangle([P(30, 322), P(370, 345)], radius=12*u, fill=(222, 228, 238, 255))
    # 방울
    d.ellipse([P(300, 85), P(372, 157)], fill=(250, 250, 252, 255))
    d.ellipse([P(312, 95), P(340, 120)], fill=(255, 255, 255, 255))
    im = im.resize((w, int(w*1.0)), Image.LANCZOS)
    return im


def yellow_box(im, ymin=0):
    px = im.convert('RGB').load(); Wd, Ht = im.size
    xs = []; ys = []
    step = max(1, Wd//300)
    for y in range(int(Ht*ymin), Ht, step):
        for x in range(0, Wd, step):
            r, g, b = px[x, y]
            if r > 200 and g > 160 and b < 110 and r-b > 120:
                xs.append(x); ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


def snow(im, seed, n_per, ground=True, bg_ok=None):
    Wd, Ht = im.size
    rgb = im.convert('RGB').load()
    def clear(x, y, r):
        m = r*2.2+Wd*0.01
        for dx in (-m, 0, m):
            for dy in (-m, 0, m):
                X = int(min(Wd-1, max(0, x+dx))); Y = int(min(Ht-1, max(0, y+dy)))
                R, G, B = rgb[X, Y]
                if 0.3*R+0.59*G+0.11*B > 105: return False
        return True
    S = 3
    lay = Image.new('RGBA', (Wd*S, Ht*S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    rnd = random.Random(seed)
    n = int(n_per*Wd*Ht/min(Wd, Ht)**2)
    base = min(Wd, Ht)
    for _ in range(n):
        x = rnd.uniform(0, Wd); y = rnd.uniform(0, Ht*0.92)
        r = rnd.uniform(0.006, 0.016)*base
        a = rnd.randint(110, 230)
        if not clear(x, y, r): continue
        d.ellipse([(x-r)*S, (y-r)*S, (x+r)*S, (y+r)*S], fill=(255, 255, 255, a))
    if ground:
        gy = Ht*0.935
        pts = [(0, Ht*S)]
        for i in range(0, 41):
            x = Wd*i/40
            y = gy - math.sin(i*0.9+seed)*Ht*0.012 - math.sin(i*0.37)*Ht*0.01
            pts.append((x*S, y*S))
        pts.append((Wd*S, Ht*S))
        d.polygon(pts, fill=(244, 248, 255, 255))
    lay = lay.resize((Wd, Ht), Image.LANCZOS)
    return lay


def winter(src, dst, kind):
    im = Image.open(src).convert('RGBA'); Wd, Ht = im.size
    alpha = im.split()[3]
    x0, y0, x1, y1 = yellow_box(im, 0.3 if kind == 'og' else 0)
    bw = x1-x0
    if kind == 'og':
        # 첫 글자 위에 얹기: 글자 높이 기준
        th = y1-y0
        hw = int(th*1.7)
        cx = x0+th*0.36
        sl = snow(im, 7, 75, ground=True)
    else:
        th = y1-y0
        hw = int(min(th*1.15, bw*0.62))
        cx = x0+min(th, bw*0.5)*0.45
        sl = snow(im, 3, 70, ground=True)
    out = Image.alpha_composite(im, sl)
    h = hat(hw).rotate(18, resample=Image.BICUBIC, expand=True)
    # 밴드(높이 ~0.78)가 글자 윗선에 걸리게
    hx = int(cx-h.size[0]*0.48); hy = int(y0-h.size[1]*0.70)
    shadow = Image.new('RGBA', out.size, (0, 0, 0, 0))
    sa = h.split()[3].point(lambda v: int(v*0.45))
    blk = Image.new('RGBA', h.size, (0, 0, 0, 255)); blk.putalpha(sa)
    shadow.paste(blk, (hx+int(hw*0.03), hy+int(hw*0.05)), blk)
    shadow = shadow.filter(ImageFilter.GaussianBlur(max(1, hw*0.03)))
    out = Image.alpha_composite(out, shadow)
    out.alpha_composite(h, (max(0, hx), max(0, hy))) if hx >= 0 and hy >= 0 else out.paste(h, (hx, hy), h)
    if kind != 'og':
        out.putalpha(Image.composite(alpha, alpha, alpha))  # 원본 모서리(둥근 투명) 유지
        out.save(dst)
    else:
        out.convert('RGB').save(dst, quality=90)


for D in DIRS:
    for f in FILES:
        p = os.path.join(D, f)
        b, e = os.path.splitext(p)
        orig = b+'.orig'+e
        if not os.path.exists(orig):
            shutil.copy(p, orig)
        winter(orig, p, 'og' if f == 'og.jpg' else 'icon')
    print('ok', D)
