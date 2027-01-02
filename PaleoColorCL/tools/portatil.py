"""Genera la edición HTML portátil a partir del mismo código y los mismos recursos del ZIP."""
from __future__ import annotations

import argparse
import base64
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMPORT = re.compile(r'^import\s*\{([^}]+)\}\s*from\s*"\./([^"?]+)\.js(?:\?v=[^"]+)?";', re.M)
EXPORT = re.compile(r'^export ((?:async )?(?:const|class|function)\s+(\w+))', re.M)
PAGES = {"index": "app", "plantillas": "plantillas", "textos": "textos"}


def data(path):
    kind = "image/" + path.suffix[1:]
    return "data:" + kind + ";base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def links(s):
    for page in PAGES:
        s = s.replace(page + ".html?", "?page=" + page + "&").replace(page + ".html", "?page=" + page)
    return s


def scripts():
    # Cada módulo tiene su propio ámbito. Los archivos fuente sólo usan
    # imports nominales locales y declaraciones exportadas en el nivel superior.
    modules = []
    for file in sorted((ROOT / "js").glob("*.js")):
        js = file.read_text(encoding="utf-8")
        js = IMPORT.sub(lambda m: 'const {' + m[1].replace(" as ", ": ") + '} = use(' + json.dumps(m[2]) + ');', js)
        names = [match[1] for match in EXPORT.findall(js)]
        js = EXPORT.sub(r'\1', js)
        if re.search(r"^(?:import|export)\s", js, re.M):
            raise ValueError("Forma de módulo desconocida en " + file.name)
        js = links(js).replace('"assets/brand/diinf.png"', json.dumps(data(ROOT / "assets/brand/diinf.png")))
        modules.append(f'factories["{file.stem}"] = () => {{\n{js}\nreturn {{{",".join(names)}}};\n}};')
    return "\n".join(modules)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    target = parser.parse_args().output
    subprocess.run([sys.executable, str(ROOT / "tools/sellar_version.py")], check=True)
    templates = []
    for name in PAGES:
        html = (ROOT / (name + ".html")).read_text(encoding="utf-8")
        css = (ROOT / ("styles.css" if name=="index" else "shell.css")).read_text(encoding="utf-8")
        css += "\n".join(re.findall(r"<style>(.*?)</style>", html, re.S))
        body = html.split("<body>")[1].split("</body>")[0].split("<script")[0]
        templates.append(f'<template id="page-{name}"><style>{css}</style>{links(body)}</template>')
    assets = {p.relative_to(ROOT).as_posix():p.read_text(encoding="utf-8") for p in sorted((ROOT / "assets/characters").glob("*.json"))}
    raw = json.dumps(assets, ensure_ascii=False, separators=(",",":")).replace("<", r"\u003c")
    sounds = {p.stem:base64.b64encode(p.read_bytes()).decode("ascii") for p in sorted((ROOT / "assets/sounds").glob("*.mp3"))}
    sound_data = json.dumps(sounds, separators=(",",":"))
    deps = "\n".join((ROOT / "js/vendor" / file).read_text(encoding="utf-8")+"\n;" for file in ("jsQR.js","qrcode.js"))
    deps += "\nwindow.PALEO_HEIF="+json.dumps((ROOT / "js/vendor/heif-worker.js").read_text(),ensure_ascii=False)+";\n"
    mainjs = """
    (() => {
      "use strict";
      const pages = {index:"app", plantillas:"plantillas", textos:"textos"};
      const query = new URLSearchParams(location.search);
      const page = Object.prototype.hasOwnProperty.call(pages,query.get("page")) ? query.get("page") : "index";
      document.body.prepend(document.getElementById("page-"+page).content.cloneNode(true));
      const factories = Object.create(null);
      const loaded = Object.create(null);
      const use = id => loaded[id] ??= factories[id]();
    """ + scripts() + """
      use(pages[page]);
    })();
    """
    result = """<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#007f77"><title>PaleoColor CL · DIINF USACH</title></head><body>
<noscript>Activa JavaScript para usar PaleoColor CL.</noscript>""" + "\n".join(templates)
    for section in (deps, "window.PALEO_ASSETS=" + raw + ";window.PALEO_SOUNDS=" + sound_data + ";", mainjs):
        result += "\n<script>\n" + section.replace("</script",r"<\/script") + "\n</script>"
    target.parent.mkdir(exist_ok=True,parents=True)
    target.write_text(result + "\n</body></html>",encoding="utf-8")
    print(target, target.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
