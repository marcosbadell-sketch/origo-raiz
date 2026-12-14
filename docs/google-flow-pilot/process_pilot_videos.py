import os
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
OUT_DIR = ROOT.parent.parent / "origo-app" / "public" / "videos" / "pilot"
RAW_FLAT = ROOT / "raw"

PILOT_ENTRIES = [
    ("01", "dns-hard-rolling"),
    ("02", "dns-leopard-crawl"),
    ("03", "dns-quadruped-rocking"),
    ("04", "dns-naked-turkish-getup"),
    ("05", "dns-shin-box-flow"),
    ("06", "contrology-standing-rolldown"),
    ("07", "contrology-shoulder-bridge"),
    ("08", "contrology-swan-dive"),
    ("09", "primal-predator-uncoil"),
    ("10", "primal-crab-to-panther"),
    ("11", "primal-spine-wave"),
    ("12", "mob-cossack-squat-flow"),
    ("13", "elastic-adumu-jumps"),
    ("14", "leon-hindu-pushups"),
    ("15", "leon-pullups-passive-hang"),
]


def find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    local_app = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        pathlib.Path(local_app) / "Microsoft" / "WinGet" / "Links" / "ffmpeg.exe",
    ]
    pkg_dir = pathlib.Path(local_app) / "Microsoft" / "WinGet" / "Packages"
    if pkg_dir.exists():
        candidates.extend(pkg_dir.rglob("ffmpeg.exe"))
    for c in candidates:
        if c.exists():
            return str(c)
    raise FileNotFoundError("ffmpeg not found in PATH or WinGet packages.")


def main() -> None:
    ffmpeg = find_ffmpeg()
    print(f"Using ffmpeg: {ffmpeg}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    processed = 0
    total_mp4_bytes = 0
    warnings: list[str] = []

    for num, ex_id in PILOT_ENTRIES:
        folder_raw = ROOT / "exercises" / f"{num}-{ex_id}" / "raw" / f"{ex_id}.mp4"
        flat_raw = RAW_FLAT / f"{ex_id}.mp4"
        src = folder_raw if folder_raw.exists() else (flat_raw if flat_raw.exists() else None)
        if src is None:
            print(f"[PENDIENTE] {num}-{ex_id}")
            continue

        mp4_out = OUT_DIR / f"{ex_id}.mp4"
        webm_out = OUT_DIR / f"{ex_id}.webm"
        poster_out = OUT_DIR / f"{ex_id}.webp"
        scale_filter = "scale='min(960,iw)':-2:flags=lanczos,fps=24"

        print(f"[PROCESANDO] {num}-{ex_id} ...")

        # 1) MP4 H.264 (iOS Safari + Android, sin audio, faststart)
        subprocess.run(
            [
                ffmpeg, "-y", "-i", str(src), "-an",
                "-vf", scale_filter,
                "-c:v", "libx264", "-profile:v", "main", "-level", "3.1",
                "-pix_fmt", "yuv420p", "-crf", "24", "-preset", "slow",
                "-movflags", "+faststart",
                str(mp4_out),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # 2) WebM VP9 ligero (sin audio)
        subprocess.run(
            [
                ffmpeg, "-y", "-i", str(src), "-an",
                "-vf", scale_filter,
                "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1",
                str(webm_out),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # 3) Póster WebP en t=0.2s
        subprocess.run(
            [
                ffmpeg, "-y", "-ss", "0.2", "-i", str(src), "-vframes", "1",
                "-vf", "scale='min(960,iw)':-2:flags=lanczos",
                "-c:v", "libwebp", "-quality", "78",
                str(poster_out),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        mp4_kb = mp4_out.stat().st_size / 1024
        webm_kb = webm_out.stat().st_size / 1024
        poster_kb = poster_out.stat().st_size / 1024
        total_mp4_bytes += mp4_out.stat().st_size
        processed += 1

        print(f"  -> OK: MP4={mp4_kb:.1f} KB | WebM={webm_kb:.1f} KB | Poster={poster_kb:.1f} KB")
        if mp4_kb > 1024:
            warnings.append(f"{ex_id}.mp4 supera 1024 KB ({mp4_kb:.1f} KB)")
        if poster_kb > 40:
            warnings.append(f"{ex_id}.webp supera 40 KB ({poster_kb:.1f} KB)")

    print(f"\nResumen: {processed} / {len(PILOT_ENTRIES)} clips procesados (Total MP4: {total_mp4_bytes / (1024 * 1024):.2f} MB)")
    for w in warnings:
        print(f"  AVISO: {w}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
