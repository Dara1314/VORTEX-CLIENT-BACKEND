const asar = require('@electron/asar');
const fs = require('fs');
const path = require('path');

async function main() {
  const stagingDir = path.join(__dirname, '../staging_app');
  if (fs.existsSync(stagingDir)) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
  fs.mkdirSync(stagingDir, { recursive: true });

  // 1. Extract existing production node_modules from app.asar
  console.log('Extracting existing production node_modules...');
  const existingAsar = path.join(__dirname, '../release/win-unpacked/resources/app.asar');
  asar.extractAll(existingAsar, stagingDir);

  // 2. Overwrite dist and dist-electron with workspace versions
  console.log('Copying updated dist and dist-electron...');
  fs.cpSync(path.join(__dirname, '../dist'), path.join(stagingDir, 'dist'), { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, '../dist-electron'), path.join(stagingDir, 'dist-electron'), { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, '../build'), path.join(stagingDir, 'build'), { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, '../public'), path.join(stagingDir, 'public'), { recursive: true, force: true });
  if (fs.existsSync(path.join(__dirname, '../data'))) {
    fs.cpSync(path.join(__dirname, '../data'), path.join(stagingDir, 'data'), { recursive: true, force: true });
  }
  fs.copyFileSync(path.join(__dirname, '../package.json'), path.join(stagingDir, 'package.json'));

  // 3. Create fresh app.asar
  const destAsar1 = path.join(__dirname, '../release/win-unpacked/resources/app.asar');
  console.log(`Packing into ${destAsar1}...`);
  await asar.createPackage(stagingDir, destAsar1);

  const destAsar2 = 'C:/Users/rosv2/AppData/Local/Temp/vortex-build/win-unpacked/resources/app.asar';
  if (fs.existsSync(path.dirname(destAsar2))) {
    console.log(`Packing into ${destAsar2}...`);
    await asar.createPackage(stagingDir, destAsar2);
  }

  // Clean staging
  fs.rmSync(stagingDir, { recursive: true, force: true });
  console.log('Done! Fresh app.asar created successfully.');
}

main().catch(err => {
  console.error('Failed to repack asar:', err);
  process.exit(1);
});
