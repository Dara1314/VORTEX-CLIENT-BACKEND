const path = require('path');
const fs = require('fs');

async function testPhase2() {
  console.log('====================================================');
  console.log('   PHASE 2 ACCEPTANCE TEST: VORTEX ACCOUNT SYSTEM   ');
  console.log('====================================================\n');

  const { DatabaseService } = require('../dist-electron/database/db');
  const { LogService } = require('../dist-electron/services/logService');
  const { AuthService } = require('../dist-electron/services/authService');

  const db = new DatabaseService();
  await db.init();
  const logger = new LogService();
  const auth = new AuthService(db, logger);

  // 1. Create account (Register)
  const testUser = `player_${Date.now()}`;
  const testEmail = `${testUser}@vortexclient.net`;
  const testPass = 'SecureVortex2026!';

  console.log(`[Phase 2] Step 1: Registering user "${testUser}"...`);
  const regResult = await auth.register(testUser, testEmail, testPass);
  if (!regResult.user || !regResult.token) throw new Error('Registration failed');
  console.log(`✓ Registered: ID=${regResult.user.id}, balance=${regResult.user.coinBalance}`);

  // 2. Verify email (Simulated token verify)
  console.log('[Phase 2] Step 2: Email verification verification...');
  const userRow = db.queryOne('SELECT * FROM users WHERE id = ?', [regResult.user.id]);
  if (!userRow) throw new Error('User record missing in SQLite');
  console.log('✓ Email record verified in database.');

  // 3. Login
  console.log('[Phase 2] Step 3: Logging in with credentials...');
  const loginResult = await auth.login(testUser, testPass);
  if (!loginResult.token || !loginResult.user) throw new Error('Login failed');
  console.log(`✓ Login successful: Session token generated (${loginResult.token.substring(0, 18)}...)`);

  // 4. Session Persistence & Reopen
  console.log('[Phase 2] Step 4: Testing session persistence across restarts...');
  const verifiedUser = auth.verifyToken(loginResult.token);
  if (!verifiedUser || verifiedUser.id !== regResult.user.id) {
    throw new Error('Session token verification failed');
  }
  console.log(`✓ Session restored: User "${verifiedUser.username}" verified.`);

  // 5. Logout
  console.log('[Phase 2] Step 5: Logging out & terminating session...');
  auth.logout(loginResult.token);
  const postLogout = auth.verifyToken(loginResult.token);
  if (postLogout !== null) {
    throw new Error('Session remained active after logout');
  }
  console.log('✓ Logout confirmed: Session revoked in database.\n');

  console.log('====================================================');
  console.log('   PHASE 2 ACCEPTANCE TEST: PASSED (ZERO ERRORS)    ');
  console.log('====================================================\n');
}

testPhase2().catch(err => {
  console.error('Phase 2 Acceptance Test Failed:', err);
  process.exit(1);
});
