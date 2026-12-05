"""Build Riftline's local sound bank (public/audio/local.mp3) and src/audio/local-bank.js.

The sounds that belong to one spot of an arena rather than to the whole place (src/audio/local.js):
  loops     - steady sounds of objects, heard only near them: bees humming round a hive, a babbling brook, a brazier's
              fire, a bubbling
              lava crag, water lapping at a bog pool, wind whistling through a glass spire, the ticking of an orrery,
              the soft singing of a star monolith, the hiss of skates on ice
  one-shots - what the Lantern Keeper's own feet and fights do to the place: splashes, wading, plops

Sources (all CC0 1.0 Universal, OpenGameArt.org); download them into --src (default /tmp/riftline-local):
  splash/*.ogg (splash_*, slime_*, loop_water_*, loop_bubbles_*)  40 CC0 water / splash / slime SFX
                                                                  opengameart.org/content/40-cc0-water-splash-slime-sfx
  fire.wav                                                        Fireplace Sound Loop
                                                                  opengameart.org/content/fireplace-sound-loop
  wind4.wav                                                       wind1   opengameart.org/content/wind1
  ticking_clock.wav                                               Ticking clock   opengameart.org/content/ticking-clock
The beehive's hum, the monolith's song and the ice skate hiss are synthesised here (no recording).
"""
import argparse
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
GAP_S = 0.06
PAD_S = 0.04

# (id, file or synth, length_s, target_rms, ffmpeg filter)
LOOPS = [
    ("bees", "synth:bees", 8.0, 0.09, None),
    ("brook", "splash/loop_water_03.ogg", 6.0, 0.09, "highpass=f=240,lowpass=f=6800"),
    ("flame", "fire.wav", 7.0, 0.11, "highpass=f=180,lowpass=f=7000"),
    ("lava", "splash/loop_bubbles_02.ogg", 6.0, 0.11, "asetrate=44100*0.55,aresample=44100,lowpass=f=1400,highpass=f=50"),
    ("water", "splash/loop_water_02.ogg", 6.0, 0.1, "highpass=f=90,lowpass=f=5200"),
    ("bubbles", "splash/loop_bubbles_1.ogg", 4.0, 0.08, "highpass=f=260,lowpass=f=5000"),
    ("whistle", "wind4.wav", 8.0, 0.1, "bandpass=f=1150:width_type=q:w=2.2,bandpass=f=1150:width_type=q:w=2.2"),
    ("tick", "ticking_clock.wav", 6.0, 0.08, "highpass=f=400,lowpass=f=6500"),
    ("choir", "synth:choir", 8.0, 0.08, None),
    ("slide", "synth:slide", 4.0, 0.08, None),
]

# (id, file, target_rms, ffmpeg filter)
SHOTS = [
    ("splash1", "splash/splash_04.ogg", 0.16, "highpass=f=90"),
    ("splash2", "splash/splash_08.ogg", 0.16, "highpass=f=90"),
    ("splash3", "splash/splash_07.ogg", 0.15, "highpass=f=90"),
    ("wade1", "splash/splash_06.ogg", 0.12, "highpass=f=140,lowpass=f=6500"),
    ("wade2", "splash/splash_10.ogg", 0.12, "highpass=f=140,lowpass=f=6500"),
    ("wade3", "splash/splash_15.ogg", 0.12, "highpass=f=140,lowpass=f=6500"),
    ("wade4", "splash/splash_09.ogg", 0.12, "highpass=f=140,lowpass=f=6500"),
    ("plop", "splash/bubble_02.ogg", 0.12, "highpass=f=200"),
]


def load(path, af):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    raw = subprocess.check_output(cmd + ["-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"])
    return np.frombuffer(raw, np.float32).astype(np.float64)


def synth(kind, length, src):
    n = int(length * RATE)
    t = np.arange(n) / RATE
    rng = np.random.default_rng(7)
    if kind == "bees":
        # a beehive: a soft low drone of the hive under a handful of bees, each a buzzing wing tone (about 190-250 Hz
        # with its harmonics) that drifts in pitch and level as it circles near and away. Every bee's motion is
        # periodic in the loop length, so the loop is seamless.
        out = np.zeros(n)
        drone = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(118, 1, 0), (236, 0.4, 1.1), (354, 0.15, 2)])
        out += drone * 0.22 * (0.85 + 0.15 * np.sin(2 * np.pi * (1 / length) * 3 * t))
        for k in range(7):
            base = rng.uniform(188, 252)
            orbit = rng.integers(1, 4) / length
            ph = rng.uniform(0, 2 * np.pi)
            f = base * (1 + 0.035 * np.sin(2 * np.pi * orbit * t + ph))
            phase = 2 * np.pi * np.cumsum(f) / RATE
            # a buzz: a few harmonics with a little wing-beat roughness
            tone = sum(np.sin(h * phase) / h**1.2 for h in range(1, 7))
            tone *= 1 + 0.25 * np.sin(phase * 0.5)
            near = 0.5 + 0.5 * np.sin(2 * np.pi * orbit * t + ph + 1.3)
            out += tone * (0.15 + 0.85 * near**2) * rng.uniform(0.5, 1)
        # soft, warm: roll off the top so it hums instead of rasps
        spec = np.fft.rfft(out)
        freqs = np.fft.rfftfreq(n, 1 / RATE)
        spec /= 1 + (freqs / 1400) ** 2
        return np.fft.irfft(spec, n)
    if kind == "choir":
        # a star monolith sings: a soft C#3 fifth and octave, each partial a slowly beating pair, with some air
        out = np.zeros(n)
        for f, a in [(138.5, 1), (207.75, 0.6), (277.0, 0.45), (415.5, 0.18), (554.0, 0.12)]:
            out += a * (np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f + 0.25) * t + 1.3)) / 2
        out *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.25 * t)
        air = rng.normal(0, 1, n)
        spec = np.fft.rfft(air)
        freqs = np.fft.rfftfreq(n, 1 / RATE)
        spec *= np.exp(-(((freqs - 1800) / 900) ** 2))
        return out + np.fft.irfft(spec, n) * 0.6
    if kind == "slide":
        # skates on ice: a bright hiss that sways like long strokes (periodic in the loop, so it is seamless)
        noise = rng.normal(0, 1, n)
        spec = np.fft.rfft(noise)
        freqs = np.fft.rfftfreq(n, 1 / RATE)
        spec *= np.exp(-(((freqs - 4200) / 1700) ** 2)) + 0.25 * np.exp(-(((freqs - 1500) / 600) ** 2))
        hiss = np.fft.irfft(spec, n)
        return hiss * (0.55 + 0.45 * np.sin(2 * np.pi * 1.0 * t) ** 2)
    raise ValueError(kind)


def seamless(x, length, target_rms, crossfade=True):
    n = int(length * RATE)
    xf = int(min(1.2, length * 0.2) * RATE) if crossfade else 0
    while len(x) < n + xf:
        x = np.concatenate([x, x])
    body = x[:n].copy()
    if xf:
        tail = x[n : n + xf]
        w = np.arange(xf) / xf
        body[:xf] = body[:xf] * np.sqrt(w) + tail * np.sqrt(1 - w)
    body -= body.mean()
    gain = target_rms / (np.sqrt(np.mean(body**2)) or 1e-6)
    peak = np.abs(body).max() * gain
    if peak > 0.85:
        gain *= 0.85 / peak
    body *= gain
    pad = int(PAD_S * RATE)
    return np.concatenate([body[-pad:], body, body[:pad]]), pad


def shot(x, target_rms):
    env = np.abs(x) > np.abs(x).max() * 0.02
    idx = np.nonzero(env)[0]
    x = x[max(0, idx[0] - 100) : idx[-1] + 400].copy()
    fade = min(len(x) // 6, int(0.03 * RATE))
    x[:40] *= np.linspace(0, 1, 40)
    x[-fade:] *= np.linspace(1, 0, fade)
    gain = target_rms / (np.sqrt(np.mean(x**2)) or 1e-6)
    if np.abs(x).max() * gain > 0.8:
        gain = 0.8 / np.abs(x).max()
    return x * gain


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default="/tmp/riftline-local")
    src = Path(parser.parse_args().src)
    bank = [np.zeros(int(0.04 * RATE))]
    pos = len(bank[0])
    gap = np.zeros(int(GAP_S * RATE))
    loops, shots = {}, {}
    for lid, fname, length, rms, af in LOOPS:
        synthetic = fname.startswith("synth:")
        raw = synth(fname[6:], length, src) if synthetic else load(src / fname, af)
        # synthesised loops are periodic already; recordings are crossfaded end into start
        pcm, pad = seamless(raw, length, rms, crossfade=not synthetic or fname == "synth:hum")
        loops[lid] = (round((pos + pad) / RATE, 5), round((len(pcm) - 2 * pad) / RATE, 5))
        bank += [pcm, gap]
        pos += len(pcm) + len(gap)
    for sid, fname, rms, af in SHOTS:
        pcm = shot(load(src / fname, af), rms)
        shots[sid] = (round(pos / RATE, 5), round(len(pcm) / RATE, 5))
        bank += [pcm, gap]
        pos += len(pcm) + len(gap)
    data = np.clip(np.concatenate(bank), -1, 1)
    out = ROOT / "public/audio/local.mp3"
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        with wave.open(str(tmp_wav), "wb") as w:
            w.setparams((1, 2, RATE, len(data), "NONE", "not compressed"))
            w.writeframes((data * 32767).astype("<i2").tobytes())
        subprocess.check_call(
            ["ffmpeg", "-v", "error", "-y", "-i", str(tmp_wav), "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(out)]
        )
    finally:
        tmp_wav.unlink(missing_ok=True)
    lines = ["// Generated by tools/build-local.py from CC0 OpenGameArt recordings (see public/audio/SOURCES.md).", "export const LOCAL_LOOPS = {"]
    for lid, (s, d) in loops.items():
        lines.append(f"  {lid}: {{ start: {s}, duration: {d} }},")
    lines += ["};", "export const LOCAL_SHOTS = {"]
    for sid, (s, d) in shots.items():
        lines.append(f"  {sid}: {{ start: {s}, duration: {d} }},")
    lines += ["};", ""]
    (ROOT / "src/audio/local-bank.js").write_text("\n".join(lines), encoding="utf-8")
    print(f"Built {out} ({out.stat().st_size:,} B, {len(data) / RATE:.1f}s): {len(loops)} loops, {len(shots)} one-shots")


if __name__ == "__main__":
    main()
