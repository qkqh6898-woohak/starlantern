# 나노 바나나(Gemini 이미지 API)로 그림을 한 장씩 만들고 post.py 까지 돌린다.
# 키는 환경 변수 GEMINI_API_KEY에서 읽기만 하고 어디에도 찍지 않는다.
# 사용: python art/tools/nb.py 이름1 이름2 ...   (이름 = art/prompt/{이름}.txt)  -> art/raw/{이름}_{n}.png
#       이미 art/raw/{이름}_1.png 가 있으면 건너뜀. 다시 뽑으려면 이름 뒤에 ! (예: marin!)
import sys, os, json, base64, io, time, subprocess, urllib.request, urllib.error
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); KEY = os.environ.get('GEMINI_API_KEY') or ''
PRO, FLASH = 'gemini-3-pro-image', 'gemini-3.1-flash-image'
HERO = 'aria noct marin flare sylph brina luce ember mimi tori nemo pico kuro dona yoru'.split()
def call(model, body, t=400):
    rq = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(), headers={'x-goog-api-key': KEY, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(rq, timeout=t) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e:
        try: m = json.loads(e.read()).get('error', {}).get('message', '')
        except Exception: m = ''
        return {'_err': f'HTTP {e.code} {m[:240]}'}
    except Exception as e: return {'_err': type(e).__name__ + ' ' + str(e)[:160]}
def one(name):
    kind = 'bg' if name.startswith('bg_') else 'hero' if name in HERO else 'enemy'
    model = FLASH if kind == 'enemy' and not name.startswith('boss') else PRO
    ic = {'aspectRatio': {'hero': '2:3', 'enemy': '1:1', 'bg': '21:9'}[kind]}
    if model == PRO: ic['imageSize'] = '2K'
    body = {'contents': [{'parts': [{'text': open(f'{R}/prompt/{name}.txt', encoding='utf-8').read()}]}], 'generationConfig': {'responseModalities': ['TEXT', 'IMAGE'], 'imageConfig': ic}}
    msg = ''
    for t in range(6):
        d = call(model, body)
        if '_err' in d:
            msg = d['_err']
            if 'HTTP 429' in msg or 'HTTP 5' in msg or 'timed out' in msg or 'URLError' in msg: time.sleep(40 + 30 * t); continue
            return 'FAIL ' + msg
        img = None
        for c in d.get('candidates', []):
            for p in (c.get('content') or {}).get('parts', []):
                x = p.get('inlineData') or p.get('inline_data')
                if x: img = base64.b64decode(x['data'])
        if not img: msg = '그림이 안 옴 ' + str([c.get('finishReason') for c in d.get('candidates', [])]); time.sleep(5); continue
        n = 1
        while os.path.exists(f'{R}/raw/{name}_{n}.png'): n += 1
        m = Image.open(io.BytesIO(img)).convert('RGB'); m.save(f'{R}/raw/{name}_{n}.png')
        v = m.copy(); v.thumbnail((700, 700)); v.save(f'{R}/raw/_view_{name}_{n}.jpg', quality=85)
        a = [sys.executable, f'{R}/tools/post.py', kind, name[3:] if kind == 'bg' else name]
        r = subprocess.run(a, capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=os.path.dirname(R)); info = [l for l in (r.stdout or '').splitlines() if l.startswith('바탕')]
        return f'OK {model} {m.size} -> {name}_{n}.png' + (f' ({t + 1}번째)' if t else '') + (' / ' + info[0] if info else '') + ('' if r.returncode == 0 else ' / post 실패 ' + (r.stderr or '')[-200:])
    return 'FAIL ' + msg
if not KEY: print('FAIL 환경 변수 GEMINI_API_KEY가 없음'); sys.exit(1)
t0 = time.time(); log = open(f'{R}/raw/_nb_{time.strftime("%H%M")}.log', 'w', encoding='utf-8'); fails = 0
for a in sys.argv[1:]:
    name = a.rstrip('!')
    if not a.endswith('!') and os.path.exists(f'{R}/raw/{name}_1.png'): res = '있음'
    elif fails >= 3: res = '건너뜀(연속 실패 3번)'
    else:
        res = one(name); fails = fails + 1 if res.startswith('FAIL') else 0; time.sleep(2)
    line = f'{time.strftime("%H:%M:%S")} {name}: {res}'; print(line, flush=True); log.write(line + '\n'); log.flush()
print('걸린 시간(분)', round((time.time() - t0) / 60, 1))
