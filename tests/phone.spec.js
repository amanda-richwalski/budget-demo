const { test, expect, catchesBug } = require('./fixtures');

const sidewaysScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const contentWidth = (page) => page.evaluate(() => Math.max(...[...document.querySelectorAll('main *')].map((e) => e.getBoundingClientRect().right)));

test.describe('Phone layout', () => {
  test('the envelopes page fits the screen', catchesBug, async ({ budget, page }) => {
    await budget.signIn();
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    expect(await contentWidth(page)).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('the transactions page fits the screen', async ({ budget, page }) => {
    await budget.signIn();
    await budget.goTo('Transactions');
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    expect(await contentWidth(page)).toBeLessThanOrEqual(page.viewportSize().width);
  });
});
