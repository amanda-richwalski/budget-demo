'use strict';

/* ---------- Buggy mode ----------
   Add ?bugs=1 to the address to switch on seven planted bugs.
   Search this file for "BUGGY" to see each one. */
const BUGGY = new URLSearchParams(location.search).get('bugs') === '1';
const BUGS = [
  'The Spent total drops the cents from every purchase.',
  'Overspent envelopes no longer show a warning.',
  'You can save a transaction with a negative amount.',
  'Search only matches exact upper and lower case.',
  'Deleted transactions come back after a refresh.',
  'The Amount field has no label for screen readers.',
  'On phones, the envelopes run off the edge of the screen.',
];

/* ---------- Data ---------- */
const DEMO = { email: 'demo@example.com', password: 'budget-demo' };
const KEY = BUGGY ? 'tuckaway-buggy' : 'tuckaway';
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const MONTH = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
const TODAY = `${MONTH}-${pad(now.getDate())}`;
const MONTH_NAME = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

// All money is stored as whole cents to avoid rounding errors.
function sampleData() {
  const rows = [
    [1, 'Paycheck', 260000, 'income'],
    [1, 'Rent', 145000, 'Housing'],
    [2, 'Corner Market', 8642, 'Groceries'],
    [3, 'Electric bill', 7418, 'Utilities'],
    [4, 'Noodle bar', 3275, 'Eating out'],
    [5, 'Bus pass', 6500, 'Transport'],
    [7, 'Green Basket', 11290, 'Groceries'],
    [9, 'Internet', 5999, 'Utilities'],
    [10, 'Taco truck', 2860, 'Eating out'],
    [12, 'Movie night', 3150, 'Fun'],
    [14, 'Corner Market', 9435, 'Groceries'],
    [15, 'Paycheck', 260000, 'income'],
    [16, 'Birthday dinner', 11840, 'Eating out'],
    [18, 'Ride home', 1875, 'Transport'],
    [19, 'Pottery class', 4500, 'Fun'],
    [20, 'Pizza Friday', 3425, 'Eating out'],
  ];
  return {
    month: MONTH,
    limits: { Housing: 145000, Groceries: 45000, Utilities: 18000, Transport: 12000, 'Eating out': 20000, Fun: 15000 },
    // Days later than today are moved to today so nothing is in the future.
    transactions: rows.map(([day, name, cents, category], i) => ({
      id: i + 1, name, cents, category, date: `${MONTH}-${pad(Math.min(day, now.getDate()))}`,
    })),
    nextId: rows.length + 1,
  };
}

// Storage can be blocked by the browser. The app still works, it just forgets.
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not saved */ } },
};

let state = store.get(KEY);
if (!state || state.month !== MONTH) state = sampleData();
let signedIn = store.get(`${KEY}-session`) === true;
const save = () => store.set(KEY, state);

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const money = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value; else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

// Returns { cents } or { error }.
function parseMoney(text, { allowNegative = false } = {}) {
  const clean = text.trim().replace(/^\$/, '');
  if (!clean) return { error: 'Enter an amount.' };
  if (!/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(clean)) return { error: 'Use numbers only, like 24.50.' };
  const cents = Math.round(Number(clean.replace(/,/g, '')) * 100);
  if (cents <= 0 && !(allowNegative && cents < 0)) return { error: 'Enter an amount above zero.' };
  if (cents > 100000000) return { error: 'Enter an amount of $1,000,000 or less.' };
  return { cents };
}

function setError(inputId, message = '') {
  $(`${inputId}-error`).textContent = message;
  if (message) $(inputId).setAttribute('aria-invalid', 'true');
  else $(inputId).removeAttribute('aria-invalid');
}

let toastTimer;
function toast(message, undo) {
  clearTimeout(toastTimer);
  $('toast').replaceChildren(el('span', { textContent: message }));
  if (undo) {
    $('toast').append(el('button', { type: 'button', textContent: 'Undo', onclick: () => { undo(); toast('Transaction restored'); } }));
  }
  toastTimer = setTimeout(() => $('toast').replaceChildren(), 6000);
}

/* ---------- Totals ---------- */
const isIncome = (t) => t.category === 'income';
const sum = (list) => list.reduce((total, t) => total + t.cents, 0);

function totals() {
  const income = sum(state.transactions.filter(isIncome));
  const expenses = state.transactions.filter((t) => !isIncome(t));
  // BUGGY 1: throws away the cents before adding up.
  const spent = BUGGY ? expenses.reduce((n, t) => n + Math.floor(t.cents / 100) * 100, 0) : sum(expenses);
  return { income, spent, left: income - spent };
}

/* ---------- Screens ---------- */
function renderEnvelopes() {
  $('month-heading').textContent = MONTH_NAME;
  const { income, spent, left } = totals();
  document.querySelector('[data-testid=total-income]').textContent = money(income);
  document.querySelector('[data-testid=total-spent]').textContent = money(spent);
  document.querySelector('[data-testid=total-left]').textContent = money(left);

  $('envelopes').replaceChildren(...Object.entries(state.limits).map(([name, limit]) => {
    const used = sum(state.transactions.filter((t) => t.category === name));
    const remaining = limit - used;
    // BUGGY 2: overspending is treated as zero left, so there is no warning.
    const over = !BUGGY && remaining < 0;
    const note = el('div', { className: 'note' });
    note.style.setProperty('--left', Math.max(0, Math.min(1, remaining / limit)));
    const status = over
      ? el('p', { className: 'status over' }, el('span', { 'aria-hidden': 'true', className: 'mark', textContent: '!' }), `Over by ${money(-remaining)}`)
      : el('p', { className: 'status', textContent: `${money(Math.max(0, remaining))} left` });
    return el('li', { className: 'envelope' },
      el('div', { className: 'inside', 'aria-hidden': 'true' }, note),
      el('div', { className: 'front' },
        el('h2', { textContent: name }),
        status,
        el('p', { className: 'used', textContent: `${money(used)} spent of ${money(limit)}` }),
        el('button', { type: 'button', textContent: 'Change limit', 'aria-label': `Change limit for ${name}`, onclick: () => openLimit(name) })));
  }));
}

function visibleTransactions() {
  const query = $('search').value.trim();
  const category = $('filter').value;
  return state.transactions
    .filter((t) => !category || t.category === category)
    // BUGGY 4: compares without ignoring upper and lower case.
    .filter((t) => (BUGGY ? t.name.includes(query) : t.name.toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

function renderTransactions() {
  const list = visibleTransactions();
  $('count').textContent = `${list.length} ${list.length === 1 ? 'transaction' : 'transactions'}`;
  $('empty').hidden = list.length > 0;
  $('tx-list').hidden = list.length === 0;
  $('tx-list').replaceChildren(...list.map((t) => {
    const date = new Date(`${t.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return el('li', {},
      el('span', { className: 'tx-date', textContent: date }),
      el('span', { className: 'tx-name', textContent: t.name }),
      el('span', { className: 'tx-category', textContent: isIncome(t) ? 'Income' : t.category }),
      el('span', { className: isIncome(t) ? 'tx-amount in' : 'tx-amount', textContent: (isIncome(t) ? '+' : '') + money(t.cents) }),
      el('span', { className: 'tx-actions' },
        el('button', { type: 'button', textContent: 'Edit', 'aria-label': `Edit ${t.name}, ${date}`, onclick: () => openTransaction(t) }),
        el('button', { type: 'button', textContent: 'Delete', 'aria-label': `Delete ${t.name}, ${date}`, onclick: () => removeTransaction(t) })));
  }));
}

function render() {
  $('sign-in').hidden = signedIn;
  $('app').hidden = !signedIn;
  $('reset').hidden = !signedIn;
  const view = location.hash === '#transactions' ? 'transactions' : 'envelopes';
  $('view-envelopes').hidden = view !== 'envelopes';
  $('view-transactions').hidden = view !== 'transactions';
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === `#${view}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (signedIn) { renderEnvelopes(); renderTransactions(); }
}

/* ---------- Transactions ---------- */
let editingId = null;

function showEnvelopeField() {
  $('tx-category-field').hidden = $('tx-form').elements.kind.value === 'income';
}

function openTransaction(t) {
  editingId = t ? t.id : null;
  $('tx-dialog-title').textContent = t ? 'Edit transaction' : 'Add transaction';
  $('tx-form').elements.kind.value = t && isIncome(t) ? 'income' : 'expense';
  $('tx-name').value = t ? t.name : '';
  $('tx-amount').value = t ? (t.cents / 100).toFixed(2) : '';
  $('tx-category').value = t && !isIncome(t) ? t.category : 'Groceries';
  $('tx-date').value = t ? t.date : TODAY;
  ['tx-name', 'tx-amount', 'tx-date'].forEach((id) => setError(id));
  showEnvelopeField();
  $('tx-dialog').showModal();
  $('tx-name').focus();
}

function submitTransaction(event) {
  event.preventDefault();
  const name = $('tx-name').value.trim();
  // BUGGY 3: lets negative amounts through.
  const amount = parseMoney($('tx-amount').value, { allowNegative: BUGGY });
  const date = $('tx-date').value;
  setError('tx-name', name ? '' : 'Enter a name.');
  setError('tx-amount', amount.error);
  setError('tx-date', date.startsWith(MONTH) ? '' : `Choose a date in ${MONTH_NAME}.`);
  const invalid = $('tx-form').querySelector('[aria-invalid]');
  if (invalid) { invalid.focus(); return; }

  const category = $('tx-form').elements.kind.value === 'income' ? 'income' : $('tx-category').value;
  const values = { name, cents: amount.cents, category, date };
  if (editingId) Object.assign(state.transactions.find((t) => t.id === editingId), values);
  else state.transactions.push({ id: state.nextId++, ...values });
  save();
  $('tx-dialog').close();
  render();
  toast('Transaction saved');
}

function removeTransaction(t) {
  state.transactions = state.transactions.filter((x) => x.id !== t.id);
  // BUGGY 5: forgets to save after deleting.
  if (!BUGGY) save();
  render();
  $('add').focus();
  toast('Transaction deleted', () => { state.transactions.push(t); save(); render(); });
}

/* ---------- Limits ---------- */
let limitName = null;

function openLimit(name) {
  limitName = name;
  $('limit-title').textContent = `Change limit for ${name}`;
  $('limit').value = (state.limits[name] / 100).toFixed(2);
  setError('limit');
  $('limit-dialog').showModal();
  $('limit').select();
}

function submitLimit(event) {
  event.preventDefault();
  const { cents, error } = parseMoney($('limit').value);
  setError('limit', error);
  if (error) { $('limit').focus(); return; }
  state.limits[limitName] = cents;
  save();
  $('limit-dialog').close();
  render();
  toast('Limit saved');
}

/* ---------- Sign-in and set-up ---------- */
function setSession(value) {
  signedIn = value;
  store.set(`${KEY}-session`, value);
  render();
}

$('sign-in-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const ok = $('email').value.trim().toLowerCase() === DEMO.email && $('password').value === DEMO.password;
  $('sign-in-error').textContent = ok ? '' : `That sign-in doesn’t match. Use ${DEMO.email} and ${DEMO.password}.`;
  if (ok) setSession(true);
});
$('sign-out').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname + location.search);
  setSession(false);
});
$('reset').addEventListener('click', () => {
  state = sampleData();
  save();
  $('search').value = '';
  $('filter').value = '';
  render();
  toast('Demo data reset');
});
$('add').addEventListener('click', () => openTransaction());
$('tx-form').addEventListener('submit', submitTransaction);
$('tx-form').addEventListener('change', showEnvelopeField);
$('limit-form').addEventListener('submit', submitLimit);
$('search').addEventListener('input', renderTransactions);
$('filter').addEventListener('change', renderTransactions);
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
window.addEventListener('hashchange', render);

const names = Object.keys(state.limits);
$('tx-category').append(...names.map((n) => new Option(n, n)));
$('filter').append(new Option('All', ''), new Option('Income', 'income'), ...names.map((n) => new Option(n, n)));
$('tx-date').min = `${MONTH}-01`;
$('tx-date').max = `${MONTH}-${pad(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())}`;

if (BUGGY) {
  document.documentElement.classList.add('buggy'); // BUGGY 7: see the end of styles.css.
  $('tx-amount-label').removeAttribute('for'); // BUGGY 6: label no longer belongs to the field.
  $('bug-banner').hidden = false;
  $('bug-list').append(...BUGS.map((text) => el('li', { textContent: text })));
  $('mode-link').textContent = 'Use the working version';
  $('mode-link').href = './';
}
render();
