const https = require('https');
const fs = require('fs');
const path = require('path');

async function searchModrinth(query = '', loader = 'fabric', version = '1.21.4', limit = 5) {
  const facets = [['project_type:mod']];
  if (loader && loader !== 'all') {
    facets.push([`categories:${loader.toLowerCase()}`]);
  }
  if (version && version !== 'all') {
    facets.push([`versions:${version}`]);
  }

  const encodedFacets = encodeURIComponent(JSON.stringify(facets));
  const url = `https://api.modrinth.com/v2/search?query=${encodeURIComponent(query)}&facets=${encodedFacets}&index=downloads&limit=${limit}`;

  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function getModVersions(projectIdOrSlug, loader = 'fabric', version = '1.21.4') {
  let url = `https://api.modrinth.com/v2/project/${encodeURIComponent(projectIdOrSlug)}/version`;
  const params = [];
  if (loader && loader !== 'all') {
    params.push(`loaders=${encodeURIComponent(JSON.stringify([loader.toLowerCase()]))}`);
  }
  if (version && version !== 'all') {
    params.push(`game_versions=${encodeURIComponent(JSON.stringify([version]))}`);
  }
  if (params.length > 0) {
    url += '?' + params.join('&');
  }

  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'VortexClient/1.0.0 (contact@vortexclient.net)' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function main() {
  console.log('Testing Modrinth Search (Optimization & Fabric for 1.21.4)...');
  const res = await searchModrinth('sodium', 'fabric', '1.21.4', 2);
  console.log(`Hits returned: ${res.hits.length}`);
  if (res.hits.length > 0) {
    const mod = res.hits[0];
    console.log(`Mod: ${mod.title} (${mod.project_id}) - Downloads: ${mod.downloads}`);
    console.log('Fetching versions for', mod.project_id);
    const versions = await getModVersions(mod.project_id, 'fabric', '1.21.4');
    console.log(`Found ${versions.length} versions`);
    if (versions.length > 0) {
      const primaryFile = versions[0].files.find(f => f.primary) || versions[0].files[0];
      console.log(`Primary File: ${primaryFile.filename} (${primaryFile.size} bytes)`);
      console.log(`Download URL: ${primaryFile.url}`);
    }
  }
  console.log('Modrinth API test completed successfully!');
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
