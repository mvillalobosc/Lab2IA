from pathlib import Path
import base64,json,re,zipfile
dest=Path(__file__).resolve().parent
d=dest/'fuentes'

def asset(n,typ):return 'data:'+typ+';base64,'+base64.b64encode((d/n).read_bytes()).decode()
html=(d/'plantilla.html').read_text(encoding='utf-8')
html=html.replace('__HORAS__',str(json.loads((dest.parent/'data/evento.json').read_text(encoding='utf-8'))['horas']))   # largo de la barra de tiempo
html=re.sub('<link rel="stylesheet" href="(.*?)">',lambda m:'<style>'+ (d/m[1]).read_text(encoding='utf-8')+'</style>',html)
def observaciones(datos,z):
    """Series de presentación independientes de los insumos de calibración."""
    import csv
    from io import TextIOWrapper
    def leer(k):
        with z.open(k) as f:
            yield from csv.DictReader(TextIOWrapper(f,encoding='utf-8-sig'))
    serie=list(datos['dga_lecturas'])
    corte=serie[-1]['t']
    claves=dict(q_m3s='q_m3s',ce_uScm='ce_uScm',ph='ph',temperatura_C='temp_c',turbiedad_NTU='turbiedad_ntu')
    for r in leer('los_almendros.csv'):
        if r['fecha_hora']>corte:
            serie.append(dict(t=r['fecha_hora'],**{k:float(r[v]) if r[v] else None for k,v in claves.items()}))
    assert all(a['t']<b['t'] for a,b in zip(serie,serie[1:]))
    datos['dga_publica']=serie
    obs=sorted((x for x in leer('mediciones.csv') if x['punto']=='RM-LA' and x['parametro']=='mn' and
          x['grupo']=='laboratorio' and x['indicador']=='=' and x['conflicto']=='0' and x['valor']),key=lambda x:(x['fecha'],x['hora']))
    u=serie[-1]
    pub={'dga_obs_dia':u['t'][8:10],'dga_obs_hora':u['t'][11:16],'dga_obs_ph':u['ph'],
         'dga_obs_ce':u['ce_uScm'],'dga_obs_q':u['q_m3s'],'sma_obs_dia':obs[-1]['fecha'][8:10]}
    for j,m in enumerate(obs[-3:],1):
        pub['jm_obs%d_dia'%j]=m['fecha'][8:10]+'/'+m['fecha'][5:7]
        pub['jm_obs%d_mn'%j]=float(m['valor'])
    pub['jm_obs_veces']=pub['jm_obs3_mn']/next(x['valor'] for x in datos['resumen'] if x['id']=='jm_prev_med')
    datos['cifras_publicas']=pub
    meta=json.loads(z.read('los_almendros.meta.json'))
    doc=json.loads(z.read('documentos.json'))
    for src in datos['fuentes']:
        if src['fuente']==meta['fuente']:
            src.update(periodo=meta['desde']+' a '+meta['hasta'],registros=meta['filas'],consultado=doc['consultado'])
        if src['fuente'].endswith('ficha de medida provisional 536'):
            src.update(aporta='Índice de documentos de la ficha 536. Los enlaces identifican los anexos originales.',
                       periodo=doc['documentos'][0]['fecha']+' a '+doc['documentos'][-1]['fecha'],registros=len(doc['documentos']),consultado=doc['consultado'])
def incluir_js(nombre):
    codigo=(d/nombre).read_text(encoding="utf-8")
    if nombre=="conjuntos.js":
        # La SMA renumera los documentos. El inventario histórico queda junto a la calibración.
        # La presentación cruza por URL estable con el índice que usa la grilla.
        with zipfile.ZipFile(dest/"analisis/data/medidas30.zip") as z:
            indice=json.loads(z.read("documentos.json"))["documentos"]
        datos=json.loads(codigo.removeprefix("window.__DATOS = ").strip().removesuffix(";"))
        with zipfile.ZipFile(dest/"analisis/data/medidas30.zip") as z:
            observaciones(datos,z)
        # Los reportes posteriores son solo informativos. No alteran la simulación.
        oficial=json.loads((dest.parent/'data/estado_oficial.json').read_text(encoding='utf-8'))
        for k in ('reporte_anterior','reporte'):
            datos['estado_oficial'][k]=oficial[k]
        datos['vigilancia']=json.loads((dest/'analisis/data/minsal30.json').read_text(encoding='utf-8'))
        datos['vigilancia']['resumen']=json.loads((dest/'analisis/data/resumen_minsal30.json').read_text(encoding='utf-8'))
        datos['documentos_538']=json.loads((dest/'analisis/data/documentos538.json').read_text(encoding='utf-8'))
        if len(indice)>=len(datos["documentos_sma"]):
            numeros={r["url"]:r["n"] for r in indice}
            for obs in datos["observaciones_territoriales"]:
                if re.fullmatch(r"SNIFA [0-9]+",obs.get("fuente","")):
                    obs["fuente"]="SNIFA "+str(numeros[obs["url"]])
            datos["documentos_sma"]=[{k:r[k] for k in ("n","nombre","tipo","fecha","url")} for r in indice]
        codigo="window.__DATOS = "+json.dumps(datos,ensure_ascii=False,allow_nan=False,separators=(",",":"))+";\n"
    return "<script>\n"+codigo.replace("</script",r"<\/script")+"\n</script>"

html=re.sub('<script src="(.*?)"></script>',lambda m:incluir_js(m[1]),html)
from analisis.cifras_texto import historial_publicado
html=html.replace('/*HISTORIAL_CALIBRACIONES*/[]',json.dumps(historial_publicado(),ensure_ascii=False).replace('<',r'\u003c'))
html=html.replace('/*POZOS_DGA*/null',(dest.parent/'data/pozos/pozos.json').read_text(encoding='utf-8').replace('</script',r'<\/script'))
html=html.replace('/*POZOS_MEDIDOS*/[]',(dest.parent/'data/pozos/pozos_medidos.json').read_text(encoding='utf-8').replace('</script',r'<\/script'))
html=html.replace('/*GUIA_CUENCA*/null',(dest/'biodiversidad/guia.json').read_text(encoding='utf-8').replace('</script',r'<\/script'))

html=html.replace('/*RESPUESTAS_CUENCA*/null',json.dumps(json.loads((dest/'analisis/data/respuestas29.json').read_text(encoding='utf-8')),ensure_ascii=False).replace('<',r'\u003c'))

def muestras_grilla():
    """Resultados originales, incluidos los <LD. No se modifica la serie del modelo."""
    import csv
    from io import TextIOWrapper
    with zipfile.ZipFile(dest/'analisis/data/medidas30.zip') as z:
        def filas(nombre):
            with z.open(nombre) as f:
                yield from csv.DictReader(TextIOWrapper(f,encoding='utf-8-sig'))
        docs=json.loads(z.read('documentos.json'))
        ubicaciones=json.loads((dest.parent/'data/sma/puntos.json').read_text(encoding='utf-8'))
        js=(d/'conjuntos.js').read_text(encoding='utf-8')
        desde=min(x['fecha'] for x in json.JSONDecoder().raw_decode(js,js.index('{'))[0]['cronologia'])
        params={'mn','cu','so4','ph','ce','mn_dis','cu_dis','as','al','cd','mo','ni','fe','zn','pb'}
        sma=[]
        for r in filas('mediciones.csv'):
            if r['fecha']<desde or not r['valor'] or r['parametro'] not in params:
                continue
            if r['punto'] in ('PLS Afluente Planta Neutralización','Agua Neutralizada'):
                continue
            if r['conflicto']!='0' or r['indicador'] not in ('=','<','>'):
                continue
            if r['parametro']=='ph' and not 0<float(r['valor'])<14:
                continue
            marca='' if r['indicador']=='=' else r['indicador']
            t=r['fecha']+('T'+r['hora'] if r['hora'] else '')
            sma.append([r['punto'],t,r['documento'],r['parametro'],marca+r['valor'],r['informe'],r['grupo']=='terreno'])
        dga=[[r['fecha_hora'],r['ph'],r['ce_uScm']] for r in filas('los_almendros.csv')
             if r['fecha_hora']>=desde and (r['ph'] or r['ce_uScm'])]
        datos=dict(sma=sma,documentos={str(r['n']):r['url'] for r in docs['documentos']},
                   estaciones=ubicaciones,consulta=docs['consultado'],telemetria=dga,
                   ficha=docs['url'],sensor=json.loads(z.read('los_almendros.meta.json')))
    return json.dumps(datos,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')

if '/*MUESTRAS_GRILLA*/null' in html:
    html=html.replace('/*MUESTRAS_GRILLA*/null',muestras_grilla())


# Las fichas comparten los archivos incluso cuando aparecen en varios catálogos.
def imagenes():
    carpeta=dest/'biodiversidad'
    fichas=json.loads((carpeta/'creditos.json').read_text(encoding='utf-8'))
    import hashlib,csv
    with (carpeta/'CREDITOS.csv').open(encoding='utf-8-sig',newline='') as f:
        registro={r['ficha']:r for r in csv.DictReader(f,delimiter=';')}
    assert {r['nombre'] for r in fichas}==set(registro)
    fotos={}
    for paquete in sorted((carpeta/'imagenes').glob('lote-*.zip')):
        with zipfile.ZipFile(paquete) as z:
            for archivo in z.namelist():
                assert archivo not in fotos and archivo.endswith('.webp'),archivo
                fotos[archivo]=base64.b64encode(z.read(archivo)).decode('ascii')
    assert len({f['nombre'] for f in fichas})==len(fichas)>0
    assert {f['imagen'] for f in fichas}==set(fotos) and len(fichas)==len(set(fotos.values()))
    for f in fichas:
        assert f['autor'] and f['licencia'] and all(f[k].startswith('https://') for k in ('fuente','condiciones')),f['nombre']
        assert 'sinonimo' not in f or f['sinonimo'].startswith('https://'),f['nombre']
        # Solo fuentes con términos comprobados. Ante un cambio se renueva el registro.
        row=registro[f['nombre']]
        assert row['archivo']==f['imagen'] and row['taxon_imagen']==f['taxon']
        assert all(row[k]==f[k] for k in ('autor','licencia','fuente','condiciones','revision','consulta','origen'))
        assert f['revision'].startswith('https://') and f['titulo']
        assert re.fullmatch(r'(CC BY(?:-SA)? [234][.][05](?: (?:au|us|fr))?|CC0(?: 1[.]0)?|Public domain)',f['licencia'])
        assert f['condiciones'].startswith('https://creativecommons.org/')
        assert ('/by-sa/' in f['condiciones'])==('BY-SA' in f['licencia'])
        assert row['sha256_webp']==f['sha256']==hashlib.sha256(base64.b64decode(fotos[f['imagen']])).hexdigest()
        f['archivo_webp']=f['imagen']
        f['imagen']=fotos[f['imagen']]
        f.pop('origen',None)
    return json.dumps(fichas,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')

html=html.replace('/*IMAGENES_CUENCA*/[]',imagenes())
for nombre in ('relieve','claro','noche','grupos'):
    ruta='assets/'+nombre+'.webp'
    html=html.replace(ruta,asset(ruta,'image/webp'))
for f,t in [('logo-diinf.png','image/png'),('assets/cuenca.webp','image/webp'),('assets/litoral.webp','image/webp'),('assets/dm-sans.woff2','font/woff2')]:html=html.replace(f,asset(f,t))
html=html.replace('</head>','<!--\n'+(d/'assets/OFL.txt').read_text(encoding='utf-8').replace('--','—')+'\n-->\n</head>')
assert 'script src' not in html and not re.search(r'(?<![a-z])assets/',html) and 'stylesheet' not in html and not re.search('src="https?://',html)
(dest/'index.html').write_bytes(html.encode('utf-8'))

print("Listo",dest / "index.html")
