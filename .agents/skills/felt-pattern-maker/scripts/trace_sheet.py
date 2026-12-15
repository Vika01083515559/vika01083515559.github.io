#!/usr/bin/env python3
"""
Авто-трассировка плоской чёрно-белой картинки-чертежа в чистые векторные SVG-детали
(кривые Безье) с пропорциональным масштабированием в миллиметры и генерацией
trace_preview.png + базового project.json.

Использование:
  python3 trace_sheet.py input.png --out-dir ./work_pattern --main-width-mm 100
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from common import (  # noqa: E402
    FELT_PRESETS,
    PALETTE,
    SKILL_VERSION,
    CubicSegment,
    Point,
    Subpath,
    auto_layout_sheet,
    compute_bbox,
    find_cyrillic_fonts,
    make_default_project,
    sample_subpaths,
    transform_subpaths,
    write_part_svg,
)


# ============================================================================
# Алгоритм Шнайдера: подгонка плавных кубических кривых Безье к полилинии
# ============================================================================

def _v_sub(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    return a - b


def _v_len(a: np.ndarray) -> float:
    return float(math.hypot(a[0], a[1]))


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


def _chord_length_parameterize(pts: np.ndarray) -> np.ndarray:
    n = len(pts)
    u = np.zeros(n, dtype=np.float64)
    for i in range(1, n):
        u[i] = u[i - 1] + _v_len(pts[i] - pts[i - 1])
    total = u[-1]
    if total > 1e-12:
        u /= total
    return u


def _generate_bezier(
    pts: np.ndarray,
    u: np.ndarray,
    tan1: np.ndarray,
    tan2: np.ndarray,
) -> List[np.ndarray]:
    n = len(pts)
    p0 = pts[0]
    p3 = pts[-1]
    c = np.zeros((2, 2), dtype=np.float64)
    x = np.zeros(2, dtype=np.float64)

    for i in range(n):
        t = float(u[i])
        mt = 1.0 - t
        b0 = mt ** 3
        b1 = 3.0 * (mt ** 2) * t
        b2 = 3.0 * mt * (t ** 2)
        b3 = t ** 3

        a1 = tan1 * b1
        a2 = tan2 * b2
        c[0, 0] += float(np.dot(a1, a1))
        c[0, 1] += float(np.dot(a1, a2))
        c[1, 0] = c[0, 1]
        c[1, 1] += float(np.dot(a2, a2))

        tmp = pts[i] - (p0 * (b0 + b1) + p3 * (b2 + b3))
        x[0] += float(np.dot(a1, tmp))
        x[1] += float(np.dot(a2, tmp))

    det_c0_c1 = c[0, 0] * c[1, 1] - c[1, 0] * c[0, 1]
    det_c0_x = c[0, 0] * x[1] - c[1, 0] * x[0]
    det_x_c1 = x[0] * c[1, 1] - x[1] * c[0, 1]

    alpha_l = (det_x_c1 / det_c0_c1) if abs(det_c0_c1) > 1e-9 else 0.0
    alpha_r = (det_c0_x / det_c0_c1) if abs(det_c0_c1) > 1e-9 else 0.0

    seg_len = _v_len(p3 - p0)
    eps = 1e-6 * seg_len
    if alpha_l < eps or alpha_r < eps or alpha_l > seg_len * 2.0 or alpha_r > seg_len * 2.0:
        dist = seg_len / 3.0
        return [p0, p0 + tan1 * dist, p3 + tan2 * dist, p3]
    return [p0, p0 + tan1 * alpha_l, p3 + tan2 * alpha_r, p3]


def _compute_max_error(pts: np.ndarray, ctrl: Sequence[np.ndarray], u: np.ndarray) -> Tuple[float, int]:
    max_sq = 0.0
    split_idx = len(pts) // 2
    for i in range(1, len(pts) - 1):
        p = _eval_cubic(ctrl, float(u[i]))
        diff = p - pts[i]
        d2 = float(np.dot(diff, diff))
        if d2 >= max_sq:
            max_sq = d2
            split_idx = i
    return max_sq, split_idx


def _reparameterize(pts: np.ndarray, u: np.ndarray, ctrl: Sequence[np.ndarray]) -> np.ndarray:
    new_u = u.copy()
    for i in range(len(pts)):
        t = float(u[i])
        q = _eval_cubic(ctrl, t) - pts[i]
        q1 = _eval_cubic_d1(ctrl, t)
        q2 = _eval_cubic_d2(ctrl, t)
        num = float(np.dot(q, q1))
        den = float(np.dot(q1, q1) + np.dot(q, q2))
        if abs(den) > 1e-12:
            nt = t - num / den
            if 0.0 <= nt <= 1.0:
                new_u[i] = nt
    return new_u


def _fit_cubic_recursive(
    pts: np.ndarray,
    tan1: np.ndarray,
    tan2: np.ndarray,
    error_sq: float,
    depth: int = 0,
) -> List[CubicSegment]:
    n = len(pts)
    if n <= 2:
        dist = _v_len(pts[-1] - pts[0]) / 3.0
        c1 = pts[0] + tan1 * dist
        c2 = pts[-1] + tan2 * dist
        return [(tuple(pts[0]), tuple(c1), tuple(c2), tuple(pts[-1]))]  # type: ignore[list-item]

    u = _chord_length_parameterize(pts)
    ctrl = _generate_bezier(pts, u, tan1, tan2)
    max_err, split_idx = _compute_max_error(pts, ctrl, u)
    if max_err < error_sq:
        return [(tuple(ctrl[0]), tuple(ctrl[1]), tuple(ctrl[2]), tuple(ctrl[3]))]  # type: ignore[list-item]

    if max_err < error_sq * 4.0:
        for _ in range(4):
            u_p = _reparameterize(pts, u, ctrl)
            ctrl = _generate_bezier(pts, u_p, tan1, tan2)
            max_err, split_idx = _compute_max_error(pts, ctrl, u_p)
            if max_err < error_sq:
                return [(tuple(ctrl[0]), tuple(ctrl[1]), tuple(ctrl[2]), tuple(ctrl[3]))]  # type: ignore[list-item]
            u = u_p

    if depth >= 10 or n <= 4:
        return [(tuple(ctrl[0]), tuple(ctrl[1]), tuple(ctrl[2]), tuple(ctrl[3]))]  # type: ignore[list-item]

    split_idx = max(1, min(n - 2, split_idx))
    center_vec = pts[split_idx - 1] - pts[split_idx + 1]
    center_tan = _v_norm(center_vec)
    left = _fit_cubic_recursive(pts[: split_idx + 1], tan1, center_tan, error_sq, depth + 1)
    right = _fit_cubic_recursive(pts[split_idx:], -center_tan, tan2, error_sq, depth + 1)
    return left + right


def _smooth_open_chain(pts: np.ndarray, passes: int = 2) -> np.ndarray:
    """Мягкое 3-точечное сглаживание с жёсткой фиксацией концевых точек (углов)."""
    if len(pts) <= 4 or passes <= 0:
        return pts
    arr = pts.astype(np.float64).copy()
    for _ in range(passes):
        nxt = arr.copy()
        nxt[1:-1] = 0.25 * arr[:-2] + 0.5 * arr[1:-1] + 0.25 * arr[2:]
        arr = nxt
    return arr


def _smooth_closed_ring(pts: np.ndarray, passes: int = 3) -> np.ndarray:
    if len(pts) <= 6 or passes <= 0:
        return pts
    arr = pts.astype(np.float64).copy()
    for _ in range(passes):
        arr = 0.25 * np.roll(arr, 1, axis=0) + 0.5 * arr + 0.25 * np.roll(arr, -1, axis=0)
    return arr


def _resample_closed_contour(contour_xy: np.ndarray, step_px: float = 2.0) -> np.ndarray:
    """Равномерная передискретизация замкнутого контура по длине дуги."""
    n = len(contour_xy)
    if n < 3:
        return contour_xy
    closed = np.vstack([contour_xy, contour_xy[0:1]])
    diffs = np.diff(closed, axis=0)
    lens = np.hypot(diffs[:, 0], diffs[:, 1])
    perim = float(np.sum(lens))
    if perim < 6.0:
        return contour_xy
    count = max(16, int(round(perim / max(1.0, step_px))))
    cum = np.concatenate([[0.0], np.cumsum(lens)])
    targets = np.linspace(0.0, perim, count, endpoint=False)
    xs = np.interp(targets, cum, closed[:, 0])
    ys = np.interp(targets, cum, closed[:, 1])
    return np.column_stack([xs, ys])


def _detect_corner_indices(pts: np.ndarray, window: int = 4, angle_deg_thresh: float = 52.0) -> List[int]:
    n = len(pts)
    if n < window * 3:
        return []
    angles = np.zeros(n, dtype=np.float64)
    for i in range(n):
        p_prev = pts[(i - window) % n]
        p_cur = pts[i]
        p_next = pts[(i + window) % n]
        v1 = p_cur - p_prev
        v2 = p_next - p_cur
        n1, n2 = _v_len(v1), _v_len(v2)
        if n1 > 1e-6 and n2 > 1e-6:
            cos_a = max(-1.0, min(1.0, float(np.dot(v1, v2)) / (n1 * n2)))
            angles[i] = math.degrees(math.acos(cos_a))

    corners: List[int] = []
    min_sep = max(window + 1, 5)
    for i in range(n):
        if angles[i] < angle_deg_thresh:
            continue
        is_peak = True
        for k in range(-window + 1, window):
            if k != 0 and angles[(i + k) % n] > angles[i]:
                is_peak = False
                break
        if is_peak:
            if not corners or ((i - corners[-1]) >= min_sep and (n - i + corners[0]) >= min_sep):
                corners.append(i)
    return corners


def contour_to_bezier_subpath(
    contour_xy: np.ndarray,
    smoothness: float = 1.0,
) -> Subpath:
    """
    Преобразует замкнутый контур (Nx2 в пикселях) в чистый замкнутый Subpath кубических Безье.
    """
    smoothness = max(0.3, min(3.0, float(smoothness)))
    pts = _resample_closed_contour(contour_xy, step_px=2.0)
    n = len(pts)
    if n < 6:
        return []

    # Находим острые углы (например, верхние углы ножек или стыки ушек)
    win = max(3, int(round(4 * smoothness)))
    corners = _detect_corner_indices(pts, window=win, angle_deg_thresh=52.0)

    error_tol = 1.35 * smoothness
    error_sq = error_tol * error_tol

    if len(corners) >= 2:
        sub: Subpath = []
        for idx, c_start in enumerate(corners):
            c_end = corners[(idx + 1) % len(corners)]
            if c_end > c_start:
                chain = pts[c_start : c_end + 1]
            else:
                chain = np.vstack([pts[c_start:], pts[: c_end + 1]])
            if len(chain) < 2:
                continue
            chain = _smooth_open_chain(chain, passes=max(1, int(round(2 * smoothness))))
            k = min(3, len(chain) - 1)
            tan1 = _v_norm(chain[k] - chain[0])
            tan2 = _v_norm(chain[-k - 1] - chain[-1])
            sub.extend(_fit_cubic_recursive(chain, tan1, tan2, error_sq))
        return sub

    # Нет выраженных острых углов — сглаживаем всё кольцо и делим в 2 экстремальных точках (min X, max X)
    ring = _smooth_closed_ring(pts, passes=max(2, int(round(3 * smoothness))))
    idx_a = int(np.argmin(ring[:, 0]))
    idx_b = int(np.argmax(ring[:, 0]))
    if idx_a > idx_b:
        idx_a, idx_b = idx_b, idx_a
    if idx_b - idx_a < 3 or (len(ring) - idx_b + idx_a) < 3:
        idx_a = 0
        idx_b = len(ring) // 2

    def _ring_tan(i: int) -> np.ndarray:
        span = max(2, min(4, len(ring) // 8))
        return _v_norm(ring[(i + span) % len(ring)] - ring[(i - span) % len(ring)])

    chain1 = ring[idx_a : idx_b + 1]
    chain2 = np.vstack([ring[idx_b:], ring[: idx_a + 1]])
    t_a = _ring_tan(idx_a)
    t_b = _ring_tan(idx_b)

    seg1 = _fit_cubic_recursive(chain1, t_a, -t_b, error_sq)
    seg2 = _fit_cubic_recursive(chain2, t_b, -t_a, error_sq)
    return seg1 + seg2


# ============================================================================
# Бинаризация и извлечение контуров деталей из Ч/Б картинки
# ============================================================================

def _load_grayscale(image_path: Path) -> np.ndarray:
    with Image.open(image_path) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA") or ("transparency" in im.info):
            rgba = im.convert("RGBA")
            bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
            bg.paste(rgba, (0, 0), rgba)
            gray_im = bg.convert("L")
        else:
            gray_im = im.convert("L")
        return np.array(gray_im, dtype=np.uint8)


def _extract_part_contours(gray: np.ndarray) -> List[np.ndarray]:
    """
    Чисто выделяет замкнутые внешние контуры деталей на светлом фоне,
    удаляя мелкий шум, рамку листа и корректируя толщину полых обводок к центру штриха.
    """
    h, w = gray.shape
    blur = cv2.GaussianBlur(gray, (3, 3), 0)

    otsu_val, inv_otsu = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    block = max(25, (min(w, h) // 20) | 1)
    inv_adapt = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, block, 9
    )
    # Отсекаем ложные срабатывания адаптивного порога на чистом белом фоне
    dark_gate = (blur < min(225, max(160, int(otsu_val) + 25))).astype(np.uint8) * 255
    mask = cv2.bitwise_or(inv_otsu, cv2.bitwise_and(inv_adapt, dark_gate))

    # Замыкаем мелкие 1-2 px разрывы в нарисованных линиях
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k_close, iterations=1)

    # Убираем внешнюю рамку листа, если ИИ обвёл весь чертёж рамкой
    contours_cc, hierarchy = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    if hierarchy is not None and len(contours_cc) > 0:
        hier = hierarchy[0]
        cleaned = mask.copy()
        removed_frame = False
        for i, cnt in enumerate(contours_cc):
            if hier[i][3] != -1:
                continue
            x, y, cw, ch = cv2.boundingRect(cnt)
            if (cw > 0.88 * w and ch > 0.88 * h) and hier[i][2] != -1:
                cv2.drawContours(cleaned, [cnt], -1, 0, thickness=-1)
                # Оставляем только то, что внутри дырки рамки: перерисовываем дочерние объекты
                child = hier[i][2]
                while child != -1:
                    cv2.drawContours(cleaned, [contours_cc[child]], -1, 255, thickness=-1)
                    # Убираем заливку если это были полые детали: берём исходную mask внутри дырки
                    child = hier[child][0]
                # Простой способ: обнулить только саму внешнюю компоненту рамки на маске связных компонент
                removed_frame = True
        if removed_frame:
            num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
            cleaned = mask.copy()
            for lbl_id in range(1, num_lbl):
                bw = stats[lbl_id, cv2.CC_STAT_WIDTH]
                bh = stats[lbl_id, cv2.CC_STAT_HEIGHT]
                area = stats[lbl_id, cv2.CC_STAT_AREA]
                if bw > 0.88 * w and bh > 0.88 * h and area < 0.35 * w * h:
                    cleaned[labels == lbl_id] = 0
            mask = cleaned

    # Ищем внешние контуры деталей
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    min_area = max(36.0, 0.00025 * w * h)

    result_contours: List[np.ndarray] = []
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area:
            continue
        x, y, cw, ch = cv2.boundingRect(cnt)
        if cw < 6 or ch < 6:
            continue

        # Проверяем, является ли деталь полым контуром (чёрная обводка с белой серединой)
        # и оцениваем толщину штриха, чтобы сдвинуть линию реза к центру нарисованной линии
        pad = 4
        x0 = max(0, x - pad)
        y0 = max(0, y - pad)
        x1 = min(w, x + cw + pad)
        y1 = min(h, y + ch + pad)

        filled = np.zeros((y1 - y0, x1 - x0), dtype=np.uint8)
        shifted_cnt = cnt - np.array([[[x0, y0]]], dtype=np.int32)
        cv2.drawContours(filled, [shifted_cnt], -1, 255, thickness=-1)

        roi_ink = mask[y0:y1, x0:x1] & filled
        ink_ratio = float(np.count_nonzero(roi_ink)) / max(1, int(np.count_nonzero(filled)))

        if ink_ratio < 0.65:
            # Полая обводка: сжимаем маску примерно на половину толщины линии (1..3 px)
            dist = cv2.distanceTransform(roi_ink, cv2.DIST_L2, 3)
            stroke_half = float(np.percentile(dist[roi_ink > 0], 75)) if np.any(roi_ink > 0) else 1.0
            erode_r = int(round(max(0.0, min(3.0, stroke_half - 0.5))))
            if erode_r >= 1:
                k_er = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * erode_r + 1, 2 * erode_r + 1))
                eroded = cv2.erode(filled, k_er)
                sub_cnts, _ = cv2.findContours(eroded, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
                if sub_cnts:
                    best = max(sub_cnts, key=cv2.contourArea)
                    if cv2.contourArea(best) > 0.5 * area:
                        cnt = best + np.array([[[x0, y0]]], dtype=np.int32)

        pts = cnt.reshape(-1, 2).astype(np.float64)
        result_contours.append(pts)

    return result_contours


# ============================================================================
# Рендер trace_preview.png и генерация project.json
# ============================================================================

def render_trace_preview(
    out_path: Path,
    parts_meta: List[Dict[str, Any]],
    parts_subpaths: List[List[Subpath]],
    main_width_mm: float,
) -> None:
    """Создаёт наглядное превью трассировки с номерами деталей и размерами в см."""
    n = len(parts_meta)
    cols = min(3, max(1, n))
    rows = max(1, math.ceil(n / cols))
    cell_w, cell_h = 380, 320
    pad_x, top_h, bot_h = 40, 90, 48
    img_w = cols * cell_w + pad_x * 2
    img_h = top_h + rows * cell_h + bot_h

    im = Image.new("RGB", (img_w, img_h), "#FAF6F0")
    draw = ImageDraw.Draw(im)
    reg_path, bold_path = find_cyrillic_fonts()
    f_title = ImageFont.truetype(bold_path, 22)
    f_sub = ImageFont.truetype(reg_path, 14)
    f_badge = ImageFont.truetype(bold_path, 15)
    f_dim = ImageFont.truetype(reg_path, 14)

    draw.rectangle([0, 0, img_w, 72], fill="#F6EFE5", outline="#8B623B", width=2)
    draw.text((28, 16), "Авто-трассировка деталей в SVG  /  Auto-Traced Pattern Parts", fill="#3B2F2F", font=f_title)
    draw.text(
        (28, 44),
        f"Найдено деталей: {n}  •  Ширина главной детали: {main_width_mm:.1f} мм ({main_width_mm / 10:.1f} см)  •  felt-pattern-maker {SKILL_VERSION}",
        fill="#6E5D53",
        font=f_sub,
    )

    for idx, (meta, subs) in enumerate(zip(parts_meta, parts_subpaths)):
        r = idx // cols
        c = idx % cols
        x0 = pad_x + c * cell_w + 10
        y0 = top_h + r * cell_h + 10
        cw = cell_w - 20
        ch = cell_h - 20
        draw.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=12, fill="#FFFFFF", outline="#E2D6C8", width=2)

        w_mm = meta["width_mm"]
        h_mm = meta["height_mm"]
        avail_w = cw - 48
        avail_h = ch - 92
        sc = min(avail_w / max(1.0, w_mm), avail_h / max(1.0, h_mm))
        cx = x0 + cw / 2.0
        cy = y0 + 28 + avail_h / 2.0

        xf = transform_subpaths(subs, scale=sc, tx=cx, ty=cy)
        polys = sample_subpaths(xf, steps_per_seg=14)
        for poly in polys:
            draw.polygon(poly, fill=meta.get("fill_hex", "#FAF6F0"), outline="#3B2F2F", width=3)

        num = meta["number"]
        draw.rounded_rectangle([x0 + 12, y0 + 12, x0 + 52, y0 + 40], radius=8, fill="#8B623B")
        draw.text((x0 + 24, y0 + 17), f"#{num}", fill="#FFFFFF", font=f_badge)

        dim_txt = f"Деталь {num} • {w_mm / 10:.2f} × {h_mm / 10:.2f} см ({w_mm:.1f} × {h_mm:.1f} мм)"
        bbox_t = draw.textbbox((0, 0), dim_txt, font=f_dim)
        tw = bbox_t[2] - bbox_t[0]
        draw.text((x0 + (cw - tw) / 2.0, y0 + ch - 34), dim_txt, fill="#3B2F2F", font=f_dim)

    draw.text(
        (28, img_h - 32),
        f"CraftyNook Home • vika01083515559.github.io • Проверка контуров перед Studio / PDF ({SKILL_VERSION})",
        fill="#6E5D53",
        font=f_sub,
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_path, format="PNG")


def trace_image_to_project(
    image_path: str | Path,
    out_dir: str | Path,
    main_width_mm: float = 100.0,
    smoothness: float = 1.0,
    min_size_mm: float = 4.0,
    title_ru: str = "Игрушка из фетра — выкройка",
    title_en: str = "Felt Toy — Sewing Pattern",
) -> Dict[str, Any]:
    """
    Выполняет полный цикл авто-трассировки Ч/Б изображения в набор SVG-деталей,
    trace_preview.png и project.json.
    """
    img_path = Path(image_path).resolve()
    if not img_path.is_file():
        raise FileNotFoundError(f"Входное изображение не найдено: {img_path}")
    if main_width_mm <= 1.0:
        raise ValueError("--main-width-mm должен быть > 1.0 мм")

    out_path = Path(out_dir).resolve()
    parts_dir = out_path / "parts"
    parts_dir.mkdir(parents=True, exist_ok=True)

    gray = _load_grayscale(img_path)
    raw_contours = _extract_part_contours(gray)
    if not raw_contours:
        raise ValueError(
            "На изображении не найдено замкнутых деталей. "
            "Убедитесь, что картинка содержит тёмные контуры/силуэты на светлом фоне."
        )

    # Переводим все контуры в кривые Безье и считаем их площади
    traced: List[Tuple[float, float, Subpath, Tuple[float, float, float, float]]] = []
    for cnt_px in raw_contours:
        sub = contour_to_bezier_subpath(cnt_px, smoothness=smoothness)
        if not sub:
            continue
        bx1, by1, bx2, by2 = compute_bbox([sub], steps_per_seg=10)
        bw_px = bx2 - bx1
        bh_px = by2 - by1
        if bw_px < 4.0 or bh_px < 4.0:
            continue
        area_px = float(cv2.contourArea(cnt_px.astype(np.float32)))
        traced.append((area_px, bw_px, sub, (bx1, by1, bx2, by2)))

    if not traced:
        raise ValueError("Не удалось построить векторные контуры из найденных областей.")

    # Главная деталь — самая крупная по площади
    traced.sort(key=lambda item: item[0], reverse=True)
    main_bw_px = traced[0][1]
    mm_per_px = float(main_width_mm) / max(1e-3, main_bw_px)

    parts_meta: List[Dict[str, Any]] = []
    parts_subpaths: List[List[Subpath]] = []

    color_cycle = [FELT_PRESETS[0], FELT_PRESETS[1], FELT_PRESETS[2], FELT_PRESETS[5]]

    part_num = 0
    for idx, (_, _, sub_px, (bx1, by1, bx2, by2)) in enumerate(traced):
        cx_px = (bx1 + bx2) / 2.0
        cy_px = (by1 + by2) / 2.0
        sub_mm = transform_subpaths([sub_px], scale=mm_per_px, tx=-cx_px * mm_per_px, ty=-cy_px * mm_per_px)
        mx1, my1, mx2, my2 = compute_bbox(sub_mm, steps_per_seg=14)
        w_mm = round(mx2 - mx1, 2)
        h_mm = round(my2 - my1, 2)
        if max(w_mm, h_mm) < min_size_mm:
            continue

        part_num += 1
        pid = f"part_{part_num:02d}"
        rel_svg = f"parts/{pid}.svg"
        preset = color_cycle[0] if part_num == 1 else color_cycle[(part_num - 1) % len(color_cycle)]
        actual_w, actual_h = write_part_svg(out_path / rel_svg, sub_mm, fill_hex=preset["hex"], part_id=pid)

        # Стартовое положение в сборке: главная деталь в центре, мелкие аккуратно рядом
        if part_num == 1:
            asm_x, asm_y = 105.0, 145.0
            z_idx = 10
        else:
            angle = (part_num - 2) * 0.9
            asm_x = round(105.0 + 18.0 * math.cos(angle), 2)
            asm_y = round(145.0 + 18.0 * math.sin(angle), 2)
            z_idx = 10 + part_num * 5

        meta: Dict[str, Any] = {
            "id": pid,
            "number": part_num,
            "svg_path": rel_svg,
            "name_ru": "Туловище / Основа" if part_num == 1 else f"Деталь {part_num}",
            "name_en": "Body / Base" if part_num == 1 else f"Part {part_num}",
            "qty": 2 if part_num == 1 else 1,
            "qty_ru": "2 дет." if part_num == 1 else "1 дет.",
            "qty_en": "Cut 2" if part_num == 1 else "Cut 1",
            "felt_color_ru": preset["name_ru"],
            "felt_color_en": preset["name_en"],
            "fill_hex": preset["hex"],
            "scale": 1.0,
            "flip_x": False,
            "width_mm": actual_w,
            "height_mm": actual_h,
            "sheet": {
                "x_mm": 105.0,
                "y_mm": 120.0,
                "rotation_deg": 0.0,
            },
            "assembly": {
                "x_mm": asm_x,
                "y_mm": asm_y,
                "rotation_deg": 0.0,
                "z_index": z_idx,
                "mirror_pair": False,
                "visible": True,
            },
            "tuck_line": {
                "enabled": False,
                "offset_mm": 6,
                "side": "left",
                "label_ru": "6 мм",
                "label_en": "tuck 6 mm",
            },
            "placement_guide_on": None,
        }
        parts_meta.append(meta)
        parts_subpaths.append(sub_mm)

    if not parts_meta:
        raise ValueError(f"Все найденные детали оказались меньше порога min-size-mm ({min_size_mm} мм).")

    project = make_default_project(title_ru=title_ru, title_en=title_en, parts=parts_meta)
    project["source_image"] = img_path.name
    project["main_width_mm"] = round(float(main_width_mm), 2)

    auto_layout_sheet(project, base_dir=out_path)

    proj_file = out_path / "project.json"
    proj_file.write_text(json.dumps(project, ensure_ascii=False, indent=2), encoding="utf-8")

    preview_file = out_path / "trace_preview.png"
    render_trace_preview(preview_file, parts_meta, parts_subpaths, main_width_mm)

    return {
        "project": project,
        "project_path": str(proj_file),
        "trace_preview_path": str(preview_file),
        "parts_count": len(parts_meta),
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description=f"Авто-трассировка Ч/Б чертежа в SVG-детали для CraftyNook Home ({SKILL_VERSION})"
    )
    parser.add_argument("image", help="Путь к Ч/Б картинке-чертежу (.png/.jpg/.webp)")
    parser.add_argument("--out-dir", default="traced_pattern", help="Выходная папка проекта")
    parser.add_argument(
        "--main-width-mm",
        type=float,
        default=100.0,
        help="Ширина самой крупной детали в миллиметрах (по умолчанию 100 мм)",
    )
    parser.add_argument(
        "--smoothness",
        type=float,
        default=1.0,
        help="Коэффициент сглаживания кривых Безье (0.5..2.5, по умолчанию 1.0)",
    )
    parser.add_argument(
        "--min-size-mm",
        type=float,
        default=4.0,
        help="Минимальный размер детали в мм (отсеивает мелкий мусор)",
    )
    parser.add_argument("--title-ru", default="Игрушка из фетра — выкройка", help="Название выкройки (RU)")
    parser.add_argument("--title-en", default="Felt Toy — Sewing Pattern", help="Название выкройки (EN)")
    args = parser.parse_args()

    print(f"felt-pattern-maker {SKILL_VERSION} — запуск трассировки {args.image}...")
    res = trace_image_to_project(
        image_path=args.image,
        out_dir=args.out_dir,
        main_width_mm=args.main_width_mm,
        smoothness=args.smoothness,
        min_size_mm=args.min_size_mm,
        title_ru=args.title_ru,
        title_en=args.title_en,
    )
    print(f"Распознано деталей: {res['parts_count']}")
    for p in res["project"]["parts"]:
        print(f"  #{p['number']}: {p['svg_path']} — {p['width_mm']:.1f} × {p['height_mm']:.1f} мм")
    print(f"Сохранено: {res['project_path']}")
    print(f"Превью:    {res['trace_preview_path']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
