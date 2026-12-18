/* ==========================================================================
   Квадратная подушка-овечка из букле и вельвета — логика страницы
   Мультиязычность (RU / EN / FR / ES / DE), 3 размера (30/40/45 см) и аналитика
   Версия: v1.0.5
   ========================================================================== */

(() => {
  'use strict';

  const APP_VERSION = '1.0.5';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_KEY = 'square_sheep_pillow_state_v1';
  const GLOBAL_LANG_KEY = 'craftynook_home_lang_v1';
  const SUPPORTED_LANGS = ['ru', 'en', 'fr', 'es', 'de'];
  const PINTEREST_PROFILE_URL = 'https://www.pinterest.com/craftynookhome/';
  const DZEN_CHANNEL_URL = 'https://dzen.ru/id/6b1dd7db43a3a02f49623752';

  function buildRelHref(basePath, lang) {
    let target = basePath;
    if (window.location.protocol === 'file:' && target.endsWith('/')) {
      target += 'index.html';
    }
    return `${target}?lang=${encodeURIComponent(lang)}`;
  }

  // Точные канонические SVG-пути (синхронизированы со scripts/generate_patterns.py v1.0.2)
  const PATHS = {
    muzzle: 'M 50.00 20.50 L 56.66 20.53 L 59.54 20.62 L 61.76 20.78 L 63.62 20.99 L 65.24 21.27 L 66.69 21.61 L 67.99 22.02 L 69.18 22.48 L 70.26 23.02 L 71.24 23.62 L 72.14 24.29 L 72.96 25.03 L 73.71 25.85 L 74.38 26.74 L 74.98 27.72 L 75.52 28.79 L 75.99 29.96 L 76.39 31.24 L 76.73 32.67 L 77.01 34.25 L 77.22 36.07 L 77.38 38.21 L 77.47 40.96 L 77.50 47.05 L 77.45 52.41 L 77.30 55.51 L 77.06 58.08 L 76.74 60.35 L 76.33 62.39 L 75.83 64.26 L 75.26 65.99 L 74.61 67.59 L 73.88 69.07 L 73.07 70.44 L 72.19 71.70 L 71.23 72.87 L 70.19 73.93 L 69.08 74.90 L 67.89 75.78 L 66.62 76.56 L 65.26 77.25 L 63.81 77.85 L 62.24 78.35 L 60.55 78.77 L 58.70 79.09 L 56.61 79.32 L 54.13 79.45 L 50.00 79.50 L 45.87 79.45 L 43.39 79.32 L 41.30 79.09 L 39.45 78.77 L 37.76 78.35 L 36.19 77.85 L 34.74 77.25 L 33.38 76.56 L 32.11 75.78 L 30.92 74.90 L 29.81 73.93 L 28.77 72.87 L 27.81 71.70 L 26.93 70.44 L 26.12 69.07 L 25.39 67.59 L 24.74 65.99 L 24.17 64.26 L 23.67 62.39 L 23.26 60.35 L 22.94 58.08 L 22.70 55.51 L 22.55 52.41 L 22.50 47.05 L 22.53 40.96 L 22.62 38.21 L 22.78 36.07 L 22.99 34.25 L 23.27 32.67 L 23.61 31.24 L 24.01 29.96 L 24.48 28.79 L 25.02 27.72 L 25.62 26.74 L 26.29 25.85 L 27.04 25.03 L 27.86 24.29 L 28.76 23.62 L 29.74 23.02 L 30.82 22.48 L 32.01 22.02 L 33.31 21.61 L 34.76 21.27 L 36.38 20.99 L 38.24 20.78 L 40.46 20.62 L 43.34 20.53 Z',
    ear: 'M 4.00 19.31 L 7.30 20.00 L 10.57 20.68 L 13.80 21.35 L 16.98 21.98 L 20.07 22.55 L 23.07 23.03 L 25.94 23.40 L 28.69 23.65 L 31.28 23.75 L 33.70 23.70 L 35.94 23.48 L 37.98 23.09 L 39.81 22.53 L 41.42 21.81 L 42.80 20.93 L 43.94 19.92 L 44.84 18.80 L 45.48 17.58 L 45.87 16.31 L 46.00 15.00 L 45.87 13.69 L 45.48 12.42 L 44.84 11.20 L 43.94 10.08 L 42.80 9.07 L 41.42 8.19 L 39.81 7.47 L 37.98 6.91 L 35.94 6.52 L 33.70 6.30 L 31.28 6.25 L 28.69 6.35 L 25.94 6.60 L 23.07 6.97 L 20.07 7.45 L 16.98 8.02 L 13.80 8.65 L 10.57 9.32 L 7.30 10.00 L 4.00 10.69 Z',
  };

  const SIZE_META = {
    '30cm': {
      id: '30cm',
      cm: 30,
      inches: 12,
      pdfUrl: 'patterns/sheep-pillow-30cm.pdf',
      umamiEvent: 'download-square-sheep-30cm',
      fullMuzzle: true,
      splitMuzzle: false,
    },
    '40cm': {
      id: '40cm',
      cm: 40,
      inches: 16,
      pdfUrl: 'patterns/sheep-pillow-40cm.pdf',
      umamiEvent: 'download-square-sheep-40cm',
      fullMuzzle: false,
      splitMuzzle: false,
    },
    '45cm': {
      id: '45cm',
      cm: 45,
      inches: 18,
      pdfUrl: 'patterns/sheep-pillow-45cm.pdf',
      umamiEvent: 'download-square-sheep-45cm',
      fullMuzzle: false,
      splitMuzzle: true,
    },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          size: SIZE_META[parsed.size] ? parsed.size : '40cm',
          lang: SUPPORTED_LANGS.includes(parsed.lang) ? parsed.lang : null,
          materials: parsed.materials || {},
          steps: parsed.steps || {},
        };
      }
    } catch (_) {
      // Игнорируем ограничения localStorage
    }
    return { size: '40cm', lang: null, materials: {}, steps: {} };
  }

  function saveState(nextState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      if (nextState.lang) {
        localStorage.setItem(GLOBAL_LANG_KEY, nextState.lang);
      }
    } catch (_) {
      // Игнорируем ограничения localStorage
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
    const dict = window.SQUARE_SHEEP_I18N || {};
    return dict[currentLang] || dict.en || dict.ru;
  }

  function fmtNum(num) {
    return currentLang === 'en' ? num.toFixed(1) : num.toFixed(1).replace('.', ',');
  }

  function fmtLen(cm) {
    if (currentLang === 'en') {
      return `${cm.toFixed(1)} cm (${(cm / 2.54).toFixed(1)}")`;
    }
    const unit = currentLang === 'ru' ? 'см' : 'cm';
    return `${fmtNum(cm)} ${unit}`;
  }

  function fmtPair(wCm, hCm) {
    if (currentLang === 'en') {
      return `${wCm.toFixed(1)} × ${hCm.toFixed(1)} cm (${(wCm / 2.54).toFixed(1)} × ${(hCm / 2.54).toFixed(1)}")`;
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

  function computePieceMetrics(meta) {
    const sizeCm = meta.cm;
    const t = getT().sizesSection.pieces;
    const pupilCm = sizeCm * 0.055;
    return [
      {
        name: meta.fullMuzzle ? (t.muzzleNameFull || t.muzzleName) : t.muzzleName,
        note: meta.fullMuzzle ? (t.muzzleNoteFull || t.muzzleNote) : t.muzzleNote,
        size: fmtPair(sizeCm * 0.55, sizeCm * 0.59),
      },
      {
        name: t.earsName,
        note: t.earsNote,
        size: fmtPair(sizeCm * 0.42, sizeCm * 0.175),
      },
      {
        name: t.eyesName,
        note: t.eyesNote,
        size: `${fmtPair(sizeCm * 0.176, sizeCm * 0.156)} · ${fmtPair(sizeCm * 0.146, sizeCm * 0.134)}`,
      },
      {
        name: t.pupilsName.replace('{p}', fmtLen(pupilCm)),
        note: t.pupilsNote.replace('{p}', fmtLen(pupilCm)),
        size: `Ø ${fmtLen(pupilCm)}`,
      },
    ];
  }

  function renderScaleStage(activeId) {
    const svg = document.getElementById('scale-compare-svg');
    if (!svg) return;

    const tSizes = getT().sizesData;
    const order = ['30cm', '40cm', '45cm'];
    const maxCm = 45;
    const baseY = 132;
    const maxPx = 96;
    const centersX = { '30cm': 72, '40cm': 192, '45cm': 324 };

    let content = `
      <line x1="16" y1="${baseY}" x2="384" y2="${baseY}" stroke="#DDD2C6" stroke-width="1.4" stroke-dasharray="4 3"/>
    `;

    order.forEach((id) => {
      const meta = SIZE_META[id];
      const lbl = tSizes[id].scaleLabel;
      const isAct = id === activeId;
      const side = (meta.cm / maxCm) * maxPx;
      const cx = centersX[id];
      const x = cx - side / 2;
      const y = baseY - side;

      const fill = isAct ? '#F5ECE1' : '#FAF6F0';
      const stroke = isAct ? '#7D5936' : '#AFA093';
      const strokeW = isAct ? 2.1 : 1.3;

      const faceW = side * 0.55;
      const faceH = side * 0.59;
      const faceX = cx - faceW / 2;
      const faceY = y + (side - faceH) / 2;
      const earY = faceY + faceH * 0.24;

      content += `
        <g class="scale-silhouette" data-select-size="${id}" role="button" tabindex="0" aria-label="${lbl}">
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
          <g transform="translate(${(faceX + 2).toFixed(1)}, ${earY.toFixed(1)}) rotate(-12)">
            <ellipse cx="${(-side * 0.21).toFixed(1)}" cy="0" rx="${(side * 0.23).toFixed(1)}" ry="${(side * 0.085).toFixed(1)}" fill="#E8D9C5" stroke="${stroke}" stroke-width="1"/>
          </g>
          <g transform="translate(${(faceX + faceW - 2).toFixed(1)}, ${earY.toFixed(1)}) rotate(12)">
            <ellipse cx="${(side * 0.21).toFixed(1)}" cy="0" rx="${(side * 0.23).toFixed(1)}" ry="${(side * 0.085).toFixed(1)}" fill="#E8D9C5" stroke="${stroke}" stroke-width="1"/>
          </g>
          <rect x="${faceX.toFixed(1)}" y="${faceY.toFixed(1)}" width="${faceW.toFixed(1)}" height="${faceH.toFixed(1)}" rx="${(faceW * 0.24).toFixed(1)}" fill="#DEC8AD" stroke="${stroke}" stroke-width="1"/>
          <circle cx="${cx - faceW * 0.19}" cy="${faceY + faceH * 0.36}" r="${Math.max(3, side * 0.082)}" fill="#FFFFFF" stroke="${stroke}" stroke-width="0.7"/>
          <circle cx="${cx + faceW * 0.19}" cy="${faceY + faceH * 0.37}" r="${Math.max(2.6, side * 0.068)}" fill="#FFFFFF" stroke="${stroke}" stroke-width="0.7"/>
          <circle cx="${cx - faceW * 0.13}" cy="${faceY + faceH * 0.37}" r="${Math.max(1.4, side * 0.028)}" fill="#2B231D"/>
          <circle cx="${cx + faceW * 0.14}" cy="${faceY + faceH * 0.37}" r="${Math.max(1.4, side * 0.028)}" fill="#2B231D"/>
          <text x="${cx}" y="${baseY + 18}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${isAct ? '#7D5936' : '#5F5349'}">${lbl}</text>
          <text x="${cx}" y="${baseY + 32}" text-anchor="middle" font-size="10" font-weight="700" fill="#8A7B6E">${meta.inches}×${meta.inches}"</text>
        </g>
      `;
    });

    svg.innerHTML = content;
    svg.querySelectorAll('[data-select-size]').forEach((el) => {
      el.addEventListener('click', () => setActiveSize(el.dataset.selectSize));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveSize(el.dataset.selectSize);
        }
      });
    });
  }

  function renderPatternPreview(meta) {
    const svg = document.getElementById('pattern-preview-svg');
    if (!svg) return;

    const svgT = getT().sizesSection.svg;
    const foldLine = meta.fullMuzzle
      ? `<circle cx="229" cy="64" r="9.5" fill="#FFFFFF" stroke="#8C6440" stroke-width="0.8" stroke-dasharray="2 1.5"/>
         <circle cx="249" cy="64" r="8" fill="#FFFFFF" stroke="#8C6440" stroke-width="0.8" stroke-dasharray="2 1.5"/>
         <circle cx="232" cy="64" r="2.8" fill="#2B231D"/>
         <circle cx="246" cy="64" r="2.8" fill="#2B231D"/>
         <path d="M 239 95 L 239 102 M 239 95 L 233 91 M 239 95 L 245 91" stroke="#2B231D" stroke-width="1.3" stroke-linecap="round"/>`
      : `<line x1="239" y1="43" x2="239" y2="115" stroke="#8C6440" stroke-width="1.5" stroke-dasharray="4 2"/>`;

    const splitLine = meta.splitMuzzle
      ? `<line x1="205" y1="80" x2="274" y2="80" stroke="#8C6440" stroke-width="1" stroke-dasharray="3 2"/>
         <text x="277" y="78" font-size="7.2" font-weight="800" fill="#8C6440">A1</text>
         <text x="277" y="88" font-size="7.2" font-weight="800" fill="#8C6440">A2</text>`
      : '';

    const unit = currentLang === 'ru' ? 'см' : 'cm';
    const baseLabel = currentLang === 'en' ? `${meta.inches}×${meta.inches}"` : `${meta.cm}×${meta.cm} ${unit}`;
    const muzzleTitle = meta.fullMuzzle ? (svgT.muzzleFull || svgT.muzzle) : svgT.muzzle;
    const muzzleSub = meta.fullMuzzle ? (svgT.full || '') : svgT.fold;

    svg.innerHTML = `
      <defs>
        <pattern id="craftGridSq" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#EAE1D6" stroke-width="0.6"/>
        </pattern>
      </defs>
      <rect x="0" y="0" width="380" height="205" rx="10" fill="#FFFDFB"/>
      <rect x="0" y="0" width="380" height="205" rx="10" fill="url(#craftGridSq)"/>

      <!-- Квадратная основа слева -->
      <rect x="22" y="22" width="136" height="136" rx="6" fill="#FAF6EF" stroke="#2B231D" stroke-width="1.3"/>
      <rect x="28" y="28" width="124" height="124" rx="4" fill="none" stroke="#8A7B6E" stroke-width="0.8" stroke-dasharray="4 3"/>
      <text x="90" y="84" text-anchor="middle" font-size="10.5" font-weight="800" fill="#2B231D">${svgT.base}</text>
      <text x="90" y="99" text-anchor="middle" font-size="9.5" font-weight="700" fill="#7D5936">${baseLabel}</text>

      <!-- Мордочка (squircle) -->
      <g transform="translate(178, 18) scale(1.22)">
        <path d="${PATHS.muzzle}" fill="#E8D9C5" stroke="#2B231D" stroke-width="1.15"/>
      </g>
      ${foldLine}
      ${splitLine}
      <text x="239" y="130" text-anchor="middle" font-size="8.6" font-weight="800" fill="#2B231D">${muzzleTitle}</text>
      <text x="239" y="141" text-anchor="middle" font-size="7.8" font-weight="700" fill="#8C6440">${muzzleSub}</text>

      <!-- Ухо (с ровным прямым основанием) -->
      <g transform="translate(294, 24) scale(1.55)">
        <path d="${PATHS.ear}" fill="#E8D9C5" stroke="#2B231D" stroke-width="0.85"/>
      </g>
      <text x="334" y="75" text-anchor="middle" font-size="8.4" font-weight="800" fill="#2B231D">${svgT.ear}</text>

      <!-- Глаза (близко к центру) и Y-ротик -->
      <g transform="translate(332, 118)">
        <ellipse cx="-14" cy="-6" rx="13" ry="11.5" fill="#FFFFFF" stroke="#2B231D" stroke-width="1.1"/>
        <ellipse cx="12" cy="-6" rx="10.8" ry="10" fill="#FFFFFF" stroke="#2B231D" stroke-width="1.1"/>
        <circle cx="-10" cy="-6" r="4.2" fill="#2B231D"/>
        <circle cx="9" cy="-6" r="4.2" fill="#2B231D"/>
        <path d="M 0 18 L 0 27 M 0 18 L -8 13 M 0 18 L 8 13" stroke="#2B231D" stroke-width="1.8" stroke-linecap="round"/>
      </g>
      <text x="332" y="160" text-anchor="middle" font-size="8.4" font-weight="800" fill="#2B231D">${svgT.eyes} + Y</text>

      <text x="22" y="191" font-size="8" font-weight="700" fill="#8A7B6E">${svgT.note}</text>
    `;
  }

  function renderMaterials(meta, sizeData) {
    const tMat = getT().materialsSection;
    setText('materials-size-badge', `${tMat.sizeBadgePrefix}: ${sizeData.badge}`);

    const list = document.getElementById('materials-list');
    if (list) {
      list.innerHTML = sizeData.materials
        .map((item) => {
          const checked = Boolean(state.materials[item.id]);
          return `
            <li class="check-item${checked ? ' is-checked' : ''}">
              <label>
                <input type="checkbox" data-mat-id="${item.id}" ${checked ? 'checked' : ''} />
                <span>
                  <span class="check-title">${item.name}</span>
                  <span class="check-amount">${item.amount}</span>
                </span>
              </label>
            </li>
          `;
        })
        .join('');

      list.querySelectorAll('input[data-mat-id]').forEach((input) => {
        input.addEventListener('change', () => {
          state.materials[input.dataset.matId] = input.checked;
          input.closest('.check-item').classList.toggle('is-checked', input.checked);
          saveState(state);
        });
      });
    }

    const cutBody = document.getElementById('cut-table-body');
    if (cutBody) {
      cutBody.innerHTML = sizeData.cutRows
        .map(
          (row) => `
          <tr>
            <td>${row.piece}</td>
            <td>${row.qty}</td>
            <td class="cut-dim-val">${row.size}</td>
          </tr>
        `
        )
        .join('');
    }
  }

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

  function updateProgressUI() {
    const stepCards = document.querySelectorAll('.step-card[data-step-id]');
    const totalSteps = stepCards.length;
    let doneSteps = 0;
    stepCards.forEach((c) => {
      if (state.steps[c.dataset.stepId]) doneSteps++;
    });

    const pct = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0;

    setText('header-progress-text', `${pct}%`);
    const headerPill = document.getElementById('header-progress');
    if (headerPill) headerPill.classList.toggle('is-done', pct === 100);

    const barFill = document.getElementById('steps-progress-fill');
    if (barFill) barFill.style.width = `${pct}%`;

    const tpl = getT().stepsSection.progressTpl;
    setText(
      'steps-progress-count',
      tpl.replace('{done}', doneSteps).replace('{total}', totalSteps).replace('{pct}', pct)
    );
  }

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
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', t.pageTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', t.metaDescription);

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
    setText('nav-materials', t.nav.materials);
    setText('nav-sizes', t.nav.sizes);
    setText('nav-steps', t.nav.steps);
    setText('nav-faq', t.nav.faq);
    setText('header-progress-label', t.progressHeaderLabel);

    // Hero
    setText('hero-breadcrumbs', t.hero.breadcrumbs);
    setText('hero-title', t.hero.title);
    setHtml('hero-lead', t.hero.leadHtml);
    t.hero.specs.forEach((sp, i) => {
      setText(`hero-spec-label-${i}`, sp.label);
      setText(`hero-spec-val-${i}`, sp.value);
    });
    setText('hero-cta-primary', t.hero.ctaPrimary);
    setText('hero-cta-secondary', t.hero.ctaSecondary);
    setText('hero-caption', t.hero.caption);
    setText('hero-badge', t.hero.badge);

    // Материалы и раскрой
    setText('materials-kicker', t.materialsSection.kicker);
    setText('materials-title', t.materialsSection.title);
    setText('materials-desc', t.materialsSection.desc);
    setText('checklist-title', t.materialsSection.checklistTitle);
    setText('cut-table-title', t.materialsSection.cutTitle);
    setText('cut-table-note', t.materialsSection.cutNote);
    setText('cut-col-piece', t.materialsSection.cutColPiece);
    setText('cut-col-qty', t.materialsSection.cutColQty);
    setText('cut-col-size', t.materialsSection.cutColSize);
    setText('swatch-block-title', t.materialsSection.swatchTitle);
    t.materialsSection.swatches.forEach((label, i) => {
      setText(`swatch-label-${i}`, label);
    });

    // Секция размеров и PDF
    setText('sizes-kicker', t.sizesSection.kicker);
    setText('sizes-title', t.sizesSection.title);
    setHtml('sizes-desc', t.sizesSection.descHtml);
    setText('kpi-label-dims', t.sizesSection.kpiLabels.dims);
    setText('kpi-label-seam', t.sizesSection.kpiLabels.seam);
    setText('kpi-label-sheets', t.sizesSection.kpiLabels.sheets);
    setText('kpi-label-zip', t.sizesSection.kpiLabels.zip);
    setText('detail-materials-btn', t.sizesSection.ctaMaterials);
    setText('pattern-preview-title', t.sizesSection.previewTitle);
    setText('scale-stage-title', t.sizesSection.scaleTitle);

    ['30cm', '40cm', '45cm'].forEach((id) => {
      const c = t.sizeCards[id];
      setText(`card-cm-${id}`, c.cmLabel);
      setText(`card-in-${id}`, c.inLabel);
      setText(`card-tag-${id}`, c.tag);
      setText(`card-role-${id}`, c.role);
      setText(`card-meta-${id}`, c.meta);
      setText(`card-pdf-${id}`, c.downloadBtn);
    });

    // Другие выкройки, советы + подвал
    setText('more-patterns-title', t.moreSection.title);
    setText('more-ovechka-tag', t.moreSection.ovechkaTag);
    setText('more-ovechka-name', t.moreSection.ovechkaName);
    setText('more-ovechka-desc', t.moreSection.ovechkaDesc);
    setText('more-tip-tag', t.moreSection.tipTag);
    setText('more-tip-name', t.moreSection.tipName);
    setText('more-tip-desc', t.moreSection.tipDesc);
    setText('more-catalog-tag', t.moreSection.catalogTag);
    setText('more-catalog-name', t.moreSection.catalogName);
    setText('more-catalog-desc', t.moreSection.catalogDesc);

    const ovechkaLink = document.getElementById('more-pattern-ovechka');
    if (ovechkaLink) {
      ovechkaLink.href = buildRelHref('../ovechka-podushka/', normalized);
    }
    const tipLink = document.getElementById('more-pattern-tip');
    if (tipLink) {
      tipLink.href = buildRelHref('../tips/corduroy-felt-stuffing.html', hubLang);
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

    renderStepsSection();
    renderFaqSection();
    setActiveSize(state.size);
  }

  function setActiveSize(sizeId) {
    const meta = SIZE_META[sizeId] || SIZE_META['40cm'];
    const t = getT();
    const sizeData = t.sizesData[meta.id];

    state.size = meta.id;
    saveState(state);

    document.querySelectorAll('.size-card[data-size]').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.size === meta.id);
    });

    setText('detail-title', sizeData.title);
    setText('detail-subtitle', sizeData.subtitle);
    setText('kpi-dims', sizeData.dimsDisplay);
    setText('kpi-seam', sizeData.seamText);
    setText('kpi-sheets', sizeData.sheetsText);
    setText('kpi-zip', sizeData.zipText);

    const downloadBtn = document.getElementById('detail-pdf-btn');
    if (downloadBtn) {
      downloadBtn.href = meta.pdfUrl;
      downloadBtn.dataset.pdfSize = meta.id;
      downloadBtn.setAttribute('data-umami-event', meta.umamiEvent);
      downloadBtn.setAttribute('download', meta.pdfUrl.split('/').pop());
      downloadBtn.textContent = sizeData.pdfBtnLabel;
    }

    const dimsList = document.getElementById('piece-dims-list');
    if (dimsList) {
      dimsList.innerHTML = computePieceMetrics(meta)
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
        .join('');
    }

    renderScaleStage(meta.id);
    renderPatternPreview(meta);
    renderMaterials(meta, sizeData);
  }

  function extractPdfSize(linkEl) {
    if (linkEl.dataset.pdfSize) {
      return linkEl.dataset.pdfSize;
    }
    const href = linkEl.getAttribute('href') || '';
    const match = href.match(/sheep-pillow-(30cm|40cm|45cm)/i);
    return match ? match[1].toLowerCase() : state.size;
  }

  function initControls() {
    const selectEl = document.getElementById('lang-select');
    if (selectEl) {
      selectEl.addEventListener('change', () => applyLanguage(selectEl.value, true));
    }

    document.querySelectorAll('.size-card[data-size]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        setActiveSize(card.dataset.size);
      });
      card.addEventListener('keydown', (e) => {
        if (e.target.closest('a')) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveSize(card.dataset.size);
        }
      });
    });

    document.querySelectorAll('a[href$=".pdf"]').forEach((link) => {
      link.addEventListener('click', () => {
        const pdfSize = extractPdfSize(link);
        if (typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'download_pdf', {
            size: pdfSize,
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
        saveState(state);
        renderStepsSection();
        setActiveSize(state.size);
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

    setText('app-version', `v${APP_VERSION}`);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initControls();
    applyLanguage(currentLang, false);
  });
})();
