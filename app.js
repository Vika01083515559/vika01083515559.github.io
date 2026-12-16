/* ==========================================================================
   CraftyNook Home — Логика каталога, статей-советов, RU/EN и фильтров
   Версия: v1.1.13
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.1.13';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en'];

  // Ссылка на профиль Pinterest. После смены ника достаточно заменить адрес здесь
  // (и при желании в атрибутах href в HTML-файлах для работы без JavaScript).
  const PINTEREST_PROFILE_URL = 'https://www.pinterest.com/craftynookhome/';
  const DZEN_CHANNEL_URL = 'https://dzen.ru/id/6b1dd7db43a3a02f49623752';

  const I18N = {
    ru: {
      htmlLang: 'ru',
      pageTitle: 'CraftyNook Home — Бесплатные PDF-выкройки и советы по шитью',
      pageDescription:
        'Бесплатные проверенные PDF-выкройки A4 в масштабе 1:1 (подушки-овечки и мягкие игрушки) и практичные лайфхаки по шитью букле, вельвета и фетра.',
      ogTitle: 'CraftyNook Home — Бесплатные PDF-выкройки, шитьё и уютные советы для дома',
      ogDescription:
        'Простые и проверенные выкройки подушек-овечек в формате PDF A4 (1:1) и понятные советы по работе с букле, вельветом и фетром.',

      brandSub: 'Бесплатные PDF-выкройки, шитьё и вязание для уютного дома',
      pinterestHeader: 'Pinterest',
      pinterestFooter: 'Наш Pinterest',
      pinterestAria: 'Открыть профиль CraftyNook Home в Pinterest',

      heroKicker: 'PDF A4 · Масштаб 1:1 · Бесплатно',
      heroTitle: 'Уютные выкройки для дома, которые легко сшить за вечер',
      heroLead:
        'Здесь собраны простые и проверенные выкройки подушек и мягких игрушек в формате PDF A4 (масштаб 1:1) и практичные советы по работе с капризными тканями. Выбирайте проект, печатайте листы на обычном домашнем принтере и шейте в удовольствие — без регистрации и сложных расчётов.',
      heroImgAlt:
        'Уютный рабочий стол рукодельницы сверху: кремовое букле, бежевый вельвет, моток хлопковой пряжи, деревянный крючок, винтажные ножницы, деревянные пуговицы, игольница и чашка чая',

      catalogTitle: 'Каталог выкроек и советов',
      catalogDesc:
        'Выбирайте готовые PDF-выкройки или читайте короткие швейные лайфхаки, которые помогут сшить изделие аккуратно с первого раза.',
      tabAll: 'Все',
      tabPatterns: 'Выкройки и мастер-классы',
      tabTips: 'Полезные советы и лайфхаки',
      emptyCatalog: 'В этом разделе пока нет материалов.',
      cardMetaAria: 'Особенности выкройки',

      groupPatternsTitle: 'Выкройки и мастер-классы',
      groupPatternsSub: 'Готовые PDF A4 с проверочным квадратом 5×5 см',
      groupTipsTitle: 'Лайфхаки по шитью',
      groupTipsSub: 'Практичные шпаргалки для работы с букле, вельветом и PDF-выкройками',

      benefitsTitle: 'Почему наши выкройки удобны',
      benefitsDesc:
        'Каждая выкройка продумана так, чтобы её было комфортно распечатать, склеить и сшить дома с первого раза.',
      benefit1Title: 'Точный масштаб 1:1',
      benefit1Text:
        'На каждом листе есть проверочный квадрат 5×5 см (2×2"), чтобы вы сразу убедились в правильности печати.',
      benefit2Title: 'Печать на домашнем принтере',
      benefit2Text:
        'Все лекала разбиты под стандартные листы A4 — не нужен плоттер или поход в типографию.',
      benefit3Title: 'Пошаговые инструкции',
      benefit3Text:
        'Подробные этапы работы, списки материалов и советы по аккуратной обработке каждой детали.',
      benefit4Title: 'Бесплатно и без регистрации',
      benefit4Text:
        'Открывайте мастер-класс и сразу скачивайте нужный размер PDF без подписок и паролей.',

      backToCatalog: '← Назад в каталог CraftyNook Home',
      footerNote:
        'Все выкройки и мастер-классы предоставляются бесплатно и предназначены исключительно для личного творчества.'
    },
    en: {
      htmlLang: 'en',
      pageTitle: 'CraftyNook Home — Free Printable PDF Patterns & Sewing Tips',
      pageDescription:
        'Free tested 1:1 scale A4 PDF patterns for cozy sheep pillows and plush toys, plus practical sewing tips for bouclé, corduroy, felt, and home printing.',
      ogTitle: 'CraftyNook Home — Free Printable PDF Patterns & Cozy Sewing Tips',
      ogDescription:
        'Simple, tested A4 PDF patterns (1:1 scale) for handmade sheep pillows and practical sewing tricks for bouclé, corduroy, and felt.',

      brandSub: 'Free Printable PDF Patterns — Cozy Sewing & Crochet for Home',
      pinterestHeader: 'Pinterest',
      pinterestFooter: 'Follow on Pinterest',
      pinterestAria: 'Open CraftyNook Home profile on Pinterest',

      heroKicker: 'PDF A4 · 1:1 Scale · Free Access',
      heroTitle: 'Cozy Handmade Patterns You Can Easily Make in an Evening',
      heroLead:
        'Welcome to a curated collection of simple, tested patterns for pillows and soft toys in printable PDF A4 format (true 1:1 scale), paired with practical sewing tips. Print the sheets on any home printer, check the test square, and enjoy stress-free crafting with clear step-by-step instructions.',
      heroImgAlt:
        'Overhead view of a cozy craft table with folded cream bouclé, warm beige corduroy, cotton yarn ball, wooden crochet hook, brass scissors, wooden buttons, pincushion, and a mug of tea',

      catalogTitle: 'Patterns & Sewing Tips Catalog',
      catalogDesc:
        'Browse ready-to-print A4 PDF patterns or read quick practical sewing guides to get neat results on your very first try.',
      tabAll: 'All',
      tabPatterns: 'Patterns & Tutorials',
      tabTips: 'Sewing Tips & Tricks',
      emptyCatalog: 'No items in this section yet.',
      cardMetaAria: 'Pattern highlights',

      groupPatternsTitle: 'Patterns & Tutorials',
      groupPatternsSub: 'Ready-to-print A4 PDFs with a 5×5 cm (2×2") test square',
      groupTipsTitle: 'Sewing Tips & Tricks',
      groupTipsSub: 'Practical cheat sheets for bouclé, corduroy, felt, and 1:1 PDF printing',

      benefitsTitle: 'Why Our Patterns Are Easy to Use',
      benefitsDesc:
        'Every pattern is designed for comfortable home printing and smooth, enjoyable crafting from start to finish.',
      benefit1Title: 'True 1:1 Scale',
      benefit1Text:
        'Each pattern includes a 5×5 cm (2×2") test square so you can verify exact print size in seconds.',
      benefit2Title: 'Home Printer Friendly',
      benefit2Text:
        'All templates are formatted for standard A4 sheets — no copy shop or wide-format plotter required.',
      benefit3Title: 'Step-by-Step Guides',
      benefit3Text:
        'Clear instructions, material checklists, and helpful tips so every stitch turns out neat.',
      benefit4Title: 'Free, No Sign-Up',
      benefit4Text:
        'Open any tutorial and download your PDF pattern right away with zero accounts or forms.',

      backToCatalog: '← Back to CraftyNook Home Catalog',
      footerNote:
        'All patterns and tutorials are free and intended for personal, non-commercial crafting only.'
    }
  };

  let currentLang = 'ru';
  let currentCategory = 'all';

  function readStoredLang() {
    try {
      const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
      return SUPPORTED_LANGS.includes(saved) ? saved : null;
    } catch (err) {
      console.warn('localStorage недоступен для чтения языка:', err);
      return null;
    }
  }

  function saveStoredLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch (err) {
      console.warn('localStorage недоступен для сохранения языка:', err);
    }
  }

  // Приоритет определения языка:
  // 1) URL-параметр ?lang=ru или ?lang=en
  // 2) Сохранённый выбор в localStorage
  // 3) Язык браузера (navigator.language: ru -> русский, иначе -> английский)
  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase().trim();
      if (SUPPORTED_LANGS.includes(urlLang)) {
        return urlLang;
      }
    } catch (err) {
      console.warn('Не удалось прочитать параметр lang из URL:', err);
    }

    const stored = readStoredLang();
    if (stored) {
      return stored;
    }

    const navLang = String(navigator.language || navigator.userLanguage || '').toLowerCase();
    return navLang.startsWith('ru') ? 'ru' : 'en';
  }

  function formatCount(count, category, lang) {
    if (lang === 'en') {
      if (category === 'patterns') {
        return count === 1 ? 'Showing 1 pattern' : `Showing ${count} patterns`;
      }
      if (category === 'tips') {
        return count === 1 ? 'Showing 1 sewing tip' : `Showing ${count} sewing tips`;
      }
      return count === 1 ? 'Showing 1 item' : `Showing ${count} items`;
    }

    const mod10 = count % 10;
    const mod100 = count % 100;
    const isOne = mod10 === 1 && mod100 !== 11;
    const isFew = mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14);

    if (category === 'patterns') {
      const word = isOne ? 'выкройка' : isFew ? 'выкройки' : 'выкроек';
      return `Показано: ${count} ${word}`;
    }
    if (category === 'tips') {
      const word = isOne ? 'совет' : isFew ? 'совета' : 'советов';
      return `Показано: ${count} ${word}`;
    }
    const word = isOne ? 'материал' : isFew ? 'материала' : 'материалов';
    return `Показано: ${count} ${word}`;
  }

  function buildLocalizedHref(baseHref, lang) {
    let cleanBase = baseHref.split('#')[0];
    const hash = baseHref.includes('#') ? `#${baseHref.split('#')[1]}` : '';
    if (window.location.protocol === 'file:' && cleanBase.endsWith('/')) {
      cleanBase += 'index.html';
    }
    const separator = cleanBase.includes('?') ? '&' : '?';
    return `${cleanBase}${separator}lang=${encodeURIComponent(lang)}${hash}`;
  }

  function updateMetaTag(selector, value) {
    const el = document.querySelector(selector);
    if (el && typeof value === 'string') {
      el.setAttribute('content', value);
    }
  }

  function applyPinterestLinks() {
    document.querySelectorAll('[data-pinterest-link]').forEach((link) => {
      link.setAttribute('href', PINTEREST_PROFILE_URL);
    });
  }

  function applyDzenLinks() {
    document.querySelectorAll('[data-dzen-link]').forEach((link) => {
      link.setAttribute('href', DZEN_CHANNEL_URL);
      link.addEventListener('click', () => {
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'click_dzen');
        }
      });
    });
  }

  function updateLocalizedLinks(lang) {
    document.querySelectorAll('a[data-base-href]').forEach((link) => {
      const baseHref = link.getAttribute('data-base-href');
      if (baseHref) {
        link.setAttribute('href', buildLocalizedHref(baseHref, lang));
      }
    });
  }

  function applyFilter(category) {
    currentCategory = category || 'all';

    document.querySelectorAll('.filter-tab[data-filter]').forEach((btn) => {
      const isActive = btn.dataset.filter === currentCategory;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    const cards = document.querySelectorAll('.pattern-card');
    if (!cards.length) {
      return;
    }

    let visibleCount = 0;
    cards.forEach((card) => {
      const cardCat = card.dataset.category || '';
      const shouldShow = currentCategory === 'all' || cardCat === currentCategory;
      card.classList.toggle('is-hidden', !shouldShow);
      if (shouldShow) {
        visibleCount += 1;
      }
    });

    document.querySelectorAll('.catalog-group[data-group]').forEach((group) => {
      const visibleInGroup = group.querySelectorAll('.pattern-card:not(.is-hidden)').length;
      group.classList.toggle('is-hidden', visibleInGroup === 0);
    });

    const emptyEl = document.getElementById('catalog-empty');
    if (emptyEl) {
      emptyEl.hidden = visibleCount > 0;
    }

    const countEl = document.getElementById('catalog-count');
    if (countEl) {
      countEl.textContent = formatCount(visibleCount, currentCategory, currentLang);
    }
  }

  function applyLanguage(lang, persistChoice) {
    const normalized = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
    currentLang = normalized;
    const t = I18N[normalized];

    if (persistChoice) {
      saveStoredLang(normalized);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', normalized);
        window.history.replaceState({}, '', url.toString());
      } catch (err) {
        console.warn('Не удалось обновить URL-параметр lang:', err);
      }
    }

    // Обновление <html lang>, <title>, <meta name="description"> и Open Graph
    // Если на странице (например, в /tips/*.html) заданы data-title-ru / data-title-en на <body>, используем их
    const body = document.body;
    const customTitle = body ? body.getAttribute(normalized === 'ru' ? 'data-title-ru' : 'data-title-en') : null;
    const customDesc = body ? body.getAttribute(normalized === 'ru' ? 'data-desc-ru' : 'data-desc-en') : null;

    document.documentElement.lang = t.htmlLang;
    document.title = customTitle || t.pageTitle;
    updateMetaTag('meta[name="description"]', customDesc || t.pageDescription);
    updateMetaTag('meta[property="og:title"]', customTitle || t.ogTitle);
    updateMetaTag('meta[property="og:description"]', customDesc || t.ogDescription);

    // Статичные тексты по словарю data-i18n
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.textContent = t[key];
      }
    });

    // Локализуемые aria-label и alt у статичных элементов
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.dataset.i18nAria;
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('aria-label', t[key]);
      }
    });

    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.dataset.i18nAlt;
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('alt', t[key]);
      }
    });

    // Локализуемые тексты карточек и страниц советов через data-ru / data-en
    const textAttr = normalized === 'ru' ? 'data-ru' : 'data-en';
    document.querySelectorAll('[data-ru][data-en]').forEach((el) => {
      const val = el.getAttribute(textAttr);
      if (val !== null) {
        el.textContent = val;
      }
    });

    const altAttr = normalized === 'ru' ? 'data-alt-ru' : 'data-alt-en';
    document.querySelectorAll('[data-alt-ru][data-alt-en]').forEach((el) => {
      const val = el.getAttribute(altAttr);
      if (val !== null) {
        el.setAttribute('alt', val);
      }
    });

    // Состояние кнопок переключателя языка
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const isActive = btn.dataset.lang === normalized;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    // Блок и ссылка на Дзен отображаются только при активном русском языке
    const isRu = normalized === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    // Динамическая подстановка ?lang=ru или ?lang=en ко всем ссылкам каталога и навигации
    updateLocalizedLinks(normalized);

    // Обновление счётчика карточек в текущей категории
    applyFilter(currentCategory);
  }

  function init() {
    applyPinterestLinks();
    applyDzenLinks();

    const versionEl = document.getElementById('app-version');
    if (versionEl) {
      versionEl.textContent = APP_VERSION;
    }

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyLanguage(btn.dataset.lang, true);
      });
    });

    document.querySelectorAll('.filter-tab[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFilter(btn.dataset.filter);
      });
    });

    const initialLang = detectInitialLang();
    applyLanguage(initialLang, false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
