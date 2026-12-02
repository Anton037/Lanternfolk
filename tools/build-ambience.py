"""Build Riftline's CC0 6-biome seamless ambient soundscape bank (public/audio/ambience.mp3).

Sources (all CC0 1.0 Universal, OpenGameArt.org):
  - lanternYard : rain-gutter-loop_0.mp3 (rain in a stone gutter)
  - snowRidge   : wind woosh loop.ogg    (alpine mountain wind)
  - mossBog     : crickets-oneloop.mp3   (twilight marsh crickets)
  - emberHill   : fire.wav               (hearth & forge crackling fire)
  - sunDunes    : wind1.wav              (warm desert wind)
  - starHall    : dungeon_ambient_1.ogg  (deep resonant observatory chamber air)

Outputs:
  - public/audio/ambience.mp3  (44,100 Hz mono 96 kbps MP3)
  - src/audio/ambience-bank.js (loop start/duration regions in seconds)
"""
import argparse
import math
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RATE = 44100
GAP_S = 0.08
XFADE_S = 1.0

# (biome, filename, skip_s, loop_dur_s, target_rms, ffmpeg_filter)
BIOMES = [
    ("lanternYard", "lanternYard.mp3", 4.0, 6.4, 0.16, "highpass=f=120,lowpass=f=3600"),
    ("snowRidge", "snowRidge.ogg", 0.2, 4.6, 0.16, "highpass=f=140,lowpass=f=2800"),
    ("mossBog", "mossBog.mp3", 2.0, 6.4, 0.15, "highpass=f=180,lowpass=f=5000"),
    ("emberHill", "emberHill.wav", 3.0, 6.4, 0.17, "highpass=f=70,lowpass=f=3400"),
    ("sunDunes", "sunDunes.wav", 5.0, 6.4, 0.16, "highpass=f=110,lowpass=f=2600"),
    ("starHall", "starHall.ogg", 6.0, 6.4, 0.17, "highpass=f=55,lowpass=f=2400"),
]


def load_mono(path, af):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-af", af, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    raw = subprocess.check_output(cmd)
    n = len(raw) // 4
    return list(struct.unpack(f"<{n}f", raw))


def make_seamless_loop(samples, skip_s, loop_dur_s, target_rms):
    n_loop = round(loop_dur_s * RATE)
    n_xf = round(XFADE_S * RATE)
    start = round(skip_s * RATE)
    if start + n_loop + n_xf > len(samples):
        start = max(0, len(samples) - (n_loop + n_xf))
    if len(samples) < n_loop + n_xf:
        # Repeat if clip is slightly shorter than loop + xfade
        samples = (samples * 3)[: n_loop + n_xf]
        start = 0
    body = samples[start : start + n_loop]
    tail = samples[start + n_loop : start + n_loop + n_xf]
    out = list(body)
    # Equal-power overlap-add wrap: blend tail smoothly into the start of the loop
    for i in range(n_xf):
        t = i / n_xf
        out[i] = out[i] * math.sqrt(t) + tail[i] * math.sqrt(1.0 - t)
    rms = math.sqrt(sum(x * x for x in out) / max(1, len(out))) or 1e-6
    gain = target_rms / rms
    peak = max((abs(x) for x in out), default=0.0) or 1.0
    if peak * gain > 0.78:
        gain = 0.78 / peak
    # Add tiny 0.04s wrapped pre/post margins so MP3 frame boundaries stay outside loopStart..loopEnd
    pad = round(0.04 * RATE)
    wrapped = out[-pad:] + out + out[:pad]
    return [max(-32767, min(32767, round(x * gain * 32767))) for x in wrapped], pad


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default="/tmp/riftline-ambience")
    args = parser.parse_args()
    src_dir = Path(args.src)

    bank = [0] * round(RATE * 0.04)
    clips = {}
    for biome, fname, skip_s, dur_s, rms, af in BIOMES:
        samples = load_mono(src_dir / fname, af)
        pcm, pad = make_seamless_loop(samples, skip_s, dur_s, rms)
        loop_start = round((len(bank) + pad) / RATE, 6)
        loop_dur = round((len(pcm) - 2 * pad) / RATE, 6)
        clips[biome] = {"start": loop_start, "duration": loop_dur}
        bank.extend(pcm)
        bank.extend([0] * round(RATE * GAP_S))

    out_mp3 = ROOT / "public/audio/ambience.mp3"
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        with wave.open(str(tmp_wav), "wb") as w:
            w.setparams((1, 2, RATE, len(bank), "NONE", "not compressed"))
            w.writeframes(struct.pack(f"<{len(bank)}h", *bank))
        subprocess.check_call(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-i",
                str(tmp_wav),
                "-c:a",
                "libmp3lame",
                "-b:a",
                "96k",
                "-ar",
                str(RATE),
                "-ac",
                "1",
                str(out_mp3),
            ]
        )
    finally:
        tmp_wav.unlink(missing_ok=True)

    lines = [
        "// Seamless CC0 biome ambient loop regions in public/audio/ambience.mp3.",
        "// Rebuild with tools/build-ambience.py.",
        "export const AMBIENCE_CLIPS = {",
    ]
    for biome, c in clips.items():
        lines.append(f"  {biome}: {{ start: {c['start']}, duration: {c['duration']} }},")
    lines.append("};")
    lines.append("")
    (ROOT / "src/audio/ambience-bank.js").write_text("\n".join(lines))
    print(f"Built {out_mp3} ({out_mp3.stat().st_size // 1024} KB, {len(clips)} seamless CC0 biome loops)")


if __name__ == "__main__":
    main()
