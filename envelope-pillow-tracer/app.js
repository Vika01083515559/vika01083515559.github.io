(function () {
  'use strict';

  const APP_VERSION = 'v1.0.0';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const Geo = window.EnvelopeGeo;
  const Pdf = window.EnvelopePDF;

  // Стартовые координаты узлов для Gemini_Generated_Image.png (1333 × 2000 px)
  // Калибровочная рамка: ось симметрии cx = 671
  const DEFAULT_PHOTO_NAME = 'Gemini_Generated_Image.png';
  const DEFAULT_IMG_W = 1333;
  const DEFAULT_IMG_H = 2000;

  function createDefaultPoints() {
    return {
      outer: {
        tl: { x: 176, y: 650 },
        tr: { x: 1168, y: 650 },
        br: { x: 1168, y: 1366 },
        bl: { x: 176, y: 1366 }
      },
      topFlap: {
        left: { x: 176, y: 750 },
        right: { x: 1168, y: 750 },
        apex: { x: 672, y: 1114 }
      },
      bottomFlap: {
        left: { x: 176, y: 1272 },
        right: { x: 1168, y: 1272 },
        underLeft: { x: 496, y: 985 },
        underRight: { x: 848, y: 985 }
      },
      heart: {
        cleft: { x: 669, y: 997 },
        c1: { x: 705.5, y: 945 },
        c2: { x: 772.5, y: 944 },
        side: { x: 789.5, y: 1016 },
        c3: { x: 792.5, y: 1077.5 },
        c4: { x: 713, y: 1130.5 },
        tip: { x: 669, y: 1176.5 }
      }
    };
  }

  const state = {
    version: APP_VERSION,
    photoName: DEFAULT_PHOTO_NAME,
    imgW: DEFAULT_IMG_W,
    imgH: DEFAULT_IMG_H,
    photoOpacity: 0.85,
    widthCm: 40,
    heightCm: 30,
    seamLinenCm: 1.0,
    stitchMm: 6.5,
    heartStitchMm: 3.0,
    overlapCm: 14,
    heartQty: 'both',
    symmetry: true,
    heartEditSide: 'right',
    layers: {
      outer: true,
      topFlap: true,
      bottomFlap: true,
      sides: true,
      heart: true,
      stitch: true,
      handles: true
    },
    points: createDefaultPoints(),
    view: {
      x: 90,
      y: 575,
      w: 1160,
      h: 860
    }
  };

  let currentGeo = null;
  let activeDrag = null;
  let toastTimer = null;

  // Утилиты DOM / SVG
  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    const t = $('status-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  function clearGroup(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function getAxisX() {
    const { tl, tr, br, bl } = state.points.outer;
    return (tl.x + tr.x + br.x + bl.x) / 4;
  }

  // Пересчёт viewBox для фокуса на подушку или всё фото
  function fitViewToPillow() {
    const { tl, tr, br, bl } = state.points.outer;
    const minX = Math.min(tl.x, bl.x) - 85;
    const maxX = Math.max(tr.x, br.x) + 85;
    const minY = Math.min(tl.y, tr.y) - 70;
    const maxY = Math.max(bl.y, br.y) + 70;
    fitRectToSvg(minX, minY, maxX - minX, maxY - minY);
  }

  function fitViewToAll() {
    fitRectToSvg(0, 0, state.imgW, state.imgH);
  }

  function fitRectToSvg(rx, ry, rw, rh) {
    const svg = $('trace-svg');
    const rect = svg.getBoundingClientRect();
    const aspect = rect.width > 10 && rect.height > 10 ? rect.width / rect.height : 1.35;
    let vw = rw;
    let vh = rh;
    if (vw / vh > aspect) {
      vh = vw / aspect;
    } else {
      vw = vh * aspect;
    }
    state.view.x = rx - (vw - rw) / 2;
    state.view.y = ry - (vh - rh) / 2;
    state.view.w = vw;
    state.view.h = vh;
    applyViewBox();
  }

  function applyViewBox() {
    const svg = $('trace-svg');
    const v = state.view;
    svg.setAttribute('viewBox', `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`);
    const baseW = Math.max(state.points.outer.tr.x - state.points.outer.tl.x + 170, 400);
    const pct = Math.round((baseW / v.w) * 100);
    $('hud-zoom').textContent = `${pct}%`;
  }

  function clientToSvg(clientX, clientY) {
    const svg = $('trace-svg');
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  // Проекция точки на отрезок a-b (в px)
  function projectOnSeg(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-9) return { x: a.x, y: a.y };
    const t = Geo.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0.08, 0.92);
    return { x: a.x + t * dx, y: a.y + t * dy };
  }

  // Обновление узла при перетаскивании с соблюдением симметрии
  function moveHandle(group, key, pt) {
    const { outer, topFlap, bottomFlap, heart } = state.points;
    const sym = state.symmetry;
    const cx = getAxisX();

    if (group === 'outer') {
      outer[key].x = pt.x;
      outer[key].y = pt.y;
      if (sym) {
        if (key === 'tl') {
          outer.tr.x = 2 * cx - pt.x;
          outer.tr.y = pt.y;
        } else if (key === 'tr') {
          outer.tl.x = 2 * cx - pt.x;
          outer.tl.y = pt.y;
        } else if (key === 'bl') {
          outer.br.x = 2 * cx - pt.x;
          outer.br.y = pt.y;
        } else if (key === 'br') {
          outer.bl.x = 2 * cx - pt.x;
          outer.bl.y = pt.y;
        }
      }
      // Держим угловые вертикали клапанов привязанными к левой/правой стороне рамки по x
      topFlap.left.x = interpolateSideX(outer.tl, outer.bl, topFlap.left.y);
      topFlap.right.x = interpolateSideX(outer.tr, outer.br, topFlap.right.y);
      bottomFlap.left.x = interpolateSideX(outer.tl, outer.bl, bottomFlap.left.y);
      bottomFlap.right.x = interpolateSideX(outer.tr, outer.br, bottomFlap.right.y);
    } else if (group === 'topFlap') {
      if (key === 'left') {
        const y = Geo.clamp(pt.y, outer.tl.y + 8, outer.bl.y - 40);
        topFlap.left.y = y;
        topFlap.left.x = interpolateSideX(outer.tl, outer.bl, y);
        if (sym) {
          topFlap.right.y = y;
          topFlap.right.x = interpolateSideX(outer.tr, outer.br, y);
        }
      } else if (key === 'right') {
        const y = Geo.clamp(pt.y, outer.tr.y + 8, outer.br.y - 40);
        topFlap.right.y = y;
        topFlap.right.x = interpolateSideX(outer.tr, outer.br, y);
        if (sym) {
          topFlap.left.y = y;
          topFlap.left.x = interpolateSideX(outer.tl, outer.bl, y);
        }
      } else if (key === 'apex') {
        topFlap.apex.x = sym ? cx : Geo.clamp(pt.x, outer.tl.x + 20, outer.tr.x - 20);
        topFlap.apex.y = Geo.clamp(pt.y, Math.max(topFlap.left.y, topFlap.right.y) + 20, outer.bl.y - 10);
      }
      // Перепроецируем точки ухода нижнего клапана на диагонали верхнего клапана
      bottomFlap.underLeft = projectOnSeg(bottomFlap.underLeft, topFlap.left, topFlap.apex);
      bottomFlap.underRight = projectOnSeg(bottomFlap.underRight, topFlap.right, topFlap.apex);
      if (sym) {
        bottomFlap.underRight = { x: 2 * cx - bottomFlap.underLeft.x, y: bottomFlap.underLeft.y };
      }
    } else if (group === 'bottomFlap') {
      if (key === 'left') {
        const y = Geo.clamp(pt.y, topFlap.left.y + 30, outer.bl.y);
        bottomFlap.left.y = y;
        bottomFlap.left.x = interpolateSideX(outer.tl, outer.bl, y);
        if (sym) {
          bottomFlap.right.y = y;
          bottomFlap.right.x = interpolateSideX(outer.tr, outer.br, y);
        }
      } else if (key === 'right') {
        const y = Geo.clamp(pt.y, topFlap.right.y + 30, outer.br.y);
        bottomFlap.right.y = y;
        bottomFlap.right.x = interpolateSideX(outer.tr, outer.br, y);
        if (sym) {
          bottomFlap.left.y = y;
          bottomFlap.left.x = interpolateSideX(outer.tl, outer.bl, y);
        }
      } else if (key === 'underLeft') {
        const proj = projectOnSeg(pt, topFlap.left, topFlap.apex);
        bottomFlap.underLeft = proj;
        if (sym) {
          bottomFlap.underRight = { x: 2 * cx - proj.x, y: proj.y };
        }
      } else if (key === 'underRight') {
        const proj = projectOnSeg(pt, topFlap.right, topFlap.apex);
        bottomFlap.underRight = proj;
        if (sym) {
          bottomFlap.underLeft = { x: 2 * cx - proj.x, y: proj.y };
        }
      }
    } else if (group === 'heart') {
      const sideMode = state.heartEditSide;
      if (key === 'cleft' || key === 'tip') {
        heart[key].x = sym ? cx : pt.x;
        heart[key].y = pt.y;
      } else {
        const hAxis = heart.cleft.x;
        if (sideMode === 'right') {
          heart[key].x = Math.max(hAxis, pt.x);
        } else {
          heart[key].x = Math.min(hAxis, pt.x);
        }
        heart[key].y = pt.y;
      }
    }
  }

  function interpolateSideX(topPt, botPt, y) {
    const dy = botPt.y - topPt.y;
    if (Math.abs(dy) < 1e-6) return topPt.x;
    const t = Geo.clamp((y - topPt.y) / dy, 0, 1);
    return topPt.x + t * (botPt.x - topPt.x);
  }

  function flipHeartEditSide(newSide) {
    if (state.heartEditSide === newSide) return;
    const axis = state.points.heart.cleft.x;
    for (const k of ['c1', 'c2', 'side', 'c3', 'c4']) {
      state.points.heart[k].x = 2 * axis - state.points.heart[k].x;
    }
    state.heartEditSide = newSide;
    $('btn-heart-right').classList.toggle('active', newSide === 'right');
    $('btn-heart-left').classList.toggle('active', newSide === 'left');
    renderAll();
  }

  // =========================================================================
  // РЕНДЕР ВКЛАДКИ 1 — ОБВОДКА ПО ФОТО
  // =========================================================================
  function renderTraceOverlay() {
    const geo = currentGeo;
    const { outer, topFlap, bottomFlap, heart } = state.points;
    const cx = getAxisX();
    const layers = state.layers;

    const gSides = $('trace-overlay-sides');
    const gOuter = $('trace-overlay-outer');
    const gBottom = $('trace-overlay-bottom');
    const gTop = $('trace-overlay-top');
    const gStitch = $('trace-overlay-stitch');
    const gAxis = $('trace-overlay-axis');
    const gHeart = $('trace-overlay-heart');
    const gHandles = $('trace-overlay-handles');

    [gSides, gOuter, gBottom, gTop, gStitch, gAxis, gHeart, gHandles].forEach(clearGroup);

    // Масштабирование толщин линий и узлов пропорционально viewBox
    const pxUnit = state.view.w / 1000;
    const sw = (n) => Math.max(1.2, n * pxUnit);

    // 4. Боковые секции
    if (layers.sides) {
      el('path', {
        d: Geo.polyToSvgPath([topFlap.left, bottomFlap.underLeft, bottomFlap.left], true),
        fill: 'rgba(134, 142, 150, 0.22)',
        stroke: 'rgba(73, 80, 87, 0.6)',
        'stroke-width': sw(1.5)
      }, gSides);
      el('path', {
        d: Geo.polyToSvgPath([topFlap.right, bottomFlap.underRight, bottomFlap.right], true),
        fill: 'rgba(134, 142, 150, 0.22)',
        stroke: 'rgba(73, 80, 87, 0.6)',
        'stroke-width': sw(1.5)
      }, gSides);
    }

    // 1. Внешний контур подушки (калибровочная рамка)
    if (layers.outer) {
      el('path', {
        d: Geo.polyToSvgPath([outer.tl, outer.tr, outer.br, outer.bl], true),
        fill: 'none',
        stroke: '#0284c7',
        'stroke-width': sw(2.6),
        'stroke-linejoin': 'round'
      }, gOuter);
    }

    // 3. Нижний клапан
    if (layers.bottomFlap) {
      el('path', {
        d: Geo.polyToSvgPath([outer.bl, bottomFlap.left, bottomFlap.underLeft], false),
        fill: 'none',
        stroke: '#2b8a3e',
        'stroke-width': sw(2.8),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }, gBottom);
      el('path', {
        d: Geo.polyToSvgPath([outer.br, bottomFlap.right, bottomFlap.underRight], false),
        fill: 'none',
        stroke: '#2b8a3e',
        'stroke-width': sw(2.8),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }, gBottom);
      // Нижний срез
      el('line', {
        x1: outer.bl.x, y1: outer.bl.y, x2: outer.br.x, y2: outer.br.y,
        stroke: '#2b8a3e', 'stroke-width': sw(2.2), 'stroke-dasharray': `${sw(6)} ${sw(4)}`
      }, gBottom);
    }

    // 2. Верхний клапан (пятиугольник)
    if (layers.topFlap) {
      el('path', {
        d: Geo.polyToSvgPath([outer.tl, topFlap.left, topFlap.apex, topFlap.right, outer.tr], true),
        fill: 'rgba(217, 72, 15, 0.06)',
        stroke: '#d9480f',
        'stroke-width': sw(2.8),
        'stroke-linejoin': 'round'
      }, gTop);
    }

    // Декоративная строчка клапанов (пунктир)
    if (layers.stitch) {
      if (layers.topFlap) {
        el('path', {
          d: Geo.polyToSvgPath(geo.px.topFlapStitch, false),
          fill: 'none',
          stroke: '#fff3e6',
          'stroke-width': sw(2.1),
          'stroke-dasharray': `${sw(5.5)} ${sw(4.5)}`,
          'stroke-linecap': 'round'
        }, gStitch);
        el('path', {
          d: Geo.polyToSvgPath(geo.px.topFlapStitch, false),
          fill: 'none',
          stroke: '#a6360b',
          'stroke-width': sw(1.2),
          'stroke-dasharray': `${sw(5.5)} ${sw(4.5)}`,
          'stroke-linecap': 'round'
        }, gStitch);
      }
      if (layers.bottomFlap) {
        for (const pts of [geo.px.botFlapStitchL, geo.px.botFlapStitchR]) {
          el('path', {
            d: Geo.polyToSvgPath(pts, false),
            fill: 'none',
            stroke: '#e8faed',
            'stroke-width': sw(2.1),
            'stroke-dasharray': `${sw(5.5)} ${sw(4.5)}`,
            'stroke-linecap': 'round'
          }, gStitch);
          el('path', {
            d: Geo.polyToSvgPath(pts, false),
            fill: 'none',
            stroke: '#1b5e20',
            'stroke-width': sw(1.2),
            'stroke-dasharray': `${sw(5.5)} ${sw(4.5)}`,
            'stroke-linecap': 'round'
          }, gStitch);
        }
      }
    }

    // Ось симметрии
    if (state.symmetry) {
      el('line', {
        x1: cx, y1: Math.min(outer.tl.y, outer.tr.y) - 35,
        x2: cx, y2: Math.max(outer.bl.y, outer.br.y) + 35,
        stroke: 'rgba(2, 132, 199, 0.72)',
        'stroke-width': sw(1.5),
        'stroke-dasharray': `${sw(9)} ${sw(5)} ${sw(2)} ${sw(5)}`
      }, gAxis);
    }

    // 5. Сердце из фетра (кривые Безье + отзеркаленная половина)
    if (layers.heart) {
      el('path', {
        d: Geo.segmentsToSvgPath(geo.px.heartAllSegs, true),
        fill: 'rgba(230, 119, 0, 0.08)',
        stroke: '#ffd43b',
        'stroke-width': sw(2.7),
        'stroke-linejoin': 'round'
      }, gHeart);

      if (layers.stitch) {
        el('path', {
          d: Geo.polyToSvgPath(geo.px.heartStitchPts, true),
          fill: 'none',
          stroke: '#ffffff',
          'stroke-width': sw(1.7),
          'stroke-dasharray': `${sw(4)} ${sw(3.5)}`,
          opacity: '0.92'
        }, gHeart);
      }
    }

    // Контрольные узлы и рычаги Безье
    if (layers.handles) {
      if (layers.outer) {
        addHandle(gHandles, 'outer', 'tl', outer.tl, '#0284c7', 'TL', sw);
        addHandle(gHandles, 'outer', 'tr', outer.tr, '#0284c7', 'TR', sw);
        addHandle(gHandles, 'outer', 'br', outer.br, '#0284c7', 'BR', sw);
        addHandle(gHandles, 'outer', 'bl', outer.bl, '#0284c7', 'BL', sw);
      }
      if (layers.topFlap) {
        addHandle(gHandles, 'topFlap', 'left', topFlap.left, '#d9480f', 'ВЛ', sw);
        addHandle(gHandles, 'topFlap', 'right', topFlap.right, '#d9480f', 'ВП', sw);
        addHandle(gHandles, 'topFlap', 'apex', topFlap.apex, '#d9480f', 'Вершина', sw);
      }
      if (layers.bottomFlap) {
        addHandle(gHandles, 'bottomFlap', 'left', bottomFlap.left, '#2b8a3e', 'НЛ', sw);
        addHandle(gHandles, 'bottomFlap', 'right', bottomFlap.right, '#2b8a3e', 'НП', sw);
        addHandle(gHandles, 'bottomFlap', 'underLeft', bottomFlap.underLeft, '#2b8a3e', 'Стык Л', sw);
        addHandle(gHandles, 'bottomFlap', 'underRight', bottomFlap.underRight, '#2b8a3e', 'Стык П', sw);
      }
      if (layers.heart) {
        // Рычаги Безье для активной половины сердца
        const lines = [
          [heart.cleft, heart.c1],
          [heart.side, heart.c2],
          [heart.side, heart.c3],
          [heart.tip, heart.c4]
        ];
        for (const [a, b] of lines) {
          el('line', {
            x1: a.x, y1: a.y, x2: b.x, y2: b.y,
            stroke: 'rgba(255, 255, 255, 0.85)',
            'stroke-width': sw(1.2),
            'stroke-dasharray': `${sw(3)} ${sw(2.5)}`
          }, gHandles);
        }
        addHandle(gHandles, 'heart', 'cleft', heart.cleft, '#f08c00', '', sw, 5.2);
        addHandle(gHandles, 'heart', 'side', heart.side, '#f08c00', '', sw, 5.2);
        addHandle(gHandles, 'heart', 'tip', heart.tip, '#f08c00', '', sw, 5.2);
        addHandle(gHandles, 'heart', 'c1', heart.c1, '#ffffff', '', sw, 4.4, '#e67700');
        addHandle(gHandles, 'heart', 'c2', heart.c2, '#ffffff', '', sw, 4.4, '#e67700');
        addHandle(gHandles, 'heart', 'c3', heart.c3, '#ffffff', '', sw, 4.4, '#e67700');
        addHandle(gHandles, 'heart', 'c4', heart.c4, '#ffffff', '', sw, 4.4, '#e67700');
      }
    }
  }

  function addHandle(parent, group, key, pt, fill, label, sw, radiusPx, strokeColor) {
    const r = sw(radiusPx || 6.5);
    const circle = el('circle', {
      cx: pt.x.toFixed(1),
      cy: pt.y.toFixed(1),
      r: r.toFixed(2),
      fill,
      stroke: strokeColor || '#ffffff',
      'stroke-width': sw(2).toFixed(2),
      class: 'handle-node',
      'data-group': group,
      'data-key': key
    }, parent);
    circle.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      circle.setPointerCapture(e.pointerId);
      activeDrag = { type: 'handle', group, key, pointerId: e.pointerId };
    });

    if (label) {
      const text = el('text', {
        x: (pt.x + r + sw(4)).toFixed(1),
        y: (pt.y + sw(3.5)).toFixed(1),
        class: 'handle-label',
        'font-size': (sw(11.5)).toFixed(1)
      }, parent);
      text.textContent = label;
    }
  }

  // =========================================================================
  // РЕНДЕР ПРАВОЙ ПАНЕЛИ ЗАМЕРОВ
  // =========================================================================
  function renderMetrics() {
    const { dims, W, H, stitchMm, heartStitchMm } = currentGeo;
    const rows = [
      ['Ширина (верх / низ)', `${Geo.fmtCm(W)} / ${Geo.fmtCm(W)} см`],
      ['Высота (лево / право)', `${Geo.fmtCm(H)} / ${Geo.fmtCm(H)} см`],
      ['Верт. верх. клапана', `${Geo.fmtCm(dims.topSideHL)} см`],
      ['Глубина верх. клапана', `${Geo.fmtCm(dims.topApexDepthCm)} см`],
      ['От вершины до низа', `${Geo.fmtCm(dims.apexToBottomCm)} см`],
      ['Полная диаг. верх. клап.', `${Geo.fmtCm(dims.topDiagFullL)} см`],
      ['Видим. диаг. верх. клап.', `${Geo.fmtCm(dims.topDiagVisibleL)} см`],
      ['Верт. нижн. клапана', `${Geo.fmtCm(dims.botSideHL)} см`],
      ['Диаг. нижн. клапана', `${Geo.fmtCm(dims.botDiagL)} см`],
      ['Видим. боковая секция', `${Geo.fmtCm(dims.sideSectionHL)} см`],
      ['Расст. между стыками', `${Geo.fmtCm(dims.underSpanCm)} см`],
      ['Отстрочка клапанов', `${stitchMm.toFixed(1).replace('.', ',')} мм`]
    ];

    $('live-metrics').innerHTML = rows
      .map(
        ([k, v]) =>
          `<div class="metric-row"><span class="metric-label">${k}</span><span class="metric-val">${v}</span></div>`
      )
      .join('');

    const hRows = [
      ['Ширина сердца', `${Geo.fmtMm(dims.heartWidthMm)} мм (${Geo.fmtCm(dims.heartWidthCm)} см)`],
      ['Высота сердца', `${Geo.fmtMm(dims.heartHeightMm)} мм (${Geo.fmtCm(dims.heartHeightCm)} см)`],
      ['От верх. края до сердца', `${Geo.fmtCm(dims.heartTopOffsetCm)} см`],
      ['От сердца до нижн. края', `${Geo.fmtCm(dims.heartBottomOffsetCm)} см`],
      ['Шов ручной (пунктир)', `${heartStitchMm.toFixed(1).replace('.', ',')} мм`],
      ['Припуск для фетра', '0 мм (без припусков)']
    ];

    $('live-heart-metrics').innerHTML = hRows
      .map(
        ([k, v]) =>
          `<div class="metric-row"><span class="metric-label">${k}</span><span class="metric-val highlight">${v}</span></div>`
      )
      .join('');
  }

  // =========================================================================
  // РЕНДЕР ВКЛАДКИ 2 — ТЕХНИЧЕСКИЙ ЧЕРТЁЖ (чистый вектор + выносные размеры)
  // =========================================================================
  function renderBlueprint() {
    const svg = $('blueprint-svg');
    clearGroup(svg);
    const { W, H, seamLinenCm, stitchMm, heartStitchMm, cm, dims, cutList } = currentGeo;

    $('blueprint-meta').textContent =
      `Ортогональная схема • Готовое изделие ${Geo.fmtCm(W)} × ${Geo.fmtCm(H)} см • Сетка 1 см / 5 см • Припуск лён ${Geo.fmtCm(seamLinenCm)} см`;

    const VB_W = 1040;
    const VB_H = 680;
    svg.setAttribute('viewBox', `0 0 ${VB_W} ${VB_H}`);
    const padL = 156;
    const padR = 156;
    const padT = 92;
    const padB = 104;
    const scale = Math.min((VB_W - padL - padR) / (W + 2 * seamLinenCm), (VB_H - padT - padB) / (H + 2 * seamLinenCm));
    const ox = (VB_W - W * scale) / 2;
    const oy = (VB_H - 12 - H * scale) / 2;
    const X = (v) => ox + v * scale;
    const Y = (v) => oy + v * scale;

    const defs = el('defs', {}, svg);
    const mStart = el('marker', {
      id: 'dim-arr', viewBox: '0 0 10 10', refX: 9, refY: 5,
      markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse'
    }, defs);
    el('path', { d: 'M 1 2 L 9 5 L 1 8 z', fill: '#37322d' }, mStart);

    // Белый фон
    el('rect', { x: 0, y: 0, width: VB_W, height: VB_H, fill: '#ffffff' }, svg);

    // Сетка 1 см / 5 см
    const gGrid = el('g', {}, svg);
    for (let gx = 0; gx <= Math.ceil(W); gx++) {
      if (gx > W + 0.001) continue;
      const major = gx % 5 === 0 || gx === Math.round(W);
      el('line', {
        x1: X(gx), y1: Y(0), x2: X(gx), y2: Y(H),
        stroke: major ? '#ded7cb' : '#f1ede6',
        'stroke-width': major ? 1 : 0.65
      }, gGrid);
    }
    for (let gy = 0; gy <= Math.ceil(H); gy++) {
      if (gy > H + 0.001) continue;
      const major = gy % 5 === 0 || gy === Math.round(H);
      el('line', {
        x1: X(0), y1: Y(gy), x2: X(W), y2: Y(gy),
        stroke: major ? '#ded7cb' : '#f1ede6',
        'stroke-width': major ? 1 : 0.65
      }, gGrid);
    }

    // Припуск на швы (пунктир)
    if (seamLinenCm > 0) {
      el('rect', {
        x: X(-seamLinenCm), y: Y(-seamLinenCm),
        width: (W + 2 * seamLinenCm) * scale,
        height: (H + 2 * seamLinenCm) * scale,
        fill: 'none',
        stroke: '#7a7064',
        'stroke-width': 1.4,
        'stroke-dasharray': '7 5'
      }, svg);
    }

    // Боковые секции
    for (const poly of [cm.leftSidePoly, cm.rightSidePoly]) {
      el('path', {
        d: Geo.polyToSvgPath(poly.map((p) => ({ x: X(p.x), y: Y(p.y) })), true),
        fill: '#f3eee4', stroke: 'none'
      }, svg);
    }

    // Нижний клапан
    el('path', {
      d: Geo.polyToSvgPath([
        { x: X(0), y: Y(H) },
        { x: X(cm.botL.x), y: Y(cm.botL.y) },
        { x: X(cm.underL.x), y: Y(cm.underL.y) },
        { x: X(cm.underR.x), y: Y(cm.underR.y) },
        { x: X(cm.botR.x), y: Y(cm.botR.y) },
        { x: X(W), y: Y(H) }
      ], true),
      fill: '#ebe4d6', stroke: 'none'
    }, svg);

    // Верхний клапан
    el('path', {
      d: Geo.polyToSvgPath(cm.topFlapPoly.map((p) => ({ x: X(p.x), y: Y(p.y) })), true),
      fill: '#fbf9f5', stroke: 'none'
    }, svg);

    // Ось симметрии
    el('line', {
      x1: X(W / 2), y1: Y(-seamLinenCm) - 18,
      x2: X(W / 2), y2: Y(H + seamLinenCm) + 18,
      stroke: '#1e6091', 'stroke-width': 1.1, 'stroke-dasharray': '12 5 2 5'
    }, svg);

    // Основные контуры
    el('rect', {
      x: X(0), y: Y(0), width: W * scale, height: H * scale,
      fill: 'none', stroke: '#27221d', 'stroke-width': 2.2
    }, svg);

    // Нижний клапан
    el('path', {
      d: Geo.polyToSvgPath([
        { x: X(cm.botL.x), y: Y(cm.botL.y) },
        { x: X(cm.underL.x), y: Y(cm.underL.y) }
      ], false),
      fill: 'none', stroke: '#2c6e49', 'stroke-width': 2.1
    }, svg);
    el('path', {
      d: Geo.polyToSvgPath([
        { x: X(cm.botR.x), y: Y(cm.botR.y) },
        { x: X(cm.underR.x), y: Y(cm.underR.y) }
      ], false),
      fill: 'none', stroke: '#2c6e49', 'stroke-width': 2.1
    }, svg);

    // Верхний клапан
    el('path', {
      d: Geo.polyToSvgPath([
        { x: X(0), y: Y(0) },
        { x: X(cm.topL.x), y: Y(cm.topL.y) },
        { x: X(cm.apex.x), y: Y(cm.apex.y) },
        { x: X(cm.topR.x), y: Y(cm.topR.y) },
        { x: X(W), y: Y(0) }
      ], false),
      fill: 'none', stroke: '#b84a27', 'stroke-width': 2.3, 'stroke-linejoin': 'round'
    }, svg);

    // Декоративная строчка
    el('path', {
      d: Geo.polyToSvgPath(cm.topFlapStitch.map((p) => ({ x: X(p.x), y: Y(p.y) })), false),
      fill: 'none', stroke: '#9f613b', 'stroke-width': 1.2, 'stroke-dasharray': '5 4'
    }, svg);
    for (const st of [cm.botFlapStitchL, cm.botFlapStitchR]) {
      el('path', {
        d: Geo.polyToSvgPath(st.map((p) => ({ x: X(p.x), y: Y(p.y) })), false),
        fill: 'none', stroke: '#2c6e49', 'stroke-width': 1.1, 'stroke-dasharray': '5 4'
      }, svg);
    }

    // Долевая нить
    const gx = X(W * 0.2);
    const gy1 = Y(1.4);
    const gy2 = Y(Math.min(H * 0.26, 7.6));
    el('line', {
      x1: gx, y1: gy1, x2: gx, y2: gy2,
      stroke: '#37322d', 'stroke-width': 1.3,
      'marker-start': 'url(#dim-arr)', 'marker-end': 'url(#dim-arr)'
    }, svg);
    const gTxt = el('text', {
      x: gx + 9, y: (gy1 + gy2) / 2 + 4,
      fill: '#37322d', 'font-size': 11, 'font-weight': 600
    }, svg);
    gTxt.textContent = 'Долевая нить';

    // Сердце
    const heartSvgSegs = cm.heartAllSegs.map((s) => ({
      p0: { x: X(s.p0.x), y: Y(s.p0.y) },
      c1: { x: X(s.c1.x), y: Y(s.c1.y) },
      c2: { x: X(s.c2.x), y: Y(s.c2.y) },
      p1: { x: X(s.p1.x), y: Y(s.p1.y) }
    }));
    el('path', {
      d: Geo.segmentsToSvgPath(heartSvgSegs, true),
      fill: '#a6262e', stroke: '#6d161b', 'stroke-width': 1.6
    }, svg);
    el('path', {
      d: Geo.polyToSvgPath(cm.heartStitchPts.map((p) => ({ x: X(p.x), y: Y(p.y) })), true),
      fill: 'none', stroke: '#ffeae6', 'stroke-width': 1.0, 'stroke-dasharray': '4 3.5'
    }, svg);

    // Хелпер выносной размерной линии
    const dimLine = (x1, y1, x2, y2, text, color, extFn) => {
      if (extFn) extFn();
      el('line', {
        x1, y1, x2, y2,
        stroke: color || '#37322d',
        'stroke-width': 1.15,
        'marker-start': 'url(#dim-arr)',
        'marker-end': 'url(#dim-arr)'
      }, svg);
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const estW = text.length * 6.5 + 12;
      el('rect', {
        x: mx - estW / 2, y: my - 9, width: estW, height: 18,
        rx: 3, fill: '#ffffff', stroke: 'none'
      }, svg);
      const t = el('text', {
        x: mx, y: my + 4,
        'text-anchor': 'middle',
        fill: color || '#27221d',
        'font-size': 11.5,
        'font-weight': 700
      }, svg);
      t.textContent = text;
    };

    const extLine = (x1, y1, x2, y2) =>
      el('line', { x1, y1, x2, y2, stroke: '#b8afa2', 'stroke-width': 0.9 }, svg);

    // Ширина сверху и снизу
    const topDimY = Y(-seamLinenCm) - 28;
    dimLine(X(0), topDimY, X(W), topDimY, `Ширина верх: ${Geo.fmtCm(W)} см`, '#27221d', () => {
      extLine(X(0), Y(0), X(0), topDimY - 6);
      extLine(X(W), Y(0), X(W), topDimY - 6);
    });
    const botDimY = Y(H + seamLinenCm) + 30;
    dimLine(X(0), botDimY, X(W), botDimY, `Ширина низ: ${Geo.fmtCm(W)} см`, '#27221d', () => {
      extLine(X(0), Y(H), X(0), botDimY + 6);
      extLine(X(W), Y(H), X(W), botDimY + 6);
    });

    // Высота общая слева + вертикали клапанов слева
    const lxOuter = X(-seamLinenCm) - 96;
    const lxInner = X(-seamLinenCm) - 32;
    dimLine(lxOuter, Y(0), lxOuter, Y(H), `${Geo.fmtCm(H)} см`, '#27221d', () => {
      extLine(X(0), Y(0), lxOuter - 6, Y(0));
      extLine(X(0), Y(H), lxOuter - 6, Y(H));
    });
    extLine(X(0), Y(cm.topL.y), lxInner - 6, Y(cm.topL.y));
    extLine(X(0), Y(cm.botL.y), lxInner - 6, Y(cm.botL.y));
    dimLine(lxInner, Y(0), lxInner, Y(cm.topL.y), `${Geo.fmtCm(dims.topSideHL)} см`, '#b84a27');
    dimLine(lxInner, Y(cm.topL.y), lxInner, Y(cm.botL.y), `${Geo.fmtCm(dims.sideSectionHL)} см`, '#6e6459');
    dimLine(lxInner, Y(cm.botL.y), lxInner, Y(H), `${Geo.fmtCm(dims.botSideHL)} см`, '#2c6e49');

    // Справа: глубина верхнего клапана до вершины + от вершины до низа + общая высота
    const rxInner = X(W + seamLinenCm) + 32;
    const rxOuter = X(W + seamLinenCm) + 96;
    extLine(X(cm.apex.x), Y(cm.apex.y), rxInner + 6, Y(cm.apex.y));
    extLine(X(W), Y(0), rxOuter + 6, Y(0));
    extLine(X(W), Y(H), rxOuter + 6, Y(H));
    dimLine(rxInner, Y(0), rxInner, Y(cm.apex.y), `${Geo.fmtCm(dims.topApexDepthCm)} см`, '#b84a27');
    dimLine(rxInner, Y(cm.apex.y), rxInner, Y(H), `${Geo.fmtCm(dims.apexToBottomCm)} см`, '#2c6e49');
    dimLine(rxOuter, Y(0), rxOuter, Y(H), `${Geo.fmtCm(H)} см`, '#27221d');

    // Бейджи длин диагоналей
    const edgeBadge = (a, b, label, color, offPx) => {
      const x1 = X(a.x), y1 = Y(a.y), x2 = X(b.x), y2 = Y(b.y);
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1) return;
      const nx = -(y2 - y1) / L;
      const ny = (x2 - x1) / L;
      const mx = (x1 + x2) / 2 + nx * offPx;
      const my = (y1 + y2) / 2 + ny * offPx;
      const bw = label.length * 6.2 + 12;
      el('rect', { x: mx - bw / 2, y: my - 9, width: bw, height: 18, rx: 4, fill: 'rgba(255,255,255,0.94)', stroke: color, 'stroke-width': 0.8 }, svg);
      const t = el('text', { x: mx, y: my + 3.8, 'text-anchor': 'middle', fill: color, 'font-size': 10.5, 'font-weight': 700 }, svg);
      t.textContent = label;
    };

    edgeBadge(cm.topL, cm.underL, `верх. до стыка: ${Geo.fmtCm(dims.topDiagVisibleL)} см`, '#b84a27', -22);
    edgeBadge(cm.topR, cm.underR, `вся диаг.: ${Geo.fmtCm(dims.topDiagFullR)} см`, '#b84a27', 22);
    edgeBadge(cm.botL, cm.underL, `низ. диаг.: ${Geo.fmtCm(dims.botDiagL)} см`, '#2c6e49', -22);
    edgeBadge(cm.botR, cm.underR, `низ. диаг.: ${Geo.fmtCm(dims.botDiagR)} см`, '#2c6e49', 22);

    // Подпись сердца
    const hBadgeY = Y(Math.min(H - 1.3, cm.heartBounds.maxY + 2.3));
    const hText = `Сердце: ${Geo.fmtMm(dims.heartWidthMm)} × ${Geo.fmtMm(dims.heartHeightMm)} мм (${Geo.fmtCm(dims.heartWidthCm)} × ${Geo.fmtCm(dims.heartHeightCm)} см)`;
    const hw = hText.length * 6.2 + 16;
    el('rect', { x: X(W / 2) - hw / 2, y: hBadgeY - 10, width: hw, height: 20, rx: 5, fill: '#fff5f5', stroke: '#a6262e', 'stroke-width': 0.9 }, svg);
    const ht = el('text', { x: X(W / 2), y: hBadgeY + 4, 'text-anchor': 'middle', fill: '#8c1d24', 'font-size': 11, 'font-weight': 700 }, svg);
    ht.textContent = hText;

    // Легенда внизу чертежа
    const leg = el('text', {
      x: VB_W / 2, y: VB_H - 14,
      'text-anchor': 'middle', fill: '#6e6459', 'font-size': 11
    }, svg);
    leg.textContent = `Сетка: 1 см / 5 см  •  Пунктир по периметру: припуск ${Geo.fmtCm(seamLinenCm)} см  •  Отстрочка клапанов: ${stitchMm.toFixed(1).replace('.', ',')} мм  •  Шов сердца: ${heartStitchMm.toFixed(1).replace('.', ',')} мм`;

    // Превью листа 2 (сердце + квадрат 5×5 см)
    renderHeartPreview();

    // Таблица раскроя
    $('cut-table-body').innerHTML = cutList
      .map(
        (r) => `
          <tr>
            <td><strong>${r.part}</strong></td>
            <td>${r.material}</td>
            <td>${r.qty}</td>
            <td class="num">${r.netSize}</td>
            <td>${r.allowance}</td>
            <td class="num" style="color:#9c3b1d">${r.cutSize}</td>
          </tr>
        `
      )
      .join('');
  }

  function renderHeartPreview() {
    const svg = $('heart-preview-svg');
    clearGroup(svg);
    const { allSegs, stitchPts, widthMm, heightMm } = currentGeo.heartMmCentered;

    el('rect', { x: 0, y: 0, width: 280, height: 240, fill: '#ffffff' }, svg);

    // Мини-контрольный квадрат 5×5 см слева сверху в общем масштабе с сердцем
    const sc = Math.min(130 / Math.max(widthMm, 60), 115 / Math.max(heightMm, 60));
    const sqPx = 50 * sc;
    const sqX = 20;
    const sqY = 20;
    el('rect', {
      x: sqX, y: sqY, width: sqPx, height: sqPx,
      fill: '#faf7f2', stroke: '#27221d', 'stroke-width': 1.4
    }, svg);
    el('text', {
      x: sqX + sqPx / 2, y: sqY + sqPx / 2 + 3,
      'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: '#27221d'
    }, svg).textContent = '5×5 см';

    const cx = 165;
    const cy = 128;
    const segs = allSegs.map((s) => ({
      p0: { x: cx + s.p0.x * sc, y: cy + s.p0.y * sc },
      c1: { x: cx + s.c1.x * sc, y: cy + s.c1.y * sc },
      c2: { x: cx + s.c2.x * sc, y: cy + s.c2.y * sc },
      p1: { x: cx + s.p1.x * sc, y: cy + s.p1.y * sc }
    }));
    el('line', {
      x1: cx, y1: cy - (heightMm * sc) / 2 - 14,
      x2: cx, y2: cy + (heightMm * sc) / 2 + 14,
      stroke: '#1e6091', 'stroke-width': 1, 'stroke-dasharray': '6 4'
    }, svg);
    el('path', {
      d: Geo.segmentsToSvgPath(segs, true),
      fill: '#fdf2f2', stroke: '#27221d', 'stroke-width': 1.8
    }, svg);
    el('path', {
      d: Geo.polyToSvgPath(stitchPts.map((p) => ({ x: cx + p.x * sc, y: cy + p.y * sc })), true),
      fill: 'none', stroke: '#a6262e', 'stroke-width': 1.1, 'stroke-dasharray': '4 3'
    }, svg);
    el('text', {
      x: cx, y: 224, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#6e6459'
    }, svg).textContent = `1:1 на PDF: ${Geo.fmtMm(widthMm)} × ${Geo.fmtMm(heightMm)} мм`;

    const qtyText =
      state.heartQty === '2'
        ? '×2 (объёмное сердце со сшивкой)'
        : state.heartQty === '1'
          ? '×1 (плоская аппликация)'
          : '×1 (плоское) или ×2 (объёмное)';

    $('heart-sheet-info').innerHTML = `
      <div class="metrics-list">
        <div class="metric-row"><span class="metric-label">Название детали</span><span class="metric-val">СЕРДЦЕ (жёсткий фетр 1–1,2 мм)</span></div>
        <div class="metric-row"><span class="metric-label">Точный размер 1:1</span><span class="metric-val highlight">${Geo.fmtMm(widthMm)} × ${Geo.fmtMm(heightMm)} мм (${Geo.fmtCm(widthMm / 10)} × ${Geo.fmtCm(heightMm / 10)} см)</span></div>
        <div class="metric-row"><span class="metric-label">Количество</span><span class="metric-val">${qtyText}</span></div>
        <div class="metric-row"><span class="metric-label">Припуски</span><span class="metric-val">Без припусков (0 мм)</span></div>
        <div class="metric-row"><span class="metric-label">Линия ручного шва</span><span class="metric-val">пунктир ${currentGeo.heartStitchMm.toFixed(1).replace('.', ',')} мм от края</span></div>
        <div class="metric-row"><span class="metric-label">Контроль масштаба</span><span class="metric-val">квадрат ровно 5 × 5 см (50 × 50 мм)</span></div>
      </div>
      <p class="hint-box" style="margin-top:12px;">
        При печати листа 2 обязательно выберите <strong>«Печать 100% / Actual Size»</strong> (без подгонки под поля). PDF формируется векторно с безопасными полями <strong>14 мм</strong> со всех сторон.
      </p>
    `;
  }

  function renderAll() {
    currentGeo = Geo.computeGeometry(state);
    renderTraceOverlay();
    renderMetrics();
    renderBlueprint();
  }

  // =========================================================================
  // СОБЫТИЯ И УПРАВЛЕНИЕ
  // =========================================================================
  function switchTab(tab) {
    const isTrace = tab === 'trace';
    $('tab-trace').classList.toggle('active', isTrace);
    $('tab-blueprint').classList.toggle('active', !isTrace);
    $('tab-btn-trace').classList.toggle('active', isTrace);
    $('tab-btn-blueprint').classList.toggle('active', !isTrace);
    $('tab-btn-trace').setAttribute('aria-selected', String(isTrace));
    $('tab-btn-blueprint').setAttribute('aria-selected', String(!isTrace));
    if (isTrace) {
      applyViewBox();
    } else {
      renderBlueprint();
    }
  }

  function bindEvents() {
    $('app-version').textContent = APP_VERSION;

    // Вкладки
    $('tab-btn-trace').addEventListener('click', () => switchTab('trace'));
    $('tab-btn-blueprint').addEventListener('click', () => switchTab('blueprint'));
    $('btn-open-blueprint').addEventListener('click', () => switchTab('blueprint'));
    $('btn-back-trace').addEventListener('click', () => switchTab('trace'));

    // Прозрачность фото
    $('photo-opacity').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      state.photoOpacity = val / 100;
      $('photo-opacity-val').textContent = `${val}%`;
      $('trace-photo').setAttribute('opacity', String(state.photoOpacity));
    });

    // Калибровка
    const bindNum = (id, key, minV, maxV) => {
      $(id).addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) {
          state[key] = Geo.clamp(v, minV, maxV);
          renderAll();
        }
      });
    };
    bindNum('input-width-cm', 'widthCm', 10, 120);
    bindNum('input-height-cm', 'heightCm', 10, 120);
    bindNum('input-seam-linen', 'seamLinenCm', 0, 5);
    bindNum('input-stitch-mm', 'stitchMm', 2, 15);
    bindNum('input-overlap-cm', 'overlapCm', 8, 25);

    $('input-heart-qty').addEventListener('change', (e) => {
      state.heartQty = e.target.value;
      renderBlueprint();
    });

    // Симметрия и слои
    $('chk-symmetry').addEventListener('change', (e) => {
      state.symmetry = e.target.checked;
      if (state.symmetry) {
        const cx = getAxisX();
        const { outer, topFlap, bottomFlap, heart } = state.points;
        outer.tr.x = 2 * cx - outer.tl.x;
        outer.tr.y = outer.tl.y;
        outer.br.x = 2 * cx - outer.bl.x;
        outer.br.y = outer.bl.y;
        topFlap.right.y = topFlap.left.y;
        topFlap.right.x = interpolateSideX(outer.tr, outer.br, topFlap.right.y);
        topFlap.apex.x = cx;
        bottomFlap.right.y = bottomFlap.left.y;
        bottomFlap.right.x = interpolateSideX(outer.tr, outer.br, bottomFlap.right.y);
        bottomFlap.underRight = { x: 2 * cx - bottomFlap.underLeft.x, y: bottomFlap.underLeft.y };
        heart.cleft.x = heart.tip.x;
      }
      renderAll();
    });

    const layerMap = {
      'layer-outer': 'outer',
      'layer-top-flap': 'topFlap',
      'layer-bottom-flap': 'bottomFlap',
      'layer-sides': 'sides',
      'layer-heart': 'heart',
      'layer-stitch': 'stitch',
      'layer-handles': 'handles'
    };
    for (const [id, key] of Object.entries(layerMap)) {
      $(id).addEventListener('change', (e) => {
        state.layers[key] = e.target.checked;
        renderTraceOverlay();
      });
    }

    $('btn-heart-right').addEventListener('click', () => flipHeartEditSide('right'));
    $('btn-heart-left').addEventListener('click', () => flipHeartEditSide('left'));

    // Сброс узлов
    $('btn-reset-nodes').addEventListener('click', () => {
      state.points = createDefaultPoints();
      state.heartEditSide = 'right';
      $('btn-heart-right').classList.add('active');
      $('btn-heart-left').classList.remove('active');
      fitViewToPillow();
      renderAll();
      showToast('Координаты узлов сброшены к эталонным');
    });

    // Замена фото
    $('btn-upload-photo').addEventListener('click', () => $('input-photo').click());
    $('input-photo').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        const img = new Image();
        img.onload = () => {
          state.photoName = file.name;
          state.imgW = img.naturalWidth;
          state.imgH = img.naturalHeight;
          const imgEl = $('trace-photo');
          imgEl.setAttribute('href', dataUrl);
          imgEl.setAttribute('width', String(state.imgW));
          imgEl.setAttribute('height', String(state.imgH));
          $('hud-file').textContent = file.name;
          $('hud-img-size').textContent = `${state.imgW}×${state.imgH} px`;
          // Адаптивное размещение рамки по центру нового фото
          const mx = state.imgW * 0.14;
          const mw = state.imgW * 0.72;
          const mh = mw * (state.heightCm / state.widthCm);
          const my = (state.imgH - mh) / 2;
          const cx = state.imgW / 2;
          state.points = {
            outer: {
              tl: { x: mx, y: my },
              tr: { x: mx + mw, y: my },
              br: { x: mx + mw, y: my + mh },
              bl: { x: mx, y: my + mh }
            },
            topFlap: {
              left: { x: mx, y: my + mh * 0.13 },
              right: { x: mx + mw, y: my + mh * 0.13 },
              apex: { x: cx, y: my + mh * 0.63 }
            },
            bottomFlap: {
              left: { x: mx, y: my + mh * 0.86 },
              right: { x: mx + mw, y: my + mh * 0.86 },
              underLeft: { x: mx + mw * 0.33, y: my + mh * 0.46 },
              underRight: { x: mx + mw * 0.67, y: my + mh * 0.46 }
            },
            heart: {
              cleft: { x: cx, y: my + mh * 0.48 },
              c1: { x: cx + mw * 0.026, y: my + mh * 0.42 },
              c2: { x: cx + mw * 0.114, y: my + mh * 0.42 },
              side: { x: cx + mw * 0.12, y: my + mh * 0.52 },
              c3: { x: cx + mw * 0.122, y: my + mh * 0.59 },
              c4: { x: cx + mw * 0.042, y: my + mh * 0.68 },
              tip: { x: cx, y: my + mh * 0.73 }
            }
          };
          fitViewToPillow();
          renderAll();
          showToast(`Фото загружено: ${file.name}`);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    // Зум и панорамирование
    const svg = $('trace-svg');
    $('btn-fit-pillow').addEventListener('click', () => {
      fitViewToPillow();
      renderTraceOverlay();
    });
    $('btn-fit-all').addEventListener('click', () => {
      fitViewToAll();
      renderTraceOverlay();
    });
    const zoomBy = (factor) => {
      const cx = state.view.x + state.view.w / 2;
      const cy = state.view.y + state.view.h / 2;
      state.view.w = Geo.clamp(state.view.w * factor, 260, state.imgW * 2.5);
      state.view.h = Geo.clamp(state.view.h * factor, 200, state.imgH * 2.5);
      state.view.x = cx - state.view.w / 2;
      state.view.y = cy - state.view.h / 2;
      applyViewBox();
      renderTraceOverlay();
    };
    $('btn-zoom-in').addEventListener('click', () => zoomBy(0.8));
    $('btn-zoom-out').addEventListener('click', () => zoomBy(1.25));

    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      const mouse = clientToSvg(e.clientX, e.clientY);
      const nx = (mouse.x - state.view.x) / state.view.w;
      const ny = (mouse.y - state.view.y) / state.view.h;
      const newW = Geo.clamp(state.view.w * factor, 260, state.imgW * 2.5);
      const newH = newW * (state.view.h / state.view.w);
      state.view.w = newW;
      state.view.h = newH;
      state.view.x = mouse.x - nx * newW;
      state.view.y = mouse.y - ny * newH;
      applyViewBox();
      renderTraceOverlay();
    }, { passive: false });

    svg.addEventListener('pointerdown', (e) => {
      if (e.target.classList && e.target.classList.contains('handle-node')) return;
      svg.classList.add('panning');
      svg.setPointerCapture(e.pointerId);
      activeDrag = {
        type: 'pan',
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startViewX: state.view.x,
        startViewY: state.view.y
      };
    });

    svg.addEventListener('pointermove', (e) => {
      if (!activeDrag || activeDrag.pointerId !== e.pointerId) return;
      if (activeDrag.type === 'handle') {
        const pt = clientToSvg(e.clientX, e.clientY);
        moveHandle(activeDrag.group, activeDrag.key, pt);
        renderAll();
      } else if (activeDrag.type === 'pan') {
        const rect = svg.getBoundingClientRect();
        const dx = ((e.clientX - activeDrag.startClientX) / Math.max(1, rect.width)) * state.view.w;
        const dy = ((e.clientY - activeDrag.startClientY) / Math.max(1, rect.height)) * state.view.h;
        state.view.x = activeDrag.startViewX - dx;
        state.view.y = activeDrag.startViewY - dy;
        applyViewBox();
      }
    });

    const endDrag = () => {
      activeDrag = null;
      svg.classList.remove('panning');
    };
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);

    // Экспорт / сохранение / загрузка JSON
    $('btn-save-json').addEventListener('click', () => {
      const payload = {
        app: 'envelope-pillow-tracer',
        version: APP_VERSION,
        photoName: state.photoName,
        imgW: state.imgW,
        imgH: state.imgH,
        widthCm: state.widthCm,
        heightCm: state.heightCm,
        seamLinenCm: state.seamLinenCm,
        stitchMm: state.stitchMm,
        heartStitchMm: state.heartStitchMm,
        overlapCm: state.overlapCm,
        heartQty: state.heartQty,
        symmetry: state.symmetry,
        heartEditSide: state.heartEditSide,
        points: state.points
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `podushka-konvert-trace-${Math.round(state.widthCm)}x${Math.round(state.heightCm)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Координаты сохранены в JSON');
    });

    $('btn-load-json').addEventListener('click', () => $('input-load-json').click());
    $('input-load-json').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (!data.points || !data.points.outer || !data.points.heart) {
            throw new Error('Неверный формат файла проекта');
          }
          state.widthCm = Number(data.widthCm) || state.widthCm;
          state.heightCm = Number(data.heightCm) || state.heightCm;
          state.seamLinenCm = Number(data.seamLinenCm ?? state.seamLinenCm);
          state.stitchMm = Number(data.stitchMm ?? state.stitchMm);
          state.overlapCm = Number(data.overlapCm ?? state.overlapCm);
          state.heartQty = data.heartQty || state.heartQty;
          state.symmetry = data.symmetry !== false;
          state.heartEditSide = data.heartEditSide === 'left' ? 'left' : 'right';
          state.points = data.points;

          $('input-width-cm').value = state.widthCm;
          $('input-height-cm').value = state.heightCm;
          $('input-seam-linen').value = state.seamLinenCm;
          $('input-stitch-mm').value = state.stitchMm;
          $('input-overlap-cm').value = state.overlapCm;
          $('input-heart-qty').value = state.heartQty;
          $('chk-symmetry').checked = state.symmetry;
          $('btn-heart-right').classList.toggle('active', state.heartEditSide === 'right');
          $('btn-heart-left').classList.toggle('active', state.heartEditSide === 'left');

          fitViewToPillow();
          renderAll();
          showToast('Проект успешно загружен');
        } catch (err) {
          showToast(`Ошибка чтения JSON: ${err.message}`);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Экспорт PDF (A4, 1:1)
    const handleExportPdf = () => {
      try {
        currentGeo = Geo.computeGeometry(state);
        const filename = Pdf.exportPdf(state, currentGeo);
        showToast(`PDF сохранён: ${filename}`);
      } catch (err) {
        console.error('Ошибка экспорта PDF:', err);
        showToast(`Ошибка PDF: ${err.message}`);
      }
    };
    $('btn-export-pdf').addEventListener('click', handleExportPdf);
    $('btn-export-pdf-2').addEventListener('click', handleExportPdf);

    // Печать браузером
    $('btn-print').addEventListener('click', () => {
      switchTab('blueprint');
      setTimeout(() => window.print(), 120);
    });

    window.addEventListener('resize', () => {
      if ($('tab-trace').classList.contains('active')) {
        fitViewToPillow();
        renderTraceOverlay();
      }
    });
  }

  // Публичный API для отладки и автопроверки
  window.EnvelopeApp = {
    getState: () => state,
    getGeo: () => currentGeo,
    switchTab,
    renderAll,
    fitViewToPillow
  };

  function init() {
    bindEvents();
    currentGeo = Geo.computeGeometry(state);
    fitViewToPillow();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
