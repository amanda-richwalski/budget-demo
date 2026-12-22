// Runs the same tests against the buggy version and checks that they do their job:
// every test tagged @catches-bug must fail, and every other test must still pass.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const results = path.join('reports', 'buggy-results.json');
fs.rmSync(results, { force: true });

const cli = path.join(path.dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
spawnSync(process.execPath, [cli, 'test'], { stdio: 'inherit', env: { ...process.env, BUGS: '1' } });
if (!fs.existsSync(results)) { console.error('The test run did not finish.'); process.exit(1); }

const specs = [];
const walk = (suite) => { specs.push(...(suite.specs || [])); (suite.suites || []).forEach(walk); };
JSON.parse(fs.readFileSync(results, 'utf8')).suites.forEach(walk);

const caught = specs.filter((s) => s.tags.includes('catches-bug') && !s.ok);
const missed = specs.filter((s) => s.tags.includes('catches-bug') && s.ok);
const surprise = specs.filter((s) => !s.tags.includes('catches-bug') && !s.ok);
console.log(`\nPlanted bugs caught by ${caught.length} test runs.`);
missed.forEach((s) => console.error(`Missed a planted bug: ${s.title}`));
surprise.forEach((s) => console.error(`Failed unexpectedly: ${s.title}`));
process.exit(caught.length && !missed.length && !surprise.length ? 0 : 1);
