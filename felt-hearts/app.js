/* ==========================================================================
   Парные сердечки из фетра — бесплатная выкройка PDF A4 (CraftyNook Home)
   Переключение языков RU | EN, передача ?lang=, Дзен (RU only) и Яндекс.Метрика
   Версия: v1.1.17
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.1.17';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'es', 'de'];
  const DZEN_CHANNEL_URL = 'https://dzen.ru/id/6b1dd7db43a3a02f49623752';

  const I18N = {
    ru: {
      htmlLang: 'ru',
      ogLocale: 'ru_RU',
      pageTitle:
        'Парные сердечки из фетра: бесплатная выкройка PDF (1 лист A4) и мастер-класс за 20 минут | CraftyNook Home',
      pageDescription:
        'Скачайте бесплатную выкройку парных сердечек из фетра в формате PDF A4 (масштаб 1:1, 1 лист без склейки). Простой пошаговый мастер-класс, как сшить милую валентинку, брелок или подвеску вручную за 20 минут.',
      ogTitle:
        'Парные сердечки из фетра: бесплатная выкройка PDF (1 лист A4) и мастер-класс за 20 минут',
      ogDescription:
        'Скачайте бесплатную выкройку парных сердечек из фетра в формате PDF A4 (масштаб 1:1, 1 лист без склейки). Простой пошаговый мастер-класс, как сшить милую валентинку, брелок или подвеску вручную за 20 минут.',
      twitterTitle:
        'Парные сердечки из фетра: бесплатная выкройка PDF (1 лист A4) | CraftyNook Home',
      twitterDescription:
        'Бесплатная PDF-выкройка A4 в масштабе 1:1 и пошаговый мастер-класс: сшейте милую валентинку, брелок или подвеску вручную за 20 минут.',

      brandSub: 'Выкройки и шитьё',
      navCatalog: '← Все выкройки',
      navMaterials: 'Материалы',
      navPdf: 'Выкройка PDF',
      navSteps: 'Пошив',
      navFaq: 'FAQ',

      heroBack: '← Все выкройки CraftyNook Home',
      heroKicker: 'Бесплатная PDF-выкройка · 1 лист A4',
      heroTitle:
        'Парные сердечки из фетра: бесплатная выкройка PDF (1 лист A4) за 20 минут',
      heroLead:
        'Два уютных сердечка, которые держатся за ручки — идеальная валентинка, подарок на 14 февраля или милая подвеска, которая шьётся вручную без швейной машинки за один вечер. Выкройка помещается на одном листе A4 без склейки.',
      badge1: '1 лист A4 без склейки',
      badge2: 'Шьётся вручную за 20 минут',
      badge3: 'Валентинка / брелок / подвеска',
      heroCtaPdf: '↓ Скачать выкройку PDF',
      heroCtaSteps: 'Пошаговый мастер-класс',
      heroImgAlt:
        'Парные сердечки из пыльно-розового и молочного фетра, которые держатся за ручки, с бантиком в горошек',
      heroCaption: 'Парные сердечки из фетра (~9,5 см и ~7,5 см)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Универсальный шаблон',
      ideasTitle: '4 идеи, что сделать по этой выкройке',
      ideasDesc:
        'Одна выкройка легко превращается в четыре тёплых подарка — от парной подвески до декора букета.',
      idea1Title: 'Подвеска-валентинка',
      idea1Text:
        'Вложите сверху петельку из фетра, атласной ленты или джутовой бечёвки — получится милый декор для комнаты или ручки двери.',
      idea2Title: 'Парные брелоки для двоих',
      idea2Text:
        'Сшейте два сердечка по отдельности без соединения и добавьте металлические карабины — получатся парные брелоки на ключи или рюкзак.',
      idea3Title: 'Магнит на холодильник',
      idea3Text:
        'Спрячьте небольшой плоский магнит внутри при набивке или приклейте его на заднюю стенку большого сердца.',
      idea4Title: 'Декор для подарка или букета',
      idea4Text:
        'Привяжите сердечки к ленте подарочной коробки или вложите в букет цветов вместо обычной открытки.',

      materialsKicker: 'Подготовка',
      materialsTitle: 'Что понадобится для пошива',
      materialsDesc:
        'Минимум материалов — подойдут даже небольшие обрезки фетра, оставшиеся от других проектов.',
      feltRecHtml:
        '<strong>Рекомендация по материалу:</strong> лучше всего брать <strong>жёсткий корейский или испанский фетр толщиной 1–1,2 мм</strong>. Он отлично держит форму сердечек, не вытягивается под швом и не скатывается со временем.',
      mat1: 'Пыльно-розовый и молочный фетр 1–1,2 мм',
      mat2: 'Нитки мулине в тон фетра + коричневое/чёрное мулине для улыбок',
      mat3: '4 чёрные бусины или полубусины 5–6 мм для глаз',
      mat4: 'Немного холлофайбера или синтепуха для мягкого объёма',
      mat5: 'Розовая лента в горошек для бантика (или кусочек фетра по выкройке)',
      mat6: 'Кусочек молочного фетра, лента или шнурок для петельки',
      mat7: 'Сухие румяна для щёчек (по желанию)',
      mat8: 'Острые ножницы, тонкая игла и исчезающий маркер',
      swatchTitle: 'Палитра фетра и декора',
      sw1: 'Пыльно-розовый фетр',
      sw2: 'Молочный фетр',
      sw3: 'Чёрные бусины 5–6 мм',
      sw4: 'Розовая лента в горошек',

      pdfKicker: 'Бесплатная выкройка · 1 лист A4',
      pdfTitle: 'Детали выкройки и как правильно распечатать PDF',
      pdfDesc:
        'Все элементы размещены в натуральную величину 1:1 на одном листе A4 — ничего не нужно склеивать.',
      piecesHeading: 'Детали на листе A4',
      piece1:
        '<span><strong>Большое сердце</strong> — 2 дет. (пыльно-розовый фетр, ~9,5 × 8,5 см)</span>',
      piece2:
        '<span><strong>Маленькое сердце</strong> — 2 дет. (молочный фетр, ~7,5 × 6,5 см)</span>',
      piece3:
        '<span><strong>Ручки</strong> — 2 дет.: 1 розовая, 1 молочная (~2,5 × 1 см)</span>',
      piece4:
        '<span><strong>Бантик</strong> — 1 дет. (~2,5 × 1,2 см или из ленты)</span>',
      piece5:
        '<span><strong>Глазки</strong> — ориентир: 2 пары кружочков диаметром 6 мм</span>',
      printHeading: 'Настройка печати 1:1',
      printQuoteHtml:
        'В окне печати обязательно выберите <strong>«Реальный размер» (100% / Actual Size)</strong> и отключите масштабирование «По размеру страницы». После печати измерьте линейкой <strong>контрольный квадрат 5×5 см</strong> — он должен точно совпасть.',
      pdfPill1: 'Формат A4 · 1 лист',
      pdfPill2: 'Масштаб 1:1',
      pdfPill3: 'Без припусков',
      pdfPill4: 'Контроль 5×5 см',
      downloadBtn: '↓ Скачать выкройку PDF (A4, 1 лист)',
      printHelpLead: 'Нужна подсказка по настройкам принтера?',
      printHelpLink: 'Шпаргалка по печати PDF A4 →',
      noPrinterSummary: 'Нет принтера дома? 3 простых способа перевести выкройку',
      noPrinterItem1: '<strong>Обвести с экрана ноутбука или планшета:</strong> откройте PDF, приложите линейку к экрану и настройте масштаб так, чтобы контрольный квадрат 5×5 см стал ровно 5 см. Включите максимальную яркость, приложите кальку или тонкий лист бумаги и мягко обведите контуры карандашом без нажима.',
      noPrinterItem2: '<strong>Начертить по размерам:</strong> простые прямоугольные и мелкие детали легко перенести по линейке на лист в клеточку (2 клетки = 1 см).',
      noPrinterItem3: '<strong>Распечатать в копицентре:</strong> сохраните PDF на телефон — большинство выкроек игрушек занимают всего 1–2 листа A4.',

      stepsKicker: 'Мастер-класс · 6 простых шагов',
      stepsTitle: 'Пошаговая инструкция пошива',
      stepsDesc:
        'Подробный порядок работы, с которым легко справится даже начинающий — без швейной машинки.',
      stepsNoticeHtml:
        '<strong>Важно перед началом:</strong> для фетра припуски на швы не нужны — детали вырезаются строго по контуру выкройки и сшиваются вручную по лицевой стороне.',
      step1Title: 'Раскроите детали',
      step1Text:
        'Переведите контуры выкройки на фетр исчезающим маркером и вырежьте детали строго по линии без припусков: по 2 половинки каждого сердца и 2 гладкие ручки-капсулы.',
      step2Title: 'Оформите мордочки на передних половинках',
      step2Text:
        'Пришейте чёрные глазки-бусины (или полубусины) на переднюю половинку каждого сердца, вышейте улыбки коричневым или чёрным мулине в 2 сложения и слегка подрумяньте щёчки на молочном сердечке.',
      step3Title: 'Добавьте розовый бантик',
      step3Text:
        'Завяжите аккуратный бантик из розовой ленты в горошек (или сшейте деталь бантика из фетра) и пришейте его в верхнем правом углу молочного сердечка.',
      step4Title: 'Сшейте и набейте каждое сердечко отдельно',
      step4Text:
        'Сложите переднюю и заднюю половинки изнанкой друг к другу и сшейте обмёточным швом по краю (мулине в 2 сложения), вложив сверху петельку для подвешивания (в большое сердце или между двумя сердцами). Через отверстие 2–3 см неплотно набейте холлофайбером и зашейте до конца.',
      step5Title: 'Соедините сердечки вместе',
      step5Text:
        'Приложите готовые сердечки бочками друг к другу под лёгким уютным наклоном и аккуратно скрепите их между собой несколькими потайными стежками.',
      step6Title: 'Пришейте ручки',
      step6Text:
        'Приложите розовую и молочную ручки-капсулы по центру и закрепите их мелкими стежками так, чтобы сердечки мягко обнимали друг друга внахлёст. Готово!',

      tipsKicker: 'Секреты аккуратной работы',
      tipsTitle: '3 совета мастера для идеального результата',
      tip1Badge: 'Совет 1',
      tip1Title: 'Прячьте узелки между слоями',
      tip1Text:
        'Вводите иглу с изнанки первого слоя и в конце выводите нить внутрь набивки перед тем, как обрезать — лицевая и обратная стороны сердечек останутся идеально чистыми.',
      tip2Badge: 'Совет 2',
      tip2Title: 'Не набивайте слишком туго',
      tip2Text:
        'Лёгкая, воздушная набивка холлофайбером сохранит чёткую выемку сверху сердечек и не даст стежкам обмёточного шва растянуть край фетра.',
      tip3Badge: 'Совет 3',
      tip3Title: 'Наносите румяна сухой ватной палочкой',
      tip3Text:
        'Наберите совсем немного сухих румян или пастели на сухую ватную палочку, снимите излишек о салфетку и мягко растушуйте щёчки круговыми движениями.',

      faqKicker: 'Полезно знать',
      faqTitle: 'Частые вопросы',
      faq1Q: 'Подойдёт ли мягкий фетр вместо жёсткого?',
      faq1A:
        'Да, мягкий фетр тоже подойдёт. Чтобы контур сердечек оставался ровным и не растягивался, набивайте их не слишком плотно и делайте обмёточные стежки по краю чуть чаще — с шагом 2–3 мм.',
      faq2Q: 'Чем заменить бусины, если игрушка для малышей?',
      faq2A:
        'Для детской игрушки или подвески на кроватку безопаснее вышить глазки чёрными нитками мулине (французскими узелками или гладью) либо вырезать маленькие кружочки 6 мм из чёрного фетра по ориентиру на выкройке и пришить их.',
      faq3Q: 'Сколько времени занимает пошив?',
      faq3A:
        'Около 20 минут на всю пару сердечек, если детали уже вырезаны, или около 25–30 минут вместе с раскроем по распечатанной выкройке.',

      morePatternsTitle: 'Другие бесплатные выкройки',
      more1Tag: 'PDF A4 · 1 лист',
      more1Name: 'Овечка из фетра — символ 2027 года →',
      more1Desc:
        'Милая плоская овечка ~10–11 см с бантиком: шьётся вручную за 20–30 минут на 1 листе A4.',
      more2Tag: 'PDF A4 · 4 размера',
      more2Name: 'Овечка-подушка и игольница из букле и фетра →',
      more2Desc:
        'Фигурная пушистая овечка в 4 размерах — от миниатюрной игольницы 8 см до большой подушки 46 см.',
      more3Tag: 'PDF A4 · 3 размера',
      more3Name: 'Квадратная подушка-овечка из букле и вельвета →',
      more3Desc:
        'Уютная интерьерная подушка 30, 40 или 45 см (12", 16", 18") с накладной мордочкой из вельвета.',

      footerPrivacy: 'Политика конфиденциальности',
      footerNote: 'Бесплатные выкройки для личного творчества',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Открыть профиль CraftyNook Home в Pinterest',
      backToTop: 'Наверх ↑'
    },

    en: {
      htmlLang: 'en',
      ogLocale: 'en_US',
      pageTitle:
        'Felt Hearts Holding Hands — Free Printable PDF Pattern (1 A4 Sheet) & 20-Min Tutorial | CraftyNook Home',
      pageDescription:
        'Download the free 1:1 scale A4 PDF pattern for felt hearts holding hands (1 sheet, no taping). Easy step-by-step hand-sewing tutorial to make a sweet Valentine ornament, keychain, or gift topper in 20 minutes.',
      ogTitle:
        'Felt Hearts Holding Hands — Free Printable PDF Pattern, 1 A4 Sheet',
      ogDescription:
        'Free 1:1 scale printable A4 PDF pattern for adorable felt hearts holding hands. Hand-sew a Valentine ornament, keychain, or magnet in 20 minutes without a sewing machine.',
      twitterTitle:
        'Felt Hearts Holding Hands — Free Printable PDF Pattern (1 A4 Sheet) | CraftyNook Home',
      twitterDescription:
        'Download the 1:1 scale A4 PDF pattern and follow the 20-minute hand-sewing tutorial for felt hearts holding hands.',

      brandSub: 'Patterns & Cozy Sewing',
      navCatalog: '← All Patterns',
      navMaterials: 'Materials',
      navPdf: 'PDF Pattern',
      navSteps: 'Tutorial',
      navFaq: 'FAQ',

      heroBack: '← All CraftyNook Home Patterns',
      heroKicker: 'Free Printable PDF · 1 A4 Sheet',
      heroTitle:
        'Felt Hearts Holding Hands — Free Printable PDF Pattern (1 A4 Sheet)',
      heroLead:
        'Two cozy felt hearts holding hands make a sweet Valentine gift, keepsake ornament, or bag charm that you can hand-sew in one evening without a sewing machine. All templates fit on a single A4 page with no taping required.',
      badge1: '1 A4 sheet · no taping',
      badge2: 'Hand-sewn in 20 minutes',
      badge3: 'Ornament / keychain / gift',
      heroCtaPdf: '↓ Download PDF Pattern',
      heroCtaSteps: 'Step-by-Step Tutorial',
      heroImgAlt:
        'Dusty pink and cream felt hearts holding hands with a polka-dot ribbon bow hanging on a wooden peg',
      heroCaption: 'Finished felt hearts (~9.5 cm & ~7.5 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Versatile Template',
      ideasTitle: '4 Ways to Use This Pattern',
      ideasDesc:
        'One simple template turns into four thoughtful handmade gifts — just pick the finishing touch you like.',
      idea1Title: 'Hanging Valentine Ornament',
      idea1Text:
        'Tuck a felt loop, satin ribbon, or jute twine into the top seam to create a charming wall, doorknob, or gift-bag hanger.',
      idea2Title: 'Matching Couple Keychains',
      idea2Text:
        'Sew the two hearts separately instead of joining them and add metal keyrings for a sweet his-and-hers keychain set.',
      idea3Title: 'Fridge Magnet',
      idea3Text:
        'Hide a small flat magnet inside while stuffing the larger heart, or glue one neatly to the back.',
      idea4Title: 'Gift Box or Bouquet Topper',
      idea4Text:
        'Tie the holding-hands hearts onto a gift box ribbon or tuck them into a flower bouquet instead of a paper card.',

      materialsKicker: 'Prep & Supplies',
      materialsTitle: 'What You Will Need',
      materialsDesc:
        'A minimal supply list — small felt scraps left over from other projects work wonderfully here.',
      feltRecHtml:
        '<strong>Material tip:</strong> choose <strong>stiff Korean or Spanish craft felt (1–1.2 mm thick)</strong>. It holds the crisp heart curves cleanly, resists stretching under stitches, and stays fuzz-free.',
      mat1: 'Dusty pink and cream felt, 1–1.2 mm thick',
      mat2: 'Matching embroidery floss + brown or black floss for the smiles',
      mat3: '4 black beads or half-pearls (5–6 mm) for the eyes',
      mat4: 'A small handful of polyfill stuffing for gentle volume',
      mat5: 'Pink polka-dot ribbon for the bow (or felt using the bow template)',
      mat6: 'A strip of cream felt, ribbon, or twine for the hanging loop',
      mat7: 'Dry powder blush for rosy cheeks (optional)',
      mat8: 'Sharp scissors, a fine sewing needle, and a disappearing fabric pen',
      swatchTitle: 'Felt & Trim Palette',
      sw1: 'Dusty pink felt',
      sw2: 'Cream felt',
      sw3: 'Black beads (5–6 mm)',
      sw4: 'Pink polka-dot ribbon',

      pdfKicker: 'Free Pattern · 1 A4 Sheet',
      pdfTitle: 'Pattern Pieces & 1:1 Printing Guide',
      pdfDesc:
        'Every piece is arranged at true 1:1 scale on a single A4 page — no assembly or taping needed.',
      piecesHeading: 'Pieces on the A4 Sheet',
      piece1:
        '<span><strong>Large Heart</strong> — cut 2 (dusty pink felt, ~9.5 × 8.5 cm)</span>',
      piece2:
        '<span><strong>Small Heart</strong> — cut 2 (cream felt, ~7.5 × 6.5 cm)</span>',
      piece3:
        '<span><strong>Arms</strong> — cut 2: 1 pink, 1 cream (~2.5 × 1 cm)</span>',
      piece4:
        '<span><strong>Bow</strong> — cut 1 (~2.5 × 1.2 cm or tie from ribbon)</span>',
      piece5:
        '<span><strong>Eyes</strong> — size guide: 2 pairs of 6 mm circles</span>',
      printHeading: '1:1 Print Settings',
      printQuoteHtml:
        'In your print dialog, select <strong>Actual Size (100%)</strong> and turn off "Fit to Page". After printing, measure the <strong>5×5 cm test square</strong> with a ruler to confirm exact 1:1 scale.',
      pdfPill1: 'A4 · 1 Sheet',
      pdfPill2: 'True 1:1 Scale',
      pdfPill3: 'No Seam Allowance',
      pdfPill4: '5×5 cm Test Square',
      downloadBtn: '↓ Download PDF Pattern (A4, 1 Sheet)',
      printHelpLead: 'Need help with printer settings?',
      printHelpLink: 'A4 PDF Printing Cheat Sheet →',
      noPrinterSummary: 'No printer at home? 3 easy ways to trace this pattern',
      noPrinterItem1: '<strong>Trace from a laptop or tablet screen:</strong> open the PDF, hold a ruler to the screen, and zoom until the 5×5 cm / 2×2" test square measures exact size. Turn brightness to max, lay tracing paper or thin printer paper over the screen, and lightly trace the lines with a pencil without pressing hard.',
      noPrinterItem2: '<strong>Draft by measurements:</strong> simple rectangular and small pieces are easy to draw with a ruler on graph paper (2 squares = 1 cm or 1/4" grid paper).',
      noPrinterItem3: '<strong>Print at a copy shop:</strong> save the PDF to your phone — most toy patterns take just 1–2 sheets of A4/Letter paper.',

      stepsKicker: 'Tutorial · 6 Easy Steps',
      stepsTitle: 'Step-by-Step Sewing Instructions',
      stepsDesc:
        'Beginner-friendly hand sewing from start to finish — no sewing machine required.',
      stepsNoticeHtml:
        '<strong>Before you start:</strong> felt does not need seam allowances — cut every piece right along the pattern outline and hand-stitch from the right side.',
      step1Title: 'Cut out the felt pieces',
      step1Text:
        'Trace the templates onto felt with a disappearing marker and cut right on the line without seam allowances: 2 halves for each heart and 2 smooth capsule arms.',
      step2Title: 'Embroider the faces on the front halves',
      step2Text:
        'Sew the black eye beads onto the front piece of each heart, stitch small curved smiles with 2 strands of brown or black floss, and lightly brush blush onto the cream heart cheeks.',
      step3Title: 'Attach the pink bow',
      step3Text:
        'Tie a neat bow from pink polka-dot ribbon (or cut and stitch the felt bow template) and tack it onto the upper right corner of the cream heart.',
      step4Title: 'Stitch and stuff each heart separately',
      step4Text:
        'Place front and back pieces wrong sides together and blanket-stitch around the edge with 2 strands of matching floss, tucking the hanging loop into the top seam. Leave a 2–3 cm opening, stuff lightly with polyfill, and stitch closed.',
      step5Title: 'Join the two hearts together',
      step5Text:
        'Position the finished hearts side by side at a cozy tilt and secure them together with a few hidden ladder stitches.',
      step6Title: 'Sew on the holding hands',
      step6Text:
        'Place the pink and cream arm capsules across the center and stitch them down with small neat stitches so the hearts gently overlap and hold hands. All done!',

      tipsKicker: 'Pro Tips',
      tipsTitle: '3 Craft Tips for a Neat Finish',
      tip1Badge: 'Tip 1',
      tip1Title: 'Hide knots between the felt layers',
      tip1Text:
        'Start your thread from the inside of the first layer and bury the ending knot inside the stuffing before snipping — both front and back stay spotless.',
      tip2Badge: 'Tip 2',
      tip2Title: 'Keep the stuffing light',
      tip2Text:
        'Soft, airy stuffing preserves the crisp heart cleft at the top and prevents blanket stitches from pulling or distorting the felt edge.',
      tip3Badge: 'Tip 3',
      tip3Title: 'Apply blush with a dry cotton swab',
      tip3Text:
        'Pick up a tiny amount of dry powder blush on a cotton swab, dab off the excess on a tissue, and blend in soft circular motions.',

      faqKicker: 'Good to Know',
      faqTitle: 'Frequently Asked Questions',
      faq1Q: 'Can I use soft felt instead of stiff felt?',
      faq1A:
        'Yes, soft felt works too. To keep the heart outline crisp and prevent stretching, stuff lightly and space your blanket stitches slightly closer together (2–3 mm apart).',
      faq2Q: 'What can I use instead of beads for baby-safe toys?',
      faq2A:
        'If you are making this for a baby or toddler, embroider the eyes with French knots or satin stitch using black floss, or sew on tiny 6 mm circles cut from black felt using the pattern guide.',
      faq3Q: 'How long does it take to sew?',
      faq3A:
        'About 20 minutes once the pieces are cut, or around 25–30 minutes total including printing and cutting out the felt.',

      morePatternsTitle: 'More Free Patterns',
      more1Tag: 'PDF A4 · 1 Sheet',
      more1Name: 'Felt Sheep Ornament — 2027 Symbol →',
      more1Desc:
        'Cute flat felt sheep (~10–11 cm) with a bow: hand-sewn in 20–30 minutes from a single A4 sheet.',
      more2Tag: 'PDF A4 · 4 Sizes',
      more2Name: 'Sheep Pillow & Pincushion (Bouclé & Felt) →',
      more2Desc:
        'Shaped fluffy sheep in 4 sizes — from an 8 cm pincushion up to a 46 cm pillow.',
      more3Tag: 'PDF A4 · 3 Sizes',
      more3Name: 'Square Sheep Pillow from Bouclé & Corduroy →',
      more3Desc:
        'Cozy 30, 40, or 45 cm (12", 16", 18") square pillow with a textured corduroy sheep face.',

      footerPrivacy: 'Privacy Policy',
      footerNote: 'Free patterns for personal handmade crafting',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Open CraftyNook Home on Pinterest',
      backToTop: 'Back to top ↑'
    },

    fr: {
      htmlLang: 'fr',
      ogLocale: 'fr_FR',
      pageTitle:
        'Cœurs en feutrine main dans la main — Patron PDF gratuit (1 feuille A4) | CraftyNook Home',
      pageDescription:
        'Téléchargez le patron PDF A4 gratuit des cœurs en feutrine qui se tiennent la main (échelle 1:1, 1 seule feuille sans assemblage). Tutoriel couture main en 20 minutes.',
      ogTitle:
        'Cœurs en feutrine main dans la main — Patron PDF gratuit, 1 page A4',
      ogDescription:
        'Patron PDF A4 à l’échelle 1:1 pour coudre à la main en 20 minutes deux adorables cœurs en feutrine sans machine à coudre.',
      twitterTitle:
        'Cœurs en feutrine main dans la main — Patron PDF A4 gratuit | CraftyNook Home',
      twitterDescription:
        'Téléchargez le patron PDF A4 1:1 et réalisez deux cœurs en feutrine en 20 minutes.',

      brandSub: 'Patrons & Couture cosy',
      navCatalog: '← Tous les patrons',
      navMaterials: 'Matériel',
      navPdf: 'Patron PDF',
      navSteps: 'Tutoriel',
      navFaq: 'FAQ',

      heroBack: '← Tous les patrons CraftyNook Home',
      heroKicker: 'PDF gratuit · 1 feuille A4',
      heroTitle:
        'Cœurs en feutrine main dans la main — Patron PDF gratuit (1 page A4)',
      heroLead:
        'Deux jolis cœurs en feutrine qui se tiennent la main forment un cadeau romantique, un porte-clés ou une suspension cousue à la main en une soirée sans machine à coudre. Tout tient sur 1 seule feuille A4 sans collage.',
      badge1: '1 feuille A4 · sans collage',
      badge2: 'Cousu main en 20 minutes',
      badge3: 'Suspension / porte-clés / cadeau',
      heroCtaPdf: '↓ Télécharger le patron PDF',
      heroCtaSteps: 'Tutoriel pas à pas',
      heroImgAlt:
        'Deux cœurs en feutrine rose poudré et crème se tenant la main avec un nœud à pois',
      heroCaption: 'Cœurs en feutrine finis (~9,5 cm & ~7,5 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Modèle polyvalent',
      ideasTitle: '4 idées à réaliser avec ce patron',
      ideasDesc:
        'Un seul gabarit simple se transforme en quatre attentions faites main selon la finition.',
      idea1Title: 'Suspension Saint-Valentin',
      idea1Text:
        'Glissez une boucle de feutrine, de ruban satin ou de ficelle de jute dans la couture supérieure.',
      idea2Title: 'Porte-clés assortis pour deux',
      idea2Text:
        'Cousez chaque cœur séparément sans les assembler et ajoutez deux anneaux porte-clés.',
      idea3Title: 'Aimant de frigo',
      idea3Text:
        'Cachez un petit aimant plat à l’intérieur lors du rembourrage ou collez-le au dos du grand cœur.',
      idea4Title: 'Décor de paquet cadeau ou bouquet',
      idea4Text:
        'Attachez les cœurs au ruban d’une boîte cadeau ou glissez-les dans un bouquet de fleurs.',

      materialsKicker: 'Préparation',
      materialsTitle: 'Matériel nécessaire',
      materialsDesc:
        'Un minimum de fournitures — de petites chutes de feutrine suffisent amplement.',
      feltRecHtml:
        '<strong>Conseil matière :</strong> choisissez de la <strong>feutrine rigide coréenne ou espagnole (1–1,2 mm)</strong>. Elle garde bien la forme des cœurs, ne s’étire pas et ne bouloche pas.',
      mat1: 'Feutrine rose poudré et crème, 1–1,2 mm',
      mat2: 'Fil à broder assorti + fil marron ou noir pour les sourires',
      mat3: '4 perles noires ou demi-perles (5–6 mm) pour les yeux',
      mat4: 'Un peu de ouate de rembourrage pour un volume doux',
      mat5: 'Ruban rose à pois pour le nœud (ou feutrine selon le gabarit)',
      mat6: 'Une bandelette de feutrine crème, ruban ou cordon pour suspendre',
      mat7: 'Fard à joues sec pour rosir les joues (facultatif)',
      mat8: 'Ciseaux fins, aiguille fine et stylo textile effaçable',
      swatchTitle: 'Palette feutrine & ruban',
      sw1: 'Feutrine rose poudré',
      sw2: 'Feutrine crème',
      sw3: 'Perles noires (5–6 mm)',
      sw4: 'Ruban rose à pois',

      pdfKicker: 'Patron gratuit · 1 feuille A4',
      pdfTitle: 'Pièces du patron & guide d’impression 1:1',
      pdfDesc:
        'Toutes les pièces sont placées à l’échelle réelle 1:1 sur une seule page A4 — rien à assembler.',
      piecesHeading: 'Pièces sur la feuille A4',
      piece1:
        '<span><strong>Grand cœur</strong> — 2 pièces (feutrine rose poudré, ~9,5 × 8,5 cm)</span>',
      piece2:
        '<span><strong>Petit cœur</strong> — 2 pièces (feutrine crème, ~7,5 × 6,5 cm)</span>',
      piece3:
        '<span><strong>Bras</strong> — 2 pièces : 1 rose, 1 crème (~2,5 × 1 cm)</span>',
      piece4:
        '<span><strong>Nœud</strong> — 1 pièce (~2,5 × 1,2 cm ou en ruban)</span>',
      piece5:
        '<span><strong>Yeux</strong> — repère : 2 paires de cercles Ø 6 mm</span>',
      printHeading: 'Réglages d’impression 1:1',
      printQuoteHtml:
        'Sélectionnez <strong>« Taille réelle » (100%)</strong> et désactivez « Ajuster à la page ». Vérifiez ensuite le <strong>carré de contrôle 5×5 cm</strong> à la règle.',
      pdfPill1: 'A4 · 1 feuille',
      pdfPill2: 'Échelle 1:1',
      pdfPill3: 'Sans marges',
      pdfPill4: 'Carré 5×5 cm',
      downloadBtn: '↓ Télécharger le patron PDF (A4, 1 page)',
      printHelpLead: 'Besoin d’aide pour imprimer ?',
      printHelpLink: 'Guide d’impression PDF A4 →',
      noPrinterSummary: 'Pas d’imprimante à la maison ? 3 façons simples de décalquer le patron',
      noPrinterItem1: '<strong>Décalquer sur l’écran d’un ordinateur ou d’une tablette :</strong> ouvrez le PDF, placez une règle sur l’écran et réglez le zoom jusqu’à ce que le carré témoin 5×5 cm mesure exactement 5 cm. Mettez la luminosité au maximum, posez du papier calque ou une feuille fine et tracez légèrement au crayon sans appuyer.',
      noPrinterItem2: '<strong>Tracer aux dimensions :</strong> les pièces simples ou petites se reportent facilement à la règle sur du papier quadrillé (2 carreaux = 1 cm).',
      noPrinterItem3: '<strong>Imprimer en boutique de reprographie :</strong> enregistrez le PDF sur votre téléphone — la plupart des patrons de peluches tiennent sur 1 à 2 feuilles A4.',

      stepsKicker: 'Tutoriel · 6 étapes faciles',
      stepsTitle: 'Instructions de couture pas à pas',
      stepsDesc:
        'Couture à la main accessible aux débutants — aucune machine requise.',
      stepsNoticeHtml:
        '<strong>Avant de commencer :</strong> la feutrine n’a pas besoin de marges de couture — coupez exactement sur le trait et cousez sur l’endroit.',
      step1Title: 'Découpez les pièces de feutrine',
      step1Text:
        'Tracez les contours et coupez juste sur le trait sans marge : 2 faces par cœur et 2 bras capsules lisses.',
      step2Title: 'Réalisez les visages sur les faces avant',
      step2Text:
        'Cousez les perles noires pour les yeux, brodez les sourires avec 2 brins de fil marron ou noir et rosissez légèrement les joues du cœur crème.',
      step3Title: 'Fixez le nœud rose',
      step3Text:
        'Nouez un petit nœud en ruban rose à pois (ou cousez le nœud en feutrine) dans le coin supérieur droit du cœur crème.',
      step4Title: 'Cousez et rembourrez chaque cœur séparément',
      step4Text:
        'Assemblez avant et arrière envers contre envers au point de feston (2 brins assortis), en glissant la boucle d’attache en haut. Laissez 2–3 cm, rembourrez légèrement et fermez.',
      step5Title: 'Réunissez les deux cœurs',
      step5Text:
        'Placez les cœurs côte à côte légèrement inclinés et fixez-les ensemble par quelques points cachés.',
      step6Title: 'Cousez les bras qui s’enlacent',
      step6Text:
        'Disposez les bras rose et crème au centre en léger chevauchement et fixez-les à petits points soignés. C’est terminé !',

      tipsKicker: 'Astuces',
      tipsTitle: '3 conseils pour une finition soignée',
      tip1Badge: 'Astuce 1',
      tip1Title: 'Cachez les nœuds entre les couches',
      tip1Text:
        'Démarrez par l’envers de la première couche et rentrez le fil final dans le rembourrage pour un dos parfait.',
      tip2Badge: 'Astuce 2',
      tip2Title: 'Ne tassez pas trop la ouate',
      tip2Text:
        'Un rembourrage léger garde le creux du cœur bien dessiné et évite de tirer sur les points de feston.',
      tip3Badge: 'Astuce 3',
      tip3Title: 'Appliquez le blush au coton-tige sec',
      tip3Text:
        'Prélevez très peu de fard sec sur un coton-tige, enlevez l’excédent sur un mouchoir et estompez en cercles.',

      faqKicker: 'Bon à savoir',
      faqTitle: 'Questions fréquentes',
      faq1Q: 'La feutrine souple convient-elle ?',
      faq1A:
        'Oui, rembourrez simplement sans tasser et rapprochez légèrement vos points de feston (2–3 mm).',
      faq2Q: 'Par quoi remplacer les perles pour un bébé ?',
      faq2A:
        'Brodez les yeux au point de nœud ou au passé plat en fil noir, ou cousez des ronds de feutrine noire de 6 mm.',
      faq3Q: 'Combien de temps faut-il ?',
      faq3A:
        'Environ 20 minutes une fois les pièces coupées, ou 25–30 minutes avec la découpe.',

      morePatternsTitle: 'Autres patrons gratuits',
      more1Tag: 'PDF A4 · 1 feuille',
      more1Name: 'Mouton en feutrine — Symbole 2027 →',
      more1Desc:
        'Joli mouton plat (~10–11 cm) avec nœud : cousu main en 20–30 min sur 1 page A4.',
      more2Tag: 'PDF A4 · 4 tailles',
      more2Name: 'Coussin mouton & pique-aiguilles (Bouclette & Feutrine) →',
      more2Desc:
        'Mouton nuage en 4 tailles — du pique-aiguilles de 8 cm au coussin de 46 cm.',
      more3Tag: 'PDF A4 · 3 tailles',
      more3Name: 'Coussin mouton carré en bouclette et velours →',
      more3Desc:
        'Coussin déco 30, 40 ou 45 cm avec visage en velours côtelé.',

      footerPrivacy: 'Politique de confidentialité',
      footerNote: 'Patrons gratuits réservés à un usage personnel',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Ouvrir CraftyNook Home sur Pinterest',
      backToTop: 'Haut ↑'
    },

    es: {
      htmlLang: 'es',
      ogLocale: 'es_ES',
      pageTitle:
        'Corazones de fieltro tomados de la mano — Patrón PDF gratis (1 hoja A4) | CraftyNook Home',
      pageDescription:
        'Descarga el patrón PDF A4 gratuito de corazones de fieltro tomados de la mano (escala 1:1, 1 hoja sin unir). Tutorial paso a paso en 20 minutos.',
      ogTitle:
        'Corazones de fieltro tomados de la mano — Patrón PDF gratis, 1 hoja A4',
      ogDescription:
        'Patrón PDF A4 a escala 1:1 para coser a mano en 20 minutos un adorno, llavero o detalle de San Valentín sin máquina.',
      twitterTitle:
        'Corazones de fieltro — Patrón PDF A4 gratis | CraftyNook Home',
      twitterDescription:
        'Descarga el patrón PDF A4 1:1 y cose estos tiernos corazones de fieltro en 20 minutos.',

      brandSub: 'Patrones y Costura',
      navCatalog: '← Todos los patrones',
      navMaterials: 'Materiales',
      navPdf: 'Patrón PDF',
      navSteps: 'Tutorial',
      navFaq: 'FAQ',

      heroBack: '← Todos los patrones CraftyNook Home',
      heroKicker: 'PDF gratuito · 1 hoja A4',
      heroTitle:
        'Corazones de fieltro tomados de la mano — Patrón PDF gratis (1 hoja A4)',
      heroLead:
        'Dos tiernos corazones de fieltro tomados de la mano: un detalle ideal para San Valentín, llavero o adorno colgante que se cose a mano en una tarde sin máquina. Todo cabe en 1 sola hoja A4.',
      badge1: '1 hoja A4 · sin unir',
      badge2: 'A mano en 20 minutos',
      badge3: 'Adorno / llavero / regalo',
      heroCtaPdf: '↓ Descargar patrón PDF',
      heroCtaSteps: 'Tutorial paso a paso',
      heroImgAlt:
        'Corazones de fieltro rosa empolvado y crema tomados de la mano con lazo de lunares',
      heroCaption: 'Corazones de fieltro terminados (~9,5 cm y ~7,5 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Plantilla versátil',
      ideasTitle: '4 ideas con este patrón',
      ideasDesc:
        'Una misma plantilla sencilla se convierte en cuatro regalos hechos a mano.',
      idea1Title: 'Adorno colgante de San Valentín',
      idea1Text:
        'Coloca arriba una lazada de fieltro, cinta de raso o cordel de yute.',
      idea2Title: 'Llaveros a juego para dos',
      idea2Text:
        'Cose ambos corazones por separado y añade dos anillas metálicas.',
      idea3Title: 'Imán de nevera',
      idea3Text:
        'Esconde un imán plano al rellenar o pégalo en la parte trasera del corazón grande.',
      idea4Title: 'Decoración para regalo o ramo',
      idea4Text:
        'Ata los corazones al lazo de una caja o inclúyelos en un ramo de flores.',

      materialsKicker: 'Preparación',
      materialsTitle: 'Qué necesitas para coser',
      materialsDesc:
        'Materiales mínimos — incluso retales pequeños de fieltro sirven.',
      feltRecHtml:
        '<strong>Consejo:</strong> usa <strong>fieltro rígido coreano o español (1–1,2 mm)</strong>. Mantiene la forma limpia y no hace bolitas.',
      mat1: 'Fieltro rosa empolvado y crema de 1–1,2 mm',
      mat2: 'Hilo de bordar a tono + hilo marrón o negro para las sonrisas',
      mat3: '4 cuentas o medias perlas negras (5–6 mm) para los ojos',
      mat4: 'Un poco de relleno suave',
      mat5: 'Cinta rosa de lunares para el lazo (o fieltro con la plantilla)',
      mat6: 'Tira de fieltro crema, cinta o cordel para colgar',
      mat7: 'Colorete seco para las mejillas (opcional)',
      mat8: 'Tijeras afiladas, aguja fina y marcador borrable',
      swatchTitle: 'Paleta de fieltro y cinta',
      sw1: 'Fieltro rosa empolvado',
      sw2: 'Fieltro crema',
      sw3: 'Cuentas negras (5–6 mm)',
      sw4: 'Cinta rosa de lunares',

      pdfKicker: 'Patrón gratis · 1 hoja A4',
      pdfTitle: 'Piezas del patrón e impresión 1:1',
      pdfDesc:
        'Todas las piezas están a escala 1:1 en una sola página A4 — sin pegar nada.',
      piecesHeading: 'Piezas en la hoja A4',
      piece1:
        '<span><strong>Corazón grande</strong> — 2 pzas. (fieltro rosa, ~9,5 × 8,5 cm)</span>',
      piece2:
        '<span><strong>Corazón pequeño</strong> — 2 pzas. (fieltro crema, ~7,5 × 6,5 cm)</span>',
      piece3:
        '<span><strong>Brazos</strong> — 2 pzas.: 1 rosa, 1 crema (~2,5 × 1 cm)</span>',
      piece4:
        '<span><strong>Lazo</strong> — 1 pza. (~2,5 × 1,2 cm o de cinta)</span>',
      piece5:
        '<span><strong>Ojos</strong> — guía: 2 pares de círculos de 6 mm</span>',
      printHeading: 'Ajustes de impresión 1:1',
      printQuoteHtml:
        'Elige <strong>«Tamaño real» (100%)</strong> y desactiva «Ajustar a la página». Mide con una regla el <strong>cuadrado de 5×5 cm</strong>.',
      pdfPill1: 'A4 · 1 hoja',
      pdfPill2: 'Escala 1:1',
      pdfPill3: 'Sin margen',
      pdfPill4: 'Cuadrado 5×5 cm',
      downloadBtn: '↓ Descargar patrón PDF (A4, 1 hoja)',
      printHelpLead: '¿Ayuda con la impresora?',
      printHelpLink: 'Guía de impresión PDF A4 →',
      noPrinterSummary: '¿No tienes impresora en casa? 3 formas fáciles de calcar el patrón',
      noPrinterItem1: '<strong>Calcar desde la pantalla del portátil o tablet:</strong> abre el PDF, apoya una regla en la pantalla y ajusta el zoom hasta que el cuadrado de prueba de 5×5 cm mida exactamente 5 cm. Sube el brillo al máximo, coloca papel vegetal o una hoja fina y traza suavemente con lápiz sin apretar.',
      noPrinterItem2: '<strong>Dibujar con medidas:</strong> las piezas rectangulares y pequeñas son fáciles de trazar con regla en papel cuadriculado (2 cuadros = 1 cm).',
      noPrinterItem3: '<strong>Imprimir en una copistería:</strong> guarda el PDF en tu móvil — la mayoría de patrones de muñecos ocupan solo 1–2 hojas A4.',

      stepsKicker: 'Tutorial · 6 pasos fáciles',
      stepsTitle: 'Instrucciones paso a paso',
      stepsDesc: 'Costura a mano ideal para principiantes — sin máquina.',
      stepsNoticeHtml:
        '<strong>Antes de empezar:</strong> el fieltro no requiere márgenes de costura — corta por la línea y cose por el derecho.',
      step1Title: 'Corta las piezas de fieltro',
      step1Text:
        'Calca los contornos y corta sin margen: 2 mitades de cada corazón y 2 brazos lisos.',
      step2Title: 'Borda las caritas en los frentes',
      step2Text:
        'Cose las cuentas negras de los ojos, borda las sonrisas con 2 hebras y da un toque de rubor al corazón crema.',
      step3Title: 'Coloca el lazo rosa',
      step3Text:
        'Ata un lacito de cinta rosa de lunares y cóselo en la esquina superior derecha del corazón crema.',
      step4Title: 'Cose y rellena cada corazón por separado',
      step4Text:
        'Une frente y trasera con punto festón (2 hebras), insertando arriba la cinta para colgar. Deja 2–3 cm, rellena suave y cierra.',
      step5Title: 'Une los dos corazones',
      step5Text:
        'Colócalos lado a lado con una leve inclinación y únelos con unas puntadas escondidas.',
      step6Title: 'Cose los bracitos',
      step6Text:
        'Cruza suavemente los brazos rosa y crema en el centro y fíjalos con puntadas pequeñas. ¡Listo!',

      tipsKicker: 'Consejos',
      tipsTitle: '3 trucos para un resultado impecable',
      tip1Badge: 'Consejo 1',
      tip1Title: 'Esconde los nudos entre las capas',
      tip1Text: 'Empieza por el revés y oculta el nudo final dentro del relleno.',
      tip2Badge: 'Consejo 2',
      tip2Title: 'No rellenes demasiado firme',
      tip2Text: 'Un relleno ligero mantiene limpia la forma superior del corazón.',
      tip3Badge: 'Consejo 3',
      tip3Title: 'Aplica el rubor con un bastoncillo seco',
      tip3Text: 'Retira el exceso en una servilleta y difumina en círculos suaves.',

      faqKicker: 'Preguntas frecuentes',
      faqTitle: 'FAQ',
      faq1Q: '¿Sirve fieltro blando?',
      faq1A: 'Sí, rellena con suavidad y junta un poco más las puntadas (2–3 mm).',
      faq2Q: '¿Cómo sustituir las cuentas para bebés?',
      faq2A: 'Borda los ojos con nudos franceses o cose círculos de 6 mm de fieltro negro.',
      faq3Q: '¿Cuánto tiempo se tarda?',
      faq3A: 'Unos 20 minutos con las piezas cortadas, o 25–30 minutos en total.',

      morePatternsTitle: 'Más patrones gratis',
      more1Tag: 'PDF A4 · 1 hoja',
      more1Name: 'Oveja de fieltro — Símbolo 2027 →',
      more1Desc: 'Ovejita plana (~10–11 cm) con lazo: a mano en 20–30 min en 1 hoja A4.',
      more2Tag: 'PDF A4 · 4 tamaños',
      more2Name: 'Cojín oveja y alfiletero (Bouclé y Fieltro) →',
      more2Desc: 'Ovejita en 4 tamaños — desde alfiletero de 8 cm hasta cojín de 46 cm.',
      more3Tag: 'PDF A4 · 3 tamaños',
      more3Name: 'Cojín oveja cuadrado de bouclé y pana →',
      more3Desc: 'Cojín de 30, 40 o 45 cm con carita de pana.',

      footerPrivacy: 'Política de privacidad',
      footerNote: 'Patrones gratuitos solo para uso personal',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Abrir CraftyNook Home en Pinterest',
      backToTop: 'Arriba ↑'
    },

    de: {
      htmlLang: 'de',
      ogLocale: 'de_DE',
      pageTitle:
        'Filzherzen, die Händchen halten — Kostenloses PDF (1 A4-Blatt) | CraftyNook Home',
      pageDescription:
        'Lade das kostenlose 1:1-A4-PDF-Schnittmuster für zwei Filzherzen herunter, die Händchen halten (1 Blatt ohne Kleben). In 20 Minuten von Hand genäht.',
      ogTitle:
        'Filzherzen, die Händchen halten — Kostenloses A4-PDF-Schnittmuster',
      ogDescription:
        'Kostenloses A4-PDF im Maßstab 1:1 für süße Filzherzen als Anhänger, Schlüsselanhänger oder Geschenkidee in 20 Minuten.',
      twitterTitle:
        'Filzherzen — Kostenloses A4-PDF-Schnittmuster | CraftyNook Home',
      twitterDescription:
        '1:1-A4-PDF laden und in 20 Minuten zwei niedliche Filzherzen von Hand nähen.',

      brandSub: 'Schnittmuster & Nähen',
      navCatalog: '← Alle Schnittmuster',
      navMaterials: 'Material',
      navPdf: 'PDF-Vorlage',
      navSteps: 'Anleitung',
      navFaq: 'FAQ',

      heroBack: '← Alle CraftyNook Home Schnittmuster',
      heroKicker: 'Kostenloses PDF · 1 A4-Blatt',
      heroTitle:
        'Filzherzen, die Händchen halten — Kostenloses A4-PDF (1 Blatt)',
      heroLead:
        'Zwei gemütliche Filzherzen, die sich an den Händen halten — das perfekte Valentinsgeschenk, ein Schlüsselanhänger oder Türschmuck, in 20 Minuten ohne Nähmaschine genäht. Alles passt auf 1 A4-Blatt.',
      badge1: '1 A4-Blatt · kein Kleben',
      badge2: 'In 20 Min. handgenäht',
      badge3: 'Anhänger / Schlüssel / Geschenk',
      heroCtaPdf: '↓ PDF-Schnittmuster laden',
      heroCtaSteps: 'Schritt-für-Schritt-Anleitung',
      heroImgAlt:
        'Zwei Filzherzen in Altrosa und Creme, die sich an den Händen halten, mit Tupfenschleife',
      heroCaption: 'Fertige Filzherzen (~9,5 cm & ~7,5 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Vielseitige Vorlage',
      ideasTitle: '4 Ideen für dieses Schnittmuster',
      ideasDesc:
        'Aus einer einfachen Vorlage entstehen vier liebevolle Geschenkideen.',
      idea1Title: 'Valentins-Anhänger',
      idea1Text:
        'Nähe oben eine Schlaufe aus Filz, Satinband oder Jutekordel ein.',
      idea2Title: 'Partner-Schlüsselanhänger',
      idea2Text:
        'Nähe beide Herzen einzeln statt verbunden und befestige je einen Schlüsselring.',
      idea3Title: 'Kühlschrankmagnet',
      idea3Text:
        'Lege beim Stopfen einen flachen Magneten ins Innere oder klebe ihn auf die Rückseite.',
      idea4Title: 'Geschenk- oder Blumenstrauß-Deko',
      idea4Text:
        'Binde die Herzen an ein Geschenkband oder stecke sie statt einer Karte in den Blumenstrauß.',

      materialsKicker: 'Vorbereitung',
      materialsTitle: 'Das brauchst du zum Nähen',
      materialsDesc:
        'Nur wenig Material — auch kleine Filzreste lassen sich perfekt verwerten.',
      feltRecHtml:
        '<strong>Material-Tipp:</strong> nimm <strong>festen koreanischen oder spanischen Bastelfilz (1–1,2 mm)</strong>. Er behält seine Form, dehnt sich nicht und fusselt nicht.',
      mat1: 'Filz in Altrosa und Creme (1–1,2 mm)',
      mat2: 'Passendes Stickgarn + braunes/schwarzes Garn für das Lächeln',
      mat3: '4 schwarze Perlen oder Halbperlen (5–6 mm) für die Augen',
      mat4: 'Etwas Füllwatte für sanftes Volumen',
      mat5: 'Rosa Band mit Punkten für die Schleife (oder Filz nach Vorlage)',
      mat6: 'Streifen aus Cremefilz, Band oder Kordel für die Schlaufe',
      mat7: 'Trockenes Rouge für die Bäckchen (optional)',
      mat8: 'Scharfe Schere, feine Nadel und selbstlöschender Stift',
      swatchTitle: 'Filz- & Bandpalette',
      sw1: 'Filz Altrosa',
      sw2: 'Cremefilz',
      sw3: 'Schwarze Perlen (5–6 mm)',
      sw4: 'Rosa Tupfenband',

      pdfKicker: 'Kostenlose Vorlage · 1 A4-Blatt',
      pdfTitle: 'Schnittteile & 1:1-Druckanleitung',
      pdfDesc:
        'Alle Teile sind im Maßstab 1:1 auf einem einzigen A4-Blatt angeordnet — kein Kleben nötig.',
      piecesHeading: 'Teile auf dem A4-Blatt',
      piece1:
        '<span><strong>Großes Herz</strong> — 2× (Altrosa Filz, ~9,5 × 8,5 cm)</span>',
      piece2:
        '<span><strong>Kleines Herz</strong> — 2× (Cremefilz, ~7,5 × 6,5 cm)</span>',
      piece3:
        '<span><strong>Ärmchen</strong> — 2×: 1 rosa, 1 creme (~2,5 × 1 cm)</span>',
      piece4:
        '<span><strong>Schleife</strong> — 1× (~2,5 × 1,2 cm oder aus Band)</span>',
      piece5:
        '<span><strong>Augen</strong> — Orientierung: 2 Paar Kreise Ø 6 mm</span>',
      printHeading: '1:1-Druckeinstellungen',
      printQuoteHtml:
        'Wähle <strong>„Tatsächliche Größe“ (100 %)</strong> ohne „An Seite anpassen“ und kontrolliere das <strong>5×5-cm-Testquadrat</strong> mit dem Lineal.',
      pdfPill1: 'A4 · 1 Blatt',
      pdfPill2: 'Maßstab 1:1',
      pdfPill3: 'Ohne Nahtzugabe',
      pdfPill4: '5×5-cm-Testquadrat',
      downloadBtn: '↓ PDF-Schnittmuster laden (A4, 1 Blatt)',
      printHelpLead: 'Hilfe beim Drucken?',
      printHelpLink: 'A4-PDF-Druckanleitung →',
      noPrinterSummary: 'Kein Drucker zu Hause? 3 einfache Wege, das Schnittmuster zu übertragen',
      noPrinterItem1: '<strong>Vom Laptop- oder Tablet-Bildschirm abpausen:</strong> PDF öffnen, Lineal an den Bildschirm halten und so zoomen, dass das Kontrollquadrat 5×5 cm exakt 5 cm misst. Helligkeit auf Maximum stellen, Transparentpapier oder dünnes Papier auflegen und die Linien sanft mit Bleistift ohne Druck nachzeichnen.',
      noPrinterItem2: '<strong>Nach Maßen aufzeichnen:</strong> einfache rechteckige und kleine Teile lassen sich leicht mit Lineal auf Karopapier übertragen (2 Kästchen = 1 cm).',
      noPrinterItem3: '<strong>Im Copyshop ausdrucken:</strong> PDF auf dem Handy speichern — die meisten Schnittmuster für Stofftiere brauchen nur 1–2 A4-Blätter.',

      stepsKicker: 'Anleitung · 6 einfache Schritte',
      stepsTitle: 'Schritt-für-Schritt-Nähanleitung',
      stepsDesc:
        'Anfängerfreundlich von Hand genäht — ganz ohne Nähmaschine.',
      stepsNoticeHtml:
        '<strong>Vorab:</strong> Filz braucht keine Nahtzugabe — exakt an der Linie ausschneiden und rechtsseitig von Hand nähen.',
      step1Title: 'Filzteile ausschneiden',
      step1Text:
        'Konturen übertragen und ohne Zugabe ausschneiden: je 2 Herzhälften und 2 glatte Kapsel-Ärmchen.',
      step2Title: 'Gesichter auf die Vorderteile sticken',
      step2Text:
        'Schwarze Perlenaugen annähen, Lächeln mit 2 Fäden sticken und die Bäckchen des Creme-Herzens leicht röten.',
      step3Title: 'Rosa Schleife anbringen',
      step3Text:
        'Eine kleine Schleife aus Tupfenband binden und oben rechts am Creme-Herz festnähen.',
      step4Title: 'Jedes Herz einzeln nähen und füllen',
      step4Text:
        'Vorder- und Rückteil im Schlingstich (2 Fäden) umstechen, Aufhängeschlaufe oben einlegen. Durch eine 2–3 cm Öffnung locker füllen und schließen.',
      step5Title: 'Beide Herzen verbinden',
      step5Text:
        'Die Herzen leicht geneigt aneinanderlegen und mit ein paar unsichtbaren Stichen verbinden.',
      step6Title: 'Ärmchen annähen',
      step6Text:
        'Rosa und cremefarbenes Ärmchen mittig leicht überlappend auflegen und mit feinen Stichen festnähen. Fertig!',

      tipsKicker: 'Tipps',
      tipsTitle: '3 Profi-Tipps für ein schönes Ergebnis',
      tip1Badge: 'Tipp 1',
      tip1Title: 'Knoten zwischen den Lagen verstecken',
      tip1Text: 'Faden von innen ansetzen und am Schluss in der Füllwatte versenken.',
      tip2Badge: 'Tipp 2',
      tip2Title: 'Nicht zu fest stopfen',
      tip2Text: 'Lockere Füllung bewahrt die saubere Herzform oben an der Einkerbung.',
      tip3Badge: 'Tipp 3',
      tip3Title: 'Rouge mit trockenem Wattestäbchen auftragen',
      tip3Text: 'Überschuss abtupfen und sanft kreisend verblenden.',

      faqKicker: 'Gut zu wissen',
      faqTitle: 'Häufige Fragen',
      faq1Q: 'Funktioniert auch weicher Filz?',
      faq1A: 'Ja, nur lockerer füllen und die Stiche etwas enger setzen (2–3 mm).',
      faq2Q: 'Womit Perlen für Kleinkinder ersetzen?',
      faq2A: 'Augen mit Knötchenstich aufsticken oder kleine 6-mm-Kreise aus schwarzem Filz aufnähen.',
      faq3Q: 'Wie lange dauert das Nähen?',
      faq3A: 'Etwa 20 Minuten mit zugeschnittenen Teilen, oder 25–30 Minuten insgesamt.',

      morePatternsTitle: 'Weitere kostenlose Schnittmuster',
      more1Tag: 'PDF A4 · 1 Blatt',
      more1Name: 'Filz-Schaf Anhänger — Symbol 2027 →',
      more1Desc: 'Süßes flaches Filz-Schaf (~10–11 cm) in 20–30 Min. auf 1 A4-Blatt.',
      more2Tag: 'PDF A4 · 4 Größen',
      more2Name: 'Schaf-Kissen & Nadelkissen (Bouclé & Filz) →',
      more2Desc: 'Schaf in 4 Größen — vom 8-cm-Nadelkissen bis zum 46-cm-Kissen.',
      more3Tag: 'PDF A4 · 3 Größen',
      more3Name: 'Quadratisches Schaf-Kissen aus Bouclé & Kord →',
      more3Desc: 'Dekokissen 30, 40 oder 45 cm mit Kordgesicht.',

      footerPrivacy: 'Datenschutzerklärung',
      footerNote: 'Kostenlose Schnittmuster für den privaten Gebrauch',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'CraftyNook Home auf Pinterest öffnen',
      backToTop: 'Nach oben ↑'
    }
  };

  let currentLang = 'ru';

  function normalizeLang(value) {
    if (!value) return null;
    const code = String(value).trim().toLowerCase().slice(0, 2);
    return SUPPORTED_LANGS.includes(code) ? code : null;
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = normalizeLang(params.get('lang'));
    if (fromQuery) return fromQuery;

    try {
      const saved = normalizeLang(window.localStorage.getItem(STORAGE_LANG_KEY));
      if (saved) return saved;
    } catch (_) {
      // Игнорируем ограничения приватного режима
    }

    const browserLangs =
      Array.isArray(navigator.languages) && navigator.languages.length
        ? navigator.languages
        : [navigator.language || 'en'];
    for (let i = 0; i < browserLangs.length; i += 1) {
      const detected = normalizeLang(browserLangs[i]);
      if (detected) return detected;
    }
    return 'en';
  }

  function buildLinkWithLang(baseHref, lang) {
    const clean = baseHref.split('?')[0];
    return `${clean}?lang=${lang}`;
  }

  function setMeta(selector, value) {
    const el = document.querySelector(selector);
    if (el && value) {
      el.setAttribute('content', value);
    }
  }

  function applyLanguage(lang, updateUrl) {
    const normalized = normalizeLang(lang) || 'en';
    currentLang = normalized;
    const t = I18N[normalized] || I18N.en;

    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
    setMeta('meta[name="description"]', t.pageDescription);
    setMeta('meta[property="og:locale"]', t.ogLocale);
    setMeta('meta[property="og:title"]', t.ogTitle);
    setMeta('meta[property="og:description"]', t.ogDescription);
    setMeta('meta[name="twitter:title"]', t.twitterTitle);
    setMeta('meta[name="twitter:description"]', t.twitterDescription);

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

    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-alt');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('alt', t[key]);
      }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('aria-label', t[key]);
      }
    });

    const privacyLang = normalized === 'ru' ? 'ru' : 'en';
    document.querySelectorAll('[data-base-href]').forEach((link) => {
      const base = link.getAttribute('data-base-href');
      if (base) {
        const targetLang = base.includes('privacy.html') ? privacyLang : normalized;
        link.setAttribute('href', buildLinkWithLang(base, targetLang));
      }
    });

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.value = normalized;
    }

    const isRu = normalized === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, normalized);
    } catch (_) {
      // Игнорируем ограничения приватного режима
    }

    if (updateUrl && window.history && typeof window.history.replaceState === 'function') {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', normalized);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }

  function init() {
    const versionEl = document.getElementById('app-version');
    if (versionEl) {
      versionEl.textContent = APP_VERSION;
    }

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', () => {
        if (selectEl.value && selectEl.value !== currentLang) {
          applyLanguage(selectEl.value, true);
        }
      });
    }

    const downloadBtn = document.getElementById('download-pdf-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        if (downloadBtn.disabled || downloadBtn.getAttribute('aria-disabled') === 'true') {
          return;
        }
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'download_pdf', {
            pattern: 'felt-hearts',
            lang: currentLang
          });
        }
      });
    }

    document.querySelectorAll('[data-dzen-link]').forEach((link) => {
      link.setAttribute('href', DZEN_CHANNEL_URL);
      link.addEventListener('click', () => {
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'click_dzen');
        }
      });
    });

    const noPrinterBox = document.getElementById('no-printer-box');
    if (noPrinterBox) {
      noPrinterBox.addEventListener('toggle', () => {
        if (noPrinterBox.open && typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'open_no_printer', { page: 'felt-hearts' });
        }
      });
    }

    applyLanguage(detectInitialLang(), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
