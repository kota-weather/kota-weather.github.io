# The ground from Zermatt to the Matterhorn over Schwarzsee and the Hoernli hut, and the forecast along it.
import rasterio, numpy as np, json, requests, sys, statistics as st, math
P=[(46.0212,7.7480),(45.9921,7.7098),(45.9823,7.6770),(45.9764,7.6586)]
M='ecmwf_ifs025,ecmwf_aifs025_single,gfs_seamless,ncep_aigfs025,icon_seamless,meteofrance_seamless,ukmo_seamless,gem_seamless,jma_seamless,cma_grapes_global'
g=np.load('m3.npz'); Z=g['near']; half=float(g['half']); res=float(g['res'])
from rasterio.warp import transform
(cx,),(cy,)=transform('EPSG:4326','EPSG:32632',[7.6586],[45.9764])
c=[rasterio.open(f'cache/Copernicus_DSM_COG_10_N{n}_00_E007_00_DEM.tif') for n in (45,46)]
def h(la,lo):
    (x,),(y,)=transform('EPSG:4326','EPSG:32632',[lo],[la]); i=(half-(y-cy))/res; j=((x-cx)+half)/res
    if 0<=i<Z.shape[0]-1 and 0<=j<Z.shape[1]-1: return float(Z[int(i),int(j)])
    return float(next(c[int(la>=46)].sample([(lo,la)]))[0])
def d(a,b): return math.hypot((a[0]-b[0])*111.2,(a[1]-b[1])*111.2*math.cos(math.radians(46)))
pts=[];s=0
for a,b in zip(P,P[1:]):
    L=d(a,b); n=max(2,int(L/.05))
    for k in range(n): t=k/n; q=(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t); pts.append((s+L*t,h(*q),*q))
    s+=L
pts.append((s,4478.,*P[-1]))
idx=[min(range(len(pts)),key=lambda i:abs(pts[i][0]-s*f)) for f in np.linspace(0,1,10)]
r=requests.get('https://api.open-meteo.com/v1/forecast',params=dict(latitude=','.join(f'{pts[i][2]:.4f}' for i in idx),longitude=','.join(f'{pts[i][3]:.4f}' for i in idx),elevation=','.join(str(round(pts[i][1])) for i in idx),hourly='temperature_2m,wind_gusts_10m',models=M,start_date='2026-12-26',end_date='2026-12-26',timezone='Europe/Zurich'),timeout=60).json()
out=[]
for i,o in zip(idx,r):
    v=[o['hourly']['temperature_2m_'+m][12] for m in M.split(',')]; v=[x for x in v if x is not None]; md=st.median(v); w=[x for k,x in ((k,o['hourly'][k][12]) for k in o['hourly'] if 'gusts' in k) if x is not None]
    out.append([round(pts[i][0],2),round(pts[i][1]),round(md,1),sum(abs(x-md)<=1.5 for x in v),len(v),round(st.median(w))])
json.dump(dict(line=[[round(a,2),round(b)] for a,b,*_ in pts[::3]]+[[round(s,2),4478]],stops=out),open('climb.json','w')); print(round(s,1),'km'); print(*out,sep='\n')
