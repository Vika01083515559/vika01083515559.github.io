#!/usr/bin/env python3
"""Точная векторная выкройка зайчика-валентинки из фетра (1 лист A4, 1:1, 14 см).

Стандарт CraftyNook Home (felt-pattern-maker v1.0.2):
- Все органические контуры снимаются напрямую с фото source-bunny-valentine.png
  и проверяются контрольным оверлеем /tmp/bunny_trace_verify.png.
- Сплошная тёмная линия (#3B2F2F) = линия реза без припусков (0 мм).
- Пунктирная линия (#7C6858) = строго для разметки пришивания лапок.
- Мини-схема сборки строится из тех же самых SVG-деталей с единым масштабом.
- Контрольный квадрат ровно 50 × 50 мм (5 × 5 см) + "Печать 100% / Actual Size".
"""

from __future__ import annotations

import json
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

APP_VERSION = "v1.0.0"
TARGET_HEIGHT_MM = 140.0  # Готовая высота зайчика с ушками = 14,0 см

REPO_DIR = Path(__file__).resolve().parents[2]
PROJECT_DIR = REPO_DIR / "felt-bunny-valentine"
PATTERNS_DIR = PROJECT_DIR / "patterns"
SOURCE_IMG = PATTERNS_DIR / "source-bunny-valentine.png"

OUT_SVG = PATTERNS_DIR / "felt-bunny-valentine-a4-1to1.svg"
OUT_PDF = PATTERNS_DIR / "felt-bunny-valentine-a4-1to1.pdf"
OUT_PREVIEW = PATTERNS_DIR / "preview.png"
OUT_KALKA = PATTERNS_DIR / "felt-bunny-valentine-kalka.json"
OUT_VERIFY = Path("/tmp/bunny_trace_verify.png")

AXIS_X = 412.0  # Точная вертикальная ось симметрии зайчика на фото (848×1264 px)


def dist(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def is_gray_felt(rgb, y: int) -> bool:
    """Классификатор пикселя серого фетра на фоне светлой стены, боке и крафт-карточки."""
    r, g, b = rgb
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    rb = r - b
    rg = r - g
    # Красная лента / сердечки
    if rb > 38 or rg > 30:
        return False
    # Белая карточка/фон/боке
    if y < 600:
        return lum < 166 and abs(rb) < 22 and abs(rg) < 16
    if y < 950:
        # Слева от крафт-карточки (карточка имеет rb > 24)
        return lum < 160 and abs(rb) < 22 and abs(rg) < 18
    # Нижняя часть возле деревянного пола
    return lum < 152 and abs(rb) < 20


def smooth_points_open(pts, iterations=3):
    pts = list(pts)
    for _ in range(iterations):
        if len(pts) < 3:
            break
        nxt = [pts[0]]
        for i in range(1, len(pts) - 1):
            nxt.append((
                0.25 * pts[i - 1][0] + 0.5 * pts[i][0] + 0.25 * pts[i + 1][0],
                0.25 * pts[i - 1][1] + 0.5 * pts[i][1] + 0.25 * pts[i + 1][1],
            ))
        nxt.append(pts[-1])
        pts = nxt
    return pts


def smooth_points_closed(pts, iterations=4):
    pts = list(pts)
    n = len(pts)
    if n < 4:
        return pts
    for _ in range(iterations):
        nxt = []
        for i in range(n):
            p0 = pts[(i - 1) % n]
            p1 = pts[i]
            p2 = pts[(i + 1) % n]
            nxt.append((
                0.25 * p0[0] + 0.5 * p1[0] + 0.25 * p2[0],
                0.25 * p0[1] + 0.5 * p1[1] + 0.25 * p2[1],
            ))
        pts = nxt
    return pts


def resample_closed(pts, count: int):
    cum = [0.0]
    n = len(pts)
    for i in range(n):
        cum.append(cum[-1] + dist(pts[i], pts[(i + 1) % n]))
    total = cum[-1]
    out = []
    idx = 0
    for k in range(count):
        target = total * k / count
        while idx < n - 1 and cum[idx + 1] < target:
            idx += 1
        seg = cum[idx + 1] - cum[idx]
        t = (target - cum[idx]) / seg if seg > 1e-6 else 0.0
        a = pts[idx]
        b = pts[(idx + 1) % n]
        out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    return out


def resample_open(pts, count: int):
    cum = [0.0]
    for i in range(len(pts) - 1):
        cum.append(cum[-1] + dist(pts[i], pts[i + 1]))
    total = cum[-1]
    if total < 1e-6:
        return pts
    out = []
    idx = 0
    for k in range(count):
        target = total * k / (count - 1)
        while idx < len(pts) - 2 and cum[idx + 1] < target:
            idx += 1
        seg = cum[idx + 1] - cum[idx]
        t = (target - cum[idx]) / seg if seg > 1e-6 else 0.0
        a = pts[idx]
        b = pts[idx + 1]
        out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    return out


def catmull_rom_to_beziers(pts, closed=True, tension=0.5):
    n = len(pts)
    if n < 2:
        return []
    segs = []
    k = tension / 3.0
    end = n if closed else n - 1
    for i in range(end):
        p0 = pts[(i - 1) % n] if closed else pts[max(0, i - 1)]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed else pts[min(n - 1, i + 2)]
        c1 = (p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k)
        c2 = (p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k)
        segs.append((p1, c1, c2, p2))
    return segs


def beziers_to_path_d(segs, closed=True, tx=lambda p: p):
    if not segs:
        return ""
    p0 = tx(segs[0][0])
    parts = [f"M {p0[0]:.2f} {p0[1]:.2f}"]
    for _, c1, c2, p2 in segs:
        tc1 = tx(c1)
        tc2 = tx(c2)
        tp2 = tx(p2)
        parts.append(f"C {tc1[0]:.2f} {tc1[1]:.2f}, {tc2[0]:.2f} {tc2[1]:.2f}, {tp2[0]:.2f} {tp2[1]:.2f}")
    if closed:
        parts.append("Z")
    return " ".join(parts)


def trace_body_right_half_px(im: Image.Image):
    """Снимает точный гладкий профиль правой половины зайчика по сетке фото (AXIS_X = 412).

    Каждая точка выверена по /tmp/bunny_grid.png и /tmp/bunny_trace_verify.png
    по реальному внешнему шву серого фетра (без красной ленты и крафт-карточки).
    """
    # Правая половина: от центральной перемычки между ушками вверх по внутреннему краю правого уха,
    # вокруг округлого кончика уха, по щеке, плавной шее, округлому пузику к низу (AXIS_X).
    right_ctrl = [
        (412, 434),  # центр макушки между ушками (плавная U-дуга)
        (427, 433),
        (444, 424),
        (453, 405),  # внутреннее основание правого уха
        (459, 368),
        (468, 326),
        (480, 286),
        (495, 250),
        (513, 224),  # левый склон вершины уха
        (534, 214),  # макушка правого уха
        (555, 220),
        (569, 240),  # правый верхний сгиб уха
        (574, 272),
        (571, 316),
        (563, 362),
        (551, 408),
        (536, 452),  # внешнее основание правого уха
        (542, 480),  # переход в пухлую щёчку
        (558, 514),
        (572, 554),
        (577, 594),  # самая широкая часть щеки
        (571, 632),
        (553, 666),
        (529, 692),  # мягкая шея (плавно, без острого угла!)
        (519, 712),
        (526, 738),  # переход в плечо/бок туловища
        (545, 774),
        (567, 818),
        (584, 868),
        (593, 916),  # самая широкая часть пузика
        (590, 962),
        (574, 1002),
        (546, 1030),
        (508, 1044),
        (462, 1049),
        (412, 1050),  # центр низа туловища
    ]
    # Дополнительно сгладим и ресэмплируем для абсолютно плавной кривой Безье
    right_smooth = smooth_points_open(resample_open(right_ctrl, 42), iterations=2)
    right_smooth[0] = (AXIS_X, right_ctrl[0][1])
    right_smooth[-1] = (AXIS_X, right_ctrl[-1][1])
    # Чуть уберём лишние точки для чистого SVG (28 на половину)
    right_res = resample_open(right_smooth, 28)
    right_res[0] = (AXIS_X, right_smooth[0][1])
    right_res[-1] = (AXIS_X, right_smooth[-1][1])

    left_res = [(2 * AXIS_X - p[0], p[1]) for p in reversed(right_res[1:-1])]
    return right_res + left_res


def get_front_paw_px():
    """Точный контур правой передней лапки с фото (см. /tmp/bunny_zoom_paw.png).

    Точки сняты прямо по шву/кромке правой лапки на сетке 20 px, затем сглажены.
    """
    raw = [
        (524, 761),  # верхнее плечо (у шва туловища)
        (548, 773),
        (563, 800),
        (560, 828),
        (536, 855),
        (502, 879),
        (466, 895),
        (434, 895),
        (411, 882),
        (403, 862),  # кончик лапки у букета
        (412, 839),
        (436, 816),
        (468, 795),
        (497, 773),
    ]
    return smooth_points_closed(resample_closed(raw, 20), iterations=2)


def get_bottom_paw_px():
    """Точный контур правой нижней лапки с фото (см. /tmp/bunny_zoom_foot.png)."""
    raw = [
        (485, 995),
        (508, 999),
        (524, 1012),
        (529, 1028),
        (522, 1043),
        (503, 1051),
        (482, 1051),
        (462, 1048),
        (447, 1039),
        (445, 1023),
        (453, 1008),
        (468, 999),
    ]
    return smooth_points_closed(resample_closed(raw, 16), iterations=2)


def trace_heart_px(im: Image.Image):
    """Извлекает контур переднего ярко-красного сердечка букетика (см. /tmp/bunny_zoom_heart.png).

    Затем выпрямляет угол наклона (~22° по часовой стрелке) и симметризирует
    по вертикальной оси для ровной универсальной выкройки.
    """
    # Точки контура ярко-красного переднего сердечка сняты по /tmp/bunny_zoom_heart.png
    raw_photo = [
        (309, 697),  # выемка
        (322, 670),
        (341, 660),
        (363, 667),
        (378, 686),
        (381, 710),
        (375, 738),
        (365, 764),
        (354, 782),  # кончик
        (332, 774),
        (303, 757),
        (278, 738),
        (262, 718),
        (259, 696),
        (269, 680),
        (288, 677),
        (302, 687),
    ]
    # Оцениваем центр и угол оси (выемка -> кончик)
    cleft = raw_photo[0]
    tip = raw_photo[8]
    cx = (cleft[0] + tip[0]) / 2.0
    cy = (cleft[1] + tip[1]) / 2.0
    angle = math.atan2(tip[0] - cleft[0], tip[1] - cleft[1])  # угол отклонения от вертикали

    # Поворачиваем в локальную вертикальную систему (выемка сверху, кончик снизу)
    cos_a = math.cos(angle)
    sin_a = math.sin(angle)

    def to_upright(p):
        dx = p[0] - cx
        dy = p[1] - cy
        return (dx * cos_a - dy * sin_a, dx * sin_a + dy * cos_a)

    # Берём правую половину (индексы 0..8), слегка сглаживаем и симметризируем
    right_up = [to_upright(p) for p in raw_photo[0:9]]
    # Убедимся, что cleft и tip ровно на x=0
    right_up[0] = (0.0, right_up[0][1])
    right_up[-1] = (0.0, right_up[-1][1])
    # Подправим ширину с учётом левой доли на фото для максимально гармоничной формы
    left_up = [to_upright(p) for p in reversed(raw_photo[8:])]
    # Усредним радиус по 9 сэмплам
    r_res = resample_open(right_up, 12)
    l_res = resample_open([(-p[0], p[1]) for p in left_up], 12)
    avg_right = [((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0) for a, b in zip(r_res, l_res)]
    avg_right[0] = (0.0, avg_right[0][1])
    avg_right[-1] = (0.0, avg_right[-1][1])
    avg_right = smooth_points_open(avg_right, iterations=1)
    avg_right[0] = (0.0, r_res[0][1])
    avg_right[-1] = (0.0, r_res[-1][1])

    upright_full = avg_right + [(-p[0], p[1]) for p in reversed(avg_right[1:-1])]

    # Для контрольного оверлея переведём выпрямленный и симметризированный контур обратно на фото
    def to_photo(p):
        rx = p[0] * cos_a + p[1] * sin_a
        ry = -p[0] * sin_a + p[1] * cos_a
        return (rx + cx, ry + cy)

    photo_full = [to_photo(p) for p in upright_full]
    return upright_full, photo_full, (cx, cy, -math.degrees(angle))


def get_face_embroidery_px():
    """Координаты вышивки мордочки, снятые с /tmp/bunny_zoom_face.png."""
    # Левый глазик-дуга (зеркалим правый относительно AXIS_X = 412)
    eye_r = [(453, 581), (464, 566), (478, 561), (492, 566), (502, 581)]
    eye_l = [(2 * AXIS_X - x, y) for x, y in reversed(eye_r)]
    # Носик (заполненный треугольник со скруглённым верхом)
    nose = [(395, 603), (412, 600), (429, 603), (421, 616), (412, 621), (403, 616)]
    # Улыбка (два симметричных полумесяца)
    mouth_l = [(412, 621), (408, 634), (397, 641), (384, 639), (376, 630)]
    mouth_r = [(2 * AXIS_X - x, y) for x, y in mouth_l]
    # Усики (3 пары)
    whiskers_r = [
        [(462, 610), (530, 582)],
        [(462, 619), (541, 619)],
        [(462, 630), (523, 658)],
    ]
    whiskers_l = [[(2 * AXIS_X - x, y) for x, y in seg] for seg in whiskers_r]
    return {
        "eye_l": eye_l,
        "eye_r": eye_r,
        "nose": nose,
        "mouth_l": mouth_l,
        "mouth_r": mouth_r,
        "whiskers_l": whiskers_l,
        "whiskers_r": whiskers_r,
    }


def bbox(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def rotate_pts(pts, deg: float):
    rad = math.radians(deg)
    ca, sa = math.cos(rad), math.sin(rad)
    return [(x * ca - y * sa, x * sa + y * ca) for x, y in pts]


def normalize_center(pts):
    x0, y0, x1, y1 = bbox(pts)
    cx, cy = (x0 + x1) / 2.0, (y0 + y1) / 2.0
    return [(x - cx, y - cy) for x, y in pts], (x1 - x0, y1 - y0)


def save_verify_overlay(im: Image.Image, body_pts, paw_pts, foot_pts, heart_photo_pts, face):
    """Сохраняет наложение всех извлечённых контуров поверх исходного фото для проверки."""
    crop_box = (110, 185, 650, 1085)
    c = im.crop(crop_box).copy()
    ox, oy = crop_box[0], crop_box[1]
    dr = ImageDraw.Draw(c)

    def P(pt):
        return (pt[0] - ox, pt[1] - oy)

    # Ось симметрии
    dr.line([(AXIS_X - ox, 0), (AXIS_X - ox, crop_box[3] - oy)], fill=(0, 190, 255), width=1)
    # Туловище с ушками (ярко-оранжевый)
    dr.polygon([P(p) for p in body_pts], outline=(255, 110, 0), width=3)
    # Передняя правая лапка (зелёный)
    dr.polygon([P(p) for p in paw_pts], outline=(0, 230, 80), width=3)
    # Нижняя правая лапка (бирюзовый)
    dr.polygon([P(p) for p in foot_pts], outline=(0, 220, 255), width=3)
    # Зеркальные копии лапок на левой стороне для наглядности
    dr.polygon([P((2 * AXIS_X - x, y)) for x, y in paw_pts], outline=(0, 180, 70), width=2)
    dr.polygon([P((2 * AXIS_X - x, y)) for x, y in foot_pts], outline=(0, 170, 210), width=2)
    # Сердце букетика (ярко-жёлтый)
    dr.polygon([P(p) for p in heart_photo_pts], outline=(255, 240, 0), width=3)
    # Мордочка (пурпурный)
    for k in ("eye_l", "eye_r", "mouth_l", "mouth_r"):
        dr.line([P(p) for p in face[k]], fill=(255, 0, 220), width=2)
    dr.polygon([P(p) for p in face["nose"]], outline=(255, 0, 220), width=2)
    for seg in face["whiskers_l"] + face["whiskers_r"]:
        dr.line([P(p) for p in seg], fill=(255, 0, 220), width=2)

    c.save(OUT_VERIFY)
    print(f"Saved trace verification overlay: {OUT_VERIFY}")


def make_svg_and_html(body_px, paw_px, foot_px, heart_up_px, face_px):
    bx0, by0, bx1, by1 = bbox(body_px)
    # Высота готовой игрушки от верха ушек до низа туловища (учитывая ножки снизу +4px)
    total_h_px = max(by1, bbox(foot_px)[3]) - by0
    mm_per_px = TARGET_HEIGHT_MM / total_h_px
    print(f"Scale: total_h_px={total_h_px:.1f} px -> {TARGET_HEIGHT_MM:.1f} mm ({mm_per_px:.4f} mm/px)")

    # Переводим все детали в мм относительно их центров
    def to_mm_rel(pts, origin):
        return [((x - origin[0]) * mm_per_px, (y - origin[1]) * mm_per_px) for x, y in pts]

    body_origin = ((bx0 + bx1) / 2.0, (by0 + by1) / 2.0)
    body_mm = to_mm_rel(body_px, body_origin)
    body_w_mm = (bx1 - bx0) * mm_per_px
    body_h_mm = (by1 - by0) * mm_per_px

    # Передняя лапка: поворачиваем горизонтально для удобного раскроя
    paw_c, _ = normalize_center(paw_px)
    paw_mm_raw = [(x * mm_per_px, y * mm_per_px) for x, y in paw_c]
    # Угол длинной оси лапки (~ -40°)
    paw_horiz_mm = rotate_pts(paw_mm_raw, 40.0)
    paw_horiz_mm, (paw_w_mm, paw_h_mm) = normalize_center(paw_horiz_mm)

    # Нижняя лапка: уже почти горизонтальная
    foot_mm_raw, (foot_w_mm, foot_h_mm) = normalize_center([(x * mm_per_px, y * mm_per_px) for x, y in foot_px])

    # Сердечко букетика: вертикальное симметричное
    heart_mm, (heart_w_mm, heart_h_mm) = normalize_center([(x * mm_per_px, y * mm_per_px) for x, y in heart_up_px])

    print(f"Body:  {body_w_mm:.1f} x {body_h_mm:.1f} mm")
    print(f"Paw:   {paw_w_mm:.1f} x {paw_h_mm:.1f} mm")
    print(f"Foot:  {foot_w_mm:.1f} x {foot_h_mm:.1f} mm")
    print(f"Heart: {heart_w_mm:.1f} x {heart_h_mm:.1f} mm")

    # Безье-сегменты деталей в мм (общие для листа 1:1 И мини-схемы сборки!)
    body_bez = catmull_rom_to_beziers(body_mm, closed=True)
    paw_bez = catmull_rom_to_beziers(paw_horiz_mm, closed=True)
    foot_bez = catmull_rom_to_beziers(foot_mm_raw, closed=True)
    heart_bez = catmull_rom_to_beziers(heart_mm, closed=True)

    # Позиции лапок на туловище (в мм относительно центра туловища) — для пунктира разметки И схемы сборки!
    paw_r_on_body_mm = to_mm_rel(paw_px, body_origin)
    paw_l_on_body_mm = [(-x, y) for x, y in paw_r_on_body_mm]
    foot_r_on_body_mm = to_mm_rel(foot_px, body_origin)
    foot_l_on_body_mm = [(-x, y) for x, y in foot_r_on_body_mm]

    paw_r_guide_bez = catmull_rom_to_beziers(paw_r_on_body_mm, closed=True)
    paw_l_guide_bez = catmull_rom_to_beziers(paw_l_on_body_mm, closed=True)
    foot_r_guide_bez = catmull_rom_to_beziers(foot_r_on_body_mm, closed=True)
    foot_l_guide_bez = catmull_rom_to_beziers(foot_l_on_body_mm, closed=True)

    # Координаты вышивки мордочки в мм относительно центра туловища
    face_mm = {}
    for k in ("eye_l", "eye_r", "nose", "mouth_l", "mouth_r"):
        face_mm[k] = to_mm_rel(face_px[k], body_origin)
    face_mm["whiskers_l"] = [to_mm_rel(s, body_origin) for s in face_px["whiskers_l"]]
    face_mm["whiskers_r"] = [to_mm_rel(s, body_origin) for s in face_px["whiskers_r"]]

    # =========================================================================
    # РАСКЛАДКА НА ЛИСТЕ A4 (210 × 297 мм, безопасная зона [14, 196] × [14, 283])
    # =========================================================================
    BODY_CX, BODY_CY = 57.0, 117.0
    SQ_X, SQ_Y, SQ_S = 142.0, 42.0, 50.0  # контрольный квадрат ровно 50 × 50 мм

    # Передние лапки (зеркальная пара)
    PAW1_CX, PAW1_CY = 136.0, 118.0
    PAW2_CX, PAW2_CY = 172.0, 118.0

    # Нижние лапки (пара)
    FOOT1_CX, FOOT1_CY = 139.0, 156.0
    FOOT2_CX, FOOT2_CY = 169.0, 156.0

    # Сердечко букетика (показана пара, удобно вырезать)
    HEART1_CX, HEART1_CY = 138.0, 194.0
    HEART2_CX, HEART2_CY = 169.0, 194.0

    # Автопроверка границ A4 (минимум 12 мм от каждого края)
    checks = [
        ("Туловище", BODY_CX - body_w_mm / 2, BODY_CY - body_h_mm / 2, BODY_CX + body_w_mm / 2, BODY_CY + body_h_mm / 2),
        ("Квадрат 5×5", SQ_X, SQ_Y, SQ_X + SQ_S, SQ_Y + SQ_S),
        ("Лапка Л", PAW1_CX - paw_w_mm / 2, PAW1_CY - paw_h_mm / 2, PAW1_CX + paw_w_mm / 2, PAW1_CY + paw_h_mm / 2),
        ("Лапка П", PAW2_CX - paw_w_mm / 2, PAW2_CY - paw_h_mm / 2, PAW2_CX + paw_w_mm / 2, PAW2_CY + paw_h_mm / 2),
        ("Ножка Л", FOOT1_CX - foot_w_mm / 2, FOOT1_CY - foot_h_mm / 2, FOOT1_CX + foot_w_mm / 2, FOOT1_CY + foot_h_mm / 2),
        ("Ножка П", FOOT2_CX - foot_w_mm / 2, FOOT2_CY - foot_h_mm / 2, FOOT2_CX + foot_w_mm / 2, FOOT2_CY + foot_h_mm / 2),
        ("Сердце 1", HEART1_CX - heart_w_mm / 2, HEART1_CY - heart_h_mm / 2, HEART1_CX + heart_w_mm / 2, HEART1_CY + heart_h_mm / 2),
        ("Сердце 2", HEART2_CX - heart_w_mm / 2, HEART2_CY - heart_h_mm / 2, HEART2_CX + heart_w_mm / 2, HEART2_CY + heart_h_mm / 2),
    ]
    for name, x0, y0, x1, y1 in checks:
        assert x0 >= 12.0 and x1 <= 198.0 and y0 >= 12.0 and y1 <= 285.0, (
            f"OUT OF BOUNDS: {name} -> ({x0:.1f},{y0:.1f})-({x1:.1f},{y1:.1f})"
        )
        print(f"Bounds OK: {name:10s} X=[{x0:5.1f},{x1:5.1f}]  Y=[{y0:5.1f},{y1:5.1f}]")

    def shift(cx, cy):
        return lambda p: (p[0] + cx, p[1] + cy)

    def shift_flip(cx, cy):
        return lambda p: (cx - p[0], p[1] + cy)

    def poly_d(pts, tx, closed=False):
        q = [tx(p) for p in pts]
        d = f"M {q[0][0]:.2f} {q[0][1]:.2f} " + " ".join(f"L {p[0]:.2f} {p[1]:.2f}" for p in q[1:])
        return d + (" Z" if closed else "")

    def smooth_curve_d(pts, tx):
        segs = catmull_rom_to_beziers(pts, closed=False)
        return beziers_to_path_d(segs, closed=False, tx=tx)

    def fmt_cm(mm):
        return f"{mm / 10.0:.1f}".replace(".", ",")

    # Вышивка мордочки на детали 1
    body_tx = shift(BODY_CX, BODY_CY)
    face_svg_lines = [
        f'<path d="{smooth_curve_d(face_mm["eye_l"], body_tx)}" fill="none" stroke="#2D2623" stroke-width="0.65" stroke-linecap="round"/>',
        f'<path d="{smooth_curve_d(face_mm["eye_r"], body_tx)}" fill="none" stroke="#2D2623" stroke-width="0.65" stroke-linecap="round"/>',
        f'<path d="{poly_d(face_mm["nose"], body_tx, closed=True)}" fill="#2D2623" stroke="#2D2623" stroke-width="0.3" stroke-linejoin="round"/>',
        f'<path d="{smooth_curve_d(face_mm["mouth_l"], body_tx)}" fill="none" stroke="#2D2623" stroke-width="0.52" stroke-linecap="round"/>',
        f'<path d="{smooth_curve_d(face_mm["mouth_r"], body_tx)}" fill="none" stroke="#2D2623" stroke-width="0.52" stroke-linecap="round"/>',
    ]
    for seg in face_mm["whiskers_l"] + face_mm["whiskers_r"]:
        p1, p2 = body_tx(seg[0]), body_tx(seg[1])
        face_svg_lines.append(
            f'<line x1="{p1[0]:.2f}" y1="{p1[1]:.2f}" x2="{p2[0]:.2f}" y2="{p2[1]:.2f}" stroke="#2D2623" stroke-width="0.4" stroke-linecap="round"/>'
        )

    # Мини-схема сборки (строго из тех же SVG-безье деталей, аккуратно внутри рамки Y=228..273!)
    MINI_SCALE = 0.215
    MINI_CX, MINI_CY = 41.5, 250.5
    mtx = lambda p: (MINI_CX + p[0] * MINI_SCALE, MINI_CY + p[1] * MINI_SCALE)

    # 3 сердечка в букетике на схеме сборки (пропорционально по фото)
    def heart_at(cx_m, cy_m, deg):
        rad = math.radians(deg)
        ca, sa = math.cos(rad), math.sin(rad)
        def tr(p):
            rx = (p[0] * ca - p[1] * sa) * MINI_SCALE
            ry = (p[0] * sa + p[1] * ca) * MINI_SCALE
            return (MINI_CX + cx_m * MINI_SCALE + rx, MINI_CY + cy_m * MINI_SCALE + ry)
        return tr

    h1_m = to_mm_rel([(275, 650)], body_origin)[0]  # дальнее красное
    h2_m = to_mm_rel([(250, 742)], body_origin)[0]  # бордовое
    h3_m = to_mm_rel([(320, 718)], body_origin)[0]  # переднее алое

    # Сетка засечек на контрольном квадрате 50 × 50 мм
    sq_ticks = []
    for k in range(6):
        tx = SQ_X + k * 10
        sq_ticks.append(f'<line x1="{tx:.2f}" y1="{SQ_Y - 1.6:.2f}" x2="{tx:.2f}" y2="{SQ_Y:.2f}" stroke="#5A4D45" stroke-width="0.28"/>')
        sq_ticks.append(f'<text x="{tx:.2f}" y="{SQ_Y - 2.3:.2f}" text-anchor="middle" font-size="2.2" fill="#5A4D45">{k}</text>')

    svg_content = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <defs>
    <style>
      text {{ font-family: 'Liberation Sans', 'DejaVu Sans', Arial, sans-serif; }}
      .cut {{ fill: #FFFFFF; stroke: #3B2F2F; stroke-width: 0.55; stroke-linejoin: round; stroke-linecap: round; }}
      .guide {{ fill: none; stroke: #7C6858; stroke-width: 0.32; stroke-dasharray: 1.6 1.3; stroke-linejoin: round; }}
      .title {{ font-size: 5.0px; font-weight: 700; fill: #2D2522; letter-spacing: 0.15px; }}
      .subtitle {{ font-size: 2.7px; fill: #6C5D53; }}
      .part-title {{ font-size: 2.75px; font-weight: 700; fill: #2D2522; }}
      .part-sub {{ font-size: 2.25px; fill: #6C5D53; }}
      .note-title {{ font-size: 2.65px; font-weight: 700; fill: #2D2522; }}
      .note-text {{ font-size: 2.25px; fill: #4E433C; }}
      .footer {{ font-size: 2.15px; fill: #7A6B60; }}
    </style>
  </defs>

  <!-- Фон листа A4 -->
  <rect x="0" y="0" width="210" height="297" fill="#FFFFFF"/>

  <!-- Тонкая рамка безопасной области (14 мм от края) -->
  <rect x="14" y="14" width="182" height="269" rx="1.5" fill="none" stroke="#E8E0D5" stroke-width="0.25"/>

  <!-- Шапка -->
  <text x="19" y="24.5" class="title">ВЫКРОЙКА 1:1 • ЗАЙЧИК-ВАЛЕНТИНКА ИЗ ФЕТРА</text>
  <text x="19" y="30.0" class="subtitle">Felt Valentine Bunny Pattern • Готовая высота: 14,0 см • Фетр 1–1,2 мм • Без припусков (0 мм)</text>

  <!-- Бейдж масштаба справа в шапке -->
  <rect x="155" y="19.5" width="36" height="10.2" rx="2.2" fill="#FAEEE9" stroke="#B84A27" stroke-width="0.4"/>
  <text x="173" y="24.1" text-anchor="middle" font-size="2.6" font-weight="700" fill="#9A3618">100% / A4 · 1:1</text>
  <text x="173" y="27.8" text-anchor="middle" font-size="2.0" fill="#7D4332">Actual Size</text>

  <line x1="19" y1="34.0" x2="191" y2="34.0" stroke="#D8CEC0" stroke-width="0.35"/>

  <!-- Контрольный квадрат ровно 50 × 50 мм -->
  <g id="control-square">
    <!-- Тонкая сантиметровая сетка внутри -->
    <g stroke="#EAE4DA" stroke-width="0.18">
      <line x1="{SQ_X+10}" y1="{SQ_Y}" x2="{SQ_X+10}" y2="{SQ_Y+SQ_S}"/>
      <line x1="{SQ_X+20}" y1="{SQ_Y}" x2="{SQ_X+20}" y2="{SQ_Y+SQ_S}"/>
      <line x1="{SQ_X+30}" y1="{SQ_Y}" x2="{SQ_X+30}" y2="{SQ_Y+SQ_S}"/>
      <line x1="{SQ_X+40}" y1="{SQ_Y}" x2="{SQ_X+40}" y2="{SQ_Y+SQ_S}"/>
      <line x1="{SQ_X}" y1="{SQ_Y+10}" x2="{SQ_X+SQ_S}" y2="{SQ_Y+10}"/>
      <line x1="{SQ_X}" y1="{SQ_Y+20}" x2="{SQ_X+SQ_S}" y2="{SQ_Y+20}"/>
      <line x1="{SQ_X}" y1="{SQ_Y+30}" x2="{SQ_X+SQ_S}" y2="{SQ_Y+30}"/>
      <line x1="{SQ_X}" y1="{SQ_Y+40}" x2="{SQ_X+SQ_S}" y2="{SQ_Y+40}"/>
    </g>
    <line x1="{SQ_X+25}" y1="{SQ_Y}" x2="{SQ_X+25}" y2="{SQ_Y+SQ_S}" stroke="#C5BBB0" stroke-width="0.22" stroke-dasharray="1.8 1.4"/>
    <line x1="{SQ_X}" y1="{SQ_Y+25}" x2="{SQ_X+SQ_S}" y2="{SQ_Y+25}" stroke="#C5BBB0" stroke-width="0.22" stroke-dasharray="1.8 1.4"/>
    <rect x="{SQ_X}" y="{SQ_Y}" width="{SQ_S}" height="{SQ_S}" fill="none" stroke="#3B2F2F" stroke-width="0.55"/>
    {"".join(sq_ticks)}
    <text x="{SQ_X+SQ_S+1.8}" y="{SQ_Y-2.1}" font-size="2.1" fill="#5A4D45">см</text>
    <rect x="{SQ_X+6.5}" y="{SQ_Y+17.5}" width="37" height="15.5" fill="#FFFFFF"/>
    <text x="{SQ_X+25}" y="{SQ_Y+22.4}" text-anchor="middle" font-size="2.55" font-weight="700" fill="#2D2522">Контрольный квадрат</text>
    <text x="{SQ_X+25}" y="{SQ_Y+27.2}" text-anchor="middle" font-size="3.4" font-weight="700" fill="#2D2522">5 × 5 см</text>
    <text x="{SQ_X+25}" y="{SQ_Y+31.2}" text-anchor="middle" font-size="2.2" fill="#6C5D53">50 × 50 мм • Печать 100%</text>
  </g>
  <text x="{SQ_X+25}" y="{SQ_Y+SQ_S+4.5}" text-anchor="middle" font-size="2.15" font-weight="700" fill="#9A3618">Печать 100% / Actual Size</text>
  <text x="{SQ_X+25}" y="{SQ_Y+SQ_S+7.7}" text-anchor="middle" font-size="1.95" fill="#6C5D53">Без масштабирования принтера</text>

  <!-- ДЕТАЛЬ 1: ТУЛОВИЩЕ С ГОЛОВОЙ И УШКАМИ (цельнокроеное) -->
  <g id="part-body">
    <path d="{beziers_to_path_d(body_bez, True, body_tx)}" class="cut"/>
    <!-- Пунктир разметки пришивания лапок -->
    <path d="{beziers_to_path_d(paw_l_guide_bez, True, body_tx)}" class="guide"/>
    <path d="{beziers_to_path_d(paw_r_guide_bez, True, body_tx)}" class="guide"/>
    <path d="{beziers_to_path_d(foot_l_guide_bez, True, body_tx)}" class="guide"/>
    <path d="{beziers_to_path_d(foot_r_guide_bez, True, body_tx)}" class="guide"/>
    <!-- Вышивка мордочки -->
    {"".join(face_svg_lines)}
    <!-- Подпись под деталью -->
    <text x="{BODY_CX}" y="{BODY_CY + body_h_mm/2 + 6.0:.2f}" text-anchor="middle" class="part-title">1. ТУЛОВИЩЕ С УШКАМИ / BODY &amp; EARS</text>
    <text x="{BODY_CX}" y="{BODY_CY + body_h_mm/2 + 9.4:.2f}" text-anchor="middle" class="part-sub">2 дет. / Cut 2 • серый фетр • {fmt_cm(body_w_mm)} × {fmt_cm(body_h_mm)} см</text>
    <text x="{BODY_CX}" y="{BODY_CY + body_h_mm/2 + 12.6:.2f}" text-anchor="middle" class="part-sub">Пунктир внутри — разметка лапок (без припусков)</text>
  </g>

  <!-- ДЕТАЛЬ 2: ПЕРЕДНЯЯ ЛАПКА (зеркальная пара) -->
  <g id="part-front-paws">
    <path d="{beziers_to_path_d(paw_bez, True, shift(PAW1_CX, PAW1_CY))}" class="cut"/>
    <path d="{beziers_to_path_d(paw_bez, True, shift_flip(PAW2_CX, PAW2_CY))}" class="cut"/>
    <text x="154" y="{PAW1_CY + paw_h_mm/2 + 5.8:.2f}" text-anchor="middle" class="part-title">2. ПЕРЕДНЯЯ ЛАПКА / FRONT PAW</text>
    <text x="154" y="{PAW1_CY + paw_h_mm/2 + 9.2:.2f}" text-anchor="middle" class="part-sub">4 дет. (2 зерк. пары) • серый фетр • {fmt_cm(paw_w_mm)} × {fmt_cm(paw_h_mm)} см</text>
  </g>

  <!-- ДЕТАЛЬ 3: НИЖНЯЯ ЛАПКА / НОЖКА (пара) -->
  <g id="part-bottom-paws">
    <path d="{beziers_to_path_d(foot_bez, True, shift(FOOT1_CX, FOOT1_CY))}" class="cut"/>
    <path d="{beziers_to_path_d(foot_bez, True, shift_flip(FOOT2_CX, FOOT2_CY))}" class="cut"/>
    <!-- 2 маленьких стежка-коготка (вышивка) -->
    <line x1="{FOOT1_CX-3.0:.2f}" y1="{FOOT1_CY+2.2:.2f}" x2="{FOOT1_CX-2.0:.2f}" y2="{FOOT1_CY+4.1:.2f}" stroke="#7C6858" stroke-width="0.32" stroke-linecap="round"/>
    <line x1="{FOOT1_CX+1.5:.2f}" y1="{FOOT1_CY+2.2:.2f}" x2="{FOOT1_CX+2.5:.2f}" y2="{FOOT1_CY+4.1:.2f}" stroke="#7C6858" stroke-width="0.32" stroke-linecap="round"/>
    <line x1="{FOOT2_CX-2.5:.2f}" y1="{FOOT2_CY+2.2:.2f}" x2="{FOOT2_CX-1.5:.2f}" y2="{FOOT2_CY+4.1:.2f}" stroke="#7C6858" stroke-width="0.32" stroke-linecap="round"/>
    <line x1="{FOOT2_CX+2.0:.2f}" y1="{FOOT2_CY+2.2:.2f}" x2="{FOOT2_CX+3.0:.2f}" y2="{FOOT2_CY+4.1:.2f}" stroke="#7C6858" stroke-width="0.32" stroke-linecap="round"/>
    <text x="154" y="{FOOT1_CY + foot_h_mm/2 + 5.8:.2f}" text-anchor="middle" class="part-title">3. НИЖНЯЯ ЛАПКА / BOTTOM PAW</text>
    <text x="154" y="{FOOT1_CY + foot_h_mm/2 + 9.2:.2f}" text-anchor="middle" class="part-sub">2 дет. (плоск.) / 4 дет. (объёмн.) • серый • {fmt_cm(foot_w_mm)} × {fmt_cm(foot_h_mm)} см</text>
  </g>

  <!-- ДЕТАЛЬ 4: СЕРДЕЧКО БУКЕТИКА (пара на листе, всего 6 дет. на 3 сердечка) -->
  <g id="part-heart">
    <path d="{beziers_to_path_d(heart_bez, True, shift(HEART1_CX, HEART1_CY))}" class="cut"/>
    <path d="{beziers_to_path_d(heart_bez, True, shift(HEART2_CX, HEART2_CY))}" class="cut"/>
    <text x="154" y="{HEART1_CY + heart_h_mm/2 + 5.8:.2f}" text-anchor="middle" class="part-title">4. СЕРДЕЧКО БУКЕТА / HEART</text>
    <text x="154" y="{HEART1_CY + heart_h_mm/2 + 9.2:.2f}" text-anchor="middle" class="part-sub">6 дет. (3 объёмн.: алое, красное, бордовое) • {fmt_cm(heart_w_mm)} × {fmt_cm(heart_h_mm)} см</text>
  </g>

  <!-- Разделитель нижней секции -->
  <line x1="19" y1="224" x2="191" y2="224" stroke="#D8CEC0" stroke-width="0.3"/>

  <!-- МИНИ-СХЕМА СБОРКИ (строго из тех же векторных деталей!) -->
  <g id="mini-assembly">
    <rect x="19" y="228" width="44" height="45" rx="2" fill="#FBF9F5" stroke="#D8CEC0" stroke-width="0.3"/>
    <text x="41" y="232.6" text-anchor="middle" font-size="2.2" font-weight="700" fill="#4E433C">Схема сборки / Guide</text>
    <!-- Туловище с ушками -->
    <path d="{beziers_to_path_d(body_bez, True, mtx)}" fill="#D6D5D2" stroke="#5A504A" stroke-width="0.28"/>
    <!-- Нижние лапки -->
    <path d="{beziers_to_path_d(foot_l_guide_bez, True, mtx)}" fill="#CCCBC7" stroke="#5A504A" stroke-width="0.24"/>
    <path d="{beziers_to_path_d(foot_r_guide_bez, True, mtx)}" fill="#CCCBC7" stroke="#5A504A" stroke-width="0.24"/>
    <!-- 3 ниточки-стебелька -->
    <path d="M {mtx(to_mm_rel([(275,695)],body_origin)[0])[0]:.2f} {mtx(to_mm_rel([(275,695)],body_origin)[0])[1]:.2f} Q {MINI_CX-2.5:.2f} {MINI_CY+10.5:.2f} {MINI_CX-0.8:.2f} {MINI_CY+18.5:.2f}" fill="none" stroke="#B62528" stroke-width="0.28"/>
    <path d="M {mtx(to_mm_rel([(265,765)],body_origin)[0])[0]:.2f} {mtx(to_mm_rel([(265,765)],body_origin)[0])[1]:.2f} Q {MINI_CX-1.2:.2f} {MINI_CY+10.5:.2f} {MINI_CX+1.5:.2f} {MINI_CY+17.5:.2f}" fill="none" stroke="#8C1820" stroke-width="0.28"/>
    <path d="M {mtx(to_mm_rel([(340,765)],body_origin)[0])[0]:.2f} {mtx(to_mm_rel([(340,765)],body_origin)[0])[1]:.2f} Q {MINI_CX+0.5:.2f} {MINI_CY+11.0:.2f} {MINI_CX+3.5:.2f} {MINI_CY+16.5:.2f}" fill="none" stroke="#D12D27" stroke-width="0.28"/>
    <!-- 3 сердечка -->
    <path d="{beziers_to_path_d(heart_bez, True, heart_at(h1_m[0], h1_m[1], -12))}" fill="#B81D24" stroke="#7A1116" stroke-width="0.22"/>
    <path d="{beziers_to_path_d(heart_bez, True, heart_at(h2_m[0], h2_m[1], 14))}" fill="#7D141C" stroke="#4F0B10" stroke-width="0.22"/>
    <path d="{beziers_to_path_d(heart_bez, True, heart_at(h3_m[0], h3_m[1], -22))}" fill="#D92B24" stroke="#8A1814" stroke-width="0.22"/>
    <!-- Передние лапки (поверх стебельков!) -->
    <path d="{beziers_to_path_d(paw_l_guide_bez, True, mtx)}" fill="#DFDDD9" stroke="#5A504A" stroke-width="0.26"/>
    <path d="{beziers_to_path_d(paw_r_guide_bez, True, mtx)}" fill="#DFDDD9" stroke="#5A504A" stroke-width="0.26"/>
    <!-- Красный бантик у основания левого ушка (простая геометрия) -->
    <polygon points="{MINI_CX-2.0:.2f},{MINI_CY-9.4:.2f} {MINI_CX-6.4:.2f},{MINI_CY-11.0:.2f} {MINI_CX-6.4:.2f},{MINI_CY-8.4:.2f}" fill="#C92226"/>
    <polygon points="{MINI_CX-2.0:.2f},{MINI_CY-9.4:.2f} {MINI_CX+1.8:.2f},{MINI_CY-11.6:.2f} {MINI_CX+2.4:.2f},{MINI_CY-9.2:.2f}" fill="#C92226"/>
    <line x1="{MINI_CX-2.0:.2f}" y1="{MINI_CY-9.4:.2f}" x2="{MINI_CX+4.2:.2f}" y2="{MINI_CY-9.2:.2f}" stroke="#B01B1E" stroke-width="0.85"/>
    <line x1="{MINI_CX-2.0:.2f}" y1="{MINI_CY-9.4:.2f}" x2="{MINI_CX-5.6:.2f}" y2="{MINI_CY-4.8:.2f}" stroke="#B01B1E" stroke-width="0.85"/>
    <circle cx="{MINI_CX-2.0:.2f}" cy="{MINI_CY-9.4:.2f}" r="0.95" fill="#9E1619"/>
    <!-- Личико -->
    <path d="{smooth_curve_d(face_mm["eye_l"], mtx)}" fill="none" stroke="#2D2623" stroke-width="0.32" stroke-linecap="round"/>
    <path d="{smooth_curve_d(face_mm["eye_r"], mtx)}" fill="none" stroke="#2D2623" stroke-width="0.32" stroke-linecap="round"/>
    <path d="{poly_d(face_mm["nose"], mtx, True)}" fill="#2D2623"/>
    <path d="{smooth_curve_d(face_mm["mouth_l"], mtx)}" fill="none" stroke="#2D2623" stroke-width="0.28" stroke-linecap="round"/>
    <path d="{smooth_curve_d(face_mm["mouth_r"], mtx)}" fill="none" stroke="#2D2623" stroke-width="0.28" stroke-linecap="round"/>
    <text x="41" y="270.4" text-anchor="middle" font-size="1.95" fill="#7A6B60">высота 14,0 см</text>
  </g>

  <!-- Блок «Памятка и материалы» -->
  <g id="notes-box">
    <rect x="68" y="228" width="123" height="45" rx="2" fill="#FBF9F5" stroke="#D8CEC0" stroke-width="0.3"/>
    <text x="72.5" y="233.6" class="note-title">ПАМЯТКА ПО РАСКРОЮ И СБОРКЕ / QUICK NOTES</text>
    <!-- Легенда линий -->
    <line x1="72.5" y1="238.5" x2="82.5" y2="238.5" stroke="#3B2F2F" stroke-width="0.6"/>
    <text x="85" y="239.3" class="note-text">Сплошная линия — линия реза (БЕЗ припусков, 0 мм)</text>
    <line x1="72.5" y1="243.5" x2="82.5" y2="243.5" stroke="#7C6858" stroke-width="0.35" stroke-dasharray="1.6 1.3"/>
    <text x="85" y="244.3" class="note-text">Пунктир внутри детали 1 — разметка пришивания лапок и ножек</text>

    <line x1="72.5" y1="247.5" x2="186.5" y2="247.5" stroke="#E5DDD2" stroke-width="0.25"/>
    <text x="72.5" y="252.0" class="note-text"><tspan font-weight="700">Материалы:</tspan> жёсткий фетр 1–1,2 мм (серый, алый, красный, тёмно-бордовый);</text>
    <text x="72.5" y="255.8" class="note-text">красная атласная лента 6–10 мм (~20 см для бантика у ушка); красные нитки/</text>
    <text x="72.5" y="259.6" class="note-text">шнурок (3 отрезка × 10–12 см для стебельков букета); чёрное мулине; синтепух.</text>
    <text x="72.5" y="264.2" class="note-text"><tspan font-weight="700">Порядок:</tspan> 1) Вышейте мордочку. 2) Сшейте 3 сердечка со стебельками и лапки.</text>
    <text x="72.5" y="268.0" class="note-text">3) Сшейте туловище обметочным швом, набейте синтепухом, закрепите лапки и бант.</text>
  </g>

  <!-- Подвал -->
  <line x1="19" y1="276.5" x2="191" y2="276.5" stroke="#D8CEC0" stroke-width="0.25"/>
  <text x="19" y="280.6" class="footer">CraftyNook Home • vika01083515559.github.io • Только для личного творчества / For personal use only</text>
  <text x="191" y="280.6" text-anchor="end" class="footer">Зайчик-валентинка • {APP_VERSION}</text>
</svg>
'''

    OUT_SVG.write_text(svg_content, encoding="utf-8")
    print(f"Saved SVG: {OUT_SVG}")

    # Генерируем PDF формата A4 через Playwright
    html = f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<style>
  @page {{ size: A4 portrait; margin: 0; }}
  html, body {{ margin: 0; padding: 0; width: 210mm; height: 297mm; overflow: hidden; background: #fff; }}
  svg {{ display: block; width: 210mm; height: 297mm; }}
</style>
</head>
<body>
{svg_content}
</body>
</html>"""

    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html)
        tmp_path = Path(tmp.name)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page()
            page.goto(tmp_path.as_uri(), wait_until="load")
            page.pdf(
                path=str(OUT_PDF),
                format="A4",
                margin={"top": "0mm", "right": "0mm", "bottom": "0mm", "left": "0mm"},
                print_background=True,
                prefer_css_page_size=True,
            )
            browser.close()
    finally:
        tmp_path.unlink(missing_ok=True)
    print(f"Saved PDF: {OUT_PDF} ({OUT_PDF.stat().st_size} bytes)")

    # Рендерим preview.png
    subprocess.run(
        ["pdftoppm", "-png", "-r", "150", "-singlefile", str(OUT_PDF), str(OUT_PREVIEW.with_suffix(""))],
        check=True,
    )
    print(f"Saved preview: {OUT_PREVIEW}")

    # Генерируем совместимый JSON-проект для "Кальки выкроек 1:1" (pattern-tracer)
    def pts_list(pts):
        return [{"x": round(p[0], 2), "y": round(p[1], 2)} for p in pts]

    kalka_project = {
        "version": "1.2.1",
        "mmPerPx": round(mm_per_px, 6),
        "calibrated": True,
        "calibInfo": f"Высота зайчика с ушками = 14,0 см ({total_h_px:.1f} px)",
        "photo": {
            "name": "source-bunny-valentine.png",
            "width": 848,
            "height": 1264,
        },
        "sheet": {
            "title": "Зайчик-валентинка из фетра — выкройка 1:1 (14 см)",
            "showMiniAssembly": True,
            "testSquareX": SQ_X,
            "testSquareY": SQ_Y,
            "miniX": 152,
            "miniY": 22,
        },
        "parts": [
            {
                "id": "bunny_body",
                "kind": "freehand",
                "name": "1. ТУЛОВИЩЕ С УШКАМИ / BODY & EARS",
                "subtitle": "2 дет. • серый фетр 1–1,2 мм • без припусков",
                "seamMm": 0,
                "visible": True,
                "color": "#e8590c",
                "closed": True,
                "points": pts_list(body_px),
                "markings": [
                    {"points": pts_list(face_px["eye_l"])},
                    {"points": pts_list(face_px["eye_r"])},
                    {"points": pts_list(face_px["mouth_l"])},
                    {"points": pts_list(face_px["mouth_r"])},
                    {"points": pts_list(paw_px + [paw_px[0]])},
                    {"points": pts_list([(2 * AXIS_X - x, y) for x, y in paw_px + [paw_px[0]]])},
                    {"points": pts_list(foot_px + [foot_px[0]])},
                    {"points": pts_list([(2 * AXIS_X - x, y) for x, y in foot_px + [foot_px[0]]])},
                ],
                "a4X": BODY_CX,
                "a4Y": BODY_CY,
                "a4Angle": 0,
                "labelDx": 0,
                "labelDy": 0,
            },
            {
                "id": "bunny_paw",
                "kind": "freehand",
                "name": "2. ПЕРЕДНЯЯ ЛАПКА / FRONT PAW",
                "subtitle": "4 дет. (2 зерк. пары) • серый фетр",
                "seamMm": 0,
                "visible": True,
                "color": "#2b8a3e",
                "closed": True,
                "points": pts_list(paw_px),
                "markings": [],
                "a4X": PAW1_CX,
                "a4Y": PAW1_CY,
                "a4Angle": 40,
                "labelDx": 0,
                "labelDy": 0,
            },
            {
                "id": "bunny_foot",
                "kind": "freehand",
                "name": "3. НИЖНЯЯ ЛАПКА / BOTTOM PAW",
                "subtitle": "2 дет. (плоск.) или 4 дет. (объёмн.) • серый фетр",
                "seamMm": 0,
                "visible": True,
                "color": "#1971c2",
                "closed": True,
                "points": pts_list(foot_px),
                "markings": [],
                "a4X": FOOT1_CX,
                "a4Y": FOOT1_CY,
                "a4Angle": 0,
                "labelDx": 0,
                "labelDy": 0,
            },
            {
                "id": "bunny_heart",
                "kind": "freehand",
                "name": "4. СЕРДЕЧКО БУКЕТА / HEART",
                "subtitle": "6 дет. (3 объёмн.: алое, красное, бордовое)",
                "seamMm": 0,
                "visible": True,
                "color": "#c92a2a",
                "closed": True,
                "points": pts_list(heart_photo_pts_global),
                "markings": [],
                "a4X": HEART1_CX,
                "a4Y": HEART1_CY,
                "a4Angle": 22,
                "labelDx": 0,
                "labelDy": 0,
            },
        ],
    }
    OUT_KALKA.write_text(json.dumps(kalka_project, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved Kalka JSON: {OUT_KALKA}")


heart_photo_pts_global = []


def main():
    global heart_photo_pts_global
    im = Image.open(SOURCE_IMG).convert("RGB")
    body_pts = trace_body_right_half_px(im)
    paw_pts = get_front_paw_px()
    foot_pts = get_bottom_paw_px()
    heart_up_pts, heart_photo_pts, _ = trace_heart_px(im)
    heart_photo_pts_global = heart_photo_pts
    face_px = get_face_embroidery_px()

    save_verify_overlay(im, body_pts, paw_pts, foot_pts, heart_photo_pts, face_px)
    make_svg_and_html(body_pts, paw_pts, foot_pts, heart_up_pts, face_px)


if __name__ == "__main__":
    main()
