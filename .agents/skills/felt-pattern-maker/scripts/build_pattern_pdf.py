#!/usr/bin/env python3
"""
Сборка финального векторного PDF-листа A4 (масштаб 1:1) под стандарт CraftyNook Home
из project.json и SVG-деталей + авто-рендер preview.png и проверка границ.

Использование:
  python3 build_pattern_pdf.py --project work/project.json --out-pdf out/pattern-a4.pdf
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from common import (  # noqa: E402
    ASSEMBLY_BOX,
    FOOTER_BOX,
    GRID_BOX,
    HEADER_BOX,
    NOTES_BOX,
    PAGE_H_MM,
    PAGE_W_MM,
    PALETTE,
    SKILL_VERSION,
    TEST_SQUARE_RECT,
    Point,
    Subpath,
    compute_bbox,
    compute_part_label_info,
    get_part_sheet_placements,
    compute_placement_guides_on_parent,
    compute_tuck_segments,
    find_cyrillic_fonts,
    get_assembly_axis_x,
    get_part_base_subpaths,
    sample_subpaths,
    transform_subpaths,
    validate_layout,
)


# ============================================================================
# Преобразование координат top-left (мм) <-> ReportLab bottom-left (pt)
# ============================================================================

def _rl_y(y_mm: float) -> float:
    return (PAGE_H_MM - y_mm) * mm


def _rl_draw_subpaths(
    c: canvas.Canvas,
    subpaths: List[Subpath],
    fill: int = 1,
    stroke: int = 1,
) -> None:
    if not subpaths:
        return
    path = c.beginPath()
    for sub in subpaths:
        if not sub:
            continue
        p0 = sub[0][0]
        path.moveTo(p0[0] * mm, _rl_y(p0[1]))
        for _, c1, c2, p3 in sub:
            path.curveTo(
                c1[0] * mm,
                _rl_y(c1[1]),
                c2[0] * mm,
                _rl_y(c2[1]),
                p3[0] * mm,
                _rl_y(p3[1]),
            )
        path.close()
    c.drawPath(path, stroke=stroke, fill=fill)


def _rl_rect_tl(
    c: canvas.Canvas,
    x_mm: float,
    y_mm: float,
    w_mm: float,
    h_mm: float,
    radius_mm: float = 0.0,
    stroke: int = 1,
    fill: int = 1,
) -> None:
    y_bot = (PAGE_H_MM - (y_mm + h_mm)) * mm
    if radius_mm > 0:
        c.roundRect(x_mm * mm, y_bot, w_mm * mm, h_mm * mm, radius_mm * mm, stroke=stroke, fill=fill)
    else:
        c.rect(x_mm * mm, y_bot, w_mm * mm, h_mm * mm, stroke=stroke, fill=fill)


def _rl_line_tl(c: canvas.Canvas, p1: Point, p2: Point) -> None:
    c.line(p1[0] * mm, _rl_y(p1[1]), p2[0] * mm, _rl_y(p2[1]))


def _hex_to_rl(hex_color: str, fallback: str = "#FAF6F0") -> colors.Color:
    try:
        return colors.HexColor(hex_color or fallback)
    except Exception:
        return colors.HexColor(fallback)


def _rotate_points_around(pts: Sequence[Point], deg: float, tx: float, ty: float) -> List[Point]:
    rad = math.radians(deg)
    ca, sa = math.cos(rad), math.sin(rad)
    return [(x * ca - y * sa + tx, x * sa + y * ca + ty) for x, y in pts]


def _wrap_text(text: str, max_chars: int) -> List[str]:
    words = (text or "").split()
    lines: List[str] = []
    cur = ""
    for w in words:
        cand = f"{cur} {w}".strip()
        if len(cand) <= max_chars or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def _build_decor_polys(decor: Sequence[Dict[str, Any]], axis_x: float) -> List[Dict[str, Any]]:
    """
    Декор сборки из простых геометрических примитивов (ellipse / polygon / line)
    в мм мира «Сборки игрушки». Органические контуры деталей сюда НЕ входят.
    Поддержка mirror_pair (зеркально относительно оси симметрии).
    """
    out: List[Dict[str, Any]] = []
    for d in decor:
        kind = str(d.get("type") or "ellipse")
        x0, y0 = float(d.get("x_mm", 0.0)), float(d.get("y_mm", 0.0))
        rot = float(d.get("rotation_deg", 0.0))
        variants = [(x0, y0, rot, False)]
        if d.get("mirror_pair") and abs(x0 - axis_x) > 0.5:
            variants.append((2.0 * axis_x - x0, y0, -rot, True))
        for vx, vy, vrot, vm in variants:
            if kind == "ellipse":
                rx, ry = float(d.get("rx_mm", 1.0)), float(d.get("ry_mm", 1.0))
                loc = [(rx * math.cos(2 * math.pi * k / 48), ry * math.sin(2 * math.pi * k / 48)) for k in range(48)]
                closed = True
            else:
                loc = [(float(q[0]) * (-1 if vm else 1), float(q[1])) for q in d.get("points", [])]
                closed = kind == "polygon"
            if len(loc) < 2:
                continue
            a = math.radians(vrot)
            ca, sa = math.cos(a), math.sin(a)
            pts = [(vx + lx * ca - ly * sa, vy + lx * sa + ly * ca) for lx, ly in loc]
            out.append({
                "pts": pts, "closed": closed,
                "fill": d.get("fill_hex"), "stroke": d.get("stroke_hex", PALETTE["ink"]),
                "width_pt": float(d.get("width_pt", 0.75)), "z": int(d.get("z_index", 20)),
            })
    return out


def _assembly_draw_order(asm_data: Dict[str, Any]) -> List[Tuple[str, Any, Any]]:
    """Единый порядок отрисовки деталей и декора по z_index."""
    seq: List[Tuple[int, int, Tuple[str, Any, Any]]] = []
    for i, (p, subs) in enumerate(asm_data["items"]):
        seq.append((int(p.get("assembly", {}).get("z_index", 10)), i, ("part", p, subs)))
    for j, d in enumerate(asm_data.get("decor", [])):
        seq.append((d["z"], 1000 + j, ("decor", d, None)))
    seq.sort(key=lambda t: (t[0], t[1]))
    return [t[2] for t in seq]


def _compute_assembly_render_items(
    project: Dict[str, Any],
    base_dir: Optional[Path],
    cache: Dict[str, Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Собирает все детали из вкладки «Сборка игрушки» (включая mirror_pair и z_index)
    и вычисляет единый масштаб для миниатюры ASSEMBLY_BOX.
    Гарантирует 100% совпадение формы и пропорций схемы сборки с деталями на листе A4.
    """
    parts = [p for p in project.get("parts", []) if p.get("assembly", {}).get("visible", True)]
    if not parts:
        return {"items": [], "scale": 0.35, "cx_mm": 105.0, "cy_mm": 145.0, "real_w_mm": 0.0, "real_h_mm": 0.0}

    parts_sorted = sorted(parts, key=lambda p: (int(p.get("assembly", {}).get("z_index", 10)), int(p.get("number", 0))))
    axis_x = get_assembly_axis_x(parts_sorted)

    world_items: List[Tuple[Dict[str, Any], List[Subpath]]] = []
    min_x, min_y = float("inf"), float("inf")
    max_x, max_y = float("-inf"), float("-inf")

    for p in parts_sorted:
        data = get_part_base_subpaths(project, p, base_dir=base_dir, cache=cache)
        asm = p.get("assembly", {})
        sc = float(p.get("scale", 1.0))
        fl = bool(p.get("flip_x", False))
        rot = float(asm.get("rotation_deg", 0.0))
        ax = float(asm.get("x_mm", 105.0))
        ay = float(asm.get("y_mm", 145.0))

        variants = [(ax, ay, rot, fl)]
        if asm.get("mirror_pair", False) and abs(ax - axis_x) > 0.5:
            variants.append((2.0 * axis_x - ax, ay, -rot, not fl))

        for vx, vy, vrot, vfl in variants:
            w_subs = transform_subpaths(data["subpaths"], scale=sc, rotation_deg=vrot, flip_x=vfl, tx=vx, ty=vy)
            bx1, by1, bx2, by2 = compute_bbox(w_subs, steps_per_seg=10)
            min_x = min(min_x, bx1)
            min_y = min(min_y, by1)
            max_x = max(max_x, bx2)
            max_y = max(max_y, by2)
            world_items.append((p, w_subs))

    real_w = max(1.0, max_x - min_x)
    real_h = max(1.0, max_y - min_y)

    # Декор сборки (геометрические примитивы: бант, петелька, румянец, блики)
    decor_world = _build_decor_polys(project.get("assembly_decor") or [], axis_x)
    fmin_x, fmin_y, fmax_x, fmax_y = min_x, min_y, max_x, max_y
    for d in decor_world:
        for px_, py_ in d["pts"]:
            fmin_x, fmax_x = min(fmin_x, px_), max(fmax_x, px_)
            fmin_y, fmax_y = min(fmin_y, py_), max(fmax_y, py_)
    fit_w = max(1.0, fmax_x - fmin_x)
    fit_h = max(1.0, fmax_y - fmin_y)
    cx = (fmin_x + fmax_x) / 2.0
    cy = (fmin_y + fmax_y) / 2.0

    ax1, ay1, ax2, ay2 = ASSEMBLY_BOX
    inner_w = (ax2 - ax1) - 8.0
    inner_h = (ay2 - ay1) - 16.0
    fit_scale = min(inner_w / fit_w, inner_h / fit_h, 0.72)

    box_cx = (ax1 + ax2) / 2.0
    box_cy = ay1 + 8.5 + inner_h / 2.0

    scaled_items: List[Tuple[Dict[str, Any], List[Subpath]]] = []
    for p, w_subs in world_items:
        centered = transform_subpaths(w_subs, tx=-cx, ty=-cy)
        mapped = transform_subpaths(centered, scale=fit_scale, tx=box_cx, ty=box_cy)
        scaled_items.append((p, mapped))

    decor_mapped = []
    for d in decor_world:
        dm = dict(d)
        dm["pts"] = [((px_ - cx) * fit_scale + box_cx, (py_ - cy) * fit_scale + box_cy) for px_, py_ in d["pts"]]
        decor_mapped.append(dm)

    return {
        "items": scaled_items,
        "decor": decor_mapped,
        "scale": fit_scale,
        "real_w_mm": real_w,
        "real_h_mm": real_h,
    }


# ============================================================================
# Генерация векторного PDF A4 (1:1)
# ============================================================================

def _register_rl_fonts() -> Tuple[str, str]:
    reg_path, bold_path = find_cyrillic_fonts()
    if "CNH_Regular" not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(TTFont("CNH_Regular", reg_path))
    if "CNH_Bold" not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(TTFont("CNH_Bold", bold_path))
    return "CNH_Regular", "CNH_Bold"


def _draw_pdf_document(
    project: Dict[str, Any],
    out_pdf: Path,
    base_dir: Optional[Path],
    cache: Dict[str, Dict[str, Any]],
) -> None:
    font_reg, font_bold = _register_rl_fonts()
    out_pdf.parent.mkdir(parents=True, exist_ok=True)

    col_ink = colors.HexColor(PALETTE["ink"])
    col_muted = colors.HexColor(PALETTE["muted"])
    col_accent = colors.HexColor(PALETTE["accent"])
    col_accent_soft = colors.HexColor(PALETTE["accent_soft"])
    col_grid = colors.HexColor(PALETTE["grid"])
    col_grid_major = colors.HexColor(PALETTE["grid_major"])
    col_guide = colors.HexColor(PALETTE["guide"])
    col_white = colors.HexColor(PALETTE["white"])

    c = canvas.Canvas(str(out_pdf), pagesize=A4)
    title_ru = project.get("title_ru") or "Выкройка игрушки из фетра"
    title_en = project.get("title_en") or "Felt Toy Pattern"
    pat_ver = project.get("version") or "v1.0.0"

    c.setTitle(f"{title_ru} / {title_en} — A4 1:1 | CraftyNook Home")
    c.setAuthor("CraftyNook Home (vika01083515559.github.io)")
    c.setSubject(f"Векторная выкройка A4 1:1 | {SKILL_VERSION}")

    # 1. Миллиметровая сетка с шагом 5 мм (поля >= 12 мм)
    gx1, gy1, gx2, gy2 = GRID_BOX
    c.saveState()
    x = gx1
    idx = 0
    while x <= gx2 + 0.01:
        c.setStrokeColor(col_grid_major if idx % 5 == 0 else col_grid)
        c.setLineWidth(0.42 if idx % 5 == 0 else 0.22)
        _rl_line_tl(c, (x, gy1), (x, gy2))
        x += 5.0
        idx += 1
    y = gy1
    idx = 0
    while y <= gy2 + 0.01:
        c.setStrokeColor(col_grid_major if idx % 5 == 0 else col_grid)
        c.setLineWidth(0.42 if idx % 5 == 0 else 0.22)
        _rl_line_tl(c, (gx1, y), (gx2, y))
        y += 5.0
        idx += 1
    c.setStrokeColor(col_accent)
    c.setLineWidth(0.8)
    _rl_rect_tl(c, gx1, gy1, gx2 - gx1, gy2 - gy1, stroke=1, fill=0)
    c.restoreState()

    # 2. Шапка листа
    hx1, hy1, hx2, hy2 = HEADER_BOX
    c.saveState()
    c.setFillColor(col_accent_soft)
    c.setStrokeColor(col_accent)
    c.setLineWidth(0.75)
    _rl_rect_tl(c, hx1, hy1, hx2 - hx1, hy2 - hy1, radius_mm=2.8, stroke=1, fill=1)

    c.setFillColor(col_ink)
    c.setFont(font_bold, 10.4)
    c.drawString((hx1 + 4.5) * mm, _rl_y(hy1 + 6.5), f"{title_ru}  /  {title_en}")

    c.setFillColor(col_muted)
    c.setFont(font_reg, 7.6)
    c.drawString((hx1 + 4.5) * mm, _rl_y(hy1 + 11.8), project.get("subtitle_ru") or "1 лист A4 без склейки • Без припусков (вырезайте по сплошной линии)")
    c.drawString((hx1 + 4.5) * mm, _rl_y(hy1 + 16.0), project.get("subtitle_en") or "1 A4 sheet, no taping • No seam allowance (cut on solid line)")

    # Бейдж 100% A4 1:1
    c.setFillColor(col_accent)
    _rl_rect_tl(c, hx2 - 26.5, hy1 + 3.2, 23.0, 12.6, radius_mm=2.2, stroke=0, fill=1)
    c.setFillColor(col_white)
    c.setFont(font_bold, 10.2)
    c.drawCentredString((hx2 - 15.0) * mm, _rl_y(hy1 + 8.6), "100%")
    c.setFont(font_reg, 6.4)
    c.drawCentredString((hx2 - 15.0) * mm, _rl_y(hy1 + 13.4), "A4 · 1:1")
    c.restoreState()

    # 3. Детали 1:1 на листе (основное размещение + sheet_copies)
    for part in project.get("parts", []):
        data = get_part_base_subpaths(project, part, base_dir=base_dir, cache=cache)
        sc = float(part.get("scale", 1.0))
        guides = compute_placement_guides_on_parent(project, part, base_dir=base_dir, cache=cache)
        tuck = part.get("tuck_line") or {}
        all_xf = []
        for pl in get_part_sheet_placements(part):
            fl = bool(pl["flip_x"])
            rot = float(pl["rotation_deg"])
            cx = float(pl["x_mm"])
            cy = float(pl["y_mm"])
            local_scaled = transform_subpaths(data["subpaths"], scale=sc, flip_x=fl)
            xf_subs = transform_subpaths(local_scaled, rotation_deg=rot, tx=cx, ty=cy)
            all_xf.extend(xf_subs)

            c.saveState()
            c.setFillColor(_hex_to_rl(part.get("fill_hex", "#FAF6F0")))
            c.setStrokeColor(col_ink)
            c.setLineWidth(1.25)
            c.setLineCap(1)
            c.setLineJoin(1)
            _rl_draw_subpaths(c, xf_subs, fill=1, stroke=1)

            # Пунктирная разметка глаз/аппликации (из вкладки «Сборка игрушки»)
            if guides:
                c.setStrokeColor(col_guide)
                c.setLineWidth(0.7)
                c.setDash(2.2, 1.8)
                for g_subs in guides:
                    g_xf = transform_subpaths(g_subs, rotation_deg=rot, tx=cx, ty=cy)
                    _rl_draw_subpaths(c, g_xf, fill=0, stroke=1)
                c.setDash()

            # Вышивка / тонкие линии (рот, носик) — в локальных мм детали
            for emb in part.get("embroidery") or []:
                pts = [(float(q[0]) * (-1 if fl else 1), float(q[1])) for q in emb.get("points", [])]
                if len(pts) < 2:
                    continue
                rp = _rotate_points_around([(q[0], q[1]) for q in pts], rot, cx, cy)
                c.setStrokeColor(_hex_to_rl(emb.get("color", PALETTE["ink"])))
                c.setLineWidth(float(emb.get("width_pt", 1.2)))
                if emb.get("dashed"):
                    c.setDash(2.2, 1.8)
                for i in range(len(rp) - 1):
                    _rl_line_tl(c, rp[i], rp[i + 1])
                c.setDash()

            # Пунктир линии втачивания (6 / 8 / 10 мм)
            if tuck.get("enabled"):
                side = str(pl.get("tuck_side") or tuck.get("side") or "left")
                offset_mm = float(tuck.get("offset_mm") or 6.0)
                segs = compute_tuck_segments(local_scaled, side, offset_mm)
                if segs:
                    c.setStrokeColor(col_guide)
                    c.setLineWidth(0.75)
                    c.setDash(2.2, 1.8)
                    for p_a, p_b in segs:
                        rp_a, rp_b = _rotate_points_around([p_a, p_b], rot, cx, cy)
                        _rl_line_tl(c, rp_a, rp_b)
                    c.setDash()
                    p_mid = (
                        sum((s_[0][0] + s_[1][0]) * 0.5 for s_ in segs) / len(segs),
                        sum((s_[0][1] + s_[1][1]) * 0.5 for s_ in segs) / len(segs),
                    )
                    l_shift = {
                        "top": (0.0, -offset_mm / 2.0), "bottom": (0.0, offset_mm / 2.0),
                        "left": (-offset_mm / 2.0, 0.0), "right": (offset_mm / 2.0, 0.0),
                    }.get(side, (0.0, 0.0))
                    lx_pt = _rotate_points_around([(p_mid[0] + l_shift[0], p_mid[1] + l_shift[1])], rot, cx, cy)[0]
                    tuck_txt = tuck.get("label_ru") or f"{int(round(offset_mm))} мм"
                    c.setFillColor(col_muted)
                    c.setFont(font_reg, 5.2)
                    c.drawCentredString(lx_pt[0] * mm, _rl_y(lx_pt[1] + 0.8), tuck_txt)

            # Метки-засечки (линии/подписи в локальных мм детали)
            for nt in part.get("notches") or []:
                na = _rotate_points_around([(float(nt["x1"]) * (-1 if fl else 1), float(nt["y1"]))], rot, cx, cy)[0]
                nb = _rotate_points_around([(float(nt["x2"]) * (-1 if fl else 1), float(nt["y2"]))], rot, cx, cy)[0]
                c.setStrokeColor(colors.HexColor("#8B623B"))
                c.setLineWidth(0.9)
                _rl_line_tl(c, na, nb)
                if nt.get("label"):
                    c.setFillColor(colors.HexColor("#8B623B"))
                    c.setFont(font_reg, 5.4)
                    c.drawCentredString(nb[0] * mm, _rl_y(nb[1] + 2.6), str(nt["label"]))
            c.restoreState()

        # Выноска у линии втачивания (общая для детали)
        call = tuck.get("callout") if tuck.get("enabled") else None
        if call and call.get("text"):
            c.saveState()
            c.setFillColor(col_muted)
            c.setFont(font_reg, 5.8)
            c.drawCentredString(float(call["x_mm"]) * mm, _rl_y(float(call["y_mm"])), str(call["text"]))
            c.restoreState()

        # Двуязычная подпись детали (одна на группу копий)
        bbox_mm = compute_bbox(all_xf, steps_per_seg=12)
        lbl = compute_part_label_info(project, part, bbox_mm)
        if lbl is not None:
            c.saveState()
            ly = lbl["top_y_mm"]
            for i, line in enumerate(lbl["lines"]):
                if i == 0:
                    c.setFillColor(col_ink)
                    c.setFont(font_bold, 8.2 if lbl["inside"] else 7.6)
                elif i == 1:
                    c.setFillColor(col_ink)
                    c.setFont(font_reg, 7.2 if lbl["inside"] else 6.7)
                else:
                    c.setFillColor(col_muted)
                    c.setFont(font_reg, 6.5 if lbl["inside"] else 6.3)
                c.drawCentredString(lbl["cx_mm"] * mm, _rl_y(ly + i * 3.8), line)
            c.restoreState()

    # 4. Контрольный квадрат ровно 50 x 50 мм
    tx1, ty1, tx2, ty2 = TEST_SQUARE_RECT
    tsize = tx2 - tx1  # ровно 50.0 мм
    tcx = (tx1 + tx2) / 2.0
    c.saveState()
    c.setFillColor(col_accent)
    c.setFont(font_bold, 7.3)
    c.drawCentredString(tcx * mm, _rl_y(ty1 - 5.2), "Проверка масштаба / Scale")
    c.setFillColor(col_muted)
    c.setFont(font_reg, 6.0)
    c.drawCentredString(tcx * mm, _rl_y(ty1 - 2.0), "измерьте линейкой / measure with ruler")

    c.setFillColor(col_white)
    c.setStrokeColor(col_ink)
    c.setLineWidth(1.25)
    _rl_rect_tl(c, tx1, ty1, tsize, tsize, stroke=1, fill=1)

    c.setStrokeColor(col_accent)
    c.setLineWidth(0.6)
    for step in range(1, 5):
        _rl_line_tl(c, (tx1 + step * 10.0, ty2), (tx1 + step * 10.0, ty2 - 2.5))
        _rl_line_tl(c, (tx1, ty2 - step * 10.0), (tx1 + 2.5, ty2 - step * 10.0))

    c.setFillColor(col_ink)
    c.setFont(font_bold, 9.5)
    c.drawCentredString(tcx * mm, _rl_y(ty1 + 15.5), "5 × 5 см")
    c.setFont(font_bold, 7.2)
    c.drawCentredString(tcx * mm, _rl_y(ty1 + 21.5), "Контрольный квадрат")
    c.setFillColor(col_muted)
    c.setFont(font_reg, 6.7)
    c.drawCentredString(tcx * mm, _rl_y(ty1 + 26.2), "Test Square (50×50 mm)")
    c.setFont(font_reg, 6.1)
    c.drawCentredString(tcx * mm, _rl_y(ty1 + 33.5), "Печать: «Реальный размер»")
    c.drawCentredString(tcx * mm, _rl_y(ty1 + 38.0), "Print at 100% / Actual Size")
    c.drawCentredString(tcx * mm, _rl_y(ty1 + 43.2), "≈ 1.97 × 1.97 in")
    c.restoreState()

    # 5. Блок «Памятка / Quick Notes» + легенда линий
    nx1, ny1, nx2, ny2 = NOTES_BOX
    c.saveState()
    c.setFillColor(col_white)
    c.setStrokeColor(col_accent)
    c.setLineWidth(0.65)
    _rl_rect_tl(c, nx1, ny1, nx2 - nx1, ny2 - ny1, radius_mm=2.5, stroke=1, fill=1)

    c.setFillColor(col_ink)
    c.setFont(font_bold, 7.5)
    c.drawString((nx1 + 3.5) * mm, _rl_y(ny1 + 5.8), "Памятка / Quick Notes")

    y_cur = ny1 + 12.0
    c.setStrokeColor(col_ink)
    c.setLineWidth(1.3)
    _rl_line_tl(c, (nx1 + 3.5, y_cur), (nx1 + 13.5, y_cur))
    c.setFillColor(col_ink)
    c.setFont(font_reg, 6.2)
    c.drawString((nx1 + 15.2) * mm, _rl_y(y_cur - 0.5), "Линия реза (без припусков)")
    c.setFillColor(col_muted)
    c.setFont(font_reg, 5.8)
    c.drawString((nx1 + 15.2) * mm, _rl_y(y_cur + 3.1), "Cut line (no seam allowance)")

    y_cur += 10.2
    c.setStrokeColor(col_guide)
    c.setLineWidth(0.75)
    c.setDash(2.2, 1.8)
    _rl_line_tl(c, (nx1 + 3.5, y_cur), (nx1 + 13.5, y_cur))
    c.setDash()
    c.setFillColor(col_ink)
    c.setFont(font_reg, 6.0)
    c.drawString((nx1 + 15.2) * mm, _rl_y(y_cur - 0.5), "Разметка глаз / втачивание")
    c.setFillColor(col_muted)
    c.setFont(font_reg, 5.8)
    c.drawString((nx1 + 15.2) * mm, _rl_y(y_cur + 3.1), "Eye guide / insert & tuck line")

    y_cur += 9.5
    c.setFillColor(col_accent)
    c.setFont(font_bold, 6.3)
    c.drawString((nx1 + 3.5) * mm, _rl_y(y_cur), "• Фетр 1–1.2 мм / Stiff felt 1–1.2 mm")
    y_cur += 4.5
    c.setFillColor(col_ink)
    c.setFont(font_reg, 5.7)
    for ln in _wrap_text(project.get("notes_ru") or "", 37)[:3]:
        c.drawString((nx1 + 3.5) * mm, _rl_y(y_cur), ln)
        y_cur += 3.5
    c.setFillColor(col_muted)
    for ln in _wrap_text(project.get("notes_en") or "", 39)[:3]:
        c.drawString((nx1 + 3.5) * mm, _rl_y(y_cur), ln)
        y_cur += 3.4
    c.restoreState()

    # 6. Мини-схема сборки (100% из тех же SVG-деталей)
    ax1, ay1, ax2, ay2 = ASSEMBLY_BOX
    acx = (ax1 + ax2) / 2.0
    c.saveState()
    c.setFillColor(col_white)
    c.setStrokeColor(col_accent)
    c.setLineWidth(0.65)
    _rl_rect_tl(c, ax1, ay1, ax2 - ax1, ay2 - ay1, radius_mm=2.5, stroke=1, fill=1)

    c.setFillColor(col_ink)
    c.setFont(font_bold, 7.1)
    c.drawCentredString(acx * mm, _rl_y(ay1 + 5.2), "Схема сборки / Assembly Guide")

    asm_data = _compute_assembly_render_items(project, base_dir, cache)
    c.setStrokeColor(col_ink)
    c.setLineWidth(0.75)
    c.setLineCap(1)
    c.setLineJoin(1)
    for kind_, obj_, subs_ in _assembly_draw_order(asm_data):
        if kind_ == "part":
            c.setStrokeColor(col_ink)
            c.setLineWidth(0.75)
            c.setFillColor(_hex_to_rl(obj_.get("fill_hex", "#FAF6F0")))
            _rl_draw_subpaths(c, subs_, fill=1, stroke=1)
        else:
            pth = c.beginPath()
            pth.moveTo(obj_["pts"][0][0] * mm, _rl_y(obj_["pts"][0][1]))
            for qx, qy in obj_["pts"][1:]:
                pth.lineTo(qx * mm, _rl_y(qy))
            if obj_["closed"]:
                pth.close()
            c.setLineWidth(obj_["width_pt"])
            if obj_["stroke"]:
                c.setStrokeColor(_hex_to_rl(obj_["stroke"]))
            if obj_["fill"]:
                c.setFillColor(_hex_to_rl(obj_["fill"]))
            c.drawPath(pth, stroke=1 if obj_["stroke"] else 0, fill=1 if obj_["fill"] else 0)

    rw_cm = asm_data["real_w_mm"] / 10.0
    rh_cm = asm_data["real_h_mm"] / 10.0
    c.setFillColor(col_muted)
    c.setFont(font_reg, 5.8)
    c.drawCentredString(
        acx * mm,
        _rl_y(ay2 - 2.6),
        f"Готовая ≈ {rw_cm:.1f}×{rh_cm:.1f} см / ≈ {rw_cm:.1f}×{rh_cm:.1f} cm",
    )
    c.restoreState()

    # 7. Подвал листа (безопасный отступ >= 12 мм от нижнего края)
    fx1, fy1, fx2, _ = FOOTER_BOX
    c.saveState()
    c.setFillColor(col_muted)
    c.setFont(font_bold, 8.0)
    c.drawString(fx1 * mm, _rl_y(fy1 + 4.2), "CraftyNook Home  •  vika01083515559.github.io")
    c.setFont(font_reg, 7.3)
    c.drawRightString(
        fx2 * mm,
        _rl_y(fy1 + 4.2),
        f"Только для личного творчества / For personal use only  •  {pat_ver}",
    )
    c.restoreState()

    c.showPage()
    c.save()


# ============================================================================
# Рендер preview.png на чистом Pillow (2x supersampling, без Cairo/Poppler)
# ============================================================================

def _render_preview_png(
    project: Dict[str, Any],
    out_png: Path,
    base_dir: Optional[Path],
    cache: Dict[str, Dict[str, Any]],
    dpi: int = 150,
) -> None:
    out_png.parent.mkdir(parents=True, exist_ok=True)
    # 2x суперсэмплинг для гладких линий и шрифтов
    px_per_mm_hi = (dpi / 25.4) * 2.0
    w_hi = int(round(PAGE_W_MM * px_per_mm_hi))
    h_hi = int(round(PAGE_H_MM * px_per_mm_hi))
    s = px_per_mm_hi

    im = Image.new("RGB", (w_hi, h_hi), "#FFFFFF")
    draw = ImageDraw.Draw(im)

    reg_path, bold_path = find_cyrillic_fonts()
    pt_to_px = s * (25.4 / 72.0)

    def _font(bold: bool, pt_size: float) -> ImageFont.FreeTypeFont:
        return ImageFont.truetype(bold_path if bold else reg_path, max(10, int(round(pt_size * pt_to_px))))

    def _px(x_mm: float, y_mm: float) -> Tuple[float, float]:
        return (x_mm * s, y_mm * s)

    def _draw_dashed_line(p1: Point, p2: Point, color: str, width_pt: float) -> None:
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        dist = math.hypot(dx, dy)
        if dist < 0.2:
            return
        dash, gap = 2.2, 1.8
        pos = 0.0
        w_px = max(1, int(round(width_pt * pt_to_px)))
        while pos < dist:
            end = min(dist, pos + dash)
            t1 = pos / dist
            t2 = end / dist
            a = _px(p1[0] + dx * t1, p1[1] + dy * t1)
            b = _px(p1[0] + dx * t2, p1[1] + dy * t2)
            draw.line([a, b], fill=color, width=w_px)
            pos += dash + gap

    def _draw_dashed_poly(poly: Sequence[Point], color: str, width_pt: float) -> None:
        for i in range(len(poly)):
            _draw_dashed_line(poly[i], poly[(i + 1) % len(poly)], color, width_pt)

    # 1. Сетка
    gx1, gy1, gx2, gy2 = GRID_BOX
    x = gx1
    idx = 0
    while x <= gx2 + 0.01:
        col = PALETTE["grid_major"] if idx % 5 == 0 else PALETTE["grid"]
        lw = max(1, int(round((0.42 if idx % 5 == 0 else 0.22) * pt_to_px)))
        draw.line([_px(x, gy1), _px(x, gy2)], fill=col, width=lw)
        x += 5.0
        idx += 1
    y = gy1
    idx = 0
    while y <= gy2 + 0.01:
        col = PALETTE["grid_major"] if idx % 5 == 0 else PALETTE["grid"]
        lw = max(1, int(round((0.42 if idx % 5 == 0 else 0.22) * pt_to_px)))
        draw.line([_px(gx1, y), _px(gx2, y)], fill=col, width=lw)
        y += 5.0
        idx += 1
    draw.rectangle([_px(gx1, gy1), _px(gx2, gy2)], outline=PALETTE["accent"], width=max(2, int(round(0.8 * pt_to_px))))

    # 2. Шапка
    hx1, hy1, hx2, hy2 = HEADER_BOX
    draw.rounded_rectangle(
        [_px(hx1, hy1), _px(hx2, hy2)],
        radius=int(round(2.8 * s)),
        fill=PALETTE["accent_soft"],
        outline=PALETTE["accent"],
        width=max(2, int(round(0.75 * pt_to_px))),
    )
    title_ru = project.get("title_ru") or "Выкройка игрушки из фетра"
    title_en = project.get("title_en") or "Felt Toy Pattern"
    pat_ver = project.get("version") or "v1.0.0"

    draw.text(_px(hx1 + 4.5, hy1 + 3.0), f"{title_ru}  /  {title_en}", fill=PALETTE["ink"], font=_font(True, 10.4))
    draw.text(
        _px(hx1 + 4.5, hy1 + 8.8),
        project.get("subtitle_ru") or "1 лист A4 без склейки • Без припусков (вырезайте по сплошной линии)",
        fill=PALETTE["muted"],
        font=_font(False, 7.6),
    )
    draw.text(
        _px(hx1 + 4.5, hy1 + 13.0),
        project.get("subtitle_en") or "1 A4 sheet, no taping • No seam allowance (cut on solid line)",
        fill=PALETTE["muted"],
        font=_font(False, 7.6),
    )
    draw.rounded_rectangle(
        [_px(hx2 - 26.5, hy1 + 3.2), _px(hx2 - 3.5, hy1 + 15.8)],
        radius=int(round(2.2 * s)),
        fill=PALETTE["accent"],
    )
    draw.text(_px(hx2 - 15.0, hy1 + 6.8), "100%", fill="#FFFFFF", font=_font(True, 10.2), anchor="mm")
    draw.text(_px(hx2 - 15.0, hy1 + 12.2), "A4 · 1:1", fill="#FFFFFF", font=_font(False, 6.4), anchor="mm")

    # 3. Детали (основное размещение + sheet_copies)
    lw_part = max(2, int(round(1.25 * pt_to_px)))
    for part in project.get("parts", []):
        data = get_part_base_subpaths(project, part, base_dir=base_dir, cache=cache)
        sc = float(part.get("scale", 1.0))
        fill_hex = part.get("fill_hex") or "#FAF6F0"
        guides = compute_placement_guides_on_parent(project, part, base_dir=base_dir, cache=cache)
        tuck = part.get("tuck_line") or {}
        all_xf = []
        for pl in get_part_sheet_placements(part):
            fl = bool(pl["flip_x"])
            rot = float(pl["rotation_deg"])
            cx, cy = float(pl["x_mm"]), float(pl["y_mm"])
            local_scaled = transform_subpaths(data["subpaths"], scale=sc, flip_x=fl)
            xf_subs = transform_subpaths(local_scaled, rotation_deg=rot, tx=cx, ty=cy)
            all_xf.extend(xf_subs)

            for poly in sample_subpaths(xf_subs, steps_per_seg=14):
                draw.polygon([_px(px, py) for px, py in poly], fill=fill_hex, outline=PALETTE["ink"], width=lw_part)

            for g_subs in guides:
                g_xf = transform_subpaths(g_subs, rotation_deg=rot, tx=cx, ty=cy)
                for poly in sample_subpaths(g_xf, steps_per_seg=10):
                    _draw_dashed_poly(poly, PALETTE["guide"], 0.7)

            for emb in part.get("embroidery") or []:
                pts = [(float(q[0]) * (-1 if fl else 1), float(q[1])) for q in emb.get("points", [])]
                if len(pts) < 2:
                    continue
                rp = _rotate_points_around([(q[0], q[1]) for q in pts], rot, cx, cy)
                wpx = max(1, int(round(float(emb.get("width_pt", 1.2)) * pt_to_px)))
                if emb.get("dashed"):
                    for i in range(len(rp) - 1):
                        _draw_dashed_line(rp[i], rp[i + 1], emb.get("color", PALETTE["ink"]), float(emb.get("width_pt", 1.2)))
                else:
                    draw.line([_px(*q) for q in rp], fill=emb.get("color", PALETTE["ink"]), width=wpx, joint="curve")

            if tuck.get("enabled"):
                side = str(pl.get("tuck_side") or tuck.get("side") or "left")
                offset_mm = float(tuck.get("offset_mm") or 6.0)
                segs = compute_tuck_segments(local_scaled, side, offset_mm)
                for p_a, p_b in segs:
                    rp_a, rp_b = _rotate_points_around([p_a, p_b], rot, cx, cy)
                    _draw_dashed_line(rp_a, rp_b, PALETTE["guide"], 0.75)
                if segs:
                    p_mid = (
                        sum((sg[0][0] + sg[1][0]) * 0.5 for sg in segs) / len(segs),
                        sum((sg[0][1] + sg[1][1]) * 0.5 for sg in segs) / len(segs),
                    )
                    l_shift = {
                        "top": (0.0, -offset_mm / 2.0), "bottom": (0.0, offset_mm / 2.0),
                        "left": (-offset_mm / 2.0, 0.0), "right": (offset_mm / 2.0, 0.0),
                    }.get(side, (0.0, 0.0))
                    lx_pt = _rotate_points_around([(p_mid[0] + l_shift[0], p_mid[1] + l_shift[1])], rot, cx, cy)[0]
                    draw.text(_px(lx_pt[0], lx_pt[1]), tuck.get("label_ru") or f"{int(round(offset_mm))} мм",
                              fill=PALETTE["muted"], font=_font(False, 5.2), anchor="mm")

            for nt in part.get("notches") or []:
                na = _rotate_points_around([(float(nt["x1"]) * (-1 if fl else 1), float(nt["y1"]))], rot, cx, cy)[0]
                nb = _rotate_points_around([(float(nt["x2"]) * (-1 if fl else 1), float(nt["y2"]))], rot, cx, cy)[0]
                draw.line([_px(*na), _px(*nb)], fill="#8B623B", width=max(1, int(round(0.9 * pt_to_px))))
                if nt.get("label"):
                    draw.text(_px(nb[0], nb[1] + 2.6), str(nt["label"]), fill="#8B623B", font=_font(False, 5.4), anchor="mm")

        call = tuck.get("callout") if tuck.get("enabled") else None
        if call and call.get("text"):
            draw.text(_px(float(call["x_mm"]), float(call["y_mm"]) - 1.2), str(call["text"]),
                      fill=PALETTE["muted"], font=_font(False, 5.8), anchor="mm")

        bbox_mm = compute_bbox(all_xf, steps_per_seg=12)
        lbl = compute_part_label_info(project, part, bbox_mm)
        if lbl is not None:
            for i, line in enumerate(lbl["lines"]):
                f = _font(i == 0, (8.2 if lbl["inside"] else 7.6) if i == 0 else (7.0 if i == 1 else 6.4))
                col = PALETTE["ink"] if i <= 1 else PALETTE["muted"]
                draw.text(_px(lbl["cx_mm"], lbl["top_y_mm"] + i * 3.8 - 1.2), line, fill=col, font=f, anchor="mm")

    # 4. Контрольный квадрат 50 x 50 мм
    tx1, ty1, tx2, ty2 = TEST_SQUARE_RECT
    tcx = (tx1 + tx2) / 2.0
    draw.text(_px(tcx, ty1 - 6.0), "Проверка масштаба / Scale", fill=PALETTE["accent"], font=_font(True, 7.3), anchor="mm")
    draw.text(_px(tcx, ty1 - 2.8), "измерьте линейкой / measure with ruler", fill=PALETTE["muted"], font=_font(False, 6.0), anchor="mm")
    draw.rectangle([_px(tx1, ty1), _px(tx2, ty2)], fill="#FFFFFF", outline=PALETTE["ink"], width=lw_part)
    for step in range(1, 5):
        draw.line([_px(tx1 + step * 10.0, ty2), _px(tx1 + step * 10.0, ty2 - 2.5)], fill=PALETTE["accent"], width=max(1, lw_part // 2))
        draw.line([_px(tx1, ty2 - step * 10.0), _px(tx1 + 2.5, ty2 - step * 10.0)], fill=PALETTE["accent"], width=max(1, lw_part // 2))

    draw.text(_px(tcx, ty1 + 14.5), "5 × 5 см", fill=PALETTE["ink"], font=_font(True, 9.5), anchor="mm")
    draw.text(_px(tcx, ty1 + 20.5), "Контрольный квадрат", fill=PALETTE["ink"], font=_font(True, 7.2), anchor="mm")
    draw.text(_px(tcx, ty1 + 25.2), "Test Square (50×50 mm)", fill=PALETTE["muted"], font=_font(False, 6.7), anchor="mm")
    draw.text(_px(tcx, ty1 + 32.5), "Печать: «Реальный размер»", fill=PALETTE["muted"], font=_font(False, 6.1), anchor="mm")
    draw.text(_px(tcx, ty1 + 37.0), "Print at 100% / Actual Size", fill=PALETTE["muted"], font=_font(False, 6.1), anchor="mm")
    draw.text(_px(tcx, ty1 + 42.2), "≈ 1.97 × 1.97 in", fill=PALETTE["muted"], font=_font(False, 6.1), anchor="mm")

    # 5. Памятка / Quick Notes
    nx1, ny1, nx2, ny2 = NOTES_BOX
    draw.rounded_rectangle(
        [_px(nx1, ny1), _px(nx2, ny2)],
        radius=int(round(2.5 * s)),
        fill="#FFFFFF",
        outline=PALETTE["accent"],
        width=max(2, int(round(0.65 * pt_to_px))),
    )
    draw.text(_px(nx1 + 3.5, ny1 + 3.5), "Памятка / Quick Notes", fill=PALETTE["ink"], font=_font(True, 7.5))
    y_cur = ny1 + 12.0
    draw.line([_px(nx1 + 3.5, y_cur), _px(nx1 + 13.5, y_cur)], fill=PALETTE["ink"], width=lw_part)
    draw.text(_px(nx1 + 15.2, y_cur - 2.6), "Линия реза (без припусков)", fill=PALETTE["ink"], font=_font(False, 6.2))
    draw.text(_px(nx1 + 15.2, y_cur + 0.8), "Cut line (no seam allowance)", fill=PALETTE["muted"], font=_font(False, 5.8))

    y_cur += 10.2
    _draw_dashed_line((nx1 + 3.5, y_cur), (nx1 + 13.5, y_cur), PALETTE["guide"], 0.75)
    draw.text(_px(nx1 + 15.2, y_cur - 2.6), "Разметка глаз / втачивание", fill=PALETTE["ink"], font=_font(False, 6.0))
    draw.text(_px(nx1 + 15.2, y_cur + 0.8), "Eye guide / insert & tuck line", fill=PALETTE["muted"], font=_font(False, 5.8))

    y_cur += 7.5
    draw.text(_px(nx1 + 3.5, y_cur), "• Фетр 1–1.2 мм / Stiff felt 1–1.2 mm", fill=PALETTE["accent"], font=_font(True, 6.3))
    y_cur += 4.5
    for ln in _wrap_text(project.get("notes_ru") or "", 37)[:3]:
        draw.text(_px(nx1 + 3.5, y_cur), ln, fill=PALETTE["ink"], font=_font(False, 5.7))
        y_cur += 3.5
    for ln in _wrap_text(project.get("notes_en") or "", 39)[:3]:
        draw.text(_px(nx1 + 3.5, y_cur), ln, fill=PALETTE["muted"], font=_font(False, 5.7))
        y_cur += 3.4

    # 6. Мини-схема сборки
    ax1, ay1, ax2, ay2 = ASSEMBLY_BOX
    acx = (ax1 + ax2) / 2.0
    draw.rounded_rectangle(
        [_px(ax1, ay1), _px(ax2, ay2)],
        radius=int(round(2.5 * s)),
        fill="#FFFFFF",
        outline=PALETTE["accent"],
        width=max(2, int(round(0.65 * pt_to_px))),
    )
    draw.text(_px(acx, ay1 + 4.4), "Схема сборки / Assembly Guide", fill=PALETTE["ink"], font=_font(True, 7.1), anchor="mm")
    asm_data = _compute_assembly_render_items(project, base_dir, cache)
    lw_asm = max(1, int(round(0.75 * pt_to_px)))
    for kind_, obj_, subs_ in _assembly_draw_order(asm_data):
        if kind_ == "part":
            for poly in sample_subpaths(subs_, steps_per_seg=12):
                draw.polygon([_px(px, py) for px, py in poly], fill=obj_.get("fill_hex") or "#FAF6F0", outline=PALETTE["ink"], width=lw_asm)
        else:
            pp = [_px(px, py) for px, py in obj_["pts"]]
            w_ = max(1, int(round(obj_["width_pt"] * pt_to_px)))
            if obj_["closed"]:
                draw.polygon(pp, fill=obj_["fill"] or None, outline=obj_["stroke"] or None, width=w_)
            else:
                draw.line(pp, fill=obj_["stroke"], width=w_)
    rw_cm = asm_data["real_w_mm"] / 10.0
    rh_cm = asm_data["real_h_mm"] / 10.0
    draw.text(
        _px(acx, ay2 - 3.6),
        f"Готовая ≈ {rw_cm:.1f}×{rh_cm:.1f} см / ≈ {rw_cm:.1f}×{rh_cm:.1f} cm",
        fill=PALETTE["muted"],
        font=_font(False, 5.8),
        anchor="mm",
    )

    # 7. Подвал
    fx1, fy1, fx2, _ = FOOTER_BOX
    draw.text(_px(fx1, fy1 + 3.0), "CraftyNook Home  •  vika01083515559.github.io", fill=PALETTE["muted"], font=_font(True, 8.0), anchor="lm")
    draw.text(
        _px(fx2, fy1 + 3.0),
        f"Только для личного творчества / For personal use only  •  {pat_ver}",
        fill=PALETTE["muted"],
        font=_font(False, 7.3),
        anchor="rm",
    )

    out_im = im.resize((w_hi // 2, h_hi // 2), resample=Image.Resampling.LANCZOS)
    out_im.save(out_png, format="PNG")


# ============================================================================
# Основная точка входа build_pattern()
# ============================================================================

def build_pattern(
    project_path: str | Path,
    out_pdf: Optional[str | Path] = None,
    out_preview: Optional[str | Path] = None,
    strict: bool = False,
) -> Dict[str, Any]:
    proj_file = Path(project_path).resolve()
    if not proj_file.is_file():
        raise FileNotFoundError(f"Файл проекта не найден: {proj_file}")

    project = json.loads(proj_file.read_text(encoding="utf-8"))
    base_dir = proj_file.parent
    out_cfg = project.get("output") or {}

    if out_pdf is None:
        pdf_rel = Path(out_cfg.get("dir") or "patterns") / (out_cfg.get("pdf_name") or "felt-pattern-a4.pdf")
        pdf_path = (base_dir / pdf_rel).resolve()
    else:
        pdf_path = Path(out_pdf).resolve()

    if out_preview is None:
        preview_path = pdf_path.parent / (out_cfg.get("preview_name") or "preview.png")
    else:
        preview_path = Path(out_preview).resolve()

    cache: Dict[str, Dict[str, Any]] = {}
    validation = validate_layout(project, base_dir=base_dir, cache=cache)

    if strict and not validation["ok"]:
        msgs = "; ".join(it["message"] for it in validation["issues"] if it["severity"] == "error")
        raise ValueError(f"Проверка границ A4 не пройдена: {msgs}")

    _draw_pdf_document(project, pdf_path, base_dir=base_dir, cache=cache)
    _render_preview_png(project, preview_path, base_dir=base_dir, cache=cache)

    return {
        "pdf_path": str(pdf_path),
        "pdf_size_bytes": pdf_path.stat().st_size,
        "preview_path": str(preview_path),
        "preview_size_bytes": preview_path.stat().st_size,
        "validation": validation,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description=f"Сборка векторного PDF A4 (1:1) и preview.png по стандарту CraftyNook Home ({SKILL_VERSION})"
    )
    parser.add_argument("--project", required=True, help="Путь к project.json")
    parser.add_argument("--out-pdf", default=None, help="Путь сохранения выходного PDF")
    parser.add_argument("--out-preview", default=None, help="Путь сохранения preview.png")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Завершиться с ошибкой, если есть нарушения полей 12 мм или нахлёсты",
    )
    args = parser.parse_args()

    print(f"felt-pattern-maker {SKILL_VERSION} — сборка PDF A4 (1:1) из {args.project}...")
    try:
        res = build_pattern(
            project_path=args.project,
            out_pdf=args.out_pdf,
            out_preview=args.out_preview,
            strict=args.strict,
        )
    except Exception as exc:
        print(f"ОШИБКА: {exc}", file=sys.stderr)
        return 2

    val = res["validation"]
    print(f"PDF:     {res['pdf_path']} ({res['pdf_size_bytes']} байт)")
    print(f"Превью:  {res['preview_path']} ({res['preview_size_bytes']} байт)")
    print(f"Проверка: ошибок={val['error_count']}, предупреждений={val['warning_count']}")
    for iss in val["issues"]:
        tag = "ОШИБКА" if iss["severity"] == "error" else "ПРЕДУПРЕЖДЕНИЕ"
        print(f"  [{tag}] {iss['message']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
