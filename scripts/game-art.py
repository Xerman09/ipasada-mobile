"""
Phase 47: draws the pictures of Pasada Dash (the passenger app's game), from the shapes below.

Run from iTrikeMobile: python scripts/game-art.py
Needs Pillow, and Microsoft Edge or Google Chrome (it renders the SVG). Writes to apps/customer/assets/game.
"""
import os, pathlib, subprocess, sys, tempfile
from PIL import Image

def person(shirt, skin='#C68642'):
    """Someone at the roadside with one arm up, calling the tricycle."""
    return (f'<ellipse cx="24" cy="57" rx="13" ry="3" fill="#000" opacity=".22"/>'
            f'<path d="M19 40v15M29 40v15" stroke="#1E3A5F" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="M15 25L9 37" stroke="{skin}" stroke-width="5" stroke-linecap="round"/><path d="M33 25L41 11" stroke="{skin}" stroke-width="5" stroke-linecap="round"/>'
            f'<rect x="14" y="21" width="20" height="22" rx="6" fill="{shirt}" stroke="#fff" stroke-width="1.5"/>'
            f'<circle cx="24" cy="12" r="8" fill="{skin}"/><path d="M15.500 12a8.500 8.500 0 0 1 17 0q-3-4-8.500-4t-8.500 4Z" fill="#1F2937"/>')

ART = {
    # Seen from above, driving up: the motorcycle on the left, its covered sidecar on the right.
    'tricycle': (64, 80,
        '<rect x="6" y="8" width="56" height="70" rx="12" fill="#000" opacity=".18"/>'
        '<rect x="13" y="4" width="8" height="18" rx="4" fill="#111827"/><rect x="13" y="58" width="8" height="18" rx="4" fill="#111827"/><rect x="56" y="46" width="6" height="16" rx="3" fill="#111827"/>'
        '<path d="M5 24q12-7 24 0" fill="none" stroke="#9CA3AF" stroke-width="3.500" stroke-linecap="round"/>'
        '<rect x="11" y="20" width="12" height="44" rx="6" fill="#DC2626"/><rect x="12" y="42" width="10" height="20" rx="5" fill="#1F2937"/>'
        '<path d="M9 44L7 27M25 44L27 27" stroke="#C68642" stroke-width="4" stroke-linecap="round"/><rect x="6" y="38" width="22" height="16" rx="8" fill="#2563EB"/>'
        '<circle cx="17" cy="42" r="8" fill="#F59E0B" stroke="#fff" stroke-width="1.500"/><path d="M11 38a8 8 0 0 1 12 0Z" fill="#1F2937"/>'
        '<path d="M31 24q0-10 9-10h10q9 0 9 10v40q0 6-6 6H37q-6 0-6-6Z" fill="#047857" stroke="#fff" stroke-width="2"/>'
        '<path d="M35 24q1-6 6-6h8q5 0 6 6Z" fill="#BAE6FD"/><rect x="35" y="30" width="20" height="34" rx="4" fill="#059669"/>'
        '<path d="M41 30v34M49 30v34" stroke="#FDE68A" stroke-width="3"/>'),
    'pothole': (64, 44,
        '<path d="M6 24Q4 10 20 9 30 2 42 8 58 8 59 22 62 36 44 37 32 43 20 37 7 37 6 24Z" fill="#9CA3AF"/>'
        '<path d="M10 24Q9 13 22 13 31 7 41 12 54 12 55 23 57 33 43 33 32 38 21 33 11 33 10 24Z" fill="#111827"/>'
        '<path d="M18 27Q22 20 32 20T47 26Q42 31 32 31T18 27Z" fill="#374151"/>'),
    'puddle': (64, 44,
        '<path d="M5 24Q4 11 20 11 30 4 42 9 60 9 60 23 61 36 45 36 32 42 19 36 6 36 5 24Z" fill="#0284C7"/>'
        '<path d="M11 24Q11 15 22 15 31 9 41 13 54 14 54 23 54 31 43 31 32 36 21 31 12 31 11 24Z" fill="#38BDF8"/>'
        '<path d="M19 21q5-4 11-3M36 27q6 1 10-2" fill="none" stroke="#E0F2FE" stroke-width="2.500" stroke-linecap="round"/>'),
    'cone': (44, 48,
        '<ellipse cx="22" cy="43" rx="19" ry="4" fill="#000" opacity=".22"/><rect x="4" y="37" width="36" height="7" rx="3" fill="#C2410C"/>'
        '<path d="M18 5q4-3 8 0l9 33H9Z" fill="#F97316"/><path d="M15.300 15h13.400l2.200 8H13.100Z" fill="#fff"/><path d="M11.500 29h21l1.400 5H10.100Z" fill="#fff"/>'),
    'person-a': (48, 60, person('#F59E0B')),
    'person-b': (48, 60, person('#DB2777', '#A56B46')),
    'tree': (48, 48,
        '<circle cx="25" cy="27" r="20" fill="#000" opacity=".18"/><circle cx="24" cy="23" r="20" fill="#15803D"/><circle cx="18" cy="17" r="10" fill="#22C55E"/><circle cx="31" cy="28" r="8" fill="#16A34A"/><circle cx="15" cy="30" r="5" fill="#16A34A"/>'),
}

out = pathlib.Path('apps/customer/assets/game'); out.mkdir(parents=True, exist_ok=True)
browser = next((p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome') if os.path.exists(p)), None)
if not browser: sys.exit('Edge or Chrome is needed to draw the pictures.')

svg = ''.join(f'<svg style="position:absolute;left:{i*80}px;top:0" width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">{a}</svg>' for i, (w, h, a) in enumerate(ART.values()))
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    page, shot = pathlib.Path(tmp, 'a.html'), pathlib.Path(tmp, 'a.png')
    page.write_text(f'<body style="margin:0;background:transparent">{svg}</body>', encoding='utf-8')
    subprocess.run([browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', '--force-device-scale-factor=3', '--window-size=640,200',
                    f'--user-data-dir={pathlib.Path(tmp, "p")}', f'--screenshot={shot}', page.as_uri()], check=True, capture_output=True, timeout=60)
    sheet = Image.open(shot).convert('RGBA')
for i, (name, (w, h, _)) in enumerate(ART.items()):
    art = sheet.crop((i*240, 0, i*240 + w*3, h*3))
    for k, tag in ((1, ''), (2, '@2x'), (3, '@3x')):
        art.resize((w*k, h*k), Image.LANCZOS).save(out / f'{name}{tag}.png', optimize=True)
print(f'{sum(f.stat().st_size for f in out.glob("*.png"))/1024:.0f} KB in all')
if len(sys.argv) > 1:  # python scripts/game-art.py sheet.png: also saves all of them side by side, to look at.
    bg = Image.new('RGBA', sheet.size, '#64748B'); bg.alpha_composite(sheet); bg.save(sys.argv[1])
