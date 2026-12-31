/* ==========================================================================
   Овечка из фетра — символ 2027 года (CraftyNook Home)
   Переключение языков RU | EN, передача ?lang=, Дзен (RU only) и Яндекс.Метрика
   Версия: v1.1.6
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.1.6';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'es', 'de'];
  const DZEN_CHANNEL_URL = 'https://dzen.ru/id/6b1dd7db43a3a02f49623752';

  const I18N = {
    ru: {
      htmlLang: 'ru',
      ogLocale: 'ru_RU',
      pageTitle:
        'Овечка из фетра — символ 2027 года: бесплатная выкройка PDF (1 лист A4) и пошаговый мастер-класс | CraftyNook Home',
      pageDescription:
        'Скачайте бесплатную выкройку плоской овечки из фетра в формате PDF A4 (масштаб 1:1, 1 лист без склейки). Пошаговый мастер-класс, как сшить новогоднюю игрушку на ёлку, магнит или брошь вручную за 20–30 минут.',
      ogTitle:
        'Овечка из фетра — символ 2027 года: бесплатная выкройка PDF (1 лист A4) и пошаговый мастер-класс',
      ogDescription:
        'Скачайте бесплатную выкройку плоской овечки из фетра в формате PDF A4 (масштаб 1:1, 1 лист без склейки). Пошаговый мастер-класс, как сшить новогоднюю игрушку на ёлку, магнит или брошь вручную за 20–30 минут.',
      twitterTitle:
        'Овечка из фетра — символ 2027 года: бесплатная выкройка PDF (1 лист A4) | CraftyNook Home',
      twitterDescription:
        'Бесплатная PDF-выкройка A4 в масштабе 1:1 и пошаговый мастер-класс: сшейте игрушку на ёлку, магнит или брошь вручную за 20–30 минут.',

      brandSub: 'Выкройки и шитьё',
      navCatalog: '← Все выкройки',
      navMaterials: 'Материалы',
      navPdf: 'Выкройка PDF',
      navSteps: 'Пошив',
      navFaq: 'FAQ',

      heroBack: '← Все выкройки CraftyNook Home',
      heroKicker: 'Бесплатная PDF-выкройка · Символ 2027 года',
      heroTitle:
        'Овечка из фетра — символ 2027 года: бесплатная выкройка PDF (1 лист A4) и пошаговый мастер-класс',
      heroLead:
        'Уютная плоская овечка из фетра шьётся полностью вручную без швейной машинки всего за 20–30 минут. Выкройка помещается на одном листе A4 без склейки, а высота готовой игрушки получается около 10–11 см — идеальный размер для ёлки, сувенира или подарка своими руками.',
      badge1: '1 лист A4 без склейки',
      badge2: 'Шьётся вручную за 20–30 мин',
      badge3: 'Подвеска / магнит / брошь',
      heroCtaPdf: '↓ Скачать выкройку PDF',
      heroCtaSteps: 'Пошаговый мастер-класс',
      heroImgAlt:
        'Плоская овечка из молочного и карамельного фетра с розовым бантиком и петелькой на новогодней ёлке',
      heroCaption: 'Готовая овечка из фетра (~10–11 см)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Универсальный шаблон',
      ideasTitle: '4 идеи, что сделать по этой выкройке',
      ideasDesc:
        'Одна и та же простая выкройка легко превращается в четыре разных сувенира — достаточно выбрать подходящее крепление.',
      idea1Title: 'Игрушка на ёлку или подвеска',
      idea1Text:
        'Вложите в верхний шов петельку из тонкой атласной ленты или шнурка — получится лёгкая и небьющаяся новогодняя подвеска.',
      idea2Title: 'Магнит на холодильник',
      idea2Text:
        'Приклейте плоский магнит на обратную сторону туловища или аккуратно спрячьте небольшой неодимовый магнит внутри при набивке.',
      idea3Title: 'Брошь на пальто или сумку',
      idea3Text:
        'Пришейте металлическую основу для броши к задней половинке туловища заранее — ещё до того, как начнёте сшивать половинки вместе.',
      idea4Title: 'Брелок на рюкзак или ключи',
      idea4Text:
        'Сделайте прочную короткую петельку из сложенной полоски фетра и проденьте в неё металлическое кольцо или небольшой карабин.',

      materialsKicker: 'Подготовка',
      materialsTitle: 'Что понадобится для пошива',
      materialsDesc:
        'Минимум материалов — подойдут даже небольшие обрезки фетра, которые часто остаются от других проектов.',
      feltRecHtml:
        '<strong>Рекомендация по материалу:</strong> лучше всего брать <strong>жёсткий корейский или испанский фетр толщиной 1–1,2 мм</strong>. Он отлично держит чёткий силуэт «облачка», не растягивается под швом и не покрывается катышками.',
      mat1: 'Молочный и бежево-карамельный фетр 1–1,2 мм',
      mat2: 'Небольшие кусочки белого и чёрного фетра для глаз',
      mat3: 'Нитки мулине в тон фетра + чёрные нитки для вышивки ротика',
      mat4: 'Немного холлофайбера для мягкого объёма',
      mat5: 'Тонкая лента или шнурок 12–15 см для петельки',
      mat6: 'Розовая репсовая лента в горошек шириной 1–1,5 см для бантика',
      mat7: 'Сухие румяна или сухая пастель для щёчек (по желанию)',
      mat8: 'Острые ножницы (и маникюрные для мелких деталей), тонкая игла и исчезающий маркер',
      swatchTitle: 'Палитра фетра и декора',
      sw1: 'Молочный фетр',
      sw2: 'Бежево-карамельный фетр',
      sw3: 'Белый фетр',
      sw4: 'Чёрный фетр',
      sw5: 'Розовая лента для бантика',

      pdfKicker: 'Бесплатная выкройка · 1 лист A4',
      pdfTitle: 'Детали выкройки и как правильно распечатать PDF',
      pdfDesc:
        'Все 6 элементов размещены в натуральную величину 1:1 на одном листе — ничего не придётся склеивать.',
      piecesHeading: '6 деталей на листе A4',
      piece1: '<span><strong>Туловище-облачко</strong> — 2 дет. (молочный фетр)</span>',
      piece2: '<span><strong>Чёлочка</strong> — 1 дет. (молочный фетр)</span>',
      piece3: '<span><strong>Мордочка</strong> — 1 дет. (бежево-карамельный фетр)</span>',
      piece4: '<span><strong>Ушки</strong> — 2 или 4 дет. (бежево-карамельный фетр)</span>',
      piece5: '<span><strong>Ножки</strong> — 4 дет. попарно (бежево-карамельный фетр)</span>',
      piece6: '<span><strong>Глаза</strong> — 2 белых овала и 2 чёрных зрачка</span>',
      printHeading: 'Настройка печати 1:1',
      printQuoteHtml:
        'В окне печати обязательно выберите <strong>«Реальный размер» (100% / Actual Size)</strong> и отключите масштабирование «По размеру страницы». После печати измерьте линейкой <strong>контрольный квадрат 5×5 см</strong> в нижней части листа — он должен точно совпасть.',
      pdfPill1: 'Формат A4 · 1 лист',
      pdfPill2: 'Масштаб 1:1',
      pdfPill3: 'Без припусков',
      pdfPill4: 'Высота ~10–11 см',
      downloadBtn: '↓ Скачать выкройку PDF (A4, 1 лист)',
      printHelpLead: 'Нужна подсказка по настройкам принтера?',
      printHelpLink: 'Шпаргалка по печати PDF A4 →',
      noPrinterSummary: 'Нет принтера дома? 3 простых способа перевести выкройку',
      noPrinterItem1: '<strong>Обвести с экрана ноутбука или планшета:</strong> откройте PDF, приложите линейку к экрану и настройте масштаб так, чтобы контрольный квадрат 5×5 см стал ровно 5 см. Включите максимальную яркость, приложите кальку или тонкий лист бумаги и мягко обведите контуры карандашом без нажима.',
      noPrinterItem2: '<strong>Начертить по размерам:</strong> простые прямоугольные и мелкие детали легко перенести по линейке на лист в клеточку (2 клетки = 1 см).',
      noPrinterItem3: '<strong>Распечатать в копицентре:</strong> сохраните PDF на телефон — большинство выкроек игрушек занимают всего 1–2 листа A4.',

      stepsKicker: 'Мастер-класс · 7 простых шагов',
      stepsTitle: 'Пошаговая инструкция пошива',
      stepsDesc:
        'Подробный порядок работы, с которым легко справится даже начинающий — без швейной машинки.',
      stepsNoticeHtml:
        '<strong>Важно перед началом:</strong> для фетра припуски на швы не нужны — детали вырезаются строго по контуру выкройки и сшиваются вручную по лицевой стороне.',
      step1Title: 'Раскроите детали',
      step1Text:
        'Перенесите контуры выкройки на фетр исчезающим маркером и вырежьте детали строго по линии без припусков. Самые мелкие элементы — глазки, зрачки и ушки — удобнее всего вырезать острыми маникюрными ножницами с тонкими кончиками.',
      step2Title: 'Оформите мордочку',
      step2Text:
        'Расположите белые овалы глаз близко друг к другу в верхней части мордочки (ориентируйтесь на пунктир на выкройке) и аккуратно пришейте их белой нитью в 1 сложение мелким швом «вперёд иголку» или потайными стежками. Поверх пришейте чёрные зрачки.',
      step3Title: 'Оживите взгляд и вышейте улыбку',
      step3Text:
        'Сделайте по 1 короткому белому стежку-блику на каждом зрачке в одном направлении — взгляд овечки сразу станет живым и тёплым. Затем вышейте аккуратный Y-образный носик с улыбкой чёрным мулине в 2 сложения.',
      step4Title: 'Пришейте мордочку и чёлочку',
      step4Text:
        'Приложите готовую мордочку к центру передней половинки туловища и пришейте её по краю нитью в тон (швом «назад иголку» или аккуратным мелким обмёточным швом). Сверху, слегка внахлёст на верхний край мордочки, пришейте молочную чёлочку.',
      step5Title: 'Соберите парные ножки и ушки',
      step5Text:
        'Сложите детали ножек попарно (2 пары) и сшейте их по нижнему закруглённому контуру карамельной нитью — верхний срез оставьте открытым. Если вы кроили двойные ушки (4 детали), точно так же соедините их попарно для красивой плотности.',
      step6Title: 'Сшейте туловище и набейте овечку',
      step6Text:
        'Сложите переднюю и заднюю половинки туловища изнанкой друг к другу. Вложите между слоями ушки по бокам мордочки, ножки снизу и сложенную петельку из ленты сверху. Сшейте по кругу обмёточным швом молочным мулине в 2 сложения. Когда останется отверстие 3–4 см, неплотно набейте игрушку холлофайбером и зашейте шов до конца.',
      step7Title: 'Добавьте бантик и румянец',
      step7Text:
        'Завяжите аккуратный бантик из розовой репсовой ленты в горошек и пришейте его возле ушка на стыке чёлочки. По желанию слегка подрумяньте щёчки сухой пастелью или румянами с помощью ватной палочки — овечка готова!',

      tipsKicker: 'Секреты аккуратной работы',
      tipsTitle: '3 совета мастера для идеального результата',
      tip1Badge: 'Совет 1',
      tip1Title: 'Фиксируйте мелочи перед пришиванием',
      tip1Text:
        'Прихватывайте глаза, зрачки и мордочку крошечной каплей клея для ткани или обычного клея-карандаша строго по центру детали — так они не съедут под иглой и не испачкают край шва.',
      tip2Badge: 'Совет 2',
      tip2Title: 'Прячьте узелки между слоями фетра',
      tip2Text:
        'Вводите иглу с изнанки первого слоя и в конце выводите нить между слоями туловища перед тем, как обрезать — лицевая и обратная стороны игрушки останутся безупречно чистыми.',
      tip3Badge: 'Совет 3',
      tip3Title: 'Сшейте уютную подарочную серию',
      tip3Text:
        'За один вечер можно сшить сразу 4–5 овечек-подарков к 2027 году: просто меняйте цвета бантиков (розовый, мятный, золотистый, винный) или пришейте под мордочку крошечный металлический бубенчик.',

      faqKicker: 'Полезно знать',
      faqTitle: 'Частые вопросы',
      faq1Q: 'Можно ли сшить овечку из мягкого фетра?',
      faq1A:
        'Да, мягкий фетр тоже подойдёт. Чтобы игрушка сохраняла ровный «облачный» контур и не растягивалась, набивайте её не слишком плотно и делайте обмёточные стежки по краю чуть чаще — с шагом 2–3 мм.',
      faq2Q: 'Можно ли приклеить глаза и мордочку на горячий клей?',
      faq2A:
        'Для ёлочной игрушки, которую редко берут в руки, так сделать можно. Однако ручная строчка мулине выглядит намного уютнее, держится долговечнее и гарантированно не проступает жёсткими пятнами на светлом фетре.',
      faq3Q: 'Сколько времени уходит на одну игрушку?',
      faq3A:
        'Около 30 минут на первую овечку (включая раскрой деталей по выкройке), а следующие игрушки по готовому крою легко шьются за 15–20 минут.',

      morePatternsTitle: 'Другие бесплатные выкройки',
      more1Tag: 'PDF A4 · 4 размера',
      more1Name: 'Овечка-подушка и игольница из букле и фетра →',
      more1Desc:
        'Фигурная пушистая овечка в 4 размерах — от миниатюрной игольницы 8 см до большой подушки 46 см.',
      more2Tag: 'PDF A4 · 3 размера',
      more2Name: 'Квадратная подушка-овечка из букле и вельвета →',
      more2Desc:
        'Уютная интерьерная подушка 30, 40 или 45 см (12", 16", 18") с накладной мордочкой из вельвета.',
      more3Tag: 'Каталог · CraftyNook Home',
      more3Name: 'Все бесплатные выкройки и советы →',
      more3Desc:
        'Вернуться на главную страницу CraftyNook Home со всеми PDF-выкройками A4 и швейными лайфхаками.',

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
        'Felt Sheep Ornament (Year of the Sheep 2027): Free Printable A4 PDF Pattern & Hand-Sewing Tutorial | CraftyNook Home',
      pageDescription:
        'Download the free 1:1 scale A4 PDF pattern for a flat felt sheep ornament (single sheet, no taping). Easy step-by-step hand-sewing tutorial to make a Christmas tree ornament, magnet, or brooch in 20–30 minutes.',
      ogTitle:
        'Felt Sheep Ornament (2027 Symbol): Free 1-Page A4 PDF Pattern & Step-by-Step Tutorial',
      ogDescription:
        'Sew a cozy felt sheep ornament, fridge magnet, brooch, or keychain by hand in 20–30 minutes. Includes a free 1:1 scale A4 PDF pattern (1 sheet, no taping).',
      twitterTitle:
        'Felt Sheep Ornament — Free 1-Page A4 PDF Pattern | CraftyNook Home',
      twitterDescription:
        'Free 1:1 scale printable A4 PDF pattern and step-by-step hand-sewing guide. Make a cozy ornament, magnet, or brooch in 20–30 minutes.',

      brandSub: 'Free Patterns & Sewing',
      navCatalog: '← All Patterns',
      navMaterials: 'Materials',
      navPdf: 'PDF Pattern',
      navSteps: 'Tutorial',
      navFaq: 'FAQ',

      heroBack: '← All CraftyNook Home Patterns',
      heroKicker: 'Free Printable PDF Pattern · Year of the Sheep 2027',
      heroTitle:
        'Felt Sheep Ornament — 2027 Symbol: Free A4 PDF Pattern (1 Sheet) & Step-by-Step Tutorial',
      heroLead:
        'This charming flat felt sheep is sewn entirely by hand — no sewing machine needed — in just 20–30 minutes. The full-size pattern fits on a single A4 page with zero taping, and the finished ornament measures about 10–11 cm (4–4.3 in) tall, making it perfect for your Christmas tree or handmade gifts.',
      badge1: '1 A4 sheet, no taping',
      badge2: 'Hand-sewn in 20–30 min',
      badge3: 'Ornament / magnet / brooch',
      heroCtaPdf: '↓ Download Free PDF Pattern',
      heroCtaSteps: 'Step-by-Step Tutorial',
      heroImgAlt:
        'Handmade cream and caramel felt sheep Christmas ornament with a pink ribbon bow hanging on a Christmas tree',
      heroCaption: 'Finished felt sheep ornament (~10–11 cm / 4 in)',
      heroMediaPill: 'PDF A4 · 1:1 Scale',

      ideasKicker: 'One Pattern, Four Projects',
      ideasTitle: '4 Ideas You Can Make with This Pattern',
      ideasDesc:
        'Turn this single beginner-friendly template into four thoughtful handmade keepsakes simply by changing the attachment.',
      idea1Title: 'Christmas Tree Ornament or Hanging Charm',
      idea1Text:
        'Tuck a folded loop of thin satin ribbon or twine into the top seam to create a lightweight, shatterproof holiday ornament.',
      idea2Title: 'Fridge Magnet',
      idea2Text:
        'Glue a flat magnet to the back of the body, or slip a small neodymium magnet inside while lightly stuffing the sheep.',
      idea3Title: 'Coat or Tote Bag Brooch',
      idea3Text:
        'Stitch a metal brooch bar pin onto the back body piece before sewing the front and back layers together.',
      idea4Title: 'Backpack or Keychain Charm',
      idea4Text:
        'Add a sturdy short tab made from a folded strip of felt at the top seam and slip in a split key ring or mini clasp.',

      materialsKicker: 'Before You Start',
      materialsTitle: 'Materials & Supplies',
      materialsDesc:
        'Only a few basic craft supplies are needed — even small felt scraps left over from other projects work wonderfully.',
      feltRecHtml:
        '<strong>Felt recommendation:</strong> use <strong>stiff Korean or Spanish wool-blend/polyester felt (1–1.2 mm thick)</strong>. It keeps the crisp fluffy-cloud outline, does not stretch under stitches, and resists pilling.',
      mat1: 'Cream (off-white) and caramel-beige stiff felt, 1–1.2 mm thick',
      mat2: 'Small scraps of white and black felt for the eyes',
      mat3: 'Matching embroidery floss + black thread for stitching the mouth',
      mat4: 'A pinch of polyfill / hollowfiber stuffing for gentle puffiness',
      mat5: 'Thin ribbon or twine (12–15 cm / 5–6 in) for the hanging loop',
      mat6: 'Pink polka-dot grosgrain ribbon (1–1.5 cm wide) for the bow',
      mat7: 'Dry blush or soft pastel for rosy cheeks (optional)',
      mat8: 'Sharp craft scissors (plus embroidery/nail scissors for tiny pieces), fine hand-sewing needle, and air-erasable marker',
      swatchTitle: 'Felt & Ribbon Palette',
      sw1: 'Cream felt',
      sw2: 'Caramel-beige felt',
      sw3: 'White felt',
      sw4: 'Black felt',
      sw5: 'Pink bow ribbon',

      pdfKicker: 'Free Printable Template · 1 A4 Sheet',
      pdfTitle: 'Pattern Pieces & How to Print the PDF Accurately',
      pdfDesc:
        'All 6 template pieces are arranged at true 1:1 scale on a single A4 page — print and cut right away.',
      piecesHeading: '6 Pieces Included on the A4 Sheet',
      piece1: '<span><strong>Cloud Body</strong> — cut 2 (cream felt)</span>',
      piece2: '<span><strong>Fluffy Bangs</strong> — cut 1 (cream felt)</span>',
      piece3: '<span><strong>Face</strong> — cut 1 (caramel-beige felt)</span>',
      piece4: '<span><strong>Ears</strong> — cut 2 or 4 (caramel-beige felt)</span>',
      piece5: '<span><strong>Legs</strong> — cut 4 in pairs (caramel-beige felt)</span>',
      piece6: '<span><strong>Eyes</strong> — 2 white ovals + 2 black pupils</span>',
      printHeading: 'True 1:1 Print Settings',
      printQuoteHtml:
        'In your printer dialog, select <strong>“Actual Size” (100%)</strong> and turn off “Fit to Page”. After printing, measure the <strong>5×5 cm (1.97×1.97 in) test square</strong> at the bottom of the sheet with a ruler to confirm accurate sizing.',
      pdfPill1: 'A4 · 1 Sheet',
      pdfPill2: 'True 1:1 Scale',
      pdfPill3: 'No Seam Allowance',
      pdfPill4: 'Finished ~10–11 cm',
      downloadBtn: '↓ Download Free PDF Pattern (A4, 1 Sheet)',
      printHelpLead: 'Need help with home printer settings?',
      printHelpLink: 'A4 PDF Printing Cheat Sheet →',
      noPrinterSummary: 'No printer at home? 3 easy ways to trace this pattern',
      noPrinterItem1: '<strong>Trace from a laptop or tablet screen:</strong> open the PDF, hold a ruler to the screen, and zoom until the 5×5 cm / 2×2" test square measures exact size. Turn brightness to max, lay tracing paper or thin printer paper over the screen, and lightly trace the lines with a pencil without pressing hard.',
      noPrinterItem2: '<strong>Draft by measurements:</strong> simple rectangular and small pieces are easy to draw with a ruler on graph paper (2 squares = 1 cm or 1/4" grid paper).',
      noPrinterItem3: '<strong>Print at a copy shop:</strong> save the PDF to your phone — most toy patterns take just 1–2 sheets of A4/Letter paper.',

      stepsKicker: 'Step-by-Step Guide · 7 Easy Steps',
      stepsTitle: 'Hand-Sewing Instructions',
      stepsDesc:
        'Clear, beginner-friendly steps you can follow in one cozy evening — no sewing machine required.',
      stepsNoticeHtml:
        '<strong>Good to know before cutting:</strong> felt does not fray, so no seam allowances are needed. Cut every piece right along the solid line and stitch by hand on the right side.',
      step1Title: 'Cut Out All Felt Pieces',
      step1Text:
        'Trace the templates onto felt with a disappearing fabric marker and cut cleanly along the solid lines with no seam allowance. Use small sharp embroidery or manicure scissors for tiny parts like the eyes, pupils, and ears.',
      step2Title: 'Assemble the Face',
      step2Text:
        'Place the two white eye ovals close together on the upper face (follow the dashed guide on the pattern) and sew them down with a single strand of white thread using tiny running or whip stitches. Stitch the black pupils on top.',
      step3Title: 'Add Eye Highlights & Embroider the Smile',
      step3Text:
        'Make one short white highlight stitch on each black pupil pointing in the same direction to instantly bring the eyes to life. Then embroider a cute Y-shaped nose and smile with 2 strands of black embroidery floss.',
      step4Title: 'Sew the Face & Bangs to the Front Body',
      step4Text:
        'Center the finished face on the front cloud body piece and stitch around the edge with matching thread (backstitch or neat whip stitch). Overlap the cream bangs slightly over the top edge of the face and stitch in place.',
      step5Title: 'Stitch the Paired Legs (and Double Ears)',
      step5Text:
        'Layer the leg cutouts in two pairs and sew around the rounded bottom curve with matching caramel thread, leaving the straight top edge open. If you cut double-layer ears (4 pieces), stitch them in pairs the same way for extra structure.',
      step6Title: 'Join the Body Layers & Lightly Stuff',
      step6Text:
        'Place the front and back body pieces wrong sides together, tucking the ears at the sides of the face, the legs at the bottom, and the folded ribbon loop at the top. Blanket-stitch around the edge using 2 strands of cream floss. Leave a 3–4 cm opening, stuff lightly with polyfill, and finish stitching closed.',
      step7Title: 'Add the Pink Bow & Rosy Cheeks',
      step7Text:
        'Tie a small bow from pink polka-dot grosgrain ribbon and hand-stitch it beside the ear at the edge of the bangs. If desired, gently dab dry blush or soft pastel onto the cheeks with a cotton swab — your felt sheep is ready!',

      tipsKicker: 'Pro Craft Tips',
      tipsTitle: '3 Maker Tips for a Neat Finish',
      tip1Badge: 'Tip 1',
      tip1Title: 'Tack Small Pieces with a Dot of Glue',
      tip1Text:
        'Hold the eyes, pupils, and face in place with a tiny dot of fabric glue or glue stick right in the center before stitching — nothing will shift under your needle and the edges stay clean.',
      tip2Badge: 'Tip 2',
      tip2Title: 'Hide Thread Knots Between Felt Layers',
      tip2Text:
        'Start your needle from between the felt layers and bury the finishing knot inside the body before trimming the thread so both front and back look spotless.',
      tip3Badge: 'Tip 3',
      tip3Title: 'Make a Matching Gift Set',
      tip3Text:
        'Batch-cut 4 or 5 sheep for 2027 holiday gifts: vary the ribbon bow colors (blush pink, sage, gold, burgundy) or stitch a tiny jingle bell right beneath the face.',

      faqKicker: 'Helpful Answers',
      faqTitle: 'Frequently Asked Questions',
      faq1Q: 'Can I sew this sheep using soft felt?',
      faq1A:
        'Yes! Soft felt works too — just stuff it lightly so the cloud silhouette stays crisp, and keep your blanket stitches a bit closer together (about 2–3 mm apart).',
      faq2Q: 'Can I attach the eyes and face with hot glue instead of sewing?',
      faq2A:
        'For a Christmas tree ornament that will not be handled heavily, hot glue is possible. However, hand-stitching with embroidery floss looks much cozier, lasts longer, and will never soak through or stiffen light-colored felt.',
      faq3Q: 'How long does it take to make one sheep?',
      faq3A:
        'Plan about 30 minutes for your very first ornament (including cutting), and once your pieces are pre-cut, each additional sheep takes only 15–20 minutes.',

      morePatternsTitle: 'More Free Printable Patterns',
      more1Tag: 'PDF A4 · 4 Sizes',
      more1Name: 'Fluffy Sheep Pillow & Pincushion (Bouclé & Felt) →',
      more1Desc:
        'Cloud-shaped sheep in 4 sizes — from an adorable 8 cm pincushion up to a cozy 46 cm pillow.',
      more2Tag: 'PDF A4 · 3 Sizes',
      more2Name: 'Square Sheep Pillow (Bouclé & Corduroy) →',
      more2Desc:
        'Decorative cushion in 30, 40 & 45 cm (12", 16", 18") with a cozy corduroy appliqué face.',
      more3Tag: 'Catalog · CraftyNook Home',
      more3Name: 'Browse All Free Patterns & Sewing Tips →',
      more3Desc:
        'Return to the CraftyNook Home homepage to explore every free A4 PDF pattern and practical sewing guide.',

      footerPrivacy: 'Privacy Policy',
      footerNote: 'Free printable patterns for personal crafting',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Open CraftyNook Home profile on Pinterest',
      backToTop: 'Back to top ↑'
    },

    fr: {
      htmlLang: 'fr',
      ogLocale: 'fr_FR',
      pageTitle:
        'Mouton en feutrine — Symbole 2027 : Patron PDF gratuit (1 feuille A4) et tutoriel | CraftyNook Home',
      pageDescription:
        'Téléchargez le patron PDF A4 gratuit du petit mouton plat en feutrine (échelle 1:1, 1 seule page sans assemblage). Tutoriel couture main facile en 20–30 minutes.',
      ogTitle:
        'Mouton en feutrine (Symbole 2027) : Patron PDF A4 gratuit et tutoriel étape par étape',
      ogDescription:
        'Cousez à la main en 20–30 minutes un petit mouton en feutrine pour le sapin, en aimant ou en broche. Patron PDF A4 à l’échelle 1:1 inclus.',
      twitterTitle:
        'Mouton en feutrine — Patron PDF A4 gratuit (1 page) | CraftyNook Home',
      twitterDescription:
        'Patron PDF A4 gratuit à l’échelle 1:1 et guide pas à pas pour coudre un adorable mouton en feutrine.',

      brandSub: 'Patrons gratuits & Couture',
      navCatalog: '← Tous les patrons',
      navMaterials: 'Matériel',
      navPdf: 'Patron PDF',
      navSteps: 'Tutoriel',
      navFaq: 'FAQ',

      heroBack: '← Tous les patrons CraftyNook Home',
      heroKicker: 'Patron PDF gratuit · Symbole 2027',
      heroTitle:
        'Mouton en feutrine — Symbole 2027 : Patron PDF gratuit (1 page A4) et tutoriel pas à pas',
      heroLead:
        'Ce joli mouton plat en feutrine se coud entièrement à la main, sans machine à coudre, en seulement 20 à 30 minutes. Le patron tient sur une seule feuille A4 sans collage (hauteur finie ~10–11 cm) — idéal pour le sapin ou un petit cadeau fait main.',
      badge1: '1 feuille A4 sans collage',
      badge2: 'Cousu main en 20–30 min',
      badge3: 'Suspension / aimant / broche',
      heroCtaPdf: '↓ Télécharger le patron PDF',
      heroCtaSteps: 'Tutoriel pas à pas',
      heroImgAlt:
        'Petit mouton en feutrine crème et caramel avec un nœud rose suspendu au sapin de Noël',
      heroCaption: 'Mouton en feutrine terminé (~10–11 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Un gabarit, quatre idées',
      ideasTitle: '4 idées à réaliser avec ce patron',
      ideasDesc:
        'Transformez ce même modèle simple en quatre créations différentes selon l’attache choisie.',
      idea1Title: 'Décoration de sapin ou suspension',
      idea1Text:
        'Glissez une boucle de ruban fin ou de ficelle dans la couture supérieure pour obtenir une suspension légère et incassable.',
      idea2Title: 'Aimant de frigo',
      idea2Text:
        'Collez un aimant plat au dos du corps ou cachez un petit aimant néodyme à l’intérieur lors du rembourrage.',
      idea3Title: 'Broche pour manteau ou sac',
      idea3Text:
        'Cousez une attache de broche métallique sur le dos du mouton avant d’assembler les deux faces.',
      idea4Title: 'Porte-clés ou bijou de sac',
      idea4Text:
        'Ajoutez une petite patte en feutrine pliée dans la couture du haut et passez-y un anneau ou un mousqueton.',

      materialsKicker: 'Préparation',
      materialsTitle: 'Matériel nécessaire',
      materialsDesc:
        'Très peu de fournitures — même de petites chutes de feutrine conviennent parfaitement.',
      feltRecHtml:
        '<strong>Conseil matière :</strong> privilégiez la <strong>feutrine rigide coréenne ou espagnole de 1–1,2 mm</strong>. Elle garde parfaitement la forme nuage, ne se déforme pas et ne bouloche pas.',
      mat1: 'Feutrine crème et beige-caramel 1–1,2 mm',
      mat2: 'Petites chutes de feutrine blanche et noire pour les yeux',
      mat3: 'Fil à broder assorti + fil noir pour la bouche',
      mat4: 'Un peu de ouate de rembourrage pour un léger volume',
      mat5: 'Ruban fin ou cordon (12–15 cm) pour la boucle',
      mat6: 'Ruban gros-grain rose à pois (1–1,5 cm) pour le nœud',
      mat7: 'Fard à joues sec ou pastel pour les joues (facultatif)',
      mat8: 'Ciseaux fins, aiguille fine et stylo effaçable à l’air',
      swatchTitle: 'Palette feutrine & ruban',
      sw1: 'Feutrine crème',
      sw2: 'Feutrine caramel',
      sw3: 'Feutrine blanche',
      sw4: 'Feutrine noire',
      sw5: 'Ruban rose à pois',

      pdfKicker: 'Gabarit gratuit · 1 page A4',
      pdfTitle: 'Pièces du patron & impression à l’échelle 1:1',
      pdfDesc:
        'Les 6 pièces sont disposées à taille réelle 1:1 sur une seule page A4 — rien à scotcher.',
      piecesHeading: '6 pièces sur la feuille A4',
      piece1: '<span><strong>Corps nuage</strong> — 2 pièces (feutrine crème)</span>',
      piece2: '<span><strong>Mèche touffue</strong> — 1 pièce (feutrine crème)</span>',
      piece3: '<span><strong>Tête</strong> — 1 pièce (feutrine caramel)</span>',
      piece4: '<span><strong>Oreilles</strong> — 2 ou 4 pièces (feutrine caramel)</span>',
      piece5: '<span><strong>Pattes</strong> — 4 pièces par paires (feutrine caramel)</span>',
      piece6: '<span><strong>Yeux</strong> — 2 ovales blancs et 2 pupilles noires</span>',
      printHeading: 'Réglages d’impression 1:1',
      printQuoteHtml:
        'Dans la fenêtre d’impression, choisissez <strong>« Taille réelle » (100%)</strong> et désactivez « Ajuster à la page ». Vérifiez ensuite le <strong>carré de contrôle 5×5 cm</strong> à la règle.',
      pdfPill1: 'Format A4 · 1 page',
      pdfPill2: 'Échelle 1:1',
      pdfPill3: 'Sans marges',
      pdfPill4: 'Hauteur ~10–11 cm',
      downloadBtn: '↓ Télécharger le patron PDF (A4, 1 page)',
      printHelpLead: 'Besoin d’aide pour l’imprimante ?',
      printHelpLink: 'Guide d’impression PDF A4 →',
      noPrinterSummary: 'Pas d’imprimante à la maison ? 3 façons simples de décalquer le patron',
      noPrinterItem1: '<strong>Décalquer sur l’écran d’un ordinateur ou d’une tablette :</strong> ouvrez le PDF, placez une règle sur l’écran et réglez le zoom jusqu’à ce que le carré témoin 5×5 cm mesure exactement 5 cm. Mettez la luminosité au maximum, posez du papier calque ou une feuille fine et tracez légèrement au crayon sans appuyer.',
      noPrinterItem2: '<strong>Tracer aux dimensions :</strong> les pièces simples ou petites se reportent facilement à la règle sur du papier quadrillé (2 carreaux = 1 cm).',
      noPrinterItem3: '<strong>Imprimer en boutique de reprographie :</strong> enregistrez le PDF sur votre téléphone — la plupart des patrons de peluches tiennent sur 1 à 2 feuilles A4.',

      stepsKicker: 'Tutoriel · 7 étapes simples',
      stepsTitle: 'Instructions de couture pas à pas',
      stepsDesc:
        'Un tutoriel accessible même aux débutants — sans machine à coudre.',
      stepsNoticeHtml:
        '<strong>À savoir avant de couper :</strong> la feutrine ne s’effiloche pas. Coupez exactement sur le trait sans ajouter de marges et cousez à la main sur l’endroit.',
      step1Title: 'Découpez toutes les pièces',
      step1Text:
        'Reportez les contours sur la feutrine et coupez net sur le trait sans marge. Utilisez de petits ciseaux de broderie pour les yeux, pupilles et oreilles.',
      step2Title: 'Assemblez le visage',
      step2Text:
        'Disposez les ovales blancs sur le haut du visage et fixez-les au point avant discret avec 1 brin de fil blanc, puis cousez les pupilles noires par-dessus.',
      step3Title: 'Ajoutez l’éclat des yeux et le sourire',
      step3Text:
        'Faites un petit point blanc sur chaque pupille pour donner vie au regard, puis brodez un nez en Y et un sourire avec 2 brins de fil noir.',
      step4Title: 'Cousez la tête et la mèche sur le corps',
      step4Text:
        'Centrez la tête sur la face avant du corps nuage et cousez tout autour au fil assorti, puis fixez la mèche crème légèrement en chevauchement.',
      step5Title: 'Assemblez les pattes (et les oreilles doublées)',
      step5Text:
        'Superposez les pattes par paires et cousez le bas arrondi en laissant le haut ouvert. Faites de même si vous avez coupé des oreilles doubles.',
      step6Title: 'Cousez le corps et rembourrez légèrement',
      step6Text:
        'Assemblez les deux faces du corps envers contre envers en glissant oreilles, pattes et boucle de ruban entre les couches. Cousez au point de feston (2 brins crème), laissez 3–4 cm pour rembourrer légèrement puis fermez.',
      step7Title: 'Ajoutez le nœud rose et les joues rosées',
      step7Text:
        'Nouez un petit nœud en ruban rose à pois et fixez-le près de l’oreille. Estompez un peu de fard sec sur les joues avec un coton-tige — c’est prêt !',

      tipsKicker: 'Astuces pro',
      tipsTitle: '3 conseils pour une finition parfaite',
      tip1Badge: 'Astuce 1',
      tip1Title: 'Maintenez les petites pièces avec une pointe de colle',
      tip1Text:
        'Une micro-goutte de colle textile au centre des yeux empêche les pièces de glisser sous l’aiguille.',
      tip2Badge: 'Astuce 2',
      tip2Title: 'Cachez les nœuds entre les couches',
      tip2Text:
        'Démarrez et terminez votre fil entre les deux épaisseurs de feutrine pour un dos impeccable.',
      tip3Badge: 'Astuce 3',
      tip3Title: 'Créez une série de petits cadeaux',
      tip3Text:
        'En une soirée, réalisez 4 ou 5 moutons en variant simplement la couleur des rubans.',

      faqKicker: 'Questions fréquentes',
      faqTitle: 'FAQ',
      faq1Q: 'Puis-je utiliser de la feutrine souple ?',
      faq1A:
        'Oui, la feutrine souple convient aussi : rembourrez simplement sans tasser et resserrez légèrement vos points de feston (2–3 mm).',
      faq2Q: 'Peut-on coller les yeux au pistolet à colle ?',
      faq2A:
        'Pour une décoration de sapin, oui, mais la couture main au fil mouliné est plus durable et ne tache pas la feutrine claire.',
      faq3Q: 'Combien de temps faut-il pour coudre un mouton ?',
      faq3A:
        'Environ 30 minutes pour le premier (découpe incluse), puis 15 à 20 minutes pour les suivants.',

      morePatternsTitle: 'Autres patrons gratuits',
      more1Tag: 'PDF A4 · 4 tailles',
      more1Name: 'Coussin mouton & pique-aiguilles (Bouclette & Feutrine) →',
      more1Desc:
        'Mouton nuage en 4 tailles — du pique-aiguilles de 8 cm au grand coussin de 46 cm.',
      more2Tag: 'PDF A4 · 3 tailles',
      more2Name: 'Coussin mouton carré en bouclette et velours →',
      more2Desc:
        'Coussin déco 30, 40 ou 45 cm avec visage en velours côtelé.',
      more3Tag: 'Catalogue · CraftyNook Home',
      more3Name: 'Tous les patrons gratuits et astuces →',
      more3Desc:
        'Retourner à l’accueil CraftyNook Home avec tous les patrons PDF A4.',

      footerPrivacy: 'Politique de confidentialité',
      footerNote: 'Patrons gratuits réservés à un usage personnel',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Ouvrir le profil CraftyNook Home sur Pinterest',
      backToTop: 'Haut ↑'
    },

    es: {
      htmlLang: 'es',
      ogLocale: 'es_ES',
      pageTitle:
        'Oveja de fieltro (Símbolo 2027): Patrón PDF gratis (1 hoja A4) y tutorial | CraftyNook Home',
      pageDescription:
        'Descarga el patrón PDF A4 gratuito de una ovejita plana de fieltro (escala 1:1, 1 hoja sin unir). Tutorial paso a paso para coser a mano en 20–30 minutos.',
      ogTitle:
        'Oveja de fieltro (Símbolo 2027): Patrón PDF A4 gratis y tutorial paso a paso',
      ogDescription:
        'Cose a mano en 20–30 minutos una ovejita de fieltro para el árbol, imán o broche. Incluye patrón PDF A4 a escala 1:1.',
      twitterTitle:
        'Oveja de fieltro — Patrón PDF A4 gratis (1 hoja) | CraftyNook Home',
      twitterDescription:
        'Patrón PDF A4 gratuito a escala 1:1 y guía paso a paso para coser a mano.',

      brandSub: 'Patrones gratis y Costura',
      navCatalog: '← Todos los patrones',
      navMaterials: 'Materiales',
      navPdf: 'Patrón PDF',
      navSteps: 'Tutorial',
      navFaq: 'FAQ',

      heroBack: '← Todos los patrones CraftyNook Home',
      heroKicker: 'Patrón PDF gratuito · Símbolo 2027',
      heroTitle:
        'Oveja de fieltro — Símbolo 2027: Patrón PDF gratis (1 hoja A4) y tutorial paso a paso',
      heroLead:
        'Esta ovejita plana de fieltro se cose completamente a mano, sin máquina de coser, en solo 20–30 minutos. Cabe en una sola hoja A4 sin pegar piezas y mide unos 10–11 cm de alto.',
      badge1: '1 hoja A4 sin unir',
      badge2: 'A mano en 20–30 min',
      badge3: 'Adorno / imán / broche',
      heroCtaPdf: '↓ Descargar patrón PDF',
      heroCtaSteps: 'Tutorial paso a paso',
      heroImgAlt:
        'Ovejita de fieltro crema y caramelo con lazo rosa colgada en el árbol de Navidad',
      heroCaption: 'Ovejita de fieltro terminada (~10–11 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Una plantilla, cuatro ideas',
      ideasTitle: '4 ideas que puedes hacer con este patrón',
      ideasDesc:
        'Convierte la misma plantilla sencilla en cuatro detalles diferentes según el cierre que elijas.',
      idea1Title: 'Adorno para el árbol o colgante',
      idea1Text:
        'Coloca una lazada de cinta fina o cordel en la costura superior para crear un adorno ligero e irrompible.',
      idea2Title: 'Imán de nevera',
      idea2Text:
        'Pega un imán plano en la parte trasera o esconde un pequeño imán de neodimio dentro al rellenar.',
      idea3Title: 'Broche para abrigo o bolso',
      idea3Text:
        'Cose una base metálica de broche en la pieza trasera antes de unir ambas capas.',
      idea4Title: 'Llavero o colgante de mochila',
      idea4Text:
        'Añade una tira doblada de fieltro en la parte superior y coloca una anilla o mosquetón.',

      materialsKicker: 'Preparación',
      materialsTitle: 'Materiales necesarios',
      materialsDesc:
        'Materiales mínimos — incluso pequeños retales de fieltro sirven perfectamente.',
      feltRecHtml:
        '<strong>Recomendación:</strong> usa <strong>fieltro rígido coreano o español de 1–1,2 mm</strong>. Mantiene limpia la silueta de nube y no forma bolitas.',
      mat1: 'Fieltro crema y beige caramelo de 1–1,2 mm',
      mat2: 'Retales de fieltro blanco y negro para los ojos',
      mat3: 'Hilo de bordar a tono + hilo negro para la boca',
      mat4: 'Un poco de relleno suave (fibra hueca)',
      mat5: 'Cinta fina o cordón (12–15 cm) para colgar',
      mat6: 'Cinta rosa de lunares (1–1,5 cm) para el lazo',
      mat7: 'Colorete seco o pastel para las mejillas (opcional)',
      mat8: 'Tijeras afiladas, aguja fina y marcador borrable',
      swatchTitle: 'Paleta de fieltro y cinta',
      sw1: 'Fieltro crema',
      sw2: 'Fieltro caramelo',
      sw3: 'Fieltro blanco',
      sw4: 'Fieltro negro',
      sw5: 'Cinta rosa',

      pdfKicker: 'Plantilla gratuita · 1 hoja A4',
      pdfTitle: 'Piezas del patrón e impresión 1:1',
      pdfDesc:
        'Las 6 piezas están colocadas a escala real 1:1 en una sola hoja A4 — sin pegar hojas.',
      piecesHeading: '6 piezas en la hoja A4',
      piece1: '<span><strong>Cuerpo nube</strong> — 2 pzas. (fieltro crema)</span>',
      piece2: '<span><strong>Flequillo</strong> — 1 pza. (fieltro crema)</span>',
      piece3: '<span><strong>Carita</strong> — 1 pza. (fieltro caramelo)</span>',
      piece4: '<span><strong>Orejas</strong> — 2 o 4 pzas. (fieltro caramelo)</span>',
      piece5: '<span><strong>Patitas</strong> — 4 pzas. por pares (fieltro caramelo)</span>',
      piece6: '<span><strong>Ojos</strong> — 2 óvalos blancos y 2 pupilas negras</span>',
      printHeading: 'Ajustes de impresión 1:1',
      printQuoteHtml:
        'Elige <strong>«Tamaño real» (100%)</strong> y desactiva «Ajustar a la página». Comprueba con una regla el <strong>cuadrado de prueba de 5×5 cm</strong>.',
      pdfPill1: 'Formato A4 · 1 hoja',
      pdfPill2: 'Escala 1:1',
      pdfPill3: 'Sin margen de costura',
      pdfPill4: 'Altura ~10–11 cm',
      downloadBtn: '↓ Descargar patrón PDF (A4, 1 hoja)',
      printHelpLead: '¿Necesitas ayuda con la impresora?',
      printHelpLink: 'Guía para imprimir PDF A4 →',
      noPrinterSummary: '¿No tienes impresora en casa? 3 formas fáciles de calcar el patrón',
      noPrinterItem1: '<strong>Calcar desde la pantalla del portátil o tablet:</strong> abre el PDF, apoya una regla en la pantalla y ajusta el zoom hasta que el cuadrado de prueba de 5×5 cm mida exactamente 5 cm. Sube el brillo al máximo, coloca papel vegetal o una hoja fina y traza suavemente con lápiz sin apretar.',
      noPrinterItem2: '<strong>Dibujar con medidas:</strong> las piezas rectangulares y pequeñas son fáciles de trazar con regla en papel cuadriculado (2 cuadros = 1 cm).',
      noPrinterItem3: '<strong>Imprimir en una copistería:</strong> guarda el PDF en tu móvil — la mayoría de patrones de muñecos ocupan solo 1–2 hojas A4.',

      stepsKicker: 'Tutorial · 7 pasos fáciles',
      stepsTitle: 'Instrucciones paso a paso',
      stepsDesc: 'Fácil incluso para principiantes — sin máquina de coser.',
      stepsNoticeHtml:
        '<strong>Antes de empezar:</strong> el fieltro no necesita márgenes de costura. Corta justo por la línea y cose a mano por el derecho.',
      step1Title: 'Corta todas las piezas',
      step1Text:
        'Marca los contornos y corta sin margen. Usa tijeras pequeñas para ojos, pupilas y orejas.',
      step2Title: 'Monta la carita',
      step2Text:
        'Cose los óvalos blancos en la parte superior de la carita y fija las pupilas negras encima.',
      step3Title: 'Da vida a la mirada y borda la sonrisa',
      step3Text:
        'Haz una puntadita blanca de brillo en cada pupila y borda la nariz en Y con 2 hebras de hilo negro.',
      step4Title: 'Cose la cara y el flequillo al cuerpo',
      step4Text:
        'Centra la carita en la pieza delantera del cuerpo y cósela alrededor; después añade el flequillo encima.',
      step5Title: 'Une las patitas (y orejas dobles)',
      step5Text:
        'Cose las patitas por pares siguiendo la curva inferior y dejando abierto el borde superior.',
      step6Title: 'Cose el cuerpo y rellena',
      step6Text:
        'Une ambas caras del cuerpo colocando orejas, patitas y cinta entre las capas. Cose con punto festón, deja 3–4 cm para rellenar suavemente y cierra.',
      step7Title: 'Añade el lazo rosa y el rubor',
      step7Text:
        'Ata un lacito con la cinta rosa de lunares, cóselo junto a la oreja y aplica un toque suave de rubor en las mejillas.',

      tipsKicker: 'Trucos de costura',
      tipsTitle: '3 consejos para un acabado perfecto',
      tip1Badge: 'Consejo 1',
      tip1Title: 'Sujeta piezas pequeñas con una gota de pegamento',
      tip1Text: 'Una gotita en el centro evita que los ojos se muevan al coser.',
      tip2Badge: 'Consejo 2',
      tip2Title: 'Esconde los nudos entre capas',
      tip2Text: 'Saca la aguja por dentro de las capas antes de cortar el hilo.',
      tip3Badge: 'Consejo 3',
      tip3Title: 'Haz una colección de regalo',
      tip3Text: 'Cose 4 o 5 ovejitas en una tarde cambiando el color del lazo.',

      faqKicker: 'Preguntas frecuentes',
      faqTitle: 'FAQ',
      faq1Q: '¿Sirve fieltro blando?',
      faq1A: 'Sí, solo rellena sin apretar demasiado y haz puntadas algo más juntas (2–3 mm).',
      faq2Q: '¿Puedo pegar los ojos con silicona caliente?',
      faq2A: 'Para adorno de árbol sí, aunque cosido a mano queda más limpio y duradero.',
      faq3Q: '¿Cuánto tiempo lleva coser una ovejita?',
      faq3A: 'Unos 30 minutos la primera vez y 15–20 minutos las siguientes.',

      morePatternsTitle: 'Más patrones gratis',
      more1Tag: 'PDF A4 · 4 tamaños',
      more1Name: 'Cojín oveja y alfiletero (Bouclé y Fieltro) →',
      more1Desc: 'Ovejita esponjosa en 4 tamaños — desde alfiletero de 8 cm hasta cojín de 46 cm.',
      more2Tag: 'PDF A4 · 3 tamaños',
      more2Name: 'Cojín oveja cuadrado de bouclé y pana →',
      more2Desc: 'Cojín decorativo de 30, 40 o 45 cm con carita de pana.',
      more3Tag: 'Catálogo · CraftyNook Home',
      more3Name: 'Todos los patrones y consejos →',
      more3Desc: 'Volver a la página principal de CraftyNook Home.',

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
        'Filz-Schaf Anhänger (Symbol 2027): Kostenloses PDF-Schnittmuster (1 A4-Blatt) | CraftyNook Home',
      pageDescription:
        'Lade das kostenlose 1:1-A4-PDF-Schnittmuster für ein flaches Filz-Schaf herunter (1 Blatt ohne Kleben). Schritt-für-Schritt-Nähanleitung von Hand in 20–30 Minuten.',
      ogTitle:
        'Filz-Schaf (Symbol 2027): Kostenloses 1-Blatt-A4-PDF & Schritt-für-Schritt-Anleitung',
      ogDescription:
        'Nähe in 20–30 Minuten von Hand ein süßes Filz-Schaf als Christbaumanhänger, Magnet oder Brosche. Inklusive A4-PDF 1:1.',
      twitterTitle:
        'Filz-Schaf — Kostenloses A4-PDF-Schnittmuster | CraftyNook Home',
      twitterDescription:
        'Kostenloses 1:1-A4-PDF und Handnähanleitung in 20–30 Minuten.',

      brandSub: 'Kostenlose Schnittmuster & Nähen',
      navCatalog: '← Alle Schnittmuster',
      navMaterials: 'Material',
      navPdf: 'PDF-Vorlage',
      navSteps: 'Nähanleitung',
      navFaq: 'FAQ',

      heroBack: '← Alle CraftyNook Home Schnittmuster',
      heroKicker: 'Kostenloses PDF-Schnittmuster · Symbol 2027',
      heroTitle:
        'Filz-Schaf — Symbol 2027: Kostenloses A4-PDF (1 Blatt) & Anleitung',
      heroLead:
        'Dieses flache Filz-Schaf wird komplett von Hand genäht — ganz ohne Nähmaschine in nur 20–30 Minuten. Alle Teile passen auf ein einziges A4-Blatt ohne Zusammenkleben (~10–11 cm hoch).',
      badge1: '1 A4-Blatt ohne Kleben',
      badge2: 'Handgenäht in 20–30 Min.',
      badge3: 'Anhänger / Magnet / Brosche',
      heroCtaPdf: '↓ PDF-Schnittmuster laden',
      heroCtaSteps: 'Schritt-für-Schritt-Anleitung',
      heroImgAlt:
        'Flaches Filz-Schaf in Creme und Karamell mit rosa Schleife am Weihnachtsbaum',
      heroCaption: 'Fertiges Filz-Schaf (~10–11 cm)',
      heroMediaPill: 'PDF A4 · 1:1',

      ideasKicker: 'Eine Vorlage, vier Ideen',
      ideasTitle: '4 Ideen für dieses Schnittmuster',
      ideasDesc:
        'Aus einer einfachen Vorlage entstehen vier liebevolle Geschenkideen.',
      idea1Title: 'Christbaumanhänger oder Deko-Anhänger',
      idea1Text:
        'Lege oben eine Schlaufe aus schmalem Satinband oder Kordel mit in die Naht ein.',
      idea2Title: 'Kühlschrankmagnet',
      idea2Text:
        'Klebe einen flachen Magneten auf die Rückseite oder verstecke einen kleinen Neodym-Magneten beim Stopfen.',
      idea3Title: 'Brosche für Mantel oder Tasche',
      idea3Text:
        'Nähe eine Broschennadel auf das Rückteil, bevor beide Lagen verbunden werden.',
      idea4Title: 'Schlüssel- oder Taschenanhänger',
      idea4Text:
        'Nähe oben eine kurze Filzschlaufe ein und befestige einen Schlüsselring oder Karabiner.',

      materialsKicker: 'Vorbereitung',
      materialsTitle: 'Benötigtes Material',
      materialsDesc:
        'Nur wenige Grundmaterialien — auch kleine Filzreste eignen sich wunderbar.',
      feltRecHtml:
        '<strong>Material-Tipp:</strong> verwende <strong>festen koreanischen oder spanischen Bastelfilz (1–1,2 mm)</strong>. So bleibt die Wolkenform stabil und fusselfrei.',
      mat1: 'Fester Filz in Creme und Karamell (1–1,2 mm)',
      mat2: 'Kleine Reste weißer und schwarzer Filz für die Augen',
      mat3: 'Passendes Stickgarn + schwarzes Garn für den Mund',
      mat4: 'Etwas Füllwatte für sanftes Volumen',
      mat5: 'Schmales Band oder Kordel (12–15 cm) als Aufhänger',
      mat6: 'Rosa Ripsband mit Punkten (1–1,5 cm) für die Schleife',
      mat7: 'Trockenes Rouge oder Pastell für die Bäckchen (optional)',
      mat8: 'Scharfe Schere, feine Nadel und selbstlöschender Markierstift',
      swatchTitle: 'Filz- & Bandpalette',
      sw1: 'Cremefilz',
      sw2: 'Karamellfilz',
      sw3: 'Weißer Filz',
      sw4: 'Schwarzer Filz',
      sw5: 'Rosa Schleifenband',

      pdfKicker: 'Kostenlose Vorlage · 1 A4-Blatt',
      pdfTitle: 'Schnittteile & 1:1-Druckanleitung',
      pdfDesc:
        'Alle 6 Teile liegen im echten Maßstab 1:1 auf einem einzigen A4-Blatt — kein Kleben nötig.',
      piecesHeading: '6 Teile auf dem A4-Blatt',
      piece1: '<span><strong>Wolkenkörper</strong> — 2× (Cremefilz)</span>',
      piece2: '<span><strong>Stirnlocke</strong> — 1× (Cremefilz)</span>',
      piece3: '<span><strong>Gesicht</strong> — 1× (Karamellfilz)</span>',
      piece4: '<span><strong>Ohren</strong> — 2× oder 4× (Karamellfilz)</span>',
      piece5: '<span><strong>Beinchen</strong> — 4× paarweise (Karamellfilz)</span>',
      piece6: '<span><strong>Augen</strong> — 2 weiße Ovale & 2 schwarze Pupillen</span>',
      printHeading: '1:1-Druckeinstellungen',
      printQuoteHtml:
        'Wähle im Druckmenü <strong>„Tatsächliche Größe“ (100 %)</strong> ohne „An Seite anpassen“ und miss das <strong>5×5-cm-Kontrollquadrat</strong> mit dem Lineal nach.',
      pdfPill1: 'A4 · 1 Blatt',
      pdfPill2: 'Maßstab 1:1',
      pdfPill3: 'Ohne Nahtzugabe',
      pdfPill4: 'Höhe ~10–11 cm',
      downloadBtn: '↓ PDF-Schnittmuster laden (A4, 1 Blatt)',
      printHelpLead: 'Hilfe beim Drucken nötig?',
      printHelpLink: 'Anleitung für A4-PDF-Druck →',
      noPrinterSummary: 'Kein Drucker zu Hause? 3 einfache Wege, das Schnittmuster zu übertragen',
      noPrinterItem1: '<strong>Vom Laptop- oder Tablet-Bildschirm abpausen:</strong> PDF öffnen, Lineal an den Bildschirm halten und so zoomen, dass das Kontrollquadrat 5×5 cm exakt 5 cm misst. Helligkeit auf Maximum stellen, Transparentpapier oder dünnes Papier auflegen und die Linien sanft mit Bleistift ohne Druck nachzeichnen.',
      noPrinterItem2: '<strong>Nach Maßen aufzeichnen:</strong> einfache rechteckige und kleine Teile lassen sich leicht mit Lineal auf Karopapier übertragen (2 Kästchen = 1 cm).',
      noPrinterItem3: '<strong>Im Copyshop ausdrucken:</strong> PDF auf dem Handy speichern — die meisten Schnittmuster für Stofftiere brauchen nur 1–2 A4-Blätter.',

      stepsKicker: 'Anleitung · 7 einfache Schritte',
      stepsTitle: 'Schritt-für-Schritt-Nähanleitung',
      stepsDesc:
        'Anfängerfreundlich von Hand genäht — ganz ohne Nähmaschine.',
      stepsNoticeHtml:
        '<strong>Wichtig vorab:</strong> Filz franst nicht aus, daher ohne Nahtzugabe exakt auf der Linie ausschneiden und rechtsseitig von Hand nähen.',
      step1Title: 'Filzteile ausschneiden',
      step1Text:
        'Übertrage die Konturen auf Filz und schneide exakt an der Linie entlang. Für winzige Teile eignet sich eine kleine Stickschere.',
      step2Title: 'Gesicht zusammensetzen',
      step2Text:
        'Nähe die weißen Augenovale oben aufs Gesicht und befestige die schwarzen Pupillen darauf.',
      step3Title: 'Lichtpunkte & Lächeln sticken',
      step3Text:
        'Setze je einen kurzen weißen Stich als Lichtpunkt und sticke das Y-Näschen mit 2 Fäden schwarzem Garn.',
      step4Title: 'Gesicht & Locke aufnähen',
      step4Text:
        'Nähe das fertige Gesicht mittig auf den Vorderkörper und setze die cremefarbene Locke leicht überlappend darüber.',
      step5Title: 'Beinchen (und doppelte Ohren) nähen',
      step5Text:
        'Lege die Beinchen paarweise aufeinander und nähe entlang der unteren Rundung; die Oberkante bleibt offen.',
      step6Title: 'Körper schließen & leicht füllen',
      step6Text:
        'Lege Vorder- und Rückteil aufeinander, schiebe Ohren, Beinchen und Aufhängeschlaufe dazwischen und umstich den Rand im Schlingstich. Durch eine 3–4 cm Öffnung locker füllen und schließen.',
      step7Title: 'Rosa Schleife & Bäckchen',
      step7Text:
        'Binde eine kleine Schleife aus rosa Band, nähe sie am Ohr an und betone die Bäckchen bei Bedarf leicht mit Rouge.',

      tipsKicker: 'Profi-Tipps',
      tipsTitle: '3 Tipps für ein sauberes Ergebnis',
      tip1Badge: 'Tipp 1',
      tip1Title: 'Kleinteile mit einem Punkt Kleber fixieren',
      tip1Text: 'Ein winziger Tropfen Textilkleber in der Mitte verhindert Verrutschen.',
      tip2Badge: 'Tipp 2',
      tip2Title: 'Knoten zwischen den Filzlagen verstecken',
      tip2Text: 'Ziehe den Faden am Ende ins Innere, bevor du ihn abschneidest.',
      tip3Badge: 'Tipp 3',
      tip3Title: 'Kleine Geschenkserie nähen',
      tip3Text: 'An einem Abend entstehen 4–5 Schäfchen mit verschiedenen Schleifenfarben.',

      faqKicker: 'Gut zu wissen',
      faqTitle: 'Häufige Fragen',
      faq1Q: 'Kann man auch weichen Filz verwenden?',
      faq1A: 'Ja, fülle dann nur locker und mache etwas engere Schlingstiche (2–3 mm).',
      faq2Q: 'Darf man die Augen mit Heißkleber befestigen?',
      faq2A: 'Für Baumanhänger möglich, aber handgenäht hält es dauerhafter und hinterlässt keine Flecken.',
      faq3Q: 'Wie lange dauert das Nähen?',
      faq3A: 'Etwa 30 Minuten beim ersten Schaf, danach 15–20 Minuten pro Stück.',

      morePatternsTitle: 'Weitere kostenlose Schnittmuster',
      more1Tag: 'PDF A4 · 4 Größen',
      more1Name: 'Schaf-Kissen & Nadelkissen (Bouclé & Filz) →',
      more1Desc: 'Kuschelschaf in 4 Größen — vom 8-cm-Nadelkissen bis zum 46-cm-Kissen.',
      more2Tag: 'PDF A4 · 3 Größen',
      more2Name: 'Quadratisches Schaf-Kissen aus Bouclé & Kord →',
      more2Desc: 'Dekokissen in 30, 40 oder 45 cm mit Kordgesicht.',
      more3Tag: 'Katalog · CraftyNook Home',
      more3Name: 'Alle kostenlosen Schnittmuster →',
      more3Desc: 'Zurück zur CraftyNook Home Startseite.',

      footerPrivacy: 'Datenschutzerklärung',
      footerNote: 'Kostenlose Schnittmuster für den privaten Gebrauch',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'CraftyNook Home auf Pinterest öffnen',
      backToTop: 'Nach oben ↑'
    }
  };

  let currentLang = 'ru';

  function normalizeLang(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const short = raw.trim().toLowerCase().slice(0, 2);
    return SUPPORTED_LANGS.includes(short) ? short : null;
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = normalizeLang(params.get('lang'));
    if (fromUrl) return fromUrl;

    try {
      const saved = normalizeLang(window.localStorage.getItem(STORAGE_LANG_KEY));
      if (saved) return saved;
    } catch (_) {
      // Игнорируем ограничения приватного режима
    }

    const browserLangs = Array.isArray(navigator.languages) && navigator.languages.length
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
            pattern: 'felt-sheep',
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
          ym(YM_COUNTER_ID, 'reachGoal', 'open_no_printer', { page: 'felt-sheep' });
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
