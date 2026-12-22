"""Build the lightweight landing page and the independent offline menu. Python + Pillow."""
from pathlib import Path
from base64 import b64encode
from io import BytesIO
import json
from PIL import Image

src = Path(__file__).resolve().parents[1]


def uri(mime, data):
    return f'data:{mime};base64,' + b64encode(data).decode('ascii')


def encode(name, quality):
    with Image.open(src / name) as image:
        stream = BytesIO()
        image.save(stream, 'WEBP', quality=quality, method=5)
        with Image.open(stream) as result:
            assert result.size == image.size
            assert result.convert('RGBA').getchannel('A').tobytes() == image.convert('RGBA').getchannel('A').tobytes()
        return uri('image/webp', stream.getvalue())


def thumbnail(path):
    if path.stem == 'missing':
        return uri('image/webp', path.read_bytes())
    with Image.open(path) as image:
        image.thumbnail((112, 112), Image.Resampling.LANCZOS)
        stream = BytesIO()
        image.save(stream, 'WEBP', quality=80, method=5)
        return uri('image/webp', stream.getvalue())


def branding(page):
    # Fit the original artwork inside a square without stretching the logo.
    with Image.open(src / 'tools/logo.webp') as original:
        mark = original.convert('RGBA')
    mark.thumbnail((64, 64), Image.Resampling.LANCZOS)
    icon = Image.new('RGBA', (64, 64))
    icon.paste(mark, ((64-mark.width)//2, (64-mark.height)//2))
    stream = BytesIO()
    icon.save(stream, 'PNG', optimize=True)
    href = uri('image/png', stream.getvalue())
    title = {'index': 'Nhà hàng chay: Tâm Đức 3', 'menu': 'Quán Chay Tâm Đức 3 · Thực đơn'}[page]
    return ('<meta name="theme-color" content="#143e30">'
            f'<title>{title}</title>'
            f'<link rel="icon" type="image/png" sizes="64x64" href="{href}">')


def bundle(name, scripts, css):
    html = (src / 'tools' / (name+'.template.html')).read_text('utf8')
    html = html.replace('<!-- BRAND -->', branding(name))
    for file in scripts:
        script = (src / file).read_text('utf8')
        tag = f'<script src="{file}"></script>'
        assert html.count(tag) == 1
        html = html.replace(tag, f'<script>{script}</script>')
    style = (src / css).read_text('utf8') + '\n' + (src / 'shared.css').read_text('utf8')
    html = html.replace(f'<link rel="stylesheet" href="{css}">', f'<style>{style}</style>')
    html = html.replace('tay.ttf', uri('font/ttf', (src / 'tay.ttf').read_bytes()))
    license_text = (src/'OFL.txt').read_text('utf8')
    notice = ''.join(line.rstrip(' \t') + '\n' for line in license_text.splitlines())
    return html.replace('</html>', '<!-- ' + notice + ' --></html>')


def save(name, html):
    path = src / name
    assert 'script src=' not in html and 'rel="stylesheet"' not in html
    path.write_bytes(html.encode('utf8'))
    print(name, path.stat().st_size)


def build():
    home = bundle('index', ['sound.js','menu.js'], 'menu.css')
    home = home.replace('quan.png',encode('quan.png',78)).replace('mon.png',encode('mon.png',88))
    assert home.count('logo.svg') == 2
    logo = uri('image/webp', (src / 'tools/logo.webp').read_bytes())
    home = home.replace('src="logo.svg"', 'src="' + logo + '"', 1)
    home = home.replace('src="logo.svg"', 'data-dialog-logo')
    home = home.replace('</html>', """<script>
document.querySelector('[data-dialog-logo]').src = document.querySelector('#intro img').src
</script></html>""")
    assert 'menuItems' not in home and 'ban.png' not in home
    menu = bundle('menu', ['catalog-data.js','catalog.js'], 'catalog.css')
    photos = {p.stem:thumbnail(p) for p in sorted((src/'pictures').glob('*.webp'))}
    assert 'missing' in photos and '/* PICTURES */' in menu
    menu = menu.replace('/* PICTURES */','const pictures='+json.dumps(photos)+';')
    menu = menu.replace('ban.png',encode('ban.png',74))
    assert menu.count('tools/logo.webp') == 1
    menu = menu.replace('tools/logo.webp', logo)
    save('menu.html',menu)
    save('index.html',home)


if __name__=='__main__':
    build()
