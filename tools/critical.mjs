// Inline the studio.css rules each home page (/ and /fr/) uses, so a slow link paints without waiting for the stylesheet.
// The full studio.css still loads, without blocking, for hover states and anything missed.
// Needs Chrome with --remote-debugging-port=9333 and the site served:  node tools/critical.mjs [http://127.0.0.1:8766]
// Node 20: run with --experimental-websocket. Re-run after changing studio.css or either home page.
import fs from 'node:fs';
const base = (process.argv[2] || 'http://127.0.0.1:8766').replace(/\/$/, '');
const PAGES = { '/': 'index.html', '/fr/': 'fr/index.html' };
const css = fs.readFileSync('studio.css', 'utf8');
// loading states are gone by the time coverage is measured, so they are kept by name
const KEEP = /img\.(ld|in)\b|\.nprog|\[data-live3d\]/;
const tab = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); let id = 0; const pend = {}; const sheets = {};
ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && pend[d.id]) return pend[d.id](d.result || d.error);
  if (d.method === 'CSS.styleSheetAdded') sheets[d.params.header.styleSheetId] = d.params.header.sourceURL; };
const send = (m, p = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const wait = ms => new Promise(r => setTimeout(r, ms));
await new Promise(r => ws.onopen = r);
await send('Page.enable'); await send('DOM.enable'); await send('CSS.enable');

// Walk studio.css: keep at-rules that declare (font-face, keyframes) whole, filter rules inside @media/@supports.
const block = i => { let d = 0; for (let j = i; j < css.length; j++) { if (css[j] === '{') d++; else if (css[j] === '}' && --d === 0) return j + 1; } return css.length; };
function walk(a, b, hit) {
  let out = '', i = a;
  while (i < b) {
    if (/\s/.test(css[i])) { i++; continue; }
    if (css.startsWith('/*', i)) { i = css.indexOf('*/', i) + 2; continue; }
    const open = css.indexOf('{', i), end = block(open), head = css.slice(i, open).trim();
    if (/^@(media|supports)/.test(head)) { const inner = walk(open + 1, end - 1, hit); if (inner) out += head + '{' + inner + '}'; }
    else if (head.startsWith('@')) out += css.slice(i, end);
    else if (hit(i, end) || KEEP.test(head)) out += css.slice(i, end);
    i = end;
  }
  return out;
}

for (const [route, file] of Object.entries(PAGES)) {
  const used = [];
  for (const theme of ['light', 'dark']) for (const w of [390, 1280]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 800 });
    await send('Page.navigate', { url: base + route + '?critical' }); await wait(2500);
    await send('Runtime.evaluate', { expression: `localStorage.setItem('obi-theme','${theme}')` });
    await send('Page.reload', { ignoreCache: true }); await wait(2500);
    await send('CSS.startRuleUsageTracking');
    await send('Runtime.evaluate', { awaitPromise: true, expression: `(async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0);await new Promise(r=>setTimeout(r,300))})()` });
    const { ruleUsage } = await send('CSS.stopRuleUsageTracking');
    for (const u of ruleUsage) if (u.used && /studio\.css/.test(sheets[u.styleSheetId] || '')) used.push(u.startOffset);
  }
  const min = walk(0, css.length, (a, b) => used.some(o => o >= a && o < b))
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}');
  const page = fs.readFileSync(file, 'utf8');
  if (!page.includes('<style data-critical>')) throw new Error(file + ' has no <style data-critical>');
  fs.writeFileSync(file, page.replace(/<style data-critical>[\s\S]*?<\/style>/, () => `<style data-critical>${min}</style>`));
  console.log(`critical ${route}: ${Math.round(min.length / 1024)} KB of ${Math.round(css.length / 1024)} KB inlined`);
}
await send('Runtime.evaluate', { expression: `localStorage.removeItem('obi-theme')` });
ws.close(); await fetch(`http://127.0.0.1:9333/json/close/${tab.id}`);
