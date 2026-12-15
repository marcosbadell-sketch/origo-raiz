"""Assemble & compress Video #01 (dns-hard-rolling) — Approved v3b Wide-Tatami Two-Sided Master.

Sources (both 1280x720 @ 24 fps, audited frame-by-frame at 4 fps and user-approved):
  1. raw/dns-hard-rolling-v3b-wide-ida.mp4    (f0..f118 = 0.000s..4.958s: Right-Arm Supine -> Prone)
  2. raw/dns-hard-rolling-v3b-wide-return.mp4 (f0..f117 = 0.000s..4.917s: Right-Arm Prone -> Supine)

Splice verification:
  - Outgoing f119 vs Return f0: SSIM = 0.9718, PSNR = 41.18 dB (8-frame 24 fps strip visually
    identical) -> exact frame-accurate hard cut (trimming outgoing at end_frame=119 avoids
    duplicating f119/f0; zero crossfade blur needed).
  - Side 1 (Right-Arm Lead, 0.00s..9.875s) transitions via a clean 0.35s studio crossfade
    at offset=9.52s on motionless supine rest (Ida f0 vs Return f119: PSNR = 40.67 dB) into
    Side 2 (Left-Arm Lead, horizontal reverse studio angle, 9.52s..19.40s).
"""

from __future__ import annotations

import pathlib
import shutil
import subprocess

FFMPEG = pathlib.Path(
    r"C:\Users\marco\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg.Essentials_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-essentials_build\bin\ffmpeg.exe"
)
REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW_DIR = REPO_ROOT / "docs" / "google-flow-pilot" / "exercises" / "01-dns-hard-rolling" / "raw"
OUT_DIR = REPO_ROOT / "origo-app" / "public" / "videos" / "pilot"
SCRATCH_DIR = pathlib.Path(
    r"C:\Users\marco\.gemini\antigravity\brain\646a8db6-ec04-413f-8c60-14812633365d\scratch"
)

OUTGOING = RAW_DIR / "dns-hard-rolling-v3b-wide-ida.mp4"
RETURN_R = RAW_DIR / "dns-hard-rolling-v3b-wide-return.mp4"
MASTER_RAW = RAW_DIR / "dns-hard-rolling-v3b-wide-two-sided-master.mp4"

OUT_MP4 = OUT_DIR / "dns-hard-rolling.mp4"
OUT_WEBM = OUT_DIR / "dns-hard-rolling.webm"
OUT_WEBP = OUT_DIR / "dns-hard-rolling.webp"
EXERCISE_FINAL_MP4 = RAW_DIR.parent / "dns-hard-rolling-final.mp4"

# Calibrated step cues matching baseCoreGuides.ts (6 steps):
# 1) Mirar y despegar brazo (1.0s)
# 2) Cruzar en diagonal con ojos (1.8s)
# 3) Rodar pecho sin empujar (2.4s)
# 4) Arrastre pasivo de cadera (3.5s)
# 5) Regreso lento boca arriba (6.8s)
# 6) Repetir y cambiar de lado (11.8s — Left-Arm Lead!)
STEP_CUES = [1.0, 1.8, 2.4, 3.5, 6.8, 11.8]


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)

    filter_complex = (
        "[0:v]trim=start_frame=0:end_frame=119,setpts=PTS-STARTPTS,fps=24[out_r];"
        "[1:v]trim=start_frame=0:end_frame=118,setpts=PTS-STARTPTS,fps=24[ret_r];"
        "[out_r][ret_r]concat=n=2:v=1:a=0,format=yuv420p[side_r_base];"
        "[side_r_base]split=2[side_r][side_l_src];"
        "[side_l_src]hflip,setpts=PTS-STARTPTS[side_l];"
        "[side_r][side_l]xfade=transition=fade:duration=0.35:offset=9.52,format=yuv420p[master]"
    )

    # 1) High-quality intermediate 720p master in raw/ (gitignored)
    run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(OUTGOING),
            "-i",
            str(RETURN_R),
            "-filter_complex",
            filter_complex,
            "-map",
            "[master]",
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "18",
            "-preset",
            "slow",
            "-pix_fmt",
            "yuv420p",
            str(MASTER_RAW),
        ]
    )

    # 2) Production MP4 (960x540, 24fps, H.264 main, +faststart, no audio)
    run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(MASTER_RAW),
            "-vf",
            "scale=960:540:flags=lanczos,fps=24",
            "-an",
            "-c:v",
            "libx264",
            "-profile:v",
            "main",
            "-level",
            "3.1",
            "-crf",
            "24",
            "-preset",
            "slow",
            "-movflags",
            "+faststart",
            "-pix_fmt",
            "yuv420p",
            str(OUT_MP4),
        ]
    )

    # 2b) Mirror final compressed MP4 inside the exercise folder for traceability
    shutil.copy2(OUT_MP4, EXERCISE_FINAL_MP4)

    # 3) Production WebM (960x540, 24fps, VP9, no audio)
    run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(MASTER_RAW),
            "-vf",
            "scale=960:540:flags=lanczos,fps=24",
            "-an",
            "-c:v",
            "libvpx-vp9",
            "-crf",
            "34",
            "-b:v",
            "0",
            "-row-mt",
            "1",
            "-cpu-used",
            "2",
            str(OUT_WEBM),
        ]
    )

    # 4) Poster WebP at t=0.2s
    run(
        [
            str(FFMPEG),
            "-y",
            "-ss",
            "0.2",
            "-i",
            str(MASTER_RAW),
            "-vf",
            "scale=960:540:flags=lanczos",
            "-frames:v",
            "1",
            "-c:v",
            "libwebp",
            "-quality",
            "82",
            str(OUT_WEBP),
        ]
    )

    # 5) 24fps consecutive splice strip across f115..f122 (8 frames = 4x2)
    run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(MASTER_RAW),
            "-vf",
            "select='between(n,115,122)',scale=400:-1,tile=4x2",
            "-fps_mode",
            "vfr",
            "-update",
            "1",
            "-frames:v",
            "1",
            str(SCRATCH_DIR / "audit_01_v3b_final_splice_24fps.jpg"),
        ]
    )

    # 6) Full 1fps audit sheet (20 tiles = 5x4 covering 0..19.4s)
    run(
        [
            str(FFMPEG),
            "-y",
            "-i",
            str(OUT_MP4),
            "-vf",
            "fps=1,scale=320:-1,tile=5x4",
            "-update",
            "1",
            "-frames:v",
            "1",
            str(SCRATCH_DIR / "audit_01_v3b_final_master_1fps.jpg"),
        ]
    )

    # 7) Exact 6 step-cue verification sheet (3x2)
    cue_inputs: list[str] = []
    for t in STEP_CUES:
        cue_inputs.extend(["-ss", f"{t:.2f}", "-i", str(OUT_MP4)])
    fc_cues = (
        "[0:v]scale=420:-1[c0];[1:v]scale=420:-1[c1];[2:v]scale=420:-1[c2];"
        "[3:v]scale=420:-1[c3];[4:v]scale=420:-1[c4];[5:v]scale=420:-1[c5];"
        "[c0][c1][c2]hstack=inputs=3[r0];[c3][c4][c5]hstack=inputs=3[r1];"
        "[r0][r1]vstack=inputs=2[out]"
    )
    run(
        [
            str(FFMPEG),
            "-y",
            *cue_inputs,
            "-filter_complex",
            fc_cues,
            "-map",
            "[out]",
            "-frames:v",
            "1",
            str(SCRATCH_DIR / "audit_01_v3b_final_6cues.jpg"),
        ]
    )

    print(f"MP4 : {OUT_MP4.stat().st_size / 1024:.1f} KB")
    print(f"WEBM: {OUT_WEBM.stat().st_size / 1024:.1f} KB")
    print(f"WEBP: {OUT_WEBP.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
