import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webDir = path.join(root, 'www');

await rm(webDir, { recursive: true, force: true });
await mkdir(webDir, { recursive: true });
await cp(path.join(root, 'index.html'), path.join(webDir, 'index.html'));
await cp(path.join(root, 'src'), path.join(webDir, 'src'), { recursive: true });

console.log('Prepared Android web assets in www/.');
