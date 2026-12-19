#!/usr/bin/env python3
"""
Генератор точных векторных PDF-выкроек A4 (масштаб 1:1) для квадратной подушки-овечки.
Создаёт 3 готовых PDF-файла в папке patterns/ (v1.0.2):
  - patterns/sheep-pillow-30cm.pdf — 30×30 см (12×12"), 3 стр. A4 (мордочка ЦЕЛИКОМ без сгиба + лекало угла R=3.5 см)
  - patterns/sheep-pillow-40cm.pdf — 40×40 см (16×16"), 3 стр. A4 (мордочка со сгибом + лекало угла R=4.5 см)
  - patterns/sheep-pillow-45cm.pdf — 45×45 см (18×18"), 4 стр. A4 (мордочка на 2 листах A1/A2 со сгибом + лекало угла R=5.0 см)

Также выводит SVG-пути для предпросмотра на сайте (при запуске с флагом --dump-svg).
Запуск: python3 scripts/generate_patterns.py
"""

import argparse
import json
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

FONT_REGULAR_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
pdfmetrics.registerFont(TTFont("DejaVu", FONT_REGULAR_PATH))
pdfmetrics.registerFont(TTFont("DejaVuBold", FONT_BOLD_PATH))

APP_VERSION = "v1.0.6"
SITE_URL = "vika01083515559.github.io/square-sheep-pillow"

PAGE_W, PAGE_H = A4  # 210 × 297 мм
MARGIN = 10 * mm
TILE_W = PAGE_W - 2 * MARGIN  # 190 мм
TILE_H = PAGE_H - 2 * MARGIN  # 277 мм

# Тёплая кремово-вельветовая палитра (в тон фото в кресле)
COL_INK = colors.HexColor("#2B231D")
COL_MUTED = colors.HexColor("#6E6055")
COL_GRID = colors.HexColor("#ECE4DA")
COL_TILE_FRAME = colors.HexColor("#B8AA9C")
COL_CORDUROY = colors.HexColor("#E8D9C5")
COL_CORDUROY_RIB = colors.HexColor("#D4C0A6")
COL_BOUCLE = colors.HexColor("#FAF6EF")
COL_ACCENT = colors.HexColor("#8C6440")
COL_ACCENT_SOFT = colors.HexColor("#F5ECE1")
COL_SEAM = colors.HexColor("#5B4C3E")
COL_CUT = colors.HexColor("#2B231D")


# ============================================================================
# Параметрическая геометрия деталей (строго по фото hero.jpg)
# ============================================================================

def build_muzzle_half_curve(width_mm, height_mm, offset_mm=0.0, steps=160):
    """
    Правая половина мордочки (точная форма по фото hero.jpg):
    широкий пологий верх с мягко закруглёнными верхними углами,
    плавно расширяющиеся щёки к центру и округлый полукруглый подбородок.
    При offset_mm > 0 смещение наружу по нормали (точки на оси x=0 остаются на x=0).
    """
    hw = width_mm / 2.0
    cy = height_mm * 0.48
    ry_top = cy
    ry_bot = height_mm - cy

    base_pts = []
    for i in range(steps + 1):
        ang = -math.pi / 2.0 + math.pi * (i / steps)
        ca = math.cos(ang)
        sa = math.sin(ang)
        if sa <= 0:
            taper_top = 0.89 + 0.11 * (1.0 - abs(sa) ** 1.3)
            x = hw * (abs(ca) ** 0.47) * taper_top
            y = cy - ry_top * (abs(sa) ** 0.44)
        else:
            x = hw * (abs(ca) ** 0.72)
            y = cy + ry_bot * (abs(sa) ** 0.74)
        base_pts.append((x, y))

    if abs(offset_mm) < 1e-6:
        return base_pts

    out_pts = []
    n = len(base_pts)
    for i in range(n):
        if i == 0:
            nx, ny = 0.0, -1.0
        elif i == n - 1:
            nx, ny = 0.0, 1.0
        else:
            p_prev = base_pts[i - 1]
            p_next = base_pts[i + 1]
            tx = p_next[0] - p_prev[0]
            ty = p_next[1] - p_prev[1]
            tlen = math.hypot(tx, ty) or 1.0
            nx = ty / tlen
            ny = -tx / tlen
        ox = max(0.0, base_pts[i][0] + nx * offset_mm)
        oy = base_pts[i][1] + ny * offset_mm
        out_pts.append((ox, oy))
    return out_pts


def build_muzzle_full_curve(width_mm, height_mm, offset_mm=0.0, steps=160):
    """Замкнутый симметричный контур мордочки целиком (x=0 в центре детали)."""
    right = build_muzzle_half_curve(width_mm, height_mm, offset_mm=offset_mm, steps=steps)
    left = [(-x, y) for (x, y) in reversed(right[1:-1])]
    return right + left


def build_ear_curve(length_mm, max_width_mm, offset_mm=0.0, steps=100):
    """
    Вытянутое висячее ухо с РОВНЫМ ПРЯМЫМ СРЕЗОМ основания на x=0.
    Контур идёт от верхнего края основания (x=0, +y0) -> по нижней дуге до кончика (x=length_mm, 0)
    -> по верхней дуге обратно к (x=0, -y0), замыкаясь прямой линией на x=0 (или x=-offset_mm).
    """
    raw = []
    max_abs_y = 0.0
    for i in range(steps + 1):
        # theta от 0 (нижний угол основания) через pi/2 (кончик) до pi (верхний угол основания)
        theta = math.pi * (i / steps)
        s = math.sin(theta)
        c = math.cos(theta)
        x = length_mm * s
        profile = 0.48 + 0.96 * s + 0.42 * (s ** 2)
        y = c * profile
        max_abs_y = max(max_abs_y, abs(y))
        raw.append((x, y))

    scale_y = (max_width_mm / 2.0) / (max_abs_y or 1.0)
    base_pts = [(x, y * scale_y) for (x, y) in raw]

    if abs(offset_mm) < 1e-6:
        return base_pts

    # Смещаем кривую по внешней нормали, а прямой срез основания ставим строго на x = -offset_mm
    shifted = []
    n = len(base_pts)
    for i in range(n):
        if i == 0:
            tx = base_pts[1][0] - base_pts[0][0]
            ty = base_pts[1][1] - base_pts[0][1]
        elif i == n - 1:
            tx = base_pts[-1][0] - base_pts[-2][0]
            ty = base_pts[-1][1] - base_pts[-2][1]
        else:
            tx = base_pts[i + 1][0] - base_pts[i - 1][0]
            ty = base_pts[i + 1][1] - base_pts[i - 1][1]
        tlen = math.hypot(tx, ty) or 1.0
        # Вдоль пути theta 0->pi идём вправо (x>0), затем влево (x->0):
        # при theta=0 (верхний край +y, dx>0) внешняя нормаль (-ty, tx) -> (+y > 0)
        nx, ny = -ty / tlen, tx / tlen
        if (base_pts[i][0] - length_mm * 0.45) * nx + base_pts[i][1] * ny < 0:
            nx, ny = -nx, -ny
        shifted.append((base_pts[i][0] + nx * offset_mm, base_pts[i][1] + ny * offset_mm))

    # Продлеваем прямую линию основания строго на x = -offset_mm без острых «ушек» на углах
    out_pts = [(-offset_mm, shifted[0][1])] + shifted + [(-offset_mm, shifted[-1][1])]
    return out_pts


def build_ellipse_pts(rx_mm, ry_mm, steps=72):
    return [
        (rx_mm * math.cos(2 * math.pi * i / steps), ry_mm * math.sin(2 * math.pi * i / steps))
        for i in range(steps)
    ]


# ============================================================================
# Конфигурация 3 размеров (30, 40, 45 см)
# ============================================================================

SIZES = [
    {
        "id": "30cm",
        "size_cm": 30,
        "size_in": "12",
        "filename": "sheep-pillow-30cm.pdf",
        "seam_mm": 10.0,
        "corner_r_mm": 35.0,
        "corduroy_ru": "35×35 см",
        "corduroy_en": '14×14"',
        "muzzle_full": True,
        "muzzle_split": False,
        "cut_front_cm": "32 × 32 см",
        "cut_front_in": '12¾ × 12¾"',
        "cut_env_cm": "32 × 23.5 см",
        "cut_env_in": '12¾ × 9¼"',
        "cut_zip_cm": "32 × 32 см",
        "cut_zip_in": '12¾ × 12¾"',
        "zip_len": '25 см / 10"',
    },
    {
        "id": "40cm",
        "size_cm": 40,
        "size_in": "16",
        "filename": "sheep-pillow-40cm.pdf",
        "seam_mm": 10.0,
        "corner_r_mm": 45.0,
        "corduroy_ru": "40×40 см",
        "corduroy_en": '16×16"',
        "muzzle_full": False,
        "muzzle_split": False,
        "cut_front_cm": "42 × 42 см",
        "cut_front_in": '16¾ × 16¾"',
        "cut_env_cm": "42 × 30 см",
        "cut_env_in": '16¾ × 11¾"',
        "cut_zip_cm": "42 × 42 см",
        "cut_zip_in": '16¾ × 16¾"',
        "zip_len": '35 см / 14"',
    },
    {
        "id": "45cm",
        "size_cm": 45,
        "size_in": "18",
        "filename": "sheep-pillow-45cm.pdf",
        "seam_mm": 10.0,
        "corner_r_mm": 50.0,
        "corduroy_ru": "40×40 см",
        "corduroy_en": '16×16"',
        "muzzle_full": False,
        "muzzle_split": True,
        "cut_front_cm": "47 × 47 см",
        "cut_front_in": '18¾ × 18¾"',
        "cut_env_cm": "47 × 33.5 см",
        "cut_env_in": '18¾ × 13¼"',
        "cut_zip_cm": "47 × 47 см",
        "cut_zip_in": '18¾ × 18¾"',
        "zip_len": '40 см / 16"',
    },
]


def get_piece_dims(size_cm):
    """Пропорции деталей относительно стороны квадрата S (мм), совпадают с hero.jpg."""
    s_mm = size_cm * 10.0
    mw = round(s_mm * 0.567, 1)  # 17.0 см (30 см) — с +1 см припуском ровно 190 мм (влезает в рамку A4)
    mh = round(s_mm * 0.613, 1)  # 18.4 см (30 см) — соотношение 0.925 как на фото
    return {
        "pillow_mm": s_mm,
        "muzzle_w_mm": mw,
        "muzzle_h_mm": mh,
        "ear_len_mm": round(s_mm * 0.425, 1),    # 12.8 см (30 см) — вытянутое висячее ухо
        "ear_w_mm": round(s_mm * 0.180, 1),      # 5.4 см (30 см)
        "eye_l_rx": round(mw * 0.188, 1),        # 6.4 × 6.0 см (30 см) — крупный почти круглый левый глаз
        "eye_l_ry": round(mw * 0.176, 1),
        "eye_r_rx": round(mw * 0.150, 1),        # 5.1 × 4.9 см (30 см) — правый глаз поменьше
        "eye_r_ry": round(mw * 0.144, 1),
        "pupil_r": round(mw * 0.058, 1),         # Ø 2.0 см (30 см) — выразительный зрачок как на фото
        "mouth_w": round(mw * 0.176, 1),         # 3.0 см размах (30 см)
        "mouth_h": round(mh * 0.125, 1),         # 2.3 см высота (30 см)
    }


# ============================================================================
# Вспомогательные функции отрисовки PDF
# ============================================================================

def draw_page_chrome(c, cfg, page_num, total_pages, sheet_title):
    c.saveState()
    c.setFont("DejaVuBold", 7.8)
    c.setFillColor(COL_INK)
    c.drawString(MARGIN, PAGE_H - 7.2 * mm, f"Sheep Pillow · {cfg['size_cm']}×{cfg['size_cm']} см ({cfg['size_in']}×{cfg['size_in']}\")")
    c.setFont("DejaVu", 7.3)
    c.setFillColor(COL_MUTED)
    c.drawRightString(PAGE_W - MARGIN, PAGE_H - 7.2 * mm, f"{sheet_title} · Стр. {page_num}/{total_pages}")

    c.setFont("DejaVu", 6.7)
    c.drawString(MARGIN, 5.2 * mm, "Печать 100% / Actual Size (A4, No Scaling) · Припуски 1 см (3/8\") включены")
    c.drawRightString(PAGE_W - MARGIN, 5.2 * mm, f"{SITE_URL} · {APP_VERSION}")
    c.restoreState()


def draw_grid_bg(c):
    c.saveState()
    c.setStrokeColor(COL_GRID)
    c.setLineWidth(0.28)
    x = MARGIN
    while x <= MARGIN + TILE_W + 0.1:
        c.line(x, MARGIN, x, MARGIN + TILE_H)
        x += 10 * mm
    y = MARGIN
    while y <= MARGIN + TILE_H + 0.1:
        c.line(MARGIN, y, MARGIN + TILE_W, y)
        y += 10 * mm
    c.setStrokeColor(COL_TILE_FRAME)
    c.setLineWidth(0.6)
    c.rect(MARGIN, MARGIN, TILE_W, TILE_H, stroke=1, fill=0)
    c.restoreState()


def draw_calibration_square(c, x_pt, y_pt):
    """Контрольный квадрат ровно 5×5 см (50×50 мм) + внешняя метка 2×2" (50.8×50.8 мм)."""
    sq_cm = 50.0 * mm
    sq_in = 50.8 * mm  # ровно 2.00 дюйма
    c.saveState()
    c.setStrokeColor(COL_MUTED)
    c.setLineWidth(0.65)
    c.setDash(2.5, 2)
    c.rect(x_pt, y_pt, sq_in, sq_in, stroke=1, fill=0)
    c.setDash()

    c.setStrokeColor(COL_ACCENT)
    c.setFillColor(COL_ACCENT_SOFT)
    c.setLineWidth(1.1)
    c.rect(x_pt, y_pt, sq_cm, sq_cm, stroke=1, fill=1)

    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.45)
    for k in range(1, 5):
        c.line(x_pt + k * 10 * mm, y_pt, x_pt + k * 10 * mm, y_pt + sq_cm)
        c.line(x_pt, y_pt + k * 10 * mm, x_pt + sq_cm, y_pt + k * 10 * mm)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.4)
    c.drawCentredString(x_pt + sq_cm / 2, y_pt + sq_cm - 8.5 * mm, "КОНТРОЛЬ / TEST")
    c.setFont("DejaVuBold", 10.5)
    c.setFillColor(COL_ACCENT)
    c.drawCentredString(x_pt + sq_cm / 2, y_pt + sq_cm / 2 + 2.5 * mm, "5 × 5 см")
    c.setFont("DejaVuBold", 7.5)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(x_pt + sq_cm / 2, y_pt + sq_cm / 2 - 4 * mm, 'пунктир = 2 × 2"')
    c.setFont("DejaVu", 6.1)
    c.drawCentredString(x_pt + sq_cm / 2, y_pt + 4.5 * mm, "Проверьте линейкой / Check!")
    c.restoreState()


def draw_grain_arrow(c, x_pt, y_bot_pt, y_top_pt, label_top, label_bot=""):
    c.saveState()
    c.setStrokeColor(COL_ACCENT)
    c.setFillColor(COL_ACCENT)
    c.setLineWidth(0.95)
    c.line(x_pt, y_bot_pt, x_pt, y_top_pt)
    ah = 2.4 * mm
    aw = 1.3 * mm
    p1 = c.beginPath()
    p1.moveTo(x_pt, y_top_pt)
    p1.lineTo(x_pt - aw, y_top_pt - ah)
    p1.lineTo(x_pt + aw, y_top_pt - ah)
    p1.close()
    c.drawPath(p1, stroke=0, fill=1)
    p2 = c.beginPath()
    p2.moveTo(x_pt, y_bot_pt)
    p2.lineTo(x_pt - aw, y_bot_pt + ah)
    p2.lineTo(x_pt + aw, y_bot_pt + ah)
    p2.close()
    c.drawPath(p2, stroke=0, fill=1)

    c.setFont("DejaVu", 6.7)
    c.saveState()
    c.translate(x_pt - 2.5 * mm, (y_top_pt + y_bot_pt) / 2)
    c.rotate(90)
    c.drawCentredString(0, 0, label_top)
    c.restoreState()
    if label_bot:
        c.saveState()
        c.translate(x_pt + 4.0 * mm, (y_top_pt + y_bot_pt) / 2)
        c.rotate(90)
        c.drawCentredString(0, 0, label_bot)
        c.restoreState()
    c.restoreState()


def draw_poly_from_origin(c, pts_mm, origin_x_pt, origin_y_pt, fill=0, stroke=1):
    p = c.beginPath()
    for idx, (xm, ym) in enumerate(pts_mm):
        xp = origin_x_pt + xm * mm
        yp = origin_y_pt - ym * mm
        if idx == 0:
            p.moveTo(xp, yp)
        else:
            p.lineTo(xp, yp)
    p.close()
    c.drawPath(p, stroke=stroke, fill=fill)


# ============================================================================
# Страница 1: Инфолист, контроль масштаба, раскрой основы и материалы
# ============================================================================

def draw_cover_page(c, cfg, dims, total_pages):
    draw_grid_bg(c)
    draw_page_chrome(c, cfg, 1, total_pages, "Лист 1 · Инфо и раскрой / Info & Cut Chart")

    x0 = MARGIN + 6 * mm
    y_top = MARGIN + TILE_H - 6.5 * mm
    box_w = TILE_W - 12 * mm

    # Заголовочный блок
    c.saveState()
    c.setFillColor(COL_ACCENT_SOFT)
    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.8)
    c.roundRect(x0, y_top - 22.5 * mm, box_w, 22.5 * mm, 3 * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 12.8)
    c.drawString(x0 + 5 * mm, y_top - 8.2 * mm, f"Квадратная подушка-овечка · {cfg['size_cm']} × {cfg['size_cm']} см ({cfg['size_in']} × {cfg['size_in']}\")")
    c.setFont("DejaVu", 8.1)
    c.setFillColor(COL_MUTED)
    c.drawString(x0 + 5 * mm, y_top - 14.0 * mm, "Square Sheep Pillow · Масштаб 1:1 / Actual Size 100% · Припуск / Seam Allowance: 1 см (3/8\")")
    details_page = total_pages
    if cfg["muzzle_full"]:
        pages_desc = "Стр. 2: Мордочка ЦЕЛИКОМ (без сгиба) · Стр. 3: Ухо, глаза, зрачки, ротик, лекало угла"
    elif cfg["muzzle_split"]:
        pages_desc = "Стр. 2–3: Мордочка (A1+A2 со сгибом) · Стр. 4: Ухо, глаза, зрачки, ротик, лекало угла"
    else:
        pages_desc = "Стр. 2: Мордочка (со сгибом) · Стр. 3: Ухо, глаза, зрачки, ротик, лекало угла"
    c.setFont("DejaVuBold", 7.1)
    c.setFillColor(COL_ACCENT)
    c.drawString(x0 + 5 * mm, y_top - 19.3 * mm, pages_desc)
    c.restoreState()

    # Блок 2: Контрольный квадрат + мини-схема сборки подушки (уши ИЗ-ПОД мордочки!)
    row2_top = y_top - 27 * mm
    draw_calibration_square(c, x0, row2_top - 50 * mm)

    diag_x = x0 + 54 * mm
    diag_w = box_w - 54 * mm
    diag_h = 50 * mm
    c.saveState()
    c.setFillColor(colors.white)
    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.7)
    c.roundRect(diag_x, row2_top - diag_h, diag_w, diag_h, 2.5 * mm, stroke=1, fill=1)

    c.setFont("DejaVuBold", 7.6)
    c.setFillColor(COL_INK)
    c.drawString(diag_x + 3.5 * mm, row2_top - 5.6 * mm, "Схема расположения деталей / Placement Guide")

    # Иконка подушки: сначала квадрат букле, затем уши, сверху мордочка (видно, что уши выходят из-под краёв мордочки!)
    sq_p = 30 * mm
    px = diag_x + 12 * mm
    py = row2_top - 42.5 * mm
    c.setFillColor(COL_BOUCLE)
    c.setStrokeColor(COL_MUTED)
    c.setLineWidth(0.9)
    c.roundRect(px, py, sq_p, sq_p, 2.2 * mm, stroke=1, fill=1)

    mw = sq_p * 0.567
    mh = sq_p * 0.613
    mx = px + (sq_p - mw) / 2
    my = py + (sq_p - mh) / 2 + 0.5 * mm

    # Вытянутые висячие уши, вложенные под верхние боковые края мордочки (выходят наружу и слегка вниз)
    c.setFillColor(COL_CORDUROY)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.6)
    # Левое ухо
    c.saveState()
    c.translate(mx + 1.2 * mm, my + mh * 0.74)
    c.rotate(12)
    c.ellipse(-13 * mm, -2.6 * mm, 1.5 * mm, 2.6 * mm, stroke=1, fill=1)
    c.restoreState()
    # Правое ухо
    c.saveState()
    c.translate(mx + mw - 1.2 * mm, my + mh * 0.74)
    c.rotate(-12)
    c.ellipse(-1.5 * mm, -2.6 * mm, 13 * mm, 2.6 * mm, stroke=1, fill=1)
    c.restoreState()

    # Мордочка поверх оснований ушек
    squircle_pts = build_muzzle_full_curve(mw / mm, mh / mm, offset_mm=0.0, steps=40)
    c.setFillColor(COL_CORDUROY)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.8)
    draw_poly_from_origin(c, squircle_pts, mx + mw / 2, my + mh, fill=1, stroke=1)

    # Крупные глаза вплотную к центру (зазор ~0.6 см), зрачки к переносице + Y-ротик
    l_rx_d, l_ry_d = mw * 0.188, mw * 0.176
    r_rx_d, r_ry_d = mw * 0.150, mw * 0.144
    gap_d = mw * 0.035
    shift_d = mw * 0.018
    lx_d = mx + mw * 0.5 + shift_d - gap_d / 2.0 - l_rx_d
    rx_d = mx + mw * 0.5 + shift_d + gap_d / 2.0 + r_rx_d
    ey_d = my + mh * (1.0 - 0.335)
    c.setFillColor(colors.white)
    c.setLineWidth(0.6)
    c.ellipse(lx_d - l_rx_d, ey_d - l_ry_d, lx_d + l_rx_d, ey_d + l_ry_d, stroke=1, fill=1)
    c.ellipse(rx_d - r_rx_d, ey_d - r_ry_d, rx_d + r_rx_d, ey_d + r_ry_d, stroke=1, fill=1)
    c.setFillColor(COL_INK)
    pr_d = mw * 0.058
    c.circle(lx_d + l_rx_d * 0.44, ey_d - l_ry_d * 0.06, pr_d, stroke=0, fill=1)
    c.circle(rx_d - r_rx_d * 0.32, ey_d - r_ry_d * 0.04, pr_d, stroke=0, fill=1)
    c.line(mx + mw * 0.5, my + mh * 0.105, mx + mw * 0.5, my + mh * 0.185)
    c.line(mx + mw * 0.5, my + mh * 0.185, mx + mw * (0.5 - 0.088), my + mh * 0.230)
    c.line(mx + mw * 0.5, my + mh * 0.185, mx + mw * (0.5 + 0.088), my + mh * 0.230)

    tx = diag_x + 53 * mm
    c.setFont("DejaVu", 6.45)
    c.setFillColor(COL_INK)
    notes = [
        f"• Мордочка / Face: {dims['muzzle_w_mm']/10:.1f} × {dims['muzzle_h_mm']/10:.1f} см",
        "  по центру квадрата (рубчик вверх)",
        "• Уши / Ears: вложить под верхние боковые",
        "  края мордочки (в стык с букле!)",
        "• Глаза: вплотную (6–9 мм), левый крупнее",
        f"• Ротик Y: ~{dims['muzzle_h_mm']*0.105/10:.1f} см от низа мордочки",
    ]
    for idx, line in enumerate(notes):
        c.drawString(tx, row2_top - 12.2 * mm - idx * 5.0 * mm, line)
    c.restoreState()

    # Блок 3: Таблица раскроя квадратной основы из букле (RU + EN, см + дюймы)
    tbl_top = row2_top - 56 * mm
    c.saveState()
    c.setFont("DejaVuBold", 9.6)
    c.setFillColor(COL_INK)
    c.drawString(x0, tbl_top, "1. Раскрой квадратной основы из букле (включая припуски 1 см / 3/8\")")
    c.setFont("DejaVu", 7.6)
    c.setFillColor(COL_MUTED)
    c.drawString(x0, tbl_top - 4.3 * mm, "Bouclé Pillow Cover Cutting Chart (1 cm / 3/8\" seam allowance included — cut with ruler)")

    table_y = tbl_top - 8.5 * mm
    col_widths = [58 * mm, 22 * mm, 55 * mm, 43 * mm]
    rows_data = [
        ("Деталь / Piece (Букле / Bouclé)", "Кол-во", "Размер (см / inches)", "Примечание / Note"),
        (
            "Передняя часть / Front square",
            "1 дет.",
            f"{cfg['cut_front_cm']} ({cfg['cut_front_in']})",
            "Центр под мордочку",
        ),
        (
            "Задняя (вар. А: запах / Envelope)",
            "2 дет.",
            f"{cfg['cut_env_cm']} ({cfg['cut_env_in']})",
            "Подгибка 2×1 см по краю",
        ),
        (
            "Задняя (вар. Б: молния / Zipper)",
            "1 дет.",
            f"{cfg['cut_zip_cm']} ({cfg['cut_zip_in']})",
            f"Молния {cfg['zip_len']}",
        ),
    ]

    row_h = 9.0 * mm
    for r_idx, row in enumerate(rows_data):
        ry = table_y - r_idx * row_h
        is_hdr = r_idx == 0
        c.setFillColor(COL_ACCENT_SOFT if is_hdr else (colors.white if r_idx % 2 == 1 else COL_BOUCLE))
        c.setStrokeColor(COL_CORDUROY_RIB)
        c.setLineWidth(0.55)
        c.rect(x0, ry - row_h, sum(col_widths), row_h, stroke=1, fill=1)

        cx = x0
        for c_idx, cell in enumerate(row):
            c.setFillColor(COL_INK if (is_hdr or c_idx in (0, 2)) else COL_MUTED)
            c.setFont("DejaVuBold" if (is_hdr or c_idx == 2) else "DejaVu", 6.9 if is_hdr else 6.8)
            c.drawString(cx + 2.0 * mm, ry - row_h + 3.1 * mm, cell)
            if c_idx > 0:
                c.setStrokeColor(COL_CORDUROY_RIB)
                c.line(cx, ry - row_h, cx, ry)
            cx += col_widths[c_idx]

    table_bottom = table_y - len(rows_data) * row_h
    note_h = 10.6 * mm
    note_y = table_bottom - note_h - 1.6 * mm
    c.setFillColor(COL_ACCENT_SOFT)
    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.55)
    c.roundRect(x0, note_y, sum(col_widths), note_h, 1.8 * mm, stroke=1, fill=1)
    c.setFont("DejaVuBold", 6.1)
    c.setFillColor(COL_INK)
    c.drawString(
        x0 + 2.5 * mm,
        note_y + 6.4 * mm,
        f"Квадратная основа кроится сразу по линейке (склеивать листы А4 не нужно), а углы удобно скруглить по лекалу с Листа {details_page}.",
    )
    c.setFont("DejaVu", 5.8)
    c.setFillColor(COL_MUTED)
    c.drawString(
        x0 + 2.5 * mm,
        note_y + 2.3 * mm,
        f"Cut the square panels directly with a ruler (no A4 taping); round all 4 corners using the Corner Template on Page {details_page}.",
    )
    c.restoreState()

    # Блок 4: Детали из вельвета и фетра (сводка) — аккуратная ширина шрифта, без обрезаний
    det_top = note_y - 6.0 * mm
    c.saveState()
    c.setFont("DejaVuBold", 9.6)
    c.setFillColor(COL_INK)
    c.drawString(x0, det_top, "2. Детали выкройки на следующих листах / Pattern Pieces Summary")

    muzzle_mode = "ЦЕЛИКОМ (без сгиба, +1 см припуск)" if cfg["muzzle_full"] else "со сгибом (+1 см припуск)"
    details_lines = [
        f"• Мордочка / Face (1 дет. вельвет): {dims['muzzle_w_mm']/10:.1f} × {dims['muzzle_h_mm']/10:.1f} см — {muzzle_mode}",
        f"• Ухо / Ear (2 дет. вельвет + 2 дет. букле): {dims['ear_len_mm']/10:.1f} × {dims['ear_w_mm']/10:.1f} см (прямой верх, +1 см припуск)",
        f"• Левый глаз / Left eye (1 дет. белый фетр): {dims['eye_l_rx']*2/10:.1f} × {dims['eye_l_ry']*2/10:.1f} см (без припусков / 0 mm SA)",
        f"• Правый глаз / Right eye (1 дет. белый фетр): {dims['eye_r_rx']*2/10:.1f} × {dims['eye_r_ry']*2/10:.1f} см (без припусков / 0 mm SA)",
        f"• Зрачки / Pupils (2 дет. чёрный фетр): Ø {dims['pupil_r']*2/10:.1f} см (без припусков / 0 mm SA)",
        f"• Лекало угла / Corner template (Лист {details_page}): R = {cfg['corner_r_mm']/10:.1f} см (срез +1 см, строчка пунктиром)",
    ]
    c.setFont("DejaVu", 7.0)
    c.setFillColor(COL_MUTED)
    for idx, line in enumerate(details_lines):
        c.drawString(x0 + 2 * mm, det_top - 5.4 * mm - idx * 4.5 * mm, line)
    c.restoreState()

    # Блок 5: Краткий список материалов RU / EN
    mat_top = det_top - 35.0 * mm
    col_w = (box_w - 5 * mm) / 2.0
    box_h = mat_top - (MARGIN + 7 * mm)
    c.saveState()
    for col_i, (heading, items) in enumerate([
        (
            "Материалы (RU)",
            [
                f"• Кремовое букле / шерпа (шир. 150 см): {cfg['size_cm'] + 15}–{cfg['size_cm'] + 25} см",
                f"• Бежевый вельвет в рубчик (мордочка и уши): {cfg['corduroy_ru']}",
                "• Белый и чёрный мягкий фетр 1–1.5 мм (глаза и зрачки)",
                "• Чёрные нитки мулине / ирис (Y-ротик и глазки)",
                "• Нитки в тон, тонкий дублерин (по желанию)",
                f"• Внутренняя подушка {cfg['size_cm']}×{cfg['size_cm']} см или холлофайбер",
                f"• Потайная молния {cfg['zip_len']} (если без запаха)",
            ],
        ),
        (
            "Materials (EN)",
            [
                f"• Cream bouclé / sherpa (60\" wide): {int(cfg['size_in']) + 5}–{int(cfg['size_in']) + 8}\" length",
                f"• Beige wide-ribbed corduroy (face & ears): {cfg['corduroy_en']}",
                "• White & black soft felt 1–1.5 mm (eyes & pupils)",
                "• Black embroidery floss (Y-mouth & stitching eyes)",
                "• Matching sewing thread, light interfacing (opt.)",
                f"• Pillow insert {cfg['size_in']}×{cfg['size_in']}\" ({cfg['size_cm']}×{cfg['size_cm']} cm) or polyfill",
                f"• Invisible zipper {cfg['zip_len']} (if not envelope back)",
            ],
        ),
    ]):
        bx = x0 + col_i * (col_w + 5 * mm)
        c.setFillColor(colors.white)
        c.setStrokeColor(COL_CORDUROY_RIB)
        c.setLineWidth(0.65)
        c.roundRect(bx, MARGIN + 7 * mm, col_w, box_h, 2.5 * mm, stroke=1, fill=1)

        c.setFont("DejaVuBold", 8.4)
        c.setFillColor(COL_ACCENT)
        c.drawString(bx + 3.5 * mm, mat_top - 6.0 * mm, heading)

        c.setFont("DejaVu", 6.5)
        c.setFillColor(COL_INK)
        for idx, it in enumerate(items):
            c.drawString(bx + 3.5 * mm, mat_top - 11.8 * mm - idx * 5.0 * mm, it)
    c.restoreState()


# ============================================================================
# Вспомогательная метка крепления уха на боковом крае мордочки
# ============================================================================

def draw_ear_attach_marker(c, edge_x_pt, top_y_pt, mh, side="right"):
    """Отмечает зону вкладывания основания уха под верхний боковой край мордочки."""
    y1_pt = top_y_pt - (mh * 0.16) * mm
    y2_pt = top_y_pt - (mh * 0.31) * mm
    ym_pt = (y1_pt + y2_pt) / 2.0

    c.saveState()
    c.setStrokeColor(COL_ACCENT)
    c.setFillColor(COL_ACCENT)
    c.setLineWidth(2.2)
    c.line(edge_x_pt, y1_pt, edge_x_pt, y2_pt)
    # Надсечки по границам зоны уха
    c.setLineWidth(1.2)
    c.line(edge_x_pt - 2.5 * mm, y1_pt, edge_x_pt + 2.5 * mm, y1_pt)
    c.line(edge_x_pt - 2.5 * mm, y2_pt, edge_x_pt + 2.5 * mm, y2_pt)

    c.setFont("DejaVuBold", 6.4)
    if side == "right":
        c.drawString(edge_x_pt + 4.0 * mm, ym_pt + 2.2 * mm, "◄ КРЕПЛЕНИЕ УХА")
        c.setFont("DejaVu", 6.0)
        c.setFillColor(COL_MUTED)
        c.drawString(edge_x_pt + 4.0 * mm, ym_pt - 1.5 * mm, "вложить под край")
        c.drawString(edge_x_pt + 4.0 * mm, ym_pt - 5.0 * mm, "(insert ear under edge)")
    else:
        c.drawRightString(edge_x_pt - 4.0 * mm, ym_pt + 2.2 * mm, "КРЕПЛЕНИЕ УХА ►")
        c.setFont("DejaVu", 6.0)
        c.setFillColor(COL_MUTED)
        c.drawRightString(edge_x_pt - 4.0 * mm, ym_pt - 1.5 * mm, "вложить под край")
        c.drawRightString(edge_x_pt - 4.0 * mm, ym_pt - 5.0 * mm, "(insert ear under edge)")
    c.restoreState()


# ============================================================================
# Страница 2 для 30 см: Мордочка ЦЕЛИКОМ на одном листе A4 (без сгиба)
# ============================================================================

def draw_muzzle_full_page(c, cfg, dims, page_num, total_pages):
    draw_grid_bg(c)
    draw_page_chrome(c, cfg, page_num, total_pages, "Лист 2 · Мордочка ЦЕЛИКОМ (без сгиба) / Full Face")

    mw = dims["muzzle_w_mm"]  # 170 мм
    mh = dims["muzzle_h_mm"]  # 184 мм
    sa = cfg["seam_mm"]       # 10 мм

    stitch_pts = build_muzzle_full_curve(mw, mh, offset_mm=0.0)
    cut_pts = build_muzzle_full_curve(mw, mh, offset_mm=sa)

    cx_pt = MARGIN + TILE_W / 2.0
    # Поднимаем мордочку так, чтобы сверху был отступ 12 мм и снизу ~19 мм до инфопанели
    top_y_pt = MARGIN + TILE_H - 22 * mm

    c.saveState()
    # Основная деталь с припуском +1 см
    c.setFillColor(COL_CORDUROY)
    c.setStrokeColor(COL_CUT)
    c.setLineWidth(1.5)
    draw_poly_from_origin(c, cut_pts, cx_pt, top_y_pt, fill=1, stroke=1)

    # Пунктир готового контура (линия подгиба 1 см)
    c.setStrokeColor(COL_SEAM)
    c.setLineWidth(0.95)
    c.setDash(5, 3.5)
    draw_poly_from_origin(c, stitch_pts, cx_pt, top_y_pt, fill=0, stroke=1)
    c.setDash()

    # Долевая слева в свободной зоне под левым глазом
    draw_grain_arrow(
        c,
        cx_pt - (mw * 0.37) * mm,
        top_y_pt - mh * 0.79 * mm,
        top_y_pt - mh * 0.54 * mm,
        "Долевая / Grain",
        "рубчик вверх",
    )

    # Крупные асимметричные глаза ВПЛОТНУЮ друг к другу (зазор ~6 мм, как на hero.jpg)
    l_rx, l_ry = dims["eye_l_rx"], dims["eye_l_ry"]
    r_rx, r_ry = dims["eye_r_rx"], dims["eye_r_ry"]
    gap = mw * 0.035      # ~6 мм между внутренними краями глаз
    shift_x = mw * 0.018  # лёгкий баланс из-за более крупного левого глаза
    eye_l_cx_mm = -gap / 2.0 - l_rx + shift_x
    eye_r_cx_mm = +gap / 2.0 + r_rx + shift_x
    eye_l_cy_mm = mh * 0.335
    eye_r_cy_mm = mh * 0.335

    for (ecx, ecy, rx, ry, p_dx, p_dy, label) in [
        (eye_l_cx_mm, eye_l_cy_mm, l_rx, l_ry, +l_rx * 0.44, +l_ry * 0.06, "лев. глаз (крупнее)"),
        (eye_r_cx_mm, eye_r_cy_mm, r_rx, r_ry, -r_rx * 0.32, +r_ry * 0.04, "прав. глаз"),
    ]:
        e_pts = [(x + ecx, y + ecy) for (x, y) in build_ellipse_pts(rx, ry)]
        c.setFillColor(colors.white)
        c.setStrokeColor(COL_ACCENT)
        c.setLineWidth(0.9)
        c.setDash(3, 2)
        draw_poly_from_origin(c, e_pts, cx_pt, top_y_pt, fill=1, stroke=1)
        c.setDash()

        # Пунктирный зрачок внутри (смещён к центру переносицы)
        c.setStrokeColor(COL_INK)
        c.setLineWidth(0.85)
        c.setDash(2, 2)
        c.circle(
            cx_pt + (ecx + p_dx) * mm,
            top_y_pt - (ecy + p_dy) * mm,
            dims["pupil_r"] * mm,
            stroke=1,
            fill=0,
        )
        c.setDash()

        c.setFont("DejaVu", 6.2)
        c.setFillColor(COL_ACCENT)
        c.drawCentredString(cx_pt + ecx * mm, top_y_pt - (ecy + ry + 3.6) * mm, label)

    # Полный Y-ротик по центру снизу (у подбородка, как на фото)
    mouth_bot_mm = mh * 0.895
    mouth_fork_mm = mh * 0.815
    mouth_top_mm = mh * 0.770
    mouth_dx_mm = dims["mouth_w"] * 0.5
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.8)
    c.setLineCap(1)
    c.line(cx_pt, top_y_pt - mouth_bot_mm * mm, cx_pt, top_y_pt - mouth_fork_mm * mm)
    c.line(cx_pt, top_y_pt - mouth_fork_mm * mm, cx_pt - mouth_dx_mm * mm, top_y_pt - mouth_top_mm * mm)
    c.line(cx_pt, top_y_pt - mouth_fork_mm * mm, cx_pt + mouth_dx_mm * mm, top_y_pt - mouth_top_mm * mm)
    c.setFont("DejaVu", 6.5)
    c.setFillColor(COL_INK)
    c.drawCentredString(cx_pt, top_y_pt - mouth_bot_mm * mm - 4.0 * mm, "метка Y-ротика (mouth)")

    # Текст названия внутри свободного пространства между глазами и ротиком
    ty = top_y_pt - (mh * 0.625) * mm
    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 11.2)
    c.drawCentredString(cx_pt, ty + 4 * mm, "МОРДОЧКА / FACE (ЦЕЛИКОМ)")
    c.setFont("DejaVu", 7.8)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(cx_pt, ty - 1.0 * mm, f"1 дет. без сгиба · бежевый вельвет в рубчик (1× full piece · corduroy)")
    c.drawCentredString(cx_pt, ty - 5.5 * mm, f"Готовая: {mw/10:.1f} × {mh/10:.1f} см · С припуском 1 см: {(mw+2*sa)/10:.1f} × {(mh+2*sa)/10:.1f} см")

    # Чёткие метки крепления ушек на верхних боковых краях (на уровне верхней трети глаз, не задевая глаза)
    for side in ("left", "right"):
        edge_x_mm = (mw / 2.0 * 0.96) * (1 if side == "right" else -1)
        y1_mm = mh * 0.16
        y2_mm = mh * 0.30
        ym_mm = (y1_mm + y2_mm) / 2.0
        ex_pt = cx_pt + edge_x_mm * mm
        c.setStrokeColor(COL_ACCENT)
        c.setFillColor(COL_ACCENT)
        c.setLineWidth(2.4)
        c.line(ex_pt, top_y_pt - y1_mm * mm, ex_pt, top_y_pt - y2_mm * mm)
        c.setLineWidth(1.2)
        c.line(ex_pt - 2.8 * mm, top_y_pt - y1_mm * mm, ex_pt + 2.8 * mm, top_y_pt - y1_mm * mm)
        c.line(ex_pt - 2.8 * mm, top_y_pt - y2_mm * mm, ex_pt + 2.8 * mm, top_y_pt - y2_mm * mm)

        c.setFont("DejaVuBold", 5.6)
        if side == "left":
            c.drawString(ex_pt + 2.0 * mm, top_y_pt - (ym_mm - 1.5) * mm, "◄ УХО")
            c.setFont("DejaVu", 5.1)
            c.setFillColor(COL_MUTED)
            c.drawString(ex_pt + 2.0 * mm, top_y_pt - (ym_mm + 2.2) * mm, "под край")
        else:
            c.drawRightString(ex_pt - 2.0 * mm, top_y_pt - (ym_mm - 1.5) * mm, "УХО ►")
            c.setFont("DejaVu", 5.1)
            c.setFillColor(COL_MUTED)
            c.drawRightString(ex_pt - 2.0 * mm, top_y_pt - (ym_mm + 2.2) * mm, "под край")

    # Информационная панель под мордочкой внутри листа
    c.setFillColor(COL_ACCENT_SOFT)
    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.7)
    box_w = TILE_W - 16 * mm
    box_x = MARGIN + 8 * mm
    box_y = MARGIN + 8 * mm
    c.roundRect(box_x, box_y, box_w, 34 * mm, 2.5 * mm, stroke=1, fill=1)

    c.setFont("DejaVuBold", 8.2)
    c.setFillColor(COL_INK)
    c.drawCentredString(cx_pt, box_y + 27.5 * mm, "Сплошная = срез (+1 см припуск) · Пунктир = готовый контур (линия подгиба)")
    c.setFont("DejaVu", 7.3)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(cx_pt, box_y + 21.0 * mm, "Solid line = cut line (+1 cm / 3/8\" seam allowance) · Dashed line = finished edge (fold-under line)")
    c.drawCentredString(cx_pt, box_y + 13.5 * mm, "1. Сделайте надсечки на нижних скруглениях, подверните 1 см на изнанку по пунктиру и приутюжьте с изнанки.")
    c.drawCentredString(cx_pt, box_y + 8.0 * mm, "2. Вложите ровные основания ушек под верхние боковые края мордочки по меткам «УХО» и притачайте по периметру в 2–3 мм.")
    c.restoreState()


# ============================================================================
# Страницы мордочки со сгибом (для 40 см — 1 лист, для 45 см — A1 + A2)
# ============================================================================

def draw_muzzle_folded_content(c, cfg, dims, origin_x_pt, origin_y_pt, split_mode=False):
    mw = dims["muzzle_w_mm"]
    mh = dims["muzzle_h_mm"]
    sa = cfg["seam_mm"]

    stitch_half = build_muzzle_half_curve(mw, mh, offset_mm=0.0)
    cut_half = build_muzzle_half_curve(mw, mh, offset_mm=sa)

    c.saveState()
    c.setFillColor(COL_CORDUROY)
    c.setStrokeColor(COL_CUT)
    c.setLineWidth(1.5)
    draw_poly_from_origin(c, cut_half, origin_x_pt, origin_y_pt, fill=1, stroke=1)

    c.setStrokeColor(COL_SEAM)
    c.setLineWidth(0.95)
    c.setDash(5, 3.5)
    p = c.beginPath()
    for idx, (xm, ym) in enumerate(stitch_half):
        xp = origin_x_pt + xm * mm
        yp = origin_y_pt - ym * mm
        if idx == 0:
            p.moveTo(xp, yp)
        else:
            p.lineTo(xp, yp)
    c.drawPath(p, stroke=1, fill=0)
    c.setDash()

    fold_top_pt = origin_y_pt + sa * mm
    fold_bot_pt = origin_y_pt - (mh + sa) * mm
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(2.2)
    c.setDash([8, 4, 2, 4])
    c.line(origin_x_pt, fold_bot_pt, origin_x_pt, fold_top_pt)
    c.setDash()

    # Подпись СГИБ слева от оси сгиба
    c.saveState()
    fold_label_y = (origin_y_pt - mh * 0.25 * mm) if split_mode else ((fold_top_pt + fold_bot_pt) / 2.0)
    c.translate(origin_x_pt - 5.5 * mm, fold_label_y)
    c.rotate(90)
    c.setFont("DejaVuBold", 9.4)
    c.setFillColor(COL_ACCENT)
    c.drawCentredString(0, 0, "◀ СГИБ ТКАНИ · CUT ON FOLD ▶")
    c.restoreState()

    if split_mode:
        c.saveState()
        c.translate(origin_x_pt - 5.5 * mm, origin_y_pt - mh * 0.72 * mm)
        c.rotate(90)
        c.setFont("DejaVuBold", 9.4)
        c.setFillColor(COL_ACCENT)
        c.drawCentredString(0, 0, "◀ СГИБ ТКАНИ · CUT ON FOLD ▶")
        c.restoreState()

    # Долевая правее глаза, чтобы не задевать метку глаза
    grain_x_pt = origin_x_pt + (mw * 0.37) * mm
    grain_top = mh * 0.22 if split_mode else mh * 0.26
    grain_bot = mh * 0.44 if split_mode else mh * 0.74
    draw_grain_arrow(
        c,
        grain_x_pt,
        origin_y_pt - grain_bot * mm,
        origin_y_pt - grain_top * mm,
        "Долевая / Grainline",
        "рубчик вертикально" if not split_mode else "",
    )
    if split_mode:
        draw_grain_arrow(
            c,
            grain_x_pt,
            origin_y_pt - mh * 0.80 * mm,
            origin_y_pt - mh * 0.55 * mm,
            "Долевая / Grainline",
            "рубчик вертикально",
        )

    # Ориентир глаза ВПЛОТНУЮ к линии сгиба (зазор ~4–5 мм от центра, как на фото)
    r_rx, r_ry = dims["eye_r_rx"], dims["eye_r_ry"]
    eye_cx_mm = mw * 0.018 + (mw * 0.035) / 2.0 + r_rx
    eye_cy_mm = mh * 0.335
    eye_pts = [(x + eye_cx_mm, y + eye_cy_mm) for (x, y) in build_ellipse_pts(r_rx, r_ry)]
    c.setFillColor(colors.white)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.9)
    c.setDash(2.5, 2)
    draw_poly_from_origin(c, eye_pts, origin_x_pt, origin_y_pt, fill=1, stroke=1)
    c.setDash()

    # Пунктирный зрачок внутри (ближе к центру сгиба)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(0.8)
    c.setDash(2, 2)
    c.circle(
        origin_x_pt + (eye_cx_mm - r_rx * 0.32) * mm,
        origin_y_pt - (eye_cy_mm + r_ry * 0.04) * mm,
        dims["pupil_r"] * mm,
        stroke=1,
        fill=0,
    )
    c.setDash()

    c.setFont("DejaVuBold", 6.2)
    c.setFillColor(COL_ACCENT)
    c.drawCentredString(origin_x_pt + eye_cx_mm * mm, origin_y_pt - (eye_cy_mm - 2.0) * mm, "ориентир глаза")
    c.setFont("DejaVu", 5.8)
    c.drawCentredString(origin_x_pt + eye_cx_mm * mm, origin_y_pt - (eye_cy_mm + 2.2) * mm, "близко к центру")
    c.drawCentredString(origin_x_pt + eye_cx_mm * mm, origin_y_pt - (eye_cy_mm + r_ry + 3.5) * mm, "(лев. глаз чуть крупнее)")

    # Метка крепления уха на верхнем боковом крае мордочки (правый край)
    ear_edge_x_pt = origin_x_pt + (mw / 2.0 * 0.96) * mm
    draw_ear_attach_marker(c, ear_edge_x_pt, origin_y_pt, mh, side="right")

    # Разметка половины Y-ротика у оси сгиба внизу
    mouth_bot_mm = mh * 0.895
    mouth_fork_mm = mh * 0.815
    mouth_top_mm = mh * 0.770
    mouth_dx_mm = dims["mouth_w"] * 0.5
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.5)
    c.line(origin_x_pt, origin_y_pt - mouth_bot_mm * mm, origin_x_pt, origin_y_pt - mouth_fork_mm * mm)
    c.line(origin_x_pt, origin_y_pt - mouth_fork_mm * mm, origin_x_pt + mouth_dx_mm * mm, origin_y_pt - mouth_top_mm * mm)
    c.setFont("DejaVu", 6.6)
    c.setFillColor(COL_INK)
    c.drawString(origin_x_pt + 2.5 * mm, origin_y_pt - mouth_bot_mm * mm - 2.0 * mm, "метка Y-ротика (mouth)")

    # Текст внутри нижней половины детали
    tx = origin_x_pt + (mw * 0.21) * mm
    ty = origin_y_pt - (mh * 0.635) * mm
    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 10.5)
    c.drawCentredString(tx, ty + 8 * mm, "МОРДОЧКА / FACE")
    c.setFont("DejaVu", 7.4)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(tx, ty + 2.8 * mm, "1 дет. со сгибом · вельвет в рубчик")
    c.drawCentredString(tx, ty - 1.6 * mm, "1× cut on fold · beige corduroy")
    c.drawCentredString(tx, ty - 6.4 * mm, f"Готовая: {mw/10:.1f} × {mh/10:.1f} см")
    c.setFont("DejaVu", 6.4)
    c.setFillColor(COL_ACCENT)
    c.drawCentredString(tx, ty - 11.4 * mm, "Сплошная = срез (+1 см припуск)")
    c.drawCentredString(tx, ty - 15.2 * mm, "Пунктир = готовый контур (линия подгиба)")
    c.restoreState()


def draw_muzzle_single_page(c, cfg, dims, page_num, total_pages):
    draw_grid_bg(c)
    draw_page_chrome(c, cfg, page_num, total_pages, "Лист 2 · Мордочка (со сгибом) / Face")

    mh = dims["muzzle_h_mm"]
    sa = cfg["seam_mm"]
    total_h_mm = mh + 2 * sa

    origin_x_pt = MARGIN + 22 * mm
    top_pad_mm = (TILE_H / mm - total_h_mm) / 2.0
    origin_y_pt = (MARGIN + TILE_H) - (top_pad_mm + sa) * mm

    draw_muzzle_folded_content(c, cfg, dims, origin_x_pt, origin_y_pt, split_mode=False)

    c.saveState()
    bx = MARGIN + TILE_W - 60 * mm
    by = MARGIN + 7 * mm
    c.setFillColor(colors.white)
    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.6)
    c.roundRect(bx, by, 56 * mm, 33 * mm, 2 * mm, stroke=1, fill=1)
    c.setFont("DejaVuBold", 7.1)
    c.setFillColor(COL_INK)
    c.drawString(bx + 3.0 * mm, by + 27.5 * mm, "Как выкроить / How to cut:")
    c.setFont("DejaVu", 6.3)
    c.setFillColor(COL_MUTED)
    c.drawString(bx + 3.0 * mm, by + 22.0 * mm, "1. Сложите вельвет вдоль рубчика")
    c.drawString(bx + 3.0 * mm, by + 17.8 * mm, "   лицом внутрь (fold lengthwise).")
    c.drawString(bx + 3.0 * mm, by + 13.4 * mm, "2. Приложите линию СГИБА к сгибу.")
    c.drawString(bx + 3.0 * mm, by + 9.0 * mm, "3. Перенесите центр ротика и метки")
    c.drawString(bx + 3.0 * mm, by + 4.8 * mm, "   ушек на обе стороны (левый глаз")
    c.drawString(bx + 3.0 * mm, by + 1.2 * mm, "   крупнее правого, см. Лист 3).")
    c.restoreState()


def draw_muzzle_split_pages(c, cfg, dims, total_pages):
    """Для 45 см мордочка разбита пополам по y_join_mm на лист A1 (верх) и A2 (низ)."""
    mh = dims["muzzle_h_mm"]
    join_y_mm = mh * 0.49

    origin_x_pt = MARGIN + 22 * mm

    for part_idx, (code, label, join_y_pt, clip_rect) in enumerate([
        (
            "A1",
            "Лист 2 (A1 Верх) · Мордочка / Face Top",
            MARGIN + 22 * mm,
            (MARGIN, MARGIN + 22 * mm, TILE_W, TILE_H - 22 * mm),
        ),
        (
            "A2",
            "Лист 3 (A2 Низ) · Мордочка / Face Bottom",
            MARGIN + TILE_H - 22 * mm,
            (MARGIN, MARGIN, TILE_W, TILE_H - 22 * mm),
        ),
    ]):
        draw_grid_bg(c)
        draw_page_chrome(c, cfg, 2 + part_idx, total_pages, label)

        origin_y_pt = join_y_pt + join_y_mm * mm

        c.saveState()
        clip = c.beginPath()
        clip.rect(*clip_rect)
        c.clipPath(clip, stroke=0, fill=0)
        draw_muzzle_folded_content(c, cfg, dims, origin_x_pt, origin_y_pt, split_mode=True)
        c.restoreState()

        c.saveState()
        c.setStrokeColor(COL_ACCENT)
        c.setLineWidth(1.0)
        c.setDash(6, 3)
        c.line(MARGIN, join_y_pt, MARGIN + TILE_W, join_y_pt)
        c.setDash()

        c.setStrokeColor(COL_INK)
        c.setLineWidth(0.9)
        for cx in (MARGIN + 10 * mm, origin_x_pt, MARGIN + TILE_W - 14 * mm):
            c.circle(cx, join_y_pt, 2.5 * mm, stroke=1, fill=0)
            c.line(cx - 4 * mm, join_y_pt, cx + 4 * mm, join_y_pt)
            c.line(cx, join_y_pt - 4 * mm, cx, join_y_pt + 4 * mm)

        c.setFont("DejaVuBold", 11)
        c.setFillColor(COL_ACCENT)
        c.drawString(MARGIN + 5 * mm, MARGIN + TILE_H - 9 * mm, f"Лист {code}")
        c.setFont("DejaVuBold", 7.6)
        if code == "A1":
            c.drawCentredString(
                MARGIN + TILE_W / 2,
                join_y_pt - 6 * mm,
                "▼ ЛИНИЯ СКЛЕЙКИ A1 / A2 — обрежьте по пунктиру и совместите кресты с листом A2 ▼",
            )
        else:
            c.drawCentredString(
                MARGIN + TILE_W / 2,
                join_y_pt + 4.5 * mm,
                "▲ ЛИНИЯ СКЛЕЙКИ A1 / A2 — приклейте под лист A1, совместив кресты и линию СГИБА ▲",
            )
        c.restoreState()

        c.showPage()


# ============================================================================
# Лист деталей: Ухо с ровным прямым основанием, глаза, зрачки и Y-ротик
# ============================================================================

def draw_corner_template(c, r_cut_mm, sa_mm, x0_pt, y0_pt, side_mm):
    """
    Лекало скругления 4 углов квадрата подушки (масштаб 1:1).
    Скругляется верхний левый угол квадрата (x0_pt, y0_pt + side_pt):
      - две прямые стороны (левая вертикаль и верхняя горизонталь) с пунктирным уголком 90° для выравнивания по краю ткани;
      - сплошная плавная дуга среза радиусом r_cut_mm (с припуском 1 см);
      - концентрическая пунктирная дуга строчки на 1 см внутрь.
    """
    side_pt = side_mm * mm
    r_cut_pt = r_cut_mm * mm
    sa_pt = sa_mm * mm
    r_stitch_pt = max(5.0, r_cut_mm - sa_mm) * mm

    cx = x0_pt + r_cut_pt
    cy = y0_pt + side_pt - r_cut_pt
    steps = 48

    c.saveState()

    # 1. Тело лекала (сплошная линия среза с заливкой)
    p_cut = c.beginPath()
    p_cut.moveTo(x0_pt, y0_pt)
    p_cut.lineTo(x0_pt + side_pt, y0_pt)
    p_cut.lineTo(x0_pt + side_pt, y0_pt + side_pt)
    p_cut.lineTo(cx, y0_pt + side_pt)
    for i in range(steps + 1):
        ang = math.pi / 2.0 + (math.pi / 2.0) * (i / steps)
        p_cut.lineTo(cx + r_cut_pt * math.cos(ang), cy + r_cut_pt * math.sin(ang))
    p_cut.close()
    c.setFillColor(COL_ACCENT_SOFT)
    c.setStrokeColor(COL_CUT)
    c.setLineWidth(1.45)
    c.drawPath(p_cut, stroke=1, fill=1)

    # 2. Исходный прямой угол 90° ткани (ориентир для совмещения со всеми 4 углами квадрата)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.9)
    c.setDash(3, 2)
    c.line(x0_pt, cy, x0_pt, y0_pt + side_pt)
    c.line(x0_pt, y0_pt + side_pt, cx, y0_pt + side_pt)
    c.setDash()
    # Значок прямого угла 3.5×3.5 мм
    c.setLineWidth(0.7)
    c.line(x0_pt + 3.5 * mm, y0_pt + side_pt, x0_pt + 3.5 * mm, y0_pt + side_pt - 3.5 * mm)
    c.line(x0_pt, y0_pt + side_pt - 3.5 * mm, x0_pt + 3.5 * mm, y0_pt + side_pt - 3.5 * mm)

    # Короткая подпись прямых краёв-ориентиров
    c.setFont("DejaVu", 5.2)
    c.setFillColor(COL_ACCENT)
    c.saveState()
    c.translate(x0_pt - 2.2 * mm, y0_pt + side_pt * 0.5)
    c.rotate(90)
    c.drawCentredString(0, 0, "край ткани / edge")
    c.restoreState()

    # 3. Пунктирная линия строчки (на 1 см внутрь)
    p_st = c.beginPath()
    p_st.moveTo(x0_pt + side_pt, y0_pt + side_pt - sa_pt)
    p_st.lineTo(cx, y0_pt + side_pt - sa_pt)
    for i in range(steps + 1):
        ang = math.pi / 2.0 + (math.pi / 2.0) * (i / steps)
        p_st.lineTo(cx + r_stitch_pt * math.cos(ang), cy + r_stitch_pt * math.sin(ang))
    p_st.lineTo(x0_pt + sa_pt, y0_pt)
    c.setStrokeColor(COL_SEAM)
    c.setLineWidth(0.95)
    c.setDash(5, 3.5)
    c.drawPath(p_st, stroke=1, fill=0)
    c.setDash()

    # 4. Центр дуги + стрелка радиуса R под 160° (вдоль нижней-левой части, чтобы не задевать подпись R)
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.75)
    c.line(cx - 1.6 * mm, cy, cx + 1.6 * mm, cy)
    c.line(cx, cy - 1.6 * mm, cx, cy + 1.6 * mm)
    ray_ang = math.radians(160.0)
    arc_x = cx + r_cut_pt * math.cos(ray_ang)
    arc_y = cy + r_cut_pt * math.sin(ray_ang)
    c.line(cx, cy, arc_x, arc_y)

    # Текст радиусов в свободной центральной-правой зоне лекала (строго выше крестика и луча)
    c.setFillColor(COL_ACCENT)
    c.setFont("DejaVuBold", 7.8)
    c.drawRightString(x0_pt + side_pt - 2.8 * mm, y0_pt + 20.5 * mm, f"R = {r_cut_mm/10:.1f} см")
    c.setFont("DejaVu", 5.3)
    c.setFillColor(COL_MUTED)
    c.drawRightString(x0_pt + side_pt - 2.8 * mm, y0_pt + 16.0 * mm, f"строчка R = {(r_cut_mm-sa_mm)/10:.1f} см")

    # 5. Двуязычная подпись справа от лекала (в пределах левой колонки)
    tx = x0_pt + side_pt + 3.8 * mm
    ty = y0_pt + side_pt - 4.5 * mm
    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.5)
    c.drawString(tx, ty, "ЛЕКАЛО УГЛА")
    c.setFont("DejaVuBold", 6.5)
    c.setFillColor(COL_ACCENT)
    c.drawString(tx, ty - 3.9 * mm, "CORNER TEMPLATE")

    c.setFont("DejaVu", 5.7)
    c.setFillColor(COL_MUTED)
    caption_lines = [
        "(приложить к 4 углам",
        "квадрата и обвести ·",
        "align with all 4 corners",
        "of the square)",
    ]
    for idx, line in enumerate(caption_lines):
        c.drawString(tx, ty - 8.4 * mm - idx * 3.5 * mm, line)

    # Короткая легенда с векторными штрихами (срез и строчка)
    leg1_y = ty - 24.5 * mm
    leg2_y = ty - 28.5 * mm
    c.setStrokeColor(COL_CUT)
    c.setLineWidth(1.4)
    c.line(tx, leg1_y + 1.0 * mm, tx + 6.5 * mm, leg1_y + 1.0 * mm)
    c.setFillColor(COL_INK)
    c.setFont("DejaVu", 5.6)
    c.drawString(tx + 8.0 * mm, leg1_y, "срез (+1 см припуск)")

    c.setStrokeColor(COL_SEAM)
    c.setLineWidth(0.95)
    c.setDash(2.4, 1.6)
    c.line(tx, leg2_y + 1.0 * mm, tx + 6.5 * mm, leg2_y + 1.0 * mm)
    c.setDash()
    c.setFillColor(COL_SEAM)
    c.drawString(tx + 8.0 * mm, leg2_y, "строчка (1 см внутрь)")

    c.restoreState()


def draw_details_page(c, cfg, dims, page_num, total_pages):
    draw_grid_bg(c)
    draw_page_chrome(c, cfg, page_num, total_pages, f"Лист {page_num} · Ухо, глаза, ротик и лекало угла")

    sa = cfg["seam_mm"]
    ear_len = dims["ear_len_mm"]
    ear_w = dims["ear_w_mm"]

    # Левая колонка: УХО с ровным прямым срезом основания (вверху)
    ear_stitch_horiz = build_ear_curve(ear_len, ear_w, offset_mm=0.0)
    ear_cut_horiz = build_ear_curve(ear_len, ear_w, offset_mm=sa)
    ear_stitch = [(-ym, xm) for (xm, ym) in ear_stitch_horiz]
    ear_cut = [(-ym, xm) for (xm, ym) in ear_cut_horiz]

    ear_cx_pt = MARGIN + 52 * mm
    is_xl = cfg["size_cm"] >= 45
    ear_top_pt = MARGIN + TILE_H - (18.2 if is_xl else 17.5) * mm

    c.saveState()
    c.setFillColor(COL_CORDUROY)
    c.setStrokeColor(COL_CUT)
    c.setLineWidth(1.5)
    draw_poly_from_origin(c, ear_cut, ear_cx_pt, ear_top_pt, fill=1, stroke=1)

    c.setStrokeColor(COL_SEAM)
    c.setLineWidth(0.95)
    c.setDash(5, 3.5)
    draw_poly_from_origin(c, ear_stitch, ear_cx_pt, ear_top_pt, fill=0, stroke=1)
    c.setDash()

    # Чёткая метка складки/защипа по центру ровного прямого основания
    flat_top_y_pt = ear_top_pt + sa * mm
    pleat_dx = ear_w * 0.16 * mm
    c.setStrokeColor(COL_ACCENT)
    c.setFillColor(COL_ACCENT)
    c.setLineWidth(1.3)
    c.line(ear_cx_pt, flat_top_y_pt + 1.8 * mm, ear_cx_pt, ear_top_pt - 7 * mm)
    c.line(ear_cx_pt - pleat_dx, flat_top_y_pt + 1.4 * mm, ear_cx_pt - pleat_dx, ear_top_pt - 5 * mm)
    c.line(ear_cx_pt + pleat_dx, flat_top_y_pt + 1.4 * mm, ear_cx_pt + pleat_dx, ear_top_pt - 5 * mm)

    ay = flat_top_y_pt - 3.5 * mm
    c.line(ear_cx_pt - pleat_dx - 5 * mm, ay, ear_cx_pt - 2 * mm, ay)
    c.line(ear_cx_pt + pleat_dx + 5 * mm, ay, ear_cx_pt + 2 * mm, ay)

    c.setFont("DejaVuBold", 6.2)
    c.drawCentredString(ear_cx_pt, flat_top_y_pt + 4.5 * mm, "РОВНЫЙ СРЕЗ ОСНОВАНИЯ · ЗАЩИП 1–1.5 СМ ПО ЦЕНТРУ")
    c.setFont("DejaVu", 5.8)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(ear_cx_pt, flat_top_y_pt + 1.8 * mm, "Flat open base · pinch center pleat & tuck under face edge")

    draw_grain_arrow(
        c,
        ear_cx_pt,
        ear_top_pt - ear_len * 0.46 * mm,
        ear_top_pt - ear_len * 0.14 * mm,
        "Долевая / Grain",
    )

    is_small_ear = cfg["size_cm"] <= 30
    label_y = ear_top_pt - ear_len * 0.59 * mm
    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 8.0 if is_small_ear else 9.2)
    c.drawCentredString(ear_cx_pt, label_y, "УХО / EAR")
    c.setFont("DejaVu", 5.9 if is_small_ear else 6.6)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(ear_cx_pt, label_y - 4.0 * mm, "2 дет. вельвет + 2 дет. букле")
    c.setFont("DejaVu", 5.8 if is_small_ear else 6.5)
    c.drawCentredString(ear_cx_pt, label_y - 7.8 * mm, f"{ear_len/10:.1f} × {ear_w/10:.1f} см (+1 см)")
    c.setFont("DejaVu", 5.4 if is_small_ear else 6.0)
    c.drawCentredString(ear_cx_pt, label_y - 11.4 * mm, "Основание не зашивать!")
    c.restoreState()

    # Лекало скругления 4 углов квадратной наволочки (внизу слева, 1:1)
    r_cut_mm = cfg["corner_r_mm"]
    side_mm = min(r_cut_mm + 4.5, 49.5 if is_xl else 51.0)
    draw_corner_template(
        c,
        r_cut_mm=r_cut_mm,
        sa_mm=sa,
        x0_pt=MARGIN + 7.0 * mm,
        y0_pt=MARGIN + 2.0 * mm,
        side_mm=side_mm,
    )

    # Правая колонка: ГЛАЗА, ЗРАЧКИ И Y-РОТИК
    right_cx_pt = MARGIN + 144 * mm
    cur_y_pt = MARGIN + TILE_H - (7.0 if is_xl else 10.5) * mm
    block_gap_mm = 7.6 if is_xl else 12.2
    lbl_d1 = 3.3 if is_xl else 3.8
    lbl_d2 = 6.2 if is_xl else 7.1

    c.saveState()
    c.setFont("DejaVuBold", 8.6)
    c.setFillColor(COL_INK)
    c.drawCentredString(right_cx_pt, cur_y_pt, "ГЛАЗА И ЗРАЧКИ (фетр)")
    c.setFont("DejaVu", 6.8)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(right_cx_pt, cur_y_pt - 3.3 * mm, "White & black felt · 0 mm SA")
    cur_y_pt -= (6.2 if is_xl else 7.5) * mm

    # 1. Левый белый глаз
    l_rx, l_ry = dims["eye_l_rx"], dims["eye_l_ry"]
    eye_l_cy = cur_y_pt - l_ry * mm
    c.setFillColor(colors.white)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    c.ellipse(right_cx_pt - l_rx * mm, eye_l_cy - l_ry * mm, right_cx_pt + l_rx * mm, eye_l_cy + l_ry * mm, stroke=1, fill=1)

    p_r = dims["pupil_r"]
    px_l = right_cx_pt + (l_rx * 0.44) * mm
    py_l = eye_l_cy - (l_ry * 0.06) * mm
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.75)
    c.setDash(2.5, 2)
    c.circle(px_l, py_l, p_r * mm, stroke=1, fill=0)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.1)
    c.drawCentredString(right_cx_pt, eye_l_cy - l_ry * mm - lbl_d1 * mm, "ЛЕВЫЙ ГЛАЗ / LEFT EYE (1 дет.)")
    c.setFont("DejaVu", 6.5)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(right_cx_pt, eye_l_cy - l_ry * mm - lbl_d2 * mm, f"{l_rx*2/10:.1f} × {l_ry*2/10:.1f} см · белый фетр")

    cur_y_pt = eye_l_cy - l_ry * mm - block_gap_mm * mm

    # 2. Правый белый глаз
    r_rx, r_ry = dims["eye_r_rx"], dims["eye_r_ry"]
    eye_r_cy = cur_y_pt - r_ry * mm
    c.setFillColor(colors.white)
    c.setStrokeColor(COL_INK)
    c.setLineWidth(1.3)
    c.ellipse(right_cx_pt - r_rx * mm, eye_r_cy - r_ry * mm, right_cx_pt + r_rx * mm, eye_r_cy + r_ry * mm, stroke=1, fill=1)

    px_r = right_cx_pt - (r_rx * 0.32) * mm
    py_r = eye_r_cy - (r_ry * 0.04) * mm
    c.setStrokeColor(COL_ACCENT)
    c.setLineWidth(0.75)
    c.setDash(2.5, 2)
    c.circle(px_r, py_r, p_r * mm, stroke=1, fill=0)
    c.setDash()

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.1)
    c.drawCentredString(right_cx_pt, eye_r_cy - r_ry * mm - lbl_d1 * mm, "ПРАВЫЙ ГЛАЗ / RIGHT EYE (1 дет.)")
    c.setFont("DejaVu", 6.5)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(right_cx_pt, eye_r_cy - r_ry * mm - lbl_d2 * mm, f"{r_rx*2/10:.1f} × {r_ry*2/10:.1f} см · белый фетр")

    cur_y_pt = eye_r_cy - r_ry * mm - block_gap_mm * mm

    # 3. Два чёрных зрачка
    pupils_cy = cur_y_pt - p_r * mm
    gap = max(18 * mm, p_r * 2.7 * mm)
    c.setFillColor(COL_INK)
    c.setStrokeColor(COL_INK)
    c.circle(right_cx_pt - gap / 2, pupils_cy, p_r * mm, stroke=1, fill=1)
    c.circle(right_cx_pt + gap / 2, pupils_cy, p_r * mm, stroke=1, fill=1)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.1)
    c.drawCentredString(right_cx_pt, pupils_cy - p_r * mm - lbl_d1 * mm, "ЗРАЧКИ / PUPILS (2 дет. чёрный фетр)")
    c.setFont("DejaVu", 6.5)
    c.setFillColor(COL_MUTED)
    c.drawCentredString(right_cx_pt, pupils_cy - p_r * mm - lbl_d2 * mm, f"Ø {p_r*2/10:.1f} см ({p_r*2/25.4:.2f}\") · без припусков")

    cur_y_pt = pupils_cy - p_r * mm - block_gap_mm * mm

    # 4. Шаблон Y-ротика 1:1
    mw_mm = dims["mouth_w"]
    mh_mm = dims["mouth_h"]
    box_w = max(56 * mm, mw_mm * mm + 16 * mm)
    box_h = mh_mm * mm + (5.5 if is_xl else 8.0) * mm
    mouth_cy = cur_y_pt - box_h / 2

    c.setFillColor(COL_ACCENT_SOFT)
    c.setStrokeColor(COL_CORDUROY_RIB)
    c.setLineWidth(0.7)
    c.roundRect(right_cx_pt - box_w / 2, mouth_cy - box_h / 2, box_w, box_h, 2.5 * mm, stroke=1, fill=1)

    stem_bot = mouth_cy - (mh_mm * 0.36) * mm
    fork_y = mouth_cy + (mh_mm * 0.14) * mm
    arm_y = mouth_cy + (mh_mm * 0.44) * mm
    arm_dx = (mw_mm * 0.5) * mm

    c.setStrokeColor(COL_INK)
    c.setLineWidth(2.2)
    c.setLineCap(1)
    c.line(right_cx_pt, stem_bot, right_cx_pt, fork_y)
    c.line(right_cx_pt, fork_y, right_cx_pt - arm_dx, arm_y)
    c.line(right_cx_pt, fork_y, right_cx_pt + arm_dx, arm_y)

    c.setFillColor(COL_INK)
    c.setFont("DejaVuBold", 7.1)
    c.drawCentredString(right_cx_pt, mouth_cy - box_h / 2 - lbl_d1 * mm, "ШАБЛОН Y-РОТИКА 1:1 / MOUTH")
    c.setFont("DejaVu", 6.5)
    c.setFillColor(COL_MUTED)
    dist_cm = round(dims["muzzle_h_mm"] * 0.105 / 10.0, 1)
    c.drawCentredString(right_cx_pt, mouth_cy - box_h / 2 - lbl_d2 * mm, f"Низ стежка на {dist_cm:.1f} см выше низа мордочки")

    c.restoreState()


def generate_pdf_for_size(cfg):
    out_path = os.path.join(OUT_DIR, cfg["filename"])
    dims = get_piece_dims(cfg["size_cm"])
    total_pages = 4 if cfg["muzzle_split"] else 3

    c = canvas.Canvas(out_path, pagesize=A4)
    c.setTitle(f"Square Sheep Pillow {cfg['size_cm']}cm Pattern (A4 1:1)")
    c.setAuthor("Уютная мастерская / vika01083515559.github.io/square-sheep-pillow")
    c.setSubject(f"Free sewing pattern A4 100% scale - {cfg['size_cm']}x{cfg['size_cm']} cm ({APP_VERSION})")

    draw_cover_page(c, cfg, dims, total_pages)
    c.showPage()

    if cfg["muzzle_full"]:
        draw_muzzle_full_page(c, cfg, dims, 2, total_pages)
        c.showPage()
        last_page = 3
    elif cfg["muzzle_split"]:
        draw_muzzle_split_pages(c, cfg, dims, total_pages)
        last_page = 4
    else:
        draw_muzzle_single_page(c, cfg, dims, 2, total_pages)
        c.showPage()
        last_page = 3

    draw_details_page(c, cfg, dims, last_page, total_pages)
    c.showPage()
    c.save()
    return out_path


def dump_svg_paths():
    """Генерирует синхронные SVG-пути для веб-превью (в координатах 0..100)."""
    full_m_pts = build_muzzle_full_curve(56.7, 61.3, offset_mm=0.0, steps=48)
    full_m = [(x + 50.0, y + 19.35) for (x, y) in full_m_pts]
    m_path = "M " + " L ".join(f"{x:.2f} {y:.2f}" for x, y in full_m) + " Z"

    ear_pts = build_ear_curve(42.5, 18.0, offset_mm=0.0, steps=40)
    e_path = "M " + " L ".join(f"{x + 4:.2f} {y + 15:.2f}" for x, y in ear_pts) + " Z"

    print(json.dumps({"muzzlePath": m_path, "earPath": e_path}, ensure_ascii=False, indent=2))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dump-svg", action="store_true", help="Вывести SVG-пути для app.js")
    args = parser.parse_args()

    if args.dump_svg:
        dump_svg_paths()
        return

    for cfg in SIZES:
        path = generate_pdf_for_size(cfg)
        size_kb = os.path.getsize(path) / 1024.0
        print(f"OK: {os.path.relpath(path, BASE_DIR)} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
