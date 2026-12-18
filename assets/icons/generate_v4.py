#!/usr/bin/env python3
"""Putaran 4: konsep non-ikan. Navy ocean + cyan + coral. Tanpa teks."""
import os, io
from resvg_py import svg_to_bytes
from PIL import Image, ImageDraw

BASE = r"D:\Dev\Claude\Projects\Remora\assets\icons"
OUT = os.path.join(BASE, "concepts-v4")
os.makedirs(OUT, exist_ok=True)

NAVY1, NAVY2 = "#16336B", "#0A1330"
CYAN, CORAL, WHITE = "#5EEAD4", "#FF7A59", "#F4FBFF"

def tile(body, extra_defs=""):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{NAVY1}"/><stop offset="1" stop-color="{NAVY2}"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A7F3E8"/><stop offset="1" stop-color="{CYAN}"/></linearGradient>
<linearGradient id="dot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA07F"/><stop offset="1" stop-color="{CORAL}"/></linearGradient>
{extra_defs}</defs>
<rect width="1024" height="1024" rx="228" fill="url(#bg)"/>{body}</svg>'''

# 01 Dok: cincin besar (inang) + titik koral menempel di tepinya (remora)
import math
a = math.radians(-42); R = 270
cx, cy = 512 + R*math.cos(a), 512 + R*math.sin(a)
c01 = tile(f'''<circle cx="512" cy="512" r="{R}" fill="none" stroke="url(#ring)" stroke-width="84"/>
<circle cx="{cx:.1f}" cy="{cy:.1f}" r="118" fill="{NAVY2}"/>
<circle cx="{cx:.1f}" cy="{cy:.1f}" r="84" fill="url(#dot)"/>''')

# 02 Kait: cincin terbuka, titik koral mengisi celahnya (terhubung)
R2 = 270; gap = 38  # derajat setengah-celah, di sisi kanan
x1, y1 = 512 + R2*math.cos(math.radians(gap)), 512 + R2*math.sin(math.radians(gap))
x2, y2 = 512 + R2*math.cos(math.radians(-gap)), 512 + R2*math.sin(math.radians(-gap))
c02 = tile(f'''<path d="M{x2:.1f} {y2:.1f} A{R2} {R2} 0 1 0 {x1:.1f} {y1:.1f}" fill="none" stroke="url(#ring)" stroke-width="84" stroke-linecap="round"/>
<circle cx="{512+R2+10}" cy="512" r="78" fill="url(#dot)"/>''')

# 03 Ikan abstrak: lensa + ekor + mata, cakram koral di punggung
c03 = tile(f'''<g transform="rotate(-32 512 512)">
<path d="M170 512 A340 340 0 0 1 640 512 A340 340 0 0 1 170 512 Z" fill="url(#ring)"/>
<path d="M610 512 L820 392 Q790 512 820 632 Z" fill="url(#ring)" stroke="url(#ring)" stroke-width="30" stroke-linejoin="round"/>
<circle cx="296" cy="500" r="30" fill="{NAVY2}"/>
<ellipse cx="500" cy="372" rx="120" ry="42" fill="url(#dot)"/>
</g>''')

# 04 Orbit ganda: dua cincin saling mengunci + titik (agent + browser)
c04 = tile(f'''<circle cx="430" cy="512" r="210" fill="none" stroke="url(#ring)" stroke-width="76"/>
<circle cx="594" cy="512" r="210" fill="none" stroke="{WHITE}" stroke-opacity=".92" stroke-width="76"/>
<circle cx="512" cy="512" r="44" fill="url(#dot)"/>''')

items = [("01-dok", c01), ("02-kait", c02), ("03-ikan-lensa", c03), ("04-cincin-kunci", c04)]
imgs = []
for n, svg in items:
    open(os.path.join(OUT, n + ".svg"), "w", encoding="utf-8").write(svg)
    png = svg_to_bytes(svg_string=svg, background=NAVY2, width=256, height=256)
    imgs.append((n, svg, Image.open(io.BytesIO(png)).convert("RGB")))

cell = 256; pad = 24
W = len(imgs)*(cell+pad)+pad; H = cell+pad*2+90
sheet = Image.new("RGB", (W, H), "#E9EDF2"); d = ImageDraw.Draw(sheet)
for i, (n, svg, im) in enumerate(imgs):
    x = pad + i*(cell+pad)
    sheet.paste(im, (x, pad)); d.text((x, pad+cell+6), n, fill="#222")
    for j, s in enumerate((48, 32, 16)):
        p = Image.open(io.BytesIO(svg_to_bytes(svg_string=svg, background=NAVY2, width=s, height=s))).convert("RGB")
        sheet.paste(p, (x + j*70, pad+cell+28))
sheet.save(os.path.join(BASE, "contact-sheet-v4.png"))
print("ok")
