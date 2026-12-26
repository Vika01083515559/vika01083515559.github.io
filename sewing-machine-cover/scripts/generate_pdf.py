#!/usr/bin/env python3
"""Generate two clean 1-page A4 printable PDF cutting sheets (RU and EN)
for the CraftyNook Home Sewing Machine Cover with pockets, hemmed front ruffle, and side bows.
The full 5-step sewing instructions stay on the website with a clickable link on the sheet.
"""

from pathlib import Path
import os
import re
import tempfile

from playwright.sync_api import sync_playwright

REPO_DIR = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_DIR / "sewing-machine-cover" / "patterns"
OUT_PDF_RU = OUT_DIR / "sewing-machine-cover-guide-ru.pdf"
OUT_PDF_EN = OUT_DIR / "sewing-machine-cover-guide-en.pdf"
VERSION = "v1.0.3"

PRESETS = [
    ("S", 36, 27, 16),
    ("M", 41, 30, 18),
    ("L", 46, 32, 21),
]


def calc_pieces(w: int, h: int, d: int):
    w_cut = w + 4
    l_cut = 2 * h + d - 7 + 4
    p_h = max(15, min(21, round(h * 0.5) + 2))
    r_len = round(w_cut * 1.6)
    r_h = 10
    t_len = round(d * 1.5 + 11)
    t_h = 9
    return {
        "w_cut": w_cut,
        "l_cut": l_cut,
        "p_h": p_h,
        "r_len": r_len,
        "r_h": r_h,
        "t_len": t_len,
        "t_h": t_h,
    }


def cm_in(cm: int) -> str:
    inches = cm / 2.54
    return f"{cm} cm ({inches:.1f}&quot;)"


def build_svg_diagram(lang: str) -> str:
    if lang == "ru":
        lbl_main = "1. Основа «мостик»"
        lbl_main_sub = "Лицевая · Подкладка · Синтепон 100 г/м²"
        lbl_main_dim = "Ш + 4 см"
        lbl_main_len = "2×В + Г − 7 + 4 см"
        lbl_fold_note = "перед короче на 7 см под рюшу"
        lbl_front = "перед (−7 см)"
        lbl_top = "верх"
        lbl_back = "спинка"
        lbl_pocket = "2. Передний карман × 2 (+ дублерин × 1)"
        lbl_pocket_dim = "Ш + 4 см"
        lbl_pocket_h = "15–21 см"
        lbl_pocket_note = "вровень с низом переда · 2–3 секции"
        lbl_ruffle = "3. Рюша на перед с подгибкой низа × 1"
        lbl_ruffle_dim = "≈ 1,6 × (Ш + 4 см) × 10 см"
        lbl_ruffle_hem = "подгибка низа 1 + 1 см (готовая 7 см) · сзади — ×2"
        lbl_ties = "4. Завязки-банты × 4"
        lbl_ties_dim = "1,5×Г + 11 см × 9 см"
        lbl_ties_note = "один конец можно скосить"
        seam_note = "Припуски 1 см уже включены во все детали"
    else:
        lbl_main = "1. Main Cover Panel"
        lbl_main_sub = "Outer · Lining · Batting 100 g/m²"
        lbl_main_dim = "W + 4 cm"
        lbl_main_len = "2×H + D − 7 + 4 cm"
        lbl_fold_note = "front is 7 cm shorter for ruffle"
        lbl_front = "front (−7 cm)"
        lbl_top = "top"
        lbl_back = "back"
        lbl_pocket = "2. Front Pocket × 2 (+ interfacing × 1)"
        lbl_pocket_dim = "W + 4 cm"
        lbl_pocket_h = "15–21 cm"
        lbl_pocket_note = "flush with front hem · 2–3 sections"
        lbl_ruffle = "3. Front Ruffle with Hemmed Bottom × 1"
        lbl_ruffle_dim = "≈ 1.6 × (W + 4 cm) × 10 cm"
        lbl_ruffle_hem = "1 + 1 cm double hem (7 cm finished) · ×2 for back"
        lbl_ties = "4. Side Bow Ties × 4"
        lbl_ties_dim = "1.5×D + 11 cm × 9 cm"
        lbl_ties_note = "angle one tip for neat bows"
        seam_note = "1 cm (⅜&quot;) seam allowance already included in all pieces"

    return f"""
<svg viewBox="0 0 700 262" width="100%" xmlns="http://www.w3.org/2000/svg" role="img">
  <defs>
    <marker id="arr" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M0,1 L8,4 L0,7 z" fill="#8B623B"/>
    </marker>
  </defs>
  <rect x="1" y="1" width="698" height="260" rx="12" fill="#FFFDFB" stroke="#E5D9CA" stroke-width="1.4"/>

  <!-- 1. Main panel -->
  <g transform="translate(26,22)">
    <text x="0" y="0" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#3B2F2F">{lbl_main}</text>
    <text x="0" y="13" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.6" fill="#7C6B63">{lbl_main_sub}</text>

    <rect x="26" y="42" width="184" height="172" rx="4" fill="#F5ECE1" stroke="#8B623B" stroke-width="1.8"/>
    <!-- Zones: front / top / back -->
    <line x1="26" y1="98" x2="210" y2="98" stroke="#8B623B" stroke-width="1.1" stroke-dasharray="5 4"/>
    <line x1="26" y1="142" x2="210" y2="142" stroke="#8B623B" stroke-width="1.1" stroke-dasharray="5 4"/>
    <text x="118" y="74" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.2" fill="#5C4D48">{lbl_front}</text>
    <text x="118" y="124" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#8B623B">{lbl_top}</text>
    <text x="118" y="182" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" fill="#5C4D48">{lbl_back}</text>
    <text x="118" y="227" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.1" fill="#7C6B63">{lbl_fold_note}</text>

    <!-- Width dim -->
    <line x1="28" y1="33" x2="208" y2="33" stroke="#8B623B" stroke-width="1" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <text x="118" y="28" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9" font-weight="700" fill="#8B623B">{lbl_main_dim}</text>

    <!-- Length dim -->
    <line x1="12" y1="44" x2="12" y2="212" stroke="#8B623B" stroke-width="1" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <text x="7" y="128" text-anchor="middle" transform="rotate(-90 7 128)" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.6" font-weight="700" fill="#8B623B">{lbl_main_len}</text>
  </g>

  <!-- 2. Front pocket -->
  <g transform="translate(274,22)">
    <text x="0" y="0" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#3B2F2F">{lbl_pocket}</text>
    <rect x="0" y="24" width="212" height="58" rx="4" fill="#EEF3EE" stroke="#4B7558" stroke-width="1.6"/>
    <!-- Pocket dividers -->
    <line x1="70" y1="24" x2="70" y2="82" stroke="#4B7558" stroke-width="1" stroke-dasharray="4 3"/>
    <line x1="142" y1="24" x2="142" y2="82" stroke="#4B7558" stroke-width="1" stroke-dasharray="4 3"/>
    <rect x="30" y="37" width="152" height="32" rx="4" fill="#EEF3EE" opacity="0.96"/>
    <text x="106" y="50" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#3D5F47">{lbl_pocket_dim} × {lbl_pocket_h}</text>
    <text x="106" y="64" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="7.9" fill="#5C4D48">{lbl_pocket_note}</text>
  </g>

  <!-- 3. Single ruffle with hemmed bottom -->
  <g transform="translate(274,116)">
    <text x="0" y="0" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#3B2F2F">{lbl_ruffle}</text>
    <rect x="0" y="14" width="388" height="44" rx="4" fill="#FBF4E8" stroke="#8B623B" stroke-width="1.5"/>
    <line x1="0" y1="45" x2="388" y2="45" stroke="#8B623B" stroke-width="1" stroke-dasharray="4 3"/>
    <text x="194" y="32" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9" font-weight="700" fill="#8B623B">{lbl_ruffle_dim}</text>
    <text x="194" y="54" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="7.7" fill="#5C4D48">{lbl_ruffle_hem}</text>
  </g>

  <!-- 4. Side bow ties -->
  <g transform="translate(274,186)">
    <text x="0" y="0" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#3B2F2F">{lbl_ties}</text>
    <polygon points="0,12 166,12 178,24 166,36 0,36" fill="#EEF3EE" stroke="#4B7558" stroke-width="1.4"/>
    <text x="86" y="27" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#3D5F47">{lbl_ties_dim}</text>
    <polygon points="196,12 362,12 374,24 362,36 196,36" fill="#EEF3EE" stroke="#4B7558" stroke-width="1.4"/>
    <text x="282" y="27" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.8" fill="#5C4D48">× 4 ({lbl_ties_note})</text>
  </g>

  <text x="532" y="246" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.8" font-weight="700" fill="#8B623B">{seam_note}</text>
</svg>"""


def build_table_rows(lang: str) -> str:
    names_ru = {"S": "Компактная (S)", "M": "Стандартная (M)", "L": "Большая (L)"}
    names_en = {"S": "Compact (S)", "M": "Standard (M)", "L": "Large (L)"}
    rows = []
    for code, w, h, d in PRESETS:
        p = calc_pieces(w, h, d)
        if lang == "ru":
            rows.append(
                f"<tr>"
                f"<td><strong>{names_ru[code]}</strong><br><span class='muted'>{w}×{h}×{d} см</span></td>"
                f"<td>{p['w_cut']}×{p['l_cut']} см<br><span class='muted'>верх, подкладка, синтепон</span></td>"
                f"<td>{p['w_cut']}×{p['p_h']} см<br><span class='muted'>2 дет. + 1 дублерин</span></td>"
                f"<td>{p['r_len']}×{p['r_h']} см<br><span class='muted'>подгибка 1+1 см · сзади ×2</span></td>"
                f"<td>{p['t_len']}×{p['t_h']} см<br><span class='muted'>4 детали</span></td>"
                f"</tr>"
            )
        else:
            rows.append(
                f"<tr>"
                f"<td><strong>{names_en[code]}</strong><br><span class='muted'>{w}×{h}×{d} cm</span></td>"
                f"<td>{cm_in(p['w_cut'])} ×<br>{cm_in(p['l_cut'])}</td>"
                f"<td>{cm_in(p['w_cut'])} ×<br>{cm_in(p['p_h'])}</td>"
                f"<td>{cm_in(p['r_len'])} ×<br>{cm_in(p['r_h'])}<br><span class='muted'>hem 1+1 cm · ×2 back</span></td>"
                f"<td>{cm_in(p['t_len'])} ×<br>{cm_in(p['t_h'])}</td>"
                f"</tr>"
            )
    return "\n".join(rows)


def build_html(lang: str) -> str:
    svg_diagram = build_svg_diagram(lang)
    table_rows = build_table_rows(lang)

    if lang == "ru":
        t = {
            "kicker": "CraftyNook Home · Бесплатная памятка раскроя (1 лист A4)",
            "title": "Чехол-органайзер на швейную машинку",
            "subtitle": "Раскрой по вашим меркам (припуск 1 см учтён) · карманы, рюша с подгибкой низа и боковые банты",
            "scheme_title": "Схема раскроя деталей (прямоугольники)",
            "table_title": "Готовые размеры для 3 типовых машинок",
            "th_size": "Размер машинки (Ш×В×Г)",
            "th_main": "Основа «мостик» (×1)",
            "th_pocket": "Карман (×2)",
            "th_ruffle": "Рюша на перед (×1)",
            "th_ties": "Банты (×4)",
            "note_measure": "<strong>Как снять мерки:</strong> измерьте корпус машинки в самых широких точках (ширина <strong>Ш</strong>, высота до ручки <strong>В</strong> и глубина с маховиком <strong>Г</strong>). Перед основы уже укорочен на <strong>7 см</strong> под рюшу — для точного расчёта используйте онлайн-калькулятор на странице выкройки.",
            "mat_title": "Что понадобится для пошива",
            "mat_items": [
                "<strong>Основная ткань:</strong> 50–60 см льна или плотного хлопка (ширина 140–150 см) для лицевой детали.",
                "<strong>Подкладка:</strong> 50–60 см хлопка, бязи или поплина.",
                "<strong>Тонкий синтепон (100 г/м²):</strong> отрез размером с основу — держит мягкую форму и защищает от пыли.",
                "<strong>Ткань-компаньон:</strong> 40–50 см на передний карман, рюшу (10 см) и 4 боковых банта.",
                "<strong>Дублерин или флизелин:</strong> тонкий, для укрепления одной детали переднего кармана.",
                "<strong>Инструменты:</strong> нитки в тон, булавки/зажимы, мел или исчезающий маркер, утюг.",
            ],
            "quilting_tip": "<strong>Подсказка для ровной стёжки:</strong> перед стёжкой прочертите по линейке полосы (клетку или диагонали) тонким кусочком сухого мыла, портновским мелком или исчезающей/терморучкой по ткани (проверьте на обрезке) и стегайте от центра к краям — мыло счищается щёткой/паром, терморучка исчезает от утюга.",
            "tutorial_title": "Пошаговая инструкция пошива (5 шагов) и советы для новичков",
            "tutorial_text": "Подробный мастер-класс (стёжка, карман с отделочной строчкой 5 мм и двойной закрепкой, рюша с подгибкой 1+1 см в чистый шов с подкладкой, банты, контрастный кант, рюша сзади ×2 и джинсы) всегда открыт на сайте:",
            "tutorial_url": "https://vika01083515559.github.io/sewing-machine-cover/?lang=ru#steps",
            "tutorial_hint": "Нажмите на ссылку в PDF или перейдите на страницу проекта — там же работает калькулятор Ш×В×Г.",
            "print_tip": "Печать: формат A4, масштаб 100% · Все детали кроятся по сантиметровой ленте.",
            "footer": f"CraftyNook Home · vika01083515559.github.io/sewing-machine-cover/ · {VERSION}",
        }
    else:
        t = {
            "kicker": "CraftyNook Home · Free 1-Page A4 Cutting Sheet",
            "title": "Sewing Machine Cover Organizer",
            "subtitle": "Cut-to-fit guide (1 cm / ⅜&quot; seam allowance included) · pockets, hemmed ruffle &amp; side bows",
            "scheme_title": "Cutting Layout (All Straight Rectangles)",
            "table_title": "Ready-Made Measurements for 3 Machine Sizes",
            "th_size": "Machine Size (W×H×D)",
            "th_main": "Main Panel (×1)",
            "th_pocket": "Pocket (×2)",
            "th_ruffle": "Front Ruffle (×1)",
            "th_ties": "Bow Ties (×4)",
            "note_measure": "<strong>How to measure:</strong> measure your machine at the widest points — width <strong>W</strong>, height including handle <strong>H</strong>, and depth including handwheel <strong>D</strong>. The front panel is already shortened by <strong>7 cm</strong> for the ruffle — use the live calculator on the pattern page for custom sizes.",
            "mat_title": "Materials Checklist",
            "mat_items": [
                "<strong>Main fabric:</strong> 50–60 cm (⅔ yd) linen or medium cotton for the quilted outer panel.",
                "<strong>Lining fabric:</strong> 50–60 cm (⅔ yd) lightweight cotton or poplin.",
                "<strong>Thin batting (100 g/m² / low-loft):</strong> cut to match the main panel for gentle dust protection.",
                "<strong>Contrast fabric:</strong> 40–50 cm (½ yd) for the front pocket, ruffle (10 cm tall), and 4 side bows.",
                "<strong>Fusible interfacing:</strong> lightweight, to reinforce one front pocket layer.",
                "<strong>Notions:</strong> matching thread, pins or clips, chalk/disappearing marker, iron.",
            ],
            "quilting_tip": "<strong>Straight quilting tip:</strong> before quilting, draw lines with a ruler using a thin dry soap sliver, tailor's chalk, or a disappearing/heat-erasable pen (test on a scrap first) and quilt from the center outward — soap/chalk brushes or steams off, and heat-erasable marks vanish with an iron.",
            "tutorial_title": "Step-by-Step Sewing Tutorial (5 Steps) &amp; Beginner Tips",
            "tutorial_text": "Follow the full guide (quilting, pocket with 5 mm topstitching, hemmed 1+1 cm ruffle sewn cleanly into the lining seam, side bows, contrast bias tape, optional back ruffle ×2 &amp; denim tips) on our website:",
            "tutorial_url": "https://vika01083515559.github.io/sewing-machine-cover/?lang=en#steps",
            "tutorial_hint": "Click the link above or visit the project page — the live W×H×D calculator is there too.",
            "print_tip": "Print: A4 paper, 100% scale · Cut every rectangle directly with a ruler or tape measure.",
            "footer": f"CraftyNook Home · vika01083515559.github.io/sewing-machine-cover/ · {VERSION}",
        }

    mats_html = "\n".join(f"<li>{item}</li>" for item in t["mat_items"])

    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8" />
<style>
  @page {{
    size: 210mm 297mm;
    margin: 0;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 210mm;
    height: 297mm;
    overflow: hidden;
    background: #ffffff;
    color: #3B2F2F;
    font-family: "Liberation Sans", "DejaVu Sans", sans-serif;
    font-size: 9.6pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .page {{
    width: 210mm;
    height: 297mm;
    padding: 8.5mm 12mm 7.5mm;
    background: #FAF6F0;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 2.5mm;
  }}

  .header {{
    border-bottom: 1.5px solid #D9CBB9;
    padding-bottom: 2.2mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 8mm;
  }}
  .kicker {{
    font-size: 7.7pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #8B623B;
    margin-bottom: 1mm;
  }}
  h1 {{
    font-family: "Liberation Serif", "DejaVu Serif", serif;
    font-size: 18.8pt;
    line-height: 1.06;
    color: #3B2F2F;
    font-weight: 700;
  }}
  .subtitle {{
    font-size: 8.3pt;
    color: #5C4D48;
    margin-top: 0.9mm;
  }}
  .badge {{
    flex-shrink: 0;
    padding: 1.4mm 3.2mm;
    border-radius: 999px;
    background: #F3ECE2;
    border: 1px solid #D9CBB9;
    font-size: 7.8pt;
    font-weight: 700;
    color: #8B623B;
    white-space: nowrap;
  }}

  .card {{
    background: #FFFDFB;
    border: 1px solid #E5D9CA;
    border-radius: 10px;
    padding: 2.7mm 4mm;
  }}
  .section-title {{
    font-family: "Liberation Serif", "DejaVu Serif", serif;
    font-size: 12.2pt;
    font-weight: 700;
    color: #3B2F2F;
    margin-bottom: 1.5mm;
    line-height: 1.12;
  }}

  table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 8.15pt;
  }}
  th {{
    background: #F3ECE2;
    color: #3B2F2F;
    font-weight: 700;
    text-align: left;
    padding: 1.6mm 2mm;
    border-bottom: 1.2px solid #D9CBB9;
  }}
  td {{
    padding: 1.55mm 2mm;
    border-bottom: 1px solid #EDE3D5;
    vertical-align: top;
    line-height: 1.24;
  }}
  tr:last-child td {{ border-bottom: none; }}
  .muted {{ color: #7C6B63; font-size: 7.3pt; }}

  .note {{
    margin-top: 1.8mm;
    padding: 1.7mm 2.6mm;
    border-radius: 7px;
    background: #FBF4E8;
    border-left: 3px solid #8B623B;
    font-size: 7.9pt;
    line-height: 1.3;
    color: #5C4D48;
  }}

  .mat-list {{
    list-style: none;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.4mm 4.5mm;
    font-size: 8.1pt;
    line-height: 1.3;
    color: #5C4D48;
  }}
  .mat-list li {{
    padding-left: 4.2mm;
    position: relative;
  }}
  .mat-list li::before {{
    content: "✓";
    position: absolute;
    left: 0;
    top: 0;
    color: #4B7558;
    font-weight: 700;
  }}
  .mat-list strong {{ color: #3B2F2F; }}

  .tutorial-box {{
    background: #EEF3EE;
    border: 1.2px solid #C6D5C7;
    border-left: 4px solid #4B7558;
    border-radius: 10px;
    padding: 2.6mm 4mm;
  }}
  .tutorial-box h2 {{
    font-family: "Liberation Serif", "DejaVu Serif", serif;
    font-size: 12pt;
    color: #2E4A36;
    margin-bottom: 1.2mm;
    line-height: 1.15;
  }}
  .tutorial-box p {{
    font-size: 8.2pt;
    line-height: 1.34;
    color: #36473A;
  }}
  .tutorial-link {{
    display: inline-block;
    margin-top: 1.5mm;
    padding: 1.3mm 2.8mm;
    border-radius: 6px;
    background: #FFFDFB;
    border: 1px solid #B7C9B8;
    color: #2E4A36;
    font-size: 8.1pt;
    font-weight: 700;
    text-decoration: underline;
    word-break: break-all;
  }}
  .tutorial-hint {{
    margin-top: 1.3mm;
    font-size: 7.7pt !important;
    color: #506354 !important;
  }}

  .footer {{
    margin-top: auto;
    border-top: 1px solid #D9CBB9;
    padding-top: 1.8mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8mm;
    font-size: 7.4pt;
    line-height: 1.28;
    color: #7C6B63;
  }}
  .footer span:last-child {{
    text-align: right;
    white-space: nowrap;
    flex-shrink: 0;
  }}
</style>
</head>
<body>
  <section class="page">
    <div class="header">
      <div>
        <div class="kicker">{t['kicker']}</div>
        <h1>{t['title']}</h1>
        <p class="subtitle">{t['subtitle']}</p>
      </div>
      <div class="badge">PDF A4 · {VERSION}</div>
    </div>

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
            <th>{t['th_main']}</th>
            <th>{t['th_pocket']}</th>
            <th>{t['th_ruffle']}</th>
            <th>{t['th_ties']}</th>
          </tr>
        </thead>
        <tbody>
          {table_rows}
        </tbody>
      </table>
      <p class="note">{t['note_measure']}</p>
    </div>

    <div class="card">
      <h2 class="section-title">{t['mat_title']}</h2>
      <ul class="mat-list">
        {mats_html}
      </ul>
      <p class="note">{t['quilting_tip']}</p>
    </div>

    <div class="tutorial-box">
      <h2>{t['tutorial_title']}</h2>
      <p>{t['tutorial_text']}</p>
      <a class="tutorial-link" href="{t['tutorial_url']}">{t['tutorial_url']}</a>
      <p class="tutorial-hint">{t['tutorial_hint']}</p>
    </div>

    <div class="footer">
      <span>{t['print_tip']}</span>
      <span>{t['footer']}</span>
    </div>
  </section>
</body>
</html>"""


def verify_pdf(pdf_path: Path):
    raw = pdf_path.read_bytes()
    media_boxes = re.findall(
        rb"/MediaBox\s*\[\s*([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s+([0-9.\-]+)\s*\]",
        raw,
    )
    pages = re.findall(rb"/Type\s*/Page(?![sA-Za-z])", raw)
    info = {
        "bytes": len(raw),
        "pages": len(pages),
        "size_mm": None,
    }
    if media_boxes:
        x0, y0, x1, y1 = (float(v) for v in media_boxes[0])
        info["size_mm"] = (
            round((x1 - x0) * 25.4 / 72.0, 2),
            round((y1 - y0) * 25.4 / 72.0, 2),
        )
    return info


def render_guide(lang: str, out_pdf: Path):
    html = build_html(lang)
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html)
        tmp_path = tmp.name

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 794, "height": 1123}, device_scale_factor=2)
            page.goto(f"file://{tmp_path}", wait_until="load")
            page.pdf(
                path=str(out_pdf),
                width="210mm",
                height="297mm",
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
                print_background=True,
                prefer_css_page_size=True,
            )
            page.locator(".page").first.screenshot(path=f"/tmp/smc_pdf_{lang}_p1.png")
            browser.close()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    render_guide("ru", OUT_PDF_RU)
    render_guide("en", OUT_PDF_EN)
    for label, path in (("RU", OUT_PDF_RU), ("EN", OUT_PDF_EN)):
        info = verify_pdf(path)
        print(f"{label}: {path} -> {info}")
        if info["pages"] != 1:
            raise SystemExit(f"Expected 1 page for {label}, got {info['pages']}")


if __name__ == "__main__":
    main()
