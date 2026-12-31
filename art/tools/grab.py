# Gemini 앱이 내려받기 폴더에 저장한 새 그림을 art/raw/{이름}_{n}.png 로 가져오고 미리보기를 만든다.
# 사용: python art/tools/grab.py 이름 [분=4]   (최근 N분 안에 생긴 가장 새 그림. 이미 가져간 파일은 건너뜀)
# 'Gemini_Generated_Image…' 로 저장된 파일은 옮기고(내려받기 폴더에 안 남김), 임시 파일(.tmp)은 복사만 한다.
import os, sys, time, json, shutil
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
name = sys.argv[1]; mins = float(sys.argv[2]) if len(sys.argv) > 2 else 4
D = os.path.join(os.environ['USERPROFILE'], 'Downloads'); LOG = R + '/raw/_grabbed.json'
seen = json.load(open(LOG, encoding='utf-8')) if os.path.exists(LOG) else {}
c = []
for f in os.listdir(D):
    p = os.path.join(D, f)
    if not os.path.isfile(p) or f in seen: continue
    if time.time() - os.path.getmtime(p) > mins * 60: continue
    try:
        with open(p, 'rb') as h: head = h.read(8)
    except OSError: continue
    if head[:4] == b'\x89PNG' or head[:2] == b'\xff\xd8' or head[:4] == b'RIFF': c.append((f.startswith('Gemini_Generated_Image'), os.path.getmtime(p), p, f))
if not c: print('FAIL 새 그림 없음'); sys.exit(1)
c.sort(); named, _, p, f = c[-1]
s0 = -1
for _ in range(20):                                   # 다 받아질 때까지(크기가 그대로일 때까지) 기다림
    s = os.path.getsize(p)
    if s == s0 and s > 0: break
    s0 = s; time.sleep(1.5)
try:
    with Image.open(p) as im: im.load(); size = im.size; v = im.convert('RGB')
except Exception as e: print('FAIL 그림이 덜 받아졌거나 깨짐:', type(e).__name__); sys.exit(2)
n = 1
while os.path.exists(f'{R}/raw/{name}_{n}.png'): n += 1
out = f'{R}/raw/{name}_{n}.png'
if named: shutil.move(p, out)
else: shutil.copyfile(p, out)
seen[f] = os.path.basename(out); json.dump(seen, open(LOG, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
k = 700 / max(v.size); v = v.resize((round(v.width * k), round(v.height * k)), Image.LANCZOS); v.save(f'{R}/raw/_view_{name}_{n}.jpg', quality=85)
print(f'OK {out} {size} <- {f} ({"옮김" if named else "복사"})  미리보기 raw/_view_{name}_{n}.jpg')
