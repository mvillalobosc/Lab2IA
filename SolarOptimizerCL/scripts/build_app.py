"""Genera el HTML autónomo a partir de las fuentes incluidas, sin red ni npm."""
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parents[1]
def leer(path):
    return (ROOT / path).read_text(encoding='utf-8')

def bloque(js):
    return '<script>' + re.sub(r'</script',r'<\\/script',js, flags=re.I) + '</script>'

def main():
    css = '\n'.join(leer(f) for f in ['vendor/leaflet.css','src/app.css','src/interfaz.css','src/mapa.css','src/sistema.css','src/matriz.css'])
    for weight in [400,700]:
        css = css.replace(f'__FUENTE{weight}__',leer(f'vendor/lexend-{weight}.uri').strip())
    contenido = ['vendor/chart.js','vendor/leaflet.js','build/limites.js','build/datos.js','build/horario.js','src/motor.js','src/i18n.js',
                 'src/interfaz.i18n.js','src/mapa.i18n.js','src/sistema.i18n.js','src/matriz.i18n.js']
    scripts = [bloque(leer(p)) for p in contenido]
    app = leer('src/app.js')
    for nombre in ['mapa','sistema','matriz']:
        app = app.replace('/*__'+nombre.upper()+'__*/',leer(f'src/{nombre}.js'))
    scripts.append(bloque(app))
    html = leer('src/index.template.html').replace('/*__CSS__*/',css).replace('<!--BLOQUES-->','\n'.join(scripts))
    (ROOT/'index.html').write_text(html,encoding='utf-8')
    print('Solar USACH',len(html.encode('utf-8')),'bytes')
if __name__ == '__main__':
    main()
