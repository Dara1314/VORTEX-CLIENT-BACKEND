const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'src', 'assets', 'capes');
const vortexB64 = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'vortex-cape.png')).toString('base64');
const galaxyB64 = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'galaxy-cape.png')).toString('base64');
const neonB64 = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'neon-wings.png')).toString('base64');
const shadowB64 = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'shadow-cape.png')).toString('base64');

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace(/'https:\/\/assets\.vortexclient\.net\/capes\/vortex-animated\.png'/g, `'${vortexB64}'`);
  content = content.replace(/'https:\/\/assets\.vortexclient\.net\/capes\/galaxy\.png'/g, `'${galaxyB64}'`);
  content = content.replace(/'https:\/\/assets\.vortexclient\.net\/capes\/neon-wings\.png'/g, `'${neonB64}'`);
  content = content.replace(/'https:\/\/assets\.vortexclient\.net\/capes\/shadow\.png'/g, `'${shadowB64}'`);
  fs.writeFileSync(filePath, content);
  console.log('Fixed', filePath);
}

fixFile(path.join(__dirname, '..', 'electron', 'ipcHandlers.ts'));
fixFile(path.join(__dirname, '..', 'src', 'services', 'api.ts'));
