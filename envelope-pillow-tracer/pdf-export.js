(function (global) {
  'use strict';

  const Geo = global.EnvelopeGeo;

  const PAGE_W = 210; // A4 width mm
  const PAGE_H = 297; // A4 height mm
  const MARGIN = 14;  // >= 12 mm safe margin on all sides

  function registerCyrillicFonts(doc) {
    const fonts = global.PATTERN_TRACER_FONTS;
    if (!fonts || !fonts.regular || !fonts.bold) {
      throw new Error('Не найден встроенный кириллический шрифт (lib/font-cyrillic.js).');
    }
    doc.addFileToVFS('LiberationSans-Regular.ttf', fonts.regular);
    doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal');
    doc.addFileToVFS('LiberationSans-Bold.ttf', fonts.bold);
    doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold');
    doc.setFont('LiberationSans', 'normal');
  }

  function setDash(doc, pattern) {
    if (typeof doc.setLineDashPattern === 'function') {
      doc.setLineDashPattern(pattern, 0);
    } else if (typeof doc.setLineDash === 'function') {
      doc.setLineDash(pattern, 0);
    }
  }

  function drawPoly(doc, pts, closed, style) {
    if (!pts || pts.length < 2) return;
    doc.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      doc.lineTo(pts[i].x, pts[i].y);
    }
    if (closed) doc.close();
    if (style === 'F') doc.fill();
    else if (style === 'FD') doc.fillStroke();
    else doc.stroke();
  }

  function drawBeziers(doc, segs, closed, style) {
    if (!segs || !segs.length) return;
    doc.moveTo(segs[0].p0.x, segs[0].p0.y);
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      doc.curveTo(s.c1.x, s.c1.y, s.c2.x, s.c2.y, s.p1.x, s.p1.y);
    }
    if (closed) doc.close();
    if (style === 'F') doc.fill();
    else if (style === 'FD') doc.fillStroke();
    else doc.stroke();
  }

  function drawArrowHead(doc, x, y, dx, dy, len) {
    const L = Math.hypot(dx, dy);
    if (L < 1e-6) return;
    const ux = dx / L;
    const uy = dy / L;
    const px = -uy;
    const py = ux;
    const w = len * 0.42;
    doc.line(x, y, x - ux * len + px * w, y - uy * len + py * w);
    doc.line(x, y, x - ux * len - px * w, y - uy * len - py * w);
  }

  function drawDimLine(doc, x1, y1, x2, y2, label, options) {
    const opts = options || {};
    const color = opts.color || [42, 38, 34];
    const fontSize = opts.fontSize || 7.2;
    const arrowLen = opts.arrowLen || 1.6;
    const bgFill = opts.bgFill !== false;
    const labelOffset = opts.labelOffset || 0;

    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(opts.lineWidth || 0.22);
    setDash(doc, []);
    doc.line(x1, y1, x2, y2);

    const dx = x2 - x1;
    const dy = y2 - y1;
    const L = Math.hypot(dx, dy);
    if (L > arrowLen * 2.5) {
      drawArrowHead(doc, x1, y1, -dx, -dy, arrowLen);
      drawArrowHead(doc, x2, y2, dx, dy, arrowLen);
    }

    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const nx = L > 1e-6 ? -dy / L : 0;
    const ny = L > 1e-6 ? dx / L : -1;
    const tx = mx + nx * labelOffset;
    const ty = my + ny * labelOffset;

    doc.setFont('LiberationSans', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    const tw = doc.getTextWidth(label);
    const padX = 1.1;
    const th = fontSize * 0.36;

    if (bgFill) {
      doc.setFillColor(255, 255, 255);
      doc.rect(tx - tw / 2 - padX, ty - th * 0.65 - 0.55, tw + padX * 2, th + 1.15, 'F');
    }
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(label, tx, ty + th * 0.35, { align: 'center' });
  }

  function wrapLines(doc, text, maxWidth) {
    return doc.splitTextToSize(String(text || ''), maxWidth);
  }

  function buildPdfDoc(state, geo) {
    const JsPDF = (global.jspdf && global.jspdf.jsPDF) || global.jsPDF;
    if (!JsPDF) {
      throw new Error('Не загружена библиотека jsPDF (lib/jspdf.umd.min.js).');
    }

    const doc = new JsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    registerCyrillicFonts(doc);

    const contentW = PAGE_W - MARGIN * 2; // 182 mm
    const { W, H, seamLinenCm, stitchMm, heartStitchMm, overlapCm, hemCm, cm, dims, cutList } = geo;
    const versionStr = state.version || 'v1.0.0';
    const heartQtyLabel =
      state.heartQty === '2'
        ? '×2 (объёмное сердце со сшивкой)'
        : state.heartQty === '1'
          ? '×1 (плоская аппликация)'
          : '×1 (плоское) или ×2 (объёмное)';

    // =========================================================================
    // ЛИСТ 1 — ТЕХНИЧЕСКИЙ ЧЕРТЁЖ И ТАБЛИЦА РАСКРОЯ
    // =========================================================================
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

    // Шапка
    doc.setTextColor(39, 34, 29);
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(14);
    doc.text('ПОДУШКА-КОНВЕРТ С СЕРДЦЕМ — ТЕХНИЧЕСКИЙ ЧЕРТЁЖ', MARGIN, MARGIN + 5.5);

    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(102, 92, 82);
    doc.text(
      `Готовое изделие: ${Geo.fmtCm(W)} × ${Geo.fmtCm(H)} см  •  Припуск лён: ${Geo.fmtCm(seamLinenCm)} см  •  Фетр 1–1,2 мм: 0 мм  •  Версия ${versionStr}`,
      MARGIN,
      MARGIN + 10.2
    );

    doc.setDrawColor(210, 200, 186);
    doc.setLineWidth(0.35);
    doc.line(MARGIN, MARGIN + 12.8, PAGE_W - MARGIN, MARGIN + 12.8);

    // Область чертежа
    const drawBoxX = MARGIN;
    const drawBoxY = MARGIN + 15.5;
    const drawBoxW = contentW;
    const drawBoxH = 122;

    doc.setDrawColor(225, 218, 207);
    doc.setLineWidth(0.25);
    setDash(doc, []);
    doc.rect(drawBoxX, drawBoxY, drawBoxW, drawBoxH);

    // Подбираем масштаб (мм на листе для 1 см изделия)
    const padLeftCm = 6.6;
    const padRightCm = 6.6;
    const padTopCm = 5.6;
    const padBotCm = 5.6;
    const mmPerCm = Math.min(
      (drawBoxW - 6) / (W + padLeftCm + padRightCm),
      (drawBoxH - 10) / (H + padTopCm + padBotCm)
    );

    const originX = drawBoxX + (drawBoxW - W * mmPerCm) / 2;
    const originY = drawBoxY + (drawBoxH - 4 - H * mmPerCm) / 2 + 1;
    const X = (cx) => originX + cx * mmPerCm;
    const Y = (cy) => originY + cy * mmPerCm;

    // 1. Сетка 1 см (тонкая) и 5 см (чуть заметнее)
    for (let gx = 0; gx <= Math.ceil(W); gx++) {
      if (gx > W + 0.001) continue;
      const major = gx % 5 === 0 || gx === Math.round(W);
      doc.setDrawColor(major ? 225 : 241, major ? 221 : 238, major ? 214 : 233);
      doc.setLineWidth(major ? 0.18 : 0.1);
      doc.line(X(gx), Y(0), X(gx), Y(H));
    }
    for (let gy = 0; gy <= Math.ceil(H); gy++) {
      if (gy > H + 0.001) continue;
      const major = gy % 5 === 0 || gy === Math.round(H);
      doc.setDrawColor(major ? 225 : 241, major ? 221 : 214, major ? 214 : 233);
      doc.setLineWidth(major ? 0.18 : 0.1);
      doc.line(X(0), Y(gy), X(W), Y(gy));
    }

    // 2. Пунктирный контур припусков на швы (seamLinenCm)
    if (seamLinenCm > 0) {
      doc.setDrawColor(115, 108, 100);
      doc.setLineWidth(0.26);
      setDash(doc, [1.8, 1.3]);
      doc.rect(
        X(-seamLinenCm),
        Y(-seamLinenCm),
        (W + 2 * seamLinenCm) * mmPerCm,
        (H + 2 * seamLinenCm) * mmPerCm
      );
      setDash(doc, []);
    }

    // 3. Боковые секции (лёгкая тонировка)
    doc.setFillColor(246, 241, 232);
    drawPoly(
      doc,
      cm.leftSidePoly.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      true,
      'F'
    );
    drawPoly(
      doc,
      cm.rightSidePoly.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      true,
      'F'
    );

    // 4. Нижний клапан (лёгкая тёплая заливка)
    doc.setFillColor(238, 231, 219);
    drawPoly(
      doc,
      [
        { x: X(0), y: Y(H) },
        { x: X(cm.botL.x), y: Y(cm.botL.y) },
        { x: X(cm.underL.x), y: Y(cm.underL.y) },
        { x: X(cm.underR.x), y: Y(cm.underR.y) },
        { x: X(cm.botR.x), y: Y(cm.botR.y) },
        { x: X(W), y: Y(H) }
      ],
      true,
      'F'
    );

    // 5. Верхний клапан (чуть светлее, перекрывает нижний)
    doc.setFillColor(249, 246, 241);
    drawPoly(
      doc,
      cm.topFlapPoly.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      true,
      'F'
    );

    // 6. Ось симметрии
    doc.setDrawColor(46, 102, 146);
    doc.setLineWidth(0.2);
    setDash(doc, [3, 1.3, 0.5, 1.3]);
    doc.line(X(W / 2), Y(-seamLinenCm - 1.4), X(W / 2), Y(H + seamLinenCm + 1.4));
    setDash(doc, []);

    // 7. Контуры деталей
    // Внешний контур подушки
    doc.setDrawColor(39, 34, 29);
    doc.setLineWidth(0.5);
    doc.rect(X(0), Y(0), W * mmPerCm, H * mmPerCm);

    // Нижний клапан (видимые диагонали и вертикали)
    doc.setDrawColor(44, 110, 73);
    doc.setLineWidth(0.45);
    doc.line(X(cm.botL.x), Y(cm.botL.y), X(cm.underL.x), Y(cm.underL.y));
    doc.line(X(cm.botR.x), Y(cm.botR.y), X(cm.underR.x), Y(cm.underR.y));
    if (dims.botSideHL > 0.05) {
      doc.line(X(0), Y(H), X(cm.botL.x), Y(cm.botL.y));
      doc.line(X(W), Y(H), X(cm.botR.x), Y(cm.botR.y));
    }

    // Верхний клапан
    doc.setDrawColor(184, 74, 39);
    doc.setLineWidth(0.5);
    drawPoly(
      doc,
      [
        { x: X(0), y: Y(0) },
        { x: X(cm.topL.x), y: Y(cm.topL.y) },
        { x: X(cm.apex.x), y: Y(cm.apex.y) },
        { x: X(cm.topR.x), y: Y(cm.topR.y) },
        { x: X(W), y: Y(0) }
      ],
      false,
      'S'
    );

    // 8. Декоративная строчка клапанов (пунктир 6-7 мм)
    doc.setDrawColor(150, 96, 60);
    doc.setLineWidth(0.24);
    setDash(doc, [1.2, 1.0]);
    drawPoly(
      doc,
      cm.topFlapStitch.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      false,
      'S'
    );
    drawPoly(
      doc,
      cm.botFlapStitchL.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      false,
      'S'
    );
    drawPoly(
      doc,
      cm.botFlapStitchR.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      false,
      'S'
    );
    setDash(doc, []);

    // 9. Сердце из фетра + внутренний пунктир 3 мм
    const heartSegsPdf = cm.heartAllSegs.map((s) => ({
      p0: { x: X(s.p0.x), y: Y(s.p0.y) },
      c1: { x: X(s.c1.x), y: Y(s.c1.y) },
      c2: { x: X(s.c2.x), y: Y(s.c2.y) },
      p1: { x: X(s.p1.x), y: Y(s.p1.y) }
    }));
    doc.setFillColor(168, 38, 46);
    doc.setDrawColor(115, 22, 28);
    doc.setLineWidth(0.35);
    drawBeziers(doc, heartSegsPdf, true, 'FD');

    doc.setDrawColor(255, 232, 226);
    doc.setLineWidth(0.2);
    setDash(doc, [0.9, 0.8]);
    drawPoly(
      doc,
      cm.heartStitchPts.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      true,
      'S'
    );
    setDash(doc, []);

    // 10. Знак долевой нити (слева внутри верхнего клапана)
    const grainX = X(W * 0.22);
    const grainY1 = Y(1.4);
    const grainY2 = Y(Math.min(H * 0.26, 7.6));
    doc.setDrawColor(60, 56, 52);
    doc.setLineWidth(0.22);
    doc.line(grainX, grainY1, grainX, grainY2);
    drawArrowHead(doc, grainX, grainY1, 0, -1, 1.3);
    drawArrowHead(doc, grainX, grainY2, 0, 1, 1.3);
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(60, 56, 52);
    doc.text('долевая', grainX + 1.4, (grainY1 + grainY2) / 2 + 0.8);

    // 11. Выносные размерные линии (непересекающиеся)
    doc.setDrawColor(150, 142, 132);
    doc.setLineWidth(0.14);
    setDash(doc, []);

    // Ширина сверху
    const yDimTop = Y(-seamLinenCm - 2.6);
    doc.line(X(0), Y(0), X(0), yDimTop - 1);
    doc.line(X(W), Y(0), X(W), yDimTop - 1);
    drawDimLine(doc, X(0), yDimTop, X(W), yDimTop, `Ширина верх: ${Geo.fmtCm(W)} см`, {
      bold: true,
      fontSize: 7.0
    });

    // Ширина снизу
    const yDimBot = Y(H + seamLinenCm + 2.7);
    doc.line(X(0), Y(H), X(0), yDimBot + 1);
    doc.line(X(W), Y(H), X(W), yDimBot + 1);
    drawDimLine(doc, X(0), yDimBot, X(W), yDimBot, `Ширина низ: ${Geo.fmtCm(W)} см`, {
      bold: true,
      fontSize: 7.0
    });

    // Высота общая слева (крайняя)
    const xDimLeftOuter = X(-seamLinenCm - 4.0);
    doc.setDrawColor(150, 142, 132);
    doc.setLineWidth(0.14);
    doc.line(X(0), Y(0), xDimLeftOuter - 1, Y(0));
    doc.line(X(0), Y(H), xDimLeftOuter - 1, Y(H));
    drawDimLine(doc, xDimLeftOuter, Y(0), xDimLeftOuter, Y(H), `${Geo.fmtCm(H)} см`, {
      bold: true,
      fontSize: 6.8
    });

    // Вертикальные участки верхнего и нижнего клапанов слева (внутренняя линия)
    const xDimLeftInner = X(-seamLinenCm - 1.5);
    doc.setDrawColor(175, 166, 155);
    doc.setLineWidth(0.12);
    doc.line(X(0), Y(cm.topL.y), xDimLeftInner - 0.8, Y(cm.topL.y));
    doc.line(X(0), Y(cm.botL.y), xDimLeftInner - 0.8, Y(cm.botL.y));
    drawDimLine(doc, xDimLeftInner, Y(0), xDimLeftInner, Y(cm.topL.y), `${Geo.fmtCm(dims.topSideHL)}`, {
      color: [184, 74, 39],
      fontSize: 5.9,
      arrowLen: 1.1
    });
    drawDimLine(doc, xDimLeftInner, Y(cm.topL.y), xDimLeftInner, Y(cm.botL.y), `${Geo.fmtCm(dims.sideSectionHL)}`, {
      color: [95, 86, 76],
      fontSize: 5.9,
      arrowLen: 1.1
    });
    drawDimLine(doc, xDimLeftInner, Y(cm.botL.y), xDimLeftInner, Y(H), `${Geo.fmtCm(dims.botSideHL)}`, {
      color: [44, 110, 73],
      fontSize: 5.9,
      arrowLen: 1.1
    });

    // Глубина верхнего клапана и остаток до нижнего края справа
    const xDimRightInner = X(W + seamLinenCm + 1.6);
    const xDimRightOuter = X(W + seamLinenCm + 4.1);
    doc.setDrawColor(175, 166, 155);
    doc.setLineWidth(0.12);
    doc.line(X(cm.apex.x), Y(cm.apex.y), xDimRightInner + 0.8, Y(cm.apex.y));
    doc.line(X(W), Y(0), xDimRightOuter + 0.8, Y(0));
    doc.line(X(W), Y(H), xDimRightOuter + 0.8, Y(H));
    drawDimLine(doc, xDimRightInner, Y(0), xDimRightInner, Y(cm.apex.y), `${Geo.fmtCm(dims.topApexDepthCm)}`, {
      color: [184, 74, 39],
      fontSize: 6.0,
      arrowLen: 1.2
    });
    drawDimLine(doc, xDimRightInner, Y(cm.apex.y), xDimRightInner, Y(H), `${Geo.fmtCm(dims.apexToBottomCm)}`, {
      color: [44, 110, 73],
      fontSize: 6.0,
      arrowLen: 1.2
    });
    drawDimLine(doc, xDimRightOuter, Y(0), xDimRightOuter, Y(H), `${Geo.fmtCm(H)} см`, {
      bold: true,
      fontSize: 6.8
    });

    // Подписи длин диагоналей прямо вдоль сегментов
    const drawEdgeBadge = (p1, p2, text, color, offsetMm) => {
      const x1 = X(p1.x);
      const y1 = Y(p1.y);
      const x2 = X(p2.x);
      const y2 = Y(p2.y);
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1) return;
      const nx = -(y2 - y1) / L;
      const ny = (x2 - x1) / L;
      const tx = (x1 + x2) / 2 + nx * offsetMm;
      const ty = (y1 + y2) / 2 + ny * offsetMm;
      doc.setFont('LiberationSans', 'bold');
      doc.setFontSize(5.7);
      const tw = doc.getTextWidth(text);
      doc.setFillColor(255, 255, 255);
      doc.rect(tx - tw / 2 - 0.8, ty - 1.5, tw + 1.6, 2.9, 'F');
      doc.setTextColor(color[0], color[1], color[2]);
      doc.text(text, tx, ty + 0.65, { align: 'center' });
    };

    drawEdgeBadge(cm.topL, cm.underL, `верх. до стыка ${Geo.fmtCm(dims.topDiagVisibleL)}`, [184, 74, 39], -2.8);
    drawEdgeBadge(cm.topR, cm.underR, `вся диаг. ${Geo.fmtCm(dims.topDiagFullR)}`, [184, 74, 39], 2.8);
    drawEdgeBadge(cm.botL, cm.underL, `низ. диаг. ${Geo.fmtCm(dims.botDiagL)}`, [44, 110, 73], -2.9);
    drawEdgeBadge(cm.botR, cm.underR, `низ. диаг. ${Geo.fmtCm(dims.botDiagR)}`, [44, 110, 73], 2.9);

    // Подпись размера сердца внутри поля
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(6.2);
    const hLabel = `Сердце: ${Geo.fmtMm(dims.heartWidthMm)} × ${Geo.fmtMm(dims.heartHeightMm)} мм (${Geo.fmtCm(dims.heartWidthCm)} × ${Geo.fmtCm(dims.heartHeightCm)} см)`;
    const hlw = doc.getTextWidth(hLabel);
    const hLabelX = X(W / 2);
    const hLabelY = Y(Math.min(H - 1.6, cm.heartBounds.maxY + 2.4));
    doc.setFillColor(255, 255, 255);
    doc.rect(hLabelX - hlw / 2 - 1.0, hLabelY - 2.0, hlw + 2.0, 3.2, 'F');
    doc.setTextColor(150, 28, 34);
    doc.text(hLabel, hLabelX, hLabelY + 0.4, { align: 'center' });

    // Подпись масштаба и легенда под чертежом внутри рамки
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(102, 92, 82);
    doc.text(
      `Сетка: 1 см (тонкая) / 5 см (основная)  •  Отстрочка клапанов: ${Geo.fmtCm(stitchMm / 10)} см (${stitchMm.toFixed(1).replace('.', ',')} мм)  •  Штрих-контур: припуск ${Geo.fmtCm(seamLinenCm)} см  •  Масштаб схемы: 1 см = ${mmPerCm.toFixed(2).replace('.', ',')} мм`,
      drawBoxX + drawBoxW / 2,
      drawBoxY + drawBoxH - 2.2,
      { align: 'center' }
    );

    // Блок ключевых размеров в две компактные строки
    let curY = drawBoxY + drawBoxH + 5.5;
    doc.setFillColor(248, 244, 238);
    doc.setDrawColor(225, 218, 207);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN, curY, contentW, 13.5, 1.5, 1.5, 'FD');

    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(39, 34, 29);
    doc.text('СВОДКА ОСНОВНЫХ РАЗМЕРОВ (в готовом виде, ортогональный расчёт):', MARGIN + 3, curY + 4.3);

    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(58, 52, 46);
    doc.text(
      `Верх. клапан: вертик. ${Geo.fmtCm(dims.topSideHL)} см  |  глубина до вершины ${Geo.fmtCm(dims.topApexDepthCm)} см  |  от вершины до низа ${Geo.fmtCm(dims.apexToBottomCm)} см  |  полн. диаг. ${Geo.fmtCm(dims.topDiagFullL)} см`,
      MARGIN + 3,
      curY + 8.3
    );
    doc.text(
      `Ниж. клапан: вертик. ${Geo.fmtCm(dims.botSideHL)} см  |  диаг. ${Geo.fmtCm(dims.botDiagL)} см  |  видимый бок ${Geo.fmtCm(dims.sideSectionHL)} см  |  расст. между стыками ${Geo.fmtCm(dims.underSpanCm)} см  |  сердце ${Geo.fmtMm(dims.heartWidthMm)}×${Geo.fmtMm(dims.heartHeightMm)} мм`,
      MARGIN + 3,
      curY + 11.7
    );

    // Таблица раскроя деталей
    curY += 18.5;
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(39, 34, 29);
    doc.text('ТАБЛИЦА РАСКРОЯ ДЕТАЛЕЙ (см)', MARGIN, curY);

    curY += 3.2;
    const cols = [
      { key: 'part', title: 'Деталь', w: 48 },
      { key: 'material', title: 'Материал', w: 28 },
      { key: 'qty', title: 'Кол-во', w: 22 },
      { key: 'netSize', title: 'В готовом виде', w: 27 },
      { key: 'allowance', title: 'Припуски', w: 30 },
      { key: 'cutSize', title: 'С припусками', w: 27 }
    ]; // sum = 182 mm

    const drawTableHeader = (y) => {
      doc.setFillColor(238, 231, 219);
      doc.setDrawColor(196, 186, 172);
      doc.setLineWidth(0.22);
      doc.rect(MARGIN, y, contentW, 7.6, 'FD');
      doc.setFont('LiberationSans', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(58, 52, 46);
      let cx = MARGIN;
      for (const col of cols) {
        doc.text(col.title, cx + 1.5, y + 4.8);
        cx += col.w;
      }
      return y + 7.6;
    };

    curY = drawTableHeader(curY);
    doc.setFontSize(6.5);
    for (let i = 0; i < cutList.length; i++) {
      const row = cutList[i];
      const cellLines = cols.map((col) => wrapLines(doc, row[col.key], col.w - 3.0));
      const maxLines = Math.max(...cellLines.map((l) => l.length));
      const rowH = Math.max(7.0, maxLines * 2.9 + 3.0);

      if (i % 2 === 1) {
        doc.setFillColor(251, 249, 245);
        doc.rect(MARGIN, curY, contentW, rowH, 'F');
      }
      doc.setDrawColor(220, 213, 203);
      doc.setLineWidth(0.18);
      doc.rect(MARGIN, curY, contentW, rowH, 'S');

      let cx = MARGIN;
      for (let c = 0; c < cols.length; c++) {
        const isBold = c === 0 || c === 5;
        doc.setFont('LiberationSans', isBold ? 'bold' : 'normal');
        doc.setTextColor(c === 5 ? 150 : 42, c === 5 ? 48 : 38, c === 5 ? 24 : 34);
        doc.text(cellLines[c], cx + 1.5, curY + 3.6);
        cx += cols[c].w;
        if (c < cols.length - 1) {
          doc.setDrawColor(232, 226, 217);
          doc.line(cx, curY, cx, curY + rowH);
        }
      }
      curY += rowH;
    }

    // Примечание по спинке под таблицей
    curY += 3.5;
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(92, 84, 75);
    const noteLines = wrapLines(
      doc,
      `Примечание: для льна припуск ${Geo.fmtCm(seamLinenCm)} см добавляется по всем срезам; для жёсткого фетра 1–1,2 мм припуск 0 мм. Для спинки-наволочки с запахом (12–15 см, в расчёте принято ${Geo.fmtCm(overlapCm)} см) заложите дополнительно ${Geo.fmtCm(hemCm)} см на двойную подгибку каждого открытого края запаха.`,
      contentW
    );
    doc.text(noteLines, MARGIN, curY + 2.4);

    // Подвал листа 1
    doc.setDrawColor(215, 207, 196);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, PAGE_H - MARGIN - 5.5, PAGE_W - MARGIN, PAGE_H - MARGIN - 5.5);
    doc.setFontSize(6.8);
    doc.setTextColor(122, 112, 100);
    doc.text('CraftyNook Home • Выкройка подушки-конверта с сердцем', MARGIN, PAGE_H - MARGIN - 1.5);
    doc.text(`Лист 1 из 2 — Технический чертёж  •  ${versionStr}`, PAGE_W - MARGIN, PAGE_H - MARGIN - 1.5, {
      align: 'right'
    });

    // =========================================================================
    // ЛИСТ 2 — ШАБЛОН СЕРДЦА 1:1 (ACTUAL SIZE)
    // =========================================================================
    doc.addPage('a4', 'portrait');
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

    doc.setTextColor(39, 34, 29);
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(15);
    doc.text('ШАБЛОН СЕРДЦА — МАСШТАБ 1:1 (ACTUAL SIZE)', MARGIN, MARGIN + 6);

    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(102, 92, 82);
    doc.text(
      `Подушка-конверт ${Geo.fmtCm(W)} × ${Geo.fmtCm(H)} см  •  Натуральная величина из точной обводки  •  Версия ${versionStr}`,
      MARGIN,
      MARGIN + 11
    );

    // Яркая рамка-предупреждение о печати 100%
    const bannerY = MARGIN + 16;
    doc.setFillColor(252, 238, 233);
    doc.setDrawColor(184, 74, 39);
    doc.setLineWidth(0.45);
    doc.roundedRect(MARGIN, bannerY, contentW, 15, 2, 2, 'FD');

    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(152, 48, 22);
    doc.text('Печать 100% / Actual Size', PAGE_W / 2, bannerY + 6.2, { align: 'center' });
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(84, 48, 36);
    doc.text(
      'В настройках принтера отключите масштабирование («По размеру страницы»). После печати измерьте контрольный квадрат линейкой.',
      PAGE_W / 2,
      bannerY + 11.4,
      { align: 'center' }
    );

    // Контрольный квадрат ровно 50 × 50 мм (5 × 5 см)
    const sqSize = 50; // EXACT 50 mm = 5.0 cm
    const sqX = PAGE_W / 2 - sqSize / 2;
    const sqY = bannerY + 23;

    // Тонкая сетка 10 мм внутри контрольного квадрата
    doc.setDrawColor(225, 220, 212);
    doc.setLineWidth(0.15);
    setDash(doc, []);
    for (let k = 10; k < sqSize; k += 10) {
      doc.line(sqX + k, sqY, sqX + k, sqY + sqSize);
      doc.line(sqX, sqY + k, sqX + sqSize, sqY + k);
    }

    // Осевой крест внутри квадрата
    doc.setDrawColor(168, 160, 148);
    doc.setLineWidth(0.18);
    setDash(doc, [2, 1.5]);
    doc.line(sqX + sqSize / 2, sqY, sqX + sqSize / 2, sqY + sqSize);
    doc.line(sqX, sqY + sqSize / 2, sqX + sqSize, sqY + sqSize / 2);
    setDash(doc, []);

    // Внешний контур ровно 50 × 50 мм
    doc.setDrawColor(39, 34, 29);
    doc.setLineWidth(0.55);
    doc.rect(sqX, sqY, sqSize, sqSize);

    // Засечки 1 см на верхней и левой гранях квадрата
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(92, 84, 75);
    for (let k = 0; k <= 5; k++) {
      doc.line(sqX + k * 10, sqY - 1.5, sqX + k * 10, sqY);
      doc.text(String(k), sqX + k * 10, sqY - 2.2, { align: 'center' });
    }
    doc.text('см', sqX + sqSize + 2.2, sqY - 1.8);

    doc.setFillColor(255, 255, 255);
    doc.rect(sqX + 6.5, sqY + sqSize / 2 - 6.2, sqSize - 13, 15.2, 'F');
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(39, 34, 29);
    doc.text('Контрольный квадрат', sqX + sqSize / 2, sqY + sqSize / 2 - 2, { align: 'center' });
    doc.setFontSize(10.5);
    doc.text('5 × 5 см', sqX + sqSize / 2, sqY + sqSize / 2 + 3.2, { align: 'center' });
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(92, 84, 75);
    doc.text('(50 × 50 мм)', sqX + sqSize / 2, sqY + sqSize / 2 + 7.2, { align: 'center' });

    // Разделитель
    doc.setDrawColor(220, 213, 203);
    doc.setLineWidth(0.25);
    setDash(doc, [2, 2]);
    doc.line(MARGIN + 10, sqY + sqSize + 13, PAGE_W - MARGIN - 10, sqY + sqSize + 13);
    setDash(doc, []);

    // Шаблон сердца 1:1 (истинный размер в мм!)
    const { allSegs, stitchPts, widthMm, heightMm } = geo.heartMmCentered;
    const heartCx = PAGE_W / 2;
    // Вычисляем вертикальный центр с запасом для выносных линий и подписи снизу
    const maxSafeTop = sqY + sqSize + 28;
    const maxSafeBot = PAGE_H - MARGIN - 54;
    const heartCy = Math.max(maxSafeTop + heightMm / 2, (maxSafeTop + maxSafeBot) / 2 - 4);

    // Если сердце вдруг крупное (> 140 мм), всё равно оставляем строго 1:1, но сдвигаем в центр доступной области
    const tx = (x) => heartCx + x;
    const ty = (y) => heartCy + y;

    // Вертикальная ось симметрии
    doc.setDrawColor(46, 102, 146);
    doc.setLineWidth(0.2);
    setDash(doc, [3, 1.5, 0.5, 1.5]);
    doc.line(heartCx, heartCy - heightMm / 2 - 8, heartCx, heartCy + heightMm / 2 + 8);
    setDash(doc, []);

    // Внешний сплошной контур сердца 1:1 (без припусков)
    const heart1to1Segs = allSegs.map((s) => ({
      p0: { x: tx(s.p0.x), y: ty(s.p0.y) },
      c1: { x: tx(s.c1.x), y: ty(s.c1.y) },
      c2: { x: tx(s.c2.x), y: ty(s.c2.y) },
      p1: { x: tx(s.p1.x), y: ty(s.p1.y) }
    }));

    doc.setFillColor(253, 245, 245);
    doc.setDrawColor(28, 24, 21);
    doc.setLineWidth(0.6);
    drawBeziers(doc, heart1to1Segs, true, 'FD');

    // Внутренняя пунктирная линия ручного/декоративного шва (3 мм от края)
    doc.setDrawColor(168, 38, 46);
    doc.setLineWidth(0.32);
    setDash(doc, [1.8, 1.4]);
    drawPoly(
      doc,
      stitchPts.map((p) => ({ x: tx(p.x), y: ty(p.y) })),
      true,
      'S'
    );
    setDash(doc, []);

    // Выносные размерные линии 1:1 вокруг сердца
    const hLeft = heartCx - widthMm / 2;
    const hRight = heartCx + widthMm / 2;
    const hTop = heartCy - heightMm / 2;
    const hBot = heartCy + heightMm / 2;

    doc.setDrawColor(145, 138, 128);
    doc.setLineWidth(0.16);
    doc.line(hLeft, hTop, hLeft, hTop - 10);
    doc.line(hRight, hTop, hRight, hTop - 10);
    drawDimLine(
      doc,
      hLeft,
      hTop - 8,
      hRight,
      hTop - 8,
      `Ширина: ${Geo.fmtMm(widthMm)} мм (${Geo.fmtCm(widthMm / 10)} см)`,
      { bold: true, fontSize: 8.0 }
    );

    doc.setDrawColor(145, 138, 128);
    doc.setLineWidth(0.16);
    doc.line(hRight, hTop, hRight + 10, hTop);
    doc.line(hRight, hBot, hRight + 10, hBot);
    drawDimLine(
      doc,
      hRight + 8,
      hTop,
      hRight + 8,
      hBot,
      `${Geo.fmtMm(heightMm)} мм`,
      { bold: true, fontSize: 8.0 }
    );

    // Подпись внутри сердца (только если сердце достаточно крупное)
    if (widthMm >= 42 && heightMm >= 38) {
      doc.setFont('LiberationSans', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(39, 34, 29);
      doc.text('СЕРДЦЕ', heartCx, heartCy - 2.5, { align: 'center' });
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(125, 36, 40);
      doc.text('Без припусков (0 мм)', heartCx, heartCy + 2.2, { align: 'center' });
      doc.text(`шов: ${heartStitchMm.toFixed(0)} мм`, heartCx, heartCy + 6.4, { align: 'center' });
    }

    // Карточка с описанием детали под шаблоном
    const cardY = Math.max(hBot + 14, PAGE_H - MARGIN - 45);
    doc.setFillColor(248, 244, 238);
    doc.setDrawColor(215, 207, 196);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, cardY, contentW, 33, 2, 2, 'FD');

    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(39, 34, 29);
    doc.text('СЕРДЦЕ — ДЕКОРАТИВНАЯ НАКЛАДКА (МАСШТАБ 1:1)', MARGIN + 5, cardY + 7);

    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(58, 52, 46);
    doc.text(`Материал: жёсткий фетр 1–1,2 мм (бордовый / красный)`, MARGIN + 5, cardY + 13);
    doc.text(`Количество деталей: ${heartQtyLabel}`, MARGIN + 5, cardY + 18.2);
    doc.text(`Припуски: Без припусков (0 мм) — вырезать точно по сплошному внешнему контуру`, MARGIN + 5, cardY + 23.4);
    doc.text(
      `Линия декоративной строчки: пунктир на расстоянии ${heartStitchMm.toFixed(1).replace('.', ',')} мм от края  •  Габариты: ${Geo.fmtMm(widthMm)} × ${Geo.fmtMm(heightMm)} мм (${Geo.fmtCm(widthMm / 10)} × ${Geo.fmtCm(heightMm / 10)} см)`,
      MARGIN + 5,
      cardY + 28.6
    );

    // Подвал листа 2
    doc.setDrawColor(215, 207, 196);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, PAGE_H - MARGIN - 5.5, PAGE_W - MARGIN, PAGE_H - MARGIN - 5.5);
    doc.setFontSize(6.8);
    doc.setTextColor(122, 112, 100);
    doc.text('CraftyNook Home • Выкройка подушки-конверта с сердцем', MARGIN, PAGE_H - MARGIN - 1.5);
    doc.text(`Лист 2 из 2 — Шаблон сердца 1:1 (Actual Size)  •  ${versionStr}`, PAGE_W - MARGIN, PAGE_H - MARGIN - 1.5, {
      align: 'right'
    });

    return doc;
  }

  function exportPdf(state, geo) {
    const doc = buildPdfDoc(state, geo);
    const filename = `podushka-konvert-${Math.round(geo.W)}x${Math.round(geo.H)}cm-a4.pdf`;
    doc.save(filename);
    return filename;
  }

  global.EnvelopePDF = {
    buildPdfDoc,
    exportPdf
  };
})(window);
