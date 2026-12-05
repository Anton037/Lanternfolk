"""Build Riftline's CC0 multi-sampled acoustic instrument bank (public/audio/instruments.mp3).

Sources: Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE, CC0 1.0).
Expects the curated VSCO-2-CE source WAVs in the directory passed via --src (default /tmp/riftline-cc0/vsco).
Outputs:
  - public/audio/instruments.mp3  (44,100 Hz mono 128 kbps MP3)
  - src/audio/instrument-bank.js  (exact start/duration/rootHz metadata)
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
GAP_S = 0.08  # Generous silence guard between clips so MP3 framing never bleeds

# Each entry: (instrument, filename, verified_root_hz, max_dur_s, target_rms, ffmpeg_filter)
# All fundamental frequencies were verified via Goertzel DFT against A4 = 440 Hz.
INSTRUMENTS = [
    # Concert Harp
    ("harp", "KSHarp_C3_mf.wav", 130.81, 1.40, 0.22, "highpass=f=65"),
    ("harp", "KSHarp_D4_mf.wav", 293.66, 1.35, 0.22, "highpass=f=80"),
    ("harp", "KSHarp_C5_mf.wav", 523.25, 1.25, 0.22, "highpass=f=100"),
    # Rosewood Marimba
    ("marimba", "Marimba_hit_Outrigger_C2_loud_01.wav", 130.81, 1.10, 0.24, "highpass=f=55"),
    ("marimba", "Marimba_hit_Outrigger_F3_loud_01.wav", 349.23, 1.00, 0.24, "highpass=f=80"),
    ("marimba", "Marimba_hit_Outrigger_C4_loud_01.wav", 523.25, 0.90, 0.23, "highpass=f=100"),
    ("marimba", "Marimba_hit_Outrigger_G4_loud_01.wav", 783.99, 0.85, 0.22, "highpass=f=120"),
    # Glockenspiel / Celesta bells (warmed top-end)
    ("celesta", "glock_medium_G4.wav", 783.99, 1.25, 0.19, "highpass=f=180,lowpass=f=8500"),
    ("celesta", "glock_medium_C5.wav", 1046.50, 1.20, 0.19, "highpass=f=220,lowpass=f=9000"),
    ("celesta", "glock_medium_G5.wav", 1567.98, 1.10, 0.18, "highpass=f=280,lowpass=f=9500"),
    # Kalimba / warm wooden xylophone tine
    ("kalimba", "Xylo_Medium_G3_ff_01_far.wav", 392.00, 0.85, 0.22, "highpass=f=100,lowpass=f=4400"),
    ("kalimba", "Xylo_Medium_C4_ff_01_far.wav", 523.25, 0.80, 0.22, "highpass=f=120,lowpass=f=4600"),
    ("kalimba", "Xylo_Medium_C5_ff_01_far.wav", 1046.50, 0.75, 0.20, "highpass=f=160,lowpass=f=5200"),
    # Warm Upright Piano (ceramic companion)
    ("ceramic", "UR1_C3_mf_RR1.wav", 130.81, 1.35, 0.22, "highpass=f=60,lowpass=f=6200"),
    ("ceramic", "UR1_C4_mf_RR1.wav", 261.63, 1.30, 0.22, "highpass=f=75,lowpass=f=6600"),
    ("ceramic", "UR1_C5_mf_RR1.wav", 523.25, 1.20, 0.21, "highpass=f=90,lowpass=f=7000"),
    # Sustained French Horn
    ("brass", "MOHorn_sus_D2_v2_1.wav", 146.83, 1.45, 0.23, "highpass=f=60,lowpass=f=4200"),
    ("brass", "MOHorn_sus_C3_v2_1.wav", 261.63, 1.45, 0.23, "highpass=f=80,lowpass=f=4800"),
    ("brass", "MOHorn_sus_D4_v1_1.wav", 587.33, 1.40, 0.21, "highpass=f=120,lowpass=f=5400"),
    # Bowed Cello & Viola Section
    ("bow", "susvib_G1_v1_1.wav", 98.00, 1.55, 0.24, "highpass=f=48,lowpass=f=3600"),
    ("bow", "susvib_F2_v3_1.wav", 174.61, 1.55, 0.23, "highpass=f=65,lowpass=f=4200"),
    ("bow", "ViolaEns_susvib_D3_v1_1.wav", 293.66, 1.50, 0.22, "highpass=f=90,lowpass=f=4800"),
    ("bow", "ViolaEns_susvib_C4_v1_1.wav", 523.25, 1.45, 0.21, "highpass=f=120,lowpass=f=5400"),
    # Warm Clarinet & Expressive Flute (reed)
    ("reed", "DCClar_susLong_D3_v2_rr1_sum.wav", 293.66, 1.45, 0.22, "highpass=f=90,lowpass=f=5200"),
    ("reed", "LDFlute_susvib_C4_v1_1.wav", 523.25, 1.40, 0.21, "highpass=f=140,lowpass=f=6400"),
    ("reed", "LDFlute_susvib_C5_v1_1.wav", 1046.50, 1.30, 0.20, "highpass=f=220,lowpass=f=7200"),
    # Upright Acoustic Contrabass Pizzicato (warm groovy basslines)
    ("bass", "BKCtbss_Pizz_C1_v3_rr1.wav", 65.41, 0.95, 0.27, "highpass=f=36,lowpass=f=1800"),
    ("bass", "BKCtbss_Pizz_D1_v1_rr1.wav", 73.42, 0.95, 0.27, "highpass=f=40,lowpass=f=1900"),
    ("bass", "BKCtbss_Pizz_C#2_v1_rr1.wav", 138.59, 0.85, 0.25, "highpass=f=55,lowpass=f=2200"),
    # Plain (non-vibrato) Flute: Snow Ridge's alpine lead (roots measured with YIN; VSCO file names run an octave low)
    ("flute", "LDFlute_susNV_C4_v1_1.wav", 523.25, 1.40, 0.21, "highpass=f=180,lowpass=f=7000"),
    ("flute", "LDFlute_susNV_C5_v1_1.wav", 1046.50, 1.35, 0.20, "highpass=f=260,lowpass=f=8000"),
    ("flute", "LDFlute_susNV_C6_v1_1.wav", 2093.00, 1.20, 0.18, "highpass=f=400,lowpass=f=9000"),
    # Oboe with vibrato: the nasal double reed of Sun Dunes and the Sand Dragon
    ("oboe", "Oboe_Vib_A#3_v3_Main.wav", 466.16, 1.40, 0.21, "highpass=f=150,lowpass=f=6400"),
    ("oboe", "Oboe_Vib_D4_v3_Main.wav", 587.33, 1.40, 0.21, "highpass=f=180,lowpass=f=6800"),
    ("oboe", "Oboe_Vib_D5_v3_Main.wav", 1174.66, 1.30, 0.20, "highpass=f=300,lowpass=f=7400"),
    # Bassoon: Moss Bog's woody, croaking low reed
    ("bassoon", "PSBassoon_C2_v2_1.wav", 130.81, 1.40, 0.23, "highpass=f=55,lowpass=f=3800"),
    ("bassoon", "PSBassoon_C3_v2_1.wav", 261.63, 1.40, 0.22, "highpass=f=80,lowpass=f=4400"),
    ("bassoon", "PSBassoon_C4_v2_1.wav", 523.25, 1.30, 0.21, "highpass=f=120,lowpass=f=5200"),
    # Trumpet: brass calls (the Blossom Stag's hunting horn)
    ("trumpet", "Sum_SHTrumpet_sus_C3_v3_rr1.wav", 261.63, 1.40, 0.22, "highpass=f=90,lowpass=f=6000"),
    ("trumpet", "Sum_SHTrumpet_sus_G3_v3_rr1.wav", 392.00, 1.40, 0.22, "highpass=f=110,lowpass=f=6400"),
    ("trumpet", "Sum_SHTrumpet_sus_D4_v3_rr1.wav", 587.33, 1.35, 0.21, "highpass=f=150,lowpass=f=6800"),
    ("trumpet", "Sum_SHTrumpet_sus_C5_v3_rr1.wav", 1046.50, 1.30, 0.20, "highpass=f=250,lowpass=f=7600"),
    # Tuba: the Ember King's low march
    ("tuba", "Tuba3_sus_D2_v2_rr1_Mid.wav", 146.83, 1.45, 0.24, "highpass=f=45,lowpass=f=2600"),
    ("tuba", "Tuba3_sus_F2_v2_rr1_Mid.wav", 174.61, 1.45, 0.24, "highpass=f=50,lowpass=f=2800"),
    ("tuba", "Tuba3_sus_D3_v1_rr1_Mid.wav", 293.66, 1.40, 0.23, "highpass=f=70,lowpass=f=3400"),
    # Solo violin: Star Hall's soaring lead
    ("violin", "LLVln_ArcoVib_G3_p.wav", 196.00, 1.45, 0.21, "highpass=f=120,lowpass=f=6400"),
    ("violin", "LLVln_ArcoVib_C5_p.wav", 523.25, 1.40, 0.21, "highpass=f=200,lowpass=f=7200"),
    ("violin", "LLVln_ArcoVib_A5_p.wav", 880.00, 1.35, 0.20, "highpass=f=300,lowpass=f=8000"),
    # Cello section pizzicato: the dry plucked oud-like comping of Sun Dunes
    ("pizz", "pizzT_C3_v2_RR1.wav", 261.63, 0.70, 0.24, "highpass=f=90,lowpass=f=5200"),
    ("pizz", "pizzT_B3_v2_RR1.wav", 493.88, 0.65, 0.23, "highpass=f=130,lowpass=f=6000"),
]

# Acoustic chamber & groove percussion hits for score.js
PERCUSSION = [
    ("kick", "Timpani1_Hit_v3_rr1_Sum.wav", 0.50, 0.28, "highpass=f=36,lowpass=f=1800"),
    ("bdrum", "BDrumNewhit_v3_rr1_Sum.wav", 0.42, 0.28, "highpass=f=34,lowpass=f=1400"),
    ("tumba", "Tumba-HitN_v2_rr1_Sum.wav", 0.34, 0.26, "highpass=f=55,lowpass=f=3400"),
    ("conga", "Conga-HitN_v2_rr1_Sum.wav", 0.30, 0.26, "highpass=f=65,lowpass=f=4800"),
    ("rim", "Snare2-taps_v2_rr1_Sum.wav", 0.22, 0.22, "highpass=f=180,lowpass=f=6800"),
    ("shaker", "Tamb1-Shake_v1_rr1_Sum.wav", 0.18, 0.18, "highpass=f=900,lowpass=f=8200"),
    ("claves", "Claves1_Hit_v2_rr1_Sum.wav", 0.20, 0.22, "highpass=f=220,lowpass=f=7500"),
    ("tamb", "Tamb1-Hit_v2_rr1_Sum.wav", 0.28, 0.20, "highpass=f=450,lowpass=f=9500"),
    ("anvil", "Anvil_Hit1_v2_Sum.wav", 0.45, 0.20, "highpass=f=320,lowpass=f=6400"),
    # VSCO 1 legacy percussion (also CC0): taiko-like giant drum, gong, marching snare, bongo, log drum,
    # a rolled cymbal swell, triangle and Nepalese bells
    ("taiko", "EthnicLargeMallet_hit_ff_1.wav", 0.70, 0.30, "highpass=f=30,lowpass=f=2400"),
    ("taikoHand", "EthnicLargeHand_hit_f_1.wav", 0.45, 0.26, "highpass=f=40,lowpass=f=3400"),
    ("gong", "hit_light1.mp3", 1.80, 0.16, "highpass=f=40,lowpass=f=7000"),
    ("snare", "snare3_f_1.wav", 0.32, 0.22, "highpass=f=120,lowpass=f=9000"),
    ("bongo", "HighBongo1.wav", 0.24, 0.24, "highpass=f=150,lowpass=f=7000"),
    ("logdrum", "slitdrum1_mp_1.wav", 0.40, 0.24, "highpass=f=90,lowpass=f=5000"),
    ("swell", "susp_hit_softmall_roll2_cresc.wav", 2.20, 0.14, "highpass=f=200,lowpass=f=11000"),
    ("triangle", "triangle1_hit_mp.wav", 0.90, 0.14, "highpass=f=1200,lowpass=f=12000"),
    ("bells", "fx1_short_r01_main.wav", 1.20, 0.16, "highpass=f=300,lowpass=f=10000"),
]


def load_mono(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    raw = subprocess.check_output(cmd)
    n = len(raw) // 4
    return list(struct.unpack(f"<{n}f", raw))


def process_clip(samples, max_dur, target_rms, sustained=False):
    peak = max((abs(x) for x in samples), default=0.0) or 1.0
    # Trim leading silence tightly so notes trigger right on the beat
    thresh = 0.04 if sustained else 0.025
    onset = next((i for i, x in enumerate(samples) if abs(x) >= peak * thresh), 0)
    pre = max(0, onset - int((0.006 if sustained else 0.002) * RATE))
    n = min(len(samples) - pre, int(max_dur * RATE))
    seg = samples[pre : pre + n]
    # Measure RMS over the active body (first 0.35s for plucks, 0.10..0.70s for sustained)
    m0 = int((0.10 if sustained else 0.005) * RATE)
    m1 = min(len(seg), int((0.70 if sustained else 0.35) * RATE))
    body = seg[m0:m1] if m1 > m0 else seg
    rms = math.sqrt(sum(x * x for x in body) / max(1, len(body))) or 1e-6
    gain = target_rms / rms
    seg_peak = max((abs(x) for x in seg), default=0.0) or 1.0
    if seg_peak * gain > 0.86:
        gain = 0.86 / seg_peak
    seg = [x * gain for x in seg]
    fi = max(1, int((0.008 if sustained else 0.002) * RATE))
    fo = max(1, int(0.045 * RATE))
    for i in range(min(fi, len(seg))):
        seg[i] *= i / fi
    for i in range(min(fo, len(seg))):
        seg[len(seg) - 1 - i] *= i / fo
    return [max(-32767, min(32767, round(x * 32767))) for x in seg]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default="/tmp/riftline-cc0/vsco")
    args = parser.parse_args()
    src_dir = Path(args.src)

    bank = []
    # Small leading silence so MP3 encoder priming never clips the first transient
    bank.extend([0] * round(RATE * 0.04))

    by_inst = {}
    for inst, fname, hz, dur, rms, af in INSTRUMENTS:
        sustained = inst in ("brass", "bow", "reed", "flute", "oboe", "bassoon", "trumpet", "tuba", "violin")
        samples = load_mono(src_dir / fname, af=af)
        pcm = process_clip(samples, dur, rms, sustained=sustained)
        start = round(len(bank) / RATE, 6)
        length = round(len(pcm) / RATE, 6)
        by_inst.setdefault(inst, []).append({"start": start, "duration": length, "rootHz": hz})
        bank.extend(pcm)
        bank.extend([0] * round(RATE * GAP_S))

    perc = {}
    for name, fname, dur, rms, af in PERCUSSION:
        samples = load_mono(src_dir / fname, af=af)
        pcm = process_clip(samples, dur, rms, sustained=False)
        start = round(len(bank) / RATE, 6)
        length = round(len(pcm) / RATE, 6)
        perc[name] = {"start": start, "duration": length}
        bank.extend(pcm)
        bank.extend([0] * round(RATE * GAP_S))

    out_mp3 = ROOT / "public/audio/instruments.mp3"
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
                "128k",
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
        "// Multi-sampled CC0 acoustic instrument & chamber percussion regions in public/audio/instruments.mp3.",
        "// Rebuild with tools/build-instruments.py.",
        "export const INSTRUMENT_CLIPS = {",
    ]
    for inst, zones in by_inst.items():
        lines.append(f"  {inst}: [")
        for z in zones:
            lines.append(f"    {{ start: {z['start']}, duration: {z['duration']}, rootHz: {z['rootHz']} }},")
        lines.append("  ],")
    lines.append("};")
    lines.append("")
    lines.append("export const PERCUSSION_CLIPS = {")
    for name, c in perc.items():
        lines.append(f"  {name}: {{ start: {c['start']}, duration: {c['duration']} }},")
    lines.append("};")
    lines.append("")
    (ROOT / "src/audio/instrument-bank.js").write_text("\n".join(lines))
    print(
        f"Built {out_mp3} ({out_mp3.stat().st_size // 1024} KB, "
        f"{sum(len(v) for v in by_inst.values())} melodic multi-samples + {len(perc)} percussion clips, "
        f"total {len(bank) / RATE:.1f}s)"
    )


if __name__ == "__main__":
    main()
