/* ==========================================================================
   Овечка из букле и фетра — интерактивная логика страницы мастер-класса
   Мультиязычность (RU / EN / FR / ES / DE), калькулятор 4 размеров и сохранение прогресса
   Версия: v1.1.16
   ========================================================================== */

(() => {
  'use strict';

  const APP_VERSION = '1.1.16';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_KEY = 'ovechka_podushka_state_v1';
  const GLOBAL_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'es', 'de'];
  const PINTEREST_PROFILE_URL = 'https://www.pinterest.com/craftynookhome/';
  const DZEN_CHANNEL_URL = 'https://dzen.ru/id/6b1dd7db43a3a02f49623752';

  const DEFAULT_FABRIC = 'boucle-cream';
  const DEFAULT_MUZZLE = 'taupe';

  const FABRIC_META = [
    {
      id: 'boucle-cream',
      img: 'images/sheep-boucle-cream-taupe.webp',
      defaultMuzzle: 'taupe',
      muzzleImgs: {
        taupe: 'images/sheep-boucle-cream-taupe.webp',
        cocoa: 'images/sheep-boucle-cream-brown.webp',
        charcoal: 'images/sheep-boucle-cream-charcoal.webp',
        grey: 'assets/sheep-hero.jpg',
      },
      swatch: '#F3E7D4',
      pattern: '',
    },
    { id: 'boucle-caramel', img: 'images/sheep-boucle-beige.webp', defaultMuzzle: 'grey', swatch: '#E7CFB0', pattern: '' },
    { id: 'boucle-chocolate', img: 'images/sheep-boucle-cocoa.webp', defaultMuzzle: 'taupe', swatch: '#B98F6C', pattern: '' },
    { id: 'waffle', img: 'images/sheep-waffle-sage.webp', defaultMuzzle: 'grey', swatch: '#BAC4B6', pattern: 'is-waffle' },
    { id: 'plush-blush', img: 'images/sheep-plush-blush.webp', defaultMuzzle: 'grey', swatch: '#F3D9D1', pattern: '' },
    { id: 'linen', img: 'images/sheep-gingham-beige.webp', defaultMuzzle: 'caramel', swatch: '#E2D4C0', pattern: 'is-linen' },
    { id: 'corduroy', img: 'images/sheep-corduroy-beige.webp', defaultMuzzle: 'grey', swatch: '#D6BE9C', pattern: 'is-corduroy' },
    { id: 'gingham', img: 'images/sheep-gingham-beige.webp', defaultMuzzle: 'caramel', swatch: '#E6D5BE', pattern: 'is-gingham' },
    { id: 'denim', img: 'images/sheep-denim-blue.webp', defaultMuzzle: 'dusty-rose', swatch: '#96B1C4', pattern: 'is-denim' },
  ];
  const FABRIC_MAP = Object.fromEntries(FABRIC_META.map((item) => [item.id, item]));

  const MUZZLE_META = [
    { id: 'grey', swatch: '#8A8784', fallbackImg: 'assets/sheep-hero.jpg' },
    { id: 'caramel', swatch: '#B3906A', fallbackImg: 'images/sheep-gingham-beige.webp' },
    { id: 'cocoa', swatch: '#6C523D', fallbackImg: 'images/sheep-boucle-cream-brown.webp' },
    { id: 'charcoal', swatch: '#414141', fallbackImg: 'images/sheep-boucle-cream-charcoal.webp' },
    { id: 'taupe', swatch: '#9E8C7D', fallbackImg: 'images/sheep-boucle-cream-taupe.webp' },
    { id: 'dusty-rose', swatch: '#A78A84', fallbackImg: 'images/sheep-denim-blue.webp' },
  ];
  const MUZZLE_MAP = Object.fromEntries(MUZZLE_META.map((item) => [item.id, item]));

  function buildRelHref(basePath, lang) {
    let target = basePath;
    if (window.location.protocol === 'file:' && target.endsWith('/')) {
      target += 'index.html';
    }
    return `${target}?lang=${encodeURIComponent(lang)}`;
  }

  // Точные канонические SVG-пути (синхронизированы с PDF-выкройками из scripts/generate_patterns.py)
  const PATHS = {
    bodyStitch: 'M 38.29 15.80 L 39.51 13.69 L 41.01 11.77 L 42.77 10.08 L 44.74 8.65 L 46.89 7.51 L 49.18 6.68 L 51.57 6.17 L 54.00 6.00 L 56.43 6.17 L 58.82 6.68 L 61.11 7.51 L 63.26 8.65 L 65.23 10.08 L 66.99 11.77 L 68.49 13.69 L 69.71 15.80 L 71.83 15.13 L 74.02 14.77 L 76.24 14.72 L 78.45 14.98 L 80.59 15.54 L 82.64 16.40 L 84.54 17.54 L 86.27 18.94 L 87.78 20.56 L 89.05 22.38 L 90.06 24.36 L 90.78 26.46 L 91.19 28.64 L 91.30 30.86 L 91.09 33.07 L 90.58 35.23 L 92.70 36.07 L 94.69 37.20 L 96.50 38.60 L 98.09 40.25 L 99.42 42.11 L 100.48 44.14 L 101.24 46.29 L 101.68 48.54 L 101.80 50.82 L 101.59 53.10 L 101.05 55.33 L 100.21 57.45 L 99.07 59.44 L 97.66 61.24 L 96.01 62.82 L 94.15 64.15 L 94.91 65.80 L 95.48 67.52 L 95.84 69.30 L 95.99 71.10 L 95.94 72.92 L 95.66 74.71 L 95.18 76.46 L 94.50 78.14 L 93.63 79.73 L 92.58 81.21 L 91.36 82.56 L 90.00 83.75 L 88.50 84.78 L 86.89 85.62 L 85.20 86.27 L 83.44 86.72 L 83.96 89.69 L 83.88 92.71 L 83.20 95.65 L 81.96 98.41 L 80.20 100.86 L 77.98 102.91 L 75.41 104.49 L 72.57 105.52 L 69.59 105.98 L 66.57 105.84 L 63.64 105.10 L 60.92 103.80 L 58.51 101.98 L 56.50 99.73 L 54.98 97.12 L 54.00 94.26 L 53.02 97.12 L 51.50 99.73 L 49.49 101.98 L 47.08 103.80 L 44.36 105.10 L 41.43 105.84 L 38.41 105.98 L 35.43 105.52 L 32.59 104.49 L 30.02 102.91 L 27.80 100.86 L 26.04 98.41 L 24.80 95.65 L 24.12 92.71 L 24.04 89.69 L 24.56 86.72 L 22.80 86.27 L 21.11 85.62 L 19.50 84.78 L 18.00 83.75 L 16.64 82.56 L 15.42 81.21 L 14.37 79.73 L 13.50 78.14 L 12.82 76.46 L 12.34 74.71 L 12.06 72.92 L 12.01 71.10 L 12.16 69.30 L 12.52 67.52 L 13.09 65.80 L 13.85 64.15 L 11.99 62.82 L 10.34 61.24 L 8.93 59.44 L 7.79 57.45 L 6.95 55.33 L 6.41 53.10 L 6.20 50.82 L 6.32 48.54 L 6.76 46.29 L 7.52 44.14 L 8.58 42.11 L 9.91 40.25 L 11.50 38.60 L 13.31 37.20 L 15.30 36.07 L 17.42 35.23 L 16.91 33.07 L 16.70 30.86 L 16.81 28.64 L 17.22 26.46 L 17.94 24.36 L 18.95 22.38 L 20.22 20.56 L 21.73 18.94 L 23.46 17.54 L 25.36 16.40 L 27.41 15.54 L 29.55 14.98 L 31.76 14.72 L 33.98 14.77 L 36.17 15.13 Z',
    bodyCut: 'M 36.79 11.99 L 38.33 9.97 L 40.10 8.16 L 42.09 6.57 L 44.25 5.24 L 46.55 4.19 L 48.97 3.42 L 51.47 2.96 L 54.00 2.80 L 56.53 2.96 L 59.03 3.42 L 61.45 4.19 L 63.75 5.24 L 65.91 6.57 L 67.90 8.16 L 69.67 9.97 L 71.21 11.99 L 73.48 11.61 L 75.79 11.50 L 78.09 11.68 L 80.36 12.13 L 82.55 12.86 L 84.64 13.84 L 86.59 15.07 L 88.38 16.53 L 89.98 18.20 L 91.36 20.04 L 92.52 22.05 L 93.42 24.17 L 94.05 26.39 L 94.41 28.67 L 94.49 30.98 L 94.30 33.28 L 96.36 34.47 L 98.27 35.90 L 99.98 37.55 L 101.47 39.41 L 102.73 41.44 L 103.72 43.60 L 104.43 45.88 L 104.86 48.22 L 105.00 50.60 L 104.84 52.98 L 104.39 55.31 L 103.65 57.58 L 102.63 59.74 L 101.36 61.75 L 99.85 63.59 L 98.12 65.23 L 98.64 66.96 L 99.00 68.74 L 99.18 70.54 L 99.18 72.36 L 99.01 74.16 L 98.66 75.94 L 98.15 77.68 L 97.47 79.36 L 96.63 80.96 L 95.64 82.48 L 94.50 83.90 L 93.24 85.19 L 91.85 86.36 L 90.36 87.39 L 88.77 88.27 L 87.11 88.99 L 87.16 91.98 L 86.73 94.94 L 85.82 97.79 L 84.46 100.46 L 82.69 102.87 L 80.55 104.96 L 78.10 106.68 L 75.41 107.97 L 72.54 108.82 L 69.57 109.18 L 66.58 109.07 L 63.65 108.46 L 60.86 107.40 L 58.27 105.89 L 55.97 103.99 L 54.00 101.73 L 52.03 103.99 L 49.73 105.89 L 47.14 107.40 L 44.35 108.46 L 41.42 109.07 L 38.43 109.18 L 35.46 108.82 L 32.59 107.97 L 29.90 106.68 L 27.45 104.96 L 25.31 102.87 L 23.54 100.46 L 22.18 97.79 L 21.27 94.94 L 20.84 91.98 L 20.89 88.99 L 19.23 88.27 L 17.64 87.39 L 16.15 86.36 L 14.76 85.19 L 13.50 83.90 L 12.36 82.48 L 11.37 80.96 L 10.53 79.36 L 9.85 77.68 L 9.34 75.94 L 8.99 74.16 L 8.82 72.36 L 8.82 70.54 L 9.00 68.74 L 9.36 66.96 L 9.88 65.23 L 8.15 63.59 L 6.64 61.75 L 5.37 59.74 L 4.35 57.58 L 3.61 55.31 L 3.16 52.98 L 3.00 50.60 L 3.14 48.22 L 3.57 45.88 L 4.28 43.60 L 5.27 41.44 L 6.53 39.41 L 8.02 37.55 L 9.73 35.90 L 11.64 34.47 L 13.70 33.28 L 13.51 30.98 L 13.59 28.67 L 13.95 26.39 L 14.58 24.17 L 15.48 22.05 L 16.64 20.04 L 18.02 18.20 L 19.62 16.53 L 21.41 15.07 L 23.36 13.84 L 25.45 12.86 L 27.64 12.13 L 29.91 11.68 L 32.21 11.50 L 34.52 11.61 Z',
    muzzle: 'M 37.25 21.60 L 36.98 25.04 L 36.37 28.06 L 35.48 30.86 L 34.35 33.44 L 33.03 35.79 L 31.54 37.88 L 29.92 39.70 L 28.19 41.22 L 26.36 42.43 L 24.43 43.30 L 22.38 43.82 L 20.00 44.00 L 17.62 43.82 L 15.57 43.30 L 13.64 42.43 L 11.81 41.22 L 10.08 39.70 L 8.46 37.88 L 6.97 35.79 L 5.65 33.44 L 4.52 30.86 L 3.63 28.06 L 3.02 25.04 L 2.75 21.60 L 2.87 18.15 L 3.21 15.63 L 3.78 13.44 L 4.58 11.49 L 5.60 9.77 L 6.84 8.26 L 8.29 6.98 L 9.95 5.91 L 11.85 5.08 L 13.99 4.48 L 16.48 4.12 L 20.00 4.00 L 23.52 4.12 L 26.01 4.48 L 28.15 5.08 L 30.05 5.91 L 31.71 6.98 L 33.16 8.26 L 34.40 9.77 L 35.42 11.49 L 36.22 13.44 L 36.79 15.63 L 37.13 18.15 Z',
    ear: 'M 2.00 10.00 L 2.14 10.46 L 2.57 10.98 L 3.27 11.56 L 4.22 12.20 L 5.42 12.88 L 6.83 13.58 L 8.43 14.28 L 10.18 14.94 L 12.06 15.53 L 14.01 16.03 L 16.00 16.41 L 17.99 16.65 L 19.94 16.71 L 21.82 16.60 L 23.57 16.31 L 25.17 15.83 L 26.58 15.17 L 27.78 14.35 L 28.73 13.39 L 29.43 12.32 L 29.86 11.18 L 30.00 10.00 L 29.86 8.82 L 29.43 7.68 L 28.73 6.61 L 27.78 5.65 L 26.58 4.83 L 25.17 4.17 L 23.57 3.69 L 21.82 3.40 L 19.94 3.29 L 17.99 3.35 L 16.00 3.59 L 14.01 3.97 L 12.06 4.47 L 10.18 5.06 L 8.43 5.72 L 6.83 6.42 L 5.42 7.12 L 4.22 7.80 L 3.27 8.44 L 2.57 9.02 L 2.14 9.54 Z',
    bowWings: 'M 16.91 7.03 L 17.52 7.03 L 18.33 6.80 L 19.34 6.35 L 20.56 5.66 L 21.97 4.75 L 23.34 4.09 L 24.66 3.66 L 25.92 3.49 L 27.14 3.55 L 28.08 4.00 L 28.76 4.83 L 29.16 6.03 L 29.30 7.62 L 29.37 9.21 L 29.37 10.79 L 29.30 12.38 L 29.16 13.97 L 28.76 15.17 L 28.08 16.00 L 27.14 16.45 L 25.92 16.51 L 24.66 16.34 L 23.34 15.91 L 21.97 15.25 L 20.56 14.34 L 19.34 13.65 L 18.33 13.20 L 17.52 12.97 L 16.91 12.97 L 16.30 12.97 L 15.70 12.97 L 15.09 12.97 L 14.48 12.97 L 13.67 13.20 L 12.66 13.65 L 11.44 14.34 L 10.03 15.25 L 8.66 15.91 L 7.34 16.34 L 6.08 16.51 L 4.86 16.45 L 3.92 16.00 L 3.24 15.17 L 2.84 13.97 L 2.70 12.38 L 2.63 10.79 L 2.63 9.21 L 2.70 7.62 L 2.84 6.03 L 3.24 4.83 L 3.92 4.00 L 4.86 3.55 L 6.08 3.49 L 7.34 3.66 L 8.66 4.09 L 10.03 4.75 L 11.44 5.66 L 12.66 6.35 L 13.67 6.80 L 14.48 7.03 L 15.09 7.03 L 15.70 7.03 L 16.30 7.03 Z',
    bowTails: 'M 16.00 10.54 L 19.15 11.21 L 27.25 19.94 L 23.88 19.05 L 22.07 23.64 L 16.00 15.46 L 9.93 23.64 L 8.12 19.05 L 4.75 19.94 L 12.85 11.21 Z',
  };

  // Геометрия и PDF-ссылки 4 размеров (единые для всех языков)
  const SIZE_META = {
    XS: { id: 'XS', heightCm: 8, widthCm: 7.6, tiling: { cols: 1, rows: 1 }, pdfUrl: 'assets/patterns/ovechka-XS-8cm-A4.pdf' },
    S: { id: 'S', heightCm: 18, widthCm: 17.2, tiling: { cols: 1, rows: 1 }, pdfUrl: 'assets/patterns/ovechka-S-18cm-A4.pdf' },
    M: { id: 'M', heightCm: 34, widthCm: 32.5, tiling: { cols: 2, rows: 2 }, pdfUrl: 'assets/patterns/ovechka-M-34cm-A4.pdf' },
    L: { id: 'L', heightCm: 46, widthCm: 44.0, tiling: { cols: 3, rows: 2 }, pdfUrl: 'assets/patterns/ovechka-L-46cm-A4.pdf' },
  };

  // Загрузка сохранённого состояния
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          size: SIZE_META[parsed.size] ? parsed.size : 'M',
          fabric: FABRIC_MAP[parsed.fabric] ? parsed.fabric : DEFAULT_FABRIC,
          muzzle: MUZZLE_MAP[parsed.muzzle] ? parsed.muzzle : DEFAULT_MUZZLE,
          lang: SUPPORTED_LANGS.includes(parsed.lang) ? parsed.lang : null,
          materials: parsed.materials || {},
          steps: parsed.steps || {},
          actions: parsed.actions || {},
        };
      }
    } catch (_) {
      // Игнорируем ограничения localStorage
    }
    return { size: 'M', fabric: DEFAULT_FABRIC, muzzle: DEFAULT_MUZZLE, lang: null, materials: {}, steps: {}, actions: {} };
  }

  function saveState(nextState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      if (nextState.lang) {
        localStorage.setItem(GLOBAL_LANG_KEY, nextState.lang);
      }
    } catch (_) {
      // Тихо игнорируем ограничения хранилища
    }
  }

  // Приоритет определения языка:
  // 1) ?lang=...  2) localStorage  3) navigator.language  4) 'en' по умолчанию
  function detectInitialLang(savedLang) {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase().trim().slice(0, 2);
      if (SUPPORTED_LANGS.includes(urlLang)) {
        return urlLang;
      }
    } catch (_) {
      // Игнорируем ошибки URLSearchParams
    }

    try {
      const globalLang = (localStorage.getItem(GLOBAL_LANG_KEY) || '').toLowerCase().trim().slice(0, 2);
      if (SUPPORTED_LANGS.includes(globalLang)) {
        return globalLang;
      }
    } catch (_) {}

    if (savedLang && SUPPORTED_LANGS.includes(savedLang)) {
      return savedLang;
    }

    const navLang = ((navigator.language || navigator.userLanguage || '') + '').toLowerCase();
    const shortCode = navLang.slice(0, 2);
    if (SUPPORTED_LANGS.includes(shortCode)) {
      return shortCode;
    }

    return 'en';
  }

  const state = loadState();
  let currentLang = detectInitialLang(state.lang);

  function getT() {
    const dict = window.SHEEP_I18N || {};
    return dict[currentLang] || dict.en || dict.ru;
  }

  function getFabricT() {
    const dict = window.SHEEP_FABRICS_I18N || {};
    return dict[currentLang] || dict.en || dict.ru;
  }

  function getActiveConstructorData() {
    const fabricMeta = FABRIC_MAP[state.fabric] || FABRIC_MAP[DEFAULT_FABRIC];
    const muzzleMeta = MUZZLE_MAP[state.muzzle] || MUZZLE_MAP[DEFAULT_MUZZLE];
    const ft = getFabricT();
    const fabricText = (ft && ft.body && ft.body[fabricMeta.id]) || {};
    const muzzleText = (ft && ft.muzzle && ft.muzzle[muzzleMeta.id]) || {};
    return { fabricMeta, muzzleMeta, ft, fabricText, muzzleText };
  }

  function resolveConstructorImage(fabricMeta, muzzleMeta, source) {
    if (fabricMeta.muzzleImgs && fabricMeta.muzzleImgs[muzzleMeta.id]) {
      return fabricMeta.muzzleImgs[muzzleMeta.id];
    }
    if (source === 'muzzle') {
      if (fabricMeta.defaultMuzzle === muzzleMeta.id) {
        return fabricMeta.img;
      }
      return muzzleMeta.fallbackImg || fabricMeta.img;
    }
    return fabricMeta.img;
  }

  function renderFabricSwatches() {
    const bodyWrap = document.getElementById('fabric-swatches');
    const muzzleWrap = document.getElementById('muzzle-swatches');
    const ft = getFabricT();
    if (!ft) return;

    setText('fabric-builder-hint', ft.builderHint || '');
    setText('fabric-studio-label', ft.bodyLabel);
    setText('muzzle-studio-label', ft.muzzleLabel);
    setText('builder-size-label', ft.sizeLabel || '');
    setText('fabric-tip-label', ft.tipLabel);

    if (bodyWrap) {
      bodyWrap.setAttribute('aria-label', ft.bodyAria);
      bodyWrap.innerHTML = FABRIC_META.map((f) => {
        const info = (ft.body && ft.body[f.id]) || {};
        const isAct = f.id === state.fabric;
        return `
          <button
            type="button"
            class="fabric-swatch${isAct ? ' is-active' : ''}"
            data-fabric="${f.id}"
            aria-pressed="${isAct}"
            title="${info.name || f.id}"
          >
            <span class="fabric-swatch-dot ${f.pattern}" style="background-color:${f.swatch}"></span>
            <span class="fabric-swatch-name">${info.shortName || info.name || f.id}</span>
          </button>
        `;
      }).join('');

      bodyWrap.querySelectorAll('.fabric-swatch[data-fabric]').forEach((btn) => {
        btn.addEventListener('click', () => setActiveFabric(btn.dataset.fabric, true));
      });
    }

    if (muzzleWrap) {
      muzzleWrap.setAttribute('aria-label', ft.muzzleAria);
      muzzleWrap.innerHTML = MUZZLE_META.map((m) => {
        const info = (ft.muzzle && ft.muzzle[m.id]) || {};
        const isAct = m.id === state.muzzle;
        return `
          <button
            type="button"
            class="fabric-swatch${isAct ? ' is-active' : ''}"
            data-muzzle="${m.id}"
            aria-pressed="${isAct}"
            title="${info.name || m.id}"
          >
            <span class="fabric-swatch-dot" style="background-color:${m.swatch}"></span>
            <span class="fabric-swatch-name">${info.shortName || info.name || m.id}</span>
          </button>
        `;
      }).join('');

      muzzleWrap.querySelectorAll('.fabric-swatch[data-muzzle]').forEach((btn) => {
        btn.addEventListener('click', () => setActiveMuzzle(btn.dataset.muzzle, true));
      });
    }
  }

  function applyConstructorUI(source) {
    const { fabricMeta, muzzleMeta, ft, fabricText, muzzleText } = getActiveConstructorData();

    if (ft) {
      setText('fabric-current-name', fabricText.name || fabricMeta.id);
      setText('muzzle-current-name', muzzleText.name || muzzleMeta.id);
      const tipText = source === 'muzzle' && muzzleText.tip
        ? `${muzzleText.tip} ${fabricText.tip || ''}`.trim()
        : `${fabricText.tip || ''} ${muzzleText.tip || ''}`.trim();
      setText('fabric-tip-text', tipText);
    }

    document.querySelectorAll('.fabric-swatch[data-fabric]').forEach((btn) => {
      const isAct = btn.dataset.fabric === fabricMeta.id;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    document.querySelectorAll('.fabric-swatch[data-muzzle]').forEach((btn) => {
      const isAct = btn.dataset.muzzle === muzzleMeta.id;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    const targetImg = resolveConstructorImage(fabricMeta, muzzleMeta, source);
    const altText = `${fabricText.name || fabricMeta.id} + ${muzzleText.name || muzzleMeta.id}`;
    const heroImg = document.getElementById('hero-main-img');
    if (heroImg && targetImg) {
      const currentSrc = heroImg.getAttribute('src');
      if (currentSrc !== targetImg) {
        heroImg.classList.add('is-switching');
        const nextImg = new Image();
        nextImg.onload = () => {
          heroImg.src = targetImg;
          heroImg.alt = altText;
          heroImg.classList.remove('is-switching');
        };
        nextImg.onerror = () => {
          heroImg.src = targetImg;
          heroImg.alt = altText;
          heroImg.classList.remove('is-switching');
        };
        nextImg.src = targetImg;
      } else {
        heroImg.alt = altText;
      }
    }

    const sizeMeta = SIZE_META[state.size] || SIZE_META.M;
    const sizeData = getT().sizesData[sizeMeta.id];
    if (sizeData) {
      renderMaterials(sizeMeta, sizeData);
    }
  }

  function setActiveFabric(fabricId, trackAnalytics) {
    const meta = FABRIC_MAP[fabricId] || FABRIC_MAP[DEFAULT_FABRIC];
    state.fabric = meta.id;
    if (!(meta.muzzleImgs && meta.muzzleImgs[state.muzzle])) {
      state.muzzle = meta.defaultMuzzle || DEFAULT_MUZZLE;
    }
    if (trackAnalytics) {
      state.actions.fabric = true;
    }
    saveState(state);
    applyConstructorUI('fabric');
    updateProgressUI();

    if (trackAnalytics && typeof ym === 'function') {
      ym(YM_COUNTER_ID, 'reachGoal', 'select_fabric', {
        fabric: state.fabric,
        muzzle: state.muzzle,
        lang: currentLang,
      });
      ym(YM_COUNTER_ID, 'reachGoal', 'builder_interact', { page: 'ovechka-podushka' });
    }
  }

  function setActiveMuzzle(muzzleId, trackAnalytics) {
    const meta = MUZZLE_MAP[muzzleId] || MUZZLE_MAP[DEFAULT_MUZZLE];
    state.muzzle = meta.id;
    if (trackAnalytics) {
      state.actions.muzzle = true;
    }
    saveState(state);
    applyConstructorUI('muzzle');
    updateProgressUI();

    if (trackAnalytics && typeof ym === 'function') {
      ym(YM_COUNTER_ID, 'reachGoal', 'select_muzzle', {
        fabric: state.fabric,
        muzzle: state.muzzle,
        lang: currentLang,
      });
      ym(YM_COUNTER_ID, 'reachGoal', 'builder_interact', { page: 'ovechka-podushka' });
    }
  }

  function fmtNum(num) {
    return currentLang === 'en' ? num.toFixed(1) : num.toFixed(1).replace('.', ',');
  }

  function fmtLen(cm) {
    if (currentLang === 'en') {
      const inches = cm / 2.54;
      return `${cm.toFixed(1)} cm (${inches.toFixed(1)}")`;
    }
    const unit = currentLang === 'ru' ? 'см' : 'cm';
    return `${fmtNum(cm)} ${unit}`;
  }

  function fmtPair(wCm, hCm) {
    if (currentLang === 'en') {
      return `${wCm.toFixed(1)} × ${hCm.toFixed(1)} cm (${(wCm / 2.54).toFixed(1)}" × ${(hCm / 2.54).toFixed(1)}")`;
    }
    const unit = currentLang === 'ru' ? 'см' : 'cm';
    return `${fmtNum(wCm)} × ${fmtNum(hCm)} ${unit}`;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  // Точные размеры всех деталей выкройки под выбранный размер и язык
  function computePieceMetrics(heightCm) {
    const t = getT().patternsSection.pieces;
    const k = heightCm / 100.0;
    const eyesNote = t.eyesNoteTpl
      .replace('{out}', fmtLen(21.2 * k))
      .replace('{w}', fmtLen(17.2 * k))
      .replace('{p}', fmtLen(9.0 * k));

    return [
      { name: t.bodyName, note: t.bodyNote, size: fmtPair(heightCm, heightCm * 0.956) },
      { name: t.muzzleName, note: t.muzzleNote, size: fmtPair(34.5 * k, 40.0 * k) },
      { name: t.eyesName, note: eyesNote, size: `Ø ${fmtLen(21.2 * k)}` },
      { name: t.earsName, note: t.earsNote, size: fmtPair(28.0 * k, 15.2 * k) },
      { name: t.bowName, note: t.bowNote, size: fmtPair(27.0 * k, 13.5 * k) },
    ];
  }

  // Отрисовка визуального сравнения 4 размеров в реальном масштабе
  function renderScaleStage(activeId) {
    const svg = document.getElementById('scale-compare-svg');
    if (!svg) return;

    const tSizes = getT().sizesData;
    const order = ['XS', 'S', 'M', 'L'];
    const maxH = 46;
    const baseY = 162;
    const maxPx = 124;
    const centersX = { XS: 46, S: 118, M: 214, L: 344 };

    let content = `
      <line x1="12" y1="${baseY}" x2="414" y2="${baseY}" stroke="#DDD2C6" stroke-width="1.4" stroke-dasharray="4 3"/>
    `;

    order.forEach((id) => {
      const meta = SIZE_META[id];
      const lbl = tSizes[id].scaleLabel;
      const isAct = id === activeId;
      const pxH = (meta.heightCm / maxH) * maxPx;
      const scale = pxH / 100;
      const cx = centersX[id];
      const tx = cx - 54 * scale;
      const ty = baseY - 106 * scale;

      const fill = isAct ? '#FDF1F4' : '#F4EFE8';
      const stroke = isAct ? '#C9687F' : '#AFA398';
      const strokeW = isAct ? 2.1 / scale : 1.3 / scale;

      content += `
        <g class="scale-silhouette" data-select-size="${id}" role="button" tabindex="0" aria-label="${id} ${lbl}">
          <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">
            <path d="${PATHS.bodyStitch}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW.toFixed(2)}"/>
          </g>
          <text x="${cx}" y="${baseY + 18}" text-anchor="middle" font-size="12.5" font-weight="800" fill="${isAct ? '#AE4F67' : '#625650'}">${id}</text>
          <text x="${cx}" y="${baseY + 34}" text-anchor="middle" font-size="${currentLang === 'en' ? '9.8' : '11.2'}" font-weight="700" fill="${isAct ? '#2B2421' : '#8C7E76'}">${lbl}</text>
        </g>
      `;
    });

    svg.innerHTML = content;
    svg.querySelectorAll('[data-select-size]').forEach((el) => {
      el.addEventListener('click', () => setActiveSize(el.dataset.selectSize, true));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveSize(el.dataset.selectSize, true);
        }
      });
    });
  }

  // Отрисовка интерактивного SVG-превью выкройки
  function renderPatternPreview(meta, sizeData) {
    const svg = document.getElementById('pattern-preview-svg');
    if (!svg) return;

    const svgT = getT().patternsSection.svg;
    const k = meta.heightCm / 100.0;
    const { cols, rows } = meta.tiling;

    let tileOverlay = '';
    if (cols * rows > 1) {
      const boxX = 16;
      const boxY = 14;
      const boxW = 148;
      const boxH = 152;
      tileOverlay += `<rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="none" stroke="#C9687F" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.65"/>`;
      for (let c = 1; c < cols; c++) {
        const lx = boxX + (boxW / cols) * c;
        tileOverlay += `<line x1="${lx}" y1="${boxY}" x2="${lx}" y2="${boxY + boxH}" stroke="#C9687F" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.7"/>`;
      }
      for (let r = 1; r < rows; r++) {
        const ly = boxY + (boxH / rows) * r;
        tileOverlay += `<line x1="${boxX}" y1="${ly}" x2="${boxX + boxW}" y2="${ly}" stroke="#C9687F" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.7"/>`;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const code = String.fromCharCode(65 + r) + (c + 1);
          const tx = boxX + (boxW / cols) * c + 5;
          const ty = r === 0 ? boxY + 11 : boxY + boxH - 4;
          tileOverlay += `<text x="${tx}" y="${ty}" font-size="8.5" font-weight="800" fill="#C9687F" opacity="0.85">${code}</text>`;
        }
      }
    }

    const loopOverlay = meta.id === 'XS'
      ? `<ellipse cx="90" cy="14" rx="5.5" ry="9" fill="none" stroke="#C9687F" stroke-width="1.2" stroke-dasharray="2.5 2"/>
         <text x="100" y="13" font-size="8" font-weight="700" fill="#AE4F67">${svgT.loop}</text>`
      : '';

    const unit = currentLang === 'ru' ? 'см' : 'cm';
    const shortBodyDims = `${fmtNum(meta.heightCm)} × ${fmtNum(meta.widthCm)} ${unit}`;
    const shortEyeD = `${fmtNum(21.2 * k)} ${unit}`;
    const shortMuzzle = `${fmtNum(34.5 * k)} × ${fmtNum(40.0 * k)} ${unit}`;
    const shortEar = `${fmtNum(28.0 * k)} × ${fmtNum(15.2 * k)} ${unit}`;
    const shortBow = `${fmtNum(27.0 * k)} × ${fmtNum(13.5 * k)} ${unit}`;

    svg.innerHTML = `
      <defs>
        <pattern id="craftGrid" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#EAE2D8" stroke-width="0.6"/>
        </pattern>
      </defs>
      <rect x="0" y="0" width="380" height="210" rx="10" fill="#FFFDFB"/>
      <rect x="0" y="0" width="380" height="210" rx="10" fill="url(#craftGrid)"/>

      <!-- Туловище слева -->
      <g transform="translate(22, 20) scale(1.26)">
        <path d="${PATHS.bodyCut}" fill="#FFFFFF" stroke="#2B2421" stroke-width="1.2"/>
        <path d="${PATHS.bodyStitch}" fill="none" stroke="#625650" stroke-width="0.85" stroke-dasharray="3.5 2.5"/>
      </g>
      ${loopOverlay}
      ${tileOverlay}
      <text x="90" y="86" text-anchor="middle" font-size="11" font-weight="800" fill="#2B2421">${svgT.body}</text>
      <text x="90" y="99" text-anchor="middle" font-size="8.8" font-weight="700" fill="#625650">${svgT.bodySubPrefix} · ${shortBodyDims}</text>
      <text x="90" y="111" text-anchor="middle" font-size="7.6" fill="#AE4F67">${sizeData.svgSeamHint}</text>

      <!-- Глаза -->
      <g transform="translate(262, 42)">
        <circle cx="-17" cy="0" r="19" fill="#EAE7E2" stroke="#2B2421" stroke-width="1.2"/>
        <circle cx="17" cy="0" r="19" fill="#EAE7E2" stroke="#2B2421" stroke-width="1.2"/>
        <circle cx="-17" cy="0" r="18" fill="#EAE7E2"/>
        <circle cx="17" cy="0" r="18" fill="#EAE7E2"/>
        <circle cx="-17" cy="0" r="15" fill="#FFFFFF" stroke="#2B2421" stroke-width="0.9"/>
        <circle cx="17" cy="0" r="15" fill="#FFFFFF" stroke="#2B2421" stroke-width="0.9"/>
        <circle cx="-14" cy="1" r="7.5" fill="#2B2421"/>
        <circle cx="14" cy="1" r="7.5" fill="#2B2421"/>
        <circle cx="-16.5" cy="-1.5" r="2.2" fill="#FFFFFF"/>
        <circle cx="11.5" cy="-1.5" r="2.2" fill="#FFFFFF"/>
        <text x="0" y="29" text-anchor="middle" font-size="8.8" font-weight="800" fill="#2B2421">${svgT.eyes} (Ø ${shortEyeD})</text>
      </g>

      <!-- Мордочка -->
      <g transform="translate(202, 82) scale(1.25)">
        <path d="${PATHS.muzzle}" fill="#EAE7E2" stroke="#2B2421" stroke-width="1.05"/>
        <line x1="20" y1="43.5" x2="20" y2="33" stroke="#2B2421" stroke-width="1"/>
        <line x1="20" y1="33" x2="14.5" y2="28.5" stroke="#2B2421" stroke-width="1"/>
        <line x1="20" y1="33" x2="25.5" y2="28.5" stroke="#2B2421" stroke-width="1"/>
      </g>
      <text x="227" y="149" text-anchor="middle" font-size="8.8" font-weight="800" fill="#2B2421">${svgT.muzzle}</text>
      <text x="227" y="160" text-anchor="middle" font-size="8" fill="#625650">${shortMuzzle}</text>

      <!-- Ушко -->
      <g transform="translate(284, 96) scale(2.2)">
        <path d="${PATHS.ear}" fill="#EAE7E2" stroke="#2B2421" stroke-width="0.6"/>
        <path d="${PATHS.ear}" transform="translate(2.4, 2.0) scale(0.84, 0.80)" fill="none" stroke="#FFFFFF" stroke-width="0.6" stroke-dasharray="1.8 1.4"/>
      </g>
      <text x="319" y="142" text-anchor="middle" font-size="8.8" font-weight="800" fill="#2B2421">${svgT.ears}</text>
      <text x="319" y="153" text-anchor="middle" font-size="8" fill="#625650">${shortEar}</text>

      <!-- Бантик -->
      <g transform="translate(288, 160) scale(1.75)">
        <path d="${PATHS.bowTails}" fill="#FBEBED" stroke="#2B2421" stroke-width="0.65"/>
        <path d="${PATHS.bowWings}" fill="#FBEBED" stroke="#2B2421" stroke-width="0.65"/>
        <rect x="14" y="5.8" width="4" height="8.4" fill="#FBEBED" stroke="#2B2421" stroke-width="0.65"/>
      </g>
      <text x="218" y="185" text-anchor="middle" font-size="8.8" font-weight="800" fill="#2B2421">${svgT.bow}</text>
      <text x="218" y="196" text-anchor="middle" font-size="8" fill="#625650">${shortBow}</text>

      <text x="14" y="199" font-size="7.8" font-weight="700" fill="#8C7E76">${svgT.footerNote}</text>
    `;
  }

  // Чек-лист материалов под выбранный размер, ткань, мордочку и язык
  function renderMaterials(meta, sizeData) {
    const tMat = getT().materialsSection;
    const list = document.getElementById('materials-list');
    setText('materials-size-badge', `${tMat.sizeBadgePrefix} ${meta.id} (${sizeData.scaleLabel})`);
    if (!list) return;

    const { ft, fabricText, muzzleText } = getActiveConstructorData();

    list.innerHTML = sizeData.materials
      .map((item) => {
        const checked = Boolean(state.materials[item.id]);
        let itemName = item.name;
        if (item.id === 'mat-body' && fabricText && fabricText.materialName) {
          if (meta.id === 'XS' && ft && ft.xsNoteTpl) {
            itemName = ft.xsNoteTpl.replace('{material}', fabricText.materialName);
          } else {
            itemName = fabricText.materialName;
          }
        } else if (item.id === 'mat-gray-felt' && muzzleText && muzzleText.feltLabel && ft && ft.feltMaterialTpl) {
          itemName = ft.feltMaterialTpl.replace('{color}', muzzleText.feltLabel);
        }
        return `
          <li class="check-item${checked ? ' is-checked' : ''}">
            <label>
              <input type="checkbox" data-mat-id="${item.id}" ${checked ? 'checked' : ''} />
              <span>
                <span class="check-title">${itemName}</span>
                <span class="check-amount">${item.amount}</span>
              </span>
            </label>
            <!-- AFFILIATE_LINK_SLOT -->
          </li>
        `;
      })
      .join('');

    list.querySelectorAll('input[data-mat-id]').forEach((input) => {
      input.addEventListener('change', () => {
        state.materials[input.dataset.matId] = input.checked;
        input.closest('.check-item').classList.toggle('is-checked', input.checked);
        saveState(state);
        updateProgressUI();
      });
    });
  }

  // Рендер блока «Идеи тканей и глазок по размерам» (таблица на ПК / карточки на телефоне)
  function renderIdeasSection() {
    const ideas = getT().ideasSection;
    setText('ideas-kicker', ideas.kicker);
    setText('ideas-title', ideas.title);
    setText('ideas-desc', ideas.desc);
    setText('ideas-col-size', ideas.colSize);
    setText('ideas-col-fabrics', ideas.colFabrics);
    setText('ideas-col-eyes', ideas.colEyes);
    setText('master-tip-title', ideas.masterTipTitle);
    setHtml('master-tip-text', ideas.masterTipHtml);

    const tbody = document.getElementById('ideas-table-body');
    if (!tbody) return;

    tbody.innerHTML = ideas.rows
      .map(
        (row) => `
        <tr>
          <td class="ideas-size-cell">
            <span class="ideas-size-pill">${row.size}</span>
            <span class="ideas-size-purpose">${row.purpose}</span>
          </td>
          <td data-label="${ideas.colFabrics}">${row.fabrics}</td>
          <td data-label="${ideas.colEyes}">${row.eyes}</td>
        </tr>
      `
      )
      .join('');
  }

  // Рендер 7 шагов мастер-класса с сохранением состояния галочек
  function renderStepsSection() {
    const st = getT().stepsSection;
    setText('steps-kicker', st.kicker);
    setText('steps-title', st.title);
    setText('steps-desc', st.desc);
    setText('steps-progress-label', st.progressLabel);
    setText('print-guide-btn', st.printBtn);
    setText('reset-progress-btn', st.resetBtn);

    const list = document.getElementById('steps-list');
    if (!list) return;

    list.innerHTML = st.steps
      .map((step, idx) => {
        const stepId = `step-${idx + 1}`;
        const done = Boolean(state.steps[stepId]);
        return `
          <article class="step-card${done ? ' is-done' : ''}" data-step-id="${stepId}">
            <div class="step-header">
              <div class="step-title-wrap">
                <span class="step-num">${idx + 1}</span>
                <h3 class="step-title">${step.title}</h3>
              </div>
              <button type="button" class="step-check-btn" aria-pressed="${done}">${done ? st.stepDone : st.markStep}</button>
            </div>
            <div class="step-body">${step.bodyHtml}</div>
          </article>
        `;
      })
      .join('');

    list.querySelectorAll('.step-card[data-step-id]').forEach((card) => {
      const id = card.dataset.stepId;
      const btn = card.querySelector('.step-check-btn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const curT = getT().stepsSection;
        const next = !Boolean(state.steps[id]);
        state.steps[id] = next;
        card.classList.toggle('is-done', next);
        btn.setAttribute('aria-pressed', String(next));
        btn.textContent = next ? curT.stepDone : curT.markStep;
        saveState(state);
        updateProgressUI();
      });
    });

    updateProgressUI();
  }

  // Рендер советов по букле и FAQ
  function renderFaqSection() {
    const fq = getT().faqSection;
    setText('faq-kicker', fq.kicker);
    setText('faq-title', fq.title);

    const tipsGrid = document.getElementById('tips-grid');
    if (tipsGrid) {
      tipsGrid.innerHTML = fq.tips
        .map(
          (tip) => `
          <article class="tip-card">
            <h3>${tip.title}</h3>
            <p>${tip.text}</p>
          </article>
        `
        )
        .join('');
    }

    const faqList = document.getElementById('faq-list');
    if (faqList) {
      faqList.innerHTML = fq.faqs
        .map(
          (item, i) => `
          <details class="faq-item"${i === 0 ? ' open' : ''}>
            <summary>${item.q}</summary>
            <div class="faq-answer">${item.a}</div>
          </details>
        `
        )
        .join('');
    }
  }

  // Применение всего выбранного языка к странице
  function applyLanguage(lang, persistChoice) {
    const normalized = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
    currentLang = normalized;

    if (persistChoice) {
      state.lang = normalized;
      saveState(state);
      try {
        if (window.location.protocol.startsWith('http')) {
          const url = new URL(window.location.href);
          url.searchParams.set('lang', normalized);
          window.history.replaceState({}, '', url.toString());
        }
      } catch (_) {
        // Игнорируем ограничения History API
      }
    }

    const t = getT();
    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', t.metaDescription);

    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.value = normalized;
    }

    // Шапка
    const hubLang = normalized === 'ru' ? 'ru' : 'en';
    const brandHomeLink = document.getElementById('brand-home-link');
    if (brandHomeLink) {
      brandHomeLink.href = buildRelHref('../', normalized);
    }
    const backLink = document.getElementById('catalog-back-link');
    if (backLink) {
      backLink.textContent = t.backToCatalog;
      backLink.href = buildRelHref('../', normalized);
    }
    const navCatalog = document.getElementById('nav-catalog');
    if (navCatalog) {
      navCatalog.textContent = t.nav.catalog;
      navCatalog.href = buildRelHref('../', normalized);
    }
    setText('brand-name', t.brandName);
    setText('brand-sub', t.brandSub);
    setText('nav-sizes', t.nav.sizes);
    setText('nav-patterns', t.nav.patterns);
    setText('nav-materials', t.nav.materials);
    setText('nav-ideas', t.nav.ideas);
    setText('nav-steps', t.nav.steps);
    setText('nav-faq', t.nav.faq);
    setText('header-progress-label', t.progressHeaderLabel);

    // Hero
    setText('hero-breadcrumbs', t.hero.breadcrumbs);
    setText('hero-title', t.hero.title);
    if (t.hero.builderCallout) {
      setText('hero-builder-callout-text', t.hero.builderCallout);
    }
    setHtml('hero-lead', t.hero.leadHtml);
    t.hero.specs.forEach((sp, i) => {
      setText(`hero-spec-label-${i}`, sp.label);
      setText(`hero-spec-val-${i}`, sp.value);
    });
    setText('hero-cta-pdf', t.hero.ctaPdf || 'Download PDF ↓');
    setText('hero-cta-primary', t.hero.ctaPrimary);
    setText('hero-cta-secondary', t.hero.ctaSecondary);
    setText('hero-caption', t.hero.caption);
    setText('hero-badge', t.hero.badge);

    // Секция 4 размеров
    setText('sizes-kicker', t.sizesSection.kicker);
    setText('sizes-title', t.sizesSection.title);
    setText('sizes-desc', t.sizesSection.desc);
    setText('kpi-label-dims', t.sizesSection.kpiLabels.dims);
    setText('kpi-label-seam', t.sizesSection.kpiLabels.seam);
    setText('kpi-label-sheets', t.sizesSection.kpiLabels.sheets);
    setText('kpi-label-time', t.sizesSection.kpiLabels.time);
    setText('detail-materials-btn', t.sizesSection.ctaMaterials);
    setText('scale-stage-title', t.sizesSection.scaleTitle);

    ['XS', 'S', 'M', 'L'].forEach((id) => {
      const c = t.sizeCards[id];
      setText(`card-cm-${id}`, c.cmLabel);
      setText(`card-role-${id}`, c.role);
      setText(`card-meta-${id}`, c.meta);
      setText(`card-tag-${id}`, c.tag);

      const p = t.patternsSection.pdfCards[id];
      setText(`pdf-title-${id}`, p.title);
      setText(`pdf-info-${id}`, p.info);
      setText(`pdf-btn-${id}`, p.btn);
    });

    // Секция выкроек A4
    setText('patterns-kicker', t.patternsSection.kicker);
    setText('patterns-title', t.patternsSection.title);
    setHtml('patterns-desc', t.patternsSection.descHtml);
    setText('pattern-pdf-btn', t.patternsSection.downloadSelectedBtn);

    if (t.noPrinter) {
      setText('no-printer-summary', t.noPrinter.summary);
      t.noPrinter.items.forEach((html, idx) => {
        setHtml(`no-printer-item-${idx + 1}`, html);
      });
    }

    // Секция материалов
    setText('materials-kicker', t.materialsSection.kicker);
    setText('materials-title', t.materialsSection.title);
    setText('materials-desc', t.materialsSection.desc);
    setText('checklist-title', t.materialsSection.checklistTitle);
    setText('flatlay-caption-text', t.materialsSection.flatlayCaption);
    t.materialsSection.swatches.forEach((label, i) => {
      setText(`swatch-label-${i}`, label);
    });

    // Другие выкройки, советы + подвал
    if (t.moreSection) {
      setText('more-patterns-title', t.moreSection.title);
      setText('more-square-tag', t.moreSection.squareTag);
      setText('more-square-name', t.moreSection.squareName);
      setText('more-square-desc', t.moreSection.squareDesc);
      setText('more-tip-tag', t.moreSection.tipTag);
      setText('more-tip-name', t.moreSection.tipName);
      setText('more-tip-desc', t.moreSection.tipDesc);
      setText('more-catalog-tag', t.moreSection.catalogTag);
      setText('more-catalog-name', t.moreSection.catalogName);
      setText('more-catalog-desc', t.moreSection.catalogDesc);
    }

    const squareLink = document.getElementById('more-pattern-square');
    if (squareLink) {
      squareLink.href = buildRelHref('../square-sheep-pillow/', normalized);
    }
    const tipLink = document.getElementById('more-pattern-tip');
    if (tipLink) {
      tipLink.href = buildRelHref('../tips/boucle-sewing.html', hubLang);
    }
    const catalogLink = document.getElementById('more-pattern-catalog');
    if (catalogLink) {
      catalogLink.href = buildRelHref('../', normalized);
    }
    const privacyLink = document.getElementById('footer-privacy-link');
    if (privacyLink) {
      privacyLink.href = buildRelHref('../privacy.html', hubLang);
      privacyLink.textContent = t.footer.privacy || 'Privacy Policy';
    }
    const pinterestLink = document.getElementById('footer-pinterest-link');
    if (pinterestLink) {
      pinterestLink.href = PINTEREST_PROFILE_URL;
    }

    setText('footer-brand', t.brandName);
    setText('footer-tagline', t.footer.tagline);
    setText('footer-top-link', t.footer.backToTop);

    const isRu = normalized === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    // Динамические секции
    renderFabricSwatches();
    renderIdeasSection();
    renderStepsSection();
    renderFaqSection();
    setActiveSize(state.size);
    applyConstructorUI('fabric');
    window.dispatchEvent(new CustomEvent('craftynook:langchange', { detail: { lang: normalized } }));
  }

  // Обновление панели активного размера
  function setActiveSize(sizeId, trackAnalytics) {
    const meta = SIZE_META[sizeId] || SIZE_META.M;
    const t = getT();
    const sizeData = t.sizesData[meta.id];

    state.size = meta.id;
    if (trackAnalytics) {
      state.actions.size = true;
    }
    saveState(state);

    if (trackAnalytics && typeof ym === 'function') {
      ym(YM_COUNTER_ID, 'reachGoal', 'select_size', {
        size: meta.id,
        fabric: state.fabric,
        muzzle: state.muzzle,
        lang: currentLang,
      });
      ym(YM_COUNTER_ID, 'reachGoal', 'builder_interact', { page: 'ovechka-podushka' });
    }

    document.querySelectorAll('.size-card[data-size], .builder-size-pill[data-size]').forEach((btn) => {
      const isAct = btn.dataset.size === meta.id;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
      if (btn.classList.contains('builder-size-pill') && t.sizeCards && t.sizeCards[btn.dataset.size]) {
        btn.textContent = `${btn.dataset.size} · ${t.sizeCards[btn.dataset.size].cmLabel}`;
      }
    });

    if (t.sizeCards && t.sizeCards[meta.id]) {
      setText('builder-size-current', `${meta.id} · ${t.sizeCards[meta.id].cmLabel}`);
    }

    document.querySelectorAll('.pdf-tile[data-pdf-size]').forEach((tile) => {
      tile.classList.toggle('is-current', tile.dataset.pdfSize === meta.id);
    });

    setText('detail-title', sizeData.title);
    setText('detail-subtitle', sizeData.subtitle);
    setText('kpi-dims', sizeData.dimsDisplay);
    setText('kpi-seam', sizeData.seamText);
    setText('kpi-sheets', sizeData.sheetsText);
    setText('kpi-time', sizeData.timeText);
    setText('detail-tip-title', sizeData.specialTipTitle);
    setText('detail-tip-text', sizeData.specialTipText);
    setText('pattern-board-title', `${t.patternsSection.boardTitlePrefix} ${meta.id} (${sizeData.dimsDisplay})`);
    setText('pattern-board-sub', sizeData.tilingLabel);

    const downloadBtn = document.getElementById('detail-pdf-btn');
    if (downloadBtn) {
      downloadBtn.href = meta.pdfUrl;
      downloadBtn.dataset.pdfSize = meta.id;
      downloadBtn.setAttribute('download', meta.pdfUrl.split('/').pop());
      downloadBtn.textContent = sizeData.pdfLabel;
    }

    const patternBtn = document.getElementById('pattern-pdf-btn');
    if (patternBtn) {
      patternBtn.href = meta.pdfUrl;
      patternBtn.dataset.pdfSize = meta.id;
      patternBtn.setAttribute('download', meta.pdfUrl.split('/').pop());
    }

    const dimsList = document.getElementById('piece-dims-list');
    if (dimsList) {
      const pieces = computePieceMetrics(meta.heightCm);
      const pT = t.patternsSection.pieces;
      dimsList.innerHTML =
        pieces
          .map(
            (p) => `
          <div class="piece-dim-row">
            <div>
              <div class="piece-dim-name">${p.name}</div>
              <div class="piece-dim-note">${p.note}</div>
            </div>
            <div class="piece-dim-size">${p.size}</div>
          </div>
        `
          )
          .join('') +
        `
          <div class="piece-dim-row">
            <div>
              <div class="piece-dim-name">${pT.bowRectName}</div>
              <div class="piece-dim-note">${pT.bowRectNote}</div>
            </div>
            <div class="piece-dim-size">${sizeData.bowRect}</div>
          </div>
        `;
    }

    renderScaleStage(meta.id);
    renderPatternPreview(meta, sizeData);
    renderMaterials(meta, sizeData);
    updateProgressUI();
  }

  function updateProgressUI() {
    const stepCards = document.querySelectorAll('.step-card[data-step-id]');
    const totalSteps = stepCards.length;
    let doneSteps = 0;
    stepCards.forEach((c) => {
      if (state.steps[c.dataset.stepId]) doneSteps++;
    });

    const actionKeys = ['fabric', 'muzzle', 'size', 'pdf'];
    const doneActions = actionKeys.filter((k) => Boolean(state.actions && state.actions[k])).length;
    const totalCombined = totalSteps + actionKeys.length;
    const headerPct = totalCombined ? Math.round(((doneSteps + doneActions) / totalCombined) * 100) : 0;
    const stepsPct = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0;

    setText('header-progress-text', `${headerPct}%`);
    const headerPill = document.getElementById('header-progress');
    if (headerPill) headerPill.classList.toggle('is-done', headerPct === 100);

    const barFill = document.getElementById('steps-progress-fill');
    if (barFill) barFill.style.width = `${stepsPct}%`;

    const tpl = getT().stepsSection.progressTpl;
    setText(
      'steps-progress-count',
      tpl.replace('{done}', doneSteps).replace('{total}', totalSteps).replace('{pct}', stepsPct)
    );
  }

  function extractPdfSize(linkEl) {
    if (linkEl.dataset.pdfSize) {
      return linkEl.dataset.pdfSize;
    }
    const parentTile = linkEl.closest('[data-pdf-size]');
    if (parentTile && parentTile.dataset.pdfSize) {
      return parentTile.dataset.pdfSize;
    }
    const href = linkEl.getAttribute('href') || '';
    const match = href.match(/ovechka-(XS|S|M|L)-/i);
    if (match) {
      return match[1].toUpperCase();
    }
    return state.size;
  }

  function initControls() {
    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', () => applyLanguage(selectEl.value, true));
    }

    document.querySelectorAll('.size-card[data-size], .builder-size-pill[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => setActiveSize(btn.dataset.size, true));
    });

    document.querySelectorAll('a[href$=".pdf"]').forEach((link) => {
      link.addEventListener('click', () => {
        const pdfSize = extractPdfSize(link);
        state.actions.pdf = true;
        saveState(state);
        updateProgressUI();
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'download_pdf', {
            pattern: 'ovechka-podushka',
            size: pdfSize,
            fabric: state.fabric,
            muzzle: state.muzzle,
            lang: currentLang,
          });
        }
      });
    });

    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.materials = {};
        state.steps = {};
        state.actions = {};
        saveState(state);
        renderStepsSection();
        setActiveSize(state.size, false);
      });
    }

    const printBtn = document.getElementById('print-guide-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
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
          ym(YM_COUNTER_ID, 'reachGoal', 'open_no_printer', { page: 'ovechka-podushka' });
        }
      });
    }

    setText('app-version', `v${APP_VERSION}`);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initControls();
    applyLanguage(currentLang, false);
  });
})();
