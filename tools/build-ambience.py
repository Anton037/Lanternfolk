"""Build Riftline's CC0 ambient soundscape, spatial river loop, studio string pad, and nature accent bank (public/audio/ambience.mp3).

Sources (all CC0 1.0 Universal):
  Biome room-tone loops (OpenGameArt.org):
    - lanternYard : park_ambience_wind.wav (hushed twilight courtyard air)
    - snowRidge   : wind woosh loop.ogg    (soft alpine mountain breeze)
    - mossBog     : park_ambience_wind.wav (hushed woodland marsh dusk air)
    - emberHill   : fire.wav               (warm distant forge hearth)
    - sunDunes    : wind1.wav              (gentle warm desert breeze)
    - starHall    : dungeon_ambient_1.ogg  (deep tranquil observatory chamber air)
  Spatial flowing river loop (OpenGameArt.org):
    - river       : VistulaShort.mp3       (gentle river water flowing past stone embankments)
  Studio acoustic string bed (VSCO-2-CE, Sam Gossner & Simon Dalzell):
    - cello_F2.wav + viola_D3.wav -> seamless C3+G3 (130.81 Hz root) fifth-drone loop
  Spatial wildlife & weather accents (OpenGameArt.org):
    - bird        : birds-isaiah658_0.ogg  (woodland songbird phrase)
    - frog        : croak_01_0.mp3         (marsh frog croak)
    - frogChorus  : ribbit_01.mp3          (distant frog ribbit)
    - drip        : water drops.mp3        (water droplet plop)
    - rainDrop    : water drops.mp3        (soft raindrop tap)
    - cricket     : cricketsounds090613.wav (evening cricket chirp)
    - gust        : wind woosh loop.ogg    (natural mountain/desert wind gust)

Outputs:
  - public/audio/ambience.mp3  (44,100 Hz mono 96 kbps MP3)
  - src/audio/ambience-bank.js (AMBIENCE_CLIPS, RIVER_LOOP_CLIP, MUSIC_PAD_CLIP, AMBIENCE_ACCENTS)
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
    ("lanternYard", "lanternYard.wav", 1.5, 6.4, 0.11, "highpass=f=70,lowpass=f=1450"),
    ("snowRidge", "snowRidge.ogg", 0.2, 4.6, 0.11, "highpass=f=90,lowpass=f=1550"),
    ("mossBog", "mossBog.wav", 3.0, 6.4, 0.10, "highpass=f=80,lowpass=f=1350"),
    ("emberHill", "emberHill.wav", 3.0, 6.4, 0.11, "highpass=f=65,lowpass=f=1900"),
    ("sunDunes", "sunDunes.wav", 5.0, 6.4, 0.11, "highpass=f=80,lowpass=f=1500"),
    ("starHall", "starHall.ogg", 6.0, 6.4, 0.11, "highpass=f=55,lowpass=f=1500"),
]

# Spatial perimeter river loop (filename, skip_s, loop_dur_s, target_rms, ffmpeg_filter)
RIVER_SPEC = ("river.mp3", 1.5, 6.4, 0.14, "highpass=f=85,lowpass=f=2200")

# (id, filename, start_s, dur_s, target_rms, fade_in_s, fade_out_s, ffmpeg_filter)
ACCENTS = [
    ("bird", "bird.ogg", 16.15, 1.25, 0.14, 0.04, 0.18, "highpass=f=750,lowpass=f=6400"),
    ("frog", "frog.mp3", 0.0, 0.85, 0.16, 0.03, 0.16, "highpass=f=140,lowpass=f=3600"),
    ("frogChorus", "frogChorus.mp3", 0.0, 1.08, 0.15, 0.04, 0.18, "highpass=f=160,lowpass=f=4200"),
    ("drip", "drip.mp3", 39.96, 0.42, 0.16, 0.008, 0.12, "highpass=f=320,lowpass=f=5200"),
    ("rainDrop", "drip.mp3", 20.10, 0.34, 0.14, 0.008, 0.10, "highpass=f=420,lowpass=f=4800"),
    ("cricket", "cricket.wav", 8.0, 0.68, 0.13, 0.04, 0.16, "highpass=f=1800,lowpass=f=6800"),
    ("gust", "snowRidge.ogg", 1.1, 1.35, 0.15, 0.28, 0.42, "highpass=f=120,lowpass=f=2200"),
]


def load_mono(path, af, limit_s=None):
    cmd = ["ffmpeg", "-v", "error"]
    if limit_s is not None:
        cmd += ["-t", str(limit_s)]
    cmd += ["-i", str(path), "-af", af, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    raw = subprocess.check_output(cmd)
    n = len(raw) // 4
    return list(struct.unpack(f"<{n}f", raw))


def make_seamless_loop(samples, skip_s, loop_dur_s, target_rms, xfade_s=XFADE_S):
    n_loop = round(loop_dur_s * RATE)
    n_xf = round(xfade_s * RATE)
    start = round(skip_s * RATE)
    if start + n_loop + n_xf > len(samples):
        start = max(0, len(samples) - (n_loop + n_xf))
    if len(samples) < n_loop + n_xf:
        samples = (samples * 3)[: n_loop + n_xf]
        start = 0
    body = samples[start : start + n_loop]
    tail = samples[start + n_loop : start + n_loop + n_xf]
    out = list(body)
    for i in range(n_xf):
        t = i / n_xf
        out[i] = out[i] * math.sqrt(t) + tail[i] * math.sqrt(1.0 - t)
    rms = math.sqrt(sum(x * x for x in out) / max(1, len(out))) or 1e-6
    gain = target_rms / rms
    peak = max((abs(x) for x in out), default=0.0) or 1.0
    if peak * gain > 0.78:
        gain = 0.78 / peak
    pad = round(0.04 * RATE)
    wrapped = out[-pad:] + out + out[:pad]
    return [max(-32767, min(32767, round(x * gain * 32767))) for x in wrapped], pad


def make_studio_string_pad(src_dir):
    # Pitch-shift VSCO-2-CE Cello F2 (174.61 Hz) -> C3 (130.81 Hz) and Viola D3 (293.66 Hz) -> G3 (196.00 Hz)
    c_ratio = 130.81 / 174.61
    v_ratio = 196.00 / 293.66
    cello = load_mono(
        src_dir / "cello_F2.wav",
        f"asetrate={RATE * c_ratio:.2f},aresample={RATE},highpass=f=60,lowpass=f=1150",
    )
    viola = load_mono(
        src_dir / "viola_D3.wav",
        f"asetrate={RATE * v_ratio:.2f},aresample={RATE},highpass=f=120,lowpass=f=1450",
    )
    # Use the steady vibrato middle (skip bow attack) and layer root + warm perfect fifth
    n = min(len(cello), len(viola)) - round(1.2 * RATE)
    off_c = round(1.2 * RATE)
    off_v = round(1.2 * RATE)
    mix = [cello[off_c + i] * 0.74 + viola[off_v + i] * 0.42 for i in range(n)]
    return make_seamless_loop(mix, 0.2, 4.2, 0.18, xfade_s=1.2)


def make_accent_clip(samples, start_s, dur_s, target_rms, fade_in_s, fade_out_s):
    i0 = round(start_s * RATE)
    n = round(dur_s * RATE)
    seg = list(samples[i0 : i0 + n])
    if len(seg) < n:
        seg.extend([0.0] * (n - len(seg)))
    # Smooth raised-cosine fade-in and fade-out for zero clicks
    fi = min(len(seg) // 2, max(1, round(fade_in_s * RATE)))
    fo = min(len(seg) // 2, max(1, round(fade_out_s * RATE)))
    for i in range(fi):
        seg[i] *= 0.5 - 0.5 * math.cos(math.pi * i / fi)
    for i in range(fo):
        seg[-1 - i] *= 0.5 - 0.5 * math.cos(math.pi * i / fo)
    rms = math.sqrt(sum(x * x for x in seg) / max(1, len(seg))) or 1e-6
    gain = target_rms / rms
    peak = max((abs(x) for x in seg), default=0.0) or 1.0
    if peak * gain > 0.78:
        gain = 0.78 / peak
    return [max(-32767, min(32767, round(x * gain * 32767))) for x in seg]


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

    # Spatial flowing river loop (Lantern Yard canal edges & Moss Bog marsh water)
    rfname, rskip, rdur, rrms, raf = RIVER_SPEC
    rsamples = load_mono(src_dir / rfname, raf)
    rpcm, rpad = make_seamless_loop(rsamples, rskip, rdur, rrms)
    river_clip = {
        "start": round((len(bank) + rpad) / RATE, 6),
        "duration": round((len(rpcm) - 2 * rpad) / RATE, 6),
    }
    bank.extend(rpcm)
    bank.extend([0] * round(RATE * GAP_S))

    # Studio Cello+Viola fifth-drone pad loop (rootHz = 130.81 / C3)
    pad_pcm, pad_margin = make_studio_string_pad(src_dir)
    music_pad = {
        "start": round((len(bank) + pad_margin) / RATE, 6),
        "duration": round((len(pad_pcm) - 2 * pad_margin) / RATE, 6),
        "rootHz": 130.81,
    }
    bank.extend(pad_pcm)
    bank.extend([0] * round(RATE * GAP_S))

    # Spatial CC0 wildlife & weather one-shot accents
    accents = {}
    for aid, fname, start_s, dur_s, rms, fi_s, fo_s, af in ACCENTS:
        samples = load_mono(src_dir / fname, af, limit_s=start_s + dur_s + 2.0)
        pcm = make_accent_clip(samples, start_s, dur_s, rms, fi_s, fo_s)
        accents[aid] = {"start": round(len(bank) / RATE, 6), "duration": round(len(pcm) / RATE, 6)}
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
        "// Generated by tools/build-ambience.py from CC0 OpenGameArt & VSCO-2-CE recordings.",
        "export const AMBIENCE_CLIPS = {",
    ]
    for biome, meta in clips.items():
        lines.append(f"  {biome}: {{ start: {meta['start']}, duration: {meta['duration']} }},")
    lines.append("};")
    lines.append(f"export const RIVER_LOOP_CLIP = {{ start: {river_clip['start']}, duration: {river_clip['duration']} }};")
    lines.append(
        f"export const MUSIC_PAD_CLIP = {{ start: {music_pad['start']}, duration: {music_pad['duration']}, rootHz: {music_pad['rootHz']} }};"
    )
    lines.append("export const AMBIENCE_ACCENTS = {")
    for aid, meta in accents.items():
        lines.append(f"  {aid}: {{ start: {meta['start']}, duration: {meta['duration']} }},")
    lines.append("};")
    lines.append("")
    (ROOT / "src/audio/ambience-bank.js").write_text("\n".join(lines), encoding="utf-8")
    print(
        f"Built {out_mp3} ({out_mp3.stat().st_size:,} B, {len(bank)/RATE:.2f}s) "
        f"with {len(clips)} biome loops, 1 spatial river loop, 1 studio string pad, and {len(accents)} nature accents."
    )


if __name__ == "__main__":
    main()
