// Runs in GitHub Actions after the working version fails its tests on main.
// Opens one bug issue with the failed tests, or comments on it if it is still open.
const fs = require('fs');

const LABEL = 'failing-tests';
const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SHA } = process.env;
const api = `${process.env.GITHUB_API_URL || 'https://api.github.com'}/repos/${GITHUB_REPOSITORY}`;
const runUrl = `https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;

function failedTests(file) {
  const failed = [];
  const walk = (suite, parents) => {
    // Playwright's top level is the file name, which is shown separately.
    const names = suite.title && suite.title !== suite.file ? [...parents, suite.title] : parents;
    for (const spec of suite.specs || []) {
      for (const test of spec.tests) {
        if (test.status !== 'unexpected') continue;
        const error = test.results.flatMap((r) => r.errors || [])[0];
        failed.push({
          name: [...names, spec.title].join(' > '),
          size: test.projectName,
          place: `tests/${spec.file}:${spec.line}`,
          // Remove terminal color codes, and keep the message short.
          message: (error?.message || 'No error message').replace(/\u001b\[[0-9;]*m/g, '').slice(0, 600),
        });
      }
    }
    (suite.suites || []).forEach((s) => walk(s, names));
  };
  const results = JSON.parse(fs.readFileSync(file, 'utf8'));
  results.suites.forEach((s) => walk(s, []));
  return failed;
}

function describe(failed) {
  const shown = failed.slice(0, 20);
  const list = shown.map((t) =>
    `**\`${t.name}\`** (${t.size}, \`${t.place}\`)\n\n~~~~text\n${t.message}\n~~~~`);
  if (failed.length > shown.length) list.push(`And ${failed.length - shown.length} more in the report.`);
  return list.join('\n\n');
}

async function github(path, method = 'GET', body) {
  const res = await fetch(api + path, {
    method,
    headers: {
      authorization: `Bearer ${GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function main() {
  const failed = failedTests(process.argv[2]);
  if (!failed.length) throw new Error('The test step failed, but no failed test was found in the results.');

  const count = `${failed.length} failed test ${failed.length === 1 ? 'run' : 'runs'}`;
  const evidence = `[Test run and report](${runUrl}) for commit ${GITHUB_SHA}. The report is under Artifacts for 30 days.`;
  const [open] = await github(`/issues?state=open&labels=${LABEL}&per_page=1`);

  if (open) {
    await github(`/issues/${open.number}/comments`, 'POST', {
      body: `The tests failed again on \`main\`, with ${count}.\n\n${describe(failed)}\n\n${evidence}`,
    });
    console.log(`Commented on issue #${open.number}.`);
    return;
  }
  const issue = await github('/issues', 'POST', {
    title: `Bug: ${count} on main`,
    labels: ['bug', LABEL],
    body: [
      '### What happened?', `The automated tests found a problem on \`main\`, with ${count}. The live site was not updated.`,
      '### Failed tests', describe(failed),
      '### Steps to reproduce', '1. Check out the commit below\n2. Run `npm ci`, then `npx playwright install chromium`\n3. Run `npm test`',
      '### Evidence', evidence,
      '### Still to add', 'Severity and area, after someone has looked at the failure.',
    ].join('\n\n'),
  });
  console.log(`Opened issue #${issue.number}.`);
}

main().catch((error) => { console.error(error.message); process.exit(1); });
