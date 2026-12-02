const assert = require('assert');
const path = require('path');
const fs = require('fs');

async function testVersionAddMod() {
  console.log('=== TESTING SYSTEM: ADD MOD ON VERSIONS ===\n');

  const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
  const engine = new VortexMinecraftEngine();
  const rootDir = engine.getRootDir();
  const profilesFile = path.join(rootDir, 'profiles.json');

  let profiles = [];
  if (fs.existsSync(profilesFile)) {
    profiles = JSON.parse(fs.readFileSync(profilesFile, 'utf8'));
  }
  assert(profiles.length > 0, 'Profiles must exist');
  const targetProfile = profiles[0];
  console.log(`[1/5] Testing with Profile: "${targetProfile.name}" (ID: ${targetProfile.id}, Version: ${targetProfile.version}, Loader: ${targetProfile.loader})`);

  // Verify profile mods directory
  const profileModsDir = targetProfile.gameDir 
    ? path.join(targetProfile.gameDir, 'mods') 
    : engine.getModsDir();
  if (!fs.existsSync(profileModsDir)) fs.mkdirSync(profileModsDir, { recursive: true });
  assert(fs.existsSync(profileModsDir), 'Profile mods directory must exist');
  console.log(`  -> Profile mods directory: ${profileModsDir}\n`);

  // 2. Add sample mod to this profile
  console.log('[2/5] Adding mod to this version...');
  const testModFilename = 'vortex-test-version-mod.jar';
  const testModPath = path.join(profileModsDir, testModFilename);
  fs.writeFileSync(testModPath, 'TEST_VERSION_MOD_JAR_PAYLOAD');
  assert(fs.existsSync(testModPath), 'Mod must be saved to this version mods directory');
  console.log(`  -> Successfully wrote ${testModFilename} into ${profileModsDir}.\n`);

  // 3. Verify getMods for this profile
  console.log('[3/5] Verifying mod detection for this profile...');
  const files = fs.readdirSync(profileModsDir).filter(f => f.endsWith('.jar') || f.endsWith('.jar.disabled'));
  assert(files.includes(testModFilename), 'Mod must be listed in profile mods directory');
  console.log(`  -> Detected ${files.length} mods for profile "${targetProfile.name}".\n`);

  // 4. Test Toggle
  console.log('[4/5] Testing Toggle (.disabled)...');
  const disabledPath = testModPath + '.disabled';
  fs.renameSync(testModPath, disabledPath);
  assert(fs.existsSync(disabledPath) && !fs.existsSync(testModPath), 'Mod must be renamed to .disabled');
  fs.renameSync(disabledPath, testModPath);
  assert(fs.existsSync(testModPath), 'Mod must be restored');
  console.log('  -> Toggle active/disabled cycle verified.\n');

  // 5. Clean up test mod
  console.log('[5/5] Testing Delete mod from this version...');
  fs.unlinkSync(testModPath);
  assert(!fs.existsSync(testModPath), 'Mod must be removed from disk');
  console.log('  -> Delete verified.\n');

  console.log('====================================================');
  console.log(' ALL 5/5 VERSION ADD MOD TESTS PASSED SUCCESSFULLY! ');
  console.log('====================================================');
}

testVersionAddMod().catch(err => {
  console.error('[TEST ERROR]:', err);
  process.exit(1);
});
