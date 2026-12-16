#!/usr/bin/env python3
"""
Общий модуль геометрии, парсинга SVG, валидации полей A4 и палитры CraftyNook Home
для скилла felt-pattern-maker.
Система координат: миллиметры от левого верхнего угла A4 (210 x 297 мм, Y вниз).
"""

from __future__ import annotations

import copy
import math
import os
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import cv2
import numpy as np

SCRIPTS_DIR = Path(__file__).resolve().parent
SKILL_DIR = SCRIPTS_DIR.parent
VERSION_FILE = SKILL_DIR / "VERSION"


def read_skill_version() -> str:
    if VERSION_FILE.is_file():
        raw = VERSION_FILE.read_text(encoding="utf-8").strip()
        if raw:
            return raw if raw.startswith("v") else f"v{raw}"
    return "v1.0.0"


SKILL_VERSION = read_skill_version()

# Формат A4 и безопасные поля
PAGE_W_MM = 210.0
PAGE_H_MM = 297.0
SAFE_MARGIN_MM = 12.0  # Минимум 12 мм от каждого края листа

# Фиксированные области листа A4 (x1, y1, x2, y2 в мм, top-left origin)
HEADER_BOX = (12.0, 12.0, 198.0, 31.0)
GRID_BOX = (12.0, 33.0, 198.0, 277.5)
TEST_SQUARE_RECT = (15.0, 224.0, 65.0, 274.0)  # Ровно 50.0 x 50.0 мм
TEST_SQUARE_BOX = (13.5, 215.5, 66.5, 276.0)   # Вместе с заголовком над квадратом
NOTES_BOX = (70.0, 221.0, 134.0, 276.0)
ASSEMBLY_BOX = (138.0, 221.0, 195.0, 276.0)
FOOTER_BOX = (12.0, 279.0, 198.0, 285.0)
WORK_AREA_BOX = (14.0, 35.0, 196.0, 213.5)

# Тёплая палитра CraftyNook Home
PALETTE = {
    "ink": "#3B2F2F",
    "muted": "#6E5D53",
    "accent": "#8B623B",
    "accent_soft": "#F6EFE5",
    "grid": "#EFE8DE",
    "grid_major": "#E2D6C8",
    "guide": "#7C6858",
    "white": "#FFFFFF",
    "danger": "#C0392B",
    "ok": "#2E7D32",
}

FELT_PRESETS = [
    {"id": "cream", "name_ru": "молочный фетр", "name_en": "cream felt", "hex": "#FAF6F0"},
    {"id": "caramel", "name_ru": "бежево-карамельный", "name_en": "caramel-beige", "hex": "#F2E5D5"},
    {"id": "white", "name_ru": "белый фетр", "name_en": "white felt", "hex": "#FFFFFF"},
    {"id": "black", "name_ru": "чёрный фетр", "name_en": "black felt", "hex": "#2B231D"},
    {"id": "pink", "name_ru": "нежно-розовый", "name_en": "soft pink felt", "hex": "#F7D9E3"},
    {"id": "gray", "name_ru": "светло-серый", "name_en": "light gray felt", "hex": "#EAE7E3"},
    {"id": "cocoa", "name_ru": "какао-коричневый", "name_en": "cocoa felt", "hex": "#D8BFA8"},
    {"id": "mint", "name_ru": "мятный фетр", "name_en": "mint felt", "hex": "#DFF0E8"},
]

Point = Tuple[float, float]
CubicSegment = Tuple[Point, Point, Point, Point]  # (p0, p1, p2, p3)
Subpath = List[CubicSegment]


# ============================================================================
# Поиск кириллических шрифтов (Linux / Windows / macOS)
# ============================================================================

def find_cyrillic_fonts() -> Tuple[str, str]:
    """
    Возвращает пути к (regular_ttf, bold_ttf) с гарантированной поддержкой кириллицы.
    Если шрифты не найдены, выбрасывает явную ошибку RuntimeError.
    """
    candidates = [
        # Linux
        (
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ),
        (
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ),
        (
            "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
            "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
        ),
        # Windows
        (r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\segoeuib.ttf"),
        (r"C:\Windows\Fonts\arial.ttf", r"C:\Windows\Fonts\arialbd.ttf"),
        (r"C:\Windows\Fonts\calibri.ttf", r"C:\Windows\Fonts\calibrib.ttf"),
        (r"C:\Windows\Fonts\tahoma.ttf", r"C:\Windows\Fonts\tahomabd.ttf"),
        # macOS
        (
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        ),
        ("/Library/Fonts/Arial.ttf", "/Library/Fonts/Arial Bold.ttf"),
    ]
    for reg, bold in candidates:
        if os.path.isfile(reg):
            return reg, bold if os.path.isfile(bold) else reg

    # Дополнительный поиск в системных папках шрифтов
    search_dirs = ["/usr/share/fonts", r"C:\Windows\Fonts", "/Library/Fonts"]
    for sdir in search_dirs:
        if not os.path.isdir(sdir):
            continue
        for root, _, files in os.walk(sdir):
            lower_map = {f.lower(): os.path.join(root, f) for f in files if f.lower().endswith(".ttf")}
            for pref_reg, pref_bold in [
                ("dejavusans.ttf", "dejavusans-bold.ttf"),
                ("arial.ttf", "arialbd.ttf"),
                ("segoeui.ttf", "segoeuib.ttf"),
                ("liberationsans-regular.ttf", "liberationsans-bold.ttf"),
            ]:
                if pref_reg in lower_map:
                    return lower_map[pref_reg], lower_map.get(pref_bold, lower_map[pref_reg])

    raise RuntimeError(
        "Не найден кириллический TTF-шрифт (DejaVuSans / Segoe UI / Arial). "
        "Установите fonts-dejavu-core (Linux) или используйте стандартные шрифты Windows."
    )


# ============================================================================
# Матрицы 2D-преобразований и работа с путями Безье
# ============================================================================

def _mat_identity() -> Tuple[float, float, float, float, float, float]:
    return (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


def _mat_mul(
    m1: Tuple[float, float, float, float, float, float],
    m2: Tuple[float, float, float, float, float, float],
) -> Tuple[float, float, float, float, float, float]:
    a1, b1, c1, d1, e1, f1 = m1
    a2, b2, c2, d2, e2, f2 = m2
    return (
        a1 * a2 + c1 * b2,
        b1 * a2 + d1 * b2,
        a1 * c2 + c1 * d2,
        b1 * c2 + d1 * d2,
        a1 * e2 + c1 * f2 + e1,
        b1 * e2 + d1 * f2 + f1,
    )


def _mat_apply(m: Tuple[float, float, float, float, float, float], p: Point) -> Point:
    a, b, c, d, e, f = m
    return (a * p[0] + c * p[1] + e, b * p[0] + d * p[1] + f)


def _parse_svg_transform(attr: Optional[str]) -> Tuple[float, float, float, float, float, float]:
    if not attr:
        return _mat_identity()
    cur = _mat_identity()
    for match in re.finditer(r"([a-zA-Z]+)\s*\(([^)]*)\)", attr):
        fn = match.group(1)
        nums = [float(v) for v in re.findall(r"[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?", match.group(2))]
        if fn == "matrix" and len(nums) >= 6:
            m = (nums[0], nums[1], nums[2], nums[3], nums[4], nums[5])
        elif fn == "translate" and len(nums) >= 1:
            tx = nums[0]
            ty = nums[1] if len(nums) >= 2 else 0.0
            m = (1.0, 0.0, 0.0, 1.0, tx, ty)
        elif fn == "scale" and len(nums) >= 1:
            sx = nums[0]
            sy = nums[1] if len(nums) >= 2 else sx
            m = (sx, 0.0, 0.0, sy, 0.0, 0.0)
        elif fn == "rotate" and len(nums) >= 1:
            ang = math.radians(nums[0])
            ca, sa = math.cos(ang), math.sin(ang)
            if len(nums) >= 3:
                cx, cy = nums[1], nums[2]
                m = _mat_mul(
                    (1.0, 0.0, 0.0, 1.0, cx, cy),
                    _mat_mul((ca, sa, -sa, ca, 0.0, 0.0), (1.0, 0.0, 0.0, 1.0, -cx, -cy)),
                )
            else:
                m = (ca, sa, -sa, ca, 0.0, 0.0)
        elif fn == "skewX" and len(nums) >= 1:
            m = (1.0, 0.0, math.tan(math.radians(nums[0])), 1.0, 0.0, 0.0)
        elif fn == "skewY" and len(nums) >= 1:
            m = (1.0, math.tan(math.radians(nums[0])), 0.0, 1.0, 0.0, 0.0)
        else:
            m = _mat_identity()
        cur = _mat_mul(cur, m)
    return cur


def _parse_length_mm(val: Optional[str], default_mm: Optional[float] = None) -> Optional[float]:
    if not val:
        return default_mm
    m = re.match(r"^\s*([-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?)\s*([a-zA-Z%]*)\s*$", val)
    if not m:
        return default_mm
    num = float(m.group(1))
    unit = m.group(2).lower()
    if unit == "mm":
        return num
    if unit == "cm":
        return num * 10.0
    if unit == "in":
        return num * 25.4
    if unit == "pt":
        return num * 25.4 / 72.0
    if unit == "pc":
        return num * 25.4 / 6.0
    if unit in ("px", ""):
        return num * 25.4 / 96.0
    return num


def _line_to_cubic(p0: Point, p1: Point) -> CubicSegment:
    c1 = (p0[0] + (p1[0] - p0[0]) / 3.0, p0[1] + (p1[1] - p0[1]) / 3.0)
    c2 = (p0[0] + 2.0 * (p1[0] - p0[0]) / 3.0, p0[1] + 2.0 * (p1[1] - p0[1]) / 3.0)
    return (p0, c1, c2, p1)


def _quad_to_cubic(p0: Point, q1: Point, p2: Point) -> CubicSegment:
    c1 = (p0[0] + (2.0 / 3.0) * (q1[0] - p0[0]), p0[1] + (2.0 / 3.0) * (q1[1] - p0[1]))
    c2 = (p2[0] + (2.0 / 3.0) * (q1[0] - p2[0]), p2[1] + (2.0 / 3.0) * (q1[1] - p2[1]))
    return (p0, c1, c2, p2)


def _arc_to_cubics(
    p0: Point,
    rx: float,
    ry: float,
    x_axis_rot: float,
    large_arc: int,
    sweep: int,
    p1: Point,
) -> List[CubicSegment]:
    """Преобразование SVG-команды дуги эллипса A/a в набор кубических кривых Безье."""
    if p0 == p1:
        return []
    rx = abs(rx)
    ry = abs(ry)
    if rx < 1e-6 or ry < 1e-6:
        return [_line_to_cubic(p0, p1)]

    phi = math.radians(x_axis_rot % 360.0)
    cphi, sphi = math.cos(phi), math.sin(phi)
    dx2 = (p0[0] - p1[0]) / 2.0
    dy2 = (p0[1] - p1[1]) / 2.0
    x1p = cphi * dx2 + sphi * dy2
    y1p = -sphi * dx2 + cphi * dy2

    lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
    if lam > 1.0:
        s = math.sqrt(lam)
        rx *= s
        ry *= s

    sign = -1.0 if large_arc == sweep else 1.0
    num = max(0.0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p)
    den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
    coef = sign * math.sqrt(num / den) if den > 1e-9 else 0.0
    cxp = coef * (rx * y1p) / ry
    cyp = coef * (-(ry * x1p) / rx)

    cx = cphi * cxp - sphi * cyp + (p0[0] + p1[0]) / 2.0
    cy = sphi * cxp + cphi * cyp + (p0[1] + p1[1]) / 2.0

    def _vec_angle(u: Point, v: Point) -> float:
        dot = u[0] * v[0] + u[1] * v[1]
        nu = math.hypot(u[0], u[1])
        nv = math.hypot(v[0], v[1])
        if nu * nv < 1e-12:
            return 0.0
        val = max(-1.0, min(1.0, dot / (nu * nv)))
        ang = math.acos(val)
        return -ang if (u[0] * v[1] - u[1] * v[0]) < 0 else ang

    t1 = _vec_angle((1.0, 0.0), ((x1p - cxp) / rx, (y1p - cyp) / ry))
    dt = _vec_angle(
        ((x1p - cxp) / rx, (y1p - cyp) / ry),
        ((-x1p - cxp) / rx, (-y1p - cyp) / ry),
    )
    if not sweep and dt > 0:
        dt -= 2.0 * math.pi
    elif sweep and dt < 0:
        dt += 2.0 * math.pi

    segs = max(1, int(math.ceil(abs(dt) / (math.pi / 2.0))))
    delta = dt / segs
    out: List[CubicSegment] = []
    cur_p = p0
    for i in range(segs):
        a1 = t1 + i * delta
        a2 = t1 + (i + 1) * delta
        alpha = (4.0 / 3.0) * math.tan((a2 - a1) / 4.0)
        ca1, sa1 = math.cos(a1), math.sin(a1)
        ca2, sa2 = math.cos(a2), math.sin(a2)

        ep1 = (rx * (ca1 - alpha * sa1), ry * (sa1 + alpha * ca1))
        ep2 = (rx * (ca2 + alpha * sa2), ry * (sa2 - alpha * ca2))
        ep3 = (rx * ca2, ry * sa2)

        def _map(pt: Point) -> Point:
            return (cphi * pt[0] - sphi * pt[1] + cx, sphi * pt[0] + cphi * pt[1] + cy)

        c1 = _map(ep1)
        c2 = _map(ep2)
        end_p = p1 if i == segs - 1 else _map(ep3)
        out.append((cur_p, c1, c2, end_p))
        cur_p = end_p
    return out


_TOKEN_RE = re.compile(r"[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?")


def parse_svg_path_d(d: str) -> List[Subpath]:
    """Парсит атрибут `d` SVG `<path>` в список субпутей кубических Безье."""
    tokens = _TOKEN_RE.findall(d or "")
    subpaths: List[Subpath] = []
    cur_sub: Subpath = []
    idx = 0
    cmd = ""
    cur: Point = (0.0, 0.0)
    start: Point = (0.0, 0.0)
    prev_c2: Optional[Point] = None
    prev_q1: Optional[Point] = None

    def _is_cmd(tok: str) -> bool:
        return len(tok) == 1 and tok.isalpha()

    def _read_float() -> float:
        nonlocal idx
        v = float(tokens[idx])
        idx += 1
        return v

    def _read_flag() -> int:
        nonlocal idx
        # Обработка слитных флагов в компактных path типа "A 5 5 0 0110 10"
        tok = tokens[idx]
        idx += 1
        if len(tok) > 1 and tok[0] in ("0", "1") and "." not in tok:
            tokens.insert(idx, tok[1:])
            return int(tok[0])
        return 1 if float(tok) != 0.0 else 0

    while idx < len(tokens):
        if _is_cmd(tokens[idx]):
            cmd = tokens[idx]
            idx += 1
        elif not cmd:
            idx += 1
            continue

        if cmd in ("Z", "z"):
            if cur_sub:
                if math.hypot(cur[0] - start[0], cur[1] - start[1]) > 1e-4:
                    cur_sub.append(_line_to_cubic(cur, start))
                subpaths.append(cur_sub)
                cur_sub = []
            cur = start
            prev_c2 = None
            prev_q1 = None
            cmd = ""
            continue

        rel = cmd.islower()
        ucmd = cmd.upper()

        if ucmd == "M":
            if cur_sub:
                subpaths.append(cur_sub)
                cur_sub = []
            x, y = _read_float(), _read_float()
            if rel:
                x += cur[0]
                y += cur[1]
            cur = (x, y)
            start = cur
            prev_c2 = None
            prev_q1 = None
            cmd = "l" if rel else "L"
        elif ucmd == "L":
            x, y = _read_float(), _read_float()
            if rel:
                x += cur[0]
                y += cur[1]
            nxt = (x, y)
            cur_sub.append(_line_to_cubic(cur, nxt))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
        elif ucmd == "H":
            x = _read_float()
            if rel:
                x += cur[0]
            nxt = (x, cur[1])
            cur_sub.append(_line_to_cubic(cur, nxt))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
        elif ucmd == "V":
            y = _read_float()
            if rel:
                y += cur[1]
            nxt = (cur[0], y)
            cur_sub.append(_line_to_cubic(cur, nxt))
            cur = nxt
            prev_c2 = None
            prev_q1 = None
        elif ucmd == "C":
            x1, y1, x2, y2, x3, y3 = (_read_float() for _ in range(6))
            if rel:
                x1 += cur[0]
                y1 += cur[1]
                x2 += cur[0]
                y2 += cur[1]
                x3 += cur[0]
                y3 += cur[1]
            p3 = (x3, y3)
            cur_sub.append((cur, (x1, y1), (x2, y2), p3))
            prev_c2 = (x2, y2)
            prev_q1 = None
            cur = p3
        elif ucmd == "S":
            x2, y2, x3, y3 = (_read_float() for _ in range(4))
            if rel:
                x2 += cur[0]
                y2 += cur[1]
                x3 += cur[0]
                y3 += cur[1]
            if prev_c2 is not None:
                c1 = (2.0 * cur[0] - prev_c2[0], 2.0 * cur[1] - prev_c2[1])
            else:
                c1 = cur
            p3 = (x3, y3)
            cur_sub.append((cur, c1, (x2, y2), p3))
            prev_c2 = (x2, y2)
            prev_q1 = None
            cur = p3
        elif ucmd == "Q":
            x1, y1, x2, y2 = (_read_float() for _ in range(4))
            if rel:
                x1 += cur[0]
                y1 += cur[1]
                x2 += cur[0]
                y2 += cur[1]
            q1 = (x1, y1)
            p2 = (x2, y2)
            cur_sub.append(_quad_to_cubic(cur, q1, p2))
            prev_q1 = q1
            prev_c2 = None
            cur = p2
        elif ucmd == "T":
            x2, y2 = _read_float(), _read_float()
            if rel:
                x2 += cur[0]
                y2 += cur[1]
            if prev_q1 is not None:
                q1 = (2.0 * cur[0] - prev_q1[0], 2.0 * cur[1] - prev_q1[1])
            else:
                q1 = cur
            p2 = (x2, y2)
            cur_sub.append(_quad_to_cubic(cur, q1, p2))
            prev_q1 = q1
            prev_c2 = None
            cur = p2
        elif ucmd == "A":
            rx = _read_float()
            ry = _read_float()
            rot = _read_float()
            large = _read_flag()
            sweep = _read_flag()
            x, y = _read_float(), _read_float()
            if rel:
                x += cur[0]
                y += cur[1]
            p1 = (x, y)
            cur_sub.extend(_arc_to_cubics(cur, rx, ry, rot, large, sweep, p1))
            cur = p1
            prev_c2 = None
            prev_q1 = None
        else:
            break

    if cur_sub:
        subpaths.append(cur_sub)
    return subpaths


def _ellipse_subpath(cx: float, cy: float, rx: float, ry: float) -> Subpath:
    k = 0.5522847498307936
    kx, ky = rx * k, ry * k
    p0 = (cx + rx, cy)
    p1 = (cx, cy + ry)
    p2 = (cx - rx, cy)
    p3 = (cx, cy - ry)
    return [
        (p0, (cx + rx, cy + ky), (cx + kx, cy + ry), p1),
        (p1, (cx - kx, cy + ry), (cx - rx, cy + ky), p2),
        (p2, (cx - rx, cy - ky), (cx - kx, cy - ry), p3),
        (p3, (cx + kx, cy - ry), (cx + rx, cy - ky), p0),
    ]


def _poly_to_subpath(pts: List[Point], closed: bool) -> Subpath:
    if len(pts) < 2:
        return []
    sub: Subpath = []
    for i in range(len(pts) - 1):
        sub.append(_line_to_cubic(pts[i], pts[i + 1]))
    if closed and math.hypot(pts[-1][0] - pts[0][0], pts[-1][1] - pts[0][1]) > 1e-4:
        sub.append(_line_to_cubic(pts[-1], pts[0]))
    return sub


def _transform_subpaths_matrix(
    subpaths: List[Subpath],
    m: Tuple[float, float, float, float, float, float],
) -> List[Subpath]:
    out: List[Subpath] = []
    for sub in subpaths:
        out_sub: Subpath = []
        for p0, c1, c2, p3 in sub:
            out_sub.append((_mat_apply(m, p0), _mat_apply(m, c1), _mat_apply(m, c2), _mat_apply(m, p3)))
        if out_sub:
            out.append(out_sub)
    return out


def subpaths_to_svg_d(subpaths: List[Subpath], precision: int = 3) -> str:
    parts: List[str] = []
    fmt = f"{{:.{precision}f}}"
    for sub in subpaths:
        if not sub:
            continue
        p0 = sub[0][0]
        parts.append(f"M {fmt.format(p0[0])} {fmt.format(p0[1])}")
        for _, c1, c2, p3 in sub:
            parts.append(
                f"C {fmt.format(c1[0])} {fmt.format(c1[1])}, "
                f"{fmt.format(c2[0])} {fmt.format(c2[1])}, "
                f"{fmt.format(p3[0])} {fmt.format(p3[1])}"
            )
        parts.append("Z")
    return " ".join(parts)


def _svglib_fallback_subpaths(svg_path: Path) -> List[Subpath]:
    """Резервный разбор нестандартного SVG через svglib.svg2rlg."""
    try:
        from svglib.svglib import svg2rlg
        from reportlab.graphics.shapes import Group, Path as RLPath, Polygon, PolyLine, Rect, Circle, Ellipse
    except ImportError:
        return []

    drawing = svg2rlg(str(svg_path))
    if drawing is None:
        return []

    collected: List[Subpath] = []

    def _walk(node: Any, m: Tuple[float, float, float, float, float, float]) -> None:
        if isinstance(node, Group):
            nm = _mat_mul(m, tuple(float(x) for x in node.transform))
            for ch in node.contents:
                _walk(ch, nm)
        elif isinstance(node, RLPath):
            pts = list(node.points)
            ops = list(node.operators)
            # ReportLab operators: 0=moveTo, 1=lineTo, 2=curveTo, 3=closePath
            p_idx = 0
            cur = (0.0, 0.0)
            start = (0.0, 0.0)
            sub: Subpath = []
            for op in ops:
                if op == 0:
                    if sub:
                        collected.append(_transform_subpaths_matrix([sub], m)[0])
                        sub = []
                    cur = (pts[p_idx], pts[p_idx + 1])
                    start = cur
                    p_idx += 2
                elif op == 1:
                    nxt = (pts[p_idx], pts[p_idx + 1])
                    sub.append(_line_to_cubic(cur, nxt))
                    cur = nxt
                    p_idx += 2
                elif op == 2:
                    c1 = (pts[p_idx], pts[p_idx + 1])
                    c2 = (pts[p_idx + 2], pts[p_idx + 3])
                    p3 = (pts[p_idx + 4], pts[p_idx + 5])
                    sub.append((cur, c1, c2, p3))
                    cur = p3
                    p_idx += 6
                elif op == 3:
                    if math.hypot(cur[0] - start[0], cur[1] - start[1]) > 1e-4:
                        sub.append(_line_to_cubic(cur, start))
                    cur = start
            if sub:
                collected.append(_transform_subpaths_matrix([sub], m)[0])
        elif isinstance(node, (Polygon, PolyLine)):
            raw = list(node.points)
            pts = [(raw[i], raw[i + 1]) for i in range(0, len(raw) - 1, 2)]
            sub = _poly_to_subpath(pts, isinstance(node, Polygon))
            if sub:
                collected.append(_transform_subpaths_matrix([sub], m)[0])
        elif isinstance(node, Rect):
            x, y, w, h = node.x, node.y, node.width, node.height
            sub = _poly_to_subpath([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], True)
            collected.append(_transform_subpaths_matrix([sub], m)[0])
        elif isinstance(node, Circle):
            sub = _ellipse_subpath(node.cx, node.cy, node.r, node.r)
            collected.append(_transform_subpaths_matrix([sub], m)[0])
        elif isinstance(node, Ellipse):
            sub = _ellipse_subpath(node.cx, node.cy, node.rx, node.ry)
            collected.append(_transform_subpaths_matrix([sub], m)[0])

    # В ReportLab у svglib Y направлен вверх; инвертируем относительно height
    dh = float(getattr(drawing, "height", 100.0) or 100.0)
    pt_to_mm = 25.4 / 72.0
    root_m = (pt_to_mm, 0.0, 0.0, -pt_to_mm, 0.0, dh * pt_to_mm)
    _walk(drawing, root_m)
    return collected


def load_svg_subpaths_mm(svg_path: str | Path) -> Dict[str, Any]:
    """
    Читает SVG-файл и возвращает:
      - subpaths: центрированные относительно (0, 0) субпути кубических Безье в мм
      - width_mm, height_mm: габариты детали в мм
      - svg_d: строка SVG path `d` в системе viewBox [0..width_mm, 0..height_mm]
    """
    path = Path(svg_path)
    if not path.is_file():
        raise FileNotFoundError(f"SVG-файл не найден: {path}")

    tree = ET.parse(path)
    root = tree.getroot()

    vb_attr = root.attrib.get("viewBox")
    w_mm = _parse_length_mm(root.attrib.get("width"))
    h_mm = _parse_length_mm(root.attrib.get("height"))

    vb = [0.0, 0.0, w_mm or 100.0, h_mm or 100.0]
    if vb_attr:
        nums = [float(v) for v in re.findall(r"[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?", vb_attr)]
        if len(nums) == 4 and nums[2] > 0 and nums[3] > 0:
            vb = nums

    if w_mm is not None and h_mm is not None:
        sx = w_mm / vb[2]
        sy = h_mm / vb[3]
    elif w_mm is not None:
        sx = w_mm / vb[2]
        sy = sx
    elif h_mm is not None:
        sy = h_mm / vb[3]
        sx = sy
    else:
        # Если нет width/height, но есть viewBox — для локальных SVG-деталей считаем 1 unit = 1 mm
        sx = 1.0
        sy = 1.0

    root_matrix = (sx, 0.0, 0.0, sy, -vb[0] * sx, -vb[1] * sy)
    collected: List[Subpath] = []

    def _tag_name(el: ET.Element) -> str:
        return el.tag.split("}")[-1].lower()

    def _walk(el: ET.Element, cur_m: Tuple[float, float, float, float, float, float]) -> None:
        m = _mat_mul(cur_m, _parse_svg_transform(el.attrib.get("transform")))
        tag = _tag_name(el)
        if tag == "path":
            subs = parse_svg_path_d(el.attrib.get("d", ""))
            collected.extend(_transform_subpaths_matrix(subs, m))
        elif tag in ("polygon", "polyline"):
            nums = [float(v) for v in re.findall(r"[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?", el.attrib.get("points", ""))]
            pts = [(nums[i], nums[i + 1]) for i in range(0, len(nums) - 1, 2)]
            sub = _poly_to_subpath(pts, tag == "polygon")
            if sub:
                collected.extend(_transform_subpaths_matrix([sub], m))
        elif tag == "rect":
            x = float(el.attrib.get("x", "0") or 0)
            y = float(el.attrib.get("y", "0") or 0)
            rw = float(el.attrib.get("width", "0") or 0)
            rh = float(el.attrib.get("height", "0") or 0)
            if rw > 0 and rh > 0:
                sub = _poly_to_subpath([(x, y), (x + rw, y), (x + rw, y + rh), (x, y + rh)], True)
                collected.extend(_transform_subpaths_matrix([sub], m))
        elif tag == "circle":
            cx = float(el.attrib.get("cx", "0") or 0)
            cy = float(el.attrib.get("cy", "0") or 0)
            r = float(el.attrib.get("r", "0") or 0)
            if r > 0:
                collected.extend(_transform_subpaths_matrix([_ellipse_subpath(cx, cy, r, r)], m))
        elif tag == "ellipse":
            cx = float(el.attrib.get("cx", "0") or 0)
            cy = float(el.attrib.get("cy", "0") or 0)
            rx = float(el.attrib.get("rx", "0") or 0)
            ry = float(el.attrib.get("ry", "0") or 0)
            if rx > 0 and ry > 0:
                collected.extend(_transform_subpaths_matrix([_ellipse_subpath(cx, cy, rx, ry)], m))

        for child in el:
            _walk(child, m)

    _walk(root, root_matrix)
    if not collected:
        collected = _svglib_fallback_subpaths(path)
    if not collected:
        raise ValueError(f"В SVG не найдено ни одного векторного контура: {path}")

    min_x, min_y, max_x, max_y = compute_bbox(collected)
    bw = max(1e-3, max_x - min_x)
    bh = max(1e-3, max_y - min_y)
    cx = (min_x + max_x) / 2.0
    cy = (min_y + max_y) / 2.0

    centered = transform_subpaths(collected, tx=-cx, ty=-cy)
    viewbox_subpaths = transform_subpaths(collected, tx=-min_x, ty=-min_y)

    return {
        "subpaths": centered,
        "width_mm": round(bw, 3),
        "height_mm": round(bh, 3),
        "svg_d": subpaths_to_svg_d(viewbox_subpaths),
    }


def write_part_svg(
    svg_path: str | Path,
    subpaths_centered_mm: List[Subpath],
    fill_hex: str = "#FAF6F0",
    part_id: str = "part",
) -> Tuple[float, float]:
    """Сохраняет центрированные субпути в чистый векторный SVG в миллиметрах."""
    min_x, min_y, max_x, max_y = compute_bbox(subpaths_centered_mm)
    w = max(0.1, max_x - min_x)
    h = max(0.1, max_y - min_y)
    shifted = transform_subpaths(subpaths_centered_mm, tx=-min_x, ty=-min_y)
    d = subpaths_to_svg_d(shifted, precision=3)

    svg_content = (
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'width="{w:.3f}mm" height="{h:.3f}mm" '
        f'viewBox="0 0 {w:.3f} {h:.3f}" data-part-id="{part_id}">\n'
        f'  <path d="{d}" fill="{fill_hex}" stroke="#3B2F2F" '
        f'stroke-width="0.45" stroke-linecap="round" stroke-linejoin="round"/>\n'
        f'</svg>\n'
    )
    out_path = Path(svg_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(svg_content, encoding="utf-8")
    return round(w, 3), round(h, 3)


# ============================================================================
# Геометрия: трансформация, сэмплинг, bbox, втачивание, разметка
# ============================================================================

def transform_subpaths(
    subpaths: List[Subpath],
    scale: float = 1.0,
    rotation_deg: float = 0.0,
    flip_x: bool = False,
    tx: float = 0.0,
    ty: float = 0.0,
) -> List[Subpath]:
    rad = math.radians(rotation_deg)
    ca, sa = math.cos(rad), math.sin(rad)
    sx = -scale if flip_x else scale
    sy = scale

    def _xf(p: Point) -> Point:
        x0 = p[0] * sx
        y0 = p[1] * sy
        return (x0 * ca - y0 * sa + tx, x0 * sa + y0 * ca + ty)

    out: List[Subpath] = []
    for sub in subpaths:
        out_sub: Subpath = []
        for p0, c1, c2, p3 in sub:
            out_sub.append((_xf(p0), _xf(c1), _xf(c2), _xf(p3)))
        if out_sub:
            out.append(out_sub)
    return out


def sample_subpaths(subpaths: List[Subpath], steps_per_seg: int = 14) -> List[List[Point]]:
    polys: List[List[Point]] = []
    for sub in subpaths:
        if not sub:
            continue
        pts: List[Point] = []
        for p0, c1, c2, p3 in sub:
            for i in range(steps_per_seg):
                t = i / steps_per_seg
                mt = 1.0 - t
                x = (
                    (mt ** 3) * p0[0]
                    + 3.0 * (mt ** 2) * t * c1[0]
                    + 3.0 * mt * (t ** 2) * c2[0]
                    + (t ** 3) * p3[0]
                )
                y = (
                    (mt ** 3) * p0[1]
                    + 3.0 * (mt ** 2) * t * c1[1]
                    + 3.0 * mt * (t ** 2) * c2[1]
                    + (t ** 3) * p3[1]
                )
                pts.append((x, y))
        pts.append(sub[-1][3])
        if len(pts) >= 3:
            polys.append(pts)
    return polys


def compute_bbox(subpaths: List[Subpath], steps_per_seg: int = 12) -> Tuple[float, float, float, float]:
    polys = sample_subpaths(subpaths, steps_per_seg=steps_per_seg)
    if not polys:
        return (0.0, 0.0, 0.0, 0.0)
    xs = [p[0] for poly in polys for p in poly]
    ys = [p[1] for poly in polys for p in poly]
    return (min(xs), min(ys), max(xs), max(ys))


def compute_tuck_segments(
    subpaths_local: List[Subpath],
    side: str,
    offset_mm: float,
) -> List[Tuple[Point, Point]]:
    """
    Находит точные отрезки пересечения линии втачивания (на расстоянии `offset_mm`
    внутрь от края `top`/`bottom`/`left`/`right`) с контуром детали в локальных координатах.
    """
    if offset_mm <= 0:
        return []
    polys = sample_subpaths(subpaths_local, steps_per_seg=16)
    if not polys:
        return []
    min_x, min_y, max_x, max_y = compute_bbox(subpaths_local, steps_per_seg=16)

    horizontal = side in ("top", "bottom")
    if side == "top":
        coord = min_y + offset_mm
        if coord >= max_y - 0.5:
            return []
    elif side == "bottom":
        coord = max_y - offset_mm
        if coord <= min_y + 0.5:
            return []
    elif side == "left":
        coord = min_x + offset_mm
        if coord >= max_x - 0.5:
            return []
    elif side == "right":
        coord = max_x - offset_mm
        if coord <= min_x + 0.5:
            return []
    else:
        return []

    hits: List[float] = []
    for poly in polys:
        n = len(poly)
        for i in range(n):
            a = poly[i]
            b = poly[(i + 1) % n]
            if horizontal:
                y1, y2 = a[1], b[1]
                if (y1 <= coord < y2) or (y2 <= coord < y1):
                    t = (coord - y1) / (y2 - y1)
                    hits.append(a[0] + t * (b[0] - a[0]))
            else:
                x1, x2 = a[0], b[0]
                if (x1 <= coord < x2) or (x2 <= coord < x1):
                    t = (coord - x1) / (x2 - x1)
                    hits.append(a[1] + t * (b[1] - a[1]))

    hits.sort()
    segs: List[Tuple[Point, Point]] = []
    for i in range(0, len(hits) - 1, 2):
        v1, v2 = hits[i], hits[i + 1]
        if v2 - v1 < 0.8:
            continue
        if horizontal:
            segs.append(((v1, coord), (v2, coord)))
        else:
            segs.append(((coord, v1), (coord, v2)))
    return segs


def resolve_part_svg_path(project: Dict[str, Any], part: Dict[str, Any], base_dir: Optional[Path] = None) -> Path:
    raw = Path(part["svg_path"])
    if raw.is_absolute():
        return raw
    if base_dir is not None:
        return (base_dir / raw).resolve()
    proj_dir = project.get("_project_dir")
    if proj_dir:
        return (Path(proj_dir) / raw).resolve()
    return raw.resolve()


def get_part_base_subpaths(
    project: Dict[str, Any],
    part: Dict[str, Any],
    base_dir: Optional[Path] = None,
    cache: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    svg_file = resolve_part_svg_path(project, part, base_dir=base_dir)
    key = str(svg_file)
    if cache is not None and key in cache:
        return cache[key]
    data = load_svg_subpaths_mm(svg_file)
    if cache is not None:
        cache[key] = data
    return data


def _map_point_assembly_to_parent_local(
    pt: Point,
    parent_asm: Dict[str, Any],
    parent_scale: float,
    parent_flip: bool,
) -> Point:
    dx = pt[0] - float(parent_asm.get("x_mm", 105.0))
    dy = pt[1] - float(parent_asm.get("y_mm", 148.0))
    rad = math.radians(-float(parent_asm.get("rotation_deg", 0.0)))
    ca, sa = math.cos(rad), math.sin(rad)
    rx = dx * ca - dy * sa
    ry = dx * sa + dy * ca
    sx = -parent_scale if parent_flip else parent_scale
    return (rx / (sx if abs(sx) > 1e-6 else 1.0), ry / (parent_scale if abs(parent_scale) > 1e-6 else 1.0))


def get_assembly_axis_x(parts: Sequence[Dict[str, Any]]) -> float:
    """
    Возвращает X-координату центральной оси симметрии сборки для mirror_pair:
    берётся самая крупная видимая деталь с выключенным mirror_pair (обычно туловище/основа),
    либо первая видимая деталь.
    """
    vis = [p for p in parts if p.get("assembly", {}).get("visible", True)]
    if not vis:
        return 105.0
    anchors = [p for p in vis if not p.get("assembly", {}).get("mirror_pair", False)]
    pool = anchors if anchors else vis
    main = max(
        pool,
        key=lambda p: (
            float(p.get("width_mm", 0.0)) * float(p.get("height_mm", 0.0)) * (float(p.get("scale", 1.0)) ** 2),
            -int(p.get("number", 999)),
        ),
    )
    return float(main.get("assembly", {}).get("x_mm", 105.0))


def compute_placement_guides_on_parent(
    project: Dict[str, Any],
    parent_part: Dict[str, Any],
    base_dir: Optional[Path] = None,
    cache: Optional[Dict[str, Dict[str, Any]]] = None,
) -> List[List[Subpath]]:
    """
    Возвращает пунктирные контуры в локальной (уже масштабированной на parent.scale) системе координат
    родительской детали, спроецированные строго из вкладки «Сборка игрушки».
    """
    parent_id = parent_part["id"]
    p_asm = parent_part.get("assembly", {})
    asm_axis_x = get_assembly_axis_x(project.get("parts", []))

    guides: List[List[Subpath]] = []
    for child in project.get("parts", []):
        if child.get("placement_guide_on") != parent_id or child["id"] == parent_id:
            continue
        c_asm = child.get("assembly", {})
        if not c_asm.get("visible", True):
            continue
        c_data = get_part_base_subpaths(project, child, base_dir=base_dir, cache=cache)
        c_scale = float(child.get("scale", 1.0))
        c_flip = bool(child.get("flip_x", False))
        c_rot = float(c_asm.get("rotation_deg", 0.0))
        c_x = float(c_asm.get("x_mm", 105.0))
        c_y = float(c_asm.get("y_mm", 148.0))

        variants = [(c_x, c_y, c_rot, c_flip)]
        if c_asm.get("mirror_pair", False) and abs(c_x - asm_axis_x) > 0.5:
            mx = 2.0 * asm_axis_x - c_x
            variants.append((mx, c_y, -c_rot, not c_flip))

        for vx, vy, vrot, vflip in variants:
            world_subs = transform_subpaths(
                c_data["subpaths"],
                scale=c_scale,
                rotation_deg=vrot,
                flip_x=vflip,
                tx=vx,
                ty=vy,
            )
            local_in_parent: List[Subpath] = []
            for sub in world_subs:
                nsub: Subpath = []
                for p0, c1, c2, p3 in sub:
                    lp0 = _map_point_assembly_to_parent_local(p0, p_asm, 1.0, False)
                    lc1 = _map_point_assembly_to_parent_local(c1, p_asm, 1.0, False)
                    lc2 = _map_point_assembly_to_parent_local(c2, p_asm, 1.0, False)
                    lp3 = _map_point_assembly_to_parent_local(p3, p_asm, 1.0, False)
                    nsub.append((lp0, lc1, lc2, lp3))
                local_in_parent.append(nsub)
            guides.append(local_in_parent)

    return guides


# ============================================================================
# Размещение подписей, авто-раскладка и валидация границ A4
# ============================================================================

def get_part_sheet_placements(part: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Возвращает все размещения детали на листе A4:
    основное `part["sheet"]` + необязательные парные/зеркальные копии `part["sheet_copies"]`.
    """
    sh = part.get("sheet") or {}
    base_flip = bool(part.get("flip_x", False))
    tuck = part.get("tuck_line") or {}
    base_side = str(tuck.get("side") or "left")

    placements = [{
        "x_mm": float(sh.get("x_mm", 105.0)),
        "y_mm": float(sh.get("y_mm", 120.0)),
        "rotation_deg": float(sh.get("rotation_deg", 0.0)),
        "flip_x": base_flip,
        "tuck_side": base_side,
        "is_copy": False,
    }]

    for cp in part.get("sheet_copies") or []:
        c_flip = bool(cp.get("flip_x", base_flip))
        if "tuck_side" in cp and cp["tuck_side"]:
            c_side = str(cp["tuck_side"])
        elif c_flip != base_flip and base_side in ("left", "right"):
            c_side = "right" if base_side == "left" else "left"
        else:
            c_side = base_side
        placements.append({
            "x_mm": float(cp.get("x_mm", sh.get("x_mm", 105.0))),
            "y_mm": float(cp.get("y_mm", sh.get("y_mm", 120.0))),
            "rotation_deg": float(cp.get("rotation_deg", sh.get("rotation_deg", 0.0))),
            "flip_x": c_flip,
            "tuck_side": c_side,
            "is_copy": True,
        })
    return placements


def compute_part_label_info(
    project: Dict[str, Any],
    part: Dict[str, Any],
    bbox_mm: Tuple[float, float, float, float],
) -> Optional[Dict[str, Any]]:
    """
    Возвращает текст и габаритный прямоугольник двуязычной подписи (RU/EN) или None при hide_sheet_label.
    Крупные детали (>= 64 x 56 мм) без пунктирной разметки внутри получают подпись по центру внутри;
    остальные детали (включая пары из sheet_copies) — общую подпись снизу.
    """
    if part.get("hide_sheet_label"):
        return None

    x1, y1, x2, y2 = bbox_mm
    bw = x2 - x1
    bh = y2 - y1
    cx = (x1 + x2) / 2.0
    cy = (y1 + y2) / 2.0

    ovr = part.get("label_override")
    if isinstance(ovr, dict) and ovr.get("lines"):
        lines = [str(ln) for ln in ovr["lines"]]
        ocx = float(ovr.get("cx_mm", cx))
        otop = float(ovr.get("top_y_mm", y2 + 4.2))
        inside_ovr = bool(ovr.get("inside", False))
        max_chars = max((len(ln) for ln in lines), default=12)
        est_w = max(24.0, min(72.0, max_chars * 1.45))
        return {
            "inside": inside_ovr,
            "cx_mm": ocx,
            "top_y_mm": otop,
            "lines": lines,
            "bbox": (ocx - est_w / 2.0, otop - 2.6, ocx + est_w / 2.0, otop + max(8.0, len(lines) * 3.6)),
        }

    num = part.get("number", 1)
    name_ru = (part.get("name_ru") or f"Деталь {num}").strip()
    name_en = (part.get("name_en") or f"Part {num}").strip()
    qty = int(part.get("qty", 1) or 1)
    qty_ru = (part.get("qty_ru") or f"{qty} дет.").strip()
    qty_en = (part.get("qty_en") or f"Cut {qty}").strip()
    col_ru = (part.get("felt_color_ru") or "").strip()
    col_en = (part.get("felt_color_en") or "").strip()

    line1 = f"{num}. {name_ru.upper()} / {name_en.upper()}"
    line2 = f"{qty_ru} ({col_ru})" if col_ru else qty_ru
    line3 = f"{qty_en} ({col_en})" if col_en else qty_en
    line4 = f"{bw / 10.0:.1f} × {bh / 10.0:.1f} см • без припусков"

    has_internal_guide = any(
        ch.get("placement_guide_on") == part["id"] and ch.get("assembly", {}).get("visible", True)
        for ch in project.get("parts", [])
    )
    has_copies = bool(part.get("sheet_copies"))
    inside = (bw >= 64.0 and bh >= 56.0 and not has_internal_guide and not has_copies)

    max_chars = max(len(line1), len(line2), len(line3))
    est_w = max(24.0, min(68.0, max_chars * 1.45))

    if inside:
        label_box = (cx - est_w / 2.0, cy - 9.0, cx + est_w / 2.0, cy + 9.0)
        return {
            "inside": True,
            "cx_mm": cx,
            "top_y_mm": cy - 5.2,
            "lines": [line1, line2, line3, line4],
            "bbox": label_box,
        }

    top_y = y2 + 4.2
    # Дополнительный запас сверху, если есть подпись к пунктиру втачивания снизу
    tuck = part.get("tuck_line") or {}
    if tuck.get("enabled") and tuck.get("side") == "bottom":
        top_y += 3.5

    label_box = (cx - est_w / 2.0, top_y - 2.6, cx + est_w / 2.0, top_y + 9.0)
    return {
        "inside": False,
        "cx_mm": cx,
        "top_y_mm": top_y,
        "lines": [line1, line2, line3],
        "bbox": label_box,
    }


def auto_layout_sheet(
    project: Dict[str, Any],
    base_dir: Optional[Path] = None,
    cache: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Компактная полочная раскладка (First-Fit Decreasing Height) всех деталей
    внутри безопасной области A4 с учётом размеров двуязычных подписей,
    контрольного квадрата 50×50 мм (слева снизу) и памятки/схемы сборки (справа снизу).
    """
    if cache is None:
        cache = {}
    parts = project.get("parts", [])
    if not parts:
        return project

    wx1, wy1, wx2, _ = WORK_AREA_BOX
    ts_limit_x = TEST_SQUARE_BOX[2] + 1.0  # правее контрольного квадрата (67.5 мм)
    bottom_left_limit = TEST_SQUARE_BOX[1] - 1.5   # 214.0 мм (над «Проверка масштаба / Scale»)
    bottom_right_limit = NOTES_BOX[1] - 1.5        # 219.5 мм (над Памяткой и Схемой сборки)

    def _bottom_limit_for(x1: float, x2: float) -> float:
        _ = x2
        return bottom_left_limit if x1 < ts_limit_x else bottom_right_limit

    # Считаем габариты каждой детали (включая копии sheet_copies) и её подписи
    items: List[Tuple[Dict[str, Any], float, float, float, float, float, float, float]] = []
    for p in parts:
        data = get_part_base_subpaths(project, p, base_dir=base_dir, cache=cache)
        sc = float(p.get("scale", 1.0))
        placements = get_part_sheet_placements(p)
        bx1, by1 = float("inf"), float("inf")
        bx2, by2 = float("-inf"), float("-inf")
        for pl in placements:
            xform = transform_subpaths(
                data["subpaths"],
                scale=sc,
                rotation_deg=pl["rotation_deg"],
                flip_x=pl["flip_x"],
                tx=pl["x_mm"],
                ty=pl["y_mm"],
            )
            px1, py1, px2, py2 = compute_bbox(xform)
            bx1 = min(bx1, px1)
            by1 = min(by1, py1)
            bx2 = max(bx2, px2)
            by2 = max(by2, py2)
        bw = bx2 - bx1
        bh = by2 - by1
        main_x = placements[0]["x_mm"]
        main_y = placements[0]["y_mm"]
        group_cx = (bx1 + bx2) / 2.0
        group_cy = (by1 + by2) / 2.0

        lbl = compute_part_label_info(project, p, (bx1, by1, bx2, by2))
        if lbl is None:
            slot_w = bw + 2.0
            extra_bottom = 2.0
            inside = False
        else:
            lbl_w = lbl["bbox"][2] - lbl["bbox"][0]
            inside = bool(lbl["inside"])
            slot_w = bw if inside else max(bw + 2.0, lbl_w + 1.0)
            extra_bottom = 0.0 if inside else 13.5

        tuck = p.get("tuck_line") or {}
        extra_top = 4.0 if (tuck.get("enabled") and (tuck.get("side") == "top" or tuck.get("callout"))) else 1.5
        items.append((p, bw, bh, slot_w, extra_top, extra_bottom, main_x - group_cx, main_y - group_cy))

    # Сортируем по убыванию полной высоты слота, затем по ширине
    items.sort(key=lambda it: (it[2] + it[4] + it[5], it[3]), reverse=True)

    def _pack(gap_x: float, gap_y: float, start_y: float) -> Tuple[bool, List[Tuple[Dict[str, Any], float, float]]]:
        shelves: List[Dict[str, float]] = []
        placed: List[Tuple[Dict[str, Any], float, float]] = []
        all_ok = True

        for p, bw, bh, slot_w, extra_top, extra_bottom, off_x, off_y in items:
            slot_h = bh + extra_top + extra_bottom
            chosen_x: Optional[float] = None
            chosen_y: Optional[float] = None

            for sh in shelves:
                cand_x = sh["cur_x"]
                if cand_x + slot_w <= sh["max_x"]:
                    lim = _bottom_limit_for(cand_x, cand_x + slot_w)
                    if sh["y"] + slot_h <= lim:
                        chosen_x = cand_x
                        chosen_y = sh["y"]
                        sh["cur_x"] = cand_x + slot_w + gap_x
                        sh["h"] = max(sh["h"], slot_h)
                        break
                if cand_x < ts_limit_x:
                    rx = ts_limit_x
                    if rx + slot_w <= sh["max_x"] and sh["y"] + slot_h <= bottom_right_limit:
                        chosen_x = rx
                        chosen_y = sh["y"]
                        sh["cur_x"] = rx + slot_w + gap_x
                        sh["h"] = max(sh["h"], slot_h)
                        break

            if chosen_x is None or chosen_y is None:
                new_y = (shelves[-1]["y"] + shelves[-1]["h"] + gap_y) if shelves else start_y
                start_x = wx1
                if new_y + slot_h > bottom_left_limit and (ts_limit_x + slot_w <= wx2) and (new_y + slot_h <= bottom_right_limit):
                    start_x = ts_limit_x
                if new_y + slot_h > _bottom_limit_for(start_x, start_x + slot_w):
                    all_ok = False
                shelves.append({
                    "y": new_y,
                    "h": slot_h,
                    "cur_x": start_x + slot_w + gap_x,
                    "max_x": wx2,
                })
                chosen_x = start_x
                chosen_y = new_y

            gcx = chosen_x + slot_w / 2.0
            gcy = chosen_y + extra_top + bh / 2.0
            placed.append((p, round(gcx + off_x, 2), round(gcy + off_y, 2)))

        return all_ok, placed

    ok, best_placed = _pack(gap_x=5.0, gap_y=5.0, start_y=wy1)
    if not ok:
        ok2, compact_placed = _pack(gap_x=3.0, gap_y=3.0, start_y=34.0)
        if ok2 or len(compact_placed) == len(best_placed):
            best_placed = compact_placed

    for p, cx, cy in best_placed:
        if "sheet" not in p:
            p["sheet"] = {}
        old_x = float(p["sheet"].get("x_mm", cx))
        old_y = float(p["sheet"].get("y_mm", cy))
        dx = round(cx - old_x, 2)
        dy = round(cy - old_y, 2)
        p["sheet"]["x_mm"] = cx
        p["sheet"]["y_mm"] = cy
        for cp in p.get("sheet_copies") or []:
            cp["x_mm"] = round(float(cp.get("x_mm", old_x)) + dx, 2)
            cp["y_mm"] = round(float(cp.get("y_mm", old_y)) + dy, 2)

    return project


def _boxes_overlap(a: Tuple[float, float, float, float], b: Tuple[float, float, float, float], pad: float = 0.0) -> bool:
    return not (
        a[2] + pad <= b[0]
        or b[2] + pad <= a[0]
        or a[3] + pad <= b[1]
        or b[3] + pad <= a[1]
    )


def validate_layout(
    project: Dict[str, Any],
    base_dir: Optional[Path] = None,
    cache: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Проверяет лист A4 на соответствие швейному стандарту CraftyNook Home:
      1) Выход деталей (включая sheet_copies) и подписей за безопасные поля >= 12 мм.
      2) Наложение деталей друг на друга (по точной растровой маске 2 px/mm).
      3) Наложение деталей на шапку, контрольный квадрат 50x50, памятку, схему сборки и подвал.
      4) Наложение текстовых подписей на соседние детали и блоки.
    """
    if cache is None:
        cache = {}
    issues: List[Dict[str, Any]] = []
    problem_ids = set()

    px_per_mm = 2
    mask_w = int(round(PAGE_W_MM * px_per_mm))
    mask_h = int(round(PAGE_H_MM * px_per_mm))

    def _draw_box_mask(box: Tuple[float, float, float, float]) -> np.ndarray:
        m = np.zeros((mask_h, mask_w), dtype=np.uint8)
        x1 = max(0, int(math.floor(box[0] * px_per_mm)))
        y1 = max(0, int(math.floor(box[1] * px_per_mm)))
        x2 = min(mask_w, int(math.ceil(box[2] * px_per_mm)))
        y2 = min(mask_h, int(math.ceil(box[3] * px_per_mm)))
        if x2 > x1 and y2 > y1:
            m[y1:y2, x1:x2] = 1
        return m

    reserved_blocks = [
        ("Шапка листа", HEADER_BOX),
        ("Контрольный квадрат 5×5 см", TEST_SQUARE_BOX),
        ("Блок «Памятка»", NOTES_BOX),
        ("Блок «Схема сборки»", ASSEMBLY_BOX),
        ("Подвал листа", FOOTER_BOX),
    ]
    reserved_masks = [(name, box, _draw_box_mask(box)) for name, box in reserved_blocks]

    safe_x1, safe_y1 = SAFE_MARGIN_MM, SAFE_MARGIN_MM
    safe_x2, safe_y2 = PAGE_W_MM - SAFE_MARGIN_MM, PAGE_H_MM - SAFE_MARGIN_MM

    part_masks: List[Tuple[Dict[str, Any], np.ndarray, Tuple[float, float, float, float], Optional[Dict[str, Any]]]] = []

    for part in project.get("parts", []):
        pid = part["id"]
        num = part.get("number", pid)
        name_ru = part.get("name_ru", f"Деталь {num}")
        data = get_part_base_subpaths(project, part, base_dir=base_dir, cache=cache)
        sc = float(part.get("scale", 1.0))

        placements = get_part_sheet_placements(part)
        pmask = np.zeros((mask_h, mask_w), dtype=np.uint8)
        comb_x1, comb_y1 = float("inf"), float("inf")
        comb_x2, comb_y2 = float("-inf"), float("-inf")
        margin_bad = False

        for pl in placements:
            xf_subs = transform_subpaths(
                data["subpaths"],
                scale=sc,
                rotation_deg=pl["rotation_deg"],
                flip_x=pl["flip_x"],
                tx=pl["x_mm"],
                ty=pl["y_mm"],
            )
            bx1, by1, bx2, by2 = compute_bbox(xf_subs, steps_per_seg=12)
            comb_x1 = min(comb_x1, bx1)
            comb_y1 = min(comb_y1, by1)
            comb_x2 = max(comb_x2, bx2)
            comb_y2 = max(comb_y2, by2)
            if bx1 < safe_x1 - 0.1 or by1 < safe_y1 - 0.1 or bx2 > safe_x2 + 0.1 or by2 > safe_y2 + 0.1:
                margin_bad = True

            for poly in sample_subpaths(xf_subs, steps_per_seg=12):
                arr = np.round(np.array(poly, dtype=np.float32) * px_per_mm).astype(np.int32)
                cv2.fillPoly(pmask, [arr], 1)

        if margin_bad:
            problem_ids.add(pid)
            issues.append({
                "severity": "error",
                "type": "margin",
                "part_ids": [pid],
                "message": f"Деталь №{num} («{name_ru}») выходит за безопасные поля A4 (минимум 12 мм от края).",
            })

        # Проверка на пересечение с фиксированными блоками
        for bname, _, rmask in reserved_masks:
            if np.any(pmask & rmask):
                problem_ids.add(pid)
                issues.append({
                    "severity": "error",
                    "type": "reserved_overlap",
                    "part_ids": [pid],
                    "message": f"Деталь №{num} («{name_ru}») наезжает на «{bname}».",
                })

        lbl = compute_part_label_info(project, part, (comb_x1, comb_y1, comb_x2, comb_y2))
        if lbl is not None:
            lx1, ly1, lx2, ly2 = lbl["bbox"]
            if lx1 < safe_x1 - 0.5 or ly1 < safe_y1 - 0.5 or lx2 > safe_x2 + 0.5 or ly2 > safe_y2 + 0.5:
                problem_ids.add(pid)
                issues.append({
                    "severity": "warning",
                    "type": "label_margin",
                    "part_ids": [pid],
                    "message": f"Подпись детали №{num} («{name_ru}») подходит слишком близко к краю листа (< 12 мм).",
                })
            for bname, bbox in reserved_blocks:
                if _boxes_overlap(lbl["bbox"], bbox, pad=0.5):
                    problem_ids.add(pid)
                    issues.append({
                        "severity": "error",
                        "type": "label_reserved_overlap",
                        "part_ids": [pid],
                        "message": f"Подпись детали №{num} («{name_ru}») наезжает на «{bname}».",
                    })

        part_masks.append((part, pmask, (comb_x1, comb_y1, comb_x2, comb_y2), lbl))

    # Попарное пересечение деталей и подписей
    n = len(part_masks)
    for i in range(n):
        p1, m1, box1, lbl1 = part_masks[i]
        for j in range(i + 1, n):
            p2, m2, box2, lbl2 = part_masks[j]
            if _boxes_overlap(box1, box2, pad=0.0):
                inter = int(np.count_nonzero(m1 & m2))
                if inter > 2:
                    problem_ids.add(p1["id"])
                    problem_ids.add(p2["id"])
                    issues.append({
                        "severity": "error",
                        "type": "part_overlap",
                        "part_ids": [p1["id"], p2["id"]],
                        "message": (
                            f"Деталь №{p1.get('number')} («{p1.get('name_ru')}») "
                            f"накладывается на деталь №{p2.get('number')} («{p2.get('name_ru')}»)."
                        ),
                    })
            if lbl1 is not None and not lbl1["inside"]:
                lmask1 = _draw_box_mask(lbl1["bbox"])
                if np.any(lmask1 & m2):
                    problem_ids.add(p1["id"])
                    issues.append({
                        "severity": "warning",
                        "type": "label_part_overlap",
                        "part_ids": [p1["id"], p2["id"]],
                        "message": f"Подпись детали №{p1.get('number')} задевает деталь №{p2.get('number')}.",
                    })
            if lbl2 is not None and not lbl2["inside"]:
                lmask2 = _draw_box_mask(lbl2["bbox"])
                if np.any(lmask2 & m1):
                    problem_ids.add(p2["id"])
                    issues.append({
                        "severity": "warning",
                        "type": "label_part_overlap",
                        "part_ids": [p2["id"], p1["id"]],
                        "message": f"Подпись детали №{p2.get('number')} задевает деталь №{p1.get('number')}.",
                    })
            if lbl1 is not None and lbl2 is not None and _boxes_overlap(lbl1["bbox"], lbl2["bbox"], pad=0.0):
                problem_ids.add(p1["id"])
                problem_ids.add(p2["id"])
                issues.append({
                    "severity": "warning",
                    "type": "label_overlap",
                    "part_ids": [p1["id"], p2["id"]],
                    "message": f"Подписи деталей №{p1.get('number')} и №{p2.get('number')} пересекаются.",
                })

    errors = [x for x in issues if x["severity"] == "error"]
    warnings = [x for x in issues if x["severity"] == "warning"]
    return {
        "ok": len(errors) == 0,
        "error_count": len(errors),
        "warning_count": len(warnings),
        "issues": issues,
        "problem_part_ids": sorted(problem_ids),
    }


def make_default_project(
    title_ru: str = "Игрушка из фетра — выкройка",
    title_en: str = "Felt Toy — Sewing Pattern",
    parts: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    return {
        "schema_version": 1,
        "skill_version": SKILL_VERSION,
        "title_ru": title_ru,
        "title_en": title_en,
        "subtitle_ru": "1 лист A4 без склейки • Без припусков (вырезайте по сплошной линии)",
        "subtitle_en": "1 A4 sheet, no taping • No seam allowance (cut on solid line)",
        "version": "v1.0.0",
        "notes_ru": "Фетр жёсткий 1–1.2 мм • Пунктир — только разметка глаз / аппликации и линии втачивания (6–10 мм)",
        "notes_en": "Stiff felt 1–1.2 mm • Dashed lines — eye/applique guide & insert tuck lines (6–10 mm) only",
        "output": {
            "dir": "patterns",
            "pdf_name": "felt-pattern-a4.pdf",
            "preview_name": "preview.png",
        },
        "parts": copy.deepcopy(parts or []),
    }
