"""
Phase 44.6: draws the season pictures the apps use, from the shapes below.

Run from iTrikeMobile: python scripts/season-art.py
Needs Pillow, and Microsoft Edge or Google Chrome (it renders the SVG). Writes to packages/shared/assets/seasons:
  <look>-banner.png  the picture on the home banner (96x72, drawn at 3x)
  <look>-garland.png one tile of the strip under a header (120x26, at 3x); its ends meet
  <look>-marker.png  the driver on the map (44x44, with @2x and @3x)
Holy Week has no pictures on purpose. Copy new files to itrike-backend/public/seasons for the portal preview.
"""
import math, os, pathlib, subprocess, sys, tempfile
from PIL import Image

def star(cx, cy, r, inner=0.42, n=5, turn=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(turn + i * 180 / n)
        k = r if i % 2 == 0 else r * inner
        pts.append(f'{cx + k * math.cos(a):.2f},{cy + k * math.sin(a):.2f}')
    return ' '.join(pts)

def rays(cx, cy, r1, r2, n, color, w, turn=0):
    return ''.join(f'<line x1="{cx+r1*math.cos(a):.2f}" y1="{cy+r1*math.sin(a):.2f}" x2="{cx+r2*math.cos(a):.2f}" y2="{cy+r2*math.sin(a):.2f}" stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>'
                   for a in (math.radians(turn + i * 360 / n) for i in range(n)))

def burst(cx, cy, r, color, n=12):
    return rays(cx, cy, r*.3, r*.72, n, color, 1.8) + ''.join(
        f'<circle cx="{cx+r*math.cos(a):.2f}" cy="{cy+r*math.sin(a):.2f}" r="1.5" fill="{color}"/>' for a in (math.radians(i*360/n) for i in range(n)))

def heart(cx, cy, s, color):
    return f'<path transform="translate({cx},{cy}) scale({s})" fill="{color}" d="M0 9C-12 1-10-8-5-8-2-8 0-5 0-4 0-5 2-8 5-8 10-8 12 1 0 9Z"/>'

def candle(x, base, h, w=8):
    top = base - h
    return (f'<ellipse cx="{x}" cy="{top-7}" rx="8" ry="10" fill="#FDBA74" opacity=".28"/><rect x="{x-w/2}" y="{top}" width="{w}" height="{h}" rx="2" fill="#FFF7ED"/>'
            f'<rect x="{x+w/2-2.5}" y="{top}" width="2.5" height="{h}" rx="1.2" fill="#E7D8C5"/><line x1="{x}" y1="{top}" x2="{x}" y2="{top-3}" stroke="#78350F" stroke-width="1.2"/>'
            f'<path d="M{x} {top-13}C{x+5} {top-7} {x+3} {top-2} {x} {top-2} {x-3} {top-2} {x-5} {top-7} {x} {top-13}Z" fill="#F59E0B"/><path d="M{x} {top-8}C{x+2} {top-5} {x+1.5} {top-3} {x} {top-3} {x-1.5} {top-3} {x-2} {top-5} {x} {top-8}Z" fill="#FEF3C7"/>')

def parol(cx, cy, r):
    out = f'<circle cx="{cx}" cy="{cy}" r="{r*.98}" fill="none" stroke="#FCD34D" stroke-width="{r*.09}"/>'
    out += f'<polygon points="{star(cx, cy, r)}" fill="#DC2626" stroke="#FCD34D" stroke-width="{r*.07}" stroke-linejoin="round"/>'
    for i in range(5):
        a = math.radians(-90 + i*72)
        out += f'<line x1="{cx}" y1="{cy}" x2="{cx+r*.8*math.cos(a):.2f}" y2="{cy+r*.8*math.sin(a):.2f}" stroke="#FCA5A5" stroke-width="{r*.05}"/>'
    return out + f'<circle cx="{cx}" cy="{cy}" r="{r*.2}" fill="#22C55E" stroke="#FCD34D" stroke-width="{r*.06}"/>'

def tassel(x, y, h, color):
    return ''.join(f'<line x1="{x}" y1="{y}" x2="{x+dx}" y2="{y+h}" stroke="{c}" stroke-width="1.8" stroke-linecap="round"/>' for dx, c in ((-3.5, color), (0, '#FCD34D'), (3.5, color)))

def flags(y0, dip, colors, width, w=11, h=13, step=15):
    """Small paper flags on a sagging string, from edge to edge."""
    at = lambda x: y0 + dip * math.sin(math.pi * x / width)
    out = '<path fill="none" stroke="#94A3B8" stroke-width="1.2" d="M' + ' L'.join(f'{x} {at(x):.2f}' for x in range(0, width + 1, 4)) + '"/>'
    for i in range(width // step):
        x = i * step + step / 2
        out += f'<polygon points="{x-w/2},{at(x-w/2):.2f} {x+w/2},{at(x+w/2):.2f} {x},{at(x)+h:.2f}" fill="{colors[i % len(colors)]}"/>'
    return out

def umbrella(cx, cy, r, main, dark):
    return (f'<path d="M{cx} {cy}V{cy+r*.95}a{r*.17} {r*.17} 0 0 1 {-r*.34} 0" fill="none" stroke="#475569" stroke-width="{r*.09}" stroke-linecap="round"/>'
            f'<path d="M{cx-r} {cy}A{r} {r} 0 0 1 {cx+r} {cy}Q{cx+r*.67} {cy-r*.24} {cx+r*.34} {cy} Q{cx} {cy-r*.24} {cx-r*.34} {cy} Q{cx-r*.67} {cy-r*.24} {cx-r} {cy}Z" fill="{main}"/>'
            f'<path d="M{cx} {cy-r}Q{cx+r*.42} {cy-r*.6} {cx+r*.34} {cy} Q{cx} {cy-r*.24} {cx-r*.34} {cy} Q{cx-r*.42} {cy-r*.6} {cx} {cy-r}Z" fill="{dark}"/>')

def drop(x, y, s=1, color='#38BDF8'):
    return f'<path transform="translate({x},{y}) scale({s})" d="M0-5C3-1 3.5 1 3.5 2.5a3.5 3.5 0 0 1-7 0C-3.5 1-3-1 0-5Z" fill="{color}"/>'

def sun(cx, cy, r, color='#F59E0B', core='#FBBF24', n=8, w=None):
    return rays(cx, cy, r*1.3, r*1.75, n, color, w or r*.26) + f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{core}" stroke="{color}" stroke-width="{r*.12}"/>'

FIESTA = ['#EC4899', '#F59E0B', '#10B981', '#3B82F6']
PH = ['#2563EB', '#EF4444', '#FBBF24', '#EF4444']

BANNER = {
    'new_year': burst(30, 28, 22, '#FCD34D') + burst(70, 22, 16, '#F472B6', 10) + burst(66, 54, 13, '#67E8F9', 10),
    'valentines': heart(34, 38, 2.5, '#F43F5E') + heart(68, 24, 1.5, '#FB7185') + heart(74, 54, 1.0, '#FDA4AF'),
    'summer': sun(50, 32, 15) + '<path d="M0 62q12-7 24 0t24 0 24 0 24 0v10H0Z" fill="#38BDF8"/><path d="M0 67q12-5 24 0t24 0 24 0 24 0v5H0Z" fill="#0EA5E9"/>',
    'independence': f'<g>{flags(4, 9, ['#60A5FA'] + PH[1:], 96, 12, 15, 16)}</g>' + sun(48, 50, 9, '#FBBF24', '#FDE047'),
    'rainy': ''.join(drop(x, y, .9) for x, y in ((12, 14), (28, 6), (82, 12), (88, 34), (8, 38), (66, 5))) + umbrella(48, 38, 27, '#F59E0B', '#D97706'),
    'undas': candle(30, 66, 26, 10) + candle(50, 66, 38, 10) + candle(70, 66, 20, 10) + '<rect x="14" y="66" width="70" height="2.5" rx="1.2" fill="#78716C"/>',
    'christmas': tassel(48, 48, 18, '#4ADE80') + tassel(31, 46, 15, '#F87171') + tassel(65, 46, 15, '#F87171') + parol(48, 31, 25),
    'fiesta': flags(3, 8, FIESTA, 96, 12, 15, 16) + flags(30, 10, FIESTA[2:] + FIESTA[:2], 96, 12, 15, 16) + '<circle cx="20" cy="62" r="2" fill="#F59E0B"/><circle cx="48" cy="66" r="2" fill="#EC4899"/><circle cx="78" cy="61" r="2" fill="#10B981"/>',
}

def small_parol(x): return f'<line x1="{x}" y1="0" x2="{x}" y2="5" stroke="#94A3B8" stroke-width="1.2"/>' + parol(x, 13, 8)

GARLAND = {
    'new_year': ''.join(f'<polygon points="{star(x, y, r)}" fill="{c}"/>' for x, y, r, c in ((12, 9, 6, '#FCD34D'), (36, 15, 4, '#F472B6'), (60, 8, 5, '#67E8F9'), (84, 15, 6, '#FCD34D'), (107, 8, 4, '#F472B6'))),
    'valentines': ''.join(f'<line x1="{x}" y1="0" x2="{x}" y2="{y-4}" stroke="#FDA4AF" stroke-width="1"/>' + heart(x, y, s, c) for x, y, s, c in ((15, 10, .7, '#FB7185'), (45, 15, .8, '#F43F5E'), (75, 9, .7, '#FDA4AF'), (105, 14, .75, '#F43F5E'))),
    'summer': ''.join(f'<path d="M{x-11} 0a11 11 0 0 0 22 0Z" fill="#FBBF24"/>' + ''.join(f'<line x1="{x+14*math.cos(math.radians(a)):.1f}" y1="{14*math.sin(math.radians(a)):.1f}" x2="{x+19*math.cos(math.radians(a)):.1f}" y2="{19*math.sin(math.radians(a)):.1f}" stroke="#F59E0B" stroke-width="2.4" stroke-linecap="round"/>' for a in (25, 58, 90, 122, 155)) for x in (30, 90)),
    'independence': flags(2, 5, PH, 120),
    'rainy': ''.join(drop(x, y, s) for x, y, s in ((10, 9, 1), (30, 17, .8), (50, 8, .9), (70, 17, 1), (90, 9, .8), (110, 16, .9))),
    'undas': ''.join(candle(x, 26, h, 5) for x, h in ((20, 9), (60, 12), (100, 9))),
    'christmas': '<path d="M0 3Q30 9 60 3Q90 9 120 3" fill="none" stroke="#94A3B8" stroke-width="1.2"/>' + ''.join(
    f'<ellipse cx="{x}" cy="9.5" rx="3.4" ry="4.6" fill="{c}"/>' for x, c in ((8, '#4ADE80'), (52, '#FCD34D'), (68, '#EF4444'), (112, '#FCD34D'))) + small_parol(30) + small_parol(90),
    'fiesta': flags(2, 5, FIESTA, 120),
}

RING = {'new_year': '#4338CA', 'valentines': '#E11D48', 'summer': '#CA8A04', 'independence': '#1D4ED8', 'rainy': '#0369A1', 'undas': '#9A3412', 'christmas': '#15803D', 'fiesta': '#A21CAF'}
EMBLEM = {
    'new_year': f'<polygon points="{star(35, 9, 7)}" fill="#FCD34D" stroke="#4338CA" stroke-width="1"/>',
    'valentines': heart(35, 9, .75, '#F43F5E'),
    'summer': sun(35, 9, 4.4),
    'independence': sun(35, 9, 4.4, '#EF4444', '#FDE047'),
    'rainy': umbrella(35, 10, 7.5, '#F59E0B', '#D97706'),
    'undas': candle(36, 21, 7, 4),
    'christmas': parol(35, 9, 7),
    'fiesta': ''.join(f'<polygon points="{x},{4+i*1.6} {x+7},{5.6+i*1.6} {x+2.6},{13+i*1.6}" fill="{c}"/>' for i, (x, c) in enumerate(((24, '#EC4899'), (31, '#F59E0B'), (37, '#10B981')))),
}
def tricycle(c):
    """A motorcycle with its covered sidecar, seen from the side."""
    return (f'<path d="M9 17q0-3 3-3h13q2.500 0 3 2.500l1 4.500H9Z" fill="{c}"/><path d="M11.500 21v-3.500q0-1 1-1h5V21Zm7.500 0v-4.500h5.200q.9 0 1.100.9l.8 3.600Z" fill="#E0F2FE"/>'
            f'<path d="M8.500 21h20.500v7q0 1.500-1.500 1.500h-17.500q-1.500 0-1.500-1.500Z" fill="{c}"/><rect x="8.500" y="23.500" width="20.500" height="1.800" fill="#fff" opacity=".85"/>'
            '<path d="M29 27h4l2.500-7.500M32.500 19h4" fill="none" stroke="#1E293B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
            '<g fill="#1E293B"><circle cx="15" cy="30.500" r="3.800"/><circle cx="35.500" cy="30.500" r="3.800"/></g><g fill="#CBD5E1"><circle cx="15" cy="30.500" r="1.500"/><circle cx="35.500" cy="30.500" r="1.500"/></g>')
def marker(k):
    return f'<circle cx="22" cy="23" r="19" fill="#fff" stroke="{RING[k]}" stroke-width="2.600"/><g transform="translate(2.200,3.200) scale(.88)">{tricycle(RING[k])}</g>{EMBLEM[k]}'

out = pathlib.Path('packages/shared/assets/seasons'); out.mkdir(parents=True, exist_ok=True)
browser = next((p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome') if os.path.exists(p)), None)
if not browser: sys.exit('Edge or Chrome is needed to draw the pictures.')

SIZES = {'banner': (96, 72), 'garland': (120, 26), 'marker': (44, 44)}
cells, y = [], 0
for look in BANNER:
    x = 0
    for kind, (w, h) in SIZES.items():
        art = {'banner': BANNER, 'garland': GARLAND}[kind][look] if kind != 'marker' else marker(look)
        cells.append((look, kind, x, y, w, h, art)); x += w + 10
    y += 80
svg = ''.join(f'<svg style="position:absolute;left:{x}px;top:{y}px" width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">{a}</svg>' for _, _, x, y, w, h, a in cells)
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    page, shot = pathlib.Path(tmp, 'a.html'), pathlib.Path(tmp, 'a.png')
    page.write_text(f'<body style="margin:0;background:transparent">{svg}</body>', encoding='utf-8')
    subprocess.run([browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', '--force-device-scale-factor=3', '--window-size=300,700',
                    f'--user-data-dir={pathlib.Path(tmp, "p")}', f'--screenshot={shot}', page.as_uri()], check=True, capture_output=True, timeout=60)
    sheet = Image.open(shot).convert('RGBA')
for look, kind, x, y, w, h, _ in cells:
    art = sheet.crop((x*3, y*3, (x+w)*3, (y+h)*3))
    if kind == 'marker':
        for k, tag in ((1, ''), (2, '@2x'), (3, '@3x')):
            art.resize((w*k, h*k), Image.LANCZOS).save(out / f'{look}-marker{tag}.png', optimize=True)
    else:
        art.save(out / f'{look}-{kind}.png', optimize=True)
for look in BANNER:
    size = sum(f.stat().st_size for f in out.glob(f'{look}-*.png'))
    print(f'{look}: {size/1024:.0f} KB')
    if size > 200 * 1024: sys.exit(f'{look} is over 200 KB.')
