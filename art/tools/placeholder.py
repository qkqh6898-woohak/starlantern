# 임시 그림을 최종 파일 이름으로 만든다(진짜 그림이 오면 덮어씀). 사용: python art/tools/placeholder.py
import os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
A = R + '/site/assets'
EL = {'fire': (255, 107, 74), 'water': (47, 155, 255), 'wind': (34, 192, 138), 'light': (255, 184, 31), 'dark': (139, 92, 246)}
HEROES = [('aria', '아리아', 'light'), ('noct', '녹티아', 'dark'), ('marin', '마린', 'water'), ('flare', '플레아', 'fire'), ('sylph', '실피', 'wind'),
          ('brina', '브리나', 'water'), ('luce', '루체', 'light'), ('ember', '엠버', 'fire'), ('mimi', '미미', 'fire'), ('tori', '토리', 'wind'),
          ('nemo', '네모', 'water'), ('pico', '피코', 'light'), ('kuro', '쿠로', 'dark'), ('dona', '도나', 'wind'), ('yoru', '요루', 'dark')]
ENEMIES = [('fogling', '안개 방울', 512), ('fogbat', '안개 박쥐', 512), ('foghound', '안개 늑대', 512), ('fogknight', '녹슨 갑옷', 512), ('fogmage', '등불 도둑', 512),
           ('fogcrab', '암초 게', 512), ('boss_kraken', '안개 크라켄', 768), ('boss_wraith', '밤안개 선장', 768), ('boss_dragon', '폭풍 비룡', 768)]
BGS = {'lobby': ((120, 190, 255), (235, 248, 255)), 'gacha': ((120, 120, 235), (250, 225, 255)), 'world': ((90, 180, 240), (220, 250, 240)),
       'battle1': ((130, 200, 255), (255, 240, 215)), 'battle2': ((90, 200, 215), (215, 250, 245)), 'battle3': ((120, 130, 190), (225, 225, 245))}
def font(s): return ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', s)
def mix(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def save(im, path): os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, 'WEBP', quality=88, method=4)
def hero(hid, name, el):
    c = EL[el]; lt = mix(c, (255, 255, 255), .55); dk = mix(c, (20, 40, 80), .45)
    im = Image.new('RGBA', (800, 1200), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(250, 560), (550, 560), (640, 1010), (160, 1010)], fill=c + (255,))            # 옷
    d.rounded_rectangle((330, 1000, 390, 1190), 26, fill=dk + (255,)); d.rounded_rectangle((410, 1000, 470, 1190), 26, fill=dk + (255,))  # 다리
    d.rounded_rectangle((180, 430, 620, 600), 80, fill=lt + (255,))                             # 어깨
    d.ellipse((230, 110, 570, 470), fill=dk + (255,))                                           # 머리카락
    d.rounded_rectangle((235, 300, 320, 760), 40, fill=dk + (255,)); d.rounded_rectangle((480, 300, 565, 760), 40, fill=dk + (255,))
    d.ellipse((275, 170, 525, 440), fill=(255, 232, 214, 255))                                  # 얼굴
    d.ellipse((330, 290, 365, 335), fill=dk + (255,)); d.ellipse((435, 290, 470, 335), fill=dk + (255,))
    d.arc((370, 350, 430, 390), 20, 160, fill=(200, 90, 90, 255), width=6)
    d.pieslice((250, 120, 550, 420), 180, 360, fill=dk + (255,))                                # 앞머리
    f = font(64); w = d.textlength(name, font=f); d.text((400 - w / 2, 740), name, font=f, fill=(255, 255, 255, 255))
    f2 = font(34); w = d.textlength('임시 그림', font=f2); d.text((400 - w / 2, 830), '임시 그림', font=f2, fill=(255, 255, 255, 220))
    save(im, f'{A}/char/{hid}_full.webp')
    save(im.crop((100, 60, 700, 860)).resize((480, 640), Image.LANCZOS), f'{A}/char/{hid}_card.webp')
    save(im.crop((240, 130, 560, 450)).resize((200, 200), Image.LANCZOS), f'{A}/char/{hid}_face.webp')
def enemy(eid, name, s):
    random.seed(eid); im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = (96, 84, 150) if s == 512 else (70, 56, 120)
    pts = [(s / 2 + math.cos(a / 18 * math.pi * 2) * s * (.34 + random.random() * .08), s * .54 + math.sin(a / 18 * math.pi * 2) * s * (.30 + random.random() * .08)) for a in range(18)]
    d.polygon(pts, fill=c + (255,)); d.ellipse((s * .30, s * .40, s * .42, s * .52), fill=(255, 240, 160, 255)); d.ellipse((s * .50, s * .40, s * .62, s * .52), fill=(255, 240, 160, 255))
    f = font(s // 12); w = d.textlength(name, font=f); d.text((s / 2 - w / 2, s * .62), name, font=f, fill=(255, 255, 255, 255))
    save(im, f'{A}/enemy/{eid}.webp')
def bg(name, cols):
    random.seed(name); W, H = 1900, 780; im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        c = mix(cols[0], cols[1], y / H)
        for x in range(W): px[x, y] = c
    d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(14):
        x, y, r = random.randint(0, W), random.randint(40, 520), random.randint(60, 170)
        d.ellipse((x - r * 1.8, y - r * .5, x + r * 1.8, y + r * .5), fill=(255, 255, 255, 150))
    for _ in range(4):
        x, y, r = random.randint(100, W - 100), random.randint(380, 640), random.randint(90, 200)
        d.polygon([(x - r, y), (x + r, y), (x + r * .3, y + r * .9), (x - r * .4, y + r * .8)], fill=(150, 130, 110, 255)); d.ellipse((x - r, y - r * .28, x + r, y + r * .28), fill=(120, 200, 130, 255))
    im = im.filter(ImageFilter.GaussianBlur(1.2)); d = ImageDraw.Draw(im); d.text((30, 20), f'임시 배경: {name}', font=font(30), fill=(255, 255, 255))
    save(im, f'{A}/bg/{name}.webp')
for h in HEROES: hero(*h)
for e in ENEMIES: enemy(*e)
for k, v in BGS.items(): bg(k, v)
print('임시 그림', len(HEROES) * 3 + len(ENEMIES) + len(BGS), '개 저장:', A)
