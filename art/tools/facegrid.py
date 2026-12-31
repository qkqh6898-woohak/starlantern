# 얼굴 자리를 눈으로 읽기 위한 눈금 그림. 사용: python art/tools/facegrid.py id1 id2 ... -> art/raw/_facegrid_{첫 id}.jpg
# 각 대원의 잘라낸 전신 그림 위쪽 45 %를 크게 그리고, 가로(폭 비율)·세로(높이 비율) 눈금을 얹는다. art/face.json 에 적힌 값이 있으면 그 얼굴 칸도 그린다.
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.dirname(R) + '/site/assets/char'
ids = sys.argv[1:]; TH = 400; F = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 13)
fj = R + '/face.json'; O = json.load(open(fj, encoding='utf-8')) if os.path.exists(fj) else {}
tiles = []
for k in ids:
    m = Image.open(f'{A}/{k}_full.webp').convert('RGBA'); al = np.asarray(m)[..., 3] > 12; ys, xs = np.where(al); m = m.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    w, h = m.size; top = m.crop((0, 0, w, round(h * 0.45))); s = TH / top.height; top = top.resize((round(top.width * s), TH), Image.LANCZOS)
    t = Image.new('RGB', (top.width + 34, TH + 22), (235, 240, 248)); t.paste(top, (30, 18), top); d = ImageDraw.Draw(t)
    for i in range(0, 46, 5):
        y = 18 + i / 45 * TH; d.line([(26, y), (t.width, y)], fill=(255, 60, 60) if i % 10 == 0 else (255, 170, 170), width=1); d.text((1, y - 7), f'.{i:02d}', fill=(160, 0, 0), font=F)
    for i in range(0, 101, 10):
        x = 30 + i / 100 * top.width; d.line([(x, 14), (x, t.height)], fill=(60, 90, 255) if i % 50 == 0 else (170, 185, 255), width=1); d.text((x - 8, 0), f'{i / 100:.1f}', fill=(0, 0, 160), font=F)
    if k in O and 'cy' in O[k]:
        o = O[k]; fw = o.get('fw', 0.075) * h; fs = min(max(2.3 * fw, h * 0.12), h * 0.27); cx = o['cx'] * w; cy = o['cy'] * h
        d.rectangle([30 + (cx - fs / 2) * s, 18 + (cy - fs * 0.56) * s, 30 + (cx + fs / 2) * s, 18 + (cy + fs * 0.44) * s], outline=(0, 160, 0), width=2)
    d.text((34, TH + 4), k, fill=(0, 0, 0), font=F); tiles.append(t)
W = sum(t.width for t in tiles) + 6 * (len(tiles) + 1); B = Image.new('RGB', (W, TH + 34), (255, 255, 255)); x = 6
for t in tiles: B.paste(t, (x, 6)); x += t.width + 6
out = f'{R}/raw/_facegrid_{ids[0]}.jpg'; B.save(out, quality=88); print('저장', out, B.size)
