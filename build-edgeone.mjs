import { cpSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const source = 'working';
const maxBytes = 25 * 1024 * 1024;
const previewFiles = new Set(['server.py', '.assetsignore', '__pycache__', 'media/opening.mp4', 'media/wardrobe']);
function shouldPublish(path) {
  const name = relative(source, path);
  return !previewFiles.has(name) && (!name || !name.startsWith('.'));
}
function verify(directory) {
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    if (!shouldPublish(path)) continue;
    if (item.isDirectory()) verify(path);
    else if (statSync(path).size > maxBytes) throw new Error(path + ' exceeds the EdgeOne 25 MiB limit.');
  }
}

verify(source);
cpSync(source, 'dist', { recursive: true, filter: shouldPublish });
