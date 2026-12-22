# Tuckaway: a budget app with automated tests

A small demo budget app with a [Playwright](https://playwright.dev) test suite. It also has a buggy version, with seven bugs planted on purpose, to show the tests catching them.

The company and all the data are made up. Everything stays in your browser. There is no server and no real account.

**After publishing, these pages are live:**

| Page | Address |
| --- | --- |
| App | `https://amanda-richwalski.github.io/budget-demo/` |
| Buggy version | `https://amanda-richwalski.github.io/budget-demo/?bugs=1` |
| Test report | `https://amanda-richwalski.github.io/budget-demo/report/` |
| Test report for the buggy version | `https://amanda-richwalski.github.io/budget-demo/report-buggy/` |

Demo sign-in: `demo@example.com` / `budget-demo` (already filled in).

## What the tests cover

- Signing in and out
- Budget totals, to the cent, and overspending warnings
- Adding, editing, deleting, undoing, searching and filtering transactions
- Form checks, such as negative or badly typed amounts
- Automated accessibility checks with axe
- Desktop and phone screen sizes

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or later.

```
npm install
npx playwright install chromium
npm start               # open the app at http://localhost:4173
npm test                # test the working version
npm run report          # open the test report
npm run test:buggy      # check that the tests catch every planted bug
npm run report:buggy    # open the buggy version's report
```

`npm run test:buggy` prints a lot of failures. That is the point. It succeeds only if every test tagged `@catches-bug` fails and every other test passes.

To watch the tests drive the app, run `npx playwright test --ui`.

## Publish it for free

1. On GitHub, create a **public** repository named `budget-demo`. Leave it empty.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. In a terminal, go to this folder and run these commands with your own username:

```
git init -b main
git add .
git commit -m "Add budget demo"
git remote add origin https://github.com/amanda-richwalski/budget-demo.git
git push -u origin main
```

4. Open the **Actions** tab to watch the run. When it turns green, the pages above are live.

Every later push to `main` runs the tests again. The site updates only if they all pass.

## Where things are

- `app/` is the app: plain HTML, CSS and JavaScript with no build step
- `tests/` is the test suite, and `tests/fixtures.js` holds the shared page object
- `scripts/` holds the local web server and the buggy-version check
- `.github/workflows/` runs the tests and publishes the site

The font is Schibsted Grotesk, under the SIL Open Font License (see `app/fonts/LICENSE.txt`).
