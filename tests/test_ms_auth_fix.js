const axios = require('axios');
const { DatabaseService } = require('../dist-electron/database/db');
const { MicrosoftAuthManager } = require('../dist-electron/services/microsoftAuthManager');

async function testMicrosoftAuthFix() {
  console.log('================================================================');
  console.log('   VORTEX CLIENT — MICROSOFT AUTHENTICATION FIX TEST            ');
  console.log('================================================================\n');

  const db = new DatabaseService();
  await db.init();
  const msAuth = new MicrosoftAuthManager(db);

  let passed = 0;
  let failed = 0;
  function assert(cond, label) {
    if (cond) {
      console.log(`[PASS] ${label}`);
      passed++;
    } else {
      console.error(`[FAIL] ${label}`);
      failed++;
      process.exitCode = 1;
    }
  }

  // 1. Default mode uses official Mojang client ID with login.live.com (no custom Azure app needed)
  assert(msAuth.hasCustomAzureClientId() === false, 'hasCustomAzureClientId() is false by default');
  const authUrl = msAuth.getLiveAuthorizeUrl();
  assert(
    authUrl.startsWith('https://login.live.com/oauth20_authorize.srf') &&
      authUrl.includes('client_id=00000000402b5328') &&
      authUrl.includes('scope=service%3A%3Auser.auth.xboxlive.com%3A%3AMBI_SSL') &&
      authUrl.includes('prompt=select_account'),
    'Live OAuth authorize URL matches official Mojang endpoint & parameters'
  );

  // 2. Verify live Microsoft login endpoint returns HTTP 200 (not AADSTS700016)
  const resp = await axios.get(authUrl, { timeout: 10000 });
  const bodyStr = typeof resp.data === 'string' ? resp.data : '';
  assert(resp.status === 200 && !bodyStr.includes('AADSTS700016'), 'Microsoft login.live.com endpoint returns HTTP 200 cleanly without AADSTS700016');

  // 3. Verify accounts preserve both accountType and type cleanly
  const { accounts } = msAuth.getAccounts();
  assert(Array.isArray(accounts) && accounts.length > 0 && !!accounts[0].type, 'getAccounts() normalizes .type and .accountType for UI & game launch');

  // 4. Verify calling startMicrosoftDeviceAuth without custom client ID fails cleanly instead of hitting wrong AAD tenant
  let caughtExpected = false;
  try {
    await msAuth.startMicrosoftDeviceAuth();
  } catch (err) {
    caughtExpected = !err.message.includes('AADSTS700016') && err.message.includes('startInteractiveMicrosoftAuth');
  }
  assert(caughtExpected, 'startMicrosoftDeviceAuth() guards cleanly when using default login.live.com client ID');

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

testMicrosoftAuthFix().catch((err) => {
  console.error('[FATAL TEST ERROR]', err);
  process.exit(1);
});
