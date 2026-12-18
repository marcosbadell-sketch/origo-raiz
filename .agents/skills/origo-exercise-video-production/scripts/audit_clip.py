"""ORIGO (RAÍZ) — Forensic Video Audit, Prompt Validation, Sync Check & Packaging CLI.

Reads all canonical thresholds, prompt budgets, and encoding specs directly from
`../references/standards.json` so the skill docs and this CLI share a single
source of truth (zero hardcoded threshold drift).

Subcommands:
  - audit             : Extract 2 fps + 4 fps contact sheets, 50/50 ghost overlays
                        (start vs peak/mid/end), timeline shift profile every 0.5 s,
                        border-stillness PSNR, and quantitative locomotion verdict.
  - compare-keyframes : Compare start-frame vs end-frame (50/50 ghost overlay,
                        border-stillness PSNR, centroid displacement %).
  - extract-frame     : Extract exact frame index N as max-quality JPEG (-q:v 1).
  - splice-check      : Measure SSIM/PSNR at a two-clip join and render an 8-frame
                        24 fps consecutive seam strip.
  - package           : Join optional 2 clips (hard_cut or xfade for 2x10s -> 20s,
                        or optional hflip), compress MP4 (auto-stepping CRF to stay
                        <= 1024 KB), WebM, WebP, mirror `<id>-final.mp4`, and render
                        the Phase-1 cue verification sheet.
  - inspect-exercise  : Exercise-agnostic inspector reading ANY exercise (1..113+)
                        from `origo-app/src/data/guides/*.ts` & `catalog/*.ts`,
                        inferring symmetric (1x10s) vs bilateral (2x10s -> 20s),
                        equipment, and candidate `step_cue_times_sec` skeleton.
  - check-prompt      : Validate word count (110-180 when Inicio is attached) and
                        flag excessive negative/freezing phrases in a Gate 0 prompt.
  - check-sync        : Cross-check consistency across `standards.json`, `SKILL.md`,
                        `references/*.md` (verifying exercise-agnostic rules),
                        `PLAYBOOK-PRODUCCION.md` (verifying zero duplicated
                        technical thresholds), and an optional prompt file.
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

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
SKILL_DIR = SCRIPT_DIR.parent
STANDARDS_PATH = SKILL_DIR / "references" / "standards.json"
REPO_ROOT = SKILL_DIR.parents[2]
PLAYBOOK_PATH = REPO_ROOT / "docs" / "google-flow-pilot" / "PLAYBOOK-PRODUCCION.md"

DEFAULT_FFMPEG = pathlib.Path(
    r"C:\Users\marco\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg.Essentials_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-essentials_build\bin\ffmpeg.exe"
)


def load_standards() -> dict[str, object]:
    if not STANDARDS_PATH.exists():
        raise FileNotFoundError(f"Canonical standards file missing: {STANDARDS_PATH}")
    return json.loads(STANDARDS_PATH.read_text(encoding="utf-8"))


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


def extract_gray_pgm(
    ffmpeg: pathlib.Path, src: pathlib.Path, timestamp_sec: float | None, width: int = 320
) -> tuple[int, int, bytes]:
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
    idx += 1
    if tokens[0] != b"P5":
        raise ValueError(f"Unexpected PGM magic: {tokens[0]!r}")
    w, h = int(tokens[1]), int(tokens[2])
    pixels = raw[idx : idx + w * h]
    if len(pixels) != w * h:
        raise ValueError(f"Incomplete PGM buffer: expected {w * h}, got {len(pixels)}")
    return w, h, pixels


def compute_motion_metrics(w: int, h: int, px_a: bytes, px_b: bytes) -> dict[str, float]:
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


def extract_active_prompt_text(path: pathlib.Path) -> str:
    lines = [
        ln.strip()
        for ln in path.read_text(encoding="utf-8").splitlines()
        if ln.strip() and not ln.strip().startswith("#")
    ]
    return " ".join(lines)


def detect_endpoints_from_prompt_file(path: pathlib.Path) -> tuple[bool, bool, str | None, str | None]:
    """Return (end_anchored, identical_endpoints, start_label, end_label) parsed from # header lines."""
    start_label: str | None = None
    end_label: str | None = None
    for ln in path.read_text(encoding="utf-8").splitlines():
        s = ln.strip()
        if not s.startswith("#"):
            continue
        ms = re.search(r"(?:\|\s*|\b)Inicio\s*=\s*([^|(\n]+)", s, flags=re.IGNORECASE)
        if ms and not start_label:
            cand = ms.group(1).strip()
            if cand:
                start_label = cand
        me = re.search(r"(?:\|\s*|\b)Fin\s*=\s*([^|(\n]+)", s, flags=re.IGNORECASE)
        if me and not end_label:
            cand = me.group(1).strip()
            if cand:
                end_label = cand
    end_empty = not end_label or bool(
        re.match(r"^(?:vac[ií]o|none|empty|sin\s+fin|null|-)\b", end_label.strip().lower())
    )
    end_anchored = not end_empty
    identical = bool(
        end_anchored
        and start_label
        and end_label
        and start_label.strip().lower() == end_label.strip().lower()
    )
    return end_anchored, identical, start_label, end_label


def detect_end_anchored_from_prompt_file(path: pathlib.Path) -> bool:
    return detect_endpoints_from_prompt_file(path)[0]


_WORD_NUMBERS = {
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "six": 6,
    "seven": 7,
    "eight": 8,
    "nine": 9,
    "ten": 10,
    "eleven": 11,
    "twelve": 12,
}


def analyze_prompt(
    text: str,
    standards: dict[str, object],
    motion_type: str = "dynamic",
    end_anchored: bool = False,
    coordination: str = "auto",
    identical_endpoints: bool = False,
) -> dict[str, object]:
    words = re.findall(r"\S+", text.strip())
    word_count = len(words)
    w_min = int(standards["prompt_words_with_start_frame_min"])
    w_max = int(standards["prompt_words_with_start_frame_max"])
    max_neg = int(standards["prompt_max_negation_hits"])

    neg_matches = re.findall(r"\b(?:zero|never|do not|don't|without|avoid)\b", text, flags=re.IGNORECASE)

    static_patterns = list(standards.get("prompt_forbidden_static_anchors", []))
    static_anchor_hits: list[str] = []
    for pat in static_patterns:
        for hit in re.findall(pat, text, flags=re.IGNORECASE):
            static_anchor_hits.append(hit if isinstance(hit, str) else " ".join(hit))

    pillars_cfg = dict(standards.get("prompt_kinematic_pillars", {}))
    pillar_matches: dict[str, list[str]] = {}
    for pillar_name, vocab in pillars_cfg.items():
        found = sorted(
            {
                m.group(0).lower()
                for m in re.finditer(
                    r"\b(?:" + "|".join(re.escape(w) for w in vocab) + r")\b",
                    text,
                    flags=re.IGNORECASE,
                )
            }
        )
        pillar_matches[pillar_name] = found

    has_limbs = len(pillar_matches.get("limbs_and_supports", [])) >= 2
    has_transfer = len(pillar_matches.get("weight_transfer_and_contact", [])) >= 2
    has_progression = len(pillar_matches.get("locomotion_progression", [])) >= 2

    # 1) Single laterality vocabulary per prompt (camera near/far vs anatomical left/right)
    cam_tokens = [str(t) for t in standards.get("laterality_camera_system_tokens", ["near", "far", "foreground", "background"])]
    anat_tokens = [str(t) for t in standards.get("laterality_anatomical_system_tokens", ["left", "right"])]
    limb_nouns = [str(t) for t in standards.get("laterality_limb_nouns", ["hand", "palm", "arm", "foot", "forefoot", "toe", "toes", "leg", "knee", "hip", "shoulder"])]
    cam_re = "|".join(re.escape(t) for t in cam_tokens)
    anat_re = "|".join(re.escape(t) for t in anat_tokens)
    limb_re = "|".join(re.escape(t) for t in limb_nouns)

    hybrid_pat = re.compile(
        rf"\b(?:(?:{cam_re})\s+(?:{anat_re})|(?:{anat_re})\s+(?:{cam_re}))\s+(?:{limb_re})\b",
        flags=re.IGNORECASE,
    )
    cam_limb_pat = re.compile(
        rf"\b(?:{cam_re})(?:\s+(?:{anat_re}))?\s+(?:{limb_re})\b"
        rf"|\b(?:his|her|their|the\s+athlete(?:'s)?)\s+(?:{cam_re})\s+side\b",
        flags=re.IGNORECASE,
    )
    anat_limb_pat = re.compile(
        rf"\b(?:{anat_re})(?:\s+(?:{cam_re}))?\s+(?:{limb_re})\b"
        rf"|\b(?:his|her|their|the\s+athlete(?:'s)?)\s+(?:{anat_re})\s+side\b",
        flags=re.IGNORECASE,
    )
    hybrid_hits = [m.group(0).lower() for m in hybrid_pat.finditer(text)]
    cam_limb_hits = [m.group(0).lower() for m in cam_limb_pat.finditer(text)]
    anat_limb_hits = [m.group(0).lower() for m in anat_limb_pat.finditer(text)]
    laterality_mixed = bool(hybrid_hits) or (bool(cam_limb_hits) and bool(anat_limb_hits))
    if laterality_mixed:
        detected_laterality = "mixed"
    elif cam_limb_hits:
        detected_laterality = "near_far"
    elif anat_limb_hits:
        detected_laterality = "left_right"
    else:
        detected_laterality = "none"

    # 2) Coordination mode detection (auto | contralateral | unilateral | symmetric)
    if coordination == "auto":
        if re.search(
            r"\b(?:contralateral|diagonal|diagonally|crawl|crawls|crawling|quadruped|all\s+fours|bird[- ]?dog|opposite\s+(?:hand|palm|arm|foot|forefoot|leg|knee))\b",
            text,
            flags=re.IGNORECASE,
        ):
            effective_coordination = "contralateral"
        elif cam_limb_hits or anat_limb_hits or re.search(
            r"\b(?:unilateral|single[- ]leg|single[- ]arm|one[- ]arm|one[- ]leg)\b",
            text,
            flags=re.IGNORECASE,
        ):
            effective_coordination = "unilateral"
        else:
            effective_coordination = "symmetric"
    else:
        effective_coordination = coordination

    laterality_ok = not laterality_mixed

    # 3) Diagonal pair coupling & cadence (3-4 broad cycles in 10 s for contralateral)
    c_min = int(standards.get("contralateral_cycles_per_10s_min", 3))
    c_max = int(standards.get("contralateral_cycles_per_10s_max", 4))
    diagonal_required = bool(standards.get("contralateral_diagonal_pair_required", True))
    is_contralateral = effective_coordination == "contralateral"

    upper = r"(?:hand|palm|arm)"
    lower = r"(?:foot|forefoot|toes?|leg|knee)"
    poss = r"(?:(?:his|her|their)\s+)?"
    diag_pair_pat = re.compile(
        rf"\b(?:"
        rf"(?:indivisible\s+)?(?:diagonal|contralateral)\s+pairs?"
        rf"|opposite\s+{upper}\s+and\s+{poss}{lower}"
        rf"|opposite\s+{lower}\s+and\s+{poss}{upper}"
        rf"|(?:near|foreground|closer|camera-side)\s+{upper}\s+and\s+{poss}(?:far|background|farther|away-side)\s+{lower}"
        rf"|(?:far|background|farther|away-side)\s+{upper}\s+and\s+{poss}(?:near|foreground|closer|camera-side)\s+{lower}"
        rf"|left\s+{upper}\s+and\s+{poss}right\s+{lower}"
        rf"|right\s+{upper}\s+and\s+{poss}left\s+{lower}"
        rf")\b",
        flags=re.IGNORECASE,
    )
    simul_pat = re.compile(
        r"\b(?:(?:exact\s+)?same\s+instant|simultaneously|simultaneous|in\s+unison|at\s+once|"
        r"locked\s+together|together\s+as\s+(?:one|a\s+single(?:\s+unit)?)|"
        r"indivisible\s+(?:diagonal\s+)?pair|as\s+one\s+(?:unit|diagonal\s+pair))\b",
        flags=re.IGNORECASE,
    )
    num_words_re = "|".join(_WORD_NUMBERS.keys())
    cycle_pat = re.compile(
        rf"\b(\d+|{num_words_re})\s+(?:(?:[\w,-]+)\s+){{0,3}}(?:cycles?|strides?|diagonal\s+(?:steps?|pairs?)|contralateral\s+(?:steps?|pairs?))\b",
        flags=re.IGNORECASE,
    )
    diagonal_pair_hits = [m.group(0).lower() for m in diag_pair_pat.finditer(text)]
    simultaneity_hits = [m.group(0).lower() for m in simul_pat.finditer(text)]
    cycle_counts_found: list[dict[str, object]] = []
    for m in cycle_pat.finditer(text):
        raw_num = m.group(1).lower()
        val = int(raw_num) if raw_num.isdigit() else _WORD_NUMBERS[raw_num]
        cycle_counts_found.append({"count": val, "phrase": m.group(0)})

    if is_contralateral and diagonal_required:
        diagonal_pair_ok = len(diagonal_pair_hits) >= 1 and len(simultaneity_hits) >= 1
        cadence_ok = all(c_min <= int(item["count"]) <= c_max for item in cycle_counts_found) if cycle_counts_found else True
        diagonal_coupling_ok = diagonal_pair_ok and cadence_ok
    else:
        diagonal_pair_ok = True
        cadence_ok = True
        diagonal_coupling_ok = True

    # 4) Rigid absolute travel distances when Fin (end-frame.jpg) is anchored
    dist_policy = str(standards.get("prompt_rigid_distance_when_end_anchored", "forbid")).lower()
    dist_pat = re.compile(
        r"~?\b\d+(?:[.,–-]\d+)?\s*(?:meters?|metres?|centimeters?|centimetres?|millimeters?|millimetres?|inches?|yards?|m|cm|mm|ft)\b",
        flags=re.IGNORECASE,
    )
    rigid_travel_hits: list[str] = []
    postural_clearance_hits: list[str] = []
    for m in dist_pat.finditer(text):
        token = m.group(0)
        before = text[max(0, m.start() - 36) : m.start()].lower()
        after = text[m.end() : min(len(text), m.end() + 36)].lower()
        is_postural = bool(
            re.match(r"\s*(?:off|above|from|below)\s+(?:the\s+)?(?:mat|floor|ground|tatami|head|crown)\b", after)
            or (re.search(r"\bknees?\s+(?:hovering|skimming|lifted|suspended)?\s*$", before) and re.match(r"\s*(?:off|above|low)\b", after))
        )
        if is_postural:
            postural_clearance_hits.append(token)
        else:
            rigid_travel_hits.append(token)

    if end_anchored and dist_policy == "forbid":
        rigid_distances_ok = len(rigid_travel_hits) == 0
    else:
        rigid_distances_ok = True

    within_budget = w_min <= word_count <= w_max
    negations_ok = len(neg_matches) <= max_neg
    # For static/isometric holds, static anchors are advisory; for dynamic/locomotion, strictly forbidden.
    static_anchors_ok = True if motion_type == "static" else len(static_anchor_hits) == 0
    if motion_type == "locomotion":
        kinematics_ok = has_limbs and has_transfer and has_progression
    elif motion_type == "dynamic":
        kinematics_ok = has_limbs and has_transfer
    else:
        kinematics_ok = has_limbs

    warnings: list[str] = []
    errors: list[str] = []
    if motion_type == "dynamic" and not has_progression:
        warnings.append("No directional travel/progression cue detected (OK if in-place sagittal/spinal exercise; required for locomotion).")
    if not within_budget:
        errors.append(f"Word count {word_count} outside budget [{w_min}, {w_max}].")
    if not negations_ok:
        errors.append(f"Too many negations ({len(neg_matches)} > {max_neg}): {neg_matches}.")
    if not static_anchors_ok:
        errors.append(f"Forbidden static-anchor phrases found: {static_anchor_hits}.")
    if not kinematics_ok:
        errors.append(f"Missing required kinematic pillars for motion_type='{motion_type}'.")
    if laterality_mixed:
        errors.append(
            f"Mixed laterality vocabulary in prompt (use ONLY near/far OR left/right on limbs). "
            f"hybrids={hybrid_hits}, near_far={cam_limb_hits}, left_right={anat_limb_hits}."
        )
    elif effective_coordination in ("contralateral", "unilateral") and detected_laterality == "none" and has_limbs:
        warnings.append(
            f"Coordination is '{effective_coordination}' without explicit limb laterality labels (near/far or left/right)."
        )
    if is_contralateral and diagonal_required:
        if not diagonal_pair_ok:
            errors.append(
                "Contralateral prompt must couple opposite limbs as an indivisible diagonal pair moving in the same instant "
                f"(pairs_found={diagonal_pair_hits}, simultaneity_found={simultaneity_hits})."
            )
        if not cadence_ok:
            errors.append(
                f"Contralateral cadence outside {c_min}–{c_max} broad cycles in 10 s: {cycle_counts_found}."
            )
        elif not cycle_counts_found:
            warnings.append(f"No explicit cycle count stated (recommended: {c_min}–{c_max} broad diagonal cycles in 10 s).")
    if rigid_travel_hits:
        if end_anchored and dist_policy == "forbid":
            errors.append(
                f"Rigid absolute travel distances forbidden when Fin (end-frame.jpg) is anchored: {rigid_travel_hits}."
            )
        else:
            warnings.append(
                f"Absolute travel distances detected ({rigid_travel_hits}); omit if Fin (end-frame.jpg) is anchored."
            )
    if end_anchored and postural_clearance_hits:
        warnings.append(
            f"Postural clearance measurements found ({postural_clearance_hits}); prefer qualitative cues if already shown in start/end frames."
        )
    forbid_identical = bool(standards.get("forbid_identical_start_end_frames", True))
    endpoints_ok = True if (motion_type == "static" or not forbid_identical) else (not identical_endpoints)
    if not endpoints_ok:
        errors.append(
            "Identical Inicio == Fin keyframes detected in header: forbidden for dynamic/locomotion clips in Omni 1.2 Flash "
            "(acts as a static magnet and collapses ROM). Use Gate 0B peak-pose keyframe + 2x5s (Inicio != Fin)."
        )

    passed = (
        within_budget
        and negations_ok
        and static_anchors_ok
        and kinematics_ok
        and laterality_ok
        and diagonal_coupling_ok
        and rigid_distances_ok
        and endpoints_ok
    )

    return {
        "motion_type": motion_type,
        "coordination_requested": coordination,
        "coordination_effective": effective_coordination,
        "end_anchored": end_anchored,
        "word_count": word_count,
        "budget_words": [w_min, w_max],
        "within_word_budget": within_budget,
        "negation_count": len(neg_matches),
        "negation_limit": max_neg,
        "negations_found": neg_matches,
        "negations_ok": negations_ok,
        "static_anchor_hits": static_anchor_hits,
        "static_anchors_ok": static_anchors_ok,
        "laterality": {
            "detected_system": detected_laterality,
            "mixed": laterality_mixed,
            "hybrid_hits": hybrid_hits,
            "near_far_limb_hits": cam_limb_hits,
            "left_right_limb_hits": anat_limb_hits,
            "ok": laterality_ok,
        },
        "diagonal_coupling": {
            "applicable": is_contralateral and diagonal_required,
            "diagonal_pair_hits": diagonal_pair_hits,
            "simultaneity_hits": simultaneity_hits,
            "diagonal_pair_ok": diagonal_pair_ok,
            "cycle_counts_found": cycle_counts_found,
            "recommended_cycles_10s": [c_min, c_max],
            "cadence_ok": cadence_ok,
            "ok": diagonal_coupling_ok,
        },
        "rigid_distances": {
            "policy_when_end_anchored": dist_policy,
            "end_anchored": end_anchored,
            "rigid_travel_hits": rigid_travel_hits,
            "postural_clearance_hits": postural_clearance_hits,
            "ok": rigid_distances_ok,
        },
        "endpoints": {
            "forbid_identical": forbid_identical,
            "identical_start_end": identical_endpoints,
            "ok": endpoints_ok,
        },
        "kinematic_pillars": {
            "limbs_and_supports_ok": has_limbs,
            "weight_transfer_and_contact_ok": has_transfer,
            "locomotion_progression_ok": has_progression,
            "matched_terms": pillar_matches,
        },
        "kinematics_ok": kinematics_ok,
        "errors": errors,
        "warnings": warnings,
        "passed": passed,
    }


def cmd_audit(args: argparse.Namespace) -> None:
    std = load_standards()
    ffmpeg, ffprobe = resolve_binaries(args.ffmpeg)
    src = pathlib.Path(args.input).resolve()
    out_dir = pathlib.Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    prefix = args.prefix

    meta = probe_video(ffprobe, src)
    dur = float(meta["duration_sec"])
    outputs: dict[str, str] = {}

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

    t_start = 0.05
    t_mid = max(0.5, round(dur * 0.5, 2))
    t_end = max(0.5, round(dur - 0.15, 2))

    w, h, px_start = extract_gray_pgm(ffmpeg, src, t_start)
    _, _, px_mid = extract_gray_pgm(ffmpeg, src, t_mid)
    _, _, px_end = extract_gray_pgm(ffmpeg, src, t_end)

    metrics_mid = compute_motion_metrics(w, h, px_start, px_mid)
    metrics_end = compute_motion_metrics(w, h, px_start, px_end)

    scan_times: list[float] = []
    t_cur = 0.5
    while t_cur < dur - 0.15:
        scan_times.append(round(t_cur, 2))
        t_cur += 0.5
    if t_end not in scan_times:
        scan_times.append(t_end)

    best_peak_t = t_mid
    best_peak_metrics = metrics_mid
    min_border_psnr = min(metrics_mid["border_psnr_db"], metrics_end["border_psnr_db"])
    timeline_shift_profile: list[dict[str, float]] = []

    for ts in scan_times:
        if abs(ts - t_mid) < 0.02:
            m = metrics_mid
        elif abs(ts - t_end) < 0.02:
            m = metrics_end
        else:
            _, _, px_ts = extract_gray_pgm(ffmpeg, src, ts)
            m = compute_motion_metrics(w, h, px_start, px_ts)
        min_border_psnr = min(min_border_psnr, m["border_psnr_db"])
        timeline_shift_profile.append(
            {
                "t_sec": ts,
                "signed_shift_x_pct": m["signed_shift_x_pct"],
                "abs_shift_x_pct": m["abs_shift_x_pct"],
                "border_psnr_db": m["border_psnr_db"],
            }
        )
        if m["abs_shift_x_pct"] > best_peak_metrics["abs_shift_x_pct"]:
            best_peak_t = ts
            best_peak_metrics = m

    ghost_peak = out_dir / f"{prefix}_ghost_start_vs_peak.jpg"
    ghost_mid = out_dir / f"{prefix}_ghost_start_vs_mid.jpg"
    ghost_end = out_dir / f"{prefix}_ghost_start_vs_end.jpg"
    make_ghost_overlay(ffmpeg, src, t_start, src, best_peak_t, ghost_peak)
    make_ghost_overlay(ffmpeg, src, t_start, src, t_mid, ghost_mid)
    make_ghost_overlay(ffmpeg, src, t_start, src, t_end, ghost_end)
    outputs["ghost_start_vs_peak"] = str(ghost_peak)
    outputs["ghost_start_vs_mid"] = str(ghost_mid)
    outputs["ghost_start_vs_end"] = str(ghost_end)

    pass_pct = float(std["locomotion_travel_pass_pct"])
    warn_pct = float(std["locomotion_travel_warn_pct"])
    border_min = float(std["border_psnr_min_db"])

    peak_travel = best_peak_metrics["abs_shift_x_pct"]
    if peak_travel >= pass_pct:
        locomotion_grade = "PASS"
    elif peak_travel >= warn_pct:
        locomotion_grade = "WARN"
    else:
        locomotion_grade = "FAIL_STATIC"

    report = {
        "standards_version": std["version"],
        "input": str(src),
        "size_bytes": src.stat().st_size,
        "video": meta,
        "motion_start_vs_mid": metrics_mid,
        "motion_start_vs_peak": {"t_peak_sec": best_peak_t, **best_peak_metrics},
        "motion_start_vs_end": metrics_end,
        "verdict": {
            "camera_lock_ok": min_border_psnr >= border_min,
            "min_border_psnr_db": round(min_border_psnr, 2),
            "t_peak_sec": best_peak_t,
            "peak_travel_x_pct": peak_travel,
            "locomotion_grade": locomotion_grade,
            "return_residual_shift_x_pct": metrics_end["abs_shift_x_pct"],
        },
        "timeline_shift_profile": timeline_shift_profile,
        "outputs": outputs,
    }
    report_path = pathlib.Path(args.output).resolve() if args.output else out_dir / f"{prefix}_audit_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Audit written to: {report_path}")


def cmd_compare_keyframes(args: argparse.Namespace) -> None:
    std = load_standards()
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
        "standards_version": std["version"],
        "start": str(start_img),
        "end": str(end_img),
        "metrics": metrics,
        "camera_lock_ok": metrics["border_psnr_db"] >= float(std["border_psnr_min_db"]),
        "locomotion_travel_ok": metrics["abs_shift_x_pct"] >= float(std["locomotion_travel_pass_pct"]),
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
    std = load_standards()
    ffmpeg, _ = resolve_binaries(args.ffmpeg)
    clip_a = pathlib.Path(args.clip_a).resolve()
    clip_b = pathlib.Path(args.clip_b).resolve()
    out_dir = pathlib.Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    frame_a = args.frame_a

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
    ssim_min = float(std["splice_ssim_min"])
    psnr_min = float(std["splice_psnr_min_db"])
    micro_xf = float(std["splice_micro_xfade_sec"])
    recommend_hard_cut = bool(
        ssim_val is not None and psnr_val is not None and ssim_val >= ssim_min and psnr_val >= psnr_min
    )

    report = {
        "standards_version": std["version"],
        "clip_a": str(clip_a),
        "clip_b": str(clip_b),
        "frame_a": frame_a,
        "ssim": ssim_val,
        "psnr_db": psnr_val,
        "thresholds": {"ssim_min": ssim_min, "psnr_min_db": psnr_min},
        "recommended_join": "hard_cut" if recommend_hard_cut else f"micro_xfade_{micro_xf:.2f}s",
        "seam_strip": str(strip_path),
    }
    report_path = pathlib.Path(args.output).resolve() if args.output else out_dir / f"{args.prefix}_splice_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Splice check written to: {report_path}")


def cmd_package(args: argparse.Namespace) -> None:
    std = load_standards()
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

    prod_w = int(std["production_width"])
    prod_h = int(std["production_height"])
    prod_fps = int(std["production_fps"])
    max_kb = int(std["production_mp4_max_kb"])
    max_bytes = max_kb * 1024
    start_crf = args.crf if args.crf is not None else int(std["production_default_crf"])

    out_mp4 = public_dir / f"{exercise_id}.mp4"
    out_webm = public_dir / f"{exercise_id}.webm"
    out_webp = public_dir / f"{exercise_id}.webp"
    mirror_mp4 = exercise_dir / f"{exercise_id}-final.mp4"

    with tempfile.TemporaryDirectory() as tmp:
        master_src = pathlib.Path(args.input).resolve()
        if args.clip_b:
            clip_b = pathlib.Path(args.clip_b).resolve()
            meta_a = probe_video(ffprobe, master_src)
            meta_b = probe_video(ffprobe, clip_b)
            end_a = args.trim_a_end_frame if args.trim_a_end_frame > 0 else int(meta_a["frames"])
            end_b = args.trim_b_end_frame if args.trim_b_end_frame > 0 else int(meta_b["frames"])
            master_tmp = pathlib.Path(tmp) / "master.mp4"

            if args.two_sided_hflip:
                xf_dur = float(std["bilateral_crossfade_sec"])
                fc = (
                    f"[0:v]trim=start_frame=0:end_frame={end_a},setpts=PTS-STARTPTS,fps={prod_fps}[a];"
                    f"[1:v]trim=start_frame=0:end_frame={end_b},setpts=PTS-STARTPTS,fps={prod_fps}[b];"
                    "[a][b]concat=n=2:v=1:a=0,format=yuv420p[side1_base];"
                    "[side1_base]split=2[side1][side2_src];"
                    "[side2_src]hflip,setpts=PTS-STARTPTS[side2];"
                    f"[side1][side2]xfade=transition=fade:duration={xf_dur:.2f}:offset={args.hflip_offset:.2f},format=yuv420p[master]"
                )
            elif args.join_mode == "xfade":
                xf_dur = args.join_xfade_sec if args.join_xfade_sec is not None else float(std["bilateral_crossfade_sec"])
                offset_s = max(0.5, round((end_a / prod_fps) - xf_dur, 3))
                fc = (
                    f"[0:v]trim=start_frame=0:end_frame={end_a},setpts=PTS-STARTPTS,fps={prod_fps},format=yuv420p[a];"
                    f"[1:v]trim=start_frame=0:end_frame={end_b},setpts=PTS-STARTPTS,fps={prod_fps},format=yuv420p[b];"
                    f"[a][b]xfade=transition=fade:duration={xf_dur:.2f}:offset={offset_s:.3f},format=yuv420p[master]"
                )
            else:
                fc = (
                    f"[0:v]trim=start_frame=0:end_frame={end_a},setpts=PTS-STARTPTS,fps={prod_fps}[a];"
                    f"[1:v]trim=start_frame=0:end_frame={end_b},setpts=PTS-STARTPTS,fps={prod_fps}[b];"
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

        used_crf = start_crf
        for candidate_crf in (start_crf, start_crf + 1, start_crf + 2, start_crf + 3, start_crf + 4):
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
                    f"scale={prod_w}:{prod_h}:flags=lanczos,fps={prod_fps}",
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
            if out_mp4.stat().st_size <= max_bytes:
                break

        shutil.copy2(out_mp4, mirror_mp4)

        run_cmd(
            [
                str(ffmpeg),
                "-y",
                "-v",
                "error",
                "-i",
                str(master_src),
                "-vf",
                f"scale={prod_w}:{prod_h}:flags=lanczos,fps={prod_fps}",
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
                f"scale={prod_w}:{prod_h}:flags=lanczos",
                "-frames:v",
                "1",
                "-c:v",
                "libwebp",
                "-quality",
                "82",
                str(out_webp),
            ]
        )

    cue_sheet = scratch_dir / f"audit_{exercise_id}_cues.jpg"
    cue_inputs: list[str] = []
    for t in cues:
        cue_inputs.extend(["-ss", f"{t:.2f}", "-i", str(out_mp4)])
    cols = 3 if len(cues) >= 3 else len(cues)
    rows = math.ceil(len(cues) / cols)
    scales = [f"[{i}:v]scale=420:-2[c{i}]" for i in range(len(cues))]
    for p in range(len(cues), cols * rows):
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
        "standards_version": std["version"],
        "exercise_id": exercise_id,
        "video": meta,
        "crf_used": used_crf,
        "sizes_kb": {"mp4": mp4_kb, "webm": webm_kb, "webp": webp_kb},
        "estimated_size_kb": estimated_kb,
        "within_1mb_budget": out_mp4.stat().st_size <= max_bytes and estimated_kb <= max_kb,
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


def _extract_ts_string_field(block: str, field: str) -> str:
    m = re.search(rf"{field}:\s*\n?\s*'((?:\\'|[^'])*)'", block, re.S)
    if not m:
        return ""
    return m.group(1).replace("\\'", "'").strip()


def _extract_ts_string_array(block: str, field: str) -> list[str]:
    m = re.search(rf"{field}:\s*\[(.*?)\]", block, re.S)
    if not m:
        return []
    return [s.replace("\\'", "'").strip() for s in re.findall(r"'((?:\\'|[^'])*)'", m.group(1))]


def cmd_inspect_exercise(args: argparse.Namespace) -> None:
    std = load_standards()
    ex_id = args.exercise_id.strip()
    guides_dir = REPO_ROOT / "origo-app" / "src" / "data" / "guides"
    catalog_dir = REPO_ROOT / "origo-app" / "src" / "data" / "catalog"

    guide_file = None
    guide_block = ""
    for p in sorted(guides_dir.glob("*.ts")):
        txt = p.read_text(encoding="utf-8")
        m = re.search(rf"\{{\s*exercise_id:\s*'{re.escape(ex_id)}',.*?\n\s*\}},", txt, re.S)
        if m:
            guide_file = p
            guide_block = m.group(0)
            break
    if not guide_file:
        raise ValueError(f"Exercise guide not found in {guides_dir} for exercise_id='{ex_id}'")

    cat_file = None
    cat_block = ""
    for p in sorted(catalog_dir.glob("*.ts")):
        txt = p.read_text(encoding="utf-8")
        m = re.search(rf"\{{\s*id:\s*'{re.escape(ex_id)}',.*?\n\s*\}},", txt, re.S)
        if m:
            cat_file = p
            cat_block = m.group(0)
            break

    starting_position = _extract_ts_string_field(guide_block, "starting_position")
    step_summaries = _extract_ts_string_array(guide_block, "step_summaries")
    execution_steps = _extract_ts_string_array(guide_block, "execution_steps")
    breathing_and_tempo = _extract_ts_string_field(guide_block, "breathing_and_tempo")

    name_es = _extract_ts_string_field(cat_block, "name") if cat_block else ex_id
    origin = _extract_ts_string_field(cat_block, "origin") if cat_block else ""
    primary_pattern = _extract_ts_string_field(cat_block, "primary_pattern") if cat_block else ""
    required_equipment = _extract_ts_string_array(cat_block, "required_equipment") if cat_block else []
    optional_equipment = _extract_ts_string_array(cat_block, "optional_equipment") if cat_block else []

    steps_blob = " ".join(step_summaries + execution_steps + [starting_position]).lower()
    bilateral_patterns = [
        r"\blado derecho\b",
        r"\blado izquierdo\b",
        r"\botro lado\b",
        r"\bambos lados\b",
        r"\bcambia(?:r)? (?:de )?lado\b",
        r"\balterna(?:ndo|r)?\b",
        r"\bpierna derecha\b|\bpierna izquierda\b|\bextiende la otra\b",
        r"\bbrazo derecho\b|\bbrazo izquierdo\b",
        r"\bmano der(?:echa|\.)\b|\bmano izq(?:uierda|\.)\b",
        r"\bapertura torácica derecha\b|\bapertura torácica izquierda\b",
        r"\bavance y retroceso\b",
    ]
    bilateral_hits = [pat for pat in bilateral_patterns if re.search(pat, steps_blob)]
    is_bilateral = len(bilateral_hits) > 0

    if is_bilateral:
        total_sec = int(std["bilateral_total_sec"])
        clip_count = int(std["bilateral_clips_count"])
        clip_sec = int(std["bilateral_clip_sec"])
        base_credits = int(std["bilateral_credits"])
        mode = "bilateral_2x10s"
    else:
        total_sec = int(std["symmetric_clip_sec"])
        clip_count = 1
        clip_sec = int(std["symmetric_clip_sec"])
        base_credits = int(std["symmetric_credits"])
        mode = "symmetric_1x10s"

    n_steps = max(1, len(execution_steps))
    cue_skeleton = [
        round(0.4 + i * ((total_sec - 1.8) / max(1, n_steps - 1)), 1) for i in range(n_steps)
    ]

    result = {
        "standards_version": std["version"],
        "exercise_id": ex_id,
        "name": name_es,
        "guide_file": str(guide_file.relative_to(REPO_ROOT)).replace("\\", "/"),
        "catalog_file": str(cat_file.relative_to(REPO_ROOT)).replace("\\", "/") if cat_file else None,
        "origin": origin,
        "primary_pattern": primary_pattern,
        "required_equipment": required_equipment,
        "optional_equipment": optional_equipment,
        "starting_position": starting_position,
        "step_count": len(execution_steps),
        "step_summaries": step_summaries,
        "breathing_and_tempo": breathing_and_tempo,
        "recommended_structure": {
            "mode": mode,
            "clips_in_flow": clip_count,
            "clip_duration_sec": clip_sec,
            "final_duration_sec": total_sec,
            "credits_per_clip": clip_sec * int(std["credits_per_sec"]),
            "total_base_credits": base_credits,
            "bilateral_signal_count": len(bilateral_hits),
        },
        "candidate_cue_times_sec": cue_skeleton,
    }
    if args.output:
        out_path = pathlib.Path(args.output).resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Exercise inspection written to: {out_path} (mode={mode}, steps={len(execution_steps)})")
    else:
        print(json.dumps(result, indent=2, ensure_ascii=False))


def cmd_check_prompt(args: argparse.Namespace) -> None:
    std = load_standards()
    end_anchored = args.end_anchored
    identical_endpoints = False
    if args.file:
        p_path = pathlib.Path(args.file).resolve()
        prompt_text = extract_active_prompt_text(p_path)
        det_end, det_ident, _, _ = detect_endpoints_from_prompt_file(p_path)
        identical_endpoints = det_ident
        if end_anchored is None:
            end_anchored = det_end
    elif args.text:
        prompt_text = args.text.strip()
        if end_anchored is None:
            end_anchored = False
    else:
        raise ValueError("Provide --file or --text.")
    res = analyze_prompt(
        prompt_text,
        std,
        motion_type=args.motion_type,
        end_anchored=bool(end_anchored),
        coordination=args.coordination,
        identical_endpoints=identical_endpoints,
    )
    if args.output:
        out_path = pathlib.Path(args.output).resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(res, indent=2), encoding="utf-8")
        print(f"Prompt check written to: {out_path} (passed={res['passed']}, words={res['word_count']})")
    else:
        print(json.dumps(res, indent=2))
    if not res["passed"]:
        raise SystemExit(1)


def cmd_check_sync(args: argparse.Namespace) -> None:
    std = load_standards()
    skill_md = (SKILL_DIR / "SKILL.md").read_text(encoding="utf-8")
    ref_docs = {p.name: p.read_text(encoding="utf-8") for p in sorted((SKILL_DIR / "references").glob("*.md"))}
    combined_skill = skill_md + "\n" + "\n".join(ref_docs.values())
    playbook_path = pathlib.Path(args.playbook).resolve() if args.playbook else PLAYBOOK_PATH
    playbook_text = playbook_path.read_text(encoding="utf-8")

    errors: list[str] = []

    # 1) Verify every key technical threshold from standards.json is reflected in the skill docs
    expected_tokens = {
        "border_psnr_min_db (34 dB)": r"34\s*dB",
        "locomotion_travel_pass_pct (25 %)": r"25\s*%",
        "locomotion_travel_warn_pct (15 %)": r"15(?:–|-|%)?.*24[,.]9|15\s*%",
        "splice_ssim_min (0,97)": r"0[,.]97",
        "splice_psnr_min_db (40 dB)": r"40\s*dB",
        "prompt_words_budget (110–180)": r"110[–-]180",
        "bilateral_2x10s_20s": r"2\s*[×x]\s*10\s*s.*20\s*s",
        "mp4_max_kb (1024 KB)": r"1024\s*KB",
        "pwa_precache_entries (15)": r"precache\s+15\s+entries|15\s*entradas",
        "start_frame_t0_not_static_anchor": r"t\s*=\s*0\.0\s*s",
        "start_frame_min_open_runway_pct (50 %)": r"50\s*%",
        "mandatory_start_frame_reedit": r"reedición/reencuadre.*start-frame\.jpg|reeditar/reencuadrar.*start-frame\.jpg|reedición obligatoria.*start-frame\.jpg",
        "gate_0a_per_exercise_not_bulk": r"Gate\s*0A.*por ejercicio.*NO masivo|por ejercicio.*NO masivo.*Gate\s*0A",
        "mat_margin_priority": r"dentro de los márgenes de la esterilla/tatami.*evitando salidas artificiales",
        "anti_static_anchor_phrases": r"same position.*in place|stationary.*centered",
        "observable_weight_transfer": r"transferencia de peso",
        "single_laterality_vocabulary": r"vocabulario único de lateralidad.*near/far.*left/right|near/far.*left/right.*prohibiendo mezclarlos",
        "diagonal_pair_coupling": r"par diagonal indivisible.*mismo instante",
        "contralateral_cadence_3_4_cycles": r"3[–-]4`?\s*ciclos\s+amplios\s+en\s+`?10\s*s",
        "no_rigid_distance_when_end_anchored": r"distancias absolutas rígidas.*(?:Fin|end-frame\.jpg)",
        "forbid_identical_start_end_frames": r"(?:prohibid[oa]|prohibición estricta|nunca)[^.\n]*`?Inicio\s*==\s*Fin`?|`?Inicio\s*==\s*Fin`?[^.\n]*prohibid[oa]",
        "symmetric_oscillatory_2x5s_peak_gate0b": r"(?:2\s*[×x]\s*5\s*s[^.\n]*10\s*s[^.\n]*pose pico|pose pico[^.\n]*2\s*[×x]\s*5\s*s)",
    }
    skill_checks: dict[str, bool] = {}
    for label, pattern in expected_tokens.items():
        ok = bool(re.search(pattern, combined_skill, flags=re.IGNORECASE | re.S))
        skill_checks[label] = ok
        if not ok:
            errors.append(f"Skill docs missing canonical standard: {label}")

    # 1b) Verify Universal Gate 0 template explicitly includes mandatory Gate 0A start-frame departure-edge review/re-edit
    prompting_md = ref_docs.get("prompting-playbook-flow.md", "")
    gate0_template_match = re.search(r"## 3\. Plantilla Universal.*?## 4\.", prompting_md, flags=re.S)
    gate0_template_ok = bool(
        gate0_template_match
        and re.search(r"Gate\s*0A", gate0_template_match.group(0), flags=re.IGNORECASE)
        and re.search(r"revisión/reedición obligatoria del borde de partida", gate0_template_match.group(0), flags=re.IGNORECASE)
        and re.search(r"NO masivo", gate0_template_match.group(0), flags=re.IGNORECASE)
        and re.search(r"start-frame\.jpg", gate0_template_match.group(0), flags=re.IGNORECASE)
        and re.search(r"compare-keyframes", gate0_template_match.group(0), flags=re.IGNORECASE)
        and re.search(r"Vocabulario de lateralidad", gate0_template_match.group(0), flags=re.IGNORECASE)
    )
    skill_checks["gate0_template_start_frame_edge_review"] = gate0_template_ok
    if not gate0_template_ok:
        errors.append("Universal Gate 0 template in prompting-playbook-flow.md missing mandatory Gate 0A start-frame edge review/re-edit field")

    # 2) Verify SKILL.md and references/*.md remain exercise-agnostic (zero hardcoded exercise IDs)
    hardcoded_exercise_hits = sorted(
        set(
            re.findall(
                r"\b(?:dns|contrology|primal|mob|elastic|leon|equip|exp)-[a-z0-9-]+\b",
                combined_skill,
                flags=re.IGNORECASE,
            )
        )
    )
    if hardcoded_exercise_hits:
        errors.append(f"Skill docs contain hardcoded exercise IDs (must stay agnostic): {hardcoded_exercise_hits}")

    # 3) Verify PLAYBOOK-PRODUCCION.md does NOT duplicate technical thresholds (only state/credits/clips!)
    # Strip historical factual measurements on lines referencing specific Flow clip hashes
    playbook_rule_lines = [
        ln for ln in playbook_text.splitlines() if not re.search(r"[a-f0-9]{8}…|[a-f0-9]{8}-[a-f0-9]{4}", ln)
    ]
    playbook_rules_text = "\n".join(playbook_rule_lines)
    forbidden_in_playbook = {
        "border_psnr_threshold": r"min_border_psnr_db|\b34\s*dB",
        "locomotion_threshold": r"peak_travel_x_pct|\b15[–-]24[,.]9|\b25\s*%",
        "start_frame_runway_threshold": r"start_frame_min_open_runway_pct|>=\s*50\s*%|<\s*50\s*%",
        "splice_threshold": r"SSIM\s*>=\s*0[,.]9[78]|PSNR\s*>=\s*40\s*dB",
        "prompt_word_budget": r"110[–-]180\s*palabras",
        "contralateral_cadence_threshold": r"\b3[–-]4`?\s*ciclos",
        "encoding_crf_or_scale": r"-crf\s*24|960[×x]540|<=\s*1024\s*KB",
    }
    playbook_duplication_hits: dict[str, list[str]] = {}
    for label, pattern in forbidden_in_playbook.items():
        hits = re.findall(pattern, playbook_rules_text, flags=re.IGNORECASE)
        if hits:
            playbook_duplication_hits[label] = hits
            errors.append(f"PLAYBOOK-PRODUCCION.md duplicates technical threshold ({label}): {hits}")

    # 4) Optional prompt file validation
    prompt_check: dict[str, object] | None = None
    if args.prompt_file:
        p_path = pathlib.Path(args.prompt_file).resolve()
        det_end, det_ident, _, _ = detect_endpoints_from_prompt_file(p_path)
        end_anchored = args.end_anchored if args.end_anchored is not None else det_end
        prompt_check = analyze_prompt(
            extract_active_prompt_text(p_path),
            std,
            motion_type=args.motion_type,
            end_anchored=bool(end_anchored),
            coordination=args.coordination,
            identical_endpoints=det_ident,
        )
        if not prompt_check["passed"]:
            errors.append(f"Prompt file failed Gate 0 prompt validation: {p_path} -> {prompt_check['errors']}")

    report = {
        "standards_path": str(STANDARDS_PATH),
        "standards_version": std["version"],
        "playbook_path": str(playbook_path),
        "skill_checks": skill_checks,
        "skill_hardcoded_exercise_hits": hardcoded_exercise_hits,
        "playbook_duplication_hits": playbook_duplication_hits,
        "prompt_check": prompt_check,
        "passed": len(errors) == 0,
        "errors": errors,
    }
    if args.output:
        out_path = pathlib.Path(args.output).resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(f"Sync check written to: {out_path} (passed={report['passed']})")
    else:
        print(json.dumps(report, indent=2))
    if errors:
        raise SystemExit(1)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="ORIGO exercise video audit, sync & packaging CLI.")
    parser.add_argument("--ffmpeg", help="Optional explicit path to ffmpeg binary.")
    sub = parser.add_subparsers(dest="command", required=True)

    p_audit = sub.add_parser("audit", help="Extract 2fps/4fps sheets, ghost overlays, and motion metrics.")
    p_audit.add_argument("--input", required=True, help="Input raw MP4 video path.")
    p_audit.add_argument("--out-dir", required=True, help="Directory for sheets and overlays.")
    p_audit.add_argument("--prefix", required=True, help="Filename prefix for outputs.")
    p_audit.add_argument("--output", help="Optional explicit JSON report path.")
    p_audit.set_defaults(func=cmd_audit)

    p_cmp = sub.add_parser("compare-keyframes", help="Verify camera stillness and displacement between two keyframes.")
    p_cmp.add_argument("--start", required=True, help="Start keyframe image path.")
    p_cmp.add_argument("--end", required=True, help="End keyframe image path.")
    p_cmp.add_argument("--out-dir", required=True, help="Directory for overlay outputs.")
    p_cmp.add_argument("--prefix", required=True, help="Filename prefix for outputs.")
    p_cmp.add_argument("--output", help="Optional explicit JSON report path.")
    p_cmp.set_defaults(func=cmd_compare_keyframes)

    p_ext = sub.add_parser("extract-frame", help="Extract exact frame index as max-quality JPEG.")
    p_ext.add_argument("--input", required=True, help="Input MP4 path.")
    p_ext.add_argument("--frame", type=int, required=True, help="Zero-based frame index (e.g. 239 for 10s@24fps).")
    p_ext.add_argument("--output", required=True, help="Destination JPEG path.")
    p_ext.set_defaults(func=cmd_extract_frame)

    p_spl = sub.add_parser("splice-check", help="Check SSIM/PSNR and 24fps seam strip between two clips.")
    p_spl.add_argument("--clip-a", required=True, help="First clip (Clip 1 / outgoing).")
    p_spl.add_argument("--clip-b", required=True, help="Second clip (Clip 2 / returning).")
    p_spl.add_argument("--frame-a", type=int, default=239, help="Frame index in clip-a matching clip-b frame 0.")
    p_spl.add_argument("--out-dir", required=True, help="Output directory for seam strip & JSON.")
    p_spl.add_argument("--prefix", required=True, help="Filename prefix.")
    p_spl.add_argument("--output", help="Optional explicit JSON report path.")
    p_spl.set_defaults(func=cmd_splice_check)

    p_pkg = sub.add_parser("package", help="Join/compress MP4/WebM/WebP, mirror final MP4, and render cue sheet.")
    p_pkg.add_argument("--exercise-id", required=True, help="Canonical exercise ID (e.g. dns-leopard-crawl).")
    p_pkg.add_argument("--input", required=True, help="Single clip or Clip 1.")
    p_pkg.add_argument("--clip-b", help="Optional Clip 2 to join into a 20 s bilateral master.")
    p_pkg.add_argument("--join-mode", choices=("hard_cut", "xfade"), default="hard_cut", help="Join mode for Clip 1 + Clip 2.")
    p_pkg.add_argument("--join-xfade-sec", type=float, help="Crossfade seconds when --join-mode xfade (default from standards.json).")
    p_pkg.add_argument("--trim-a-end-frame", type=int, default=0, help="Exclusive end frame for Clip 1 (0 = full clip; 239 for f239 seam).")
    p_pkg.add_argument("--trim-b-end-frame", type=int, default=0, help="Exclusive end frame for Clip 2 (0 = full clip).")
    p_pkg.add_argument("--two-sided-hflip", action="store_true", help="Legacy option: append hflip Side 2 via crossfade.")
    p_pkg.add_argument("--hflip-offset", type=float, default=9.52, help="Crossfade offset in seconds for hflip Side 2.")
    p_pkg.add_argument("--cues", required=True, help="Comma-separated step_cue_times_sec.")
    p_pkg.add_argument("--crf", type=int, help="Starting x264 CRF (default from standards.json; auto-steps up if > 1024 KB).")
    p_pkg.add_argument("--public-dir", required=True, help="App pilot video dir (origo-app/public/videos/pilot).")
    p_pkg.add_argument("--exercise-dir", required=True, help="Exercise folder for `<id>-final.mp4` mirror copy.")
    p_pkg.add_argument("--scratch-dir", required=True, help="Scratch directory for cue sheet & JSON report.")
    p_pkg.add_argument("--output", help="Optional explicit JSON report path.")
    p_pkg.set_defaults(func=cmd_package)

    p_ins = sub.add_parser("inspect-exercise", help="Inspect any catalog exercise (1..113+) and infer 1x10s vs 2x10s structure.")
    p_ins.add_argument("--exercise-id", required=True, help="Canonical exercise_id from origo-app/src/data/guides/*.ts.")
    p_ins.add_argument("--output", help="Optional explicit JSON report path.")
    p_ins.set_defaults(func=cmd_inspect_exercise)

    p_prm = sub.add_parser("check-prompt", help="Validate prompt word budget, anti-static anchors, laterality, diagonal coupling, rigid distances, and kinematic pillars.")
    p_prm.add_argument("--file", help="Path to prompt.txt file.")
    p_prm.add_argument("--text", help="Raw prompt string.")
    p_prm.add_argument("--motion-type", choices=("locomotion", "dynamic", "static"), default="dynamic", help="Exercise motion class for anti-static & kinematic validation.")
    p_prm.add_argument("--coordination", choices=("auto", "contralateral", "unilateral", "symmetric"), default="auto", help="Coordination mode for laterality and diagonal-pair validation (default: auto).")
    end_grp = p_prm.add_mutually_exclusive_group()
    end_grp.add_argument("--end-anchored", dest="end_anchored", action="store_true", default=None, help="Enforce no rigid absolute travel distances (Fin/end-frame.jpg anchored; auto-detected from # Fin = header when --file is used).")
    end_grp.add_argument("--no-end-anchored", dest="end_anchored", action="store_false", help="Treat Fin as unanchored (distances become advisory warnings).")
    p_prm.add_argument("--output", help="Optional explicit JSON report path.")
    p_prm.set_defaults(func=cmd_check_prompt)

    p_syn = sub.add_parser("check-sync", help="Cross-check consistency across standards.json, skill docs, PLAYBOOK, and prompt.")
    p_syn.add_argument("--playbook", help="Optional path to PLAYBOOK-PRODUCCION.md.")
    p_syn.add_argument("--prompt-file", help="Optional active Gate 0 prompt.txt to validate simultaneously.")
    p_syn.add_argument("--motion-type", choices=("locomotion", "dynamic", "static"), default="dynamic", help="Motion type when validating --prompt-file.")
    p_syn.add_argument("--coordination", choices=("auto", "contralateral", "unilateral", "symmetric"), default="auto", help="Coordination mode when validating --prompt-file.")
    syn_end_grp = p_syn.add_mutually_exclusive_group()
    syn_end_grp.add_argument("--end-anchored", dest="end_anchored", action="store_true", default=None, help="Override end-anchored detection for --prompt-file.")
    syn_end_grp.add_argument("--no-end-anchored", dest="end_anchored", action="store_false", help="Treat --prompt-file Fin as unanchored.")
    p_syn.add_argument("--output", help="Optional explicit JSON report path.")
    p_syn.set_defaults(func=cmd_check_sync)

    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    try:
        args.func(args)
        return 0
    except SystemExit as exc:
        return int(exc.code) if isinstance(exc.code, int) else 1
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
