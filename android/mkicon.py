"""Makes the launcher icons from Aria's face: python android/mkicon.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / 'android' / 'res'
face = Image.open(ROOT / 'site/assets/char/aria_face.webp').convert('RGBA')


def sky(n):
    """Sky gradient with a soft glow behind the face."""
    im = Image.new('RGB', (n, n))
    px = im.load()
    top, bot = (64, 164, 255), (150, 214, 255)
    for y in range(n):
        t = y / (n - 1)
        c = tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3))
        for x in range(n):
            px[x, y] = c
    glow = Image.new('L', (n, n), 0)
    ImageDraw.Draw(glow).ellipse([n * .14, n * .14, n * .86, n * .86], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(n * .12))
    return Image.composite(Image.new('RGB', (n, n), (255, 250, 225)), im, glow).convert('RGBA')


def save(im, folder, name):
    d = RES / folder
    d.mkdir(parents=True, exist_ok=True)
    im.save(d / name, optimize=True)


# adaptive icon (Android 8+): 108dp layers, launchers show the middle 72dp
n = 432
save(sky(n), 'drawable-xxxhdpi', 'ic_bg.png')
fg = Image.new('RGBA', (n, n), (0, 0, 0, 0))
f = face.resize((308, 308), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))  # a little larger than the visible 288 so the crop edges stay hidden
fg.alpha_composite(f, ((n - 308) // 2 + 8, (n - 308) // 2 + 2))
save(fg, 'drawable-xxxhdpi', 'ic_fg.png')

# plain icon for Android 7: rounded square
m = 192
base = sky(m)
f = face.resize((236, 236), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))
base.alpha_composite(f.crop((22, 16, 22 + m, 16 + m)))
mask = Image.new('L', (m * 4, m * 4), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, m * 4 - 1, m * 4 - 1], radius=44 * 4, fill=255)
base.putalpha(mask.resize((m, m), Image.LANCZOS))
for folder, size in (('mipmap-xxxhdpi', 192), ('mipmap-xxhdpi', 144), ('mipmap-xhdpi', 96), ('mipmap-hdpi', 72), ('mipmap-mdpi', 48)):
    save(base.resize((size, size), Image.LANCZOS), folder, 'ic_launcher.png')
print('icons ok')
