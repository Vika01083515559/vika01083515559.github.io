/* ==========================================================================
   Квадратная подушка-овечка из букле и вельвета — логика страницы
   Мультиязычность (RU / EN / FR / ES / DE), 3 размера (30/40/45 см) и аналитика
   Версия: v1.0.9
   ========================================================================== */

(() => {
  'use strict';

  const APP_VERSION = '1.0.9';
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

  // Точные канонические SVG-пути (синхронизированы со scripts/generate_patterns.py v1.0.6)
  const PATHS = {
    muzzle: 'M 50.00 19.35 L 57.01 19.38 L 59.70 19.46 L 61.74 19.60 L 63.44 19.80 L 64.93 20.05 L 66.26 20.36 L 67.48 20.73 L 68.60 21.15 L 69.65 21.64 L 70.62 22.20 L 71.54 22.82 L 72.40 23.51 L 73.21 24.28 L 73.96 25.12 L 74.66 26.06 L 75.31 27.08 L 75.91 28.22 L 76.45 29.49 L 76.94 30.92 L 77.36 32.54 L 77.72 34.44 L 78.02 36.76 L 78.23 39.91 L 78.35 48.77 L 78.31 53.01 L 78.18 55.84 L 77.96 58.29 L 77.65 60.50 L 77.26 62.54 L 76.78 64.43 L 76.21 66.20 L 75.56 67.86 L 74.82 69.41 L 74.00 70.85 L 73.09 72.20 L 72.09 73.44 L 71.00 74.58 L 69.83 75.63 L 68.57 76.58 L 67.21 77.43 L 65.76 78.18 L 64.20 78.84 L 62.52 79.39 L 60.71 79.84 L 58.74 80.20 L 56.54 80.45 L 53.98 80.60 L 50.00 80.65 L 46.02 80.60 L 43.46 80.45 L 41.26 80.20 L 39.29 79.84 L 37.48 79.39 L 35.80 78.84 L 34.24 78.18 L 32.79 77.43 L 31.43 76.58 L 30.17 75.63 L 29.00 74.58 L 27.91 73.44 L 26.91 72.20 L 26.00 70.85 L 25.18 69.41 L 24.44 67.86 L 23.79 66.20 L 23.22 64.43 L 22.74 62.54 L 22.35 60.50 L 22.04 58.29 L 21.82 55.84 L 21.69 53.01 L 21.65 48.77 L 21.77 39.91 L 21.98 36.76 L 22.28 34.44 L 22.64 32.54 L 23.06 30.92 L 23.55 29.49 L 24.09 28.22 L 24.69 27.08 L 25.34 26.06 L 26.04 25.12 L 26.79 24.28 L 27.60 23.51 L 28.46 22.82 L 29.38 22.20 L 30.35 21.64 L 31.40 21.15 L 32.52 20.73 L 33.74 20.36 L 35.07 20.05 L 36.56 19.80 L 38.26 19.60 L 40.30 19.46 L 42.99 19.38 Z',
    ear: 'M 4.00 19.44 L 7.33 20.14 L 10.65 20.85 L 13.92 21.53 L 17.13 22.18 L 20.26 22.76 L 23.29 23.25 L 26.21 23.64 L 28.98 23.89 L 31.60 24.00 L 34.05 23.95 L 36.32 23.72 L 38.38 23.32 L 40.24 22.75 L 41.87 22.00 L 43.26 21.10 L 44.42 20.06 L 45.33 18.91 L 45.98 17.66 L 46.37 16.34 L 46.50 15.00 L 46.37 13.66 L 45.98 12.34 L 45.33 11.09 L 44.42 9.94 L 43.26 8.90 L 41.87 8.00 L 40.24 7.25 L 38.38 6.68 L 36.32 6.28 L 34.05 6.05 L 31.60 6.00 L 28.98 6.11 L 26.21 6.36 L 23.29 6.75 L 20.26 7.24 L 17.13 7.82 L 13.92 8.47 L 10.65 9.15 L 7.33 9.86 L 4.00 10.56 Z',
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
    const mwCm = sizeCm * 0.567;
    const mhCm = sizeCm * 0.613;
    const pupilCm = mwCm * 0.116;
    return [
      {
        name: meta.fullMuzzle ? (t.muzzleNameFull || t.muzzleName) : t.muzzleName,
        note: meta.fullMuzzle ? (t.muzzleNoteFull || t.muzzleNote) : t.muzzleNote,
        size: fmtPair(mwCm, mhCm),
      },
      {
        name: t.earsName,
        note: t.earsNote,
        size: fmtPair(sizeCm * 0.425, sizeCm * 0.180),
      },
      {
        name: t.eyesName,
        note: t.eyesNote,
        size: `${fmtPair(mwCm * 0.376, mwCm * 0.352)} · ${fmtPair(mwCm * 0.300, mwCm * 0.288)}`,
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

      const faceW = side * 0.567;
      const faceH = side * 0.613;
      const faceX = cx - faceW / 2;
      const faceY = y + (side - faceH) / 2;
      const earY = faceY + faceH * 0.23;

      const lEyeR = Math.max(3.6, faceW * 0.184);
      const rEyeR = Math.max(3.0, faceW * 0.148);
      const pupilR = Math.max(1.5, faceW * 0.058);
      const eyeGap = faceW * 0.035;
      const eyeShift = faceW * 0.018;
      const lEyeCx = cx + eyeShift - eyeGap / 2 - lEyeR;
      const rEyeCx = cx + eyeShift + eyeGap / 2 + rEyeR;
      const eyeCy = faceY + faceH * 0.335;

      content += `
        <g class="scale-silhouette" data-select-size="${id}" role="button" tabindex="0" aria-label="${lbl}">
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
          <g transform="translate(${(faceX + 2).toFixed(1)}, ${earY.toFixed(1)}) rotate(-12)">
            <ellipse cx="${(-side * 0.21).toFixed(1)}" cy="0" rx="${(side * 0.23).toFixed(1)}" ry="${(side * 0.088).toFixed(1)}" fill="#E8D9C5" stroke="${stroke}" stroke-width="1"/>
          </g>
          <g transform="translate(${(faceX + faceW - 2).toFixed(1)}, ${earY.toFixed(1)}) rotate(12)">
            <ellipse cx="${(side * 0.21).toFixed(1)}" cy="0" rx="${(side * 0.23).toFixed(1)}" ry="${(side * 0.088).toFixed(1)}" fill="#E8D9C5" stroke="${stroke}" stroke-width="1"/>
          </g>
          <rect x="${faceX.toFixed(1)}" y="${faceY.toFixed(1)}" width="${faceW.toFixed(1)}" height="${faceH.toFixed(1)}" rx="${(faceW * 0.22).toFixed(1)}" fill="#DEC8AD" stroke="${stroke}" stroke-width="1"/>
          <circle cx="${lEyeCx.toFixed(1)}" cy="${eyeCy.toFixed(1)}" r="${lEyeR.toFixed(1)}" fill="#FFFFFF" stroke="${stroke}" stroke-width="0.7"/>
          <circle cx="${rEyeCx.toFixed(1)}" cy="${eyeCy.toFixed(1)}" r="${rEyeR.toFixed(1)}" fill="#FFFFFF" stroke="${stroke}" stroke-width="0.7"/>
          <circle cx="${(lEyeCx + lEyeR * 0.44).toFixed(1)}" cy="${(eyeCy + lEyeR * 0.06).toFixed(1)}" r="${pupilR.toFixed(1)}" fill="#2B231D"/>
          <circle cx="${(rEyeCx - rEyeR * 0.32).toFixed(1)}" cy="${(eyeCy + rEyeR * 0.04).toFixed(1)}" r="${pupilR.toFixed(1)}" fill="#2B231D"/>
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
      ? `<ellipse cx="227.5" cy="65.5" rx="12.2" ry="11.4" fill="#FFFFFF" stroke="#8C6440" stroke-width="0.8" stroke-dasharray="2 1.5"/>
         <ellipse cx="252.3" cy="65.5" rx="9.8" ry="9.4" fill="#FFFFFF" stroke="#8C6440" stroke-width="0.8" stroke-dasharray="2 1.5"/>
         <circle cx="232.9" cy="66.2" r="3.6" fill="#2B231D"/>
         <circle cx="249.2" cy="65.9" r="3.6" fill="#2B231D"/>
         <path d="M 239 101 L 239 107.5 M 239 101 L 233.5 97.5 M 239 101 L 244.5 97.5" stroke="#2B231D" stroke-width="1.3" stroke-linecap="round"/>`
      : `<line x1="239" y1="42" x2="239" y2="116" stroke="#8C6440" stroke-width="1.5" stroke-dasharray="4 2"/>`;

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

      <!-- Мордочка (точная форма по фото) -->
      <g transform="translate(178, 18) scale(1.22)">
        <path d="${PATHS.muzzle}" fill="#E8D9C5" stroke="#2B231D" stroke-width="1.15"/>
      </g>
      ${foldLine}
      ${splitLine}
      <text x="239" y="131" text-anchor="middle" font-size="8.6" font-weight="800" fill="#2B231D">${muzzleTitle}</text>
      <text x="239" y="142" text-anchor="middle" font-size="7.8" font-weight="700" fill="#8C6440">${muzzleSub}</text>

      <!-- Ухо (с ровным прямым основанием) -->
      <g transform="translate(294, 24) scale(1.55)">
        <path d="${PATHS.ear}" fill="#E8D9C5" stroke="#2B231D" stroke-width="0.85"/>
      </g>
      <text x="334" y="75" text-anchor="middle" font-size="8.4" font-weight="800" fill="#2B231D">${svgT.ear}</text>

      <!-- Глаза (крупные, вплотную к центру) и Y-ротик -->
      <g transform="translate(332, 118)">
        <ellipse cx="-14.5" cy="-6" rx="14" ry="13.1" fill="#FFFFFF" stroke="#2B231D" stroke-width="1.1"/>
        <ellipse cx="13.5" cy="-6" rx="11.2" ry="10.7" fill="#FFFFFF" stroke="#2B231D" stroke-width="1.1"/>
        <circle cx="-8.3" cy="-5.2" r="4.5" fill="#2B231D"/>
        <circle cx="9.9" cy="-5.6" r="4.5" fill="#2B231D"/>
        <path d="M 0 18 L 0 26.5 M 0 18 L -8 13.5 M 0 18 L 8 13.5" stroke="#2B231D" stroke-width="1.8" stroke-linecap="round"/>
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

    if (t.noPrinter) {
      setText('no-printer-summary', t.noPrinter.summary);
      t.noPrinter.items.forEach((html, idx) => {
        setHtml(`no-printer-item-${idx + 1}`, html);
      });
    }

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

    const noPrinterBox = document.getElementById('no-printer-box');
    if (noPrinterBox) {
      noPrinterBox.addEventListener('toggle', () => {
        if (noPrinterBox.open && typeof ym === 'function') {
          ym(YM_COUNTER_ID, 'reachGoal', 'open_no_printer', { page: 'square-sheep-pillow' });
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
