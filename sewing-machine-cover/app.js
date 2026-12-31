/* ==========================================================================
   Чехол-органайзер на швейную машинку — калькулятор раскроя + RU / EN + Метрика
   Версия: v1.0.5
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.0.5';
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
        'Как сшить стёганый чехол-органайзер на швейную машинку с карманами, двойной рюшей, бантами и окантовкой края. Онлайн-калькулятор раскроя под ваши мерки, 2 PDF-памятки A4 (RU и EN) и понятная инструкция для новичков.',
      brandSub: '← Все выкройки PDF',
      heroImgAlt: 'Стёганый льняной чехол-органайзер на швейную машинку с шалфейными карманами, рюшей и бантами по бокам',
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
      cutRuffleName: 'Двойная рюша на перед (×1, со сгибом)',
      cutTiesName: 'Боковые завязки-банты (×4)',
      cutBindingName: 'Окантовка / Бейка (×1)',
      calcNote: 'Припуски 1 см учтены; перед основы укорочен на 7 см под рюшу.',
      materialsTitle: 'Материалы',
      matOuter: '<strong>Основная ткань:</strong> 50–60 см льна или плотного хлопка',
      matLining: '<strong>Подкладка:</strong> 50–60 см хлопка или бязи',
      matBatting: '<strong>Синтепон 100 г/м²:</strong> отрез размером с основу',
      matTrim: '<strong>Карман, двойная рюша и банты:</strong> 40–50 см ткани-компаньона + тонкий дублерин',
      matBinding: '<strong>Окантовка края:</strong> готовая хлопковая косая бейка 18–20 мм в тон кармана ИЛИ полоса 3,5–4 см из ткани карманов (около 2,5–3 м в зависимости от размера машинки)',
      pdfKicker: 'Бесплатная памятка на 1 лист A4',
      pdfTitle: 'Скачать PDF-памятку раскроя (1 лист A4)',
      pdfPieces:
        'На одном листе: схема раскроя 5 деталей (включая окантовку и двойную рюшу) с формулами Ш×В×Г, таблица размеров (S / M / L) и список материалов. Пошаговый пошив и советы для новичков — ниже на этой странице.',
      pdfAltPrefix: 'Также доступна версия на другом языке:',
      pdfAltLink: 'English PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.5',
      pdfFile: 'sewing-machine-cover-guide-ru.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.5',
      pdfAltFile: 'sewing-machine-cover-guide-en.pdf',
      downloadBtn: '↓ Скачать PDF-памятку (RU, A4)',
      stepsTitle: 'Как сшить: 5 понятных шагов',
      stepsLead:
        'Все детали — обычные прямоугольники без сложных лекал. Даже если это ваш первый интерьерный проект, вы спокойно сошьёте его за один вечер.',
      step1Title: 'Сборка и стёжка 3 слоёв (сэндвич)',
      step1Text:
        'Сложите вместе подкладку (лицом вниз), тонкий синтепон <strong>100 г/м²</strong> и основную ткань (лицом вверх), сколите булавками или клипсами. Разметьте линии стёжки по линейке (сухое мыло, мелок или терморучка — обязательно с тестом на обрезке) и простегайте <strong>все 3 слоя вместе от центра к краям</strong>. Выступающий синтепон подрежьте строго вровень с тканью. Верхний край детали кармана продублируйте тонким дублерином или флизелином.',
      step2Title: 'Пришивание и деление переднего кармана',
      step2Text:
        'Обработайте верхний край кармана, приутюжьте и отстрочите на <strong>5 мм</strong>. Приколите карман <strong>вровень с боковыми и нижним срезами передней части основы</strong>, притачайте по бокам и низу (в пределах припуска <strong>5 мм</strong>) и разделите на <strong>3 секции</strong> вертикальными строчками с <strong>двойной закрепкой</strong> вверху каждого деления.',
      step3Title: 'Сборка и притачивание двойной рюши',
      step3Text:
        'Подготовьте <strong>двойную рюшу</strong>: сложите полосу (высотой 16 см) вдоль пополам изнанкой внутрь, приутюжьте и стяните по открытому срезу в 2 параллельные строчки до ширины переда. Приложите рюшу к нижнему срезу переда поверх кармана (<strong>сгибом вверх на карман, открытым срезом к нижнему краю</strong>) и притачайте с припуском <strong>1 см</strong>. Отверните рюшу вниз, приутюжьте и проложите отделочную строчку по лицу на <strong>2–3 мм выше шва</strong> (внутренний срез притачивания можно обметать зигзагом/оверлоком или закрыть полоской бейки с изнанки).',
      step4Title: 'Заготовка 4 завязок-бантов',
      step4Text:
        'Стачайте и выверните 4 завязки (срезы концов под <strong>45°</strong>), приутюжьте. Наметьте по две точки крепления на левом и правом боковых срезах (примерно в <strong>20–24 см от низа</strong>). Завязки крепятся на этапе окантовки (подгибая срез под бейку) или настрачиваются поверх готовой окантовки с изнанки аккуратным <strong>прямоугольником с крестиком</strong> — так они не окажутся зашитыми внутрь и будут свободно выходить в стороны.',
      step5Title: 'Окантовка периметра (3 способа на выбор)',
      step5Method1:
        '<strong>Классический (в два приёма — самый аккуратный):</strong> притачайте развёрнутую бейку с изнанки (припуск 0,7–1 см), обогните срез на лицевую сторону, перекрыв первую строчку на 1–2 мм, зафиксируйте клипсами и проложите отделочную строчку в край (1–2 мм от сгиба).',
      step5Method2:
        '<strong>Быстрый (в один приём — удобно новичкам):</strong> заутюжьте бейку пополам так, чтобы нижняя сторона была на 1–2 мм шире верхней (тогда она точно захватится строчкой), вложите срез чехла внутрь, сколите клипсами и прострочите за один проход с лицевой стороны (можно использовать лапку для окантовки).',
      step5Method3:
        '<strong>Прямая бейка из ткани карманов (как на фото):</strong> поскольку все стороны чехла прямые (без скруглений), полосу шириной 3,5–4 см не обязательно кроить под 45° — достаточно выкроить прямую полосу из ткани карманов. Цвет совпадёт на 100%, а расход ткани будет минимальным.',
      step5CornerTip:
        '<strong>Уголки и стык:</strong> на углах складывайте бейку «конвертиком» под углом <strong>45°</strong>, а концы соединяйте внахлёст с подгибом <strong>1 см</strong> (лучше по нижнему краю спинки).',
      tipsTitle: 'Советы для новичков',
      tipQuilt:
        '<strong>Разметка для ровной стёжки:</strong> перед стёжкой прочертите полосы по линейке тонким кусочком мыла, мелком или исчезающей/терморучкой по ткани (проверьте на обрезке). Мыло и мелок легко счищаются щёткой или паром, а терморучка исчезает от утюга — так даже первая стёжка получится идеально ровной.',
      tipBinding:
        '<strong>Вариант без бейки (выворотный способ):</strong> при желании чехол можно сшить и без окантовки — сложить простёганную основу с подкладкой лицом к лицу, стачать по периметру с припуском 1 см, оставив отверстие 12–15 см на спинке, и вывернуть на лицо.',
      tipBackRuffle:
        '<strong>Двойная рюша и сзади (по желанию):</strong> расчёт дан на перед (×1). Если хотите такую же двойную рюшу и сзади, выкроите полосу ×2 и укоротите длину основы ещё на 7 см под заднюю рюшу.',
      tip1:
        '<strong>Если шьёте из старых джинсов:</strong> возьмите иглу для денима № 90–100 и стежок 3–3,5 мм. На толстых швах и уголках обязательно <strong>срезайте припуски «лесенкой»</strong> (один слой чуть короче другого) — так машинка не застопорится, а уголки лягут аккуратно.',
      tip2:
        '<strong>Как обойтись без рюши:</strong> для лаконичного варианта без рюши прибавьте к длине основы <strong>+7 см</strong> (чтобы перед доходил до стола) и пришейте карман вровень с нижним срезом основы.',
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
        'Sew a quilted sewing machine cover organizer with pockets, a double ruffle, side bows, and neat edge binding in one evening. Includes a live W×H×D cutting calculator, free RU & EN A4 PDF guides, and beginner-friendly steps.',
      brandSub: '← All PDF Patterns',
      heroImgAlt: 'Quilted linen sewing machine cover organizer with sage pockets, a ruffle, and side bow ties',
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
      cutRuffleName: 'Double front ruffle (×1, folded)',
      cutTiesName: 'Side bow ties (×4)',
      cutBindingName: 'Edge binding / Tape (×1)',
      calcNote: '1 cm (⅜") seam allowance included; front panel is shortened by 7 cm for the ruffle.',
      materialsTitle: 'Materials',
      matOuter: '<strong>Main fabric:</strong> 50–60 cm (⅔ yd) linen or medium cotton',
      matLining: '<strong>Lining:</strong> 50–60 cm (⅔ yd) lightweight cotton or poplin',
      matBatting: '<strong>Thin batting (100 g/m²):</strong> cut to match main panel',
      matTrim: '<strong>Pocket, double ruffle &amp; bows:</strong> 40–50 cm (½ yd) contrast fabric + light interfacing',
      matBinding: '<strong>Edge binding:</strong> ready-made 18–20 mm (3/4") double-fold cotton bias tape matching the pocket OR a 3.5–4 cm (1.5") strip from the pocket fabric (approx. 2.5–3 m / 2.75–3.25 yd depending on machine size)',
      pdfKicker: 'Free 1-Page A4 Cutting Sheet',
      pdfTitle: 'Download Printable Cutting Sheet (1 A4 Page)',
      pdfPieces:
        'One handy sheet: cutting diagram for all 5 pieces (including edge binding and double ruffle) with W×H×D formulas, size chart (S / M / L), and materials checklist. Follow the 5-step tutorial & beginner tips right below on this page.',
      pdfAltPrefix: 'Also available in another language:',
      pdfAltLink: 'Русский PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.5',
      pdfFile: 'sewing-machine-cover-guide-en.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.5',
      pdfAltFile: 'sewing-machine-cover-guide-ru.pdf',
      downloadBtn: '↓ Download PDF Guide (EN, A4)',
      stepsTitle: 'How to Sew: 5 Easy Steps',
      stepsLead:
        'Every piece is a plain straight rectangle with no complicated templates. Even if this is your first home sewing project, you can easily finish it in one evening.',
      step1Title: 'Layer & quilt the 3-layer sandwich',
      step1Text:
        'Stack the lining (right side down), thin <strong>100 g/m²</strong> batting, and outer main fabric (right side up), then pin or clip smoothly. Mark quilting lines with a ruler (dry soap, tailor\'s chalk, or a heat-erasable pen — test on a scrap first) and quilt <strong>all 3 layers together from the center outward</strong>. Trim excess batting strictly flush with the fabric edges. Fuse lightweight interfacing to the top edge of the pocket piece.',
      step2Title: 'Attach & divide the front pocket',
      step2Text:
        'Finish the top edge of the pocket, press flat, and topstitch at <strong>5 mm</strong>. Pin the pocket <strong>flush with the side and bottom raw edges of the front panel</strong>, stitch along the sides and bottom within a <strong>5 mm</strong> allowance, and divide into <strong>3 sections</strong> with vertical stitching, reinforcing the top of each divider with a <strong>double backstitch</strong>.',
      step3Title: 'Gather & attach the double ruffle',
      step3Text:
        'Prepare a <strong>double ruffle</strong>: fold the strip (16 cm / 6.3" tall) in half lengthwise wrong sides together, press, and sew 2 parallel gathering rows along the raw edge to match the front width. Place the ruffle onto the bottom front edge over the pocket (<strong>folded edge up onto the pocket, raw edges aligned at the bottom</strong>) and stitch with a <strong>1 cm (⅜")</strong> seam. Flip the ruffle down, press, and topstitch on the right side <strong>2–3 mm above the seam</strong> (finish the inner seam allowance with a zigzag/serger stitch or enclose it with a strip of binding on the wrong side).',
      step4Title: 'Make the 4 side bow ties',
      step4Text:
        'Stitch and turn the 4 ties right side out (angle the ends at <strong>45°</strong>), then press flat. Mark two attachment points on the left and right side edges (about <strong>20–24 cm / 8–9.5" up from the bottom</strong>). Attach the ties during edge binding (tucking the raw end under the binding) or topstitch them onto the wrong side over the finished binding with a neat <strong>box-X stitch</strong> — that way they never get stitched inside and tie freely to the sides.',
      step5Title: 'Bind the perimeter (3 ways to choose from)',
      step5Method1:
        '<strong>Classic (2-step — neatest finish):</strong> stitch the unfolded binding to the wrong side (0.7–1 cm / ¼–⅜" seam), wrap it over the raw edge to the right side covering the first stitch line by 1–2 mm, clip in place, and edge-stitch 1–2 mm from the fold.',
      step5Method2:
        '<strong>Quick (1-step — beginner-friendly):</strong> press the binding in half so the bottom side is 1–2 mm wider than the top (ensuring it catches cleanly in the seam), slip the cover edge inside, clip, and stitch in one pass from the right side (a binding foot works great too).',
      step5Method3:
        '<strong>Straight-grain binding from pocket fabric (as in the photo):</strong> because all edges of the cover are straight (no curves), you don\'t have to cut the 3.5–4 cm (1.5") strip on a 45° bias — a straight-grain strip from the pocket fabric matches the color 100% and uses minimal fabric.',
      step5CornerTip:
        '<strong>Corners &amp; join:</strong> fold <strong>45° mitered corners</strong> and join the binding ends by overlapping them with a <strong>1 cm (⅜")</strong> folded edge (best hidden along the bottom back edge).',
      tipsTitle: 'Beginner Tips',
      tipQuilt:
        '<strong>Easy marking for straight quilting:</strong> draw straight lines with a ruler using dry soap, tailor\'s chalk, or a disappearing/heat-erasable pen (test on a scrap first). Soap and chalk brush or steam right off, while heat-erasable marks vanish under an iron — even your very first quilting will look super neat.',
      tipBinding:
        '<strong>No-binding option (bagged lining):</strong> if you prefer to sew without binding, place the quilted outer panel and lining right sides together, stitch around with a 1 cm (⅜") seam leaving a 12–15 cm (5–6") opening on the back edge, and turn right side out.',
      tipBackRuffle:
        '<strong>Optional back double ruffle:</strong> the calculator counts one front double ruffle (×1). If you also want a double ruffle on the back, cut ×2 and shorten the main panel by another 7 cm.',
      tip1:
        '<strong>Sewing from upcycled denim:</strong> use a denim needle (#90–100) and a 3–3.5 mm stitch length. At thick corners and layered seams, always <strong>grade (layer-trim) the seam allowances</strong> so one layer sits slightly shorter than the other — your machine glides smoothly and corners turn crisp.',
      tip2:
        '<strong>How to skip the ruffle:</strong> for a minimalist cover without a ruffle, add <strong>+7 cm</strong> back to the main panel length (so the front reaches the table) and align the pocket flush with the bottom edge.',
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
    const lCut = 2 * h + d - 7 + 4;
    const pH = Math.max(15, Math.min(21, Math.round(h * 0.5) + 2));
    const rLen = Math.round(wCut * 1.6);
    const rH = 16;
    const tLen = Math.round(d * 1.5 + 11);
    const tH = 9;
    const bLen = 2 * (wCut + lCut) + 20;

    const mainEl = document.getElementById('cut-main');
    const pocketEl = document.getElementById('cut-pocket');
    const ruffleEl = document.getElementById('cut-ruffle');
    const tiesEl = document.getElementById('cut-ties');
    const bindingEl = document.getElementById('cut-binding');

    if (mainEl) mainEl.textContent = fmtDim(wCut, lCut);
    if (pocketEl) pocketEl.textContent = fmtDim(wCut, pH);
    if (ruffleEl) ruffleEl.textContent = fmtDim(rLen, rH);
    if (tiesEl) tiesEl.textContent = fmtDim(tLen, tH);
    if (bindingEl) {
      bindingEl.textContent =
        currentLang === 'en'
          ? `${bLen} cm (${(bLen / 2.54).toFixed(1)}") × 3.5–4 cm (1.5" strip or 3/4" double-fold bias tape)`
          : `${bLen} × 3,5–4 см (или бейка 18–20 мм)`;
    }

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
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'builder_interact', { page: 'sewing-machine-cover' });
        }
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
          if (typeof ym === 'function') {
            ym(YM_COUNTER_ID, 'reachGoal', 'builder_interact', { page: 'sewing-machine-cover' });
          }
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
