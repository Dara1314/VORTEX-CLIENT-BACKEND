const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createPng(width, height, pixelFn) {
  const lineSize = 1 + width * 4;
  const rawData = Buffer.alloc(lineSize * height);

  for (let y = 0; y < height; y++) {
    const lineOffset = y * lineSize;
    rawData[lineOffset] = 0;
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
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 6;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  function makeChunk(type, data) {
    const len = data.length;
    const buf = Buffer.alloc(12 + len);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4, 4, 'ascii');
    data.copy(buf, 8);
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

// JING HOY Dragon Cape (64x32 standard Minecraft Cape format)
const jingHoyBuf = createPng(64, 32, (x, y) => {
  if (x >= 1 && x <= 22 && y >= 1 && y <= 16) {
    // Gold borders
    if (x === 1 || x === 22 || y === 1 || y === 16) {
      return [234, 179, 8, 255]; // Gold
    }
    // 'JING' row at y: 3..5
    if (y >= 3 && y <= 5 && (x >= 4 && x <= 19)) {
      return [250, 204, 21, 255]; // Bright gold text
    }
    // Dragon 'S' curve in center: y: 6..12
    if (y >= 6 && y <= 12) {
      const isDragonS = (y === 6 && x >= 8 && x <= 15) ||
                        (y === 7 && (x === 8 || x === 15)) ||
                        (y === 8 && x >= 8 && x <= 14) ||
                        (y === 9 && (x === 14 || x === 15)) ||
                        (y === 10 && x >= 8 && x <= 15) ||
                        (y === 11 && x === 8) ||
                        (y === 12 && x >= 8 && x <= 14);
      if (isDragonS) {
        return [234, 179, 8, 255]; // Golden dragon scales
      }
      // Green cloud accents
      if ((x === 5 || x === 6 || x === 17 || x === 18) && (y === 7 || y === 11)) {
        return [45, 212, 191, 255]; // Teal cloud
      }
    }
    // 'HOY' row at y: 13..15
    if (y >= 13 && y <= 15 && (x >= 6 && x <= 17)) {
      return [45, 212, 191, 255]; // Cyan/teal text
    }
    // Dark emerald green background
    return [11, 45, 28, 255];
  }
  return [8, 30, 18, 255];
});

fs.writeFileSync(path.join(outDir, 'jing-hoy-cape.png'), jingHoyBuf);
console.log('JING HOY Cape generated successfully in src/assets/capes/jing-hoy-cape.png');
