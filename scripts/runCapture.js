const { spawn } = require('child_process');
const path = require('path');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const electronExe = path.join(__dirname, '..', 'node_modules', 'electron', 'dist', 'electron.exe');
const scriptToRun = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, 'testCaptureVersionsAddMod.js');
const child = spawn(electronExe, [scriptToRun], {
  env,
  stdio: 'inherit'
});

child.on('exit', (code) => {
  console.log('Capture exited with code:', code);
  process.exit(code || 0);
});
