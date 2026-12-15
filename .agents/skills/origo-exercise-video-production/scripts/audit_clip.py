"""ORIGO (RAÍZ) — Forensic Video Audit, Keyframe Verification & Packaging CLI.

Stdlib + local FFmpeg helper for the `origo-exercise-video-production` skill.
Writes all sheets, overlays, packaged videos, and JSON reports directly to files
so agent stdout stays concise and token-efficient.

Subcommands:
  - audit             : Extract 2 fps + 4 fps contact sheets, 50/50 ghost overlays
                        (start vs mid, start vs end), border-stillness PSNR, and
                        foreground body centroid shift % across the frame.
  - compare-keyframes : Compare start-frame vs end-frame (50/50 ghost overlay,
                        border-stillness PSNR, centroid displacement %, and
                        optional cropped hands/feet inspection strip).
  - extract-frame     : Extract exact frame index N as max-quality JPEG (-q:v 1).
  - splice-check      : Measure SSIM/PSNR at a two-clip join and render an 8-frame
                        24 fps consecutive seam strip.
  - package           : Compress production MP4 (<= 1024 KB check), WebM, WebP,
                        mirror `<id>-final.mp4` into the exercise folder, and
                        render the Phase-1 cue verification sheet.
"""

from __future__ import annotations

import argparse
import json
import math
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

DEFAULT_FFMPEG = pathlib.Path(
    r"C:\Users\marco\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg.Essentials_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-essentials_build\bin\ffmpeg.exe"
)


def resolve_binaries(ffmpeg_arg: str | None) -> tuple[pathlib.Path, pathlib.Path]:
    if ffmpeg_arg:
        ffmpeg = pathlib.Path(ffmpeg_arg)
    elif DEFAULT_FFMPEG.exists():
        ffmpeg = DEFAULT_FFMPEG
    else:
        found = shutil.which("ffmpeg")
        if not found:
            raise FileNotFoundError("ffmpeg binary not found; pass --ffmpeg explicitly.")
        ffmpeg = pathlib.Path(found)
    ffprobe = ffmpeg.with_name("ffprobe.exe" if ffmpeg.suffix.lower() == ".exe" else "ffprobe")
    if not ffprobe.exists():
        found_probe = shutil.which("ffprobe")
        if not found_probe:
            raise FileNotFoundError("ffprobe binary not found alongside ffmpeg or in PATH.")
        ffprobe = pathlib.Path(found_probe)
    return ffmpeg, ffprobe


def run_cmd(cmd: list[str], capture: bool = False) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        check=True,
        capture_output=capture,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def probe_video(ffprobe: pathlib.Path, path: pathlib.Path) -> dict[str, object]:
    out = run_cmd(
        [
            str(ffprobe),
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-count_packets",
            "-show_entries",
            "stream=width,height,r_frame_rate,nb_read_packets,duration",
            "-of",
            "json",
            str(path),
        ],
        capture=True,
    ).stdout
    data = json.loads(out)
    stream = data["streams"][0]
    fps_num, fps_den = (int(x) for x in str(stream.get("r_frame_rate", "24/1")).split("/"))
    return {
        "width": int(stream["width"]),
        "height": int(stream["height"]),
        "fps": round(fps_num / max(1, fps_den), 3),
        "frames": int(stream.get("nb_read_packets", 0)),
        "duration_sec": round(float(stream.get("duration", 0.0)), 3),
    }


def extract_gray_pgm(ffmpeg: pathlib.Path, src: pathlib.Path, timestamp_sec: float | None, width: int = 320) -> tuple[int, int, bytes]:
    """Decode one frame (or image) to raw 8-bit grayscale PGM via FFmpeg stdout."""
    cmd = [str(ffmpeg), "-v", "error"]
    if timestamp_sec is not None:
        cmd.extend(["-ss", f"{timestamp_sec:.3f}"])
    cmd.extend(
        [
            "-i",
            str(src),
            "-vf",
            f"scale={width}:-2:flags=area,format=gray",
            "-frames:v",
            "1",
            "-f",
            "image2pipe",
            "-vcodec",
            "pgm",
            "-",
        ]
    )
    proc = subprocess.run(cmd, check=True, capture_output=True)
    raw = proc.stdout
    # Parse binary PGM header (P5\nW H\n255\n)
    idx = 0
    tokens: list[bytes] = []
    while len(tokens) < 4:
        while idx < len(raw) and raw[idx] in b" \t\r\n":
            idx += 1
        if idx < len(raw) and raw[idx] == ord("#"):
            while idx < len(raw) and raw[idx] != ord("\n"):
                idx += 1
            continue
        start = idx
        while idx < len(raw) and raw[idx] not in b" \t\r\n":
            idx += 1
        tokens.append(raw[start:idx])
    idx += 1  # single whitespace byte after maxval
    if tokens[0] != b"P5":
        raise ValueError(f"Unexpected PGM magic: {tokens[0]!r}")
    w, h = int(tokens[1]), int(tokens[2])
    pixels = raw[idx : idx + w * h]
    if len(pixels) != w * h:
        raise ValueError(f"Incomplete PGM buffer: expected {w * h}, got {len(pixels)}")
    return w, h, pixels


def compute_motion_metrics(w: int, h: int, px_a: bytes, px_b: bytes) -> dict[str, float]:
    """Compute border-stillness PSNR (camera lock) and foreground motion-shift metrics.

    - Border strip (top 18% + bottom 8% + left 6% + right 6%) measures whether the
      static tripod studio background stayed locked.
    - Signed difference in the interior (px_b - px_a) separates where the athlete
      left (negative brightness delta on dark background) vs arrived (positive
      brightness delta on dark background), giving horizontal travel % of frame!
    """
    border_sq_err = 0.0
    border_count = 0
    neg_w_sum = 0.0
    neg_x_sum = 0.0
    pos_w_sum = 0.0
    pos_x_sum = 0.0
    changed_pixels = 0
    interior_count = 0

    top_band = int(h * 0.18)
    bot_band = int(h * 0.92)
    left_band = int(w * 0.06)
    right_band = int(w * 0.94)

    for y in range(h):
        row = y * w
        is_border_y = y < top_band or y >= bot_band
        for x in range(w):
            a = px_a[row + x]
            b = px_b[row + x]
            diff = b - a
            if is_border_y or x < left_band or x >= right_band:
                border_sq_err += diff * diff
                border_count += 1
            else:
                interior_count += 1
                adiff = abs(diff)
                if adiff >= 14:
                    changed_pixels += 1
                    # Skin/shorts are brighter than the #161618 charcoal studio/slate mat:
                    # departing pixels drop in luma (diff < 0), arriving pixels rise (diff > 0).
                    if diff < 0:
                        neg_w_sum += adiff
                        neg_x_sum += x * adiff
                    else:
                        pos_w_sum += adiff
                        pos_x_sum += x * adiff

    mse = border_sq_err / max(1, border_count)
    border_psnr = 99.0 if mse < 1e-6 else round(10.0 * math.log10((255.0 * 255.0) / mse), 2)
    changed_pct = round(100.0 * changed_pixels / max(1, interior_count), 2)

    if neg_w_sum > 0 and pos_w_sum > 0:
        depart_x_pct = round(100.0 * (neg_x_sum / neg_w_sum) / w, 2)
        arrive_x_pct = round(100.0 * (pos_x_sum / pos_w_sum) / w, 2)
        shift_x_pct = round(arrive_x_pct - depart_x_pct, 2)
    else:
        depart_x_pct = 0.0
        arrive_x_pct = 0.0
        shift_x_pct = 0.0

    return {
        "border_psnr_db": border_psnr,
        "interior_changed_pct": changed_pct,
        "depart_centroid_x_pct": depart_x_pct,
        "arrive_centroid_x_pct": arrive_x_pct,
        "signed_shift_x_pct": shift_x_pct,
        "abs_shift_x_pct": round(abs(shift_x_pct), 2),
    }


def make_ghost_overlay(
    ffmpeg: pathlib.Path,
    src_a: pathlib.Path,
    t_a: float | None,
    src_b: pathlib.Path,
    t_b: float | None,
    out_jpg: pathlib.Path,
) -> None:
    cmd = [str(ffmpeg), "-y", "-v", "error"]
    if t_a is not None:
        cmd.extend(["-ss", f"{t_a:.3f}"])
    cmd.extend(["-i", str(src_a)])
    if t_b is not None:
        cmd.extend(["-ss", f"{t_b:.3f}"])
    cmd.extend(
        [
            "-i",
            str(src_b),
            "-filter_complex",
            "[0:v]scale=960:-2[a];[1:v]scale=960:-2[b];[a][b]blend=all_mode=average[out]",
            "-map",
            "[out]",
            "-frames:v",
            "1",
            "-q:v",
            "3",
            str(out_jpg),
        ]
    )
    run_cmd(cmd)


def parse_metric(stderr: str, kind: str) -> float | None:
    if kind == "ssim":
        m = re.search(r"All:([0-9.]+)", stderr)
        return round(float(m.group(1)), 4) if m else None
    if kind == "psnr":
        m = re.search(r"average:([0-9.]+|inf)", stderr)
        if not m:
            return None
        return 99.0 if m.group(1) == "inf" else round(float(m.group(1)), 2)
    return None


def cmd_audit(args: argparse.Namespace) -> None:
    ffmpeg, ffprobe = resolve_binaries(args.ffmpeg)
    src = pathlib.Path(args.input).resolve()
    out_dir = pathlib.Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    prefix = args.prefix

    meta = probe_video(ffprobe, src)
    dur = float(meta["duration_sec"])
    outputs: dict[str, str] = {}

    # 1) Full 2 fps sheet (up to 10s -> 5x4; longer -> 5x8)
    rows_2fps = 4 if dur <= 10.5 else min(8, math.ceil((dur * 2) / 5))
    sheet_2fps = out_dir / f"{prefix}_2fps.jpg"
    run_cmd(
        [
            str(ffmpeg),
            "-y",
            "-v",
            "error",
            "-i",
            str(src),
            "-vf",
            f"fps=2,scale=360:-2,tile=5x{rows_2fps}",
            "-update",
            "1",
            "-frames:v",
            "1",
            str(sheet_2fps),
        ]
    )
    outputs["sheet_2fps"] = str(sheet_2fps)

    # 2) Dense 4 fps sheets in 5-second windows (20 frames = 5x4 per window)
    part_count = max(1, math.ceil((dur - 0.1) / 5.0))
    for i in range(part_count):
        start_s = i * 5.0
        sheet_4fps = out_dir / f"{prefix}_4fps_part{i + 1}.jpg"
        run_cmd(
            [
                str(ffmpeg),
                "-y",
                "-v",
                "error",
                "-ss",
                f"{start_s:.2f}",
                "-t",
                "5.0",
                "-i",
                str(src),
                "-vf",
                "fps=4,scale=360:-2,tile=5x4",
                "-update",
                "1",
                "-frames:v",
                "1",
                str(sheet_4fps),
            ]
        )
        outputs[f"sheet_4fps_part{i + 1}"] = str(sheet_4fps)

    # 3) Ghost overlays & quantitative motion displacement (start vs mid, start vs end)
    t_start = 0.05
    t_mid = max(0.5, round(dur * 0.5, 2))
    t_end = max(0.5, round(dur - 0.15, 2))

    ghost_mid = out_dir / f"{prefix}_ghost_start_vs_mid.jpg"
    ghost_end = out_dir / f"{prefix}_ghost_start_vs_end.jpg"
    make_ghost_overlay(ffmpeg, src, t_start, src, t_mid, ghost_mid)
    make_ghost_overlay(ffmpeg, src, t_start, src, t_end, ghost_end)
    outputs["ghost_start_vs_mid"] = str(ghost_mid)
    outputs["ghost_start_vs_end"] = str(ghost_end)

    w, h, px_start = extract_gray_pgm(ffmpeg, src, t_start)
    _, _, px_mid = extract_gray_pgm(ffmpeg, src, t_mid)
    _, _, px_end = extract_gray_pgm(ffmpeg, src, t_end)

    report = {
        "input": str(src),
        "size_bytes": src.stat().st_size,
        "video": meta,
        "motion_start_vs_mid": compute_motion_metrics(w, h, px_start, px_mid),
        "motion_start_vs_end": compute_motion_metrics(w, h, px_start, px_end),
        "outputs": outputs,
    }
    report_path = pathlib.Path(args.output).resolve() if args.output else out_dir / f"{prefix}_audit_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Audit written to: {report_path}")


def cmd_compare_keyframes(args: argparse.Namespace) -> None:
    ffmpeg, _ = resolve_binaries(args.ffmpeg)
    start_img = pathlib.Path(args.start).resolve()
    end_img = pathlib.Path(args.end).resolve()
    out_dir = pathlib.Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    prefix = args.prefix

    ghost_jpg = out_dir / f"{prefix}_keyframes_ghost_50_50.jpg"
    side_jpg = out_dir / f"{prefix}_keyframes_side_by_side.jpg"
    make_ghost_overlay(ffmpeg, start_img, None, end_img, None, ghost_jpg)
    run_cmd(
        [
            str(ffmpeg),
            "-y",
            "-v",
            "error",
            "-i",
            str(start_img),
            "-i",
            str(end_img),
            "-filter_complex",
            "[0:v]scale=640:-2[a];[1:v]scale=640:-2[b];[a][b]hstack=inputs=2[out]",
            "-map",
            "[out]",
            "-frames:v",
            "1",
            "-q:v",
            "3",
            str(side_jpg),
        ]
    )

    w, h, px_a = extract_gray_pgm(ffmpeg, start_img, None)
    _, _, px_b = extract_gray_pgm(ffmpeg, end_img, None)
    metrics = compute_motion_metrics(w, h, px_a, px_b)

    report = {
        "start": str(start_img),
        "end": str(end_img),
        "metrics": metrics,
        "camera_lock_ok": metrics["border_psnr_db"] >= 34.0,
        "locomotion_travel_ok": metrics["abs_shift_x_pct"] >= 20.0,
        "outputs": {
            "ghost_50_50": str(ghost_jpg),
            "side_by_side": str(side_jpg),
        },
    }
    report_path = pathlib.Path(args.output).resolve() if args.output else out_dir / f"{prefix}_keyframes_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Keyframe comparison written to: {report_path}")


def cmd_extract_frame(args: argparse.Namespace) -> None:
    ffmpeg, _ = resolve_binaries(args.ffmpeg)
    src = pathlib.Path(args.input).resolve()
    dst = pathlib.Path(args.output).resolve()
    dst.parent.mkdir(parents=True, exist_ok=True)
    run_cmd(
        [
            str(ffmpeg),
            "-y",
            "-v",
            "error",
            "-i",
            str(src),
            "-vf",
            f"select='eq(n,{args.frame})'",
            "-fps_mode",
            "vfr",
            "-frames:v",
            "1",
            "-q:v",
            "1",
            str(dst),
        ]
    )
    print(f"Frame {args.frame} saved to: {dst} ({dst.stat().st_size:,} bytes)")


def cmd_splice_check(args: argparse.Namespace) -> None:
    ffmpeg, _ = resolve_binaries(args.ffmpeg)
    clip_a = pathlib.Path(args.clip_a).resolve()
    clip_b = pathlib.Path(args.clip_b).resolve()
    out_dir = pathlib.Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    frame_a = args.frame_a

    # 8 consecutive 24 fps seam strip (4 from end of A + 4 from start of B)
    strip_path = out_dir / f"{args.prefix}_splice_24fps.jpg"
    start_a = max(0, frame_a - 4)
    run_cmd(
        [
            str(ffmpeg),
            "-y",
            "-v",
            "error",
            "-i",
            str(clip_a),
            "-i",
            str(clip_b),
            "-filter_complex",
            (
                f"[0:v]trim=start_frame={start_a}:end_frame={frame_a},setpts=PTS-STARTPTS[a];"
                "[1:v]trim=start_frame=0:end_frame=4,setpts=PTS-STARTPTS[b];"
                "[a][b]concat=n=2:v=1:a=0,scale=420:-2,tile=4x2[out]"
            ),
            "-map",
            "[out]",
            "-frames:v",
            "1",
            str(strip_path),
        ]
    )

    ssim_proc = run_cmd(
        [
            str(ffmpeg),
            "-i",
            str(clip_a),
            "-i",
            str(clip_b),
            "-filter_complex",
            (
                f"[0:v]trim=start_frame={frame_a}:end_frame={frame_a + 1},setpts=PTS-STARTPTS[a];"
                "[1:v]trim=start_frame=0:end_frame=1,setpts=PTS-STARTPTS[b];"
                "[a][b]ssim"
            ),
            "-f",
            "null",
            "-",
        ],
        capture=True,
    )
    psnr_proc = run_cmd(
        [
            str(ffmpeg),
            "-i",
            str(clip_a),
            "-i",
            str(clip_b),
            "-filter_complex",
            (
                f"[0:v]trim=start_frame={frame_a}:end_frame={frame_a + 1},setpts=PTS-STARTPTS[a];"
                "[1:v]trim=start_frame=0:end_frame=1,setpts=PTS-STARTPTS[b];"
                "[a][b]psnr"
            ),
            "-f",
            "null",
            "-",
        ],
        capture=True,
    )
    ssim_val = parse_metric(ssim_proc.stderr, "ssim")
    psnr_val = parse_metric(psnr_proc.stderr, "psnr")
    recommend_hard_cut = bool(ssim_val is not None and psnr_val is not None and ssim_val >= 0.97 and psnr_val >= 40.0)

    report = {
        "clip_a": str(clip_a),
        "clip_b": str(clip_b),
        "frame_a": frame_a,
        "ssim": ssim_val,
        "psnr_db": psnr_val,
        "recommended_join": "hard_cut" if recommend_hard_cut else "micro_xfade_0.12s",
        "seam_strip": str(strip_path),
    }
    report_path = pathlib.Path(args.output).resolve() if args.output else out_dir / f"{args.prefix}_splice_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Splice check written to: {report_path}")


def cmd_package(args: argparse.Namespace) -> None:
    ffmpeg, ffprobe = resolve_binaries(args.ffmpeg)
    exercise_id = args.exercise_id
    public_dir = pathlib.Path(args.public_dir).resolve()
    exercise_dir = pathlib.Path(args.exercise_dir).resolve()
    scratch_dir = pathlib.Path(args.scratch_dir).resolve()
    public_dir.mkdir(parents=True, exist_ok=True)
    exercise_dir.mkdir(parents=True, exist_ok=True)
    scratch_dir.mkdir(parents=True, exist_ok=True)

    cues = [float(x.strip()) for x in args.cues.split(",") if x.strip()]
    if not cues:
        raise ValueError("--cues must provide at least one comma-separated timestamp in seconds.")

    out_mp4 = public_dir / f"{exercise_id}.mp4"
    out_webm = public_dir / f"{exercise_id}.webm"
    out_webp = public_dir / f"{exercise_id}.webp"
    mirror_mp4 = exercise_dir / f"{exercise_id}-final.mp4"

    with tempfile.TemporaryDirectory() as tmp:
        master_src = pathlib.Path(args.input).resolve()
        if args.clip_b:
            clip_b = pathlib.Path(args.clip_b).resolve()
            master_tmp = pathlib.Path(tmp) / "master.mp4"
            end_a = args.trim_a_end_frame
            end_b = args.trim_b_end_frame
            if args.two_sided_hflip:
                fc = (
                    f"[0:v]trim=start_frame=0:end_frame={end_a},setpts=PTS-STARTPTS,fps=24[a];"
                    f"[1:v]trim=start_frame=0:end_frame={end_b},setpts=PTS-STARTPTS,fps=24[b];"
                    "[a][b]concat=n=2:v=1:a=0,format=yuv420p[side1_base];"
                    "[side1_base]split=2[side1][side2_src];"
                    "[side2_src]hflip,setpts=PTS-STARTPTS[side2];"
                    f"[side1][side2]xfade=transition=fade:duration=0.35:offset={args.hflip_offset:.2f},format=yuv420p[master]"
                )
            else:
                fc = (
                    f"[0:v]trim=start_frame=0:end_frame={end_a},setpts=PTS-STARTPTS,fps=24[a];"
                    f"[1:v]trim=start_frame=0:end_frame={end_b},setpts=PTS-STARTPTS,fps=24[b];"
                    "[a][b]concat=n=2:v=1:a=0,format=yuv420p[master]"
                )
            run_cmd(
                [
                    str(ffmpeg),
                    "-y",
                    "-v",
                    "error",
                    "-i",
                    str(master_src),
                    "-i",
                    str(clip_b),
                    "-filter_complex",
                    fc,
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
                    str(master_tmp),
                ]
            )
            master_src = master_tmp

        # Compress MP4 with automatic CRF step-up if > 1024 KB
        used_crf = args.crf
        for candidate_crf in (args.crf, args.crf + 2, args.crf + 4):
            used_crf = candidate_crf
            run_cmd(
                [
                    str(ffmpeg),
                    "-y",
                    "-v",
                    "error",
                    "-i",
                    str(master_src),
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
                    str(candidate_crf),
                    "-preset",
                    "slow",
                    "-movflags",
                    "+faststart",
                    "-pix_fmt",
                    "yuv420p",
                    str(out_mp4),
                ]
            )
            if out_mp4.stat().st_size <= 1024 * 1024:
                break

        # Mirror final MP4 into exercise folder
        shutil.copy2(out_mp4, mirror_mp4)

        # WebM VP9
        run_cmd(
            [
                str(ffmpeg),
                "-y",
                "-v",
                "error",
                "-i",
                str(master_src),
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
                str(out_webm),
            ]
        )

        # Poster WebP
        run_cmd(
            [
                str(ffmpeg),
                "-y",
                "-v",
                "error",
                "-ss",
                "0.2",
                "-i",
                str(master_src),
                "-vf",
                "scale=960:540:flags=lanczos",
                "-frames:v",
                "1",
                "-c:v",
                "libwebp",
                "-quality",
                "82",
                str(out_webp),
            ]
        )

    # Render cue verification contact sheet
    cue_sheet = scratch_dir / f"audit_{exercise_id}_cues.jpg"
    cue_inputs: list[str] = []
    for t in cues:
        cue_inputs.extend(["-ss", f"{t:.2f}", "-i", str(out_mp4)])
    cols = 3 if len(cues) >= 3 else len(cues)
    rows = math.ceil(len(cues) / cols)
    scales = [f"[{i}:v]scale=420:-2[c{i}]" for i in range(len(cues))]
    # Pad grid if not exact multiple of cols
    total_slots = cols * rows
    for p in range(len(cues), total_slots):
        scales.append(f"color=c=black:s=420x236:d=0.1[c{p}]")
    row_exprs: list[str] = []
    for r in range(rows):
        tags = "".join(f"[c{r * cols + c}]" for c in range(cols))
        row_exprs.append(f"{tags}hstack=inputs={cols}[r{r}]")
    if rows == 1:
        fc_cues = ";".join(scales + row_exprs)
        map_tag = "[r0]"
    else:
        rtags = "".join(f"[r{r}]" for r in range(rows))
        fc_cues = ";".join(scales + row_exprs + [f"{rtags}vstack=inputs={rows}[out]"])
        map_tag = "[out]"
    run_cmd(
        [
            str(ffmpeg),
            "-y",
            "-v",
            "error",
            *cue_inputs,
            "-filter_complex",
            fc_cues,
            "-map",
            map_tag,
            "-frames:v",
            "1",
            str(cue_sheet),
        ]
    )

    meta = probe_video(ffprobe, out_mp4)
    mp4_kb = round(out_mp4.stat().st_size / 1024, 1)
    webm_kb = round(out_webm.stat().st_size / 1024, 1)
    webp_kb = round(out_webp.stat().st_size / 1024, 1)
    estimated_kb = math.ceil((out_mp4.stat().st_size + out_webp.stat().st_size) / 1024)

    report = {
        "exercise_id": exercise_id,
        "video": meta,
        "crf_used": used_crf,
        "sizes_kb": {"mp4": mp4_kb, "webm": webm_kb, "webp": webp_kb},
        "estimated_size_kb": estimated_kb,
        "within_1mb_budget": out_mp4.stat().st_size <= 1024 * 1024 and estimated_kb <= 1024,
        "step_cue_times_sec": cues,
        "outputs": {
            "mp4": str(out_mp4),
            "webm": str(out_webm),
            "webp": str(out_webp),
            "mirror_final_mp4": str(mirror_mp4),
            "cue_sheet": str(cue_sheet),
        },
    }
    report_path = pathlib.Path(args.output).resolve() if args.output else scratch_dir / f"package_{exercise_id}_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Packaged {exercise_id}: MP4={mp4_kb} KB, WebM={webm_kb} KB, WebP={webp_kb} KB -> {report_path}")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="ORIGO exercise video audit & packaging CLI.")
    parser.add_argument("--ffmpeg", help="Optional explicit path to ffmpeg binary.")
    sub = parser.add_subparsers(dest="command", required=True)

    p_audit = sub.add_parser("audit", help="Extract 2fps/4fps sheets, ghost overlays, and motion metrics.")
    p_audit.add_argument("--input", required=True, help="Input raw MP4 video path.")
    p_audit.add_argument("--out-dir", required=True, help="Directory for sheets and overlays.")
    p_audit.add_argument("--prefix", required=True, help="Filename prefix for outputs.")
    p_audit.add_argument("--output", help="Optional explicit JSON report path.")
    p_audit.set_defaults(func=cmd_audit)

    p_cmp = sub.add_parser("compare-keyframes", help="Verify camera stillness and real displacement between two keyframes.")
    p_cmp.add_argument("--start", required=True, help="Start keyframe image path.")
    p_cmp.add_argument("--end", required=True, help="End keyframe image path.")
    p_cmp.add_argument("--out-dir", required=True, help="Directory for overlay outputs.")
    p_cmp.add_argument("--prefix", required=True, help="Filename prefix for outputs.")
    p_cmp.add_argument("--output", help="Optional explicit JSON report path.")
    p_cmp.set_defaults(func=cmd_compare_keyframes)

    p_ext = sub.add_parser("extract-frame", help="Extract exact frame index as max-quality JPEG.")
    p_ext.add_argument("--input", required=True, help="Input MP4 path.")
    p_ext.add_argument("--frame", type=int, required=True, help="Zero-based frame index (e.g. 119).")
    p_ext.add_argument("--output", required=True, help="Destination JPEG path.")
    p_ext.set_defaults(func=cmd_extract_frame)

    p_spl = sub.add_parser("splice-check", help="Check SSIM/PSNR and 24fps seam strip between two clips.")
    p_spl.add_argument("--clip-a", required=True, help="First clip (outgoing).")
    p_spl.add_argument("--clip-b", required=True, help="Second clip (returning).")
    p_spl.add_argument("--frame-a", type=int, default=119, help="Frame index in clip-a matching clip-b frame 0.")
    p_spl.add_argument("--out-dir", required=True, help="Output directory for seam strip & JSON.")
    p_spl.add_argument("--prefix", required=True, help="Filename prefix.")
    p_spl.add_argument("--output", help="Optional explicit JSON report path.")
    p_spl.set_defaults(func=cmd_splice_check)

    p_pkg = sub.add_parser("package", help="Compress MP4/WebM/WebP, mirror final MP4, and render cue sheet.")
    p_pkg.add_argument("--exercise-id", required=True, help="Canonical exercise ID (e.g. dns-leopard-crawl).")
    p_pkg.add_argument("--input", required=True, help="Single clip or outgoing Clip A.")
    p_pkg.add_argument("--clip-b", help="Optional returning Clip B to concatenate with Clip A.")
    p_pkg.add_argument("--trim-a-end-frame", type=int, default=119, help="Exclusive end frame for Clip A.")
    p_pkg.add_argument("--trim-b-end-frame", type=int, default=118, help="Exclusive end frame for Clip B.")
    p_pkg.add_argument("--two-sided-hflip", action="store_true", help="Append hflip Side 2 via 0.35s crossfade.")
    p_pkg.add_argument("--hflip-offset", type=float, default=9.52, help="Crossfade offset in seconds for hflip Side 2.")
    p_pkg.add_argument("--cues", required=True, help="Comma-separated step_cue_times_sec (e.g. 0.5,1.8,3.2,5.0,7.0,8.6).")
    p_pkg.add_argument("--crf", type=int, default=24, help="Starting x264 CRF (auto-steps up if > 1024 KB).")
    p_pkg.add_argument("--public-dir", required=True, help="App pilot video dir (origo-app/public/videos/pilot).")
    p_pkg.add_argument("--exercise-dir", required=True, help="Exercise folder for `<id>-final.mp4` mirror copy.")
    p_pkg.add_argument("--scratch-dir", required=True, help="Scratch directory for cue sheet & JSON report.")
    p_pkg.add_argument("--output", help="Optional explicit JSON report path.")
    p_pkg.set_defaults(func=cmd_package)

    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    try:
        args.func(args)
        return 0
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
