#!/usr/bin/env python3
"""Generate 1:1 scale A4 PDF pattern for Felt Hearts Holding Hands (CraftyNook Home)."""

import math
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas


FONT_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def cubic_bezier(p0, p1, p2, p3, t):
    u = 1.0 - t
    x = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
    y = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
    return (x, y)


def build_heart_points(width_mm: float, height_mm: float, steps_per_seg: int = 80):
    """
    Build a plump, symmetrical heart polygon centered at x=0,
    with bottom tip at y=0 and top-most lobe peak at y=height_mm.
    """
    # Normalized right half (x >= 0, y in [0, 1])
    # Segment 1: top cleft (0, 0.78) -> right lobe peak/outer (0.50, 0.56)
    # Segment 2: right outer (0.50, 0.56) -> bottom tip (0, 0)
    s1 = (
        (0.0, 0.76),
        (0.14, 1.04),
        (0.50, 1.02),
        (0.50, 0.62),
    )
    s2 = (
        (0.50, 0.62),
        (0.50, 0.34),
        (0.24, 0.16),
        (0.0, 0.0),
    )

    right_half = []
    for i in range(steps_per_seg + 1):
        right_half.append(cubic_bezier(*s1, i / steps_per_seg))
    for i in range(1, steps_per_seg + 1):
        right_half.append(cubic_bezier(*s2, i / steps_per_seg))

    # Normalize exact bounding box to width=1.0, height=1.0
    max_x = max(p[0] for p in right_half)
    min_y = min(p[1] for p in right_half)
    max_y = max(p[1] for p in right_half)
    scale_x = (width_mm / 2.0) / max_x
    scale_y = height_mm / (max_y - min_y)

    right_scaled = [(p[0] * scale_x, (p[1] - min_y) * scale_y) for p in right_half]
    left_scaled = [(-p[0], p[1]) for p in reversed(right_scaled[1:-1])]
    return right_scaled + left_scaled


def inset_polygon_mm(pts, inset_mm: float):
    """Offset a closed CCW/CW polygon inward by inset_mm using vertex bisectors."""
    n = len(pts)
    # Ensure CCW orientation (signed area > 0)
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    if area < 0:
        pts = list(reversed(pts))

    inset_pts = []
    for i in range(n):
        p_prev = pts[(i - 1) % n]
        p_curr = pts[i]
        p_next = pts[(i + 1) % n]

        v1x, v1y = p_curr[0] - p_prev[0], p_curr[1] - p_prev[1]
        v2x, v2y = p_next[0] - p_curr[0], p_next[1] - p_curr[1]
        l1 = math.hypot(v1x, v1y) or 1e-9
        l2 = math.hypot(v2x, v2y) or 1e-9
        v1x, v1y = v1x / l1, v1y / l1
        v2x, v2y = v2x / l2, v2y / l2

        # Inward normals for CCW polygon: (-vy, vx)
        n1x, n1y = -v1y, v1x
        n2x, n2y = -v2y, v2x

        bx, by = n1x + n2x, n1y + n2y
        bl = math.hypot(bx, by)
        if bl < 1e-6:
            nx, ny = n1x, n1y
            dist = inset_mm
        else:
            bx, by = bx / bl, by / bl
            dot = max(0.75, bx * n1x + by * n1y)
            nx, ny = bx, by
            dist = inset_mm / dot

        inset_pts.append((p_curr[0] + nx * dist, p_curr[1] + ny * dist))
    return inset_pts


def draw_polygon_mm(c: canvas.Canvas, pts_mm, cx_pt: float, bottom_y_pt: float):
    path = c.beginPath()
    x0, y0 = pts_mm[0]
    path.moveTo(cx_pt + x0 * mm, bottom_y_pt + y0 * mm)
    for x, y in pts_mm[1:]:
        path.lineTo(cx_pt + x * mm, bottom_y_pt + y * mm)
    path.close()
    c.drawPath(path, stroke=1, fill=0)


def draw_heart(
    c: canvas.Canvas,
    cx_mm: float,
    bottom_y_mm: float,
    width_mm: float,
    height_mm: float,
    title: str,
    subtitle: str,
    arm_side: str = "right",
):
    outer = build_heart_points(width_mm, height_mm)
    inner = inset_polygon_mm(outer, 3.0)

    cx_pt = cx_mm * mm
    by_pt = bottom_y_mm * mm

    # Subtle fill & outer cut line
    c.saveState()
    c.setFillColor(colors.HexColor("#FBF8F3"))
    c.setStrokeColor(colors.HexColor("#2D2424"))
    c.setLineWidth(1.4)
    path = c.beginPath()
    path.moveTo(cx_pt + outer[0][0] * mm, by_pt + outer[0][1] * mm)
    for x, y in outer[1:]:
        path.lineTo(cx_pt + x * mm, by_pt + y * mm)
    path.close()
    c.drawPath(path, stroke=1, fill=1)

    # Inner dashed stitch line (3 mm inset)
    c.setStrokeColor(colors.HexColor("#6E5D55"))
    c.setLineWidth(0.9)
    c.setDash(3.5, 2.5)
    draw_polygon_mm(c, inner, cx_pt, by_pt)
    c.restoreState()

    # --- Placement guides inside heart (eyes, smile, arm) ---
    c.saveState()
    guide_color = colors.HexColor("#8B756B")
    c.setStrokeColor(guide_color)
    c.setFillColor(guide_color)
    c.setLineWidth(0.8)
    c.setDash(2.0, 1.8)

    # 1. Eyes (6 mm diameter circles)
    eye_dx = (13.5 if width_mm > 80 else 10.5) * mm
    eye_y = (bottom_y_mm + height_mm * 0.57) * mm
    eye_r = 3.0 * mm
    for sign in (-1, 1):
        ex = cx_pt + sign * eye_dx
        c.circle(ex, eye_y, eye_r, stroke=1, fill=0)
        # tiny center dot
        c.circle(ex, eye_y, 0.45 * mm, stroke=0, fill=1)

    # 2. Smile arc
    smile_w = (7.5 if width_mm > 80 else 6.0) * mm
    smile_y = (bottom_y_mm + height_mm * 0.49) * mm
    smile_dip = (5.0 if width_mm > 80 else 4.0) * mm
    c.setDash([])
    c.setLineWidth(1.0)
    sp = c.beginPath()
    sp.moveTo(cx_pt - smile_w, smile_y)
    sp.curveTo(
        cx_pt - smile_w * 0.45, smile_y - smile_dip,
        cx_pt + smile_w * 0.45, smile_y - smile_dip,
        cx_pt + smile_w, smile_y,
    )
    c.drawPath(sp, stroke=1, fill=0)

    # 3. Arm placement guide (capsule 25 x 10 mm)
    arm_w = 25.0 * mm
    arm_h = 10.0 * mm
    if arm_side == "right":
        arm_cx = cx_pt + width_mm * 0.17 * mm
        arm_cy = (bottom_y_mm + height_mm * 0.34) * mm
    else:
        arm_cx = cx_pt - width_mm * 0.15 * mm
        arm_cy = (bottom_y_mm + height_mm * 0.34) * mm

    c.setDash(2.2, 2.0)
    c.setLineWidth(0.8)
    c.roundRect(
        arm_cx - arm_w / 2.0,
        arm_cy - arm_h / 2.0,
        arm_w,
        arm_h,
        arm_h / 2.0,
        stroke=1,
        fill=0,
    )
    c.setFont("DejaVu", 6.3)
    c.drawCentredString(arm_cx, arm_cy - 1.5 * mm, "место ручки")
    c.restoreState()

    # Labels below heart
    w_cm = f"{width_mm / 10.0:.1f}".replace(".", ",")
    h_cm = f"{height_mm / 10.0:.1f}".replace(".", ",")
    label_y = (bottom_y_mm - 5.5) * mm
    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 9.2)
    c.drawCentredString(cx_pt, label_y, title)
    c.setFont("DejaVu", 7.8)
    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.drawCentredString(cx_pt, label_y - 4.3 * mm, f"{subtitle} • ~{w_cm} × {h_cm} см")


def draw_arm_capsule(c: canvas.Canvas, cx_mm: float, cy_mm: float, w_mm: float, h_mm: float, label: str):
    x = (cx_mm - w_mm / 2.0) * mm
    y = (cy_mm - h_mm / 2.0) * mm
    w = w_mm * mm
    h = h_mm * mm
    r = h / 2.0

    c.saveState()
    c.setFillColor(colors.HexColor("#FBF8F3"))
    c.setStrokeColor(colors.HexColor("#2D2424"))
    c.setLineWidth(1.3)
    c.roundRect(x, y, w, h, r, stroke=1, fill=1)

    # Inner stitch line (2 mm inset)
    inset = 2.0 * mm
    c.setStrokeColor(colors.HexColor("#6E5D55"))
    c.setLineWidth(0.8)
    c.setDash(2.5, 2.0)
    c.roundRect(x + inset, y + inset, w - 2 * inset, h - 2 * inset, (h - 2 * inset) / 2.0, stroke=1, fill=0)
    c.restoreState()

    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.setFont("DejaVu", 7.2)
    c.drawCentredString(cx_mm * mm, (cy_mm - h_mm / 2.0 - 4.2) * mm, label)


def draw_bow(c: canvas.Canvas, cx_mm: float, cy_mm: float, w_mm: float = 25.0, h_mm: float = 12.0):
    """Draw a symmetrical bow ~2.5 x 1.2 cm."""
    hw = (w_mm / 2.0) * mm
    hh = (h_mm / 2.0) * mm
    cx = cx_mm * mm
    cy = cy_mm * mm
    knot_r = 2.4 * mm

    c.saveState()
    c.setFillColor(colors.HexColor("#FBF8F3"))
    c.setStrokeColor(colors.HexColor("#2D2424"))
    c.setLineWidth(1.3)

    # Left & right wings
    for sign in (-1, 1):
        p = c.beginPath()
        p.moveTo(cx + sign * 1.5 * mm, cy + 1.2 * mm)
        p.curveTo(
            cx + sign * hw * 0.55, cy + hh * 1.15,
            cx + sign * hw, cy + hh * 0.95,
            cx + sign * hw, cy,
        )
        p.curveTo(
            cx + sign * hw, cy - hh * 0.95,
            cx + sign * hw * 0.55, cy - hh * 1.15,
            cx + sign * 1.5 * mm, cy - 1.2 * mm,
        )
        p.close()
        c.drawPath(p, stroke=1, fill=1)

    # Center knot
    c.roundRect(cx - knot_r, cy - knot_r * 1.15, 2 * knot_r, 2.3 * knot_r, 1.2 * mm, stroke=1, fill=1)
    c.restoreState()


def generate_pdf(out_path: Path):
    pdfmetrics.registerFont(TTFont("DejaVu", FONT_REGULAR))
    pdfmetrics.registerFont(TTFont("DejaVu-Bold", FONT_BOLD))

    page_w, page_h = A4  # 210mm x 297mm
    c = canvas.Canvas(str(out_path), pagesize=A4)
    c.setTitle("Выкройка: Парные сердечки из фетра (1:1 A4) — CraftyNook Home")
    c.setAuthor("CraftyNook Home")

    # Subtle outer frame
    c.saveState()
    c.setStrokeColor(colors.HexColor("#DDD3C7"))
    c.setLineWidth(0.8)
    c.rect(10 * mm, 10 * mm, 190 * mm, 277 * mm, stroke=1, fill=0)
    c.restoreState()

    # Header
    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 12.5)
    c.drawCentredString(105 * mm, 276 * mm, "ВЫКРОЙКА: ПАРНЫЕ СЕРДЕЧКИ ИЗ ФЕТРА (1:1 • Без припусков)")
    c.setFont("DejaVu", 8.5)
    c.setFillColor(colors.HexColor("#6E5D55"))
    c.drawCentredString(
        105 * mm,
        270 * mm,
        "Масштаб 1:1 для печати на листе A4 • Пунктир внутри — линия шва (3 мм) и ориентиры деталей",
    )

    # Divider line
    c.saveState()
    c.setStrokeColor(colors.HexColor("#E4DDD3"))
    c.setLineWidth(0.8)
    c.line(18 * mm, 265 * mm, 192 * mm, 265 * mm)
    c.restoreState()

    # 1. Big Heart (~9.5 x 8.5 cm) - left
    draw_heart(
        c,
        cx_mm=63.0,
        bottom_y_mm=169.0,
        width_mm=95.0,
        height_mm=85.0,
        title="БОЛЬШОЕ СЕРДЦЕ",
        subtitle="2 дет. (пыльно-розовый фетр)",
        arm_side="right",
    )

    # 2. Small Heart (~7.5 x 6.5 cm) - right
    draw_heart(
        c,
        cx_mm=152.0,
        bottom_y_mm=179.0,
        width_mm=75.0,
        height_mm=65.0,
        title="МАЛЕНЬКОЕ СЕРДЦЕ",
        subtitle="2 дет. (молочный фетр)",
        arm_side="left",
    )

    # Middle section divider
    c.saveState()
    c.setStrokeColor(colors.HexColor("#E4DDD3"))
    c.setLineWidth(0.6)
    c.setDash(2, 2)
    c.line(18 * mm, 148 * mm, 192 * mm, 148 * mm)
    c.restoreState()

    # 3. Arms (2 capsules ~2.5 x 1.0 cm)
    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 9.5)
    c.drawCentredString(54 * mm, 136 * mm, "РУЧКА")
    c.setFont("DejaVu", 8)
    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.drawCentredString(54 * mm, 131 * mm, "2 дет. (1 розовая, 1 молочная) • ~2,5 × 1 см")
    draw_arm_capsule(c, cx_mm=38.0, cy_mm=118.0, w_mm=25.0, h_mm=10.0, label="1 дет. (розовая)")
    draw_arm_capsule(c, cx_mm=70.0, cy_mm=118.0, w_mm=25.0, h_mm=10.0, label="1 дет. (молочная)")

    # 4. Bow (~2.5 x 1.2 cm)
    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 9.5)
    c.drawCentredString(114 * mm, 136 * mm, "БАНТИК")
    c.setFont("DejaVu", 8)
    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.drawCentredString(114 * mm, 131 * mm, "1 дет. • ~2,5 × 1,2 см")
    draw_bow(c, cx_mm=114.0, cy_mm=118.0, w_mm=25.0, h_mm=12.0)
    c.setFont("DejaVu", 7)
    c.drawCentredString(114 * mm, 107 * mm, "(или завязать из ленты)")

    # 5. Eyes (2 pairs of 6 mm circles)
    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 9.5)
    c.drawCentredString(166 * mm, 136 * mm, "ГЛАЗКИ")
    c.setFont("DejaVu", 8)
    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.drawCentredString(166 * mm, 131 * mm, "ориентир: 2 пары (Ø 6 мм)")

    eye_r = 3.0 * mm  # diameter = 6 mm
    c.saveState()
    c.setFillColor(colors.HexColor("#2D2424"))
    for pair_idx, y_eye in enumerate((121.0, 111.0)):
        c.circle(159 * mm, y_eye * mm, eye_r, stroke=0, fill=1)
        c.circle(173 * mm, y_eye * mm, eye_r, stroke=0, fill=1)
    c.restoreState()

    # 6. Test square 5 x 5 cm + print note
    sq_x = 132 * mm
    sq_y = 38 * mm
    sq_s = 50 * mm  # exact 5.0 x 5.0 cm
    c.saveState()
    c.setStrokeColor(colors.HexColor("#2D2424"))
    c.setLineWidth(1.2)
    c.setDash(4, 3)
    c.rect(sq_x, sq_y, sq_s, sq_s, stroke=1, fill=0)
    c.restoreState()

    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 8.2)
    c.drawCentredString(sq_x + sq_s / 2, sq_y + sq_s / 2 + 3.5 * mm, "Контрольный квадрат")
    c.drawCentredString(sq_x + sq_s / 2, sq_y + sq_s / 2 - 1.5 * mm, "5 × 5 см")
    c.setFont("DejaVu", 7.2)
    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.drawCentredString(sq_x + sq_s / 2, sq_y + sq_s / 2 - 7.0 * mm, "Test square 5 × 5 cm")

    # Left-side concise sewing & print reminder box
    c.saveState()
    c.setFillColor(colors.HexColor("#FAF6F0"))
    c.setStrokeColor(colors.HexColor("#DDD3C7"))
    c.setLineWidth(0.9)
    c.roundRect(18 * mm, 38 * mm, 106 * mm, 50 * mm, 3 * mm, stroke=1, fill=1)
    c.restoreState()

    c.setFillColor(colors.HexColor("#2D2424"))
    c.setFont("DejaVu-Bold", 8.8)
    c.drawString(23 * mm, 80 * mm, "Памятка по печати и раскрою:")
    c.setFont("DejaVu", 7.4)
    c.setFillColor(colors.HexColor("#4A3D3D"))
    notes = [
        "1. Печатайте в масштабе 100% (Реальный размер / Actual Size).",
        "2. Измерьте контрольный квадрат справа — ровно 5 × 5 см.",
        "3. Вырезайте детали строго по внешнему контуру без припусков.",
        "4. Сшивайте половинки обмёточным швом по лицевой стороне.",
        "5. Не набивайте слишком туго, чтобы сохранить ровный край.",
    ]
    for idx, line in enumerate(notes):
        c.drawString(23 * mm, (72 - idx * 6.8) * mm, line)

    # Footer
    c.saveState()
    c.setStrokeColor(colors.HexColor("#E4DDD3"))
    c.setLineWidth(0.8)
    c.line(18 * mm, 24 * mm, 192 * mm, 24 * mm)
    c.restoreState()

    c.setFillColor(colors.HexColor("#5C4E4E"))
    c.setFont("DejaVu", 8.5)
    c.drawCentredString(
        105 * mm,
        17 * mm,
        "Печать 100% (Реальный размер) • CraftyNook Home • vika01083515559.github.io",
    )

    c.showPage()
    c.save()


if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "patterns" / "felt-hearts-pair-a4.pdf"
    out.parent.mkdir(parents=True, exist_ok=True)
    generate_pdf(out)
    print(f"Generated: {out} ({out.stat().st_size} bytes)")
