#!/usr/bin/env python3
"""
Генератор точной векторной PDF-выкройки A4 (масштаб 1:1) плоской овечки из фетра.
Создаёт файл: patterns/felt-sheep-ornament-a4.pdf (1 лист A4 без склейки, v1.0.1).
Все 6 деталей построены строго по пропорциям готовой игрушки на фото (~10.8 см в высоту):
  1. Туловище-облачко (~100 × 93 мм) — 11 круглых фестонов (макушка сверху, 2 фестона над ножками снизу)
  2. Чёлочка (~46 × 24 мм) — 8 мягких кудряшек (3 сверху, 2 по бокам, 3 снизу)
  3. Мордочка (~44 × 43 мм) — полого-скруглённый узкий верх и пухлые округлые щёчки внизу
  4. Ушки (~23 × 14 мм) — мягкий полуовал с ровным основанием и тупым полукруглым кончиком
  5. Ножки (~15.5 × 20.5 мм) — компактная пухлая U-форма (~15 мм видно под туловищем + ~5.5 мм в шов)
  6. Глаза — 2 белых овала (12.6 × 15.8 мм) + 2 чёрных зрачка (7.8 × 8.8 мм)

Без припусков на швы (для фетра 1–1.2 мм).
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
COL_STITCH_GUIDE = colors.HexColor("#8C7A6B")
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
    """
    Строит точную внешнюю огибающую (контур облачка) объединения окружностей
    [(cx, cy, r), ...] через лучевое пересечение от центра (0, 0).
    Каждый фестон получается идеально круглой плавной дугой без угловатых искажений.
    """
    pts = []
    for i in range(steps):
        theta = math.pi / 2.0 + 2.0 * math.pi * (i / steps)
        dx = math.cos(theta)
        dy = math.sin(theta)
        max_t = 0.0
        for cx, cy, r in circles:
            # Решаем |t*(dx,dy) - (cx,cy)|^2 = r^2
            proj = cx * dx + cy * dy
            disc = proj * proj - (cx * cx + cy * cy - r * r)
            if disc >= 0.0:
                t = proj + math.sqrt(disc)
                if t > max_t:
                    max_t = t
        pts.append((max_t * dx, max_t * dy))
    return pts


def normalize_bbox(pts, target_w=None, target_h=None):
    """Центрирует контур по bbox и при необходимости точно масштабирует к (target_w, target_h)."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    cx = (min_x + max_x) / 2.0
    cy = (min_y + max_y) / 2.0
    w = max_x - min_x
    h = max_y - min_y
    sx = (target_w / w) if target_w else 1.0
    sy = (target_h / h) if target_h else 1.0
    return [((x - cx) * sx, (y - cy) * sy) for x, y in pts]


# ============================================================================
# Геометрия 6 деталей выкройки (точные размеры в мм, масштаб 1:1)
# ============================================================================

def build_cloud_body(inset_mm=0.0):
    """
    1. Туловище-облачко (~100 × 93 мм) — точная огибающая 11 пухлых круглых фестонов:
    - 1 центральный верхний фестон (12 часов, под петельку)
    - симметричные пышные бока (как на фото и схеме)
    - 2 нижних фестона ровно над левой и правой ножками + мягкая впадинка по центру снизу.
    """
    # Симметричные пары (angle_deg от оси +X, где 90° — верх, -90° — низ) + центральный верхний
    # Задаём окружности (cx, cy, r) в мм до лёгкой нормализации
    circles = [
        # 12 часов (верх центр)
        (0.0, 32.5, 14.4),
        # Верхние плечики (1:15 и 10:45)
        (19.5, 27.5, 14.2),
        (-19.5, 27.5, 14.2),
        # Верхне-боковые кудряшки (2:20 и 9:40)
        (32.5, 14.5, 14.4),
        (-32.5, 14.5, 14.4),
        # Широкие боковые (3:05 и 8:55)
        (36.0, -3.5, 14.6),
        (-36.0, -3.5, 14.6),
        # Нижне-боковые (4:25 и 7:35)
        (26.8, -21.2, 14.6),
        (-26.8, -21.2, 14.6),
        # 2 нижних фестона ровно над ножками (5:25 и 6:35) — перекрываются даже с учётом inset
        (10.8, -31.8, 14.4),
        (-10.8, -31.8, 14.4),
        # Заполняющее ядро
        (0.0, 0.0, 35.0),
    ]
    base_circles = list(circles)
    if inset_mm != 0.0:
        circles = [(cx, cy, max(2.0, r - inset_mm)) for cx, cy, r in circles]
    pts = build_union_of_circles(circles, steps=720)
    # Точные габариты внешнего контура: 100 × 93 мм (внутренний шов пропорционально меньше)
    if inset_mm == 0.0:
        return normalize_bbox(pts, target_w=100.0, target_h=93.0)
    outer = build_union_of_circles(base_circles, steps=720)
    xs = [p[0] for p in outer]
    ys = [p[1] for p in outer]
    cx = (min(xs) + max(xs)) / 2.0
    cy = (min(ys) + max(ys)) / 2.0
    sx = 100.0 / (max(xs) - min(xs))
    sy = 93.0 / (max(ys) - min(ys))
    return [((x - cx) * sx, (y - cy) * sy) for x, y in pts]


def build_bangs_cloud(inset_mm=0.0):
    """
    2. Чёлочка (~46 × 24 мм) — точная огибающая 8 пухлых кудряшек (как на схеме):
    3 выраженных фестона сверху (центральный чуть выше), 2 мягких боковых,
    и 3 чётких круглых фестона снизу, которые накладываются на лоб мордочки.
    """
    base_circles = [
        # Верхний ряд (3 фестона)
        (0.0, 5.2, 6.8),
        (-10.2, 3.6, 6.2),
        (10.2, 3.6, 6.2),
        # Боковые (2 фестона)
        (-16.8, -0.4, 5.8),
        (16.8, -0.4, 5.8),
        # Нижний ряд (3 фестона над глазками)
        (-9.8, -5.2, 6.0),
        (0.0, -5.8, 6.2),
        (9.8, -5.2, 6.0),
        # Ядро
        (0.0, 0.0, 8.0),
    ]
    outer = build_union_of_circles(base_circles, steps=480)
    xs = [p[0] for p in outer]
    ys = [p[1] for p in outer]
    cx = (min(xs) + max(xs)) / 2.0
    cy = (min(ys) + max(ys)) / 2.0
    sx = 46.0 / (max(xs) - min(xs))
    sy = 24.0 / (max(ys) - min(ys))

    circles = [(x, y, max(1.5, r - inset_mm)) for x, y, r in base_circles]
    pts = build_union_of_circles(circles, steps=480)
    return [((x - cx) * sx, (y - cy) * sy) for x, y in pts]


def build_face(width_mm=44.0, height_mm=43.0, inset_mm=0.0, steps=260):
    """
    3. Мордочка (~44 × 43 мм) — точная форма с фото и схемы:
    полого-скруглённый более узкий верх (~34 мм, уходит слегка под чёлочку),
    плавно расширяющиеся бока к пухлым щёчкам в нижней половине (~44 мм)
    и мягкий широкий подбородок внизу.
    """
    # При inset_mm > 0 равномерно уменьшаем ширину и высоту на 2*inset_mm
    w = width_mm - 2.0 * inset_mm
    h = height_mm - 2.0 * inset_mm
    hw = w / 2.0
    hh = h / 2.0

    pts = []
    for i in range(steps):
        ang = math.pi / 2.0 + 2.0 * math.pi * (i / steps)
        ca = math.cos(ang)
        sa = math.sin(ang)
        sgn_x = 1.0 if ca >= 0 else -1.0
        sgn_y = 1.0 if sa >= 0 else -1.0

        if sa >= 0:
            # Верхняя часть: пологая дуга (squircle-верх) и сужение кверху (~0.77 от макс. ширины)
            u = abs(sa)
            taper = 1.0 - 0.22 * (u ** 1.15)
            x = sgn_x * hw * taper * (abs(ca) ** 0.72)
            y = hh * (u ** 0.76)
        else:
            # Нижняя часть: широкие мягкие щёчки (пик ширины при sa ≈ -0.25) и плавный округлый низ
            u = abs(sa)
            cheek = 1.0 + 0.03 * math.sin(u * math.pi)
            x = sgn_x * hw * cheek * (abs(ca) ** 0.86)
            y = sgn_y * hh * (u ** 0.90)
        pts.append((x, y))
    return normalize_bbox(pts, target_w=w, target_h=h)


def build_ear(length_mm=23.5, width_mm=14.2, inset_mm=0.0, steps=160):
    """
    4. Ушко (~23.5 × 14.2 мм) — точная мягкая форма с фото и схемы:
    прямой срез основания слева (x = -L/2), плавные слегка сходящиеся стороны
    и ШИРОКИЙ МЯГКИЙ ПОЛУКРУГЛЫЙ КОНЧИК справа (без острого угла!).
    """
    L = length_mm - 2.0 * inset_mm
    W = width_mm - 2.0 * inset_mm
    half_l = L / 2.0
    # Высота у основания чуть больше (~W/2), на полукруглом кончике радиус r_tip ≈ 0.43 * W
    r_base = W * 0.50
    r_tip = W * 0.43
    x_tip_center = half_l - r_tip  # центр полуокружности кончика

    # Точка сопряжения верхней касательной к окружности кончика
    pts = []
    # Прямое основание слева со слегка скруглёнными уголками (радиус 1.5 мм)
    pts.append((-half_l, -r_base * 0.96))
    # Нижняя сторона плавно переходит в полуокружность кончика
    n_side = 28
    for i in range(1, n_side + 1):
        t = i / n_side
        x = -half_l + (x_tip_center - (-half_l)) * t
        # Лёгкая приятная выпуклость к середине ушка
        y = -(r_base * (1.0 - t) + r_tip * t + 0.65 * math.sin(t * math.pi))
        pts.append((x, y))

    # Полуокружность мягкого тупого кончика (от -pi/2 до +pi/2)
    n_tip = 64
    for i in range(1, n_tip):
        ang = -math.pi / 2.0 + math.pi * (i / n_tip)
        x = x_tip_center + r_tip * math.cos(ang)
        y = r_tip * math.sin(ang)
        pts.append((x, y))

    # Верхняя сторона обратно к основанию
    for i in range(n_side, -1, -1):
        t = i / n_side
        x = -half_l + (x_tip_center - (-half_l)) * t
        y = (r_base * (1.0 - t) + r_tip * t + 0.65 * math.sin(t * math.pi))
        pts.append((x, y))

    return normalize_bbox(pts, target_w=L, target_h=W)


def build_leg(width_mm=15.6, height_mm=20.5, inset_mm=0.0, steps=100):
    """
    5. Ножка (~15.6 × 20.5 мм) — компактная пухлая U-форма (как на фото и схеме):
    ровный верхний край (~5.5 мм уходит в шов туловища), слегка округлённые бока
    и мягкое полукруглое копытце внизу (~15 мм видимой длины).
    """
    W = width_mm - 2.0 * inset_mm
    H = height_mm - 2.0 * inset_mm
    hw = W / 2.0
    hh = H / 2.0
    r = hw  # полукруглое основание
    y_join = -hh + r

    pts = []
    # Верх правый -> правый край вниз с едва заметным сужением кверху (как на схеме)
    pts.append((hw * 0.90, hh))
    n_side = 18
    for i in range(1, n_side + 1):
        t = i / n_side
        y = hh + (y_join - hh) * t
        x = hw * (0.90 + 0.10 * math.sin(t * math.pi / 2.0))
        pts.append((x, y))
    # Нижняя полуокружность
    for i in range(1, steps):
        ang = -math.pi * (i / steps)
        pts.append((r * math.cos(ang), y_join + r * math.sin(ang)))
    # Левый край вверх
    for i in range(n_side, -1, -1):
        t = i / n_side
        y = hh + (y_join - hh) * t
        x = -hw * (0.90 + 0.10 * math.sin(t * math.pi / 2.0))
        pts.append((x, y))
    return pts


def build_ellipse(rx_mm, ry_mm, steps=100):
    return [
        (rx_mm * math.cos(2.0 * math.pi * i / steps),
         ry_mm * math.sin(2.0 * math.pi * i / steps))
        for i in range(steps)
    ]


def rotate_pts(pts, deg):
    rad = math.radians(deg)
    c_a, s_a = math.cos(rad), math.sin(rad)
    return [(x * c_a - y * s_a, x * s_a + y * c_a) for x, y in pts]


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
    """Шапка листа A4 и нижний колонтитул."""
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
        "Только для личного творчества / For personal use only  •  v1.0.1"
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


def draw_assembly_mini_guide(c, cx_mm, cy_mm, scale=0.38):
    """
    Мини-схема сборки из ТЕХ ЖЕ САМЫХ 6 деталей в точном масштабе `scale`,
    подтверждающая 100% стыковку всех деталей как на фото hero.webp.
    """
    c.saveState()
    box_w, box_h = 56.0, 60.0
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect((cx_mm - box_w / 2) * mm, (cy_mm - box_h / 2) * mm, box_w * mm, box_h * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.3)
    c.drawCentredString(cx_mm * mm, (cy_mm + box_h / 2 - 5.5) * mm, "Схема сборки / Assembly Guide")

    oy = cy_mm - 2.0

    # Петелька сверху (ровно на верхнем центральном фестоне)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(1.2)
    c.roundRect((cx_mm - 2.0) * mm, (oy + 16.2) * mm, 4.0 * mm, 9.0 * mm, 1.8 * mm, stroke=1, fill=0)

    # Ножки (точно под 2 нижними фестонами туловища: x = ±13.5 мм в 1:1, y = -50.5 мм в 1:1)
    leg_pts = [(x * scale, y * scale) for x, y in build_leg()]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.7)
    draw_closed_polygon(c, leg_pts, cx_mm - 13.5 * scale, oy - 48.0 * scale, fill=1, stroke=1)
    draw_closed_polygon(c, leg_pts, cx_mm + 13.5 * scale, oy - 48.0 * scale, fill=1, stroke=1)

    # Туловище (11 фестонов)
    body_pts = [(x * scale, y * scale) for x, y in build_cloud_body()]
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.85)
    draw_closed_polygon(c, body_pts, cx_mm, oy, fill=1, stroke=1)

    # Ушки — мягкие округлые, лежат ВНУТРИ облачка по бокам верхней части мордочки (как на фото!)
    ear_r_raw = rotate_pts(build_ear(), -28.0)
    ear_r = [(x * scale, y * scale) for x, y in ear_r_raw]
    ear_l = [(-x, y) for x, y in ear_r]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.7)
    draw_closed_polygon(c, ear_l, cx_mm - 25.0 * scale, oy + 12.0 * scale, fill=1, stroke=1)
    draw_closed_polygon(c, ear_r, cx_mm + 25.0 * scale, oy + 12.0 * scale, fill=1, stroke=1)

    # Мордочка (грушевидно-округлая, чуть выше центра облачка, как на фото)
    face_pts = [(x * scale, y * scale) for x, y in build_face()]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.75)
    draw_closed_polygon(c, face_pts, cx_mm, oy + 1.5 * scale, fill=1, stroke=1)

    # Чёлочка (8 кудряшек, перекрывает верх мордочки, как на фото)
    bangs_pts = [(x * scale, y * scale) for x, y in build_bangs_cloud()]
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.75)
    draw_closed_polygon(c, bangs_pts, cx_mm, oy + 22.2 * scale, fill=1, stroke=1)

    # Глаза и зрачки (близко друг к другу, точный масштаб 12.6×15.8 мм и 7.8×8.8 мм)
    eye_pts = [(x * scale, y * scale) for x, y in build_ellipse(6.3, 7.9)]
    pupil_pts = [(x * scale, y * scale) for x, y in build_ellipse(3.9, 4.4)]
    for dx_1to1, p_shift in ((-7.4, 0.8), (7.4, -0.8)):
        ex = cx_mm + dx_1to1 * scale
        ey = oy + 5.2 * scale
        c.setFillColor(COL_WHITE)
        c.setStrokeColor(COL_INK)
        c.setLineWidth(0.55)
        draw_closed_polygon(c, eye_pts, ex, ey, fill=1, stroke=1)
        c.setFillColor(COL_PUPIL)
        draw_closed_polygon(c, pupil_pts, ex + p_shift * scale, ey - 0.8 * scale, fill=1, stroke=0)
        c.setFillColor(COL_WHITE)
        c.circle((ex + (p_shift - 1.2) * scale) * mm, (ey + 0.8 * scale) * mm, 0.45 * mm, stroke=0, fill=1)

    # Y-ротик
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.65)
    my = oy - 9.2 * scale
    c.line(cx_mm * mm, (my + 2.0 * scale) * mm, cx_mm * mm, (my - 3.2 * scale) * mm)
    c.line(cx_mm * mm, (my + 2.0 * scale) * mm, (cx_mm - 3.2 * scale) * mm, (my + 4.4 * scale) * mm)
    c.line(cx_mm * mm, (my + 2.0 * scale) * mm, (cx_mm + 3.2 * scale) * mm, (my + 4.4 * scale) * mm)
    p_smile = c.beginPath()
    p_smile.moveTo((cx_mm - 4.6 * scale) * mm, (my - 2.0 * scale) * mm)
    p_smile.curveTo(
        (cx_mm - 1.8 * scale) * mm, (my - 4.8 * scale) * mm,
        (cx_mm + 1.8 * scale) * mm, (my - 4.8 * scale) * mm,
        (cx_mm + 4.6 * scale) * mm, (my - 2.0 * scale) * mm
    )
    c.drawPath(p_smile, stroke=1, fill=0)

    # Бантик у левого ушка (как на фото, слегка под углом)
    c.setFillColor(COL_PINK)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.55)
    bx, by = cx_mm - 16.5 * scale, oy + 21.0 * scale
    bow_l = rotate_pts([(0, 0), (-11.0 * scale, 5.2 * scale), (-11.0 * scale, -5.2 * scale)], 22)
    bow_r = rotate_pts([(0, 0), (11.0 * scale, 5.2 * scale), (11.0 * scale, -5.2 * scale)], 22)
    draw_closed_polygon(c, bow_l, bx, by, fill=1, stroke=1)
    draw_closed_polygon(c, bow_r, bx, by, fill=1, stroke=1)
    c.circle(bx * mm, by * mm, 1.0 * mm, stroke=1, fill=1)

    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.2)
    c.drawCentredString(cx_mm * mm, (cy_mm - box_h / 2 + 3.2) * mm, "Готовая высота ≈ 10.8 см / Finished ≈ 10.8 cm")
    c.restoreState()


def generate_pdf():
    c = canvas.Canvas(OUT_PDF, pagesize=A4)
    c.setTitle("Овечка из фетра — выкройка PDF A4 (1:1) | CraftyNook Home")
    c.setAuthor("CraftyNook Home (vika01083515559.github.io)")
    c.setSubject("Бесплатная векторная выкройка плоской овечки из фетра, 1 лист A4, масштаб 1:1")

    draw_background_grid(c)
    draw_header_and_footer(c)

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 1: ТУЛОВИЩЕ-ОБЛАЧКО (100 × 93 мм, 11 круглых фестонов)
    # Центр (68, 207) -> X: 18..118, Y: 160.5..253.5
    # ------------------------------------------------------------------------
    body_cx, body_cy = 68.0, 207.0
    body_pts = build_cloud_body(inset_mm=0.0)
    body_inner = build_cloud_body(inset_mm=2.6)

    c.saveState()
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.35)
    draw_closed_polygon(c, body_pts, body_cx, body_cy, fill=1, stroke=1)

    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.65)
    c.setDash(3.2, 2.2)
    draw_closed_polygon(c, body_inner, body_cx, body_cy, fill=0, stroke=1)
    c.setDash()

    # Метка петельки — точно на верхнем центральном фестоне
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.9)
    c.line((body_cx - 4.0) * mm, (body_cy + 46.0) * mm, (body_cx - 4.0) * mm, (body_cy + 49.0) * mm)
    c.line((body_cx + 4.0) * mm, (body_cy + 46.0) * mm, (body_cx + 4.0) * mm, (body_cy + 49.0) * mm)
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVu", 6.3)
    c.drawCentredString(body_cx * mm, (body_cy + 50.2) * mm, "петелька / loop")

    # Метки ножек — точно под 2 нижними фестонами (x = ±13.5 мм)
    for lx in (-13.5, 13.5):
        c.line((body_cx + lx - 6.5) * mm, (body_cy - 45.2) * mm, (body_cx + lx - 6.5) * mm, (body_cy - 48.2) * mm)
        c.line((body_cx + lx + 6.5) * mm, (body_cy - 45.2) * mm, (body_cx + lx + 6.5) * mm, (body_cy - 48.2) * mm)
    c.drawCentredString(body_cx * mm, (body_cy - 52.0) * mm, "ножки / legs")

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
    # ДЕТАЛЬ 2: ЧЁЛОЧКА (46 × 24 мм, 8 пышных кудряшек)
    # ------------------------------------------------------------------------
    bangs_cx, bangs_cy = 158.0, 241.0
    bangs_pts = build_bangs_cloud(inset_mm=0.0)
    bangs_inner = build_bangs_cloud(inset_mm=1.8)

    c.saveState()
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    draw_closed_polygon(c, bangs_pts, bangs_cx, bangs_cy, fill=1, stroke=1)
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.6)
    c.setDash(2.6, 2.0)
    draw_closed_polygon(c, bangs_inner, bangs_cx, bangs_cy, fill=0, stroke=1)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(bangs_cx * mm, (bangs_cy - 17.5) * mm, "2. ЧЁЛОЧКА / BANGS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(bangs_cx * mm, (bangs_cy - 21.8) * mm, "1 дет. (молочный) / Cut 1 (cream)")
    c.restoreState()

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 3: МОРДОЧКА (44 × 43 мм, узкий пологий верх + пухлые щёчки)
    # ------------------------------------------------------------------------
    face_cx, face_cy = 158.0, 185.0
    face_pts = build_face(inset_mm=0.0)
    face_inner = build_face(inset_mm=2.4)

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    draw_closed_polygon(c, face_pts, face_cx, face_cy, fill=1, stroke=1)
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.6)
    c.setDash(2.8, 2.0)
    draw_closed_polygon(c, face_inner, face_cx, face_cy, fill=0, stroke=1)

    # Ориентир вышивки Y-ротика
    c.setDash()
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.0)
    my = face_cy - 10.5
    c.line(face_cx * mm, (my + 2.0) * mm, face_cx * mm, (my - 3.4) * mm)
    c.line(face_cx * mm, (my + 2.0) * mm, (face_cx - 3.5) * mm, (my + 4.5) * mm)
    c.line(face_cx * mm, (my + 2.0) * mm, (face_cx + 3.5) * mm, (my + 4.5) * mm)
    p_m = c.beginPath()
    p_m.moveTo((face_cx - 4.8) * mm, (my - 2.1) * mm)
    p_m.curveTo((face_cx - 1.8) * mm, (my - 4.8) * mm, (face_cx + 1.8) * mm, (my - 4.8) * mm, (face_cx + 4.8) * mm, (my - 2.1) * mm)
    c.drawPath(p_m, stroke=1, fill=0)

    # Пунктирные метки позиции глаз (точно 12.6 × 15.8 мм, близко друг к другу)
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.45)
    c.setDash(1.5, 1.5)
    c.ellipse((face_cx - 13.7) * mm, (face_cy - 3.6) * mm, (face_cx - 1.1) * mm, (face_cy + 12.2) * mm, stroke=1, fill=0)
    c.ellipse((face_cx + 1.1) * mm, (face_cy - 3.6) * mm, (face_cx + 13.7) * mm, (face_cy + 12.2) * mm, stroke=1, fill=0)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(face_cx * mm, (face_cy - 27.0) * mm, "3. МОРДОЧКА / FACE")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(face_cx * mm, (face_cy - 31.3) * mm, "1 дет. (бежево-карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(face_cx * mm, (face_cy - 35.3) * mm, "Cut 1 (caramel-beige felt)")
    c.restoreState()

    # ------------------------------------------------------------------------
    # СРЕДНИЙ РЯД: ДЕТАЛЬ 4 (УШКИ), ДЕТАЛЬ 5 (НОЖКИ), ДЕТАЛЬ 6 (ГЛАЗА)
    # ------------------------------------------------------------------------
    row_y = 124.0

    # --- 4. УШКИ (пара, мягкий округлый кончик, ровное основание) ---
    ear_cx = 42.0
    ear_pts_r = build_ear(inset_mm=0.0)
    ear_pts_l = [(-x, y) for x, y in ear_pts_r]
    ear_inner_r = build_ear(inset_mm=2.0)
    ear_inner_l = [(-x, y) for x, y in ear_inner_r]

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    draw_closed_polygon(c, ear_pts_l, ear_cx - 14.5, row_y + 2.0, fill=1, stroke=1)
    draw_closed_polygon(c, ear_pts_r, ear_cx + 14.5, row_y + 2.0, fill=1, stroke=1)

    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.55)
    c.setDash(2.4, 1.8)
    draw_closed_polygon(c, ear_inner_l, ear_cx - 14.5, row_y + 2.0, fill=0, stroke=1)
    draw_closed_polygon(c, ear_inner_r, ear_cx + 14.5, row_y + 2.0, fill=0, stroke=1)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(ear_cx * mm, (row_y - 12.0) * mm, "4. УШКИ / EARS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(ear_cx * mm, (row_y - 16.3) * mm, "2 или 4 дет. (карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(ear_cx * mm, (row_y - 20.3) * mm, "Cut 2 or 4 (caramel-beige)")
    c.restoreState()

    # --- 5. НОЖКИ (пара, компактная пухлая U-форма 15.6 × 20.5 мм) ---
    leg_cx = 104.0
    leg_pts = build_leg(inset_mm=0.0)
    leg_inner = build_leg(inset_mm=2.0)

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    draw_closed_polygon(c, leg_pts, leg_cx - 11.0, row_y + 2.5, fill=1, stroke=1)
    draw_closed_polygon(c, leg_pts, leg_cx + 11.0, row_y + 2.5, fill=1, stroke=1)

    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.55)
    c.setDash(2.4, 1.8)
    draw_closed_polygon(c, leg_inner, leg_cx - 11.0, row_y + 2.5, fill=0, stroke=1)
    draw_closed_polygon(c, leg_inner, leg_cx + 11.0, row_y + 2.5, fill=0, stroke=1)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(leg_cx * mm, (row_y - 12.0) * mm, "5. НОЖКИ / LEGS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(leg_cx * mm, (row_y - 16.3) * mm, "4 дет. попарно (карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(leg_cx * mm, (row_y - 20.3) * mm, "Cut 4 in pairs (caramel-beige)")
    c.restoreState()

    # --- 6. ГЛАЗА (2 белых овала 12.6×15.8 мм + 2 чёрных зрачка 7.8×8.8 мм) ---
    eye_cx = 162.0
    white_eye_pts = build_ellipse(rx_mm=6.3, ry_mm=7.9)
    pupil_pts = build_ellipse(rx_mm=3.9, ry_mm=4.4)

    c.saveState()
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.2)
    draw_closed_polygon(c, white_eye_pts, eye_cx - 13.5, row_y + 3.5, fill=1, stroke=1)
    draw_closed_polygon(c, white_eye_pts, eye_cx + 2.0, row_y + 3.5, fill=1, stroke=1)

    c.setFillColor(COL_PUPIL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.9)
    draw_closed_polygon(c, pupil_pts, eye_cx + 17.0, row_y + 8.5, fill=1, stroke=1)
    draw_closed_polygon(c, pupil_pts, eye_cx + 17.0, row_y - 2.0, fill=1, stroke=1)
    c.setStrokeColor(COL_WHITE)
    c.setLineWidth(1.0)
    for py in (row_y + 9.8, row_y - 0.7):
        c.line((eye_cx + 15.5) * mm, py * mm, (eye_cx + 16.5) * mm, (py + 1.2) * mm)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(eye_cx * mm, (row_y - 12.0) * mm, "6. ГЛАЗА / EYES")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(eye_cx * mm, (row_y - 16.3) * mm, "2 белых овала + 2 чёрных зрачка")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(eye_cx * mm, (row_y - 20.3) * mm, "2 white ovals + 2 black pupils")
    c.restoreState()

    # ------------------------------------------------------------------------
    # НИЖНИЙ БЛОК: Контрольный квадрат 5×5 см + Памятка + Схема сборки
    # ------------------------------------------------------------------------
    draw_test_square(c, x_mm=16.0, y_mm=24.0)
    draw_assembly_mini_guide(c, cx_mm=166.0, cy_mm=54.0, scale=0.38)

    c.saveState()
    lx, ly, lw, lh = 72.0, 24.0, 62.0, 60.0
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect(lx * mm, ly * mm, lw * mm, lh * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.5)
    c.drawString((lx + 3.5) * mm, (ly + lh - 6.0) * mm, "Памятка / Quick Notes")

    y_cur = ly + lh - 12.0
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    c.line((lx + 3.5) * mm, y_cur * mm, (lx + 13.5) * mm, y_cur * mm)
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.4)
    c.drawString((lx + 15.5) * mm, (y_cur + 0.3) * mm, "Линия реза (без припусков)")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.0)
    c.drawString((lx + 15.5) * mm, (y_cur - 3.3) * mm, "Cut line (no seam allowance)")

    y_cur -= 10.0
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.65)
    c.setDash(2.6, 1.8)
    c.line((lx + 3.5) * mm, y_cur * mm, (lx + 13.5) * mm, y_cur * mm)
    c.setDash()
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.4)
    c.drawString((lx + 15.5) * mm, (y_cur + 0.3) * mm, "Ориентир шва 2.5–3 мм")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.0)
    c.drawString((lx + 15.5) * mm, (y_cur - 3.3) * mm, "Blanket stitch guide")

    y_cur -= 10.5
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
    print(f"PDF generated: {OUT_PDF} ({os.path.getsize(OUT_PDF)} bytes)")


if __name__ == "__main__":
    generate_pdf()
