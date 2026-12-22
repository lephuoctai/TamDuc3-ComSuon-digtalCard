"""Run python tools/check-integrity.py after build_lite.py. Does not write either page."""
import ast
import base64
import io
import json
import re
import sys
from collections import Counter
from unittest.mock import patch

sys.dont_write_bytecode = True
import build_lite as build
from PIL import Image

ROOT = build.src
FALLBACK = {
    'Bún đậu mắm tôm', 'Bì cuốn', 'Gỏi sen chay miền Tây',
    'Mì rau củ', 'Chanh dây', 'Khăn lạnh',
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_page(name, destination, expected_images):
    html = (ROOT / name).read_text('utf8')
    require(f"location.assign('{destination}')" in html, f'{name}: incorrect destination')
    refs = re.findall(r'''<(?!a\s)[^<>]*?\s(?:src|href|poster)=["']([^"']+)''', html)
    refs += re.findall(r'''url\(\s*["']?([^)"']+)''', html)
    for ref in refs:
        require(ref.startswith(('data:', '#')), f'{name}: dependency {ref[:80]}')
    require(not re.search(r'@import\s|\bfetch\s*\(', html), f'{name}: check network dependency')

    icons = re.findall(r'<link rel="icon" type="image/png" sizes="64x64" href="(data:image/png;base64,[^"]+)">', html)
    require(len(icons) == 1, f'{name}: favicon')
    with Image.open(io.BytesIO(base64.b64decode(icons[0].split(',')[1], validate=True))) as icon:
        require(icon.format == 'PNG' and icon.size == (64,64) and icon.mode == 'RGBA'
                and icon.getchannel('A').getextrema() == (0,255), f'{name}: invalid favicon')
    html = html.replace(icons[0], '#', 1)
    images = fonts = 0
    for mime, data in re.findall(r'data:([^;,\s]+);base64,([A-Za-z0-9+/=]+)', html):
        raw = base64.b64decode(data, validate=True)
        if mime == 'font/ttf':
            require(raw == (ROOT / 'tay.ttf').read_bytes(), f'{name}: invalid font')
            fonts += 1
        else:
            with Image.open(io.BytesIO(raw)) as image:
                require(mime == 'image/webp' and image.format == 'WEBP', f'{name}: image type')
                image.load()
            images += 1
    require(images == expected_images and fonts == 1, f'{name}: {images} images, {fonts} fonts')
    print(f'{name}: {images} decoded WebPs, {fonts} font, links to {destination}')
    return html


def check_catalog(menu):
    # These rows use literal arrays with JS null as the only non-Python value.
    rows = menu.split('const menuItems = ', 1)[1].split('].map(', 1)[0] + ']'
    items = ast.literal_eval(rows.replace(',null', ',None'))
    require(Counter(row[0] for row in items) == dict(every=8, daily=28, pot=13, extra=9, cold=7),
            'Unexpected category counts')
    require(len({row[1] for row in items}) == len(items), 'Duplicate item names')
    absent = {row[1] for row in items if row[3] is None}
    require(absent == FALLBACK, f'Check fallback changes: {absent ^ FALLBACK}')
    photos, _ = json.JSONDecoder().raw_decode(menu.split('const pictures=', 1)[1])
    wanted = {str(row[3]) for row in items if row[3] is not None} | {'missing'}
    require(set(photos) == wanted, f'Unmatched picture IDs: {wanted ^ set(photos)}')
    ids = wanted - {'missing'}
    require({p.stem for p in (ROOT/'detail').glob('*.webp')} == ids, 'Detail IDs differ')
    for key in ids:
        with Image.open(ROOT/'detail'/f'{key}.webp') as image:
            require(image.size == (352,352) and image.format == 'WEBP', f'Detail {key}')
            image.load()
        with Image.open(io.BytesIO(base64.b64decode(photos[key].split(',')[1]))) as thumb:
            require(thumb.size == (112,112), f'Thumbnail {key}')
    print(f'{len(items)} items, {len(items)-len(absent)} illustrated, {len(photos)-1} unique picture IDs')
    print('Shared fallback:', ', '.join(sorted(absent)))


def main():
    # Capture a fresh build in memory. Compare actual bytes, including line endings.
    pages = {}
    with patch.object(build, 'save', lambda name, html: pages.update({name: html.encode('utf8')})):
        build.build()
    require(set(pages) == {'index.html', 'menu.html'}, 'Unexpected build outputs')
    for name, data in pages.items():
        require((ROOT / name).read_bytes() == data, f'{name}: rebuild with tools/build_lite.py')
    check_page('index.html', 'menu.html', 3)
    menu = check_page('menu.html', 'index.html', 61)
    logo = build.uri('image/webp', (ROOT / 'tools/logo.webp').read_bytes())
    require(menu.count(logo) == 1, 'Expected one shared menu watermark')
    check_catalog(menu)
    print('OK: built files match fresh in-memory build')


if __name__ == '__main__':
    main()
