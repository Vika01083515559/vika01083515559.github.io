/* ==========================================================================
   Парные сердечки из фетра — бесплатная выкройка PDF A4 (CraftyNook Home)
   Переключение языков RU | EN, передача ?lang=, Дзен (RU only) и Яндекс.Метрика
   Версия: v1.1.13
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.1.13';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en'];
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

      footerNote: 'Free patterns for personal handmade crafting',
      pinterestFooter: 'Pinterest',
      pinterestAria: 'Open CraftyNook Home on Pinterest',
      backToTop: 'Back to top ↑'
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

    applyLanguage(detectInitialLang(), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
