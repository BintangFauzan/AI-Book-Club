/* global __dirname */
/*
  Hermes menolak sintaks dynamic import() saat build release, sementara pdf.js
  memuat worker/decoder opsional lewat dynamic import. App ini memakai
  LoopbackPort di main thread sehingga jalur tersebut tidak pernah dieksekusi.
  Ganti dynamic import dengan Promise.reject agar bundle bisa dikompilasi.
*/
const fs = require('fs');
const path = require('path');

const files = [
  'node_modules/pdfjs-dist/legacy/build/pdf.mjs',
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
];

for (const relative of files) {
  const file = path.join(__dirname, '..', relative);
  if (!fs.existsSync(file)) continue;
  const source = fs.readFileSync(file, 'utf8');
  const patched = source.replace(/await import\(/g, 'await Promise.reject(');
  if (patched !== source) {
    fs.writeFileSync(file, patched);
    console.log(`[patch-pdfjs] dynamic import disabled in ${relative}`);
  }
}
