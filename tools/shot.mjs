// node tools/shot.mjs page.html out.png [w] [h] [js to run] [wait ms]
import { chromium } from 'playwright-core'; import { pathToFileURL } from 'node:url';
const [page, out, w = 1440, h = 900, js = '', wait = 800, hash = ''] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', e => console.log('PAGEERROR', e.stack?.slice(0, 600))); p.on('console', m => { if (['error', 'warning', 'log'].includes(m.type())) console.log(m.type(), m.text().slice(0, 400)); });
await p.goto(pathToFileURL(page).href + hash); await p.waitForTimeout(300); if (js) { const r = await p.evaluate(js); if (r !== undefined) console.log(JSON.stringify(r)?.slice(0, 3000)); } await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close();
