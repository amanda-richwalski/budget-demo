const base = require('@playwright/test');

// Page object: one place that knows how to drive the app.
class BudgetApp {
  constructor(page) {
    this.page = page;
    this.url = process.env.BUGS === '1' ? '/?bugs=1' : '/';
    this.dialog = page.getByRole('dialog');
    this.rows = page.getByRole('list', { name: 'Transactions' }).getByRole('listitem');
  }
  async open() {
    // Freeze the date so sample data and totals are the same on every run.
    await this.page.clock.setFixedTime(new Date('2027-03-24T12:00:00-05:00'));
    await this.page.goto(this.url);
  }
  async signIn() {
    await this.open();
    await this.page.getByRole('button', { name: 'Sign in' }).click();
    await base.expect(this.page.getByRole('heading', { name: 'March 2027' })).toBeVisible();
  }
  async goTo(name) {
    await this.page.getByRole('navigation').getByRole('link', { name }).click();
  }
  total(name) { return this.page.getByTestId(`total-${name}`); }
  row(text) { return this.rows.filter({ hasText: text }); }
  envelope(name) {
    return this.page.getByRole('list', { name: 'Envelopes' }).getByRole('listitem')
      .filter({ has: this.page.getByRole('heading', { name }) });
  }
  async fillTransaction({ name, amount, envelope, date }) {
    if (name !== undefined) await this.page.locator('#tx-name').fill(name);
    // Found by id on purpose: the accessibility tests check the labels.
    if (amount !== undefined) await this.page.locator('#tx-amount').fill(amount);
    if (envelope) await this.dialog.getByLabel('Envelope').selectOption(envelope);
    if (date) await this.dialog.getByLabel('Date').fill(date);
    await this.dialog.getByRole('button', { name: 'Save transaction' }).click();
  }
  async addTransaction(values) {
    await this.page.getByRole('button', { name: 'Add transaction' }).click();
    await this.fillTransaction(values);
  }
}

exports.expect = base.expect;
exports.catchesBug = { tag: '@catches-bug' };
exports.test = base.test.extend({
  budget: async ({ page }, use) => { await use(new BudgetApp(page)); },
});
