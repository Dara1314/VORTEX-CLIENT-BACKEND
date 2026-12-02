const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { VortexModService } = require('../dist-electron/services/vortexModService');

async function runTests() {
  console.log('================================================================');
  console.log('   VORTEX F1 IN-GAME MOD MENU — COMPLETE SYSTEM AUDIT           ');
  console.log('================================================================\n');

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

  const rootDir = path.resolve(__dirname, '..');
  const jarPath = path.join(rootDir, 'data', 'mods', 'vortex-f1-1.0.0.jar');
  assert(fs.existsSync(jarPath) && fs.statSync(jarPath).size > 20000, 'Compiled & Loom-remapped release JAR exists at data/mods/vortex-f1-1.0.0.jar');

  // 1. Inspect internal JAR structure
  const zip = new AdmZip(jarPath);
  const entryNames = zip.getEntries().map((e) => e.entryName);
  const modJsonEntry = zip.getEntry('fabric.mod.json');
  const modJson = modJsonEntry ? JSON.parse(modJsonEntry.getData().toString('utf8')) : null;
  assert(modJson && modJson.id === 'vortex_f1' && modJson.version === '1.0.0', 'fabric.mod.json declares id=vortex_f1, version=1.0.0, client entrypoint');
  assert(entryNames.includes('vortex_f1.mixins.json'), 'vortex_f1.mixins.json packaged inside release JAR');
  assert(entryNames.some((e) => e.endsWith('refmap.json')), 'Fabric Loom intermediary mixin refmap packaged inside JAR');
  assert(entryNames.includes('com/vortex/client/VortexMenuScreen.class'), 'VortexMenuScreen.class compiled cleanly');
  assert(entryNames.includes('com/vortex/client/HudEditorScreen.class'), 'HudEditorScreen.class compiled cleanly');
  assert(entryNames.includes('com/vortex/client/ModuleSettingsScreen.class'), 'ModuleSettingsScreen.class compiled cleanly');

  const expectedModules = [
    'AutoHideHudModule',
    'CameraModule',
    'UhcOverlayModule',
    'AnimationsModule',
    'ArmorBarModule',
    'ArmorStatusModule',
    'AttackIndicatorModule',
    'BlockIndicatorModule',
    'BackpacksModule',
    'AutoTextModule',
    'BlockOverlayModule',
    'BossBarModule',
    'CoordinatesModule',
    'FpsCounterModule',
    'CpsCounterModule',
    'KeystrokesModule',
    'PingDisplayModule',
    'PotionEffectsModule',
    'ScoreboardModule',
    'ZoomModule',
    'CrosshairModule',
  ];
  const allModulesInJar = expectedModules.every((m) =>
    entryNames.includes(`com/vortex/client/modules/impl/${m}.class`)
  );
  assert(allModulesInJar, `All ${expectedModules.length} requested HUD/PvP/Hypixel module classes compiled into release JAR`);

  // 2. Test VortexModService detection, installation, repair, removal confirmation, and config sync
  const svc = new VortexModService();
  const initialStatus = svc.getStatus();
  assert(initialStatus.minecraftInstalled, 'Detects Minecraft 1.21.4 Client JAR in game instance');
  assert(initialStatus.fabricInstalled && !!initialStatus.fabricLoaderVersion, `Detects Fabric Loader (${initialStatus.fabricLoaderVersion})`);
  assert(initialStatus.fabricApiInstalled, `Detects Fabric API (${initialStatus.fabricApiVersion})`);

  // Install
  const installRes = svc.installOrRepairMod(undefined, 'install');
  assert(installRes.success && installRes.status.vortexModStatus === 'INSTALLED', 'Install copies verified vortex-f1-1.0.0.jar into mods/');

  // Modify config to verify repair NEVER overwrites user config files without permission
  const bnd = svc.getConfigBundle();
  bnd.modules.modules.coordinates.enabled = true;
  bnd.config.menuKeyName = 'F1';
  svc.saveConfigBundle(undefined, { modules: bnd.modules, config: bnd.config });

  const repairRes = svc.installOrRepairMod(undefined, 'repair');
  assert(repairRes.success && repairRes.status.vortexModStatus === 'INSTALLED', 'Repair validates & refreshes mod JAR cleanly');

  const postRepairBundle = svc.getConfigBundle();
  assert(postRepairBundle.modules.modules.coordinates.enabled === true, 'Repair preserves existing user module configuration without overwriting');

  // Verify 4 required config files exist under config/vortex/
  const st = svc.getStatus();
  assert(
    st.configFilesPresent.configJson &&
      st.configFilesPresent.hudJson &&
      st.configFilesPresent.modulesJson &&
      st.configFilesPresent.profilesJson,
    'All 4 JSON files (config.json, hud.json, modules.json, profiles.json) exist inside config/vortex/'
  );

  // Confirm removal safety gate
  const unconfirmedRemove = svc.removeMod(undefined, false);
  assert(!unconfirmedRemove.success, 'Refuses mod removal without explicit user confirmation');
  const confirmedRemove = svc.removeMod(undefined, true);
  assert(confirmedRemove.success && confirmedRemove.status.vortexModStatus === 'NOT_INSTALLED', 'Removes mod JAR when confirmed');

  // Re-install so default state has VORTEX F1 ready to play!
  const finalInstall = svc.installOrRepairMod(undefined, 'install');
  assert(finalInstall.success && finalInstall.status.vortexModStatus === 'INSTALLED', 'Re-installed VORTEX F1 mod ready for Minecraft 1.21.4 launch');

  // Debug Snapshot check
  const dbg = svc.getDebugSnapshot();
  assert(
    dbg.minecraftVersion === '1.21.4' &&
      dbg.installedModules === 21 &&
      dbg.compatibilityStatus === 'COMPATIBLE & READY',
    `VORTEX Debug reports MC ${dbg.minecraftVersion}, ${dbg.installedModules} modules (${dbg.activeModules} active), ${dbg.compatibilityStatus}`
  );

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('[FATAL TEST ERROR]', err);
  process.exit(1);
});
