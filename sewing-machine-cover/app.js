/* ==========================================================================
   Чехол-органайзер на швейную машинку — калькулятор раскроя + 5 языков + Метрика
   Версия: v1.0.7
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.0.7';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'de', 'es'];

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
      topAnnounce: 'Бесплатные выкройки PDF A4 · Шьём для дома',
      navPatterns: 'Выкройки',
      navCalculator: 'Калькулятор',
      navTips: 'Швы',
      navIdeas: 'Идеи',
      brandSub: '← Все выкройки PDF',
      heroImgAlt: 'Стёганый льняной чехол-органайзер на швейную машинку с шалфейными карманами, рюшей и бантами по бокам',
      heroTitle: 'Чехол-органайзер на швейную машинку с карманами, рюшей и бантами',
      heroTagsAria: 'Параметры проекта',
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
      pdfHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.6',
      pdfFile: 'sewing-machine-cover-guide-ru.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.6',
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
      step5Scope:
        'Окантуйте оба боковых среза и нижний край спинки (спереди, где уже пришита рюша, окантовывать край поверх неё не нужно — внутренний шов притачивания рюши с изнанки просто закройте оставшимся отрезком бейки или обметайте зигзагом/оверлоком).',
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
      topAnnounce: 'Free A4 PDF Patterns · Handmade for Home',
      navPatterns: 'Patterns',
      navCalculator: 'Calculator',
      navTips: 'Sewing Tips',
      navIdeas: 'Ideas',
      brandSub: '← All PDF Patterns',
      heroImgAlt: 'Quilted linen sewing machine cover organizer with sage pockets, a ruffle, and side bow ties',
      heroTitle: 'Sewing Machine Cover Organizer with Pockets, Ruffle & Side Bows',
      heroTagsAria: 'Project highlights',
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
      pdfHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.6',
      pdfFile: 'sewing-machine-cover-guide-en.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.6',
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
      step5Scope:
        'Bind both side edges and the back bottom edge (no need to bind over the front ruffle — simply enclose the front ruffle seam allowance on the wrong side with a remaining strip of binding, or finish it with a zigzag/serger stitch).',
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
    fr: {
      htmlLang: 'fr',
      pageTitle: 'Housse de machine à coudre organiseur — Guide PDF A4 gratuit & tutoriel | CraftyNook Home',
      pageDescription:
        'Cousez une housse de machine à coudre matelassée avec poches, double volant, nœuds latéraux et bordure en biais en une soirée. Calculateur de coupe L×H×P, fiches PDF A4 (RU et EN) et pas-à-pas débutant.',
      topAnnounce: 'Patrons PDF A4 gratuits · Couture maison',
      navPatterns: 'Patrons',
      navCalculator: 'Calculateur',
      navTips: 'Couture',
      navIdeas: 'Idées',
      brandSub: '← Tous les patrons PDF',
      heroImgAlt: 'Housse de machine à coudre matelassée en lin avec poches vert sauge, double volant et nœuds sur les côtés',
      heroTitle: 'Housse organiseur pour machine à coudre avec poches, volant et nœuds',
      heroTagsAria: 'Points forts du projet',
      tag1: 'En 1 soirée',
      tag2: 'Pièces droites',
      tag3: 'Guide PDF A4',
      calcLabel: 'Calculateur de coupe sur mesure',
      presetS: 'Compacte',
      presetM: 'Standard',
      presetL: 'Grande',
      labelW: 'Largeur L (cm)',
      labelH: 'Hauteur H (cm)',
      labelD: 'Profondeur P (cm)',
      cutMainName: 'Corps + doublure + ouatine (×1)',
      cutPocketName: 'Poche avant (×2 + entoilage ×1)',
      cutRuffleName: 'Double volant avant (×1, plié)',
      cutTiesName: 'Liens-nœuds latéraux (×4)',
      cutBindingName: 'Finition / Biais (×1)',
      calcNote: 'Marges de 1 cm comprises ; le devant est raccourci de 7 cm pour le volant.',
      materialsTitle: 'Matériel',
      matOuter: '<strong>Tissu extérieur :</strong> 50–60 cm de lin ou coton moyen',
      matLining: '<strong>Doublure :</strong> 50–60 cm de coton léger ou popeline',
      matBatting: '<strong>Ouatine fine (100 g/m²) :</strong> aux dimensions du corps',
      matTrim: '<strong>Poche, double volant &amp; nœuds :</strong> 40–50 cm de tissu contrastant + entoilage fin',
      matBinding: '<strong>Finition au biais :</strong> biais coton pré-plié 18–20 mm assorti à la poche OU bande droite de 3,5–4 cm dans le tissu des poches (env. 2,5–3 m selon la taille)',
      pdfKicker: 'Fiche gratuite sur 1 page A4',
      pdfTitle: 'Télécharger la fiche de coupe PDF (1 page A4)',
      pdfPieces:
        'Sur une seule page : schéma des 5 rectangles (dont le biais et le double volant) avec formules L×H×P, tableau des tailles (S / M / L) et liste de matériel. Le tutoriel en 5 étapes se trouve ci-dessous.',
      pdfAltPrefix: 'Fiches imprimables disponibles :',
      pdfAltLink: 'Русский PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.6',
      pdfFile: 'sewing-machine-cover-guide-en.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.6',
      pdfAltFile: 'sewing-machine-cover-guide-ru.pdf',
      downloadBtn: '↓ Télécharger le PDF (EN, A4)',
      stepsTitle: 'Comment coudre : 5 étapes simples',
      stepsLead:
        'Toutes les pièces sont de simples rectangles sans patron compliqué. Même pour un premier projet déco, cette housse se coud facilement en une soirée.',
      step1Title: 'Assembler et matelasser les 3 couches (sandwich)',
      step1Text:
        'Superposez la doublure (endroit vers le bas), la ouatine fine <strong>100 g/m²</strong> et le tissu extérieur (endroit vers le haut), puis épinglez ou utilisez des pinces. Tracez les lignes de matelassage à la règle (savon sec, craie tailleur ou stylo effaçable à chaud — testez d’abord sur une chute) et piquez <strong>les 3 épaisseurs du centre vers les bords</strong>. Recoupez la ouatine qui dépasse au ras du tissu. Thermocollez le bord supérieur de la poche avec un entoilage fin.',
      step2Title: 'Coudre et diviser la poche avant',
      step2Text:
        'Formez et repassez le bord supérieur de la poche, puis surpiquez à <strong>5 mm</strong>. Épinglez la poche <strong>au ras des côtés et du bas du devant</strong>, piquez sur les côtés et en bas (dans la marge de <strong>5 mm</strong>) et divisez en <strong>3 compartiments</strong> avec des coutures verticales et un <strong>double point d’arrêt</strong> en haut de chaque séparation.',
      step3Title: 'Froncer et coudre le double volant',
      step3Text:
        'Préparez un <strong>double volant</strong> : pliez la bande (hauteur 16 cm) en deux dans la longueur envers contre envers, repassez et passez 2 fils de fronce le long du bord ouvert jusqu’à la largeur du devant. Posez le volant sur le bas du devant par-dessus la poche (<strong>pli vers le haut sur la poche, bords bruts alignés en bas</strong>) et piquez à <strong>1 cm</strong>. Rabattez le volant vers le bas, repassez et surpiquez sur l’endroit à <strong>2–3 mm au-dessus de la couture</strong> (sur l’envers, surfilez la marge au zigzag/surjeteuse ou gansez-la avec une chute de biais).',
      step4Title: 'Confectionner les 4 liens-nœuds latéraux',
      step4Text:
        'Piquez et retournez les 4 liens (pointes taillées en biseau à <strong>45°</strong>), puis repassez à plat. Marquez deux repères de chaque côté (environ à <strong>20–24 cm du bas</strong>). Fixez les liens lors de la pose du biais (extrémité repliée sous le biais) ou cousez-les sur l’envers par-dessus le biais terminé avec un <strong>carré croisé</strong> — ainsi ils ne seront jamais enfermés à l’intérieur.',
      step5Title: 'Poser le biais sur le pourtour (3 méthodes au choix)',
      step5Scope:
        'Bordez de biais les deux côtés et le bord inférieur du dos (inutile de poser du biais par-dessus le volant devant — gansez simplement la marge de couture intérieure du volant sur l’envers avec une chute de biais ou surfilez au point zigzag/surjeteuse).',
      step5Method1:
        '<strong>Classique (en 2 étapes — la plus soignée) :</strong> piquez le biais déplié sur l’envers (marge 0,7–1 cm), rabattez-le sur l’endroit en recouvrant la première couture de 1–2 mm, maintenez avec des pinces et surpiquez au ras du bord (1–2 mm du pli).',
      step5Method2:
        '<strong>Rapide (en 1 étape — idéal débutant) :</strong> repassez le biais plié en deux de sorte que le dessous soit 1–2 mm plus large que le dessus (pour qu’il soit pris dans la couture), glissez le bord de la housse à l’intérieur, fixez aux pinces et piquez en un seul passage depuis l’endroit.',
      step5Method3:
        '<strong>Bande droite dans le tissu des poches (comme sur la photo) :</strong> comme tous les bords sont droits (sans courbes), inutile de couper la bande de 3,5–4 cm à 45° — une bande coupée droit-fil dans le tissu des poches garantit une teinte 100 % assortie avec un minimum de tissu.',
      step5CornerTip:
        '<strong>Angles &amp; raccord :</strong> formez des <strong>angles en onglet à 45°</strong> et raccordez les extrémités du biais par chevauchement avec un repli de <strong>1 cm</strong> (de préférence en bas du dos).',
      tipsTitle: 'Conseils pour débutants',
      tipQuilt:
        '<strong>Repères pour un matelassage régulier :</strong> tracez vos lignes à la règle au savon sec, à la craie ou au stylo effaçable à chaud (testez sur une chute). Le savon et la craie partent à la vapeur, le stylo disparaît au fer.',
      tipBinding:
        '<strong>Option sans biais (couture en fourreau) :</strong> vous pouvez aussi coudre cette housse sans biais en assemblant l’extérieur matelassé et la doublure endroit contre endroit à 1 cm, avec une ouverture de 12–15 cm en bas du dos pour retourner.',
      tipBackRuffle:
        '<strong>Double volant aussi au dos (facultatif) :</strong> le calcul prévoit un volant devant (×1). Pour un volant au dos également, coupez ×2 et raccourcissez le corps de 7 cm supplémentaires.',
      tip1:
        '<strong>Version en jean recyclé :</strong> utilisez une aiguille denim n° 90–100 et un point de 3–3,5 mm. Dégarnissez les marges en escalier dans les épaisseurs pour garder des coins nets.',
      tip2:
        '<strong>Version sans volant :</strong> rajoutez <strong>+7 cm</strong> à la longueur du corps (pour atteindre la table) et alignez la poche au ras du bord inférieur.',
      tip3:
        '<strong>Alternatives aux nœuds :</strong> ruban coton ou gros-grain (25–30 cm par côté), pattes courtes avec bande auto-agrippante douce ou boutons avec boucles élastiques.',
      faqSummary: 'Questions fréquentes (FAQ)',
      faq1Q: 'Quels tissu et ouatine choisir ?',
      faq1A: 'Le lin, le coton épais, la toile ou le jean recyclé tiennent très bien en forme. Choisissez une ouatine fine de 100 g/m² pour une couture fluide sur machine domestique.',
      faq2Q: 'Comment bien mesurer ma machine ?',
      faq2A: 'Mesurez la largeur du corps (L), la hauteur jusqu’à la poignée (H) et la profondeur avec le volant à main (P). Ajoutez 1–2 cm d’aisance si besoin.',
      faq3Q: 'Comment laver et repasser la housse ?',
      faq3A: 'Lavage délicat à 30 °C, essorage doux et séchage à plat. Repassez à vapeur légère sans écraser longuement la ouatine.',
      moreTitle: 'Autres patrons gratuits',
      more1Alt: 'Éléphanteau en feutrine : 3 looks',
      more1Tag: 'PDF A4 · 1 page',
      more1Name: 'Éléphanteau en feutrine : 3 looks →',
      more1Desc: 'Crème avec nœud, gris au chapeau ou rose à la couronne sur une seule feuille A4.',
      more2Alt: 'Coussin mouton carré en bouclette et velours',
      more2Tag: 'PDF A4 · 3 tailles',
      more2Name: 'Coussin mouton carré →',
      more2Desc: 'Coussin cosy en bouclette et velours côtelé : 30, 40 et 45 cm (échelle 1:1).',
      more3Alt: 'Coussin mouton en bouclette',
      more3Tag: 'PDF A4 · 4 tailles',
      more3Name: 'Coussin mouton en bouclette →',
      more3Desc: 'Mouton nuage en 4 tailles, du pique-aiguilles 8 cm au coussin 46 cm.',
      pinterestAria: 'Ouvrir le profil CraftyNook Home sur Pinterest',
      footerPrivacy: 'Politique de confidentialité',
      footerNote: 'Patrons gratuits pour un usage personnel',
      backToTop: 'Haut de page ↑',
    },
    de: {
      htmlLang: 'de',
      pageTitle: 'Nähmaschinenhülle mit Taschen — Kostenlose A4-PDF-Anleitung | CraftyNook Home',
      pageDescription:
        'Nähe eine gesteppte Nähmaschinenhülle mit Taschen, doppelter Rüsche, seitlichen Schleifen und Schrägband-Einfassung an einem Abend. Zuschnittrechner B×H×T, A4-PDF-Übersicht (RU & EN) und einfache Anleitung.',
      topAnnounce: 'Kostenlose A4-PDF-Schnitte · Nähen fürs Zuhause',
      navPatterns: 'Schnitte',
      navCalculator: 'Rechner',
      navTips: 'Nähtipps',
      navIdeas: 'Ideen',
      brandSub: '← Alle PDF-Schnittmuster',
      heroImgAlt: 'Gesteppte Leinen-Nähmaschinenhülle mit salbeigrünen Taschen, doppelter Rüsche und Schleifen an den Seiten',
      heroTitle: 'Nähmaschinenhülle mit Taschen, Rüsche & seitlichen Schleifen',
      heroTagsAria: 'Projektmerkmale',
      tag1: 'An 1 Abend',
      tag2: 'Gerade Rechtecke',
      tag3: 'A4-PDF-Übersicht',
      calcLabel: 'Zuschnittrechner für deine Maschine',
      presetS: 'Kompakt',
      presetM: 'Standard',
      presetL: 'Groß',
      labelW: 'Breite B (cm)',
      labelH: 'Höhe H (cm)',
      labelD: 'Tiefe T (cm)',
      cutMainName: 'Hauptteil + Futter + Volumenvlies (×1)',
      cutPocketName: 'Fronttasche (×2 + Vlieseline ×1)',
      cutRuffleName: 'Doppelte Frontrüsche (×1, gefaltet)',
      cutTiesName: 'Seitliche Bindebänder (×4)',
      cutBindingName: 'Einfassung / Schrägband (×1)',
      calcNote: '1 cm Nahtzugabe enthalten; Vorderteil ist für die Rüsche um 7 cm verkürzt.',
      materialsTitle: 'Material',
      matOuter: '<strong>Oberstoff:</strong> 50–60 cm Leinen oder fester Baumwollstoff',
      matLining: '<strong>Futterstoff:</strong> 50–60 cm leichte Baumwolle oder Popeline',
      matBatting: '<strong>Dünnes Volumenvlies (100 g/m²):</strong> passend zum Hauptteil',
      matTrim: '<strong>Tasche, doppelte Rüsche &amp; Schleifen:</strong> 40–50 cm Kontraststoff + dünne Vlieseline',
      matBinding: '<strong>Kanteneinfassung:</strong> fertiges Baumwoll-Schrägband 18–20 mm passend zur Tasche ODER ein 3,5–4 cm breiter Streifen aus Taschenstoff (ca. 2,5–3 m je nach Größe)',
      pdfKicker: 'Kostenlose 1-Seiten-A4-Übersicht',
      pdfTitle: 'Druckbare Zuschnitt-Übersicht (1 A4-Seite)',
      pdfPieces:
        'Alles auf einem Blatt: Skizze aller 5 Rechtecke (inkl. Schrägband und doppelter Rüsche) mit B×H×T-Formeln, Größentabelle (S / M / L) und Materialliste. Die 5-Schritt-Anleitung steht direkt hier darunter.',
      pdfAltPrefix: 'Verfügbare PDF-Versionen:',
      pdfAltLink: 'Русский PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.6',
      pdfFile: 'sewing-machine-cover-guide-en.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.6',
      pdfAltFile: 'sewing-machine-cover-guide-ru.pdf',
      downloadBtn: '↓ PDF-Übersicht laden (EN, A4)',
      stepsTitle: 'So wird genäht: 5 einfache Schritte',
      stepsLead:
        'Alle Teile sind einfache Rechtecke ohne komplizierte Schnittteile — auch als erstes Deko-Nähprojekt entspannt an einem Abend machbar.',
      step1Title: '3 Lagen zusammenlegen und steppen (Quilt-Sandwich)',
      step1Text:
        'Lege Futter (rechts nach unten), dünnes Volumenvlies <strong>100 g/m²</strong> und Oberstoff (rechts nach oben) aufeinander und stecke alles fest. Zeichne die Stepplinien mit Lineal vor (trockene Seife, Schneiderkreide oder Thermostift — immer erst auf einem Reststück testen) und <strong>steppe alle 3 Lagen von der Mitte nach außen</strong>. Überstehendes Vlies bündig abschneiden. Die Oberkante der Tasche mit dünner Vlieseline verstärken.',
      step2Title: 'Fronttasche aufnähen und unterteilen',
      step2Text:
        'Die Oberkante der Tasche sauber versäubern, bügeln und bei <strong>5 mm</strong> absteppen. Tasche <strong>bündig an die Seiten- und Unterkante des Vorderteils</strong> stecken, seitlich und unten innerhalb von <strong>5 mm</strong> festnähen und mit senkrechten Nähten in <strong>3 Fächer</strong> teilen (oben jeweils mit <strong>doppelter Verriegelung</strong>).',
      step3Title: 'Doppelte Rüsche kräuseln und annähen',
      step3Text:
        'Für die <strong>doppelte Rüsche</strong> den 16 cm hohen Streifen längs links auf links falten, bügeln und an der offenen Kante mit 2 parallelen Reihstichen auf Vorderteilbreite kräuseln. Die Rüsche unten auf das Vorderteil über die Tasche legen (<strong>Bruch nach oben zur Tasche, offene Kante unten bündig</strong>) und mit <strong>1 cm</strong> Nahtzugabe annähen. Nach unten klappen, bügeln und von rechts <strong>2–3 mm oberhalb der Naht</strong> absteppen (innere Nahtzugabe mit Zickzack/Overlock versäubern oder mit einem Schrägbandrest einfassen).',
      step4Title: '4 seitliche Bindebänder nähen',
      step4Text:
        'Alle 4 Bänder nähen und wenden (Enden im <strong>45°</strong>-Winkel schrägen), dann flach bügeln. An beiden Seitenkanten je zwei Befestigungspunkte markieren (ca. <strong>20–24 cm von unten</strong>). Die Bänder beim Einfassen unter das Schrägband legen oder nachträglich von links über das fertige Schrägband mit einem <strong>Rechteck mit Kreuz</strong> aufsteppen — so bleiben sie frei beweglich.',
      step5Title: 'Außenkanten mit Schrägband einfassen (3 Methoden)',
      step5Scope:
        'Fasse beide Seitenkanten und die untere Rückkante mit Schrägband ein (vorne über die angenähte Rüsche muss kein Schrägband gelegt werden — fasse die innere Nahtzugabe der Rüsche auf der linken Seite einfach mit einem Reststück Schrägband ein oder versäubere sie mit Zickzackstich/Overlock).',
      step5Method1:
        '<strong>Klassisch (in 2 Schritten — besonders ordentlich):</strong> aufgeklapptes Schrägband auf der linken Seite annähen (0,7–1 cm), zur rechten Seite umschlagen sodass die erste Naht 1–2 mm überdeckt ist, festclipsen und knappkantig (1–2 mm vom Bruch) absteppen.',
      step5Method2:
        '<strong>Schnell (in 1 Schritt — anfängerfreundlich):</strong> Schrägband so vorbügeln, dass die Unterseite 1–2 mm breiter ist als die Oberseite (so wird sie sicher mitgefasst), Stoffkante einlegen, clipsen und von rechts in einem Durchgang absteppen.',
      step5Method3:
        '<strong>Gerader Streifen aus Taschenstoff (wie auf dem Foto):</strong> da alle Kanten der Hülle gerade sind (ohne Rundungen), muss der 3,5–4 cm Streifen nicht schräg im 45°-Fadenlauf zugeschnitten werden — ein gerader Streifen passt farblich zu 100 % und spart Stoff.',
      step5CornerTip:
        '<strong>Ecken &amp; Abschluss:</strong> an den Ecken <strong>Briefecken im 45°-Winkel</strong> falten und die Enden mit <strong>1 cm</strong> Einschlag überlappend schließen (am besten an der unteren Rückkante).',
      tipsTitle: 'Tipps für Anfänger',
      tipQuilt:
        '<strong>Gerade Stepplinien leicht markieren:</strong> Linien vorab mit Lineal und trockener Seife, Kreide oder Thermostift anzeichnen (erst testen). Seife/Kreide verfliegt beim Dämpfen, Thermostift verschwindet beim Bügeln.',
      tipBinding:
        '<strong>Variante ohne Schrägband (zum Wenden):</strong> auf Wunsch kannst du die Hülle auch ohne Einfassung nähen — gestepptes Außenteil und Futter rechts auf rechts rundherum mit 1 cm Nahtzugabe zusammennähen, hinten 12–15 cm Wendeöffnung lassen und wenden.',
      tipBackRuffle:
        '<strong>Doppelte Rüsche auch hinten (optional):</strong> die Berechnung gilt für vorne (×1). Für eine zusätzliche hintere Rüsche ×2 zuschneiden und das Hauptteil weitere 7 cm kürzen.',
      tip1:
        '<strong>Aus alten Jeans nähen:</strong> Jeansnadel Nr. 90–100 und 3–3,5 mm Stichlänge wählen. Nahtzugaben an dicken Stellen abgestuft zurückschneiden.',
      tip2:
        '<strong>Ohne Rüsche nähen:</strong> einfach <strong>+7 cm</strong> zur Länge des Hauptteils addieren und die Tasche bündig mit der Unterkante aufnähen.',
      tip3:
        '<strong>Alternativen zu Schleifen:</strong> Baumwoll- oder Ripsband (25–30 cm pro Seite), kurze Laschen mit weichem Klettverschluss oder Knöpfe mit Gummischlaufen.',
      faqSummary: 'Häufige Fragen (FAQ)',
      faq1Q: 'Welcher Stoff und welches Vlies eignen sich?',
      faq1A: 'Leinen, feste Baumwolle, Canvas oder Jeans behalten toll ihre Form. Dünnes Volumenvlies (100 g/m²) lässt sich problemlos auf jeder Haushaltsmaschine nähen.',
      faq2Q: 'Wie messe ich meine Nähmaschine richtig?',
      faq2A: 'Miss Breite (B), Höhe bis zum Griff (H) und Tiefe inklusive Handrad (T). Gib bei großen Spulenhaltern oder Anschiebetisch 1–2 cm Zugabe.',
      faq3Q: 'Wie wasche und bügle ich die Hülle?',
      faq3A: 'Schonwaschgang bei 30 °C, leicht schleudern und liegend trocknen. Mit leichtem Dampf bügeln und das Eisen nicht lange auf das Vlies pressen.',
      moreTitle: 'Weitere kostenlose Schnittmuster',
      more1Alt: 'Filzelefant: 3 Looks',
      more1Tag: 'PDF A4 · 1 Blatt',
      more1Name: 'Filzelefant: 3 Looks →',
      more1Desc: 'Creme mit Schleife, Grau mit Hütchen oder Rosa mit Krone auf einem A4-Blatt.',
      more2Alt: 'Quadratisches Schaf-Kissen aus Bouclé und Kord',
      more2Tag: 'PDF A4 · 3 Größen',
      more2Name: 'Quadratisches Schaf-Kissen →',
      more2Desc: 'Gemütliches Kissen aus Bouclé & Kord in 30, 40 und 45 cm (Maßstab 1:1).',
      more3Alt: 'Schaf-Kissen aus Bouclé',
      more3Tag: 'PDF A4 · 4 Größen',
      more3Name: 'Schaf-Kissen aus Bouclé →',
      more3Desc: 'Wolkenförmiges Schaf in 4 Größen, vom 8-cm-Nadelkissen bis zum 46-cm-Kissen.',
      pinterestAria: 'CraftyNook Home auf Pinterest öffnen',
      footerPrivacy: 'Datenschutz',
      footerNote: 'Kostenlose Schnittmuster für private Nutzung',
      backToTop: 'Nach oben ↑',
    },
    es: {
      htmlLang: 'es',
      pageTitle: 'Funda organizadora para máquina de coser — Guía PDF A4 gratis | CraftyNook Home',
      pageDescription:
        'Cose una funda acolchada para máquina de coser con bolsillos, volante doble, lazos laterales y remate con cinta al bies en una tarde. Calculadora A×H×P, guías PDF A4 (RU y EN) y tutorial paso a paso.',
      topAnnounce: 'Patrones PDF A4 gratis · Costura para el hogar',
      navPatterns: 'Patrones',
      navCalculator: 'Calculadora',
      navTips: 'Costura',
      navIdeas: 'Ideas',
      brandSub: '← Todos los patrones PDF',
      heroImgAlt: 'Funda acolchada de lino para máquina de coser con bolsillos verde salvia, volante doble y lazos laterales',
      heroTitle: 'Funda organizadora para máquina de coser con bolsillos, volante y lazos',
      heroTagsAria: 'Características del proyecto',
      tag1: 'En 1 tarde',
      tag2: 'Piezas rectas',
      tag3: 'Guía PDF A4',
      calcLabel: 'Calculadora de corte a medida',
      presetS: 'Compacta',
      presetM: 'Estándar',
      presetL: 'Grande',
      labelW: 'Ancho A (cm)',
      labelH: 'Alto H (cm)',
      labelD: 'Fondo P (cm)',
      cutMainName: 'Cuerpo + forro + guata (×1)',
      cutPocketName: 'Bolsillo delantero (×2 + entretela ×1)',
      cutRuffleName: 'Volante doble delantero (×1, doblado)',
      cutTiesName: 'Lazos laterales (×4)',
      cutBindingName: 'Remate / Cinta al bies (×1)',
      calcNote: 'Margen de costura de 1 cm incluido; el delantero se acorta 7 cm para el volante.',
      materialsTitle: 'Materiales',
      matOuter: '<strong>Tela principal:</strong> 50–60 cm de lino o algodón medio',
      matLining: '<strong>Forro:</strong> 50–60 cm de algodón ligero o popelín',
      matBatting: '<strong>Guata fina (100 g/m²):</strong> cortada a la medida del cuerpo',
      matTrim: '<strong>Bolsillo, volante doble y lazos:</strong> 40–50 cm de tela de contraste + entretela fina',
      matBinding: '<strong>Cinta al bies / remate:</strong> cinta al bies de algodón doblada de 18–20 mm al tono del bolsillo O una tira de 3,5–4 cm de la tela de los bolsillos (aprox. 2,5–3 m según el tamaño)',
      pdfKicker: 'Guía gratuita en 1 hoja A4',
      pdfTitle: 'Descargar hoja de corte PDF (1 página A4)',
      pdfPieces:
        'Todo en una hoja: esquema de los 5 rectángulos (incluye cinta al bies y volante doble) con fórmulas A×H×P, tabla de tamaños (S / M / L) y materiales. El tutorial de 5 pasos está justo abajo.',
      pdfAltPrefix: 'Versiones PDF disponibles:',
      pdfAltLink: 'Русский PDF (A4)',
      pdfHref: 'patterns/sewing-machine-cover-guide-en.pdf?v=1.0.6',
      pdfFile: 'sewing-machine-cover-guide-en.pdf',
      pdfAltHref: 'patterns/sewing-machine-cover-guide-ru.pdf?v=1.0.6',
      pdfAltFile: 'sewing-machine-cover-guide-ru.pdf',
      downloadBtn: '↓ Descargar guía PDF (EN, A4)',
      stepsTitle: 'Cómo coser: 5 pasos sencillos',
      stepsLead:
        'Todas las piezas son rectángulos simples sin patrones complicados. Incluso si es tu primer proyecto para el hogar, lo terminarás en una sola tarde.',
      step1Title: 'Montar y acolchar las 3 capas (sándwich)',
      step1Text:
        'Coloca juntos el forro (derecho hacia abajo), la guata fina de <strong>100 g/m²</strong> y la tela principal (derecho hacia arriba), y sujeta con alfileres o pinzas. Marca las líneas de acolchado con regla (jabón seco, tiza de sastre o bolígrafo termoborrable — prueba antes en un retal) y <strong>acolcha las 3 capas desde el centro hacia los bordes</strong>. Recorta la guata sobrante al ras. Entretela el borde superior del bolsillo con entretela fina.',
      step2Title: 'Coser y dividir el bolsillo delantero',
      step2Text:
        'Termina el borde superior del bolsillo, plancha y pespuntea a <strong>5 mm</strong>. Sujeta el bolsillo <strong>al ras de los laterales y la base del delantero</strong>, cose lados y parte inferior (dentro del margen de <strong>5 mm</strong>) y divide en <strong>3 secciones</strong> con pespuntes verticales haciendo un <strong>doble remate</strong> en la parte superior.',
      step3Title: 'Fruncir y coser el volante doble',
      step3Text:
        'Prepara un <strong>volante doble</strong>: dobla la tira (16 cm de alto) a lo largo del revés contra revés, plancha y pasa 2 puntadas de fruncido por el borde abierto hasta el ancho del delantero. Coloca el volante en la base delantera sobre el bolsillo (<strong>doblez hacia arriba sobre el bolsillo, borde abierto alineado abajo</strong>) y cose con margen de <strong>1 cm</strong>. Baja el volante, plancha y pespuntea por el derecho <strong>2–3 mm por encima de la costura</strong> (el margen interior puede sobrehilarse en zigzag/remalladora o cubrirse con un trozo de bies por el revés).',
      step4Title: 'Preparar los 4 lazos laterales',
      step4Text:
        'Cose y voltea los 4 lazos (puntas cortadas en ángulo de <strong>45°</strong>) y plancha bien. Marca dos puntos de sujeción en cada lateral (a unos <strong>20–24 cm del borde inferior</strong>). Fija los lazos al colocar la cinta al bies (doblando el extremo bajo el bies) o cóselos por el revés sobre el bies ya terminado con un <strong>cuadro con cruz</strong> para que salgan libremente hacia los lados.',
      step5Title: 'Rematar el perímetro con cinta al bies (3 métodos)',
      step5Scope:
        'Remata con cinta al bies ambos bordes laterales y el borde inferior trasero (en el delantero, donde ya está cosido el volante, no hace falta poner bies por encima — simplemente cubre la costura interior del volante por el revés con un trozo sobrante de bies o sobrehílala en zigzag/remalladora).',
      step5Method1:
        '<strong>Clásico (en 2 pasos — el más pulido):</strong> cose la cinta al bies abierta por el revés (margen 0,7–1 cm), envuelve el borde hacia el derecho tapando la primera costura 1–2 mm, sujeta con pinzas y pespuntea al borde (1–2 mm del doblez).',
      step5Method2:
        '<strong>Rápido (en 1 paso — ideal principiantes):</strong> plancha el bies doblado dejando la cara inferior 1–2 mm más ancha que la superior (para que quede bien atrapada), introduce el borde de la funda, coloca pinzas y cose de una sola pasada desde el derecho.',
      step5Method3:
        '<strong>Tira recta de la tela de los bolsillos (como en la foto):</strong> al ser todos los bordes rectos (sin curvas), no hace falta cortar la tira de 3,5–4 cm al bies de 45° — una tira recta de la misma tela combina al 100 % y aprovecha mejor el retal.',
      step5CornerTip:
        '<strong>Esquinas y unión:</strong> forma <strong>esquinas en inglete a 45°</strong> y une los extremos superponiéndolos con un doblez de <strong>1 cm</strong> (mejor en el borde inferior trasero).',
      tipsTitle: 'Consejos para principiantes',
      tipQuilt:
        '<strong>Marcado fácil para acolchar recto:</strong> dibuja las líneas con regla usando jabón seco, tiza o bolígrafo termoborrable (prueba antes en un retal). El jabón y la tiza salen con vapor y el bolígrafo desaparece con la plancha.',
      tipBinding:
        '<strong>Opción sin cinta al bies (dando la vuelta):</strong> si prefieres coser sin bies, une el cuerpo acolchado y el forro derecho contra derecho a 1 cm dejando una abertura de 12–15 cm en la espalda para dar la vuelta.',
      tipBackRuffle:
        '<strong>Volante doble también detrás (opcional):</strong> el cálculo incluye uno delantero (×1). Si lo quieres también en la parte trasera, corta ×2 y acorta el cuerpo otros 7 cm.',
      tip1:
        '<strong>Si usas tela vaquera reciclada:</strong> emplea aguja denim n.º 90–100 y puntada de 3–3,5 mm. Rebaja los márgenes en escalón en las zonas gruesas para conseguir esquinas limpias.',
      tip2:
        '<strong>Cómo hacerla sin volante:</strong> añade <strong>+7 cm</strong> al largo del cuerpo (para llegar a la mesa) y alinea el bolsillo al ras del borde inferior.',
      tip3:
        '<strong>Alternativas a los lazos:</strong> cinta de algodón o grosgrain (25–30 cm por lado), trabillas cortas con velcro suave o botones con presilla elástica.',
      faqSummary: 'Preguntas frecuentes (FAQ)',
      faq1Q: '¿Qué tela y guata funcionan mejor?',
      faq1A: 'Lino, algodón medio, loneta o vaquero reciclado mantienen muy bien la forma. Usa guata fina de 100 g/m² para coser cómodamente en máquina doméstica.',
      faq2Q: '¿Cómo tomo bien las medidas de mi máquina?',
      faq2A: 'Mide el ancho (A), la altura hasta el asa (H) y el fondo incluyendo el volante manual (P). Añade 1–2 cm de holgura si tiene bandeja o portahilos ancho.',
      faq3Q: '¿Cómo lavar y planchar la funda?',
      faq3A: 'Lava en programa delicado a 30 °C con centrifugado suave y seca en plano. Plancha con vapor ligero sin presionar demasiado tiempo sobre la guata.',
      moreTitle: 'Otros patrones gratis',
      more1Alt: 'Elefantito de fieltro: 3 estilos',
      more1Tag: 'PDF A4 · 1 hoja',
      more1Name: 'Elefantito de fieltro: 3 estilos →',
      more1Desc: 'Crema con lazo, gris con sombrero o rosa con corona en una sola hoja A4.',
      more2Alt: 'Cojín oveja cuadrado de bouclé y pana',
      more2Tag: 'PDF A4 · 3 tamaños',
      more2Name: 'Cojín oveja cuadrado →',
      more2Desc: 'Cojín acogedor de bouclé y pana en 30, 40 y 45 cm (escala 1:1).',
      more3Alt: 'Cojín oveja de bouclé',
      more3Tag: 'PDF A4 · 4 tamaños',
      more3Name: 'Cojín oveja de bouclé →',
      more3Desc: 'Patrón de oveja en 4 tamaños, desde alfiletero de 8 cm hasta cojín de 46 cm.',
      pinterestAria: 'Abrir perfil de CraftyNook Home en Pinterest',
      footerPrivacy: 'Política de privacidad',
      footerNote: 'Patrones gratuitos para uso personal',
      backToTop: 'Subir ↑',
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
    const navLang = normalizeLang(navigator.language);
    return navLang || 'en';
  }

  function buildHref(baseHref, lang) {
    const parts = baseHref.split('#');
    let clean = parts[0];
    const hash = parts[1] ? '#' + parts[1] : '';
    if (window.location.protocol === 'file:' && clean.endsWith('/')) {
      clean += 'index.html';
    }
    return clean + '?lang=' + encodeURIComponent(lang) + hash;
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
    const unit = currentLang === 'ru' ? 'см' : 'cm';
    return `${a} × ${b} ${unit}`;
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
      const bindingFmt = {
        ru: `${bLen} × 3,5–4 см (или бейка 18–20 мм)`,
        en: `${bLen} cm (${(bLen / 2.54).toFixed(1)}") × 3.5–4 cm (1.5" strip or 3/4" double-fold bias tape)`,
        fr: `${bLen} × 3,5–4 cm (ou biais 18–20 mm)`,
        de: `${bLen} × 3,5–4 cm (oder Schrägband 18–20 mm)`,
        es: `${bLen} × 3,5–4 cm (o cinta al bies 18–20 mm)`,
      };
      bindingEl.textContent = bindingFmt[currentLang] || bindingFmt.en;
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
      if (base) {
        const onlyRuEn = base.includes('privacy.html') || base.includes('felt-elephant');
        const targetLang = onlyRuEn ? (currentLang === 'ru' ? 'ru' : 'en') : currentLang;
        link.setAttribute('href', buildHref(base, targetLang));
      }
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

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.value = currentLang;
    }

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
    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', () => applyLanguage(selectEl.value, true));
    }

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
