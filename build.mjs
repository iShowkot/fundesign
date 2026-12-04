import { readFileSync, writeFileSync } from 'node:fs';
const data = readFileSync('data.json', 'utf8').trim();
const app = readFileSync('src/app.js', 'utf8').replace('/*EMBEDDED*/null', () => data).replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/app.template.html', 'utf8').replace('/*APP*/', () => app);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(1) + ' KB');
