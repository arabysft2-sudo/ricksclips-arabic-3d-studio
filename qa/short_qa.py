#!/usr/bin/env python3
"""
qa/short_qa.py
Automated Production QA Gates for RicksClips-Grade 2K Arabic Shorts:
  - Gate 1: Resolution/FPS check (1440x2560 @ 30fps)
  - Gate 2: Audio loudness (-14 LUFS +/- 1.5) & zero dead-air (> 0.45s)
  - Gate 3: Zero freeze frames (> 0.40s, including trailing freeze-to-last-frame)
  - Gate 4: 12 evenly spaced candidate stills + 360px mobile legibility contact sheet
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

def run_cmd(cmd: list[str]) -> str:
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return proc.stdout

def check_video(video_path: Path, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    report = {"video": str(video_path), "gates": {}, "passed": True}

    # Gate 1: Probe resolution & fps
    probe = json.loads(run_cmd([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,r_frame_rate,duration",
        "-of", "json", str(video_path)
    ]))
    st = probe["streams"][0]
    w, h = int(st["width"]), int(st["height"])
    num, den = map(int, st["r_frame_rate"].split("/"))
    fps = round(num / den, 2)
    dur = float(st.get("duration", 0))
    g1_ok = (w == 1440 and h == 2560 and abs(fps - 30.0) < 0.1)
    report["gates"]["specs_2k_30fps"] = {"ok": g1_ok, "width": w, "height": h, "fps": fps, "duration_sec": dur}

    # Gate 2: Audio Loudness (-14 LUFS +/- 1.5) & Silence Detection (> 0.45s)
    lufs_out = run_cmd([
        "ffmpeg", "-i", str(video_path), "-af", "ebur128=framelog=quiet", "-f", "null", "-"
    ])
    m_i = re.search(r"I:\s*(-?[0-9.]+)\s*LUFS", lufs_out)
    lufs = float(m_i.group(1)) if m_i else None
    sil_out = run_cmd([
        "ffmpeg", "-i", str(video_path), "-af", "silencedetect=noise=-38dB:d=0.45", "-f", "null", "-"
    ])
    silences = re.findall(r"silence_duration:\s*([0-9.]+)", sil_out)
    g2_ok = (lufs is not None and -15.5 <= lufs <= -12.5 and len(silences) == 0)
    report["gates"]["audio_lufs_and_dead_air"] = {"ok": g2_ok, "lufs": lufs, "silences_over_0.45s": silences}

    # Gate 3: Freeze Frame Detection (including freeze to last frame)
    frz_out = run_cmd([
        "ffmpeg", "-i", str(video_path), "-vf", "freezedetect=n=0.002:d=0.40", "-f", "null", "-"
    ])
    freezes = re.findall(r"freeze_start:\s*([0-9.]+)", frz_out)
    g3_ok = (len(freezes) == 0)
    report["gates"]["zero_freeze_frames"] = {"ok": g3_ok, "freeze_starts": freezes}

    # Gate 4: Extract 12 candidate PNG stills (normalized) + 360px mobile contact sheet
    stills_dir = out_dir / "candidate_stills"
    stills_dir.mkdir(exist_ok=True)
    if dur > 0:
        fps_sample = 12.0 / dur
        subprocess.run([
            "ffmpeg", "-y", "-i", str(video_path),
            "-vf", f"fps={fps_sample:.4f},scale=720:1280",
            "-vframes", "12", str(stills_dir / "still_%02d.png")
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run([
            "ffmpeg", "-y", "-i", str(video_path),
            "-vf", f"fps={fps_sample:.4f},scale=360:640,tile=4x3",
            "-frames:v", "1", str(out_dir / "mobile_360px_contact_sheet.png")
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    report["passed"] = all(g["ok"] for g in report["gates"].values())
    (out_dir / "qa_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return report

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("video", type=Path)
    p.add_argument("--out-dir", type=Path, default=Path("qa_out"))
    args = p.parse_args()
    res = check_video(args.video, args.out_dir)
    sys.exit(0 if res["passed"] else 1)
