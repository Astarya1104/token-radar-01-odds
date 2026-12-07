// Validate output/dossier.json against the harness's own dossier contract (contracts/dossier.ts):
// schema tag, cover index, image count, image file names, canonical base64, media-type magic bytes and sha256.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const bytes = readFileSync('output/dossier.json');
console.log('bytes', bytes.length, '<= 4 MiB', bytes.length <= 4 * 1024 * 1024);
const t = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
const d = JSON.parse(t);
console.log('schema', d.schema, d.schema === 'makefun/dossier/v1' ? 'OK' : 'BAD');
console.log('cover', d.cover, 'images', d.images.length, d.images.length >= 1 && d.images.length <= 8 ? 'OK' : 'BAD');
const MAG = { 'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'image/jpeg': [0xff, 0xd8, 0xff] };
const nameRe = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
let ok = d.cover < d.images.length;
const names = new Set();
for (const img of d.images) {
  const b = Buffer.from(img.base64, 'base64');
  const canon = b.toString('base64') === img.base64;
  const magic = (MAG[img.media_type] || []).every((x, i) => b[i] === x);
  const sha = createHash('sha256').update(b).digest('hex') === img.sha256;
  const nm = nameRe.test(img.name) && !names.has(img.name);
  names.add(img.name);
  if (!(canon && magic && sha && nm && b.length > 0)) ok = false;
  console.log('  ' + img.name.padEnd(30), img.media_type, String(b.length).padStart(8) + ' B', 'canon=' + canon, 'magic=' + magic, 'sha=' + sha, 'name=' + nm);
}
console.log('ALL IMAGES OK', ok);
console.log('text bytes', Buffer.byteLength(d.text, 'utf8'));
