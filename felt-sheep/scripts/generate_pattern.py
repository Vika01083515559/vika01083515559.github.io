#!/usr/bin/env python3
"""
Генератор точной векторной PDF-выкройки A4 (масштаб 1:1) плоской овечки из фетра.
Создаёт файл: patterns/felt-sheep-ornament-a4.pdf (1 лист A4 без склейки, v1.1.0).

Конструктивные размеры 6 деталей (масштаб 1:1, без припусков на швы):
  1. Туловище-облачко (100 × 93 мм) — 11 круглых фестонов, метки петельки и ножек (по 13.6 мм)
  2. Чёлочка (46 × 24 мм) — 8 пухлых кудряшек (3 сверху, 2 по бокам, 3 снизу)
  3. Мордочка (44 × 46 мм) — мягкий гармоничный овал (чуть шире в нижней трети),
     пунктиры глаз (13.0 × 16.0 мм, зазор 1.6 мм) и чистый Y-ротик без лишней дуги
  4. Ушки (27.5 × 13.6 мм) — каплевидная форма (узкое основание ~8.6 мм -> ~13.6 мм),
     вертикальный пунктир зоны подкладывания 6 мм от узкого края
  5. Ножки (13.6 × 24.0 мм) — стройная U-форма с горизонтальным пунктиром втачивания 8 мм от верха
  6. Глаза — 2 белых овала (13.0 × 16.0 мм) + 2 чёрных зрачка (8.0 × 9.0 мм)

Схема сборки строится строго из тех же функций и координат (в масштабе 0.38).
Запуск: python3 felt-sheep/scripts/generate_pattern.py
"""

import math
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(BASE_DIR, "patterns")
os.makedirs(OUT_DIR, exist_ok=True)
OUT_PDF = os.path.join(OUT_DIR, "felt-sheep-ornament-a4.pdf")

FONT_REGULAR_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
pdfmetrics.registerFont(TTFont("DejaVu", FONT_REGULAR_PATH))
pdfmetrics.registerFont(TTFont("DejaVuBold", FONT_BOLD_PATH))

PAGE_W, PAGE_H = A4  # 210 x 297 mm
PATTERN_VERSION = "v1.1.0"

# Общие конструктивные константы (используются и в деталях, и в схеме сборки)
BODY_W = 100.0
BODY_H = 93.0
BANGS_W = 46.0
BANGS_H = 24.0
FACE_W = 44.0
FACE_H = 46.0
EAR_LEN = 27.5
EAR_BASE_W = 8.6
EAR_MAX_W = 13.6
EAR_TUCK_MM = 6.0
LEG_W = 13.6
LEG_H = 24.0
LEG_INSERT_MM = 8.0
LEG_OFFSET_X = 13.5  # симметричное положение центров ножек относительно оси X туловища
EYE_W = 13.0
EYE_H = 16.0
EYE_GAP = 1.6  # зазор между белыми овалами глаз (1.5–2 мм)
EYE_CENTER_X = (EYE_W + EYE_GAP) / 2.0  # 7.3 мм от центра мордочки
EYE_CENTER_Y_ON_FACE = 2.5  # смещение центра глаз по Y на мордочке
PUPIL_W = 8.0
PUPIL_H = 9.0
MOUTH_Y_ON_FACE = -10.8  # центр Y-ротика на мордочке

# Тёплая палитра CraftyNook Home
COL_INK = colors.HexColor("#3B2F2F")
COL_MUTED = colors.HexColor("#6E5D53")
COL_ACCENT = colors.HexColor("#8B623B")
COL_ACCENT_SOFT = colors.HexColor("#F6EFE5")
COL_GRID = colors.HexColor("#EFE8DE")
COL_GRID_MAJOR = colors.HexColor("#E2D6C8")
COL_CREAM_FILL = colors.HexColor("#FAF6F0")
COL_CARAMEL_FILL = colors.HexColor("#F2E5D5")
COL_WHITE = colors.HexColor("#FFFFFF")
COL_PUPIL = colors.HexColor("#2B231D")
COL_GUIDE = colors.HexColor("#7C6858")
COL_PINK = colors.HexColor("#E8A5B8")


def draw_closed_polygon(c, pts_mm, cx_mm, cy_mm, fill=0, stroke=1):
    """Рисует замкнутый многоугольник по точкам (в мм) относительно центра (cx_mm, cy_mm)."""
    p = c.beginPath()
    x0, y0 = pts_mm[0]
    p.moveTo((cx_mm + x0) * mm, (cy_mm + y0) * mm)
    for x, y in pts_mm[1:]:
        p.lineTo((cx_mm + x) * mm, (cy_mm + y) * mm)
    p.close()
    c.drawPath(p, stroke=stroke, fill=fill)


def build_union_of_circles(circles, steps=720):
    """Внешняя огибающая объединения окружностей [(cx, cy, r), ...]."""
    pts = []
    for i in range(steps):
        theta = math.pi / 2.0 + 2.0 * math.pi * (i / steps)
        dx = math.cos(theta)
        dy = math.sin(theta)
        max_t = 0.0
        for cx, cy, r in circles:
            proj = cx * dx + cy * dy
            disc = proj * proj - (cx * cx + cy * cy - r * r)
            if disc >= 0.0:
                t = proj + math.sqrt(disc)
                if t > max_t:
                    max_t = t
        pts.append((max_t * dx, max_t * dy))
    return pts


def normalize_bbox(pts, target_w=None, target_h=None):
    """Центрирует контур по bbox и масштабирует точно к (target_w, target_h)."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    cx = (min_x + max_x) / 2.0
    cy = (min_y + max_y) / 2.0
    sx = (target_w / (max_x - min_x)) if target_w else 1.0
    sy = (target_h / (max_y - min_y)) if target_h else 1.0
    return [((x - cx) * sx, (y - cy) * sy) for x, y in pts]


def cubic_bezier(p0, p1, p2, p3, n=40):
    """Точки кубической кривой Безье (без конечной p3)."""
    pts = []
    for i in range(n):
        t = i / n
        mt = 1.0 - t
        x = (mt ** 3) * p0[0] + 3.0 * (mt ** 2) * t * p1[0] + 3.0 * mt * (t ** 2) * p2[0] + (t ** 3) * p3[0]
        y = (mt ** 3) * p0[1] + 3.0 * (mt ** 2) * t * p1[1] + 3.0 * mt * (t ** 2) * p2[1] + (t ** 3) * p3[1]
        pts.append((x, y))
    return pts


def rotate_pts(pts, deg):
    rad = math.radians(deg)
    ca, sa = math.cos(rad), math.sin(rad)
    return [(x * ca - y * sa, x * sa + y * ca) for x, y in pts]


# ============================================================================
# Геометрия 6 деталей выкройки (единая для листа 1:1 и схемы сборки)
# ============================================================================

def build_cloud_body():
    """1. Туловище-облачко (100 × 93 мм) — 11 круглых фестонов, чистый контур реза."""
    circles = [
        (0.0, 32.5, 14.4),
        (19.5, 27.5, 14.2),
        (-19.5, 27.5, 14.2),
        (32.5, 14.5, 14.4),
        (-32.5, 14.5, 14.4),
        (36.0, -3.5, 14.6),
        (-36.0, -3.5, 14.6),
        (26.8, -21.2, 14.6),
        (-26.8, -21.2, 14.6),
        (10.8, -31.8, 14.4),
        (-10.8, -31.8, 14.4),
        (0.0, 0.0, 35.0),
    ]
    return normalize_bbox(build_union_of_circles(circles, steps=720), target_w=BODY_W, target_h=BODY_H)


def build_bangs_cloud():
    """2. Чёлочка (46 × 24 мм) — 8 мягких кудряшек (3 сверху, 2 по бокам, 3 снизу)."""
    circles = [
        (0.0, 5.2, 6.8),
        (-10.2, 3.6, 6.2),
        (10.2, 3.6, 6.2),
        (-16.8, -0.4, 5.8),
        (16.8, -0.4, 5.8),
        (-9.8, -5.2, 6.0),
        (0.0, -5.8, 6.2),
        (9.8, -5.2, 6.0),
        (0.0, 0.0, 8.0),
    ]
    return normalize_bbox(build_union_of_circles(circles, steps=480), target_w=BANGS_W, target_h=BANGS_H)


def build_face():
    """
    3. Мордочка (44.0 × 46.0 мм) — мягкий гармоничный овал:
    плавно округлый сверху (без плоской крыши и углов) и слегка полнее в нижней трети (щёчки).
    """
    hw = FACE_W / 2.0
    hh = FACE_H / 2.0
    steps = 320
    pts = []
    for i in range(steps):
        ang = math.pi / 2.0 + 2.0 * math.pi * (i / steps)
        ca = math.cos(ang)
        sa = math.sin(ang)
        # Мягкий яйцеобразный овал: чуть стройнее вверху (0.91) и чуть полнее в нижней трети (1.03)
        width_mod = 1.0 - 0.08 * sa + 0.03 * math.sin((sa + 0.35) * math.pi)
        x = hw * ca * width_mod
        y = hh * sa
        pts.append((x, y))
    return normalize_bbox(pts, target_w=FACE_W, target_h=FACE_H)


def ear_half_width_at_t(t):
    """
    Профиль полуширины каплевидного ушка для t ∈ [0, 1] вдоль длины:
    t=0 — узкое основание крепления (ширина ~8.6 мм -> полуширина 4.3 мм),
    плавно расширяется до максимума на t≈0.68 (~13.6 мм -> полуширина 6.8 мм),
    и мягко закругляется к внешнему кончику (t=1).
    """
    r_tip = EAR_MAX_W / 2.0  # 6.8 мм — радиус округлого внешнего кончика
    x_tip_center = EAR_LEN - r_tip  # ~20.7 мм от левого края
    x = t * EAR_LEN
    if x <= x_tip_center:
        u = x / x_tip_center  # 0..1 от основания до центра окружности кончика
        # Гладкая S-кривая от EAR_BASE_W/2 до EAR_MAX_W/2
        smooth = 0.5 - 0.5 * math.cos(u * math.pi)
        return (EAR_BASE_W / 2.0) + (r_tip - EAR_BASE_W / 2.0) * smooth
    dx = x - x_tip_center
    val = max(0.0, r_tip * r_tip - dx * dx)
    return math.sqrt(val)


def build_ear():
    """
    4. Ушко каплевидной/лепестковой формы (27.5 × 13.6 мм):
    узкое ровное основание слева (x = -EAR_LEN/2, ширина ~8.6 мм),
    плавное расширение до ~13.6 мм и мягкий полукруглый внешний кончик справа (x = +EAR_LEN/2).
    """
    half_l = EAR_LEN / 2.0
    r_tip = EAR_MAX_W / 2.0
    x_tip_center = half_l - r_tip

    pts = []
    # Нижняя кривая от узкого основания слева до начала окружности кончика
    n_side = 44
    for i in range(n_side + 1):
        u = i / n_side
        x = -half_l + (x_tip_center - (-half_l)) * u
        smooth = 0.5 - 0.5 * math.cos(u * math.pi)
        hw = (EAR_BASE_W / 2.0) + (r_tip - EAR_BASE_W / 2.0) * smooth
        pts.append((x, -hw))

    # Мягкий полукруглый внешний кончик справа (от -pi/2 до +pi/2)
    n_tip = 72
    for i in range(1, n_tip):
        ang = -math.pi / 2.0 + math.pi * (i / n_tip)
        pts.append((x_tip_center + r_tip * math.cos(ang), r_tip * math.sin(ang)))

    # Верхняя кривая обратно к узкому основанию слева
    for i in range(n_side, -1, -1):
        u = i / n_side
        x = -half_l + (x_tip_center - (-half_l)) * u
        smooth = 0.5 - 0.5 * math.cos(u * math.pi)
        hw = (EAR_BASE_W / 2.0) + (r_tip - EAR_BASE_W / 2.0) * smooth
        pts.append((x, hw))

    return pts


def build_leg():
    """
    5. Ножка (13.6 × 24.0 мм): стройная аккуратная форма с ровным верхом
    (верхние 8 мм втачиваются в туловище) и мягко скруглённым полукруглым низом (16 мм видно).
    """
    hw = LEG_W / 2.0
    hh = LEG_H / 2.0
    r = hw  # радиус полукруга внизу (6.8 мм)
    y_join = -hh + r  # -12 + 6.8 = -5.2 мм

    pts = [
        (hw, hh),
        (hw, y_join),
    ]
    n_arc = 80
    for i in range(1, n_arc):
        ang = -math.pi * (i / n_arc)
        pts.append((r * math.cos(ang), y_join + r * math.sin(ang)))
    pts.append((-hw, y_join))
    pts.append((-hw, hh))
    return pts


def build_ellipse(rx_mm, ry_mm, steps=100):
    return [
        (rx_mm * math.cos(2.0 * math.pi * i / steps),
         ry_mm * math.sin(2.0 * math.pi * i / steps))
        for i in range(steps)
    ]


def draw_mouth_y(c, cx_mm, cy_mm, scale=1.0, line_width=1.05):
    """
    Единая функция отрисовки аккуратного Y-ротика (БЕЗ лишней нижней дуги):
    плавная маленькая галочка сверху + короткая вертикальная ножка вниз.
    Используется и на детали мордочки (scale=1.0), и на схеме сборки (scale=0.38).
    """
    c.saveState()
    c.setStrokeColor(COL_INK)
    c.setLineWidth(line_width)
    c.setLineCap(1)  # round caps
    c.setLineJoin(1)  # round join

    # Галочка (V-верх) и короткая вертикальная ножка вниз
    arm_x = 3.4 * scale
    arm_y = 2.6 * scale
    stem_y = 4.2 * scale
    c.line(cx_mm * mm, cy_mm * mm, (cx_mm - arm_x) * mm, (cy_mm + arm_y) * mm)
    c.line(cx_mm * mm, cy_mm * mm, (cx_mm + arm_x) * mm, (cy_mm + arm_y) * mm)
    c.line(cx_mm * mm, cy_mm * mm, cx_mm * mm, (cy_mm - stem_y) * mm)
    c.restoreState()


# ============================================================================
# Вспомогательные элементы листа A4
# ============================================================================

def draw_background_grid(c, left_mm=10, bottom_mm=16, right_mm=200, top_mm=266):
    """Лёгкая миллиметровая сетка с шагом 5 мм."""
    c.saveState()
    step = 5
    x = left_mm
    idx = 0
    while x <= right_mm + 0.01:
        c.setStrokeColor(COL_GRID_MAJOR if idx % 5 == 0 else COL_GRID)
        c.setLineWidth(0.45 if idx % 5 == 0 else 0.25)
        c.line(x * mm, bottom_mm * mm, x * mm, top_mm * mm)
        x += step
        idx += 1

    y = bottom_mm
    idx = 0
    while y <= top_mm + 0.01:
        c.setStrokeColor(COL_GRID_MAJOR if idx % 5 == 0 else COL_GRID)
        c.setLineWidth(0.45 if idx % 5 == 0 else 0.25)
        c.line(left_mm * mm, y * mm, right_mm * mm, y * mm)
        y += step
        idx += 1

    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.8)
    c.rect(left_mm * mm, bottom_mm * mm, (right_mm - left_mm) * mm, (top_mm - bottom_mm) * mm, stroke=1, fill=0)
    c.restoreState()


def draw_header_and_footer(c):
    """Шапка листа A4 и нижний колонтитул с версией v1.1.0."""
    c.saveState()
    c.setFillColor(COL_ACCENT_SOFT)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.7)
    c.roundRect(10 * mm, 268.5 * mm, 190 * mm, 20 * mm, 3 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 10.6)
    c.drawString(15 * mm, 281.5 * mm, "Овечка из фетра — выкройка  /  Felt Sheep Ornament Pattern")

    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 7.8)
    c.drawString(
        15 * mm,
        275.8 * mm,
        "1 лист A4 без склейки • Готовая игрушка ~10–11 см • Без припусков (вырезайте по сплошной линии)"
    )
    c.drawString(
        15 * mm,
        271.2 * mm,
        "1 A4 sheet, no taping • Finished size ~10–11 cm (4–4.3 in) • No seam allowance (cut on solid line)"
    )

    c.setFillColor(COL_ACCENT)
    c.roundRect(172 * mm, 272 * mm, 24 * mm, 13 * mm, 2.5 * mm, stroke=0, fill=1)
    c.setFillColor(COL_WHITE)
    c.setFont("DejaVuBold", 10.5)
    c.drawCentredString(184 * mm, 279.0 * mm, "100%")
    c.setFont("DejaVu", 6.5)
    c.drawCentredString(184 * mm, 274.2 * mm, "A4 · 1:1")

    c.setFillColor(COL_MUTED)
    c.setFont("DejaVuBold", 8.2)
    c.drawString(10 * mm, 9.5 * mm, "CraftyNook Home  •  vika01083515559.github.io")
    c.setFont("DejaVu", 7.4)
    c.drawRightString(
        200 * mm,
        9.5 * mm,
        f"Только для личного творчества / For personal use only  •  {PATTERN_VERSION}"
    )
    c.restoreState()


def draw_test_square(c, x_mm, y_mm):
    """Контрольный квадрат ровно 50 × 50 мм (5×5 см)."""
    c.saveState()
    size = 50.0
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 7.4)
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + size + 5.5) * mm, "Проверка масштаба / Scale")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.2)
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + size + 2.0) * mm, "измерьте линейкой / measure with ruler")

    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    c.rect(x_mm * mm, y_mm * mm, size * mm, size * mm, stroke=1, fill=1)

    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    for step in range(1, 5):
        c.line((x_mm + step * 10) * mm, y_mm * mm, (x_mm + step * 10) * mm, (y_mm + 2.5) * mm)
        c.line(x_mm * mm, (y_mm + step * 10) * mm, (x_mm + 2.5) * mm, (y_mm + step * 10) * mm)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 9.5)
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + 34.0) * mm, "5 × 5 см")
    c.setFont("DejaVuBold", 7.2)
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + 28.0) * mm, "Контрольный квадрат")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.8)
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + 23.2) * mm, "Test Square (50×50 mm)")
    c.setFont("DejaVu", 6.2)
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + 16.0) * mm, "Печать: «Реальный размер»")
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + 11.5) * mm, "Print at 100% / Actual Size")
    c.drawCentredString((x_mm + size / 2) * mm, (y_mm + 6.5) * mm, "≈ 1.97 × 1.97 in")
    c.restoreState()


def draw_assembly_mini_guide(c, cx_mm, cy_mm, scale=0.36):
    """
    Мини-схема сборки из ТЕХ ЖЕ САМЫХ функций и констант деталей в точном масштабе `scale`,
    так что форма мордочки, каплевидных ушек, стройных ножек, глаз и одиночного Y-ротика
    на 100% совпадает с деталями на листе.
    """
    c.saveState()
    box_w, box_h = 56.0, 60.0
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect((cx_mm - box_w / 2) * mm, (cy_mm - box_h / 2) * mm, box_w * mm, box_h * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.3)
    c.drawCentredString(cx_mm * mm, (cy_mm + box_h / 2 - 5.2) * mm, "Схема сборки / Assembly Guide")

    oy = cy_mm + 0.6

    # Петелька сверху (ровно на верхнем центральном фестоне)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(1.2)
    c.roundRect((cx_mm - 1.9) * mm, (oy + 15.2) * mm, 3.8 * mm, 8.2 * mm, 1.7 * mm, stroke=1, fill=0)

    # Ножки (точно LEG_W × LEG_H, верхние 8 мм спрятаны внутри туловища -> наружу 16 мм)
    # Низ туловища на x=±LEG_OFFSET_X находится примерно на y = -45.5 мм ->
    # верх ножки y_top = -45.5 + 8.0 = -37.5 мм -> центр ножки = -37.5 - LEG_H/2 = -49.5 мм
    leg_cy_1to1 = -49.5
    leg_pts = [(x * scale, y * scale) for x, y in build_leg()]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.7)
    draw_closed_polygon(c, leg_pts, cx_mm - LEG_OFFSET_X * scale, oy + leg_cy_1to1 * scale, fill=1, stroke=1)
    draw_closed_polygon(c, leg_pts, cx_mm + LEG_OFFSET_X * scale, oy + leg_cy_1to1 * scale, fill=1, stroke=1)

    # Туловище (11 фестонов)
    body_pts = [(x * scale, y * scale) for x, y in build_cloud_body()]
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.85)
    draw_closed_polygon(c, body_pts, cx_mm, oy, fill=1, stroke=1)

    # Каплевидные ушки — узкий край уходит на 6 мм под боковой край мордочки (x ≈ ±18 мм)
    ear_angle = -24.0
    ear_r_raw = rotate_pts(build_ear(), ear_angle)
    ear_r = [(x * scale, y * scale) for x, y in ear_r_raw]
    ear_l = [(-x, y) for x, y in ear_r]
    # Точка крепления узкого края (-EAR_LEN/2) заходит внутрь мордочки на ~6 мм -> центр ушка ≈ ±27.5 мм
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.7)
    draw_closed_polygon(c, ear_l, cx_mm - 27.5 * scale, oy + 7.5 * scale, fill=1, stroke=1)
    draw_closed_polygon(c, ear_r, cx_mm + 27.5 * scale, oy + 7.5 * scale, fill=1, stroke=1)

    # Мордочка (гармоничный овал 44 × 46 мм)
    face_oy_1to1 = -2.0
    face_pts = [(x * scale, y * scale) for x, y in build_face()]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.75)
    draw_closed_polygon(c, face_pts, cx_mm, oy + face_oy_1to1 * scale, fill=1, stroke=1)

    # Чёлочка (8 кудряшек, мягко перекрывает верх мордочки)
    bangs_pts = [(x * scale, y * scale) for x, y in build_bangs_cloud()]
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.75)
    draw_closed_polygon(c, bangs_pts, cx_mm, oy + 21.5 * scale, fill=1, stroke=1)

    # Глаза и зрачки (точно EYE_W × EYE_H с зазором EYE_GAP = 1.6 мм, координаты как на мордочке!)
    eye_pts = [(x * scale, y * scale) for x, y in build_ellipse(EYE_W / 2.0, EYE_H / 2.0)]
    pupil_pts = [(x * scale, y * scale) for x, y in build_ellipse(PUPIL_W / 2.0, PUPIL_H / 2.0)]
    eye_y_1to1 = face_oy_1to1 + EYE_CENTER_Y_ON_FACE
    for dx_1to1, p_shift in ((-EYE_CENTER_X, 0.8), (EYE_CENTER_X, -0.8)):
        ex = cx_mm + dx_1to1 * scale
        ey = oy + eye_y_1to1 * scale
        c.setFillColor(COL_WHITE)
        c.setStrokeColor(COL_INK)
        c.setLineWidth(0.55)
        draw_closed_polygon(c, eye_pts, ex, ey, fill=1, stroke=1)
        c.setFillColor(COL_PUPIL)
        draw_closed_polygon(c, pupil_pts, ex + p_shift * scale, ey - 0.9 * scale, fill=1, stroke=0)
        c.setFillColor(COL_WHITE)
        c.circle((ex + (p_shift - 1.2) * scale) * mm, (ey + 0.9 * scale) * mm, 0.45 * mm, stroke=0, fill=1)

    # Одиночный Y-ротик (та же функция и координата MOUTH_Y_ON_FACE, без лишней дуги!)
    draw_mouth_y(c, cx_mm, oy + (face_oy_1to1 + MOUTH_Y_ON_FACE) * scale, scale=scale, line_width=0.68)

    # Бантик у левого ушка
    c.setFillColor(COL_PINK)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.55)
    bx, by = cx_mm - 16.5 * scale, oy + 20.0 * scale
    bow_l = rotate_pts([(0, 0), (-11.0 * scale, 5.2 * scale), (-11.0 * scale, -5.2 * scale)], 22)
    bow_r = rotate_pts([(0, 0), (11.0 * scale, 5.2 * scale), (11.0 * scale, -5.2 * scale)], 22)
    draw_closed_polygon(c, bow_l, bx, by, fill=1, stroke=1)
    draw_closed_polygon(c, bow_r, bx, by, fill=1, stroke=1)
    c.circle(bx * mm, by * mm, 1.0 * mm, stroke=1, fill=1)

    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.2)
    c.drawCentredString(cx_mm * mm, (cy_mm - box_h / 2 + 3.2) * mm, "Готовая высота ≈ 10.9 см / Finished ≈ 10.9 cm")
    c.restoreState()


def generate_pdf():
    c = canvas.Canvas(OUT_PDF, pagesize=A4)
    c.setTitle("Овечка из фетра — выкройка PDF A4 (1:1) | CraftyNook Home")
    c.setAuthor("CraftyNook Home (vika01083515559.github.io)")
    c.setSubject("Бесплатная векторная выкройка плоской овечки из фетра, 1 лист A4, масштаб 1:1")

    draw_background_grid(c)
    draw_header_and_footer(c)

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 1: ТУЛОВИЩЕ-ОБЛАЧКО (100 × 93 мм) — чистый сплошной контур реза
    # Центр (68, 207) -> X: 18..118, Y: 160.5..253.5
    # ------------------------------------------------------------------------
    body_cx, body_cy = 68.0, 207.0
    body_pts = build_cloud_body()

    c.saveState()
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.35)
    draw_closed_polygon(c, body_pts, body_cx, body_cy, fill=1, stroke=1)

    # Метка петельки — точно на верхнем центральном фестоне
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.95)
    c.line((body_cx - 4.0) * mm, (body_cy + 46.0) * mm, (body_cx - 4.0) * mm, (body_cy + 49.0) * mm)
    c.line((body_cx + 4.0) * mm, (body_cy + 46.0) * mm, (body_cx + 4.0) * mm, (body_cy + 49.0) * mm)
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVu", 6.3)
    c.drawCentredString(body_cx * mm, (body_cy + 50.2) * mm, "петелька / loop")

    # Метки ножек — строго по ширине новых ножек (LEG_W = 13.6 мм каждая -> ±6.8 мм)
    half_leg = LEG_W / 2.0
    for lx in (-LEG_OFFSET_X, LEG_OFFSET_X):
        c.line((body_cx + lx - half_leg) * mm, (body_cy - 45.0) * mm, (body_cx + lx - half_leg) * mm, (body_cy - 48.2) * mm)
        c.line((body_cx + lx + half_leg) * mm, (body_cy - 45.0) * mm, (body_cx + lx + half_leg) * mm, (body_cy - 48.2) * mm)
    c.drawCentredString(body_cx * mm, (body_cy - 52.0) * mm, "ножки / legs (13.6 мм)")

    # Подпись внутри туловища
    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 9.5)
    c.drawCentredString(body_cx * mm, (body_cy + 6.5) * mm, "1. ТУЛОВИЩЕ / BODY")
    c.setFont("DejaVu", 7.8)
    c.drawCentredString(body_cx * mm, (body_cy + 0.5) * mm, "2 дет. — молочный фетр")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 7.3)
    c.drawCentredString(body_cx * mm, (body_cy - 4.8) * mm, "Cut 2 — cream felt")
    c.setFont("DejaVu", 6.6)
    c.drawCentredString(body_cx * mm, (body_cy - 11.0) * mm, "10.0 × 9.3 см • без припусков")
    c.restoreState()

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 2: ЧЁЛОЧКА (46 × 24 мм) — чистый сплошной контур реза
    # ------------------------------------------------------------------------
    bangs_cx, bangs_cy = 158.0, 241.0
    bangs_pts = build_bangs_cloud()

    c.saveState()
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    draw_closed_polygon(c, bangs_pts, bangs_cx, bangs_cy, fill=1, stroke=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(bangs_cx * mm, (bangs_cy - 17.2) * mm, "2. ЧЁЛОЧКА / BANGS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(bangs_cx * mm, (bangs_cy - 21.4) * mm, "1 дет. (молочный) / Cut 1 (cream)")
    c.restoreState()

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 3: МОРДОЧКА (44 × 46 мм, мягкий овал) — без внутреннего пунктира!
    # Пунктиры ТОЛЬКО для разметки глаз (точно 13.0 × 16.0 мм, зазор 1.6 мм)
    # + одиночный Y-ротик без лишней дуги
    # ------------------------------------------------------------------------
    face_cx, face_cy = 158.0, 184.5
    face_pts = build_face()

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    draw_closed_polygon(c, face_pts, face_cx, face_cy, fill=1, stroke=1)

    # Пунктирная разметка глаз — точные размеры деталей глаз (13.0 × 16.0 мм), зазор 1.6 мм
    c.setStrokeColor(COL_GUIDE)
    c.setLineWidth(0.65)
    c.setDash(2.2, 1.8)
    eye_guide_pts = build_ellipse(EYE_W / 2.0, EYE_H / 2.0)
    draw_closed_polygon(c, eye_guide_pts, face_cx - EYE_CENTER_X, face_cy + EYE_CENTER_Y_ON_FACE, fill=0, stroke=1)
    draw_closed_polygon(c, eye_guide_pts, face_cx + EYE_CENTER_X, face_cy + EYE_CENTER_Y_ON_FACE, fill=0, stroke=1)
    c.setDash()

    # Аккуратный одиночный Y-ротик (без нижней дуги!)
    draw_mouth_y(c, face_cx, face_cy + MOUTH_Y_ON_FACE, scale=1.0, line_width=1.1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(face_cx * mm, (face_cy - 28.0) * mm, "3. МОРДОЧКА / FACE")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(face_cx * mm, (face_cy - 32.2) * mm, "1 дет. (бежево-карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(face_cx * mm, (face_cy - 36.0) * mm, "Cut 1 (caramel-beige) • 4.4 × 4.6 см")
    c.restoreState()

    # ------------------------------------------------------------------------
    # СРЕДНИЙ РЯД: ДЕТАЛЬ 4 (УШКИ), ДЕТАЛЬ 5 (НОЖКИ), ДЕТАЛЬ 6 (ГЛАЗА)
    # ------------------------------------------------------------------------
    row_y = 123.5

    # --- 4. УШКИ (каплевидная форма 27.5 × 13.6 мм, пунктир 6 мм от узкого края) ---
    ear_cx = 44.5
    ear_pts_r = build_ear()
    ear_pts_l = [(-x, y) for x, y in ear_pts_r]
    ear_gap_half = 3.5  # зазор 7 мм между узкими основаниями пары
    ear_l_cx = ear_cx - ear_gap_half - EAR_LEN / 2.0
    ear_r_cx = ear_cx + ear_gap_half + EAR_LEN / 2.0
    ear_y = row_y + 2.0

    # Полувысота ушка ровно на расстоянии EAR_TUCK_MM (6 мм) от узкого края
    tuck_hw = ear_half_width_at_t(EAR_TUCK_MM / EAR_LEN)

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    draw_closed_polygon(c, ear_pts_l, ear_l_cx, ear_y, fill=1, stroke=1)
    draw_closed_polygon(c, ear_pts_r, ear_r_cx, ear_y, fill=1, stroke=1)

    # Вертикальные пунктирные линии зоны подкладывания 6 мм от узкого основания
    c.setStrokeColor(COL_GUIDE)
    c.setLineWidth(0.75)
    c.setDash(2.2, 1.8)
    # У левого ушка узкий край справа (+EAR_LEN/2) -> пунктир на 6 мм левее
    x_tuck_l = ear_l_cx + EAR_LEN / 2.0 - EAR_TUCK_MM
    c.line(x_tuck_l * mm, (ear_y - tuck_hw) * mm, x_tuck_l * mm, (ear_y + tuck_hw) * mm)
    # У правого ушка узкий край слева (-EAR_LEN/2) -> пунктир на 6 мм правее
    x_tuck_r = ear_r_cx - EAR_LEN / 2.0 + EAR_TUCK_MM
    c.line(x_tuck_r * mm, (ear_y - tuck_hw) * mm, x_tuck_r * mm, (ear_y + tuck_hw) * mm)
    c.setDash()

    # Мелкая подпись зоны подкладывания 6 мм
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 5.6)
    c.drawCentredString(ear_cx * mm, (ear_y + 8.5) * mm, "6 мм под мордочку / tuck 6 mm")

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(ear_cx * mm, (row_y - 15.0) * mm, "4. УШКИ / EARS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(ear_cx * mm, (row_y - 19.2) * mm, "2 или 4 дет. (карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(ear_cx * mm, (row_y - 23.2) * mm, "Cut 2 or 4 (caramel-beige)")
    c.restoreState()

    # --- 5. НОЖКИ (13.6 × 24.0 мм, горизонтальный пунктир втачивания 8 мм от верха) ---
    leg_cx = 105.5
    leg_pts = build_leg()
    leg_dx = 10.2  # зазор ~6.8 мм между ножками
    leg_y = row_y + 3.5
    y_insert = leg_y + LEG_H / 2.0 - LEG_INSERT_MM  # ровно 8 мм ниже верхнего края

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    draw_closed_polygon(c, leg_pts, leg_cx - leg_dx, leg_y, fill=1, stroke=1)
    draw_closed_polygon(c, leg_pts, leg_cx + leg_dx, leg_y, fill=1, stroke=1)

    # Горизонтальный пунктир линии втачивания (8 мм от верха)
    c.setStrokeColor(COL_GUIDE)
    c.setLineWidth(0.75)
    c.setDash(2.2, 1.8)
    for lx in (leg_cx - leg_dx, leg_cx + leg_dx):
        c.line((lx - LEG_W / 2.0) * mm, y_insert * mm, (lx + LEG_W / 2.0) * mm, y_insert * mm)
    c.setDash()

    # Компактные подписи зоны втачивания (8 мм) внутри верхней части ножек
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 5.2)
    c.drawCentredString((leg_cx - leg_dx) * mm, (y_insert + 3.0) * mm, "втачать")
    c.drawCentredString((leg_cx + leg_dx) * mm, (y_insert + 3.0) * mm, "insert")
    c.setFont("DejaVu", 5.4)
    c.drawCentredString(leg_cx * mm, (leg_y + LEG_H / 2.0 + 1.8) * mm, "8 мм в шов / 8 mm tuck")

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(leg_cx * mm, (row_y - 15.0) * mm, "5. НОЖКИ / LEGS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(leg_cx * mm, (row_y - 19.2) * mm, "4 дет. попарно (карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(leg_cx * mm, (row_y - 23.2) * mm, "Cut 4 in pairs (caramel-beige)")
    c.restoreState()

    # --- 6. ГЛАЗА (2 белых овала 13.0 × 16.0 мм + 2 чёрных зрачка 8.0 × 9.0 мм) ---
    eye_cx = 163.0
    white_eye_pts = build_ellipse(EYE_W / 2.0, EYE_H / 2.0)
    pupil_pts = build_ellipse(PUPIL_W / 2.0, PUPIL_H / 2.0)

    c.saveState()
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.2)
    draw_closed_polygon(c, white_eye_pts, eye_cx - 14.0, row_y + 3.0, fill=1, stroke=1)
    draw_closed_polygon(c, white_eye_pts, eye_cx + 1.5, row_y + 3.0, fill=1, stroke=1)

    c.setFillColor(COL_PUPIL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.9)
    draw_closed_polygon(c, pupil_pts, eye_cx + 16.5, row_y + 8.0, fill=1, stroke=1)
    draw_closed_polygon(c, pupil_pts, eye_cx + 16.5, row_y - 2.5, fill=1, stroke=1)
    c.setStrokeColor(COL_WHITE)
    c.setLineWidth(1.0)
    for py in (row_y + 9.3, row_y - 1.2):
        c.line((eye_cx + 15.0) * mm, py * mm, (eye_cx + 16.0) * mm, (py + 1.2) * mm)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(eye_cx * mm, (row_y - 15.0) * mm, "6. ГЛАЗА / EYES")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(eye_cx * mm, (row_y - 19.2) * mm, "2 белых овала + 2 чёрных зрачка")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(eye_cx * mm, (row_y - 23.2) * mm, "2 white ovals + 2 black pupils")
    c.restoreState()

    # ------------------------------------------------------------------------
    # НИЖНИЙ БЛОК: Контрольный квадрат 5×5 см + Памятка + Схема сборки
    # ------------------------------------------------------------------------
    draw_test_square(c, x_mm=16.0, y_mm=24.0)
    draw_assembly_mini_guide(c, cx_mm=166.0, cy_mm=54.0, scale=0.36)

    c.saveState()
    lx, ly, lw, lh = 72.0, 24.0, 62.0, 60.0
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect(lx * mm, ly * mm, lw * mm, lh * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.5)
    c.drawString((lx + 3.5) * mm, (ly + lh - 6.0) * mm, "Памятка / Quick Notes")

    # Легенда 1: сплошная линия реза
    y_cur = ly + lh - 12.0
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    c.line((lx + 3.5) * mm, y_cur * mm, (lx + 13.5) * mm, y_cur * mm)
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.3)
    c.drawString((lx + 15.5) * mm, (y_cur + 0.3) * mm, "Линия реза (без припусков)")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 5.9)
    c.drawString((lx + 15.5) * mm, (y_cur - 3.3) * mm, "Cut line (no seam allowance)")

    # Легенда 2: пунктир — ТОЛЬКО разметка глаз / линия втачивания
    y_cur -= 10.2
    c.setStrokeColor(COL_GUIDE)
    c.setLineWidth(0.75)
    c.setDash(2.2, 1.8)
    c.line((lx + 3.5) * mm, y_cur * mm, (lx + 13.5) * mm, y_cur * mm)
    c.setDash()
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.1)
    c.drawString((lx + 15.5) * mm, (y_cur + 0.3) * mm, "Разметка глаз / втачивание")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 5.9)
    c.drawString((lx + 15.5) * mm, (y_cur - 3.3) * mm, "Eye guide / insert & tuck line")

    y_cur -= 10.3
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 6.5)
    c.drawString((lx + 3.5) * mm, y_cur * mm, "• Фетр / Felt:")
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.2)
    c.drawString((lx + 3.5) * mm, (y_cur - 3.8) * mm, "  жёсткий 1–1.2 мм / stiff 1–1.2 mm")

    y_cur -= 9.5
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 6.5)
    c.drawString((lx + 3.5) * mm, y_cur * mm, "• Петелька / Loop:")
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.2)
    c.drawString((lx + 3.5) * mm, (y_cur - 3.8) * mm, "  лента 12–15 см / ribbon 12–15 cm")

    y_cur -= 9.5
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 6.5)
    c.drawString((lx + 3.5) * mm, y_cur * mm, "• Бантик / Bow:")
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.2)
    c.drawString((lx + 3.5) * mm, (y_cur - 3.8) * mm, "  розовая лента 1–1.5 см / pink ribbon")
    c.restoreState()

    c.showPage()
    c.save()
    print(f"PDF generated ({PATTERN_VERSION}): {OUT_PDF} ({os.path.getsize(OUT_PDF)} bytes)")


if __name__ == "__main__":
    generate_pdf()
