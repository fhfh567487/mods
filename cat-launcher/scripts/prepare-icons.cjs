const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

async function main() {
  const source = path.join(root, 'branding', 'cat-launcher-icon.ico.base64');
  const targetDir = path.join(root, 'electron', 'assets');
  const target = path.join(targetDir, 'cat-launcher.ico');

  const encoded = (await fs.readFile(source, 'utf8')).replace(/\s+/g, '');
  const icon = Buffer.from(encoded, 'base64');
  if (icon.length < 1000 || icon.subarray(0, 4).toString('hex') !== '00000100') {
    throw new Error('CAT Launcher ICO source is missing or invalid.');
  }

  await fs.mkdir(targetDir, { recursive: true });
  const iconCount = icon.readUInt16LE(4);
  const firstIconWidth = icon[6];
  const firstIconHeight = icon[7];
  if (iconCount < 1 || (firstIconWidth !== 0 && firstIconWidth < 256) || (firstIconHeight !== 0 && firstIconHeight < 256)) {
    throw new Error('CAT Launcher ICO must include a 256x256 Windows icon resource.');
  }

  await fs.writeFile(target, icon);

  const publicDir = path.join(root, 'public');
  await fs.mkdir(publicDir, { recursive: true });
  await fs.copyFile(
    path.join(root, 'branding', 'cat-launcher-icon.svg'),
    path.join(publicDir, 'cat-launcher-icon.svg')
  );

  console.log('[CAT Launcher] Windows and UI branding icons prepared.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
