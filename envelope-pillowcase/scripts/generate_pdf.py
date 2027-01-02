#!/usr/bin/env python3
"""Generate two clean 1-page A4 printable PDF cutting cheat sheets (RU and EN)
for the CraftyNook Home Envelope Pillowcase (no zipper, optional double ruffle).
Palette matches the CraftyNook Home sage editorial theme (#FAF7F2 / #2E2019 / #2C4A3B / #DFE8DC / #F4E2D9 / #B95D42).
"""

from pathlib import Path
import os
import re
import tempfile

from playwright.sync_api import sync_playwright

REPO_DIR = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_DIR / "envelope-pillowcase" / "patterns"
OUT_PDF_RU = OUT_DIR / "envelope-pillowcase-guide-ru.pdf"
OUT_PDF_EN = OUT_DIR / "envelope-pillowcase-guide-en.pdf"
ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/db970191-9e86-4eaa-ad70-7cccebf4cfc0"
)
VERSION = "v1.0.0"

# (label_ru, label_en, finished_W, finished_H, overlap)
SIZES = [
    ("40 × 40 см", '40 × 40 cm (16×16")', 40, 40, 12),
    ("45 × 45 см", '45 × 45 cm (18×18")', 45, 45, 12),
    ("50 × 50 см", '50 × 50 cm (20×20")', 50, 50, 14),
    ("50 × 70 см", '50 × 70 cm (20×28")', 70, 50, 14),
    ("70 × 70 см", '70 × 70 cm (28×28")', 70, 70, 14),
]


def fmt_num(val: float, lang: str) -> str:
    if abs(val - round(val)) < 1e-6:
        return str(int(round(val)))
    text = f"{val:.1f}"
    return text.replace(".", ",") if lang == "ru" else text


def calc_row(w: float, h: float, overlap: float):
    front_w = w + 2
    front_h = h + 2
    back_w = w / 2 + overlap / 2 + 3
    back_h = h + 2
    ruffle_len = round(2 * (w + h) * 1.65 + 4)
    ruffle_w = 10  # for finished 4 cm double ruffle: 2*4 + 2 = 10 cm
    return front_w, front_h, back_w, back_h, ruffle_len, ruffle_w


def cm_pair_in(a: float, b: float) -> str:
    ia = a / 2.54
    ib = b / 2.54
    return f'{fmt_num(a, "en")}×{fmt_num(b, "en")} cm <span class="in">({ia:.1f}×{ib:.1f}&quot;)</span>'


def build_svg_diagram(lang: str) -> str:
    if lang == "ru":
        lbl_front = "1. Перед × 1"
        lbl_front_dim = "Ш + 2 см"
        lbl_front_h = "В + 2 см"
        lbl_seam = "припуск 1 см по периметру"
        lbl_back = "2. Спинка с запа́хом × 2"
        lbl_back_l = "Левая"
        lbl_back_r = "Правая"
        lbl_overlap = "нахлёст 12–14 см"
        lbl_hem = "двойная подгибка 1+1 см"
        lbl_back_w = "Ш/2 + Нахлёст/2 + 3 см"
        lbl_ruffle = "3. Двойная оборка (по желанию)"
        lbl_fold = "сгиб"
        lbl_cut_r = "2×r + 2 см"
        lbl_fin_r = "готовая r = 3/4/5 см"
        lbl_open = "открытый срез (сборка + 1 см)"
    else:
        lbl_front = "1. Front Panel × 1"
        lbl_front_dim = "W + 2 cm"
        lbl_front_h = "H + 2 cm"
        lbl_seam = "1 cm seam allowance"
        lbl_back = "2. Envelope Back × 2"
        lbl_back_l = "Left"
        lbl_back_r = "Right"
        lbl_overlap = "overlap 12–14 cm"
        lbl_hem = "1+1 cm double hem"
        lbl_back_w = "W/2 + Overlap/2 + 3 cm"
        lbl_ruffle = "3. Double Ruffle (optional)"
        lbl_fold = "fold"
        lbl_cut_r = "2×r + 2 cm"
        lbl_fin_r = "finished r = 3/4/5 cm"
        lbl_open = "raw edge (gather + 1 cm)"

    return f"""
    <svg viewBox="0 0 700 186" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{lbl_back}">
      <defs>
        <marker id="arr" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1 L 8 4 L 0 7 z" fill="#2C4A3B"/>
        </marker>
        <marker id="arr-warm" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1 L 8 4 L 0 7 z" fill="#B95D42"/>
        </marker>
      </defs>

      <!-- PANEL 1: FRONT -->
      <text x="18" y="16" font-family="Manrope, Arial, sans-serif" font-size="10" font-weight="700" fill="#2C4A3B">{lbl_front}</text>
      <rect x="20" y="29" width="164" height="106" rx="2" fill="#DFE8DC" stroke="#2C4A3B" stroke-width="1.5"/>
      <rect x="29" y="38" width="146" height="88" fill="none" stroke="#B95D42" stroke-width="1.1" stroke-dasharray="4 3"/>
      <text x="102" y="79" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.5" font-weight="700" fill="#2E2019">{lbl_front_dim}</text>
      <text x="102" y="93" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="8.8" fill="#584439">× {lbl_front_h}</text>
      <text x="102" y="112" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="7.2" fill="#B95D42">{lbl_seam}</text>

      <line x1="20" y1="23" x2="184" y2="23" stroke="#2C4A3B" stroke-width="0.9" marker-start="url(#arr)" marker-end="url(#arr)"/>
      <line x1="193" y1="29" x2="193" y2="135" stroke="#2C4A3B" stroke-width="0.9" marker-start="url(#arr)" marker-end="url(#arr)"/>
      <text x="199" y="82" font-family="Manrope, Arial, sans-serif" font-size="7.6" font-weight="600" fill="#2C4A3B" transform="rotate(90 199 82)" text-anchor="middle">{lbl_front_h}</text>

      <!-- PANEL 2: ENVELOPE BACK OVERLAP -->
      <text x="228" y="16" font-family="Manrope, Arial, sans-serif" font-size="10" font-weight="700" fill="#2C4A3B">{lbl_back}</text>
      <rect x="228" y="29" width="250" height="106" rx="2" fill="#FFFFFF" stroke="#E2D9CE" stroke-width="1"/>
      <rect x="228" y="29" width="157" height="106" fill="#DFE8DC" fill-opacity="0.72" stroke="#2C4A3B" stroke-width="1.5"/>
      <rect x="321" y="29" width="157" height="106" fill="#C8D6C3" fill-opacity="0.58" stroke="#2C4A3B" stroke-width="1.5"/>
      <rect x="321" y="29" width="64" height="106" fill="#F4E2D9" fill-opacity="0.92" stroke="#B95D42" stroke-width="1.2"/>
      <line x1="329" y1="31" x2="329" y2="133" stroke="#B95D42" stroke-width="1.1" stroke-dasharray="3 2"/>
      <line x1="377" y1="31" x2="377" y2="133" stroke="#B95D42" stroke-width="1.1" stroke-dasharray="3 2"/>
      <text x="274" y="85" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.2" font-weight="700" fill="#2E2019">{lbl_back_l}</text>
      <text x="431" y="85" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.2" font-weight="700" fill="#2E2019">{lbl_back_r}</text>
      <text x="353" y="79" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="7.4" font-weight="700" fill="#B95D42">{"нахлёст" if lang == "ru" else "overlap"}</text>
      <text x="353" y="92" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="7.2" font-weight="600" fill="#584439">{"12–14 см" if lang == "ru" else "12–14 cm"}</text>

      <line x1="321" y1="23" x2="385" y2="23" stroke="#B95D42" stroke-width="1" marker-start="url(#arr-warm)" marker-end="url(#arr-warm)"/>
      <line x1="228" y1="146" x2="385" y2="146" stroke="#2C4A3B" stroke-width="0.9" marker-start="url(#arr)" marker-end="url(#arr)"/>
      <text x="306" y="159" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="7.6" font-weight="600" fill="#2C4A3B">{lbl_back_w}</text>
      <line x1="377" y1="133" x2="404" y2="152" stroke="#B95D42" stroke-width="0.9"/>
      <text x="407" y="159" font-family="Manrope, Arial, sans-serif" font-size="7.2" font-weight="600" fill="#B95D42">{lbl_hem}</text>

      <!-- PANEL 3: DOUBLE RUFFLE CROSS-SECTION -->
      <text x="504" y="16" font-family="Manrope, Arial, sans-serif" font-size="10" font-weight="700" fill="#2C4A3B">{lbl_ruffle}</text>
      <rect x="504" y="29" width="176" height="106" rx="4" fill="#FAF7F2" stroke="#E2D9CE" stroke-width="1"/>
      <rect x="520" y="45" width="144" height="32" fill="#F4E2D9" stroke="#B95D42" stroke-width="1.2"/>
      <line x1="520" y1="61" x2="664" y2="61" stroke="#2C4A3B" stroke-width="1.1" stroke-dasharray="4 3"/>
      <rect x="572" y="54" width="40" height="13" rx="2" fill="#F4E2D9"/>
      <text x="592" y="40" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="7.3" font-weight="700" fill="#B95D42">{lbl_cut_r}</text>
      <text x="592" y="63.5" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="7.1" font-weight="700" fill="#2C4A3B">{lbl_fold}</text>

      <path d="M 552 96 C 536 96, 536 118, 552 118 L 636 118 M 552 96 L 636 96" fill="none" stroke="#2C4A3B" stroke-width="2" stroke-linecap="round"/>
      <line x1="627" y1="91" x2="627" y2="123" stroke="#B95D42" stroke-width="1" stroke-dasharray="2 2"/>
      <text x="586" y="109.5" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="6.9" font-weight="700" fill="#2E2019">{lbl_fin_r}</text>
      <text x="592" y="130" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="6.8" fill="#584439">{lbl_open}</text>

      <!-- Footer micro legend -->
      <rect x="20" y="170" width="10" height="7" fill="#DFE8DC" stroke="#2C4A3B" stroke-width="0.9"/>
      <text x="34" y="176.5" font-family="Manrope, Arial, sans-serif" font-size="7.2" fill="#584439">{lbl_front}</text>
      <rect x="170" y="170" width="10" height="7" fill="#F4E2D9" stroke="#B95D42" stroke-width="0.9"/>
      <text x="184" y="176.5" font-family="Manrope, Arial, sans-serif" font-size="7.2" fill="#584439">{lbl_overlap}</text>
      <line x1="336" y1="173.5" x2="358" y2="173.5" stroke="#B95D42" stroke-width="1.2" stroke-dasharray="3 2"/>
      <text x="363" y="176.5" font-family="Manrope, Arial, sans-serif" font-size="7.2" fill="#584439">{lbl_hem} / {lbl_seam}</text>
    </svg>
    """


def build_html(lang: str) -> str:
    rows_html = []
    for label_ru, label_en, w, h, overlap in SIZES:
        fw, fh, bw, bh, rl, rw = calc_row(w, h, overlap)
        is_default = (w == 70 and h == 50)
        row_cls = ' class="is-default"' if is_default else ""
        if lang == "ru":
            size_lbl = label_ru + (" ★" if is_default else "")
            front_str = f"{fmt_num(fw, lang)} × {fmt_num(fh, lang)} см"
            back_str = f"{fmt_num(bw, lang)} × {fmt_num(bh, lang)} см"
            ov_str = f"{overlap} см"
            ruf_str = f"{rl} × {rw} см"
        else:
            size_lbl = label_en + (" ★" if is_default else "")
            front_str = cm_pair_in(fw, fh)
            back_str = cm_pair_in(bw, bh)
            ov_str = f"{overlap} cm ({overlap / 2.54:.1f}&quot;)"
            ruf_str = f'{rl}×{rw} cm <span class="in">({rl / 2.54:.1f}×{rw / 2.54:.1f}&quot;)</span>'
        rows_html.append(
            f"<tr{row_cls}>"
            f"<td><strong>{size_lbl}</strong></td>"
            f"<td>{front_str}</td>"
            f"<td>{back_str}</td>"
            f"<td>{ov_str}</td>"
            f"<td>{ruf_str}</td>"
            f"</tr>"
        )
    table_rows = "\n".join(rows_html)
    svg_diagram = build_svg_diagram(lang)

    if lang == "ru":
        t = {
            "html_lang": "ru",
            "kicker": "CRAFTYNOOK HOME · ШВЕЙНАЯ ПАМЯТКА",
            "title": "Наволочка с запа́хом (без молнии) — раскрой A4",
            "subtitle": "Таблица на 5 популярных размеров, формулы под любые мерки и схема нахлёста запа́ха. Припуск 1 см учтён везде, двойная подгибка запа́ха 1+1 см.",
            "scheme_title": "Схема деталей и нахлёста запа́ха",
            "table_title": "Таблица раскроя на 5 стандартных размеров (★ — 50×70 по умолчанию)",
            "th_size": "Готовый размер",
            "th_front": "Перед (×1)",
            "th_back": "Спинка (×2)",
            "th_overlap": "Нахлёст",
            "th_ruffle": "Оборка 4 см (×1)*",
            "table_note": "* Необязательная двойная оборка (ширина в готовом виде 4 см, коэффициент сборки 1,65×). Для ширины 3 см кроите полосу 8 см, для 5 см — 12 см.",
            "formula_title": "Универсальные формулы (Ш — ширина, В — высота подушки)",
            "formulas": [
                ("Передняя деталь (×1):", "(Ш + 2) × (В + 2) см — припуск 1 см со всех 4 сторон"),
                ("Половинка спинки (×2):", "(Ш / 2 + Нахлёст / 2 + 3) × (В + 2) см — 1 см припуск + 1+1 см подгибка"),
                ("Двойная оборка (×1 составная):", "длина 2×(Ш + В) × (1,5–1,8) + 4 см · ширина 2×r + 2 см"),
                ("Расход ткани (ширина 150 см):", "без оборки ≈ 0,6–1,2 м · с оборкой ≈ 1,0–1,7 м (плюс 5% на декатировку)"),
            ],
            "steps_title": "6 коротких шагов пошива",
            "steps": [
                ("01", "Декатируйте (выстирайте и отпарьте) хлопок/лён, выкроите 3 детали (перед + 2 половинки спинки) и при желании полосы для оборки."),
                ("02", "Выполните двойную подгибку 1+1 см на одном внутреннем крае каждой половинки спинки, приутюжьте и отстрочите."),
                ("03", "Опционально (с оборкой): стачайте полосы в кольцо, сложите вдоль изнанкой внутрь, соберите 2 строчками по длине периметра."),
                ("04", "Опционально (с оборкой): приметайте оборку к лицевой стороне переда сгибом внутрь, оставляя чуть больше сборки на 4 углах."),
                ("05", "Сложите перед лицом вверх, сверху внахлёст (12–14 см) две половинки спинки лицом вниз. Стачайте периметр 1 см с закрепками на нахлёсте."),
                ("06", "Срежьте уголки наискосок, обметайте припуски (или сшейте французским швом без оборки), выверните через запа́х и отутюжьте."),
            ],
            "tutorial_title": "Онлайн-калькулятор раскроя и полная инструкция",
            "tutorial_text": "Введите свой размер подушки (см или дюймы), включите или выключите двойную оборку 3 / 4 / 5 см и получите живую схему на сайте:",
            "tutorial_url": "https://vika01083515559.github.io/envelope-pillowcase/",
            "print_tip": "Печать: лист A4, масштаб 100% / «Фактический размер» (книжная ориентация).",
            "footer": f"© 2027 CraftyNook Home · {VERSION} · Бесплатно для личного творчества",
        }
    else:
        t = {
            "html_lang": "en",
            "kicker": "CRAFTYNOOK HOME · SEWING CHEAT SHEET",
            "title": "Envelope Pillowcase (No Zipper) — A4 Cutting Guide",
            "subtitle": "5 standard pillow sizes, universal cut formulas, and envelope overlap diagram. Includes 1 cm seam allowance everywhere and 1+1 cm double hems.",
            "scheme_title": "Cut Pieces & Envelope Overlap Diagram",
            "table_title": "Cutting Chart — 5 Standard Sizes (★ = 50×70 cm default)",
            "th_size": "Finished Size",
            "th_front": "Front (×1)",
            "th_back": "Back (×2)",
            "th_overlap": "Overlap",
            "th_ruffle": "4 cm Ruffle (×1)*",
            "table_note": '* Optional double ruffle (4 cm / 1.6" finished width, 1.65× gather ratio). Cut 8 cm strips for 3 cm finished ruffle, or 12 cm strips for 5 cm.',
            "formula_title": "Universal Cut Formulas (W = finished width, H = finished height)",
            "formulas": [
                ("Front panel (×1):", "(W + 2) × (H + 2) cm — includes 1 cm seam allowance on all 4 edges"),
                ("Back panel (×2):", "(W / 2 + Overlap / 2 + 3) × (H + 2) cm — 1 cm outer seam + 1+1 cm double hem"),
                ("Double ruffle (×1 loop):", "length 2×(W + H) × (1.5–1.8) + 4 cm · cut width 2×r + 2 cm"),
                ("Fabric estimate (150 cm / 60\" wide):", "plain ≈ 0.6–1.2 m (0.7–1.3 yd) · ruffled ≈ 1.0–1.7 m (1.1–1.9 yd)"),
            ],
            "steps_title": "6 Quick Sewing Steps",
            "steps": [
                ("01", "Pre-wash & press cotton/linen for shrinkage. Cut 1 front, 2 back panels, and optional ruffle strips."),
                ("02", "Press and stitch a 1+1 cm double-fold hem along one inner vertical edge of each back panel."),
                ("03", "Optional (ruffle): join strips into a loop, fold lengthwise wrong sides together, gather with 2 basting rows to match front perimeter."),
                ("04", "Optional (ruffle): baste ruffle to right side of front panel (fold facing inward), easing extra fullness around all 4 corners."),
                ("05", "Layer front right side up, overlap both back panels right side down (12–14 cm overlap). Stitch perimeter at 1 cm, backstitching at overlap edges."),
                ("06", "Clip corners diagonally, finish edges with zigzag/serger (or French seams when plain), turn right side out through the overlap, and press crisp."),
            ],
            "tutorial_title": "Interactive Cutting Calculator & Full Tutorial",
            "tutorial_text": "Enter any custom pillow size (cm or inches), toggle the optional 3 / 4 / 5 cm double ruffle, and preview the live diagram online:",
            "tutorial_url": "https://vika01083515559.github.io/envelope-pillowcase/?lang=en",
            "print_tip": 'Print: A4 paper, 100% / "Actual Size" scaling (portrait orientation).',
            "footer": f"© 2027 CraftyNook Home · {VERSION} · Free for personal crafting",
        }

    formulas_html = "\n".join(
        f'<li><strong>{k}</strong> <span>{v}</span></li>' for k, v in t["formulas"]
    )
    steps_html = "\n".join(
        f'<div class="step-cell"><span class="step-n">{num}</span><p>{txt}</p></div>'
        for num, txt in t["steps"]
    )

    return f"""<!DOCTYPE html>
<html lang="{t['html_lang']}">
<head>
<meta charset="UTF-8">
<title>{t['title']}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  @page {{ size: A4 portrait; margin: 0; }}
  * {{ box-sizing: border-box; }}
  html, body {{
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 297mm;
    background: #FAF7F2;
    color: #2E2019;
    font-family: 'Manrope', Arial, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .page {{
    width: 210mm;
    height: 297mm;
    padding: 8.5mm 11mm 7.5mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 2.8mm;
    overflow: hidden;
  }}
  .header {{
    background: #DFE8DC;
    border-top: 3px solid #2C4A3B;
    border-bottom: 1.2px dashed #2C4A3B;
    padding: 3.4mm 5mm;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 5mm;
    border-radius: 3px;
  }}
  .kicker {{
    font-size: 7pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #B95D42;
    margin-bottom: 1mm;
  }}
  h1 {{
    margin: 0 0 1.2mm;
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 18pt;
    font-weight: 700;
    line-height: 1.08;
    color: #2E2019;
  }}
  .subtitle {{
    margin: 0;
    font-size: 7.7pt;
    line-height: 1.32;
    color: #584439;
    max-width: 148mm;
  }}
  .badge {{
    background: #2C4A3B;
    color: #FAF7F2;
    font-size: 7pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    padding: 1.8mm 3mm;
    border-radius: 2px;
    white-space: nowrap;
    flex-shrink: 0;
  }}
  .card {{
    background: #FFFFFF;
    border: 1px solid #E2D9CE;
    border-radius: 3px;
    padding: 2.8mm 4mm;
  }}
  .section-title {{
    margin: 0 0 2mm;
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 12pt;
    font-weight: 700;
    color: #2C4A3B;
    border-bottom: 1px solid #E2D9CE;
    padding-bottom: 1mm;
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 7.6pt;
  }}
  th {{
    background: #2C4A3B;
    color: #FAF7F2;
    font-weight: 700;
    text-align: left;
    padding: 1.5mm 2.2mm;
    font-size: 7.1pt;
    letter-spacing: 0.02em;
  }}
  td {{
    padding: 1.5mm 2.2mm;
    border-bottom: 1px solid #E2D9CE;
    color: #2E2019;
    vertical-align: middle;
  }}
  tr.is-default td {{
    background: #F4E2D9;
  }}
  .in {{
    color: #7B675C;
    font-size: 6.6pt;
    font-weight: 500;
  }}
  .note {{
    margin: 1.5mm 0 0;
    font-size: 6.9pt;
    line-height: 1.3;
    color: #584439;
  }}
  .formula-list {{
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.3mm 4.5mm;
    font-size: 7.2pt;
    line-height: 1.3;
  }}
  .formula-list li strong {{
    color: #B95D42;
    display: block;
    font-size: 7pt;
  }}
  .steps-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.8mm 5mm;
  }}
  .step-cell {{
    display: flex;
    align-items: flex-start;
    gap: 2.2mm;
    border-top: 1px solid #EFE8DF;
    padding-top: 1.4mm;
  }}
  .step-n {{
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-style: italic;
    font-size: 11.8pt;
    font-weight: 700;
    line-height: 1;
    color: #B95D42;
    min-width: 5.5mm;
    flex-shrink: 0;
  }}
  .step-cell p {{
    margin: 0;
    font-size: 7.1pt;
    line-height: 1.3;
    color: #2E2019;
  }}
  .tutorial-box {{
    background: #F4E2D9;
    border: 1.2px dashed #B95D42;
    border-radius: 3px;
    padding: 2.8mm 4.5mm;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 4mm;
  }}
  .tutorial-box h2 {{
    margin: 0 0 0.8mm;
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 11.5pt;
    font-weight: 700;
    color: #2C4A3B;
  }}
  .tutorial-box p {{
    margin: 0;
    font-size: 7.1pt;
    line-height: 1.3;
    color: #584439;
  }}
  .tutorial-link {{
    display: inline-block;
    background: #2C4A3B;
    color: #FAF7F2;
    text-decoration: none;
    font-size: 7.1pt;
    font-weight: 700;
    padding: 2mm 3.4mm;
    border-radius: 3px;
    white-space: nowrap;
    flex-shrink: 0;
  }}
  .footer {{
    border-top: 1px solid #E2D9CE;
    padding-top: 1.6mm;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 5mm;
    font-size: 6.8pt;
    color: #7B675C;
  }}
</style>
</head>
<body>
  <section class="page">
    <header class="header">
      <div>
        <div class="kicker">{t['kicker']}</div>
        <h1>{t['title']}</h1>
        <p class="subtitle">{t['subtitle']}</p>
      </div>
      <div class="badge">PDF A4 · {VERSION}</div>
    </header>

    <div class="card">
      <h2 class="section-title">{t['scheme_title']}</h2>
      {svg_diagram}
    </div>

    <div class="card">
      <h2 class="section-title">{t['table_title']}</h2>
      <table>
        <thead>
          <tr>
            <th>{t['th_size']}</th>
            <th>{t['th_front']}</th>
            <th>{t['th_back']}</th>
            <th>{t['th_overlap']}</th>
            <th>{t['th_ruffle']}</th>
          </tr>
        </thead>
        <tbody>
          {table_rows}
        </tbody>
      </table>
      <p class="note">{t['table_note']}</p>
    </div>

    <div class="card">
      <h2 class="section-title">{t['formula_title']}</h2>
      <ul class="formula-list">
        {formulas_html}
      </ul>
    </div>

    <div class="card">
      <h2 class="section-title">{t['steps_title']}</h2>
      <div class="steps-grid">
        {steps_html}
      </div>
    </div>

    <div class="tutorial-box">
      <div>
        <h2>{t['tutorial_title']}</h2>
        <p>{t['tutorial_text']}</p>
      </div>
      <a class="tutorial-link" href="{t['tutorial_url']}">vika01083515559.github.io/envelope-pillowcase/</a>
    </div>

    <footer class="footer">
      <span>{t['print_tip']}</span>
      <span>{t['footer']}</span>
    </footer>
  </section>
</body>
</html>
"""


def verify_pdf(pdf_path: Path):
    raw = pdf_path.read_bytes()
    media_boxes = re.findall(
        rb"/MediaBox\s*\[\s*([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s*\]",
        raw,
    )
    pages = re.findall(rb"/Type\s*/Page(?![sA-Za-z])", raw)
    info = {"bytes": len(raw), "pages": len(pages), "size_mm": None}
    if media_boxes:
        x0, y0, x1, y1 = (float(v) for v in media_boxes[0])
        info["size_mm"] = (
            round((x1 - x0) * 25.4 / 72.0, 2),
            round((y1 - y0) * 25.4 / 72.0, 2),
        )
    return info


def render_guide(lang: str, out_pdf: Path, out_png: Path):
    html = build_html(lang)
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html)
        tmp_path = tmp.name

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 794, "height": 1123}, device_scale_factor=2)
            page.goto(f"file://{tmp_path}", wait_until="networkidle")
            page.pdf(
                path=str(out_pdf),
                width="210mm",
                height="297mm",
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
                print_background=True,
                prefer_css_page_size=True,
            )
            page.locator(".page").first.screenshot(path=str(out_png))
            browser.close()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    render_guide("ru", OUT_PDF_RU, ARTIFACT_DIR / "ep_pdf_ru_preview.png")
    render_guide("en", OUT_PDF_EN, ARTIFACT_DIR / "ep_pdf_en_preview.png")
    for label, path in (("RU", OUT_PDF_RU), ("EN", OUT_PDF_EN)):
        info = verify_pdf(path)
        print(f"{label}: {path.name} -> {info}")
        if info["pages"] != 1:
            raise SystemExit(f"Expected 1 page for {label}, got {info['pages']}")


if __name__ == "__main__":
    main()
