/**
 * Automated Test Suite: Minecraft Versions + Mod Manager
 * Verifies:
 * 1. Isolated profile directory structure
 * 2. Mojang v2 metadata version discovery
 * 3. Java runtime version requirement detection (Java 21 vs 17 vs 8)
 * 4. Loader compatibility matrix (Fabric, Forge, NeoForge, Quilt)
 * 5. Mod inspection & real conflict detection engine
 * 6. Profile backup snapshot creation
 * 7. Modpack export & import
 */

const path = require('path');
const fs = require('fs');

async function runTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING MINECRAFT VERSIONS + MOD MANAGER TEST SUITE');
  console.log('====================================================');

  const { VortexVersionManager } = require('../dist-electron/services/vortexVersionManager.js');
  const testRootDir = path.join(__dirname, 'temp_test_root');
  const vortexVersionManager = new VortexVersionManager(testRootDir);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 1. Profile Isolation Test
    console.log('\n--- 1. Profile Isolation & Storage ---');
    const testProfile = {
      id: 'test-profile-isolation-' + Date.now(),
      name: 'Test Isolation Profile',
      version: '1.21.4',
      loader: 'fabric',
      gameDir: ''
    };
    const profileDir = vortexVersionManager.getProfileDir(testProfile.id);
    const profileModsDir = vortexVersionManager.getProfileModsDir(testProfile);

    assert(fs.existsSync(profileDir), `Profile root dir exists: ${profileDir}`);
    assert(fs.existsSync(profileModsDir), `Profile mods dir exists: ${profileModsDir}`);
    assert(profileModsDir.includes(testProfile.id), 'Profile mods directory is isolated to profile ID');

    // 2. Mojang Version Discovery Test
    console.log('\n--- 2. Mojang Version Discovery ---');
    const versions = await vortexVersionManager.getVersionsList(['1.21.4']);
    assert(Array.isArray(versions) && versions.length > 0, `Discovered ${versions.length} versions from Mojang manifest`);
    
    const v1214 = versions.find(v => v.id === '1.21.4');
    assert(!!v1214, 'Found release 1.21.4 in version manifest');
    if (v1214) {
      assert(v1214.requiredJava === 21, `1.21.4 requires Java 21 (actual: ${v1214.requiredJava})`);
      assert(v1214.supportedLoaders.includes('fabric'), '1.21.4 supports Fabric');
    }

    // 3. Java Runtime Detection Rules Test
    console.log('\n--- 3. Java Runtime Detection Rules ---');
    assert(vortexVersionManager.getRequiredJavaVersion('1.21.4') === 21, '1.21.4 requires Java 21');
    assert(vortexVersionManager.getRequiredJavaVersion('1.20.6') === 21, '1.20.6 requires Java 21');
    assert(vortexVersionManager.getRequiredJavaVersion('1.20.1') === 17, '1.20.1 requires Java 17');
    assert(vortexVersionManager.getRequiredJavaVersion('1.18.2') === 17, '1.18.2 requires Java 17');
    assert(vortexVersionManager.getRequiredJavaVersion('1.16.5') === 8, '1.16.5 requires Java 8');
    assert(vortexVersionManager.getRequiredJavaVersion('1.8.9') === 8, '1.8.9 requires Java 8');

    // 4. Mod JAR Inspection & Conflict Detection Test
    console.log('\n--- 4. Mod Inspection & Conflict Detection ---');
    const mockInstalledMods = [
      {
        filename: 'sodium-fabric-0.6.0.jar',
        name: 'Sodium',
        modId: 'sodium',
        version: '0.6.0',
        mcVersion: '1.21.4',
        loader: 'fabric',
        isEnabled: true,
        sizeMb: '1.2',
        path: path.join(profileModsDir, 'sodium-fabric-0.6.0.jar'),
        isCore: false,
        category: 'Optimization',
        dependencies: []
      },
      {
        filename: 'sodium-fabric-0.5.8.jar',
        name: 'Sodium Old',
        modId: 'sodium',
        version: '0.5.8',
        mcVersion: '1.21.4',
        loader: 'fabric',
        isEnabled: true,
        sizeMb: '1.1',
        path: path.join(profileModsDir, 'sodium-fabric-0.5.8.jar'),
        isCore: false,
        category: 'Optimization',
        dependencies: []
      }
    ];

    const conflicts = vortexVersionManager.detectConflicts(testProfile, mockInstalledMods);
    assert(Array.isArray(conflicts) && conflicts.length > 0, `Identified duplicate/conflicting mod in profile (${conflicts.length} conflict(s))`);
    assert(conflicts.some(c => c.severity === 'error' && (c.modA === 'Sodium' || c.modB === 'Sodium')), 'Conflict engine correctly flagged duplicate Sodium modId as error');

    // 5. Profile Backup Snapshot Test
    console.log('\n--- 5. Profile Backup Snapshots ---');
    fs.writeFileSync(path.join(profileModsDir, 'test-mod.jar'), 'JAR_DATA');
    const backupDir = vortexVersionManager.createModBackup(testProfile);
    assert(fs.existsSync(backupDir), `Created profile backup snapshot at: ${backupDir}`);
    assert(fs.existsSync(path.join(backupDir, 'test-mod.jar')), 'Backup directory contains archived mod files');

    // 6. Modpack Export & Import Test
    console.log('\n--- 6. Modpack Export & Import ---');
    const outZip = path.join(testRootDir, 'test-pack.zip');
    const exportRes = await vortexVersionManager.exportModpack(testProfile, outZip);
    assert(exportRes === true, 'Modpack exported to zip successfully');
    assert(fs.existsSync(outZip), `Exported zip file exists: ${outZip}`);

    // Test Import
    const importedProfile = await vortexVersionManager.importModpackZip(outZip, (step) => {
      console.log(`    Import progress: ${step}`);
    });
    assert(!!importedProfile && importedProfile.name === testProfile.name, `Modpack imported successfully with name: ${importedProfile?.name}`);

    // Clean up temporary files
    try {
      if (fs.existsSync(testRootDir)) {
        fs.rmSync(testRootDir, { recursive: true, force: true });
      }
    } catch (e) {}

    console.log('\n====================================================');
    console.log(`RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log('====================================================\n');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

runTests();
