"""Build Riftline's recorded CC0 acoustic foley bank at 22,050 Hz."""
from pathlib import Path
import struct
import wave

ROOT = Path(__file__).resolve().parent.parent
RATE = 22050

# All 29 clips come from trimmed, normalized CC0 recordings in tools/audio-sources/
# (Kenney Impact Sounds, Kenney RPG Audio, and Versilian Studios VSCO-2-CE Percussion).
CLIP_NAMES = (
    "stylus_tap_000",
    "stylus_tap_001",
    "ceramic_knock_000",
    "ceramic_knock_001",
    "brass_plate",
    "porcelain_burst_000",
    "porcelain_burst_001",
    "clay_thump",
    "felt_tap",
    "wooden_resonator",
    "stone_step_000",
    "stone_step_001",
    "frost_step",
    "ice_skate_step",
    "wet_slate_step",
    "bog_squelch_step",
    "obsidian_chime_step",
    "cinder_crunch_step",
    "sand_glass_step",
    "reed_step",
    "panel_step",
    "reed_release",
    "spindle_strike",
    "compressed_coil",
    "split_reed_release",
    "foley_metal",
    "foley_glass",
    "foley_wood",
    "foley_heavy",
)


def append_clip(clips, bank, name, clip):
    clips[name] = {"start": round(len(bank) / RATE, 7), "duration": round(len(clip) / RATE, 7)}
    bank.extend(clip)
    bank.extend([0] * round(RATE * 0.025))


def main():
    clips = {}
    bank = []
    for name in CLIP_NAMES:
        with wave.open(str(ROOT / "tools/audio-sources" / f"{name}.wav"), "rb") as wav:
            if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (1, 2, RATE):
                raise ValueError(f"{name} must be mono 16-bit PCM at {RATE} Hz")
            frames = wav.getnframes()
            samples = struct.unpack(f"<{frames}h", wav.readframes(frames))
            peak = max(map(abs, samples)) or 1
            gain = (0.74 * 32767) / peak
            append_clip(clips, bank, name, [round(sample * gain) for sample in samples])

    out_wav = ROOT / "public/audio/physical-bank.wav"
    with wave.open(str(out_wav), "wb") as wav:
        wav.setparams((1, 2, RATE, len(bank), "NONE", "not compressed"))
        wav.writeframes(struct.pack(f"<{len(bank)}h", *bank))

    regions = "".join(
        f"  {name}: {{\n    start: {clip['start']},\n    duration: {clip['duration']},\n  }},\n"
        for name, clip in clips.items()
    )
    (ROOT / "src/audio/source-bank.js").write_text(
        "// Acoustic excitation regions in seconds. Rebuild with tools/build-audio-bank.py.\n"
        f"export const SOURCE_CLIPS = {{\n{regions}}};\n",
    )
    print(f"Built {out_wav} ({out_wav.stat().st_size // 1024} KB, {len(clips)} real CC0 clips)")


if __name__ == "__main__":
    main()
