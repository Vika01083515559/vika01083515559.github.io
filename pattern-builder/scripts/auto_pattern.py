#!/usr/bin/env python3
"""
Автоматический CPU-пайплайн выкроек CraftyNook Home (v1.1.0):
Картинка (.png / .jpg / .webp) -> чистый векторный SVG (кривые Безье)
-> автопроверка пропорций и раскладки A4 -> pattern_a4.svg + pattern_a4.pdf
+ check_trace.png + check_a4.png + report.json + копия в latest_pattern.svg.

Запуск:
  python3 scripts/auto_pattern.py input/файл.png --name "Название" --height-mm 130
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps
from reportlab.lib.units import mm as RL_MM
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as rl_canvas

PIPELINE_VERSION = "1.1.1"
A4_W_MM = 210.0
A4_H_MM = 297.0
TEST_SQ_SIZE_MM = 50.0
HEADER_BOTTOM_MM = 34.0
FOOTER_TOP_MM = 277.0
FOOTER_TEXT = "CraftyNook Home • vika01083515559.github.io • Печать 100% (Реальный размер / Actual Size)"

Point = Tuple[float, float]
CubicSeg = Tuple[Point, Point, Point, Point]

TRANSLIT_MAP = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
    "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch",
    "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
}


def slugify(text: str) -> str:
    out = []
    for ch in text.strip().lower():
        if ch in TRANSLIT_MAP:
            out.append(TRANSLIT_MAP[ch])
        elif ch.isalnum():
            out.append(ch)
        else:
            out.append("-")
    slug = re.sub(r"-+", "-", "".join(out)).strip("-")
    return slug or "pattern"


def xml_escape(text: str) -> str:
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def find_cyrillic_fonts() -> Tuple[Optional[str], Optional[str]]:
    candidates = [
        (r"C:\Windows\Fonts\arial.ttf", r"C:\Windows\Fonts\arialbd.ttf"),
        (r"C:\Windows\Fonts\calibri.ttf", r"C:\Windows\Fonts\calibrib.ttf"),
        (r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\segoeuib.ttf"),
        ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        ("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"),
        ("/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf", "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"),
    ]
    for reg, bold in candidates:
        if os.path.isfile(reg):
            return reg, bold if os.path.isfile(bold) else reg
    return None, None


def load_pil_font(font_path: Optional[str], size_px: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    if font_path and os.path.isfile(font_path):
        try:
            return ImageFont.truetype(font_path, size_px)
        except OSError:
            pass
    return ImageFont.load_default()


# ============================================================================
# 1. Загрузка изображения (с поддержкой кириллицы и автоповорота EXIF)
#    и автовыравнивание белого листка выкройки на фотографии
# ============================================================================

def read_image_rgb(path: Path) -> np.ndarray:
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        return np.array(im, dtype=np.uint8)


def order_quad_points(pts: np.ndarray) -> np.ndarray:
    rect = np.zeros((4, 2), dtype=np.float32)
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]  # TL
    rect[2] = pts[np.argmax(s)]  # BR
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]  # TR
    rect[3] = pts[np.argmax(diff)]  # BL
    return rect


def is_flat_digital_sheet(rgb: np.ndarray) -> bool:
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    h, w = hsv.shape[:2]
    b = max(4, min(h, w) // 40)
    border = np.concatenate([
        hsv[:b, :, :].reshape(-1, 3),
        hsv[-b:, :, :].reshape(-1, 3),
        hsv[:, :b, :].reshape(-1, 3),
        hsv[:, -b:, :].reshape(-1, 3),
    ], axis=0)
    light_ratio = float(np.mean((border[:, 2] > 218) & (border[:, 1] < 35)))
    return light_ratio >= 0.65


def detect_and_warp_paper_sheet(
    rgb: np.ndarray,
    mode: str = "auto",
) -> Tuple[np.ndarray, Optional[np.ndarray], str]:
    """
    Если на фото присутствует белый бумажный лист с выкройкой под углом,
    выравнивает перспективу и возвращает плоский скан листа.
    """
    if mode == "off":
        return rgb, None, "off"
    if mode == "auto" and is_flat_digital_sheet(rgb):
        return rgb, None, "flat_sheet"

    h, w = rgb.shape[:2]
    img_area = float(h * w)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    # Резкие чёрные штрихи чертежа (у шторы/ткани резких тёмных линий нет)
    ink_edges = cv2.Canny(gray, 90, 200)
    adapt_ink = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 19, 18)
    sharp_ink = ((adapt_ink > 0) & (gray < 145)).astype(np.uint8)

    best_quad: Optional[np.ndarray] = None
    best_score = -1.0

    # Сначала ищем нейтрально-белую бумагу, потом более тёплую/затенённую
    for v_thr, s_thr in [(212, 24), (200, 32), (185, 42)]:
        paper = ((hsv[:, :, 2] > v_thr) & (hsv[:, :, 1] < s_thr)).astype(np.uint8) * 255
        # Компактное закрытие 5x5: закрывает линии чертежа, не склеивая листок с соседней игрушкой
        k_close = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
        k_open = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
        paper = cv2.morphologyEx(paper, cv2.MORPH_CLOSE, k_close)
        paper = cv2.morphologyEx(paper, cv2.MORPH_OPEN, k_open)

        contours, _ = cv2.findContours(paper, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < img_area * 0.03 or area > img_area * 0.85:
                continue
            peri = cv2.arcLength(cnt, True)
            quad = None
            for eps_mult in (0.02, 0.03, 0.04, 0.06):
                approx = cv2.approxPolyDP(cnt, eps_mult * peri, True)
                if len(approx) == 4 and cv2.isContourConvex(approx):
                    quad = approx.reshape(4, 2).astype(np.float32)
                    break
            if quad is None:
                box = cv2.boxPoints(cv2.minAreaRect(cnt))
                quad = box.astype(np.float32)

            mask = np.zeros((h, w), dtype=np.uint8)
            cv2.drawContours(mask, [quad.astype(np.int32)], -1, 255, cv2.FILLED)
            # Сжимаем маску внутрь на 6 px, чтобы не считать границу листа со столом за линии чертежа
            inner = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)), iterations=1)
            inner_pixels = int(np.count_nonzero(inner))
            if inner_pixels < 200:
                continue

            white_ratio = float(np.count_nonzero((gray > 218) & (hsv[:, :, 1] < 28) & (inner > 0))) / inner_pixels
            edge_ratio = float(np.count_nonzero((ink_edges > 0) & (inner > 0))) / inner_pixels
            ink_ratio = float(np.count_nonzero((sharp_ink > 0) & (inner > 0))) / inner_pixels
            rect_fill = float(area) / max(float(cv2.contourArea(quad.astype(np.int32))), 1.0)

            # Настоящий лист с выкройкой: преимущественно белый и с чёткими чёрными линиями внутри
            if white_ratio < 0.55 or edge_ratio < 0.012 or ink_ratio < 0.010 or ink_ratio > 0.28 or rect_fill < 0.78:
                continue

            # Штрафуем области, сильно прилегающие к краям кадра (окно, штора, стена)
            bx, by, bw, bh = cv2.boundingRect(quad.astype(np.int32))
            border_hits = int(bx <= 2) + int(by <= 2) + int(bx + bw >= w - 2) + int(by + bh >= h - 2)
            border_penalty = 0.55 ** border_hits

            score = area * rect_fill * (white_ratio ** 1.5) * (edge_ratio * 100.0) * (ink_ratio * 100.0) * border_penalty
            if score > best_score:
                best_score = score
                best_quad = order_quad_points(quad)

    if best_quad is None:
        return rgb, None, "no_sheet_detected"

    tl, tr, br, bl = best_quad
    width_top = float(np.linalg.norm(tr - tl))
    width_bot = float(np.linalg.norm(br - bl))
    height_left = float(np.linalg.norm(bl - tl))
    height_right = float(np.linalg.norm(br - tr))
    dst_w = max(int(round(max(width_top, width_bot))), 100)
    dst_h = max(int(round(max(height_left, height_right))), 100)

    # Масштабируем выровненный лист до удобного рабочего разрешения (~1400 px по высоте)
    scale_up = max(1.0, 1400.0 / max(dst_h, dst_w))
    out_w = int(round(dst_w * scale_up))
    out_h = int(round(dst_h * scale_up))

    dst_pts = np.array([
        [0, 0],
        [out_w - 1, 0],
        [out_w - 1, out_h - 1],
        [0, out_h - 1],
    ], dtype=np.float32)

    mat = cv2.getPerspectiveTransform(best_quad, dst_pts)
    warped = cv2.warpPerspective(rgb, mat, (out_w, out_h), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255))

    # Лёгкая обрезка 2.2% по периметру, чтобы убрать кромку стола/фона
    mx = max(4, int(round(out_w * 0.022)))
    my = max(4, int(round(out_h * 0.022)))
    warped = warped[my : out_h - my, mx : out_w - mx]
    return warped, best_quad, "perspective_warped"


# ============================================================================
# 2. Алгоритм Шнайдера: гладкие кубические кривые Безье с сохранением острых углов
# ============================================================================

def _v_len(a: np.ndarray) -> float:
    return float(math.hypot(float(a[0]), float(a[1])))


def _v_norm(a: np.ndarray) -> np.ndarray:
    n = _v_len(a)
    return (a / n) if n > 1e-12 else np.array([1.0, 0.0], dtype=np.float64)


def _eval_cubic(ctrl: Sequence[np.ndarray], t: float) -> np.ndarray:
    mt = 1.0 - t
    return (
        (mt ** 3) * ctrl[0]
        + 3.0 * (mt ** 2) * t * ctrl[1]
        + 3.0 * mt * (t ** 2) * ctrl[2]
        + (t ** 3) * ctrl[3]
    )


def _eval_cubic_d1(ctrl: Sequence[np.ndarray], t: float) -> np.ndarray:
    mt = 1.0 - t
    return (
        3.0 * (mt ** 2) * (ctrl[1] - ctrl[0])
        + 6.0 * mt * t * (ctrl[2] - ctrl[1])
        + 3.0 * (t ** 2) * (ctrl[3] - ctrl[2])
    )


def _eval_cubic_d2(ctrl: Sequence[np.ndarray], t: float) -> np.ndarray:
    mt = 1.0 - t
    return 6.0 * mt * (ctrl[2] - 2.0 * ctrl[1] + ctrl[0]) + 6.0 * t * (ctrl[3] - 2.0 * ctrl[2] + ctrl[1])


def _chord_params(pts: np.ndarray) -> np.ndarray:
    n = len(pts)
    u = np.zeros(n, dtype=np.float64)
    for i in range(1, n):
        u[i] = u[i - 1] + _v_len(pts[i] - pts[i - 1])
    if u[-1] > 1e-12:
        u /= u[-1]
    return u


def _gen_bezier(pts: np.ndarray, u: np.ndarray, tan1: np.ndarray, tan2: np.ndarray) -> List[np.ndarray]:
    p0, p3 = pts[0], pts[-1]
    c = np.zeros((2, 2), dtype=np.float64)
    x = np.zeros(2, dtype=np.float64)
    for i in range(len(pts)):
        t = float(u[i])
        mt = 1.0 - t
        b0, b1, b2, b3 = mt ** 3, 3.0 * (mt ** 2) * t, 3.0 * mt * (t ** 2), t ** 3
        a1, a2 = tan1 * b1, tan2 * b2
        c[0, 0] += float(np.dot(a1, a1))
        c[0, 1] += float(np.dot(a1, a2))
        c[1, 1] += float(np.dot(a2, a2))
        tmp = pts[i] - (p0 * (b0 + b1) + p3 * (b2 + b3))
        x[0] += float(np.dot(a1, tmp))
        x[1] += float(np.dot(a2, tmp))
    c[1, 0] = c[0, 1]

    det = c[0, 0] * c[1, 1] - c[1, 0] * c[0, 1]
    alpha_l = (x[0] * c[1, 1] - x[1] * c[0, 1]) / det if abs(det) > 1e-9 else 0.0
    alpha_r = (c[0, 0] * x[1] - c[1, 0] * x[0]) / det if abs(det) > 1e-9 else 0.0
    seg_len = _v_len(p3 - p0)
    eps = 1e-6 * seg_len
    if alpha_l < eps or alpha_r < eps or alpha_l > seg_len * 2.0 or alpha_r > seg_len * 2.0:
        d = seg_len / 3.0
        return [p0, p0 + tan1 * d, p3 + tan2 * d, p3]
    return [p0, p0 + tan1 * alpha_l, p3 + tan2 * alpha_r, p3]


def _max_err(pts: np.ndarray, ctrl: Sequence[np.ndarray], u: np.ndarray) -> Tuple[float, int]:
    max_sq = 0.0
    split_idx = len(pts) // 2
    for i in range(1, len(pts) - 1):
        diff = _eval_cubic(ctrl, float(u[i])) - pts[i]
        d2 = float(np.dot(diff, diff))
        if d2 >= max_sq:
            max_sq = d2
            split_idx = i
    return max_sq, split_idx


def _reparam(pts: np.ndarray, u: np.ndarray, ctrl: Sequence[np.ndarray]) -> np.ndarray:
    new_u = u.copy()
    for i in range(len(pts)):
        t = float(u[i])
        q = _eval_cubic(ctrl, t) - pts[i]
        q1 = _eval_cubic_d1(ctrl, t)
        q2 = _eval_cubic_d2(ctrl, t)
        den = float(np.dot(q1, q1) + np.dot(q, q2))
        if abs(den) > 1e-12:
            nt = t - float(np.dot(q, q1)) / den
            if 0.0 <= nt <= 1.0:
                new_u[i] = nt
    return new_u


def _fit_cubic(
    pts: np.ndarray,
    tan1: np.ndarray,
    tan2: np.ndarray,
    err_sq: float,
    depth: int = 0,
) -> List[CubicSeg]:
    if len(pts) <= 2:
        d = _v_len(pts[-1] - pts[0]) / 3.0
        return [(tuple(pts[0]), tuple(pts[0] + tan1 * d), tuple(pts[-1] + tan2 * d), tuple(pts[-1]))]  # type: ignore[list-item]

    u = _chord_params(pts)
    ctrl = _gen_bezier(pts, u, tan1, tan2)
    me, si = _max_err(pts, ctrl, u)
    if me < err_sq:
        return [(tuple(ctrl[0]), tuple(ctrl[1]), tuple(ctrl[2]), tuple(ctrl[3]))]  # type: ignore[list-item]

    if me < err_sq * 4.0:
        for _ in range(4):
            up = _reparam(pts, u, ctrl)
            ctrl = _gen_bezier(pts, up, tan1, tan2)
            me, si = _max_err(pts, ctrl, up)
            if me < err_sq:
                return [(tuple(ctrl[0]), tuple(ctrl[1]), tuple(ctrl[2]), tuple(ctrl[3]))]  # type: ignore[list-item]
            u = up

    if depth >= 10 or len(pts) <= 4 or si <= 0 or si >= len(pts) - 1:
        d = _v_len(pts[-1] - pts[0]) / 3.0
        return [(tuple(pts[0]), tuple(pts[0] + tan1 * d), tuple(pts[-1] + tan2 * d), tuple(pts[-1]))]  # type: ignore[list-item]

    tan_mid = _v_norm(pts[si - 1] - pts[si + 1])
    left = _fit_cubic(pts[: si + 1], tan1, tan_mid, err_sq, depth + 1)
    right = _fit_cubic(pts[si:], -tan_mid, tan2, err_sq, depth + 1)
    return left + right


def _smooth_closed_points(pts: np.ndarray, radius: int = 3) -> np.ndarray:
    n = len(pts)
    if n < radius * 2 + 3:
        return pts
    kernel = np.exp(-0.5 * (np.arange(-radius, radius + 1) / max(radius * 0.65, 1.0)) ** 2)
    kernel /= kernel.sum()
    padded = np.vstack([pts[-radius:], pts, pts[:radius]])
    xs = np.convolve(padded[:, 0], kernel, mode="valid")
    ys = np.convolve(padded[:, 1], kernel, mode="valid")
    return np.column_stack([xs, ys])


def _resample_closed_contour(pts: np.ndarray, step_px: float = 2.0) -> np.ndarray:
    closed = np.vstack([pts, pts[0]])
    diffs = np.diff(closed, axis=0)
    dists = np.hypot(diffs[:, 0], diffs[:, 1])
    cum = np.concatenate([[0.0], np.cumsum(dists)])
    total = float(cum[-1])
    if total < step_px * 4:
        return pts
    count = max(24, int(round(total / step_px)))
    targets = np.linspace(0.0, total, count, endpoint=False)
    xs = np.interp(targets, cum, closed[:, 0])
    ys = np.interp(targets, cum, closed[:, 1])
    return np.column_stack([xs, ys])


def _find_sharp_corners(pts: np.ndarray, corner_angle_deg: float = 128.0, window: int = 7) -> List[int]:
    n = len(pts)
    if n < window * 3:
        return [0]
    angles = np.full(n, 180.0, dtype=np.float64)
    for i in range(n):
        p_prev = pts[(i - window) % n]
        p_cur = pts[i]
        p_next = pts[(i + window) % n]
        v1 = p_prev - p_cur
        v2 = p_next - p_cur
        l1 = _v_len(v1)
        l2 = _v_len(v2)
        if l1 < 1e-6 or l2 < 1e-6:
            continue
        cos_a = float(np.clip(np.dot(v1, v2) / (l1 * l2), -1.0, 1.0))
        angles[i] = math.degrees(math.acos(cos_a))

    corners: List[int] = []
    min_sep = max(5, window)
    for i in range(n):
        if angles[i] >= corner_angle_deg:
            continue
        local = [angles[(i + d) % n] for d in range(-window, window + 1)]
        if angles[i] <= min(local) + 1e-6:
            if not corners:
                corners.append(i)
            else:
                prev = corners[-1]
                dist_idx = min(abs(i - prev), n - abs(i - prev))
                if dist_idx >= min_sep:
                    corners.append(i)
                elif angles[i] < angles[prev]:
                    corners[-1] = i
    if len(corners) > 1:
        dist_wrap = n - corners[-1] + corners[0]
        if dist_wrap < min_sep:
            if angles[corners[0]] < angles[corners[-1]]:
                corners.pop()
            else:
                corners.pop(0)
    return corners


def fit_closed_contour_to_bezier(
    raw_contour: np.ndarray,
    corner_angle_deg: float = 128.0,
    fit_error_px: float = 1.65,
) -> List[CubicSeg]:
    pts = raw_contour.reshape(-1, 2).astype(np.float64)
    if len(pts) < 8:
        return []
    pts = _resample_closed_contour(pts, step_px=2.0)
    corners = _find_sharp_corners(pts, corner_angle_deg=corner_angle_deg, window=7)
    n = len(pts)

    # Сглаживаем только участки между острыми углами, чтобы не скруглять вершины < 128°
    smoothed = _smooth_closed_points(pts, radius=3)
    if corners:
        # Оставляем угловые точки на их исходных координатах
        for c in corners:
            smoothed[c] = pts[c]
            smoothed[(c - 1) % n] = 0.5 * smoothed[(c - 1) % n] + 0.5 * pts[(c - 1) % n]
            smoothed[(c + 1) % n] = 0.5 * smoothed[(c + 1) % n] + 0.5 * pts[(c + 1) % n]
    else:
        corners = [0, n // 2]

    err_sq = fit_error_px ** 2
    segs: List[CubicSeg] = []
    m = len(corners)
    for k in range(m):
        i0 = corners[k]
        i1 = corners[(k + 1) % m]
        if i1 > i0:
            arc = smoothed[i0 : i1 + 1]
        else:
            arc = np.vstack([smoothed[i0:], smoothed[: i1 + 1]])
        if len(arc) < 2:
            continue
        if len(corners) == 1:
            tan1 = _v_norm(smoothed[(i0 + 2) % n] - smoothed[(i0 - 2) % n])
            tan2 = -tan1
        else:
            tan_look = min(3, len(arc) - 1)
            tan1 = _v_norm(arc[tan_look] - arc[0])
            tan2 = _v_norm(arc[-(tan_look + 1)] - arc[-1])
        segs.extend(_fit_cubic(arc, tan1, tan2, err_sq))

    # Гарантируем точную замкнутость
    if segs:
        last_p0, last_c1, last_c2, _ = segs[-1]
        segs[-1] = (last_p0, last_c1, last_c2, segs[0][0])
    return segs


def sample_bezier_segs(segs: Sequence[CubicSeg], steps_per_seg: int = 12) -> List[Point]:
    pts: List[Point] = []
    for p0, c1, c2, p3 in segs:
        ctrl = [np.array(p0), np.array(c1), np.array(c2), np.array(p3)]
        for s in range(steps_per_seg):
            t = s / steps_per_seg
            p = _eval_cubic(ctrl, t)
            pts.append((float(p[0]), float(p[1])))
    return pts


def bezier_bbox(segs: Sequence[CubicSeg]) -> Tuple[float, float, float, float]:
    pts = sample_bezier_segs(segs, steps_per_seg=16)
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def segs_to_svg_d(segs: Sequence[CubicSeg], offset_x: float = 0.0, offset_y: float = 0.0, scale: float = 1.0) -> str:
    if not segs:
        return ""
    x0 = (segs[0][0][0] + offset_x) * scale
    y0 = (segs[0][0][1] + offset_y) * scale
    parts = [f"M {x0:.3f} {y0:.3f}"]
    for _, c1, c2, p3 in segs:
        parts.append(
            f"C {(c1[0] + offset_x) * scale:.3f} {(c1[1] + offset_y) * scale:.3f} "
            f"{(c2[0] + offset_x) * scale:.3f} {(c2[1] + offset_y) * scale:.3f} "
            f"{(p3[0] + offset_x) * scale:.3f} {(p3[1] + offset_y) * scale:.3f}"
        )
    parts.append("Z")
    return " ".join(parts)


def rotate_segs_90cw(segs: Sequence[CubicSeg], w: float, h: float) -> Tuple[List[CubicSeg], float, float]:
    # (x, y) -> (h - y, x)
    rot: List[CubicSeg] = []
    for seg in segs:
        rot.append(tuple((h - pt[1], pt[0]) for pt in seg))  # type: ignore[arg-type]
    return rot, h, w


# ============================================================================
# 3. Выделение внешних контуров деталей (RETR_EXTERNAL + заливка + эрозия)
# ============================================================================

def extract_part_contours(
    sheet_rgb: np.ndarray,
    threshold: int = 175,
    erode_px: float = 2.0,
    min_area: int = 400,
    corner_angle: float = 128.0,
    reject_border_touch: bool = False,
) -> List[Dict[str, Any]]:
    h, w = sheet_rgb.shape[:2]
    gray = cv2.cvtColor(sheet_rgb, cv2.COLOR_RGB2GRAY)

    # Комбинированная маска тёмных контуров (отсекает светлые тени и водяные знаки)
    adapt = cv2.adaptiveThreshold(
        gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 31, 14
    )
    dark_mask = ((gray < threshold) | ((adapt > 0) & (gray < min(threshold + 25, 205)))).astype(np.uint8) * 255

    # Лёгкое закрытие 3x3 для устранения 1-px разрывов в линии обводки
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    dark_mask = cv2.morphologyEx(dark_mask, cv2.MORPH_CLOSE, k3, iterations=1)

    contours, _ = cv2.findContours(dark_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)

    # Адаптируем минимальный размер к разрешению выровненного листа
    sheet_area = float(h * w)
    eff_min_area = max(min_area, int(sheet_area * 0.0022))
    erode_r = max(1, int(round(erode_px)))
    k_erode = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (erode_r * 2 + 1, erode_r * 2 + 1))

    raw_parts: List[Dict[str, Any]] = []
    for cnt in contours:
        area = float(cv2.contourArea(cnt))
        if area < eff_min_area:
            continue
        x, y, bw, bh = cv2.boundingRect(cnt)
        # Отсекаем рамки листа, слишком тонкие стрелки/буквы и линии
        if bw > w * 0.88 and bh > h * 0.88:
            continue
        if min(bw, bh) < 18:
            continue
        border_pad = 4 if reject_border_touch else 1
        touches_border = (
            x <= border_pad or y <= border_pad or (x + bw) >= w - border_pad or (y + bh) >= h - border_pad
        )
        if touches_border and (reject_border_touch or bw > w * 0.6 or bh > h * 0.6):
            continue
        aspect = max(bw, bh) / max(min(bw, bh), 1)
        if aspect > 9.0:
            continue
        # Отсекаем тонкие открытые линии/стрелки/буквы (низкая заполняемость bbox)
        fill_ratio = area / max(float(bw * bh), 1.0)
        if fill_ratio < 0.14:
            continue

        # Заливаем маску и делаем эрозию на половину толщины обводки (~2 px)
        pad = erode_r + 6
        local_mask = np.zeros((bh + pad * 2, bw + pad * 2), dtype=np.uint8)
        shifted = cnt.copy()
        shifted[:, 0, 0] -= x - pad
        shifted[:, 0, 1] -= y - pad
        cv2.drawContours(local_mask, [shifted], -1, 255, thickness=cv2.FILLED)

        if erode_r > 0:
            eroded = cv2.erode(local_mask, k_erode, iterations=1)
        else:
            eroded = local_mask

        e_cnts, _ = cv2.findContours(eroded, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        if not e_cnts:
            continue
        best_e = max(e_cnts, key=cv2.contourArea)
        e_area = float(cv2.contourArea(best_e))
        if e_area < eff_min_area * 0.5:
            continue
        best_e[:, 0, 0] += x - pad
        best_e[:, 0, 1] += y - pad

        segs_px = fit_closed_contour_to_bezier(best_e, corner_angle_deg=corner_angle, fit_error_px=1.65)
        if not segs_px:
            continue
        bx0, by0, bx1, by1 = bezier_bbox(segs_px)
        raw_parts.append({
            "segs_px": segs_px,
            "bbox_px": (bx0, by0, bx1, by1),
            "w_px": bx1 - bx0,
            "h_px": by1 - by0,
            "area_px": e_area,
        })

    # Сортируем от самой крупной детали к мелкой
    raw_parts.sort(key=lambda p: p["area_px"], reverse=True)
    return raw_parts


# ============================================================================
# 4. Масштабирование в мм, раскладка A4 (bin-packing) и проверки качества
# ============================================================================

def compute_mm_per_px(parts_px: List[Dict[str, Any]], height_mm: float, scale_mode: str = "auto") -> Tuple[float, str]:
    if not parts_px:
        raise ValueError("Не найдено ни одной детали для масштабирования.")
    heights = sorted([p["h_px"] for p in parts_px], reverse=True)
    h1 = heights[0]
    if scale_mode == "largest":
        return height_mm / max(h1, 1.0), "largest"
    if scale_mode == "pair" and len(heights) >= 2:
        h2 = heights[1]
        ref = h1 + h2 - 0.08 * min(h1, h2)
        return height_mm / max(ref, 1.0), "pair"
    # auto: если есть две сопоставимые крупные детали (голова и туловище), берём их пару
    if len(heights) >= 2 and heights[1] >= 0.72 * h1:
        h2 = heights[1]
        ref = h1 + h2 - 0.08 * min(h1, h2)
        return height_mm / max(ref, 1.0), "auto_pair"
    return height_mm / max(h1, 1.0), "auto_largest"


def rects_overlap(a: Tuple[float, float, float, float], b: Tuple[float, float, float, float], pad: float = 0.0) -> bool:
    return not (
        a[2] + pad <= b[0]
        or a[0] - pad >= b[2]
        or a[3] + pad <= b[1]
        or a[1] - pad >= b[3]
    )


def pack_parts_on_a4(
    parts: List[Dict[str, Any]],
    margin_mm: float = 15.0,
    gap_mm: float = 8.0,
) -> Dict[str, Any]:
    test_sq = (
        A4_W_MM - margin_mm - TEST_SQ_SIZE_MM,
        HEADER_BOTTOM_MM + 3.0,
        A4_W_MM - margin_mm,
        HEADER_BOTTOM_MM + 3.0 + TEST_SQ_SIZE_MM,
    )
    # Препятствие вокруг контрольного квадрата с подписью
    test_obs = (test_sq[0] - 2.0, test_sq[1] - 2.0, test_sq[2] + 2.0, test_sq[3] + 12.0)
    work_min_x = margin_mm
    work_max_x = A4_W_MM - margin_mm
    work_min_y = HEADER_BOTTOM_MM + 2.0
    work_max_y = min(FOOTER_TOP_MM - 2.0, A4_H_MM - margin_mm)
    label_h = 6.0

    placed_boxes: List[Tuple[float, float, float, float]] = []
    overflow_parts: List[str] = []

    order = sorted(range(len(parts)), key=lambda i: parts[i]["height_mm"], reverse=True)
    for idx in order:
        p = parts[idx]
        w0, h0 = p["width_mm"], p["height_mm"]
        segs0 = p["segs_mm"]
        segs90, w90, h90 = rotate_segs_90cw(segs0, w0, h0)

        found = None
        for rot_deg, cand_segs, cw, ch in [(0, segs0, w0, h0), (90, segs90, w90, h90)]:
            box_h = ch + label_h
            y = work_min_y
            while y <= work_max_y - box_h + 0.01:
                x = work_min_x
                while x <= work_max_x - cw + 0.01:
                    cand = (x, y, x + cw, y + box_h)
                    if rects_overlap(cand, test_obs, pad=0.0):
                        x = test_obs[2] + 1.0
                        continue
                    if any(rects_overlap(cand, pb, pad=gap_mm) for pb in placed_boxes):
                        x += 2.0
                        continue
                    found = (x, y, cw, ch, rot_deg, cand_segs, cand)
                    break
                if found:
                    break
                y += 2.0
            if found:
                break

        if found:
            x, y, cw, ch, rot_deg, cand_segs, cand = found
            p["sheet_x_mm"] = round(x, 2)
            p["sheet_y_mm"] = round(y, 2)
            p["sheet_w_mm"] = round(cw, 2)
            p["sheet_h_mm"] = round(ch, 2)
            p["rotation_deg"] = rot_deg
            p["placed_segs_mm"] = cand_segs
            placed_boxes.append(cand)
        else:
            overflow_parts.append(p["id"])
            p["sheet_x_mm"] = round(work_min_x, 2)
            p["sheet_y_mm"] = round(max(work_min_y, work_max_y - h0 - label_h), 2)
            p["sheet_w_mm"] = round(w0, 2)
            p["sheet_h_mm"] = round(h0, 2)
            p["rotation_deg"] = 0
            p["placed_segs_mm"] = segs0

    return {
        "test_square": {
            "x_mm": round(test_sq[0], 2),
            "y_mm": round(test_sq[1], 2),
            "width_mm": TEST_SQ_SIZE_MM,
            "height_mm": TEST_SQ_SIZE_MM,
        },
        "margin_mm": margin_mm,
        "gap_mm": gap_mm,
        "work_area_mm": [round(work_min_x, 2), round(work_min_y, 2), round(work_max_x, 2), round(work_max_y, 2)],
        "overflow_parts": overflow_parts,
    }


def validate_layout(parts: List[Dict[str, Any]], layout: Dict[str, Any]) -> Tuple[str, List[str], List[str]]:
    warnings: List[str] = []
    errors: List[str] = []
    margin = layout["margin_mm"]
    ts = layout["test_square"]
    ts_rect = (ts["x_mm"], ts["y_mm"], ts["x_mm"] + ts["width_mm"], ts["y_mm"] + ts["height_mm"])

    # Проверка контрольного квадрата
    if abs(ts["width_mm"] - 50.0) > 1e-6 or abs(ts["height_mm"] - 50.0) > 1e-6:
        errors.append("Контрольный квадрат не равен ровно 50.0 × 50.0 мм.")

    # Проверка размеров деталей для фетра
    for p in parts:
        w, h = p["width_mm"], p["height_mm"]
        if min(w, h) < 12.0:
            warnings.append(f"{p['id']}: слишком мелкая деталь ({w:.1f} × {h:.1f} мм < 12 мм — неудобно вырезать).")
        if max(w, h) > 180.0:
            warnings.append(f"{p['id']}: слишком крупная деталь ({w:.1f} × {h:.1f} мм > 180 мм).")

    # Проверка выхода за безопасные поля A4
    for p in parts:
        pts = sample_bezier_segs(p["placed_segs_mm"], steps_per_seg=10)
        xs = [pt[0] + p["sheet_x_mm"] for pt in pts]
        ys = [pt[1] + p["sheet_y_mm"] for pt in pts]
        if min(xs) < margin - 0.1 or max(xs) > A4_W_MM - margin + 0.1 or min(ys) < margin - 0.1 or max(ys) > A4_H_MM - margin + 0.1:
            errors.append(f"{p['id']}: выходит за безопасные поля {margin:.0f} мм листа A4.")
        p_box = (min(xs), min(ys), max(xs), max(ys))
        if rects_overlap(p_box, ts_rect, pad=0.0):
            errors.append(f"{p['id']}: перекрывает контрольный квадрат 50 × 50 мм.")

    # Проверка переполнения раскладки
    for pid in layout["overflow_parts"]:
        errors.append(f"{pid}: не поместилась на 1 лист A4 с зазором {layout['gap_mm']:.1f} мм.")

    # Попиксельная проверка пересечений по маскам (4 px/mm)
    ppm = 4.0
    mw = int(round(A4_W_MM * ppm))
    mh = int(round(A4_H_MM * ppm))
    acc_mask = np.zeros((mh, mw), dtype=np.uint8)
    ts_x0, ts_y0 = int(round(ts_rect[0] * ppm)), int(round(ts_rect[1] * ppm))
    ts_x1, ts_y1 = int(round(ts_rect[2] * ppm)), int(round(ts_rect[3] * ppm))
    cv2.rectangle(acc_mask, (ts_x0, ts_y0), (ts_x1, ts_y1), 1, thickness=cv2.FILLED)

    for p in parts:
        pts = sample_bezier_segs(p["placed_segs_mm"], steps_per_seg=12)
        poly = np.array(
            [[int(round((pt[0] + p["sheet_x_mm"]) * ppm)), int(round((pt[1] + p["sheet_y_mm"]) * ppm))] for pt in pts],
            dtype=np.int32,
        )
        cur = np.zeros((mh, mw), dtype=np.uint8)
        cv2.fillPoly(cur, [poly], 1)
        overlap_px = int(np.count_nonzero((acc_mask > 0) & (cur > 0)))
        if overlap_px > 0:
            errors.append(f"{p['id']}: пересечение с другой деталью или контрольным квадратом ({overlap_px} px²).")
        acc_mask |= cur

    status = "PASS" if len(errors) == 0 else "NEEDS_FIX"
    return status, warnings, errors


# ============================================================================
# 5. Генерация SVG, векторного PDF (reportlab) и контрольных PNG
# ============================================================================

def build_pattern_svg(name: str, parts: List[Dict[str, Any]], layout: Dict[str, Any]) -> str:
    margin = layout["margin_mm"]
    ts = layout["test_square"]
    tx, ty, ts_size = ts["x_mm"], ts["y_mm"], ts["width_mm"]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">',
        f"  <title>{xml_escape(name)} — Выкройка A4 1:1 (CraftyNook Home)</title>",
        '  <rect id="sheet-bg" x="0" y="0" width="210" height="297" fill="#ffffff"/>',
        '  <g id="sheet-header">',
        f'    <line x1="{margin:.1f}" y1="12" x2="{A4_W_MM - margin:.1f}" y2="12" stroke="#c86d51" stroke-width="0.6"/>',
        f'    <text x="{margin:.1f}" y="20" font-family="Arial, DejaVu Sans, sans-serif" font-size="6.0" font-weight="700" fill="#2c2520">{xml_escape(name)}</text>',
        f'    <text x="{margin:.1f}" y="25.2" font-family="Arial, DejaVu Sans, sans-serif" font-size="3.0" fill="#6b5e54">Без припусков на швы / No seam allowance • Фетр 1–1,2 мм • Масштаб 1:1</text>',
        f'    <rect x="{A4_W_MM - margin - 34:.1f}" y="14.5" width="34" height="12.5" rx="2.2" fill="#f7eae5" stroke="#c86d51" stroke-width="0.45"/>',
        f'    <text x="{A4_W_MM - margin - 17:.1f}" y="20" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="3.3" font-weight="700" fill="#8f422b">A4 • 1:1</text>',
        f'    <text x="{A4_W_MM - margin - 17:.1f}" y="24.5" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="2.3" fill="#8f422b">100% Actual Size</text>',
        f'    <line x1="{margin:.1f}" y1="31.5" x2="{A4_W_MM - margin:.1f}" y2="31.5" stroke="#dfd6ca" stroke-width="0.35"/>',
        '  </g>',
        '  <g id="test-square">',
        f'    <rect x="{tx:.2f}" y="{ty:.2f}" width="{ts_size:.2f}" height="{ts_size:.2f}" fill="#fbf9f6" stroke="#3B2F2F" stroke-width="0.45"/>',
        f'    <line x1="{tx + 1:.2f}" y1="{ty + ts_size / 2:.2f}" x2="{tx + ts_size - 1:.2f}" y2="{ty + ts_size / 2:.2f}" stroke="#cbbda9" stroke-width="0.2" stroke-dasharray="1.5,1.5"/>',
        f'    <line x1="{tx + ts_size / 2:.2f}" y1="{ty + 1:.2f}" x2="{tx + ts_size / 2:.2f}" y2="{ty + ts_size - 1:.2f}" stroke="#cbbda9" stroke-width="0.2" stroke-dasharray="1.5,1.5"/>',
        f'    <text x="{tx + ts_size / 2:.2f}" y="{ty + 22:.2f}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="4.4" font-weight="700" fill="#2c2520">50 × 50 мм</text>',
        f'    <text x="{tx + ts_size / 2:.2f}" y="{ty + 27:.2f}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="3.0" fill="#5e5248">5 × 5 см</text>',
        f'    <text x="{tx + ts_size / 2:.2f}" y="{ty + 31.5:.2f}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="2.2" fill="#7c6858">≈ 1.97 × 1.97 in</text>',
        f'    <text x="{tx + ts_size / 2:.2f}" y="{ty + ts_size + 4.0:.2f}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="2.5" font-weight="700" fill="#2c2520">Контрольный квадрат</text>',
        f'    <text x="{tx + ts_size / 2:.2f}" y="{ty + ts_size + 7.2:.2f}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="2.0" fill="#7c6858">Печатать 100% / Actual Size</text>',
        '  </g>',
    ]

    for p in parts:
        d_str = segs_to_svg_d(p["placed_segs_mm"], offset_x=p["sheet_x_mm"], offset_y=p["sheet_y_mm"], scale=1.0)
        cx = p["sheet_x_mm"] + p["sheet_w_mm"] / 2.0
        ly = p["sheet_y_mm"] + p["sheet_h_mm"] + 3.8
        lines.append(
            f'  <g id="{p["id"]}" data-name="{xml_escape(p["name"])}" '
            f'data-width-mm="{p["width_mm"]:.1f}" data-height-mm="{p["height_mm"]:.1f}">'
        )
        lines.append(
            f'    <path d="{d_str}" fill="none" stroke="#3B2F2F" stroke-width="0.45" '
            f'stroke-linejoin="round" stroke-linecap="round"/>'
        )
        lines.append(
            f'    <text x="{cx:.2f}" y="{ly:.2f}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" '
            f'font-size="2.5" font-weight="700" fill="#2c2520">{xml_escape(p["name"])} ({p["width_mm"]:.1f} × {p["height_mm"]:.1f} мм)</text>'
        )
        lines.append("  </g>")

    lines.extend([
        '  <g id="sheet-footer">',
        f'    <line x1="{margin:.1f}" y1="281" x2="{A4_W_MM - margin:.1f}" y2="281" stroke="#dfd6ca" stroke-width="0.35"/>',
        f'    <text x="{A4_W_MM / 2:.1f}" y="286.5" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="2.5" fill="#5e5248">{xml_escape(FOOTER_TEXT)}</text>',
        f'    <text x="{A4_W_MM / 2:.1f}" y="290.2" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif" font-size="2.0" fill="#8f8276">Только для личного творчества / For personal use only • v{PIPELINE_VERSION}</text>',
        '  </g>',
        '</svg>',
    ])
    return "\n".join(lines) + "\n"


def build_pattern_pdf(out_pdf: Path, name: str, parts: List[Dict[str, Any]], layout: Dict[str, Any]) -> Optional[str]:
    reg_font, bold_font = find_cyrillic_fonts()
    font_reg_name = "Helvetica"
    font_bold_name = "Helvetica-Bold"
    if reg_font:
        pdfmetrics.registerFont(TTFont("CNReg", reg_font))
        font_reg_name = "CNReg"
        if bold_font:
            pdfmetrics.registerFont(TTFont("CNBold", bold_font))
            font_bold_name = "CNBold"
        else:
            font_bold_name = "CNReg"

    def y_pdf(y_mm: float) -> float:
        return (A4_H_MM - y_mm) * RL_MM

    c = rl_canvas.Canvas(str(out_pdf), pagesize=(A4_W_MM * RL_MM, A4_H_MM * RL_MM))
    c.setTitle(f"{name} — CraftyNook Home A4 1:1")
    c.setAuthor("CraftyNook Home")

    margin = layout["margin_mm"]
    # Шапка
    c.setStrokeColorRGB(0.784, 0.427, 0.318)
    c.setLineWidth(0.6 * RL_MM)
    c.line(margin * RL_MM, y_pdf(12.0), (A4_W_MM - margin) * RL_MM, y_pdf(12.0))

    c.setFillColorRGB(0.173, 0.145, 0.125)
    c.setFont(font_bold_name, 16.5)
    c.drawString(margin * RL_MM, y_pdf(20.0), name)

    c.setFillColorRGB(0.42, 0.37, 0.33)
    c.setFont(font_reg_name, 8.3)
    c.drawString(margin * RL_MM, y_pdf(25.2), "Без припусков на швы / No seam allowance • Фетр 1–1,2 мм • Масштаб 1:1")

    bx = A4_W_MM - margin - 34.0
    c.setFillColorRGB(0.969, 0.918, 0.898)
    c.setStrokeColorRGB(0.784, 0.427, 0.318)
    c.setLineWidth(0.45 * RL_MM)
    c.roundRect(bx * RL_MM, y_pdf(27.0), 34.0 * RL_MM, 12.5 * RL_MM, 2.2 * RL_MM, stroke=1, fill=1)
    c.setFillColorRGB(0.56, 0.26, 0.17)
    c.setFont(font_bold_name, 9.2)
    c.drawCentredString((bx + 17.0) * RL_MM, y_pdf(20.0), "A4 • 1:1")
    c.setFont(font_reg_name, 6.4)
    c.drawCentredString((bx + 17.0) * RL_MM, y_pdf(24.5), "100% Actual Size")

    c.setStrokeColorRGB(0.875, 0.839, 0.792)
    c.setLineWidth(0.35 * RL_MM)
    c.line(margin * RL_MM, y_pdf(31.5), (A4_W_MM - margin) * RL_MM, y_pdf(31.5))

    # Контрольный квадрат 50 x 50 мм
    ts = layout["test_square"]
    tx, ty, ts_size = ts["x_mm"], ts["y_mm"], ts["width_mm"]
    c.setFillColorRGB(0.984, 0.976, 0.965)
    c.setStrokeColorRGB(0.231, 0.184, 0.184)
    c.setLineWidth(0.45 * RL_MM)
    c.rect(tx * RL_MM, y_pdf(ty + ts_size), ts_size * RL_MM, ts_size * RL_MM, stroke=1, fill=1)

    c.saveState()
    c.setStrokeColorRGB(0.796, 0.741, 0.663)
    c.setLineWidth(0.2 * RL_MM)
    c.setDash(1.5 * RL_MM, 1.5 * RL_MM)
    c.line((tx + 1) * RL_MM, y_pdf(ty + ts_size / 2), (tx + ts_size - 1) * RL_MM, y_pdf(ty + ts_size / 2))
    c.line((tx + ts_size / 2) * RL_MM, y_pdf(ty + 1), (tx + ts_size / 2) * RL_MM, y_pdf(ty + ts_size - 1))
    c.restoreState()

    c.setFillColorRGB(0.173, 0.145, 0.125)
    c.setFont(font_bold_name, 12)
    c.drawCentredString((tx + ts_size / 2) * RL_MM, y_pdf(ty + 22.0), "50 × 50 мм")
    c.setFillColorRGB(0.37, 0.32, 0.28)
    c.setFont(font_reg_name, 8.2)
    c.drawCentredString((tx + ts_size / 2) * RL_MM, y_pdf(ty + 27.0), "5 × 5 см")
    c.setFillColorRGB(0.49, 0.41, 0.35)
    c.setFont(font_reg_name, 6.2)
    c.drawCentredString((tx + ts_size / 2) * RL_MM, y_pdf(ty + 31.5), "≈ 1.97 × 1.97 in")
    c.setFillColorRGB(0.173, 0.145, 0.125)
    c.setFont(font_bold_name, 7.0)
    c.drawCentredString((tx + ts_size / 2) * RL_MM, y_pdf(ty + ts_size + 4.0), "Контрольный квадрат")
    c.setFillColorRGB(0.49, 0.41, 0.35)
    c.setFont(font_reg_name, 5.7)
    c.drawCentredString((tx + ts_size / 2) * RL_MM, y_pdf(ty + ts_size + 7.2), "Печатать 100% / Actual Size")

    # Векторные детали (прямые кубические кривые Безье)
    c.setStrokeColorRGB(0.231, 0.184, 0.184)
    c.setLineWidth(0.45 * RL_MM)
    c.setLineJoin(1)
    c.setLineCap(1)

    for p in parts:
        segs = p["placed_segs_mm"]
        ox, oy = p["sheet_x_mm"], p["sheet_y_mm"]
        path_obj = c.beginPath()
        sx0, sy0 = segs[0][0]
        path_obj.moveTo((ox + sx0) * RL_MM, y_pdf(oy + sy0))
        for _, c1, c2, p3 in segs:
            path_obj.curveTo(
                (ox + c1[0]) * RL_MM, y_pdf(oy + c1[1]),
                (ox + c2[0]) * RL_MM, y_pdf(oy + c2[1]),
                (ox + p3[0]) * RL_MM, y_pdf(oy + p3[1]),
            )
        path_obj.close()
        c.drawPath(path_obj, stroke=1, fill=0)

        c.setFillColorRGB(0.173, 0.145, 0.125)
        c.setFont(font_bold_name, 7.0)
        label = f"{p['name']} ({p['width_mm']:.1f} × {p['height_mm']:.1f} мм)"
        c.drawCentredString((ox + p["sheet_w_mm"] / 2.0) * RL_MM, y_pdf(oy + p["sheet_h_mm"] + 3.8), label)

    # Подвал
    c.setStrokeColorRGB(0.875, 0.839, 0.792)
    c.setLineWidth(0.35 * RL_MM)
    c.line(margin * RL_MM, y_pdf(281.0), (A4_W_MM - margin) * RL_MM, y_pdf(281.0))
    c.setFillColorRGB(0.37, 0.32, 0.28)
    c.setFont(font_reg_name, 7.0)
    c.drawCentredString((A4_W_MM / 2.0) * RL_MM, y_pdf(286.5), FOOTER_TEXT)
    c.setFillColorRGB(0.56, 0.51, 0.46)
    c.setFont(font_reg_name, 5.7)
    c.drawCentredString((A4_W_MM / 2.0) * RL_MM, y_pdf(290.2), f"Только для личного творчества / For personal use only • v{PIPELINE_VERSION}")

    c.showPage()
    c.save()
    return reg_font


def render_check_trace_png(
    out_path: Path,
    sheet_rgb: np.ndarray,
    parts: List[Dict[str, Any]],
    orig_rgb: Optional[np.ndarray] = None,
    detected_quad: Optional[np.ndarray] = None,
) -> None:
    overlay = sheet_rgb.copy()
    for p in parts:
        pts = sample_bezier_segs(p["segs_px"], steps_per_seg=14)
        poly = np.array([[int(round(x)), int(round(y))] for x, y in pts], dtype=np.int32)
        cv2.polylines(overlay, [poly], isClosed=True, color=(225, 30, 30), thickness=3, lineType=cv2.LINE_AA)

    pil_img = Image.fromarray(overlay)
    draw = ImageDraw.Draw(pil_img)
    reg_font, bold_font = find_cyrillic_fonts()
    f_lbl = load_pil_font(bold_font or reg_font, max(16, sheet_rgb.shape[0] // 55))

    for p in parts:
        bx0, by0, bx1, by1 = p["bbox_px"]
        cx, cy = (bx0 + bx1) / 2.0, (by0 + by1) / 2.0
        txt = f"{p['id']}\n{p['width_mm']:.1f}×{p['height_mm']:.1f} мм"
        bb = draw.multiline_textbbox((cx, cy), txt, font=f_lbl, anchor="mm", align="center")
        draw.rounded_rectangle([bb[0] - 6, bb[1] - 4, bb[2] + 6, bb[3] + 4], radius=6, fill=(255, 255, 255, 230), outline=(225, 30, 30), width=2)
        draw.multiline_text((cx, cy), txt, font=f_lbl, fill=(180, 20, 20), anchor="mm", align="center")

    # Если выравнивали перспективу — прикрепим миниатюру исходника слева
    if orig_rgb is not None and detected_quad is not None:
        src_vis = orig_rgb.copy()
        cv2.polylines(src_vis, [detected_quad.astype(np.int32)], True, (30, 180, 60), thickness=6, lineType=cv2.LINE_AA)
        src_pil = Image.fromarray(src_vis)
        target_h = pil_img.height
        target_w = int(round(src_pil.width * (target_h / src_pil.height)))
        src_pil = src_pil.resize((target_w, target_h), Image.Resampling.LANCZOS)
        canvas = Image.new("RGB", (src_pil.width + pil_img.width + 16, target_h), (242, 238, 232))
        canvas.paste(src_pil, (0, 0))
        canvas.paste(pil_img, (src_pil.width + 16, 0))
        canvas.save(out_path)
    else:
        pil_img.save(out_path)


def render_check_a4_png(out_path: Path, name: str, parts: List[Dict[str, Any]], layout: Dict[str, Any], status: str) -> None:
    ppm = 6.0  # ~152 DPI -> 1260 x 1782 px
    w_px = int(round(A4_W_MM * ppm))
    h_px = int(round(A4_H_MM * ppm))
    img = Image.new("RGB", (w_px, h_px), (255, 255, 255))
    draw = ImageDraw.Draw(img)

    reg_font, bold_font = find_cyrillic_fonts()
    f_title = load_pil_font(bold_font, int(5.6 * ppm))
    f_sub = load_pil_font(reg_font, int(2.9 * ppm))
    f_badge = load_pil_font(bold_font, int(3.2 * ppm))
    f_sq = load_pil_font(bold_font, int(4.4 * ppm))
    f_lbl = load_pil_font(bold_font, int(2.6 * ppm))
    f_foot = load_pil_font(reg_font, int(2.4 * ppm))

    margin = layout["margin_mm"]
    # Пунктирная рамка безопасных полей 15 мм (только для check_a4.png)
    draw.rectangle(
        [margin * ppm, margin * ppm, (A4_W_MM - margin) * ppm, (A4_H_MM - margin) * ppm],
        outline=(215, 190, 175), width=2,
    )

    # Шапка
    draw.line([margin * ppm, 12 * ppm, (A4_W_MM - margin) * ppm, 12 * ppm], fill=(200, 109, 81), width=4)
    draw.text((margin * ppm, 14.5 * ppm), name, font=f_title, fill=(44, 37, 32))
    draw.text((margin * ppm, 22.0 * ppm), "Без припусков на швы / No seam allowance • Фетр 1–1,2 мм • Масштаб 1:1", font=f_sub, fill=(107, 94, 84))

    bx = A4_W_MM - margin - 34.0
    draw.rounded_rectangle([bx * ppm, 14.5 * ppm, (bx + 34.0) * ppm, 27.0 * ppm], radius=12, fill=(247, 234, 229), outline=(200, 109, 81), width=3)
    draw.text(((bx + 17.0) * ppm, 19.0 * ppm), "A4 • 1:1", font=f_badge, fill=(143, 66, 43), anchor="mm")
    draw.text(((bx + 17.0) * ppm, 23.8 * ppm), "100% Actual Size", font=f_foot, fill=(143, 66, 43), anchor="mm")

    # Контрольный квадрат 50x50 мм
    ts = layout["test_square"]
    tx, ty, ts_size = ts["x_mm"], ts["y_mm"], ts["width_mm"]
    draw.rectangle([tx * ppm, ty * ppm, (tx + ts_size) * ppm, (ty + ts_size) * ppm], fill=(251, 249, 246), outline=(59, 47, 47), width=3)
    draw.text(((tx + ts_size / 2) * ppm, (ty + 22) * ppm), "50 × 50 мм", font=f_sq, fill=(44, 37, 32), anchor="mm")
    draw.text(((tx + ts_size / 2) * ppm, (ty + 28) * ppm), "5 × 5 см", font=f_sub, fill=(94, 82, 72), anchor="mm")
    draw.text(((tx + ts_size / 2) * ppm, (ty + ts_size + 4.2) * ppm), "Контрольный квадрат", font=f_lbl, fill=(44, 37, 32), anchor="mm")

    # Детали
    for p in parts:
        pts = sample_bezier_segs(p["placed_segs_mm"], steps_per_seg=14)
        poly = [((pt[0] + p["sheet_x_mm"]) * ppm, (pt[1] + p["sheet_y_mm"]) * ppm) for pt in pts]
        draw.polygon(poly, fill=(246, 243, 238), outline=(59, 47, 47))
        draw.line(poly + [poly[0]], fill=(59, 47, 47), width=3, joint="curve")
        cx = (p["sheet_x_mm"] + p["sheet_w_mm"] / 2.0) * ppm
        ly = (p["sheet_y_mm"] + p["sheet_h_mm"] + 3.6) * ppm
        draw.text((cx, ly), f"{p['name']} ({p['width_mm']:.1f} × {p['height_mm']:.1f} мм)", font=f_lbl, fill=(44, 37, 32), anchor="mm")

    # Подвал + бейдж статуса
    draw.line([margin * ppm, 281 * ppm, (A4_W_MM - margin) * ppm, 281 * ppm], fill=(223, 214, 202), width=2)
    draw.text(((A4_W_MM / 2) * ppm, 286.2 * ppm), FOOTER_TEXT, font=f_foot, fill=(94, 82, 72), anchor="mm")
    status_color = (45, 111, 77) if status == "PASS" else (180, 50, 50)
    draw.rounded_rectangle([(A4_W_MM - margin - 26) * ppm, 283.2 * ppm, (A4_W_MM - margin) * ppm, 289.2 * ppm], radius=8, fill=status_color)
    draw.text(((A4_W_MM - margin - 13) * ppm, 286.2 * ppm), status, font=f_foot, fill=(255, 255, 255), anchor="mm")

    img.save(out_path)


# ============================================================================
# 6. CLI
# ============================================================================

def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="CraftyNook Home Auto Pattern Pipeline (CPU)")
    parser.add_argument("input", type=str, help="Путь к исходной картинке (.png, .jpg, .webp)")
    parser.add_argument("--name", type=str, default="Выкройка из фетра", help="Название проекта (RU)")
    parser.add_argument("--height-mm", type=float, default=130.0, help="Целевая высота игрушки в мм")
    parser.add_argument("--crop-left", nargs="?", const=0.52, type=float, default=None, help="Взять только левую часть схемы (например --crop-left или --crop-left 0.52)")
    parser.add_argument("--detect-sheet", choices=["auto", "on", "off"], default="auto", help="Автопоиск и выравнивание белого листка выкройки на фото")
    parser.add_argument("--scale-mode", choices=["auto", "largest", "pair"], default="auto", help="Способ расчёта масштаба по --height-mm")
    parser.add_argument("--threshold", type=int, default=175, help="Порог тёмных контуров (0..255)")
    parser.add_argument("--erode-px", type=float, default=2.0, help="Эрозия маски в пикселях (~половина толщины линии)")
    parser.add_argument("--min-area", type=int, default=400, help="Минимальная площадь детали в px²")
    parser.add_argument("--corner-angle", type=float, default=128.0, help="Угол (град) сохранения острых вершин")
    parser.add_argument("--gap-mm", type=float, default=8.0, help="Минимальный зазор между деталями на листе A4 (мм)")
    parser.add_argument("--margin-mm", type=float, default=15.0, help="Безопасные поля листа A4 (мм)")
    parser.add_argument("--part-names", type=str, default=None, help="Названия деталей через запятую (в порядке от самой крупной к мелкой)")
    parser.add_argument("--out-dir", type=str, default=None, help="Явная выходная папка")
    args = parser.parse_args(argv)

    input_path = Path(args.input).resolve()
    if not input_path.is_file():
        print(f"ОШИБКА: файл не найден: {input_path}", file=sys.stderr)
        return 1

    project_root = Path(__file__).resolve().parent.parent
    slug = slugify(args.name)
    out_dir = Path(args.out_dir).resolve() if args.out_dir else (project_root / "output" / slug)
    out_dir.mkdir(parents=True, exist_ok=True)
    report_path = out_dir / "report.json"

    # 1. Загрузка и выравнивание листка выкройки
    orig_rgb = read_image_rgb(input_path)
    sheet_rgb, detected_quad, sheet_mode = detect_and_warp_paper_sheet(orig_rgb, mode=args.detect_sheet)

    # Защита от обычных фотографий готовых игрушек без нарисованной выкройки
    if args.detect_sheet == "auto" and sheet_mode == "no_sheet_detected":
        msg = (
            "На картинке не обнаружен ни плоский белый чертёж, ни белый листок выкройки на фото. "
            "Чтобы не обводить тени и фон, трассировка остановлена. "
            "Используйте плоский Ч/Б чертёж на белом фоне, фото с листком выкройки, "
            "приложение «Калька выкроек 1:1» (pattern-tracer) или флаг --detect-sheet off."
        )
        fail_report = {
            "pipeline_version": PIPELINE_VERSION,
            "generated_at": datetime.now().isoformat(timespec="seconds"),
            "status": "NEEDS_FIX",
            "name": args.name,
            "input_file": str(input_path),
            "sheet_detection": sheet_mode,
            "parts_count": 0,
            "parts": [],
            "warnings": [],
            "errors": [msg],
        }
        report_path.write_text(json.dumps(fail_report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\n=== CraftyNook Home Auto Pattern v{PIPELINE_VERSION} | Статус: NEEDS_FIX ===")
        print(f"[ERROR] {msg}")
        print(f"Отчёт сохранён в: {report_path}")
        return 3

    if args.crop_left is not None:
        frac = max(0.15, min(0.95, float(args.crop_left)))
        crop_w = int(round(sheet_rgb.shape[1] * frac))
        sheet_rgb = sheet_rgb[:, :crop_w]

    # 2. Извлечение внешних контуров и аппроксимация Безье
    raw_parts = extract_part_contours(
        sheet_rgb,
        threshold=args.threshold,
        erode_px=args.erode_px,
        min_area=args.min_area,
        corner_angle=args.corner_angle,
        reject_border_touch=(detected_quad is not None),
    )
    if not raw_parts:
        print("ОШИБКА: не удалось выделить ни одной детали. Попробуйте изменить --threshold или --min-area.", file=sys.stderr)
        return 2

    # 3. Пропорциональное масштабирование в мм
    mm_per_px, scale_used = compute_mm_per_px(raw_parts, height_mm=args.height_mm, scale_mode=args.scale_mode)

    custom_names = [s.strip() for s in args.part_names.split(",") if s.strip()] if args.part_names else []
    parts: List[Dict[str, Any]] = []
    for i, rp in enumerate(raw_parts, start=1):
        bx0, by0, _, _ = rp["bbox_px"]
        segs_mm: List[CubicSeg] = []
        for seg in rp["segs_px"]:
            segs_mm.append(tuple(((pt[0] - bx0) * mm_per_px, (pt[1] - by0) * mm_per_px) for pt in seg))  # type: ignore[arg-type]
        x0m, y0m, x1m, y1m = bezier_bbox(segs_mm)
        part_id = f"part-{i:02d}"
        part_name = custom_names[i - 1] if i - 1 < len(custom_names) else f"Деталь {i}"
        parts.append({
            "id": part_id,
            "name": part_name,
            "width_mm": round(x1m - x0m, 2),
            "height_mm": round(y1m - y0m, 2),
            "bezier_segments": len(segs_mm),
            "segs_px": rp["segs_px"],
            "bbox_px": rp["bbox_px"],
            "segs_mm": segs_mm,
        })

    # 4. Раскладка A4 и автопроверка
    layout = pack_parts_on_a4(parts, margin_mm=args.margin_mm, gap_mm=args.gap_mm)
    status, warnings, errors = validate_layout(parts, layout)

    # 5. Генерация выходных файлов
    svg_path = out_dir / "pattern_a4.svg"
    pdf_path = out_dir / "pattern_a4.pdf"
    trace_png = out_dir / "check_trace.png"
    a4_png = out_dir / "check_a4.png"
    report_path = out_dir / "report.json"
    latest_svg = project_root / "latest_pattern.svg"

    svg_text = build_pattern_svg(args.name, parts, layout)
    svg_path.write_text(svg_text, encoding="utf-8")
    shutil.copyfile(svg_path, latest_svg)

    font_used = build_pattern_pdf(pdf_path, args.name, parts, layout)
    render_check_trace_png(trace_png, sheet_rgb, parts, orig_rgb=orig_rgb, detected_quad=detected_quad)
    render_check_a4_png(a4_png, args.name, parts, layout, status)

    report = {
        "pipeline_version": PIPELINE_VERSION,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "status": status,
        "name": args.name,
        "input_file": str(input_path),
        "sheet_detection": sheet_mode,
        "crop_left": args.crop_left,
        "target_height_mm": args.height_mm,
        "scale_mode_used": scale_used,
        "mm_per_px": round(mm_per_px, 5),
        "parts_count": len(parts),
        "test_square_mm": {"width_mm": TEST_SQ_SIZE_MM, "height_mm": TEST_SQ_SIZE_MM},
        "a4_mm": {"width_mm": A4_W_MM, "height_mm": A4_H_MM, "margin_mm": args.margin_mm, "gap_mm": args.gap_mm},
        "font_pdf": font_used or "Helvetica (fallback)",
        "parts": [
            {
                "id": p["id"],
                "name": p["name"],
                "width_mm": p["width_mm"],
                "height_mm": p["height_mm"],
                "sheet_x_mm": p["sheet_x_mm"],
                "sheet_y_mm": p["sheet_y_mm"],
                "rotation_deg": p["rotation_deg"],
                "bezier_segments": p["bezier_segments"],
            }
            for p in parts
        ],
        "warnings": warnings,
        "errors": errors,
        "outputs": {
            "pattern_a4_svg": str(svg_path),
            "pattern_a4_pdf": str(pdf_path),
            "check_trace_png": str(trace_png),
            "check_a4_png": str(a4_png),
            "latest_pattern_svg": str(latest_svg),
        },
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    # Таблица в консоль
    print(f"\n=== CraftyNook Home Auto Pattern v{PIPELINE_VERSION} | Статус: {status} ===")
    print(f"Проект: {args.name} | Режим листа: {sheet_mode} | Масштаб: {scale_used} ({mm_per_px:.4f} мм/px)")
    print(f"Контрольный квадрат: {TEST_SQ_SIZE_MM:.1f} × {TEST_SQ_SIZE_MM:.1f} мм")
    print(f"{'ID':<10} {'Ширина (мм)':>12} {'Высота (мм)':>12} {'Кривых':>8} {'Поворот':>8}")
    print("-" * 56)
    for p in parts:
        print(f"{p['id']:<10} {p['width_mm']:>12.1f} {p['height_mm']:>12.1f} {p['bezier_segments']:>8} {p['rotation_deg']:>7}°")
    if warnings:
        print("\nПРЕДУПРЕЖДЕНИЯ:")
        for w in warnings:
            print(f"  [WARNING] {w}")
    if errors:
        print("\nОШИБКИ:")
        for e in errors:
            print(f"  [ERROR] {e}")
    print(f"\nСохранено в: {out_dir}")
    print(f"Копия для конструктора: {latest_svg}")
    return 0 if status == "PASS" else 3


if __name__ == "__main__":
    raise SystemExit(main())
