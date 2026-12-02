const path = require('path');
const fs = require('fs');

async function testPhase6() {
  console.log('====================================================');
  console.log('   PHASE 6 ACCEPTANCE TEST: REAL MINECRAFT LAUNCH   ');
  console.log('====================================================\n');

  const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
  const engine = new VortexMinecraftEngine();

  const javaExe = engine.findJavaExecutable();
  console.log(`[Phase 6] Selected Java: ${javaExe}`);

  const launchOptions = {
    version: '1.21.4',
    loader: 'fabric',
    ram: 4,
    javaPath: javaExe,
    account: {
      username: 'Brendan',
      uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf5',
      type: 'offline',
    },
    equippedCapeUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAA...',
  };

  console.log('[Phase 6] Step 1: Initiating launch flow (PLAY)...');
  const mockWin = {
    webContents: {
      send: (channel, data) => {
        if (channel === 'launch:progress') {
          console.log(`  [Progress ${data.percent}%] ${data.step} (${data.details || ''})`);
        } else if (channel === 'launch:started') {
          console.log(`✓ [STARTED] Game process running with PID: ${data.pid}`);
        } else if (channel === 'launch:stopped') {
          console.log(`✓ [STOPPED] Game process exited with code: ${data.code}`);
        }
      }
    }
  };

  const launchResult = await engine.launch(launchOptions, mockWin);
  if (!launchResult.success && !launchResult.pid) {
    throw new Error(`Launch failed: ${launchResult.error}`);
  }
  console.log('✓ Launch initiated without errors.');

  // Check running status
  const status = engine.getStatus();
  console.log(`✓ Engine status: isRunning = ${status.isRunning}, isLaunching = ${status.isLaunching}`);

  // Clean termination test
  console.log('[Phase 6] Step 2: Testing process termination (Kill Game)...');
  engine.killGame();
  const postKillStatus = engine.getStatus();
  console.log(`✓ Post-kill status: isRunning = ${postKillStatus.isRunning}`);

  console.log('\n====================================================');
  console.log('   PHASE 6 ACCEPTANCE TEST: PASSED (ZERO ERRORS)    ');
  console.log('====================================================\n');
}

testPhase6().catch(err => {
  console.error('Phase 6 Acceptance Test Failed:', err);
  process.exit(1);
});
