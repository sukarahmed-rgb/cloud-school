#!/usr/bin/env node
// Assemble index.html from the partials in src/views/, in filename order.
// The partials are the source of truth; index.html is generated. A unit test
// (tests/unit/html-partials.test.js) fails when the two drift apart.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const viewsDir = join(root, 'src', 'views');

/** Every partial, in the order it belongs in the document. */
export function partialFiles() {
  return readdirSync(viewsDir)
    .filter((name) => name.endsWith('.html'))
    .sort();
}

/** The whole index.html document, assembled from the partials. */
export function buildHtml() {
  return partialFiles()
    .map((name) => readFileSync(join(viewsDir, name), 'utf8'))
    .join('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const parts = partialFiles();
  writeFileSync(join(root, 'index.html'), buildHtml());
  console.log(`index.html assembled from ${parts.length} partials in src/views/`);
}
