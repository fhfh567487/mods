const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

async function main() {
  const source = path.join(root, 'branding', 'cat-launcher-icon.ico.base64');
  const targetDir = path.join(root, 'electron', 'assets');
  const target = path.join(targetDir, 'cat-launcher.ico');

  const encoded = (await fs.readFile(source, 'utf8')).replace(/\s+/g, '');
  const icon = Buffer.from(encoded, 'base64');
  if (icon.length < 1000 || icon.readUInt16LE(0) !== 0 || icon.readUInt16LE(2) !== 1) {
    throw new Error('CAT Launcher ICO source is missing or invalid.');
  }

  const imageCount = icon.readUInt16LE(4);
  if (imageCount < 1) {
    throw new Error('CAT Launcher ICO contains no image resources.');
  }

  // Read the first (largest) ICO resource and use that exact PNG in the UI.
  // This guarantees that the app logo, taskbar icon, EXE and shortcuts all
  // display the same CAT Launcher artwork instead of separate approximations.
  const entryOffset = 6;
  const width = icon[entryOffset] || 256;
  const height = icon[entryOffset + 1] || 256;
  const imageSize = icon.readUInt32LE(entryOffset + 8);
  const imageOffset = icon.readUInt32LE(entryOffset + 12);
  const image = icon.subarray(imageOffset, imageOffset + imageSize);
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  if (width < 256 || height < 256 || imageSize < 1000 || !image.subarray(0, 8).equals(pngSignature)) {
    throw new Error('CAT Launcher ICO must include a 256x256 PNG icon resource.');
  }

  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(target, icon);

  const publicDir = path.join(root, 'public');
  await fs.mkdir(publicDir, { recursive: true });
  await fs.writeFile(path.join(publicDir, 'cat-launcher-icon.png'), image);

  console.log('[CAT Launcher] Shared Windows and UI logo prepared from the same ICO resource.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
