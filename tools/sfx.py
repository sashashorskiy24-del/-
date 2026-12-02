"""Procedural cartoon sound effects (no external samples).

    python3 tools/sfx.py      -> assets/sfx/*.wav

growl_big   — long comic stomach growl ("grrrooouuwwl" with gurgles)
growl_small — short gurgle
blorp       — tiny bubbly 'blurp'
ding        — soft elevator chime
slam        — heavy steel prison door slamming shut (boom + metallic ring)
clank       — cell-door lock clank
thud, bells, paper, pop, chime — "Alex Meets Santa" (fireplace landing, sleigh bells, scroll, fireworks, gift sparkle)
"""
import numpy as np, wave, os

SR = 44100
os.makedirs('assets/sfx', exist_ok=True)


def save(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    w = wave.open(f'assets/sfx/{name}.wav', 'w')
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes())


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a) * x[i] + a * s; y[i] = s
    return y


def growl(dur, f_curve, seed, bubbles=8, rough=1.0):
    rng = np.random.default_rng(seed)
    n = int(dur * SR); t = np.arange(n) / SR; k = t / dur
    f = np.interp(k, np.linspace(0, 1, len(f_curve)), f_curve)
    f = f * (1 + 0.06 * np.sin(2 * np.pi * 5.5 * t))                 # wobble
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((ph / (2 * np.pi)) % 1) - 1                            # buzzy source
    x = 0.7 * saw + 0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph + 0.5)
    # irregular "rrrr" flutter
    flutter = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * (14 + 6 * np.sin(2 * np.pi * 1.7 * t)) * t)) ** 0.6
    x *= flutter ** rough
    x = lowpass(lowpass(x, 520), 900)
    # bubbles / gurgles: quick downward sine chirps
    for _ in range(bubbles):
        s0 = rng.uniform(0.05, dur - 0.08); L = rng.uniform(0.035, 0.07)
        i0 = int(s0 * SR); m = int(L * SR); tt = np.arange(m) / SR
        fb = np.linspace(rng.uniform(380, 600), rng.uniform(140, 200), m)
        b = np.sin(2 * np.pi * np.cumsum(fb) / SR) * np.sin(np.pi * tt / L) ** 2
        x[i0:i0 + m] += 0.6 * b[:max(0, min(m, n - i0))]
    env = np.minimum(1, t / 0.04) * np.minimum(1, (dur - t) / 0.12)
    env *= 0.75 + 0.25 * np.sin(np.pi * k) ** 0.5
    return x * env


def ding():
    dur = 1.6; t = np.arange(int(dur * SR)) / SR
    x = np.zeros_like(t)
    for f0, st, g in [(1318.5, 0.0, 1.0), (1046.5, 0.32, 0.9)]:
        tt = np.clip(t - st, 0, None); on = (t >= st)
        x += on * g * np.exp(-tt * 3.2) * (np.sin(2 * np.pi * f0 * tt) + 0.3 * np.sin(2 * np.pi * 2 * f0 * tt) + 0.12 * np.sin(2 * np.pi * 3.01 * f0 * tt))
    return x * np.minimum(1, t / 0.005)


def slam():
    dur = 2.2; t = np.arange(int(dur * SR)) / SR
    rng = np.random.default_rng(5)
    boom = np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 0.4], [95, 38])) / SR) * np.exp(-t * 4.5)
    noise = lowpass(rng.standard_normal(len(t)), 900) * np.exp(-t * 18) * 3
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(212, .35, 3.5), (347, .25, 4.5), (523, .18, 6), (811, .12, 8), (1290, .06, 10)])
    x = 1.0 * boom + 0.5 * noise + 0.35 * ring
    return x * np.minimum(1, t / 0.002)


def clank():
    dur = 0.6; t = np.arange(int(dur * SR)) / SR
    x = np.zeros_like(t)
    for st in (0.0, 0.12):
        tt = np.clip(t - st, 0, None); on = t >= st
        x += on * sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, a, d in [(620, .5, 25), (1430, .3, 30), (2310, .2, 40)])
    return x


def thud():
    """soft heavy body landing in the fireplace + a little soot puff"""
    dur = 0.9; t = np.arange(int(dur * SR)) / SR
    rng = np.random.default_rng(21)
    boom = np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 0.25], [120, 45])) / SR) * np.exp(-t * 9)
    dust = lowpass(rng.standard_normal(len(t)), 1400) * np.exp(-t * 7) * 1.6
    return (boom + 0.4 * dust) * np.minimum(1, t / 0.002)


def bells():
    """sleigh bells: many tiny bright jingles"""
    dur = 1.8; t = np.arange(int(dur * SR)) / SR
    rng = np.random.default_rng(9); x = np.zeros_like(t)
    for _ in range(46):
        st = rng.uniform(0, dur - 0.3) ** 1.2 / (dur ** 0.2); i0 = int(st * SR); m = int(0.25 * SR)
        tt = np.arange(m) / SR; f = rng.uniform(2400, 4200)
        b = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.51 * tt)) * np.exp(-tt * 26) * rng.uniform(0.4, 1)
        x[i0:i0 + m] += b[:len(x) - i0]
    return x * np.minimum(1, (dur - t) / 0.4)


def paper():
    """scroll unrolling: crinkly filtered noise bursts"""
    dur = 0.8; t = np.arange(int(dur * SR)) / SR
    rng = np.random.default_rng(4)
    n = rng.standard_normal(len(t)); n = n - lowpass(n, 1800)
    am = np.abs(np.sin(2 * np.pi * 13 * t)) ** 3 * (0.5 + 0.5 * rng.random(len(t)) ** 4)
    return n * am * np.minimum(1, t / 0.05) * np.exp(-t * 2.5)


def pop():
    """firework: thump + crackle tail"""
    dur = 1.6; t = np.arange(int(dur * SR)) / SR
    rng = np.random.default_rng(13)
    b = np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 0.2], [90, 40])) / SR) * np.exp(-t * 10)
    c = np.zeros_like(t)
    for _ in range(70):
        i0 = int(rng.uniform(0.15, 1.4) * SR); m = 120
        c[i0:i0 + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / 25) * rng.uniform(0.2, 0.8)
    return b + 0.6 * lowpass(rng.standard_normal(len(t)), 2500) * np.exp(-t * 14) + 0.5 * c


def chime():
    """magic sparkle for the gift box"""
    dur = 1.4; t = np.arange(int(dur * SR)) / SR; x = np.zeros_like(t)
    for i, f0 in enumerate([1568, 1976, 2349, 3136]):
        st = i * 0.07; tt = np.clip(t - st, 0, None)
        x += (t >= st) * np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 4)
    return x


if __name__ == '__main__':
    save('slam', slam())
    save('clank', clank())
    save('growl_big', growl(1.05, [70, 95, 150, 175, 120, 85, 60, 55], seed=3, bubbles=10))
    save('growl_small', growl(0.32, [120, 160, 110], seed=7, bubbles=4, rough=1.3))
    save('blorp', growl(0.22, [180, 110, 70], seed=11, bubbles=3, rough=0.5))
    save('ding', ding())
    save('thud', thud())
    save('bells', bells())
    save('paper', paper())
    save('pop', pop())
    save('chime', chime())
    print('ok')
