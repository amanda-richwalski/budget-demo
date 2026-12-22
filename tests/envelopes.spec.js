const { test, expect, catchesBug } = require('./fixtures');

test.describe('Envelopes', () => {
  test.beforeEach(async ({ budget }) => { await budget.signIn(); });

  test('income, spent and left add up to the cent', catchesBug, async ({ budget }) => {
    await expect(budget.total('income')).toHaveText('$5,200.00');
    await expect(budget.total('spent')).toHaveText('$2,252.09');
    await expect(budget.total('left')).toHaveText('$2,947.91');
  });

  test('an envelope shows what is left', async ({ budget }) => {
    await expect(budget.envelope('Groceries')).toContainText('$156.33 left');
    await expect(budget.envelope('Groceries')).toContainText('$293.67 spent of $450.00');
  });

  test('an overspent envelope shows a warning', catchesBug, async ({ budget }) => {
    await expect(budget.envelope('Eating out')).toContainText('Over by $14.00');
  });

  test('a new limit is used and remembered', async ({ budget, page }) => {
    await budget.envelope('Fun').getByRole('button').click();
    await budget.dialog.getByLabel('Monthly limit').fill('200');
    await budget.dialog.getByRole('button', { name: 'Save limit' }).click();
    await expect(budget.envelope('Fun')).toContainText('$123.50 left');
    await page.reload();
    await expect(budget.envelope('Fun')).toContainText('$123.50 left');
  });

  test('a limit of zero is refused', async ({ budget }) => {
    await budget.envelope('Fun').getByRole('button').click();
    await budget.dialog.getByLabel('Monthly limit').fill('0');
    await budget.dialog.getByRole('button', { name: 'Save limit' }).click();
    await expect(budget.dialog).toContainText('Enter an amount above zero.');
  });
});
