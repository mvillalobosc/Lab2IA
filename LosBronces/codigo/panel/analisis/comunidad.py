"""Fichas públicas. No atribuir causalidad a denuncias o avistamientos."""
import json


def integrar(datos, carpeta):
    vecinos = json.loads((carpeta / 'vecinos31.json').read_text(encoding='utf-8'))
    redes = json.loads((carpeta / 'redes31.json').read_text(encoding='utf-8'))
    datos.update(vecinos=vecinos, redes=redes)
    fichas = datos['evidencia_ambiental']
    existentes = {x['informa'].split()[-1] for x in fichas if x['tipo'] == 'ciencia_ciudadana' and x['informa']}
    actual = [x for x in vecinos['filas'] if x['fecha'] >= vecinos['inicio']]
    assert len({x['folio'] for x in actual}) == len(actual) == 50
    for ficha in fichas:
        if ficha['id'] == 'OC-01':
            ficha['desc'] = dict(es='Balance del 26 de diciembre. La actualización del 31 registra 54 folios públicos, de los cuales 50 corresponden al período desde el 25 de noviembre. Varios avisos pueden describir el mismo hecho.', en='December 26 baseline. The December 31 review found 54 public records, 50 since November 25. Multiple reports may concern the same event.', pt='Base de 26 de dezembro. A revisão de 31 de dezembro identificou 54 fichas públicas, 50 desde 25 de novembro. Pode haver repetições.')
    for x in actual:
        if x['folio'] in existentes:
            continue
        localidad = x['comuna'] if x['comuna'] != 'Otra' else 'Comuna sin precisar'
        tramo = {'Las Condes':'mapocho_urbano', 'Providencia':'mapocho_urbano', 'San Antonio':'humedal_costa', 'Santo Domingo':'humedal_costa', 'El Monte':'mapocho_bajo','Melipilla':'agricola','Peñaflor':'mapocho_bajo','Talagante':'mapocho_bajo'}.get(localidad,'cuenca')
        grupo = {'cultivos':'cultivos','animales':'animales_domesticos','vegetacion':'flora'}.get(x['tipo'],'ecosistema')
        if x['matriz'].startswith('Aves'): grupo = 'aves'
        if x['matriz'].startswith('Mamíferos'): grupo = 'mamiferos'
        referencia = 'OC-' + x['folio']
        fichas.append(dict(id=referencia, caso=referencia, fecha_pub='', fecha_obs=x['fecha'],
            sector=localidad, comuna=localidad, tramo=tramo, lat=None, lon=None, grupo=grupo, nombre={'es':x['matriz']},
            cientifico='', certeza='', afectacion={'es':x['estado']}, cantidad={'es':''},
            desc={'es':('Fecha aproximada. ' if x['fecha_aprox'] else '')+x['descripcion']},
            nivel='D', informa='Reporte ciudadano, folio '+x['folio'], tipo='ciencia_ciudadana',
            url=x['url'], medio=vecinos['medio'], autoria='', otras=[]))
    assert all(any(x['folio'] in f['informa'] for f in fichas) for x in actual)
    datos['fuentes'].append(dict(fuente=vecinos['medio'], url=vecinos['url'], tipo='Reportes ciudadanos',
        aporta='Folios publicados, sin atribución de causa. Los reportes pueden referirse al mismo suceso.',
        periodo=vecinos['inicio']+' a '+max(x['fecha'] for x in actual), registros=len(actual), consultado=vecinos['consultado']))

