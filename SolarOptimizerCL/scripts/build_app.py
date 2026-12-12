# Arma index.html: un solo archivo que abre con doble clic. Solo el modo avanzado del paso 1 (mapa y búsqueda de direcciones) usa internet.
# Incrusta la hoja de estilos (con la fuente Lexend en base64, licencia SIL OFL 1.1), Chart.js 4.6.3 (licencia MIT),
# Leaflet 1.9.4 (licencia BSD-2-Clause; sus imágenes de controles van en base64), los límites comunales,
# los datos, el motor, los textos y la interfaz. Se conservan los avisos de licencia de cada biblioteca.
# Uso: python3 -I scripts/build_app.py <carpeta del proyecto> <chart.umd.min.js> <woff2 400> <woff2 700> <carpeta dist de Leaflet> [salida]
# La salida por omisión es index.html en la carpeta del proyecto. Lo normal es llamarlo desde scripts/construir.sh.
import base64, re, sys, os
W, CHART, F400, F700, LEAFLET = sys.argv[1:6]
SALIDA = sys.argv[6] if len(sys.argv) > 6 else os.path.join(W, 'index.html')

def leer(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def js_seguro(s, nombre):
    # dentro de <script> no puede aparecer "</script" ni "<!--" (cambian cómo el navegador lee el bloque);
    # se quita la referencia al mapa de fuentes (.map), que no viaja con la app
    s = re.sub(r'^//# sourceMappingURL=.*$', '', s, flags=re.M)
    s = re.sub(r'</(script)', r'<\\/\1', s, flags=re.I)
    if '<!--' in s:
        raise SystemExit(f'{nombre} contiene "<!--"; revisar antes de incrustar')
    return s

def b64(p, tipo='font/woff2'):
    with open(p, 'rb') as f:
        return f'data:{tipo};base64,' + base64.b64encode(f.read()).decode()

# hoja de Leaflet: sus tres imágenes (botón de capas y marcador por omisión) van incrustadas
css_leaflet = leer(f'{LEAFLET}/leaflet.css')
for img in ('layers.png', 'layers-2x.png', 'marker-icon.png'):
    assert css_leaflet.count(f'url(images/{img})') == 1, img
    css_leaflet = css_leaflet.replace(f'url(images/{img})', 'url(' + b64(f'{LEAFLET}/images/{img}', 'image/png') + ')')
assert 'url(images/' not in css_leaflet
css = css_leaflet + '\n' + leer(f'{W}/src/app.css').replace('__FUENTE400__', b64(F400)).replace('__FUENTE700__', b64(F700))
html = leer(f'{W}/src/index.template.html')
partes = {
    '/*__CSS__*/': css,
    '//__CHARTJS__': js_seguro(leer(CHART), 'chart.js'),
    '//__LEAFLET__': js_seguro(leer(f'{LEAFLET}/leaflet.js'), 'leaflet.js'),
    '//__LIMITES__': js_seguro(leer(f'{W}/build/limites.js'), 'limites.js'),
    '//__DATOS__': js_seguro(leer(f'{W}/build/datos.js'), 'datos.js'),
    '//__HORARIO__': js_seguro(leer(f'{W}/build/horario.js'), 'horario.js'),
    '//__MOTOR__': js_seguro(leer(f'{W}/src/motor.js'), 'motor.js'),
    '//__I18N__': js_seguro(leer(f'{W}/src/i18n.js'), 'i18n.js'),
    '//__APP__': js_seguro(leer(f'{W}/src/app.js'), 'app.js'),
}
for marca, contenido in partes.items():
    assert html.count(marca) == 1, marca
    html = html.replace(marca, contenido)  # reemplazo literal: no interpreta barras ni grupos
with open(SALIDA, 'w', encoding='utf-8') as f:
    f.write(html)
print(SALIDA, round(len(html.encode('utf-8')) / 1024), 'KB')
