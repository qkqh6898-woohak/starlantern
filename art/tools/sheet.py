# 확인용 모아보기 그림. 사용: python art/tools/sheet.py  -> art/raw/_sheet_heroes|enemies|bg.jpg
import os, glob
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.dirname(R) + '/site/assets'
def sheet(files, out, h, cols):
    if not files: print('없음', out); return
    ims = []
    for f in files:
        im = Image.open(f).convert('RGBA'); w = round(im.width * h / im.height)
        ims.append((os.path.basename(f).rsplit('.', 1)[0].replace('_full', ''), im.resize((w, h), Image.LANCZOS)))
    cw = max(i.width for _, i in ims) + 10; rows = (len(ims) + cols - 1) // cols
    cv = Image.new('RGBA', (cw * cols, (h + 24) * rows), (135, 206, 235, 255)); d = ImageDraw.Draw(cv)
    for n, (name, im) in enumerate(ims):
        x, y = n % cols * cw, n // cols * (h + 24)
        cv.alpha_composite(im, (x + (cw - im.width) // 2, y)); d.text((x + 8, y + h + 6), name, fill=(0, 0, 0, 255))
    cv.convert('RGB').save(out, quality=88); print('OK', out, len(ims))
sheet(sorted(glob.glob(A + '/char/*_full.webp')), R + '/raw/_sheet_heroes.jpg', 300, 5)
sheet(sorted(glob.glob(A + '/enemy/*.webp')), R + '/raw/_sheet_enemies.jpg', 300, 3)
sheet(sorted(glob.glob(A + '/bg/*.webp')), R + '/raw/_sheet_bg.jpg', 312, 2)
