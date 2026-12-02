import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const out = await build({
  entryPoints: ['src/piggy3d.js'], bundle: true, minify: true, format: 'iife',
  globalName: 'PigLib', write: false, target: 'es2020', legalComments: 'none'
});
const lib = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const data = readFileSync('data.json', 'utf8').trim();
const app = readFileSync('src/app.js', 'utf8').replace('/*EMBEDDED*/null', () => data).replace(/<\/script/gi, '<\\/script');
const tpl = readFileSync('src/app.template.html', 'utf8');
const html = tpl
  .replace('<!--BUNDLE-->', () => `<script>${lib}</script>`)
  .replace('/*APP*/', () => app);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
