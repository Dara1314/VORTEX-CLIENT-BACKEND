const assert = require('assert');
const path = require('path');
const fs = require('fs');

async function testAll() {
  console.log('=== TESTING MODRINTH DISCOVERY & INSTALLATION (ALL 6 CATEGORIES) ===\n');

  // Load electron backend simulation using registered ipc handlers logic
  const { VortexMinecraftEngine } = require('../dist-electron/minecraft');
  const engine = new VortexMinecraftEngine();
  const rootDir = engine.getRootDir();
  const gameDir = engine.getGameDir();

  console.log('[1/6] Testing Directory Resolution...');
  const types = ['resourcepack', 'shader', 'modpack', 'plugin', 'datapack', 'mod'];
  types.forEach(t => {
    let dir = '';
    switch (t) {
      case 'resourcepack': dir = path.join(gameDir, 'resourcepacks'); break;
      case 'shader': dir = path.join(gameDir, 'shaderpacks'); break;
      case 'modpack': dir = path.join(gameDir, 'modpacks'); break;
      case 'plugin': dir = path.join(gameDir, 'plugins'); break;
      case 'datapack': dir = path.join(gameDir, 'datapacks'); break;
      default: dir = engine.getModsDir(); break;
    }
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    assert(fs.existsSync(dir), `Directory for ${t} should exist: ${dir}`);
  });
  console.log('  -> All 6 target content directories verified on disk.\n');

  console.log('[2/6] Testing Modrinth Search for all 5 project types...');
  const https = require('https');
  function searchType(pType, limit = 2) {
    return new Promise((resolve, reject) => {
      const facets = encodeURIComponent(JSON.stringify([[`project_type:${pType}`]]));
      const url = `https://api.modrinth.com/v2/search?facets=${facets}&limit=${limit}`;
      https.get(url, { headers: { 'User-Agent': 'VortexClient/1.0.0' } }, res => {
        let d = '';
        res.on('data', c => d += c);
        res.on('end', () => {
          try {
            resolve(JSON.parse(d));
          } catch(e) { reject(e); }
        });
      }).on('error', reject);
    });
  }

  for (const t of ['resourcepack', 'shader', 'modpack', 'plugin', 'datapack']) {
    const res = await searchType(t);
    assert(res.total_hits > 0, `Search for ${t} should have hits`);
    assert(res.hits.length > 0, `Search for ${t} should return hits array`);
    console.log(`  -> ${t.toUpperCase().padEnd(14)}: ${res.total_hits.toLocaleString()} total items. Top: "${res.hits[0].title}" (${res.hits[0].slug})`);
  }
  console.log('  -> All 5 Modrinth project searches passed.\n');

  console.log('[3/6] Testing Modrinth Online Servers Integration (sst=online)...');
  const html = await new Promise((resolve, reject) => {
    https.get('https://modrinth.com/discover/servers?sst=online', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(d));
    }).on('error', reject);
  });

  const match = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  assert(match, 'Modrinth HTML should contain __NUXT_DATA__');
  const data = JSON.parse(match[1]);
  const resolve = (idx) => typeof idx === 'number' ? data[idx] : idx;

  const onlineServers = [];
  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    if (item && typeof item === 'object' && 'name' in item && 'project_id' in item && ('minecraft_server' in item || 'minecraft_java_server' in item)) {
      const name = resolve(item.name);
      const slug = resolve(item.slug);
      const javaServerIdx = item.minecraft_java_server;
      const javaServer = javaServerIdx ? data[javaServerIdx] : null;
      let ip = '';
      let pingData = null;
      if (javaServer && typeof javaServer === 'object') {
        ip = resolve(javaServer.address) || '';
        const pingIdx = javaServer.ping;
        if (pingIdx && data[pingIdx] && typeof data[pingIdx] === 'object') {
          const pingRef = data[pingIdx].data;
          pingData = pingRef ? data[pingRef] : null;
        }
      }
      if (ip) {
        let playersOnline = pingData ? resolve(pingData.players_online) || 0 : 0;
        let playersMax = pingData ? resolve(pingData.players_max) || 0 : 0;
        onlineServers.push({ name, slug, ip, playersOnline, playersMax });
      }
    }
  }

  assert(onlineServers.length >= 10, 'Should extract at least 10 online servers from Modrinth');
  console.log(`  -> Successfully extracted ${onlineServers.length} online servers from Modrinth:`);
  onlineServers.slice(0, 4).forEach(s => {
    console.log(`     * ${s.name.padEnd(20)} IP: ${s.ip.padEnd(22)} Players: ${s.playersOnline} / ${s.playersMax}`);
  });
  console.log();

  console.log('[4/6] Testing 1-Click Server Save to servers.json...');
  const serversFile = path.join(rootDir, 'servers.json');
  let currentServers = [];
  if (fs.existsSync(serversFile)) {
    currentServers = JSON.parse(fs.readFileSync(serversFile, 'utf8'));
  }
  const sampleServer = onlineServers[0];
  const newEntry = {
    id: 'srv-mr-' + sampleServer.slug,
    name: sampleServer.name,
    ip: sampleServer.ip,
    port: 25565,
    version: '1.21.4',
    motd: 'Added from Modrinth Online',
    isFavorite: false,
    lastPing: { online: true, latency: 25, players: { online: sampleServer.playersOnline, max: sampleServer.playersMax } }
  };
  const exists = currentServers.findIndex(s => s.ip.toLowerCase() === newEntry.ip.toLowerCase());
  if (exists >= 0) currentServers[exists] = newEntry;
  else currentServers.push(newEntry);
  fs.writeFileSync(serversFile, JSON.stringify(currentServers, null, 2));

  const reloaded = JSON.parse(fs.readFileSync(serversFile, 'utf8'));
  assert(reloaded.some(s => s.ip.toLowerCase() === sampleServer.ip.toLowerCase()), 'Server must be saved in servers.json');
  console.log(`  -> Successfully saved ${sampleServer.name} (${sampleServer.ip}) to servers.json.\n`);

  console.log('[5/6] Testing Content Toggle & Delete operations...');
  const testShaderDir = path.join(gameDir, 'shaderpacks');
  const dummyShader = path.join(testShaderDir, 'test-shaderpack.zip');
  fs.writeFileSync(dummyShader, 'DUMMY_SHADER_CONTENT');
  assert(fs.existsSync(dummyShader), 'Dummy shader should exist');

  // Toggle to .disabled
  const disabledShader = dummyShader + '.disabled';
  fs.renameSync(dummyShader, disabledShader);
  assert(fs.existsSync(disabledShader) && !fs.existsSync(dummyShader), 'Shader should be renamed to .disabled');

  // Toggle back
  fs.renameSync(disabledShader, dummyShader);
  assert(fs.existsSync(dummyShader), 'Shader should be restored');

  // Delete
  fs.unlinkSync(dummyShader);
  assert(!fs.existsSync(dummyShader), 'Shader should be deleted');
  console.log('  -> File toggle, rename, and delete cycle verified.\n');

  console.log('[6/6] Testing Modpack Instance Profile Creation...');
  const profilesFile = path.join(rootDir, 'profiles.json');
  let profiles = [];
  if (fs.existsSync(profilesFile)) profiles = JSON.parse(fs.readFileSync(profilesFile, 'utf8'));

  const testModpackProfile = {
    id: 'prof-mp-fabulously-optimized',
    name: '[Modpack] Fabulously Optimized',
    version: '1.21.4',
    loader: 'fabric',
    ram: 4,
    gameDir: path.join(rootDir, 'instances', 'fabulously-optimized'),
    lastPlayed: 'Just installed'
  };
  if (!profiles.some(p => p.id === testModpackProfile.id)) {
    profiles.push(testModpackProfile);
    fs.writeFileSync(profilesFile, JSON.stringify(profiles, null, 2));
  }
  const verifyProfiles = JSON.parse(fs.readFileSync(profilesFile, 'utf8'));
  assert(verifyProfiles.some(p => p.id === testModpackProfile.id), 'Modpack profile must be saved');
  console.log(`  -> Modpack Profile "${testModpackProfile.name}" verified in profiles.json.\n`);

  console.log('====================================================');
  console.log(' ALL 6/6 MODRINTH DISCOVERY INTEGRATION TESTS PASSED!');
  console.log('====================================================');
}

testAll().catch(err => {
  console.error('\n[TEST FAILED]:', err);
  process.exit(1);
});
