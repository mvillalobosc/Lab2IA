"""Prueba opcional del selector del reporte sobre el HTML generado, sin red."""
from datetime import date, timedelta
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright


def verificar(pagina, ancho, idioma):
    pagina.set_viewport_size({"width": ancho, "height": 844})
    pagina.select_option("#idioma", idioma)
    abrir = pagina.locator(".at-parte")
    reporte = pagina.locator("dialog.at-boletin")
    fecha = reporte.locator("#reporte-fecha")
    contenido = reporte.locator("#reporte-contenido")
    atras = reporte.locator("#reporte-prev")
    adelante = reporte.locator("#reporte-next")
    ultimo = reporte.locator("#reporte-ultimo")

    datos = pagina.evaluate("""() => {
        const {pluma, estado_oficial: {reporte: hoy, reporte_anterior: ayer}} = window.__DATOS;
        return {inicio: pluma[0].t.slice(0, 10), fin: hoy.fecha, anterior: ayer.fecha,
                finModelo: pluma.at(-1).t.slice(0, 10)};
    }""")
    inicio, fin = datos["inicio"], datos["fin"]
    anterior = datos["anterior"]
    perfiles = pagina.evaluate("""() => Object.fromEntries(window.perfilMnCuenca.todo.map(
        x => [x.fecha_hora.slice(0,10), [x.fecha_hora, x.promedio_espacial_mg_L]]))""")

    def leer(dia):
        expect(fecha).to_have_value(dia)
        expect(contenido.locator("time")).to_have_attribute("datetime", dia)
        texto = contenido.inner_text()
        assert texto.strip() and not re.search(r"NaN|undefined|Invalid Date|\{\{", texto), (dia, texto)
        hora, media = perfiles[min(dia, datos["finModelo"])]
        estado = contenido.locator(".at-medida")
        assert estado.get_attribute("data-corte") == hora
        assert float(estado.get_attribute("data-promedio")) == media
        assert "P05" not in texto and "San Enrique" not in texto
        assert contenido.locator(".rg-tramo").count() == 3
        assert reporte.evaluate("""d => {
            const r = d.getBoundingClientRect();
            const cont = d.querySelector('#reporte-contenido');
            return r.left >= -1 && r.right <= innerWidth + 1 &&
                   [d, cont, document.documentElement].every(x => x.scrollWidth <= x.clientWidth + 2);
        }"""), (ancho, idioma, dia)
        return texto.replace(",", ".")

    def elegir(dia):
        fecha.fill(dia)
        fecha.press("Tab")
        return leer(dia)

    estado = pagina.evaluate("window.mapaRio.estado()")
    abrir.focus()
    pagina.keyboard.press("Enter")
    expect(reporte).to_be_visible()
    expect(reporte).to_have_attribute("lang", idioma)
    expect(fecha).to_have_attribute("type", "date")
    expect(fecha).to_have_attribute("min", inicio)
    expect(fecha).to_have_attribute("max", fin)
    expect(reporte.locator("#reporte-imprimir")).to_be_enabled()
    expect(adelante).to_be_disabled()
    actual = leer(fin)
    assert "mg/L" in actual and "Llolleo" in actual

    expect(reporte.locator("#reporte-completo")).to_be_enabled()
    expect(contenido.locator(".rg")).to_have_count(9)
    menu = reporte.locator("#reporte-menu")
    for numero in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0]:
        if menu.is_visible():
            menu.select_option(str(numero))
        else:
            reporte.locator(f'[data-hoja="{numero}"]').click()
        vista = contenido.locator(f'[data-pagina="{numero}"]')
        expect(vista).to_be_visible()
        assert not re.search(r"NaN|undefined|Invalid Date", vista.inner_text())
        assert vista.evaluate("e => e.scrollWidth <= e.clientWidth + 2")
        if numero in (1, 5):
            assert vista.locator("svg").count() >= 1
        if numero == 7:
            expect(vista.locator("tbody tr")).to_have_count(10)
            assert 'R-XK269' in vista.inner_text()
        if numero == 6:
            n = pagina.evaluate("window.__DATOS.muestras_dga.filter(r=>r.ambito==='canal').length")
            expect(vista.locator("tbody tr")).to_have_count(n)

    # Si el día está vacío o fuera de los límites, ocultar los datos obsoletos.
    for invalida in ("", (date.fromisoformat(fin) + timedelta(days=1)).isoformat()):
        fecha.fill(invalida)
        expect(reporte.locator("#reporte-error")).to_be_visible()
        expect(contenido).to_be_hidden()
        expect(reporte.locator("#reporte-imprimir")).to_be_hidden()
        ultimo.click()
        assert leer(fin) == actual

    previo = elegir(anterior)
    assert previo != actual
    primero = elegir(inicio)
    assert primero != previo
    expect(atras).to_be_disabled()
    adelante.focus()
    pagina.keyboard.press("Enter")
    segundo = (date.fromisoformat(inicio) + timedelta(days=1)).isoformat()
    assert leer(segundo) != primero
    atras.click()
    leer(inicio)
    pagina.keyboard.press("Escape")
    expect(abrir).to_be_focused()
    abrir.click()
    assert leer(inicio) == primero
    ultimo.click()
    assert leer(fin) == actual
    expect(adelante).to_be_disabled()
    pagina.keyboard.press("Escape")
    expect(reporte).to_be_hidden()
    expect(abrir).to_be_focused()
    assert pagina.evaluate("window.mapaRio.estado()") == estado
    print(f"Reporte {idioma} · {ancho} px · {inicio} a {fin} OK", flush=True)


if __name__ == "__main__":
    archivo = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("index.html")
    errores = []
    with sync_playwright() as pw:
        navegador = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
        pagina = navegador.new_page(timezone_id="America/Santiago")
        pagina.on("pageerror", lambda error: errores.append(str(error)))
        pagina.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
        pagina.set_default_timeout(8000)
        pagina.goto(archivo.resolve().as_uri(), timeout=90000)
        pagina.context.set_offline(True)
        pagina.evaluate("document.fonts.ready")
        for ancho in (1400, 390):
            for idioma in ("es", "en", "pt"):
                verificar(pagina, ancho, idioma)
        navegador.close()
    assert not errores, errores
