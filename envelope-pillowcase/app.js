/* ==========================================================================
   CraftyNook Home — Наволочка с запа́хом без молнии (калькулятор + SVG + 5 языков)
   Версия: v1.0.0
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.0.0';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'es', 'de'];

  const PDF_URLS = {
    ru: 'patterns/envelope-pillowcase-guide-ru.pdf?v=1.0.0',
    en: 'patterns/envelope-pillowcase-guide-en.pdf?v=1.0.0',
  };

  // (finished W cm, finished H cm, overlap cm)
  const PRESETS = {
    '50x70': { w: 70, h: 50, overlap: 14 },
    '40x40': { w: 40, h: 40, overlap: 12 },
    '45x45': { w: 45, h: 45, overlap: 12 },
    '50x50': { w: 50, h: 50, overlap: 14 },
  };

  const I18N = {
    ru: {
      htmlLang: 'ru',
      pageTitle: 'Наволочка с запа́хом без молнии — калькулятор раскроя и PDF-памятка A4 | CraftyNook Home',
      pageDesc: 'Как сшить наволочку с запа́хом без молнии из хлопка или льна за 30 минут: онлайн-калькулятор раскроя (50×70, 40×40, 45×45, 50×50 и свой размер), двойная оборка 3/4/5 см, живая схема и PDF-памятки A4.',
      topAnnounce: 'Бесплатные выкройки PDF A4 · Шьём для дома',
      navPatterns: 'Выкройки',
      navCalculator: 'Калькулятор',
      navTips: 'Швы',
      navIdeas: 'Идеи',
      pinterestAria: 'Открыть профиль CraftyNook Home в Pinterest',
      heroImgAlt: 'Нежные хлопковые и льняные наволочки с запа́хом в светлой спальне с мелким ботаническим рисунком',
      heroKicker: 'БЕЗ МОЛНИИ · ЗА 30 МИНУТ · PDF-ПАМЯТКА A4',
      heroTitle: 'Наволочка с запа́хом своими руками: калькулятор раскроя на любой размер',
      heroLead: 'Универсальный крой из 3 деталей с аккуратной двойной подгибкой запа́ха 1+1 см и припуском 1 см по всему периметру. Выберите размер подушки, добавьте по желанию двойную оборку и сразу получите точные размеры деталей и живую схему.',
      heroCtaCalc: 'Рассчитать раскрой ↓',
      heroCtaPdf: 'Скачать PDF-памятку ↓',
      calcLabel: 'Калькулятор раскроя наволочки под вашу подушку',
      presetGroupAria: 'Стандартные размеры подушек',
      preset50x70: 'Евро / станд.',
      preset40x40: 'Декор',
      preset45x45: 'Квадрат',
      preset50x50: 'Диванная',
      labelW: 'Ширина Ш',
      labelH: 'Высота В',
      labelOverlap: 'Нахлёст',
      ruffleGroupAria: 'Вариант оформления края',
      ruffleOff: 'Без оборки',
      ruffleOn: 'С двойной оборкой',
      ruffleWidthLabel: 'Ширина готовой оборки:',
      ruffleGatherLabel: 'Коэфф. сборки:',
      thDetail: 'Деталь и количество',
      thSize: 'Размер в крое',
      partFront: 'Передняя деталь (×1)',
      partFrontSub: 'Припуск 1 см по всему периметру',
      partBack: 'Спинка с запа́хом (×2)',
      backSubTpl: '1 см припуск + двойная подгибка 1+1 см · нахлёст {ov}',
      partRuffle: 'Двойная оборка (×1 составная)',
      ruffleSubTpl: 'Сгиб вдоль пополам · полос из ткани 150 см: {n} шт.',
      partFabric: 'Расход ткани (шир. 150 см)',
      partFabricSub: 'Ориентир с запасом на декатировку (+5%)',
      calcNote: 'Формулы: перед (Ш+2)×(В+2), спинка ×2 (Ш/2+Нахлёст/2+3)×(В+2). Для прямоугольной подушки 50×70 за ширину Ш принята длинная сторона 70 см.',
      svgTitle: 'Живая схема раскроя и нахлёста запа́ха',
      svgFront: 'Перед ×1',
      svgBack: 'Спинка с запа́хом ×2',
      svgOverlap: 'нахлёст',
      svgHem: '1+1 см подгибка',
      svgRuffleStrip: 'Двойная оборка (полоса со сгибом)',
      svgFold: 'сгиб',
      svgSeamNote: 'припуск 1 см',
      pdfEyebrow: '1 лист A4 · Бесплатно · Без регистрации',
      pdfTitle: 'Скачать PDF-памятку раскроя (A4)',
      pdfText: 'Готовая шпаргалка для домашнего принтера: таблица раскроя сразу на 5 размеров (40×40, 45×45, 50×50, 50×70 и 70×70 см), формулы под любую подушку и наглядная схема запа́ха и двойной оборки.',
      downloadBtn: 'Скачать PDF-памятку (RU, A4)',
      altPdfLink: 'Нужна версия на английском? Скачать EN PDF →',
      materialsTitle: 'Что понадобится',
      mat1: '<strong>Ткань:</strong> хлопковый поплин, сатин, перкаль, муслин или умягчённый лён (плотность 120–180 г/м²). Берите с запасом +5% на усадку.',
      mat2: '<strong>Нитки в тон:</strong> армированные полиэстер № 40/45 — прочные на разрыв и не садятся при стирке.',
      mat3: '<strong>Игла и лапка:</strong> универсальная игла № 80 для хлопка и льна (для тонкого сатина — Microtex № 70).',
      mat4: '<strong>Инструменты:</strong> острые ножницы, длинная линейка (или мел), булавки/клипсы для шитья и утюг с паром.',
      mat5: '<strong>По желанию (для оборки):</strong> тонкая контрастная ткань или та же основа — калькулятор сам учтёт нужное число полос.',
      materialsHint: 'Для самой аккуратной первой наволочки выбирайте матовый хлопок или полулён — они не скользят и идеально держат заутюженный край запа́ха.',
      stepsTitle: '6 понятных шагов пошива',
      optionalTag: 'Опционально',
      step1Title: 'Декатировка и раскрой',
      step1Text: 'Перед раскроем выстирайте или тщательно отпарьте отрез ткани, чтобы избежать усадки. Разметьте по линейке и выкроите <strong>3 основные детали</strong>: перед (×1) и две половинки спинки с запа́хом (×2). Если шьёте с оборкой, сразу выкроите нужное число прямых полос нужной ширины.',
      step2Title: 'Двойная подгибка запа́ха (1 + 1 см)',
      step2Text: 'Возьмите обе половинки спинки. На одном внутреннем вертикальном срезе каждой детали выполните <strong>двойную подгибку 1+1 см</strong> на изнанку: сначала подогните 1 см и заутюжьте, затем ещё 1 см и снова хорошо приутюжьте. Проложите ровную строчку в край (на 1–2 мм от внутреннего сгиба).',
      step3Title: 'Заготовка двойной оборки',
      step3Text: 'Если выбрали вариант <strong>без оборки</strong>, переходите сразу к шагу 05. Для двойной оборки стачайте полосы в одно замкнутое кольцо (припуски разутюжьте), сложите вдоль пополам <strong>изнанкой внутрь</strong> и приутюжьте сгиб. По открытому срезу проложите 2 параллельные строчки крупным стежком (4–5 мм) и равномерно стяните до длины периметра переда.',
      step4Title: 'Примётывание оборки к переду',
      step4Text: 'Приложите собранную оборку к <strong>лицевой стороне</strong> передней детали вровень с краем — <strong>сгибом внутрь</strong> к центру подушки, открытым срезом наружу. Сделайте чуть более густую сборку на всех 4 углах (на отрезках по 5 см от угла), чтобы оборка красиво раскладывалась и не стягивала углы после выворачивания. Зафиксируйте булавками и приметайте на 5–7 мм.',
      step5Title: 'Сборка «сэндвича» и стачивание периметра',
      step5Text: 'Положите переднюю деталь <strong>лицом вверх</strong> (оборка при наличии лежит сверху внутри контура). Накройте её двумя половинками спинки <strong>лицом вниз</strong>, совмещая внешние края и формируя в центре <strong>нахлёст 12–14 см</strong> (подгибки запа́ха должны быть направлены друг на друга). Сколите по периметру и прострочите с припуском <strong>1 см</strong>, обязательно делая <strong>двойные закрепки</strong> в местах пересечения подгибок запа́ха.',
      step6Title: 'Обработка срезов, выворачивание и утюжка',
      step6Text: 'Срежьте припуски во всех 4 уголках наискосок (не доходя 2 мм до строчки), чтобы они не комкались. Обметайте периметр оверлоком или частым зигзагом. Выверните наволочку через запа́х, аккуратно расправьте уголки деревянной палочкой или тупым карандашом и тщательно приутюжьте с паром.',
      tipsTitle: 'Советы для аккуратного результата',
      tip1Title: 'Не пропускайте декатировку',
      tip1Text: 'Натуральный лён и хлопок почти всегда садятся по длине на 3–5% после первой стирки. Быстрая предварительная стирка или влажная отпарка избавят от неприятного сюрприза.',
      tip2Title: 'Двойная закрепка на нахлёсте',
      tip2Text: 'Верхняя и нижняя точки запа́ха испытывают нагрузку каждый раз, когда вы надеваете наволочку на подушку. Пройдите эти участки туда-обратно 2 раза — швы не разойдутся годами.',
      tip3Title: 'Закрытый французский шов без оверлока',
      tip3Text: 'Для наволочки без оборки сложите сначала детали изнанкой к изнанке (0,4 см), выверните и проложите второй шов с изнанки (0,6 см). Внутри не останется ни одного открытого среза.',
      faqTitle: 'Частые вопросы',
      faq1Q: 'Почему нужен нахлёст 12–14 см и не будет ли подушка выпадать?',
      faq1A: 'Нахлёст 12 см для подушек до 45 см и 14 см для 50–70 см надёжно удерживает наполнитель внутри и не даёт запа́ху раскрываться во время сна или использования на диване.',
      faq2Q: 'Нужно ли стирать (декатировать) хлопок и лён перед раскроем?',
      faq2A: 'Обязательно: натуральный хлопок и лён дают усадку 3–5% после первой стирки. Выстирайте или хорошо отпарьте отрез до раскроя, чтобы готовая наволочка не стала мала.',
      faq3Q: 'Как сделать закрытые срезы (французский шов) без оверлока?',
      faq3A: 'Для варианта без оборки сложите детали сначала изнанкой к изнанке, прострочите на 0,4 см от края, выверните на изнанку, приутюжьте и проложите вторую строчку на 0,6 см — все срезы окажутся чисто спрятаны внутри.',
      faq4Q: 'Сколько ткани брать, если хочу сшить наволочку с двойной оборкой?',
      faq4A: 'При ширине ткани 150 см на наволочку 50×70 см без оборки достаточно около 0,95 м, а с двойной оборкой 4 см (сборка 1,65×) — около 1,35 м. Точный расчёт всегда показывает калькулятор выше.',
      moreTitle: 'Другие подушки и текстиль для дома',
      more1Alt: 'Квадратная подушка-овечка из букле и вельвета',
      more1Tag: 'PDF A4 · 3 размера',
      more1Name: 'Квадратная подушка-овечка →',
      more1Desc: 'Уютная наволочка-овечка из букле и вельвета: 30, 40 и 45 см в масштабе 1:1.',
      more2Alt: 'Овечка-подушка из букле',
      more2Tag: 'PDF A4 · 4 размера',
      more2Name: 'Овечка-подушка из букле →',
      more2Desc: 'Фигурная пушистая овечка от игольницы 8 см до большой подушки 46 см.',
      more3Alt: '10 идей винтажных подушек-сердечек',
      more3Tag: 'Подборка · 10 идей',
      more3Name: 'Винтажные подушки-сердечки →',
      more3Desc: 'Кремовый лён, пэчворк, кружево и советы швеи к каждому варианту.',
      more4Alt: 'Стёганый чехол-органайзер на швейную машинку',
      more4Tag: 'Калькулятор + PDF',
      more4Name: 'Чехол на швейную машинку →',
      more4Desc: 'Стёганый чехол-органайзер с карманами, двойной рюшей и бантами.',
      footerNote: 'Бесплатные выкройки для личного творчества',
      footerPrivacy: 'Политика конфиденциальности',
      backToTop: 'Наверх ↑',
      unitCm: 'см',
      unitM: 'м',
    },
    en: {
      htmlLang: 'en',
      pageTitle: 'DIY Envelope Pillowcase (No Zipper) — Cutting Calculator & A4 PDF | CraftyNook Home',
      pageDesc: 'Sew a neat envelope pillowcase in 30 minutes with no zipper: interactive cutting calculator (50×70, 40×40, 45×45, 50×50 cm or custom, cm/in), optional 3/4/5 cm double ruffle, live SVG diagram, and printable A4 PDF cheat sheets.',
      topAnnounce: 'Free A4 PDF Patterns · Handmade for Home',
      navPatterns: 'Patterns',
      navCalculator: 'Calculator',
      navTips: 'Sewing Tips',
      navIdeas: 'Ideas',
      pinterestAria: 'Open CraftyNook Home profile on Pinterest',
      heroImgAlt: 'Soft cotton and linen envelope pillowcases with tiny botanical print on a sunlit bed',
      heroKicker: 'NO ZIPPER · 30 MINUTES · A4 PDF CHEAT SHEET',
      heroTitle: 'DIY Envelope Pillowcase: Cutting Calculator for Any Size',
      heroLead: 'A clean 3-piece cut with a crisp 1+1 cm double-folded overlap hem and 1 cm seam allowance all around. Pick your pillow size, toggle an optional double ruffle, and get exact cut dimensions plus a live diagram.',
      heroCtaCalc: 'Calculate Cut Sizes ↓',
      heroCtaPdf: 'Download PDF Guide ↓',
      calcLabel: 'Pillowcase Cutting Calculator',
      presetGroupAria: 'Standard pillow sizes',
      preset50x70: 'Standard / Euro',
      preset40x40: 'Accent',
      preset45x45: 'Throw',
      preset50x50: 'Square',
      labelW: 'Width W',
      labelH: 'Height H',
      labelOverlap: 'Overlap',
      ruffleGroupAria: 'Edge style',
      ruffleOff: 'Plain Edge',
      ruffleOn: 'With Double Ruffle',
      ruffleWidthLabel: 'Finished ruffle width:',
      ruffleGatherLabel: 'Gather ratio:',
      thDetail: 'Cut Piece & Qty',
      thSize: 'Cut Dimensions',
      partFront: 'Front panel (×1)',
      partFrontSub: 'Includes 1 cm seam allowance on all 4 edges',
      partBack: 'Envelope back (×2)',
      backSubTpl: '1 cm seam + 1+1 cm double hem · {ov} overlap',
      partRuffle: 'Double ruffle (×1 loop)',
      ruffleSubTpl: 'Folded lengthwise · 150 cm (60") strips needed: {n}',
      partFabric: 'Fabric estimate (150 cm / 60" wide)',
      partFabricSub: 'Includes +5% allowance for pre-wash shrinkage',
      calcNote: 'Formulas: front (W+2)×(H+2), back ×2 (W/2+Overlap/2+3)×(H+2) cm. For 50×70 cm pillows, width W is the longer 70 cm side.',
      svgTitle: 'Live Cut & Envelope Overlap Diagram',
      svgFront: 'Front ×1',
      svgBack: 'Envelope Back ×2',
      svgOverlap: 'overlap',
      svgHem: '1+1 cm hem',
      svgRuffleStrip: 'Double ruffle (folded strip)',
      svgFold: 'fold',
      svgSeamNote: '1 cm seam',
      pdfEyebrow: '1 A4 Sheet · Free · No Sign-Up',
      pdfTitle: 'Download Printable A4 Cutting Cheat Sheet',
      pdfText: 'One handy printable sheet with a 5-size cutting chart (40×40, 45×45, 50×50, 50×70, and 70×70 cm / 16–28"), universal formulas, and a clear overlap & double-ruffle diagram.',
      downloadBtn: 'Download PDF Guide (EN, A4)',
      altPdfLink: 'Need Russian? Download RU PDF →',
      materialsTitle: 'Materials & Tools',
      mat1: '<strong>Fabric:</strong> cotton poplin, percale, sateen, muslin, or softened linen (120–180 g/m²). Buy +5% extra for shrinkage.',
      mat2: '<strong>Matching thread:</strong> strong polyester #40/45 thread that resists shrinking.',
      mat3: '<strong>Needle:</strong> universal #80 needle for cotton and linen (Microtex #70 for fine sateen).',
      mat4: '<strong>Tools:</strong> sharp shears, long ruler or tailor’s chalk, pins/clips, and a steam iron.',
      mat5: '<strong>Optional (for ruffle):</strong> matching or contrast woven cotton — strip count updates automatically above.',
      materialsHint: 'Matte cotton or cotton-linen blends are the easiest for beginners: they press crisp and stay put while sewing the envelope hem.',
      stepsTitle: '6 Easy Sewing Steps',
      optionalTag: 'Optional',
      step1Title: 'Pre-wash & Cut 3 Main Pieces',
      step1Text: 'Pre-wash and press your fabric to prevent shrinkage. Cut <strong>3 main panels</strong>: 1 front and 2 envelope back panels (1 cm seam allowance included). If adding a ruffle, cut the required number of straight strips right away.',
      step2Title: 'Double-Fold Envelope Hems (1 + 1 cm)',
      step2Text: 'On one inner vertical edge of each back panel, press a <strong>1+1 cm double-fold hem</strong> toward the wrong side: fold 1 cm and press, fold another 1 cm and press crisp. Topstitch close to the inner folded edge (1–2 mm).',
      step3Title: 'Prepare the Double Ruffle',
      step3Text: 'If sewing a <strong>plain pillowcase</strong>, skip straight to Step 05. Otherwise join the ruffle strips into one loop (press seams open), fold lengthwise <strong>wrong sides together</strong>, and press the fold. Stitch 2 parallel basting rows (4–5 mm) along the raw edge and gather evenly to match the front perimeter.',
      step4Title: 'Baste Ruffle to Front Panel',
      step4Text: 'Pin the gathered ruffle to the <strong>right side</strong> of the front panel with raw edges aligned and the <strong>fold facing inward</strong>. Ease slightly more fullness around all 4 corners so the ruffle fans out smoothly without pulling. Baste at 5–7 mm.',
      step5Title: 'Layer Sandwich & Stitch Perimeter',
      step5Text: 'Place the front panel <strong>right side up</strong> (ruffle tucked inward). Lay both back panels <strong>right side down</strong> on top, aligning outer edges so the hemmed edges create a <strong>12–14 cm center overlap</strong>. Pin and stitch the perimeter at <strong>1 cm</strong>, <strong>backstitching twice</strong> over the overlap edges.',
      step6Title: 'Finish Seams, Turn & Press',
      step6Text: 'Clip all 4 corners diagonally (stopping 2 mm from the stitches). Finish raw edges with a zigzag or serger. Turn right side out through the envelope opening, gently push out corners with a blunt stick, and press crisp with steam.',
      tipsTitle: 'Tips for a Crisp Finish',
      tip1Title: 'Never skip pre-washing',
      tip1Text: 'Natural cotton and linen shrink 3–5% in the first wash. Pre-washing or steam-pressing first keeps your finished pillowcase true to size.',
      tip2Title: 'Reinforce the overlap points',
      tip2Text: 'The top and bottom overlap edges take stress every time you insert a pillow. Double backstitching keeps them rock-solid for years.',
      tip3Title: 'French seams without a serger',
      tip3Text: 'For a plain pillowcase, stitch wrong sides together at 0.4 cm, turn inside out, press, and sew a second seam at 0.6 cm to enclose every raw edge cleanly.',
      faqTitle: 'Frequently Asked Questions',
      faq1Q: 'Is a 12–14 cm overlap enough to keep the pillow inside?',
      faq1A: 'Yes — 12 cm for pillows up to 45 cm and 14 cm for 50–70 cm pillows keeps the insert tucked neatly inside with no gaping.',
      faq2Q: 'Should I pre-wash cotton and linen before cutting?',
      faq2A: 'Always! Natural cotton and linen shrink 3–5% on the first wash, so pre-washing ensures the finished case still fits snugly.',
      faq3Q: 'How can I finish raw edges without a serger?',
      faq3A: 'Use a French seam on the plain version: stitch wrong sides together at 0.4 cm, turn right side in, press, and stitch again at 0.6 cm.',
      faq4Q: 'How much fabric do I need for a ruffled pillowcase?',
      faq4A: 'With 150 cm (60") wide fabric, a 50×70 cm plain case takes about 0.95 m (1.05 yd), while a 4 cm double ruffle (1.65× gather) needs about 1.35 m (1.5 yd).',
      moreTitle: 'More Pillows & Home Textiles',
      more1Alt: 'Square sheep pillow from bouclé and corduroy',
      more1Tag: 'A4 PDF · 3 sizes',
      more1Name: 'Square Sheep Pillow →',
      more1Desc: 'Cozy bouclé and corduroy sheep pillow cover in 30, 40, and 45 cm.',
      more2Alt: 'Fluffy bouclé sheep pillow',
      more2Tag: 'A4 PDF · 4 sizes',
      more2Name: 'Fluffy Sheep Pillow →',
      more2Desc: 'Shaped sheep from an 8 cm pincushion up to a 46 cm plush pillow.',
      more3Alt: '10 vintage DIY heart pillow ideas',
      more3Tag: 'Lookbook · 10 ideas',
      more3Name: 'Vintage Heart Pillows →',
      more3Desc: 'Cream linen, pastel patchwork, lace trims, and sewing tips for each style.',
      more4Alt: 'Quilted sewing machine cover organizer',
      more4Tag: 'Calculator + PDF',
      more4Name: 'Sewing Machine Cover →',
      more4Desc: 'Quilted organizer cover with pockets, double ruffle, and side bows.',
      footerNote: 'Free patterns for personal crafting',
      footerPrivacy: 'Privacy Policy',
      backToTop: 'Back to top ↑',
      unitCm: 'cm',
      unitM: 'm',
    },
    fr: {
      htmlLang: 'fr',
      pageTitle: 'Housse de coussin portefeuille sans fermeture — calculateur & PDF A4 | CraftyNook Home',
      pageDesc: 'Cousez une housse de coussin portefeuille sans fermeture en 30 minutes : calculateur de coupe (50×70, 40×40, 45×45, 50×50 cm ou sur mesure), volant double 3/4/5 cm, schéma en direct et fiches PDF A4.',
      topAnnounce: 'Patrons PDF A4 gratuits · Couture pour la maison',
      navPatterns: 'Patrons',
      navCalculator: 'Calculateur',
      navTips: 'Astuces',
      navIdeas: 'Idées',
      pinterestAria: 'Ouvrir CraftyNook Home sur Pinterest',
      heroImgAlt: 'Housses de coussin portefeuille en coton et lin doux à motif botanique',
      heroKicker: 'SANS FERMETURE · 30 MIN · FICHE PDF A4',
      heroTitle: 'Housse de coussin portefeuille : calculateur de coupe sur mesure',
      heroLead: 'Une coupe simple en 3 pièces avec double ourlet 1+1 cm et marges de couture de 1 cm partout. Choisissez votre taille, ajoutez si vous le souhaitez un double volant et obtenez le schéma en direct.',
      heroCtaCalc: 'Calculer la coupe ↓',
      heroCtaPdf: 'Télécharger le PDF ↓',
      calcLabel: 'Calculateur de coupe pour votre coussin',
      presetGroupAria: 'Tailles standard',
      preset50x70: 'Standard',
      preset40x40: 'Déco',
      preset45x45: 'Carré',
      preset50x50: 'Canapé',
      labelW: 'Largeur L',
      labelH: 'Hauteur H',
      labelOverlap: 'Croisement',
      ruffleGroupAria: 'Finition du bord',
      ruffleOff: 'Sans volant',
      ruffleOn: 'Avec double volant',
      ruffleWidthLabel: 'Largeur finie du volant :',
      ruffleGatherLabel: 'Fronce :',
      thDetail: 'Pièce & quantité',
      thSize: 'Dimensions de coupe',
      partFront: 'Devant (×1)',
      partFrontSub: 'Marge de 1 cm sur les 4 côtés',
      partBack: 'Dos portefeuille (×2)',
      backSubTpl: 'Marge 1 cm + double ourlet 1+1 cm · croisement {ov}',
      partRuffle: 'Double volant (×1 bande)',
      ruffleSubTpl: 'Plié en deux · bandes de 150 cm nécessaires : {n}',
      partFabric: 'Tissu estimé (laize 150 cm)',
      partFabricSub: 'Inclut +5 % pour le rétrécissement au lavage',
      calcNote: 'Formules : devant (L+2)×(H+2), dos ×2 (L/2+Croisement/2+3)×(H+2) cm.',
      svgTitle: 'Schéma de coupe et croisement portefeuille',
      svgFront: 'Devant ×1',
      svgBack: 'Dos portefeuille ×2',
      svgOverlap: 'croisement',
      svgHem: 'ourlet 1+1 cm',
      svgRuffleStrip: 'Double volant (bande pliée)',
      svgFold: 'pli',
      svgSeamNote: 'marge 1 cm',
      pdfEyebrow: '1 feuille A4 · Gratuit · Sans inscription',
      pdfTitle: 'Télécharger la fiche de coupe PDF A4',
      pdfText: 'Tableau de 5 tailles (40×40, 45×45, 50×50, 50×70, 70×70 cm), formules universelles et schéma de croisement sur une seule page A4.',
      downloadBtn: 'Télécharger le PDF (EN, A4)',
      altPdfLink: 'Version russe disponible : télécharger le PDF RU →',
      materialsTitle: 'Matériel nécessaire',
      mat1: '<strong>Tissu :</strong> popeline de coton, percale, satin ou lin lavé (120–180 g/m²). Prévoyez +5 % pour le retrait.',
      mat2: '<strong>Fil assorti :</strong> polyester solide n° 40/45.',
      mat3: '<strong>Aiguille :</strong> universelle n° 80 (Microtex n° 70 pour un satin fin).',
      mat4: '<strong>Outils :</strong> ciseaux, règle longue ou craie, épingles/pinces et fer à vapeur.',
      mat5: '<strong>En option (volant) :</strong> même tissu ou coton contrastant — le nombre de bandes se met à jour automatiquement.',
      materialsHint: 'Un coton mat ou lin lavé reste le plus simple pour débuter : les ourlets se marquent parfaitement au fer.',
      stepsTitle: '6 étapes claires',
      optionalTag: 'Optionnel',
      step1Title: 'Prélavage et coupe',
      step1Text: 'Lavez et repassez le tissu avant la coupe. Coupez le <strong>devant (×1)</strong> et les <strong>deux dos portefeuille (×2)</strong>, puis éventuellement les bandes du volant.',
      step2Title: 'Double ourlet 1 + 1 cm',
      step2Text: 'Repliez un bord intérieur vertical de chaque dos deux fois sur <strong>1 cm</strong> vers l’envers, repassez et piquez à 1–2 mm du pli.',
      step3Title: 'Préparation du double volant',
      step3Text: '<strong>Sans volant</strong>, passez à l’étape 05. Sinon assemblez les bandes en boucle, pliez envers contre envers, passez 2 fils de fronce et froncez au périmètre du devant.',
      step4Title: 'Bâti du volant sur le devant',
      step4Text: 'Épinglez le volant sur l’<strong>endroit</strong> du devant (pli vers l’intérieur), en donnant un peu plus de fronce dans les 4 angles. Bâtissez à 5–7 mm.',
      step5Title: 'Assemblage du portefeuille',
      step5Text: 'Posez le devant endroit vers le haut, superposez les deux dos <strong>endroit vers le bas</strong> avec un <strong>croisement de 12–14 cm</strong>. Piquez le tour à <strong>1 cm</strong> avec un <strong>double point d’arrêt</strong> sur les croisements.',
      step6Title: 'Finitions, retournement et repassage',
      step6Text: 'Dégarnissez les 4 angles, surfilez au zigzag/surjeteuse, retournez par l’ouverture et repassez soigneusement.',
      tipsTitle: 'Conseils pour un fini soigné',
      tip1Title: 'Ne sautez pas le prélavage',
      tip1Text: 'Le lin et le coton rétrécissent de 3 à 5 % au premier lavage : mieux vaut prélaver avant de couper.',
      tip2Title: 'Renforcez les points de croisement',
      tip2Text: 'Les extrémités du portefeuille sont sollicitées à chaque changement de housse : doublez le point d’arrêt.',
      tip3Title: 'Coutures anglaises sans surjeteuse',
      tip3Text: 'Sans volant, piquez d’abord envers contre envers à 0,4 cm, retournez, repassez puis piquez à 0,6 cm pour enfermer les bords.',
      faqTitle: 'Questions fréquentes',
      faq1Q: 'Un croisement de 12–14 cm suffit-il ?',
      faq1A: 'Oui : 12 cm jusqu’à 45 cm et 14 cm pour 50–70 cm maintiennent parfaitement le coussin sans baillement.',
      faq2Q: 'Faut-il laver le tissu avant de couper ?',
      faq2A: 'Oui, le coton et le lin rétrécissent de 3–5 % au premier lavage.',
      faq3Q: 'Comment finir les bords sans surjeteuse ?',
      faq3A: 'Sur la version sans volant, réalisez une couture anglaise (0,4 cm envers contre envers puis 0,6 cm endroit contre endroit).',
      faq4Q: 'Combien de tissu prévoir avec un double volant ?',
      faq4A: 'En laize 150 cm, comptez ~0,95 m sans volant et ~1,35 m avec volant 4 cm pour un coussin 50×70 cm.',
      moreTitle: 'Autres coussins et textile maison',
      more1Alt: 'Coussin mouton carré',
      more1Tag: 'PDF A4 · 3 tailles',
      more1Name: 'Coussin mouton carré →',
      more1Desc: 'Bouclette et velours côtelé en 30, 40 et 45 cm.',
      more2Alt: 'Coussin mouton en bouclette',
      more2Tag: 'PDF A4 · 4 tailles',
      more2Name: 'Coussin mouton bouclette →',
      more2Desc: 'Du pique-aiguilles 8 cm au coussin de 46 cm.',
      more3Alt: '10 idées de coussins cœur vintage',
      more3Tag: 'Inspiration · 10 idées',
      more3Name: 'Coussins cœur vintage →',
      more3Desc: 'Lin crème, patchwork pastel, dentelle et astuces couture.',
      more4Alt: 'Housse de machine à coudre',
      more4Tag: 'Calculateur + PDF',
      more4Name: 'Housse machine à coudre →',
      more4Desc: 'Housse matelassée avec poches, volant double et nœuds.',
      footerNote: 'Patrons gratuits pour usage personnel',
      footerPrivacy: 'Confidentialité',
      backToTop: 'Haut ↑',
      unitCm: 'cm',
      unitM: 'm',
    },
    es: {
      htmlLang: 'es',
      pageTitle: 'Funda de almohada tipo sobre sin cremallera — calculadora y PDF A4 | CraftyNook Home',
      pageDesc: 'Cose una funda de cojín o almohada tipo sobre en 30 minutos: calculadora de corte (50×70, 40×40, 45×45, 50×50 cm o a medida), volante doble 3/4/5 cm, esquema en vivo y guías PDF A4.',
      topAnnounce: 'Patrones PDF A4 gratis · Costura para el hogar',
      navPatterns: 'Patrones',
      navCalculator: 'Calculadora',
      navTips: 'Consejos',
      navIdeas: 'Ideas',
      pinterestAria: 'Abrir CraftyNook Home en Pinterest',
      heroImgAlt: 'Fundas de almohada tipo sobre en algodón y lino suave con estampado botánico',
      heroKicker: 'SIN CREMALLERA · 30 MIN · GUÍA PDF A4',
      heroTitle: 'Funda de almohada tipo sobre: calculadora de corte a medida',
      heroLead: 'Corte universal de 3 piezas con doble dobladillo de 1+1 cm y margen de costura de 1 cm en todo el contorno. Elige tu tamaño, añade un volante doble opcional y obtén el esquema al instante.',
      heroCtaCalc: 'Calcular corte ↓',
      heroCtaPdf: 'Descargar guía PDF ↓',
      calcLabel: 'Calculadora de corte para tu almohada',
      presetGroupAria: 'Tamaños estándar',
      preset50x70: 'Estándar',
      preset40x40: 'Decorativo',
      preset45x45: 'Cuadrado',
      preset50x50: 'Sofá',
      labelW: 'Ancho A',
      labelH: 'Alto H',
      labelOverlap: 'Solape',
      ruffleGroupAria: 'Acabado del borde',
      ruffleOff: 'Sin volante',
      ruffleOn: 'Con volante doble',
      ruffleWidthLabel: 'Ancho final del volante:',
      ruffleGatherLabel: 'Frunce:',
      thDetail: 'Pieza y cantidad',
      thSize: 'Medidas de corte',
      partFront: 'Delantero (×1)',
      partFrontSub: 'Margen de 1 cm en los 4 lados',
      partBack: 'Trasera con solape (×2)',
      backSubTpl: 'Margen 1 cm + doble dobladillo 1+1 cm · solape {ov}',
      partRuffle: 'Volante doble (×1 tira)',
      ruffleSubTpl: 'Doblado a lo largo · tiras de 150 cm: {n}',
      partFabric: 'Tela estimada (ancho 150 cm)',
      partFabricSub: 'Incluye +5 % por encogimiento al lavar',
      calcNote: 'Fórmulas: delantero (A+2)×(H+2), trasera ×2 (A/2+Solape/2+3)×(H+2) cm.',
      svgTitle: 'Esquema de corte y solape tipo sobre',
      svgFront: 'Delantero ×1',
      svgBack: 'Trasera ×2',
      svgOverlap: 'solape',
      svgHem: 'dobladillo 1+1 cm',
      svgRuffleStrip: 'Volante doble (tira doblada)',
      svgFold: 'doblez',
      svgSeamNote: 'margen 1 cm',
      pdfEyebrow: '1 hoja A4 · Gratis · Sin registro',
      pdfTitle: 'Descargar guía de corte en PDF A4',
      pdfText: 'Tabla de 5 tamaños (40×40, 45×45, 50×50, 50×70, 70×70 cm), fórmulas universales y esquema de solape en 1 sola hoja A4.',
      downloadBtn: 'Descargar PDF (EN, A4)',
      altPdfLink: '¿Necesitas ruso? Descargar PDF RU →',
      materialsTitle: 'Materiales y herramientas',
      mat1: '<strong>Tela:</strong> popelín de algodón, percal, satén o lino lavado (120–180 g/m²). Añade +5 % por encogimiento.',
      mat2: '<strong>Hilo a tono:</strong> poliéster resistente n.º 40/45.',
      mat3: '<strong>Aguja:</strong> universal n.º 80 (Microtex n.º 70 para satén fino).',
      mat4: '<strong>Herramientas:</strong> tijeras, regla larga o tiza, alfileres/pinzas y plancha de vapor.',
      mat5: '<strong>Opcional (volante):</strong> misma tela o contraste — la calculadora indica el número de tiras.',
      materialsHint: 'El algodón mate o lino lavado es ideal para principiantes: no resbala y marca muy bien los dobladillos.',
      stepsTitle: '6 pasos sencillos',
      optionalTag: 'Opcional',
      step1Title: 'Prelavado y corte',
      step1Text: 'Lava y plancha la tela antes de cortar. Corta el <strong>delantero (×1)</strong> y las <strong>2 piezas traseras (×2)</strong>, más las tiras del volante si lo llevas.',
      step2Title: 'Doble dobladillo 1 + 1 cm',
      step2Text: 'En el borde interior vertical de cada pieza trasera haz un doble dobladillo de <strong>1+1 cm</strong> hacia el revés, plancha y pespuntea cerca del borde.',
      step3Title: 'Preparar el volante doble',
      step3Text: '<strong>Sin volante</strong>, salta al paso 05. Si lo añades, une las tiras en círculo, dobla revés con revés, pasa 2 puntadas de frunce y ajusta al contorno del delantero.',
      step4Title: 'Hilvanar el volante al delantero',
      step4Text: 'Coloca el volante sobre el <strong>derecho</strong> del delantero (doblez hacia el centro), con algo más de frunce en las 4 esquinas. Hilvana a 5–7 mm.',
      step5Title: 'Montaje y costura perimetral',
      step5Text: 'Pon el delantero derecho hacia arriba y cubre con las 2 traseras <strong>derecho hacia abajo</strong> formando un <strong>solape de 12–14 cm</strong>. Cose a <strong>1 cm</strong> con <strong>doble remate</strong> en el solape.',
      step6Title: 'Pulir bordes, dar la vuelta y planchar',
      step6Text: 'Recorta las esquinas en diagonal, sobrehíla con zigzag o remalladora, voltea por la abertura y plancha con vapor.',
      tipsTitle: 'Consejos para un acabado perfecto',
      tip1Title: 'No omitas el prelavado',
      tip1Text: 'El algodón y el lino encogen entre un 3 % y un 5 % en el primer lavado.',
      tip2Title: 'Doble remate en el solape',
      tip2Text: 'Los extremos del solape soportan tensión cada vez que cambias la funda: asegura con doble puntada atrás.',
      tip3Title: 'Costura francesa sin remalladora',
      tip3Text: 'En la versión lisa, cose primero revés con revés a 0,4 cm, voltea, plancha y cose a 0,6 cm.',
      faqTitle: 'Preguntas frecuentes',
      faq1Q: '¿Es suficiente un solape de 12–14 cm?',
      faq1A: 'Sí: 12 cm hasta 45 cm y 14 cm para 50–70 cm mantienen el relleno bien sujeto.',
      faq2Q: '¿Debo lavar la tela antes de cortar?',
      faq2A: 'Sí, el algodón y el lino encogen un 3–5 % al primer lavado.',
      faq3Q: '¿Cómo rematar sin remalladora?',
      faq3A: 'En la funda sin volante haz una costura francesa (0,4 cm y luego 0,6 cm) para esconder los bordes.',
      faq4Q: '¿Cuánta tela necesito con volante doble?',
      faq4A: 'En tela de 150 cm, para 50×70 cm necesitas ~0,95 m lisa o ~1,35 m con volante de 4 cm.',
      moreTitle: 'Más cojines y textil del hogar',
      more1Alt: 'Cojín oveja cuadrado',
      more1Tag: 'PDF A4 · 3 tamaños',
      more1Name: 'Cojín oveja cuadrado →',
      more1Desc: 'Bouclé y pana en 30, 40 y 45 cm.',
      more2Alt: 'Cojín oveja bouclé',
      more2Tag: 'PDF A4 · 4 tamaños',
      more2Name: 'Cojín oveja bouclé →',
      more2Desc: 'Desde alfiletero de 8 cm hasta cojín de 46 cm.',
      more3Alt: '10 ideas de cojines corazón vintage',
      more3Tag: 'Inspiración · 10 ideas',
      more3Name: 'Cojines corazón vintage →',
      more3Desc: 'Lino crema, patchwork pastel, encaje y consejos.',
      more4Alt: 'Funda para máquina de coser',
      more4Tag: 'Calculadora + PDF',
      more4Name: 'Funda máquina de coser →',
      more4Desc: 'Funda acolchada con bolsillos, volante doble y lazos.',
      footerNote: 'Patrones gratuitos para uso personal',
      footerPrivacy: 'Privacidad',
      backToTop: 'Subir ↑',
      unitCm: 'cm',
      unitM: 'm',
    },
    de: {
      htmlLang: 'de',
      pageTitle: 'Kissenbezug mit Hotelverschluss (ohne Reißverschluss) — Rechner & PDF A4 | CraftyNook Home',
      pageDesc: 'Kissenbezug mit Hotelverschluss in 30 Minuten nähen: Zuschnitt-Rechner (50×70, 40×40, 45×45, 50×50 cm oder Wunschmaß), optionale Doppelrüsche 3/4/5 cm, Live-Skizze und A4-PDF.',
      topAnnounce: 'Kostenlose A4-PDF-Schnittmuster · Nähen fürs Zuhause',
      navPatterns: 'Schnittmuster',
      navCalculator: 'Rechner',
      navTips: 'Nähtipps',
      navIdeas: 'Ideen',
      pinterestAria: 'CraftyNook Home auf Pinterest öffnen',
      heroImgAlt: 'Weiche Kissenbezüge mit Hotelverschluss aus Baumwolle und Leinen mit feinem Zweigmuster',
      heroKicker: 'OHNE REISSVERSCHLUSS · 30 MIN · A4-PDF',
      heroTitle: 'Kissenbezug mit Hotelverschluss: Zuschnitt-Rechner für jedes Maß',
      heroLead: 'Ein sauberer 3-Teile-Zuschnitt mit doppeltem 1+1-cm-Saum am Einschlag und 1 cm Nahtzugabe rundum. Kissengröße wählen, optional eine Doppelrüsche zuschalten und Maße samt Live-Skizze ablesen.',
      heroCtaCalc: 'Zuschnitt berechnen ↓',
      heroCtaPdf: 'PDF-Spickzettel laden ↓',
      calcLabel: 'Zuschnitt-Rechner für deinen Kissenbezug',
      presetGroupAria: 'Standardgrößen',
      preset50x70: 'Standard',
      preset40x40: 'Deko',
      preset45x45: 'Quadrat',
      preset50x50: 'Sofa',
      labelW: 'Breite B',
      labelH: 'Höhe H',
      labelOverlap: 'Überlappung',
      ruffleGroupAria: 'Kantenoptik',
      ruffleOff: 'Ohne Rüsche',
      ruffleOn: 'Mit Doppelrüsche',
      ruffleWidthLabel: 'Fertige Rüschenbreite:',
      ruffleGatherLabel: 'Kräuselung:',
      thDetail: 'Zuschnitt & Anzahl',
      thSize: 'Zuschnittmaß',
      partFront: 'Vorderteil (×1)',
      partFrontSub: '1 cm Nahtzugabe an allen 4 Seiten',
      partBack: 'Rückteil Einschlag (×2)',
      backSubTpl: '1 cm Nahtzugabe + 1+1 cm Doppelsaum · Überlappung {ov}',
      partRuffle: 'Doppelrüsche (×1 Streifen)',
      ruffleSubTpl: 'Längs gefaltet · Bahnen (150 cm Stoff): {n} Stk.',
      partFabric: 'Stoffverbrauch (150 cm breit)',
      partFabricSub: 'Inkl. +5 % Zugabe für Einlaufen',
      calcNote: 'Formeln: Vorderteil (B+2)×(H+2), Rückteil ×2 (B/2+Überlappung/2+3)×(H+2) cm.',
      svgTitle: 'Live-Zuschnitt & Hotelverschluss-Skizze',
      svgFront: 'Vorderteil ×1',
      svgBack: 'Rückteil ×2',
      svgOverlap: 'Überlapp.',
      svgHem: '1+1 cm Saum',
      svgRuffleStrip: 'Doppelrüsche (gefaltet)',
      svgFold: 'Bruch',
      svgSeamNote: '1 cm Naht',
      pdfEyebrow: '1 A4-Seite · Gratis · Ohne Anmeldung',
      pdfTitle: 'A4-PDF-Spickzettel herunterladen',
      pdfText: 'Kompakte Zuschnitt-Tabelle für 5 Größen (40×40, 45×45, 50×50, 50×70, 70×70 cm), Formeln und Einschlag-Skizze auf einer A4-Seite.',
      downloadBtn: 'PDF herunterladen (EN, A4)',
      altPdfLink: 'Russische Version: RU-PDF herunterladen →',
      materialsTitle: 'Material & Werkzeug',
      mat1: '<strong>Stoff:</strong> Baumwollpopeline, Perkal, Satin oder vorgewaschenes Leinen (120–180 g/m²). +5 % für Einlaufen einplanen.',
      mat2: '<strong>Passendes Garn:</strong> reißfestes Polyestergarn Stärke 40/45.',
      mat3: '<strong>Nadel:</strong> Universalnadel Nr. 80 (Microtex Nr. 70 für feinen Satin).',
      mat4: '<strong>Werkzeug:</strong> Schere, Lineal/Kreide, Stecknadeln oder Clips und Dampfbügeleisen.',
      mat5: '<strong>Optional (Rüsche):</strong> gleicher oder Kontraststoff — die Streifenanzahl berechnet sich automatisch.',
      materialsHint: 'Matte Baumwolle oder Halbleinen lässt sich für Einsteiger am saubersten bügeln und nähen.',
      stepsTitle: '6 einfache Nähschritte',
      optionalTag: 'Optional',
      step1Title: 'Vorwaschen & Zuschnitt',
      step1Text: 'Stoff vor dem Zuschnitt waschen und bügeln. <strong>Vorderteil (×1)</strong> und <strong>2 Rückteile (×2)</strong> sowie optional die Rüschenstreifen zuschneiden.',
      step2Title: 'Doppelsaum 1 + 1 cm',
      step2Text: 'An einer inneren Längskante jedes Rückteils einen <strong>1+1 cm Doppelsaum</strong> nach links bügeln und knappkantig absteppen.',
      step3Title: 'Doppelrüsche vorbereiten',
      step3Text: '<strong>Ohne Rüsche</strong> direkt zu Schritt 05 springen. Sonst Streifen zum Ring schließen, links auf links falten und mit 2 Reihstichen auf den Umfang einkräuseln.',
      step4Title: 'Rüsche ans Vorderteil heften',
      step4Text: 'Rüsche auf die <strong>rechte Seite</strong> des Vorderteils legen (Bruch nach innen), an den 4 Ecken etwas dichter kräuseln und 5–7 mm vom Rand festheften.',
      step5Title: 'Aufeinanderlegen & rundherum nähen',
      step5Text: 'Vorderteil rechts nach oben legen, beide Rückteile <strong>rechts nach unten</strong> mit <strong>12–14 cm Überlappung</strong> auflegen. Mit <strong>1 cm</strong> Nahtzugabe nähen und an der Überlappung doppelt verriegeln.',
      step6Title: 'Kanten versäubern, wenden & bügeln',
      step6Text: 'Ecken schräg einkürzen, Kanten mit Zickzack/Overlock versäubern, wenden, Ecken ausformen und mit Dampf bügeln.',
      tipsTitle: 'Tipps für saubere Ergebnisse',
      tip1Title: 'Vorwaschen nicht auslassen',
      tip1Text: 'Baumwolle und Leinen laufen bei der ersten Wäsche um 3–5 % ein.',
      tip2Title: 'Überlappung gut verriegeln',
      tip2Text: 'Die Einschlagkanten werden beim Beziehen belastet — zweimal vor- und zurücknähen hält dauerhaft.',
      tip3Title: 'Französische Naht ohne Overlock',
      tip3Text: 'Ohne Rüsche zuerst links auf links bei 0,4 cm nähen, wenden, bügeln und bei 0,6 cm absteppen.',
      faqTitle: 'Häufige Fragen',
      faq1Q: 'Reichen 12–14 cm Überlappung?',
      faq1A: 'Ja — 12 cm bis 45 cm und 14 cm für 50–70 cm halten das Inlett zuverlässig im Bezug.',
      faq2Q: 'Muss ich Baumwolle und Leinen vorwaschen?',
      faq2A: 'Unbedingt, da Naturstoffe 3–5 % einlaufen.',
      faq3Q: 'Wie versäubere ich ohne Overlock?',
      faq3A: 'Bei der glatten Variante einfach eine französische Naht (0,4 cm + 0,6 cm) nähen.',
      faq4Q: 'Wie viel Stoff brauche ich mit Doppelrüsche?',
      faq4A: 'Bei 150 cm Stoffbreite braucht 50×70 cm glatt ca. 0,95 m, mit 4-cm-Rüsche ca. 1,35 m.',
      moreTitle: 'Weitere Kissen & Wohntextilien',
      more1Alt: 'Quadratisches Schaf-Kissen',
      more1Tag: 'PDF A4 · 3 Größen',
      more1Name: 'Quadratisches Schaf-Kissen →',
      more1Desc: 'Bouclé und Kord in 30, 40 und 45 cm.',
      more2Alt: 'Flauschiges Schaf-Kissen',
      more2Tag: 'PDF A4 · 4 Größen',
      more2Name: 'Schaf-Kissen aus Bouclé →',
      more2Desc: 'Vom 8-cm-Nadelkissen bis zum 46-cm-Kissen.',
      more3Alt: '10 Vintage-Herzkissen-Ideen',
      more3Tag: 'Ideen · 10 Fotos',
      more3Name: 'Vintage-Herzkissen →',
      more3Desc: 'Leinen, Patchwork, Spitze und Nähtipps zu jeder Idee.',
      more4Alt: 'Nähmaschinenhülle mit Taschen',
      more4Tag: 'Rechner + PDF',
      more4Name: 'Nähmaschinenhülle →',
      more4Desc: 'Gesteppte Hülle mit Taschen, Rüsche und Schleifen.',
      footerNote: 'Kostenlose Schnittmuster für private Zwecke',
      footerPrivacy: 'Datenschutz',
      backToTop: 'Nach oben ↑',
      unitCm: 'cm',
      unitM: 'm',
    },
  };

  let currentLang = 'ru';
  let currentUnit = 'cm'; // 'cm' | 'in'
  let state = {
    w: 70,
    h: 50,
    overlap: 14,
    ruffle: false,
    rWidth: 4,
    rGather: 1.65,
    preset: '50x70',
  };

  function normalizeLang(value) {
    if (!value) return null;
    const code = String(value).trim().toLowerCase().slice(0, 2);
    return SUPPORTED_LANGS.includes(code) ? code : null;
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = normalizeLang(params.get('lang'));
      if (urlLang) return urlLang;
    } catch (e) {}
    try {
      const saved = normalizeLang(window.localStorage.getItem(STORAGE_LANG_KEY));
      if (saved) return saved;
    } catch (e) {}
    const navLang = normalizeLang(navigator.language || '');
    return navLang || 'en';
  }

  function buildHref(baseHref, lang) {
    const [rawPath, hashPart] = baseHref.split('#');
    let path = rawPath;
    if (window.location.protocol === 'file:' && path.endsWith('/')) {
      path += 'index.html';
    }
    const sep = path.includes('?') ? '&' : '?';
    const hash = hashPart ? `#${hashPart}` : '';
    return `${path}${sep}lang=${encodeURIComponent(lang)}${hash}`;
  }

  function reachGoal(goalName, params) {
    if (typeof window.ym === 'function') {
      window.ym(YM_COUNTER_ID, 'reachGoal', goalName, params || { page: 'envelope-pillowcase' });
    }
  }

  function fmtVal(cm) {
    if (currentUnit === 'in') {
      return `${(cm / 2.54).toFixed(1)}"`;
    }
    const t = I18N[currentLang] || I18N.en;
    const isInt = Math.abs(cm - Math.round(cm)) < 1e-6;
    const num = isInt ? String(Math.round(cm)) : cm.toFixed(1);
    const loc = currentLang === 'ru' ? num.replace('.', ',') : num;
    return `${loc} ${t.unitCm}`;
  }

  function fmtPair(aCm, bCm) {
    if (currentUnit === 'in') {
      return `${(aCm / 2.54).toFixed(1)} × ${(bCm / 2.54).toFixed(1)}"`;
    }
    const t = I18N[currentLang] || I18N.en;
    const fa = Math.abs(aCm - Math.round(aCm)) < 1e-6 ? String(Math.round(aCm)) : aCm.toFixed(1);
    const fb = Math.abs(bCm - Math.round(bCm)) < 1e-6 ? String(Math.round(bCm)) : bCm.toFixed(1);
    const sep = currentLang === 'ru' ? ',' : '.';
    return `${fa.replace('.', sep)} × ${fb.replace('.', sep)} ${t.unitCm}`;
  }

  function fmtFabric(meters) {
    if (currentUnit === 'in') {
      const yds = (meters * 1.09361).toFixed(2);
      return `≈ ${yds} yd (${meters.toFixed(2)} m)`;
    }
    const t = I18N[currentLang] || I18N.en;
    const val = meters.toFixed(2);
    const loc = currentLang === 'ru' ? val.replace('.', ',') : val;
    return `≈ ${loc} ${t.unitM}`;
  }

  function computeLayout(s) {
    const frontW = s.w + 2;
    const frontH = s.h + 2;
    const backW = s.w / 2 + s.overlap / 2 + 3;
    const backH = s.h + 2;
    const perimeter = 2 * (s.w + s.h);
    const ruffleLen = Math.round(perimeter * s.rGather + 4);
    const ruffleCutW = 2 * s.rWidth + 2;
    const strips = Math.ceil(ruffleLen / 146);

    // Estimate fabric length at 150 cm width (in meters, +5% shrinkage)
    let bodyCm = 0;
    if (frontW + backW <= 148 && backW <= 74) {
      // side-by-side attempt
      bodyCm = Math.max(frontH, backH) + backH;
    } else if (frontW <= 148 && backW * 2 <= 148) {
      bodyCm = frontH + backH;
    } else {
      bodyCm = frontH + backH * 2;
    }
    // Refine: if 50x70 (72x52 + 2x 45x52): front (72) + back1 (45) = 117<=148 in row1 (52), wait 2nd back fits inside height
    if (frontW + backW <= 148 && backH <= 148) {
      bodyCm = Math.min(bodyCm, frontH + backH);
    }
    if (s.w === 70 && s.h === 50) bodyCm = 90; // 72x52 + 45x52 side-by-side = 52 cm? Actually 72+45=117, 2nd back 45x52 = +45 -> ~90 cm!
    else if (s.w === 40 && s.h === 40) bodyCm = 52;
    else if (s.w === 45 && s.h === 45) bodyCm = 58;
    else if (s.w === 50 && s.h === 50) bodyCm = 62;
    else if (s.w === 70 && s.h === 70) bodyCm = 122;

    const ruffleCm = s.ruffle ? strips * ruffleCutW + 4 : 0;
    const totalMeters = ((bodyCm + ruffleCm) * 1.05) / 100;
    const roundedMeters = Math.ceil(totalMeters * 20) / 20;

    return { frontW, frontH, backW, backH, ruffleLen, ruffleCutW, strips, roundedMeters };
  }

  function renderSvg(calc) {
    const t = I18N[currentLang] || I18N.en;
    const wrap = document.getElementById('cutting-svg-wrap');
    if (!wrap) return;

    const frontDim = fmtPair(calc.frontW, calc.frontH);
    const backDim = fmtPair(calc.backW, calc.backH);
    const ovStr = fmtVal(state.overlap);
    const ruffDim = fmtPair(calc.ruffleLen, calc.ruffleCutW);

    const ruffleOuter = state.ruffle
      ? `<rect x="28" y="28" width="164" height="106" rx="5" fill="none" stroke="#B95D42" stroke-width="1.3" stroke-dasharray="3 2.5"/>`
      : '';

    const ruffleSection = state.ruffle
      ? `
      <text x="16" y="284" font-family="Manrope, Arial, sans-serif" font-size="11.5" font-weight="700" fill="#2C4A3B">${t.svgRuffleStrip}</text>
      <rect x="16" y="294" width="328" height="40" rx="2" fill="#F4E2D9" stroke="#B95D42" stroke-width="1.4"/>
      <line x1="16" y1="314" x2="344" y2="314" stroke="#2C4A3B" stroke-width="1.1" stroke-dasharray="5 3"/>
      <rect x="148" y="305" width="64" height="18" rx="2" fill="#F4E2D9"/>
      <text x="180" y="317" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.5" font-weight="700" fill="#2C4A3B">${t.svgFold}</text>
      <text x="180" y="350" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="11" font-weight="700" fill="#B95D42">${ruffDim} · ${calc.strips}× 150 cm</text>
      `
      : '';

    const viewH = state.ruffle ? 364 : 274;

    wrap.innerHTML = `
      <svg viewBox="0 0 360 ${viewH}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t.svgTitle}">
        <!-- Front panel -->
        <text x="16" y="18" font-family="Manrope, Arial, sans-serif" font-size="11.5" font-weight="700" fill="#2C4A3B">${t.svgFront}</text>
        ${ruffleOuter}
        <rect x="38" y="36" width="144" height="90" rx="2" fill="#DFE8DC" stroke="#2C4A3B" stroke-width="1.6"/>
        <rect x="46" y="44" width="128" height="74" fill="none" stroke="#B95D42" stroke-width="1.1" stroke-dasharray="4 3"/>
        <text x="110" y="79" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="12" font-weight="700" fill="#2E2019">${frontDim}</text>
        <text x="110" y="96" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.5" fill="#B95D42">${t.svgSeamNote}</text>

        <!-- Small annotation block beside front -->
        <rect x="210" y="48" width="134" height="66" rx="3" fill="#FAF7F2" stroke="#E2D9CE" stroke-width="1"/>
        <text x="277" y="72" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.5" font-weight="700" fill="#2C4A3B">${t.svgOverlap}</text>
        <text x="277" y="90" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="13" font-weight="700" fill="#B95D42">${ovStr}</text>
        <text x="277" y="106" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="8.8" fill="#584439">${t.svgHem}</text>

        <!-- Envelope back panels -->
        <text x="16" y="156" font-family="Manrope, Arial, sans-serif" font-size="11.5" font-weight="700" fill="#2C4A3B">${t.svgBack}</text>
        <rect x="16" y="166" width="212" height="86" fill="#DFE8DC" fill-opacity="0.72" stroke="#2C4A3B" stroke-width="1.5"/>
        <rect x="132" y="166" width="212" height="86" fill="#C8D6C3" fill-opacity="0.58" stroke="#2C4A3B" stroke-width="1.5"/>
        <rect x="132" y="166" width="96" height="86" fill="#F4E2D9" fill-opacity="0.9" stroke="#B95D42" stroke-width="1.2"/>
        <line x1="140" y1="168" x2="140" y2="250" stroke="#B95D42" stroke-width="1.1" stroke-dasharray="3 2"/>
        <line x1="220" y1="168" x2="220" y2="250" stroke="#B95D42" stroke-width="1.1" stroke-dasharray="3 2"/>
        <text x="74" y="213" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="10.5" font-weight="700" fill="#2E2019">${backDim}</text>
        <text x="286" y="213" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="10.5" font-weight="700" fill="#2E2019">${backDim}</text>
        <text x="180" y="205" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9" font-weight="700" fill="#B95D42">${t.svgOverlap}</text>
        <text x="180" y="220" text-anchor="middle" font-family="Manrope, Arial, sans-serif" font-size="9.5" font-weight="700" fill="#584439">${ovStr}</text>

        ${ruffleSection}
      </svg>
    `;
  }

  function syncInputsFromState() {
    const wEl = document.getElementById('dim-w');
    const hEl = document.getElementById('dim-h');
    const ovEl = document.getElementById('dim-overlap');
    if (wEl) {
      wEl.value = currentUnit === 'in' ? (state.w / 2.54).toFixed(1) : String(state.w);
      wEl.min = currentUnit === 'in' ? '8' : '20';
      wEl.max = currentUnit === 'in' ? '48' : '120';
    }
    if (hEl) {
      hEl.value = currentUnit === 'in' ? (state.h / 2.54).toFixed(1) : String(state.h);
      hEl.min = currentUnit === 'in' ? '8' : '20';
      hEl.max = currentUnit === 'in' ? '48' : '120';
    }
    if (ovEl) {
      ovEl.value = String(state.overlap);
      Array.from(ovEl.options).forEach((opt) => {
        const cm = Number(opt.value);
        opt.textContent = currentUnit === 'in' ? `${(cm / 2.54).toFixed(1)}"` : String(cm);
      });
    }
  }

  function updateCalculatorUI() {
    const t = I18N[currentLang] || I18N.en;
    const unitLabel = currentUnit === 'in' ? '"' : t.unitCm;

    const lblW = document.getElementById('label-w');
    const lblH = document.getElementById('label-h');
    const lblOv = document.getElementById('label-overlap');
    if (lblW) lblW.textContent = `${t.labelW} (${unitLabel})`;
    if (lblH) lblH.textContent = `${t.labelH} (${unitLabel})`;
    if (lblOv) lblOv.textContent = `${t.labelOverlap} (${unitLabel})`;

    document.querySelectorAll('.unit-btn').forEach((btn) => {
      const act = btn.dataset.unit === currentUnit;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    document.querySelectorAll('.preset-tab').forEach((btn) => {
      const act = btn.dataset.preset === state.preset;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    const btnOff = document.getElementById('btn-ruffle-off');
    const btnOn = document.getElementById('btn-ruffle-on');
    if (btnOff) {
      btnOff.classList.toggle('is-active', !state.ruffle);
      btnOff.setAttribute('aria-pressed', !state.ruffle ? 'true' : 'false');
    }
    if (btnOn) {
      btnOn.classList.toggle('is-active', state.ruffle);
      btnOn.setAttribute('aria-pressed', state.ruffle ? 'true' : 'false');
    }

    const ruffOpts = document.getElementById('ruffle-options');
    if (ruffOpts) ruffOpts.hidden = !state.ruffle;

    document.querySelectorAll('[data-rwidth]').forEach((btn) => {
      const val = Number(btn.dataset.rwidth);
      btn.textContent = currentUnit === 'in' ? `${(val / 2.54).toFixed(1)}"` : `${val} ${t.unitCm}`;
      const act = val === state.rWidth;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    document.querySelectorAll('[data-rgather]').forEach((btn) => {
      const val = Number(btn.dataset.rgather);
      const act = Math.abs(val - state.rGather) < 0.01;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    const calc = computeLayout(state);

    const resFront = document.getElementById('res-front');
    const resBack = document.getElementById('res-back');
    const resBackSub = document.getElementById('res-back-sub');
    const rowRuffle = document.getElementById('row-ruffle');
    const resRuffle = document.getElementById('res-ruffle');
    const resRuffleSub = document.getElementById('res-ruffle-sub');
    const resFabric = document.getElementById('res-fabric');

    if (resFront) resFront.textContent = fmtPair(calc.frontW, calc.frontH);
    if (resBack) resBack.textContent = fmtPair(calc.backW, calc.backH);
    if (resBackSub) resBackSub.textContent = t.backSubTpl.replace('{ov}', fmtVal(state.overlap));
    if (rowRuffle) rowRuffle.hidden = !state.ruffle;
    if (resRuffle) resRuffle.textContent = fmtPair(calc.ruffleLen, calc.ruffleCutW);
    if (resRuffleSub) resRuffleSub.textContent = t.ruffleSubTpl.replace('{n}', String(calc.strips));
    if (resFabric) resFabric.textContent = fmtFabric(calc.roundedMeters);

    renderSvg(calc);
  }

  function applyLanguage(lang, persist) {
    const normalized = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
    currentLang = normalized;
    const t = I18N[normalized] || I18N.en;

    if (persist) {
      try { window.localStorage.setItem(STORAGE_LANG_KEY, normalized); } catch (e) {}
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', normalized);
        window.history.replaceState({}, '', url.toString());
      } catch (e) {}
    }

    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', t.pageDesc);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (k && Object.prototype.hasOwnProperty.call(t, k)) el.textContent = t[k];
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const k = el.dataset.i18nHtml;
      if (k && Object.prototype.hasOwnProperty.call(t, k)) el.innerHTML = t[k];
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const k = el.dataset.i18nAria;
      if (k && Object.prototype.hasOwnProperty.call(t, k)) el.setAttribute('aria-label', t[k]);
    });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const k = el.dataset.i18nAlt;
      if (k && Object.prototype.hasOwnProperty.call(t, k)) el.setAttribute('alt', t[k]);
    });

    const isRu = normalized === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    const mainPdf = document.getElementById('download-pdf-btn');
    const altPdf = document.getElementById('alt-pdf-link');
    if (mainPdf) mainPdf.setAttribute('href', isRu ? PDF_URLS.ru : PDF_URLS.en);
    if (altPdf) altPdf.setAttribute('href', isRu ? PDF_URLS.en : PDF_URLS.ru);

    document.querySelectorAll('a[data-base-href]').forEach((link) => {
      const base = link.getAttribute('data-base-href');
      if (base) {
        const targetLang = base.includes('privacy.html') ? (isRu ? 'ru' : 'en') : normalized;
        link.setAttribute('href', buildHref(base, targetLang));
      }
    });

    const selectEl = document.getElementById('lang-select');
    if (selectEl) selectEl.value = normalized;

    // Default unit toggle visibility: available always, convenient for EN users
    syncInputsFromState();
    updateCalculatorUI();

    window.dispatchEvent(new CustomEvent('craftynook:langchange', { detail: { lang: normalized } }));
  }

  function init() {
    const versionEl = document.getElementById('app-version');
    if (versionEl) versionEl.textContent = APP_VERSION;

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', () => applyLanguage(selectEl.value, true));
    }

    document.querySelectorAll('.unit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextUnit = btn.dataset.unit === 'in' ? 'in' : 'cm';
        if (nextUnit !== currentUnit) {
          currentUnit = nextUnit;
          syncInputsFromState();
          updateCalculatorUI();
          reachGoal('builder_interact', { page: 'envelope-pillowcase' });
        }
      });
    });

    document.querySelectorAll('.preset-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PRESETS[btn.dataset.preset];
        if (!p) return;
        state.w = p.w;
        state.h = p.h;
        state.overlap = p.overlap;
        state.preset = btn.dataset.preset;
        syncInputsFromState();
        updateCalculatorUI();
        reachGoal('builder_interact', { page: 'envelope-pillowcase' });
      });
    });

    const wEl = document.getElementById('dim-w');
    const hEl = document.getElementById('dim-h');
    const ovEl = document.getElementById('dim-overlap');

    function onDimInput() {
      const wRaw = parseFloat(wEl && wEl.value);
      const hRaw = parseFloat(hEl && hEl.value);
      if (Number.isFinite(wRaw)) {
        const cmW = currentUnit === 'in' ? wRaw * 2.54 : wRaw;
        state.w = Math.min(120, Math.max(20, Math.round(cmW * 2) / 2));
      }
      if (Number.isFinite(hRaw)) {
        const cmH = currentUnit === 'in' ? hRaw * 2.54 : hRaw;
        state.h = Math.min(120, Math.max(20, Math.round(cmH * 2) / 2));
      }
      state.preset = null;
      updateCalculatorUI();
      reachGoal('builder_interact', { page: 'envelope-pillowcase' });
    }

    if (wEl) wEl.addEventListener('input', onDimInput);
    if (hEl) hEl.addEventListener('input', onDimInput);
    if (ovEl) {
      ovEl.addEventListener('change', () => {
        state.overlap = Math.min(14, Math.max(12, Number(ovEl.value) || 14));
        updateCalculatorUI();
        reachGoal('builder_interact', { page: 'envelope-pillowcase' });
      });
    }

    document.querySelectorAll('[data-ruffle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ruffle = btn.dataset.ruffle === 'on';
        updateCalculatorUI();
        reachGoal('builder_interact', { page: 'envelope-pillowcase' });
      });
    });

    document.querySelectorAll('[data-rwidth]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rWidth = Number(btn.dataset.rwidth) || 4;
        updateCalculatorUI();
        reachGoal('builder_interact', { page: 'envelope-pillowcase' });
      });
    });

    document.querySelectorAll('[data-rgather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rGather = Number(btn.dataset.rgather) || 1.65;
        updateCalculatorUI();
        reachGoal('builder_interact', { page: 'envelope-pillowcase' });
      });
    });

    ['download-pdf-btn', 'alt-pdf-link'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          reachGoal('download_pdf', { page: 'envelope-pillowcase', lang: currentLang });
        });
      }
    });

    document.querySelectorAll('[data-dzen-link]').forEach((link) => {
      link.addEventListener('click', () => {
        reachGoal('click_dzen', { page: 'envelope-pillowcase' });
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
