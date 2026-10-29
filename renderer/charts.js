// Dependency-free SVG chart kit: smooth lines, stacked bars, rings. All colours are CSS values.
const Charts = (() => {
  let tipEl = null;
  let gid = 0;
  const uidG = () => `cg${++gid}`;

  function tip(html, x, y) {
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.className = 'chart-tip';
      document.body.appendChild(tipEl);
    }
    if (html == null) { tipEl.style.display = 'none'; return; }
    tipEl.innerHTML = html;
    tipEl.style.display = 'block';
    const r = tipEl.getBoundingClientRect();
    let left = x + 16, top = y - r.height - 12;
    if (left + r.width > window.innerWidth - 10) left = x - r.width - 16;
    if (top < 56) top = y + 16;
    tipEl.style.left = left + 'px';
    tipEl.style.top = top + 'px';
  }

  function niceRange(min, max, ticks = 4) {
    if (!isFinite(min) || !isFinite(max)) return { min: 0, max: 1, step: 0.25 };
    if (min === max) { min -= 1; max += 1; }
    const raw = (max - min) / ticks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    return { min: Math.floor(min / step) * step, max: Math.ceil(max / step) * step, step };
  }

  // Monotone cubic (Fritsch–Carlson) path: smooth without overshooting the data.
  function smoothPath(pts) {
    const n = pts.length;
    if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : '';
    if (n === 2) return `M${pts[0][0]},${pts[0][1]}L${pts[1][0]},${pts[1][1]}`;
    const dx = [], dy = [], m = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
    m[0] = dy[0]; m[n - 1] = dy[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (dy[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / dy[i], b = m[i + 1] / dy[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * dy[i]; m[i + 1] = t * b * dy[i]; }
    }
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + m[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - m[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
    }
    return d;
  }

  const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  /**
   * Time-series chart.
   * opts: { height, series:[{ points:[{x,y}], color, width, type:'line'|'dots'|'bars', area, dashed, r, name }],
   *         hlines:[{ y, color, label }], yFmt, tipFmt(x, vals), minSpan, minY, maxY, emptyText, zeroBase }
   */
  function line(el, opts) {
    const W = Math.max(el.clientWidth, 280);
    const H = opts.height || 220;
    const pad = { l: 46, r: 14, t: 14, b: 28 };
    const all = opts.series.flatMap((s) => s.points);
    if (!all.length) {
      el.innerHTML = `<div class="empty" style="height:${H}px;justify-content:center;padding:0"><p>${opts.emptyText || 'No data yet'}</p></div>`;
      return;
    }
    let xMin = Math.min(...all.map((p) => p.x));
    let xMax = Math.max(...all.map((p) => p.x));
    if (opts.xMax) xMax = Math.max(xMax, opts.xMax);
    if (xMin === xMax) { xMin -= 86400000 * 3; xMax += 86400000 * 3; }
    const ys = [...all.map((p) => p.y), ...(opts.hlines || []).map((h) => h.y)];
    let yMin = opts.minY ?? Math.min(...ys);
    let yMax = opts.maxY ?? Math.max(...ys);
    if (opts.zeroBase) yMin = 0;
    if (opts.minSpan && yMax - yMin < opts.minSpan) { const mid = (yMax + yMin) / 2; yMin = mid - opts.minSpan / 2; yMax = mid + opts.minSpan / 2; }
    const yPad = (yMax - yMin) * 0.12;
    const yr = niceRange(opts.zeroBase ? 0 : yMin - yPad, yMax + yPad, H < 160 ? 2 : 4);
    const X = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
    const Y = (y) => pad.t + (1 - (y - yr.min) / (yr.max - yr.min)) * (H - pad.t - pad.b);
    const yFmt = opts.yFmt || ((v) => (Math.abs(v) >= 10000 ? Math.round(v / 1000) + 'k' : Math.round(v).toLocaleString()));

    let svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>`;
    const defs = [];
    let body = '';
    for (let v = yr.min; v <= yr.max + 1e-9; v += yr.step) {
      body += `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}"/>`;
      body += `<text x="${pad.l - 10}" y="${Y(v) + 4}" text-anchor="end">${yFmt(v)}</text>`;
    }
    const nX = Math.min(6, Math.max(2, Math.floor(W / 130)));
    for (let i = 0; i <= nX; i++) {
      const t = xMin + ((xMax - xMin) * i) / nX;
      body += `<text x="${X(t)}" y="${H - 7}" text-anchor="${i === 0 ? 'start' : i === nX ? 'end' : 'middle'}">${fmtDate(t)}</text>`;
    }
    const days = Math.max(1, (xMax - xMin) / 86400000);
    opts.series.forEach((s) => {
      if (!s.points.length) return;
      const pts = [...s.points].sort((a, b) => a.x - b.x);
      const type = s.type || 'line';
      if (type === 'bars') {
        const bw = Math.max(2, Math.min(16, ((W - pad.l - pad.r) / days) * 0.6));
        pts.forEach((p, i) => {
          const h = Math.max(0, Y(yr.min) - Y(p.y));
          body += `<rect class="bar-r" style="fill:${s.color};animation-delay:${Math.min(i * 12, 400)}ms" opacity="${s.opacity ?? 0.55}" x="${X(p.x) - bw / 2}" y="${Y(p.y)}" width="${bw}" height="${h}" rx="${Math.min(4, bw / 2)}"/>`;
        });
        return;
      }
      if (type === 'dots') {
        for (const p of pts) body += `<circle class="fade" cx="${X(p.x)}" cy="${Y(p.y)}" r="${s.r || 3}" style="fill:${s.fill || s.color};stroke:none" opacity="${s.fill ? 1 : 0.55}"/>`;
        return;
      }
      const xy = pts.map((p) => [X(p.x), Y(p.y)]);
      const d = s.straight ? xy.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join('') : smoothPath(xy);
      if (s.area) {
        const g = uidG();
        defs.push(`<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${s.color};stop-opacity:.16"/><stop offset="1" style="stop-color:${s.color};stop-opacity:0"/></linearGradient>`);
        body += `<path class="fade" d="${d}L${xy[xy.length - 1][0]},${H - pad.b}L${xy[0][0]},${H - pad.b}Z" fill="url(#${g})"/>`;
      }
      if (false && s.glow) {
        const f = uidG();
        defs.push(`<filter id="${f}" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>`);
        body += `<path class="fade" d="${d}" fill="none" style="stroke:${s.color}" stroke-width="${(s.width || 2.5) + 2}" opacity=".35" filter="url(#${f})"/>`;
      }
      body += `<path class="${s.dashed ? 'fade' : 'draw'}" pathLength="1" d="${d}" fill="none" style="stroke:${s.color}" stroke-width="${s.width || 2.5}" stroke-linejoin="round" stroke-linecap="round" ${s.dashed ? 'stroke-dasharray="0.012 0.012"' : ''}/>`;
      if (s.endDot) {
        const lp = xy[xy.length - 1];
        body += `<circle class="fade" cx="${lp[0]}" cy="${lp[1]}" r="3.5" style="fill:${s.color};stroke:var(--box)" stroke-width="1.5"/>`;
      }
    });
    for (const h of opts.hlines || []) {
      body += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(h.y)}" y2="${Y(h.y)}" style="stroke:${h.color || 'var(--text-2)'}" stroke-dasharray="5 5" stroke-width="1.4" opacity=".8"/>`;
      if (h.label) body += `<text x="${W - pad.r}" y="${Y(h.y) - 7}" text-anchor="end" style="fill:${h.color || 'var(--text-2)'};font-weight:650">${h.label}</text>`;
    }
    body += `<line class="hover-line" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" style="stroke:var(--sep);display:none" stroke-width="1"/>`;
    body += `<g class="hover-dots"></g>`;
    body += `<rect class="hover-zone" x="${pad.l}" y="${pad.t}" width="${W - pad.l - pad.r}" height="${H - pad.t - pad.b}" fill="transparent"/>`;
    svg += defs.join('') + '</defs>' + body + '</svg>';
    el.innerHTML = svg;

    if (opts.tipFmt) {
      const svgEl = el.querySelector('svg');
      const zone = el.querySelector('.hover-zone');
      const hl = el.querySelector('.hover-line');
      const hd = el.querySelector('.hover-dots');
      const xs = [...new Set(all.map((p) => p.x))].sort((a, b) => a - b);
      zone.addEventListener('mousemove', (e) => {
        const rect = svgEl.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width) * W;
        const tx = xMin + ((mx - pad.l) / (W - pad.l - pad.r)) * (xMax - xMin);
        let best = xs[0];
        for (const x of xs) if (Math.abs(x - tx) < Math.abs(best - tx)) best = x;
        hl.setAttribute('x1', X(best)); hl.setAttribute('x2', X(best)); hl.style.display = '';
        const vals = opts.series.map((s) => s.points.find((p) => p.x === best));
        hd.innerHTML = opts.series.map((s, i) => (vals[i] && (s.type || 'line') === 'line' ? `<circle cx="${X(best)}" cy="${Y(vals[i].y)}" r="4" style="fill:${s.color};stroke:var(--box)" stroke-width="2"/>` : '')).join('');
        tip(opts.tipFmt(best, vals), e.clientX, e.clientY);
      });
      zone.addEventListener('mouseleave', () => { hl.style.display = 'none'; hd.innerHTML = ''; tip(null); });
    }
  }

  /** Category bars, optionally stacked. opts: { height, target, bars:[{label, value, stack:[{value,color}], color, tip, dim, bold, onClick}] } */
  function bars(el, opts) {
    const W = Math.max(el.clientWidth, 260);
    const H = opts.height || 200;
    const pad = { l: 40, r: 8, t: 12, b: 28 };
    const maxV = Math.max(opts.target || 0, ...opts.bars.map((b) => b.value), 1);
    const yr = niceRange(0, maxV * 1.1, 3);
    const n = opts.bars.length;
    const slot = (W - pad.l - pad.r) / n;
    const bw = Math.min(opts.barWidth || 30, slot * 0.58);
    const Y = (v) => pad.t + (1 - v / yr.max) * (H - pad.t - pad.b);
    let svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    for (let v = 0; v <= yr.max + 1e-9; v += yr.step) {
      svg += `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}"/>`;
      svg += `<text x="${pad.l - 9}" y="${Y(v) + 4}" text-anchor="end">${v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : Math.round(v)}</text>`;
    }
    opts.bars.forEach((b, i) => {
      const cx = pad.l + slot * i + slot / 2;
      svg += `<rect data-i="${i}" class="bar-hit" x="${cx - slot / 2}" y="${pad.t}" width="${slot}" height="${H - pad.t - pad.b}" rx="6" fill="transparent"/>`;
      const segs = b.stack || [{ value: b.value, color: b.color }];
      let acc = 0;
      const clipId = uidG();
      const totalH = Math.max(0, Y(0) - Y(b.value));
      svg += `<defs><clipPath id="${clipId}"><rect x="${cx - bw / 2}" y="${Y(0) - totalH}" width="${bw}" height="${totalH}" rx="${Math.min(4, bw / 2)}"/></clipPath></defs>`;
      svg += `<g clip-path="url(#${clipId})" opacity="${b.dim ? 0.3 : 1}"><g class="bar-r" style="animation-delay:${i * 50}ms">`;
      for (const s of segs) {
        const y0 = Y(acc), y1 = Y(acc + s.value);
        svg += `<rect x="${cx - bw / 2}" y="${y1}" width="${bw}" height="${Math.max(0, y0 - y1)}" style="fill:${s.color}" pointer-events="none"/>`;
        acc += s.value;
      }
      svg += '</g></g>';
      svg += `<text x="${cx}" y="${H - 8}" text-anchor="middle" ${b.bold ? 'style="fill:var(--text);font-weight:700"' : ''}>${b.label}</text>`;
    });
    if (opts.target) {
      svg += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(opts.target)}" y2="${Y(opts.target)}" style="stroke:var(--text-2)" stroke-dasharray="5 5" stroke-width="1.4" opacity=".75" pointer-events="none"/>`;
    }
    svg += '</svg>';
    el.innerHTML = svg;
    el.querySelectorAll('.bar-hit').forEach((r) => {
      const b = opts.bars[+r.dataset.i];
      r.addEventListener('mouseenter', () => r.setAttribute('fill', 'var(--hover)'));
      r.addEventListener('mousemove', (e) => b.tip && tip(b.tip, e.clientX, e.clientY));
      r.addEventListener('mouseleave', () => { r.setAttribute('fill', 'transparent'); tip(null); });
      if (b.onClick) { r.style.cursor = 'pointer'; r.addEventListener('click', () => { tip(null); b.onClick(); }); }
    });
  }

  /** Progress ring. colors: a CSS colour or [from, to] for a gradient. */
  function ring(value, target, colors, size = 108, stroke = 10, centerHtml = '', extraClass = '') {
    const r = (size - stroke) / 2;
    const C = 2 * Math.PI * r;
    const pct = target > 0 ? Math.min(value / target, 1) : 0;
    const over = target > 0 && value > target * 1.0001;
    const g = uidG();
    const grad = Array.isArray(colors);
    const strokeCss = grad ? `url(#${g})` : colors;
    const glowColor = grad ? colors[1] : colors;
    return `<div class="ring ${extraClass}" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}">
        ${grad ? `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:${colors[0]}"/><stop offset="1" style="stop-color:${colors[1]}"/></linearGradient></defs>` : ''}
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:${grad ? 'var(--track)' : `color-mix(in srgb, ${colors} 20%, transparent)`}" stroke-width="${stroke}"/>
        ${pct > 0 ? `<circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:${strokeCss};--C:${C}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C * pct} ${C}"/>` : ''}
        ${over ? `<circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:var(--danger);--C:${C}" stroke-width="${Math.max(3, stroke / 2.6)}" stroke-linecap="round" stroke-dasharray="${C * Math.min((value - target) / target, 1)} ${C}"/>` : ''}
      </svg>
      <div class="ring-center">${centerHtml}</div>
    </div>`;
  }

  /** Small donut of P/F/C calorie split. */
  function donut(parts, size = 120, stroke = 14, centerHtml = '') {
    const r = (size - stroke) / 2;
    const C = 2 * Math.PI * r;
    const tot = parts.reduce((s, p) => s + p.value, 0);
    let off = 0;
    let arcs = '';
    if (tot > 0) {
      const gap = parts.filter((p) => p.value > 0).length > 1 ? Math.max(1, stroke / 4) : 0;
      for (const p of parts) {
        if (!p.value) continue;
        const len = (p.value / tot) * C;
        arcs += `<circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:${p.color};--C:${C}" stroke-width="${stroke}" stroke-dasharray="${Math.max(0.01, len - gap)} ${C}" stroke-dashoffset="${-off}"/>`;
        off += len;
      }
    }
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle class="glyph-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:var(--track)" stroke-width="${stroke}"/>${arcs}</svg><div class="ring-center">${centerHtml}</div></div>`;
  }

  /** Concentric activity-style rings. items: [{ value, target, color }] outermost first. */
  function rings(items, size = 180, stroke = 16, gap = 3) {
    let svg = '';
    items.forEach((it, i) => {
      const r = size / 2 - stroke / 2 - i * (stroke + gap);
      if (r <= stroke / 2) return;
      const C = 2 * Math.PI * r;
      const p = it.target > 0 ? it.value / it.target : 0;
      const c = size / 2;
      svg += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:color-mix(in srgb, ${it.color} 20%, transparent)" stroke-width="${stroke}"/>`;
      if (p > 0) {
        svg += `<circle class="arc" cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:${it.color};--C:${C}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C * Math.min(p, 1)} ${C}"/>`;
        // past 100%: lap the ring and mark the overflow end
        if (p > 1) svg += `<circle class="arc" cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:color-mix(in srgb, ${it.color} 75%, #000);--C:${C}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C * Math.min(p - 1, 0.98)} ${C}"/>`;
      }
    });
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}">${svg}</svg></div>`;
  }

  return { line, bars, ring, rings, donut, tip };
})();
