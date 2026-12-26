# Joins the peaks and the clips into a loop: site/film/wide.mp4, tall.mp4, two posters, and film.json for the page.
import json, math, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); site = os.path.join(here, '..', '..', 'site', 'film'); os.makedirs(site, exist_ok=True)
ff, cut = sys.argv[1], sys.argv[2]; quick = 'quick' in sys.argv
P = json.load(open(os.path.join(here, 'peaks.json'), encoding='utf8'))
PLACES = [('rainforest', 'Rainforest', 'Дождовна шума', .5), ('desert', 'Desert', 'Пустина', .55), ('forest', 'Forest', 'Шума', .5), ('village', 'Village', 'Село', .47), ('sea', 'Open sea', 'Отворено море', .5)]
FPS, LONG, FADE = 24, 84 / 24, .4
CLEAN = (.024, .024, .952)   # the part of a peak's picture to use, as left, top and size: the outer edges are not clean
shots, film, t = [], [], 0.
def summit(o):
    a = math.atan2(-o['up'], o['dist']) - math.atan2(o['aim'] - o['up'], o['dist']); return .5 - o['lens'] / 36 * 16 / 9 * math.tan(a)
for n, p in P.items():
    if 'list' not in sys.argv and not os.path.exists(os.path.join(here, 'out', f'{n}_0083.png')): print('missing', n); continue
    cut_ = p.get('crop', CLEAN); x, y = (.5 - p['o'].get('shift', -.12) - cut_[0]) / cut_[2], (summit(p['o']) - cut_[1]) / cut_[2]
    shots.append((['-framerate', str(FPS), '-i', os.path.join(here, 'out', f'{n}_%04d.png')], x, cut_)); film.append([p['en'], p['mk'], round(x * 100, 1), round(y * 100, 1)])
for n, en, mk, x in PLACES:
    f = os.path.join(cut, n + '.mp4')
    if os.path.exists(f): shots.append((['-t', str(LONG), '-i', f], x, None)); film.append([en, mk, None, None])
step = LONG - FADE; total = step * len(shots)
json.dump([[round(i * step, 2), round((i + 1) * step, 2), *f] for i, f in enumerate(film)], open(os.path.join(here, '..', '..', 'film.json'), 'w', encoding='utf8'), ensure_ascii=False)
if 'list' in sys.argv: print(len(film), 'scenes listed'); sys.exit()   # only the scene list, to work on the page before the film exists
def make(out, tall, crf):
    loop = shots + shots[:1]; args = [a for s in loop for a in s[0]]; g = []
    for i, (_, x, peak) in enumerate(loop):
        frame = f"crop=608:1080:x='min(max(iw*{x}-304,0),iw-608)':y=0,scale=720:1280:flags=lanczos" if tall else 'null'
        frame = (f'crop=iw*{peak[2]}:ih*{peak[2]}:iw*{peak[0]}:ih*{peak[1]},' if peak else '') + 'scale=1920:1080:flags=lanczos,' + frame
        g.append(f"[{i}:v]format=yuv420p,{frame},setsar=1,fps={FPS},settb=1/{FPS},setpts=N[v{i}]")
    last = 'v0'
    for i in range(1, len(loop)): g.append(f'[{last}][v{i}]xfade=transition=fade:duration={FADE}:offset={i * step:.4f}[x{i}]'); last = f'x{i}'
    # Start after the first fade and end where the loop has come back to that very frame.
    g.append(f'[{last}]trim={FADE}:{FADE + total:.4f},setpts=PTS-STARTPTS[o]')
    subprocess.run([ff, '-v', 'error', '-y', *args, '-filter_complex', ';'.join(g), '-map', '[o]', '-an', '-c:v', 'libx264', '-crf', str(crf), '-preset', 'veryfast' if quick else 'slow', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', os.path.join(site, out)], check=True)
    print(out, round(os.path.getsize(os.path.join(site, out)) / 1e6, 1), 'MB', flush=True)
make('wide.mp4', False, 27); make('tall.mp4', True, 28)
for v, p in (('wide.mp4', 'poster.webp'), ('tall.mp4', 'poster-tall.webp')): subprocess.run([ff, '-v', 'error', '-y', '-i', os.path.join(site, v), '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', os.path.join(site, p)], check=True)
print(round(total, 1), 'seconds', len(shots), 'scenes')
