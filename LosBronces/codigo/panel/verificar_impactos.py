"""Prueba sin red de las tarjetas de impacto y de las fuentes al 31/12/2026."""
import csv
import io
import os
import sys
from collections import Counter
from pathlib import Path

from playwright.sync_api import sync_playwright

archivo = (Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("index.html")).resolve()
errores = []
rotulo = {"es": "Nuestro análisis", "en": "Our analysis", "pt": "Nossa análise"}
# Resultados fuera de referencia por institución, manteniendo separados los metales totales.
riego = {
    "mn": ("Manganeso", "42 / 46", "19 / 21"),
    "cu": ("Cobre", "37 / 46", "14 / 18"),
    "ph": ("pH", "6 / 46", "4 / 57"),
    "so4": ("Sulfato", "14 / 35", "18 / 42"),
}


def comprobar_csv(descarga):
    assert descarga.suggested_filename.endswith("vigilancia_2026-12-30.csv")
    texto = descarga.path().read_text(encoding="utf-8-sig")
    filas = list(csv.DictReader(io.StringIO(texto), delimiter=";"))
    assert len(filas) == 6089 and len({f["muestra_id"] for f in filas}) == 1297
    assert Counter(f["institucion"] for f in filas) == {"SEREMI": 1268, "DGA": 1614, "SISS": 3207}
    assert Counter(f["estado"] for f in filas) == {"cuantificado": 4522, "bajo el límite": 1567}
    for f in filas:
        assert f["fuente"].startswith("https://repositoriodeis.minsal.cl/")
        assert bool(f["valor"]) == (f["estado"] == "cuantificado")
        assert bool(f["limite_cuantificacion"]) == (f["estado"] != "cuantificado")
    potable = [f for f in filas if f["tipo_agua"] == "Agua potable" and f["parametro"] == "Manganeso"]
    # Las seis mediciones de Mn disuelto de la SISS carecen de referencia en DEIS.
    # No se suman a las de Mn total ni se comparan con los límites de la SEREMI.
    for origen, norma, fraccion, cantidad, bajo in (
        ("SEREMI", "DS 735", "disuelta", 11, 10),
        ("SEREMI", "DS 735", "no especificada", 28, 20),
        ("SISS", "NCh 409", "total", 401, 399),
        ("SISS", "", "disuelta", 6, 6),
    ):
        grupo = [f for f in potable if f["institucion"] == origen and f["referencia"] == norma
                 and f["fraccion"] == fraccion]
        assert len(grupo) == cantidad and sum(f["estado"] == "bajo el límite" for f in grupo) == bajo
        if norma:
            for f in grupo:
                valor = float((f["valor"] or f["limite_cuantificacion"]).replace(",", "."))
                assert valor <= float(f["maximo"].replace(",", ".")) == 0.1
    assert len(potable) == 446
    for nombre, dga, seremi in riego.values():
        for origen, esperado in (("SEREMI", seremi), ("DGA", dga)):
            grupo = [f for f in filas if f["institucion"] == origen and f["parametro"] == nombre
                     and f["referencia"] == "NCh 1333" and f["tipo_agua"] == "Superficial / riego"
                     and f["fraccion"] in ("total", "no aplica")]
            fuera = 0
            for f in grupo:
                valor = float((f["valor"] or f["limite_cuantificacion"]).replace(",", "."))
                superior = float(f["maximo"].replace(",", "."))
                inferior = float((f["minimo"] or "-inf").replace(",", "."))
                if f["estado"] == "cuantificado":
                    fuera += not inferior <= valor <= superior
                elif f["estado"] == "sobre el límite":
                    fuera += valor >= superior
                else:
                    fuera += valor <= inferior
            assert f"{fuera} / {len(grupo)}" == esperado, (nombre, origen, fuera, len(grupo))


def normalizar(texto):
    return " ".join(texto.replace(",", ".").split())


with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
    pagina = navegador.new_page(viewport={"width": 1370, "height": 910}, reduced_motion="reduce")
    pagina.context.set_offline(True)
    pagina.on("pageerror", lambda e: errores.append(str(e)[:240]))
    pagina.set_default_timeout(8000)
    pagina.goto(archivo.as_uri(), wait_until="load", timeout=90000)
    buscar = pagina.locator
    buscar("#ip-resp-riego").wait_for(state="attached")

    # Las observaciones publicadas después del cierre del escenario E9 no lo prolongan.
    cortes = pagina.evaluate("""() => {
      const d = window.__DATOS;
      return [d.cortes[0].fin_mapa, d.desembocadura.at(-1).t, d.dga_publica.at(-1).t,
        d.vigilancia.publicado, d.vigilancia.consultado, d.documentos_538.consultado];
    }""")
    assert cortes == ["2026-12-28T23:00", "2026-12-28T23:00", "2026-12-31T16:44",
                      "2026-12-30", "2026-12-31", "2026-12-31"], cortes

    # Cada anexo de la ficha 538 aporta 17 puntos de agua superficial y catorce lecturas
    # por punto en la grilla. Se excluye la solución de proceso.
    anexos = pagina.evaluate("""() => {
      const d = window.__DATOS, docs = d.documentos_538.documentos;
      const g = Grilla.muestras.filter(r => r.fuente.startsWith('SNIFA 538/'));
      return [d.documentos_sma.length, docs.length, ...[16,18].map(n => {
        const doc = docs.find(x => x.n === n);
        const filas = g.filter(x => x.fuente.startsWith('SNIFA 538/' + n + ' · ') && x.url === doc.url);
        return [doc.id, filas.length, new Set(filas.map(x=>x.punto)).size, [...new Set(filas.map(x=>x.dia))]];
      })]
    }""")
    assert anexos == [71, 18, [2071200009460, 238, 17, ["2026-12-29"]],
                     [2071200009462, 238, 17, ["2026-12-30"]]], anexos

    def abrir(destino):
        pagina.evaluate("id => window.panelNavigate(id,true,true)", destino)
        buscar("#" + destino).wait_for(state="visible")
        pagina.wait_for_timeout(160)

    def ancho_ok():
        anchos = pagina.evaluate("""() => {
          const visibles = document.querySelectorAll('.ip,.ip-stat,.ip-links,#amb-suelo,#amb-sedimento');
          return [document.documentElement,...visibles].filter(n=>n.clientWidth &&
            n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth])
        }""")
        assert not anchos, (pagina.url, ancho, idioma, anchos)
        assert not errores, errores

    def tarjeta(destino, identificador, valores):
        zona = buscar(f"#{destino} .ip#ip-{identificador}")
        zona.wait_for(state="visible")
        assert buscar(".ip:visible").count() == 1
        assert zona.locator(".ip-tag").inner_text().startswith(rotulo[idioma])
        stats = [normalizar(s) for s in zona.locator(".ip-stat strong").all_inner_texts()]
        assert stats == valores, (destino, idioma, stats, valores)
        if not zona.locator("details").evaluate("n=>n.open"):
            zona.locator("summary").click()
        zona.locator("details p").wait_for(state="visible")
        assert zona.locator('.ip-links a[href^="https://"]').count() > 0
        texto = normalizar(zona.inner_text())
        assert not any(s in texto for s in ("undefined", "NaN", "null", "{{")), texto
        ancho_ok()
        return texto

    for ancho, idioma, tema in ((1370, "es", "claro"), (390, "es", "oscuro"),
                                (320, "en", "claro"), (360, "pt", "oscuro")):
        print(ancho, idioma, tema, flush=True)
        pagina.set_viewport_size({"width": ancho, "height": 910})
        buscar("#idioma").select_option(idioma)
        buscar("#ajustes-lectura").click()
        buscar(f"[data-eleccion={tema}]").click()
        pagina.keyboard.press("Escape")
        abrir("af-cultivos")
        for clave in ("cu", "so4", "ph", "mn"):
            boton = buscar(f"#afecta button[data-chem={clave}]")
            boton.click()
            assert boton.get_attribute("aria-pressed") == "true"
            _, dga, seremi = riego[clave]
            texto = tarjeta("af-cultivos", "resp-riego", [dga, seremi])
            assert "NCh 1333" in texto
            assert ("107" in texto) == (clave != "ph")
        with pagina.expect_download() as evento:
            buscar("#ip-resp-riego [data-muestras-deis]").click()
        comprobar_csv(evento.value)
        for seccion, identificador, valores, dato in (
            ("personas", "resp-salud", ["0 / 11", "0 / 28"], "0.4 mg/L"),
            ("vida", "biodiversidad", ["86.74 mg/L", "1.06 mg/L"], "Junta Molina"),
            ("mar", "bio-mar", ["64.1 t", "29.3–103.8 t"], "0.161 mg/L"),
            ("plantas", "bio-plantas", ["7", "4"], "1.06 mg/L"),
        ):
            destino = "af-" + seccion
            abrir(destino)
            texto = tarjeta(destino, identificador, valores)
            assert dato in texto, (destino, dato, texto)
            if seccion == "personas":
                assert all(d in texto for d in ("SEREMI", "DS 735", "SISS", "401", "164", "399")), texto
        buscar("#ip-bio-plantas [data-ip-reg]").click()
        tarjeta("af-registros", "registros", ["152", "115"])
        abrir("fuentes")
        texto = tarjeta("fuentes", "gw-references", ["11.463 m³/s", "6.089"])
        assert all(d in texto for d in ("31", "16:44", "7.58", "181.1", "227.5", "1297", "71", "536", "18", "538"))
        assert buscar('#ip-gw-references a[href$="/2070600009450"]').count() == 1
        abrir("du-meses")
        ultima = pagina.evaluate("Respuestas.muestras('mn','RM-LA').at(-1)")
        assert (ultima["t"], ultima["valor"]) == ("2026-12-30T11:15", 2.27)
        assert ultima["url"].endswith("/2071200009462")
        assert "2.27 mg/L" in normalizar(buscar("#resp-plazo [data-punto=RM-LA]").inner_text())
        for medio, datos in (("suelo", ("29.7", "259 mg/kg", "120 mg/kg")),
                             ("sedimento", ("25.02 %", "84.1 %", "91.71 %"))):
            control = buscar(f"[data-ambito={medio}]")
            control.click()
            area = buscar("#amb-" + medio)
            assert area.is_visible() and control.get_attribute("aria-expanded") == "true"
            texto = normalizar(area.inner_text())
            assert all(d in texto for d in datos), texto
            ancho_ok()
            control.click()
            assert area.is_hidden()
        abrir("datos-dga")
        assert "16:44" in buscar("#datos-dga").inner_text()
        for campo, valor in (("ph", "7.58"), ("ce", "227.5")):
            grafica = buscar(f"[data-draw=v-dga-{campo}]")
            grafica.locator("svg .lb-line").last.wait_for(state="visible")
            grafica.locator(".lectura-datos summary").click()
            filas = grafica.locator(".lectura-datos tbody tr")
            filas.last.wait_for(state="visible")
            fin = normalizar(filas.last.inner_text())
            assert filas.count() == 658 and "31-12 16:44" in fin and valor in fin, (campo, fin)
            ancho_ok()
            grafica.locator(".lectura-datos summary").click()
    navegador.close()
print("Impactos, descarga DEIS, recuperación y gráficas DGA verificados sin conexión.")
