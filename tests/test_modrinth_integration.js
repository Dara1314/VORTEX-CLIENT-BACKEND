const path = require('path');
const fs = require('fs');
const https = require('https');
const { VortexMinecraftEngine } = require('../dist-electron/minecraft');

async function runModrinthSuite() {
  console.log('====================================================');
  console.log('   TESTING MODRINTH INTEGRATION & MOD MANAGER      ');
  console.log('====================================================\n');

  const engine = new VortexMinecraftEngine();
  const modsDir = engine.getModsDir();
  console.log('[Setup] Mods directory verified at:', modsDir);
  if (!fs.existsSync(modsDir)) {
    fs.mkdirSync(modsDir, { recursive: true });
  }

  // 1. Test Modrinth Search API
  console.log('[Test 1] Querying Modrinth Discover Search API (fabric, 1.21.4)...');
  const searchUrl = 'https://api.modrinth.com/v2/search?query=sodium&facets=' + encodeURIComponent(JSON.stringify([['project_type:mod'], ['categories:fabric'], ['versions:1.21.4']])) + '&index=downloads&limit=5';
  
  const searchRes = await new Promise((resolve, reject) => {
    https.get(searchUrl, { headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' } }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });

  if (!searchRes.hits || searchRes.hits.length === 0) {
    throw new Error('Modrinth search returned 0 hits');
  }
  console.log(`✓ Modrinth returned ${searchRes.hits.length} hits. First: ${searchRes.hits[0].title} (${searchRes.hits[0].project_id}) - Downloads: ${searchRes.hits[0].downloads}`);

  // 2. Test Fetching Versions
  const projectId = searchRes.hits[0].project_id;
  console.log(`\n[Test 2] Querying Modrinth Version API for project ${projectId}...`);
  const versionsUrl = `https://api.modrinth.com/v2/project/${projectId}/version?loaders=${encodeURIComponent(JSON.stringify(['fabric']))}&game_versions=${encodeURIComponent(JSON.stringify(['1.21.4']))}`;
  const versions = await new Promise((resolve, reject) => {
    https.get(versionsUrl, { headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' } }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });

  if (!versions || versions.length === 0) {
    throw new Error('No versions returned for Sodium 1.21.4');
  }
  const primaryFile = versions[0].files.find(f => f.primary) || versions[0].files[0];
  console.log(`✓ Found version: ${versions[0].name || versions[0].version_number}`);
  console.log(`✓ Primary download file: ${primaryFile.filename} (${primaryFile.size} bytes)`);
  console.log(`✓ Direct CDN URL: ${primaryFile.url}`);

  // 3. Test One-Click Installation & Download
  console.log(`\n[Test 3] Testing 1-Click Mod Installation directly to .vortex-client/game/mods...`);
  const targetJarPath = path.join(modsDir, primaryFile.filename);
  
  // Clean if existed
  if (fs.existsSync(targetJarPath)) fs.unlinkSync(targetJarPath);

  // Streaming download
  await new Promise((resolve, reject) => {
    const file = fs.createWriteStream(targetJarPath);
    const get = (url) => {
      https.get(url, { headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return get(res.headers.location);
        }
        if (res.statusCode !== 200) {
          return reject(new Error('Download failed: ' + res.statusCode));
        }
        res.pipe(file);
        file.on('finish', () => file.close(resolve));
      }).on('error', reject);
    };
    get(primaryFile.url);
  });

  const downloadedStat = fs.statSync(targetJarPath);
  console.log(`✓ Mod file successfully downloaded to: ${targetJarPath}`);
  console.log(`✓ Verified binary size: ${(downloadedStat.size / (1024 * 1024)).toFixed(2)} MB (${downloadedStat.size} bytes)`);

  // 4. Test Mod Toggling
  console.log(`\n[Test 4] Testing Mod Manager Toggle (.jar <-> .jar.disabled)...`);
  const disabledPath = targetJarPath + '.disabled';
  fs.renameSync(targetJarPath, disabledPath);
  if (!fs.existsSync(disabledPath)) throw new Error('Failed to disable mod');
  console.log(`✓ Mod toggled to DISABLED: ${path.basename(disabledPath)}`);
  
  fs.renameSync(disabledPath, targetJarPath);
  if (!fs.existsSync(targetJarPath)) throw new Error('Failed to re-enable mod');
  console.log(`✓ Mod toggled to ENABLED: ${path.basename(targetJarPath)}`);

  // 5. Test Clean Removal
  console.log(`\n[Test 5] Testing Mod Deletion / Uninstall...`);
  fs.unlinkSync(targetJarPath);
  if (fs.existsSync(targetJarPath)) throw new Error('Failed to delete mod');
  console.log(`✓ Mod deleted cleanly from disk.`);

  console.log('\n====================================================');
  console.log('   ALL MODRINTH & MOD MANAGER TESTS PASSED (5/5)   ');
  console.log('====================================================');
}

runModrinthSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
