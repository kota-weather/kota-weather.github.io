# Cuts the real clips into the 30-second loop: site/film/wide.mp4, tall.mp4 and two posters. Order, start and crop come from scenes.json.
# python cut.py <ffmpeg> <folder with the clips> <work folder> [quick] [scene numbers to cut again]
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
ff, clips, work = sys.argv[1:4]; quick = 'quick' in sys.argv; again = {int(a) for a in sys.argv[4:] if a.isdigit()}
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); site = os.path.join(root, 'site', 'film'); os.makedirs(work, exist_ok=True)
S = json.load(open(os.path.join(root, 'scenes.json'), encoding='utf8'))['list']
FPS, STEP, FADE = 24, 2.5, 1 / 3; N = round((STEP + FADE) * FPS)
def run(*a): subprocess.run([ff, '-v', 'error', '-y', *a], check=True)
def rate(f):
    m = re.search(r'([\d.]+) fps', subprocess.run([ff, '-i', f], capture_output=True, text=True, errors='replace').stderr); return float(m.group(1))
def one(i):
    s = S[i]; out = os.path.join(work, f'{i:02d}_{s["clip"]}.mp4')
    if os.path.exists(out) and i not in again: return
    f = os.path.join(clips, s['clip'] + '.mp4'); skip = f"setpts={s['slow']}*PTS,minterpolate=fps={FPS}:mi_mode=blend," if 'slow' in s else "select='not(mod(n,2))'," if rate(f) > 45 else ''   # every frame is kept and played at 24, so nothing stutters; 'slow' softens the lightning, which must not flash more than three times a second
    run('-threads', '2', '-ss', str(s['from']), '-i', f, '-vf', f"{skip}scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,setsar=1,setpts=N/({FPS}*TB),format=yuv420p", '-r', str(FPS), '-frames:v', str(N), '-an', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', out)
    print('cut', i, s['clip'], flush=True)
with ThreadPoolExecutor(2) as ex: list(ex.map(one, range(len(S))))
def make(name, tall, crf):
    loop = list(enumerate(S)) + [(0, S[0])]; args = []; g = []
    for k, (i, s) in enumerate(loop):
        args += ['-i', os.path.join(work, f'{i:02d}_{s["clip"]}.mp4')]
        crop = f"crop=608:1080:{min(max(1920 * s['x'] - 304, 0), 1312):.0f}:0,scale=720:1280:flags=lanczos," if tall else ''
        g.append(f'[{k}:v]{crop}setsar=1,settb=1/{FPS},setpts=N[v{k}]')
    last = 'v0'
    for k in range(1, len(loop)): g.append(f'[{last}][v{k}]xfade=transition=fade:duration={FADE:.5f}:offset={k * STEP:.4f}[x{k}]'); last = f'x{k}'
    g.append(f'[{last}]trim={FADE:.5f}:{FADE + STEP * len(S):.5f},setpts=PTS-STARTPTS[o]')
    run(*args, '-filter_complex', ';'.join(g), '-map', '[o]', '-an', '-c:v', 'libx264', '-crf', str(crf), '-preset', 'veryfast' if quick else 'slow', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', os.path.join(site, name))
    run('-ss', '1.5', '-i', os.path.join(site, name), '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', os.path.join(site, 'poster-tall.webp' if tall else 'poster.webp'))
    print(name, round(os.path.getsize(os.path.join(site, name)) / 1e6, 1), 'MB', flush=True)
make('wide.mp4', False, 27); make('tall.mp4', True, 28)
