const { AxeBuilder } = require('@axe-core/playwright');
const { test, expect, catchesBug } = require('./fixtures');

// Automated checks find many accessibility problems, but not all of them.
async function problems(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return violations.map((v) => `${v.help}: ${v.nodes.map((n) => n.target).join(', ')}`);
}

test.describe('Accessibility', () => {
  test('the sign-in page has no detectable problems', async ({ budget, page }) => {
    await budget.open();
    expect(await problems(page)).toEqual([]);
  });

  test('the envelopes page has no detectable problems', async ({ budget, page }) => {
    await budget.signIn();
    expect(await problems(page)).toEqual([]);
  });

  test('the transactions page has no detectable problems', async ({ budget, page }) => {
    await budget.signIn();
    await budget.goTo('Transactions');
    expect(await problems(page)).toEqual([]);
  });

  test('every field in the transaction form has a label', catchesBug, async ({ budget, page }) => {
    await budget.signIn();
    await budget.goTo('Transactions');
    await page.getByRole('button', { name: 'Add transaction' }).click();
    expect(await problems(page)).toEqual([]);
  });
});
