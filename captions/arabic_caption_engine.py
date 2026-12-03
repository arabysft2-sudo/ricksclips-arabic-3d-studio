#!/usr/bin/env python3
"""
captions/arabic_caption_engine.py
Production 2K (1440x2560 @ 30fps) RTL Arabic Caption Engine using HarfBuzz/libass via FFmpeg.
Exports:
  1. captions.ass (HarfBuzz-shaped Arabic with 3-frame elastic pop-in & safe-zone MarginV=666)
  2. captions.srt (clean archival subtitle file)
  3. captions_2k_green.mp4 (standalone 2K #00FF00 green-screen captions track)
  4. Optional final_2k_ar.mp4 (burned onto master_2k_clean.mp4)
"""
import argparse
import json
import subprocess
from pathlib import Path

ASS_HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 2560
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: RicksAr,Cairo Black,98,&H00FFFFFF,&H00FFFFFF,&H000C0A0B,&H96000000,-1,0,0,0,100,100,0,0,1,11,4,2,110,110,666,178

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def fmt_ass_time(sec: float) -> str:
    cs = int(round(max(0.0, sec) * 100))
    h, rem = divmod(cs, 360000)
    m, rem = divmod(rem, 6000)
    s, c = divmod(rem, 100)
    return f"{h}:{m:02d}:{s:02d}.{c:02d}"

def fmt_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms_rem = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms_rem:03d}"

def group_arabic_words(words: list[dict], max_words: int = 3, max_chars: int = 18) -> list[dict]:
    chunks, buf = [], []
    for w in words:
        text = w["word"].strip()
        if not text:
            continue
        candidate = " ".join([x["word"].strip() for x in buf] + [text])
        if buf and (len(buf) >= max_words or len(candidate) > max_chars or (w["start"] - buf[-1]["end"]) > 0.35):
            chunks.append({
                "text": " ".join(x["word"].strip() for x in buf),
                "start": float(buf[0]["start"]),
                "end": float(buf[-1]["end"])
            })
            buf = [w]
        else:
            buf.append(w)
    if buf:
        chunks.append({
            "text": " ".join(x["word"].strip() for x in buf),
            "start": float(buf[0]["start"]),
            "end": float(buf[-1]["end"])
        })
    return chunks

def generate_captions(words_json: Path, out_dir: Path, fonts_dir: Path, duration: float, clean_video: Path | None = None):
    out_dir.mkdir(parents=True, exist_ok=True)
    words = json.loads(words_json.read_text(encoding="utf-8"))
    chunks = group_arabic_words(words)

    ass_lines = [ASS_HEADER]
    srt_lines = []
    for idx, ch in enumerate(chunks, 1):
        pop = r"{\fscx92\fscy92\t(0,90,\fscx107\fscy107)\t(90,150,\fscx100\fscy100)}"
        rtl_text = f"\u202B{ch['text']}\u202C"
        ass_lines.append(
            f"Dialogue: 0,{fmt_ass_time(ch['start'])},{fmt_ass_time(ch['end'])},RicksAr,,0,0,0,,{pop}{rtl_text}"
        )
        srt_lines.append(f"{idx}\n{fmt_srt_time(ch['start'])} --> {fmt_srt_time(ch['end'])}\n{ch['text']}\n")

    ass_path = out_dir / "captions.ass"
    srt_path = out_dir / "captions.srt"
    ass_path.write_text("\n".join(ass_lines), encoding="utf-8")
    srt_path.write_text("\n".join(srt_lines), encoding="utf-8")

    vf = f"ass={ass_path}:fontsdir={fonts_dir}:shaping=complex"
    green_mp4 = out_dir / "captions_2k_green.mp4"
    subprocess.run([
        "ffmpeg", "-y",
        "-f", "lavfi", "-i", f"color=c=0x00FF00:s=1440x2560:r=30:d={duration:.2f}",
        "-vf", vf,
        "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p",
        str(green_mp4)
    ], check=True)

    if clean_video and clean_video.exists():
        final_mp4 = out_dir / "final_2k_ar.mp4"
        subprocess.run([
            "ffmpeg", "-y", "-i", str(clean_video),
            "-vf", vf,
            "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p",
            "-c:a", "copy",
            str(final_mp4)
        ], check=True)

    print(f"[OK] Arabic captions built: {ass_path}, {srt_path}, {green_mp4}")

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--words", required=True, type=Path)
    p.add_argument("--out-dir", required=True, type=Path)
    p.add_argument("--fonts-dir", default=Path("captions/fonts"), type=Path)
    p.add_argument("--duration", required=True, type=float)
    p.add_argument("--clean-video", type=Path, default=None)
    args = p.parse_args()
    generate_captions(args.words, args.out_dir, args.fonts_dir, args.duration, args.clean_video)
