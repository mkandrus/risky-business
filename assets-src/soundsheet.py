"""A picture of every wav in a folder: its waveform, its spectrum over time, its peak and how loud it is.
python assets-src/soundsheet.py <folder> [names...]   writes <folder>/sheet.png
Loudness is the loudest 0.4 seconds, weighted as in ITU-R BS.1770 (LUFS). hiss: the part of the energy above 5 kHz."""
import sys, os, glob, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont
def bq(b0, b1, b2, a1, a2, f):
    z = np.exp(-1j * f); return (b0 + b1 * z + b2 * z * z) / (1 + a1 * z + a2 * z * z)
def loud(x, r):  # the weighting done in frequency: same curve, no filter loop
    n = len(x); F = np.fft.rfft(x, axis=0); w = 2 * np.pi * np.arange(len(F)) / n
    H = bq(1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585, w) * bq(1, -2, 1, -1.99004745483398, 0.99007225036621, w)
    y = np.fft.irfft(F * H[:, None], n, axis=0) ** 2; k = min(n, int(.4 * r)); c = np.cumsum(np.vstack([np.zeros((1, 2)), y]), axis=0)
    p = (c[k:] - c[:-k]).sum(axis=1).max() / k; return -0.691 + 10 * np.log10(p + 1e-12)
def ends(x, r):
    m = np.abs(x).max(axis=1); q = np.nonzero(m > .01)[0]; return (q[-1] / r) if len(q) else 0
d = sys.argv[1]; names = sys.argv[2:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(d + '/*.wav'))
W, H, cols = 620, 210, 3; rows = -(-len(names) // cols)
im = Image.new('RGB', (W * cols, H * rows), '#16131f'); g = ImageDraw.Draw(im)
try: font = ImageFont.truetype('arial.ttf', 15)
except OSError: font = None
R = np.array([[22, 19, 31], [63, 75, 209], [255, 79, 139], [255, 213, 107], [255, 255, 255]], float)
for i, n in enumerate(names):
    f = wave.open(f'{d}/{n}.wav'); r = f.getframerate(); x = np.frombuffer(f.readframes(f.getnframes()), '<i2').reshape(-1, 2) / 32768
    X, Y = (i % cols) * W, (i // cols) * H; T = 1.8; pw = W - 20; pk = np.abs(x).max(); m = x.mean(axis=1); st = int(T * r / pw)
    for c in range(pw):
        s = x[c * st:(c + 1) * st]
        if len(s): g.line([X + 10 + c, Y + 56 - s.max() * 30, X + 10 + c, Y + 56 - s.min() * 30], fill='#8fe3cf')
    N = 2048; S = np.zeros((100, pw)); fr = np.fft.rfftfreq(N, 1 / r); edge = np.geomspace(50, 12000, 101)
    for c in range(pw):
        s = m[c * st:c * st + N]
        if len(s) == N:
            P = np.abs(np.fft.rfft(s * np.hanning(N))) * 4 / N
            for b in range(100):
                q = P[(fr >= edge[b]) & (fr < edge[b + 1])]; S[99 - b, c] = q.max() if len(q) else P[min(len(P) - 1, int(edge[b] * N / r + .5))]
    v = np.clip((20 * np.log10(S + 1e-6) + 70) / 60, 0, 1) * 4; lo = np.minimum(v.astype(int), 3); t = (v - lo)[..., None]
    im.paste(Image.fromarray((R[lo] * (1 - t) + R[lo + 1] * t).astype('uint8')), (X + 10, Y + 92))
    for h in (100, 1000, 5000): yy = Y + 92 + 100 * (1 - np.log(h / 50) / np.log(240)); g.line([X + 10, yy, X + 16, yy], fill='white'); g.text((X + 18, yy - 7), f'{h}', fill='#aaa', font=font)
    P = np.abs(np.fft.rfft(m)) ** 2; ff = np.fft.rfftfreq(len(m), 1 / r); hi = P[ff > 5000].sum() / (P.sum() + 1e-12)
    line = f'{n}   peak {20 * np.log10(pk + 1e-9):.1f} dB   loud {loud(x, r):.1f}   {ends(x, r):.2f} s   hiss {hi * 100:.1f}%'
    g.text((X + 10, Y + 5), line, fill='white', font=font); print(line)
im.save(f'{d}/sheet.png')
