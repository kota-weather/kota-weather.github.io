# Turns open height data into two grids around a summit: a fine one and a wide, coarse one.
# python prep.py <peak> <fine metres> <out.npz>
import sys, json, os, math, requests, numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_origin
from rasterio.enums import Resampling
from rasterio.warp import transform
from concurrent.futures import ThreadPoolExecutor
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='1', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif,.vrt')
PEAKS = {  # lon, lat, UTM zone code, half width of the fine grid in metres
    'matterhorn': (7.6586, 45.9764, 32632, 2600),
    'k2': (76.5133, 35.8825, 32643, 5200),
    'fitzroy': (-73.0433, -49.2713, 32718, 4000),
    'denali': (-151.0063, 63.0692, 32605, 5600),
    'alpamayo': (-77.6533, -8.8794, 32718, 3600),
    'artesonraju': (-77.6292, -8.9517, 32718, 3600),
    'aconcagua': (-70.0112, -32.6532, 32719, 5600),
    'korab': (20.5469, 41.7903, 32634, 4000),
}
name, res, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
lon, lat, epsg, half = PEAKS[name]
crs = f'EPSG:{epsg}'
(cx,), (cy,) = transform('EPSG:4326', crs, [lon], [lat])
CACHE = os.environ.get('HEIGHTS', 'cache'); os.makedirs(CACHE, exist_ok=True)
def fetch(url):
    f = os.path.join(CACHE, url.rsplit('/', 1)[1])
    if not os.path.exists(f):
        with requests.get(url, stream=True, timeout=60) as a:
            a.raise_for_status()
            with open(f + '.part', 'wb') as o:
                for c in a.iter_content(1 << 20): o.write(c)
        os.replace(f + '.part', f)
    return f
def read(url, r, h, method):
    url = fetch(url)
    n = int(2 * h / r) + 1
    with rasterio.open(url) as src, WarpedVRT(src, crs=crs, transform=from_origin(cx - h - r / 2, cy + h + r / 2, r, r), width=n, height=n, resampling=method, src_nodata=src.nodata if src.nodata is not None else -9999, nodata=-9999, dtype='float32') as v:
        a = v.read(1)
    a[(a < -400) | (a > 9000) | (a == -9999)] = np.nan
    return a
def mosaic(urls, r, h, method=Resampling.cubic):
    grid = None
    with ThreadPoolExecutor(8) as ex:
        for a in ex.map(lambda u: read(u, r, h, method), urls):
            grid = a if grid is None else np.where(np.isfinite(grid), grid, a)
    return grid
def cop(h):
    (w, e), (s, n) = transform(crs, 'EPSG:4326', [cx - h, cx + h], [cy - h, cy + h])
    urls = []
    for la in range(math.floor(s), math.floor(n) + 1):
        for lo in range(math.floor(w), math.floor(e) + 1):
            t = f"Copernicus_DSM_COG_10_{'N' if la >= 0 else 'S'}{abs(la):02d}_00_{'E' if lo >= 0 else 'W'}{abs(lo):03d}_00_DEM"
            urls.append(f'https://copernicus-dem-30m.s3.amazonaws.com/{t}/{t}.tif')
    return urls
WIDE = 30000
far = mosaic(cop(WIDE), 60, WIDE, Resampling.bilinear)
near = mosaic(cop(half), res, half, Resampling.cubic_spline)
if name == 'matterhorn':
    tiles = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'swiss.json')))['fine' if res < 1.6 else 'coarse']
    fine = mosaic(tiles, res, half)
    ok = np.isfinite(fine)
    # Fade from the Swiss survey into the coarser data over about 150 m where the survey ends.
    k = max(1, int(150 / res)); w = ok.astype(np.float32)
    for ax in (0, 1):
        c = np.cumsum(np.concatenate([np.zeros_like(w.take([0], ax)), w], ax), ax); n = w.shape[ax]
        hi = np.minimum(np.arange(n) + k, n); lo = np.maximum(np.arange(n) - k, 0)
        w = (c.take(hi, ax) - c.take(lo, ax)) / (2 * k)
    w = np.clip(w * 2 - 1, 0, 1)
    off = np.nanmedian((fine - near)[ok]); print('survey offset', round(float(off), 1))
    near = np.where(ok, np.nan_to_num(fine) * w + (near + off) * (1 - w), near + off)
if name == 'denali':
    fine = mosaic(['https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/arcticdem/mosaics/v4.1/10m/49_12/49_12_10m_v4.1_dem.tif'], res, half, Resampling.cubic_spline)
    off = np.nanmedian(fine - near); ok = np.isfinite(fine) & (np.abs(fine - near - off) < 250); print('fine cover', round(float(ok.mean()), 3), 'offset', float(off)); far = far + off      # ArcticDEM counts from another zero level
    c = np.where(ok, np.nan_to_num(fine) - near - off, 0); w = ok.astype(np.float32)
    for _ in range(3):                                              # soften the edges where a gap in it was filled
        w = (w + np.roll(w, 4, 0) + np.roll(w, -4, 0) + np.roll(w, 4, 1) + np.roll(w, -4, 1)) / 5
    near = near + off + c * np.clip(w * 2 - 1, 0, 1)
q = int((half - (450 if name in ('alpamayo', 'artesonraju') else half / 2)) / res)                      # look for the summit close to where the map says it is
mid = near[q:-q, q:-q]; i = np.unravel_index(np.nanargmax(mid), mid.shape)
top = (float((i[1] + q) * res - half), float(half - (i[0] + q) * res))
print(name, 'fine', near.shape, 'holes', int(np.isnan(near).sum()), 'top', float(np.nanmax(near)), 'at', top, 'wide', far.shape)
np.savez(out, near=np.nan_to_num(near, nan=float(np.nanmin(near))).astype(np.float32), far=np.nan_to_num(far, nan=float(np.nanmin(far))).astype(np.float32), res=res, half=half, wide=WIDE, top=top)
