# Tuckaway: a budget app with automated tests

A small demo budget app with a [Playwright](https://playwright.dev) test suite. It also has a buggy version, with seven bugs planted on purpose, to show the tests catching them.

The company and all the data are made up. Everything stays in your browser. There is no server and no real account.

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

## Where things are

- `app/` is the app: plain HTML, CSS and JavaScript with no build step
- `tests/` is the test suite, and `tests/fixtures.js` holds the shared page object
- `scripts/` holds the local web server, the buggy-version check and the script that files a bug when the tests fail
- `.github/workflows/` runs the tests, publishes the site when they pass and files a bug when they fail on `main`

The font is Schibsted Grotesk, under the SIL Open Font License (see `app/fonts/LICENSE.txt`).
