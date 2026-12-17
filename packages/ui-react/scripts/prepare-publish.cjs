// Local npm lifecycle, no pnpm subprocess, global shell override or publish.
const { execFileSync } = require('node:child_process');
const { resolve, basename } = require('node:path');

const cwd = resolve(__dirname, '..');
const npmCli = process.env.npm_execpath;
if (!npmCli || basename(npmCli).toLowerCase() !== 'npm-cli.js') {
  throw new Error('Run this release gate using npm: npm run prepublishOnly (then npm publish when approved).');
}

// npm is already running through Node. Invoke its CLI directly rather than
// resolving a pnpm/npm.cmd shim inside a nested lifecycle shell.
const env = { ...process.env };
if (process.platform === 'win32') {
  env.npm_config_script_shell = process.env.ComSpec || 'cmd.exe';
}
function npm(args, capture = false) {
  return execFileSync(process.execPath, [npmCli, ...args], {
    cwd, env, encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
}

for (const script of ['clean', 'build', 'copy:styles']) npm(['run', script]);
const report = JSON.parse(npm(['pack', '--dry-run', '--json', '--ignore-scripts'], true));
const files = new Set(report[0]?.files?.map(file => file.path));
const required = ['package.json', 'README.md', 'dist/index.js', 'dist/index.cjs',
  'dist/index.d.ts', 'dist/styles/tokens.css'];
const missing = required.filter(file => !files.has(file));
if (missing.length) throw new Error('Package is missing: ' + missing.join(', '));
console.log('PASS: clean build and packed-file inspection (' + files.size + ' files).');
