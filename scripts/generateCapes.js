const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createPng(width, height, pixelFn) {
  // Raw RGBA scanlines: 1 filter byte (0) + 4 bytes per pixel
  const lineSize = 1 + width * 4;
  const rawData = Buffer.alloc(lineSize * height);

  for (let y = 0; y < height; y++) {
    const lineOffset = y * lineSize;
    rawData[lineOffset] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const pxOffset = lineOffset + 1 + x * 4;
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  function makeChunk(type, data) {
    const len = data.length;
    const buf = Buffer.alloc(12 + len);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4, 4, 'ascii');
    data.copy(buf, 8);
    // CRC calculation
    const crc = crc32(buf.slice(4, 8 + len));
    buf.writeUInt32BE(crc >>> 0, 8 + len);
    return buf;
  }

  function crc32(buf) {
    let crc = -1;
    for (let i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
    }
    return (crc ^ (-1)) >>> 0;
  }

  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c;
  }

  const ihdr = makeChunk('IHDR', ihdrData);
  const idat = makeChunk('IDAT', compressed);
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

const outDir = path.join(__dirname, '..', 'src', 'assets', 'capes');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

// 1. Vortex Cape (Purple Swirl)
// Standard MC Cape is 64x32
const vortexBuf = createPng(64, 32, (x, y, w, h) => {
  // Cape front/back area in Minecraft texture layout:
  // Back is at x: 1..10, y: 1..16; Front is at x: 12..21, y: 1..16
  const cx = 6, cy = 9;
  const dx = x - cx, dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  const swirl = Math.sin(angle * 3 - dist * 0.8);

  if (x >= 1 && x <= 22 && y >= 1 && y <= 16) {
    // Deep purple base with bright swirling vortex
    const intensity = Math.max(0, Math.min(1, 0.5 + 0.5 * swirl - dist * 0.05));
    const r = Math.floor(168 * intensity + 30);
    const g = Math.floor(85 * intensity * 0.5 + 10);
    const b = Math.floor(247 * intensity + 60);
    return [Math.min(255, r), Math.min(255, g), Math.min(255, b), 255];
  }
  return [25, 20, 45, 255];
});
fs.writeFileSync(path.join(outDir, 'vortex-cape.png'), vortexBuf);

// 2. Galaxy Cape
const galaxyBuf = createPng(64, 32, (x, y) => {
  if (x >= 1 && x <= 22 && y >= 1 && y <= 16) {
    const isStar = ((x * 17 + y * 23) % 19 === 0);
    if (isStar) return [255, 255, 255, 255];
    const grad = (x + y) / 38;
    return [Math.floor(80 * grad + 20), Math.floor(40 * grad), Math.floor(180 * grad + 70), 255];
  }
  return [15, 10, 35, 255];
});
fs.writeFileSync(path.join(outDir, 'galaxy-cape.png'), galaxyBuf);

// 3. Neon Wings Cape
const neonBuf = createPng(64, 32, (x, y) => {
  if (x >= 1 && x <= 22 && y >= 1 && y <= 16) {
    const isWing = Math.abs(x - 6) === Math.floor(y * 0.5);
    if (isWing) return [34, 197, 94, 255]; // neon green
    return [236, 72, 153, 255]; // neon pink
  }
  return [20, 15, 30, 255];
});
fs.writeFileSync(path.join(outDir, 'neon-wings.png'), neonBuf);

// 4. Shadow Cape
const shadowBuf = createPng(64, 32, (x, y) => {
  if (x >= 1 && x <= 22 && y >= 1 && y <= 16) {
    const v = Math.floor(30 + ((x * y) % 25));
    return [v, v, v + 10, 255];
  }
  return [10, 10, 15, 255];
});
fs.writeFileSync(path.join(outDir, 'shadow-cape.png'), shadowBuf);

console.log('All 4 Minecraft cape textures generated successfully in src/assets/capes!');
