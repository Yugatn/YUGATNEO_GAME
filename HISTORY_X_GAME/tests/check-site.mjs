#!/usr/bin/env node
/* Проверка уже собранного каталога: ссылки, deep links и наличие runtime. */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const pages = ['index.html', 'episodes/index.html'];
for (const dir of fs.readdirSync(path.join(root, 'episodes'))) {
  const page = path.join(root, 'episodes', dir, 'index.html');
  if (fs.existsSync(page)) pages.push(path.relative(root, page));
}
let failed = 0;
for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  if (html.includes('<!--__')) { console.error('placeholder:', page); failed++; }
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = match[1];
    if (/^(?:https?:|data:|#|javascript:)/.test(url)) continue;
    const target = path.resolve(root, path.dirname(page), url.split(/[?#]/)[0]);
    if (!fs.existsSync(target)) { console.error('404:', page, '→', url); failed++; }
  }
}
if (failed) process.exit(1);
console.log('OK: ' + pages.length + ' deep links, все локальные script/link-ресурсы существуют');
