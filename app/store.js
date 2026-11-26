// Store: loads the seed, keeps user edits in localStorage, and answers every
// money question the views ask. No cookies, no service worker, no network.
const STORE_KEY = 'dompet-hartono-v1';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.transactions) && Array.isArray(saved.budgets)) return saved;
    }
  } catch (e) { /* corrupted storage: fall back to the seed */ }
  return clone(SEED);
}

function saveState(state) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

function resetState() {
  localStorage.removeItem(STORE_KEY);
  return clone(SEED);
}

const state = loadState();

// ---- money helpers -------------------------------------------------------
function rupiah(n) {
  return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function rupiahShort(n) {
  if (Math.abs(n) >= 1000000) return 'Rp' + (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace('.', ',') + ' jt';
  if (Math.abs(n) >= 1000) return 'Rp' + Math.round(n / 1000) + ' rb';
  return rupiah(n);
}

function fmtDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---- totals --------------------------------------------------------------
function totalIncome() {
  return state.transactions.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
}

function totalSpent() {
  return state.transactions.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
}

function spentByCategory() {
  const out = {};
  for (const c of state.categories) out[c.id] = 0;
  for (const t of state.transactions) {
    if (t.kind === 'expense' && t.category && out[t.category] !== undefined) out[t.category] += t.amount;
  }
  return out;
}

function budgetFor(categoryId) {
  const b = state.budgets.find((x) => x.category === categoryId);
  return b ? b.limit : 0;
}

function categoryById(id) {
  return state.categories.find((c) => c.id === id) || { id, name: 'Lainnya', icon: '🧾', color: '#6b7280' };
}

function billsDue() {
  return state.bills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);
}

function billsPaidCount() {
  return state.bills.filter((b) => b.paid).length;
}

function goalsSavedTotal() {
  return state.goals.reduce((s, g) => s + g.saved, 0);
}

// ---- mutations -----------------------------------------------------------
function addTransaction(tx) {
  tx.id = 'u' + Date.now().toString(36);
  state.transactions.push(tx);
  state.transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  saveState(state);
  return tx.id;
}

function deleteTransaction(id) {
  const i = state.transactions.findIndex((t) => t.id === id);
  if (i >= 0) { state.transactions.splice(i, 1); saveState(state); return true; }
  return false;
}

function setBudget(categoryId, limit) {
  const b = state.budgets.find((x) => x.category === categoryId);
  if (b) b.limit = Math.max(0, Math.round(limit));
  saveState(state);
}

function addToGoal(goalId, amount) {
  const g = state.goals.find((x) => x.id === goalId);
  if (!g) return false;
  g.saved = Math.min(g.target, g.saved + Math.max(0, Math.round(amount)));
  saveState(state);
  return true;
}

function toggleBill(billId) {
  const b = state.bills.find((x) => x.id === billId);
  if (!b) return false;
  b.paid = !b.paid;
  saveState(state);
  return true;
}
