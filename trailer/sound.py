"""Soundtrack for the trailer: python3 trailer/sound.py out.wav

Two songs and some effects from Epidemic Sound. A busy one for the feed that loses a layer with everything Xhale hides,
and a calm one that was waiting under it. The files are licensed, so they stay out of the repo: put them in trailer/sounds
under the names Epidemic Sound gives them. README.md lists them.
"""
import glob, os, subprocess, sys, wave
import numpy as np

SR, LEN = 48000, 33.75
N = int(SR * LEN)
rng = np.random.default_rng(7)
time = np.arange(N) / SR
FEED, SHOUT, HUSH, NAME = 3.8, 7.7, 10.2, 12.0  # as in trailer.js. The video begins at FEED
PAGE, UP, BREATHE, LEFT, DAY, NIGHT, END = 14.6, 18.5, 19.9, 23.65, 26, 28.15, 30
EXHALE, REST = BREATHE + 1.75, END + 1.35

BUSY, BUSY_BAR, BUSY_BEAT = "Trick Shot Trap", 51.07, 60 / 131  # where a bar starts, and how long a beat is
CALM, CALM_BAR = "A Little More Shine to That", 4 * 60 / 72
NOISE = PAGE + 0.1  # the page comes in loud, and two beats later it starts to lose its layers
STEPS = [NOISE + BUSY_BEAT * (2 + 0.75 * k) for k in range(6)]  # ads, Grok, bait, news, menu, numbers
QUIET = END - 15 * CALM_BAR / 4  # the calm song is back once the last layer has gone, on a beat, and ends on the logo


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

# The feed. It starts far away and comes closer the longer it goes on, until X is shouting. It lands on the first beat of that.
loud = track()
for stem in STEMS:
    busy(loud, stem, SHOUT - 12 * BUSY_BEAT, SHOUT - 4 * BUSY_BEAT, (0, 8), 0)  # it opens the video, so it has to be heard
    busy(loud, stem, SHOUT - 4 * BUSY_BEAT, SHOUT, (21,), -5)
loud *= np.clip((time - FEED) / 0.02, 0, 1)[:, None]
near = 0.7 + 0.3 * np.clip((time - FEED) / (SHOUT - FEED), 0, 1)[:, None]
loud = band(loud, 20, 420) * (1 - near**2) * 1.3 + loud * near**1.7
# X shouting: the part of the song with all the bass.
for stem in STEMS:
    busy(loud, stem, SHOUT, HUSH, (21, 13), -6)

# The page, as loud as that until Xhale takes it apart.
gone = lambda x, when: x * (0.5 + 0.5 * np.cos(np.pi * np.clip((time - when) / 0.12, 0, 1)))[:, None]
layer = {}
for stem in STEMS:
    layer[stem] = track()
    busy(layer[stem], stem, NOISE, QUIET, (21, 17), -5)
drums = layer["DRUMS"]
kick = band(drums, 20, 170)
voices = track()
put(voices, NOISE, edges(load("Cartoon, Vocal, Cartoon Character, Voice, Male, Gibberish, Whacky"), 0.02), -7)
crowd = track()
put(crowd, NOISE, edges(load("Crowds, Angry, Teens, Large, Riot, Protest 02", 20, 5), 0.2), -4)
for part, when in zip((layer["MELODY"], voices, layer["BASS"], crowd + layer["INSTRUMENTS"], drums - kick, kick), STEPS):
    loud += gone(part, when)

# What was under it all along. The whole song once there is a name, its own ending on the logo.
soft = track()
for stem, db in zip(STEMS, (6, 1, 9, 7)):
    put(soft, NAME, calm(stem, 11.30, NOISE - NAME), db)
    put(soft, QUIET, calm(stem, 101.30 - 15 * CALM_BAR / 4, LEN - QUIET), db)
# It holds its breath while the time is up, and at night it is in the next room.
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

put(fx, at_peak(FEED, rush), rush, -7)  # straight into it
# The clock runs on the beat, then twice as fast.
second = effect("Clocks, Tick, Antique Desk Clock, Ticking Fast", 0, 0.09, 0.02)
t = SHOUT - 8 * BUSY_BEAT
while t < SHOUT - 0.05:
    late = t > SHOUT - 4.1 * BUSY_BEAT
    put(fx, t, second, -11 + 5 * (t - FEED) / (SHOUT - FEED), 0.25 if round((SHOUT - t) / BUSY_BEAT * 4) % 2 else -0.25)
    t += BUSY_BEAT / (4 if late else 2)
# Every half turn, some of the posts pass right in front of him. The turns are as in trailer.js.
u = np.linspace(0, 1, 4000)
turned = 0.35 * u + 3.6 * u**3.4
for k in range(1, int(turned[-1] * 2) + 1):
    when = FEED + np.interp(k / 2, turned, u) * (SHOUT - FEED)
    put(fx, at_peak(when, flyby), past(flyby, 0.25), -13 + 0.7 * k)
# Notifications, faster and faster.
t, i = FEED + 0.35, 0
while t < SHOUT - 0.05:
    u = (t - FEED) / (SHOUT - FEED)
    put(fx, t, notes[i % 3], -19 + 7 * u, rng.uniform(-0.8, 0.8))
    t, i = t + 0.62 * (1 - u) ** 1.3 + 0.055, i + 1
riser = effect("Designed, Riser, Short, Fast, Build Up, Suspenseful", 0, 2.6)
put(fx, SHOUT - 2.6, riser, -8)
fx *= np.clip((SHOUT - time) / 0.004, 0, 1)[:, None]  # and it all stops for this
# Everybody at once, until the finger goes up.
put(fx, SHOUT, effect("Cartoon, Vocal, Cartoon Character, Voice, Male, Gibberish, Whacky", 0.08, HUSH - SHOUT - 0.13), 0)
put(fx, SHOUT, effect("Crowds, Angry, Teens, Large, Riot, Protest 02", 30, HUSH - SHOUT), -3)
put(fx, SHOUT, boom[: int((HUSH - SHOUT) * SR)], -3)
put(fx, at_peak(HUSH - 0.02, swish), swish, -8)
put(fx, HUSH + 0.1, shh, -5)
# Breathe in, and out on the name.
put(fx, NAME - 0.74, effect("Human, Breath, Female 01, Inhale, Exhale, Varied Intensity & Pattern 02", 0, 0.68, 0.06), -15)
put(fx, NAME, thud, -10)
put(fx, NAME + 0.6, breath, -10)
put(fx, at_peak(PAGE + 0.1, whoosh), whoosh, -20)
for t in STEPS:
    put(fx, t, pop, -10, -0.2)
for k in range(5):  # the last seconds of the countdown
    put(fx, UP - 1.45 + k * 0.29, tick, -16 + 1.5 * k, 0.3)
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
mix, time = mix[int(FEED * SR):], time[int(FEED * SR):]
mix *= (np.clip((time - FEED) / 0.03, 0, 1) * np.clip((LEN - time) / 0.8, 0, 1))[:, None]
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
