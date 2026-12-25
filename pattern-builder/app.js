(() => {
  'use strict';

  const APP_VERSION = '1.1.0';
  const A4_W = 210;
  const A4_H = 297;
  const SAFE_MARGIN = 12;
  const SHEET_HEADER_BOTTOM = 33;
  const SHEET_FOOTER_TOP = 281;
  const TEST_SQ = { x: 148, y: 36, size: 50 };
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const XLINK_NS = 'http://www.w3.org/1999/xlink';

  const FELT_PALETTE = [
    '#cbd2d9', '#f2d7d5', '#d9c6b0', '#f7e4b5', '#c8d8c5',
    '#d9cce8', '#e5c1a3', '#a8bdd0', '#e8a598', '#f5f0e6',
    '#b59e8c', '#c86d51'
  ];

  const PART_NAME_DICT = [
    [/body|torso|tummy/i, 'Туловище'],
    [/head|face/i, 'Голова'],
    [/ear[\-_]?inner|inner[\-_]?ear/i, 'Внутр. ушко'],
    [/ear[\-_]?l|left[\-_]?ear/i, 'Левое ушко'],
    [/ear[\-_]?r|right[\-_]?ear/i, 'Правое ушко'],
    [/ear/i, 'Ушко'],
    [/trunk/i, 'Хобот'],
    [/hat|cap/i, 'Шляпка'],
    [/bow|ribbon/i, 'Бантик'],
    [/crown/i, 'Корона'],
    [/tail/i, 'Хвостик'],
    [/leg|foot|paw/i, 'Лапка'],
    [/arm|hand|wing/i, 'Ручка'],
    [/belly|stomach/i, 'Животик'],
    [/cheek|blush/i, 'Щёчка'],
    [/heart/i, 'Сердечко'],
    [/flower/i, 'Цветочек'],
    [/star/i, 'Звёздочка'],
    [/scarf/i, 'Шарфик'],
    [/collar/i, 'Воротничок'],
    [/nose|snout|muzzle/i, 'Мордочка'],
    [/eye/i, 'Глазик'],
    [/tusk/i, 'Бивень'],
    [/blanket|saddle/i, 'Попона'],
    [/mane|hair|tuft/i, 'Чубчик'],
    [/horn/i, 'Рог'],
    [/cloud/i, 'Облачко'],
    [/part/i, 'Деталь']
  ];

  const IGNORE_CONTAINER_RE = /(?:^|[\-_.\s])(test[\-_]?square|calib|calibration|bg|background|page|sheet|frame|border|header|footer|grid|divider|separator|legend|watermark|ruler|notes?)(?:$|[\-_.\s])/i;
  const IGNORE_CHILD_RE = /(?:^|[\-_.\s])(label|caption|dimension|dims?|callout|test[\-_]?square|grid|guide[\-_]?text|title)(?:$|[\-_.\s])/i;
  const SHAPE_TAGS = new Set(['path', 'polygon', 'polyline', 'ellipse', 'circle', 'rect', 'line']);
  const SKIP_TAGS = new Set(['defs', 'clippath', 'mask', 'pattern', 'symbol', 'marker', 'style', 'script', 'metadata', 'title', 'desc', 'text', 'tspan', 'textpath', 'lineargradient', 'radialgradient', 'filter']);

  const state = {
    sourceFile: '',
    titleRu: 'Слонёнок из фетра — Выкройка',
    titleEn: 'Felt Elephant — Printable Pattern',
    globalScale: 1.0,
    seamXray: false,
    isExploded: false,
    showSheetLabels: true,
    showSheetGrid: true,
    activeTab: 'assembly',
    selectedUid: null,
    selectedSheetPartId: null,
    parts: [],
    assembly: [],
    view: {
      cx: 100,
      cy: 100,
      pxPerMm: 3.0
    },
    ref: {
      open: false,
      paneWidth: 320,
      dataUrl: null,
      fileName: '',
      naturalW: 0,
      naturalH: 0,
      zoom: 1.0,
      panX: 0,
      panY: 0,
      underlay: false,
      underlayOpacity: 0.35,
      underlayScale: 1.0,
      underlayCx_mm: 105,
      underlayCy_mm: 120,
      underlayBaseW_mm: 120,
      moveUnderlayMode: false
    },
    sheetZoom: 1.0,
    uidCounter: 1,
    animId: null
  };

  let dragState = null;

  // Утилиты DOM
  const $ = (id) => document.getElementById(id);

  function svgEl(tag, attrs = {}, parent = null) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) {
        el.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function escapeXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function round(n, digits = 2) {
    const p = 10 ** digits;
    return Math.round(n * p) / p;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function normAngle(deg) {
    let a = Math.round(deg) % 360;
    if (a > 180) a -= 360;
    if (a < -180) a += 360;
    return a;
  }

  function formatMm(mm) {
    const r = round(mm, 1);
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  }

  function showToast(message, type = 'info', ms = 3600) {
    const box = $('toast-container');
    if (!box) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = message;
    box.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 220);
    }, ms);
  }

  function getPartById(id) {
    return state.parts.find((p) => p.id === id) || null;
  }

  function getAssemblyItem(uid) {
    return state.assembly.find((a) => a.uid === uid) || null;
  }

  function getPartDimsMm(part) {
    const s = part.partScale * state.globalScale;
    return {
      w: part.baseW_mm * s,
      h: part.baseH_mm * s,
      scale: s
    };
  }

  function getRotatedHalfExtents(w, h, deg) {
    const rad = (deg * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    return {
      hw: (w * c + h * s) / 2,
      hh: (w * s + h * c) / 2
    };
  }

  function sanitizePartId(raw, index) {
    let clean = String(raw || `part-${index + 1}`)
      .trim()
      .toLowerCase()
      .replace(/^part[\-_]+/, '')
      .replace(/[^a-z0-9\-_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!clean) clean = `${index + 1}`;
    return `part-${clean}`;
  }

  function friendlyNameFromId(id, index) {
    const stripped = String(id || '')
      .replace(/^part[\-_]+/i, '')
      .replace(/[\-_]+/g, ' ')
      .trim();
    if (!stripped) return `Деталь ${index + 1}`;

    for (const [re, ru] of PART_NAME_DICT) {
      if (re.test(stripped)) {
        const numMatch = stripped.match(/(\d+)$/);
        return numMatch ? `${ru} ${numMatch[1]}` : ru;
      }
    }
    return stripped.charAt(0).toUpperCase() + stripped.slice(1);
  }

  function matrixToString(m) {
    return `matrix(${m.a.toFixed(6)} ${m.b.toFixed(6)} ${m.c.toFixed(6)} ${m.d.toFixed(6)} ${m.e.toFixed(6)} ${m.f.toFixed(6)})`;
  }

  function parseLengthToMm(valStr) {
    if (!valStr) return null;
    const s = String(valStr).trim();
    if (!s || s.endsWith('%')) return null;
    const m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(mm|cm|in|pt|pc|px)?$/i);
    if (!m) return null;
    const num = parseFloat(m[1]);
    if (!Number.isFinite(num) || num <= 0) return null;
    const unit = (m[2] || '').toLowerCase();
    switch (unit) {
      case 'mm': return num;
      case 'cm': return num * 10;
      case 'in': return num * 25.4;
      case 'pt': return num * (25.4 / 72);
      case 'pc': return num * (25.4 / 6);
      case 'px': return num * (25.4 / 96);
      default: return null; // без единиц
    }
  }

  function parseRawNumber(valStr) {
    if (!valStr) return null;
    const m = String(valStr).trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+))/);
    if (!m) return null;
    const n = parseFloat(m[1]);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function hasIgnoredAncestor(el, stopAt) {
    let cur = el.parentElement;
    while (cur && cur !== stopAt) {
      const idCls = `${cur.getAttribute('id') || ''} ${cur.getAttribute('class') || ''}`;
      if (IGNORE_CONTAINER_RE.test(idCls)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function isElementHidden(el, root) {
    let cur = el;
    while (cur && cur !== root) {
      const disp = (cur.getAttribute('display') || '').toLowerCase();
      const vis = (cur.getAttribute('visibility') || '').toLowerCase();
      const style = (cur.getAttribute('style') || '').toLowerCase();
      if (disp === 'none' || vis === 'hidden') return true;
      if (/display\s*:\s*none|visibility\s*:\s*hidden/.test(style)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function isInsideSkipTag(el, root) {
    let cur = el;
    while (cur && cur !== root) {
      if (SKIP_TAGS.has(cur.tagName.toLowerCase())) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function computeShapesBoundsInRoot(containerEl, rootSvg, rootInv) {
    const shapes = [];
    if (SHAPE_TAGS.has(containerEl.tagName.toLowerCase())) {
      shapes.push(containerEl);
    }
    containerEl.querySelectorAll('path,polygon,polyline,ellipse,circle,rect,line').forEach((el) => {
      if (isInsideSkipTag(el, containerEl)) return;
      if (isElementHidden(el, containerEl)) return;
      const idCls = `${el.getAttribute('id') || ''} ${el.getAttribute('class') || ''}`;
      if (IGNORE_CHILD_RE.test(idCls)) return;
      shapes.push(el);
    });

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const sh of shapes) {
      let bb;
      try {
        bb = sh.getBBox();
      } catch {
        continue;
      }
      if (!bb || (bb.width === 0 && bb.height === 0)) continue;
      let ctm;
      try {
        ctm = sh.getCTM();
      } catch {
        ctm = null;
      }
      const m = ctm && rootInv ? rootInv.multiply(ctm) : null;
      const corners = [
        [bb.x, bb.y],
        [bb.x + bb.width, bb.y],
        [bb.x, bb.y + bb.height],
        [bb.x + bb.width, bb.y + bb.height]
      ];
      for (const [x, y] of corners) {
        let tx = x;
        let ty = y;
        if (m) {
          tx = m.a * x + m.c * y + m.e;
          ty = m.b * x + m.d * y + m.f;
        }
        if (tx < minX) minX = tx;
        if (ty < minY) minY = ty;
        if (tx > maxX) maxX = tx;
        if (ty > maxY) maxY = ty;
      }
    }

    if (!Number.isFinite(minX)) return null;
    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  function stripNonGeometry(clone) {
    clone.querySelectorAll('text,tspan,textPath,title,desc,script,style,metadata').forEach((n) => n.remove());
    clone.querySelectorAll('[id],[class]').forEach((n) => {
      if (n === clone) return;
      const idCls = `${n.getAttribute('id') || ''} ${n.getAttribute('class') || ''}`;
      if (IGNORE_CHILD_RE.test(idCls)) {
        n.remove();
      }
    });
    // Удаляем служебные id, чтобы не было конфликтов в DOM
    clone.removeAttribute('id');
    clone.removeAttribute('transform');
    clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  }

  function normalizeColorsForCleanStroke(clone, defaultColor) {
    // Оставляем исходные стили линий, но если элемент без заливки и обводки — ставим чистый контур
    const nodes = SHAPE_TAGS.has(clone.tagName.toLowerCase())
      ? [clone]
      : Array.from(clone.querySelectorAll('path,polygon,polyline,ellipse,circle,rect,line'));

    nodes.forEach((el) => {
      el.setAttribute('data-orig-fill', el.getAttribute('fill') || '');
      el.setAttribute('data-orig-stroke', el.getAttribute('stroke') || '');
      el.setAttribute('data-orig-sw', el.getAttribute('stroke-width') || '');
      el.removeAttribute('fill');
      el.removeAttribute('stroke');
      el.removeAttribute('stroke-width');
      el.removeAttribute('style');
      el.setAttribute('vector-effect', 'none');
    });
    if (!clone.getAttribute('data-default-color')) {
      clone.setAttribute('data-default-color', defaultColor);
    }
  }

  function extractCleanInnerSvg(el, rootSvg, rootInv, bbox, unitToMmX, unitToMmY, defaultColor) {
    const clone = el.cloneNode(true);
    stripNonGeometry(clone);

    let elCtm;
    try {
      elCtm = el.getCTM();
    } catch {
      elCtm = null;
    }
    const relMatrix = elCtm && rootInv ? rootInv.multiply(elCtm) : null;

    // Очищаем атрибуты заливки/обводки/прозрачности на clone и всех вложенных <g>
    const groupsToClean = [];
    if (clone.tagName.toLowerCase() === 'g') groupsToClean.push(clone);
    clone.querySelectorAll('g').forEach((g) => groupsToClean.push(g));
    const paintAttrs = ['fill', 'stroke', 'stroke-width', 'fill-opacity', 'stroke-opacity', 'opacity', 'stroke-dasharray'];
    groupsToClean.forEach((g) => {
      paintAttrs.forEach((a) => g.removeAttribute(a));
      if (g.getAttribute('style')) {
        const cleaned = g.getAttribute('style')
          .split(';')
          .map((p) => p.trim())
          .filter((p) => p && !/^(fill|stroke|stroke-width|fill-opacity|stroke-opacity|opacity|stroke-dasharray)\s*:/i.test(p))
          .join('; ');
        if (cleaned) g.setAttribute('style', cleaned);
        else g.removeAttribute('style');
      }
    });

    // Убеждаемся, что стили fill/stroke передаются единообразно с обёртки детали
    const shapes = SHAPE_TAGS.has(clone.tagName.toLowerCase())
      ? [clone]
      : Array.from(clone.querySelectorAll('path,polygon,polyline,ellipse,circle,rect,line'));

    if (shapes.length === 0) return '';

    // Находим самую крупную фигуру внутри детали — она всегда считается основной заливаемой формой
    const liveShapes = SHAPE_TAGS.has(el.tagName.toLowerCase())
      ? [el]
      : Array.from(el.querySelectorAll('path,polygon,polyline,ellipse,circle,rect,line')).filter((s) => {
        if (isInsideSkipTag(s, el)) return false;
        if (isElementHidden(s, el)) return false;
        const idCls = `${s.getAttribute('id') || ''} ${s.getAttribute('class') || ''}`;
        return !IGNORE_CHILD_RE.test(idCls);
      });

    let largestIdx = 0;
    let maxArea = -1;
    shapes.forEach((sh, i) => {
      if (sh.tagName.toLowerCase() === 'line') return;
      const liveSh = liveShapes[i];
      if (!liveSh) return;
      try {
        const bb = liveSh.getBBox();
        const area = bb ? bb.width * bb.height : 0;
        if (area > maxArea) {
          maxArea = area;
          largestIdx = i;
        }
      } catch {
        // пропускаем ошибки getBBox у невидимых примитивов
      }
    });

    const isRealDash = (val) => {
      if (!val) return false;
      const norm = String(val).trim().toLowerCase();
      if (!norm || norm === 'none') return false;
      const nums = norm.split(/[\s,]+/).map(parseFloat).filter(Number.isFinite);
      return nums.some((n) => n > 0.01);
    };

    const getStyleProp = (elNode, propName) => {
      const styleStr = elNode.getAttribute('style') || '';
      const re = new RegExp(`(?:^|;)\\s*${propName}\\s*:\\s*([^;]+)`, 'i');
      const m = styleStr.match(re);
      return m ? m[1].trim() : '';
    };

    shapes.forEach((sh, idx) => {
      const attrDash = sh.getAttribute('stroke-dasharray');
      const styleDash = getStyleProp(sh, 'stroke-dasharray');
      const rawDash = attrDash || styleDash;
      const hasRealDash = isRealDash(rawDash);
      const sw = sh.getAttribute('stroke-width') || getStyleProp(sh, 'stroke-width');
      const origFill = (sh.getAttribute('fill') || getStyleProp(sh, 'fill') || '').toLowerCase();
      const isLineTag = sh.tagName.toLowerCase() === 'line';
      const isPrimaryShape = shapes.length === 1 || idx === largestIdx;

      if (!isPrimaryShape && (hasRealDash || (origFill === 'none' && isLineTag))) {
        sh.setAttribute('data-role', 'guide');
        sh.setAttribute('fill', 'none');
        sh.setAttribute('stroke-dasharray', hasRealDash ? rawDash : '1.8,1.2');
        sh.removeAttribute('stroke');
        sh.setAttribute('stroke-width', sw || '0.35');
        if (sh.getAttribute('style')) {
          const cleaned = sh.getAttribute('style')
            .split(';')
            .map((p) => p.trim())
            .filter((p) => p && !/^(fill|stroke|stroke-width|fill-opacity|stroke-opacity|opacity|stroke-dasharray)\s*:/i.test(p))
            .join('; ');
          if (cleaned) sh.setAttribute('style', cleaned);
          else sh.removeAttribute('style');
        }
      } else {
        paintAttrs.forEach((a) => sh.removeAttribute(a));
        if (sh.getAttribute('style')) {
          const cleaned = sh.getAttribute('style')
            .split(';')
            .map((p) => p.trim())
            .filter((p) => p && !/^(fill|stroke|stroke-width|fill-opacity|stroke-opacity|opacity|stroke-dasharray)\s*:/i.test(p))
            .join('; ');
          if (cleaned) sh.setAttribute('style', cleaned);
          else sh.removeAttribute('style');
        }
      }
      // Перевод в non-scaling не нужен — на листе A4 используем мм напрямую
      sh.removeAttribute('vector-effect');
    });

    const serializer = new XMLSerializer();
    const rawMarkup = serializer.serializeToString(clone)
      .replace(/\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');

    const outerT = `scale(${unitToMmX.toFixed(6)} ${unitToMmY.toFixed(6)}) translate(${(-bbox.x).toFixed(4)} ${(-bbox.y).toFixed(4)})`;
    if (relMatrix) {
      return `<g transform="${outerT}"><g transform="${matrixToString(relMatrix)}">${rawMarkup}</g></g>`;
    }
    return `<g transform="${outerT}">${rawMarkup}</g>`;
  }

  function looksLikeTestSquare(el, wMm, hMm) {
    if (wMm < 47.5 || wMm > 52.5 || hMm < 47.5 || hMm > 52.5) return false;
    if (Math.abs(wMm - hMm) > 2.2) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'rect') return true;
    if (tag === 'polygon' || tag === 'polyline') {
      const pts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).filter(Boolean);
      return pts.length === 8 || pts.length === 10;
    }
    if (tag === 'path') {
      const d = (el.getAttribute('d') || '').trim();
      // Без кривых (C/S/Q/T/A) и не более 5 команд — это квадрат
      if (/[csqta]/i.test(d)) return false;
      const cmds = d.match(/[mlhvz]/gi) || [];
      return cmds.length >= 4 && cmds.length <= 6;
    }
    return false;
  }

  function detectTitleFromSvg(rootSvg, fallbackName) {
    const titleEl = rootSvg.querySelector(':scope > title');
    if (titleEl && titleEl.textContent.trim()) {
      return titleEl.textContent.trim().slice(0, 60);
    }
    const texts = Array.from(rootSvg.querySelectorAll('text'));
    for (const t of texts.slice(0, 6)) {
      const txt = t.textContent.replace(/\s+/g, ' ').trim();
      if (txt.length >= 3 && txt.length <= 60 && !/craftynook|масштаб|1:1|5\s*[xх×]\s*5|50\s*мм|a4/i.test(txt)) {
        return txt;
      }
    }
    return fallbackName.replace(/\.svg$/i, '').replace(/[\-_]+/g, ' ').trim() || 'Выкройка из фетра';
  }

  function pickPartColor(el, index) {
    const dataColor = el.getAttribute('data-color');
    if (dataColor && /^#[0-9a-f]{3,6}$/i.test(dataColor.trim())) return dataColor.trim();
    const fillAttr = el.getAttribute('fill');
    if (fillAttr && /^#[0-9a-f]{3,6}$/i.test(fillAttr.trim()) && fillAttr.trim().toLowerCase() !== '#ffffff') {
      return fillAttr.trim();
    }
    const firstShape = el.querySelector && el.querySelector('path,polygon,ellipse,circle,rect');
    if (firstShape) {
      const sf = firstShape.getAttribute('fill');
      if (sf && /^#[0-9a-f]{3,6}$/i.test(sf.trim()) && sf.trim().toLowerCase() !== '#ffffff' && sf.trim().toLowerCase() !== '#fff') {
        return sf.trim();
      }
    }
    return FELT_PALETTE[index % FELT_PALETTE.length];
  }

  function parseSvgPattern(svgText, fileName = 'pattern.svg') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const parseErr = doc.querySelector('parsererror');
    if (parseErr) {
      throw new Error('Файл не является корректным SVG-документом.');
    }
    const srcSvg = doc.documentElement;
    if (!srcSvg || srcSvg.tagName.toLowerCase() !== 'svg') {
      throw new Error('Внутри файла не найден корневой тег <svg>.');
    }

    // Определение viewBox и коэффициентов перевода в миллиметры
    const vbAttr = srcSvg.getAttribute('viewBox');
    let vb = null;
    if (vbAttr) {
      const nums = vbAttr.trim().split(/[\s,]+/).map(Number);
      if (nums.length === 4 && nums.every(Number.isFinite) && nums[2] > 0 && nums[3] > 0) {
        vb = { x: nums[0], y: nums[1], w: nums[2], h: nums[3] };
      }
    }
    const physW = parseLengthToMm(srcSvg.getAttribute('width'));
    const physH = parseLengthToMm(srcSvg.getAttribute('height'));
    const rawW = parseRawNumber(srcSvg.getAttribute('width'));
    const rawH = parseRawNumber(srcSvg.getAttribute('height'));

    let unitToMmX = 1;
    let unitToMmY = 1;
    if (vb && physW && physH) {
      unitToMmX = physW / vb.w;
      unitToMmY = physH / vb.h;
    } else if (vb) {
      // Если физических единиц нет, но viewBox похож на мм (например A4 210x297)
      if (vb.w <= 450 && vb.h <= 450) {
        unitToMmX = 1;
        unitToMmY = 1;
      } else {
        unitToMmX = 25.4 / 96;
        unitToMmY = 25.4 / 96;
      }
    } else if (physW && physH && rawW && rawH) {
      unitToMmX = physW / rawW;
      unitToMmY = physH / rawH;
    } else {
      unitToMmX = 25.4 / 96;
      unitToMmY = 25.4 / 96;
    }

    const sheetW_mm = vb ? vb.w * unitToMmX : (physW || A4_W);
    const sheetH_mm = vb ? vb.h * unitToMmY : (physH || A4_H);
    const vbOriginX = vb ? vb.x : 0;
    const vbOriginY = vb ? vb.y : 0;

    // Монтируем SVG в скрытую песочницу для точного расчёта getBBox и CTM
    const sandbox = $('svg-measure-sandbox');
    sandbox.innerHTML = '';
    const liveSvg = document.importNode(srcSvg, true);
    const measureW = vb ? vb.w : (rawW || 210);
    const measureH = vb ? vb.h : (rawH || 297);
    liveSvg.setAttribute('width', `${measureW}`);
    liveSvg.setAttribute('height', `${measureH}`);
    if (vb) {
      liveSvg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    } else {
      liveSvg.setAttribute('viewBox', `0 0 ${measureW} ${measureH}`);
    }
    sandbox.appendChild(liveSvg);

    let rootInv = null;
    try {
      const rCtm = liveSvg.getCTM();
      if (rCtm) rootInv = rCtm.inverse();
    } catch {
      rootInv = null;
    }

    const extracted = [];
    const seenIds = new Set();

    // РЕЖИМ 1: группы <g id="part-..."> (или part_...)
    const candidateGroups = Array.from(liveSvg.querySelectorAll('g[id]')).filter((g) => {
      const id = g.getAttribute('id') || '';
      if (!/^part[\-_]/i.test(id)) return false;
      if (IGNORE_CONTAINER_RE.test(id)) return false;
      if (isElementHidden(g, liveSvg)) return false;
      // Пропускаем вложенные part-* внутри другого part-*
      let p = g.parentElement;
      while (p && p !== liveSvg) {
        if (p.tagName.toLowerCase() === 'g' && /^part[\-_]/i.test(p.getAttribute('id') || '')) {
          return false;
        }
        p = p.parentElement;
      }
      return true;
    });

    if (candidateGroups.length > 0) {
      candidateGroups.forEach((g, idx) => {
        const rawId = g.getAttribute('id') || `part-${idx + 1}`;
        let partId = sanitizePartId(rawId, idx);
        let suffix = 2;
        while (seenIds.has(partId)) {
          partId = `${sanitizePartId(rawId, idx)}-${suffix++}`;
        }
        seenIds.add(partId);

        const bbox = computeShapesBoundsInRoot(g, liveSvg, rootInv);
        if (!bbox) return;
        const wMm = bbox.width * unitToMmX;
        const hMm = bbox.height * unitToMmY;
        if (wMm < 1.5 && hMm < 1.5) return;

        // Имя детали: data-name -> inkscape:label -> <title> -> первый <text> -> словарь по id
        const inkscapeLabel = g.getAttribute('inkscape:label') || g.getAttributeNS('http://www.inkscape.org/namespaces/inkscape', 'label');
        const gTitle = g.querySelector('title');
        const gText = g.querySelector('text');
        let name = (g.getAttribute('data-name') || inkscapeLabel || (gTitle && gTitle.textContent) || '').trim();
        if (!name && gText) {
          const candidate = gText.textContent.replace(/\s+/g, ' ').trim();
          if (candidate && candidate.length <= 40 && !/^\d+([.,]\d+)?\s*[×xх]\s*\d+/i.test(candidate)) {
            name = candidate.replace(/\s*\(\s*\d+.*?\)\s*$/, '').trim();
          }
        }
        if (!name) name = friendlyNameFromId(rawId, idx);

        const color = pickPartColor(g, idx);
        const innerSvg = extractCleanInnerSvg(g, liveSvg, rootInv, bbox, unitToMmX, unitToMmY, color);
        if (!innerSvg) return;

        const origCx = (bbox.x + bbox.width / 2 - vbOriginX) * unitToMmX;
        const origCy = (bbox.y + bbox.height / 2 - vbOriginY) * unitToMmY;

        extracted.push({
          id: partId,
          name,
          innerSvg,
          baseW_mm: round(wMm, 2),
          baseH_mm: round(hMm, 2),
          partScale: 1.0,
          color,
          visible: true,
          origCx_mm: round(origCx, 2),
          origCy_mm: round(origCy, 2),
          sheet: {
            cx_mm: round(clamp(origCx, SAFE_MARGIN + 5, A4_W - SAFE_MARGIN - 5), 2),
            cy_mm: round(clamp(origCy, SHEET_HEADER_BOTTOM + 5, SHEET_FOOTER_TOP - 5), 2),
            rotation_deg: 0,
            flipX: false
          }
        });
      });
    } else {
      // РЕЖИМ 2: сторонний SVG без <g id="part-...">
      const shapes = Array.from(liveSvg.querySelectorAll('path,polygon,ellipse,circle,rect,polyline'));
      let idx = 0;
      for (const sh of shapes) {
        if (isInsideSkipTag(sh, liveSvg)) continue;
        if (isElementHidden(sh, liveSvg)) continue;
        if (hasIgnoredAncestor(sh, liveSvg)) continue;
        const idCls = `${sh.getAttribute('id') || ''} ${sh.getAttribute('class') || ''}`;
        if (IGNORE_CONTAINER_RE.test(idCls)) continue;

        const bbox = computeShapesBoundsInRoot(sh, liveSvg, rootInv);
        if (!bbox) continue;
        const wMm = bbox.width * unitToMmX;
        const hMm = bbox.height * unitToMmY;

        // Отфильтровываем фон, тонкие разделительные линии, мелочь и контрольный квадрат 50x50
        if (wMm > sheetW_mm * 0.78 && hMm > sheetH_mm * 0.78) continue;
        if (wMm < 2.2 || hMm < 2.2) continue;
        if (wMm < 4 && hMm < 4) continue;
        if (looksLikeTestSquare(sh, wMm, hMm)) continue;

        const rawId = sh.getAttribute('id') || `part-${idx + 1}`;
        let partId = sanitizePartId(rawId, idx);
        let suffix = 2;
        while (seenIds.has(partId)) {
          partId = `${sanitizePartId(rawId, idx)}-${suffix++}`;
        }
        seenIds.add(partId);

        const color = pickPartColor(sh, idx);
        const innerSvg = extractCleanInnerSvg(sh, liveSvg, rootInv, bbox, unitToMmX, unitToMmY, color);
        if (!innerSvg) continue;

        const origCx = (bbox.x + bbox.width / 2 - vbOriginX) * unitToMmX;
        const origCy = (bbox.y + bbox.height / 2 - vbOriginY) * unitToMmY;
        const inkscapeLabel = sh.getAttribute('inkscape:label') || sh.getAttributeNS('http://www.inkscape.org/namespaces/inkscape', 'label');
        const name = (sh.getAttribute('data-name') || inkscapeLabel || '').trim() ||
          (sh.getAttribute('id') ? friendlyNameFromId(sh.getAttribute('id'), idx) : `Деталь ${idx + 1}`);

        extracted.push({
          id: partId,
          name,
          innerSvg,
          baseW_mm: round(wMm, 2),
          baseH_mm: round(hMm, 2),
          partScale: 1.0,
          color,
          visible: true,
          origCx_mm: round(origCx, 2),
          origCy_mm: round(origCy, 2),
          sheet: {
            cx_mm: round(clamp(origCx, SAFE_MARGIN + 5, A4_W - SAFE_MARGIN - 5), 2),
            cy_mm: round(clamp(origCy, SHEET_HEADER_BOTTOM + 5, SHEET_FOOTER_TOP - 5), 2),
            rotation_deg: 0,
            flipX: false
          }
        });
        idx++;
      }
    }

    const detectedTitle = detectTitleFromSvg(liveSvg, fileName);
    sandbox.innerHTML = '';

    if (extracted.length === 0) {
      throw new Error('Не удалось найти подходящие детали в SVG (проверьте, что внутри есть группы <g id="part-..."> или крупные контуры).');
    }

    return {
      mode: candidateGroups.length > 0 ? 'structured' : 'shapes',
      title: detectedTitle,
      parts: extracted,
      sheetW_mm,
      sheetH_mm
    };
  }

  // Загрузка разобранных деталей в состояние приложения
  function loadParsedPattern(parsed, fileName) {
    if (state.animId) {
      cancelAnimationFrame(state.animId);
      state.animId = null;
    }

    state.sourceFile = fileName;
    state.parts = parsed.parts;
    state.globalScale = 1.0;
    state.isExploded = false;
    state.uidCounter = 1;
    state.titleRu = parsed.title;
    if (/elephant|слон/i.test(fileName + ' ' + parsed.title)) {
      state.titleEn = 'Felt Elephant — Printable Pattern';
    } else {
      state.titleEn = 'CraftyNook Home — Printable Pattern';
    }

    // Создаём по одному экземпляру каждой детали на холсте сборки
    state.assembly = state.parts.map((part, idx) => ({
      uid: `inst-${state.uidCounter++}`,
      partId: part.id,
      isDuplicate: false,
      cx_mm: part.origCx_mm,
      cy_mm: part.origCy_mm,
      rotation_deg: 0,
      flipX: false,
      zIndex: idx,
      visible: true,
      assembledPos: null,
      explodedPos: null
    }));

    // Сразу вычисляем компактную «собранную» и «разобранную» раскладку
    computeExplodedPositions();
    state.selectedUid = state.assembly[0]?.uid || null;
    state.selectedSheetPartId = state.parts[0]?.id || null;

    // Если исходные детали выходили за A4 — аккуратно упакуем
    const check = checkSheetBounds();
    if (check.outOfBounds.length > 0 || check.overlapsTestSq.length > 0) {
      autoPackSheet(false);
    }

    $('title-ru-input').value = state.titleRu;
    $('title-en-input').value = state.titleEn;
    $('global-scale-range').value = '100';
    $('global-scale-val').textContent = '100%';
    updateAssembleToggleBtn();

    $('empty-overlay').hidden = true;
    renderAll();
    fitAssemblyToScreen();

    const modeLabel = parsed.mode === 'structured' ? 'группы <g id="part-...">' : 'крупные контуры';
    showToast(`Загружено деталей: ${state.parts.length} (${modeLabel})`, 'success');
  }

  // Демо-набор для проверки интерфейса (5 простых геометрических деталей)
  function buildDemoSvg() {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <title>Слонёнок из фетра (демо)</title>
  <rect x="0" y="0" width="210" height="297" fill="#ffffff"/>
  <g id="test-square">
    <rect x="148" y="36" width="50" height="50" fill="none" stroke="#3B2F2F" stroke-width="0.5"/>
    <text x="173" y="61" text-anchor="middle" font-size="4">5×5 см</text>
  </g>
  <g id="part-body" data-name="Туловище" data-color="#cfd6dc">
    <path d="M 35 120 C 20 120, 16 142, 18 166 C 19 178, 25 186, 36 186 C 42 186, 44 176, 48 176 L 60 176 C 64 176, 66 186, 72 186 C 84 186, 92 176, 94 156 C 98 156, 102 150, 102 142 C 102 132, 92 128, 86 124 C 78 106, 56 98, 42 108 C 38 111, 36 116, 35 120 Z" fill="#cfd6dc" stroke="#3B2F2F" stroke-width="0.45"/>
    <text x="58" y="196" text-anchor="middle" font-size="3.5">Туловище</text>
  </g>
  <g id="part-ear" data-name="Ушко" data-color="#e9c8c5">
    <path d="M 116 118 C 110 100, 134 94, 150 106 C 162 115, 160 138, 146 148 C 134 156, 118 148, 116 132 Z" fill="#e9c8c5" stroke="#3B2F2F" stroke-width="0.45"/>
    <text x="136" y="160" text-anchor="middle" font-size="3.5">Ушко</text>
  </g>
  <g id="part-hat" data-name="Шляпка" data-color="#a8bdd0">
    <path d="M 22 232 C 26 218, 36 210, 44 210 C 52 210, 62 218, 66 232 Z" fill="#a8bdd0" stroke="#3B2F2F" stroke-width="0.45"/>
    <text x="44" y="240" text-anchor="middle" font-size="3.5">Шляпка</text>
  </g>
  <g id="part-bow" data-name="Бантик" data-color="#e8a598">
    <path d="M 96 220 C 86 212, 80 216, 80 222 C 80 228, 86 232, 96 224 C 106 232, 112 228, 112 222 C 112 216, 106 212, 96 220 Z" fill="#e8a598" stroke="#3B2F2F" stroke-width="0.45"/>
    <text x="96" y="240" text-anchor="middle" font-size="3.5">Бантик</text>
  </g>
  <g id="part-crown" data-name="Корона" data-color="#f7df99">
    <path d="M 134 234 L 130 214 L 142 222 L 152 210 L 162 222 L 174 214 L 170 234 Z" fill="#f7df99" stroke="#3B2F2F" stroke-width="0.45"/>
    <text x="152" y="240" text-anchor="middle" font-size="3.5">Корона</text>
  </g>
  <line x1="12" y1="262" x2="198" y2="262" stroke="#cfc4b4" stroke-width="0.4"/>
  <text x="105" y="272" text-anchor="middle" font-size="3.2">CraftyNook Home</text>
</svg>`;
  }

  // Вычисление высот и границ сборки
  function getAssemblyBoundsMm() {
    const visible = state.assembly.filter((a) => {
      const p = getPartById(a.partId);
      return p && a.visible;
    });
    if (visible.length === 0) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const inst of visible) {
      const p = getPartById(inst.partId);
      const { w, h } = getPartDimsMm(p);
      const { hw, hh } = getRotatedHalfExtents(w, h, inst.rotation_deg);
      minX = Math.min(minX, inst.cx_mm - hw);
      maxX = Math.max(maxX, inst.cx_mm + hw);
      minY = Math.min(minY, inst.cy_mm - hh);
      maxY = Math.max(maxY, inst.cy_mm + hh);
    }
    return {
      minX, minY, maxX, maxY,
      w: maxX - minX,
      h: maxY - minY,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2
    };
  }

  function updateToyHeightBadge() {
    const b = getAssemblyBoundsMm();
    const cm = b ? (b.h / 10).toFixed(1) : '0.0';
    $('toy-height-badge').textContent = `Высота: ${cm} см`;
  }

  function normalizeZIndices() {
    const sorted = [...state.assembly].sort((a, b) => a.zIndex - b.zIndex);
    sorted.forEach((item, idx) => {
      item.zIndex = idx;
    });
  }

  // Координаты холста сборки
  function getAssemblyViewportSize() {
    const rect = $('assembly-viewport').getBoundingClientRect();
    return { w: Math.max(rect.width, 100), h: Math.max(rect.height, 100) };
  }

  function getAssemblyViewBox() {
    const { w, h } = getAssemblyViewportSize();
    const vw = w / state.view.pxPerMm;
    const vh = h / state.view.pxPerMm;
    return {
      x: state.view.cx - vw / 2,
      y: state.view.cy - vh / 2,
      w: vw,
      h: vh
    };
  }

  function screenToWorldMm(clientX, clientY) {
    const svg = $('assembly-svg');
    const rect = svg.getBoundingClientRect();
    const vb = getAssemblyViewBox();
    const sx = (clientX - rect.left) / Math.max(rect.width, 1);
    const sy = (clientY - rect.top) / Math.max(rect.height, 1);
    return {
      x: vb.x + sx * vb.w,
      y: vb.y + sy * vb.h
    };
  }

  function fitAssemblyToScreen() {
    const b = getAssemblyBoundsMm();
    const { w, h } = getAssemblyViewportSize();
    if (!b) {
      state.view.cx = 105;
      state.view.cy = 120;
      state.view.pxPerMm = Math.min(w / 220, h / 240);
      renderAssemblyGrid();
      updateZoomReadout();
      return;
    }
    const padMm = 22;
    const targetW = Math.max(b.w + padMm * 2, 40);
    const targetH = Math.max(b.h + padMm * 2, 40);
    state.view.cx = b.cx;
    state.view.cy = b.cy;
    state.view.pxPerMm = clamp(Math.min(w / targetW, h / targetH), 0.8, 20);
    renderAssemblyGrid();
    renderAssemblySelection();
    updateZoomReadout();
  }

  function updateZoomReadout() {
    // 3.7795 px/mm = 96 DPI (100%)
    const pct = Math.round((state.view.pxPerMm / 3.7795) * 100);
    $('zoom-readout').textContent = `${pct}%`;
  }

  function zoomAssemblyAt(factor, clientX = null, clientY = null) {
    const oldPx = state.view.pxPerMm;
    const newPx = clamp(oldPx * factor, 0.7, 25);
    if (clientX !== null && clientY !== null) {
      const before = screenToWorldMm(clientX, clientY);
      state.view.pxPerMm = newPx;
      const after = screenToWorldMm(clientX, clientY);
      state.view.cx += before.x - after.x;
      state.view.cy += before.y - after.y;
    } else {
      state.view.pxPerMm = newPx;
    }
    renderAssemblyGrid();
    renderAssemblySelection();
    updateZoomReadout();
  }

  // Рендер сетки (шаг 1 см, подписи в см)
  function renderAssemblyGrid() {
    const svg = $('assembly-svg');
    const vb = getAssemblyViewBox();
    svg.setAttribute('viewBox', `${vb.x.toFixed(3)} ${vb.y.toFixed(3)} ${vb.w.toFixed(3)} ${vb.h.toFixed(3)}`);

    const layer = $('assembly-grid-layer');
    layer.innerHTML = '';

    const pad = 20;
    const gx = Math.floor((vb.x - pad) / 10) * 10;
    const gy = Math.floor((vb.y - pad) / 10) * 10;
    const gw = Math.ceil((vb.w + pad * 2) / 10) * 10;
    const gh = Math.ceil((vb.h + pad * 2) / 10) * 10;

    if (state.view.pxPerMm >= 3.2) {
      svgEl('rect', { x: gx, y: gy, width: gw, height: gh, fill: 'url(#grid-5mm)' }, layer);
    }
    svgEl('rect', { x: gx, y: gy, width: gw, height: gh, fill: 'url(#grid-10mm)' }, layer);

    // Оси 0 мм
    svgEl('line', {
      x1: 0, y1: gy, x2: 0, y2: gy + gh,
      stroke: '#cbbda9', 'stroke-width': 0.5, 'vector-effect': 'non-scaling-stroke'
    }, layer);
    svgEl('line', {
      x1: gx, y1: 0, x2: gx + gw, y2: 0,
      stroke: '#cbbda9', 'stroke-width': 0.5, 'vector-effect': 'non-scaling-stroke'
    }, layer);

    // Подписи сантиметров по краю экрана
    const stepCm = state.view.pxPerMm < 1.5 ? 5 : state.view.pxPerMm < 2.5 ? 2 : 1;
    const stepMm = stepCm * 10;
    const fontSize = clamp(10.5 / state.view.pxPerMm, 1.2, 14);
    const offset = 4 / state.view.pxPerMm;

    const startX = Math.floor(vb.x / stepMm) * stepMm;
    const endX = vb.x + vb.w;
    for (let x = startX; x <= endX; x += stepMm) {
      const tx = svgEl('text', {
        x: x + offset * 0.4,
        y: vb.y + fontSize + offset * 0.5,
        fill: '#9a8d7e',
        'font-size': fontSize,
        'font-family': 'system-ui, sans-serif'
      }, layer);
      tx.textContent = `${Math.round(x / 10)}`;
    }

    const startY = Math.floor(vb.y / stepMm) * stepMm;
    const endY = vb.y + vb.h;
    for (let y = startY; y <= endY; y += stepMm) {
      const ty = svgEl('text', {
        x: vb.x + offset * 0.6,
        y: y - offset * 0.3,
        fill: '#9a8d7e',
        'font-size': fontSize,
        'font-family': 'system-ui, sans-serif'
      }, layer);
      ty.textContent = `${Math.round(y / 10)} см`;
    }
  }

  function applyXrayOrNormalStyle(wrapEl, partColor, isXray, isSelected) {
    const shapes = wrapEl.querySelectorAll('path,polygon,polyline,ellipse,circle,rect,line');
    shapes.forEach((sh) => {
      if (sh.getAttribute('data-role') === 'guide') {
        sh.setAttribute('fill', 'none');
        sh.setAttribute('stroke', isXray ? '#1d5b8c' : '#7c6858');
        sh.setAttribute('stroke-width', isXray ? '0.45' : '0.32');
        sh.setAttribute('stroke-dasharray', sh.getAttribute('stroke-dasharray') || '1.8,1.2');
        return;
      }
      if (isXray) {
        sh.setAttribute('fill', partColor);
        sh.setAttribute('fill-opacity', '0.26');
        sh.setAttribute('stroke', isSelected ? '#c84b31' : '#1f6299');
        sh.setAttribute('stroke-width', isSelected ? '0.85' : '0.6');
      } else {
        sh.setAttribute('fill', partColor);
        sh.setAttribute('fill-opacity', '1');
        sh.setAttribute('stroke', isSelected ? '#3b76a8' : '#3b2f2f');
        sh.setAttribute('stroke-width', isSelected ? '0.65' : '0.45');
      }
      sh.setAttribute('stroke-linejoin', 'round');
      sh.setAttribute('stroke-linecap', 'round');
    });
  }

  function renderAssemblyParts() {
    const layer = $('assembly-parts-layer');
    layer.innerHTML = '';

    const sorted = [...state.assembly].sort((a, b) => a.zIndex - b.zIndex);
    for (const inst of sorted) {
      if (!inst.visible) continue;
      const part = getPartById(inst.partId);
      if (!part) continue;

      const s = part.partScale * state.globalScale;
      const flip = inst.flipX ? -1 : 1;
      const transform = `translate(${inst.cx_mm.toFixed(3)} ${inst.cy_mm.toFixed(3)}) rotate(${inst.rotation_deg}) scale(${(s * flip).toFixed(5)} ${s.toFixed(5)}) translate(${(-part.baseW_mm / 2).toFixed(3)} ${(-part.baseH_mm / 2).toFixed(3)})`;

      const g = svgEl('g', {
        class: `part-node${inst.uid === state.selectedUid ? ' selected' : ''}`,
        'data-uid': inst.uid,
        transform
      }, layer);

      const wrap = svgEl('g', { class: 'part-shape-wrap' }, g);
      wrap.innerHTML = part.innerSvg;
      applyXrayOrNormalStyle(wrap, part.color, state.seamXray, inst.uid === state.selectedUid);

      g.addEventListener('pointerdown', (e) => onAssemblyPartPointerDown(e, inst.uid));
    }

    renderAssemblySelection();
    updateToyHeightBadge();
  }

  function renderAssemblySelection() {
    const layer = $('assembly-selection-layer');
    layer.innerHTML = '';

    const inst = getAssemblyItem(state.selectedUid);
    if (!inst || !inst.visible) return;
    const part = getPartById(inst.partId);
    if (!part) return;

    const { w, h } = getPartDimsMm(part);
    const pad = 2.5 / Math.max(state.view.pxPerMm, 0.5) * 1.4;
    const handleDist = 20 / Math.max(state.view.pxPerMm, 0.6);
    const handleR = 5.5 / Math.max(state.view.pxPerMm, 0.6);

    const g = svgEl('g', {
      transform: `translate(${inst.cx_mm.toFixed(3)} ${inst.cy_mm.toFixed(3)}) rotate(${inst.rotation_deg})`
    }, layer);

    svgEl('rect', {
      x: -w / 2 - pad,
      y: -h / 2 - pad,
      width: w + pad * 2,
      height: h + pad * 2,
      fill: 'none',
      stroke: '#3b76a8',
      'stroke-width': 1.2,
      'stroke-dasharray': '4,3',
      'vector-effect': 'non-scaling-stroke',
      'pointer-events': 'none'
    }, g);

    // Ножка и ручка поворота
    svgEl('line', {
      x1: 0,
      y1: -h / 2 - pad,
      x2: 0,
      y2: -h / 2 - pad - handleDist,
      stroke: '#3b76a8',
      'stroke-width': 1.2,
      'vector-effect': 'non-scaling-stroke',
      'pointer-events': 'none'
    }, g);

    const rotHandle = svgEl('circle', {
      class: 'rotate-handle',
      cx: 0,
      cy: -h / 2 - pad - handleDist,
      r: handleR,
      fill: '#ffffff',
      stroke: '#3b76a8',
      'stroke-width': 1.8,
      'vector-effect': 'non-scaling-stroke'
    }, g);

    const title = svgEl('title', {}, rotHandle);
    title.textContent = 'Потяните для поворота (Shift — шаг 15°)';

    rotHandle.addEventListener('pointerdown', (e) => onRotateHandleDown(e, inst.uid));
  }

  // Правая панель Вкладки 1
  function renderSelectionPanel() {
    const inst = getAssemblyItem(state.selectedUid);
    const part = inst ? getPartById(inst.partId) : null;

    if (!inst || !part) {
      $('no-selection-msg').hidden = false;
      $('selection-controls').hidden = true;
      $('sel-size-pill').textContent = '—';
      if ($('sel-layer-badge')) $('sel-layer-badge').textContent = 'Слой —';
      if ($('canvas-layer-bar')) $('canvas-layer-bar').hidden = true;
      return;
    }

    $('no-selection-msg').hidden = true;
    $('selection-controls').hidden = false;

    const { w, h } = getPartDimsMm(part);
    const pct = Math.round(part.partScale * 100);
    const dimsText = `${formatMm(w)} × ${formatMm(h)} мм`;

    $('sel-size-pill').textContent = dimsText;
    $('sel-name-input').value = part.name;
    $('sel-scale-range').value = String(clamp(pct, 30, 250));
    $('sel-scale-num').value = String(pct);
    $('sel-live-dims').textContent = `${part.name}: ${dimsText}`;

    $('sel-rot-range').value = String(normAngle(inst.rotation_deg));
    $('sel-rot-num').value = String(normAngle(inst.rotation_deg));

    // Отображение текущего слоя (1 — самый верхний/передний план)
    const sortedTopDown = [...state.assembly].sort((a, b) => b.zIndex - a.zIndex);
    const posTopDown = sortedTopDown.findIndex((a) => a.uid === inst.uid);
    const total = sortedTopDown.length;
    const isTop = posTopDown === 0;
    const isBottom = posTopDown === total - 1;
    if ($('sel-layer-badge')) {
      let label = `Слой ${posTopDown + 1} из ${total}`;
      if (total > 1 && isTop) label += ' (сверху)';
      else if (total > 1 && isBottom) label += ' (внизу)';
      $('sel-layer-badge').textContent = label;
    }
    $('btn-layer-front').disabled = total <= 1 || isTop;
    $('btn-layer-up').disabled = total <= 1 || isTop;
    $('btn-layer-down').disabled = total <= 1 || isBottom;
    $('btn-layer-back').disabled = total <= 1 || isBottom;

    // Синхронизация плавающей панели слоёв на холсте
    const quickBar = $('canvas-layer-bar');
    if (quickBar) {
      quickBar.hidden = false;
      $('quick-layer-info').textContent = `${part.name} • ${posTopDown + 1}/${total}`;
      $('quick-layer-front').disabled = total <= 1 || isTop;
      $('quick-layer-up').disabled = total <= 1 || isTop;
      $('quick-layer-down').disabled = total <= 1 || isBottom;
      $('quick-layer-back').disabled = total <= 1 || isBottom;
    }

    $('btn-sel-delete-copy').hidden = !inst.isDuplicate;
    $('sel-color-input').value = /^#[0-9a-f]{6}$/i.test(part.color) ? part.color : '#cbd2d9';
  }

  let draggedLayerUid = null;

  function renderPartsList() {
    const list = $('parts-list');
    list.innerHTML = '';
    $('parts-count-badge').textContent = String(state.assembly.length);

    // Сверху — передний план (максимальный zIndex)
    const sorted = [...state.assembly].sort((a, b) => b.zIndex - a.zIndex);
    sorted.forEach((inst, layerIdx) => {
      const part = getPartById(inst.partId);
      if (!part) return;
      const { w, h } = getPartDimsMm(part);

      const row = document.createElement('div');
      row.className = `part-row${inst.uid === state.selectedUid ? ' selected' : ''}${!inst.visible ? ' hidden-part' : ''}`;
      row.dataset.uid = inst.uid;
      row.draggable = true;

      const handle = document.createElement('span');
      handle.className = 'part-drag-handle';
      handle.title = 'Перетащите выше или ниже, чтобы изменить слой';
      handle.textContent = '⋮⋮';

      const layerNum = document.createElement('span');
      layerNum.className = 'part-layer-num';
      layerNum.title = `Слой ${layerIdx + 1} из ${sorted.length} (1 — самый верхний)`;
      layerNum.textContent = String(layerIdx + 1);

      const dot = document.createElement('span');
      dot.className = 'part-color-dot';
      dot.style.background = part.color;

      const info = document.createElement('div');
      info.className = 'part-row-info';

      const nameDiv = document.createElement('div');
      nameDiv.className = 'part-row-name';
      nameDiv.textContent = part.name;
      if (inst.isDuplicate) {
        const badge = document.createElement('span');
        badge.className = 'dup-badge';
        badge.textContent = 'Копия';
        nameDiv.appendChild(badge);
      }

      const dimsDiv = document.createElement('div');
      dimsDiv.className = 'part-row-dims';
      dimsDiv.textContent = `${formatMm(w)} × ${formatMm(h)} мм • ${Math.round(part.partScale * 100)}%`;

      info.appendChild(nameDiv);
      info.appendChild(dimsDiv);

      const acts = document.createElement('div');
      acts.className = 'part-row-actions';

      const frontBtn = document.createElement('button');
      frontBtn.type = 'button';
      frontBtn.className = 'row-icon-btn';
      frontBtn.title = 'Поставить на самый передний план';
      frontBtn.textContent = '⤒';
      frontBtn.disabled = layerIdx === 0;
      frontBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.selectedUid = inst.uid;
        moveLayer(inst.uid, 'front');
      });

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'row-icon-btn';
      upBtn.title = 'Переместить выше по слоям';
      upBtn.textContent = '↑';
      upBtn.disabled = layerIdx === 0;
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.selectedUid = inst.uid;
        moveLayer(inst.uid, 'up');
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'row-icon-btn';
      downBtn.title = 'Переместить ниже по слоям';
      downBtn.textContent = '↓';
      downBtn.disabled = layerIdx === sorted.length - 1;
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.selectedUid = inst.uid;
        moveLayer(inst.uid, 'down');
      });

      const eyeBtn = document.createElement('button');
      eyeBtn.type = 'button';
      eyeBtn.className = `row-icon-btn${!inst.visible ? ' eye-off' : ''}`;
      eyeBtn.title = inst.visible ? 'Скрыть деталь' : 'Показать деталь';
      eyeBtn.textContent = inst.visible ? '👁' : '🚫';
      eyeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleVisibility(inst.uid);
      });

      acts.appendChild(frontBtn);
      acts.appendChild(upBtn);
      acts.appendChild(downBtn);
      acts.appendChild(eyeBtn);

      row.appendChild(handle);
      row.appendChild(layerNum);
      row.appendChild(dot);
      row.appendChild(info);
      row.appendChild(acts);

      row.addEventListener('click', () => {
        state.selectedUid = inst.uid;
        renderAssemblyParts();
        renderSelectionPanel();
        renderPartsList();
      });

      row.addEventListener('dragstart', (e) => {
        draggedLayerUid = inst.uid;
        row.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', inst.uid);
        }
      });

      row.addEventListener('dragover', (e) => {
        if (!draggedLayerUid || draggedLayerUid === inst.uid) return;
        e.preventDefault();
        const rect = row.getBoundingClientRect();
        const placeAbove = e.clientY < rect.top + rect.height / 2;
        row.classList.toggle('drag-over-top', placeAbove);
        row.classList.toggle('drag-over-bottom', !placeAbove);
      });

      row.addEventListener('dragleave', () => {
        row.classList.remove('drag-over-top', 'drag-over-bottom');
      });

      row.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const srcUid = draggedLayerUid || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
        row.classList.remove('drag-over-top', 'drag-over-bottom');
        if (!srcUid || srcUid === inst.uid) return;
        const rect = row.getBoundingClientRect();
        const placeAbove = e.clientY < rect.top + rect.height / 2;
        placeLayerRelative(srcUid, inst.uid, placeAbove);
      });

      row.addEventListener('dragend', () => {
        draggedLayerUid = null;
        row.classList.remove('dragging');
        list.querySelectorAll('.part-row').forEach((r) => {
          r.classList.remove('drag-over-top', 'drag-over-bottom', 'dragging');
        });
      });

      list.appendChild(row);
    });
  }

  function showLayerToast(uid) {
    const inst = getAssemblyItem(uid);
    const part = inst ? getPartById(inst.partId) : null;
    if (!inst || !part) return;
    const box = $('toast-container');
    if (box) {
      box.querySelectorAll('.toast[data-layer-toast="1"]').forEach((el) => el.remove());
    }
    const sortedTopDown = [...state.assembly].sort((a, b) => b.zIndex - a.zIndex);
    const pos = sortedTopDown.findIndex((a) => a.uid === uid) + 1;
    const total = sortedTopDown.length;
    let suffix = '';
    if (total > 1 && pos === 1) suffix = ' (сверху)';
    else if (total > 1 && pos === total) suffix = ' (внизу)';
    showToast(`«${part.name}» — слой ${pos} из ${total}${suffix}`, 'info', 1600);
    if (box && box.lastElementChild) {
      box.lastElementChild.setAttribute('data-layer-toast', '1');
    }
  }

  function itemsOverlapInAssembly(a, b) {
    if (!a.visible || !b.visible) return false;
    const pa = getPartById(a.partId);
    const pb = getPartById(b.partId);
    if (!pa || !pb) return false;
    const da = getPartDimsMm(pa);
    const db = getPartDimsMm(pb);
    const ea = getRotatedHalfExtents(da.w, da.h, a.rotation_deg);
    const eb = getRotatedHalfExtents(db.w, db.h, b.rotation_deg);
    const pad = 4; // допуск в мм для деталей, соприкасающихся на стыке
    return !(
      a.cx_mm + ea.hw + pad <= b.cx_mm - eb.hw ||
      a.cx_mm - ea.hw - pad >= b.cx_mm + eb.hw ||
      a.cy_mm + ea.hh + pad <= b.cy_mm - eb.hh ||
      a.cy_mm - ea.hh - pad >= b.cy_mm + eb.hh
    );
  }

  function placeLayerRelative(srcUid, targetUid, placeAboveInUi) {
    normalizeZIndices();
    // В UI сверху находится наибольший zIndex, поэтому используем порядок bottom->top
    const sorted = [...state.assembly].sort((a, b) => a.zIndex - b.zIndex);
    const srcIdx = sorted.findIndex((a) => a.uid === srcUid);
    if (srcIdx === -1) return;
    const [item] = sorted.splice(srcIdx, 1);
    const targetIdx = sorted.findIndex((a) => a.uid === targetUid);
    if (targetIdx === -1) return;
    // В порядке bottom->top "выше" означает индекс targetIdx + 1, "ниже" — targetIdx
    sorted.splice(placeAboveInUi ? targetIdx + 1 : targetIdx, 0, item);
    sorted.forEach((it, i) => {
      it.zIndex = i;
    });
    state.selectedUid = srcUid;
    renderAssemblyParts();
    renderSelectionPanel();
    renderPartsList();
    showLayerToast(srcUid);
  }

  function moveLayer(uid, direction) {
    normalizeZIndices();
    const sorted = [...state.assembly].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((a) => a.uid === uid);
    if (idx === -1) return;
    const cur = sorted[idx];

    if (direction === 'up' && idx < sorted.length - 1) {
      // Сначала ищем ближайшую перекрывающуюся видимую деталь выше
      let targetIdx = -1;
      for (let i = idx + 1; i < sorted.length; i++) {
        if (itemsOverlapInAssembly(cur, sorted[i])) {
          targetIdx = i;
          break;
        }
      }
      // Если перекрывающихся выше нет — ближайшую видимую выше, иначе +1
      if (targetIdx === -1) {
        for (let i = idx + 1; i < sorted.length; i++) {
          if (sorted[i].visible) {
            targetIdx = i;
            break;
          }
        }
      }
      if (targetIdx === -1) targetIdx = idx + 1;
      const [item] = sorted.splice(idx, 1);
      sorted.splice(targetIdx, 0, item);
    } else if (direction === 'down' && idx > 0) {
      // Сначала ищем ближайшую перекрывающуюся видимую деталь ниже
      let targetIdx = -1;
      for (let i = idx - 1; i >= 0; i--) {
        if (itemsOverlapInAssembly(cur, sorted[i])) {
          targetIdx = i;
          break;
        }
      }
      // Если перекрывающихся ниже нет — ближайшую видимую ниже, иначе -1
      if (targetIdx === -1) {
        for (let i = idx - 1; i >= 0; i--) {
          if (sorted[i].visible) {
            targetIdx = i;
            break;
          }
        }
      }
      if (targetIdx === -1) targetIdx = idx - 1;
      const [item] = sorted.splice(idx, 1);
      sorted.splice(targetIdx, 0, item);
    } else if (direction === 'front') {
      const [item] = sorted.splice(idx, 1);
      sorted.push(item);
    } else if (direction === 'back') {
      const [item] = sorted.splice(idx, 1);
      sorted.unshift(item);
    }
    sorted.forEach((item, i) => {
      item.zIndex = i;
    });
    renderAssemblyParts();
    renderSelectionPanel();
    renderPartsList();
    showLayerToast(uid);
  }

  function toggleVisibility(uid) {
    const inst = getAssemblyItem(uid);
    if (!inst) return;
    inst.visible = !inst.visible;
    syncPartVisibilityFromAssembly(inst.partId);
    renderAll();
  }

  // Деталь считается видимой на A4, если виден хотя бы один её экземпляр
  function syncPartVisibilityFromAssembly(partId) {
    const part = getPartById(partId);
    if (!part) return;
    part.visible = state.assembly.some((a) => a.partId === partId && a.visible);
  }

  function duplicateSelected() {
    const inst = getAssemblyItem(state.selectedUid);
    if (!inst) return;
    normalizeZIndices();
    const copy = {
      uid: `inst-${state.uidCounter++}`,
      partId: inst.partId,
      isDuplicate: true,
      cx_mm: round(inst.cx_mm + 12, 2),
      cy_mm: round(inst.cy_mm + 6, 2),
      rotation_deg: inst.rotation_deg,
      flipX: !inst.flipX,
      zIndex: state.assembly.length,
      visible: true,
      assembledPos: null,
      explodedPos: null
    };
    state.assembly.push(copy);
    state.selectedUid = copy.uid;
    syncPartVisibilityFromAssembly(inst.partId);
    renderAll();
    showToast('Деталь продублирована (для примерочного дубля — на A4 останется 1 уникальное лекало)', 'info', 3000);
  }

  function deleteSelectedCopy() {
    const inst = getAssemblyItem(state.selectedUid);
    if (!inst || !inst.isDuplicate) return;
    state.assembly = state.assembly.filter((a) => a.uid !== inst.uid);
    syncPartVisibilityFromAssembly(inst.partId);
    normalizeZIndices();
    state.selectedUid = state.assembly[state.assembly.length - 1]?.uid || null;
    renderAll();
  }

  // Анимация «Собрать / Разобрать»
  function computeExplodedPositions() {
    const items = state.assembly.filter((a) => {
      const p = getPartById(a.partId);
      return p && a.visible;
    });
    if (items.length === 0) return;

    const b = getAssemblyBoundsMm();
    const center = b ? { x: b.cx, y: b.cy } : { x: 105, y: 120 };

    // Выбираем самую крупную деталь в центр сборки
    const largest = [...items].sort((a, bItem) => {
      const pa = getPartById(a.partId);
      const pb = getPartById(bItem.partId);
      return (pb.baseW_mm * pb.baseH_mm) - (pa.baseW_mm * pa.baseH_mm);
    })[0];

    const others = items.filter((i) => i.uid !== largest.uid);
    const largestDims = getPartDimsMm(getPartById(largest.partId));
    const maxOtherDim = others.reduce((m, it) => {
      const d = getPartDimsMm(getPartById(it.partId));
      return Math.max(m, Math.hypot(d.w, d.h) / 2);
    }, 20);
    const ringRadius = Math.max(Math.hypot(largestDims.w, largestDims.h) * 0.55 + maxOtherDim + 12, 60);

    largest.assembledPos = { cx: largest.cx_mm, cy: largest.cy_mm };
    largest.explodedPos = { cx: center.x, cy: center.y };

    others.forEach((it, idx) => {
      const angle = (idx / Math.max(others.length, 1)) * Math.PI * 2 - Math.PI / 2;
      it.assembledPos = { cx: it.cx_mm, cy: it.cy_mm };
      it.explodedPos = {
        cx: round(center.x + Math.cos(angle) * ringRadius, 2),
        cy: round(center.y + Math.sin(angle) * ringRadius * 0.85, 2)
      };
    });
  }

  function updateAssembleToggleBtn() {
    const btn = $('btn-assemble-toggle');
    btn.setAttribute('aria-pressed', state.isExploded ? 'true' : 'false');
    btn.textContent = state.isExploded ? '⤢ Собрать' : '⤡ Разобрать';
  }

  function toggleAssembleExplode() {
    if (state.assembly.length === 0) return;
    if (state.animId) {
      cancelAnimationFrame(state.animId);
      state.animId = null;
    }

    const targets = [];
    if (!state.isExploded) {
      // Переходим в «Разобрать»: запоминаем текущие позиции как собранные
      computeExplodedPositions();
      for (const inst of state.assembly) {
        if (!inst.visible || !inst.explodedPos) continue;
        targets.push({
          inst,
          sx: inst.cx_mm, sy: inst.cy_mm,
          ex: inst.explodedPos.cx, ey: inst.explodedPos.cy
        });
      }
      state.isExploded = true;
    } else {
      // Переходим в «Собрать»: плавно сдвигаем к центру/запомненным местам
      for (const inst of state.assembly) {
        if (!inst.visible || !inst.assembledPos) continue;
        targets.push({
          inst,
          sx: inst.cx_mm, sy: inst.cy_mm,
          ex: inst.assembledPos.cx, ey: inst.assembledPos.cy
        });
      }
      state.isExploded = false;
    }
    updateAssembleToggleBtn();

    const start = performance.now();
    const duration = 380;
    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      for (const tr of targets) {
        tr.inst.cx_mm = tr.sx + (tr.ex - tr.sx) * ease;
        tr.inst.cy_mm = tr.sy + (tr.ey - tr.sy) * ease;
      }
      renderAssemblyParts();
      if (t < 1) {
        state.animId = requestAnimationFrame(step);
      } else {
        state.animId = null;
        fitAssemblyToScreen();
      }
    };
    state.animId = requestAnimationFrame(step);
  }

  // Перетаскивание и поворот на холсте сборки
  function onAssemblyPartPointerDown(e, uid) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const inst = getAssemblyItem(uid);
    if (!inst) return;
    state.selectedUid = uid;
    renderAssemblyParts();
    renderSelectionPanel();
    renderPartsList();

    const pt = screenToWorldMm(e.clientX, e.clientY);
    dragState = {
      type: 'assembly-move',
      uid,
      startPt: pt,
      origCx: inst.cx_mm,
      origCy: inst.cy_mm,
      pointerId: e.pointerId
    };
    $('assembly-viewport').setPointerCapture(e.pointerId);
  }

  function onRotateHandleDown(e, uid) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const inst = getAssemblyItem(uid);
    if (!inst) return;
    const pt = screenToWorldMm(e.clientX, e.clientY);
    const startAngle = Math.atan2(pt.y - inst.cy_mm, pt.x - inst.cx_mm) * (180 / Math.PI);
    dragState = {
      type: 'assembly-rotate',
      uid,
      startAngle,
      origRot: inst.rotation_deg,
      pointerId: e.pointerId
    };
    $('assembly-viewport').setPointerCapture(e.pointerId);
  }

  function setupAssemblyPointerEvents() {
    const vp = $('assembly-viewport');

    vp.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      if (e.target.closest('.empty-overlay')) return;
      if (state.ref.moveUnderlayMode && state.ref.dataUrl && state.ref.underlay && e.button === 0) {
        dragState = {
          type: 'ref-underlay-move',
          startPt: screenToWorldMm(e.clientX, e.clientY),
          origCx: state.ref.underlayCx_mm,
          origCy: state.ref.underlayCy_mm,
          pointerId: e.pointerId
        };
        vp.setPointerCapture(e.pointerId);
        return;
      }
      // Панорамирование фона
      dragState = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origCx: state.view.cx,
        origCy: state.view.cy,
        pointerId: e.pointerId
      };
      vp.classList.add('panning');
      vp.setPointerCapture(e.pointerId);
    });

    vp.addEventListener('pointermove', (e) => {
      if (!dragState) return;
      if (dragState.type === 'ref-underlay-move') {
        const pt = screenToWorldMm(e.clientX, e.clientY);
        state.ref.underlayCx_mm = round(dragState.origCx + (pt.x - dragState.startPt.x), 2);
        state.ref.underlayCy_mm = round(dragState.origCy + (pt.y - dragState.startPt.y), 2);
        renderAssemblyRefUnderlay();
      } else if (dragState.type === 'pan') {
        const dx = (e.clientX - dragState.startX) / state.view.pxPerMm;
        const dy = (e.clientY - dragState.startY) / state.view.pxPerMm;
        state.view.cx = dragState.origCx - dx;
        state.view.cy = dragState.origCy - dy;
        renderAssemblyGrid();
        renderAssemblySelection();
      } else if (dragState.type === 'assembly-move') {
        const inst = getAssemblyItem(dragState.uid);
        if (!inst) return;
        const pt = screenToWorldMm(e.clientX, e.clientY);
        inst.cx_mm = round(dragState.origCx + (pt.x - dragState.startPt.x), 2);
        inst.cy_mm = round(dragState.origCy + (pt.y - dragState.startPt.y), 2);
        renderAssemblyParts();
      } else if (dragState.type === 'assembly-rotate') {
        const inst = getAssemblyItem(dragState.uid);
        if (!inst) return;
        const pt = screenToWorldMm(e.clientX, e.clientY);
        const curAngle = Math.atan2(pt.y - inst.cy_mm, pt.x - inst.cx_mm) * (180 / Math.PI);
        let nextRot = dragState.origRot + (curAngle - dragState.startAngle);
        if (e.shiftKey) {
          nextRot = Math.round(nextRot / 15) * 15;
        }
        inst.rotation_deg = normAngle(nextRot);
        renderAssemblyParts();
        renderSelectionPanel();
      }
    });

    const endDrag = () => {
      if (!dragState) return;
      if (dragState.type === 'pan') {
        vp.classList.remove('panning');
      }
      if (dragState.type === 'assembly-move' && !state.isExploded) {
        const inst = getAssemblyItem(dragState.uid);
        if (inst) inst.assembledPos = { cx: inst.cx_mm, cy: inst.cy_mm };
      }
      dragState = null;
    };

    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);

    vp.addEventListener('wheel', (e) => {
      if (state.activeTab !== 'assembly') return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAssemblyAt(factor, e.clientX, e.clientY);
    }, { passive: false });
  }

  // =========================================================
  // ВКЛАДКА 2: РАСКЛАДКА A4 (1:1) И ЭКСПОРТ
  // =========================================================

  function getUniqueVisibleParts() {
    return state.parts.filter((p) => p.visible);
  }

  function getPartSheetRect(part) {
    const { w, h } = getPartDimsMm(part);
    const { hw, hh } = getRotatedHalfExtents(w, h, part.sheet.rotation_deg);
    return {
      minX: part.sheet.cx_mm - hw,
      maxX: part.sheet.cx_mm + hw,
      minY: part.sheet.cy_mm - hh,
      maxY: part.sheet.cy_mm + hh,
      w: hw * 2,
      h: hh * 2
    };
  }

  function rectsOverlap(a, b, pad = 0) {
    return !(
      a.maxX + pad <= b.minX ||
      a.minX - pad >= b.maxX ||
      a.maxY + pad <= b.minY ||
      a.minY - pad >= b.maxY
    );
  }

  function checkSheetBounds() {
    const parts = getUniqueVisibleParts();
    const outOfBounds = [];
    const overlapsTestSq = [];
    const testRect = {
      minX: TEST_SQ.x - 1,
      minY: TEST_SQ.y - 1,
      maxX: TEST_SQ.x + TEST_SQ.size + 1,
      maxY: TEST_SQ.y + TEST_SQ.size + 13 // с учётом подписи под квадратом
    };

    for (const p of parts) {
      const r = getPartSheetRect(p);
      if (
        r.minX < SAFE_MARGIN ||
        r.maxX > A4_W - SAFE_MARGIN ||
        r.minY < SHEET_HEADER_BOTTOM ||
        r.maxY > SHEET_FOOTER_TOP
      ) {
        outOfBounds.push(p.name);
      }
      if (rectsOverlap(r, testRect)) {
        overlapsTestSq.push(p.name);
      }
    }
    return { outOfBounds, overlapsTestSq };
  }

  function autoPackSheet(notify = true) {
    const parts = [...getUniqueVisibleParts()].sort((a, b) => {
      const da = getPartDimsMm(a);
      const db = getPartDimsMm(b);
      return db.h - da.h;
    });
    if (parts.length === 0) return;

    const gap = 6;
    const labelH = state.showSheetLabels ? 6.5 : 1;
    const testObstacle = {
      minX: TEST_SQ.x - 3,
      minY: TEST_SQ.y - 3,
      maxX: TEST_SQ.x + TEST_SQ.size + 3,
      maxY: TEST_SQ.y + TEST_SQ.size + 14
    };

    const placed = [];
    let overflowCount = 0;

    for (const p of parts) {
      const { w, h } = getPartDimsMm(p);
      const { hw, hh } = getRotatedHalfExtents(w, h, p.sheet.rotation_deg);
      const boxW = hw * 2;
      const boxH = hh * 2 + labelH;
      let found = null;

      // Пошаговый поиск свободного места с обходом контрольного квадрата
      for (let y = SHEET_HEADER_BOTTOM + 2; y <= SHEET_FOOTER_TOP - boxH + 1; y += 3) {
        for (let x = SAFE_MARGIN; x <= A4_W - SAFE_MARGIN - boxW + 1; x += 3) {
          const cand = { minX: x, minY: y, maxX: x + boxW, maxY: y + boxH };
          if (rectsOverlap(cand, testObstacle)) continue;
          if (placed.some((pr) => rectsOverlap(cand, pr, gap))) continue;
          found = cand;
          break;
        }
        if (found) break;
      }

      if (found) {
        p.sheet.cx_mm = round(found.minX + hw, 2);
        p.sheet.cy_mm = round(found.minY + hh, 2);
        placed.push(found);
      } else {
        // Если места не хватило — ставим максимально близко к нижней части
        overflowCount++;
        p.sheet.cx_mm = round(clamp(SAFE_MARGIN + hw, SAFE_MARGIN + 2, A4_W - SAFE_MARGIN - 2), 2);
        p.sheet.cy_mm = round(clamp(SHEET_FOOTER_TOP - hh - labelH, SHEET_HEADER_BOTTOM + 2, SHEET_FOOTER_TOP - 2), 2);
      }
    }

    renderSheet();
    if (notify) {
      if (overflowCount > 0) {
        showToast(`Уложено с переполнением (${overflowCount} дет. не поместились). Уменьшите общий размер или поверните детали.`, 'error', 4500);
      } else {
        showToast('Все видимые детали аккуратно уложены на лист A4!', 'success');
      }
    }
  }

  function buildSheetMarkup(options = {}) {
    const forExport = Boolean(options.forExport);
    const showGrid = !forExport && state.showSheetGrid;
    const parts = getUniqueVisibleParts();

    const pieces = [];
    // Белый фон листа
    pieces.push(`<rect x="0" y="0" width="${A4_W}" height="${A4_H}" fill="#ffffff"/>`);

    // Экранная сетка выравнивания и поля 12 мм (не попадают в экспорт)
    if (showGrid) {
      const gridLines = [];
      for (let x = 10; x < A4_W; x += 10) {
        gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${A4_H}" stroke="#efe9df" stroke-width="0.2"/>`);
      }
      for (let y = 10; y < A4_H; y += 10) {
        gridLines.push(`<line x1="0" y1="${y}" x2="${A4_W}" y2="${y}" stroke="#efe9df" stroke-width="0.2"/>`);
      }
      pieces.push(`<g id="screen-only-grid" pointer-events="none">${gridLines.join('')}</g>`);
      pieces.push(`<rect x="${SAFE_MARGIN}" y="${SAFE_MARGIN}" width="${A4_W - SAFE_MARGIN * 2}" height="${A4_H - SAFE_MARGIN * 2}" fill="none" stroke="#c86d51" stroke-width="0.3" stroke-dasharray="2.5,2" pointer-events="none"/>`);
    }

    // Шапка CraftyNook Home
    pieces.push(`
      <g id="sheet-header">
        <line x1="${SAFE_MARGIN}" y1="12" x2="${A4_W - SAFE_MARGIN}" y2="12" stroke="#c86d51" stroke-width="0.6"/>
        <text x="${SAFE_MARGIN}" y="19.5" font-family="Arial, Helvetica, sans-serif" font-size="5.6" font-weight="700" fill="#2c2520">${escapeXml(state.titleRu)}</text>
        <text x="${SAFE_MARGIN}" y="24.2" font-family="Arial, Helvetica, sans-serif" font-size="3.4" fill="#6b5e54">${escapeXml(state.titleEn)}</text>
        <text x="${SAFE_MARGIN}" y="28.7" font-family="Arial, Helvetica, sans-serif" font-size="2.7" fill="#7c6858">Без припусков на швы / No seam allowance • Фетр 1–1,2 мм • Масштаб 1:1</text>
        <rect x="162" y="15" width="36" height="12.5" rx="2.5" fill="#f7eae5" stroke="#c86d51" stroke-width="0.45"/>
        <text x="180" y="20.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="3.4" font-weight="700" fill="#8f422b">A4 • 1:1</text>
        <text x="180" y="24.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.4" fill="#8f422b">100% Actual Size</text>
        <line x1="${SAFE_MARGIN}" y1="31.5" x2="${A4_W - SAFE_MARGIN}" y2="31.5" stroke="#dfd6ca" stroke-width="0.35"/>
      </g>
    `);

    // Контрольный квадрат СТРОГО 50 × 50 мм (не зависит от масштабирования игрушки!)
    pieces.push(`
      <g id="test-square">
        <rect x="${TEST_SQ.x}" y="${TEST_SQ.y}" width="${TEST_SQ.size}" height="${TEST_SQ.size}" fill="#fbf9f6" stroke="#3B2F2F" stroke-width="0.45"/>
        <line x1="${TEST_SQ.x + 1}" y1="${TEST_SQ.y + TEST_SQ.size / 2}" x2="${TEST_SQ.x + TEST_SQ.size - 1}" y2="${TEST_SQ.y + TEST_SQ.size / 2}" stroke="#cbbda9" stroke-width="0.2" stroke-dasharray="1.5,1.5"/>
        <line x1="${TEST_SQ.x + TEST_SQ.size / 2}" y1="${TEST_SQ.y + 1}" x2="${TEST_SQ.x + TEST_SQ.size / 2}" y2="${TEST_SQ.y + TEST_SQ.size - 1}" stroke="#cbbda9" stroke-width="0.2" stroke-dasharray="1.5,1.5"/>
        <text x="${TEST_SQ.x + TEST_SQ.size / 2}" y="${TEST_SQ.y + 22}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="4.4" font-weight="700" fill="#2c2520">50 × 50 мм</text>
        <text x="${TEST_SQ.x + TEST_SQ.size / 2}" y="${TEST_SQ.y + 27}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="3.1" fill="#5e5248">5 × 5 см</text>
        <text x="${TEST_SQ.x + TEST_SQ.size / 2}" y="${TEST_SQ.y + 31.8}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.3" fill="#7c6858">≈ 1.97 × 1.97 in</text>
        <text x="${TEST_SQ.x + TEST_SQ.size / 2}" y="${TEST_SQ.y + TEST_SQ.size + 4}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.5" font-weight="700" fill="#2c2520">Контрольный квадрат</text>
        <text x="${TEST_SQ.x + TEST_SQ.size / 2}" y="${TEST_SQ.y + TEST_SQ.size + 7.2}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.1" fill="#7c6858">Печатать в масштабе 100% / Actual Size</text>
      </g>
    `);

    // Детали (ТОЛЬКО уникальные видимые лекала!)
    for (const part of parts) {
      const { w, h, scale } = getPartDimsMm(part);
      const flip = part.sheet.flipX ? -1 : 1;
      const transform = `translate(${part.sheet.cx_mm.toFixed(3)} ${part.sheet.cy_mm.toFixed(3)}) rotate(${part.sheet.rotation_deg}) scale(${(scale * flip).toFixed(5)} ${scale.toFixed(5)}) translate(${(-part.baseW_mm / 2).toFixed(3)} ${(-part.baseH_mm / 2).toFixed(3)})`;
      const r = getPartSheetRect(part);
      const isSelected = !forExport && part.id === state.selectedSheetPartId;

      const labelMarkup = state.showSheetLabels
        ? `<text x="${part.sheet.cx_mm.toFixed(2)}" y="${(r.maxY + 4.4).toFixed(2)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.6" font-weight="700" fill="#2c2520">${escapeXml(part.name)} (${formatMm(w)} × ${formatMm(h)} мм)</text>`
        : '';

      const selRect = isSelected
        ? `<rect x="${(r.minX - 1.5).toFixed(2)}" y="${(r.minY - 1.5).toFixed(2)}" width="${(r.w + 3).toFixed(2)}" height="${(r.h + 3).toFixed(2)}" fill="none" stroke="#3b76a8" stroke-width="0.4" stroke-dasharray="2,1.5" pointer-events="none"/>`
        : '';

      // Оборачиваем с чистым тёмным контуром реза (#3B2F2F) без заливки и без припусков
      pieces.push(`
        <g id="${escapeXml(part.id)}" data-name="${escapeXml(part.name)}" data-size-mm="${formatMm(w)}x${formatMm(h)}" class="${forExport ? '' : 'sheet-part-draggable'}" fill="none" stroke="#3B2F2F" stroke-width="0.4" stroke-linejoin="round" stroke-linecap="round">
          <g transform="${transform}" data-part-geom="1">${part.innerSvg}</g>
        </g>
        ${labelMarkup}
        ${selRect}
      `);
    }

    // Подвал CraftyNook Home
    pieces.push(`
      <g id="sheet-footer">
        <line x1="${SAFE_MARGIN}" y1="283" x2="${A4_W - SAFE_MARGIN}" y2="283" stroke="#dfd6ca" stroke-width="0.35"/>
        <text x="${A4_W / 2}" y="288.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.6" fill="#6b5e54">CraftyNook Home • vika01083515559.github.io • v${APP_VERSION}</text>
        <text x="${A4_W / 2}" y="291.7" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="2.1" fill="#8f8276">Только для личного творчества / For personal use only • Лист A4 (210 × 297 мм, масштаб 1:1)</text>
      </g>
    `);

    return pieces.join('\n');
  }

  function applySheetPartLineStyles(svgRoot, forExport) {
    svgRoot.querySelectorAll('[data-part-geom="1"]').forEach((g) => {
      const fillVal = forExport ? 'none' : 'rgba(246, 243, 238, 0.55)';
      g.querySelectorAll('path,polygon,polyline,ellipse,circle,rect,line').forEach((sh) => {
        if (sh.getAttribute('data-role') === 'guide') {
          sh.setAttribute('fill', 'none');
          sh.setAttribute('stroke', '#7C6858');
          sh.setAttribute('stroke-width', '0.32');
          sh.setAttribute('stroke-dasharray', sh.getAttribute('stroke-dasharray') || '1.8,1.2');
        } else {
          sh.setAttribute('fill', fillVal);
          sh.setAttribute('stroke', '#3B2F2F');
          sh.setAttribute('stroke-width', '0.42');
          sh.setAttribute('stroke-linejoin', 'round');
          sh.setAttribute('stroke-linecap', 'round');
        }
      });
    });
  }

  function buildExportSvgString() {
    const tmp = document.createElementNS(SVG_NS, 'svg');
    tmp.setAttribute('xmlns', SVG_NS);
    tmp.setAttribute('width', '210mm');
    tmp.setAttribute('height', '297mm');
    tmp.setAttribute('viewBox', '0 0 210 297');
    tmp.innerHTML = buildSheetMarkup({ forExport: true });
    applySheetPartLineStyles(tmp, true);
    // Убираем служебный атрибут data-part-geom и class
    tmp.querySelectorAll('[data-part-geom]').forEach((el) => el.removeAttribute('data-part-geom'));
    tmp.querySelectorAll('[class=""]').forEach((el) => el.removeAttribute('class'));
    return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(tmp)}`;
  }

  function renderSheet() {
    const svg = $('sheet-svg');
    svg.innerHTML = buildSheetMarkup({ forExport: false });
    applySheetPartLineStyles(svg, false);

    // Привязываем перетаскивание к каждой детали на листе A4
    svg.querySelectorAll('.sheet-part-draggable').forEach((el) => {
      const partId = el.getAttribute('id');
      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const part = getPartById(partId);
        if (!part) return;
        state.selectedSheetPartId = partId;
        const pt = sheetClientToMm(e.clientX, e.clientY);
        dragState = {
          type: 'sheet-move',
          partId,
          startPt: pt,
          origCx: part.sheet.cx_mm,
          origCy: part.sheet.cy_mm
        };
        $('sheet-svg').setPointerCapture(e.pointerId);
        renderSheet();
      });
    });

    const unique = getUniqueVisibleParts();
    $('sheet-unique-count').textContent = `${unique.length} дет.`;

    // Индикатор границ
    const bounds = checkSheetBounds();
    const pill = $('sheet-bounds-pill');
    if (bounds.outOfBounds.length === 0 && bounds.overlapsTestSq.length === 0) {
      pill.className = 'bounds-pill ok';
      pill.textContent = 'Границы A4: OK';
      pill.title = 'Все детали внутри безопасных полей A4 и не перекрывают контрольный квадрат';
    } else {
      const partsWarn = [];
      if (bounds.outOfBounds.length > 0) partsWarn.push(`за полями: ${bounds.outOfBounds.join(', ')}`);
      if (bounds.overlapsTestSq.length > 0) partsWarn.push(`на квадрате 5×5: ${bounds.overlapsTestSq.join(', ')}`);
      pill.className = 'bounds-pill warn';
      pill.textContent = '⚠ Проверьте поля A4';
      pill.title = partsWarn.join(' | ');
    }

    renderSheetSelectionPanel();
    updateSheetZoomCss();
  }

  function renderSheetSelectionPanel() {
    const part = getPartById(state.selectedSheetPartId);
    if (!part || !part.visible) {
      $('sheet-no-sel-msg').hidden = false;
      $('sheet-sel-controls').hidden = true;
      $('sheet-sel-size').textContent = '—';
      return;
    }
    const { w, h } = getPartDimsMm(part);
    $('sheet-no-sel-msg').hidden = true;
    $('sheet-sel-controls').hidden = false;
    $('sheet-sel-name').textContent = part.name;
    $('sheet-sel-size').textContent = `${formatMm(w)} × ${formatMm(h)} мм`;
    $('sheet-rot-range').value = String(normAngle(part.sheet.rotation_deg));
    $('sheet-rot-num').value = String(normAngle(part.sheet.rotation_deg));
  }

  function sheetClientToMm(clientX, clientY) {
    const svg = $('sheet-svg');
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(rect.width, 1)) * A4_W,
      y: ((clientY - rect.top) / Math.max(rect.height, 1)) * A4_H
    };
  }

  function updateSheetZoomCss() {
    const svg = $('sheet-svg');
    const frame = $('a4-paper-frame');
    frame.style.transform = '';
    svg.style.width = `${(A4_W * state.sheetZoom).toFixed(2)}mm`;
    svg.style.height = `${(A4_H * state.sheetZoom).toFixed(2)}mm`;
    $('sheet-zoom-readout').textContent = `${Math.round(state.sheetZoom * 100)}%`;
  }

  function fitSheetToScreen() {
    const vp = $('sheet-viewport').getBoundingClientRect();
    const a4PxW = A4_W * 3.7795;
    const a4PxH = A4_H * 3.7795;
    const scale = Math.min((vp.width - 48) / a4PxW, (vp.height - 48) / a4PxH);
    state.sheetZoom = clamp(scale, 0.35, 2.0);
    updateSheetZoomCss();
  }

  function setupSheetPointerEvents() {
    const svg = $('sheet-svg');
    svg.addEventListener('pointermove', (e) => {
      if (!dragState || dragState.type !== 'sheet-move') return;
      const part = getPartById(dragState.partId);
      if (!part) return;
      const pt = sheetClientToMm(e.clientX, e.clientY);
      part.sheet.cx_mm = round(dragState.origCx + (pt.x - dragState.startPt.x), 2);
      part.sheet.cy_mm = round(dragState.origCy + (pt.y - dragState.startPt.y), 2);
      renderSheet();
    });
    const stop = () => {
      if (dragState && dragState.type === 'sheet-move') dragState = null;
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
  }

  // Экспорт: SVG / Печать-PDF / PNG 300 DPI
  function makeExportBaseName() {
    const raw = (state.titleEn || state.titleRu || 'craftynook-pattern')
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    return `${raw || 'pattern'}-a4-1to1`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportSvgA4() {
    if (getUniqueVisibleParts().length === 0) {
      showToast('Нет видимых деталей для экспорта.', 'error');
      return;
    }
    const svgText = buildExportSvgString();
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, `${makeExportBaseName()}.svg`);
    showToast('SVG-файл A4 (1:1) скачан!', 'success');
  }

  function exportPrintPdf() {
    if (getUniqueVisibleParts().length === 0) {
      showToast('Нет видимых деталей для печати.', 'error');
      return;
    }
    const mount = $('print-sheet-mount');
    mount.innerHTML = buildExportSvgString();
    window.print();
  }

  function exportPng300Dpi() {
    if (getUniqueVisibleParts().length === 0) {
      showToast('Нет видимых деталей для экспорта PNG.', 'error');
      return;
    }
    const svgText = buildExportSvgString();
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const w = 2480;
      const h = 3508;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          showToast('Не удалось сформировать PNG-изображение.', 'error');
          return;
        }
        triggerDownload(pngBlob, `${makeExportBaseName()}-300dpi.png`);
        showToast('PNG-превью A4 (300 DPI) скачано!', 'success');
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Ошибка рендеринга PNG из SVG.', 'error');
    };
    img.src = url;
  }

  // Сохранение / открытие проекта (.json)
  function saveProjectJson() {
    if (state.parts.length === 0) {
      showToast('Сначала загрузите выкройку.', 'error');
      return;
    }
    const payload = {
      app: 'CraftyNook Pattern Builder',
      version: APP_VERSION,
      sourceFile: state.sourceFile,
      titleRu: state.titleRu,
      titleEn: state.titleEn,
      globalScale: state.globalScale,
      seamXray: state.seamXray,
      showSheetLabels: state.showSheetLabels,
      parts: state.parts,
      assembly: state.assembly
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    triggerDownload(blob, `${makeExportBaseName()}.project.json`);
    showToast('Проект (.json) сохранён!', 'success');
  }

  function loadProjectJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data.parts) || !Array.isArray(data.assembly)) {
          throw new Error('Некорректный формат файла проекта.');
        }
        state.sourceFile = data.sourceFile || file.name;
        state.titleRu = data.titleRu || 'Выкройка из фетра';
        state.titleEn = data.titleEn || 'CraftyNook Home — Pattern';
        state.globalScale = clamp(Number(data.globalScale) || 1, 0.4, 2.2);
        state.seamXray = Boolean(data.seamXray);
        state.showSheetLabels = data.showSheetLabels !== false;
        state.parts = data.parts;
        state.assembly = data.assembly;
        state.isExploded = false;
        state.uidCounter = state.assembly.length + 10;
        state.selectedUid = state.assembly[0]?.uid || null;
        state.selectedSheetPartId = state.parts[0]?.id || null;

        $('title-ru-input').value = state.titleRu;
        $('title-en-input').value = state.titleEn;
        $('global-scale-range').value = String(Math.round(state.globalScale * 100));
        $('global-scale-val').textContent = `${Math.round(state.globalScale * 100)}%`;
        $('btn-seam-xray').setAttribute('aria-pressed', state.seamXray ? 'true' : 'false');
        $('chk-sheet-labels').checked = state.showSheetLabels;
        $('empty-overlay').hidden = true;
        updateAssembleToggleBtn();
        renderAll();
        fitAssemblyToScreen();
        showToast('Проект успешно загружен!', 'success');
      } catch (err) {
        showToast(`Ошибка открытия проекта: ${err.message}`, 'error', 5000);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // Чтение загруженного SVG
  function handleSvgFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseSvgPattern(String(reader.result), file.name);
        loadParsedPattern(parsed, file.name);
      } catch (err) {
        showToast(`Ошибка разбора SVG: ${err.message}`, 'error', 5500);
      }
    };
    reader.onerror = () => {
      showToast('Не удалось прочитать выбранный файл.', 'error');
    };
    reader.readAsText(file, 'utf-8');
  }

  async function tryLoadElephantSvg(silent = false) {
    if (window.location.protocol === 'file:') {
      if (!silent) {
        showToast('Файл открыт напрямую (file://) — браузер блокирует авточтение соседнего SVG. Выберите latest_pattern.svg вручную или запускайте через Открыть_конструктор.bat.', 'info', 5500);
        $('input-svg').click();
      }
      return false;
    }
    const candidates = ['latest_pattern.svg', 'felt-elephant-pattern-a4.svg'];
    for (const fname of candidates) {
      try {
        const resp = await fetch(`./${fname}`, { cache: 'no-store' });
        if (!resp.ok) continue;
        const text = await resp.text();
        const parsed = parseSvgPattern(text, fname);
        loadParsedPattern(parsed, fname);
        return true;
      } catch {
        // пробуем следующий кандидат
      }
    }
    if (!silent) {
      showToast('Файлы latest_pattern.svg и felt-elephant-pattern-a4.svg не найдены рядом с приложением. Выберите SVG вручную.', 'info', 4500);
      $('input-svg').click();
    }
    return false;
  }

  // =========================================================
  // ФОТО-ОРИГИНАЛ РЯДОМ И ПОЛУПРОЗРАЧНАЯ ПОДЛОЖКА
  // =========================================================

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && /^image\/(jpeg|png|webp|gif|bmp)$/i.test(file.type)) return true;
    return /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name || '');
  }

  function centerRefUnderlayOnAssembly() {
    const b = getAssemblyBoundsMm();
    if (b) {
      state.ref.underlayCx_mm = round(b.cx, 2);
      state.ref.underlayCy_mm = round(b.cy, 2);
      const ratio = state.ref.naturalW > 0 ? state.ref.naturalH / state.ref.naturalW : 1;
      // Подбираем комфортный базовый размер фото по высоте сборки
      const targetH = Math.max(b.h * 1.05, 80);
      state.ref.underlayBaseW_mm = round(targetH / Math.max(ratio, 0.2), 2);
    } else {
      state.ref.underlayCx_mm = 105;
      state.ref.underlayCy_mm = 120;
      state.ref.underlayBaseW_mm = 120;
    }
    renderAssemblyRefUnderlay();
  }

  function fitRefViewer() {
    state.ref.zoom = 1.0;
    state.ref.panX = 0;
    state.ref.panY = 0;
    renderRefPane();
  }

  function loadReferenceImage(file) {
    if (!isImageFile(file)) {
      showToast('Выберите картинку формата JPG, PNG или WebP.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        state.ref.dataUrl = dataUrl;
        state.ref.fileName = file.name || 'Фото-оригинал';
        state.ref.naturalW = img.naturalWidth || 1;
        state.ref.naturalH = img.naturalHeight || 1;
        state.ref.open = true;
        state.ref.zoom = 1.0;
        state.ref.panX = 0;
        state.ref.panY = 0;
        centerRefUnderlayOnAssembly();
        renderRefPane();
        renderAssemblyRefUnderlay();
        requestAnimationFrame(() => {
          renderAssemblyGrid();
          renderAssemblySelection();
        });
        showToast(`Фото-оригинал загружен: ${state.ref.fileName}`, 'success');
      };
      img.onerror = () => {
        showToast('Не удалось открыть изображение.', 'error');
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      showToast('Не удалось прочитать файл изображения.', 'error');
    };
    reader.readAsDataURL(file);
  }

  function clearReferenceImage() {
    state.ref.dataUrl = null;
    state.ref.fileName = '';
    state.ref.naturalW = 0;
    state.ref.naturalH = 0;
    state.ref.zoom = 1.0;
    state.ref.panX = 0;
    state.ref.panY = 0;
    state.ref.underlay = false;
    state.ref.moveUnderlayMode = false;
    const chk = $('chk-ref-underlay');
    if (chk) chk.checked = false;
    renderRefPane();
    renderAssemblyRefUnderlay();
    showToast('Фото-оригинал убран.', 'info', 2200);
  }

  function renderRefPane() {
    const pane = $('ref-pane');
    const resizer = $('ref-resizer');
    const btnPanel = $('btn-ref-panel');
    if (!pane || !resizer) return;

    pane.hidden = !state.ref.open;
    resizer.hidden = !state.ref.open;
    pane.style.width = `${clamp(Math.round(state.ref.paneWidth), 210, 620)}px`;
    if (btnPanel) btnPanel.setAttribute('aria-pressed', state.ref.open ? 'true' : 'false');

    const hasImg = Boolean(state.ref.dataUrl);
    $('ref-pane-title').textContent = hasImg ? state.ref.fileName : 'Фото-оригинал';
    $('ref-empty').hidden = hasImg;
    $('btn-ref-clear').hidden = !hasImg;
    $('ref-underlay-box').hidden = !hasImg;

    const imgEl = $('ref-img');
    imgEl.hidden = !hasImg;
    if (hasImg) {
      if (imgEl.getAttribute('src') !== state.ref.dataUrl) {
        imgEl.setAttribute('src', state.ref.dataUrl);
      }
      imgEl.style.transform = `translate(${state.ref.panX.toFixed(1)}px, ${state.ref.panY.toFixed(1)}px) scale(${state.ref.zoom.toFixed(3)})`;
    } else {
      imgEl.removeAttribute('src');
    }
    $('ref-zoom-readout').textContent = `${Math.round(state.ref.zoom * 100)}%`;

    $('chk-ref-underlay').checked = state.ref.underlay;
    $('ref-underlay-controls').hidden = !state.ref.underlay;
    $('ref-underlay-opacity').value = String(Math.round(state.ref.underlayOpacity * 100));
    $('ref-underlay-opacity-val').textContent = `${Math.round(state.ref.underlayOpacity * 100)}%`;
    $('ref-underlay-scale').value = String(Math.round(state.ref.underlayScale * 100));
    $('ref-underlay-scale-val').textContent = `${Math.round(state.ref.underlayScale * 100)}%`;

    const moveBtn = $('btn-ref-move-underlay');
    moveBtn.setAttribute('aria-pressed', state.ref.moveUnderlayMode ? 'true' : 'false');
    $('assembly-viewport').classList.toggle('moving-underlay', Boolean(state.ref.moveUnderlayMode && state.ref.underlay && hasImg));
  }

  function renderAssemblyRefUnderlay() {
    const layer = $('assembly-ref-layer');
    if (!layer) return;
    layer.innerHTML = '';
    if (!state.ref.dataUrl || !state.ref.underlay) return;

    const ratio = state.ref.naturalW > 0 ? state.ref.naturalH / state.ref.naturalW : 1;
    const w = state.ref.underlayBaseW_mm * state.ref.underlayScale;
    const h = w * ratio;
    const x = state.ref.underlayCx_mm - w / 2;
    const y = state.ref.underlayCy_mm - h / 2;

    const imgNode = svgEl('image', {
      x: x.toFixed(2),
      y: y.toFixed(2),
      width: w.toFixed(2),
      height: h.toFixed(2),
      opacity: state.ref.underlayOpacity.toFixed(2),
      preserveAspectRatio: 'xMidYMid meet',
      'pointer-events': 'none'
    }, layer);
    imgNode.setAttribute('href', state.ref.dataUrl);
    imgNode.setAttributeNS(XLINK_NS, 'xlink:href', state.ref.dataUrl);

    if (state.ref.moveUnderlayMode) {
      svgEl('rect', {
        x: x.toFixed(2),
        y: y.toFixed(2),
        width: w.toFixed(2),
        height: h.toFixed(2),
        fill: 'none',
        stroke: '#3b76a8',
        'stroke-width': 1.2,
        'stroke-dasharray': '5,3',
        'vector-effect': 'non-scaling-stroke',
        'pointer-events': 'none'
      }, layer);
    }
  }

  function setupRefPaneEvents() {
    const viewer = $('ref-viewer');
    let refPan = null;

    viewer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !state.ref.dataUrl) return;
      if (e.target.closest('button')) return;
      refPan = {
        startX: e.clientX,
        startY: e.clientY,
        origX: state.ref.panX,
        origY: state.ref.panY
      };
      viewer.classList.add('panning');
      viewer.setPointerCapture(e.pointerId);
    });
    viewer.addEventListener('pointermove', (e) => {
      if (!refPan) return;
      state.ref.panX = refPan.origX + (e.clientX - refPan.startX);
      state.ref.panY = refPan.origY + (e.clientY - refPan.startY);
      renderRefPane();
    });
    const endPan = () => {
      if (!refPan) return;
      refPan = null;
      viewer.classList.remove('panning');
    };
    viewer.addEventListener('pointerup', endPan);
    viewer.addEventListener('pointercancel', endPan);

    viewer.addEventListener('wheel', (e) => {
      if (!state.ref.dataUrl) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      state.ref.zoom = clamp(state.ref.zoom * factor, 0.25, 6.0);
      renderRefPane();
    }, { passive: false });

    // Drag & Drop картинки прямо в панель фото-оригинала
    const isRefFileDrag = (e) => !draggedLayerUid && e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    viewer.addEventListener('dragenter', (e) => {
      if (!isRefFileDrag(e)) return;
      e.preventDefault();
      viewer.classList.add('drag-over');
    });
    viewer.addEventListener('dragover', (e) => {
      if (!isRefFileDrag(e)) return;
      e.preventDefault();
    });
    viewer.addEventListener('dragleave', (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) {
        viewer.classList.remove('drag-over');
      }
    });
    viewer.addEventListener('drop', (e) => {
      viewer.classList.remove('drag-over');
      if (!isRefFileDrag(e)) return;
      const f = e.dataTransfer?.files?.[0];
      if (f && isImageFile(f)) {
        e.preventDefault();
        e.stopPropagation();
        $('drop-banner').hidden = true;
        loadReferenceImage(f);
      }
    });

    // Перетаскивание разделителя ширины панели #ref-resizer
    const resizer = $('ref-resizer');
    let resizing = null;
    resizer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      resizing = { startX: e.clientX, origW: state.ref.paneWidth };
      resizer.classList.add('resizing');
      resizer.setPointerCapture(e.pointerId);
    });
    resizer.addEventListener('pointermove', (e) => {
      if (!resizing) return;
      state.ref.paneWidth = clamp(resizing.origW + (e.clientX - resizing.startX), 210, 620);
      $('ref-pane').style.width = `${Math.round(state.ref.paneWidth)}px`;
      renderAssemblyGrid();
      renderAssemblySelection();
    });
    const endResize = () => {
      if (!resizing) return;
      resizing = null;
      resizer.classList.remove('resizing');
    };
    resizer.addEventListener('pointerup', endResize);
    resizer.addEventListener('pointercancel', endResize);

    // Вставка картинки из буфера обмена (Ctrl+V)
    window.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            loadReferenceImage(new File([blob], 'pasted-image.png', { type: blob.type }));
            return;
          }
        }
      }
    });
  }

  function renderAll() {
    renderAssemblyGrid();
    renderAssemblyRefUnderlay();
    renderAssemblyParts();
    renderSelectionPanel();
    renderPartsList();
    renderRefPane();
    renderSheet();
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $('tab-assembly').classList.toggle('active', tab === 'assembly');
    $('tab-sheet').classList.toggle('active', tab === 'sheet');
    if (tab === 'sheet') {
      renderSheet();
      requestAnimationFrame(() => fitSheetToScreen());
    } else {
      requestAnimationFrame(() => {
        renderAssemblyGrid();
        renderAssemblyRefUnderlay();
        renderAssemblyParts();
      });
    }
  }

  function initSwatches() {
    const wrap = $('color-swatches');
    wrap.innerHTML = '';
    FELT_PALETTE.slice(0, 8).forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-dot';
      btn.style.background = hex;
      btn.title = hex;
      btn.addEventListener('click', () => {
        const inst = getAssemblyItem(state.selectedUid);
        const part = inst ? getPartById(inst.partId) : null;
        if (!part) return;
        part.color = hex;
        renderAssemblyParts();
        renderSelectionPanel();
        renderPartsList();
      });
      wrap.appendChild(btn);
    });
  }

  function bindUiEvents() {
    $('app-version').textContent = `v${APP_VERSION}`;

    // Вкладки
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Загрузка файлов
    $('btn-load-elephant').addEventListener('click', () => tryLoadElephantSvg(false));
    $('empty-btn-elephant').addEventListener('click', () => tryLoadElephantSvg(false));
    $('btn-upload-svg').addEventListener('click', () => $('input-svg').click());
    $('empty-btn-upload').addEventListener('click', () => $('input-svg').click());
    $('empty-btn-demo').addEventListener('click', () => {
      const parsed = parseSvgPattern(buildDemoSvg(), 'felt-elephant-demo.svg');
      loadParsedPattern(parsed, 'felt-elephant-demo.svg');
    });

    $('input-svg').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) handleSvgFile(f);
      e.target.value = '';
    });

    $('btn-save-project').addEventListener('click', saveProjectJson);
    $('btn-load-project').addEventListener('click', () => $('input-project').click());
    $('input-project').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) loadProjectJson(f);
      e.target.value = '';
    });

    // Панель «Оригинал рядом» (фото-образец)
    const toggleRefPane = (forceVal = null) => {
      state.ref.open = forceVal === null ? !state.ref.open : Boolean(forceVal);
      if (!state.ref.open) state.ref.moveUnderlayMode = false;
      renderRefPane();
      requestAnimationFrame(() => {
        renderAssemblyGrid();
        renderAssemblySelection();
      });
    };
    $('btn-ref-panel').addEventListener('click', () => toggleRefPane());
    $('btn-ref-close').addEventListener('click', () => toggleRefPane(false));
    $('btn-ref-upload').addEventListener('click', () => $('input-ref-photo').click());
    $('btn-ref-empty-upload').addEventListener('click', () => $('input-ref-photo').click());
    $('input-ref-photo').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) loadReferenceImage(f);
      e.target.value = '';
    });
    $('btn-ref-zoom-in').addEventListener('click', () => {
      state.ref.zoom = clamp(state.ref.zoom * 1.2, 0.25, 6.0);
      renderRefPane();
    });
    $('btn-ref-zoom-out').addEventListener('click', () => {
      state.ref.zoom = clamp(state.ref.zoom / 1.2, 0.25, 6.0);
      renderRefPane();
    });
    $('btn-ref-fit').addEventListener('click', fitRefViewer);
    $('btn-ref-clear').addEventListener('click', clearReferenceImage);
    $('chk-ref-underlay').addEventListener('change', (e) => {
      state.ref.underlay = e.target.checked;
      if (!state.ref.underlay) state.ref.moveUnderlayMode = false;
      renderRefPane();
      renderAssemblyRefUnderlay();
    });
    $('ref-underlay-opacity').addEventListener('input', (e) => {
      state.ref.underlayOpacity = clamp(Number(e.target.value) || 35, 10, 80) / 100;
      renderRefPane();
      renderAssemblyRefUnderlay();
    });
    $('ref-underlay-scale').addEventListener('input', (e) => {
      state.ref.underlayScale = clamp(Number(e.target.value) || 100, 20, 250) / 100;
      renderRefPane();
      renderAssemblyRefUnderlay();
    });
    $('btn-ref-move-underlay').addEventListener('click', () => {
      state.ref.moveUnderlayMode = !state.ref.moveUnderlayMode;
      renderRefPane();
      renderAssemblyRefUnderlay();
    });
    $('btn-ref-center-underlay').addEventListener('click', centerRefUnderlayOnAssembly);

    // Drag & Drop SVG или фото прямо на окно (только для файлов, не для перетаскивания слоёв)
    const dropBanner = $('drop-banner');
    let dragCounter = 0;
    const isFileDrag = (e) => !draggedLayerUid && e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    window.addEventListener('dragenter', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      dragCounter++;
      dropBanner.hidden = false;
    });
    window.addEventListener('dragover', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
    });
    window.addEventListener('dragleave', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) dropBanner.hidden = true;
    });
    window.addEventListener('drop', (e) => {
      if (!isFileDrag(e)) {
        dragCounter = 0;
        dropBanner.hidden = true;
        return;
      }
      e.preventDefault();
      dragCounter = 0;
      dropBanner.hidden = true;
      const f = e.dataTransfer?.files?.[0];
      if (f) {
        if (/\.json$/i.test(f.name)) loadProjectJson(f);
        else if (isImageFile(f)) loadReferenceImage(f);
        else handleSvgFile(f);
      }
    });

    // Панель холста сборки
    $('btn-fit').addEventListener('click', fitAssemblyToScreen);
    $('btn-zoom-in').addEventListener('click', () => zoomAssemblyAt(1.2));
    $('btn-zoom-out').addEventListener('click', () => zoomAssemblyAt(1 / 1.2));

    $('global-scale-range').addEventListener('input', (e) => {
      const pct = clamp(Number(e.target.value) || 100, 40, 220);
      state.globalScale = pct / 100;
      $('global-scale-val').textContent = `${pct}%`;
      renderAssemblyParts();
      renderSelectionPanel();
      renderPartsList();
      renderSheet();
    });
    $('btn-global-scale-reset').addEventListener('click', () => {
      state.globalScale = 1.0;
      $('global-scale-range').value = '100';
      $('global-scale-val').textContent = '100%';
      renderAssemblyParts();
      renderSelectionPanel();
      renderPartsList();
      renderSheet();
    });

    $('btn-seam-xray').addEventListener('click', () => {
      state.seamXray = !state.seamXray;
      $('btn-seam-xray').setAttribute('aria-pressed', state.seamXray ? 'true' : 'false');
      renderAssemblyParts();
    });

    $('btn-assemble-toggle').addEventListener('click', toggleAssembleExplode);

    // Свойства выбранной детали
    $('sel-name-input').addEventListener('input', (e) => {
      const inst = getAssemblyItem(state.selectedUid);
      const part = inst ? getPartById(inst.partId) : null;
      if (!part) return;
      part.name = e.target.value;
      const { w, h } = getPartDimsMm(part);
      $('sel-live-dims').textContent = `${part.name}: ${formatMm(w)} × ${formatMm(h)} мм`;
      renderPartsList();
      renderSheet();
    });

    const applyPartScale = (pctVal) => {
      const inst = getAssemblyItem(state.selectedUid);
      const part = inst ? getPartById(inst.partId) : null;
      if (!part) return;
      const pct = clamp(Math.round(Number(pctVal) || 100), 30, 250);
      part.partScale = pct / 100;
      renderAssemblyParts();
      renderSelectionPanel();
      renderPartsList();
      renderSheet();
    };
    $('sel-scale-range').addEventListener('input', (e) => applyPartScale(e.target.value));
    $('sel-scale-num').addEventListener('change', (e) => applyPartScale(e.target.value));
    $('btn-sel-scale-reset').addEventListener('click', () => applyPartScale(100));

    const applyPartRot = (degVal) => {
      const inst = getAssemblyItem(state.selectedUid);
      if (!inst) return;
      inst.rotation_deg = normAngle(Number(degVal) || 0);
      renderAssemblyParts();
      renderSelectionPanel();
    };
    $('sel-rot-range').addEventListener('input', (e) => applyPartRot(e.target.value));
    $('sel-rot-num').addEventListener('change', (e) => applyPartRot(e.target.value));
    $('btn-sel-rot-m90').addEventListener('click', () => {
      const inst = getAssemblyItem(state.selectedUid);
      if (inst) applyPartRot(inst.rotation_deg - 90);
    });
    $('btn-sel-rot-0').addEventListener('click', () => applyPartRot(0));
    $('btn-sel-rot-p90').addEventListener('click', () => {
      const inst = getAssemblyItem(state.selectedUid);
      if (inst) applyPartRot(inst.rotation_deg + 90);
    });

    $('btn-sel-flip').addEventListener('click', () => {
      const inst = getAssemblyItem(state.selectedUid);
      if (!inst) return;
      inst.flipX = !inst.flipX;
      renderAssemblyParts();
    });
    $('btn-sel-duplicate').addEventListener('click', duplicateSelected);
    $('btn-sel-delete-copy').addEventListener('click', deleteSelectedCopy);

    $('btn-layer-front').addEventListener('click', () => state.selectedUid && moveLayer(state.selectedUid, 'front'));
    $('btn-layer-up').addEventListener('click', () => state.selectedUid && moveLayer(state.selectedUid, 'up'));
    $('btn-layer-down').addEventListener('click', () => state.selectedUid && moveLayer(state.selectedUid, 'down'));
    $('btn-layer-back').addEventListener('click', () => state.selectedUid && moveLayer(state.selectedUid, 'back'));

    const quickLayerBar = $('canvas-layer-bar');
    if (quickLayerBar) {
      quickLayerBar.addEventListener('pointerdown', (e) => e.stopPropagation());
      quickLayerBar.addEventListener('click', (e) => e.stopPropagation());
      $('quick-layer-front').addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.selectedUid) moveLayer(state.selectedUid, 'front');
      });
      $('quick-layer-up').addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.selectedUid) moveLayer(state.selectedUid, 'up');
      });
      $('quick-layer-down').addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.selectedUid) moveLayer(state.selectedUid, 'down');
      });
      $('quick-layer-back').addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.selectedUid) moveLayer(state.selectedUid, 'back');
      });
    }

    $('sel-color-input').addEventListener('input', (e) => {
      const inst = getAssemblyItem(state.selectedUid);
      const part = inst ? getPartById(inst.partId) : null;
      if (!part) return;
      part.color = e.target.value;
      renderAssemblyParts();
      renderPartsList();
    });

    // Стрелки клавиатуры для точного сдвига выбранной детали (1 мм / 5 мм с Shift)
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const step = e.shiftKey ? 5 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      if (state.activeTab === 'assembly') {
        const inst = getAssemblyItem(state.selectedUid);
        if (!inst) return;
        e.preventDefault();
        inst.cx_mm = round(inst.cx_mm + dx, 2);
        inst.cy_mm = round(inst.cy_mm + dy, 2);
        renderAssemblyParts();
      } else {
        const part = getPartById(state.selectedSheetPartId);
        if (!part) return;
        e.preventDefault();
        part.sheet.cx_mm = round(part.sheet.cx_mm + dx, 2);
        part.sheet.cy_mm = round(part.sheet.cy_mm + dy, 2);
        renderSheet();
      }
    });

    // Вкладка 2: Лист A4
    $('btn-sheet-fit').addEventListener('click', fitSheetToScreen);
    $('btn-sheet-zoom-in').addEventListener('click', () => {
      state.sheetZoom = clamp(state.sheetZoom * 1.15, 0.35, 2.5);
      updateSheetZoomCss();
    });
    $('btn-sheet-zoom-out').addEventListener('click', () => {
      state.sheetZoom = clamp(state.sheetZoom / 1.15, 0.35, 2.5);
      updateSheetZoomCss();
    });
    $('btn-auto-pack').addEventListener('click', () => autoPackSheet(true));

    $('title-ru-input').addEventListener('input', (e) => {
      state.titleRu = e.target.value;
      renderSheet();
    });
    $('title-en-input').addEventListener('input', (e) => {
      state.titleEn = e.target.value;
      renderSheet();
    });
    $('chk-sheet-labels').addEventListener('change', (e) => {
      state.showSheetLabels = e.target.checked;
      renderSheet();
    });
    $('chk-sheet-grid').addEventListener('change', (e) => {
      state.showSheetGrid = e.target.checked;
      renderSheet();
    });

    const applySheetRot = (deg) => {
      const p = getPartById(state.selectedSheetPartId);
      if (!p) return;
      p.sheet.rotation_deg = normAngle(Number(deg) || 0);
      renderSheet();
    };
    $('sheet-rot-range').addEventListener('input', (e) => applySheetRot(e.target.value));
    $('sheet-rot-num').addEventListener('change', (e) => applySheetRot(e.target.value));
    $('btn-sheet-rot-m90').addEventListener('click', () => {
      const p = getPartById(state.selectedSheetPartId);
      if (p) applySheetRot(p.sheet.rotation_deg - 90);
    });
    $('btn-sheet-rot-0').addEventListener('click', () => applySheetRot(0));
    $('btn-sheet-rot-p90').addEventListener('click', () => {
      const p = getPartById(state.selectedSheetPartId);
      if (p) applySheetRot(p.sheet.rotation_deg + 90);
    });
    $('btn-sheet-rot-reset').addEventListener('click', () => applySheetRot(0));
    $('btn-sheet-flip').addEventListener('click', () => {
      const p = getPartById(state.selectedSheetPartId);
      if (!p) return;
      p.sheet.flipX = !p.sheet.flipX;
      renderSheet();
    });

    // Экспорт
    $('btn-export-svg').addEventListener('click', exportSvgA4);
    $('btn-export-print').addEventListener('click', exportPrintPdf);
    $('btn-export-png').addEventListener('click', exportPng300Dpi);

    window.addEventListener('resize', () => {
      if (state.activeTab === 'assembly') {
        renderAssemblyGrid();
        renderAssemblySelection();
      } else {
        fitSheetToScreen();
      }
    });
  }

  // Публичный отладочный хук для автопроверки
  window.__patternBuilder = {
    version: APP_VERSION,
    getState: () => ({
      sourceFile: state.sourceFile,
      globalScale: state.globalScale,
      partCount: state.parts.length,
      assemblyCount: state.assembly.length,
      uniqueVisibleCount: getUniqueVisibleParts().length,
      ref: {
        open: state.ref.open,
        paneWidth: state.ref.paneWidth,
        hasImage: Boolean(state.ref.dataUrl),
        fileName: state.ref.fileName,
        zoom: state.ref.zoom,
        underlay: state.ref.underlay,
        underlayOpacity: state.ref.underlayOpacity,
        underlayScale: state.ref.underlayScale,
        moveUnderlayMode: state.ref.moveUnderlayMode
      },
      parts: state.parts.map((p) => ({
        id: p.id,
        name: p.name,
        baseW_mm: p.baseW_mm,
        baseH_mm: p.baseH_mm,
        partScale: p.partScale,
        effW_mm: round(getPartDimsMm(p).w, 2),
        effH_mm: round(getPartDimsMm(p).h, 2),
        visible: p.visible
      }))
    }),
    parseSvgPattern,
    buildExportSvgString
  };

  function init() {
    initSwatches();
    bindUiEvents();
    setupRefPaneEvents();
    setupAssemblyPointerEvents();
    setupSheetPointerEvents();
    renderAll();
    fitAssemblyToScreen();
    // Тихая автозагрузка felt-elephant-pattern-a4.svg, если файл лежит рядом и открыто через HTTP
    tryLoadElephantSvg(true);
  }

  init();
})();
