const { test, expect, catchesBug } = require('./fixtures');

test.describe('Transactions', () => {
  test.beforeEach(async ({ budget }) => {
    await budget.signIn();
    await budget.goTo('Transactions');
    await expect(budget.rows).toHaveCount(16);
  });

  test('a new expense appears in the list and in its envelope', async ({ budget }) => {
    await budget.addTransaction({ name: 'Farm stand', amount: '1,020.05', envelope: 'Groceries' });
    await expect(budget.rows).toHaveCount(17);
    await expect(budget.row('Farm stand')).toContainText('$1,020.05');
    await budget.goTo('Envelopes');
    await expect(budget.envelope('Groceries')).toContainText('$1,313.72 spent');
  });

  test('new income raises the income total', async ({ budget, page }) => {
    await page.getByRole('button', { name: 'Add transaction' }).click();
    await budget.dialog.getByRole('radio', { name: 'Income' }).check();
    await budget.fillTransaction({ name: 'Garage sale', amount: '75' });
    await expect(budget.row('Garage sale')).toContainText('+$75.00');
    await budget.goTo('Envelopes');
    await expect(budget.total('income')).toHaveText('$5,275.00');
  });

  test('an edited transaction keeps its changes after a refresh', async ({ budget, page }) => {
    await budget.row('Movie night').getByRole('button', { name: 'Edit' }).click();
    await budget.fillTransaction({ name: 'Concert', amount: '40.00' });
    await page.reload();
    await expect(budget.row('Concert')).toContainText('$40.00');
    await expect(budget.row('Movie night')).toHaveCount(0);
  });

  test('a deleted transaction stays deleted after a refresh', catchesBug, async ({ budget, page }) => {
    await budget.row('Bus pass').getByRole('button', { name: 'Delete' }).click();
    await expect(budget.row('Bus pass')).toHaveCount(0);
    await page.reload();
    await expect(budget.rows.first()).toBeVisible();
    await expect(budget.row('Bus pass')).toHaveCount(0);
  });

  test('undo brings back a deleted transaction', async ({ budget, page }) => {
    await budget.row('Bus pass').getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(budget.row('Bus pass')).toHaveCount(1);
  });

  test('search ignores upper and lower case', catchesBug, async ({ budget, page }) => {
    await page.getByLabel('Search by name').fill('corner market');
    await expect(budget.rows).toHaveCount(2);
  });

  test('the envelope filter and the empty message work', async ({ budget, page }) => {
    await page.getByRole('combobox', { name: 'Envelope' }).selectOption('Fun');
    await expect(budget.rows).toHaveCount(2);
    await page.getByLabel('Search by name').fill('zzz');
    await expect(page.getByText('Nothing matches.')).toBeVisible();
  });

  test('reset restores the sample data', async ({ budget, page }) => {
    await budget.addTransaction({ name: 'Extra', amount: '5' });
    await expect(budget.rows).toHaveCount(17);
    await page.getByRole('button', { name: 'Reset demo data' }).click();
    await expect(budget.rows).toHaveCount(16);
  });
});

test.describe('Transaction form checks', () => {
  test.beforeEach(async ({ budget }) => {
    await budget.signIn();
    await budget.goTo('Transactions');
  });

  test('a negative amount is refused', catchesBug, async ({ budget }) => {
    await budget.addTransaction({ name: 'Mistake', amount: '-50' });
    await expect(budget.dialog).toContainText('Enter an amount above zero.');
    await expect(budget.rows).toHaveCount(16);
  });

  for (const [amount, message] of [
    ['', 'Enter an amount.'],
    ['0', 'Enter an amount above zero.'],
    ['ten', 'Use numbers only'],
    ['1.999', 'Use numbers only'],
    ['1000000.01', '$1,000,000 or less'],
  ]) {
    test(`the amount "${amount}" is refused`, async ({ budget }) => {
      await budget.addTransaction({ name: 'Test', amount });
      await expect(budget.dialog).toContainText(message);
    });
  }

  test('a missing name and a date in another month are refused', async ({ budget }) => {
    await budget.addTransaction({ amount: '10', date: '2027-02-28' });
    await expect(budget.dialog).toContainText('Enter a name.');
    await expect(budget.dialog).toContainText('Choose a date in March 2027.');
  });

  test('code typed as a name is shown as plain text', async ({ budget }) => {
    const name = '<img src=x onerror=alert(1)>';
    await budget.addTransaction({ name, amount: '1' });
    await expect(budget.row(name)).toHaveCount(1);
  });
});
