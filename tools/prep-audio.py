#!/usr/bin/env python3
"""Prepare external recordings for Lanternfolk's sound banks.

Converts any ffmpeg-readable input (.wav, .mp3, .ogg, .flac, .m4a) into the
exact sample rate, channel layout, loudness, and loop structure expected by:
  - tools/build-foley.py   (--mode foley: 22,050 Hz mono 16-bit PCM WAV for the table foley bank)
  - tools/pack-audio.mjs   (--mode loop: 44,100 Hz mono seamless crossfaded loop for the room pack, e.g. the land
                            outside the tent; --mode instrument: 44,100 Hz mono note + pitch estimate for the
                            instrument pack)

Examples:
  python3 tools/prep-audio.py --mode foley raw_bell.mp3 --out tools/audio-sources/brass_plate.wav
  python3 tools/prep-audio.py --mode loop wind_raw.wav --out work/new_wind.wav --dur 6.4 --xfade 1.0
  python3 tools/prep-audio.py --mode instrument felt_piano_c4.wav --out work/piano_c4.wav
"""
from __future__ import annotations

import argparse
import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path

import numpy as np

NOTE_NAMES = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")


def require_ffmpeg() -> None:
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg not found. Run: bash tools/setup-asset-tools.sh")


def decode_mono_f32(path: Path, rate: int, af: str | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(rate), "-f", "f32le", "-"]
    raw = subprocess.check_output(cmd)
    if not raw:
        raise SystemExit(f"ffmpeg produced empty audio for {path}")
    return np.frombuffer(raw, dtype="<f4").copy()


def write_wav_pcm16(path: Path, samples: np.ndarray, rate: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = np.round(clipped * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setparams((1, 2, rate, len(pcm), "NONE", "not compressed"))
        wf.writeframes(pcm.tobytes())


def trim_silence(samples: np.ndarray, threshold_db: float = -48.0, pad_samples: int = 220) -> np.ndarray:
    peak = float(np.max(np.abs(samples))) if len(samples) else 0.0
    if peak <= 1e-8:
        return samples
    thresh = peak * (10.0 ** (threshold_db / 20.0))
    idx = np.flatnonzero(np.abs(samples) >= thresh)
    if len(idx) == 0:
        return samples
    start = max(0, int(idx[0]) - pad_samples)
    end = min(len(samples), int(idx[-1]) + pad_samples + 1)
    return samples[start:end]


def apply_edge_fades(samples: np.ndarray, rate: int, fade_in_ms: float = 3.0, fade_out_ms: float = 12.0) -> np.ndarray:
    out = samples.copy()
    n_in = min(len(out) // 2, max(1, round(rate * fade_in_ms / 1000.0)))
    n_out = min(len(out) // 2, max(1, round(rate * fade_out_ms / 1000.0)))
    out[:n_in] *= np.linspace(0.0, 1.0, n_in, dtype=np.float32)
    out[-n_out:] *= np.linspace(1.0, 0.0, n_out, dtype=np.float32)
    return out


def estimate_pitch_hz(samples: np.ndarray, rate: int, fmin: float = 45.0, fmax: float = 2200.0) -> tuple[float, str]:
    """Estimate fundamental pitch via autocorrelation on the sustained body of a note."""
    if len(samples) < 512:
        return 0.0, "?"
    # Skip the initial 30 ms attack transient if the clip is long enough
    start = min(int(0.03 * rate), max(0, len(samples) - 4096))
    seg = samples[start : start + min(len(samples) - start, int(0.45 * rate))].astype(np.float64)
    seg = seg - np.mean(seg)
    if np.max(np.abs(seg)) < 1e-6:
        return 0.0, "?"
    seg *= np.hanning(len(seg))
    n_fft = 1 << (len(seg) * 2 - 1).bit_length()
    spec = np.fft.rfft(seg, n=n_fft)
    ac = np.fft.irfft(spec * np.conj(spec), n=n_fft)[: len(seg)]
    min_lag = max(1, int(rate / fmax))
    max_lag = min(len(ac) - 1, int(rate / fmin))
    if max_lag <= min_lag:
        return 0.0, "?"
    lag = int(np.argmax(ac[min_lag:max_lag]) + min_lag)
    # Parabolic interpolation around peak
    if 0 < lag < len(ac) - 1:
        denom = ac[lag - 1] - 2.0 * ac[lag] + ac[lag + 1]
        if abs(denom) > 1e-12:
            lag = lag + 0.5 * (ac[lag - 1] - ac[lag + 1]) / denom
    hz = float(rate / lag)
    midi = round(69 + 12 * math.log2(hz / 440.0))
    note = f"{NOTE_NAMES[midi % 12]}{(midi // 12) - 1}"
    return hz, note


def prep_foley(args: argparse.Namespace) -> None:
    rate = 22050
    samples = decode_mono_f32(args.input, rate, args.filter)
    samples = trim_silence(samples, threshold_db=args.trim_db, pad_samples=round(rate * 0.005))
    if args.max_dur and len(samples) > round(args.max_dur * rate):
        samples = samples[: round(args.max_dur * rate)]
    samples = apply_edge_fades(samples, rate, fade_in_ms=2.0, fade_out_ms=15.0)
    peak = float(np.max(np.abs(samples))) or 1.0
    samples = samples * (args.peak / peak)
    write_wav_pcm16(args.out, samples, rate)
    print(f"Wrote foley WAV: {args.out} ({len(samples) / rate:.3f}s, {rate} Hz mono, peak={args.peak:.2f})")


def prep_loop(args: argparse.Namespace) -> None:
    rate = 44100
    samples = decode_mono_f32(args.input, rate, args.filter)
    n_loop = round(args.dur * rate)
    n_xf = round(args.xfade * rate)
    start = round(args.skip * rate)
    if start + n_loop + n_xf > len(samples):
        avail = max(0.0, (len(samples) - start) / rate)
        raise SystemExit(
            f"Input too short for skip={args.skip}s + dur={args.dur}s + xfade={args.xfade}s "
            f"(only {avail:.2f}s available after skip)."
        )
    body = samples[start : start + n_loop].copy()
    tail = samples[start + n_loop : start + n_loop + n_xf]
    # Equal-power crossfade so loop seam is clickless and energy-matched
    t = np.linspace(0.0, 1.0, n_xf, dtype=np.float32)
    fade_in = np.sin(0.5 * math.pi * t)
    fade_out = np.cos(0.5 * math.pi * t)
    body[:n_xf] = body[:n_xf] * fade_in + tail * fade_out
    rms = float(np.sqrt(np.mean(body * body))) or 1.0
    body = body * (args.rms / rms)
    peak = float(np.max(np.abs(body)))
    if peak > 0.92:
        body *= 0.92 / peak
    write_wav_pcm16(args.out, body, rate)
    print(f"Wrote seamless loop WAV: {args.out} ({args.dur:.2f}s, xfade={args.xfade:.2f}s, rms={args.rms:.2f})")


def prep_instrument(args: argparse.Namespace) -> None:
    rate = 44100
    samples = decode_mono_f32(args.input, rate, args.filter)
    samples = trim_silence(samples, threshold_db=args.trim_db, pad_samples=round(rate * 0.008))
    if args.max_dur and len(samples) > round(args.max_dur * rate):
        samples = samples[: round(args.max_dur * rate)]
    samples = apply_edge_fades(samples, rate, fade_in_ms=2.0, fade_out_ms=35.0)
    rms = float(np.sqrt(np.mean(samples * samples))) or 1.0
    samples = samples * (args.rms / rms)
    peak = float(np.max(np.abs(samples)))
    if peak > 0.92:
        samples *= 0.92 / peak
    hz, note = estimate_pitch_hz(samples, rate)
    write_wav_pcm16(args.out, samples, rate)
    print(
        f"Wrote instrument WAV: {args.out} ({len(samples) / rate:.3f}s, {rate} Hz mono, "
        f"estimated pitch={hz:.2f} Hz ~ {note})"
    )


def main() -> None:
    require_ffmpeg()
    parser = argparse.ArgumentParser(description="Prepare audio clips for Lanternfolk's sound banks.")
    parser.add_argument("--mode", choices=("foley", "loop", "instrument"), required=True)
    parser.add_argument("input", type=Path, help="Source audio file (.wav, .mp3, .ogg, .flac, .m4a)")
    parser.add_argument("--out", type=Path, required=True, help="Destination .wav path")
    parser.add_argument("--filter", help="Optional ffmpeg -af filter string (e.g. 'highpass=f=80,lowpass=f=6000')")
    parser.add_argument("--trim-db", type=float, default=-48.0, help="Silence trim threshold in dB (default: -48)")
    parser.add_argument("--max-dur", type=float, default=1.5, help="Max duration in seconds for foley/instrument")
    parser.add_argument("--peak", type=float, default=0.74, help="Target peak amplitude for foley (default: 0.74)")
    parser.add_argument("--dur", type=float, default=6.4, help="Loop duration in seconds for --mode loop")
    parser.add_argument("--xfade", type=float, default=1.0, help="Crossfade seconds for --mode loop")
    parser.add_argument("--skip", type=float, default=0.5, help="Seconds to skip from start for --mode loop")
    parser.add_argument("--rms", type=float, default=0.14, help="Target RMS for loop/instrument (default: 0.14)")
    args = parser.parse_args()

    if not args.input.exists():
        raise SystemExit(f"Input file not found: {args.input}")

    if args.mode == "foley":
        prep_foley(args)
    elif args.mode == "loop":
        prep_loop(args)
    else:
        prep_instrument(args)


if __name__ == "__main__":
    main()
