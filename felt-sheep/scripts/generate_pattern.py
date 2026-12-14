#!/usr/bin/env python3
"""
Генератор точной векторной PDF-выкройки A4 (масштаб 1:1) плоской овечки из фетра.
Создаёт файл: patterns/felt-sheep-ornament-a4.pdf (1 лист A4 без склейки, v1.0.0).
Готовая игрушка: ~10.5 см в высоту (туловище ~9.8×8.8 см + ножки).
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


def offset_closed_polygon(pts, offset_mm):
    """Смещает замкнутый контур внутрь (offset_mm < 0) или наружу (offset_mm > 0)."""
    # Вычисляем ориентацию (CCW > 0)
    area = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    sign = 1.0 if area > 0 else -1.0

    out = []
    for i in range(n):
        p_prev = pts[(i - 1) % n]
        p_next = pts[(i + 1) % n]
        tx = p_next[0] - p_prev[0]
        ty = p_next[1] - p_prev[1]
        tlen = math.hypot(tx, ty) or 1.0
        # Внешняя нормаль для CCW: (ty, -tx)
        nx = sign * (ty / tlen)
        ny = sign * (-tx / tlen)
        out.append((pts[i][0] + nx * offset_mm, pts[i][1] + ny * offset_mm))
    return out


# ============================================================================
# Геометрия 6 деталей выкройки (точные размеры в мм, масштаб 1:1)
# ============================================================================

def build_cloud_body(rx_mm=49.0, ry_mm=43.5, lobes=10, amp_mm=4.6, steps=420):
    """
    Симметричное туловище-облачко (как на фото):
    10 мягких округлых «кудряшек» с лёгким акцентом на макушку,
    ширина ~98 мм, высота ~88 мм.
    """
    pts = []
    for i in range(steps):
        # Начинаем с верха (pi/2) для идеальной вертикальной симметрии
        theta = math.pi / 2.0 + 2.0 * math.pi * (i / steps)
        # |cos(lobes/2 * (theta - pi/2))| даёт мягкие выпуклые дуги с аккуратными впадинками
        wave = abs(math.cos(0.5 * lobes * (theta - math.pi / 2.0))) ** 0.72
        r_mod = amp_mm * (wave - 0.35)
        # Слегка приплюснутая форма с чуть более широкими «боками»
        x = (rx_mm + r_mod) * math.cos(theta)
        y = (ry_mm + r_mod) * math.sin(theta)
        pts.append((x, y))
    return pts


def build_bangs_cloud(width_mm=45.0, height_mm=22.0, steps=240):
    """
    Пышная чёлочка-облачко (1 дет., молочный фетр):
    сверху плавно повторяет верх туловища, снизу 3–4 мягких фестона,
    перекрывающих верх мордочки.
    """
    rx = width_mm / 2.0
    ry = height_mm / 2.0
    pts = []
    for i in range(steps):
        theta = math.pi / 2.0 + 2.0 * math.pi * (i / steps)
        # 6 фестонов по периметру (3 вверху, 3 внизу)
        wave = abs(math.cos(3.0 * (theta - math.pi / 2.0))) ** 0.75
        amp = 2.4
        r_mod = amp * (wave - 0.30)
        x = (rx + r_mod * 1.05) * math.cos(theta)
        y = (ry + r_mod * 0.85) * math.sin(theta)
        pts.append((x, y))
    return pts


def build_face(width_mm=44.0, height_mm=42.0, steps=220):
    """
    Мордочка (1 дет., бежево-карамельный фетр):
    мягкий чуть зауженный кверху скруглённый овал-щит, как на фото и схеме.
    """
    hw = width_mm / 2.0
    hh = height_mm / 2.0
    pts = []
    for i in range(steps):
        ang = 2.0 * math.pi * (i / steps)
        ca = math.cos(ang)
        sa = math.sin(ang)
        # Сверху чуть уже (0.86), снизу полнее и мягко округло (1.03)
        taper = 1.0 - 0.11 * sa - 0.04 * (sa ** 2)
        if sa >= 0:
            # Верхняя дуга чуть более пологая (под чёлочку)
            x = hw * taper * (abs(ca) ** 0.82) * (1 if ca >= 0 else -1)
            y = hh * (abs(sa) ** 0.82)
        else:
            # Нижняя часть округлая и пухлая
            x = hw * taper * (abs(ca) ** 0.88) * (1 if ca >= 0 else -1)
            y = -hh * (abs(sa) ** 0.90)
        pts.append((x, y))
    return pts


def build_ear(length_mm=24.0, width_mm=14.5, steps=140):
    """
    Ушко (2 или 4 дет., бежево-карамельный фетр):
    мягкая каплевидная форма со слегка плоским основанием слева (x = -length/2)
    и закруглённым кончиком справа (x = +length/2).
    """
    pts = []
    half_l = length_mm / 2.0
    half_w = width_mm / 2.0
    # Основание слева (прямой срез со скруглением) -> верхняя дуга -> кончик -> нижняя дуга
    # Верхняя и нижняя дуги от t=0 (основание) до t=1 (кончик)
    top_pts = []
    bot_pts = []
    n_arc = steps // 2
    for i in range(n_arc + 1):
        t = i / n_arc
        # x от -half_l до +half_l
        x = -half_l + length_mm * math.sin(t * math.pi / 2.0)
        # профиль ширины: у основания ~0.68, максимум на t~0.42, плавно сходится к 0 на кончике
        w = half_w * math.cos(t * math.pi / 2.0) * (0.72 + 0.52 * math.sin(t * math.pi))
        if t == 1.0:
            w = 0.0
        top_pts.append((x, w))
        bot_pts.append((x, -w))
    # Собираем контур против часовой стрелки: низ (слева направо) + верх (справа налево)
    pts.extend(bot_pts)
    pts.extend(reversed(top_pts[:-1]))
    return pts


def build_leg(width_mm=16.5, height_mm=24.5, steps=120):
    """
    Ножка (4 дет. попарно, бежево-карамельный фетр):
    аккуратная U-образная форма с ровным верхним краем (для вшивания в туловище)
    и мягко закруглённым копытцем внизу.
    """
    hw = width_mm / 2.0
    hh = height_mm / 2.0
    r = hw  # радиус полукруга внизу
    y_straight_bot = -hh + r
    pts = []
    # Верхний правый угол -> правый край вниз -> нижняя полуокружность -> левый край вверх
    pts.append((hw * 0.94, hh))
    pts.append((hw, y_straight_bot))
    n_arc = steps
    for i in range(1, n_arc):
        ang = -math.pi * (i / n_arc)  # от 0 до -pi
        x = r * math.cos(ang)
        y = y_straight_bot + r * math.sin(ang)
        pts.append((x, y))
    pts.append((-hw, y_straight_bot))
    pts.append((-hw * 0.94, hh))
    return pts


def build_ellipse(rx_mm, ry_mm, steps=100):
    return [
        (rx_mm * math.cos(2.0 * math.pi * i / steps),
         ry_mm * math.sin(2.0 * math.pi * i / steps))
        for i in range(steps)
    ]


# ============================================================================
# Вспомогательные элементы листа A4
# ============================================================================

def draw_background_grid(c, left_mm=10, bottom_mm=16, right_mm=200, top_mm=266):
    """Лёгкая миллиметровая сетка с шагом 5 мм (как коврик для раскроя)."""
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

    # Внешняя тонкая рамка рабочей зоны
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.8)
    c.rect(left_mm * mm, bottom_mm * mm, (right_mm - left_mm) * mm, (top_mm - bottom_mm) * mm, stroke=1, fill=0)
    c.restoreState()


def draw_header_and_footer(c):
    """Шапка листа A4 и нижний колонтитул."""
    # Шапка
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

    # Бейдж 100% справа в шапке
    c.setFillColor(COL_ACCENT)
    c.roundRect(172 * mm, 272 * mm, 24 * mm, 13 * mm, 2.5 * mm, stroke=0, fill=1)
    c.setFillColor(COL_WHITE)
    c.setFont("DejaVuBold", 10.5)
    c.drawCentredString(184 * mm, 279.0 * mm, "100%")
    c.setFont("DejaVu", 6.5)
    c.drawCentredString(184 * mm, 274.2 * mm, "A4 · 1:1")

    # Нижний колонтитул
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVuBold", 8.2)
    c.drawString(10 * mm, 9.5 * mm, "CraftyNook Home  •  vika01083515559.github.io")
    c.setFont("DejaVu", 7.4)
    c.drawRightString(
        200 * mm,
        9.5 * mm,
        "Только для личного творчества / For personal use only  •  v1.0.0"
    )
    c.restoreState()


def draw_test_square(c, x_mm, y_mm):
    """Контрольный квадрат ровно 50 × 50 мм (5×5 см) с заголовком проверки масштаба."""
    c.saveState()
    size = 50.0
    # Надпись над квадратом, чтобы верхняя граница гармонировала с соседними блоками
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

    # Внутренние деления по 1 см вдоль левого и нижнего края
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    for step in range(1, 5):
        # нижний край
        c.line((x_mm + step * 10) * mm, y_mm * mm, (x_mm + step * 10) * mm, (y_mm + 2.5) * mm)
        # левый край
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


def draw_legend_box(c, x_mm, y_mm, w_mm, h_mm):
    """Легенда линий и краткая памятка раскроя."""
    c.saveState()
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect(x_mm * mm, y_mm * mm, w_mm * mm, h_mm * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.8)
    c.drawString((x_mm + 4) * mm, (y_mm + h_mm - 6.5) * mm, "Условные обозначения / Legend")

    # Сплошная линия — линия реза
    ly1 = y_mm + h_mm - 13.0
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    c.line((x_mm + 4) * mm, ly1 * mm, (x_mm + 18) * mm, ly1 * mm)
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.9)
    c.drawString((x_mm + 21) * mm, (ly1 - 1.0) * mm, "Линия реза (без припусков) / Cut line (no seam allowance)")

    # Пунктирная — ориентир обмёточного шва
    ly2 = y_mm + h_mm - 19.5
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.7)
    c.setDash(3, 2)
    c.line((x_mm + 4) * mm, ly2 * mm, (x_mm + 18) * mm, ly2 * mm)
    c.setDash()
    c.setFillColor(COL_MUTED)
    c.drawString((x_mm + 21) * mm, (ly2 - 1.0) * mm, "Ориентир шва 2.5–3 мм / Stitch guide (~2.5–3 mm)")

    # Рекомендация по фетру
    ly3 = y_mm + h_mm - 26.5
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 6.8)
    c.drawString((x_mm + 4) * mm, ly3 * mm, "Фетр / Felt:")
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.7)
    c.drawString((x_mm + 23) * mm, ly3 * mm, "жёсткий 1–1.2 мм (корейский/испанский) / stiff 1–1.2 mm")

    ly4 = y_mm + h_mm - 32.0
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 6.8)
    c.drawString((x_mm + 4) * mm, ly4 * mm, "Петелька / Loop:")
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.7)
    c.drawString((x_mm + 31) * mm, ly4 * mm, "лента 12–15 см / ribbon 12–15 cm (5–6 in)")

    ly5 = y_mm + h_mm - 37.5
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 6.8)
    c.drawString((x_mm + 4) * mm, ly5 * mm, "Бантик / Bow:")
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 6.7)
    c.drawString((x_mm + 27) * mm, ly5 * mm, "розовая лента 1–1.5 см / pink grosgrain ribbon")
    c.restoreState()


def draw_assembly_mini_guide(c, cx_mm, cy_mm, scale=0.40):
    """Мини-схема сборки игрушки (масштаб 40%) для наглядного расположения всех деталей."""
    c.saveState()
    # Рамка блока мини-схемы
    box_w, box_h = 56.0, 60.0
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect((cx_mm - box_w / 2) * mm, (cy_mm - box_h / 2) * mm, box_w * mm, box_h * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.3)
    c.drawCentredString(cx_mm * mm, (cy_mm + box_h / 2 - 5.5) * mm, "Схема сборки / Assembly Guide")

    oy = cy_mm - 2.0

    # Петелька сверху
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(1.2)
    c.roundRect((cx_mm - 2.2) * mm, (oy + 15.5) * mm, 4.4 * mm, 9.5 * mm, 2.0 * mm, stroke=1, fill=0)

    # Ножки (под туловищем)
    leg_pts = [(x * scale, y * scale) for x, y in build_leg()]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.7)
    draw_closed_polygon(c, leg_pts, cx_mm - 6.5, oy - 17.5, fill=1, stroke=1)
    draw_closed_polygon(c, leg_pts, cx_mm + 6.5, oy - 17.5, fill=1, stroke=1)

    # Туловище
    body_pts = [(x * scale, y * scale) for x, y in build_cloud_body()]
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.85)
    draw_closed_polygon(c, body_pts, cx_mm, oy, fill=1, stroke=1)

    # Ушки
    ear_r = build_ear()
    # Повернуть правое ухо слегка вниз (-22°), левое зеркально
    ang_r = math.radians(-22)
    rot_r = [((x * math.cos(ang_r) - y * math.sin(ang_r)) * scale,
              (x * math.sin(ang_r) + y * math.cos(ang_r)) * scale) for x, y in ear_r]
    rot_l = [(-x, y) for x, y in rot_r]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.7)
    draw_closed_polygon(c, rot_l, cx_mm - 12.2, oy + 3.2, fill=1, stroke=1)
    draw_closed_polygon(c, rot_r, cx_mm + 12.2, oy + 3.2, fill=1, stroke=1)

    # Мордочка
    face_pts = [(x * scale, y * scale) for x, y in build_face()]
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.75)
    draw_closed_polygon(c, face_pts, cx_mm, oy - 0.5, fill=1, stroke=1)

    # Чёлочка слегка внахлёст сверху
    bangs_pts = [(x * scale, y * scale) for x, y in build_bangs_cloud()]
    c.setFillColor(COL_CREAM_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.75)
    draw_closed_polygon(c, bangs_pts, cx_mm, oy + 9.2, fill=1, stroke=1)

    # Глаза и зрачки
    eye_pts = [(x * scale, y * scale) for x, y in build_ellipse(6.8, 8.8)]
    pupil_pts = [(x * scale, y * scale) for x, y in build_ellipse(4.1, 5.1)]
    for dx in (-3.2, 3.2):
        c.setFillColor(COL_WHITE)
        c.setStrokeColor(COL_INK)
        c.setLineWidth(0.6)
        draw_closed_polygon(c, eye_pts, cx_mm + dx, oy + 1.0, fill=1, stroke=1)
        c.setFillColor(COL_PUPIL)
        draw_closed_polygon(c, pupil_pts, cx_mm + dx + 0.4, oy + 0.6, fill=1, stroke=0)
        # Блик
        c.setFillColor(COL_WHITE)
        c.circle((cx_mm + dx - 0.3) * mm, (oy + 1.5) * mm, 0.55 * mm, stroke=0, fill=1)

    # Y-ротик
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.65)
    c.line(cx_mm * mm, (oy - 3.6) * mm, cx_mm * mm, (oy - 5.5) * mm)
    c.line(cx_mm * mm, (oy - 3.6) * mm, (cx_mm - 1.4) * mm, (oy - 2.6) * mm)
    c.line(cx_mm * mm, (oy - 3.6) * mm, (cx_mm + 1.4) * mm, (oy - 2.6) * mm)
    p_smile = c.beginPath()
    p_smile.moveTo((cx_mm - 2.0) * mm, (oy - 5.1) * mm)
    p_smile.curveTo((cx_mm - 0.8) * mm, (oy - 6.2) * mm, (cx_mm + 0.8) * mm, (oy - 6.2) * mm, (cx_mm + 2.0) * mm, (oy - 5.1) * mm)
    c.drawPath(p_smile, stroke=1, fill=0)

    # Бантик у левого ушка
    c.setFillColor(COL_PINK)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.55)
    bx, by = cx_mm - 7.5, oy + 9.2
    p_bow = c.beginPath()
    p_bow.moveTo(bx * mm, by * mm)
    p_bow.lineTo((bx - 4.0) * mm, (by + 2.0) * mm)
    p_bow.lineTo((bx - 4.0) * mm, (by - 2.0) * mm)
    p_bow.close()
    p_bow.moveTo(bx * mm, by * mm)
    p_bow.lineTo((bx + 4.0) * mm, (by + 2.0) * mm)
    p_bow.lineTo((bx + 4.0) * mm, (by - 2.0) * mm)
    p_bow.close()
    c.drawPath(p_bow, stroke=1, fill=1)
    c.circle(bx * mm, by * mm, 1.1 * mm, stroke=1, fill=1)

    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 6.2)
    c.drawCentredString(cx_mm * mm, (cy_mm - box_h / 2 + 3.2) * mm, "Готовая высота ≈ 10.5 см / Finished ≈ 10.5 cm")
    c.restoreState()


def generate_pdf():
    c = canvas.Canvas(OUT_PDF, pagesize=A4)
    c.setTitle("Овечка из фетра — выкройка PDF A4 (1:1) | CraftyNook Home")
    c.setAuthor("CraftyNook Home (vika01083515559.github.io)")
    c.setSubject("Бесплатная векторная выкройка плоской овечки из фетра, 1 лист A4, масштаб 1:1")

    # 1. Фон-сетка и шапка/футер
    draw_background_grid(c)
    draw_header_and_footer(c)

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 1: ТУЛОВИЩЕ-ОБЛАЧКО (верхняя левая часть листа)
    # Центр (68, 208), размер ~98 × 88 мм -> X: 19..117, Y: 164..252
    # ------------------------------------------------------------------------
    body_cx, body_cy = 68.0, 208.0
    body_pts = build_cloud_body(rx_mm=49.0, ry_mm=43.5, lobes=10, amp_mm=4.6)
    body_inner = offset_closed_polygon(body_pts, -2.6)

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

    # Метки вшивания петельки (верх) и ножек (низ)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.9)
    # Петелька сверху
    c.line((body_cx - 4) * mm, (body_cy + 45.2) * mm, (body_cx - 4) * mm, (body_cy + 48.2) * mm)
    c.line((body_cx + 4) * mm, (body_cy + 45.2) * mm, (body_cx + 4) * mm, (body_cy + 48.2) * mm)
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVu", 6.3)
    c.drawCentredString(body_cx * mm, (body_cy + 49.5) * mm, "петелька / loop")

    # Метки ножек снизу (ровно по месту вшивания пары ножек)
    for lx in (-15.0, 15.0):
        c.line((body_cx + lx - 6.5) * mm, (body_cy - 39.2) * mm, (body_cx + lx - 6.5) * mm, (body_cy - 42.6) * mm)
        c.line((body_cx + lx + 6.5) * mm, (body_cy - 39.2) * mm, (body_cx + lx + 6.5) * mm, (body_cy - 42.6) * mm)
    c.drawCentredString(body_cx * mm, (body_cy - 49.0) * mm, "ножки / legs")

    # Подпись внутри детали 1
    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 9.5)
    c.drawCentredString(body_cx * mm, (body_cy + 6.5) * mm, "1. ТУЛОВИЩЕ / BODY")
    c.setFont("DejaVu", 7.8)
    c.drawCentredString(body_cx * mm, (body_cy + 0.5) * mm, "2 дет. — молочный фетр")
    c.setFillColor(COL_MUTED)
    c.setFont("DejaVu", 7.3)
    c.drawCentredString(body_cx * mm, (body_cy - 4.8) * mm, "Cut 2 — cream felt")
    c.setFont("DejaVu", 6.6)
    c.drawCentredString(body_cx * mm, (body_cy - 11.0) * mm, "~9.8 × 8.8 см • без припусков")
    c.restoreState()

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 2: ЧЁЛОЧКА (справа сверху, X ~158, Y ~241)
    # ------------------------------------------------------------------------
    bangs_cx, bangs_cy = 158.0, 240.0
    bangs_pts = build_bangs_cloud(width_mm=46.0, height_mm=22.0)
    bangs_inner = offset_closed_polygon(bangs_pts, -2.2)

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
    c.drawCentredString(bangs_cx * mm, (bangs_cy - 16.5) * mm, "2. ЧЁЛОЧКА / BANGS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(bangs_cx * mm, (bangs_cy - 20.8) * mm, "1 дет. (молочный) / Cut 1 (cream)")
    c.restoreState()

    # ------------------------------------------------------------------------
    # ДЕТАЛЬ 3: МОРДОЧКА (справа под чёлочкой, X ~158, Y ~186)
    # ------------------------------------------------------------------------
    face_cx, face_cy = 158.0, 186.0
    face_pts = build_face(width_mm=44.0, height_mm=42.0)
    face_inner = offset_closed_polygon(face_pts, -2.4)

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    draw_closed_polygon(c, face_pts, face_cx, face_cy, fill=1, stroke=1)
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.6)
    c.setDash(2.8, 2.0)
    draw_closed_polygon(c, face_inner, face_cx, face_cy, fill=0, stroke=1)

    # Ориентир вышивки Y-ротика (внизу мордочки)
    c.setDash()
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.0)
    my = face_cy - 9.5
    c.line(face_cx * mm, (my + 2.2) * mm, face_cx * mm, (my - 3.6) * mm)
    c.line(face_cx * mm, (my + 2.2) * mm, (face_cx - 3.8) * mm, (my + 4.8) * mm)
    c.line(face_cx * mm, (my + 2.2) * mm, (face_cx + 3.8) * mm, (my + 4.8) * mm)
    p_m = c.beginPath()
    p_m.moveTo((face_cx - 5.2) * mm, (my - 2.3) * mm)
    p_m.curveTo((face_cx - 2.0) * mm, (my - 5.2) * mm, (face_cx + 2.0) * mm, (my - 5.2) * mm, (face_cx + 5.2) * mm, (my - 2.3) * mm)
    c.drawPath(p_m, stroke=1, fill=0)

    # Тонкие пунктирные метки позиции глаз на мордочке (близко друг к другу, с отступом от верха)
    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.45)
    c.setDash(1.5, 1.5)
    c.ellipse((face_cx - 14.0) * mm, (face_cy - 4.0) * mm, (face_cx - 0.6) * mm, (face_cy + 12.6) * mm, stroke=1, fill=0)
    c.ellipse((face_cx + 0.6) * mm, (face_cy - 4.0) * mm, (face_cx + 14.0) * mm, (face_cy + 12.6) * mm, stroke=1, fill=0)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(face_cx * mm, (face_cy - 26.5) * mm, "3. МОРДОЧКА / FACE")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(face_cx * mm, (face_cy - 30.8) * mm, "1 дет. (бежево-карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(face_cx * mm, (face_cy - 34.8) * mm, "Cut 1 (caramel-beige felt)")
    c.restoreState()

    # ------------------------------------------------------------------------
    # СРЕДНИЙ РЯД: ДЕТАЛЬ 4 (УШКИ), ДЕТАЛЬ 5 (НОЖКИ), ДЕТАЛЬ 6 (ГЛАЗА)
    # Располагаем в зоне Y ~ 115..148
    # ------------------------------------------------------------------------
    row_y = 128.0

    # --- 4. УШКИ (пара: левое и правое) ---
    ear_cx = 42.0
    ear_pts_r = build_ear(length_mm=24.0, width_mm=14.5)
    ear_pts_l = [(-x, y) for x, y in ear_pts_r]
    ear_inner_r = build_ear(length_mm=20.0, width_mm=10.6)
    ear_inner_l = [(-x, y) for x, y in ear_inner_r]

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    draw_closed_polygon(c, ear_pts_l, ear_cx - 15.0, row_y + 2.0, fill=1, stroke=1)
    draw_closed_polygon(c, ear_pts_r, ear_cx + 15.0, row_y + 2.0, fill=1, stroke=1)

    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.55)
    c.setDash(2.4, 1.8)
    draw_closed_polygon(c, ear_inner_l, ear_cx - 15.0, row_y + 2.0, fill=0, stroke=1)
    draw_closed_polygon(c, ear_inner_r, ear_cx + 15.0, row_y + 2.0, fill=0, stroke=1)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(ear_cx * mm, (row_y - 12.5) * mm, "4. УШКИ / EARS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(ear_cx * mm, (row_y - 16.8) * mm, "2 или 4 дет. (карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(ear_cx * mm, (row_y - 20.8) * mm, "Cut 2 or 4 (caramel-beige)")
    c.restoreState()

    # --- 5. НОЖКИ (пара) ---
    leg_cx = 104.0
    leg_pts = build_leg(width_mm=16.5, height_mm=24.5)
    leg_inner = offset_closed_polygon(leg_pts, -2.0)

    c.saveState()
    c.setFillColor(COL_CARAMEL_FILL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.25)
    draw_closed_polygon(c, leg_pts, leg_cx - 11.5, row_y + 3.0, fill=1, stroke=1)
    draw_closed_polygon(c, leg_pts, leg_cx + 11.5, row_y + 3.0, fill=1, stroke=1)

    c.setStrokeColor(COL_STITCH_GUIDE)
    c.setLineWidth(0.55)
    c.setDash(2.4, 1.8)
    draw_closed_polygon(c, leg_inner, leg_cx - 11.5, row_y + 3.0, fill=0, stroke=1)
    draw_closed_polygon(c, leg_inner, leg_cx + 11.5, row_y + 3.0, fill=0, stroke=1)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(leg_cx * mm, (row_y - 14.5) * mm, "5. НОЖКИ / LEGS")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(leg_cx * mm, (row_y - 18.8) * mm, "4 дет. попарно (карамельный)")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(leg_cx * mm, (row_y - 22.8) * mm, "Cut 4 in pairs (caramel-beige)")
    c.restoreState()

    # --- 6. ГЛАЗА (2 белых овала + 2 чёрных зрачка отдельно) ---
    eye_cx = 162.0
    white_eye_pts = build_ellipse(rx_mm=6.8, ry_mm=8.8)
    pupil_pts = build_ellipse(rx_mm=4.2, ry_mm=5.2)

    c.saveState()
    # 2 белых овала сверху
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.2)
    draw_closed_polygon(c, white_eye_pts, eye_cx - 14.0, row_y + 5.5, fill=1, stroke=1)
    draw_closed_polygon(c, white_eye_pts, eye_cx + 2.0, row_y + 5.5, fill=1, stroke=1)

    # 2 чёрных зрачка рядом справа (чтобы можно было вырезать отдельно!)
    c.setFillColor(COL_PUPIL)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.9)
    draw_closed_polygon(c, pupil_pts, eye_cx + 17.5, row_y + 10.5, fill=1, stroke=1)
    draw_closed_polygon(c, pupil_pts, eye_cx + 17.5, row_y - 2.0, fill=1, stroke=1)
    # Белый стежок-блик на зрачках
    c.setStrokeColor(COL_WHITE)
    c.setLineWidth(1.1)
    for py in (row_y + 12.2, row_y - 0.3):
        c.line((eye_cx + 15.8) * mm, py * mm, (eye_cx + 17.0) * mm, (py + 1.4) * mm)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.2)
    c.drawCentredString(eye_cx * mm, (row_y - 12.5) * mm, "6. ГЛАЗА / EYES")
    c.setFont("DejaVu", 7.0)
    c.drawCentredString(eye_cx * mm, (row_y - 16.8) * mm, "2 белых овала + 2 чёрных зрачка")
    c.setFillColor(COL_MUTED)
    c.drawCentredString(eye_cx * mm, (row_y - 20.8) * mm, "2 white ovals + 2 black pupils")
    c.restoreState()

    # ------------------------------------------------------------------------
    # НИЖНИЙ БЛОК (Y = 22..84): Контрольный квадрат 5×5 см + Легенда + Мини-схема
    # ------------------------------------------------------------------------
    # Контрольный квадрат 50×50 мм слева (X: 16..66, Y: 24..74)
    draw_test_square(c, x_mm=16.0, y_mm=24.0)

    # Легенда и материалы внизу по центру/справа (X: 72..136? Нет: дадим легенде ширину 64 и схеме справа)
    # Проверим ширину: 16..66 (50), зазор 6, 72..134 (62 мм — легенда? Нет, текст длинный — сделаем легенду 68 мм?
    # Подождём: 16..66 (квадрат 50 мм), 72..136 (64 мм), 140..196 (56 мм мини-схема).
    # Чтобы текст в легенде точно влез, дадим легенде компактный 2-строчный формат или поменяем ширину!)
    draw_assembly_mini_guide(c, cx_mm=166.0, cy_mm=54.0, scale=0.38)

    # Легенда между квадратом и мини-схемой: X: 72..134 (62 мм шириной, высота 60 мм -> Y: 24..84)
    c.saveState()
    lx, ly, lw, lh = 72.0, 24.0, 62.0, 60.0
    c.setFillColor(COL_WHITE)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.6)
    c.roundRect(lx * mm, ly * mm, lw * mm, lh * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.5)
    c.drawString((lx + 3.5) * mm, (ly + lh - 6.0) * mm, "Памятка / Quick Notes")

    # Сплошная линия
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

    # Пунктирная линия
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

    # Материалы кратко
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
