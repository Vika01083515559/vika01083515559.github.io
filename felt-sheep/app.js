/* ==========================================================================
   Овечка из фетра — символ 2027 года (CraftyNook Home)
   Переключение языков RU | EN, передача ?lang=, Дзен (RU only) и Яндекс.Метрика
   Версия: v1.1.2
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.1.2';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en'];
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

      footerNote: 'Free printable patterns for personal crafting',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Open CraftyNook Home profile on Pinterest',
      backToTop: 'Back to top ↑'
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
      : [navigator.language || 'ru'];
    for (let i = 0; i < browserLangs.length; i += 1) {
      const detected = normalizeLang(browserLangs[i]);
      if (detected) return detected;
    }
    return 'ru';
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
    const normalized = normalizeLang(lang) || 'ru';
    currentLang = normalized;
    const t = I18N[normalized];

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

    document.querySelectorAll('[data-base-href]').forEach((link) => {
      const base = link.getAttribute('data-base-href');
      if (base) {
        link.setAttribute('href', buildLinkWithLang(base, normalized));
      }
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      const isCurrent = btn.getAttribute('data-lang') === normalized;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    });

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

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.getAttribute('data-lang');
        if (nextLang && nextLang !== currentLang) {
          applyLanguage(nextLang, true);
        }
      });
    });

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

    applyLanguage(detectInitialLang(), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
