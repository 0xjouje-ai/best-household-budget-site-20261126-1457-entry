// Charts: small hand-rolled SVG charts — no library, no images, no network.
// Every chart is a string of SVG the views drop into the page.
function donutChart(parts, size) {
  // parts: [{label, value, color}] — returns an SVG donut with a centre total.
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = 70, cx = 90, cy = 90, circ = 2 * Math.PI * r;
  let offset = 0;
  let rings = '';
  for (const p of parts) {
    const frac = p.value / total;
    if (frac <= 0) continue;
    const len = Math.max(frac * circ - 2, 0.5);
    rings += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + p.color +
      '" stroke-width="26" stroke-dasharray="' + len.toFixed(1) + ' ' + (circ - len).toFixed(1) +
      '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')" />';
    offset += frac * circ;
  }
  const pct = parts.length ? Math.round((parts[0].value / total) * 100) : 0;
  return '<svg viewBox="0 0 180 180" width="' + size + '" height="' + size + '" role="img" aria-label="Donat pengeluaran per kategori">' +
    rings +
    '<text x="90" y="84" text-anchor="middle" font-size="15" font-weight="700" fill="#1f2a24">' + rupiahShort(total) + '</text>' +
    '<text x="90" y="104" text-anchor="middle" font-size="11" fill="#6b7280">total belanja</text>' +
    '</svg>';
}

function barChart(rows, maxValue, height) {
  // rows: [{label, value, color}] — vertical bars with value labels on top.
  const w = 560, h = height || 220, padBottom = 34, padTop = 26;
  const bw = Math.min(46, (w - 20) / rows.length - 12);
  const gap = (w - 20 - bw * rows.length) / (rows.length + 1);
  let bars = '';
  rows.forEach((row, i) => {
    const bh = Math.max(2, ((row.value / maxValue) * (h - padBottom - padTop)));
    const x = 10 + gap + i * (bw + gap);
    const y = h - padBottom - bh;
    bars += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw + '" height="' + bh.toFixed(1) +
      '" rx="5" fill="' + row.color + '"><title>' + esc(row.label) + ': ' + rupiah(row.value) + '</title></rect>' +
      '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#1f2a24">' + rupiahShort(row.value) + '</text>' +
      '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" font-size="11" fill="#6b7280">' + esc(row.label) + '</text>';
  });
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="chart-svg" role="img" aria-label="Diagram batang">' + bars + '</svg>';
}

function weeklySpending() {
  // Buckets the month's expenses into 4 weeks (Nov 1-7, 8-14, 15-21, 22-30).
  const weeks = [
    { label: '1–7 Nov', value: 0, color: '#2e7d5b' },
    { label: '8–14 Nov', value: 0, color: '#3e6f8e' },
    { label: '15–21 Nov', value: 0, color: '#b8860b' },
    { label: '22–26 Nov', value: 0, color: '#c0563c' },
  ];
  for (const t of state.transactions) {
    if (t.kind !== 'expense') continue;
    const day = Number(t.date.slice(8, 10));
    const w = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
    weeks[w].value += t.amount;
  }
  return weeks;
}

function incomeVsSpending() {
  return [
    { label: 'Pemasukan', value: totalIncome(), color: '#2e7d5b' },
    { label: 'Pengeluaran', value: totalSpent(), color: '#c0563c' },
    { label: 'Sisa', value: Math.max(0, totalIncome() - totalSpent()), color: '#3e6f8e' },
  ];
}
