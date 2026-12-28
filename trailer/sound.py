"""Soundtrack for the trailer, made from scratch. The feed gets loud and stops dead, X shouts until a finger goes up, then six busy layers leave one by one."""
import sys, wave
import numpy as np

SR, LEN, BEAT, START = 48000, 36.4, 0.55, 19.05
N = int(SR * LEN)
rng = np.random.default_rng(7)
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)
STEPS = dict(ads=20.1, grok=20.65, bait=21.2, news=21.75, menu=22.3, numbers=22.85)
FEED, BACK, SHOUT, HUSH, NAME = 3.8, 7.7, 10.3, 12.8, 14.6  # as in trailer.js
PAGE, PICK, UP, LEFT, DAY, NIGHT, END = 17.2, 19.0, 24.8, 26.5, 28.9, 31.1, 33.0


def track():
    return np.zeros((N, 2))


def put(tr, t, sound, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i < 0:
        return
    s = sound[: N - i] * gain
    tr[i : i + len(s), 0] += s * np.sqrt((1 - pan) / 2)
    tr[i : i + len(s), 1] += s * np.sqrt((1 + pan) / 2)


def env(d, attack=0.004, decay=6.0):
    t = np.arange(int(d * SR)) / SR
    return t, np.minimum(t / attack, 1) * np.exp(-t * decay) * np.minimum((d - t) / 0.01, 1).clip(0)


def tone(f, d, partials=(1,), attack=0.004, decay=6.0):
    t, e = env(d, attack, decay)
    return sum(a * np.sin(2 * np.pi * f * (k + 1) * t) for k, a in enumerate(partials)) * e


def key(midi, d=2.4, decay=2.2):  # soft felt piano
    t, _ = env(d)
    f = hz(midi)
    s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * decay * (0.7 + 0.5 * k)) for k, a in ((1, 1), (2, 0.35), (3, 0.12), (4, 0.05)))
    return s * np.minimum(t / 0.012, 1) * np.minimum((d - t) / 0.05, 1).clip(0)


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X = np.fft.rfft(x, axis=0)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)


def leave(tr, when, fade=0.35):
    t = np.arange(N) / SR
    return tr * (0.5 + 0.5 * np.cos(np.pi * np.clip((t - when) / fade, 0, 1)))[:, None]


# The noise plays three times: under the racing feed, under the shouting, and once the page is open.
beats = np.concatenate([np.arange(SHOUT - 12 * BEAT, HUSH - 0.1, BEAT), np.arange(START, 23.4, BEAT)])
layers = {k: track() for k in STEPS}
chords = [(57, 60, 64, 67), (53, 57, 60, 64), (60, 64, 67, 71), (55, 59, 62, 66)]  # Am7 F C G, all too fast
for i, b in enumerate(beats):
    c = chords[(i // 2) % 4]
    # Ads: brash saw stabs.
    for off in (0, 0.75):
        put(layers["ads"], b + off * BEAT, tone(hz(c[0] + 12), 0.26, [1 / k for k in range(1, 14)], decay=9) + tone(hz(c[2] + 12) * 1.006, 0.26, [1 / k for k in range(1, 14)], decay=9), 0.17, 0.2)
    # Grok: glassy machine arpeggio.
    for k in range(8):
        put(layers["grok"], b + k * BEAT / 8, tone(hz(c[(k * 3) % 4] + 24), 0.16, (1, 0, 0.5, 0, 0.3), decay=22), 0.12, 0.7 * (-1) ** k)
    # Bait: a rubbery bass that will not stop talking.
    for k in (0, 1, 1.5, 2.5, 3):
        t, e = env(0.2, decay=13)
        put(layers["bait"], b + k * BEAT / 4, np.tanh(2.5 * np.sin(2 * np.pi * hz(c[0] - 12) * t + 3 * np.sin(2 * np.pi * hz(c[0]) * t) * np.exp(-t * 14))) * e, 0.26)
    # News: chatter.
    for k in range(6):
        d = rng.uniform(0.03, 0.09)
        put(layers["news"], b + rng.uniform(0, BEAT), band(rng.normal(size=int(d * SR)), rng.uniform(500, 1200), rng.uniform(1600, 3200)) * np.hanning(int(d * SR)), 0.4, rng.uniform(-0.9, 0.9))
    # Menu: hats.
    for k in range(4):
        t, e = env(0.06, 0.001, 70 if k % 2 == 0 else 45)
        put(layers["menu"], b + k * BEAT / 4, band(rng.normal(size=len(t)), 7000, 15000) * e, 0.3, 0.3)
    # Numbers: kick and pings.
    t, e = env(0.3, 0.002, 11)
    put(layers["numbers"], b, np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t * 32)))) * e, 0.6)
    if i % 2:
        put(layers["numbers"], b + BEAT / 2, tone(1568, 0.3, (1, 0.3), decay=13) + np.pad(tone(2093, 0.22, (1, 0.3), decay=13), (int(0.08 * SR), 0))[: int(0.3 * SR)], 0.13, 0.6)
time = np.arange(N) / SR
rush = np.clip((time - FEED) / (BACK - FEED), 0, 1)
first = (time >= FEED) & (time < HUSH)
swell = np.where(first, 0.12 + 0.88 * rush**1.6, 1.0) * np.where(time < FEED, 0, 1)
busy = sum(leave(layers[k], STEPS[k]) for k in layers) * swell[:, None]
stop = np.clip((HUSH - time) / 0.012, 0, 1) * np.where((time > BACK) & (time < SHOUT), 0, 1) + (time > START - 0.05) * np.clip((time - START + 0.05) / 0.05, 0, 1)
busy *= stop[:, None]

# The feed speeding up: wind that rises with it.
wind = band(rng.normal(size=(N, 2)), 300, 1400) * (rush**2 * (time < BACK))[:, None]
wind += band(rng.normal(size=(N, 2)), 2500, 8000) * (rush**4 * (time < BACK))[:, None]
busy += wind * 0.9

# X shouting: a buzzing voice through two mouth shapes, one shout per mouth flap.
shout = track()
for k in range(9):
    t0 = SHOUT + k * BEAT / 2
    if t0 > HUSH - 0.15:
        break
    t = np.arange(int(0.262 * SR)) / SR
    u = t / t[-1]
    f = 175 * [1, 1.12, 0.94, 1.19, 1.05][k % 5] * (1 + 0.22 * np.sin(np.pi * u)) * (1 + 0.02 * np.sin(2 * np.pi * 31 * t))
    ph = np.cumsum(f) / SR
    buzz = 2 * (ph % 1) - 1
    mouth = np.sin(np.pi * u)
    v = band(buzz, 520, 950) + 0.8 * band(buzz, 1000, 1700) + 0.3 * band(buzz, 2300, 3400)
    put(shout, t0, np.tanh(3 * v) * mouth**0.7, 0.62)
busy += shout

# What was under it all along.
calm = track()
for start, end, notes, rise in ((NAME, 20.0, (48, 55, 60, 64, 67), 0.8), (20.0, UP + 0.4, (48, 55, 60, 64, 71), 3.0), (UP, LEFT + 0.5, (45, 52, 60, 64, 67), 0.4), (LEFT, DAY + 0.3, (48, 55, 60, 64, 67), 0.4), (DAY - 0.1, NIGHT + 0.3, (41, 53, 57, 60, 64), 0.7), (NIGHT - 0.1, END + 0.4, (43, 50, 59, 62, 69), 0.7), (END - 0.1, LEN, (48, 55, 60, 64, 67), 0.7)):
    e = np.clip((time - start) / rise, 0, 1) * np.clip((end - time) / 0.9, 0, 1)
    for j, m in enumerate(notes):
        for det, pan in ((0.998, -0.6), (1.002, 0.6)):
            s = np.sin(2 * np.pi * hz(m) * det * time + j) + 0.25 * np.sin(4 * np.pi * hz(m) * det * time)
            put(calm, 0, s * e**1.5 * (1 + 0.12 * np.sin(2 * np.pi * 0.3 * time + j)), 0.045, pan)
melody = [(0.3, 64), (0.9, 67), (2.2, 71), (2.9, 69), (BACK + 0.06, 45), (BACK + 0.5, 57), (BACK + 1.1, 56),
          (NAME + 0.05, 72), (NAME + 0.35, 76), (NAME + 0.65, 79), (NAME + 1.1, 84), (PAGE + 0.2, 67), (PAGE + 0.8, 72), (PICK + 0.05, 79),
          (23.4, 76), (23.95, 72), (UP, 81), (UP + 0.22, 76), (LEFT, 72), (LEFT + 0.2, 76), (LEFT + 0.4, 79), (LEFT + 0.6, 84), (LEFT + 1.4, 79),
          (DAY + 0.2, 69), (DAY + 0.75, 72), (DAY + 1.4, 76), (NIGHT + 0.1, 74), (NIGHT + 0.65, 79), (NIGHT + 1.2, 71),
          (END + 0.3, 72), (END + 0.3, 64), (END + 0.6, 79), (END + 0.9, 84), (END + 1.6, 88)]
for t, m in melody:
    put(calm, t, key(m), 0.2, np.clip((m - 76) / 24, -0.8, 0.8))

fx = track()
for k in [a + i * 0.14 for a, n in ((0.3, 4), (2.2, 4), (BACK + 0.5, 4)) for i in range(n)]:  # one tick a word
    put(fx, k, tone(900, 0.03, (1, 0.4), 0.001, 130), 0.1)
# The finger goes up: a quick whoosh, a soft tap, and a long shhh.
def shh(d, attack, gain):
    t = np.arange(int(d * SR)) / SR
    n = band(rng.normal(size=len(t)), 2300, 6500) + 0.5 * band(rng.normal(size=len(t)), 3000, 4200)
    return n * np.clip(t / attack, 0, 1) ** 1.5 * np.clip((d - t) / (d * 0.6), 0, 1) ** 1.6 * gain


t = np.arange(int(0.3 * SR)) / SR
put(fx, HUSH - 0.3, band(rng.normal(size=len(t)), 500, 2400) * (t / 0.3) ** 2.5, 0.35)
put(fx, HUSH, tone(95, 0.25, (1, 0.5), 0.002, 18), 0.6)
put(fx, HUSH + 0.1, shh(1.25, 0.09, 0.42), 1)
for t in STEPS.values():
    put(fx, t - 0.03, tone(hz(84), 0.09, (1, 0.4), 0.001, 50), 0.14)
for t in (PICK, LEFT - 0.15):  # the two clicks
    put(fx, t, tone(620, 0.05, (1, 0.5), 0.001, 90), 0.4)
for k in range(5):  # the last seconds of the countdown
    put(fx, UP - 1.45 + k * 0.29, tone(1250, 0.04, (1, 0.4), 0.001, 90), 0.12 + 0.03 * k)
put(fx, UP + 0.05, shh(0.7, 0.07, 0.2), 1)
for k in range(12):  # the day runs by
    put(fx, DAY + 0.8 + k * 0.1, tone(1400, 0.03, (1, 0.4), 0.001, 120), 0.07, 0.4 * (-1) ** k)
put(fx, NIGHT, tone(hz(84), 0.5, (1, 0.3), 0.002, 9) + tone(hz(79), 0.5, (1, 0.3), 0.002, 9), 0.1)
put(fx, END + 0.32, tone(110, 0.35, (1, 0.4), 0.002, 14), 0.35)
put(fx, END + 2.2, shh(0.5, 0.06, 0.12), 1)

# A room for the calm parts.
d = int(2.4 * SR)
ir = rng.normal(size=(d, 2)) * np.exp(-np.arange(d) / SR * 2.6)[:, None]
ir = band(ir, 200, 5200)
ir /= np.sqrt((ir**2).sum(0))
wet = calm + fx * 1.4 + busy * 0.05
n = N + d
room = np.fft.irfft(np.fft.rfft(wet, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:N]

mix = busy * 1.15 + calm * 0.62 + fx * 0.8 + room * 0.26
mix = np.tanh(mix * 1.1)
mix *= 0.75 / np.abs(mix).max()
mix *= (np.minimum(time / 0.05, 1) * np.clip((LEN - time) / 1.0, 0, 1))[:, None]
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
