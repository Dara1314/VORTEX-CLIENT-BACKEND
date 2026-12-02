const path = require('path');
const fs = require('fs');
const os = require('os');
const { VortexVersionManager } = require('../dist-electron/services/vortexVersionManager');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');

async function runFabricSuite() {
  console.log('====================================================');
  console.log('    VORTEX CLIENT FABRIC LOADER TEST SUITE          ');
  console.log('====================================================\n');

  const rootDir = path.join(os.homedir(), '.vortex-client');
  const vm = new VortexVersionManager(rootDir);
  const engine = new VortexMinecraftEngine();
  const results = [];

  function record(test, pass, details = '') {
    results.push({ test, pass, details });
    const mark = pass ? '✓ PASS' : '✗ FAIL';
    console.log(`[${mark}] ${test.padEnd(45)} ${details ? `(${details})` : ''}`);
  }

  // 1. Fabric Game Versions API (Official Meta)
  try {
    const gameVers = await vm.getFabricGameVersions();
    record('Fabric Meta: Game Versions Discovery', gameVers.length >= 10, `Found ${gameVers.length} supported versions`);
    const has1214 = gameVers.some(g => g.version === '1.21.4');
    record('Fabric Meta: Minecraft 1.21.4 Support', has1214, 'Minecraft 1.21.4 supported');
  } catch (e) {
    record('Fabric Meta: Game Versions Discovery', false, e.message);
  }

  // 2. Fabric Loader Versions for 1.21.4
  let latestLoader = '';
  try {
    const loaders = await vm.getFabricLoaderVersions('1.21.4');
    record('Fabric Meta: Loader Versions for 1.21.4', loaders.length >= 5, `Found ${loaders.length} loaders`);
    latestLoader = loaders[0]?.version || '0.20.1';
    record('Fabric Meta: Stable Loader Resolved', loaders.some(l => l.stable), `Recommended: ${latestLoader}`);
  } catch (e) {
    record('Fabric Meta: Loader Versions for 1.21.4', false, e.message);
  }

  // 3. Install Fabric Loader (Manifest Generation)
  try {
    const installRes = await vm.installFabricLoader('1.21.4', latestLoader || '0.20.1', (step, pct) => {});
    record('Fabric Installer: Profile Manifest Generation', installRes.success, `Version ID: ${installRes.versionId}`);
    const jsonFile = path.join(installRes.profileDir, `${installRes.versionId}.json`);
    record('Fabric Installer: Profile JSON Verified', fs.existsSync(jsonFile), jsonFile);
  } catch (e) {
    record('Fabric Installer: Profile Manifest Generation', false, e.message);
  }

  // 4. Fabric API Compatibility & Detection
  const testProfile = {
    id: 'test-fabric-audit-' + Date.now(),
    name: 'Fabric Audit Profile',
    version: '1.21.4',
    loader: 'fabric',
    ram: 4,
  };

  try {
    // Initial check (should be missing)
    const initialCheck = await vm.checkFabricApiInstalled(testProfile);
    record('Fabric API: Missing State Detection', !initialCheck.isInstalled, 'Correctly detected missing Fabric API');

    // Install Fabric API from Modrinth
    const apiInstall = await vm.installFabricApi(testProfile, (status, pct) => {});
    record('Fabric API: Modrinth Download & Install', apiInstall.success, `Installed: ${apiInstall.filename}`);

    // Post-check (should be installed)
    const postCheck = await vm.checkFabricApiInstalled(testProfile);
    record('Fabric API: Active Verification', postCheck.isInstalled && !!postCheck.filename, `Version: ${postCheck.version}`);
  } catch (e) {
    record('Fabric API: Installation & Health', false, e.message);
  }

  // 5. Incompatible Mod Detection (Forge mod in Fabric profile)
  try {
    const modsDir = vm.getProfileModsDir(testProfile);
    // Write fake forge mod
    const fakeForgeJar = path.join(modsDir, 'test-forge-mod.jar');
    const AdmZip = require('adm-zip');
    const zip = new AdmZip();
    zip.addFile('META-INF/mods.toml', Buffer.from('modId="forge_test"\nloader="forge"\n'), 'utf8');
    zip.writeZip(fakeForgeJar);

    const inspectedMods = fs.readdirSync(modsDir)
      .filter(f => f.endsWith('.jar'))
      .map(f => vm.inspectModJar(path.join(modsDir, f)))
      .filter(Boolean);

    const conflicts = vm.detectConflicts(testProfile, inspectedMods);
    const hasForgeConflict = conflicts.some(c => c.reason.includes('requires FORGE loader') || c.reason.includes('FABRIC'));
    record('Mod Compatibility: Forge/Fabric Mismatch Detection', hasForgeConflict, 'Flagged Forge mod in Fabric profile');

    // Cleanup fake jar
    try { fs.unlinkSync(fakeForgeJar); } catch {}
  } catch (e) {
    record('Mod Compatibility: Forge/Fabric Mismatch', false, e.message);
  }

  // 6. Java 21 Compatibility Check for 1.21.4
  try {
    const javaReq = vm.getRequiredJavaVersion('1.21.4');
    const javaExe = engine.findJavaExecutable();
    const javaCheck = engine.validateJava(javaExe);
    record('Java Runtime: JVM 21 Compatibility Check', javaReq === 21 && javaCheck.valid, `Required: Java ${javaReq}, Detected: ${javaCheck.version}`);
  } catch (e) {
    record('Java Runtime: Compatibility Check', false, e.message);
  }

  // Clean test profile mods dir
  try {
    const pDir = vm.getProfileDir(testProfile.id);
    fs.rmSync(pDir, { recursive: true, force: true });
  } catch {}

  console.log('\n====================================================');
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`TOTAL FABRIC TESTS: ${results.length} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log(`SUITE RESULT: ${failed === 0 ? 'FABRIC SYSTEM OPERATIONAL (PASS)' : 'FAILURES DETECTED'}`);
  console.log('====================================================');

  return failed === 0;
}

runFabricSuite().then(ok => process.exit(ok ? 0 : 1));
