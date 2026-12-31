# raw 그림을 게임 파일로 다듬는다.
# 사용: python art/tools/post.py hero aria [raw/aria_1.png]     -> site/assets/char/aria_full|card|face.webp
#       python art/tools/post.py enemy fogling [raw/..]         -> site/assets/enemy/fogling.webp
#       python art/tools/post.py bg lobby [raw/bg_lobby_1.png] [세로 위치 0~1=0.5]  -> site/assets/bg/lobby.webp
# 바탕색(초록/자홍)은 그림 네 귀퉁이에서 스스로 알아낸다. 얼굴 자리가 어긋나면 art/face.json 에 {"aria": {"cx":0.5,"top":0.03,"size":0.2}} 처럼 적는다(그림 높이에 대한 비율).
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.dirname(R) + '/site/assets'
kind, key = sys.argv[1], sys.argv[2]
def latest(prefix):
    n = 1
    while os.path.exists(f'{R}/raw/{prefix}_{n + 1}.png'): n += 1
    return f'{R}/raw/{prefix}_{n}.png'
src = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].replace('.', '').isdigit() else latest(key if kind != 'bg' else 'bg_' + key)
src = src if os.path.isabs(src) else R + '/' + src
im = Image.open(src).convert('RGB')
def save(m, path, q=90): os.makedirs(os.path.dirname(path), exist_ok=True); m.save(path, 'WEBP', quality=q, method=5); print('저장', path, m.size)
def cutout(im):
    a = np.asarray(im).astype(np.float32); H, W, _ = a.shape; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    corner = np.concatenate([a[:20, :20].reshape(-1, 3), a[:20, -20:].reshape(-1, 3), a[-20:, :20].reshape(-1, 3)]).mean(0)
    green = corner[1] > corner[0] and corner[1] > corner[2]
    d = g - np.maximum(r, b) if green else np.minimum(r, b) - g
    # Gemini 표시(오른쪽 아래 반짝이)는 바탕으로 친다
    wm = np.zeros((H, W), bool); wm[int(H * .90):, int(W * .86):] = True
    lab, n = ndi.label((d > 38) | wm)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); edge = edge[edge > 0]; bgm = np.isin(lab, edge)
    if n:
        idx = np.arange(1, n + 1); area = ndi.sum(np.ones_like(d), lab, idx); mean = ndi.mean(d, lab, idx)
        bgm |= np.isin(lab, idx[(area > d.size * 0.0002) & (mean > 100)])       # 팔과 몸 사이의 바탕
    bgm |= d > 95; bgm |= wm
    fg = ~bgm; lab2, n2 = ndi.label(fg)
    if n2 > 1:                                                                   # 떨어진 작은 부스러기 지움
        ar = ndi.sum(fg, lab2, np.arange(1, n2 + 1)); keep = np.arange(1, n2 + 1)[ar > max(ar.max() * 0.004, 60)]; fg = np.isin(lab2, keep)
    alpha = ndi.binary_erosion(fg, iterations=1).astype(np.float32); alpha = ndi.gaussian_filter(alpha, 0.9)
    ex = np.clip(d, 0, None)                                                     # 바탕색 번짐 빼기: 가장자리뿐 아니라 비치는 천·물·유리까지 그림 전체
    if green: a[..., 1] -= ex
    else: a[..., 0] -= ex; a[..., 2] -= ex
    m = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')
    ys, xs = np.where(alpha > 0.04); m = m.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    print('바탕', '초록' if green else '자홍', '/ 남은 바탕색 비율', round(float(((d > 60) & fg).mean()) * 100, 3), '% / 잘라낸 크기', m.size); return m
def fit(m, W, H, pad=0.03, bottom=True):
    k = min(W * (1 - 2 * pad) / m.width, H * (1 - 2 * pad) / m.height); m2 = m.resize((max(1, round(m.width * k)), max(1, round(m.height * k))), Image.LANCZOS)
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0)); cv.paste(m2, ((W - m2.width) // 2, H - m2.height - round(H * pad) if bottom else (H - m2.height) // 2), m2); return cv
def window(m, cx, top, w, h, W, H):
    cv = Image.new('RGBA', (round(w), round(h)), (0, 0, 0, 0)); cv.paste(m, (round(w / 2 - cx), round(-top)), m); return cv.resize((W, H), Image.LANCZOS)
if kind == 'hero':
    m = cutout(im); save(fit(m, 800, 1200), f'{A}/char/{key}_full.webp')
    # 얼굴 찾기: 위쪽 45 % 안에서 살색이 가장 크게 뭉친 곳의 윗부분. 틀리면 art/face.json 에 {"id": {"cx": 가로 비율, "cy": 얼굴 가운데 세로 비율, "fw": 얼굴 살색 폭 / 높이}} 로 적는다.
    a = np.asarray(m).astype(np.int32); h, w = a.shape[:2]; r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    skin = (al > 200) & (r > 200) & (r - g > 8) & (r - g < 50) & (r - b > 18) & (r - b < 68) & (g >= b - 4); skin[int(h * .45):] = False
    skin = ndi.binary_closing(ndi.binary_opening(skin, iterations=2), iterations=max(3, w // 200)); lab, n = ndi.label(skin)
    cx, cy, bw = w / 2, h * 0.09, h * 0.075
    if n:
        idx = np.arange(1, n + 1); k = int(idx[ndi.sum(skin, lab, idx).argmax()]); ys, xs = np.where(lab == k); y0 = ys.min(); lobe = ys < y0 + h * 0.07
        x5, x95 = np.percentile(xs[lobe], [4, 96]); bw = float(max(x95 - x5, h * 0.04)); cx = float((x5 + x95) / 2); cy = float(y0 + bw * 0.45)
    o = {}; fj = R + '/face.json'
    if os.path.exists(fj): o = json.load(open(fj, encoding='utf-8')).get(key, {})
    cx = o['cx'] * w if 'cx' in o else cx; cy = o['cy'] * h if 'cy' in o else cy; bw = o['fw'] * h if 'fw' in o else bw
    if 'top' in o or 'size' in o: fs = o.get('size', 0.21) * h; cy = o.get('top', 0.0) * h + fs * 0.46; bw = fs / 2.3      # 예전 적는 법도 받음
    fs = min(max(2.3 * bw, h * 0.12), h * 0.27); print('얼굴 가운데', round(cx / w, 3), round(cy / h, 3), '얼굴 폭', round(bw / h, 3))
    save(window(m, cx, cy - fs * 0.56, fs, fs, 200, 200), f'{A}/char/{key}_face.webp')
    cw = o.get('card', 0.46) * h; ch = cw * 4 / 3; ct = max(cy - 0.30 * ch, min(cy - 0.24 * ch, 0))
    rows = al[max(0, int(ct)):int(ct + ch)] > 40; bx = float(np.where(rows.any(0))[0].mean()) if rows.any() else cx   # 카드에 들어갈 몸통의 가로 가운데
    ccx = 0.5 * cx + 0.5 * bx; lim = cw / 2 - fs / 2 - cw * 0.04; ccx = min(max(ccx, cx - lim), cx + lim)                  # 얼굴과 몸통 사이를 가운데로, 얼굴은 잘리지 않게
    save(window(m, ccx, ct, cw, ch, 480, 640), f'{A}/char/{key}_card.webp')
elif kind == 'enemy':
    s = 768 if key.startswith('boss') else 512; save(fit(cutout(im), s, s, 0.02), f'{A}/enemy/{key}.webp')
elif kind == 'bg':
    cy = float(sys.argv[-1]) if sys.argv[-1].replace('.', '').isdigit() else 0.5; W, H = 1900, 780
    k = max(W / (im.width * 0.93), H / (im.height * 0.93)); m = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)   # 오른쪽 아래 표시가 잘려 나가게 조금 크게
    x = round((m.width * 0.93 - W) / 2); y = round((m.height * 0.93 - H) * cy); save(m.crop((x, y, x + W, y + H)), f'{A}/bg/{key}.webp', 86)
else: print('모르는 종류', kind)
