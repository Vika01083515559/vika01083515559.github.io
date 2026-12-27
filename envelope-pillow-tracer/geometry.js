(function (global) {
  'use strict';

  function clonePt(p) {
    return { x: p.x, y: p.y };
  }

  function dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function fmtCm(val) {
    return (Math.round(val * 10) / 10).toFixed(1).replace('.', ',');
  }

  function fmtMm(val) {
    return String(Math.round(val));
  }

  /**
   * Билинейная интерполяция из (u, v) ∈ [0,1]×[0,1] в координаты фото (px)
   */
  function uvToPx(u, v, outer) {
    const { tl, tr, br, bl } = outer;
    const x =
      (1 - u) * (1 - v) * tl.x +
      u * (1 - v) * tr.x +
      u * v * br.x +
      (1 - u) * v * bl.x;
    const y =
      (1 - u) * (1 - v) * tl.y +
      u * (1 - v) * tr.y +
      u * v * br.y +
      (1 - u) * v * bl.y;
    return { x, y };
  }

  /**
   * Обратное билинейное отображение (px -> (u, v)) методом Ньютона
   * для выпрямления перспективы калибровочной рамки в ортогональную сетку.
   */
  function pxToUv(pt, outer) {
    const { tl, tr, br, bl } = outer;
    let u = 0.5;
    let v = 0.5;

    for (let iter = 0; iter < 16; iter++) {
      const p = uvToPx(u, v, outer);
      const rx = p.x - pt.x;
      const ry = p.y - pt.y;
      if (Math.abs(rx) < 1e-6 && Math.abs(ry) < 1e-6) break;

      const dxdU = (1 - v) * (tr.x - tl.x) + v * (br.x - bl.x);
      const dydU = (1 - v) * (tr.y - tl.y) + v * (br.y - bl.y);
      const dxdV = (1 - u) * (bl.x - tl.x) + u * (br.x - tr.x);
      const dydV = (1 - u) * (bl.y - tl.y) + u * (br.y - tr.y);

      const det = dxdU * dydV - dxdV * dydU;
      if (Math.abs(det) < 1e-9) break;

      const du = (rx * dydV - ry * dxdV) / det;
      const dv = (dxdU * ry - dydU * rx) / det;
      u -= du;
      v -= dv;
    }

    return { u, v };
  }

  function pxToCm(pt, outer, widthCm, heightCm) {
    const { u, v } = pxToUv(pt, outer);
    return { x: u * widthCm, y: v * heightCm };
  }

  function cmToPx(ptCm, outer, widthCm, heightCm) {
    return uvToPx(ptCm.x / widthCm, ptCm.y / heightCm, outer);
  }

  function mirrorX(pt, cx) {
    return { x: 2 * cx - pt.x, y: pt.y };
  }

  /**
   * Возвращает два кубических сегмента Безье правой половины сердца (от cleft до tip)
   * в заданной системе координат (px или cm).
   */
  function getHeartHalfSegments(heartPts, axisX, sideMode) {
    const mapPt = (p) => {
      if (sideMode === 'left') {
        return mirrorX(p, axisX);
      }
      return clonePt(p);
    };
    const cleft = { x: axisX, y: heartPts.cleft.y };
    const tip = { x: axisX, y: heartPts.tip.y };
    const c1 = mapPt(heartPts.c1);
    const c2 = mapPt(heartPts.c2);
    const side = mapPt(heartPts.side);
    const c3 = mapPt(heartPts.c3);
    const c4 = mapPt(heartPts.c4);

    // Если редактируют левую половину, после зеркалирования x станет >= axisX
    return [
      { p0: cleft, c1, c2, p1: side },
      { p0: side, c1: c3, c2: c4, p1: tip }
    ];
  }

  function mirrorSegmentsAcrossAxis(segs, axisX) {
    const mirrored = [];
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      mirrored.push({
        p0: mirrorX(s.p1, axisX),
        c1: mirrorX(s.c2, axisX),
        c2: mirrorX(s.c1, axisX),
        p1: mirrorX(s.p0, axisX)
      });
    }
    return mirrored;
  }

  function evalCubic(s, t) {
    const mt = 1 - t;
    const x =
      mt * mt * mt * s.p0.x +
      3 * mt * mt * t * s.c1.x +
      3 * mt * t * t * s.c2.x +
      t * t * t * s.p1.x;
    const y =
      mt * mt * mt * s.p0.y +
      3 * mt * mt * t * s.c1.y +
      3 * mt * t * t * s.c2.y +
      t * t * t * s.p1.y;
    return { x, y };
  }

  function evalCubicDeriv(s, t) {
    const mt = 1 - t;
    const x =
      3 * mt * mt * (s.c1.x - s.p0.x) +
      6 * mt * t * (s.c2.x - s.c1.x) +
      3 * t * t * (s.p1.x - s.c2.x);
    const y =
      3 * mt * mt * (s.c1.y - s.p0.y) +
      6 * mt * t * (s.c2.y - s.c1.y) +
      3 * t * t * (s.p1.y - s.c2.y);
    return { x, y };
  }

  function sampleSegments(segs, samplesPerSeg) {
    const n = samplesPerSeg || 36;
    const pts = [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const start = i === 0 ? 0 : 1;
      for (let j = start; j <= n; j++) {
        pts.push(evalCubic(s, j / n));
      }
    }
    return pts;
  }

  function segmentsToSvgPath(segs, closed) {
    if (!segs.length) return '';
    let d = `M ${segs[0].p0.x.toFixed(2)} ${segs[0].p0.y.toFixed(2)}`;
    for (const s of segs) {
      d += ` C ${s.c1.x.toFixed(2)} ${s.c1.y.toFixed(2)}, ${s.c2.x.toFixed(2)} ${s.c2.y.toFixed(2)}, ${s.p1.x.toFixed(2)} ${s.p1.y.toFixed(2)}`;
    }
    if (closed) d += ' Z';
    return d;
  }

  function polyToSvgPath(pts, closed) {
    if (!pts.length) return '';
    let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}`;
    }
    if (closed) d += ' Z';
    return d;
  }

  /**
   * Вычисляет внутренний параллельный офсет для замкнутого/незамкнутого контура.
   * d > 0 смещает внутрь (считая, что нормаль выбирается в сторону centroid).
   */
  function lineIntersection(p1, p2, p3, p4) {
    const dx1 = p2.x - p1.x;
    const dy1 = p2.y - p1.y;
    const dx2 = p4.x - p3.x;
    const dy2 = p4.y - p3.y;
    const denom = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(denom) < 1e-9) return null;
    const t = ((p3.x - p1.x) * dy2 - (p3.y - p1.y) * dx2) / denom;
    return { x: p1.x + t * dx1, y: p1.y + t * dy1 };
  }

  /**
   * Внутренняя параллельная линия (строчка) для полилинии,
   * где sideSign определяет направление смещения относительно направления каждого отрезка.
   * Ориентируется автоматически по контрольной точке insideRef.
   */
  function offsetPolylineToward(pts, offsetDist, insideRef) {
    if (pts.length < 2 || offsetDist <= 0) return pts.map(clonePt);

    const shiftedLines = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = dist(a, b);
      if (len < 1e-6) continue;
      const dx = (b.x - a.x) / len;
      const dy = (b.y - a.y) / len;
      // Левая нормаль (-dy, dx)
      let nx = -dy;
      let ny = dx;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      // Выбираем нормаль, направленную к insideRef
      if ((insideRef.x - mx) * nx + (insideRef.y - my) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      shiftedLines.push({
        a: { x: a.x + nx * offsetDist, y: a.y + ny * offsetDist },
        b: { x: b.x + nx * offsetDist, y: b.y + ny * offsetDist },
        nx,
        ny
      });
    }
    if (!shiftedLines.length) return [];

    const out = [shiftedLines[0].a];
    for (let i = 0; i < shiftedLines.length - 1; i++) {
      const l1 = shiftedLines[i];
      const l2 = shiftedLines[i + 1];
      const hit = lineIntersection(l1.a, l1.b, l2.a, l2.b);
      if (hit && dist(hit, l1.b) < offsetDist * 4) {
        out.push(hit);
      } else {
        out.push({ x: (l1.b.x + l2.a.x) / 2, y: (l1.b.y + l2.a.y) / 2 });
      }
    }
    out.push(shiftedLines[shiftedLines.length - 1].b);
    return out;
  }

  /**
   * Находит точку пересечения двух прямых (a-b) и (c-d), ограничивая t в [0,1].
   */
  function intersectSegments(a, b, c, d) {
    const hit = lineIntersection(a, b, c, d);
    return hit;
  }

  /**
   * Вычисляет внутреннюю пунктирную линию ручного шва для сердца на отступ offsetDist.
   * Строится для правой половины (x >= axisX) с защитой от петель в выемке и кончике,
   * затем точно отзеркаливается относительно axisX.
   */
  function computeHeartStitchPolyline(rightSegs, axisX, offsetDist) {
    const sampleCount = 48;
    const raw = [];
    // Подбираем знак нормали, чтобы смещение шло внутрь (к центру сердца)
    const testPts = sampleSegments(rightSegs, 20);
    let cy = 0;
    for (const p of testPts) cy += p.y;
    cy /= Math.max(1, testPts.length);

    for (let i = 0; i < rightSegs.length; i++) {
      const s = rightSegs[i];
      const start = i === 0 ? 0 : 1;
      for (let j = start; j <= sampleCount; j++) {
        const t = j / sampleCount;
        const p = evalCubic(s, t);
        const d = evalCubicDeriv(s, t);
        const len = Math.hypot(d.x, d.y);
        if (len < 1e-6) continue;
        // Для обхода по часовой стрелке от cleft (сверху) вправо и вниз к tip:
        // касательная (dx, dy) -> правая (внутренняя) нормаль = (-dy, dx)
        let nx = -d.y / len;
        let ny = d.x / len;
        // Проверяем на первой/серединной точке, чтобы нормаль смотрела к центру (axisX, cy)
        const refX = axisX;
        if ((refX - p.x) * nx + (cy - p.y) * ny < 0) {
          // У самой выемки вектор к центру может быть направлен вниз, поэтому используем
          // ориентацию контура по часовой стрелке: внутренняя нормаль (-dy, dx) для y-вниз SVG
        }
        raw.push({
          ox: p.x,
          oy: p.y,
          x: p.x + nx * offsetDist,
          y: p.y + ny * offsetDist
        });
      }
    }

    // Проверим ориентацию (по площади знакового полигона полной правой+левой)
    if (raw.length > 4) {
      const fullTest = raw.concat(
        raw.slice(0, -1).reverse().map((p) => ({ x: 2 * axisX - p.x, y: p.y }))
      );
      const origSample = sampleSegments(rightSegs, 20);
      const origFull = origSample.concat(
        origSample.slice(0, -1).reverse().map((p) => ({ x: 2 * axisX - p.x, y: p.y }))
      );
      const polyArea = (arr) => {
        let a = 0;
        for (let i = 0; i < arr.length; i++) {
          const p1 = arr[i];
          const p2 = arr[(i + 1) % arr.length];
          a += p1.x * p2.y - p2.x * p1.y;
        }
        return Math.abs(a) * 0.5;
      };
      if (polyArea(fullTest) > polyArea(origFull)) {
        // Инвертируем направление офсета
        for (const p of raw) {
          p.x = 2 * p.ox - p.x;
          p.y = 2 * p.oy - p.y;
        }
      }
    }

    // Вырезаем фрагменты, которые ушли за ось симметрии (x < axisX), и вычисляем
    // точные пересечения с осью симметрии x = axisX вверху (выемка) и внизу (уголок).
    const trimmed = [];
    for (let i = 0; i < raw.length - 1; i++) {
      const a = raw[i];
      const b = raw[i + 1];
      const aIn = a.x >= axisX;
      const bIn = b.x >= axisX;
      if (!aIn && bIn) {
        const f = (axisX - a.x) / (b.x - a.x);
        trimmed.push({ x: axisX, y: a.y + f * (b.y - a.y) });
        trimmed.push({ x: b.x, y: b.y });
      } else if (aIn && bIn) {
        if (trimmed.length === 0) trimmed.push({ x: a.x, y: a.y });
        trimmed.push({ x: b.x, y: b.y });
      } else if (aIn && !bIn) {
        const f = (axisX - a.x) / (b.x - a.x);
        trimmed.push({ x: axisX, y: a.y + f * (b.y - a.y) });
      }
    }

    if (trimmed.length < 3) {
      // Безопасный фоллбэк: пропорциональное сжатие к центру сердца
      const pts = sampleSegments(rightSegs, 32);
      const b = getPointsBounds(pts.concat(pts.map((p) => mirrorX(p, axisX))));
      const sx = Math.max(0.5, (b.width - 2 * offsetDist) / Math.max(1e-3, b.width));
      const sy = Math.max(0.5, (b.height - 2 * offsetDist) / Math.max(1e-3, b.height));
      const fallbackRight = pts.map((p) => ({
        x: axisX + (p.x - axisX) * sx,
        y: b.cy + (p.y - b.cy) * sy
      }));
      const fallbackLeft = fallbackRight
        .slice(0, -1)
        .reverse()
        .map((p) => mirrorX(p, axisX));
      return fallbackRight.concat(fallbackLeft);
    }

    // Убираем возможные микро-петли в начале и конце (оставляем только точки,
    // которые не ближе к оси, чем следует, и внутри оригинального контура).
    const rightClean = removeTinySelfIntersections(trimmed);
    // Убедимся, что первая и последняя точка лежат строго на оси симметрии
    rightClean[0].x = axisX;
    rightClean[rightClean.length - 1].x = axisX;

    const leftClean = rightClean
      .slice(0, -1)
      .reverse()
      .map((p) => mirrorX(p, axisX));
    return rightClean.concat(leftClean);
  }

  function removeTinySelfIntersections(pts) {
    const out = [clonePt(pts[0])];
    for (let i = 1; i < pts.length; i++) {
      const prev = out[out.length - 1];
      if (dist(prev, pts[i]) > 1e-4) {
        out.push(clonePt(pts[i]));
      }
    }
    return out;
  }

  function getPointsBounds(pts) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2
    };
  }

  /**
   * Полный ортогональный пересчёт всех узлов, размеров и таблицы раскроя из state.
   */
  function computeGeometry(state) {
    const W = Math.max(10, Number(state.widthCm) || 40);
    const H = Math.max(10, Number(state.heightCm) || 30);
    const seamLinenCm = Math.max(0, Number(state.seamLinenCm ?? 1.0));
    const stitchMm = clamp(Number(state.stitchMm ?? 6.5), 2, 15);
    const heartStitchMm = clamp(Number(state.heartStitchMm ?? 3.0), 1, 8);
    const overlapCm = clamp(Number(state.overlapCm ?? 14.0), 8, 20);
    const hemCm = 2.5; // двойная подгибка открытого края запаха
    const stitchCm = stitchMm / 10;
    const heartStitchCm = heartStitchMm / 10;

    const { outer, topFlap, bottomFlap, heart } = state.points;
    const axisXPhoto = (outer.tl.x + outer.tr.x + outer.bl.x + outer.br.x) / 4;

    // Переводим все ключевые точки в ортогональную систему (0..W, 0..H) см
    const topLCmRaw = pxToCm(topFlap.left, outer, W, H);
    const topRCmRaw = pxToCm(topFlap.right, outer, W, H);
    const apexCmRaw = pxToCm(topFlap.apex, outer, W, H);

    const botLCmRaw = pxToCm(bottomFlap.left, outer, W, H);
    const botRCmRaw = pxToCm(bottomFlap.right, outer, W, H);
    const underLCmRaw = pxToCm(bottomFlap.underLeft, outer, W, H);
    const underRCmRaw = pxToCm(bottomFlap.underRight, outer, W, H);

    const sym = Boolean(state.symmetry);

    const topSideHLeft = clamp(topLCmRaw.y, 0.2, H * 0.6);
    const topSideHRight = clamp(topRCmRaw.y, 0.2, H * 0.6);
    const topSideHY = sym ? (topSideHLeft + topSideHRight) / 2 : topSideHLeft;

    const topSideHL = sym ? topSideHY : topSideHLeft;
    const topSideHR = sym ? topSideHY : topSideHRight;

    const apexCm = {
      x: sym ? W / 2 : clamp(apexCmRaw.x, W * 0.1, W * 0.9),
      y: clamp(apexCmRaw.y, Math.max(topSideHL, topSideHR) + 1, H - 0.5)
    };

    const topL = { x: 0, y: topSideHL };
    const topR = { x: W, y: topSideHR };

    // Нижний клапан
    const botSideYLeft = clamp(botLCmRaw.y, topSideHL + 1, H);
    const botSideYRight = clamp(botRCmRaw.y, topSideHR + 1, H);
    const botSideYAvg = (botSideYLeft + botSideYRight) / 2;
    const botL = { x: 0, y: sym ? botSideYAvg : botSideYLeft };
    const botR = { x: W, y: sym ? botSideYAvg : botSideYRight };
    const botSideHL = H - botL.y;
    const botSideHR = H - botR.y;

    // Точки ухода нижних диагоналей под верхний клапан (проекция на диагональ верхнего клапана)
    const projectOntoSeg = (p, a, b) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      if (l2 < 1e-9) return clonePt(a);
      const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0.05, 0.95);
      return { x: a.x + t * dx, y: a.y + t * dy };
    };

    let underL = projectOntoSeg(underLCmRaw, topL, apexCm);
    let underR = projectOntoSeg(underRCmRaw, topR, apexCm);
    if (sym) {
      const avgY = (underL.y + underR.y) / 2;
      const t = clamp((avgY - topL.y) / Math.max(1e-6, apexCm.y - topL.y), 0.1, 0.9);
      underL = { x: topL.x + t * (apexCm.x - topL.x), y: topL.y + t * (apexCm.y - topL.y) };
      underR = { x: W - underL.x, y: underL.y };
    }

    // Длины сторон и диагоналей (см)
    const topDiagFullL = dist(topL, apexCm);
    const topDiagFullR = dist(topR, apexCm);
    const topDiagVisibleL = dist(topL, underL);
    const topDiagVisibleR = dist(topR, underR);
    const botDiagL = dist(botL, underL);
    const botDiagR = dist(botR, underR);
    const underSpanCm = dist(underL, underR);
    const sideSectionHL = botL.y - topL.y;
    const sideSectionHR = botR.y - topR.y;
    const apexToBottomCm = H - apexCm.y;

    // Продолжение нижней диагонали до центральной оси (для справочного расчёта
    // полного треугольника нижнего клапана при раскрое)
    const botVirtualApexHit = lineIntersection(botL, underL, { x: W / 2, y: 0 }, { x: W / 2, y: H });
    const botVirtualApexY = botVirtualApexHit ? clamp(botVirtualApexHit.y, 0, H) : underL.y;
    const botPanelHeightCm = H - botVirtualApexY;

    // Сердце в ортогональных см (строго симметричное относительно W / 2)
    const cxCm = W / 2;
    const cleftCmRaw = pxToCm(heart.cleft, outer, W, H);
    const tipCmRaw = pxToCm(heart.tip, outer, W, H);
    const c1Raw = pxToCm(heart.c1, outer, W, H);
    const c2Raw = pxToCm(heart.c2, outer, W, H);
    const sideRaw = pxToCm(heart.side, outer, W, H);
    const c3Raw = pxToCm(heart.c3, outer, W, H);
    const c4Raw = pxToCm(heart.c4, outer, W, H);

    // Приводим контрольные точки правой половины к x >= cxCm независимо от стороны редактирования
    const heartCenterRawX = cleftCmRaw.x;
    const toRightHalf = (p) => {
      const dx = Math.abs(p.x - heartCenterRawX);
      return { x: cxCm + dx, y: p.y };
    };

    const heartCmPts = {
      cleft: { x: cxCm, y: cleftCmRaw.y },
      c1: toRightHalf(c1Raw),
      c2: toRightHalf(c2Raw),
      side: toRightHalf(sideRaw),
      c3: toRightHalf(c3Raw),
      c4: toRightHalf(c4Raw),
      tip: { x: cxCm, y: tipCmRaw.y }
    };

    const heartRightCmSegs = getHeartHalfSegments(heartCmPts, cxCm, 'right');
    const heartLeftCmSegs = mirrorSegmentsAcrossAxis(heartRightCmSegs, cxCm);
    const heartAllCmSegs = heartRightCmSegs.concat(heartLeftCmSegs);
    const heartSampleCm = sampleSegments(heartAllCmSegs, 36);
    const heartBoundsCm = getPointsBounds(heartSampleCm);

    // Центрированные сегменты сердца в мм (для листа 1:1)
    const mmScale = 10;
    const heartRightMmCentered = heartRightCmSegs.map((s) => ({
      p0: { x: (s.p0.x - cxCm) * mmScale, y: (s.p0.y - heartBoundsCm.cy) * mmScale },
      c1: { x: (s.c1.x - cxCm) * mmScale, y: (s.c1.y - heartBoundsCm.cy) * mmScale },
      c2: { x: (s.c2.x - cxCm) * mmScale, y: (s.c2.y - heartBoundsCm.cy) * mmScale },
      p1: { x: (s.p1.x - cxCm) * mmScale, y: (s.p1.y - heartBoundsCm.cy) * mmScale }
    }));
    const heartLeftMmCentered = mirrorSegmentsAcrossAxis(heartRightMmCentered, 0);
    const heartAllMmCentered = heartRightMmCentered.concat(heartLeftMmCentered);
    const heartStitchMmCentered = computeHeartStitchPolyline(
      heartRightMmCentered,
      0,
      heartStitchMm
    );

    // Пунктир ручного шва сердца в см (для техчертежа)
    const heartStitchCmPts = computeHeartStitchPolyline(heartRightCmSegs, cxCm, heartStitchCm);

    // Пунктирная декоративная строчка клапанов в см (внутри контура на stitchCm)
    const topFlapPolyCm = [{ x: 0, y: 0 }, { x: W, y: 0 }, topR, apexCm, topL];
    const topFlapStitchCm = offsetPolylineToward(
      [topL, apexCm, topR],
      stitchCm,
      { x: W / 2, y: 0 }
    );
    const topFlapSideStitchL = offsetPolylineToward(
      [{ x: 0, y: 0 }, topL],
      stitchCm,
      { x: W / 2, y: topL.y / 2 }
    );
    const topFlapSideStitchR = offsetPolylineToward(
      [{ x: W, y: 0 }, topR],
      stitchCm,
      { x: W / 2, y: topR.y / 2 }
    );

    // Полноценный замкнутый путь отстрочки верхнего клапана вдоль видимых кромок (левая верт., диагонали, правая верт.)
    const topFlapVisibleStitchCm = offsetPolylineToward(
      [{ x: 0, y: 0 }, topL, apexCm, topR, { x: W, y: 0 }],
      stitchCm,
      { x: W / 2, y: Math.min(topL.y, topR.y) * 0.5 }
    );

    const botFlapStitchLCm = offsetPolylineToward(
      [botL, underL],
      stitchCm,
      { x: W * 0.25, y: H }
    );
    const botFlapStitchRCm = offsetPolylineToward(
      [botR, underR],
      stitchCm,
      { x: W * 0.75, y: H }
    );

    // Декоративная строчка в пикселях фото (переводим через cmToPx для идеальной перспективы)
    const topFlapStitchPx = topFlapVisibleStitchCm.map((p) => cmToPx(p, outer, W, H));
    const botFlapStitchLPx = botFlapStitchLCm.map((p) => cmToPx(p, outer, W, H));
    const botFlapStitchRPx = botFlapStitchRCm.map((p) => cmToPx(p, outer, W, H));

    // Офсет сердца в пикселях фото
    const heartPxAxisX = heart.cleft.x;
    const avgPxPerCm =
      ((dist(outer.tl, outer.tr) + dist(outer.bl, outer.br)) / 2 / W +
        (dist(outer.tl, outer.bl) + dist(outer.tr, outer.br)) / 2 / H) /
      2;
    const heartRightPxSegs = getHeartHalfSegments(
      heart,
      heartPxAxisX,
      state.heartEditSide || 'right'
    );
    const heartLeftPxSegs = mirrorSegmentsAcrossAxis(heartRightPxSegs, heartPxAxisX);
    const heartAllPxSegs = heartRightPxSegs.concat(heartLeftPxSegs);
    const heartStitchPxPts = computeHeartStitchPolyline(
      heartRightPxSegs,
      heartPxAxisX,
      (heartStitchMm / 10) * avgPxPerCm
    );

    // Боковые секции (полигоны между верхним и нижним клапанами)
    const leftSidePolyCm = [topL, underL, botL];
    const rightSidePolyCm = [topR, underR, botR];

    // Таблица раскроя (в см)
    const cutList = [
      {
        part: 'Передняя основа (база под клапаны)',
        material: 'Лён / хлопок',
        qty: '1 дет.',
        netSize: `${fmtCm(W)} × ${fmtCm(H)}`,
        allowance: `${fmtCm(seamLinenCm)} см со всех сторон`,
        cutSize: `${fmtCm(W + 2 * seamLinenCm)} × ${fmtCm(H + 2 * seamLinenCm)}`
      },
      {
        part: 'Верхний клапан (пятиугольник, со сгибом или 2 слоя)',
        material: 'Лён + дублерин',
        qty: '2 дет. (или 1 со сгибом)',
        netSize: `${fmtCm(W)} × ${fmtCm(apexCm.y)}`,
        allowance: `${fmtCm(seamLinenCm)} см по всем срезам`,
        cutSize: `${fmtCm(W + 2 * seamLinenCm)} × ${fmtCm(apexCm.y + 2 * seamLinenCm)}`
      },
      {
        part: 'Нижний клапан (перекрывающий боковые углы)',
        material: 'Лён + дублерин',
        qty: '1–2 дет.',
        netSize: `${fmtCm(W)} × ${fmtCm(botPanelHeightCm)} (до оси)`,
        allowance: `${fmtCm(seamLinenCm)} см по всем срезам`,
        cutSize: `${fmtCm(W + 2 * seamLinenCm)} × ${fmtCm(botPanelHeightCm + 2 * seamLinenCm)}`
      },
      {
        part: 'Видимые боковые секции (треугольники L и R)',
        material: 'Лён (видимые части основы)',
        qty: 'входят в основу',
        netSize: `боковая ${fmtCm((sideSectionHL + sideSectionHR) / 2)} × глубина ${fmtCm(underL.x)}`,
        allowance: `припуск ${fmtCm(seamLinenCm)} см (уже учтён в основе)`,
        cutSize: 'по детали основы'
      },
      {
        part: 'Сердце (декор, шаблон 1:1 на листе 2)',
        material: 'Жёсткий фетр 1–1,2 мм',
        qty: '×1 (или ×2 объёмн.)',
        netSize: `${fmtMm(heartBoundsCm.width * 10)} × ${fmtMm(heartBoundsCm.height * 10)} мм`,
        allowance: '0 мм (без припусков)',
        cutSize: `${fmtCm(heartBoundsCm.width)} × ${fmtCm(heartBoundsCm.height)}`
      },
      {
        part: 'Спинка — вариант А (цельная на молнии / потайном шве)',
        material: 'Лён / хлопок',
        qty: '1 дет.',
        netSize: `${fmtCm(W)} × ${fmtCm(H)}`,
        allowance: `${fmtCm(seamLinenCm)} см со всех сторон`,
        cutSize: `${fmtCm(W + 2 * seamLinenCm)} × ${fmtCm(H + 2 * seamLinenCm)}`
      },
      {
        part: `Спинка — вариант Б (наволочка с запахом ${fmtCm(overlapCm)} см)`,
        material: 'Лён / хлопок',
        qty: '2 дет.',
        netSize: `${fmtCm(W / 2 + overlapCm / 2)} × ${fmtCm(H)}`,
        allowance: `1,0 см по 3 внешн. срезам + ${fmtCm(hemCm)} см двойн. подгибка края запаха`,
        cutSize: `${fmtCm(W / 2 + overlapCm / 2 + hemCm + seamLinenCm)} × ${fmtCm(H + 2 * seamLinenCm)}`
      }
    ];

    return {
      W,
      H,
      seamLinenCm,
      stitchMm,
      stitchCm,
      heartStitchMm,
      heartStitchCm,
      overlapCm,
      hemCm,
      axisXPhoto,
      // Ортогональная геометрия (см)
      cm: {
        topL,
        topR,
        apex: apexCm,
        botL,
        botR,
        underL,
        underR,
        topFlapPoly: topFlapPolyCm,
        topFlapStitch: topFlapVisibleStitchCm,
        topFlapSideStitchL,
        topFlapSideStitchR,
        botFlapStitchL: botFlapStitchLCm,
        botFlapStitchR: botFlapStitchRCm,
        leftSidePoly: leftSidePolyCm,
        rightSidePoly: rightSidePolyCm,
        botVirtualApexY,
        heartRightSegs: heartRightCmSegs,
        heartLeftSegs: heartLeftCmSegs,
        heartAllSegs: heartAllCmSegs,
        heartStitchPts: heartStitchCmPts,
        heartBounds: heartBoundsCm,
        cx: cxCm
      },
      // Геометрия в координатах фото (px)
      px: {
        topFlapStitch: topFlapStitchPx,
        botFlapStitchL: botFlapStitchLPx,
        botFlapStitchR: botFlapStitchRPx,
        heartRightSegs: heartRightPxSegs,
        heartLeftSegs: heartLeftPxSegs,
        heartAllSegs: heartAllPxSegs,
        heartStitchPts: heartStitchPxPts
      },
      // Центрированное сердце в мм (для PDF 1:1)
      heartMmCentered: {
        allSegs: heartAllMmCentered,
        rightSegs: heartRightMmCentered,
        stitchPts: heartStitchMmCentered,
        widthMm: heartBoundsCm.width * 10,
        heightMm: heartBoundsCm.height * 10
      },
      // Расчёты размеров
      dims: {
        widthTopCm: W,
        widthBottomCm: W,
        heightLeftCm: H,
        heightRightCm: H,
        topSideHL,
        topSideHR,
        botSideHL,
        botSideHR,
        topApexDepthCm: apexCm.y,
        apexToBottomCm,
        topDiagFullL,
        topDiagFullR,
        topDiagVisibleL,
        topDiagVisibleR,
        botDiagL,
        botDiagR,
        underSpanCm,
        underYCm: (underL.y + underR.y) / 2,
        sideSectionHL,
        sideSectionHR,
        botPanelHeightCm,
        heartWidthCm: heartBoundsCm.width,
        heartHeightCm: heartBoundsCm.height,
        heartWidthMm: heartBoundsCm.width * 10,
        heartHeightMm: heartBoundsCm.height * 10,
        heartTopOffsetCm: heartBoundsCm.minY,
        heartBottomOffsetCm: H - heartBoundsCm.maxY,
        heartCleftToApexCm: apexCm.y - heartCmPts.cleft.y
      },
      cutList
    };
  }

  global.EnvelopeGeo = {
    clonePt,
    dist,
    clamp,
    fmtCm,
    fmtMm,
    uvToPx,
    pxToUv,
    pxToCm,
    cmToPx,
    mirrorX,
    getHeartHalfSegments,
    mirrorSegmentsAcrossAxis,
    sampleSegments,
    segmentsToSvgPath,
    polyToSvgPath,
    offsetPolylineToward,
    computeHeartStitchPolyline,
    getPointsBounds,
    computeGeometry
  };
})(window);
