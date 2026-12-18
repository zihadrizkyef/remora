#!/usr/bin/env python3
"""Putaran 5: 3 opsi ilustratif (maskot, glossy, abstrak)."""
import os, io
from resvg_py import svg_to_bytes
from PIL import Image, ImageDraw

BASE = r"D:\Dev\Claude\Projects\Remora\assets\icons"
OUT = os.path.join(BASE, "concepts-v5"); os.makedirs(OUT, exist_ok=True)

def svg(defs, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>{defs}<clipPath id="t"><rect width="1024" height="1024" rx="228"/></clipPath></defs><g clip-path="url(#t)">{body}</g></svg>'

# A — Maskot remora lucu
A = svg('''
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#1E3A8A"/></linearGradient>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0F2FE"/><stop offset=".55" stop-color="#7DD3FC"/><stop offset="1" stop-color="#38BDF8"/></linearGradient>
<linearGradient id="fin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#38BDF8"/><stop offset="1" stop-color="#0EA5E9"/></linearGradient>
<linearGradient id="disc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDBA74"/><stop offset="1" stop-color="#F97316"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>''',
'''<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#glow)"/>
<path d="M0 820 Q256 760 512 820 T1024 820 V1024 H0Z" fill="#0B1F5C" opacity=".35"/>
<path d="M0 880 Q256 830 512 880 T1024 880 V1024 H0Z" fill="#0B1F5C" opacity=".45"/>
<!-- ekor -->
<path d="M760 520 C830 470 880 400 930 360 C945 450 945 590 930 680 C880 640 830 580 760 540Z" fill="url(#fin)" stroke="#0E7490" stroke-width="0"/>
<!-- sirip bawah -->
<path d="M470 700 C500 790 580 820 640 790 C610 760 590 730 580 690Z" fill="url(#fin)"/>
<!-- badan -->
<path d="M190 560 C190 420 330 340 520 340 C680 340 780 430 820 530 C780 640 680 720 520 720 C330 720 190 680 190 560Z" fill="url(#body)"/>
<!-- perut -->
<path d="M230 600 C300 690 420 705 520 705 C640 705 740 670 800 580 C760 650 650 690 520 690 C400 690 290 670 230 600Z" fill="#fff" opacity=".55"/>
<!-- cakram penghisap di kepala -->
<g transform="rotate(-6 460 340)"><rect x="270" y="262" width="360" height="104" rx="52" fill="url(#disc)"/>
<g stroke="#9A3412" stroke-width="16" stroke-linecap="round" opacity=".55"><path d="M340 286 H560"/><path d="M322 314 H578"/><path d="M340 342 H560"/></g>
<path d="M300 280 Q450 262 600 280" stroke="#fff" stroke-opacity=".55" stroke-width="10" fill="none" stroke-linecap="round"/></g>
<!-- mata -->
<circle cx="335" cy="500" r="74" fill="#fff"/><circle cx="352" cy="505" r="44" fill="#0F172A"/><circle cx="368" cy="488" r="15" fill="#fff"/><circle cx="338" cy="522" r="7" fill="#fff"/>
<!-- senyum & pipi -->
<path d="M240 612 Q290 650 345 626" stroke="#0F172A" stroke-width="14" fill="none" stroke-linecap="round"/>
<circle cx="250" cy="575" r="22" fill="#FB7185" opacity=".6"/>
<!-- garis sisi -->
<path d="M520 430 C600 450 680 490 730 520" stroke="#0EA5E9" stroke-width="14" fill="none" stroke-linecap="round" opacity=".6"/>
''')

# B — Glossy 3D: bola besar (inang) + pil remora menempel
B = svg('''
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1E1B4B"/><stop offset="1" stop-color="#020617"/></linearGradient>
<radialGradient id="orb" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#A5F3FC"/><stop offset=".35" stop-color="#22D3EE"/><stop offset=".75" stop-color="#2563EB"/><stop offset="1" stop-color="#1E1B6B"/></radialGradient>
<radialGradient id="hl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="pill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDBA74"/><stop offset=".5" stop-color="#FB7185"/><stop offset="1" stop-color="#E11D48"/></linearGradient>
<radialGradient id="rim" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#22D3EE" stop-opacity="0"/><stop offset="1" stop-color="#22D3EE" stop-opacity=".45"/></radialGradient>''',
'''<rect width="1024" height="1024" fill="url(#bg)"/>
<circle cx="512" cy="540" r="470" fill="url(#rim)"/>
<circle cx="500" cy="560" r="320" fill="url(#orb)"/>
<ellipse cx="400" cy="420" rx="150" ry="85" transform="rotate(-35 400 420)" fill="url(#hl)"/>
<!-- cincin hisap -->
<g transform="rotate(-40 700 330)">
<ellipse cx="700" cy="330" rx="188" ry="96" fill="#0F172A" opacity=".55"/>
<rect x="520" y="246" width="360" height="168" rx="84" fill="url(#pill)"/>
<g stroke="#fff" stroke-opacity=".55" stroke-width="14" stroke-linecap="round"><path d="M600 292H800"/><path d="M586 330H814"/><path d="M600 368H800"/></g>
<rect x="540" y="256" width="320" height="52" rx="26" fill="#fff" opacity=".28"/></g>''')

# C — Abstrak artistik: tiga lensa tembus pandang membentuk remora/gelombang
def lens(rot, fill, op=1):
    return f'<g transform="rotate({rot} 512 512)" opacity="{op}"><path d="M512 140 C700 300 700 724 512 884 C324 724 324 300 512 140Z" fill="{fill}"/></g>'
C = svg('''
<radialGradient id="bg" cx=".5" cy=".4" r=".9"><stop offset="0" stop-color="#3B1D6E"/><stop offset="1" stop-color="#0B0720"/></radialGradient>
<linearGradient id="l1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#3B82F6"/></linearGradient>
<linearGradient id="l2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#A855F7"/><stop offset="1" stop-color="#EC4899"/></linearGradient>
<linearGradient id="l3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE68A"/><stop offset="1" stop-color="#FB923C"/></linearGradient>''',
f'''<rect width="1024" height="1024" fill="url(#bg)"/>
<g style="mix-blend-mode:screen">{lens(-60,"url(#l1)",.9)}{lens(0,"url(#l2)",.85)}{lens(60,"url(#l3)",.85)}</g>
<circle cx="512" cy="512" r="64" fill="#0B0720"/><circle cx="512" cy="512" r="30" fill="#FDE68A"/>''')

items = [("A-maskot", A), ("B-glossy", B), ("C-abstrak", C)]
imgs = []
for n, s in items:
    open(os.path.join(OUT, n + ".svg"), "w", encoding="utf-8").write(s)
    im = Image.open(io.BytesIO(svg_to_bytes(svg_string=s, background="#ffffff", width=420, height=420))).convert("RGB")
    imgs.append((n, s, im))
pad = 24; W = 3*(420+pad)+pad; H = 420+pad*2+70
sh = Image.new("RGB", (W, H), "#E9EDF2"); d = ImageDraw.Draw(sh)
for i, (n, s, im) in enumerate(imgs):
    x = pad+i*(420+pad); sh.paste(im, (x, pad)); d.text((x, pad+426), n, fill="#222")
    for j, z in enumerate((48, 32, 16)):
        p = Image.open(io.BytesIO(svg_to_bytes(svg_string=s, background="#ffffff", width=z, height=z))).convert("RGB")
        sh.paste(p, (x+j*70, pad+444))
sh.save(os.path.join(BASE, "contact-sheet-v5.png")); print("ok")
