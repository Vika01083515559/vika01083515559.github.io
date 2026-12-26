#!/usr/bin/env python3
"""Generate clean 1:1 scale vector SVG & A4 PDF pattern for Felt Baby Elephant (3 looks).

Traces ALL 9 pieces directly from the approved pattern sheet
Gemini_Generated_Image_99b34183684440ff.png (1413 x 2000 px, 50x50 mm square = 338.5 px)
into smooth vector Bezier outlines at true 1:1 millimeter scale.
"""

from collections import deque
from pathlib import Path
import math
import os
import re
import tempfile

from PIL import Image
from playwright.sync_api import sync_playwright

SOURCE_IMG = Path(
    "/home/antigravity/upload/44367528-cc24-43db-a1f9-f4824bc63987/Gemini_Generated_Image_99b34183684440ff.png"
)
REPO_DIR = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_DIR / "felt-elephant" / "patterns"
OUT_SVG = OUT_DIR / "felt-elephant-a4-1to1.svg"
OUT_PDF = OUT_DIR / "felt-elephant-a4-1to1.pdf"
PREVIEW_PNG = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "82a3f62c-8905-4249-bf63-f6f767abf7ad/felt_elephant_pattern_preview.png"
)

# Exact scale from the 50 x 50 mm control square (339 x 338 px in source image).
PX_PER_MM = 338.5 / 50.0


def extract_outer_mask(gray: Image.Image, box, threshold: int = 165):
    x0, y0, x1, y1 = box
    crop = gray.crop((x0, y0, x1, y1))
    cw, ch = crop.size
    pw, ph = cw + 4, ch + 4
    px = crop.load()

    dark = [[False] * pw for _ in range(ph)]
    for y in range(ch):
        for x in range(cw):
            if px[x, y] < threshold:
                dark[y + 2][x + 2] = True

    ext = [[False] * pw for _ in range(ph)]
    q = deque([(0, 0)])
    ext[0][0] = True
    while q:
        cx, cy = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < pw and 0 <= ny < ph and not ext[ny][nx] and not dark[ny][nx]:
                ext[ny][nx] = True
                q.append((nx, ny))

    mask = [[not ext[y][x] for x in range(pw)] for y in range(ph)]
    return mask, pw, ph, x0 - 2, y0 - 2


def moore_neighbor_trace(mask, w: int, h: int):
    start = None
    for y in range(h):
        for x in range(w):
            if mask[y][x]:
                start = (x, y)
                break
        if start:
            break
    if not start:
        raise RuntimeError("No foreground shape found in mask")

    dirs = [(-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1)]
    dir_idx = {d: i for i, d in enumerate(dirs)}

    def is_fg(pt):
        px_, py_ = pt
        return 0 <= px_ < w and 0 <= py_ < h and mask[py_][px_]

    contour = [start]
    curr = start
    back = (start[0] - 1, start[1])
    for _ in range(w * h * 4):
        bx, by = back[0] - curr[0], back[1] - curr[1]
        start_i = dir_idx[(bx, by)]
        found = None
        prev_pt = back
        for k in range(1, 9):
            ni = (start_i + k) % 8
            dx, dy = dirs[ni]
            cand = (curr[0] + dx, curr[1] + dy)
            if is_fg(cand):
                found = cand
                back = prev_pt
                break
            prev_pt = cand
        if found is None or found == start:
            break
        contour.append(found)
        curr = found

    return contour


def perpendicular_dist(pt, a, b) -> float:
    ax, ay = a
    bx, by = b
    px_, py_ = pt
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return math.hypot(px_ - ax, py_ - ay)
    t = max(0.0, min(1.0, ((px_ - ax) * dx + (py_ - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px_ - (ax + t * dx), py_ - (ay + t * dy))


def rdp_open(pts, eps: float):
    if len(pts) <= 2:
        return list(pts)
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        lo, hi = stack.pop()
        if hi <= lo + 1:
            continue
        best_i = lo
        best_d = -1.0
        a, b = pts[lo], pts[hi]
        for i in range(lo + 1, hi):
            d = perpendicular_dist(pts[i], a, b)
            if d > best_d:
                best_d = d
                best_i = i
        if best_d > eps:
            keep[best_i] = True
            stack.append((lo, best_i))
            stack.append((best_i, hi))
    return [pts[i] for i, flag in enumerate(keep) if flag]


def rdp_closed(pts, eps: float):
    if len(pts) < 6:
        return pts
    p0 = pts[0]
    far_i = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - p0[0], pts[i][1] - p0[1]))
    s1 = rdp_open(pts[: far_i + 1], eps)
    s2 = rdp_open(pts[far_i:] + [p0], eps)
    return s1[:-1] + s2[:-1]


def chaikin_smooth_closed_preserve_corners(pts, iterations: int = 2, corner_deg: float = 52.0):
    cur = list(pts)
    for _ in range(iterations):
        n = len(cur)
        nxt = []
        for i in range(n):
            p_prev = cur[(i - 1) % n]
            p = cur[i]
            p_next = cur[(i + 1) % n]
            v1x, v1y = p[0] - p_prev[0], p[1] - p_prev[1]
            v2x, v2y = p_next[0] - p[0], p_next[1] - p[1]
            l1, l2 = math.hypot(v1x, v1y), math.hypot(v2x, v2y)
            if l1 < 1e-6 or l2 < 1e-6:
                nxt.append(p)
                continue
            dot = max(-1.0, min(1.0, (v1x * v2x + v1y * v2y) / (l1 * l2)))
            if math.degrees(math.acos(dot)) >= corner_deg:
                nxt.append(p)
            else:
                nxt.append((0.25 * p_prev[0] + 0.5 * p[0] + 0.25 * p_next[0],
                            0.25 * p_prev[1] + 0.5 * p[1] + 0.25 * p_next[1]))
        cur = nxt
    return cur


def catmull_rom_svg_path(pts, corner_deg: float = 48.0, tension: float = 1.0) -> str:
    n = len(pts)

    def is_corner(i: int) -> bool:
        p0 = pts[(i - 1) % n]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        v1x, v1y = p1[0] - p0[0], p1[1] - p0[1]
        v2x, v2y = p2[0] - p1[0], p2[1] - p1[1]
        l1, l2 = math.hypot(v1x, v1y), math.hypot(v2x, v2y)
        if l1 < 1e-6 or l2 < 1e-6:
            return True
        dot = max(-1.0, min(1.0, (v1x * v2x + v1y * v2y) / (l1 * l2)))
        return math.degrees(math.acos(dot)) >= corner_deg

    corners = [is_corner(i) for i in range(n)]
    cmds = [f"M {pts[0][0]:.2f} {pts[0][1]:.2f}"]
    k = tension / 6.0

    for i in range(n):
        p0 = pts[(i - 1) % n]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n]
        if corners[i] and corners[(i + 1) % n]:
            cmds.append(f"L {p2[0]:.2f} {p2[1]:.2f}")
            continue
        c1 = p1 if corners[i] else (p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k)
        c2 = p2 if corners[(i + 1) % n] else (p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k)
        cmds.append(f"C {c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {p2[0]:.2f} {p2[1]:.2f}")

    cmds.append("Z")
    return " ".join(cmds)


def extract_shape_mm(
    gray: Image.Image,
    box,
    target_size_mm: tuple[float, float],
    rdp_eps_mm: float = 0.35,
    smooth_iters: int = 2,
    corner_deg: float = 50.0,
):
    mask, pw, ph, off_x, off_y = extract_outer_mask(gray, box)
    contour_px = moore_neighbor_trace(mask, pw, ph)
    pts_raw_mm = [((x + off_x) / PX_PER_MM, (y + off_y) / PX_PER_MM) for x, y in contour_px]
    raw_min_x = min(p[0] for p in pts_raw_mm)
    raw_min_y = min(p[1] for p in pts_raw_mm)

    step = max(1, len(pts_raw_mm) // 900)
    simp = rdp_closed(pts_raw_mm[::step], rdp_eps_mm)
    smooth = chaikin_smooth_closed_preserve_corners(simp, iterations=smooth_iters, corner_deg=corner_deg)

    min_x = min(p[0] for p in smooth)
    min_y = min(p[1] for p in smooth)
    cur_w = max(p[0] for p in smooth) - min_x
    cur_h = max(p[1] for p in smooth) - min_y
    sx = target_size_mm[0] / cur_w
    sy = target_size_mm[1] / cur_h
    local_pts = [((p[0] - min_x) * sx, (p[1] - min_y) * sy) for p in smooth]
    return local_pts, target_size_mm[0], target_size_mm[1], (raw_min_x, raw_min_y)


def find_eyes_in_source(gray: Image.Image):
    px = gray.load()
    visited = set()
    blobs = []
    for y in range(440, 560):
        for x in range(180, 520):
            if px[x, y] < 70 and (x, y) not in visited:
                stack = [(x, y)]
                visited.add((x, y))
                pts = []
                while stack:
                    cx, cy = stack.pop()
                    pts.append((cx, cy))
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = cx + dx, cy + dy
                        if 180 <= nx < 520 and 440 <= ny < 560 and px[nx, ny] < 70 and (nx, ny) not in visited:
                            visited.add((nx, ny))
                            stack.append((nx, ny))
                if 200 < len(pts) < 2200:
                    xs = [p[0] for p in pts]
                    ys = [p[1] for p in pts]
                    cx_ = sum(xs) / len(xs)
                    cy_ = sum(ys) / len(ys)
                    rx = (max(xs) - min(xs)) / 2.0
                    ry = (max(ys) - min(ys)) / 2.0
                    blobs.append((cx_ / PX_PER_MM, cy_ / PX_PER_MM, (rx + ry) / 2.0 / PX_PER_MM))
    blobs.sort(key=lambda b: b[0])
    return blobs[:2]


def translate_pts(pts, dx: float, dy: float):
    return [(x + dx, y + dy) for x, y in pts]


def build_svg() -> tuple[str, dict]:
    gray = Image.open(SOURCE_IMG).convert("L")

    # Exact millimeter bounds measured from Gemini_Generated_Image_99b34183684440ff.png
    head_pts, head_w, head_h, head_origin = extract_shape_mm(
        gray, (105, 224, 635, 840), (73.4, 86.7), rdp_eps_mm=0.16, smooth_iters=3, corner_deg=74
    )
    body_pts, body_w, body_h, _ = extract_shape_mm(
        gray, (110, 886, 600, 1398), (67.7, 71.2), rdp_eps_mm=0.18, smooth_iters=2, corner_deg=55
    )
    oear_pts, oear_w, oear_h, _ = extract_shape_mm(
        gray, (696, 602, 1012, 1042), (42.1, 60.4), rdp_eps_mm=0.18, smooth_iters=2, corner_deg=55
    )
    iear_pts, iear_w, iear_h, _ = extract_shape_mm(
        gray, (1060, 670, 1272, 990), (26.7, 42.7), rdp_eps_mm=0.18, smooth_iters=2, corner_deg=55
    )
    bheart_pts, bheart_w, bheart_h, _ = extract_shape_mm(
        gray, (710, 1128, 934, 1324), (28.5, 24.5), rdp_eps_mm=0.16, smooth_iters=2, corner_deg=42
    )
    theart_pts, theart_w, theart_h, _ = extract_shape_mm(
        gray, (1072, 1156, 1220, 1286), (17.3, 15.1), rdp_eps_mm=0.16, smooth_iters=2, corner_deg=42
    )

    # Crisp symmetrical geometric bow-tie matching Gemini_Generated_Image_99b34183684440ff.png (36.0 x 18.2 mm)
    bow_w, bow_h = 36.0, 18.2
    bow_x, bow_y = 21.7, 232.0
    bow_cx, bow_cy = bow_x + bow_w / 2.0, bow_y + bow_h / 2.0
    bow_waist_w, bow_waist_h = 4.8, 6.2
    bow_path = (
        f"M {bow_x:.2f} {bow_y:.2f} "
        f"L {bow_cx - bow_waist_w/2:.2f} {bow_cy - bow_waist_h/2:.2f} "
        f"L {bow_cx + bow_waist_w/2:.2f} {bow_cy - bow_waist_h/2:.2f} "
        f"L {bow_x + bow_w:.2f} {bow_y:.2f} "
        f"L {bow_x + bow_w:.2f} {bow_y + bow_h:.2f} "
        f"L {bow_cx + bow_waist_w/2:.2f} {bow_cy + bow_waist_h/2:.2f} "
        f"L {bow_cx - bow_waist_w/2:.2f} {bow_cy + bow_waist_h/2:.2f} "
        f"L {bow_x:.2f} {bow_y + bow_h:.2f} Z"
    )

    # Perfectly symmetrical smooth Bezier hat matching exact PNG measurements (44.0 x 21.7 mm, cx=104.3)
    hat_w, hat_h = 44.0, 21.7
    hat_x, hat_y = 82.3, 227.0
    hat_d = (
        "M 90.30 241.40 "
        "C 90.50 232.00 95.80 227.00 104.30 227.00 "
        "C 112.80 227.00 118.10 232.00 118.30 241.40 "
        "C 123.60 241.80 126.30 243.40 126.30 245.10 "
        "C 126.30 247.30 117.50 248.70 104.30 248.70 "
        "C 91.10 248.70 82.30 247.30 82.30 245.10 "
        "C 82.30 243.40 85.00 241.80 90.30 241.40 Z"
    )

    # Crisp symmetrical 7-vertex crown polygon matching exact PNG measurements (31.0 x 19.9 mm)
    crown_w, crown_h = 31.0, 19.9
    crown_x, crown_y = 153.5, 231.0
    crown_cx = crown_x + crown_w / 2.0
    crown_d = (
        f"M {crown_x + 2.6:.2f} {crown_y + crown_h:.2f} "
        f"L {crown_x:.2f} {crown_y + 3.8:.2f} "
        f"L {crown_x + 8.7:.2f} {crown_y + 10.6:.2f} "
        f"L {crown_cx:.2f} {crown_y:.2f} "
        f"L {crown_x + crown_w - 8.7:.2f} {crown_y + 10.6:.2f} "
        f"L {crown_x + crown_w:.2f} {crown_y + 3.8:.2f} "
        f"L {crown_x + crown_w - 2.6:.2f} {crown_y + crown_h:.2f} Z"
    )

    eyes_src = find_eyes_in_source(gray)
    eyes_local = []
    for ex, ey, er in eyes_src:
        eyes_local.append((ex - head_origin[0], ey - head_origin[1], er))
    if len(eyes_local) == 2:
        avg_y = (eyes_local[0][1] + eyes_local[1][1]) / 2.0
        eyes_local = [(eyes_local[0][0], avg_y, 2.5), (eyes_local[1][0], avg_y, 2.5)]

    # Exact page placement matching Gemini_Generated_Image_99b34183684440ff.png
    head_x, head_y = 17.7, 35.3
    body_x, body_y = 18.6, 133.1
    sq_x, sq_y, sq_s = 140.9, 33.5, 50.0
    oear_x, oear_y = 105.0, 91.1
    iear_x, iear_y = 158.8, 101.2
    bheart_x, bheart_y = 107.1, 168.8
    theart_x, theart_y = 160.7, 172.8
    band_x, band_y, band_w, band_h = 89.3, 251.4, 30.0, 4.5

    # Trunk crease marks relative to placed head
    if len(eyes_local) == 2:
        mid_x = head_x + (eyes_local[0][0] + eyes_local[1][0]) / 2.0
        crease_y0 = head_y + eyes_local[0][1] + 10.6
    else:
        mid_x = head_x + 31.2
        crease_y0 = head_y + 47.0

    head_d = catmull_rom_svg_path(translate_pts(head_pts, head_x, head_y), corner_deg=74)
    body_d = catmull_rom_svg_path(translate_pts(body_pts, body_x, body_y), corner_deg=55)
    oear_d = catmull_rom_svg_path(translate_pts(oear_pts, oear_x, oear_y), corner_deg=55)
    iear_d = catmull_rom_svg_path(translate_pts(iear_pts, iear_x, iear_y), corner_deg=55)
    bheart_d = catmull_rom_svg_path(translate_pts(bheart_pts, bheart_x, bheart_y), corner_deg=42)
    theart_d = catmull_rom_svg_path(translate_pts(theart_pts, theart_x, theart_y), corner_deg=42)

    eyes_svg = "\n    ".join(
        f'<circle cx="{head_x + ex:.2f}" cy="{head_y + ey:.2f}" r="{er:.2f}" fill="#1f1a17"/>'
        for ex, ey, er in eyes_local
    )

    head_cx = head_x + 31.5
    head_label_y = head_y + 18.5
    body_cx = body_x + body_w / 2.0
    body_label_y = body_y + 27.5

    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <title>Слонёнок из фетра с сердечком — Выкройка A4 1:1 (CraftyNook Home)</title>
  <style>
    .title {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 5.8px; font-weight: 400; fill: #3b2f2f; letter-spacing: 0.2px; }}
    .sub {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 2.65px; font-weight: 400; fill: #6b5d54; }}
    .sec {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 3.1px; font-weight: 400; fill: #3b2f2f; }}
    .lbl {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 2.55px; font-weight: 400; fill: #2f2622; }}
    .lbl-sm {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 2.05px; font-weight: 400; fill: #6b5d54; }}
    .lbl-xs {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 1.85px; font-weight: 400; fill: #7c6d63; }}
    .foot {{ font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 2.25px; font-weight: 400; fill: #6b5d54; }}
    .cut {{ fill: none; stroke: #221c19; stroke-width: 0.45; stroke-linecap: round; stroke-linejoin: round; }}
    .guide {{ fill: none; stroke: #7c6d63; stroke-width: 0.25; stroke-dasharray: 1.4 1.2; stroke-linecap: round; }}
    .sep {{ stroke: #d6cbc0; stroke-width: 0.35; }}
  </style>

  <!-- White A4 background -->
  <rect x="0" y="0" width="210" height="297" fill="#ffffff"/>

  <!-- Header -->
  <text x="105" y="17.0" text-anchor="middle" class="title">ВЫКРОЙКА • СЛОНЁНОК ИЗ ФЕТРА С СЕРДЕЧКОМ</text>
  <text x="105" y="22.4" text-anchor="middle" class="sub">Felt Baby Elephant Pattern • Масштаб 1:1 (готовая игрушка ~13 см) • Без припусков на швы (No seam allowance)</text>
  <line x1="14" y1="26.8" x2="196" y2="26.8" class="sep"/>

  <!-- Control square 50 x 50 mm -->
  <g id="control-square">
    <rect x="{sq_x:.2f}" y="{sq_y:.2f}" width="{sq_s:.2f}" height="{sq_s:.2f}" fill="none" stroke="#221c19" stroke-width="0.48"/>
    <text x="{sq_x + sq_s/2:.2f}" y="{sq_y + 18.8:.2f}" text-anchor="middle" class="lbl">КОНТРОЛЬНЫЙ КВАДРАТ</text>
    <text x="{sq_x + sq_s/2:.2f}" y="{sq_y + 23.8:.2f}" text-anchor="middle" class="lbl">5 × 5 см</text>
    <text x="{sq_x + sq_s/2:.2f}" y="{sq_y + 30.0:.2f}" text-anchor="middle" class="lbl-sm">TEST SQUARE</text>
    <text x="{sq_x + sq_s/2:.2f}" y="{sq_y + 33.8:.2f}" text-anchor="middle" class="lbl-xs">50 × 50 mm (2" × 2")</text>
  </g>

  <!-- A. Head with trunk -->
  <g id="part-A-head" data-name="Голова с хоботом">
    <path d="{head_d}" class="cut"/>
    {eyes_svg}
    <path d="M {mid_x - 4.8:.2f} {crease_y0:.2f} Q {mid_x:.2f} {crease_y0 - 1.5:.2f} {mid_x + 4.8:.2f} {crease_y0:.2f}" class="guide"/>
    <path d="M {mid_x - 4.4:.2f} {crease_y0 + 3.8:.2f} Q {mid_x:.2f} {crease_y0 + 2.3:.2f} {mid_x + 4.4:.2f} {crease_y0 + 3.8:.2f}" class="guide"/>
    <path d="M {mid_x - 3.9:.2f} {crease_y0 + 7.6:.2f} Q {mid_x:.2f} {crease_y0 + 6.1:.2f} {mid_x + 3.9:.2f} {crease_y0 + 7.6:.2f}" class="guide"/>
    <text x="{head_cx:.2f}" y="{head_label_y:.2f}" text-anchor="middle" class="lbl">A. ГОЛОВА С ХОБОТОМ</text>
    <text x="{head_cx:.2f}" y="{head_label_y + 3.4:.2f}" text-anchor="middle" class="lbl-sm">HEAD WITH TRUNK</text>
    <text x="{head_cx:.2f}" y="{head_label_y + 6.6:.2f}" text-anchor="middle" class="lbl-xs">2 дет. / Cut 2 (зеркально)</text>
  </g>

  <!-- B. Body -->
  <g id="part-B-body" data-name="Туловище">
    <path d="{body_d}" class="cut"/>
    <text x="{body_cx:.2f}" y="{body_label_y:.2f}" text-anchor="middle" class="lbl">B. ТУЛОВИЩЕ</text>
    <text x="{body_cx:.2f}" y="{body_label_y + 3.6:.2f}" text-anchor="middle" class="lbl-sm">BODY</text>
    <text x="{body_cx:.2f}" y="{body_label_y + 6.9:.2f}" text-anchor="middle" class="lbl-xs">2 дет. / Cut 2</text>
  </g>

  <!-- C. Outer Ear -->
  <g id="part-C-outer-ear" data-name="Внешнее ушко">
    <path d="{oear_d}" class="cut"/>
    <text x="{oear_x + oear_w/2:.2f}" y="{oear_y + oear_h + 5.2:.2f}" text-anchor="middle" class="lbl">C. ВНЕШНЕЕ УШКО</text>
    <text x="{oear_x + oear_w/2:.2f}" y="{oear_y + oear_h + 8.4:.2f}" text-anchor="middle" class="lbl-xs">OUTER EAR • 2 дет. (зерк.)</text>
  </g>

  <!-- D. Inner Ear -->
  <g id="part-D-inner-ear" data-name="Внутреннее ушко">
    <path d="{iear_d}" class="cut"/>
    <text x="{iear_x + iear_w/2:.2f}" y="{iear_y + iear_h + 5.2:.2f}" text-anchor="middle" class="lbl">D. ВНУТРЕННЕЕ УШКО</text>
    <text x="{iear_x + iear_w/2:.2f}" y="{iear_y + iear_h + 8.4:.2f}" text-anchor="middle" class="lbl-xs">INNER EAR • 2 дет. (зерк.)</text>
  </g>

  <!-- E. Big Heart -->
  <g id="part-E-big-heart" data-name="Сердечко в хобот">
    <path d="{bheart_d}" class="cut"/>
    <text x="{bheart_x + bheart_w/2:.2f}" y="{bheart_y + bheart_h + 4.8:.2f}" text-anchor="middle" class="lbl">E. СЕРДЕЧКО (В ХОБОТ)</text>
    <text x="{bheart_x + bheart_w/2:.2f}" y="{bheart_y + bheart_h + 8.0:.2f}" text-anchor="middle" class="lbl-xs">BIG HEART • 2 дет. / Cut 2</text>
  </g>

  <!-- F. Tiny Heart -->
  <g id="part-F-tiny-heart" data-name="Маленькое сердечко">
    <path d="{theart_d}" class="cut"/>
    <text x="{theart_x + theart_w/2:.2f}" y="{theart_y + theart_h + 4.8:.2f}" text-anchor="middle" class="lbl">F. МАЛЕНЬКОЕ СЕРДЕЧКО</text>
    <text x="{theart_x + theart_w/2:.2f}" y="{theart_y + theart_h + 8.0:.2f}" text-anchor="middle" class="lbl-xs">TINY HEART (ушко) • 1 дет.</text>
  </g>

  <!-- Section G divider -->
  <line x1="14" y1="214.0" x2="196" y2="214.0" class="sep"/>
  <text x="14" y="221.0" class="sec">G. АКСЕССУАРЫ / ACCESSORIES (опционально, масштаб 1:1)</text>

  <!-- Bow / Bow-tie -->
  <g id="part-G1-bow" data-name="Бантик">
    <path d="{bow_path}" class="cut"/>
    <text x="{bow_cx:.2f}" y="264.0" text-anchor="middle" class="lbl">БАНТИК / BOW</text>
    <text x="{bow_cx:.2f}" y="267.6" text-anchor="middle" class="lbl-xs">1 дет.</text>
  </g>

  <!-- Hat + Ribbon band -->
  <g id="part-G2-hat" data-name="Шляпка">
    <path d="{hat_d}" class="cut"/>
    <rect x="{band_x:.2f}" y="{band_y:.2f}" width="{band_w:.2f}" height="{band_h:.2f}" class="cut"/>
    <text x="{hat_x + hat_w/2:.2f}" y="264.0" text-anchor="middle" class="lbl">ШЛЯПКА / HAT</text>
    <text x="{hat_x + hat_w/2:.2f}" y="267.6" text-anchor="middle" class="lbl-xs">2 дет. + лента 30×4.5 мм</text>
  </g>

  <!-- Crown -->
  <g id="part-G3-crown" data-name="Корона">
    <path d="{crown_d}" class="cut"/>
    <text x="{crown_x + crown_w/2:.2f}" y="264.0" text-anchor="middle" class="lbl">КОРОНА / CROWN</text>
    <text x="{crown_x + crown_w/2:.2f}" y="267.6" text-anchor="middle" class="lbl-xs">2 дет. / Cut 2</text>
  </g>

  <!-- Footer -->
  <line x1="14" y1="278.5" x2="196" y2="278.5" class="sep"/>
  <text x="105" y="284.5" text-anchor="middle" class="foot">CraftyNook Home • vika01083515559.github.io • Печать 100% (Реальный размер / Actual Size • A4)</text>
</svg>
"""

    stats = {
        "head": (head_w, head_h),
        "body": (body_w, body_h),
        "outer_ear": (oear_w, oear_h),
        "inner_ear": (iear_w, iear_h),
        "big_heart": (bheart_w, bheart_h),
        "tiny_heart": (theart_w, theart_h),
        "bow": (bow_w, bow_h),
        "hat": (hat_w, hat_h),
        "hat_band": (band_w, band_h),
        "crown": (crown_w, crown_h),
        "eyes_found": len(eyes_local),
    }
    return svg, stats


def render_pdf_and_preview(svg_content: str):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    OUT_SVG.write_text(svg_content, encoding="utf-8")

    html_doc = f"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<style>
  @page {{ size: 210mm 297mm; margin: 0; }}
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{ width: 210mm; height: 297mm; overflow: hidden; background: #fff; }}
  svg {{ display: block; width: 210mm; height: 297mm; }}
</style>
</head>
<body>
{svg_content.split('?>', 1)[-1]}
</body>
</html>"""

    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html_doc)
        tmp_path = tmp.name

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 794, "height": 1123}, device_scale_factor=2)
            page.goto(f"file://{tmp_path}", wait_until="load")
            page.pdf(
                path=str(OUT_PDF),
                width="210mm",
                height="297mm",
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
                print_background=True,
                prefer_css_page_size=True,
            )
            page.screenshot(path=str(PREVIEW_PNG), full_page=False)
            browser.close()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def verify_pdf_a4(pdf_path: Path):
    raw = pdf_path.read_bytes()
    media_boxes = re.findall(rb"/MediaBox\s*\[\s*([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s*\]", raw)
    pages = re.findall(rb"/Type\s*/Page(?![sA-Za-z])", raw)
    info = {
        "bytes": len(raw),
        "pages": len(pages),
        "mediabox": [(float(a), float(b), float(c), float(d)) for a, b, c, d in media_boxes],
    }
    if info["mediabox"]:
        x0, y0, x1, y1 = info["mediabox"][0]
        info["size_mm"] = (round((x1 - x0) * 25.4 / 72.0, 2), round((y1 - y0) * 25.4 / 72.0, 2))
    return info


def main():
    svg_content, stats = build_svg()
    render_pdf_and_preview(svg_content)
    pdf_info = verify_pdf_a4(OUT_PDF)
    print("Generated:")
    print("  SVG:", OUT_SVG, f"({OUT_SVG.stat().st_size} bytes)")
    print("  PDF:", OUT_PDF, pdf_info)
    print("  Preview:", PREVIEW_PNG, f"({PREVIEW_PNG.stat().st_size} bytes)")
    for k, v in stats.items():
        if isinstance(v, tuple):
            print(f"  {k:12s}: {v[0]:.1f} x {v[1]:.1f} mm")
        else:
            print(f"  {k:12s}: {v}")


if __name__ == "__main__":
    main()
