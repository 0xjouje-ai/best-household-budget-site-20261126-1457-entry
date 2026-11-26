// Main: hash router, nav rendering, and every control's wiring (add/delete
// transactions, edit budgets, add goal funds, toggle bills, reset demo data).
function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  return ROUTES[hash] ? hash : '';
}

function renderNav(route) {
  const nav = document.getElementById('nav');
  nav.innerHTML =
    navLink('dashboard', 'Beranda', route) +
    navLink('transactions', 'Transaksi', route) +
    navLink('budgets', 'Anggaran', route) +
    navLink('goals', 'Target', route) +
    navLink('bills', 'Tagihan', route) +
    navLink('reports', 'Laporan', route);
}

function render() {
  const route = currentRoute();
  renderNav(route);
  document.getElementById('view').innerHTML = ROUTES[route]();
  document.title = 'Dompet Keluarga Hartono — ' + ROUTE_TITLES[route];
  window.scrollTo(0, 0);
  wireView(route);
}

function wireView(route) {
  // Delete a transaction (works on dashboard + transactions page).
  document.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (deleteTransaction(btn.getAttribute('data-del'))) render();
    });
  });
  // Toggle a bill paid/unpaid.
  document.querySelectorAll('[data-toggle-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (toggleBill(btn.getAttribute('data-toggle-bill'))) render();
    });
  });
  // Edit a budget limit.
  document.querySelectorAll('[data-edit-budget]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catId = btn.getAttribute('data-edit-budget');
      const cat = categoryById(catId);
      const answer = window.prompt('Anggaran baru untuk ' + cat.name + ' (Rp per bulan):', String(budgetFor(catId)));
      if (answer === null) return;
      const value = Number(String(answer).replace(/[^0-9]/g, ''));
      if (Number.isFinite(value) && value > 0) { setBudget(catId, value); render(); }
      else window.alert('Masukkan angka yang valid, contoh: 1500000');
    });
  });
  // Add funds to a savings goal.
  document.querySelectorAll('[data-add-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const goal = state.goals.find((g) => g.id === btn.getAttribute('data-add-goal'));
      if (!goal) return;
      const answer = window.prompt('Tambah berapa ke “' + goal.name + '” (Rp)?', '100000');
      if (answer === null) return;
      const value = Number(String(answer).replace(/[^0-9]/g, ''));
      if (Number.isFinite(value) && value > 0) { addToGoal(goal.id, value); render(); }
      else window.alert('Masukkan angka yang valid, contoh: 100000');
    });
  });

  if (route === 'transactions') {
    const form = document.getElementById('tx-form');
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const data = new FormData(form);
      const kind = String(data.get('kind'));
      const amount = Number(data.get('amount'));
      const desc = String(data.get('desc') || '').trim();
      const date = String(data.get('date') || '2026-11-26');
      if (!desc || !Number.isFinite(amount) || amount <= 0) return;
      addTransaction({
        date,
        kind,
        category: kind === 'income' ? null : String(data.get('category')),
        desc,
        amount: Math.round(amount),
      });
      document.getElementById('tx-form-note').textContent = 'Tersimpan: ' + desc + ' (' + rupiah(amount) + ').';
      form.reset();
      form.querySelector('[name="date"]').value = '2026-11-26';
      render();
    });
    document.getElementById('tx-cat').addEventListener('change', (ev) => {
      txFilter.category = ev.target.value;
      render();
    });
    document.getElementById('tx-search').addEventListener('input', (ev) => {
      txFilter.query = ev.target.value;
      // Re-render only the list + summary, keep the cursor in the search box.
      const panel = ev.target.closest('.panel');
      const keep = document.activeElement === ev.target;
      render();
      if (keep) {
        const box = document.getElementById('tx-search');
        box.focus();
        box.setSelectionRange(box.value.length, box.value.length);
      }
    });
  }
}

document.getElementById('reset-data').addEventListener('click', () => {
  if (window.confirm('Kembalikan semua data ke contoh awal Keluarga Hartono? Perubahan Anda akan hilang.')) {
    resetState();
    txFilter = { category: 'all', query: '' };
    render();
  }
});

window.addEventListener('hashchange', render);
render();
