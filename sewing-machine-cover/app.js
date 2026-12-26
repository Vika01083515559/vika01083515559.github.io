/* ==========================================================================
   Чехол-органайзер на швейную машинку — калькулятор раскроя + RU / EN + Метрика
   Версия: v1.0.2
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.0.2';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en'];

  const PRESETS = {
    compact: { w: 36, h: 27, d: 16 },
    standard: { w: 41, h: 30, d: 18 },
    large: { w: 46, h: 32, d: 21 },
  };

  const I18N = {
    ru: {
      htmlLang: 'ru',
      pageTitle: 'Чехол-органайзер на швейную машинку — бесплатная памятка PDF A4 и мастер-класс | CraftyNook Home',
      pageDescription:
        'Как сшить стёганый чехол-органайзер на швейную машинку с карманами, двойной рюшей и бантами по бокам. Онлайн-калькулятор раскроя под ваши мерки, 2 PDF-памятки A4 (RU и EN) и понятная инструкция для новичков.',
      brandSub: '← Все выкройки PDF',
      heroImgAlt: 'Стёганый льняной чехол-органайзер на швейную машинку с шалфейными карманами, двойной рюшей и бантами по бокам',
      heroTitle: 'Чехол-органайзер на швейную машинку с карманами, рюшей и бантами',
      tag1: 'За 1 вечер',
      tag2: 'Прямой раскрой',
      tag3: 'PDF-памятка A4',
      calcLabel: 'Калькулятор раскроя под вашу машинку',
      presetS: 'Компактная',
      presetM: 'Стандартная',
      presetL: 'Большая',
      labelW: 'Ширина Ш (см)',
      labelH: 'Высота В (см)',
      labelD: 'Глубина Г (см)',
      cutMainName: 'Основа + подкладка + синтепон (×1)',
      cutPocketName: 'Передний карман (×2 + дублерин ×1)',
      cutRuffleName: 'Двойная рюша со сгибом на перед (×1)',
      cutTiesName: 'Боковые завязки-банты (×4)',
      calcNote: 'Припуски 1 см уже включены во все размеры.',
      materialsTitle: 'Материалы',
      matOuter: '<strong>Основная ткань:</strong> 50–60 см льна или плотного хлопка',
      matLining: '<strong>Подкладка:</strong> 50–60 см хлопка или бязи',
      matBatting: '<strong>Синтепон 100 г/м²:</strong> отрез размером с основу',
      matTrim: '<strong>Карман, рюша и банты:</strong> 45–55 см ткани-компаньона + тонкий дублерин',
      pdfKicker: 'Бесплатная памятка на 1 лист A4',
      pdfTitle: 'Скачать PDF-памятку раскроя (1 лист A4)',
      pdfPieces:
        'На одном листе: схема раскроя 4 прямоугольников с формулами Ш×В×Г, таблица размеров (S / M / L) и список материалов. Пошаговый пошив и советы для новичков — ниже на этой странице.',
      pdfAltPrefix: 'Также доступна версия на другом языке:',
      pdfAltLink: 'English PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.2',
      pdfFile: 'sewing-machine-cover-guide-ru.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.2',
      pdfAltFile: 'sewing-machine-cover-guide-en.pdf',
      downloadBtn: '↓ Скачать PDF-памятку (RU, A4)',
      stepsTitle: 'Как сшить: 5 понятных шагов',
      stepsLead:
        'Все детали — обычные прямоугольники без косой бейки и сложных лекал. Даже если это ваш первый интерьерный проект, вы спокойно сошьёте его за один вечер.',
      step1Title: 'Подготовка основы и дублирование кармана',
      step1Text:
        'Наложите лицевую деталь основы изнанкой на тонкий синтепон <strong>100 г/м²</strong> и сколите булавками. Перед стёжкой <strong>прочертите по линейке ровные полосы</strong> (клетку 6×6 см или диагонали) тонким кусочком сухого мыла, портновским мелком или исчезающей/терморучкой по ткани — сначала проверьте их на обрезке. Простегайте <strong>от центра к краям</strong>, а выступающий синтепон обрежьте вровень с тканью. Одну из двух деталей переднего кармана продублируйте с изнанки тонким дублерином или флизелином — так карман не провиснет от ножниц и катушек.',
      step2Title: 'Пришивание и деление переднего кармана на 2–3 секции',
      step2Text:
        'Сложите обе детали кармана лицом к лицу и стачайте только по верхнему длинному срезу (припуск 1 см). Выверните, аккуратно выправите и приутюжьте сгиб, затем проложите отделочную строчку в 3–4 мм от верха. Приложите карман к передней части основы, отступив снизу <strong>~7 см под рюшу</strong>, наметьте 1–2 вертикальные линии (для 2–3 секций) и прострочите их. В самом верху у входа в карман обязательно сделайте <strong>двойную закрепку</strong> (несколько стежков вперёд-назад), чтобы секции крепко держали инструменты.',
      step3Title: 'Сборка двойной рюши и втачивание поверх нижнего среза кармана',
      step3Text:
        'Сложите полосу для рюши вдоль пополам изнанкой внутрь и хорошо приутюжьте сгиб. Вдоль открытых срезов проложите две параллельные строчки самым длинным стежком (4–5 мм) без закрепок — в 5 и 9 мм от края. Потяните за нижние нити и равномерно присборьте полосу до ширины основы. Приколите рюшу <strong>прямо поверх нижнего среза кармана</strong> (срез к срезу, сгибом вверх на карман) и притачайте с припуском 1 см. Отогните рюшу вниз, приутюжьте и отстрочите в 2–3 мм по краю — срез кармана полностью скроется внутри.',
      step4Title: 'Заготовка и примётывание 4 боковых завязок-бантов',
      step4Text:
        'Каждую из 4 полос сложите вдоль лицом к лицу, стачайте длинный срез и один короткий конец (его удобно слегка скосить под 45° для красивого хвостика) с припуском 1 см. Выверните завязки на лицо, выправьте уголки палочкой и отутюжьте. Наметьте по две симметричные метки на правом и левом боковых срезах основы (примерно в 10–14 см от низа). Приколите и приметайте завязки в 5 мм от среза <strong>хвостиками внутрь детали</strong>, чтобы они не попали в лишний шов.',
      step5Title: 'Соединение с подкладкой, выворачивание и финальная отутюжка',
      step5Text:
        'Перед стачиванием с подкладкой <strong>отогните нижний край рюши вверх на карман и зафиксируйте булавками</strong>, чтобы не прострочить её в нижний шов, и убедитесь, что все 4 завязки заправлены внутрь основы. Накройте основу подкладкой <strong>лицом к лицу</strong>, сколите по периметру и стачайте с припуском 1 см, оставив на нижнем крае спинки <strong>отверстие 12–15 см</strong>. Срежьте все уголки наискосок (не доходя 2 мм до строчки), выверните чехол на лицо и выправьте углы. Подверните края отверстия на 1 см внутрь, зашейте потайным швом или узкой строчкой в 2 мм и хорошо отутюжьте изделие с паром.',
      tipsTitle: 'Советы для новичков',
      tipQuilt:
        '<strong>Разметка для ровной стёжки:</strong> перед стёжкой прочертите полосы по линейке тонким кусочком мыла, мелком или исчезающей/терморучкой по ткани (проверьте на обрезке). Мыло и мелок легко счищаются щёткой или паром, а терморучка исчезает от утюга — так даже первая стёжка получится идеально ровной.',
      tipBinding:
        '<strong>Контрастный кант по бокам как на фото:</strong> в инструкции край обработан выворотным способом на подкладке без косой бейки; чтобы получить такой же кант, окантуйте бока косой бейкой в тон карманов.',
      tipBackRuffle:
        '<strong>Рюша и сзади (по желанию):</strong> расчёт дан на перед (×1), но при желании выкроите полосу ×2 и притачайте вторую по низу спинки.',
      tip1:
        '<strong>Если шьёте из старых джинсов:</strong> возьмите иглу для денима № 90–100 и стежок 3–3,5 мм. На толстых швах и уголках обязательно <strong>срезайте припуски «лесенкой»</strong> (один слой чуть короче другого) — так машинка не застопорится, а уголки лягут аккуратно.',
      tip2:
        '<strong>Как обойтись без рюши:</strong> для лаконичного варианта просто выкроите карман на 2 см выше и совместите его нижний срез прямо с нижним срезом основы — шить станет ещё быстрее.',
      tip3:
        '<strong>Чем заменить банты по бокам:</strong> подойдут отрезки хлопковой или репсовой ленты (25–30 см на сторону), короткие хлястики с мягкой липучкой-велкро либо паты с пуговицами и петлями.',
      faqSummary: 'Частые вопросы (FAQ)',
      faq1Q: 'Какую ткань и синтепон лучше выбрать?',
      faq1A: 'Лучше всего держат форму лён, плотный хлопок, бязь или переработанные джинсы. Внутрь выбирайте тонкий синтепон 100 г/м²: он защищает машинку от пыли и легко проходит под обычной лапкой.',
      faq2Q: 'Как правильно снять мерки со своей машинки?',
      faq2A: 'Измерьте ширину корпуса (Ш), высоту от стола до ручки (В) и глубину вместе с маховиком (Г). Если у машинки объёмный столик или держатель ниток, добавьте 1–2 см запаса к ширине или высоте.',
      faq3Q: 'Как стирать и гладить готовый чехол?',
      faq3A: 'Стирайте на бережном режиме при 30 °C без сильного отжима и сушите в расправленном виде. Гладить лучше с лёгким паром, не задерживая горячую подошву долго на стёжке с синтепоном.',
      moreTitle: 'Другие бесплатные выкройки',
      more1Alt: 'Слонёнок из фетра: 3 образа',
      more1Tag: 'PDF A4 · 1 лист',
      more1Name: 'Слонёнок из фетра: 3 образа →',
      more1Desc: 'Молочный с бантиком, серый в шляпке или розовый в короне на одном листе.',
      more2Alt: 'Квадратная подушка-овечка из букле и вельвета',
      more2Tag: 'PDF A4 · 3 размера',
      more2Name: 'Квадратная подушка-овечка →',
      more2Desc: 'Уютная подушка из букле и вельвета: 30, 40 и 45 см в масштабе 1:1.',
      more3Alt: 'Овечка-подушка из букле',
      more3Tag: 'PDF A4 · 4 размера',
      more3Name: 'Овечка-подушка из букле →',
      more3Desc: 'Фигурная пушистая овечка от игольницы 8 см до подушки 46 см.',
      pinterestAria: 'Открыть профиль CraftyNook Home в Pinterest',
      footerPrivacy: 'Политика конфиденциальности',
      footerNote: 'Бесплатные выкройки для личного творчества',
      backToTop: 'Наверх ↑',
    },
    en: {
      htmlLang: 'en',
      pageTitle: 'Sewing Machine Cover Organizer — Free A4 PDF Guide & Tutorial | CraftyNook Home',
      pageDescription:
        'Sew a quilted sewing machine cover organizer with pockets, a double ruffle, and side bows in one evening. Includes a live W×H×D cutting calculator, free RU & EN A4 PDF guides, and beginner-friendly steps.',
      brandSub: '← All PDF Patterns',
      heroImgAlt: 'Quilted linen sewing machine cover organizer with sage pockets, a double ruffle, and side bow ties',
      heroTitle: 'Sewing Machine Cover Organizer with Pockets, Ruffle & Side Bows',
      tag1: 'One-evening sew',
      tag2: 'Straight rectangles',
      tag3: 'A4 PDF guide',
      calcLabel: 'Custom Cutting Calculator',
      presetS: 'Compact',
      presetM: 'Standard',
      presetL: 'Large',
      labelW: 'Width W (cm)',
      labelH: 'Height H (cm)',
      labelD: 'Depth D (cm)',
      cutMainName: 'Main panel + lining + batting (×1)',
      cutPocketName: 'Front pocket (×2 + interfacing ×1)',
      cutRuffleName: 'Folded double ruffle for front (×1)',
      cutTiesName: 'Side bow ties (×4)',
      calcNote: '1 cm (⅜") seam allowance is already included in every piece.',
      materialsTitle: 'Materials',
      matOuter: '<strong>Main fabric:</strong> 50–60 cm (⅔ yd) linen or medium cotton',
      matLining: '<strong>Lining:</strong> 50–60 cm (⅔ yd) lightweight cotton or poplin',
      matBatting: '<strong>Thin batting (100 g/m²):</strong> cut to match main panel',
      matTrim: '<strong>Pocket, ruffle &amp; bows:</strong> 45–55 cm (½–⅝ yd) contrast fabric + light interfacing',
      pdfKicker: 'Free 1-Page A4 Cutting Sheet',
      pdfTitle: 'Download Printable Cutting Sheet (1 A4 Page)',
      pdfPieces:
        'One handy sheet: cutting diagram for all 4 rectangles with W×H×D formulas, size chart (S / M / L), and materials checklist. Follow the 5-step tutorial & beginner tips right below on this page.',
      pdfAltPrefix: 'Also available in another language:',
      pdfAltLink: 'Русский PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.2',
      pdfFile: 'sewing-machine-cover-guide-en.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.2',
      pdfAltFile: 'sewing-machine-cover-guide-ru.pdf',
      downloadBtn: '↓ Download PDF Guide (EN, A4)',
      stepsTitle: 'How to Sew: 5 Easy Steps',
      stepsLead:
        'Every piece is a plain straight rectangle — no bias binding or tricky curves. Even if this is your first home sewing project, you can easily finish it in one evening.',
      step1Title: 'Quilt the main panel & interface the pocket',
      step1Text:
        'Place the outer main panel wrong side down onto thin batting (<strong>100 g/m² / low-loft</strong>) and pin smoothly. Before quilting, <strong>draw straight lines with a ruler</strong> (a 6×6 cm grid or diagonals) using a thin sliver of dry soap, tailor\'s chalk, or a disappearing/heat-erasable fabric pen — always test on a scrap first. Quilt <strong>from the center outward</strong> and trim excess batting flush with the fabric edges. Fuse lightweight interfacing to the wrong side of one front pocket layer so it stays crisp when holding scissors and thread spools.',
      step2Title: 'Attach & divide the front pocket into 2–3 sections',
      step2Text:
        'Place both pocket pieces right sides together and stitch along the top long edge only (1 cm seam). Turn right side out, press the fold flat, and topstitch 3–4 mm from the top edge. Position the pocket on the front half of the quilted panel about <strong>7 cm (2¾") up from the bottom edge</strong> to leave room for the ruffle. Mark 1–2 vertical divider lines (for 2–3 sections) and sew them down with a <strong>double backstitch at the top opening</strong> so the dividers hold up to daily use.',
      step3Title: 'Gather the double ruffle & stitch it over the pocket raw edge',
      step3Text:
        'Fold the ruffle strip in half lengthwise with wrong sides together and press the fold neatly. Sew two parallel basting rows (longest stitch, 4–5 mm, no backstitching) along the raw edges at 5 mm and 9 mm from the edge. Gently pull the bobbin threads to gather the ruffle evenly to the width of the main panel. Pin it <strong>right over the bottom raw edge of the pocket</strong> (raw edges aligned, folded edge pointing up onto the pocket) and stitch with a 1 cm seam. Flip the ruffle down, press flat, and edge-stitch 2–3 mm along the seam — the pocket raw edge disappears cleanly inside.',
      step4Title: 'Make & baste the 4 side bow ties',
      step4Text:
        'Fold each of the 4 tie strips in half lengthwise right sides together. Stitch along the long edge and one short end (angling that tip slightly at 45° makes a cute ribbon tail) using a 1 cm seam. Turn right side out with a chopstick, gently shape the corners, and press flat. Mark two matching spots on the left and right edges of the main panel (about 10–14 cm up from the bottom). Pin and baste the ties 5 mm from the raw edge with the <strong>tails tucked inside the panel</strong> so they never get caught in the wrong seam.',
      step5Title: 'Join with the lining, turn & press',
      step5Text:
        'Before joining with the lining, <strong>fold the bottom edge of the ruffle up onto the pocket and pin it in place</strong> so it won\'t get caught in the bottom seam, and make sure all 4 ties are tucked inside the panel. Lay the lining on top <strong>right sides together</strong>, pin all around, and stitch with a 1 cm seam, leaving a <strong>12–15 cm (5–6") turning opening</strong> along the bottom back edge. Clip all four corners diagonally (stopping 2 mm from the stitches), turn right side out, and poke out the corners. Fold the opening edges inward by 1 cm, close with a ladder stitch or narrow 2 mm edge stitch, and give the finished cover a nice steam press.',
      tipsTitle: 'Beginner Tips',
      tipQuilt:
        '<strong>Easy marking for straight quilting:</strong> draw straight lines with a ruler using dry soap, tailor\'s chalk, or a disappearing/heat-erasable pen (test on a scrap first). Soap and chalk brush or steam right off, while heat-erasable marks vanish under an iron — even your very first quilting will look super neat.',
      tipBinding:
        '<strong>Contrast side piping look:</strong> this tutorial finishes the edges with the easy bagged lining method (no bias tape). To get the contrast edging shown in the photo, bind both sides with bias tape matching the pockets.',
      tipBackRuffle:
        '<strong>Optional back ruffle:</strong> the calculator counts one front ruffle (×1), or cut ×2 and stitch a second ruffle along the bottom back edge if you like.',
      tip1:
        '<strong>Sewing from upcycled denim:</strong> use a denim needle (#90–100) and a 3–3.5 mm stitch length. At thick corners and layered seams, always <strong>grade (layer-trim) the seam allowances</strong> so one layer sits slightly shorter than the other — your machine glides smoothly and corners turn crisp.',
      tip2:
        '<strong>How to skip the ruffle:</strong> for a minimalist look, simply cut the pocket 2 cm (¾") taller and align its bottom edge directly with the bottom edge of the main panel — it sews up even faster.',
      tip3:
        '<strong>Alternatives to side bows:</strong> swap the sewn ties for cotton webbing or grosgrain ribbon (25–30 cm per side), short tabs with soft hook-and-loop tape, or side tabs with buttons and elastic loops.',
      faqSummary: 'FAQ',
      faq1Q: 'Which fabric and batting work best?',
      faq1A: 'Linen, medium-weight cotton, canvas, or upcycled denim hold their shape wonderfully. Use thin low-loft batting (100 g/m²) inside so it cushions gently without jamming a home sewing machine.',
      faq2Q: 'How should I measure my machine?',
      faq2A: 'Measure the body width (W), height from the table to the handle (H), and depth including the handwheel (D). Add 1–2 cm of ease if your machine has a wide spool pin or chunky extension tray.',
      faq3Q: 'How do I wash and press the finished cover?',
      faq3A: 'Machine wash gently at 30 °C (cold), skip heavy spinning, and air dry flat. Press with light steam rather than resting a hot iron on the quilted batting for too long.',
      moreTitle: 'More Free Printable Patterns',
      more1Alt: 'Felt Baby Elephant: 3 Looks',
      more1Tag: 'PDF A4 · 1 Sheet',
      more1Name: 'Felt Baby Elephant: 3 Looks →',
      more1Desc: 'Cream with a bow, grey in a mini hat, or pink in a crown on one A4 sheet.',
      more2Alt: 'Square Sheep Pillow from bouclé and corduroy',
      more2Tag: 'PDF A4 · 3 Sizes',
      more2Name: 'Square Sheep Pillow →',
      more2Desc: 'Cozy bouclé & corduroy pillow pattern in 30, 40, and 45 cm (1:1 scale).',
      more3Alt: 'Bouclé Sheep Pillow',
      more3Tag: 'PDF A4 · 4 Sizes',
      more3Name: 'Bouclé Sheep Pillow →',
      more3Desc: 'Cloud-shaped sheep pattern from an 8 cm pincushion to a 46 cm pillow.',
      pinterestAria: 'Open CraftyNook Home profile on Pinterest',
      footerPrivacy: 'Privacy Policy',
      footerNote: 'Free patterns for personal, non-commercial crafting',
      backToTop: 'Back to top ↑',
    },
  };

  let currentLang = 'ru';
  let currentPreset = 'standard';

  function normalizeLang(val) {
    if (!val) return null;
    const code = String(val).trim().toLowerCase().slice(0, 2);
    return SUPPORTED_LANGS.indexOf(code) !== -1 ? code : null;
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = normalizeLang(params.get('lang'));
      if (urlLang) return urlLang;
    } catch (_) {}
    try {
      const saved = normalizeLang(window.localStorage.getItem(STORAGE_LANG_KEY));
      if (saved) return saved;
    } catch (_) {}
    const navLang = String(navigator.language || '').toLowerCase().slice(0, 2);
    return navLang === 'ru' ? 'ru' : 'en';
  }

  function buildHref(baseHref, lang) {
    let clean = baseHref.split('#')[0];
    if (window.location.protocol === 'file:' && clean.endsWith('/')) {
      clean += 'index.html';
    }
    return clean + '?lang=' + encodeURIComponent(lang);
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function fmtDim(a, b) {
    if (currentLang === 'en') {
      const ai = (a / 2.54).toFixed(1);
      const bi = (b / 2.54).toFixed(1);
      return `${a} × ${b} cm (${ai}×${bi}")`;
    }
    return `${a} × ${b} см`;
  }

  function updateCalculator() {
    const wEl = document.getElementById('dim-w');
    const hEl = document.getElementById('dim-h');
    const dEl = document.getElementById('dim-d');
    if (!wEl || !hEl || !dEl) return;

    const w = clampNum(wEl.value, 25, 65, PRESETS.standard.w);
    const h = clampNum(hEl.value, 20, 45, PRESETS.standard.h);
    const d = clampNum(dEl.value, 12, 30, PRESETS.standard.d);

    const wCut = w + 4;
    const lCut = 2 * h + d + 4;
    const pH = Math.max(15, Math.min(21, Math.round(h * 0.5) + 2));
    const rLen = Math.round(wCut * 1.6);
    const rH = 16;
    const tLen = Math.round(d * 1.5 + 11);
    const tH = 9;

    const mainEl = document.getElementById('cut-main');
    const pocketEl = document.getElementById('cut-pocket');
    const ruffleEl = document.getElementById('cut-ruffle');
    const tiesEl = document.getElementById('cut-ties');

    if (mainEl) mainEl.textContent = fmtDim(wCut, lCut);
    if (pocketEl) pocketEl.textContent = fmtDim(wCut, pH);
    if (ruffleEl) ruffleEl.textContent = fmtDim(rLen, rH);
    if (tiesEl) tiesEl.textContent = fmtDim(tLen, tH);

    // Highlight matching preset if exact match
    let matched = '';
    Object.keys(PRESETS).forEach((key) => {
      const p = PRESETS[key];
      if (p.w === w && p.h === h && p.d === d) matched = key;
    });
    currentPreset = matched;

    document.querySelectorAll('.preset-tab[data-preset]').forEach((btn) => {
      const active = btn.dataset.preset === matched;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function applyLanguage(lang, updateUrl) {
    currentLang = normalizeLang(lang) || 'en';
    const t = I18N[currentLang];

    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', t.pageDescription);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', t.pageTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', t.pageDescription);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.textContent = t[key];
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.innerHTML = t[key];
      }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('aria-label', t[key]);
      }
    });

    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-alt');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('alt', t[key]);
      }
    });

    document.querySelectorAll('[data-base-href]').forEach((link) => {
      const base = link.getAttribute('data-base-href');
      if (base) link.setAttribute('href', buildHref(base, currentLang));
    });

    const pdfBtn = document.getElementById('download-pdf-btn');
    if (pdfBtn) {
      pdfBtn.setAttribute('href', t.pdfHref);
      pdfBtn.setAttribute('download', t.pdfFile);
    }
    const altPdf = document.getElementById('alt-pdf-link');
    if (altPdf) {
      altPdf.setAttribute('href', t.pdfAltHref);
      altPdf.setAttribute('download', t.pdfAltFile);
    }

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const isRu = currentLang === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    const versionEl = document.getElementById('app-version');
    if (versionEl) versionEl.textContent = APP_VERSION;

    updateCalculator();

    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, currentLang);
    } catch (_) {}

    if (updateUrl && window.history && typeof window.history.replaceState === 'function') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', currentLang);
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } catch (_) {}
    }

    window.dispatchEvent(new CustomEvent('craftynook:langchange', { detail: { lang: currentLang } }));
  }

  function init() {
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang, true));
    });

    document.querySelectorAll('.preset-tab[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PRESETS[btn.dataset.preset];
        if (!p) return;
        const wEl = document.getElementById('dim-w');
        const hEl = document.getElementById('dim-h');
        const dEl = document.getElementById('dim-d');
        if (wEl) wEl.value = String(p.w);
        if (hEl) hEl.value = String(p.h);
        if (dEl) dEl.value = String(p.d);
        updateCalculator();
      });
    });

    ['dim-w', 'dim-h', 'dim-d'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', updateCalculator);
        el.addEventListener('change', () => {
          const min = Number(el.min);
          const max = Number(el.max);
          el.value = String(clampNum(el.value, min, max, Number(el.defaultValue)));
          updateCalculator();
        });
      }
    });

    const pdfBtn = document.getElementById('download-pdf-btn');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'download_pdf', {
            pattern: 'sewing-machine-cover',
            preset: currentPreset || 'custom',
            lang: currentLang,
          });
        }
      });
    }

    document.querySelectorAll('[data-dzen-link]').forEach((link) => {
      link.addEventListener('click', () => {
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'click_dzen', { page: 'sewing-machine-cover' });
        }
      });
    });

    applyLanguage(detectInitialLang(), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
