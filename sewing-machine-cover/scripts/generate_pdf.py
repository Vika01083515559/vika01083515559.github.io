#!/usr/bin/env python3
"""Generate two clean 2-page A4 printable PDF cutting & sewing guides (RU and EN)
for the CraftyNook Home Sewing Machine Cover with pockets, double ruffle, and side bows.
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
VERSION = "v1.0.0"

PRESETS = [
    ("S", 36, 27, 16),
    ("M", 41, 30, 18),
    ("L", 46, 32, 21),
]


def calc_pieces(w: int, h: int, d: int):
    w_cut = w + 4
    l_cut = 2 * h + d + 4
    p_h = max(15, min(21, round(h * 0.5) + 2))
    r_len = round(w_cut * 1.6)
    r_h = 16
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
        lbl_main_len = "2×В + Г + 4 см"
        lbl_fold_note = "сгибы на уровне верха машинки"
        lbl_front = "перед"
        lbl_top = "верх"
        lbl_back = "спинка"
        lbl_pocket = "2. Передний карман × 2 (+ дублерин × 1)"
        lbl_pocket_dim = "Ш + 4 см"
        lbl_pocket_h = "15–21 см"
        lbl_pocket_note = "делится на 2–3 секции"
        lbl_ruffle = "3. Двойная рюша × 1"
        lbl_ruffle_dim = "≈ 1,6 × (Ш + 4 см) × 16 см"
        lbl_ruffle_fold = "линия сгиба вдоль (лицом наружу)"
        lbl_ties = "4. Завязки-банты × 4"
        lbl_ties_dim = "1,5×Г + 11 см × 9 см"
        lbl_ties_note = "один конец можно скосить"
        seam_note = "Припуски 1 см уже включены во все детали"
    else:
        lbl_main = "1. Main Cover Panel"
        lbl_main_sub = "Outer · Lining · Batting 100 g/m²"
        lbl_main_dim = "W + 4 cm"
        lbl_main_len = "2×H + D + 4 cm"
        lbl_fold_note = "fold lines over machine top"
        lbl_front = "front"
        lbl_top = "top"
        lbl_back = "back"
        lbl_pocket = "2. Front Pocket × 2 (+ interfacing × 1)"
        lbl_pocket_dim = "W + 4 cm"
        lbl_pocket_h = "15–21 cm"
        lbl_pocket_note = "divide into 2–3 sections"
        lbl_ruffle = "3. Double Ruffle × 1"
        lbl_ruffle_dim = "≈ 1.6 × (W + 4 cm) × 16 cm"
        lbl_ruffle_fold = "fold lengthwise (wrong sides together)"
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
    <line x1="26" y1="106" x2="210" y2="106" stroke="#8B623B" stroke-width="1.1" stroke-dasharray="5 4"/>
    <line x1="26" y1="150" x2="210" y2="150" stroke="#8B623B" stroke-width="1.1" stroke-dasharray="5 4"/>
    <text x="118" y="78" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" fill="#5C4D48">{lbl_front}</text>
    <text x="118" y="132" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#8B623B">{lbl_top}</text>
    <text x="118" y="185" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" fill="#5C4D48">{lbl_back}</text>
    <text x="118" y="227" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.2" fill="#7C6B63">{lbl_fold_note}</text>

    <!-- Width dim -->
    <line x1="28" y1="33" x2="208" y2="33" stroke="#8B623B" stroke-width="1" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <text x="118" y="28" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9" font-weight="700" fill="#8B623B">{lbl_main_dim}</text>

    <!-- Length dim -->
    <line x1="12" y1="44" x2="12" y2="212" stroke="#8B623B" stroke-width="1" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <text x="7" y="128" text-anchor="middle" transform="rotate(-90 7 128)" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9" font-weight="700" fill="#8B623B">{lbl_main_len}</text>
  </g>

  <!-- 2. Front pocket -->
  <g transform="translate(274,22)">
    <text x="0" y="0" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#3B2F2F">{lbl_pocket}</text>
    <rect x="0" y="24" width="212" height="58" rx="4" fill="#EEF3EE" stroke="#4B7558" stroke-width="1.6"/>
    <!-- Pocket dividers -->
    <line x1="70" y1="24" x2="70" y2="82" stroke="#4B7558" stroke-width="1" stroke-dasharray="4 3"/>
    <line x1="142" y1="24" x2="142" y2="82" stroke="#4B7558" stroke-width="1" stroke-dasharray="4 3"/>
    <rect x="44" y="37" width="124" height="32" rx="4" fill="#EEF3EE" opacity="0.96"/>
    <text x="106" y="50" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="#3D5F47">{lbl_pocket_dim} × {lbl_pocket_h}</text>
    <text x="106" y="64" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.4" fill="#5C4D48">{lbl_pocket_note}</text>
  </g>

  <!-- 3. Double ruffle -->
  <g transform="translate(274,116)">
    <text x="0" y="0" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="11.5" font-weight="700" fill="#3B2F2F">{lbl_ruffle}</text>
    <rect x="0" y="14" width="388" height="44" rx="4" fill="#FBF4E8" stroke="#8B623B" stroke-width="1.5"/>
    <line x1="0" y1="36" x2="388" y2="36" stroke="#8B623B" stroke-width="1.1" stroke-dasharray="6 4"/>
    <text x="194" y="29" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="9" font-weight="700" fill="#8B623B">{lbl_ruffle_dim}</text>
    <text x="194" y="50" text-anchor="middle" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="8.2" fill="#5C4D48">{lbl_ruffle_fold}</text>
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
                f"<td>{p['r_len']}×{p['r_h']} см<br><span class='muted'>1 полоса со сгибом</span></td>"
                f"<td>{p['t_len']}×{p['t_h']} см<br><span class='muted'>4 детали</span></td>"
                f"</tr>"
            )
        else:
            rows.append(
                f"<tr>"
                f"<td><strong>{names_en[code]}</strong><br><span class='muted'>{w}×{h}×{d} cm</span></td>"
                f"<td>{cm_in(p['w_cut'])} ×<br>{cm_in(p['l_cut'])}</td>"
                f"<td>{cm_in(p['w_cut'])} ×<br>{cm_in(p['p_h'])}</td>"
                f"<td>{cm_in(p['r_len'])} ×<br>{cm_in(p['r_h'])}</td>"
                f"<td>{cm_in(p['t_len'])} ×<br>{cm_in(p['t_h'])}</td>"
                f"</tr>"
            )
    return "\n".join(rows)


def build_html(lang: str) -> str:
    svg_diagram = build_svg_diagram(lang)
    table_rows = build_table_rows(lang)

    if lang == "ru":
        t = {
            "kicker": "CraftyNook Home · Бесплатная памятка A4",
            "title": "Чехол-органайзер на швейную машинку",
            "subtitle": "Раскрой по вашим меркам (припуск 1 см учтён) · карманы, двойная рюша и боковые банты",
            "scheme_title": "Схема раскроя деталей (прямоугольники)",
            "table_title": "Готовые размеры для 3 типовых машинок",
            "th_size": "Размер машинки (Ш×В×Г)",
            "th_main": "Основа «мостик» (×1)",
            "th_pocket": "Карман (×2)",
            "th_ruffle": "Двойная рюша (×1)",
            "th_ties": "Банты (×4)",
            "note_measure": "<strong>Как снять мерки:</strong> измерьте корпус машинки в самых широких точках (ширина <strong>Ш</strong>, высота до ручки <strong>В</strong> и глубина с маховиком <strong>Г</strong>). Если нужно точно под нестандартный размер, подставьте свои цифры в онлайн-калькулятор на странице выкройки.",
            "mat_title": "Что понадобится для пошива",
            "mat_items": [
                "<strong>Основная ткань:</strong> 50–60 см льна или плотного хлопка (ширина 140–150 см) для лицевой детали.",
                "<strong>Подкладка:</strong> 50–60 см хлопка, бязи или поплина.",
                "<strong>Тонкий синтепон (100 г/м²):</strong> отрез размером с основу — держит мягкую форму и защищает от пыли.",
                "<strong>Ткань-компаньон:</strong> 45–55 см на передний карман, двойную рюшу и 4 боковых банта.",
                "<strong>Дублерин или флизелин:</strong> тонкий, для укрепления одной детали переднего кармана.",
                "<strong>Инструменты:</strong> нитки в тон, булавки/зажимы, мел или исчезающий маркер, утюг.",
            ],
            "p2_kicker": "Страница 2 из 2 · Пошаговый мастер-класс",
            "steps_title": "Как сшить: 5 простых шагов",
            "steps_lead": "Весь чехол собирается из прямых прямоугольников — без сложной выкройки и косой бейки. Справится даже новичок за один вечер.",
            "steps": [
                (
                    "Подготовьте основу и карман",
                    "Наложите лицевую деталь основы на тонкий синтепон (100 г/м²) изнанкой к синтепону, сколите булавками и простегайте прямыми линиями (например, клеткой 6×6 см или диагональю), начиная от центра к краям. Выступающий синтепон аккуратно срежьте вровень с тканью. Одну из двух деталей переднего кармана продублируйте с изнанки тонким дублерином или флизелином — так карман не провиснет от ножниц и катушек.",
                ),
                (
                    "Пришейте карман и разделите на секции",
                    "Сложите обе детали кармана лицом к лицу и стачайте только по верхнему длинному краю (припуск 1 см). Выверните на лицо, хорошо приутюжьте сгиб и проложите отделочную строчку в 3–4 мм от верхнего края. Приложите карман к передней части стёганой основы, отступив снизу <strong>~7 см под рюшу</strong> (на место, где будет пришиваться рюша), наметьте 1–2 вертикальные линии для 2–3 секций и прострочите их. В самом верху у входа в карман обязательно сделайте <strong>двойную закрепку</strong> (несколько стежков вперёд-назад), чтобы секции не рвались при ежедневном использовании.",
                ),
                (
                    "Соберите и втачайте двойную рюшу",
                    "Полосу для рюши сложите вдоль пополам изнанкой внутрь и хорошо приутюжьте сгиб. Вдоль открытых срезов проложите две параллельные строчки самым длинным стежком (4–5 мм) без закрепок — в 5 и 9 мм от края. Потяните за нижние нити и равномерно присборьте ткань до ширины основы. Приколите рюшу <strong>прямо поверх нижнего среза кармана</strong> (срез к срезу, сгибом вверх на карман) и притачайте с припуском 1 см. Затем отогните рюшу вниз, расправьте шов, хорошо приутюжьте и проложите закрепляющую строчку в 2–3 мм по краю рюши — некрасивый срез кармана полностью спрячется внутри.",
                ),
                (
                    "Заготовьте и приметайте 4 завязки-банта",
                    "Каждую из 4 деталей завязки сложите вдоль пополам лицом к лицу. Прострочите длинный край и один короткий конец (его можно слегка скосить под 45° для аккуратного хвостика), отступив 1 см. Выверните завязки на лицо с помощью палочки или булавки, аккуратно выправьте уголки и отутюжьте. Разметьте симметрично по две точки на левом и правом боковых срезах основы (примерно на высоте 10–14 см от низа). Приколите и приметайте завязки в 5 мм от края <strong>длинными хвостиками внутрь детали</strong> — так они точно не попадут в лишний шов.",
                ),
                (
                    "Соедините с подкладкой и отутюжьте",
                    "Проверьте, что все завязки и рюша лежат плоско и направлены внутрь основы. Накройте основу подкладкой лицом к лицу, совместите срезы и сколите по всему периметру. Стачайте с припуском 1 см, оставив на нижнем крае спинки <strong>отверстие 12–15 см</strong> для выворачивания. Срежьте все четыре уголка наискосок (не доходя 2 мм до строчки), выверните чехол на лицо и выправьте углы. Подверните края отверстия внутрь на 1 см, зашейте потайным швом вручную или аккуратной строчкой в 2 мм, а затем хорошо отутюжьте готовый чехол с паром (кнопки и рюшу можно прикрыть проутюжильником).",
                ),
            ],
            "tips_title": "Советы для новичков",
            "tips": [
                (
                    "Если шьёте из старых джинсов:",
                    "ставьте иглу для денима № 90–100 и удлините стежок до 3–3,5 мм. На толстых швах и уголках обязательно <strong>срезайте припуски «лесенкой»</strong> (один слой чуть короче другого) — так машинка не застопорится, а уголки вывернутся ровно.",
                ),
                (
                    "Как обойтись без рюши:",
                    "если хочется лаконичный чехол, просто выкроите карман на 2 см выше и приложите его нижний срез прямо к нижнему срезу основы. В остальном сборка полностью совпадает, а времени уйдёт ещё меньше.",
                ),
                (
                    "Чем заменить банты по бокам:",
                    "вместо тканевых завязок подойдут отрезки хлопковой или репсовой ленты (25–30 см на каждую сторону), короткие хлястики с мягкой липучкой-велкро либо две декоративные паты с пуговицами и воздушными петлями.",
                ),
            ],
            "print_tip": "Печать: формат A4, масштаб 100% · Проверочный линейный размер не требуется — все детали кроятся по сантиметровой ленте.",
            "footer": f"CraftyNook Home · vika01083515559.github.io/sewing-machine-cover/ · {VERSION}",
        }
    else:
        t = {
            "kicker": "CraftyNook Home · Free Printable A4 Guide",
            "title": "Sewing Machine Cover Organizer",
            "subtitle": "Cut-to-fit guide (1 cm / ⅜&quot; seam allowance included) · pockets, double ruffle &amp; side bows",
            "scheme_title": "Cutting Layout (All Straight Rectangles)",
            "table_title": "Ready-Made Measurements for 3 Machine Sizes",
            "th_size": "Machine Size (W×H×D)",
            "th_main": "Main Panel (×1)",
            "th_pocket": "Pocket (×2)",
            "th_ruffle": "Double Ruffle (×1)",
            "th_ties": "Bow Ties (×4)",
            "note_measure": "<strong>How to measure:</strong> measure your machine at the widest points — width <strong>W</strong>, height including handle <strong>H</strong>, and depth including handwheel <strong>D</strong>. Need a custom size? Use the live calculator on the pattern page.",
            "mat_title": "Materials Checklist",
            "mat_items": [
                "<strong>Main fabric:</strong> 50–60 cm (⅔ yd) linen or medium cotton for the quilted outer panel.",
                "<strong>Lining fabric:</strong> 50–60 cm (⅔ yd) lightweight cotton or poplin.",
                "<strong>Thin batting (100 g/m² / low-loft):</strong> cut to match the main panel for gentle dust protection.",
                "<strong>Contrast fabric:</strong> 45–55 cm (½–⅝ yd) for the front pocket, double ruffle, and 4 side bows.",
                "<strong>Fusible interfacing:</strong> lightweight, to reinforce one front pocket layer.",
                "<strong>Notions:</strong> matching thread, pins or clips, chalk/disappearing marker, iron.",
            ],
            "p2_kicker": "Page 2 of 2 · Step-by-Step Tutorial",
            "steps_title": "How to Sew: 5 Easy Steps",
            "steps_lead": "Every piece is a simple rectangle — no tricky curved templates or bias binding required. Easy enough for a single evening.",
            "steps": [
                (
                    "Quilt the main panel &amp; interface the pocket",
                    "Lay the outer main panel wrong side down over thin batting (100 g/m²), pin smoothly, and quilt simple straight lines (such as a 6×6 cm grid or diagonals) working from the center outward. Trim excess batting flush with the fabric edges. Fuse lightweight interfacing to the wrong side of one pocket piece so the pockets stay crisp when holding scissors and spools.",
                ),
                (
                    "Attach &amp; divide the front pocket",
                    "Place both pocket pieces right sides together and sew along the top long edge only (1 cm / ⅜&quot; seam). Turn right side out, press the top fold flat, and topstitch 3–4 mm from the top edge. Position the pocket on the front half of the quilted panel about <strong>7 cm (2¾&quot;) up from the bottom edge</strong> to leave room for the ruffle. Mark 1–2 vertical divider lines for 2–3 sections and stitch them down, making a <strong>double backstitch at the top opening</strong> so the dividers never pull loose.",
                ),
                (
                    "Gather &amp; attach the double ruffle",
                    "Fold the ruffle strip in half lengthwise with wrong sides together and press the fold neatly. Sew two parallel basting lines (4–5 mm stitch length, no backstitching) along the raw edges at 5 mm and 9 mm from the edge. Pull the bobbin threads gently to gather the strip evenly to the width of the main panel. Pin the ruffle <strong>right over the bottom raw edge of the pocket</strong> (raw edges aligned, folded edge pointing up onto the pocket) and stitch with a 1 cm seam. Flip the ruffle down, press flat, and edge-stitch 2–3 mm along the seam — this cleanly hides the pocket raw edge inside.",
                ),
                (
                    "Sew &amp; baste the 4 side bow ties",
                    "Fold each tie strip in half lengthwise right sides together. Stitch along the long edge and one short end (trim that end at a slight 45° angle for a pretty ribbon tail) with a 1 cm seam. Turn right side out using a chopstick or safety pin, push out the corners gently, and press flat. Mark two matching spots on the left and right edges of the main panel (about 10–14 cm from the bottom). Pin and baste the ties 5 mm from the raw edge with the <strong>long tails tucked inside the panel</strong> so they stay clear of the outer seam.",
                ),
                (
                    "Join with the lining, turn &amp; press",
                    "Double-check that all four ties and the ruffle are lying flat inside the panel edges. Place the lining right side down on top of the main panel, match all raw edges, and pin around the perimeter. Stitch with a 1 cm seam, leaving a <strong>12–15 cm (5–6&quot;) turning opening</strong> along the bottom edge of the back. Clip all four corners diagonally (stopping 2 mm from the stitches), turn right side out, and gently push out the corners. Fold the opening edges in by 1 cm, close with an invisible ladder stitch or narrow edge stitch, and give the finished cover a crisp final press with steam.",
                ),
            ],
            "tips_title": "Beginner Tips",
            "tips": [
                (
                    "Sewing from upcycled denim:",
                    "switch to a denim needle (#90–100) and lengthen your stitch to 3–3.5 mm. On thick corners and layered seams, always <strong>grade (layer-trim) the seam allowances</strong> so one layer sits slightly shorter than the other — your machine will glide smoothly and corners will turn crisply.",
                ),
                (
                    "How to skip the ruffle:",
                    "for a clean, minimalist cover, simply cut the pocket 2 cm (¾&quot;) taller and align its bottom raw edge directly with the bottom edge of the main panel. All other steps stay the same and finish even faster.",
                ),
                (
                    "Alternatives to side bows:",
                    "swap the sewn ties for cotton webbing or grosgrain ribbon (25–30 cm per side), short fabric tabs with soft hook-and-loop tape, or buttoned side tabs with elastic loops.",
                ),
            ],
            "print_tip": "Print: A4 paper, 100% scale · No taped tiles needed — cut every rectangle directly with a ruler or tape measure.",
            "footer": f"CraftyNook Home · vika01083515559.github.io/sewing-machine-cover/ · {VERSION}",
        }

    mats_html = "\n".join(f"<li>{item}</li>" for item in t["mat_items"])
    steps_html = "\n".join(
        f"""
        <li class="step">
          <span class="step-num">{idx}</span>
          <div class="step-body">
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </li>"""
        for idx, (title, body) in enumerate(t["steps"], start=1)
    )
    tips_html = "\n".join(
        f"<li><strong>{head}</strong> {body}</li>" for head, body in t["tips"]
    )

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
    padding: 11mm 13mm 10mm;
    background: #FAF6F0;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    display: flex;
    flex-direction: column;
    gap: 3.6mm;
  }}
  .page:last-child {{ page-break-after: auto; }}

  .header {{
    border-bottom: 1.5px solid #D9CBB9;
    padding-bottom: 3mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 8mm;
  }}
  .kicker {{
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #8B623B;
    margin-bottom: 1.2mm;
  }}
  h1 {{
    font-family: "Liberation Serif", "DejaVu Serif", serif;
    font-size: 19.5pt;
    line-height: 1.08;
    color: #3B2F2F;
    font-weight: 700;
  }}
  .subtitle {{
    font-size: 8.6pt;
    color: #5C4D48;
    margin-top: 1.2mm;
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
    padding: 3.6mm 4.4mm;
  }}
  .section-title {{
    font-family: "Liberation Serif", "DejaVu Serif", serif;
    font-size: 13pt;
    font-weight: 700;
    color: #3B2F2F;
    margin-bottom: 2.2mm;
    line-height: 1.15;
  }}

  table {{
    width: 100%;
    border-collapse: collapse;
    font-size: 8.5pt;
  }}
  th {{
    background: #F3ECE2;
    color: #3B2F2F;
    font-weight: 700;
    text-align: left;
    padding: 2.2mm 2.4mm;
    border-bottom: 1.2px solid #D9CBB9;
  }}
  td {{
    padding: 2.3mm 2.4mm;
    border-bottom: 1px solid #EDE3D5;
    vertical-align: top;
    line-height: 1.3;
  }}
  tr:last-child td {{ border-bottom: none; }}
  .muted {{ color: #7C6B63; font-size: 7.7pt; }}

  .note {{
    margin-top: 2.6mm;
    padding: 2.4mm 3mm;
    border-radius: 7px;
    background: #FBF4E8;
    border-left: 3px solid #8B623B;
    font-size: 8.4pt;
    color: #5C4D48;
  }}

  .mat-list {{
    list-style: none;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.2mm 5mm;
    font-size: 8.6pt;
    color: #5C4D48;
  }}
  .mat-list li {{
    padding-left: 4.5mm;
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

  /* Page 2 */
  .steps-lead {{
    font-size: 8.6pt;
    color: #5C4D48;
    margin-bottom: 2.4mm;
  }}
  .steps-list {{
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2.3mm;
  }}
  .step {{
    display: grid;
    grid-template-columns: 6.6mm 1fr;
    gap: 2.8mm;
    align-items: start;
    background: #FAF6F0;
    border: 1px solid #E5D9CA;
    border-radius: 8px;
    padding: 2.3mm 3.2mm;
  }}
  .step-num {{
    width: 6.6mm;
    height: 6.6mm;
    border-radius: 50%;
    background: #8B623B;
    color: #FFFDFB;
    font-weight: 700;
    font-size: 8.9pt;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 0.4mm;
  }}
  .step-body h3 {{
    font-size: 9.3pt;
    font-weight: 700;
    color: #3B2F2F;
    margin-bottom: 0.7mm;
  }}
  .step-body p {{
    font-size: 8.15pt;
    line-height: 1.36;
    color: #4A3D38;
  }}

  .tips-box {{
    background: #EEF3EE;
    border: 1.2px solid #C6D5C7;
    border-left: 4px solid #4B7558;
    border-radius: 9px;
    padding: 3.1mm 4.2mm;
  }}
  .tips-box h2 {{
    font-family: "Liberation Serif", "DejaVu Serif", serif;
    font-size: 12.2pt;
    color: #2E4A36;
    margin-bottom: 1.7mm;
  }}
  .tips-list {{
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1.6mm;
    font-size: 8.1pt;
    line-height: 1.34;
    color: #3C4B3F;
  }}
  .tips-list li {{
    padding-left: 3.6mm;
    position: relative;
  }}
  .tips-list li::before {{
    content: "•";
    position: absolute;
    left: 0;
    top: 0;
    font-weight: 700;
    color: #4B7558;
  }}
  .tips-list strong {{ color: #24392A; }}

  .footer {{
    margin-top: auto;
    border-top: 1px solid #D9CBB9;
    padding-top: 2.2mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10mm;
    font-size: 7.5pt;
    line-height: 1.3;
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
  <!-- PAGE 1 -->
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
    </div>

    <div class="footer">
      <span>{t['print_tip']}</span>
      <span>{t['footer']}</span>
    </div>
  </section>

  <!-- PAGE 2 -->
  <section class="page">
    <div class="header">
      <div>
        <div class="kicker">{t['p2_kicker']}</div>
        <h1>{t['steps_title']}</h1>
      </div>
      <div class="badge">PDF A4 · {VERSION}</div>
    </div>

    <div class="card">
      <p class="steps-lead">{t['steps_lead']}</p>
      <ol class="steps-list">
        {steps_html}
      </ol>
    </div>

    <div class="tips-box">
      <h2>{t['tips_title']}</h2>
      <ul class="tips-list">
        {tips_html}
      </ul>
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
            # Capture preview screenshots of page 1 and page 2
            pages_loc = page.locator(".page")
            count = pages_loc.count()
            for i in range(count):
                pages_loc.nth(i).screenshot(path=f"/tmp/smc_pdf_{lang}_p{i+1}.png")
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
        if info["pages"] != 2:
            raise SystemExit(f"Expected 2 pages for {label}, got {info['pages']}")


if __name__ == "__main__":
    main()
