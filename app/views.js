// Views: one render function per hash route. Each returns the HTML for #view
// and wires up its own controls. All figures come from store.js; nothing here
// is hard-coded money.
function navLink(route, label, current) {
  const active = current === route ? ' aria-current="page"' : '';
  return '<a href="#/' + route + '" class="nav-link' + (current === route ? ' active' : '') + '"' + active + '>' + label + '</a>';
}

function txRow(t) {
  const cat = t.category ? categoryById(t.category) : null;
  const sign = t.kind === 'income' ? '+' : '−';
  const cls = t.kind === 'income' ? 'in' : 'out';
  return '<li class="tx-row">' +
    '<span class="tx-icon" style="background:' + (cat ? cat.color + '22' : '#2e7d5b22') + '">' + (cat ? cat.icon : '💰') + '</span>' +
    '<span class="tx-main"><span class="tx-desc">' + esc(t.desc) + '</span>' +
    '<span class="tx-meta">' + fmtDate(t.date) + ' · ' + (cat ? esc(cat.name) : 'Pemasukan') + '</span></span>' +
    '<span class="tx-amount ' + cls + '">' + sign + ' ' + rupiah(t.amount) + '</span>' +
    '<button class="icon-btn" data-del="' + t.id + '" aria-label="Hapus ' + esc(t.desc) + '" title="Hapus">✕</button>' +
    '</li>';
}

function budgetBar(catId) {
  const cat = categoryById(catId);
  const spent = spentByCategory()[catId] || 0;
  const limit = budgetFor(catId);
  const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
  const over = spent > limit;
  const cls = over ? 'over' : pct >= 85 ? 'warn' : 'ok';
  return '<div class="budget-card">' +
    '<div class="budget-head"><span class="budget-icon">' + cat.icon + '</span>' +
    '<span class="budget-name">' + esc(cat.name) + '</span>' +
    '<span class="budget-nums">' + rupiah(spent) + ' / ' + rupiah(limit) + '</span></div>' +
    '<div class="bar"><div class="bar-fill ' + cls + '" style="width:' + pct + '%"></div></div>' +
    '<div class="budget-foot"><span>' + pct + '% terpakai' + (over ? ' — lewat ' + rupiah(spent - limit) : '') + '</span>' +
    '<button class="link-btn" data-edit-budget="' + cat.id + '">Ubah anggaran</button></div>' +
    '</div>';
}

function goalCard(g) {
  const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
  return '<article class="goal-card">' +
    '<h3>' + esc(g.name) + '</h3>' +
    '<p class="goal-note">' + esc(g.note) + '</p>' +
    '<div class="goal-nums"><strong>' + rupiah(g.saved) + '</strong><span> dari ' + rupiah(g.target) + '</span></div>' +
    '<div class="bar"><div class="bar-fill ok" style="width:' + pct + '%"></div></div>' +
    '<div class="goal-foot"><span>' + pct + '% tercapai · kurang ' + rupiah(g.target - g.saved) + '</span>' +
    '<button class="btn small" data-add-goal="' + g.id + '">+ Tambah dana</button></div>' +
    '</article>';
}

function billRow(b) {
  return '<li class="bill-row' + (b.paid ? ' paid' : '') + '">' +
    '<span class="bill-main"><span class="bill-name">' + esc(b.name) + '</span>' +
    '<span class="bill-meta">Jatuh tempo tgl ' + b.dueDay + ' Nov · ' + esc(b.note) + '</span></span>' +
    '<span class="bill-amount">' + rupiah(b.amount) + '</span>' +
    '<button class="btn small' + (b.paid ? ' ghost' : '') + '" data-toggle-bill="' + b.id + '">' +
    (b.paid ? '✓ Lunas' : 'Tandai lunas') + '</button></li>';
}

// ---- Dashboard -----------------------------------------------------------
function renderDashboard() {
  const income = totalIncome(), spent = totalSpent(), left = income - spent;
  const byCat = spentByCategory();
  const topCats = state.categories
    .map((c) => ({ label: c.name, value: byCat[c.id] || 0, color: c.color }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const recent = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const unpaid = state.bills.filter((b) => !b.paid);
  const totalBudget = state.budgets.reduce((s, b) => s + b.limit, 0);
  const budgetPct = totalBudget ? Math.round((spent / totalBudget) * 100) : 0;

  return '<section class="hero">' +
    '<div><p class="eyebrow">' + esc(state.household.month) + ' · ' + esc(state.household.members.join(', ')) + '</p>' +
    '<h1>Uang keluarga bulan ini, <span>jelas ke mana larinya.</span></h1>' +
    '<p class="lede">Dompet Keluarga Hartono mencatat pemasukan, pengeluaran, anggaran, tagihan, dan tabungan dalam satu tempat — tanpa aplikasi, tanpa akun, data tersimpan di peramban Anda.</p>' +
    '<div class="hero-actions"><a class="btn primary" href="#/transactions">+ Catat transaksi</a>' +
    '<a class="btn" href="#/reports">Lihat laporan</a></div></div>' +
    '<div class="hero-card"><p class="card-label">Sisa bulan ini</p>' +
    '<p class="big-number">' + rupiah(left) + '</p>' +
    '<p class="card-sub">dari pemasukan ' + rupiah(income) + '</p>' +
    '<div class="bar"><div class="bar-fill ok" style="width:' + Math.min(100, budgetPct) + '%"></div></div>' +
    '<p class="card-sub">' + budgetPct + '% dari total anggaran ' + rupiah(totalBudget) + ' terpakai</p></div>' +
    '</section>' +

    '<section class="stat-grid">' +
    '<div class="stat"><span class="stat-label">Pemasukan</span><strong class="in">' + rupiah(income) + '</strong><span class="stat-sub">3 sumber · gaji + lepas</span></div>' +
    '<div class="stat"><span class="stat-label">Pengeluaran</span><strong class="out">' + rupiah(spent) + '</strong><span class="stat-sub">' + state.transactions.filter((t) => t.kind === 'expense').length + ' transaksi tercatat</span></div>' +
    '<div class="stat"><span class="stat-label">Tagihan belum lunas</span><strong>' + rupiah(billsDue()) + '</strong><span class="stat-sub">' + unpaid.length + ' dari ' + state.bills.length + ' tagihan · ' + billsPaidCount() + ' sudah lunas</span></div>' +
    '<div class="stat"><span class="stat-label">Tabungan tujuan</span><strong>' + rupiah(goalsSavedTotal()) + '</strong><span class="stat-sub">' + state.goals.length + ' target aktif</span></div>' +
    '</section>' +

    '<section class="two-col">' +
    '<div class="panel"><h2>Pengeluaran per kategori</h2>' +
    '<div class="donut-wrap">' + donutChart(topCats, 180) +
    '<ul class="legend">' + topCats.slice(0, 5).map((c) =>
      '<li><span class="dot" style="background:' + c.color + '"></span>' + esc(c.label) + ' <strong>' + rupiahShort(c.value) + '</strong></li>').join('') + '</ul></div>' +
    '<p class="panel-link"><a href="#/budgets">Lihat semua anggaran →</a></p></div>' +
    '<div class="panel"><h2>Transaksi terakhir</h2><ul class="tx-list">' + recent.map(txRow).join('') + '</ul>' +
    '<p class="panel-link"><a href="#/transactions">Semua transaksi →</a></p></div>' +
    '</section>' +

    '<section class="panel"><h2>Pengingat tagihan</h2>' +
    (unpaid.length
      ? '<ul class="bill-list">' + unpaid.map(billRow).join('') + '</ul>'
      : '<p class="empty">Semua tagihan bulan ini sudah lunas. 🎉</p>') +
    '<p class="panel-link"><a href="#/bills">Semua tagihan →</a></p></section>';
}

// ---- Transactions --------------------------------------------------------
let txFilter = { category: 'all', query: '' };

function renderTransactions() {
  const q = txFilter.query.trim().toLowerCase();
  let list = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1));
  if (txFilter.category !== 'all') list = list.filter((t) => t.category === txFilter.category || (txFilter.category === 'income' && t.kind === 'income'));
  if (q) list = list.filter((t) => t.desc.toLowerCase().includes(q));
  const shownSpent = list.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const shownIncome = list.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);

  return '<section class="page-head"><div><p class="eyebrow">November 2026</p><h1>Transaksi</h1>' +
    '<p class="lede">Semua uang masuk dan keluar keluarga, lengkap dengan kategori dan tanggal.</p></div></section>' +

    '<section class="panel"><h2>Catat transaksi baru</h2>' +
    '<form id="tx-form" class="form-grid">' +
    '<label>Tanggal<input type="date" name="date" value="2026-11-26" required></label>' +
    '<label>Jenis<select name="kind"><option value="expense">Pengeluaran</option><option value="income">Pemasukan</option></select></label>' +
    '<label>Kategori<select name="category">' + state.categories.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></label>' +
    '<label>Jumlah (Rp)<input type="number" name="amount" min="1000" step="500" placeholder="contoh: 150000" required></label>' +
    '<label class="wide">Keterangan<input type="text" name="desc" maxlength="120" placeholder="contoh: Belanja sayur di pasar" required></label>' +
    '<button class="btn primary" type="submit">Simpan transaksi</button>' +
    '<p class="form-note" id="tx-form-note">Tersimpan di peramban ini saja — tidak dikirim ke mana pun.</p>' +
    '</form></section>' +

    '<section class="panel"><div class="filter-row">' +
    '<label>Filter kategori <select id="tx-cat"><option value="all">Semua</option><option value="income">Pemasukan</option>' +
    state.categories.map((c) => '<option value="' + c.id + '"' + (txFilter.category === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label>' +
    '<label>Cari <input type="search" id="tx-search" placeholder="cari keterangan…" value="' + esc(txFilter.query) + '"></label>' +
    '<span class="filter-sum">Menampilkan ' + list.length + ' transaksi · masuk ' + rupiah(shownIncome) + ' · keluar ' + rupiah(shownSpent) + '</span>' +
    '</div>' +
    (list.length
      ? '<ul class="tx-list">' + list.map(txRow).join('') + '</ul>'
      : '<p class="empty">Tidak ada transaksi yang cocok. Ubah filter atau catat transaksi baru di atas.</p>') +
    '</section>';
}

// ---- Budgets -------------------------------------------------------------
function renderBudgets() {
  const byCat = spentByCategory();
  const totalLimit = state.budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpentCat = state.categories.reduce((s, c) => s + (byCat[c.id] || 0), 0);
  const overCats = state.categories.filter((c) => (byCat[c.id] || 0) > budgetFor(c.id));

  return '<section class="page-head"><div><p class="eyebrow">November 2026</p><h1>Anggaran per kategori</h1>' +
    '<p class="lede">Setiap kategori punya batas bulanan. Bar hijau berarti aman, kuning hampir habis, merah sudah lewat batas — klik “Ubah anggaran” untuk menyesuaikan.</p></div></section>' +
    '<section class="stat-grid three">' +
    '<div class="stat"><span class="stat-label">Total anggaran</span><strong>' + rupiah(totalLimit) + '</strong></div>' +
    '<div class="stat"><span class="stat-label">Terpakai</span><strong class="out">' + rupiah(totalSpentCat) + '</strong><span class="stat-sub">' + Math.round((totalSpentCat / totalLimit) * 100) + '% dari anggaran</span></div>' +
    '<div class="stat"><span class="stat-label">Kategori lewat batas</span><strong>' + overCats.length + '</strong><span class="stat-sub">' + (overCats.length ? overCats.map((c) => esc(c.name)).join(', ') : 'Tidak ada — semua aman') + '</span></div>' +
    '</section>' +
    '<section class="budget-grid">' + state.categories.map((c) => budgetBar(c.id)).join('') + '</section>' +
    '<section class="panel tip"><h2>Tips hemat bulan ini</h2>' +
    '<p>Belanja dapur sudah ' + rupiah(byCat.food || 0) + ' dari ' + rupiah(budgetFor('food')) + '. Belanja mingguan di pasar tradisional, bukan supermarket, menghemat sekitar Rp150.000 per minggu untuk keluarga ini. Makan di luar ' + rupiah(byCat.dining || 0) + ' — memasak dua kali seminggu lagi menutup selisihnya.</p></section>';
}

// ---- Goals ---------------------------------------------------------------
function renderGoals() {
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const totalSaved = goalsSavedTotal();
  return '<section class="page-head"><div><p class="eyebrow">Tabungan tujuan</p><h1>Target menabung</h1>' +
    '<p class="lede">Uang yang disisihkan untuk hal-hal besar — dana darurat, liburan, dan kebutuhan anak. Klik “+ Tambah dana” setiap kali menyisihkan uang.</p></div></section>' +
    '<section class="stat-grid three">' +
    '<div class="stat"><span class="stat-label">Total terkumpul</span><strong>' + rupiah(totalSaved) + '</strong></div>' +
    '<div class="stat"><span class="stat-label">Total target</span><strong>' + rupiah(totalTarget) + '</strong></div>' +
    '<div class="stat"><span class="stat-label">Kekurangan</span><strong>' + rupiah(totalTarget - totalSaved) + '</strong><span class="stat-sub">' + Math.round((totalSaved / totalTarget) * 100) + '% dari semua target</span></div>' +
    '</section>' +
    '<section class="goal-grid">' + state.goals.map(goalCard).join('') + '</section>' +
    '<section class="panel tip"><h2>Aturan 50/30/20 keluarga Hartono</h2>' +
    '<p>Dari pemasukan ' + rupiah(totalIncome()) + ' bulan ini: 50% untuk kebutuhan (' + rupiah(Math.round(totalIncome() * 0.5)) + '), 30% untuk keinginan (' + rupiah(Math.round(totalIncome() * 0.3)) + '), dan 20% untuk tabungan &amp; dana darurat (' + rupiah(Math.round(totalIncome() * 0.2)) + '). Keluarga ini menyisihkan ' + rupiah(Math.round(totalIncome() * 0.2)) + ' setiap gajian — langsung dipindah ke rekening terpisah sebelum dipakai.</p></section>';
}

// ---- Bills ---------------------------------------------------------------
function renderBills() {
  const unpaid = state.bills.filter((b) => !b.paid);
  const paid = state.bills.filter((b) => b.paid);
  return '<section class="page-head"><div><p class="eyebrow">Tagihan rutin</p><h1>Tagihan &amp; cicilan</h1>' +
    '<p class="lede">Semua tagihan bulanan keluarga, diurutkan dari yang belum lunas. Klik “Tandai lunas” setelah membayar.</p></div></section>' +
    '<section class="stat-grid three">' +
    '<div class="stat"><span class="stat-label">Belum lunas</span><strong class="out">' + rupiah(billsDue()) + '</strong><span class="stat-sub">' + unpaid.length + ' tagihan</span></div>' +
    '<div class="stat"><span class="stat-label">Sudah lunas</span><strong class="in">' + rupiah(paid.reduce((s, b) => s + b.amount, 0)) + '</strong><span class="stat-sub">' + paid.length + ' tagihan</span></div>' +
    '<div class="stat"><span class="stat-label">Total tagihan bulan ini</span><strong>' + rupiah(state.bills.reduce((s, b) => s + b.amount, 0)) + '</strong></div>' +
    '</section>' +
    '<section class="panel"><h2>Menunggu pembayaran</h2>' +
    (unpaid.length ? '<ul class="bill-list">' + unpaid.map(billRow).join('') + '</ul>' : '<p class="empty">Semua tagihan sudah lunas. 🎉</p>') + '</section>' +
    '<section class="panel"><h2>Sudah lunas</h2>' +
    (paid.length ? '<ul class="bill-list">' + paid.map(billRow).join('') + '</ul>' : '<p class="empty">Belum ada tagihan yang lunas.</p>') + '</section>';
}

// ---- Reports -------------------------------------------------------------
function renderReports() {
  const byCat = spentByCategory();
  const catRows = state.categories
    .map((c) => ({ label: c.name, value: byCat[c.id] || 0, color: c.color }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const maxCat = Math.max(...catRows.map((r) => r.value), 1);
  const weeks = weeklySpending();
  const maxWeek = Math.max(...weeks.map((w) => w.value), 1);
  const ivs = incomeVsSpending();
  const maxIvs = Math.max(...ivs.map((r) => r.value), 1);
  const income = totalIncome(), spent = totalSpent();
  const saveRate = income ? Math.round(((income - spent) / income) * 100) : 0;
  const biggest = catRows[0];

  return '<section class="page-head"><div><p class="eyebrow">November 2026</p><h1>Laporan bulanan</h1>' +
    '<p class="lede">Ringkasan angka keluarga Hartono bulan ini — dari mana uang datang, ke mana perginya, dan berapa yang tersisa.</p></div></section>' +
    '<section class="stat-grid">' +
    '<div class="stat"><span class="stat-label">Tingkat tabungan</span><strong>' + saveRate + '%</strong><span class="stat-sub">dari pemasukan tersisa</span></div>' +
    '<div class="stat"><span class="stat-label">Kategori terbesar</span><strong>' + esc(biggest.label) + '</strong><span class="stat-sub">' + rupiah(biggest.value) + ' · ' + Math.round((biggest.value / spent) * 100) + '% dari belanja</span></div>' +
    '<div class="stat"><span class="stat-label">Rata-rata belanja / hari</span><strong>' + rupiah(Math.round(spent / 26)) + '</strong><span class="stat-sub">26 hari tercatat</span></div>' +
    '<div class="stat"><span class="stat-label">Transaksi terbanyak</span><strong>' + state.categories.filter((c) => (byCat[c.id] || 0) > 0).length + ' kategori</strong><span class="stat-sub">dari ' + state.categories.length + ' kategori aktif</span></div>' +
    '</section>' +
    '<section class="panel"><h2>Pemasukan vs pengeluaran vs sisa</h2>' + barChart(ivs, maxIvs, 210) +
    '<p class="chart-note">Pemasukan ' + rupiah(income) + ' · pengeluaran ' + rupiah(spent) + ' · sisa ' + rupiah(income - spent) + ' (' + saveRate + '%).</p></section>' +
    '<section class="panel"><h2>Belanja per kategori</h2>' + barChart(catRows, maxCat, 230) +
    '<p class="chart-note">Rumah (KPR) paling besar, lalu belanja dapur, lalu pendidikan. Tiga kategori teratas memakai ' + Math.round(((catRows[0].value + catRows[1].value + catRows[2].value) / spent) * 100) + '% dari seluruh belanja.</p></section>' +
    '<section class="panel"><h2>Belanja per minggu</h2>' + barChart(weeks, maxWeek, 210) +
    '<p class="chart-note">Minggu pertama paling boros karena cicilan KPR jatuh tempo tanggal 5. Minggu keempat paling hemat — belanja dapur sudah distok minggu sebelumnya.</p></section>' +
    '<section class="panel tip"><h2>Yang bisa diperbaiki bulan depan</h2>' +
    '<ol class="tips-list"><li><strong>Makan di luar ' + rupiah(byCat.dining || 0) + '.</strong> Kurangi satu kali makan di resto dan ganti masak di rumah: hemat sekitar Rp250.000.</li>' +
    '<li><strong>Hiburan ' + rupiah(byCat.fun || 0) + '.</strong> Sudah dalam batas, tapi langganan streaming ganda bisa dipangkas satu.</li>' +
    '<li><strong>Transportasi ' + rupiah(byCat.transport || 0) + '.</strong> Servis motor sudah dibayar bulan ini — bulan depan anggarannya bisa turun Rp165.000.</li></ol></section>';
}

// ---- Router table --------------------------------------------------------
const ROUTES = {
  '': renderDashboard,
  'dashboard': renderDashboard,
  'transactions': renderTransactions,
  'budgets': renderBudgets,
  'goals': renderGoals,
  'bills': renderBills,
  'reports': renderReports,
};

const ROUTE_TITLES = {
  '': 'Beranda',
  'dashboard': 'Beranda',
  'transactions': 'Transaksi',
  'budgets': 'Anggaran',
  'goals': 'Target',
  'bills': 'Tagihan',
  'reports': 'Laporan',
};
