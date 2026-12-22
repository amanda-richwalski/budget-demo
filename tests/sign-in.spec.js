const { test, expect } = require('./fixtures');

test.describe('Sign-in', () => {
  test('the demo account can sign in', async ({ budget }) => {
    await budget.signIn();
  });

  test('a wrong password is refused with a helpful message', async ({ budget, page }) => {
    await budget.open();
    await page.getByLabel('Password').fill('nope');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('doesn’t match');
    await expect(page.getByRole('navigation')).toBeHidden();
  });

  test('stays signed in after a refresh, until signing out', async ({ budget, page }) => {
    await budget.signIn();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'March 2027' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });
});
