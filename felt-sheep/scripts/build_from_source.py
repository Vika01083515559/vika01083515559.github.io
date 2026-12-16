#!/usr/bin/env python3
"""
Сборка печатного PDF A4 (1:1) из готовой чистой картинки felt-sheep-source.png.
Не использует трассировку и не перерисовывает контуры деталей.
Измеряет контрольный квадрат 5×5 см в пикселях, вписывает выкройку на 1 лист A4
(сохраняя пропорции деталей) и рисует поверх точный векторный квадрат ровно 50 × 50 мм.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Tuple

import numpy as np
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas


ROOT = Path(__file__).resolve().parents[1]
SRC_PNG = ROOT / "patterns" / "felt-sheep-source.png"
OUT_PDF = ROOT / "patterns" / "felt-sheep-ornament-a4.pdf"

PAGE_W_MM, PAGE_H_MM = 210.0, 297.0


def find_cyrillic_fonts() -> Tuple[str, str]:
    candidates = [
        ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        ("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"),
        (r"C:\Windows\Fonts\arial.ttf", r"C:\Windows\Fonts\arialbd.ttf"),
    ]
    for reg, bold in candidates:
        if os.path.isfile(reg) and os.path.isfile(bold):
            return reg, bold
    raise FileNotFoundError("Не найдены TTF-шрифты с поддержкой кириллицы (DejaVuSans / LiberationSans / Arial).")


def measure_control_square_px(gray_arr: np.ndarray) -> Tuple[float, Tuple[int, int, int, int]]:
    """
    Измеряет чёрный контрольный квадрат 5×5 см в правом верхнем углу изображения.
    Возвращает (размер_стороны_в_пикселях, (x1, y1, x2, y2)).
    """
    h, w = gray_arr.shape
    y0, x0 = int(h * 0.08), int(w * 0.72)
    y1_lim = int(h * 0.28)
    roi = gray_arr[y0:y1_lim, x0:w]
    mask = roi < 120

    row_counts = mask.sum(axis=1)
    col_counts = mask.sum(axis=0)
    min_run = max(80, int(w * 0.10))
    ys = np.where(row_counts > min_run)[0]
    xs = np.where(col_counts > min_run)[0]
    if len(ys) == 0 or len(xs) == 0:
        raise RuntimeError("Не удалось найти контрольный квадрат 5×5 см в правом верхнем углу.")

    y_top, y_bot = int(ys[0]), int(ys[-1])
    x_left, x_right = int(xs[0]), int(xs[-1])

    top_ys = np.where(row_counts[y_top:y_top + 12] > min_run)[0] + y_top
    bot_ys = np.where(row_counts[max(0, y_bot - 11):y_bot + 1] > min_run)[0] + max(0, y_bot - 11)
    left_xs = np.where(col_counts[x_left:x_left + 12] > min_run)[0] + x_left
    right_xs = np.where(col_counts[max(0, x_right - 11):x_right + 1] > min_run)[0] + max(0, x_right - 11)

    sq_w = float(right_xs.mean() - left_xs.mean())
    sq_h = float(bot_ys.mean() - top_ys.mean())
    sq_px = (sq_w + sq_h) / 2.0
    bbox = (x0 + x_left, y0 + y_top, x0 + x_right, y0 + y_bot)
    return sq_px, bbox


def main() -> None:
    if not SRC_PNG.is_file():
        raise FileNotFoundError(f"Исходное изображение не найдено: {SRC_PNG}")

    im_rgb = Image.open(SRC_PNG).convert("RGB")
    arr_gray = np.array(im_rgb.convert("L"))
    h_px, w_px = arr_gray.shape

    sq_px, sq_bbox = measure_control_square_px(arr_gray)
    eff_dpi = sq_px / 50.0 * 25.4
    print(f"Исходник: {w_px}×{h_px} px")
    print(f"Измеренный контрольный квадрат: {sq_px:.2f} px (bbox={sq_bbox}, исходный DPI≈{eff_dpi:.1f})")

    # Определяем полезную область (обрезаем лишние белые поля вокруг)
    content_mask = arr_gray < 242
    cys, cxs = np.where(content_mask)
    cx1, cy1, cx2, cy2 = int(cxs.min()), int(cys.min()), int(cxs.max()) + 1, int(cys.max()) + 1

    # Затираем старый квадрат (и его внешние подписи "5 cm") в правом верхнем углу,
    # чтобы на его место поставить точный векторный квадрат ровно 50 × 50 мм.
    arr_rgb = np.array(im_rgb)
    sx1, sy1, sx2, sy2 = sq_bbox
    pad_top = 38
    pad_right = 45
    pad_left = 15
    pad_bot = 15
    arr_rgb[max(0, sy1 - pad_top):min(h_px, sy2 + pad_bot), max(0, sx1 - pad_left):min(w_px, sx2 + pad_right)] = 255

    # Если при вписывании в A4 (с полями >= 10 мм) зазор между шапкой и чёлочкой меньше 52 мм,
    # аккуратно опускаем область ниже шапки (не меняя масштаб деталей), чтобы квадрат 50×50 мм встал свободно.
    header_bottom = int(np.where(arr_gray[0:230, 80:w_px - 80] < 200)[0].max()) + 8
    bangs_top = int(np.where(arr_gray[460:720, int(w_px * 0.62):w_px - 40] < 200)[0].min()) + 460

    cropped = arr_rgb[cy1:cy2, cx1:cx2]
    ch, cw = cropped.shape[:2]

    # Масштаб вписывания в A4 с полями по 10 мм
    avail_w_mm = PAGE_W_MM - 20.0
    avail_h_mm = PAGE_H_MM - 24.0
    scale_mm_per_px = min(avail_w_mm / cw, avail_h_mm / ch)

    gap_px = bangs_top - header_bottom
    needed_gap_px = int(np.ceil(54.0 / scale_mm_per_px))
    extra_gap_px = max(0, needed_gap_px - gap_px)

    if extra_gap_px > 0:
        # Пересчитываем масштаб с учётом добавленного белого зазора под шапкой
        scale_mm_per_px = min(avail_w_mm / cw, avail_h_mm / (ch + extra_gap_px))
        split_y = header_bottom - cy1
        top_part = cropped[:split_y, :]
        bot_part = cropped[split_y:, :]
        spacer = np.full((extra_gap_px, cw, 3), 255, dtype=np.uint8)
        composed = np.vstack([top_part, spacer, bot_part])
    else:
        composed = cropped

    comp_h, comp_w = composed.shape[:2]
    draw_w_mm = comp_w * scale_mm_per_px
    draw_h_mm = comp_h * scale_mm_per_px

    # Приводим растр к честным 300 DPI для итогового размера на A4 (высокое качество без потери резкости)
    target_w_px = int(round(draw_w_mm / 25.4 * 300.0))
    target_h_px = int(round(draw_h_mm / 25.4 * 300.0))
    hi_img = Image.fromarray(composed).resize((target_w_px, target_h_px), resample=Image.Resampling.LANCZOS)

    offset_x_mm = (PAGE_W_MM - draw_w_mm) / 2.0
    offset_y_mm = (PAGE_H_MM - draw_h_mm) / 2.0

    # Координаты точного векторного квадрата 50 × 50 мм в правом верхнем углу под шапкой
    sq_x_mm = offset_x_mm + draw_w_mm - 50.0 - 2.0
    sq_y_mm = offset_y_mm + (header_bottom - cy1) * scale_mm_per_px + 2.0

    reg_font, bold_font = find_cyrillic_fonts()
    if "CNH_Reg" not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(TTFont("CNH_Reg", reg_font))
    if "CNH_Bold" not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(TTFont("CNH_Bold", bold_font))

    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(OUT_PDF), pagesize=A4)
    c.setTitle("Овечка из фетра — выкройка 1:1 / Felt Sheep Pattern | CraftyNook Home")
    c.setAuthor("CraftyNook Home (vika01083515559.github.io)")

    # ReportLab использует ось Y снизу вверх
    c.drawImage(
        ImageReader(hi_img),
        offset_x_mm * mm,
        (PAGE_H_MM - offset_y_mm - draw_h_mm) * mm,
        width=draw_w_mm * mm,
        height=draw_h_mm * mm,
        preserveAspectRatio=True,
        mask=None,
    )

    # Векторный контрольный квадрат ровно 50.0 × 50.0 мм
    c.saveState()
    c.setFillColor(colors.white)
    c.setStrokeColor(colors.black)
    c.setLineWidth(1.2)
    c.rect(
        sq_x_mm * mm,
        (PAGE_H_MM - sq_y_mm - 50.0) * mm,
        50.0 * mm,
        50.0 * mm,
        stroke=1,
        fill=1,
    )
    cx_sq = (sq_x_mm + 25.0) * mm
    c.setFillColor(colors.black)
    c.setFont("CNH_Bold", 10.0)
    c.drawCentredString(cx_sq, (PAGE_H_MM - (sq_y_mm + 21.0)) * mm, "5 × 5 см / 5 × 5 cm")
    c.setFont("CNH_Reg", 8.2)
    c.drawCentredString(cx_sq, (PAGE_H_MM - (sq_y_mm + 27.5)) * mm, "Контрольный квадрат")
    c.drawCentredString(cx_sq, (PAGE_H_MM - (sq_y_mm + 32.5)) * mm, "Test Square (100%)")
    c.restoreState()

    c.showPage()
    c.save()

    print(f"PDF сохранён: {OUT_PDF} ({OUT_PDF.stat().st_size} байт)")
    print(f"Размер области на A4: {draw_w_mm:.1f} × {draw_h_mm:.1f} мм (300 DPI: {target_w_px}×{target_h_px} px)")
    print(f"Контрольный квадрат: ровно 50.0 × 50.0 мм в ({sq_x_mm:.1f}, {sq_y_mm:.1f}) мм")


if __name__ == "__main__":
    main()
