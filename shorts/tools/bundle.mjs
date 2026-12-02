#!/usr/bin/env node
/**
 * Make a single self-contained HTML file from an episode: the engine CSS/JS and brand
 * settings are inlined, so the file can be emailed, uploaded or opened anywhere.
 * Three.js and fonts still load from their CDNs (jsDelivr / Google Fonts).
 *
 *   node tools/bundle.mjs episodes/002-how-ac-works        → dist/002-how-ac-works.html
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const epArg = process.argv[2];
if (!epArg) { console.error('usage: node tools/bundle.mjs <episode-folder>'); process.exit(1); }
const epDir = path.resolve(process.cwd(), epArg);
let html = fs.readFileSync(path.join(epDir, 'index.html'), 'utf8');

const inline = (rel) => fs.readFileSync(path.resolve(epDir, rel), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+\.css)">/g, (m, href) => (href.startsWith('http') ? m : `<style>\n${inline(href)}\n</style>`));
html = html.replace(/<script src="([^"]+\.js)"><\/script>/g, (m, src) => (src.startsWith('http') ? m : `<script>\n${inline(src).replace(/<\/script/gi, '<\\/script')}\n</script>`));

const outDir = path.join(ROOT, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, path.basename(epDir) + '.html');
fs.writeFileSync(out, html);
console.log(`bundled → ${path.relative(process.cwd(), out)} (${(html.length / 1024).toFixed(0)} KB)`);
