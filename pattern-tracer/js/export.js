(function (global) {
  'use strict';

  const Geo = global.PatternGeo;

  function pxToMmBeziers(segs, mmPerPx) {
    return segs.map(s => ({
      p0: { x: s.p0.x * mmPerPx, y: s.p0.y * mmPerPx },
      c1: { x: s.c1.x * mmPerPx, y: s.c1.y * mmPerPx },
      c2: { x: s.c2.x * mmPerPx, y: s.c2.y * mmPerPx },
      p1: { x: s.p1.x * mmPerPx, y: s.p1.y * mmPerPx }
    }));
  }

  /**
   * Вычисляет геометрию детали в миллиметрах для листа A4
   */
  function getPartA4Geometry(part, mmPerPx) {
    const segsPx = Geo.getPartBeziersPx(part);
    if (!segsPx.length) return null;

    const segsMmOrig = pxToMmBeziers(segsPx, mmPerPx);
    const boundsOrig = Geo.getBeziersBounds(segsMmOrig);

    const targetCx = typeof part.a4X === 'number' ? part.a4X : 105;
    const targetCy = typeof part.a4Y === 'number' ? part.a4Y : 140;
    const angle = part.a4Angle || 0;
    const dx = targetCx - boundsOrig.cx;
    const dy = targetCy - boundsOrig.cy;

    const segsA4 = Geo.transformBeziers(segsMmOrig, boundsOrig.cx, boundsOrig.cy, dx, dy, angle);
    const boundsA4 = Geo.getBeziersBounds(segsA4);

    // Внутренняя разметка (пунктир)
    const markingsA4 = (part.markings || []).map(m => {
      if (!m.points || m.points.length < 2) return [];
      const mSegsPx = Geo.catmullRomToBeziers(m.points, false, 0.5);
      const mSegsMm = pxToMmBeziers(mSegsPx, mmPerPx);
      return Geo.transformBeziers(mSegsMm, boundsOrig.cx, boundsOrig.cy, dx, dy, angle);
    }).filter(s => s.length > 0);

    // Припуск на шов (мм)
    let seamPolyA4 = [];
    if (part.seamMm && part.seamMm > 0 && part.closed !== false) {
      seamPolyA4 = Geo.computeSeamAllowancePolygon(segsA4, part.seamMm);
    }

    const labelPos = {
      x: targetCx + (part.labelDx || 0),
      y: targetCy + (part.labelDy || 0)
    };

    return {
      part,
      segsA4,
      segsMmOrig,
      boundsA4,
      boundsOrig,
      markingsA4,
      seamPolyA4,
      center: { x: targetCx, y: targetCy },
      labelPos
    };
  }

  /**
   * Рисует массив сегментов Безье в jsPDF векторными командами
   */
  function drawBeziersPdf(doc, segs, closed) {
    if (!segs || !segs.length) return;
    doc.moveTo(segs[0].p0.x, segs[0].p0.y);
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      doc.curveTo(s.c1.x, s.c1.y, s.c2.x, s.c2.y, s.p1.x, s.p1.y);
    }
    if (closed) {
      doc.close();
    }
    doc.stroke();
  }

  function drawPolygonPdf(doc, pts, closed) {
    if (!pts || pts.length < 2) return;
    doc.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      doc.lineTo(pts[i].x, pts[i].y);
    }
    if (closed) doc.close();
    doc.stroke();
  }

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

  /**
   * Вычисляет данные для мини-схемы сборки в углу листа (в координатах фото)
   */
  function buildMiniAssemblyData(visibleParts, mmPerPx, box) {
    const origItems = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (const part of visibleParts) {
      const segsPx = Geo.getPartBeziersPx(part);
      if (!segsPx.length) continue;
      const segsMm = pxToMmBeziers(segsPx, mmPerPx);
      const b = Geo.getBeziersBounds(segsMm);
      if (b.minX < minX) minX = b.minX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.maxY > maxY) maxY = b.maxY;

      const markings = (part.markings || []).map(m => {
        if (!m.points || m.points.length < 2) return [];
        return pxToMmBeziers(Geo.catmullRomToBeziers(m.points, false, 0.5), mmPerPx);
      }).filter(s => s.length > 0);

      origItems.push({ part, segsMm, markings });
    }

    if (!origItems.length || !isFinite(minX)) return null;

    const pad = 4;
    const innerW = box.w - pad * 2;
    const innerH = box.h - pad * 2 - 5; // место под заголовок схемы
    const srcW = Math.max(1, maxX - minX);
    const srcH = Math.max(1, maxY - minY);
    const scale = Math.min(innerW / srcW, innerH / srcH);
    const offsetX = box.x + pad + (innerW - srcW * scale) / 2 - minX * scale;
    const offsetY = box.y + pad + 5 + (innerH - srcH * scale) / 2 - minY * scale;

    function mapSegs(segs) {
      return segs.map(s => ({
        p0: { x: s.p0.x * scale + offsetX, y: s.p0.y * scale + offsetY },
        c1: { x: s.c1.x * scale + offsetX, y: s.c1.y * scale + offsetY },
        c2: { x: s.c2.x * scale + offsetX, y: s.c2.y * scale + offsetY },
        p1: { x: s.p1.x * scale + offsetX, y: s.p1.y * scale + offsetY }
      }));
    }

    return {
      box,
      items: origItems.map(it => ({
        part: it.part,
        segs: mapSegs(it.segsMm),
        markings: it.markings.map(mapSegs)
      }))
    };
  }

  function exportPDF(state) {
    if (!global.jspdf || !global.jspdf.jsPDF) {
      throw new Error('Библиотека jsPDF не загружена.');
    }
    const { jsPDF } = global.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    registerCyrillicFonts(doc);

    const visibleParts = state.parts.filter(p => p.visible !== false);

    // 1. Заголовок сверху
    doc.setTextColor(35, 30, 26);
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(14);
    doc.text(state.sheet.title || 'Выкройка 1:1', 12, 14);

    doc.setDrawColor(210, 200, 188);
    doc.setLineWidth(0.3);
    doc.line(12, 17.5, 198, 17.5);

    // 2. Контрольный квадрат 50 x 50 мм
    const sqX = state.sheet.testSquareX || 12;
    const sqY = state.sheet.testSquareY || 22;
    doc.setDrawColor(40, 40, 40);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([], 0);
    doc.rect(sqX, sqY, 50, 50);

    // Перекрестие в центре квадрата для визуальной точности
    doc.setDrawColor(175, 175, 175);
    doc.setLineWidth(0.2);
    doc.line(sqX + 25, sqY + 3, sqX + 25, sqY + 10);
    doc.line(sqX + 25, sqY + 40, sqX + 25, sqY + 47);
    doc.line(sqX + 3, sqY + 25, sqX + 10, sqY + 25);
    doc.line(sqX + 40, sqY + 25, sqX + 47, sqY + 25);

    doc.setTextColor(40, 40, 40);
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(8.5);
    doc.text('5 × 5 см', sqX + 25, sqY + 23, { align: 'center' });
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(7.5);
    doc.text('Test square 100%', sqX + 25, sqY + 28, { align: 'center' });
    doc.text('50 × 50 мм', sqX + 25, sqY + 33, { align: 'center' });

    // 3. Мини-схема сборки
    if (state.sheet.showMiniAssembly !== false) {
      const miniBox = {
        x: state.sheet.miniX || 152,
        y: state.sheet.miniY || 22,
        w: 46,
        h: 46
      };
      const mini = buildMiniAssemblyData(visibleParts, state.mmPerPx, miniBox);
      doc.setDrawColor(180, 170, 158);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([], 0);
      doc.rect(miniBox.x, miniBox.y, miniBox.w, miniBox.h);

      doc.setFont('LiberationSans', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(90, 80, 72);
      doc.text('Схема сборки', miniBox.x + 2.5, miniBox.y + 4.5);

      if (mini) {
        for (const item of mini.items) {
          doc.setDrawColor(45, 40, 36);
          doc.setLineWidth(0.28);
          doc.setLineDashPattern([], 0);
          drawBeziersPdf(doc, item.segs, item.part.closed !== false);

          if (item.markings.length) {
            doc.setDrawColor(120, 110, 100);
            doc.setLineWidth(0.2);
            doc.setLineDashPattern([1, 1], 0);
            for (const mSegs of item.markings) {
              drawBeziersPdf(doc, mSegs, false);
            }
          }
        }
      }
      doc.setLineDashPattern([], 0);
    }

    // 4. Детали выкройки (строго 1:1 в мм)
    for (const part of visibleParts) {
      const g = getPartA4Geometry(part, state.mmPerPx);
      if (!g) continue;

      // Припуск на шов (пунктир)
      if (g.seamPolyA4.length >= 3) {
        doc.setDrawColor(110, 110, 110);
        doc.setLineWidth(0.28);
        doc.setLineDashPattern([2, 1.5], 0);
        drawPolygonPdf(doc, g.seamPolyA4, true);
      }

      // Основной контур детали (сплошной вектор Безье)
      doc.setDrawColor(25, 25, 25);
      doc.setLineWidth(0.45);
      doc.setLineDashPattern([], 0);
      drawBeziersPdf(doc, g.segsA4, part.closed !== false);

      // Внутренняя разметка (пунктир)
      if (g.markingsA4.length) {
        doc.setDrawColor(95, 95, 95);
        doc.setLineWidth(0.3);
        doc.setLineDashPattern([1.8, 1.4], 0);
        for (const mSegs of g.markingsA4) {
          drawBeziersPdf(doc, mSegs, false);
        }
      }

      // Подпись детали
      doc.setLineDashPattern([], 0);
      doc.setTextColor(30, 30, 30);
      doc.setFont('LiberationSans', 'bold');
      doc.setFontSize(8.5);
      const nameText = part.name || 'Деталь';
      doc.text(nameText, g.labelPos.x, g.labelPos.y - 1.5, { align: 'center' });

      if (part.subtitle) {
        doc.setFont('LiberationSans', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(90, 82, 74);
        doc.text(part.subtitle, g.labelPos.x, g.labelPos.y + 2.5, { align: 'center' });
      }
      if (part.seamMm && part.seamMm > 0) {
        doc.setFont('LiberationSans', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(120, 110, 100);
        doc.text(`+ припуск ${part.seamMm} мм`, g.labelPos.x, g.labelPos.y + 6, { align: 'center' });
      }
    }

    // 5. Нижняя строка
    doc.setDrawColor(210, 200, 188);
    doc.setLineWidth(0.3);
    doc.setLineDashPattern([], 0);
    doc.line(12, 285, 198, 285);
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(95, 86, 78);
    doc.text(
      'CraftyNook Home • vika01083515559.github.io • Печать 100% (Реальный размер)',
      105,
      290,
      { align: 'center' }
    );

    const safeName = (state.sheet.title || 'pattern-1-1')
      .replace(/[\\/:*?"<>|]/g, '')
      .trim()
      .slice(0, 50) || 'pattern';
    doc.save(`${safeName}.pdf`);
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function exportSVG(state) {
    const visibleParts = state.parts.filter(p => p.visible !== false);
    const sqX = state.sheet.testSquareX || 12;
    const sqY = state.sheet.testSquareY || 22;

    let body = '';
    body += `  <text x="12" y="14" font-family="Arial, sans-serif" font-size="5" font-weight="bold" fill="#231e1a">${escapeXml(state.sheet.title)}</text>\n`;
    body += `  <line x1="12" y1="17.5" x2="198" y2="17.5" stroke="#d2c8bc" stroke-width="0.3"/>\n`;

    // Контрольный квадрат 50x50 мм
    body += `  <g id="test-square">\n`;
    body += `    <rect x="${sqX}" y="${sqY}" width="50" height="50" fill="none" stroke="#282828" stroke-width="0.4"/>\n`;
    body += `    <text x="${sqX + 25}" y="${sqY + 23}" text-anchor="middle" font-family="Arial, sans-serif" font-size="3.2" font-weight="bold" fill="#282828">5 × 5 см</text>\n`;
    body += `    <text x="${sqX + 25}" y="${sqY + 28}" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.6" fill="#282828">Test square 100%</text>\n`;
    body += `    <text x="${sqX + 25}" y="${sqY + 33}" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.6" fill="#282828">50 × 50 мм</text>\n`;
    body += `  </g>\n`;

    // Мини-схема сборки
    if (state.sheet.showMiniAssembly !== false) {
      const miniBox = { x: state.sheet.miniX || 152, y: state.sheet.miniY || 22, w: 46, h: 46 };
      const mini = buildMiniAssemblyData(visibleParts, state.mmPerPx, miniBox);
      body += `  <g id="mini-assembly">\n`;
      body += `    <rect x="${miniBox.x}" y="${miniBox.y}" width="${miniBox.w}" height="${miniBox.h}" fill="none" stroke="#b4aa9e" stroke-width="0.3"/>\n`;
      body += `    <text x="${miniBox.x + 2.5}" y="${miniBox.y + 4.5}" font-family="Arial, sans-serif" font-size="2.5" font-weight="bold" fill="#5a5048">Схема сборки</text>\n`;
      if (mini) {
        for (const item of mini.items) {
          body += `    <path d="${Geo.beziersToSvgPath(item.segs, item.part.closed !== false)}" fill="none" stroke="#2d2824" stroke-width="0.28"/>\n`;
          for (const mSegs of item.markings) {
            body += `    <path d="${Geo.beziersToSvgPath(mSegs, false)}" fill="none" stroke="#786e64" stroke-width="0.2" stroke-dasharray="1 1"/>\n`;
          }
        }
      }
      body += `  </g>\n`;
    }

    // Детали
    for (const part of visibleParts) {
      const g = getPartA4Geometry(part, state.mmPerPx);
      if (!g) continue;
      body += `  <g id="part-${escapeXml(part.id)}">\n`;
      if (g.seamPolyA4.length >= 3) {
        body += `    <path d="${Geo.polygonToSvgPath(g.seamPolyA4, true)}" fill="none" stroke="#6e6e6e" stroke-width="0.28" stroke-dasharray="2 1.5"/>\n`;
      }
      body += `    <path d="${Geo.beziersToSvgPath(g.segsA4, part.closed !== false)}" fill="none" stroke="#191919" stroke-width="0.45"/>\n`;
      for (const mSegs of g.markingsA4) {
        body += `    <path d="${Geo.beziersToSvgPath(mSegs, false)}" fill="none" stroke="#5f5f5f" stroke-width="0.3" stroke-dasharray="1.8 1.4"/>\n`;
      }
      body += `    <text x="${g.labelPos.x.toFixed(2)}" y="${(g.labelPos.y - 1.5).toFixed(2)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="3.1" font-weight="bold" fill="#1e1e1e">${escapeXml(part.name)}</text>\n`;
      if (part.subtitle) {
        body += `    <text x="${g.labelPos.x.toFixed(2)}" y="${(g.labelPos.y + 2.5).toFixed(2)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.6" fill="#5a524a">${escapeXml(part.subtitle)}</text>\n`;
      }
      body += `  </g>\n`;
    }

    body += `  <line x1="12" y1="285" x2="198" y2="285" stroke="#d2c8bc" stroke-width="0.3"/>\n`;
    body += `  <text x="105" y="290" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.8" fill="#5f564e">CraftyNook Home • vika01083515559.github.io • Печать 100% (Реальный размер)</text>\n`;

    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">\n${body}</svg>\n`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, 'pattern-1-1.svg');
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

  global.PatternExport = {
    getPartA4Geometry,
    buildMiniAssemblyData,
    exportPDF,
    exportSVG,
    triggerDownload
  };
})(window);
