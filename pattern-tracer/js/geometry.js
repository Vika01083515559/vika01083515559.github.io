(function (global) {
  'use strict';

  const KAPPA = 0.5522847498307936;

  function dist(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return Math.hypot(dx, dy);
  }

  function reflectPointOverLine(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return { x: p.x, y: p.y };
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    return {
      x: 2 * projX - p.x,
      y: 2 * projY - p.y
    };
  }

  function projectPointOnLine(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return { x: p.x, y: p.y, dist: dist(p, a) };
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
    const proj = { x: a.x + t * dx, y: a.y + t * dy };
    return { x: proj.x, y: proj.y, dist: dist(p, proj) };
  }

  /**
   * Catmull-Rom -> массив кубических сегментов Безье:
   * [{ p0, c1, c2, p1 }, ...]
   */
  function catmullRomToBeziers(points, closed, tension) {
    if (!points || points.length < 2) return [];
    const t = typeof tension === 'number' ? tension : 0.5;
    const factor = (1 - t) / 3; // при t=0.5 -> 1/6 (классический Catmull-Rom)
    const segs = [];
    const n = points.length;

    if (closed) {
      for (let i = 0; i < n; i++) {
        const pPrev = points[(i - 1 + n) % n];
        const p0 = points[i];
        const p1 = points[(i + 1) % n];
        const pNext = points[(i + 2) % n];
        const c1 = p0.corner
          ? { x: p0.x + (p1.x - p0.x) / 3, y: p0.y + (p1.y - p0.y) / 3 }
          : { x: p0.x + (p1.x - pPrev.x) * factor, y: p0.y + (p1.y - pPrev.y) * factor };
        const c2 = p1.corner
          ? { x: p1.x - (p1.x - p0.x) / 3, y: p1.y - (p1.y - p0.y) / 3 }
          : { x: p1.x - (pNext.x - p0.x) * factor, y: p1.y - (pNext.y - p0.y) * factor };
        segs.push({ p0: { x: p0.x, y: p0.y }, c1, c2, p1: { x: p1.x, y: p1.y } });
      }
    } else {
      for (let i = 0; i < n - 1; i++) {
        const pPrev = i === 0 ? points[0] : points[i - 1];
        const p0 = points[i];
        const p1 = points[i + 1];
        const pNext = i + 2 < n ? points[i + 2] : points[n - 1];
        const c1 = p0.corner
          ? { x: p0.x + (p1.x - p0.x) / 3, y: p0.y + (p1.y - p0.y) / 3 }
          : { x: p0.x + (p1.x - pPrev.x) * factor, y: p0.y + (p1.y - pPrev.y) * factor };
        const c2 = p1.corner
          ? { x: p1.x - (p1.x - p0.x) / 3, y: p1.y - (p1.y - p0.y) / 3 }
          : { x: p1.x - (pNext.x - p0.x) * factor, y: p1.y - (pNext.y - p0.y) * factor };
        segs.push({ p0: { x: p0.x, y: p0.y }, c1, c2, p1: { x: p1.x, y: p1.y } });
      }
    }
    return segs;
  }

  function rotatePoint(x, y, cx, cy, angleRad) {
    if (!angleRad) return { x: cx + x, y: cy + y };
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    return {
      x: cx + x * cos - y * sin,
      y: cy + x * sin + y * cos
    };
  }

  /**
   * Готовая фигура "Овал / Круг" -> 4 кубических сегмента Безье
   */
  function ellipseToBeziers(shape) {
    const cx = shape.cx;
    const cy = shape.cy;
    const rx = Math.max(1, shape.rx);
    const ry = Math.max(1, shape.ry);
    const ang = ((shape.angle || 0) * Math.PI) / 180;
    const ox = rx * KAPPA;
    const oy = ry * KAPPA;

    const pts = [
      { p0: [0, -ry], c1: [ox, -ry], c2: [rx, -oy], p1: [rx, 0] },
      { p0: [rx, 0], c1: [rx, oy], c2: [ox, ry], p1: [0, ry] },
      { p0: [0, ry], c1: [-ox, ry], c2: [-rx, oy], p1: [-rx, 0] },
      { p0: [-rx, 0], c1: [-rx, -oy], c2: [-ox, -ry], p1: [0, -ry] }
    ];

    return pts.map(s => ({
      p0: rotatePoint(s.p0[0], s.p0[1], cx, cy, ang),
      c1: rotatePoint(s.c1[0], s.c1[1], cx, cy, ang),
      c2: rotatePoint(s.c2[0], s.c2[1], cx, cy, ang),
      p1: rotatePoint(s.p1[0], s.p1[1], cx, cy, ang)
    }));
  }

  /**
   * Готовая фигура "Скруглённый прямоугольник" -> 8 сегментов Безье
   */
  function roundRectToBeziers(shape) {
    const cx = shape.cx;
    const cy = shape.cy;
    const w = Math.max(4, shape.w);
    const h = Math.max(4, shape.h);
    const r = Math.max(0, Math.min(shape.r || 0, w / 2, h / 2));
    const ang = ((shape.angle || 0) * Math.PI) / 180;
    const hw = w / 2;
    const hh = h / 2;
    const k = r * KAPPA;

    const raw = [];
    function pushLine(x0, y0, x1, y1) {
      raw.push({
        p0: [x0, y0],
        c1: [x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3],
        c2: [x0 + (2 * (x1 - x0)) / 3, y0 + (2 * (y1 - y0)) / 3],
        p1: [x1, y1]
      });
    }

    // Верхняя сторона
    pushLine(-hw + r, -hh, hw - r, -hh);
    if (r > 0.1) {
      raw.push({ p0: [hw - r, -hh], c1: [hw - r + k, -hh], c2: [hw, -hh + r - k], p1: [hw, -hh + r] });
    }
    // Правая сторона
    pushLine(hw, -hh + r, hw, hh - r);
    if (r > 0.1) {
      raw.push({ p0: [hw, hh - r], c1: [hw, hh - r + k], c2: [hw - r + k, hh], p1: [hw - r, hh] });
    }
    // Нижняя сторона
    pushLine(hw - r, hh, -hw + r, hh);
    if (r > 0.1) {
      raw.push({ p0: [-hw + r, hh], c1: [-hw + r - k, hh], c2: [-hw, hh - r + k], p1: [-hw, hh - r] });
    }
    // Левая сторона
    pushLine(-hw, hh - r, -hw, -hh + r);
    if (r > 0.1) {
      raw.push({ p0: [-hw, -hh + r], c1: [-hw, -hh + r - k], c2: [-hw + r - k, -hh], p1: [-hw + r, -hh] });
    }

    return raw.map(s => ({
      p0: rotatePoint(s.p0[0], s.p0[1], cx, cy, ang),
      c1: rotatePoint(s.c1[0], s.c1[1], cx, cy, ang),
      c2: rotatePoint(s.c2[0], s.c2[1], cx, cy, ang),
      p1: rotatePoint(s.p1[0], s.p1[1], cx, cy, ang)
    }));
  }

  /**
   * Возвращает полный список точек для симметричной детали (½ -> полный контур)
   */
  function buildSymmetryPoints(halfPoints, axisA, axisB) {
    if (!halfPoints || halfPoints.length === 0) return [];
    if (!axisA || !axisB) return halfPoints.slice();

    const snapTol = 6; // если точка рядом с осью, считаем её лежащей на оси
    const left = halfPoints.map((p, idx) => {
      if (idx === 0 || idx === halfPoints.length - 1) {
        const proj = projectPointOnLine(p, axisA, axisB);
        if (proj.dist <= snapTol) {
          return { x: proj.x, y: proj.y, onAxis: true, corner: Boolean(p.corner) };
        }
      }
      return { x: p.x, y: p.y, onAxis: false, corner: Boolean(p.corner) };
    });

    const right = [];
    for (let i = left.length - 1; i >= 0; i--) {
      if (left[i].onAxis) continue;
      const ref = reflectPointOverLine(left[i], axisA, axisB);
      right.push({ x: ref.x, y: ref.y, corner: left[i].corner });
    }

    return left.map(p => ({ x: p.x, y: p.y, corner: p.corner })).concat(right);
  }

  /**
   * Главная функция получения кубических Безье-сегментов детали в координатах фото (px)
   */
  function getPartBeziersPx(part) {
    if (part.kind === 'ellipse') {
      return ellipseToBeziers(part.shape);
    }
    if (part.kind === 'roundrect') {
      return roundRectToBeziers(part.shape);
    }
    if (part.kind === 'symmetry') {
      const fullPts = buildSymmetryPoints(part.points, part.axisA, part.axisB);
      if (fullPts.length < 2) return [];
      return catmullRomToBeziers(fullPts, fullPts.length >= 3, 0.5);
    }
    // freehand
    const closed = part.closed !== false && part.points.length >= 3;
    return catmullRomToBeziers(part.points, closed, 0.5);
  }

  function beziersToSvgPath(segs, closed) {
    if (!segs || segs.length === 0) return '';
    let d = `M ${segs[0].p0.x.toFixed(2)} ${segs[0].p0.y.toFixed(2)}`;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      d += ` C ${s.c1.x.toFixed(2)} ${s.c1.y.toFixed(2)}, ${s.c2.x.toFixed(2)} ${s.c2.y.toFixed(2)}, ${s.p1.x.toFixed(2)} ${s.p1.y.toFixed(2)}`;
    }
    if (closed) d += ' Z';
    return d;
  }

  function evalCubic(s, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * s.p0.x + 3 * mt2 * t * s.c1.x + 3 * mt * t2 * s.c2.x + t2 * t * s.p1.x,
      y: mt2 * mt * s.p0.y + 3 * mt2 * t * s.c1.y + 3 * mt * t2 * s.c2.y + t2 * t * s.p1.y
    };
  }

  function sampleBeziers(segs, stepsPerSeg) {
    const steps = stepsPerSeg || 16;
    const pts = [];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const start = i === 0 ? 0 : 1;
      for (let k = start; k <= steps; k++) {
        pts.push(evalCubic(s, k / steps));
      }
    }
    return pts;
  }

  function signedArea(pts) {
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      area += a.x * b.y - b.x * a.y;
    }
    return area / 2;
  }

  /**
   * Внешний припуск на шов (offset > 0 наружу) для замкнутого набора сегментов Безье
   */
  function computeSeamAllowancePolygon(segs, offsetDist) {
    if (!segs || segs.length < 2 || !offsetDist || offsetDist <= 0) return [];
    const pts = sampleBeziers(segs, 18);
    if (pts.length < 3) return [];

    // Убираем дубликаты слишком близких точек
    const clean = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      if (dist(pts[i], clean[clean.length - 1]) > 0.25) {
        clean.push(pts[i]);
      }
    }
    if (clean.length > 2 && dist(clean[0], clean[clean.length - 1]) < 0.25) {
      clean.pop();
    }
    if (clean.length < 3) return [];

    // Если площадь > 0 (в экранных координатах Y вниз это по часовой стрелке),
    // то внешняя нормаль для ребра (dx, dy) — это (dy, -dx).
    const area = signedArea(clean);
    const sign = area >= 0 ? 1 : -1;
    const n = clean.length;
    const out = [];

    for (let i = 0; i < n; i++) {
      const prev = clean[(i - 1 + n) % n];
      const curr = clean[i];
      const next = clean[(i + 1) % n];

      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const l1 = Math.hypot(v1x, v1y) || 1;
      const n1x = (sign * v1y) / l1;
      const n1y = (-sign * v1x) / l1;

      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const n2x = (sign * v2y) / l2;
      const n2y = (-sign * v2x) / l2;

      let bx = n1x + n2x;
      let by = n1y + n2y;
      const bl = Math.hypot(bx, by);
      if (bl < 1e-4) {
        out.push({ x: curr.x + n1x * offsetDist, y: curr.y + n1y * offsetDist });
      } else {
        bx /= bl;
        by /= bl;
        const dot = Math.max(0.35, bx * n1x + by * n1y);
        const miterLen = Math.min(offsetDist / dot, offsetDist * 2.2);
        out.push({ x: curr.x + bx * miterLen, y: curr.y + by * miterLen });
      }
    }
    return out;
  }

  function polygonToSvgPath(pts, closed) {
    if (!pts || pts.length === 0) return '';
    let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}`;
    }
    if (closed) d += ' Z';
    return d;
  }

  function getBeziersBounds(segs) {
    const pts = sampleBeziers(segs, 12);
    if (pts.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0, cx: 0, cy: 0, w: 0, h: 0 };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      minX, minY, maxX, maxY,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      w: maxX - minX,
      h: maxY - minY
    };
  }

  function findClosestSegment(segs, pt, threshold) {
    let bestSeg = -1;
    let bestDist = threshold || 10;
    let bestPt = null;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      for (let k = 1; k < 20; k++) {
        const p = evalCubic(s, k / 20);
        const d = dist(p, pt);
        if (d < bestDist) {
          bestDist = d;
          bestSeg = i;
          bestPt = p;
        }
      }
    }
    return bestSeg >= 0 ? { segIndex: bestSeg, point: bestPt, dist: bestDist } : null;
  }

  function transformPoint(p, cx, cy, dx, dy, angleDeg) {
    const ang = ((angleDeg || 0) * Math.PI) / 180;
    const rx = p.x - cx;
    const ry = p.y - cy;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    return {
      x: cx + dx + rx * cos - ry * sin,
      y: cy + dy + rx * sin + ry * cos
    };
  }

  function transformBeziers(segs, cx, cy, dx, dy, angleDeg) {
    return segs.map(s => ({
      p0: transformPoint(s.p0, cx, cy, dx, dy, angleDeg),
      c1: transformPoint(s.c1, cx, cy, dx, dy, angleDeg),
      c2: transformPoint(s.c2, cx, cy, dx, dy, angleDeg),
      p1: transformPoint(s.p1, cx, cy, dx, dy, angleDeg)
    }));
  }

  function pointToSegmentDist(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-8) return dist(p, a);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function douglasPeucker(pts, tol) {
    if (pts.length <= 2) return pts.slice();
    let maxD = 0;
    let idx = 0;
    const first = pts[0];
    const last = pts[pts.length - 1];
    for (let i = 1; i < pts.length - 1; i++) {
      const d = pointToSegmentDist(pts[i], first, last);
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (maxD > tol) {
      const left = douglasPeucker(pts.slice(0, idx + 1), tol);
      const right = douglasPeucker(pts.slice(idx), tol);
      return left.slice(0, -1).concat(right);
    }
    return [first, last];
  }

  /**
   * Очищает сырой штрих от дрожания руки и оставляет аккуратные опорные точки для Catmull-Rom
   */
  function simplifyDrawnStroke(rawPts, tolerance, closed) {
    if (!rawPts || rawPts.length < 2) return rawPts ? rawPts.slice() : [];
    const tol = Math.max(1.5, tolerance || 4);

    // 1. Убираем слишком частые точки (< 2px)
    const filtered = [rawPts[0]];
    for (let i = 1; i < rawPts.length; i++) {
      if (dist(rawPts[i], filtered[filtered.length - 1]) >= Math.max(1.5, tol * 0.4)) {
        filtered.push(rawPts[i]);
      }
    }
    if (filtered.length < 3) return filtered;

    // 2. Мягкое сглаживание (скользящее среднее 1-2-1) для устранения мелкого дрожания
    const smoothed = filtered.map((p, i) => {
      if (!closed && (i === 0 || i === filtered.length - 1)) return p;
      const prev = filtered[(i - 1 + filtered.length) % filtered.length];
      const next = filtered[(i + 1) % filtered.length];
      return {
        x: (prev.x + 2 * p.x + next.x) / 4,
        y: (prev.y + 2 * p.y + next.y) / 4
      };
    });

    // 3. Упрощение Дугласа-Пекера
    let res = douglasPeucker(smoothed, tol);

    // Если контур замкнутый и последняя точка близко к первой — убираем дубль
    if (closed && res.length > 3 && dist(res[0], res[res.length - 1]) < tol * 2.5) {
      res.pop();
    }

    // 4. Автоопределение резких углов (поворот > ~63°)
    const rn = res.length;
    if (rn >= 3) {
      res = res.map((p, i) => {
        if (!closed && (i === 0 || i === rn - 1)) return { x: p.x, y: p.y, corner: true };
        const prev = res[(i - 1 + rn) % rn];
        const next = res[(i + 1) % rn];
        const v1x = p.x - prev.x;
        const v1y = p.y - prev.y;
        const v2x = next.x - p.x;
        const v2y = next.y - p.y;
        const l1 = Math.hypot(v1x, v1y);
        const l2 = Math.hypot(v2x, v2y);
        if (l1 > 1e-3 && l2 > 1e-3) {
          const cosA = (v1x * v2x + v1y * v2y) / (l1 * l2);
          if (cosA < 0.45) {
            return { x: p.x, y: p.y, corner: true };
          }
        }
        return { x: p.x, y: p.y, corner: false };
      });
    }
    return res;
  }

  global.PatternGeo = {
    dist,
    reflectPointOverLine,
    projectPointOnLine,
    catmullRomToBeziers,
    ellipseToBeziers,
    roundRectToBeziers,
    buildSymmetryPoints,
    getPartBeziersPx,
    beziersToSvgPath,
    sampleBeziers,
    computeSeamAllowancePolygon,
    polygonToSvgPath,
    getBeziersBounds,
    findClosestSegment,
    transformPoint,
    transformBeziers,
    simplifyDrawnStroke
  };
})(window);
