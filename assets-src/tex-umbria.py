# Three street textures made from ones we already have: the originals are too dark or too orange for a sunlit hill town, and a tint can only darken.
#   python3 assets-src/tex-umbria.py && python3 assets-src/bundle.py
# cotto: rosy herringbone paving. mattone: even, rose-brown brick with pale mortar. coppi: sun-bleached roof tiles.
import subprocess, numpy as np, shutil, os
D = os.path.join(os.path.dirname(__file__), '..', 'textures-src', 'tex')
def rd(f, n=1024):
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-vf', f'scale={n}:{n}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, 'u1').reshape(n, n, 3).astype('f4') / 255
def wr(a, f, q=5):
    n = a.shape[0]; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{n}x{n}', '-i', '-', '-q:v', str(q), '-pix_fmt', 'yuvj420p', f], input=(np.clip(a, 0, 1) * 255 + .5).astype('u1').tobytes(), check=True)
def blur(l, s):
    n = l.shape[0]; f = np.fft.fftfreq(n); g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None] ** 2)); return np.real(np.fft.ifft2(np.fft.fft2(l) * g))
def make(src, out, mean, contrast, flat, keep):
    """mean: the colour it should be on average. flat: how much of the big stains to take out. keep: how much of the first colours to keep"""
    d = rd(f'{D}/{src}_c.jpg'); l = d @ np.array([.3, .59, .11], 'f4'); big = blur(l, 60); l2 = l / (big * flat + l.mean() * (1 - flat)); l2 = (l2 / l2.mean() - 1) * contrast + 1
    hue = d / np.maximum(l[..., None], .05); hue = hue / hue.mean((0, 1)); a = np.array(mean)[None, None] * l2[..., None] * (hue ** keep)
    wr(a, f'{D}/{out}_c.jpg'); wr(rd(f'{D}/{src}_n.jpg', 512), f'{D}/{out}_n.jpg'); shutil.copy(f'{D}/{src}_r.jpg', f'{D}/{out}_r.jpg'); print(out, a.mean((0, 1)).round(2))
make('herring', 'cotto', (.77, .65, .565), .85, .7, .5)
make('brick', 'mattone', (.76, .635, .55), .6, .9, .28)
make('roof', 'coppi', (.79, .58, .45), .8, .6, .3)
