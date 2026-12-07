// Publish gate for candlebook.app (run by Netlify as the production "ignore" command, see netlify.toml).
// Every production deploy costs Netlify credits, so a push to main goes live only when its commit
// message contains [publish]. A merged pull request carries its title into the merge commit message,
// so putting [publish] in the PR title is enough. Exit 1 = build and publish; exit 0 = skip (no cost).
// Deploy previews and branch deploys are free and always build.
'use strict';
const { execFileSync } = require('child_process');

const context = process.env.CONTEXT || '';
if (context && context !== 'production') {
  console.log(`Publish gate: ${context} build, not a site publish. Building.`);
  process.exit(1);
}

const ref = /^[0-9a-f]{7,40}$/i.test(process.env.COMMIT_REF || '') ? process.env.COMMIT_REF : 'HEAD';
let message;
try {
  message = execFileSync('git', ['log', '-1', '--format=%B', ref], { encoding: 'utf8' });
} catch (e) {
  console.log('Publish gate: could not read the commit message, so publishing to be safe.');
  process.exit(1);
}

if (/\[publish\]/i.test(message)) {
  console.log('Publish gate: [publish] found in the commit message. Publishing candlebook.app.');
  process.exit(1);
}
console.log('Publish gate: no [publish] in the commit message, so candlebook.app is not republished (no credits used).');
console.log('To publish, merge a pull request whose title contains [publish].');
process.exit(0);
