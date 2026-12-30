"""Dibuja tres fondos de mapa en la cuadrícula Web Mercator de la aplicación."""
import argparse
import json, gzip
from collections import defaultdict
from pathlib import Path

import cairocffi as cairo
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter

RAIZ = Path(__file__).resolve().parents[1]
W, H = 4096, 2560
N = H * W
TEMAS = ('relieve', 'claro', 'noche')
Z = [0, 120, 400, 700, 1000, 1550, 2150, 2850, 3500, 4100, 4600, 5200, 6000]
COLORES = {
    'relieve': 'dfe8ca d9e5c1 d0dfb9 c3d8b0 bcd2aa d3d9af e2d5b0 d7c8a9 c5bcb1 bdc1c0 d7e0de f0f5f2 fafbf8',
    'claro': 'f4f7f6 f4f7f6 f3f6f6 f1f5f5 f1f5f5 f1f4f4 edf2f3 edf1f3 e9eff2 eaf0f2 eef3f5 f3f6f8 f8fafb',
    'noche': '163440 163341 173341 193544 1b3746 1c3748 203a4b 243f4e 2a4556 2e485b 355068 415c76 54738d',
}
PROFUNDIDAD = [0, 45, 130, 300, 700, 1500, 2700, 4300]
MAR = {
    'relieve': 'c2f1e5 98e1da 79cfda 6ac3d8 62b5d1 569cc6 518abc 487cab',
    'claro': 'd6eef4 cce9f2 c1e4ef bde0ee bbdfee b6dbea b1d7e8 aed4e7',
    'noche': '16526a 13465c 0f3c52 0d354d 0a3049 09283e 081f37 071c30',
}
# Color por tema y opacidad en porcentaje para cada cobertura.
POLIGONOS = [
    ('farmland',  'eddca8/23 f8f5e9/28 ead797/4'),
    ('forest',    '5eab8c/52 8fbba8/22 168479/26'),
    ('urban',     'd5cabf/96 d2dce2/96 354f63/96'),
    ('industrial','c9c3b7/61 c3cfd6/46 6a6070/28'),
    ('grass',     '74bd82/50 91cab1/40 31967f/32'),
    ('wetland',   '5db9b2/65 79c5c4/41 1b817d/50'),
    ('glacier',   'f5ffff/76 ffffff/86 b2d2e1/32'),
    ('water',     '55afcb/98 89c8df/98 175b75/98'),
]
LINEAS = [
    ('secondary',1.7, '858e89/42 9eaab4/44 0a1928/70'),
    ('secondary',1.14, 'fffdf7/94 ffffff/98 97afc0/58'),
    ('primary',2.55, '938e84/65 abb4be/64 081522/82'),
    ('primary',1.65,'fffdf5/98 ffffff/98 98bbce/70'),
    ('trunk',3.35, '987f69/74 97a6b1/78 0b1f2a/82'),
    ('motorway',4.0, '90725a/74 8998a4/78 0b1f2a/82'),
    ('trunk',2.2,'ffefcc/98 ffffff/98 e1c99c/64'),
    ('motorway',2.74,'ffdfa0/98 ffffff/98 f2c58a/72'),
    ('river', 3.6, 'f9fffe/45 ffffff/62 0d1c2b/54'),
    ('river', 2.28,'328fb4/96 64b1d2/98 318fb2/98'),
]


def rgb(codigo):
    return np.array(list(bytes.fromhex(codigo)), dtype=np.float32)


def degradado(h, z, paleta):
    # Una tabla por metro controla las transiciones altimétricas.
    colores = np.array([rgb(c) for c in paleta.split()])
    lut = np.stack([np.interp(np.arange(z[-1]+1), z, c) for c in colores.T], axis=1)
    return lut.astype(np.float32)[h.clip(0,z[-1]).astype(np.int32)]


def agrupar(archivo):
    datos = json.loads(gzip.decompress(archivo.read_bytes()) if archivo.suffix=='.gz' else archivo.read_bytes())
    grupos = defaultdict(list)
    for f in datos['features']:
        nombre, clase = f['properties']['layer'], f['properties']['class']
        if nombre in ('land', 'road'):
            nombre = clase
        puntos = f['geometry']['coordinates']
        grupos[nombre].append(puntos)
        if clase == 'industrial':
            grupos[clase].append(puntos)
    return grupos


def mascara(trazos, grosor=0):
    # Una máscara antialias por tipo evita oscurecer las juntas entre tramos.
    matriz = np.zeros((H,W), dtype=np.uint8)
    superficie = cairo.ImageSurface.create_for_data(matriz, cairo.FORMAT_A8, W, H)
    contexto = cairo.Context(superficie)
    contexto.set_source_rgba(1,1,1,1)
    contexto.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    contexto.set_line_join(cairo.LINE_JOIN_ROUND)
    contexto.set_line_cap(cairo.LINE_CAP_ROUND)
    if grosor:
        contexto.set_line_width(grosor)
    for parte in trazos:
        for anillo in [parte] if grosor else parte:
            contexto.move_to(*anillo[0])
            for p in anillo[1:]:
                contexto.line_to(*p)
            if not grosor:
                contexto.close_path()
        if grosor:
            contexto.stroke()
        else:
            contexto.fill()
    superficie.flush()
    return matriz


def mascaras(grupos, capas):
    salida = []
    for fila in capas:
        clave, estilo = fila[0], fila[-1]
        a = mascara(grupos[clave], fila[1] if len(fila)==3 else 0).ravel()
        idx = np.flatnonzero(a).astype(np.int32)
        salida.append((clave, estilo.split(), idx, a[idx].astype(np.float32) / 255))
    return salida


def pintar(imagen, capas, tema, sombra=None):
    plano = imagen.reshape(N,3)
    for clave, estilo, idx, a in capas:
        color, pct = estilo[TEMAS.index(tema)].split('/')
        alfa = a[:,None] * np.float32(int(pct)/100)
        if sombra is not None and clave in ('glacier','urban','forest','grass','farmland'):
            # Conserva el volumen del relieve en los bosques y el hielo.
            alfa *= (1 - np.abs(sombra.ravel()[idx,None]) * (.12 if clave=='urban' else .42))
        plano[idx] += alfa * (rgb(color) - plano[idx])


def suavizar(alturas, tamano):
    return uniform_filter(uniform_filter(alturas,tamano),tamano)


def luz(h, escala):
    # Iluminación suave desde el noroeste, con ganancia decreciente en pendientes abruptas.
    dy, dx = np.gradient(h)
    return np.tanh((.79*dx + .615*dy) / escala)


def relieve(dem):
    fino = gaussian_filter(dem, .72)
    medio = suavizar(fino, 7)
    amplio = suavizar(medio, 27)
    iluminacion = .50*luz(fino,25) + .31*luz(medio,20) + .19*luz(amplio,15)
    detalle = .12*np.tanh((fino-medio)/32) + .18*np.tanh((medio-amplio)/125)
    return (iluminacion + detalle).clip(-1,1)


def iluminar(imagen, intensidad, claro, oscuro):
    for k in range(3):
        p = imagen[:,:,k]
        p += np.maximum(intensidad,0)*claro[k] + np.minimum(intensidad,0)*oscuro[k]


def fondo_marino(ocean,bathy):
    # Sólo se necesita la franja occidental para el fondo del Pacífico.
    corte = np.where(ocean)[1].max() + 2
    m = ocean[:,:corte].astype(np.float32)
    profundidades = np.maximum(-bathy[:,:corte],0)
    suave = gaussian_filter(m,.65)
    brillo = (1-suavizar(m,16)) * m
    espuma = (1-gaussian_filter(m,1.6)) * m
    plataforma = luz(-suavizar(profundidades,6),17)
    pendiente = np.hypot(*np.gradient(profundidades))
    isobatas = np.zeros_like(espuma)
    for nivel in [100, 500, 1000, 2000, 3000, 4000]:
        isobatas += np.maximum(0,1-np.abs(profundidades-nivel)/(1.2*pendiente+.3))
    return corte,suave,profundidades,brillo,espuma,plataforma,isobatas


def dibujar_mar(imagen, parametros, tema):
    corte, suave, profundidades, brillo, espuma, plataforma, isobatas = parametros
    mar = degradado(profundidades, PROFUNDIDAD, MAR[tema])
    luminosidad = {'relieve': 1., 'claro': .28, 'noche': .44}[tema]
    detalle = luminosidad*(brillo*40+espuma*122 - isobatas*12 + plataforma*18)
    for k in range(3):
        banda = imagen[:,:corte,k]
        banda += (mar[:,:,k] + detalle - banda) * suave


def generar(args):
    dem, bathy, ocean = [np.load(args.geo / (s+'.npy'), mmap_mode='r') for s in ['dem','bathy','ocean']]
    if not all(a.shape == (H,W) for a in [dem,bathy,ocean]):
        raise ValueError('Las matrices deben coincidir con las dimensiones del tablero.')
    print('Trazando vectores', flush=True)
    grupos = agrupar(args.vectores)
    areas = mascaras(grupos, POLIGONOS)
    lineas = mascaras(grupos, LINEAS)
    del grupos
    print('Calculando relieve', flush=True)
    sombra = relieve(dem)
    mar = fondo_marino(ocean,bathy)
    args.salida.mkdir(exist_ok=True, parents=True)
    for tema in args.temas:
        imagen = degradado(dem, Z, COLORES[tema])
        claro, oscuro = {'relieve': ((54,45,30),(82,68,49)),
                        'claro': ((11,10,8),(30,26,23)),
                        'noche': ((26,33,38),(17,27,31))}[tema]
        iluminar(imagen,sombra,claro,oscuro)
        pintar(imagen,areas,tema,sombra)
        dibujar_mar(imagen,mar,tema)
        pintar(imagen,lineas,tema)
        salida = args.salida / (tema+'.webp')
        mapa = Image.fromarray(imagen.clip(0,255).astype('uint8'))
        mapa.save(salida, 'WEBP', quality=args.calidad, method=5)
        print(salida, salida.stat().st_size, flush=True)
        del imagen, mapa


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('geo', type=Path, help='Carpeta de las matrices de relieve')
    parser.add_argument('salida', type=Path, help='Destino de las tres capas WebP')
    parser.add_argument('--vectores', type=Path, default=RAIZ/'cuenca_px.json.gz')
    parser.add_argument('--calidad', type=int, default=83)
    parser.add_argument('--temas', nargs='+', choices=TEMAS, default=TEMAS)
    generar(parser.parse_args())
