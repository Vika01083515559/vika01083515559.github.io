/* ==========================================================================
   Слонёнок из фетра: 3 образа — RU / EN + интерактив образов + цели Метрики
   Версия: v1.0.2
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.0.2';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en'];

  const LOOKS = {
    cream: {
      ru: {
        shades: 'молочный + тауп + пыльно-розовый',
        tip: 'Аксессуар: розовый бантик на макушку, тауп-сердечко на ушко и пыльно-розовое сердечко в хобот.',
      },
      en: {
        shades: 'cream + taupe + dusty pink',
        tip: 'Accessory: dusty pink bow on top, tiny taupe heart on the ear, and pink heart in the trunk.',
      },
    },
    grey: {
      ru: {
        shades: 'светло-серый + нежно-розовый + тауп',
        tip: 'Аксессуар: сшейте шляпку из таупа с молочной лентой, молочное сердечко на ушко и розовое в хобот.',
      },
      en: {
        shades: 'light grey + soft pink + taupe',
        tip: 'Accessory: taupe mini hat with a cream band, tiny cream heart on the ear, and pink heart in the trunk.',
      },
    },
    pink: {
      ru: {
        shades: 'пыльно-розовый + молочный + тауп',
        tip: 'Аксессуар: молочная корона на макушку, маленький галстук-бант под хобот и молочное сердечко в хобот.',
      },
      en: {
        shades: 'dusty pink + cream + taupe',
        tip: 'Accessory: cream crown on top, optional bow-tie under the trunk, and a cream heart in the trunk.',
      },
    },
  };

  const I18N = {
    ru: {
      htmlLang: 'ru',
      pageTitle: 'Слонёнок из фетра: 3 образа — бесплатная выкройка PDF (1 лист A4) | CraftyNook Home',
      pageDescription:
        'Бесплатная выкройка слонёнка из фетра PDF A4 (масштаб 1:1, 1 лист без склейки). 3 образа на выбор: молочный с бантиком, серый в шляпке и розовый в короне.',
      brandSub: '← Все выкройки PDF',
      heroImgAlt: 'Три слонёнка из фетра: молочный с розовым бантиком, серый в шляпке и розовый в короне с сердечками',
      heroTitle: 'Слонёнок из фетра: 3 образа — бесплатная выкройка PDF (1 лист A4)',
      tag1: '1 лист A4 (1:1)',
      tag2: 'Рост ~13 см',
      tag3: 'Шьётся вручную',
      lookLabel: 'Выберите образ слонёнка',
      lookCreamBtn: 'Молочный с бантиком',
      lookGreyBtn: 'Серый в шляпке',
      lookPinkBtn: 'Розовый в короне',
      shadesPrefix: 'Оттенки фетра:',
      materialsTitle: 'Материалы (на 1 слонёнка)',
      matFeltName: 'Жёсткий фетр 1–1,2 мм:',
      matEyes: '<strong>Бусины / глазки 5–6 мм:</strong> 2 шт. чёрные',
      matThread: '<strong>Мулине:</strong> в тон фетра и белое',
      matFill: '<strong>Холлофайбер:</strong> немного для набивки',
      pdfKicker: 'Бесплатная векторная выкройка',
      pdfTitle: 'Скачать PDF на 1 лист A4 (1:1)',
      pdfPieces:
        'На листе без припусков: голова с хоботом (2), туловище (2), внешние и внутренние ушки (по 2), 2 сердечка, бантик, шляпка с лентой и корона.',
      pdfNote:
        '<strong>Памятка:</strong> Печать 100% (Реальный размер) · сверить контрольный квадрат <strong>5×5 см</strong>.',
      downloadBtn: '↓ Скачать бесплатный PDF (A4, 1:1)',
      noPrinterSummary: 'Нет принтера дома? 3 простых способа перевести выкройку',
      noPrinterItem1: '<strong>Обвести с экрана ноутбука или планшета:</strong> откройте PDF, приложите линейку к экрану и настройте масштаб так, чтобы контрольный квадрат 5×5 см стал ровно 5 см. Включите максимальную яркость, приложите кальку или тонкий лист бумаги и мягко обведите контуры карандашом без нажима.',
      noPrinterItem2: '<strong>Начертить по размерам:</strong> простые прямоугольные и мелкие детали легко перенести по линейке на лист в клеточку (2 клетки = 1 см).',
      noPrinterItem3: '<strong>Распечатать в копицентре:</strong> сохраните PDF на телефон — большинство выкроек игрушек занимают всего 1–2 листа A4.',
      stepsTitle: 'Пошив в 5 коротких шагов',
      step1: '<strong>Раскрой без припусков.</strong> Перенесите контуры на фетр исчезающим маркером и вырежьте детали строго по линии.',
      step2: '<strong>Мордочка и ушки.</strong> Пришейте глазки 5–6 мм, вышейте 3 короткие складки на хоботе, затем пришейте внутренние ушки и маленькое сердечко.',
      step3: '<strong>Сшивание и набивка.</strong> Сшейте половинки головы и туловища обмёточным швом, оставив отверстия 2–3 см, мягко набейте холлофайбером и зашейте.',
      step4: '<strong>Сборка слонёнка.</strong> Соедините голову с туловищем потайными стежками и симметрично пришейте ушки по бокам головы.',
      step5: '<strong>Аксессуар и сердечко.</strong> Закрепите выбранный аксессуар (бантик, шляпку или корону) и вложите большое сердечко в изгиб хобота.',
      faqSummary: 'Советы и частые вопросы (FAQ)',
      faq1Q: 'Какой фетр лучше выбрать?',
      faq1A: 'Оптимально подходит жёсткий корейский фетр 1–1,2 мм: он ровно держит край, не скатывается и не растягивается при набивке. Мягкий фетр тоже подойдёт, если шить чуть более частыми стежками (2–3 мм).',
      faq2Q: 'Можно ли изменить размер (брелок 9 см / игрушка 13 см)?',
      faq2A: 'Да: в масштабе 100% получится игрушка ~13 см, а при печати 70% — компактный брелок ~9 см (глазки-бусины лучше взять 4–5 мм).',
      faq3Q: 'Чем заменить бусины для малышей?',
      faq3A: 'Для самых маленьких безопаснее вышить глазки чёрным мулине (французскими узелками или гладью) либо пришить маленькие кружочки диаметром 5 мм из чёрного фетра.',
      moreTitle: 'Другие бесплатные выкройки',
      more1Tag: 'PDF A4 · 1 лист',
      more1Name: 'Парные сердечки из фетра →',
      more1Desc: 'Два сердечка, которые держатся за ручки: шьются вручную за 20 минут.',
      more2Tag: 'PDF A4 · 1 лист',
      more2Name: 'Овечка из фетра — символ 2027 →',
      more2Desc: 'Милая подвеска ~10–11 см с бантиком без швейной машинки.',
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
      pageTitle: 'Felt Baby Elephant: 3 Looks — Free Printable PDF Pattern (1 A4 Sheet) | CraftyNook Home',
      pageDescription:
        'Free 1:1 scale A4 PDF felt baby elephant pattern (1 sheet, no taping). Choose from 3 cozy looks: cream with a bow, grey in a mini hat, or pink in a crown.',
      brandSub: '← All PDF Patterns',
      heroImgAlt: 'Three handmade felt baby elephants: cream with a pink bow, grey wearing a mini hat, and pink wearing a crown holding hearts',
      heroTitle: 'Felt Baby Elephant: 3 Looks — Free PDF Pattern (1 A4 Sheet)',
      tag1: '1 A4 Sheet (1:1)',
      tag2: 'Height ~13 cm (5 in)',
      tag3: 'Hand-sewn',
      lookLabel: 'Choose your elephant look',
      lookCreamBtn: 'Cream with Bow',
      lookGreyBtn: 'Grey in Mini Hat',
      lookPinkBtn: 'Pink in Crown',
      shadesPrefix: 'Felt shades:',
      materialsTitle: 'Materials (for 1 elephant)',
      matFeltName: 'Stiff felt 1–1.2 mm:',
      matEyes: '<strong>Bead eyes 5–6 mm:</strong> 2 black pieces',
      matThread: '<strong>Embroidery floss:</strong> matching + white',
      matFill: '<strong>Polyfill stuffing:</strong> small handful',
      pdfKicker: 'Free Vector Pattern',
      pdfTitle: 'Download 1-Sheet A4 PDF (1:1)',
      pdfPieces:
        'No seam allowance included: head with trunk (2), body (2), outer & inner ears (2 each), 2 hearts, bow, hat with band, and crown.',
      pdfNote:
        '<strong>Print tip:</strong> Print at 100% (Actual Size) · check the <strong>5×5 cm (2"×2")</strong> test square.',
      downloadBtn: '↓ Download Free PDF (A4, 1:1)',
      noPrinterSummary: 'No printer at home? 3 easy ways to trace this pattern',
      noPrinterItem1: '<strong>Trace from a laptop or tablet screen:</strong> open the PDF, hold a ruler to the screen, and zoom until the 5×5 cm / 2×2" test square measures exact size. Turn brightness to max, lay tracing paper or thin printer paper over the screen, and lightly trace the lines with a pencil without pressing hard.',
      noPrinterItem2: '<strong>Draft by measurements:</strong> simple rectangular and small pieces are easy to draw with a ruler on graph paper (2 squares = 1 cm or 1/4" grid paper).',
      noPrinterItem3: '<strong>Print at a copy shop:</strong> save the PDF to your phone — most toy patterns take just 1–2 sheets of A4/Letter paper.',
      stepsTitle: '5 Quick Sewing Steps',
      step1: '<strong>Cut with no seam allowance.</strong> Trace the pieces with a disappearing pen and cut right along the lines.',
      step2: '<strong>Face & ears.</strong> Sew on the 5–6 mm bead eyes, stitch 3 tiny trunk creases, then attach inner ears and the small ear heart.',
      step3: '<strong>Stitch & stuff.</strong> Blanket-stitch the head and body pairs leaving a 2–3 cm opening, stuff softly with polyfill, and close.',
      step4: '<strong>Assemble.</strong> Join the head to the body with ladder stitches and sew both ears symmetrically to the sides.',
      step5: '<strong>Accessory & heart.</strong> Attach your chosen accessory (bow, hat, or crown) and tuck the larger heart into the trunk curl.',
      faqSummary: 'Tips & FAQ',
      faq1Q: 'Which felt works best?',
      faq1A: 'Stiff felt (1–1.2 mm) works best because it keeps crisp edges, resists pilling, and holds the ears and accessories nicely. Soft felt also works if you keep stitches slightly closer (2–3 mm).',
      faq2Q: 'Can I resize it (9 cm keychain vs 13 cm toy)?',
      faq2A: 'Yes: print at 100% for a ~13 cm (5") plush, or at 70% for a cute ~9 cm (3.5") keychain using 4–5 mm bead eyes.',
      faq3Q: 'What can I use instead of bead eyes for babies?',
      faq3A: 'Embroider the eyes with black floss (French knots or satin stitch) or sew on tiny 5 mm black felt circles.',
      moreTitle: 'More Free Printable Patterns',
      more1Tag: 'PDF A4 · 1 Sheet',
      more1Name: 'Felt Hearts Holding Hands →',
      more1Desc: 'Two sweet felt hearts hand-sewn in 20 minutes from a single A4 page.',
      more2Tag: 'PDF A4 · 1 Sheet',
      more2Name: 'Felt Sheep Ornament →',
      more2Desc: 'A cozy ~10–11 cm keepsake sheep with a bow, sewn completely by hand.',
      more3Tag: 'PDF A4 · 4 Sizes',
      more3Name: 'Bouclé Sheep Pillow →',
      more3Desc: 'Cloud-shaped sheep pattern in 4 sizes, from 8 cm pincushion to 46 cm pillow.',
      pinterestAria: 'Open CraftyNook Home profile on Pinterest',
      footerPrivacy: 'Privacy Policy',
      footerNote: 'Free patterns for personal, non-commercial crafting',
      backToTop: 'Back to top ↑',
    },
  };

  let currentLang = 'ru';
  let currentLook = 'cream';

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

  function renderLook() {
    const lookData = (LOOKS[currentLook] || LOOKS.cream)[currentLang];
    const shadesEl = document.getElementById('look-shades-text');
    const tipEl = document.getElementById('look-tip-text');
    const matFeltEl = document.getElementById('mat-felt');

    if (shadesEl) shadesEl.textContent = lookData.shades;
    if (tipEl) tipEl.textContent = lookData.tip;
    if (matFeltEl) {
      matFeltEl.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = I18N[currentLang].matFeltName;
      matFeltEl.appendChild(strong);
      matFeltEl.appendChild(document.createTextNode(' ' + lookData.shades));
    }

    document.querySelectorAll('.look-tab[data-look]').forEach((btn) => {
      const active = btn.dataset.look === currentLook;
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

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Кнопки Дзена показываются строго только при lang=ru
    const isRu = currentLang === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    const versionEl = document.getElementById('app-version');
    if (versionEl) versionEl.textContent = APP_VERSION;

    renderLook();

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

    document.querySelectorAll('.look-tab[data-look]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentLook = btn.dataset.look;
        renderLook();
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'builder_interact', { page: 'felt-elephant' });
        }
      });
    });

    const pdfBtn = document.getElementById('download-pdf-btn');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'download_pdf', {
            pattern: 'felt-elephant',
            look: currentLook,
            lang: currentLang,
          });
        }
      });
    }

    document.querySelectorAll('[data-dzen-link]').forEach((link) => {
      link.addEventListener('click', () => {
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'click_dzen', { page: 'felt-elephant' });
        }
      });
    });

    const noPrinterBox = document.getElementById('no-printer-box');
    if (noPrinterBox) {
      noPrinterBox.addEventListener('toggle', () => {
        if (noPrinterBox.open && typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'open_no_printer', { page: 'felt-elephant' });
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
