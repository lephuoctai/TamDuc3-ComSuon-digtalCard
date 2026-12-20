"""Rebuild the standalone index.html with Python and Pillow 13.0.0."""
from base64 import b64encode
from io import BytesIO
from pathlib import Path
from PIL import Image

src = Path(__file__).resolve().parents[1]
out = src / 'index.html'


def uri(mime, data):
    return f'data:{mime};base64,' + b64encode(data).decode('ascii')


def encode(path):
    with Image.open(path) as image:
        stream = BytesIO()
        image.save(stream, 'WEBP', quality=88, method=5)
        with Image.open(stream) as result:
            assert result.size == image.size
            assert result.convert('RGBA').getchannel('A').tobytes() == image.convert('RGBA').getchannel('A').tobytes()
        print(path.name, path.stat().st_size, stream.tell())
        return uri('image/webp', stream.getvalue())


def build():
    html = (src / 'tools' / 'index.template.html').read_text('utf8')
    for name in ('sound.js', 'bowl.js', 'menu.js'):
        script = (src / name).read_text('utf8')
        html = html.replace(f'<script src="{name}"></script>', f'<script>{script}</script>')
    css = (src / 'menu.css').read_text('utf8')
    html = html.replace('<link rel="stylesheet" href="menu.css">', f'<style>{css}</style>')
    for name in ('ban.png', 'mon.png', 'mi-cay.png', 'quan.png'):
        assert html.count(name) == 1, name
        html = html.replace(name, encode(src / name))
    html = html.replace('tay.ttf', uri('font/ttf', (src / 'tay.ttf').read_bytes()))
    # Reuse the intro logo for the dialog and favicon.
    assert html.count('logo.svg') == 3
    html = html.replace('rel="icon" href="logo.svg"', 'rel="icon"')
    html = html.replace('src="logo.svg"', 'src="' + uri('image/svg+xml', (src / 'logo.svg').read_bytes()) + '"', 1)
    html = html.replace('src="logo.svg"', 'data-dialog-logo')
    html = html.replace('</html>', """<script>
document.querySelector('link[rel=icon]').href =
  document.querySelector('[data-dialog-logo]').src = document.querySelector('#intro img').src
</script></html>""")
    assert 'logo.svg' not in html and 'script src=' not in html and 'href="menu.css"' not in html
    license_text = (src / 'OFL.txt').read_text('utf8')
    html = html.replace('</html>', '<!-- ' + license_text + ' --></html>')
    out.write_bytes(html.encode('utf8'))
    print(out.name, out.stat().st_size)


if __name__ == '__main__':
    build()
