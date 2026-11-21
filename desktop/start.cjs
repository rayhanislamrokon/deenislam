const { spawn } = require('node:child_process');
const path = require('node:path');
const electron = require('electron');

// Some development hosts set this for their own Electron-based tooling.
// The desktop application needs Electron's application runtime instead.
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
console.log('[desktop] Starting Deen Islam...');
const target = process.argv.includes('--auth-smoke') ? path.join(__dirname, 'auth-smoke.cjs')
  : process.argv.includes('--content-smoke') ? path.join(__dirname, 'content-smoke.cjs')
  : process.argv.includes('--api-smoke') ? path.join(__dirname, 'api-smoke.cjs')
  : process.argv.includes('--parity') ? path.join(__dirname, 'parity-smoke.cjs')
  : process.argv.includes('--smoke') ? path.join(__dirname, 'smoke.cjs') : __dirname;
const child = spawn(electron, [target, ...process.argv.slice(2).filter(arg => arg === '--production-api')], {
  cwd: __dirname, env, stdio: 'inherit', windowsHide: false,
});
child.on('error', error => { console.error(error); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
