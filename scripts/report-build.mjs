import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const assets = readdirSync('dist/assets').filter(f => /\.(js|css)$/.test(f)).map(file => {
  const bytes = readFileSync(`dist/assets/${file}`);
  return { file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length };
}).sort((a,b) => b.bytes-a.bytes);
mkdirSync('artifacts', { recursive: true });
writeFileSync('artifacts/build-report.json', JSON.stringify({ assets }, null, 2));
console.log(JSON.stringify(assets.slice(0,5), null, 2));
