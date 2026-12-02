const fs = require('fs');
const path = require('path');

const capePath = path.join(__dirname, '..', 'src', 'assets', 'capes', 'jing-hoy-cape.png');
const b64 = 'data:image/png;base64,' + fs.readFileSync(capePath).toString('base64');

const capeSnippet = `      {
        id: 'cape-jing-hoy',
        name: 'JING HOY Dragon Cape',
        textureUrl: '${b64}',
        previewUrl: '${b64}',
        isEquipped: false,
        type: 'mythic',
        rarity: 'Mythic',
      },`;

function updateFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes('cape-jing-hoy')) {
    content = content.replace("const defaultCapes = [", "const defaultCapes = [\n" + capeSnippet);
    fs.writeFileSync(filePath, content);
    console.log('Added cape-jing-hoy to', filePath);
  }
}

updateFile(path.join(__dirname, '..', 'electron', 'ipcHandlers.ts'));
updateFile(path.join(__dirname, '..', 'src', 'services', 'api.ts'));
