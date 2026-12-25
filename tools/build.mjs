// Bundles everything into one self-contained play.html you can double-click.
import { build } from 'esbuild'; import { readFile, writeFile } from 'node:fs/promises'; import { existsSync } from 'node:fs';
const root = new URL('..', import.meta.url), at = p => new URL(p, root);
const font = async (fam, file, weight, style = 'normal') => `@font-face{font-family:"${fam}";font-weight:${weight};font-style:${style};font-display:block;src:url(data:font/woff2;base64,${(await readFile(at('node_modules/' + file))).toString('base64')}) format("woff2")}`;
const js = async entry => (await build({ entryPoints: [at(entry).pathname.replace(/^\/([A-Z]:)/, '$1')], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', target: 'es2022', write: false, charset: 'utf8', loader: { '.glsl': 'text' } })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const fonts = (await Promise.all([
  font('DynaPuff', '@fontsource-variable/dynapuff/files/dynapuff-latin-wght-normal.woff2', '400 700'),
  font('Alegreya', '@fontsource/alegreya/files/alegreya-latin-400-normal.woff2', 400), font('Alegreya', '@fontsource/alegreya/files/alegreya-latin-400-italic.woff2', 400, 'italic'), font('Alegreya', '@fontsource/alegreya/files/alegreya-latin-700-normal.woff2', 700),
  font('Alegreya Sans', '@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal.woff2', 400), font('Alegreya Sans', '@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2', 700),
])).join('\n');
const page = process.argv[2] === 'lab' ? ['src/ui/lab.js', '.shots/lab.html'] : ['src/ui/main.js', 'play.html'];
const css = await readFile(at('src/ui/style.css'), 'utf8'), html = existsSync(at('src/ui/index.html')) ? await readFile(at('src/ui/index.html'), 'utf8') : '<!DOCTYPE html><html><head><meta charset="utf-8"><style>/*CSS*/</style></head><body><script>/*JS*/</script></body></html>';
const night = existsSync(at('src/night.json')) ? await readFile(at('src/night.json'), 'utf8') : 'null';
let out = html.replace('/*CSS*/', () => fonts + '\n' + css).replace('/*NIGHT*/', () => night.replace(/<\/script/g, '<\\/script')).replace('/*JS*/', () => '');
const code = await js(page[0]); out = out.replace('<script></script>', () => `<script>${code}</script>`);
await writeFile(at(page[1]), out); console.log(page[1], (out.length / 1024 | 0) + ' KB');
