const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

function createIco(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type 1 = ICO
  header.writeUInt16LE(count, 4); // Count

  const dirEntries = [];
  for (const item of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize);
    const w = item.width === 256 ? 0 : item.width;
    const h = item.height === 256 ? 0 : item.height;
    entry.writeUInt8(w, 0);
    entry.writeUInt8(h, 1);
    entry.writeUInt8(0, 2); // Colors (0 = >=8bpp)
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(item.buffer.length, 8); // Size of image data
    entry.writeUInt32LE(offset, 12); // Offset to image data
    dirEntries.push(entry);
    offset += item.buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers.map(p => p.buffer)]);
}

async function generateAllIcons() {
  const sourcePath = 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3/.user_uploaded/media_1795974926811_3c60a132.jpg';
  
  // Crop centered square 512x512
  const maskSvg = `<svg width="512" height="512">
    <rect x="0" y="0" width="512" height="512" rx="96" ry="96" fill="white" />
  </svg>`;

  const masterSquare = await sharp(sourcePath)
    .extract({ left: 256, top: 14, width: 512, height: 512 })
    .composite([{ input: Buffer.from(maskSvg), blend: 'dest-in' }])
    .png()
    .toBuffer();

  const sizes = [256, 128, 64, 48, 32, 16];
  const icoBuffers = [];

  for (const s of sizes) {
    const buf = await sharp(masterSquare)
      .resize(s, s, { fit: 'contain', kernel: 'lanczos3' })
      .png()
      .toBuffer();
    icoBuffers.push({ width: s, height: s, buffer: buf });
  }

  const icoData = createIco(icoBuffers);
  
  // Write to all target paths
  const targets = [
    'build/icon.ico',
    'public/favicon.ico'
  ];

  for (const t of targets) {
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t, icoData);
    console.log(`Wrote ${t} (${icoData.length} bytes, ${sizes.length} resolutions)`);
  }

  // Also write PNG versions
  const png512 = await sharp(masterSquare).resize(512, 512).png().toBuffer();
  const png256 = await sharp(masterSquare).resize(256, 256).png().toBuffer();
  const png128 = await sharp(masterSquare).resize(128, 128).png().toBuffer();
  const png32 = await sharp(masterSquare).resize(32, 32).png().toBuffer();

  fs.writeFileSync('build/icon.png', png512);
  console.log('Wrote build/icon.png (512x512)');

  fs.writeFileSync('public/logo512.png', png512);
  console.log('Wrote public/logo512.png (512x512)');

  fs.writeFileSync('public/logo.png', png512);
  console.log('Wrote public/logo.png (512x512)');

  fs.writeFileSync('src/assets/logo.png', png512);
  console.log('Wrote src/assets/logo.png (512x512)');

  fs.writeFileSync('public/favicon.png', png32);
  console.log('Wrote public/favicon.png (32x32)');
}

generateAllIcons().catch(err => {
  console.error(err);
  process.exit(1);
});
