/* ==========================================================================
   CraftyNook Home — Логика каталога, статей-советов, RU/EN и фильтров
   Версия: v1.1.14
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.1.16';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'es', 'de'];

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
       heroCta: 'Смотреть выкройки ↓',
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
      footerPrivacy: 'Политика конфиденциальности',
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
      heroCta: 'Browse Patterns ↓',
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
      footerPrivacy: 'Privacy Policy',
      footerNote:
        'All patterns and tutorials are free and intended for personal, non-commercial crafting only.'
    },
    fr: {
      htmlLang: 'fr',
      pageTitle: 'CraftyNook Home — Patrons PDF gratuits et astuces couture',
      pageDescription:
        'Patrons PDF A4 gratuits à l’échelle 1:1 (coussins moutons, doudous et créations en feutrine) et conseils pratiques pour coudre la bouclette, le velours et la feutrine.',
      ogTitle: 'CraftyNook Home — Patrons PDF gratuits et couture cosy pour la maison',
      ogDescription:
        'Patrons PDF A4 testés à l’échelle 1:1 et astuces simples pour coudre facilement des coussins et petits objets faits main.',

      brandSub: 'Patrons PDF gratuits — Couture et crochet pour un intérieur cosy',
      pinterestHeader: 'Pinterest',
      pinterestFooter: 'Notre Pinterest',
      pinterestAria: 'Ouvrir le profil CraftyNook Home sur Pinterest',

      heroKicker: 'PDF A4 · Échelle 1:1 · Gratuit',
      heroTitle: 'Des patrons cosy faciles à coudre en une soirée',
      heroLead:
        'Découvrez une sélection de patrons PDF A4 testés (échelle réelle 1:1) pour coussins et créations en feutrine, accompagnés d’astuces couture pratiques. Imprimez sur votre imprimante domestique, vérifiez le carré test et cousez à votre rythme sans inscription.',
      heroCta: 'Voir les patrons ↓',
      heroImgAlt:
        'Vue de dessus d’un atelier couture chaleureux : tissu bouclette crème, velours côtelé beige, pelote de coton, crochet en bois, ciseaux, boutons et tasse de thé',

      catalogTitle: 'Catalogue des patrons et conseils',
      catalogDesc:
        'Choisissez un patron PDF A4 prêt à imprimer ou consultez nos astuces pratiques pour réussir vos coutures dès le premier essai.',
      tabAll: 'Tout voir',
      tabPatterns: 'Patrons & Tutoriels',
      tabTips: 'Conseils & Astuces',
      emptyCatalog: 'Aucun article dans cette catégorie pour le moment.',
      cardMetaAria: 'Points forts du patron',

      groupPatternsTitle: 'Patrons & Tutoriels',
      groupPatternsSub: 'PDF A4 prêts à imprimer avec carré de contrôle 5×5 cm',
      groupTipsTitle: 'Conseils & Astuces couture',
      groupTipsSub: 'Guides pratiques pour la bouclette, le velours côtelé, la feutrine et l’impression 1:1',

      benefitsTitle: 'Pourquoi nos patrons sont si simples',
      benefitsDesc:
        'Chaque modèle est conçu pour une impression facile à la maison et un moment créatif agréable du début à la fin.',
      benefit1Title: 'Échelle exacte 1:1',
      benefit1Text:
        'Chaque patron inclut un carré de contrôle 5×5 cm pour vérifier immédiatement les dimensions imprimées.',
      benefit2Title: 'Impression maison A4',
      benefit2Text:
        'Tous les gabarits sont adaptés aux feuilles A4 standard — aucun traceur ni imprimeur requis.',
      benefit3Title: 'Pas à pas illustrés',
      benefit3Text:
        'Instructions claires, liste de matériel et astuces pour des finitions soignées.',
      benefit4Title: 'Gratuit et sans compte',
      benefit4Text:
        'Ouvrez le tutoriel et téléchargez directement le PDF sans inscription ni formulaire.',

      backToCatalog: '← Retour au catalogue CraftyNook Home',
      footerPrivacy: 'Politique de confidentialité',
      footerNote:
        'Tous les patrons et tutoriels sont gratuits et réservés à un usage personnel.'
    },
    es: {
      htmlLang: 'es',
      pageTitle: 'CraftyNook Home — Patrones PDF gratis y consejos de costura',
      pageDescription:
        'Patrones PDF A4 gratuitos a escala 1:1 (cojines oveja y proyectos en fieltro) y consejos prácticos para coser bouclé, pana y fieltro en casa.',
      ogTitle: 'CraftyNook Home — Patrones PDF gratuitos y costura para el hogar',
      ogDescription:
        'Patrones PDF A4 probados a escala 1:1 y trucos sencillos para coser cojines y adornos hechos a mano.',

      brandSub: 'Patrones PDF gratuitos — Costura y ganchillo para un hogar acogedor',
      pinterestHeader: 'Pinterest',
      pinterestFooter: 'Nuestro Pinterest',
      pinterestAria: 'Abrir perfil de CraftyNook Home en Pinterest',

      heroKicker: 'PDF A4 · Escala 1:1 · Gratis',
      heroTitle: 'Patrones acogedores fáciles de coser en una tarde',
      heroLead:
        'Aquí encontrarás patrones PDF A4 probados (escala real 1:1) para cojines y adornos de fieltro, junto con consejos prácticos de costura. Imprime en casa, comprueba el cuadrado de prueba y disfruta cosiendo sin registros.',
      heroCta: 'Ver patrones ↓',
      heroImgAlt:
        'Vista superior de una mesa de costura acogedora con bouclé crema, pana beige, ovillo de algodón, aguja de madera, tijeras, botones y taza de té',

      catalogTitle: 'Catálogo de patrones y consejos',
      catalogDesc:
        'Elige un patrón PDF A4 listo para imprimir o lee nuestras guías prácticas para lograr acabados impecables a la primera.',
      tabAll: 'Todos',
      tabPatterns: 'Patrones y Tutoriales',
      tabTips: 'Consejos y Trucos',
      emptyCatalog: 'Todavía no hay elementos en esta sección.',
      cardMetaAria: 'Detalles del patrón',

      groupPatternsTitle: 'Patrones y Tutoriales',
      groupPatternsSub: 'PDF A4 listos para imprimir con cuadrado de prueba de 5×5 cm',
      groupTipsTitle: 'Consejos y Trucos de costura',
      groupTipsSub: 'Guías prácticas para trabajar con bouclé, pana, fieltro e impresión 1:1',

      benefitsTitle: 'Por qué nuestros patrones son tan fáciles',
      benefitsDesc:
        'Cada diseño está pensado para imprimirse cómodamente en casa y disfrutar cada puntada de principio a fin.',
      benefit1Title: 'Escala exacta 1:1',
      benefit1Text:
        'Cada patrón incluye un cuadrado de prueba de 5×5 cm para comprobar el tamaño exacto al instante.',
      benefit2Title: 'Impresora doméstica A4',
      benefit2Text:
        'Todas las plantillas están preparadas para hojas A4 estándar — sin copisterías ni plóter.',
      benefit3Title: 'Guías paso a paso',
      benefit3Text:
        'Instrucciones claras, lista de materiales y trucos útiles para que todo quede perfecto.',
      benefit4Title: 'Gratis y sin registro',
      benefit4Text:
        'Abre cualquier tutorial y descarga el PDF al momento, sin cuentas ni formularios.',

      backToCatalog: '← Volver al catálogo de CraftyNook Home',
      footerPrivacy: 'Política de privacidad',
      footerNote:
        'Todos los patrones y tutoriales son gratuitos y solo para uso personal no comercial.'
    },
    de: {
      htmlLang: 'de',
      pageTitle: 'CraftyNook Home — Kostenlose PDF-Schnittmuster & Nähtipps',
      pageDescription:
        'Kostenlose geprüfte A4-PDF-Schnittmuster im Maßstab 1:1 (Schaf-Kissen & Filzprojekte) sowie praktische Nähtipps für Bouclé, Kord und Filz.',
      ogTitle: 'CraftyNook Home — Kostenlose PDF-Schnittmuster & gemütliche Nähtipps',
      ogDescription:
        'Einfache, geprüfte A4-PDF-Schnittmuster im Maßstab 1:1 für handgemachte Kissen und Filzdeko.',

      brandSub: 'Kostenlose PDF-Schnittmuster — Nähen & Häkeln für ein gemütliches Zuhause',
      pinterestHeader: 'Pinterest',
      pinterestFooter: 'Unser Pinterest',
      pinterestAria: 'CraftyNook Home Profil auf Pinterest öffnen',

      heroKicker: 'PDF A4 · Maßstab 1:1 · Kostenlos',
      heroTitle: 'Gemütliche Schnittmuster, die an einem Abend gelingen',
      heroLead:
        'Entdecke einfache, geprüfte PDF-Schnittmuster im Format A4 (Maßstab 1:1) für Kissen und kleine Filzprojekte sowie hilfreiche Nähtipps. Einfach zu Hause ausdrucken, Kontrollquadrat messen und ganz ohne Anmeldung losnähen.',
      heroCta: 'Schnittmuster ansehen ↓',
      heroImgAlt:
        'Draufsicht auf einen gemütlichen Nähtisch mit cremefarbenem Bouclé, beigem Kord, Baumwollgarn, Holzhäkelnadel, Schere, Holzknöpfen und einer Tasse Tee',

      catalogTitle: 'Schnittmuster & Nähtipps',
      catalogDesc:
        'Wähle ein druckfertiges A4-PDF-Schnittmuster oder lies unsere kurzen Nähguides für saubere Ergebnisse beim ersten Versuch.',
      tabAll: 'Alle',
      tabPatterns: 'Schnittmuster & Anleitungen',
      tabTips: 'Nähtipps & Tricks',
      emptyCatalog: 'In diesem Bereich gibt es noch keine Beiträge.',
      cardMetaAria: 'Merkmale des Schnittmusters',

      groupPatternsTitle: 'Schnittmuster & Anleitungen',
      groupPatternsSub: 'Druckfertige A4-PDFs mit 5×5-cm-Kontrollquadrat',
      groupTipsTitle: 'Nähtipps & Tricks',
      groupTipsSub: 'Praktische Tipps für Bouclé, Kord, Filz und 1:1-PDF-Druck',

      benefitsTitle: 'Warum unsere Schnittmuster so praktisch sind',
      benefitsDesc:
        'Jedes Schnittmuster ist für bequemes Drucken zu Hause und entspanntes Nähen von Anfang bis Ende gestaltet.',
      benefit1Title: 'Exakter Maßstab 1:1',
      benefit1Text:
        'Jede Vorlage enthält ein 5×5-cm-Kontrollquadrat zur schnellen Überprüfung der Druckgröße.',
      benefit2Title: 'Heimdrucker-freundlich',
      benefit2Text:
        'Alle Vorlagen sind für Standard-A4-Blätter aufbereitet — kein Copyshop nötig.',
      benefit3Title: 'Schritt-für-Schritt-Guides',
      benefit3Text:
        'Klare Anleitungen, Materiallisten und Profi-Tipps für saubere Nähte.',
      benefit4Title: 'Kostenlos & ohne Anmeldung',
      benefit4Text:
        'Anleitung öffnen und das passende PDF sofort ohne Konto oder Formular herunterladen.',

      backToCatalog: '← Zurück zum CraftyNook Home Katalog',
      footerPrivacy: 'Datenschutzerklärung',
      footerNote:
        'Alle Schnittmuster und Anleitungen sind kostenlos und nur für den privaten Gebrauch bestimmt.'
    }
  };

  let currentLang = 'ru';
  let currentCategory = 'all';

  function normalizeLang(value) {
    if (!value) return null;
    const code = String(value).trim().toLowerCase().slice(0, 2);
    return SUPPORTED_LANGS.includes(code) ? code : null;
  }

  function readStoredLang() {
    try {
      const saved = normalizeLang(window.localStorage.getItem(STORAGE_LANG_KEY));
      return saved;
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
  // 1) URL-параметр ?lang=...
  // 2) Сохранённый выбор в localStorage
  // 3) Язык браузера (navigator.language: ru, en, fr, es, de; для остальных -> en)
  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = normalizeLang(params.get('lang'));
      if (urlLang) {
        return urlLang;
      }
    } catch (err) {
      console.warn('Не удалось прочитать параметр lang из URL:', err);
    }

    const stored = readStoredLang();
    if (stored) {
      return stored;
    }

    const navLang = normalizeLang(navigator.language || navigator.userLanguage || '');
    return navLang || 'en';
  }

  function formatCount(count, category, lang) {
    if (lang === 'ru') {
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

    if (lang === 'fr') {
      if (category === 'patterns') {
        return count === 1 ? 'Affiché : 1 patron' : `Affiché : ${count} patrons`;
      }
      if (category === 'tips') {
        return count === 1 ? 'Affiché : 1 astuce' : `Affiché : ${count} astuces`;
      }
      return count === 1 ? 'Affiché : 1 article' : `Affiché : ${count} articles`;
    }

    if (lang === 'es') {
      if (category === 'patterns') {
        return count === 1 ? 'Mostrando 1 patrón' : `Mostrando ${count} patrones`;
      }
      if (category === 'tips') {
        return count === 1 ? 'Mostrando 1 consejo' : `Mostrando ${count} consejos`;
      }
      return count === 1 ? 'Mostrando 1 elemento' : `Mostrando ${count} elementos`;
    }

    if (lang === 'de') {
      if (category === 'patterns') {
        return count === 1 ? '1 Schnittmuster' : `${count} Schnittmuster`;
      }
      if (category === 'tips') {
        return count === 1 ? '1 Nähtipp' : `${count} Nähtipps`;
      }
      return count === 1 ? '1 Beitrag' : `${count} Beiträge`;
    }

    if (category === 'patterns') {
      return count === 1 ? 'Showing 1 pattern' : `Showing ${count} patterns`;
    }
    if (category === 'tips') {
      return count === 1 ? 'Showing 1 sewing tip' : `Showing ${count} sewing tips`;
    }
    return count === 1 ? 'Showing 1 item' : `Showing ${count} items`;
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
    const privacyLang = lang === 'ru' ? 'ru' : 'en';
    document.querySelectorAll('a[data-base-href]').forEach((link) => {
      const baseHref = link.getAttribute('data-base-href');
      if (baseHref) {
        const targetLang = baseHref.includes('privacy.html') ? privacyLang : lang;
        link.setAttribute('href', buildLocalizedHref(baseHref, targetLang));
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

    const body = document.body;
    const isTipsPage = Boolean(body && body.hasAttribute('data-title-ru'));
    // Статьи в tips/ остаются двуязычными (RU и EN; для FR/ES/DE — EN)
    const dictLang = isTipsPage ? (normalized === 'ru' ? 'ru' : 'en') : normalized;
    const t = I18N[dictLang] || I18N.en;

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

    const customTitle = body ? body.getAttribute(dictLang === 'ru' ? 'data-title-ru' : 'data-title-en') : null;
    const customDesc = body ? body.getAttribute(dictLang === 'ru' ? 'data-desc-ru' : 'data-desc-en') : null;

    document.documentElement.lang = t.htmlLang;
    document.title = customTitle || t.pageTitle;
    updateMetaTag('meta[name="description"]', customDesc || t.pageDescription);
    updateMetaTag('meta[property="og:title"]', customTitle || t.ogTitle);
    updateMetaTag('meta[property="og:description"]', customDesc || t.ogDescription);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.textContent = t[key];
      }
    });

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

    const textAttr = `data-${dictLang}`;
    document.querySelectorAll('[data-ru][data-en]').forEach((el) => {
      const val = el.getAttribute(textAttr) ?? el.getAttribute('data-en');
      if (val !== null) {
        el.textContent = val;
      }
    });

    const altAttr = `data-alt-${dictLang}`;
    document.querySelectorAll('[data-alt-ru][data-alt-en]').forEach((el) => {
      const val = el.getAttribute(altAttr) ?? el.getAttribute('data-alt-en');
      if (val !== null) {
        el.setAttribute('alt', val);
      }
    });

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.value = normalized;
    }

    // Блок и ссылка на Дзен отображаются строго только при активном русском языке
    const isRu = normalized === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    updateLocalizedLinks(normalized);
    applyFilter(currentCategory);
  }

  function init() {
    applyPinterestLinks();
    applyDzenLinks();

    const versionEl = document.getElementById('app-version');
    if (versionEl) {
      versionEl.textContent = APP_VERSION;
    }

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', () => {
        applyLanguage(selectEl.value, true);
      });
    }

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
