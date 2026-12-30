#!/usr/bin/env python3
"""Regenera las tres matrices del mapa fluvial de 4096 × 2560 píxeles."""
import argparse, gzip, hashlib, json, math, subprocess
from pathlib import Path
import numpy as np
from PIL import Image

def ejecutar(*args):
    subprocess.run([str(v) for v in args],check=True)
def sha256(p):
    with p.open('rb') as f:
        h=hashlib.sha256()
        for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
        return h.hexdigest()

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('original',type=Path,help='panel/fuentes/mar_deriva.js o el HTML completo, con gzip opcional')
parser.add_argument('destino',type=Path,help='Directorio local de trabajo y salida')
parser.add_argument('--descargar',action='store_true',help='Descarga de Internet los TIFF de entrada que faltan')
args=parser.parse_args()
p=args.destino
p.mkdir(parents=True,exist_ok=True)
w,h=4096,2560
escala=2*math.pi*6378137/(1024*512)
x0=(306-512)*512*escala
y1=(512-611)*512*escala
bbox=(x0,y1-h*escala,x0+w*escala,y1)
marco=['-te',*bbox,'-ts',w,h]
cop=[]
for lat in (33,34,35):
    for lon in (70,71,72,73):
        if lon==73 and lat!=35: continue
        key=f'Copernicus_DSM_COG_10_S{lat}_00_W{lon:03}_00_DEM'
        cop.append((p/(key+'.tif'),f'https://copernicus-dem-30m.s3.amazonaws.com/{key}/{key}.tif'))
noaa=(p/'NOAA_S30_W075.tif','https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/15s/15s_surface_elev_gtif/ETOPO_2022_v1_15s_S30W075_surface.tif')
version=Path(__file__).with_name('metadatos.json')
conocido=json.loads(version.read_text()) if version.exists() else {}
huellas={r['archivo']:r['sha256'] for r in conocido.get('origenes',[])}
meta=dict(crs='EPSG:3857',bbox_m=bbox,pixel_m=escala,ancho=w,alto=h,vertical='EGM2008',gdal=subprocess.check_output(['gdalinfo','--version'],text=True).strip(),origenes=[])
for ruta,url in cop+[noaa]:
    if not ruta.is_file() and args.descargar:
        tmp=ruta.with_suffix('.part')
        ejecutar('curl','-fsSL','--retry','3','-o',tmp,url)
        tmp.replace(ruta)
    huella=sha256(ruta)
    if ruta.name in huellas and huellas[ruta.name]!=huella:
        raise ValueError(f'El archivo {ruta.name} difiere de la versión original. Revise su procedencia.')
    meta['origenes'].append(dict(archivo=ruta.name,url=url,sha256=huella))

orig=args.original.read_bytes()
if orig[:2]==b'\x1f\x8b':orig=gzip.decompress(orig)
costa=json.JSONDecoder().raw_decode(orig.decode().split('window.__COSTA = ',1)[1])[0]
assert costa['puntos'][0]==costa['puntos'][-1]
# El original ya contiene el polígono terrestre cerrado por el este.
tierra={'type':'Polygon','coordinates':[costa['puntos']]}
(p/'tierra.geojson').write_text(json.dumps(tierra))
meta['costa']=dict(fuente=costa['fuente'],sha256=sha256(p/'tierra.geojson'))
if 'costa' in conocido and meta['costa']!=conocido['costa']:
    raise ValueError('La costa del archivo base es distinta a la usada en esta edición')
ejecutar('ogr2ogr','-overwrite','-t_srs','EPSG:3857',p/'tierra_3857.geojson',p/'tierra.geojson')
ejecutar('gdal_rasterize','-q','-init','1','-burn','0','-ot','Byte',*marco,p/'tierra_3857.geojson',p/'ocean.tif')
ocean=np.asarray(Image.open(p/'ocean.tif'),dtype=bool)
np.save(p/'ocean.npy',ocean)
ejecutar('gdalbuildvrt','-overwrite','-q',p/'dem.vrt',*(t[0] for t in cop))
for nombre,origen,interp in [('dem',p/'dem.vrt','bilinear'),('bathy',noaa[0],'bilinear')]:
    tif=p/(nombre+'.tif')
    ejecutar('gdalwarp','-overwrite','-q','-wm','96','-et','0','-ovr','NONE','-s_srs','EPSG:4326','-t_srs','EPSG:3857',*marco,'-r',interp,'-ot','Float32',origen,tif)
    z=np.array(Image.open(tif),dtype=np.float32)
    assert z.shape==(h,w) and np.isfinite(z).all() and z.min()>-11000
    if nombre=='bathy':
        np.minimum(z,0,out=z)
        z[~ocean]=0
    else:
        z[ocean]=0
    np.save(p/(nombre+'.npy'),z)
    print(nombre,z.shape,z.min(),z.max(),flush=True)
meta['salidas']={n:sha256(p/(n+'.npy')) for n in ['dem','bathy','ocean']}
(p/'metadatos.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
