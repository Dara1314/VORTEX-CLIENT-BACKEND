const sharp = require('sharp');
const fs = require('fs');

async function run() {
  const maskSvg = `<svg width="512" height="512">
    <rect x="0" y="0" width="512" height="512" rx="100" ry="100" fill="white" />
  </svg>`;

  await sharp('scripts/test_crop_512.png')
    .composite([{ input: Buffer.from(maskSvg), blend: 'dest-in' }])
    .png()
    .toFile('scripts/test_squircle.png');

  console.log('Successfully generated scripts/test_squircle.png');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
