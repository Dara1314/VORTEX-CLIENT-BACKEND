const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

function floodRemoveOrangeBg(rgba, w, h, bg = [255, 116, 31], tol = 68) {
  const visited = new Uint8Array(w * h);
  const queue = [];

  const isBg = (idx) => {
    const r = rgba[idx], g = rgba[idx + 1], b = rgba[idx + 2];
    const dist = Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]);
    return dist <= tol;
  };

  for (let x = 0; x < w; x++) {
    queue.push(x);
    queue.push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    queue.push(y * w);
    queue.push(y * w + (w - 1));
  }

  let head = 0;
  while (head < queue.length) {
    const pos = queue[head++];
    if (visited[pos]) continue;
    visited[pos] = 1;
    const idx = pos * 4;
    if (!isBg(idx)) continue;

    rgba[idx + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) queue.push(pos - 1);
    if (x < w - 1) queue.push(pos + 1);
    if (y > 0) queue.push(pos - w);
    if (y < h - 1) queue.push(pos + w);
  }
}

async function extractOrangeGridPet(srcBuf, x1, y1, x2, y2) {
  const w = x2 - x1, h = y2 - y1;
  const { data } = await sharp(srcBuf)
    .extract({ left: x1, top: y1, width: w, height: h })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgba = Buffer.from(data);
  floodRemoveOrangeBg(rgba, w, h, [255, 116, 31], 52);

  // Soften 1px orange anti-aliased halo around alpha=0 neighbors
  const copy = Buffer.from(rgba);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      if (copy[idx + 3] === 0) continue;
      const dist = Math.abs(copy[idx] - 255) + Math.abs(copy[idx + 1] - 116) + Math.abs(copy[idx + 2] - 31);
      if (dist < 115) {
        const hasZeroNeighbor =
          copy[((y - 1) * w + x) * 4 + 3] === 0 ||
          copy[((y + 1) * w + x) * 4 + 3] === 0 ||
          copy[(y * w + x - 1) * 4 + 3] === 0 ||
          copy[(y * w + x + 1) * 4 + 3] === 0;
        if (hasZeroNeighbor) rgba[idx + 3] = 0;
      }
    }
  }

  // Trim transparent bounds cleanly and center inside 256x256
  const trimmed = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer();

  return await sharp(trimmed)
    .trim()
    .resize(220, 220, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 18, bottom: 18, left: 18, right: 18, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

async function extractFoxPet(foxPath) {
  const { data, info } = await sharp(foxPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const rgba = Buffer.from(data);

  const isProtectedFoxWhite = (x, y) =>
    // Fox snout/cheek white (stays strictly above lower diagonal jaw contour)
    (x >= 195 && x <= 425 && y >= 555 && y <= 780 && y < 655 + (x - 195) * 0.62) ||
    // Fox ears white
    (x >= 225 && x <= 420 && y >= 375 && y <= 495) ||
    // Fox tail tip white
    (x >= 770 && x <= 935 && y >= 145 && y <= 335);

  const isBgPixel = (idx, pos) => {
    const r = rgba[idx], g = rgba[idx + 1], b = rgba[idx + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const x = pos % w;
    const y = (pos - x) / w;
    if (sat < 22) {
      if (isProtectedFoxWhite(x, y)) return false;
      // Preserve dark brown fox eyes/nose/paws unless on pure black checkerboard below paw baseline
      if (r < 55 && g < 50 && b < 45 && y < 800 && x > 140 && x < 790) return false;
      return true;
    }
    return false;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos = y * w + x;
      const idx = pos * 4;
      if (isBgPixel(idx, pos)) {
        rgba[idx + 3] = 0;
      }
    }
  }

  const trimmed = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  return await sharp(trimmed)
    .trim()
    .resize(220, 220, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 18, bottom: 18, left: 18, right: 18, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

async function main() {
  const f1 = 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3/.user_uploaded/media_1796116987832_2517571e.jpg';
  const f2 = 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3/.user_uploaded/media_1796116999718_6ea19331.jpg';
  const f2Buf = fs.readFileSync(f2);

  const outRoots = [path.resolve('public/pets'), path.resolve('data/pets')];
  for (const r of outRoots) fs.mkdirSync(r, { recursive: true });

  const savePet = (id, buf) => {
    for (const r of outRoots) fs.writeFileSync(path.join(r, `${id}.png`), buf);
    console.log('Saved pet sprite:', id);
  };

  // 1. Orange Fox
  savePet('pet_fox', await extractFoxPet(f1));

  // 2. Dungeons Pets (11 items across 3 rows)
  const boxes = [
    // Row 1 (y: 190..366)
    { id: 'pet_ferret', box: [20, 190, 270, 366] },
    { id: 'pet_hedgehog', box: [275, 190, 500, 366] },
    { id: 'pet_mole', box: [515, 190, 750, 366] },
    { id: 'pet_raccoon', box: [755, 190, 1005, 366] },
    // Row 2 (y: 455..665)
    { id: 'pet_red_panda', box: [15, 455, 275, 665] },
    { id: 'pet_skunk', box: [285, 455, 515, 665] },
    { id: 'pet_duck', box: [540, 455, 760, 665] },
    { id: 'pet_penguin', box: [770, 455, 995, 665] },
    // Row 3 (y: 745..924 - stops cleanly above text labels)
    { id: 'pet_toucan', box: [90, 745, 330, 924] },
    { id: 'pet_raven', box: [350, 745, 600, 924] },
    { id: 'pet_clam', box: [635, 745, 930, 924] },
  ];

  for (const item of boxes) {
    const [x1, y1, x2, y2] = item.box;
    const png = await extractOrangeGridPet(f2Buf, x1, y1, x2, y2);
    savePet(item.id, png);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
