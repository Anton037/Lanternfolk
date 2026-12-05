"""Build Riftline's layered biome soundscape bank (public/audio/soundscape.mp3) and src/audio/soundscape-bank.js.

Each biome gets several long seamless loops that play together with different lengths, so the pattern of the
room only repeats after minutes instead of every few seconds:
  base    - the air of the place (always on)
  detail  - a second texture that grows as a biome's seven waves go on (wind picking up toward the Guardian)
  early   - an optional morning layer (birdsong) that fades out over the biome's waves
  weather - the Guardian's phase 2/3 weather (rain, blizzard, volcano roar, bubbling spores, sand gusts)
plus short soft creature voices (chirps, chitters and squishes) for the enemies.

Sources (all CC0 1.0 Universal, OpenGameArt.org); download them into --src (default /tmp/riftline-soundscape):
  park_ambience_wind.wav, park_ambience_birds.wav,  (Park Ambiences)            opengameart.org/content/park-ambiences
  park_ambience_river.wav
  storm_arwen_2022.mp3                              (Storm Arwen 2022)          opengameart.org/content/storm-arwen-2022
  swamp.ogg                                         (Swamp Environment Audio)   opengameart.org/content/swamp-environment-audio
  amb_morning.wav                                   (Morning Sounds, loop)      opengameart.org/content/amb-morning-sounds-perfect-loop
  amb_rain_loop_1.wav                               (Rain Loop 1)               opengameart.org/content/amb-rain-loop-1
  fire.wav                                          (Fireplace Sound Loop)      opengameart.org/content/fireplace-sound-loop
  wind1.wav ... wind5.wav                           (wind1)                     opengameart.org/content/wind1
  dungeon_ambient_1.ogg                             (Loopable Dungeon Ambience) opengameart.org/content/loopable-dungeon-ambience
  atmo.mp3                                          (Dripping Water Loop)       opengameart.org/content/dripping-water-loop
  crickets-oneloop.mp3                              (Crickets, loopable)        opengameart.org/content/crickets-ambient-noise-loopable
  water_boiling.ogg                                 (30 CC0 SFX Loops)          opengameart.org/content/30-cc0-sfx-loops
  cute_*, bug_*, burble_*, slime_*.ogg              (80 CC0 Creature SFX 1+2)   opengameart.org/content/80-cc0-creature-sfx
"""
import argparse
import subprocess
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
GAP_S = 0.06
PAD_S = 0.04

# (biome, layer, file, length_s, target_rms, ffmpeg filter, preferred start or None for the calmest window)
LOOPS = [
    # Blossom Meadow: a soft orchard breeze, a little brook that grows as the waves go on, morning birdsong and the
    # Guardian's spring shower
    ("blossomMeadow", "base", "park_ambience_wind.wav", 17, 0.1, "highpass=f=90,lowpass=f=3200", None),
    ("blossomMeadow", "detail", "park_ambience_river.wav", 11, 0.09, "highpass=f=160,lowpass=f=5200", None),
    ("blossomMeadow", "early", "park_ambience_birds.wav", 10, 0.1, "highpass=f=900,lowpass=f=7500", None),
    ("blossomMeadow", "weather", "amb_rain_loop_1.wav", 9, 0.11, "highpass=f=220,lowpass=f=6500", None),
    ("snowRidge", "base", "wind3.wav", 17, 0.11, "highpass=f=90,lowpass=f=2400", None),
    ("snowRidge", "detail", "wind5.wav", 11, 0.1, "highpass=f=380,lowpass=f=3600", None),
    ("snowRidge", "weather", "storm_arwen_2022.mp3", 9, 0.13, "highpass=f=160,lowpass=f=4200", 95.0),
    ("mossBog", "base", "swamp.ogg", 17, 0.1, "highpass=f=70,lowpass=f=5200", 55.0),
    ("mossBog", "detail", "crickets-oneloop.mp3", 11, 0.08, "highpass=f=1500,lowpass=f=7200", None),
    ("mossBog", "early", "amb_morning.wav", 10, 0.1, "highpass=f=500,lowpass=f=7200", None),
    ("mossBog", "weather", "water_boiling.ogg", 4.2, 0.1, "highpass=f=120,lowpass=f=2600", 0.1),
    ("emberHill", "base", "fire.wav", 17, 0.11, "highpass=f=55,lowpass=f=3200", None),
    ("emberHill", "detail", "water_boiling.ogg", 4.2, 0.1, "asetrate=44100*0.62,aresample=44100,lowpass=f=900", 0.1),
    ("emberHill", "weather", "storm_arwen_2022.mp3", 9, 0.13, "lowpass=f=420,highpass=f=35", 30.0),
    ("sunDunes", "base", "wind1.wav", 17, 0.11, "highpass=f=80,lowpass=f=2200", None),
    ("sunDunes", "detail", "wind4.wav", 11, 0.09, "highpass=f=1400,lowpass=f=6500", None),
    ("sunDunes", "weather", "wind2.wav", 9, 0.13, "highpass=f=600,lowpass=f=7000", None),
    ("starHall", "base", "dungeon_ambient_1.ogg", 17, 0.1, "highpass=f=45,lowpass=f=2600", None),
    ("starHall", "detail", "atmo.mp3", 11, 0.09, "highpass=f=200,lowpass=f=6000", None),
]

# (id, file, target_rms, ffmpeg filter): soft enemy voices, trimmed and faded
VOICES = [
    ("cute1", "cute_01.ogg", 0.1, "highpass=f=200"),
    ("cute2", "cute_02.ogg", 0.1, "highpass=f=200"),
    ("cute3", "cute_05.ogg", 0.1, "highpass=f=200"),
    ("cute4", "cute_06.ogg", 0.1, "highpass=f=200"),
    ("cute5", "cute_08.ogg", 0.1, "highpass=f=200"),
    ("cute6", "cute_09.ogg", 0.1, "highpass=f=200"),
    ("bug1", "bug_01.ogg", 0.08, "highpass=f=400,lowpass=f=6000"),
    ("bug2", "bug_04.ogg", 0.08, "highpass=f=400,lowpass=f=6000"),
    ("bug3", "bug_10.ogg", 0.08, "highpass=f=400,lowpass=f=6000"),
    ("bug4", "bug_13.ogg", 0.08, "highpass=f=400,lowpass=f=6000"),
    ("squish1", "slime_02.ogg", 0.09, "highpass=f=120,lowpass=f=5000"),
    ("squish2", "slime_07.ogg", 0.09, "highpass=f=120,lowpass=f=5000"),
    ("squish3", "slime_08.ogg", 0.09, "highpass=f=120,lowpass=f=5000"),
    ("squish4", "burble_01.ogg", 0.09, "highpass=f=120,lowpass=f=5000"),
]


def load(path, af):
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(path), "-af", af, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    )
    return np.frombuffer(raw, np.float32).astype(np.float64)


def calmest_start(x, length):
    """The start of the steadiest window: least loudness swing, no sudden spikes (thunder, clatter)."""
    hop = RATE // 4
    n = len(x) // hop
    db = np.array([10 * np.log10(np.mean(x[i * hop : (i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    win = int(length * 4) + 4
    best, best_score = 0, 1e9
    for i in range(0, max(1, n - win)):
        seg = db[i : i + win]
        score = np.std(seg) + 0.35 * max(0.0, seg.max() - np.median(seg) - 6)
        if score < best_score:
            best, best_score = i, score
    return best * hop


def seamless(x, start, length, target_rms):
    n = int(length * RATE)
    xf = int(min(1.2, length * 0.2) * RATE)
    if start is None:
        start = calmest_start(x, length + 1.5)
    else:
        start = int(start * RATE)
    while len(x) < start + n + xf:
        x = np.concatenate([x, x])
    body = x[start : start + n].copy()
    tail = x[start + n : start + n + xf]
    t = np.arange(xf) / xf
    body[:xf] = body[:xf] * np.sqrt(t) + tail * np.sqrt(1 - t)
    gain = target_rms / (np.sqrt(np.mean(body**2)) or 1e-6)
    peak = np.abs(body).max() * gain
    if peak > 0.85:
        gain *= 0.85 / peak
    body *= gain
    pad = int(PAD_S * RATE)
    return np.concatenate([body[-pad:], body, body[:pad]]), pad


def voice(x, target_rms):
    # trim silence, short fades, level match
    env = np.abs(x) > np.abs(x).max() * 0.02
    idx = np.nonzero(env)[0]
    x = x[max(0, idx[0] - 200) : idx[-1] + 400].copy()
    fade = min(len(x) // 6, int(0.03 * RATE))
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    gain = target_rms / (np.sqrt(np.mean(x**2)) or 1e-6)
    if np.abs(x).max() * gain > 0.8:
        gain = 0.8 / np.abs(x).max()
    return x * gain


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default="/tmp/riftline-soundscape")
    src = Path(parser.parse_args().src)
    bank = [np.zeros(int(0.04 * RATE))]
    pos = len(bank[0])
    loops, voices = {}, {}
    gap = np.zeros(int(GAP_S * RATE))
    for biome, layer, fname, length, rms, af, start in LOOPS:
        pcm, pad = seamless(load(src / fname, af), start, length, rms)
        loops.setdefault(biome, {})[layer] = (round((pos + pad) / RATE, 5), round((len(pcm) - 2 * pad) / RATE, 5))
        bank += [pcm, gap]
        pos += len(pcm) + len(gap)
    for vid, fname, rms, af in VOICES:
        pcm = voice(load(src / fname, af), rms)
        voices[vid] = (round(pos / RATE, 5), round(len(pcm) / RATE, 5))
        bank += [pcm, gap]
        pos += len(pcm) + len(gap)
    data = np.clip(np.concatenate(bank), -1, 1)
    out = ROOT / "public/audio/soundscape.mp3"
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        import wave

        with wave.open(str(tmp_wav), "wb") as w:
            w.setparams((1, 2, RATE, len(data), "NONE", "not compressed"))
            w.writeframes((data * 32767).astype("<i2").tobytes())
        subprocess.check_call(
            ["ffmpeg", "-v", "error", "-y", "-i", str(tmp_wav), "-c:a", "libmp3lame", "-b:a", "48k", "-ac", "1", str(out)]
        )
    finally:
        tmp_wav.unlink(missing_ok=True)
    lines = ["// Generated by tools/build-soundscape.py from CC0 OpenGameArt recordings (see public/audio/SOURCES.md).", "export const SCAPE_LOOPS = {"]
    for biome, layers in loops.items():
        inner = ", ".join(f"{k}: {{ start: {s}, duration: {d} }}" for k, (s, d) in layers.items())
        lines.append(f"  {biome}: {{ {inner} }},")
    lines += ["};", "export const SCAPE_VOICES = {"]
    for vid, (s, d) in voices.items():
        lines.append(f"  {vid}: {{ start: {s}, duration: {d} }},")
    lines += ["};", ""]
    # run `npx prettier --write src/audio/soundscape-bank.js` afterwards (the repo formats generated JS too)
    (ROOT / "src/audio/soundscape-bank.js").write_text("\n".join(lines), encoding="utf-8")
    print(f"Built {out} ({out.stat().st_size:,} B, {len(data) / RATE:.1f}s): {sum(len(v) for v in loops.values())} loops, {len(voices)} voices")


if __name__ == "__main__":
    main()
