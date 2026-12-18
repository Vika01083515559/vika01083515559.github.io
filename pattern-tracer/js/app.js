(function (global) {
  'use strict';

  const Geo = global.PatternGeo;
  const Exp = global.PatternExport;

  const COLORS = ['#c86d51', '#3b76a8', '#3d8b63', '#8c5ba6', '#b88428', '#c94a6a', '#2b8a8a'];

  const state = {
    version: '1.2.1',
    photo: {
      dataUrl: null,
      width: 0,
      height: 0,
      opacity: 0.75
    },
    view: {
      x: 40,
      y: 40,
      scale: 1
    },
    mmPerPx: 0.264583, // 96 DPI по умолчанию до калибровки
    calibrated: false,
    calibInfo: null, // { p1, p2, cm }
    parts: [],
    selectedPartId: null,
    tool: 'pencil', // pencil | freehand | symmetry | ellipse | roundrect | marking | select | pan | calibrate
    draft: null, // текущий черновик рисования
    sheet: {
      title: 'Овечка из фетра — выкройка 1:1 / Felt Sheep Pattern',
      showMiniAssembly: true,
      testSquareX: 12,
      testSquareY: 22,
      miniX: 152,
      miniY: 22
    }
  };

  let nextIdCounter = 1;
  function genId() {
    return 'p_' + Date.now().toString(36) + '_' + (nextIdCounter++);
  }

  // DOM
  const svgTrace = document.getElementById('trace-svg');
  const viewportG = document.getElementById('trace-viewport');
  const photoImg = document.getElementById('trace-photo');
  const partsLayer = document.getElementById('trace-parts-layer');
  const draftLayer = document.getElementById('trace-draft-layer');
  const calibLayer = document.getElementById('trace-calib-layer');
  const handlesLayer = document.getElementById('trace-handles-layer');

  const a4Svg = document.getElementById('a4-svg');
  const a4GridLayer = document.getElementById('a4-grid-layer');
  const a4StaticLayer = document.getElementById('a4-static-layer');
  const a4PartsLayer = document.getElementById('a4-parts-layer');
  const a4UiLayer = document.getElementById('a4-ui-layer');

  const partsListEl = document.getElementById('parts-list');
  const partsCountEl = document.getElementById('parts-count');
  const partEditorEl = document.getElementById('part-editor');
  const editNameEl = document.getElementById('edit-part-name');
  const editSubtitleEl = document.getElementById('edit-part-subtitle');
  const scaleStatusEl = document.getElementById('scale-status');
  const hudModeEl = document.getElementById('hud-mode');
  const hudZoomEl = document.getElementById('hud-zoom');
  const toolHintEl = document.getElementById('tool-hint');
  const btnFinishContour = document.getElementById('btn-finish-contour');

  const a4SelectedBox = document.getElementById('a4-selected-box');
  const a4SelectedName = document.getElementById('a4-selected-name');
  const a4RotateRange = document.getElementById('a4-rotate-range');
  const a4RotateNum = document.getElementById('a4-rotate-num');

  // Интерактивное состояние перетаскивания
  let dragState = null;
  let spacePressed = false;
  let calibTemp = { p1: null, p2: null };

  function showToast(msg) {
    const el = document.getElementById('status-toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const k in attrs) {
        el.setAttribute(k, attrs[k]);
      }
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function getSelectedPart() {
    return state.parts.find(p => p.id === state.selectedPartId) || null;
  }

  function clientToPhotoCoords(clientX, clientY) {
    const rect = svgTrace.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - state.view.x) / state.view.scale,
      y: (sy - state.view.y) / state.view.scale
    };
  }

  function updateViewportTransform() {
    viewportG.setAttribute('transform', `translate(${state.view.x}, ${state.view.y}) scale(${state.view.scale})`);
    hudZoomEl.textContent = Math.round(state.view.scale * 100) + '%';
  }

  function fitPhotoToScreen() {
    const rect = svgTrace.getBoundingClientRect();
    if (!state.photo.width || !state.photo.height || !rect.width || !rect.height) {
      state.view = { x: 40, y: 40, scale: 1 };
      updateViewportTransform();
      return;
    }
    const pad = 40;
    const scale = Math.min(
      (rect.width - pad * 2) / state.photo.width,
      (rect.height - pad * 2) / state.photo.height,
      2.5
    );
    state.view.scale = Math.max(0.1, scale);
    state.view.x = (rect.width - state.photo.width * state.view.scale) / 2;
    state.view.y = (rect.height - state.photo.height * state.view.scale) / 2;
    updateViewportTransform();
  }

  // ==================== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ====================
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
      if (tab === 'sheet') {
        ensurePartsPlacedOnA4();
        renderA4Sheet();
      } else {
        renderTraceCanvas();
      }
    });
  });

  // ==================== ЗАГРУЗКА ФОТО ====================
  const inputPhoto = document.getElementById('input-photo');
  document.getElementById('btn-upload-photo').addEventListener('click', () => inputPhoto.click());
  inputPhoto.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.photo.dataUrl = reader.result;
        state.photo.width = img.width;
        state.photo.height = img.height;
        photoImg.setAttribute('href', reader.result);
        photoImg.setAttribute('width', img.width);
        photoImg.setAttribute('height', img.height);
        fitPhotoToScreen();
        renderTraceCanvas();
        showToast('Фото загружено. Задайте масштаб в 2 клика!');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    inputPhoto.value = '';
  });

  const opacityInput = document.getElementById('photo-opacity');
  const opacityVal = document.getElementById('photo-opacity-val');
  opacityInput.addEventListener('input', () => {
    const v = Number(opacityInput.value);
    state.photo.opacity = v / 100;
    photoImg.setAttribute('opacity', state.photo.opacity);
    opacityVal.textContent = v + '%';
  });

  document.getElementById('btn-zoom-fit').addEventListener('click', fitPhotoToScreen);

  function zoomByCenter(factor) {
    const rect = svgTrace.getBoundingClientRect();
    const mx = rect.width / 2;
    const my = rect.height / 2;
    const nextScale = Math.max(0.08, Math.min(12, state.view.scale * factor));
    state.view.x = mx - ((mx - state.view.x) / state.view.scale) * nextScale;
    state.view.y = my - ((my - state.view.y) / state.view.scale) * nextScale;
    state.view.scale = nextScale;
    updateViewportTransform();
  }
  document.getElementById('btn-zoom-in').addEventListener('click', () => zoomByCenter(1.2));
  document.getElementById('btn-zoom-out').addEventListener('click', () => zoomByCenter(1 / 1.2));

  const rightPanelEl = document.querySelector('.right-panel');
  const btnMobileParts = document.getElementById('btn-mobile-parts');
  if (btnMobileParts) {
    btnMobileParts.addEventListener('click', () => {
      rightPanelEl.classList.toggle('mobile-open');
    });
  }

  // ==================== ИНСТРУМЕНТЫ ====================
  const toolHints = {
    pencil: '<b>Карандаш:</b> просто зажмите кнопку мыши или ведите пальцем по краю детали! Когда отпустите — контур сам сгладится и замкнётся.',
    freehand: '<b>По точкам:</b> кликайте по краю детали. Нажмите <b>Enter</b>, кнопку «Завершить деталь» или кликните в первую точку, чтобы замкнуть контур.',
    symmetry: '<b>Симметрия (½ детали):</b> сначала кликните 2 точки для оси симметрии (верх и низ по центру), затем проведите мышкой/пальцем или прокликайте левую половину. Правая построится зеркально!',
    ellipse: '<b>Овал / Круг:</b> протяните мышкой или пальцем по фото, чтобы создать овал/круг. Затем тяните за белые маркеры для изменения размера.',
    roundrect: '<b>Скруглённый прямоугольник:</b> протяните мышкой или пальцем по фото. Меняйте размер за маркеры.',
    marking: '<b>Внутренняя разметка (пунктир):</b> выберите деталь справа и проведите линию внутри неё (или кликайте по точкам + Enter).',
    select: '<b>Выбор и правка:</b> двигайте точки, кликайте по линии — добавить точку. <b>Двойной клик / тап по точке</b> — переключить острый угол (ромб) ↔ плавно (круг). Правый клик — удалить.',
    pan: '<b>Перемещение холста:</b> перетаскивайте холст мышкой или пальцем, кнопками + / − меняйте масштаб.',
    calibrate: '<b>Калибровка масштаба:</b> кликните первую и вторую точку известного отрезка на фото (например, ширину туловища).'
  };

  const toolNames = {
    pencil: 'Карандаш (водить)',
    freehand: 'По точкам',
    symmetry: 'Симметрия (½ детали)',
    ellipse: 'Овал / Круг',
    roundrect: 'Скруглённый прямоугольник',
    marking: 'Внутренняя разметка (пунктир)',
    select: 'Выбор / Правка точек',
    pan: 'Перемещение холста',
    calibrate: 'Калибровка масштаба (2 клика)'
  };

  function setTool(tool) {
    if (state.draft && tool !== state.tool) {
      state.draft = null;
    }
    state.tool = tool;
    document.querySelectorAll('.left-toolbar .btn').forEach(b => b.classList.remove('active-tool'));
    const mapId = {
      pencil: 'tool-pencil',
      freehand: 'tool-freehand',
      symmetry: 'tool-symmetry',
      ellipse: 'tool-ellipse',
      roundrect: 'tool-roundrect',
      marking: 'tool-marking',
      select: 'tool-select',
      pan: 'btn-pan-mode',
      calibrate: 'btn-calibrate'
    };
    if (mapId[tool]) {
      document.getElementById(mapId[tool]).classList.add('active-tool');
    }
    svgTrace.classList.toggle('panning', tool === 'pan' || spacePressed);
    hudModeEl.textContent = 'Режим: ' + (toolNames[tool] || tool);
    toolHintEl.innerHTML = toolHints[tool] || '';
    updateFinishButton();
    renderTraceCanvas();
  }

  document.getElementById('tool-pencil').addEventListener('click', () => setTool('pencil'));
  document.getElementById('tool-freehand').addEventListener('click', () => setTool('freehand'));
  document.getElementById('tool-symmetry').addEventListener('click', () => setTool('symmetry'));
  document.getElementById('tool-ellipse').addEventListener('click', () => setTool('ellipse'));
  document.getElementById('tool-roundrect').addEventListener('click', () => setTool('roundrect'));
  document.getElementById('tool-marking').addEventListener('click', () => {
    if (!getSelectedPart()) {
      showToast('Сначала выберите или обведите деталь, к которой добавляется разметка');
      return;
    }
    setTool('marking');
  });
  document.getElementById('tool-select').addEventListener('click', () => setTool('select'));
  document.getElementById('btn-pan-mode').addEventListener('click', () => setTool('pan'));
  document.getElementById('btn-calibrate').addEventListener('click', () => {
    calibTemp = { p1: null, p2: null };
    setTool('calibrate');
  });

  function updateFinishButton() {
    const show = Boolean(
      state.draft &&
      ((state.draft.type === 'freehand' && state.draft.points.length >= 3) ||
       (state.draft.type === 'symmetry' && state.draft.points.length >= 2) ||
       (state.draft.type === 'marking' && state.draft.points.length >= 2))
    );
    btnFinishContour.style.display = show ? 'inline-flex' : 'none';
  }

  function finishDraft() {
    if (!state.draft) return;
    if (state.draft.type === 'freehand' && state.draft.points.length >= 3) {
      const part = createPartObject({
        kind: 'freehand',
        points: state.draft.points.slice(),
        closed: true
      });
      state.parts.push(part);
      state.selectedPartId = part.id;
      state.draft = null;
      setTool('select');
      renderPartsList();
      renderTraceCanvas();
      showToast('Деталь добавлена! Можно поправить точки или обвести следующую.');
    } else if (state.draft.type === 'symmetry' && state.draft.points.length >= 2) {
      const part = createPartObject({
        kind: 'symmetry',
        axisA: state.draft.axisA,
        axisB: state.draft.axisB,
        points: state.draft.points.slice(),
        closed: true
      });
      state.parts.push(part);
      state.selectedPartId = part.id;
      state.draft = null;
      setTool('select');
      renderPartsList();
      renderTraceCanvas();
      showToast('Симметричная деталь построена!');
    } else if (state.draft.type === 'marking' && state.draft.points.length >= 2) {
      const part = getSelectedPart();
      if (part) {
        part.markings = part.markings || [];
        part.markings.push({ id: genId(), points: state.draft.points.slice() });
        showToast('Пунктирная разметка добавлена к детали.');
      }
      state.draft = null;
      updateFinishButton();
      renderTraceCanvas();
    }
  }

  btnFinishContour.addEventListener('click', finishDraft);

  function createPartObject(extra) {
    const idx = state.parts.length + 1;
    const color = COLORS[(idx - 1) % COLORS.length];
    return Object.assign({
      id: genId(),
      name: `${idx}. ДЕТАЛЬ / PART ${idx}`,
      subtitle: '1 дет. • фетр',
      seamMm: 0,
      visible: true,
      color,
      closed: true,
      markings: [],
      a4X: null,
      a4Y: null,
      a4Angle: 0,
      labelDx: 0,
      labelDy: 0
    }, extra);
  }

  document.getElementById('btn-new-part').addEventListener('click', () => {
    state.draft = null;
    setTool('freehand');
  });

  // ==================== КАЛИБРОВКА ====================
  const calibModal = document.getElementById('calib-modal');
  const calibPxInfo = document.getElementById('calib-px-info');
  const calibCmInput = document.getElementById('calib-cm-input');

  function openCalibModal(p1, p2) {
    const pxDist = Geo.dist(p1, p2);
    calibPxInfo.textContent = pxDist.toFixed(1);
    calibModal.classList.add('open');
    setTimeout(() => calibCmInput.focus(), 50);
  }

  document.getElementById('calib-cancel').addEventListener('click', () => {
    calibModal.classList.remove('open');
    calibTemp = { p1: null, p2: null };
    setTool('select');
  });

  document.getElementById('calib-apply').addEventListener('click', () => {
    const cm = parseFloat(calibCmInput.value);
    if (!cm || cm <= 0) {
      showToast('Введите корректный размер в сантиметрах (например, 10)');
      return;
    }
    const pxDist = Geo.dist(calibTemp.p1, calibTemp.p2);
    if (pxDist < 2) return;
    state.mmPerPx = (cm * 10) / pxDist;
    state.calibrated = true;
    state.calibInfo = { p1: calibTemp.p1, p2: calibTemp.p2, cm };
    calibModal.classList.remove('open');
    updateScaleStatus();
    setTool('pencil');
    showToast(`Масштаб задан: ${cm} см = ${pxDist.toFixed(0)} px`);
  });

  function updateScaleStatus() {
    if (state.calibrated && state.calibInfo) {
      scaleStatusEl.classList.add('calibrated');
      scaleStatusEl.innerHTML = `✓ Масштаб: <b>${state.mmPerPx.toFixed(4)} мм/px</b> (${state.calibInfo.cm} см)`;
    } else {
      scaleStatusEl.classList.remove('calibrated');
      scaleStatusEl.textContent = `Масштаб не задан (по умолчанию ~${state.mmPerPx.toFixed(2)} мм/px)`;
    }
  }

  // ==================== СОБЫТИЯ МЫШИ И КАСАНИЯ НА ХОЛСТЕ ВКЛАДКИ 1 ====================
  svgTrace.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = svgTrace.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextScale = Math.max(0.08, Math.min(12, state.view.scale * factor));
    state.view.x = mx - ((mx - state.view.x) / state.view.scale) * nextScale;
    state.view.y = my - ((my - state.view.y) / state.view.scale) * nextScale;
    state.view.scale = nextScale;
    updateViewportTransform();
  }, { passive: false });

  svgTrace.addEventListener('contextmenu', e => e.preventDefault());

  svgTrace.addEventListener('pointerdown', e => {
    if (e.button === 1 || spacePressed || state.tool === 'pan') {
      dragState = {
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origX: state.view.x,
        origY: state.view.y
      };
      return;
    }

    const pt = clientToPhotoCoords(e.clientX, e.clientY);

    // Калибровка
    if (state.tool === 'calibrate' && (e.button === 0 || e.pointerType !== 'mouse')) {
      if (!calibTemp.p1) {
        calibTemp.p1 = pt;
        calibTemp.p2 = null;
        renderTraceCanvas();
      } else {
        calibTemp.p2 = pt;
        renderTraceCanvas();
        openCalibModal(calibTemp.p1, calibTemp.p2);
      }
      return;
    }

    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (state.tool === 'pencil') {
      state.draft = { type: 'pencil', points: [pt] };
      dragState = { mode: 'draw-pencil' };
      renderTraceCanvas();
      return;
    }

    if (state.tool === 'freehand') {
      if (!state.draft || state.draft.type !== 'freehand') {
        state.draft = { type: 'freehand', points: [pt] };
      } else {
        const first = state.draft.points[0];
        if (state.draft.points.length >= 3 && Geo.dist(pt, first) * state.view.scale < 12) {
          finishDraft();
          return;
        }
        state.draft.points.push(pt);
      }
      updateFinishButton();
      renderTraceCanvas();
      return;
    }

    if (state.tool === 'symmetry') {
      if (!state.draft || state.draft.type !== 'symmetry') {
        state.draft = { type: 'symmetry', axisA: pt, axisB: null, points: [] };
      } else if (!state.draft.axisB) {
        state.draft.axisB = pt;
      } else {
        state.draft.points.push(pt);
        dragState = { mode: 'draw-symmetry-stroke', moved: false };
      }
      updateFinishButton();
      renderTraceCanvas();
      return;
    }

    if (state.tool === 'marking') {
      if (!state.draft || state.draft.type !== 'marking') {
        state.draft = { type: 'marking', points: [pt] };
      } else {
        state.draft.points.push(pt);
      }
      dragState = { mode: 'draw-marking-stroke', moved: false };
      updateFinishButton();
      renderTraceCanvas();
      return;
    }

    if (state.tool === 'ellipse' || state.tool === 'roundrect') {
      const kind = state.tool;
      const newPart = createPartObject({
        kind,
        shape: kind === 'ellipse'
          ? { cx: pt.x, cy: pt.y, rx: 35 / state.view.scale, ry: 25 / state.view.scale, angle: 0 }
          : { cx: pt.x, cy: pt.y, w: 70 / state.view.scale, h: 45 / state.view.scale, r: 10 / state.view.scale, angle: 0 }
      });
      state.parts.push(newPart);
      state.selectedPartId = newPart.id;
      dragState = {
        mode: 'create-shape',
        partId: newPart.id,
        startPt: pt
      };
      renderPartsList();
      renderTraceCanvas();
      return;
    }

    if (state.tool === 'select') {
      const sel = getSelectedPart();
      if (sel && (sel.kind === 'freehand' || sel.kind === 'symmetry')) {
        const segs = sel.kind === 'symmetry'
          ? Geo.catmullRomToBeziers(sel.points, false, 0.5)
          : Geo.getPartBeziersPx(sel);
        const hit = Geo.findClosestSegment(segs, pt, 10 / state.view.scale);
        if (hit) {
          sel.points.splice(hit.segIndex + 1, 0, hit.point);
          renderTraceCanvas();
          showToast('Точка добавлена на линию');
          return;
        }
      }
    }
  });

  window.addEventListener('pointermove', e => {
    if (!dragState) return;
    if (dragState.mode === 'pan') {
      state.view.x = dragState.origX + (e.clientX - dragState.startX);
      state.view.y = dragState.origY + (e.clientY - dragState.startY);
      updateViewportTransform();
      return;
    }

    const pt = clientToPhotoCoords(e.clientX, e.clientY);

    if (dragState.mode === 'draw-pencil') {
      const pts = state.draft && state.draft.points;
      if (pts && Geo.dist(pt, pts[pts.length - 1]) * state.view.scale >= 3) {
        pts.push(pt);
        renderTraceCanvas();
      }
      return;
    }

    if (dragState.mode === 'draw-symmetry-stroke' || dragState.mode === 'draw-marking-stroke') {
      const pts = state.draft && state.draft.points;
      if (pts && Geo.dist(pt, pts[pts.length - 1]) * state.view.scale >= 3) {
        pts.push(pt);
        dragState.moved = true;
        renderTraceCanvas();
      }
      return;
    }

    if (dragState.mode === 'move-point') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part && part.points[dragState.index]) {
        part.points[dragState.index].x = pt.x;
        part.points[dragState.index].y = pt.y;
        renderTraceCanvas();
      }
    } else if (dragState.mode === 'move-marking-point') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part && part.markings[dragState.mIdx]) {
        part.markings[dragState.mIdx].points[dragState.pIdx] = pt;
        renderTraceCanvas();
      }
    } else if (dragState.mode === 'move-axis') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        part[dragState.which] = pt;
        renderTraceCanvas();
      }
    } else if (dragState.mode === 'create-shape') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        const dx = Math.abs(pt.x - dragState.startPt.x);
        const dy = Math.abs(pt.y - dragState.startPt.y);
        if (dx > 3 || dy > 3) {
          const cx = (dragState.startPt.x + pt.x) / 2;
          const cy = (dragState.startPt.y + pt.y) / 2;
          if (part.kind === 'ellipse') {
            part.shape.cx = cx;
            part.shape.cy = cy;
            part.shape.rx = Math.max(4, dx / 2);
            part.shape.ry = Math.max(4, dy / 2);
          } else {
            part.shape.cx = cx;
            part.shape.cy = cy;
            part.shape.w = Math.max(8, dx);
            part.shape.h = Math.max(8, dy);
            part.shape.r = Math.min(part.shape.w, part.shape.h) * 0.22;
          }
          renderTraceCanvas();
        }
      }
    } else if (dragState.mode === 'shape-center') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        part.shape.cx = pt.x;
        part.shape.cy = pt.y;
        renderTraceCanvas();
      }
    } else if (dragState.mode === 'shape-rx') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        if (part.kind === 'ellipse') part.shape.rx = Math.max(4, Math.abs(pt.x - part.shape.cx));
        else part.shape.w = Math.max(8, Math.abs(pt.x - part.shape.cx) * 2);
        renderTraceCanvas();
      }
    } else if (dragState.mode === 'shape-ry') {
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        if (part.kind === 'ellipse') part.shape.ry = Math.max(4, Math.abs(pt.y - part.shape.cy));
        else part.shape.h = Math.max(8, Math.abs(pt.y - part.shape.cy) * 2);
        renderTraceCanvas();
      }
    } else if (dragState.mode === 'a4-move-part') {
      const a4Pt = clientToA4Mm(e.clientX, e.clientY);
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        part.a4X = a4Pt.x - dragState.offsetX;
        part.a4Y = a4Pt.y - dragState.offsetY;
        renderA4Sheet();
      }
    } else if (dragState.mode === 'a4-move-label') {
      const a4Pt = clientToA4Mm(e.clientX, e.clientY);
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        part.labelDx = a4Pt.x - part.a4X;
        part.labelDy = a4Pt.y - part.a4Y;
        renderA4Sheet();
      }
    } else if (dragState.mode === 'a4-rotate-part') {
      const a4Pt = clientToA4Mm(e.clientX, e.clientY);
      const part = state.parts.find(p => p.id === dragState.partId);
      if (part) {
        const ang = (Math.atan2(a4Pt.y - part.a4Y, a4Pt.x - part.a4X) * 180) / Math.PI + 90;
        part.a4Angle = Math.round(ang);
        syncA4RotateInputs(part.a4Angle);
        renderA4Sheet();
      }
    } else if (dragState.mode === 'a4-move-square') {
      const a4Pt = clientToA4Mm(e.clientX, e.clientY);
      state.sheet.testSquareX = Math.max(5, Math.min(155, a4Pt.x - dragState.offsetX));
      state.sheet.testSquareY = Math.max(20, Math.min(230, a4Pt.y - dragState.offsetY));
      renderA4Sheet();
    } else if (dragState.mode === 'a4-move-mini') {
      const a4Pt = clientToA4Mm(e.clientX, e.clientY);
      state.sheet.miniX = Math.max(5, Math.min(159, a4Pt.x - dragState.offsetX));
      state.sheet.miniY = Math.max(20, Math.min(234, a4Pt.y - dragState.offsetY));
      renderA4Sheet();
    }
  });

  function handlePointerUp() {
    if (!dragState) return;
    const mode = dragState.mode;
    const moved = dragState.moved;
    dragState = null;

    if (mode === 'draw-pencil' && state.draft && state.draft.type === 'pencil') {
      const raw = state.draft.points;
      state.draft = null;
      if (raw.length >= 4) {
        const simplified = Geo.simplifyDrawnStroke(raw, 4.5 / state.view.scale, true);
        if (simplified.length >= 3) {
          const part = createPartObject({
            kind: 'freehand',
            points: simplified,
            closed: true
          });
          state.parts.push(part);
          state.selectedPartId = part.id;
          renderPartsList();
          renderTraceCanvas();
          showToast('Деталь обведена и сглажена! Можно рисовать следующую.');
          return;
        }
      }
      renderTraceCanvas();
      return;
    }

    if (mode === 'draw-symmetry-stroke' && moved && state.draft && state.draft.type === 'symmetry') {
      const raw = state.draft.points;
      if (raw.length >= 4) {
        const simplified = Geo.simplifyDrawnStroke(raw, 4.5 / state.view.scale, false);
        if (simplified.length >= 2) {
          state.draft.points = simplified;
          finishDraft();
          return;
        }
      }
    }

    if (mode === 'draw-marking-stroke' && moved && state.draft && state.draft.type === 'marking') {
      const raw = state.draft.points;
      if (raw.length >= 4) {
        const simplified = Geo.simplifyDrawnStroke(raw, 4.0 / state.view.scale, false);
        if (simplified.length >= 2) {
          state.draft.points = simplified;
          finishDraft();
          return;
        }
      }
    }

    if (mode === 'create-shape') {
      setTool('select');
    }
  }

  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerUp);

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') {
      spacePressed = true;
      svgTrace.classList.add('panning');
    } else if (e.key === 'Enter') {
      finishDraft();
    } else if (e.key === 'Escape') {
      state.draft = null;
      calibTemp = { p1: null, p2: null };
      updateFinishButton();
      renderTraceCanvas();
    }
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'Space') {
      spacePressed = false;
      svgTrace.classList.toggle('panning', state.tool === 'pan');
    }
  });

  // ==================== ОТРИСОВКА ХОЛСТА ВКЛАДКИ 1 ====================
  function renderTraceCanvas() {
    partsLayer.innerHTML = '';
    draftLayer.innerHTML = '';
    calibLayer.innerHTML = '';
    handlesLayer.innerHTML = '';

    // Во время рисования (карандаш, по точкам, симметрия, разметка и т.д.)
    // готовые детали не должны перехватывать клики, чтобы можно было рисовать внутри них
    partsLayer.style.pointerEvents = state.tool === 'select' ? 'auto' : 'none';
    handlesLayer.style.pointerEvents =
      (state.tool === 'select' || state.tool === 'ellipse' || state.tool === 'roundrect') ? 'auto' : 'none';

    const invScale = 1 / state.view.scale;
    const strokeW = 2.2 * invScale;
    const ptR = 5 * invScale;

    // 1. Все готовые детали
    for (const part of state.parts) {
      if (part.visible === false) continue;
      const isSel = part.id === state.selectedPartId;
      const segs = Geo.getPartBeziersPx(part);
      if (!segs.length) continue;

      // Припуск на шов в px
      if (part.seamMm && part.seamMm > 0) {
        const offsetPx = part.seamMm / state.mmPerPx;
        const seamPoly = Geo.computeSeamAllowancePolygon(segs, offsetPx);
        if (seamPoly.length >= 3) {
          svgEl('path', {
            d: Geo.polygonToSvgPath(seamPoly, true),
            fill: 'none',
            stroke: part.color,
            'stroke-width': 1.5 * invScale,
            'stroke-dasharray': `${5 * invScale} ${4 * invScale}`,
            opacity: 0.75
          }, partsLayer);
        }
      }

      // Основной контур
      const pathEl = svgEl('path', {
        d: Geo.beziersToSvgPath(segs, part.closed !== false),
        fill: isSel ? part.color : 'rgba(255,255,255,0.08)',
        'fill-opacity': isSel ? 0.14 : 1,
        stroke: part.color,
        'stroke-width': isSel ? strokeW * 1.35 : strokeW,
        style: state.tool === 'select' ? 'cursor: pointer;' : 'cursor: crosshair;'
      }, partsLayer);

      pathEl.addEventListener('pointerdown', ev => {
        if (state.tool !== 'select' || spacePressed) return;
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        ev.stopPropagation();
        state.selectedPartId = part.id;
        renderPartsList();
        renderTraceCanvas();
      });

      // Внутренняя разметка (пунктир)
      (part.markings || []).forEach((m, mIdx) => {
        if (!m.points || m.points.length < 2) return;
        const mSegs = Geo.catmullRomToBeziers(m.points, false, 0.5);
        svgEl('path', {
          d: Geo.beziersToSvgPath(mSegs, false),
          fill: 'none',
          stroke: part.color,
          'stroke-width': 1.8 * invScale,
          'stroke-dasharray': `${5 * invScale} ${4 * invScale}`
        }, partsLayer);

        if (isSel) {
          m.points.forEach((mp, pIdx) => {
            const h = svgEl('circle', {
              cx: mp.x, cy: mp.y, r: ptR * 0.85,
              fill: '#fff', stroke: part.color, 'stroke-width': 1.8 * invScale,
              style: 'cursor: move;'
            }, handlesLayer);
            h.addEventListener('pointerdown', ev => {
              ev.stopPropagation();
              if (ev.button === 2) {
                m.points.splice(pIdx, 1);
                if (m.points.length < 2) part.markings.splice(mIdx, 1);
                renderTraceCanvas();
              } else if (ev.button === 0) {
                dragState = { mode: 'move-marking-point', partId: part.id, mIdx, pIdx };
              }
            });
          });
        }
      });

      // Ручки редактирования выбранной детали
      if (isSel) {
        if (part.kind === 'symmetry' && part.axisA && part.axisB) {
          svgEl('line', {
            x1: part.axisA.x, y1: part.axisA.y,
            x2: part.axisB.x, y2: part.axisB.y,
            stroke: '#3b76a8',
            'stroke-width': 1.6 * invScale,
            'stroke-dasharray': `${6 * invScale} ${4 * invScale}`
          }, handlesLayer);

          ['axisA', 'axisB'].forEach(which => {
            const ap = part[which];
            const ah = svgEl('rect', {
              x: ap.x - ptR, y: ap.y - ptR, width: ptR * 2, height: ptR * 2,
              fill: '#3b76a8', stroke: '#fff', 'stroke-width': 1.5 * invScale,
              style: 'cursor: move;'
            }, handlesLayer);
            ah.addEventListener('pointerdown', ev => {
              ev.stopPropagation();
              if (ev.button === 0) dragState = { mode: 'move-axis', partId: part.id, which };
            });
          });
        }

        if (part.kind === 'freehand' || part.kind === 'symmetry') {
          part.points.forEach((p, idx) => {
            const isCorner = Boolean(p.corner);
            const c = isCorner
              ? svgEl('rect', {
                  x: p.x - ptR, y: p.y - ptR, width: ptR * 2, height: ptR * 2,
                  fill: part.color,
                  stroke: '#ffffff',
                  'stroke-width': 1.8 * invScale,
                  transform: `rotate(45 ${p.x} ${p.y})`,
                  style: 'cursor: move;'
                }, handlesLayer)
              : svgEl('circle', {
                  cx: p.x, cy: p.y, r: ptR,
                  fill: '#ffffff',
                  stroke: part.color,
                  'stroke-width': 2 * invScale,
                  style: 'cursor: move;'
                }, handlesLayer);
            c.addEventListener('pointerdown', ev => {
              ev.stopPropagation();
              if (ev.pointerType === 'mouse' && ev.button === 2) {
                const minPts = part.kind === 'symmetry' ? 2 : 3;
                if (part.points.length <= minPts) {
                  showToast(`Минимум ${minPts} точки для этой детали`);
                  return;
                }
                part.points.splice(idx, 1);
                renderTraceCanvas();
                return;
              }
              if (ev.pointerType !== 'mouse' || ev.button === 0) {
                const now = Date.now();
                const tapKey = `${part.id}:${idx}`;
                if (renderTraceCanvas._lastTapKey === tapKey && now - (renderTraceCanvas._lastTapTime || 0) < 360) {
                  renderTraceCanvas._lastTapKey = null;
                  p.corner = !p.corner;
                  dragState = null;
                  renderTraceCanvas();
                  showToast(p.corner ? 'Точка стала острым углом (ромб)' : 'Точка стала плавной (круг)');
                  return;
                }
                renderTraceCanvas._lastTapKey = tapKey;
                renderTraceCanvas._lastTapTime = now;
                dragState = { mode: 'move-point', partId: part.id, index: idx };
              }
            });
          });
        } else if (part.kind === 'ellipse' || part.kind === 'roundrect') {
          const s = part.shape;
          const rx = part.kind === 'ellipse' ? s.rx : s.w / 2;
          const ry = part.kind === 'ellipse' ? s.ry : s.h / 2;

          // Центр
          const hc = svgEl('circle', {
            cx: s.cx, cy: s.cy, r: ptR * 1.1,
            fill: part.color, stroke: '#fff', 'stroke-width': 1.8 * invScale,
            style: 'cursor: move;'
          }, handlesLayer);
          hc.addEventListener('pointerdown', ev => {
            ev.stopPropagation();
            if (ev.button === 0) dragState = { mode: 'shape-center', partId: part.id };
          });

          // Правый маркер ширины
          const hx = svgEl('rect', {
            x: s.cx + rx - ptR, y: s.cy - ptR, width: ptR * 2, height: ptR * 2,
            fill: '#fff', stroke: '#3b76a8', 'stroke-width': 2 * invScale,
            style: 'cursor: ew-resize;'
          }, handlesLayer);
          hx.addEventListener('pointerdown', ev => {
            ev.stopPropagation();
            if (ev.button === 0) dragState = { mode: 'shape-rx', partId: part.id };
          });

          // Нижний маркер высоты
          const hy = svgEl('rect', {
            x: s.cx - ptR, y: s.cy + ry - ptR, width: ptR * 2, height: ptR * 2,
            fill: '#fff', stroke: '#3b76a8', 'stroke-width': 2 * invScale,
            style: 'cursor: ns-resize;'
          }, handlesLayer);
          hy.addEventListener('pointerdown', ev => {
            ev.stopPropagation();
            if (ev.button === 0) dragState = { mode: 'shape-ry', partId: part.id };
          });
        }
      }
    }

    // 2. Черновик рисования
    if (state.draft) {
      if (state.draft.type === 'pencil' && state.draft.points.length >= 2) {
        svgEl('path', {
          d: Geo.polygonToSvgPath(state.draft.points, false),
          fill: 'none', stroke: '#c86d51', 'stroke-width': strokeW,
          'stroke-linecap': 'round', 'stroke-linejoin': 'round'
        }, draftLayer);
      } else if (state.draft.type === 'freehand' && state.draft.points.length >= 1) {
        const pts = state.draft.points;
        if (pts.length >= 2) {
          const segs = Geo.catmullRomToBeziers(pts, false, 0.5);
          svgEl('path', {
            d: Geo.beziersToSvgPath(segs, false),
            fill: 'none', stroke: '#c86d51', 'stroke-width': strokeW
          }, draftLayer);
        }
        pts.forEach((p, idx) => {
          svgEl('circle', {
            cx: p.x, cy: p.y, r: idx === 0 ? ptR * 1.25 : ptR,
            fill: idx === 0 ? '#c86d51' : '#fff',
            stroke: '#c86d51', 'stroke-width': 2 * invScale
          }, draftLayer);
        });
      } else if (state.draft.type === 'symmetry') {
        const d = state.draft;
        if (d.axisA) {
          svgEl('circle', { cx: d.axisA.x, cy: d.axisA.y, r: ptR, fill: '#3b76a8' }, draftLayer);
        }
        if (d.axisA && d.axisB) {
          svgEl('line', {
            x1: d.axisA.x, y1: d.axisA.y, x2: d.axisB.x, y2: d.axisB.y,
            stroke: '#3b76a8', 'stroke-width': 2 * invScale,
            'stroke-dasharray': `${6 * invScale} ${4 * invScale}`
          }, draftLayer);
          svgEl('circle', { cx: d.axisB.x, cy: d.axisB.y, r: ptR, fill: '#3b76a8' }, draftLayer);
        }
        if (d.points.length >= 2) {
          const fullPts = Geo.buildSymmetryPoints(d.points, d.axisA, d.axisB);
          const segs = Geo.catmullRomToBeziers(fullPts, fullPts.length >= 3, 0.5);
          svgEl('path', {
            d: Geo.beziersToSvgPath(segs, fullPts.length >= 3),
            fill: 'rgba(59, 118, 168, 0.1)', stroke: '#3b76a8', 'stroke-width': strokeW
          }, draftLayer);
        }
        d.points.forEach(p => {
          svgEl('circle', {
            cx: p.x, cy: p.y, r: ptR, fill: '#fff', stroke: '#3b76a8', 'stroke-width': 2 * invScale
          }, draftLayer);
        });
      } else if (state.draft.type === 'marking' && state.draft.points.length >= 1) {
        const pts = state.draft.points;
        if (pts.length >= 2) {
          const segs = Geo.catmullRomToBeziers(pts, false, 0.5);
          svgEl('path', {
            d: Geo.beziersToSvgPath(segs, false),
            fill: 'none', stroke: '#3d8b63', 'stroke-width': strokeW,
            'stroke-dasharray': `${5 * invScale} ${4 * invScale}`
          }, draftLayer);
        }
        pts.forEach(p => {
          svgEl('circle', { cx: p.x, cy: p.y, r: ptR * 0.9, fill: '#fff', stroke: '#3d8b63', 'stroke-width': 2 * invScale }, draftLayer);
        });
      }
    }

    // 3. Линия калибровки
    if (calibTemp.p1) {
      svgEl('circle', { cx: calibTemp.p1.x, cy: calibTemp.p1.y, r: ptR * 1.2, fill: '#e0533c' }, calibLayer);
    }
    if (calibTemp.p1 && calibTemp.p2) {
      svgEl('line', {
        x1: calibTemp.p1.x, y1: calibTemp.p1.y, x2: calibTemp.p2.x, y2: calibTemp.p2.y,
        stroke: '#e0533c', 'stroke-width': 2.5 * invScale
      }, calibLayer);
      svgEl('circle', { cx: calibTemp.p2.x, cy: calibTemp.p2.y, r: ptR * 1.2, fill: '#e0533c' }, calibLayer);
    }
  }

  // ==================== СПИСОК ДЕТАЛЕЙ СПРАВА ====================
  function renderPartsList() {
    partsCountEl.textContent = state.parts.length;
    const mobCount = document.getElementById('mobile-parts-count');
    if (mobCount) mobCount.textContent = state.parts.length;
    if (!state.parts.length) {
      partsListEl.innerHTML = '<div class="empty-state">Пока нет обведённых деталей. Ведите мышкой или пальцем по фото или выберите готовую фигуру.</div>';
      partEditorEl.style.display = 'none';
      return;
    }

    partsListEl.innerHTML = '';
    for (const part of state.parts) {
      const card = document.createElement('div');
      card.className = 'part-card' +
        (part.id === state.selectedPartId ? ' selected' : '') +
        (part.visible === false ? ' hidden-part' : '');

      const segsPx = Geo.getPartBeziersPx(part);
      const b = Geo.getBeziersBounds(segsPx);
      const wMm = (b.w * state.mmPerPx).toFixed(0);
      const hMm = (b.h * state.mmPerPx).toFixed(0);

      card.innerHTML = `
        <div class="part-card-top">
          <div class="part-title-preview">
            <span class="part-color-dot" style="background:${part.color}"></span>
            <span>${escapeHtml(part.name)}</span>
          </div>
          <div class="part-actions">
            <button class="btn btn-sm btn-icon" data-act="vis" title="Скрыть / Показать">${part.visible === false ? '🙈' : '👁'}</button>
            <button class="btn btn-sm btn-icon" data-act="dup" title="Дублировать">⧉</button>
            <button class="btn btn-sm btn-icon btn-danger-text" data-act="del" title="Удалить">🗑</button>
          </div>
        </div>
        <div class="part-meta">
          <span>${escapeHtml(part.subtitle || '')}</span>
          <span>${wMm}×${hMm} мм ${part.seamMm ? `(+${part.seamMm})` : ''}</span>
        </div>
      `;

      card.addEventListener('click', e => {
        const btn = e.target.closest('button[data-act]');
        if (btn) {
          e.stopPropagation();
          const act = btn.dataset.act;
          if (act === 'vis') {
            part.visible = part.visible === false ? true : false;
          } else if (act === 'dup') {
            const copy = JSON.parse(JSON.stringify(part));
            copy.id = genId();
            copy.name = part.name + ' (копия)';
            copy.color = COLORS[state.parts.length % COLORS.length];
            if (copy.a4X !== null) { copy.a4X += 12; copy.a4Y += 12; }
            state.parts.push(copy);
            state.selectedPartId = copy.id;
          } else if (act === 'del') {
            state.parts = state.parts.filter(p => p.id !== part.id);
            if (state.selectedPartId === part.id) {
              state.selectedPartId = state.parts[0] ? state.parts[0].id : null;
            }
          }
          renderPartsList();
          renderTraceCanvas();
          return;
        }
        state.selectedPartId = part.id;
        renderPartsList();
        renderTraceCanvas();
      });

      partsListEl.appendChild(card);
    }

    const sel = getSelectedPart();
    if (sel) {
      partEditorEl.style.display = 'flex';
      editNameEl.value = sel.name || '';
      editSubtitleEl.value = sel.subtitle || '';
      document.querySelectorAll('#seam-chips .seam-chip').forEach(ch => {
        ch.classList.toggle('active', Number(ch.dataset.seam) === (sel.seamMm || 0));
      });
    } else {
      partEditorEl.style.display = 'none';
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  editNameEl.addEventListener('input', () => {
    const sel = getSelectedPart();
    if (!sel) return;
    sel.name = editNameEl.value;
    renderPartsList();
  });

  editSubtitleEl.addEventListener('input', () => {
    const sel = getSelectedPart();
    if (!sel) return;
    sel.subtitle = editSubtitleEl.value;
    renderPartsList();
  });

  document.querySelectorAll('#seam-chips .seam-chip').forEach(ch => {
    ch.addEventListener('click', () => {
      const sel = getSelectedPart();
      if (!sel) return;
      sel.seamMm = Number(ch.dataset.seam);
      renderPartsList();
      renderTraceCanvas();
    });
  });

  // ==================== ВКЛАДКА 2: ЛИСТ A4 (1:1) ====================
  function clientToA4Mm(clientX, clientY) {
    const rect = a4Svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 210,
      y: ((clientY - rect.top) / rect.height) * 297
    };
  }

  function ensurePartsPlacedOnA4(forceAuto) {
    let curX = 20;
    let curY = 85;
    let rowMaxH = 0;

    for (const part of state.parts) {
      if (part.visible === false) continue;
      if (!forceAuto && typeof part.a4X === 'number' && typeof part.a4Y === 'number') continue;

      const segsPx = Geo.getPartBeziersPx(part);
      if (!segsPx.length) continue;
      const bPx = Geo.getBeziersBounds(segsPx);
      const wMm = bPx.w * state.mmPerPx + (part.seamMm || 0) * 2;
      const hMm = bPx.h * state.mmPerPx + (part.seamMm || 0) * 2;

      if (curX + wMm > 198 && curX > 20) {
        curX = 16;
        curY += rowMaxH + 10;
        rowMaxH = 0;
      }

      part.a4X = Math.max(16 + wMm / 2, Math.min(194 - wMm / 2, curX + wMm / 2));
      part.a4Y = Math.max(30 + hMm / 2, Math.min(275 - hMm / 2, curY + hMm / 2));
      if (forceAuto) part.a4Angle = 0;

      curX += wMm + 10;
      if (hMm > rowMaxH) rowMaxH = hMm;
    }
  }

  document.getElementById('btn-auto-layout').addEventListener('click', () => {
    ensurePartsPlacedOnA4(true);
    renderA4Sheet();
    showToast('Детали разложены на листе A4');
  });

  document.getElementById('sheet-title').addEventListener('input', e => {
    state.sheet.title = e.target.value;
    renderA4Sheet();
  });

  document.getElementById('toggle-mini-assembly').addEventListener('change', e => {
    state.sheet.showMiniAssembly = e.target.checked;
    renderA4Sheet();
  });

  function syncA4RotateInputs(val) {
    a4RotateRange.value = val;
    a4RotateNum.value = val;
  }

  a4RotateRange.addEventListener('input', () => {
    const sel = getSelectedPart();
    if (!sel) return;
    sel.a4Angle = Number(a4RotateRange.value);
    a4RotateNum.value = sel.a4Angle;
    renderA4Sheet();
  });

  a4RotateNum.addEventListener('input', () => {
    const sel = getSelectedPart();
    if (!sel) return;
    sel.a4Angle = Number(a4RotateNum.value) || 0;
    a4RotateRange.value = sel.a4Angle;
    renderA4Sheet();
  });

  document.getElementById('btn-reset-label').addEventListener('click', () => {
    const sel = getSelectedPart();
    if (!sel) return;
    sel.labelDx = 0;
    sel.labelDy = 0;
    renderA4Sheet();
  });

  function renderA4Sheet() {
    a4GridLayer.innerHTML = '';
    a4StaticLayer.innerHTML = '';
    a4PartsLayer.innerHTML = '';
    a4UiLayer.innerHTML = '';

    // Лёгкая сетка 10 мм для удобства выравнивания (не идёт в PDF)
    for (let x = 10; x < 210; x += 10) {
      svgEl('line', { x1: x, y1: 0, x2: x, y2: 297, stroke: '#f3efe9', 'stroke-width': 0.2 }, a4GridLayer);
    }
    for (let y = 10; y < 297; y += 10) {
      svgEl('line', { x1: 0, y1: y, x2: 210, y2: y, stroke: '#f3efe9', 'stroke-width': 0.2 }, a4GridLayer);
    }

    // Заголовок
    svgEl('text', {
      x: 12, y: 14, 'font-size': 4.8, 'font-weight': 'bold', fill: '#231e1a'
    }, a4StaticLayer).textContent = state.sheet.title || 'Выкройка 1:1';
    svgEl('line', { x1: 12, y1: 17.5, x2: 198, y2: 17.5, stroke: '#d2c8bc', 'stroke-width': 0.3 }, a4StaticLayer);

    // Контрольный квадрат 50 x 50 мм (можно перетаскивать)
    const sqX = state.sheet.testSquareX;
    const sqY = state.sheet.testSquareY;
    const sqGroup = svgEl('g', { style: 'cursor: move;' }, a4StaticLayer);
    svgEl('rect', { x: sqX, y: sqY, width: 50, height: 50, fill: 'rgba(255,255,255,0.85)', stroke: '#282828', 'stroke-width': 0.4 }, sqGroup);
    svgEl('text', { x: sqX + 25, y: sqY + 23, 'text-anchor': 'middle', 'font-size': 3.2, 'font-weight': 'bold', fill: '#282828' }, sqGroup).textContent = '5 × 5 см';
    svgEl('text', { x: sqX + 25, y: sqY + 28, 'text-anchor': 'middle', 'font-size': 2.6, fill: '#282828' }, sqGroup).textContent = 'Test square 100%';
    svgEl('text', { x: sqX + 25, y: sqY + 33, 'text-anchor': 'middle', 'font-size': 2.6, fill: '#282828' }, sqGroup).textContent = '50 × 50 мм';
    sqGroup.addEventListener('pointerdown', ev => {
      ev.stopPropagation();
      const p = clientToA4Mm(ev.clientX, ev.clientY);
      dragState = { mode: 'a4-move-square', offsetX: p.x - sqX, offsetY: p.y - sqY };
    });

    // Мини-схема сборки
    const visibleParts = state.parts.filter(p => p.visible !== false);
    if (state.sheet.showMiniAssembly) {
      const miniBox = { x: state.sheet.miniX, y: state.sheet.miniY, w: 46, h: 46 };
      const mini = Exp.buildMiniAssemblyData(visibleParts, state.mmPerPx, miniBox);
      const miniG = svgEl('g', { style: 'cursor: move;' }, a4StaticLayer);
      svgEl('rect', { x: miniBox.x, y: miniBox.y, width: miniBox.w, height: miniBox.h, fill: 'rgba(255,255,255,0.9)', stroke: '#b4aa9e', 'stroke-width': 0.3 }, miniG);
      svgEl('text', { x: miniBox.x + 2.5, y: miniBox.y + 4.5, 'font-size': 2.5, 'font-weight': 'bold', fill: '#5a5048' }, miniG).textContent = 'Схема сборки';
      if (mini) {
        for (const item of mini.items) {
          svgEl('path', {
            d: Geo.beziersToSvgPath(item.segs, item.part.closed !== false),
            fill: 'none', stroke: '#2d2824', 'stroke-width': 0.3
          }, miniG);
          for (const mSegs of item.markings) {
            svgEl('path', {
              d: Geo.beziersToSvgPath(mSegs, false),
              fill: 'none', stroke: '#786e64', 'stroke-width': 0.2, 'stroke-dasharray': '1 1'
            }, miniG);
          }
        }
      }
      miniG.addEventListener('pointerdown', ev => {
        ev.stopPropagation();
        const p = clientToA4Mm(ev.clientX, ev.clientY);
        dragState = { mode: 'a4-move-mini', offsetX: p.x - miniBox.x, offsetY: p.y - miniBox.y };
      });
    }

    // Нижняя строка
    svgEl('line', { x1: 12, y1: 285, x2: 198, y2: 285, stroke: '#d2c8bc', 'stroke-width': 0.3 }, a4StaticLayer);
    svgEl('text', {
      x: 105, y: 290, 'text-anchor': 'middle', 'font-size': 2.8, fill: '#5f564e'
    }, a4StaticLayer).textContent = 'CraftyNook Home • vika01083515559.github.io • Печать 100% (Реальный размер)';

    // Детали
    for (const part of visibleParts) {
      const g = Exp.getPartA4Geometry(part, state.mmPerPx);
      if (!g) continue;
      const isSel = part.id === state.selectedPartId;

      const partG = svgEl('g', { style: 'cursor: grab;' }, a4PartsLayer);

      if (g.seamPolyA4.length >= 3) {
        svgEl('path', {
          d: Geo.polygonToSvgPath(g.seamPolyA4, true),
          fill: 'none', stroke: '#6e6e6e', 'stroke-width': 0.3, 'stroke-dasharray': '2 1.5'
        }, partG);
      }

      svgEl('path', {
        d: Geo.beziersToSvgPath(g.segsA4, part.closed !== false),
        fill: isSel ? 'rgba(200, 109, 81, 0.08)' : 'rgba(0,0,0,0.01)',
        stroke: isSel ? '#c86d51' : '#191919',
        'stroke-width': isSel ? 0.6 : 0.45
      }, partG);

      for (const mSegs of g.markingsA4) {
        svgEl('path', {
          d: Geo.beziersToSvgPath(mSegs, false),
          fill: 'none', stroke: '#5f5f5f', 'stroke-width': 0.3, 'stroke-dasharray': '1.8 1.4'
        }, partG);
      }

      partG.addEventListener('pointerdown', ev => {
        ev.stopPropagation();
        state.selectedPartId = part.id;
        const p = clientToA4Mm(ev.clientX, ev.clientY);
        dragState = { mode: 'a4-move-part', partId: part.id, offsetX: p.x - part.a4X, offsetY: p.y - part.a4Y };
        renderA4Sheet();
      });

      // Подпись детали (перетаскивается отдельно)
      const lblG = svgEl('g', { style: 'cursor: move;' }, a4PartsLayer);
      svgEl('text', {
        x: g.labelPos.x, y: g.labelPos.y - 1.5,
        'text-anchor': 'middle', 'font-size': 3.1, 'font-weight': 'bold', fill: '#1e1e1e'
      }, lblG).textContent = part.name || 'Деталь';
      if (part.subtitle) {
        svgEl('text', {
          x: g.labelPos.x, y: g.labelPos.y + 2.5,
          'text-anchor': 'middle', 'font-size': 2.6, fill: '#5a524a'
        }, lblG).textContent = part.subtitle;
      }
      if (part.seamMm && part.seamMm > 0) {
        svgEl('text', {
          x: g.labelPos.x, y: g.labelPos.y + 6,
          'text-anchor': 'middle', 'font-size': 2.3, fill: '#786e64'
        }, lblG).textContent = `+ припуск ${part.seamMm} мм`;
      }
      lblG.addEventListener('pointerdown', ev => {
        ev.stopPropagation();
        state.selectedPartId = part.id;
        dragState = { mode: 'a4-move-label', partId: part.id };
        renderA4Sheet();
      });

      // Рамка выделения и ручка поворота
      if (isSel) {
        const b = g.boundsA4;
        svgEl('rect', {
          x: b.minX - 2, y: b.minY - 2, width: b.w + 4, height: b.h + 4,
          fill: 'none', stroke: '#3b76a8', 'stroke-width': 0.3, 'stroke-dasharray': '1.5 1.5'
        }, a4UiLayer);

        const rotY = b.minY - 8;
        svgEl('line', {
          x1: g.center.x, y1: b.minY - 2, x2: g.center.x, y2: rotY,
          stroke: '#3b76a8', 'stroke-width': 0.3
        }, a4UiLayer);
        const rotHandle = svgEl('circle', {
          cx: g.center.x, cy: rotY, r: 2.2,
          fill: '#3b76a8', stroke: '#fff', 'stroke-width': 0.4,
          style: 'cursor: grab;'
        }, a4UiLayer);
        rotHandle.addEventListener('pointerdown', ev => {
          ev.stopPropagation();
          dragState = { mode: 'a4-rotate-part', partId: part.id };
        });
      }
    }

    const sel = getSelectedPart();
    if (sel && sel.visible !== false) {
      a4SelectedBox.style.display = 'flex';
      a4SelectedName.textContent = sel.name;
      syncA4RotateInputs(sel.a4Angle || 0);
    } else {
      a4SelectedBox.style.display = 'none';
    }
  }

  // ==================== ЭКСПОРТ И JSON ====================
  document.getElementById('btn-export-pdf').addEventListener('click', () => {
    try {
      Exp.exportPDF(state);
      showToast('Векторный PDF (A4, 1:1) сохранён!');
    } catch (err) {
      console.error(err);
      showToast('Ошибка PDF: ' + err.message);
    }
  });

  document.getElementById('btn-export-svg').addEventListener('click', () => {
    try {
      Exp.exportSVG(state);
      showToast('Векторный SVG (210×297 мм) сохранён!');
    } catch (err) {
      console.error(err);
      showToast('Ошибка SVG: ' + err.message);
    }
  });

  document.getElementById('btn-save-json').addEventListener('click', () => {
    const payload = {
      version: state.version,
      mmPerPx: state.mmPerPx,
      calibrated: state.calibrated,
      calibInfo: state.calibInfo,
      photo: state.photo,
      sheet: state.sheet,
      parts: state.parts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    Exp.triggerDownload(blob, 'pattern-project.json');
    showToast('Проект (.json) сохранён');
  });

  const inputLoadJson = document.getElementById('input-load-json');
  document.getElementById('btn-load-json').addEventListener('click', () => inputLoadJson.click());
  inputLoadJson.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (typeof data.mmPerPx === 'number') state.mmPerPx = data.mmPerPx;
        state.calibrated = Boolean(data.calibrated);
        state.calibInfo = data.calibInfo || null;
        if (data.sheet) Object.assign(state.sheet, data.sheet);
        if (Array.isArray(data.parts)) state.parts = data.parts;
        state.selectedPartId = state.parts[0] ? state.parts[0].id : null;

        if (data.photo && data.photo.dataUrl) {
          state.photo = data.photo;
          photoImg.setAttribute('href', data.photo.dataUrl);
          photoImg.setAttribute('width', data.photo.width || 800);
          photoImg.setAttribute('height', data.photo.height || 600);
          photoImg.setAttribute('opacity', data.photo.opacity || 0.75);
          opacityInput.value = Math.round((data.photo.opacity || 0.75) * 100);
          opacityVal.textContent = opacityInput.value + '%';
          fitPhotoToScreen();
        }
        document.getElementById('sheet-title').value = state.sheet.title;
        document.getElementById('toggle-mini-assembly').checked = state.sheet.showMiniAssembly !== false;
        updateScaleStatus();
        renderPartsList();
        renderTraceCanvas();
        renderA4Sheet();
        showToast('Проект загружен!');
      } catch (err) {
        showToast('Ошибка чтения JSON: ' + err.message);
      }
    };
    reader.readAsText(file);
    inputLoadJson.value = '';
  });

  // Инициализация
  updateViewportTransform();
  updateScaleStatus();
  renderPartsList();
  renderTraceCanvas();
})(window);
