const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function unwarpCape(filePath, isLightBg, inset = 0.03) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, ch = 4;

  const isFg = (x, y) => {
    const i = (y * w + x) * ch;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (isLightBg) return (r < 215 || g < 215 || b < 215);
    return (r > 24 || g > 24 || b > 24);
  };

  let tl = [w, h], tr = [0, h], bl = [w, 0], br = [0, 0];
  let minSum = 1e9, maxSum = -1e9, minDiff = 1e9, maxDiff = -1e9;
  for (let y = 8; y < h - 8; y++) {
    for (let x = 8; x < w - 8; x++) {
      if (!isFg(x, y)) continue;
      if (x + y < minSum) { minSum = x + y; tl = [x, y]; }
      if (x + y > maxSum) { maxSum = x + y; br = [x, y]; }
      if (x - y > maxDiff) { maxDiff = x - y; tr = [x, y]; }
      if (x - y < minDiff) { minDiff = x - y; bl = [x, y]; }
    }
  }

  // Slight inward trim to exclude 3D box side bevel & shadow
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const center = [
    (tl[0] + tr[0] + bl[0] + br[0]) / 4,
    (tl[1] + tr[1] + bl[1] + br[1]) / 4,
  ];
  tl = lerp2(tl, center, inset);
  tr = lerp2(tr, center, inset + 0.02); // Slightly more right-side bevel trim
  br = lerp2(br, center, inset + 0.02);
  bl = lerp2(bl, center, inset);

  const outW = 400, outH = 560;
  const out = Buffer.alloc(outW * outH * 4);

  for (let y = 0; y < outH; y++) {
    const v = y / (outH - 1);
    const leftEdge = lerp2(tl, bl, v);
    const rightEdge = lerp2(tr, br, v);
    for (let x = 0; x < outW; x++) {
      const u = x / (outW - 1);
      const sx = Math.min(w - 1, Math.max(0, Math.round(leftEdge[0] + (rightEdge[0] - leftEdge[0]) * u)));
      const sy = Math.min(h - 1, Math.max(0, Math.round(leftEdge[1] + (rightEdge[1] - leftEdge[1]) * u)));
      const srcIdx = (sy * w + sx) * 4;
      const dstIdx = (y * outW + x) * 4;
      out[dstIdx] = data[srcIdx];
      out[dstIdx + 1] = data[srcIdx + 1];
      out[dstIdx + 2] = data[srcIdx + 2];
      out[dstIdx + 3] = 255;
    }
  }

  return await sharp(out, { raw: { width: outW, height: outH, channels: 4 } }).png().toBuffer();
}

async function buildMcCapeTextureFromPreview(previewBuf) {
  // Build 512x256 HD Minecraft Cape Texture (8x scale of 64x32):
  // Fill region (0..176, 0..136) with dark complementary edge color, then place front face at (8, 8, 80x128) and back at (96, 8, 80x128)
  const face80 = await sharp(previewBuf).resize(80, 128, { kernel: 'nearest' }).png().toBuffer();
  const topStrip = await sharp(previewBuf).extract({ left: 40, top: 2, width: 320, height: 16 }).resize(176, 8).png().toBuffer();
  const baseCanvas = sharp({
    create: {
      width: 512,
      height: 256,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  });

  const hdTex = await baseCanvas
    .composite([
      { input: await sharp({ create: { width: 176, height: 136, channels: 4, background: { r: 24, g: 16, b: 28, alpha: 255 } } }).png().toBuffer(), left: 0, top: 0 },
      { input: topStrip, left: 0, top: 0 },
      { input: face80, left: 8, top: 8 },
      { input: face80, left: 96, top: 8 },
    ])
    .png()
    .toBuffer();

  const classicTex = await sharp(hdTex).resize(64, 32, { kernel: 'nearest' }).png().toBuffer();
  return { hdTex, classicTex };
}

async function main() {
  const specs = [
    {
      id: 'cape_ender_portal_dragon',
      src: 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3/.user_uploaded/media_1796116719253_ff7eab0b.jpg',
      isLightBg: true,
      inset: 0.035,
    },
    {
      id: 'cape_paladin_cross',
      src: 'C:/Users/rosv2/.gemini/antigravity/brain/cf48eba6-35fa-46d0-9612-7ee148936bb3/.user_uploaded/media_1796116751348_b3a60210.jpg',
      isLightBg: false,
      inset: 0.03,
    },
  ];

  for (const s of specs) {
    const previewPng = await unwarpCape(s.src, s.isLightBg, s.inset);
    const { hdTex, classicTex } = await buildMcCapeTextureFromPreview(previewPng);

    for (const root of ['data/capes', 'public/capes']) {
      fs.mkdirSync(path.join(root, 'textures'), { recursive: true });
      fs.mkdirSync(path.join(root, 'previews'), { recursive: true });
      fs.writeFileSync(path.join(root, 'previews', `${s.id}.png`), previewPng);
      fs.writeFileSync(path.join(root, 'textures', `${s.id}.png`), hdTex);
      fs.writeFileSync(path.join(root, 'textures', `${s.id}_classic.png`), classicTex);
    }
    console.log('Generated textures & preview for:', s.id);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
