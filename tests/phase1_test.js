const { spawn } = require('child_process');
const path = require('path');

function runInstance(runNumber) {
  return new Promise((resolve, reject) => {
    console.log(`[Phase 1 Test] Starting Launcher Instance #${runNumber}...`);
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;

    const electronExe = path.join(__dirname, '..', 'node_modules', 'electron', 'dist', 'electron.exe');
    const child = spawn(electronExe, [path.join(__dirname, '..', 'scripts', 'testCaptureHome.js')], {
      env,
      stdio: 'pipe'
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', d => stdout += d.toString());
    child.stderr.on('data', d => stderr += d.toString());

    child.on('exit', (code) => {
      console.log(`[Phase 1 Test] Instance #${runNumber} exited with code: ${code}`);
      if (code === 0 && stdout.includes('[HOME TAB CAPTURED]')) {
        resolve({ success: true, stdout });
      } else {
        reject(new Error(`Instance #${runNumber} failed: code=${code}, stderr=${stderr}`));
      }
    });
  });
}

async function verifyPhase1() {
  console.log('====================================================');
  console.log('   PHASE 1 ACCEPTANCE TEST: OPEN -> CLOSE -> REOPEN ');
  console.log('====================================================\n');

  // First launch
  await runInstance(1);
  console.log('✓ Run 1: Dashboard loaded & closed cleanly.\n');

  // Second launch (reopen)
  await runInstance(2);
  console.log('✓ Run 2: Reopened successfully, dashboard loaded & closed cleanly.\n');

  console.log('====================================================');
  console.log('   PHASE 1 ACCEPTANCE TEST: PASSED (ZERO ERRORS)    ');
  console.log('====================================================\n');
}

verifyPhase1().catch(err => {
  console.error('Phase 1 Acceptance Test Failed:', err);
  process.exit(1);
});
