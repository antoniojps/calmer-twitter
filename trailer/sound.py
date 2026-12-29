"""Soundtrack for the trailer: python3 trailer/sound.py out.wav

Two songs and some effects from Epidemic Sound. A busy one while X is a lot, and a calm one from the moment Xhale has a
name. The files are licensed, so they stay out of the repo: put them in trailer/sounds under the names Epidemic Sound
gives them. README.md lists them.
"""
import glob, os, subprocess, sys, wave
import numpy as np

SR, LEN = 48000, 33.75
N = int(SR * LEN)
rng = np.random.default_rng(7)
time = np.arange(N) / SR
START, HUSH, NAME = 3.8, 10.2, 12.0  # as in trailer.js. The video begins at START
PAGE, UP, BREATHE, LEFT, DAY, NIGHT, END = 14.6, 18.33, 19.9, 23.65, 26, 28.15, 30
EXHALE, REST = BREATHE + 1.75, END + 1.35

BUSY, BUSY_BAR, BUSY_BEAT = "Trick Shot Trap", 51.07, 60 / 131  # where a bar starts, and how long a beat is
AGAIN = HUSH - 2 * BUSY_BEAT
FEED = AGAIN - 8 * BUSY_BEAT
CALM, CALM_BAR = "A Little More Shine to That", 4 * 60 / 72
CALM_BEAT = CALM_BAR / 4
SONG = END - 21 * CALM_BEAT  # comes in on a beat, together with the name
STEPS = [END - (17.5 - k / 2) * CALM_BEAT for k in range(6)]  # ads, Grok, bait, news, menu, numbers


def load(name, start=0.0, length=None):
    found = glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sounds", f"ES_{glob.escape(name)} - *"))
    if not found:
        sys.exit(f"Missing trailer/sounds/ES_{name} - ... Download it from Epidemic Sound, see README.md.")
    cut = ["-ss", str(start)] + (["-t", str(length)] if length else [])
    raw = subprocess.run(["ffmpeg", "-v", "error", *cut, "-i", found[0], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


def track():
    return np.zeros((N, 2))


def put(tr, t, sound, db=0.0, pan=0.0):
    i = int(t * SR)
    if i < 0:
        sound, i = sound[-i:], 0
    s = sound[: N - i] * 10 ** (db / 20)
    tr[i : i + len(s)] += s * [min(1, 1 - pan), min(1, 1 + pan)]


def past(sound, turn=0.5):
    """The same sound going by from left to right, in the middle when it is loudest."""
    at = np.arange(len(sound)) / SR - np.abs(sound).max(1).argmax() / SR
    side = np.clip(at / turn, -1, 1) * 0.85
    return sound.mean(1)[:, None] * np.stack([np.minimum(1, 1 - side), np.minimum(1, 1 + side)], 1)


def edges(x, fade_in=0.004, fade_out=0.01):
    t = np.arange(len(x)) / SR
    return x * (np.clip(t / fade_in, 0, 1) * np.clip((len(x) / SR - t) / fade_out, 0, 1))[:, None]


def effect(name, start=0.0, length=None, fade_out=0.01):
    """An effect with its loudest point at 0 dB, so the levels below can be compared."""
    x = edges(load(name, start, length), 0.002, fade_out)
    return x / np.abs(x).max()


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * g[:, None], len(x), axis=0)


def ramp(points):
    """A volume over time from (second, level) points."""
    return np.interp(time, *zip(*points))[:, None]


STEMS = ["DRUMS", "BASS", "MELODY", "INSTRUMENTS"]


def busy(tr, stem, t, end, bars, db):
    """Plays these bars of the busy song one after another. Every other bar of it is thin, so the full ones are picked."""
    for k, bar in enumerate(bars):
        at = t + k * 4 * BUSY_BEAT
        put(tr, at, edges(load(f"{BUSY} STEMS {stem}", BUSY_BAR + bar * 4 * BUSY_BEAT, min(4 * BUSY_BEAT + 0.01, end - at))), db)


calm = lambda stem, start, length: edges(load(f"{CALM} STEMS {stem}", start, length), 0.02, 0.25)

# X shouting: the part of the song with all the bass. One bar to begin with, and half a bar when it comes back.
loud = track()
for stem in STEMS:
    busy(loud, stem, FEED - 4 * BUSY_BEAT, FEED, (21,), -6)
# The feed. It starts far away and comes closer the longer it goes on. It lands on the first beat of X shouting again.
feed = track()
for stem in STEMS:
    busy(feed, stem, FEED, AGAIN, (0, 21), -2)
near = 0.55 + 0.45 * np.clip((time - FEED) / (AGAIN - FEED), 0, 1)[:, None]
loud += band(feed, 20, 420) * (1 - near**2) * 1.3 + feed * near**1.7
for stem in STEMS:
    busy(loud, stem, AGAIN, HUSH, (21,), -6)

# After the finger there is only calm: one take of that song from the name on, with its own ending on the logo.
soft = track()
for stem, db in zip(STEMS, (6, 1, 9, 7)):
    put(soft, SONG, calm(stem, 101.30 - (END - SONG), LEN - SONG), db)
# While the X breathes in there is only the breath. The song comes back with the air going out.
away = ramp([(0, 0), (UP - 0.05, 0), (UP + 0.1, 1), (EXHALE + 0.2, 1), (LEFT - 0.3, 0), (NIGHT - 0.1, 0), (NIGHT + 0.1, 0.85), (END - 0.2, 0.85), (END, 0), (99, 0)])
soft = soft * (1 - away) + band(soft, 20, 500) * away * 0.6
soft *= ramp([(0, 1), (BREATHE - 0.1, 1), (BREATHE + 0.4, 0.3), (EXHALE, 0.3), (LEFT - 0.3, 1), (99, 1)])

fx = track()
click = effect("Computers, Keyboard & Mouse, Mouse, Apple, Mighty Mouse, Click")
pop = effect("User Interface, Click, UI Buttons, Bubbly, Option")
tick = effect("Mechanical, Click, Tick, Slow, Loopable, Clocks 01", 0, 0.12)
chime = effect("User Interface, Alert, Tonal, Soft Confirm Chime")
shh = effect("Voices, Reaction, Shh, Male 02", fade_out=0.15)
breath = effect("Human, Breath, Female 01, Sigh, Exhale, Bored, Dissapointed, Relieved 02", 0, 0.72, 0.1)
swish = effect("Swooshes, Swish, Short, Bright, Fast, Flyby")
rush = effect("Swooshes, Whoosh, Classic, Dark, Fast 02")
flyby = effect("Swooshes, Whoosh, Classic, Dark, Fast 03")
boom = effect("Designed, Boom, Big, Deep Impact, Sub 02")
thud = effect("Designed, Boom, Bass, Boom, Distant Impact 01")
whoosh = effect("Designed, Whoosh, Medium Transition")
lamp = effect("Mechanical, Click, LED Lantern, Lamp, Switch On Or Off", 0, 0.15)
notes = [effect(f"User Interface, Alert, Notification, Message, Text 0{n}") for n in (1, 2, 3)]
at_peak = lambda t, sound: t - np.abs(sound).max(1).argmax() / SR  # so that its loudest point is on t

put(fx, at_peak(FEED, rush), rush, -7)  # into the morning
# The clock runs on the beat, then twice as fast.
second = effect("Clocks, Tick, Antique Desk Clock, Ticking Fast", 0, 0.09, 0.02)
t = AGAIN - 8 * BUSY_BEAT
while t < AGAIN - 0.05:
    late = t > AGAIN - 4.1 * BUSY_BEAT
    put(fx, t, second, -11 + 5 * (t - FEED) / (AGAIN - FEED), 0.25 if round((AGAIN - t) / BUSY_BEAT * 4) % 2 else -0.25)
    t += BUSY_BEAT / (4 if late else 2)
# Every half turn, some of the posts pass right in front of him. The turns are as in trailer.js.
u = np.linspace(0, 1, 4000)
turned = 0.35 * u + 3.6 * u**3.4
for k in range(1, int(turned[-1] * 2) + 1):
    when = FEED + np.interp(k / 2, turned, u) * (AGAIN - FEED)
    put(fx, at_peak(when, flyby), past(flyby, 0.25), -13 + 0.7 * k)
# Notifications, faster and faster.
t, i = FEED + 0.35, 0
while t < AGAIN - 0.05:
    u = (t - FEED) / (AGAIN - FEED)
    put(fx, t, notes[i % 3], -19 + 7 * u, rng.uniform(-0.8, 0.8))
    t, i = t + 0.62 * (1 - u) ** 1.3 + 0.055, i + 1
riser = effect("Designed, Riser, Short, Fast, Build Up, Suspenseful", 0, 2.6)
put(fx, AGAIN - 2.6, riser, -8)
fx *= np.clip((AGAIN - time) / 0.004, 0, 1)[:, None]  # and it all stops for this
# Everybody at once: at the start, and until the finger goes up.
for start, end, voice in ((START, FEED, 0.08), (AGAIN, HUSH, 1.2)):
    put(fx, start, effect("Cartoon, Vocal, Cartoon Character, Voice, Male, Gibberish, Whacky", voice, end - start - 0.13), 0)
    put(fx, start, effect("Crowds, Angry, Teens, Large, Riot, Protest 02", 30, end - start), -3)
    put(fx, start, boom[: int((end - start) * SR)], -3)
put(fx, at_peak(HUSH - 0.02, swish), swish, -8)
put(fx, HUSH + 0.1, shh, -5)
# Breathe in, and out on the name.
put(fx, NAME - 0.74, effect("Human, Breath, Female 01, Inhale, Exhale, Varied Intensity & Pattern 02", 0, 0.68, 0.06), -15)
put(fx, NAME, thud, -10)
put(fx, NAME + 0.6, breath, -10)
put(fx, at_peak(PAGE + 0.1, whoosh), whoosh, -20)
for t in STEPS:
    put(fx, t, pop, -17, -0.2)
for k in range(5):  # the last seconds of the countdown
    put(fx, UP - 1.45 + k * 0.29, tick, -24 + 1.5 * k, 0.3)
put(fx, UP, chime, -11)
put(fx, at_peak(BREATHE - 0.12, click), click, -7, 0.1)
# In and out with the X, close by. Later once more, on the logo.
deep = "Human, Breath, Inhale & Exhale, Close, Calm, Deep Breaths"
put(fx, BREATHE + 0.25, effect(deep, 10.95, 1.5, 0.1), -5)
put(fx, EXHALE + 0.02, effect(deep, 12.5, 1.5, 0.3), -5)
put(fx, EXHALE + 1.0, thud, -17)
put(fx, at_peak(LEFT + 0.1, flyby), past(flyby, 0.25)[:, ::-1], -11)  # and back
put(fx, at_peak(LEFT + 0.47, swish), swish, -15)  # into the terminal
put(fx, LEFT + 0.85, chime, -7)  # Claude is done
put(fx, LEFT + 1.46, effect("Computers, Keyboard & Mouse, Keyboard, Corsair, Typing, Short Phrases", 0, 0.72, 0.05), -9, -0.2)
put(fx, at_peak(DAY + 0.05, whoosh), whoosh, -21)
put(fx, NIGHT, lamp, -9)
put(fx, END + 0.1, effect(deep, 7.25, 1.2, 0.08), -13)
put(fx, REST, thud, -11)
put(fx, REST + 0.05, effect(deep, 8.45, 1.4, 0.3), -9)

mix = loud + soft + fx
if len(sys.argv) > 2:  # for listening to one part of it
    mix = {"loud": loud, "soft": soft, "fx": fx}[sys.argv[2]]
top = 0.76  # nothing goes over this, and what is under 60% of it stays as it was
knee = 0.6 * top
over = np.abs(mix) - knee
mix = np.where(over > 0, np.sign(mix) * (knee + (top - knee) * np.tanh(over / (top - knee))), mix)
mix, time = mix[int(START * SR):], time[int(START * SR):]
mix *= (np.clip((time - START) / 0.01, 0, 1) * np.clip((LEN - time) / 0.8, 0, 1))[:, None]
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
